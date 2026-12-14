import { drawMesh, readSTL } from "./stl.js";
import { installColor, readColorAsset } from "./usb.js?v=2";

const mounts = {
  desk: {
    label: "桌座",
    description: "穩固站立在書桌或床頭，陪你專注讀書、倒數計時與聊天互動。",
    joyFit: "JOY AI 斜放 112.5 × 112.5 mm ✓",
    rawSize: "117.7 mm",
    rotSize: "112.5 mm",
  },
  bag: {
    label: "包包掛件",
    description: "一體成形吊環設計，掛上背包帶牠出門冒險、隨時互動。",
    joyFit: "JOY AI 斜放 105.5 × 105.5 mm ✓",
    rawSize: "119.0 mm",
    rotSize: "105.5 mm",
  },
};

const colors = {
  moss: {
    label: "苔綠",
    paint: "#9bbd6c",
    shade: "#588747",
    glow: "#9be870",
    glowSoft: "#5df2d6",
    particle: ["#9be870", "#5df2d6", "#d9ffc4"],
  },
  honey: {
    label: "暖黃",
    paint: "#eec16c",
    shade: "#b37b39",
    glow: "#ffd166",
    glowSoft: "#ff9f68",
    particle: ["#ffd166", "#ffe999", "#ff9f68"],
  },
};

// DOM references
const canvas = document.querySelector("#preview");
const context = canvas.getContext("2d");
const fxCanvas = document.querySelector("#fx-layer");
const fxCtx = fxCanvas.getContext("2d");
const status = document.querySelector("#preview-status");
const joyFitBadge = document.querySelector("#joy-fit-badge");
const printKit = document.querySelector("#print-kit");
const printKitStatus = document.querySelector("#print-kit-status");
const individualParts = document.querySelector("#individual-parts");
const partLinks = document.querySelector("#part-links");
const rotateBtn = document.querySelector("#rotate");
const autoSpinBtn = document.querySelector("#auto-spin");
const installBtn = document.querySelector("#install-color");
const usbStatus = document.querySelector("#usb-status");
const face = document.querySelector("#face-preview");
const faceContext = face.getContext("2d");
const confirmedBadge = document.querySelector("#confirmed-badge");
const confirmPrintBtn = document.querySelector("#confirm-print");
const missionPanel = document.querySelector("#print-mission");

// Tabs & Pet Simulator DOM
const tab3d = document.querySelector("#tab-3d");
const tabPet = document.querySelector("#tab-pet");
const view3d = document.querySelector("#view-3d");
const viewPet = document.querySelector("#view-pet");
const petCanvas = document.querySelector("#pet-sim");
const petCtx = petCanvas.getContext("2d");
const petBezel = document.querySelector("#amoled-bezel");
const petMoodBadge = document.querySelector("#pet-mood-badge");
const petBubble = document.querySelector("#pet-bubble");
const micLiveBtn = document.querySelector("#mic-live-btn");

// Quest DOM
const bedToggleBtn = document.querySelector("#toggle-bed-rot");
const bedPart = document.querySelector("#bed-part");
const bedPartSize = document.querySelector("#bed-part-size");
const bedDemoStatus = document.querySelector("#bed-demo-status");
const questChecks = [...document.querySelectorAll("[data-quest]")];
const questProgressText = document.querySelector("#quest-progress-text");
const questBarFill = document.querySelector("#quest-bar-fill");
const questCompleteBanner = document.querySelector("#quest-complete-banner");

const assets = await fetch("./assets/catalog.json?v=2")
  .then(r => (r.ok ? r.json() : {}))
  .catch(() => ({}));

const modelRequests = new Map();
const stlRequests = new Map();
const selectionKey = "sprout-workshop-selection";
const controls = [...document.querySelectorAll('input[name="mount"], input[name="color"]')];

let angle = -0.65;
let autoSpin = true;
let isDragging = false;
let lastPointerX = 0;
let angularVelocity = 0;
let mesh = null;
let currentMount = null;
let currentColorKey = "moss";
let currentColor = colors.moss;
let updateId = 0;
let bedRotated = false;
let activeTab = "3d";

