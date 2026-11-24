# 圓屏遊戲刷寫站

適用於 Waveshare ESP32-S3-Touch-AMOLED-1.75 的繁體中文瀏覽器刷寫站。網站從 `dist/` 直接供應靜態檔案。

## 加入新遊戲

1. 編譯給目標板型的 ESP32-S3 韌體。交付由合併工具產生、從 `0x0` 刷寫的完整 `.bin`，並附版本、相容板型、刷寫位址與實機測試結果。若交付分割檔，附每個檔案的 offset。
2. 把韌體與 manifest 放在 `dist/firmware/<專案>/<版本>/`。Manifest 的 `builds` 包含 `chipFamily: "ESP32-S3"` 和 `parts`。合併檔在 `parts` 使用 `{ "path": "merged.bin", "offset": 0 }`。若韌體放在外站，manifest 與各個韌體檔須允許本站跨來源讀取。
3. 在 `dist/catalog.json` 新增項目。站內刷寫用 `mode: "direct"` 和 `manifest`。目錄中的 `manifest` 路徑相對於 `dist/index.html`。需要另外上傳素材或有專屬安裝流程的項目可使用 `mode: "external"` 和 `installer`。
4. 更新部署前，在電腦版 Chrome 或 Edge 開啟 HTTPS 網址並使用實機確認刷寫、開機及遊戲操作。本機測試可使用 `node preview.mjs` 開啟 http://localhost:4173。

本機檔案入口檢查 ESP32-S3 的映像標頭與 Flash 容量。使用者需確認完整映像的位址和適用板型，晶片標頭無法辨識螢幕、觸控與其他板載元件。刷寫由 ESP Web Tools 經 Web Serial 執行。
## 維護繁體中文刷寫元件

使用 PowerShell 7、Node.js、npm、Git 和 tar 執行 `./tools/build-esp-web-tools.ps1`。建置會下載固定版本的 ESP Web Tools 原始碼，套用 `dist/vendor/esp-web-tools/10.4.0-zh-tw/zh-tw.patch`，並重新產生網站使用的 JavaScript 與授權檔案。若環境以 Node.js 呼叫 npm CLI，可將 npm-cli.js 的絕對路徑傳給 `-NpmCli`。

## 圓屏遊戲系統

首頁的「安裝系統」使用 `dist/firmware/arcade-os/2.2.0/manifest.json`。此清單使用四段韌體，刷寫時略過相容的 NVS 存檔分割區。系統韌體更新時要同步更新清單路徑、預覽圖與原始碼連結，舊目錄可供下載。重新編譯與製作遊戲包見 `amoled-firmware/README.md`。

「加裝與管理遊戲」使用 Web Serial 和韌體的 `ARCADE/1` 協定，不會切換到刷寫模式。範例遊戲包在 `dist/game-packs/starlight-match.arcade.json`，也可載入本機的相容 `.arcade.json`。
