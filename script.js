/* ════════════════════════════════════════════════════
   BIRTHDAY DINDAAAPTRI — SCRIPT.JS
   All interactive logic, animations, and page routing
   ════════════════════════════════════════════════════ */

'use strict';

/* ── DOM references ── */
const $ = id => document.getElementById(id);

const pages = {
  opening:  $('opening-page'),
  tiktok:   $('tiktok-page'),
  reasons:  $('reasons-page'),
  timeline: $('timeline-page'),
  ending:   $('ending-page')
};

/* Each page's sakura canvas id — used to pause every canvas that
   isn't currently visible so we never run 6 particle loops at once. */
const pageCanvasId = {
  opening:  'sakura-canvas',
  tiktok:   'sakura-canvas-2',
  reasons:  'sakura-canvas-4',
  timeline: 'sakura-canvas-5',
  ending:   'sakura-canvas-6'
};

const audio      = $('bg-music');
const musicBtn   = $('music-toggle');
let musicPlaying = false;

/* ════════════════════════════════════════════════════
   SAKURA PETAL SYSTEM
   Shared across pages via separate canvases
   ════════════════════════════════════════════════════ */
class SakuraSystem {
  constructor(canvasId) {
    this.canvas = $(canvasId);
    if (!this.canvas) return;
    this.ctx     = this.canvas.getContext('2d');
    this.petals  = [];
    this.count   = 18;
    this.running = true;
    this.rafId   = null;
    this.resize();
    this.init();
    this.animate();
    this._onResize = () => this.resize();
    window.addEventListener('resize', this._onResize);
  }

