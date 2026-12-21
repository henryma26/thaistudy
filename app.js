// --- 1. CONFIGURATION ---
// We are using vocabulary.js for data storage to avoid browser CORS issues.

// --- 2. CORE UI LOGIC ---
function showSection(sectionId) {
    document.querySelectorAll('.section').forEach(s => s.classList.add('hidden'));
    const target = document.getElementById(sectionId);
    if (target) target.classList.remove('hidden');
    if (typeof updateCutflNavigation === 'function') updateCutflNavigation(sectionId);
    if (sectionId === 'srs' && typeof renderSrsSession === 'function') renderSrsSession();
    if (sectionId === 'review' && typeof startErrorReview === 'function') startErrorReview();
    if (sectionId === 'news' && typeof autoLoadNews === 'function') autoLoadNews();
    if (sectionId === 'explain' && typeof focusExplainInput === 'function') focusExplainInput();
    if (sectionId === 'dashboard' && typeof renderDashboardAnalytics === 'function') renderDashboardAnalytics();
    if (typeof closeWordPopover === 'function') closeWordPopover();
}

// --- 3. AUDIO & THAI SEGMENTATION LOGIC ---
let voices = [];
function loadVoices() {
    voices = window.speechSynthesis.getVoices();
}
if ('speechSynthesis' in window) {
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
}

function getPreferredTtsRate() {
    const saved = parseFloat(localStorage.getItem('thai_tts_rate'));
    return Number.isFinite(saved) && saved >= 0.5 && saved <= 1.5 ? saved : 0.9;
}

function setPreferredTtsRate(rate) {
    const parsed = parseFloat(rate);
    if (!Number.isFinite(parsed)) return;
    localStorage.setItem('thai_tts_rate', String(parsed));
    document.querySelectorAll('.tts-rate-select').forEach(el => {
        el.value = String(parsed);
    });
}

function playAudio(text, customRate) {
    if (!text) return;
    if (typeof thaiTtsPlay === 'function') {
        thaiTtsPlay(text, customRate);
        return;
    }
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'th-TH';
    utterance.rate = typeof customRate === 'number' ? customRate : getPreferredTtsRate();
    const thaiVoice = voices.find(v => v.lang && v.lang.toLowerCase().includes('th'));
    if (thaiVoice) utterance.voice = thaiVoice;
    window.speechSynthesis.speak(utterance);
}

let _thaiWordSegmenter = null;
function segmentThaiText(text) {
    const str = String(text || '');
    if (!str) return [];
    try {
        if (!_thaiWordSegmenter && typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
            _thaiWordSegmenter = new Intl.Segmenter('th', { granularity: 'word' });
        }
        if (_thaiWordSegmenter) {
            return Array.from(_thaiWordSegmenter.segment(str)).map(s => ({
                segment: s.segment,
                isWordLike: !!s.isWordLike
            }));
        }
    } catch (e) {
        console.warn('Thai segmenter fallback:', e);
    }
    return str.split(/(\s+)/).filter(Boolean).map(seg => ({
        segment: seg,
        isWordLike: /[\u0E00-\u0E7FA-Za-z0-9]/.test(seg)
    }));
}

function countThaiWords(text) {
    return segmentThaiText(text).filter(s => s.isWordLike && /[\u0E00-\u0E7FA-Za-z0-9]/.test(s.segment)).length;
}

// --- 4. CARD CREATION ---
function createConsonantCard(c) {
    const colors = { 'mid': 'bg-blue-50 text-blue-700', 'high': 'bg-red-50 text-red-700', 'low': 'bg-green-50 text-green-700' };
    return `
        <div onclick="playAudio('${c.char}')" class="p-4 border rounded-xl bg-white flex flex-col items-center text-center cursor-pointer hover:shadow-md transition min-h-[160px] justify-between">
            <div class="flex flex-col items-center gap-1 w-full">
                <div class="flex justify-center items-end gap-3 mb-1">
                    <div class="flex flex-col items-center">
                        <span class="text-[8px] text-slate-400 uppercase font-bold leading-none mb-1">Trad.</span>
                        <div class="thai-font text-4xl leading-tight">${c.char}</div>
                    </div>
                    <div class="flex flex-col items-center">
                        <span class="text-[8px] text-slate-400 uppercase font-bold leading-none mb-1">Mod.</span>
                        <div class="thai-modern text-4xl text-slate-300 leading-tight">${c.char}</div>
                    </div>
                </div>
                <div class="thai-font text-sm font-bold text-slate-600">${c.thaiName}</div>
                <div class="text-xs text-slate-400">${c.name}</div>
            </div>
            <div class="mt-2 px-2 py-0.5 text-[10px] font-bold rounded ${colors[c.class] || 'bg-slate-50'}">${c.class} class</div>
        </div>`;
}

function createVowelCard(v) {
    const audioText = v.char.replace('-', 'ก');
    return `
        <div onclick="playAudio('${audioText}')" class="p-4 border rounded-xl bg-white flex flex-col items-center text-center cursor-pointer hover:shadow-md transition min-h-[140px] justify-between">
            <div class="flex flex-col items-center gap-1 w-full">
                <div class="flex justify-center items-end gap-3 mb-1">
                    <div class="flex flex-col items-center">
                        <span class="text-[8px] text-slate-400 uppercase font-bold leading-none mb-1">Trad.</span>
                        <div class="thai-font text-4xl leading-tight">${v.char}</div>
                    </div>
                    <div class="flex flex-col items-center">
                        <span class="text-[8px] text-slate-400 uppercase font-bold leading-none mb-1">Mod.</span>
                        <div class="thai-modern text-4xl text-slate-300 leading-tight">${v.char}</div>
                    </div>
                </div>
                <div class="thai-font text-sm font-bold text-slate-600 line-clamp-1">${v.thaiName}</div>
            </div>
            <div class="text-xs text-slate-400 mt-1">${v.name}</div>
        </div>`;
}

// --- 5. DATA LOADING ---
function loadVocabulary() {
    if (typeof vocabularyDataList === 'undefined') {
        console.error("vocabularyDataList not found. Make sure vocabulary.js is loaded.");
        return;
    }
    initQuizCategoryDropdown();
}

function initQuizCategoryDropdown() {
    const select = document.getElementById('quiz-vocab-category');
    if (select && typeof vocabularyDataList !== 'undefined') {
        const cats = [...new Set(vocabularyDataList.map(i => i.category))].sort();
        select.innerHTML = `<option value="All">All Categories (所有類別 - ${vocabularyDataList.length} 字)</option>` + 
            cats.map(c => `<option value="${c}">${c}</option>`).join('');
    }
    const dirSelect = document.getElementById('quiz-vocab-direction');
    if (dirSelect) {
        const savedDir = localStorage.getItem('thai_quiz_vocab_dir');
        if (['thai2zh', 'zh2thai', 'audio2zh', 'type_recall'].includes(savedDir)) {
            dirSelect.value = savedDir;
        }
    }
    const countSelect = document.getElementById('quiz-vocab-count');
    if (countSelect) {
        const savedCount = localStorage.getItem('thai_quiz_vocab_count');
        if (['10', '20', '30', 'endless'].includes(savedCount)) {
            countSelect.value = savedCount;
        }
    }
    const thaiOnlyEl = document.getElementById('quiz-thai-only-mode');
    if (thaiOnlyEl) {
        const savedOnly = localStorage.getItem('thai_quiz_thai_only');
        thaiOnlyEl.checked = savedOnly === null ? true : savedOnly === '1';
    }
}

// --- 6. INITIALIZATION ---
document.addEventListener('DOMContentLoaded', () => {
    // Consonants
    const cGrid = document.getElementById('consonants-grid');
    if (cGrid && typeof thaiData !== 'undefined' && thaiData.consonants) {
        cGrid.innerHTML = thaiData.consonants.map(c => createConsonantCard(c)).join('');
    }
    
    // Vowels
    const vGrid = document.getElementById('vowels-grid');
    if (vGrid && typeof thaiData !== 'undefined' && thaiData.vowels) {
        vGrid.innerHTML = thaiData.vowels.map(v => createVowelCard(v)).join('');
    }

    loadVocabulary();
    
    // Notebook initialization
    loadNotes();
    
    // Chat initialization
    checkApiKey();

    // Tone Calculator initialization
    initToneCalculator();

    // Speaking practice initialization
    newSpeakingPrompt();
    renderSpeakingHistory();
});

// --- 8. NOTEBOOK LOGIC ---

let myNotes = JSON.parse(localStorage.getItem('thai_notes') || '[]');

function saveNote() {
    const thai = document.getElementById('note-thai').value.trim();
    const trad = document.getElementById('note-trad').value.trim();
    const context = document.getElementById('note-context').value.trim();

    if (!thai || !trad) {
        alert("Please enter both the Thai word and its translation.");
        return;
    }

    const newNote = {
        id: Date.now(),
        thai,
        trad,
        context,
        date: new Date().toLocaleDateString()
    };

    myNotes.unshift(newNote);
    localStorage.setItem('thai_notes', JSON.stringify(myNotes));
    if (typeof srsAddWord === 'function') {
        srsAddWord(thai, { meaning: trad, pron: '', category: '生字筆記' });
    }
    
    // Clear inputs
    document.getElementById('note-thai').value = '';
    document.getElementById('note-trad').value = '';
    document.getElementById('note-context').value = '';
    
    renderNotes();
}

function loadNotes() {
    renderNotes();
}

function addNoteToSrs(id, btn) {
    const note = myNotes.find(n => n.id === id);
    if (!note || typeof srsAddWord !== 'function') return;
    srsAddWord(note.thai, { meaning: note.trad, pron: '', category: '生字筆記' });
    if (btn) {
        btn.textContent = '✓ 已入 SRS';
        btn.disabled = true;
    }
}

function renderNotes() {
    const list = document.getElementById('notes-list');
    const noNotes = document.getElementById('no-notes');
    if (!list || !noNotes) return;

    if (myNotes.length === 0) {
        list.innerHTML = '';
        noNotes.classList.remove('hidden');
        return;
    }

    noNotes.classList.add('hidden');
    list.innerHTML = myNotes.map(note => `
        <div class="bg-white p-5 rounded-2xl shadow-sm border border-indigo-50 hover:border-indigo-200 transition group relative">
            <button onclick="deleteNote(${note.id})" class="absolute top-2 right-2 opacity-0 group-hover:opacity-100 text-slate-300 hover:text-red-500 transition p-1">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
            </button>
            <div class="flex justify-between items-start mb-2">
                <div class="thai-font text-3xl text-indigo-900">${escapeSpeakingHtml(note.thai)}</div>
                <button onclick="playAudio('${String(note.thai).replace(/'/g, "\\'")}')" class="text-indigo-400 hover:text-indigo-600 transition">🔊</button>
            </div>
            <div class="text-lg font-bold text-slate-700 mb-2">${escapeSpeakingHtml(note.trad)}</div>
            ${note.context ? `<div class="text-xs text-slate-500 bg-slate-50 p-2 rounded-lg italic border-l-2 border-indigo-200">${escapeSpeakingHtml(note.context)}</div>` : ''}
            <div class="text-[10px] text-slate-400 mt-3 flex justify-between items-center">
                <span>Added on ${escapeSpeakingHtml(note.date)}</span>
                <button onclick="addNoteToSrs(${note.id}, this)" class="px-2 py-1 rounded-lg bg-amber-50 text-amber-700 font-bold hover:bg-amber-100 transition">＋ 加入 SRS</button>
            </div>
        </div>
    `).join('');
}

