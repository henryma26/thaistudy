// =====================
// Thai Study Pro Enhancements Engine
// 1. Smart Thai Reader & Click-to-Lookup Popover
// 2. Listening Dictation & Cloze Trainer
// 3. Speaking Interactive Roleplay + Shadowing Diff
// 4. Writing 3-Level Micro-Writing (Builder / Translation / Skeleton)
// 5. News 4-Skill Extensions (Listen / Retell / Vocab Commentary)
// 6. 15-Min Daily Routine + 4-Skill SVG Radar Chart + 30-Day Heatmap
// =====================

function escHtml(v) {
    return String(v || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function hasDeepSeekKey() {
    if (typeof readDeepSeekKey === 'function') return !!readDeepSeekKey();
    return !!localStorage.getItem('deepseek_api_key');
}

function sendTextToExplain(text) {
    if (!text) return;
    if (typeof showSection === 'function') showSection('explain');
    const input = document.getElementById('explain-input');
    if (input) {
        input.value = text;
        if (typeof sendExplainMessage === 'function') sendExplainMessage();
    }
}

// =========================================================================
// 1. SMART THAI READER & FLOATING WORD POPOVER
// =========================================================================

let currentPopoverWord = '';

function renderClickableThai(container, text) {
    if (!container) return;
    container.innerHTML = '';
    const tokens = typeof segmentThaiText === 'function'
        ? segmentThaiText(text)
        : [{ segment: String(text || ''), isWordLike: false }];

    const frag = document.createDocumentFragment();
    tokens.forEach(tok => {
        const isThaiWord = tok.isWordLike && /[\u0E00-\u0E7F]/.test(tok.segment);
        if (!isThaiWord) {
            frag.appendChild(document.createTextNode(tok.segment));
            return;
        }
        const span = document.createElement('span');
        span.className = 'thai-token';
        span.textContent = tok.segment;
        span.title = '點擊查字／聽讀音';
        span.addEventListener('click', (e) => {
            e.stopPropagation();
            openWordPopover(tok.segment, span, text);
        });
        frag.appendChild(span);
    });
    container.appendChild(frag);
}

function openWordPopover(word, anchorEl, contextSentence, overrideMeaning) {
    const pop = document.getElementById('thai-word-popover');
    if (!pop) return;
    currentPopoverWord = word;
    window._popoverContext = contextSentence || '';
    window._lastPopoverAiMeaning = overrideMeaning || '';
    window._lastPopoverAiEnglish = '';
    window._lastPopoverAiPron = '';

    const info = typeof lookupWordInfo === 'function' ? lookupWordInfo(word) : null;
    const inSrs = typeof getSrs === 'function' ? !!getSrs()[word] : false;
    const inBank = typeof hasVocabInBank === 'function' ? Boolean(hasVocabInBank(word)) : false;
    window._lastPopoverAiNote = '';

    document.getElementById('pop-word-th').textContent = word;
    document.getElementById('pop-word-pron').textContent = (info && info.pronunciation) ? info.pronunciation : '';
    const meaningEl = document.getElementById('pop-word-meaning');
    const aiBtn = document.getElementById('pop-word-ai-btn');
    const srsBtn = document.getElementById('pop-word-srs-btn');
    const bankBtn = document.getElementById('pop-word-bank-btn');

    const bestMeaning = overrideMeaning || (info && info.traditional) || '';
    const englishMeaning = (info && info.english) ? info.english : '';
    if (bestMeaning) {
        const displayZh = overrideMeaning && info && info.traditional && info.traditional !== overrideMeaning
            ? `${overrideMeaning}（詞庫：${info.traditional}）`
            : bestMeaning;
        meaningEl.innerHTML = `${escHtml(displayZh)}${englishMeaning ? `<div class="text-xs font-medium text-slate-500 mt-0.5">${escHtml(englishMeaning)}</div>` : ''}`;
        meaningEl.className = 'text-sm font-bold text-slate-700 mt-1';
        if (aiBtn) aiBtn.textContent = '🤖 AI 例句與用法';
    } else {
        meaningEl.textContent = '本地字庫暫未收錄此詞，可撳下面叫 AI 即時解詞並收藏。';
        meaningEl.className = 'text-xs text-slate-500 mt-1';
        if (aiBtn) aiBtn.textContent = '🤖 AI 即時查意思';
    }

    if (srsBtn) {
        srsBtn.textContent = inSrs ? '✓ 已喺 SRS' : '＋ 加入 SRS';
        srsBtn.disabled = inSrs;
        srsBtn.className = inSrs
            ? 'px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-100 text-emerald-700'
            : 'px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-500 text-white hover:bg-amber-600 transition';
    }

    if (bankBtn) {
        bankBtn.textContent = inBank ? '✓ 生字庫已有' : '＋ 加入生字庫';
        bankBtn.disabled = inBank;
        bankBtn.className = inBank
            ? 'px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-200 text-slate-500'
            : 'px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 transition';
    }

    const aiExtra = document.getElementById('pop-word-ai-extra');
    if (aiExtra) {
        if (info && info.remark) {
            aiExtra.classList.remove('hidden');
            aiExtra.innerHTML = `<div class="text-xs text-amber-900 leading-relaxed">📝 <b>你嘅生字筆記：</b>${escHtml(info.remark)}</div>`;
        } else {
            aiExtra.classList.add('hidden');
            aiExtra.innerHTML = '';
        }
    }

    pop.classList.remove('hidden');
    // Position near anchorEl within viewport
    const rect = anchorEl.getBoundingClientRect();
    const popW = Math.min(340, window.innerWidth - 24);
    pop.style.width = `${popW}px`;
    const left = Math.max(12, Math.min(rect.left, window.innerWidth - popW - 12));
    const spaceBelow = window.innerHeight - rect.bottom;
    const top = spaceBelow > 220 ? rect.bottom + 8 : Math.max(12, rect.top - 200);
    pop.style.left = `${left}px`;
    pop.style.top = `${top}px`;

    if (typeof playAudio === 'function') playAudio(word);
}

function closeWordPopover() {
    document.getElementById('thai-word-popover')?.classList.add('hidden');
}

function playPopoverWord() {
    if (currentPopoverWord && typeof playAudio === 'function') playAudio(currentPopoverWord);
}

function addPopoverWordToSrs() {
    if (!currentPopoverWord || typeof srsAddWord !== 'function') return;
    const info = typeof lookupWordInfo === 'function' ? lookupWordInfo(currentPopoverWord) : null;
    const meaningText = window._lastPopoverAiMeaning || (info && info.traditional) || '';
    const englishText = window._lastPopoverAiEnglish || (info && info.english) || '';
    const pronText = window._lastPopoverAiPron || (info && info.pronunciation) || '';
    srsAddWord(currentPopoverWord, {
        meaning: meaningText,
        english: englishText,
        pron: pronText,
        category: '📖 閱讀點查'
    });
    const srsBtn = document.getElementById('pop-word-srs-btn');
    if (srsBtn) {
        srsBtn.textContent = '✓ 已入 SRS';
        srsBtn.disabled = true;
        srsBtn.className = 'px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-100 text-emerald-700';
    }
}

function addPopoverWordToVocabBank() {
    if (!currentPopoverWord || typeof addWordToVocabBank !== 'function') return;
    const info = typeof lookupWordInfo === 'function' ? lookupWordInfo(currentPopoverWord) : null;
    const meaningText = window._lastPopoverAiMeaning || (info && info.traditional) || '';
    const englishText = window._lastPopoverAiEnglish || (info && info.english) || '';
    const pronText = window._lastPopoverAiPron || (info && info.pronunciation) || '';
    const remarkText = window._lastPopoverAiNote || (info && info.remark) || '';
    const inNews = !document.getElementById('news')?.classList.contains('hidden');
    const res = addWordToVocabBank({
        thai: currentPopoverWord,
        traditional: meaningText,
        english: englishText,
        pronunciation: pronText,
        remark: remarkText,
        category: inNews ? '📰 新聞新字' : '✨ 自訂新字'
    });
    const bankBtn = document.getElementById('pop-word-bank-btn');
    if (bankBtn && (res.status === 'added' || res.status === 'exists')) {
        bankBtn.textContent = res.status === 'added' ? '✓ 已入生字庫' : '✓ 生字庫已有';
        bankBtn.disabled = true;
        bankBtn.className = res.status === 'added'
            ? 'px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-100 text-emerald-700'
            : 'px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-200 text-slate-500';
    }
}

async function askAiForPopoverWord() {
    const word = currentPopoverWord;
    const extraEl = document.getElementById('pop-word-ai-extra');
    if (!word || !extraEl) return;
    if (!hasDeepSeekKey()) {
        extraEl.classList.remove('hidden');
        extraEl.innerHTML = `<span class="text-amber-700">⚠️ 請先喺右下角 AI 助理貼上 DeepSeek API Key。</span>`;
        return;
    }
    extraEl.classList.remove('hidden');
    extraEl.innerHTML = `<span class="animate-pulse text-blue-600">⏳ AI 查詞中…</span>`;

    const ctx = (window._popoverContext || '').slice(0, 220);
    const prompt = `請解釋泰文詞語「${word}」${ctx ? `（出現於句子：${ctx}）` : ''}。
輸出純 JSON（不要 markdown）：
{"pron":"羅馬拼音","meaning":"簡明繁體中文/廣東話意思（15字內）","english":"concise English meaning (1-6 words)","note":"語境用法或例句（繁體中文＋泰文，40字內）"}`;
    try {
        let txt = await callAiText(prompt, 0.3);
        txt = txt.replace(/```json|```/g, '').trim();
        const s = txt.indexOf('{');
        const e = txt.lastIndexOf('}');
        const obj = JSON.parse(txt.slice(s, e + 1));
        window._lastPopoverAiMeaning = obj.meaning || '';
        window._lastPopoverAiEnglish = String(obj.english || obj.en || '').trim();
        window._lastPopoverAiPron = obj.pron || '';
        window._lastPopoverAiNote = obj.note || '';
        if (typeof registerCustomVocab === 'function') {
            registerCustomVocab(word, {
                meaning: obj.meaning,
                english: window._lastPopoverAiEnglish,
                pron: obj.pron,
                category: '📖 閱讀點查'
            });
        }
        document.getElementById('pop-word-pron').textContent = obj.pron || '';
        const meaningEl = document.getElementById('pop-word-meaning');
        meaningEl.innerHTML = `${escHtml(obj.meaning || '')}${window._lastPopoverAiEnglish ? `<div class="text-xs font-medium text-slate-500 mt-0.5">${escHtml(window._lastPopoverAiEnglish)}</div>` : ''}`;
        meaningEl.className = 'text-sm font-bold text-slate-800 mt-1';
        extraEl.innerHTML = `<div class="text-xs text-slate-600 leading-relaxed">${escHtml(obj.note || '')}</div>`;
    } catch (err) {
        extraEl.innerHTML = `<span class="text-rose-600 text-xs">查詢失敗：${escHtml(typeof aiErrorMessage === 'function' ? aiErrorMessage(err) : err.message)}</span>`;
    }
}

function sendPopoverWordToExplain() {
    const target = window._popoverContext || currentPopoverWord;
    closeWordPopover();
    sendTextToExplain(target);
}

// =========================================================================
// 2. LISTENING DICTATION & CLOZE ENGINE
// =========================================================================

let dictationMode = 'cloze'; // 'cloze' | 'full'
let dictationIndex = 0;
let dictationExtraBank = [];

function getDictationPool() {
    const base = typeof DICTATION_BANK !== 'undefined' ? DICTATION_BANK : [];
    return base.concat(dictationExtraBank);
}

function switchListeningTab(tab) {
    const mcPanel = document.getElementById('listening-panel-mc');
    const dicPanel = document.getElementById('listening-panel-dictation');
    if (!mcPanel || !dicPanel) return;
    mcPanel.classList.toggle('hidden', tab !== 'mc');
    dicPanel.classList.toggle('hidden', tab !== 'dictation');
    document.querySelectorAll('.listening-subtab').forEach(btn => {
        const active = btn.dataset.ltab === tab;
        btn.className = active
            ? 'listening-subtab px-4 py-2 rounded-xl text-sm font-bold bg-cyan-700 text-white shadow-sm'
            : 'listening-subtab px-4 py-2 rounded-xl text-sm font-bold bg-white border text-slate-600 hover:bg-cyan-50';
    });
    if (tab === 'dictation') renderDictationItem();
}

function setDictationMode(mode) {
    dictationMode = mode;
    document.querySelectorAll('.dic-mode-btn').forEach(btn => {
        const active = btn.dataset.dmode === mode;
        btn.className = active
            ? 'dic-mode-btn px-3 py-1.5 rounded-full text-xs font-bold bg-slate-900 text-white'
            : 'dic-mode-btn px-3 py-1.5 rounded-full text-xs font-bold bg-white border text-slate-600';
    });
    renderDictationItem();
}

function renderDictationItem() {
    const pool = getDictationPool();
    if (!pool.length) return;
    if (dictationIndex >= pool.length) dictationIndex = 0;
    const item = pool[dictationIndex];

    const metaEl = document.getElementById('dic-meta');
    const progEl = document.getElementById('dic-progress');
    const hintEl = document.getElementById('dic-zh-hint');
    const areaEl = document.getElementById('dic-input-area');
    const fbEl = document.getElementById('dic-feedback');

    if (metaEl) metaEl.textContent = `${item.category || '聽寫'} · ${item.level || 'intermediate'}`;
    if (progEl) progEl.textContent = `${dictationIndex + 1} / ${pool.length}`;
    if (hintEl) {
        hintEl.textContent = `中文意思提示：${item.zh || ''}`;
        hintEl.classList.add('hidden');
    }
    if (fbEl) { fbEl.classList.add('hidden'); fbEl.innerHTML = ''; }

    if (!areaEl) return;
    if (dictationMode === 'cloze' && Array.isArray(item.clozeWords) && item.clozeWords.length) {
        let html = escHtml(item.thai);
        item.clozeWords.forEach((cw, i) => {
            const safeCw = escHtml(cw);
            const inputHtml = `<input type="text" data-cloze-idx="${i}" placeholder="聽音填詞 ${i + 1}" class="dic-cloze-input inline-block w-36 sm:w-44 mx-1 px-3 py-1.5 border-2 border-cyan-300 rounded-xl bg-cyan-50/60 thai-font text-lg font-bold text-slate-900 focus:outline-none focus:border-cyan-600">`;
            html = html.replace(safeCw, inputHtml);
        });
        areaEl.innerHTML = `
            <div class="text-xs font-bold text-cyan-700 mb-2">✏️ 聽完錄音，補返空格入面漏咗嘅泰文關鍵詞：</div>
            <div class="thai-font text-xl leading-loose bg-slate-50 border rounded-2xl p-5">${html}</div>`;
    } else {
        areaEl.innerHTML = `
            <div class="text-xs font-bold text-cyan-700 mb-2">✏️ 聽完錄音，盡量打出你聽到嘅完整泰文句子：</div>
            <textarea id="dic-full-input" rows="3" placeholder="喺度打低你聽到嘅泰文…" class="w-full p-4 border-2 border-cyan-200 rounded-2xl thai-font text-xl leading-relaxed focus:outline-none focus:border-cyan-600"></textarea>`;
    }
}

function playDictationAudio(customRate) {
    const pool = getDictationPool();
    const item = pool[dictationIndex];
    if (item && typeof playAudio === 'function') playAudio(item.thai, customRate);
}

function toggleDictationHint() {
    document.getElementById('dic-zh-hint')?.classList.toggle('hidden');
}

function checkDictationAnswer() {
    const pool = getDictationPool();
    const item = pool[dictationIndex];
    const fbEl = document.getElementById('dic-feedback');
    if (!item || !fbEl) return;

    const clean = s => String(s || '').replace(/\s+/g, '').trim();
    let passed = false;
    let detailHtml = '';

    if (dictationMode === 'cloze' && item.clozeWords?.length) {
        const inputs = Array.from(document.querySelectorAll('.dic-cloze-input'));
        let right = 0;
        const rows = item.clozeWords.map((cw, i) => {
            const val = (inputs[i]?.value || '').trim();
            const ok = clean(val) === clean(cw);
            if (ok) right++;
            if (inputs[i]) {
                inputs[i].classList.remove('border-cyan-300', 'border-emerald-500', 'border-rose-500');
                inputs[i].classList.add(ok ? 'border-emerald-500' : 'border-rose-500');
            }
            return `<div class="flex items-center gap-2 text-sm">
                <span>${ok ? '✅' : '❌'}</span>
                <span class="text-slate-500">空格 ${i + 1}：</span>
                <span class="thai-font font-bold ${ok ? 'text-emerald-700' : 'text-rose-700'}">${escHtml(val || '（未填）')}</span>
                ${!ok ? `<span class="text-slate-400">→ 正確：</span><span class="thai-font font-bold text-emerald-700">${escHtml(cw)}</span>` : ''}
            </div>`;
        });
        passed = right === item.clozeWords.length;
        detailHtml = `<div class="space-y-1.5">${rows.join('')}</div>`;
    } else {
        const typed = document.getElementById('dic-full-input')?.value || '';
        const diff = compareThaiTokens(item.thai, typed);
        passed = diff.accuracy >= 80;
        detailHtml = `
            <div class="font-bold mb-2">準確度：${diff.accuracy}%（對中 ${diff.matched}/${diff.total} 個詞）</div>
            <div class="thai-font text-lg leading-loose bg-white p-3 rounded-xl border">${diff.html}</div>
            <div class="text-[11px] text-slate-500 mt-1">綠色＝聽寫正確，紅色＝漏咗或拼錯</div>`;
    }

    fbEl.classList.remove('hidden');
    fbEl.className = `mt-5 p-5 rounded-2xl border ${passed ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-amber-50 border-amber-200 text-slate-800'}`;
    fbEl.innerHTML = `
        <div class="font-black text-base mb-2">${passed ? '🎉 聽寫過關！' : '💪 睇吓對照，再聽一次記實佢！'}</div>
        ${detailHtml}
        <div class="mt-4 pt-3 border-t border-black/10">
            <div class="text-xs font-bold text-slate-500 mb-1">標準原文（可點字查詞）：</div>
            <div id="dic-answer-clickable" class="thai-font text-lg leading-loose text-slate-900"></div>
            <div class="text-xs text-slate-500 mt-1">${escHtml(item.pron || '')}</div>
            <div class="text-sm text-slate-700 mt-1">💬 ${escHtml(item.zh || '')}</div>
        </div>`;
    renderClickableThai(document.getElementById('dic-answer-clickable'), item.thai);

    if (typeof trackDailyActivity === 'function') trackDailyActivity('listening', passed);
}

function nextDictationItem() {
    const pool = getDictationPool();
    if (!pool.length) return;
    dictationIndex = (dictationIndex + 1) % pool.length;
    renderDictationItem();
}

async function generateAiDictationSentences() {
    const statusEl = document.getElementById('dic-ai-status');
    if (!hasDeepSeekKey()) {
        if (statusEl) statusEl.textContent = typeof aiNoKeyMessage === 'function' ? aiNoKeyMessage() : '請先輸入 DeepSeek API Key';
        return;
    }
    if (statusEl) statusEl.textContent = '⏳ AI 創作聽寫句中…';
    const prompt = `Create 3 natural Thai dictation sentences for a Hong Kong learner preparing for CU-TFL and doing side business in Thailand.
Output ONLY a JSON array (no markdown):
[{"level":"advanced","category":"AI聽寫","thai":"<1 natural Thai sentence, 12-22 words>","zh":"<Cantonese/Traditional Chinese meaning>","pron":"<romanization>","clozeWords":["<key Thai word 1 exactly inside thai>","<key Thai word 2 exactly inside thai>"]}]`;
    try {
        let txt = await callAiText(prompt, 0.75);
        txt = txt.replace(/```json|```/g, '').trim();
        const items = JSON.parse(txt.slice(txt.indexOf('['), txt.lastIndexOf(']') + 1));
        const valid = items.filter(it => it && it.thai && it.zh);
        if (!valid.length) throw new Error('格式不正確');
        dictationExtraBank = dictationExtraBank.concat(valid);
        dictationIndex = getDictationPool().length - valid.length;
        renderDictationItem();
        if (statusEl) statusEl.textContent = `✅ 已新增 ${valid.length} 句 AI 聽寫題！`;
    } catch (err) {
        if (statusEl) statusEl.textContent = `❌ 失敗：${typeof aiErrorMessage === 'function' ? aiErrorMessage(err) : err.message}`;
    }
}

// =========================================================================
// 3. SPEAKING UPGRADE: ROLEPLAY + SHADOWING DIFF
// =========================================================================

let roleplayScenarioId = 'cutfl_examiner';
let roleplayHistory = []; // [{role:'assistant'|'user', content:...}]
let roleplayTurnCount = 0;
let roleplayBusy = false;
let roleplayRec = null;
let roleplayListening = false;

let shadowingIndex = 0;
let shadowingCategory = 'all';
let shadowingRec = null;
let shadowingActive = false;
let shadowingTranscript = '';

function switchSpeakingTab(tab) {
    ['roleplay', 'shadowing', 'mock'].forEach(t => {
        document.getElementById(`speaking-panel-${t}`)?.classList.toggle('hidden', t !== tab);
    });
    document.querySelectorAll('.speaking-subtab').forEach(btn => {
        const active = btn.dataset.stab === tab;
        btn.className = active
            ? 'speaking-subtab px-4 py-2 rounded-xl text-sm font-bold bg-emerald-700 text-white shadow-sm'
            : 'speaking-subtab px-4 py-2 rounded-xl text-sm font-bold bg-white border text-slate-600 hover:bg-emerald-50';
    });
    if (tab === 'shadowing') renderShadowingCard();
}

function initRoleplayScenarios() {
    const grid = document.getElementById('roleplay-scenario-list');
    if (!grid || typeof ROLEPLAY_SCENARIOS === 'undefined') return;
    grid.innerHTML = '';
    ROLEPLAY_SCENARIOS.forEach(sc => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.dataset.rpId = sc.id;
        btn.className = `rp-scenario-btn text-left p-3.5 rounded-2xl border-2 transition ${sc.id === roleplayScenarioId ? 'border-emerald-500 bg-emerald-50/70' : 'border-slate-100 bg-white hover:border-emerald-200'}`;
        btn.innerHTML = `
            <span class="inline-block text-[10px] font-bold px-2 py-0.5 rounded-full ${sc.badgeColor}">${escHtml(sc.badge)}</span>
            <div class="font-bold text-sm text-slate-800 mt-1.5">${escHtml(sc.title)}</div>
            <div class="text-xs text-slate-500 mt-1 leading-relaxed">${escHtml(sc.desc)}</div>`;
        btn.onclick = () => selectRoleplayScenario(sc.id);
        grid.appendChild(btn);
    });
    selectRoleplayScenario(roleplayScenarioId, true);
}

function selectRoleplayScenario(id, silent) {
    roleplayScenarioId = id;
    const sc = (typeof ROLEPLAY_SCENARIOS !== 'undefined' ? ROLEPLAY_SCENARIOS : []).find(s => s.id === id);
    if (!sc) return;

    document.querySelectorAll('.rp-scenario-btn').forEach(btn => {
        const active = btn.dataset.rpId === id;
        btn.className = `rp-scenario-btn text-left p-3.5 rounded-2xl border-2 transition ${active ? 'border-emerald-500 bg-emerald-50/70' : 'border-slate-100 bg-white hover:border-emerald-200'}`;
    });

    const customWrap = document.getElementById('rp-custom-topic-wrap');
    if (customWrap) customWrap.classList.toggle('hidden', id !== 'custom');
    const goalEl = document.getElementById('rp-goal');
    if (goalEl) goalEl.textContent = sc.suggestedGoal;
    const partnerEl = document.getElementById('rp-partner-name');
    if (partnerEl) partnerEl.textContent = sc.roleName;

    resetRoleplayChat(silent);
}

function resetRoleplayChat(silent) {
    const sc = (typeof ROLEPLAY_SCENARIOS !== 'undefined' ? ROLEPLAY_SCENARIOS : []).find(s => s.id === roleplayScenarioId);
    if (!sc) return;
    roleplayHistory = [{ role: 'assistant', content: sc.openingThai }];
    roleplayTurnCount = 0;
    const box = document.getElementById('rp-messages');
    const summaryEl = document.getElementById('rp-summary-card');
    if (summaryEl) summaryEl.classList.add('hidden');
    if (box) {
        box.innerHTML = '';
        appendRoleplayAiBubble(sc.roleName, sc.openingThai, sc.openingZh);
    }
    const turnBadge = document.getElementById('rp-turn-badge');
    if (turnBadge) turnBadge.textContent = '第 0 輪';
    if (!silent && document.getElementById('rp-autoplay')?.checked && typeof playAudio === 'function') {
        playAudio(sc.openingThai);
    }
}

function appendRoleplayAiBubble(speaker, thaiText, zhText) {
    const box = document.getElementById('rp-messages');
    if (!box) return;
    const blindMode = document.getElementById('rp-blind-mode')?.checked;
    const wrap = document.createElement('div');
    wrap.className = 'max-w-xl bg-white border border-emerald-100 rounded-2xl rounded-tl-none p-4 shadow-sm';

    const top = document.createElement('div');
    top.className = 'flex items-center justify-between gap-2 mb-2';
    top.innerHTML = `<span class="text-xs font-bold text-emerald-700">${escHtml(speaker)}</span>`;

    const controls = document.createElement('div');
    controls.className = 'flex items-center gap-1.5';
    const playBtn = document.createElement('button');
    playBtn.type = 'button';
    playBtn.className = 'px-2.5 py-1 bg-emerald-600 text-white rounded-lg text-xs font-bold hover:bg-emerald-700';
    playBtn.textContent = '🔊 播放';
    playBtn.onclick = () => playAudio(thaiText);
    controls.appendChild(playBtn);

    const thDiv = document.createElement('div');
    thDiv.className = `thai-font text-base text-slate-900 leading-loose ${blindMode ? 'hidden' : ''}`;
    renderClickableThai(thDiv, thaiText);

    if (blindMode) {
        const revealBtn = document.createElement('button');
        revealBtn.type = 'button';
        revealBtn.className = 'px-2.5 py-1 bg-slate-100 text-slate-600 rounded-lg text-xs font-bold hover:bg-slate-200';
        revealBtn.textContent = '👁️ 睇泰文';
        revealBtn.onclick = () => { thDiv.classList.toggle('hidden'); };
        controls.appendChild(revealBtn);
    }

    const zhBtn = document.createElement('button');
    zhBtn.type = 'button';
    zhBtn.className = 'px-2 py-1 bg-slate-100 text-slate-500 rounded-lg text-xs hover:bg-slate-200';
    zhBtn.textContent = '中譯';
    controls.appendChild(zhBtn);
    top.appendChild(controls);

    const zhDiv = document.createElement('div');
    zhDiv.className = 'hidden mt-2 pt-2 border-t border-slate-100 text-xs text-slate-500';
    zhDiv.textContent = `💡 ${zhText || ''}`;
    zhBtn.onclick = () => zhDiv.classList.toggle('hidden');

    wrap.appendChild(top);
    wrap.appendChild(thDiv);
    wrap.appendChild(zhDiv);
    box.appendChild(wrap);
    box.scrollTop = box.scrollHeight;
}

function appendRoleplayUserBubble(userText) {
    const box = document.getElementById('rp-messages');
    if (!box) return null;
    const container = document.createElement('div');
    container.className = 'ml-auto max-w-xl space-y-1.5';
    container.innerHTML = `
        <div class="bg-slate-900 text-white rounded-2xl rounded-tr-none px-4 py-3 text-sm thai-font leading-relaxed">${escHtml(userText)}</div>
        <div class="rp-coach-slot"></div>`;
    box.appendChild(container);
    box.scrollTop = box.scrollHeight;
    return container.querySelector('.rp-coach-slot');
}

function toggleRoleplayMic() {
    const btn = document.getElementById('rp-mic-btn');
    const input = document.getElementById('rp-input');
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
        alert('你嘅瀏覽器唔支援泰文語音辨識，建議用 Chrome / Edge，或直接打泰文回覆。');
        return;
    }
    if (roleplayListening && roleplayRec) {
        roleplayListening = false;
        try { roleplayRec.stop(); } catch (e) {}
        if (btn) {
            btn.textContent = '🎤 講泰文';
            btn.className = 'px-4 py-3 bg-rose-500 text-white rounded-xl text-sm font-bold hover:bg-rose-600 transition';
        }
        return;
    }
    const rec = new SR();
    rec.lang = 'th-TH';
    rec.continuous = true;
    rec.interimResults = true;
    const prefix = (input?.value || '').trim();
    rec.onresult = (event) => {
        let text = '';
        for (let i = 0; i < event.results.length; i++) text += event.results[i][0].transcript;
        if (input) input.value = (prefix ? prefix + ' ' : '') + text.trim();
    };
    rec.onend = () => {
        roleplayListening = false;
        roleplayRec = null;
        if (btn) {
            btn.textContent = '🎤 講泰文';
            btn.className = 'px-4 py-3 bg-rose-500 text-white rounded-xl text-sm font-bold hover:bg-rose-600 transition';
        }
    };
    try {
        rec.start();
        roleplayRec = rec;
        roleplayListening = true;
        if (btn) {
            btn.textContent = '⏹ 停止收音';
            btn.className = 'px-4 py-3 bg-rose-700 text-white rounded-xl text-sm font-bold animate-pulse';
        }
    } catch (e) {
        alert('無法啟動語音輸入，請檢查咪高峰權限。');
    }
}

