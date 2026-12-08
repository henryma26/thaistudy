// =====================
// Unified High-Quality Thai TTS Engine (shared by index.html & thai-buddy.html)
// Engines:
// 1. Browser Smart Voice (auto-prioritizes Natural/Online/Google ภาษาไทย over robotic offline voices)
// 2. Microsoft Azure Neural TTS (Premwadee / Niwat / Achara — 500k free chars/month, direct in HK)
// 3. ElevenLabs Multilingual v2 / Flash v2.5 (ultra-natural conversational voice)
// Includes in-memory audio cache, speed control, sequential queue support, and self-injected Settings Modal.
// =====================

const TTS_CONFIG_KEY = 'thai_tts_config_v1';
const TTS_TEST_SENTENCE = 'สวัสดีครับ วันนี้อากาศดีมากเลยครับ ไปดื่มชาไทยเย็นด้วยกันมั้ยครับ';

const AZURE_THAI_VOICES = [
    { id: 'th-TH-PremwadeeNeural', label: '👩 Premwadee（標準清晰女聲 · CU-TFL 聽力／新聞首選）' },
    { id: 'th-TH-NiwatNeural', label: '👨 Niwat（沉穩自然男聲 · 商務／訪問模擬首選）' },
    { id: 'th-TH-AcharaNeural', label: '👩 Achara（溫柔親切女聲 · 日常交流／拍檔首選）' }
];

const AZURE_REGIONS = [
    { id: 'eastasia', label: 'East Asia（香港 · 延遲最低）' },
    { id: 'southeastasia', label: 'Southeast Asia（新加坡）' },
    { id: 'japaneast', label: 'Japan East（東京）' },
    { id: 'eastus', label: 'East US（美東）' },
    { id: 'westus', label: 'West US（美西）' }
];

const ELEVENLABS_PRESET_VOICES = [
    { id: 'EXAVITQu4vr4xnSDxMaL', label: '👩 Sarah（柔和自然女聲 · Multilingual）' },
    { id: 'pFZP5JQG7iQjIQuC4Bku', label: '👩 Lily（溫暖清晰女聲 · Multilingual）' },
    { id: 'TX3LPaxmHKxFdv7VOQHJ', label: '👨 Liam（年輕自然男聲 · Multilingual）' },
    { id: 'onwK4e9ZLuTAKqWW03F9', label: '👨 Daniel（沉穩播報男聲 · Multilingual）' },
    { id: 'custom', label: '✨ 自訂 ElevenLabs Voice ID（可貼泰國原生 Voice ID）' }
];

let _ttsAudioEl = null;
let _ttsAudioCache = new Map(); // key -> objectURL (max 80 entries)
let _ttsBrowserVoices = [];
let _ttsSeqActive = false;
let _ttsSeqToken = 0;

function getTtsConfig() {
    const defaults = {
        engine: 'browser', // 'browser' | 'azure' | 'elevenlabs'
        browserVoiceURI: '', // '' = auto best Thai voice
        azureKey: '',
        azureRegion: 'eastasia',
        azureVoice: 'th-TH-PremwadeeNeural',
        elevenKey: '',
        elevenModel: 'eleven_v4',
        elevenCustomModelId: '',
        elevenVoice: 'EXAVITQu4vr4xnSDxMaL',
        elevenCustomVoiceId: ''
    };
    try {
        const saved = JSON.parse(localStorage.getItem(TTS_CONFIG_KEY) || '{}');
        return { ...defaults, ...saved };
    } catch (e) {
        return defaults;
    }
}

function saveTtsConfig(cfg) {
    localStorage.setItem(TTS_CONFIG_KEY, JSON.stringify(cfg));
    updateTtsHeaderBadges();
}

function getTtsRateValue() {
    const saved = parseFloat(localStorage.getItem('thai_tts_rate'));
    return Number.isFinite(saved) && saved >= 0.5 && saved <= 1.5 ? saved : 0.9;
}

function setTtsRateValue(rate) {
    const parsed = parseFloat(rate);
    if (!Number.isFinite(parsed)) return;
    localStorage.setItem('thai_tts_rate', String(parsed));
    document.querySelectorAll('.tts-rate-select, #buddy-tts-rate, #tts-modal-rate').forEach(el => {
        el.value = String(parsed);
    });
}

