<?php

declare(strict_types=1);

$requestOrigin = $_SERVER['HTTP_ORIGIN'] ?? '';
$allowedOrigins = [
    'https://jcijakartatracker.com',
    'http://jcijakartatracker.com',
];
$corsOrigin = in_array($requestOrigin, $allowedOrigins, true)
    ? $requestOrigin
    : 'https://jcijakartatracker.com';

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: ' . $corsOrigin);
header('Access-Control-Allow-Methods: GET, POST, PATCH, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');
header('Access-Control-Max-Age: 86400');
header('Vary: Origin');
// Cegah browser/SW/proxy menyimpan response API supaya data selalu fresh.
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Pragma: no-cache');
header('Expires: 0');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$configPath = __DIR__ . '/config.php';
if (!file_exists($configPath)) {
    respond(500, ['message' => 'Missing config.php. Copy config.example.php to config.php and fill database credentials.']);
}

$config = require $configPath;

$tables = [
    'users' => ['tokenIdentifier', 'name', 'email', 'role', 'division', 'avatarStorageId'],
    'projects' => [
        'name',
        'ownerName',
        'division',
        'startDate',
        'endDate',
        'status',
        'googleDriveLink',
        'lpjLink',
        'financeLink',
        'points',
        'periodId',
    ],
    'tasks' => [
        'taskCode',
        'title',
        'projectName',
        'projectId',
        'division',
        'status',
        'priority',
        'points',
        'deadline',
        'picName',
        'budget',
        'budgetRealization',
        'note',
        'googleDriveLink',
        'lpjLink',
        'financeLink',
        'attendeeCount',
        'lpjSubmitted',
        'lpjSubmittedDate',
        'periodId',
    ],
    'comments' => ['taskId', 'authorName', 'authorTokenIdentifier', 'body', 'createdAt'],
    'activityLogs' => ['taskId', 'actorName', 'action', 'detail', 'createdAt'],
    'divisions' => ['name'],
    'surveys' => ['projectName', 'respondentName', 'overallRating', 'feedback', 'submittedAt'],
    'newsletters' => ['title', 'description', 'coverImageId', 'pageImageIds', 'content', 'generatedAt', 'status'],
    'anonymousFeedback' => ['fromUserId', 'toUserId', 'message', 'reply', 'repliedAt', 'createdAt'],
    'lpjReports' => [
        'taskId',
        'eventDate',
        'eventLocation',
        'description',
        'budgetPlan',
        'budgetActual',
        'attendeeCount',
        'supportingImageIds',
        'status',
        'submittedBy',
        'submittedById',
        'submittedAt',
        'reviewedBy',
        'reviewedAt',
        'reviewNote',
    ],
    'periods' => ['name', 'year', 'startDate', 'endDate', 'isActive', 'isArchived', 'note'],
    'roleWeights' => ['role', 'points', 'periodId'],
    'taskContacts' => ['taskId', 'instansi', 'picName', 'contact', 'keterangan'],
    'taskAssignees' => ['taskId', 'userName', 'role', 'createdAt'],
    'projectContacts' => ['projectId', 'instansi', 'picName', 'contact', 'keterangan'],
    'projectAssignees' => ['projectId', 'userName', 'role', 'createdAt'],
    'kpiLedger' => [
        'userName',
        'taskId',
        'projectId',
        'periodId',
        'role',
        'points',
        'sourceType',
        'note',
        'createdAt',
    ],
];

$jsonColumns = ['pageImageIds' => true, 'supportingImageIds' => true];

