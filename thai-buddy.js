// =====================
// Thai Buddy Page: Custom Authentic Thai Tutor / Local Friend Chat
// Features:
// - Custom Thai Tutor Persona Creator (Nickname, Vibe, Slang Level, Interests, Local Culture)
// - Authentic LINE-style colloquial Thai text conversation + Cantonese coaching
// - Real-time Thai Typing Speed Tracker (CPM, WPM, Personal Best, Daily Char Count)
// - Built-in Thai Slang & Trend Cheat Sheet (2025-2026) + Slang Typing Sprint
// - Direct sync with main app's DeepSeek API Key, SRS (thai_srs), Custom Vocab, and Daily Activity
// =====================

const BUDDY_PERSONAS_KEY = 'thai_buddy_personas_v1';
const BUDDY_ACTIVE_ID_KEY = 'thai_buddy_active_id_v1';
const BUDDY_CHATS_KEY = 'thai_buddy_chats_v1';
const BUDDY_TYPING_STATS_KEY = 'thai_buddy_typing_stats_v1';
const LS_SRS_KEY = 'thai_srs';
const LS_CUSTOM_VOCAB_KEY = 'thai_custom_vocab';
const LS_DAILY_KEY = 'cutfl_daily';

const DEFAULT_BUDDY_PERSONAS = [
    {
        id: 'p-mint',
        avatar: '🧋',
        name: 'พี่มิ้นท์ (Phi Mint)',
        role: '曼谷 Thonglor 潮人咖啡師兼生活方式達人',
        age: '28 歲 · 曼谷土生土長',
        tone: 'พี่/น้อง（親切前輩＋朋友口吻，多用 นะ / เลย / จ้า / มั้ย）',
        slangLevel: 'medium',
        interests: '曼谷新開 Cafe、泰國美食、週末市集、最新泰網潮語與日常八卦',
        customNote: '超鍾意分享曼谷隱藏版好食好玩，好識照顧香港朋友，會自然咁帶出最新泰文潮語同泰國文化潛規則。',
        openingTh: 'หวัดดีจ้า! พี่มิ้นท์นะ วันนี้เป็นไงบ้าง เหนื่อยมั้ย? เพิ่งชงชาไทยเย็นเสร็จเลย แวะมาเม้าท์กันหน่อยป่ะ ช่วงนี้กำลังอินเรื่องอะไรอยู่ เล่าให้พี่ฟังหน่อยสิ 😄',
        openingZh: '哈囉！我係 Mint 姐呀～今日點呀，攰唔攰？啱啱沖完杯凍泰奶，過嚟吹陣水好唔好呀？最近沉迷緊啲咩，講俾我聽吓啦！'
    },
    {
        id: 'n-boss',
        avatar: '🔥',
        name: 'น้องบอส (Nong Boss)',
        role: 'Siam Square Gen-Z 潮流達人・泰劇／T-Pop／TikTok 百科',
        age: '23 歲 · 曼谷大學剛畢業',
        tone: 'เพื่อนสนิท（超貼地平輩吹水，多用 แก / ป่ะ / เว่อร์ / จึ้ง / ฉ่ำ）',
        slangLevel: 'high',
        interests: '最新泰國 TikTok 熱話、Gen-Z 潮語、T-Pop、泰劇、曼谷打卡熱點',
        customNote: '講嘢超有活力、最熟泰國最新網絡 slang（จึ้ง、ใจฟู、ช็อตฟีล、ทำถึง、ติดแกรม 等），專門教你睇得明泰國後生仔 IG / TikTok 留言！',
        openingTh: 'เฮ้ยยย หวัดดี! เราบอสนะ วันนี้ฟีลเป็นไงบ้าง ชีวิตสู้กลับอยู่มั้ยเนี่ย 😂 มาฝึกพิมพ์ไทยแบบวัยรุ่นสยามกันป่ะ อยากรู้ศัพท์แสลงคำไหนที่กำลังไวรัลอยู่ตอนนี้ ถามมาได้เลย เดี๋ยวจัดให้แบบฉ่ำ ๆ!',
        openingZh: '喂～哈囉！我係 Boss 呀！今日 mood 點呀，有冇被生活暴擊緊呀？一齊練吓 Siam 後生仔式打泰文吹水啦！想知最近邊個爆紅潮語，隨時問我，包你學到足！'
    },
    {
        id: 'p-jay',
        avatar: '💼',
        name: 'พี่เจ (Phi Jay)',
        role: '曼谷斜槓創業者・泰國在地商務＆美食通',
        age: '34 歲 · 曼谷做緊品牌同批發',
        tone: 'เป็นกันเองแต่สุภาพ（親切自然又得體，用 ผม/คุณ หรือ พี่/น้อง，夾雜日常商業口語）',
        slangLevel: 'medium',
        interests: '泰國副業與小生意趨勢、曼谷批發市場、泰國人消費心態、泰國職場文化、地道街頭美食',
        customNote: '好了解泰國人做生意同溝通嘅文化（例如 เกรงใจ、面子文化、用 LINE 傾生意習慣），平時用輕鬆口語傾偈，亦會教你點樣同泰國合作夥伴打字傾得又自然又討喜。',
        openingTh: 'สวัสดีครับ ผมเจนะ ยินดีที่ได้รู้จักครับ! ได้ยินว่ากำลังสนใจตลาดไทยอยู่ด้วยเหรอ ช่วงนี้ที่กรุงเทพฯ เทรนด์ลูกค้าเปลี่ยนไวมากเลย ว่าง ๆ มาแชทคุยเล่นอัปเดตเรื่องไทย ๆ กันครับ วันนี้กินข้าวหรือยังครับเนี่ย?',
        openingZh: '你好呀，我係 Jay！好高興認識你！聽講你對泰國市場都有興趣？最近曼谷客人嘅潮流轉得好快㗎。得閒一齊打字吹吓水、update 吓泰國近況啦！你今日食咗飯未呀？'
    },
    {
        id: 'k-praew',
        avatar: '🌿',
        name: 'ครูแพรว (Kru Praew)',
        role: '溫柔貼地泰文口語導師・清邁／曼谷雙城文化達人',
        age: '30 歲 · 專教香港及台灣學生',
        tone: 'อ่อนโยน เป็นกันเอง（溫柔親切，口語自然但句式清楚，適合中級過渡去地道口語）',
        slangLevel: 'light',
        interests: '泰國節日習俗、清邁慢活、泰北與曼谷文化差異、日常實用口語、CU-TFL 口語加分技巧',
        customNote: '最擅長用淺白地道嘅泰文口語陪你日日練打字，仲會溫柔咁指出香港人寫泰文時最易俾泰國人睇出係「翻譯腔」嘅細節。',
        openingTh: 'สวัสดีค่ะ ครูแพรวนะคะ วันนี้อากาศที่ฮ่องกงเป็นยังไงบ้างคะ? ไม่ต้องเกร็งนะ พิมพ์ภาษาไทยคุยกันสบาย ๆ เหมือนคุยกับเพื่อนได้เลย ผิดตรงไหนเดี๋ยวแพรวช่วยเกลาให้เป็นธรรมชาติเองค่ะ 😊',
        openingZh: '你好呀，我係 Praew 老師～香港今日天氣點呀？唔使緊張㗎，當同朋友咁輕鬆打泰文傾偈就得，邊度唔自然我會幫你執到最地道！'
    }
];

