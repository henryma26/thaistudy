// =========================================================================
// Unified Vocabulary Bank Manager (Deduplication + Local Expansion + CSV + GitHub Sync)
// Shared by index.html and thai-buddy.html
// =========================================================================

const LS_VOCAB_BANK_ADDED = 'thai_vocab_bank_added_v1';
const LS_VOCAB_BANK_EDITS = 'thai_vocab_bank_edits_v1';
const LS_VOCAB_GITHUB_SYNC = 'thai_vocab_github_sync_v1';

let _vocabBankIndex = null;
let _vocabBankBaseCount = 0;
let _vocabBankBaseKeys = null;
let _vocabBankEditingKey = '';

function normalizeThaiVocabKey(str) {
    return String(str || '')
        .replace(/[\u200B-\u200D\uFEFF]/g, '')
        .normalize('NFC')
        .replace(/\s+/g, ' ')
        .trim();
}

function escapeVocabBankHtml(str) {
    return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function getLocalAddedVocabList() {
    try {
        const parsed = JSON.parse(localStorage.getItem(LS_VOCAB_BANK_ADDED) || '[]');
        return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
        return [];
    }
}

function saveLocalAddedVocabList(list) {
    try {
        localStorage.setItem(LS_VOCAB_BANK_ADDED, JSON.stringify(list));
    } catch (e) {
        console.warn('Failed to save local vocab bank:', e);
    }
}

function getLocalEditedVocabList() {
    try {
        const parsed = JSON.parse(localStorage.getItem(LS_VOCAB_BANK_EDITS) || '[]');
        return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
        return [];
    }
}

function saveLocalEditedVocabList(list) {
    try {
        localStorage.setItem(LS_VOCAB_BANK_EDITS, JSON.stringify(list));
    } catch (e) {
        console.warn('Failed to save local vocab edits:', e);
    }
}

function getVocabGitHubConfig() {
    const defaults = { owner: 'henryma26', repo: 'thaistudy', branch: 'main', token: '' };
    try {
        const saved = JSON.parse(localStorage.getItem(LS_VOCAB_GITHUB_SYNC) || '{}');
        return {
            owner: String(saved.owner || defaults.owner).trim() || defaults.owner,
            repo: String(saved.repo || defaults.repo).trim() || defaults.repo,
            branch: String(saved.branch || defaults.branch).trim() || defaults.branch,
            token: String(saved.token || '').trim()
        };
    } catch (e) {
        return defaults;
    }
}

function saveVocabGitHubConfig(cfg) {
    const clean = {
        owner: String(cfg.owner || 'henryma26').trim() || 'henryma26',
        repo: String(cfg.repo || 'thaistudy').trim() || 'thaistudy',
        branch: String(cfg.branch || 'main').trim() || 'main',
        token: String(cfg.token || '').trim()
    };
    localStorage.setItem(LS_VOCAB_GITHUB_SYNC, JSON.stringify(clean));
    return clean;
}

function buildVocabBankIndex() {
    _vocabBankIndex = new Map();
    if (typeof vocabularyDataList !== 'undefined' && Array.isArray(vocabularyDataList)) {
        for (const item of vocabularyDataList) {
            if (!item || !item.thai) continue;
            const key = normalizeThaiVocabKey(item.thai);
            if (key && !_vocabBankIndex.has(key)) {
                _vocabBankIndex.set(key, item);
            }
        }
    }
    return _vocabBankIndex;
}

function hasVocabInBank(thai) {
    const key = normalizeThaiVocabKey(thai);
    if (!key) return null;
    if (!_vocabBankIndex) buildVocabBankIndex();
    return _vocabBankIndex.get(key) || null;
}

function getUnsyncedVocabCount() {
    const addedPending = getLocalAddedVocabList().filter(item => !item.syncedAt).length;
    const editsPending = getLocalEditedVocabList().filter(item => !item.syncedAt).length;
    return addedPending + editsPending;
}

function snapshotBaseVocabKeys() {
    _vocabBankBaseKeys = new Set();
    if (typeof vocabularyDataList !== 'undefined' && Array.isArray(vocabularyDataList)) {
        for (const item of vocabularyDataList) {
            if (!item || !item.thai) continue;
            const key = normalizeThaiVocabKey(item.thai);
            if (key) _vocabBankBaseKeys.add(key);
        }
        _vocabBankBaseCount = vocabularyDataList.length;
    }
}

function entriesMatchVocabFields(a, b) {
    return String(a.english || '').trim() === String(b.english || '').trim()
        && String(a.traditional || '').trim() === String(b.traditional || '').trim()
        && String(a.pronunciation || '').trim() === String(b.pronunciation || '').trim()
        && String(a.category || '').trim() === String(b.category || '').trim()
        && String(a.remark || '').trim() === String(b.remark || '').trim();
}

function applyLocalEditsToVocabBank(index) {
    const edits = getLocalEditedVocabList();
    if (!edits.length) return;
    let changed = false;
    for (const ed of edits) {
        const key = normalizeThaiVocabKey(ed.thai);
        if (!key) continue;
        const target = index.get(key);
        if (!target) continue;
        if (entriesMatchVocabFields(target, ed)) {
            if (!ed.syncedAt) {
                ed.syncedAt = new Date().toISOString();
                changed = true;
            }
            continue;
        }
        if (ed.syncedAt) {
            // Remote reverted or didn't have this edit yet -> self-heal back to pending
            ed.syncedAt = null;
            changed = true;
        }
        if (ed.english !== undefined) {
            target.english = String(ed.english || '').trim();
        }
        target.traditional = String(ed.traditional || '').trim();
        target.pronunciation = String(ed.pronunciation || '').trim();
        target.category = String(ed.category || target.category || '生字庫').trim();
        if (ed.remark && String(ed.remark).trim()) {
            target.remark = String(ed.remark).trim();
        } else {
            delete target.remark;
        }
    }
    if (changed) saveLocalEditedVocabList(edits);
}

function mergeLocalAddedIntoVocabBank() {
    if (typeof vocabularyDataList === 'undefined' || !Array.isArray(vocabularyDataList)) {
        return;
    }
    if (!_vocabBankBaseKeys) {
        snapshotBaseVocabKeys();
    }
    const index = buildVocabBankIndex();
    const addedList = getLocalAddedVocabList();
    let changed = false;

    for (const item of addedList) {
        const key = normalizeThaiVocabKey(item.thai);
        if (!key) continue;

        if (_vocabBankBaseKeys.has(key)) {
            // Truly present in base/remote vocabulary.js
            if (!item.syncedAt) {
                item.syncedAt = new Date().toISOString();
                changed = true;
            }
            continue;
        }

        // Self-heal: if previously falsely marked syncedAt while not actually in GitHub vocabulary.js, restore as pending!
        if (item.syncedAt) {
            item.syncedAt = null;
            changed = true;
        }

        if (index.has(key)) continue;

        const entry = {
            thai: key,
            english: String(item.english || '').trim(),
            traditional: String(item.traditional || '').trim(),
            pronunciation: String(item.pronunciation || '').trim(),
            category: String(item.category || '✨ 自訂新字').trim() || '✨ 自訂新字'
        };
        if (item.remark && String(item.remark).trim()) {
            entry.remark = String(item.remark).trim();
        }
        vocabularyDataList.push(entry);
        index.set(key, entry);
    }

    if (changed) saveLocalAddedVocabList(addedList);
    applyLocalEditsToVocabBank(index);
    if (typeof resetVocabMapCache === 'function') resetVocabMapCache();
}

const CLOUD_WEB_ADDED_CATEGORIES = new Set([
    '📰 新聞新字',
    '💬 AI 對話新字',
    '🇹🇭 泰語拍檔潮語',
    '🎓 CU-TFL 正式詞彙',
    '✨ 自訂新字'
]);

function getCloudWebAddedEntries() {
    if (typeof vocabularyDataList === 'undefined' || !Array.isArray(vocabularyDataList)) return [];
    const localUnsyncedKeys = new Set(
        getLocalAddedVocabList()
            .filter(i => !i.syncedAt)
            .map(i => normalizeThaiVocabKey(i.thai))
    );
    const out = [];
    for (let i = vocabularyDataList.length - 1; i >= 0; i--) {
        const w = vocabularyDataList[i];
        if (!w || !w.thai) continue;
        const key = normalizeThaiVocabKey(w.thai);
        if (localUnsyncedKeys.has(key)) continue;
        if (CLOUD_WEB_ADDED_CATEGORIES.has(w.category)) {
            out.push(w);
        }
    }
    return out;
}

function refreshVocabBankUiBadges() {
    const total = (typeof vocabularyDataList !== 'undefined' && Array.isArray(vocabularyDataList))
        ? vocabularyDataList.length
        : 0;
    const localList = getLocalAddedVocabList();
    const unsyncedAdded = localList.filter(i => !i.syncedAt).length;
    const unsynced = getUnsyncedVocabCount();
    const cloudAdded = getCloudWebAddedEntries().length;
    const totalExpanded = unsyncedAdded + cloudAdded;

    document.querySelectorAll('.vocab-bank-total-count').forEach(el => {
        el.textContent = total.toLocaleString('en-US');
    });
    document.querySelectorAll('.vocab-bank-added-count').forEach(el => {
        el.textContent = String(totalExpanded);
    });
    document.querySelectorAll('.vocab-bank-unsynced-count').forEach(el => {
        el.textContent = String(unsynced);
    });
    document.querySelectorAll('.vocab-bank-nav-badge').forEach(el => {
        if (unsynced > 0) {
            el.textContent = `+${unsynced}`;
            el.classList.remove('hidden');
        } else {
            el.textContent = '';
            el.classList.add('hidden');
        }
    });

    if (typeof initQuizCategoryDropdown === 'function') {
        initQuizCategoryDropdown();
    }
}

function showVocabBankToast(message, tone = 'info') {
    let wrap = document.getElementById('vocab-bank-toast-wrap');
    if (!wrap && document.body) {
        wrap = document.createElement('div');
        wrap.id = 'vocab-bank-toast-wrap';
        wrap.className = 'fixed top-20 right-4 z-[90] flex flex-col gap-2 max-w-sm pointer-events-none';
        document.body.appendChild(wrap);
    }
    if (!wrap) return;

    const palette = tone === 'success'
        ? 'bg-emerald-700 text-white border-emerald-500'
        : tone === 'warn'
            ? 'bg-amber-500 text-white border-amber-400'
            : tone === 'error'
                ? 'bg-rose-600 text-white border-rose-400'
                : 'bg-slate-900 text-white border-slate-700';

    const toast = document.createElement('div');
    toast.className = `pointer-events-auto px-4 py-3 rounded-2xl border shadow-xl text-xs font-bold leading-relaxed transition-all duration-300 ${palette}`;
    toast.textContent = message;
    wrap.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(-6px)';
        setTimeout(() => toast.remove(), 300);
    }, 3400);
}

