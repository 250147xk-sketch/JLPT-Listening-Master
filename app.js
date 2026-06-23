// ==========================================================================
// JLPT Listening Master - 画面インタラクションスクリプト
// ==========================================================================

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
    const playBtn = document.getElementById('play-button');
    const fill = document.getElementById('progress-bar-fill');
    const timeDisplay = document.getElementById('time-display');
    
    isPlaying = !isPlaying;
    
    if (isPlaying) {
        playBtn.innerHTML = '<i class="fa-solid fa-pause"></i>';
        let progressPercent = 15;
        
        audioTicker = setInterval(() => {
            if (progressPercent >= 100) {
                clearInterval(audioTicker);
                isPlaying = false;
                playBtn.innerHTML = '<i class="fa-solid fa-play"></i>';
                return;
            }
            progressPercent += 1;
            fill.style.width = progressPercent + '%';
            
            let totalSeconds = Math.floor(82 * (progressPercent / 100));
            let m = Math.floor(totalSeconds / 60);
            let s = totalSeconds % 60;
            timeDisplay.innerText = `${m}:${s < 10 ? '0' + s : s}`;
        }, 250);
    } else {
        playBtn.innerHTML = '<i class="fa-solid fa-play"></i>';
        clearInterval(audioTicker);
    }
}

// ─── 4. 解答選択 ＆ Gemini AI連携シミュレーション ───
function selectOption(element, evaluation) {
    // 選択肢のスタイルをリセット
    document.querySelectorAll('.choice-row').forEach(row => {
        row.className = 'choice-row';
    });

    const promptState = document.getElementById('ai-prompt-state');
    const responseState = document.getElementById('ai-response-state');
    const statusHeader = document.getElementById('ai-status-header');

    promptState.classList.add('hidden');
    responseState.classList.remove('hidden');

    if (evaluation === 'correct') {
        element.classList.add('state-correct');
        statusHeader.style.background = '#e0f2fe';
        statusHeader.style.color = '#0369a1';
        statusHeader.innerHTML = '<i class="fa-solid fa-circle-check"></i> 正解！スマートな聴解です。';
    } else {
        element.classList.add('state-wrong');
        document.getElementById('option-correct').classList.add('state-correct');
        statusHeader.style.background = '#fef2f2';
        statusHeader.style.color = '#b91c1c';
        statusHeader.innerHTML = '<i class="fa-solid fa-circle-xmark"></i> 不正解（AI弱点分析が作成されました）';
    }
}

// ─── 5. 状態リセット ───
function resetState() {
    document.querySelectorAll('.choice-row').forEach(row => row.className = 'choice-row');
    document.getElementById('ai-prompt-state').classList.remove('hidden');
    document.getElementById('ai-response-state').classList.add('hidden');
    document.getElementById('progress-bar-fill').style.width = '15%';
    document.getElementById('time-display').innerText = '0:14';
    if (isPlaying) toggleAudio();
}