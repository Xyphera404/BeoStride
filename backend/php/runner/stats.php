<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/bootstrap.php';

start(['GET']);
$user = require_auth(['runner']);
$pdo = db();

$stmt = $pdo->prepare('SELECT bib_number, best_pace_sec, status FROM runners WHERE user_id = ?');
$stmt->execute([$user['id']]);
$mine = $stmt->fetch();

$all = $pdo->query('SELECT AVG(best_pace_sec) AS avg_pace, COUNT(best_pace_sec) AS n FROM runners WHERE best_pace_sec IS NOT NULL')->fetch();
$rank = null;
if ($mine && $mine['best_pace_sec'] !== null) {
    $stmt = $pdo->prepare('SELECT COUNT(*) + 1 FROM runners WHERE best_pace_sec IS NOT NULL AND best_pace_sec < ?');
    $stmt->execute([$mine['best_pace_sec']]);
    $rank = (int) $stmt->fetchColumn();
}

respond([
    'bib_number' => $mine ? (int) $mine['bib_number'] : null,
    'status' => $mine['status'] ?? null,
    'my_pace_sec' => $mine && $mine['best_pace_sec'] !== null ? (int) $mine['best_pace_sec'] : null,
    'all_avg_pace_sec' => $all['avg_pace'] !== null ? (int) round((float) $all['avg_pace']) : null,
    'compared_runners' => (int) $all['n'],
    'rank' => $rank,
]);
