import { storeGames } from "./store-games.js?v=2.51.0";

const connectButton = document.querySelector("#game-connect");
const petInstallButtons = document.querySelectorAll("[data-pet-theme]");
const petStatus = document.querySelector("#pet-status");
const status = document.querySelector("#game-status");
const storeGrid = document.querySelector("#store-grid");
const search = document.querySelector("#game-search");
const details = document.querySelector("#game-details");
const detailStatus = document.querySelector("#detail-status");
const libraryState = document.querySelector("#library-state");
const installedList = document.querySelector("#game-installed");
const fileInput = document.querySelector("#game-package");
const count = document.querySelector("#game-count");
const prefix = "ARCADE/1 ";
const supported = window.isSecureContext && "serial" in navigator;
const encoder = new TextEncoder();
const decoder = new TextDecoder("utf-8", { fatal: true });
const errors = {
  PET_UPDATE: "請先中斷 USB 連線，再更新圓屏遊戲系統至 2.10.0。",
  PET_UPDATE_NEW: "請先中斷 USB 連線，再更新圓屏遊戲系統至 2.11.0。",
  PET_UPDATE_EMBER: "赤曜球需要圓屏遊戲系統 2.14.0 或更新版本。",
  PET_UPDATE_PUDDING: "生氣放電版布丁電鼠需要圓屏遊戲系統 2.19.0 或更新版本。",
  PET_UPDATE_V230: "新款滿版寵物桌布需要系統 2.30.0 或更新版本。",
  PET_PACKAGE: "無法驗證桌布。請重新整理網頁後再試。",
  PET_CARD: "裝置無法讀取記憶卡。請關機確認卡片已插妥，並確認卡片格式為 FAT32。",
  PET_WRITE: "裝置讀得到記憶卡，但寫入或驗證失敗。請確認卡片有可用空間後再試。",
  PET_CONFLICT: "這個版本無法切換卡上的極光素材。請更新系統後再按一次安裝。",
  STORAGE: "無法使用裝置的遊戲儲存空間。請重新啟動裝置後再試。",
  PACKAGE: "裝置無法讀取這個遊戲包。請確認遊戲包格式。",
  VERSION: "裝置上已有相同或更新的版本。",
  FORMAT: "這款遊戲需要圓屏遊戲系統 2.5.0 或更新版本。請中斷連線後更新系統。",
  LIGHTHOUSE_FORMAT: "潮汐燈塔需要圓屏遊戲系統 2.13.0 或更新版本。",
  FULL: "額外遊戲已達上限。請先移除一款遊戲。",
  COMMAND: "裝置不支援這項操作。請確認使用相容的圓屏遊戲系統。",
  TIMEOUT: "裝置沒有回應。請確認已安裝圓屏遊戲系統、回到裝置主畫面，再重新連線。",
  CONNECTION: "USB 連線中斷。請重新接上裝置。",
  FILE: "無法開啟遊戲包。請確認選擇有效的 .arcade.json 檔案。",
  USB_PICKER: "尚未選擇裝置。若清單沒有裝置，請重新插拔 USB-C 資料線，再按一次安裝。",
  USB_OPEN: "無法開啟序列埠。請關閉其他刷寫視窗，再按一次安裝。",
};
const updateErrors = new Set(["PET_UPDATE", "PET_UPDATE_NEW", "PET_UPDATE_EMBER", "PET_UPDATE_PUDDING", "PET_UPDATE_V230", "FORMAT", "LIGHTHOUSE_FORMAT", "COMMAND", "PET_CONFLICT", "TIMEOUT"]);
const recentPetVersions = {
  2: ["2.11.0", "PET_UPDATE_NEW"],
  3: ["2.14.0", "PET_UPDATE_EMBER"],
  7: ["2.19.0", "PET_UPDATE_PUDDING"],
  8: ["2.30.0", "PET_UPDATE_V230"],
};
const namedFormats = [
  { format: "arcade-pet-1", prefix: "pet", id: "sprout-pet", field: "species", value: "moss-sprout", error: "FORMAT" },
  { format: "arcade-lighthouse-1", prefix: "lighthouse", id: "tide-beacon", field: "kind", value: "rescue", error: "LIGHTHOUSE_FORMAT" },
];
let activeFeedback;
let connection = null;
let installed = [];
let capacity = 0;
let formats = new Set(["arcade-match-1"]);
let busy = false;

function failure(code) {
  const error = new Error(code);
  error.code = code;
  return error;
}

