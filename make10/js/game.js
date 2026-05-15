const state = {
  a: 0, b: 0,
  answered: false,
  clickedSide: null,
  bigNum: 0,
  splitNum: 0,
  circles: [],
  basketCount: 0,
  animating: false,
  step4Active: false,
  step4Answer: '',
};

// ---- Audio ----
const FILE_SOUNDS = {
  bgm: { src: 'audio/bgm.mp3', loop: true, volume: 0.3 },
  celebrate: { src: 'audio/celebrate.mp3' },
  fail: { src: 'audio/fail.mp3' },
};

let audioCtx = null;
const audioBuffers = {};
let bgmSource = null;

function ensureAudio() {
  if (audioCtx) return;
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  for (const [name, gen] of Object.entries(GENERATORS)) {
    try { audioBuffers[name] = { buffer: gen(audioCtx), cfg: {} }; } catch (e) {}
  }
  for (const [name, cfg] of Object.entries(FILE_SOUNDS)) {
    loadSound(name, cfg);
  }
}

async function loadSound(name, cfg) {
  try {
    const resp = await fetch(cfg.src);
    const buf = await resp.arrayBuffer();
    const decoded = await audioCtx.decodeAudioData(buf);
    audioBuffers[name] = { buffer: decoded, cfg };
    if (name === 'bgm') playSound('bgm');
  } catch (e) {}
}

function playSound(name) {
  if (!audioCtx || !audioBuffers[name]) return;
  if (audioCtx.state === 'suspended') audioCtx.resume();

  const entry = audioBuffers[name];
  const source = audioCtx.createBufferSource();
  source.buffer = entry.buffer;
  if (entry.cfg.loop) source.loop = true;

  const gain = audioCtx.createGain();
  gain.gain.value = entry.cfg.volume || 1;

  source.connect(gain);
  gain.connect(audioCtx.destination);
  source.start(0);

  if (entry.cfg.loop) {
    if (bgmSource) try { bgmSource.stop(); } catch (e) {}
    bgmSource = source;
  }
}

function stopBgm() {
  if (bgmSource) { try { bgmSource.stop(); } catch (e) {} bgmSource = null; }
}

// ---- Sound synthesizers ----
const GENERATORS = {
  click_correct: synthesizeClickCorrect,
  click_wrong: synthesizeClickWrong,
  pop_up: synthesizePopUp,
  tap_digit: synthesizeTapDigit,
  tap_backspace: synthesizeTapBackspace,
  tap_confirm: synthesizeTapConfirm,
  next_btn: synthesizeNextBtn,
  fly_dot: synthesizeFlyDot,
  merge: synthesizeMerge,
  reveal: synthesizeReveal,
  twinkle: synthesizeTwinkle,
  slide_basket: synthesizeSlideBasket,
};

function createBuffer(ctx, duration, fillFn) {
  const sr = ctx.sampleRate;
  const len = Math.floor(sr * duration);
  const buf = ctx.createBuffer(1, len, sr);
  const d = buf.getChannelData(0);
  fillFn(d, sr, len);
  return buf;
}

function synthesizeTapDigit(ctx) {
  return createBuffer(ctx, 0.06, (d, sr) => {
    for (let i = 0; i < d.length; i++) {
      const t = i / sr;
      d[i] = Math.sin(2 * Math.PI * 800 * t) * Math.max(0, 1 - t / 0.06) * 0.6;
    }
  });
}

function synthesizeTapBackspace(ctx) {
  return createBuffer(ctx, 0.06, (d, sr) => {
    for (let i = 0; i < d.length; i++) {
      const t = i / sr;
      d[i] = Math.sin(2 * Math.PI * 500 * t) * Math.max(0, 1 - t / 0.06) * 0.5;
    }
  });
}