  /* Stop the rAF loop for this canvas — called whenever its page
     is not the one on screen, so hidden pages never keep animating. */
  pause() {
    this.running = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  /* Resume a previously-paused loop instead of creating a new
     instance (avoids duplicate resize listeners / duplicate petals). */
  resume() {
    if (!this.canvas || this.running) return;
    this.running = true;
    this.animate();
  }

  resize() {
    if (!this.canvas) return;
    this.canvas.width  = this.canvas.offsetWidth  || window.innerWidth;
    this.canvas.height = this.canvas.offsetHeight || window.innerHeight;
  }

  createPetal() {
    const w = this.canvas.width;
    const h = this.canvas.height;
    return {
      x:       Math.random() * w,
      y:       -20,
      size:    Math.random() * 10 + 6,
      speedX:  (Math.random() - 0.5) * 0.4,
      speedY:  Math.random() * 0.55 + 0.25,
      opacity: Math.random() * 0.55 + 0.2,
      rotation: Math.random() * 360,
      rotSpeed: (Math.random() - 0.5) * 0.6,
      sway:    Math.random() * 1.2 - 0.6,
      swayT:   Math.random() * Math.PI * 2,
      color:   `hsl(${Math.random() * 20 + 340}, 80%, ${Math.random() * 20 + 75}%)`
    };
  }

  init() {
    this.petals = [];
    for (let i = 0; i < this.count; i++) {
      const p = this.createPetal();
      p.y = Math.random() * this.canvas.height; // spread initial
      this.petals.push(p);
    }
  }

  drawPetal(p) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate((p.rotation * Math.PI) / 180);
    ctx.globalAlpha = p.opacity;
    ctx.beginPath();
    // Draw petal shape (oval)
    ctx.ellipse(0, 0, p.size * 0.6, p.size, 0, 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.fill();
    // Inner highlight
    ctx.beginPath();
    ctx.ellipse(0, -p.size * 0.2, p.size * 0.2, p.size * 0.4, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.fill();
    ctx.restore();
  }

  animate() {
    if (!this.canvas || !this.running) return;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    this.petals.forEach(p => {
      p.swayT += 0.008;
      p.x     += p.speedX + Math.sin(p.swayT) * p.sway * 0.4;
      p.y     += p.speedY;
      p.rotation += p.rotSpeed;

      this.drawPetal(p);

      // Reset when off screen
      if (p.y > this.canvas.height + 20 ||
          p.x < -30 || p.x > this.canvas.width + 30) {
        Object.assign(p, this.createPetal());
      }
    });

    this.rafId = requestAnimationFrame(() => this.animate());
  }
}

/* Registry so each canvas only ever gets ONE SakuraSystem instance.
   getSakura() creates it once, then just resumes it on later visits. */
const sakuraSystems = {};
function getSakura(canvasId) {
  if (!$(canvasId)) return null;
  if (!sakuraSystems[canvasId]) {
    sakuraSystems[canvasId] = new SakuraSystem(canvasId);
  } else {
    sakuraSystems[canvasId].resume();
  }
  return sakuraSystems[canvasId];
}

/* Pause every sakura canvas except the one for the page now on screen. */
function pauseOtherSakura(activeCanvasId) {
  Object.keys(sakuraSystems).forEach(id => {
    if (id !== activeCanvasId) sakuraSystems[id].pause();
  });
}

/* ════════════════════════════════════════════════════
   PAGE NAVIGATION
   ════════════════════════════════════════════════════ */
function goToPage(name) {
  // Fade out all pages
  Object.values(pages).forEach(p => {
    p.classList.remove('active');
    p.classList.add('fade-out');
  });

  setTimeout(() => {
    Object.values(pages).forEach(p => p.classList.remove('fade-out'));
    const target = pages[name];
    target.classList.add('active');

    // Only the visible page's sakura canvas keeps animating
    const activeCanvasId = pageCanvasId[name];
    if (activeCanvasId) pauseOtherSakura(activeCanvasId);

    // Page-specific on-enter logic
    if (name === 'ending') startEnding();
    if (name === 'timeline') initTimeline();
    if (name === 'tiktok') initTikTokPage();
  }, 600);
}

/* ════════════════════════════════════════════════════
   OPENING PAGE
   ════════════════════════════════════════════════════ */
function initOpeningPage() {
  getSakura('sakura-canvas');

  $('open-gift-btn').addEventListener('click', () => {
    // Start music
    startMusic();
    musicBtn.style.display = 'flex';
    goToPage('tiktok');
  });
}

/* ════════════════════════════════════════════════════
   MUSIC
   ════════════════════════════════════════════════════ */
function startMusic() {
  audio.volume = 0.65;
  const promise = audio.play();
  if (promise !== undefined) {
    promise.then(() => {
      musicPlaying = true;
      updateMusicBtn();
    }).catch(() => {
      // Autoplay blocked — user must interact again
    });
  }
}

function updateMusicBtn() {
  musicBtn.textContent = musicPlaying ? '🎵' : '🔇';
}

musicBtn.addEventListener('click', () => {
  if (musicPlaying) {
    audio.pause();
    musicPlaying = false;
  } else {
    audio.play().catch(() => { /* autoplay/permission blocked — ignore */ });
    musicPlaying = true;
  }
  updateMusicBtn();
});

/* ════════════════════════════════════════════════════
   TIKTOK FEED — Native scroll + CSS scroll-snap
   ════════════════════════════════════════════════════ */
let currentSlide    = 0;
const totalSlides   = 6;
let likeCount       = 0;
let liked           = false;
let lastTapTime     = 0;

function initTikTokPage() {
  getSakura('sakura-canvas-2');

  const feed      = $('tiktok-feed');
  const slides    = document.querySelectorAll('.tiktok-slide');
  const letterFab = $('open-letter-fab');

  /* Track which slide is currently in view (native scroll-snap
     handles the actual scrolling — we only observe for UI state) */
  const slideObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
        currentSlide = parseInt(entry.target.dataset.index, 10);
        const onLastSlide = currentSlide === totalSlides - 1;
        letterFab.classList.toggle('show', onLastSlide);
        document.querySelectorAll('.slide-dot').forEach(dot => {
          dot.classList.toggle('active', parseInt(dot.dataset.dot, 10) === currentSlide);
        });
        revealCaption(currentSlide);

        // Restart Ken Burns/fade effect fresh on the newly active slide only
        slides.forEach(s => s.classList.remove('slide-active'));
        void entry.target.offsetWidth; // force reflow so CSS animation restarts cleanly
        entry.target.classList.add('slide-active');
      }
    });
  }, { root: feed, threshold: [0.6] });

  slides.forEach(slide => slideObserver.observe(slide));
  revealCaption(0); // mulai animasi ketik untuk foto pertama segera
  if (slides[0]) slides[0].classList.add('slide-active'); // fallback jika observer belum sempat trigger

  /* ── Shield 2 overlay: button-only dismiss ── */
  const swipeHint = $('swipe-hint-overlay');
  if (swipeHint) {
    spawnHintPetals();

    function dismissHintAnimated() {
      if (swipeHint.classList.contains('swipe-exit') || swipeHint.classList.contains('hide')) return;
      swipeHint.classList.add('swipe-exit');
      setTimeout(() => {
        swipeHint.classList.add('hide');
        swipeHint.classList.remove('swipe-exit');
      }, 1050);
    }

    /* Button is the only way to dismiss */
    const hintBtn = $('swipe-hint-btn');
    if (hintBtn) {
      hintBtn.addEventListener('click', dismissHintAnimated);
    }
  }

  /* Letter modal listeners only need to be wired once */
  initLetterModal();

  /* Keyboard nav (desktop) — scrolls to target slide via native scroll */
  document.addEventListener('keydown', e => {
    if (!pages.tiktok.classList.contains('active')) return;
    if (e.key === 'ArrowRight') goToSlide(Math.min(currentSlide + 1, totalSlides - 1));
    if (e.key === 'ArrowLeft')  goToSlide(Math.max(currentSlide - 1, 0));
  });

  /* Tap interactions: heart particles on every tap, big heart + like on double tap */
  feed.addEventListener('pointerdown', handleFeedTap, { passive: true });

  /* Like button (toggleable) */
  $('like-btn').addEventListener('click', toggleLike);

  /* Music disc spins only while audio is actually playing */
  syncDiscWithAudio();

  /* Turn each caption into a seamless horizontal marquee */
  initCaptionMarquees();
}

