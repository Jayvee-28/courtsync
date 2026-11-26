<?php
// 1. UPDATED HEADERS TO FIX CORS ISSUES
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json; charset=UTF-8");

// Handle preflight OPTIONS request from React
if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
    http_response_code(200);
    exit();
}

require 'db_connect.php';

$data = json_decode(file_get_contents("php://input"));

if (!empty($data->court_id) && !empty($data->status)) {
    $court_id = trim($data->court_id);
    $status = trim($data->status);

    $query = "UPDATE courts SET status = ? WHERE court_id = ?";
    $stmt = $pdo->prepare($query);
    
    if ($stmt->execute([$status, $court_id])) {
        echo json_encode(["status" => "success", "message" => "Court status updated to " . $status]);
    } else {
        echo json_encode(["status" => "error", "message" => "Database error updating court status."]);
    }
} else {
    echo json_encode(["status" => "error", "message" => "Missing court_id or status data."]);
}
?>