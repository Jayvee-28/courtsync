<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json; charset=UTF-8");

require 'db_connect.php';

$data = json_decode(file_get_contents("php://input"));

// Check if React sent the court_id and the new status
if (!empty($data->court_id) && !empty($data->status)) {
    $court_id = trim($data->court_id);
    $status = trim($data->status);

    // Update the courts table
    $query = "UPDATE courts SET status = ? WHERE court_id = ?";
    $stmt = $pdo->prepare($query);
    
    if ($stmt->execute([$status, $court_id])) {
        echo json_encode([
            "status" => "success", 
            "message" => "Court status updated to " . $status
        ]);
    } else {
        echo json_encode([
            "status" => "error", 
            "message" => "Database error updating court status."
        ]);
    }
} else {
    echo json_encode([
        "status" => "error", 
        "message" => "Missing court_id or status data."
    ]);
}
?>