function show(message, problem = false) {
  status.textContent = message;
  status.dataset.error = String(problem);
  if (details.open) {
    detailStatus.textContent = message;
    detailStatus.dataset.error = String(problem);
  }
}

function validate(data) {
  const named = namedFormats.find(item => item.format === data?.format);
  if (!data || (!named && data.format !== "arcade-match-1") ||
      typeof data.id !== "string" || !/^[a-z][a-z0-9-]{0,15}$/.test(data.id) ||
      typeof data.title !== "string" || !/^[\x20-\x7e\u0800-\ud7ff\ue000-\ufffd]{1,12}$/.test(data.title) ||
      data.title.trim() !== data.title || encoder.encode(data.title).length > 24 ||
      !Number.isInteger(data.revision) || data.revision < 1 || data.revision > 65535 ||
      typeof data.accent !== "string" || !/^[0-9a-f]{4}$/.test(data.accent)) {
    throw failure("PACKAGE");
  }
  if (named
      ? data.id !== named.id || data[named.field] !== named.value
      : !Array.isArray(data.symbols) || ![4, 6, 8].includes(data.symbols.length) ||
      new Set(data.symbols).size !== data.symbols.length ||
      !data.symbols.every(id => Number.isInteger(id) && id >= 0 && id <= 7)) {
    throw failure("PACKAGE");
  }
  const color = Number.parseInt(data.accent, 16);
  if ((color >> 11) + ((color >> 5) & 63) + (color & 31) < 25) throw failure("PACKAGE");
  return data;
}

function toWire(game) {
  const name = Array.from(encoder.encode(game.title), byte => byte.toString(16).padStart(2, "0")).join("");
  const named = namedFormats.find(item => item.format === game.format);
  if (named) return [named.prefix, game.id, game.revision, game.accent, game[named.field], name].join(" ");
  return [game.id, game.revision, game.accent, game.symbols.join(""), name].join(" ");
}

function fromWire(body) {
  const parts = body.split(" ");
  const named = parts.length === 6 && namedFormats.find(item => item.prefix === parts[0]);
  const values = named ? parts.slice(1) : parts;
  if (values.length !== 5 || !/^(?:[0-9a-f]{2}){1,24}$/.test(values[4])) throw failure("PACKAGE");
  const [id, revision, accent, configuration, name] = values;
  const title = decoder.decode(Uint8Array.from(name.match(/../g), byte => Number.parseInt(byte, 16)));
  const data = { format: named ? named.format : "arcade-match-1", id, revision: Number(revision), accent, title };
  return validate(named ? { ...data, [named.field]: configuration } : { ...data, symbols: [...configuration].map(Number) });
}

class GameConnection {
  constructor(port, onDisconnect) {
    this.port = port;
    this.onDisconnect = onDisconnect;
    this.pending = null;
    this.buffer = "";
    this.closed = false;
  }

  async open() {
    await this.port.open({ baudRate: 115200 });
    this.reader = this.port.readable.getReader();
    this.writer = this.port.writable.getWriter();
    this.reading = this.read();
  }

  async read() {
    const serialDecoder = new TextDecoder();
    try {
      while (!this.closed) {
        const { value, done } = await this.reader.read();
        if (done) break;
        this.buffer += serialDecoder.decode(value, { stream: true });
        let pos;
        while ((pos = this.buffer.indexOf("\n")) !== -1) {
          const line = this.buffer.slice(0, pos).trimEnd();
          this.buffer = this.buffer.slice(pos + 1);
          this.receive(line);
        }
        if (this.buffer.length > 2048) this.buffer = "";
      }
    } catch {
      // The USB device can disconnect while the reader is waiting.
    } finally {
      this.reader.releaseLock();
      if (!this.closed) {
        this.settle(failure("CONNECTION"));
        this.onDisconnect(this);
      }
    }
  }

  receive(line) {
    const request = this.pending;
    if (!request || !line.startsWith(prefix)) return;
    const data = line.slice(prefix.length);
    if (data.startsWith("ERR ")) {
      this.settle(failure(data.slice(4)));
      return;
    }
    if (request.verb === "LIST" && data.startsWith("GAME ")) {
      request.games.push(data.slice(5));
      return;
    }
    const words = data.split(" ");
    if (words[0] === "OK" && words[1] === request.verb) {
      this.settle(undefined, request.verb === "LIST" ? request.games : words.slice(2));
    }
  }

