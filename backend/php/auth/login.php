<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/bootstrap.php';
require_once __DIR__ . '/../lib/queries.php';

start(['POST']);
rate_limit('login', max(1, (int) env('LOGIN_RATE_LIMIT', '10')), 900);

$in = body();
$email = is_string($in['email'] ?? null) ? mb_strtolower(trim($in['email'])) : '';
$password = is_string($in['password'] ?? null) ? $in['password'] : '';
if ($email === '' || $password === '') {
    fail(422, 'Unesite email i lozinku.');
}

$stmt = db()->prepare('SELECT id, name, email, role, phone, password_hash FROM users WHERE email = ?');
$stmt->execute([$email]);
$user = $stmt->fetch();

$hash = $user['password_hash'] ?? '$2y$10$usesomesillystringforsaltuQ2mCqJ5v1u0y0Qm0e1u8kX2wH9y3a';
$valid = password_verify($password, $hash);
if (!$user || !$valid) {
    fail(401, 'Pogrešan email ili lozinka.');
}
if (password_needs_rehash($user['password_hash'], PASSWORD_DEFAULT)) {
    db()->prepare('UPDATE users SET password_hash = ? WHERE id = ?')
        ->execute([password_hash($password, PASSWORD_DEFAULT), $user['id']]);
}

$session = create_session((int) $user['id']);
unset($user['password_hash']);
respond(array_merge(user_profile($user), $session));
