<?php
declare(strict_types=1);

require_once __DIR__ . '/db.php';

const SESSION_COOKIE = 'beostride_session';

function allowed_origins(): array
{
    return array_filter(array_map('trim', explode(',', (string) env('CORS_ALLOWED_ORIGINS', 'http://localhost:5173'))));
}

function send_headers(): void
{
    header('Content-Type: application/json; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    header('X-Frame-Options: DENY');
    header('Referrer-Policy: same-origin');
    header('Cache-Control: no-store');
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if ($origin !== '' && in_array($origin, allowed_origins(), true)) {
        header('Access-Control-Allow-Origin: ' . $origin);
        header('Access-Control-Allow-Credentials: true');
        header('Access-Control-Allow-Headers: Content-Type, X-CSRF-Token');
        header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
        header('Vary: Origin');
    }
    if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
        http_response_code(204);
        exit;
    }
}

function respond($data = null, int $status = 200): never
{
    http_response_code($status);
    echo json_encode(['ok' => true, 'data' => $data], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRESERVE_ZERO_FRACTION);
    exit;
}

function fail(int $status, string $message, array $fields = []): never
{
    http_response_code($status);
    $error = ['message' => $message];
    if ($fields) {
        $error['fields'] = $fields;
    }
    echo json_encode(['ok' => false, 'error' => $error], JSON_UNESCAPED_UNICODE);
    exit;
}

function method(): string
{
    return $_SERVER['REQUEST_METHOD'] ?? 'GET';
}

function allow(array $methods): void
{
    if (!in_array(method(), $methods, true)) {
        header('Allow: ' . implode(', ', $methods));
        fail(405, 'Metoda nije dozvoljena.');
    }
}

function client_ip(): string
{
    return $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0';
}

function body(): array
{
    static $parsed = null;
    if ($parsed === null) {
        $type = $_SERVER['CONTENT_TYPE'] ?? '';
        if (!str_starts_with($type, 'application/json')) {
            fail(415, 'Zahtev mora biti application/json.');
        }
        $raw = file_get_contents('php://input');
        if (strlen($raw) > 200000) {
            fail(413, 'Zahtev je prevelik.');
        }
        $parsed = $raw === '' ? [] : json_decode($raw, true);
        if (!is_array($parsed)) {
            fail(400, 'Neispravan JSON.');
        }
    }
    return $parsed;
}

function check_origin(): void
{
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if ($origin === '') {
        return;
    }
    $host = $_SERVER['HTTP_HOST'] ?? '';
    $originHost = parse_url($origin, PHP_URL_HOST) . (parse_url($origin, PHP_URL_PORT) ? ':' . parse_url($origin, PHP_URL_PORT) : '');
    if (!in_array($origin, allowed_origins(), true) && $originHost !== $host) {
        fail(403, 'Nedozvoljeno poreklo zahteva.');
    }
}

function start(array $methods): void
{
    set_exception_handler(function (Throwable $e): void {
        error_log('[beostride] ' . $e);
        if (!headers_sent()) {
            http_response_code(500);
        }
        echo json_encode(['ok' => false, 'error' => ['message' => 'Greška na serveru.']], JSON_UNESCAPED_UNICODE);
    });
    send_headers();
    allow($methods);
    if (method() !== 'GET') {
        check_origin();
    }
}

function token_hash(string $token): string
{
    return hash('sha256', $token);
}

function current_session(): ?array
{
    static $cache = false;
    if ($cache !== false) {
        return $cache;
    }
    $token = $_COOKIE[SESSION_COOKIE] ?? '';
    if (!preg_match('/^[a-f0-9]{64}$/', $token)) {
        return $cache = null;
    }
    $stmt = db()->prepare(
        'SELECT u.id, u.name, u.email, u.role, u.phone, s.csrf_token
         FROM sessions s JOIN users u ON u.id = s.user_id
         WHERE s.token_hash = ? AND s.expires_at > UTC_TIMESTAMP()'
    );
    $stmt->execute([token_hash($token)]);
    $row = $stmt->fetch();
    return $cache = ($row ?: null);
}

