<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/bootstrap.php';

start(['GET']);
$pdo = db();

$info = [];
foreach ($pdo->query('SELECT info_key, info_value FROM race_info') as $row) {
    $info[$row['info_key']] = $row['info_value'];
}

$categories = $pdo->query(
    'SELECT c.id, c.slug, c.name, c.distance_km, c.description, TIME_FORMAT(c.start_time, "%H:%i") AS start_time,
            c.max_participants, (SELECT COUNT(*) FROM runners r WHERE r.category_id = c.id) AS registered
     FROM race_categories c WHERE c.is_active = 1 ORDER BY c.sort_order, c.id'
)->fetchAll();
foreach ($categories as &$c) {
    $c['id'] = (int) $c['id'];
    $c['distance_km'] = (float) $c['distance_km'];
    $c['registered'] = (int) $c['registered'];
}
unset($c);

$schedule = $pdo->query(
    'SELECT id, event_date, TIME_FORMAT(start_time, "%H:%i") AS start_time, title, place, description
     FROM race_schedule ORDER BY event_date, start_time, sort_order'
)->fetchAll();

$year = (int) $pdo->query('SELECT COALESCE(MAX(edition_year), 0) FROM race_results')->fetchColumn();
$results = [];
$stats = null;
if ($year > 0) {
    $stmt = $pdo->prepare(
        'SELECT r.id, r.place, r.runner_name, r.gender, r.club, r.finish_time_sec, r.is_demo, c.name AS category
         FROM race_results r LEFT JOIN race_categories c ON c.id = r.category_id
         WHERE r.edition_year = ? ORDER BY r.gender, r.place'
    );
    $stmt->execute([$year]);
    $results = $stmt->fetchAll();
    $stmt = $pdo->prepare(
        'SELECT COUNT(*) AS finishers, AVG(r.finish_time_sec / c.distance_km) AS avg_pace_sec, MIN(r.finish_time_sec) AS best_time_sec
         FROM race_results r JOIN race_categories c ON c.id = r.category_id WHERE r.edition_year = ?'
    );
    $stmt->execute([$year]);
    $row = $stmt->fetch();
    $stats = [
        'year' => $year,
        'finishers' => (int) $row['finishers'],
        'avg_pace_sec' => $row['avg_pace_sec'] !== null ? (int) round((float) $row['avg_pace_sec']) : null,
        'best_time_sec' => $row['best_time_sec'] !== null ? (int) $row['best_time_sec'] : null,
    ];
}

$sponsors = $pdo->query(
    'SELECT id, name, tier, url, logo_url FROM sponsors WHERE is_active = 1 ORDER BY sort_order, id'
)->fetchAll();

$registered = (int) $pdo->query('SELECT COUNT(*) FROM runners')->fetchColumn();
$volunteers = (int) $pdo->query('SELECT COUNT(*) FROM volunteers')->fetchColumn();

respond([
    'info' => $info,
    'categories' => $categories,
    'schedule' => $schedule,
    'results' => $results,
    'stats' => $stats,
    'sponsors' => $sponsors,
    'counts' => ['runners' => $registered, 'volunteers' => $volunteers],
]);
