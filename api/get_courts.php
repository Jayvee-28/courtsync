<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json; charset=UTF-8");

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
    http_response_code(200);
    exit();
}

try {
    require 'db_connect.php';

    // Fetch all courts (you can add WHERE status = 'active' here later if needed)
    $query = "SELECT * FROM courts ORDER BY court_id DESC";
    $stmt = $pdo->prepare($query);
    $stmt->execute();
    
    $courts = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Send the array of courts back to React
    echo json_encode($courts);

} catch (PDOException $e) {
    // If the database crashes, send the error as a safe JSON array containing the error message
    // This prevents the "<br />" HTML crash in React!
    echo json_encode([["error" => true, "message" => "SQL Error: " . $e->getMessage()]]);
} catch (Exception $e) {
    echo json_encode([["error" => true, "message" => "Server Error: " . $e->getMessage()]]);
}
?>