// ---------- Smart Browser Thai Voice Ranking ----------
function loadTtsBrowserVoices() {
    if (!('speechSynthesis' in window)) return [];
    _ttsBrowserVoices = window.speechSynthesis.getVoices() || [];
    updateTtsHeaderBadges();
    populateBrowserVoiceSelect();
    return _ttsBrowserVoices;
}

if ('speechSynthesis' in window) {
    loadTtsBrowserVoices();
    window.speechSynthesis.onvoiceschanged = loadTtsBrowserVoices;
}

function rankThaiVoice(v) {
    const name = String(v.name || '');
    const lang = String(v.lang || '').toLowerCase();
    if (!lang.includes('th') && !/thai|ภาษาไทย|premwadee|niwat|achara|pattara|kanya|narisa/i.test(name)) {
        return -1;
    }
    let score = 10;
    if (/natural|neural/i.test(name)) score += 100;
    if (/online/i.test(name)) score += 40;
    if (/google/i.test(name)) score += 80;
    if (/premium|enhanced|siri/i.test(name)) score += 70;
    if (!v.localService) score += 25;
    if (/premwadee|achara|niwat/i.test(name)) score += 15;
    if (/pattara/i.test(name)) score -= 5; // deprioritize legacy robotic Windows offline voice
    return score;
}

function getSortedThaiVoices() {
    if (!_ttsBrowserVoices.length && 'speechSynthesis' in window) {
        _ttsBrowserVoices = window.speechSynthesis.getVoices() || [];
    }
    return _ttsBrowserVoices
        .map(v => ({ voice: v, score: rankThaiVoice(v) }))
        .filter(x => x.score >= 0)
        .sort((a, b) => b.score - a.score)
        .map(x => x.voice);
}

function pickBestBrowserThaiVoice(preferredURI) {
    const list = getSortedThaiVoices();
    if (!list.length) return null;
    if (preferredURI) {
        const hit = list.find(v => v.voiceURI === preferredURI || v.name === preferredURI);
        if (hit) return hit;
    }
    return list[0];
}

// ---------- Core Playback Engines ----------
function thaiTtsStop() {
    _ttsSeqActive = false;
    _ttsSeqToken++;
    if ('speechSynthesis' in window) {
        try { window.speechSynthesis.cancel(); } catch (e) {}
    }
    if (_ttsAudioEl) {
        try {
            _ttsAudioEl.pause();
            _ttsAudioEl.currentTime = 0;
        } catch (e) {}
    }
}

function playWithBrowserSpeech(text, rate) {
    return new Promise((resolve) => {
        if (!('speechSynthesis' in window) || !text) { resolve(); return; }
        window.speechSynthesis.cancel();
        const cfg = getTtsConfig();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'th-TH';
        u.rate = rate;
        const best = pickBestBrowserThaiVoice(cfg.browserVoiceURI);
        if (best) u.voice = best;
        u.onend = () => resolve();
        u.onerror = () => resolve();
        window.speechSynthesis.speak(u);
    });
}

function escapeXml(str) {
    return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}

function cachePutAudioUrl(cacheKey, url) {
    if (_ttsAudioCache.size >= 80) {
        const oldestKey = _ttsAudioCache.keys().next().value;
        const oldUrl = _ttsAudioCache.get(oldestKey);
        if (oldUrl) { try { URL.revokeObjectURL(oldUrl); } catch (e) {} }
        _ttsAudioCache.delete(oldestKey);
    }
    _ttsAudioCache.set(cacheKey, url);
}

function playBlobUrl(url, playbackRate) {
    return new Promise((resolve, reject) => {
        if (!_ttsAudioEl) _ttsAudioEl = new Audio();
        _ttsAudioEl.pause();
        _ttsAudioEl.src = url;
        _ttsAudioEl.playbackRate = playbackRate || 1.0;
        _ttsAudioEl.onended = () => resolve();
        _ttsAudioEl.onerror = () => reject(new Error('音訊播放失敗'));
        _ttsAudioEl.play().catch(reject);
    });
}

