<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/bootstrap.php';

start(['GET', 'POST']);
$user = require_auth(['volunteer', 'admin']);
$pdo = db();

if (method() === 'POST') {
    $errors = [];
    $id = int_field(body(), 'id', 1, null, $errors, 'Upozorenje', true);
    validate_or_fail($errors);
    $stmt = $pdo->prepare(
        'UPDATE geofence_alerts SET status = "acknowledged", acknowledged_by = ?, acknowledged_at = UTC_TIMESTAMP()
         WHERE id = ? AND status = "open"'
    );
    $stmt->execute([$user['id'], $id]);
    if ($stmt->rowCount() === 0) {
        fail(404, 'Otvoreno upozorenje nije pronađeno.');
    }
    respond(['acknowledged' => $id]);
}

$scope = $_GET['status'] ?? 'active';
$where = $scope === 'all' ? '1=1' : 'a.status IN ("open","acknowledged")';
$rows = $pdo->query(
    "SELECT a.id, a.user_id, u.name, r.bib_number, a.status, a.distance_m, a.max_distance_m, a.threshold_m,
            a.latitude, a.longitude, a.started_at, a.resolved_at, a.acknowledged_at, ab.name AS acknowledged_by_name
     FROM geofence_alerts a
     JOIN users u ON u.id = a.user_id
     LEFT JOIN runners r ON r.user_id = a.user_id
     LEFT JOIN users ab ON ab.id = a.acknowledged_by
     WHERE $where ORDER BY a.started_at DESC LIMIT 100"
)->fetchAll();
respond($rows);