  settle(error, result) {
    if (!this.pending) return;
    const request = this.pending;
    this.pending = null;
    clearTimeout(request.timer);
    if (error) request.reject(error);
    else request.resolve(result);
  }

  command(verb, payload = "") {
    if (this.closed || this.pending) return Promise.reject(failure("CONNECTION"));
    return new Promise((resolve, reject) => {
      this.pending = {
        verb, resolve, reject, games: [],
        timer: setTimeout(() => this.settle(failure("TIMEOUT")), verb === "PETINSTALL" ? 12000 : 3000),
      };
      const message = "\n" + prefix + verb + (payload ? " " + payload : "") + "\n";
      this.writer.write(encoder.encode(message)).catch(() => this.settle(failure("CONNECTION")));
    });
  }

  async close() {
    if (this.closed) return;
    this.closed = true;
    this.settle(failure("CONNECTION"));
    if (this.reader) {
      try { await this.reader.cancel(); } catch { /* Reader is already closed. */ }
      await this.reading;
    }
    this.writer?.releaseLock();
    try { await this.port.close(); } catch { /* Port may have disconnected. */ }
  }
}

function el(tag, className, string) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (string) node.textContent = string;
  return node;
}

function actionFeedback(node) {
  if (activeFeedback && activeFeedback !== node) activeFeedback.replaceChildren();
  activeFeedback = node;
  return (message, problem = false, code) => {
    node.textContent = message;
    node.dataset.error = String(problem);
    if (!updateErrors.has(code)) return;
    const link = el("a", "text-link", "前往系統更新");
    link.href = "#system";
    link.addEventListener("click", async event => {
      event.preventDefault();
      if (busy) return;
      busy = true;
      draw();
      try {
        await disconnect();
        if (details.open) details.close();
        show("已釋放 USB 連線，可以更新系統。");
        location.hash = link.hash;
        document.querySelector("#system-title").focus();
      } finally {
        busy = false;
        draw();
      }
    });
    node.append(" ", link);
  };
}

function inlineStatus() {
  const node = el("p", "install-feedback");
  node.setAttribute("role", "status");
  return node;
}

function art(game) {
  const visual = el("span", "game-art " + game.color);
  visual.setAttribute("aria-hidden", "true");
  if (game.image) {
    const img = el("img");
    img.src = game.image;
    img.alt = "";
    visual.append(img);
  } else if (game.id === "ai-buddy") {
    visual.append(el("span", "ai-buddy-art", "✦"));
  } else if (game.id === "bubble-pop") {
    visual.append(el("span", "bubble-pop-art"));
  } else if (game.id === "orbit-rhythm") {
    visual.append(el("span", "orbit-rhythm-art"));
  } else if (game.id === "lucky-dice") {
    const dice = el("span", "lucky-dice-art");
    for (let i = 0; i < 5; i++) dice.append(el("i"));
    visual.append(dice);
  } else if (game.id === "tilt-marble") {
    const marble = el("span", "tilt-marble-art");
    marble.append(el("i"));
    visual.append(marble);
  } else if (game.id === "reflex-zap") {
    visual.append(el("span", "reflex-zap-art", "⚡"));
  } else if (game.id === "breath-glow") {
    visual.append(el("span", "breath-glow-art"));
  } else if (game.id === "lunch-wheel") {
    visual.append(el("span", "lunch-wheel-art"));
  } else if (game.id === "focus-orbit") {
    const timer = el("span", "timer-art");
    timer.append(el("strong", "", "00:05:00"));
    const keys = el("span", "timer-art-keys");
    for (const key of "123456789") keys.append(el("span", "", key));
    timer.append(keys);
    visual.append(timer);
  } else if (game.id !== "alarm") {
    const tiles = el("span", "star-tiles");
    for (const mark of ["✦", "✧", "✴", "✧", "✴", "✦"]) tiles.append(el("span", "", mark));
    visual.append(tiles);
  }
  return visual;
}

const installButtons = new Map();

function gameAction(game, feedback) {
  if (!game.package) return el("span", "builtin-mark", "系統內建");
  const button = el("button", "button primary", "安裝");
  button.type = "button";
  const existing = installButtons.get(game.id) || [];
  existing.push(button);
  installButtons.set(game.id, existing);
  button.addEventListener("click", () => installFromStore(game, feedback));
  return button;
}

