const mascotBtn = document.querySelector("#mascot");
const mascotRing = document.querySelector("#mascot-ring");
const canvas = document.querySelector("#mascot-screen");
const statusLabel = document.querySelector("#mascot-status");
const petPill = document.querySelector("#hero-pet-pill");
const speechBubble = document.querySelector("#hero-speech-bubble");
const speechSpeaker = document.querySelector("#hero-speech-speaker");
const speechText = document.querySelector("#hero-speech-text");

const btnSwitch = document.querySelector("#toy-switch");
const btnPet = document.querySelector("#toy-pet");
const btnBlow = document.querySelector("#toy-blow");
const btnAi = document.querySelector("#toy-ai");
const btnSfx = document.querySelector("#toy-sfx-toggle");

// Zero-dependency Web Audio API tactile micro-SFX (lazy-initialized on click)
let sfxEnabled = true;
let audioCtx = null;
function playSfx(type) {
  if (!sfxEnabled) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  try {
    if (!audioCtx) audioCtx = new AC();
    if (audioCtx.state === "suspended") audioCtx.resume();
    const t = audioCtx.currentTime;
    const tone = (freq, start, dur, wave = "sine", vol = 0.08, endFreq = freq) => {
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = wave; o.frequency.setValueAtTime(freq, start);
      if (endFreq !== freq) o.frequency.exponentialRampToValueAtTime(endFreq, start + dur);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(vol, start + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      o.connect(g).connect(audioCtx.destination); o.start(start); o.stop(start + dur + 0.01);
    };
    if (type === "switch") { tone(520, t, 0.08, "triangle", 0.085, 620); tone(780, t + 0.065, 0.11, "sine", 0.08, 920); }
    else if (type === "pet") { [523, 659, 784, 1046].forEach((f, i) => tone(f, t + i * 0.045, 0.14, "sine", 0.055)); }
    else if (type === "blow") {
      const buf = audioCtx.createBuffer(1, Math.floor(audioCtx.sampleRate * 0.22), audioCtx.sampleRate);
      const data = buf.getChannelData(0); for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const src = audioCtx.createBufferSource(), flt = audioCtx.createBiquadFilter(), g = audioCtx.createGain();
      src.buffer = buf; flt.type = "bandpass"; flt.frequency.setValueAtTime(1400, t); flt.frequency.exponentialRampToValueAtTime(560, t + 0.2); flt.Q.value = 1.8;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.075, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      src.connect(flt).connect(g).connect(audioCtx.destination); src.start(t); tone(980, t + 0.02, 0.1, "sine", 0.03, 620);
    }
    else if (type === "ai-charge") { tone(880, t, 0.045, "square", 0.035, 1080); }
    else if (type === "ai-pop") { tone(660, t, 0.09, "sine", 0.07); tone(990, t + 0.075, 0.18, "triangle", 0.075, 1180); }
  } catch {}
}

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const ctx = canvas ? canvas.getContext("2d") : null;
const TAU = Math.PI * 2;
const CX = 233;
const CY = 233;

// Exact RGB565 -> RGB888 Hex conversion matching physical AMOLED firmware
const rgb565Cache = new Map();
function rgb565(c) {
  let hex = rgb565Cache.get(c);
  if (hex) return hex;
  const r = Math.round(((c >> 11) & 0x1f) * 255 / 31);
  const g = Math.round(((c >> 5) & 0x3f) * 255 / 63);
  const b = Math.round((c & 0x1f) * 255 / 31);
  hex = "#" + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
  rgb565Cache.set(c, hex);
  return hex;
}

function mix565(first, last, amount) {
  const a = clamp(amount, 0, 1);
  const mix = (x, y) => Math.trunc(x + (y - x) * a + 0.5);
  return (mix((first >> 11) & 31, (last >> 11) & 31) << 11) |
         (mix((first >> 5) & 63, (last >> 5) & 63) << 5) |
         mix(first & 31, last & 31);
}

// Firmware UI palette constants (NewApps.cpp / Apps.cpp / MascotFace.cpp)
const C_BLACK = 0x0000;
const C_WHITE = 0xffff;
const C_CREAM = 0xf7be;
const C_RIM = 0x2946;
const C_CYAN = 0x07ff;
const C_GOLD = 0xffe0;
const C_MINT = 0x57f0;
const C_VIOLET = 0x9b5f;
const C_DEEP_BG = 0x0843; // #080819
const C_CARD_BG = 0x18e6; // #191c31
const C_BADGE_RING = 0x3190;
const C_SWIPE_BAR = 0x3188;
const C_PUDDING_INK = 0x4186;
const C_PUDDING_GOLD = 0xff08;

const PAL_COOL = { outer: 0x0086, inner: 0x2335, light: 0xf7ff };
const PAL_WARM = { outer: 0x10a4, inner: 0x52a8, light: 0xffbc };
const PAL_CORAL = { outer: 0x2081, inner: 0x9165, light: 0xff5b };

// Low-level 466x466 Arduino_Canvas primitives
function fillScreen(c) {
  ctx.fillStyle = rgb565(c);
  ctx.fillRect(0, 0, 466, 466);
}

function fillRect(x, y, w, h, c) {
  ctx.fillStyle = rgb565(c);
  ctx.fillRect(Math.trunc(x), Math.trunc(y), Math.trunc(w), Math.trunc(h));
}

function fillRoundRect(x, y, w, h, r, c) {
  if (w <= 0 || h <= 0) return;
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.fillStyle = rgb565(c);
  ctx.beginPath();
  ctx.roundRect(Math.trunc(x), Math.trunc(y), Math.trunc(w), Math.trunc(h), rr);
  ctx.fill();
}

function drawRoundRect(x, y, w, h, r, c, lw = 1.5) {
  if (w <= 0 || h <= 0) return;
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.strokeStyle = rgb565(c);
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.roundRect(Math.trunc(x) + 0.5, Math.trunc(y) + 0.5, Math.trunc(w) - 1, Math.trunc(h) - 1, rr);
  ctx.stroke();
}

function fillCircle(x, y, r, c) {
  if (r <= 0) return;
  ctx.fillStyle = rgb565(c);
  ctx.beginPath();
  ctx.arc(Math.trunc(x), Math.trunc(y), r, 0, TAU);
  ctx.fill();
}

function drawCircle(x, y, r, c, lw = 1.4) {
  if (r <= 0) return;
  ctx.strokeStyle = rgb565(c);
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.arc(Math.trunc(x), Math.trunc(y), r, 0, TAU);
  ctx.stroke();
}

function fillTriangle(x0, y0, x1, y1, x2, y2, c) {
  ctx.fillStyle = rgb565(c);
  ctx.beginPath();
  ctx.moveTo(Math.trunc(x0), Math.trunc(y0));
  ctx.lineTo(Math.trunc(x1), Math.trunc(y1));
  ctx.lineTo(Math.trunc(x2), Math.trunc(y2));
  ctx.closePath();
  ctx.fill();
}

function drawLine(x0, y0, x1, y1, c, lw = 1.4) {
  ctx.strokeStyle = rgb565(c);
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.moveTo(Math.trunc(x0) + 0.5, Math.trunc(y0) + 0.5);
  ctx.lineTo(Math.trunc(x1) + 0.5, Math.trunc(y1) + 0.5);
  ctx.stroke();
}

function drawFastHLine(x, y, w, c) {
  ctx.fillStyle = rgb565(c);
  ctx.fillRect(Math.trunc(x), Math.trunc(y), Math.trunc(w), 1);
}

function drawFastVLine(x, y, h, c) {
  ctx.fillStyle = rgb565(c);
  ctx.fillRect(Math.trunc(x), Math.trunc(y), 1, Math.trunc(h));
}

const PETS = [
  {
    id: "shiba-astro",
    name: "星際柴犬",
    badge: "太空探索家",
    accent: "#38bdf8",
    darkBg: true,
    bg565: 0x0865,
    lines: [
      "汪！太空頭盔訊號滿格，今天想一起探索哪個宇宙冷知識？",
      "在國際太空站上，太空人一天可以看到十六次日出喔！",
    ],
  },
  {
    id: "mint-dino",
    name: "薄荷恐龍",
    badge: "元氣小恐龍",
    accent: "#10b981",
    darkBg: false,
    bg565: 0xcff7,
    lines: [
      "嗷嗚～我是薄荷恐龍，今天也要元氣滿滿一起挑戰體感遊戲！",
      "別怕難題！深呼吸一口氣，小恐龍陪你大步向前闖關！",
    ],
  },
  {
    id: "berry-mochi",
    name: "草莓麻糬貓",
    badge: "軟萌甜心",
    accent: "#f472b6",
    darkBg: false,
    bg565: 0xfd79,
    lines: [
      "喵嗚～摸摸我的頭就能補充今日份甜度，寫作業也不孤單喔！",
      "呼嚕呼嚕…休息十分鐘喝口水，我就在桌上乖乖陪著你～",
    ],
  },
  {
    id: "cloud-capy",
    name: "雲朵小水豚",
    badge: "療癒系大師",
    accent: "#38bdf8",
    darkBg: false,
    bg565: 0x867f,
    lines: [
      "慢慢來～頭頂的小橘子穩穩的，今天的一切都會很順利喔。",
      "深呼吸、放鬆肩膀，跟我一起看看天空飄過的軟綿綿白雲吧～",
    ],
  },
  {
    id: "pixel-sprite",
    name: "像素精靈",
    badge: "8-bit 街機魂",
    accent: "#22d3ee",
    darkBg: true,
    bg565: 0x0823,
    lines: [
      "BEEP! 8-bit 能量滿格！偵測到高能玩家，準備好闖關了嗎？",
      "載入今日任務：先專心完成作業，再來一場反應閃電對決！",
    ],
  },
  {
    id: "pudding",
    name: "布丁電鼠",
    badge: "人氣電力王",
    accent: "#f59e0b",
    darkBg: false,
    bg565: C_PUDDING_GOLD,
    lines: [
      "皮卡滋～電力 100%！輕輕摸我會放電撒嬌，隨時幫你加油打氣！",
      "發現好點子就像腦中閃過一道小閃電，快把它記下來吧！",
    ],
  },
  {
    id: "cyber-bot",
    name: "霓虹賽博機",
    badge: "未來領航員",
    accent: "#38bdf8",
    darkBg: true,
    bg565: 0x0843,
    lines: [
      "系統連線完成！聲波感測器已就緒，今天要啟動哪項任務？",
      "運算分析顯示：保持好奇心，就能解開宇宙中最酷的科技謎題！",
    ],
  },
];

// Interactive state
let petIndex = 0;
const lineCursor = new Array(PETS.length).fill(0);
let currentReply = "";

// Pointer tracking (normalized -1..1)
let targetLookX = 0;
let targetLookY = 0;
let lookX = 0;
let lookY = 0;

// Reaction, Glance Pill & Real AI Voice State Machine
// mode: 'idle' | 'pet' | 'blow' | 'ai-charge' | 'ai-listen' | 'ai-think' | 'ai-answer'
let mode = "idle";
let modeStart = 0;
let modeDuration = 0;
let switchAnimStart = -9999;
let bonkStart = -9999;
let sparkStart = -9999;
let glanceUntil = 0;

// Press-and-hold tracking on #mascot (real 0.6s hold-to-talk)
let pointerDownInfo = null;
let suppressNextClick = false;

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function ease(n) {
  return n * n * (3 - 2 * n);
}

function easeOutBack(t) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function setAura(state) {
  if (!mascotRing) return;
  if (!state) {
    mascotRing.removeAttribute("data-aura");
  } else {
    mascotRing.dataset.aura = state;
  }
}

function updatePetMeta() {
  const pet = PETS[petIndex];
  if (petPill) {
    petPill.innerHTML = `<span class="pet-pill-dot" style="background:${pet.accent}"></span><strong>${pet.name}</strong><span class="pet-pill-index">${petIndex + 1} / ${PETS.length}</span>`;
  }
  if (mascotBtn) {
    mascotBtn.dataset.pet = pet.id;
    mascotBtn.setAttribute("aria-label", `目前寵物：${pet.name}，點一下摸摸頭、點頂部看時間電量、長按喚醒 AI`);
  }
  if (statusLabel) {
    statusLabel.textContent = `已切換至 ${pet.name}`;
  }
}

function hideSpeechBubble() {
  if (!speechBubble) return;
  speechBubble.hidden = true;
  speechBubble.classList.remove("is-visible");
}

function nextPersonaReply(pet) {
  const idx = lineCursor[petIndex] % pet.lines.length;
  lineCursor[petIndex] += 1;
  return pet.lines[idx];
}

function triggerSwitch(now = performance.now()) {
  playSfx("switch");
  petIndex = (petIndex + 1) % PETS.length;
  switchAnimStart = now;
  mode = "idle";
  glanceUntil = 0;
  hideSpeechBubble();
  updatePetMeta();
  setAura("mint");
  setTimeout(() => {
    if (mode === "idle") setAura("");
  }, 520);
  if (mascotBtn) {
    mascotBtn.classList.remove("is-popping");
    void mascotBtn.offsetWidth;
    mascotBtn.classList.add("is-popping");
  }
  if (reducedMotion.matches) drawFrame(performance.now());
}

function triggerPet(now = performance.now(), withBonk = true) {
  playSfx("pet");
  hideSpeechBubble();
  mode = "pet";
  modeStart = now;
  modeDuration = 2200;
  if (withBonk) bonkStart = now;
  sparkStart = now;
  setAura("mint");
  if (statusLabel) statusLabel.textContent = `摸了摸 ${PETS[petIndex].name} 的頭，開心地冒出愛心！`;
  if (reducedMotion.matches) drawFrame(performance.now());
}

function triggerBlow(now = performance.now()) {
  playSfx("blow");
  hideSpeechBubble();
  mode = "blow";
  modeStart = now;
  modeDuration = 1800;
  setAura("indigo");
  if (statusLabel) statusLabel.textContent = `對著 ${PETS[petIndex].name} 吹氣，牠瞇起眼睛躲風！`;
  if (reducedMotion.matches) drawFrame(performance.now());
}

function triggerGlance(now = performance.now()) {
  playSfx("switch");
  glanceUntil = now + 3000;
  if (statusLabel) statusLabel.textContent = "已顯示頂部即時時間與電量狀態膠囊（3 秒後自動隱藏）";
  if (reducedMotion.matches) drawFrame(performance.now());
}

function startAiListen(now = performance.now()) {
  playSfx("ai-charge");
  hideSpeechBubble();
  glanceUntil = 0;
  mode = "ai-listen";
  modeStart = now;
  modeDuration = 1200;
  setAura("cyan");
  if (statusLabel) statusLabel.textContent = `${PETS[petIndex].name} 正在聆聽語音…`;
  if (reducedMotion.matches) drawFrame(performance.now());
}

function startAiThink(now = performance.now()) {
  mode = "ai-think";
  modeStart = now;
  modeDuration = 1400;
  setAura("cyan");
  if (statusLabel) statusLabel.textContent = `${PETS[petIndex].name} 正在思考中…`;
  if (reducedMotion.matches) drawFrame(performance.now());
}

function startAiAnswer(now = performance.now()) {
  const pet = PETS[petIndex];
  currentReply = nextPersonaReply(pet);
  mode = "ai-answer";
  modeStart = now;
  modeDuration = 4500;
  setAura("mint");
  playSfx("ai-pop");
  // Keep external speech bubble cleanly hidden when in-screen Answering card is shown
  hideSpeechBubble();
  if (speechSpeaker) speechSpeaker.textContent = pet.name;
  if (speechText) speechText.textContent = currentReply;
  if (statusLabel) statusLabel.textContent = `${pet.name}回覆：${currentReply}`;
  if (reducedMotion.matches) drawFrame(performance.now());
}

function triggerAi(now = performance.now()) {
  playSfx("ai-charge");
  hideSpeechBubble();
  glanceUntil = 0;
  mode = "ai-charge";
  modeStart = now;
  modeDuration = 600; // exact 0.6s 36-dot Cyan charge arc
  setAura("cyan");
  if (statusLabel) statusLabel.textContent = `${PETS[petIndex].name} 正在長按 0.6 秒喚醒 AI…`;
  if (reducedMotion.matches) {
    startAiAnswer(now);
  }
}

// Exact blink closure curve from MascotFace.cpp (lines 146-155)
function closure(t) {
  if (reducedMotion.matches) return 0;
  const times = [1900, 5480, 8990, 9270, 13200];
  const cycle = Math.trunc(t) % 15200;
  for (const start of times) {
    if (cycle < start || cycle >= start + 218) continue;
    const elapsed = cycle - start;
    return elapsed < 80 ? ease(elapsed / 80) : 1 - ease((elapsed - 80) / 138);
  }
  return 0;
}

// ==========================================
// Firmware Primitives from MascotFace.cpp
// ==========================================

function puddingBolt(x, y, color) {
  fillTriangle(x - 3, y - 13, x - 11, y + 3, x + 8, y - 1, color);
  fillTriangle(x - 6, y + 1, x + 11, y - 3, x + 1, y + 13, color);
}

function drawHeart565(x, y, color, scale = 1) {
  const r = 5 * scale;
  fillCircle(x - 4 * scale, y, r, color);
  fillCircle(x + 4 * scale, y, r, color);
  fillTriangle(x - 9 * scale, y + scale, x + 9 * scale, y + scale, x, y + 12 * scale, color);
  if (scale >= 2) {
    fillCircle(x - 5 * scale, y - 2, 2, C_WHITE);
  }
}

function drawSquintEye565(x, y, right, palette, puddingBg) {
  const dir = right ? -1 : 1; // left eye '>', right eye '<'
  const halfW = 32;
  const halfH = 25;
  const chevron = (thickness, col) => {
    const halfT = Math.trunc(thickness / 2);
    for (let s = -halfT; s <= halfT; ++s) {
      drawLine(x - dir * halfW, y - halfH + s, x + dir * halfW, y + s, col, 1.2);
      drawLine(x + dir * halfW, y + s, x - dir * halfW, y + halfH + s, col, 1.2);
    }
  };
  if (puddingBg) {
    chevron(8, C_PUDDING_INK);
  } else {
    chevron(15, palette.outer);
    chevron(10, palette.inner);
    chevron(5, C_WHITE);
  }
}

function drawPurrOverlay565(age, bg, palette, darkBg) {
  if (age >= 2200) return;
  const p = age / 2200;
  const fade = p < 0.15 ? p / 0.15 : (p > 0.72 ? (1 - p) / 0.28 : 1);
  const haloCol = mix565(bg, darkBg ? palette.inner : 0xffe8, 0.55 * fade);
  const heartCol = mix565(bg, 0xf8b2, fade);
  const pulseR = 14 + Math.trunc(5 * Math.sin(age * 0.014));
  drawCircle(92, 260, pulseR, haloCol, 2);
  drawCircle(374, 260, pulseR, haloCol, 2);
  for (let i = 0; i < 3; ++i) {
    const hp = (p * 1.4 + i * 0.33) % 1;
    const hx = 233 + (i - 1) * 64 + Math.trunc(8 * Math.sin(hp * TAU));
    const hy = 172 - Math.trunc(46 * hp);
    drawHeart565(hx, hy, heartCol, 1);
  }
  // Extra celebratory floating hearts right after tap
  if (age < 900) {
    const hy = 164 - Math.trunc(age / 24);
    drawHeart565(233, hy - 6, 0xf8b2, 2);
    drawHeart565(193, hy + 8, 0xe92e, 1);
    drawHeart565(273, hy + 8, 0xe92e, 1);
  }
}

function drawBlowWind565(age, windDir, palette, lightBg) {
  if (age >= 1800) return;
  const p = age / 1800;
  const fade = p < 0.12 ? p / 0.12 : (p > 0.74 ? (1 - p) / 0.26 : 1);
  const bg = lightBg ? C_PUDDING_GOLD : C_BLACK;
  const streakGlow = mix565(bg, lightBg ? 0xfe88 : palette.inner, fade);
  const streakCore = mix565(bg, C_WHITE, fade);
  const leafCol = mix565(bg, lightBg ? 0x6f4c : 0x7ff9, fade);
  const dir = windDir < 0 ? -1 : 1;

  const streakY = [128, 158, 192, 240, 274, 302];
  for (let i = 0; i < 6; ++i) {
    const phase = (p * 1.85 + i * 0.21) % 1;
    const x = dir > 0 ? (44 + Math.trunc(350 * phase)) : (422 - Math.trunc(350 * phase));
    const y = streakY[i] + Math.trunc(8 * Math.sin(phase * TAU + i));
    const len = 38 + (i % 3) * 16;
    fillRoundRect(x - Math.trunc(len / 2), y - 3, len, 6, 3, streakGlow);
    fillRoundRect(x - Math.trunc(len / 2) + 4, y - 1, len - 8, 2, 1, streakCore);
  }

  const particleY = [124, 146, 170, 198, 222, 248, 268, 286, 298, 308];
  for (let i = 0; i < 10; ++i) {
    const phase = (p * 2.1 + i * 0.14) % 1;
    const x = dir > 0 ? (34 + Math.trunc(398 * phase)) : (432 - Math.trunc(398 * phase));
    const y = particleY[i] + Math.trunc(10 * Math.sin(phase * TAU + i * 1.3));
    if (i % 2 === 0) {
      const r = 4 + (i % 3);
      drawCircle(x, y, r, streakCore, 1.4);
      fillCircle(x - 1, y - 1, 2, streakGlow);
    } else {
      fillRoundRect(x - 6, y - 3, 12, 6, 3, leafCol);
      fillCircle(x + dir * 2, y, 2, streakCore);
    }
  }
}

// Exact drawThinkingOverlay from MascotFace.cpp (lines 464-499)
function drawThinkingOverlay(t, lightBg) {
  const bob = Math.sin(TAU * (t % 1800) / 1800);
  const cloudFill = lightBg ? C_WHITE : 0x2129;
  const cloudEdge = lightBg ? 0x4a5f : C_CYAN;
  const dotCol = lightBg ? 0x4a5f : C_MINT;
  const dotDim = lightBg ? 0xbdf7 : 0x39e7;

  // Two small rising bubbles leading from the pet's forehead to the thought cloud.
  const b1y = 172 + Math.trunc(bob * 2);
  const b2y = 154 + Math.trunc(bob * 3);
  fillCircle(304, b1y, 5, cloudFill);
  drawCircle(304, b1y, 5, cloudEdge, 1.5);
  fillCircle(320, b2y, 8, cloudFill);
  drawCircle(320, b2y, 8, cloudEdge, 1.5);

  // Cute puffy thought cloud at upper-right.
  const cx = 354;
  const cy = 122 + Math.trunc(bob * 4);
  fillCircle(cx - 22, cy + 4, 15, cloudFill);
  fillCircle(cx + 22, cy + 4, 15, cloudFill);
  fillCircle(cx - 10, cy - 8, 17, cloudFill);
  fillCircle(cx + 12, cy - 6, 16, cloudFill);
  drawCircle(cx - 22, cy + 4, 15, cloudEdge, 1.5);
  drawCircle(cx + 22, cy + 4, 15, cloudEdge, 1.5);
  drawCircle(cx - 10, cy - 8, 17, cloudEdge, 1.5);
  drawCircle(cx + 12, cy - 6, 16, cloudEdge, 1.5);
  fillRoundRect(cx - 21, cy - 9, 43, 25, 10, cloudFill);

  // Three animated bouncing "..." dots inside the thought cloud.
  const activeDot = Math.trunc(t / 240) % 3;
  for (let i = 0; i < 3; ++i) {
    const dx = cx - 14 + i * 14;
    const dy = cy + 2 + (i === activeDot ? -4 : 1);
    fillCircle(dx, dy, i === activeDot ? 4 : 3, i === activeDot ? dotCol : dotDim);
  }
}

// ==========================================
// 7 Pixel-Accurate Full-Face Pets (MascotFace.cpp)
// ==========================================

// Style 9: BerryMochi (草莓麻糬貓) — lines 518-597
function drawBerryMochi(look, eyeY, blink, happy, t, squish, blowing, purring) {
  const Bg = 0xfd79;
  const EarOuter = 0xe3d1;
  const EarInner = 0xb9ca;
  const EyeInk = 0x3885;
  const Cheek = 0xfb54;
  fillScreen(Bg);

  const earPerk = purring ? Math.trunc(4 * Math.sin(t * 0.02)) : 0;
  const earSway = Math.trunc(squish / 2);
  for (const side of [-1, 1]) {
    const bx = 233 + side * 102;
    fillTriangle(bx - side * 56, 134, bx + side * 44, 134, bx + side * 12, 48 + earPerk + earSway, EarOuter);
    fillTriangle(bx - side * 34, 126, bx + side * 28, 126, bx + side * 10, 72 + earPerk + earSway, EarInner);
  }

  // Soft rosy cheeks (puff up when blowing!)
  const cheekR = blowing ? 42 : 30;
  fillRoundRect(74 - Math.trunc((cheekR - 30) / 2), 248 + Math.trunc(squish / 2), cheekR * 2, 42, 21, Cheek);
  fillRoundRect(392 - cheekR * 2 + Math.trunc((cheekR - 30) / 2), 248 + Math.trunc(squish / 2), cheekR * 2, 42, 21, Cheek);

  const ey = eyeY + squish;
  for (const side of [-1, 1]) {
    const ex = 233 + side * 90 + look;
    if (blowing) {
      drawSquintEye565(ex, ey, side > 0, PAL_CORAL, true);
    } else if (happy || blink < 0.22) {
      const dy = happy ? -16 : 6;
      for (let s = 0; s < 7; ++s) {
        drawLine(ex - 28, ey + s, ex, ey + dy + s, EyeInk, 1.2);
        drawLine(ex, ey + dy + s, ex + 28, ey + s, EyeInk, 1.2);
      }
    } else {
      const eh = 14 + Math.trunc(68 * blink) - squish;
      const h = eh < 14 ? 14 : eh;
      fillRoundRect(ex - 34, ey - Math.trunc(h / 2), 68, h, h < 68 ? Math.trunc(h / 2) : 34, EyeInk);
      if (blink > 0.5) {
        fillCircle(ex - 10, ey - Math.trunc(h / 5), 11, C_WHITE);
        fillCircle(ex + 12, ey + Math.trunc(h / 6), 5, C_WHITE);
      }
    }
  }

  // Cute pink nose & 'w' cat mouth
  const my = 256 + squish;
  fillTriangle(225, my - 8, 241, my - 8, 233, my + 2, EarInner);
  if (blowing) {
    drawCircle(233, my + 22, 9, EyeInk, 2);
  } else if (happy) {
    fillRoundRect(212, my + 12, 42, 24, 12, EyeInk);
    fillRoundRect(221, my + 24, 24, 9, 4, Cheek);
  } else {
    for (const side of [-1, 1]) {
      for (let s = 0; s < 4; ++s) {
        drawLine(233, my + 4 + s, 233 + side * 14, my + 18 + s, EyeInk, 1.2);
        drawLine(233 + side * 14, my + 18 + s, 233 + side * 28, my + 8 + s, EyeInk, 1.2);
      }
    }
  }
}

// Style 10: CyberBot (霓虹賽博機) — lines 600-675
function drawCyberBot(look, eyeY, blink, happy, t, level, squish, blowing) {
  const Bg = 0x0843;
  const Grid = 0x1107;
  const Glow = 0x0453;
  const Cyan = 0x07ff;
  const Glass = 0x0083;
  fillScreen(Bg);

  for (let gx = 53; gx < 466; gx += 45) drawFastVLine(gx, 0, 466, Grid);
  for (let gy = 53; gy < 466; gy += 45) drawFastHLine(0, gy, 466, Grid);

  // Top & bottom cyber HUD accents
  fillRoundRect(168, 72, 130, 8, 4, Glow);
  fillRoundRect(198, 74, 70, 4, 2, Cyan);
  fillRoundRect(156, 356, 154, 6, 3, Glow);

  // Holographic rounded visor
  const vy = 128 + Math.trunc(squish / 2);
  fillRoundRect(58, vy - 4, 350, 176, 44, Glow);
  drawRoundRect(61, vy - 1, 344, 170, 41, Cyan, 2);
  fillRoundRect(64, vy + 2, 338, 164, 38, Glass);

  // Reactive side energy bars flanking the visor
  const Bars = 7;
  for (const side of [-1, 1]) {
    const bx = side < 0 ? 30 : 418;
    const wave = 0.5 + 0.5 * Math.sin(t * 0.007 + (side > 0 ? 1.2 : 0));
    const energy = 0.18 + (level + 0.22 * wave) * 0.95;
    for (let b = 0; b < Bars; ++b) {
      const threshold = (b + 1) / Bars;
      const by = 278 - b * 20;
      const col = energy >= threshold ? (b >= 5 ? 0xf9a9 : Cyan) : Grid;
      fillRoundRect(bx, by, 18, 12, 3, col);
    }
  }

  const ey = eyeY + squish;
  const ledPal = { outer: Glow, inner: 0x05ff, light: Cyan };

  for (const side of [-1, 1]) {
    const ex = 233 + side * 78 + Math.trunc((look * 3) / 4);
    if (blowing) {
      drawSquintEye565(ex, ey, side > 0, ledPal, false);
    } else if (happy) {
      for (let s = -4; s <= 4; ++s) {
        const col = (s >= -2 && s <= 2) ? C_WHITE : Cyan;
        drawLine(ex - 28, ey + 10 + s, ex, ey - 16 + s, col, 1.2);
        drawLine(ex, ey - 16 + s, ex + 28, ey + 10 + s, col, 1.2);
      }
    } else if (blink < 0.22) {
      fillRoundRect(ex - 28, ey - 4, 56, 8, 4, Glow);
      fillRoundRect(ex - 24, ey - 2, 48, 4, 2, Cyan);
    } else {
      const eh = 16 + Math.trunc(56 * blink);
      fillRoundRect(ex - 30, ey - Math.trunc(eh / 2), 60, eh, 12, Cyan);
      fillRoundRect(ex - 24, ey - Math.trunc(eh / 2) + 5, 48, eh - 10, 8, C_WHITE);
      for (let sy = ey - Math.trunc(eh / 2) + 10; sy < ey + Math.trunc(eh / 2) - 6; sy += 10) {
        drawFastHLine(ex - 30, sy, 60, Glass);
      }
    }
  }
}

// Style 11: CloudCapy (雲朵小水豚) — lines 678-775
function drawCloudCapy(look, eyeY, blink, happy, t, tilt, squish, bonkAge, blowing) {
  const Sky = 0x867f;
  const Fur = 0xc4ea;
  const Ear = 0x9b46;
  const Snout = 0xde94;
  const Ink = 0x3924;
  const Orange = 0xfca0;
  const Leaf = 0x3e66;
  fillScreen(Sky);

  // Two gentle drifting fluffy clouds in the sky
  const drift = Math.trunc(12 * Math.sin(((t % 6000) / 6000) * TAU));
  fillCircle(74 + drift, 94, 22, C_WHITE);
  fillCircle(96 + drift, 88, 26, C_WHITE);
  fillCircle(118 + drift, 96, 20, C_WHITE);
  fillCircle(358 - drift, 102, 20, C_WHITE);
  fillCircle(380 - drift, 96, 25, C_WHITE);
  fillCircle(400 - drift, 104, 18, C_WHITE);

  // Rounded capybara ears on upper sides
  fillCircle(104, 168 + Math.trunc(squish / 2), 30, Ear);
  fillCircle(362, 168 + Math.trunc(squish / 2), 30, Ear);
  fillCircle(104, 170 + Math.trunc(squish / 2), 16, Fur);
  fillCircle(362, 170 + Math.trunc(squish / 2), 16, Fur);

  // Warm creamy-brown capybara face dome & lighter cream snout
  fillRoundRect(68, 132 + squish, 330, 268, 128, Fur);
  fillRoundRect(142, 236 + squish, 182, 104, 48, Snout);

  // Bright tangerine orange sitting on top of capybara's head
  let bounce = 0;
  if (bonkAge < 650) bounce = Math.sin((bonkAge / 650) * Math.PI) * 28;
  const blowLean = blowing ? 18 : 0;
  const ox = 233 + Math.trunc(tilt * 26) + blowLean + Math.trunc(look / 4);
  const oy = 104 + squish - Math.trunc(bounce);
  fillCircle(ox, oy, 30, Orange);
  fillCircle(ox - 10, oy - 10, 7, 0xfe6b);
  fillRect(ox - 2, oy - 37, 4, 9, Ear);
  fillTriangle(ox + 2, oy - 35, ox + 22, oy - 44, ox + 14, oy - 26, Leaf);

  const ey = eyeY + 4 + squish;
  for (const side of [-1, 1]) {
    const ex = 233 + side * 78 + Math.trunc((look * 2) / 3);
    if (blowing) {
      drawSquintEye565(ex, ey, side > 0, PAL_WARM, true);
    } else if (happy) {
      for (let s = 0; s < 6; ++s) {
        drawLine(ex - 22, ey + s, ex, ey - 10 + s, Ink, 1.2);
        drawLine(ex, ey - 10 + s, ex + 22, ey + s, Ink, 1.2);
      }
    } else if (blink < 0.25) {
      fillRoundRect(ex - 24, ey - 3, 48, 6, 3, Ink);
    } else {
      // Iconic chill half-lidded capybara eyes
      fillRoundRect(ex - 26, ey - 10, 52, 22, 11, Ink);
      fillRect(ex - 28, ey - 18, 56, 12, Fur);
      fillRoundRect(ex - 28, ey - 9, 56, 5, 2, Ink);
      fillCircle(ex - 8, ey + 2, 4, C_WHITE);
    }
  }

  // Wide capybara snout nostrils & chill mouth
  const ny = 266 + squish;
  fillRoundRect(198, ny - 6, 18, 11, 5, Ink);
  fillRoundRect(250, ny - 6, 18, 11, 5, Ink);
  if (blowing) {
    drawCircle(233, ny + 30, 9, Ink, 2);
  } else {
    fillRect(231, ny + 10, 4, 18, Ink);
    for (let s = 0; s < 4; ++s) {
      drawLine(233, ny + 26 + s, 212, ny + 36 + s, Ink, 1.2);
      drawLine(233, ny + 26 + s, 254, ny + 36 + s, Ink, 1.2);
    }
  }
}

// Style 12: ShibaAstro (星際柴犬) — lines 778-869
function drawShibaAstro(look, eyeY, blink, happy, t, squish, blowing) {
  const SpaceBg = 0x0865;
  const Fur = 0xf5a6;
  const Cream = 0xff9c;
  const EarIn = 0xfc94;
  const Ink = 0x2924;
  const Visor = 0x47ff;
  const Blush = 0xfb33;
  const shibaWarm = { outer: 0xf5a6, inner: 0x2924, light: 0xffff };

  fillScreen(SpaceBg);
  const sx = [76, 392, 118, 352, 66, 404, 152, 318];
  const sy = [112, 108, 72, 74, 340, 336, 392, 388];
  for (let i = 0; i < 8; ++i) {
    const bright = ((Math.trunc(t / 280) + i) % 3) === 0;
    fillCircle(sx[i], sy[i], bright ? 3 : 2, bright ? 0xffe0 : 0x8e7f);
  }

  drawCircle(233, 233, 206, 0x1a94, 1.5);
  drawCircle(233, 233, 204, Visor, 2.2);

  const earTwitch = Math.trunc(5 * Math.sin(TAU * (t % 2400) / 2400));
  const hy = 236 + squish;
  fillTriangle(116, hy - 54, 174, hy - 86, 134 + earTwitch, hy - 148, Fur);
  fillTriangle(128, hy - 64, 162, hy - 84, 138 + earTwitch, hy - 128, EarIn);
  fillTriangle(350, hy - 54, 292, hy - 86, 332 - earTwitch, hy - 148, Fur);
  fillTriangle(338, hy - 64, 304, hy - 84, 328 - earTwitch, hy - 128, EarIn);

  fillCircle(233, hy, 128, Fur);
  fillCircle(176, hy + 42, 68, Cream);
  fillCircle(290, hy + 42, 68, Cream);
  fillRoundRect(160, hy + 18, 146, 86, 42, Cream);
  fillCircle(176 + Math.trunc(look / 3), eyeY - 40, 12, Cream);
  fillCircle(290 + Math.trunc(look / 3), eyeY - 40, 12, Cream);

  fillCircle(132, hy + 38, 17, Blush);
  fillCircle(334, hy + 38, 17, Blush);

  for (const side of [-1, 1]) {
    const ex = 233 + side * 62 + look;
    const ey = eyeY;
    if (blowing) {
      drawSquintEye565(ex, ey, side > 0, shibaWarm, true);
    } else if (happy) {
      for (let s = 0; s < 5; ++s) {
        drawLine(ex - 20, ey + 6 + s, ex, ey - 10 + s, Ink, 1.2);
        drawLine(ex, ey - 10 + s, ex + 20, ey + 6 + s, Ink, 1.2);
      }
    } else if (blink < 0.25) {
      fillRoundRect(ex - 20, ey - 2, 40, 6, 3, Ink);
    } else {
      const eh = Math.trunc(8 + 38 * blink);
      fillRoundRect(ex - 19, ey - Math.trunc(eh / 2), 38, eh, 16, Ink);
      fillCircle(ex - 6, ey - Math.trunc(eh / 4), 6, C_WHITE);
      fillCircle(ex + 7, ey + Math.trunc(eh / 5), 3, C_WHITE);
    }
  }

  const ny = hy + 34;
  fillRoundRect(221, ny - 9, 24, 16, 7, Ink);
  fillCircle(228, ny - 4, 3, C_WHITE);
  if (blowing) {
    drawCircle(233, ny + 24, 9, Ink, 2);
  } else {
    drawCircle(220, ny + 18, 12, Ink, 2);
    drawCircle(246, ny + 18, 12, Ink, 2);
    fillRect(204, ny + 4, 58, 14, Cream);
    fillRoundRect(221, ny - 9, 24, 16, 7, Ink);
    fillCircle(228, ny - 4, 3, C_WHITE);
  }

  // Helmet glass glint dots
  for (let i = 0; i < 6; ++i) {
    const a = -2.35 + i * 0.08;
    fillCircle(233 + Math.trunc(186 * Math.cos(a)), 233 + Math.trunc(186 * Math.sin(a)), 4, 0xdfff);
  }
}

// Style 13: MintDino (薄荷恐龍) — lines 872-944
function drawMintDino(look, eyeY, blink, happy, t, squish, blowing) {
  const Bg = 0xcff7;
  const Dino = 0x6f74;
  const Belly = 0xeff9;
  const Spike = 0xfb8e;
  const Ink = 0x1a26;
  const Blush = 0xfc96;
  const dinoWarm = { outer: 0x6f74, inner: 0x1a26, light: 0xffff };

  fillScreen(Bg);
  const bob = Math.trunc(4 * Math.sin(TAU * (t % 2200) / 2200));
  const hy = 248 + squish + bob;

  fillCircle(178, hy - 126, 26, Spike);
  fillCircle(233, hy - 140, 30, Spike);
  fillCircle(288, hy - 126, 26, Spike);

  fillRoundRect(82, hy - 118, 302, 246, 118, Dino);
  fillRoundRect(128, hy + 10, 210, 108, 52, Belly);

  fillCircle(126, hy + 26, 19, Blush);
  fillCircle(340, hy + 26, 19, Blush);
  fillCircle(142, hy + 12, 3, 0x456b);
  fillCircle(152, hy + 18, 3, 0x456b);
  fillCircle(324, hy + 12, 3, 0x456b);
  fillCircle(314, hy + 18, 3, 0x456b);

  for (const side of [-1, 1]) {
    const ex = 233 + side * 66 + look;
    const ey = eyeY - 4 + bob;
    if (blowing) {
      drawSquintEye565(ex, ey, side > 0, dinoWarm, true);
    } else if (happy) {
      for (let s = 0; s < 5; ++s) {
        drawLine(ex - 22, ey + 6 + s, ex, ey - 12 + s, Ink, 1.2);
        drawLine(ex, ey - 12 + s, ex + 22, ey + 6 + s, Ink, 1.2);
      }
    } else if (blink < 0.25) {
      fillRoundRect(ex - 22, ey - 3, 44, 6, 3, Ink);
    } else {
      const eh = Math.trunc(8 + 44 * blink);
      fillRoundRect(ex - 22, ey - Math.trunc(eh / 2), 44, eh, 18, Ink);
      fillCircle(ex - 8, ey - Math.trunc(eh / 4), 7, C_WHITE);
      fillCircle(ex + 8, ey + Math.trunc(eh / 5), 4, C_WHITE);
    }
  }

  const my = hy + 36;
  fillCircle(216, my - 16, 4, Ink);
  fillCircle(250, my - 16, 4, Ink);
  if (blowing) {
    drawCircle(233, my + 16, 10, Ink, 2);
  } else {
    fillRoundRect(193, my + 4, 80, 22, 11, Ink);
    fillRect(193, my + 2, 80, 10, Belly);
    fillTriangle(248, my + 12, 260, my + 12, 254, my + 24, C_WHITE);
  }
}

// Style 14: PixelSprite (像素精靈) — lines 947-1020
function drawPixelSprite(look, eyeY, blink, happy, t, squish, blowing) {
  const Bg = 0x0823;
  const Scan = 0x10a5;
  const NeonC = 0x07ff;
  const NeonM = 0xf81f;
  const NeonY = 0xffe0;
  const Glow = 0x1950;

  fillScreen(Bg);
  for (let y = 24; y < 442; y += 16) {
    drawFastHLine(24, y, 418, Scan);
  }

  drawCircle(233, 233, 206, Glow, 1.5);
  const p = 12;
  const px = Math.trunc(look / 6) * 6;
  const py = eyeY - 12 + squish;

  const bob = (Math.trunc(t / 320) % 2) ? -6 : 6;
  fillRect(92, 116 + bob, 10, 10, NeonY);
  fillRect(82, 126 + bob, 30, 10, NeonY);
  fillRect(92, 136 + bob, 10, 10, NeonY);
  fillRect(362, 116 - bob, 10, 10, NeonM);
  fillRect(352, 126 - bob, 30, 10, NeonM);
  fillRect(362, 136 - bob, 10, 10, NeonM);

  fillRect(94 + px, py + 58, 36, 12, NeonM);
  fillRect(336 + px, py + 58, 36, 12, NeonM);

  for (const side of [-1, 1]) {
    const ex = 233 + side * 72 + px;
    if (blowing) {
      fillRect(ex - 18, py - 6, 36, p, NeonC);
      fillRect(ex - 6, py - 18, p, p, NeonC);
    } else if (happy) {
      fillRect(ex - 24, py + 4, p, p, NeonC);
      fillRect(ex - 12, py - 8, 24, p, NeonC);
      fillRect(ex + 12, py + 4, p, p, NeonC);
    } else if (blink < 0.25) {
      fillRect(ex - 24, py, 48, p, NeonC);
    } else {
      fillRect(ex - 18, py - 24, 36, 48, NeonC);
      fillRect(ex - 12, py - 18, 12, 12, C_WHITE);
    }
  }

  const my = py + 64;
  if (blowing) {
    fillRect(221 + Math.trunc(px / 2), my, 24, 24, NeonC);
    fillRect(227 + Math.trunc(px / 2), my + 6, 12, 12, Bg);
  } else if (happy) {
    fillRect(197 + Math.trunc(px / 2), my, 12, 12, NeonC);
    fillRect(209 + Math.trunc(px / 2), my + 12, 48, 12, NeonC);
    fillRect(257 + Math.trunc(px / 2), my, 12, 12, NeonC);
  } else {
    fillRect(209 + Math.trunc(px / 2), my + 8, 48, 10, NeonC);
  }
}

// Pudding (布丁電鼠) — lines 1022-1117
function drawPudding(look, eyeY, blink, happy, sparkAge, heartAge, blowing) {
  const Caramel = 0xbba7;
  const Cheek = 0xfd2c;
  fillScreen(C_PUDDING_GOLD);
  fillRoundRect(48, 233, 96, 72, 34, Cheek);
  fillRoundRect(322, 233, 96, 72, 34, Cheek);
  puddingBolt(96, 269, 0xea84);
  puddingBolt(370, 269, 0xea84);

  for (const side of [-1, 1]) {
    const x = 233 + side * 95 + look;
    if (blowing) {
      drawSquintEye565(x, eyeY, side > 0, PAL_WARM, true);
    } else if (happy || blink < 0.22) {
      const dy = happy ? -12 : 4;
      for (let i = 0; i < 6; ++i) {
        drawLine(x - 23, eyeY + i, x, eyeY + dy + i, C_PUDDING_INK, 1.2);
        drawLine(x, eyeY + dy + i, x + 23, eyeY + i, C_PUDDING_INK, 1.2);
      }
    } else {
      const height = 12 + Math.trunc(65 * blink);
      fillRoundRect(x - 36, eyeY - Math.trunc(height / 2), 72, height, height < 72 ? Math.trunc(height / 2) : 35, C_PUDDING_INK);
      if (blink > 0.52) {
        fillCircle(x - 8, eyeY - Math.trunc(height / 5), 9, C_WHITE);
        fillCircle(x + 10, eyeY + Math.trunc(height / 6), 4, 0xff79);
      }
    }
    if (sparkAge < 680) {
      const reach = 22 + Math.trunc(sparkAge / 24);
      puddingBolt(233 + side * (124 + reach), 253 - Math.trunc(sparkAge / 33), 0xec07);
      fillCircle(233 + side * (119 + reach), 276 + Math.trunc(sparkAge / 44), 3, C_WHITE);
    }
  }
  if (heartAge < 850) {
    const y = 158 - Math.trunc(heartAge / 28);
    for (const side of [-1, 1]) {
      drawHeart565(233 + side * 20, y, 0xe92e, 1);
    }
  }
  fillRoundRect(225, 239, 16, 11, 5, Caramel);
  if (blowing) {
    drawCircle(233, 282, 8, C_PUDDING_INK, 2);
  } else if (happy) {
    fillRoundRect(214, 275, 38, 25, 12, C_PUDDING_INK);
    fillRoundRect(223, 288, 20, 9, 4, 0xfc70);
  } else {
    for (const side of [-1, 1]) {
      let previous = 270;
      for (let x = 1; x <= 43; ++x) {
        const y = 270 + Math.trunc(13 * Math.sin(Math.PI * x / 43));
        for (let stroke = 0; stroke < 4; ++stroke) {
          drawLine(233 + side * (x - 1), previous + stroke, 233 + side * x, y + stroke, C_PUDDING_INK, 1.1);
        }
        previous = y;
      }
    }
  }
}

// ==========================================
// Exact drawBadge(x, y) from MascotFace.cpp (lines 1244-1304)
// ==========================================
function drawPetBadge(petId, x, y) {
  fillRoundRect(x - 66, y - 27, 132, 54, 26, C_BLACK);
  if (petId === "pudding") {
    fillRoundRect(x - 39, y - 23, 78, 46, 12, C_PUDDING_GOLD);
    fillCircle(x - 8, y, 4, C_PUDDING_INK);
    fillCircle(x + 8, y, 4, C_PUDDING_INK);
    fillCircle(x - 15, y + 7, 3, 0xfd2c);
    fillCircle(x + 15, y + 7, 3, 0xfd2c);
    return;
  }
  if (petId === "berry-mochi") {
    fillRoundRect(x - 42, y - 23, 84, 46, 16, 0xfd79);
    fillTriangle(x - 32, y - 16, x - 16, y - 16, x - 24, y - 27, 0xe3d1);
    fillTriangle(x + 16, y - 16, x + 32, y - 16, x + 24, y - 27, 0xe3d1);
    fillCircle(x - 14, y - 2, 5, 0x3885);
    fillCircle(x + 14, y - 2, 5, 0x3885);
    fillCircle(x - 15, y - 4, 2, C_WHITE);
    fillCircle(x + 13, y - 4, 2, C_WHITE);
    fillCircle(x - 22, y + 7, 4, 0xfb54);
    fillCircle(x + 22, y + 7, 4, 0xfb54);
    return;
  }
  if (petId === "cyber-bot") {
    fillRoundRect(x - 44, y - 23, 88, 46, 14, 0x0843);
    drawRoundRect(x - 36, y - 15, 72, 30, 10, C_CYAN, 1.5);
    fillRoundRect(x - 22, y - 7, 14, 14, 3, C_CYAN);
    fillRoundRect(x + 8, y - 7, 14, 14, 3, C_CYAN);
    return;
  }
  if (petId === "cloud-capy") {
    fillRoundRect(x - 42, y - 23, 84, 46, 16, 0x867f);
    fillRoundRect(x - 28, y - 10, 56, 33, 14, 0xc4ea);
    fillCircle(x, y - 16, 7, 0xfca0);
    fillRect(x + 2, y - 24, 5, 3, 0x3e66);
    fillRect(x - 14, y + 1, 9, 3, 0x3924);
    fillRect(x + 5, y + 1, 9, 3, 0x3924);
    return;
  }
  if (petId === "shiba-astro") {
    fillRoundRect(x - 42, y - 23, 84, 46, 16, 0x0865);
    drawRoundRect(x - 40, y - 21, 80, 42, 15, 0x47ff, 1.5);
    fillCircle(x, y + 2, 17, 0xf5a6);
    fillCircle(x - 7, y, 3, 0x2924);
    fillCircle(x + 7, y, 3, 0x2924);
    return;
  }
  if (petId === "mint-dino") {
    fillRoundRect(x - 42, y - 23, 84, 46, 16, 0xcff7);
    fillCircle(x, y - 16, 6, 0xfb8e);
    fillRoundRect(x - 24, y - 12, 48, 32, 14, 0x6f74);
    fillCircle(x - 9, y, 4, 0x1a26);
    fillCircle(x + 9, y, 4, 0x1a26);
    return;
  }
  if (petId === "pixel-sprite") {
    fillRoundRect(x - 44, y - 23, 88, 46, 12, 0x0823);
    drawRoundRect(x - 42, y - 21, 84, 42, 11, 0xf81f, 1.5);
    fillRect(x - 20, y - 8, 12, 14, C_CYAN);
    fillRect(x + 8, y - 8, 12, 14, C_CYAN);
  }
}

// ==========================================
// Firmware UI Overlays: Hold Arc, Glance Pill, Voice Chat Screens
// ==========================================

// Exact drawHoldArc from Apps.cpp (lines 1391-1400): 36 cyan dots around r=222
function drawHoldArc(progress) {
  const p = clamp(progress, 0, 1);
  if (p <= 0.01) return;
  const steps = Math.trunc(p * 36);
  for (let i = 0; i < steps; ++i) {
    const a = -Math.PI / 2 + i * (TAU / 36);
    const px = CX + Math.trunc(222 * Math.cos(a));
    const py = CY + Math.trunc(222 * Math.sin(a));
    fillCircle(px, py, 4, C_CYAN);
  }
}

// Exact bottom swipe-up bar from Apps.cpp (line 1428)
function drawHomeSwipeBar() {
  fillRoundRect(210, 411, 46, 4, 2, C_SWIPE_BAR);
}

// Exact top-rim 3-second Glance Pill from Apps.cpp (lines 1404-1421)
function drawGlancePill() {
  const nowDate = new Date();
  const hh = String(nowDate.getHours()).padStart(2, "0");
  const mm = String(nowDate.getMinutes()).padStart(2, "0");
  const label = `${hh}:${mm}  92%`;
  fillRoundRect(126, 26, 214, 38, 18, C_CARD_BG);
  drawRoundRect(126, 26, 214, 38, 18, C_CYAN, 1.5);
  ctx.save();
  ctx.fillStyle = rgb565(C_CREAM);
  ctx.font = '700 20px "JetBrains Mono", "Noto Sans TC", monospace';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, CX, 46);
  ctx.restore();
}

