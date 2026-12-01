/* PIXA ai — iOS-like chat, 3D UI, Web Audio send sound */
(() => {
  // تنظیم بک‌اند: از query param یا localStorage
  var params = new URLSearchParams(location.search);
  if (params.get('api')) localStorage.setItem('pixa_api_base', params.get('api'));
  if (params.get('key')) localStorage.setItem('pixa_api_key', params.get('key'));
  if (params.get('clear_api') === '1') { localStorage.removeItem('pixa_api_base'); localStorage.removeItem('pixa_api_key'); }
  if (params.has('api') || params.has('key') || params.has('clear_api')) {
    try { history.replaceState({}, '', location.pathname); } catch (_) {}
  }

  var API_BASE = (localStorage.getItem('pixa_api_base') || '').replace(/\/+$/, '');
  var API_KEY = localStorage.getItem('pixa_api_key') || '';

  const messages = document.getElementById('messages');
  const emptyState = document.getElementById('emptyState');
  const form = document.getElementById('composer');
  const input = document.getElementById('input');
  const sendBtn = document.getElementById('sendBtn');
  const clearBtn = document.getElementById('clearBtn');
  const soundBtn = document.getElementById('soundBtn');
  const statusText = document.getElementById('statusText');

  let soundOn = true;
  let audioCtx = null;

  function ensureAudio() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return audioCtx;
  }

  function playSendSound() {
    if (!soundOn) return;
    try {
      const ctx = ensureAudio();
      const t = ctx.currentTime;

      // Soft "whoosh-pop" send sound
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, t);
      osc.frequency.exponentialRampToValueAtTime(1200, t + 0.07);
      osc.frequency.exponentialRampToValueAtTime(800, t + 0.12);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.18, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.23);

      // Subtle click layer
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(1800, t);
      osc2.frequency.exponentialRampToValueAtTime(600, t + 0.04);
      gain2.gain.setValueAtTime(0.0001, t);
      gain2.gain.exponentialRampToValueAtTime(0.05, t + 0.005);
      gain2.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
      osc2.connect(gain2).connect(ctx.destination);
      osc2.start(t);
      osc2.stop(t + 0.07);
    } catch (_) { /* ignore */ }
  }

  function playReceiveSound() {
    if (!soundOn) return;
    try {
      const ctx = ensureAudio();
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, t);
      osc.frequency.exponentialRampToValueAtTime(660, t + 0.12);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.07, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.26);
    } catch (_) { /* ignore */ }
  }

  function timeNow() {
    return new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' });
  }

  function scrollToBottom(smooth) {
    if (smooth === undefined) smooth = true;
    var top = messages.scrollHeight;
    try {
      messages.scrollTo({ top: top, behavior: smooth ? 'smooth' : 'auto' });
    } catch (_) {
      messages.scrollTop = top;
    }
  }

  function updateEmpty() {
    const hasMsg = messages.querySelector('.msg');
    emptyState.classList.toggle('hidden', !!hasMsg);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function addMessage(text, role = 'user') {
    updateEmpty();
    const wrap = document.createElement('div');
    wrap.className = `msg ${role}`;

    const bubble = document.createElement('div');
    bubble.className = 'bubble';
    bubble.innerHTML = escapeHtml(text).replace(/\n/g, '<br>');

    const meta = document.createElement('div');
    meta.className = 'meta';
    const time = document.createElement('span');
    time.textContent = timeNow();
    meta.appendChild(time);

    if (role === 'user') {
      const ticks = document.createElement('span');
      ticks.className = 'ticks';
      ticks.innerHTML = '<svg viewBox="0 0 24 24" fill="none"><path d="M2 12.5l4.2 4.2L14.5 8.4M9.5 16.7l.7.7 11.3-11" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      meta.appendChild(ticks);
    }

    wrap.appendChild(bubble);
    wrap.appendChild(meta);
    messages.appendChild(wrap);
    updateEmpty();
    scrollToBottom();
    return wrap;
  }

  function showTyping() {
    const el = document.createElement('div');
    el.className = 'typing-bubble';
    el.id = 'typing';
    el.innerHTML = '<span></span><span></span><span></span>';
    messages.appendChild(el);
    scrollToBottom();
  }

  function hideTyping() {
    var el = document.getElementById('typing');
    if (el) el.remove();
  }

  function setStatus(text) {
    statusText.textContent = text;
  }

  async function send() {
    const text = input.value.trim();
    if (!text) return;

    ensureAudio();
    playSendSound();
    sendBtn.classList.remove('pulse');
    void sendBtn.offsetWidth;
    sendBtn.classList.add('pulse');

    addMessage(text, 'user');
    input.value = '';
    autoResize();
    sendBtn.disabled = true;
    setStatus('در حال نوشتن...');
    showTyping();

    try {
      if (!API_BASE) {
        hideTyping();
        addMessage('این صفحه فقط رابط کاربری است. برای ارسال واقعی و زمان‌بندی ۲۴/۷، بک‌اند را دیپلوی کن و آدرس آن را تنظیم کن:\nlocalStorage.setItem("pixa_api_base","https://YOUR-BACKEND")', 'bot');
        playReceiveSound();
        return;
      }

      const headers = { 'Content-Type': 'application/json' };
      if (API_KEY) headers['x-panel-key'] = API_KEY;
      const res = await fetch(`${API_BASE}/api/chat`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ text }),
      });
      const data = await res.json().catch(() => ({}));
      hideTyping();
      if (!res.ok) {
        addMessage(`خطا: ${data.error || res.status}`, 'bot');
      } else {
        addMessage(data.reply || 'پاسخ خالی دریافت شد.', 'bot');
        playReceiveSound();
      }
    } catch (err) {
      hideTyping();
      addMessage('اتصال به سرور برقرار نشد. آدرس بک‌اند و اینترنت را بررسی کن.', 'bot');
    } finally {
      setStatus(API_BASE ? 'آنلاین • متصل به سرور' : 'آنلاین • آماده پاسخگویی');
      sendBtn.disabled = false;
      input.focus();
    }
  }

  function autoResize() {
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 130) + 'px';
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    send();
  });

  input.addEventListener('input', autoResize);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  });

  clearBtn.addEventListener('click', () => {
    messages.querySelectorAll('.msg, .typing-bubble').forEach((el) => el.remove());
    updateEmpty();
    input.focus();
  });

  soundBtn.addEventListener('click', () => {
    soundOn = !soundOn;
    soundBtn.classList.toggle('muted', !soundOn);
    soundBtn.title = soundOn ? 'صدا' : 'بی‌صدا';
    if (soundOn) ensureAudio();
  });

  // Prime audio on first interaction for mobile browsers
  ['pointerdown', 'touchstart', 'keydown'].forEach((evt) => {
    document.addEventListener(evt, () => { if (soundOn) ensureAudio(); }, { once: true, passive: true });
  });

  // Eitaa WebApp safe init
  try {
    var wa = window.Eitaa && window.Eitaa.WebApp;
    if (wa) { wa.ready(); wa.expand(); }
  } catch (_) {}

  updateEmpty();
  autoResize();
})();