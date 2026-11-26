<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json");

include 'db_connect.php';

$data = json_decode(file_get_contents("php://input"));

if(isset($data->category) && isset($data->message)) {
    $category = $conn->real_escape_string($data->category);
    $message = $conn->real_escape_string($data->message);
    
    // Assuming user is logged in, default to 1 for testing
    $user_id = isset($data->user_id) ? $data->user_id : 1; 

    $query = "INSERT INTO support_tickets (user_id, category, message, status) VALUES ('$user_id', '$category', '$message', 'open')";
    
    if($conn->query($query)) {
        echo json_encode(["status" => "success", "message" => "Ticket submitted successfully."]);
    } else {
        echo json_encode(["status" => "error", "message" => "Database error: " . $conn->error]);
    }
} else {
    echo json_encode(["status" => "error", "message" => "Incomplete data."]);
}
?>