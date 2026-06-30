// ==========================================================================
// JLPT Listening Master - 画面インタラクションスクリプト (データベース連携版)
// ==========================================================================

// ─── 過去問データベース（最初は空にしておき、PHPからダウンロードします） ───
let pastPapersDB = [];
let currentQuestionIndex = 0;
let totalScore = 0;
const pointsPerQuestion = 20; // 1問20点
let hasAnsweredCurrentQuestion = false;

// ─── 1. ログイン画面切り替え ───
function handleLogin(event) {
    event.preventDefault();
    const email = document.getElementById('email').value;
    
    if (email) {
        document.getElementById('user-display-name').innerText = email.split('@')[0];
    }
    
    document.getElementById('login-screen').classList.add('hidden');
    document.getElementById('main-dashboard').classList.remove('hidden');
}

function handleLogout() {
    document.getElementById('main-dashboard').classList.add('hidden');
    document.getElementById('login-screen').classList.remove('hidden');
    resetState();
}

// ─── 2. レベルセレクター変更 ───
function switchLevel(level) {
    document.querySelectorAll('.lvl-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.innerText.includes(level)) {
            btn.classList.add('active');
        }
    });
    console.log(`Backend Log: Loading dynamic items tailored for standard [JLPT ${level}]`);
    resetState();
}

// ─── 3. プレイヤーモック再生機能 ───
let isPlaying = false;
let audioTicker;

function toggleAudio() {
    const playBtn = document.getElementById('play-btn');
    const progressFill = document.getElementById('progress-fill');
    const timeDisplay = document.getElementById('time-display');

    if (!isPlaying) {
        isPlaying = true;
        playBtn.innerHTML = '<i class="fa-solid fa-pause"></i>';
        let currentSec = 0;
        const totalSec = 45;

        audioTicker = setInterval(() => {
            currentSec++;
            const progressPercent = (currentSec / totalSec) * 100;
            if (progressFill) progressFill.style.width = `${progressPercent}%`;

            const min = String(Math.floor(currentSec / 60)).padStart(2, '0');
            const sec = String(currentSec % 60).padStart(2, '0');
            if (timeDisplay) timeDisplay.innerText = `${min}:${sec} / 00:45`;

            if (currentSec >= totalSec) {
                clearInterval(audioTicker);
                isPlaying = false;
                playBtn.innerHTML = '<i class="fa-solid fa-play"></i>';
            }
        }, 1000);
    } else {
        clearInterval(audioTicker);
        isPlaying = false;
        playBtn.innerHTML = '<i class="fa-solid fa-play"></i>';
    }
}

// ─── 4. 回答評価アクション ───
function handleOptionSelect(element, evaluation) {
    document.querySelectorAll('.choice-row').forEach(row => {
        row.className = 'choice-row';
    });

    const promptState = document.getElementById('ai-prompt-state');
    const responseState = document.getElementById('ai-response-state');
    const statusHeader = document.getElementById('ai-status-header');

    if (promptState) promptState.classList.add('hidden');
    if (responseState) responseState.classList.remove('hidden');

    if (evaluation === 'correct') {
        element.classList.add('state-correct');
        if (statusHeader) {
            statusHeader.style.background = '#e0f2fe';
            statusHeader.style.color = '#0369a1';
            statusHeader.innerHTML = '<i class="fa-solid fa-circle-check"></i> 正解！スマートな聴解です。';
        }
    } else {
        element.classList.add('state-wrong');
        const correctOpt = document.getElementById('option-correct');
        if (correctOpt) correctOpt.classList.add('state-correct');
        if (statusHeader) {
            statusHeader.style.background = '#fef2f2';
            statusHeader.style.color = '#b91c1c';
            statusHeader.innerHTML = '<i class="fa-solid fa-circle-xmark"></i> 不正解（AI弱点分析が作成されました）';
        }
    }
}

// ─── 5. 状態リセット ───
function resetState() {
    document.querySelectorAll('.choice-row').forEach(row => row.className = 'choice-row');
    const promptState = document.getElementById('ai-prompt-state');
    const responseState = document.getElementById('ai-response-state');
    if (promptState) promptState.classList.remove('hidden');
    if (responseState) responseState.classList.add('hidden');
}


// ─── 6. データベース連携 & 過去問クイズシステム ───

// 💡 PHPの「get_questions.php」からリアルタイムにデータを読み込む非同期関数
async function fetchQuestionsFromDatabase() {
    try {
        const response = await fetch('get_questions.php');
        const data = await response.json();
        
        if (data.error) {
            console.error("Database Error:", data.error);
            alert("データベースから問題を読み込めませんでした。");
            return;
        }
        
        pastPapersDB = data; // ダウンロードしたデータを配列に格納
        console.log("Database Questions Loaded Successfully:", pastPapersDB);
    } catch (error) {
        console.error("Fetch Error:", error);
    }
}