function addWordToVocabBank(rawEntry, options = {}) {
    const thai = normalizeThaiVocabKey(rawEntry && (rawEntry.thai || rawEntry.th));
    if (!thai) {
        showVocabBankToast('⚠️ 請提供泰文詞彙。', 'warn');
        return { status: 'invalid' };
    }

    const existing = hasVocabInBank(thai);
    if (existing) {
        const meaningHint = existing.traditional ? `（${existing.traditional}）` : '';
        if (!options.silent) {
            showVocabBankToast(`⚠️ 生字庫已有「${existing.thai}」${meaningHint}，唔使重複加！`, 'warn');
        }
        return { status: 'exists', existing };
    }

    let traditional = String(rawEntry.traditional || rawEntry.meaning || rawEntry.zh || '').trim();
    if (!traditional && options.promptIfMissing !== false) {
        const input = window.prompt(`將「${thai}」加入生字庫，請輸入中文意思：`, '');
        if (input === null) return { status: 'cancelled' };
        traditional = input.trim();
    }
    if (!traditional) {
        showVocabBankToast('⚠️ 請輸入中文意思再加入生字庫。', 'warn');
        return { status: 'missing_meaning' };
    }

    let english = String(rawEntry.english || rawEntry.en || '').trim();
    const hasAiKey = Boolean(readVocabBankDeepSeekKey());
    if (!english && !hasAiKey && options.promptIfMissing !== false && !options.silent) {
        const enInput = window.prompt(`「${thai}」＝ ${traditional}\n請輸入英文意思 English（未設定 DeepSeek key，所以未能自動翻譯；可留空）：`, '');
        if (enInput !== null) english = enInput.trim();
    }
    const pronunciation = String(rawEntry.pronunciation || rawEntry.pron || '').trim();
    const category = String(rawEntry.category || '✨ 自訂新字').trim() || '✨ 自訂新字';
    const remark = String(rawEntry.remark || rawEntry.note || '').trim();

    const bankEntry = { thai, english, traditional, pronunciation, category };
    if (remark) bankEntry.remark = remark;

    const localRecord = {
        ...bankEntry,
        addedAt: new Date().toISOString(),
        syncedAt: null
    };

    const localList = getLocalAddedVocabList();
    localList.unshift(localRecord);
    saveLocalAddedVocabList(localList);

    if (typeof vocabularyDataList !== 'undefined' && Array.isArray(vocabularyDataList)) {
        vocabularyDataList.push(bankEntry);
    }
    if (!_vocabBankIndex) buildVocabBankIndex();
    _vocabBankIndex.set(thai, bankEntry);
    if (typeof resetVocabMapCache === 'function') resetVocabMapCache();

    refreshVocabBankUiBadges();
    renderVocabBankModalList();

    const total = typeof vocabularyDataList !== 'undefined' ? vocabularyDataList.length : localList.length;
    if (!options.silent) {
        showVocabBankToast(`✅ 已加入生字庫：「${thai}」＝ ${english ? `${english} / ` : ''}${traditional}${!english && hasAiKey ? '（英文翻譯 AI 補充中…）' : ''}（目前共 ${total.toLocaleString('en-US')} 字）`, 'success');
    }
    if (!english && hasAiKey) {
        queueVocabEnglishBackfill(thai);
    }
    return { status: 'added', item: bankEntry };
}

// =========================================================================
// Bilingual guarantee: every vocab bank word should carry an English meaning
// =========================================================================

function readVocabBankDeepSeekKey() {
    if (typeof readDeepSeekKey === 'function') {
        try {
            const k = readDeepSeekKey();
            if (k) return k;
        } catch (e) {}
    }
    try {
        return String(localStorage.getItem('deepseek_api_key') || '')
            .trim()
            .replace(/^Bearer\s+/i, '')
            .replace(/^["']|["']$/g, '')
            .trim();
    } catch (e) {
        return '';
    }
}

// items: [{ thai, traditional }] -> Map(normalizedThai -> english)
async function aiTranslateVocabToEnglish(items) {
    const seen = new Set();
    const clean = [];
    for (const it of items || []) {
        const thai = normalizeThaiVocabKey(it && (it.thai || it.th));
        if (!thai || seen.has(thai)) continue;
        seen.add(thai);
        clean.push({ thai, zh: String(it.traditional || it.zh || it.meaning || '').trim() });
    }
    const out = new Map();
    if (!clean.length) return out;
    const key = readVocabBankDeepSeekKey();
    if (!key) throw new Error('NO_API_KEY');

    const BATCH = 40;
    for (let start = 0; start < clean.length; start += BATCH) {
        const batch = clean.slice(start, start + BATCH);
        const prompt = `You are a Thai–English lexicographer helping a Hong Kong learner.
For each Thai word, give a concise, natural English meaning (1–6 words) that matches the given Traditional Chinese meaning. For particles or slang, give a short English gloss (e.g. "softening particle", "awesome (slang)").
Return pure JSON only: {"items":[{"thai":"<same Thai>","en":"<English>"}]}
Words:
${JSON.stringify(batch.map(b => ({ thai: b.thai, zh: b.zh })))}`;
        const res = await fetch('https://api.deepseek.com/chat/completions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${key}` },
            body: JSON.stringify({
                model: 'deepseek-flash',
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.2,
                thinking: { type: 'disabled' },
                response_format: { type: 'json_object' }
            })
        });
        if (!res.ok) {
            const errData = await res.json().catch(() => ({}));
            const message = errData.error?.message || `HTTP ${res.status}`;
            if (res.status === 401) throw new Error('BAD_API_KEY');
            throw new Error(`DeepSeek ${res.status}: ${message}`);
        }
        const data = await res.json();
        const text = String(data.choices?.[0]?.message?.content || '').replace(/```json|```/g, '').trim();
        let parsed;
        try {
            parsed = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
        } catch (e) {
            continue;
        }
        const rows = Array.isArray(parsed) ? parsed : (parsed.items || []);
        for (const row of rows) {
            const k = normalizeThaiVocabKey(row && row.thai);
            const en = String(row && (row.en || row.english) || '').trim();
            if (k && en && seen.has(k)) out.set(k, en);
        }
    }
    return out;
}

const _vocabEnglishQueue = new Set();
let _vocabEnglishTimer = null;

function queueVocabEnglishBackfill(thai) {
    const key = normalizeThaiVocabKey(thai);
    if (!key) return;
    _vocabEnglishQueue.add(key);
    clearTimeout(_vocabEnglishTimer);
    _vocabEnglishTimer = setTimeout(flushVocabEnglishBackfill, 500);
}

function applyEnglishToBankWord(thai, english) {
    const entry = hasVocabInBank(thai);
    if (!entry || String(entry.english || '').trim() || !english) return false;
    const res = updateWordInVocabBank({
        thai: entry.thai,
        english,
        traditional: entry.traditional || '',
        pronunciation: entry.pronunciation || '',
        category: entry.category || '',
        remark: entry.remark || ''
    }, { silent: true });
    return res && res.status === 'updated';
}

async function flushVocabEnglishBackfill() {
    const keys = [..._vocabEnglishQueue];
    _vocabEnglishQueue.clear();
    const items = keys
        .map(k => hasVocabInBank(k))
        .filter(e => e && !String(e.english || '').trim());
    if (!items.length) return;
    try {
        const map = await aiTranslateVocabToEnglish(items);
        const done = [];
        for (const e of items) {
            const en = map.get(normalizeThaiVocabKey(e.thai));
            if (en && applyEnglishToBankWord(e.thai, en)) done.push(`「${e.thai}」＝ ${en}`);
        }
        if (done.length) {
            showVocabBankToast(`🌐 已自動補上英文：${done.slice(0, 3).join('、')}${done.length > 3 ? ` 等 ${done.length} 個` : ''}`, 'success');
        }
    } catch (err) {
        const msg = String(err && err.message || err);
        showVocabBankToast(
            msg.includes('KEY')
                ? '⚠️ 未能自動補英文（DeepSeek key 無效）。可之後喺生字庫撳「🌐 AI 補齊英文」。'
                : '⚠️ 英文自動翻譯暫時失敗，可之後喺生字庫撳「🌐 AI 補齊英文」。',
            'warn'
        );
    }
}

function getVocabWordsMissingEnglish() {
    if (typeof vocabularyDataList === 'undefined' || !Array.isArray(vocabularyDataList)) return [];
    return vocabularyDataList.filter(w => w && w.thai && !String(w.english || '').trim());
}

async function backfillMissingEnglishInVocabBank(btn) {
    const missing = getVocabWordsMissingEnglish();
    if (!missing.length) {
        showVocabBankToast('✅ 全部生字都已經有英文意思！', 'success');
        return;
    }
    if (!readVocabBankDeepSeekKey()) {
        showVocabBankToast('⚠️ 請先喺右下角 AI 助理貼上 DeepSeek API Key，先可以自動補英文。', 'warn');
        return;
    }
    const original = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = `⏳ AI 補緊 ${missing.length} 個字嘅英文…`; }
    try {
        const map = await aiTranslateVocabToEnglish(missing);
        let n = 0;
        for (const e of missing) {
            const en = map.get(normalizeThaiVocabKey(e.thai));
            if (en && applyEnglishToBankWord(e.thai, en)) n++;
        }
        showVocabBankToast(`🌐 已補齊 ${n} 個生字嘅英文意思${n ? '（記得去「☁️ GitHub 同步」上傳）' : ''}`, n ? 'success' : 'info');
    } catch (err) {
        showVocabBankToast(`❌ 補英文失敗：${err.message || String(err)}`, 'error');
    } finally {
        if (btn) { btn.disabled = false; btn.textContent = original; }
        refreshVocabBankUiBadges();
    }
}

function removeLocalAddedVocab(thai) {
    const key = normalizeThaiVocabKey(thai);
    if (!key) return;
    const localList = getLocalAddedVocabList();
    const target = localList.find(i => normalizeThaiVocabKey(i.thai) === key);
    if (!target) return;
    if (target.syncedAt) {
        if (!confirm(`「${key}」已標記為同步到 GitHub。呢度只會由本機紀錄移除，唔會刪除 GitHub 檔案，繼續嗎？`)) return;
    } else {
        if (!confirm(`確定要從本機新增生字移除「${key}」嗎？`)) return;
    }

    const nextList = localList.filter(i => normalizeThaiVocabKey(i.thai) !== key);
    saveLocalAddedVocabList(nextList);

    if (!target.syncedAt && typeof vocabularyDataList !== 'undefined' && Array.isArray(vocabularyDataList)) {
        for (let i = vocabularyDataList.length - 1; i >= _vocabBankBaseCount; i--) {
            if (normalizeThaiVocabKey(vocabularyDataList[i].thai) === key) {
                vocabularyDataList.splice(i, 1);
            }
        }
        buildVocabBankIndex();
        if (typeof resetVocabMapCache === 'function') resetVocabMapCache();
    }

    refreshVocabBankUiBadges();
    renderVocabBankModalList();
    showVocabBankToast(`🗑️ 已移除「${key}」`, 'info');
}