async function sendRoleplayTurn(event) {
    if (event) event.preventDefault();
    if (roleplayBusy) return;
    if (roleplayListening) toggleRoleplayMic();

    const input = document.getElementById('rp-input');
    const userText = (input?.value || '').trim();
    if (!userText) return;
    if (!hasDeepSeekKey()) {
        alert('請先喺右下角 Thai AI Assistant 貼上 DeepSeek API Key。');
        if (typeof toggleChat === 'function') toggleChat();
        return;
    }

    const sc = (typeof ROLEPLAY_SCENARIOS !== 'undefined' ? ROLEPLAY_SCENARIOS : []).find(s => s.id === roleplayScenarioId);
    const customTopic = document.getElementById('rp-custom-topic')?.value.trim();

    input.value = '';
    const coachSlot = appendRoleplayUserBubble(userText);
    roleplayHistory.push({ role: 'user', content: userText });

    const box = document.getElementById('rp-messages');
    const loading = document.createElement('div');
    loading.className = 'max-w-xs bg-emerald-50 text-emerald-700 rounded-2xl px-4 py-2.5 text-xs animate-pulse';
    loading.textContent = `⏳ ${sc ? sc.roleName : '對方'} 回覆緊…`;
    box.appendChild(loading);
    box.scrollTop = box.scrollHeight;

    roleplayBusy = true;
    const sendBtn = document.getElementById('rp-send-btn');
    if (sendBtn) sendBtn.disabled = true;

    const historyText = roleplayHistory.slice(-10).map(m => `${m.role === 'assistant' ? 'Partner' : 'Student'}: ${m.content}`).join('\n');
    const prompt = `${sc ? sc.systemPersona : ''}
${roleplayScenarioId === 'custom' && customTopic ? `Custom scenario from student: ${customTopic}` : ''}
The student is a Hong Kong Cantonese speaker preparing for CU-TFL and Thailand side business.

Conversation so far:
${historyText}

Respond in PURE JSON (no markdown fences) with exactly these 4 fields:
{
  "reply_th": "<Your next in-character natural Thai response, 2-3 sentences>",
  "reply_zh": "<Traditional Chinese / Cantonese translation of your reply>",
  "coach_better": "<A more natural/polite Thai rewrite of what the Student just said>",
  "coach_tip": "<1 brief actionable Cantonese tip (25 words max) about grammar, word choice, or Thai politeness>"
}`;

    try {
        let txt = await callAiText(prompt, 0.65);
        txt = txt.replace(/```json|```/g, '').trim();
        const obj = JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1));
        loading.remove();

        if (coachSlot && (obj.coach_better || obj.coach_tip)) {
            const boxEl = document.createElement('div');
            boxEl.className = 'bg-amber-50 border border-amber-200 rounded-xl p-2.5 text-xs text-slate-700 space-y-1';
            if (obj.coach_better) {
                const betterRow = document.createElement('div');
                betterRow.innerHTML = `<span class="font-bold text-amber-800">✨ 更地道講法：</span><span class="thai-font font-bold text-slate-900">${escHtml(obj.coach_better)}</span> `;
                const audioBtn = document.createElement('button');
                audioBtn.type = 'button';
                audioBtn.className = 'ml-1 text-amber-700 hover:scale-110 transition';
                audioBtn.textContent = '🔊';
                audioBtn.addEventListener('click', () => playAudio(obj.coach_better));
                betterRow.appendChild(audioBtn);
                boxEl.appendChild(betterRow);
            }
            if (obj.coach_tip) {
                const tipRow = document.createElement('div');
                tipRow.className = 'text-slate-600';
                tipRow.textContent = `💡 ${obj.coach_tip}`;
                boxEl.appendChild(tipRow);
            }
            coachSlot.innerHTML = '';
            coachSlot.appendChild(boxEl);
        }

        const replyTh = obj.reply_th || 'ครับ เข้าใจแล้วครับ';
        roleplayHistory.push({ role: 'assistant', content: replyTh });
        roleplayTurnCount++;
        const turnBadge = document.getElementById('rp-turn-badge');
        if (turnBadge) turnBadge.textContent = `第 ${roleplayTurnCount} 輪`;

        appendRoleplayAiBubble(sc ? sc.roleName : '對方', replyTh, obj.reply_zh || '');
        if (document.getElementById('rp-autoplay')?.checked && typeof playAudio === 'function') {
            playAudio(replyTh);
        }
        if (roleplayTurnCount === 3 && typeof trackDailyActivity === 'function') {
            trackDailyActivity('speaking');
        }
    } catch (err) {
        loading.remove();
        roleplayHistory.pop();
        const errDiv = document.createElement('div');
        errDiv.className = 'text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-xl p-3';
        errDiv.textContent = `❌ 回覆失敗：${typeof aiErrorMessage === 'function' ? aiErrorMessage(err) : err.message}`;
        box.appendChild(errDiv);
    } finally {
        roleplayBusy = false;
        if (sendBtn) sendBtn.disabled = false;
    }
}