function filterNotes() {
    const query = document.getElementById('note-search').value.toLowerCase().trim();
    const cards = document.querySelectorAll('#notes-list > div');
    
    let visibleCount = 0;
    cards.forEach((card, index) => {
        const note = myNotes[index];
        const match = note.thai.toLowerCase().includes(query) || 
                      note.trad.toLowerCase().includes(query) || 
                      (note.context && note.context.toLowerCase().includes(query));
        
        card.classList.toggle('hidden', !match);
        if (match) visibleCount++;
    });

    const noNotes = document.getElementById('no-notes');
    if (visibleCount === 0 && query !== '') {
        noNotes.classList.remove('hidden');
        noNotes.querySelector('p').innerText = "No matching words found in your notebook.";
    } else if (myNotes.length > 0) {
        noNotes.classList.add('hidden');
    }
}

function deleteNote(id) {
    if (confirm("Are you sure you want to remove this word from your notebook?")) {
        myNotes = myNotes.filter(n => n.id !== id);
        localStorage.setItem('thai_notes', JSON.stringify(myNotes));
        renderNotes();
    }
}

function exportNotes() {
    if (myNotes.length === 0) {
        alert("Your notebook is empty. Nothing to export!");
        return;
    }
    const dataStr = JSON.stringify(myNotes, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `thai_notebook_export_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

function importNotes(input) {
    const file = input.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const imported = JSON.parse(e.target.result);
            if (!Array.isArray(imported)) throw new Error("Invalid file format");
            
            if (confirm(`Import ${imported.length} words? This will merge them with your existing notebook.`)) {
                // Merge and remove duplicates by ID or Thai word
                const existingThai = new Set(myNotes.map(n => n.thai));
                const newWords = imported.filter(n => !existingThai.has(n.thai));
                
                myNotes = [...newWords, ...myNotes];
                localStorage.setItem('thai_notes', JSON.stringify(myNotes));
                renderNotes();
                alert(`Successfully imported ${newWords.length} new words!`);
            }
        } catch (err) {
            alert("Error importing file: " + err.message);
        }
    };
    reader.readAsText(file);
    // Reset input so same file can be imported again if needed
    input.value = '';
}

// --- 7. CHAT & LLM LOGIC ---

const chatHistory = [];

function toggleChat() {
    const window = document.getElementById('chat-window');
    if (window) {
        window.classList.toggle('chat-hidden');
    }
}

function checkApiKey() {
    const apiSetup = document.getElementById('api-setup');
    const chatMessages = document.getElementById('chat-messages');
    const chatInputArea = document.getElementById('chat-input-area');

    if (!apiSetup || !chatMessages || !chatInputArea) return;

    if (typeof readDeepSeekKey === 'function') readDeepSeekKey();

    if (localStorage.getItem('deepseek_api_key')) {
        apiSetup.classList.add('hidden');
        chatMessages.classList.remove('hidden');
        chatInputArea.classList.remove('hidden');
    } else {
        apiSetup.classList.remove('hidden');
        chatMessages.classList.add('hidden');
        chatInputArea.classList.add('hidden');
    }
}

function saveApiKey() {
    const dInput = document.getElementById('deepseek-key-input-main');
    const key = dInput?.value.trim();
    if (!key) return;
    localStorage.setItem('deepseek_api_key', key);
    localStorage.removeItem('gemini_api_key');
    localStorage.removeItem('gemini_region_blocked');
    checkApiKey();
}

async function sendMessage() {
    const input = document.getElementById('user-input');
    if (!input) return;
    const message = input.value.trim();
    if (!message) return;

    appendMessage('user', message);
    input.value = '';

    const loadingId = 'loading-' + Date.now();
    appendMessage('assistant', 'Thinking...', loadingId);

    chatHistory.push({ role: "user", parts: [{ text: message }] });

    const SYSTEM = "You are a helpful Thai language tutor. The user is a beginner studying for a professional Thai exam (CU-TFL). Explain grammar, words, and tones clearly in Cantonese (using Traditional Chinese characters). Use Thai script where helpful.";
    const deepseekKey = localStorage.getItem('deepseek_api_key');

    try {
        if (!deepseekKey) throw new Error('NO_API_KEY');
        const messages = [{ role: "system", content: SYSTEM }]
            .concat(chatHistory.map(m => ({
                role: m.role === 'model' ? 'assistant' : 'user',
                content: (m.parts || []).map(p => p.text || '').join('')
            })));
        const response = await fetch('https://api.deepseek.com/chat/completions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${deepseekKey}` },
            body: JSON.stringify({ model: 'deepseek-flash', messages })
        });
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.error?.message || `DeepSeek ${response.status}`);
        }
        const data = await response.json();
        const assistantMessage = data.choices?.[0]?.message?.content;

        if (!assistantMessage) {
            throw new Error("No response from AI. The model may have filtered the content.");
        }

        chatHistory.push({ role: "model", parts: [{ text: assistantMessage }] });

        const loadingEl = document.getElementById(loadingId);
        if (loadingEl) loadingEl.remove();
        appendMessage('assistant', assistantMessage);

    } catch (error) {
        console.error('AI Error:', error);
        chatHistory.pop();
        const loadingEl = document.getElementById(loadingId);
        if (loadingEl) {
            const msg = error.message === 'NO_API_KEY'
                ? '請先貼上 DeepSeek API key。'
                : error.message;
            loadingEl.innerText = "Error: " + msg;
            loadingEl.classList.add('bg-red-100', 'text-red-800');
        }
    }
}

function parseMarkdown(text) {
    if (!text) return "";
    // Escape HTML first to prevent XSS (except for our own generated tags later)
    let html = text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

    // 1. Triple backtick code blocks
    html = html.replace(/```([\s\S]*?)```/g, '<pre class="bg-slate-800 text-slate-100 p-3 rounded-xl my-2 overflow-x-auto text-xs font-mono"><code>$1</code></pre>');

    // 2. Inline code backticks
    html = html.replace(/`([^`\n]+)`/g, '<code class="bg-slate-100 px-1 py-0.5 rounded text-xs font-mono text-rose-600">$1</code>');

    // 3. Bold-italic (***text***)
    html = html.replace(/\*\*\*([^*]+)\*\*\*/g, '<strong><em>$1</em></strong>');

    // 4. Bold (**text**)
    html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

    // 5. Italic (*text*)
    html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>');

    // 6. Headings (###, ##, #)
    html = html.replace(/^### (.*$)/gim, '<h4 class="text-sm font-bold mt-3 mb-1 text-slate-800">$1</h4>');
    html = html.replace(/^## (.*$)/gim, '<h3 class="text-base font-bold mt-4 mb-2 text-slate-800">$1</h3>');
    html = html.replace(/^# (.*$)/gim, '<h2 class="text-lg font-bold mt-4 mb-2 text-slate-800">$1</h2>');

    // 7. Bullet Lists (split by newline and wrap)
    const lines = html.split('\n');
    let inList = false;
    const processedLines = lines.map(line => {
        const trimmed = line.trim();
        if (trimmed.startsWith('* ') || trimmed.startsWith('- ')) {
            const content = trimmed.substring(2);
            if (!inList) {
                inList = true;
                return '<ul class="list-disc pl-5 my-1.5 space-y-1">' + `<li>${content}</li>`;
            }
            return `<li>${content}</li>`;
        } else {
            if (inList) {
                inList = false;
                return '</ul>' + line;
            }
            return line;
        }
    });
    if (inList) {
        processedLines.push('</ul>');
    }
    html = processedLines.join('\n');

    // 8. Convert newlines to breaks
    html = html.replace(/\n/g, '<br>');

    return html;
}

function appendMessage(role, text, id = null) {
    const container = document.getElementById('chat-messages');
    if (!container) return;
    const msgDiv = document.createElement('div');
    
    if (id) msgDiv.id = id;
    
    if (role === 'user') {
        msgDiv.className = 'bg-white border p-3 rounded-lg rounded-tr-none ml-8 text-sm shadow-sm';
        msgDiv.innerText = text;
    } else {
        msgDiv.className = 'bg-blue-100 p-3 rounded-lg rounded-tl-none mr-8 text-sm text-blue-800 shadow-sm markdown-content';
        msgDiv.innerHTML = parseMarkdown(text);
        if (!id && typeof attachAiChatVocabBar === 'function') {
            attachAiChatVocabBar(msgDiv, text, '💬 AI 對話新字');
        }
    }
    
    container.appendChild(msgDiv);
    
    // Auto-scroll
    container.scrollTop = container.scrollHeight;
}

// --- Quick Tools Logic ---

function playQuickAudio() {
    const input = document.getElementById('quick-input');
    if (!input) return;
    const text = input.value.trim();
    if (text) {
        playAudio(text);
    } else {
        alert("Please enter some Thai text first!");
    }
}

function openGoogleTranslate() {
    const input = document.getElementById('quick-input');
    if (!input) return;
    const text = input.value.trim();
    if (text) {
        // Direct link to Google Translate with Thai as source and English as target
        const url = `https://translate.google.com/?sl=th&tl=en&text=${encodeURIComponent(text)}&op=translate`;
        window.open(url, '_blank');
    } else {
        // Just open Google Translate if input is empty
        window.open('https://translate.google.com/?sl=th&tl=en&op=translate', '_blank');
    }
}

// --- 9. INTERACTIVE TONE CALCULATOR LOGIC ---

function initToneCalculator() {
    const select = document.getElementById('calc-consonant');
    if (!select || typeof thaiData === 'undefined' || !thaiData.consonants) return;
    
    select.innerHTML = thaiData.consonants.map(c => {
        const clsLabel = c.class === 'mid' ? '中' : c.class === 'high' ? '高' : '低';
        return `<option value="${c.char}">${c.char} - ${c.thaiName} (${c.name}) [${clsLabel}輔音]</option>`;
    }).join('');
    
    runToneCalculator();
}

