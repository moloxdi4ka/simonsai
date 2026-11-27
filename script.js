const chat = document.getElementById('chat');
const userInput = document.getElementById('userInput');
const sendBtn = document.getElementById('sendBtn');
const clearBtn = document.getElementById('clearBtn');
const settingsBtn = document.getElementById('settingsBtn');
const settingsModal = document.getElementById('settingsModal');
const closeModalBtn = document.getElementById('closeModalBtn');
const saveKeyBtn = document.getElementById('saveKeyBtn');
const apiKeyInput = document.getElementById('apiKeyInput');

// Для работы с фото
const attachBtn = document.getElementById('attachBtn');
const fileInput = document.getElementById('fileInput');
const imagePreviewContainer = document.getElementById('imagePreviewContainer');
const imagePreview = document.getElementById('imagePreview');
const removeImageBtn = document.getElementById('removeImageBtn');

let apiKey = localStorage.getItem('simons_api_key') || '';
let currentImageBase64 = null;

// Настройки модалки
settingsBtn.onclick = () => { apiKeyInput.value = apiKey; settingsModal.classList.add('open'); };
closeModalBtn.onclick = () => settingsModal.classList.remove('open');
saveKeyBtn.onclick = () => {
  apiKey = apiKeyInput.value.trim();
  localStorage.setItem('simons_api_key', apiKey);
  settingsModal.classList.remove('open');
  addMessage('bot', apiKey ? '✅ API ключ сохранён! Теперь я вижу картинки и отвечаю умно.' : '⚠️ Ключ удалён. Работаю в локальном режиме.');
};

// --- ЛОГИКА ПРИКРЕПЛЕНИЯ ФОТО ---
attachBtn.onclick = () => fileInput.click();

fileInput.onchange = (e) => {
  const file = e.target.files[0];
  if (!file) return;
  
  const reader = new FileReader();
  reader.onload = (event) => {
    currentImageBase64 = event.target.result;
    imagePreview.src = currentImageBase64;
    imagePreviewContainer.style.display = 'flex';
  };
  reader.readAsDataURL(file);
  fileInput.value = ''; // Сброс, чтобы можно было выбрать ту же фотку
};

removeImageBtn.onclick = () => {
  currentImageBase64 = null;
  imagePreviewContainer.style.display = 'none';
};

// --- ДОБАВЛЕНИЕ СООБЩЕНИЙ ---
function addMessage(role, text, imageBase64 = null) {
  const msg = document.createElement('div');
  msg.className = `message ${role}`;
  const avatar = role === 'user' ? '👤' : '🤖';
  
  const safeText = text.replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const htmlText = safeText
    .replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>')
    .replace(/\n/g, '<br>');

  let imgHtml = '';
  if (imageBase64) {
    imgHtml = `<img src="${imageBase64}" alt="User Image">`;
  }

  msg.innerHTML = `
    <div class="avatar">${avatar}</div>
    <div class="content">
      ${imgHtml}
      ${text ? `<p>${htmlText}</p>` : ''}
      <span class="time">${new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
    </div>
  `;
  chat.appendChild(msg);
  chat.scrollTop = chat.scrollHeight;
}

// --- ОТПРАВКА ---
async function sendMessage() {
  const text = userInput.value.trim();
  if (!text && !currentImageBase64) return;
  
  // Отправляем сообщение пользователя
  addMessage('user', text, currentImageBase64);
  
  const userImage = currentImageBase64; // Запоминаем
  const userText = text;
  
  userInput.value = '';
  userInput.style.height = 'auto';
  currentImageBase64 = null;
  imagePreviewContainer.style.display = 'none';

  // Индикатор
  const loadingMsg = document.createElement('div');
  loadingMsg.className = 'message bot';
  loadingMsg.innerHTML = `<div class="avatar">🤖</div><div class="content"><p>Анализирую...</p></div>`;
  chat.appendChild(loadingMsg);
  chat.scrollTop = chat.scrollHeight;

  try {
    let reply;
    if (apiKey) {
      reply = await fetchRealAI(userText, userImage);
    } else {
      // Если нет ключа, используем локальные заглушки
      if (userImage) {
        reply = '📸 Ого, фото! Но чтобы я мог его распознать, нужен API-ключ (OpenAI или Gemini). Зайди в Настройки API и вставь его.';
      } else {
        reply = getLocalResponse(userText);
      }
    }
    loadingMsg.remove();
    addMessage('bot', reply);
  } catch (e) {
    loadingMsg.remove();
    addMessage('bot', '⚠️ Ошибка: ' + e.message);
  }
}

