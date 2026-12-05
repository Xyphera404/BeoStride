<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/bootstrap.php';

start(['GET', 'POST', 'PATCH', 'PUT', 'DELETE']);
require_auth(['admin']);
$pdo = db();

const INFO_KEYS = [
    'name' => 160, 'short_name' => 60, 'edition' => 20, 'date' => 10, 'date_confirmed' => 1, 'start_time' => 5, 'location' => 160,
    'start_place' => 160, 'finish_place' => 160, 'tagline' => 200, 'intro' => 600, 'about' => 6000, 'contact_email' => 190,
    'contact_phone' => 40, 'contact_address' => 200, 'social_instagram' => 255, 'social_facebook' => 255, 'social_youtube' => 255,
    'hero_image' => 255, 'registration_open' => 1, 'demo_data' => 1,
];

$resource = $_GET['resource'] ?? 'info';

if ($resource === 'info') {
    if (method() === 'GET') {
        $out = [];
        foreach ($pdo->query('SELECT info_key, info_value FROM race_info') as $row) {
            $out[$row['info_key']] = $row['info_value'];
        }
        respond($out);
    }
    $in = body();
    $errors = [];
    foreach ($in as $key => $value) {
        if (!isset(INFO_KEYS[$key])) {
            $errors[$key] = 'Nepoznato polje.';
        } elseif (!is_scalar($value) && $value !== null) {
            $errors[$key] = 'Neispravna vrednost.';
        } elseif (mb_strlen((string) $value) > INFO_KEYS[$key]) {
            $errors[$key] = 'Vrednost je predugačka.';
        }
    }
    if (isset($in['date']) && $in['date'] !== '' && !preg_match('/^\d{4}-\d{2}-\d{2}$/', (string) $in['date'])) {
        $errors['date'] = 'Datum mora biti u formatu GGGG-MM-DD.';
    }
    if (isset($in['start_time']) && $in['start_time'] !== '' && !preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', (string) $in['start_time'])) {
        $errors['start_time'] = 'Vreme mora biti u formatu HH:MM.';
    }
    if (!empty($in['contact_email']) && !filter_var($in['contact_email'], FILTER_VALIDATE_EMAIL)) {
        $errors['contact_email'] = 'Neispravan email.';
    }
    validate_or_fail($errors);
    $stmt = $pdo->prepare('INSERT INTO race_info (info_key, info_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE info_value = VALUES(info_value)');
    foreach ($in as $key => $value) {
        $stmt->execute([$key, (string) $value]);
    }
    respond(['saved' => array_keys($in)]);
}

$tables = [
    'categories' => ['race_categories', ['slug', 'name', 'distance_km', 'description', 'start_time', 'max_participants', 'sort_order', 'is_active']],
    'schedule' => ['race_schedule', ['event_date', 'start_time', 'title', 'place', 'description', 'sort_order']],
    'results' => ['race_results', ['edition_year', 'category_id', 'place', 'runner_name', 'gender', 'club', 'finish_time_sec', 'is_demo']],
    'sponsors' => ['sponsors', ['name', 'tier', 'url', 'logo_url', 'sort_order', 'is_active']],
];
if (!isset($tables[$resource])) {
    fail(404, 'Nepoznat resurs.');
}
[$table, $columns] = $tables[$resource];

if (method() === 'GET') {
    $order = ['categories' => 'sort_order, id', 'schedule' => 'event_date, start_time', 'results' => 'edition_year DESC, gender, place', 'sponsors' => 'sort_order, id'][$resource];
    respond($pdo->query("SELECT * FROM $table ORDER BY $order")->fetchAll());
}

if (method() === 'DELETE') {
    $id = query_int('id');
    if (!$id) {
        fail(422, 'Nedostaje ID.');
    }
    $stmt = $pdo->prepare("DELETE FROM $table WHERE id = ?");
    $stmt->execute([$id]);
    $stmt->rowCount() ? respond(['deleted' => $id]) : fail(404, 'Stavka nije pronađena.');
}