/* ── Shield 2 sakura: unified duration matching canvas sakura on Shield 1 & Last ── */
function spawnHintPetals() {
  const container = $('swipe-hint-petals');
  if (!container || container.dataset.spawned) return;
  container.dataset.spawned = '1';

  /* Background layer: small, faint — duration 28–44s (matches canvas slow petals) */
  const bgEmojis = ['🌸', '🌸', '🌸', '🌺', '🌷'];
  const bgCount = 12;
  for (let i = 0; i < bgCount; i++) {
    const p = document.createElement('span');
    p.className = 'hint-petal layer-bg';
    p.textContent = bgEmojis[i % bgEmojis.length];
    p.style.left             = (Math.random() * 105 - 2) + '%';
    p.style.fontSize         = (8 + Math.random() * 7) + 'px';
    p.style.opacity          = '0';
    /* 28–44s: same visual speed as canvas sakura slow end (~0.25 px/frame) */
    const durBG = 28 + Math.random() * 16;
    p.style.animationDuration = durBG + 's';
    p.style.animationDelay   = -(Math.random() * durBG) + 's';
    container.appendChild(p);
  }

  /* Foreground layer: slightly bigger — duration 26–40s (matches canvas mid speed) */
  const fgEmojis = ['🌸', '🌺', '🌷'];
  const fgCount = 5;
  for (let i = 0; i < fgCount; i++) {
    const p = document.createElement('span');
    p.className = 'hint-petal layer-fg';
    p.textContent = fgEmojis[i % fgEmojis.length];
    p.style.left             = (Math.random() * 102 - 1) + '%';
    p.style.fontSize         = (16 + Math.random() * 10) + 'px';
    p.style.opacity          = '0';
    /* 26–40s: matches canvas mid-range (~0.38 px/frame avg, 900px/~35s) */
    const durFG = 26 + Math.random() * 14;
    p.style.animationDuration = durFG + 's';
    p.style.animationDelay   = -(Math.random() * durFG) + 's';
    container.appendChild(p);
  }
}

