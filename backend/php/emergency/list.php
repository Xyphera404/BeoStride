<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/bootstrap.php';

start(['GET']);
$user = require_auth(['runner', 'volunteer', 'admin']);
$pdo = db();

$params = [];
$where = '1=1';
if ($user['role'] === 'runner') {
    $where = 'e.reporter_id = ?';
    $params[] = $user['id'];
}
$status = $_GET['status'] ?? '';
if (in_array($status, ['sent', 'claimed', 'closed'], true)) {
    $where .= ' AND e.status = ?';
    $params[] = $status;
} elseif ($status === 'active') {
    $where .= ' AND e.status <> "closed"';
}

$sql = "SELECT e.id, e.type, e.note, e.latitude, e.longitude, e.status, e.created_at, e.updated_at, e.closed_at,
               e.reporter_id, ru.name AS reporter_name, ru.role AS reporter_role, r.bib_number,
               e.assigned_to, au.name AS assigned_name
        FROM emergencies e
        LEFT JOIN users ru ON ru.id = e.reporter_id
        LEFT JOIN runners r ON r.user_id = e.reporter_id
        LEFT JOIN users au ON au.id = e.assigned_to
        WHERE $where ORDER BY e.created_at DESC, e.id DESC LIMIT 200";
$stmt = $pdo->prepare($sql);
$stmt->execute($params);
$rows = $stmt->fetchAll();

$includeHistory = $user['role'] !== 'runner' && query_int('id') !== null;
if ($includeHistory) {
    $rows = array_values(array_filter($rows, fn($r) => (int) $r['id'] === query_int('id')));
    $h = $pdo->prepare(
        'SELECT h.id, h.action, h.from_status, h.to_status, h.note, h.created_at, u.name AS actor
         FROM emergency_history h LEFT JOIN users u ON u.id = h.actor_id WHERE h.emergency_id = ? ORDER BY h.id'
    );
    foreach ($rows as &$row) {
        $h->execute([$row['id']]);
        $row['history'] = $h->fetchAll();
    }
    unset($row);
}
respond($rows);