function synthesizeTapConfirm(ctx) {
  return createBuffer(ctx, 0.2, (d, sr) => {
    for (let i = 0; i < d.length; i++) {
      const t = i / sr;
      if (t < 0.06) {
        d[i] = Math.sin(2 * Math.PI * 600 * t) * Math.max(0, 1 - t / 0.06) * 0.6;
      } else if (t > 0.09 && t < 0.17) {
        const t2 = t - 0.09;
        d[i] = Math.sin(2 * Math.PI * 800 * t2) * Math.max(0, 1 - t2 / 0.08) * 0.6;
      }
    }
  });
}

function synthesizePopUp(ctx) {
  return createBuffer(ctx, 0.12, (d, sr) => {
    for (let i = 0; i < d.length; i++) {
      const t = i / sr;
      const freq = 400 + 800 * (t / 0.12);
      d[i] = Math.sin(2 * Math.PI * freq * t) * Math.max(0, 1 - t / 0.12) * 0.5;
    }
  });
}

function synthesizeClickCorrect(ctx) {
  return createBuffer(ctx, 0.35, (d, sr) => {
    for (let i = 0; i < d.length; i++) {
      const t = i / sr;
      if (t < 0.12) {
        d[i] = Math.sin(2 * Math.PI * 523 * t) * Math.max(0, 1 - t / 0.12) * 0.6;
      } else if (t > 0.16 && t < 0.31) {
        const t2 = t - 0.16;
        d[i] = Math.sin(2 * Math.PI * 659 * t2) * Math.max(0, 1 - t2 / 0.15) * 0.6;
      }
    }
  });
}

function synthesizeClickWrong(ctx) {
  return createBuffer(ctx, 0.25, (d, sr) => {
    for (let i = 0; i < d.length; i++) {
      const t = i / sr;
      d[i] = (Math.sin(2 * Math.PI * 150 * t) > 0 ? 1 : -1) * Math.max(0, 1 - t / 0.25) * 0.35;
    }
  });
}

function synthesizeNextBtn(ctx) {
  return createBuffer(ctx, 0.1, (d, sr) => {
    for (let i = 0; i < d.length; i++) {
      const t = i / sr;
      const freq = 500 + 500 * (t / 0.1);
      d[i] = Math.sin(2 * Math.PI * freq * t) * Math.max(0, 1 - t / 0.1) * 0.6;
    }
  });
}

function synthesizeFlyDot(ctx) {
  return createBuffer(ctx, 0.15, (d, sr) => {
    for (let i = 0; i < d.length; i++) {
      const t = i / sr;
      const freq = 1000 - 700 * (t / 0.15);
      const sine = Math.sin(2 * Math.PI * freq * t);
      const noise = (Math.random() * 2 - 1) * 0.15;
      d[i] = (sine + noise) * Math.max(0, 1 - t / 0.15) * 0.5;
    }
  });
}

function synthesizeMerge(ctx) {
  return createBuffer(ctx, 0.25, (d, sr) => {
    for (let i = 0; i < d.length; i++) {
      const t = i / sr;
      const freq = 100 - 70 * (t / 0.25);
      const env = Math.max(0, 1 - t / 0.25);
      d[i] = Math.sin(2 * Math.PI * freq * t) * env * env * 0.7;
    }
  });
}

function synthesizeReveal(ctx) {
  const notes = [523, 659, 784, 1047];
  const noteLen = 0.12;
  const totalDur = noteLen * notes.length + 0.05;
  return createBuffer(ctx, totalDur, (d, sr) => {
    for (let i = 0; i < d.length; i++) {
      const t = i / sr;
      const noteIdx = Math.min(Math.floor(t / noteLen), notes.length - 1);
      const tNote = t - noteIdx * noteLen;
      if (tNote < noteLen * 0.9) {
        d[i] = Math.sin(2 * Math.PI * notes[noteIdx] * tNote) * Math.max(0, 1 - tNote / (noteLen * 0.9)) * 0.55;
      }
    }
  });
}

