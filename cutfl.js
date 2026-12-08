const CUTFL_PROGRESS_KEY = 'cutfl_exam_progress';
const CUTFL_TARGET_DATE_KEY = 'cutfl_target_date';

let listeningIndex = 0;
let listeningAnswered = false;
let listeningPlayed = false;
let listeningSessionCorrect = 0;
let listeningSessionAnswered = 0;
let readingIndex = 0;
let readingAnswered = false;
let readingSessionCorrect = 0;
let readingSessionAnswered = 0;
let writingPromptIndex = -1;
let writingTimerSeconds = 3600;
let writingTimerHandle = null;
let listeningLevelFilter = 'all';
let readingLevelFilter = 'all';

function levelOf(item) {
    return item.level || 'intermediate';
}

function getListeningPool() {
    const bank = typeof getAiBank === 'function' ? (getAiBank().listening || []) : [];
    const all = cutflListeningQuestions.concat(bank);
    if (listeningLevelFilter === 'all') return all;
    return all.filter(q => levelOf(q) === listeningLevelFilter);
}

function getReadingPool() {
    const bank = typeof getAiBank === 'function' ? (getAiBank().reading || []) : [];
    const all = cutflReadingQuestions.concat(bank);
    if (readingLevelFilter === 'all') return all;
    return all.filter(q => levelOf(q) === readingLevelFilter);
}

function updateFilterButtons(selector, attr, value) {
    document.querySelectorAll(selector).forEach(btn => {
        const active = btn.dataset[attr] === value;
        btn.className = active
            ? `${selector.slice(1)} px-3 py-1.5 rounded-full text-xs font-bold bg-slate-900 text-white`
            : `${selector.slice(1)} px-3 py-1.5 rounded-full text-xs font-bold bg-white border text-slate-600`;
    });
}

function setListeningLevelFilter(f) {
    listeningLevelFilter = f;
    listeningIndex = 0;
    updateFilterButtons('.listening-filter', 'lfilter', f);
    resetListeningExercise();
}

function setReadingLevelFilter(f) {
    readingLevelFilter = f;
    readingIndex = 0;
    updateFilterButtons('.reading-filter', 'rfilter', f);
    resetReadingExercise();
}

function resetReadingExercise() {
    renderReadingQuestion();
}

function getCutflProgress() {
    const fallback = {
        listening: { correct: 0, attempted: 0 },
        reading: { correct: 0, attempted: 0 },
        speaking: { attempted: 0 },
        writing: { attempted: 0, lastScore: null },
        quiz: { attempted: 0, lastScore: null }
    };
    try {
        const saved = JSON.parse(localStorage.getItem(CUTFL_PROGRESS_KEY) || '{}');
        return {
            listening: { ...fallback.listening, ...saved.listening },
            reading: { ...fallback.reading, ...saved.reading },
            speaking: { ...fallback.speaking, ...saved.speaking },
            writing: { ...fallback.writing, ...saved.writing },
            quiz: { ...fallback.quiz, ...saved.quiz }
        };
    } catch {
        return fallback;
    }
}

function saveCutflProgress(progress) {
    localStorage.setItem(CUTFL_PROGRESS_KEY, JSON.stringify(progress));
    updateCutflDashboard();
}

function recordCutflMultipleChoice(skill, isCorrect) {
    const progress = getCutflProgress();
    progress[skill].attempted += 1;
    if (isCorrect) progress[skill].correct += 1;
    saveCutflProgress(progress);
}

function accuracyText(skill) {
    if (!skill.attempted) return '尚未練習';
    return `${skill.correct}/${skill.attempted} · ${Math.round(skill.correct / skill.attempted * 100)}%`;
}

