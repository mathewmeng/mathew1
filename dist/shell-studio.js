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
  "capybara-zen": { label: "卡皮巴拉" },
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

  if (petId === "capybara-zen") {
    // Cute, warm, sweet-smiling Capybara full-bleed face!
    const bg = ctx.createRadialGradient(0, -r * 0.2, r * 0.1, 0, 0, r * 1.05);
    bg.addColorStop(0, "#f5cc96"); bg.addColorStop(0.65, "#e3aa6e"); bg.addColorStop(1, "#c8894c");
    ctx.fillStyle = bg; ctx.fillRect(-r, -r, r * 2, r * 2);

    // Soft warm milk-cocoa snout oval
    const sn = ctx.createRadialGradient(0, r * 0.26, r * 0.08, 0, r * 0.36, r * 0.46);
    sn.addColorStop(0, "#ba855c"); sn.addColorStop(1, "#94623e");
    ctx.fillStyle = sn;
    ctx.beginPath(); ctx.ellipse(0, r * 0.34 + bob * 0.4, r * 0.44, r * 0.34, 0, 0, Math.PI * 2); ctx.fill();

    // Sweet rosy peach cheeks
    ctx.fillStyle = "rgba(255, 134, 132, 0.52)";
    ctx.beginPath(); ctx.ellipse(-r * 0.56, r * 0.24 + bob * 0.4, r * 0.19, r * 0.12, 0, 0, Math.PI * 2);
    ctx.ellipse(r * 0.56, r * 0.24 + bob * 0.4, r * 0.19, r * 0.12, 0, 0, Math.PI * 2); ctx.fill();

    // Signature cute chill capybara eyes: level flat upper eyelid line (NOT slanted grumpy!)
    ctx.fillStyle = "#2b160c";
    for (const sx of [-1, 1]) {
      const ex = sx * r * 0.36, ey = -r * 0.06 + bob * 0.4;
      if (isBlinking) {
        ctx.strokeStyle = "#2b160c"; ctx.lineWidth = r * 0.055; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(ex - r * 0.13, ey); ctx.lineTo(ex + r * 0.13, ey); ctx.stroke();
      } else {
        ctx.beginPath(); ctx.ellipse(ex, ey + r * 0.025, r * 0.1, r * 0.08, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.beginPath(); ctx.arc(ex - r * 0.03, ey + r * 0.025, r * 0.026, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#e3aa6e";
        ctx.fillRect(ex - r * 0.14, ey - r * 0.09, r * 0.28, r * 0.09);
        ctx.strokeStyle = "#2b160c"; ctx.lineWidth = r * 0.05; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(ex - r * 0.14, ey); ctx.lineTo(ex + r * 0.14, ey); ctx.stroke();
        ctx.fillStyle = "#2b160c";
      }
    }

    // Cute button nose + soft smiling 'w' mouth
    ctx.fillStyle = "#2b160c";
    ctx.beginPath(); ctx.ellipse(0, r * 0.18 + bob * 0.4, r * 0.095, r * 0.06, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#2b160c"; ctx.lineWidth = r * 0.042; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, r * 0.24 + bob * 0.4); ctx.lineTo(0, r * 0.33 + bob * 0.4);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(-r * 0.075, r * 0.34 + bob * 0.4, r * 0.075, 0.15, Math.PI - 0.15); ctx.stroke();
    ctx.beginPath(); ctx.arc(r * 0.075, r * 0.34 + bob * 0.4, r * 0.075, 0.15, Math.PI - 0.15); ctx.stroke();
  } else if (petId === "matcha-bunny") {
    const bg = ctx.createRadialGradient(0, -r * 0.2, r * 0.1, 0, 0, r);
    bg.addColorStop(0, "#effce0"); bg.addColorStop(0.6, "#c5e89e"); bg.addColorStop(1, "#85ba62");
    ctx.fillStyle = bg; ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.fillStyle = "#f8fdf2"; ctx.beginPath(); ctx.ellipse(0, r * 0.56, r * 0.96, r * 0.56, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,146,168,0.55)";
    ctx.beginPath(); ctx.ellipse(-r * 0.54, r * 0.16 + bob, r * 0.18, r * 0.11, 0, 0, Math.PI * 2);
    ctx.ellipse(r * 0.54, r * 0.16 + bob, r * 0.18, r * 0.11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#261a11";
    for (const sx of [-1, 1]) { ctx.save(); ctx.translate(sx * r * 0.34, -r * 0.06 + bob); ctx.scale(1, eyeScaleY); ctx.beginPath(); ctx.ellipse(0, 0, r * 0.13, r * 0.15, 0, 0, Math.PI * 2); ctx.fill(); if (!isBlinking) { ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(-r * 0.04, -r * 0.05, r * 0.05, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "#261a11"; } ctx.restore(); }
    ctx.fillStyle = "#ff9bb5"; ctx.beginPath(); ctx.ellipse(0, r * 0.14 + bob, r * 0.07, r * 0.045, 0, 0, Math.PI * 2); ctx.fill();
  } else if (petId === "peach-bear") {
    const bg = ctx.createRadialGradient(0, -r * 0.2, r * 0.1, 0, 0, r);
    bg.addColorStop(0, "#ffe8cf"); bg.addColorStop(0.6, "#ffc292"); bg.addColorStop(1, "#e68e55");
    ctx.fillStyle = bg; ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.fillStyle = "#fff8ee"; ctx.beginPath(); ctx.ellipse(0, r * 0.36, r * 0.62, r * 0.44, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#2b1610";
    for (const sx of [-1, 1]) { ctx.save(); ctx.translate(sx * r * 0.34, -r * 0.08 + bob); ctx.scale(1, eyeScaleY); ctx.beginPath(); ctx.arc(0, 0, r * 0.13, 0, Math.PI * 2); ctx.fill(); if (!isBlinking) { ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(-r * 0.04, -r * 0.05, r * 0.045, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "#2b1610"; } ctx.restore(); }
    ctx.fillStyle = "#3a1f14"; ctx.beginPath(); ctx.ellipse(0, r * 0.18 + bob, r * 0.11, r * 0.07, 0, 0, Math.PI * 2); ctx.fill();
  } else if (petId === "salt-whale") {
    const bg = ctx.createRadialGradient(0, -r * 0.2, r * 0.1, 0, 0, r);
    bg.addColorStop(0, "#d6f2ff"); bg.addColorStop(0.6, "#83cef9"); bg.addColorStop(1, "#3b9de0");
    ctx.fillStyle = bg; ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.fillStyle = "#eef9ff"; ctx.beginPath(); ctx.ellipse(0, r * 0.66, r * 0.98, r * 0.52, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#0f2342";
    for (const sx of [-1, 1]) { ctx.save(); ctx.translate(sx * r * 0.38, -r * 0.04 + bob); ctx.scale(1, eyeScaleY); ctx.beginPath(); ctx.arc(0, 0, r * 0.12, 0, Math.PI * 2); ctx.fill(); if (!isBlinking) { ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(-r * 0.035, -r * 0.045, r * 0.045, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "#0f2342"; } ctx.restore(); }
    ctx.strokeStyle = "#0f2342"; ctx.lineWidth = r * 0.045; ctx.lineCap = "round"; ctx.beginPath(); ctx.arc(0, r * 0.1 + bob, r * 0.18, 0.2, Math.PI - 0.2); ctx.stroke();
  } else if (petId === "boba-penguin") {
    const bg = ctx.createRadialGradient(0, -r * 0.2, r * 0.1, 0, 0, r);
    bg.addColorStop(0, "#e3c099"); bg.addColorStop(0.6, "#c19263"); bg.addColorStop(1, "#8f6138");
    ctx.fillStyle = bg; ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.fillStyle = "#fff6e5"; ctx.beginPath(); ctx.arc(-r * 0.32, r * 0.06, r * 0.58, 0, Math.PI * 2); ctx.arc(r * 0.32, r * 0.06, r * 0.58, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#2b180c";
    for (const sx of [-1, 1]) { ctx.save(); ctx.translate(sx * r * 0.34, -r * 0.06 + bob); ctx.scale(1, eyeScaleY); ctx.beginPath(); ctx.arc(0, 0, r * 0.13, 0, Math.PI * 2); ctx.fill(); if (!isBlinking) { ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(-r * 0.04, -r * 0.05, r * 0.045, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "#2b180c"; } ctx.restore(); }
    ctx.fillStyle = "#f59e0b"; ctx.beginPath(); ctx.ellipse(0, r * 0.16 + bob, r * 0.19, r * 0.1, 0, 0, Math.PI * 2); ctx.fill();
  } else if (petId === "aurora-fox") {
    const bg = ctx.createRadialGradient(0, -r * 0.2, r * 0.1, 0, 0, r);
    bg.addColorStop(0, "#e5dbff"); bg.addColorStop(0.55, "#b49cfc"); bg.addColorStop(1, "#7c5ee0");
    ctx.fillStyle = bg; ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.fillStyle = "#f7f3ff"; ctx.beginPath(); ctx.arc(-r * 0.48, r * 0.38, r * 0.62, 0, Math.PI * 2); ctx.arc(r * 0.48, r * 0.38, r * 0.62, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#221242";
    for (const sx of [-1, 1]) { ctx.save(); ctx.translate(sx * r * 0.34, -r * 0.06 + bob); ctx.scale(1, eyeScaleY); ctx.beginPath(); ctx.ellipse(0, 0, r * 0.13, r * 0.15, 0, 0, Math.PI * 2); ctx.fill(); if (!isBlinking) { ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(-r * 0.04, -r * 0.05, r * 0.05, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "#221242"; } ctx.restore(); }
    ctx.fillStyle = "#221242"; ctx.beginPath(); ctx.moveTo(-r * 0.08, r * 0.12 + bob); ctx.lineTo(r * 0.08, r * 0.12 + bob); ctx.lineTo(0, r * 0.23 + bob); ctx.closePath(); ctx.fill();
  } else if (petId === "pudding") {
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
    // Full-bleed warm velvety capybara face filling the entire circle!
    const furG = ctx.createRadialGradient(-r * 0.15, -r * 0.35, r * 0.12, 0, r * 0.1, r * 1.1);
    furG.addColorStop(0, "#eac69c");
    furG.addColorStop(0.55, "#c79767");
    furG.addColorStop(1, "#8c5f36");
    ctx.fillStyle = furG;
    ctx.fillRect(-r, -r, r * 2, r * 2);

    // Wide edge-to-edge cream-tan lower snout
    const snoutG = ctx.createRadialGradient(0, r * 0.25, r * 0.1, 0, r * 0.45, r * 0.85);
    snoutG.addColorStop(0, "#f7e2c6");
    snoutG.addColorStop(1, "#d5ab7c");
    ctx.fillStyle = snoutG;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.5, r * 0.82, r * 0.54, 0, 0, Math.PI * 2);
    ctx.fill();

    // Chill half-lidded espresso eyes
    ctx.strokeStyle = "#3b2314";
    ctx.lineWidth = r * 0.065;
    ctx.lineCap = "round";
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(sx * r * 0.4 - r * 0.14, r * 0.0 + bob * 0.5);
      ctx.lineTo(sx * r * 0.4 + r * 0.14, r * 0.0 + bob * 0.5);
      ctx.stroke();
    }

    // Wide capybara nostrils & serene mouth
    ctx.fillStyle = "#3b2314";
    ctx.beginPath();
    ctx.ellipse(-r * 0.14, r * 0.24 + bob * 0.5, r * 0.055, r * 0.032, -0.2, 0, Math.PI * 2);
    ctx.ellipse(r * 0.14, r * 0.24 + bob * 0.5, r * 0.055, r * 0.032, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = r * 0.04;
    ctx.beginPath();
    ctx.moveTo(0, r * 0.3 + bob * 0.5);
    ctx.lineTo(0, r * 0.42 + bob * 0.5);
    ctx.moveTo(-r * 0.12, r * 0.48 + bob * 0.5);
    ctx.quadraticCurveTo(0, r * 0.42 + bob * 0.5, r * 0.12, r * 0.48 + bob * 0.5);
    ctx.stroke();

    // Signature glossy tangerine resting gently on forehead!
    const orangeBob = Math.sin(t * 3.2) * (r * 0.03);
    const og = ctx.createRadialGradient(-r * 0.06, -r * 0.62 + orangeBob, r * 0.02, 0, -r * 0.56 + orangeBob, r * 0.22);
    og.addColorStop(0, "#ffe066");
    og.addColorStop(0.55, "#ff931e");
    og.addColorStop(1, "#cc5200");
    ctx.fillStyle = og;
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.56 + orangeBob, r * 0.22, r * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#22c55e";
    ctx.beginPath();
    ctx.ellipse(r * 0.09, -r * 0.74 + orangeBob, r * 0.1, r * 0.05, -0.35, 0, Math.PI * 2);
    ctx.fill();
  } else if (petId === "shiba-astro") {
    // Full-bleed golden Shiba face filling the entire circle (NO space helmet!)
    const furG = ctx.createRadialGradient(-r * 0.15, -r * 0.35, r * 0.12, 0, r * 0.1, r * 1.1);
    furG.addColorStop(0, "#ffe494");
    furG.addColorStop(0.5, "#f5ae3d");
    furG.addColorStop(1, "#c46d14");
    ctx.fillStyle = furG;
    ctx.fillRect(-r, -r, r * 2, r * 2);

    // Subtle ear pink warmth peeking at upper corners
    for (const sx of [-1, 1]) {
      const eg = ctx.createRadialGradient(sx * r * 0.62, -r * 0.72, r * 0.04, sx * r * 0.62, -r * 0.72, r * 0.28);
      eg.addColorStop(0, "rgba(247, 168, 138, 0.78)");
      eg.addColorStop(1, "rgba(247, 168, 138, 0)");
      ctx.fillStyle = eg;
      ctx.beginPath();
      ctx.ellipse(sx * r * 0.62, -r * 0.72, r * 0.28, r * 0.22, sx * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }

    // Edge-to-edge cream heart-shaped Shiba muzzle & cheek fur
    const creamG = ctx.createRadialGradient(0, r * 0.2, r * 0.1, 0, r * 0.45, r * 1.05);
    creamG.addColorStop(0, "#fffef8");
    creamG.addColorStop(0.7, "#fdf1da");
    creamG.addColorStop(1, "#ebd0a6");
    ctx.fillStyle = creamG;
    ctx.beginPath();
    ctx.moveTo(0, r * 0.02);
    ctx.bezierCurveTo(r * 0.3, -r * 0.08, r * 0.68, -r * 0.02, r * 1.05, r * 0.2);
    ctx.lineTo(r * 1.05, r * 1.05);
    ctx.lineTo(-r * 1.05, r * 1.05);
    ctx.lineTo(-r * 1.05, r * 0.2);
    ctx.bezierCurveTo(-r * 0.68, -r * 0.02, -r * 0.3, -r * 0.08, 0, r * 0.02);
    ctx.closePath();
    ctx.fill();

    // Fluffy cream Shiba eyebrows
    ctx.fillStyle = "#fffef6";
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(sx * r * 0.34, -r * 0.34 + bob * 0.5, r * 0.12, r * 0.075, sx * 0.22, 0, Math.PI * 2);
      ctx.fill();
    }

    // Rosy blush
    ctx.fillStyle = "rgba(255, 122, 142, 0.52)";
    ctx.beginPath();
    ctx.ellipse(-r * 0.56, r * 0.24 + bob * 0.5, r * 0.2, r * 0.13, 0, 0, Math.PI * 2);
    ctx.ellipse(r * 0.56, r * 0.24 + bob * 0.5, r * 0.2, r * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();

    // Big glossy eyes
    ctx.fillStyle = "#1c1917";
    for (const sx of [-1, 1]) {
      ctx.save();
      ctx.translate(sx * r * 0.36, -r * 0.08 + bob * 0.5);
      ctx.scale(1, eyeScaleY);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.13, r * 0.15, 0, 0, Math.PI * 2);
      ctx.fill();
      if (!isBlinking) {
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(-r * 0.04, -r * 0.05, r * 0.05, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#1c1917";
      }
      ctx.restore();
    }

    // Nose & 'w' smile
    ctx.fillStyle = "#292524";
    ctx.beginPath();
    ctx.ellipse(0, r * 0.16 + bob * 0.5, r * 0.095, r * 0.062, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#3b1f14";
    ctx.lineWidth = r * 0.04;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(-r * 0.08, r * 0.26 + bob * 0.5, r * 0.08, 0.15, Math.PI - 0.15);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(r * 0.08, r * 0.26 + bob * 0.5, r * 0.08, 0.15, Math.PI - 0.15);
    ctx.stroke();

    // Subtle tiny twinkling stardust freckles
    const alpha = 0.5 + 0.5 * Math.abs(Math.sin(t * 2.5));
    ctx.fillStyle = `rgba(255, 250, 205, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(-r * 0.62, -r * 0.36, r * 0.032, 0, Math.PI * 2);
    ctx.arc(r * 0.64, -r * 0.32, r * 0.036, 0, Math.PI * 2);
    ctx.fill();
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
    mount: "desktop", // "desktop" | "bag"
    style: "pokeball", // "pokeball" | "capsule" | "basic"
    pet: "pudding",
    yaw: -0.34,
    pitch: 0.14,
    targetYaw: -0.34,
    targetPitch: 0.14,
    dragging: false,
    lastX: 0,
    lastY: 0,
  };

  const mountButtons = document.querySelectorAll("[data-shell-mount]");
  const styleButtons = document.querySelectorAll("[data-shell-style]");
  const petButtons = document.querySelectorAll("[data-shell-pet]");
  const resetBtn = document.getElementById("shell-reset-view");
  const specLabel = document.getElementById("shell-live-spec");

  const SHARED_REAR_CORES = {
    desktop: [
      { name: "萬用卡座", file: "萬用卡座.stl", dot: "#e2e8f0", border: "#94a3b8" },
      { name: "桌面後殼", file: "精靈球-後殼.stl", dot: "#ffffff", border: "#94a3b8" },
      { name: "桌面底座", file: "精靈球-底座.stl", dot: "#1e293b", border: "#0f172a" },
    ],
    bag: [
      { name: "萬用卡座", file: "萬用卡座.stl", dot: "#e2e8f0", border: "#94a3b8" },
      { name: "掛飾後殼", file: "背包掛飾-後殼.stl", dot: "#ffffff", border: "#94a3b8" },
    ],
  };

  // Interchangeable front faceplates & accent trims (all fit BOTH shared rear shells!)
  const FRONT_STYLES = {
    pokeball: {
      label: "精靈球",
      order: "組裝順序：<strong>萬用卡座＋共用後蓋</strong> → 扣上 <strong>精靈球-前框</strong> 逆時針轉約 20° → 裝上 <strong>紅／白飾片</strong>。",
      readme: "./shells/精靈球-說明.txt",
      readmeName: "精靈球-說明.txt",
      parts: [
        { name: "精靈球-前框", file: "精靈球-前框.stl", dot: "#1e293b", border: "#0f172a" },
        { name: "精靈球-紅飾片", file: "精靈球-紅飾片.stl", dot: "#ef4444", border: "#b91c1c" },
        { name: "精靈球-白飾片", file: "精靈球-白飾片.stl", dot: "#ffffff", border: "#94a3b8" },
      ],
    },
    capsule: {
      label: "太空艙",
      order: "組裝順序：<strong>萬用卡座＋共用後蓋</strong> → 扣上 <strong>太空艙-前框</strong> 逆時針轉約 20° → 裝上 <strong>裝飾環</strong>。",
      readme: "./shells/太空艙-說明.txt",
      readmeName: "太空艙-說明.txt",
      parts: [
        { name: "太空艙-前框", file: "太空艙-前框.stl", dot: "#0092dd", border: "#0369a1" },
        { name: "太空艙-裝飾環", file: "太空艙-裝飾環.stl", dot: "#fef08a", border: "#ca8a04" },
      ],
    },
    capybara: {
      label: "卡皮巴拉",
      order: "組裝順序：<strong>萬用卡座＋共用後蓋</strong> → 扣上 <strong>卡皮巴拉-前框</strong> 逆時針轉約 20° → 裝上 <strong>小橘子</strong>。",
      readme: "./shells/卡皮巴拉-說明.txt",
      readmeName: "卡皮巴拉-說明.txt",
      parts: [
        { name: "卡皮巴拉-前框", file: "卡皮巴拉-前框.stl", dot: "#c69362", border: "#8d6138" },
        { name: "卡皮巴拉-小橘子", file: "卡皮巴拉-小橘子.stl", dot: "#f97316", border: "#c2410c" },
      ],
    },
    catear: {
      label: "貓耳款",
      order: "組裝順序：<strong>萬用卡座＋共用後蓋</strong> → 扣上 <strong>貓耳-前框</strong> 逆時針轉約 20° → 扣上 <strong>粉飾片</strong> 與 <strong>下飾片</strong>。",
      readme: "./shells/貓耳-說明.txt",
      readmeName: "貓耳-說明.txt",
      parts: [
        { name: "貓耳-前框", file: "貓耳-前框.stl", dot: "#ffffff", border: "#94a3b8" },
        { name: "貓耳-粉飾片", file: "貓耳-粉飾片.stl", dot: "#fb7185", border: "#e11d48" },
        { name: "貓耳-下飾片", file: "貓耳-下飾片.stl", dot: "#fde047", border: "#ca8a04" },
      ],
    },
    basic: {
      label: "基礎款",
      order: "組裝順序：<strong>萬用卡座＋共用後蓋</strong> → 扣上 <strong>基礎款-前框</strong> 逆時針轉約 20° 鎖定即可使用。",
      readme: "./shells/基礎款-說明.txt",
      readmeName: "基礎款-說明.txt",
      parts: [
        { name: "基礎款-前框", file: "基礎款-前框.stl", dot: "#0092dd", border: "#0369a1" },
      ],
    },
  };

  const MOUNT_NAMES = { desktop: "桌面版後蓋", bag: "背包掛件後蓋" };

  function renderPartButtons(container, parts, isShared = false) {
    if (!container) return;
    const badge = isShared
      ? `<span style="margin-left:0.25rem;padding:0.08rem 0.38rem;border-radius:999px;background:#e0f2fe;color:#0369a1;font-size:0.7rem;font-weight:800;">共用</span>`
      : "";
    container.innerHTML = parts.map((part) => (
      `<a class="button secondary" href="./shells/${part.file}" download="${part.file}">` +
      `<span style="width:12px;height:12px;border-radius:50%;background:${part.dot};border:1.5px solid ${part.border};flex-shrink:0;" aria-hidden="true"></span>` +
      `${part.name}${badge}</a>`
    )).join("");
  }

  function updateSpecText() {
    const info = FRONT_STYLES[state.style];
    if (specLabel) specLabel.textContent = info ? `${info.label} · ${MOUNT_NAMES[state.mount]}` : MOUNT_NAMES[state.mount];
    renderPartButtons(document.querySelector("#shell-shared-downloads"), SHARED_REAR_CORES[state.mount] || [], true);
    const orderEl = document.querySelector("#shell-assembly-order");
    const dlList = document.querySelector("#shell-download-list");
    const readmeLink = document.querySelector("#shell-readme-link");
    if (info) {
      if (orderEl) orderEl.innerHTML = info.order;
      if (readmeLink) { readmeLink.href = info.readme; readmeLink.setAttribute("download", info.readmeName); readmeLink.hidden = false; }
      renderPartButtons(dlList, info.parts, false);
    }
  }

  function syncPressed(buttons, attr, activeValue) {
    buttons.forEach(btn => {
      const isMatch = btn.dataset[attr] === activeValue;
      btn.setAttribute("aria-pressed", String(isMatch));
    });
  }

  mountButtons.forEach(btn => {
    btn.addEventListener("click", () => {
      state.mount = btn.dataset.shellMount;
      syncPressed(mountButtons, "shellMount", state.mount);
      updateSpecText();
    });
  });

  styleButtons.forEach(btn => {
    btn.addEventListener("click", () => {
      state.style = btn.dataset.shellStyle;
      syncPressed(styleButtons, "shellStyle", state.style);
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
    const wrap = canvas.parentElement || canvas;
    const cssW = Math.max(260, Math.round(wrap.clientWidth || 520));
    const cssH = Math.max(260, Math.round(wrap.clientHeight || 460));

    const targetW = Math.round(cssW * dpr);
    const targetH = Math.round(cssH * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    // Smooth inertia
    state.yaw += (state.targetYaw - state.yaw) * 0.12;
    state.pitch += (state.targetPitch - state.pitch) * 0.12;

    const palette = SHELL_COLORS.white;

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
    const cy = cssH * (state.mount === "desktop" ? 0.46 : 0.54);
    const radius = Math.min(cssW, cssH) * 0.305;
    const floatY = Math.sin(t * 1.8) * 3.5;

    const cosY = Math.cos(state.yaw);
    const sinY = Math.sin(state.yaw);
    const cosP = Math.cos(state.pitch);
    const sinP = Math.sin(state.pitch);

    // Contact shadow on ocean studio floor
    ctx.save();
    const shadowY = state.mount === "desktop" ? cy + radius * 1.24 : cy + radius * 1.18;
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

    // 1. Realistic Pedestal Stand (Desktop mode)
    if (state.mount === "desktop") {
      ctx.save();
      const basePos = discCenter(-0.26);
      const standY = basePos.y + radius * 1.04;
      const standW = state.style === "capsule" ? radius * 1.24 : radius * 1.12;
      const standH = radius * 0.31;
      const standColTop = state.style === "capybara" ? "#b8bcc2" : (state.style === "capsule" ? "#475569" : "#334155");
      const standColMid = state.style === "capybara" ? "#949aa3" : (state.style === "capsule" ? "#2d3f54" : "#1f2937");
      const standColDark = state.style === "capybara" ? "#646b75" : "#0f172a";

      // Grounded contact shadow beneath stand
      ctx.fillStyle = "rgba(2, 10, 24, 0.55)";
      ctx.beginPath();
      ctx.ellipse(basePos.x, standY + 18, standW * 1.06, standH * 1.1, 0, 0, Math.PI * 2);
      ctx.fill();

      // White/matching mounting foot sitting into the stand socket
      ctx.fillStyle = "#dbe4f0";
      ctx.beginPath();
      ctx.roundRect(basePos.x - radius * 0.42, basePos.y + radius * 0.72, radius * 0.84, radius * 0.36, 6);
      ctx.fill();

      // Beveled extruded elliptical orbit-ring baseplate
      for (let i = 8; i >= 0; i--) {
        const yOff = i * 1.7;
        ctx.fillStyle = i === 0 ? standColTop : i < 4 ? standColMid : standColDark;
        ctx.beginPath();
        ctx.ellipse(basePos.x, standY + yOff, standW * (0.86 + 0.14 * cosY), standH * (0.76 + 0.24 * Math.abs(sinP)), 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Subtle planetary-ring bevel rim line
      ctx.strokeStyle = state.style === "capsule" ? "rgba(148, 197, 255, 0.35)" : "rgba(255,255,255,0.18)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(basePos.x, standY + 1, standW * (0.83 + 0.14 * cosY), standH * (0.72 + 0.22 * Math.abs(sinP)), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 2. Bag Charm Integrated Top Loop + Brushed Metal Carabiner Ring
    if (state.mount === "bag") {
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

    // 2b. Space Capsule sculpted rear shoulder comm-pods (exact 55° & 135° matching real STL!)
    if (state.style === "capsule") {
      ctx.save();
      const podPos = discCenter(-0.18);
      const sx = Math.max(0.35, cosY);
      const sy = Math.max(0.45, cosP);
      for (const deg of [55, 135]) {
        const rad = (-deg * Math.PI) / 180;
        const px = podPos.x + Math.cos(rad) * radius * 0.99 * sx;
        const py = podPos.y + Math.sin(rad) * radius * 0.99 * sy;
        const pg = ctx.createRadialGradient(px - 4, py - 4, 2, px, py, radius * 0.18);
        pg.addColorStop(0, "#ffffff");
        pg.addColorStop(0.65, "#dce4ef");
        pg.addColorStop(1, "#94a3b8");
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.ellipse(px, py, radius * 0.14 * sx, radius * 0.16 * sy, 0, 0, Math.PI * 2);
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
      if (state.style === "capybara") {
        if (i === 0) { grad.addColorStop(0, "#e3bc91"); grad.addColorStop(0.55, "#c69362"); grad.addColorStop(1, "#a77447"); }
        else { grad.addColorStop(0, "#c69362"); grad.addColorStop(0.6, "#a77447"); grad.addColorStop(1, "#7c522d"); }
      } else if (i === 0) {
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

    if (state.style === "pokeball") {
      // Iconic matte black outer frame ring
      ctx.fillStyle = "#111827";
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.99, 0, Math.PI * 2);
      ctx.fill();

      // Red upper inlay arc with molded specular highlight
      const redG = ctx.createLinearGradient(-radius, -radius, radius, 0);
      redG.addColorStop(0, "#f87171");
      redG.addColorStop(0.35, "#dc2626");
      redG.addColorStop(1, "#991b1b");
      ctx.fillStyle = redG;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.93, Math.PI + 0.08, Math.PI * 2 - 0.08);
      ctx.arc(0, 0, radius * 0.68, Math.PI * 2 - 0.08, Math.PI + 0.08, true);
      ctx.closePath();
      ctx.fill();

      // White lower inlay arc with soft matte shading
      const whiteG = ctx.createLinearGradient(-radius, 0, radius, radius);
      whiteG.addColorStop(0, "#ffffff");
      whiteG.addColorStop(0.65, "#e2e8f0");
      whiteG.addColorStop(1, "#cbd5e1");
      ctx.fillStyle = whiteG;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.93, 0.08, Math.PI - 0.08);
      ctx.arc(0, 0, radius * 0.68, Math.PI - 0.08, 0.08, true);
      ctx.closePath();
      ctx.fill();

      // Recessed inner black bezel & lower circular emblem ring
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.69, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#475569";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, radius * 0.81, radius * 0.115, 0, Math.PI * 2);
      ctx.stroke();

      drawPetScreen(ctx, radius * 0.61, state.pet, t);
    } else if (state.style === "capsule") {
      // Exact molded Space Capsule geometry: deep bay-blue tapered front bezel collar
      const blueG = ctx.createLinearGradient(-radius, -radius, radius, radius);
      blueG.addColorStop(0, "#38bdf8");
      blueG.addColorStop(0.42, "#0092dd");
      blueG.addColorStop(1, "#075985");
      ctx.fillStyle = blueG;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.99, 0, Math.PI * 2);
      ctx.fill();

      // Twin flat-top stubby astronaut antennas integrated cleanly on butter-yellow visor rim (±42°)
      for (const side of [-1, 1]) {
        const ang = -Math.PI / 2 + side * (42 * Math.PI / 180);
        const bx = Math.cos(ang) * radius * 0.84;
        const by = Math.sin(ang) * radius * 0.84;
        const tx = Math.cos(ang) * radius * 1.07;
        const ty = Math.sin(ang) * radius * 1.07;
        ctx.strokeStyle = "#ece378";
        ctx.lineWidth = radius * 0.115;
        ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(tx, ty); ctx.stroke();
        ctx.fillStyle = "#f9f19c";
        ctx.beginPath(); ctx.arc(tx, ty, radius * 0.105, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "rgba(180, 140, 20, 0.25)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // Matte butter-yellow flat front visor bezel (r = 0.92..0.60, exact real proportion!)
      const yelG = ctx.createLinearGradient(-radius * 0.8, -radius * 0.8, radius * 0.8, radius * 0.8);
      yelG.addColorStop(0, "#fff9b0");
      yelG.addColorStop(0.55, "#f5eb85");
      yelG.addColorStop(1, "#d9cb5f");
      ctx.fillStyle = yelG;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.91, 0, Math.PI * 2);
      ctx.fill();

      // Clean bottom recessed sensor pill (matches exact real STL!)
      ctx.fillStyle = "#0b5c8a";
      ctx.beginPath();
      ctx.roundRect(-radius * 0.15, radius * 0.72, radius * 0.30, radius * 0.068, 4);
      ctx.fill();

      // Deep inner bay-blue stepped rim framing the OLED screen
      ctx.fillStyle = "#0284c7";
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.62, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#060b16";
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.56, 0, Math.PI * 2);
      ctx.fill();

      drawPetScreen(ctx, radius * 0.54, state.pet, t);
    } else if (state.style === "capybara") {
      // Cute rounded bear-like capybara ears on upper rim (±44°)
      for (const side of [-1, 1]) {
        const ang = -Math.PI / 2 + side * (44 * Math.PI / 180);
        const ex = Math.cos(ang) * radius * 0.96;
        const ey = Math.sin(ang) * radius * 0.96;
        const eg = ctx.createRadialGradient(ex - 4, ey - 4, 2, ex, ey, radius * 0.24);
        eg.addColorStop(0, "#e2ba90"); eg.addColorStop(0.65, "#c69362"); eg.addColorStop(1, "#94653b");
        ctx.fillStyle = eg;
        ctx.beginPath(); ctx.arc(ex, ey, radius * 0.22, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#8c5c35";
        ctx.beginPath(); ctx.arc(ex, ey + 2, radius * 0.11, 0, Math.PI * 2); ctx.fill();
      }
      // Glossy orange tangerine perched right on top center!
      const og = ctx.createRadialGradient(-radius * 0.05, -radius * 1.15, 2, 0, -radius * 1.07, radius * 0.23);
      og.addColorStop(0, "#fde047"); og.addColorStop(0.45, "#f97316"); og.addColorStop(1, "#c2410c");
      ctx.fillStyle = og;
      ctx.beginPath(); ctx.ellipse(0, -radius * 1.08, radius * 0.23, radius * 0.19, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      ctx.beginPath(); ctx.ellipse(-radius * 0.07, -radius * 1.15, radius * 0.06, radius * 0.03, -0.4, 0, Math.PI * 2); ctx.fill();

      // Matte caramel-tan rounded front bezel matching poster
      const cg = ctx.createRadialGradient(-radius * 0.25, -radius * 0.25, radius * 0.1, 0, 0, radius);
      cg.addColorStop(0, "#e5bf96"); cg.addColorStop(0.55, "#c69362"); cg.addColorStop(1, "#9c6d43");
      ctx.fillStyle = cg;
      ctx.beginPath(); ctx.arc(0, 0, radius * 0.99, 0, Math.PI * 2); ctx.fill();

      // Recessed horizontal pill at bottom center
      ctx.fillStyle = "#7a512d";
      ctx.beginPath(); ctx.roundRect(-radius * 0.15, radius * 0.72, radius * 0.30, radius * 0.07, 4); ctx.fill();

      // Crisp inner black ring framing OLED screen
      ctx.fillStyle = "#1a110b";
      ctx.beginPath(); ctx.arc(0, 0, radius * 0.65, 0, Math.PI * 2); ctx.fill();
      drawPetScreen(ctx, radius * 0.60, state.pet, t);
    } else if (state.style === "catear") {
      // Twin cute sculpted rounded cat ears on upper rim (±44°)
      for (const side of [-1, 1]) {
        const ang = -Math.PI / 2 + side * (44 * Math.PI / 180);
        ctx.save();
        ctx.rotate(ang + Math.PI / 2);
        // Cream outer cat ear
        ctx.fillStyle = "#f8fafc";
        ctx.beginPath();
        ctx.moveTo(-radius * 0.24, -radius * 0.80);
        ctx.quadraticCurveTo(0, -radius * 1.24, radius * 0.24, -radius * 0.80);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#cbd5e1";
        ctx.lineWidth = 1.6;
        ctx.stroke();
        // Pastel pink inner ear triangle
        ctx.fillStyle = "#fb7185";
        ctx.beginPath();
        ctx.moveTo(-radius * 0.14, -radius * 0.84);
        ctx.quadraticCurveTo(0, -radius * 1.13, radius * 0.14, -radius * 0.84);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      // Cream-white matte outer bezel ring
      const cwG = ctx.createLinearGradient(-radius, -radius, radius, radius);
      cwG.addColorStop(0, "#ffffff");
      cwG.addColorStop(0.6, "#f1f5f9");
      cwG.addColorStop(1, "#cbd5e1");
      ctx.fillStyle = cwG;
      ctx.beginPath(); ctx.arc(0, 0, radius * 0.99, 0, Math.PI * 2); ctx.fill();

      // Pastel pink upper headband inlay arc
      const pinkG = ctx.createLinearGradient(-radius, -radius, radius, 0);
      pinkG.addColorStop(0, "#fda4af");
      pinkG.addColorStop(0.5, "#fb7185");
      pinkG.addColorStop(1, "#f43f5e");
      ctx.fillStyle = pinkG;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.90, Math.PI + 0.24, Math.PI * 2 - 0.24);
      ctx.arc(0, 0, radius * 0.69, Math.PI * 2 - 0.24, Math.PI + 0.24, true);
      ctx.closePath();
      ctx.fill();

      // Butter yellow lower crescent inlay arc
      const sunG = ctx.createLinearGradient(-radius, 0, radius, radius);
      sunG.addColorStop(0, "#fef08a");
      sunG.addColorStop(0.55, "#fde047");
      sunG.addColorStop(1, "#eab308");
      ctx.fillStyle = sunG;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.90, 0.30, Math.PI - 0.30);
      ctx.arc(0, 0, radius * 0.69, Math.PI - 0.30, 0.30, true);
      ctx.closePath();
      ctx.fill();

      // Inner dark ring framing OLED screen
      ctx.fillStyle = "#111827";
      ctx.beginPath(); ctx.arc(0, 0, radius * 0.65, 0, Math.PI * 2); ctx.fill();
      drawPetScreen(ctx, radius * 0.61, state.pet, t);
    } else {
      // Minimalist basic shell: sleek bay-blue chamfered ring
      const bagG = ctx.createLinearGradient(-radius, -radius, radius, radius);
      bagG.addColorStop(0, "#38bdf8");
      bagG.addColorStop(0.45, "#0092dd");
      bagG.addColorStop(1, "#0369a1");
      ctx.fillStyle = bagG;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.96, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#070910";
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.65, 0, Math.PI * 2);
      ctx.fill();
      drawPetScreen(ctx, radius * 0.61, state.pet, t);
    }

    // Subtle 2.5D curved glass glare across the active screen
    const screenR = state.style === "capsule" ? radius * 0.54 : radius * 0.61;
    const glare = ctx.createLinearGradient(-screenR, -screenR, screenR * 0.4, screenR * 0.3);
    glare.addColorStop(0, "rgba(255,255,255,0.22)");
    glare.addColorStop(0.45, "rgba(255,255,255,0.03)");
    glare.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = glare;
    ctx.beginPath();
    ctx.arc(0, 0, screenR, 0, Math.PI * 2);
    ctx.fill();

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
