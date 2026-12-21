const statusBtn = document.querySelector("#support");
const statusLabel = document.querySelector("#support-label");
const usbControl = document.querySelector("#usb-control");
const popover = document.querySelector("#usb-popover");
const popBadge = document.querySelector("#usb-pop-badge");
const popTitle = document.querySelector("#usb-pop-title");
const popDesc = document.querySelector("#usb-pop-desc");
const popMeta = document.querySelector("#usb-pop-meta");
const popFeedback = document.querySelector("#usb-pop-feedback");
const popConnect = document.querySelector("#usb-pop-connect");
const popLinks = document.querySelector("#usb-pop-links");
const popTip = document.querySelector("#usb-pop-tip");
const popClose = document.querySelector("#usb-pop-close");
const activation = document.querySelector("#system-activation");
const serialSupported = window.isSecureContext && "serial" in navigator;

let deviceState = {
  connected: false,
  busy: false,
  installedCount: 0,
  capacity: 0,
};
let detectedPorts = 0;
let lastFeedback = "";

function setPopoverOpen(open) {
  if (!popover || !statusBtn) return;
  popover.hidden = !open;
  statusBtn.setAttribute("aria-expanded", String(open));
}

function renderUsbUi() {
  if (!statusBtn || !statusLabel) return;

  if (!serialSupported) {
    statusBtn.dataset.state = "unsupported";
    statusLabel.textContent = "僅供預覽";
    if (popBadge) popBadge.textContent = "預覽模式";
    if (popTitle) popTitle.textContent = "目前瀏覽器不支援 USB 連線";
    if (popDesc) popDesc.textContent = "你可以先在這裡試玩互動寵物與瀏覽 3D 外殼；要幫主機換裝或更新系統時，請用電腦版 Chrome 或 Edge 開啟本頁。";
    if (popMeta) popMeta.hidden = true;
    if (popConnect) popConnect.hidden = true;
    if (popLinks) popLinks.innerHTML = `<a href="#pet-pack" data-usb-close>先逛逛 15 款首頁寵物 →</a>`;
    if (popTip) {
      popTip.hidden = false;
      popTip.textContent = "💡 電腦版 Chrome / Edge 接上 USB-C 就能一鍵連線。";
    }
    return;
  }

  if (deviceState.busy && !deviceState.connected) {
    statusBtn.dataset.state = "connecting";
    statusLabel.textContent = "連線同步中…";
    if (popBadge) popBadge.textContent = "連線中";
    if (popTitle) popTitle.textContent = "正在喚醒圓屏寵物機…";
    if (popDesc) popDesc.textContent = "請在瀏覽器彈出的視窗中選擇你的圓屏主機，馬上就連好囉！";
    if (popMeta) popMeta.hidden = true;
    if (popConnect) {
      popConnect.hidden = false;
      popConnect.disabled = true;
      popConnect.className = "button primary usb-pop-btn";
      popConnect.textContent = "連線中…";
    }
    if (popTip) popTip.hidden = true;
  } else if (deviceState.connected) {
    statusBtn.dataset.state = "connected";
    statusLabel.textContent = "主機已連線";
    if (popBadge) popBadge.textContent = "已連線";
    if (popTitle) popTitle.textContent = "圓屏寵物機已就緒！";
    if (popDesc) popDesc.textContent = "現在可以直接在網頁點選任何寵物或小遊戲，一鍵傳送到主機。";
    if (popMeta) {
      popMeta.hidden = false;
      const capText = deviceState.capacity > 0
        ? `已加裝 ${deviceState.installedCount} / ${deviceState.capacity} 款遊戲`
        : "USB 雙向同步正常";
      popMeta.innerHTML = `<span>✦ ${capText}</span>`;
    }
    if (popConnect) {
      popConnect.hidden = false;
      popConnect.disabled = deviceState.busy;
      popConnect.className = "button secondary usb-pop-btn";
      popConnect.textContent = deviceState.busy ? "同步中…" : "中斷 USB 連線";
    }
    if (popLinks) {
      popLinks.innerHTML = `
        <a href="#pet-pack" data-usb-close>換隻首頁寵物 →</a>
        <a href="#my-games" data-usb-close>管理已加裝遊戲 →</a>
      `;
    }
    if (popTip) {
      popTip.hidden = false;
      popTip.textContent = "💡 要更新系統韌體時，請先按上方「中斷 USB 連線」。";
    }
  } else if (detectedPorts > 0) {
    statusBtn.dataset.state = "detected";
    statusLabel.textContent = "偵測到主機";
    if (popBadge) popBadge.textContent = "已插上 USB";
    if (popTitle) popTitle.textContent = "偵測到你的圓屏寵物機！";
    if (popDesc) popDesc.textContent = "主機已經插在電腦上囉，按一下下方按鈕就能立即連線換裝寵物與小遊戲。";
    if (popMeta) popMeta.hidden = true;
    if (popConnect) {
      popConnect.hidden = false;
      popConnect.disabled = false;
      popConnect.className = "button primary usb-pop-btn";
      popConnect.textContent = "立即連線主機";
    }
    if (popLinks) {
      popLinks.innerHTML = `<a href="#system" data-usb-close>第一次使用？前往安裝系統 →</a>`;
    }
    if (popTip) {
      popTip.hidden = false;
      popTip.textContent = "💡 連線前請確認主機已開機並停留在桌面或選單畫面。";
    }
  } else {
    statusBtn.dataset.state = "disconnected";
    statusLabel.textContent = "未連接主機";
    if (popBadge) popBadge.textContent = "未連接";
    if (popTitle) popTitle.textContent = "還沒連上圓屏寵物機喔";
    if (popDesc) popDesc.textContent = "用 USB-C 資料線把圓屏主機接到電腦，就可以一鍵換裝寵物、加裝小遊戲！";
    if (popMeta) popMeta.hidden = true;
    if (popConnect) {
      popConnect.hidden = false;
      popConnect.disabled = false;
      popConnect.className = "button primary usb-pop-btn";
      popConnect.textContent = "立即連線主機";
    }
    if (popLinks) {
      popLinks.innerHTML = `<a href="#system" data-usb-close>第一次使用？前往安裝系統 →</a>`;
    }
    if (popTip) {
      popTip.hidden = false;
      popTip.textContent = "💡 找不到主機時，請確認使用的是「可傳輸資料」的 USB-C 線。";
    }
  }

  if (popFeedback) {
    popFeedback.textContent = lastFeedback;
    popFeedback.hidden = !lastFeedback;
  }
}

