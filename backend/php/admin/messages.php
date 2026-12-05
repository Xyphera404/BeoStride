<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/bootstrap.php';

start(['GET', 'PATCH', 'PUT', 'DELETE']);
require_auth(['admin']);
$pdo = db();

if (method() === 'GET') {
    respond($pdo->query('SELECT id, name, email, topic, message, is_read, created_at FROM contact_messages ORDER BY created_at DESC LIMIT 200')->fetchAll());
}
if (method() === 'DELETE') {
    $id = query_int('id');
    $id ? $pdo->prepare('DELETE FROM contact_messages WHERE id = ?')->execute([$id]) : fail(422, 'Nedostaje ID.');
    respond(['deleted' => $id]);
}
$errors = [];
$id = int_field(body(), 'id', 1, null, $errors, 'Poruka', true);
validate_or_fail($errors);
$pdo->prepare('UPDATE contact_messages SET is_read = 1 WHERE id = ?')->execute([$id]);
respond(['id' => $id]);
