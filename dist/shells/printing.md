# 圓屏口袋寵物機｜X-MAKER JOY AI 3D 外殼列印與裝配指南

本指南適用於 **X-MAKER JOY AI（120×120×120 mm）** 列印平台，使用同一組電子核心與三孔托盤，即可免螺絲快速切換「桌座外殼」與「包包掛件外殼」。

## 1. 印件清單與 X-MAKER JOY AI 尺寸核對

- 桌座外殼（`pocket-desktop-shell.zip`，共 6 件）：`tray_three_socket_v1.stl`、`sprout_desktop_rear.stl`、`sprout_desktop_pedestal.stl`、`sprout_common_front.stl`、`sprout_common_face.stl`、`sprout_safety_key.stl`
- 包包掛件（`pocket-bag-shell.zip`，共 5 件）：`tray_three_socket_v1.stl`、`sprout_pendant_rear.stl`、`sprout_common_front.stl`、`sprout_common_face.stl`、`sprout_safety_key.stl`
- 注意：檔名含 `*_assembly.stl` 者為裝配座標參考檔，請勿直接送印。

| 檔名 | 原始 XYZ (mm) | X-MAKER JOY AI (120×120×120 mm) 擺放建議 |
|---|---:|---|
| `tray_three_socket_v1.stl` | 56.6 × 58.2 × 19.0 | 100% 原比例平放 |
| `sprout_desktop_rear.stl` | 90.0 × 117.7 × 38.2 | 維持原落床面，沿 Z 軸**旋轉 45°**（佔床約 112.5 × 112.5 mm） |
| `sprout_desktop_pedestal.stl` | 90.0 × 66.0 × 7.0 | 100% 原比例平放 |
| `sprout_pendant_rear.stl` | 90.0 × 119.0 × 32.2 | 維持原落床面，沿 Z 軸**旋轉 45°**（佔床約 105.5 × 105.5 mm） |
| `sprout_common_front.stl` | 88.9 × 89.4 × 13.0 | 正面朝下，100% 原比例平放 |
| `sprout_common_face.stl` | 83.4 × 83.4 × 4.1 | 正面朝下，100% 原比例平放 |
| `sprout_safety_key.stl` | 15.0 × 8.0 × 15.0 | 寬頭朝下，建議多印 1 支備用 |

## 2. X-MAKER JOY AI 四步驟列印流程

1. **下載並解壓縮**：依需求下載桌座或包包掛件 ZIP 檔並解壓出 `.stl` 分件。
2. **匯入切片軟體**：開啟 **X-MAKER App（Create → Import STL）** 或 **X-PRINT**，選擇機型為 **X-MAKER JOY AI**，逐件匯入 `.stl`，確認單位為 **mm**、比例保持 **100% 切勿縮放**。
3. **後殼 45° 擺放與參數設定**：
   - 後殼件保持底面貼床，沿 Z 軸旋轉 **45°** 斜放於 120×120 mm 平台中央，確保裙邊與支撐皆在可列印區內。
   - 推薦耗材：1.75 mm PLA（單色機可依「主殼／飾面」分批換色列印，例如霧面白、靛藍、蜜桃粉、曜石黑）。
   - 推薦切片參數：噴嘴 0.4 mm、層高 0.16–0.20 mm、外壁 4 道、頂底 4–5 層、填充 15–20%，僅於必要懸空處啟用可拆支撐。
4. **免螺絲組裝**：
   - 清除支撐與毛邊，確認 USB-C 開口（22×15 mm）與側按鍵開口順暢。
   - 將圓屏口袋主機放入三孔托盤（自然落座，勿強壓螢幕），再放入後殼。
   - 對齊前框單刻線與後殼雙刻線，平直推入後**逆時針旋轉約 20°** 鎖定，最後插入防轉定位銷即可。
   - 若為包包掛件，建議用細繩將防轉定位銷繫回上方 6 mm 主吊環以防遺失。
