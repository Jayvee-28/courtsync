<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json; charset=UTF-8");

require 'db_connect.php';

$data = json_decode(file_get_contents("php://input"));

// Verify that all required fields are provided
if (!empty($data->owner_id) && !empty($data->name) && !empty($data->sport_type) && !empty($data->location) && !empty($data->base_price)) {
    
    // Use the provided image URL, or default to a high-quality placeholder if left blank
    $image_url = !empty($data->image_url) ? $data->image_url : 'https://images.unsplash.com/photo-1546519638-68e109498ffc?q=80&w=800&auto=format&fit=crop';

    // Insert the new court into the database
    $query = "INSERT INTO courts (owner_id, name, sport_type, location, base_price, image_url) VALUES (?, ?, ?, ?, ?, ?)";
    $stmt = $pdo->prepare($query);
    
    if ($stmt->execute([$data->owner_id, $data->name, $data->sport_type, $data->location, $data->base_price, $image_url])) {
        echo json_encode(["status" => "success", "message" => "Court added successfully!"]);
    } else {
        echo json_encode(["status" => "error", "message" => "Failed to add the court to the database."]);
    }
} else {
    echo json_encode(["status" => "error", "message" => "Please fill in all the required fields."]);
}
?>