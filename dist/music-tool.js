(() => {
  const input = document.getElementById("music-file-input");
  const convertBtn = document.getElementById("music-convert-btn");
  const statusEl = document.getElementById("music-convert-status");
  const previewEl = document.getElementById("music-preview");
  const maxSecInput = document.getElementById("music-max-sec");
  if (!input || !convertBtn || !statusEl) return;

  const setStatus = (msg, ok = false) => {
    statusEl.textContent = msg;
    statusEl.style.color = ok ? "#0369a1" : "";
  };

  function encodeWav16kMono(audioBuffer, maxSeconds) {
    const targetRate = 16000;
    const ch0 = audioBuffer.getChannelData(0);
    const ch1 = audioBuffer.numberOfChannels > 1 ? audioBuffer.getChannelData(1) : null;
    const srcRate = audioBuffer.sampleRate;
    const srcDur = Math.min(audioBuffer.duration, maxSeconds);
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
    view.setUint16(20, 1, true); // PCM
    view.setUint16(22, 1, true); // mono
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
    return new Blob([buffer], { type: "audio/wav" });
  }

  let lastUrl = null;
  input.addEventListener("change", () => {
    const file = input.files?.[0];
    convertBtn.disabled = !file;
    if (file) {
      if (lastUrl) URL.revokeObjectURL(lastUrl);
      lastUrl = URL.createObjectURL(file);
      if (previewEl) {
        previewEl.src = lastUrl;
        previewEl.hidden = false;
      }
      setStatus(`已選擇：${file.name}，按下「轉檔下載」就能存進 SD 卡 /music/ 資料夾。`);
    }
  });

  convertBtn.addEventListener("click", async () => {
    const file = input.files?.[0];
    if (!file) return;
    convertBtn.disabled = true;
    setStatus("轉檔中…");
    try {
      const maxSec = Math.max(5, Math.min(30, Number(maxSecInput?.value) || 30));
      const arr = await file.arrayBuffer();
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      const decoded = await ctx.decodeAudioData(arr);
      await ctx.close();
      const wavBlob = encodeWav16kMono(decoded, maxSec);
      const baseName = file.name.replace(/\.[^.]+$/, "").slice(0, 24) || "track";
      const dlUrl = URL.createObjectURL(wavBlob);
      const a = document.createElement("a");
      a.href = dlUrl;
      a.download = `${baseName}.wav`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(dlUrl), 4000);
      setStatus(`完成！已下載 ${baseName}.wav（${Math.round(wavBlob.size / 1024)} KB），請放進記憶卡的 /music/ 資料夾；也可以直接把 MP3 放進 /music/！`, true);
    } catch (err) {
      console.error(err);
      setStatus("無法讀取這個音檔，請換 MP3、WAV 或 M4A 試試看。");
    } finally {
      convertBtn.disabled = false;
    }
  });
})();