const HOT_THAI_SLANGS = [
    { th: 'จึ้ง', pron: 'jûeng', zh: '超正、驚豔、勁到震', ex: 'ร้านนี้กาแฟจึ้งมาก ต้องมาลองนะ!（呢間咖啡正到爆，一定要試！）', tag: '潮流熱詞' },
    { th: 'ใจฟู', pron: 'jai-fuu', zh: '心花怒放、被治癒到好開心', ex: 'ได้ยินคำชมแบบนี้แล้วใจฟูเลยอะ（聽到你咁讚我即刻好開心呀）', tag: '情緒日常' },
    { th: 'ทำถึง', pron: 'tham-thǔeng', zh: '做到極致、超到位、神還原', ex: 'แพ็กเกจแบรนด์นี้ทำถึงมาก ดูแพงสุด ๆ（呢個牌子包裝做到極致，睇落超高級）', tag: '潮流熱詞' },
    { th: 'ช็อตฟีล', pron: 'chót-fiil', zh: '掃興、突然破壞氣氛', ex: 'กำลังคุยสนุก ๆ อยู่ดี ๆ ฝนตก ช็อตฟีลมาก（本來傾得咁開心無啦啦落雨，勁掃興）', tag: '聊天必備' },
    { th: 'ฉ่ำ', pron: 'chàm', zh: '滿滿、超豐富、爽到爆', ex: 'วันหยุดนี้นอนพักแบบฉ่ำ ๆ ไปเลย（呢個假期瞓到飽一飽！）', tag: '潮流熱詞' },
    { th: 'ติดแกรม', pron: 'tìt-graem', zh: '講究質感/儀式感/Glam風', ex: 'ช่วงนี้คาเฟ่แถวทองหล่อเน้นฟีลติดแกรมกันหมดเลย（最近 Thonglor 啲 Cafe 全部走精緻質感風）', tag: '最新潮流' },
    { th: 'อ่อม', pron: 'òm', zh: '悶、冇氣氛、表現麻麻', ex: 'งานอีเวนต์วันนี้แอบอ่อมนิดนึง คนน้อยกว่าที่คิด（今日個活動有啲靜，人比想像中少）', tag: 'Gen-Z' },
    { th: 'แกง', pron: 'kaeng', zh: '整蠱、出賣朋友（例：Post 朋友醜相）', ex: 'อย่าแกงกันดิ รูปนั้นหน้าพี่เหวอมาก!（唔好整蠱我啦，果張相我個樣超呆！）', tag: '聊天必備' },
    { th: 'นอยด์', pron: 'noi', zh: '焦慮、胡思亂想、唔開心', ex: 'อย่านอยด์ไปเลย เดี๋ยวพรุ่งนี้ก็ดีขึ้นนะ（唔好諗咁多唔開心啦，聽日會好返㗎）', tag: '情緒日常' },
    { th: 'ปังมาก', pron: 'pang mâak', zh: '超掂、爆紅、大成功', ex: 'ไอเดียธุรกิจนี้ปังมากเลยนะ น่าจะขายดีแน่ ๆ（呢個生意諗法超掂，一定好賣！）', tag: '商務＋日常' },
    { th: 'สู้ชีวิต', pron: 'sûu chii-wít', zh: '搏命生活、生活好艱難但頂硬上', ex: 'รถติดสองชั่วโมง ชีวิตสู้กลับมากวันนี้（塞咗兩個鐘車，今日生活暴擊我呀）', tag: '自嘲必備' },
    { th: 'ตัวแม่', pron: 'tua-mâe', zh: '天后級、行內頂尖高手', ex: 'เรื่องหาของอร่อยที่กรุงเทพฯ พี่มิ้นท์คือตัวแม่เลย（講起搵曼谷好嘢食，Mint 姐係專家級！）', tag: '潮流熱詞' },
    { th: 'เดอะแบก', pron: 'doe-bàek', zh: '撐起成隊嘅人、Carry 全場', ex: 'โปรเจกต์นี้คุณเป็นเดอะแบกของทีมเลยนะเนี่ย（呢個項目你簡直 Carry 晒全隊！）', tag: '職場口語' },
    { th: 'เกรงใจ', pron: 'kreeng-jai', zh: '唔好意思麻煩人（泰國核心文化）', ex: 'ไม่ต้องเกรงใจนะ มีอะไรทักไลน์มาได้เลย（唔使客氣呀，有咩直接 LINE 我就得）', tag: '泰國文化' }
];

const STARTER_TOPICS = [
    { label: '🔥 最近泰國興咩潮語？', text: 'ช่วงนี้ที่ไทยมีศัพท์แสลงหรือเทรนด์อะไรกำลังฮิตบ้างครับ เล่าให้ฟังหน่อยสิ' },
    { label: '🍜 曼谷有咩隱藏美食？', text: 'ถ้าไปกรุงเทพฯ รอบหน้า มีร้านอาหารโลคอลที่คนไทยชอบไปกินแนะนำมั้ยครับ' },
    { label: '💼 泰國人點睇線上買嘢？', text: 'คนไทยเดี๋ยวนี้ชอบซื้อของออนไลน์ช่องทางไหนมากที่สุดครับ พวก TikTok Shop หรือ Shopee' },
    { label: '☕ 傾吓今日過得點', text: 'วันนี้ทำงานเหนื่อยนิดหน่อยครับ แต่ยังอยากมาฝึกพิมพ์ภาษาไทยคุยเล่นด้วยนะ' },
    { label: '🎬 最近泰國有咩熱話？', text: 'ช่วงนี้ในโซเชียลไทยเขากำลังคุยเรื่องอะไรกันอยู่ครับ มีดราม่าหรือข่าวสนุก ๆ มั้ย' },
    { label: '🛍️ 週末行市集攻略', text: 'เสาร์อาทิตย์นี้คนกรุงเทพฯ ชอบไปเดินเที่ยวที่ไหนกันครับ นอกจากจตุจักรแล้วมีที่อื่นอีกมั้ย' }
];

let buddyPersonas = [];
let activePersonaId = 'p-mint';
let buddyChats = {}; // { personaId: [ { role, th, zh, slangs, polish, quickReplies, typingMeta, ts } ] }
let buddyBusy = false;
let showAllBuddyZh = true;

// Typing speed measurement state
let typingStartMs = 0;
let typingTimerHandle = null;
let sprintCurrent = null;
let sprintStartMs = 0;

