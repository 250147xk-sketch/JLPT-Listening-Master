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

// NOTE: this no longer die()s directly. It throws PDOException instead,
// so callers (like get_questions.php) can catch it and return proper JSON
// errors instead of breaking response.json() on the frontend.
$pdo = new PDO($dsn, $user, $pass, $options);