function synthesizeTwinkle(ctx) {
  return createBuffer(ctx, 0.8, (d, sr) => {
    const pings = 10;
    for (let p = 0; p < pings; p++) {
      const pingStart = Math.floor(((p + 0.5) / pings + Math.random() * 0.04) * d.length);
      const pingLen = Math.floor(sr * 0.05);
      const freq = 1300 + Math.random() * 700;
      for (let i = 0; i < pingLen && pingStart + i < d.length; i++) {
        const t = i / sr;
        d[pingStart + i] += Math.sin(2 * Math.PI * freq * t) * Math.max(0, 1 - t / 0.05) * 0.3;
      }
    }
  });
}

function synthesizeSlideBasket(ctx) {
  return createBuffer(ctx, 3.0, (d, sr) => {
    for (let i = 0; i < d.length; i++) {
      const t = i / sr;
      const freq = 300 - 220 * (t / 3.0);
      const sine = Math.sin(2 * Math.PI * freq * t);
      const noise = (Math.random() * 2 - 1) * 0.08;
      const env = Math.max(0, 1 - t / 3.0) * 0.45;
      d[i] = (sine + noise) * env;
    }
  });
}

// ---- Sway timers ----
let swayPickTimer = null;
let swayBasketTimer = null;
let swayResultTimer = null;

function startPickSway() {
  stopPickSway();
  const parts = document.querySelectorAll('.num-part');
  let turn = 0;

  function doSway() {
    parts.forEach(p => p.classList.remove('swaying'));
    parts[turn].classList.add('swaying');
    turn = 1 - turn;
  }

  doSway();
  swayPickTimer = setInterval(doSway, 2000);
}

function stopPickSway() {
  if (swayPickTimer) {
    clearInterval(swayPickTimer);
    swayPickTimer = null;
  }
  document.querySelectorAll('.num-part').forEach(p => p.classList.remove('swaying'));
}

function startBasketSway() {
  stopBasketSway();
  const basket = document.getElementById('basket');

  function doSway() {
    basket.classList.remove('swaying');
    void document.body.offsetHeight;
    basket.classList.add('swaying');
  }

  doSway();
  swayBasketTimer = setInterval(doSway, 2000);
}

function stopBasketSway() {
  if (swayBasketTimer) {
    clearInterval(swayBasketTimer);
    swayBasketTimer = null;
  }
  document.getElementById('basket').classList.remove('swaying');
}

function startResultSway() {
  stopResultSway();
  const result = document.querySelector('.result');
  function doSway() {
    result.classList.remove('swaying');
    void document.body.offsetHeight;
    result.classList.add('swaying');
  }
  doSway();
  swayResultTimer = setInterval(doSway, 2000);
}

function stopResultSway() {
  if (swayResultTimer) {
    clearInterval(swayResultTimer);
    swayResultTimer = null;
  }
  const el = document.querySelector('.result');
  if (el) el.classList.remove('swaying');
}

function generateQuestion() {
  let a, b;
  do {
    a = Math.floor(Math.random() * 9) + 1;
    b = Math.floor(Math.random() * 9) + 1;
  } while (a + b < 11 || a + b > 18);

  state.a = a;
  state.b = b;
  state.answered = false;
  state.circles = [];
  state.basketCount = 0;
  state.animating = false;
  state.step4Active = false;
  state.step4Answer = '';

  const parts = document.querySelectorAll('.num-part');
  parts[0].textContent = a;
  parts[0].dataset.value = a;
  parts[1].textContent = b;
  parts[1].dataset.value = b;
  parts.forEach(el => {
    el.className = 'num-part';
    el.style.pointerEvents = '';
  });

  const expr = document.getElementById('expression');
  expr.classList.remove('expression-fade-out', 'expression-fade-in');
  const result = document.querySelector('.result');
  result.textContent = '?';
  result.classList.remove('clickable');

  document.getElementById('step2').style.display = 'none';
  document.getElementById('confirm-btn').style.display = 'none';
  document.getElementById('numpad').classList.remove('visible');

  document.getElementById('belt').style.display = '';
  document.getElementById('confirm-area').style.display = '';
  document.getElementById('step2-feedback').style.display = '';
  document.getElementById('step4').style.display = 'none';

  const fb = document.getElementById('feedback');
  fb.textContent = '';
  fb.style.color = '';

  const sf = document.getElementById('step2-feedback');
  sf.textContent = '';
  sf.style.color = '';

  const oldBtn = document.getElementById('next-btn');
  if (oldBtn) oldBtn.remove();

  removeLights();
  removeFailureOverlay();
  stopResultSway();

  document.getElementById('hint').style.display = 'block';
  document.getElementById('feedback').textContent = '';
  document.getElementById('feedback').style.color = '';
  startPickSway();
}

