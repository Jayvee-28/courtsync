<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
require 'db_connect.php';

try {
    // Fetch the latest 10 bookings
    $query = "SELECT * FROM bookings ORDER BY date DESC, booking_id DESC LIMIT 10";
    $stmt = $pdo->prepare($query);
    $stmt->execute();
    
    $bookings = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    echo json_encode(["status" => "success", "data" => $bookings]);

} catch (PDOException $e) {
    echo json_encode(["status" => "error", "message" => $e->getMessage()]);
}
?>