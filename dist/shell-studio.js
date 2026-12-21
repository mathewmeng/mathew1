// Universal 3D Shell & Pet Studio (Zero-dependency Canvas 3D renderer)
// Supports drag-to-rotate, shell color switching, pet screen switching, and Desktop vs Bag Charm toggle.

const SHELL_COLORS = {
  white: {
    name: "霧面白",
    base: "#eef2f7",
    light: "#ffffff",
    mid: "#dce3ee",
    dark: "#94a3b8",
    rim: "#cbd5e1",
    accent: "#0092dd",
    standDark: "#cbd5e1",
  },
  indigo: {
    name: "靛藍",
    base: "#4f46e5",
    light: "#818cf8",
    mid: "#4338ca",
    dark: "#1e1b4b",
    rim: "#a5b4fc",
    accent: "#e0e7ff",
    standDark: "#312e81",
  },
  peach: {
    name: "蜜桃粉",
    base: "#fda4af",
    light: "#ffe4e6",
    mid: "#fb7185",
    dark: "#9f1239",
    rim: "#fecdd3",
    accent: "#fff1f2",
    standDark: "#e11d48",
  },
  obsidian: {
    name: "曜石黑",
    base: "#1e293b",
    light: "#475569",
    mid: "#0f172a",
    dark: "#020617",
    rim: "#64748b",
    accent: "#818cf8",
    standDark: "#0f172a",
  },
};

