/* PIXA ai - static demo UI for GitHub Pages / Eitaa web app */
(() => {
  const chat = document.getElementById('chat');
  const form = document.getElementById('composer');
  const input = document.getElementById('input');
  const chips = document.getElementById('chips');
  const sampleBtn = document.getElementById('sampleBtn');
  const year = document.getElementById('year');
  year.textContent = new Date().getFullYear();

  const replies = [
    {
      match: /سلام|درود|خوبی|چطوری/,
      text: 'سلام! من PIXA ai هستم 🌟\nمی‌تونم برات پیام زمان‌بندی کنم، پست کانال بذارم یا یادآوری بسازم. چی نیاز داری؟'
    },
    {
      match: /لیست|برنامه|کارها/,
      text: '📋 برنامه‌های فعال شما:\n\n۱) فردا ۰۹:۰۰ — پیام به علی\n۲) هر روز ۰۸:۰۰ — پست کانال اخبار\n۳) پنجشنبه ۱۸:۰۰ — یادآوری جلسه\n\nبرای لغو بگو: «لغو ۲»'
    },
    {
      match: /لغو|حذف/,
      text: '✅ انجام شد. اگر شماره برنامه رو بگی، همون مورد دقیقاً لغو می‌شه. مثال: «لغو ۳»'
    },
    {
      match: /کانال|پست/,
      text: '📣 عالیه. برای پست در کانال این قالب رو بفرست:\n«فردا ساعت ۸ شب در کانال اخبار پست بذار: متن شما»'
    },
    {
      match: /یادآوری|یاداور|یادم/,
      text: '⏰ حتماً. بگو چه چیزی و چه زمانی؟\nمثلاً: «۲۰ دقیقه دیگه یادم بنداز به مامان زنگ بزنم»'
    },
    {
      match: /راهنما|کمک|چی کار/,
      text: 'من این کارها رو انجام می‌دم:\n• زمان‌بندی پیام به مخاطب\n• ارسال پست زمان‌دار در کانال\n• یادآوری تکراری/یک‌باره\n• لیست و لغو برنامه‌ها\n\nیک دستور طبیعی فارسی بفرست تا برات آماده‌اش کنم.'
    }
  ];

  function addMessage(text, who = 'bot') {
    const wrap = document.createElement('div');
    wrap.className = `msg ${who}`;
    const bubble = document.createElement('div');
    bubble.className = 'bubble';
    bubble.innerHTML = escapeHtml(text).replace(/\n/g, '<br>');
    wrap.appendChild(bubble);
    chat.appendChild(wrap);
    chat.scrollTop = chat.scrollHeight;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function detectSchedule(text) {
    const hasTime = /(ساعت|فردا|امروز|پس.?فردا|دقیقه|ساعت|شنبه|یکشنبه|دوشنبه|سه.?شنبه|چهارشنبه|پنج.?شنبه|جمعه|هر روز|هفتگی)/.test(text);
    const hasAction = /(پیام بده|بفرست|پست بذار|پست بزار|ارسال کن|یادآوری|یادم بنداز|بذار|بگو)/.test(text);
    return hasTime && hasAction;
  }

  function smartReply(text) {
    if (detectSchedule(text)) {
      const target = text.includes('کانال') ? 'کانال مقصد' : 'مخاطب انتخاب‌شده';
      const time = (text.match(/(فردا\s*ساعت\s*[۰-۹0-9:]+(?:\s*(?:صبح|شب|ظهر))?|امروز\s*ساعت\s*[۰-۹0-9:]+(?:\s*(?:صبح|شب|ظهر))?|[۰-۹0-9]+\s*دقیقه دیگه|هر روز\s*ساعت\s*[۰-۹0-9:]+|پس.?فردا\s*ساعت\s*[۰-۹0-9:]+)/) || ['زمان مشخص‌شده'])[0];
      const msgMatch = text.match(/[:：]\s*(.+)$/);
      const msg = msgMatch ? msgMatch[1].trim() : 'متن پیام شما';
      return `✅ برنامه با موفقیت ثبت شد\n\n📌 مقصد: ${target}\n🕒 زمان: ${time}\n💬 پیام: «${msg}»\n\nهر وقت خواستی بگو «لیست» تا برنامه‌ها رو ببینی.`;
    }
    for (const r of replies) if (r.match.test(text)) return r.text;
    return 'متوجه شدم ✨\nبرای ثبت کار، یک دستور واضح بفرست؛ مثل:\n«فردا ساعت ۹ صبح به علی پیام بده: سلام، وقت بخیر»';
  }

  function handleSend(text) {
    const value = (text ?? input.value).trim();
    if (!value) return;
    addMessage(value, 'user');
    input.value = '';

    const typing = document.createElement('div');
    typing.className = 'msg bot';
    typing.innerHTML = '<div class="bubble"><span class="muted">PIXA ai در حال نوشتن...</span></div>';
    chat.appendChild(typing);
    chat.scrollTop = chat.scrollHeight;

    setTimeout(() => {
      typing.remove();
      addMessage(smartReply(value), 'bot');
    }, 550 + Math.min(value.length * 8, 500));
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    handleSend();
  });

  chips.addEventListener('click', (e) => {
    const btn = e.target.closest('.chip');
    if (!btn) return;
    handleSend(btn.dataset.text);
  });

  sampleBtn.addEventListener('click', () => {
    const sample = 'فردا ساعت ۹ صبح به علی پیام بده: سلام، وقت بخیر';
    input.value = sample;
    input.focus();
    document.getElementById('demo').scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  // Reveal on scroll
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));

  // Eitaa WebApp integration (safe if outside Eitaa)
  try {
    const wa = window.Eitaa?.WebApp;
    if (wa) {
      wa.ready();
      wa.expand();
    }
  } catch (_) {}
})();