// --- ЛОКАЛЬНЫЙ ИИ (БЕЗ КЛЮЧА) ---
function getLocalResponse(text) {
  const t = text.toLowerCase();
  
  // Умное распознавание математики
  if (/[\d\+\-\*\/\(\)]/.test(text)) {
    try {
      const expr = text.replace(/[^0-9\+\-\*\/\(\)\.\s]/g, '');
      if (expr.trim().length > 0) {
        const result = Function(`"use strict"; return (${expr})`)();
        if (typeof result === 'number' && !isNaN(result)) return `🧮 Я вижу тут математику! Результат: **${result}**`;
      }
    } catch(e) {}
  }

  if (t.includes('привет') || t.includes('hello')) return 'Привет! Я SimonsAI. Чем займёмся? Могу посчитать, написать код или просто поболтать.';
  if (t.includes('как дела')) return 'Отлично! Готов помочь. Что нужно сделать?';
  if (t.includes('кто ты')) return 'Я SimonsAI — твой локальный ИИ-помощник. Я умею решать математику, писать код и придумывать идеи. Но если ты дашь мне API-ключ, я стану в 100 раз умнее!';
  
  if (t.includes('код') || t.includes('функция') || t.includes('напиши')) {
    if (t.includes('python')) return '```python\ndef hello():\n    print("Hello from SimonsAI!")\n```';
    return 'Вот базовый пример на JavaScript:\n```js\nfunction greet(name) {\n  return `Привет, ${name}!`;\n}\n```';
  }
  
  if (t.includes('идея') || t.includes('придумай')) {
    const ideas = [
      'Сделай телеграм-бота для напоминаний.',
      'Создай сайт-портфолио с 3D-эффектами.',
      'Напиши игру "Змейка" на Canvas.',
      'Сделай трекер привычек с графиками.'
    ];
    return '💡 Вот идея: ' + ideas[Math.floor(Math.random() * ideas.length)];
  }

  return `Я пока работаю в локальном режиме (без API-ключа). Я умею считать (напиши "25*4"), писать простой код и давать идеи. Чтобы я мог анализировать фото и отвечать на любые вопросы, нажми "⚙️ Настройки API" и вставь ключ.`;
}

// --- РЕАЛЬНЫЙ ИИ (С КАРТИНКАМИ) ---
async function fetchRealAI(text, imageBase64) {
  // Формируем сообщение для OpenAI
  const content = [];
  
  if (text) {
    content.push({ type: "text", text: text });
  }
  
  if (imageBase64) {
    content.push({
      type: "image_url",
      image_url: { url: imageBase64 }
    });
  }

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini', // gpt-4o-mini дешевле и поддерживает картинки
      messages: [
        { role: 'system', content: 'Ты SimonsAI, полезный помощник. Ты умеешь анализировать фото, писать код (используй markdown ```язык ... ```) и решать математику. Отвечай кратко и по делу.' },
        { role: 'user', content: content.length === 1 && !imageBase64 ? content[0].text : content }
      ],
      temperature: 0.7,
      max_tokens: 1000
    })
  });
  
  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.error?.message || 'Ошибка API (проверь ключ и баланс)');
  }
  
  const data = await response.json();
  return data.choices[0].message.content;
}

// --- СЛУШАТЕЛИ ---
sendBtn.onclick = sendMessage;
userInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
});

userInput.addEventListener('input', function() {
  this.style.height = 'auto';
  this.style.height = (this.scrollHeight) + 'px';
});

clearBtn.onclick = () => {
  chat.innerHTML = '';
  addMessage('bot', 'История очищена. Начнём сначала!');
};