function updateWordInVocabBank(rawEntry, options = {}) {
    const thai = normalizeThaiVocabKey(rawEntry && (rawEntry.thai || rawEntry.th));
    if (!thai) {
        showVocabBankToast('⚠️ 請提供要修改嘅泰文詞彙。', 'warn');
        return { status: 'invalid' };
    }
    const existing = hasVocabInBank(thai);
    if (!existing) {
        return addWordToVocabBank(rawEntry, options);
    }

    const traditional = String(rawEntry.traditional || rawEntry.meaning || rawEntry.zh || '').trim();
    if (!traditional) {
        showVocabBankToast('⚠️ 中文意思唔可以留空。', 'warn');
        return { status: 'missing_meaning' };
    }
    const english = rawEntry.english !== undefined || rawEntry.en !== undefined
        ? String(rawEntry.english || rawEntry.en || '').trim()
        : String(existing.english || '').trim();
    const pronunciation = String(rawEntry.pronunciation || rawEntry.pron || '').trim();
    const category = String(rawEntry.category || existing.category || '生字庫').trim() || existing.category || '生字庫';
    const remark = String(rawEntry.remark || rawEntry.note || '').trim();

    // Update live entry in vocabularyDataList
    existing.english = english;
    existing.traditional = traditional;
    existing.pronunciation = pronunciation;
    existing.category = category;
    if (remark) existing.remark = remark;
    else delete existing.remark;

    // If word is still an unsynced newly-added word in LS_VOCAB_BANK_ADDED, update it directly there
    const addedList = getLocalAddedVocabList();
    const unsyncedNew = addedList.find(i => !i.syncedAt && normalizeThaiVocabKey(i.thai) === thai);
    if (unsyncedNew) {
        unsyncedNew.english = english;
        unsyncedNew.traditional = traditional;
        unsyncedNew.pronunciation = pronunciation;
        unsyncedNew.category = category;
        if (remark) unsyncedNew.remark = remark;
        else delete unsyncedNew.remark;
        saveLocalAddedVocabList(addedList);
    } else {
        // Record pending edit to sync back to GitHub vocabulary.js & CSV
        const edits = getLocalEditedVocabList().filter(e => normalizeThaiVocabKey(e.thai) !== thai);
        const editRec = {
            thai,
            english,
            traditional,
            pronunciation,
            category,
            editedAt: new Date().toISOString(),
            syncedAt: null
        };
        if (remark) editRec.remark = remark;
        edits.unshift(editRec);
        saveLocalEditedVocabList(edits);
    }

    // Also refresh SRS & custom vocab metadata if already saved in SRS
    try {
        const srs = JSON.parse(localStorage.getItem('thai_srs') || '{}');
        if (srs && srs[thai]) {
            srs[thai].meaning = traditional;
            srs[thai].english = english;
            srs[thai].pron = pronunciation;
            srs[thai].category = category;
            localStorage.setItem('thai_srs', JSON.stringify(srs));
        }
        const custom = JSON.parse(localStorage.getItem('thai_custom_vocab') || '{}');
        if (custom && custom[thai]) {
            custom[thai].english = english;
            custom[thai].traditional = traditional;
            custom[thai].pronunciation = pronunciation;
            custom[thai].category = category;
            if (remark) custom[thai].remark = remark;
            else delete custom[thai].remark;
            localStorage.setItem('thai_custom_vocab', JSON.stringify(custom));
        }
    } catch (e) {}

    if (typeof resetVocabMapCache === 'function') resetVocabMapCache();
    refreshVocabBankUiBadges();
    renderVocabBankModalList();

    if (!options.silent) {
        showVocabBankToast(`✏️ 已更新生字：「${thai}」＝ ${english ? `${english} / ` : ''}${traditional}（可去「☁️ GitHub 同步」保存至雲端）`, 'success');
    }
    return { status: 'updated', item: existing };
}

function removeLocalEditedVocab(thai) {
    const key = normalizeThaiVocabKey(thai);
    if (!key) return;
    if (!confirm(`確定要取消對「${key}」嘅本機修改嗎？（重新載入會恢復 GitHub 原版）`)) return;
    const next = getLocalEditedVocabList().filter(e => normalizeThaiVocabKey(e.thai) !== key);
    saveLocalEditedVocabList(next);
    refreshVocabBankUiBadges();
    renderVocabBankModalList();
    showVocabBankToast(`↩️ 已取消對「${key}」嘅待同步修改`, 'info');
}

function addWordToSrsOnly(rawEntry, btn) {
    const thai = normalizeThaiVocabKey(rawEntry && (rawEntry.thai || rawEntry.th));
    if (!thai) return false;
    const meaning = String(rawEntry.traditional || rawEntry.meaning || rawEntry.zh || '').trim();
    const english = String(rawEntry.english || rawEntry.en || '').trim();
    const pron = String(rawEntry.pronunciation || rawEntry.pron || '').trim();
    const category = String(rawEntry.category || '💬 AI 對話').trim();

    if (typeof srsAddWord === 'function') {
        srsAddWord(thai, { meaning, english, pron, category });
    } else {
        try {
            const custom = JSON.parse(localStorage.getItem('thai_custom_vocab') || '{}');
            custom[thai] = {
                thai,
                english: english || custom[thai]?.english || '',
                traditional: meaning || custom[thai]?.traditional || '',
                pronunciation: pron || custom[thai]?.pronunciation || '',
                category
            };
            localStorage.setItem('thai_custom_vocab', JSON.stringify(custom));

            const srs = JSON.parse(localStorage.getItem('thai_srs') || '{}');
            const d = new Date();
            const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
            if (!srs[thai]) {
                srs[thai] = { box: 0, due: today, meaning, english, pron, category };
            } else {
                if (!srs[thai].meaning && meaning) srs[thai].meaning = meaning;
                if (!srs[thai].english && english) srs[thai].english = english;
                if (!srs[thai].pron && pron) srs[thai].pron = pron;
            }
            localStorage.setItem('thai_srs', JSON.stringify(srs));
        } catch (e) {
            console.warn('SRS save failed:', e);
        }
    }

    if (btn) {
        btn.textContent = '✓ 已入 SRS';
        btn.disabled = true;
        btn.className = 'px-2 py-0.5 rounded-lg text-[11px] font-bold bg-emerald-100 text-emerald-700 border border-emerald-200';
    }
    showVocabBankToast(`📇 已加入 SRS 重溫：「${thai}」`, 'info');
    return true;
}

function isWordInSrsStore(thai) {
    const key = normalizeThaiVocabKey(thai);
    if (!key) return false;
    try {
        const srs = typeof getSrs === 'function'
            ? getSrs()
            : JSON.parse(localStorage.getItem('thai_srs') || '{}');
        return Boolean(srs && srs[key]);
    } catch (e) {
        return false;
    }
}

// =========================================================================
// AI Chat Reply Vocab Extractor (Thai AI Assistant + Sentence Chat)
// =========================================================================

function looksLikeRomanizedPronunciation(str) {
    const s = String(str || '').trim();
    if (!s) return false;
    if (/[\u4e00-\u9fff\u0E00-\u0E7F]/.test(s)) return false;
    // Matches ASCII Latin, accented Latin diacritics, and IPA symbols (e.g. nák phaa-sǎa-sàat, kə̀ət-càak)
    return /[A-Za-z\u00C0-\u02AF\u1E00-\u1EFF]/.test(s);
}

function extractThaiVocabFromAiText(rawText) {
    const text = String(rawText || '');
    if (!/[\u0E00-\u0E7F]/.test(text)) return [];

    const results = [];
    const seen = new Set();
    const lines = text.split(/\r?\n/);

    const pushCandidate = (thaiRaw, pronRaw, zhRaw) => {
        const thai = normalizeThaiVocabKey(
            String(thaiRaw || '').replace(/^[\s*\-•\d.)(「『"'`]+|[\s*:：\-—–「』"'`.,!?]+$/g, '')
        );
        if (!thai || !/[\u0E00-\u0E7F]/.test(thai)) return;
        // Skip overly long whole sentences (> 26 chars or > 2 spaces)
        if (thai.length > 26 || (thai.match(/\s+/g) || []).length > 2) return;
        if (seen.has(thai)) return;

        let zh = String(zhRaw || '')
            .replace(/[*`]/g, '')
            .replace(/^[\s:：\-—–=＝|｜→]+/, '')
            .replace(/[。；;]+$/, '')
            .trim();

        let pron = String(pronRaw || '')
            .replace(/[*`()（）]/g, '')
            .trim();

        // Guard: if zh is purely romanization/IPA (no CJK) and pron is empty, move it to pron!
        if (zh && looksLikeRomanizedPronunciation(zh)) {
            if (!pron) pron = zh;
            zh = '';
        }

        if (zh.length > 50) zh = zh.slice(0, 50) + '…';

        seen.add(thai);
        results.push({ thai, traditional: zh, pronunciation: pron });
    };

    for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line || !/[\u0E00-\u0E7F]/.test(line)) continue;

        // Pattern 1: bullet or bold Thai word followed by optional (pron with IPA/diacritics) and separator + Chinese meaning
        // e.g. "- **นักภาษาศาสตร์** (nák phaa-sǎa-sàat)：語言學家" or "1. กำลัง (gam-lang) - 正在"
        const m1 = line.match(/^(?:[-*•+]|\d+[.)、])?\s*(?:\*\*|`)?([\u0E00-\u0E7F][\u0E00-\u0E7F\sๆ]{0,22}[\u0E00-\u0E7Fๆ]?)(?:\*\*|`)?\s*(?:[（(]([^（）()\u4e00-\u9fff\u0E00-\u0E7F]{1,48})[）)])?\s*(?:[:：\-—–=＝|｜→]|意思[是為係]?)\s*(.+)$/);
        if (m1) {
            pushCandidate(m1[1], m1[2] || '', m1[3] || '');
            continue;
        }

        // Pattern 2: inline bolded Thai word with parenthetical pron/Chinese and optional trailing meaning
        // e.g. "**ชี้ว่า** (chíi wâa) — 指出" or "**คำ**（意思）"
        const boldRegex = /\*\*([\u0E00-\u0E7F][\u0E00-\u0E7F\sๆ]{0,20})\*\*(?:\s*[（(]([^）)]{1,48})[）)])?(?:\s*(?:[:：\-—–=＝|｜→])\s*([^，。；;\n]{1,45}))?/g;
        let bm;
        while ((bm = boldRegex.exec(line)) !== null) {
            const inside = (bm[2] || '').trim();
            const trailing = (bm[3] || '').trim();
            if (looksLikeRomanizedPronunciation(inside)) {
                pushCandidate(bm[1], inside, trailing);
            } else {
                pushCandidate(bm[1], '', inside || trailing);
            }
        }
    }

    return results.slice(0, 8);
}

