<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");

include 'db_connect.php';

$court_id = isset($_GET['court_id']) ? $_GET['court_id'] : die();

date_default_timezone_set('Asia/Manila');
$current_date = date('Y-m-d');
$current_time = date('H:i:s');

$query = "SELECT * FROM bookings WHERE court_id = ? AND date = ? AND start_time <= ? AND end_time >= ? AND status != 'Cancelled'";
$stmt = $pdo->prepare($query); // Uses $pdo instead of $conn
$stmt->execute([$court_id, $current_date, $current_time, $current_time]);

if ($stmt->rowCount() > 0) {
    echo json_encode(array("is_occupied" => true, "status" => "Occupied"));
} else {
    echo json_encode(array("is_occupied" => false, "status" => "Available"));
}
?>