function updateGameActions() {
  for (const game of storeGames) {
    if (!game.package) continue;
    const onDevice = installed.find(item => item.id === game.id);
    const hasCurrent = Boolean(onDevice && onDevice.revision >= game.revision);
    for (const button of (installButtons.get(game.id) || []).filter(node => node.isConnected)) {
      const text = hasCurrent ? "已安裝" : onDevice ? "更新" : "安裝";
      button.textContent = text;
      button.setAttribute("aria-label", text + " " + game.title);
      button.setAttribute("aria-disabled", String(hasCurrent));
      button.disabled = busy || !supported || hasCurrent;
    }
    installButtons.set(game.id, (installButtons.get(game.id) || []).filter(node => node.isConnected));
  }
}

function openDetails(game) {
  const action = document.querySelector("#detail-action");
  document.querySelector("#detail-visual").replaceChildren(art(game));
  document.querySelector("#detail-title").textContent = game.title;
  document.querySelector("#detail-text").textContent = game.details;
  detailStatus.textContent = "";
  action.replaceChildren(gameAction(game, detailStatus));
  if (game.setup) {
    const setup = el("a", "button secondary", game.id === "ai-buddy" ? "前往 AI 雲端配對" : "前往設定");
    setup.href = game.setup;
    setup.addEventListener("click", async event => {
      event.preventDefault();
      if (busy) return;
      busy = true;
      draw();
      await disconnect();
      location.href = setup.href;
    });
    action.append(setup);
  }
  if (game.preview) {
    const demo = el("a", "button secondary", "網頁試玩");
    demo.href = game.preview;
    demo.target = "_blank";
    demo.rel = "noopener";
    action.append(demo);
  }
  if (game.minimum) action.append(el("p", "game-requirement", "需要圓屏遊戲系統 " + game.minimum + " 或更新版本"));
  if (game.beta) action.append(el("p", "game-beta-note", "實機測試版。已通過模擬安裝與存檔測試，實機觸控與斷電重開待驗證。"));
  updateGameActions();
  details.showModal();
}

const cards = storeGames.map(game => {
  const card = el("article", "game-card");
  card.id = game.id + "-card";
  const lead = el("button", "game-intro");
  lead.type = "button";
  lead.setAttribute("aria-label", "查看 " + game.title + " 詳情");
  lead.addEventListener("click", () => openDetails(game));
  const copy = el("span", "game-copy");
  const tags = el("span", "game-tags");
  tags.append(el("span", "game-genre", game.genre));
  if (game.beta) tags.append(el("span", "game-beta", "實機測試版"));
  copy.append(tags, el("span", "game-name", game.title), el("span", "game-summary", game.summary));
  if (game.minimum) copy.append(el("span", "game-requirement", "需系統 " + game.minimum + " 以上 · 不需記憶卡"));
  lead.append(art(game), copy);
  const action = el("div", "game-action");
  const feedback = inlineStatus();
  action.append(gameAction(game, feedback));
  card.append(lead, action, feedback);
  storeGrid.append(card);
  return { game, card };
});

let category = "all";
const categoryButtons = document.querySelectorAll("[data-category]");
const categoryCountBadges = document.querySelectorAll("[data-count-for]");

function filterStore(animate = false) {
  const query = search.value.trim().toLocaleLowerCase("zh-Hant");
  const counts = { all: 0, ai: 0, motion: 0, game: 0, tool: 0 };
  let visible = 0;

  for (const { game, card } of cards) {
    const matchQuery = !query ||
      [game.title, game.genre, game.summary].join(" ").toLocaleLowerCase("zh-Hant").includes(query);
    if (matchQuery) {
      counts.all++;
      if (game.category in counts) counts[game.category]++;
    }
    const matchCategory = category === "all" || category === game.category;
    const shouldShow = matchQuery && matchCategory;
    card.hidden = !shouldShow;
    if (shouldShow) {
      visible++;
      if (animate) {
        card.classList.remove("filter-reveal");
        void card.offsetWidth;
        card.classList.add("filter-reveal");
      }
    }
  }

  for (const badge of categoryCountBadges) {
    const key = badge.dataset.countFor;
    badge.textContent = String(counts[key] ?? 0);
  }
  document.querySelector("#store-empty").hidden = visible > 0;
}

search.addEventListener("input", () => filterStore(false));
for (const button of categoryButtons) {
  button.addEventListener("click", () => {
    category = button.dataset.category;
    for (const peer of categoryButtons) peer.setAttribute("aria-pressed", String(peer === button));
    filterStore(true);
  });
}
filterStore(false);

