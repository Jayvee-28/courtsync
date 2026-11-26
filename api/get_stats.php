<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
require 'db_connect.php';

try {
    // 1. Count total partner facilities (courts)
    $courtStmt = $pdo->query("SELECT COUNT(*) as total_courts FROM courts");
    $courtCount = $courtStmt->fetch(PDO::FETCH_ASSOC)['total_courts'];

    // 2. Count total matches played (assuming you have a 'bookings' table)
    // Note: If your table is named differently, change 'bookings' to match your DB.
    $matchStmt = $pdo->query("SELECT COUNT(*) as total_matches FROM bookings");
    $matchCount = $matchStmt->fetch(PDO::FETCH_ASSOC)['total_matches'];

    echo json_encode([
        "status" => "success",
        "facilities" => $courtCount,
        "matches" => $matchCount,
        "sync" => 100 // 100% Real-Time Sync is a system feature, so it stays 100
    ]);
} catch (PDOException $e) {
    // Failsafe so React doesn't crash if the bookings table doesn't exist yet
    echo json_encode([
        "status" => "error",
        "facilities" => 0,
        "matches" => 0,
        "sync" => 100
    ]);
}