function drawZhCentered(cx, y, text, color565, px = 24) {
  ctx.save();
  ctx.fillStyle = rgb565(color565);
  ctx.font = `700 ${px}px "Noto Sans TC", "Plus Jakarta Sans", sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillText(text, cx, y);
  ctx.restore();
}

function wrapZhLines(text, maxPx, fontPx = 24) {
  ctx.save();
  ctx.font = `700 ${fontPx}px "Noto Sans TC", "Plus Jakarta Sans", sans-serif`;
  const lines = [];
  let line = "";
  for (const ch of text) {
    const test = line + ch;
    if (ctx.measureText(test).width > maxPx && line.length > 0) {
      lines.push(line);
      line = ch;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  ctx.restore();
  return lines.slice(0, 6);
}

// Exact paintHome Listening / Thinking HUD from NewApps.cpp (lines 464-480)
function drawVoiceHud(isListening, speechStarted) {
  const ringCol = isListening ? (speechStarted ? C_MINT : C_CYAN) : C_VIOLET;
  drawCircle(CX, CY, 224, ringCol, 1.4);
  drawCircle(CX, CY, 223, ringCol, 1.4);
  drawCircle(CX, CY, 222, ringCol, 1.4);

  fillRoundRect(74, 328, 318, 82, 22, C_CARD_BG);
  drawRoundRect(74, 328, 318, 82, 22, ringCol, 1.8);
  if (isListening) {
    drawZhCentered(CX, 340, speechStarted ? "正在聆聽..." : "請開始說話...", speechStarted ? C_MINT : C_CYAN, 24);
    drawZhCentered(CX, 374, "講完點一下立刻送出", speechStarted ? C_GOLD : C_CREAM, 18);
  } else {
    drawZhCentered(CX, 356, "思考中...", C_GOLD, 24);
  }
}

// Exact paintHome Answering screen from NewApps.cpp (lines 413-436)
function drawAnsweringScreen(petId, replyText) {
  fillScreen(C_DEEP_BG);
  drawCircle(CX, CY, 222, C_RIM, 1.5);
  drawCircle(CX, 72, 42, C_BADGE_RING, 1.6);
  drawPetBadge(petId, CX, 72);

  // Speech bubble pointer & card right below the pet
  fillTriangle(CX - 12, 126, CX + 12, 126, CX, 112, C_CARD_BG);
  fillRoundRect(42, 124, 382, 232, 26, C_CARD_BG);
  drawRoundRect(42, 124, 382, 232, 26, C_CYAN, 1.8);

  const lines = wrapZhLines(replyText, 336, 24);
  const lineStep = 34;
  const blockH = lines.length * lineStep;
  const startY = 240 - Math.trunc(blockH / 2);
  for (let i = 0; i < lines.length; ++i) {
    drawZhCentered(CX, startY + i * lineStep, lines[i], C_WHITE, 24);
  }

  fillRoundRect(92, 372, 282, 40, 18, C_CARD_BG);
  drawRoundRect(92, 372, 282, 40, 18, C_VIOLET, 1.6);
  drawZhCentered(CX, 382, "點我繼續聊 · 上滑關閉", C_MINT, 18);
}

// ==========================================
// Main Frame Renderer
// ==========================================

function drawFrame(now) {
  if (!ctx) return;

  // Handle press-and-hold on #mascot to charge AI (0.6s)
  if (pointerDownInfo && !pointerDownInfo.triggered) {
    const held = now - pointerDownInfo.downAt;
    if (held >= 140 && (mode === "idle" || mode === "pet" || mode === "blow")) {
      mode = "ai-charge";
      modeStart = now;
      modeDuration = 600;
      setAura("cyan");
      playSfx("ai-charge");
      pointerDownInfo.charging = true;
    }
  }

  // Update state machine
  if (mode === "pet" || mode === "blow") {
    if (now - modeStart >= modeDuration) {
      mode = "idle";
      setAura("");
    }
  } else if (mode === "ai-charge") {
    if (now - modeStart >= modeDuration) {
      if (pointerDownInfo) pointerDownInfo.triggered = true;
      startAiListen(now);
    }
  } else if (mode === "ai-listen") {
    if (now - modeStart >= modeDuration) {
      startAiThink(now);
    }
  } else if (mode === "ai-think") {
    if (now - modeStart >= modeDuration) {
      startAiAnswer(now);
    }
  } else if (mode === "ai-answer") {
    if (now - modeStart >= modeDuration) {
      mode = "idle";
      setAura("");
    }
  }

  // Smooth pointer tracking
  const smooth = reducedMotion.matches ? 1 : 0.12;
  lookX = lerp(lookX, targetLookX, smooth);
  lookY = lerp(lookY, targetLookY, smooth);

  ctx.clearRect(0, 0, 466, 466);

  // Circular clip for clean round AMOLED viewport
  ctx.save();
  ctx.beginPath();
  ctx.arc(CX, CY, 233, 0, TAU);
  ctx.clip();

  // Pop-in scale on pet switch
  const switchElapsed = now - switchAnimStart;
  if (!reducedMotion.matches && switchElapsed < 360) {
    const sc = 0.86 + 0.14 * easeOutBack(clamp(switchElapsed / 360, 0, 1));
    ctx.translate(CX, CY);
    ctx.scale(sc, sc);
    ctx.translate(-CX, -CY);
  }

  const pet = PETS[petIndex];
  const petId = pet.id;

  if (mode === "ai-answer") {
    drawAnsweringScreen(petId, currentReply);
    ctx.restore();
    return;
  }

  const thinking = mode === "ai-think";
  const listening = mode === "ai-listen";
  const blowing = mode === "blow";
  const purring = mode === "pet";
  const happy = purring;

  const t = now;
  const blink = thinking ? 1.0 : (1.0 - closure(t));
  const thinkX = thinking ? Math.trunc(26 * Math.sin(TAU * (t % 2600) / 2600)) : 0;
  const thinkY = thinking ? (-18 - Math.trunc(5 * Math.sin(TAU * (t % 1800) / 1800))) : 0;
  const idleX = Math.trunc(24 * Math.sin(TAU * (t % 5600) / 5600) + 6 * Math.sin(TAU * (t % 8700) / 8700));
  const bonkAge = now - bonkStart;
  const squish = bonkAge >= 0 && bonkAge < 650
    ? Math.trunc(12 * Math.sin((bonkAge / 650) * TAU) * (1 - bonkAge / 650))
    : 0;

  const pointerGazeX = Math.trunc(lookX * 18);
  const pointerGazeY = Math.trunc(lookY * 8);
  const gaze = thinking ? thinkX : (Math.trunc(idleX / 2) + pointerGazeX);
  const y = 212 + squish + thinkY + Math.trunc(5 * Math.sin(TAU * (t % 3200) / 3200)) + (thinking ? 0 : pointerGazeY);
  const audioLevel = listening ? 0.55 : (purring ? 0.35 : 0.12);

  if (petId === "shiba-astro") {
    drawShibaAstro(gaze, y - 4, blink, happy, t, squish, blowing);
  } else if (petId === "mint-dino") {
    drawMintDino(gaze, y - 4, blink, happy, t, squish, blowing);
  } else if (petId === "berry-mochi") {
    drawBerryMochi(gaze, y - 10, blink, happy, t, squish, blowing, purring);
  } else if (petId === "cloud-capy") {
    drawCloudCapy(gaze, y - 4, blink, happy, t, lookX * 0.5, squish, bonkAge, blowing);
  } else if (petId === "pixel-sprite") {
    drawPixelSprite(gaze, y - 4, blink, happy, t, squish, blowing);
  } else if (petId === "pudding") {
    const sparkAge = now - sparkStart;
    const heartAge = purring ? (now - modeStart) : 99999;
    drawPudding(gaze, y - 20, blink, happy, sparkAge, heartAge, blowing);
  } else if (petId === "cyber-bot") {
    drawCyberBot(gaze, y, blink, happy, t, audioLevel, squish, blowing);
  }

  // MascotFace.cpp overlays
  if (thinking) {
    drawThinkingOverlay(t, !pet.darkBg);
  } else {
    if (purring) drawPurrOverlay565(now - modeStart, pet.bg565, PAL_COOL, pet.darkBg);
    if (blowing) drawBlowWind565(now - modeStart, 1, PAL_COOL, !pet.darkBg);
  }

  // Real device Voice HUD OR Home Pet chrome (Glance Pill, Swipe Bar, Hold Arc)
  if (listening) {
    const speechStarted = (now - modeStart) >= 550;
    drawVoiceHud(true, speechStarted);
  } else if (thinking) {
    drawVoiceHud(false, false);
  } else {
    if (glanceUntil > now) {
      drawGlancePill();
    } else if (glanceUntil !== 0) {
      glanceUntil = 0;
    }
    drawHomeSwipeBar();
    if (mode === "ai-charge") {
      drawHoldArc((now - modeStart) / modeDuration);
    }
  }

  ctx.restore();
}

function loop(now) {
  drawFrame(now);
  if (!reducedMotion.matches) {
    requestAnimationFrame(loop);
  }
}

function getCanvasCoords(e) {
  if (!mascotBtn) return { x: CX, y: CY };
  const rect = mascotBtn.getBoundingClientRect();
  return {
    x: ((e.clientX - rect.left) / rect.width) * 466,
    y: ((e.clientY - rect.top) / rect.height) * 466,
  };
}

// Live pointer tracking relative to #mascot
function handlePointerMove(e) {
  if (!mascotBtn || reducedMotion.matches) return;
  const rect = mascotBtn.getBoundingClientRect();
  const mx = rect.left + rect.width / 2;
  const my = rect.top + rect.height / 2;
  const dx = (e.clientX - mx) / Math.max(220, window.innerWidth * 0.35);
  const dy = (e.clientY - my) / Math.max(220, window.innerHeight * 0.35);
  targetLookX = clamp(dx, -1, 1);
  targetLookY = clamp(dy, -1, 1);

  if (pointerDownInfo && !pointerDownInfo.triggered) {
    const pt = getCanvasCoords(e);
    const dist = Math.hypot(pt.x - pointerDownInfo.x, pt.y - pointerDownInfo.y);
    if (dist > 28) {
      if (pointerDownInfo.charging && mode === "ai-charge") {
        mode = "idle";
        setAura("");
      }
      pointerDownInfo = null;
    }
  }
}

function handleMascotPointerDown(e) {
  if (e.button !== 0 && e.pointerType === "mouse") return;
  const pt = getCanvasCoords(e);
  pointerDownInfo = {
    x: pt.x,
    y: pt.y,
    downAt: performance.now(),
    charging: false,
    triggered: false,
  };
}

function handleMascotPointerUp(e) {
  if (!pointerDownInfo) return;
  const info = pointerDownInfo;
  pointerDownInfo = null;
  const now = performance.now();
  const pt = getCanvasCoords(e);

  if (info.triggered) {
    suppressNextClick = true;
    return;
  }

  if (info.charging && mode === "ai-charge") {
    // Released before 0.6s charge completed -> cancel charge cleanly
    mode = "idle";
    setAura("");
    suppressNextClick = true;
    return;
  }

  suppressNextClick = true;
  if (mode === "ai-listen") {
    // Tap while listening immediately submits to Thinking!
    startAiThink(now);
    return;
  }
  if (mode === "ai-think") {
    return;
  }
  if (mode === "ai-answer") {
    // Tap bottom pill -> continue chatting; tap elsewhere -> dismiss back to Home Pet
    if (pt.y >= 358) {
      startAiListen(now);
    } else {
      mode = "idle";
      setAura("");
      playSfx("switch");
    }
    return;
  }

  // Home Pet screen tap: top rim (< 85) opens 3s Glance Pill; otherwise pet!
  if (pt.y < 85) {
    triggerGlance(now);
  } else {
    triggerPet(now, pt.y < 180);
  }
}

function handleMascotPointerCancel() {
  if (pointerDownInfo && pointerDownInfo.charging && mode === "ai-charge") {
    mode = "idle";
    setAura("");
  }
  pointerDownInfo = null;
}

// Subtle scroll-reveal for Bento sections
function initScrollReveal() {
  const targets = document.querySelectorAll(".reveal");
  if (!targets.length) return;
  if (reducedMotion.matches || !("IntersectionObserver" in window)) {
    targets.forEach((el) => el.classList.add("is-revealed"));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-revealed");
          io.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.08, rootMargin: "0px 0px -30px 0px" }
  );
  targets.forEach((el) => io.observe(el));
}

if (ctx) {
  updatePetMeta();
  window.addEventListener("pointermove", handlePointerMove, { passive: true });

  if (mascotBtn) {
    mascotBtn.addEventListener("pointerdown", handleMascotPointerDown);
    mascotBtn.addEventListener("pointerup", handleMascotPointerUp);
    mascotBtn.addEventListener("pointercancel", handleMascotPointerCancel);
    mascotBtn.addEventListener("pointerleave", handleMascotPointerCancel);
    mascotBtn.addEventListener("click", (e) => {
      if (suppressNextClick) {
        suppressNextClick = false;
        return;
      }
      // Keyboard activation fallback (Enter/Space)
      if (e.detail === 0) triggerPet(performance.now(), true);
    });
  }
  if (btnSwitch) {
    btnSwitch.addEventListener("click", () => triggerSwitch(performance.now()));
  }
  if (btnPet) {
    btnPet.addEventListener("click", () => triggerPet(performance.now(), true));
  }
  if (btnBlow) {
    btnBlow.addEventListener("click", () => triggerBlow(performance.now()));
  }
  if (btnAi) {
    btnAi.addEventListener("click", () => triggerAi(performance.now()));
  }
  if (btnSfx) {
    btnSfx.addEventListener("click", () => {
      sfxEnabled = !sfxEnabled;
      btnSfx.setAttribute("aria-pressed", String(sfxEnabled));
      const ico = btnSfx.querySelector(".sfx-ico");
      const lbl = btnSfx.querySelector(".sfx-label");
      if (ico) ico.textContent = sfxEnabled ? "🔊" : "🔇";
      if (lbl) lbl.textContent = sfxEnabled ? "音效開" : "靜音";
      if (sfxEnabled) playSfx("switch");
    });
  }

  reducedMotion.addEventListener("change", () => {
    if (!reducedMotion.matches) requestAnimationFrame(loop);
    else drawFrame(performance.now());
  });

  requestAnimationFrame(loop);
}

// Interactive Dark OLED Bento Persona Chips
function initBentoPersonas() {
  const wrap = document.querySelector("#bento-persona-chips");
  const roleEl = document.querySelector("#bento-persona-role");
  const quoteEl = document.querySelector("#bento-persona-quote");
  if (!wrap || !roleEl || !quoteEl) return;
  const personas = {
    "shiba-astro": { role: "星際柴犬 · 太空探索家", quote: "「汪！太空頭盔訊號滿格，今天想一起探索哪個宇宙冷知識？」" },
    "mint-dino": { role: "薄荷恐龍 · 元氣小恐龍", quote: "「嗷嗚～別怕難題！一起像小恐龍一樣大步向前挑戰吧！」" },
    "cloud-capy": { role: "雲朵水豚 · 療癒系大師", quote: "「慢慢來～頭頂小橘子穩穩的，深呼吸一口氣我陪你放鬆。」" },
    "berry-mochi": { role: "草莓麻糬貓 · 軟萌甜心", quote: "「喵嗚～摸摸頭就能補充今日份甜度，寫作業也不孤單喔！」" },
    "pixel-sprite": { role: "像素精靈 · 8-bit 街機魂", quote: "「BEEP! 8-bit 能量 100%，偵測到高能玩家，準備好闖關了嗎？」" },
  };
  const chips = wrap.querySelectorAll("[data-persona]");
  chips.forEach((chip) => {
    chip.addEventListener("click", () => {
      const id = chip.dataset.persona;
      const item = personas[id];
      if (!item) return;
      chips.forEach((c) => c.setAttribute("aria-pressed", String(c === chip)));
      roleEl.textContent = item.role;
      quoteEl.textContent = item.quote;
      playSfx("switch");
    });
  });
}

initBentoPersonas();
initScrollReveal();
