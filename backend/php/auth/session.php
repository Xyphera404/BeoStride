<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/bootstrap.php';
require_once __DIR__ . '/../lib/queries.php';

start(['GET']);

$session = current_session();
if (!$session) {
    respond(['user' => null, 'runner' => null, 'volunteer' => null, 'csrf_token' => null]);
}
$csrf = $session['csrf_token'];
respond(array_merge(user_profile(current_user()), ['csrf_token' => $csrf]));
