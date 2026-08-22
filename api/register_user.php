<?php
// Allow React to communicate with this script
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json; charset=UTF-8");

require 'db_connect.php';

// Get the JSON data sent from React
$data = json_decode(file_get_contents("php://input"));

// Check if data is provided
if (!empty($data->name) && !empty($data->email) && !empty($data->password)) {
    
    // Check if the email already exists to prevent duplicates
    $check_email = $pdo->prepare("SELECT user_id FROM users WHERE email = ?");
    $check_email->execute([$data->email]);
    
    if ($check_email->rowCount() > 0) {
        echo json_encode(["status" => "error", "message" => "Email is already registered."]);
        exit;
    }

    // Securely hash the password before saving it to the database
    $password_hash = password_hash($data->password, PASSWORD_BCRYPT);

    // Insert the new user into the database
    $query = "INSERT INTO users (role, name, email, password_hash) VALUES ('player', ?, ?, ?)";
    $stmt = $pdo->prepare($query);

    if ($stmt->execute([$data->name, $data->email, $password_hash])) {
        echo json_encode(["status" => "success", "message" => "Account created successfully!"]);
    } else {
        echo json_encode(["status" => "error", "message" => "Failed to create account."]);
    }
} else {
    echo json_encode(["status" => "error", "message" => "Please fill in all fields."]);
}
?>