<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");

include 'db_connect.php';

$court_id = isset($_GET['court_id']) ? $_GET['court_id'] : die();

$query = "SELECT * FROM court_reviews WHERE court_id = ? ORDER BY review_id DESC";
$stmt = $pdo->prepare($query); // Uses $pdo
$stmt->execute([$court_id]);

$reviews = $stmt->fetchAll(PDO::FETCH_ASSOC);
echo json_encode($reviews);
?>