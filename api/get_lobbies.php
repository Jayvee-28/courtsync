<?php
// 1. MUST BE AT THE VERY TOP: Allow requests from your React app
header("Access-Control-Allow-Origin: *"); 
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");

// 2. Handle preflight requests for React/Vite
if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
    http_response_code(200);
    exit();
}

// 3. Force output to be JSON
header("Content-Type: application/json; charset=UTF-8");

// Database connection (Ensure these match your XAMPP setup)
$conn = new mysqli("localhost", "root", "", "courtsync_db"); 

if ($conn->connect_error) {
    die(json_encode(["error" => "Connection failed: " . $conn->connect_error]));
}

$sql = "SELECT * FROM lobbies WHERE status = 'Open' ORDER BY schedule_time ASC";
$result = $conn->query($sql);

$lobbies = [];
if ($result && $result->num_rows > 0) {
    while($row = $result->fetch_assoc()) {
        $lobbies[] = $row;
    }
}

echo json_encode($lobbies);
$conn->close();
?>