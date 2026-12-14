// =====================
// News Classroom: fetch full real Thai news (BBC Thai / Thairath / manual)
// + Full Headline & Full-Article Bilingual Translation + AI Teacher Breakdown
// =====================

const NEWS_FEEDS = {
    bbc: { name: 'BBC Thai', rss: 'https://feeds.bbci.co.uk/thai/rss.xml' },
    thairath: { name: 'ไทยรัฐ', rss: 'https://www.thairath.co.th/rss/news' }
};
const NEWS_CACHE_KEY = 'news_analysis_cache_v3';
const NEWS_HEADLINE_ZH_KEY = 'news_headline_zh_cache';
const NEWS_FEED_CACHE_PREFIX = 'news_feed_cache_';

let newsSource = 'bbc';
let newsItems = [];
let newsAutoLoaded = false;
let currentArticle = null; // {url, title, titleZh, date, text}
let newsShowAllTranslations = true;
let newsShowRubyGloss = true;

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

function getHeadlineZhCache() {
    try { return JSON.parse(localStorage.getItem(NEWS_HEADLINE_ZH_KEY)) || {}; } catch (e) { return {}; }
}

function saveHeadlineZhCache(map) {
    const keys = Object.keys(map);
    if (keys.length > 150) {
        keys.slice(0, keys.length - 150).forEach(k => delete map[k]);
    }
    try { localStorage.setItem(NEWS_HEADLINE_ZH_KEY, JSON.stringify(map)); } catch (e) {}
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

// ---------- Full Article Extraction ----------
const NEWS_TEXT_BLACKLIST = [
    'คุกกี้', 'สมัครสมาชิก', 'ติดตามเรา', 'ข่าวยอดนิยม', 'อ่านเพิ่มเติม', 'ลงโฆษณา',
    'เงื่อนไขการใช้งาน', 'นโยบายความเป็นส่วนตัว', 'Copyright', '© ',
    'ข้ามไปที่เนื้อหา', 'ที่มาของภาพ', 'คำบรรยายภาพ', 'บีบีซีไม่มีส่วนรับผิดชอบ',
    'BBC News ไทย', 'เรื่องที่เกี่ยวข้อง', 'เนื้อหาที่เกี่ยวข้อง', 'เนื้อหาแนะนำ',
    'ติดตาม บีบีซีไทย', 'ข่าวเด่น', 'พอดแคสต์'
];

const NEWS_FOOTER_MARKERS = [
    'เรื่องที่เกี่ยวข้อง', 'ข่าวยอดนิยม', 'เนื้อหาที่เกี่ยวข้อง', 'หัวข้อที่เกี่ยวข้อง',
    'ข่าวเด่น', 'อ่านเพิ่มเติม', 'อ่านข่าวเพิ่มเติม', 'แท็กที่เกี่ยวข้อง',
    'เนื้อหาแนะนำ', 'ยอดนิยม'
];

function cleanJinaMarkdown(md) {
    const thaiRe = /[\u0E00-\u0E7F]/;
    let body = String(md || '');
    const contentIdx = body.indexOf('Markdown Content:');
    if (contentIdx !== -1) {
        body = body.slice(contentIdx + 'Markdown Content:'.length);
    }

    const seen = new Set();
    const out = [];
    for (let rawLine of body.split('\n')) {
        let line = rawLine.trim();
        if (!line) continue;
        if (/^!\[/.test(line)) continue; // markdown images
        if (/^[-*_]{3,}$/.test(line)) continue; // horizontal rules
        if (/^(Title|URL Source|Published Time|Markdown Content|Warning):/i.test(line)) continue;
        // Skip pure nav/related bullet lists that are links
        if (/^[\*\-]\s*\[.+\]\(.+\)$/.test(line)) continue;

        const isHeading = /^#{1,4}\s+/.test(line);
        line = line.replace(/^#+\s*/, '');
        line = line.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1');
        line = line.replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();

        if (!line || !thaiRe.test(line)) continue;

        // Stop cleanly if we've reached related/footer sections after collecting real body paragraphs
        if (out.length >= 3 && NEWS_FOOTER_MARKERS.some(m => line === m || (line.length < 45 && line.startsWith(m)))) {
            break;
        }

        if (NEWS_TEXT_BLACKLIST.some(b => line.includes(b))) continue;
        // Skip short nav items (unless it's an article subheading)
        if (!isHeading && line.length < 25) continue;
        // Skip pure date/byline stamps like "2 ชั่วโมงที่ผ่านมา"
        if (/^\d+\s*(นาที|ชั่วโมง|วัน|สัปดาห์)ที่ผ่านมา$/.test(line)) continue;
        if (seen.has(line)) continue;

        seen.add(line);
        out.push(line);
    }
    return out.join('\n\n');
}

function extractArticleText(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    doc.querySelectorAll('script, style, nav, footer, header, aside, form, iframe, noscript, figcaption').forEach(el => el.remove());
    const thaiRe = /[\u0E00-\u0E7F]/;
    const scope = doc.querySelector('article, main, [itemprop="articleBody"], .article-content') || doc.body;
    const candidates = Array.from(scope.querySelectorAll('p, h2, h3'));
    const seen = new Set();
    const paras = [];
    for (const el of candidates) {
        const t = (el.textContent || '').replace(/\s+/g, ' ').trim();
        const isHeading = el.tagName === 'H2' || el.tagName === 'H3';
        if (!t || !thaiRe.test(t)) continue;
        if (paras.length >= 3 && NEWS_FOOTER_MARKERS.some(m => t === m || (t.length < 45 && t.startsWith(m)))) {
            break;
        }
        if (!isHeading && t.length < 25) continue;
        if (NEWS_TEXT_BLACKLIST.some(b => t.includes(b))) continue;
        if (seen.has(t)) continue;
        seen.add(t);
        paras.push(t);
        if (paras.length >= 60) break;
    }
    return paras.join('\n\n');
}

// Fetch via r.jina.ai first; if too short (<500 chars), also try HTML proxy and keep the fuller text
async function fetchArticleText(url) {
    let jinaText = '';
    try {
        const md = await fetchTextWithTimeout(`https://r.jina.ai/${url}`, 30000);
        jinaText = cleanJinaMarkdown(md);
        if (jinaText.length >= 600) return jinaText;
    } catch (e) {
        console.warn('jina reader failed, trying HTML proxies:', e.message);
    }

    let htmlText = '';
    try {
        let html = '';
        try {
            html = await fetchTextWithTimeout(`https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`, 25000);
        } catch (e) {
            const res = await fetch(`https://api.allorigins.win/get?url=${encodeURIComponent(url)}`);
            if (!res.ok) throw new Error(`proxy ${res.status}`);
            const data = await res.json();
            html = data.contents || '';
        }
        htmlText = extractArticleText(html);
    } catch (e) {
        console.warn('HTML proxy failed:', e.message);
    }

    const best = htmlText.length > jinaText.length ? htmlText : jinaText;
    if (best.length >= 120) return best;
    throw new Error('未能擷取足夠嘅文章內容');
}

// Split full article into clean readable paragraphs without dropping any content
function splitArticleParagraphs(rawText, articleTitle) {
    const thaiRe = /[\u0E00-\u0E7F]/;
    const rawBlocks = String(rawText || '')
        .replace(/\r\n/g, '\n')
        .split(/\n{2,}|\n/)
        .map(s => s.replace(/\s+/g, ' ').trim())
        .filter(s => s && thaiRe.test(s));

    const cleanTitle = String(articleTitle || '').replace(/\s+/g, ' ').trim();
    const out = [];

    for (const block of rawBlocks) {
        // Avoid duplicating the headline as paragraph 1
        if (out.length === 0 && cleanTitle && block === cleanTitle) continue;
        if (block.length <= 550) {
            out.push(block);
        } else {
            // Split very long single-block pasted text at space boundaries near ~380 chars
            let rest = block;
            while (rest.length > 550) {
                let cut = rest.lastIndexOf(' ', 420);
                if (cut < 200) cut = rest.indexOf(' ', 380);
                if (cut === -1) break;
                out.push(rest.slice(0, cut).trim());
                rest = rest.slice(cut).trim();
            }
            if (rest) out.push(rest);
        }
        if (out.length >= 45) break;
    }
    return out;
}

// ---------- Feed & Headline Translation ----------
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
        // Auto-translate all headlines if DeepSeek API key is available
        translateAllNewsHeadlines(false);
    } catch (e) {
        console.error('Feed load failed:', e);
        const cached = readFeedCache(source);
        if (cached) {
            newsItems = cached;
            renderNewsList();
            status.textContent = `⚠️ 最新清單暫時載入唔到，先顯示稍早前嘅 ${NEWS_FEEDS[source].name}（${cached.length} 則）。可撳 ↻ 再試。`;
            translateAllNewsHeadlines(false);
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
    if (!list) return;
    list.innerHTML = '';
    const zhCache = getHeadlineZhCache();

    newsItems.forEach((item, i) => {
        const cachedZh = zhCache[item.link] || {};
        const card = document.createElement('button');
        card.className = 'text-left bg-white border rounded-2xl p-5 hover:-translate-y-0.5 hover:shadow-md hover:border-sky-300 transition';
        const dateStr = item.date ? new Date(item.date).toLocaleDateString('zh-HK', { month: 'short', day: 'numeric' }) : '';
        card.innerHTML = `
            <div class="flex items-start gap-3">
                <div class="flex-1 min-w-0">
                    <div class="thai-font font-bold text-slate-900 leading-snug">${escapeNewsHtml(item.title)}</div>
                    ${cachedZh.title_zh ? `<div class="text-sm font-bold text-sky-700 mt-1.5 leading-snug">🌐 ${escapeNewsHtml(cachedZh.title_zh)}</div>` : ''}
                    ${item.desc ? `<div class="thai-font text-xs text-slate-400 mt-2 leading-relaxed line-clamp-2">${escapeNewsHtml(item.desc.slice(0, 140))}</div>` : ''}
                    ${cachedZh.desc_zh ? `<div class="text-xs text-slate-600 mt-1 leading-relaxed line-clamp-2">${escapeNewsHtml(cachedZh.desc_zh)}</div>` : ''}
                </div>
                <div class="text-[10px] text-slate-300 whitespace-nowrap">${dateStr}</div>
            </div>`;
        card.onclick = () => openNewsArticle(i);
        list.appendChild(card);
    });
}

async function translateAllNewsHeadlines(userTriggered) {
    if (!newsItems.length) return;
    const apiKey = typeof readDeepSeekKey === 'function'
        ? readDeepSeekKey()
        : localStorage.getItem('deepseek_api_key');
    const status = document.getElementById('news-feed-status');
    const btn = document.getElementById('news-translate-list-btn');

    if (!apiKey) {
        if (userTriggered) {
            alert('請先喺右下角 Thai AI Assistant 貼上 DeepSeek API Key，先可以自動翻譯新聞標題。');
            if (typeof toggleChat === 'function') toggleChat();
        }
        return;
    }

    const zhCache = getHeadlineZhCache();
    const toTranslate = newsItems
        .map((it, idx) => ({ idx, link: it.link, title: it.title, desc: (it.desc || '').slice(0, 140) }))
        .filter(it => userTriggered || !zhCache[it.link]?.title_zh);

    if (!toTranslate.length) return;

    if (btn) { btn.disabled = true; btn.textContent = '⏳ 翻譯標題中…'; }
    if (status) status.textContent = `⏳ 正在翻譯 ${toTranslate.length} 則新聞標題與簡介…`;

    const prompt = `將以下泰文新聞標題同簡介準確翻譯成繁體中文（香港用語）。
輸入 JSON：
${JSON.stringify(toTranslate.map(x => ({ i: x.idx, title: x.title, desc: x.desc })))}

請輸出**純 JSON 陣列**（不要 markdown），順序對應每一項：
[{"i":0,"title_zh":"繁體中文標題","desc_zh":"繁體中文簡介（若原 desc 為空則填空字串）"}]`;

    try {
        let text = await callAiText(prompt, 0.2);
        text = text.replace(/```json|```/g, '').trim();
        const arr = JSON.parse(text.slice(text.indexOf('['), text.lastIndexOf(']') + 1));
        arr.forEach(row => {
            const item = newsItems[row.i];
            if (item && row.title_zh) {
                zhCache[item.link] = {
                    title_zh: String(row.title_zh).trim(),
                    desc_zh: String(row.desc_zh || '').trim()
                };
            }
        });
        saveHeadlineZhCache(zhCache);
        renderNewsList();
        if (status) status.textContent = `✅ ${NEWS_FEEDS[newsSource].name} · ${newsItems.length} 則新聞（標題已全部翻譯）`;
    } catch (err) {
        console.warn('Headline translation failed:', err);
        if (userTriggered && status) {
            status.textContent = `❌ 標題翻譯失敗：${typeof aiErrorMessage === 'function' ? aiErrorMessage(err) : err.message}`;
        }
    } finally {
        if (btn) { btn.disabled = false; btn.textContent = '🌐 翻譯全部標題'; }
    }
}

function escapeNewsHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// ---------- Reader View ----------
function playNewsHeadlineAudio() {
    if (currentArticle?.title && typeof playAudio === 'function') {
        playAudio(currentArticle.title);
    }
}

function showNewsReader(article, sourceLabel) {
    currentArticle = article;
    document.getElementById('news-list-view').classList.add('hidden');
    document.getElementById('news-reader').classList.remove('hidden');
    document.getElementById('news-analysis').classList.add('hidden');
    document.getElementById('news-reader-source').textContent = sourceLabel;
    document.getElementById('news-reader-date').textContent = article.date ? new Date(article.date).toLocaleString('zh-HK') : '';

    const titleEl = document.getElementById('news-reader-title');
    if (typeof renderClickableThai === 'function') {
        renderClickableThai(titleEl, article.title || '');
    } else {
        titleEl.textContent = article.title || '';
    }

    const titleZhEl = document.getElementById('news-reader-title-zh');
    const cachedHeadline = getHeadlineZhCache()[article.url]?.title_zh || article.titleZh || '';
    if (titleZhEl) {
        if (cachedHeadline) {
            titleZhEl.textContent = `🌐 ${cachedHeadline}`;
            titleZhEl.classList.remove('hidden');
        } else {
            titleZhEl.textContent = '';
            titleZhEl.classList.add('hidden');
        }
    }

    document.getElementById('news-reader-fun-title').textContent = '';
    const metaEl = document.getElementById('news-reader-meta');
    if (metaEl) { metaEl.textContent = ''; metaEl.classList.add('hidden'); }
    document.getElementById('news-reader-link').href = article.url.startsWith('http') ? article.url : '#';
    document.getElementById('news-reader-link').style.display = article.url.startsWith('http') ? '' : 'none';
    const raw = document.getElementById('news-raw-text');
    raw.classList.add('hidden');
    raw.textContent = article.text || '';
    document.getElementById('news-analyze-status').textContent = '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function updateArticleMetaBadge(text, paraCount) {
    const metaEl = document.getElementById('news-reader-meta');
    if (!metaEl) return;
    metaEl.textContent = `全文共 ${paraCount} 段 · 約 ${text.length.toLocaleString()} 字元`;
    metaEl.classList.remove('hidden');
}

function openNewsManual() {
    const input = (document.getElementById('news-manual-input')?.value || '').trim();
    if (!input) return;
    if (/^https?:\/\//i.test(input)) {
        showNewsReader({ url: input, title: input, date: '', text: '' }, '自訂網址');
        fetchCurrentArticleText();
    } else {
        if (input.length < 50) { alert('請貼上至少 50 字元嘅泰文原文。'); return; }
        const firstLine = input.split('\n').map(s => s.trim()).find(Boolean) || input.slice(0, 60);
        showNewsReader({ url: 'manual://' + Date.now(), title: firstLine.slice(0, 90), date: '', text: input }, '自訂原文');
        const paras = splitArticleParagraphs(input, firstLine);
        updateArticleMetaBadge(input, paras.length);
        document.getElementById('news-analyze-status').textContent = `✅ 已載入你貼上嘅全文（共 ${paras.length} 段，約 ${input.length} 字元）`;
        analyzeNewsArticle(false);
    }
}

async function openNewsArticle(index) {
    const item = newsItems[index];
    if (!item) return;
    const cachedTitleZh = getHeadlineZhCache()[item.link]?.title_zh || '';
    showNewsReader({ url: item.link, title: item.title, titleZh: cachedTitleZh, date: item.date, text: '' }, NEWS_FEEDS[newsSource].name);

    const cache = getNewsCache();
    if (cache[item.link] && cache[item.link].analysis?.version >= 3) {
        currentArticle.text = cache[item.link].rawText || '';
        document.getElementById('news-raw-text').textContent = currentArticle.text;
        const pCount = (cache[item.link].analysis.paragraphs || []).length;
        updateArticleMetaBadge(currentArticle.text, pCount);
        document.getElementById('news-analyze-status').textContent = `📦 已載入完整逐字＋逐段雙語快取（共 ${pCount} 段）。如需重新抓取可撳「🔄 重新完整翻譯」。`;
        renderNewsAnalysis(cache[item.link].analysis);
        return;
    }
    fetchCurrentArticleText();
}

async function fetchCurrentArticleText() {
    const status = document.getElementById('news-analyze-status');
    const item = currentArticle;
    status.textContent = '⏳ 正在抓取完整新聞原文…';
    try {
        const text = await fetchArticleText(item.url);
        if (!text || text.length < 120) throw new Error('內容太短');
        currentArticle.text = text;
        document.getElementById('news-raw-text').textContent = text;
        const paras = splitArticleParagraphs(text, item.title);
        updateArticleMetaBadge(text, paras.length);
        status.textContent = `✅ 已擷取完整原文（共 ${paras.length} 段，約 ${text.length} 字元），準備全文逐字翻譯…`;
        analyzeNewsArticle(false);
    } catch (e) {
        console.error('Article fetch failed:', e);
        const linkHtml = item.url.startsWith('http')
            ? `你可以撳「↗ 原網站」睇原文，或者<a href="${item.url}" target="_blank" rel="noopener" class="underline text-sky-600">複製全文</a>後貼喺下面：`
            : '請貼上泰文新聞原文：';
        status.innerHTML = `❌ 抓不到文章內容（${escapeNewsHtml(e.message)}）。${linkHtml}<div class="mt-2"><textarea id="news-paste-area" rows="5" class="w-full p-3 border rounded-xl text-sm thai-font" placeholder="貼上整篇泰文新聞原文…"></textarea><button onclick="usePastedNewsText()" class="mt-2 px-4 py-2 bg-sky-700 text-white rounded-xl text-xs font-bold">用呢篇全文上課</button></div>`;
    }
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
    const paras = splitArticleParagraphs(text, currentArticle.title);
    updateArticleMetaBadge(text, paras.length);
    document.getElementById('news-analyze-status').textContent = `✅ 已用你貼上嘅全文（共 ${paras.length} 段，約 ${text.length} 字元）`;
    analyzeNewsArticle(true);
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

// ---------- AI Full Translation & Word-by-Word Interlinear Glossing ----------
function showNewsApiKeyPrompt(message) {
    const status = document.getElementById('news-analyze-status');
    if (!status) return;
    status.innerHTML = `${escapeNewsHtml(message)}<div class="mt-2 flex flex-col sm:flex-row gap-2"><input id="news-deepseek-key" type="password" placeholder="DeepSeek key（sk-...）" class="flex-1 p-2 border rounded-xl text-xs" onkeydown="if(event.key==='Enter') saveNewsApiKey()"><button type="button" onclick="saveNewsApiKey()" class="px-3 py-2 bg-sky-700 text-white rounded-xl text-xs font-bold">儲存並全文翻譯</button></div>`;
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
    analyzeNewsArticle(false);
}

function getNewsCache() {
    try { return JSON.parse(localStorage.getItem(NEWS_CACHE_KEY)) || {}; } catch (e) { return {}; }
}

function saveNewsCache(url, analysis, rawText) {
    const cache = getNewsCache();
    cache[url] = { analysis, rawText, savedAt: Date.now() };
    const keys = Object.keys(cache);
    if (keys.length > 12) {
        keys.sort((a, b) => (cache[a].savedAt || 0) - (cache[b].savedAt || 0));
        delete cache[keys[0]];
    }
    try { localStorage.setItem(NEWS_CACHE_KEY, JSON.stringify(cache)); } catch (e) {}
}

function parseAiJsonLoose(text, isArray) {
    const cleaned = String(text || '').replace(/```json|```/g, '').trim();
    const open = isArray ? '[' : '{';
    const close = isArray ? ']' : '}';
    const s = cleaned.indexOf(open);
    const e = cleaned.lastIndexOf(close);
    if (s === -1 || e === -1 || e <= s) throw new Error('AI 回應格式異常，請再試一次');
    return JSON.parse(cleaned.slice(s, e + 1));
}

function normalizeGlossPairs(rawGloss) {
    if (!Array.isArray(rawGloss)) return [];
    const out = [];
    for (const entry of rawGloss) {
        if (Array.isArray(entry) && entry.length >= 1) {
            const th = String(entry[0] || '').trim();
            const zh = String(entry[1] || '').trim();
            if (th) out.push([th, zh]);
        } else if (entry && typeof entry === 'object') {
            const th = String(entry.th || entry.t || entry.word || '').trim();
            const zh = String(entry.zh || entry.z || entry.meaning || '').trim();
            if (th) out.push([th, zh]);
        }
    }
    return out;
}

function buildLocalGlossFallback(thaiText) {
    const tokens = typeof segmentThaiText === 'function'
        ? segmentThaiText(thaiText)
        : [{ segment: String(thaiText || ''), isWordLike: true }];
    const out = [];
    for (const tok of tokens) {
        const seg = String(tok.segment || '').trim();
        if (!seg) continue;
        if (tok.isWordLike && /[\u0E00-\u0E7F]/.test(seg)) {
            const info = typeof lookupWordInfo === 'function' ? lookupWordInfo(seg) : null;
            let shortZh = '';
            if (info && info.traditional) {
                shortZh = String(info.traditional).split(/[，,；;／/（(]/)[0].trim().slice(0, 6);
            }
            out.push([seg, shortZh]);
        } else {
            out.push([seg, '']);
        }
    }
    return out;
}

async function translateParagraphBatch(batchItems) {
    const payload = batchItems.map(b => ({ i: b.i, th: b.th }));
    const prompt = `你是專業泰語新聞翻譯老師，學生是香港人（繁體中文／廣東話）。
請對下面每一段泰文新聞同時完成 3 件事：
1. "zh"：完整、忠實、流暢嘅整段繁體中文翻譯（不要省略任何細節）。
2. "gloss"：將整段泰文按自然詞彙切分，輸出二維陣列 [["泰文詞","1-4字繁體中文翻譯"], ...]，涵蓋段內**每一個泰文詞**（順序完全跟原文、不可漏詞；英文或數字可原樣配簡短中文或空字串；每個詞嘅中文要貼合當前句子語境，力求簡短精準）。
3. "note"：1 句簡短重點詞彙或語法提示（若簡單可留空字串）。

輸入段落 JSON：
${JSON.stringify(payload)}

請輸出**純 JSON 陣列**（不要 markdown，順序與數量必須完全一致）：
[{"i":0,"zh":"完整繁體中文翻譯","gloss":[["รัฐบาล","政府"],["ประกาศ","宣布"]],"note":"簡短提示"}]`;

    const raw = await callAiText(prompt, 0.2);
    const arr = parseAiJsonLoose(raw, true);
    const map = new Map();
    arr.forEach(item => {
        if (item && Number.isInteger(item.i)) {
            map.set(item.i, {
                zh: String(item.zh || '').trim(),
                gloss: normalizeGlossPairs(item.gloss),
                note: String(item.note || '').trim()
            });
        }
    });
    return batchItems.map(b => {
        const hit = map.get(b.i);
        const gloss = hit && hit.gloss && hit.gloss.length ? hit.gloss : buildLocalGlossFallback(b.th);
        return {
            th: b.th,
            zh: hit?.zh || '（此段翻譯暫缺，可撳「🔄 重新完整翻譯」重試）',
            gloss,
            note: hit?.note || ''
        };
    });
}

async function analyzeNewsArticle(forceRefresh) {
    if (!currentArticle) return;
    if (forceRefresh && currentArticle.url.startsWith('http')) {
        const status = document.getElementById('news-analyze-status');
        if (status) status.textContent = '⏳ 重新抓取完整原文中…';
        try {
            const freshText = await fetchArticleText(currentArticle.url);
            if (freshText && freshText.length >= 120) {
                currentArticle.text = freshText;
                document.getElementById('news-raw-text').textContent = freshText;
            }
        } catch (e) {
            console.warn('Re-fetch failed, using existing text:', e.message);
        }
    }
    if (!currentArticle.text) return;

    const status = document.getElementById('news-analyze-status');
    const apiKey = typeof readDeepSeekKey === 'function'
        ? readDeepSeekKey()
        : localStorage.getItem('deepseek_api_key');
    if (!apiKey) {
        showNewsApiKeyPrompt('全文逐字翻譯與拆解要用 DeepSeek API key。貼上 sk- 開頭嘅 key，儲存後即刻開始。');
        return;
    }

    const cache = getNewsCache();
    if (!forceRefresh && cache[currentArticle.url]?.analysis?.version >= 3) {
        renderNewsAnalysis(cache[currentArticle.url].analysis);
        status.textContent = '📦 已載入完整逐字＋逐段雙語快取';
        return;
    }

    const btn = document.getElementById('news-analyze-btn');
    const reBtn = document.getElementById('news-reanalyze-btn');
    if (btn) { btn.disabled = true; btn.classList.add('opacity-50'); }
    if (reBtn) { reBtn.disabled = true; reBtn.classList.add('opacity-50'); }

    const rawParagraphs = splitArticleParagraphs(currentArticle.text, currentArticle.title);
    updateArticleMetaBadge(currentArticle.text, rawParagraphs.length);

    try {
        // Step 1: Full Headline Translation + Headline Word-by-Word Gloss + Summary + Vocab + Quiz + Funfact
        status.textContent = `⏳ 步驟 1/2：正在做標題逐字＋整句翻譯，並整理懶人包、詞彙同小測（全文共 ${rawParagraphs.length} 段）…`;
        const fullPreview = rawParagraphs.join('\n\n').slice(0, 7500);
        const overviewPrompt = `你是一位泰文新聞老師，學生是香港人（母語廣東話），目標考 CU-TFL Advanced 並提升實戰泰文能力。
以下是完整泰文新聞：
原標題：「${currentArticle.title}」
內文（共 ${rawParagraphs.length} 段）：
${fullPreview}

請輸出**純 JSON**（不要用 \`\`\` 包圍、不要加其他文字）：
{
  "title_zh": "原標題的完整、準確繁體中文翻譯（忠實翻譯原文意思）",
  "title_gloss": [["泰文詞1","1-4字繁中"],["泰文詞2","1-4字繁中"]],
  "fun_title": "一句廣東話亮點導讀（20字內，點出新聞看點）",
  "summary": ["4點繁體中文懶人包，每點30字內，涵蓋全文來龍去脈與重點細節"],
  "vocab": [{"th":"泰文詞語","pron":"羅馬拼音","zh":"繁體中文解釋","en":"concise English meaning (1-6 words)"} 共8個，揀文章中最具 CU-TFL 或實用價值嘅詞；每個詞必須同時提供 zh 同 en],
  "quiz": [{"q":"泰文理解問題","options":["泰文選項1","泰文選項2","泰文選項3","泰文選項4"],"answer":0,"why":"繁體中文解釋"} 共3題：第1題考主旨、第2題考細節、第3題考推論，answer是0-3],
  "funfact": "一個同呢單新聞相關嘅泰國文化/社會/商務背景知識（繁體中文，70字內）"
}`;

        const overviewRaw = await callAiText(overviewPrompt, 0.35);
        const overview = parseAiJsonLoose(overviewRaw, false);
        if (!overview.summary || !overview.vocab || !overview.quiz) throw new Error('AI 摘要回傳不完整');

        const titleGloss = normalizeGlossPairs(overview.title_gloss);

        // Cache translated headline for list view too
        if (overview.title_zh && currentArticle.url.startsWith('http')) {
            const hCache = getHeadlineZhCache();
            hCache[currentArticle.url] = {
                ...(hCache[currentArticle.url] || {}),
                title_zh: overview.title_zh
            };
            saveHeadlineZhCache(hCache);
            renderNewsList();
        }

        // Render overview + local fallback glosses immediately while AI translates batches
        const paragraphResults = rawParagraphs.map(th => ({
            th,
            zh: '⏳ 逐字＋整段翻譯中…',
            gloss: buildLocalGlossFallback(th),
            note: ''
        }));
        const analysis = {
            version: 3,
            title_zh: overview.title_zh || '',
            title_gloss: titleGloss.length ? titleGloss : buildLocalGlossFallback(currentArticle.title),
            fun_title: overview.fun_title || '',
            summary: overview.summary || [],
            vocab: overview.vocab || [],
            paragraphs: paragraphResults,
            quiz: overview.quiz || [],
            funfact: overview.funfact || ''
        };
        renderNewsAnalysis(analysis);

        // Step 2: Translate ALL paragraphs (word-by-word gloss + full paragraph zh) in batches of 4 (concurrency 2)
        const BATCH_SIZE = 4;
        const batches = [];
        for (let start = 0; start < rawParagraphs.length; start += BATCH_SIZE) {
            const end = Math.min(start + BATCH_SIZE, rawParagraphs.length);
            batches.push({
                start,
                end,
                items: rawParagraphs.slice(start, end).map((th, offset) => ({ i: start + offset, th }))
            });
        }

        let completedParas = 0;
        const CONCURRENCY = 2;
        for (let bIdx = 0; bIdx < batches.length; bIdx += CONCURRENCY) {
            const wave = batches.slice(bIdx, bIdx + CONCURRENCY);
            const waveEnd = wave[wave.length - 1].end;
            status.textContent = `⏳ 步驟 2/2：正在生成逐字＋整段翻譯（第 ${wave[0].start + 1}–${waveEnd} 段 / 共 ${rawParagraphs.length} 段）…`;

            const results = await Promise.all(wave.map(async (batch) => {
                try {
                    return { batch, translated: await translateParagraphBatch(batch.items) };
                } catch (batchErr) {
                    console.warn('Batch failed, retrying once:', batch.start, batchErr);
                    try {
                        return { batch, translated: await translateParagraphBatch(batch.items) };
                    } catch (retryErr) {
                        console.error('Batch retry failed:', batch.start, retryErr);
                        return {
                            batch,
                            translated: batch.items.map(it => ({
                                th: it.th,
                                zh: '（呢段翻譯逾時，可撳「🔄 重新完整翻譯」重試）',
                                gloss: buildLocalGlossFallback(it.th),
                                note: ''
                            }))
                        };
                    }
                }
            }));

            results.forEach(({ batch, translated }) => {
                translated.forEach((pObj, offset) => {
                    paragraphResults[batch.start + offset] = pObj;
                });
                completedParas += translated.length;
            });

            analysis.paragraphs = paragraphResults.slice();
            renderNewsParagraphsOnly(analysis.paragraphs);
        }

        analysis.paragraphs = paragraphResults;
        saveNewsCache(currentArticle.url, analysis, currentArticle.text);
        renderNewsAnalysis(analysis);
        status.textContent = `✅ 全文完成！標題＋全部 ${completedParas} 段已附「每個泰文字正下方中文翻譯」＋「整段流暢中譯」`;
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
        if (btn) { btn.disabled = false; btn.classList.remove('opacity-50'); }
        if (reBtn) { reBtn.disabled = false; reBtn.classList.remove('opacity-50'); }
    }
}

// ---------- Render Interlinear Word-by-Word Gloss & Bilingual Paragraphs ----------
function toggleAllNewsTranslations() {
    newsShowAllTranslations = !newsShowAllTranslations;
    const btn = document.getElementById('news-toggle-all-zh-btn');
    if (btn) btn.textContent = newsShowAllTranslations ? '🙈 隱藏整段翻譯' : '👁️ 顯示整段翻譯';
    document.querySelectorAll('.news-para-zh-box').forEach(el => {
        el.classList.toggle('hidden', !newsShowAllTranslations);
    });
}

function toggleNewsRubyGloss() {
    newsShowRubyGloss = !newsShowRubyGloss;
    const reader = document.getElementById('news-reader');
    if (reader) reader.classList.toggle('hide-ruby', !newsShowRubyGloss);
    const btn = document.getElementById('news-toggle-ruby-btn');
    if (btn) btn.textContent = newsShowRubyGloss ? '🔤 隱藏逐字翻譯' : '🔤 顯示逐字翻譯';
}

function renderInterlinearThai(container, glossPairs, rawThai, contextSentence, isHeadline) {
    if (!container) return;
    container.innerHTML = '';
    const pairs = (Array.isArray(glossPairs) && glossPairs.length)
        ? glossPairs
        : buildLocalGlossFallback(rawThai);

    const flow = document.createElement('div');
    flow.className = 'thai-ruby-flow';
    const thaiRe = /[\u0E00-\u0E7F]/;

    pairs.forEach(([th, zh]) => {
        const cleanTh = String(th || '').trim();
        const cleanZh = String(zh || '').trim();
        if (!cleanTh) return;

        const hasThai = thaiRe.test(cleanTh);
        const unit = document.createElement('span');
        unit.className = hasThai ? 'thai-ruby-unit' : 'inline-flex flex-col items-center px-0.5 text-slate-500';

        const topEl = document.createElement('span');
        topEl.className = isHeadline
            ? 'thai-ruby-th thai-font text-2xl font-black text-slate-900'
            : 'thai-ruby-th thai-font text-lg font-medium text-slate-900';
        topEl.textContent = cleanTh;
        unit.appendChild(topEl);

        if (cleanZh || hasThai) {
            const subEl = document.createElement('span');
            subEl.className = 'thai-ruby-zh';
            subEl.textContent = cleanZh || '·';
            unit.appendChild(subEl);
        }

        if (hasThai) {
            unit.title = cleanZh ? `${cleanTh}：${cleanZh}（點擊聽發音／存 SRS）` : '點擊聽發音／查字存 SRS';
            unit.addEventListener('click', (e) => {
                e.stopPropagation();
                if (typeof openWordPopover === 'function') {
                    openWordPopover(cleanTh, unit, contextSentence || rawThai, cleanZh);
                } else if (typeof playAudio === 'function') {
                    playAudio(cleanTh);
                }
            });
        }
        flow.appendChild(unit);
    });

    container.appendChild(flow);
}

function renderNewsParagraphsOnly(paragraphs) {
    const paras = document.getElementById('news-paragraphs');
    const badge = document.getElementById('news-para-count-badge');
    if (badge) badge.textContent = `共 ${paragraphs.length} 段`;
    if (!paras) return;
    paras.innerHTML = '';

    (paragraphs || []).forEach((p, i) => {
        const block = document.createElement('div');
        block.className = 'border rounded-2xl overflow-hidden bg-white';

        const topRow = document.createElement('div');
        topRow.className = 'p-4 flex items-start gap-3';

        const textWrap = document.createElement('div');
        textWrap.className = 'flex-1 min-w-0';

        const tagRow = document.createElement('div');
        tagRow.className = 'mb-2';
        tagRow.innerHTML = `<span class="inline-block text-[11px] font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded-md">第 ${i + 1} 段</span>`;
        textWrap.appendChild(tagRow);

        const interlinearBox = document.createElement('div');
        renderInterlinearThai(interlinearBox, p.gloss, p.th || '', p.th || '', false);
        textWrap.appendChild(interlinearBox);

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
        toggleBtn.textContent = '段譯';

        btnCol.appendChild(audioBtn);
        btnCol.appendChild(toggleBtn);
        topRow.appendChild(textWrap);
        topRow.appendChild(btnCol);

        const zhDiv = document.createElement('div');
        zhDiv.className = `news-para-zh-box border-t bg-sky-50/70 px-4 py-3 text-sm text-slate-700 leading-relaxed space-y-1.5 ${newsShowAllTranslations ? '' : 'hidden'}`;
        zhDiv.innerHTML = `
            <div class="font-medium text-slate-800">${escapeNewsHtml(p.zh || '')}</div>
            ${p.note ? `<div class="text-xs text-sky-800 bg-white/80 border border-sky-100 rounded-lg px-2.5 py-1.5">💡 ${escapeNewsHtml(p.note)}</div>` : ''}`;
        toggleBtn.onclick = () => zhDiv.classList.toggle('hidden');

        block.appendChild(topRow);
        block.appendChild(zhDiv);
        paras.appendChild(block);
    });
}

function renderNewsAnalysis(a) {
    window._currentNewsAnalysis = a;
    document.getElementById('news-analysis').classList.remove('hidden');

    const reader = document.getElementById('news-reader');
    if (reader) reader.classList.toggle('hide-ruby', !newsShowRubyGloss);

    // Render word-by-word interlinear gloss on the headline itself too!
    const titleEl = document.getElementById('news-reader-title');
    if (titleEl && currentArticle?.title) {
        renderInterlinearThai(titleEl, a.title_gloss, currentArticle.title, currentArticle.title, true);
    }

    const titleZhEl = document.getElementById('news-reader-title-zh');
    if (titleZhEl && a.title_zh) {
        titleZhEl.textContent = `🌐 完整標題翻譯：${a.title_zh}`;
        titleZhEl.classList.remove('hidden');
    }
    document.getElementById('news-reader-fun-title').textContent = a.fun_title ? `💡 亮點導讀：${a.fun_title}` : '';

    const sum = document.getElementById('news-summary');
    sum.innerHTML = (a.summary || []).map(s => `<li class="flex gap-2"><span>•</span><span>${escapeNewsHtml(s)}</span></li>`).join('');

    const vocab = document.getElementById('news-vocab');
    vocab.innerHTML = '';
    (a.vocab || []).forEach((v, i) => {
        const inSrs = typeof isWordInSrsStore === 'function' ? isWordInSrsStore(v.th) : false;
        const inBank = typeof hasVocabInBank === 'function' ? Boolean(hasVocabInBank(v.th)) : false;
        const row = document.createElement('div');
        row.className = 'flex items-center gap-2 border rounded-xl px-3 py-2.5 bg-slate-50';
        row.innerHTML = `
            <div class="flex-1 min-w-0">
                <span class="thai-font font-bold text-slate-800">${escapeNewsHtml(v.th)}</span>
                <span class="text-xs text-slate-400 ml-2">${escapeNewsHtml(v.pron || '')}</span>
                <div class="text-xs text-slate-500">${escapeNewsHtml(v.zh || '')}${v.en ? `<span class="news-vocab-en text-slate-400 ml-1.5">· ${escapeNewsHtml(v.en)}</span>` : `<span class="news-vocab-en text-slate-300 ml-1.5"></span>`}</div>
            </div>
            <div class="flex items-center gap-1 shrink-0">
                <button type="button" class="px-2 py-1 rounded-lg bg-white border text-xs hover:bg-slate-100" title="聽發音" onclick="playAudio(newsVocabTh(${i}))">🔊</button>
                <button type="button" ${inSrs ? 'disabled' : ''} class="${inSrs ? 'px-2 py-1 rounded-lg text-[11px] font-bold bg-emerald-100 text-emerald-700 border border-emerald-200' : 'px-2 py-1 rounded-lg text-[11px] font-bold bg-amber-500 text-white hover:bg-amber-600 transition'}" title="加入 SRS 生字重溫" onclick="addNewsVocabToSrs(${i}, this)">${inSrs ? '✓ SRS' : '＋SRS'}</button>
                <button type="button" ${inBank ? 'disabled' : ''} class="${inBank ? 'px-2 py-1 rounded-lg text-[11px] font-bold bg-slate-200 text-slate-500' : 'px-2 py-1 rounded-lg text-[11px] font-bold bg-indigo-600 text-white hover:bg-indigo-700 transition'}" title="${inBank ? '生字庫已有此詞' : '查重並加入主生字庫（中英對照）'}" onclick="addNewsVocabToBank(${i}, this)">${inBank ? '✓ 庫已有' : '＋生字庫'}</button>
            </div>`;
        row.dataset.newsVocabIndex = String(i);
        vocab.appendChild(row);
    });
    window._newsVocab = a.vocab || [];
    ensureNewsVocabEnglish(a);

    renderNewsParagraphsOnly(a.paragraphs || []);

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

const _newsVocabEnPending = new WeakSet();

// Older cached analyses (before English was added to the prompt) only have zh.
// Fill in English in one small AI call so every news word is bilingual.
async function ensureNewsVocabEnglish(a) {
    const list = a && Array.isArray(a.vocab) ? a.vocab : [];
    const missing = list.filter(v => v && v.th && !String(v.en || '').trim());
    if (!missing.length || _newsVocabEnPending.has(list)) return;
    if (typeof aiTranslateVocabToEnglish !== 'function') return;
    _newsVocabEnPending.add(list);
    try {
        const map = await aiTranslateVocabToEnglish(missing.map(v => ({ thai: v.th, traditional: v.zh || '' })));
        let changed = false;
        list.forEach((v, i) => {
            const en = map.get(normalizeThaiVocabKey(v.th));
            if (en && !String(v.en || '').trim()) {
                v.en = en;
                changed = true;
                const span = document.querySelector(`#news-vocab [data-news-vocab-index="${i}"] .news-vocab-en`);
                if (span && window._newsVocab === list) {
                    span.textContent = `· ${en}`;
                    span.className = 'news-vocab-en text-slate-400 ml-1.5';
                }
            }
        });
        if (changed && currentArticle?.url && window._currentNewsAnalysis === a && typeof saveNewsCache === 'function') {
            saveNewsCache(currentArticle.url, a, currentArticle.text);
        }
    } catch (err) {
        console.warn('News vocab English backfill skipped:', err && err.message);
    } finally {
        _newsVocabEnPending.delete(list);
    }
}

function addNewsVocabToSrs(i, btn) {
    const v = (window._newsVocab || [])[i];
    if (!v || typeof srsAddWord !== 'function') return;
    srsAddWord(v.th, { meaning: v.zh || '', english: v.en || '', pron: v.pron || '', category: '📰 新聞詞彙' });
    btn.textContent = '✓ SRS';
    btn.disabled = true;
    btn.className = 'px-2 py-1 rounded-lg text-[11px] font-bold bg-emerald-100 text-emerald-700 border border-emerald-200';
}

function addNewsVocabToBank(i, btn) {
    const v = (window._newsVocab || [])[i];
    if (!v || typeof addWordToVocabBank !== 'function') return;
    const res = addWordToVocabBank({
        thai: v.th,
        traditional: v.zh || '',
        english: v.en || '',
        pronunciation: v.pron || '',
        category: '📰 新聞新字'
    });
    if (res.status === 'added' || res.status === 'exists') {
        btn.textContent = res.status === 'added' ? '✓ 已入庫' : '✓ 庫已有';
        btn.disabled = true;
        btn.className = res.status === 'added'
            ? 'px-2 py-1 rounded-lg text-[11px] font-bold bg-emerald-100 text-emerald-700 border border-emerald-200'
            : 'px-2 py-1 rounded-lg text-[11px] font-bold bg-slate-200 text-slate-500';
    }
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