// ---------- Helpers ----------
function esc(v) {
    return String(v || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function readDeepSeekKey() {
    let key = String(localStorage.getItem('deepseek_api_key') || '').trim().replace(/^Bearer\s+/i, '').replace(/^["']|["']$/g, '').trim();
    if (!key) {
        const legacy = String(localStorage.getItem('gemini_api_key') || '').trim();
        if (legacy.startsWith('sk-')) {
            key = legacy;
            localStorage.setItem('deepseek_api_key', key);
        }
    }
    return key;
}

function getTtsRate() {
    const saved = parseFloat(localStorage.getItem('thai_tts_rate'));
    return Number.isFinite(saved) && saved >= 0.5 && saved <= 1.5 ? saved : 0.95;
}

function setBuddyTtsRate(val) {
    const parsed = parseFloat(val);
    if (Number.isFinite(parsed)) localStorage.setItem('thai_tts_rate', String(parsed));
}

let ttsVoices = [];
if ('speechSynthesis' in window) {
    ttsVoices = window.speechSynthesis.getVoices();
    window.speechSynthesis.onvoiceschanged = () => { ttsVoices = window.speechSynthesis.getVoices(); };
}

function playThaiAudio(text) {
    if (!text) return;
    if (typeof thaiTtsPlay === 'function') {
        thaiTtsPlay(text);
        return;
    }
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'th-TH';
    u.rate = getTtsRate();
    const thVoice = ttsVoices.find(v => v.lang && v.lang.toLowerCase().includes('th'));
    if (thVoice) u.voice = thVoice;
    window.speechSynthesis.speak(u);
}

function countThaiChars(str) {
    return (String(str || '').match(/[\u0E00-\u0E7F]/g) || []).length;
}

function saveWordToSharedSrs(thai, meaning, pron, btn) {
    const word = String(thai || '').trim();
    if (!word) return;
    try {
        const custom = JSON.parse(localStorage.getItem(LS_CUSTOM_VOCAB_KEY) || '{}');
        custom[word] = {
            thai: word,
            traditional: meaning || custom[word]?.traditional || '',
            pronunciation: pron || custom[word]?.pronunciation || '',
            category: '🇹🇭 泰語拍檔潮語'
        };
        localStorage.setItem(LS_CUSTOM_VOCAB_KEY, JSON.stringify(custom));

        const srs = JSON.parse(localStorage.getItem(LS_SRS_KEY) || '{}');
        if (!srs[word]) {
            srs[word] = { box: 0, due: todayKey(), meaning: meaning || '', pron: pron || '', category: '🇹🇭 泰語拍檔潮語' };
        } else {
            if (!srs[word].meaning && meaning) srs[word].meaning = meaning;
            if (!srs[word].pron && pron) srs[word].pron = pron;
        }
        localStorage.setItem(LS_SRS_KEY, JSON.stringify(srs));
    } catch (e) {
        console.warn('SRS save failed:', e);
    }
    if (btn) {
        btn.textContent = '✓ 已入 SRS';
        btn.disabled = true;
        btn.className = 'px-2 py-0.5 rounded-lg text-[11px] font-bold bg-emerald-100 text-emerald-700';
    }
}

function saveWordToSharedVocabBank(thai, meaning, pron, remark, btn) {
    if (typeof addWordToVocabBank !== 'function') return;
    const res = addWordToVocabBank({
        thai,
        traditional: meaning || '',
        pronunciation: pron || '',
        remark: remark || '',
        category: '🇹🇭 泰語拍檔潮語'
    });
    if (btn && (res.status === 'added' || res.status === 'exists')) {
        btn.textContent = res.status === 'added' ? '✓ 已入庫' : '✓ 庫已有';
        btn.disabled = true;
        btn.className = res.status === 'added'
            ? 'px-2 py-0.5 rounded-lg text-[11px] font-bold bg-emerald-100 text-emerald-700 border border-emerald-200'
            : 'px-2 py-0.5 rounded-lg text-[11px] font-bold bg-slate-200 text-slate-500';
    }
}

function recordSharedDailyWriting() {
    try {
        const store = JSON.parse(localStorage.getItem(LS_DAILY_KEY) || '{}');
        const k = todayKey();
        if (!store[k]) {
            store[k] = { listening: { attempted: 0, correct: 0 }, reading: { attempted: 0, correct: 0 }, srs: 0, speaking: 0, writing: 0 };
        }
        store[k].writing = (store[k].writing || 0) + 1;
        localStorage.setItem(LS_DAILY_KEY, JSON.stringify(store));
    } catch (e) {}
}

// ---------- Persistence ----------
function loadBuddyState() {
    try {
        const savedP = JSON.parse(localStorage.getItem(BUDDY_PERSONAS_KEY) || 'null');
        buddyPersonas = Array.isArray(savedP) && savedP.length ? savedP : JSON.parse(JSON.stringify(DEFAULT_BUDDY_PERSONAS));
    } catch (e) {
        buddyPersonas = JSON.parse(JSON.stringify(DEFAULT_BUDDY_PERSONAS));
    }
    activePersonaId = localStorage.getItem(BUDDY_ACTIVE_ID_KEY) || buddyPersonas[0].id;
    if (!buddyPersonas.some(p => p.id === activePersonaId)) activePersonaId = buddyPersonas[0].id;

    try {
        buddyChats = JSON.parse(localStorage.getItem(BUDDY_CHATS_KEY) || '{}');
    } catch (e) {
        buddyChats = {};
    }
}

function saveBuddyPersonas() {
    localStorage.setItem(BUDDY_PERSONAS_KEY, JSON.stringify(buddyPersonas));
    localStorage.setItem(BUDDY_ACTIVE_ID_KEY, activePersonaId);
}

function saveBuddyChats() {
    // Keep last 40 messages per persona to stay well within localStorage quota
    const trimmed = {};
    Object.keys(buddyChats).forEach(pid => {
        trimmed[pid] = (buddyChats[pid] || []).slice(-40);
    });
    try { localStorage.setItem(BUDDY_CHATS_KEY, JSON.stringify(trimmed)); } catch (e) {}
}

function getActivePersona() {
    return buddyPersonas.find(p => p.id === activePersonaId) || buddyPersonas[0];
}

// ---------- Typing Speed Tracker ----------
function getTypingStats() {
    const today = todayKey();
    const fallback = { todayKey: today, todayChars: 0, todayMsgs: 0, bestCpm: 0, recentCpms: [] };
    try {
        const s = JSON.parse(localStorage.getItem(BUDDY_TYPING_STATS_KEY) || 'null') || fallback;
        if (s.todayKey !== today) {
            s.todayKey = today;
            s.todayChars = 0;
            s.todayMsgs = 0;
        }
        return s;
    } catch (e) {
        return fallback;
    }
}

function saveTypingStats(stats) {
    localStorage.setItem(BUDDY_TYPING_STATS_KEY, JSON.stringify(stats));
    renderTypingStatsBar();
}

function renderTypingStatsBar() {
    const stats = getTypingStats();
    const avgCpm = stats.recentCpms.length
        ? Math.round(stats.recentCpms.reduce((a, b) => a + b, 0) / stats.recentCpms.length)
        : 0;
    const elToday = document.getElementById('typing-today-chars');
    const elAvg = document.getElementById('typing-avg-cpm');
    const elBest = document.getElementById('typing-best-cpm');
    if (elToday) elToday.textContent = `${stats.todayChars} 字`;
    if (elAvg) elAvg.textContent = avgCpm ? `${avgCpm} 字/分` : '--';
    if (elBest) elBest.textContent = stats.bestCpm ? `${stats.bestCpm} 字/分` : '--';
}

function handleBuddyInputTyping() {
    const input = document.getElementById('buddy-input');
    const liveEl = document.getElementById('typing-live-speed');
    if (!input || !liveEl) return;
    const text = input.value;
    const thChars = countThaiChars(text);
    if (!text.trim()) {
        typingStartMs = 0;
        if (typingTimerHandle) { clearInterval(typingTimerHandle); typingTimerHandle = null; }
        liveEl.textContent = '⌨️ 開始打泰文即自動計速';
        return;
    }
    if (!typingStartMs && thChars > 0) {
        typingStartMs = Date.now();
        if (!typingTimerHandle) {
            typingTimerHandle = setInterval(updateLiveTypingSpeed, 400);
        }
    }
    updateLiveTypingSpeed();
}

function updateLiveTypingSpeed() {
    const input = document.getElementById('buddy-input');
    const liveEl = document.getElementById('typing-live-speed');
    if (!input || !liveEl || !typingStartMs) return;
    const thChars = countThaiChars(input.value);
    const sec = Math.max(1, (Date.now() - typingStartMs) / 1000);
    const cpm = Math.round((thChars / sec) * 60);
    liveEl.textContent = `⌨️ 打緊 ${thChars} 泰文字 · 即時速度 ${cpm} 字/分`;
}

function finalizeTypingMeasurement(text) {
    const thChars = countThaiChars(text);
    let meta = null;
    if (typingStartMs && thChars >= 3) {
        const sec = Math.max(1.5, (Date.now() - typingStartMs) / 1000);
        const cpm = Math.min(400, Math.round((thChars / sec) * 60));
        meta = { thChars, sec: Math.round(sec), cpm };

        const stats = getTypingStats();
        stats.todayChars += thChars;
        stats.todayMsgs += 1;
        stats.recentCpms = stats.recentCpms.concat([cpm]).slice(-15);
        if (cpm > stats.bestCpm) stats.bestCpm = cpm;
        saveTypingStats(stats);
    } else if (thChars > 0) {
        const stats = getTypingStats();
        stats.todayChars += thChars;
        stats.todayMsgs += 1;
        saveTypingStats(stats);
    }
    typingStartMs = 0;
    if (typingTimerHandle) { clearInterval(typingTimerHandle); typingTimerHandle = null; }
    const liveEl = document.getElementById('typing-live-speed');
    if (liveEl) liveEl.textContent = meta ? `🚀 上句速度：${meta.cpm} 字/分（${meta.thChars} 泰文字）` : '⌨️ 開始打泰文即自動計速';
    return meta;
}

// ---------- Persona List & Creator Modal ----------
function renderPersonaList() {
    const list = document.getElementById('persona-list');
    if (!list) return;
    list.innerHTML = '';
    buddyPersonas.forEach(p => {
        const active = p.id === activePersonaId;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `w-full text-left p-3 rounded-2xl border-2 transition flex items-start gap-3 ${active ? 'border-emerald-500 bg-emerald-50/70 shadow-sm' : 'border-slate-100 bg-white hover:border-emerald-200'}`;
        btn.innerHTML = `
            <div class="w-10 h-10 rounded-2xl bg-slate-100 flex items-center justify-center text-xl shrink-0">${esc(p.avatar || '🇹🇭')}</div>
            <div class="min-w-0 flex-1">
                <div class="font-black text-sm text-slate-900 truncate thai-font">${esc(p.name)}</div>
                <div class="text-[11px] text-slate-500 truncate mt-0.5">${esc(p.role)}</div>
            </div>`;
        btn.onclick = () => selectPersona(p.id);
        list.appendChild(btn);
    });
}

function selectPersona(id) {
    activePersonaId = id;
    saveBuddyPersonas();
    renderPersonaList();
    renderActiveChatHeader();
    ensureOpeningMessage();
    renderChatMessages();
}

function openPersonaModal(editCurrent) {
    const modal = document.getElementById('persona-modal');
    if (!modal) return;
    const p = editCurrent ? getActivePersona() : null;
    document.getElementById('pm-mode').value = p ? p.id : '';
    document.getElementById('pm-title').textContent = p ? `編輯導師：${p.name}` : '✨ 創造專屬 AI 泰文導師';
    document.getElementById('pm-avatar').value = p ? (p.avatar || '🇹🇭') : '😎';
    document.getElementById('pm-name').value = p ? p.name : '';
    document.getElementById('pm-role').value = p ? p.role : '';
    document.getElementById('pm-age').value = p ? (p.age || '') : '27 歲 · 曼谷人';
    document.getElementById('pm-tone').value = p ? p.tone : 'พี่/น้อง（親切自然，多用 นะ / เลย / มั้ย / ป่ะ）';
    document.getElementById('pm-slang').value = p ? (p.slangLevel || 'medium') : 'high';
    document.getElementById('pm-interests').value = p ? p.interests : '曼谷美食咖啡、最新泰網潮語、泰國潮流熱話、生活文化';
    document.getElementById('pm-note').value = p ? (p.customNote || '') : '';
    const delBtn = document.getElementById('pm-delete-btn');
    if (delBtn) delBtn.classList.toggle('hidden', !p || buddyPersonas.length <= 1);
    modal.classList.remove('hidden');
}

function closePersonaModal() {
    document.getElementById('persona-modal')?.classList.add('hidden');
}

function savePersonaFromModal(event) {
    if (event) event.preventDefault();
    const editId = document.getElementById('pm-mode').value;
    const name = document.getElementById('pm-name').value.trim();
    const role = document.getElementById('pm-role').value.trim();
    if (!name || !role) {
        alert('請填寫導師暱稱同角色背景！');
        return;
    }
    const data = {
        id: editId || ('custom-' + Date.now()),
        avatar: document.getElementById('pm-avatar').value.trim() || '🇹🇭',
        name,
        role,
        age: document.getElementById('pm-age').value.trim() || '曼谷在地人',
        tone: document.getElementById('pm-tone').value.trim(),
        slangLevel: document.getElementById('pm-slang').value || 'medium',
        interests: document.getElementById('pm-interests').value.trim(),
        customNote: document.getElementById('pm-note').value.trim(),
        openingTh: `หวัดดีจ้า! เราชื่อ${name.split(' ')[0]}นะ ยินดีที่ได้คุยกัน! วันนี้เป็นไงบ้าง มาแชทภาษาไทยเล่นกันป่ะ มีเรื่องอะไรอยากเม้าท์หรืออยากรู้เรื่องไทย ๆ ทักมาได้เลยนะ 😄`,
        openingZh: `哈囉！我係 ${name}，好開心同你傾偈！今日過得點呀？一齊用泰文打字吹吓水，有咩泰國嘢想知隨時問我啦！`
    };

    if (editId) {
        const idx = buddyPersonas.findIndex(p => p.id === editId);
        if (idx !== -1) {
            data.openingTh = buddyPersonas[idx].openingTh || data.openingTh;
            data.openingZh = buddyPersonas[idx].openingZh || data.openingZh;
            buddyPersonas[idx] = data;
        }
    } else {
        buddyPersonas.unshift(data);
        activePersonaId = data.id;
    }
    saveBuddyPersonas();
    closePersonaModal();
    renderPersonaList();
    renderActiveChatHeader();
    ensureOpeningMessage();
    renderChatMessages();
}

function deleteCurrentPersona() {
    if (buddyPersonas.length <= 1) return;
    const p = getActivePersona();
    if (!confirm(`確定要刪除導師「${p.name}」同佢嘅對話紀錄嗎？`)) return;
    buddyPersonas = buddyPersonas.filter(x => x.id !== p.id);
    delete buddyChats[p.id];
    activePersonaId = buddyPersonas[0].id;
    saveBuddyPersonas();
    saveBuddyChats();
    closePersonaModal();
    selectPersona(activePersonaId);
}

// ---------- Chat UI & Messaging ----------
function renderActiveChatHeader() {
    const p = getActivePersona();
    const slangMap = { light: '輕度口語', medium: '地道曼谷口語', high: '🔥 重度最新潮語' };
    document.getElementById('chat-header-avatar').textContent = p.avatar || '🇹🇭';
    document.getElementById('chat-header-name').textContent = p.name;
    document.getElementById('chat-header-role').textContent = `${p.role} · ${p.age || ''}`;
    document.getElementById('chat-header-slang').textContent = slangMap[p.slangLevel] || '地道曼谷口語';
}

function ensureOpeningMessage() {
    const p = getActivePersona();
    if (!buddyChats[p.id] || !buddyChats[p.id].length) {
        buddyChats[p.id] = [{
            role: 'assistant',
            th: p.openingTh,
            zh: p.openingZh,
            slangs: [],
            quickReplies: [
                'หวัดดีครับ! วันนี้สบายดีเลย ช่วงนี้ที่ไทยมีอะไรฮิตบ้างอะ',
                'เหนื่อยนิดหน่อยครับ แต่อยากมาฝึกพิมพ์ไทยคุยเล่นด้วยนะ'
            ],
            ts: Date.now()
        }];
        saveBuddyChats();
    }
}

function clearCurrentBuddyChat() {
    const p = getActivePersona();
    if (!confirm(`要重新開始同「${p.name}」嘅新對話嗎？`)) return;
    buddyChats[p.id] = [];
    ensureOpeningMessage();
    renderChatMessages();
}

function toggleAllBuddyZh() {
    showAllBuddyZh = !showAllBuddyZh;
    const btn = document.getElementById('toggle-buddy-zh-btn');
    if (btn) btn.textContent = showAllBuddyZh ? '🙈 隱藏中譯' : '👁️ 顯示中譯';
    document.querySelectorAll('.buddy-zh-line').forEach(el => {
        el.classList.toggle('hidden', !showAllBuddyZh);
    });
}

function toggleKeyboardPanel() {
    document.getElementById('buddy-keyboard-drawer')?.classList.toggle('hidden');
}

function renderChatMessages() {
    const box = document.getElementById('buddy-messages');
    const quickBar = document.getElementById('buddy-quick-replies');
    if (!box) return;
    const p = getActivePersona();
    const msgs = buddyChats[p.id] || [];
    box.innerHTML = '';

    msgs.forEach((m) => {
        if (m.role === 'user') {
            const wrap = document.createElement('div');
            wrap.className = 'flex flex-col items-end space-y-1.5';

            const bubble = document.createElement('div');
            bubble.className = 'max-w-[85%] sm:max-w-xl bg-emerald-600 text-white rounded-3xl rounded-tr-md px-4 py-3 shadow-sm';
            bubble.innerHTML = `
                <div class="thai-font text-base leading-relaxed whitespace-pre-wrap">${esc(m.th)}</div>
                ${m.typingMeta ? `<div class="text-[10px] text-emerald-100 mt-1 text-right">⌨️ ${m.typingMeta.cpm} 字/分 · ${m.typingMeta.thChars} 泰文字</div>` : ''}`;
            wrap.appendChild(bubble);

            if (m.polish && (m.polish.natural_th || m.polish.tip_zh)) {
                const coach = document.createElement('div');
                coach.className = 'max-w-[85%] sm:max-w-xl bg-amber-50 border border-amber-200 rounded-2xl px-3.5 py-2.5 text-xs text-slate-700 space-y-1';
                if (m.polish.natural_th) {
                    const row = document.createElement('div');
                    row.innerHTML = `<span class="font-bold text-amber-800">✨ 泰國人 LINE 咁打更地道：</span><span class="thai-font font-bold text-slate-900">${esc(m.polish.natural_th)}</span> `;
                    const spk = document.createElement('button');
                    spk.type = 'button';
                    spk.className = 'ml-1 text-amber-700 hover:scale-110 transition';
                    spk.textContent = '🔊';
                    spk.onclick = () => playThaiAudio(m.polish.natural_th);
                    row.appendChild(spk);
                    coach.appendChild(row);
                }
                if (m.polish.tip_zh) {
                    const tip = document.createElement('div');
                    tip.className = 'text-slate-600 leading-relaxed';
                    tip.textContent = `💡 ${m.polish.tip_zh}`;
                    coach.appendChild(tip);
                }
                wrap.appendChild(coach);
            }
            box.appendChild(wrap);
        } else {
            const wrap = document.createElement('div');
            wrap.className = 'flex items-start gap-2.5 max-w-[92%] sm:max-w-2xl';

            const av = document.createElement('div');
            av.className = 'w-9 h-9 rounded-2xl bg-white border shadow-xs flex items-center justify-center text-lg shrink-0 mt-0.5';
            av.textContent = p.avatar || '🇹🇭';
            wrap.appendChild(av);

            const col = document.createElement('div');
            col.className = 'flex-1 min-w-0 space-y-2';

            const bubble = document.createElement('div');
            bubble.className = 'bg-white border border-slate-200 rounded-3xl rounded-tl-md p-4 shadow-xs';

            const topBar = document.createElement('div');
            topBar.className = 'flex items-center justify-between gap-2 mb-1.5';
            topBar.innerHTML = `<span class="text-[11px] font-bold text-emerald-700 thai-font">${esc(p.name)}</span>`;
            const btns = document.createElement('div');
            btns.className = 'flex items-center gap-1';
            const audioBtn = document.createElement('button');
            audioBtn.type = 'button';
            audioBtn.className = 'px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded-lg text-xs font-bold hover:bg-emerald-100';
            audioBtn.textContent = '🔊 聽';
            audioBtn.onclick = () => playThaiAudio(m.th);
            const zhBtn = document.createElement('button');
            zhBtn.type = 'button';
            zhBtn.className = 'px-2 py-0.5 bg-slate-100 text-slate-500 rounded-lg text-[11px] hover:bg-slate-200';
            zhBtn.textContent = '中譯';
            const addBankQuickBtn = document.createElement('button');
            addBankQuickBtn.type = 'button';
            addBankQuickBtn.className = 'px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded-lg text-[11px] font-bold hover:bg-indigo-100';
            addBankQuickBtn.textContent = '📚 記新字';
            addBankQuickBtn.onclick = () => { if (typeof openVocabBankModal === 'function') openVocabBankModal('add', { category: '🇹🇭 泰語拍檔潮語' }); };
            btns.appendChild(audioBtn);
            btns.appendChild(zhBtn);
            btns.appendChild(addBankQuickBtn);
            topBar.appendChild(btns);
            bubble.appendChild(topBar);

            const thEl = document.createElement('div');
            thEl.className = 'thai-font text-base sm:text-[17px] text-slate-900 leading-relaxed whitespace-pre-wrap';
            thEl.textContent = m.th || '';
            bubble.appendChild(thEl);

            const zhEl = document.createElement('div');
            zhEl.className = `buddy-zh-line mt-2.5 pt-2 border-t border-slate-100 text-xs text-slate-500 leading-relaxed ${showAllBuddyZh ? '' : 'hidden'}`;
            zhEl.textContent = m.zh || '';
            zhBtn.onclick = () => zhEl.classList.toggle('hidden');
            bubble.appendChild(zhEl);

            col.appendChild(bubble);

            // Slang / Cultural Breakdown Cards
            if (Array.isArray(m.slangs) && m.slangs.length) {
                const slangBox = document.createElement('div');
                slangBox.className = 'bg-sky-50/80 border border-sky-100 rounded-2xl p-3 space-y-2';
                slangBox.innerHTML = `<div class="text-[10px] font-black uppercase tracking-wider text-sky-700">🔥 今句潮語／地道表達拆解</div>`;
                m.slangs.forEach(sl => {
                    const inSrs = typeof isWordInSrsStore === 'function' ? isWordInSrsStore(sl.th) : false;
                    const inBank = typeof hasVocabInBank === 'function' ? Boolean(hasVocabInBank(sl.th)) : false;
                    const row = document.createElement('div');
                    row.className = 'flex items-start justify-between gap-2 bg-white rounded-xl px-3 py-2 border border-sky-100 text-xs';
                    const infoDiv = document.createElement('div');
                    infoDiv.className = 'min-w-0 flex-1';
                    infoDiv.innerHTML = `
                        <div><span class="thai-font font-black text-slate-900 text-sm">${esc(sl.th)}</span> <span class="text-slate-400 font-mono text-[11px]">${esc(sl.pron || '')}</span></div>
                        <div class="text-slate-700 font-medium mt-0.5">${esc(sl.zh || '')}${sl.vibe ? ` <span class="text-sky-700">· ${esc(sl.vibe)}</span>` : ''}</div>`;
                    const actDiv = document.createElement('div');
                    actDiv.className = 'flex flex-wrap items-center justify-end gap-1 shrink-0';
                    const pBtn = document.createElement('button');
                    pBtn.type = 'button';
                    pBtn.className = 'px-2 py-0.5 bg-slate-100 rounded-lg hover:bg-slate-200';
                    pBtn.textContent = '🔊';
                    pBtn.onclick = () => playThaiAudio(sl.th);
                    const sBtn = document.createElement('button');
                    sBtn.type = 'button';
                    sBtn.disabled = inSrs;
                    sBtn.className = inSrs
                        ? 'px-2 py-0.5 rounded-lg text-[11px] font-bold bg-emerald-100 text-emerald-700'
                        : 'px-2 py-0.5 bg-amber-500 text-white rounded-lg text-[11px] font-bold hover:bg-amber-600';
                    sBtn.textContent = inSrs ? '✓ 已入 SRS' : '＋SRS';
                    sBtn.onclick = () => saveWordToSharedSrs(sl.th, sl.zh, sl.pron, sBtn);
                    const bBtn = document.createElement('button');
                    bBtn.type = 'button';
                    bBtn.disabled = inBank;
                    bBtn.className = inBank
                        ? 'px-2 py-0.5 rounded-lg text-[11px] font-bold bg-slate-200 text-slate-500'
                        : 'px-2 py-0.5 bg-indigo-600 text-white rounded-lg text-[11px] font-bold hover:bg-indigo-700';
                    bBtn.textContent = inBank ? '✓ 庫已有' : '＋生字庫';
                    bBtn.onclick = () => saveWordToSharedVocabBank(sl.th, sl.zh, sl.pron, sl.vibe || '', bBtn);
                    actDiv.appendChild(pBtn);
                    actDiv.appendChild(sBtn);
                    actDiv.appendChild(bBtn);
                    row.appendChild(infoDiv);
                    row.appendChild(actDiv);
                    slangBox.appendChild(row);
                });
                col.appendChild(slangBox);
            }

            wrap.appendChild(col);
            box.appendChild(wrap);
        }
    });

    box.scrollTop = box.scrollHeight;

    // Show typing inspiration chips from the last assistant message
    if (quickBar) {
        const lastAi = [...msgs].reverse().find(m => m.role === 'assistant');
        const replies = lastAi?.quickReplies || [];
        if (replies.length) {
            quickBar.classList.remove('hidden');
            quickBar.innerHTML = `<span class="text-[10px] font-bold text-slate-400 shrink-0">💡 參考回覆（睇住自己打更有練打字效果，或點入框修改）：</span>`;
            replies.forEach(r => {
                const chip = document.createElement('button');
                chip.type = 'button';
                chip.className = 'px-3 py-1 bg-white border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50 rounded-full text-xs thai-font text-slate-700 transition';
                chip.textContent = r;
                chip.onclick = () => {
                    const input = document.getElementById('buddy-input');
                    if (input) { input.value = r; input.focus(); handleBuddyInputTyping(); }
                };
                quickBar.appendChild(chip);
            });
        } else {
            quickBar.classList.add('hidden');
        }
    }
}

async function sendBuddyMessage(event) {
    if (event) event.preventDefault();
    if (buddyBusy) return;
    const input = document.getElementById('buddy-input');
    const text = (input?.value || '').trim();
    if (!text) return;

    const apiKey = readDeepSeekKey();
    if (!apiKey) {
        document.getElementById('buddy-key-banner')?.classList.remove('hidden');
        document.getElementById('buddy-key-input')?.focus();
        return;
    }

    const typingMeta = finalizeTypingMeasurement(text);
    input.value = '';

    const p = getActivePersona();
    if (!buddyChats[p.id]) buddyChats[p.id] = [];
    const userMsgObj = { role: 'user', th: text, typingMeta, polish: null, ts: Date.now() };
    buddyChats[p.id].push(userMsgObj);
    saveBuddyChats();
    renderChatMessages();

    const box = document.getElementById('buddy-messages');
    const loading = document.createElement('div');
    loading.id = 'buddy-loading';
    loading.className = 'text-xs text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-2xl px-4 py-2.5 w-fit animate-pulse';
    loading.textContent = `⏳ ${p.name} 正在打字回覆緊…`;
    box.appendChild(loading);
    box.scrollTop = box.scrollHeight;

    buddyBusy = true;
    const sendBtn = document.getElementById('buddy-send-btn');
    if (sendBtn) sendBtn.disabled = true;

    const slangInstructions = {
        light: 'Use natural, warm spoken Thai with everyday particles (นะ, เลย, มั้ย) and occasionally introduce 1 mild modern slang.',
        medium: 'Text like a real Bangkok local on LINE: use authentic colloquial Thai (มั้ย, ป่ะ, อะ, เลย, จ้า, เนาะ) and naturally weave in 1-2 current Thai slangs (e.g. จึ้ง, ใจฟู, ทำถึง, ฉ่ำ, ปัง, ฟีล, ช็อตฟีล, ติดแกรม) when fitting.',
        high: 'Text like a super trendy Bangkok local / Thai social media native on LINE: rich in authentic 2025-2026 Thai slangs, Gen-Z expressions, playful particles (เว่อร์, ฉ่ำ, จึ้ง, ตัวแม่, อ่อม, แกง, สู้ชีวิต, ช็อตฟีล, ทำถึง, นอยด์), memes, and Bangkok cultural references.'
    };

    const recentHistory = buddyChats[p.id].slice(-12).map(m => `${m.role === 'assistant' ? p.name : 'Henry (Student)'}: ${m.th}`).join('\n');

    const prompt = `You are roleplaying an authentic native Thai person texting with Henry (a Hong Kong Cantonese speaker who wants to learn natural spoken Thai, Thai culture, latest Thai slangs/trends, and improve his Thai typing speed).

Your Persona:
- Name: ${p.name}
- Background: ${p.role} (${p.age || ''})
- Tone & Pronouns: ${p.tone}
- Slang Style: ${slangInstructions[p.slangLevel] || slangInstructions.medium}
- Interests & Local Culture: ${p.interests}
- Extra Personality: ${p.customNote || ''}

Recent LINE chat conversation:
${recentHistory}

Respond in PURE JSON (no markdown fences, no extra text) with this exact structure:
{
  "reply_th": "<2-4 lively, authentic Thai sentences texting back like a real Thai local on LINE; react naturally to what Henry said, share local Thai culture/trend tidbits when relevant, and ask an engaging casual follow-up question so he keeps typing Thai!>",
  "reply_zh": "<Natural Hong Kong Cantonese / Traditional Chinese translation of reply_th>",
  "slangs": [
    {"th":"<slang or colloquial Thai word/phrase you used in reply_th>","pron":"<romanization>","zh":"<concise Cantonese/Traditional Chinese meaning>","vibe":"<short usage note/cultural vibe in Cantonese>"}
  ],
  "user_polish": {
    "natural_th": "<How a real Thai local would casually text what Henry just wrote (even if his Thai was already good, offer an even more natural LINE-style phrasing)>",
    "tip_zh": "<1-2 concise, friendly Cantonese sentences: fix any spelling/tone-mark typo or textbook phrasing, and praise what he did well>"
  },
  "quick_replies": ["<1 short natural casual Thai reply Henry could type next>", "<1 alternative casual Thai reply>"]
}
Keep "slangs" to 1-3 items actually present in reply_th.`;

    try {
        const res = await fetch('https://api.deepseek.com/chat/completions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
            body: JSON.stringify({
                model: 'deepseek-flash',
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.78,
                thinking: { type: 'disabled' }
            })
        });
        if (!res.ok) {
            const errData = await res.json().catch(() => ({}));
            throw new Error(errData.error?.message || `DeepSeek HTTP ${res.status}`);
        }
        const data = await res.json();
        let rawText = data.choices?.[0]?.message?.content || data.choices?.[0]?.message?.reasoning_content || '';
        rawText = rawText.replace(/```json|```/g, '').trim();
        const obj = JSON.parse(rawText.slice(rawText.indexOf('{'), rawText.lastIndexOf('}') + 1));

        loading.remove();

        if (obj.user_polish) {
            userMsgObj.polish = obj.user_polish;
        }
        const aiMsg = {
            role: 'assistant',
            th: obj.reply_th || 'โอเคเลยจ้า เล่าต่อสิ!',
            zh: obj.reply_zh || '',
            slangs: Array.isArray(obj.slangs) ? obj.slangs : [],
            quickReplies: Array.isArray(obj.quick_replies) ? obj.quick_replies : [],
            ts: Date.now()
        };
        buddyChats[p.id].push(aiMsg);
        saveBuddyChats();
        renderChatMessages();
        recordSharedDailyWriting();

        if (document.getElementById('buddy-autoplay')?.checked) {
            playThaiAudio(aiMsg.th);
        }
    } catch (err) {
        loading.remove();
        buddyChats[p.id].pop();
        saveBuddyChats();
        const errDiv = document.createElement('div');
        errDiv.className = 'text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-2xl p-3';
        errDiv.textContent = `❌ 傳送失敗：${err.message}`;
        box.appendChild(errDiv);
    } finally {
        buddyBusy = false;
        if (sendBtn) sendBtn.disabled = false;
        document.getElementById('buddy-input')?.focus();
    }
}

// ---------- Starter Topics, Hot Slang Drawer & Slang Typing Sprint ----------
function renderStarterTopics() {
    const wrap = document.getElementById('buddy-starter-topics');
    if (!wrap) return;
    wrap.innerHTML = '';
    STARTER_TOPICS.forEach(t => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'whitespace-nowrap px-3 py-1.5 bg-white border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50 rounded-full text-xs font-bold text-slate-700 transition';
        btn.textContent = t.label;
        btn.onclick = () => {
            const input = document.getElementById('buddy-input');
            if (input) {
                input.value = t.text;
                input.focus();
                handleBuddyInputTyping();
            }
        };
        wrap.appendChild(btn);
    });
}

function renderHotSlangList() {
    const list = document.getElementById('hot-slang-list');
    if (!list) return;
    list.innerHTML = '';
    HOT_THAI_SLANGS.forEach(s => {
        const card = document.createElement('div');
        card.className = 'p-3 bg-slate-50 border border-slate-200/80 rounded-2xl space-y-1.5';
        card.innerHTML = `
            <div class="flex items-center justify-between gap-2">
                <div>
                    <span class="thai-font font-black text-base text-slate-900">${esc(s.th)}</span>
                    <span class="text-[10px] font-mono text-slate-400 ml-1">${esc(s.pron)}</span>
                </div>
                <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">${esc(s.tag)}</span>
            </div>
            <div class="text-xs font-bold text-slate-700">${esc(s.zh)}</div>
            <div class="text-[11px] text-slate-500 thai-font leading-relaxed">${esc(s.ex)}</div>`;
        const actions = document.createElement('div');
        actions.className = 'flex flex-wrap items-center gap-1.5 pt-1';

        const audioBtn = document.createElement('button');
        audioBtn.type = 'button';
        audioBtn.className = 'px-2 py-1 bg-white border rounded-lg text-[11px] font-bold text-slate-600 hover:bg-slate-100';
        audioBtn.textContent = '🔊';
        audioBtn.onclick = () => playThaiAudio(s.th);

        const useBtn = document.createElement('button');
        useBtn.type = 'button';
        useBtn.className = 'px-2.5 py-1 bg-emerald-600 text-white rounded-lg text-[11px] font-bold hover:bg-emerald-700';
        useBtn.textContent = '💬 用呢個詞傾偈';
        useBtn.onclick = () => {
            const input = document.getElementById('buddy-input');
            if (input) {
                input.value = `คำว่า "${s.th}" ใช้ยังไงให้เป็นธรรมชาติครับ ช่วยยกตัวอย่างในชีวิตจริงหน่อยสิ`;
                input.focus();
                handleBuddyInputTyping();
            }
        };

        const inSrs = typeof isWordInSrsStore === 'function' ? isWordInSrsStore(s.th) : false;
        const srsBtn = document.createElement('button');
        srsBtn.type = 'button';
        srsBtn.disabled = inSrs;
        srsBtn.className = inSrs
            ? 'px-2 py-1 rounded-lg text-[11px] font-bold bg-emerald-100 text-emerald-700'
            : 'px-2 py-1 bg-amber-500 text-white rounded-lg text-[11px] font-bold hover:bg-amber-600';
        srsBtn.textContent = inSrs ? '✓ SRS' : '＋SRS';
        srsBtn.onclick = () => saveWordToSharedSrs(s.th, s.zh, s.pron, srsBtn);

        const inBank = typeof hasVocabInBank === 'function' ? Boolean(hasVocabInBank(s.th)) : false;
        const bankBtn = document.createElement('button');
        bankBtn.type = 'button';
        bankBtn.disabled = inBank;
        bankBtn.className = inBank
            ? 'px-2 py-1 rounded-lg text-[11px] font-bold bg-slate-200 text-slate-500'
            : 'px-2 py-1 bg-indigo-600 text-white rounded-lg text-[11px] font-bold hover:bg-indigo-700';
        bankBtn.textContent = inBank ? '✓ 庫已有' : '＋生字庫';
        bankBtn.onclick = () => saveWordToSharedVocabBank(s.th, s.zh, s.pron, s.ex || '', bankBtn);

        actions.appendChild(audioBtn);
        actions.appendChild(useBtn);
        actions.appendChild(srsBtn);
        actions.appendChild(bankBtn);
        card.appendChild(actions);
        list.appendChild(card);
    });
}

function nextTypingSprint() {
    const idx = Math.floor(Math.random() * HOT_THAI_SLANGS.length);
    sprintCurrent = HOT_THAI_SLANGS[idx];
    sprintStartMs = 0;
    const thaiEx = sprintCurrent.ex.split('（')[0].trim();
    sprintCurrent._target = thaiEx;

    const targetEl = document.getElementById('sprint-target');
    const zhEl = document.getElementById('sprint-zh');
    const inputEl = document.getElementById('sprint-input');
    const resEl = document.getElementById('sprint-result');
    if (targetEl) targetEl.textContent = thaiEx;
    if (zhEl) zhEl.textContent = `${sprintCurrent.th}（${sprintCurrent.zh}）`;
    if (inputEl) inputEl.value = '';
    if (resEl) { resEl.textContent = '開始照打上面句地道口語，即時測速！'; resEl.className = 'text-xs text-slate-400'; }
}

function handleSprintInput() {
    if (!sprintCurrent) return;
    const input = document.getElementById('sprint-input');
    const res = document.getElementById('sprint-result');
    if (!input || !res) return;
    const val = input.value;
    if (val.length > 0 && !sprintStartMs) sprintStartMs = Date.now();

    const target = sprintCurrent._target;
    const clean = s => s.replace(/\s+/g, '');
    if (clean(val) === clean(target)) {
        const sec = Math.max(1, (Date.now() - sprintStartMs) / 1000);
        const chars = countThaiChars(target);
        const cpm = Math.round((chars / sec) * 60);
        res.className = 'text-xs font-black text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl p-2';
        res.textContent = `🎉 完美命中！速度 ${cpm} 字/分（用時 ${sec.toFixed(1)} 秒）`;
        playThaiAudio(target);

        const stats = getTypingStats();
        stats.todayChars += chars;
        stats.recentCpms = stats.recentCpms.concat([cpm]).slice(-15);
        if (cpm > stats.bestCpm) stats.bestCpm = cpm;
        saveTypingStats(stats);
        sprintStartMs = 0;
    } else if (target.startsWith(val)) {
        res.className = 'text-xs text-emerald-600';
        res.textContent = `✅ 進度 ${val.length} / ${target.length} 字元，繼續！`;
    } else {
        res.className = 'text-xs text-rose-600 font-bold';
        res.textContent = '⚠️ 有個字或聲調符號唔同，檢查一下！';
    }
}

function saveBuddyApiKey() {
    const key = String(document.getElementById('buddy-key-input')?.value || '').trim().replace(/^Bearer\s+/i, '').replace(/^["']|["']$/g, '').trim();
    if (!key.startsWith('sk-')) {
        alert('請貼上 sk- 開頭嘅 DeepSeek API key。');
        return;
    }
    localStorage.setItem('deepseek_api_key', key);
    document.getElementById('buddy-key-banner')?.classList.add('hidden');
}

function switchSideTab(tab) {
    ['personas', 'slangs', 'sprint'].forEach(t => {
        document.getElementById(`side-panel-${t}`)?.classList.toggle('hidden', t !== tab);
    });
    document.querySelectorAll('.side-tab-btn').forEach(btn => {
        const active = btn.dataset.sidetab === tab;
        btn.className = active
            ? 'side-tab-btn flex-1 py-2 rounded-xl text-xs font-bold bg-slate-900 text-white'
            : 'side-tab-btn flex-1 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100';
    });
}

// ---------- Init ----------
document.addEventListener('DOMContentLoaded', () => {
    loadBuddyState();
    renderPersonaList();
    renderActiveChatHeader();
    ensureOpeningMessage();
    renderChatMessages();
    renderStarterTopics();
    renderHotSlangList();
    renderTypingStatsBar();
    nextTypingSprint();

    const rateSel = document.getElementById('buddy-tts-rate');
    if (rateSel) rateSel.value = String(getTtsRate());

    if (!readDeepSeekKey()) {
        document.getElementById('buddy-key-banner')?.classList.remove('hidden');
    }

    const input = document.getElementById('buddy-input');
    if (input) {
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendBuddyMessage();
            }
        });
    }
});
