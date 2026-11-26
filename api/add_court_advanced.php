<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST");
header("Access-Control-Allow-Headers: Content-Type");

require 'db_connect.php';

// 1. Capture Text Data from React FormData
$owner_id = isset($_POST['owner_id']) ? (int)$_POST['owner_id'] : 1;
$name = $_POST['name'] ?? '';
$sport_type = $_POST['sport_type'] ?? 'Multi-Sport'; // <-- NEW
$base_price = isset($_POST['base_price']) ? (float)$_POST['base_price'] : 0.00; // <-- NEW
$description = $_POST['description'] ?? '';
$location = $_POST['address'] ?? ''; // React sends 'address', DB uses 'location'
$region = $_POST['region'] ?? '';
$latitude = isset($_POST['latitude']) ? (float)$_POST['latitude'] : 0.0;
$longitude = isset($_POST['longitude']) ? (float)$_POST['longitude'] : 0.0;
$phone = $_POST['phone'] ?? '';
$house_rules = $_POST['house_rules'] ?? '';
$faqs = $_POST['faqs'] ?? '';
$cancellation_policy = $_POST['cancellation_policy'] ?? '';
$amenities = $_POST['amenities'] ?? '[]'; 

// 2. Setup Upload Directory
$upload_dir = '../uploads/';
if (!is_dir($upload_dir)) {
    mkdir($upload_dir, 0777, true);
}

$image_url = 'https://images.unsplash.com/photo-1546519638-68e109498ffc?q=80&w=800'; 
$qr_codes = [];

// 3. Process Venue Photo
if (isset($_FILES['photos']) && !empty($_FILES['photos']['name'][0])) {
    $file_name = time() . '_' . preg_replace("/[^a-zA-Z0-9.]/", "", basename($_FILES['photos']['name'][0]));
    $target_file = $upload_dir . $file_name;
    
    if (move_uploaded_file($_FILES['photos']['tmp_name'][0], $target_file)) {
        $image_url = 'uploads/' . $file_name; 
    }
}

// 4. Process QR Codes
if (isset($_FILES['qrCodes']) && !empty($_FILES['qrCodes']['name'][0])) {
    foreach ($_FILES['qrCodes']['tmp_name'] as $key => $tmp_name) {
        $qr_name = time() . '_qr_' . preg_replace("/[^a-zA-Z0-9.]/", "", basename($_FILES['qrCodes']['name'][$key]));
        $target_qr = $upload_dir . $qr_name;
        if (move_uploaded_file($tmp_name, $target_qr)) {
            $qr_codes[] = 'uploads/' . $qr_name;
        }
    }
}
$qr_codes_json = json_encode($qr_codes);

// 5. Insert with Dynamic Sport and Price (No Hardcoding)
$query = "INSERT INTO courts (
    owner_id, name, sport_type, base_price, description, location, region, 
    latitude, longitude, phone, amenities, house_rules, faqs, cancellation_policy, 
    image_url, qr_codes
) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";

$stmt = $pdo->prepare($query);

if ($stmt->execute([
    $owner_id, $name, $sport_type, $base_price, $description, $location, $region, 
    $latitude, $longitude, $phone, $amenities, $house_rules, 
    $faqs, $cancellation_policy, $image_url, $qr_codes_json
])) {
    echo json_encode(["status" => "success", "message" => "Venue created successfully!"]);
} else {
    echo json_encode(["status" => "error", "message" => "Failed to save venue to database."]);
}
?>