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
- **Admin Dashboard & CRUD Operations:** Facility owners can view revenue analytics, manage pending bookings, and add or delete courts in real-time.
- **Modern UI/UX:** Fully responsive design featuring a system-wide Dark/Light mode toggle for optimal accessibility.

## 🛠️ Technology Stack
- **Frontend:** React.js, Vite, Tailwind CSS, React Router
- **Backend:** PHP (RESTful API), PDO
- **Database:** MySQL
- **Environment:** XAMPP Server

## 🚀 Installation & Setup Guide

### 1. Database Configuration
1. Ensure **XAMPP** is installed and running (Start Apache and MySQL).
2. Open phpMyAdmin (`http://localhost/phpmyadmin`).
3. Create a new database named `courtsync_db`.
4. Import your SQL schema to create the `users`, `courts`, and `bookings` tables.

### 2. Backend Setup
1. Navigate to your XAMPP `htdocs` folder (`C:\xampp\htdocs`).
2. Create a folder named `courtsync`.
3. Place the `api` folder containing all PHP scripts (`db_connect.php`, `login_user.php`, etc.) inside the `courtsync` directory.

### 3. Frontend Setup
1. Open your terminal in the main React project directory.
2. Install the required dependencies:
   ```bash
   npm install