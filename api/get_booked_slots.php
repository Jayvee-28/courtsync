<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json");

// Connect to your database
$conn = new mysqli("localhost", "root", "", "courtsync_db");

if ($conn->connect_error) {
    die(json_encode(["error" => "Database Connection failed: " . $conn->connect_error]));
}

$court_id = isset($_GET['court_id']) ? (int)$_GET['court_id'] : 0;
$request_date = isset($_GET['date']) ? $_GET['date'] : '';

$booked_slots = [];

if ($court_id && $request_date) {
    // USING YOUR EXACT COLUMNS: `start_time` and `date`
    $stmt = $conn->prepare("SELECT start_time FROM bookings WHERE court_id = ? AND date = ? AND status != 'cancelled'");
    
    if (!$stmt) {
        die(json_encode(["error" => "SQL Prepare Error: " . $conn->error]));
    }

    $stmt->bind_param("is", $court_id, $request_date);
    $stmt->execute();
    $result = $stmt->get_result();
    
    while($row = $result->fetch_assoc()) {
        // Converts SQL time "14:00:00" into React format "02:00 PM"
        $formatted_time = date("h:i A", strtotime($row['start_time']));
        $booked_slots[] = $formatted_time;
    }
    $stmt->close();
}

echo json_encode($booked_slots);
$conn->close();
?>