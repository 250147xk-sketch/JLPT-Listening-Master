<?php
// =========================================================================
// get_questions.php
// データベースの questions テーブルから問題を取得し、
// app.js が期待する形式の JSON 配列として返す。
// 例: get_questions.php?level=N3  → N3の問題だけ取得
//     get_questions.php           → 全レベルの問題を取得
// =========================================================================

header('Content-Type: application/json; charset=utf-8');

try {
    require __DIR__ . '/db.php';

    $level = isset($_GET['level']) ? trim($_GET['level']) : null;

    if ($level) {
        $stmt = $pdo->prepare("SELECT * FROM questions WHERE level = :level ORDER BY id ASC");
        $stmt->execute(['level' => $level]);
    } else {
        $stmt = $pdo->query("SELECT * FROM questions ORDER BY id ASC");
    }

    $rows = $stmt->fetchAll();

    $questions = array_map(function ($row) {
        return [
            'id'           => (int)$row['id'],
            'level'        => $row['level'],
            'category'     => $row['category'],
            'question'     => $row['question'],
            'audioUrl'     => $row['audio_url'],
            'choices'      => [
                $row['choice1'],
                $row['choice2'],
                $row['choice3'],
                $row['choice4'],
            ],
            'correctIndex' => (int)$row['correct_index'],
            'script'       => $row['script'],
            'translate'    => $row['translate'],
            'aiAdvice'     => $row['ai_advice'],
        ];
    }, $rows);

    echo json_encode($questions, JSON_UNESCAPED_UNICODE);

} catch (\PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Database Error: ' . $e->getMessage()]);
} catch (\Throwable $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Server Error: ' . $e->getMessage()]);
}