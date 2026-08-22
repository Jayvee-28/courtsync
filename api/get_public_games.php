<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");

// Temporarily returning an empty array so the React frontend doesn't crash 
// while we design the UI. We will connect the real database query later!
echo json_encode([]);
?>