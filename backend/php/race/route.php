<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/bootstrap.php';

start(['GET']);
$pdo = db();
$id = query_int('id');

$sql = 'SELECT id, slug, name, distance_km, geojson, is_primary, is_demo FROM race_routes';
$stmt = $id ? $pdo->prepare($sql . ' WHERE id = ?') : $pdo->prepare($sql . ' ORDER BY is_primary DESC, id');
$stmt->execute($id ? [$id] : []);
$routes = $stmt->fetchAll();
if ($id && !$routes) {
    fail(404, 'Ruta nije pronađena.');
}

$sectionStmt = $pdo->prepare(
    'SELECT id, name, start_km, end_km, description FROM race_route_sections WHERE route_id = ? ORDER BY sort_order, start_km'
);
foreach ($routes as &$route) {
    $route['id'] = (int) $route['id'];
    $route['distance_km'] = (float) $route['distance_km'];
    $route['is_primary'] = (bool) $route['is_primary'];
    $route['is_demo'] = (bool) $route['is_demo'];
    $route['geojson'] = json_decode($route['geojson'], true);
    $sectionStmt->execute([$route['id']]);
    $route['sections'] = array_map(function ($s) {
        $s['id'] = (int) $s['id'];
        $s['start_km'] = (float) $s['start_km'];
        $s['end_km'] = (float) $s['end_km'];
        return $s;
    }, $sectionStmt->fetchAll());
}
unset($route);

respond($id ? $routes[0] : $routes);
