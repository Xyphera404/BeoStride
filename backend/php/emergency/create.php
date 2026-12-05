<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/bootstrap.php';

const EMERGENCY_TYPES = ['Povreda', 'Iscrpljenost ili dehidratacija', 'Problem sa disanjem ili srcem', 'Izgubljen sa staze', 'Drugo'];

start(['POST']);
$user = require_auth(['runner', 'volunteer', 'admin']);
rate_limit('emergency-' . $user['id'], 12, 600);

$in = body();
$errors = [];
$type = enum_field($in, 'type', EMERGENCY_TYPES, $errors, 'Vrsta hitnog slučaja');
$note = str_field($in, 'note', 2, 500, $errors, 'Napomena', false);
$lat = float_field($in, 'latitude', -90, 90, $errors, 'Geografska širina');
$lng = float_field($in, 'longitude', -180, 180, $errors, 'Geografska dužina');
if (($lat === null) !== ($lng === null)) {
    $errors['latitude'] = 'Koordinate moraju biti unete zajedno.';
}
validate_or_fail($errors);

$pdo = db();
if ($lat === null) {
    $stmt = $pdo->prepare('SELECT latitude, longitude FROM positions WHERE user_id = ? AND recorded_at > DATE_SUB(UTC_TIMESTAMP(), INTERVAL 10 MINUTE)');
    $stmt->execute([$user['id']]);
    if ($last = $stmt->fetch()) {
        $lat = (float) $last['latitude'];
        $lng = (float) $last['longitude'];
    }
}

$pdo->beginTransaction();
$pdo->prepare('INSERT INTO emergencies (reporter_id, type, note, latitude, longitude) VALUES (?, ?, ?, ?, ?)')
    ->execute([$user['id'], $type, $note, $lat, $lng]);
$id = (int) $pdo->lastInsertId();
$pdo->prepare('INSERT INTO emergency_history (emergency_id, actor_id, action, to_status) VALUES (?, ?, "created", "sent")')
    ->execute([$id, $user['id']]);
$pdo->commit();

respond(['id' => $id, 'status' => 'sent', 'has_location' => $lat !== null], 201);
