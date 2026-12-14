import { drawMesh, readSTL } from "./stl.js";
import { installColor, readColorAsset } from "./usb.js?v=2";

const mounts = {
  desk: { label: "桌座", description: "適合把苔芽放在書桌或床頭。" },
  bag: { label: "包包掛件", description: "適合把苔芽掛在包包上。" },
};
const colors = {
  moss: { label: "苔綠", paint: "#9bbd6c", shade: "#588747" },
  honey: { label: "暖黃", paint: "#eec16c", shade: "#b37b39" },
};
const canvas = document.querySelector("#preview");
const context = canvas.getContext("2d");
const status = document.querySelector("#preview-status");
const printKit = document.querySelector("#print-kit");
const printKitStatus = document.querySelector("#print-kit-status");
const individualParts = document.querySelector("#individual-parts");
const partLinks = document.querySelector("#part-links");
const rotate = document.querySelector("#rotate");
const install = document.querySelector("#install-color");
const usbStatus = document.querySelector("#usb-status");
const face = document.querySelector("#face-preview");
const faceContext = face.getContext("2d");
const assets = await fetch("./assets/catalog.json?v=2").then(response => response.ok ? response.json() : {}).catch(() => ({}));
const modelRequests = new Map();
const stlRequests = new Map();
const selectionKey = "sprout-workshop-selection";
const controls = [...document.querySelectorAll('input[name="mount"], input[name="color"]')];
let angle = -0.65;
let mesh;
let currentMount;
let currentColor;
let updateId = 0;

function rgb565(color) {
  return `rgb(${Math.round((color >> 11) * 255 / 31)} ${Math.round((color >> 5 & 63) * 255 / 63)} ${Math.round((color & 31) * 255 / 31)})`;
}

async function drawFace(color, id) {
  const label = color === "moss" ? "苔綠眼＋葉芽" : "暖黃眼＋小花";
  document.querySelector("#face-color").textContent = label;
  face.setAttribute("aria-label", label + "圓屏表情");
  faceContext.clearRect(0, 0, face.width, face.height);
  try {
    const bytes = await readColorAsset(color);
    if (id !== updateId) return;
    const data = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    faceContext.fillStyle = rgb565(data.getUint16(8, true));
    for (const x of [56, 104]) {
      faceContext.beginPath();
      faceContext.ellipse(x, 79, 16, 11, 0, 0, Math.PI * 2);
      faceContext.fill();
    }
    for (const [x, y, index] of [[18, 62, 6], [126, 58, 8]]) {
      faceContext.fillStyle = rgb565(data.getUint16(index, true));
      for (let row = 0; row < 16; row++) for (let col = 0; col < 16; col++) {
        if (data.getUint8(74 + row * 2 + (col >> 3)) & (128 >> (col & 7))) {
          faceContext.fillRect(x + col, y + row, 1, 1);
        }
      }
    }
  } catch {
    if (id === updateId) document.querySelector("#face-color").textContent = "表情預覽暫時無法載入";
  }
}

function shape(x, y, rx, ry, fill) {
  context.beginPath();
  context.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  context.fillStyle = fill;
  context.fill();
}

function concept(mount, color) {
  context.clearRect(0, 0, canvas.width, canvas.height);
  shape(360, 428, 174, 32, "#304b3029");
  if (mount === "desk") {
    shape(360, 398, 160, 53, color.shade);
    shape(360, 378, 160, 44, color.paint);
  } else {
    context.beginPath();
    context.arc(360, 132, 40, 0, Math.PI * 2);
    context.strokeStyle = color.shade;
    context.lineWidth = 15;
    context.stroke();
  }
  shape(364, 292, 114, 100, color.shade);
  shape(353, 271, 105, 89, color.paint);
  shape(326, 270, 9, 13, "#243d32");
  shape(393, 270, 9, 13, "#243d32");
  shape(310, 294, 12, 6, "#ffe495");
  shape(410, 294, 12, 6, "#ffe495");
  context.beginPath();
  context.arc(360, 288, 12, 0.2, Math.PI - 0.2);
  context.strokeStyle = "#243d32";
  context.lineWidth = 4;
  context.stroke();
}

