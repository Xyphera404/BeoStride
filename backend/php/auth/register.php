<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/bootstrap.php';
require_once __DIR__ . '/../lib/queries.php';

start(['POST']);
rate_limit('register', 10, 3600);

$in = body();
$errors = [];
$name = str_field($in, 'name', 2, 120, $errors, 'Ime i prezime');
$email = email_field($in, $errors);
$password = password_field($in, $errors);
$role = enum_field($in, 'role', ['runner', 'volunteer'], $errors, 'Uloga');
$phone = phone_field($in, $errors);
$data = compact('name', 'email', 'password', 'role', 'phone');

if ($role === 'runner') {
    $data['category_id'] = int_field($in, 'category_id', 1, null, $errors, 'Kategorija', true);
    if ($data['category_id'] !== null && !in_array($data['category_id'], active_category_ids(), true)) {
        $errors['category_id'] = 'Izabrana kategorija ne postoji.';
    }
    $data['gender'] = enum_field($in, 'gender', ['M', 'Z'], $errors, 'Pol');
    $data['birth_year'] = int_field($in, 'birth_year', 1930, (int) date('Y') - 8, $errors, 'Godina rođenja');
    $data['club'] = str_field($in, 'club', 2, 120, $errors, 'Klub', false);
    $data['city'] = str_field($in, 'city', 2, 80, $errors, 'Grad', false);
    $data['emergency_contact'] = str_field($in, 'emergency_contact', 5, 160, $errors, 'Kontakt za hitne slučajeve', false);
} elseif ($role === 'volunteer' && $phone === null) {
    $errors['phone'] = 'Telefon je obavezan za volontere.';
}
if (($in['accept_terms'] ?? false) !== true) {
    $errors['accept_terms'] = 'Morate prihvatiti uslove učešća.';
}
validate_or_fail($errors);

if (email_exists($email)) {
    fail(409, 'Nalog sa ovom email adresom već postoji.', ['email' => 'Email je već registrovan.']);
}

$pdo = db();
$pdo->beginTransaction();
try {
    $id = create_user_with_role($data);
    $pdo->commit();
} catch (Throwable $e) {
    $pdo->rollBack();
    throw $e;
}

$session = create_session($id);
$stmt = $pdo->prepare('SELECT id, name, email, role, phone FROM users WHERE id = ?');
$stmt->execute([$id]);
$user = $stmt->fetch();
respond(array_merge(user_profile($user), $session), 201);
