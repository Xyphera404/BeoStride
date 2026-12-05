<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/bootstrap.php';
require_once __DIR__ . '/../lib/queries.php';

start(['GET', 'POST', 'PATCH', 'PUT', 'DELETE']);
$admin = require_auth(['admin']);
$pdo = db();

function section_exists(PDO $pdo, ?int $id): bool
{
    if ($id === null) {
        return true;
    }
    $stmt = $pdo->prepare('SELECT id FROM race_route_sections WHERE id = ?');
    $stmt->execute([$id]);
    return (bool) $stmt->fetch();
}

if (method() === 'GET') {
    $params = [];
    $where = '1=1';
    $q = trim((string) ($_GET['q'] ?? ''));
    if ($q !== '') {
        $like = '%' . addcslashes($q, '%_\\') . '%';
        $where .= ' AND (u.name LIKE ? OR u.email LIKE ? OR s.name LIKE ?)';
        array_push($params, $like, $like, $like);
    }
    $stmt = $pdo->prepare(
        "SELECT v.id, v.user_id, u.name, u.email, COALESCE(v.phone, u.phone) AS phone, v.section_id, s.name AS section_name, v.notes
         FROM volunteers v JOIN users u ON u.id = v.user_id LEFT JOIN race_route_sections s ON s.id = v.section_id
         WHERE $where ORDER BY v.id"
    );
    $stmt->execute($params);
    respond($stmt->fetchAll());
}

if (method() === 'DELETE') {
    $id = query_int('id');
    if (!$id) {
        fail(422, 'Nedostaje ID volontera.');
    }
    $stmt = $pdo->prepare('DELETE FROM users WHERE id = (SELECT user_id FROM volunteers WHERE id = ?) AND role = "volunteer"');
    $stmt->execute([$id]);
    if ($stmt->rowCount() === 0) {
        fail(404, 'Volonter nije pronađen.');
    }
    respond(['deleted' => $id]);
}

$in = body();
$errors = [];
$sectionId = int_field($in, 'section_id', 1, null, $errors, 'Deonica');
$phone = phone_field($in, $errors);
$notes = str_field($in, 'notes', 1, 255, $errors, 'Napomena', false);
if (!section_exists($pdo, $sectionId)) {
    $errors['section_id'] = 'Deonica ne postoji.';
}

if (method() === 'POST') {
    $name = str_field($in, 'name', 2, 120, $errors, 'Ime i prezime');
    $email = email_field($in, $errors);
    $password = password_field($in, $errors);
    if ($phone === null) {
        $errors['phone'] = 'Telefon je obavezan.';
    }
    validate_or_fail($errors);
    if (email_exists($email)) {
        fail(409, 'Email je već registrovan.', ['email' => 'Email je već registrovan.']);
    }
    $pdo->beginTransaction();
    $userId = create_user_with_role(['name' => $name, 'email' => $email, 'password' => $password, 'role' => 'volunteer', 'phone' => $phone]);
    $pdo->prepare('UPDATE volunteers SET section_id = ?, notes = ? WHERE user_id = ?')->execute([$sectionId, $notes, $userId]);
    $pdo->commit();
    respond(['user_id' => $userId], 201);
}

$id = int_field($in, 'id', 1, null, $errors, 'Volonter', true);
$name = str_field($in, 'name', 2, 120, $errors, 'Ime i prezime', false);
validate_or_fail($errors);
$stmt = $pdo->prepare('SELECT user_id FROM volunteers WHERE id = ?');
$stmt->execute([$id]);
$userId = $stmt->fetchColumn();
if (!$userId) {
    fail(404, 'Volonter nije pronađen.');
}
$pdo->beginTransaction();
$pdo->prepare('UPDATE volunteers SET section_id = ?, phone = ?, notes = ? WHERE id = ?')->execute([$sectionId, $phone, $notes, $id]);
if ($name !== null) {
    $pdo->prepare('UPDATE users SET name = ?, phone = ? WHERE id = ?')->execute([$name, $phone, $userId]);
}
$pdo->commit();
respond(['id' => $id]);
