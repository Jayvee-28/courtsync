<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST");
header("Access-Control-Allow-Headers: Content-Type");

// This single line fixes the "Unknown database" error by using your working connection!
require 'db_connect.php';

try {
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $court_id = $_POST['court_id'];
        $name = $_POST['name'];
        $sport_type = $_POST['sport_type'];
        $base_price = $_POST['base_price'];
        
        $description = $_POST['description'];
        $location = $_POST['location'];
        $region = $_POST['region'];
        
        $latitude = $_POST['latitude'];
        $longitude = $_POST['longitude'];

        $stmt = $pdo->prepare("UPDATE courts SET name = ?, sport_type = ?, base_price = ?, description = ?, location = ?, region = ?, latitude = ?, longitude = ? WHERE court_id = ?");
        $stmt->execute([$name, $sport_type, $base_price, $description, $location, $region, $latitude, $longitude, $court_id]);

        echo json_encode(['success' => true, 'message' => 'Venue completely updated!']);
    } else {
        echo json_encode(['success' => false, 'message' => 'Invalid request method.']);
    }
} catch(PDOException $e) {
    echo json_encode(['success' => false, 'message' => 'Database Error: ' . $e->getMessage()]);
}
?>