// ==========================================
// 1. Sparkle Particle FX Layer (for 3D stage)
// ==========================================
const fxParticles = [];
function spawnFxBurst(cx = fxCanvas.width / 2, cy = fxCanvas.height / 2, count = 22) {
  const palette = currentColor.particle;
  for (let i = 0; i < count; i++) {
    const theta = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
    const speed = 2.2 + Math.random() * 5.2;
    fxParticles.push({
      x: cx,
      y: cy,
      vx: Math.cos(theta) * speed,
      vy: Math.sin(theta) * speed - 1.2,
      size: 3 + Math.random() * 5,
      alpha: 1,
      color: palette[i % palette.length],
    });
  }
}

function tickFx() {
  if (!fxParticles.length) {
    fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
    return;
  }
  fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
  for (let i = fxParticles.length - 1; i >= 0; i--) {
    const p = fxParticles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.14;
    p.alpha -= 0.024;
    if (p.alpha <= 0) {
      fxParticles.splice(i, 1);
      continue;
    }
    fxCtx.globalAlpha = p.alpha;
    fxCtx.fillStyle = p.color;
    fxCtx.beginPath();
    fxCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    fxCtx.fill();
  }
  fxCtx.globalAlpha = 1;
}

// ==========================================
// 2. Mini Face Thumbnail (reads actual PET1 .bin)
// ==========================================
function rgb565(color) {
  return `rgb(${Math.round((color >> 11) * 255 / 31)} ${Math.round(((color >> 5) & 63) * 255 / 63)} ${Math.round((color & 31) * 255 / 31)})`;
}

async function drawFace(colorKey, id) {
  const label = colorKey === "moss" ? "苔綠眼＋葉芽" : "暖黃眼＋小花";
  document.querySelector("#face-color").textContent = label;
  face.setAttribute("aria-label", label + "圓屏表情");
  faceContext.clearRect(0, 0, face.width, face.height);
  try {
    const bytes = await readColorAsset(colorKey);
    if (id !== updateId) return;
    const data = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    faceContext.fillStyle = rgb565(data.getUint16(8, true));
    for (const x of [42, 78]) {
      faceContext.beginPath();
      faceContext.ellipse(x, 60, 12, 9, 0, 0, Math.PI * 2);
      faceContext.fill();
    }
    for (const [x, y, index] of [[12, 46, 6], [92, 44, 8]]) {
      faceContext.fillStyle = rgb565(data.getUint16(index, true));
      for (let row = 0; row < 16; row++) {
        for (let col = 0; col < 16; col++) {
          if (data.getUint8(74 + row * 2 + (col >> 3)) & (128 >> (col & 7))) {
            faceContext.fillRect(x + col, y + row, 1, 1);
          }
        }
      }
    }
  } catch {
    if (id === updateId) document.querySelector("#face-color").textContent = "預覽載入中";
  }
}

