import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import cors from 'cors';
import express from 'express';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import pool from './db.js';
import { getChatbotReply, needsCourtListings } from './chatbot.js';

const app = express();
const port = Number(process.env.PORT || 3001);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');
const uploadDirectory = process.env.VERCEL
  ? path.join('/tmp', 'courtsync-uploads')
  : path.join(projectRoot, 'uploads');
const jwtSecret = process.env.JWT_SECRET;
const defaultAssetBaseUrl = process.env.VERCEL_URL
  ? `https://${process.env.VERCEL_URL}`
  : `http://localhost:${port}`;
const assetBaseUrl = (process.env.PUBLIC_ASSET_BASE_URL || defaultAssetBaseUrl).replace(/\/$/, '');

if (!jwtSecret || jwtSecret.length < 32) {
  throw new Error('JWT_SECRET must be set in .env to a private value of at least 32 characters.');
}

fs.mkdirSync(uploadDirectory, { recursive: true });

const allowedOrigins = (process.env.FRONTEND_ORIGINS || 'http://localhost,http://127.0.0.1,http://localhost:5173,http://127.0.0.1:5173')
  .split(',')
  .map(origin => origin.trim())
  .filter(Boolean);
if (process.env.VERCEL_URL) allowedOrigins.push(`https://${process.env.VERCEL_URL}`);

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error('Origin is not allowed by CORS'));
  },
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json({ limit: '1mb' }));
app.use('/uploads', express.static(uploadDirectory));

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => callback(null, uploadDirectory),
  filename: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase().replace(/[^.a-z0-9]/g, '');
    callback(null, `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${extension}`);
  },
});
const acceptedImageTypes = new Map([
  ['image/jpeg', new Set(['.jpg', '.jpeg'])],
  ['image/png', new Set(['.png'])],
  ['image/webp', new Set(['.webp'])],
  ['image/gif', new Set(['.gif'])],
]);
const upload = multer({
  storage,
  limits: { fileSize: 8 * 1024 * 1024, files: 15 },
  fileFilter: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    if (!acceptedImageTypes.get(file.mimetype)?.has(extension)) {
      return callback(new Error('Upload a JPG, PNG, WEBP, or GIF image.'));
    }
    callback(null, true);
  },
});
const advancedCourtFiles = upload.fields([
  { name: 'photos[]', maxCount: 5 },
  { name: 'qrCodes[]', maxCount: 10 },
]);

function sendError(res, message, status = 400) {
  return res.status(status).json({ status: 'error', message });
}

function asyncRoute(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

function requireAuth(req, res, next) {
  const token = req.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) return sendError(res, 'Please sign in to continue.', 401);

  try {
    req.user = jwt.verify(token, jwtSecret);
    return next();
  } catch {
    return sendError(res, 'Your session expired. Please sign in again.', 401);
  }
}

function optionalAuth(req, _res, next) {
  const token = req.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (token) {
    try {
      req.user = jwt.verify(token, jwtSecret);
    } catch {
      req.user = null;
    }
  }
  return next();
}

function allowRoles(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) return sendError(res, 'You do not have permission to perform this action.', 403);
    return next();
  };
}

function parsePositiveId(value) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function parseAmount(value) {
  const amount = Number(value);
  return Number.isFinite(amount) && amount >= 0 ? amount : null;
}

async function createPlayerNotification(connection, { userId, bookingId, type, title, message }) {
  await connection.execute(
    `INSERT INTO player_notifications (user_id, booking_id, type, title, message)
     VALUES (?, ?, ?, ?, ?)`,
    [userId, bookingId, type, title, message],
  );
}

async function recordPaymentReview({ bookingId, reviewer, action, reason = null }) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [bookings] = await connection.execute(
      `SELECT b.booking_id, b.user_id, b.date, b.start_time, b.end_time, b.amount, b.status,
              b.payment_status, b.payment_method, b.payment_reference,
              COALESCE(u.name, b.user_name, 'Unknown player') AS player_name,
              COALESCE(c.name, b.court_name, 'Venue unavailable') AS court_name
       FROM bookings b
       LEFT JOIN users u ON u.user_id = b.user_id
       LEFT JOIN courts c ON c.court_id = b.court_id
       WHERE b.booking_id = ? FOR UPDATE`,
      [bookingId],
    );
    const booking = bookings[0];
    if (!booking) {
      await connection.rollback();
      return { error: 'Booking not found.', status: 404 };
    }

    const bookingStatus = String(booking.status || 'pending').toLowerCase();
    if (['cancelled', 'canceled'].includes(bookingStatus)) {
      await connection.rollback();
      return { error: 'Payment cannot be reviewed for a cancelled booking.', status: 409 };
    }
    const paymentStatusBefore = String(booking.payment_status || 'unpaid').toLowerCase();
    if (paymentStatusBefore !== 'unpaid') {
      await connection.rollback();
      return { error: 'This payment has already been reviewed.', status: 409 };
    }
    if (!booking.payment_reference) {
      await connection.rollback();
      return { error: 'This booking has no payment reference to verify.', status: 409 };
    }

    const [existingReviews] = await connection.execute(
      'SELECT review_id FROM payment_review_audit WHERE booking_id = ? LIMIT 1',
      [bookingId],
    );
    if (existingReviews.length) {
      await connection.rollback();
      return { error: 'This payment has already been reviewed.', status: 409 };
    }

    const paymentStatusAfter = action === 'approved' ? 'paid' : paymentStatusBefore;
    const bookingStatusAfter = action === 'rejected' ? 'cancelled' : booking.status;
    if (action === 'approved') {
      await connection.execute(
        "UPDATE bookings SET payment_status = 'paid' WHERE booking_id = ?",
        [bookingId],
      );
    } else {
      await connection.execute(
        "UPDATE bookings SET status = 'cancelled' WHERE booking_id = ?",
        [bookingId],
      );
      await connection.execute(
        "UPDATE public_games SET status = 'Closed' WHERE booking_id = ?",
        [bookingId],
      );
    }

    await connection.execute(
      `INSERT INTO payment_review_audit
        (booking_id, reviewer_user_id, reviewer_name, action, payment_reference,
         payment_method, amount, player_name, court_name, booking_date, start_time, end_time,
         booking_status_before, booking_status_after, payment_status_before, payment_status_after, reason)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        booking.booking_id,
        reviewer.id,
        reviewer.name || 'Admin',
        action,
        booking.payment_reference,
        booking.payment_method,
        booking.amount,
        booking.player_name,
        booking.court_name,
        booking.date,
        booking.start_time,
        booking.end_time,
        booking.status,
        bookingStatusAfter,
        paymentStatusBefore,
        paymentStatusAfter,
        reason,
      ],
    );

    await createPlayerNotification(connection, {
      userId: booking.user_id,
      bookingId,
      type: action === 'approved' ? 'payment_verified' : 'payment_rejected',
      title: action === 'approved' ? 'Payment verified' : 'Payment reference rejected',
      message: action === 'approved'
        ? `Your payment for ${booking.court_name} on ${booking.date} was verified. The facility still needs to confirm your booking.`
        : `Your payment reference for ${booking.court_name} on ${booking.date} was rejected, and the booking was cancelled. Reason: ${reason}`,
    });

    await connection.commit();
    return { bookingId, action, paymentStatus: paymentStatusAfter, bookingStatus: bookingStatusAfter };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

function formatTime12(value) {
  if (!value) return null;
  const [hours, minutes] = String(value).split(':').map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null;
  const suffix = hours >= 12 ? 'PM' : 'AM';
  return `${String(hours % 12 || 12).padStart(2, '0')}:${String(minutes).padStart(2, '0')} ${suffix}`;
}

function parseBookingTime(value) {
  const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(String(value || '').trim());
  if (!match) return null;
  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 1 || hours > 12 || minutes !== 0) return null;
  hours = (hours % 12) + (match[3].toUpperCase() === 'PM' ? 12 : 0);
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:00`;
}

