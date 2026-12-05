<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/bootstrap.php';

start(['POST']);
if (current_session()) {
    require_auth();
}
destroy_session();
respond(['logged_out' => true]);
