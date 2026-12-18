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
// Studio-Illustrated Soft-Shaded Art Helpers
// ==========================================

function drawSoftBlush(x, y, rx, ry, rgb, alpha = 0.52) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, rx * 0.1, 0, 0, rx);
  g.addColorStop(0, `rgba(${rgb}, ${alpha})`);
  g.addColorStop(0.58, `rgba(${rgb}, ${alpha * 0.48})`);
  g.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawCrossStar(x, y, size, alpha = 0.9, color = "#fff6cf") {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = clamp(alpha, 0, 1);
  // Soft radial halo
  const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 1.9);
  halo.addColorStop(0, color);
  halo.addColorStop(0.35, "rgba(255, 246, 207, 0.35)");
  halo.addColorStop(1, "rgba(255, 246, 207, 0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, size * 1.9, 0, TAU);
  ctx.fill();

  // 4-point smooth star flare
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  const inner = size * 0.22;
  for (let i = 0; i < 4; ++i) {
    const a = (i * Math.PI) / 2;
    const ax = Math.cos(a) * size;
    const ay = Math.sin(a) * size;
    const na = a + Math.PI / 4;
    const nx = Math.cos(na) * inner;
    const ny = Math.sin(na) * inner;
    if (i === 0) ctx.moveTo(ax, ay);
    else ctx.lineTo(ax, ay);
    ctx.lineTo(nx, ny);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawSoftHeart(x, y, size, topCol = "#ff7aa8", botCol = "#e63973", alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = clamp(alpha, 0, 1);
  const g = ctx.createLinearGradient(0, -size, 0, size);
  g.addColorStop(0, topCol);
  g.addColorStop(1, botCol);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, size * 0.92);
  ctx.bezierCurveTo(-size * 1.15, size * 0.25, -size * 1.18, -size * 0.72, -size * 0.52, -size * 0.78);
  ctx.bezierCurveTo(-size * 0.16, -size * 0.82, 0, -size * 0.45, 0, -size * 0.28);
  ctx.bezierCurveTo(0, -size * 0.45, size * 0.16, -size * 0.82, size * 0.52, -size * 0.78);
  ctx.bezierCurveTo(size * 1.18, -size * 0.72, size * 1.15, size * 0.25, 0, size * 0.92);
  ctx.closePath();
  ctx.fill();

  // Glossy specular highlight on upper-left lobe
  ctx.fillStyle = "rgba(255,255,255,0.65)";
  ctx.beginPath();
  ctx.ellipse(-size * 0.44, -size * 0.36, size * 0.2, size * 0.11, -0.55, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawSmoothSquintEye(x, y, right, inkColor = "#2a1610", glowColor = null) {
  const dir = right ? -1 : 1;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (glowColor) {
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 14;
  }
  ctx.strokeStyle = inkColor;
  ctx.lineWidth = 8.5;
  ctx.beginPath();
  ctx.moveTo(x - dir * 24, y - 17);
  ctx.quadraticCurveTo(x + dir * 24, y, x - dir * 24, y + 17);
  ctx.stroke();
  ctx.restore();
}

function drawGlossyEye(cx, cy, rx, ry, blink, opts = {}) {
  const {
    side = -1,
    blowing = false,
    happy = false,
    inkTop = "#3a2118",
    inkBot = "#140906",
    irisGlow = "#e58932",
    strokeCol = "#2b1610",
    glowColor = null,
    lookShiftX = 0,
    lookShiftY = 0,
  } = opts;

  if (blowing) {
    drawSmoothSquintEye(cx, cy, side > 0, strokeCol, glowColor);
    return;
  }

  if (happy) {
    ctx.save();
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 7.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx - rx * 1.05, cy + 5);
    ctx.quadraticCurveTo(cx, cy - ry * 0.95, cx + rx * 1.05, cy + 5);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (blink < 0.22) {
    ctx.save();
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 6.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx - rx * 1.02, cy + 1);
    ctx.quadraticCurveTo(cx, cy + 8, cx + rx * 1.02, cy + 1);
    ctx.stroke();
    ctx.restore();
    return;
  }

  const openRy = Math.max(6, ry * (0.2 + 0.8 * blink));
  ctx.save();

  // Subtle ambient occlusion shadow beneath eye
  ctx.fillStyle = "rgba(35, 16, 8, 0.14)";
  ctx.beginPath();
  ctx.ellipse(cx, cy + openRy * 0.22, rx * 1.04, openRy * 0.96, 0, 0, TAU);
  ctx.fill();

  // Main glossy eye body clipped to ellipse
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, openRy, 0, 0, TAU);
  ctx.save();
  ctx.clip();

  const eyeGrad = ctx.createLinearGradient(cx, cy - openRy, cx, cy + openRy);
  eyeGrad.addColorStop(0, inkBot);
  eyeGrad.addColorStop(0.55, inkTop);
  eyeGrad.addColorStop(1, inkBot);
  ctx.fillStyle = eyeGrad;
  ctx.fillRect(cx - rx - 2, cy - openRy - 2, rx * 2 + 4, openRy * 2 + 4);

  // Warm luminous lower iris crescent (Pixar/Nintendo eye depth)
  const irisG = ctx.createRadialGradient(
    cx + lookShiftX * 0.18,
    cy + openRy * 0.45 + lookShiftY * 0.12,
    rx * 0.1,
    cx + lookShiftX * 0.15,
    cy + openRy * 0.42,
    rx * 0.92
  );
  irisG.addColorStop(0, irisGlow);
  irisG.addColorStop(0.65, "rgba(255, 190, 120, 0.18)");
  irisG.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = irisG;
  ctx.beginPath();
  ctx.ellipse(cx + lookShiftX * 0.15, cy + openRy * 0.36, rx * 0.86, openRy * 0.62, 0, 0, TAU);
  ctx.fill();

  // Deep pupil center
  ctx.fillStyle = "rgba(10, 5, 4, 0.72)";
  ctx.beginPath();
  ctx.ellipse(cx + lookShiftX * 0.22, cy - openRy * 0.04 + lookShiftY * 0.15, rx * 0.48, openRy * 0.48, 0, 0, TAU);
  ctx.fill();

  // Soft upper eyelid shadow
  const topShad = ctx.createLinearGradient(cx, cy - openRy, cx, cy - openRy * 0.15);
  topShad.addColorStop(0, "rgba(0,0,0,0.45)");
  topShad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = topShad;
  ctx.fillRect(cx - rx - 2, cy - openRy - 2, rx * 2 + 4, openRy * 0.9);

  // Twin crisp specular catchlights
  if (blink > 0.42) {
    ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
    ctx.beginPath();
    ctx.ellipse(
      cx - rx * 0.3 + lookShiftX * 0.08,
      cy - openRy * 0.32 + lookShiftY * 0.08,
      rx * 0.31,
      openRy * 0.24,
      -0.42,
      0,
      TAU
    );
    ctx.fill();

    ctx.fillStyle = "rgba(255, 255, 255, 0.84)";
    ctx.beginPath();
    ctx.arc(cx + rx * 0.32, cy + openRy * 0.26, Math.max(2.5, rx * 0.15), 0, TAU);
    ctx.fill();

    // Soft secondary lower-left rim gleam
    ctx.fillStyle = "rgba(255, 255, 255, 0.28)";
    ctx.beginPath();
    ctx.ellipse(cx - rx * 0.22, cy + openRy * 0.56, rx * 0.26, openRy * 0.1, 0.25, 0, TAU);
    ctx.fill();
  }

  ctx.restore(); // end clip
  ctx.restore();
}

function drawSmoothSmileW(cx, cy, halfW, drop, inkColor = "#2b1610", lw = 5.2) {
  ctx.save();
  ctx.strokeStyle = inkColor;
  ctx.lineWidth = lw;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(cx - halfW, cy);
  ctx.quadraticCurveTo(cx - halfW * 0.45, cy + drop, cx, cy + drop * 0.18);
  ctx.quadraticCurveTo(cx + halfW * 0.45, cy + drop, cx + halfW, cy);
  ctx.stroke();
  ctx.restore();
}

function drawGlossyBolt(x, y, scale = 1, col1 = "#fff4a3", col2 = "#ff9900") {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const g = ctx.createLinearGradient(-8, -14, 8, 14);
  g.addColorStop(0, col1);
  g.addColorStop(1, col2);
  ctx.fillStyle = g;
  ctx.shadowColor = "rgba(255, 190, 40, 0.7)";
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.moveTo(2, -15);
  ctx.lineTo(-10, 2);
  ctx.lineTo(-1, 2);
  ctx.lineTo(-4, 15);
  ctx.lineTo(10, -2);
  ctx.lineTo(1, -2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawPurrOverlay565(age, _bg, _palette, darkBg) {
  if (age >= 2200) return;
  const p = age / 2200;
  const fade = p < 0.15 ? p / 0.15 : (p > 0.72 ? (1 - p) / 0.28 : 1);
  const pulseR = 16 + 6 * Math.sin(age * 0.014);

  ctx.save();
  ctx.globalAlpha = fade * 0.48;
  ctx.strokeStyle = darkBg ? "#7dd3fc" : "#fb7185";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(92, 260, pulseR, 0, TAU);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(374, 260, pulseR, 0, TAU);
  ctx.stroke();
  ctx.restore();

  for (let i = 0; i < 3; ++i) {
    const hp = (p * 1.4 + i * 0.33) % 1;
    const hx = 233 + (i - 1) * 64 + 10 * Math.sin(hp * TAU);
    const hy = 172 - 52 * hp;
    drawSoftHeart(hx, hy, 10, "#ff99bc", "#f43f5e", fade * (1 - hp * 0.55));
  }
  if (age < 900) {
    const burstFade = 1 - age / 900;
    const hy = 158 - age / 22;
    drawSoftHeart(233, hy - 8, 16, "#ff85b3", "#e11d48", burstFade);
    drawSoftHeart(192, hy + 10, 10, "#fda4af", "#f43f5e", burstFade * 0.9);
    drawSoftHeart(274, hy + 10, 10, "#fda4af", "#f43f5e", burstFade * 0.9);
  }
}

function drawBlowWind565(age, windDir, _palette, lightBg) {
  if (age >= 1800) return;
  const p = age / 1800;
  const fade = p < 0.12 ? p / 0.12 : (p > 0.74 ? (1 - p) / 0.26 : 1);
  const dir = windDir < 0 ? -1 : 1;

  ctx.save();
  ctx.lineCap = "round";
  const streakY = [126, 158, 194, 240, 276, 306];
  for (let i = 0; i < 6; ++i) {
    const phase = (p * 1.85 + i * 0.21) % 1;
    const x = dir > 0 ? (38 + 360 * phase) : (428 - 360 * phase);
    const y = streakY[i] + 9 * Math.sin(phase * TAU + i);
    const len = 46 + (i % 3) * 18;
    const grad = ctx.createLinearGradient(x - len / 2, y, x + len / 2, y);
    const col = lightBg ? "56, 189, 248" : "186, 230, 253";
    grad.addColorStop(0, `rgba(${col}, 0)`);
    grad.addColorStop(0.5, `rgba(255, 255, 255, ${0.85 * fade})`);
    grad.addColorStop(1, `rgba(${col}, 0)`);
    ctx.strokeStyle = grad;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(x - len / 2, y);
    ctx.quadraticCurveTo(x, y - 6 * Math.sin(phase * TAU), x + len / 2, y);
    ctx.stroke();
  }

  const particleY = [124, 152, 184, 218, 252, 282, 306];
  for (let i = 0; i < particleY.length; ++i) {
    const phase = (p * 2.1 + i * 0.15) % 1;
    const x = dir > 0 ? (34 + 398 * phase) : (432 - 398 * phase);
    const y = particleY[i] + 10 * Math.sin(phase * TAU + i * 1.3);
    ctx.fillStyle = `rgba(255, 255, 255, ${0.72 * fade})`;
    ctx.beginPath();
    ctx.ellipse(x, y, 6, 3, Math.sin(phase * 6) * 0.5, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

// Exact drawThinkingOverlay from MascotFace.cpp (smoothly polished)
function drawThinkingOverlay(t, lightBg) {
  const bob = Math.sin(TAU * (t % 1800) / 1800);
  const cloudFill = lightBg ? "#ffffff" : "#1e293b";
  const cloudEdge = lightBg ? "#38bdf8" : "#38bdf8";
  const dotCol = lightBg ? "#0284c7" : "#5eead4";
  const dotDim = lightBg ? "#cbd5e1" : "#475569";

  ctx.save();
  ctx.shadowColor = "rgba(15, 23, 42, 0.25)";
  ctx.shadowBlur = 10;
  ctx.fillStyle = cloudFill;
  ctx.strokeStyle = cloudEdge;
  ctx.lineWidth = 2.2;

  const b1y = 172 + bob * 2;
  const b2y = 154 + bob * 3;
  ctx.beginPath(); ctx.arc(304, b1y, 5.5, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(320, b2y, 8.5, 0, TAU); ctx.fill(); ctx.stroke();

  const cx = 354;
  const cy = 122 + bob * 4;
  ctx.beginPath();
  ctx.arc(cx - 22, cy + 4, 15, 0, TAU);
  ctx.arc(cx + 22, cy + 4, 15, 0, TAU);
  ctx.arc(cx - 10, cy - 8, 17, 0, TAU);
  ctx.arc(cx + 12, cy - 6, 16, 0, TAU);
  ctx.fill();
  ctx.stroke();

  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.roundRect(cx - 23, cy - 11, 46, 28, 12);
  ctx.fill();

  const activeDot = Math.trunc(t / 240) % 3;
  for (let i = 0; i < 3; ++i) {
    const dx = cx - 14 + i * 14;
    const dy = cy + 2 + (i === activeDot ? -4 : 1);
    ctx.fillStyle = i === activeDot ? dotCol : dotDim;
    ctx.beginPath();
    ctx.arc(dx, dy, i === activeDot ? 4.2 : 3, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

// ==========================================
// 7 Studio-Illustrated, Soft-Shaded Full-Face Pets
// ==========================================

// 1. ShibaAstro (星際柴犬) — Cosmic Nebula + Fluffy Shaded Shiba + Translucent Glass Helmet
function drawShibaAstro(look, eyeY, blink, happy, t, squish, blowing) {
  ctx.save();

  // Deep cosmic gradient nebula backdrop
  const bg = ctx.createRadialGradient(200, 175, 24, CX, CY, 250);
  bg.addColorStop(0, "#1c2b5e");
  bg.addColorStop(0.45, "#0d1638");
  bg.addColorStop(1, "#05091a");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 466, 466);

  // Soft nebula clouds (indigo + cyan glow)
  const neb1 = ctx.createRadialGradient(112, 124, 10, 112, 124, 155);
  neb1.addColorStop(0, "rgba(129, 140, 248, 0.24)");
  neb1.addColorStop(1, "rgba(129, 140, 248, 0)");
  ctx.fillStyle = neb1;
  ctx.fillRect(0, 0, 466, 466);

  const neb2 = ctx.createRadialGradient(365, 320, 12, 365, 320, 145);
  neb2.addColorStop(0, "rgba(56, 189, 248, 0.18)");
  neb2.addColorStop(1, "rgba(56, 189, 248, 0)");
  ctx.fillStyle = neb2;
  ctx.fillRect(0, 0, 466, 466);

  // Twinkling 4-point cross-star flares & fine stardust
  const stars = [
    [76, 114, 7, 0],
    [390, 104, 8, 1.3],
    [122, 68, 5.5, 2.4],
    [350, 72, 6, 3.8],
    [64, 322, 6.5, 0.9],
    [402, 318, 7, 2.1],
    [146, 394, 5, 4.2],
    [324, 390, 5.5, 5.1],
  ];
  for (const [sx, sy, sz, phase] of stars) {
    const tw = 0.55 + 0.45 * Math.sin(t * 0.0032 + phase);
    drawCrossStar(sx, sy, sz * (0.75 + 0.3 * tw), tw, "#fff4cc");
  }

  const breath = Math.sin(TAU * (t % 3200) / 3200) * 2.5;
  const earTwitch = Math.sin(TAU * (t % 2600) / 2600) * 4.5;
  const hy = 238 + squish + breath;

  // Metallic spacesuit collar rim at bottom
  ctx.save();
  const collarG = ctx.createLinearGradient(110, 355, 356, 435);
  collarG.addColorStop(0, "#e2e8f0");
  collarG.addColorStop(0.28, "#f8fafc");
  collarG.addColorStop(0.55, "#94a3b8");
  collarG.addColorStop(0.85, "#475569");
  collarG.addColorStop(1, "#334155");
  ctx.fillStyle = collarG;
  ctx.beginPath();
  ctx.ellipse(CX, hy + 144, 146, 54, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(CX, hy + 139, 134, 42, 0, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();

  // Glowing cyan collar telemetry bar
  ctx.fillStyle = "#38bdf8";
  ctx.shadowColor = "#38bdf8";
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.roundRect(CX - 22, hy + 150, 44, 7, 3.5);
  ctx.fill();
  ctx.restore();

  // Soft rounded Shiba ears (smooth Bezier curves, NOT sharp triangles)
  for (const side of [-1, 1]) {
    const tipX = CX + side * 98 + side * earTwitch * 0.6;
    const tipY = hy - 144 + Math.abs(earTwitch) * 0.35;
    const earG = ctx.createLinearGradient(CX + side * 55, hy - 145, CX + side * 115, hy - 48);
    earG.addColorStop(0, "#fce08b");
    earG.addColorStop(0.55, "#eda232");
    earG.addColorStop(1, "#c87416");

    ctx.fillStyle = earG;
    ctx.beginPath();
    ctx.moveTo(CX + side * 54, hy - 86);
    ctx.bezierCurveTo(CX + side * 66, hy - 134, tipX - side * 12, tipY - 8, tipX, tipY);
    ctx.bezierCurveTo(tipX + side * 16, tipY + 12, CX + side * 126, hy - 96, CX + side * 116, hy - 44);
    ctx.closePath();
    ctx.fill();

    // Warm peach inner-ear cavity with soft gradient
    const inG = ctx.createLinearGradient(tipX, tipY + 16, CX + side * 86, hy - 58);
    inG.addColorStop(0, "#ffdbc4");
    inG.addColorStop(0.65, "#f3a286");
    inG.addColorStop(1, "#d97a62");
    ctx.fillStyle = inG;
    ctx.beginPath();
    ctx.moveTo(CX + side * 68, hy - 78);
    ctx.bezierCurveTo(CX + side * 76, hy - 112, tipX - side * 4, tipY + 14, tipX - side * 3, tipY + 20);
    ctx.bezierCurveTo(tipX + side * 6, tipY + 28, CX + side * 108, hy - 86, CX + side * 100, hy - 54);
    ctx.closePath();
    ctx.fill();
  }

  // Organic fluffy Shiba head silhouette with soft cheek tufts
  const headG = ctx.createRadialGradient(CX - 36, hy - 58, 22, CX, hy + 6, 152);
  headG.addColorStop(0, "#fde18b");
  headG.addColorStop(0.48, "#f3ad3c");
  headG.addColorStop(0.84, "#d9821e");
  headG.addColorStop(1, "#b86312");
  ctx.fillStyle = headG;
  ctx.beginPath();
  ctx.moveTo(CX, hy - 118);
  // Right top-to-cheek with fluffy tuft
  ctx.bezierCurveTo(CX + 78, hy - 118, CX + 126, hy - 70, CX + 126, hy - 4);
  ctx.bezierCurveTo(CX + 142, hy + 22, CX + 138, hy + 64, CX + 112, hy + 90);
  ctx.bezierCurveTo(CX + 82, hy + 120, CX + 44, hy + 128, CX, hy + 128);
  // Left cheek-to-top
  ctx.bezierCurveTo(CX - 44, hy + 128, CX - 82, hy + 120, CX - 112, hy + 90);
  ctx.bezierCurveTo(CX - 138, hy + 64, CX - 142, hy + 22, CX - 126, hy - 4);
  ctx.bezierCurveTo(CX - 126, hy - 70, CX - 78, hy - 118, CX, hy - 118);
  ctx.closePath();
  ctx.fill();

  // Soft curved cream cheek & muzzle fur mask (classic heart-shaped Shiba markings)
  const creamG = ctx.createRadialGradient(CX, hy + 28, 12, CX, hy + 54, 128);
  creamG.addColorStop(0, "#fffef8");
  creamG.addColorStop(0.68, "#fdf3df");
  creamG.addColorStop(1, "#ebd4b3");
  ctx.fillStyle = creamG;
  ctx.beginPath();
  ctx.moveTo(CX, hy + 2);
  ctx.bezierCurveTo(CX + 26, hy - 10, CX + 64, hy - 4, CX + 98, hy + 14);
  ctx.bezierCurveTo(CX + 132, hy + 34, CX + 126, hy + 82, CX + 94, hy + 104);
  ctx.bezierCurveTo(CX + 62, hy + 124, CX + 28, hy + 128, CX, hy + 128);
  ctx.bezierCurveTo(CX - 28, hy + 128, CX - 62, hy + 124, CX - 94, hy + 104);
  ctx.bezierCurveTo(CX - 126, hy + 82, CX - 132, hy + 34, CX - 98, hy + 14);
  ctx.bezierCurveTo(CX - 64, hy - 4, CX - 26, hy - 10, CX, hy + 2);
  ctx.closePath();
  ctx.fill();

  // Subtle soft chin shadow
  const chinShad = ctx.createRadialGradient(CX, hy + 118, 10, CX, hy + 124, 90);
  chinShad.addColorStop(0, "rgba(165, 104, 48, 0.22)");
  chinShad.addColorStop(1, "rgba(165, 104, 48, 0)");
  ctx.fillStyle = chinShad;
  ctx.beginPath();
  ctx.ellipse(CX, hy + 114, 88, 24, 0, 0, TAU);
  ctx.fill();

  // Iconic fluffy cream Shiba eyebrows
  for (const side of [-1, 1]) {
    const bx = CX + side * 52 + look * 0.32;
    const by = eyeY - 40 + breath * 0.6;
    const browG = ctx.createRadialGradient(bx, by - 2, 2, bx, by, 16);
    browG.addColorStop(0, "#fffef6");
    browG.addColorStop(1, "#f6e4c1");
    ctx.fillStyle = browG;
    ctx.beginPath();
    ctx.ellipse(bx, by, 15, 10.5, side * 0.22, 0, TAU);
    ctx.fill();
  }

  // Soft radial-gradient rosy blush on cheeks
  drawSoftBlush(CX - 94, hy + 42, 30, 20, "255, 130, 150", blowing ? 0.68 : 0.48);
  drawSoftBlush(CX + 94, hy + 42, 30, 20, "255, 130, 150", blowing ? 0.68 : 0.48);

  // Glossy deep espresso eyes with warm amber lower iris crescent
  for (const side of [-1, 1]) {
    const ex = CX + side * 58 + look;
    const ey = eyeY + breath * 0.6;
    drawGlossyEye(ex, ey, 20, 22, blink, {
      side,
      blowing,
      happy,
      inkTop: "#422316",
      inkBot: "#150905",
      irisGlow: "#e88b2a",
      strokeCol: "#2b1610",
      lookShiftX: look,
      lookShiftY: 0,
    });
  }

  // Soft 3D muzzle mound highlight
  const muzzleG = ctx.createRadialGradient(CX, hy + 40, 4, CX, hy + 46, 44);
  muzzleG.addColorStop(0, "rgba(255, 255, 255, 0.72)");
  muzzleG.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = muzzleG;
  ctx.beginPath();
  ctx.ellipse(CX, hy + 44, 44, 30, 0, 0, TAU);
  ctx.fill();

  // Mouth (blowing 'o', happy open tongue grin, or smooth curved 'w')
  const ny = hy + 34;
  if (blowing) {
    ctx.fillStyle = "#4a241b";
    ctx.beginPath();
    ctx.ellipse(CX, ny + 26, 9, 10.5, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#ff9bb3";
    ctx.beginPath();
    ctx.ellipse(CX, ny + 30, 5.5, 4.5, 0, 0, TAU);
    ctx.fill();
  } else if (happy) {
    ctx.fillStyle = "#4a2018";
    ctx.beginPath();
    ctx.moveTo(CX - 22, ny + 14);
    ctx.quadraticCurveTo(CX, ny + 18, CX + 22, ny + 14);
    ctx.bezierCurveTo(CX + 22, ny + 44, CX - 22, ny + 44, CX - 22, ny + 14);
    ctx.closePath();
    ctx.fill();
    const tongueG = ctx.createLinearGradient(CX, ny + 24, CX, ny + 42);
    tongueG.addColorStop(0, "#ff99b8");
    tongueG.addColorStop(1, "#f05a84");
    ctx.fillStyle = tongueG;
    ctx.beginPath();
    ctx.ellipse(CX, ny + 32, 13, 8.5, 0, 0, TAU);
    ctx.fill();
    drawSmoothSmileW(CX, ny + 12, 24, 10, "#2f1710", 4.5);
  } else {
    // Little vertical philtrum + smooth 'w' smile
    ctx.strokeStyle = "#331a12";
    ctx.lineWidth = 4.2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(CX, ny + 6);
    ctx.lineTo(CX, ny + 16);
    ctx.stroke();
    drawSmoothSmileW(CX, ny + 16, 26, 13, "#331a12", 4.6);
  }

  // Glossy 3D button nose with specular highlight
  const noseG = ctx.createRadialGradient(CX - 4, ny - 5, 2, CX, ny, 16);
  noseG.addColorStop(0, "#5c3a2e");
  noseG.addColorStop(0.45, "#26140f");
  noseG.addColorStop(1, "#120806");
  ctx.fillStyle = noseG;
  ctx.beginPath();
  ctx.moveTo(CX - 14, ny - 6);
  ctx.quadraticCurveTo(CX, ny - 12, CX + 14, ny - 6);
  ctx.quadraticCurveTo(CX + 16, ny + 6, CX, ny + 10);
  ctx.quadraticCurveTo(CX - 16, ny + 6, CX - 14, ny - 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.beginPath();
  ctx.ellipse(CX - 4.5, ny - 4.5, 4.8, 2.5, -0.3, 0, TAU);
  ctx.fill();

  // REAL TRANSLUCENT GLASS SPACE HELMET OVERLAY (Fresnel rim + smooth curved glass arc, NO 6 dots!)
  const domeG = ctx.createRadialGradient(CX, CY, 132, CX, CY, 208);
  domeG.addColorStop(0, "rgba(92, 225, 255, 0)");
  domeG.addColorStop(0.72, "rgba(92, 225, 255, 0.05)");
  domeG.addColorStop(0.91, "rgba(120, 232, 255, 0.24)");
  domeG.addColorStop(0.97, "rgba(186, 245, 255, 0.56)");
  domeG.addColorStop(1, "rgba(56, 189, 248, 0.08)");
  ctx.fillStyle = domeG;
  ctx.beginPath();
  ctx.arc(CX, CY, 208, 0, TAU);
  ctx.fill();

  // Crisp glowing helmet outer rim
  ctx.strokeStyle = "rgba(125, 234, 255, 0.72)";
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(CX, CY, 205, 0, TAU);
  ctx.stroke();

  // Smooth curved translucent glass highlight arc (top-left)
  const arcGrad = ctx.createLinearGradient(96, 86, 210, 130);
  arcGrad.addColorStop(0, "rgba(255, 255, 255, 0.0)");
  arcGrad.addColorStop(0.32, "rgba(255, 255, 255, 0.62)");
  arcGrad.addColorStop(0.7, "rgba(224, 248, 255, 0.35)");
  arcGrad.addColorStop(1, "rgba(255, 255, 255, 0.0)");
  ctx.strokeStyle = arcGrad;
  ctx.lineWidth = 11;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(CX, CY, 186, -2.52, -1.78);
  ctx.stroke();

  // Subtle lower-right rim reflection arc
  const rimGrad = ctx.createLinearGradient(310, 355, 395, 285);
  rimGrad.addColorStop(0, "rgba(125, 234, 255, 0)");
  rimGrad.addColorStop(0.5, "rgba(186, 245, 255, 0.34)");
  rimGrad.addColorStop(1, "rgba(125, 234, 255, 0)");
  ctx.strokeStyle = rimGrad;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(CX, CY, 190, 0.38, 1.08);
  ctx.stroke();

  ctx.restore();
}

// 2. MintDino (薄荷恐龍) — Soft Spherical Mint Shading + Coral Crests + Glossy Dino Grin
function drawMintDino(look, eyeY, blink, happy, t, squish, blowing) {
  ctx.save();

  // Soft luminous mint-cream radial backdrop
  const bg = ctx.createRadialGradient(CX, 165, 30, CX, CY, 250);
  bg.addColorStop(0, "#f4fff9");
  bg.addColorStop(0.55, "#d4fae7");
  bg.addColorStop(1, "#a7eccb");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 466, 466);

  // Subtle ambient bokeh dots
  const bokeh = [
    [92, 118, 26, 0.36],
    [376, 126, 22, 0.32],
    [76, 312, 18, 0.25],
    [392, 304, 24, 0.28],
  ];
  for (const [bx, by, br, ba] of bokeh) {
    ctx.fillStyle = `rgba(255, 255, 255, ${ba})`;
    ctx.beginPath();
    ctx.arc(bx, by + Math.sin(t * 0.002 + bx) * 4, br, 0, TAU);
    ctx.fill();
  }

  const bob = Math.sin(TAU * (t % 2200) / 2200) * 4;
  const hy = 250 + squish + bob;

  // Soft coral-peach rounded dorsal crests with specular highlights
  const crests = [
    { x: CX - 64, y: hy - 122, rx: 24, ry: 28, rot: -0.38 },
    { x: CX, y: hy - 138, rx: 28, ry: 34, rot: 0 },
    { x: CX + 64, y: hy - 122, rx: 24, ry: 28, rot: 0.38 },
  ];
  for (const c of crests) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    const cg = ctx.createRadialGradient(-6, -10, 4, 0, 0, c.ry);
    cg.addColorStop(0, "#ffb5a2");
    cg.addColorStop(0.55, "#ff7d6b");
    cg.addColorStop(1, "#df5347");
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.ellipse(0, 0, c.rx, c.ry, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
    ctx.beginPath();
    ctx.ellipse(-c.rx * 0.28, -c.ry * 0.35, c.rx * 0.28, c.ry * 0.18, -0.4, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  // Organic chubby dino head with 3D spherical mint gradient
  const dinoG = ctx.createRadialGradient(CX - 48, hy - 74, 24, CX, hy + 10, 180);
  dinoG.addColorStop(0, "#a7fad0");
  dinoG.addColorStop(0.45, "#60dc9a");
  dinoG.addColorStop(0.85, "#36b576");
  dinoG.addColorStop(1, "#248f5a");
  ctx.fillStyle = dinoG;
  ctx.beginPath();
  ctx.moveTo(CX, hy - 124);
  ctx.bezierCurveTo(CX + 96, hy - 124, CX + 148, hy - 68, CX + 150, hy + 10);
  ctx.bezierCurveTo(CX + 152, hy + 96, CX + 98, hy + 138, CX, hy + 138);
  ctx.bezierCurveTo(CX - 98, hy + 138, CX - 152, hy + 96, CX - 150, hy + 10);
  ctx.bezierCurveTo(CX - 148, hy - 68, CX - 96, hy - 124, CX, hy - 124);
  ctx.closePath();
  ctx.fill();

  // Smooth pale-mint snout & belly patch
  const snoutG = ctx.createRadialGradient(CX, hy + 42, 16, CX, hy + 68, 118);
  snoutG.addColorStop(0, "#f2fff8");
  snoutG.addColorStop(0.7, "#d6fae6");
  snoutG.addColorStop(1, "#a9e8c5");
  ctx.fillStyle = snoutG;
  ctx.beginPath();
  ctx.ellipse(CX, hy + 66, 108, 62, 0, 0, TAU);
  ctx.fill();

  // Warm peach radial blush + cute freckles
  drawSoftBlush(CX - 102, hy + 26, 30, 20, "255, 138, 128", blowing ? 0.68 : 0.48);
  drawSoftBlush(CX + 102, hy + 26, 30, 20, "255, 138, 128", blowing ? 0.68 : 0.48);
  ctx.fillStyle = "rgba(36, 135, 86, 0.42)";
  for (const [fx, fy] of [[CX - 88, hy + 12], [CX - 76, hy + 18], [CX + 88, hy + 12], [CX + 76, hy + 18]]) {
    ctx.beginPath();
    ctx.arc(fx, fy, 3.2, 0, TAU);
    ctx.fill();
  }

  // Glossy sparkling eyes
  for (const side of [-1, 1]) {
    const ex = CX + side * 66 + look;
    const ey = eyeY - 4 + bob;
    drawGlossyEye(ex, ey, 22, 24, blink, {
      side,
      blowing,
      happy,
      inkTop: "#1a3c34",
      inkBot: "#0a1c18",
      irisGlow: "#34d399",
      strokeCol: "#113329",
      lookShiftX: look,
    });
  }

  // Cute nostrils & curved dino grin with tiny glossy tooth
  const my = hy + 38;
  ctx.fillStyle = "#194a39";
  ctx.beginPath(); ctx.ellipse(CX - 16, my - 15, 4.2, 3, -0.3, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(CX + 16, my - 15, 4.2, 3, 0.3, 0, TAU); ctx.fill();

  if (blowing) {
    ctx.fillStyle = "#194a39";
    ctx.beginPath();
    ctx.ellipse(CX, my + 18, 10, 11.5, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#ff9bb3";
    ctx.beginPath();
    ctx.ellipse(CX, my + 22, 6, 4.5, 0, 0, TAU);
    ctx.fill();
  } else {
    ctx.save();
    ctx.fillStyle = happy ? "#214e3d" : "#183e31";
    ctx.beginPath();
    ctx.moveTo(CX - 40, my + 6);
    ctx.quadraticCurveTo(CX, my + 12, CX + 40, my + 6);
    ctx.bezierCurveTo(CX + 34, my + (happy ? 36 : 28), CX - 34, my + (happy ? 36 : 28), CX - 40, my + 6);
    ctx.closePath();
    ctx.fill();

    // Cute soft pink tongue inside grin
    ctx.fillStyle = "#ff94a8";
    ctx.beginPath();
    ctx.ellipse(CX, my + (happy ? 26 : 21), 16, 7, 0, 0, TAU);
    ctx.fill();

    // Rounded cute white dino fang
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(CX + 14, my + 9);
    ctx.lineTo(CX + 26, my + 8);
    ctx.quadraticCurveTo(CX + 21, my + 24, CX + 14, my + 9);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

// 3. BerryMochi (草莓麻糬貓) — Soft Plush Mochi Silhouette + Forehead Tabby + Glossy Anime Eyes
function drawBerryMochi(look, eyeY, blink, happy, t, squish, blowing, purring) {
  ctx.save();

  // Creamy pastel strawberry gradient backdrop
  const bg = ctx.createRadialGradient(CX, 165, 25, CX, CY, 250);
  bg.addColorStop(0, "#fff5f9");
  bg.addColorStop(0.55, "#ffdbe9");
  bg.addColorStop(1, "#f7b5ce");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 466, 466);

  // Gentle floating sparkles
  const sp = [[96, 108, 6.5, 0], [372, 114, 7, 1.8], [86, 336, 5.5, 3.1], [380, 330, 6, 4.4]];
  for (const [sx, sy, sz, ph] of sp) {
    const a = 0.5 + 0.5 * Math.sin(t * 0.003 + ph);
    drawCrossStar(sx, sy, sz, a * 0.85, "#ffffff");
  }

  const earPerk = purring ? 4 * Math.sin(t * 0.02) : 0;
  const earSway = squish * 0.45;
  const hy = 244 + squish;

  // Rounded plush cat ears (smooth Bezier)
  for (const side of [-1, 1]) {
    const tipX = CX + side * 106;
    const tipY = 66 + earPerk + earSway;
    const earG = ctx.createLinearGradient(tipX, tipY, CX + side * 80, 152);
    earG.addColorStop(0, "#ffbfd6");
    earG.addColorStop(0.6, "#f094b7");
    earG.addColorStop(1, "#d9759b");
    ctx.fillStyle = earG;
    ctx.beginPath();
    ctx.moveTo(CX + side * 46, 136);
    ctx.bezierCurveTo(CX + side * 58, 92, tipX - side * 14, tipY - 8, tipX, tipY);
    ctx.bezierCurveTo(tipX + side * 18, tipY + 14, CX + side * 148, 108, CX + side * 134, 158);
    ctx.closePath();
    ctx.fill();

    const inG = ctx.createLinearGradient(tipX, tipY + 18, CX + side * 96, 144);
    inG.addColorStop(0, "#f58db4");
    inG.addColorStop(1, "#c95380");
    ctx.fillStyle = inG;
    ctx.beginPath();
    ctx.moveTo(CX + side * 66, 134);
    ctx.bezierCurveTo(CX + side * 76, 104, tipX - side * 4, tipY + 16, tipX - side * 2, tipY + 22);
    ctx.bezierCurveTo(tipX + side * 8, tipY + 30, CX + side * 124, 114, CX + side * 116, 148);
    ctx.closePath();
    ctx.fill();
  }

  // Ultra-soft mochi-plush cat head dome
  const mochiG = ctx.createRadialGradient(CX - 34, hy - 66, 20, CX, hy + 10, 178);
  mochiG.addColorStop(0, "#fffafc");
  mochiG.addColorStop(0.55, "#ffe4ef");
  mochiG.addColorStop(0.88, "#f7bfd5");
  mochiG.addColorStop(1, "#e59cb9");
  ctx.fillStyle = mochiG;
  ctx.beginPath();
  ctx.ellipse(CX, hy, 156, 132, 0, 0, TAU);
  ctx.fill();

  // Soft forehead tabby marks
  ctx.fillStyle = "rgba(224, 118, 160, 0.36)";
  for (const [ox, h] of [[-24, 24], [0, 30], [24, 24]]) {
    ctx.beginPath();
    ctx.roundRect(CX + ox - 5.5, hy - 126, 11, h, 5.5);
    ctx.fill();
  }

  // Dreamy radial cheek glow
  const blushR = blowing ? 42 : 34;
  drawSoftBlush(CX - 102, hy + 28, blushR, 22, "244, 114, 168", blowing ? 0.72 : 0.54);
  drawSoftBlush(CX + 102, hy + 28, blushR, 22, "244, 114, 168", blowing ? 0.72 : 0.54);

  // Glossy anime eyes
  const ey = eyeY + squish;
  for (const side of [-1, 1]) {
    const ex = CX + side * 82 + look;
    drawGlossyEye(ex, ey, 26, 29, blink, {
      side,
      blowing,
      happy,
      inkTop: "#4b1f34",
      inkBot: "#1c0913",
      irisGlow: "#f472b6",
      strokeCol: "#3d1829",
      lookShiftX: look,
    });
  }

  // Cute glossy berry-pink nose & 'w' cat mouth
  const my = 258 + squish;
  const noseG = ctx.createRadialGradient(CX - 2, my - 6, 1, CX, my - 3, 10);
  noseG.addColorStop(0, "#ff99bf");
  noseG.addColorStop(1, "#d94f82");
  ctx.fillStyle = noseG;
  ctx.beginPath();
  ctx.moveTo(CX - 8, my - 7);
  ctx.quadraticCurveTo(CX, my - 10, CX + 8, my - 7);
  ctx.quadraticCurveTo(CX + 6, my + 2, CX, my + 3);
  ctx.quadraticCurveTo(CX - 6, my + 2, CX - 8, my - 7);
  ctx.closePath();
  ctx.fill();

  if (blowing) {
    ctx.fillStyle = "#4b1f34";
    ctx.beginPath();
    ctx.ellipse(CX, my + 22, 8.5, 9.5, 0, 0, TAU);
    ctx.fill();
  } else if (happy) {
    ctx.fillStyle = "#4b1f34";
    ctx.beginPath();
    ctx.moveTo(CX - 20, my + 12);
    ctx.quadraticCurveTo(CX, my + 15, CX + 20, my + 12);
    ctx.bezierCurveTo(CX + 18, my + 38, CX - 18, my + 38, CX - 20, my + 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ff8fb8";
    ctx.beginPath();
    ctx.ellipse(CX, my + 28, 12, 7.5, 0, 0, TAU);
    ctx.fill();
    drawSmoothSmileW(CX, my + 10, 24, 9, "#3d1829", 4.4);
  } else {
    drawSmoothSmileW(CX, my + 10, 25, 13, "#3d1829", 4.6);
  }

  ctx.restore();
}

// 4. CloudCapy (雲朵小水豚) — Soft Sky & Fluffy Clouds + Velvety Fur + 3D Glossy Tangerine
function drawCloudCapy(look, eyeY, blink, happy, t, tilt, squish, bonkAge, blowing) {
  ctx.save();

  // Soft sky-gradient backdrop
  const sky = ctx.createLinearGradient(0, 0, 0, 466);
  sky.addColorStop(0, "#b8e7ff");
  sky.addColorStop(0.55, "#83d2fc");
  sky.addColorStop(1, "#5fb9f0");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 466, 466);

  // Soft shaded drifting fluffy clouds
  const drift = 12 * Math.sin(((t % 6000) / 6000) * TAU);
  const drawCloud = (cx, cy, s) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);
    const cg = ctx.createLinearGradient(0, -26, 0, 22);
    cg.addColorStop(0, "#ffffff");
    cg.addColorStop(0.75, "#f0f9ff");
    cg.addColorStop(1, "#cce9fa");
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(-22, 4, 20, 0, TAU);
    ctx.arc(0, -4, 26, 0, TAU);
    ctx.arc(22, 6, 19, 0, TAU);
    ctx.fill();
    ctx.restore();
  };
  drawCloud(96 + drift, 92, 1.05);
  drawCloud(376 - drift, 98, 0.95);

  // Velvety rounded capybara ears
  for (const side of [-1, 1]) {
    const ex = CX + side * 124;
    const ey = 166 + squish * 0.5;
    const earG = ctx.createRadialGradient(ex - side * 6, ey - 8, 4, ex, ey, 32);
    earG.addColorStop(0, "#b6885a");
    earG.addColorStop(1, "#7c5432");
    ctx.fillStyle = earG;
    ctx.beginPath();
    ctx.ellipse(ex, ey, 30, 26, side * 0.25, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#5c3b21";
    ctx.beginPath();
    ctx.ellipse(ex + side * 2, ey + 3, 15, 13, side * 0.25, 0, TAU);
    ctx.fill();
  }

  // Warm velvety capybara fur dome
  const furG = ctx.createRadialGradient(CX - 36, 185 + squish, 28, CX, 268 + squish, 190);
  furG.addColorStop(0, "#e3be92");
  furG.addColorStop(0.5, "#c59666");
  furG.addColorStop(0.88, "#9c6f43");
  furG.addColorStop(1, "#7d5530");
  ctx.fillStyle = furG;
  ctx.beginPath();
  ctx.roundRect(68, 132 + squish, 330, 268, 132);
  ctx.fill();

  // Cozy wide cream-tan snout
  const snoutG = ctx.createRadialGradient(CX, 256 + squish, 14, CX, 288 + squish, 112);
  snoutG.addColorStop(0, "#f5dec0");
  snoutG.addColorStop(0.68, "#ddb98e");
  snoutG.addColorStop(1, "#bd9365");
  ctx.fillStyle = snoutG;
  ctx.beginPath();
  ctx.roundRect(138, 236 + squish, 190, 108, 52);
  ctx.fill();

  // Subtle warm cheeks
  drawSoftBlush(CX - 110, 256 + squish, 28, 18, "235, 132, 110", 0.32);
  drawSoftBlush(CX + 110, 256 + squish, 28, 18, "235, 132, 110", 0.32);

  // 3D-shaded glossy tangerine bouncing on top of capybara's head
  let bounce = 0;
  if (bonkAge < 650) bounce = Math.sin((bonkAge / 650) * Math.PI) * 28;
  const blowLean = blowing ? 18 : 0;
  const ox = CX + tilt * 26 + blowLean + look * 0.25;
  const oy = 104 + squish - bounce;

  // Soft contact shadow under tangerine
  const shadScale = Math.max(0.45, 1 - bounce / 45);
  ctx.fillStyle = "rgba(92, 54, 24, 0.28)";
  ctx.beginPath();
  ctx.ellipse(ox, 134 + squish, 26 * shadScale, 6 * shadScale, 0, 0, TAU);
  ctx.fill();

  // Tangerine 3D sphere
  const tanG = ctx.createRadialGradient(ox - 10, oy - 12, 4, ox, oy, 32);
  tanG.addColorStop(0, "#ffd859");
  tanG.addColorStop(0.42, "#ff931e");
  tanG.addColorStop(0.84, "#e06200");
  tanG.addColorStop(1, "#a83f00");
  ctx.fillStyle = tanG;
  ctx.beginPath();
  ctx.ellipse(ox, oy, 31, 28, 0, 0, TAU);
  ctx.fill();

  // Tangerine glossy highlight
  ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
  ctx.beginPath();
  ctx.ellipse(ox - 11, oy - 11, 9, 5, -0.5, 0, TAU);
  ctx.fill();

  // Stem + curved 3D-shaded green leaf
  ctx.strokeStyle = "#6e4726";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(ox, oy - 26);
  ctx.lineTo(ox + 1, oy - 35);
  ctx.stroke();

  const leafG = ctx.createLinearGradient(ox + 2, oy - 38, ox + 26, oy - 26);
  leafG.addColorStop(0, "#86efac");
  leafG.addColorStop(0.55, "#22c55e");
  leafG.addColorStop(1, "#15803d");
  ctx.fillStyle = leafG;
  ctx.beginPath();
  ctx.moveTo(ox + 2, oy - 32);
  ctx.bezierCurveTo(ox + 10, oy - 48, ox + 28, oy - 44, ox + 28, oy - 31);
  ctx.bezierCurveTo(ox + 20, oy - 23, ox + 8, oy - 25, ox + 2, oy - 32);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.45)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(ox + 6, oy - 33);
  ctx.quadraticCurveTo(ox + 16, oy - 37, ox + 24, oy - 33);
  ctx.stroke();

  // Iconic chill shaded half-lidded capybara eyes
  const ey = eyeY + 4 + squish;
  for (const side of [-1, 1]) {
    const ex = CX + side * 78 + look * 0.66;
    if (blowing) {
      drawSmoothSquintEye(ex, ey, side > 0, "#3b2314");
    } else if (happy) {
      ctx.strokeStyle = "#3b2314";
      ctx.lineWidth = 6.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(ex - 22, ey + 2);
      ctx.quadraticCurveTo(ex, ey - 12, ex + 22, ey + 2);
      ctx.stroke();
    } else if (blink < 0.25) {
      ctx.strokeStyle = "#3b2314";
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(ex - 24, ey);
      ctx.lineTo(ex + 24, ey);
      ctx.stroke();
    } else {
      // Half-lidded dark espresso eye with calm catchlight
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(ex, ey + 1, 24, 12, 0, 0, TAU);
      ctx.fillStyle = "#2d1a0f";
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.beginPath();
      ctx.arc(ex - 7, ey + 3, 3.6, 0, TAU);
      ctx.fill();
      // Velvety upper eyelid covering top half
      ctx.fillStyle = "#c49464";
      ctx.fillRect(ex - 28, ey - 16, 56, 15);
      // Crisp chill eyelid line
      ctx.strokeStyle = "#3b2314";
      ctx.lineWidth = 5.2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(ex - 26, ey - 2);
      ctx.quadraticCurveTo(ex, ey - 4, ex + 26, ey - 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Wide capybara snout nostrils & serene mouth
  const ny = 266 + squish;
  ctx.fillStyle = "#3b2314";
  ctx.beginPath(); ctx.ellipse(206, ny, 9.5, 5.5, -0.22, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(260, ny, 9.5, 5.5, 0.22, 0, TAU); ctx.fill();

  if (blowing) {
    ctx.strokeStyle = "#3b2314";
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(CX, ny + 30, 9, 0, TAU);
    ctx.stroke();
  } else {
    ctx.strokeStyle = "#3b2314";
    ctx.lineWidth = 4.6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(CX, ny + 10);
    ctx.lineTo(CX, ny + 26);
    ctx.moveTo(CX - 22, ny + 36);
    ctx.quadraticCurveTo(CX - 8, ny + 32, CX, ny + 26);
    ctx.quadraticCurveTo(CX + 8, ny + 32, CX + 22, ny + 36);
    ctx.stroke();
  }

  ctx.restore();
}

// 5. PixelSprite (像素精靈) — Glowing CRT Arcade Screen + Phosphor Bloom + Layered Neon Pixels
function drawPixelSprite(look, eyeY, blink, happy, t, squish, blowing) {
  ctx.save();

  // Deep CRT arcade radial phosphor backdrop
  const bg = ctx.createRadialGradient(CX, CY, 30, CX, CY, 240);
  bg.addColorStop(0, "#121b3a");
  bg.addColorStop(0.6, "#080c1f");
  bg.addColorStop(1, "#02030a");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 466, 466);

  // Soft ambient cyan-magenta phosphor bloom behind sprite
  const bloom = ctx.createRadialGradient(CX, CY, 15, CX, CY, 165);
  bloom.addColorStop(0, "rgba(34, 211, 238, 0.16)");
  bloom.addColorStop(0.6, "rgba(232, 121, 249, 0.08)");
  bloom.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = bloom;
  ctx.fillRect(0, 0, 466, 466);

  // Subtle CRT phosphor ring
  ctx.strokeStyle = "rgba(56, 189, 248, 0.25)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(CX, CY, 206, 0, TAU);
  ctx.stroke();

  const p = 12;
  const px = Math.trunc(look / 6) * 6;
  const py = eyeY - 12 + squish;

  const drawGlowPixel = (x, y, w, h, fill, glow) => {
    ctx.save();
    ctx.shadowColor = glow;
    ctx.shadowBlur = 14;
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    ctx.fillRect(x, y, w, 3);
    ctx.restore();
  };

  // Floating animated glowing pixel sparkles
  const bob = (Math.trunc(t / 320) % 2) ? -6 : 6;
  drawGlowPixel(92, 116 + bob, 10, 10, "#fde047", "#facc15");
  drawGlowPixel(82, 126 + bob, 30, 10, "#fde047", "#facc15");
  drawGlowPixel(92, 136 + bob, 10, 10, "#fde047", "#facc15");

  drawGlowPixel(362, 116 - bob, 10, 10, "#f472b6", "#ec4899");
  drawGlowPixel(352, 126 - bob, 30, 10, "#f472b6", "#ec4899");
  drawGlowPixel(362, 136 - bob, 10, 10, "#f472b6", "#ec4899");

  // Neon magenta pixel cheeks
  drawGlowPixel(94 + px, py + 58, 36, 12, "#f43f8e", "#ec4899");
  drawGlowPixel(336 + px, py + 58, 36, 12, "#f43f8e", "#ec4899");

  // Neon cyan LED pixel eyes
  for (const side of [-1, 1]) {
    const ex = CX + side * 72 + px;
    if (blowing) {
      drawGlowPixel(ex - 18, py - 6, 36, p, "#22d3ee", "#06b6d4");
      drawGlowPixel(ex - 6, py - 18, p, p, "#22d3ee", "#06b6d4");
    } else if (happy) {
      drawGlowPixel(ex - 24, py + 4, p, p, "#22d3ee", "#06b6d4");
      drawGlowPixel(ex - 12, py - 8, 24, p, "#22d3ee", "#06b6d4");
      drawGlowPixel(ex + 12, py + 4, p, p, "#22d3ee", "#06b6d4");
    } else if (blink < 0.25) {
      drawGlowPixel(ex - 24, py, 48, p, "#22d3ee", "#06b6d4");
    } else {
      drawGlowPixel(ex - 18, py - 24, 36, 48, "#22d3ee", "#06b6d4");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(ex - 12, py - 18, 12, 12);
      ctx.fillStyle = "rgba(255,255,255,0.65)";
      ctx.fillRect(ex + 4, py + 8, 6, 6);
    }
  }

  // Neon pixel mouth
  const my = py + 64;
  if (blowing) {
    drawGlowPixel(221 + Math.trunc(px / 2), my, 24, 24, "#22d3ee", "#06b6d4");
    ctx.fillStyle = "#080c1f";
    ctx.fillRect(227 + Math.trunc(px / 2), my + 6, 12, 12);
  } else if (happy) {
    drawGlowPixel(197 + Math.trunc(px / 2), my, 12, 12, "#22d3ee", "#06b6d4");
    drawGlowPixel(209 + Math.trunc(px / 2), my + 12, 48, 12, "#22d3ee", "#06b6d4");
    drawGlowPixel(257 + Math.trunc(px / 2), my, 12, 12, "#22d3ee", "#06b6d4");
  } else {
    drawGlowPixel(209 + Math.trunc(px / 2), my + 8, 48, 10, "#22d3ee", "#06b6d4");
  }

  // Authentic CRT scanlines overlay
  ctx.fillStyle = "rgba(0, 0, 0, 0.22)";
  for (let y = 0; y < 466; y += 6) {
    ctx.fillRect(0, y, 466, 2);
  }

  ctx.restore();
}

// 6. Pudding (布丁電鼠) — Glossy Caramel Custard Sheen + Rosy Radial Cheeks + Sparkling Eyes
function drawPudding(look, eyeY, blink, happy, sparkAge, heartAge, blowing) {
  ctx.save();

  // Soft caramel-pudding gold radial gradient
  const bg = ctx.createRadialGradient(CX - 34, 146, 26, CX, CY, 250);
  bg.addColorStop(0, "#fff5b8");
  bg.addColorStop(0.52, "#ffdc58");
  bg.addColorStop(0.88, "#f5b828");
  bg.addColorStop(1, "#d99212");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 466, 466);

  // Glossy custard sheen arc at top
  const sheen = ctx.createRadialGradient(CX - 40, 96, 10, CX - 20, 118, 130);
  sheen.addColorStop(0, "rgba(255, 255, 255, 0.56)");
  sheen.addColorStop(0.55, "rgba(255, 255, 255, 0.14)");
  sheen.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = sheen;
  ctx.beginPath();
  ctx.ellipse(CX - 22, 108, 128, 56, -0.14, 0, TAU);
  ctx.fill();

  // Warm rosy radial electric cheeks + glossy lightning bolts
  drawSoftBlush(96, 268, 52, 38, "255, 112, 92", 0.62);
  drawSoftBlush(370, 268, 52, 38, "255, 112, 92", 0.62);
  drawGlossyBolt(96, 268, 1.0, "#fff8c2", "#ff7b00");
  drawGlossyBolt(370, 268, 1.0, "#fff8c2", "#ff7b00");

  // Sparkling glossy deep-cocoa eyes
  for (const side of [-1, 1]) {
    const x = CX + side * 90 + look;
    drawGlossyEye(x, eyeY, 28, 31, blink, {
      side,
      blowing,
      happy,
      inkTop: "#4f2a15",
      inkBot: "#1c0d05",
      irisGlow: "#f59e0b",
      strokeCol: "#3c1e0e",
      lookShiftX: look,
    });
    if (sparkAge < 680) {
      const reach = 22 + sparkAge / 24;
      drawGlossyBolt(CX + side * (120 + reach), 252 - sparkAge / 33, 0.9, "#ffffff", "#ffae00");
      drawCrossStar(CX + side * (114 + reach), 278 + sparkAge / 44, 6, 1 - sparkAge / 680, "#ffffff");
    }
  }

  if (heartAge < 850) {
    const y = 158 - heartAge / 28;
    const fade = 1 - heartAge / 850;
    for (const side of [-1, 1]) {
      drawSoftHeart(CX + side * 24, y, 10, "#ff8fb8", "#e11d48", fade);
    }
  }

  // Glossy caramel button nose
  const noseG = ctx.createRadialGradient(CX - 2, 240, 1, CX, 244, 11);
  noseG.addColorStop(0, "#b86b35");
  noseG.addColorStop(1, "#6b3817");
  ctx.fillStyle = noseG;
  ctx.beginPath();
  ctx.ellipse(CX, 244, 9.5, 6.5, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.65)";
  ctx.beginPath();
  ctx.ellipse(CX - 3, 242, 3.2, 1.8, -0.3, 0, TAU);
  ctx.fill();

  // Joyful expression
  if (blowing) {
    ctx.fillStyle = "#3c1e0e";
    ctx.beginPath();
    ctx.ellipse(CX, 282, 9, 10.5, 0, 0, TAU);
    ctx.fill();
  } else if (happy) {
    ctx.fillStyle = "#3c1e0e";
    ctx.beginPath();
    ctx.moveTo(CX - 22, 272);
    ctx.quadraticCurveTo(CX, 276, CX + 22, 272);
    ctx.bezierCurveTo(CX + 20, 304, CX - 20, 304, CX - 22, 272);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ff8fa3";
    ctx.beginPath();
    ctx.ellipse(CX, 292, 13, 8, 0, 0, TAU);
    ctx.fill();
    drawSmoothSmileW(CX, 270, 28, 10, "#3c1e0e", 5);
  } else {
    drawSmoothSmileW(CX, 272, 38, 18, "#3c1e0e", 5.2);
  }

  ctx.restore();
}

// 7. CyberBot (霓虹賽博機) — Recessed Dark Glass Holographic Visor + LED Matrix Eyes + Gradient EQ
function drawCyberBot(look, eyeY, blink, happy, t, level, squish, blowing) {
  ctx.save();

  // Sleek dark titanium cyber chassis backdrop
  const bg = ctx.createRadialGradient(CX, 160, 30, CX, CY, 250);
  bg.addColorStop(0, "#152038");
  bg.addColorStop(0.55, "#0b1121");
  bg.addColorStop(1, "#040710");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 466, 466);

  // Subtle technical micro-grid
  ctx.strokeStyle = "rgba(56, 189, 248, 0.08)";
  ctx.lineWidth = 1;
  for (let gx = 53; gx < 466; gx += 45) {
    ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, 466); ctx.stroke();
  }
  for (let gy = 53; gy < 466; gy += 45) {
    ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(466, gy); ctx.stroke();
  }

  // Top & bottom glowing cyber HUD accents
  ctx.save();
  ctx.shadowColor = "#38bdf8";
  ctx.shadowBlur = 12;
  ctx.fillStyle = "#0ea5e9";
  ctx.beginPath(); ctx.roundRect(168, 72, 130, 8, 4); ctx.fill();
  ctx.fillStyle = "#e0f2fe";
  ctx.beginPath(); ctx.roundRect(198, 74, 70, 4, 2); ctx.fill();
  ctx.fillStyle = "rgba(56, 189, 248, 0.5)";
  ctx.beginPath(); ctx.roundRect(156, 356, 154, 6, 3); ctx.fill();
  ctx.restore();

  // Recessed dark glass holographic visor
  const vy = 128 + squish * 0.5;
  ctx.save();
  ctx.shadowColor = "rgba(34, 211, 238, 0.55)";
  ctx.shadowBlur = 18;
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(60, vy, 346, 172, 42);
  ctx.stroke();

  const visorG = ctx.createLinearGradient(60, vy, 60, vy + 172);
  visorG.addColorStop(0, "#020b18");
  visorG.addColorStop(0.5, "#05192f");
  visorG.addColorStop(1, "#020914");
  ctx.shadowBlur = 0;
  ctx.fillStyle = visorG;
  ctx.beginPath();
  ctx.roundRect(62, vy + 2, 342, 168, 40);
  ctx.fill();

  // Clip inside visor for eyes + glass reflection + scanlines
  ctx.clip();

  const ey = eyeY + squish;
  for (const side of [-1, 1]) {
    const ex = CX + side * 78 + look * 0.75;
    ctx.save();
    ctx.shadowColor = "#22d3ee";
    ctx.shadowBlur = 22;
    if (blowing) {
      drawSmoothSquintEye(ex, ey, side > 0, "#67e8f9", "#22d3ee");
    } else if (happy) {
      ctx.strokeStyle = "#67e8f9";
      ctx.lineWidth = 10;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(ex - 28, ey + 10);
      ctx.quadraticCurveTo(ex, ey - 22, ex + 28, ey + 10);
      ctx.stroke();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 4;
      ctx.stroke();
    } else if (blink < 0.22) {
      ctx.fillStyle = "#22d3ee";
      ctx.beginPath(); ctx.roundRect(ex - 28, ey - 4, 56, 8, 4); ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.roundRect(ex - 22, ey - 2, 44, 4, 2); ctx.fill();
    } else {
      const eh = 18 + 56 * blink;
      const ledG = ctx.createLinearGradient(ex, ey - eh / 2, ex, ey + eh / 2);
      ledG.addColorStop(0, "#67e8f9");
      ledG.addColorStop(0.5, "#22d3ee");
      ledG.addColorStop(1, "#0284c7");
      ctx.fillStyle = ledG;
      ctx.beginPath();
      ctx.roundRect(ex - 30, ey - eh / 2, 60, eh, 14);
      ctx.fill();

      // Glowing white inner LED core
      ctx.fillStyle = "rgba(255, 255, 255, 0.88)";
      ctx.beginPath();
      ctx.roundRect(ex - 22, ey - eh / 2 + 6, 44, eh - 12, 9);
      ctx.fill();

      // Segmented LED matrix scanlines
      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(4, 20, 38, 0.55)";
      for (let sy = ey - eh / 2 + 9; sy < ey + eh / 2 - 6; sy += 8) {
        ctx.fillRect(ex - 30, sy, 60, 2);
      }
    }
    ctx.restore();
  }

  // Diagonal curved glass reflection streak across visor
  const glintG = ctx.createLinearGradient(75, vy, 230, vy + 140);
  glintG.addColorStop(0, "rgba(255, 255, 255, 0.16)");
  glintG.addColorStop(0.45, "rgba(255, 255, 255, 0.04)");
  glintG.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = glintG;
  ctx.beginPath();
  ctx.moveTo(60, vy);
  ctx.lineTo(225, vy);
  ctx.lineTo(145, vy + 172);
  ctx.lineTo(60, vy + 172);
  ctx.closePath();
  ctx.fill();

  ctx.restore(); // end visor clip

  // Smooth glowing gradient audio EQ bars on both sides
  const Bars = 7;
  for (const side of [-1, 1]) {
    const bx = side < 0 ? 28 : 420;
    const wave = 0.5 + 0.5 * Math.sin(t * 0.007 + (side > 0 ? 1.2 : 0));
    const energy = 0.2 + (level + 0.24 * wave) * 0.92;
    for (let b = 0; b < Bars; ++b) {
      const threshold = (b + 1) / Bars;
      const by = 278 - b * 20;
      const active = energy >= threshold;
      ctx.save();
      if (active) {
        const col = b >= 5 ? "#f472b6" : (b >= 3 ? "#34d399" : "#22d3ee");
        ctx.fillStyle = col;
        ctx.shadowColor = col;
        ctx.shadowBlur = 10;
      } else {
        ctx.fillStyle = "rgba(56, 189, 248, 0.14)";
      }
      ctx.beginPath();
      ctx.roundRect(bx, by, 18, 12, 4);
      ctx.fill();
      ctx.restore();
    }
  }

  ctx.restore();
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
