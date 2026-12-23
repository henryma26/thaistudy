// =====================================================================
// ThaiChat PWA (WhatsApp-style standalone mobile chat for Thai Buddy)
// Shares ALL localStorage data with thai-buddy.html & thaistudy main site:
// - deepseek_api_key, thai_buddy_personas_v1, thai_buddy_chats_v1
// - thai_srs, thai_custom_vocab, cutfl_daily, thai_tts_* settings
// =====================================================================

const WA_PERSONAS_KEY = 'thai_buddy_personas_v1';
const WA_DELETED_DEFAULTS_KEY = 'thai_buddy_deleted_defaults_v1';
const WA_ACTIVE_ID_KEY = 'thai_buddy_active_id_v1';
const WA_CHATS_KEY = 'thai_buddy_chats_v1';
const WA_TYPING_STATS_KEY = 'thai_buddy_typing_stats_v1';
const WA_AUTOPLAY_KEY = 'thai_buddy_autoplay_v1';
const WA_INSTALL_DISMISSED_KEY = 'thai_chat_install_dismissed_v1';
const WA_SRS_KEY = 'thai_srs';
const WA_CUSTOM_VOCAB_KEY = 'thai_custom_vocab';
const WA_DAILY_KEY = 'cutfl_daily';

const WA_DEFAULT_PERSONAS = [
    {
        id: 'cutfl-examiner',
        avatar: '🎓',
        name: 'อ.ดร.สมชาย (CU-TFL 口試考官)',
        role: '朱拉隆功大學 CU-TFL 模擬口試官・正式泰文考場語氣',
        age: '朱拉隆功大學 · 正式考試語域',
        tone: 'สุภาพเป็นทางการ（全程正式考場敬語：使用 กระผม/คุณ、ครับ，嚴謹禮貌、絕不用口語縮寫或網絡潮語）',
        slangLevel: 'formal',
        interests: 'CU-TFL 四階段口試（自我介紹、經歷描述、社會／經濟／科技議題分析、深度反問追問）、正式連接詞與高分結構',
        customNote: '完全模擬真實朱拉隆功大學 CU-TFL 口試考官風格：由淺入深逐輪發問並針對你嘅論點禮貌追問；絕不夾雜網絡潮語，每輪按 CU-TFL 等級標準（Intermediate / Advanced / Superior）點評，並示範更正式高分嘅書面／答辯泰文。',
        openingTh: 'สวัสดีครับ ยินดีต้อนรับเข้าสู่การทดสอบทักษะการพูดภาษาไทยระดับ CU-TFL นะครับ กระผมคือกรรมการผู้สอบในวันนี้ ก่อนที่เราจะเริ่มการสนทนาในหัวข้อเชิงลึก ขอให้คุณช่วยแนะนำตัวเองโดยสังเขป พร้อมทั้งอธิบายเหตุผลที่สนใจศึกษาภาษาไทยและเป้าหมายในการนำไปใช้ในอนาคตด้วยครับ',
        openingZh: '你好，歡迎參加 CU-TFL 泰語口語能力模擬測試。本人是今日的口試考官。在進入深度討論題目之前，請先簡要自我介紹，並說明你學習泰語的原因以及未來的應用目標。',
        openingQuickReplies: [
            'สวัสดีครับ กระผมชื่อเฮนรี่ มาจากฮ่องกงครับ ปัจจุบันทำงานประจำและกำลังเตรียมตัวสอบ CU-TFL เพื่อนำทักษะภาษาไทยไปต่อยอดธุรกิจในประเทศไทยครับ',
            'สวัสดีครับ ขอเริ่มจากการแนะนำตัวเองนะครับ เหตุผลหลักที่ผมศึกษาภาษาไทยเนื่องจากมีความสนใจในวัฒนธรรมและศักยภาพทางเศรษฐกิจของประเทศไทยครับ'
        ]
    },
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

const WA_HOT_SLANGS = [
    { th: 'จึ้ง', pron: 'jûeng', zh: '超正、驚豔、勁到震', ex: 'ร้านนี้กาแฟจึ้งมาก ต้องมาลองนะ!', tag: '潮流熱詞' },
    { th: 'ใจฟู', pron: 'jai-fuu', zh: '心花怒放、被治癒到好開心', ex: 'ได้ยินคำชมแบบนี้แล้วใจฟูเลยอะ', tag: '情緒日常' },
    { th: 'ทำถึง', pron: 'tham-thǔeng', zh: '做到極致、超到位、神還原', ex: 'แพ็กเกจแบรนด์นี้ทำถึงมาก ดูแพงสุด ๆ', tag: '潮流熱詞' },
    { th: 'ช็อตฟีล', pron: 'chót-fiil', zh: '掃興、突然破壞氣氛', ex: 'กำลังคุยสนุก ๆ อยู่ดี ๆ ฝนตก ช็อตฟีลมาก', tag: '聊天必備' },
    { th: 'ฉ่ำ', pron: 'chàm', zh: '滿滿、超豐富、爽到爆', ex: 'วันหยุดนี้นอนพักแบบฉ่ำ ๆ ไปเลย', tag: '潮流熱詞' },
    { th: 'ติดแกรม', pron: 'tìt-graem', zh: '講究質感/儀式感/Glam風', ex: 'ช่วงนี้คาเฟ่แถวทองหล่อเน้นฟีลติดแกรมกันหมดเลย', tag: '最新潮流' },
    { th: 'อ่อม', pron: 'òm', zh: '悶、冇氣氛、表現麻麻', ex: 'งานอีเวนต์วันนี้แอบอ่อมนิดนึง', tag: 'Gen-Z' },
    { th: 'แกง', pron: 'kaeng', zh: '整蠱、出賣朋友', ex: 'อย่าแกงกันดิ รูปนั้นหน้าพี่เหวอมาก!', tag: '聊天必備' },
    { th: 'นอยด์', pron: 'noi', zh: '焦慮、胡思亂想、唔開心', ex: 'อย่านอยด์ไปเลย เดี๋ยวพรุ่งนี้ก็ดีขึ้นนะ', tag: '情緒日常' },
    { th: 'ปังมาก', pron: 'pang mâak', zh: '超掂、爆紅、大成功', ex: 'ไอเดียธุรกิจนี้ปังมากเลยนะ', tag: '商務＋日常' },
    { th: 'สู้ชีวิต', pron: 'sûu chii-wít', zh: '搏命生活、頂硬上', ex: 'รถติดสองชั่วโมง ชีวิตสู้กลับมากวันนี้', tag: '自嘲必備' },
    { th: 'เกรงใจ', pron: 'kreeng-jai', zh: '唔好意思麻煩人（泰國核心文化）', ex: 'ไม่ต้องเกรงใจนะ มีอะไรทักไลน์มาได้เลย', tag: '泰國文化' }
];

const WA_STARTER_TOPICS = [
    { label: '🔥 最近興咩潮語？', text: 'ช่วงนี้ที่ไทยมีศัพท์แสลงหรือเทรนด์อะไรกำลังฮิตบ้างครับ เล่าให้ฟังหน่อยสิ' },
    { label: '🍜 曼谷隱藏美食', text: 'ถ้าไปกรุงเทพฯ รอบหน้า มีร้านอาหารโลคอลที่คนไทยชอบไปกินแนะนำมั้ยครับ' },
    { label: '💼 泰國線上買嘢', text: 'คนไทยเดี๋ยวนี้ชอบซื้อของออนไลน์ช่องทางไหนมากที่สุดครับ' },
    { label: '☕ 傾吓今日過得點', text: 'วันนี้ทำงานเหนื่อยนิดหน่อยครับ แต่ยังอยากมาฝึกพิมพ์ภาษาไทยคุยเล่นด้วยนะ' },
    { label: '🎬 最近泰網熱話', text: 'ช่วงนี้ในโซเชียลไทยเขากำลังคุยเรื่องอะไรกันอยู่ครับ' }
];

const WA_CUTFL_TOPICS = [
    { label: '🎓 自我介紹與目標', text: 'สวัสดีครับ กระผมชื่อเฮนรี่ มาจากฮ่องกงครับ เหตุผลที่ผมเรียนภาษาไทยเนื่องจากต้องการสอบ CU-TFL และพัฒนาโอกาสทางธุรกิจในประเทศไทยครับ' },
    { label: '💼 泰港電商觀察', text: 'ในมุมมองของผม ตลาดอีคอมเมิร์ซในประเทศไทยมีศักยภาพในการเติบโตสูงมากครับ อยากให้กรรมการลองตั้งคำถามเชิงลึกในหัวข้อธุรกิจได้ครับ' },
    { label: '🤖 AI 對職場影響', text: 'กระผมพร้อมอภิปรายในหัวข้อผลกระทบของปัญญาประดิษฐ์ต่อตลาดแรงงานในปัจจุบันครับ' },
    { label: '📊 請考官總評表現', text: 'ขอรบกวนกรรมการช่วยประเมินภาพรวมการตอบคำถามของผมในวันนี้ พร้อมให้ข้อเสนอแนะเพื่อพัฒนาไปสู่ระดับ Advanced หรือ Superior ด้วยครับ' }
];

let waPersonas = [];
let waActiveId = 'p-mint';
let waChats = {};
let waBusy = false;
let waShowAllZh = true;
let waAutoplay = false;
let waTypingStartMs = 0;
let waDeferredInstallPrompt = null;

// ---------- Helpers ----------
function waEsc(v) {
    return String(v || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function waTodayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function waFormatTime(ts) {
    if (!ts) return '';
    const d = new Date(ts);
    const now = new Date();
    const diffMs = now - d;
    if (d.toDateString() === now.toDateString()) {
        if (diffMs < 60000) return '剛剛';
        return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    }
    const yest = new Date(now);
    yest.setDate(now.getDate() - 1);
    if (d.toDateString() === yest.toDateString()) return '尋日';
    return `${d.getMonth() + 1}/${d.getDate()}`;
}

function waReadKey() {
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

function waIsFormal(p) {
    return Boolean(p && p.slangLevel === 'formal');
}

function waGetVocabCategory(p) {
    return waIsFormal(p) ? '🎓 CU-TFL 正式詞彙' : '🇹🇭 泰語拍檔潮語';
}

function waCountThaiChars(str) {
    return (String(str || '').match(/[\u0E00-\u0E7F]/g) || []).length;
}

function waPlayAudio(text) {
    if (!text) return;
    if (typeof thaiTtsPlay === 'function') {
        thaiTtsPlay(text);
        return;
    }
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'th-TH';
    const rate = parseFloat(localStorage.getItem('thai_tts_rate'));
    u.rate = Number.isFinite(rate) && rate >= 0.5 && rate <= 1.5 ? rate : 0.95;
    const voices = window.speechSynthesis.getVoices();
    const th = voices.find(v => v.lang && v.lang.toLowerCase().includes('th'));
    if (th) u.voice = th;
    window.speechSynthesis.speak(u);
}

function waIsInSrs(word) {
    try {
        const srs = JSON.parse(localStorage.getItem(WA_SRS_KEY) || '{}');
        return Boolean(srs[String(word || '').trim()]);
    } catch (e) { return false; }
}

function waSaveToSrs(thai, meaning, pron, btn, cat) {
    const word = String(thai || '').trim();
    if (!word) return;
    const category = cat || waGetVocabCategory(waGetActivePersona());
    try {
        const custom = JSON.parse(localStorage.getItem(WA_CUSTOM_VOCAB_KEY) || '{}');
        custom[word] = {
            thai: word,
            traditional: meaning || custom[word]?.traditional || '',
            pronunciation: pron || custom[word]?.pronunciation || '',
            category
        };
        localStorage.setItem(WA_CUSTOM_VOCAB_KEY, JSON.stringify(custom));
        const srs = JSON.parse(localStorage.getItem(WA_SRS_KEY) || '{}');
        if (!srs[word]) {
            srs[word] = { box: 0, due: waTodayKey(), meaning: meaning || '', pron: pron || '', category };
        }
        localStorage.setItem(WA_SRS_KEY, JSON.stringify(srs));
    } catch (e) {}
    if (btn) {
        btn.textContent = '✓ SRS';
        btn.disabled = true;
        btn.className = 'px-2 py-0.5 rounded-lg text-[11px] font-bold bg-emerald-100 text-emerald-700';
    }
}

function waSaveToVocabBank(thai, meaning, pron, remark, btn, cat) {
    if (typeof addWordToVocabBank !== 'function') return;
    const res = addWordToVocabBank({
        thai,
        traditional: meaning || '',
        pronunciation: pron || '',
        remark: remark || '',
        category: cat || waGetVocabCategory(waGetActivePersona())
    });
    if (btn && (res.status === 'added' || res.status === 'exists')) {
        btn.textContent = res.status === 'added' ? '✓ 已入庫' : '✓ 已有';
        btn.disabled = true;
        btn.className = res.status === 'added'
            ? 'px-2 py-0.5 rounded-lg text-[11px] font-bold bg-emerald-100 text-emerald-700'
            : 'px-2 py-0.5 rounded-lg text-[11px] font-bold bg-slate-200 text-slate-500';
    }
}

function waRecordDailyWriting() {
    try {
        const store = JSON.parse(localStorage.getItem(WA_DAILY_KEY) || '{}');
        const k = waTodayKey();
        if (!store[k]) store[k] = { listening: { attempted: 0, correct: 0 }, reading: { attempted: 0, correct: 0 }, srs: 0, speaking: 0, writing: 0 };
        store[k].writing = (store[k].writing || 0) + 1;
        localStorage.setItem(WA_DAILY_KEY, JSON.stringify(store));
    } catch (e) {}
}

// ---------- Persistence ----------
function waLoadState() {
    let loaded = false;
    try {
        const saved = JSON.parse(localStorage.getItem(WA_PERSONAS_KEY) || 'null');
        if (Array.isArray(saved) && saved.length) {
            waPersonas = saved;
            loaded = true;
        } else {
            waPersonas = JSON.parse(JSON.stringify(WA_DEFAULT_PERSONAS));
        }
    } catch (e) {
        waPersonas = JSON.parse(JSON.stringify(WA_DEFAULT_PERSONAS));
    }

    if (loaded) {
        let deleted = [];
        try { deleted = JSON.parse(localStorage.getItem(WA_DELETED_DEFAULTS_KEY) || '[]') || []; } catch (e) {}
        const delSet = new Set(deleted);
        const existing = new Set(waPersonas.map(p => p.id));
        let changed = false;
        for (const dp of WA_DEFAULT_PERSONAS) {
            if (!existing.has(dp.id) && !delSet.has(dp.id)) {
                waPersonas.unshift(JSON.parse(JSON.stringify(dp)));
                existing.add(dp.id);
                changed = true;
            }
        }
        if (changed) localStorage.setItem(WA_PERSONAS_KEY, JSON.stringify(waPersonas));
    }

    waActiveId = localStorage.getItem(WA_ACTIVE_ID_KEY) || waPersonas[0].id;
    if (!waPersonas.some(p => p.id === waActiveId)) waActiveId = waPersonas[0].id;

    try { waChats = JSON.parse(localStorage.getItem(WA_CHATS_KEY) || '{}'); } catch (e) { waChats = {}; }
    waAutoplay = localStorage.getItem(WA_AUTOPLAY_KEY) === '1';
    waUpdateAutoplayMenuLabel();
}

function waSavePersonas() {
    localStorage.setItem(WA_PERSONAS_KEY, JSON.stringify(waPersonas));
    localStorage.setItem(WA_ACTIVE_ID_KEY, waActiveId);
}

function waSaveChats() {
    const trimmed = {};
    Object.keys(waChats).forEach(pid => {
        trimmed[pid] = (waChats[pid] || []).slice(-40).map(m => {
            if (m && m._polishing) {
                const { _polishing, ...clean } = m;
                return clean;
            }
            return m;
        });
    });
    try { localStorage.setItem(WA_CHATS_KEY, JSON.stringify(trimmed)); } catch (e) {}
}

function waGetActivePersona() {
    return waPersonas.find(p => p.id === waActiveId) || waPersonas[0];
}

function waEnsureOpening(p) {
    if (!p) return;
    if (!waChats[p.id] || !waChats[p.id].length) {
        const defaultReplies = waIsFormal(p)
            ? [
                'สวัสดีครับ กระผมชื่อเฮนรี่ มาจากฮ่องกงครับ ปัจจุบันกำลังเตรียมตัวสอบ CU-TFL เพื่อนำทักษะภาษาไทยไปใช้ในการทำงานและธุรกิจครับ',
                'สวัสดีครับ ขอเริ่มจากการแนะนำตัวเองนะครับ เหตุผลที่ผมเรียนภาษาไทยเนื่องจากสนใจวัฒนธรรมและตลาดธุรกิจในประเทศไทยครับ'
            ]
            : [
                'หวัดดีครับ! วันนี้สบายดีเลย ช่วงนี้ที่ไทยมีอะไรฮิตบ้างอะ',
                'เหนื่อยนิดหน่อยครับ แต่อยากมาฝึกพิมพ์ไทยคุยเล่นด้วยนะ'
            ];
        waChats[p.id] = [{
            role: 'assistant',
            th: p.openingTh,
            zh: p.openingZh,
            slangs: [],
            quickReplies: Array.isArray(p.openingQuickReplies) && p.openingQuickReplies.length ? p.openingQuickReplies : defaultReplies,
            ts: Date.now()
        }];
        waSaveChats();
    }
}

// ---------- Typing Stats ----------
function waGetTypingStats() {
    const today = waTodayKey();
    const fallback = { todayKey: today, todayChars: 0, todayMsgs: 0, bestCpm: 0, recentCpms: [] };
    try {
        const s = JSON.parse(localStorage.getItem(WA_TYPING_STATS_KEY) || 'null') || fallback;
        if (s.todayKey !== today) { s.todayKey = today; s.todayChars = 0; s.todayMsgs = 0; }
        return s;
    } catch (e) { return fallback; }
}

function waRenderStatsStrip() {
    const s = waGetTypingStats();
    const avg = s.recentCpms.length ? Math.round(s.recentCpms.reduce((a, b) => a + b, 0) / s.recentCpms.length) : 0;
    const cEl = document.getElementById('wa-stat-chars');
    const mEl = document.getElementById('wa-stat-cpm');
    if (cEl) cEl.textContent = s.todayChars;
    if (mEl) mEl.textContent = avg ? `${avg} 字/分` : '--';
}

function handleWaInputResizeAndTyping() {
    const input = document.getElementById('wa-input');
    const liveEl = document.getElementById('wa-live-cpm');
    if (!input) return;
    input.style.height = 'auto';
    input.style.height = `${Math.min(112, input.scrollHeight)}px`;

    const thChars = waCountThaiChars(input.value);
    if (!input.value.trim()) {
        waTypingStartMs = 0;
        if (liveEl) liveEl.textContent = '';
        return;
    }
    if (!waTypingStartMs && thChars > 0) waTypingStartMs = Date.now();
    if (waTypingStartMs && thChars >= 2 && liveEl) {
        const sec = Math.max(1, (Date.now() - waTypingStartMs) / 1000);
        liveEl.textContent = `${Math.min(400, Math.round((thChars / sec) * 60))} 字/分`;
    }
}

function waFinalizeTyping(text) {
    const thChars = waCountThaiChars(text);
    let meta = null;
    const s = waGetTypingStats();
    if (waTypingStartMs && thChars >= 3) {
        const sec = Math.max(1.5, (Date.now() - waTypingStartMs) / 1000);
        const cpm = Math.min(400, Math.round((thChars / sec) * 60));
        meta = { thChars, sec: Math.round(sec), cpm };
        s.todayChars += thChars;
        s.todayMsgs += 1;
        s.recentCpms = s.recentCpms.concat([cpm]).slice(-15);
        if (cpm > s.bestCpm) s.bestCpm = cpm;
        localStorage.setItem(WA_TYPING_STATS_KEY, JSON.stringify(s));
    } else if (thChars > 0) {
        s.todayChars += thChars;
        s.todayMsgs += 1;
        localStorage.setItem(WA_TYPING_STATS_KEY, JSON.stringify(s));
    }
    waTypingStartMs = 0;
    const liveEl = document.getElementById('wa-live-cpm');
    if (liveEl) liveEl.textContent = '';
    waRenderStatsStrip();
    return meta;
}

// ---------- Navigation (Mobile List <-> Chat) ----------
function openWaChat(personaId) {
    waActiveId = personaId;
    waSavePersonas();
    const p = waGetActivePersona();
    waEnsureOpening(p);

    const listView = document.getElementById('wa-list-view');
    const chatView = document.getElementById('wa-chat-view');
    if (window.innerWidth < 768) {
        listView?.classList.add('hidden');
        chatView?.classList.remove('hidden');
        chatView?.classList.add('flex');
    }
    waRenderChatList();
    waRenderChatHeader();
    waRenderMessages();
    waRenderTopics();
}

function backToWaList() {
    const listView = document.getElementById('wa-list-view');
    const chatView = document.getElementById('wa-chat-view');
    listView?.classList.remove('hidden');
    if (window.innerWidth < 768) {
        chatView?.classList.add('hidden');
        chatView?.classList.remove('flex');
    }
    waRenderChatList();
}

// ---------- Rendering: Chats List ----------
function renderWaChatList() {
    const el = document.getElementById('wa-chat-list');
    if (!el) return;
    const q = (document.getElementById('wa-search-input')?.value || '').trim().toLowerCase();
    el.innerHTML = '';

    const items = waPersonas.filter(p => {
        if (!q) return true;
        return (p.name || '').toLowerCase().includes(q)
            || (p.role || '').toLowerCase().includes(q)
            || (p.interests || '').toLowerCase().includes(q);
    });

    items.forEach(p => {
        const msgs = waChats[p.id] || [];
        const last = msgs[msgs.length - 1];
        const preview = last
            ? `${last.role === 'user' ? '你：' : ''}${String(last.th || '').replace(/\s+/g, ' ').trim()}`
            : String(p.openingTh || p.role || '');
        const timeStr = last ? waFormatTime(last.ts) : '';
        const formal = waIsFormal(p);
        const active = p.id === waActiveId;

        const row = document.createElement('button');
        row.type = 'button';
        row.className = `w-full px-4 py-3 flex items-center gap-3 text-left transition active:bg-slate-100 ${active ? 'md:bg-[#f0f2f5]' : 'hover:bg-slate-50'}`;
        row.innerHTML = `
            <div class="w-12 h-12 rounded-full ${formal ? 'bg-indigo-100' : 'bg-emerald-50'} border border-slate-200/70 flex items-center justify-center text-2xl shrink-0">${waEsc(p.avatar || '🇹🇭')}</div>
            <div class="min-w-0 flex-1">
                <div class="flex items-center justify-between gap-2">
                    <div class="flex items-center gap-1.5 min-w-0">
                        <span class="font-bold text-[15px] text-slate-900 truncate thai-font">${waEsc(p.name)}</span>
                        ${formal ? '<span class="shrink-0 text-[9px] font-black px-1.5 py-0.5 rounded-full bg-indigo-600 text-white">考官</span>' : ''}
                    </div>
                    <span class="text-[11px] text-slate-400 shrink-0">${waEsc(timeStr)}</span>
                </div>
                <div class="text-[12.5px] text-slate-500 truncate mt-0.5 thai-font">${waEsc(preview)}</div>
            </div>`;
        row.onclick = () => openWaChat(p.id);
        el.appendChild(row);
    });
}
const waRenderChatList = renderWaChatList;

// ---------- Rendering: Chat View ----------
function waRenderChatHeader(statusOverride = '') {
    const p = waGetActivePersona();
    if (!p) return;
    const formal = waIsFormal(p);
    const slangLabel = { formal: 'CU-TFL 正式考官模式', light: '輕度口語', medium: '地道曼谷口語', high: '重度最新潮語' };
    document.getElementById('wa-chat-avatar').textContent = p.avatar || '🇹🇭';
    document.getElementById('wa-chat-name').textContent = p.name;
    document.getElementById('wa-chat-badge')?.classList.toggle('hidden', !formal);
    const statusEl = document.getElementById('wa-chat-status');
    if (statusEl) {
        statusEl.textContent = statusOverride || `在線 · ${slangLabel[p.slangLevel] || '地道曼谷口語'}`;
        statusEl.className = statusOverride
            ? 'text-[11px] text-amber-200 font-semibold truncate leading-tight mt-0.5 animate-pulse'
            : 'text-[11px] text-emerald-200 truncate leading-tight mt-0.5';
    }
    const inputEl = document.getElementById('wa-input');
    if (inputEl) {
        inputEl.placeholder = formal ? '用正式泰文回答 CU-TFL 考官…' : '用泰文打字傾偈…';
    }
}

function waRenderMessages() {
    const box = document.getElementById('wa-messages');
    const quickBar = document.getElementById('wa-quick-replies');
    if (!box) return;
    const p = waGetActivePersona();
    const formal = waIsFormal(p);
    const vocabCat = waGetVocabCategory(p);
    const msgs = waChats[p.id] || [];
    box.innerHTML = '';

    // Date pill at top
    const pill = document.createElement('div');
    pill.className = 'flex justify-center my-1';
    pill.innerHTML = `<span class="px-3 py-1 rounded-lg bg-white/80 text-[11px] text-slate-500 shadow-xs">${formal ? '🎓 CU-TFL 正式模擬考場' : '🔒 與 Thaistudy 同步保存於本機'}</span>`;
    box.appendChild(pill);

    msgs.forEach((m, idx) => {
        if (m.role === 'user') {
            const wrap = document.createElement('div');
            wrap.className = 'flex flex-col items-end space-y-1';

            const bubble = document.createElement('div');
            bubble.className = `${formal ? 'wa-bubble-out-formal' : 'wa-bubble-out'} max-w-[84%] sm:max-w-[75%] px-3.5 py-2 text-slate-900`;
            bubble.innerHTML = `
                <div class="thai-font text-[15.5px] leading-relaxed whitespace-pre-wrap break-words">${waEsc(m.th)}</div>
                <div class="flex items-center justify-end gap-1.5 mt-0.5 text-[10px] text-slate-500">
                    ${m.typingMeta ? `<span>⌨️ ${m.typingMeta.cpm} 字/分</span>` : ''}
                    <span>${waEsc(waFormatTime(m.ts))}</span>
                    <span class="text-sky-500 font-bold">✓✓</span>
                </div>`;
            wrap.appendChild(bubble);

            // Coach feedback bubble (Polish)
            if (m._polishing) {
                const pend = document.createElement('div');
                pend.className = `max-w-[84%] sm:max-w-[75%] px-3 py-1.5 rounded-xl text-[11.5px] animate-pulse ${formal ? 'bg-indigo-50 border border-indigo-200 text-indigo-700' : 'bg-amber-50 border border-amber-200 text-amber-800'}`;
                pend.textContent = formal ? '🎓 正在生成呢句考官點評…' : '✨ 正在生成呢句地道 LINE 寫法…';
                wrap.appendChild(pend);
            } else if (m.polish && (m.polish.natural_th || m.polish.tip_zh)) {
                const coach = document.createElement('div');
                coach.className = `max-w-[84%] sm:max-w-[75%] px-3 py-2 rounded-xl text-[12px] space-y-1 shadow-xs ${formal ? 'bg-indigo-50 border border-indigo-200 text-slate-700' : 'bg-amber-50 border border-amber-200 text-slate-700'}`;
                const makeRetry = () => {
                    const rb = document.createElement('button');
                    rb.type = 'button';
                    rb.textContent = '🔄';
                    rb.title = '重新生成點評';
                    rb.className = 'ml-1 text-[11px] opacity-60 hover:opacity-100';
                    rb.onclick = () => waRepolishMessage(p.id, idx);
                    return rb;
                };
                if (m.polish.natural_th) {
                    const row = document.createElement('div');
                    row.innerHTML = formal
                        ? `<span class="font-bold text-indigo-800">🎓 正式高分寫法：</span><span class="thai-font font-bold text-slate-900">${waEsc(m.polish.natural_th)}</span>`
                        : `<span class="font-bold text-amber-800">✨ LINE 更地道：</span><span class="thai-font font-bold text-slate-900">${waEsc(m.polish.natural_th)}</span>`;
                    const spk = document.createElement('button');
                    spk.type = 'button';
                    spk.textContent = '🔊';
                    spk.className = 'ml-1.5';
                    spk.onclick = () => waPlayAudio(m.polish.natural_th);
                    const expBtn = document.createElement('button');
                    expBtn.type = 'button';
                    expBtn.textContent = '🔍';
                    expBtn.title = '即時拆解呢句';
                    expBtn.className = 'ml-1 text-[11px] opacity-75 hover:opacity-100';
                    expBtn.onclick = () => openWaExplain(m.polish.natural_th, true);
                    row.appendChild(spk);
                    row.appendChild(expBtn);
                    row.appendChild(makeRetry());
                    coach.appendChild(row);
                }
                if (m.polish.tip_zh) {
                    const tip = document.createElement('div');
                    tip.className = 'text-slate-600 leading-snug';
                    tip.textContent = formal ? `📋 ${m.polish.tip_zh}` : `💡 ${m.polish.tip_zh}`;
                    if (!m.polish.natural_th) tip.appendChild(makeRetry());
                    coach.appendChild(tip);
                }
                wrap.appendChild(coach);
            } else if (!(waBusy && idx === msgs.length - 1)) {
                const retryBtn = document.createElement('button');
                retryBtn.type = 'button';
                retryBtn.className = `text-[11px] font-bold px-2.5 py-1 rounded-xl border ${formal ? 'bg-indigo-50 text-indigo-700 border-indigo-200' : 'bg-amber-50 text-amber-800 border-amber-200'}`;
                retryBtn.textContent = formal ? '🎓 補生成考官點評' : '✨ 補生成地道寫法';
                retryBtn.onclick = () => waRepolishMessage(p.id, idx);
                wrap.appendChild(retryBtn);
            }
            box.appendChild(wrap);
        } else {
            const wrap = document.createElement('div');
            wrap.className = 'flex flex-col items-start space-y-1.5';

            const bubble = document.createElement('div');
            bubble.className = 'wa-bubble-in max-w-[86%] sm:max-w-[78%] px-3.5 py-2.5 text-slate-900';
            const thDiv = document.createElement('div');
            thDiv.className = 'thai-font text-[15.5px] leading-relaxed whitespace-pre-wrap break-words';
            thDiv.textContent = m.th || '';
            bubble.appendChild(thDiv);

            const zhDiv = document.createElement('div');
            zhDiv.className = `wa-zh-line mt-1.5 pt-1.5 border-t border-slate-100 text-[12px] text-slate-500 leading-snug ${waShowAllZh ? '' : 'hidden'}`;
            zhDiv.textContent = m.zh || '';
            bubble.appendChild(zhDiv);

            const meta = document.createElement('div');
            meta.className = 'flex items-center justify-between gap-3 mt-1.5';
            const actions = document.createElement('div');
            actions.className = 'flex items-center gap-1';
            const aBtn = document.createElement('button');
            aBtn.type = 'button';
            aBtn.className = 'px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold active:bg-emerald-100';
            aBtn.textContent = '🔊 聽';
            aBtn.onclick = () => waPlayAudio(m.th);
            const zBtn = document.createElement('button');
            zBtn.type = 'button';
            zBtn.className = 'px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[11px] font-bold active:bg-slate-200';
            zBtn.textContent = '中譯';
            zBtn.onclick = () => zhDiv.classList.toggle('hidden');
            const exBtn = document.createElement('button');
            exBtn.type = 'button';
            exBtn.className = 'px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[11px] font-bold active:bg-blue-100';
            exBtn.textContent = '🔍 拆解';
            exBtn.onclick = () => openWaExplain(m.th, true);
            actions.appendChild(aBtn);
            actions.appendChild(zBtn);
            actions.appendChild(exBtn);
            meta.appendChild(actions);

            const timeSpan = document.createElement('span');
            timeSpan.className = 'text-[10px] text-slate-400';
            timeSpan.textContent = waFormatTime(m.ts);
            meta.appendChild(timeSpan);
            bubble.appendChild(meta);
            wrap.appendChild(bubble);

            // Compact slang / formal vocab breakdown card
            if (Array.isArray(m.slangs) && m.slangs.length) {
                const det = document.createElement('details');
                det.open = idx >= msgs.length - 2;
                det.className = `max-w-[88%] sm:max-w-[80%] rounded-xl border shadow-xs text-[11.5px] overflow-hidden ${formal ? 'bg-indigo-50/95 border-indigo-200' : 'bg-sky-50/95 border-sky-200'}`;
                const sum = document.createElement('summary');
                sum.className = `cursor-pointer select-none px-3 py-1.5 font-bold ${formal ? 'text-indigo-800' : 'text-sky-800'}`;
                sum.textContent = formal ? `🎓 正式詞彙拆解 (${m.slangs.length})` : `🔥 今句潮語拆解 (${m.slangs.length})`;
                det.appendChild(sum);

                const body = document.createElement('div');
                body.className = 'px-2 pb-2 space-y-1.5';
                m.slangs.forEach(sl => {
                    const inSrs = waIsInSrs(sl.th);
                    const inBank = typeof hasVocabInBank === 'function' ? Boolean(hasVocabInBank(sl.th)) : false;
                    const row = document.createElement('div');
                    row.className = 'bg-white rounded-lg px-2.5 py-2 flex items-start justify-between gap-2 border border-slate-100';
                    row.innerHTML = `<div class="min-w-0 flex-1">
                        <div><span class="thai-font font-black text-sm text-slate-900">${waEsc(sl.th)}</span> <span class="text-[10px] font-mono text-slate-400">${waEsc(sl.pron || '')}</span></div>
                        <div class="text-slate-600 mt-0.5">${waEsc(sl.zh || '')}${sl.vibe ? ` <span class="${formal ? 'text-indigo-600' : 'text-sky-600'}">· ${waEsc(sl.vibe)}</span>` : ''}</div>
                    </div>`;
                    const btns = document.createElement('div');
                    btns.className = 'flex items-center gap-1 shrink-0';
                    const sp = document.createElement('button');
                    sp.type = 'button';
                    sp.textContent = '🔊';
                    sp.className = 'px-1.5 py-0.5 bg-slate-100 rounded-lg';
                    sp.onclick = () => waPlayAudio(sl.th);
                    const sb = document.createElement('button');
                    sb.type = 'button';
                    sb.disabled = inSrs;
                    sb.textContent = inSrs ? '✓ SRS' : '+SRS';
                    sb.className = inSrs ? 'px-2 py-0.5 rounded-lg text-[10px] font-bold bg-emerald-100 text-emerald-700' : 'px-2 py-0.5 rounded-lg text-[10px] font-bold bg-amber-500 text-white';
                    sb.onclick = () => waSaveToSrs(sl.th, sl.zh, sl.pron, sb, vocabCat);
                    const bb = document.createElement('button');
                    bb.type = 'button';
                    bb.disabled = inBank;
                    bb.textContent = inBank ? '✓ 已有' : '+字庫';
                    bb.className = inBank ? 'px-2 py-0.5 rounded-lg text-[10px] font-bold bg-slate-200 text-slate-500' : 'px-2 py-0.5 rounded-lg text-[10px] font-bold bg-indigo-600 text-white';
                    bb.onclick = () => waSaveToVocabBank(sl.th, sl.zh, sl.pron, sl.vibe || '', bb, vocabCat);
                    btns.appendChild(sp);
                    btns.appendChild(sb);
                    btns.appendChild(bb);
                    row.appendChild(btns);
                    body.appendChild(row);
                });
                det.appendChild(body);
                wrap.appendChild(det);
            }
            box.appendChild(wrap);
        }
    });

    box.scrollTop = box.scrollHeight;

    // Quick reply chips
    if (quickBar) {
        const lastAi = [...msgs].reverse().find(m => m.role === 'assistant');
        const replies = lastAi?.quickReplies || [];
        if (replies.length) {
            quickBar.classList.remove('hidden');
            quickBar.innerHTML = '';
            replies.forEach(r => {
                const chip = document.createElement('button');
                chip.type = 'button';
                chip.className = 'whitespace-nowrap px-3 py-1.5 bg-white border border-slate-200 active:bg-emerald-50 rounded-full text-xs thai-font text-slate-700 shrink-0 shadow-xs';
                chip.textContent = r;
                chip.onclick = () => {
                    const inp = document.getElementById('wa-input');
                    if (inp) { inp.value = r; inp.focus(); handleWaInputResizeAndTyping(); }
                };
                quickBar.appendChild(chip);
            });
        } else {
            quickBar.classList.add('hidden');
        }
    }
}

function waRenderTopics() {
    const list = document.getElementById('wa-topics-list');
    if (!list) return;
    list.innerHTML = '';
    const topics = waIsFormal(waGetActivePersona()) ? WA_CUTFL_TOPICS : WA_STARTER_TOPICS;
    topics.forEach(t => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'px-3 py-1.5 bg-slate-100 hover:bg-emerald-50 rounded-full text-xs font-bold text-slate-700';
        btn.textContent = t.label;
        btn.onclick = () => {
            const inp = document.getElementById('wa-input');
            if (inp) { inp.value = t.text; inp.focus(); handleWaInputResizeAndTyping(); }
            document.getElementById('wa-topics-bar')?.classList.add('hidden');
        };
        list.appendChild(btn);
    });
}

function toggleWaTopics() {
    document.getElementById('wa-topics-bar')?.classList.toggle('hidden');
}

function toggleWaAllZh() {
    waShowAllZh = !waShowAllZh;
    const btn = document.getElementById('wa-zh-toggle-btn');
    if (btn) btn.textContent = waShowAllZh ? '👁️' : '🙈';
    document.querySelectorAll('.wa-zh-line').forEach(el => el.classList.toggle('hidden', !waShowAllZh));
}

function toggleWaMenu(e) {
    if (e) e.stopPropagation();
    document.getElementById('wa-more-menu')?.classList.toggle('hidden');
}

function closeWaMenu() {
    document.getElementById('wa-more-menu')?.classList.add('hidden');
}

function toggleWaAutoplay() {
    waAutoplay = !waAutoplay;
    localStorage.setItem(WA_AUTOPLAY_KEY, waAutoplay ? '1' : '0');
    waUpdateAutoplayMenuLabel();
}

function waUpdateAutoplayMenuLabel() {
    const el = document.getElementById('wa-menu-autoplay');
    if (el) {
        el.textContent = waAutoplay ? '開' : '關';
        el.className = waAutoplay ? 'text-xs font-bold text-emerald-600' : 'text-xs font-bold text-slate-400';
    }
}

function clearWaCurrentChat() {
    const p = waGetActivePersona();
    if (!confirm(`重新開始同「${p.name}」嘅新對話嗎？`)) return;
    waChats[p.id] = [];
    waEnsureOpening(p);
    waRenderMessages();
    waRenderChatList();
}

// ---------- DeepSeek Parallel API (decoupled chat + zero-history polish) ----------
function waExtractJson(rawText) {
    const cleaned = String(rawText || '').replace(/```json|```/gi, '').trim();
    const s = cleaned.indexOf('{');
    const e = cleaned.lastIndexOf('}');
    if (s === -1 || e === -1 || e <= s) throw new Error('AI 回覆格式異常，請再試一次。');
    return JSON.parse(cleaned.slice(s, e + 1));
}

async function fetchWaUserPolish(latestText, persona, apiKey, precedingTutorTh = '') {
    const formal = waIsFormal(persona);
    const ctx = precedingTutorTh ? `Tutor's preceding message (SILENT CONTEXT ONLY — NEVER critique this):\n"""\n${precedingTutorTh}\n"""\n\n` : '';
    const sys = formal
        ? 'You are a Chulalongkorn University CU-TFL Thai oral exam coach. Evaluate ONLY the single reply written by Henry. Pure JSON only.'
        : 'You are a native Bangkok Thai language coach helping a Hong Kong Cantonese speaker text naturally on LINE. Polish ONLY the single message written by Henry. Pure JSON only.';
    const usr = formal
        ? `${ctx}Henry's message (REVIEW ONLY THIS):\n"""\n${latestText}\n"""\n\nReturn PURE JSON:\n{"natural_th":"<crisp formal CU-TFL rewrite of ONLY Henry's message>","tip_zh":"<2 concise Cantonese sentences with estimated CU-TFL band + register/grammar tip for ONLY this message>"}`
        : `${ctx}Henry's message (REVIEW ONLY THIS):\n"""\n${latestText}\n"""\n\nReturn PURE JSON:\n{"natural_th":"<most natural Bangkok LINE Thai phrasing for ONLY Henry's message>","tip_zh":"<1-2 friendly Cantonese sentences improving ONLY this message and praising what went well>"}`;

    const res = await fetch('https://api.deepseek.com/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
        body: JSON.stringify({
            model: 'deepseek-flash',
            messages: [{ role: 'system', content: sys }, { role: 'user', content: usr }],
            temperature: formal ? 0.3 : 0.45,
            thinking: { type: 'disabled' }
        })
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error?.message || `DeepSeek HTTP ${res.status}`);
    }
    const data = await res.json();
    const obj = waExtractJson(data.choices?.[0]?.message?.content || data.choices?.[0]?.message?.reasoning_content || '');
    const natural_th = String(obj.natural_th || '').trim();
    const tip_zh = String(obj.tip_zh || '').trim();
    if (!natural_th && !tip_zh) return null;
    return { natural_th, tip_zh };
}

async function fetchWaChatReply(priorMsgs, latestText, persona, userTurnCount, apiKey) {
    const formal = waIsFormal(persona);
    const slangInstructions = {
        formal: 'Strictly formal, polite academic/official Thai as used by a Chulalongkorn University CU-TFL oral examiner. NEVER use casual contractions or slang.',
        light: 'Use natural, warm spoken Thai with everyday particles (นะ, เลย, มั้ย) and occasionally 1 mild modern slang.',
        medium: 'Text like a real Bangkok local on LINE: authentic colloquial Thai (มั้ย, ป่ะ, อะ, เลย, จ้า, เนาะ) + 1-2 current slangs when fitting.',
        high: 'Text like a trendy Bangkok Gen-Z native on LINE: rich in 2025-2026 Thai slangs and playful particles.'
    };
    const hist = priorMsgs.length
        ? priorMsgs.map((m, i) => `[Turn ${i + 1}] ${m.role === 'assistant' ? persona.name : 'Henry'}: ${m.th}`).join('\n')
        : '(Start)';

    const sys = formal
        ? `You are simulating an official CU-TFL oral examiner (${persona.name} - ${persona.role}). Tone: ${slangInstructions.formal}. Exam focus: ${persona.interests}. ${persona.customNote || ''} Output PURE JSON only.`
        : `You are roleplaying an authentic native Thai person texting Henry on LINE (${persona.name} - ${persona.role}). Tone: ${persona.tone}. Style: ${slangInstructions[persona.slangLevel] || slangInstructions.medium}. Interests: ${persona.interests}. ${persona.customNote || ''} Output PURE JSON only.`;

    const usr = `=== CONVERSATION SO FAR ===\n${hist}\n\n=== HENRY'S LATEST MESSAGE (Turn #${userTurnCount}) ===\n"""\n${latestText}\n"""\n\nReturn PURE JSON:\n{\n  "reply_th": "<2-4 natural Thai sentences reacting directly to Henry's latest message + 1 follow-up question>",\n  "reply_zh": "<Natural Hong Kong Cantonese / Traditional Chinese translation>",\n  "slangs": [{"th":"<key word/phrase used in reply_th>","pron":"<romanization>","zh":"<concise meaning>","vibe":"<short Cantonese tip>"}],\n  "quick_replies": ["<short natural Thai reply starter 1>", "<reply starter 2>"]\n}`;

    const res = await fetch('https://api.deepseek.com/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
        body: JSON.stringify({
            model: 'deepseek-flash',
            messages: [{ role: 'system', content: sys }, { role: 'user', content: usr }],
            temperature: formal ? 0.45 : 0.72,
            thinking: { type: 'disabled' }
        })
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error?.message || `DeepSeek HTTP ${res.status}`);
    }
    const data = await res.json();
    return waExtractJson(data.choices?.[0]?.message?.content || data.choices?.[0]?.message?.reasoning_content || '');
}

async function waRepolishMessage(personaId, msgIndex) {
    const msgs = waChats[personaId];
    const target = msgs && msgs[msgIndex];
    if (!target || target.role !== 'user' || target._polishing) return;
    const key = waReadKey();
    if (!key) { openWaDrawer('settings'); return; }
    const p = waPersonas.find(x => x.id === personaId) || waGetActivePersona();
    let prevTutor = '';
    for (let i = msgIndex - 1; i >= 0; i--) {
        if (msgs[i]?.role === 'assistant' && msgs[i]?.th) { prevTutor = msgs[i].th; break; }
    }
    target._polishing = true;
    waRenderMessages();
    try {
        const res = await fetchWaUserPolish(target.th, p, key, prevTutor);
        if (res) target.polish = res;
    } catch (e) {} finally {
        delete target._polishing;
        waSaveChats();
        waRenderMessages();
    }
}

async function sendWaMessage(event) {
    if (event) event.preventDefault();
    if (waBusy) return;
    const input = document.getElementById('wa-input');
    const text = (input?.value || '').trim();
    if (!text) return;

    const apiKey = waReadKey();
    if (!apiKey) {
        openWaDrawer('settings');
        return;
    }

    const typingMeta = waFinalizeTyping(text);
    input.value = '';
    input.style.height = 'auto';

    const p = waGetActivePersona();
    const formal = waIsFormal(p);
    if (!waChats[p.id]) waChats[p.id] = [];
    const priorMsgs = waChats[p.id].slice(-10);
    const lastAi = [...waChats[p.id]].reverse().find(m => m.role === 'assistant' && m.th);
    const precedingTutorTh = lastAi ? lastAi.th : '';

    waBusy = true;
    const sendBtn = document.getElementById('wa-send-btn');
    if (sendBtn) sendBtn.disabled = true;

    const userMsg = { role: 'user', th: text, typingMeta, polish: null, _polishing: true, ts: Date.now() };
    waChats[p.id].push(userMsg);
    waSaveChats();
    waRenderMessages();
    waRenderChatList();
    waRenderChatHeader('正在打字…');

    const turnCount = waChats[p.id].filter(m => m.role === 'user').length;

    try {
        const [chatRes, polishRes] = await Promise.allSettled([
            fetchWaChatReply(priorMsgs, text, p, turnCount, apiKey),
            fetchWaUserPolish(text, p, apiKey, precedingTutorTh)
        ]);
        if (chatRes.status === 'rejected') throw chatRes.reason || new Error('AI 回覆失敗');

        const obj = chatRes.value || {};
        let retryPolish = false;
        if (polishRes.status === 'fulfilled' && polishRes.value) {
            userMsg.polish = polishRes.value;
            delete userMsg._polishing;
        } else {
            retryPolish = true;
        }

        const aiMsg = {
            role: 'assistant',
            th: obj.reply_th || (formal ? 'ขอบคุณสำหรับคำตอบครับ' : 'โอเคเลยจ้า เล่าต่อสิ!'),
            zh: obj.reply_zh || '',
            slangs: Array.isArray(obj.slangs) ? obj.slangs : [],
            quickReplies: Array.isArray(obj.quick_replies) ? obj.quick_replies : [],
            ts: Date.now()
        };
        waChats[p.id].push(aiMsg);
        waSaveChats();
        waRenderMessages();
        waRenderChatList();
        waRecordDailyWriting();

        if (waAutoplay) waPlayAudio(aiMsg.th);

        if (retryPolish) {
            fetchWaUserPolish(text, p, apiKey, precedingTutorTh)
                .then(f => { if (f) userMsg.polish = f; })
                .catch(() => {})
                .finally(() => {
                    delete userMsg._polishing;
                    waSaveChats();
                    waRenderMessages();
                });
        }
    } catch (err) {
        delete userMsg._polishing;
        waChats[p.id].pop();
        waSaveChats();
        waRenderMessages();
        if (input && !input.value) input.value = text;
        alert(`傳送失敗：${err.message}`);
    } finally {
        waBusy = false;
        if (sendBtn) sendBtn.disabled = false;
        waRenderChatHeader();
        input?.focus();
    }
}

// ---------- Drawers (Slangs / Settings / Keyboard) ----------
function openWaDrawer(type) {
    const ov = document.getElementById('wa-drawer-overlay');
    const title = document.getElementById('wa-drawer-title');
    const body = document.getElementById('wa-drawer-body');
    if (!ov || !title || !body) return;
    body.innerHTML = '';

    if (type === 'slangs') {
        title.textContent = '🔥 最新泰國潮語＆文化速查';
        WA_HOT_SLANGS.forEach(s => {
            const card = document.createElement('div');
            card.className = 'p-3 bg-slate-50 border rounded-2xl space-y-1.5 text-xs';
            card.innerHTML = `
                <div class="flex items-center justify-between gap-2">
                    <div><span class="thai-font font-black text-base text-slate-900">${waEsc(s.th)}</span> <span class="text-[10px] font-mono text-slate-400">${waEsc(s.pron)}</span></div>
                    <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">${waEsc(s.tag)}</span>
                </div>
                <div class="font-bold text-slate-700">${waEsc(s.zh)}</div>
                <div class="text-slate-500 thai-font">${waEsc(s.ex)}</div>`;
            const act = document.createElement('div');
            act.className = 'flex gap-1.5 pt-1';
            const playB = document.createElement('button');
            playB.type = 'button'; playB.textContent = '🔊'; playB.className = 'px-2 py-1 bg-white border rounded-lg';
            playB.onclick = () => waPlayAudio(s.th);
            const useB = document.createElement('button');
            useB.type = 'button'; useB.textContent = '💬 用呢詞傾偈'; useB.className = 'px-2.5 py-1 bg-[#00a884] text-white rounded-lg font-bold';
            useB.onclick = () => {
                closeWaDrawer();
                openWaChat(waActiveId);
                const inp = document.getElementById('wa-input');
                if (inp) { inp.value = `คำว่า "${s.th}" ใช้ยังไงให้เป็นธรรมชาติครับ`; inp.focus(); handleWaInputResizeAndTyping(); }
            };
            const inSrs = waIsInSrs(s.th);
            const srsB = document.createElement('button');
            srsB.type = 'button'; srsB.disabled = inSrs;
            srsB.textContent = inSrs ? '✓ SRS' : '+SRS';
            srsB.className = inSrs ? 'px-2 py-1 rounded-lg bg-emerald-100 text-emerald-700 font-bold' : 'px-2 py-1 bg-amber-500 text-white rounded-lg font-bold';
            srsB.onclick = () => waSaveToSrs(s.th, s.zh, s.pron, srsB);
            act.appendChild(playB); act.appendChild(useB); act.appendChild(srsB);
            card.appendChild(act);
            body.appendChild(card);
        });
    } else if (type === 'keyboard') {
        title.textContent = '⌨️ 泰文 Kedmanee 鍵盤參考圖';
        body.innerHTML = `<div class="space-y-3 text-xs text-slate-500">
            <div><div class="font-bold text-slate-700 mb-1">Normal（平時）</div><img src="keyboard1.png" class="w-full rounded-xl border"></div>
            <div><div class="font-bold text-slate-700 mb-1">Shift（按住上檔）</div><img src="keyboard2.png" class="w-full rounded-xl border"></div>
        </div>`;
    } else {
        title.textContent = '⚙️ 設定 & API Key';
        const curKey = waReadKey();
        body.innerHTML = `
            <div class="space-y-3 text-xs">
                <div class="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-900 leading-relaxed">
                    <strong>✨ 與 thaistudy 主站共用：</strong>API Key、角色、對話紀錄、SRS 同生字庫都會自動同步。
                </div>
                <div>
                    <label class="block font-bold text-slate-600 mb-1">DeepSeek API Key（sk- 開頭）</label>
                    <input id="wa-settings-key" type="password" value="${waEsc(curKey)}" placeholder="sk-..." class="w-full p-3 border rounded-xl text-sm font-mono outline-none focus:ring-2 focus:ring-emerald-400">
                </div>
                <button type="button" onclick="saveWaApiKey()" class="w-full py-3 bg-[#00a884] text-white rounded-xl font-black text-sm">儲存 API Key</button>
                <div class="border-t pt-3 space-y-2">
                    <div class="font-bold text-slate-700">📲 安裝到手機主畫面教學</div>
                    <div class="text-slate-500 leading-relaxed">
                        • <strong>iPhone Safari：</strong>按底部「分享」圖示 ⬆️ →「加至主畫面」<br>
                        • <strong>Android Chrome：</strong>按右上角 ⋮ →「安裝應用程式」／「新增至主畫面」
                    </div>
                </div>
            </div>`;
    }
    ov.classList.remove('hidden');
}

function closeWaDrawer() {
    document.getElementById('wa-drawer-overlay')?.classList.add('hidden');
}

function saveWaApiKey() {
    const key = String(document.getElementById('wa-settings-key')?.value || '').trim().replace(/^Bearer\s+/i, '').replace(/^["']|["']$/g, '').trim();
    if (!key.startsWith('sk-')) {
        alert('請貼上 sk- 開頭嘅 DeepSeek API Key。');
        return;
    }
    localStorage.setItem('deepseek_api_key', key);
    document.getElementById('wa-key-banner')?.classList.add('hidden');
    closeWaDrawer();
}

// ---------- Persona Modal ----------
function openWaPersonaModal(editCurrent) {
    const modal = document.getElementById('wa-persona-modal');
    if (!modal) return;
    const p = editCurrent ? waGetActivePersona() : null;
    document.getElementById('wpm-mode').value = p ? p.id : '';
    document.getElementById('wpm-title').textContent = p ? `編輯：${p.name}` : '✨ 新增泰語拍檔角色';
    document.getElementById('wpm-avatar').value = p ? (p.avatar || '🇹🇭') : '😎';
    document.getElementById('wpm-name').value = p ? p.name : '';
    document.getElementById('wpm-role').value = p ? p.role : '';
    document.getElementById('wpm-age').value = p ? (p.age || '') : '27 歲 · 曼谷人';
    document.getElementById('wpm-tone').value = p ? p.tone : 'พี่/น้อง（親切自然，多用 นะ / เลย / มั้ย / ป่ะ）';
    document.getElementById('wpm-slang').value = p ? (p.slangLevel || 'medium') : 'high';
    document.getElementById('wpm-interests').value = p ? p.interests : '曼谷美食、最新泰網潮語、日常文化';
    document.getElementById('wpm-note').value = p ? (p.customNote || '') : '';
    document.getElementById('wpm-delete-btn')?.classList.toggle('hidden', !p || waPersonas.length <= 1);
    modal.classList.remove('hidden');
}

function closeWaPersonaModal() {
    document.getElementById('wa-persona-modal')?.classList.add('hidden');
}

function saveWaPersonaFromModal(event) {
    if (event) event.preventDefault();
    const editId = document.getElementById('wpm-mode').value;
    const name = document.getElementById('wpm-name').value.trim();
    const role = document.getElementById('wpm-role').value.trim();
    if (!name || !role) return;
    const slangVal = document.getElementById('wpm-slang').value || 'medium';
    const formal = slangVal === 'formal';
    const data = {
        id: editId || ('custom-' + Date.now()),
        avatar: document.getElementById('wpm-avatar').value.trim() || (formal ? '🎓' : '🇹🇭'),
        name, role,
        age: document.getElementById('wpm-age').value.trim() || (formal ? '正式考試語域' : '曼谷在地人'),
        tone: document.getElementById('wpm-tone').value.trim(),
        slangLevel: slangVal,
        interests: document.getElementById('wpm-interests').value.trim(),
        customNote: document.getElementById('wpm-note').value.trim(),
        openingTh: formal
            ? `สวัสดีครับ กระผม${name.split(' ')[0]} ยินดีต้อนรับเข้าสู่การฝึกสนทนาภาษาไทยระดับทางการครับ`
            : `หวัดดีจ้า! เราชื่อ${name.split(' ')[0]}นะ ยินดีที่ได้คุยกัน! วันนี้เป็นไงบ้าง 😄`,
        openingZh: formal
            ? `你好，我是 ${name}，歡迎進入正式泰語模擬對練。`
            : `哈囉！我係 ${name}，好開心同你傾偈！今日過得點呀？`
    };
    if (editId) {
        const idx = waPersonas.findIndex(p => p.id === editId);
        if (idx !== -1) {
            data.openingTh = waPersonas[idx].openingTh || data.openingTh;
            data.openingZh = waPersonas[idx].openingZh || data.openingZh;
            if (waPersonas[idx].openingQuickReplies) data.openingQuickReplies = waPersonas[idx].openingQuickReplies;
            waPersonas[idx] = data;
        }
    } else {
        waPersonas.unshift(data);
        waActiveId = data.id;
    }
    waSavePersonas();
    closeWaPersonaModal();
    openWaChat(waActiveId);
}

function deleteWaCurrentPersona() {
    if (waPersonas.length <= 1) return;
    const p = waGetActivePersona();
    if (!confirm(`確定刪除「${p.name}」？`)) return;
    if (WA_DEFAULT_PERSONAS.some(d => d.id === p.id)) {
        let deleted = [];
        try { deleted = JSON.parse(localStorage.getItem(WA_DELETED_DEFAULTS_KEY) || '[]') || []; } catch (e) {}
        deleted.push(p.id);
        localStorage.setItem(WA_DELETED_DEFAULTS_KEY, JSON.stringify([...new Set(deleted)]));
    }
    waPersonas = waPersonas.filter(x => x.id !== p.id);
    delete waChats[p.id];
    waActiveId = waPersonas[0].id;
    waSavePersonas();
    waSaveChats();
    closeWaPersonaModal();
    backToWaList();
    waRenderChatHeader();
    waRenderMessages();
}

// ---------- Sentence Breakdown Sheet (句子拆解) ----------
const WA_EXPLAIN_HISTORY_KEY = 'thai_chat_explain_history_v1';
const WA_EXPLAIN_SYSTEM = `你是泰文老師。學生是香港人，母語廣東話，正在備考 CU-TFL 同時練習日常泰文交流。
學生會貼泰文句子／詞彙，或者就上一句追問。
用繁體中文、廣東話口吻回答。如果係新句子，請按這個次序簡潔清晰回答：
1. 整句意思：一句講完。
2. 逐個詞或詞組：泰文、羅馬拼音、意思、喺句入面做咩角色（可用 **粗體** 標示重點泰文詞）。
3. 語序／口語重點：一至三句，只講呢句真正要注意嘅位（例如口語縮寫、語氣詞、倒裝、正式 vs 口語分別）。
追問就直接答，唔好重覆成篇。唔好聲稱自己聽過錄音。`;

let waExplainHistory = [];
let waExplainBusy = false;

function waLoadExplainHistory() {
    try {
        const saved = JSON.parse(localStorage.getItem(WA_EXPLAIN_HISTORY_KEY) || '[]');
        waExplainHistory = Array.isArray(saved) ? saved.slice(-24) : [];
    } catch (e) {
        waExplainHistory = [];
    }
}

function waSaveExplainHistory() {
    try {
        localStorage.setItem(WA_EXPLAIN_HISTORY_KEY, JSON.stringify(waExplainHistory.slice(-24)));
    } catch (e) {}
}

function waFormatExplainMarkdown(text) {
    let html = waEsc(text);
    html = html.replace(/\*\*(.+?)\*\*/g, '<strong class="font-bold text-slate-900">$1</strong>');
    html = html.replace(/`([^`]+)`/g, '<code class="px-1 py-0.5 rounded bg-slate-100 text-slate-800 font-mono text-[12px]">$1</code>');
    html = html.replace(/^### (.+)$/gm, '<div class="font-black text-blue-800 mt-2 mb-0.5">$1</div>');
    html = html.replace(/^## (.+)$/gm, '<div class="font-black text-blue-900 mt-2 mb-0.5">$1</div>');
    html = html.replace(/^\d+\.\s+/gm, (m) => `<span class="font-black text-blue-700">${m}</span>`);
    html = html.replace(/\n/g, '<br>');
    return html;
}

function waRenderExplainMessages() {
    const box = document.getElementById('wa-explain-messages');
    if (!box) return;
    box.innerHTML = '';

    if (!waExplainHistory.length) {
        const intro = document.createElement('div');
        intro.className = 'bg-white border border-slate-200 rounded-2xl rounded-tl-none p-3.5 text-xs text-slate-600 leading-relaxed max-w-[92%] shadow-xs';
        intro.innerHTML = '喺傾偈時撳任何訊息下面嘅 <strong class="text-blue-700">「🔍 拆解」</strong> 就會即刻自動拆開嚟講！<br>亦可以直接喺下面貼上任何泰文字／句子，或者繼續追問用法。';
        box.appendChild(intro);
        return;
    }

    waExplainHistory.forEach(msg => {
        const row = document.createElement('div');
        if (msg.role === 'user') {
            row.className = 'ml-auto max-w-[88%] bg-blue-600 text-white rounded-2xl rounded-tr-none px-3.5 py-2.5 text-[14px] thai-font whitespace-pre-wrap break-words shadow-xs';
            row.textContent = msg.content;
        } else {
            row.className = 'max-w-[94%] bg-white border border-slate-200 rounded-2xl rounded-tl-none px-3.5 py-2.5 text-[13px] text-slate-700 leading-relaxed shadow-xs';
            row.innerHTML = waFormatExplainMarkdown(msg.content);
            if (typeof attachAiChatVocabBar === 'function') {
                attachAiChatVocabBar(row, msg.content, '💬 AI 對話新字');
            }
        }
        box.appendChild(row);
    });
    box.scrollTop = box.scrollHeight;
}

function openWaExplain(prefillText = '', autoSend = false) {
    const ov = document.getElementById('wa-explain-overlay');
    const input = document.getElementById('wa-explain-input');
    if (!ov) return;
    ov.classList.remove('hidden');
    waRenderExplainMessages();

    if (prefillText && input) {
        input.value = String(prefillText).trim();
        input.style.height = 'auto';
        input.style.height = `${Math.min(96, input.scrollHeight)}px`;
        if (autoSend) {
            sendWaExplainMessage();
            return;
        }
    }
    setTimeout(() => input?.focus(), 60);
}

function closeWaExplain() {
    document.getElementById('wa-explain-overlay')?.classList.add('hidden');
}

function clearWaExplainChat() {
    waExplainHistory = [];
    waSaveExplainHistory();
    waRenderExplainMessages();
}

async function sendWaExplainMessage(event) {
    if (event) event.preventDefault();
    if (waExplainBusy) return;
    const input = document.getElementById('wa-explain-input');
    const sendBtn = document.getElementById('wa-explain-send-btn');
    const box = document.getElementById('wa-explain-messages');
    const text = (input?.value || '').trim();
    if (!text) return;

    const apiKey = waReadKey();
    if (!apiKey) {
        closeWaExplain();
        openWaDrawer('settings');
        return;
    }

    if (input) {
        input.value = '';
        input.style.height = 'auto';
    }
    waExplainHistory.push({ role: 'user', content: text });
    waSaveExplainHistory();
    waRenderExplainMessages();

    const loading = document.createElement('div');
    loading.id = 'wa-explain-loading';
    loading.className = 'max-w-[80%] bg-blue-50 border border-blue-200 text-blue-700 rounded-2xl rounded-tl-none px-3.5 py-2 text-xs font-bold animate-pulse';
    loading.textContent = '⏳ 拆解緊，請稍候…';
    box?.appendChild(loading);
    if (box) box.scrollTop = box.scrollHeight;

    waExplainBusy = true;
    if (sendBtn) sendBtn.disabled = true;

    try {
        const messages = [{ role: 'system', content: WA_EXPLAIN_SYSTEM }].concat(waExplainHistory.slice(-12));
        const res = await fetch('https://api.deepseek.com/chat/completions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
            body: JSON.stringify({
                model: 'deepseek-flash',
                messages,
                temperature: 0.4,
                thinking: { type: 'disabled' }
            })
        });
        if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            throw new Error(err.error?.message || `DeepSeek HTTP ${res.status}`);
        }
        const data = await res.json();
        const msg = data.choices?.[0]?.message || {};
        const reply = String(msg.content || msg.reasoning_content || '').trim();
        if (!reply) throw new Error('DeepSeek 冇回應內容');

        loading.remove();
        waExplainHistory.push({ role: 'assistant', content: reply });
        waSaveExplainHistory();
        waRenderExplainMessages();
    } catch (err) {
        loading.remove();
        waExplainHistory.pop();
        waSaveExplainHistory();
        waRenderExplainMessages();
        if (input && !input.value) input.value = text;
        if (box) {
            const errDiv = document.createElement('div');
            errDiv.className = 'bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl px-3.5 py-2 text-xs';
            errDiv.textContent = `❌ 拆解失敗：${err.message}`;
            box.appendChild(errDiv);
            box.scrollTop = box.scrollHeight;
        }
    } finally {
        waExplainBusy = false;
        if (sendBtn) sendBtn.disabled = false;
    }
}

// ---------- PWA Install Prompt & Service Worker ----------
function isStandaloneMode() {
    return window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

function setupWaInstallPrompt() {
    if (isStandaloneMode() || localStorage.getItem(WA_INSTALL_DISMISSED_KEY) === '1') return;
    const banner = document.getElementById('wa-install-banner');
    const hint = document.getElementById('wa-install-hint');
    const btn = document.getElementById('wa-install-btn');
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);

    if (isIos && banner && hint) {
        hint.textContent = 'Safari 按「分享」⬆️ →「加至主畫面」即變全螢幕 App';
        banner.classList.remove('hidden');
    }

    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        waDeferredInstallPrompt = e;
        if (banner && btn) {
            hint.textContent = '無網址列・同 WhatsApp 一樣全螢幕一撳即開';
            btn.classList.remove('hidden');
            banner.classList.remove('hidden');
        }
    });
}

async function triggerWaInstall() {
    if (!waDeferredInstallPrompt) return;
    waDeferredInstallPrompt.prompt();
    await waDeferredInstallPrompt.userChoice.catch(() => {});
    waDeferredInstallPrompt = null;
    document.getElementById('wa-install-banner')?.classList.add('hidden');
}

function dismissWaInstallBanner() {
    localStorage.setItem(WA_INSTALL_DISMISSED_KEY, '1');
    document.getElementById('wa-install-banner')?.classList.add('hidden');
}

// ---------- Init ----------
document.addEventListener('DOMContentLoaded', () => {
    waLoadState();
    waLoadExplainHistory();
    waEnsureOpening(waGetActivePersona());
    waRenderStatsStrip();
    waRenderChatList();
    waRenderChatHeader();
    waRenderMessages();
    waRenderTopics();

    if (!waReadKey()) {
        document.getElementById('wa-key-banner')?.classList.remove('hidden');
    }

    // Enter sends on desktop hardware keyboards; mobile soft keyboard uses Enter for newline unless submitted via button
    const input = document.getElementById('wa-input');
    if (input) {
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey && window.innerWidth >= 768) {
                e.preventDefault();
                sendWaMessage();
            }
        });
    }

    const expInput = document.getElementById('wa-explain-input');
    if (expInput) {
        expInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey && window.innerWidth >= 768) {
                e.preventDefault();
                sendWaExplainMessage();
            }
        });
    }

    document.addEventListener('click', (e) => {
        const menu = document.getElementById('wa-more-menu');
        if (menu && !menu.classList.contains('hidden') && !menu.contains(e.target)) {
            closeWaMenu();
        }
    });

    setupWaInstallPrompt();

    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('./buddy-sw.js').catch(() => {});
    }
});
