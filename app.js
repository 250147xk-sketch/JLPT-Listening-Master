// ==========================================================================
// JLPT Listening Master - 画面インタラクションスクリプト (データベース連携版)
// ==========================================================================

// ─── 過去問データベース（最初は空にしておき、PHPからダウンロードします） ───
let pastPapersDB = [];
let currentQuestionIndex = 0;
let totalScore = 0;
const pointsPerQuestion = 20; // 1問20点
let hasAnsweredCurrentQuestion = false;
let currentLevel = 'N2'; // ヘッダーの初期アクティブレベルと合わせる
let isPastPaperMode = false; // 過去問チャレンジ中かどうか
let answerHistory = []; // 学習履歴・統計画面のためのセッション内解答ログ

// ─── 1. ログイン画面切り替え ───
function handleLogin(event) {
    event.preventDefault();
    const email = document.getElementById('email').value;
    
    if (email) {
        const displayName = email.split('@')[0];
        document.getElementById('user-display-name').innerText = displayName;

        // 💡 アバターの頭文字もログインしたユーザー名に合わせて更新する
        const avatarEl = document.getElementById('user-avatar');
        if (avatarEl && displayName.length > 0) {
            avatarEl.innerText = displayName.charAt(0).toUpperCase();
        }
    }
    
    document.getElementById('login-screen').classList.add('hidden');
    document.getElementById('main-dashboard').classList.remove('hidden');
}

function handleLogout() {
    document.getElementById('main-dashboard').classList.add('hidden');
    document.getElementById('login-screen').classList.remove('hidden');
    isPastPaperMode = false;
    resetState();
    hideAllViews();
    document.getElementById('view-home').classList.remove('hidden');
    switchMenuActive('menu-home');
    document.querySelector('.header-left h1').innerText = 'Home Page';
    document.querySelector('.header-left .subtitle').innerText = '自分のレベルに合わせてスマートに聴解をマスターしよう';
    const scoreBar = document.getElementById('score-bar');
    if (scoreBar) scoreBar.classList.add('hidden');

    // 💡 プロフィール表示をデフォルトに戻す
    document.getElementById('user-display-name').innerText = 'ユーザー';
    const avatarEl = document.getElementById('user-avatar');
    if (avatarEl) avatarEl.innerText = 'U';
}
// ─── 2. レベルセレクター変更 ───
function switchLevel(level) {
    document.querySelectorAll('.lvl-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.innerText.includes(level)) {
            btn.classList.add('active');
        }
    });
    currentLevel = level;
    console.log(`Backend Log: Loading dynamic items tailored for standard [JLPT ${level}]`);

    if (isPastPaperMode) {
        // 過去問チャレンジ中にレベルを変えたら、そのレベルの問題を読み直す
        fetchQuestionsFromDatabase().then(() => {
            if (pastPapersDB.length === 0) {
                alert(`JLPT ${level} の問題がまだデータベスにありません。`);
                return;
            }
            resetScoreSystem();
        });
    } else {
        resetState();
    }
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


// ─── 6. メインメニュー画面切り替え（ホーム / 学習履歴 / 統計・弱点分析） ───

// 💡 サイドバーのメニュー項目の active 表示を切り替える共通関数
function switchMenuActive(activeId) {
    document.querySelectorAll('.menu-item').forEach(item => item.classList.remove('active'));
    const el = document.getElementById(activeId);
    if (el) el.classList.add('active');
}

// 💡 3つの画面（ホーム／学習履歴／統計）をすべて隠す共通関数
function hideAllViews() {
    document.getElementById('view-home').classList.add('hidden');
    document.getElementById('view-history').classList.add('hidden');
    document.getElementById('view-stats').classList.add('hidden');
}

// 💡 ヘッダー（タイトル・サブタイトル）を差し替える共通関数
function setHeaderText(title, subtitle) {
    document.querySelector('.header-left h1').innerText = title;
    document.querySelector('.header-left .subtitle').innerText = subtitle;
}

// 💡「ホーム」クリック時：デモ問題画面に戻る（過去問モードも終了する）
function showHomeView(event) {
    if (event) event.preventDefault();
    isPastPaperMode = false;
    switchMenuActive('menu-home');
    hideAllViews();
    document.getElementById('view-home').classList.remove('hidden');
    setHeaderText('Home Page', '自分のレベルに合わせてスマートに聴解をマスターしよう');
    const scoreBar = document.getElementById('score-bar');
    if (scoreBar) scoreBar.classList.add('hidden');
    resetState();
}

