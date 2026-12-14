const themeRequests = new Map();

export function readColorAsset(color) {
  if (!themeRequests.has(color)) {
    themeRequests.set(color, fetch(`./assets/sprout-${color}-v1.bin`).then(async response => {
      if (!response.ok) throw Error("ASSET");
      const bytes = new Uint8Array(await response.arrayBuffer());
      if (bytes.length !== 138 || new TextDecoder().decode(bytes.subarray(0, 4)) !== "PET1") throw Error("ASSET");
      return bytes;
    }).catch(() => {
      themeRequests.delete(color);
      throw Error("ASSET");
    }));
  }
  return themeRequests.get(color);
}

export async function installColor(color) {
  const port = await navigator.serial.requestPort({ filters: [{ usbVendorId: 0x303a }] });
  const bytes = await readColorAsset(color);
  await port.open({ baudRate: 115200 });
  const reader = port.readable.getReader();
  const writer = port.writable.getWriter();
  const decode = new TextDecoder();
  let buffer = "";
  async function command(verb, payload = "") {
    let timer;
    try {
      return await Promise.race([
        (async () => {
          await writer.write(new TextEncoder().encode(`\nARCADE/1 ${verb}${payload ? " " + payload : ""}\n`));
          for (;;) {
            const end = buffer.indexOf("\n");
            if (end < 0) {
              const { done, value } = await reader.read();
              if (done) throw Error("USB");
              buffer = (buffer + decode.decode(value, { stream: true })).slice(-4096);
              continue;
            }
            const line = buffer.slice(0, end).trimEnd();
            buffer = buffer.slice(end + 1);
            if (line.startsWith("ARCADE/1 ERR ")) throw Error(line.slice(13));
            const prefix = "ARCADE/1 OK " + verb;
            if (line === prefix || line.startsWith(prefix + " ")) return line.slice(prefix.length).trim().split(" ");
          }
        })(),
        new Promise((_, reject) => { timer = setTimeout(() => reject(Error("TIMEOUT")), verb === "PETINSTALL" ? 12000 : 3000); }),
      ]);
    } finally {
      clearTimeout(timer);
    }
  }
  try {
    const formats = await command("FORMATS");
    if (!formats.includes("arcade-sd-theme-1")) throw Error("UPDATE");
    await command("PETINSTALL", Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join(""));
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
    writer.releaseLock();
    await port.close().catch(() => {});
  }
}
