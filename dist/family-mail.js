import { flashFamily } from "./family-flash.js";

const get = id => document.getElementById(id);
const flashButton = get("flash-family");
const verifyButton = get("verify-discord");
const pairButton = get("pair-family");
const board = get("board");
const tokenInput = get("bot-token");
const channelInput = get("channel");
const parentOne = get("parent-one");
const parentTwo = get("parent-two");
const ssidInput = get("ssid");
const wifiInput = get("wifi-password");
const supported = isSecureContext && "serial" in navigator;
const encoder = new TextEncoder();
const snowflake = /^\d{17,20}$/;
const tokenPattern = /^[A-Za-z0-9_.-]{30,128}$/;
let busy = false;
let checkedChannel = "";

function status(id, message, problem = false) {
  const target = get(id);
  target.textContent = message;
  target.dataset.error = String(problem);
}

function draw() {
  flashButton.disabled = busy || !supported || !board.checked;
  verifyButton.disabled = busy;
  pairButton.disabled = busy || !supported || !checkedChannel;
}

function parseChannel(value) {
  const normalized = value.trim();
  if (snowflake.test(normalized)) return { channel: normalized };
  const url = new URL(normalized);
  if (url.protocol !== "https:" || !["discord.com", "www.discord.com"].includes(url.hostname)) throw Error("channel");
  const match = /^\/channels\/(\d{17,20})\/(\d{17,20})(?:\/\d{17,20})?\/?$/.exec(url.pathname);
  if (!match) throw Error("channel");
  return { server: match[1], channel: match[2] };
}

