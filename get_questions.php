<?php
// =========================================================================
// get_questions.php - データベースの問題データをJSONでフロントエンドに返す
// =========================================================================
header('Content-Type: application/json; charset=utf-8');
require_once 'db.php'; // ステップ1で作ったファイルを読み込む

try {
    // 1. questionsテーブルからすべての問題を引っ張ってくるSQLを実行
    $stmt = $pdo->query('SELECT * FROM questions');
    $rawQuestions = $stmt->fetchAll();

    // 2. JavaScript（app.js）が処理しやすい配列の形に並び替える
    $formattedQuestions = [];
    foreach ($rawQuestions as $row) {
        $formattedQuestions[] = [
            "id" => $row['q_id_string'],
            "level" => $row['level'],
            "category" => $row['category'],
            "question" => $row['question_text'],
            "choices" => [
                $row['choice1'],
                $row['choice2'],
                $row['choice3'],
                $row['choice4']
            ],
            "correctIndex" => (int)$row['correct_index'],
            "script" => $row['script_text'],
            "translate" => $row['translate_text'],
            "aiAdvice" => $row['ai_advice']
        ];
    }

    // 3. 日本語が文字化けしないようにJSON形式に変換して出力
    echo json_encode($formattedQuestions, JSON_UNESCAPED_UNICODE);

} catch (Exception $e) {
    // エラーが起きた場合はエラー内容をJSONで返す
    echo json_encode(["error" => $e->getMessage()]);
}
?>