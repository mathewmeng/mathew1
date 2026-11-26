const imageSize = 2568224;
const imageSHA = "d8fbef59188e1ceeaa46b5843a4739c624eeea36637289e86bb2ae811ef33341";
const imageMD5 = "81a22315bab9c919f68bc2c9256582df";
const partitionMD5 = "e26072f13a22f8f614b8e8b48bd41d7a";
const bootStateMD5 = "e6327541e2dc394ca2c3b3280ac0f39f";
const appOffset = 0x10000;

export async function flashFamily(port, report) {
  report("正在下載並檢查韌體…");
  const response = await fetch("./firmware/family-mail/discord-reliable/family-mail-app.bin");
  if (!response.ok) throw Error("firmware");
  const bytes = new Uint8Array(await response.arrayBuffer());
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  const hex = Array.from(digest, byte => byte.toString(16).padStart(2, "0")).join("");
  if (bytes.length !== imageSize || hex !== imageSHA) throw Error("firmware");
  const { FamilyESPLoader, FamilyTransport } = await import("./vendor/esp-web-tools/10.4.0-zh-tw/install-dialog-ByVUc0p4.js?v=family-mail");
  const transport = new FamilyTransport(port);
  const loader = new FamilyESPLoader({ transport, baudrate: 115200, enableTracing: false });
  try {
    report("正在檢查晶片、Flash、分割表和啟動槽…");
    await loader.main();
    if (loader.chip.CHIP_NAME !== "ESP32-S3" || await loader.detectFlashSize() !== "16MB" ||
        await loader.flashMd5sum(0x8000, 0x1000) !== partitionMD5 ||
        await loader.flashMd5sum(0xe000, 0x2000) !== bootStateMD5) {
      throw Error("layout");
    }
    await loader.writeFlash({
      fileArray: [{ data: bytes, address: appOffset }],
      flashSize: "keep",
      flashMode: "keep",
      flashFreq: "keep",
      eraseAll: false,
      compress: true,
      reportProgress: (_part, written, total) => report("正在寫入家庭留言… " + Math.round(100 * written / total) + "%"),
    });
    report("正在校驗已寫入的應用程式…");
    if (await loader.flashMd5sum(appOffset, imageSize) !== imageMD5) throw Error("verify");
  } finally {
    try {
      if (loader.chip) {
        await transport.setRTS(true);
        await new Promise(resolve => setTimeout(resolve, 100));
        await loader.after();
      }
    } catch { /* A reset may re-enumerate the USB device. */ }
    await transport.disconnect().catch(() => {});
  }
}