function current_user(): ?array
{
    $session = current_session();
    if (!$session) {
        return null;
    }
    unset($session['csrf_token']);
    return $session;
}

function user_payload(array $user): array
{
    return [
        'id' => (int) $user['id'],
        'name' => $user['name'],
        'email' => $user['email'],
        'role' => $user['role'],
        'phone' => $user['phone'] ?? null,
    ];
}

function require_auth(array $roles = []): array
{
    $session = current_session();
    if (!$session) {
        fail(401, 'Potrebna je prijava.');
    }
    if (method() !== 'GET') {
        $sent = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
        if (!hash_equals($session['csrf_token'], $sent)) {
            fail(403, 'Neispravan bezbednosni token. Osvežite stranicu.');
        }
    }
    if ($roles && !in_array($session['role'], $roles, true)) {
        fail(403, 'Nemate dozvolu za ovu radnju.');
    }
    unset($session['csrf_token']);
    return $session;
}

function create_session(int $userId): array
{
    $token = bin2hex(random_bytes(32));
    $csrf = bin2hex(random_bytes(32));
    $ttl = max(1, (int) env('SESSION_TTL_HOURS', '12'));
    $stmt = db()->prepare(
        'INSERT INTO sessions (token_hash, user_id, csrf_token, ip, user_agent, expires_at)
         VALUES (?, ?, ?, ?, ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL ? HOUR))'
    );
    $stmt->execute([token_hash($token), $userId, $csrf, client_ip(), substr($_SERVER['HTTP_USER_AGENT'] ?? '', 0, 255), $ttl]);
    setcookie(SESSION_COOKIE, $token, [
        'expires' => time() + $ttl * 3600,
        'path' => '/',
        'secure' => env('APP_SECURE_COOKIES', '0') === '1',
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    db()->exec('DELETE FROM sessions WHERE expires_at < UTC_TIMESTAMP()');
    return ['csrf_token' => $csrf];
}

function destroy_session(): void
{
    $token = $_COOKIE[SESSION_COOKIE] ?? '';
    if (preg_match('/^[a-f0-9]{64}$/', $token)) {
        db()->prepare('DELETE FROM sessions WHERE token_hash = ?')->execute([token_hash($token)]);
    }
    setcookie(SESSION_COOKIE, '', ['expires' => time() - 3600, 'path' => '/', 'httponly' => true, 'samesite' => 'Lax']);
}

function rate_limit(string $name, int $limit, int $windowSeconds): void
{
    $bucket = hash('sha256', $name . '|' . client_ip());
    $window = intdiv(time(), $windowSeconds) * $windowSeconds;
    $pdo = db();
    $pdo->prepare('INSERT INTO rate_limits (bucket, window_start, hits) VALUES (?, ?, 1)
                   ON DUPLICATE KEY UPDATE hits = hits + 1')->execute([$bucket, $window]);
    $stmt = $pdo->prepare('SELECT hits FROM rate_limits WHERE bucket = ? AND window_start = ?');
    $stmt->execute([$bucket, $window]);
    if ((int) $stmt->fetchColumn() > $limit) {
        header('Retry-After: ' . ($window + $windowSeconds - time()));
        fail(429, 'Previše pokušaja. Pokušajte ponovo malo kasnije.');
    }
    if (random_int(1, 50) === 1) {
        $pdo->prepare('DELETE FROM rate_limits WHERE window_start < ?')->execute([time() - 86400]);
    }
}

function str_field(array $in, string $key, int $min, int $max, array &$errors, string $label, bool $required = true): ?string
{
    $value = $in[$key] ?? null;
    if ($value === null || (is_string($value) && trim($value) === '')) {
        if ($required) {
            $errors[$key] = "$label je obavezno polje.";
        }
        return null;
    }
    if (!is_string($value)) {
        $errors[$key] = "$label nije ispravno.";
        return null;
    }
    $value = trim($value);
    $length = mb_strlen($value);
    if ($length < $min || $length > $max) {
        $errors[$key] = "$label mora imati između $min i $max karaktera.";
        return null;
    }
    return $value;
}

function email_field(array $in, array &$errors, string $key = 'email'): ?string
{
    $email = str_field($in, $key, 5, 190, $errors, 'Email');
    if ($email !== null && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        $errors[$key] = 'Unesite ispravnu email adresu.';
        return null;
    }
    return $email !== null ? mb_strtolower($email) : null;
}

function password_field(array $in, array &$errors, string $key = 'password'): ?string
{
    $value = $in[$key] ?? '';
    if (!is_string($value) || strlen($value) < 8 || strlen($value) > 200) {
        $errors[$key] = 'Lozinka mora imati najmanje 8 karaktera.';
        return null;
    }
    return $value;
}

function phone_field(array $in, array &$errors, string $key = 'phone'): ?string
{
    $value = $in[$key] ?? null;
    if ($value === null || $value === '') {
        return null;
    }
    if (!is_string($value) || !preg_match('/^[0-9+()\/\s-]{6,40}$/', $value)) {
        $errors[$key] = 'Unesite ispravan broj telefona.';
        return null;
    }
    return trim($value);
}

function enum_field(array $in, string $key, array $allowed, array &$errors, string $label, bool $required = true): ?string
{
    $value = $in[$key] ?? null;
    if ($value === null || $value === '') {
        if ($required) {
            $errors[$key] = "$label je obavezno polje.";
        }
        return null;
    }
    if (!is_string($value) || !in_array($value, $allowed, true)) {
        $errors[$key] = "$label nije ispravno.";
        return null;
    }
    return $value;
}

function int_field(array $in, string $key, ?int $min, ?int $max, array &$errors, string $label, bool $required = false): ?int
{
    $value = $in[$key] ?? null;
    if ($value === null || $value === '') {
        if ($required) {
            $errors[$key] = "$label je obavezno polje.";
        }
        return null;
    }
    $value = filter_var($value, FILTER_VALIDATE_INT);
    if ($value === false) {
        $errors[$key] = "$label mora biti ceo broj.";
        return null;
    }
    if (($min !== null && $value < $min) || ($max !== null && $value > $max)) {
        $errors[$key] = "$label je van dozvoljenog opsega.";
        return null;
    }
    return $value;
}

function float_field(array $in, string $key, float $min, float $max, array &$errors, string $label): ?float
{
    $value = $in[$key] ?? null;
    if ($value === null || $value === '') {
        return null;
    }
    if (!is_numeric($value) || (float) $value < $min || (float) $value > $max) {
        $errors[$key] = "$label je van dozvoljenog opsega.";
        return null;
    }
    return (float) $value;
}

function validate_or_fail(array $errors): void
{
    if ($errors) {
        fail(422, 'Proverite unete podatke.', $errors);
    }
}

function query_int(string $key): ?int
{
    $value = $_GET[$key] ?? null;
    return ($value !== null && ctype_digit((string) $value)) ? (int) $value : null;
}

function slugify(string $text): string
{
    $map = ['š' => 's', 'đ' => 'dj', 'č' => 'c', 'ć' => 'c', 'ž' => 'z', 'Š' => 's', 'Đ' => 'dj', 'Č' => 'c', 'Ć' => 'c', 'Ž' => 'z'];
    $text = strtr($text, $map);
    $text = strtolower(trim(preg_replace('/[^A-Za-z0-9]+/', '-', $text), '-'));
    return $text !== '' ? substr($text, 0, 120) : 'objava';
}

function next_bib(): int
{
    $max = (int) db()->query('SELECT COALESCE(MAX(bib_number), 100) FROM runners')->fetchColumn();
    return $max + 1;
}

function pagination(): array
{
    $limit = min(100, max(1, query_int('limit') ?? 50));
    $offset = max(0, query_int('offset') ?? 0);
    return [$limit, $offset];
}