// ----- Step 1 -----

function onNumClick(val) {
  if (state.answered) return;

  const parts = document.querySelectorAll('.num-part');
  const smaller = Math.min(state.a, state.b);
  const isCorrect = state.a === state.b || val === smaller;

  const el = document.querySelector(`.num-part[data-value="${val}"]`);
  if (!el) return;

  if (isCorrect) {
    state.answered = true;
    state.clickedSide = el === parts[0] ? 'left' : 'right';
    parts.forEach(p => (p.className = 'num-part'));
    el.classList.add('correct');
    document.getElementById('hint').style.display = 'none';
    stopPickSway();
    playSound('click_correct');
    setTimeout(startStep2, 900);
  } else {
    parts.forEach(p => p.classList.remove('correct'));
    el.classList.add('wrong');
    playSound('click_wrong');
    state.animating = true;
    setTimeout(() => showFailureOverlay(), 600);
  }
}

// ----- Step 2: number pad + basket -----

function startStep2() {
  state.bigNum = Math.max(state.a, state.b);
  state.splitNum = Math.min(state.a, state.b);
  state.basketCount = 0;
  state.circles = [];

  for (let i = 0; i < state.splitNum; i++) {
    state.circles.push({ id: i, state: 'in_plate' });
  }

  document.getElementById('step2').style.display = 'block';

  document.getElementById('belt').style.display = '';
  document.getElementById('confirm-area').style.display = '';
  document.getElementById('step2-feedback').style.display = '';
  document.getElementById('step4').style.display = 'none';

  const splitOnLeft = state.a === state.b
    ? state.clickedSide === 'left'
    : state.a < state.b;
  document.getElementById('plates').classList.toggle('swapped', splitOnLeft);

  const basket = document.getElementById('basket');
  basket.style.left = '';
  basket.style.transition = '';
  basket.style.pointerEvents = '';
  basket.classList.remove('on-left', 'on-right');
  basket.classList.toggle('on-left', splitOnLeft);
  basket.classList.toggle('on-right', !splitOnLeft);

  document.getElementById('confirm-btn').style.display = '';
  updateConfirmButton();

  const fb = document.getElementById('step2-feedback');
  fb.textContent = '';
  fb.style.color = '';

  renderBigDots();
  renderDots();
  renderBasketCount();
  startBasketSway();
}

function renderBigDots() {
  const container = document.getElementById('big-dots');
  container.innerHTML = '';
  for (let i = 0; i < state.bigNum; i++) {
    const dot = document.createElement('div');
    dot.className = 'dot dot-big';
    container.appendChild(dot);
  }
}

function renderDots() {
  const splitContainer = document.getElementById('split-dots');
  splitContainer.innerHTML = '';
  for (const c of state.circles.filter(c => c.state === 'in_plate')) {
    const dot = document.createElement('div');
    dot.className = 'dot dot-split';
    splitContainer.appendChild(dot);
  }
}

function renderBasketCount() {
  document.getElementById('basket-count').textContent = state.basketCount;
}

function updateConfirmButton() {
  const btn = document.getElementById('confirm-btn');
  btn.disabled = state.animating;
}

// ----- Number pad -----

