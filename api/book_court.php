<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

require 'db_connect.php';

function respond($status, $message, $httpCode = 200) {
    http_response_code($httpCode);
    echo json_encode(["status" => $status, "message" => $message]);
    exit;
}

try {
    $data = json_decode(file_get_contents("php://input"));
    $userId = filter_var($data->user_id ?? null, FILTER_VALIDATE_INT);
    $courtId = filter_var($data->court_id ?? null, FILTER_VALIDATE_INT);
    $date = is_string($data->date ?? null) ? $data->date : '';
    $startTime = is_string($data->start_time ?? null) ? $data->start_time : '';
    $paymentMethod = $data->payment_method ?? '';
    $paymentReference = $data->payment_reference ?? '';
    $amount = filter_var($data->amount ?? null, FILTER_VALIDATE_FLOAT);

    $bookingDate = DateTime::createFromFormat('!Y-m-d', $date);
    $bookingTime = DateTime::createFromFormat('!h:i A', $startTime);

    if (!$userId || !$courtId || !$bookingDate || $bookingDate->format('Y-m-d') !== $date ||
        !$bookingTime || $bookingTime->format('h:i A') !== $startTime ||
        !in_array($paymentMethod, ['gcash', 'maya'], true) ||
        !preg_match('/^[0-9]{8,13}$/', $paymentReference) ||
        $amount === false || $amount <= 0) {
        respond('error', 'Please check the booking and payment details, then try again.', 400);
    }

    $dbDate = $bookingDate->format('Y-m-d');
    $dbStartTime = $bookingTime->format('H:i:s');
    $endTime = clone $bookingTime;
    $endTime->modify('+1 hour');
    $dbEndTime = $endTime->format('H:i:s');

    $pdo->beginTransaction();

    $userStmt = $pdo->prepare("SELECT name FROM users WHERE user_id = ?");
    $userStmt->execute([$userId]);
    $user = $userStmt->fetch();
    if (!$user) {
        $pdo->rollBack();
        respond('error', 'Your account could not be verified. Please sign in again.', 401);
    }

    $courtStmt = $pdo->prepare("SELECT name FROM courts WHERE court_id = ?");
    $courtStmt->execute([$courtId]);
    $court = $courtStmt->fetch();
    if (!$court) {
        $pdo->rollBack();
        respond('error', 'This court is no longer available.', 404);
    }

    $conflictStmt = $pdo->prepare(
        "SELECT booking_id FROM bookings
         WHERE court_id = ? AND date = ?
           AND LOWER(status) IN ('pending', 'confirmed', 'active')
           AND start_time < ? AND end_time > ?
         LIMIT 1"
    );
    $conflictStmt->execute([$courtId, $dbDate, $dbEndTime, $dbStartTime]);
    if ($conflictStmt->fetch()) {
        $pdo->rollBack();
        respond('error', 'This time slot is already booked. Please choose another time.', 409);
    }

    $qrCode = 'CS-' . strtoupper(bin2hex(random_bytes(12))) . '-' . $courtId;
    $insertStmt = $pdo->prepare(
        "INSERT INTO bookings
         (user_id, court_id, date, start_time, end_time, amount, status, payment_status,
          payment_method, payment_reference, qr_code)
         VALUES (?, ?, ?, ?, ?, ?, 'pending', 'unpaid', ?, ?, ?)"
    );
    $insertStmt->execute([
        $userId,
        $courtId,
        $dbDate,
        $dbStartTime,
        $dbEndTime,
        $amount,
        $paymentMethod,
        $paymentReference,
        $qrCode
    ]);

    $bookingId = $pdo->lastInsertId();

    if (!empty($data->is_public)) {
        $spots = max(1, min(20, (int)($data->open_spots ?? 5)));
        $gameStmt = $pdo->prepare(
            "INSERT INTO public_games (booking_id, host_id, court_id, total_spots, available_spots)
             VALUES (?, ?, ?, ?, ?)"
        );
        $gameStmt->execute([$bookingId, $userId, $courtId, $spots, $spots]);
    }

    $pdo->commit();
    respond('success', 'Booking request submitted. Your payment reference has been recorded for confirmation.');
} catch (Throwable $error) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log('Booking submission failed: ' . $error->getMessage());
    respond('error', 'We could not submit your booking right now. Please try again or contact support.', 500);
}
?>