async function finishRoleplayAndSummarize() {
    if (roleplayTurnCount < 1) {
        alert('請先講至少 1 輪對話，再生成總評！');
        return;
    }
    if (!hasDeepSeekKey()) {
        alert('請先貼上 DeepSeek API Key。');
        return;
    }
    const card = document.getElementById('rp-summary-card');
    const body = document.getElementById('rp-summary-body');
    if (!card || !body) return;
    card.classList.remove('hidden');
    body.innerHTML = '<div class="animate-pulse text-emerald-700 text-sm">⏳ AI 教練正在分析你整段對話表現…</div>';

    const transcript = roleplayHistory.map(m => `${m.role === 'assistant' ? '對方' : '學生'}: ${m.content}`).join('\n');
    const prompt = `你是 CU-TFL 口試及泰國商務溝通教練，學生母語是廣東話。
以下是剛才嘅情境對話紀錄：
${transcript}

請用繁體中文（廣東話口吻）提供精簡而具體嘅總評：
1. 表現分數：XX/100
2. 做得最好嘅 2 個位
3. 最值得即刻改善嘅 2 個文法／禮貌／詞彙問題
4. 3 個今次場景最實用嘅泰文必背金句（附廣東話意思）`;

    try {
        const reply = await callAiText(prompt, 0.3);
        body.innerHTML = typeof parseMarkdown === 'function' ? parseMarkdown(reply) : escHtml(reply);
        if (typeof trackDailyActivity === 'function') trackDailyActivity('speaking');
        if (typeof getCutflProgress === 'function' && typeof saveCutflProgress === 'function') {
            const p = getCutflProgress();
            p.speaking.attempted += 1;
            saveCutflProgress(p);
        }
    } catch (err) {
        body.innerHTML = `<span class="text-rose-600">總評失敗：${escHtml(typeof aiErrorMessage === 'function' ? aiErrorMessage(err) : err.message)}</span>`;
    }
}