function toggleNumpad() {
  if (state.animating) return;
  const numpad = document.getElementById('numpad');
  const wasHidden = !numpad.classList.contains('visible');
  numpad.classList.toggle('visible');
  if (wasHidden) playSound('pop_up');
}

function hideNumpad() {
  document.getElementById('numpad').classList.remove('visible');
}

function onNumpadClick(num) {
  if (state.step4Active) {
    state.step4Answer += num.toString();
    document.querySelector('.result').textContent = state.step4Answer;
    playSound('tap_digit');
    return;
  }
  // Step 2: single tap selection
  stopBasketSway();
  playSound('tap_digit');
  state.basketCount = num;
  renderBasketCount();
  hideNumpad();
  document.getElementById('step2-feedback').textContent = '';
  updateConfirmButton();
}

function onNumpadBackspace() {
  if (state.step4Active) {
    if (state.step4Answer.length > 0) {
      state.step4Answer = state.step4Answer.slice(0, -1);
      document.querySelector('.result').textContent = state.step4Answer || '?';
      playSound('tap_backspace');
    }
    return;
  }
}

function showNumpad() {
  document.getElementById('numpad').classList.add('visible');
  playSound('pop_up');
}

// ----- Confirm & Celebration -----

function onConfirm() {
  if (state.animating) return;

  stopBasketSway();
  playSound('tap_confirm');
  state.animating = true;
  document.getElementById('confirm-btn').disabled = true;
  document.getElementById('confirm-area').style.display = 'none';

  const target = 10 - state.bigNum;
  const splitOnLeft = state.a === state.b
    ? state.clickedSide === 'left'
    : state.a < state.b;
  const count = state.basketCount;

  if (count !== target) {
    startWrongCelebration(splitOnLeft, count);
    return;
  }

  startCelebration(splitOnLeft, count);
}

function startCelebration(splitOnLeft, count) {
  createLights();
  playSound('twinkle');

  setTimeout(() => {
    flyDotsFromPlateToBasket(count, () => {
      slideBasket(splitOnLeft, () => {
        flyDotsToBigPlate(count, () => {
          removeLights();
          const bigDots = document.getElementById('big-dots');
          const bigRect = bigDots.getBoundingClientRect();
          createParticles(bigRect.left + bigRect.width / 2, bigRect.top + bigRect.height / 2);
          startStep4();
        });
      });
    });
  }, 2000);
}

// ---- Wrong answer celebration ----

function startWrongCelebration(splitOnLeft, count) {
  createLights();
  playSound('twinkle');

  setTimeout(() => {
    const available = state.circles.filter(c => c.state === 'in_plate').length;
    const actual = Math.min(count, available);
    state.basketCount = actual;
    renderBasketCount();

    flyDotsFromPlateToBasket(actual, () => {
      if (count > available) {
        showFailureOverlay();
      } else {
        slideBasket(splitOnLeft, () => {
          showFailureOverlay();
        });
      }
    });
  }, 2000);
}

function showFailureOverlay() {
  playSound('fail');
  removeLights();
  const existing = document.querySelector('.failure-overlay');
  if (existing) existing.remove();

  const overlay = document.createElement('div');
  overlay.className = 'failure-overlay';
  overlay.innerHTML = `
    <div class="failure-x">✕</div>
    <button class="failure-next-btn">下一题 ➜</button>
  `;
  document.body.appendChild(overlay);
  overlay.querySelector('.failure-next-btn').addEventListener('click', () => { playSound('next_btn'); generateQuestion(); });
}

function removeFailureOverlay() {
  const el = document.querySelector('.failure-overlay');
  if (el) el.remove();
}

// ---- Animation: dots fly from split plate into basket ----