function goToSlide(index) {
  const slides = document.querySelectorAll('.tiktok-slide');
  if (slides[index]) {
    slides[index].scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' });
  }
}

/* ── Like button: toggle on/off ── */
function toggleLike() {
  const likeIcon  = document.querySelector('.like-icon');
  const likeLabel = document.querySelector('.like-count');

  liked = !liked;
  likeCount = Math.max(0, likeCount + (liked ? 1 : -1));
  likeLabel.textContent = likeCount;

  likeIcon.classList.remove('liked');
  void likeIcon.offsetWidth; // reflow to restart pop animation
  if (liked) likeIcon.classList.add('liked');
}

/* Double-tap always "likes" (doesn't unlike) — matches TikTok behavior */
function likeOnDoubleTap() {
  if (liked) return;
  toggleLike();
}

/* ── Tap handling: heart particles + double-tap detection ── */
function handleFeedTap(e) {
  if (e.target.closest && e.target.closest('.open-letter-fab')) return;

  const x = e.clientX;
  const y = e.clientY;

  spawnHeartParticles(x, y);

  const now = Date.now();
  if (now - lastTapTime < 300) {
    triggerBigHeart(x, y);
    likeOnDoubleTap();
  }
  lastTapTime = now;
}

/* Big heart pop exactly at the tapped point */
function triggerBigHeart(x, y) {
  const heart = $('doubletap-heart');
  heart.style.left = x + 'px';
  heart.style.top  = y + 'px';
  heart.classList.remove('show');
  void heart.offsetWidth; // reflow to restart animation
  heart.classList.add('show');
  setTimeout(() => heart.classList.remove('show'), 700);
}

/* Spawn 10–20 small hearts scattering from the tap point */
function spawnHeartParticles(x, y) {
  const container = $('touch-hearts');
  const hearts = ['❤️', '💕', '💖', '🌸', '💗'];
  const count = Math.floor(Math.random() * 11) + 10; // 10–20

  for (let i = 0; i < count; i++) {
    const el = document.createElement('div');
    el.className = 'touch-heart';
    el.textContent = hearts[Math.floor(Math.random() * hearts.length)];

    const size   = Math.random() * 16 + 16;      // 16–32px
    const dx     = (Math.random() - 0.5) * 160;  // random horizontal spread
    const dy     = -(Math.random() * 100 + 60);  // random upward distance
    const rot    = (Math.random() - 0.5) * 60;
    const delay  = Math.random() * 120;
    const dur    = Math.random() * 500 + 900;

    el.style.left = (x - size / 2) + 'px';
    el.style.top  = (y - size / 2) + 'px';
    el.style.fontSize = size + 'px';
    el.style.setProperty('--dx', dx + 'px');
    el.style.setProperty('--dy', dy + 'px');
    el.style.setProperty('--rot', rot + 'deg');
    el.style.animationDelay = delay + 'ms';
    el.style.animationDuration = dur + 'ms';

    container.appendChild(el);
    setTimeout(() => el.remove(), dur + delay + 100);
  }
}

/* ── Music disc: spin only while music is actually playing ── */
function syncDiscWithAudio() {
  const disc = $('music-disc');
  if (!disc) return;
  const update = () => {
    if (audio.paused) disc.classList.add('disc-paused');
    else disc.classList.remove('disc-paused');
  };
  audio.addEventListener('play', update);
  audio.addEventListener('pause', update);
  update();
}

/* ── Caption: cinematic text-reveal (mengetik perlahan selama 5 detik) ── */
let captionRevealFrame = null;
let captionRevealedSlide = -1;