// 💡 メインメニューから「過去問チャレンジ」をクリックした時の起動処理
async function startPastPaperChallenge(event) {
    event.preventDefault();
    
    // メニューのアクティブ表示を切り替え
    document.querySelectorAll('.menu-item').forEach(item => item.classList.remove('active'));
    document.getElementById('menu-past-papers').classList.add('active');
    
    // ヘッダーのテキストを過去問モードに変更
    document.querySelector('.header-left h1').innerText = "Past Paper Mock Test";
    document.querySelector('.header-left .subtitle').innerText = "本番の過去問データベースから問題をロードしています...";
    
    // HTML側のスコア表示バーを見せる
    const scoreBar = document.getElementById('score-bar');
    if (scoreBar) scoreBar.classList.remove('hidden');
    
    // 💥【重要】PHPからデータを取り終えるまで、ここで「待機(await)」する
    await fetchQuestionsFromDatabase();
    
    // 万が一データベースが空だった場合の安全対策
    if (pastPapersDB.length === 0) {
        alert("データベースに問題がありません。HeidiSQLでデータを追加してください。");
        return;
    }
    
    // スコアをリセットして1問目を画面に表示
    resetScoreSystem();
}

// 💡 クイズシステム全体の初期化
function resetScoreSystem() {
    currentQuestionIndex = 0;
    totalScore = 0;
    const scoreText = document.getElementById('score-text');
    if (scoreText) scoreText.innerText = '0 Pts';
    loadPastPaperQuestion(0);
}

// 💡 指定されたインデックスの問題を画面の各UIにセットする
function loadPastPaperQuestion(index) {
    if (index >= pastPapersDB.length) {
        alert(`すべての過去問が終了しました！最終得点: ${totalScore} Pts`);
        return;
    }

    const qData = pastPapersDB[index];
    hasAnsweredCurrentQuestion = false;
    
    // 問題IDとカテゴリ、問題文の書き換え
    document.querySelector('.q-id').innerText = `ID: ${qData.id}`;
    document.querySelector('.category-tag').innerHTML = `<i class="fa-regular fa-file-audio"></i> ${qData.category}`;
    document.querySelector('.question-headline h2').innerText = qData.question;
    
    // 4つの選択肢ボタンのテキストとクリックイベントを更新
    const choiceRows = document.querySelectorAll('.choice-row');
    choiceRows.forEach((row, i) => {
        row.className = 'choice-row'; // クラス（色）をリセット
        row.querySelector('.choice-text').innerText = qData.choices[i];
        
        // 正解インデックスと一致するか判定してonclick属性を設定
        const isCorrect = (i === qData.correctIndex) ? 'correct' : 'wrong';
        row.setAttribute('onclick', `selectOptionWithScore(this, '${isCorrect}')`);
    });

    // 右側のAIパネル（スクリプト、翻訳、アドバイス）の中身もDBのデータに書き換え
    const tabScript = document.getElementById('tab-script');
    if (tabScript) {
        tabScript.innerHTML = `<div class="script-japanese-box"><p>${qData.script}</p></div>`;
        document.getElementById('tab-translate').innerHTML = `<div class="script-translation-box"><p>${qData.translate}</p></div>`;
        document.getElementById('tab-ai-advice').innerHTML = `<div class="ai-info-section error-reason"><h5>AI分析</h5><p class="section-desc">${qData.aiAdvice}</p></div>`;
    }

    // スコアバーの進捗テキストを更新
    document.getElementById('progress-text').innerText = `${index + 1} / ${pastPapersDB.length} Q`;
    
    // 「次の問題へ」ボタンを隠す
    const nextBtn = document.getElementById('next-btn');
    if (nextBtn) nextBtn.classList.add('hidden');
}

// 💡 選択肢をクリックしたときのスコア加算＆判定処理
function selectOptionWithScore(element, evaluation) {
    if (hasAnsweredCurrentQuestion) return; // 2回クリック防止
    hasAnsweredCurrentQuestion = true;

    const promptState = document.getElementById('ai-prompt-state');
    const responseState = document.getElementById('ai-response-state');
    const statusHeader = document.getElementById('ai-status-header');

    if (promptState) promptState.classList.add('hidden');
    if (responseState) responseState.classList.remove('hidden');

    if (evaluation === 'correct') {
        element.classList.add('state-correct');
        totalScore += pointsPerQuestion; // 点数を足す
        document.getElementById('score-text').innerText = `${totalScore} Pts`;

        if (statusHeader) {
            statusHeader.style.background = '#e0f2fe';
            statusHeader.style.color = '#0369a1';
            statusHeader.innerHTML = `<i class="fa-solid fa-circle-check"></i> Correct! (+${pointsPerQuestion} Pts)`;
        }
    } else {
        element.classList.add('state-wrong');
        
        // 不正解のときは、どれが正しい答えだったかを自動で緑色にハイライト
        const currentQ = pastPapersDB[currentQuestionIndex];
        const choiceRows = document.querySelectorAll('.choice-row');
        choiceRows[currentQ.correctIndex].classList.add('state-correct');

        if (statusHeader) {
            statusHeader.style.background = '#fef2f2';
            statusHeader.style.color = '#b91c1c';
            statusHeader.innerHTML = '<i class="fa-solid fa-circle-xmark"></i> Incorrect. Check AI Advice.';
        }
    }

    // 「次の問題へ」ボタンを表示
    const nextBtn = document.getElementById('next-btn');
    if (nextBtn) nextBtn.classList.remove('hidden');
}

// 💡 次の問題ボタンを押したときの進む処理
function loadNextQuestion() {
    currentQuestionIndex++;
    loadPastPaperQuestion(currentQuestionIndex);
    
    // AIアドバイスパネルの状態を初期状態（回答前）に戻す
    if (document.getElementById('ai-prompt-state')) document.getElementById('ai-prompt-state').classList.remove('hidden');
    if (document.getElementById('ai-response-state')) document.getElementById('ai-response-state').classList.add('hidden');
}