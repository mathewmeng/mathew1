# ESP Web Tools 繁體中文安裝器

此目錄是 ESPHome 維護的 ESP Web Tools 10.4.0 的修改版。使用 Apache 2.0 授權，完整條款見 LICENSE.txt。各相依元件的授權在 licenses/。

- [上游原始碼與建置設定](https://github.com/esphome/esp-web-tools/tree/fab2ba48253d19fd29a15af57bec771d34978b62)
- [本站的繁體中文原始碼修補檔](./zh-tw.patch)

修補檔翻譯安裝器、序列終端機、驅動程式指引與 Wi-Fi 設定。硬體型號、第三方名稱、裝置輸出的原始序列埠記錄與瀏覽器的原生視窗由其提供者決定。安裝器仍使用上游的刷寫程式與通訊元件。

家庭留言安裝器只寫入 app0，透過 `install-dialog-ByVUc0p4.js` 最後一行的 `FamilyESPLoader` 和 `FamilyTransport` 匯出共用上述刷寫程式。若更換上游版本，需確認其匯出名稱，並重新驗證分割表檢查與寫入範圍。