function initCaptionMarquees() {
  // Caption sudah kosong di HTML (data-full-text menyimpan teks aslinya);
  // tidak perlu setup tambahan di sini, revealCaption() yang mengisi teksnya.
}

function revealCaption(index) {
  if (captionRevealedSlide === index) return; // sudah/lagi tampil, jangan restart
  captionRevealedSlide = index;
  if (captionRevealFrame) cancelAnimationFrame(captionRevealFrame);

  const slide = document.querySelector('.tiktok-slide[data-index="' + index + '"]');
  const cap = slide && slide.querySelector('.slide-caption');
  if (!cap) return;

  const fullText = cap.dataset.fullText || '';
  const totalChars = fullText.length;
  if (totalChars === 0) { cap.textContent = ''; return; }

  const duration = 5000; // 5 detik total dari awal sampai akhir kalimat
  const startTime = performance.now();
  cap.textContent = '';
  cap.classList.add('caption-typing');

  function tick(now) {
    const progress = Math.min((now - startTime) / duration, 1);
    const chars = Math.round(progress * totalChars);
    cap.textContent = fullText.slice(0, chars);
    if (progress < 1) {
      cap.innerHTML = fullText.slice(0, chars) + '<span class="caption-cursor"></span>';
      captionRevealFrame = requestAnimationFrame(tick);
    } else {
      cap.textContent = fullText; // pastikan teks akhir utuh, kursor hilang
      cap.classList.remove('caption-typing');
      captionRevealFrame = null;
    }
  }
  captionRevealFrame = requestAnimationFrame(tick);
}

/* ════════════════════════════════════════════════════
   LETTER PAGE
   ════════════════════════════════════════════════════ */
const letterText = `Haii cantik...

Selamat bertambah umur satu tahun ya.

Semoga selalu diberikan kesehatan, umur panjang, dan kebahagiaan.

Mungkin ini adalah terakhir kalinya aku membuat hadiah seperti ini.

Bukan karena aku berhenti peduli.

Tetapi karena aku ingin melihatmu bahagia.

Maaf jika selama ini aku belum bisa membuatmu benar-benar bahagia.

Aku akan selalu mendoakanmu.

I Love You ❤️`;

let typingTimer    = null;
let letterOpened   = false;
let letterModalInited = false;

/* Letter is a POPUP MODAL over the tiktok page.
   Clicking "💌 Buka Surat" opens it as a popup (blur backdrop, envelope
   animation, typing effect). The "Lanjut ✨" button inside then closes
   the popup AND moves the whole app forward to the next scene — the
   flow never just stops on the letter. Wired once at load since the
   button/envelope live in the DOM from the start (not tied to page
   navigation). */
function initLetterModal() {
  if (letterModalInited) return;
  letterModalInited = true;

  const overlay  = $('letter-modal-overlay');
  const openBtn  = $('open-letter-btn');
  const envelope = $('envelope');

  $('open-letter-fab').addEventListener('click', () => {
    overlay.classList.add('show');
  });

  // "Lanjut" → close the letter and go straight to the next scene
  $('letter-next-btn').addEventListener('click', () => {
    finishLetterTyping();
    overlay.classList.remove('show');
    goToPage('reasons');
    initReasonsPage();
  });

  // Tapping the backdrop just closes the popup (no forced navigation)
  overlay.addEventListener('click', e => {
    if (e.target === overlay) {
      overlay.classList.remove('show');
      finishLetterTyping();
    }
  });

  openBtn.addEventListener('click', () => {
    if (letterOpened) return;
    letterOpened = true;

    // Open envelope animation
    envelope.classList.add('open');
    openBtn.textContent = '💌 Membuka...';
    openBtn.disabled    = true;

    setTimeout(() => {
      $('envelope-wrap').style.display = 'none';
      startTyping();
    }, 800);
  });
}

