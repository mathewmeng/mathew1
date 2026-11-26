# 圓屏遊戲商店

適用於 Waveshare ESP32-S3-Touch-AMOLED-1.75。網站直接供應 `dist/` 的靜態檔案。本機預覽使用 `node preview.mjs`。

## 上架遊戲包

1. 準備圓屏遊戲系統相容的 `.arcade.json`，在裝置確認可安裝、可遊玩，再提交預覽與授權資料。格式範例見 `dist/game-packs/starlight-match.arcade.json`。
2. 把遊戲包放進 `dist/game-packs/`，在 `dist/store-games.js` 新增條目。條目的 `id` 與 `revision` 必須和遊戲包一致。
3. 系統內建項目只填名稱、簡介及畫面，省略 `package` 和 `revision`。
4. 用電腦版 Chrome 或 Edge 測試搜尋、詳情頁、USB 安裝、關閉再連線後的已安裝狀態，以及「我的遊戲」中的移除功能。

安裝和移除使用系統的 `ARCADE/1` Web Serial 協定。公開商店只呈現系統內建項目與可以加裝的遊戲包。把遊戲包放進商店不會改寫系統韌體。

## 維護系統安裝器

家庭留言的公開引導在 `dist/family-mail.html`。刷寫器共用現有 esptool-js，確認 16 MB Flash、相容的分割表及 app0 啟動資料後，只寫入 app0 並校驗映像。Discord 查詢在瀏覽器直接呼叫官方 API，配對資料經 Web Serial 寫入。

系統安裝使用 `dist/firmware/arcade-os/2.11.0/manifest.json`。清單的四個刷寫區段避開相容的 NVS 存檔分割區。推出新版本時，從 `amoled-firmware` 完成建置，加入四段韌體、manifest、校驗表、原始碼與授權，並更新 `dist/app.js` 和 `dist/index.html` 的系統連結。寵物桌布的一鍵安裝使用 `dist/pet-packs/` 中對應的二進位檔。

使用 PowerShell 7、Node.js、npm、Git 和 tar 執行 `./tools/build-esp-web-tools.ps1`，可從固定的 ESP Web Tools 版本和 `dist/vendor/esp-web-tools/10.4.0-zh-tw/zh-tw.patch` 重建繁體中文安裝器。若環境以 Node.js 呼叫 npm CLI，可將 npm-cli.js 的絕對路徑傳給 `-NpmCli`。
