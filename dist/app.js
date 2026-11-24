const catalog = document.querySelector("#catalog");
const filters = document.querySelector(".filters");
const support = document.querySelector("#support");
const fileInput = document.querySelector("#firmware");
const confirmation = document.querySelector("#confirm");
const fileStatus = document.querySelector("#file-status");
const customActivation = document.querySelector("#custom-activation");
const systemActivation = document.querySelector("#system-activation");
const mascot = document.querySelector("#mascot");
const mascotScreen = document.querySelector("#mascot-screen");
const mascotStatus = document.querySelector("#mascot-status");
const systemManifest = new URL("./firmware/arcade-os/2.2.0/manifest.json", document.baseURI).href;
const canUseSerial = window.isSecureContext && "serial" in navigator;
const installerModule = "./vendor/esp-web-tools/10.4.0-zh-tw/install-button.js";
const maxFlashSize = 16 * 1024 * 1024;
let entries = [];
let firmware = null;
let installerReady = false;
let installerFailed = false;
let selectedFilter = "all";
let customManifest;

const expressions = [
  { id: "smile", description: "小機器人在微笑" },
  { id: "wink", description: "小機器人在眨眼" },
  { id: "surprise", description: "小機器人露出驚訝的表情" },
  { id: "blush", description: "小機器人臉紅了" },
  { id: "sleep", description: "小機器人睡著了" },
];
let expressionIndex = 0;
mascot.addEventListener("click", () => {
  expressionIndex = (expressionIndex + 1) % expressions.length;
  const expression = expressions[expressionIndex];
  mascot.dataset.expression = expression.id;
  mascotScreen.src = new URL("face-" + expression.id + ".png", systemManifest).href;
  mascotStatus.textContent = expression.description;
});

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function externalLink(url, label, className) {
  const link = element("a", className, label);
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener";
  return link;
}

function installer(manifest, label, disabled = false, accessibleName = label) {
  const button = element("button", "button solid", label);
  button.type = "button";
  button.setAttribute("aria-label", accessibleName);
  button.disabled = disabled || !installerReady;
  if (!installerReady) return button;

  const component = element("esp-web-install-button");
  button.slot = "activate";
  component.manifest = manifest;
  component.setAttribute("manifest", manifest);
  const fallback = element("span", "text-link", "請在電腦版 Chrome 或 Edge 開啟");
  fallback.slot = "unsupported";
  const blocked = element("span", "text-link", "請在一般瀏覽器分頁開啟此頁");
  blocked.slot = "not-allowed";
  component.append(button, fallback, blocked);
  return component;
}

function renderCatalog() {
  const list = entries.filter(entry => selectedFilter === "all" || entry.kind === selectedFilter);
  catalog.replaceChildren();
  if (!list.length) {
    catalog.append(element("p", "", "此分類目前沒有項目。"));
    return;
  }

  for (const entry of list) {
    const card = element("article", "card");
    card.dataset.kind = entry.kind;
    const image = element("img", "card-image");
    image.src = entry.image;
    image.alt = entry.manifest?.startsWith("./firmware/") ? entry.name + "的畫面預覽" : "";
    image.width = 192;
    image.height = 88;
    const body = element("div", "card-content");
    const actions = element("div", "card-actions");
    if (entry.mode === "direct" && installerReady) {
      actions.append(installer(new URL(entry.manifest, document.baseURI).href, "連接並安裝", false, "連接並安裝 " + entry.name));
    } else if (entry.mode === "external" || entry.installer || entry.source) {
      actions.append(externalLink(entry.installer || entry.source, "前往原站安裝", "button secondary"));
    }
    if (entry.source && (entry.mode === "external" || installerReady)) {
      actions.append(externalLink(entry.source, "專案來源", "text-link"));
    }

    body.append(element("span", "card-tag", entry.label), element("h3", "", entry.name),
      element("p", "", entry.description), actions);
    card.append(image, body);
    catalog.append(card);
  }
}