/* If the letter is closed/advanced while still typing, finish the
   text instantly instead of leaving it half-typed with a stray timer
   still running in the background. */
function finishLetterTyping() {
  if (typingTimer) {
    clearTimeout(typingTimer);
    typingTimer = null;
  }
  const letterBody = $('letter-body');
  if (letterBody && !letterBody.classList.contains('done')) {
    letterBody.textContent = letterText;
    letterBody.classList.add('done');
  }
}

function startTyping() {
  const letterContent = $('letter-content');
  const letterBody    = $('letter-body');
  letterContent.classList.add('show');

  let i = 0;
  const chars = letterText.split('');

  function type() {
    if (i < chars.length) {
      letterBody.textContent += chars[i];
      i++;
      // Auto-scroll — only every few characters to cut down reflow calls
      if (i % 3 === 0 || chars[i - 1] === '\n') {
        letterBody.parentElement.scrollTop = letterBody.parentElement.scrollHeight;
      }
      typingTimer = setTimeout(type, chars[i - 1] === '\n' ? 120 : 28);
    } else {
      letterBody.parentElement.scrollTop = letterBody.parentElement.scrollHeight;
      letterBody.classList.add('done');
    }
  }
  type();
}

/* ════════════════════════════════════════════════════
   REASONS PAGE — Stoples Digital
   ════════════════════════════════════════════════════ */
const messages = [
  "Senyummu menenangkan hariku. 🌸",
  "Terima kasih pernah hadir dalam hidupku.",
  "Semoga selalu bahagia dan sehat selalu. 💕",
  "Aku bangga pernah mengenalmu.",
  "Semoga semua impianmu tercapai. ✨",
  "Aku akan selalu mendoakanmu.",
  "Kamu adalah salah satu kenangan terindahku.",
  "Senyummu tidak pernah bisa aku lupakan. 🌹",
  "Semoga hidupmu selalu dipenuhi kebaikan.",
  "Terima kasih sudah menjadi dirimu sendiri.",
  "Kamu layak mendapatkan kebahagiaan terbesar. 💖",
  "Aku bersyukur pernah mengenalmu.",
  "Semoga Tuhan selalu menjagamu.",
  "Kamu istimewa di mataku. 🌸",
  "Setiap tawa bersamamu adalah kenangan berharga.",
  "Semoga mimpi-mimpimu menjadi kenyataan. 🌟",
  "Kamu membuat dunia ini lebih indah.",
  "Semoga jalanmu selalu terang. 💫",
  "Aku akan selalu mendoakan kebahagiaanmu.",
  "Terima kasih untuk semua kenangan indah.",
  "Semoga cinta dan keberkahan selalu menyertaimu. 💕",
  "Kamu berharga, jangan pernah lupakan itu.",
  "Semoga tahun ini menjadi tahun terbaikmu. 🎉",
  "Aku senang pernah berbagi cerita denganmu.",
  "Semoga harimu selalu dipenuhi senyuman. 😊",
  "Kamu cantik, luar dan dalam.",
  "Semoga selalu ada yang menjagamu. 🌹",
  "Terima kasih sudah pernah peduli padaku.",
  "Semoga doaku sampai kepadamu. 🤲",
  "Happy Birthday, Cantik! Semoga bahagia selalu. ❤️"
];

function initReasonsPage() {
  getSakura('sakura-canvas-4');

  const jarBody = $('jar-body');
  jarBody.innerHTML = '';

  // Create paper notes
  messages.forEach((msg, i) => {
    const note = document.createElement('div');
    note.className = 'paper-note';
    note.setAttribute('data-msg', msg);
    note.setAttribute('style', `animation-delay: ${i * 0.05}s`);
    note.innerHTML = `<span>💌</span>`;
    note.addEventListener('click', () => openPopup(msg));
    jarBody.appendChild(note);
  });

  $('popup-close').addEventListener('click', closePopup);
  $('popup-overlay').addEventListener('click', e => {
    if (e.target === $('popup-overlay')) closePopup();
  });

  $('to-timeline-btn').addEventListener('click', () => goToPage('timeline'));
}

