const EXPLAIN_SYSTEM = `你是泰文老師。學生是香港人，母語廣東話，正在備考 CU-TFL。
學生會貼泰文句子，或者就上一句追問。
用繁體中文、廣東話口吻回答。第一句如果是新句子，請按這個次序：
1. 整句意思：一句講完。
2. 逐個詞或詞組：泰文、羅馬拼音、意思、喺句入面做咩角色。
3. 語序重點：一至三句，只講呢句真正要注意的位，例如 不、ไหม、時間、因為。
追問就直接答，唔好重覆成篇。唔好聲稱自己聽過錄音。`;

let explainHistory = [];
let explainBusy = false;

function focusExplainInput() {
    const input = document.getElementById('explain-input');
    if (input) input.focus();
}

function explainHasKey() {
    if (typeof readDeepSeekKey === 'function') return !!readDeepSeekKey();
    return !!localStorage.getItem('deepseek_api_key');
}

function showExplainKeyPrompt(message) {
    const box = document.getElementById('explain-key');
    const msg = document.getElementById('explain-key-msg');
    if (msg) msg.textContent = message;
    if (box) box.classList.remove('hidden');
    document.getElementById('explain-key-input')?.focus();
}

function hideExplainKeyPrompt() {
    document.getElementById('explain-key')?.classList.add('hidden');
}

function saveExplainKey() {
    const key = String(document.getElementById('explain-key-input')?.value || '').trim().replace(/^Bearer\s+/i, '').replace(/^["']|["']$/g, '').trim();
    if (!key.startsWith('sk-')) {
        alert('請貼上 sk- 開頭嘅 DeepSeek API key。');
        return;
    }
    localStorage.setItem('deepseek_api_key', key);
    const mainInput = document.getElementById('deepseek-key-input-main');
    if (mainInput) mainInput.value = key;
    if (typeof checkApiKey === 'function') checkApiKey();
    hideExplainKeyPrompt();
    focusExplainInput();
}

function clearExplainChat() {
    explainHistory = [];
    const box = document.getElementById('explain-messages');
    if (!box) return;
    box.innerHTML = '';
    appendExplainBubble('assistant', '對話清咗。貼下一句泰文。');
}

function appendExplainBubble(role, text, id) {
    const box = document.getElementById('explain-messages');
    if (!box) return null;
    const row = document.createElement('div');
    if (id) row.id = id;
    if (role === 'user') {
        row.className = 'ml-auto max-w-2xl bg-blue-600 text-white rounded-2xl rounded-tr-none px-4 py-3 text-sm thai-font whitespace-pre-wrap';
        row.textContent = text;
    } else {
        row.className = 'max-w-2xl bg-white border rounded-2xl rounded-tl-none px-4 py-3 text-sm text-slate-700 markdown-content';
        row.innerHTML = typeof parseMarkdown === 'function' ? parseMarkdown(text) : escapeExplainHtml(text);
        if (!id && text !== '對話清咗。貼下一句泰文。' && typeof attachAiChatVocabBar === 'function') {
            attachAiChatVocabBar(row, text, '💬 AI 對話新字');
        }
    }
    box.appendChild(row);
    box.scrollTop = box.scrollHeight;
    return row;
}

async function sendExplainMessage(event) {
    if (event) event.preventDefault();
    if (explainBusy) return;
    const input = document.getElementById('explain-input');
    const text = (input?.value || '').trim();
    if (!text) return;
    if (!explainHasKey()) {
        showExplainKeyPrompt('拆解要用 DeepSeek API key。貼上 sk- 開頭嘅 key 再送出。');
        return;
    }
    hideExplainKeyPrompt();
    input.value = '';
    appendExplainBubble('user', text);
    explainHistory.push({ role: 'user', content: text });
    const loadingId = 'explain-loading-' + Date.now();
    appendExplainBubble('assistant', '拆解緊…', loadingId);
    explainBusy = true;
    const sendBtn = document.getElementById('explain-send');
    if (sendBtn) sendBtn.disabled = true;

    try {
        const reply = await callExplainChat();
        explainHistory.push({ role: 'assistant', content: reply });
        const loading = document.getElementById(loadingId);
        if (loading) loading.remove();
        appendExplainBubble('assistant', reply);
    } catch (error) {
        explainHistory.pop();
        const loading = document.getElementById(loadingId);
        if (loading) loading.remove();
        const raw = String(error && error.message || error);
        if (raw.includes('NO_API_KEY') || raw.includes('BAD_API_KEY')) {
            showExplainKeyPrompt(typeof aiErrorMessage === 'function' ? aiErrorMessage(error) : 'DeepSeek key 用唔到，請再貼一次。');
        }
        appendExplainBubble('assistant', typeof aiErrorMessage === 'function' ? aiErrorMessage(error) : raw);
    } finally {
        explainBusy = false;
        if (sendBtn) sendBtn.disabled = false;
        focusExplainInput();
    }
}

async function callExplainChat() {
    const key = typeof readDeepSeekKey === 'function' ? readDeepSeekKey() : localStorage.getItem('deepseek_api_key');
    if (!key) throw new Error('NO_API_KEY');
    const messages = [{ role: 'system', content: EXPLAIN_SYSTEM }].concat(explainHistory.slice(-12));
    const res = await fetch('https://api.deepseek.com/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${key}` },
        body: JSON.stringify({
            model: 'deepseek-flash',
            messages,
            temperature: 0.4,
            thinking: { type: 'disabled' }
        })
    });
    if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        const message = errData.error?.message || 'unknown error';
        if (res.status === 401 || /api key|authentication/i.test(message)) throw new Error('BAD_API_KEY');
        throw new Error(`DeepSeek ${res.status}: ${message}`);
    }
    const data = await res.json();
    const message = data.choices?.[0]?.message || {};
    const text = message.content || message.reasoning_content || '';
    if (!text.trim()) throw new Error('DeepSeek 冇回應內容');
    return text.trim();
}

function escapeExplainHtml(value) {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

document.addEventListener('DOMContentLoaded', () => {
    const input = document.getElementById('explain-input');
    if (!input) return;
    input.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            sendExplainMessage();
        }
    });
});