function readModel(mount, urls) {
  if (!modelRequests.has(mount)) {
    const buffers = urls.map(url => {
      if (!stlRequests.has(url)) {
        stlRequests.set(url, fetch(url).then(response => {
          if (!response.ok) throw Error("Missing preview");
          return response.arrayBuffer();
        }).catch(error => {
          stlRequests.delete(url);
          throw error;
        }));
      }
      return stlRequests.get(url);
    });
    modelRequests.set(mount, Promise.all(buffers).then(readSTL).catch(error => {
      modelRequests.delete(mount);
      throw error;
    }));
  }
  return modelRequests.get(mount);
}

function showDownloads(item) {
  const bundle = item?.bundle;
  const files = item?.files ?? [];
  printKit.hidden = !bundle;
  individualParts.hidden = !files.length;
  printKitStatus.textContent = bundle
    ? `含 ${files.length} 件零件與裝配說明。`
    : "列印檔案暫時無法載入，請重新整理。";
  if (bundle) {
    printKit.href = bundle.url;
    printKit.textContent = bundle.label;
  }
  partLinks.replaceChildren(...files.map(file => {
    const link = document.createElement("a");
    link.href = file.url;
    link.download = "";
    link.textContent = file.label;
    return link;
  }));
}

async function update() {
  const id = ++updateId;
  const mount = document.querySelector('[name="mount"]:checked').value;
  const color = document.querySelector('[name="color"]:checked').value;
  try { localStorage.setItem(selectionKey, JSON.stringify({ mount, color })); } catch {}
  currentColor = colors[color];
  void drawFace(color, id);
  const title = mounts[mount].label + " · " + currentColor.label;
  document.querySelector("#selection").textContent = title;
  document.querySelector("#selection-description").textContent = mounts[mount].description;
  canvas.setAttribute("aria-label", title + "預覽");
  if (mount === currentMount && mesh) {
    drawMesh(canvas, mesh, angle, currentColor.paint);
    status.textContent = "實際 STL 預覽 · " + title;
    return;
  }
  if (mount !== currentMount) {
    currentMount = mount;
    angle = -0.65;
    showDownloads(assets[mount]);
  }
  mesh = null;
  rotate.disabled = true;
  concept(mount, currentColor);
  const item = assets[mount];
  if (!item?.preview?.length) {
    status.textContent = "概念預覽 · STL 暫時無法載入";
    return;
  }
  status.textContent = "載入實際模型…";
  try {
    const model = await readModel(mount, item.preview);
    if (id !== updateId) return;
    mesh = model;
    drawMesh(canvas, mesh, angle, currentColor.paint);
    status.textContent = "實際 STL 預覽 · " + title;
    rotate.disabled = false;
  } catch {
    if (id === updateId) status.textContent = "概念預覽 · 無法載入 STL";
  }
}

rotate.addEventListener("click", () => {
  if (!mesh) return;
  angle += Math.PI / 4;
  drawMesh(canvas, mesh, angle, currentColor.paint);
});
if (!window.isSecureContext || !navigator.serial) {
  install.disabled = true;
  usbStatus.textContent = "請用電腦版 Chrome 或 Edge 開啟，再透過 USB 安裝。";
}
install.addEventListener("click", async () => {
  const color = document.querySelector('[name="color"]:checked').value;
  install.disabled = true;
  usbStatus.textContent = "正在連接裝置…";
  try {
    await installColor(color);
    usbStatus.textContent = colors[color].label + "已啟用。裝置設定會顯示「極光」，回首頁可查看配色。";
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
    install.disabled = false;
  }
});
try {
  const saved = JSON.parse(localStorage.getItem(selectionKey));
  for (const input of controls) {
    if (saved?.[input.name] === input.value) input.checked = true;
  }
} catch {}
for (const input of controls) input.addEventListener("change", update);
update();