function openPopup(msg) {
  const overlay = $('popup-overlay');
  $('popup-text').textContent = msg;
  overlay.classList.add('show');
}

function closePopup() {
  $('popup-overlay').classList.remove('show');
}

/* ════════════════════════════════════════════════════
   TIMELINE PAGE
   ════════════════════════════════════════════════════ */
function initTimeline() {
  getSakura('sakura-canvas-5');

  $('to-ending-btn').addEventListener('click', () => goToPage('ending'));

  // Intersection observer for scroll animations
  const items = document.querySelectorAll('.timeline-item[data-aos]');
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry, i) => {
      if (entry.isIntersecting) {
        setTimeout(() => {
          entry.target.classList.add('visible');
        }, 100);
      }
    });
  }, { threshold: 0.2 });

  items.forEach(item => observer.observe(item));

  // Trigger first item immediately
  setTimeout(() => {
    items[0] && items[0].classList.add('visible');
  }, 300);
}

/* ════════════════════════════════════════════════════
   ENDING PAGE — Confetti + Sakura
   ════════════════════════════════════════════════════ */
let confettiPieces  = [];
let confettiRunning = false;
let confettiRafId   = null;
let endingStarted   = false;

function startEnding() {
  getSakura('sakura-canvas-6');
  startConfetti();

  if (endingStarted) return; // guard: never attach the click listener twice
  endingStarted = true;

  $('replay-btn').addEventListener('click', () => {
    location.reload();
  });
}

function startConfetti() {
  const canvas = $('confetti-canvas');
  if (!canvas) return;

  // Stop any previous confetti loop before starting a fresh one
  confettiRunning = false;
  if (confettiRafId) {
    cancelAnimationFrame(confettiRafId);
    confettiRafId = null;
  }

  const ctx    = canvas.getContext('2d');
  canvas.width  = window.innerWidth;
  canvas.height = window.innerHeight;

  const colors = ['#f48fb1', '#e91e8c', '#f06292', '#c2185b', '#fce4ec', '#fff', '#ffb7c5'];
  confettiPieces = [];

  for (let i = 0; i < 120; i++) {
    confettiPieces.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height - canvas.height,
      size: Math.random() * 8 + 4,
      speedY: Math.random() * 3 + 1.5,
      speedX: (Math.random() - 0.5) * 2,
      rotation: Math.random() * 360,
      rotSpeed: (Math.random() - 0.5) * 6,
      color: colors[Math.floor(Math.random() * colors.length)],
      shape: Math.random() > 0.5 ? 'rect' : 'circle'
    });
  }

  confettiRunning = true;
  animateConfetti(ctx, canvas);
}

function animateConfetti(ctx, canvas) {
  if (!confettiRunning) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  confettiPieces.forEach(p => {
    p.y += p.speedY;
    p.x += p.speedX;
    p.rotation += p.rotSpeed;

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate((p.rotation * Math.PI) / 180);
    ctx.fillStyle = p.color;
    ctx.globalAlpha = 0.85;

    if (p.shape === 'rect') {
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Reset
    if (p.y > canvas.height + 20) {
      p.y = -20;
      p.x = Math.random() * canvas.width;
    }
  });

  confettiRafId = requestAnimationFrame(() => animateConfetti(ctx, canvas));
}

/* ════════════════════════════════════════════════════
   INIT
   ════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {
  // Start opening page
  pages.opening.classList.add('active');
  initOpeningPage();

  /* Rubber-band / bounce prevention is handled entirely in CSS now
     (overscroll-behavior + touch-action on html/body, plus
     overscroll-behavior: contain on each scroll container). A global
     touchmove listener with preventDefault was removed here — it ran
     on every single touch-move frame and was the main cause of the
     "scroll melawan jari" / jedag-jedug feeling on mobile. */
});
