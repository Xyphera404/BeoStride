<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/bootstrap.php';

start(['GET', 'POST', 'PATCH', 'PUT', 'DELETE']);
$admin = require_auth(['admin']);
$pdo = db();

function unique_slug(PDO $pdo, string $base, ?int $exceptId): string
{
    $slug = $base;
    $i = 2;
    while (true) {
        $stmt = $pdo->prepare('SELECT id FROM posts WHERE slug = ? AND id <> ?');
        $stmt->execute([$slug, $exceptId ?? 0]);
        if (!$stmt->fetch()) {
            return $slug;
        }
        $slug = substr($base, 0, 110) . '-' . $i++;
    }
}

if (method() === 'GET') {
    $id = query_int('id');
    if ($id) {
        $stmt = $pdo->prepare('SELECT * FROM posts WHERE id = ?');
        $stmt->execute([$id]);
        $post = $stmt->fetch();
        $post ? respond($post) : fail(404, 'Objava nije pronađena.');
    }
    respond($pdo->query(
        'SELECT p.id, p.slug, p.title, p.excerpt, p.body, p.cover_image, p.status, p.published_at, p.updated_at, u.name AS author
         FROM posts p LEFT JOIN users u ON u.id = p.author_id ORDER BY p.created_at DESC, p.id DESC'
    )->fetchAll());
}

if (method() === 'DELETE') {
    $id = query_int('id');
    if (!$id) {
        fail(422, 'Nedostaje ID objave.');
    }
    $stmt = $pdo->prepare('DELETE FROM posts WHERE id = ?');
    $stmt->execute([$id]);
    $stmt->rowCount() ? respond(['deleted' => $id]) : fail(404, 'Objava nije pronađena.');
}

$in = body();
$errors = [];
$title = str_field($in, 'title', 3, 200, $errors, 'Naslov');
$excerpt = str_field($in, 'excerpt', 5, 400, $errors, 'Kratak opis', false);
$text = str_field($in, 'body', 20, 50000, $errors, 'Tekst objave');
$status = enum_field($in, 'status', ['draft', 'published'], $errors, 'Status');
$cover = str_field($in, 'cover_image', 1, 255, $errors, 'Naslovna slika', false);
if ($cover !== null && !preg_match('#^(/[A-Za-z0-9._/-]+|https://[^\s]+)$#', $cover)) {
    $errors['cover_image'] = 'Putanja slike nije ispravna.';
}
$id = method() === 'POST' ? null : int_field($in, 'id', 1, null, $errors, 'Objava', true);
validate_or_fail($errors);

$slug = unique_slug($pdo, slugify($title), $id);
if ($id === null) {
    $pdo->prepare(
        'INSERT INTO posts (slug, title, excerpt, body, cover_image, author_id, status, published_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, IF(? = "published", UTC_TIMESTAMP(), NULL))'
    )->execute([$slug, $title, $excerpt, $text, $cover, $admin['id'], $status, $status]);
    respond(['id' => (int) $pdo->lastInsertId(), 'slug' => $slug], 201);
}

$stmt = $pdo->prepare('SELECT slug, status FROM posts WHERE id = ?');
$stmt->execute([$id]);
$old = $stmt->fetch();
if (!$old) {
    fail(404, 'Objava nije pronađena.');
}
$pdo->prepare(
    'UPDATE posts SET slug = ?, title = ?, excerpt = ?, body = ?, cover_image = ?, status = ?,
            published_at = CASE WHEN ? = "published" THEN COALESCE(published_at, UTC_TIMESTAMP()) ELSE NULL END WHERE id = ?'
)->execute([$old['slug'] !== slugify($title) && $old['status'] === 'draft' ? $slug : $old['slug'], $title, $excerpt, $text, $cover, $status, $status, $id]);
respond(['id' => $id]);
