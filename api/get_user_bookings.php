<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");

include 'db_connect.php';

$user_id = isset($_GET['user_id']) ? $_GET['user_id'] : die();

// 1. Set timezone and get current exact date/time
date_default_timezone_set('Asia/Manila');
$current_datetime = date('Y-m-d H:i:s');

// 2. Auto-complete any active bookings where the end time has already passed
$update_query = "UPDATE bookings SET status = 'Completed' WHERE status = 'Active' AND CONCAT(date, ' ', end_time) < ?";
$update_stmt = $pdo->prepare($update_query);
$update_stmt->execute([$current_datetime]);

// 3. Now fetch the updated list of bookings for the user
$query = "SELECT * FROM bookings WHERE user_id = ? ORDER BY date DESC, start_time DESC";
$stmt = $pdo->prepare($query);
$stmt->execute([$user_id]);

$bookings = $stmt->fetchAll(PDO::FETCH_ASSOC);
echo json_encode($bookings);
?>