<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/bootstrap.php';

start(['POST']);
rate_limit('contact', 5, 3600);

$in = body();
if (($in['website'] ?? '') !== '') {
    respond(['received' => true], 201);
}
$errors = [];
$name = str_field($in, 'name', 2, 120, $errors, 'Ime');
$email = email_field($in, $errors);
$topic = enum_field($in, 'topic', ['general', 'registration', 'volunteering', 'media', 'other'], $errors, 'Tema');
$message = str_field($in, 'message', 10, 3000, $errors, 'Poruka');
if ($message !== null && preg_match_all('#https?://#i', $message) > 2) {
    $errors['message'] = 'Poruka sadrži previše linkova.';
}
validate_or_fail($errors);

db()->prepare('INSERT INTO contact_messages (name, email, topic, message, ip_hash) VALUES (?, ?, ?, ?, ?)')
    ->execute([$name, $email, $topic, $message, hash('sha256', client_ip())]);
respond(['received' => true], 201);