function manilaDateTime(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return {
    date: `${values.year}-${values.month}-${values.day}`,
    minutes: Number(values.hour) * 60 + Number(values.minute),
    time: `${values.hour}:${values.minute}:${values.second}`,
  };
}

function isValidDateOnly(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function formatLobby(row) {
  const totalSpots = Number(row.total_spots);
  const availableSpots = Math.min(totalSpots, Math.max(0, Number(row.available_spots)));
  const date = String(row.date).slice(0, 10);
  const startTime = String(row.start_time);
  const [hour, minute] = startTime.split(':').map(Number);
  const now = manilaDateTime();
  const isFuture = date > now.date || (date === now.date && hour * 60 + minute > now.minutes);
  const bookingStatus = String(row.booking_status).toLowerCase();
  const isCancelled = ['cancelled', 'canceled'].includes(bookingStatus);
  const isPaymentReady = bookingStatus === 'confirmed' &&
    String(row.payment_status).toLowerCase() === 'paid';
  const isOpen = String(row.game_status).toLowerCase() === 'open' && availableSpots > 0;
  const status = isCancelled ? 'Closed' :
    !isFuture ? 'Completed' :
      !isPaymentReady ? 'Awaiting host confirmation' :
      isOpen ? 'Open' : 'Full';
  const maxPlayers = totalSpots + 1;
  const lobbyId = Number(row.lobby_id);
  const amount = Number(row.amount);

  return {
    lobby_id: lobbyId,
    game_id: lobbyId,
    booking_id: Number(row.booking_id),
    host_id: Number(row.host_id),
    host: row.host_name,
    host_name: row.host_name,
    court_id: Number(row.court_id),
    court_name: row.court_name,
    location: row.location,
    sport_type: row.sport_type,
    date,
    start_time: startTime,
    end_time: String(row.end_time),
    schedule_time: `${date}T${startTime}+08:00`,
    total_spots: totalSpots,
    available_spots: availableSpots,
    current_players: maxPlayers - availableSpots,
    max_players: maxPlayers,
    amount,
    base_price: amount,
    split_price: Number((amount / maxPlayers).toFixed(2)),
    status,
    is_joinable: isFuture && isPaymentReady && isOpen,
    is_joined: Boolean(row.is_joined),
  };
}

async function fetchOpenLobbies() {
  const today = manilaDateTime().date;
  const [rows] = await pool.execute(
    `SELECT pg.id AS lobby_id, pg.booking_id, pg.host_id, pg.court_id,
            pg.total_spots, pg.available_spots, pg.status AS game_status,
            b.date, b.start_time, b.end_time, b.amount, b.status AS booking_status,
            b.payment_status, c.name AS court_name, c.location, c.sport_type,
            u.name AS host_name, 0 AS is_joined
     FROM public_games pg
     JOIN bookings b ON b.booking_id = pg.booking_id
                   AND b.user_id = pg.host_id AND b.court_id = pg.court_id
     JOIN courts c ON c.court_id = pg.court_id
     JOIN users u ON u.user_id = pg.host_id
     WHERE LOWER(pg.status) = 'open' AND pg.available_spots > 0
       AND LOWER(b.status) = 'confirmed' AND LOWER(b.payment_status) = 'paid'
       AND b.date >= ?
     ORDER BY b.date, b.start_time`,
    [today],
  );
  return rows.map(formatLobby).filter(lobby => lobby.is_joinable);
}

function toAssetUrl(filename) {
  return `${assetBaseUrl}/uploads/${encodeURIComponent(filename)}`;
}

function uploadedFiles(files, field) {
  return (files?.[field] || []).map(file => file.filename);
}

async function getCourtForUser(connection, courtId, user) {
  const [rows] = await connection.execute('SELECT court_id, owner_id, name FROM courts WHERE court_id = ?', [courtId]);
  const court = rows[0];
  if (!court) return null;
  if (user.role !== 'admin' && Number(court.owner_id) !== Number(user.id)) return false;
  return court;
}

app.get('/api/health', asyncRoute(async (_req, res) => {
  await pool.query('SELECT 1');
  res.json({ status: 'success', service: 'courtsync-api' });
}));

app.post('/api/register_user', asyncRoute(async (req, res) => {
  const { name, email, password } = req.body || {};
  if (![name, email, password].every(value => typeof value === 'string' && value.trim())) {
    return sendError(res, 'Please fill in all fields.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8) {
    return sendError(res, 'Enter a valid email and a password with at least 8 characters.');
  }

  const passwordHash = await bcrypt.hash(password, 12);
  try {
    await pool.execute(
      "INSERT INTO users (role, name, email, password_hash) VALUES ('player', ?, ?, ?)",
      [name.trim(), email.trim().toLowerCase(), passwordHash],
    );
    return res.status(201).json({ status: 'success', message: 'Account created successfully!' });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return sendError(res, 'Email is already registered.', 409);
    throw error;
  }
}));

app.post('/api/login_user', asyncRoute(async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = req.body?.password;
  if (!email || typeof password !== 'string' || !password) return sendError(res, 'Please fill in all fields.');

  const [rows] = await pool.execute(
    'SELECT user_id, name, role, password_hash FROM users WHERE email = ? LIMIT 1',
    [email],
  );
  const record = rows[0];
  if (!record) return sendError(res, 'Email address not found.', 401);

  const isBcryptHash = /^\$2[aby]\$/.test(record.password_hash);
  const passwordMatches = isBcryptHash
    ? await bcrypt.compare(password, record.password_hash)
    : password === record.password_hash;
  if (!passwordMatches) return sendError(res, 'Incorrect password.', 401);

  if (!isBcryptHash) {
    const passwordHash = await bcrypt.hash(password, 12);
    await pool.execute('UPDATE users SET password_hash = ? WHERE user_id = ?', [passwordHash, record.user_id]);
  }

  const user = { id: record.user_id, name: record.name, role: record.role };
  const token = jwt.sign(user, jwtSecret, { expiresIn: '12h' });
  return res.json({ status: 'success', message: 'Login successful!', user, token });
}));

app.get('/api/get_courts', asyncRoute(async (_req, res) => {
  const [rows] = await pool.query('SELECT * FROM courts ORDER BY court_id DESC');
  res.json(rows);
}));

app.get('/api/get_court', asyncRoute(async (req, res) => {
  const courtId = parsePositiveId(req.query.court_id);
  if (!courtId) return sendError(res, 'A valid court ID is required.');

  const [rows] = await pool.execute('SELECT * FROM courts WHERE court_id = ? LIMIT 1', [courtId]);
  if (!rows[0]) return sendError(res, 'Court not found.', 404);
  return res.json({ status: 'success', court: rows[0] });
}));

app.get('/api/get_lobby', optionalAuth, asyncRoute(async (req, res) => {
  const lobbyId = parsePositiveId(req.query.lobby_id);
  if (!lobbyId) return sendError(res, 'A valid lobby ID is required.');

  const [rows] = await pool.execute(
    `SELECT pg.id AS lobby_id, pg.id AS game_id, pg.booking_id, pg.host_id, pg.court_id,
            pg.total_spots, pg.available_spots, pg.status AS game_status,
            b.date, b.start_time, b.end_time, b.amount, b.status AS booking_status,
            b.payment_status, c.name AS court_name, c.location, c.sport_type,
            u.name AS host_name,
            EXISTS(
              SELECT 1 FROM game_participants gp
              WHERE gp.game_id = pg.id AND gp.user_id = ?
            ) AS is_joined
     FROM public_games pg
     JOIN bookings b ON b.booking_id = pg.booking_id
                   AND b.user_id = pg.host_id AND b.court_id = pg.court_id
     JOIN courts c ON c.court_id = pg.court_id
     JOIN users u ON u.user_id = pg.host_id
     WHERE pg.id = ? LIMIT 1`,
    [req.user?.id || 0, lobbyId],
  );
  if (!rows[0]) return sendError(res, 'Lobby not found.', 404);
  const lobby = formatLobby(rows[0]);
  return res.json({ status: 'success', lobby });
}));

app.post('/api/add_court', requireAuth, allowRoles('admin', 'owner'), asyncRoute(async (req, res) => {
  const { name, sport_type: sportType, location, image_url: imageUrl } = req.body || {};
  const ownerId = req.user.role === 'admin' ? parsePositiveId(req.body.owner_id) : req.user.id;
  const price = parseAmount(req.body?.base_price);
  if (!ownerId || !name?.trim() || !sportType?.trim() || !location?.trim() || price === null) {
    return sendError(res, 'Please provide the court details and a valid price.');
  }

  const [result] = await pool.execute(
    'INSERT INTO courts (owner_id, name, sport_type, location, base_price, image_url) VALUES (?, ?, ?, ?, ?, ?)',
    [ownerId, name.trim(), sportType.trim(), location.trim(), price, imageUrl || null],
  );
  return res.status(201).json({ status: 'success', message: 'Court added successfully.', court_id: result.insertId });
}));

app.post('/api/add_court_advanced', requireAuth, allowRoles('admin', 'owner'), advancedCourtFiles, asyncRoute(async (req, res) => {
  const { name, sport_type: sportType } = req.body;
  const ownerId = req.user.role === 'admin' ? parsePositiveId(req.body.owner_id) : req.user.id;
  const price = parseAmount(req.body.base_price);
  if (!ownerId || !name?.trim() || !sportType?.trim() || price === null) {
    return sendError(res, 'Please provide a court name, sport, and valid price.');
  }

  const photos = uploadedFiles(req.files, 'photos[]');
  const qrCodes = uploadedFiles(req.files, 'qrCodes[]');
  const imageUrl = photos[0] ? toAssetUrl(photos[0]) : null;
  const amenities = req.body.amenities || '[]';

  const [result] = await pool.execute(
    `INSERT INTO courts
      (owner_id, name, sport_type, location, base_price, image_url, description, address, region,
       latitude, longitude, phone, amenities, house_rules, faqs, cancellation_policy, qr_codes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      ownerId,
      name.trim(),
      sportType.trim(),
      req.body.address || '',
      price,
      imageUrl,
      req.body.description || '',
      req.body.address || '',
      req.body.region || '',
      req.body.latitude || null,
      req.body.longitude || null,
      req.body.phone || '',
      amenities,
      req.body.house_rules || '',
      req.body.faqs || '',
      req.body.cancellation_policy || '',
      JSON.stringify(qrCodes.map(toAssetUrl)),
    ],
  );
  return res.status(201).json({ status: 'success', message: 'Court added successfully.', court_id: result.insertId });
}));

app.post('/api/edit_court', requireAuth, allowRoles('admin', 'owner'), upload.none(), asyncRoute(async (req, res) => {
  const courtId = parsePositiveId(req.body.court_id);
  if (!courtId) return sendError(res, 'A valid court ID is required.');

  const court = await getCourtForUser(pool, courtId, req.user);
  if (court === false) return sendError(res, 'You do not have permission to edit this court.', 403);
  if (!court) return sendError(res, 'Court not found.', 404);

  const price = parseAmount(req.body.base_price);
  if (!req.body.name?.trim() || !req.body.sport_type?.trim() || price === null) {
    return sendError(res, 'Please provide a court name, sport, and valid price.');
  }
  await pool.execute(
    `UPDATE courts SET name = ?, sport_type = ?, base_price = ?, description = ?, location = ?,
      region = ?, latitude = ?, longitude = ? WHERE court_id = ?`,
    [
      req.body.name.trim(),
      req.body.sport_type.trim(),
      price,
      req.body.description || '',
      req.body.location || req.body.address || '',
      req.body.region || '',
      req.body.latitude || null,
      req.body.longitude || null,
      courtId,
    ],
  );
  return res.json({ success: true, message: 'Court updated successfully.' });
}));

app.post('/api/delete_court', requireAuth, allowRoles('admin', 'owner'), asyncRoute(async (req, res) => {
  const courtId = parsePositiveId(req.body?.court_id);
  if (!courtId) return sendError(res, 'A valid court ID is required.');
  const court = await getCourtForUser(pool, courtId, req.user);
  if (court === false) return sendError(res, 'You do not have permission to delete this court.', 403);
  if (!court) return sendError(res, 'Court not found.', 404);
  await pool.execute('DELETE FROM courts WHERE court_id = ?', [courtId]);
  return res.json({ status: 'success', message: 'Court deleted successfully.' });
}));

app.post('/api/toggle_court_status', requireAuth, allowRoles('admin', 'owner'), asyncRoute(async (req, res) => {
  const courtId = parsePositiveId(req.body?.court_id);
  const status = String(req.body?.status || '').toLowerCase();
  if (!courtId || !['active', 'available', 'maintenance', 'in-session'].includes(status)) {
    return sendError(res, 'A valid court and status are required.');
  }
  const court = await getCourtForUser(pool, courtId, req.user);
  if (court === false) return sendError(res, 'You do not have permission to update this court.', 403);
  if (!court) return sendError(res, 'Court not found.', 404);
  await pool.execute('UPDATE courts SET status = ? WHERE court_id = ?', [status, courtId]);
  return res.json({ status: 'success', message: 'Court status updated.' });
}));

app.get('/api/get_booked_slots', asyncRoute(async (req, res) => {
  const courtId = parsePositiveId(req.query.court_id);
  const date = String(req.query.date || '');
  if (!courtId || !isValidDateOnly(date)) return sendError(res, 'A valid court and date are required.');
  const [rows] = await pool.execute(
    `SELECT start_time, end_time FROM bookings
     WHERE court_id = ? AND date = ?
      AND COALESCE(LOWER(status), 'pending') NOT IN ('cancelled', 'canceled', 'completed')
       AND start_time < '23:00:00' AND end_time > '06:00:00'`,
    [courtId, date],
  );
  const bookedSlots = new Set();
  for (const row of rows) {
    const [startHour, startMinute] = String(row.start_time).split(':').map(Number);
    const [endHour, endMinute] = String(row.end_time).split(':').map(Number);
    const bookingStart = startHour * 60 + startMinute;
    const bookingEnd = endHour * 60 + endMinute;

    for (let hour = 6; hour <= 22; hour += 1) {
      if (bookingStart < (hour + 1) * 60 && bookingEnd > hour * 60) {
        bookedSlots.add(formatTime12(`${String(hour).padStart(2, '0')}:00:00`));
      }
    }
  }
  return res.json([...bookedSlots]);
}));

app.get('/api/check_occupancy', asyncRoute(async (req, res) => {
  const courtId = parsePositiveId(req.query.court_id);
  if (!courtId) return sendError(res, 'A valid court ID is required.');
  const now = manilaDateTime();
  const [rows] = await pool.execute(
    `SELECT status FROM bookings
     WHERE court_id = ? AND date = ? AND start_time <= ? AND end_time > ?
       AND COALESCE(LOWER(status), 'pending') NOT IN ('cancelled', 'canceled', 'completed')
     LIMIT 1`,
    [courtId, now.date, now.time, now.time],
  );
  return res.json({ is_occupied: rows.length > 0, status: rows[0]?.status || 'available' });
}));

app.post('/api/book_court', requireAuth, asyncRoute(async (req, res) => {
  const courtId = parsePositiveId(req.body?.court_id);
  const date = String(req.body?.date || '');
  const startTime = parseBookingTime(req.body?.start_time);
  const amount = parseAmount(req.body?.amount);
  const addons = req.body?.addons || {};
  const paymentMethod = String(req.body?.payment_method || '').toLowerCase();
  const paymentReference = String(req.body?.payment_reference || '');
  if (!courtId) return sendError(res, 'Please select a valid court.');
  if (!isValidDateOnly(date)) return sendError(res, 'Please select a valid booking date.');
  if (!startTime || Number(startTime.slice(0, 2)) < 6 || Number(startTime.slice(0, 2)) > 22) {
    return sendError(res, 'Please select an available hourly slot between 6:00 AM and 10:00 PM.');
  }
  const currentManilaTime = manilaDateTime();
  const bookingDateTime = Number(startTime.slice(0, 2)) * 60;
  if (date < currentManilaTime.date ||
      (date === currentManilaTime.date && bookingDateTime <= currentManilaTime.minutes)) {
    return sendError(res, 'Bookings must be made for a future date and time.');
  }
  if (amount === null || amount <= 0 ||
      !['gcash', 'maya'].includes(paymentMethod) ||
      !/^\d{8,13}$/.test(paymentReference)) {
    return sendError(res, 'Please check the payment details, then try again.');
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [courts] = await connection.execute(
      'SELECT court_id, name, base_price, status FROM courts WHERE court_id = ? FOR UPDATE',
      [courtId],
    );
    if (!courts[0]) {
      await connection.rollback();
      return sendError(res, 'This court is no longer available.', 404);
    }
    if (!['active', 'available'].includes(String(courts[0].status).toLowerCase())) {
      await connection.rollback();
      return sendError(res, 'This court is not accepting bookings right now.', 409);
    }

    const hour = Number(startTime.slice(0, 2));
    const addonPrice = (addons.ball === true ? 50 : 0) +
      (addons.scoreboard === true ? 150 : 0) +
      (addons.referee === true ? 300 : 0);
    const expectedAmount = Number((
      Number(courts[0].base_price) * (hour >= 17 && hour <= 21 ? 1.2 : 1) + addonPrice
    ).toFixed(2));
    if (Math.abs(amount - expectedAmount) > 0.01) {
      await connection.rollback();
      return sendError(res, 'The booking price changed. Please review the total and try again.', 409);
    }

    const [conflicts] = await connection.execute(
      `SELECT booking_id FROM bookings
       WHERE court_id = ? AND date = ?
         AND COALESCE(LOWER(status), 'pending') NOT IN ('cancelled', 'canceled', 'completed')
         AND start_time < ADDTIME(?, '01:00:00') AND end_time > ?
       LIMIT 1 FOR UPDATE`,
      [courtId, date, startTime, startTime],
    );
    if (conflicts.length) {
      await connection.rollback();
      return sendError(res, 'This time slot is already booked. Please choose another time.', 409);
    }

    const [insert] = await connection.execute(
      `INSERT INTO bookings
        (user_id, court_id, date, start_time, end_time, amount, status, payment_status,
         payment_method, payment_reference, qr_code)
       VALUES (?, ?, ?, ?, ADDTIME(?, '01:00:00'), ?, 'pending', 'unpaid', ?, ?, ?)`,
      [
        req.user.id,
        courtId,
        date,
        startTime,
        startTime,
        expectedAmount,
        paymentMethod,
        paymentReference,
        `CS-${crypto.randomBytes(12).toString('hex').toUpperCase()}-${courtId}`,
      ],
    );

    if (req.body.is_public) {
      const spots = Math.min(20, Math.max(1, Number.parseInt(req.body.open_spots, 10) || 5));
      await connection.execute(
        'INSERT INTO public_games (booking_id, host_id, court_id, total_spots, available_spots) VALUES (?, ?, ?, ?, ?)',
        [insert.insertId, req.user.id, courtId, spots, spots],
      );
    }
    await connection.commit();
    return res.status(201).json({
      status: 'success',
      message: 'Booking request saved. An admin must verify your payment reference first, then the facility must confirm your booking. CourtSync does not process or verify payments automatically.',
      booking_id: insert.insertId,
      payment_status: 'unpaid',
    });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}));

app.get('/api/get_user_bookings', requireAuth, asyncRoute(async (req, res) => {
  const now = manilaDateTime();
  await pool.execute(
    `UPDATE bookings SET status = 'completed'
     WHERE COALESCE(LOWER(status), 'pending') IN ('active', 'confirmed', 'attended')
       AND COALESCE(LOWER(payment_status), 'unpaid') = 'paid'
       AND (date < ? OR (date = ? AND end_time <= ?))`,
    [now.date, now.date, now.time],
  );
  const [rows] = await pool.execute(
    `SELECT b.*, c.name AS court_name, c.location, c.sport_type, u.name AS user_name,
            pra.action AS payment_review_action, pra.reason AS payment_review_reason,
            pra.reviewed_at AS payment_reviewed_at
     FROM bookings b
     LEFT JOIN courts c ON c.court_id = b.court_id
     LEFT JOIN users u ON u.user_id = b.user_id
     LEFT JOIN payment_review_audit pra ON pra.review_id = (
       SELECT MAX(review_id) FROM payment_review_audit WHERE booking_id = b.booking_id
     )
     WHERE b.user_id = ? ORDER BY b.date DESC, b.start_time DESC`,
    [req.user.id],
  );
  return res.json(rows);
}));

app.get('/api/get_player_notifications', requireAuth, allowRoles('player'), asyncRoute(async (req, res) => {
  const [notifications] = await pool.execute(
    `SELECT notification_id, booking_id, type, title, message, created_at, read_at
     FROM player_notifications
     WHERE user_id = ?
     ORDER BY created_at DESC, notification_id DESC
     LIMIT 20`,
    [req.user.id],
  );
  const [[counts]] = await pool.execute(
    'SELECT COUNT(*) AS unread_count FROM player_notifications WHERE user_id = ? AND read_at IS NULL',
    [req.user.id],
  );
  return res.json({
    status: 'success',
    notifications,
    unread_count: Number(counts.unread_count || 0),
  });
}));

app.post('/api/mark_player_notifications_read', requireAuth, allowRoles('player'), asyncRoute(async (req, res) => {
  const hasNotificationId = req.body?.notification_id !== undefined && req.body?.notification_id !== null;
  const notificationId = hasNotificationId ? parsePositiveId(req.body.notification_id) : null;
  if (hasNotificationId && !notificationId) return sendError(res, 'A valid notification ID is required.');

  if (notificationId) {
    await pool.execute(
      `UPDATE player_notifications SET read_at = CURRENT_TIMESTAMP
       WHERE notification_id = ? AND user_id = ? AND read_at IS NULL`,
      [notificationId, req.user.id],
    );
  } else {
    await pool.execute(
      `UPDATE player_notifications SET read_at = CURRENT_TIMESTAMP
       WHERE user_id = ? AND read_at IS NULL`,
      [req.user.id],
    );
  }
  return res.json({ status: 'success' });
}));

app.post('/api/cancel_booking', requireAuth, asyncRoute(async (req, res) => {
  const bookingId = parsePositiveId(req.body?.booking_id);
  if (!bookingId) return sendError(res, 'Booking ID is missing.');
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [bookings] = await connection.execute(
      'SELECT status, payment_status FROM bookings WHERE booking_id = ? AND user_id = ? FOR UPDATE',
      [bookingId, req.user.id],
    );
    if (!bookings[0]) {
      await connection.rollback();
      return sendError(res, 'Booking not found.', 404);
    }

    if (String(bookings[0].payment_status || 'unpaid').toLowerCase() === 'paid') {
      await connection.rollback();
      return sendError(res, 'Payment has been verified. This booking cannot be cancelled until a refund workflow is available.', 409);
    }
    if (!['pending', 'confirmed', 'active'].includes(String(bookings[0].status || '').toLowerCase())) {
      await connection.rollback();
      return sendError(res, 'This booking can no longer be cancelled.', 409);
    }

    await connection.execute(
      "UPDATE bookings SET status = 'cancelled' WHERE booking_id = ?",
      [bookingId],
    );
    await connection.execute(
      "UPDATE public_games SET status = 'Closed' WHERE booking_id = ?",
      [bookingId],
    );
    await connection.commit();
    return res.json({ status: 'success', message: 'Booking cancelled successfully.' });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}));

app.post('/api/update_booking_status', requireAuth, allowRoles('admin', 'owner'), asyncRoute(async (req, res) => {
  const bookingId = parsePositiveId(req.body?.booking_id);
  const status = String(req.body?.status || '').toLowerCase();
  if (!bookingId || !['confirmed', 'cancelled'].includes(status)) {
    return sendError(res, 'A valid booking and status are required.');
  }
  const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';
  if (status === 'cancelled' && (!reason || reason.length > 500)) {
    return sendError(res, 'A decline reason of 1 to 500 characters is required.');
  }
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [bookings] = await connection.execute(
      'SELECT court_id, user_id, date, start_time, status, payment_status FROM bookings WHERE booking_id = ? FOR UPDATE',
      [bookingId],
    );
    if (!bookings[0]) {
      await connection.rollback();
      return sendError(res, 'Booking not found.', 404);
    }
    const court = await getCourtForUser(connection, bookings[0].court_id, req.user);
    if (court === false) {
      await connection.rollback();
      return sendError(res, 'You do not have permission to update this booking.', 403);
    }
    if (!court) {
      await connection.rollback();
      return sendError(res, 'Court not found.', 404);
    }
    if (String(bookings[0].status || 'pending').toLowerCase() !== 'pending') {
      await connection.rollback();
      return sendError(res, 'This booking has already been reviewed.', 409);
    }

    const isPaid = String(bookings[0].payment_status || 'unpaid').toLowerCase() === 'paid';
    if (status === 'confirmed' && !isPaid) {
      await connection.rollback();
      return sendError(res, 'Payment must be verified before this booking can be confirmed.', 409);
    }
    if (status === 'cancelled' && isPaid) {
      await connection.rollback();
      return sendError(res, 'Payment has been verified. This booking cannot be cancelled until a refund workflow is available.', 409);
    }

    await connection.execute(
      'UPDATE bookings SET status = ?, booking_rejection_reason = ? WHERE booking_id = ?',
      [status, status === 'cancelled' ? reason : null, bookingId],
    );
    if (status === 'cancelled') {
      await connection.execute(
        "UPDATE public_games SET status = 'Closed' WHERE booking_id = ?",
        [bookingId],
      );
    }
    await createPlayerNotification(connection, {
      userId: bookings[0].user_id,
      bookingId,
      type: status === 'confirmed' ? 'booking_confirmed' : 'booking_rejected',
      title: status === 'confirmed' ? 'Booking confirmed' : 'Booking request declined',
      message: status === 'confirmed'
        ? `Your booking at ${court.name} on ${bookings[0].date} at ${formatTime12(bookings[0].start_time)} is confirmed.`
        : `Your booking request at ${court.name} on ${bookings[0].date} was declined. Reason: ${reason}`,
    });
    await connection.commit();
    return res.json({ status: 'success', message: 'Booking updated successfully.' });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}));

app.get('/api/get_payment_review_queue', requireAuth, allowRoles('admin'), asyncRoute(async (_req, res) => {
  const [pending] = await pool.execute(
    `SELECT b.booking_id, b.date AS booking_date, b.start_time, b.end_time, b.amount,
            b.status AS booking_status, b.payment_method, b.payment_reference, b.created_at,
            COALESCE(u.name, b.user_name, 'Unknown player') AS player_name,
            COALESCE(c.name, b.court_name, 'Venue unavailable') AS court_name
     FROM bookings b
     LEFT JOIN users u ON u.user_id = b.user_id
     LEFT JOIN courts c ON c.court_id = b.court_id
     WHERE COALESCE(b.payment_status, 'unpaid') = 'unpaid'
       AND b.payment_reference IS NOT NULL AND b.payment_reference <> ''
       AND COALESCE(LOWER(b.status), 'pending') NOT IN ('cancelled', 'canceled')
       AND NOT EXISTS (
         SELECT 1 FROM payment_review_audit pra WHERE pra.booking_id = b.booking_id
       )
     ORDER BY b.created_at ASC LIMIT 100`,
  );
  const [history] = await pool.execute(
    `SELECT review_id, booking_id, reviewer_name, action, payment_reference, payment_method,
            amount, player_name, court_name, booking_date, start_time, end_time,
            booking_status_before, booking_status_after, payment_status_before,
            payment_status_after, reason, reviewed_at
     FROM payment_review_audit
     ORDER BY reviewed_at DESC LIMIT 100`,
  );
  return res.json({ status: 'success', pending, history });
}));

app.post('/api/review_booking_payment', requireAuth, allowRoles('admin'), asyncRoute(async (req, res) => {
  const bookingId = parsePositiveId(req.body?.booking_id);
  if (!bookingId) return sendError(res, 'A valid booking ID is required.');

  const action = String(req.body?.action || '');
  if (!['approved', 'rejected'].includes(action)) {
    return sendError(res, 'Choose whether to approve or reject this payment.');
  }
  const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';
  if (action === 'rejected' && (!reason || reason.length > 500)) {
    return sendError(res, 'A rejection reason of 1 to 500 characters is required.');
  }

  const result = await recordPaymentReview({
    bookingId,
    reviewer: req.user,
    action,
    reason: action === 'rejected' ? reason : null,
  });
  if (result.error) return sendError(res, result.error, result.status);
  return res.json({
    status: 'success',
    message: action === 'approved'
      ? 'Payment marked as received after review.'
      : 'Payment rejected and booking cancelled to release the time slot.',
    data: result,
  });
}));

app.post('/api/confirm_booking_payment', requireAuth, allowRoles('admin'), asyncRoute(async (req, res) => {
  const bookingId = parsePositiveId(req.body?.booking_id);
  if (!bookingId) return sendError(res, 'A valid booking ID is required.');

  const result = await recordPaymentReview({
    bookingId,
    reviewer: req.user,
    action: 'approved',
  });
  if (result.error) return sendError(res, result.error, result.status);
  return res.json({
    status: 'success',
    message: 'Payment marked as received. Confirm only after verifying the transaction outside CourtSync.',
  });
}));

app.get('/api/get_admin_stats', requireAuth, allowRoles('admin'), asyncRoute(async (_req, res) => {
  const [[counts]] = await pool.query(
    `SELECT COUNT(*) AS total_bookings,
            COALESCE(SUM(IF(payment_status = 'paid', amount, 0)), 0) AS total_revenue,
            COALESCE(SUM(IF(payment_status = 'paid' AND date = CURRENT_DATE(), amount, 0)), 0) AS today_revenue,
            COALESCE(SUM(IF(LOWER(status) IN ('pending', 'confirmed') AND date >= CURRENT_DATE(), 1, 0)), 0) AS active_bookings
     FROM bookings`,
  );
  const [[players]] = await pool.query(
    "SELECT COUNT(*) AS total_players FROM users WHERE role = 'player'",
  );
  const [[courts]] = await pool.query(
    `SELECT COUNT(*) AS idle_courts
     FROM courts c
     WHERE LOWER(COALESCE(c.status, 'active')) <> 'maintenance'
       AND NOT EXISTS (
         SELECT 1
         FROM bookings b
         WHERE b.court_id = c.court_id
           AND b.date = CURRENT_DATE()
           AND LOWER(b.status) IN ('pending', 'confirmed')
           AND b.start_time <= CURRENT_TIME()
           AND ADDTIME(b.start_time, '01:00:00') > CURRENT_TIME()
       )`,
  );
  const [[peak]] = await pool.query(
    'SELECT start_time, COUNT(*) AS popularity FROM bookings GROUP BY start_time ORDER BY popularity DESC LIMIT 1',
  );
  const [recent] = await pool.query(
    `SELECT b.booking_id, b.booking_id AS id, u.name AS player_name, c.name AS court_name,
            b.date, b.start_time, b.amount, b.status, b.payment_status,
            b.payment_method, b.payment_reference
     FROM bookings b
     LEFT JOIN users u ON u.user_id = b.user_id
     LEFT JOIN courts c ON c.court_id = b.court_id
     ORDER BY b.created_at DESC LIMIT 5`,
  );
  return res.json({
    total_bookings: counts.total_bookings,
    total_revenue: counts.total_revenue,
    today_revenue: counts.today_revenue,
    active_bookings: counts.active_bookings,
    total_players: players.total_players,
    idle_courts: courts.idle_courts,
    peak_hour: peak?.start_time ? formatTime12(peak.start_time) : 'Not enough data',
    recent_bookings: recent,
  });
}));

app.get('/api/get_revenue_report', requireAuth, allowRoles('admin', 'owner'), asyncRoute(async (req, res) => {
  const period = String(req.query.period || 'week').toLowerCase();
  const periodDays = period === 'week' ? 7 : period === 'month' ? 30 : null;
  if (!periodDays) return sendError(res, 'Choose a weekly or monthly report period.');

  const ownerFilter = req.user.role === 'owner' ? 'AND c.owner_id = ?' : '';
  const parameters = req.user.role === 'owner' ? [req.user.id] : [];
  const [daily] = await pool.execute(
    `SELECT DATE_FORMAT(b.date, '%Y-%m-%d') AS report_date,
            COALESCE(SUM(IF(LOWER(COALESCE(b.payment_status, 'unpaid')) = 'paid', b.amount, 0)), 0) AS collected_revenue,
            COALESCE(SUM(IF(
              LOWER(COALESCE(b.payment_status, 'unpaid')) <> 'paid'
              AND LOWER(COALESCE(b.status, 'pending')) NOT IN ('cancelled', 'canceled'),
              b.amount,
              0
            )), 0) AS pending_revenue,
            COUNT(*) AS booking_count,
            COALESCE(SUM(IF(LOWER(COALESCE(b.payment_status, 'unpaid')) = 'paid', 1, 0)), 0) AS paid_bookings
     FROM bookings b
     LEFT JOIN courts c ON c.court_id = b.court_id
     WHERE b.date >= DATE_SUB(CURRENT_DATE(), INTERVAL ${periodDays - 1} DAY)
       AND b.date <= CURRENT_DATE()
       ${ownerFilter}
     GROUP BY DATE(b.date)
     ORDER BY DATE(b.date) ASC`,
    parameters,
  );
  const totals = daily.reduce((summary, row) => ({
    collected_revenue: summary.collected_revenue + Number(row.collected_revenue || 0),
    pending_revenue: summary.pending_revenue + Number(row.pending_revenue || 0),
    booking_count: summary.booking_count + Number(row.booking_count || 0),
    paid_bookings: summary.paid_bookings + Number(row.paid_bookings || 0),
  }), {
    collected_revenue: 0,
    pending_revenue: 0,
    booking_count: 0,
    paid_bookings: 0,
  });

  return res.json({ status: 'success', period, totals, daily });
}));

app.get('/api/get_stats', asyncRoute(async (_req, res) => {
  const [[facilities]] = await pool.query('SELECT COUNT(*) AS total FROM courts');
  const [[matches]] = await pool.query('SELECT COUNT(*) AS total FROM bookings');
  return res.json({
    status: 'success',
    facilities: facilities.total,
    matches: matches.total,
    sync: 100,
  });
}));

app.get('/api/get_recent_bookings', requireAuth, allowRoles('owner', 'admin'), asyncRoute(async (req, res) => {
  const ownerFilter = req.user.role === 'owner' ? 'WHERE c.owner_id = ?' : '';
  const parameters = req.user.role === 'owner' ? [req.user.id] : [];
  const [rows] = await pool.execute(
    `SELECT b.*, b.booking_id AS id, b.date AS booking_date,
            c.name AS court_name, u.name AS user_name
     FROM bookings b
     LEFT JOIN courts c ON c.court_id = b.court_id
     LEFT JOIN users u ON u.user_id = b.user_id
     ${ownerFilter}
     ORDER BY b.created_at DESC LIMIT 10`,
    parameters,
  );
  return res.json({ status: 'success', data: rows });
}));

app.get('/api/get_lobbies', asyncRoute(async (_req, res) => {
  return res.json(await fetchOpenLobbies());
}));

app.get('/api/get_public_games', asyncRoute(async (_req, res) => {
  return res.json(await fetchOpenLobbies());
}));

app.post('/api/join_game', requireAuth, asyncRoute(async (req, res) => {
  const gameId = parsePositiveId(req.body?.game_id);
  if (!gameId) return sendError(res, 'A valid game is required.');
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [games] = await connection.execute(
      `SELECT pg.id, pg.host_id, pg.total_spots, pg.available_spots, pg.status AS game_status,
              b.date, b.start_time, b.status AS booking_status, b.payment_status
       FROM public_games pg
       JOIN bookings b ON b.booking_id = pg.booking_id
                     AND b.user_id = pg.host_id AND b.court_id = pg.court_id
       WHERE pg.id = ? FOR UPDATE`,
      [gameId],
    );
    if (!games[0]) {
      await connection.rollback();
      return sendError(res, 'This game is already full or unavailable.');
    }
    const game = games[0];
    if (Number(game.host_id) === Number(req.user.id)) {
      await connection.rollback();
      return sendError(res, 'You are hosting this lobby and are already counted as a player.');
    }
    const now = manilaDateTime();
    const gameDate = String(game.date).slice(0, 10);
    const [gameHour, gameMinute] = String(game.start_time).split(':').map(Number);
    if (gameDate < now.date || (gameDate === now.date && gameHour * 60 + gameMinute <= now.minutes)) {
      await connection.rollback();
      return sendError(res, 'This game has already started or passed.', 409);
    }
    if (String(game.booking_status).toLowerCase() !== 'confirmed' ||
        String(game.payment_status).toLowerCase() !== 'paid') {
      await connection.rollback();
      return sendError(res, 'The host booking must be confirmed and paid before players can join.', 409);
    }
    if (String(game.game_status).toLowerCase() !== 'open' || Number(game.available_spots) < 1) {
      await connection.rollback();
      return sendError(res, 'This game is already full or unavailable.', 409);
    }

    const [existing] = await connection.execute(
      'SELECT id FROM game_participants WHERE game_id = ? AND user_id = ? LIMIT 1',
      [gameId, req.user.id],
    );
    if (existing.length) {
      await connection.rollback();
      return sendError(res, 'You have already joined this game.', 409);
    }
    await connection.execute(
      'INSERT INTO game_participants (game_id, user_id) VALUES (?, ?)',
      [gameId, req.user.id],
    );
    const remaining = Number(game.available_spots) - 1;
    await connection.execute(
      "UPDATE public_games SET available_spots = ?, status = IF(? = 0, 'Full', status) WHERE id = ?",
      [remaining, remaining, gameId],
    );
    await connection.commit();
    return res.json({
      status: 'success',
      message: 'You joined the squad lobby. Coordinate your share directly with the host; CourtSync does not collect player split payments.',
      available_spots: remaining,
    });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}));

app.post('/api/leave_game', requireAuth, asyncRoute(async (req, res) => {
  const gameId = parsePositiveId(req.body?.game_id);
  if (!gameId) return sendError(res, 'A valid game is required.');

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [games] = await connection.execute(
      `SELECT pg.id, pg.host_id, pg.total_spots, pg.available_spots, pg.status AS game_status,
              b.date, b.start_time, b.status AS booking_status, b.payment_status
       FROM public_games pg
       JOIN bookings b ON b.booking_id = pg.booking_id
                     AND b.user_id = pg.host_id AND b.court_id = pg.court_id
       WHERE pg.id = ? FOR UPDATE`,
      [gameId],
    );
    if (!games[0]) {
      await connection.rollback();
      return sendError(res, 'Lobby not found.', 404);
    }
    if (Number(games[0].host_id) === Number(req.user.id)) {
      await connection.rollback();
      return sendError(res, 'The host cannot leave their own lobby. Cancel the booking instead.');
    }

    const [result] = await connection.execute(
      'DELETE FROM game_participants WHERE game_id = ? AND user_id = ?',
      [gameId, req.user.id],
    );
    if (!result.affectedRows) {
      await connection.rollback();
      return sendError(res, 'You have not joined this lobby.', 404);
    }

    const availableSpots = Math.min(
      Number(games[0].total_spots),
      Number(games[0].available_spots) + 1,
    );
    const now = manilaDateTime();
    const gameDate = String(games[0].date).slice(0, 10);
    const [gameHour, gameMinute] = String(games[0].start_time).split(':').map(Number);
    const isFuture = gameDate > now.date || (gameDate === now.date && gameHour * 60 + gameMinute > now.minutes);
    const canReopen = isFuture &&
      String(games[0].booking_status).toLowerCase() === 'confirmed' &&
      String(games[0].payment_status).toLowerCase() === 'paid' &&
      availableSpots > 0;
    await connection.execute(
      "UPDATE public_games SET available_spots = ?, status = ? WHERE id = ?",
      [availableSpots, canReopen ? 'open' : 'Closed', gameId],
    );
    await connection.commit();
    return res.json({ status: 'success', message: 'You left the squad lobby.', available_spots: availableSpots });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}));

app.get('/api/get_reviews', asyncRoute(async (_req, res) => {
  const [reviews] = await pool.query(
    'SELECT user_name, user_role, rating, comment, created_at FROM reviews ORDER BY created_at DESC LIMIT 6',
  );
  const [[average]] = await pool.query('SELECT COALESCE(AVG(rating), 5) AS average FROM reviews');
  return res.json({ status: 'success', reviews, average: Number(average.average) });
}));

app.post('/api/submit_review', optionalAuth, asyncRoute(async (req, res) => {
  const rating = Number(req.body?.rating);
  const comment = String(req.body?.comment || '').trim();
  const userName = req.user?.name || String(req.body?.user_name || '').trim();
  if (!userName || !Number.isInteger(rating) || rating < 1 || rating > 5 || !comment) {
    return sendError(res, 'Please provide your name, a rating from 1 to 5, and a comment.');
  }
  await pool.execute(
    'INSERT INTO reviews (user_name, user_role, rating, comment) VALUES (?, ?, ?, ?)',
    [userName, req.user ? 'Verified Player' : 'Player', rating, comment],
  );
  return res.status(201).json({ status: 'success', message: 'Review submitted successfully.' });
}));

app.post('/api/submit_ticket', optionalAuth, asyncRoute(async (req, res) => {
  const category = String(req.body?.category || '').trim();
  const message = String(req.body?.message || '').trim();
  const name = req.user?.name || String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim();
  if (!category || !message || !name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return sendError(res, 'Please provide your name, a valid email, ticket category, and message.');
  }
  await pool.execute(
    "INSERT INTO support_tickets (user_id, name, email, category, message, status) VALUES (?, ?, ?, ?, ?, 'open')",
    [req.user?.id || null, name, email, category, message],
  );
  return res.status(201).json({ status: 'success', message: 'Ticket submitted successfully.' });
}));

app.post('/api/chat', asyncRoute(async (req, res) => {
  const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
  if (!message || message.length > 500) {
    return sendError(res, 'Please enter a message of 1 to 500 characters.');
  }

  let courts = [];
  if (needsCourtListings(message)) {
    [courts] = await pool.query(
      `SELECT name, sport_type, location, base_price, status
       FROM courts
       WHERE LOWER(COALESCE(status, 'active')) IN ('active', 'available')
       ORDER BY name`,
    );
  }
  return res.json({ status: 'success', reply: getChatbotReply(message, courts) });
}));

app.post('/api/update_profile', requireAuth, asyncRoute(async (req, res) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return sendError(res, 'Please provide a name and a valid email address.');
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.execute(
      `UPDATE users SET name = ?, email = ?, emergency_contact_name = ?,
       emergency_contact_phone = ?, medical_notes = ? WHERE user_id = ?`,
      [
        name,
        email,
        req.body.emergency_contact_name || '',
        req.body.emergency_contact_phone || '',
        req.body.medical_notes || '',
        req.user.id,
      ],
    );
    if (req.body.password) {
      if (String(req.body.password).length < 8) {
        await connection.rollback();
        return sendError(res, 'Your new password must contain at least 8 characters.');
      }
      const passwordHash = await bcrypt.hash(String(req.body.password), 12);
      await connection.execute('UPDATE users SET password_hash = ? WHERE user_id = ?', [passwordHash, req.user.id]);
    }
    const [[user]] = await connection.execute(
      'SELECT user_id, name, email, role, emergency_contact_name, emergency_contact_phone, medical_notes FROM users WHERE user_id = ?',
      [req.user.id],
    );
    await connection.commit();
    const updatedUser = { ...user, id: user.user_id };
    return res.json({
      status: 'success',
      message: 'Profile updated successfully.',
      user: updatedUser,
      token: jwt.sign(
        { id: updatedUser.id, name: updatedUser.name, role: updatedUser.role },
        jwtSecret,
        { expiresIn: '12h' },
      ),
    });
  } catch (error) {
    await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') return sendError(res, 'That email address is already in use.', 409);
    throw error;
  } finally {
    connection.release();
  }
}));

app.post('/api/scan_ticket', requireAuth, allowRoles('owner', 'admin'), asyncRoute(async (req, res) => {
  const qrCode = String(req.body?.qr_code || '').trim();
  if (!qrCode) return sendError(res, 'No QR code provided.');
  const [rows] = await pool.execute(
    `SELECT b.booking_id, b.status, b.payment_status, b.date, b.start_time, b.end_time, b.qr_code,
            u.name AS player, c.name AS court, c.sport_type AS sport
     FROM bookings b
     LEFT JOIN users u ON u.user_id = b.user_id
     LEFT JOIN courts c ON c.court_id = b.court_id
     WHERE b.qr_code = ? LIMIT 1`,
    [qrCode],
  );
  const booking = rows[0];
  if (!booking) return sendError(res, 'Invalid ticket. No booking was found.', 404);
  const status = String(booking.status).toLowerCase();
  if (['attended', 'completed'].includes(status)) return sendError(res, 'Ticket has already been used.');
  if (['cancelled', 'canceled'].includes(status)) return sendError(res, 'This ticket was cancelled.');
  if (!['confirmed', 'active'].includes(status) || String(booking.payment_status).toLowerCase() !== 'paid') {
    return sendError(res, 'This ticket is valid only after the booking is confirmed and payment is verified.', 409);
  }
  const [update] = await pool.execute(
    `UPDATE bookings SET status = 'attended'
     WHERE booking_id = ? AND LOWER(status) IN ('confirmed', 'active') AND LOWER(payment_status) = 'paid'`,
    [booking.booking_id],
  );
  if (!update.affectedRows) return sendError(res, 'This ticket is no longer valid for check-in.', 409);
  return res.json({
    status: 'success',
    message: 'Valid! Player checked in.',
    booking: {
      player: booking.player,
      court: booking.court,
      sport: booking.sport,
      time: `${formatTime12(booking.start_time)} - ${formatTime12(booking.end_time)}`,
      status: 'VALIDATED',
    },
  });
}));

app.use((error, _req, res, _next) => {
  void _next;
  console.error(error);
  if (error instanceof multer.MulterError) return sendError(res, 'The uploaded files exceed the allowed size or count.', 400);
  if (error.message.startsWith('Upload a JPG')) return sendError(res, error.message, 400);
  if (error.code === 'ER_NO_SUCH_TABLE' || error.code === 'ER_BAD_FIELD_ERROR') {
    return sendError(res, 'The database schema is missing required tables or columns. Apply the current CourtSync SQL schema.', 500);
  }
  return sendError(res, 'The server could not complete the request.', 500);
});

export async function startServer() {
  try {
    await pool.query('SELECT 1');
    await pool.query(
      `CREATE TABLE IF NOT EXISTS payment_review_audit (
        review_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        booking_id INT NOT NULL,
        reviewer_user_id INT NOT NULL,
        reviewer_name VARCHAR(100) NOT NULL,
        action ENUM('approved', 'rejected') NOT NULL,
        payment_reference VARCHAR(32) NOT NULL,
        payment_method VARCHAR(20) DEFAULT NULL,
        amount DECIMAL(10,2) NOT NULL,
        player_name VARCHAR(100) NOT NULL,
        court_name VARCHAR(100) NOT NULL,
        booking_date DATE NOT NULL,
        start_time TIME NOT NULL,
        end_time TIME NOT NULL,
        booking_status_before VARCHAR(50) DEFAULT NULL,
        booking_status_after VARCHAR(50) DEFAULT NULL,
        payment_status_before VARCHAR(20) NOT NULL,
        payment_status_after VARCHAR(20) NOT NULL,
        reason VARCHAR(500) DEFAULT NULL,
        reviewed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (review_id),
        KEY idx_payment_review_booking (booking_id),
        KEY idx_payment_review_reviewed_at (reviewed_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci`,
    );
    await pool.query(
      `CREATE TABLE IF NOT EXISTS player_notifications (
        notification_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        user_id INT NOT NULL,
        booking_id INT DEFAULT NULL,
        type VARCHAR(40) NOT NULL,
        title VARCHAR(120) NOT NULL,
        message TEXT NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        read_at DATETIME DEFAULT NULL,
        PRIMARY KEY (notification_id),
        KEY idx_player_notifications_user_created (user_id, created_at),
        KEY idx_player_notifications_user_read (user_id, read_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci`,
    );
    const [bookingColumns] = await pool.query(
      "SHOW COLUMNS FROM bookings LIKE 'booking_rejection_reason'",
    );
    if (!bookingColumns.length) {
      await pool.query(
        'ALTER TABLE bookings ADD COLUMN booking_rejection_reason VARCHAR(500) DEFAULT NULL',
      );
    }
    app.listen(port, () => {
      console.log(`CourtSync Node API listening on http://localhost:${port}`);
    });
  } catch (error) {
    console.error('Could not connect to or initialize MySQL:', error.message);
    process.exit(1);
  }
}

export default app;
