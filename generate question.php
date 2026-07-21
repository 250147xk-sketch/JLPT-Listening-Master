<?php
// =========================================================================
// generate_question.php
// 管理者用ツール：Gemini APIで新しい問題を1問作成し、DBに保存します。
// ブラウザで直接開いて実行してください（フロントエンドからは呼ばれません）。
// 例: generate_question.php?level=N3
// =========================================================================

require __DIR__ . '/vendor/autoload.php';
require __DIR__ . '/db.php';

use Dotenv\Dotenv;

header('Content-Type: text/plain; charset=utf-8');

$dotenv = Dotenv::createImmutable(__DIR__);
$dotenv->load();

$apiKey = $_ENV['GEMINI_API_KEY'] ?? null;
$model  = $_ENV['GEMINI_MODEL'] ?? 'gemini-2.5-flash';

if (!$apiKey || $apiKey === 'YOUR_NEW_API_KEY') {
    die("エラー: .env の GEMINI_API_KEY が設定されていません。あなたの実際のAPIキーに書き換えてください。\n");
}

$level = $_GET['level'] ?? 'N3';
$allowedLevels = ['N1', 'N2', 'N3', 'N4', 'N5'];
if (!in_array($level, $allowedLevels, true)) {
    die("エラー: level は N1〜N5 のいずれかを指定してください。\n");
}

$prompt = <<<PROMPT
Create one JLPT {$level} listening comprehension question for Japanese learners.
Return ONLY valid JSON, with no markdown code fences and no extra commentary, in exactly this shape:
{
  "level": "{$level}",
  "category": "課題理解問題",
  "question": "the question shown to the learner, written in Japanese",
  "choices": ["choice 1", "choice 2", "choice 3", "choice 4"],
  "correctIndex": 0,
  "script": "the full Japanese conversation or monologue the learner would have listened to",
  "translate": "an English translation of the script",
  "aiAdvice": "short advice in Japanese about the trap or reasoning in this question"
}
correctIndex must be a 0-based index (0, 1, 2, or 3) into the choices array.
PROMPT;

$url = "https://generativelanguage.googleapis.com/v1beta/models/{$model}:generateContent?key=" . $apiKey;

$data = [
    "contents" => [
        [
            "parts" => [
                ["text" => $prompt]
            ]
        ]
    ]
];

$ch = curl_init($url);
curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_POST => true,
    CURLOPT_HTTPHEADER => ["Content-Type: application/json"],
    CURLOPT_POSTFIELDS => json_encode($data),
]);

$response = curl_exec($ch);

if (curl_errno($ch)) {
    die("cURL Error: " . curl_error($ch) . "\n");
}
curl_close($ch);

$result = json_decode($response, true);
$text = $result['candidates'][0]['content']['parts'][0]['text'] ?? null;

if (!$text) {
    die("Gemini APIからテキストを取得できませんでした。レスポンス全体:\n" . $response . "\n");
}

// Gemini sometimes wraps JSON in ```json ... ``` fences — strip those.
$text = preg_replace('/^```json\s*|\s*```$/m', '', trim($text));

$q = json_decode($text, true);

if (!$q || !isset($q['choices']) || count($q['choices']) < 4) {
    die("AIレスポンスのJSON解析に失敗しました。受け取った内容:\n" . $text . "\n");
}

$stmt = $pdo->prepare(
    "INSERT INTO questions
        (level, category, question, choice1, choice2, choice3, choice4, correct_index, script, translate, ai_advice)
     VALUES
        (:level, :category, :question, :c1, :c2, :c3, :c4, :correct, :script, :translate, :advice)"
);

$stmt->execute([
    'level'     => $q['level'] ?? $level,
    'category'  => $q['category'] ?? '課題理解問題',
    'question'  => $q['question'],
    'c1'        => $q['choices'][0],
    'c2'        => $q['choices'][1],
    'c3'        => $q['choices'][2],
    'c4'        => $q['choices'][3],
    'correct'   => (int)($q['correctIndex'] ?? 0),
    'script'    => $q['script'] ?? '',
    'translate' => $q['translate'] ?? '',
    'advice'    => $q['aiAdvice'] ?? '',
]);

echo "新しい問題をデータベースに追加しました！ (ID: " . $pdo->lastInsertId() . ", Level: {$level})\n\n";
echo $text . "\n";