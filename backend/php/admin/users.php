<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/bootstrap.php';
require_once __DIR__ . '/../lib/queries.php';

start(['GET', 'POST', 'PATCH', 'PUT', 'DELETE']);
$admin = require_auth(['admin']);
$pdo = db();

function admin_count(PDO $pdo): int
{
    return (int) $pdo->query('SELECT COUNT(*) FROM users WHERE role = "admin"')->fetchColumn();
}

function sync_role_records(PDO $pdo, int $id, string $role): void
{
    if ($role !== 'runner') {
        $pdo->prepare('DELETE FROM runners WHERE user_id = ?')->execute([$id]);
    } else {
        $pdo->prepare('INSERT IGNORE INTO runners (user_id, bib_number) VALUES (?, ?)')->execute([$id, next_bib()]);
    }
    if ($role !== 'volunteer') {
        $pdo->prepare('DELETE FROM volunteers WHERE user_id = ?')->execute([$id]);
    } else {
        $pdo->prepare('INSERT IGNORE INTO volunteers (user_id) VALUES (?)')->execute([$id]);
    }
    if ($role === 'admin') {
        $pdo->prepare('DELETE FROM positions WHERE user_id = ?')->execute([$id]);
    }
}

if (method() === 'GET') {
    $params = [];
    $where = '1=1';
    $q = trim((string) ($_GET['q'] ?? ''));
    if ($q !== '') {
        $where .= ' AND (name LIKE ? OR email LIKE ?)';
        $like = '%' . addcslashes($q, '%_\\') . '%';
        array_push($params, $like, $like);
    }
    $role = $_GET['role'] ?? '';
    if (in_array($role, ['admin', 'runner', 'volunteer'], true)) {
        $where .= ' AND role = ?';
        $params[] = $role;
    }
    $stmt = $pdo->prepare("SELECT id, name, email, role, phone, created_at FROM users WHERE $where ORDER BY id");
    $stmt->execute($params);
    respond($stmt->fetchAll());
}

if (method() === 'POST') {
    $in = body();
    $errors = [];
    $data = [
        'name' => str_field($in, 'name', 2, 120, $errors, 'Ime i prezime'),
        'email' => email_field($in, $errors),
        'password' => password_field($in, $errors),
        'role' => enum_field($in, 'role', ['admin', 'runner', 'volunteer'], $errors, 'Uloga'),
        'phone' => phone_field($in, $errors),
    ];
    validate_or_fail($errors);
    if (email_exists($data['email'])) {
        fail(409, 'Email je već registrovan.', ['email' => 'Email je već registrovan.']);
    }
    $pdo->beginTransaction();
    $id = create_user_with_role($data);
    $pdo->commit();
    respond(['id' => $id], 201);
}

if (method() === 'DELETE') {
    $id = query_int('id');
    if (!$id) {
        fail(422, 'Nedostaje ID korisnika.');
    }
    if ($id === (int) $admin['id']) {
        fail(409, 'Ne možete obrisati sopstveni nalog.');
    }
    $stmt = $pdo->prepare('DELETE FROM users WHERE id = ?');
    $stmt->execute([$id]);
    if ($stmt->rowCount() === 0) {
        fail(404, 'Korisnik nije pronađen.');
    }
    respond(['deleted' => $id]);
}

$in = body();
$errors = [];
$id = int_field($in, 'id', 1, null, $errors, 'Korisnik', true);
$name = str_field($in, 'name', 2, 120, $errors, 'Ime i prezime');
$email = email_field($in, $errors);
$role = enum_field($in, 'role', ['admin', 'runner', 'volunteer'], $errors, 'Uloga');
$phone = phone_field($in, $errors);
$password = ($in['password'] ?? '') !== '' ? password_field($in, $errors) : null;
validate_or_fail($errors);

$stmt = $pdo->prepare('SELECT role FROM users WHERE id = ?');
$stmt->execute([$id]);
$existing = $stmt->fetch();
if (!$existing) {
    fail(404, 'Korisnik nije pronađen.');
}
if (email_exists($email, $id)) {
    fail(409, 'Email je već registrovan.', ['email' => 'Email je već registrovan.']);
}
if ($existing['role'] === 'admin' && $role !== 'admin' && admin_count($pdo) <= 1) {
    fail(409, 'Mora ostati bar jedan administrator.');
}
if ($id === (int) $admin['id'] && $role !== 'admin') {
    fail(409, 'Ne možete sebi oduzeti administratorsku ulogu.');
}

$pdo->beginTransaction();
$pdo->prepare('UPDATE users SET name = ?, email = ?, role = ?, phone = ? WHERE id = ?')->execute([$name, $email, $role, $phone, $id]);
if ($password !== null) {
    $pdo->prepare('UPDATE users SET password_hash = ? WHERE id = ?')->execute([password_hash($password, PASSWORD_DEFAULT), $id]);
    $pdo->prepare('DELETE FROM sessions WHERE user_id = ?')->execute([$id]);
}
if ($existing['role'] !== $role) {
    sync_role_records($pdo, $id, $role);
}
$pdo->commit();
respond(['id' => $id]);
