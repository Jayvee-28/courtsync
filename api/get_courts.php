<?php
// These headers allow your React app (port 5173) to securely request data from XAMPP (port 80)
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");

require 'db_connect.php';

// Fetch all available courts AND calculate the real average rating from the reviews table
$query = "SELECT c.*, 
          COALESCE(ROUND(AVG(r.rating), 1), 5.0) as rating, 
          COUNT(r.id) as reviewsCount 
          FROM courts c 
          LEFT JOIN reviews r ON c.court_id = r.court_id 
          GROUP BY c.court_id";

$stmt = $pdo->query($query);

// Use FETCH_ASSOC to keep the JSON output clean
$courts = $stmt->fetchAll(PDO::FETCH_ASSOC);

// Send the data back as JSON
echo json_encode($courts);
?>