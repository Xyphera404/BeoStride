<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/bootstrap.php';

start(['GET']);
$pdo = db();
$slug = $_GET['slug'] ?? null;

if (is_string($slug) && $slug !== '') {
    $stmt = $pdo->prepare(
        'SELECT p.id, p.slug, p.title, p.excerpt, p.body, p.cover_image, p.published_at, u.name AS author
         FROM posts p LEFT JOIN users u ON u.id = p.author_id WHERE p.slug = ? AND p.status = "published"'
    );
    $stmt->execute([$slug]);
    $post = $stmt->fetch();
    if (!$post) {
        fail(404, 'Objava nije pronađena.');
    }
    respond($post);
}

[$limit, $offset] = pagination();
$stmt = $pdo->prepare(
    'SELECT p.id, p.slug, p.title, p.excerpt, p.cover_image, p.published_at, u.name AS author
     FROM posts p LEFT JOIN users u ON u.id = p.author_id
     WHERE p.status = "published" AND (p.published_at IS NULL OR p.published_at <= UTC_TIMESTAMP())
     ORDER BY p.published_at DESC, p.id DESC LIMIT ? OFFSET ?'
);
$stmt->bindValue(1, $limit, PDO::PARAM_INT);
$stmt->bindValue(2, $offset, PDO::PARAM_INT);
$stmt->execute();
respond($stmt->fetchAll());