function runToneCalculator() {
    const consonantChar = document.getElementById('calc-consonant').value;
    const mark = document.getElementById('calc-mark').value;
    const vowel = document.getElementById('calc-vowel').value;
    const coda = document.getElementById('calc-coda').value;

    const explanationEl = document.getElementById('calc-explanation');
    const resultEl = document.getElementById('calc-result');
    const pitchDescEl = document.getElementById('calc-pitch-description');

    if (!explanationEl || !resultEl || !pitchDescEl) return;

    // Find the consonant class
    const midConsonants = ["ก", "จ", "ด", "ต", "บ", "ป", "อ", "ฎ", "ฏ"];
    const highConsonants = ["ข", "ฃ", "ฉ", "ถ", "ฐ", "ผ", "ฝ", "ส", "ศ", "ษ", "ห"];
    let cls = "low";
    let clsName = "低輔音 (Low Class)";
    if (midConsonants.includes(consonantChar)) {
        cls = "mid";
        clsName = "中輔音 (Mid Class)";
    } else if (highConsonants.includes(consonantChar)) {
        cls = "high";
        clsName = "高輔音 (High Class)";
    }

    let steps = [];
    steps.push(`<div>輔音：<strong class="text-rose-600 font-mono text-base">${consonantChar}</strong> &rarr; 分類為 <strong class="text-rose-600">${clsName}</strong></div>`);

    let finalTone = "";
    let pitchDesc = "";

    // If there is a tone mark
    if (mark !== "none") {
        const markNames = {
            'ek': 'Mai Ek ่ (一等聲調)',
            'tho': 'Mai Tho ้ (二等聲調)',
            'tri': 'Mai Tri ๊ (三等聲調)',
            'jattawa': 'Mai Jattawa ๋ (四等聲調)'
        };
        steps.push(`<div>聲調符號：已偵測到 <strong class="text-blue-600">${markNames[mark]}</strong>。當有聲調符號時，優先套用符號規則，忽略元音長短與尾音！</div>`);

        if (cls === "mid") {
            if (mark === "ek") {
                finalTone = "Low Tone (低音 \\)";
                pitchDesc = "低平調 (比平時音調更低，聲調往下降)";
                steps.push(`<div>中輔音 + ่ (Mai Ek) &rarr; <strong class="text-emerald-600">低音 (Low Tone)</strong></div>`);
            } else if (mark === "tho") {
                finalTone = "Falling Tone (落音 ^)";
                pitchDesc = "降調/落音 (先升後降，像嘆氣一樣)";
                steps.push(`<div>中輔音 + ้ (Mai Tho) &rarr; <strong class="text-emerald-600">落音 (Falling Tone)</strong></div>`);
            } else if (mark === "tri") {
                finalTone = "High Tone (高音 /)";
                pitchDesc = "高平調 (高音，聲調往上升)";
                steps.push(`<div>中輔音 + ๊ (Mai Tri) &rarr; <strong class="text-emerald-600">高音 (High Tone)</strong></div>`);
            } else if (mark === "jattawa") {
                finalTone = "Rising Tone (升音 /)";
                pitchDesc = "升調 (先降後升，像廣東話問問題時的音調)";
                steps.push(`<div>中輔音 + ๋ (Mai Jattawa) &rarr; <strong class="text-emerald-600">升音 (Rising Tone)</strong></div>`);
            }
        } else if (cls === "high") {
            if (mark === "ek") {
                finalTone = "Low Tone (低音 \\)";
                pitchDesc = "低平調 (低音，聲調往下降)";
                steps.push(`<div>高輔音 + ่ (Mai Ek) &rarr; <strong class="text-emerald-600">低音 (Low Tone)</strong></div>`);
            } else if (mark === "tho") {
                finalTone = "Falling Tone (落音 ^)";
                pitchDesc = "降調/落音 (先升後降)";
                steps.push(`<div>高輔音 + ้ (Mai Tho) &rarr; <strong class="text-emerald-600">落音 (Falling Tone)</strong></div>`);
            } else {
                finalTone = "無效聲調";
                pitchDesc = "拼寫錯誤 (Invalid combinations)";
                steps.push(`<div class="text-red-500 font-bold">高輔音不與 Mai Tri ๊ 或 Mai Jattawa ๋ 結合！請檢查拼寫。</div>`);
            }
        } else { // low class
            if (mark === "ek") {
                finalTone = "Falling Tone (落音 ^)";
                pitchDesc = "降調/落音 (發音往上移一聲！即寫 1 發 2 等聲調的落音)";
                steps.push(`<div>低輔音聲調轉移：低輔音 + ่ (Mai Ek) &rarr; <strong class="text-amber-600">落音 (Falling Tone)</strong> (發音調高一聲)</div>`);
            } else if (mark === "tho") {
                finalTone = "High Tone (高音 /)";
                pitchDesc = "高平調 (發音往上移一聲！即寫 2 發 3 等聲調的高音)";
                steps.push(`<div>低輔音聲調轉移：低輔音 + ้ (Mai Tho) &rarr; <strong class="text-amber-600">高音 (High Tone)</strong> (發音調高一聲)</div>`);
            } else {
                finalTone = "無效聲調";
                pitchDesc = "拼寫錯誤 (Invalid combinations)";
                steps.push(`<div class="text-red-500 font-bold">低輔音不與 Mai Tri ๊ 或 Mai Jattawa ๋ 結合！請檢查拼寫。</div>`);
            }
        }
    } else {
        // No tone mark
        steps.push(`<div>聲調符號：<strong class="text-slate-500">無</strong>。需要分析音節是<strong>活音節 (Live)</strong>還是<strong>死音節 (Dead)</strong>！</div>`);
        
        let isLive = true;
        let vowelText = vowel === "long" ? "長元音 (Long Vowel)" : "短元音 (Short Vowel)";
        
        if (coda === "none") {
            if (vowel === "short") {
                isLive = false;
                steps.push(`<div>音節判定：無尾音 + ${vowelText} &rarr; <strong class="text-red-600">死音節 (Dead Syllable)</strong> (聲音短促被截斷)</div>`);
            } else {
                isLive = true;
                steps.push(`<div>音節判定：無尾音 + ${vowelText} &rarr; <strong class="text-green-600">活音節 (Live Syllable)</strong> (聲音可持續延長)</div>`);
            }
        } else if (coda === "live") {
            isLive = true;
            steps.push(`<div>音節判定：含有活尾音 (n, m, ng, y, w) &rarr; <strong class="text-green-600">活音節 (Live Syllable)</strong> (不管元音長短)</div>`);
        } else if (coda === "dead") {
            isLive = false;
            steps.push(`<div>音節判定：含有死尾音 (p, t, k) &rarr; <strong class="text-red-600">死音節 (Dead Syllable)</strong> (不管元音長短)</div>`);
        }

        if (cls === "mid") {
            if (isLive) {
                finalTone = "Mid Tone (中音 —)";
                pitchDesc = "中平調 (平穩的自然語調)";
                steps.push(`<div>聲調判定：中輔音 + 活音節 &rarr; <strong class="text-emerald-600">中音 (Mid Tone)</strong></div>`);
            } else {
                finalTone = "Low Tone (低音 \\)";
                pitchDesc = "低平調 (低沉調)";
                steps.push(`<div>聲調判定：中輔音 + 死音節 &rarr; <strong class="text-emerald-600">低音 (Low Tone)</strong></div>`);
            }
        } else if (cls === "high") {
            if (isLive) {
                finalTone = "Rising Tone (升音 /)";
                pitchDesc = "升調 (先降後升，高輔音的自然原始聲調)";
                steps.push(`<div>聲調判定：高輔音 + 活音節 &rarr; <strong class="text-emerald-600">升音 (Rising Tone)</strong></div>`);
            } else {
                finalTone = "Low Tone (低音 \\)";
                pitchDesc = "低平調 (低沉調)";
                steps.push(`<div>聲調判定：高輔音 + 死音節 &rarr; <strong class="text-emerald-600">低音 (Low Tone)</strong></div>`);
            }
        } else { // low class
            if (isLive) {
                finalTone = "Mid Tone (中音 —)";
                pitchDesc = "中平調 (平穩的自然語調，低輔音的自然原始聲調)";
                steps.push(`<div>聲調判定：低輔音 + 活音節 &rarr; <strong class="text-emerald-600">中音 (Mid Tone)</strong></div>`);
            } else {
                if (vowel === "short") {
                    finalTone = "High Tone (高音 /)";
                    pitchDesc = "高平調 (聲音急促且高昂)";
                    steps.push(`<div>聲調判定：低輔音 + 死音節 + 短元音 &rarr; <strong class="text-emerald-600">高音 (High Tone)</strong></div>`);
                } else {
                    finalTone = "Falling Tone (落音 ^)";
                    pitchDesc = "落音 (聲音長且向下滑落)";
                    steps.push(`<div>聲調判定：低輔音 + 死音節 + 長元音 &rarr; <strong class="text-emerald-600">落音 (Falling Tone)</strong></div>`);
                }
            }
        }
    }

    explanationEl.innerHTML = steps.map(s => `<div class="p-1 border-b border-rose-50/50">${s}</div>`).join('');
    resultEl.innerText = finalTone;
    pitchDescEl.innerText = pitchDesc;
}

// --- 10. AI SPEAKING PRACTICE ---

const speakingPrompts = {
    conversation: [
        {
            question: "ช่วยแนะนำตัวเองและเล่าว่าทำไมคุณจึงเรียนภาษาไทย",
            hint: "自我介紹，並說明你學泰文的原因。建議回答 45–60 秒。",
            thai: "ผมชื่อเฮนรีครับ ผมเรียนภาษาไทยเพราะว่า...",
            trad: "我叫 Henry。我學泰文是因為……"
        },
        {
            question: "ปกติวันหยุดคุณชอบทำอะไร และทำกับใคร",
            hint: "講述假日活動、同行人物及原因。",
            thai: "ปกติวันหยุดผมชอบ... เพราะว่า...",
            trad: "平日放假我喜歡……因為……"
        },
        {
            question: "เล่าเกี่ยวกับงานหรือการเรียนของคุณในปัจจุบัน",
            hint: "介紹目前的工作或學習情況，加入日常例子。",
            thai: "ตอนนี้ผมทำงานเกี่ยวกับ... หน้าที่หลักของผมคือ...",
            trad: "目前我的工作與……有關，主要職責是……"
        }
    ],
    presentation: [
        {
            question: "รัฐบาลควรสนับสนุนให้ประชาชนใช้ระบบขนส่งสาธารณะมากขึ้นหรือไม่",
            hint: "個人報告：清楚表明立場，兩個理由＋一個例子＋結論。考官會就內容追問。建議 2–3 分鐘。",
            thai: "ผมเห็นด้วยว่ารัฐบาลควร... เหตุผลประการแรกคือ...",
            trad: "我同意政府應該……第一個理由是……"
        },
        {
            question: "สื่อสังคมออนไลน์มีผลดีหรือผลเสียต่อคนรุ่นใหม่มากกว่ากัน",
            hint: "個人報告：比較正反影響，提出例子並總結個人看法。",
            thai: "สื่อสังคมออนไลน์มีทั้งข้อดีและข้อเสีย แต่ผมคิดว่า...",
            trad: "社交媒體有利亦有弊，但我認為……"
        },
        {
            question: "การรักษาสมดุลระหว่างงานกับชีวิตสำคัญอย่างไร",
            hint: "個人報告：說明重要性、現實困難及可行方法。",
            thai: "การรักษาสมดุลระหว่างงานกับชีวิตสำคัญ เพราะว่า...",
            trad: "工作與生活的平衡很重要，因為……"
        },
        {
            question: "คนรุ่นใหม่ควรเรียนภาษาที่สามนอกเหนือจากภาษาแม่และภาษาอังกฤษหรือไม่",
            hint: "個人報告：表明立場，連繫到工作或生活經驗，提出兩至三個理由。",
            thai: "ในความคิดของผม การเรียนภาษาที่สาม... ยกตัวอย่างเช่น...",
            trad: "我認為學習第三語言……例如……"
        }
    ],
    interview: [
        {
            question: "สัมภาษณ์ผู้สอบเกี่ยวกับ \"วัฒนธรรมการทำงานในประเทศไทย\" แล้วสรุปสิ่งที่ได้เรียนรู้",
            hint: "訪問考官：你要主導對話，預備至少 3 條問題（例：加班文化、上下級關係、請假習慣），最後用 1 分鐘總結重點。全程 3–4 分鐘。",
            thai: "คำถามแรกของผมคือ คนไทยมองเรื่องการทำงานล่วงเวลาอย่างไรครับ...",
            trad: "我的第一條問題是：泰國人怎樣看加班文化……"
        },
        {
            question: "สัมภาษณ์ผู้สอบเกี่ยวกับ \"เทศกาลและวันสำคัญของไทย\" แล้วสรุปประเด็นที่น่าสนใจที่สุด",
            hint: "訪問考官：至少 3 條問題（例：最喜歡的節日、傳統習俗、年輕人態度轉變），最後總結最有意思的一點。",
            thai: "ผมอยากทราบว่าเทศกาลที่คุณชอบที่สุดคือเทศกาลอะไร เพราะอะไรครับ...",
            trad: "我想知道你最喜歡的節日是哪一個，為甚麼……"
        },
        {
            question: "สัมภาษณ์ผู้สอบเกี่ยวกับ \"การเรียนภาษาต่างประเทศ\" แล้วสรุปคำแนะนำที่ได้รับ",
            hint: "訪問考官：至少 3 條問題（例：學過哪些語言、最大困難、給初學者的建議），最後總結對方建議。",
            thai: "ในการเรียนภาษาต่างประเทศ คุณคิดว่าอุปสรรคที่ใหญ่ที่สุดคืออะไรครับ...",
            trad: "在學習外語方面，你認為最大的障礙是甚麼……"
        }
    ]
};

