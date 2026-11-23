const connectButton = document.querySelector("#game-connect");
const status = document.querySelector("#game-status");
const available = document.querySelector("#game-available");
const installedList = document.querySelector("#game-installed");
const fileInput = document.querySelector("#game-package");
const count = document.querySelector("#game-count");
const prefix = "ARCADE/1 ";
const supported = window.isSecureContext && "serial" in navigator;
const encoder = new TextEncoder();
const decoder = new TextDecoder("utf-8", { fatal: true });
const errors = {
  STORAGE: "無法使用裝置的遊戲儲存空間。請重新啟動裝置後再試。",
  PACKAGE: "裝置無法讀取這個遊戲包。請確認遊戲包格式。",
  VERSION: "裝置上已有相同或更新的版本。",
  FULL: "額外遊戲已達上限。請先移除一款遊戲。",
  COMMAND: "裝置不支援這項操作。請確認使用相容的圓屏遊戲系統。",
  TIMEOUT: "裝置沒有回應。請確認已安裝圓屏遊戲系統、回到裝置主畫面，再重新連線。",
  CONNECTION: "USB 連線中斷。請重新接上裝置。",
  FILE: "無法開啟遊戲包。請確認選擇有效的 .arcade.json 檔案。",
};
let connection = null;
let installed = [];
let capacity = 0;
let busy = false;

function failure(code) {
  const error = new Error(code);
  error.code = code;
  return error;
}

function show(message, problem = false) {
  status.textContent = message;
  status.dataset.error = String(problem);
}

function validate(data) {
  if (!data || data.format !== "arcade-match-1" ||
      typeof data.id !== "string" || !/^[a-z][a-z0-9-]{0,15}$/.test(data.id) ||
      typeof data.title !== "string" || !/^[\x20-\x7e\u0800-\ud7ff\ue000-\ufffd]{1,12}$/.test(data.title) ||
      data.title.trim() !== data.title || encoder.encode(data.title).length > 24 ||
      !Number.isInteger(data.revision) || data.revision < 1 || data.revision > 65535 ||
      typeof data.accent !== "string" || !/^[0-9a-f]{4}$/.test(data.accent) ||
      !Array.isArray(data.symbols) || ![4, 6, 8].includes(data.symbols.length) ||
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
  return [game.id, game.revision, game.accent, game.symbols.join(""), name].join(" ");
}

function fromWire(body) {
  const parts = body.split(" ");
  if (parts.length !== 5 || !/^(?:[0-9a-f]{2}){1,24}$/.test(parts[4])) throw failure("PACKAGE");
  const [id, revision, accent, symbols, name] = parts;
  const title = decoder.decode(Uint8Array.from(name.match(/../g), byte => Number.parseInt(byte, 16)));
  return validate({ format: "arcade-match-1", id, revision: Number(revision), accent,
    symbols: [...symbols].map(Number), title });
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
        timer: setTimeout(() => this.settle(failure("TIMEOUT")), 3000),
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

function draw() {
  connectButton.textContent = connection ? "中斷連線" : "連線管理遊戲";
  connectButton.disabled = busy || !supported;
  fileInput.disabled = busy || !connection;
  available.disabled = busy || !connection;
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

async function install(serial, game) {
  const pack = validate(game);
  await serial.command("INSTALL", toWire(pack));
  await refresh(serial);
  show("已將「" + pack.title + "」傳到裝置。在「我的遊戲」向左滑或點右箭頭，即可找到加裝的遊戲。");
}

async function disconnect() {
  const old = connection;
  connection = null;
  installed = [];
  capacity = 0;
  if (old) await old.close();
}

async function run(action) {
  if (busy || !connection) return;
  busy = true;
  draw();
  show("正在和裝置同步…");
  try {
    await action(connection);
  } catch (error) {
    if (error.code === "CONNECTION" || error.code === "TIMEOUT") await disconnect();
    show(errors[error.code] || errors.CONNECTION, true);
  } finally {
    busy = false;
    draw();
  }
}

connectButton.addEventListener("click", async () => {
  if (!supported || busy) return;
  busy = true;
  draw();
  try {
    if (connection) {
      await disconnect();
      show("已中斷連線。已加裝的遊戲會留在裝置上。");
    } else {
      const port = await navigator.serial.requestPort({ filters: [{ usbVendorId: 0x303a }] });
      show("正在確認裝置上的遊戲系統…");
      const serial = new GameConnection(port, async dropped => {
        if (dropped !== connection) return;
        await disconnect();
        show(errors.CONNECTION, true);
        draw();
      });
      connection = serial;
      await serial.open();
      const [limit] = await serial.command("HELLO");
      capacity = Number(limit);
      if (!Number.isInteger(capacity) || capacity < 1 || capacity > 32) throw failure("COMMAND");
      await refresh(serial);
      show("裝置已連線。選擇遊戲即可安裝。");
    }
  } catch (error) {
    await disconnect();
    if (error.name === "NotFoundError") show("尚未選擇序列埠。");
    else show(errors[error.code] || "無法開啟序列埠。請關閉其他刷寫工具或序列終端機後再試。", true);
  } finally {
    busy = false;
    draw();
  }
});

available.addEventListener("click", () => run(async serial => {
  const response = await fetch(available.dataset.packagePath);
  if (!response.ok) throw failure("FILE");
  let data;
  try { data = await response.json(); } catch { throw failure("FILE"); }
  if (data.id !== available.dataset.packageId) throw failure("PACKAGE");
  await install(serial, data);
}));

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

if (!supported) show("請用電腦版 Chrome 或 Edge 開啟此頁，再透過 USB 管理遊戲。");
draw();