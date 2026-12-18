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

const PETS = [
  {
    id: "shiba-astro",
    name: "星際柴犬",
    badge: "太空探索家",
    accent: "#38bdf8",
    lines: [
      "汪！今天想一起探索哪個宇宙冷知識？✨",
      "太空頭盔訊號滿格！長按我就能問任何問題喔 🚀",
    ],
  },
  {
    id: "mint-dino",
    name: "薄荷恐龍",
    badge: "元氣小恐龍",
    accent: "#10b981",
    lines: [
      "嗷嗚～我是薄荷恐龍，隨時陪你玩！",
      "今天也要像小恐龍一樣活力滿滿，一起挑戰體感遊戲吧 🦖",
    ],
  },
  {
    id: "berry-mochi",
    name: "草莓麻糬貓",
    badge: "軟萌甜心",
    accent: "#f472b6",
    lines: [
      "喵嗚～摸摸頭就能補充今日份甜度喔 🍓",
      "呼嚕呼嚕…有我在桌上陪你，寫作業也不孤單！",
    ],
  },
  {
    id: "cloud-capy",
    name: "雲朵小水豚",
    badge: "療癒系大師",
    accent: "#38bdf8",
    lines: [
      "慢慢來～頂著小橘子陪你放鬆一下 🍊",
      "深呼吸一口氣，橘子穩穩的，今天一切都會很順利～",
    ],
  },
  {
    id: "pixel-sprite",
    name: "像素精靈",
    badge: "8-bit 街機魂",
    accent: "#22d3ee",
    lines: [
      "BEEP! 8-bit 能量滿格，準備好闖關了嗎？🕹️",
      "偵測到高能玩家！要不要來一場反應閃電 PK？⚡",
    ],
  },
  {
    id: "pudding",
    name: "布丁電鼠",
    badge: "人氣電力王",
    accent: "#f59e0b",
    lines: [
      "皮卡滋～電力 100%，來場反應閃電對決吧 ⚡",
      "輕輕摸我會放電撒嬌，搖一搖還會冒出小火花喔！",
    ],
  },
  {
    id: "cyber-bot",
    name: "霓虹賽博機",
    badge: "未來領航員",
    accent: "#38bdf8",
    lines: [
      "系統連線完成！今天要啟動哪項 STEAM 任務？🤖",
      "聲波感測器已就緒，隨時待機為你解答科技謎題！",
    ],
  },
];

// Interactive state
let petIndex = 0;
const lineCursor = new Array(PETS.length).fill(0);

// Pointer tracking (normalized -1..1)
let targetLookX = 0;
let targetLookY = 0;
let lookX = 0;
let lookY = 0;

// Reaction & AI state
let mode = "idle"; // 'idle' | 'pet' | 'blow' | 'ai-charge' | 'ai-think' | 'ai-speak'
let modeStart = 0;
let modeDuration = 0;
let switchAnimStart = -9999;