let speakingPromptIndex = -1;
let speakingRecorder = null;
let speakingStream = null;
let speakingChunks = [];
let speakingTimer = null;
let speakingStartedAt = 0;
let speakingPlaybackUrl = null;
let speakingRecognition = null;
let speakingTranscript = '';

function newSpeakingPrompt() {
    const scenario = document.getElementById('speaking-scenario')?.value || 'conversation';
    const prompts = speakingPrompts[scenario] || speakingPrompts.conversation;
    let nextIndex = Math.floor(Math.random() * prompts.length);
    if (prompts.length > 1 && nextIndex === speakingPromptIndex) {
        nextIndex = (nextIndex + 1) % prompts.length;
    }
    speakingPromptIndex = nextIndex;

    const target = document.getElementById('speaking-target');
    const translation = document.getElementById('speaking-translation');
    const question = document.getElementById('speaking-question');
    const hint = document.getElementById('speaking-question-hint');
    if (target) target.value = prompts[nextIndex].thai;
    if (translation) translation.innerText = prompts[nextIndex].trad;
    if (question) question.innerText = prompts[nextIndex].question;
    if (hint) hint.innerText = prompts[nextIndex].hint;
}

function updateSpeakingTranslation() {
    const translation = document.getElementById('speaking-translation');
    if (translation) translation.innerText = "自訂句子：AI 會按你輸入的泰文分析。";
}

function playSpeakingTarget() {
    const text = document.getElementById('speaking-target')?.value.trim();
    if (text) playAudio(text);
}

function setSpeakingRecorderState(isRecording, status) {
    const recordBtn = document.getElementById('speaking-record-btn');
    const stopBtn = document.getElementById('speaking-stop-btn');
    const statusEl = document.getElementById('speaking-recorder-status');
    if (recordBtn) recordBtn.disabled = isRecording;
    if (stopBtn) stopBtn.disabled = !isRecording;
    if (statusEl && status) statusEl.innerText = status;
}

async function startSpeakingRecording() {
    const target = document.getElementById('speaking-target')?.value.trim();
    if (!target) {
        alert("請先輸入要練習的泰文句子。");
        return;
    }
    if (!localStorage.getItem('deepseek_api_key')) {
        alert("請先在右下角 Thai AI Assistant 輸入 DeepSeek API Key。");
        toggleChat();
        return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
        alert("你的瀏覽器不支援錄音，請使用最新版 Chrome、Edge 或 Safari。");
        return;
    }

    try {
        speakingStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const preferredType = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4']
            .find(type => MediaRecorder.isTypeSupported(type));
        speakingRecorder = preferredType
            ? new MediaRecorder(speakingStream, { mimeType: preferredType })
            : new MediaRecorder(speakingStream);
        speakingChunks = [];

        speakingRecorder.addEventListener('dataavailable', event => {
            if (event.data.size > 0) speakingChunks.push(event.data);
        });
        speakingRecorder.addEventListener('stop', handleSpeakingRecording);
        speakingRecorder.start();
        startSpeakingRecognition();
        speakingStartedAt = Date.now();
        setSpeakingRecorderState(true, "🔴 錄音中 0:00｜請用泰文完整回答");

        const stage = document.getElementById('speaking-scenario')?.value || 'conversation';
        const maxSeconds = stage === 'interview' ? 240 : stage === 'presentation' ? 180 : 120;
        speakingTimer = setInterval(() => {
            const elapsed = Math.floor((Date.now() - speakingStartedAt) / 1000);
            const statusEl = document.getElementById('speaking-recorder-status');
            const minutes = Math.floor(elapsed / 60);
            const seconds = elapsed % 60;
            if (statusEl) statusEl.innerText = `🔴 錄音中 ${minutes}:${String(seconds).padStart(2, '0')}｜請用泰文完整回答`;
            if (elapsed >= maxSeconds) stopSpeakingRecording();
        }, 1000);
    } catch (error) {
        console.error('Microphone Error:', error);
        speakingRecognition = null;
        speakingStream?.getTracks().forEach(track => track.stop());
        speakingStream = null;
        setSpeakingRecorderState(false, "無法使用咪高峰，請檢查瀏覽器權限後再試。");
    }
}

function stopSpeakingRecording() {
    if (!speakingRecorder || speakingRecorder.state !== 'recording') return;
    clearInterval(speakingTimer);
    speakingRecorder.stop();
    setSpeakingRecorderState(false, "正在準備錄音...");
}

async function handleSpeakingRecording() {
    const mimeType = speakingRecorder?.mimeType || speakingChunks[0]?.type || 'audio/webm';
    const audioBlob = new Blob(speakingChunks, { type: mimeType });
    speakingStream?.getTracks().forEach(track => track.stop());
    speakingStream = null;

    const playback = document.getElementById('speaking-playback');
    if (speakingPlaybackUrl) URL.revokeObjectURL(speakingPlaybackUrl);
    speakingPlaybackUrl = URL.createObjectURL(audioBlob);
    if (playback) {
        playback.src = speakingPlaybackUrl;
        playback.classList.remove('hidden');
    }

    if (!audioBlob.size) {
        setSpeakingRecorderState(false, "錄音沒有內容，請再試一次。");
        return;
    }
    const transcript = await finishSpeakingRecognition();
    if (!transcript) {
        showSpeakingTranscriptPrompt("瀏覽器聽唔清泰文。錄音可以喺上面回聽，請打低你講過嘅內容，再交俾 DeepSeek 分析。");
        setSpeakingRecorderState(false, "未辨識到泰文，請打低講稿再分析。");
        return;
    }
    await analyzeSpeakingTranscript(transcript);
}

function startSpeakingRecognition() {
    speakingTranscript = '';
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;
    const rec = new SR();
    rec.lang = 'th-TH';
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (event) => {
        let text = '';
        for (let i = 0; i < event.results.length; i++) text += event.results[i][0].transcript;
        speakingTranscript = text.trim();
    };
    rec.onend = () => {
        if (speakingRecognition === rec && speakingRecorder && speakingRecorder.state === 'recording') {
            try { rec.start(); } catch (e) { /* browser ended the session */ }
        }
    };
    try {
        rec.start();
        speakingRecognition = rec;
    } catch (e) {
        speakingRecognition = null;
    }
}

function finishSpeakingRecognition() {
    return new Promise((resolve) => {
        const rec = speakingRecognition;
        speakingRecognition = null;
        if (!rec) {
            resolve(speakingTranscript.trim());
            return;
        }
        let settled = false;
        const done = () => {
            if (settled) return;
            settled = true;
            resolve(speakingTranscript.trim());
        };
        rec.onend = done;
        try { rec.stop(); } catch (e) { done(); }
        setTimeout(done, 800);
    });
}

function showSpeakingTranscriptPrompt(message) {
    const feedbackCard = document.getElementById('speaking-feedback-card');
    const feedbackEl = document.getElementById('speaking-feedback');
    const scoreEl = document.getElementById('speaking-score');
    feedbackCard?.classList.remove('hidden');
    if (scoreEl) scoreEl.innerText = "--/100";
    if (feedbackEl) {
        feedbackEl.innerHTML = `
            <p class="text-slate-600 mb-2">${escapeSpeakingHtml(message)}</p>
            <textarea id="speaking-transcript-input" rows="4" class="w-full p-3 border rounded-xl text-sm thai-font" placeholder="打低你剛才講嘅泰文…"></textarea>
            <button onclick="submitSpeakingTranscript()" class="mt-2 px-4 py-2 bg-teal-600 text-white rounded-xl text-xs font-bold">用呢段文字分析</button>`;
    }
}

function submitSpeakingTranscript() {
    const text = document.getElementById('speaking-transcript-input')?.value.trim() || '';
    if (text.length < 2) {
        alert('請先打低你講過嘅內容。');
        return;
    }
    analyzeSpeakingTranscript(text);
}

async function analyzeSpeakingTranscript(transcript) {
    const target = document.getElementById('speaking-target')?.value.trim() || "";
    const examQuestion = document.getElementById('speaking-question')?.innerText.trim() || "";
    const scenarioSelect = document.getElementById('speaking-scenario');
    const scenario = scenarioSelect?.options[scenarioSelect.selectedIndex]?.text || "泰文口語";
    const feedbackCard = document.getElementById('speaking-feedback-card');
    const feedbackEl = document.getElementById('speaking-feedback');
    const scoreEl = document.getElementById('speaking-score');

    feedbackCard?.classList.remove('hidden');
    if (feedbackEl) feedbackEl.innerHTML = '<div class="animate-pulse text-teal-600">DeepSeek 正在根據講稿分析...</div>';
    if (scoreEl) scoreEl.innerText = "--/100";
    setSpeakingRecorderState(false, "AI 正在分析你的講稿...");

    try {
        if (typeof callAiText !== 'function') throw new Error('AI 功能未載入');
        const stageKey = scenarioSelect?.value || 'conversation';
        const stageFocus = {
            conversation: '此階段重點：自然對答、禮貌用語（ครับ/ค่ะ）、能否延展答案而非單句回應。',
            presentation: '此階段重點：立場是否清晰、理由與例子的組織、連接詞使用（เพราะว่า, อย่างไรก็ตาม, สรุปแล้ว）、內容深度。',
            interview: '此階段重點：學生有沒有真正主導訪問（至少提出 3 條不同角度的問題）、跟進追問能力，以及最後總結是否準確完整。請特別評估提問的多樣性和總結部分。'
        };
        const prompt = `你是一位專業泰語口試教練及 CU-TFL 口試訓練員，學生母語是廣東話。
練習情境：${scenario}
${stageFocus[stageKey] || ''}
口試題目：${examQuestion}
學生可參考的起句：${target}

以下是瀏覽器語音辨識或學生自己打低的講稿，不是原始錄音，可能有錯字：
${transcript}

請只根據這段講稿評估內容、切題、文法同組織。發音部分只可以指出講稿入面常見嘅粵語人士問題，唔好假裝你聽過聲調或錄音。不要聲稱這是官方 CU-TFL 分數。
請嚴格使用以下格式：
總分：0至100之間的整數/100
辨識結果：引用講稿，並指出明顯唔自然或可能辨識錯嘅地方
內容與切題：評論答案是否完整、有理由和例子
流暢與組織：評論連接詞及表達次序
用詞與文法：指出文法、用詞或禮貌用語問題
三個優先改善：用簡潔條列列出
自然示範：提供一個更自然、更完整的泰文示範答案
再試提示：一句最重要的改善提示`;

        const feedback = (await callAiText(prompt, 0.2)).trim();
        if (!feedback) throw new Error("AI 沒有傳回分析結果，請再試一次。");

        const scoreMatch = feedback.match(/總分[：:]\s*(\d{1,3})\s*\/\s*100/i);
        const score = scoreMatch ? Math.min(100, Number(scoreMatch[1])) : null;
        if (feedbackEl) feedbackEl.innerHTML = parseMarkdown(feedback);
        if (scoreEl) scoreEl.innerText = score === null ? "完成" : `${score}/100`;
        setSpeakingRecorderState(false, "分析完成！你可以聽回錄音，改善後再錄一次。");
        saveSpeakingAttempt({ target, scenario, score, feedback });
        if (typeof getCutflProgress === 'function' && typeof saveCutflProgress === 'function') {
            const progress = getCutflProgress();
            progress.speaking.attempted += 1;
            saveCutflProgress(progress);
        }
        if (typeof trackDailyActivity === 'function') trackDailyActivity('speaking');
    } catch (error) {
        console.error('Speaking Analysis Error:', error);
        const msg = typeof aiErrorMessage === 'function' ? aiErrorMessage(error) : error.message;
        if (feedbackEl) feedbackEl.innerHTML = `<span class="text-rose-600">分析失敗：${escapeSpeakingHtml(msg)}</span>`;
        setSpeakingRecorderState(false, "分析失敗，請檢查 API Key 或網絡後再試。");
    }
}