function attachAiChatVocabBar(bubbleEl, rawText, sourceCategory = '💬 AI 對話新字') {
    if (!bubbleEl || !rawText) return;
    if (rawText === 'Thinking...' || rawText === '拆解緊…') return;
    const candidates = extractThaiVocabFromAiText(rawText);

    const footer = document.createElement('div');
    footer.className = 'mt-3 pt-2.5 border-t border-slate-200/80 text-xs';

    if (candidates.length > 0) {
        const details = document.createElement('details');
        details.className = 'group';
        const summary = document.createElement('summary');
        summary.className = 'cursor-pointer select-none font-bold text-indigo-700 hover:text-indigo-900 flex items-center justify-between gap-2 list-none';
        summary.innerHTML = `<span>📚 從呢段回覆提取咗 ${candidates.length} 個泰文詞（可獨立加 SRS / 生字庫）</span><span class="text-[10px] text-slate-400 group-open:rotate-180 transition">▼</span>`;
        details.appendChild(summary);

        const list = document.createElement('div');
        list.className = 'mt-2 space-y-1.5';

        candidates.forEach(item => {
            const existsInBank = Boolean(hasVocabInBank(item.thai));
            const existsInSrs = isWordInSrsStore(item.thai);

            const row = document.createElement('div');
            row.className = 'flex items-center justify-between gap-2 bg-slate-50 border border-slate-200/80 rounded-xl px-2.5 py-1.5';

            const info = document.createElement('div');
            info.className = 'min-w-0 flex-1';
            info.innerHTML = `<span class="thai-font font-bold text-slate-900">${escapeVocabBankHtml(item.thai)}</span>` +
                (item.pronunciation ? ` <span class="text-[10px] text-slate-400 font-mono">${escapeVocabBankHtml(item.pronunciation)}</span>` : '') +
                (item.traditional ? `<div class="text-[11px] text-slate-600 truncate">${escapeVocabBankHtml(item.traditional)}</div>` : '');

            const acts = document.createElement('div');
            acts.className = 'flex items-center gap-1 shrink-0';

            const playBtn = document.createElement('button');
            playBtn.type = 'button';
            playBtn.className = 'px-1.5 py-0.5 bg-white border rounded-lg text-[11px] hover:bg-slate-100';
            playBtn.textContent = '🔊';
            playBtn.onclick = () => { if (typeof playAudio === 'function') playAudio(item.thai); };

            const srsBtn = document.createElement('button');
            srsBtn.type = 'button';
            srsBtn.disabled = existsInSrs;
            srsBtn.className = existsInSrs
                ? 'px-2 py-0.5 rounded-lg text-[10px] font-bold bg-emerald-100 text-emerald-700 border border-emerald-200'
                : 'px-2 py-0.5 rounded-lg text-[10px] font-bold bg-amber-500 text-white hover:bg-amber-600 transition';
            srsBtn.textContent = existsInSrs ? '✓ SRS' : '＋SRS';
            srsBtn.onclick = () => addWordToSrsOnly({ ...item, category: sourceCategory }, srsBtn);

            const bankBtn = document.createElement('button');
            bankBtn.type = 'button';
            bankBtn.disabled = existsInBank;
            bankBtn.className = existsInBank
                ? 'px-2 py-0.5 rounded-lg text-[10px] font-bold bg-slate-200 text-slate-500'
                : 'px-2 py-0.5 rounded-lg text-[10px] font-bold bg-indigo-600 text-white hover:bg-indigo-700 transition';
            bankBtn.textContent = existsInBank ? '✓ 庫已有' : '＋生字庫';
            bankBtn.onclick = () => {
                const res = addWordToVocabBank({ ...item, category: sourceCategory });
                if (res.status === 'added' || res.status === 'exists') {
                    bankBtn.textContent = res.status === 'added' ? '✓ 已入庫' : '✓ 庫已有';
                    bankBtn.disabled = true;
                    bankBtn.className = 'px-2 py-0.5 rounded-lg text-[10px] font-bold bg-emerald-100 text-emerald-700 border border-emerald-200';
                }
            };

            acts.appendChild(playBtn);
            acts.appendChild(srsBtn);
            acts.appendChild(bankBtn);
            row.appendChild(info);
            row.appendChild(acts);
            list.appendChild(row);
        });

        const manualRow = document.createElement('div');
        manualRow.className = 'pt-1 text-right';
        const manualBtn = document.createElement('button');
        manualBtn.type = 'button';
        manualBtn.className = 'text-[11px] font-bold text-indigo-600 hover:underline';
        manualBtn.textContent = '➕ 手動加入其他詞到生字庫';
        manualBtn.onclick = () => openVocabBankModal('add', { category: sourceCategory });
        manualRow.appendChild(manualBtn);
        list.appendChild(manualRow);

        details.appendChild(list);
        footer.appendChild(details);
    } else {
        const manualBtn = document.createElement('button');
        manualBtn.type = 'button';
        manualBtn.className = 'text-[11px] font-bold text-indigo-600 hover:text-indigo-800 hover:underline';
        manualBtn.textContent = '📚 手動記低新詞到生字庫';
        manualBtn.onclick = () => openVocabBankModal('add', { category: sourceCategory });
        footer.appendChild(manualBtn);
    }

    bubbleEl.appendChild(footer);
}

// =========================================================================
// CSV Export (Exact 20261201.csv format: 標題,Remark,中文/英文意思)
// =========================================================================