// 💡「学習履歴」クリック時：これまでに解答した問題の一覧を表示
function showHistoryView(event) {
    if (event) event.preventDefault();
    switchMenuActive('menu-history');
    hideAllViews();
    document.getElementById('view-history').classList.remove('hidden');
    setHeaderText('Learning History', 'これまでに解答した問題の履歴を確認できます');
    const scoreBar = document.getElementById('score-bar');
    if (scoreBar) scoreBar.classList.add('hidden');
    renderHistoryView();
}

// 💡「統計・弱点分析」クリック時：正答率とレベル別の弱点を表示
function showStatsView(event) {
    if (event) event.preventDefault();
    switchMenuActive('menu-stats');
    hideAllViews();
    document.getElementById('view-stats').classList.remove('hidden');
    setHeaderText('Stats & Weakness Analysis', '正答率とレベル別の弱点を分析します');
    const scoreBar = document.getElementById('score-bar');
    if (scoreBar) scoreBar.classList.add('hidden');
    renderStatsView();
}

// 💡 学習履歴画面の中身を answerHistory から描画する
function renderHistoryView() {
    const emptyEl = document.getElementById('history-empty');
    const listEl = document.getElementById('history-list');
    if (!emptyEl || !listEl) return;

    if (answerHistory.length === 0) {
        emptyEl.classList.remove('hidden');
        listEl.classList.add('hidden');
        return;
    }

    emptyEl.classList.add('hidden');
    listEl.classList.remove('hidden');

    // 新しい解答が上にくるように反転して表示
    listEl.innerHTML = answerHistory.slice().reverse().map(entry => `
        <div class="history-item ${entry.isCorrect ? 'is-correct' : 'is-wrong'}">
            <div class="history-item-icon">
                <i class="fa-solid ${entry.isCorrect ? 'fa-circle-check' : 'fa-circle-xmark'}"></i>
            </div>
            <div class="history-item-body">
                <div class="history-item-top">
                    <span class="history-item-level">JLPT ${entry.level}</span>
                    <span class="history-item-category">${entry.category}</span>
                </div>
                <p class="history-item-question">${entry.question}</p>
            </div>
            <div class="history-item-result">${entry.isCorrect ? '正解' : '不正解'}</div>
        </div>
    `).join('');
}

// 💡 統計・弱点分析画面の中身を answerHistory から集計して描画する
function renderStatsView() {
    const emptyEl = document.getElementById('stats-empty');
    const bodyEl = document.getElementById('stats-body');
    if (!emptyEl || !bodyEl) return;

    if (answerHistory.length === 0) {
        emptyEl.classList.remove('hidden');
        bodyEl.classList.add('hidden');
        return;
    }

    emptyEl.classList.add('hidden');
    bodyEl.classList.remove('hidden');

    const total = answerHistory.length;
    const correct = answerHistory.filter(e => e.isCorrect).length;
    const rate = Math.round((correct / total) * 100);

    document.getElementById('stat-total').innerText = total;
    document.getElementById('stat-correct').innerText = correct;
    document.getElementById('stat-rate').innerText = `${rate}%`;

    // レベルごとに集計（弱点分析：正答率が低いレベルほど注意が必要）
    const levels = {};
    answerHistory.forEach(entry => {
        if (!levels[entry.level]) levels[entry.level] = { total: 0, correct: 0 };
        levels[entry.level].total++;
        if (entry.isCorrect) levels[entry.level].correct++;
    });

    const byLevelEl = document.getElementById('stats-by-level');
    byLevelEl.innerHTML = Object.keys(levels).sort().map(lvl => {
        const stat = levels[lvl];
        const pct = Math.round((stat.correct / stat.total) * 100);
        return `
            <div class="level-stat-row">
                <span class="level-stat-label">JLPT ${lvl}</span>
                <div class="level-stat-track">
                    <div class="level-stat-fill" style="width: ${pct}%"></div>
                </div>
                <span class="level-stat-pct">${pct}% (${stat.correct}/${stat.total})</span>
            </div>
        `;
    }).join('');
}


// ─── 7. データベース連携 & 過去問クイズシステム ───

