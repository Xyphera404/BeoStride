<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/bootstrap.php';

start(['POST', 'PUT', 'PATCH', 'DELETE']);
require_auth(['admin']);
$pdo = db();

function haversine(array $a, array $b): float
{
    $r = 6371008.8;
    $p1 = deg2rad($a[1]);
    $p2 = deg2rad($b[1]);
    $h = sin(($p2 - $p1) / 2) ** 2 + cos($p1) * cos($p2) * sin(deg2rad($b[0] - $a[0]) / 2) ** 2;
    return 2 * $r * asin(sqrt($h));
}

function extract_line(mixed $geo, array &$errors): ?array
{
    $geometry = null;
    if (is_array($geo)) {
        if (($geo['type'] ?? '') === 'FeatureCollection') {
            $geometry = $geo['features'][0]['geometry'] ?? null;
        } elseif (($geo['type'] ?? '') === 'Feature') {
            $geometry = $geo['geometry'] ?? null;
        } else {
            $geometry = $geo;
        }
    }
    if (!is_array($geometry) || ($geometry['type'] ?? '') !== 'LineString' || !is_array($geometry['coordinates'] ?? null)) {
        $errors['geojson'] = 'Potreban je GeoJSON LineString.';
        return null;
    }
    $coords = $geometry['coordinates'];
    if (count($coords) < 2 || count($coords) > 20000) {
        $errors['geojson'] = 'Ruta mora imati između 2 i 20000 tačaka.';
        return null;
    }
    $clean = [];
    foreach ($coords as $c) {
        if (!is_array($c) || count($c) < 2 || !is_numeric($c[0]) || !is_numeric($c[1]) || abs($c[0]) > 180 || abs($c[1]) > 90) {
            $errors['geojson'] = 'Neispravne koordinate (očekuje se [lng, lat]).';
            return null;
        }
        $clean[] = [round((float) $c[0], 6), round((float) $c[1], 6)];
    }
    return $clean;
}

if (method() === 'DELETE') {
    $id = query_int('id');
    if (!$id) {
        fail(422, 'Nedostaje ID rute.');
    }
    $stmt = $pdo->prepare('SELECT is_primary FROM race_routes WHERE id = ?');
    $stmt->execute([$id]);
    $row = $stmt->fetch();
    if (!$row) {
        fail(404, 'Ruta nije pronađena.');
    }
    if ($row['is_primary']) {
        fail(409, 'Glavna ruta se ne može obrisati.');
    }
    $pdo->prepare('DELETE FROM race_routes WHERE id = ?')->execute([$id]);
    respond(['deleted' => $id]);
}

$in = body();
$errors = [];
$name = str_field($in, 'name', 2, 120, $errors, 'Naziv rute');
$line = extract_line($in['geojson'] ?? null, $errors);
$sections = $in['sections'] ?? [];
if (!is_array($sections) || count($sections) > 60) {
    $errors['sections'] = 'Neispravne deonice.';
    $sections = [];
}
$id = method() === 'POST' ? null : int_field($in, 'id', 1, null, $errors, 'Ruta', true);
validate_or_fail($errors);

$km = 0.0;
for ($i = 1; $i < count($line); $i++) {
    $km += haversine($line[$i - 1], $line[$i]);
}
$km = round($km / 1000, 3);
$geojson = json_encode([
    'type' => 'FeatureCollection',
    'features' => [['type' => 'Feature', 'properties' => ['name' => $name], 'geometry' => ['type' => 'LineString', 'coordinates' => $line]]],
], JSON_UNESCAPED_SLASHES);

$cleanSections = [];
foreach ($sections as $i => $s) {
    $e = [];
    $sn = str_field((array) $s, 'name', 2, 120, $e, 'Naziv deonice');
    $a = float_field((array) $s, 'start_km', 0, 1000, $e, 'Početak');
    $b = float_field((array) $s, 'end_km', 0, 1000, $e, 'Kraj');
    if ($e || $a === null || $b === null || $b <= $a) {
        fail(422, 'Deonica ' . ($i + 1) . ' nije ispravna.');
    }
    $cleanSections[] = [$sn, $a, $b, isset($s['id']) ? (int) $s['id'] : null];
}

$pdo->beginTransaction();
if ($id === null) {
    $slug = slugify($name);
    $pdo->prepare('INSERT INTO race_routes (slug, name, distance_km, geojson, is_primary, is_demo) VALUES (?, ?, ?, ?, 0, 0)')
        ->execute([$slug . '-' . substr(bin2hex(random_bytes(3)), 0, 4), $name, $km, $geojson]);
    $id = (int) $pdo->lastInsertId();
    $created = true;
} else {
    $stmt = $pdo->prepare('UPDATE race_routes SET name = ?, distance_km = ?, geojson = ?, is_demo = 0 WHERE id = ?');
    $stmt->execute([$name, $km, $geojson, $id]);
    $check = $pdo->prepare('SELECT id FROM race_routes WHERE id = ?');
    $check->execute([$id]);
    if (!$check->fetch()) {
        $pdo->rollBack();
        fail(404, 'Ruta nije pronađena.');
    }
    $created = false;
}

$keep = [];
foreach ($cleanSections as $i => [$sn, $a, $b, $sid]) {
    if ($sid) {
        $pdo->prepare('UPDATE race_route_sections SET name = ?, start_km = ?, end_km = ?, sort_order = ? WHERE id = ? AND route_id = ?')
            ->execute([$sn, $a, $b, $i + 1, $sid, $id]);
        $keep[] = $sid;
    } else {
        $pdo->prepare('INSERT INTO race_route_sections (route_id, name, start_km, end_km, sort_order) VALUES (?, ?, ?, ?, ?)')
            ->execute([$id, $sn, $a, $b, $i + 1]);
        $keep[] = (int) $pdo->lastInsertId();
    }
}
if ($keep) {
    $marks = implode(',', array_fill(0, count($keep), '?'));
    $pdo->prepare("DELETE FROM race_route_sections WHERE route_id = ? AND id NOT IN ($marks)")->execute([$id, ...$keep]);
} else {
    $pdo->prepare('DELETE FROM race_route_sections WHERE route_id = ?')->execute([$id]);
}
$pdo->commit();
respond(['id' => $id, 'distance_km' => $km], $created ? 201 : 200);