let petCategory = "all";
const petCategoryButtons = document.querySelectorAll("[data-pet-category]");
const petCountBadges = document.querySelectorAll("[data-pet-count-for]");
const petCards = Array.from(document.querySelectorAll("#pet-grid .theme-card"));
const petEmpty = document.querySelector("#pet-empty");

function filterPets(animate = false) {
  const counts = { all: 0, full: 0, classic: 0 };
  let visible = 0;

  for (const card of petCards) {
    const group = card.dataset.petGroup === "full" ? "full" : "classic";
    counts.all++;
    counts[group]++;
    const shouldShow = petCategory === "all" || petCategory === group;
    card.hidden = !shouldShow;
    if (shouldShow) {
      visible++;
      if (animate) {
        card.classList.remove("filter-reveal");
        void card.offsetWidth;
        card.classList.add("filter-reveal");
      }
    }
  }

  for (const badge of petCountBadges) {
    const key = badge.dataset.petCountFor;
    badge.textContent = String(counts[key] ?? 0);
  }
  if (petEmpty) petEmpty.hidden = visible > 0;
}

for (const button of petCategoryButtons) {
  button.addEventListener("click", () => {
    petCategory = button.dataset.petCategory;
    for (const peer of petCategoryButtons) peer.setAttribute("aria-pressed", String(peer === button));
    filterPets(true);
  });
}
filterPets(false);

function draw() {
  connectButton.textContent = connection ? "中斷連線" : "連線裝置";
  connectButton.disabled = busy || !supported;
  for (const button of petInstallButtons) button.disabled = busy || !supported;
  fileInput.disabled = busy || !connection;
  updateGameActions();
  document.documentElement.toggleAttribute("data-game-device-busy", busy || Boolean(connection));
  document.dispatchEvent(new CustomEvent("game-device-state", {
    detail: {
      connected: Boolean(connection),
      busy,
      installedCount: installed.length,
      capacity,
    },
  }));
  libraryState.textContent = !connection ? "連線後就能查看和移除裝置上已加裝的遊戲。" :
    installed.length ? "這些是裝置上已加裝的遊戲包。" : "裝置還沒有加裝遊戲包。";
  count.textContent = connection ? "已加裝 " + installed.length + "／" + capacity + " 款" : "";
  installedList.replaceChildren();

  for (const game of installed) {
    const row = document.createElement("li");
    const title = document.createElement("span");
    title.textContent = game.title + "　版本 " + game.revision;
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "button secondary";
    remove.textContent = "移除";
    remove.setAttribute("aria-label", "移除 " + game.title);
    remove.disabled = busy;
    remove.addEventListener("click", () => {
      if (!window.confirm("要從裝置移除「" + game.title + "」嗎？")) return;
      run(async serial => {
        await serial.command("REMOVE", game.id);
        await refresh(serial);
        show("已移除「" + game.title + "」。");
      });
    });
    row.append(title, remove);
    installedList.append(row);
  }
}

async function refresh(serial) {
  const lines = await serial.command("LIST");
  const games = lines.map(fromWire);
  if (games.length > capacity || new Set(games.map(game => game.id)).size !== games.length) {
    throw failure("PACKAGE");
  }
  installed = games;
}

async function install(serial, game, report = show) {
  const pack = validate(game);
  if (!formats.has(pack.format)) throw failure(namedFormats.find(item => item.format === pack.format)?.error || "FORMAT");
  await serial.command("INSTALL", toWire(pack));
  await refresh(serial);
  report("已將「" + pack.title + "」傳到裝置。在 APP 選單向左滑或點右箭頭，即可開啟。");
}

async function disconnect() {
  const old = connection;
  connection = null;
  installed = [];
  capacity = 0;
  formats = new Set(["arcade-match-1"]);
  if (old) await old.close();
}

async function connect() {
  const port = await navigator.serial.requestPort({ filters: [{ usbVendorId: 0x303a }] });
  show("正在確認裝置上的遊戲系統…");
  const serial = new GameConnection(port, async dropped => {
    if (dropped !== connection) return;
    await disconnect();
    show(errors.CONNECTION, true);
    draw();
  });
  connection = serial;
  try {
    await serial.open();
    const [limit] = await serial.command("HELLO");
    capacity = Number(limit);
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 32) throw failure("COMMAND");
    try {
      formats = new Set(await serial.command("FORMATS"));
    } catch (error) {
      if (error.code !== "COMMAND") throw error;
    }
    await refresh(serial);
    show("裝置已連線。選擇遊戲即可安裝。");
    return serial;
  } catch (error) {
    await disconnect();
    throw error;
  }
}