function flyDotsFromPlateToBasket(count, callback) {
  const splitDots = document.getElementById('split-dots');
  const basket = document.getElementById('basket');
  const basketRect = basket.getBoundingClientRect();
  const bx = basketRect.left + basketRect.width / 2;
  const by = basketRect.top + basketRect.height / 2;

  const dots = splitDots.querySelectorAll('.dot-split');
  const positions = [];
  for (let i = 0; i < Math.min(count, dots.length); i++) {
    const r = dots[i].getBoundingClientRect();
    positions.push({ x: r.left, y: r.top, w: r.width, h: r.height });
  }

  if (positions.length === 0) {
    callback();
    return;
  }

  const temps = positions.map(pos => {
    const t = document.createElement('div');
    t.className = 'dot dot-split';
    t.style.cssText = `position:fixed;pointer-events:none;z-index:9998;width:${pos.w}px;height:${pos.h}px;left:${pos.x}px;top:${pos.y}px;`;
    document.body.appendChild(t);
    return t;
  });

  let moved = 0;
  for (const c of state.circles) {
    if (c.state === 'in_plate' && moved < count) {
      c.state = 'in_basket';
      moved++;
    }
  }
  renderDots();
  renderBasketCount();

  const tw = positions[0].w, th = positions[0].h;
  const targetX = bx - tw / 2;
  const targetY = by - th / 2;

  temps.forEach((temp, i) => {
    setTimeout(() => playSound('fly_dot'), i * 500);
    const dx = targetX - positions[i].x;
    const dy = targetY - positions[i].y;
    temp.animate([
      { transform: 'translate(0,0)', opacity: 1 },
      { transform: `translate(${dx}px,${dy}px)`, opacity: 1 }
    ], {
      duration: 500,
      delay: i * 500,
      easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      fill: 'forwards'
    }).onfinish = () => temp.remove();
  });

  const maxDelay = (temps.length - 1) * 500;
  setTimeout(callback, maxDelay + 600);
}

// ---- Animation: basket slides along belt ----

function slideBasket(splitOnLeft, callback) {
  playSound('slide_basket');
  const basket = document.getElementById('basket');
  const belt = document.getElementById('belt-track');
  const beltW = belt.getBoundingClientRect().width;
  const bw = basket.offsetWidth || 60;
  const margin = beltW * 0.08;
  const leftPos = margin;
  const rightPos = beltW - bw - margin;

  const target = splitOnLeft ? rightPos : leftPos;

  basket.classList.remove('on-left', 'on-right');
  basket.style.transition = 'none';
  basket.style.left = (splitOnLeft ? leftPos : rightPos) + 'px';
  void document.body.offsetHeight;

  basket.style.transition = 'left 3s cubic-bezier(0.4, 0, 0.2, 1)';
  basket.style.left = target + 'px';

  const fallback = setTimeout(callback, 3500);
  const handler = () => {
    clearTimeout(fallback);
    basket.removeEventListener('transitionend', handler);
    callback();
  };
  basket.addEventListener('transitionend', handler);
}

// ---- Animation: dots fly from basket into big plate ----

function flyDotsToBigPlate(count, callback) {
  const basket = document.getElementById('basket');
  const bigContainer = document.getElementById('big-dots');
  const basketRect = basket.getBoundingClientRect();
  const bx = basketRect.left + basketRect.width / 2;
  const by = basketRect.top + basketRect.height / 2;

  for (let i = 0; i < count; i++) {
    const dot = document.createElement('div');
    dot.className = 'dot dot-split';
    bigContainer.appendChild(dot);
  }

  const newDots = bigContainer.querySelectorAll('.dot-split');
  const entries = [];
  for (const dot of newDots) {
    const r = dot.getBoundingClientRect();
    entries.push({
      dot,
      dx: bx - (r.left + r.width / 2),
      dy: by - (r.top + r.height / 2),
    });
  }

  for (const { dot, dx, dy } of entries) {
    dot.style.transition = 'none';
    dot.style.transform = `translate(${dx}px, ${dy}px)`;
  }
  void document.body.offsetHeight;

  entries.forEach(({ dot, dx, dy }, i) => {
    setTimeout(() => playSound('fly_dot'), i * 500);
    dot.style.transition = `transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) ${i * 500}ms`;
    dot.style.transform = '';
  });

  const maxDelay = (count - 1) * 500;
  setTimeout(callback, maxDelay + 700);
}

