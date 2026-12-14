// =====================
// Learning System: daily missions, plan phases, streak, error log, SRS, AI question generator
// =====================

const LS_DAILY = 'cutfl_daily';
const LS_ERRORS = 'thai_error_log';
const LS_SRS = 'thai_srs';
const LS_AI_BANK = 'cutfl_ai_bank';
const LS_PLAN_START = 'cutfl_plan_start';
const LS_TARGET_DATE = 'cutfl_target_date';

function todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function dateKeyOffset(daysBack) {
    const d = new Date();
    d.setDate(d.getDate() - daysBack);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// ---------- Daily activity ----------
function getDailyStore() {
    try { return JSON.parse(localStorage.getItem(LS_DAILY)) || {}; } catch (e) { return {}; }
}

function blankDay() {
    return {
        listening: { attempted: 0, correct: 0 },
        reading: { attempted: 0, correct: 0 },
        srs: 0,
        speaking: 0,
        writing: 0
    };
}

function getTodayActivity() {
    const store = getDailyStore();
    const k = todayKey();
    if (!store[k]) store[k] = blankDay();
    return store[k];
}

function trackDailyActivity(field, correct) {
    const store = getDailyStore();
    const k = todayKey();
    if (!store[k]) store[k] = blankDay();
    const day = store[k];
    if (field === 'listening' || field === 'reading') {
        day[field].attempted++;
        if (correct) day[field].correct++;
    } else if (field === 'srs' || field === 'speaking' || field === 'writing') {
        day[field]++;
    }
    localStorage.setItem(LS_DAILY, JSON.stringify(store));
    updateLearningWidgets();
}

function getStreak() {
    const store = getDailyStore();
    let streak = 0;
    for (let i = 0; i < 400; i++) {
        const day = store[dateKeyOffset(i)];
        const active = day && (day.listening.attempted > 0 || day.reading.attempted > 0 || day.srs > 0 || day.speaking > 0 || day.writing > 0);
        if (active) streak++;
        else if (i === 0) continue; // today not done yet doesn't break streak
        else break;
    }
    return streak;
}

function getWeekAccuracy() {
    const store = getDailyStore();
    let attempted = 0, correct = 0;
    for (let i = 0; i < 7; i++) {
        const day = store[dateKeyOffset(i)];
        if (day) {
            attempted += day.listening.attempted + day.reading.attempted;
            correct += day.listening.correct + day.reading.correct;
        }
    }
    return attempted ? Math.round((correct / attempted) * 100) : null;
}

// ---------- Plan phases ----------
function getPlanStart() {
    let s = localStorage.getItem(LS_PLAN_START);
    if (!s) {
        s = todayKey();
        localStorage.setItem(LS_PLAN_START, s);
    }
    return s;
}

function getTargetDate() {
    return localStorage.getItem(LS_TARGET_DATE) || document.getElementById('cutfl-target-date')?.value || '2027-06-01';
}

const PLAN_PHASES = [
    {
        name: '第一階段 · 重建基礎',
        desc: '重點：每日輕量輸入＋生字循環，重建語感同詞彙量。聽讀以 Intermediate 題為主。',
        missions: [
            { field: 'listening', label: '聽力練習', target: 3, unit: '題', section: 'listening' },
            { field: 'reading', label: '閱讀練習', target: 3, unit: '題', section: 'reading' },
            { field: 'srs', label: '生字重溫', target: 10, unit: '個', section: 'srs' },
            { field: 'speaking', label: '口說練習', target: 1, unit: '段', section: 'speaking' }
        ]
    },
    {
        name: '第二階段 · 能力爬升',
        desc: '重點：Advanced 題為主力，加入每週寫作。錯題要即日重溫，唔好囤積。',
        missions: [
            { field: 'listening', label: '聽力練習', target: 5, unit: '題', section: 'listening' },
            { field: 'reading', label: '閱讀練習', target: 5, unit: '題', section: 'reading' },
            { field: 'srs', label: '生字重溫', target: 15, unit: '個', section: 'srs' },
            { field: 'speaking', label: '口說練習', target: 1, unit: '段', section: 'speaking' },
            { field: 'writing', label: '寫作練習', target: 1, unit: '篇', section: 'writing' }
        ]
    },
    {
        name: '第三階段 · 考前衝刺',
        desc: '重點：考試模式全開（聽力只播一次），Advanced/Superior 混合計時操卷，錯題本每日清零。',
        missions: [
            { field: 'listening', label: '聽力練習', target: 10, unit: '題', section: 'listening' },
            { field: 'reading', label: '閱讀練習', target: 10, unit: '題', section: 'reading' },
            { field: 'srs', label: '生字重溫', target: 20, unit: '個', section: 'srs' },
            { field: 'speaking', label: '口說練習', target: 1, unit: '段', section: 'speaking' },
            { field: 'writing', label: '寫作練習', target: 1, unit: '篇', section: 'writing' }
        ]
    }
];

function getPlanPhase() {
    const start = new Date(getPlanStart());
    const target = new Date(getTargetDate());
    const now = new Date();
    const weeksSinceStart = Math.max(0, (now - start) / (7 * 86400000));
    const weeksToTarget = (target - now) / (7 * 86400000);
    if (weeksToTarget <= 16) return { index: 2, ...PLAN_PHASES[2], week: Math.floor(weeksSinceStart) + 1, weeksToTarget: Math.max(0, Math.round(weeksToTarget)) };
    if (weeksSinceStart < 8) return { index: 0, ...PLAN_PHASES[0], week: Math.floor(weeksSinceStart) + 1, weeksToTarget: Math.round(weeksToTarget) };
    return { index: 1, ...PLAN_PHASES[1], week: Math.floor(weeksSinceStart) + 1, weeksToTarget: Math.round(weeksToTarget) };
}

// ---------- Error log ----------
function getErrorLog() {
    try { return JSON.parse(localStorage.getItem(LS_ERRORS)) || []; } catch (e) { return []; }
}

function saveErrorLog(log) {
    localStorage.setItem(LS_ERRORS, JSON.stringify(log.slice(0, 200)));
}

function logError(item) {
    const log = getErrorLog();
    log.unshift({
        id: Date.now() + '_' + Math.random().toString(36).slice(2, 7),
        skill: item.skill || 'reading',
        type: item.type || '',
        audio: item.audio || '',
        passage: item.passage || '',
        question: item.question || '',
        options: item.options || [],
        answer: item.answer,
        chosen: item.chosen || '',
        explanation: item.explanation || '',
        date: todayKey(),
        resolved: false
    });
    saveErrorLog(log);
    updateLearningWidgets();
}

let reviewQueue = [];
let reviewIndex = 0;
let reviewAnswered = false;

function startErrorReview() {
    reviewQueue = getErrorLog().filter(e => !e.resolved);
    reviewIndex = 0;
    renderReviewItem();
    updateLearningWidgets();
}

function renderReviewItem() {
    const player = document.getElementById('review-player');
    const empty = document.getElementById('review-empty');
    if (!player || !empty) return;
    if (reviewIndex >= reviewQueue.length) {
        player.classList.add('hidden');
        empty.classList.remove('hidden');
        return;
    }
    player.classList.remove('hidden');
    empty.classList.add('hidden');
    reviewAnswered = false;
    const item = reviewQueue[reviewIndex];
    const skillEl = document.getElementById('review-skill');
    skillEl.textContent = item.skill === 'listening' ? '🎧 聽力錯題' : item.skill === 'speaking' ? '🗣 口說' : item.skill === 'quiz' ? '📝 測驗錯題' : '📖 閱讀錯題';
    document.getElementById('review-progress').textContent = `第 ${reviewIndex + 1} / ${reviewQueue.length} 題 · ${item.date}`;
    const passageWrap = document.getElementById('review-passage-wrap');
    const passageEl = document.getElementById('review-passage');
    const audioWrap = document.getElementById('review-audio-wrap');
    if (item.passage) {
        passageWrap.classList.remove('hidden');
        passageEl.textContent = item.passage;
    } else {
        passageWrap.classList.add('hidden');
    }
    if (item.audio) {
        audioWrap.classList.remove('hidden');
        document.getElementById('review-audio').textContent = item.audio;
    } else {
        audioWrap.classList.add('hidden');
    }
    document.getElementById('review-question').textContent = item.question;
    const chosenEl = document.getElementById('review-chosen');
    chosenEl.textContent = item.chosen || '';
    const opts = document.getElementById('review-options');
    opts.innerHTML = '';
    item.options.forEach((opt, i) => {
        const btn = document.createElement('button');
        btn.className = 'w-full text-left px-4 py-3 rounded-xl border-2 border-slate-200 bg-white hover:border-rose-400 transition text-sm';
        btn.textContent = `${String.fromCharCode(65 + i)}. ${opt}`;
        btn.onclick = () => answerReviewItem(i);
        opts.appendChild(btn);
    });
    const fbReset = document.getElementById('review-feedback');
    fbReset.className = 'hidden mt-5';
    fbReset.innerHTML = '';
    document.getElementById('review-next-btn').classList.add('hidden');
}

function answerReviewItem(idx) {
    if (reviewAnswered) return;
    reviewAnswered = true;
    const item = reviewQueue[reviewIndex];
    const correct = idx === item.answer;
    const opts = document.getElementById('review-options');
    Array.from(opts.children).forEach((btn, i) => {
        btn.disabled = true;
        if (i === item.answer) btn.className = 'w-full text-left px-4 py-3 rounded-xl border-2 border-emerald-500 bg-emerald-50 text-sm font-bold';
        else if (i === idx) btn.className = 'w-full text-left px-4 py-3 rounded-xl border-2 border-rose-400 bg-rose-50 text-sm';
        else btn.className = 'w-full text-left px-4 py-3 rounded-xl border-2 border-slate-200 bg-white text-sm opacity-60';
    });
    const fb = document.getElementById('review-feedback');
    fb.classList.remove('hidden');
    if (correct) {
        fb.innerHTML = `<div class="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 font-bold">✅ 答啱咗！呢題已標記為「已解決」。</div>`;
        const log = getErrorLog();
        const entry = log.find(e => e.id === item.id);
        if (entry) { entry.resolved = true; saveErrorLog(log); }
    } else {
        fb.innerHTML = `<div class="p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800">❌ 仲未啱。正確答案：<b>${String.fromCharCode(65 + item.answer)}. ${item.options[item.answer] || ''}</b>${item.explanation ? `<div class="mt-1 font-normal text-slate-600">💡 ${item.explanation}</div>` : ''}</div>`;
    }
    document.getElementById('review-next-btn').classList.remove('hidden');
    updateLearningWidgets();
}

function nextReviewItem() {
    reviewIndex++;
    renderReviewItem();
}

function removeReviewItem() {
    const item = reviewQueue[reviewIndex];
    if (!item) return;
    const log = getErrorLog().filter(e => e.id !== item.id);
    saveErrorLog(log);
    reviewQueue.splice(reviewIndex, 1);
    renderReviewItem();
    updateLearningWidgets();
}

function playReviewAudio() {
    const item = reviewQueue[reviewIndex];
    if (item && item.audio && typeof playAudio === 'function') playAudio(item.audio);
}

// ---------- SRS vocabulary (with Custom Metadata & Active Recall Modes) ----------
const SRS_INTERVALS = [0, 1, 3, 7, 14, 30]; // days per box
const LS_CUSTOM_VOCAB = 'thai_custom_vocab';
let srsMode = 'thai2zh'; // 'thai2zh' | 'zh2thai' | 'listen2type'

function getCustomVocab() {
    try { return JSON.parse(localStorage.getItem(LS_CUSTOM_VOCAB)) || {}; } catch (e) { return {}; }
}

function saveCustomVocab(mapObj) {
    localStorage.setItem(LS_CUSTOM_VOCAB, JSON.stringify(mapObj));
}

function registerCustomVocab(thai, meta) {
    const key = String(thai || '').trim();
    if (!key || !meta) return;
    const custom = getCustomVocab();
    const prev = custom[key] || {};
    custom[key] = {
        thai: key,
        traditional: meta.meaning || meta.traditional || prev.traditional || '',
        english: meta.english !== undefined ? meta.english : (prev.english || ''),
        pronunciation: meta.pron || meta.pronunciation || prev.pronunciation || '',
        category: meta.category || prev.category || '自訂收藏'
    };
    saveCustomVocab(custom);
}

function lookupWordInfo(word) {
    const key = String(word || '').trim();
    if (!key) return null;
    const srs = getSrs();
    const srsEntry = srs[key];
    const custom = getCustomVocab()[key];
    const base = getVocabMap().get(key);
    let curated = null;
    if (typeof CURATED_VOCAB_PACKS !== 'undefined') {
        for (const pack of Object.values(CURATED_VOCAB_PACKS)) {
            const hit = (pack.words || []).find(w => w.thai === key);
            if (hit) {
                curated = { thai: hit.thai, traditional: hit.meaning, pronunciation: hit.pron, category: pack.name };
                break;
            }
        }
    }
    const traditional = (srsEntry && srsEntry.meaning) || (custom && custom.traditional) || (curated && curated.traditional) || (base && base.traditional) || '';
    const english = (srsEntry && srsEntry.english) || (custom && custom.english) || (base && base.english) || '';
    const pronunciation = (srsEntry && srsEntry.pron) || (custom && custom.pronunciation) || (curated && curated.pronunciation) || (base && base.pronunciation) || '';
    const category = (srsEntry && srsEntry.category) || (custom && custom.category) || (curated && curated.category) || (base && base.category) || '';
    const remark = (base && base.remark) || (custom && custom.remark) || '';
    if (!traditional && !english && !pronunciation && !remark && !base && !custom && !curated) return null;
    return { thai: key, traditional, english, pronunciation, category, remark };
}

function addCategoryToSrs(catName, btn) {
    if (typeof vocabularyDataList === 'undefined') return;
    const list = vocabularyDataList.filter(w => w.category === catName && w.thai);
    let added = 0;
    list.forEach(w => {
        const before = !!getSrs()[w.thai];
        srsAddWord(w.thai, { meaning: w.traditional || '', english: w.english || '', pron: w.pronunciation || '', category: w.category || catName });
        if (!before) added++;
    });
    srsQueue = [];
    renderSrsSession();
    updateLearningWidgets();
    if (btn) {
        const old = btn.innerHTML;
        btn.innerHTML = `<div class="font-bold text-sm text-emerald-700">${added > 0 ? `✓ 已加入 ${added} 個新字` : '✓ 全部已在 SRS'}</div>`;
        setTimeout(() => { btn.innerHTML = old; }, 2200);
    }
}

function getSrs() {
    try { return JSON.parse(localStorage.getItem(LS_SRS)) || {}; } catch (e) { return {}; }
}

function saveSrs(srs) {
    localStorage.setItem(LS_SRS, JSON.stringify(srs));
}

function srsDueDate(box) {
    const d = new Date();
    d.setDate(d.getDate() + SRS_INTERVALS[Math.min(box, SRS_INTERVALS.length - 1)]);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function srsAddWord(thai, meta) {
    const key = String(thai || '').trim();
    if (!key) return;
    if (meta && (meta.meaning || meta.traditional || meta.english || meta.pron || meta.pronunciation)) {
        registerCustomVocab(key, meta);
    }
    const srs = getSrs();
    if (srs[key]) {
        // Backfill missing metadata if word already exists
        if (meta) {
            if (!srs[key].meaning && (meta.meaning || meta.traditional)) srs[key].meaning = meta.meaning || meta.traditional;
            if (!srs[key].english && meta.english) srs[key].english = meta.english;
            if (!srs[key].pron && (meta.pron || meta.pronunciation)) srs[key].pron = meta.pron || meta.pronunciation;
            if (!srs[key].category && meta.category) srs[key].category = meta.category;
            saveSrs(srs);
        }
        return;
    }
    srs[key] = {
        box: 0,
        due: todayKey(),
        meaning: (meta && (meta.meaning || meta.traditional)) || '',
        english: (meta && meta.english) || '',
        pron: (meta && (meta.pron || meta.pronunciation)) || '',
        category: (meta && meta.category) || ''
    };
    saveSrs(srs);
    updateLearningWidgets();
}

function addNewSrsWords(n) {
    if (typeof vocabularyDataList === 'undefined') return;
    const srs = getSrs();
    let added = 0;
    // Prefer words with pronunciation or shuffle slightly from diverse slices instead of only calendar months
    const candidates = vocabularyDataList.filter(w => w.thai && !srs[w.thai]);
    for (let i = 0; i < candidates.length && added < n; i++) {
        const idx = Math.floor(Math.random() * candidates.length);
        const w = candidates.splice(idx, 1)[0];
        srs[w.thai] = {
            box: 0,
            due: todayKey(),
            meaning: w.traditional || '',
            english: w.english || '',
            pron: w.pronunciation || '',
            category: w.category || '生字庫'
        };
        added++;
    }
    saveSrs(srs);
    srsQueue = [];
    renderSrsSession();
    updateLearningWidgets();
}

function addCuratedPackToSrs(packKey, btn) {
    if (typeof CURATED_VOCAB_PACKS === 'undefined' || !CURATED_VOCAB_PACKS[packKey]) return;
    const pack = CURATED_VOCAB_PACKS[packKey];
    let added = 0;
    pack.words.forEach(w => {
        const before = !!getSrs()[w.thai];
        srsAddWord(w.thai, { meaning: w.meaning, pron: w.pron, category: pack.name });
        if (!before) added++;
    });
    srsQueue = [];
    renderSrsSession();
    updateLearningWidgets();
    if (btn) {
        const old = btn.textContent;
        btn.textContent = added > 0 ? `✓ 已加入 ${added} 詞` : '✓ 全部已在 SRS';
        setTimeout(() => { btn.textContent = old; }, 2200);
    }
}

function searchVocabForSrs() {
    const input = document.getElementById('srs-vocab-search');
    const resultsEl = document.getElementById('srs-vocab-results');
    if (!input || !resultsEl) return;
    const q = input.value.trim().toLowerCase();
    if (!q) {
        resultsEl.innerHTML = '';
        resultsEl.classList.add('hidden');
        return;
    }
    const srs = getSrs();
    const matches = [];
    if (typeof vocabularyDataList !== 'undefined') {
        for (const w of vocabularyDataList) {
            if (matches.length >= 12) break;
            if ((w.thai && w.thai.toLowerCase().includes(q)) ||
                (w.traditional && w.traditional.toLowerCase().includes(q)) ||
                (w.english && w.english.toLowerCase().includes(q)) ||
                (w.pronunciation && w.pronunciation.toLowerCase().includes(q)) ||
                (w.remark && w.remark.toLowerCase().includes(q))) {
                matches.push(w);
            }
        }
    }
    resultsEl.classList.remove('hidden');
    if (!matches.length) {
        resultsEl.innerHTML = `<div class="text-xs text-slate-400 p-3">搵唔到「${q.replace(/</g, '&lt;')}」，可以去「句子拆解」問 AI 再收藏。</div>`;
        return;
    }
    resultsEl.innerHTML = '';
    matches.forEach(w => {
        const exists = !!srs[w.thai];
        const row = document.createElement('div');
        row.className = 'flex items-center justify-between gap-2 p-2.5 bg-slate-50 border rounded-xl text-sm';
        row.innerHTML = `
            <div class="min-w-0 flex-1">
                <span class="thai-font font-bold text-slate-800">${String(w.thai).replace(/</g, '&lt;')}</span>
                ${w.pronunciation ? `<span class="text-xs text-slate-400 ml-1">${String(w.pronunciation).replace(/</g, '&lt;')}</span>` : ''}
                <div class="text-xs text-slate-600 truncate">${String(w.traditional || '').replace(/</g, '&lt;')}${w.english ? `<span class="text-slate-400 ml-1">· ${String(w.english).replace(/</g, '&lt;')}</span>` : ''}</div>
                ${w.remark ? `<div class="text-[11px] text-amber-700 truncate mt-0.5">📝 ${String(w.remark).replace(/</g, '&lt;')}</div>` : ''}
            </div>
            <div class="flex items-center gap-1 shrink-0">
                <button type="button" class="px-2 py-1 rounded-lg bg-white border text-xs">🔊</button>
                <button type="button" class="px-2.5 py-1 rounded-lg text-xs font-bold ${exists ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-500 text-white hover:bg-amber-600'}">${exists ? '已在SRS' : '＋加入'}</button>
            </div>`;
        const btns = row.querySelectorAll('button');
        btns[0].onclick = () => playAudio(w.thai);
        btns[1].onclick = () => {
            srsAddWord(w.thai, { meaning: w.traditional, english: w.english || '', pron: w.pronunciation, category: w.category || '生字庫' });
            btns[1].textContent = '✓ 已加入';
            btns[1].className = 'px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-100 text-emerald-700';
            srsQueue = [];
            renderSrsSession();
        };
        resultsEl.appendChild(row);
    });
}

function getSrsStats() {
    const srs = getSrs();
    const today = todayKey();
    let due = 0, learning = 0, mastered = 0;
    Object.values(srs).forEach(e => {
        if (e.due <= today) due++;
        if (e.box <= 2) learning++;
        if (e.box >= 4) mastered++;
    });
    return { due, learning, mastered, total: Object.keys(srs).length };
}

let vocabMap = null;
function resetVocabMapCache() {
    vocabMap = null;
}
function getVocabMap() {
    if (vocabMap) return vocabMap;
    vocabMap = new Map();
    if (typeof vocabularyDataList !== 'undefined') {
        vocabularyDataList.forEach(w => { if (w.thai && !vocabMap.has(w.thai)) vocabMap.set(w.thai, w); });
    }
    return vocabMap;
}

let srsQueue = [];
let srsIndex = 0;
let srsFlipped = false;

function setSrsMode(mode) {
    srsMode = mode;
    document.querySelectorAll('.srs-mode-btn').forEach(btn => {
        const active = btn.dataset.srsmode === mode;
        btn.className = active
            ? 'srs-mode-btn px-3 py-1.5 rounded-full text-xs font-bold bg-amber-500 text-white'
            : 'srs-mode-btn px-3 py-1.5 rounded-full text-xs font-bold bg-white border text-slate-600 hover:bg-amber-50';
    });
    renderSrsCard();
}

function renderSrsSession() {
    const stats = getSrsStats();
    const dueEl = document.getElementById('srs-due-count');
    if (!dueEl) return;
    dueEl.textContent = stats.due;
    document.getElementById('srs-learning-count').textContent = stats.learning;
    document.getElementById('srs-mastered-count').textContent = stats.mastered;
    if (srsQueue.length === 0 || srsIndex >= srsQueue.length) {
        const srs = getSrs();
        const today = todayKey();
        srsQueue = Object.keys(srs).filter(w => srs[w].due <= today).sort((a, b) => srs[a].due.localeCompare(srs[b].due));
        srsIndex = 0;
    }
    renderSrsCard();
}

function renderSrsCard() {
    const card = document.getElementById('srs-card-front');
    const back = document.getElementById('srs-card-back');
    const gradeBtns = document.getElementById('srs-grade-btns');
    const empty = document.getElementById('srs-empty-state');
    const sessionArea = document.getElementById('srs-session-area');
    const typeWrap = document.getElementById('srs-type-wrap');
    const typeInput = document.getElementById('srs-type-input');
    const typeResult = document.getElementById('srs-type-result');
    const flipHint = document.getElementById('srs-flip-hint');
    if (!card) return;
    if (srsIndex >= srsQueue.length) {
        if (sessionArea) sessionArea.classList.add('hidden');
        empty.classList.remove('hidden');
        document.getElementById('srs-progress-text').textContent = `完成 ${srsIndex} / ${srsQueue.length}`;
        document.getElementById('srs-progress-bar').style.width = srsQueue.length ? '100%' : '0%';
        return;
    }
    if (sessionArea) sessionArea.classList.remove('hidden');
    empty.classList.add('hidden');
    card.classList.remove('hidden');
    back.classList.add('hidden');
    gradeBtns.classList.add('hidden');
    if (typeResult) { typeResult.classList.add('hidden'); typeResult.innerHTML = ''; }
    if (typeInput) typeInput.value = '';
    srsFlipped = false;

    const word = srsQueue[srsIndex];
    const info = lookupWordInfo(word);
    const meaning = info && info.traditional ? info.traditional : '（未有釋義：可點翻面或問 AI）';
    const english = info && info.english ? info.english : '';
    const englishSubHtml = english
        ? `<div class="text-sm font-semibold text-slate-500 mt-1">${String(english).replace(/</g, '&lt;')}</div>`
        : '';
    const pron = info && info.pronunciation ? info.pronunciation : '';
    const cat = info && info.category ? info.category : '生字庫';
    const remarkEl = document.getElementById('srs-card-remark');
    if (remarkEl) {
        if (info && info.remark) {
            remarkEl.textContent = `📝 筆記：${info.remark}`;
            remarkEl.classList.remove('hidden');
        } else {
            remarkEl.textContent = '';
            remarkEl.classList.add('hidden');
        }
    }

    document.getElementById('srs-card-cat').textContent = cat;
    document.getElementById('srs-progress-text').textContent = `第 ${srsIndex + 1} / ${srsQueue.length} 個`;
    document.getElementById('srs-progress-bar').style.width = srsQueue.length ? `${(srsIndex / srsQueue.length) * 100}%` : '0%';

    if (srsMode === 'zh2thai') {
        card.className = 'text-3xl sm:text-4xl font-extrabold text-slate-800 cursor-pointer select-none py-4';
        card.textContent = meaning;
        document.getElementById('srs-card-meaning').innerHTML = `<span class="thai-font text-4xl font-black text-amber-700">${word.replace(/</g, '&lt;')}</span>${englishSubHtml}`;
        document.getElementById('srs-card-pron').textContent = pron;
        if (typeWrap) typeWrap.classList.remove('hidden');
        if (flipHint) flipHint.textContent = '先試講或打泰文，再撳「核對 / 翻面」';
    } else if (srsMode === 'listen2type') {
        card.className = 'text-xl font-bold text-cyan-800 cursor-pointer select-none py-4';
        card.innerHTML = `<button type="button" onclick="playSrsWord(event)" class="px-6 py-3 bg-cyan-700 text-white rounded-full text-lg font-bold shadow hover:bg-cyan-800 transition">🔊 聽讀音並拼寫泰文</button>`;
        document.getElementById('srs-card-meaning').innerHTML = `<span class="thai-font text-4xl font-black text-slate-900">${word.replace(/</g, '&lt;')}</span><div class="text-lg font-bold text-slate-600 mt-1">${meaning.replace(/</g, '&lt;')}</div>${englishSubHtml}`;
        document.getElementById('srs-card-pron').textContent = pron;
        if (typeWrap) typeWrap.classList.remove('hidden');
        if (flipHint) flipHint.textContent = '聽清楚聲調同拼字，打完撳「核對」';
        setTimeout(() => { if (typeof playAudio === 'function') playAudio(word); }, 150);
    } else {
        card.className = 'thai-font text-5xl sm:text-6xl font-extrabold text-slate-800 cursor-pointer select-none';
        card.textContent = word;
        document.getElementById('srs-card-meaning').innerHTML = `${meaning.replace(/</g, '&lt;')}${englishSubHtml}`;
        document.getElementById('srs-card-pron').textContent = pron;
        if (typeWrap) typeWrap.classList.add('hidden');
        if (flipHint) flipHint.textContent = '點擊泰文翻面查看意思與讀音';
    }
}

function checkSrsTypedAnswer() {
    if (srsIndex >= srsQueue.length) return;
    const target = srsQueue[srsIndex].trim();
    const typed = (document.getElementById('srs-type-input')?.value || '').trim();
    const resultEl = document.getElementById('srs-type-result');
    if (resultEl && typed) {
        const clean = s => s.replace(/\s+/g, '');
        const exact = clean(typed) === clean(target);
        resultEl.classList.remove('hidden');
        if (exact) {
            resultEl.className = 'mt-3 p-3 rounded-xl text-sm bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold';
            resultEl.textContent = '✅ 完全正確！拼字同聲調符號一字不差！';
        } else {
            resultEl.className = 'mt-3 p-3 rounded-xl text-sm bg-amber-50 border border-amber-200 text-amber-900';
            resultEl.innerHTML = `<div>你打咗：<span class="thai-font font-bold">${typed.replace(/</g, '&lt;')}</span></div><div class="mt-1">標準拼法：<span class="thai-font font-bold text-emerald-700">${target.replace(/</g, '&lt;')}</span></div>`;
        }
    }
    flipSrsCard();
}

function flipSrsCard() {
    if (srsIndex >= srsQueue.length) return;
    srsFlipped = true;
    document.getElementById('srs-card-back').classList.remove('hidden');
    document.getElementById('srs-grade-btns').classList.remove('hidden');
    if (srsMode !== 'listen2type' && typeof playAudio === 'function') {
        playAudio(srsQueue[srsIndex]);
    }
}

function gradeSrsCard(known) {
    if (!srsFlipped || srsIndex >= srsQueue.length) return;
    const word = srsQueue[srsIndex];
    const srs = getSrs();
    const entry = srs[word];
    if (entry) {
        entry.box = known ? Math.min(entry.box + 1, SRS_INTERVALS.length - 1) : 0;
        entry.due = known ? srsDueDate(entry.box) : dateKeyOffset(-1); // unknown: due tomorrow
        saveSrs(srs);
    }
    trackDailyActivity('srs');
    srsIndex++;
    renderSrsCard();
    const stats = getSrsStats();
    document.getElementById('srs-due-count').textContent = stats.due;
    document.getElementById('srs-learning-count').textContent = stats.learning;
    document.getElementById('srs-mastered-count').textContent = stats.mastered;
}

function playSrsWord(event) {
    if (event) event.stopPropagation();
    const word = srsQueue[srsIndex];
    if (word && typeof playAudio === 'function') playAudio(word);
}

// ---------- Unified AI caller: DeepSeek ----------
function normalizeDeepSeekKey(value) {
    return String(value || '').trim().replace(/^Bearer\s+/i, '').replace(/^["']|["']$/g, '').trim();
}

function readDeepSeekKey() {
    let key = normalizeDeepSeekKey(localStorage.getItem('deepseek_api_key'));
    if (!key) {
        const legacy = normalizeDeepSeekKey(localStorage.getItem('gemini_api_key'));
        if (legacy.startsWith('sk-')) key = legacy;
    }
    const typed = normalizeDeepSeekKey(document.getElementById('deepseek-key-input-main')?.value);
    if (!key && typed.startsWith('sk-')) key = typed;
    if (key) {
        localStorage.setItem('deepseek_api_key', key);
        localStorage.removeItem('gemini_api_key');
        localStorage.removeItem('gemini_region_blocked');
    }
    return key;
}

async function callAiText(prompt, temperature = 0.7) {
    const dKey = readDeepSeekKey();
    if (!dKey) throw new Error('NO_API_KEY');
    const res = await fetch('https://api.deepseek.com/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${dKey}` },
        body: JSON.stringify({
            model: 'deepseek-flash',
            messages: [{ role: 'user', content: prompt }],
            temperature,
            thinking: { type: 'disabled' }
        })
    });
    if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        const message = errData.error?.message || 'unknown error';
        if (res.status === 401 || /api key|authentication/i.test(message)) {
            throw new Error('BAD_API_KEY');
        }
        throw new Error(`DeepSeek ${res.status}: ${message}`);
    }
    const data = await res.json();
    const message = data.choices?.[0]?.message || {};
    const text = message.content || message.reasoning_content || '';
    if (!text.trim()) throw new Error('DeepSeek 冇回應內容');
    window._lastAiProvider = 'DeepSeek';
    return text;
}

function aiNoKeyMessage() {
    return '⚠️ 未搵到 API key。請撳右下角「AI 助理」貼上 DeepSeek key（platform.deepseek.com，香港直接用得）。';
}

function aiErrorMessage(e) {
    const msg = String(e && e.message || e);
    if (msg.includes('NO_API_KEY')) return aiNoKeyMessage();
    if (msg.includes('BAD_API_KEY')) return '⚠️ 呢條 DeepSeek API key 用唔到。請再貼一次 sk- 開頭嘅 key。';
    return msg;
}

// ---------- AI question generation ----------
function getAiBank() {
    try { return JSON.parse(localStorage.getItem(LS_AI_BANK)) || { listening: [], reading: [] }; }
    catch (e) { return { listening: [], reading: [] }; }
}

function saveAiBank(bank) {
    bank.listening = (bank.listening || []).slice(0, 100);
    bank.reading = (bank.reading || []).slice(0, 100);
    localStorage.setItem(LS_AI_BANK, JSON.stringify(bank));
}

const AI_LEVEL_DESC = {
    intermediate: 'Intermediate (B1): everyday topics, short clear speech/texts, concrete vocabulary',
    advanced: 'Advanced (B2-C1): abstract or work/social topics, longer connected discourse, inference questions, some formal vocabulary',
    superior: 'Superior (C1+): academic/editorial style, nuanced argumentation, implied meaning, sophisticated connectors'
};

async function generateAiQuestions(skill) {
    const statusEl = document.getElementById(`ai-${skill}-status`);
    const levelEl = document.getElementById(`ai-${skill}-level`);
    const typeEl = document.getElementById(`ai-${skill}-type`);
    if (!readDeepSeekKey()) {
        if (statusEl) statusEl.textContent = aiNoKeyMessage();
        return;
    }
    const level = levelEl ? levelEl.value : 'advanced';
    const genre = typeEl ? typeEl.value : '';
    if (statusEl) statusEl.textContent = '⏳ AI 生成中，請稍候…';

    const isListening = skill === 'listening';
    const prompt = isListening
        ? `Create 3 CU-TFL Thai listening comprehension practice questions at ${AI_LEVEL_DESC[level]}. Genre: ${genre}.
Output ONLY a JSON array (no markdown fences, no extra text). Each item must have exactly:
{"type": "${genre}", "audio": "<Thai transcript, 3-6 natural spoken sentences>", "question": "<Thai question>", "options": ["<Thai>","<Thai>","<Thai>","<Thai>"], "answer": <0-3 index of correct option>, "explanation": "<short explanation in Traditional Chinese / Cantonese style>"}
Make distractors plausible. Vary the correct answer position across the 3 items.`
        : `Create 3 CU-TFL Thai reading comprehension practice questions at ${AI_LEVEL_DESC[level]}. Genre: ${genre}.
Output ONLY a JSON array (no markdown fences, no extra text). Each item must have exactly:
{"type": "${genre}", "passage": "<Thai passage, 3-6 sentences>", "question": "<Thai question>", "options": ["<Thai>","<Thai>","<Thai>","<Thai>"], "answer": <0-3 index of correct option>, "explanation": "<short explanation in Traditional Chinese / Cantonese style>"}
Include at least one inference or tone question. Make distractors plausible. Vary the correct answer position.`;

    try {
        let text = await callAiText(prompt, 0.75);
        text = text.replace(/```json|```/g, '').trim();
        const start = text.indexOf('[');
        const end = text.lastIndexOf(']');
        if (start === -1 || end === -1) throw new Error('bad format');
        const items = JSON.parse(text.slice(start, end + 1));
        const valid = items.filter(it =>
            it && typeof it.question === 'string' && it.question.trim() &&
            Array.isArray(it.options) && it.options.length === 4 && it.options.every(o => typeof o === 'string' && o.trim()) &&
            Number.isInteger(it.answer) && it.answer >= 0 && it.answer <= 3 &&
            (isListening ? typeof it.audio === 'string' && it.audio.trim() : typeof it.passage === 'string' && it.passage.trim())
        ).map(it => ({
            type: `🤖 ${it.type || genre}`,
            level,
            audio: it.audio || '',
            passage: it.passage || '',
            question: it.question,
            options: it.options,
            answer: it.answer,
            explanation: it.explanation || ''
        }));
        if (!valid.length) throw new Error('no valid items');
        const bank = getAiBank();
        bank[skill] = (bank[skill] || []).concat(valid);
        saveAiBank(bank);
        if (statusEl) statusEl.textContent = `✅ 已加入 ${valid.length} 題（AI 題庫共 ${bank[skill].length} 題 · 用緊 ${window._lastAiProvider || 'AI'}）`;
        if (isListening && typeof resetListeningExercise === 'function') resetListeningExercise();
        if (!isListening && typeof resetReadingExercise === 'function') resetReadingExercise();
    } catch (e) {
        console.error('AI generation failed:', e);
        if (statusEl) statusEl.textContent = `❌ 生成失敗：${aiErrorMessage(e)}`;
    }
}

// ---------- Dashboard widgets ----------
function updateLearningWidgets() {
    const phaseEl = document.getElementById('phase-name');
    if (!phaseEl) return;
    const phase = getPlanPhase();
    phaseEl.textContent = phase.name;
    document.getElementById('phase-desc').textContent = phase.desc;
    document.getElementById('phase-week').textContent = `第 ${phase.week} 週 · 距離目標約 ${phase.weeksToTarget} 週`;
    for (let i = 1; i <= 3; i++) {
        const pip = document.getElementById(`phase-pip-${i}`);
        if (pip) {
            pip.style.width = i <= phase.index + 1 ? '100%' : '0%';
        }
    }
    const today = getTodayActivity();
    const list = document.getElementById('mission-list');
    if (list) {
        list.innerHTML = '';
        let doneCount = 0;
        phase.missions.forEach(m => {
            const val = (m.field === 'listening' || m.field === 'reading') ? today[m.field].attempted : today[m.field];
            const done = val >= m.target;
            if (done) doneCount++;
            const row = document.createElement('button');
            row.className = `w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-left text-sm transition ${done ? 'bg-emerald-50 border border-emerald-200' : 'bg-white/60 border border-slate-200 hover:border-cyan-400'}`;
            row.onclick = () => showSection(m.section);
            row.innerHTML = `<span class="text-lg">${done ? '✅' : '⬜'}</span><span class="flex-1 font-bold text-slate-700">${m.label}</span><span class="text-xs ${done ? 'text-emerald-600 font-bold' : 'text-slate-500'}">${val}/${m.target} ${m.unit}</span>`;
            list.appendChild(row);
        });
        const badge = document.getElementById('mission-done-badge');
        if (badge) {
            badge.textContent = `${doneCount}/${phase.missions.length}`;
            badge.className = doneCount === phase.missions.length
                ? 'text-xs font-black px-3 py-1 rounded-full bg-emerald-500 text-white'
                : 'text-xs font-black px-3 py-1 rounded-full bg-slate-900 text-white';
        }
    }
    const streakEl = document.getElementById('stat-streak');
    if (streakEl) streakEl.textContent = `${getStreak()} 日`;
    const dueEl = document.getElementById('stat-srs-due');
    if (dueEl) dueEl.textContent = getSrsStats().due;
    const errEl = document.getElementById('stat-errors');
    if (errEl) errEl.textContent = getErrorLog().filter(e => !e.resolved).length;
    const accEl = document.getElementById('stat-week-accuracy');
    if (accEl) {
        const acc = getWeekAccuracy();
        accEl.textContent = acc === null ? '–' : `${acc}%`;
    }
    const ru = document.getElementById('review-unresolved');
    if (ru) {
        const log = getErrorLog();
        ru.textContent = log.filter(e => !e.resolved).length;
        document.getElementById('review-total').textContent = log.length;
    }
    if (typeof renderDashboardAnalytics === 'function') renderDashboardAnalytics();
    if (typeof updateDailyRoutineUI === 'function') updateDailyRoutineUI();
}

document.addEventListener('DOMContentLoaded', updateLearningWidgets);