function csvEscapeCell(value) {
    const str = String(value ?? '');
    if (/[",\r\n]/.test(str)) {
        return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
}

function formatCsvMeaningCell(item) {
    const en = String(item && item.english || '').trim();
    const zh = String(item && item.traditional || '').trim();
    if (en && zh && en.toLowerCase() !== zh.toLowerCase()) {
        return `${en} / ${zh}`;
    }
    return zh || en;
}

function buildCsvRowsFromEntries(entries) {
    return entries.map(item => {
        const remarkText = item.remark
            ? item.remark
            : (item.pronunciation ? `讀 ${item.pronunciation}` : '');
        return [
            csvEscapeCell(item.thai || ''),
            csvEscapeCell(remarkText),
            csvEscapeCell(formatCsvMeaningCell(item))
        ].join(',');
    });
}

function exportVocabBankCsv(onlyNew = false) {
    const entries = onlyNew
        ? getLocalAddedVocabList()
        : (typeof vocabularyDataList !== 'undefined' ? vocabularyDataList : getLocalAddedVocabList());

    if (!entries.length) {
        showVocabBankToast(onlyNew ? '⚠️ 目前未有新增生字可以匯出。' : '⚠️ 生字庫為空。', 'warn');
        return;
    }

    const header = '標題,Remark,中文/英文意思';
    const rows = buildCsvRowsFromEntries(entries);
    const csvContent = '\uFEFF' + [header, ...rows].join('\r\n') + '\r\n';

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStr = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = onlyNew ? `thai_vocab_new_${dateStr}.csv` : `thai_vocab_full_${dateStr}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showVocabBankToast(`📥 已匯出 ${entries.length.toLocaleString('en-US')} 個生字（含中英對照 CSV）`, 'success');
}

// =========================================================================
// GitHub Sync (Option B: Git Data API — Atomic Single Commit, >1MB Safe)
// =========================================================================

function decodeBase64Utf8(base64Str) {
    const cleaned = String(base64Str || '').replace(/\s+/g, '');
    const binary = atob(cleaned);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder('utf-8').decode(bytes);
}

function encodeUtf8Base64(text) {
    const bytes = new TextEncoder().encode(String(text || ''));
    let binary = '';
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
        binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
    }
    return btoa(binary);
}

async function ghApiFetch(url, token, options = {}) {
    const headers = {
        'Accept': 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(options.headers || {})
    };
    const res = await fetch(url, {
        cache: 'no-store',
        ...options,
        headers
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
        const msg = data.message || `HTTP ${res.status}`;
        if (res.status === 401) throw new Error('GitHub Token 無效或已過期，請重新檢查 Fine-grained Token。');
        if (res.status === 403) throw new Error(`權限不足或 API 限流（${msg}），請確認 Token 具備該 repo 嘅 Contents: Read and write 權限。`);
        if (res.status === 404) throw new Error(`搵唔到目標 repo 或分支（${msg}），請檢查 Owner / Repo / Branch 名稱。`);
        throw new Error(`GitHub API 錯誤 (${res.status})：${msg}`);
    }
    return data;
}

function serializeVocabularyJs(entries) {
    const lines = entries.map(e => {
        const obj = {
            thai: e.thai || '',
            english: e.english || '',
            traditional: e.traditional || '',
            pronunciation: e.pronunciation || '',
            category: e.category || '生字庫'
        };
        if (e.remark && String(e.remark).trim()) {
            obj.remark = String(e.remark).trim();
        }
        return '    ' + JSON.stringify(obj);
    });
    return `const vocabularyDataList = [\n${lines.join(',\n')}\n];\n`;
}

function applyRemoteVocabEntries(remoteEntries) {
    if (typeof vocabularyDataList === 'undefined' || !Array.isArray(vocabularyDataList)) return 0;
    const prevKeys = new Set(vocabularyDataList.map(w => normalizeThaiVocabKey(w.thai)));
    let newlyPulled = 0;

    vocabularyDataList.length = 0;
    for (const item of remoteEntries) {
        if (!item || !item.thai) continue;
        const key = normalizeThaiVocabKey(item.thai);
        if (key && !prevKeys.has(key)) newlyPulled++;
        vocabularyDataList.push(item);
    }
    snapshotBaseVocabKeys();
    mergeLocalAddedIntoVocabBank();
    refreshVocabBankUiBadges();
    renderVocabBankModalList();
    return newlyPulled;
}

async function syncVocabBankToGitHub() {
    const statusEl = document.getElementById('vb-sync-status');
    const syncBtn = document.getElementById('vb-sync-now-btn');

    const owner = document.getElementById('vb-gh-owner')?.value.trim() || 'henryma26';
    const repo = document.getElementById('vb-gh-repo')?.value.trim() || 'thaistudy';
    const branch = document.getElementById('vb-gh-branch')?.value.trim() || 'main';
    const token = document.getElementById('vb-gh-token')?.value.trim() || '';

    const cfg = saveVocabGitHubConfig({ owner, repo, branch, token });

    const setStatus = (html, tone = 'info') => {
        if (!statusEl) return;
        statusEl.classList.remove('hidden');
        const cls = tone === 'success'
            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
            : tone === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-800'
                : tone === 'warn'
                    ? 'bg-amber-50 border-amber-200 text-amber-800'
                    : 'bg-sky-50 border-sky-200 text-sky-800';
        statusEl.className = `p-3.5 rounded-2xl border text-xs leading-relaxed ${cls}`;
        statusEl.innerHTML = html;
    };

    if (!cfg.token) {
        setStatus('⚠️ 請先貼上 GitHub Fine-grained Personal Access Token（需開啟此 repo 嘅 <b>Contents: Read and write</b> 權限）。', 'warn');
        return;
    }

    const localList = getLocalAddedVocabList();
    const localEdits = getLocalEditedVocabList();

    if (syncBtn) {
        syncBtn.disabled = true;
        syncBtn.textContent = '⏳ 正在連線 GitHub 雙向查重並同步…';
    }

    const baseApi = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}`;

    try {
        setStatus(`⏳ 步驟 1/4：讀取 GitHub <code>${escapeVocabBankHtml(cfg.owner)}/${escapeVocabBankHtml(cfg.repo)}</code> (${escapeVocabBankHtml(cfg.branch)}) 最新版本…`);

        const refData = await ghApiFetch(`${baseApi}/git/ref/heads/${encodeURIComponent(cfg.branch)}`, cfg.token);
        const latestCommitSha = refData.object.sha;

        const commitData = await ghApiFetch(`${baseApi}/git/commits/${latestCommitSha}`, cfg.token);
        const baseTreeSha = commitData.tree.sha;

        const treeData = await ghApiFetch(`${baseApi}/git/trees/${baseTreeSha}`, cfg.token);
        const vocabNode = (treeData.tree || []).find(n => n.path === 'vocabulary.js');
        const csvNode = (treeData.tree || []).find(n => n.path === '20261214.csv')
            || (treeData.tree || []).find(n => n.path === '20261211.csv')
            || (treeData.tree || []).find(n => n.path === '20261201.csv');
        if (!vocabNode) {
            throw new Error('喺 GitHub repo 根目錄搵唔到 vocabulary.js。');
        }

        setStatus('⏳ 步驟 2/4：下載遠端 vocabulary.js 並逐一比對所有本機新增與修改…');
        const vocabBlob = await ghApiFetch(`${baseApi}/git/blobs/${vocabNode.sha}`, cfg.token);
        const remoteVocabText = decodeBase64Utf8(vocabBlob.content);
        const startIdx = remoteVocabText.indexOf('[');
        const endIdx = remoteVocabText.lastIndexOf(']');
        if (startIdx === -1 || endIdx === -1) {
            throw new Error('無法解析遠端 vocabulary.js 陣列格式。');
        }
        const remoteEntries = JSON.parse(remoteVocabText.slice(startIdx, endIdx + 1));

        const remoteMap = new Map();
        for (const e of remoteEntries) {
            const k = normalizeThaiVocabKey(e.thai);
            if (k && !remoteMap.has(k)) remoteMap.set(k, e);
        }

        // Apply any pending local edits onto remoteEntries
        const appliedEdits = [];
        for (const ed of localEdits) {
            if (ed.syncedAt) continue;
            const key = normalizeThaiVocabKey(ed.thai);
            if (!key) continue;
            const target = remoteMap.get(key);
            if (!target) continue;
            if (!entriesMatchVocabFields(target, ed)) {
                if (ed.english !== undefined) {
                    target.english = String(ed.english || '').trim();
                }
                target.traditional = String(ed.traditional || '').trim();
                target.pronunciation = String(ed.pronunciation || '').trim();
                target.category = String(ed.category || target.category || '生字庫').trim();
                if (ed.remark && String(ed.remark).trim()) target.remark = String(ed.remark).trim();
                else delete target.remark;
                appliedEdits.push(target);
            }
        }

        const toAppend = [];
        const skippedDups = [];

        // Check ALL local added words against remote GitHub (never blindly trust local syncedAt!)
        for (const item of [...localList].reverse()) {
            const key = normalizeThaiVocabKey(item.thai);
            if (!key) continue;
            if (remoteMap.has(key)) {
                skippedDups.push(key);
            } else {
                const cleanEntry = {
                    thai: key,
                    english: String(item.english || '').trim(),
                    traditional: String(item.traditional || '').trim(),
                    pronunciation: String(item.pronunciation || '').trim(),
                    category: String(item.category || '✨ 自訂新字').trim() || '✨ 自訂新字'
                };
                if (item.remark && String(item.remark).trim()) {
                    cleanEntry.remark = String(item.remark).trim();
                }
                remoteMap.set(key, cleanEntry);
                toAppend.push(cleanEntry);
            }
        }

        // Before committing, auto-fill any newly added words that are still missing English
        const missingEnForSync = toAppend.filter(w => !w.english);
        if (missingEnForSync.length && readVocabBankDeepSeekKey()) {
            try {
                setStatus(`⏳ 步驟 2.5/4：正在用 AI 自動補齊 ${missingEnForSync.length} 個新字嘅英文翻譯…`);
                const enMap = await aiTranslateVocabToEnglish(missingEnForSync);
                for (const entry of missingEnForSync) {
                    const en = enMap.get(normalizeThaiVocabKey(entry.thai));
                    if (en) {
                        entry.english = en;
                        const localItem = localList.find(i => normalizeThaiVocabKey(i.thai) === normalizeThaiVocabKey(entry.thai));
                        if (localItem) localItem.english = en;
                    }
                }
            } catch (enErr) {
                console.warn('Pre-sync English backfill skipped:', enErr && enErr.message);
            }
        }

        const nowIso = new Date().toISOString();
        if (!toAppend.length && !appliedEdits.length) {
            localList.forEach(item => { item.syncedAt = item.syncedAt || nowIso; });
            localEdits.forEach(item => { item.syncedAt = item.syncedAt || nowIso; });
            saveLocalAddedVocabList(localList);
            saveLocalEditedVocabList(localEdits);
            const pulled = applyRemoteVocabEntries(remoteEntries);
            setStatus(
                `✅ <b>雙向檢查完成！</b> GitHub 遠端已經同本機完全一致（共 <b>${remoteEntries.length.toLocaleString('en-US')}</b> 字${pulled > 0 ? `，並已即時拉取其他裝置更新嘅 <b>${pulled}</b> 個字` : ''}），無需建立新 commit。`,
                'success'
            );
            return;
        }

        const mergedRemoteEntries = [...remoteEntries, ...toAppend];
        const newVocabJsContent = serializeVocabularyJs(mergedRemoteEntries);

        const treeUpdates = [];
        const actionDesc = [
            toAppend.length ? `新增 ${toAppend.length} 字` : '',
            appliedEdits.length ? `更新 ${appliedEdits.length} 字` : ''
        ].filter(Boolean).join(' ＋ ');

        setStatus(`⏳ 步驟 3/4：上傳變更（${actionDesc}，更新 vocabulary.js${csvNode ? ` ＋ ${csvNode.path}` : ''}）…`);
        const newVocabBlob = await ghApiFetch(`${baseApi}/git/blobs`, cfg.token, {
            method: 'POST',
            body: JSON.stringify({ content: encodeUtf8Base64(newVocabJsContent), encoding: 'base64' })
        });
        treeUpdates.push({
            path: 'vocabulary.js',
            mode: '100644',
            type: 'blob',
            sha: newVocabBlob.sha
        });

        // Also keep latest CSV in sync (update edited rows in-place + append new rows)
        if (csvNode) {
            const csvBlob = await ghApiFetch(`${baseApi}/git/blobs/${csvNode.sha}`, cfg.token);
            let remoteCsvText = decodeBase64Utf8(csvBlob.content);
            if (appliedEdits.length) {
                const editCsvMap = new Map(appliedEdits.map(e => [normalizeThaiVocabKey(e.thai), buildCsvRowsFromEntries([e])[0]]));
                const eol = remoteCsvText.includes('\r\n') ? '\r\n' : '\n';
                const csvLines = remoteCsvText.split(/\r?\n/);
                for (let li = 1; li < csvLines.length; li++) {
                    const rawLine = csvLines[li];
                    if (!rawLine) continue;
                    const firstCol = rawLine.startsWith('"')
                        ? rawLine.slice(1, rawLine.indexOf('"', 1))
                        : rawLine.split(',')[0];
                    const normKey = normalizeThaiVocabKey(firstCol);
                    if (editCsvMap.has(normKey)) {
                        csvLines[li] = editCsvMap.get(normKey);
                    }
                }
                remoteCsvText = csvLines.join(eol);
            }
            let newCsvContent = remoteCsvText;
            if (toAppend.length) {
                const sep = newCsvContent.endsWith('\n') ? '' : '\r\n';
                newCsvContent = newCsvContent + sep + buildCsvRowsFromEntries(toAppend).join('\r\n') + '\r\n';
            }
            const newCsvBlob = await ghApiFetch(`${baseApi}/git/blobs`, cfg.token, {
                method: 'POST',
                body: JSON.stringify({ content: encodeUtf8Base64(newCsvContent), encoding: 'base64' })
            });
            treeUpdates.push({
                path: csvNode.path,
                mode: '100644',
                type: 'blob',
                sha: newCsvBlob.sha
            });
        }

        setStatus('⏳ 步驟 4/4：寫入 Git Commit 並更新分支…');
        const newTree = await ghApiFetch(`${baseApi}/git/trees`, cfg.token, {
            method: 'POST',
            body: JSON.stringify({ base_tree: baseTreeSha, tree: treeUpdates })
        });

        const sampleWords = [...toAppend, ...appliedEdits].slice(0, 3).map(w => w.thai).join(', ');
        const commitParts = [];
        if (toAppend.length) commitParts.push(`Add ${toAppend.length}`);
        if (appliedEdits.length) commitParts.push(`Update ${appliedEdits.length}`);
        const commitMsg = `${commitParts.join(' & ')} Thai vocab words (${sampleWords}${(toAppend.length + appliedEdits.length) > 3 ? '...' : ''})`;
        const newCommit = await ghApiFetch(`${baseApi}/git/commits`, cfg.token, {
            method: 'POST',
            body: JSON.stringify({
                message: commitMsg,
                tree: newTree.sha,
                parents: [latestCommitSha]
            })
        });

        await ghApiFetch(`${baseApi}/git/refs/heads/${encodeURIComponent(cfg.branch)}`, cfg.token, {
            method: 'PATCH',
            body: JSON.stringify({ sha: newCommit.sha, force: false })
        });

        localList.forEach(item => { item.syncedAt = nowIso; });
        localEdits.forEach(item => { item.syncedAt = nowIso; });
        saveLocalAddedVocabList(localList);
        saveLocalEditedVocabList(localEdits);
        applyRemoteVocabEntries(mergedRemoteEntries);

        const commitUrl = `https://github.com/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/commit/${newCommit.sha}`;
        setStatus(
            `✅ <b>同步成功！</b> 已${actionDesc}到 GitHub（總字庫達 <b>${mergedRemoteEntries.length.toLocaleString('en-US')}</b> 字${skippedDups.length ? `，另自動略過 ${skippedDups.length} 個已存在字` : ''}）。<br>` +
            `已同步更新 <code>vocabulary.js</code>${csvNode ? ` 及 <code>${csvNode.path}</code>` : ''} · ` +
            `<a href="${commitUrl}" target="_blank" rel="noopener" class="underline font-bold">查看 Commit (${newCommit.sha.slice(0, 7)}) ↗</a>`,
            'success'
        );
        showVocabBankToast(`☁️ 已同步（${actionDesc}）到 GitHub！`, 'success');
    } catch (err) {
        setStatus(`❌ 同步失敗：${escapeVocabBankHtml(err.message || String(err))}`, 'error');
    } finally {
        if (syncBtn) {
            syncBtn.disabled = false;
            syncBtn.textContent = '☁️ 上傳待同步新字至 GitHub';
        }
    }
}

async function pullLatestVocabFromGitHub(silent = false) {
    if (typeof vocabularyDataList === 'undefined' || !Array.isArray(vocabularyDataList)) return 0;
    const cfg = getVocabGitHubConfig();
    const pullBtn = document.getElementById('vb-pull-now-btn');
    if (!silent && pullBtn) {
        pullBtn.disabled = true;
        pullBtn.textContent = '⏳ 正在從 GitHub 拉取最新生字庫…';
    }

    try {
        let remoteText = '';
        // Prefer GitHub Git Data API (zero CDN delay; works with PAT or unauthenticated for public repos)
        try {
            const baseApi = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}`;
            const refData = await ghApiFetch(`${baseApi}/git/ref/heads/${encodeURIComponent(cfg.branch)}`, cfg.token || '');
            const commitData = await ghApiFetch(`${baseApi}/git/commits/${refData.object.sha}`, cfg.token || '');
            const treeData = await ghApiFetch(`${baseApi}/git/trees/${commitData.tree.sha}`, cfg.token || '');
            const vocabNode = (treeData.tree || []).find(n => n.path === 'vocabulary.js');
            if (vocabNode) {
                const blob = await ghApiFetch(`${baseApi}/git/blobs/${vocabNode.sha}`, cfg.token || '');
                remoteText = decodeBase64Utf8(blob.content);
            }
        } catch (apiErr) {
            console.warn('GitHub API pull fallback to raw:', apiErr.message);
        }

        // Fallback: raw.githubusercontent.com with cache-buster
        if (!remoteText) {
            const rawUrl = `https://raw.githubusercontent.com/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/${encodeURIComponent(cfg.branch)}/vocabulary.js?t=${Date.now()}`;
            const res = await fetch(rawUrl, { cache: 'no-store' });
            if (!res.ok) throw new Error(`無法下載遠端 vocabulary.js (HTTP ${res.status})`);
            remoteText = await res.text();
        }

        const startIdx = remoteText.indexOf('[');
        const endIdx = remoteText.lastIndexOf(']');
        if (startIdx === -1 || endIdx === -1) throw new Error('遠端 vocabulary.js 格式無效');
        const remoteEntries = JSON.parse(remoteText.slice(startIdx, endIdx + 1));
        if (!Array.isArray(remoteEntries) || !remoteEntries.length) return 0;

        const newlyPulled = applyRemoteVocabEntries(remoteEntries);

        if (!silent) {
            if (newlyPulled > 0) {
                showVocabBankToast(`✅ 已從 GitHub 拉取 ${newlyPulled} 個最新生字（目前共 ${vocabularyDataList.length.toLocaleString('en-US')} 字）`, 'success');
            } else {
                showVocabBankToast(`✅ 已經係 GitHub 最新版本（共 ${vocabularyDataList.length.toLocaleString('en-US')} 字）`, 'info');
            }
        } else if (newlyPulled > 0) {
            showVocabBankToast(`☁️ 已自動同步 GitHub 最新 ${newlyPulled} 個生字（共 ${vocabularyDataList.length.toLocaleString('en-US')} 字）`, 'success');
        }
        return newlyPulled;
    } catch (err) {
        if (!silent) {
            showVocabBankToast(`❌ 拉取失敗：${err.message || String(err)}`, 'error');
        }
        return 0;
    } finally {
        if (!silent && pullBtn) {
            pullBtn.disabled = false;
            pullBtn.textContent = '🔄 從 GitHub 拉取最新字庫';
        }
    }
}

// =========================================================================
// Self-Contained Vocabulary Bank Management Modal
// =========================================================================

function ensureVocabBankModal() {
    if (document.getElementById('vocab-bank-modal')) return;
    const modal = document.createElement('div');
    modal.id = 'vocab-bank-modal';
    modal.className = 'hidden fixed inset-0 z-[80] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4';
    modal.onclick = (e) => { if (e.target === modal) closeVocabBankModal(); };

    modal.innerHTML = `
        <div class="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border overflow-hidden flex flex-col max-h-[90vh]">
            <div class="px-6 py-4 bg-gradient-to-r from-indigo-700 to-violet-800 text-white flex items-center justify-between gap-3">
                <div>
                    <h3 class="font-black text-lg flex items-center gap-2">📚 生字庫管理與 GitHub 同步</h3>
                    <p class="text-[11px] text-indigo-100 mt-0.5">新增生字自動去重 · 即時套用到 Multiple Choice、查詞彈窗及 SRS 搜尋</p>
                </div>
                <button type="button" onclick="closeVocabBankModal()" class="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center font-bold">✕</button>
            </div>

            <!-- Stats Strip -->
            <div class="grid grid-cols-3 gap-2 px-6 py-3 bg-slate-50 border-b text-center">
                <div class="bg-white rounded-xl border py-2 px-2">
                    <div class="text-lg font-black text-indigo-700 vocab-bank-total-count">--</div>
                    <div class="text-[10px] font-bold text-slate-400">總生字庫</div>
                </div>
                <div class="bg-white rounded-xl border py-2 px-2">
                    <div class="text-lg font-black text-emerald-600 vocab-bank-added-count">0</div>
                    <div class="text-[10px] font-bold text-slate-400">網頁擴充生字（雲端＋本機）</div>
                </div>
                <div class="bg-white rounded-xl border py-2 px-2">
                    <div class="text-lg font-black text-amber-600 vocab-bank-unsynced-count">0</div>
                    <div class="text-[10px] font-bold text-slate-400">待同步 GitHub</div>
                </div>
            </div>

            <!-- Tabs -->
            <div class="px-6 pt-3 pb-2 border-b flex flex-wrap gap-2 bg-white">
                <button type="button" data-vbtab="add" onclick="switchVocabBankTab('add')" class="vb-tab-btn px-3.5 py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white">➕ 新增 / ✏️ 編輯生字</button>
                <button type="button" data-vbtab="list" onclick="switchVocabBankTab('list')" class="vb-tab-btn px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 text-slate-600 hover:bg-slate-200">📋 搜尋編輯 / 雲端清單 & CSV</button>
                <button type="button" data-vbtab="sync" onclick="switchVocabBankTab('sync')" class="vb-tab-btn px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 text-slate-600 hover:bg-slate-200">☁️ GitHub 同步</button>
            </div>

            <!-- Body -->
            <div class="p-6 overflow-y-auto flex-1 space-y-4">
                <!-- Tab 1: Manual Add / Edit Existing Word -->
                <div id="vb-panel-add" class="space-y-3.5">
                    <div id="vb-edit-banner" class="hidden flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-indigo-50 border border-indigo-200 text-xs text-indigo-900">
                        <span id="vb-edit-banner-text" class="font-bold">✏️ 正在編輯現有生字</span>
                        <button type="button" onclick="cancelVocabEditMode()" class="px-2.5 py-1 rounded-lg bg-white border border-indigo-200 text-indigo-700 font-bold hover:bg-indigo-100">取消編輯</button>
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-slate-600 mb-1">泰文詞彙（必填）</label>
                        <input id="vb-add-thai" type="text" oninput="checkVocabBankDuplicateLive()" placeholder="例：ตัวตึง、ขอใบเสนอราคา…" class="w-full p-3 border-2 border-slate-200 rounded-xl thai-font text-lg outline-none focus:border-indigo-500">
                        <div id="vb-dup-indicator" class="hidden mt-1.5 text-xs font-bold px-3 py-2 rounded-xl"></div>
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label class="block text-xs font-bold text-slate-600 mb-1">中文意思（必填）</label>
                            <input id="vb-add-zh" type="text" placeholder="例：大佬、狠角色" class="w-full p-2.5 border rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-400">
                        </div>
                        <div>
                            <label class="block text-xs font-bold text-slate-600 mb-1">英文意思 English（留空時 AI 自動補譯）</label>
                            <input id="vb-add-en" type="text" placeholder="例：heavy hitter, boss" class="w-full p-2.5 border rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-400">
                        </div>
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label class="block text-xs font-bold text-slate-600 mb-1">羅馬拼音（可選）</label>
                            <input id="vb-add-pron" type="text" placeholder="例：dtua dteung" class="w-full p-2.5 border rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-400">
                        </div>
                        <div>
                            <label class="block text-xs font-bold text-slate-600 mb-1">詞彙類別</label>
                            <select id="vb-add-cat" class="w-full p-2.5 border rounded-xl text-sm bg-white outline-none focus:ring-2 focus:ring-indigo-400">
                                <option value="✨ 自訂新字">✨ 自訂新字</option>
                                <option value="🎓 CU-TFL 正式詞彙">🎓 CU-TFL 正式詞彙</option>
                                <option value="📰 新聞新字">📰 新聞新字</option>
                                <option value="💬 AI 對話新字">💬 AI 對話新字</option>
                                <option value="🇹🇭 泰語拍檔潮語">🇹🇭 泰語拍檔潮語</option>
                                <option value="20261211 新字">20261211 新字</option>
                                <option value="20261201 新字">20261201 新字</option>
                                <option value="生字庫">生字庫</option>
                            </select>
                        </div>
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-slate-600 mb-1">個人筆記 / 用法 Remark（可選）</label>
                        <input id="vb-add-remark" type="text" placeholder="例：口語常用，形容好勁嘅人" class="w-full p-2.5 border rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-400">
                    </div>
                    <div class="flex flex-wrap gap-2 pt-2">
                        <button type="button" id="vb-add-bank-btn" onclick="submitManualVocabBankAdd()" class="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-black transition">＋ 加入生字庫（自動查重）</button>
                        <button type="button" onclick="submitManualVocabSrsAdd()" class="px-4 py-3 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-sm font-bold transition">＋ 另加 SRS</button>
                    </div>
                </div>

                <!-- Tab 2: Search All Vocab + Pending Additions/Edits + Cloud Synced List & CSV Export -->
                <div id="vb-panel-list" class="hidden space-y-4">
                    <div class="bg-indigo-50/60 border border-indigo-200 rounded-2xl p-3.5 space-y-2">
                        <label class="block text-xs font-black text-indigo-900">🔍 搜尋總生字庫並修改任何字（中文／英文／泰文／拼音）</label>
                        <input id="vb-search-edit" type="text" oninput="renderVocabBankSearchResults()" placeholder="輸入泰文、中文、英文或拼音（例：ชี้ว่า、語言、trust、nák…）即搵即按 ✏️ 修改" class="w-full p-2.5 bg-white border border-indigo-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-400">
                        <div id="vb-search-results" class="hidden space-y-1.5 max-h-56 overflow-y-auto pt-1"></div>
                    </div>

                    <div class="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border rounded-2xl p-3.5">
                        <div class="text-xs text-slate-600">撳任何生字旁邊嘅 <b>✏️</b> 即可修改中英文意思、拼音或筆記；匯出 CSV 會自動包含「英文 / 中文」對照</div>
                        <div class="flex flex-wrap gap-2">
                            <button type="button" id="vb-pull-now-btn" onclick="pullLatestVocabFromGitHub(false)" class="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition">🔄 從 GitHub 拉取最新字庫</button>
                            <button type="button" onclick="backfillMissingEnglishInVocabBank(this)" class="px-3 py-1.5 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold transition">🌐 AI 補齊英文</button>
                            <button type="button" onclick="exportVocabBankCsv(true)" class="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition">📥 匯出本機新增 (CSV)</button>
                            <button type="button" onclick="exportVocabBankCsv(false)" class="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold transition">📦 匯出完整字庫 (CSV)</button>
                        </div>
                    </div>
                    <div id="vb-added-list" class="space-y-2"></div>
                </div>

                <!-- Tab 3: GitHub Direct Sync -->
                <div id="vb-panel-sync" class="hidden space-y-4">
                    <div class="p-4 bg-indigo-50/70 border border-indigo-200 rounded-2xl text-xs text-indigo-950 space-y-1.5 leading-relaxed">
                        <div class="font-black text-indigo-900">☁️ 點樣設定 GitHub 自動同步（只需設一次，約 1 分鐘）：</div>
                        <ol class="list-decimal pl-5 space-y-1">
                            <li>去 GitHub → <b>Settings</b> → <b>Developer settings</b> → <b>Personal access tokens</b> → <b>Fine-grained tokens</b> → <b>Generate new token</b>。</li>
                            <li>Repository access 揀 <b>Only select repositories</b> → 只揀 <code>henryma26/thaistudy</code>（最安全）。</li>
                            <li>Permissions → Repository permissions → <b>Contents</b> 設為 <b>Read and write</b>。</li>
                            <li>貼條 Token 落下面（只存喺你自己瀏覽器，唔會外洩），撳「立即同步」就會自動去重並將所有<b>新增同修改</b>寫入 <code>vocabulary.js</code> ＋ 最新 CSV！</li>
                        </ol>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                            <label class="block text-[11px] font-bold text-slate-500 mb-1">GitHub Owner</label>
                            <input id="vb-gh-owner" type="text" class="w-full p-2.5 border rounded-xl text-sm font-mono">
                        </div>
                        <div>
                            <label class="block text-[11px] font-bold text-slate-500 mb-1">Repository</label>
                            <input id="vb-gh-repo" type="text" class="w-full p-2.5 border rounded-xl text-sm font-mono">
                        </div>
                        <div>
                            <label class="block text-[11px] font-bold text-slate-500 mb-1">Branch</label>
                            <input id="vb-gh-branch" type="text" class="w-full p-2.5 border rounded-xl text-sm font-mono">
                        </div>
                    </div>

                    <div>
                        <label class="block text-[11px] font-bold text-slate-500 mb-1">GitHub Fine-grained PAT（只存本機瀏覽器）</label>
                        <div class="flex gap-2">
                            <input id="vb-gh-token" type="password" placeholder="github_pat_..." class="flex-1 p-2.5 border rounded-xl text-sm font-mono outline-none focus:ring-2 focus:ring-indigo-400">
                            <button type="button" onclick="saveVocabGitHubTokenOnly()" class="px-4 py-2.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold">儲存設定</button>
                        </div>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <button type="button" id="vb-sync-now-btn" onclick="syncVocabBankToGitHub()" class="py-3.5 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white rounded-2xl font-black text-sm shadow-md transition">
                            ☁️ 上傳待同步新增／修改至 GitHub
                        </button>
                        <button type="button" onclick="pullLatestVocabFromGitHub(false)" class="py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-black text-sm shadow-md transition">
                            🔄 從 GitHub 拉取最新字庫
                        </button>
                    </div>

                    <div id="vb-sync-status" class="hidden"></div>
                </div>
            </div>
        </div>`;

    document.body.appendChild(modal);
}

function openVocabBankModal(initialTab = 'add', prefill = null) {
    ensureVocabBankModal();
    const modal = document.getElementById('vocab-bank-modal');
    if (!modal) return;

    cancelVocabEditMode(true);

    const cfg = getVocabGitHubConfig();
    const oEl = document.getElementById('vb-gh-owner');
    const rEl = document.getElementById('vb-gh-repo');
    const bEl = document.getElementById('vb-gh-branch');
    const tEl = document.getElementById('vb-gh-token');
    if (oEl) oEl.value = cfg.owner;
    if (rEl) rEl.value = cfg.repo;
    if (bEl) bEl.value = cfg.branch;
    if (tEl) tEl.value = cfg.token;

    if (prefill) {
        if (prefill.thai !== undefined && document.getElementById('vb-add-thai')) {
            document.getElementById('vb-add-thai').value = prefill.thai;
        }
        if (prefill.traditional !== undefined && document.getElementById('vb-add-zh')) {
            document.getElementById('vb-add-zh').value = prefill.traditional;
        }
        if (prefill.english !== undefined && document.getElementById('vb-add-en')) {
            document.getElementById('vb-add-en').value = prefill.english;
        }
        if (prefill.pronunciation !== undefined && document.getElementById('vb-add-pron')) {
            document.getElementById('vb-add-pron').value = prefill.pronunciation;
        }
        if (prefill.category && document.getElementById('vb-add-cat')) {
            const sel = document.getElementById('vb-add-cat');
            if ([...sel.options].some(o => o.value === prefill.category)) sel.value = prefill.category;
        }
    }

    refreshVocabBankUiBadges();
    renderVocabBankModalList();
    checkVocabBankDuplicateLive();
    switchVocabBankTab(initialTab);
    modal.classList.remove('hidden');
}

function closeVocabBankModal() {
    document.getElementById('vocab-bank-modal')?.classList.add('hidden');
}

function switchVocabBankTab(tab) {
    ['add', 'list', 'sync'].forEach(t => {
        document.getElementById(`vb-panel-${t}`)?.classList.toggle('hidden', t !== tab);
    });
    document.querySelectorAll('.vb-tab-btn').forEach(btn => {
        const active = btn.dataset.vbtab === tab;
        btn.className = active
            ? 'vb-tab-btn px-3.5 py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white'
            : 'vb-tab-btn px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 text-slate-600 hover:bg-slate-200';
    });
    if (tab === 'list') {
        renderVocabBankModalList();
        renderVocabBankSearchResults();
    }
}

function loadWordIntoVocabEditForm(thai) {
    const existing = hasVocabInBank(thai);
    if (!existing) return;
    _vocabBankEditingKey = normalizeThaiVocabKey(existing.thai);

    const thaiEl = document.getElementById('vb-add-thai');
    const zhEl = document.getElementById('vb-add-zh');
    const enEl = document.getElementById('vb-add-en');
    const pronEl = document.getElementById('vb-add-pron');
    const catEl = document.getElementById('vb-add-cat');
    const remarkEl = document.getElementById('vb-add-remark');
    const banner = document.getElementById('vb-edit-banner');
    const bannerTxt = document.getElementById('vb-edit-banner-text');
    const addBtn = document.getElementById('vb-add-bank-btn');
    const indicator = document.getElementById('vb-dup-indicator');

    if (thaiEl) {
        thaiEl.value = existing.thai;
        thaiEl.readOnly = true;
        thaiEl.className = 'w-full p-3 border-2 border-indigo-200 bg-slate-100 rounded-xl thai-font text-lg text-slate-700 outline-none';
    }
    if (zhEl) zhEl.value = existing.traditional || '';
    if (enEl) enEl.value = existing.english || '';
    if (pronEl) pronEl.value = existing.pronunciation || '';
    if (remarkEl) remarkEl.value = existing.remark || '';
    if (catEl) {
        const targetCat = existing.category || '生字庫';
        if (![...catEl.options].some(o => o.value === targetCat)) {
            const opt = document.createElement('option');
            opt.value = targetCat;
            opt.textContent = targetCat;
            catEl.appendChild(opt);
        }
        catEl.value = targetCat;
    }
    if (banner) banner.classList.remove('hidden');
    if (bannerTxt) bannerTxt.textContent = `✏️ 正在編輯現有生字：${existing.thai}`;
    if (indicator) indicator.classList.add('hidden');
    if (addBtn) {
        addBtn.disabled = false;
        addBtn.textContent = '💾 儲存修改（更新生字庫）';
        addBtn.className = 'flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-black transition';
    }

    switchVocabBankTab('add');
    if (zhEl) zhEl.focus();
}

function cancelVocabEditMode(keepInputs = false) {
    _vocabBankEditingKey = '';
    const thaiEl = document.getElementById('vb-add-thai');
    const zhEl = document.getElementById('vb-add-zh');
    const enEl = document.getElementById('vb-add-en');
    const pronEl = document.getElementById('vb-add-pron');
    const remarkEl = document.getElementById('vb-add-remark');
    const banner = document.getElementById('vb-edit-banner');
    const addBtn = document.getElementById('vb-add-bank-btn');

    if (thaiEl) {
        thaiEl.readOnly = false;
        thaiEl.className = 'w-full p-3 border-2 border-slate-200 rounded-xl thai-font text-lg outline-none focus:border-indigo-500';
        if (!keepInputs) thaiEl.value = '';
    }
    if (!keepInputs) {
        if (zhEl) zhEl.value = '';
        if (enEl) enEl.value = '';
        if (pronEl) pronEl.value = '';
        if (remarkEl) remarkEl.value = '';
    }
    if (banner) banner.classList.add('hidden');
    if (addBtn) {
        addBtn.disabled = false;
        addBtn.textContent = '＋ 加入生字庫（自動查重）';
        addBtn.className = 'flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-black transition';
    }
    if (!keepInputs) checkVocabBankDuplicateLive();
}

function checkVocabBankDuplicateLive() {
    if (_vocabBankEditingKey) return;
    const input = document.getElementById('vb-add-thai');
    const indicator = document.getElementById('vb-dup-indicator');
    const addBtn = document.getElementById('vb-add-bank-btn');
    if (!input || !indicator) return;

    const val = normalizeThaiVocabKey(input.value);
    if (!val) {
        indicator.classList.add('hidden');
        if (addBtn) {
            addBtn.disabled = false;
            addBtn.textContent = '＋ 加入生字庫（自動查重）';
            addBtn.className = 'flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-black transition';
        }
        return;
    }

    const existing = hasVocabInBank(val);
    indicator.classList.remove('hidden');
    if (existing) {
        indicator.className = 'mt-1.5 text-xs font-bold px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 flex flex-wrap items-center justify-between gap-2';
        indicator.innerHTML = '';
        const msgSpan = document.createElement('span');
        const meaningLabel = formatCsvMeaningCell(existing) || '（無釋義）';
        msgSpan.textContent = `⚠️ 生字庫已有「${existing.thai}」＝ ${meaningLabel}（${existing.category || '生字庫'}）`;
        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = 'px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold transition shrink-0';
        editBtn.textContent = '✏️ 載入修改此字';
        editBtn.onclick = () => loadWordIntoVocabEditForm(existing.thai);
        indicator.appendChild(msgSpan);
        indicator.appendChild(editBtn);
        if (addBtn) {
            addBtn.disabled = true;
            addBtn.textContent = '生字庫已有此詞（可按上方 ✏️ 修改）';
            addBtn.className = 'flex-1 py-3 bg-slate-300 text-slate-500 rounded-xl text-sm font-black cursor-not-allowed';
        }
    } else {
        indicator.className = 'mt-1.5 text-xs font-bold px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700';
        indicator.textContent = `✅ 生字庫暫未收錄「${val}」，可以放心加入！`;
        if (addBtn) {
            addBtn.disabled = false;
            addBtn.textContent = '＋ 加入生字庫（自動查重）';
            addBtn.className = 'flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-black transition';
        }
    }
}

function submitManualVocabBankAdd() {
    const thaiEl = document.getElementById('vb-add-thai');
    const zhEl = document.getElementById('vb-add-zh');
    const enEl = document.getElementById('vb-add-en');
    const pronEl = document.getElementById('vb-add-pron');
    const catEl = document.getElementById('vb-add-cat');
    const remarkEl = document.getElementById('vb-add-remark');

    if (_vocabBankEditingKey) {
        const res = updateWordInVocabBank({
            thai: _vocabBankEditingKey,
            traditional: zhEl?.value || '',
            english: enEl?.value || '',
            pronunciation: pronEl?.value || '',
            category: catEl?.value || '生字庫',
            remark: remarkEl?.value || ''
        });
        if (res.status === 'updated') {
            cancelVocabEditMode(false);
        }
        return;
    }

    const res = addWordToVocabBank({
        thai: thaiEl?.value || '',
        traditional: zhEl?.value || '',
        english: enEl?.value || '',
        pronunciation: pronEl?.value || '',
        category: catEl?.value || '✨ 自訂新字',
        remark: remarkEl?.value || ''
    }, { promptIfMissing: false });

    if (res.status === 'added') {
        if (thaiEl) thaiEl.value = '';
        if (zhEl) zhEl.value = '';
        if (enEl) enEl.value = '';
        if (pronEl) pronEl.value = '';
        if (remarkEl) remarkEl.value = '';
        checkVocabBankDuplicateLive();
    }
}

function submitManualVocabSrsAdd() {
    const thai = normalizeThaiVocabKey(document.getElementById('vb-add-thai')?.value || '');
    const traditional = String(document.getElementById('vb-add-zh')?.value || '').trim();
    const english = String(document.getElementById('vb-add-en')?.value || '').trim();
    const pronunciation = String(document.getElementById('vb-add-pron')?.value || '').trim();
    const category = String(document.getElementById('vb-add-cat')?.value || '✨ 自訂新字').trim();
    if (!thai) {
        showVocabBankToast('⚠️ 請先輸入泰文詞彙。', 'warn');
        return;
    }
    addWordToSrsOnly({ thai, traditional, english, pronunciation, category });
}

function saveVocabGitHubTokenOnly() {
    saveVocabGitHubConfig({
        owner: document.getElementById('vb-gh-owner')?.value.trim() || 'henryma26',
        repo: document.getElementById('vb-gh-repo')?.value.trim() || 'thaistudy',
        branch: document.getElementById('vb-gh-branch')?.value.trim() || 'main',
        token: document.getElementById('vb-gh-token')?.value.trim() || ''
    });
    showVocabBankToast('✅ 已儲存 GitHub 同步設定（僅存於本機瀏覽器）', 'success');
}

function renderVocabBankSearchResults() {
    const input = document.getElementById('vb-search-edit');
    const resultsEl = document.getElementById('vb-search-results');
    if (!input || !resultsEl) return;
    const q = input.value.trim().toLowerCase();
    if (!q) {
        resultsEl.innerHTML = '';
        resultsEl.classList.add('hidden');
        return;
    }
    const matches = [];
    if (typeof vocabularyDataList !== 'undefined' && Array.isArray(vocabularyDataList)) {
        for (let i = vocabularyDataList.length - 1; i >= 0 && matches.length < 15; i--) {
            const w = vocabularyDataList[i];
            if (!w || !w.thai) continue;
            if (w.thai.toLowerCase().includes(q)
                || (w.traditional && w.traditional.toLowerCase().includes(q))
                || (w.english && w.english.toLowerCase().includes(q))
                || (w.pronunciation && w.pronunciation.toLowerCase().includes(q))
                || (w.remark && w.remark.toLowerCase().includes(q))) {
                matches.push(w);
            }
        }
    }
    resultsEl.classList.remove('hidden');
    if (!matches.length) {
        resultsEl.innerHTML = `<div class="text-xs text-slate-400 px-2 py-2">搵唔到「${escapeVocabBankHtml(q)}」</div>`;
        return;
    }
    resultsEl.innerHTML = '';
    matches.forEach(item => {
        const row = document.createElement('div');
        row.className = 'flex items-center justify-between gap-2 bg-white border rounded-xl px-3 py-2 text-xs';
        row.innerHTML = `
            <div class="min-w-0 flex-1">
                <span class="thai-font font-black text-sm text-slate-900">${escapeVocabBankHtml(item.thai)}</span>
                ${item.pronunciation ? `<span class="text-slate-400 font-mono text-[10px] ml-1">${escapeVocabBankHtml(item.pronunciation)}</span>` : ''}
                <div class="text-slate-600 truncate">
                    ${escapeVocabBankHtml(item.traditional || '（未有中文意思）')}
                    ${item.english ? `<span class="text-slate-400 ml-1">· ${escapeVocabBankHtml(item.english)}</span>` : ''}
                </div>
            </div>
            <div class="flex items-center gap-1 shrink-0">
                <button type="button" class="vb-sr-play px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200">🔊</button>
                <button type="button" class="vb-sr-edit px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold">✏️ 編輯</button>
            </div>`;
        row.querySelector('.vb-sr-play').onclick = () => {
            if (typeof playAudio === 'function') playAudio(item.thai);
            else if (typeof playThaiAudio === 'function') playThaiAudio(item.thai);
        };
        row.querySelector('.vb-sr-edit').onclick = () => loadWordIntoVocabEditForm(item.thai);
        resultsEl.appendChild(row);
    });
}

function renderVocabBankModalList() {
    const container = document.getElementById('vb-added-list');
    if (!container) return;
    const localUnsynced = getLocalAddedVocabList().filter(i => !i.syncedAt);
    const pendingEdits = getLocalEditedVocabList().filter(i => !i.syncedAt);
    const pendingEditKeys = new Set(pendingEdits.map(e => normalizeThaiVocabKey(e.thai)));
    const cloudAdded = getCloudWebAddedEntries().filter(w => !pendingEditKeys.has(normalizeThaiVocabKey(w.thai)));

    if (!localUnsynced.length && !pendingEdits.length && !cloudAdded.length) {
        container.innerHTML = `<div class="text-center py-8 text-xs text-slate-400 border-2 border-dashed rounded-2xl">暫時未有透過網頁新增或修改嘅生字。<br>你可以用上面搜尋框修改任何生字，或者撳「🔄 從 GitHub 拉取最新字庫」！</div>`;
        return;
    }

    container.innerHTML = '';

    const renderSection = (title, items, mode) => {
        if (!items.length) return;
        const heading = document.createElement('div');
        heading.className = 'text-[11px] font-black text-slate-500 uppercase tracking-wider pt-2 pb-1';
        heading.textContent = `${title}（${items.length}）`;
        container.appendChild(heading);

        items.forEach(item => {
            const inSrs = isWordInSrsStore(item.thai);
            const row = document.createElement('div');
            row.className = 'flex items-start justify-between gap-2 p-3 bg-white border rounded-2xl text-xs';
            const syncBadge = mode === 'new'
                ? `<span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold text-[10px]">💾 待同步新字</span>`
                : mode === 'edit'
                    ? `<span class="px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 font-bold text-[10px]">✏️ 待同步修改</span>`
                    : `<span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-bold text-[10px]">☁️ GitHub 已同步</span>`;
            row.innerHTML = `
                <div class="min-w-0 flex-1">
                    <div class="flex flex-wrap items-center gap-1.5">
                        <span class="thai-font font-black text-base text-slate-900">${escapeVocabBankHtml(item.thai)}</span>
                        ${item.pronunciation ? `<span class="text-slate-400 font-mono text-[11px]">${escapeVocabBankHtml(item.pronunciation)}</span>` : ''}
                        <span class="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold">${escapeVocabBankHtml(item.category || '✨ 自訂新字')}</span>
                        ${syncBadge}
                    </div>
                    <div class="text-slate-700 font-medium mt-0.5">${escapeVocabBankHtml(item.traditional)}${item.english ? `<span class="text-slate-500 font-normal ml-1.5">· ${escapeVocabBankHtml(item.english)}</span>` : ''}</div>
                    ${item.remark ? `<div class="text-[11px] text-amber-700 mt-0.5">📝 ${escapeVocabBankHtml(item.remark)}</div>` : ''}
                </div>
                <div class="flex items-center gap-1 shrink-0">
                    <button type="button" class="vb-play-btn px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200" title="聽發音">🔊</button>
                    <button type="button" class="vb-edit-btn px-2 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold" title="修改中英文／拼音／筆記">✏️</button>
                    <button type="button" ${inSrs ? 'disabled' : ''} class="vb-srs-btn ${inSrs ? 'px-2 py-1 rounded-lg text-[10px] font-bold bg-emerald-100 text-emerald-700' : 'px-2 py-1 rounded-lg text-[10px] font-bold bg-amber-500 hover:bg-amber-600 text-white'}">${inSrs ? '✓ SRS' : '＋SRS'}</button>
                    ${mode === 'new' || mode === 'edit' ? `<button type="button" class="vb-del-btn px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold" title="${mode === 'edit' ? '取消修改' : '移除'}">✕</button>` : ''}
                </div>`;
            row.querySelector('.vb-play-btn').onclick = () => {
                if (typeof playAudio === 'function') playAudio(item.thai);
                else if (typeof playThaiAudio === 'function') playThaiAudio(item.thai);
            };
            row.querySelector('.vb-edit-btn').onclick = () => loadWordIntoVocabEditForm(item.thai);
            const srsBtn = row.querySelector('.vb-srs-btn');
            if (srsBtn && !inSrs) {
                srsBtn.onclick = () => addWordToSrsOnly(item, srsBtn);
            }
            const delBtn = row.querySelector('.vb-del-btn');
            if (delBtn) {
                delBtn.onclick = () => mode === 'edit' ? removeLocalEditedVocab(item.thai) : removeLocalAddedVocab(item.thai);
            }
            container.appendChild(row);
        });
    };

    renderSection('✏️ 本機待同步修改', pendingEdits, 'edit');
    renderSection('💾 本機待同步新字', localUnsynced, 'new');
    renderSection('☁️ GitHub 雲端最新收錄生字', cloudAdded, 'cloud');
}

// Auto-merge locally added words into vocabularyDataList immediately on script load
mergeLocalAddedIntoVocabBank();

document.addEventListener('DOMContentLoaded', () => {
    mergeLocalAddedIntoVocabBank();
    refreshVocabBankUiBadges();
    // Silently pull latest vocabulary.js from GitHub to bypass browser / GitHub Pages CDN cache on other devices
    pullLatestVocabFromGitHub(true);
});
