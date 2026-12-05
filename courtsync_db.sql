-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Aug 22, 2026 at 05:11 AM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `courtsync_db`
--

-- --------------------------------------------------------

--
-- Table structure for table `bookings`
--

CREATE TABLE `bookings` (
  `booking_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `court_id` int(11) NOT NULL,
  `date` date NOT NULL,
  `start_time` time NOT NULL,
  `end_time` time NOT NULL,
  `amount` decimal(10,2) NOT NULL DEFAULT 0.00,
  `status` varchar(50) DEFAULT 'pending',
  `payment_status` enum('unpaid','paid') DEFAULT 'unpaid',
  `payment_method` varchar(20) DEFAULT NULL,
  `payment_reference` varchar(32) DEFAULT NULL,
  `booking_rejection_reason` varchar(500) DEFAULT NULL,
  `user_name` varchar(100) DEFAULT NULL,
  `court_name` varchar(100) DEFAULT NULL,
  `booking_date` date DEFAULT NULL,
  `qr_code` varchar(255) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Table structure for table `payment_review_audit`
--

CREATE TABLE `payment_review_audit` (
  `review_id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `booking_id` int(11) NOT NULL,
  `reviewer_user_id` int(11) NOT NULL,
  `reviewer_name` varchar(100) NOT NULL,
  `action` enum('approved','rejected') NOT NULL,
  `payment_reference` varchar(32) NOT NULL,
  `payment_method` varchar(20) DEFAULT NULL,
  `amount` decimal(10,2) NOT NULL,
  `player_name` varchar(100) NOT NULL,
  `court_name` varchar(100) NOT NULL,
  `booking_date` date NOT NULL,
  `start_time` time NOT NULL,
  `end_time` time NOT NULL,
  `booking_status_before` varchar(50) DEFAULT NULL,
  `booking_status_after` varchar(50) DEFAULT NULL,
  `payment_status_before` varchar(20) NOT NULL,
  `payment_status_after` varchar(20) NOT NULL,
  `reason` varchar(500) DEFAULT NULL,
  `reviewed_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`review_id`),
  KEY `idx_payment_review_booking` (`booking_id`),
  KEY `idx_payment_review_reviewed_at` (`reviewed_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `bookings`
--

INSERT INTO `bookings` (`booking_id`, `user_id`, `court_id`, `date`, `start_time`, `end_time`, `status`, `payment_status`, `qr_code`, `created_at`) VALUES
(10, 3, 7, '2026-08-21', '01:00:00', '18:03:00', 'confirmed', 'unpaid', 'CS-6A869572C4C4E-7', '2026-08-20 05:49:38'),
(11, 3, 5, '2026-08-26', '18:49:00', '20:51:00', 'confirmed', 'unpaid', 'CS-6A86BF586B8DD-5', '2026-08-20 08:48:24'),
(12, 3, 5, '2026-08-20', '17:55:00', '00:00:00', 'confirmed', 'unpaid', 'CS-6A86CF18C28DC-5', '2026-08-20 09:55:36'),
(13, 3, 11, '2026-08-22', '08:17:00', '21:18:00', 'confirmed', 'unpaid', 'CS-6A8833BF90A08-11', '2026-08-21 11:17:19'),
(14, 2, 5, '2026-08-22', '08:27:00', '23:30:00', 'confirmed', 'unpaid', 'CS-6A8835FA375EB-5', '2026-08-21 11:26:50'),
(15, 2, 7, '2026-08-22', '09:19:00', '12:22:00', 'confirmed', 'unpaid', 'CS-6A88422C71712-7', '2026-08-21 12:18:52'),
(16, 5, 12, '2026-08-21', '20:36:00', '00:00:00', 'confirmed', 'unpaid', 'CS-6A884675A5C18-12', '2026-08-21 12:37:09'),
(17, 2, 5, '2026-08-01', '20:51:00', '08:51:00', 'pending', 'unpaid', 'CS-6A8849ECB2F11-5', '2026-08-21 12:51:56');

-- --------------------------------------------------------

--
-- Table structure for table `courts`
--

CREATE TABLE `courts` (
  `court_id` int(11) NOT NULL,
  `owner_id` int(11) NOT NULL,
  `name` varchar(100) NOT NULL,
  `sport_type` varchar(50) NOT NULL,
  `location` varchar(255) NOT NULL,
  `base_price` decimal(10,2) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `image_url` varchar(255) DEFAULT 'https://images.unsplash.com/photo-1546519638-68e109498ffc?q=80&w=800&auto=format&fit=crop',
  `status` varchar(20) DEFAULT 'active',
  `description` text DEFAULT NULL,
  `address` varchar(255) DEFAULT NULL,
  `region` varchar(100) DEFAULT NULL,
  `latitude` decimal(10,8) DEFAULT NULL,
  `longitude` decimal(11,8) DEFAULT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `amenities` longtext DEFAULT NULL,
  `house_rules` text DEFAULT NULL,
  `faqs` text DEFAULT NULL,
  `cancellation_policy` varchar(50) DEFAULT NULL,
  `qr_codes` longtext DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `courts`
--

INSERT INTO `courts` (`court_id`, `owner_id`, `name`, `sport_type`, `location`, `base_price`, `created_at`, `image_url`, `status`) VALUES
(5, 2, 'LAPU-LAPU HOOPSDOME', 'Basketball', ' Gun-ob, Lapu-Lapu City', 500.00, '2026-08-20 05:24:33', 'https://lh3.googleusercontent.com/grass-cs/ACvplmP_n12Doxk5oWOUbakewDBf8ZdqOfJ01jnGTprGhqPtk5hhYHAH9xuQzcMntIk8_fNIm4Z3TIae3VscPVGaDRDBFwQJus0R0efEHOskW1m2SXQAvXONYgX8SPdMzs0B_Zy07YuoF3LC9607=w326-h312-n-k-no', 'active'),
(7, 2, ' The Tenement ', 'Basketball', ' Taguig City, Metro Manila', 1200.00, '2026-08-20 05:40:26', 'https://assets.sbs.com.au/69/6f/94606cf7498898338491f0e620f1/basketball-is-played-at-all-hours-of-the-day.jpg?imwidth=1280', 'active'),
(8, 2, 'Smart Araneta Coliseum', 'Volleyball', 'Cubao,Manila', 499.00, '2026-08-20 05:41:38', 'https://lh3.googleusercontent.com/grass-cs/ACvplmMVTRiFXts33Be193nSASoR5RS2xK6B5j7OieMReuVwdw3ktp_I929FCQ8oiQd1S3luxHjSAJH1C4Hm-KMCRRRte8QgupODfcmYCnUqhVxriGVwELW2Hwm4l0EhCElN07u6bzE9=s1360-w1360-h1020-rw', 'active'),
(9, 2, 'Rizal Memorial Sports Complex', 'Tennis', 'Barangay 719', 299.00, '2026-08-20 05:43:10', 'https://lh3.googleusercontent.com/gps-cs-s/AHRPTWlRC1PNvqPlmuMGSxPjw_BQNGNT7xRwqeSVp0lijLjeDen1x_kI2eAi0t6LZoSfQYnhQRL284dzLllpiNGczCNkqJowoUc_AgKrFL7_eApuQtyiCnwFVWKPgUfcKuNG3nDG__ESo1WiO10=s1360-w1360-h1020-rw', 'active'),
(11, 2, 'Ajikun Badminton Club', 'Badminton', ' M.L. Quezon National Highway (Brgy. Pusok)', 499.00, '2026-08-20 05:47:25', 'https://res.klook.com/image/upload/q_85/c_fill,w_1360/v1647269252/blog/i01f0bl31c4yfmlck88m.webp', 'active'),
(12, 2, 'Kahoy Pickleball', 'Pickleball', 'Diversion Rd., Tilhaong, Consolacion, Cebu', 350.00, '2026-08-21 12:32:54', 'https://i.pinimg.com/736x/00/a2/af/00a2afccee20e518421db8f74dd90e46.jpg', 'active');

-- --------------------------------------------------------

--
-- Table structure for table `court_reviews`
--

CREATE TABLE `court_reviews` (
  `review_id` int(11) NOT NULL,
  `court_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `user_name` varchar(100) NOT NULL,
  `comment` text NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `game_participants`
--

CREATE TABLE `game_participants` (
  `id` int(11) NOT NULL,
  `game_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `joined_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `public_games`
--

CREATE TABLE `public_games` (
  `id` int(11) NOT NULL,
  `booking_id` int(11) NOT NULL,
  `host_id` int(11) NOT NULL,
  `court_id` int(11) NOT NULL,
  `total_spots` int(11) NOT NULL,
  `available_spots` int(11) NOT NULL,
  `status` varchar(20) DEFAULT 'open',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `public_games`
--

INSERT INTO `public_games` (`id`, `booking_id`, `host_id`, `court_id`, `total_spots`, `available_spots`, `status`, `created_at`) VALUES
(1, 11, 3, 5, 5, 5, 'open', '2026-08-20 08:48:24'),
(2, 12, 3, 5, 10, 10, 'open', '2026-08-20 09:55:36'),
(3, 13, 3, 11, 5, 5, 'open', '2026-08-21 11:17:19'),
(4, 14, 2, 5, 5, 5, 'open', '2026-08-21 11:26:50'),
(5, 15, 2, 7, 5, 5, 'open', '2026-08-21 12:18:52'),
(6, 16, 5, 12, 9, 9, 'open', '2026-08-21 12:37:09'),
(7, 17, 2, 5, 5, 5, 'open', '2026-08-21 12:51:56');

-- --------------------------------------------------------

--
-- Table structure for table `reviews`
--

CREATE TABLE `reviews` (
  `id` int(11) NOT NULL,
  `user_name` varchar(100) NOT NULL,
  `user_role` varchar(50) DEFAULT 'VERIFIED PLAYER',
  `rating` int(11) NOT NULL CHECK (`rating` >= 1 and `rating` <= 5),
  `comment` text NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `lobbies`
--

CREATE TABLE `lobbies` (
  `lobby_id` int(11) NOT NULL,
  `host_name` varchar(100) NOT NULL,
  `sport_type` varchar(50) NOT NULL,
  `location` varchar(255) NOT NULL,
  `schedule_time` datetime NOT NULL,
  `current_players` int(11) DEFAULT 1,
  `max_players` int(11) NOT NULL,
  `split_price` decimal(10,2) NOT NULL,
  `status` enum('Open','Full','Completed') DEFAULT 'Open',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `support_tickets`
--

CREATE TABLE `support_tickets` (
  `id` int(11) NOT NULL,
  `user_id` int(11) DEFAULT NULL,
  `name` varchar(100) NOT NULL,
  `email` varchar(100) NOT NULL,
  `category` varchar(50) NOT NULL,
  `message` text NOT NULL,
  `status` varchar(20) DEFAULT 'open',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `user_id` int(11) NOT NULL,
  `role` enum('player','owner','admin') DEFAULT 'player',
  `name` varchar(100) NOT NULL,
  `email` varchar(100) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `emergency_contact_name` varchar(100) DEFAULT '',
  `emergency_contact_phone` varchar(20) DEFAULT '',
  `medical_notes` text DEFAULT ''
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Table structure for table `player_notifications`
--

CREATE TABLE `player_notifications` (
  `notification_id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `user_id` int(11) NOT NULL,
  `booking_id` int(11) DEFAULT NULL,
  `type` varchar(40) NOT NULL,
  `title` varchar(120) NOT NULL,
  `message` text NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `read_at` datetime DEFAULT NULL,
  PRIMARY KEY (`notification_id`),
  KEY `idx_player_notifications_user_created` (`user_id`,`created_at`),
  KEY `idx_player_notifications_user_read` (`user_id`,`read_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`user_id`, `role`, `name`, `email`, `password_hash`, `created_at`, `emergency_contact_name`, `emergency_contact_phone`, `medical_notes`) VALUES
(1, 'owner', 'Admin', 'admin@uclm.edu.ph', 'password123', '2026-08-15 17:27:20', '', '', ''),
(2, 'owner', 'minik', 'minik@gmail.com', '$2y$10$rkx0dYZDNo.ATg6TQlA5h.HlLpn8sYPG1QyLL.tZ3UKDGigv8AKT6', '2026-08-15 17:33:28', '', '', ''),
(3, 'player', 'carlfrance', 'cf@gmail.com', '$2y$10$xhznPFaYwYZEy0Y47n8OsufQ8oC9NXL9XChIXLToILio9WLiCkQpG', '2026-08-15 17:57:30', '', '', ''),
(4, 'owner', 'jayveelatonio', 'jayvee200528@gmail.com', '$2y$10$190.hO6LyBIuXtouvlKDFOh./stCwNPLjy7dOt26QagaCcFAA/2F.', '2026-08-16 16:31:26', '', '', ''),
(5, 'player', 'jayvee123', 'jayvee@gmail.com', '$2y$10$0lUaVQEKvMPWoHdKUcKb3.zMNmu9AE1Ux47lJz391uz7yJwDxj/Li', '2026-08-20 08:51:14', '', '', ''),
(6, 'admin', 'Administrator', 'admin@gmail.com', '$2y$10$.ahf96HgOA8G6Tydvj4emOZl7.fL5ngMXONa9XB35z7agNXDy//qC', '2026-08-22 02:16:20', '', '', '');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `bookings`
--
ALTER TABLE `bookings`
  ADD PRIMARY KEY (`booking_id`),
  ADD KEY `user_id` (`user_id`),
  ADD KEY `court_id` (`court_id`);

--
-- Indexes for table `courts`
--
ALTER TABLE `courts`
  ADD PRIMARY KEY (`court_id`),
  ADD KEY `owner_id` (`owner_id`);

--
-- Indexes for table `court_reviews`
--
ALTER TABLE `court_reviews`
  ADD PRIMARY KEY (`review_id`);

--
-- Indexes for table `game_participants`
--
ALTER TABLE `game_participants`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `lobbies`
--
ALTER TABLE `lobbies`
  ADD PRIMARY KEY (`lobby_id`);

--
-- Indexes for table `public_games`
--
ALTER TABLE `public_games`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `reviews`
--
ALTER TABLE `reviews`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `support_tickets`
--
ALTER TABLE `support_tickets`
  ADD PRIMARY KEY (`id`),
  ADD KEY `user_id` (`user_id`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`user_id`),
  ADD UNIQUE KEY `email` (`email`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `bookings`
--
ALTER TABLE `bookings`
  MODIFY `booking_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=18;

--
-- AUTO_INCREMENT for table `courts`
--
ALTER TABLE `courts`
  MODIFY `court_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=13;

--
-- AUTO_INCREMENT for table `court_reviews`
--
ALTER TABLE `court_reviews`
  MODIFY `review_id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `game_participants`
--
ALTER TABLE `game_participants`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `lobbies`
--
ALTER TABLE `lobbies`
  MODIFY `lobby_id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `public_games`
--
ALTER TABLE `public_games`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT for table `reviews`
--
ALTER TABLE `reviews`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `support_tickets`
--
ALTER TABLE `support_tickets`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `user_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `bookings`
--
ALTER TABLE `bookings`
  ADD CONSTRAINT `bookings_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE,
  ADD CONSTRAINT `bookings_ibfk_2` FOREIGN KEY (`court_id`) REFERENCES `courts` (`court_id`) ON DELETE CASCADE;

--
-- Constraints for table `courts`
--
ALTER TABLE `courts`
  ADD CONSTRAINT `courts_ibfk_1` FOREIGN KEY (`owner_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
