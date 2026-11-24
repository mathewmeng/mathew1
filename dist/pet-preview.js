const button = document.querySelector("#mascot");
const canvas = document.querySelector("#mascot-screen");
const label = document.querySelector("#mascot-status");
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const ctx = canvas.getContext("2d");
const moods = [
  { id: "calm", label: "小寵物在左右張望", shape: [112, 74, 0, 0, 0, 0], colors: [0x0086, 0x2335, 0xf7ff] },
  { id: "happy", label: "小寵物開心地瞇起眼", shape: [111, 73, -2, 40, 0, 0], colors: [0x10a4, 0x52a8, 0xffbc] },
  { id: "angry", label: "小寵物生氣了", shape: [115, 70, 2, 0, 49, 0], colors: [0x2081, 0x9165, 0xff5b] },
  { id: "lonely", label: "小寵物覺得寂寞", shape: [103, 53, 20, 0, -33, .25], colors: [0x0084, 0x222d, 0xb6db] },
  { id: "sleep", label: "小寵物睡著了，打呼泡泡飄起來了", shape: [85, 10, 27, 0, 0, 1], colors: [0x0041, 0x1168, 0x7d11] },
];

function channels(value) {
  return [(value >> 11) / 31, ((value >> 5) & 63) / 63, (value & 31) / 31].map(n => n * 255);
}
for (const mood of moods) mood.colors = mood.colors.map(channels).flat();

const tau = 2 * Math.PI;
const ease = n => n * n * (3 - 2 * n);
const mix = (value, target, step) => value + (target - value) * step;
let moodIndex = 0;
const shape = [...moods[0].shape];
const colors = [...moods[0].colors];
let sleeping = 0;
let started;
let previous;
let frameRequest;

function closure(time) {
  const cycle = time % 15200;
  for (const start of [1900, 5480, 8990, 9270, 13200]) {
    const elapsed = cycle - start;
    if (elapsed < 0 || elapsed >= 218) continue;
    return elapsed < 80 ? ease(elapsed / 80) : 1 - ease((elapsed - 80) / 138);
  }
  return 0;
}

function circle(x, y, radius, fill, stroke) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, tau);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
}

function eye(x, y, right, width, height, arch, slant) {
  for (let layer = 0; layer < 3; layer++) {
    const glow = 6 - 3 * layer;
    const color = colors.slice(layer * 3, layer * 3 + 3).map(Math.round);
    ctx.fillStyle = "rgb(" + color.join(",") + ")";
    ctx.beginPath();
    ctx.roundRect(x - width / 2 - glow + (right ? 2.5 : 0), y - height / 2 - glow,
      width + glow * 2 - (right ? 5 : 0), height + glow * 2, height / 2 + glow);
    ctx.fill();
  }
  if (arch >= 1) circle(x, y + height / 2 + 61 - arch, 61, "#000");
  if (Math.abs(slant) >= 1) {
    const edge = width / 2 + 7;
    const outer = x + (right ? edge : -edge);
    const inner = 2 * x - outer;
    const top = y - height / 2 - 7;
    ctx.fillStyle = "#000";
    ctx.beginPath();
    ctx.moveTo(outer, top);
    ctx.lineTo(inner, top);
    ctx.lineTo(slant > 0 ? inner : outer, top + Math.abs(slant));
    ctx.fill();
  }
}

function bubble(time) {
  if (sleeping < .05) return;
  const phase = time % 2500;
  if (phase > 2150) return;
  const rise = ease(phase / 2150);
  const x = 345 + 38 * rise;
  const y = 231 - 78 * rise;
  const r = 3 + 25 * rise;
  ctx.lineWidth = 1.5;
  ctx.globalAlpha = sleeping * (phase > 1870 ? (2150 - phase) / 280 : 1);
  circle(x, y, r, "#102a80", "#6b9aba");
  if (r > 7) circle(x - r / 3, y - r / 3, 2 + r / 10, "#6b9aba");
  if (phase > 600 && phase < 1850) {
    const trail = (phase - 600) / 1250;
    circle(x - 29, 235 - 31 * trail, 3 + 5 * trail, null, "#6b9aba");
  }
  ctx.globalAlpha = 1;
}

function render(now) {
  const reduced = motion.matches;
  if (started === undefined) started = now;
  const elapsed = previous === undefined ? 0 : now - previous;
  previous = now;
  const time = reduced ? 940 : now - started;
  const step = reduced ? 1 : elapsed / (105 + elapsed);
  const mood = moods[moodIndex];
  shape.forEach((n, i) => { shape[i] = mix(n, mood.shape[i], step); });
  colors.forEach((n, i) => { colors[i] = mix(n, mood.colors[i], step); });
  sleeping = mix(sleeping, mood.id === "sleep" ? 1 : 0, step);
  const [width, height, drop, arch, slant, still] = shape;
  const aperture = reduced ? 1 : 1 - closure(time) * (1 - sleeping);
  const x = reduced ? 0 : (1 - still) * (24 * Math.sin(tau * time / 5600) + 6 * Math.sin(tau * time / 8700));
  const y = 212 + drop + (reduced ? 0 : (5 + 4 * sleeping) * Math.sin(tau * time / 3200));
  const h = 8 + (height - 8) * aperture;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, 466, 466);
  eye(150 + x, y, false, width, h, arch * aperture, slant * aperture);
  eye(316 + x, y, true, width, h, arch * aperture, slant * aperture);
  bubble(time);
  if (!reduced) frameRequest = requestAnimationFrame(render);
}

if (ctx) {
  button.addEventListener("click", () => {
    moodIndex = (moodIndex + 1) % moods.length;
    button.dataset.expression = moods[moodIndex].id;
    label.textContent = moods[moodIndex].label;
    if (motion.matches) render(performance.now());
  });
  motion.addEventListener("change", () => {
    cancelAnimationFrame(frameRequest);
    previous = undefined;
    render(performance.now());
  });
  render(performance.now());
}