// --- Shadowing Diff ---
function getShadowingPool() {
    const all = typeof SHADOWING_BANK !== 'undefined' ? SHADOWING_BANK : [];
    if (shadowingCategory === 'all') return all;
    return all.filter(s => s.category === shadowingCategory);
}

function setShadowingCategory(cat) {
    shadowingCategory = cat;
    shadowingIndex = 0;
    document.querySelectorAll('.sh-cat-btn').forEach(btn => {
        const active = btn.dataset.shcat === cat;
        btn.className = active
            ? 'sh-cat-btn px-3 py-1.5 rounded-full text-xs font-bold bg-slate-900 text-white'
            : 'sh-cat-btn px-3 py-1.5 rounded-full text-xs font-bold bg-white border text-slate-600';
    });
    renderShadowingCard();
}

function renderShadowingCard() {
    const pool = getShadowingPool();
    if (!pool.length) return;
    if (shadowingIndex >= pool.length) shadowingIndex = 0;
    const item = pool[shadowingIndex];

    const catEl = document.getElementById('sh-cat-label');
    const progEl = document.getElementById('sh-progress');
    const textEl = document.getElementById('sh-target-text');
    const pronEl = document.getElementById('sh-pron');
    const zhEl = document.getElementById('sh-zh');
    const tipEl = document.getElementById('sh-tip');
    const resEl = document.getElementById('sh-diff-result');

    if (catEl) catEl.textContent = item.category;
    if (progEl) progEl.textContent = `${shadowingIndex + 1} / ${pool.length}`;
    if (textEl) renderClickableThai(textEl, item.thai);
    if (pronEl) pronEl.textContent = item.pron || '';
    if (zhEl) zhEl.textContent = item.zh || '';
    if (tipEl) tipEl.textContent = item.tip || '';
    if (resEl) { resEl.classList.add('hidden'); resEl.innerHTML = ''; }
}