const PET_THEMES = {
  pudding: { label: "布丁電鼠" },
  "berry-mochi": { label: "草莓麻糬貓" },
  "cyber-bot": { label: "霓虹賽博機" },
  "cloud-capy": { label: "雲朵小水豚" },
  "shiba-astro": { label: "星際柴犬" },
  "mint-dino": { label: "薄荷恐龍" },
  "pixel-sprite": { label: "像素精靈" },
  robot: { label: "經典機器人" },
};

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function drawPetScreen(ctx, r, petId, t) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.clip();

  const blinkCycle = t % 3.8;
  const isBlinking = blinkCycle > 3.62 && blinkCycle < 3.76;
  const eyeScaleY = isBlinking ? 0.14 : 1;
  const bob = Math.sin(t * 2.4) * (r * 0.03);

  if (petId === "pudding") {
    const bg = ctx.createRadialGradient(0, -r * 0.25, r * 0.1, 0, 0, r);
    bg.addColorStop(0, "#fef08a");
    bg.addColorStop(0.7, "#facc15");
    bg.addColorStop(1, "#eab308");
    ctx.fillStyle = bg;
    ctx.fillRect(-r, -r, r * 2, r * 2);

    // Cheeks
    ctx.fillStyle = "#f97316";
    ctx.beginPath();
    ctx.arc(-r * 0.56, r * 0.14 + bob, r * 0.17, 0, Math.PI * 2);
    ctx.arc(r * 0.56, r * 0.14 + bob, r * 0.17, 0, Math.PI * 2);
    ctx.fill();

    // Eyes
    ctx.fillStyle = "#1c1917";
    for (const sx of [-1, 1]) {
      ctx.save();
      ctx.translate(sx * r * 0.34, -r * 0.08 + bob);
      ctx.scale(1, eyeScaleY);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.15, 0, Math.PI * 2);
      ctx.fill();
      if (!isBlinking) {
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(-r * 0.04, -r * 0.05, r * 0.055, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#1c1917";
      }
      ctx.restore();
    }

    // Smile
    ctx.strokeStyle = "#422006";
    ctx.lineWidth = r * 0.055;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(-r * 0.09, r * 0.12 + bob, r * 0.09, 0.15, Math.PI - 0.15);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(r * 0.09, r * 0.12 + bob, r * 0.09, 0.15, Math.PI - 0.15);
    ctx.stroke();
  } else if (petId === "berry-mochi") {
    const bg = ctx.createRadialGradient(0, -r * 0.2, r * 0.1, 0, 0, r);
    bg.addColorStop(0, "#ffe4f0");
    bg.addColorStop(0.68, "#f9a8d4");
    bg.addColorStop(1, "#ec4899");
    ctx.fillStyle = bg;
    ctx.fillRect(-r, -r, r * 2, r * 2);

    // Cute inner cat ears at top
    ctx.fillStyle = "#db2777";
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(sx * r * 0.28, -r * 0.62 + bob);
      ctx.lineTo(sx * r * 0.62, -r * 0.85 + bob);
      ctx.lineTo(sx * r * 0.64, -r * 0.44 + bob);
      ctx.closePath();
      ctx.fill();
    }

    // Rosy cheeks
    ctx.fillStyle = "rgba(244, 63, 94, 0.35)";
    ctx.beginPath();
    ctx.ellipse(-r * 0.48, r * 0.16 + bob, r * 0.16, r * 0.1, 0, 0, Math.PI * 2);
    ctx.ellipse(r * 0.48, r * 0.16 + bob, r * 0.16, r * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eyes
    ctx.fillStyle = "#1f1629";
    for (const sx of [-1, 1]) {
      ctx.save();
      ctx.translate(sx * r * 0.32, -r * 0.04 + bob);
      ctx.scale(1, eyeScaleY);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.13, r * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();
      if (!isBlinking) {
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(-r * 0.035, -r * 0.055, r * 0.05, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#1f1629";
      }
      ctx.restore();
    }

    // Cat mouth
    ctx.strokeStyle = "#9d174d";
    ctx.lineWidth = r * 0.05;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(0, r * 0.16 + bob, r * 0.11, 0.2, Math.PI - 0.2);
    ctx.stroke();
  } else if (petId === "cyber-bot") {
    const bg = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
    bg.addColorStop(0, "#1e1b4b");
    bg.addColorStop(1, "#090d1f");
    ctx.fillStyle = bg;
    ctx.fillRect(-r, -r, r * 2, r * 2);

    // Subtle neon grid
    ctx.strokeStyle = "rgba(56, 189, 248, 0.14)";
    ctx.lineWidth = 1;
    const step = r * 0.26;
    for (let x = -r; x <= r; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, -r);
      ctx.lineTo(x, r);
      ctx.stroke();
    }
    for (let y = -r; y <= r; y += step) {
      ctx.beginPath();
      ctx.moveTo(-r, y);
      ctx.lineTo(r, y);
      ctx.stroke();
    }

    // Visor eyes
    ctx.shadowColor = "#38bdf8";
    ctx.shadowBlur = 12;
    ctx.fillStyle = "#38bdf8";
    const h = isBlinking ? r * 0.04 : r * 0.15;
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.roundRect(sx * r * 0.34 - r * 0.16, -r * 0.12 - h / 2 + bob, r * 0.32, h, r * 0.05);
      ctx.fill();
    }

    // Animated voice equalizer bars
    ctx.shadowBlur = 6;
    const bars = 7;
    const bw = r * 0.06;
    const gap = r * 0.095;
    const startX = -((bars - 1) * gap) / 2;
    for (let i = 0; i < bars; i++) {
      const amp = 0.08 + 0.12 * Math.abs(Math.sin(t * 4.5 + i * 0.85));
      const bh = r * amp;
      ctx.fillStyle = i % 2 === 0 ? "#818cf8" : "#38bdf8";
      ctx.beginPath();
      ctx.roundRect(startX + i * gap - bw / 2, r * 0.32 - bh / 2, bw, bh, bw / 2);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
  } else if (petId === "cloud-capy") {
    // Sky background
    const bg = ctx.createLinearGradient(0, -r, 0, r);
    bg.addColorStop(0, "#7dd3fc");
    bg.addColorStop(1, "#38bdf8");
    ctx.fillStyle = bg;
    ctx.fillRect(-r, -r, r * 2, r * 2);

    // Cream capybara head
    ctx.fillStyle = "#fef3c7";
    ctx.beginPath();
    ctx.ellipse(0, r * 0.32 + bob * 0.6, r * 0.72, r * 0.58, 0, 0, Math.PI * 2);
    ctx.fill();

    // Snout
    ctx.fillStyle = "#fde68a";
    ctx.beginPath();
    ctx.ellipse(0, r * 0.34 + bob * 0.6, r * 0.34, r * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Calm flat eyes
    ctx.strokeStyle = "#451a03";
    ctx.lineWidth = r * 0.06;
    ctx.lineCap = "round";
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(sx * r * 0.26 - r * 0.1, r * 0.12 + bob * 0.6);
      ctx.lineTo(sx * r * 0.26 + r * 0.1, r * 0.12 + bob * 0.6);
      ctx.stroke();
    }

    // Bobbing tangerine on head
    const orangeBob = Math.sin(t * 3.2) * (r * 0.045);
    ctx.fillStyle = "#f97316";
    ctx.beginPath();
    ctx.arc(0, -r * 0.36 + orangeBob, r * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#22c55e";
    ctx.beginPath();
    ctx.ellipse(r * 0.05, -r * 0.58 + orangeBob, r * 0.09, r * 0.045, -0.35, 0, Math.PI * 2);
    ctx.fill();
  } else if (petId === "shiba-astro") {
    // Starry deep-space backdrop
    const bg = ctx.createRadialGradient(0, -r * 0.2, r * 0.1, 0, 0, r);
    bg.addColorStop(0, "#1e293b");
    bg.addColorStop(0.65, "#0f172a");
    bg.addColorStop(1, "#060916");
    ctx.fillStyle = bg;
    ctx.fillRect(-r, -r, r * 2, r * 2);

    // Twinkling stars
    const stars = [
      [-0.65, -0.58, 0.032], [0.64, -0.52, 0.028], [-0.72, 0.12, 0.024],
      [0.7, 0.24, 0.03], [-0.35, -0.78, 0.022], [0.38, -0.74, 0.026],
    ];
    for (let i = 0; i < stars.length; i++) {
      const [sx, sy, sr] = stars[i];
      const alpha = 0.45 + 0.55 * Math.abs(Math.sin(t * 2.2 + i * 1.4));
      ctx.fillStyle = `rgba(254, 240, 138, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx * r, sy * r, sr * r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Pointy Shiba ears with subtle twitch
    const earTwitch = Math.sin(t * 3.6) * (r * 0.025);
    for (const sx of [-1, 1]) {
      ctx.fillStyle = "#f59e0b";
      ctx.beginPath();
      ctx.moveTo(sx * r * 0.2, -r * 0.42 + bob);
      ctx.lineTo(sx * r * 0.54, -r * 0.72 + bob + (sx > 0 ? earTwitch : -earTwitch));
      ctx.lineTo(sx * r * 0.56, -r * 0.24 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#fef3c7";
      ctx.beginPath();
      ctx.moveTo(sx * r * 0.27, -r * 0.4 + bob);
      ctx.lineTo(sx * r * 0.47, -r * 0.6 + bob + (sx > 0 ? earTwitch : -earTwitch));
      ctx.lineTo(sx * r * 0.49, -r * 0.29 + bob);
      ctx.closePath();
      ctx.fill();
    }

    // Golden Shiba head
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.ellipse(0, r * 0.04 + bob, r * 0.62, r * 0.54, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cream Shiba lower face & eyebrows
    ctx.fillStyle = "#fffbeb";
    ctx.beginPath();
    ctx.ellipse(0, r * 0.2 + bob, r * 0.54, r * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-r * 0.22, -r * 0.16 + bob, r * 0.09, r * 0.055, -0.2, 0, Math.PI * 2);
    ctx.ellipse(r * 0.22, -r * 0.16 + bob, r * 0.09, r * 0.055, 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Eyes
    ctx.fillStyle = "#1c1917";
    for (const sx of [-1, 1]) {
      ctx.save();
      ctx.translate(sx * r * 0.24, -r * 0.01 + bob);
      ctx.scale(1, eyeScaleY);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.1, 0, Math.PI * 2);
      ctx.fill();
      if (!isBlinking) {
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(-r * 0.03, -r * 0.035, r * 0.035, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#1c1917";
      }
      ctx.restore();
    }

    // Nose & happy Shiba smile
    ctx.fillStyle = "#292524";
    ctx.beginPath();
    ctx.ellipse(0, r * 0.1 + bob, r * 0.075, r * 0.05, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#451a03";
    ctx.lineWidth = r * 0.04;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(-r * 0.065, r * 0.16 + bob, r * 0.065, 0.15, Math.PI - 0.15);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(r * 0.065, r * 0.16 + bob, r * 0.065, 0.15, Math.PI - 0.15);
    ctx.stroke();

    // Translucent glass space helmet ring & highlight
    ctx.strokeStyle = "rgba(125, 211, 252, 0.72)";
    ctx.lineWidth = r * 0.055;
    ctx.beginPath();
    ctx.arc(0, r * 0.02 + bob * 0.5, r * 0.76, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.5)";
    ctx.lineWidth = r * 0.04;
    ctx.beginPath();
    ctx.arc(0, r * 0.02 + bob * 0.5, r * 0.68, Math.PI * 1.12, Math.PI * 1.48);
    ctx.stroke();
  } else if (petId === "mint-dino") {
    // Soft pastel mint background
    const bg = ctx.createRadialGradient(0, -r * 0.25, r * 0.1, 0, 0, r);
    bg.addColorStop(0, "#d1fae5");
    bg.addColorStop(0.68, "#6ee7b7");
    bg.addColorStop(1, "#34d399");
    ctx.fillStyle = bg;
    ctx.fillRect(-r, -r, r * 2, r * 2);

    // Cute rounded dorsal ridges at top
    ctx.fillStyle = "#059669";
    for (const [rx, ry, rad] of [[-0.24, -0.74, 0.15], [0, -0.82, 0.17], [0.24, -0.74, 0.15]]) {
      ctx.beginPath();
      ctx.arc(rx * r, ry * r + bob * 0.8, rad * r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Rosy peach cheeks + tiny freckles
    ctx.fillStyle = "rgba(251, 113, 133, 0.4)";
    ctx.beginPath();
    ctx.ellipse(-r * 0.5, r * 0.12 + bob, r * 0.16, r * 0.1, 0, 0, Math.PI * 2);
    ctx.ellipse(r * 0.5, r * 0.12 + bob, r * 0.16, r * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#047857";
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(sx * r * 0.44, r * 0.08 + bob, r * 0.024, 0, Math.PI * 2);
      ctx.arc(sx * r * 0.54, r * 0.11 + bob, r * 0.024, 0, Math.PI * 2);
      ctx.fill();
    }

    // Big glossy dino eyes
    ctx.fillStyle = "#064e3b";
    for (const sx of [-1, 1]) {
      ctx.save();
      ctx.translate(sx * r * 0.31, -r * 0.08 + bob);
      ctx.scale(1, eyeScaleY);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.145, 0, Math.PI * 2);
      ctx.fill();
      if (!isBlinking) {
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(-r * 0.04, -r * 0.05, r * 0.052, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#064e3b";
      }
      ctx.restore();
    }

    // Big cheerful open dino grin
    ctx.fillStyle = "#fb7185";
    ctx.beginPath();
    ctx.arc(0, r * 0.18 + bob, r * 0.22, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#064e3b";
    ctx.lineWidth = r * 0.045;
    ctx.stroke();
  } else if (petId === "pixel-sprite") {
    // Retro 8-bit arcade deep navy + scanlines
    ctx.fillStyle = "#090d24";
    ctx.fillRect(-r, -r, r * 2, r * 2);
    const px = Math.max(4, Math.round(r * 0.11));

    // Subtle CRT scanlines
    ctx.fillStyle = "rgba(56, 189, 248, 0.08)";
    for (let y = -r; y < r; y += px * 0.85) {
      ctx.fillRect(-r, y, r * 2, 2);
    }

    const pBob = Math.round(bob / (px * 0.5)) * (px * 0.5);
    ctx.shadowColor = "#22d3ee";
    ctx.shadowBlur = 10;
    ctx.fillStyle = "#22d3ee";

    // Blocky 8-bit neon pixel eyes
    for (const sx of [-1, 1]) {
      const ex = sx * px * 2.8 - px * 1.5;
      const ey = -px * 1.4 + pBob;
      if (isBlinking) {
        ctx.fillRect(ex, ey + px, px * 3, px);
      } else {
        ctx.fillRect(ex, ey, px * 3, px * 3);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(ex + px * 0.4, ey + px * 0.4, px, px);
        ctx.fillStyle = "#22d3ee";
      }
    }

    // Neon pink pixel blush squares
    ctx.shadowColor = "#f472b6";
    ctx.fillStyle = "#f472b6";
    ctx.fillRect(-px * 5.2, px * 1.8 + pBob, px * 1.4, px);
    ctx.fillRect(px * 3.8, px * 1.8 + pBob, px * 1.4, px);

    // Pixel smile
    ctx.shadowColor = "#a3e635";
    ctx.fillStyle = "#a3e635";
    ctx.fillRect(-px * 1.5, px * 2.4 + pBob, px, px * 0.9);
    ctx.fillRect(-px * 0.5, px * 3.1 + pBob, px, px * 0.9);
    ctx.fillRect(px * 0.5, px * 2.4 + pBob, px, px * 0.9);
    ctx.shadowBlur = 0;
  } else {
    // Classic Robot (true-black OLED)
    ctx.fillStyle = "#070910";
    ctx.fillRect(-r, -r, r * 2, r * 2);

    ctx.shadowColor = "#38bdf8";
    ctx.shadowBlur = 16;
    ctx.fillStyle = "#8cecff";
    for (const sx of [-1, 1]) {
      ctx.save();
      ctx.translate(sx * r * 0.3, -r * 0.02 + bob);
      ctx.scale(1, eyeScaleY);
      ctx.beginPath();
      ctx.roundRect(-r * 0.14, -r * 0.21, r * 0.28, r * 0.42, r * 0.14);
      ctx.fill();
      ctx.restore();
    }
    ctx.shadowBlur = 0;
  }

  // Subtle curved AMOLED glass reflection
  const glass = ctx.createLinearGradient(-r * 0.7, -r * 0.85, r * 0.5, r * 0.4);
  glass.addColorStop(0, "rgba(255, 255, 255, 0.22)");
  glass.addColorStop(0.35, "rgba(255, 255, 255, 0.04)");
  glass.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function initShellStudio() {
  const canvas = document.getElementById("shell-3d-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const state = {
    mode: "pokeball",
    color: "white",
    pet: "pudding",
    yaw: -0.32, // radians
    pitch: 0.16,
    targetYaw: -0.32,
    targetPitch: 0.16,
    dragging: false,
    lastX: 0,
    lastY: 0,
    autoIdleTime: 0,
  };

  const modeButtons = document.querySelectorAll("[data-shell-mode]");
  const colorButtons = document.querySelectorAll("[data-shell-color]");
  const petButtons = document.querySelectorAll("[data-shell-pet]");
  const resetBtn = document.getElementById("shell-reset-view");
  const specLabel = document.getElementById("shell-live-spec");

  const SHELL_FILES = {
    pokeball: {
      label: "精靈球桌面殼",
      desc: "把電路板與電池先裝進萬用卡座，再放進後殼並扣上前框旋轉鎖定。",
    },
    desktop: {
      label: "通用桌座（3 件 STL · 最大 68×40×26 mm）",
      desc: "極簡百搭、無任何葉子裝飾的通用圓屏前框＋透氣後蓋＋穩固雙腳桌面立架，平板點一下即可直接下載單件 STL。",
      readme: "./shells/desktop_README.txt",
      parts: [
        { name: "前框", file: "desktop_bezel.stl", size: "66×66×10.5 mm", primary: true },
        { name: "透氣後蓋", file: "desktop_rear_cap.stl", size: "66×66×10 mm" },
        { name: "桌面立架", file: "desktop_stand.stl", size: "68×40×26 mm" },
      ],
    },
    bag: {
      label: "通用掛件（2 件 STL · 最大 66×81.5×9.5 mm）",
      desc: "極簡圓潤、無任何葉子裝飾的通用前框＋頂部鑰匙圈掛環背蓋，掛書包或鑰匙串都剛剛好。",
      readme: "./shells/bag_README.txt",
      parts: [
        { name: "前框", file: "bag_bezel.stl", size: "66×66×10.5 mm", primary: true },
        { name: "掛環後蓋", file: "bag_rear_loop.stl", size: "66×81.5×9.5 mm" },
      ],
    },
    "cat-ear": {
      label: "貓耳桌面座（3 件 STL · 最大 72×44×28 mm）",
      desc: "可愛立體貓耳前框＋透氣後蓋＋雙爪桌面立架（中間留有 USB-C 充電線開口）。",
      readme: "./shells/cat_ear_README.txt",
      parts: [
        { name: "貓耳前框", file: "cat_ear_bezel.stl", size: "66×74×10.5 mm", primary: true },
        { name: "透氣後蓋", file: "cat_ear_rear_cap.stl", size: "66×66×10 mm" },
        { name: "雙爪立架", file: "cat_ear_cradle_base.stl", size: "72×44×28 mm" },
      ],
    },
    "bear-wrist": {
      label: "熊耳手腕套（2 件 STL · 最大 84×67×9.5 mm）",
      desc: "加厚圓潤熊耳防摔前框＋左右 20 mm 錶帶孔背蓋，可穿過彈力錶帶當手環或掛書包。",
      readme: "./shells/bear_wrist_README.txt",
      parts: [
        { name: "熊耳前框", file: "bear_wrist_bumper.stl", size: "68×72×12 mm", primary: true },
        { name: "錶帶孔背蓋", file: "bear_wrist_strap_back.stl", size: "84×67×9.5 mm" },
      ],
    },
    "flower-clip": {
      label: "小花掛鉤殼（2 件 STL · 最大 85×85×10.5 mm）",
      desc: "8 瓣波浪小花造型前框＋頂部強化鑰匙圈掛環背蓋，推薦奶油黃花瓣搭配海灣藍主機畫面！",
      readme: "./shells/flower_clip_README.txt",
      parts: [
        { name: "小花前框", file: "flower_clip_bezel.stl", size: "85×85×10.5 mm", primary: true },
        { name: "掛環後蓋", file: "flower_clip_rear_loop.stl", size: "67×83.5×9.5 mm" },
      ],
    },
  };

  function updateSpecText() {
    const info = SHELL_FILES[state.mode] || SHELL_FILES.pokeball;
    if (specLabel) specLabel.textContent = info.label;
  }

  function syncPressed(buttons, attr, activeValue) {
    buttons.forEach(btn => {
      const isMatch = btn.dataset[attr] === activeValue;
      btn.setAttribute("aria-pressed", String(isMatch));
    });
  }

  modeButtons.forEach(btn => {
    btn.addEventListener("click", () => {
      state.mode = btn.dataset.shellMode;
      syncPressed(modeButtons, "shellMode", state.mode);
      updateSpecText();
    });
  });

  colorButtons.forEach(btn => {
    btn.addEventListener("click", () => {
      state.color = btn.dataset.shellColor;
      syncPressed(colorButtons, "shellColor", state.color);
      updateSpecText();
    });
  });

  petButtons.forEach(btn => {
    btn.addEventListener("click", () => {
      state.pet = btn.dataset.shellPet;
      syncPressed(petButtons, "shellPet", state.pet);
      updateSpecText();
    });
  });

  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      state.targetYaw = -0.32;
      state.targetPitch = 0.16;
    });
  }

  // Pointer drag-to-rotate
  canvas.addEventListener("pointerdown", e => {
    state.dragging = true;
    state.lastX = e.clientX;
    state.lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener("pointermove", e => {
    if (!state.dragging) return;
    const dx = e.clientX - state.lastX;
    const dy = e.clientY - state.lastY;
    state.lastX = e.clientX;
    state.lastY = e.clientY;
    state.targetYaw = clamp(state.targetYaw + dx * 0.0085, -0.92, 0.92);
    state.targetPitch = clamp(state.targetPitch + dy * 0.0075, -0.58, 0.58);
  });

  function stopDrag(e) {
    if (!state.dragging) return;
    state.dragging = false;
    try { canvas.releasePointerCapture(e.pointerId); } catch {}
  }
  canvas.addEventListener("pointerup", stopDrag);
  canvas.addEventListener("pointercancel", stopDrag);

  function render(nowMs) {
    const t = nowMs * 0.001;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(260, Math.round(rect.width));
    const cssH = Math.max(260, Math.round(rect.height));

    if (canvas.width !== cssW * dpr || canvas.height !== cssH * dpr) {
      canvas.width = cssW * dpr;
      canvas.height = cssH * dpr;
    }

    // Smooth inertia
    state.yaw += (state.targetYaw - state.yaw) * 0.12;
    state.pitch += (state.targetPitch - state.pitch) * 0.12;

    const palette = SHELL_COLORS[state.color] || SHELL_COLORS.white;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, cssW, cssH);

    // Recessed deep-bay ocean studio spotlight backdrop (#053357 → #0A4A7A)
    const bgGrad = ctx.createRadialGradient(cssW * 0.5, cssH * 0.24, 18, cssW * 0.5, cssH * 0.54, cssW * 0.78);
    bgGrad.addColorStop(0, "rgba(10, 74, 122, 0.92)");
    bgGrad.addColorStop(0.52, "rgba(5, 51, 87, 0.88)");
    bgGrad.addColorStop(1, "rgba(3, 30, 54, 0.96)");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, cssW, cssH);

    // Subtle bay-blue & butter-cream top rim glow
    const rimGrad = ctx.createRadialGradient(cssW * 0.5, 0, 8, cssW * 0.5, cssH * 0.16, cssW * 0.62);
    rimGrad.addColorStop(0, "rgba(0, 146, 221, 0.34)");
    rimGrad.addColorStop(0.55, "rgba(255, 252, 185, 0.08)");
    rimGrad.addColorStop(1, "rgba(0, 146, 221, 0)");
    ctx.fillStyle = rimGrad;
    ctx.fillRect(0, 0, cssW, cssH);

    // Subtle 120x120mm build plate grid hint at bottom
    const cx = cssW * 0.5;
    const cy = cssH * (state.mode === "desktop" ? 0.46 : 0.52);
    const radius = Math.min(cssW, cssH) * 0.305;
    const floatY = Math.sin(t * 1.8) * 3.5;

    const cosY = Math.cos(state.yaw);
    const sinY = Math.sin(state.yaw);
    const cosP = Math.cos(state.pitch);
    const sinP = Math.sin(state.pitch);

    // Contact shadow on ocean studio floor
    ctx.save();
    const shadowY = state.mode === "desktop" ? cy + radius * 1.24 : cy + radius * 1.18;
    const shadowGrad = ctx.createRadialGradient(cx + sinY * 14, shadowY, 8, cx + sinY * 14, shadowY, radius * 1.15);
    shadowGrad.addColorStop(0, "rgba(2, 19, 36, 0.72)");
    shadowGrad.addColorStop(0.6, "rgba(2, 19, 36, 0.28)");
    shadowGrad.addColorStop(1, "rgba(2, 19, 36, 0)");
    ctx.fillStyle = shadowGrad;
    ctx.beginPath();
    ctx.ellipse(cx + sinY * 14, shadowY, radius * 1.08, radius * 0.25, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Helper: draw an oriented 3D disc at local z offset
    const depthScale = radius * 0.44;
    function discCenter(zNorm) {
      return {
        x: cx - sinY * zNorm * depthScale,
        y: cy + floatY + sinP * zNorm * depthScale,
      };
    }

    // 1. Desktop / Cat-Ear / Pokeball Pedestal Stand (behind/below shell)
    if (state.mode === "desktop" || state.mode === "cat-ear" || state.mode === "pokeball") {
      ctx.save();
      const basePos = discCenter(-0.28);
      const standY = basePos.y + radius * 1.04;
      const standW = radius * 1.12;
      const standH = radius * 0.32;

      // Pedestal neck
      ctx.fillStyle = palette.standDark;
      ctx.beginPath();
      ctx.roundRect(basePos.x - radius * 0.26, basePos.y + radius * 0.58, radius * 0.52, radius * 0.48, 10);
      ctx.fill();

      // Pedestal base disc (3D extruded)
      for (let i = 7; i >= 0; i--) {
        const yOff = i * 1.8;
        ctx.fillStyle = i === 0 ? palette.light : i < 3 ? palette.base : palette.dark;
        ctx.beginPath();
        ctx.ellipse(basePos.x, standY + yOff, standW * (0.86 + 0.14 * cosY), standH * (0.75 + 0.25 * Math.abs(sinP)), 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = palette.rim;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(basePos.x, standY, standW * (0.86 + 0.14 * cosY), standH * (0.75 + 0.25 * Math.abs(sinP)), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 2. Bag Charm / Flower-Clip Integrated Top Loop + Carabiner Ring
    if (state.mode === "bag" || state.mode === "flower-clip") {
      ctx.save();
      const topPos = discCenter(-0.18);
      const loopX = topPos.x;
      const loopY = topPos.y - radius * 1.04;
      const loopRx = radius * 0.28 * (0.65 + 0.35 * cosY);
      const loopRy = radius * 0.24;

      // Metal carabiner ring above the loop
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(loopX, loopY - radius * 0.24, radius * 0.16, radius * 0.22, sinY * 0.3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(loopX - 1, loopY - radius * 0.25, radius * 0.15, radius * 0.21, sinY * 0.3, Math.PI * 0.9, Math.PI * 1.8);
      ctx.stroke();

      // 3D printed 8mm thick charm ear
      for (let i = 5; i >= 0; i--) {
        const shiftX = -sinY * i * 1.6;
        const shiftY = sinP * i * 1.2;
        ctx.strokeStyle = i === 0 ? palette.light : i < 3 ? palette.base : palette.dark;
        ctx.lineWidth = radius * 0.16;
        ctx.beginPath();
        ctx.ellipse(loopX + shiftX, loopY + shiftY, loopRx, loopRy, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 2b. Bear Wrist Strap Lugs (left & right 20mm strap mounts)
    if (state.mode === "bear-wrist") {
      ctx.save();
      const lugCenter = discCenter(-0.12);
      const scaleX = Math.max(0.35, cosY);
      const lugW = radius * 0.28 * scaleX;
      const lugH = radius * 0.56;
      ctx.fillStyle = palette.dark;
      ctx.beginPath();
      ctx.roundRect(lugCenter.x - radius * 1.12 * scaleX - lugW * 0.2, lugCenter.y - lugH / 2, lugW, lugH, 8);
      ctx.roundRect(lugCenter.x + radius * 1.12 * scaleX - lugW * 0.8, lugCenter.y - lugH / 2, lugW, lugH, 8);
      ctx.fill();
      ctx.restore();
    }

    // 2c. Cute Sculpted Ears / Flower Petals behind front bezel
    if (state.mode === "cat-ear") {
      ctx.save();
      const earPos = discCenter(0.18);
      const sx = Math.max(0.35, cosY);
      const sy = Math.max(0.45, cosP);
      for (const side of [-1, 1]) {
        ctx.fillStyle = palette.base;
        ctx.beginPath();
        ctx.moveTo(earPos.x + side * radius * 0.3 * sx, earPos.y - radius * 0.8 * sy);
        ctx.lineTo(earPos.x + side * radius * 0.72 * sx, earPos.y - radius * 1.32 * sy);
        ctx.lineTo(earPos.x + side * radius * 0.88 * sx, earPos.y - radius * 0.45 * sy);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = palette.rim;
        ctx.beginPath();
        ctx.moveTo(earPos.x + side * radius * 0.44 * sx, earPos.y - radius * 0.84 * sy);
        ctx.lineTo(earPos.x + side * radius * 0.68 * sx, earPos.y - radius * 1.14 * sy);
        ctx.lineTo(earPos.x + side * radius * 0.78 * sx, earPos.y - radius * 0.62 * sy);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    } else if (state.mode === "bear-wrist") {
      ctx.save();
      const earPos = discCenter(0.18);
      const sx = Math.max(0.35, cosY);
      const sy = Math.max(0.45, cosP);
      for (const side of [-1, 1]) {
        ctx.fillStyle = palette.base;
        ctx.beginPath();
        ctx.ellipse(earPos.x + side * radius * 0.72 * sx, earPos.y - radius * 0.82 * sy, radius * 0.32 * sx, radius * 0.32 * sy, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = palette.light;
        ctx.beginPath();
        ctx.ellipse(earPos.x + side * radius * 0.72 * sx, earPos.y - radius * 0.82 * sy, radius * 0.16 * sx, radius * 0.16 * sy, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (state.mode === "flower-clip") {
      ctx.save();
      const flPos = discCenter(0.2);
      const sx = Math.max(0.35, cosY);
      const sy = Math.max(0.45, cosP);
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4;
        const px = flPos.x + Math.cos(ang) * radius * 0.94 * sx;
        const py = flPos.y + Math.sin(ang) * radius * 0.94 * sy;
        ctx.fillStyle = i % 2 === 0 ? palette.light : palette.base;
        ctx.beginPath();
        ctx.ellipse(px, py, radius * 0.32 * sx, radius * 0.32 * sy, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    const layers = 18;
    const scaleX = Math.max(0.35, cosY);
    const scaleY = Math.max(0.45, cosP);

    for (let i = layers; i >= 0; i--) {
      const frac = i / layers; // 1 = back, 0 = front
      const zNorm = 0.5 - frac; // +0.5 front to -0.5 back
      const pos = discCenter(zNorm);
      // Slight rounded chamfer at back & front edges
      const chamfer = frac > 0.85 ? 1 - (frac - 0.85) * 0.45 : frac < 0.1 ? 1 - (0.1 - frac) * 0.2 : 1;
      const rx = radius * chamfer * scaleX;
      const ry = radius * chamfer * scaleY;

      const grad = ctx.createLinearGradient(
        pos.x - rx,
        pos.y - ry,
        pos.x + rx,
        pos.y + ry
      );
      if (i === 0) {
        grad.addColorStop(0, palette.light);
        grad.addColorStop(0.55, palette.base);
        grad.addColorStop(1, palette.mid);
      } else {
        grad.addColorStop(0, palette.base);
        grad.addColorStop(0.6, palette.mid);
        grad.addColorStop(1, palette.dark);
      }

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(pos.x, pos.y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Side USB-C cutout hint when rotated
    if (Math.abs(state.yaw) > 0.25) {
      const sideSign = state.yaw > 0 ? -1 : 1;
      const sidePos = discCenter(-0.08);
      ctx.save();
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.ellipse(
        sidePos.x + sideSign * radius * scaleX * 0.94,
        sidePos.y + radius * 0.08,
        radius * 0.06,
        radius * 0.14,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.restore();
    }

    // 5. Front Faceplate Accent Ring
    const frontPos = discCenter(0.5);
    ctx.save();
    ctx.translate(frontPos.x, frontPos.y);
    ctx.scale(scaleX, scaleY);

    if (state.mode === "pokeball") {
      // Iconic matte black outer frame ring
      ctx.fillStyle = "#111827";
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.99, 0, Math.PI * 2);
      ctx.fill();

      // Red upper inlay arc
      const redG = ctx.createLinearGradient(-radius, -radius, radius, 0);
      redG.addColorStop(0, "#ef4444");
      redG.addColorStop(0.55, "#dc2626");
      redG.addColorStop(1, "#991b1b");
      ctx.fillStyle = redG;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.94, Math.PI + 0.08, Math.PI * 2 - 0.08);
      ctx.arc(0, 0, radius * 0.72, Math.PI * 2 - 0.08, Math.PI + 0.08, true);
      ctx.closePath();
      ctx.fill();

      // White lower inlay arc
      const whiteG = ctx.createLinearGradient(-radius, 0, radius, radius);
      whiteG.addColorStop(0, "#ffffff");
      whiteG.addColorStop(0.65, "#f1f5f9");
      whiteG.addColorStop(1, "#cbd5e1");
      ctx.fillStyle = whiteG;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.94, 0.08, Math.PI - 0.08);
      ctx.arc(0, 0, radius * 0.72, Math.PI - 0.08, 0.08, true);
      ctx.closePath();
      ctx.fill();

      // Center divider ring & cute bottom Pokeball button
      ctx.fillStyle = "#111827";
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#111827";
      ctx.beginPath();
      ctx.arc(0, radius * 0.83, radius * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#f8fafc";
      ctx.beginPath();
      ctx.arc(0, radius * 0.83, radius * 0.095, 0, Math.PI * 2);
      ctx.fill();

      // Live animated round pet screen inside Pokeball!
      drawPetScreen(ctx, radius * 0.64, state.pet, t);
    } else {
      // Outer specular highlight ring
      ctx.strokeStyle = palette.rim;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.96, 0, Math.PI * 2);
      ctx.stroke();

      // Inner recessed decorative bezel
      const bezelGrad = ctx.createLinearGradient(-radius, -radius, radius, radius);
      bezelGrad.addColorStop(0, palette.dark);
      bezelGrad.addColorStop(1, palette.light);
      ctx.fillStyle = bezelGrad;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.84, 0, Math.PI * 2);
      ctx.fill();

      // True-black OLED screen housing rim
      ctx.fillStyle = "#070910";
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.78, 0, Math.PI * 2);
      ctx.fill();

      // Live animated round pet screen!
      drawPetScreen(ctx, radius * 0.74, state.pet, t);

      // Subtle safety-key indicator dot at top-left bezel
      ctx.fillStyle = palette.accent;
      ctx.beginPath();
      ctx.arc(-radius * 0.65, -radius * 0.65, radius * 0.055, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    ctx.restore();

    requestAnimationFrame(render);
  }

  updateSpecText();
  requestAnimationFrame(render);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initShellStudio);
} else {
  initShellStudio();
}