try {
    $pdo = new PDO(
        sprintf(
            'mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4',
            $config['db_host'],
            (int) ($config['db_port'] ?? 3306),
            $config['db_name']
        ),
        $config['db_user'],
        $config['db_password'],
        [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]
    );

    // Force strict mode + UTC timezone per connection so invalid ENUM/dates fail loudly
    // and TIMESTAMP columns round-trip cleanly via UTC ISO strings.
    $pdo->exec("SET SESSION sql_mode = 'STRICT_TRANS_TABLES,STRICT_ALL_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION'");
    $pdo->exec("SET time_zone = '+00:00'");

    $method = $_SERVER['REQUEST_METHOD'];
    $path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?? '/';
    $path = preg_replace('#^/api#', '', $path);
    $segments = array_values(array_filter(explode('/', trim($path, '/'))));

    if ($method === 'GET' && $segments === ['health']) {
        $pdo->query('SELECT 1');
        respond(200, ['ok' => true, 'database' => 'mysql']);
    }

    if ($method === 'GET' && $segments === ['tables']) {
        respond(200, ['tables' => array_keys($tables)]);
    }

    if ($method === 'POST' && $segments === ['upload']) {
        handleUpload($config);
    }

    if (($segments[0] ?? null) !== 'db') {
        respond(404, ['message' => 'Route not found']);
    }

    $tableName = $segments[1] ?? '';
    if (!isset($tables[$tableName])) {
        respond(404, ['message' => 'Unknown table: ' . $tableName]);
    }

    $id = $segments[2] ?? null;

    // Bulk insert endpoint: POST /api/db/:table/bulk { rows: [...] } in single transaction.
    if ($method === 'POST' && $id === 'bulk') {
        $body = readJsonBody();
        $rows = $body['rows'] ?? null;
        if (!is_array($rows)) {
            respond(400, ['message' => 'Body must be { rows: [...] }']);
        }
        if (count($rows) === 0) {
            respond(200, ['inserted' => []]);
        }

        $insertedIds = [];
        $pdo->beginTransaction();
        try {
            foreach ($rows as $row) {
                $values = filterWritableFields($tableName, $tables[$tableName], $row, $jsonColumns);
                $values = ['id' => uuidV4()] + $values;
                $columns = array_keys($values);
                $placeholders = array_map(fn ($c) => ':' . $c, $columns);
                $stmt = $pdo->prepare(sprintf(
                    'INSERT INTO `%s` (%s) VALUES (%s)',
                    $tableName,
                    implode(', ', array_map(fn ($c) => '`' . $c . '`', $columns)),
                    implode(', ', $placeholders)
                ));
                $stmt->execute($values);
                $insertedIds[] = $values['id'];
            }
            $pdo->commit();
        } catch (Throwable $err) {
            $pdo->rollBack();
            respond(500, ['message' => sanitizeBulkError($err->getMessage())]);
        }
        respond(201, ['inserted' => $insertedIds]);
    }

    if ($method === 'GET' && $id === null) {
        $stmt = $pdo->query(sprintf('SELECT * FROM `%s` ORDER BY createdAt DESC, id DESC', $tableName));
        respond(200, normalizeRows($stmt->fetchAll(), $jsonColumns));
    }

    if ($method === 'GET' && $id !== null) {
        $stmt = $pdo->prepare(sprintf('SELECT * FROM `%s` WHERE id = :id LIMIT 1', $tableName));
        $stmt->execute(['id' => $id]);
        $row = $stmt->fetch();
        if (!$row) {
            respond(404, ['message' => 'Record not found']);
        }
        respond(200, normalizeRow($row, $jsonColumns));
    }

    if ($method === 'POST' && $id === null) {
        $body = readJsonBody();
        $values = filterWritableFields($tableName, $tables[$tableName], $body, $jsonColumns);
        $values = ['id' => uuidV4()] + $values;
        $columns = array_keys($values);
        $placeholders = array_map(fn ($column) => ':' . $column, $columns);

        $stmt = $pdo->prepare(sprintf(
            'INSERT INTO `%s` (%s) VALUES (%s)',
            $tableName,
            implode(', ', array_map(fn ($column) => '`' . $column . '`', $columns)),
            implode(', ', $placeholders)
        ));
        $stmt->execute($values);

        $stmt = $pdo->prepare(sprintf('SELECT * FROM `%s` WHERE id = :id LIMIT 1', $tableName));
        $stmt->execute(['id' => $values['id']]);
        respond(201, normalizeRow($stmt->fetch(), $jsonColumns));
    }

    if ($method === 'PATCH' && $id !== null) {
        $body = readJsonBody();
        $values = filterWritableFields($tableName, $tables[$tableName], $body, $jsonColumns);
        if (!$values) {
            respond(400, ['message' => 'No valid fields to update']);
        }

        $assignments = array_map(fn ($column) => '`' . $column . '` = :' . $column, array_keys($values));
        $stmt = $pdo->prepare(sprintf(
            'UPDATE `%s` SET %s WHERE id = :id',
            $tableName,
            implode(', ', $assignments)
        ));
        $stmt->execute($values + ['id' => $id]);

        $stmt = $pdo->prepare(sprintf('SELECT * FROM `%s` WHERE id = :id LIMIT 1', $tableName));
        $stmt->execute(['id' => $id]);
        $row = $stmt->fetch();
        if (!$row) {
            respond(404, ['message' => 'Record not found']);
        }
        respond(200, normalizeRow($row, $jsonColumns));
    }

    if ($method === 'DELETE' && $id !== null) {
        $stmt = $pdo->prepare(sprintf('DELETE FROM `%s` WHERE id = :id', $tableName));
        $stmt->execute(['id' => $id]);
        if ($stmt->rowCount() === 0) {
            respond(404, ['message' => 'Record not found']);
        }
        http_response_code(204);
        exit;
    }

    respond(405, ['message' => 'Method not allowed']);
} catch (Throwable $error) {
    respond(500, ['message' => $error->getMessage()]);
}