function playShadowingModel(rate) {
    const item = getShadowingPool()[shadowingIndex];
    if (item && typeof playAudio === 'function') playAudio(item.thai, rate);
}

function nextShadowingCard() {
    const pool = getShadowingPool();
    if (!pool.length) return;
    shadowingIndex = (shadowingIndex + 1) % pool.length;
    renderShadowingCard();
}

function toggleShadowingRecord() {
    const btn = document.getElementById('sh-rec-btn');
    const statusEl = document.getElementById('sh-rec-status');
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
        alert('你嘅瀏覽器唔支援泰文語音辨識（建議使用 Chrome / Edge）。');
        return;
    }
    if (shadowingActive && shadowingRec) {
        shadowingActive = false;
        try { shadowingRec.stop(); } catch (e) {}
        return;
    }

    shadowingTranscript = '';
    const rec = new SR();
    rec.lang = 'th-TH';
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (event) => {
        let t = '';
        for (let i = 0; i < event.results.length; i++) t += event.results[i][0].transcript;
        shadowingTranscript = t.trim();
        if (statusEl) statusEl.textContent = `🎙️ 聽到：${shadowingTranscript}`;
    };
    rec.onend = () => {
        shadowingActive = false;
        shadowingRec = null;
        if (btn) {
            btn.textContent = '🎤 開始跟讀（再㩒停止比對）';
            btn.className = 'px-6 py-3 bg-emerald-600 text-white rounded-full font-bold hover:bg-emerald-700 transition shadow';
        }
        evaluateShadowingDiff();
    };
    try {
        rec.start();
        shadowingRec = rec;
        shadowingActive = true;
        if (btn) {
            btn.textContent = '⏹ 停止並立即比對';
            btn.className = 'px-6 py-3 bg-rose-600 text-white rounded-full font-bold animate-pulse shadow';
        }
        if (statusEl) statusEl.textContent = '🔴 正在聽你跟讀泰文… 讀完撳停止';
    } catch (e) {
        alert('無法啟動咪高峰，請檢查權限。');
    }
}

function compareThaiTokens(targetStr, spokenStr) {
    const targetTokens = (typeof segmentThaiText === 'function' ? segmentThaiText(targetStr) : [{ segment: targetStr, isWordLike: true }])
        .filter(t => t.isWordLike && /[\u0E00-\u0E7F]/.test(t.segment))
        .map(t => t.segment);
    const spokenClean = String(spokenStr || '').replace(/\s+/g, '');
    let matched = 0;
    let cursor = 0;

    const html = targetTokens.map(tok => {
        const pos = spokenClean.indexOf(tok, cursor);
        const loosePos = pos === -1 ? spokenClean.indexOf(tok) : pos;
        if (loosePos !== -1) {
            matched++;
            if (pos !== -1) cursor = pos + tok.length;
            return `<span class="inline-block px-1.5 py-0.5 m-0.5 rounded-lg bg-emerald-100 text-emerald-800 font-bold">${escHtml(tok)}</span>`;
        }
        return `<span class="inline-block px-1.5 py-0.5 m-0.5 rounded-lg bg-rose-100 text-rose-700 underline decoration-wavy">${escHtml(tok)}</span>`;
    }).join('');

    const total = targetTokens.length || 1;
    const accuracy = Math.round((matched / total) * 100);
    return { matched, total, accuracy, html };
}

function evaluateShadowingDiff() {
    const item = getShadowingPool()[shadowingIndex];
    const resEl = document.getElementById('sh-diff-result');
    const statusEl = document.getElementById('sh-rec-status');
    if (!item || !resEl) return;

    if (!shadowingTranscript) {
        if (statusEl) statusEl.textContent = '⚠️ 未偵測到語音，請貼近咪高峰再試一次。';
        return;
    }
    const diff = compareThaiTokens(item.thai, shadowingTranscript);
    resEl.classList.remove('hidden');
    resEl.innerHTML = `
        <div class="flex items-center justify-between mb-3">
            <span class="font-black text-slate-800">逐詞發音比對結果</span>
            <span class="px-3 py-1 rounded-full text-sm font-black ${diff.accuracy >= 80 ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}">準確度 ${diff.accuracy}% (${diff.matched}/${diff.total})</span>
        </div>
        <div class="thai-font text-lg leading-loose">${diff.html}</div>
        <div class="mt-3 text-xs text-slate-500">系統辨識到你講：<span class="thai-font font-bold text-slate-700">${escHtml(shadowingTranscript)}</span></div>`;
    if (statusEl) statusEl.textContent = diff.accuracy >= 80 ? '🎉 講得好清楚！可以練下一句！' : '💪 紅色字係辨識唔清嘅位，可以聽多次慢速版再試！';
    if (typeof trackDailyActivity === 'function') trackDailyActivity('speaking');
}

// =========================================================================
// 4. WRITING 3-LEVEL MICRO-WRITING ENGINE
// =========================================================================

let builderIndex = 0;
let builderAvailable = [];
let builderChosen = [];

let microTransIndex = 0;
let currentMicroTrans = null;

function switchWritingTab(tab) {
    ['builder', 'translate', 'skeleton', 'essay'].forEach(t => {
        document.getElementById(`writing-panel-${t}`)?.classList.toggle('hidden', t !== tab);
    });
    document.querySelectorAll('.writing-subtab').forEach(btn => {
        const active = btn.dataset.wtab === tab;
        btn.className = active
            ? 'writing-subtab px-4 py-2 rounded-xl text-sm font-bold bg-rose-600 text-white shadow-sm'
            : 'writing-subtab px-4 py-2 rounded-xl text-sm font-bold bg-white border text-slate-600 hover:bg-rose-50';
    });
    if (tab === 'builder') renderSentenceBuilder();
    if (tab === 'translate') renderMicroTranslation();
    if (tab === 'skeleton') renderWritingSkeleton();
}

// --- Level 1: Sentence Builder ---
function renderSentenceBuilder() {
    const bank = typeof SENTENCE_BUILDER_BANK !== 'undefined' ? SENTENCE_BUILDER_BANK : [];
    if (!bank.length) return;
    if (builderIndex >= bank.length) builderIndex = 0;
    const item = bank[builderIndex];

    builderChosen = [];
    builderAvailable = item.tokens.map((t, i) => ({ id: i, text: t })).sort(() => Math.random() - 0.5);

    document.getElementById('sb-progress').textContent = `${builderIndex + 1} / ${bank.length} · ${item.level}`;
    document.getElementById('sb-zh').textContent = item.zh;
    const fb = document.getElementById('sb-feedback');
    if (fb) { fb.classList.add('hidden'); fb.innerHTML = ''; }
    drawBuilderTokens();
}

function drawBuilderTokens() {
    const chosenEl = document.getElementById('sb-chosen');
    const poolEl = document.getElementById('sb-pool');
    if (!chosenEl || !poolEl) return;

    if (!builderChosen.length) {
        chosenEl.innerHTML = `<span class="text-xs text-slate-400">撳下面嘅泰文詞塊，按正確語序砌出完整句子…</span>`;
    } else {
        chosenEl.innerHTML = '';
        builderChosen.forEach((tok, idx) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'px-3 py-2 bg-rose-600 text-white rounded-xl thai-font text-lg font-bold shadow-sm hover:bg-rose-700 transition';
            btn.textContent = tok.text;
            btn.onclick = () => {
                builderChosen.splice(idx, 1);
                builderAvailable.push(tok);
                drawBuilderTokens();
            };
            chosenEl.appendChild(btn);
        });
    }

    poolEl.innerHTML = '';
    builderAvailable.forEach((tok, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'px-3.5 py-2 bg-white border-2 border-slate-200 hover:border-rose-400 text-slate-800 rounded-xl thai-font text-lg font-bold transition';
        btn.textContent = tok.text;
        btn.onclick = () => {
            builderAvailable.splice(idx, 1);
            builderChosen.push(tok);
            if (typeof playAudio === 'function') playAudio(tok.text);
            drawBuilderTokens();
        };
        poolEl.appendChild(btn);
    });
}