filters.addEventListener("click", event => {
  const button = event.target.closest("[data-filter]");
  if (!button) return;
  selectedFilter = button.dataset.filter;
  for (const filter of filters.querySelectorAll("[data-filter]")) {
    filter.setAttribute("aria-pressed", String(filter === button));
  }
  if (entries.length) renderCatalog();
});

function releaseFirmware() {
  if (customManifest) {
    for (const url of customManifest.urls) URL.revokeObjectURL(url);
    customManifest = null;
  }
}

function renderCustom() {
  const ready = Boolean(firmware && confirmation.checked && installerReady);
  if (firmware && !customManifest) {
    const path = URL.createObjectURL(firmware);
    const manifest = {
      name: firmware.name.replace(/\.bin$/i, ""),
      version: "本機韌體",
      new_install_prompt_erase: true,
      new_install_improv_wait_time: 0,
      builds: [{ chipFamily: "ESP32-S3", parts: [{ path, offset: 0 }] }],
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(manifest)], { type: "application/json" }));
    customManifest = { url, urls: [url, path] };
  }
  const hint = !canUseSerial ? "請使用電腦版 Chrome 或 Edge" :
    installerFailed ? "刷寫元件載入失敗，請重新整理" : "連接並安裝";
  customActivation.replaceChildren(installer(customManifest?.url, hint, !ready));
}

function fileMessage(message, error = false) {
  fileStatus.textContent = message;
  fileStatus.dataset.error = String(error);
}

fileInput.addEventListener("change", async () => {
  const file = fileInput.files[0];
  confirmation.checked = false;
  releaseFirmware();
  firmware = null;
  renderCustom();
  if (!file) return fileMessage("尚未選擇檔案");
  if (!/\.bin$/i.test(file.name) || file.size < 24 || file.size > maxFlashSize) {
    return fileMessage("請選擇有效的 .bin 檔案，大小須在 16 MiB 以內。", true);
  }

  fileMessage("檢查韌體標頭中…");
  try {
    const header = new DataView(await file.slice(0, 24).arrayBuffer());
    if (fileInput.files[0] !== file) return;
    if (header.getUint8(0) !== 0xe9 || header.getUint16(12, true) !== 9) {
      return fileMessage("檔案沒有可辨識的 ESP32-S3 韌體標頭。", true);
    }
    firmware = file;
    fileMessage(file.name + " · " + (file.size / 1024).toFixed(1) + " KiB");
    renderCustom();
  } catch {
    if (fileInput.files[0] === file) fileMessage("無法讀取檔案，請重新選擇。", true);
  }
});

confirmation.addEventListener("change", renderCustom);
document.querySelector("#custom-form").addEventListener("submit", event => event.preventDefault());

async function loadCatalog() {
  try {
    const response = await fetch("./catalog.json");
    if (!response.ok) throw new Error("Catalog unavailable");
    entries = await response.json();
    renderCatalog();
  } catch {
    catalog.replaceChildren(element("p", "", "目錄載入失敗，請重新整理此頁。"));
  }
}

function renderSystem() {
  const label = !canUseSerial ? "請使用電腦版 Chrome 或 Edge" :
    installerFailed ? "刷寫元件載入失敗，請重新整理" : "連接並安裝系統";
  systemActivation.replaceChildren(installer(systemManifest, label));
}

async function loadInstaller() {
  support.dataset.ready = String(canUseSerial);
  support.textContent = canUseSerial ? "支援 USB 刷寫" : "建議使用 Chrome 或 Edge";
  renderCustom();
  renderSystem();
  if (!canUseSerial) return;
  try {
    await import(installerModule);
    installerReady = Boolean(customElements.get("esp-web-install-button"));
    installerFailed = !installerReady;
  } catch {
    installerFailed = true;
  }
  if (installerFailed) {
    support.dataset.ready = "false";
    support.textContent = "刷寫元件未載入";
  }
  if (entries.length) renderCatalog();
  renderCustom();
  renderSystem();
}

loadCatalog();
loadInstaller();