function readJsonBody(): array
{
    $raw = file_get_contents('php://input') ?: '';
    $body = json_decode($raw, true);
    if (!is_array($body)) {
        respond(400, ['message' => 'Invalid JSON body']);
    }
    return $body;
}

function filterWritableFields(string $tableName, array $columns, array $body, array $jsonColumns): array
{
    $values = [];
    foreach ($body as $key => $value) {
        if (!in_array($key, $columns, true)) {
            continue;
        }
        if (isset($jsonColumns[$key]) && $value !== null && !is_string($value)) {
            $value = json_encode($value);
        }
        // Coerce ISO datetime strings (e.g. "2026-12-31T00:00:00.000Z") to MySQL-compatible
        // "YYYY-MM-DD HH:MM:SS" UTC format. DATE columns will keep just the date part.
        if (is_string($value) && preg_match('/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/', $value)) {
            $ts = strtotime($value);
            if ($ts !== false) {
                $value = gmdate('Y-m-d H:i:s', $ts);
            }
        }
        $values[$key] = $value;
    }
    return $values;
}

function sanitizeBulkError(string $raw): string
{
    if (preg_match('/duplicate entry/i', $raw)) {
        return 'Duplicate value detected (likely a unique field collision)';
    }
    if (preg_match('/cannot be null/i', $raw)) {
        return 'Required field missing in one or more rows';
    }
    if (preg_match('/data truncat|out of range|incorrect.*value/i', $raw)) {
        return 'Invalid value in one or more rows (check formats and allowed options)';
    }
    if (preg_match('/foreign key constraint/i', $raw)) {
        return 'Referenced record not found (check related IDs)';
    }
    // Strip schema-leaking fragments
    $clean = preg_replace('/SQLSTATE\[\w+\]:?\s*/i', '', $raw);
    $clean = preg_replace("/for key '[^']+'/", '', $clean);
    return trim($clean);
}

function normalizeRows(array $rows, array $jsonColumns): array
{
    return array_map(fn ($row) => normalizeRow($row, $jsonColumns), $rows);
}

function normalizeRow(array $row, array $jsonColumns): array
{
    foreach ($jsonColumns as $column => $_) {
        if (isset($row[$column]) && is_string($row[$column])) {
            $decoded = json_decode($row[$column], true);
            if (json_last_error() === JSON_ERROR_NONE) {
                $row[$column] = $decoded;
            }
        }
    }
    return $row;
}

function handleUpload(array $config): void
{
    $maxBytes = (int) ($config['upload_max_bytes'] ?? 10485760);
    $raw = file_get_contents('php://input') ?: '';
    if ($raw === '') {
        respond(400, ['message' => 'Empty upload body']);
    }
    if (strlen($raw) > $maxBytes) {
        respond(413, ['message' => 'Uploaded file is too large']);
    }

    $uploadDir = __DIR__ . '/uploads';
    if (!is_dir($uploadDir) && !mkdir($uploadDir, 0755, true)) {
        respond(500, ['message' => 'Unable to create upload directory']);
    }

    $contentType = $_SERVER['CONTENT_TYPE'] ?? 'application/octet-stream';
    $extension = extensionFromContentType($contentType);
    $storageId = uuidV4() . $extension;
    $path = $uploadDir . '/' . $storageId;

    if (file_put_contents($path, $raw, LOCK_EX) === false) {
        respond(500, ['message' => 'Unable to save upload']);
    }

    respond(200, [
        'storageId' => $storageId,
        'url' => publicBaseUrl() . '/uploads/' . rawurlencode($storageId),
    ]);
}

function extensionFromContentType(string $contentType): string
{
    $contentType = strtolower(trim(explode(';', $contentType)[0]));
    $extensions = [
        'image/jpeg' => '.jpg',
        'image/jpg' => '.jpg',
        'image/png' => '.png',
        'image/gif' => '.gif',
        'image/webp' => '.webp',
        'application/pdf' => '.pdf',
    ];
    return $extensions[$contentType] ?? '.bin';
}

function publicBaseUrl(): string
{
    $scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
    $host = $_SERVER['HTTP_HOST'] ?? 'localhost';
    return $scheme . '://' . $host;
}

function uuidV4(): string
{
    $data = random_bytes(16);
    $data[6] = chr((ord($data[6]) & 0x0f) | 0x40);
    $data[8] = chr((ord($data[8]) & 0x3f) | 0x80);
    return vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex($data), 4));
}

function respond(int $status, array $body): void
{
    http_response_code($status);
    echo json_encode($body);
    exit;
}