async function fetchAzureTtsBlobUrl(text, rate, cfg) {
    const key = String(cfg.azureKey || '').trim();
    const region = String(cfg.azureRegion || 'eastasia').trim();
    const voice = String(cfg.azureVoice || 'th-TH-PremwadeeNeural').trim();
    if (!key) throw new Error('尚未填入 Azure Speech Key');

    const pct = Math.round((rate - 1) * 100);
    const rateAttr = `${pct >= 0 ? '+' : ''}${pct}%`;
    const cacheKey = `azure:${region}:${voice}:${rateAttr}:${text}`;
    if (_ttsAudioCache.has(cacheKey)) return _ttsAudioCache.get(cacheKey);

    const ssml = `<speak version='1.0' xml:lang='th-TH'><voice xml:lang='th-TH' name='${escapeXml(voice)}'><prosody rate='${rateAttr}'>${escapeXml(text)}</prosody></voice></speak>`;
    const res = await fetch(`https://${encodeURIComponent(region)}.tts.speech.microsoft.com/cognitiveservices/v1`, {
        method: 'POST',
        headers: {
            'Ocp-Apim-Subscription-Key': key,
            'Content-Type': 'application/ssml+xml',
            'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3'
        },
        body: ssml
    });
    if (!res.ok) {
        if (res.status === 401 || res.status === 403) throw new Error('Azure Key 或地區 (Region) 唔正確');
        throw new Error(`Azure TTS HTTP ${res.status}`);
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    cachePutAudioUrl(cacheKey, url);
    return url;
}

function resolveElevenModelId(cfg) {
    if (cfg.elevenModel === 'custom') {
        return String(cfg.elevenCustomModelId || '').trim() || 'eleven_v4';
    }
    return String(cfg.elevenModel || 'eleven_v4').trim();
}

async function fetchElevenLabsBlobUrl(text, cfg) {
    const key = String(cfg.elevenKey || '').trim();
    const voiceId = cfg.elevenVoice === 'custom'
        ? String(cfg.elevenCustomVoiceId || '').trim()
        : String(cfg.elevenVoice || 'EXAVITQu4vr4xnSDxMaL').trim();
    const modelId = resolveElevenModelId(cfg);
    if (!key) throw new Error('尚未填入 ElevenLabs API Key');
    if (!voiceId) throw new Error('尚未填寫 ElevenLabs Voice ID');

    const cacheKey = `el:${modelId}:${voiceId}:${text}`;
    if (_ttsAudioCache.has(cacheKey)) return _ttsAudioCache.get(cacheKey);

    const payload = {
        text,
        model_id: modelId,
        voice_settings: { stability: 0.5, similarity_boost: 0.75 }
    };
    // Lock native Thai accent for v4 / v4 Turbo / v3 / Flash v2.5 (Multilingual v2 auto-detects)
    if (modelId !== 'eleven_multilingual_v2') {
        payload.language_code = 'th';
    }

    const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}`, {
        method: 'POST',
        headers: {
            'xi-api-key': key,
            'Content-Type': 'application/json',
            'Accept': 'audio/mpeg'
        },
        body: JSON.stringify(payload)
    });
    if (!res.ok) {
        const errObj = await res.json().catch(() => ({}));
        const detail = errObj?.detail?.message || errObj?.detail || `HTTP ${res.status}`;
        throw new Error(`ElevenLabs (${modelId})：${detail}`);
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    cachePutAudioUrl(cacheKey, url);
    return url;
}

function showTtsToast(message, isError) {
    let toast = document.getElementById('thai-tts-toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'thai-tts-toast';
        toast.className = 'fixed bottom-24 right-6 z-50 max-w-xs px-4 py-2.5 rounded-2xl shadow-xl text-xs font-bold transition-opacity duration-300';
        document.body.appendChild(toast);
    }
    toast.className = `fixed bottom-24 right-6 z-50 max-w-xs px-4 py-2.5 rounded-2xl shadow-xl text-xs font-bold transition-opacity duration-300 ${isError ? 'bg-rose-600 text-white' : 'bg-slate-900 text-white'}`;
    toast.textContent = message;
    toast.style.opacity = '1';
    clearTimeout(window._ttsToastTimer);
    window._ttsToastTimer = setTimeout(() => { toast.style.opacity = '0'; }, 3500);
}

async function thaiTtsPlay(text, customRate, keepQueue) {
    const cleanText = String(text || '').trim();
    if (!cleanText) return;
    if (!keepQueue) thaiTtsStop();

    const rate = typeof customRate === 'number' ? customRate : getTtsRateValue();
    const cfg = getTtsConfig();

    if (cfg.engine === 'azure' && cfg.azureKey) {
        try {
            const url = await fetchAzureTtsBlobUrl(cleanText, rate, cfg);
            await playBlobUrl(url, 1.0);
            return;
        } catch (err) {
            console.warn('Azure TTS failed, falling back to browser voice:', err);
            showTtsToast(`⚠️ ${err.message}（已暫時切換回瀏覽器語音）`, true);
            await playWithBrowserSpeech(cleanText, rate);
            return;
        }
    }

    if (cfg.engine === 'elevenlabs' && cfg.elevenKey) {
        try {
            const url = await fetchElevenLabsBlobUrl(cleanText, cfg);
            await playBlobUrl(url, rate);
            return;
        } catch (err) {
            console.warn('ElevenLabs TTS failed, falling back to browser voice:', err);
            showTtsToast(`⚠️ ${err.message}（已暫時切換回瀏覽器語音）`, true);
            await playWithBrowserSpeech(cleanText, rate);
            return;
        }
    }

    await playWithBrowserSpeech(cleanText, rate);
}

async function thaiTtsPlaySequence(textArray, customRate) {
    if (_ttsSeqActive) {
        thaiTtsStop();
        showTtsToast('⏹ 已停止連播');
        return;
    }
    const items = (textArray || []).map(s => String(s || '').trim()).filter(Boolean);
    if (!items.length) return;
    thaiTtsStop();
    _ttsSeqActive = true;
    const myToken = ++_ttsSeqToken;
    for (const chunk of items) {
        if (!_ttsSeqActive || _ttsSeqToken !== myToken) break;
        await thaiTtsPlay(chunk, customRate, true);
    }
    if (_ttsSeqToken === myToken) _ttsSeqActive = false;
}

// ---------- UI Badge & Settings Modal ----------
function getActiveTtsBadgeText() {
    const cfg = getTtsConfig();
    if (cfg.engine === 'azure' && cfg.azureKey) {
        const shortName = (cfg.azureVoice || '').replace('th-TH-', '').replace('Neural', '');
        return `🔊 Azure · ${shortName || 'Neural'}`;
    }
    if (cfg.engine === 'elevenlabs' && cfg.elevenKey) {
        const m = resolveElevenModelId(cfg).replace(/^eleven_/, '').replace(/_/g, ' ');
        return `🔊 ElevenLabs · ${m}`;
    }
    const best = pickBestBrowserThaiVoice(cfg.browserVoiceURI);
    if (best) {
        const short = best.name.replace(/Microsoft\s+/i, '').replace(/\s*-\s*Thai.*$/i, '').slice(0, 18);
        return `🔊 ${short}`;
    }
    return '🔊 語音設定';
}

function updateTtsHeaderBadges() {
    const label = getActiveTtsBadgeText();
    document.querySelectorAll('.tts-settings-trigger-label').forEach(el => {
        el.textContent = label;
    });
}

function populateBrowserVoiceSelect() {
    const sel = document.getElementById('tts-browser-voice-select');
    const hint = document.getElementById('tts-browser-voice-hint');
    if (!sel) return;
    const cfg = getTtsConfig();
    const list = getSortedThaiVoices();
    const best = list[0];

    sel.innerHTML = `<option value="">✨ 自動揀最自然泰文聲線${best ? `（目前：${best.name}）` : ''}</option>` +
        list.map(v => {
            const tag = /natural|neural|online/i.test(v.name)
                ? ' ⭐自然雲端'
                : /google/i.test(v.name)
                    ? ' ⭐Google 推薦'
                    : /premium|enhanced|siri/i.test(v.name)
                        ? ' ⭐增強版'
                        : ' (系統離線)';
            return `<option value="${escapeXml(v.voiceURI)}">${escapeXml(v.name)}${tag}</option>`;
        }).join('');
    sel.value = cfg.browserVoiceURI || '';

    if (hint) {
        if (!list.length) {
            hint.innerHTML = '⚠️ 瀏覽器暫未偵測到泰文聲線，建議改用下方 <b>Azure Neural</b>（每月免費 50 萬字）或 <b>ElevenLabs</b>！';
        } else if (list.some(v => /google|natural|neural|online/i.test(v.name))) {
            hint.innerHTML = '✅ 已偵測到高質雲端泰文聲線！系統會自動避開舊式機械人聲（例如 Microsoft Pattara）。';
        } else {
            hint.innerHTML = '💡 你嘅 Chrome 目前只有電腦離線機械聲。建議切換下面 <b>Azure Neural</b>（每月免費 50 萬字，香港免 VPN）即刻升級真人級播音員聲線！';
        }
    }
}

function openTtsSettingsModal() {
    ensureTtsModalExists();
    loadTtsBrowserVoices();
    const cfg = getTtsConfig();
    selectTtsEngineInModal(cfg.engine);

    const rateEl = document.getElementById('tts-modal-rate');
    if (rateEl) rateEl.value = String(getTtsRateValue());
    document.getElementById('tts-azure-key').value = cfg.azureKey || '';
    document.getElementById('tts-azure-region').value = cfg.azureRegion || 'eastasia';
    document.getElementById('tts-azure-voice').value = cfg.azureVoice || 'th-TH-PremwadeeNeural';
    document.getElementById('tts-el-key').value = cfg.elevenKey || '';
    document.getElementById('tts-el-model').value = cfg.elevenModel || 'eleven_v4';
    document.getElementById('tts-el-custom-model').value = cfg.elevenCustomModelId || '';
    document.getElementById('tts-el-voice').value = cfg.elevenVoice || 'EXAVITQu4vr4xnSDxMaL';
    document.getElementById('tts-el-custom-id').value = cfg.elevenCustomVoiceId || '';
    toggleElevenCustomModelInput();
    toggleElevenCustomVoiceInput();

    const status = document.getElementById('tts-modal-status');
    if (status) status.textContent = '';

    document.getElementById('tts-settings-modal')?.classList.remove('hidden');
}

function closeTtsSettingsModal() {
    document.getElementById('tts-settings-modal')?.classList.add('hidden');
}

function selectTtsEngineInModal(engine) {
    document.getElementById('tts-modal-engine').value = engine;
    ['browser', 'azure', 'elevenlabs'].forEach(e => {
        const card = document.getElementById(`tts-eng-btn-${e}`);
        const panel = document.getElementById(`tts-panel-${e}`);
        const active = e === engine;
        if (card) {
            card.className = active
                ? 'text-left p-3 rounded-2xl border-2 border-cyan-600 bg-cyan-50/70 transition'
                : 'text-left p-3 rounded-2xl border-2 border-slate-100 bg-white hover:border-slate-300 transition';
        }
        if (panel) panel.classList.toggle('hidden', !active);
    });
}

function toggleElevenCustomModelInput() {
    const val = document.getElementById('tts-el-model')?.value;
    document.getElementById('tts-el-custom-model-wrap')?.classList.toggle('hidden', val !== 'custom');
}

function toggleElevenCustomVoiceInput() {
    const val = document.getElementById('tts-el-voice')?.value;
    document.getElementById('tts-el-custom-wrap')?.classList.toggle('hidden', val !== 'custom');
}

function readTtsFormConfig() {
    return {
        engine: document.getElementById('tts-modal-engine')?.value || 'browser',
        browserVoiceURI: document.getElementById('tts-browser-voice-select')?.value || '',
        azureKey: (document.getElementById('tts-azure-key')?.value || '').trim(),
        azureRegion: document.getElementById('tts-azure-region')?.value || 'eastasia',
        azureVoice: document.getElementById('tts-azure-voice')?.value || 'th-TH-PremwadeeNeural',
        elevenKey: (document.getElementById('tts-el-key')?.value || '').trim(),
        elevenModel: document.getElementById('tts-el-model')?.value || 'eleven_v4',
        elevenCustomModelId: (document.getElementById('tts-el-custom-model')?.value || '').trim(),
        elevenVoice: document.getElementById('tts-el-voice')?.value || 'EXAVITQu4vr4xnSDxMaL',
        elevenCustomVoiceId: (document.getElementById('tts-el-custom-id')?.value || '').trim()
    };
}

function saveTtsSettingsFromModal() {
    const cfg = readTtsFormConfig();
    if (cfg.engine === 'azure' && !cfg.azureKey) {
        alert('揀咗 Azure Neural TTS 請先貼上 Azure Speech Key，或者改返「瀏覽器智能選聲」。');
        return;
    }
    if (cfg.engine === 'elevenlabs' && !cfg.elevenKey) {
        alert('揀咗 ElevenLabs 請先貼上 ElevenLabs API Key，或者改返「瀏覽器智能選聲」。');
        return;
    }
    const rateVal = document.getElementById('tts-modal-rate')?.value;
    if (rateVal) setTtsRateValue(rateVal);
    saveTtsConfig(cfg);
    showTtsToast(`✅ 已套用語音設定：${getActiveTtsBadgeText()}`);
    closeTtsSettingsModal();
}

async function testTtsFromModal() {
    const status = document.getElementById('tts-modal-status');
    const cfg = readTtsFormConfig();
    const rate = parseFloat(document.getElementById('tts-modal-rate')?.value) || getTtsRateValue();
    saveTtsConfig(cfg);
    setTtsRateValue(rate);
    if (status) {
        status.className = 'text-xs text-cyan-700 font-bold';
        status.textContent = '⏳ 正在播放泰文示範句…';
    }
    try {
        if (cfg.engine === 'azure') {
            const url = await fetchAzureTtsBlobUrl(TTS_TEST_SENTENCE, rate, cfg);
            await playBlobUrl(url, 1.0);
        } else if (cfg.engine === 'elevenlabs') {
            const url = await fetchElevenLabsBlobUrl(TTS_TEST_SENTENCE, cfg);
            await playBlobUrl(url, rate);
        } else {
            await playWithBrowserSpeech(TTS_TEST_SENTENCE, rate);
        }
        if (status) {
            status.className = 'text-xs text-emerald-700 font-bold';
            status.textContent = '✅ 播放成功！聽落順耳就撳「儲存設定」。';
        }
    } catch (err) {
        if (status) {
            status.className = 'text-xs text-rose-600 font-bold';
            status.textContent = `❌ 測試失敗：${err.message}`;
        }
    }
}

function ensureTtsModalExists() {
    if (document.getElementById('tts-settings-modal')) return;
    const modal = document.createElement('div');
    modal.id = 'tts-settings-modal';
    modal.className = 'hidden fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4';
    modal.innerHTML = `
        <div class="bg-white rounded-3xl max-w-xl w-full shadow-2xl border overflow-hidden">
            <div class="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
                <div>
                    <h3 class="font-black text-lg">🔊 泰文語音聲線設定</h3>
                    <p class="text-[11px] text-slate-300 mt-0.5">全站共用（備考中心＋泰語拍檔即時同步）</p>
                </div>
                <button type="button" onclick="closeTtsSettingsModal()" class="text-slate-400 hover:text-white font-bold text-lg">✕</button>
            </div>
            <div class="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
                <input type="hidden" id="tts-modal-engine" value="browser">

                <!-- 3 Engine Cards -->
                <div>
                    <div class="text-xs font-bold text-slate-500 mb-2">1. 揀選語音引擎</div>
                    <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <button id="tts-eng-btn-browser" type="button" onclick="selectTtsEngineInModal('browser')" class="text-left p-3 rounded-2xl border-2 border-cyan-600 bg-cyan-50/70 transition">
                            <div class="font-black text-sm text-slate-900">🌐 瀏覽器智能</div>
                            <div class="text-[11px] text-slate-500 mt-1">免費免 Key · 優先揀 Google／Edge 自然人聲</div>
                        </button>
                        <button id="tts-eng-btn-azure" type="button" onclick="selectTtsEngineInModal('azure')" class="text-left p-3 rounded-2xl border-2 border-slate-100 bg-white hover:border-slate-300 transition">
                            <div class="font-black text-sm text-slate-900">💎 Azure Neural</div>
                            <div class="text-[11px] text-emerald-700 font-bold mt-1">每月免費 50 萬字 · 香港直連真人級</div>
                        </button>
                        <button id="tts-eng-btn-elevenlabs" type="button" onclick="selectTtsEngineInModal('elevenlabs')" class="text-left p-3 rounded-2xl border-2 border-slate-100 bg-white hover:border-slate-300 transition">
                            <div class="font-black text-sm text-slate-900">🎙️ ElevenLabs</div>
                            <div class="text-[11px] text-slate-500 mt-1">口語情感最逼真 · 適合日常拍檔對話</div>
                        </button>
                    </div>
                </div>

                <!-- Panel: Browser Smart Voice -->
                <div id="tts-panel-browser" class="p-4 bg-slate-50 border rounded-2xl space-y-3">
                    <label class="block text-xs font-bold text-slate-700">選擇瀏覽器泰文聲線</label>
                    <select id="tts-browser-voice-select" class="w-full p-2.5 bg-white border rounded-xl text-sm outline-none focus:ring-2 focus:ring-cyan-500"></select>
                    <div id="tts-browser-voice-hint" class="text-xs text-slate-600 leading-relaxed"></div>
                    <div class="text-[11px] text-slate-500 bg-white border rounded-xl p-2.5">
                        💡 <b>Chrome 升級貼士：</b>如果上面有 <b>Google ภาษาไทย</b>，音質會比 Windows 離線聲好得多；如果想免申請 Key 直接聽微軟頂級 Neural 真人聲（Premwadee / Niwat），亦可以用 <b>Microsoft Edge</b> 開呢個網站！
                    </div>
                </div>

                <!-- Panel: Azure Neural TTS -->
                <div id="tts-panel-azure" class="hidden p-4 bg-emerald-50/60 border border-emerald-200 rounded-2xl space-y-3">
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label class="block text-xs font-bold text-slate-700 mb-1">選擇泰文神經聲線</label>
                            <select id="tts-azure-voice" class="w-full p-2.5 bg-white border rounded-xl text-xs font-bold">
                                ${AZURE_THAI_VOICES.map(v => `<option value="${v.id}">${v.label}</option>`).join('')}
                            </select>
                        </div>
                        <div>
                            <label class="block text-xs font-bold text-slate-700 mb-1">區域 (Region)</label>
                            <select id="tts-azure-region" class="w-full p-2.5 bg-white border rounded-xl text-xs font-bold">
                                ${AZURE_REGIONS.map(r => `<option value="${r.id}">${r.label}</option>`).join('')}
                            </select>
                        </div>
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1">Azure Speech API Key（只存於你本機瀏覽器）</label>
                        <input id="tts-azure-key" type="password" placeholder="貼上 Azure Speech Key 1" class="w-full p-2.5 bg-white border rounded-xl text-sm outline-none focus:ring-2 focus:ring-emerald-500">
                    </div>
                    <details class="text-xs text-slate-600 bg-white border border-emerald-100 rounded-xl p-3">
                        <summary class="font-bold text-emerald-800 cursor-pointer">📖 3 分鐘免費拎 Azure 50 萬字/月 Key 教學</summary>
                        <ol class="list-decimal pl-5 mt-2 space-y-1 leading-relaxed">
                            <li>登入 <a href="https://portal.azure.com" target="_blank" rel="noopener" class="underline text-cyan-700 font-bold">portal.azure.com</a>（用普通 Microsoft 帳號即可）。</li>
                            <li>搜尋並建立 <b>Speech service（語音服務）</b>。</li>
                            <li>Region 揀 <b>East Asia</b>（香港最快），Pricing tier 揀 <b>Free F0</b>（每月免費 500,000 字元）。</li>
                            <li>建立完成後入去左邊 <b>Keys and Endpoint</b>，複製 <b>KEY 1</b> 貼上嚟即刻用得！</li>
                        </ol>
                    </details>
                </div>

                <!-- Panel: ElevenLabs -->
                <div id="tts-panel-elevenlabs" class="hidden p-4 bg-violet-50/60 border border-violet-200 rounded-2xl space-y-3">
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label class="block text-xs font-bold text-slate-700 mb-1">模型 (Model)</label>
                            <select id="tts-el-model" onchange="toggleElevenCustomModelInput()" class="w-full p-2.5 bg-white border rounded-xl text-xs font-bold">
                                <option value="eleven_v4">🌟 Eleven v4（最新旗艦・最逼真泰語口音）</option>
                                <option value="eleven_v4_turbo">⚡ Eleven v4 Turbo（v4 低延遲實時版）</option>
                                <option value="eleven_v3">🎭 Eleven v3（高表現力多語言）</option>
                                <option value="eleven_flash_v2_5">💨 Flash v2.5（極速・額度慳一半）</option>
                                <option value="eleven_multilingual_v2">🎵 Multilingual v2（穩定長文）</option>
                                <option value="custom">✨ 自訂 Model ID…</option>
                            </select>
                        </div>
                        <div>
                            <label class="block text-xs font-bold text-slate-700 mb-1">選擇聲線</label>
                            <select id="tts-el-voice" onchange="toggleElevenCustomVoiceInput()" class="w-full p-2.5 bg-white border rounded-xl text-xs font-bold">
                                ${ELEVENLABS_PRESET_VOICES.map(v => `<option value="${v.id}">${v.label}</option>`).join('')}
                            </select>
                        </div>
                    </div>
                    <div id="tts-el-custom-model-wrap" class="hidden">
                        <label class="block text-xs font-bold text-slate-700 mb-1">自訂 Model ID</label>
                        <input id="tts-el-custom-model" type="text" placeholder="例如：eleven_v4 或其他官方 model_id" class="w-full p-2.5 bg-white border rounded-xl text-sm">
                    </div>
                    <div id="tts-el-custom-wrap" class="hidden">
                        <label class="block text-xs font-bold text-slate-700 mb-1">自訂 Voice ID（可喺 ElevenLabs Voice Library 搜尋 "Thai" 複製 Voice ID）</label>
                        <input id="tts-el-custom-id" type="text" placeholder="貼上 Voice ID，例如 21m00Tcm4TlvDq8ikWAM" class="w-full p-2.5 bg-white border rounded-xl text-sm">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1">ElevenLabs API Key（只存於你本機瀏覽器）</label>
                        <input id="tts-el-key" type="password" placeholder="貼上 sk_ 開頭嘅 ElevenLabs API Key" class="w-full p-2.5 bg-white border rounded-xl text-sm outline-none focus:ring-2 focus:ring-violet-500">
                    </div>
                    <div class="text-[11px] text-slate-600 bg-white border border-violet-100 rounded-xl p-2.5">
                        💡 去 <a href="https://elevenlabs.io" target="_blank" rel="noopener" class="underline text-violet-700 font-bold">elevenlabs.io</a> 免費註冊即送每月 10,000 額度；<b>Eleven v4 / v4 Turbo</b> 支援 90+ 語言並已自動鎖定地道泰語口音（<code>language_code: "th"</code>）！
                    </div>
                </div>

                <!-- Speed + Test -->
                <div class="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <label class="flex items-center gap-2 text-xs font-bold text-slate-700">
                        <span>語速：</span>
                        <select id="tts-modal-rate" class="p-2 border rounded-xl bg-slate-50 text-xs font-bold">
                            <option value="0.7">0.7x 慢聽拆字</option>
                            <option value="0.85">0.85x 清晰練習</option>
                            <option value="0.9" selected>0.9x 標準</option>
                            <option value="1.0">1.0x 常速</option>
                            <option value="1.15">1.15x 實戰快講</option>
                        </select>
                    </label>
                    <button type="button" onclick="testTtsFromModal()" class="px-4 py-2 bg-cyan-700 text-white rounded-xl text-xs font-bold hover:bg-cyan-800 transition">▶ 試聽泰文示範句</button>
                </div>
                <div id="tts-modal-status" class="text-xs min-h-[16px]"></div>

                <div class="flex justify-end gap-2 pt-2 border-t">
                    <button type="button" onclick="closeTtsSettingsModal()" class="px-4 py-2.5 bg-slate-100 text-slate-700 rounded-xl text-sm font-bold">取消</button>
                    <button type="button" onclick="saveTtsSettingsFromModal()" class="px-5 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-black hover:bg-slate-800">儲存並套用全站</button>
                </div>
            </div>
        </div>`;
    modal.addEventListener('click', (e) => {
        if (e.target === modal) closeTtsSettingsModal();
    });
    document.body.appendChild(modal);
}

document.addEventListener('DOMContentLoaded', () => {
    ensureTtsModalExists();
    loadTtsBrowserVoices();
    updateTtsHeaderBadges();
    // Chrome loads cloud voices asynchronously a short moment after page load
    setTimeout(loadTtsBrowserVoices, 600);
});
