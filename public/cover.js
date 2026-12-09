(() => {
  "use strict";
  const gallery = document.getElementById("gallery");
  const slot = document.getElementById("art-slot");
  const art = document.getElementById("scene");
  const mount = art.parentElement;
  const download = document.getElementById("save-art");
  let imageUrl;
  document.getElementById("enlarge").addEventListener("click", () => {
    slot.append(art);
    gallery.showModal();
    if (!imageUrl) art.toBlob(blob => {
      if (!blob) return;
      imageUrl = URL.createObjectURL(blob);
      download.href = imageUrl;
    }, "image/png");
  });
  gallery.addEventListener("close", () => mount.insertBefore(art, document.getElementById("enlarge")));
  document.getElementById("close-gallery").addEventListener("click", () => gallery.close());

  const label = document.getElementById("start-label");
  function updateLabel() {
    const progress = window.caseProgress?.();
    label.textContent = progress?.solved ? "Xem lại hồ sơ" : progress?.started ? "Tiếp tục điều tra" : "Mở hồ sơ";
  }
  updateLabel();
  window.addEventListener("case-progress", updateLabel);

  // Tape hiss is synthesized locally. The sound starts only after a button press.
  const button = document.getElementById("audio-toggle");
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) { button.hidden = true; return; }
  let audioContext;
  function reflectAudio() {
    const on = audioContext?.state === "running";
    button.setAttribute("aria-pressed", String(on));
    button.querySelector("span").textContent = on ? "Tắt âm thanh" : "Bật âm thanh";
  }
  button.addEventListener("click", async () => {
    button.disabled = true;
    try {
      if (!audioContext) {
        audioContext = new Audio();
        const buffer = audioContext.createBuffer(1, audioContext.sampleRate * 4, audioContext.sampleRate);
        const samples = buffer.getChannelData(0);
        let drift = 0;
        for (let i = 0; i < samples.length; i++) {
          drift = 0.94 * drift + 0.06 * (Math.random() * 2 - 1);
          samples[i] = drift * 0.10;
        }
        const noise = audioContext.createBufferSource();
        noise.buffer = buffer;
        noise.loop = true;
        noise.connect(audioContext.destination);
        noise.start();
        audioContext.onstatechange = reflectAudio;
        await audioContext.resume();
      } else if (audioContext.state === "running") await audioContext.suspend();
      else await audioContext.resume();
    } catch {
      button.hidden = true;
    } finally {
      reflectAudio();
      button.disabled = false;
    }
  });
})();