$in = body();
$e = [];
$v = [];
switch ($resource) {
    case 'categories':
        $v['name'] = str_field($in, 'name', 2, 120, $e, 'Naziv');
        $v['slug'] = slugify((string) ($in['slug'] ?? $v['name'] ?? ''));
        $v['distance_km'] = float_field($in, 'distance_km', 0.1, 500, $e, 'Distanca');
        if ($v['distance_km'] === null) {
            $e['distance_km'] = 'Distanca je obavezna.';
        }
        $v['description'] = str_field($in, 'description', 2, 1000, $e, 'Opis', false);
        $v['start_time'] = preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', (string) ($in['start_time'] ?? '')) ? $in['start_time'] . ':00' : null;
        $v['max_participants'] = int_field($in, 'max_participants', 1, 1000000, $e, 'Limit');
        $v['sort_order'] = int_field($in, 'sort_order', 0, 1000, $e, 'Redosled') ?? 0;
        $v['is_active'] = !empty($in['is_active']) || !array_key_exists('is_active', $in) ? 1 : 0;
        break;
    case 'schedule':
        $v['event_date'] = preg_match('/^\d{4}-\d{2}-\d{2}$/', (string) ($in['event_date'] ?? '')) ? $in['event_date'] : null;
        if ($v['event_date'] === null) {
            $e['event_date'] = 'Datum mora biti u formatu GGGG-MM-DD.';
        }
        $v['start_time'] = preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', (string) ($in['start_time'] ?? '')) ? $in['start_time'] . ':00' : null;
        if ($v['start_time'] === null) {
            $e['start_time'] = 'Vreme mora biti u formatu HH:MM.';
        }
        $v['title'] = str_field($in, 'title', 2, 160, $e, 'Naziv');
        $v['place'] = str_field($in, 'place', 2, 160, $e, 'Mesto', false);
        $v['description'] = str_field($in, 'description', 2, 255, $e, 'Opis', false);
        $v['sort_order'] = int_field($in, 'sort_order', 0, 1000, $e, 'Redosled') ?? 0;
        break;
    case 'results':
        $v['edition_year'] = int_field($in, 'edition_year', 1990, 2100, $e, 'Godina', true);
        $v['category_id'] = int_field($in, 'category_id', 1, null, $e, 'Kategorija');
        $v['place'] = int_field($in, 'place', 1, 100000, $e, 'Mesto', true);
        $v['runner_name'] = str_field($in, 'runner_name', 2, 120, $e, 'Ime');
        $v['gender'] = enum_field($in, 'gender', ['M', 'Z'], $e, 'Pol');
        $v['club'] = str_field($in, 'club', 2, 120, $e, 'Klub', false);
        $v['finish_time_sec'] = int_field($in, 'finish_time_sec', 60, 86400, $e, 'Vreme (sekunde)', true);
        $v['is_demo'] = !empty($in['is_demo']) ? 1 : 0;
        break;
    case 'sponsors':
        $v['name'] = str_field($in, 'name', 2, 120, $e, 'Naziv');
        $v['tier'] = enum_field($in, 'tier', ['main', 'partner', 'media'], $e, 'Nivo');
        $v['url'] = str_field($in, 'url', 8, 255, $e, 'Link', false);
        $v['logo_url'] = str_field($in, 'logo_url', 2, 255, $e, 'Logo', false);
        foreach (['url', 'logo_url'] as $k) {
            if ($v[$k] !== null && !preg_match('#^(https://\S+|/[A-Za-z0-9._/-]+)$#', $v[$k])) {
                $e[$k] = 'Dozvoljeni su https linkovi ili putanje.';
            }
        }
        $v['sort_order'] = int_field($in, 'sort_order', 0, 1000, $e, 'Redosled') ?? 0;
        $v['is_active'] = !array_key_exists('is_active', $in) || !empty($in['is_active']) ? 1 : 0;
        break;
}
$id = method() === 'POST' ? null : int_field($in, 'id', 1, null, $e, 'ID', true);
validate_or_fail($e);

try {
    if ($id === null) {
        $cols = implode(',', array_keys($v));
        $marks = implode(',', array_fill(0, count($v), '?'));
        $pdo->prepare("INSERT INTO $table ($cols) VALUES ($marks)")->execute(array_values($v));
        respond(['id' => (int) $pdo->lastInsertId()], 201);
    }
    $set = implode(', ', array_map(fn($k) => "$k = ?", array_keys($v)));
    $pdo->prepare("UPDATE $table SET $set WHERE id = ?")->execute([...array_values($v), $id]);
    respond(['id' => $id]);
} catch (PDOException $ex) {
    if ($ex->getCode() === '23000') {
        fail(409, 'Stavka sa istim identifikatorom već postoji ili referenca nije ispravna.');
    }
    throw $ex;
}
