"use strict";

const storageKey = "amoled-arcade.sprout-pet.preview.v1";
const stats = [
  { key: "food", name: "飽足", color: "#f3bf79", decay: 16 },
  { key: "joy", name: "心情", color: "#e8a598", decay: 18 },
  { key: "energy", name: "精神", color: "#c7e787", decay: 14 },
];
const care = {
  feed: { delta: { food: 36 }, message: "小苔芽嚼了一顆露珠。" },
  play: { delta: { joy: 36, energy: -10 }, message: "你和小苔芽玩了一輪影子捉迷藏。" },
  rest: { delta: { energy: 36 }, message: "小苔芽在石頭旁打了個盹。" },
};

function newPet() {
  return { day: 1, leaves: 0, food: 72, joy: 68, energy: 74, used: [] };
}

function clamp(value) {
  return Math.max(0, Math.min(100, value));
}

function loadPet() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved && Number.isSafeInteger(saved.day) && saved.day >= 1 &&
        Number.isInteger(saved.leaves) && saved.leaves >= 0 && saved.leaves <= 5 &&
        stats.every(({ key }) => Number.isInteger(saved[key]) && clamp(saved[key]) === saved[key]) &&
        Array.isArray(saved.used) && saved.used.length <= 2 && new Set(saved.used).size === saved.used.length &&
        saved.used.every(action => Object.hasOwn(care, action))) return saved;
  } catch {
    // Storage can be unavailable when the preview is opened from disk.
  }
  return newPet();
}

function applyAction(pet, action) {
  if (action === "next") {
    const earnsLeaf = stats.every(({ key }) => pet[key] >= 50) && pet.leaves < 5;
    const leaves = pet.leaves + Number(earnsLeaf);
    const updated = { ...pet, day: pet.day + 1, leaves, used: [] };
    for (const { key, decay } of stats) updated[key] = clamp(pet[key] - decay);
    if (!earnsLeaf) {
      return [updated, leaves === 5 ? "新的一天開始了，小苔芽仍然開著花。" : "今天先休息，明天再為成長葉努力。"];
    }
    if (leaves === 5) return [updated, "第 5 枚成長葉！小苔芽開花了。"];
    if (leaves === 2) return [updated, "第 2 枚成長葉！小苔芽發芽了。"];
    return [updated, "得到一枚成長葉。"];
  }

  if (!Object.hasOwn(care, action) || pet.used.length >= 2 || pet.used.includes(action)) return [pet, ""];
  const { delta, message } = care[action];
  const updated = { ...pet, used: [...pet.used, action] };
  for (const [key, change] of Object.entries(delta)) updated[key] = clamp(pet[key] + change);
  return [updated, message];
}

const screen = document.querySelector("canvas");
const ctx = screen.getContext("2d");
const buttons = [...document.querySelectorAll("[data-action]")];
const feedback = document.querySelector(".feedback");
const reset = document.querySelector("#reset");
const saveNote = document.querySelector("#save");
let pet = loadPet();
let reaction = "";
let reactionTimer;

function savePet() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(pet));
  } catch {
    saveNote.textContent = "此瀏覽器的儲存空間無法使用，關閉頁面後進度會消失。";
  }
}

function ellipse(x, y, width, height, color, tilt = 0) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, width, height, tilt, 0, Math.PI * 2);
  ctx.fill();
}

function roundRect(x, y, width, height, radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fill();
}

function label(text, x, y, size, color = "#edf3d9", weight = 600, align = "center") {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Microsoft JhengHei", "PingFang TC", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y);
}