async function scanAuthorizedPorts() {
  if (!serialSupported || typeof navigator.serial.getPorts !== "function") return;
  try {
    const ports = await navigator.serial.getPorts();
    const matching = ports.filter(port => {
      const info = port.getInfo?.();
      return !info?.usbVendorId || info.usbVendorId === 0x303a;
    });
    detectedPorts = matching.length;
    renderUsbUi();
  } catch {
    // Ignore permission or browser quirks.
  }
}

statusBtn?.addEventListener("click", () => {
  const willOpen = popover?.hidden ?? true;
  if (willOpen) {
    lastFeedback = "";
    scanAuthorizedPorts();
  }
  setPopoverOpen(willOpen);
});

popClose?.addEventListener("click", () => setPopoverOpen(false));

popConnect?.addEventListener("click", () => {
  lastFeedback = "";
  renderUsbUi();
  if (deviceState.connected) {
    document.dispatchEvent(new Event("usb-request-disconnect"));
  } else {
    document.dispatchEvent(new Event("usb-request-connect"));
  }
});

popover?.addEventListener("click", event => {
  if (event.target.closest("[data-usb-close]")) {
    setPopoverOpen(false);
  }
});

document.addEventListener("click", event => {
  if (!popover || popover.hidden) return;
  if (!usbControl?.contains(event.target)) setPopoverOpen(false);
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape" && popover && !popover.hidden) {
    setPopoverOpen(false);
    statusBtn?.focus();
  }
});

document.addEventListener("game-device-state", event => {
  if (event.detail) {
    deviceState = { ...deviceState, ...event.detail };
    if (deviceState.connected) lastFeedback = "";
  }
  renderUsbUi();
});

document.addEventListener("game-device-error", event => {
  const msg = event.detail?.message;
  if (msg) {
    lastFeedback = msg;
    renderUsbUi();
  }
});

if (serialSupported) {
  navigator.serial.addEventListener?.("connect", () => {
    lastFeedback = "";
    scanAuthorizedPorts();
  });
  navigator.serial.addEventListener?.("disconnect", () => {
    scanAuthorizedPorts();
  });
  scanAuthorizedPorts();
  renderUsbUi();

  try {
    await import("./vendor/esp-web-tools/10.4.0-zh-tw/install-button.js");
    const installer = document.createElement("esp-web-install-button");
    installer.manifest = new URL("./firmware/arcade-os/2.60.0/manifest.json", document.baseURI).href;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "button primary";
    button.slot = "activate";
    button.textContent = "安裝或更新系統";
    const syncConnection = () => {
      button.disabled = document.documentElement.hasAttribute("data-game-device-busy");
      button.title = button.disabled ? "請先在探索遊戲區中斷裝置連線。" : "";
    };
    document.addEventListener("game-device-state", syncConnection);
    syncConnection();
    installer.append(button);
    activation.replaceChildren(installer);
  } catch {
    activation.textContent = "無法載入安裝工具，請重新整理後再試。";
  }
} else {
  renderUsbUi();
  activation.textContent = "請用電腦版 Chrome 或 Edge 安裝系統。";
}