async function discord(path, token) {
  const response = await fetch("https://discord.com/api/v10" + path, {
    headers: { Authorization: "Bot " + token },
    cache: "no-store",
    credentials: "omit",
    redirect: "error",
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw Error("discord-" + response.status);
  return response.json();
}

function parents(messages) {
  const seen = new Set();
  const list = get("parent-options");
  list.replaceChildren();
  for (const { author } of messages) {
    if (!author || author.bot || !snowflake.test(author.id) || seen.has(author.id)) continue;
    seen.add(author.id);
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "checkbox";
    input.value = author.id;
    input.addEventListener("change", () => {
      const selected = [...list.querySelectorAll(":checked")];
      if (selected.length > 2) { input.checked = false; return; }
      parentOne.value = selected[0]?.value ?? "";
      parentTwo.value = selected[1]?.value ?? "";
    });
    label.append(input, document.createTextNode((author.global_name || author.username || "Discord 使用者") + " · " + author.id));
    list.append(label);
  }
  get("recent-parents").hidden = !seen.size;
  return seen.size;
}

async function withBusy(operation) {
  if (busy) return;
  busy = true;
  draw();
  try { await operation(); }
  finally { busy = false; draw(); }
}

function invalidateDiscord() {
  checkedChannel = "";
  get("parent-options").replaceChildren();
  get("recent-parents").hidden = true;
  draw();
}

const discordErrors = {
  channel: "請貼上 Discord 私人頻道或訊息連結，也可以直接輸入頻道 ID。",
  token: "請確認使用 Bot 頁的 Token。",
  "discord-401": "Discord 拒絕 Token。請在 Bot 頁確認或重設 Token，再重新貼上。",
  "discord-403": "Bot 無法存取頻道。請確認已加入伺服器，並檢查私人頻道的三項權限。",
  "discord-404": "Discord 找不到頻道。請重新複製私人頻道連結，確認 Bot 已加入同一伺服器。",
  "discord-429": "Discord 暫時限制查詢。請稍等再按一次。",
  private: "請使用伺服器內的文字頻道，並對 @everyone 明確關閉「檢視頻道」。",
  permissions: "請在該私人頻道直接新增 Bot 為成員，明確允許檢視、傳送與讀取訊息歷史。",
};

verifyButton.addEventListener("click", () => withBusy(async () => {
  invalidateDiscord();
  status("discord-status", "正在向 Discord 官方 API 檢查…");
  try {
    let target;
    try { target = parseChannel(channelInput.value); }
    catch { throw Error("channel"); }
    const token = tokenInput.value.trim();
    if (!tokenPattern.test(token)) throw Error("token");
    const bot = await discord("/users/@me", token);
    if (!bot.bot || !snowflake.test(bot.id)) throw Error("token");
    const channel = await discord("/channels/" + target.channel, token);
    const overwrites = channel.permission_overwrites || [];
    const everyone = overwrites.find(item => item.type === 0 && item.id === channel.guild_id);
    if (channel.type !== 0 || channel.id !== target.channel || !snowflake.test(channel.guild_id) ||
        (target.server && target.server !== channel.guild_id) || !(BigInt(everyone?.deny || "0") & 1024n)) {
      throw Error("private");
    }
    const botAccess = overwrites.find(item => item.type === 1 && item.id === bot.id);
    const needed = 1024n | 2048n | 65536n;
    if ((BigInt(botAccess?.allow || "0") & needed) !== needed) throw Error("permissions");
    const messages = await discord("/channels/" + target.channel + "/messages?limit=25", token);
    if (token !== tokenInput.value.trim() || target.channel !== parseChannel(channelInput.value).channel) return;
    const count = parents(messages);
    checkedChannel = target.channel;
    status("discord-status", count ? "已確認私人頻道及 Bot 權限。請勾選家長，再寫入裝置。" :
      "已確認私人頻道及 Bot 權限。還沒有家長留言，請先留言後重查，或直接輸入使用者 ID。");
  } catch (error) {
    status("discord-status", discordErrors[error.message] || "目前無法連到 Discord。請確認網路與瀏覽器後再試。", true);
  }
}));

for (const input of [tokenInput, channelInput]) input.addEventListener("input", () => {
  invalidateDiscord();
  status("discord-status", "");
});
board.addEventListener("change", draw);

flashButton.addEventListener("click", () => withBusy(async () => {
  if (!board.checked) return;
  try {
    const port = await navigator.serial.requestPort({ filters: [{ usbVendorId: 0x303a }] });
    await flashFamily(port, message => status("flash-status", message));
    status("flash-status", "韌體已寫入並校驗。裝置重啟後，請繼續設定 Discord。");
  } catch (error) {
    const messages = {
      layout: "裝置的晶片、16 MB Flash、分割表或啟動槽與預期不符。尚未寫入。請使用上方入口安裝相容的遊戲系統後再試。",
      firmware: "韌體下載或校驗失敗。請確認網路後再試。",
      verify: "寫入後校驗失敗。請重新接上 USB，重試或復原遊戲系統。",
    };
    status("flash-status", error.name === "NotFoundError" ? "尚未選擇 USB 裝置。" :
      messages[error.message] || "安裝未完成。請關閉其他 USB 視窗、重插資料線再試。", true);
  }
}));

function encode(value) {
  return btoa(String.fromCharCode(...encoder.encode(value)));
}

async function pair(port, fields) {
  await port.open({ baudRate: 115200 });
  const reader = port.readable.getReader();
  const writer = port.writable.getWriter();
  const decoder = new TextDecoder();
  let buffer = "";
  let timer;
  async function waitFor(codes) {
    for (;;) {
      const end = buffer.indexOf("\n");
      if (end >= 0) {
        const line = buffer.slice(0, end).trim();
        buffer = buffer.slice(end + 1);
        if (codes.includes(line)) return line;
      } else {
        const { done, value } = await reader.read();
        if (done) throw Error("serial");
        buffer += decoder.decode(value, { stream: true });
        if (buffer.length > 4096) buffer = buffer.slice(-1024);
      }
    }
  }
  try {
    const exchange = async () => {
      await writer.write(encoder.encode("\nFMD PING\n"));
      await waitFor(["FMD READY"]);
      await writer.write(encoder.encode("FMD SAVE " + fields.map(encode).join(",") + "\n"));
      return waitFor(["FMD SAVED", "FMD INVALID", "FMD STORAGE ERROR"]);
    };
    const deadline = new Promise((_, reject) => { timer = setTimeout(() => reject(Error("timeout")), 8500); });
    return await Promise.race([exchange(), deadline]);
  } finally {
    clearTimeout(timer);
    await reader.cancel().catch(() => {});
    reader.releaseLock();
    writer.releaseLock();
    await port.close().catch(() => {});
  }
}

pairButton.addEventListener("click", () => withBusy(async () => {
  const fields = [ssidInput.value, wifiInput.value, tokenInput.value.trim(), checkedChannel,
    parentOne.value.trim(), parentTwo.value.trim()];
  const [ssid, password, token, channel, first, second] = fields;
  const ssidLength = encoder.encode(ssid).length;
  const passLength = encoder.encode(password).length;
  if (!ssidLength || ssidLength > 32 || (passLength && (passLength < 8 || passLength > 64)) ||
      !tokenPattern.test(token) || !snowflake.test(channel) || !snowflake.test(first) ||
      (second && (!snowflake.test(second) || first === second))) {
    status("pair-status", "請確認 Wi-Fi 名稱、密碼及 1 至 2 位不同的家長 ID，再按一次寫入。", true);
    return;
  }
  try {
    const port = await navigator.serial.requestPort({ filters: [{ usbVendorId: 0x303a }] });
    status("pair-status", "正在等候裝置進入設定並寫入…");
    const reply = await pair(port, fields);
    if (reply === "FMD INVALID") throw Error("invalid");
    if (reply === "FMD STORAGE ERROR") throw Error("storage");
    tokenInput.value = wifiInput.value = "";
    invalidateDiscord();
    status("pair-status", "配對資料已儲存，裝置即將重啟。請在 Discord 留一則訊息測試收件。");
  } catch (error) {
    const messages = {
      invalid: "裝置拒絕資料。請檢查 Wi-Fi 名稱、密碼和家長 ID。",
      storage: "裝置無法儲存設定。請重新啟動裝置再試。",
      timeout: "裝置未回覆。請關閉刷寫視窗，長按裝置 BOOT 約 2 秒，再按一次寫入。",
    };
    status("pair-status", error.name === "NotFoundError" ? "尚未選擇 USB 裝置。" :
      messages[error.message] || "USB 連線未完成。請關閉占用裝置的視窗並重插資料線。", true);
  }
}));

window.addEventListener("pagehide", () => {
  tokenInput.value = wifiInput.value = "";
  invalidateDiscord();
});
draw();
