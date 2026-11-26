ALTER TABLE bookings
    CHANGE COLUMN id booking_id INT(11) NOT NULL AUTO_INCREMENT,
    MODIFY COLUMN user_name VARCHAR(100) NULL,
    MODIFY COLUMN court_name VARCHAR(100) NULL,
    MODIFY COLUMN booking_date DATE NULL,
    ADD COLUMN user_id INT(11) NULL AFTER booking_id,
    ADD COLUMN court_id INT(11) NULL AFTER user_id,
    ADD COLUMN date DATE NULL AFTER booking_date,
    ADD COLUMN start_time TIME NULL AFTER date,
    ADD COLUMN end_time TIME NULL AFTER start_time,
    ADD COLUMN payment_status ENUM('unpaid', 'paid') NOT NULL DEFAULT 'unpaid' AFTER status,
    ADD COLUMN payment_method VARCHAR(20) NULL AFTER payment_status,
    ADD COLUMN payment_reference VARCHAR(32) NULL AFTER payment_method,
    ADD COLUMN qr_code VARCHAR(255) NULL AFTER payment_reference,
    ADD INDEX idx_bookings_user_id (user_id),
    ADD INDEX idx_bookings_court_schedule (court_id, date, start_time, end_time);

UPDATE bookings b
LEFT JOIN users u ON u.name = b.user_name
LEFT JOIN courts c ON TRIM(c.name) = TRIM(b.court_name)
SET b.user_id = u.user_id,
    b.court_id = c.court_id,
    b.date = b.booking_date
WHERE b.user_id IS NULL
   OR b.court_id IS NULL
   OR b.date IS NULL;
