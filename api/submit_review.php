<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json; charset=UTF-8");
require 'db_connect.php';

$data = json_decode(file_get_contents("php://input"));

if (!empty($data->booking_id) && !empty($data->court_id) && !empty($data->user_id) && !empty($data->rating)) {
    // Check if the user already reviewed this exact booking
    $check = $pdo->prepare("SELECT id FROM reviews WHERE booking_id = ?");
    $check->execute([$data->booking_id]);
    
    if($check->rowCount() > 0){
        echo json_encode(["status" => "error", "message" => "You have already reviewed this match."]);
        exit;
    }

    $query = "INSERT INTO reviews (booking_id, court_id, user_id, rating, comment) VALUES (?, ?, ?, ?, ?)";
    $stmt = $pdo->prepare($query);
    
    if ($stmt->execute([$data->booking_id, $data->court_id, $data->user_id, $data->rating, $data->comment ?? ''])) {
        echo json_encode(["status" => "success", "message" => "Thanks for your feedback! Review posted."]);
    } else {
        echo json_encode(["status" => "error", "message" => "Failed to submit review."]);
    }
} else {
    echo json_encode(["status" => "error", "message" => "Missing rating data."]);
}
?>