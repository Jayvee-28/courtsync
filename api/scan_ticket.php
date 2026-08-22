<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') exit(0);

require 'db_connect.php';

$data = json_decode(file_get_contents("php://input"));

if (!isset($data->qr_code)) {
    echo json_encode(["status" => "error", "message" => "No QR code provided."]);
    exit();
}

// 1. Find the booking using the unique QR string
$query = "SELECT booking_id, status FROM bookings WHERE qr_code = ?";
$stmt = $pdo->prepare($query);
$stmt->execute([$data->qr_code]);
$booking = $stmt->fetch(PDO::FETCH_ASSOC);

if ($booking) {
    // 2. Prevent them from using the same ticket twice
    if (strtolower($booking['status']) == 'attended' || strtolower($booking['status']) == 'completed') {
         echo json_encode(["status" => "error", "message" => "Ticket has already been used!"]);
    } else if (strtolower($booking['status']) == 'cancelled') {
         echo json_encode(["status" => "error", "message" => "This ticket was cancelled!"]);
    } else {
         // 3. Mark as attended!
         $update = "UPDATE bookings SET status = 'Attended' WHERE qr_code = ?";
         $pdo->prepare($update)->execute([$data->qr_code]);
         echo json_encode(["status" => "success", "message" => "Valid! Player checked in."]);
    }
} else {
    echo json_encode(["status" => "error", "message" => "Invalid Ticket. No match found."]);
}
?>