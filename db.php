<?php
// =========================================================================
// db.php - PDOによるデータベース接続設定
// =========================================================================
$host = 'localhost';
$db   = 'jlpt_master';
$user = 'root'; // Laragonのデフォルト
$pass = '';     // Laragonのデフォルト（空欄）
$charset = 'utf8mb4';

$dsn = "mysql:host=$host;dbname=$db;charset=$charset";
$options = [
    PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION, // エラー時に例外を投げる
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,       // 連想配列でデータを取得
    PDO::ATTR_EMULATE_PREPARES   => false,                  // SQLインジェクション対策
];

try {
     $pdo = new PDO($dsn, $user, $pass, $options);
} catch (\PDOException $e) {
     // 接続エラーが起きた場合はメッセージを表示
     die("Database Connection Failed: " . $e->getMessage());
}
?>