// ---- Blinking lights ----

let lightsContainer = null;

function createLights(colors) {
  removeLights();
  if (!colors) colors = ['red', 'blue'];

  const container = document.createElement('div');
  container.className = 'light-container';
  document.body.appendChild(container);

  const w = window.innerWidth;
  const h = window.innerHeight;
  const gap = 30;
  const m = 15;

  const positions = [];
  for (let x = m; x <= w - m; x += gap) positions.push({ x, y: m });
  for (let x = m; x <= w - m; x += gap) positions.push({ x, y: h - m });
  for (let y = gap + m; y < h - m; y += gap) positions.push({ x: m, y });
  for (let y = gap + m; y < h - m; y += gap) positions.push({ x: w - m, y });

  positions.forEach((pos, i) => {
    const color = colors[i % colors.length];
    const dot = document.createElement('div');
    dot.className = `light-dot ${color}`;
    dot.style.left = pos.x + 'px';
    dot.style.top = pos.y + 'px';
    dot.style.animationDelay = (i * 0.1) + 's';
    container.appendChild(dot);
  });

  lightsContainer = container;
}

function removeLights() {
  if (lightsContainer) {
    lightsContainer.remove();
    lightsContainer = null;
  }
}

function createParticles(cx, cy) {
  playSound('merge');
  const colors = ['#FFD700', '#FF6B6B', '#4CAF50', '#42A5F5', '#FF9800', '#E040FB', '#00BCD4', '#FF4081'];
  for (let i = 0; i < 30; i++) {
    const p = document.createElement('div');
    const c = colors[Math.floor(Math.random() * colors.length)];
    const s = 5 + Math.random() * 9;
    const angle = Math.random() * 360;
    const dist = 50 + Math.random() * 140;
    p.style.cssText = `position:fixed;pointer-events:none;z-index:10000;width:${s}px;height:${s}px;background:${c};border-radius:50%;left:${cx-s/2}px;top:${cy-s/2}px;`;
    document.body.appendChild(p);
    const tx = Math.cos(angle * Math.PI / 180) * dist;
    const ty = Math.sin(angle * Math.PI / 180) * dist;
    p.animate([
      { transform: 'translate(0,0) scale(1)', opacity: 1 },
      { transform: `translate(${tx}px,${ty}px) scale(0.3)`, opacity: 0 }
    ], { duration: 500 + Math.random() * 500, easing: 'ease-out', fill: 'forwards' })
    .onfinish = () => p.remove();
  }
}

// ---- Step 4: expression input ----

function startStep4() {
  state.animating = false;
  state.step4Active = true;
  stopBasketSway();
  state.step4Answer = '';

  document.getElementById('belt').style.display = 'none';
  document.getElementById('confirm-area').style.display = 'none';
  document.getElementById('step2-feedback').style.display = 'none';
  const expr = document.getElementById('expression');
  const parts = document.querySelectorAll('.num-part');
  parts.forEach(p => (p.style.pointerEvents = 'none'));

  expr.classList.add('expression-fade-out');

  setTimeout(() => {
    const made10 = 10;
    const leftover = state.splitNum - (10 - state.bigNum);
    const splitOnLeft = state.a === state.b
      ? state.clickedSide === 'left'
      : state.a < state.b;

    if (splitOnLeft) {
      parts[0].textContent = leftover;
      parts[1].textContent = made10;
    } else {
      parts[0].textContent = made10;
      parts[1].textContent = leftover;
    }

    const result = document.querySelector('.result');
    result.textContent = '?';
    result.classList.add('clickable');

    expr.classList.remove('expression-fade-out');
    expr.classList.add('expression-fade-in');

    setTimeout(() => {
      expr.classList.remove('expression-fade-in');
      document.getElementById('step4').style.display = '';
      playSound('reveal');
      startResultSway();
    }, 2000);
  }, 2300);
}

