<?php
declare(strict_types=1);

function user_profile(array $user): array
{
    $pdo = db();
    $profile = ['user' => user_payload($user), 'runner' => null, 'volunteer' => null];
    if ($user['role'] === 'runner') {
        $stmt = $pdo->prepare(
            'SELECT r.id, r.bib_number, r.category_id, c.name AS category_name, r.club, r.gender, r.birth_year, r.city,
                    r.emergency_contact, r.status, r.best_pace_sec
             FROM runners r LEFT JOIN race_categories c ON c.id = r.category_id WHERE r.user_id = ?'
        );
        $stmt->execute([$user['id']]);
        $profile['runner'] = $stmt->fetch() ?: null;
    }
    if ($user['role'] === 'volunteer') {
        $stmt = $pdo->prepare(
            'SELECT v.id, v.section_id, s.name AS section_name, s.start_km, s.end_km, v.phone, v.notes
             FROM volunteers v LEFT JOIN race_route_sections s ON s.id = v.section_id WHERE v.user_id = ?'
        );
        $stmt->execute([$user['id']]);
        $profile['volunteer'] = $stmt->fetch() ?: null;
    }
    return $profile;
}

function create_user_with_role(array $data): int
{
    $pdo = db();
    $pdo->prepare('INSERT INTO users (name, email, password_hash, role, phone) VALUES (?, ?, ?, ?, ?)')
        ->execute([$data['name'], $data['email'], password_hash($data['password'], PASSWORD_DEFAULT), $data['role'], $data['phone'] ?? null]);
    $id = (int) $pdo->lastInsertId();
    if ($data['role'] === 'runner') {
        $pdo->prepare(
            'INSERT INTO runners (user_id, bib_number, category_id, club, gender, birth_year, city, emergency_contact)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
        )->execute([
            $id, next_bib(), $data['category_id'] ?? null, $data['club'] ?? null, $data['gender'] ?? null,
            $data['birth_year'] ?? null, $data['city'] ?? null, $data['emergency_contact'] ?? null,
        ]);
    } elseif ($data['role'] === 'volunteer') {
        $pdo->prepare('INSERT INTO volunteers (user_id, phone) VALUES (?, ?)')->execute([$id, $data['phone'] ?? null]);
    }
    return $id;
}

function email_exists(string $email, ?int $exceptId = null): bool
{
    $stmt = db()->prepare('SELECT id FROM users WHERE email = ? AND id <> ?');
    $stmt->execute([$email, $exceptId ?? 0]);
    return (bool) $stmt->fetch();
}

function active_category_ids(): array
{
    return array_map('intval', db()->query('SELECT id FROM race_categories WHERE is_active = 1')->fetchAll(PDO::FETCH_COLUMN));
}
