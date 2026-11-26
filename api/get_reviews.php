<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
require 'db_connect.php';

// Fetch the 6 most recent reviews
$query = "SELECT * FROM reviews ORDER BY created_at DESC LIMIT 6";
$stmt = $pdo->prepare($query);
$stmt->execute();
$reviews = $stmt->fetchAll(PDO::FETCH_ASSOC);

// Calculate the average rating
$avgQuery = "SELECT AVG(rating) as avg_rating FROM reviews";
$avgStmt = $pdo->prepare($avgQuery);
$avgStmt->execute();
$avgResult = $avgStmt->fetch(PDO::FETCH_ASSOC);
$average = $avgResult['avg_rating'] ? round($avgResult['avg_rating'], 1) : 5.0;

echo json_encode([
    "status" => "success", 
    "reviews" => $reviews, 
    "average" => $average
]);
?>