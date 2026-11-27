const chat = document.getElementById('chat');
const userInput = document.getElementById('userInput');
const sendBtn = document.getElementById('sendBtn');
const clearBtn = document.getElementById('clearBtn');
const modeTitle = document.getElementById('modeTitle');
const settingsBtn = document.getElementById('settingsBtn');
const settingsModal = document.getElementById('settingsModal');
const closeModalBtn = document.getElementById('closeModalBtn');
const saveKeyBtn = document.getElementById('saveKeyBtn');
const apiKeyInput = document.getElementById('apiKeyInput');

let currentMode = 'chat';
let apiKey = localStorage.getItem('simons_api_key') || '';

// Настройки модалки
settingsBtn.onclick = () => { apiKeyInput.value = apiKey; settingsModal.classList.add('open'); };
closeModalBtn.onclick = () => settingsModal.classList.remove('open');
saveKeyBtn.onclick = () => {
  apiKey = apiKeyInput.value.trim();
  localStorage.setItem('simons_api_key', apiKey);
  settingsModal.classList.remove('open');
  addMessage('bot', apiKey ? '✅ API ключ сохранён! Теперь я буду отвечать через ИИ.' : '⚠️ Ключ удалён. Работаю в локальном режиме.');
};

// Смена режима
function setMode(mode) {
  currentMode = mode;
  document.querySelectorAll('.menu-btn').forEach(b => b.classList.remove('active'));
  event.target.classList.add('active');
  
  const titles = {
    chat: '💬 Режим: Чат',
    code: '💻 Режим: Код',
    math: '🧮 Режим: Математика',
    ideas: '💡 Режим: Идеи'
  };
  modeTitle.textContent = titles[mode];
  addMessage('bot', `Режим переключён. ${getModeGreeting(mode)}`);
}

function getModeGreeting(mode) {
  if (mode === 'code') return 'Напиши задачу, и я дам код с объяснением.';
  if (mode === 'math') return 'Введи выражение (например, 2+2*5) или задачу, и я решу.';
  if (mode === 'ideas') return 'Скажи тему, и я накидаю идей!';
  return 'Чем могу помочь?';
}

// Добавление сообщения
function addMessage(role, text) {
  const msg = document.createElement('div');
  msg.className = `message ${role}`;
  const avatar = role === 'user' ? '👤' : '🤖';
  
  // Экранирование HTML и поддержка кода
  const safeText = text.replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const htmlText = safeText
    .replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>')
    .replace(/\n/g, '<br>');

  msg.innerHTML = `
    <div class="avatar">${avatar}</div>
    <div class="content">
      <p>${htmlText}</p>
      <span class="time">${new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
    </div>
  `;
  chat.appendChild(msg);
  chat.scrollTop = chat.scrollHeight;
}

// Логика отправки
async function sendMessage() {
  const text = userInput.value.trim();
  if (!text) return;
  
  addMessage('user', text);
  userInput.value = '';
  userInput.style.height = 'auto';

  // Индикатор набора
  const loadingMsg = document.createElement('div');
  loadingMsg.className = 'message bot';
  loadingMsg.innerHTML = `<div class="avatar">🤖</div><div class="content"><p>Печатает...</p></div>`;
  chat.appendChild(loadingMsg);
  chat.scrollTop = chat.scrollHeight;

  try {
    let reply;
    if (apiKey) {
      reply = await fetchRealAI(text);
    } else {
      reply = getLocalResponse(text, currentMode);
    }
    loadingMsg.remove();
    addMessage('bot', reply);
  } catch (e) {
    loadingMsg.remove();
    addMessage('bot', '⚠️ Ошибка: ' + e.message);
  }
}

// Локальный ИИ (без ключа)
function getLocalResponse(text, mode) {
  const t = text.toLowerCase();
  
  if (mode === 'math' || /[\d\+\-\*\/\(\)]/.test(text)) {
    try {
      // Осторожно: eval для простого калькулятора
      const expr = text.replace(/[^0-9\+\-\*\/\(\)\.\s]/g, '');
      if (expr.length > 0) {
        const result = Function(`"use strict"; return (${expr})`)();
        if (typeof result === 'number' && !isNaN(result)) return `🧮 Результат: **${result}**`;
      }
    } catch(e) {}
  }

  if (t.includes('привет') || t.includes('hello')) return 'Привет! Я SimonsAI. Чем займёмся?';
  if (t.includes('как дела')) return 'Отлично! Готов помочь. Что нужно сделать?';
  if (t.includes('кто ты')) return 'Я SimonsAI — твой локальный ИИ-помощник. Я умею решать математику, писать код и придумывать идеи.';
  
  if (mode === 'code' || t.includes('код') || t.includes('функция')) {
    if (t.includes('python')) return '```python\ndef hello():\n    print("Hello from SimonsAI!")\n```';
    return 'Вот базовый пример на JavaScript:\n```js\nfunction greet(name) {\n  return `Привет, ${name}!`;\n}\n```';
  }
  
  if (mode === 'ideas') {
    const ideas = [
      'Сделай телеграм-бота для напоминаний.',
      'Создай сайт-портфолио с 3D-эффектами.',
      'Напиши игру "Змейка" на Canvas.',
      'Сделай трекер привычек с графиками.'
    ];
    return '💡 Идея: ' + ideas[Math.floor(Math.random() * ideas.length)];
  }

  return `Я пока не подключен к большому ИИ. Напиши "Настройки API" и вставь ключ OpenAI или Gemini, чтобы я стал умнее! А пока вот что я умею:\n- Считать (напиши 2+2)\n- Давать идеи (выбери режим "Идеи")\n- Писать базовый код.`;
}

// Реальный ИИ через OpenAI API (если ключ есть)
async function fetchRealAI(text) {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: 'gpt-3.5-turbo',
      messages: [
        { role: 'system', content: 'Ты SimonsAI, полезный помощник. Отвечай кратко, по делу. Если просят код — используй markdown ```язык ... ```.' },
        { role: 'user', content: text }
      ],
      temperature: 0.7
    })
  });
  
  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.error?.message || 'Ошибка API');
  }
  
  const data = await response.json();
  return data.choices[0].message.content;
}

// Слушатели
sendBtn.onclick = sendMessage;
userInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
});

// Авто-высота textarea
userInput.addEventListener('input', function() {
  this.style.height = 'auto';
  this.style.height = (this.scrollHeight) + 'px';
});

clearBtn.onclick = () => {
  chat.innerHTML = '';
  addMessage('bot', 'История очищена. Начнём сначала!');
};