function updateCutflDashboard() {
    const progress = getCutflProgress();
    const listening = document.getElementById('dashboard-listening');
    const reading = document.getElementById('dashboard-reading');
    const speaking = document.getElementById('dashboard-speaking');
    const writing = document.getElementById('dashboard-writing');
    const writingAttempts = document.getElementById('writing-attempts');
    if (listening) listening.innerText = accuracyText(progress.listening);
    if (reading) reading.innerText = accuracyText(progress.reading);
    if (speaking) speaking.innerText = progress.speaking.attempted ? `已完成 ${progress.speaking.attempted} 次錄音` : '尚未練習';
    if (writing) {
        writing.innerText = progress.writing.attempted
            ? `已評改 ${progress.writing.attempted} 篇 · 最近 ${progress.writing.lastScore ?? '--'}分`
            : '尚未練習';
    }
    if (writingAttempts) writingAttempts.innerText = `${progress.writing.attempted} 次`;
}

function initializeCutflTargetDate() {
    const input = document.getElementById('cutfl-target-date');
    if (!input) return;
    const saved = localStorage.getItem(CUTFL_TARGET_DATE_KEY);
    if (!saved) localStorage.setItem(CUTFL_TARGET_DATE_KEY, '2027-06-01');
    input.value = saved || '2027-06-01';
    updateCutflDaysLeft();
}

function saveCutflTargetDate() {
    const value = document.getElementById('cutfl-target-date')?.value;
    if (value) localStorage.setItem(CUTFL_TARGET_DATE_KEY, value);
    updateCutflDaysLeft();
    if (typeof updateLearningWidgets === 'function') updateLearningWidgets();
}

function updateCutflDaysLeft() {
    const value = document.getElementById('cutfl-target-date')?.value;
    const output = document.getElementById('cutfl-days-left');
    if (!value || !output) return;
    const target = new Date(`${value}T00:00:00`);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const days = Math.ceil((target - today) / 86400000);
    output.innerText = days >= 0 ? `${days} 日` : '已到期';
}

