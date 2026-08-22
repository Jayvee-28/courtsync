<?php
// 1. MUST BE AT THE VERY TOP: Robust CORS Headers
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");

// Handle preflight requests from the browser
if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
    exit(0);
}

require 'db_connect.php';

// 2. Get Total Bookings
$bookings_stmt = $pdo->query("SELECT COUNT(*) as total FROM bookings");
$total_bookings = $bookings_stmt->fetch()['total'];

// 3. Get Total Revenue
$revenue_stmt = $pdo->query("
    SELECT SUM(c.base_price) as revenue 
    FROM bookings b 
    JOIN courts c ON b.court_id = c.court_id
");
$total_revenue = $revenue_stmt->fetch()['revenue'] ?? 0;

// 4. AI Demand Forecasting: Find Peak Hours
$peak_stmt = $pdo->query("
    SELECT start_time, COUNT(*) as popularity 
    FROM bookings 
    GROUP BY start_time 
    ORDER BY popularity DESC 
    LIMIT 1
");
$peak_data = $peak_stmt->fetch();
$peak_hour = $peak_data ? date('g:i A', strtotime($peak_data['start_time'])) : 'Not enough data';

// 5. Get Recent Bookings for the Table
$recent_stmt = $pdo->query("
    SELECT b.booking_id, u.name as player_name, c.name as court_name, b.date, b.start_time, b.status 
    FROM bookings b
    JOIN users u ON b.user_id = u.user_id
    JOIN courts c ON b.court_id = c.court_id
    ORDER BY b.created_at DESC 
    LIMIT 5
");
$recent_bookings = $recent_stmt->fetchAll(PDO::FETCH_ASSOC);

echo json_encode([
    "total_bookings" => $total_bookings,
    "total_revenue" => $total_revenue,
    "peak_hour" => $peak_hour,
    "recent_bookings" => $recent_bookings
]);
?>