function onStep4Confirm() {
  document.getElementById('step4').style.display = 'none';
  hideNumpad();
  if (!state.step4Active) return;

  const answer = parseInt(state.step4Answer);
  if (isNaN(answer)) return;

  const total = state.bigNum + state.splitNum;
  if (answer === total) {
    startFinalCelebration();
  } else {
    startFinalFailure();
  }
}

function startFinalCelebration() {
  state.animating = true;
  createLights(['red', 'blue', 'yellow']);
  playSound('twinkle');
  setTimeout(() => {
    removeLights();
    playSound('celebrate');
    createFullScreenFireworks();
    setTimeout(() => {
      const fb = document.getElementById('step2-feedback');
      fb.style.display = '';
      fb.innerHTML = `<button id="next-btn">下一题 ➜</button>`;
      fb.style.color = '';
      document.getElementById('next-btn').addEventListener('click', () => { playSound('next_btn'); generateQuestion(); });
    }, 2000);
  }, 3000);
}

function startFinalFailure() {
  state.animating = true;
  createLights(['red', 'blue', 'yellow']);
  playSound('twinkle');
  setTimeout(() => {
    removeLights();
    playSound('fail');
    showFailureOverlay();
  }, 3000);
}

function createFullScreenFireworks() {
  const colors = ['#FFD700', '#FF6B6B', '#4CAF50', '#42A5F5', '#FF9800', '#E040FB', '#00BCD4', '#FF4081', '#FFD600'];
  for (let burst = 0; burst < 6; burst++) {
    setTimeout(() => {
      const cx = Math.random() * window.innerWidth;
      const cy = Math.random() * window.innerHeight * 0.6;
      for (let i = 0; i < 25; i++) {
        const p = document.createElement('div');
        const c = colors[Math.floor(Math.random() * colors.length)];
        const s = 4 + Math.random() * 7;
        const angle = Math.random() * 360;
        const dist = 50 + Math.random() * 150;
        p.style.cssText = `position:fixed;pointer-events:none;z-index:10000;width:${s}px;height:${s}px;background:${c};border-radius:50%;left:${cx-s/2}px;top:${cy-s/2}px;`;
        document.body.appendChild(p);
        const tx = Math.cos(angle * Math.PI / 180) * dist;
        const ty = Math.sin(angle * Math.PI / 180) * dist;
        p.animate([
          { transform: 'translate(0,0) scale(1)', opacity: 1 },
          { transform: `translate(${tx}px,${ty}px) scale(0.3)`, opacity: 0 }
        ], { duration: 800 + Math.random() * 800, easing: 'ease-out', fill: 'forwards' })
        .onfinish = () => p.remove();
      }
    }, burst * 500);
  }
}

// ----- Init -----

document.addEventListener('DOMContentLoaded', () => {
  generateQuestion();

  document.addEventListener('click', ensureAudio, { once: true, capture: true });
  document.addEventListener('touchstart', ensureAudio, { once: true, capture: true });

  document.getElementById('expression').addEventListener('click', e => {
    const target = e.target.closest('.num-part');
    if (target) onNumClick(parseInt(target.dataset.value));
  });

  document.getElementById('confirm-btn').addEventListener('click', onConfirm);
  document.getElementById('basket').addEventListener('click', toggleNumpad);

  document.querySelectorAll('.numpad-btn').forEach(btn => {
    if (btn.dataset.action === 'backspace') {
      btn.addEventListener('click', onNumpadBackspace);
    } else {
      btn.addEventListener('click', () => onNumpadClick(parseInt(btn.dataset.num)));
    }
  });

  document.getElementById('numpad').addEventListener('click', e => {
    if (e.target === e.currentTarget) hideNumpad();
  });

  document.querySelector('.result').addEventListener('click', () => {
    if (state.step4Active) {
      stopResultSway();
      showNumpad();
    }
  });

  document.getElementById('step4-confirm-btn').addEventListener('click', onStep4Confirm);
});
