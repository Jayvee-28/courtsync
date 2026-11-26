<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
    http_response_code(200);
    exit();
}

try {
    require 'db_connect.php';
    $data = json_decode(file_get_contents("php://input"));

    if (!empty($data->user_name) && !empty($data->rating) && !empty($data->comment)) {
        $query = "INSERT INTO reviews (user_name, rating, comment) VALUES (?, ?, ?)";
        $stmt = $pdo->prepare($query);
        
        if ($stmt->execute([$data->user_name, $data->rating, $data->comment])) {
            echo json_encode(["status" => "success", "message" => "Review added successfully!"]);
        } else {
            echo json_encode(["status" => "error", "message" => "Database insertion failed."]);
        }
    } else {
        echo json_encode(["status" => "error", "message" => "Please fill in all fields."]);
    }
} catch (PDOException $e) {
    // This catches the fatal HTML error and turns it into safe JSON!
    echo json_encode(["status" => "error", "message" => "SQL Error: " . $e->getMessage()]);
} catch (Exception $e) {
    echo json_encode(["status" => "error", "message" => "Server Error: " . $e->getMessage()]);
}
?>