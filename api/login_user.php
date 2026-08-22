<?php
// Allow React to communicate with this script
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json; charset=UTF-8");

require 'db_connect.php';

// Get the JSON data sent from React
$data = json_decode(file_get_contents("php://input"));

// Check if email and password were provided
if (!empty($data->email) && !empty($data->password)) {
    
    // Search for the user by email
    $stmt = $pdo->prepare("SELECT user_id, name, role, password_hash FROM users WHERE email = ?");
    $stmt->execute([$data->email]);
    
    if ($stmt->rowCount() > 0) {
        $user = $stmt->fetch();
        
        // Verify the password against the stored hash
        if (password_verify($data->password, $user['password_hash'])) {
            // Password is correct, return user details (excluding password)
            echo json_encode([
                "status" => "success", 
                "message" => "Login successful!",
                "user" => [
                    "id" => $user['user_id'],
                    "name" => $user['name'],
                    "role" => $user['role']
                ]
            ]);
        } else {
            echo json_encode(["status" => "error", "message" => "Incorrect password."]);
        }
    } else {
        echo json_encode(["status" => "error", "message" => "Email address not found."]);
    }
} else {
    echo json_encode(["status" => "error", "message" => "Please fill in all fields."]);
}
?>