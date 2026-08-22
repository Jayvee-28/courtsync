<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json; charset=UTF-8");
require 'db_connect.php';

$data = json_decode(file_get_contents("php://input"));

if (!empty($data->user_id) && !empty($data->court_id) && !empty($data->date) && !empty($data->start_time) && !empty($data->end_time)) {
    
    $conflict_query = "SELECT booking_id FROM bookings WHERE court_id = ? AND date = ? AND status IN ('pending', 'confirmed') AND (start_time < ? AND end_time > ?)";
    $stmt = $pdo->prepare($conflict_query);
    $stmt->execute([$data->court_id, $data->date, $data->end_time, $data->start_time]);
    
    if ($stmt->rowCount() > 0) {
        echo json_encode(["status" => "error", "message" => "This time slot is already booked."]);
        exit;
    }

    $qr_code = "CS-" . strtoupper(uniqid()) . "-" . $data->court_id;
    $insert_query = "INSERT INTO bookings (user_id, court_id, date, start_time, end_time, status, qr_code) VALUES (?, ?, ?, ?, ?, 'pending', ?)";
    $insert_stmt = $pdo->prepare($insert_query);

    if ($insert_stmt->execute([$data->user_id, $data->court_id, $data->date, $data->start_time, $data->end_time, $qr_code])) {
        $booking_id = $pdo->lastInsertId();

        if (isset($data->is_public) && $data->is_public == true) {
            $spots = isset($data->open_spots) ? (int)$data->open_spots : 5;
            $pg_query = "INSERT INTO public_games (booking_id, host_id, court_id, total_spots, available_spots) VALUES (?, ?, ?, ?, ?)";
            $pdo->prepare($pg_query)->execute([$booking_id, $data->user_id, $data->court_id, $spots, $spots]);
        }
        echo json_encode(["status" => "success", "message" => "Court reserved successfully!"]);
    } else {
        echo json_encode(["status" => "error", "message" => "Failed to process booking."]);
    }
}
?>