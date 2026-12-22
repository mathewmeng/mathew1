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
  {
    id: "matcha-bunny",
    name: "抹茶兔",
    badge: "療癒茶茶派",
    accent: "#65a30d",
    darkBg: false,
    bg565: 0xd776,
    lines: [
      "蹦蹦～泡杯溫熱抹茶配點心，今天也要輕輕鬆鬆前進喔！",
      "耳朵豎起來了！需要我陪你一起專心十分鐘嗎？",
    ],
  },
  {
    id: "peach-bear",
    name: "蜜桃熊",
    badge: "暖心應援團",
    accent: "#fb923c",
    darkBg: false,
    bg565: 0xfd74,
    lines: [
      "抱抱～你今天已經做得很棒囉，休息一下再出發吧！",
      "嗡嗡～蜂蜜能量滿格，隨時準備為你加油打氣！",
    ],
  },
  {
    id: "salt-whale",
    name: "海鹽鯨",
    badge: "海洋說書人",
    accent: "#0ea5e9",
    darkBg: false,
    bg565: 0x8eb9,
    lines: [
      "呼嚕～像大海一樣慢慢深呼吸，煩惱會被海浪輕輕帶走喔！",
      "藍鯨的心跳一次能傳很遠呢，我也在這裡陪著你～",
    ],
  },
  {
    id: "boba-penguin",
    name: "奶茶企鵝",
    badge: "珍珠元氣王",
    accent: "#b45309",
    darkBg: false,
    bg565: 0xc52d,
    lines: [
      "呷哩～今天心情要半糖少冰還是全糖滿分呢？",
      "搖搖晃晃小企鵝報到！做完作業記得喝口水喔！",
    ],
  },
  {
    id: "aurora-fox",
    name: "極光狐",
    badge: "星夜謎題家",
    accent: "#8b5cf6",
    darkBg: false,
    bg565: 0xb4ff,
    lines: [
      "閃閃發亮！北極光帶來一個好問題：你猜貓咪和狐狸誰跑得快？",
      "保持好奇心，每一天都藏著像極光一樣的小驚喜！",
    ],
  },
  {
    id: "capybara-zen",
    name: "卡皮巴拉",
    badge: "佛系小橘子",
    accent: "#f97316",
    darkBg: false,
    bg565: 0xe54c,
    lines: [
      "……我也要摸摸！摸完心情馬上變超好喔。",
      "不管發生什麼事，先發個呆、再慢慢來就對了。",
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
// 7 Studio-Illustrated, Full-Bleed Edge-to-Edge Pet Faces
// (The entire 466x466 round screen IS the pet's face!)
// ==========================================

// 1. ShibaAstro (星際柴犬) — Full-Bleed Golden Shiba Face + Cream Muzzle + Subtle Stardust
function drawShibaAstro(look, eyeY, blink, happy, t, squish, blowing) {
  ctx.save();

  const breath = Math.sin(TAU * (t % 3200) / 3200) * 3;
  const hy = 233 + squish * 0.55 + breath * 0.5;

  // Full-bleed golden-amber Shiba fur face filling the entire 466x466 circle
  const furG = ctx.createRadialGradient(CX - 36, hy - 86, 28, CX, hy + 20, 260);
  furG.addColorStop(0, "#ffe494");
  furG.addColorStop(0.45, "#f5ae3d");
  furG.addColorStop(0.84, "#d9821e");
  furG.addColorStop(1, "#b45e10");
  ctx.fillStyle = furG;
  ctx.fillRect(0, 0, 466, 466);

  // Subtle warm top-rim ear warmth (peeking softly at upper left & right corners of face)
  for (const side of [-1, 1]) {
    const ex = CX + side * 144;
    const ey = 62 + squish * 0.3;
    const earG = ctx.createRadialGradient(ex, ey, 8, ex, ey, 68);
    earG.addColorStop(0, "rgba(247, 168, 138, 0.72)");
    earG.addColorStop(0.55, "rgba(218, 130, 88, 0.36)");
    earG.addColorStop(1, "rgba(218, 130, 88, 0)");
    ctx.fillStyle = earG;
    ctx.beginPath();
    ctx.ellipse(ex, ey, 64, 52, side * 0.48, 0, TAU);
    ctx.fill();
  }

  // Soft overhead studio sheen on forehead
  const sheen = ctx.createRadialGradient(CX - 28, 76, 12, CX - 10, 108, 150);
  sheen.addColorStop(0, "rgba(255, 252, 224, 0.42)");
  sheen.addColorStop(1, "rgba(255, 252, 224, 0)");
  ctx.fillStyle = sheen;
  ctx.beginPath();
  ctx.ellipse(CX - 14, 98, 146, 66, -0.1, 0, TAU);
  ctx.fill();

  // Edge-to-edge cream heart-shaped Shiba muzzle & cheek fur covering lower half
  const creamG = ctx.createRadialGradient(CX, hy + 46, 20, CX, hy + 108, 255);
  creamG.addColorStop(0, "#fffef8");
  creamG.addColorStop(0.62, "#fdf1da");
  creamG.addColorStop(1, "#e8cba0");
  ctx.fillStyle = creamG;
  ctx.beginPath();
  ctx.moveTo(CX, hy + 4);
  ctx.bezierCurveTo(CX + 44, hy - 18, CX + 116, hy - 10, CX + 186, hy + 20);
  ctx.bezierCurveTo(CX + 236, hy + 44, CX + 250, hy + 110, CX + 250, hy + 250);
  ctx.lineTo(CX - 250, hy + 250);
  ctx.bezierCurveTo(CX - 250, hy + 110, CX - 236, hy + 44, CX - 186, hy + 20);
  ctx.bezierCurveTo(CX - 116, hy - 10, CX - 44, hy - 18, CX, hy + 4);
  ctx.closePath();
  ctx.fill();

  // Subtle soft chin vignette along bottom edge
  const chinShad = ctx.createLinearGradient(0, 392, 0, 466);
  chinShad.addColorStop(0, "rgba(176, 108, 42, 0)");
  chinShad.addColorStop(1, "rgba(148, 86, 28, 0.24)");
  ctx.fillStyle = chinShad;
  ctx.fillRect(0, 392, 466, 74);

  // Subtle playful "星際" twinkling stardust freckles near forehead/temples
  const stars = [
    [CX - 142, 148, 8, 0],
    [CX + 148, 138, 9, 1.5],
    [CX + 126, 168, 5, 2.8],
    [CX - 118, 118, 5.5, 4.1],
  ];
  for (const [sx, sy, sz, phase] of stars) {
    const tw = 0.55 + 0.45 * Math.sin(t * 0.0032 + phase);
    drawCrossStar(sx, sy, sz * (0.8 + 0.25 * tw), tw * 0.85, "#fff8d6");
  }

  // Iconic fluffy cream Shiba eyebrows
  for (const side of [-1, 1]) {
    const bx = CX + side * 80 + look * 0.35;
    const by = eyeY - 62 + breath * 0.5;
    const browG = ctx.createRadialGradient(bx, by - 4, 3, bx, by, 26);
    browG.addColorStop(0, "#fffff8");
    browG.addColorStop(1, "#f4dfa8");
    ctx.fillStyle = browG;
    ctx.beginPath();
    ctx.ellipse(bx, by, 25, 17, side * 0.22, 0, TAU);
    ctx.fill();
  }

  // Soft radial-gradient rosy blush on wide cheeks
  drawSoftBlush(CX - 134, hy + 56, 48, 32, "255, 122, 142", blowing ? 0.72 : 0.5);
  drawSoftBlush(CX + 134, hy + 56, 48, 32, "255, 122, 142", blowing ? 0.72 : 0.5);

  // Large glossy deep espresso eyes with warm amber lower iris crescent
  for (const side of [-1, 1]) {
    const ex = CX + side * 88 + look;
    const ey = eyeY - 4 + breath * 0.5;
    drawGlossyEye(ex, ey, 30, 33, blink, {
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
  const muzzleG = ctx.createRadialGradient(CX, hy + 48, 6, CX, hy + 56, 68);
  muzzleG.addColorStop(0, "rgba(255, 255, 255, 0.72)");
  muzzleG.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = muzzleG;
  ctx.beginPath();
  ctx.ellipse(CX, hy + 54, 68, 44, 0, 0, TAU);
  ctx.fill();

  // Mouth (blowing 'o', happy open tongue grin, or smooth curved 'w')
  const ny = hy + 38;
  if (blowing) {
    ctx.fillStyle = "#4a241b";
    ctx.beginPath();
    ctx.ellipse(CX, ny + 38, 12, 14, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#ff9bb3";
    ctx.beginPath();
    ctx.ellipse(CX, ny + 43, 7.5, 6, 0, 0, TAU);
    ctx.fill();
  } else if (happy) {
    ctx.fillStyle = "#4a2018";
    ctx.beginPath();
    ctx.moveTo(CX - 32, ny + 22);
    ctx.quadraticCurveTo(CX, ny + 28, CX + 32, ny + 22);
    ctx.bezierCurveTo(CX + 30, ny + 64, CX - 30, ny + 64, CX - 32, ny + 22);
    ctx.closePath();
    ctx.fill();
    const tongueG = ctx.createLinearGradient(CX, ny + 36, CX, ny + 60);
    tongueG.addColorStop(0, "#ff99b8");
    tongueG.addColorStop(1, "#f05a84");
    ctx.fillStyle = tongueG;
    ctx.beginPath();
    ctx.ellipse(CX, ny + 48, 18, 11, 0, 0, TAU);
    ctx.fill();
    drawSmoothSmileW(CX, ny + 20, 36, 13, "#2f1710", 5.6);
  } else {
    ctx.strokeStyle = "#331a12";
    ctx.lineWidth = 5.2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(CX, ny + 10);
    ctx.lineTo(CX, ny + 24);
    ctx.stroke();
    drawSmoothSmileW(CX, ny + 24, 38, 19, "#331a12", 5.6);
  }

  // Glossy 3D button nose with specular highlight
  const noseG = ctx.createRadialGradient(CX - 6, ny - 7, 2, CX, ny, 22);
  noseG.addColorStop(0, "#5c3a2e");
  noseG.addColorStop(0.45, "#26140f");
  noseG.addColorStop(1, "#120806");
  ctx.fillStyle = noseG;
  ctx.beginPath();
  ctx.moveTo(CX - 20, ny - 8);
  ctx.quadraticCurveTo(CX, ny - 16, CX + 20, ny - 8);
  ctx.quadraticCurveTo(CX + 22, ny + 10, CX, ny + 15);
  ctx.quadraticCurveTo(CX - 22, ny + 10, CX - 20, ny - 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.78)";
  ctx.beginPath();
  ctx.ellipse(CX - 7, ny - 6, 7, 3.6, -0.3, 0, TAU);
  ctx.fill();

  ctx.restore();
}

// 2. MintDino (薄荷恐龍) — Full-Bleed Soft Spherical Mint Face + Top Coral Crests + Dino Grin
function drawMintDino(look, eyeY, blink, happy, t, squish, blowing) {
  ctx.save();

  const bob = Math.sin(TAU * (t % 2200) / 2200) * 3;
  const hy = 236 + squish * 0.55 + bob * 0.4;

  // Full-bleed luminous mint-green face filling the entire 466x466 circle
  const dinoG = ctx.createRadialGradient(CX - 48, hy - 86, 30, CX, hy + 20, 260);
  dinoG.addColorStop(0, "#b8ffda");
  dinoG.addColorStop(0.48, "#62de9c");
  dinoG.addColorStop(0.84, "#34b474");
  dinoG.addColorStop(1, "#1f8c56");
  ctx.fillStyle = dinoG;
  ctx.fillRect(0, 0, 466, 466);

  // Cute coral-peach rounded dorsal crests peeking softly from top rim
  const crests = [
    { x: CX - 86, y: 34 + bob * 0.4, rx: 30, ry: 34, rot: -0.32 },
    { x: CX, y: 18 + bob * 0.4, rx: 36, ry: 40, rot: 0 },
    { x: CX + 86, y: 34 + bob * 0.4, rx: 30, ry: 34, rot: 0.32 },
  ];
  for (const c of crests) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    const cg = ctx.createRadialGradient(-8, -8, 4, 0, 0, c.ry);
    cg.addColorStop(0, "#ffc0ad");
    cg.addColorStop(0.55, "#ff7d6b");
    cg.addColorStop(1, "#dc4f43");
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.ellipse(0, 0, c.rx, c.ry, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
    ctx.beginPath();
    ctx.ellipse(-c.rx * 0.28, -c.ry * 0.28, c.rx * 0.26, c.ry * 0.16, -0.4, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  // Wide edge-to-edge pale-mint snout & lower face patch
  const snoutG = ctx.createRadialGradient(CX, hy + 58, 22, CX, hy + 115, 220);
  snoutG.addColorStop(0, "#f4fff9");
  snoutG.addColorStop(0.65, "#d8fbe8");
  snoutG.addColorStop(1, "#a2e5c1");
  ctx.fillStyle = snoutG;
  ctx.beginPath();
  ctx.ellipse(CX, hy + 136, 228, 134, 0, 0, TAU);
  ctx.fill();

  // Subtle top forehead sheen
  const sheen = ctx.createRadialGradient(CX - 34, 88, 12, CX - 10, 114, 140);
  sheen.addColorStop(0, "rgba(255, 255, 255, 0.36)");
  sheen.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = sheen;
  ctx.beginPath();
  ctx.ellipse(CX - 18, 108, 134, 58, -0.1, 0, TAU);
  ctx.fill();

  // Warm peach radial blush + cute freckles
  drawSoftBlush(CX - 134, hy + 36, 48, 32, "255, 132, 122", blowing ? 0.72 : 0.52);
  drawSoftBlush(CX + 134, hy + 36, 48, 32, "255, 132, 122", blowing ? 0.72 : 0.52);
  ctx.fillStyle = "rgba(32, 122, 78, 0.44)";
  for (const [fx, fy] of [[CX - 118, hy + 16], [CX - 100, hy + 24], [CX + 118, hy + 16], [CX + 100, hy + 24]]) {
    ctx.beginPath();
    ctx.arc(fx, fy, 4.4, 0, TAU);
    ctx.fill();
  }

  // Big glossy sparkling eyes
  for (const side of [-1, 1]) {
    const ex = CX + side * 88 + look;
    const ey = eyeY - 6 + bob * 0.5;
    drawGlossyEye(ex, ey, 30, 33, blink, {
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
  const my = hy + 46;
  ctx.fillStyle = "#194a39";
  ctx.beginPath(); ctx.ellipse(CX - 22, my - 18, 6, 4.2, -0.3, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(CX + 22, my - 18, 6, 4.2, 0.3, 0, TAU); ctx.fill();

  if (blowing) {
    ctx.fillStyle = "#194a39";
    ctx.beginPath();
    ctx.ellipse(CX, my + 24, 13, 15, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#ff9bb3";
    ctx.beginPath();
    ctx.ellipse(CX, my + 30, 8, 6, 0, 0, TAU);
    ctx.fill();
  } else {
    ctx.save();
    ctx.fillStyle = happy ? "#214e3d" : "#183e31";
    ctx.beginPath();
    ctx.moveTo(CX - 56, my + 8);
    ctx.quadraticCurveTo(CX, my + 16, CX + 56, my + 8);
    ctx.bezierCurveTo(CX + 46, my + (happy ? 52 : 40), CX - 46, my + (happy ? 52 : 40), CX - 56, my + 8);
    ctx.closePath();
    ctx.fill();

    // Cute soft pink tongue inside grin
    ctx.fillStyle = "#ff94a8";
    ctx.beginPath();
    ctx.ellipse(CX, my + (happy ? 36 : 29), 22, 10, 0, 0, TAU);
    ctx.fill();

    // Rounded cute white dino fang
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(CX + 18, my + 12);
    ctx.lineTo(CX + 34, my + 11);
    ctx.quadraticCurveTo(CX + 28, my + 32, CX + 18, my + 12);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

// 3. BerryMochi (草莓麻糬貓) — Full-Bleed Soft Mochi Cat Face + Tabby Marks + Glossy Anime Eyes
function drawBerryMochi(look, eyeY, blink, happy, t, squish, blowing, purring) {
  ctx.save();

  const earPerk = purring ? 3 * Math.sin(t * 0.02) : 0;
  const hy = 236 + squish * 0.55;

  // Full-bleed creamy strawberry-milk plush face
  const mochiG = ctx.createRadialGradient(CX - 34, hy - 86, 28, CX, hy + 20, 260);
  mochiG.addColorStop(0, "#fffafc");
  mochiG.addColorStop(0.5, "#ffe4ef");
  mochiG.addColorStop(0.84, "#f7bfd5");
  mochiG.addColorStop(1, "#e292b2");
  ctx.fillStyle = mochiG;
  ctx.fillRect(0, 0, 466, 466);

  // Soft inner-ear pink warmth peeking subtly along upper rim
  for (const side of [-1, 1]) {
    const ex = CX + side * 140;
    const ey = 64 + earPerk;
    const earG = ctx.createRadialGradient(ex, ey, 8, ex, ey, 68);
    earG.addColorStop(0, "rgba(244, 114, 168, 0.55)");
    earG.addColorStop(0.6, "rgba(244, 114, 168, 0.2)");
    earG.addColorStop(1, "rgba(244, 114, 168, 0)");
    ctx.fillStyle = earG;
    ctx.beginPath();
    ctx.ellipse(ex, ey, 66, 48, side * 0.45, 0, TAU);
    ctx.fill();
  }

  // Gentle floating star sparkles on cheeks/temples
  const sp = [[94, 132, 7, 0], [374, 128, 7.5, 1.8]];
  for (const [sx, sy, sz, ph] of sp) {
    const a = 0.45 + 0.5 * Math.sin(t * 0.003 + ph);
    drawCrossStar(sx, sy, sz, a * 0.85, "#ffffff");
  }

  // Soft forehead tabby marks
  ctx.fillStyle = "rgba(224, 118, 160, 0.42)";
  for (const [ox, h] of [[-38, 44], [0, 56], [38, 44]]) {
    ctx.beginPath();
    ctx.roundRect(CX + ox - 9, 26 + squish * 0.3, 18, h, 9);
    ctx.fill();
  }

  // Dreamy radial cheek glow
  const blushR = blowing ? 58 : 48;
  drawSoftBlush(CX - 134, hy + 40, blushR, 32, "244, 114, 168", blowing ? 0.76 : 0.56);
  drawSoftBlush(CX + 134, hy + 40, blushR, 32, "244, 114, 168", blowing ? 0.76 : 0.56);

  // Cute subtle cat whiskers hugging cheeks
  ctx.save();
  ctx.strokeStyle = "rgba(180, 92, 128, 0.38)";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(CX + side * 144, hy + 28);
    ctx.lineTo(CX + side * 196, hy + 20);
    ctx.moveTo(CX + side * 146, hy + 46);
    ctx.lineTo(CX + side * 202, hy + 48);
    ctx.stroke();
  }
  ctx.restore();

  // Giant glossy anime eyes
  const ey = eyeY - 2 + squish * 0.55;
  for (const side of [-1, 1]) {
    const ex = CX + side * 92 + look;
    drawGlossyEye(ex, ey, 33, 36, blink, {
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
  const my = hy + 34;
  const noseG = ctx.createRadialGradient(CX - 3, my - 7, 1.5, CX, my - 3, 14);
  noseG.addColorStop(0, "#ff99bf");
  noseG.addColorStop(1, "#d94f82");
  ctx.fillStyle = noseG;
  ctx.beginPath();
  ctx.moveTo(CX - 12, my - 8);
  ctx.quadraticCurveTo(CX, my - 13, CX + 12, my - 8);
  ctx.quadraticCurveTo(CX + 9, my + 4, CX, my + 6);
  ctx.quadraticCurveTo(CX - 9, my + 4, CX - 12, my - 8);
  ctx.closePath();
  ctx.fill();

  if (blowing) {
    ctx.fillStyle = "#4b1f34";
    ctx.beginPath();
    ctx.ellipse(CX, my + 30, 12, 13.5, 0, 0, TAU);
    ctx.fill();
  } else if (happy) {
    ctx.fillStyle = "#4b1f34";
    ctx.beginPath();
    ctx.moveTo(CX - 30, my + 16);
    ctx.quadraticCurveTo(CX, my + 21, CX + 30, my + 16);
    ctx.bezierCurveTo(CX + 26, my + 56, CX - 26, my + 56, CX - 30, my + 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ff8fb8";
    ctx.beginPath();
    ctx.ellipse(CX, my + 40, 16, 10, 0, 0, TAU);
    ctx.fill();
    drawSmoothSmileW(CX, my + 14, 34, 13, "#3d1829", 5.6);
  } else {
    drawSmoothSmileW(CX, my + 16, 36, 18, "#3d1829", 5.6);
  }

  ctx.restore();
}

// 4. CloudCapy (雲朵小水豚) — Full-Bleed Velvety Capybara Face + Wide Snout + Glossy Tangerine
function drawCloudCapy(look, eyeY, blink, happy, t, tilt, squish, bonkAge, blowing) {
  ctx.save();

  const hy = 236 + squish * 0.5;

  // Full-bleed warm velvety capybara fur face filling the entire 466x466 circle
  const furG = ctx.createRadialGradient(CX - 38, hy - 86, 32, CX, hy + 20, 265);
  furG.addColorStop(0, "#eac69c");
  furG.addColorStop(0.5, "#c79767");
  furG.addColorStop(0.86, "#9a6c40");
  furG.addColorStop(1, "#744c28");
  ctx.fillStyle = furG;
  ctx.fillRect(0, 0, 466, 466);

  // Soft overhead studio sheen
  const sheen = ctx.createRadialGradient(CX - 28, 102, 14, CX - 10, 128, 150);
  sheen.addColorStop(0, "rgba(255, 240, 218, 0.28)");
  sheen.addColorStop(1, "rgba(255, 240, 218, 0)");
  ctx.fillStyle = sheen;
  ctx.beginPath();
  ctx.ellipse(CX - 14, 122, 140, 60, -0.08, 0, TAU);
  ctx.fill();

  // Edge-to-edge cozy wide cream-tan snout covering lower half
  const snoutG = ctx.createRadialGradient(CX, hy + 52, 20, CX, hy + 110, 210);
  snoutG.addColorStop(0, "#f7e2c6");
  snoutG.addColorStop(0.65, "#dfb98e");
  snoutG.addColorStop(1, "#b88c5d");
  ctx.fillStyle = snoutG;
  ctx.beginPath();
  ctx.ellipse(CX, hy + 118, 186, 126, 0, 0, TAU);
  ctx.fill();

  // Subtle warm cheeks
  drawSoftBlush(CX - 134, hy + 38, 44, 28, "235, 132, 110", 0.36);
  drawSoftBlush(CX + 134, hy + 38, 44, 28, "235, 132, 110", 0.36);

  // 3D-shaded glossy tangerine balanced gently on forehead
  let bounce = 0;
  if (bonkAge < 650) bounce = Math.sin((bonkAge / 650) * Math.PI) * 26;
  const blowLean = blowing ? 20 : 0;
  const ox = CX + tilt * 24 + blowLean + look * 0.25;
  const oy = 84 + squish * 0.4 - bounce;

  // Soft contact shadow under tangerine
  const shadScale = Math.max(0.45, 1 - bounce / 45);
  ctx.fillStyle = "rgba(82, 46, 18, 0.32)";
  ctx.beginPath();
  ctx.ellipse(ox, 118 + squish * 0.4, 34 * shadScale, 8 * shadScale, 0, 0, TAU);
  ctx.fill();

  // Tangerine 3D sphere
  const tanG = ctx.createRadialGradient(ox - 12, oy - 14, 5, ox, oy, 38);
  tanG.addColorStop(0, "#ffdc66");
  tanG.addColorStop(0.42, "#ff931e");
  tanG.addColorStop(0.84, "#e06200");
  tanG.addColorStop(1, "#a83f00");
  ctx.fillStyle = tanG;
  ctx.beginPath();
  ctx.ellipse(ox, oy, 38, 34, 0, 0, TAU);
  ctx.fill();

  // Tangerine glossy highlight
  ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
  ctx.beginPath();
  ctx.ellipse(ox - 13, oy - 13, 11, 6, -0.5, 0, TAU);
  ctx.fill();

  // Stem + curved 3D-shaded green leaf
  ctx.strokeStyle = "#6e4726";
  ctx.lineWidth = 4.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(ox, oy - 31);
  ctx.lineTo(ox + 1, oy - 42);
  ctx.stroke();

  const leafG = ctx.createLinearGradient(ox + 2, oy - 46, ox + 32, oy - 30);
  leafG.addColorStop(0, "#86efac");
  leafG.addColorStop(0.55, "#22c55e");
  leafG.addColorStop(1, "#15803d");
  ctx.fillStyle = leafG;
  ctx.beginPath();
  ctx.moveTo(ox + 2, oy - 38);
  ctx.bezierCurveTo(ox + 12, oy - 56, ox + 34, oy - 52, ox + 34, oy - 36);
  ctx.bezierCurveTo(ox + 24, oy - 27, ox + 10, oy - 29, ox + 2, oy - 38);
  ctx.closePath();
  ctx.fill();

  // Iconic chill shaded half-lidded capybara eyes (scaled up for full-bleed face)
  const ey = eyeY + 8 + squish * 0.5;
  for (const side of [-1, 1]) {
    const ex = CX + side * 96 + look * 0.7;
    if (blowing) {
      drawSmoothSquintEye(ex, ey, side > 0, "#3b2314");
    } else if (happy) {
      ctx.strokeStyle = "#3b2314";
      ctx.lineWidth = 8;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(ex - 30, ey + 4);
      ctx.quadraticCurveTo(ex, ey - 16, ex + 30, ey + 4);
      ctx.stroke();
    } else if (blink < 0.25) {
      ctx.strokeStyle = "#3b2314";
      ctx.lineWidth = 7.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(ex - 32, ey);
      ctx.lineTo(ex + 32, ey);
      ctx.stroke();
    } else {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(ex, ey + 2, 32, 16, 0, 0, TAU);
      ctx.fillStyle = "#2d1a0f";
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.beginPath();
      ctx.arc(ex - 9, ey + 5, 4.8, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "#c49464";
      ctx.fillRect(ex - 36, ey - 20, 72, 20);
      ctx.strokeStyle = "#3b2314";
      ctx.lineWidth = 6.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(ex - 34, ey - 2);
      ctx.quadraticCurveTo(ex, ey - 5, ex + 34, ey - 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Wide capybara snout nostrils & serene mouth
  const ny = hy + 46;
  ctx.fillStyle = "#3b2314";
  ctx.beginPath(); ctx.ellipse(196, ny, 12.5, 7, -0.22, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(270, ny, 12.5, 7, 0.22, 0, TAU); ctx.fill();

  if (blowing) {
    ctx.strokeStyle = "#3b2314";
    ctx.lineWidth = 5.6;
    ctx.beginPath();
    ctx.arc(CX, ny + 40, 12, 0, TAU);
    ctx.stroke();
  } else {
    ctx.strokeStyle = "#3b2314";
    ctx.lineWidth = 5.8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(CX, ny + 14);
    ctx.lineTo(CX, ny + 34);
    ctx.moveTo(CX - 30, ny + 48);
    ctx.quadraticCurveTo(CX - 10, ny + 42, CX, ny + 34);
    ctx.quadraticCurveTo(CX + 10, ny + 42, CX + 30, ny + 48);
    ctx.stroke();
  }

  ctx.restore();
}

// 5. PixelSprite (像素精靈) — Full-Bleed Retro CRT Face with Larger Expressive Neon Pixels
function drawPixelSprite(look, eyeY, blink, happy, t, squish, blowing) {
  ctx.save();

  // Deep CRT arcade radial phosphor backdrop filling the entire circle
  const bg = ctx.createRadialGradient(CX, CY, 30, CX, CY, 250);
  bg.addColorStop(0, "#142048");
  bg.addColorStop(0.58, "#080c1f");
  bg.addColorStop(1, "#02030a");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 466, 466);

  // Soft ambient cyan-magenta phosphor bloom behind face
  const bloom = ctx.createRadialGradient(CX, CY, 20, CX, CY, 195);
  bloom.addColorStop(0, "rgba(34, 211, 238, 0.2)");
  bloom.addColorStop(0.6, "rgba(232, 121, 249, 0.1)");
  bloom.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = bloom;
  ctx.fillRect(0, 0, 466, 466);

  const p = 14;
  const px = Math.trunc(look / 6) * 6;
  const py = eyeY - 12 + squish;

  const drawGlowPixel = (x, y, w, h, fill, glow) => {
    ctx.save();
    ctx.shadowColor = glow;
    ctx.shadowBlur = 16;
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    ctx.fillRect(x, y, w, 4);
    ctx.restore();
  };

  // Floating animated glowing pixel sparkles near forehead
  const bob = (Math.trunc(t / 320) % 2) ? -6 : 6;
  drawGlowPixel(90, 96 + bob, 12, 12, "#fde047", "#facc15");
  drawGlowPixel(78, 108 + bob, 36, 12, "#fde047", "#facc15");
  drawGlowPixel(90, 120 + bob, 12, 12, "#fde047", "#facc15");

  drawGlowPixel(364, 96 - bob, 12, 12, "#f472b6", "#ec4899");
  drawGlowPixel(352, 108 - bob, 36, 12, "#f472b6", "#ec4899");
  drawGlowPixel(364, 120 - bob, 12, 12, "#f472b6", "#ec4899");

  // Bigger neon magenta pixel cheeks
  drawGlowPixel(76 + px, py + 72, 46, 16, "#f43f8e", "#ec4899");
  drawGlowPixel(344 + px, py + 72, 46, 16, "#f43f8e", "#ec4899");

  // Larger expressive neon cyan LED pixel eyes
  for (const side of [-1, 1]) {
    const ex = CX + side * 88 + px;
    if (blowing) {
      drawGlowPixel(ex - 24, py - 8, 48, p, "#22d3ee", "#06b6d4");
      drawGlowPixel(ex - 8, py - 24, 16, 16, "#22d3ee", "#06b6d4");
    } else if (happy) {
      drawGlowPixel(ex - 30, py + 6, p, p, "#22d3ee", "#06b6d4");
      drawGlowPixel(ex - 16, py - 10, 32, p, "#22d3ee", "#06b6d4");
      drawGlowPixel(ex + 16, py + 6, p, p, "#22d3ee", "#06b6d4");
    } else if (blink < 0.25) {
      drawGlowPixel(ex - 32, py, 64, p, "#22d3ee", "#06b6d4");
    } else {
      drawGlowPixel(ex - 24, py - 32, 48, 64, "#22d3ee", "#06b6d4");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(ex - 16, py - 24, 16, 16);
      ctx.fillStyle = "rgba(255,255,255,0.68)";
      ctx.fillRect(ex + 6, py + 12, 8, 8);
    }
  }

  // Bold neon pixel mouth
  const my = py + 82;
  if (blowing) {
    drawGlowPixel(217 + Math.trunc(px / 2), my, 32, 32, "#22d3ee", "#06b6d4");
    ctx.fillStyle = "#080c1f";
    ctx.fillRect(225 + Math.trunc(px / 2), my + 8, 16, 16);
  } else if (happy) {
    drawGlowPixel(187 + Math.trunc(px / 2), my, 14, 14, "#22d3ee", "#06b6d4");
    drawGlowPixel(201 + Math.trunc(px / 2), my + 14, 64, 14, "#22d3ee", "#06b6d4");
    drawGlowPixel(265 + Math.trunc(px / 2), my, 14, 14, "#22d3ee", "#06b6d4");
  } else {
    drawGlowPixel(201 + Math.trunc(px / 2), my + 10, 64, 12, "#22d3ee", "#06b6d4");
  }

  // Subtle CRT scanlines overlay
  ctx.fillStyle = "rgba(0, 0, 0, 0.2)";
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

// 7. CyberBot (霓虹賽博機) — Full-Bleed Deep-Glass Holographic Face (NO inner visor box!)
function drawCyberBot(look, eyeY, blink, happy, t, level, squish, blowing) {
  ctx.save();

  // Full-bleed sleek deep-glass cyber face filling the entire 466x466 circle
  const bg = ctx.createRadialGradient(CX - 30, 150, 26, CX, CY, 255);
  bg.addColorStop(0, "#0d2545");
  bg.addColorStop(0.55, "#051226");
  bg.addColorStop(1, "#01050c");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 466, 466);

  // Subtle fine micro-grid texture across full face
  ctx.strokeStyle = "rgba(56, 189, 248, 0.065)";
  ctx.lineWidth = 1;
  for (let gx = 40; gx < 466; gx += 46) {
    ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, 466); ctx.stroke();
  }
  for (let gy = 40; gy < 466; gy += 46) {
    ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(466, gy); ctx.stroke();
  }

  // Large luminous cyan LED-matrix eyes directly on the full screen
  const ey = eyeY + 8 + squish;
  for (const side of [-1, 1]) {
    const ex = CX + side * 94 + look * 0.85;
    ctx.save();
    ctx.shadowColor = "#22d3ee";
    ctx.shadowBlur = 28;
    if (blowing) {
      drawSmoothSquintEye(ex, ey, side > 0, "#67e8f9", "#22d3ee");
    } else if (happy) {
      ctx.strokeStyle = "#67e8f9";
      ctx.lineWidth = 13;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(ex - 38, ey + 14);
      ctx.quadraticCurveTo(ex, ey - 30, ex + 38, ey + 14);
      ctx.stroke();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 5;
      ctx.stroke();
    } else if (blink < 0.22) {
      ctx.fillStyle = "#22d3ee";
      ctx.beginPath(); ctx.roundRect(ex - 38, ey - 5, 76, 10, 5); ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.roundRect(ex - 30, ey - 2.5, 60, 5, 2.5); ctx.fill();
    } else {
      const eh = 24 + 72 * blink;
      const ledG = ctx.createLinearGradient(ex, ey - eh / 2, ex, ey + eh / 2);
      ledG.addColorStop(0, "#a5f3fc");
      ledG.addColorStop(0.5, "#22d3ee");
      ledG.addColorStop(1, "#0284c7");
      ctx.fillStyle = ledG;
      ctx.beginPath();
      ctx.roundRect(ex - 39, ey - eh / 2, 78, eh, 18);
      ctx.fill();

      // Glowing white inner LED core
      ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
      ctx.beginPath();
      ctx.roundRect(ex - 28, ey - eh / 2 + 8, 56, eh - 16, 12);
      ctx.fill();

      // Crisp segmented LED scanlines
      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(4, 20, 38, 0.45)";
      for (let sy = ey - eh / 2 + 12; sy < ey + eh / 2 - 8; sy += 10) {
        ctx.fillRect(ex - 39, sy, 78, 2);
      }
    }
    ctx.restore();
  }

  // Soft glowing neon cheek blush bars when happy / idle
  drawSoftBlush(CX - 144, ey + 68, 42, 22, happy ? "244, 114, 182" : "56, 189, 248", happy ? 0.56 : 0.24);
  drawSoftBlush(CX + 144, ey + 68, 42, 22, happy ? "244, 114, 182" : "56, 189, 248", happy ? 0.56 : 0.24);

  // Cute glowing audio EQ wave acting as the robot's mouth across the lower face
  const barCount = 9;
  const barW = 14;
  const gap = 10;
  const totalW = barCount * barW + (barCount - 1) * gap;
  const startX = CX - totalW / 2;
  for (let i = 0; i < barCount; ++i) {
    const centerDist = Math.abs(i - (barCount - 1) / 2);
    const wave = 0.5 + 0.5 * Math.sin(t * 0.008 + i * 0.72);
    const maxH = happy ? 34 : 26;
    const h = Math.max(8, (1 - centerDist * 0.14) * (10 + (level + wave * 0.6) * maxH));
    const bx = startX + i * (barW + gap);
    const by = 326 - h / 2;
    const col = i === 0 || i === barCount - 1 ? "#f472b6" : (centerDist < 1.8 ? "#5eead4" : "#38bdf8");
    ctx.save();
    ctx.shadowColor = col;
    ctx.shadowBlur = 12;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.roundRect(bx, by, barW, h, barW / 2);
    ctx.fill();
    ctx.restore();
  }

  // Soft diagonal curved glass reflection sheen
  const glintG = ctx.createLinearGradient(60, 0, 260, 260);
  glintG.addColorStop(0, "rgba(255, 255, 255, 0.12)");
  glintG.addColorStop(0.45, "rgba(255, 255, 255, 0.03)");
  glintG.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = glintG;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(250, 0);
  ctx.lineTo(90, 466);
  ctx.lineTo(0, 466);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

// 8. MatchaBunny (抹茶兔) — Full-Bleed Creamy Matcha Bunny Face
function drawMatchaBunny(look, eyeY, blink, happy, t, squish, blowing) {
  ctx.save();
  const hy = 236 + squish * 0.55;
  const bg = ctx.createRadialGradient(CX - 36, hy - 86, 28, CX, hy + 20, 260);
  bg.addColorStop(0, "#effce0"); bg.addColorStop(0.55, "#c5e89e"); bg.addColorStop(1, "#85ba62");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 466, 466);
  for (const side of [-1, 1]) {
    const ex = CX + side * 134, ey = 54 + squish * 0.3;
    const eg = ctx.createRadialGradient(ex, ey, 8, ex, ey, 68);
    eg.addColorStop(0, "rgba(255, 182, 200, 0.85)"); eg.addColorStop(1, "rgba(255, 182, 200, 0)");
    ctx.fillStyle = eg; ctx.beginPath(); ctx.ellipse(ex, ey, 62, 48, side * 0.35, 0, TAU); ctx.fill();
  }
  const snoutG = ctx.createRadialGradient(CX, hy + 68, 24, CX, hy + 128, 230);
  snoutG.addColorStop(0, "#ffffff"); snoutG.addColorStop(0.68, "#f8fdf2"); snoutG.addColorStop(1, "#d9ecc8");
  ctx.fillStyle = snoutG; ctx.beginPath(); ctx.ellipse(CX, hy + 140, 230, 140, 0, 0, TAU); ctx.fill();
  drawSoftBlush(CX - 134, hy + 40, 46, 30, "255, 146, 168", blowing ? 0.72 : 0.52);
  drawSoftBlush(CX + 134, hy + 40, 46, 30, "255, 146, 168", blowing ? 0.72 : 0.52);
  for (const side of [-1, 1]) {
    drawGlossyEye(CX + side * 88 + look, eyeY - 4, 30, 34, blink, {
      side, blowing, happy, inkTop: "#38281c", inkBot: "#140d08", irisGlow: "#86efac", strokeCol: "#261a11", lookShiftX: look,
    });
  }
  const ny = hy + 38;
  ctx.fillStyle = "#ff9bb5"; ctx.beginPath(); ctx.ellipse(CX, ny, 14, 9, 0, 0, TAU); ctx.fill();
  if (blowing) { ctx.fillStyle = "#2b1c12"; ctx.beginPath(); ctx.ellipse(CX, ny + 32, 11, 13, 0, 0, TAU); ctx.fill(); }
  else drawSmoothSmileW(CX, ny + 18, 34, 17, "#2b1c12", 5.4);
  ctx.restore();
}

// 9. PeachBear (蜜桃熊) — Full-Bleed Warm Honey-Peach Bear Face
function drawPeachBear(look, eyeY, blink, happy, t, squish, blowing) {
  ctx.save();
  const hy = 236 + squish * 0.55;
  const bg = ctx.createRadialGradient(CX - 36, hy - 86, 28, CX, hy + 20, 260);
  bg.addColorStop(0, "#ffe8cf"); bg.addColorStop(0.55, "#ffc292"); bg.addColorStop(1, "#e68e55");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 466, 466);
  const snoutG = ctx.createRadialGradient(CX, hy + 56, 20, CX, hy + 102, 175);
  snoutG.addColorStop(0, "#fffdf8"); snoutG.addColorStop(0.7, "#ffeed8"); snoutG.addColorStop(1, "#f2c89c");
  ctx.fillStyle = snoutG; ctx.beginPath(); ctx.ellipse(CX, hy + 82, 152, 108, 0, 0, TAU); ctx.fill();
  drawSoftBlush(CX - 134, hy + 34, 46, 30, "244, 114, 114", blowing ? 0.72 : 0.5);
  drawSoftBlush(CX + 134, hy + 34, 46, 30, "244, 114, 114", blowing ? 0.72 : 0.5);
  for (const side of [-1, 1]) {
    drawGlossyEye(CX + side * 88 + look, eyeY - 4, 29, 31, blink, {
      side, blowing, happy, inkTop: "#422316", inkBot: "#170a05", irisGlow: "#fb923c", strokeCol: "#2b1610", lookShiftX: look,
    });
  }
  const ny = hy + 42;
  ctx.fillStyle = "#3a1f14"; ctx.beginPath(); ctx.ellipse(CX, ny, 22, 14, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.6)"; ctx.beginPath(); ctx.ellipse(CX - 6, ny - 4, 6, 3, -0.3, 0, TAU); ctx.fill();
  if (blowing) { ctx.fillStyle = "#3a1f14"; ctx.beginPath(); ctx.ellipse(CX, ny + 36, 11, 12, 0, 0, TAU); ctx.fill(); }
  else {
    ctx.strokeStyle = "#3a1f14"; ctx.lineWidth = 5.4; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(CX, ny + 12); ctx.lineTo(CX, ny + 26); ctx.stroke();
    drawSmoothSmileW(CX, ny + 26, 32, 16, "#3a1f14", 5.4);
  }
  ctx.restore();
}

// 10. SaltWhale (海鹽鯨) — Full-Bleed Sea-Salt Sky Whale Face
function drawSaltWhale(look, eyeY, blink, happy, t, squish, blowing) {
  ctx.save();
  const hy = 236 + squish * 0.55;
  const bg = ctx.createRadialGradient(CX - 36, hy - 86, 28, CX, hy + 20, 260);
  bg.addColorStop(0, "#d6f2ff"); bg.addColorStop(0.55, "#83cef9"); bg.addColorStop(1, "#3b9de0");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 466, 466);
  const bellyG = ctx.createRadialGradient(CX, hy + 115, 24, CX, hy + 150, 235);
  bellyG.addColorStop(0, "#ffffff"); bellyG.addColorStop(0.75, "#eef9ff"); bellyG.addColorStop(1, "#c4e7fb");
  ctx.fillStyle = bellyG; ctx.beginPath(); ctx.ellipse(CX, hy + 175, 240, 130, 0, 0, TAU); ctx.fill();
  const dropBob = Math.sin(TAU * (t % 2400) / 2400) * 5;
  drawCrossStar(CX - 110, 108 + dropBob, 7, 0.85, "#e0f7ff");
  drawCrossStar(CX + 118, 96 - dropBob, 8, 0.9, "#e0f7ff");
  drawSoftBlush(CX - 134, hy + 38, 46, 28, "255, 160, 180", blowing ? 0.68 : 0.48);
  drawSoftBlush(CX + 134, hy + 38, 46, 28, "255, 160, 180", blowing ? 0.68 : 0.48);
  for (const side of [-1, 1]) {
    drawGlossyEye(CX + side * 98 + look, eyeY + 2, 27, 29, blink, {
      side, blowing, happy, inkTop: "#142a4f", inkBot: "#081226", irisGlow: "#38bdf8", strokeCol: "#0f2342", lookShiftX: look,
    });
  }
  const my = hy + 48;
  ctx.strokeStyle = "#0f2342"; ctx.lineWidth = 5.4; ctx.lineCap = "round";
  if (blowing) { ctx.fillStyle = "#0f2342"; ctx.beginPath(); ctx.arc(CX, my + 8, 12, 0, TAU); ctx.fill(); }
  else { ctx.beginPath(); ctx.moveTo(CX - 34, my); ctx.quadraticCurveTo(CX, my + 24, CX + 34, my); ctx.stroke(); }
  ctx.restore();
}

// 11. BobaPenguin (奶茶企鵝) — Full-Bleed Milk-Tea Cocoa & Cream Penguin Face
function drawBobaPenguin(look, eyeY, blink, happy, t, squish, blowing) {
  ctx.save();
  const hy = 236 + squish * 0.55;
  const bg = ctx.createRadialGradient(CX - 36, hy - 86, 28, CX, hy + 20, 260);
  bg.addColorStop(0, "#e3c099"); bg.addColorStop(0.55, "#c19263"); bg.addColorStop(1, "#8f6138");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 466, 466);
  const maskG = ctx.createRadialGradient(CX, hy + 30, 30, CX, hy + 80, 220);
  maskG.addColorStop(0, "#fffef8"); maskG.addColorStop(0.7, "#fff2dd"); maskG.addColorStop(1, "#edd0aa");
  ctx.fillStyle = maskG;
  ctx.beginPath(); ctx.arc(160, hy - 12, 134, 0, TAU); ctx.arc(306, hy - 12, 134, 0, TAU);
  ctx.fillRect(26, hy - 12, 414, 260); ctx.fill();
  drawSoftBlush(CX - 134, hy + 42, 46, 28, "249, 140, 120", blowing ? 0.72 : 0.5);
  drawSoftBlush(CX + 134, hy + 42, 46, 28, "249, 140, 120", blowing ? 0.72 : 0.5);
  for (const side of [-1, 1]) {
    drawGlossyEye(CX + side * 88 + look, eyeY - 4, 29, 32, blink, {
      side, blowing, happy, inkTop: "#3d2515", inkBot: "#170b04", irisGlow: "#d97706", strokeCol: "#2b180c", lookShiftX: look,
    });
  }
  const by = hy + 34;
  const beakG = ctx.createLinearGradient(CX, by - 18, CX, by + 24);
  beakG.addColorStop(0, "#ffd866"); beakG.addColorStop(1, "#f59e0b");
  ctx.fillStyle = beakG; ctx.beginPath(); ctx.ellipse(CX, by, 40, 22, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.6)"; ctx.beginPath(); ctx.ellipse(CX - 12, by - 8, 12, 4.5, -0.2, 0, TAU); ctx.fill();
  ctx.restore();
}

// 12. AuroraFox (極光狐) — Full-Bleed Lavender Twilight Fox Face
function drawAuroraFox(look, eyeY, blink, happy, t, squish, blowing) {
  ctx.save();
  const hy = 236 + squish * 0.55;
  const bg = ctx.createRadialGradient(CX - 36, hy - 86, 28, CX, hy + 20, 260);
  bg.addColorStop(0, "#e5dbff"); bg.addColorStop(0.52, "#b49cfc"); bg.addColorStop(1, "#7c5ee0");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 466, 466);
  const creamG = ctx.createRadialGradient(CX, hy + 82, 24, CX, hy + 138, 240);
  creamG.addColorStop(0, "#ffffff"); creamG.addColorStop(0.7, "#f5f0ff"); creamG.addColorStop(1, "#d9cef7");
  ctx.fillStyle = creamG;
  ctx.beginPath(); ctx.arc(108, hy + 72, 148, 0, TAU); ctx.arc(358, hy + 72, 148, 0, TAU);
  ctx.fillRect(0, hy + 76, 466, 180); ctx.fill();
  drawCrossStar(CX - 134, 118, 8, 0.8 + 0.2 * Math.sin(t * 0.004), "#a7f3d0");
  drawCrossStar(CX + 138, 110, 9, 0.8 + 0.2 * Math.cos(t * 0.004), "#a7f3d0");
  drawSoftBlush(CX - 134, hy + 38, 46, 28, "244, 114, 182", blowing ? 0.72 : 0.5);
  drawSoftBlush(CX + 134, hy + 38, 46, 28, "244, 114, 182", blowing ? 0.72 : 0.5);
  for (const side of [-1, 1]) {
    drawGlossyEye(CX + side * 88 + look, eyeY - 4, 29, 32, blink, {
      side, blowing, happy, inkTop: "#311d5c", inkBot: "#120926", irisGlow: "#5eead4", strokeCol: "#221242", lookShiftX: look,
    });
  }
  const ny = hy + 38;
  ctx.fillStyle = "#221242";
  ctx.beginPath(); ctx.moveTo(CX - 16, ny - 8); ctx.lineTo(CX + 16, ny - 8); ctx.quadraticCurveTo(CX, ny + 14, CX, ny + 14); ctx.closePath(); ctx.fill();
  if (blowing) { ctx.fillStyle = "#221242"; ctx.beginPath(); ctx.ellipse(CX, ny + 34, 10, 12, 0, 0, TAU); ctx.fill(); }
  else drawSmoothSmileW(CX, ny + 18, 34, 16, "#221242", 5.2);
  ctx.restore();
}

// 13. CapybaraZen (卡皮巴拉) — cute, warm, sweet-smiling full-bleed Capybara face!
function drawCapybaraZen(look, eyeY, blink, happy, t, squish, blowing) {
  ctx.save();
  const hy = 236 + squish * 0.55;
  const bg = ctx.createRadialGradient(CX - 30, hy - 80, 26, CX, hy + 20, 260);
  bg.addColorStop(0, "#f5cc96"); bg.addColorStop(0.62, "#e3aa6e"); bg.addColorStop(1, "#c8894c");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 466, 466);

  // Soft warm milk-cocoa rounded snout oval
  const sn = ctx.createRadialGradient(CX, hy + 68, 18, CX, hy + 96, 122);
  sn.addColorStop(0, "#ba855c"); sn.addColorStop(1, "#94623e");
  ctx.fillStyle = sn;
  ctx.beginPath(); ctx.ellipse(CX, hy + 86, 112, 86, 0, 0, TAU); ctx.fill();

  // Sweet generous rosy peach cheeks
  drawSoftBlush(CX - 134, hy + 42, 48, 30, "255, 134, 132", blowing ? 0.7 : 0.52);
  drawSoftBlush(CX + 134, hy + 42, 48, 30, "255, 134, 132", blowing ? 0.7 : 0.52);

  // Signature cute chill capybara eyes: level flat upper eyelid line (NOT slanted grumpy!)
  for (const side of [-1, 1]) {
    const ex = CX + side * 88 + look * 0.65;
    const ey = eyeY - 2 + squish * 0.5;
    if (blowing) {
      drawSmoothSquintEye(ex, ey, side > 0, "#2b160c");
    } else if (happy) {
      ctx.strokeStyle = "#2b160c"; ctx.lineWidth = 7.5; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(ex - 28, ey + 6); ctx.quadraticCurveTo(ex, ey - 16, ex + 28, ey + 6); ctx.stroke();
    } else if (blink < 0.25) {
      ctx.strokeStyle = "#2b160c"; ctx.lineWidth = 7.5; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(ex - 30, ey); ctx.lineTo(ex + 30, ey); ctx.stroke();
    } else {
      ctx.fillStyle = "#2b160c";
      ctx.beginPath(); ctx.ellipse(ex, ey + 5, 22, 18, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.arc(ex - 6, ey + 5, 5, 0, TAU); ctx.fill();
      ctx.fillStyle = "#e3aa6e";
      ctx.fillRect(ex - 30, ey - 20, 60, 20);
      ctx.strokeStyle = "#2b160c"; ctx.lineWidth = 9; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(ex - 29, ey); ctx.lineTo(ex + 29, ey); ctx.stroke();
    }
  }

  // Cute rounded button nose + gentle smiling 'w' mouth
  const ny = hy + 46;
  ctx.fillStyle = "#2b160c";
  ctx.beginPath(); ctx.ellipse(CX, ny, 20, 12, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.65)";
  ctx.beginPath(); ctx.ellipse(CX - 6, ny - 4, 5.5, 2.8, -0.3, 0, TAU); ctx.fill();
  if (blowing) {
    ctx.fillStyle = "#2b160c"; ctx.beginPath(); ctx.ellipse(CX, ny + 36, 11, 12, 0, 0, TAU); ctx.fill();
  } else {
    ctx.strokeStyle = "#2b160c"; ctx.lineWidth = 5.6; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(CX, ny + 12); ctx.lineTo(CX, ny + 26); ctx.stroke();
    drawSmoothSmileW(CX, ny + 26, 32, 16, "#2b160c", 5.6);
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
  } else if (petId === "matcha-bunny") {
    drawMatchaBunny(gaze, y - 4, blink, happy, t, squish, blowing);
  } else if (petId === "peach-bear") {
    drawPeachBear(gaze, y - 4, blink, happy, t, squish, blowing);
  } else if (petId === "salt-whale") {
    drawSaltWhale(gaze, y - 4, blink, happy, t, squish, blowing);
  } else if (petId === "boba-penguin") {
    drawBobaPenguin(gaze, y - 4, blink, happy, t, squish, blowing);
  } else if (petId === "aurora-fox") {
    drawAuroraFox(gaze, y - 4, blink, happy, t, squish, blowing);
  } else if (petId === "capybara-zen") {
    drawCapybaraZen(gaze, y - 4, blink, happy, t, squish, blowing);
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
