// =====================
// News Classroom: fetch real Thai news (BBC Thai / Thairath) + AI teacher breakdown
// =====================

const NEWS_FEEDS = {
    bbc: { name: 'BBC Thai', rss: 'https://feeds.bbci.co.uk/thai/rss.xml' },
    thairath: { name: 'ไทยรัฐ', rss: 'https://www.thairath.co.th/rss/news' }
};
const NEWS_CACHE_KEY = 'news_analysis_cache';

let newsSource = 'bbc';
let newsItems = [];
let newsAutoLoaded = false;
let currentArticle = null; // {url, title, date, text}

async function fetchTextWithTimeout(url, ms = 25000) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), ms);
    try {
        const res = await fetch(url, { signal: ctrl.signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const text = await res.text();
        if (!text || text.length < 100) throw new Error('empty response');
        return text;
    } finally {
        clearTimeout(t);
    }
}

async function fetchJsonWithTimeout(url, ms = 12000) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), ms);
    try {
        const res = await fetch(url, { signal: ctrl.signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return await res.json();
    } finally {
        clearTimeout(t);
    }
}

function cleanFeedDesc(value) {
    return String(value || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function itemsFromRss2Json(data) {
    if (!data || data.status !== 'ok' || !Array.isArray(data.items)) {
        throw new Error(data?.message || 'rss2json empty');
    }
    return data.items.slice(0, 14).map(item => ({
        title: String(item.title || '').trim(),
        link: String(item.link || '').trim(),
        date: item.pubDate || '',
        desc: cleanFeedDesc(item.description || item.content || '')
    })).filter(i => i.title && i.link);
}

function itemsFromRssXml(xmlText) {
    const doc = new DOMParser().parseFromString(xmlText, 'text/xml');
    if (doc.querySelector('parsererror')) throw new Error('bad xml');
    return Array.from(doc.querySelectorAll('item')).slice(0, 14).map(item => {
        const title = item.querySelector('title')?.textContent?.trim() || '';
        let link = item.querySelector('link')?.textContent?.trim() || '';
        if (!link) {
            const guid = item.querySelector('guid');
            if (guid && guid.getAttribute('isPermaLink') !== 'false') link = guid.textContent?.trim() || '';
        }
        if (!link) {
            const atom = item.getElementsByTagName('link');
            for (const node of atom) {
                const href = node.getAttribute('href');
                if (href) { link = href; break; }
            }
        }
        return {
            title,
            link,
            date: item.querySelector('pubDate')?.textContent?.trim() || '',
            desc: cleanFeedDesc(item.querySelector('description')?.textContent || '')
        };
    }).filter(i => i.title && i.link);
}

const NEWS_FEED_CACHE_PREFIX = 'news_feed_cache_';

function readFeedCache(source) {
    try {
        const data = JSON.parse(sessionStorage.getItem(NEWS_FEED_CACHE_PREFIX + source) || 'null');
        if (!data?.items?.length) return null;
        if (Date.now() - data.savedAt > 6 * 60 * 60 * 1000) return null;
        return data.items;
    } catch (e) {
        return null;
    }
}

function writeFeedCache(source, items) {
    try {
        sessionStorage.setItem(NEWS_FEED_CACHE_PREFIX + source, JSON.stringify({ savedAt: Date.now(), items }));
    } catch (e) { /* ignore quota */ }
}

// rss2json is the reliable path. allorigins often returns 522, so it is only a fallback.
async function fetchNewsItems(source) {
    const rss = NEWS_FEEDS[source].rss;
    const errors = [];
    try {
        const data = await fetchJsonWithTimeout(`https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(rss)}&count=15`, 12000);
        const items = itemsFromRss2Json(data);
        if (items.length) return items;
        errors.push('rss2json 冇新聞');
    } catch (e) {
        errors.push(e.name === 'AbortError' ? 'rss2json 逾時' : (e.message || 'rss2json'));
    }

    const xmlUrls = [
        `https://api.allorigins.win/get?url=${encodeURIComponent(rss)}`,
        `https://api.allorigins.win/raw?url=${encodeURIComponent(rss)}`,
        `https://corsproxy.io/?${encodeURIComponent(rss)}`
    ];
    for (const url of xmlUrls) {
        try {
            let xmlText = '';
            if (url.includes('allorigins.win/get')) {
                const data = await fetchJsonWithTimeout(url, 12000);
                xmlText = data.contents || '';
                if (!xmlText || xmlText.length < 100) throw new Error('empty proxy');
            } else {
                xmlText = await fetchTextWithTimeout(url, 12000);
            }
            const items = itemsFromRssXml(xmlText);
            if (items.length) return items;
        } catch (e) {
            errors.push(e.name === 'AbortError' ? 'proxy 逾時' : (e.message || 'proxy'));
        }
    }
    throw new Error(errors[0] || '載入失敗');
}

// For articles: r.jina.ai reader returns clean text; fallback to HTML proxy + DOM extraction
async function fetchArticleText(url) {
    try {
        const md = await fetchTextWithTimeout(`https://r.jina.ai/${url}`, 30000);
        const text = cleanJinaMarkdown(md);
        if (text.length >= 200) return text;
        throw new Error('jina text too short');
    } catch (e) {
        console.warn('jina reader failed, trying HTML proxies:', e.message);
    }
    let html = '';
    try {
        html = await fetchTextWithTimeout(`https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`, 25000);
    } catch (e) {
        const res = await fetch(`https://api.allorigins.win/get?url=${encodeURIComponent(url)}`);
        if (!res.ok) throw new Error(`proxy ${res.status}`);
        const data = await res.json();
        html = data.contents || '';
    }
    return extractArticleText(html);
}

function cleanJinaMarkdown(md) {
    const thaiRe = /[\u0E00-\u0E7F]/;
    const out = [];
    for (let line of md.split('\n')) {
        line = line.trim();
        if (!line) continue;
        if (/^!\[/.test(line)) continue; // images
        if (/^(Title|URL Source|Published Time|Markdown Content|Warning):/.test(line)) continue;
        line = line.replace(/^#+\s*/, '');
        line = line.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1');
        if (!line || !thaiRe.test(line)) continue;
        out.push(line);
    }
    return out.join('\n\n');
}

// ---------- Feed ----------
function autoLoadNews() {
    if (!newsAutoLoaded) {
        newsAutoLoaded = true;
        loadNewsFeed('bbc');
    }
}

function updateNewsSourceButtons() {
    document.querySelectorAll('.news-src').forEach(btn => {
        const active = btn.dataset.nsrc === newsSource;
        btn.className = active
            ? 'news-src px-4 py-2 rounded-full text-xs font-bold bg-slate-900 text-white'
            : 'news-src px-4 py-2 rounded-full text-xs font-bold bg-white border text-slate-600';
    });
}

async function loadNewsFeed(source, force) {
    newsSource = source;
    updateNewsSourceButtons();
    const status = document.getElementById('news-feed-status');
    const list = document.getElementById('news-list');
    const empty = document.getElementById('news-list-empty');
    status.textContent = `⏳ 載入緊 ${NEWS_FEEDS[source].name} 最新新聞…`;
    list.innerHTML = '';
    empty.classList.add('hidden');
    try {
        const items = await fetchNewsItems(source);
        newsItems = items;
        writeFeedCache(source, items);
        renderNewsList();
        status.textContent = `✅ ${NEWS_FEEDS[source].name} · ${items.length} 則新聞`;
    } catch (e) {
        console.error('Feed load failed:', e);
        const cached = readFeedCache(source);
        if (cached) {
            newsItems = cached;
            renderNewsList();
            status.textContent = `⚠️ 最新清單暫時載入唔到，先顯示稍早前嘅 ${NEWS_FEEDS[source].name}（${cached.length} 則）。可撳 ↻ 再試。`;
            return;
        }
        status.textContent = source === 'thairath'
            ? `❌ ไทยรัฐ 嘅 CloudFront 防火牆擋咗自動抓取。請用下面嘅貼上欄，人手複製新聞原文貼上。`
            : `❌ 載入失敗（${e.message}）。請撳 ↻ 再試，或者貼上新聞網址／原文。`;
        empty.classList.remove('hidden');
    }
}

function renderNewsList() {
    const list = document.getElementById('news-list');
    list.innerHTML = '';
    newsItems.forEach((item, i) => {
        const card = document.createElement('button');
        card.className = 'text-left bg-white border rounded-2xl p-5 hover:-translate-y-0.5 hover:shadow-md hover:border-sky-300 transition';
        const dateStr = item.date ? new Date(item.date).toLocaleDateString('zh-HK', { month: 'short', day: 'numeric' }) : '';
        card.innerHTML = `
            <div class="flex items-start gap-3">
                <div class="flex-1">
                    <div class="thai-font font-bold text-slate-800 leading-snug">${escapeNewsHtml(item.title)}</div>
                    ${item.desc ? `<div class="thai-font text-xs text-slate-400 mt-2 leading-relaxed line-clamp-2">${escapeNewsHtml(item.desc.slice(0, 120))}…</div>` : ''}
                </div>
                <div class="text-[10px] text-slate-300 whitespace-nowrap">${dateStr}</div>
            </div>`;
        card.onclick = () => openNewsArticle(i);
        list.appendChild(card);
    });
}

function escapeNewsHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// ---------- Article extraction ----------
const NEWS_TEXT_BLACKLIST = ['คุกกี้', 'สมัครสมาชิก', 'ติดตามเรา', 'ข่าวยอดนิยม', 'อ่านเพิ่มเติม', 'ลงโฆษณา', 'เงื่อนไขการใช้งาน', 'นโยบายความเป็นส่วนตัว', 'Copyright', '© '];

function showNewsReader(article, sourceLabel) {
    currentArticle = article;
    document.getElementById('news-list-view').classList.add('hidden');
    document.getElementById('news-reader').classList.remove('hidden');
    document.getElementById('news-analysis').classList.add('hidden');
    document.getElementById('news-reader-source').textContent = sourceLabel;
    document.getElementById('news-reader-date').textContent = article.date ? new Date(article.date).toLocaleString('zh-HK') : '';
    document.getElementById('news-reader-title').textContent = article.title;
    document.getElementById('news-reader-fun-title').textContent = '';
    document.getElementById('news-reader-link').href = article.url.startsWith('http') ? article.url : '#';
    document.getElementById('news-reader-link').style.display = article.url.startsWith('http') ? '' : 'none';
    const raw = document.getElementById('news-raw-text');
    raw.classList.add('hidden');
    raw.textContent = article.text || '';
    document.getElementById('news-analyze-status').textContent = '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function openNewsManual() {
    const input = (document.getElementById('news-manual-input')?.value || '').trim();
    if (!input) return;
    if (/^https?:\/\//i.test(input)) {
        showNewsReader({ url: input, title: input, date: '', text: '' }, '自訂網址');
        fetchCurrentArticleText();
    } else {
        if (input.length < 50) { alert('請貼上至少 50 字元嘅泰文原文。'); return; }
        showNewsReader({ url: 'manual://' + Date.now(), title: input.slice(0, 50) + '…', date: '', text: input }, '自訂原文');
        document.getElementById('news-analyze-status').textContent = `✅ 已用你貼上嘅原文（約 ${input.length} 字元）`;
        analyzeNewsArticle();
    }
}

async function openNewsArticle(index) {
    const item = newsItems[index];
    if (!item) return;
    showNewsReader({ url: item.link, title: item.title, date: item.date, text: '' }, NEWS_FEEDS[newsSource].name);

    // Check analysis cache first
    const cache = getNewsCache();
    if (cache[item.link]) {
        document.getElementById('news-analyze-status').textContent = '📦 用呢篇嘅快取分析（之前已拆解過）';
        currentArticle.text = cache[item.link].rawText || '';
        document.getElementById('news-raw-text').textContent = currentArticle.text;
        renderNewsAnalysis(cache[item.link].analysis);
        return;
    }
    fetchCurrentArticleText();
}

async function fetchCurrentArticleText() {
    const status = document.getElementById('news-analyze-status');
    const item = currentArticle;
    try {
        const text = await fetchArticleText(item.url);
        if (!text || text.length < 120) throw new Error('內容太短');
        currentArticle.text = text;
        document.getElementById('news-raw-text').textContent = text;
        status.textContent = `✅ 已擷取原文（約 ${text.length} 字元）。撳「AI 老師拆解」開始上課！`;
        analyzeNewsArticle();
    } catch (e) {
        console.error('Article fetch failed:', e);
        const linkHtml = item.url.startsWith('http')
            ? `你可以撳「↗ 原網站」睇原文，或者<a href="${item.url}" target="_blank" rel="noopener" class="underline text-sky-600">複製原文</a>後貼喺下面：`
            : '請貼上泰文新聞原文：';
        status.innerHTML = `❌ 抓不到文章內容（${escapeNewsHtml(e.message)}）。${linkHtml}<div class="mt-2"><textarea id="news-paste-area" rows="4" class="w-full p-3 border rounded-xl text-sm thai-font" placeholder="貼上泰文新聞原文…"></textarea><button onclick="usePastedNewsText()" class="mt-2 px-4 py-2 bg-sky-700 text-white rounded-xl text-xs font-bold">用呢段文字上課</button></div>`;
    }
}

function extractArticleText(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    doc.querySelectorAll('script, style, nav, footer, header, aside, form, iframe, noscript').forEach(el => el.remove());
    const thaiRe = /[\u0E00-\u0E7F]/;
    const candidates = Array.from(doc.querySelectorAll('article p, main p, [itemprop="articleBody"] p, .article-content p, p'));
    const seen = new Set();
    const paras = [];
    for (const p of candidates) {
        const t = (p.textContent || '').replace(/\s+/g, ' ').trim();
        if (t.length < 30) continue;
        if (!thaiRe.test(t)) continue;
        if (NEWS_TEXT_BLACKLIST.some(b => t.includes(b))) continue;
        if (seen.has(t)) continue;
        seen.add(t);
        paras.push(t);
        if (paras.length >= 12) break;
    }
    return paras.join('\n\n');
}

function usePastedNewsText() {
    const ta = document.getElementById('news-paste-area');
    const text = (ta?.value || '').trim();
    if (text.length < 50) {
        alert('請貼上至少 50 字元嘅泰文原文。');
        return;
    }
    currentArticle.text = text;
    document.getElementById('news-raw-text').textContent = text;
    document.getElementById('news-analyze-status').textContent = `✅ 已用你貼上嘅原文（約 ${text.length} 字元）`;
    analyzeNewsArticle();
}

function closeNewsArticle() {
    document.getElementById('news-reader').classList.add('hidden');
    document.getElementById('news-list-view').classList.remove('hidden');
}

function toggleNewsRawText() {
    const raw = document.getElementById('news-raw-text');
    raw.classList.toggle('hidden');
    if (!raw.textContent && currentArticle) raw.textContent = currentArticle.text || '（未有原文）';
}

// ---------- AI analysis ----------
function showNewsApiKeyPrompt(message) {
    const status = document.getElementById('news-analyze-status');
    if (!status) return;
    status.innerHTML = `${escapeNewsHtml(message)}<div class="mt-2 flex flex-col sm:flex-row gap-2"><input id="news-deepseek-key" type="password" placeholder="DeepSeek key（sk-...）" class="flex-1 p-2 border rounded-xl text-xs" onkeydown="if(event.key==='Enter') saveNewsApiKey()"><button type="button" onclick="saveNewsApiKey()" class="px-3 py-2 bg-sky-700 text-white rounded-xl text-xs font-bold">儲存並拆解</button></div>`;
    document.getElementById('news-deepseek-key')?.focus();
}

function saveNewsApiKey() {
    const key = String(document.getElementById('news-deepseek-key')?.value || '').trim().replace(/^Bearer\s+/i, '').replace(/^["']|["']$/g, '').trim();
    if (!key.startsWith('sk-')) {
        alert('請貼上 sk- 開頭嘅 DeepSeek API key。');
        return;
    }
    localStorage.setItem('deepseek_api_key', key);
    localStorage.removeItem('gemini_api_key');
    localStorage.removeItem('gemini_region_blocked');
    const mainInput = document.getElementById('deepseek-key-input-main');
    if (mainInput) mainInput.value = key;
    if (typeof checkApiKey === 'function') checkApiKey();
    analyzeNewsArticle();
}

function getNewsCache() {
    try { return JSON.parse(localStorage.getItem(NEWS_CACHE_KEY)) || {}; } catch (e) { return {}; }
}

function saveNewsCache(url, analysis, rawText) {
    const cache = getNewsCache();
    cache[url] = { analysis, rawText, savedAt: Date.now() };
    const keys = Object.keys(cache);
    if (keys.length > 20) {
        keys.sort((a, b) => (cache[a].savedAt || 0) - (cache[b].savedAt || 0));
        delete cache[keys[0]];
    }
    localStorage.setItem(NEWS_CACHE_KEY, JSON.stringify(cache));
}

async function analyzeNewsArticle() {
    if (!currentArticle || !currentArticle.text) return;
    const status = document.getElementById('news-analyze-status');
    const apiKey = typeof readDeepSeekKey === 'function'
        ? readDeepSeekKey()
        : localStorage.getItem('deepseek_api_key');
    if (!apiKey) {
        showNewsApiKeyPrompt('拆解要用 DeepSeek API key。貼上 sk- 開頭嘅 key，儲存後會即刻開始拆解。');
        return;
    }
    const cache = getNewsCache();
    if (cache[currentArticle.url]) {
        renderNewsAnalysis(cache[currentArticle.url].analysis);
        status.textContent = '📦 用快取分析';
        return;
    }
    const btn = document.getElementById('news-analyze-btn');
    btn.disabled = true;
    btn.classList.add('opacity-50');
    status.textContent = '⏳ AI 老師閱讀緊，準備懶人包同小測…（約 10–20 秒）';

    const articleSnippet = currentArticle.text.slice(0, 3500);
    const prompt = `你是一位泰文新聞老師，學生是香港人（母語廣東話），泰文程度 Intermediate，目標考 CU-TFL Advanced。
以下是今天的新聞，標題：「${currentArticle.title}」
內文：
${articleSnippet}

請輸出**純 JSON**（不要用 \`\`\` 包圍、不要加任何其他文字），格式如下：
{
  "fun_title": "一句有趣的繁體中文標題（可用廣東話口吻，15字內，例如講吓呢單嘢嘅亮點）",
  "summary": ["3-4點繁體中文懶人包，每點25字內，講清楚呢單新聞嘅來龍去脈"],
  "vocab": [{"th":"泰文詞語","pron":"羅馬拼音","zh":"繁體中文解釋"} 共6個，揀新聞中較進階、考試有用的詞],
  "paragraphs": [{"th":"從原文揀出的泰文句子或短段","zh":"該段的繁體中文解說，指出重點句式或難點"} 共4-6段，按原文順序],
  "quiz": [{"q":"泰文理解問題","options":["泰文選項1","泰文選項2","泰文選項3","泰文選項4"],"answer":0,"why":"繁體中文解釋"} 共2題，一題考主旨一題考細節或推論，answer是0-3],
  "funfact": "一個同呢單新聞相關嘅泰國文化/社會冷知識（繁體中文，60字內）"
}`;

    try {
        let text = await callAiText(prompt, 0.6);
        text = text.replace(/```json|```/g, '').trim();
        const s = text.indexOf('{');
        const e = text.lastIndexOf('}');
        if (s === -1 || e === -1) throw new Error('bad format');
        const analysis = JSON.parse(text.slice(s, e + 1));
        if (!analysis.summary || !analysis.vocab || !analysis.quiz) throw new Error('incomplete');
        saveNewsCache(currentArticle.url, analysis, currentArticle.text);
        renderNewsAnalysis(analysis);
        status.textContent = `✅ 拆解完成（用緊 ${window._lastAiProvider || 'AI'}）！建議次序：懶人包 → 詞彙 → 逐段導讀 → 小測`;
        if (typeof trackDailyActivity === 'function') trackDailyActivity('reading', true);
    } catch (err) {
        console.error('News analysis failed:', err);
        const raw = String(err && err.message || err);
        if (raw.includes('NO_API_KEY') || raw.includes('BAD_API_KEY')) {
            showNewsApiKeyPrompt(typeof aiErrorMessage === 'function' ? aiErrorMessage(err) : raw);
            return;
        }
        const friendly = typeof aiErrorMessage === 'function' ? aiErrorMessage(err) : raw;
        status.textContent = `❌ 拆解失敗：${friendly}`;
    } finally {
        btn.disabled = false;
        btn.classList.remove('opacity-50');
    }
}

// ---------- Render analysis ----------
function renderNewsAnalysis(a) {
    window._currentNewsAnalysis = a;
    document.getElementById('news-analysis').classList.remove('hidden');
    document.getElementById('news-reader-fun-title').textContent = a.fun_title ? `💡 ${a.fun_title}` : '';

    const sum = document.getElementById('news-summary');
    sum.innerHTML = (a.summary || []).map(s => `<li class="flex gap-2"><span>•</span><span>${escapeNewsHtml(s)}</span></li>`).join('');

    const vocab = document.getElementById('news-vocab');
    vocab.innerHTML = '';
    (a.vocab || []).forEach((v, i) => {
        const row = document.createElement('div');
        row.className = 'flex items-center gap-2 border rounded-xl px-3 py-2.5 bg-slate-50';
        row.innerHTML = `
            <div class="flex-1 min-w-0">
                <span class="thai-font font-bold text-slate-800">${escapeNewsHtml(v.th)}</span>
                <span class="text-xs text-slate-400 ml-2">${escapeNewsHtml(v.pron || '')}</span>
                <div class="text-xs text-slate-500">${escapeNewsHtml(v.zh || '')}</div>
            </div>
            <button class="text-lg px-1" title="聽發音" onclick="playAudio(newsVocabTh(${i}))">🔊</button>
            <button class="text-lg px-1" title="加入生字重溫" onclick="addNewsVocabToSrs(${i}, this)">＋</button>`;
        vocab.appendChild(row);
    });
    window._newsVocab = a.vocab || [];

    const paras = document.getElementById('news-paragraphs');
    paras.innerHTML = '';
    (a.paragraphs || []).forEach((p, i) => {
        const block = document.createElement('div');
        block.className = 'border rounded-2xl overflow-hidden bg-white';

        const topRow = document.createElement('div');
        topRow.className = 'p-4 flex items-start gap-3';

        const textWrap = document.createElement('div');
        textWrap.className = 'flex-1 thai-font text-base text-slate-800 leading-loose';
        const tag = document.createElement('span');
        tag.className = 'inline-block text-xs font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded-md mr-2';
        tag.textContent = `第${i + 1}段`;
        textWrap.appendChild(tag);

        const bodySpan = document.createElement('span');
        if (typeof renderClickableThai === 'function') {
            renderClickableThai(bodySpan, p.th || '');
        } else {
            bodySpan.textContent = p.th || '';
        }
        textWrap.appendChild(bodySpan);

        const btnCol = document.createElement('div');
        btnCol.className = 'flex flex-col gap-1.5 shrink-0';

        const audioBtn = document.createElement('button');
        audioBtn.type = 'button';
        audioBtn.className = 'px-2.5 py-1.5 bg-sky-50 text-sky-700 rounded-lg text-xs font-bold hover:bg-sky-100 transition';
        audioBtn.textContent = '🔊 聽';
        audioBtn.onclick = () => playAudio(p.th || '');

        const toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.className = 'px-2.5 py-1.5 bg-slate-100 text-slate-600 rounded-lg text-xs font-bold hover:bg-slate-200 transition';
        toggleBtn.textContent = '💬 解說';

        btnCol.appendChild(audioBtn);
        btnCol.appendChild(toggleBtn);
        topRow.appendChild(textWrap);
        topRow.appendChild(btnCol);

        const zhDiv = document.createElement('div');
        zhDiv.className = 'hidden border-t bg-sky-50/60 p-4 text-sm text-slate-600 leading-relaxed';
        zhDiv.textContent = `💬 ${p.zh || ''}`;
        toggleBtn.onclick = () => zhDiv.classList.toggle('hidden');

        block.appendChild(topRow);
        block.appendChild(zhDiv);
        paras.appendChild(block);
    });

    const quiz = document.getElementById('news-quiz');
    quiz.innerHTML = '';
    (a.quiz || []).forEach((q, qi) => {
        const wrap = document.createElement('div');
        wrap.className = 'border rounded-2xl p-4';
        const opts = (q.options || []).map((o, oi) =>
            `<button class="news-quiz-opt w-full text-left px-4 py-2.5 rounded-xl border-2 border-slate-200 hover:border-sky-400 text-sm thai-font transition" onclick="answerNewsQuiz(${qi}, ${oi}, this)">${String.fromCharCode(65 + oi)}. ${escapeNewsHtml(o)}</button>`
        ).join('');
        wrap.innerHTML = `
            <div class="thai-font font-bold text-slate-800 mb-3">Q${qi + 1}. ${escapeNewsHtml(q.q)}</div>
            <div class="grid gap-2">${opts}</div>
            <div id="news-quiz-fb-${qi}" class="hidden mt-3 text-sm"></div>`;
        quiz.appendChild(wrap);
    });
    window._newsQuiz = a.quiz || [];
    window._newsQuizAnswered = {};

    document.getElementById('news-funfact').textContent = a.funfact || '';
    if (typeof initNewsFourSkillExtensions === 'function') {
        initNewsFourSkillExtensions(a);
    }
}

function newsVocabTh(i) {
    return (window._newsVocab || [])[i]?.th || '';
}

function addNewsVocabToSrs(i, btn) {
    const v = (window._newsVocab || [])[i];
    if (!v || typeof srsAddWord !== 'function') return;
    srsAddWord(v.th, { meaning: v.zh || '', pron: v.pron || '', category: '📰 新聞詞彙' });
    btn.textContent = '✓';
    btn.disabled = true;
}

function answerNewsQuiz(qi, oi, btn) {
    if (window._newsQuizAnswered?.[qi]) return;
    window._newsQuizAnswered[qi] = true;
    const q = (window._newsQuiz || [])[qi];
    if (!q) return;
    const correct = oi === q.answer;
    const wrap = btn.closest('div.border');
    wrap.querySelectorAll('.news-quiz-opt').forEach((b, i) => {
        b.disabled = true;
        if (i === q.answer) b.className = 'news-quiz-opt w-full text-left px-4 py-2.5 rounded-xl border-2 border-emerald-500 bg-emerald-50 text-sm thai-font font-bold';
        else if (i === oi) b.className = 'news-quiz-opt w-full text-left px-4 py-2.5 rounded-xl border-2 border-rose-400 bg-rose-50 text-sm thai-font';
        else b.className = 'news-quiz-opt w-full text-left px-4 py-2.5 rounded-xl border-2 border-slate-200 text-sm thai-font opacity-60';
    });
    const fb = document.getElementById(`news-quiz-fb-${qi}`);
    fb.classList.remove('hidden');
    fb.className = `mt-3 text-sm p-3 rounded-xl ${correct ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'}`;
    fb.innerHTML = `<b>${correct ? '✅ 啱咗！' : '❌ 唔啱。'}</b> ${escapeNewsHtml(q.why || '')}`;
    if (typeof trackDailyActivity === 'function') trackDailyActivity('reading', correct);
    if (!correct && typeof logError === 'function') {
        logError({
            skill: 'reading',
            type: `📰 新聞 · ${currentArticle?.title?.slice(0, 30) || ''}`,
            passage: (currentArticle?.text || '').slice(0, 500),
            question: q.q,
            options: q.options,
            answer: q.answer,
            chosen: q.options[oi],
            explanation: q.why || ''
        });
    }
}