function updateCutflNavigation(sectionId) {
    document.querySelectorAll('.cutfl-nav').forEach(button => {
        const active = button.dataset.section === sectionId;
        button.classList.remove('bg-slate-900', 'text-white', 'bg-violet-50', 'text-violet-700');
        button.classList.toggle('text-slate-600', !active);
        if (active) button.classList.add('bg-slate-900', 'text-white');
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function createAnswerButtons(container, options, onSelect) {
    if (!container) return;
    container.innerHTML = '';
    options.forEach((option, index) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'cutfl-answer w-full p-4 border-2 border-slate-100 hover:border-cyan-500 hover:bg-cyan-50 text-left rounded-2xl transition thai-font';
        button.innerText = `${index + 1}. ${option}`;
        button.addEventListener('click', () => onSelect(index, button));
        container.appendChild(button);
    });
}

function renderListeningQuestion() {
    const pool = getListeningPool();
    const questionEl = document.getElementById('listening-question');
    if (!pool.length) {
        questionEl.innerText = '呢個難度暫時冇題目，試吓用 AI 生成，或者揀「全部」。';
        document.getElementById('listening-options').innerHTML = '';
        document.getElementById('listening-progress').innerText = '0 / 0';
        return;
    }
    if (listeningIndex >= pool.length) listeningIndex = 0;
    const item = pool[listeningIndex];
    listeningAnswered = false;
    listeningPlayed = false;
    document.getElementById('listening-type').innerText = `${item.type} · ${levelOf(item)}`;
    document.getElementById('listening-progress').innerText = `${listeningIndex + 1} / ${pool.length}`;
    questionEl.innerText = item.question;
    document.getElementById('listening-play-status').innerText = '按下播放，然後回答問題';
    const playButton = document.getElementById('listening-play-btn');
    playButton.disabled = false;
    playButton.classList.remove('opacity-40');
    document.getElementById('listening-feedback').classList.add('hidden');
    document.getElementById('listening-next-btn').classList.add('hidden');
    createAnswerButtons(document.getElementById('listening-options'), item.options, answerListeningQuestion);
}

function playListeningAudio() {
    const pool = getListeningPool();
    if (!pool.length) return;
    const item = pool[listeningIndex];
    const examMode = document.getElementById('listening-exam-mode')?.checked;
    if (examMode && listeningPlayed) return;
    listeningPlayed = true;
    playAudio(item.audio);
    document.getElementById('listening-play-status').innerText = examMode
        ? '播放中｜考試模式不可重播'
        : '播放中｜可按播放鍵重聽';
    if (examMode) {
        const button = document.getElementById('listening-play-btn');
        button.disabled = true;
        button.classList.add('opacity-40');
    }
}

function answerListeningQuestion(selected, selectedButton) {
    if (listeningAnswered) return;
    listeningAnswered = true;
    const pool = getListeningPool();
    const item = pool[listeningIndex];
    const correct = selected === item.answer;
    listeningSessionAnswered += 1;
    if (correct) listeningSessionCorrect += 1;
    recordCutflMultipleChoice('listening', correct);
    if (typeof trackDailyActivity === 'function') trackDailyActivity('listening', correct);
    if (!correct && typeof logError === 'function') {
        logError({ skill: 'listening', type: item.type, audio: item.audio, question: item.question, options: item.options, answer: item.answer, chosen: item.options[selected], explanation: item.explanation });
    }
    showCutflAnswerResult('listening', item, selected, selectedButton, correct);
    document.getElementById('listening-session-score').innerText = `${listeningSessionCorrect} / ${listeningSessionAnswered}`;
}

function showCutflAnswerResult(prefix, item, selected, selectedButton, correct) {
    document.querySelectorAll(`#${prefix}-options .cutfl-answer`).forEach((button, index) => {
        button.disabled = true;
        if (index === item.answer) {
            button.className = 'cutfl-answer w-full p-4 border-2 border-emerald-500 bg-emerald-50 text-emerald-800 text-left rounded-2xl thai-font';
        } else if (button === selectedButton) {
            button.className = 'cutfl-answer w-full p-4 border-2 border-rose-500 bg-rose-50 text-rose-800 text-left rounded-2xl thai-font';
        } else {
            button.classList.add('opacity-40');
        }
    });
    const feedback = document.getElementById(`${prefix}-feedback`);
    feedback.className = `mt-5 p-4 rounded-2xl text-sm ${correct ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'}`;
    feedback.innerHTML = `<strong>${correct ? '✅ 答對了' : '❌ 答案不正確'}</strong><div class="mt-1">${item.explanation || ''}</div>`;

    if (prefix === 'listening' && item.audio) {
        const transcriptBox = document.createElement('div');
        transcriptBox.className = 'mt-4 p-4 bg-white/90 border border-slate-200 rounded-xl text-slate-800';
        const header = document.createElement('div');
        header.className = 'flex flex-wrap items-center justify-between gap-2 mb-2';
        header.innerHTML = `<span class="text-xs font-bold text-cyan-800 uppercase tracking-wider">📜 聽力原文（點擊任何泰文字即查意思／存 SRS）</span>`;
        const actions = document.createElement('div');
        actions.className = 'flex items-center gap-2';
        const replayBtn = document.createElement('button');
        replayBtn.type = 'button';
        replayBtn.className = 'px-3 py-1 bg-cyan-700 text-white rounded-lg text-xs font-bold hover:bg-cyan-800 transition';
        replayBtn.textContent = '🔊 重聽原文';
        replayBtn.onclick = () => playAudio(item.audio);
        const explainBtn = document.createElement('button');
        explainBtn.type = 'button';
        explainBtn.className = 'px-3 py-1 bg-blue-50 text-blue-700 border border-blue-200 rounded-lg text-xs font-bold hover:bg-blue-100 transition';
        explainBtn.textContent = '💬 送去句子拆解';
        explainBtn.onclick = () => {
            if (typeof sendTextToExplain === 'function') sendTextToExplain(item.audio);
        };
        actions.appendChild(replayBtn);
        actions.appendChild(explainBtn);
        header.appendChild(actions);
        transcriptBox.appendChild(header);

        const body = document.createElement('div');
        body.className = 'thai-font text-base leading-loose text-slate-800';
        if (typeof renderClickableThai === 'function') {
            renderClickableThai(body, item.audio);
        } else {
            body.textContent = item.audio;
        }
        transcriptBox.appendChild(body);
        feedback.appendChild(transcriptBox);
    }

    document.getElementById(`${prefix}-next-btn`).classList.remove('hidden');
}

function nextListeningQuestion() {
    const pool = getListeningPool();
    if (!pool.length) return;
    listeningIndex = (listeningIndex + 1) % pool.length;
    renderListeningQuestion();
}

function resetListeningExercise() {
    window.speechSynthesis?.cancel();
    renderListeningQuestion();
}

function playReadingPassageAudio() {
    const pool = getReadingPool();
    const item = pool[readingIndex];
    if (item && item.passage) playAudio(item.passage);
}

function explainCurrentReadingPassage() {
    const pool = getReadingPool();
    const item = pool[readingIndex];
    if (item && item.passage && typeof sendTextToExplain === 'function') {
        sendTextToExplain(item.passage);
    }
}

function renderReadingQuestion() {
    const pool = getReadingPool();
    const questionEl = document.getElementById('reading-question');
    const passageEl = document.getElementById('reading-passage');
    if (!pool.length) {
        passageEl.innerText = '';
        questionEl.innerText = '呢個難度暫時冇題目，試吓用 AI 生成，或者揀「全部」。';
        document.getElementById('reading-options').innerHTML = '';
        document.getElementById('reading-progress').innerText = '0 / 0';
        return;
    }
    if (readingIndex >= pool.length) readingIndex = 0;
    const item = pool[readingIndex];
    readingAnswered = false;
    document.getElementById('reading-type').innerText = `${item.type} · ${levelOf(item)}`;
    document.getElementById('reading-progress').innerText = `${readingIndex + 1} / ${pool.length}`;
    if (typeof renderClickableThai === 'function') {
        renderClickableThai(passageEl, item.passage);
    } else {
        passageEl.innerText = item.passage;
    }
    questionEl.innerText = item.question;
    document.getElementById('reading-feedback').classList.add('hidden');
    document.getElementById('reading-next-btn').classList.add('hidden');
    createAnswerButtons(document.getElementById('reading-options'), item.options, answerReadingQuestion);
}

function answerReadingQuestion(selected, selectedButton) {
    if (readingAnswered) return;
    readingAnswered = true;
    const pool = getReadingPool();
    const item = pool[readingIndex];
    const correct = selected === item.answer;
    readingSessionAnswered += 1;
    if (correct) readingSessionCorrect += 1;
    recordCutflMultipleChoice('reading', correct);
    if (typeof trackDailyActivity === 'function') trackDailyActivity('reading', correct);
    if (!correct && typeof logError === 'function') {
        logError({ skill: 'reading', type: item.type, passage: item.passage, question: item.question, options: item.options, answer: item.answer, chosen: item.options[selected], explanation: item.explanation });
    }
    showCutflAnswerResult('reading', item, selected, selectedButton, correct);
    document.getElementById('reading-session-score').innerText = `${readingSessionCorrect} / ${readingSessionAnswered}`;
}

function nextReadingQuestion() {
    const pool = getReadingPool();
    if (!pool.length) return;
    readingIndex = (readingIndex + 1) % pool.length;
    renderReadingQuestion();
}

function newWritingPrompt() {
    const level = document.getElementById('writing-level')?.value || 'short';
    const prompts = cutflWritingPrompts[level];
    let next = Math.floor(Math.random() * prompts.length);
    if (prompts.length > 1 && next === writingPromptIndex) next = (next + 1) % prompts.length;
    writingPromptIndex = next;
    document.getElementById('writing-prompt').innerText = prompts[next].prompt;
    document.getElementById('writing-hint').innerText = prompts[next].hint;
}

function updateWritingCount() {
    const text = document.getElementById('writing-answer')?.value || '';
    const words = typeof countThaiWords === 'function'
        ? countThaiWords(text)
        : (text.trim() ? text.trim().split(/\s+/).length : 0);
    document.getElementById('writing-count').innerText = `${text.length} 字元 · 約 ${words} 泰文詞`;
}

function renderWritingTimer() {
    const minutes = Math.floor(writingTimerSeconds / 60);
    const seconds = writingTimerSeconds % 60;
    document.getElementById('writing-timer').innerText = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function toggleWritingTimer() {
    const button = document.getElementById('writing-timer-btn');
    if (writingTimerHandle) {
        clearInterval(writingTimerHandle);
        writingTimerHandle = null;
        button.innerText = '繼續計時';
        return;
    }
    if (writingTimerSeconds <= 0) writingTimerSeconds = 3600;
    button.innerText = '暫停';
    writingTimerHandle = setInterval(() => {
        writingTimerSeconds -= 1;
        renderWritingTimer();
        if (writingTimerSeconds <= 0) {
            clearInterval(writingTimerHandle);
            writingTimerHandle = null;
            button.innerText = '重新計時';
            alert('60 分鐘寫作時間完結。');
        }
    }, 1000);
}

async function evaluateWriting() {
    const answer = document.getElementById('writing-answer')?.value.trim();
    const promptText = document.getElementById('writing-prompt')?.innerText || '';
    if (!answer || answer.length < 30) {
        alert('請先寫至少 30 個字元的泰文答案。');
        return;
    }
    const hasKey = typeof readDeepSeekKey === 'function' ? !!readDeepSeekKey() : !!localStorage.getItem('deepseek_api_key');
    if (!hasKey) {
        alert('請先在右下角 Thai AI Assistant 輸入 DeepSeek API Key。');
        toggleChat();
        return;
    }

    const card = document.getElementById('writing-feedback-card');
    const feedbackElement = document.getElementById('writing-feedback');
    const scoreElement = document.getElementById('writing-score');
    const submitButton = document.getElementById('writing-submit-btn');
    card.classList.remove('hidden');
    feedbackElement.innerHTML = '<div class="animate-pulse text-rose-600">DeepSeek 正在按 CU-TFL 能力要求評改...</div>';
    scoreElement.innerText = '--/100';
    submitButton.disabled = true;
    submitButton.classList.add('opacity-50');

    const instruction = `你是泰語能力測驗寫作評核員。學生母語是廣東話。
題目：${promptText}
學生答案：
${answer}

請以繁體中文提供嚴謹但具體的回饋。不要聲稱這是官方 CU-TFL 分數。
嚴格使用以下格式：
練習分數：0至100的整數/100
切題與內容：評論立場、理由和例子
組織：評論段落及連接詞
語言：指出文法、拼字和用詞問題
三個優先改正：列出最重要的三項
修訂示例：保留原意，提供一個更自然的泰文版本
下一步：給一項可立即練習的任務`;

    try {
        if (typeof callAiText !== 'function') throw new Error('AI 功能未載入');
        const feedback = (await callAiText(instruction, 0.2)).trim();
        if (!feedback) throw new Error('AI 沒有傳回評語。');
        const scoreMatch = feedback.match(/練習分數[：:]\s*(\d{1,3})\s*\/\s*100/);
        const score = scoreMatch ? Math.min(100, Number(scoreMatch[1])) : null;
        feedbackElement.innerHTML = parseMarkdown(feedback);
        scoreElement.innerText = score === null ? '完成' : `${score}/100`;
        const progress = getCutflProgress();
        progress.writing.attempted += 1;
        progress.writing.lastScore = score;
        saveCutflProgress(progress);
        if (typeof trackDailyActivity === 'function') trackDailyActivity('writing');
    } catch (error) {
        const friendly = typeof aiErrorMessage === 'function' ? aiErrorMessage(error) : error.message;
        feedbackElement.innerText = `評改失敗：${friendly}`;
        feedbackElement.classList.add('text-rose-600');
    } finally {
        submitButton.disabled = false;
        submitButton.classList.remove('opacity-50');
    }
}

document.addEventListener('DOMContentLoaded', () => {
    initializeCutflTargetDate();
    updateCutflDashboard();
    renderListeningQuestion();
    renderReadingQuestion();
    newWritingPrompt();
    renderWritingTimer();
});
