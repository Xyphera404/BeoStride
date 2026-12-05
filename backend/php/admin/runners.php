<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/bootstrap.php';
require_once __DIR__ . '/../lib/queries.php';

start(['GET', 'POST', 'PATCH', 'PUT', 'DELETE']);
$admin = require_auth(['admin']);
$pdo = db();

if (method() === 'GET') {
    $params = [];
    $where = '1=1';
    $q = trim((string) ($_GET['q'] ?? ''));
    if ($q !== '') {
        $like = '%' . addcslashes($q, '%_\\') . '%';
        $where .= ' AND (u.name LIKE ? OR u.email LIKE ? OR r.club LIKE ? OR CAST(r.bib_number AS CHAR) LIKE ?)';
        array_push($params, $like, $like, $like, $like);
    }
    if (($cat = query_int('category_id')) !== null) {
        $where .= ' AND r.category_id = ?';
        $params[] = $cat;
    }
    $stmt = $pdo->prepare(
        "SELECT r.id, r.user_id, u.name, u.email, u.phone, r.bib_number, r.category_id, c.name AS category_name, r.club, r.gender,
                r.birth_year, r.city, r.emergency_contact, r.status, r.best_pace_sec
         FROM runners r JOIN users u ON u.id = r.user_id LEFT JOIN race_categories c ON c.id = r.category_id
         WHERE $where ORDER BY r.bib_number IS NULL, r.bib_number, r.id"
    );
    $stmt->execute($params);
    respond($stmt->fetchAll());
}

if (method() === 'DELETE') {
    $id = query_int('id');
    if (!$id) {
        fail(422, 'Nedostaje ID trkača.');
    }
    $stmt = $pdo->prepare('DELETE FROM users WHERE id = (SELECT user_id FROM runners WHERE id = ?) AND role = "runner"');
    $stmt->execute([$id]);
    if ($stmt->rowCount() === 0) {
        fail(404, 'Trkač nije pronađen.');
    }
    respond(['deleted' => $id]);
}

$in = body();
$errors = [];
$bib = int_field($in, 'bib_number', 1, 9999, $errors, 'Startni broj');
$categoryId = int_field($in, 'category_id', 1, null, $errors, 'Kategorija');
if ($categoryId !== null && !in_array($categoryId, active_category_ids(), true)) {
    $errors['category_id'] = 'Kategorija ne postoji.';
}
$club = str_field($in, 'club', 2, 120, $errors, 'Klub', false);
$gender = enum_field($in, 'gender', ['M', 'Z'], $errors, 'Pol', false);
$birthYear = int_field($in, 'birth_year', 1930, (int) date('Y') - 8, $errors, 'Godina rođenja');
$city = str_field($in, 'city', 2, 80, $errors, 'Grad', false);
$emergency = str_field($in, 'emergency_contact', 5, 160, $errors, 'Kontakt za hitne slučajeve', false);
$status = enum_field($in, 'status', ['registered', 'confirmed', 'started', 'finished', 'dnf'], $errors, 'Status', false) ?? 'registered';

if (method() === 'POST') {
    $name = str_field($in, 'name', 2, 120, $errors, 'Ime i prezime');
    $email = email_field($in, $errors);
    $password = password_field($in, $errors);
    $phone = phone_field($in, $errors);
    validate_or_fail($errors);
    if (email_exists($email)) {
        fail(409, 'Email je već registrovan.', ['email' => 'Email je već registrovan.']);
    }
    if ($bib !== null) {
        $dup = $pdo->prepare('SELECT id FROM runners WHERE bib_number = ?');
        $dup->execute([$bib]);
        if ($dup->fetch()) {
            fail(409, 'Startni broj je zauzet.', ['bib_number' => 'Startni broj je zauzet.']);
        }
    }
    $pdo->beginTransaction();
    $userId = create_user_with_role([
        'name' => $name, 'email' => $email, 'password' => $password, 'role' => 'runner', 'phone' => $phone,
        'category_id' => $categoryId, 'club' => $club, 'gender' => $gender, 'birth_year' => $birthYear,
        'city' => $city, 'emergency_contact' => $emergency,
    ]);
    $pdo->prepare('UPDATE runners SET status = ?, bib_number = COALESCE(?, bib_number) WHERE user_id = ?')->execute([$status, $bib, $userId]);
    $pdo->commit();
    respond(['user_id' => $userId], 201);
}

$id = int_field($in, 'id', 1, null, $errors, 'Trkač', true);
validate_or_fail($errors);
if ($bib !== null) {
    $dup = $pdo->prepare('SELECT id FROM runners WHERE bib_number = ? AND id <> ?');
    $dup->execute([$bib, $id]);
    if ($dup->fetch()) {
        fail(409, 'Startni broj je zauzet.', ['bib_number' => 'Startni broj je zauzet.']);
    }
}
$stmt = $pdo->prepare(
    'UPDATE runners SET bib_number = ?, category_id = ?, club = ?, gender = ?, birth_year = ?, city = ?, emergency_contact = ?, status = ? WHERE id = ?'
);
$stmt->execute([$bib, $categoryId, $club, $gender, $birthYear, $city, $emergency, $status, $id]);
$exists = $pdo->prepare('SELECT user_id FROM runners WHERE id = ?');
$exists->execute([$id]);
$userId = $exists->fetchColumn();
if (!$userId) {
    fail(404, 'Trkač nije pronađen.');
}
$name = str_field($in, 'name', 2, 120, $errors, 'Ime i prezime', false);
$phone = phone_field($in, $errors);
validate_or_fail($errors);
if ($name !== null) {
    $pdo->prepare('UPDATE users SET name = ?, phone = ? WHERE id = ?')->execute([$name, $phone, $userId]);
}
respond(['id' => $id]);
