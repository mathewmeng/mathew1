# 免終端機！把「苔芽換裝基地＋圓屏商店」發佈到 GitHub Pages（免費 HTTPS）

這份專案已經幫你把 `.gitignore`、`.nojekyll` 與自動部署設定 `.github/workflows/deploy-pages.yml` 都準備好了。  
你只需要用 **GitHub Desktop**（圖形化介面，完全不用打指令），3 分鐘就能擁有永久免費的 HTTPS 網址（支援手機預覽、學生下載 STL、電腦 USB Web Serial 一鍵換配色與刷機）。

---

## 第一次上架步驟（只需做一次）

1. **安裝並登入 [GitHub Desktop](https://desktop.github.com/)**（登入你的 GitHub 帳號）。
2. 在 GitHub Desktop 上方選單點 **File → Add local repository...**。
3. 選擇這個專案裡的 **`amoled-arcade`** 資料夾（路徑：`...\ESP32\amoled-arcade`）→ 按 **Add repository**。
4. 在左下角填入提交訊息（例如：`升級遊戲化苔芽換裝基地`），按 **Commit to main**（或你目前的預設分支）。
5. 按上方工具列的 **Publish repository**：
   - **Repository name**：例如 `amoled-arcade` 或 `sprout-studio`
   - ⚠️ **取消勾選** `Keep this code private`（GitHub 免費帳號需要 **Public** 才能免費開 GitHub Pages）
   - 按 **Publish repository**。
6. 打開瀏覽器進入你剛剛建立的 GitHub 專案網頁：
   - 點上方分頁 **Settings** → 左側選 **Pages**
   - 在 **Build and deployment → Source** 選擇 **GitHub Actions**。
7. 點上方分頁 **Actions**，等約 30–60 秒看到綠色勾勾 ✓，網站就正式上線了！
   - 你的商店網址：`https://<你的GitHub帳號>.github.io/<專案名>/`
   - 你的苔芽換裝基地網址：`https://<你的GitHub帳號>.github.io/<專案名>/sprout-workshop/`

---

## 以後每次更新怎麼做？（只要按 2 下）

以後不管是你改了 3D STL、換了新配色，或是我幫你更新了網頁：
1. 打開 **GitHub Desktop** → 左下角點 **Commit**。
2. 點上方 **Push origin**。
3. 等約 30 秒，線上網站就會自動更新完成！

> 💡 **小提示**：如果你之後想把免費流量拉更高、台灣載入更快，也可以把同一個 GitHub Repo 連到 **Cloudflare Pages**（設定輸出目錄為 `dist`），同樣完全免費且每次 Push 自動更新。
