<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/bootstrap.php';

start(['GET']);
require_auth(['admin']);
$pdo = db();
$one = fn(string $sql) => (int) $pdo->query($sql)->fetchColumn();

$byCategory = $pdo->query(
    'SELECT c.name, COUNT(r.id) AS runners FROM race_categories c LEFT JOIN runners r ON r.category_id = c.id
     WHERE c.is_active = 1 GROUP BY c.id ORDER BY c.sort_order'
)->fetchAll();
$byStatus = $pdo->query('SELECT status, COUNT(*) AS total FROM runners GROUP BY status')->fetchAll();

respond([
    'users' => $one('SELECT COUNT(*) FROM users'),
    'runners' => $one('SELECT COUNT(*) FROM runners'),
    'volunteers' => $one('SELECT COUNT(*) FROM volunteers'),
    'volunteers_unassigned' => $one('SELECT COUNT(*) FROM volunteers WHERE section_id IS NULL'),
    'posts_published' => $one('SELECT COUNT(*) FROM posts WHERE status = "published"'),
    'posts_draft' => $one('SELECT COUNT(*) FROM posts WHERE status = "draft"'),
    'emergencies_active' => $one('SELECT COUNT(*) FROM emergencies WHERE status <> "closed"'),
    'emergencies_total' => $one('SELECT COUNT(*) FROM emergencies'),
    'geofence_open' => $one('SELECT COUNT(*) FROM geofence_alerts WHERE status IN ("open","acknowledged")'),
    'live_positions' => $one('SELECT COUNT(*) FROM positions WHERE recorded_at > DATE_SUB(UTC_TIMESTAMP(), INTERVAL 2 MINUTE)'),
    'messages_unread' => $one('SELECT COUNT(*) FROM contact_messages WHERE is_read = 0'),
    'by_category' => $byCategory,
    'by_status' => $byStatus,
]);