// ==========================================
// 3. 3D STL Preview & Drag Interaction
// ==========================================
function concept(mount, color) {
  context.clearRect(0, 0, canvas.width, canvas.height);
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;
  context.fillStyle = "rgba(0,0,0,0.28)";
  context.beginPath();
  context.ellipse(cx, cy + 145, 165, 28, 0, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = color.shade;
  context.beginPath();
  context.arc(cx, cy, 118, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = color.paint;
  context.beginPath();
  context.arc(cx - 6, cy - 8, 108, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = "#0a1010";
  context.beginPath();
  context.arc(cx - 6, cy - 8, 72, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = color.glow;
  context.beginPath();
  context.ellipse(cx - 30, cy - 10, 14, 18, 0, 0, Math.PI * 2);
  context.ellipse(cx + 18, cy - 10, 14, 18, 0, 0, Math.PI * 2);
  context.fill();

  if (mount === "bag") {
    context.strokeStyle = color.paint;
    context.lineWidth = 14;
    context.beginPath();
    context.arc(cx, cy - 125, 28, 0, Math.PI * 2);
    context.stroke();
  }
}

function readModel(mount, urls) {
  if (!modelRequests.has(mount)) {
    const buffers = urls.map(url => {
      if (!stlRequests.has(url)) {
        stlRequests.set(
          url,
          fetch(url)
            .then(r => {
              if (!r.ok) throw Error("Missing preview");
              return r.arrayBuffer();
            })
            .catch(err => {
              stlRequests.delete(url);
              throw err;
            })
        );
      }
      return stlRequests.get(url);
    });
    modelRequests.set(
      mount,
      Promise.all(buffers)
        .then(readSTL)
        .catch(err => {
          modelRequests.delete(mount);
          throw err;
        })
    );
  }
  return modelRequests.get(mount);
}

function showDownloads(item) {
  const bundle = item?.bundle;
  const files = item?.files ?? [];
  printKit.hidden = !bundle;
  individualParts.hidden = !files.length;
  printKitStatus.textContent = bundle
    ? `已備妥 ${files.length} 件獨立 STL 零件包與裝配指南。`
    : "列印檔案暫時無法載入，請重新整理。";
  if (bundle) {
    printKit.href = bundle.url;
    printKit.textContent = "⬇️ " + bundle.label;
  }
  partLinks.replaceChildren(
    ...files.map(file => {
      const link = document.createElement("a");
      link.href = file.url;
      link.download = "";
      link.textContent = file.label;
      return link;
    })
  );
}

function updateBedVisual() {
  const m = mounts[currentMount || "desk"];
  bedPart.classList.toggle("is-rotated", bedRotated);
  if (bedRotated) {
    bedPartSize.textContent = m.rotSize + " ✓";
    bedDemoStatus.textContent = `目前：45° 斜放（外框約 ${m.rotSize}，安全留在 120mm 平台內！）`;
    bedToggleBtn.textContent = "↩️ 恢復 0° 直放比較";
  } else {
    bedPartSize.textContent = m.rawSize;
    bedDemoStatus.textContent = `目前：0° 直放（長約 ${m.rawSize}，貼近 120mm 邊界）`;
    bedToggleBtn.textContent = "🔄 點我看 45° 斜放示範";
  }
}

async function update() {
  const id = ++updateId;
  const mount = document.querySelector('[name="mount"]:checked').value;
  const colorKey = document.querySelector('[name="color"]:checked').value;
  try {
    localStorage.setItem(selectionKey, JSON.stringify({ mount, color: colorKey }));
  } catch {}

  const changed = mount !== currentMount || colorKey !== currentColorKey;
  currentColorKey = colorKey;
  currentColor = colors[colorKey];
  petBezel.classList.toggle("is-honey", colorKey === "honey");

  void drawFace(colorKey, id);
  const title = mounts[mount].label + " · " + currentColor.label;
  document.querySelector("#selection").textContent = title;
  document.querySelector("#selection-description").textContent = mounts[mount].description;
  joyFitBadge.textContent = mounts[mount].joyFit;
  confirmedBadge.textContent = "目前鎖定：" + title;
  canvas.setAttribute("aria-label", title + " 3D 預覽");

  if (changed) spawnFxBurst();

  if (mount === currentMount && mesh) {
    drawMesh(canvas, mesh, angle, currentColor.paint);
    status.textContent = "3D 實物模型 · " + title;
    updateBedVisual();
    return;
  }

  if (mount !== currentMount) {
    currentMount = mount;
    angle = -0.65;
    showDownloads(assets[mount]);
  }
  updateBedVisual();

  mesh = null;
  rotateBtn.disabled = true;
  concept(mount, currentColor);
  const item = assets[mount];
  if (!item?.preview?.length) {
    status.textContent = "概念預覽 · STL 暫時無法載入";
    return;
  }
  status.textContent = "正在載入 3D STL 模型…";
  try {
    const model = await readModel(mount, item.preview);
    if (id !== updateId) return;
    mesh = model;
    drawMesh(canvas, mesh, angle, currentColor.paint);
    status.textContent = "3D 實物模型 · " + title;
    rotateBtn.disabled = false;
  } catch {
    if (id === updateId) status.textContent = "概念預覽 · 無法載入 STL";
  }
}

// Drag-to-rotate on 3D canvas
canvas.addEventListener("pointerdown", e => {
  if (!mesh) return;
  isDragging = true;
  lastPointerX = e.clientX;
  angularVelocity = 0;
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener("pointermove", e => {
  if (!isDragging || !mesh) return;
  const dx = e.clientX - lastPointerX;
  lastPointerX = e.clientX;
  angularVelocity = dx * 0.012;
  angle += angularVelocity;
  drawMesh(canvas, mesh, angle, currentColor.paint);
});
const endDrag = () => { isDragging = false; };
canvas.addEventListener("pointerup", endDrag);
canvas.addEventListener("pointercancel", endDrag);

rotateBtn.addEventListener("click", () => {
  if (!mesh) return;
  angle += Math.PI / 4;
  drawMesh(canvas, mesh, angle, currentColor.paint);
});

autoSpinBtn.addEventListener("click", () => {
  autoSpin = !autoSpin;
  autoSpinBtn.classList.toggle("is-active", autoSpin);
  autoSpinBtn.setAttribute("aria-pressed", String(autoSpin));
  autoSpinBtn.textContent = autoSpin ? "自動展示：開" : "自動展示：關";
});

// ==========================================
// 4. Interactive Round AMOLED Pet Simulator
//    (Touch + Simulated & Live Mic Reactions)
// ==========================================
const pet = {
  mood: "calm", // calm | happy | blow | startled | listen
  moodUntil: 0,
  gazeX: 0,
  targetGazeX: 0,
  audioLevel: 0,
  ringPulse: 0,
  shakeOffset: 0,
  particles: [],
};

function setPetReaction(mood, durationMs, text, extra = {}) {
  pet.mood = mood;
  pet.moodUntil = performance.now() + durationMs;
  if (extra.gaze !== undefined) pet.targetGazeX = extra.gaze;
  if (extra.ring) pet.ringPulse = extra.ring;
  if (text) petBubble.textContent = text;
  const labels = {
    calm: "心情：平靜發光中",
    happy: "心情：超開心 ✨",
    blow: "心情：被風吹得瞇瞇眼 💨",
    startled: "心情：嚇了一大跳！⚡",
    listen: "心情：聽聲辨位中 👂",
  };
  petMoodBadge.textContent = labels[mood] || labels.calm;
}

function spawnPetParticles(type, count = 12) {
  for (let i = 0; i < count; i++) {
    pet.particles.push({
      type,
      x: type === "leaf" ? 40 + Math.random() * 80 : 170 + Math.random() * 126,
      y: type === "leaf" ? 130 + Math.random() * 200 : 180 + Math.random() * 80,
      vx: type === "leaf" ? 4.5 + Math.random() * 4.5 : (Math.random() - 0.5) * 4,
      vy: type === "leaf" ? (Math.random() - 0.5) * 2.4 : -2.5 - Math.random() * 3,
      life: 1,
      size: 10 + Math.random() * 10,
      rot: Math.random() * Math.PI * 2,
    });
  }
}

function triggerPetAction(action) {
  if (action === "pet") {
    setPetReaction("happy", 2200, "摸摸頭～苔芽覺得好溫暖！💚", { ring: 0.65 });
    spawnPetParticles("heart", 9);
  } else if (action === "clap") {
    setPetReaction("happy", 2600, "👏 偵測到拍手！喚醒＋星環跳躍！", { ring: 1.0, gaze: 0 });
    spawnPetParticles("spark", 16);
  } else if (action === "blow") {
    setPetReaction("blow", 2400, "💨 呼～對螢幕吹氣，葉芽飛起來了！", { ring: 0.85, gaze: 12 });
    spawnPetParticles("leaf", 18);
  } else if (action === "left") {
    setPetReaction("listen", 2000, "👂 雙麥克風偵測：左邊有人叫我！", { gaze: -46, ring: 0.55 });
  } else if (action === "right") {
    setPetReaction("listen", 2000, "👂 雙麥克風偵測：右邊有人叫我！", { gaze: 46, ring: 0.55 });
  } else if (action === "shout") {
    setPetReaction("startled", 2000, "📢 哇！太大聲嚇到我了啦！", { ring: 1.2, gaze: 0 });
    spawnPetParticles("spark", 12);
  }
}

document.querySelectorAll("[data-action]").forEach(btn => {
  btn.addEventListener("click", () => triggerPetAction(btn.dataset.action));
});
petCanvas.addEventListener("click", () => triggerPetAction("pet"));

// Live PC Microphone Test (Optional Web Audio API)
let micStream = null;
let micAnalyser = null;
let micData = null;
let lastMicTrigger = 0;

async function toggleLiveMic() {
  if (micStream) {
    micStream.getTracks().forEach(t => t.stop());
    micStream = null;
    micAnalyser = null;
    micLiveBtn.classList.remove("is-listening");
    micLiveBtn.textContent = "🎙️ 開啟電腦麥克風實測";
    petBubble.textContent = "已關閉麥克風，可繼續用下方按鈕互動。";
    return;
  }
  try {
    micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const audioCtx = new AudioContext();
    const src = audioCtx.createMediaStreamSource(micStream);
    micAnalyser = audioCtx.createAnalyser();
    micAnalyser.fftSize = 256;
    src.connect(micAnalyser);
    micData = new Uint8Array(micAnalyser.frequencyBinCount);
    micLiveBtn.classList.add("is-listening");
    micLiveBtn.textContent = "🔴 麥克風收音中（點擊關閉）";
    petBubble.textContent = "🎙️ 試著對麥克風拍手、說話或輕輕吹氣！";
  } catch {
    petBubble.textContent = "無法取得麥克風權限，改用下方互動按鈕也可以玩喔！";
  }
}
micLiveBtn.addEventListener("click", toggleLiveMic);

function drawPetSimulator(now) {
  if (now > pet.moodUntil && pet.mood !== "calm") {
    pet.mood = "calm";
    pet.targetGazeX = Math.sin(now * 0.0008) * 18;
    petMoodBadge.textContent = "心情：平靜發光中";
  } else if (pet.mood === "calm") {
    pet.targetGazeX = Math.sin(now * 0.0009) * 20;
  }

  // Live microphone sampling
  if (micAnalyser && micData) {
    micAnalyser.getByteFrequencyData(micData);
    let sum = 0;
    let lowSum = 0;
    for (let i = 0; i < micData.length; i++) {
      sum += micData[i];
      if (i < 16) lowSum += micData[i];
    }
    const avg = sum / (micData.length * 255);
    const lowAvg = lowSum / (16 * 255);
    pet.audioLevel = pet.audioLevel * 0.65 + avg * 1.8 * 0.35;
    if (now - lastMicTrigger > 950) {
      if (avg > 0.38) {
        lastMicTrigger = now;
        triggerPetAction("shout");
      } else if (lowAvg > 0.36 && avg < 0.32) {
        lastMicTrigger = now;
        triggerPetAction("blow");
      } else if (avg > 0.22) {
        lastMicTrigger = now;
        triggerPetAction("clap");
      }
    }
  } else {
    pet.audioLevel *= 0.9;
  }

  pet.ringPulse = Math.max(pet.ringPulse * 0.93, pet.audioLevel);
  pet.gazeX += (pet.targetGazeX - pet.gazeX) * 0.14;
  pet.shakeOffset = pet.mood === "startled" ? Math.sin(now * 0.09) * 10 : 0;

  const w = petCanvas.width;
  const h = petCanvas.height;
  const cx = w / 2;
  const cy = h / 2;

  petCtx.clearRect(0, 0, w, h);
  // Deep AMOLED black background
  petCtx.fillStyle = "#050808";
  petCtx.fillRect(0, 0, w, h);

  // Reactive Neon Audio Ring around the circular screen
  const ringBars = 36;
  const baseRadius = 198;
  for (let i = 0; i < ringBars; i++) {
    const a = (Math.PI * 2 * i) / ringBars - Math.PI / 2;
    const wave =
      Math.sin(now * 0.006 + i * 0.6) * 0.5 + 0.5;
    const amp = 4 + (pet.ringPulse * 28 + 3) * (0.35 + wave * 0.65);
    const x1 = cx + Math.cos(a) * (baseRadius - amp * 0.35);
    const y1 = cy + Math.sin(a) * (baseRadius - amp * 0.35);
    const x2 = cx + Math.cos(a) * (baseRadius + amp * 0.65);
    const y2 = cy + Math.sin(a) * (baseRadius + amp * 0.65);
    petCtx.strokeStyle = i % 2 === 0 ? currentColor.glow : currentColor.glowSoft;
    petCtx.globalAlpha = 0.28 + Math.min(0.72, pet.ringPulse * 0.9);
    petCtx.lineWidth = 5;
    petCtx.lineCap = "round";
    petCtx.beginPath();
    petCtx.moveTo(x1, y1);
    petCtx.lineTo(x2, y2);
    petCtx.stroke();
  }
  petCtx.globalAlpha = 1;

  // Cute sprout leaf / flower emblem at top
  const sway = Math.sin(now * 0.004) * 5 + (pet.mood === "blow" ? 22 : 0);
  petCtx.save();
  petCtx.translate(cx + pet.shakeOffset * 0.4, 96);
  petCtx.rotate((sway * Math.PI) / 180);
  petCtx.fillStyle = currentColor.glow;
  petCtx.beginPath();
  petCtx.ellipse(-18, -8, 22, 12, -0.45, 0, Math.PI * 2);
  petCtx.ellipse(18, -8, 22, 12, 0.45, 0, Math.PI * 2);
  petCtx.fill();
  petCtx.restore();

  // Blink calculation
  const blinkCycle = now % 4200;
  const blink = blinkCycle > 4020 ? 1 - Math.abs(blinkCycle - 4110) / 90 : 0;

  // Draw glowing eyes
  const eyeColor = pet.mood === "startled" ? "#ff7a99" : currentColor.glow;
  const eyeY = cy + (pet.mood === "happy" ? -6 : 0) + Math.sin(now * 0.003) * 4;
  petCtx.shadowColor = eyeColor;
  petCtx.shadowBlur = 24;
  petCtx.fillStyle = eyeColor;
  petCtx.strokeStyle = eyeColor;

  for (const side of [-1, 1]) {
    const ex = cx + side * 78 + pet.gazeX + pet.shakeOffset;
    if (pet.mood === "happy") {
      petCtx.lineWidth = 16;
      petCtx.lineCap = "round";
      petCtx.beginPath();
      petCtx.arc(ex, eyeY + 14, 34, Math.PI * 1.15, Math.PI * 1.85);
      petCtx.stroke();
    } else if (pet.mood === "blow") {
      petCtx.lineWidth = 14;
      petCtx.lineCap = "round";
      petCtx.beginPath();
      if (side < 0) {
        petCtx.moveTo(ex - 26, eyeY - 16);
        petCtx.lineTo(ex + 20, eyeY);
        petCtx.lineTo(ex - 26, eyeY + 16);
      } else {
        petCtx.moveTo(ex + 26, eyeY - 16);
        petCtx.lineTo(ex - 20, eyeY);
        petCtx.lineTo(ex + 26, eyeY + 16);
      }
      petCtx.stroke();
    } else if (pet.mood === "startled") {
      petCtx.lineWidth = 12;
      petCtx.beginPath();
      petCtx.arc(ex, eyeY, 34, 0, Math.PI * 2);
      petCtx.stroke();
      petCtx.beginPath();
      petCtx.arc(ex, eyeY, 10, 0, Math.PI * 2);
      petCtx.fill();
    } else {
      const eh = Math.max(7, 48 * (1 - blink * 0.88));
      const ew = 34 + (pet.mood === "listen" ? 4 : 0);
      petCtx.beginPath();
      petCtx.roundRect(ex - ew, eyeY - eh, ew * 2, eh * 2, Math.min(ew, eh));
      petCtx.fill();
    }
  }
  petCtx.shadowBlur = 0;

  // Cute reactive mouth when voice/mic is active or happy
  if (pet.ringPulse > 0.18 || pet.mood === "happy" || pet.mood === "startled") {
    petCtx.fillStyle = currentColor.glowSoft;
    const mh = pet.mood === "startled" ? 24 : 8 + pet.ringPulse * 24;
    petCtx.beginPath();
    petCtx.ellipse(cx + pet.gazeX * 0.6 + pet.shakeOffset, eyeY + 72, 18, mh, 0, 0, Math.PI * 2);
    petCtx.fill();
  }

  // Floating pet particles (hearts / leaves / sparks)
  for (let i = pet.particles.length - 1; i >= 0; i--) {
    const p = pet.particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.rot += 0.08;
    p.life -= 0.018;
    if (p.life <= 0) {
      pet.particles.splice(i, 1);
      continue;
    }
    petCtx.save();
    petCtx.globalAlpha = p.life;
    petCtx.translate(p.x, p.y);
    petCtx.rotate(p.rot);
    if (p.type === "heart") {
      petCtx.fillStyle = "#ff7a99";
      petCtx.font = `${Math.round(p.size * 1.5)}px sans-serif`;
      petCtx.fillText("♥", -8, 6);
    } else if (p.type === "leaf") {
      petCtx.fillStyle = currentColor.glow;
      petCtx.beginPath();
      petCtx.ellipse(0, 0, p.size, p.size * 0.52, 0, 0, Math.PI * 2);
      petCtx.fill();
    } else {
      petCtx.fillStyle = "#ffd166";
      petCtx.beginPath();
      petCtx.arc(0, 0, p.size * 0.45, 0, Math.PI * 2);
      petCtx.fill();
    }
    petCtx.restore();
  }
}

// Unified Animation Loop
function animate(now) {
  if (activeTab === "3d") {
    if (mesh && !isDragging) {
      if (Math.abs(angularVelocity) > 0.001) {
        angle += angularVelocity;
        angularVelocity *= 0.92;
        drawMesh(canvas, mesh, angle, currentColor.paint);
      } else if (autoSpin) {
        angle += 0.0055;
        drawMesh(canvas, mesh, angle, currentColor.paint);
      }
    }
    tickFx();
  } else {
    drawPetSimulator(now);
  }
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);

// Tab switching
function setTab(next) {
  activeTab = next;
  const is3d = next === "3d";
  tab3d.classList.toggle("is-active", is3d);
  tabPet.classList.toggle("is-active", !is3d);
  tab3d.setAttribute("aria-selected", String(is3d));
  tabPet.setAttribute("aria-selected", String(!is3d));
  view3d.hidden = !is3d;
  viewPet.hidden = is3d;
}
tab3d.addEventListener("click", () => setTab("3d"));
tabPet.addEventListener("click", () => setTab("pet"));

// ==========================================
// 5. Confirm Outfit → Print Quest & JOY AI Tutorial
// ==========================================
confirmPrintBtn.addEventListener("click", () => {
  spawnFxBurst(fxCanvas.width / 2, fxCanvas.height / 2, 34);
  missionPanel.classList.add("is-highlighted");
  missionPanel.scrollIntoView({ behavior: "smooth", block: "start" });
  setTimeout(() => missionPanel.classList.remove("is-highlighted"), 1800);
});

bedToggleBtn.addEventListener("click", () => {
  bedRotated = !bedRotated;
  updateBedVisual();
});

function updateQuestProgress() {
  const doneCount = questChecks.filter(c => c.checked).length;
  questProgressText.textContent = `完成進度 ${doneCount} / ${questChecks.length} 關`;
  questBarFill.style.width = `${(doneCount / questChecks.length) * 100}%`;
  questChecks.forEach(c => {
    c.closest(".quest-step")?.classList.toggle("is-done", c.checked);
  });
  questCompleteBanner.hidden = doneCount < questChecks.length;
}
questChecks.forEach(c => c.addEventListener("change", updateQuestProgress));

// ==========================================
// 6. USB Web Serial Theme Install (Preserved)
// ==========================================
if (!window.isSecureContext || !navigator.serial) {
  installBtn.disabled = true;
  usbStatus.textContent = "請用電腦版 Chrome 或 Edge 開啟，再透過 USB 安裝。";
}
installBtn.addEventListener("click", async () => {
  const colorKey = document.querySelector('[name="color"]:checked').value;
  installBtn.disabled = true;
  usbStatus.textContent = "正在連接 ESP32 裝置…";
  try {
    await installColor(colorKey);
    usbStatus.textContent = colors[colorKey].label + "已寫入！裝置設定會顯示「極光」，回首頁就能看到新配色。";
    spawnFxBurst();
  } catch (error) {
    const messages = {
      NotFoundError: "尚未選擇 USB 裝置。請接好資料線再試。",
      ASSET: "配色檔案載入失敗，請重新整理再試。",
      PET_CARD: "讀不到記憶卡。請確認已插入 FAT32 microSD。",
      UPDATE: "請先從系統更新區更新圓屏韌體。",
      TIMEOUT: "裝置未回覆。請回到圓屏主選單並關閉其他占用 USB 的視窗。",
    };
    usbStatus.textContent = messages[error.name] || messages[error.message] || "USB 安裝未完成，請重新插拔資料線再試。";
  } finally {
    installBtn.disabled = false;
  }
});

// Restore saved selection
try {
  const saved = JSON.parse(localStorage.getItem(selectionKey));
  for (const input of controls) {
    if (saved?.[input.name] === input.value) input.checked = true;
  }
} catch {}
for (const input of controls) input.addEventListener("change", update);
update();
updateQuestProgress();