function drawPet(stage, low) {
  ellipse(233, 237, 119, 17, "#132c23");
  ellipse(233, 242, 76, 9, "#0a1713");
  ellipse(147, 234, 12, 5, "#2d4934", -.1);
  ellipse(317, 234, 16, 6, "#2d4934", .15);
  ellipse(326, 230, 5, 2, "#78905a");

  const y = reaction === "play" ? 186 : 193;
  if (stage > 0) {
    const top = y - 49;
    roundRect(229, top - 24, 8, 39, 4, "#93c568");
    ellipse(216, top - 11, 20, 9, "#82b76b", .55);
    ellipse(248, top - 19, 21, 9, "#bcdf77", -.51);
    if (stage === 2) {
      for (let i = 0; i < 5; i++) {
        const angle = i * Math.PI * 2 / 5 - Math.PI / 2;
        ellipse(233 + Math.cos(angle) * 12, top - 31 + Math.sin(angle) * 12, 10, 7, "#f3a99a", angle);
      }
      ellipse(233, top - 31, 8, 8, "#ffdb82");
    }
  }

  ellipse(233, y + 5, 60, 45, "#2f5338");
  ellipse(232, y, 57, 43, "#75a95e");
  ellipse(225, y - 8, 49, 35, "#a2ca73", -.11);
  ellipse(204, y - 27, 12, 4, "#c4de93", -.28);
  ellipse(187, y + 16, 5, 3, "#d5ce8a");
  ellipse(269, y + 16, 5, 3, "#d5ce8a");
  for (const x of [214, 247]) {
    if (reaction === "rest") roundRect(x - 6, y + 5, 12, 3, 2, "#213e33");
    else {
      ellipse(x, y + 4, 6, low ? 5 : 9, "#213e33");
      ellipse(x + 1, y + 1, 1.5, 2, "#fbffdc");
    }
  }

  ctx.strokeStyle = "#213e33";
  ctx.lineWidth = 2.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(226, y + 17);
  ctx.quadraticCurveTo(231, y + (low ? 12 : 23), 236, y + 17);
  ctx.stroke();
  if (reaction === "rest") label("z Z", 304, y - 26, 19, "#cfdfaf");
  if (reaction === "feed") ellipse(305, y - 13, 5, 8, "#f3bf79", .28);
  if (reaction === "play") label("✦", 305, y - 21, 22, "#f3d38f");
}

function draw() {
  const stage = pet.leaves >= 5 ? 2 : Number(pet.leaves >= 2);
  const stageName = ["種子", "幼芽", "開花"][stage];
  const low = stats.some(({ key }) => pet[key] < 50);
  const background = ctx.createRadialGradient(234, 181, 9, 234, 219, 243);
  background.addColorStop(0, "#1f3e2e");
  background.addColorStop(.65, "#0e211a");
  background.addColorStop(1, "#070f0e");
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, 466, 466);

  label(`第 ${pet.day} 天`, 233, 40, 23, "#edf3d9", 700);
  label(`${stageName} · 成長葉 ${pet.leaves}/5`, 233, 67, 17, "#c9dcab");
  for (let i = 0; i < 5; i++) ellipse(197 + i * 18, 91, 5, 3, i < pet.leaves ? "#c5ea82" : "#435949", -.45);

  for (const [x, y, r] of [[120, 151, 2], [334, 150, 2], [108, 195, 3], [356, 196, 2], [144, 118, 1], [315, 113, 1]]) {
    ellipse(x, y, r, r, "#739268");
  }
  drawPet(stage, low && !reaction);

  stats.forEach(({ key, name, color }, index) => {
    const x = 100 + index * 94;
    label(name, x, 275, 16, "#e4ebd3", 600, "left");
    label(pet[key], x + 77, 275, 16, pet[key] < 50 ? "#ffc8a4" : color, 700, "right");
    roundRect(x, 289, 77, 7, 3.5, "#2c4438");
    if (pet[key]) roundRect(x, 289, Math.max(2, 77 * pet[key] / 100), 7, 3.5, color);
  });
  label(`今天還能照顧 ${2 - pet.used.length} 次`, 233, 320, 17, "#c9dcab");
  const status = stats.map(({ key, name }) => `${name} ${pet[key]}`).join("，");
  screen.setAttribute("aria-label", `第 ${pet.day} 天，${stageName}，成長葉 ${pet.leaves} 枚，${status}，今天還能照顧 ${2 - pet.used.length} 次`);

  for (const button of buttons) {
    const action = button.dataset.action;
    if (action === "next") continue;
    button.dataset.used = String(pet.used.includes(action));
    button.disabled = pet.used.length >= 2 || pet.used.includes(action);
  }
  reset.hidden = pet.day === 1 && !pet.used.length;
}

for (const button of buttons) {
  button.addEventListener("click", () => {
    const action = button.dataset.action;
    const [updated, message] = applyAction(pet, action);
    if (updated === pet) return;
    clearTimeout(reactionTimer);
    pet = updated;
    reaction = action === "next" ? "" : action;
    savePet();
    draw();
    feedback.textContent = message;
    if (button.disabled && button === document.activeElement) {
      buttons.find(candidate => !candidate.disabled).focus();
    }
    if (reaction) {
      reactionTimer = setTimeout(() => {
        reaction = "";
        draw();
      }, 850);
    }
  });
}

reset.addEventListener("click", () => {
  if (!confirm("要清除目前的試玩進度，重新養一隻嗎？")) return;
  clearTimeout(reactionTimer);
  pet = newPet();
  reaction = "";
  savePet();
  draw();
  buttons[0].focus();
  feedback.textContent = "你找到了一顆新的苔芽種子。";
});

savePet();
draw();
