# 🏀 CourtSync - Sports Facility Management & Booking System

![CourtSync Banner](https://images.unsplash.com/photo-1546519638-68e109498ffc?q=80&w=1200&auto=format&fit=crop)

## 📖 Overview
CourtSync is a comprehensive, full-stack sports facility booking platform developed as a Capstone Project. It bridges the gap between facility owners and athletes by providing a seamless digital reservation system. CourtSync eliminates double-bookings, introduces dynamic pricing algorithms, and provides digital QR ticketing for a modernized facility management experience.

## ✨ Key Features
- **User Authentication & Role Management:** Secure login and registration for standard players and administrative facility owners.
- **Dynamic Grid & Filtering:** Instantly filter courts by sport category (Basketball, Badminton, Tennis, Volleyball) or search by location.
- **Smart Booking System:** Select specific dates and times with built-in validation to prevent overlapping reservations.
- **AI-Inspired Dynamic Pricing:** Automatically calculates a 20% peak-hour surge rate for bookings between 5:00 PM and 9:00 PM.
- **Digital QR Tickets & PDF Receipts:** Generates unique QR codes for every booking. Players can download a beautifully formatted PDF receipt of their ticket.
- **CourtSync Support Assistant:** Answers common booking, pricing, payment, cancellation, and lobby questions from the application’s actual behavior, and can recommend currently active courts from live listings.
- **Admin Dashboard & CRUD Operations:** Facility owners can view revenue analytics, manage pending bookings, and add or delete courts in real-time.
- **Modern UI/UX:** Fully responsive design featuring a system-wide Dark/Light mode toggle for optimal accessibility.

## 🛠️ Technology Stack
- **Frontend:** React.js, Vite, Tailwind CSS, React Router
- **Backend:** Node.js, Express REST API, JWT authentication
- **Database:** MySQL
- **Local database environment:** XAMPP MySQL

## 🚀 Installation & Setup Guide

### 1. Database Configuration
1. Ensure **XAMPP** is installed and running (Start MySQL; Apache is needed to serve the production frontend).
2. Open phpMyAdmin (`http://localhost/phpmyadmin`).
3. Create a new database named `courtsync_db`.
4. Import `courtsync_db.sql` for a new database.
5. For an existing database, do not re-import the dump. Apply any unapplied SQL scripts in `api/migrations/` instead.

### 2. Configure and run the Node.js API
1. Install Node.js, then install the project dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` only if you do not already have a `.env` file. Otherwise, add the database and API settings from `.env.example` to your existing file without replacing its current values.
3. Set a private, random `JWT_SECRET` of at least 32 characters in `.env`. Never share or commit it; the API refuses to start without one.
4. Start the API from the root `backend.js` entry point:
   ```bash
   npm run server
   ```
   The API connects to the XAMPP MySQL database and listens on `http://localhost:3001`.

### 3. Run the frontend
Open a second terminal in the project directory and run:
   ```bash
   npm run dev
   ```
The Vite development server uses the Node API at `http://localhost:3001/api` by default. To use another API address, set `VITE_API_BASE_URL` before building.

The existing PHP files under `api/` are retained for reference but are no longer called by the frontend.

### 4. Deploy the frontend and Node API to Vercel
The repository includes `vercel.json` and a catch-all Node function in `api/[...path].js`. Import the repository into Vercel and deploy with the Vite framework, `npm run build`, and `dist` as the output directory (these are also set in `vercel.json`).

Add these environment variables in the Vercel project settings:
- `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME` for a publicly reachable hosted MySQL database. The XAMPP database at `localhost` is not reachable from Vercel.
- `JWT_SECRET`: a private random value at least 32 characters long.
- `FRONTEND_ORIGINS`: the deployed frontend origin, such as `https://your-project.vercel.app`. Add any preview origins you need.
- `VITE_API_BASE_URL=/api` (or leave it unset; the frontend defaults to the same-origin API).

Vercel function storage is temporary. Court image uploads written during a request go to `/tmp` and are not durable across deployments or instances; use persistent object storage for production uploads. Keep `.env` local and never add credentials to the repository.

**Manual payment note:** Checkout only records the selected GCash/Maya method and a reference number. It does not charge a wallet or verify a transaction. Users should only submit a reference after paying using payment instructions arranged with the venue. Bookings remain unpaid until an administrator verifies the transaction outside CourtSync and explicitly marks it received in the admin dashboard.

**Squad lobby note:** A public lobby is created with a public court booking and becomes joinable after the host booking is confirmed and marked paid by an administrator. Players join or leave through the lobby details page. Any displayed player split is an estimate; payment between players and the host happens outside CourtSync.