const status = document.querySelector("#support");
const activation = document.querySelector("#system-activation");
const serialSupported = window.isSecureContext && "serial" in navigator;

if (serialSupported) {
  status.textContent = "可使用 USB";
  status.dataset.ready = "true";
  try {
    await import("./vendor/esp-web-tools/10.4.0-zh-tw/install-button.js");
    const installer = document.createElement("esp-web-install-button");
    installer.manifest = new URL("./firmware/arcade-os/2.14.0/manifest.json", document.baseURI).href;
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
  status.textContent = "網頁可預覽";
  activation.textContent = "請用電腦版 Chrome 或 Edge 安裝系統。";
}
