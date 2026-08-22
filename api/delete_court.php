<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json; charset=UTF-8");

require 'db_connect.php';

$data = json_decode(file_get_contents("php://input"));

if (!empty($data->court_id)) {
    // Delete the court from the database
    $query = "DELETE FROM courts WHERE court_id = ?";
    $stmt = $pdo->prepare($query);
    
    if ($stmt->execute([$data->court_id])) {
        echo json_encode(["status" => "success", "message" => "Court deleted successfully."]);
    } else {
        echo json_encode(["status" => "error", "message" => "Failed to delete court."]);
    }
} else {
    echo json_encode(["status" => "error", "message" => "Court ID is missing."]);
}
?>