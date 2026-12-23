(() => {
  const input = document.getElementById("music-file-input");
  const uploadBtn = document.getElementById("music-upload-btn");
  const convertBtn = document.getElementById("music-convert-btn");
  const listBtn = document.getElementById("music-list-btn");
  const statusEl = document.getElementById("music-convert-status");
  const previewEl = document.getElementById("music-preview");
  const maxSecInput = document.getElementById("music-max-sec");
  const progressWrap = document.getElementById("music-progress-wrap");
  const progressBar = document.getElementById("music-progress-bar");
  const sdListEl = document.getElementById("music-sd-list");
  if (!input || !convertBtn || !statusEl) return;

  const serialSupported = window.isSecureContext && "serial" in navigator;
  const PREFIX = "ARCADE/1 ";
  const enc = new TextEncoder();
  const dec = new TextDecoder();

  const setStatus = (msg, tone = "normal") => {
    statusEl.textContent = msg;
    statusEl.style.color = tone === "ok" ? "#0369a1" : tone === "err" ? "#b91c1c" : "";
  };

  const setProgress = (pct, show = true) => {
    if (!progressWrap || !progressBar) return;
    progressWrap.hidden = !show;
    progressBar.style.width = `${Math.max(0, Math.min(100, pct))}%`;
  };

  function utf8ToBase64Limited(str, maxBytes = 60) {
    let bytes = enc.encode(str);
    if (bytes.length > maxBytes) {
      let len = maxBytes;
      while (len > 0 && (bytes[len] & 0xc0) === 0x80) len--;
      bytes = bytes.subarray(0, len);
    }
    return bytesToBase64(bytes);
  }

  function base64ToUtf8(b64) {
    try {
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return dec.decode(bytes);
    } catch {
      return "";
    }
  }

  function safeDeviceFileName(origName, ext = "wav") {
    const stem = origName.replace(/\.[^.]+$/, "").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 24);
    if (stem.length >= 2) return `${stem}.${ext}`;
    return `song-${String(Date.now()).slice(-5)}.${ext}`;
  }

  function bytesToBase64(bytes) {
    let bin = "";
    const step = 0x800;
    for (let i = 0; i < bytes.length; i += step) {
      bin += String.fromCharCode(...bytes.subarray(i, Math.min(i + step, bytes.length)));
    }
    return btoa(bin);
  }

  async function encodeWav16kBytes(file, maxSec) {
    const targetRate = 16000;
    const arr = await file.arrayBuffer();
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const ctx = new AudioCtx();
    const audioBuffer = await ctx.decodeAudioData(arr);
    await ctx.close();

    const ch0 = audioBuffer.getChannelData(0);
    const ch1 = audioBuffer.numberOfChannels > 1 ? audioBuffer.getChannelData(1) : null;
    const srcRate = audioBuffer.sampleRate;
    const srcDur = Math.min(audioBuffer.duration, maxSec);
    const outLen = Math.max(1, Math.floor(srcDur * targetRate));
    const buffer = new ArrayBuffer(44 + outLen * 2);
    const view = new DataView(buffer);

    const writeStr = (off, s) => {
      for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i));
    };
    writeStr(0, "RIFF");
    view.setUint32(4, 36 + outLen * 2, true);
    writeStr(8, "WAVE");
    writeStr(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, targetRate, true);
    view.setUint32(28, targetRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, "data");
    view.setUint32(40, outLen * 2, true);

    const step = srcRate / targetRate;
    let peak = 0.001;
    const mixed = new Float32Array(outLen);
    for (let i = 0; i < outLen; i++) {
      const pos = i * step;
      const idx = Math.floor(pos);
      const frac = pos - idx;
      const s0 = ch1 ? 0.5 * (ch0[idx] + ch1[idx]) : ch0[idx];
      const next = Math.min(idx + 1, ch0.length - 1);
      const s1 = ch1 ? 0.5 * (ch0[next] + ch1[next]) : ch0[next];
      const val = s0 + frac * (s1 - s0);
      mixed[i] = val;
      const a = Math.abs(val);
      if (a > peak) peak = a;
    }
    const gain = peak > 0.85 ? 0.85 / peak : 1.0;
    for (let i = 0; i < outLen; i++) {
      const s = Math.max(-1, Math.min(1, mixed[i] * gain));
      view.setInt16(44 + i * 2, Math.round(s * 32767), true);
    }
    return new Uint8Array(buffer);
  }

  async function withSerialPort(fn) {
    if (!serialSupported) throw new Error("請使用電腦版 Chrome 或 Edge（HTTPS 環境）才能透過 USB 上傳。");
    const port = await navigator.serial.requestPort({ filters: [{ usbVendorId: 0x303a }] });
    await port.open({ baudRate: 115200 });
    const reader = port.readable.getReader();
    const writer = port.writable.getWriter();
    let buf = "";

    const readLine = async (timeoutMs = 6000) => {
      const deadline = Date.now() + timeoutMs;
      while (Date.now() < deadline) {
        const nl = buf.indexOf("\n");
        if (nl >= 0) {
          const line = buf.slice(0, nl).trim();
          buf = buf.slice(nl + 1);
          if (line.startsWith(PREFIX)) return line.slice(PREFIX.length);
          continue;
        }
        const rem = Math.max(100, deadline - Date.now());
        const res = await Promise.race([
          reader.read(),
          new Promise((_, rej) => setTimeout(() => rej(new Error("裝置回應逾時，請確認已更新到新版系統。")), rem)),
        ]);
        if (res.done) throw new Error("USB 連線已中斷");
        buf += dec.decode(res.value, { stream: true });
      }
      throw new Error("裝置回應逾時");
    };

    const sendCmd = async (cmd, timeoutMs = 6000) => {
      await writer.write(enc.encode(`${PREFIX}${cmd}\n`));
      const items = [];
      while (true) {
        const line = await readLine(timeoutMs);
        if (line.startsWith("OK ")) return { ok: true, msg: line.slice(3), items };
        if (line.startsWith("ERR ")) return { ok: false, msg: line.slice(4), items };
        items.push(line);
      }
    };

    try {
      return await fn(sendCmd);
    } finally {
      try { await reader.cancel(); } catch {}
      try { reader.releaseLock(); } catch {}
      try { writer.releaseLock(); } catch {}
      try { await port.close(); } catch {}
    }
  }

  function mapErr(code) {
    if (code === "MUSIC_SD") return "找不到記憶卡，請確認記憶卡已插好。";
    if (code === "MUSIC_DIR" || code === "MUSIC_OPEN" || code === "MUSIC_WRITE") return "記憶卡寫入失敗，請檢查空間或格式（FAT32）。";
    if (code === "COMMAND") return "裝置系統版本較舊，請先到下方「系統更新」升級到 v2.81.0。";
    return `上傳錯誤：${code}`;
  }

  let lastUrl = null;
  input.addEventListener("change", () => {
    const file = input.files?.[0];
    convertBtn.disabled = !file;
    if (uploadBtn) uploadBtn.disabled = !file || !serialSupported;
    setProgress(0, false);
    if (file) {
      if (lastUrl) URL.revokeObjectURL(lastUrl);
      lastUrl = URL.createObjectURL(file);
      if (previewEl) {
        previewEl.src = lastUrl;
        previewEl.hidden = false;
      }
      setStatus(`已選擇：${file.name}。可點「轉檔並上傳到寵物機」直接寫入記憶卡。`);
    }
  });

  if (uploadBtn) {
    uploadBtn.addEventListener("click", async () => {
      const file = input.files?.[0];
      if (!file) return;
      uploadBtn.disabled = true;
      convertBtn.disabled = true;
      setProgress(2, true);
      try {
        const maxSec = Math.max(5, Math.min(30, Number(maxSecInput?.value) || 30));
        setStatus("正在本機轉檔成 16 kHz 單聲道 WAV…");
        const wavBytes = await encodeWav16kBytes(file, maxSec);
        const deviceName = safeDeviceFileName(file.name, "wav");
        const displayTitle = (file.name.replace(/\.[^.]+$/, "").trim() || deviceName.replace(/\.[^.]+$/, "")).slice(0, 20);
        const titleB64 = utf8ToBase64Limited(displayTitle, 60);
        setStatus("請在瀏覽器彈出視窗選擇寵物機（USB）…");
        await withSerialPort(async (sendCmd) => {
          const hello = await sendCmd("HELLO", 4000);
          if (!hello.ok) throw new Error(mapErr(hello.msg));
          const begin = await sendCmd(`MUSIC_BEGIN ${deviceName} ${wavBytes.length} ${titleB64}`, 6000);
          if (!begin.ok) throw new Error(mapErr(begin.msg));

          const chunkSize = 540; // 720 base64 chars -> fits safely inside 1024-byte line buffer
          let sent = 0;
          try {
            while (sent < wavBytes.length) {
              const slice = wavBytes.subarray(sent, Math.min(sent + chunkSize, wavBytes.length));
              const b64 = bytesToBase64(slice);
              const r = await sendCmd(`MUSIC_DATA ${b64}`, 6000);
              if (!r.ok) throw new Error(mapErr(r.msg));
              sent += slice.length;
              const pct = Math.round((sent / wavBytes.length) * 100);
              setProgress(pct, true);
              setStatus(`上傳記憶卡中：${pct}%（${Math.round(sent / 1024)} / ${Math.round(wavBytes.length / 1024)} KB）`);
            }
            const end = await sendCmd("MUSIC_END", 6000);
            if (!end.ok) throw new Error(mapErr(end.msg));
          } catch (err) {
            try { await sendCmd("MUSIC_ABORT", 2000); } catch {}
            throw err;
          }
        });
        setProgress(100, true);
        setStatus(`上傳成功！已存入記憶卡「${displayTitle}」，打開寵物機「音樂播放」就會看到。`, "ok");
      } catch (err) {
        console.error(err);
        setProgress(0, false);
        setStatus(err?.message || "上傳失敗，請重新接上 USB 再試。", "err");
      } finally {
        uploadBtn.disabled = !input.files?.[0] || !serialSupported;
        convertBtn.disabled = !input.files?.[0];
      }
    });
  }

  convertBtn.addEventListener("click", async () => {
    const file = input.files?.[0];
    if (!file) return;
    convertBtn.disabled = true;
    setStatus("轉檔中…");
    try {
      const maxSec = Math.max(5, Math.min(30, Number(maxSecInput?.value) || 30));
      const wavBytes = await encodeWav16kBytes(file, maxSec);
      const wavBlob = new Blob([wavBytes], { type: "audio/wav" });
      const baseName = file.name.replace(/\.[^.]+$/, "").slice(0, 24) || "track";
      const dlUrl = URL.createObjectURL(wavBlob);
      const a = document.createElement("a");
      a.href = dlUrl;
      a.download = `${baseName}.wav`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(dlUrl), 4000);
      setStatus(`已下載 ${baseName}.wav（${Math.round(wavBlob.size / 1024)} KB），可手動放進記憶卡 /music/ 資料夾。`, "ok");
    } catch (err) {
      console.error(err);
      setStatus("無法讀取這個音檔，請換 MP3、WAV 或 M4A 試試看。", "err");
    } finally {
      convertBtn.disabled = false;
    }
  });

  if (listBtn && sdListEl) {
    listBtn.addEventListener("click", async () => {
      if (!serialSupported) {
        setStatus("請使用電腦版 Chrome 或 Edge 讀取記憶卡曲目。", "err");
        return;
      }
      listBtn.disabled = true;
      setStatus("正在讀取記憶卡 /music/ 曲目…");
      try {
        const tracks = await withSerialPort(async (sendCmd) => {
          const res = await sendCmd("MUSIC_LIST", 6000);
          if (!res.ok) throw new Error(mapErr(res.msg));
          return res.items
            .filter(l => l.startsWith("MUSIC "))
            .map(l => {
              const parts = l.split(/\s+/);
              const title = parts[3] ? base64ToUtf8(parts[3]) : "";
              return { name: parts[1], size: Number(parts[2]) || 0, title: title || parts[1].replace(/\.[^.]+$/, "") };
            });
        });
        sdListEl.innerHTML = "";
        if (tracks.length === 0) {
          sdListEl.hidden = true;
          setStatus("記憶卡 /music/ 目前沒有自訂曲目。", "ok");
          return;
        }
        for (const tr of tracks) {
          const li = document.createElement("li");
          li.style.cssText = "display:flex;justify-content:space-between;align-items:center;padding:0.55rem 0.9rem;border:1px solid #cbd5e1;border-radius:12px;background:#f8fafc;font-size:0.9rem;";
          const info = document.createElement("span");
          const strong = document.createElement("strong");
          strong.textContent = tr.title;
          const meta = document.createElement("span");
          meta.style.color = "#64748b";
          meta.textContent = ` (${Math.round(tr.size / 1024)} KB)`;
          info.append(strong, meta);
          li.appendChild(info);
          const del = document.createElement("button");
          del.type = "button";
          del.className = "button secondary";
          del.style.cssText = "padding:0.25rem 0.7rem;font-size:0.82rem;";
          del.textContent = "刪除";
          del.addEventListener("click", async () => {
            del.disabled = true;
            try {
              await withSerialPort(async (sendCmd) => {
                const r = await sendCmd(`MUSIC_DEL ${tr.name}`, 4000);
                if (!r.ok) throw new Error(mapErr(r.msg));
              });
              li.remove();
              setStatus(`已從記憶卡刪除「${tr.title}」`, "ok");
            } catch (e) {
              del.disabled = false;
              setStatus(e?.message || "刪除失敗", "err");
            }
          });
          li.appendChild(del);
          sdListEl.appendChild(li);
        }
        sdListEl.hidden = false;
        setStatus(`記憶卡共有 ${tracks.length} 首自訂曲目。`, "ok");
      } catch (err) {
        setStatus(err?.message || "讀取失敗", "err");
      } finally {
        listBtn.disabled = false;
      }
    });
  }
})();