// Particle pools
let hearts = [];
let windStreaks = [];
let stars = [];
for (let i = 0; i < 24; i++) {
  stars.push({
    x: ((i * 97) % 420) + 23,
    y: ((i * 61) % 400) + 33,
    r: 1.5 + (i % 3) * 1.1,
    phase: i * 0.7,
  });
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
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
    mascotBtn.setAttribute("aria-label", `目前寵物：${pet.name}，點一下摸摸頭`);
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

function showSpeechBubble(pet) {
  if (!speechBubble || !speechText || !speechSpeaker) return;
  const idx = lineCursor[petIndex] % pet.lines.length;
  lineCursor[petIndex] += 1;
  speechSpeaker.textContent = pet.name;
  speechText.textContent = pet.lines[idx];
  speechBubble.hidden = false;
  // Trigger animation cleanly
  speechBubble.classList.remove("is-visible");
  void speechBubble.offsetWidth;
  speechBubble.classList.add("is-visible");
  if (statusLabel) {
    statusLabel.textContent = `${pet.name}說：${pet.lines[idx]}`;
  }
}

function triggerSwitch(now = performance.now()) {
  playSfx("switch");
  petIndex = (petIndex + 1) % PETS.length;
  switchAnimStart = now;
  mode = "idle";
  hearts = [];
  windStreaks = [];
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

function triggerPet(now = performance.now()) {
  playSfx("pet");
  mode = "pet";
  modeStart = now;
  modeDuration = 1900;
  setAura("mint");
  hearts = Array.from({ length: 7 }, (_, i) => ({
    x: CX + (Math.random() - 0.5) * 190,
    y: CY + 10 + Math.random() * 60,
    vy: 1.15 + Math.random() * 0.9,
    size: 13 + Math.random() * 11,
    sway: Math.random() * TAU,
    delay: i * 110,
    color: i % 2 === 0 ? "#fb7185" : "#f472b6",
  }));
  if (statusLabel) statusLabel.textContent = `摸了摸 ${PETS[petIndex].name} 的頭，開心地冒出愛心！`;
  if (reducedMotion.matches) drawFrame(performance.now());
}

function triggerBlow(now = performance.now()) {
  playSfx("blow");
  mode = "blow";
  modeStart = now;
  modeDuration = 1650;
  setAura("indigo");
  windStreaks = Array.from({ length: 6 }, (_, i) => ({
    y: 120 + i * 44 + (Math.random() - 0.5) * 16,
    x: -140 - i * 55,
    len: 85 + Math.random() * 65,
    speed: 9.5 + Math.random() * 4.5,
    amp: 6 + Math.random() * 5,
  }));
  if (statusLabel) statusLabel.textContent = `對著 ${PETS[petIndex].name} 吹氣，牠瞇起眼睛躲風！`;
  if (reducedMotion.matches) drawFrame(performance.now());
}

function triggerAi(now = performance.now()) {
  playSfx("ai-charge");
  hideSpeechBubble();
  mode = "ai-charge";
  modeStart = now;
  modeDuration = 600; // exact 0.6s Cyan charge ring
  setAura("cyan");
  if (statusLabel) statusLabel.textContent = `${PETS[petIndex].name} 正在長按 0.6 秒喚醒 AI…`;
  if (reducedMotion.matches) {
    mode = "ai-speak";
    modeStart = now;
    modeDuration = 4000;
    playSfx("ai-pop");
    showSpeechBubble(PETS[petIndex]);
    drawFrame(performance.now());
  }
}

// Blink factor 0 (open) .. 1 (closed)
function getBlink(t) {
  if (reducedMotion.matches) return 0;
  const cycle = t % 4200;
  if (cycle > 3950 && cycle < 4140) {
    const p = (cycle - 3950) / 190;
    return p < 0.45 ? p / 0.45 : (1 - p) / 0.55;
  }
  return 0;
}

// Shared helpers
function drawRoundedRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawBlush(lx, rx, y, radiusX, radiusY, color, alpha) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.ellipse(lx, y, radiusX, radiusY, 0, 0, TAU);
  ctx.ellipse(rx, y, radiusX, radiusY, 0, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawHappyArcEye(x, y, r, color, lw = 9) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(x, y + r * 0.25, r, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();
  ctx.restore();
}

function drawSquintEye(x, y, isRight, size, color, lw = 8.5) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  if (!isRight) {
    ctx.moveTo(x - size, y - size * 0.62);
    ctx.lineTo(x + size * 0.45, y);
    ctx.lineTo(x - size, y + size * 0.62);
  } else {
    ctx.moveTo(x + size, y - size * 0.62);
    ctx.lineTo(x - size * 0.45, y);
    ctx.lineTo(x + size, y + size * 0.62);
  }
  ctx.stroke();
  ctx.restore();
}

function drawGlossyEye(x, y, rx, ry, blink, pupilDx, pupilDy, baseColor = "#18181b") {
  const openH = Math.max(4, ry * (1 - blink * 0.92));
  ctx.save();
  ctx.fillStyle = baseColor;
  ctx.beginPath();
  ctx.ellipse(x + pupilDx * 0.35, y + pupilDy * 0.35, rx, openH, 0, 0, TAU);
  ctx.fill();

  if (blink < 0.55) {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.ellipse(
      x - rx * 0.26 + pupilDx * 0.55,
      y - openH * 0.3 + pupilDy * 0.55,
      rx * 0.32,
      openH * 0.28,
      -0.3,
      0,
      TAU
    );
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + rx * 0.28 + pupilDx * 0.45, y + openH * 0.25 + pupilDy * 0.45, rx * 0.14, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

// ==========================================
// 7 Full-Face Animated Pets
// ==========================================

function drawShibaAstro(t, lx, ly, blink, expr) {
  // Cosmic navy sky
  const bg = ctx.createRadialGradient(CX, CY - 40, 20, CX, CY, 240);
  bg.addColorStop(0, "#172554");
  bg.addColorStop(0.65, "#0b122b");
  bg.addColorStop(1, "#050816");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 466, 466);

  // Twinkling stars
  for (const s of stars) {
    const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.002 + s.phase));
    ctx.fillStyle = `rgba(224, 242, 254, ${twinkle.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, TAU);
    ctx.fill();
  }

  const bob = Math.sin(t * 0.003) * 5;
  const earTwitch = Math.sin(t * 0.005) > 0.86 ? Math.sin(t * 0.05) * 0.12 : 0;
  const shakeX = expr === "blow" ? Math.sin(t * 0.055) * 4 : 0;

  ctx.save();
  ctx.translate(CX + lx * 7 + shakeX, CY + 14 + bob + ly * 5);

  // Ears
  const drawEar = (side) => {
    ctx.save();
    ctx.translate(side * 86, -86);
    ctx.rotate(side * (0.28 + earTwitch));
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.moveTo(0, -56);
    ctx.quadraticCurveTo(side * 40, -10, side * 34, 42);
    ctx.quadraticCurveTo(0, 24, -side * 34, 34);
    ctx.closePath();
    ctx.fill();
    // Inner ear
    ctx.fillStyle = "#fde68a";
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.quadraticCurveTo(side * 20, -4, side * 18, 24);
    ctx.quadraticCurveTo(0, 14, -side * 16, 20);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };
  drawEar(-1);
  drawEar(1);

  // Golden Shiba head
  ctx.fillStyle = "#f59e0b";
  ctx.beginPath();
  ctx.ellipse(0, 8, 128, 114, 0, 0, TAU);
  ctx.fill();

  // Cream lower cheeks & muzzle
  ctx.fillStyle = "#fffbeb";
  ctx.beginPath();
  ctx.ellipse(0, 42, 112, 76, 0, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-48, 20, 44, 38, 0, 0, TAU);
  ctx.ellipse(48, 20, 44, 38, 0, 0, TAU);
  ctx.fill();

  // Shiba cream eyebrows
  ctx.fillStyle = "#fef3c7";
  ctx.beginPath();
  ctx.ellipse(-44 + lx * 4, -42 + ly * 2, 16, 9, -0.2, 0, TAU);
  ctx.ellipse(44 + lx * 4, -42 + ly * 2, 16, 9, 0.2, 0, TAU);
  ctx.fill();

  // Eyes
  const ex = 50;
  const ey = -8;
  if (expr === "pet") {
    drawHappyArcEye(-ex, ey, 20, "#1c1917", 8);
    drawHappyArcEye(ex, ey, 20, "#1c1917", 8);
  } else if (expr === "blow") {
    drawSquintEye(-ex, ey, false, 18, "#1c1917", 7.5);
    drawSquintEye(ex, ey, true, 18, "#1c1917", 7.5);
  } else {
    drawGlossyEye(-ex, ey, 17, 19, blink, lx * 14, ly * 11, "#1c1917");
    drawGlossyEye(ex, ey, 17, 19, blink, lx * 14, ly * 11, "#1c1917");
  }

  // Rosy cheeks
  drawBlush(-80, 80, 22, 22, 13, "#fb7185", expr === "pet" ? 0.65 : 0.38);

  // Nose & mouth
  ctx.fillStyle = "#292524";
  ctx.beginPath();
  ctx.ellipse(lx * 3, 22 + ly * 2, 14, 10, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = "#292524";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(lx * 3, 31 + ly * 2);
  ctx.quadraticCurveTo(-14 + lx * 3, 48 + ly * 2, -26 + lx * 3, 38 + ly * 2);
  ctx.moveTo(lx * 3, 31 + ly * 2);
  ctx.quadraticCurveTo(14 + lx * 3, 48 + ly * 2, 26 + lx * 3, 38 + ly * 2);
  ctx.stroke();

  // Happy tongue when petted or speaking
  if (expr === "pet" || expr === "speak") {
    ctx.fillStyle = "#fb7185";
    ctx.beginPath();
    ctx.ellipse(lx * 3, 48 + ly * 2, 12, 14, 0, 0, Math.PI);
    ctx.fill();
  }

  ctx.restore();

  // Translucent cyan helmet ring & glass reflection
  ctx.save();
  ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(CX, CY, 204, 0, TAU);
  ctx.stroke();

  ctx.strokeStyle = "rgba(224, 242, 254, 0.45)";
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(CX, CY, 188, Math.PI * 1.12, Math.PI * 1.42);
  ctx.stroke();
  ctx.restore();
}

function drawMintDino(t, lx, ly, blink, expr) {
  const bg = ctx.createRadialGradient(CX, CY - 30, 30, CX, CY, 250);
  bg.addColorStop(0, "#ecfdf5");
  bg.addColorStop(0.55, "#a7f3d0");
  bg.addColorStop(1, "#34d399");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 466, 466);

  const bob = Math.sin(t * 0.0034) * 5;
  const shakeX = expr === "blow" ? Math.sin(t * 0.055) * 4 : 0;

  ctx.save();
  ctx.translate(CX + lx * 7 + shakeX, CY + 12 + bob + ly * 5);

  // 3 Coral Spikes on top
  const spikes = [
    { x: -56, y: -136, r: -0.35, s: 0.85 },
    { x: 0, y: -152, r: 0, s: 1.05 },
    { x: 56, y: -136, r: 0.35, s: 0.85 },
  ];
  for (const sp of spikes) {
    ctx.save();
    ctx.translate(sp.x, sp.y);
    ctx.rotate(sp.r);
    ctx.scale(sp.s, sp.s);
    ctx.fillStyle = "#fb7185";
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.quadraticCurveTo(28, 6, 22, 34);
    ctx.quadraticCurveTo(0, 22, -22, 34);
    ctx.quadraticCurveTo(-28, 6, 0, -34);
    ctx.fill();
    ctx.restore();
  }

  // Chubby mint face highlight
  ctx.fillStyle = "#6ee7b7";
  ctx.beginPath();
  ctx.ellipse(0, 10, 146, 134, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#a7f3d0";
  ctx.beginPath();
  ctx.ellipse(0, 0, 132, 118, 0, 0, TAU);
  ctx.fill();

  // Cute freckles
  ctx.fillStyle = "rgba(5, 150, 105, 0.25)";
  for (const [fx, fy] of [[-96, 12], [-84, 24], [-104, 28], [96, 12], [84, 24], [104, 28]]) {
    ctx.beginPath();
    ctx.arc(fx, fy, 4.5, 0, TAU);
    ctx.fill();
  }

  // Eyes
  const ex = 62;
  const ey = -16;
  if (expr === "pet") {
    drawHappyArcEye(-ex, ey, 23, "#064e3b", 9);
    drawHappyArcEye(ex, ey, 23, "#064e3b", 9);
  } else if (expr === "blow") {
    drawSquintEye(-ex, ey, false, 20, "#064e3b", 8.5);
    drawSquintEye(ex, ey, true, 20, "#064e3b", 8.5);
  } else {
    drawGlossyEye(-ex, ey, 21, 24, blink, lx * 14, ly * 11, "#064e3b");
    drawGlossyEye(ex, ey, 21, 24, blink, lx * 14, ly * 11, "#064e3b");
  }

  // Rosy blush
  drawBlush(-92, 92, 24, 24, 14, "#fb7185", expr === "pet" ? 0.65 : 0.35);

  // Happy fang grin
  ctx.fillStyle = "#fb7185";
  ctx.strokeStyle = "#064e3b";
  ctx.lineWidth = 6;
  const mouthOpen = expr === "pet" || expr === "speak" ? 36 : 26;
  ctx.beginPath();
  ctx.moveTo(-48, 30);
  ctx.quadraticCurveTo(0, 38, 48, 30);
  ctx.quadraticCurveTo(42, 30 + mouthOpen * 1.45, 0, 30 + mouthOpen * 1.45);
  ctx.quadraticCurveTo(-42, 30 + mouthOpen * 1.45, -48, 30);
  ctx.fill();
  ctx.stroke();

  // Two cute little white fangs
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(-26, 33);
  ctx.lineTo(-18, 48);
  ctx.lineTo(-10, 34);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(26, 33);
  ctx.lineTo(18, 48);
  ctx.lineTo(10, 34);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawBerryMochi(t, lx, ly, blink, expr) {
  const bg = ctx.createRadialGradient(CX, CY - 30, 20, CX, CY, 250);
  bg.addColorStop(0, "#fff1f7");
  bg.addColorStop(0.58, "#fbcfe8");
  bg.addColorStop(1, "#f472b6");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 466, 466);

  // Floating sparkles
  ctx.save();
  ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
  const spPos = [
    [92, 108, 10],
    [376, 114, 12],
    [76, 310, 8],
    [388, 302, 9],
  ];
  for (let i = 0; i < spPos.length; i++) {
    const [sx, sy, sr] = spPos[i];
    const sc = 0.7 + 0.35 * Math.sin(t * 0.004 + i * 1.5);
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(sc, sc);
    ctx.beginPath();
    ctx.moveTo(0, -sr);
    ctx.quadraticCurveTo(2, -2, sr, 0);
    ctx.quadraticCurveTo(2, 2, 0, sr);
    ctx.quadraticCurveTo(-2, 2, -sr, 0);
    ctx.quadraticCurveTo(-2, -2, 0, -sr);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  const bob = Math.sin(t * 0.0032) * 5;
  const shakeX = expr === "blow" ? Math.sin(t * 0.055) * 4 : 0;

  ctx.save();
  ctx.translate(CX + lx * 7 + shakeX, CY + 14 + bob + ly * 5);

  // Cat ears
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * 88, -88);
    ctx.rotate(side * 0.3);
    ctx.fillStyle = "#f9a8d4";
    ctx.beginPath();
    ctx.moveTo(0, -56);
    ctx.quadraticCurveTo(side * 42, -8, side * 36, 42);
    ctx.quadraticCurveTo(0, 28, -side * 34, 38);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#f43f5e";
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.moveTo(0, -32);
    ctx.quadraticCurveTo(side * 22, -4, side * 18, 22);
    ctx.quadraticCurveTo(0, 14, -side * 16, 20);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Mochi round face
  ctx.fillStyle = "#ffe4f0";
  ctx.beginPath();
  ctx.ellipse(0, 8, 136, 120, 0, 0, TAU);
  ctx.fill();

  // Whiskers
  ctx.strokeStyle = "rgba(190, 24, 93, 0.35)";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 96, 10);
    ctx.lineTo(side * 134, 4);
    ctx.moveTo(side * 98, 26);
    ctx.lineTo(side * 136, 30);
    ctx.stroke();
  }

  // Eyes
  const ex = 56;
  const ey = -10;
  if (expr === "pet") {
    drawHappyArcEye(-ex, ey, 22, "#2e1042", 8.5);
    drawHappyArcEye(ex, ey, 22, "#2e1042", 8.5);
  } else if (expr === "blow") {
    drawSquintEye(-ex, ey, false, 19, "#2e1042", 8);
    drawSquintEye(ex, ey, true, 19, "#2e1042", 8);
  } else {
    drawGlossyEye(-ex, ey, 22, 26, blink, lx * 14, ly * 11, "#2e1042");
    drawGlossyEye(ex, ey, 22, 26, blink, lx * 14, ly * 11, "#2e1042");
  }

  // Plush blush
  drawBlush(-86, 86, 22, 25, 14, "#fb7185", expr === "pet" ? 0.72 : 0.45);

  // Tiny pink nose + ω cat mouth
  ctx.fillStyle = "#f43f5e";
  ctx.beginPath();
  ctx.moveTo(-7, 16);
  ctx.lineTo(7, 16);
  ctx.lineTo(0, 24);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "#9d174d";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(-11, 29, 11, 0.15, Math.PI - 0.15);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(11, 29, 11, 0.15, Math.PI - 0.15);
  ctx.stroke();

  ctx.restore();
}

function drawCloudCapy(t, lx, ly, blink, expr) {
  // Sky blue
  const bg = ctx.createLinearGradient(0, 0, 0, 466);
  bg.addColorStop(0, "#7dd3fc");
  bg.addColorStop(0.55, "#bae6fd");
  bg.addColorStop(1, "#e0f2fe");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 466, 466);

  // Soft clouds
  const drift = Math.sin(t * 0.0008) * 18;
  ctx.fillStyle = "rgba(255, 255, 255, 0.78)";
  const drawCloud = (cx, cy, s) => {
    ctx.beginPath();
    ctx.arc(cx, cy, 26 * s, 0, TAU);
    ctx.arc(cx + 24 * s, cy - 8 * s, 30 * s, 0, TAU);
    ctx.arc(cx + 52 * s, cy, 24 * s, 0, TAU);
    ctx.fill();
  };
  drawCloud(58 + drift, 108, 0.85);
  drawCloud(316 - drift, 130, 0.78);

  const bob = Math.sin(t * 0.0026) * 4;
  const shakeX = expr === "blow" ? Math.sin(t * 0.05) * 4 : 0;

  ctx.save();
  ctx.translate(CX + lx * 6 + shakeX, CY + 26 + bob + ly * 4);

  // Rounded capybara ears
  ctx.fillStyle = "#d97706";
  ctx.beginPath();
  ctx.ellipse(-98, -68, 26, 22, -0.4, 0, TAU);
  ctx.ellipse(98, -68, 26, 22, 0.4, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#b45309";
  ctx.beginPath();
  ctx.ellipse(-98, -66, 13, 11, -0.4, 0, TAU);
  ctx.ellipse(98, -66, 13, 11, 0.4, 0, TAU);
  ctx.fill();

  // Warm caramel capybara head
  ctx.fillStyle = "#e7b980";
  ctx.beginPath();
  ctx.ellipse(0, 8, 134, 110, 0, 0, TAU);
  ctx.fill();

  // Snout patch
  ctx.fillStyle = "#f5d7b0";
  ctx.beginPath();
  ctx.ellipse(0, 26, 72, 52, 0, 0, TAU);
  ctx.fill();

  // Bouncing tangerine on head!
  const tangBounce = expr === "pet" ? -Math.abs(Math.sin(t * 0.015)) * 20 : Math.sin(t * 0.004) * 4;
  const tangTilt = expr === "blow" ? 0.25 * Math.sin(t * 0.04) : lx * 0.14;
  ctx.save();
  ctx.translate(0, -108 + tangBounce);
  ctx.rotate(tangTilt);
  ctx.fillStyle = "#f97316";
  ctx.beginPath();
  ctx.ellipse(0, 0, 36, 30, 0, 0, TAU);
  ctx.fill();
  // Tangerine shine
  ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
  ctx.beginPath();
  ctx.ellipse(-12, -10, 10, 6, -0.4, 0, TAU);
  ctx.fill();
  // Green leaf
  ctx.fillStyle = "#22c55e";
  ctx.beginPath();
  ctx.ellipse(12, -30, 15, 7, -0.45, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = "#15803d";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, -28);
  ctx.lineTo(0, -36);
  ctx.stroke();
  ctx.restore();

  // Chill eyes
  const ex = 64;
  const ey = -10;
  if (expr === "pet") {
    drawHappyArcEye(-ex, ey, 19, "#451a03", 7.5);
    drawHappyArcEye(ex, ey, 19, "#451a03", 7.5);
  } else if (expr === "blow") {
    drawSquintEye(-ex, ey, false, 16, "#451a03", 7.5);
    drawSquintEye(ex, ey, true, 16, "#451a03", 7.5);
  } else {
    // Chill flat-top eyes with subtle pupil look
    const openH = Math.max(4, 12 * (1 - blink * 0.85));
    ctx.fillStyle = "#451a03";
    drawRoundedRect(-ex - 18 + lx * 8, ey - openH / 2 + ly * 5, 36, openH, 6);
    ctx.fill();
    drawRoundedRect(ex - 18 + lx * 8, ey - openH / 2 + ly * 5, 36, openH, 6);
    ctx.fill();
  }

  // Blush
  drawBlush(-88, 88, 22, 22, 12, "#fb7185", expr === "pet" ? 0.62 : 0.32);

  // Cute Y-shaped capybara nose & calm smile
  ctx.strokeStyle = "#5c2b10";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-14, 14);
  ctx.lineTo(0, 24);
  ctx.lineTo(14, 14);
  ctx.moveTo(0, 24);
  ctx.lineTo(0, 40);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 42, 16, 0.25, Math.PI - 0.25);
  ctx.stroke();

  ctx.restore();
}

function drawPixelSprite(t, lx, ly, blink, expr) {
  // Deep midnight CRT background
  const bg = ctx.createRadialGradient(CX, CY, 20, CX, CY, 250);
  bg.addColorStop(0, "#172554");
  bg.addColorStop(0.7, "#090e26");
  bg.addColorStop(1, "#040612");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 466, 466);

  // CRT Scanlines
  ctx.fillStyle = "rgba(56, 189, 248, 0.08)";
  for (let y = 0; y < 466; y += 8) {
    ctx.fillRect(0, y, 466, 3);
  }

  // Floating 8-bit pixel stars
  const p = 10; // pixel block size
  const pxStars = [
    [90, 100, "#22d3ee"],
    [360, 110, "#f472b6"],
    [82, 330, "#a3e635"],
    [372, 320, "#22d3ee"],
  ];
  for (let i = 0; i < pxStars.length; i++) {
    const [sx, sy, col] = pxStars[i];
    const on = Math.sin(t * 0.005 + i * 1.6) > -0.2;
    if (!on) continue;
    ctx.fillStyle = col;
    ctx.fillRect(sx, sy - p, p, p * 3);
    ctx.fillRect(sx - p, sy, p * 3, p);
  }

  const bob = Math.round((Math.sin(t * 0.004) * 6) / p) * p;
  const offX = Math.round((lx * 18) / p) * p;
  const offY = Math.round((ly * 14) / p) * p;

  ctx.save();
  ctx.translate(CX, CY + bob);

  // Chunky 8-bit cyan/magenta eyes
  const drawPxEye = (cx, color) => {
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = 16;
    ctx.fillStyle = color;
    if (expr === "pet") {
      // Pixel ^ ^
      ctx.fillRect(cx - 2 * p, -p, p, p);
      ctx.fillRect(cx - p, -2 * p, p, p);
      ctx.fillRect(cx, -2 * p, p, p);
      ctx.fillRect(cx + p, -p, p, p);
    } else if (expr === "blow") {
      // Pixel > <
      const dir = cx < 0 ? 1 : -1;
      ctx.fillRect(cx - dir * p, -2 * p, p, p);
      ctx.fillRect(cx, -p, p, p);
      ctx.fillRect(cx + dir * p, 0, p, p);
      ctx.fillRect(cx, p, p, p);
      ctx.fillRect(cx - dir * p, 2 * p, p, p);
    } else if (blink > 0.5) {
      ctx.fillRect(cx - 2 * p, 0, 5 * p, p);
    } else {
      ctx.fillRect(cx - 2 * p + offX, -3 * p + offY, 5 * p, 5 * p);
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(cx - p + offX, -2 * p + offY, 2 * p, 2 * p);
    }
    ctx.restore();
  };

  drawPxEye(-75, "#22d3ee");
  drawPxEye(75, "#f472b6");

  // Pixel blush
  ctx.fillStyle = expr === "pet" ? "rgba(244, 114, 182, 0.78)" : "rgba(244, 114, 182, 0.4)";
  ctx.fillRect(-125, 30, 3 * p, p);
  ctx.fillRect(95, 30, 3 * p, p);

  // Pixel smile
  ctx.save();
  ctx.shadowColor = "#a3e635";
  ctx.shadowBlur = 14;
  ctx.fillStyle = "#a3e635";
  ctx.fillRect(-3 * p, 45, 6 * p, p);
  ctx.fillRect(-4 * p, 35, p, p);
  ctx.fillRect(3 * p, 35, p, p);
  ctx.restore();

  ctx.restore();
}

function drawPudding(t, lx, ly, blink, expr) {
  // Warm pudding gold
  const bg = ctx.createRadialGradient(CX, CY - 30, 20, CX, CY, 250);
  bg.addColorStop(0, "#fef9c3");
  bg.addColorStop(0.55, "#fde047");
  bg.addColorStop(1, "#eab308");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 466, 466);

  const bob = Math.sin(t * 0.0036) * 5;
  const shakeX = expr === "blow" ? Math.sin(t * 0.055) * 4 : 0;

  ctx.save();
  ctx.translate(CX + lx * 7 + shakeX, CY + 12 + bob + ly * 5);

  // Cute lightning-mouse ears with dark tips
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * 96, -98);
    ctx.rotate(side * 0.45);
    ctx.fillStyle = "#facc15";
    ctx.beginPath();
    ctx.ellipse(0, 0, 24, 62, 0, 0, TAU);
    ctx.fill();
    // Dark ear tip
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 0, 24, 62, 0, 0, TAU);
    ctx.clip();
    ctx.fillStyle = "#1c1917";
    ctx.fillRect(-30, -68, 60, 32);
    ctx.restore();
    ctx.restore();
  }

  // Eyes
  const ex = 66;
  const ey = -16;
  if (expr === "pet") {
    drawHappyArcEye(-ex, ey, 23, "#1c1917", 9);
    drawHappyArcEye(ex, ey, 23, "#1c1917", 9);
  } else if (expr === "blow") {
    drawSquintEye(-ex, ey, false, 20, "#1c1917", 8.5);
    drawSquintEye(ex, ey, true, 20, "#1c1917", 8.5);
  } else {
    drawGlossyEye(-ex, ey, 23, 25, blink, lx * 14, ly * 11, "#1c1917");
    drawGlossyEye(ex, ey, 23, 25, blink, lx * 14, ly * 11, "#1c1917");
  }

  // Electric rosy-orange cheeks
  drawBlush(-106, 106, 26, 28, 24, "#f97316", expr === "pet" ? 0.85 : 0.7);

  // Tiny sparks when petted or speaking
  if (expr === "pet" || expr === "speak" || Math.sin(t * 0.008) > 0.85) {
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 124, 10);
      ctx.lineTo(side * 138, 22);
      ctx.lineTo(side * 126, 28);
      ctx.lineTo(side * 140, 42);
      ctx.stroke();
    }
  }

  // Cute tiny nose + w-smile
  ctx.fillStyle = "#1c1917";
  ctx.beginPath();
  ctx.moveTo(-6, 8);
  ctx.lineTo(6, 8);
  ctx.lineTo(0, 15);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "#1c1917";
  ctx.lineWidth = 5.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(-14, 24, 14, 0.15, Math.PI - 0.15);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(14, 24, 14, 0.15, Math.PI - 0.15);
  ctx.stroke();

  ctx.restore();
}

function drawCyberBot(t, lx, ly, blink, expr) {
  // Cyber navy grid
  const bg = ctx.createRadialGradient(CX, CY, 20, CX, CY, 250);
  bg.addColorStop(0, "#1e1b4b");
  bg.addColorStop(0.65, "#0b1026");
  bg.addColorStop(1, "#050712");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 466, 466);

  // Subtle holographic grid
  ctx.strokeStyle = "rgba(56, 189, 248, 0.12)";
  ctx.lineWidth = 1.5;
  for (let i = 0; i <= 466; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 466);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(466, i);
    ctx.stroke();
  }

  const bob = Math.sin(t * 0.0032) * 4;

  ctx.save();
  ctx.translate(CX, CY + bob);

  // Sleek Holographic Visor Frame
  ctx.fillStyle = "rgba(7, 12, 28, 0.88)";
  ctx.strokeStyle = "rgba(56, 189, 248, 0.65)";
  ctx.lineWidth = 4;
  drawRoundedRect(-156, -74, 312, 134, 48);
  ctx.fill();
  ctx.stroke();

  // Glowing Cyan Visor Eyes
  ctx.save();
  ctx.shadowColor = "#38bdf8";
  ctx.shadowBlur = 22;
  ctx.fillStyle = "#38bdf8";
  const ex = 64;
  const ey = -8;
  if (expr === "pet") {
    drawHappyArcEye(-ex, ey, 24, "#5eead4", 9);
    drawHappyArcEye(ex, ey, 24, "#5eead4", 9);
  } else if (expr === "blow") {
    drawSquintEye(-ex, ey, false, 20, "#38bdf8", 8.5);
    drawSquintEye(ex, ey, true, 20, "#38bdf8", 8.5);
  } else {
    const h = Math.max(6, 46 * (1 - blink * 0.88));
    drawRoundedRect(-ex - 26 + lx * 16, ey - h / 2 + ly * 12, 52, h, 18);
    ctx.fill();
    drawRoundedRect(ex - 26 + lx * 16, ey - h / 2 + ly * 12, 52, h, 18);
    ctx.fill();
    // Bright core
    ctx.fillStyle = "#e0f2fe";
    drawRoundedRect(-ex - 14 + lx * 16, ey - h * 0.25 + ly * 12, 28, h * 0.5, 10);
    ctx.fill();
    drawRoundedRect(ex - 14 + lx * 16, ey - h * 0.25 + ly * 12, 28, h * 0.5, 10);
    ctx.fill();
  }
  ctx.restore();

  // Animated Audio EQ Bars below visor
  const barCount = 9;
  const barW = 12;
  const barGap = 9;
  const totalW = barCount * barW + (barCount - 1) * barGap;
  const startX = -totalW / 2;
  const activeBoost = expr === "speak" || expr === "think" ? 1.85 : 1;

  for (let i = 0; i < barCount; i++) {
    const centerWeight = 1 - Math.abs(i - 4) * 0.14;
    const wave = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.008 * activeBoost + i * 0.75));
    const h = 10 + 36 * centerWeight * wave * (expr === "speak" ? 1.25 : 0.85);
    ctx.fillStyle = i % 2 === 0 ? "#38bdf8" : "#818cf8";
    drawRoundedRect(startX + i * (barW + barGap), 102 - h / 2, barW, h, 6);
    ctx.fill();
  }

  ctx.restore();
}

// ==========================================
// Overlay FX: Hearts, Wind, AI Charge Ring & Thought Cloud
// ==========================================

function drawHeart(x, y, size, color, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 20, size / 20);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.bezierCurveTo(-12, -4, -14, -14, -6, -14);
  ctx.bezierCurveTo(-1, -14, 0, -9, 0, -9);
  ctx.bezierCurveTo(0, -9, 1, -14, 6, -14);
  ctx.bezierCurveTo(14, -14, 12, -4, 0, 6);
  ctx.fill();
  ctx.restore();
}

function drawHeartsOverlay(now) {
  const elapsed = now - modeStart;
  for (const h of hearts) {
    const local = elapsed - h.delay;
    if (local < 0) continue;
    const p = local / 1100;
    if (p > 1) continue;
    const y = h.y - p * 145 * h.vy;
    const x = h.x + Math.sin(p * 6 + h.sway) * 14;
    const alpha = p < 0.2 ? p / 0.2 : 1 - (p - 0.2) / 0.8;
    drawHeart(x, y, h.size * (0.85 + p * 0.35), h.color, clamp(alpha, 0, 1));
  }
}

function drawWindOverlay(now) {
  const elapsed = now - modeStart;
  const fade = elapsed > modeDuration - 350 ? (modeDuration - elapsed) / 350 : 1;
  ctx.save();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.86)";
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.globalAlpha = clamp(fade, 0, 1) * 0.9;

  for (const w of windStreaks) {
    const x = ((w.x + elapsed * 0.42 * (w.speed / 10)) % 680) - 140;
    ctx.beginPath();
    ctx.moveTo(x, w.y);
    ctx.quadraticCurveTo(x + w.len * 0.5, w.y - w.amp, x + w.len, w.y);
    ctx.stroke();

    // Little curl at tail
    ctx.beginPath();
    ctx.arc(x + w.len - 6, w.y - 10, 10, Math.PI * 0.2, Math.PI * 1.3, true);
    ctx.stroke();
  }
  ctx.restore();
}

function drawAiChargeRing(progress) {
  const p = clamp(progress, 0, 1);
  ctx.save();
  // Soft track
  ctx.strokeStyle = "rgba(34, 211, 238, 0.22)";
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(CX, CY, 222, 0, TAU);
  ctx.stroke();

  // Glowing Cyan progress arc
  ctx.strokeStyle = "#22d3ee";
  ctx.shadowColor = "#06b6d4";
  ctx.shadowBlur = 18;
  ctx.lineWidth = 14;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(CX, CY, 222, -Math.PI / 2, -Math.PI / 2 + TAU * p);
  ctx.stroke();
  ctx.restore();
}

function drawThoughtCloud(t) {
  const bob = Math.sin(t * 0.008) * 5;
  ctx.save();
  ctx.translate(328, 104 + bob);

  // Trail dots o O
  ctx.fillStyle = "rgba(255, 255, 255, 0.95)";
  ctx.shadowColor = "rgba(15, 23, 42, 0.22)";
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.arc(-58, 46, 7, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-40, 28, 11, 0, TAU);
  ctx.fill();

  // Fluffy cloud
  ctx.beginPath();
  ctx.arc(-22, 0, 24, 0, TAU);
  ctx.arc(4, -10, 28, 0, TAU);
  ctx.arc(32, -2, 24, 0, TAU);
  ctx.arc(10, 10, 24, 0, TAU);
  ctx.fill();

  // Bouncing • • • dots
  ctx.shadowBlur = 0;
  const activeTheme = document.documentElement.dataset.theme;
  const dotColor = activeTheme === "bay" ? "#0092DD" : "#FE8A9A";
  for (let i = 0; i < 3; i++) {
    const dy = Math.sin(t * 0.012 - i * 0.9) * 4;
    ctx.fillStyle = dotColor;
    ctx.beginPath();
    ctx.arc(-14 + i * 16, dy, 4.5, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function drawFrame(now) {
  if (!ctx) return;

  // Update state machine
  if (mode === "pet" || mode === "blow") {
    if (now - modeStart >= modeDuration) {
      mode = "idle";
      setAura("");
    }
  } else if (mode === "ai-charge") {
    if (now - modeStart >= modeDuration) {
      mode = "ai-think";
      modeStart = now;
      modeDuration = 900;
      setAura("cyan");
    }
  } else if (mode === "ai-think") {
    if (now - modeStart >= modeDuration) {
      mode = "ai-speak";
      modeStart = now;
      modeDuration = 4200;
      setAura("mint");
      playSfx("ai-pop");
      showSpeechBubble(PETS[petIndex]);
    }
  } else if (mode === "ai-speak") {
    if (now - modeStart >= modeDuration) {
      mode = "idle";
      setAura("");
    }
  }

  // Smooth eye look tracking
  const lookGoalX = mode === "ai-think" ? 0.55 : targetLookX;
  const lookGoalY = mode === "ai-think" ? -0.6 : targetLookY;
  const smooth = reducedMotion.matches ? 1 : 0.12;
  lookX = lerp(lookX, lookGoalX, smooth);
  lookY = lerp(lookY, lookGoalY, smooth);

  const blink = getBlink(now);
  const expr =
    mode === "pet"
      ? "pet"
      : mode === "blow"
        ? "blow"
        : mode === "ai-think"
          ? "think"
          : mode === "ai-speak"
            ? "speak"
            : "idle";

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

  const petId = PETS[petIndex].id;
  if (petId === "shiba-astro") drawShibaAstro(now, lookX, lookY, blink, expr);
  else if (petId === "mint-dino") drawMintDino(now, lookX, lookY, blink, expr);
  else if (petId === "berry-mochi") drawBerryMochi(now, lookX, lookY, blink, expr);
  else if (petId === "cloud-capy") drawCloudCapy(now, lookX, lookY, blink, expr);
  else if (petId === "pixel-sprite") drawPixelSprite(now, lookX, lookY, blink, expr);
  else if (petId === "pudding") drawPudding(now, lookX, lookY, blink, expr);
  else if (petId === "cyber-bot") drawCyberBot(now, lookX, lookY, blink, expr);

  // Overlays
  if (mode === "pet") drawHeartsOverlay(now);
  if (mode === "blow") drawWindOverlay(now);
  if (mode === "ai-charge") drawAiChargeRing((now - modeStart) / modeDuration);
  if (mode === "ai-think") drawThoughtCloud(now);

  ctx.restore();
}

function loop(now) {
  drawFrame(now);
  if (!reducedMotion.matches) {
    requestAnimationFrame(loop);
  }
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
    mascotBtn.addEventListener("click", () => triggerPet(performance.now()));
  }
  if (btnSwitch) {
    btnSwitch.addEventListener("click", () => triggerSwitch(performance.now()));
  }
  if (btnPet) {
    btnPet.addEventListener("click", () => triggerPet(performance.now()));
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

// Floating Art-Directed Theme Switcher (Theme A: peach / Theme B: bay)
function initThemeSwitcher() {
  const root = document.documentElement;
  const switcher = document.querySelector("#theme-switcher");
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  const STORAGE_KEY = "amoled-store-theme";

  const normalize = (val) => (val === "bay" ? "bay" : "peach");

  const applyTheme = (nextTheme, { persist = true, updateUrl = false, silent = false } = {}) => {
    const theme = normalize(nextTheme);
    root.dataset.theme = theme;
    if (metaTheme) {
      metaTheme.setAttribute("content", theme === "bay" ? "#FFFCB9" : "#FFF0E7");
    }
    if (persist) {
      try {
        localStorage.setItem(STORAGE_KEY, theme);
      } catch {}
    }
    if (updateUrl) {
      try {
        const url = new URL(window.location.href);
        url.searchParams.set("theme", theme);
        window.history.replaceState({}, "", url.toString());
      } catch {}
    }
    if (switcher) {
      switcher.querySelectorAll("[data-set-theme]").forEach((btn) => {
        btn.setAttribute("aria-pressed", String(btn.dataset.setTheme === theme));
      });
    }
    if (!silent) playSfx("switch");
  };

  // Sync initial state from URL > localStorage > default ("peach")
  let initial = root.dataset.theme || "peach";
  try {
    const q = new URLSearchParams(window.location.search).get("theme");
    const saved = localStorage.getItem(STORAGE_KEY);
    if (q === "peach" || q === "bay") initial = q;
    else if (saved === "peach" || saved === "bay") initial = saved;
    else initial = "peach";
  } catch {}
  applyTheme(initial, { persist: true, updateUrl: false, silent: true });

  if (switcher) {
    switcher.querySelectorAll("[data-set-theme]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.dataset.setTheme;
        if (!target || root.dataset.theme === target) return;
        applyTheme(target, { persist: true, updateUrl: true, silent: false });
      });
    });
  }
}

initThemeSwitcher();
initBentoPersonas();
initScrollReveal();