// 💡 PHPの「get_questions.php」からリアルタイムにデータを読み込む非同期関数
async function fetchQuestionsFromDatabase() {
    try {
        const response = await fetch(`get_questions.php?level=${encodeURIComponent(currentLevel)}`);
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
    isPastPaperMode = true;

    // メニューのアクティブ表示を切り替え、ホーム画面（問題カード）を表示
    switchMenuActive('menu-past-papers');
    hideAllViews();
    document.getElementById('view-home').classList.remove('hidden');

    // ヘッダーのテキストを過去問モードに変更
    setHeaderText('Past Paper Mock Test', '本番の過去問データベースから問題をロードしています...');
    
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

    // 💡 学習履歴・統計画面のためにこの解答を記録する
    const answeredQ = pastPapersDB[currentQuestionIndex];
    if (answeredQ) {
        answerHistory.push({
            id: answeredQ.id,
            level: answeredQ.level || currentLevel,
            category: answeredQ.category,
            question: answeredQ.question,
            isCorrect: evaluation === 'correct'
        });
    }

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
/* =========================================================
   Auto-load all sections' questions from questions.json
   ========================================================= */
window.QUESTION_BANK = {};       // { section: { level: [ ... ] } }
window.currentSection = window.currentSection || 'listening';
window.currentLevel   = window.currentLevel   || 'N5';
window.currentIndex   = 0;

async function loadAllQuestions() {
    try {
        const res = await fetch('questions.json', { cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        window.QUESTION_BANK = await res.json();
        console.log('[questions] loaded sections:', Object.keys(window.QUESTION_BANK));
        buildSectionMenu();
        renderCurrentQuestion();
    } catch (err) {
        console.error('[questions] load failed:', err);
        const host = document.getElementById('question-host');
        if (host) host.innerHTML =
            `<p class="error">問題データを読み込めませんでした（${err.message}）</p>`;
    }
}

function buildSectionMenu() {
    const nav = document.getElementById('section-nav');
    if (!nav) return;
    nav.innerHTML = '';
    Object.keys(window.QUESTION_BANK).forEach(section => {
        const btn = document.createElement('button');
        btn.className = 'section-btn';
        btn.textContent = section.toUpperCase();
        btn.dataset.section = section;
        btn.onclick = () => switchSection(section);
        if (section === window.currentSection) btn.classList.add('active');
        nav.appendChild(btn);
    });
}

function switchSection(section) {
    window.currentSection = section;
    window.currentIndex = 0;
    document.querySelectorAll('.section-btn')
        .forEach(b => b.classList.toggle('active', b.dataset.section === section));
    renderCurrentQuestion();
}

function getCurrentPool() {
    const s = window.QUESTION_BANK[window.currentSection] || {};
    return s[window.currentLevel] || [];
}

function renderCurrentQuestion() {
    const host = document.getElementById('question-host');
    if (!host) return;
    const pool = getCurrentPool();
    if (!pool.length) {
        host.innerHTML = `<p class="empty">「${window.currentSection} / ${window.currentLevel}」の問題はまだありません。</p>`;
        return;
    }
    const q = pool[window.currentIndex % pool.length];
    host.innerHTML = `
        <div class="q-card">
            <div class="q-meta">${window.currentSection.toUpperCase()} · ${window.currentLevel} · ${window.currentIndex + 1}/${pool.length}</div>
            ${q.passage ? `<p class="q-passage">${q.passage}</p>` : ''}
            ${q.audio   ? `<audio controls src="${q.audio}"></audio>` : ''}
            <h3 class="q-prompt">${q.prompt}</h3>
            <div class="q-choices">
                ${q.choices.map((c, i) =>
                    `<button class="choice-btn" data-i="${i}">${c}</button>`
                ).join('')}
            </div>
            <p class="q-explain hidden">${q.explain || ''}</p>
        </div>`;
    host.querySelectorAll('.choice-btn').forEach(btn => {
        btn.onclick = () => {
            const picked = Number(btn.dataset.i);
            host.querySelectorAll('.choice-btn').forEach((b, i) => {
                b.classList.toggle('correct', i === q.answer);
                if (i === picked && i !== q.answer) b.classList.add('wrong');
                b.disabled = true;
            });
            host.querySelector('.q-explain')?.classList.remove('hidden');
        };
    });
}

function nextQuestion() {
    window.currentIndex++;
    renderCurrentQuestion();
}

// Hook into your existing level switcher
const _origSwitchLevel = window.switchLevel;
window.switchLevel = function (level) {
    window.currentLevel = level;
    window.currentIndex = 0;
    if (typeof _origSwitchLevel === 'function') _origSwitchLevel(level);
    renderCurrentQuestion();
};

document.addEventListener('DOMContentLoaded', loadAllQuestions);
document.getElementById('next-btn')?.addEventListener('click', nextQuestion);