function checkSentenceBuilder() {
    const bank = typeof SENTENCE_BUILDER_BANK !== 'undefined' ? SENTENCE_BUILDER_BANK : [];
    const item = bank[builderIndex];
    const fb = document.getElementById('sb-feedback');
    if (!item || !fb) return;

    const built = builderChosen.map(t => t.text).join('');
    const target = item.tokens.join('');
    const ok = built === target;

    fb.classList.remove('hidden');
    fb.className = `mt-5 p-4 rounded-2xl border text-sm ${ok ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-rose-50 border-rose-200 text-rose-900'}`;
    fb.innerHTML = `
        <div class="font-black text-base mb-1">${ok ? '✅ 語序完全正確！' : '❌ 語序有啲唔同，睇吓標準次序：'}</div>
        <div class="thai-font text-lg font-bold text-slate-900 my-2">${escHtml(item.tokens.join(' '))}
            <button type="button" onclick="playAudio('${target.replace(/'/g, "\\'")}')" class="ml-2 px-2.5 py-1 bg-slate-900 text-white rounded-lg text-xs">🔊 聽全句</button>
        </div>
        <div class="text-slate-700 leading-relaxed">💡 ${escHtml(item.grammarNote)}</div>`;

    if (ok) {
        if (typeof playAudio === 'function') playAudio(target);
        if (typeof trackDailyActivity === 'function') trackDailyActivity('writing');
    }
}

function nextSentenceBuilder() {
    const bank = typeof SENTENCE_BUILDER_BANK !== 'undefined' ? SENTENCE_BUILDER_BANK : [];
    if (!bank.length) return;
    builderIndex = (builderIndex + 1) % bank.length;
    renderSentenceBuilder();
}

// --- Level 2: Active Translation (Cantonese -> Thai) ---
function renderMicroTranslation(customObj) {
    const bank = typeof MICRO_TRANSLATION_BANK !== 'undefined' ? MICRO_TRANSLATION_BANK : [];
    if (!customObj && !bank.length) return;
    currentMicroTrans = customObj || bank[microTransIndex % bank.length];

    document.getElementById('mt-cat').textContent = currentMicroTrans.category || '中譯泰';
    document.getElementById('mt-zh').textContent = currentMicroTrans.zh;
    document.getElementById('mt-hint').textContent = currentMicroTrans.hint || '';
    const wordsEl = document.getElementById('mt-target-words');
    if (wordsEl) {
        wordsEl.innerHTML = (currentMicroTrans.targetWords || []).map(w =>
            `<button type="button" onclick="playAudio('${String(w).replace(/'/g, "\\'")}')" class="px-2.5 py-1 bg-amber-50 border border-amber-200 rounded-lg thai-font text-sm font-bold text-amber-900 hover:bg-amber-100">🔊 ${escHtml(w)}</button>`
        ).join('');
    }
    const input = document.getElementById('mt-input');
    if (input) input.value = '';
    const fb = document.getElementById('mt-feedback');
    if (fb) { fb.classList.add('hidden'); fb.innerHTML = ''; }
}

function nextMicroTranslation() {
    microTransIndex++;
    renderMicroTranslation();
}

async function generateSrsMicroTranslation() {
    const statusEl = document.getElementById('mt-srs-status');
    if (!hasDeepSeekKey()) {
        if (statusEl) statusEl.textContent = '⚠️ 需要 DeepSeek API Key 先可以用 SRS 生字出題。';
        return;
    }
    const srs = typeof getSrs === 'function' ? getSrs() : {};
    const keys = Object.keys(srs);
    if (keys.length < 2) {
        if (statusEl) statusEl.textContent = '⚠️ 你嘅 SRS 暫時少於 2 個字，先去「生字重溫」加入主題字包啦！';
        return;
    }
    const picked = keys.sort(() => Math.random() - 0.5).slice(0, 3);
    if (statusEl) statusEl.textContent = `⏳ 正在用你嘅 SRS 字（${picked.join('、')}）出翻譯題…`;

    const prompt = `Create ONE practical Cantonese-to-Thai translation exercise for a Hong Kong learner (CU-TFL + Thailand daily/business) that naturally requires using at least 2 of these Thai words: ${picked.join(', ')}.
Output ONLY pure JSON (no markdown):
{"category":"📇 SRS 聯動造句","zh":"<1-2 natural Cantonese sentences to translate into Thai>","targetWords":${JSON.stringify(picked)},"hint":"<short Thai structure hint>"}`;
    try {
        let txt = await callAiText(prompt, 0.7);
        txt = txt.replace(/```json|```/g, '').trim();
        const obj = JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1));
        renderMicroTranslation(obj);
        if (statusEl) statusEl.textContent = '✅ 已用你嘅 SRS 生字出好新題！';
    } catch (err) {
        if (statusEl) statusEl.textContent = `❌ 出題失敗：${typeof aiErrorMessage === 'function' ? aiErrorMessage(err) : err.message}`;
    }
}

async function gradeMicroTranslation() {
    const ans = document.getElementById('mt-input')?.value.trim();
    const fb = document.getElementById('mt-feedback');
    if (!ans || !currentMicroTrans || !fb) {
        alert('請先寫低你嘅泰文翻譯。');
        return;
    }
    if (!hasDeepSeekKey()) {
        alert('請先喺右下角 Thai AI Assistant 輸入 DeepSeek API Key。');
        if (typeof toggleChat === 'function') toggleChat();
        return;
    }
    fb.classList.remove('hidden');
    fb.innerHTML = '<div class="animate-pulse text-rose-600 text-sm">⏳ AI 老師批改緊你嘅翻譯…</div>';

    const prompt = `你是泰文老師，學生是香港人（母語廣東話），目標考 CU-TFL 同喺泰國發展副業。
原題（廣東話）：${currentMicroTrans.zh}
建議詞彙：${(currentMicroTrans.targetWords || []).join(', ')}
學生泰文翻譯：${ans}

請用繁體中文簡潔回饋：
1. 準確度評分：XX/100
2. 文法與拼字修正（逐點指出錯處及點解錯）
3. 🗣️ 地道口語版（同泰國人自然講）
4. 📝 CU-TFL 書面／商務正式版`;

    try {
        const reply = await callAiText(prompt, 0.25);
        fb.innerHTML = typeof parseMarkdown === 'function' ? parseMarkdown(reply) : escHtml(reply);
        if (typeof trackDailyActivity === 'function') trackDailyActivity('writing');
    } catch (err) {
        fb.innerHTML = `<span class="text-rose-600">批改失敗：${escHtml(typeof aiErrorMessage === 'function' ? aiErrorMessage(err) : err.message)}</span>`;
    }
}

// --- Level 3: Guided Connector Skeleton ---
function initWritingSkeletonSelect() {
    const sel = document.getElementById('sk-select');
    if (!sel || typeof WRITING_SKELETONS === 'undefined') return;
    sel.innerHTML = WRITING_SKELETONS.map((sk, i) => `<option value="${i}">${escHtml(sk.title)}</option>`).join('');
    renderWritingSkeleton();
}

function renderWritingSkeleton() {
    const sel = document.getElementById('sk-select');
    const wrap = document.getElementById('sk-slots');
    const topicEl = document.getElementById('sk-topic');
    if (!sel || !wrap || typeof WRITING_SKELETONS === 'undefined') return;
    const sk = WRITING_SKELETONS[Number(sel.value) || 0] || WRITING_SKELETONS[0];
    if (topicEl) topicEl.textContent = sk.topic;

    wrap.innerHTML = '';
    sk.slots.forEach((slot, i) => {
        const div = document.createElement('div');
        div.className = 'p-4 bg-slate-50 border rounded-2xl space-y-2';
        div.innerHTML = `
            <div class="text-xs font-bold text-rose-700">${escHtml(slot.label)}</div>
            <div class="thai-font text-sm font-bold text-slate-800 bg-white px-3 py-2 rounded-xl border border-rose-100">${escHtml(slot.prefix)} …</div>
            <textarea data-sk-prefix="${escHtml(slot.prefix)}" rows="2" oninput="updateSkeletonPreview()" placeholder="${escHtml(slot.placeholder)}" class="sk-slot-input w-full p-3 border rounded-xl thai-font text-base focus:outline-none focus:ring-2 focus:ring-rose-400"></textarea>`;
        wrap.appendChild(div);
    });
    updateSkeletonPreview();
}

function updateSkeletonPreview() {
    const inputs = Array.from(document.querySelectorAll('.sk-slot-input'));
    const parts = inputs.map(el => {
        const prefix = el.dataset.skPrefix || '';
        const val = el.value.trim();
        return val ? `${prefix} ${val}` : '';
    }).filter(Boolean);
    const preview = document.getElementById('sk-preview');
    if (preview) {
        preview.textContent = parts.length ? parts.join('\n\n') : '填寫上面任何一格後，呢度會自動組合成完整 CU-TFL 段落…';
    }
}

