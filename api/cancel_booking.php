<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json; charset=UTF-8");

require 'db_connect.php';

$data = json_decode(file_get_contents("php://input"));

if (!empty($data->booking_id)) {
    // Update the booking status to 'cancelled'
    $query = "UPDATE bookings SET status = 'cancelled' WHERE booking_id = ?";
    $stmt = $pdo->prepare($query);
    
    if ($stmt->execute([$data->booking_id])) {
        echo json_encode(["status" => "success", "message" => "Booking cancelled successfully."]);
    } else {
        echo json_encode(["status" => "error", "message" => "Failed to cancel the booking."]);
    }
} else {
    echo json_encode(["status" => "error", "message" => "Booking ID is missing."]);
}
?>