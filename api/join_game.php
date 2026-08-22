<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST");
header("Content-Type: application/json; charset=UTF-8");
require 'db_connect.php';

$data = json_decode(file_get_contents("php://input"));
if(!empty($data->game_id) && !empty($data->user_id)) {
    $game = $pdo->prepare("SELECT available_spots FROM public_games WHERE id = ?");
    $game->execute([$data->game_id]);
    $res = $game->fetch(PDO::FETCH_ASSOC);

    if($res && $res['available_spots'] > 0) {
        $pdo->beginTransaction();
        try {
            $pdo->prepare("INSERT INTO game_participants (game_id, user_id) VALUES (?, ?)")->execute([$data->game_id, $data->user_id]);
            $pdo->prepare("UPDATE public_games SET available_spots = available_spots - 1 WHERE id = ?")->execute([$data->game_id]);
            $pdo->commit();
            echo json_encode(["status" => "success", "message" => "Successfully joined the game!"]);
        } catch (Exception $e) {
            $pdo->rollBack();
            echo json_encode(["status" => "error", "message" => "Failed to join game."]);
        }
    } else {
        echo json_encode(["status" => "error", "message" => "Game is full."]);
    }
}
?>