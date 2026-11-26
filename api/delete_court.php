<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
    http_response_code(200);
    exit();
}

require 'db_connect.php';

$data = json_decode(file_get_contents("php://input"));

if (!empty($data->court_id)) {
    $query = "DELETE FROM courts WHERE court_id = ?";
    $stmt = $pdo->prepare($query);
    
    if ($stmt->execute([$data->court_id])) {
        echo json_encode(["status" => "success", "message" => "Court deleted successfully."]);
    } else {
        echo json_encode(["status" => "error", "message" => "Database error."]);
    }
} else {
    echo json_encode(["status" => "error", "message" => "Missing court ID."]);
}
?>