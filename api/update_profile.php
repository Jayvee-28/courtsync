<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json; charset=UTF-8");

require 'db_connect.php';

$data = json_decode(file_get_contents("php://input"));

// Verify required fields
if (!empty($data->user_id) && !empty($data->name) && !empty($data->email)) {
    
    // Safely capture the new health/emergency fields (fallback to empty string if not provided)
    $emergency_name = isset($data->emergency_contact_name) ? $data->emergency_contact_name : '';
    $emergency_phone = isset($data->emergency_contact_phone) ? $data->emergency_contact_phone : '';
    $medical_notes = isset($data->medical_notes) ? $data->medical_notes : '';

    // Check if the user wants to change their password
    if (!empty($data->password)) {
        // Hash the new password
        $password_hash = password_hash($data->password, PASSWORD_BCRYPT);
        $query = "UPDATE users SET name = ?, email = ?, emergency_contact_name = ?, emergency_contact_phone = ?, medical_notes = ?, password_hash = ? WHERE user_id = ?";
        $stmt = $pdo->prepare($query);
        $result = $stmt->execute([$data->name, $data->email, $emergency_name, $emergency_phone, $medical_notes, $password_hash, $data->user_id]);
    } else {
        // Update without changing the password
        $query = "UPDATE users SET name = ?, email = ?, emergency_contact_name = ?, emergency_contact_phone = ?, medical_notes = ? WHERE user_id = ?";
        $stmt = $pdo->prepare($query);
        $result = $stmt->execute([$data->name, $data->email, $emergency_name, $emergency_phone, $medical_notes, $data->user_id]);
    }

    if ($result) {
        // Return success and the updated data so React can update the session
        echo json_encode([
            "status" => "success", 
            "message" => "Profile and Safety Data updated successfully!",
            "user" => [
                "id" => $data->user_id,
                "name" => $data->name,
                "role" => isset($data->role) ? $data->role : 'player' // Echoing the role back to maintain permissions
            ]
        ]);
    } else {
        echo json_encode(["status" => "error", "message" => "Failed to update profile."]);
    }
} else {
    echo json_encode(["status" => "error", "message" => "Name and Email are required."]);
}
?>