async function run(action, allowConnect = false, report = show) {
  if (!supported || busy || (!connection && !allowConnect)) return;
  busy = true;
  draw();
  report("正在和裝置同步…");
  try {
    const serial = connection || await connect();
    await action(serial);
  } catch (error) {
    if (error.code === "CONNECTION" || error.code === "TIMEOUT") await disconnect();
    const code = error.name === "NotFoundError" ? "USB_PICKER" : error.code;
    const message = errors[code] || errors.USB_OPEN;
    report(message, true, code);
    document.dispatchEvent(new CustomEvent("game-device-error", { detail: { message, code } }));
  } finally {
    busy = false;
    draw();
  }
}

for (const button of petInstallButtons) {
  const theme = button.dataset.petTheme;
  const card = button.closest("article");
  const title = card.querySelector("h3").textContent;
  const version = button.dataset.petVersion;
  const requirement = recentPetVersions[version];
  const minimum = requirement?.[0] ?? (theme === "aurora" ? "2.9.0" : "2.10.0");
  button.before(el("p", "game-requirement", "需系統 " + minimum + " 以上 · FAT32 microSD"));
  const feedback = inlineStatus();
  card.append(feedback);
  button.addEventListener("click", () => {
    const report = actionFeedback(feedback);
    run(async serial => {
      if (requirement && !formats.has("arcade-sd-theme-" + version)) {
        throw failure(requirement[1]);
      }
      if (!formats.has("arcade-sd-theme-1") &&
          !(theme === "aurora" && formats.has("arcade-sd-pet-1"))) throw failure("PET_UPDATE");
      let bytes;
      try {
        const response = await fetch("./pet-packs/" + theme + "-v1.bin");
        if (response.ok) bytes = new Uint8Array(await response.arrayBuffer());
      } catch { /* Report missing or unreadable assets below. */ }
      if (bytes?.length !== 138) throw failure("PET_PACKAGE");
      const payload = Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
      report("正在檢查記憶卡並安裝「" + title + "」…");
      await serial.command("PETINSTALL", payload);
      report("「" + title + "」已啟用，可在裝置「設定」確認。");
    }, true, report);
  });
}

connectButton.addEventListener("click", () => {
  if (connection) {
    run(async () => {
      await disconnect();
      show("已中斷連線。已加裝的遊戲會留在裝置上。");
    });
  } else {
    run(async () => show("裝置已連線。選擇遊戲即可安裝。"), true);
  }
});

document.addEventListener("usb-request-connect", () => {
  if (!connection && !busy) {
    run(async () => show("裝置已連線。選擇遊戲即可安裝。"), true);
  }
});

document.addEventListener("usb-request-disconnect", () => {
  if (connection && !busy) {
    run(async () => {
      await disconnect();
      show("已中斷連線。已加裝的遊戲會留在裝置上。");
    });
  }
});

function installFromStore(game, feedback) {
  const current = installed.find(item => item.id === game.id);
  if (current && current.revision >= game.revision) return;
  const report = actionFeedback(feedback);
  run(async serial => {
    let data;
    try {
      const response = await fetch(game.package);
      if (response.ok) data = await response.json();
    } catch { /* Report missing or unreadable assets below. */ }
    if (!data) throw failure("FILE");
    if (data.id !== game.id || data.revision !== game.revision) throw failure("PACKAGE");
    const existing = installed.find(item => item.id === game.id);
    if (existing && existing.revision >= game.revision) {
      report("裝置已安裝「" + game.title + "」。");
      return;
    }
    await install(serial, data, report);
  }, true, report);
}

fileInput.addEventListener("change", () => {
  const file = fileInput.files[0];
  fileInput.value = "";
  if (!file) return;
  run(async serial => {
    if (!file.name.endsWith(".arcade.json") || file.size > 8192) throw failure("FILE");
    let data;
    try { data = JSON.parse(await file.text()); } catch { throw failure("FILE"); }
    await install(serial, data);
  });
});

if (!supported) {
  show("請用電腦版 Chrome 或 Edge 開啟此頁，再透過 USB 管理遊戲。");
  petStatus.textContent = "請用電腦版 Chrome 或 Edge 開啟此頁，再透過 USB 安裝桌布。";
}
draw();