function sendSkeletonToFullEssay() {
    const preview = document.getElementById('sk-preview')?.textContent || '';
    const sel = document.getElementById('sk-select');
    const sk = (typeof WRITING_SKELETONS !== 'undefined') ? WRITING_SKELETONS[Number(sel?.value) || 0] : null;
    if (!preview || preview.startsWith('填寫上面')) {
        alert('請先喺上面至少填寫一段內容！');
        return;
    }
    switchWritingTab('essay');
    if (sk && document.getElementById('writing-prompt')) {
        document.getElementById('writing-prompt').innerText = sk.topic;
        document.getElementById('writing-hint').innerText = `由骨架自動組裝：${sk.title}，你可以微調後交給 AI 評改！`;
    }
    const ta = document.getElementById('writing-answer');
    if (ta) {
        ta.value = preview;
        if (typeof updateWritingCount === 'function') updateWritingCount();
        ta.focus();
    }
}

// =========================================================================
// 5. NEWS 4-SKILL EXTENSION ("一魚四吃")
// =========================================================================

let newsRetellRec = null;
let newsRetellActive = false;

function initNewsFourSkillExtensions(analysis) {
    const ext = document.getElementById('news-four-skills');
    if (!ext) return;
    ext.classList.remove('hidden');

    const targetVocab = (analysis.vocab || []).slice(0, 3);
    window._newsTargetVocab = targetVocab;

    const pills = document.getElementById('news-ext-vocab-pills');
    if (pills) {
        pills.innerHTML = targetVocab.map(v =>
            `<span data-nv="${escHtml(v.th)}" class="news-ext-vpill px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-600 thai-font transition">${escHtml(v.th)}（${escHtml(v.zh)}）</span>`
        ).join('');
    }
    const retellIn = document.getElementById('news-retell-input');
    const retellFb = document.getElementById('news-retell-feedback');
    const commentIn = document.getElementById('news-comment-input');
    const commentFb = document.getElementById('news-comment-feedback');
    if (retellIn) retellIn.value = '';
    if (retellFb) { retellFb.classList.add('hidden'); retellFb.innerHTML = ''; }
    if (commentIn) commentIn.value = '';
    if (commentFb) { commentFb.classList.add('hidden'); commentFb.innerHTML = ''; }
}

let _newsPlayingAll = false;
let _newsPlayQueue = [];

function playAllNewsParagraphs() {
    const a = window._currentNewsAnalysis;
    if (!a || !a.paragraphs?.length) return;
    const items = [];
    if (typeof currentArticle !== 'undefined' && currentArticle?.title) {
        items.push(currentArticle.title);
    }
    a.paragraphs.forEach(p => { if (p.th) items.push(p.th); });
    if (!items.length) return;

    if (typeof thaiTtsPlaySequence === 'function') {
        thaiTtsPlaySequence(items);
        if (typeof trackDailyActivity === 'function') trackDailyActivity('listening', true);
        return;
    }

    if (!('speechSynthesis' in window)) return;
    if (_newsPlayingAll) {
        _newsPlayingAll = false;
        _newsPlayQueue = [];
        window.speechSynthesis.cancel();
        return;
    }
    window.speechSynthesis.cancel();
    _newsPlayingAll = true;
    _newsPlayQueue = items.slice();
    const rate = typeof getPreferredTtsRate === 'function' ? getPreferredTtsRate() : 0.9;
    const thaiVoice = (window.speechSynthesis.getVoices() || []).find(v => v.lang && v.lang.toLowerCase().includes('th'));

    const speakNext = () => {
        if (!_newsPlayingAll || !_newsPlayQueue.length) {
            _newsPlayingAll = false;
            return;
        }
        const u = new SpeechSynthesisUtterance(_newsPlayQueue.shift());
        u.lang = 'th-TH';
        u.rate = rate;
        if (thaiVoice) u.voice = thaiVoice;
        u.onend = speakNext;
        u.onerror = () => { _newsPlayingAll = false; };
        window.speechSynthesis.speak(u);
    };
    speakNext();
    if (typeof trackDailyActivity === 'function') trackDailyActivity('listening', true);
}

function toggleNewsRetellMic() {
    const btn = document.getElementById('news-retell-mic-btn');
    const input = document.getElementById('news-retell-input');
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
        alert('你嘅瀏覽器唔支援泰文語音辨識，可以直接打低你想講嘅新聞複述。');
        return;
    }
    if (newsRetellActive && newsRetellRec) {
        newsRetellActive = false;
        try { newsRetellRec.stop(); } catch (e) {}
        return;
    }
    const rec = new SR();
    rec.lang = 'th-TH';
    rec.continuous = true;
    rec.interimResults = true;
    const prefix = (input?.value || '').trim();
    rec.onresult = (event) => {
        let t = '';
        for (let i = 0; i < event.results.length; i++) t += event.results[i][0].transcript;
        if (input) input.value = (prefix ? prefix + ' ' : '') + t.trim();
    };
    rec.onend = () => {
        newsRetellActive = false;
        newsRetellRec = null;
        if (btn) {
            btn.textContent = '🎤 錄音複述';
            btn.className = 'px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700';
        }
    };
    try {
        rec.start();
        newsRetellRec = rec;
        newsRetellActive = true;
        if (btn) {
            btn.textContent = '⏹ 停止錄音';
            btn.className = 'px-4 py-2 bg-rose-600 text-white rounded-xl text-xs font-bold animate-pulse';
        }
    } catch (e) {
        alert('無法使用咪高峰。');
    }
}

async function gradeNewsRetell() {
    const text = document.getElementById('news-retell-input')?.value.trim();
    const fb = document.getElementById('news-retell-feedback');
    const a = window._currentNewsAnalysis;
    if (!text || !fb || !a) {
        alert('請先錄音或打低你嘅泰文新聞複述。');
        return;
    }
    if (!hasDeepSeekKey()) {
        alert('請先輸入 DeepSeek API Key。');
        return;
    }
    fb.classList.remove('hidden');
    fb.innerHTML = '<div class="animate-pulse text-emerald-700 text-xs">⏳ AI 老師檢查緊你嘅新聞複述…</div>';
    const prompt = `學生剛讀完一篇泰文新聞，嘗試用自己說話口頭複述。
新聞摘要：${(a.summary || []).join('；')}
學生泰文複述：${text}

請用繁體中文（廣東話口吻）簡潔點評：
1. 內容準確度與流暢度（XX/100）
2. 漏咗或講錯咗咩重點
3. 一個 30 秒自然流暢嘅泰文複述示範`;
    try {
        const reply = await callAiText(prompt, 0.3);
        fb.innerHTML = typeof parseMarkdown === 'function' ? parseMarkdown(reply) : escHtml(reply);
        if (typeof trackDailyActivity === 'function') trackDailyActivity('speaking');
    } catch (err) {
        fb.innerHTML = `<span class="text-rose-600">評分失敗：${escHtml(typeof aiErrorMessage === 'function' ? aiErrorMessage(err) : err.message)}</span>`;
    }
}

function updateNewsCommentVocabCheck() {
    const text = document.getElementById('news-comment-input')?.value || '';
    document.querySelectorAll('.news-ext-vpill').forEach(pill => {
        const word = pill.dataset.nv || '';
        const used = word && text.includes(word);
        pill.className = used
            ? 'news-ext-vpill px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 thai-font transition'
            : 'news-ext-vpill px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-600 thai-font transition';
        if (used && !pill.textContent.startsWith('✓ ')) pill.textContent = '✓ ' + pill.textContent;
        if (!used && pill.textContent.startsWith('✓ ')) pill.textContent = pill.textContent.slice(2);
    });
}

async function gradeNewsCommentary() {
    const text = document.getElementById('news-comment-input')?.value.trim();
    const fb = document.getElementById('news-comment-feedback');
    const a = window._currentNewsAnalysis;
    if (!text || !fb || !a) {
        alert('請先寫 2–3 句泰文感想短評。');
        return;
    }
    if (!hasDeepSeekKey()) {
        alert('請先輸入 DeepSeek API Key。');
        return;
    }
    const targetWords = (window._newsTargetVocab || []).map(v => v.th).join(', ');
    fb.classList.remove('hidden');
    fb.innerHTML = '<div class="animate-pulse text-rose-700 text-xs">⏳ AI 批改緊你嘅新聞短評…</div>';
    const prompt = `學生剛讀完泰文新聞（摘要：${(a.summary || []).join('；')}），並嘗試用目標詞彙（${targetWords}）寫咗幾句泰文短評：
${text}

請用繁體中文簡潔批改：
1. 目標詞彙運用是否自然準確
2. 文法／拼字改正
3. 潤飾後嘅高分 CU-TFL 短評示範（保留學生原意）`;
    try {
        const reply = await callAiText(prompt, 0.25);
        fb.innerHTML = typeof parseMarkdown === 'function' ? parseMarkdown(reply) : escHtml(reply);
        if (typeof trackDailyActivity === 'function') trackDailyActivity('writing');
    } catch (err) {
        fb.innerHTML = `<span class="text-rose-600">批改失敗：${escHtml(typeof aiErrorMessage === 'function' ? aiErrorMessage(err) : err.message)}</span>`;
    }
}

// =========================================================================
// 6. 15-MINUTE DAILY 4-SKILL ROUTINE & DASHBOARD ANALYTICS
// =========================================================================

