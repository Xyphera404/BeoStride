<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/bootstrap.php';

start(['POST', 'PATCH']);
$user = require_auth(['volunteer', 'admin']);

$in = body();
$errors = [];
$id = int_field($in, 'id', 1, null, $errors, 'Hitni poziv', true);
$status = enum_field($in, 'status', ['claimed', 'closed'], $errors, 'Status');
$assignTo = int_field($in, 'assigned_to', 1, null, $errors, 'Dodeljeno');
$note = str_field($in, 'note', 1, 255, $errors, 'Napomena', false);
validate_or_fail($errors);
if ($status === null && $assignTo === null) {
    fail(422, 'Nema izmena za čuvanje.');
}
if ($assignTo !== null && $user['role'] !== 'admin') {
    fail(403, 'Dodelu poziva može da izvrši samo administrator.');
}

$pdo = db();
$pdo->beginTransaction();
$stmt = $pdo->prepare('SELECT status, assigned_to FROM emergencies WHERE id = ? FOR UPDATE');
$stmt->execute([$id]);
$current = $stmt->fetch();
if (!$current) {
    $pdo->rollBack();
    fail(404, 'Hitni poziv nije pronađen.');
}
if ($current['status'] === 'closed') {
    $pdo->rollBack();
    fail(409, 'Poziv je već zatvoren.');
}

$newStatus = $status ?? ($assignTo !== null && $current['status'] === 'sent' ? 'claimed' : $current['status']);
$assignee = $assignTo ?? $current['assigned_to'];
if ($status === 'claimed' && $assignTo === null) {
    $assignee = $user['id'];
}
if ($assignTo !== null) {
    $check = $pdo->prepare('SELECT id FROM users WHERE id = ? AND role IN ("volunteer","admin")');
    $check->execute([$assignTo]);
    if (!$check->fetch()) {
        $pdo->rollBack();
        fail(422, 'Dodeljeni korisnik mora biti volonter ili administrator.');
    }
}
if ($status === 'closed' && $user['role'] === 'volunteer' && $current['assigned_to'] !== null && (int) $current['assigned_to'] !== (int) $user['id']) {
    $pdo->rollBack();
    fail(403, 'Poziv je preuzeo drugi volonter.');
}

$pdo->prepare('UPDATE emergencies SET status = ?, assigned_to = ?, closed_at = IF(? = "closed", UTC_TIMESTAMP(), closed_at) WHERE id = ?')
    ->execute([$newStatus, $assignee, $newStatus, $id]);
$pdo->prepare('INSERT INTO emergency_history (emergency_id, actor_id, action, from_status, to_status, note) VALUES (?, ?, ?, ?, ?, ?)')
    ->execute([$id, $user['id'], $assignTo !== null ? 'assigned' : 'status_change', $current['status'], $newStatus, $note]);
$pdo->commit();

respond(['id' => $id, 'status' => $newStatus, 'assigned_to' => $assignee !== null ? (int) $assignee : null]);