function escapeSpeakingHtml(value) {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function getSpeakingHistory() {
    try {
        const history = JSON.parse(localStorage.getItem('thai_speaking_history') || '[]');
        return Array.isArray(history) ? history : [];
    } catch {
        return [];
    }
}

function saveSpeakingAttempt(attempt) {
    const history = getSpeakingHistory();
    history.unshift({ ...attempt, date: new Date().toISOString() });
    localStorage.setItem('thai_speaking_history', JSON.stringify(history.slice(0, 20)));
    renderSpeakingHistory();
}

function renderSpeakingHistory() {
    const container = document.getElementById('speaking-history');
    const empty = document.getElementById('speaking-history-empty');
    if (!container || !empty) return;
    const history = getSpeakingHistory();
    empty.classList.toggle('hidden', history.length > 0);
    container.innerHTML = history.map(item => {
        const date = new Date(item.date).toLocaleDateString('zh-HK', { month: 'short', day: 'numeric' });
        const score = item.score === null ? "完成" : `${item.score}/100`;
        return `<div class="p-4 bg-slate-50 border border-slate-100 rounded-2xl">
            <div class="flex justify-between items-start gap-3">
                <div class="thai-font font-bold text-slate-800 line-clamp-2">${escapeSpeakingHtml(item.target)}</div>
                <span class="shrink-0 text-xs font-extrabold text-teal-700 bg-teal-100 px-2 py-1 rounded-full">${score}</span>
            </div>
            <div class="text-[10px] text-slate-400 mt-2">${escapeSpeakingHtml(item.scenario)} · ${date}</div>
        </div>`;
    }).join('');
}

function clearSpeakingHistory() {
    if (!confirm("確定要清除全部口語練習紀錄嗎？")) return;
    localStorage.removeItem('thai_speaking_history');
    renderSpeakingHistory();
}

// --- 11. ACTIVE RECALL PRACTICE QUIZ LOGIC (Vocabulary Match Pro) ---

const QUIZ_AI_EXAMPLES_KEY = 'thai_quiz_ai_examples_v1';
const QUIZ_MODE_ORDER = ['thai2zh', 'zh2thai', 'audio2zh', 'type_recall'];
const QUIZ_MODE_LABELS = {
    thai2zh: '🇹🇭 泰→中',
    zh2thai: '🇭🇰 中→泰',
    audio2zh: '🎧 聽音辨字',
    type_recall: '⌨️ 速打泰文'
};

let currentQuizType = 'vocab';
let quizQuestions = [];
let quizValidPool = [];
let quizDirection = 'thai2zh';
let quizThaiOnly = true;
let quizEndless = false;
let quizUsedThaiKeys = new Set();
let currentQuestionIndex = 0;
let quizScore = 0;
let quizCombo = 0;
let quizBestCombo = 0;
let quizSessionResults = [];
let quizTypeStartMs = 0;
let answeredCurrent = false;

function getVocabQuizDirection() {
    const el = document.getElementById('quiz-vocab-direction');
    if (el && QUIZ_MODE_ORDER.includes(el.value)) return el.value;
    const saved = localStorage.getItem('thai_quiz_vocab_dir');
    return QUIZ_MODE_ORDER.includes(saved) ? saved : 'thai2zh';
}

function saveVocabQuizDirection(dir) {
    if (QUIZ_MODE_ORDER.includes(dir)) {
        localStorage.setItem('thai_quiz_vocab_dir', dir);
    }
}

function getVocabQuizCount() {
    const el = document.getElementById('quiz-vocab-count');
    if (el && ['10', '20', '30', 'endless'].includes(el.value)) return el.value;
    const saved = localStorage.getItem('thai_quiz_vocab_count');
    return ['10', '20', '30', 'endless'].includes(saved) ? saved : '10';
}

function saveVocabQuizCount(val) {
    if (['10', '20', '30', 'endless'].includes(String(val))) {
        localStorage.setItem('thai_quiz_vocab_count', String(val));
    }
}

function getVocabThaiOnlyMode() {
    const el = document.getElementById('quiz-thai-only-mode');
    if (el) return Boolean(el.checked);
    const saved = localStorage.getItem('thai_quiz_thai_only');
    return saved === null ? true : saved === '1';
}

function saveVocabThaiOnlyMode(checked) {
    localStorage.setItem('thai_quiz_thai_only', checked ? '1' : '0');
}

function toggleVocabQuizDirection() {
    const idx = QUIZ_MODE_ORDER.indexOf(getVocabQuizDirection());
    const nextDir = QUIZ_MODE_ORDER[(idx + 1) % QUIZ_MODE_ORDER.length];
    saveVocabQuizDirection(nextDir);
    const dirSelect = document.getElementById('quiz-vocab-direction');
    if (dirSelect) dirSelect.value = nextDir;
    startQuiz();
}

function shuffleQuizArray(list) {
    const arr = [...list];
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

function getQuizAiExamplesCache() {
    try { return JSON.parse(localStorage.getItem(QUIZ_AI_EXAMPLES_KEY) || '{}'); } catch (e) { return {}; }
}

function saveQuizAiExamplesCache(cache) {
    try {
        const keys = Object.keys(cache);
        if (keys.length > 200) {
            keys.slice(0, keys.length - 200).forEach(k => delete cache[k]);
        }
        localStorage.setItem(QUIZ_AI_EXAMPLES_KEY, JSON.stringify(cache));
    } catch (e) {}
}

function buildVocabQuestionObject(item, validAll, direction, thaiOnly) {
    const usedThai = new Set([String(item.thai).trim()]);
    const usedTrad = new Set([String(item.traditional).trim()]);
    const distractors = [];

    const sameCatPool = shuffleQuizArray(validAll.filter(v => v.category === item.category));
    const pickFrom = (pool) => {
        for (const cand of pool) {
            if (distractors.length >= 3) break;
            const th = String(cand.thai).trim();
            const zh = String(cand.traditional).trim();
            if (!th || !zh || usedThai.has(th) || usedTrad.has(zh)) continue;
            usedThai.add(th);
            usedTrad.add(zh);
            distractors.push(cand);
        }
    };
    pickFrom(sameCatPool);
    if (distractors.length < 3) {
        pickFrom(shuffleQuizArray(validAll));
    }

    const choiceItems = shuffleQuizArray([item, ...distractors]).map(v => ({
        thai: v.thai,
        traditional: v.traditional,
        english: v.english || '',
        pronunciation: v.pronunciation || '',
        remark: v.remark || '',
        category: v.category || '生字庫',
        label: direction === 'zh2thai'
            ? v.thai
            : (thaiOnly ? v.traditional : (v.english ? `${v.traditional} · ${v.english}` : v.traditional)),
        isCorrect: v.thai === item.thai
    }));

    const choices = choiceItems.map(c => c.label);
    const correctIndex = choiceItems.findIndex(c => c.isCorrect);
    const correctAnswer = direction === 'type_recall' ? item.thai : choices[correctIndex];
    const pronText = item.pronunciation ? ` (${escapeSpeakingHtml(item.pronunciation)})` : '';
    const enText = item.english ? ` <span class="text-slate-500">· ${escapeSpeakingHtml(item.english)}</span>` : '';
    const remarkHtml = item.remark ? `<div class="mt-1.5 text-amber-700">📝 筆記：${escapeSpeakingHtml(item.remark)}</div>` : '';

    let target = item.thai;
    let questionText = '';
    if (direction === 'zh2thai') {
        target = item.traditional;
        questionText = (!thaiOnly && item.english)
            ? `請選出「<strong class="text-violet-700">${escapeSpeakingHtml(item.traditional)}</strong>」<span class="text-slate-400 text-sm">(${escapeSpeakingHtml(item.english)})</span> 對應的泰文詞彙：`
            : `請選出「<strong class="text-violet-700">${escapeSpeakingHtml(item.traditional)}</strong>」對應的泰文詞彙：`;
    } else if (direction === 'audio2zh') {
        target = '🎧';
        questionText = '請先仔細聽發音（可按 0.75x 慢速重聽），再揀正確意思：';
    } else if (direction === 'type_recall') {
        target = item.traditional;
        questionText = (!thaiOnly && item.english)
            ? `聽讀音並根據意思「<strong class="text-violet-700">${escapeSpeakingHtml(item.traditional)}</strong>」<span class="text-slate-400 text-sm">(${escapeSpeakingHtml(item.english)})</span>，直接打出泰文：`
            : `聽讀音並根據意思「<strong class="text-violet-700">${escapeSpeakingHtml(item.traditional)}</strong>」，直接打出泰文：`;
    } else {
        target = item.thai;
        questionText = (!thaiOnly && pronText)
            ? `這個泰文詞彙<span class="text-slate-500 font-normal">${pronText}</span> 的意思是什麼？`
            : '直接睇泰文詞彙，呢個字嘅意思係咩？';
    }

    return {
        type: 'vocab',
        direction,
        thaiOnly,
        target,
        targetThai: item.thai,
        meaning: item.traditional,
        english: item.english || '',
        pronunciation: item.pronunciation || '',
        remark: item.remark || '',
        category: item.category || '生字庫',
        question: questionText,
        correctAnswer,
        correctIndex,
        choices,
        choiceItems,
        explanation: `<span class="thai-font font-bold text-slate-800">${escapeSpeakingHtml(item.thai)}</span>${pronText} ＝ <strong>${escapeSpeakingHtml(item.traditional)}</strong>${enText}${remarkHtml}`
    };
}

function getFilteredVocabPool() {
    if (typeof vocabularyDataList === 'undefined' || vocabularyDataList.length === 0) return { validAll: [], filtered: [] };
    const selectedCategory = document.getElementById('quiz-vocab-category')?.value || 'All';
    const validAll = vocabularyDataList.filter(v => v && v.thai && v.traditional);
    const filtered = selectedCategory === 'All' ? validAll : validAll.filter(v => v.category === selectedCategory);
    return { validAll, filtered: filtered.length ? filtered : validAll };
}

function pickNextEndlessVocabQuestion() {
    if (!quizValidPool.length) return null;
    let candidates = quizValidPool.filter(w => !quizUsedThaiKeys.has(w.thai));
    if (!candidates.length) {
        quizUsedThaiKeys.clear();
        candidates = quizValidPool;
    }
    const item = candidates[Math.floor(Math.random() * candidates.length)];
    quizUsedThaiKeys.add(item.thai);
    return buildVocabQuestionObject(item, quizValidPool, quizDirection, quizThaiOnly);
}

function startQuiz(customItems = null) {
    currentQuizType = 'vocab';
    quizScore = 0;
    quizCombo = 0;
    quizBestCombo = 0;
    quizSessionResults = [];
    currentQuestionIndex = 0;
    quizQuestions = [];
    quizUsedThaiKeys = new Set();
    answeredCurrent = false;

    quizDirection = getVocabQuizDirection();
    quizThaiOnly = getVocabThaiOnlyMode();
    const countVal = getVocabQuizCount();
    const { validAll, filtered } = getFilteredVocabPool();
    quizValidPool = validAll;

    if (Array.isArray(customItems) && customItems.length) {
        quizEndless = false;
        quizQuestions = shuffleQuizArray(customItems).map(item =>
            buildVocabQuestionObject(item, validAll, quizDirection, quizThaiOnly)
        );
    } else if (countVal === 'endless') {
        quizEndless = true;
        const firstQ = pickNextEndlessVocabQuestion();
        if (firstQ) quizQuestions.push(firstQ);
    } else {
        quizEndless = false;
        const targetCount = parseInt(countVal, 10) || 10;
        const shuffled = shuffleQuizArray(filtered).slice(0, Math.min(targetCount, filtered.length));
        quizQuestions = shuffled.map(item => {
            quizUsedThaiKeys.add(item.thai);
            return buildVocabQuestionObject(item, validAll, quizDirection, quizThaiOnly);
        });
    }

    if (!quizQuestions.length) return;

    document.getElementById('quiz-selection').classList.add('hidden');
    document.getElementById('quiz-results').classList.add('hidden');
    document.getElementById('quiz-container').classList.remove('hidden');

    updateQuizComboBadge();
    showQuestion();
}

function updateQuizComboBadge() {
    const el = document.getElementById('quiz-combo-badge');
    if (!el) return;
    if (quizCombo >= 2) {
        el.classList.remove('hidden');
        el.textContent = `🔥 ${quizCombo} 連擊`;
    } else {
        el.classList.add('hidden');
    }
}

function playQuizTargetAudio(customRate = 1.0) {
    const q = quizQuestions[currentQuestionIndex];
    if (!q) return;
    const text = q.targetThai || q.target;
    if (text && typeof playAudio === 'function') playAudio(text, customRate);
}

function playQuizChoiceAudio(choiceIdx) {
    const q = quizQuestions[currentQuestionIndex];
    const item = q && q.choiceItems ? q.choiceItems[choiceIdx] : null;
    if (item && item.thai && typeof playAudio === 'function') {
        playAudio(item.thai);
    }
}

function addQuizWordToSrs(word, btn) {
    if (!word || !word.thai || typeof srsAddWord !== 'function') return;
    srsAddWord(word.thai, {
        meaning: word.traditional || word.meaning || '',
        english: word.english || '',
        pron: word.pronunciation || '',
        category: word.category || '生字庫'
    });
    if (btn) {
        btn.textContent = '✓ 已存 SRS';
        btn.disabled = true;
        btn.className = 'px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-100 text-emerald-700 border border-emerald-200 shrink-0';
    }
}

function addQuizChoiceToSrs(choiceIdx, btn) {
    const q = quizQuestions[currentQuestionIndex];
    const item = q && q.choiceItems ? q.choiceItems[choiceIdx] : null;
    if (item) addQuizWordToSrs(item, btn);
}

function showQuestion() {
    answeredCurrent = false;
    document.getElementById('quiz-feedback').classList.add('hidden');
    document.getElementById('quiz-next-btn').style.display = 'none';

    const aiBox = document.getElementById('quiz-ai-examples');
    if (aiBox) { aiBox.classList.add('hidden'); aiBox.innerHTML = ''; }
    const aiBtn = document.getElementById('quiz-ai-example-btn');
    if (aiBtn) { aiBtn.disabled = false; aiBtn.textContent = '🤖 例句（正式＋口語）'; }

    const q = quizQuestions[currentQuestionIndex];
    if (!q) return;

    const progressEl = document.getElementById('quiz-progress');
    if (progressEl) {
        progressEl.innerText = quizEndless
            ? `無盡快刷 · 第 ${currentQuestionIndex + 1} 題`
            : `Question ${currentQuestionIndex + 1} of ${quizQuestions.length}`;
    }
    document.getElementById('quiz-score-badge').innerText = `Score: ${quizScore}`;
    document.getElementById('quiz-progress-bar').style.width = quizEndless
        ? '100%'
        : `${((currentQuestionIndex + 1) / quizQuestions.length) * 100}%`;

    const endBtn = document.getElementById('quiz-end-endless-btn');
    if (endBtn) endBtn.classList.toggle('hidden', !quizEndless);

    const nextLabel = document.getElementById('quiz-next-btn-label');
    if (nextLabel) {
        nextLabel.textContent = (!quizEndless && currentQuestionIndex + 1 >= quizQuestions.length)
            ? '查看今局總結'
            : 'Next Question';
    }

    const dirToggleBtn = document.getElementById('quiz-vocab-dir-toggle');
    if (dirToggleBtn) {
        dirToggleBtn.classList.remove('hidden');
        dirToggleBtn.textContent = `${QUIZ_MODE_LABELS[q.direction] || '泰→中'} ⇄ 切換`;
    }

    const targetEl = document.getElementById('quiz-target-character');
    const typeLabel = document.getElementById('quiz-type-label');
    const questionText = document.getElementById('quiz-question-text');
    const audioBtn = document.getElementById('quiz-audio-btn');
    const slowBtn = document.getElementById('quiz-audio-slow-btn');
    const optionsGrid = document.getElementById('quiz-options');
    const typingPanel = document.getElementById('quiz-typing-panel');

    const isZh2Thai = q.direction === 'zh2thai';
    const isAudioMode = q.direction === 'audio2zh';
    const isTypingMode = q.direction === 'type_recall';

    const labelMap = {
        thai2zh: q.thaiOnly ? 'VOCABULARY MATCH · 純泰文認字（隱藏拼音／英文）' : 'VOCABULARY MATCH (泰文 → 中英意思)',
        zh2thai: 'VOCABULARY MATCH (中英意思 → 泰文)',
        audio2zh: 'LISTENING RECALL (聽音辨字 · 答完揭曉泰文)',
        type_recall: 'ACTIVE TYPING RECALL (睇意思＋聽音 → 速打泰文)'
    };
    typeLabel.innerText = labelMap[q.direction] || 'VOCABULARY MATCH';

    if (isAudioMode) {
        targetEl.className = 'text-6xl font-extrabold text-cyan-600 py-1';
        targetEl.innerText = '🎧';
    } else if (isZh2Thai || isTypingMode) {
        targetEl.className = 'text-3xl sm:text-4xl font-extrabold text-slate-800 leading-snug';
        targetEl.innerText = q.target;
    } else {
        targetEl.className = 'text-5xl sm:text-6xl font-extrabold text-slate-800 thai-font';
        targetEl.innerText = q.target;
    }
    targetEl.classList.remove('hidden');
    questionText.innerHTML = q.question;

    // Show audio & slow speed buttons for thai2zh, audio2zh, and type_recall
    const showAudioBeforeAnswer = !isZh2Thai;
    if (audioBtn) audioBtn.classList.toggle('hidden', !showAudioBeforeAnswer);
    if (slowBtn) slowBtn.classList.toggle('hidden', !showAudioBeforeAnswer);
    if (showAudioBeforeAnswer) {
        playAudio(q.targetThai || q.target);
    }

    if (isTypingMode) {
        optionsGrid.classList.add('hidden');
        optionsGrid.innerHTML = '';
        if (typingPanel) typingPanel.classList.remove('hidden');
        const typeInput = document.getElementById('quiz-type-input');
        const diffEl = document.getElementById('quiz-type-diff');
        const submitBtn = document.getElementById('quiz-type-submit-btn');
        const giveupBtn = document.getElementById('quiz-type-giveup-btn');
        const hintBtn = document.getElementById('quiz-type-hint-btn');
        if (typeInput) {
            typeInput.value = '';
            typeInput.disabled = false;
            setTimeout(() => typeInput.focus(), 60);
        }
        if (diffEl) { diffEl.classList.add('hidden'); diffEl.innerHTML = ''; }
        if (submitBtn) submitBtn.disabled = false;
        if (giveupBtn) giveupBtn.disabled = false;
        if (hintBtn) { hintBtn.disabled = false; hintBtn.textContent = '💡 提示首字'; }
        quizTypeStartMs = Date.now();
    } else {
        if (typingPanel) typingPanel.classList.add('hidden');
        optionsGrid.classList.remove('hidden');
        optionsGrid.innerHTML = q.choices.map((choice, idx) => {
            const letter = String.fromCharCode(65 + idx);
            return `<div class="quiz-option-item rounded-2xl border-2 border-slate-100 bg-white overflow-hidden transition duration-200 hover:border-violet-400" data-choice-idx="${idx}">
                <button type="button" onclick="submitAnswer(${idx})" class="quiz-option-btn w-full p-4 hover:bg-violet-50/70 text-left font-bold text-slate-700 transition duration-200 flex items-center justify-between gap-3">
                    <span class="flex items-center gap-3 min-w-0">
                        <span class="quiz-option-letter shrink-0 w-7 h-7 rounded-full bg-slate-100 text-slate-500 text-xs font-extrabold flex items-center justify-center">${letter}</span>
                        <span class="${isZh2Thai ? 'thai-font text-xl font-bold' : 'text-base'} break-words">${escapeSpeakingHtml(choice)}</span>
                    </span>
                    <span class="quiz-option-status shrink-0 text-xs font-extrabold hidden"></span>
                </button>
                <div class="quiz-choice-meta hidden px-4 py-2.5 border-t border-slate-100 bg-slate-50/90 text-xs"></div>
            </div>`;
        }).join('');
    }
}

function showQuizTypingHint() {
    const q = quizQuestions[currentQuestionIndex];
    const input = document.getElementById('quiz-type-input');
    const hintBtn = document.getElementById('quiz-type-hint-btn');
    if (!q || !q.targetThai || !input || answeredCurrent) return;
    const chars = [...q.targetThai.trim()];
    const revealCount = Math.min(chars.length, Math.max(1, Math.ceil(chars.length / 3)));
    const hintStr = chars.slice(0, revealCount).join('');
    input.value = hintStr;
    input.focus();
    if (hintBtn) {
        hintBtn.textContent = `💡 首字提示：${hintStr}`;
        hintBtn.disabled = true;
    }
}

function buildThaiTypingDiffHtml(typed, target) {
    const tChars = [...String(target || '').trim()];
    const uChars = [...String(typed || '').trim()];
    const maxLen = Math.max(tChars.length, uChars.length);
    let html = '';
    for (let i = 0; i < maxLen; i++) {
        const tc = tChars[i] || '';
        const uc = uChars[i] || '';
        if (tc && uc === tc) {
            html += `<span class="text-emerald-700 font-black">${escapeSpeakingHtml(tc)}</span>`;
        } else if (uc && uc !== tc) {
            html += `<span class="bg-rose-100 text-rose-700 px-0.5 rounded font-black">${escapeSpeakingHtml(uc)}</span>`;
        } else if (tc && !uc) {
            html += `<span class="bg-amber-100 text-amber-800 px-0.5 rounded font-black">_</span>`;
        }
    }
    return html;
}

function recordQuizOutcome(q, isCorrect, chosenText) {
    if (isCorrect) {
        quizScore++;
        quizCombo++;
        if (quizCombo > quizBestCombo) quizBestCombo = quizCombo;
    } else {
        quizCombo = 0;
        if (typeof logError === 'function') {
            const strip = s => String(s || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
            logError({
                skill: 'quiz',
                type: QUIZ_MODE_LABELS[q.direction] || '字彙測驗',
                question: strip(q.question),
                options: q.choices,
                answer: q.correctIndex,
                chosen: chosenText,
                explanation: strip(q.explanation)
            });
        }
        if (q.targetThai && typeof srsAddWord === 'function') {
            srsAddWord(q.targetThai, {
                meaning: q.meaning || '',
                english: q.english || '',
                pron: q.pronunciation || '',
                category: q.category || '生字庫'
            });
        }
    }

    quizSessionResults.push({
        thai: q.targetThai,
        traditional: q.meaning,
        english: q.english || '',
        pronunciation: q.pronunciation || '',
        category: q.category || '生字庫',
        remark: q.remark || '',
        correct: isCorrect
    });

    document.getElementById('quiz-score-badge').innerText = `Score: ${quizScore}`;
    updateQuizComboBadge();
}

function submitTypedQuizAnswer(giveUp = false) {
    if (answeredCurrent) return;
    const q = quizQuestions[currentQuestionIndex];
    if (!q) return;

    const typeInput = document.getElementById('quiz-type-input');
    const diffEl = document.getElementById('quiz-type-diff');
    const submitBtn = document.getElementById('quiz-type-submit-btn');
    const giveupBtn = document.getElementById('quiz-type-giveup-btn');
    const hintBtn = document.getElementById('quiz-type-hint-btn');

    const rawTyped = giveUp ? '' : String(typeInput?.value || '').trim();
    if (!giveUp && !rawTyped) {
        typeInput?.focus();
        return;
    }

    answeredCurrent = true;
    const clean = s => String(s || '').replace(/\s+/g, '');
    const isCorrect = !giveUp && clean(rawTyped) === clean(q.targetThai);
    const sec = Math.max(1, (Date.now() - (quizTypeStartMs || Date.now())) / 1000);
    const thCount = (String(rawTyped).match(/[\u0E00-\u0E7F]/g) || []).length;
    const cpm = thCount > 0 ? Math.min(400, Math.round((thCount / sec) * 60)) : 0;

    if (typeInput) typeInput.disabled = true;
    if (submitBtn) submitBtn.disabled = true;
    if (giveupBtn) giveupBtn.disabled = true;
    if (hintBtn) hintBtn.disabled = true;

    recordQuizOutcome(q, isCorrect, giveUp ? '（唔識／跳過）' : rawTyped);

    if (diffEl) {
        diffEl.classList.remove('hidden');
        if (isCorrect) {
            diffEl.className = 'p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-sm text-center space-y-1';
            diffEl.innerHTML = `<div class="font-black text-emerald-800">✅ 拼字與聲調符號完全正確！${cpm ? ` <span class="text-xs font-bold text-emerald-600">(${cpm} 字/分)</span>` : ''}</div>
                <div class="thai-font text-2xl font-black text-emerald-900">${escapeSpeakingHtml(q.targetThai)}</div>`;
        } else {
            diffEl.className = 'p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-sm text-center space-y-1.5';
            diffEl.innerHTML = `${rawTyped ? `<div>你輸入：<span class="thai-font text-xl">${buildThaiTypingDiffHtml(rawTyped, q.targetThai)}</span></div>` : '<div class="text-xs text-rose-700 font-bold">已顯示標準拼寫並自動加入 SRS</div>'}
                <div>標準拼法：<span class="thai-font text-2xl font-black text-emerald-700">${escapeSpeakingHtml(q.targetThai)}</span></div>`;
        }
    }

    const feedbackEl = document.getElementById('quiz-feedback');
    const emojiEl = document.getElementById('quiz-feedback-emoji');
    const titleEl = document.getElementById('quiz-feedback-title');
    const explanationEl = document.getElementById('quiz-feedback-explanation');

    feedbackEl.classList.remove('hidden');
    feedbackEl.className = isCorrect
        ? 'p-4 rounded-2xl mb-6 border border-green-200 bg-green-50 text-green-800 space-y-3'
        : 'p-4 rounded-2xl mb-6 border border-red-200 bg-red-50 text-red-800 space-y-3';
    emojiEl.innerText = isCorrect ? '✅' : '❌';
    titleEl.innerText = isCorrect ? '正確！拼字超準！' : '未完全正確（已加入 SRS 加強複習）';
    explanationEl.innerHTML = q.explanation;

    if (typeof playAudio === 'function') playAudio(q.targetThai);
    document.getElementById('quiz-next-btn').style.display = 'flex';
}

function submitAnswer(selectedIndex) {
    if (answeredCurrent) return;
    answeredCurrent = true;

    const q = quizQuestions[currentQuestionIndex];
    if (!q) return;

    const idx = typeof selectedIndex === 'number'
        ? selectedIndex
        : q.choices.indexOf(selectedIndex);
    const correctIndex = typeof q.correctIndex === 'number'
        ? q.correctIndex
        : q.choices.indexOf(q.correctAnswer);
    const selectedText = q.choices[idx] ?? '';
    const isCorrect = idx === correctIndex;

    recordQuizOutcome(q, isCorrect, selectedText);

    // Reveal Thai text after answering in audio2zh mode
    if (q.direction === 'audio2zh') {
        const targetEl = document.getElementById('quiz-target-character');
        if (targetEl) {
            targetEl.className = 'text-5xl sm:text-6xl font-extrabold text-slate-800 thai-font';
            targetEl.innerText = q.targetThai;
        }
    }

    // In Chinese -> Thai mode, reveal audio & slow speed buttons & pronounce correct Thai answer
    if (q.direction === 'zh2thai') {
        const audioBtn = document.getElementById('quiz-audio-btn');
        const slowBtn = document.getElementById('quiz-audio-slow-btn');
        if (audioBtn) audioBtn.classList.remove('hidden');
        if (slowBtn) slowBtn.classList.remove('hidden');
        if (q.targetThai && typeof playAudio === 'function') {
            playAudio(q.targetThai);
        }
    }

    const feedbackEl = document.getElementById('quiz-feedback');
    const emojiEl = document.getElementById('quiz-feedback-emoji');
    const titleEl = document.getElementById('quiz-feedback-title');
    const explanationEl = document.getElementById('quiz-feedback-explanation');

    feedbackEl.classList.remove('hidden');
    if (isCorrect) {
        feedbackEl.className = 'p-4 rounded-2xl mb-6 border border-green-200 bg-green-50 text-green-800 space-y-3';
        emojiEl.innerText = '✅';
        titleEl.innerText = quizCombo >= 3 ? `Correct! 🔥 ${quizCombo} 連擊！` : 'Correct! (答對了！)';
    } else {
        feedbackEl.className = 'p-4 rounded-2xl mb-6 border border-red-200 bg-red-50 text-red-800 space-y-3';
        emojiEl.innerText = '❌';
        titleEl.innerText = 'Incorrect (答錯了 · 已加入 SRS)';
    }

    explanationEl.innerHTML = `<div class="font-bold text-sm mb-1">${isCorrect ? '太棒了！' : '正確答案是：' + escapeSpeakingHtml(q.correctAnswer)}</div>
                               <div class="text-slate-600 text-xs leading-relaxed mt-1">${q.explanation}</div>`;

    const srsStore = typeof getSrs === 'function' ? getSrs() : {};

    document.querySelectorAll('.quiz-option-item').forEach(itemEl => {
        const itemIdx = Number(itemEl.dataset.choiceIdx);
        const btn = itemEl.querySelector('.quiz-option-btn');
        const letterEl = itemEl.querySelector('.quiz-option-letter');
        const statusEl = itemEl.querySelector('.quiz-option-status');
        const metaEl = itemEl.querySelector('.quiz-choice-meta');

        if (btn) btn.disabled = true;

        if (itemIdx === correctIndex) {
            itemEl.className = 'quiz-option-item rounded-2xl border-2 border-green-500 bg-green-50/70 overflow-hidden transition duration-200';
            if (btn) btn.className = 'quiz-option-btn w-full p-4 text-left font-bold text-green-800 flex items-center justify-between gap-3 cursor-default';
            if (letterEl) letterEl.className = 'quiz-option-letter shrink-0 w-7 h-7 rounded-full bg-green-500 text-white text-xs font-extrabold flex items-center justify-center';
            if (statusEl) {
                statusEl.textContent = '✅ 正確答案';
                statusEl.className = 'quiz-option-status shrink-0 text-xs font-extrabold text-green-700';
            }
        } else if (itemIdx === idx && !isCorrect) {
            itemEl.className = 'quiz-option-item rounded-2xl border-2 border-red-400 bg-red-50/70 overflow-hidden transition duration-200';
            if (btn) btn.className = 'quiz-option-btn w-full p-4 text-left font-bold text-red-700 flex items-center justify-between gap-3 cursor-default';
            if (letterEl) letterEl.className = 'quiz-option-letter shrink-0 w-7 h-7 rounded-full bg-red-500 text-white text-xs font-extrabold flex items-center justify-center';
            if (statusEl) {
                statusEl.textContent = '❌ 你的選擇';
                statusEl.className = 'quiz-option-status shrink-0 text-xs font-extrabold text-red-600';
            }
        } else {
            itemEl.className = 'quiz-option-item rounded-2xl border border-slate-200 bg-white overflow-hidden transition duration-200';
            if (btn) btn.className = 'quiz-option-btn w-full p-4 text-left font-bold text-slate-500 flex items-center justify-between gap-3 cursor-default';
            if (letterEl) letterEl.className = 'quiz-option-letter shrink-0 w-7 h-7 rounded-full bg-slate-100 text-slate-400 text-xs font-extrabold flex items-center justify-center';
        }

        if (q.choiceItems && q.choiceItems[itemIdx] && metaEl) {
            const c = q.choiceItems[itemIdx];
            const inSrs = Boolean(srsStore && srsStore[c.thai]);
            const pronHtml = c.pronunciation ? `<span class="text-slate-400 ml-1">(${escapeSpeakingHtml(c.pronunciation)})</span>` : '';
            const enHtml = c.english ? `<span class="text-slate-500 font-normal ml-1.5">· ${escapeSpeakingHtml(c.english)}</span>` : '';
            const remarkHtml = c.remark ? `<div class="text-[11px] text-amber-700 mt-1 leading-relaxed">📝 ${escapeSpeakingHtml(c.remark)}</div>` : '';

            const labelHtml = q.direction === 'zh2thai'
                ? `<div><span class="font-bold text-slate-500">中英譯字：</span><span class="font-bold text-slate-800 text-sm">${escapeSpeakingHtml(c.traditional)}</span>${enHtml}${pronHtml}</div>`
                : `<div class="flex flex-wrap items-baseline gap-x-2 gap-y-0.5"><span><span class="font-bold text-slate-500">對應泰文：</span><span class="thai-font font-bold text-slate-900 text-base">${escapeSpeakingHtml(c.thai)}</span>${pronHtml}</span><span class="text-slate-300">|</span><span><span class="font-bold text-slate-500">中英譯字：</span><span class="font-bold text-slate-700">${escapeSpeakingHtml(c.traditional)}</span>${enHtml}</span></div>`;

            metaEl.classList.remove('hidden');
            metaEl.className = itemIdx === correctIndex
                ? 'quiz-choice-meta px-4 py-2.5 border-t border-green-200 bg-green-50/90 text-xs'
                : itemIdx === idx && !isCorrect
                    ? 'quiz-choice-meta px-4 py-2.5 border-t border-red-200 bg-red-50/80 text-xs'
                    : 'quiz-choice-meta px-4 py-2.5 border-t border-slate-100 bg-slate-50/90 text-xs';

            metaEl.innerHTML = `<div class="flex items-start justify-between gap-3">
                <div class="min-w-0 flex-1">${labelHtml}${remarkHtml}</div>
                <div class="flex items-center gap-1.5 shrink-0">
                    <button type="button" onclick="playQuizChoiceAudio(${itemIdx})" title="聽泰文發音" class="px-2 py-1 rounded-lg bg-white hover:bg-violet-50 border border-slate-200 text-slate-700 text-xs font-bold transition">🔊</button>
                    <button type="button" onclick="addQuizChoiceToSrs(${itemIdx}, this)" ${inSrs ? 'disabled' : ''} class="${inSrs ? 'px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-100 text-emerald-700 border border-emerald-200 shrink-0' : 'px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 shrink-0 transition'}">${inSrs ? '✓ 已在 SRS' : '＋SRS'}</button>
                </div>
            </div>`;
        }
    });

    document.getElementById('quiz-next-btn').style.display = 'flex';
}

function renderQuizAiExamplesHtml(word, data) {
    const formalTh = String(data.formal_th || '').trim();
    const formalZh = String(data.formal_zh || '').trim();
    const casualTh = String(data.casual_th || '').trim();
    const casualZh = String(data.casual_zh || '').trim();
    const enc = s => escapeSpeakingHtml(s).replace(/'/g, '&#39;');
    return `
        <div class="bg-white/90 border border-indigo-200 rounded-xl p-3 space-y-1">
            <div class="flex items-center justify-between gap-2">
                <span class="font-black text-indigo-700 text-[11px]">🎓 CU-TFL 正式例句</span>
                ${formalTh ? `<button type="button" onclick="playAudio('${enc(formalTh)}')" class="px-2 py-0.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-[11px]">🔊 聽</button>` : ''}
            </div>
            <div class="thai-font text-sm font-bold text-slate-900 leading-relaxed">${escapeSpeakingHtml(formalTh)}</div>
            <div class="text-slate-600">${escapeSpeakingHtml(formalZh)}</div>
        </div>
        <div class="bg-white/90 border border-emerald-200 rounded-xl p-3 space-y-1">
            <div class="flex items-center justify-between gap-2">
                <span class="font-black text-emerald-700 text-[11px]">💬 泰國日常口語例句</span>
                ${casualTh ? `<button type="button" onclick="playAudio('${enc(casualTh)}')" class="px-2 py-0.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-[11px]">🔊 聽</button>` : ''}
            </div>
            <div class="thai-font text-sm font-bold text-slate-900 leading-relaxed">${escapeSpeakingHtml(casualTh)}</div>
            <div class="text-slate-600">${escapeSpeakingHtml(casualZh)}</div>
        </div>`;
}

async function generateQuizAiExamples() {
    const q = quizQuestions[currentQuestionIndex];
    const box = document.getElementById('quiz-ai-examples');
    const btn = document.getElementById('quiz-ai-example-btn');
    if (!q || !q.targetThai || !box) return;

    const cache = getQuizAiExamplesCache();
    if (cache[q.targetThai]) {
        box.classList.remove('hidden');
        box.innerHTML = renderQuizAiExamplesHtml(q.targetThai, cache[q.targetThai]);
        if (btn) btn.textContent = '✓ 已載入例句';
        return;
    }

    if (typeof callAiText !== 'function') {
        box.classList.remove('hidden');
        box.innerHTML = `<div class="text-rose-600 font-bold">⚠️ 找不到 AI 模組，請重新整理頁面。</div>`;
        return;
    }

    if (btn) { btn.disabled = true; btn.textContent = '⏳ AI 造句中…'; }
    box.classList.remove('hidden');
    box.innerHTML = `<div class="text-slate-500 animate-pulse">正在為「<span class="thai-font font-bold">${escapeSpeakingHtml(q.targetThai)}</span>」生成 CU-TFL 正式句及日常口語句…</div>`;

    const prompt = `Create 2 natural Thai example sentences using the exact Thai word "${q.targetThai}" (meaning: ${q.meaning}${q.english ? ' / ' + q.english : ''}) for a Hong Kong Cantonese learner preparing for CU-TFL and daily Thailand communication.
Return PURE JSON only (no markdown fences):
{
  "formal_th": "<1 natural formal/CU-TFL Thai sentence containing ${q.targetThai}>",
  "formal_zh": "<accurate Traditional Chinese/Cantonese translation>",
  "casual_th": "<1 natural everyday spoken Bangkok Thai sentence containing ${q.targetThai}>",
  "casual_zh": "<accurate Hong Kong Cantonese translation>"
}`;

    try {
        const raw = await callAiText(prompt, 0.5);
        const cleaned = String(raw || '').replace(/```json|```/gi, '').trim();
        const data = JSON.parse(cleaned.slice(cleaned.indexOf('{'), cleaned.lastIndexOf('}') + 1));
        cache[q.targetThai] = data;
        saveQuizAiExamplesCache(cache);
        box.innerHTML = renderQuizAiExamplesHtml(q.targetThai, data);
        if (btn) { btn.disabled = false; btn.textContent = '✓ 例句已生成'; }
    } catch (err) {
        if (err && err.message === 'NO_API_KEY') {
            box.innerHTML = `<div class="text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-2.5">⚠️ 尚未設定 DeepSeek API Key。請先去「句子拆解」或「AI 泰文地道拍檔」貼上 API Key，之後即可一鍵造句！</div>`;
        } else {
            box.innerHTML = `<div class="text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-2.5">❌ 生成失敗：${escapeSpeakingHtml(err.message || 'unknown error')}</div>`;
        }
        if (btn) { btn.disabled = false; btn.textContent = '🤖 重試例句'; }
    }
}

function nextQuestion() {
    if (quizEndless) {
        const nextQ = pickNextEndlessVocabQuestion();
        if (nextQ) {
            quizQuestions.push(nextQ);
            currentQuestionIndex++;
            showQuestion();
            return;
        }
    }
    currentQuestionIndex++;
    if (currentQuestionIndex < quizQuestions.length) {
        showQuestion();
    } else {
        showResults();
    }
}

function renderQuizSummaryList(filter = 'all') {
    const listEl = document.getElementById('quiz-summary-list');
    if (!listEl) return;

    document.querySelectorAll('.quiz-sum-filter').forEach(btn => {
        const active = btn.dataset.qfilter === filter;
        btn.className = active
            ? 'quiz-sum-filter px-2.5 py-1 rounded-full font-bold bg-slate-900 text-white'
            : 'quiz-sum-filter px-2.5 py-1 rounded-full font-bold bg-slate-100 text-slate-600 hover:bg-slate-200';
    });

    const srsStore = typeof getSrs === 'function' ? getSrs() : {};
    const items = quizSessionResults.filter(r =>
        filter === 'wrong' ? !r.correct : filter === 'right' ? r.correct : true
    );

    if (!items.length) {
        listEl.innerHTML = `<div class="text-center text-xs text-slate-400 py-6 border-2 border-dashed rounded-2xl">${filter === 'wrong' ? '🎉 呢局零錯題，超犀利！' : '暫無符合紀錄'}</div>`;
        return;
    }

    listEl.innerHTML = '';
    items.forEach(item => {
        const inSrs = Boolean(srsStore && srsStore[item.thai]);
        const row = document.createElement('div');
        row.className = `flex items-center justify-between gap-2 p-3 rounded-2xl border text-xs ${item.correct ? 'bg-emerald-50/50 border-emerald-100' : 'bg-rose-50/60 border-rose-200'}`;
        row.innerHTML = `
            <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-center gap-1.5">
                    <span>${item.correct ? '✅' : '❌'}</span>
                    <span class="thai-font font-black text-base text-slate-900">${escapeSpeakingHtml(item.thai)}</span>
                    ${item.pronunciation ? `<span class="text-[10px] font-mono text-slate-400">${escapeSpeakingHtml(item.pronunciation)}</span>` : ''}
                </div>
                <div class="text-slate-700 font-medium mt-0.5 truncate">${escapeSpeakingHtml(item.traditional)}${item.english ? `<span class="text-slate-500 font-normal ml-1">· ${escapeSpeakingHtml(item.english)}</span>` : ''}</div>
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
                <button type="button" class="qs-play px-2 py-1 rounded-lg bg-white border border-slate-200 hover:bg-violet-50">🔊</button>
                <button type="button" class="qs-srs ${inSrs ? 'px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-100 text-emerald-700' : 'px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-500 hover:bg-amber-600 text-white'}" ${inSrs ? 'disabled' : ''}>${inSrs ? '✓ SRS' : '＋SRS'}</button>
            </div>`;
        row.querySelector('.qs-play').onclick = () => { if (typeof playAudio === 'function') playAudio(item.thai); };
        const sBtn = row.querySelector('.qs-srs');
        if (sBtn && !inSrs) {
            sBtn.onclick = () => addQuizWordToSrs(item, sBtn);
        }
        listEl.appendChild(row);
    });
}

function addAllWrongQuizWordsToSrs() {
    const wrongs = quizSessionResults.filter(r => !r.correct);
    let added = 0;
    wrongs.forEach(w => {
        if (typeof srsAddWord === 'function') {
            srsAddWord(w.thai, {
                meaning: w.traditional || '',
                english: w.english || '',
                pron: w.pronunciation || '',
                category: w.category || '生字庫'
            });
            added++;
        }
    });
    const btn = document.getElementById('quiz-bulk-srs-btn');
    if (btn) {
        btn.textContent = `✓ 已加入 ${added} 個錯字`;
        btn.disabled = true;
        btn.className = 'px-2.5 py-1 rounded-full font-bold bg-emerald-100 text-emerald-700';
    }
    renderQuizSummaryList('wrong');
}

function retryWrongQuizWords() {
    const wrongs = quizSessionResults.filter(r => !r.correct);
    if (!wrongs.length) return;
    startQuiz(wrongs);
}

function showResults() {
    document.getElementById('quiz-container').classList.add('hidden');
    document.getElementById('quiz-results').classList.remove('hidden');

    const total = Math.max(1, quizSessionResults.length || quizQuestions.length);
    const scorePct = quizSessionResults.length ? Math.round((quizScore / total) * 100) : 0;
    document.getElementById('results-score').innerText = `${quizScore}/${quizSessionResults.length || 0}`;
    document.getElementById('results-percentage').innerText = `${scorePct}%`;
    const comboEl = document.getElementById('results-best-combo');
    if (comboEl) comboEl.innerText = quizBestCombo;

    const wrongCount = quizSessionResults.filter(r => !r.correct).length;
    const bulkBtn = document.getElementById('quiz-bulk-srs-btn');
    if (bulkBtn) {
        bulkBtn.classList.toggle('hidden', wrongCount === 0);
        bulkBtn.disabled = false;
        bulkBtn.textContent = `📥 錯字全入 SRS (${wrongCount})`;
        bulkBtn.className = 'px-2.5 py-1 rounded-full font-bold bg-amber-500 hover:bg-amber-600 text-white transition';
    }
    const retryBtn = document.getElementById('quiz-retry-wrong-btn');
    if (retryBtn) {
        retryBtn.classList.toggle('hidden', wrongCount === 0);
        retryBtn.textContent = `🔁 再練今局錯題 (${wrongCount})`;
    }

    if (typeof getCutflProgress === 'function' && typeof saveCutflProgress === 'function') {
        const progress = getCutflProgress();
        progress.quiz.attempted += 1;
        progress.quiz.lastScore = scorePct;
        saveCutflProgress(progress);
    }

    const encouragementEl = document.getElementById('results-encouragement');
    if (scorePct === 100 && quizSessionResults.length > 0) {
        encouragementEl.innerText = '💯 全對滿分！記憶力超強，繼續挑戰下一組或者轉「速打泰文」模式！';
    } else if (scorePct >= 80) {
        encouragementEl.innerText = '🌟 做得好好！可以撳「再練今局錯題」清晒剩低幾個弱點字！';
    } else if (scorePct >= 50) {
        encouragementEl.innerText = '👍 唔錯呀！答錯嘅字已自動加入 SRS，配合「例句」功能記實佢哋！';
    } else {
        encouragementEl.innerText = '💪 加油！建議開住「純泰文模式」＋用 0.75x 慢速聽多兩次，慢慢就愈認愈快！';
    }

    renderQuizSummaryList(wrongCount > 0 ? 'wrong' : 'all');
}

function restartQuiz() {
    startQuiz();
}

function exitQuiz() {
    document.getElementById('quiz-results').classList.add('hidden');
    document.getElementById('quiz-container').classList.add('hidden');
    document.getElementById('quiz-selection').classList.remove('hidden');
}