const DAILY_ROUTINE_STEPS = [
    { key: 'listening', label: '1. 聽（2題聽寫/精聽）', target: 2, action: () => { showSection('listening'); switchListeningTab('dictation'); } },
    { key: 'reading', label: '2. 讀（1篇閱讀/新聞）', target: 1, action: () => { showSection('reading'); } },
    { key: 'speaking', label: '3. 說（對話或跟讀）', target: 1, action: () => { showSection('speaking'); switchSpeakingTab('roleplay'); } },
    { key: 'writing', label: '4. 寫（2句微寫作）', target: 2, action: () => { showSection('writing'); switchWritingTab('builder'); } }
];

function updateDailyRoutineUI() {
    const wrap = document.getElementById('daily-routine-steps');
    const summaryEl = document.getElementById('daily-routine-status');
    if (!wrap || typeof getTodayActivity !== 'function') return;

    const today = getTodayActivity();
    let completedSteps = 0;
    wrap.innerHTML = '';

    DAILY_ROUTINE_STEPS.forEach(step => {
        const val = (step.key === 'listening' || step.key === 'reading')
            ? (today[step.key]?.attempted || 0)
            : (today[step.key] || 0);
        const done = val >= step.target;
        if (done) completedSteps++;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold border transition text-left ${done ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-white border-slate-200 text-slate-700 hover:border-cyan-400 hover:bg-cyan-50/40'}`;
        btn.innerHTML = `<span>${done ? '✅' : '○'} ${escHtml(step.label)}</span><span class="opacity-70">${Math.min(val, step.target)}/${step.target}</span>`;
        btn.onclick = step.action;
        wrap.appendChild(btn);
    });

    if (summaryEl) {
        summaryEl.textContent = completedSteps === 4
            ? '🎉 今日四技能微循環全部達標！'
            : `進度 ${completedSteps}/4 步 · 約 15 分鐘完成今日全方位訓練`;
    }
}

function startNextRoutineStep() {
    if (typeof getTodayActivity !== 'function') { showSection('listening'); return; }
    const today = getTodayActivity();
    for (const step of DAILY_ROUTINE_STEPS) {
        const val = (step.key === 'listening' || step.key === 'reading')
            ? (today[step.key]?.attempted || 0)
            : (today[step.key] || 0);
        if (val < step.target) {
            step.action();
            return;
        }
    }
    showSection('speaking');
    switchSpeakingTab('roleplay');
}

function renderDashboardAnalytics() {
    renderRadarChart();
    renderActivityHeatmap();
}

function renderRadarChart() {
    const container = document.getElementById('skill-radar-container');
    if (!container || typeof getDailyStore !== 'function') return;

    const store = getDailyStore();
    let lCount = 0, rCount = 0, sCount = 0, wCount = 0;
    for (let i = 0; i < 14; i++) {
        const day = store[dateKeyOffset(i)];
        if (!day) continue;
        lCount += day.listening?.attempted || 0;
        rCount += day.reading?.attempted || 0;
        sCount += day.speaking || 0;
        wCount += day.writing || 0;
    }

    // Normalize 14-day practice volume against balanced biweekly targets (20, 20, 10, 12)
    const scores = {
        listening: Math.min(100, Math.round((lCount / 20) * 100)),
        reading: Math.min(100, Math.round((rCount / 20) * 100)),
        speaking: Math.min(100, Math.round((sCount / 10) * 100)),
        writing: Math.min(100, Math.round((wCount / 12) * 100))
    };

    const cx = 110, cy = 110, maxR = 72;
    const axes = [
        { key: 'listening', label: '🎧 聽力', angle: -Math.PI / 2, val: scores.listening, raw: lCount },
        { key: 'speaking', label: '🎙️ 口說', angle: 0, val: scores.speaking, raw: sCount },
        { key: 'writing', label: '✍️ 寫作', angle: Math.PI / 2, val: scores.writing, raw: wCount },
        { key: 'reading', label: '📖 閱讀', angle: Math.PI, val: scores.reading, raw: rCount }
    ];

    const ringPolys = [0.25, 0.5, 0.75, 1].map(ratio => {
        const pts = axes.map(a => `${cx + Math.cos(a.angle) * maxR * ratio},${cy + Math.sin(a.angle) * maxR * ratio}`).join(' ');
        return `<polygon points="${pts}" fill="none" stroke="#e2e8f0" stroke-width="1"/>`;
    }).join('');

    const axisLines = axes.map(a =>
        `<line x1="${cx}" y1="${cy}" x2="${cx + Math.cos(a.angle) * maxR}" y2="${cy + Math.sin(a.angle) * maxR}" stroke="#cbd5e1" stroke-width="1"/>`
    ).join('');

    const dataPts = axes.map(a => {
        const r = Math.max(8, (a.val / 100) * maxR);
        return `${cx + Math.cos(a.angle) * r},${cy + Math.sin(a.angle) * r}`;
    }).join(' ');

    const dots = axes.map(a => {
        const r = Math.max(8, (a.val / 100) * maxR);
        return `<circle cx="${cx + Math.cos(a.angle) * r}" cy="${cy + Math.sin(a.angle) * r}" r="4" fill="#0284c7"/>`;
    }).join('');

    const labels = axes.map(a => {
        const lx = cx + Math.cos(a.angle) * (maxR + 22);
        const ly = cy + Math.sin(a.angle) * (maxR + 20) + 4;
        return `<text x="${lx}" y="${ly}" text-anchor="middle" font-size="11" font-weight="700" fill="#334155">${a.label}</text>`;
    }).join('');

    const weakest = [...axes].sort((a, b) => a.val - b.val)[0];

    container.innerHTML = `
        <div class="flex flex-col sm:flex-row items-center gap-4">
            <svg viewBox="0 0 220 220" class="w-48 h-48 shrink-0">
                ${ringPolys}
                ${axisLines}
                <polygon points="${dataPts}" fill="rgba(14,165,233,0.22)" stroke="#0284c7" stroke-width="2.5"/>
                ${dots}
                ${labels}
            </svg>
            <div class="flex-1 w-full space-y-2 text-xs">
                ${axes.map(a => `
                    <div>
                        <div class="flex justify-between font-bold text-slate-700 mb-1">
                            <span>${a.label}</span>
                            <span class="text-slate-400">近14日 ${a.raw} 次 (${a.val}%)</span>
                        </div>
                        <div class="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div class="h-full bg-cyan-600 rounded-full" style="width:${Math.max(4, a.val)}%"></div>
                        </div>
                    </div>`).join('')}
                <div class="pt-2 text-[11px] text-slate-500">
                    💡 建議今日優先補強：<strong class="text-cyan-700">${weakest.label}</strong>
                </div>
            </div>
        </div>`;
}

function renderActivityHeatmap() {
    const container = document.getElementById('activity-heatmap-container');
    if (!container || typeof getDailyStore !== 'function') return;
    const store = getDailyStore();
    const cells = [];
    let activeDays = 0;

    for (let i = 29; i >= 0; i--) {
        const key = dateKeyOffset(i);
        const day = store[key];
        const total = day
            ? (day.listening?.attempted || 0) + (day.reading?.attempted || 0) + (day.srs || 0) + (day.speaking || 0) * 3 + (day.writing || 0) * 3
            : 0;
        if (total > 0) activeDays++;
        const levelClass = total === 0
            ? 'bg-slate-100'
            : total <= 4
                ? 'bg-emerald-200'
                : total <= 12
                    ? 'bg-emerald-400'
                    : 'bg-emerald-600';
        cells.push(`<div title="${key} · 活躍分 ${total}" class="h-6 rounded-md ${levelClass} transition hover:scale-110"></div>`);
    }

    container.innerHTML = `
        <div class="grid grid-cols-10 gap-1.5">${cells.join('')}</div>
        <div class="flex items-center justify-between text-[11px] text-slate-400 mt-3">
            <span>過去 30 日共打卡 <strong class="text-emerald-600">${activeDays}</strong> 日</span>
            <span class="flex items-center gap-1">少 <i class="inline-block w-3 h-3 rounded bg-slate-100"></i><i class="inline-block w-3 h-3 rounded bg-emerald-200"></i><i class="inline-block w-3 h-3 rounded bg-emerald-400"></i><i class="inline-block w-3 h-3 rounded bg-emerald-600"></i> 多</span>
        </div>`;
}

// =========================================================================
// INITIALIZATION
// =========================================================================

document.addEventListener('click', (e) => {
    const pop = document.getElementById('thai-word-popover');
    if (pop && !pop.classList.contains('hidden') && !pop.contains(e.target) && !e.target.classList.contains('thai-token') && !e.target.closest('.thai-ruby-unit')) {
        closeWordPopover();
    }
});

document.addEventListener('DOMContentLoaded', () => {
    // Sync TTS rate dropdowns
    const savedRate = typeof getPreferredTtsRate === 'function' ? String(getPreferredTtsRate()) : '0.9';
    document.querySelectorAll('.tts-rate-select').forEach(el => { el.value = savedRate; });

    // Initialize enhanced modules
    initRoleplayScenarios();
    renderDictationItem();
    renderShadowingCard();
    renderSentenceBuilder();
    renderMicroTranslation();
    initWritingSkeletonSelect();
    renderDashboardAnalytics();
    updateDailyRoutineUI();

    // Re-render current reading question with clickable tokens now that renderClickableThai is loaded
    if (typeof renderReadingQuestion === 'function') renderReadingQuestion();

    // Enter shortcut for roleplay input
    const rpInput = document.getElementById('rp-input');
    if (rpInput) {
        rpInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendRoleplayTurn();
            }
        });
    }
});
