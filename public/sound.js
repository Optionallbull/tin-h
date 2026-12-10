/* ==========================================================================
   SOUND.JS — HỆ THỐNG ÂM THANH NOIR THUẦN WEB AUDIO API (KHÔNG TẢI MP3)
   Tự động kích hoạt ngay từ cú click/phím đầu tiên (tuân thủ Autoplay Policy),
   có bộ nén âm DynamicsCompressor chống rè, thanh chỉnh âm lượng & nút Tắt tiếng.
   ========================================================================== */
(function (global) {
  'use strict';

  var VOL_KEY = 'hs01_audio_vol_v2';
  var MUTE_KEY = 'hs01_audio_muted_v2';

  var ctx = null;
  var masterGain = null;
  var compressor = null;
  var enabled = true;
  var unlocked = false;
  var volume = 0.85;
  var rainNode = null;
  var rainGain = null;
  var thunderTimer = null;
  var hbTimer = null;
  var roomMode = 'normal';
  var heartbeatBpm = 0;
  var lastHoverAt = 0;
  var stateListeners = [];

  try {
    var savedVol = parseFloat(localStorage.getItem(VOL_KEY));
    if (!isNaN(savedVol) && savedVol >= 0 && savedVol <= 1) volume = savedVol;
    if (localStorage.getItem(MUTE_KEY) === '1') enabled = false;
  } catch (e) {}

  function notifyListeners() {
    for (var i = 0; i < stateListeners.length; i++) {
      try { stateListeners[i]({ enabled: enabled, unlocked: unlocked, volume: volume }); } catch (e) {}
    }
  }

  function ensureCtx() {
    if (ctx) return ctx;
    var AudioCtx = global.AudioContext || global.webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();
    compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.knee.value = 18;
    compressor.ratio.value = 6;
    compressor.attack.value = 0.004;
    compressor.release.value = 0.16;

    masterGain = ctx.createGain();
    masterGain.gain.value = enabled ? volume : 0;
    masterGain.connect(compressor);
    compressor.connect(ctx.destination);
    return ctx;
  }

  function withAudio(fn) {
    if (!enabled) return;
    var ac = ensureCtx();
    if (!ac) return;
    if (ac.state === 'suspended') {
      try {
        var p = ac.resume();
        if (p && typeof p.then === 'function') {
          p.then(function () {
            unlocked = true;
            fn(ac);
            notifyListeners();
          }).catch(function () {});
          return;
        }
      } catch (e) {}
    }
    unlocked = true;
    fn(ac);
  }

  function makeNoiseBuffer(ac, seconds, pink) {
    var size = Math.max(128, Math.floor(ac.sampleRate * seconds));
    var buf = ac.createBuffer(1, size, ac.sampleRate);
    var out = buf.getChannelData(0);
    var b0 = 0, b1 = 0, b2 = 0;
    for (var i = 0; i < size; i++) {
      var w = Math.random() * 2 - 1;
      if (pink) {
        b0 = 0.997 * b0 + w * 0.034;
        b1 = 0.985 * b1 + w * 0.038;
        b2 = 0.950 * b2 + w * 0.055;
        out[i] = (b0 + b1 + b2 + w * 0.025) * 0.36;
      } else {
        out[i] = w;
      }
    }
    return buf;
  }

  function playThunder() {
    withAudio(function (ac) {
      var now = ac.currentTime;
      var src = ac.createBufferSource();
      src.buffer = makeNoiseBuffer(ac, 3.0, true);
      var lp = ac.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(175, now);
      lp.frequency.exponentialRampToValueAtTime(44, now + 2.8);
      var g = ac.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.24, now + 0.35);
      g.gain.exponentialRampToValueAtTime(0.001, now + 2.95);
      src.connect(lp);
      lp.connect(g);
      g.connect(masterGain);
      src.start(now);
      src.stop(now + 3.0);
    });
  }

  function scheduleThunder() {
    if (thunderTimer) clearTimeout(thunderTimer);
    if (!enabled) return;
    var delay = 22000 + Math.floor(Math.random() * 20000);
    thunderTimer = setTimeout(function () {
      if (!enabled) return;
      playThunder();
      scheduleThunder();
    }, delay);
  }

  function playHeartbeatPulse() {
    if (!enabled || roomMode !== 'interrogate' || heartbeatBpm < 60) return;
    withAudio(function (ac) {
      var now = ac.currentTime;
      var intensity = heartbeatBpm >= 120 ? 0.22 : (heartbeatBpm >= 90 ? 0.13 : 0.075);
      [0, 0.16].forEach(function (offset, idx) {
        var osc = ac.createOscillator();
        var g = ac.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(idx === 0 ? 72 : 58, now + offset);
        osc.frequency.exponentialRampToValueAtTime(32, now + offset + 0.13);
        g.gain.setValueAtTime(intensity * (idx === 0 ? 1 : 0.72), now + offset);
        g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.15);
        osc.connect(g);
        g.connect(masterGain);
        osc.start(now + offset);
        osc.stop(now + offset + 0.16);
      });
    });
  }

  function restartHeartbeat() {
    if (hbTimer) { clearInterval(hbTimer); hbTimer = null; }
    if (!enabled || roomMode !== 'interrogate' || heartbeatBpm < 60) return;
    var intervalMs = Math.max(420, Math.round(60000 / heartbeatBpm));
    hbTimer = setInterval(playHeartbeatPulse, intervalMs);
  }

  var droneOsc1 = null;
  var droneOsc2 = null;
  var droneGain = null;

  function startRain() {
    withAudio(function (ac) {
      if (rainNode) return;
      var src = ac.createBufferSource();
      src.buffer = makeNoiseBuffer(ac, 3.2, true);
      src.loop = true;

      var filter = ac.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 720;
      filter.Q.value = 0.55;

      var gain = ac.createGain();
      gain.gain.value = roomMode === 'interrogate' ? 0.075 : 0.14;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);
      src.start();
      rainNode = src;
      rainGain = gain;

      // Lớp nền kinh dị quãng 2 thứ (55Hz + 58.3Hz) cực trầm, tạo cảm giác lạnh gáy
      var o1 = ac.createOscillator();
      var o2 = ac.createOscillator();
      var lp = ac.createBiquadFilter();
      var dg = ac.createGain();
      o1.type = 'sawtooth';
      o2.type = 'triangle';
      o1.frequency.value = 55;
      o2.frequency.value = 58.27;
      lp.type = 'lowpass';
      lp.frequency.value = 145;
      dg.gain.value = 0.032;
      o1.connect(lp);
      o2.connect(lp);
      lp.connect(dg);
      dg.connect(masterGain);
      o1.start();
      o2.start();
      droneOsc1 = o1;
      droneOsc2 = o2;
      droneGain = dg;

      scheduleThunder();
      restartHeartbeat();
    });
  }

  function stopRain() {
    if (thunderTimer) { clearTimeout(thunderTimer); thunderTimer = null; }
    if (hbTimer) { clearInterval(hbTimer); hbTimer = null; }
    if (rainNode) {
      try { rainNode.stop(); } catch (e) {}
      rainNode.disconnect();
      rainNode = null;
    }
    if (rainGain) {
      rainGain.disconnect();
      rainGain = null;
    }
    [droneOsc1, droneOsc2].forEach(function (o) {
      if (o) { try { o.stop(); } catch (e) {} o.disconnect(); }
    });
    droneOsc1 = null;
    droneOsc2 = null;
    if (droneGain) { droneGain.disconnect(); droneGain = null; }
  }

  function tone(freq, dur, type, vol, slideTo) {
    withAudio(function (ac) {
      var now = ac.currentTime;
      var osc = ac.createOscillator();
      var g = ac.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
      g.gain.setValueAtTime(vol || 0.18, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(g);
      g.connect(masterGain);
      osc.start(now);
      osc.stop(now + dur + 0.01);
    });
  }

  function noiseBurst(dur, filterType, freqStart, freqEnd, vol) {
    withAudio(function (ac) {
      var now = ac.currentTime;
      var src = ac.createBufferSource();
      src.buffer = makeNoiseBuffer(ac, dur + 0.02, false);
      var flt = ac.createBiquadFilter();
      flt.type = filterType || 'bandpass';
      flt.frequency.setValueAtTime(freqStart, now);
      if (freqEnd) flt.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + dur);
      var g = ac.createGain();
      g.gain.setValueAtTime(vol || 0.15, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(flt);
      flt.connect(g);
      g.connect(masterGain);
      src.start(now);
      src.stop(now + dur + 0.02);
    });
  }

  // Tự động mở khóa Web Audio ngay ở cú click/chạm/phím đầu tiên trên trang
  function unlockOnFirstGesture() {
    if (unlocked || !enabled) return;
    var ac = ensureCtx();
    if (!ac) return;
    if (ac.state === 'suspended') {
      try {
        var p = ac.resume();
        if (p && typeof p.then === 'function') {
          p.then(function () {
            unlocked = true;
            startRain();
            notifyListeners();
          }).catch(function () {});
        }
      } catch (e) {}
    } else {
      unlocked = true;
      startRain();
      notifyListeners();
    }
  }

  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    ['pointerdown', 'keydown', 'click'].forEach(function (evName) {
      window.addEventListener(evName, unlockOnFirstGesture, { capture: true, passive: true });
    });
  }

  var DTMF = {
    '1': [697, 1209], '2': [697, 1336], '3': [697, 1477],
    '4': [770, 1209], '5': [770, 1336], '6': [770, 1477],
    '7': [852, 1209], '8': [852, 1336], '9': [852, 1477],
    'Xóa': [941, 1209], '0': [941, 1336], 'Mở': [941, 1477],
  };

  global.NoirSound = {
    isEnabled: function () { return enabled; },
    isUnlocked: function () { return unlocked; },
    getVolume: function () { return volume; },
    onChange: function (fn) { if (typeof fn === 'function') stateListeners.push(fn); },
    setVolume: function (v) {
      volume = Math.max(0, Math.min(1, Number(v)));
      if (volume > 0 && !enabled) {
        enabled = true;
        try { localStorage.setItem(MUTE_KEY, '0'); } catch (e) {}
        startRain();
      }
      if (masterGain && ctx) {
        masterGain.gain.setTargetAtTime(enabled ? volume : 0, ctx.currentTime, 0.02);
      }
      if (global.__hsVmAudio) global.__hsVmAudio.volume = enabled ? volume : 0;
      if (global.__hsDecodedTape) global.__hsDecodedTape.volume = enabled ? volume : 0;
      try { localStorage.setItem(VOL_KEY, String(volume)); } catch (e) {}
      notifyListeners();
      return volume;
    },
    setRoomMode: function (mode) {
      roomMode = mode === 'interrogate' ? 'interrogate' : 'normal';
      if (rainGain && ctx) {
        rainGain.gain.setTargetAtTime(roomMode === 'interrogate' ? 0.075 : 0.14, ctx.currentTime, 0.25);
      }
      restartHeartbeat();
    },
    setHeartbeat: function (bpm) {
      heartbeatBpm = Number(bpm) || 0;
      restartHeartbeat();
    },
    toggle: function () {
      enabled = !enabled;
      try { localStorage.setItem(MUTE_KEY, enabled ? '0' : '1'); } catch (e) {}
      if (enabled) {
        var ac = ensureCtx();
        if (masterGain && ac) masterGain.gain.setValueAtTime(volume, ac.currentTime);
        if (global.__hsVmAudio) global.__hsVmAudio.volume = volume;
        if (global.__hsDecodedTape) global.__hsDecodedTape.volume = volume;
        startRain();
        tone(520, 0.1, 'sine', 0.16, 740);
      } else {
        if (masterGain && ctx) masterGain.gain.setValueAtTime(0, ctx.currentTime);
        if (global.__hsVmAudio) global.__hsVmAudio.volume = 0;
        if (global.__hsDecodedTape) global.__hsDecodedTape.volume = 0;
        stopRain();
      }
      notifyListeners();
      return enabled;
    },
    hoverTick: function () {
      if (!enabled || !unlocked) return;
      var now = Date.now();
      if (now - lastHoverAt < 75) return;
      lastHoverAt = now;
      tone(1520, 0.022, 'sine', 0.045, 980);
    },
    paperRustle: function () {
      noiseBurst(0.18, 'bandpass', 1900, 620, 0.18);
    },
    highlightScratch: function () {
      noiseBurst(0.15, 'bandpass', 2400, 1100, 0.2);
      tone(440, 0.075, 'triangle', 0.09, 620);
    },
    stampThud: function () {
      tone(128, 0.18, 'sine', 0.34, 36);
      noiseBurst(0.09, 'lowpass', 760, 180, 0.24);
    },
    typeTick: function () {
      if (!enabled) return;
      var jitter = 940 + Math.random() * 440;
      tone(jitter, 0.02, 'triangle', 0.075, jitter * 0.55);
    },
    dtmf: function (key) {
      var pair = DTMF[String(key)];
      if (!pair) { tone(740, 0.07, 'sine', 0.14, 760); return; }
      tone(pair[0], 0.11, 'sine', 0.13);
      tone(pair[1], 0.11, 'sine', 0.13);
    },
    shutter: function () {
      tone(1320, 0.055, 'triangle', 0.2, 250);
      noiseBurst(0.06, 'highpass', 2400, 900, 0.15);
    },
    pinKey: function () { tone(760, 0.065, 'sine', 0.14, 820); },
    glitch: function () {
      tone(195, 0.11, 'sawtooth', 0.15, 86);
      setTimeout(function () { tone(430, 0.075, 'square', 0.11, 140); }, 55);
    },
    stringSnap: function () {
      tone(250, 0.22, 'triangle', 0.25, 116);
      tone(500, 0.14, 'sine', 0.11, 240);
    },
    compileOk: function () {
      tone(523.25, 0.11, 'sine', 0.17);
      setTimeout(function () { tone(659.25, 0.15, 'sine', 0.18); }, 80);
      setTimeout(function () { tone(783.99, 0.2, 'triangle', 0.16); }, 165);
    },
    compileErr: function () { tone(165, 0.22, 'sawtooth', 0.18, 102); },
    victory: function () {
      [440, 554.37, 659.25, 880].forEach(function (f, idx) {
        setTimeout(function () { tone(f, 0.45, 'triangle', 0.2); }, idx * 115);
      });
    },
    glassKnocks: function () {
      // 3 tiếng gõ kính rỗng lạnh sống lưng (mô-típ của bé Thiên An)
      [0, 320, 650].forEach(function (delay, idx) {
        setTimeout(function () {
          tone(340 - idx * 12, 0.09, 'triangle', 0.28, 120);
          noiseBurst(0.055, 'bandpass', 1750, 680, 0.22);
        }, delay);
      });
    },
    whisperStatic: function () {
      // Nhiễu radio lạnh gáy khi hộp thư thoại bị giọng thì thầm chen ngang
      noiseBurst(0.75, 'bandpass', 2600, 520, 0.26);
      tone(622.25, 0.65, 'sawtooth', 0.08, 415);
      tone(659.25, 0.65, 'sine', 0.07, 392);
    },
    jumpscare: function (variant) {
      withAudio(function (ac) {
        var now = ac.currentTime;
        // 1. Cú giáng sub-bass làm rung lồng ngực
        var sub = ac.createOscillator();
        var subG = ac.createGain();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(125, now);
        sub.frequency.exponentialRampToValueAtTime(26, now + 0.65);
        subG.gain.setValueAtTime(0.68, now);
        subG.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
        sub.connect(subG);
        subG.connect(masterGain);
        sub.start(now);
        sub.stop(now + 0.74);

        // 2. Hợp âm kim loại nghịch tai (quãng 2 thứ & quãng 4 tăng) ré lên đột ngột
        var freqs = variant === 'glitch'
          ? [587, 622, 1174, 1244]
          : (variant === 'mirror' ? [466, 493, 932, 1480] : [523, 554, 1046, 1568]);
        freqs.forEach(function (f, idx) {
          var osc = ac.createOscillator();
          var g = ac.createGain();
          osc.type = idx % 2 === 0 ? 'sawtooth' : 'square';
          osc.frequency.setValueAtTime(f, now);
          osc.frequency.exponentialRampToValueAtTime(f * (variant === 'glitch' ? 0.42 : 0.68), now + 0.58);
          g.gain.setValueAtTime(0.24, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.62);
          osc.connect(g);
          g.connect(masterGain);
          osc.start(now);
          osc.stop(now + 0.65);
        });

        // 3. Tiếng nổ nhiễu trắng xé màn hình (static scream slam)
        var nSrc = ac.createBufferSource();
        nSrc.buffer = makeNoiseBuffer(ac, 0.68, false);
        var bp = ac.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(3400, now);
        bp.frequency.exponentialRampToValueAtTime(420, now + 0.6);
        bp.Q.value = 1.6;
        var nG = ac.createGain();
        nG.gain.setValueAtTime(0.45, now);
        nG.gain.exponentialRampToValueAtTime(0.001, now + 0.64);
        nSrc.connect(bp);
        bp.connect(nG);
        nG.connect(masterGain);
        nSrc.start(now);
        nSrc.stop(now + 0.66);

        // 4. Tiếng máy đo nhịp tim kéo ngang (ECG flatline) cho cú jumpscare phòng thẩm vấn
        if (variant === 'mirror') {
          var fl = ac.createOscillator();
          var flG = ac.createGain();
          fl.type = 'sine';
          fl.frequency.setValueAtTime(1046.5, now + 0.22);
          flG.gain.setValueAtTime(0.001, now + 0.22);
          flG.gain.linearRampToValueAtTime(0.2, now + 0.28);
          flG.gain.exponentialRampToValueAtTime(0.001, now + 1.15);
          fl.connect(flG);
          flG.connect(masterGain);
          fl.start(now + 0.22);
          fl.stop(now + 1.18);
        }
      });
    },
    phoneRing: function () {
      // Tiếng chuông điện thoại bàn cơ cổ điển lúc 03:14 sáng
      [0, 140, 280, 420].forEach(function (d) {
        setTimeout(function () {
          tone(440, 0.1, 'triangle', 0.18);
          tone(480, 0.1, 'sine', 0.16);
        }, d);
      });
    },
    lockRattle: function () {
      tone(190, 0.05, 'square', 0.12, 130);
      setTimeout(function () { tone(165, 0.06, 'square', 0.1, 110); }, 65);
    },
    subliminalThud: function () {
      tone(92, 0.28, 'sine', 0.34, 30);
      noiseBurst(0.16, 'bandpass', 1800, 460, 0.22);
    },
    dialClick: function (shift) {
      var k = Number(shift) || 0;
      var base = 740 + ((k + 13) % 26) * 24;
      tone(base, 0.032, 'triangle', 0.14, base * 0.65);
      noiseBurst(0.02, 'highpass', 2400, 1400, 0.06);
    },
    doorCreak: function () {
      withAudio(function (ac) {
        var now = ac.currentTime;
        var osc = ac.createOscillator();
        var flt = ac.createBiquadFilter();
        var g = ac.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(118, now);
        osc.frequency.linearRampToValueAtTime(172, now + 0.32);
        osc.frequency.exponentialRampToValueAtTime(94, now + 0.78);
        flt.type = 'bandpass';
        flt.frequency.setValueAtTime(420, now);
        flt.Q.value = 5.5;
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.16, now + 0.18);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.82);
        osc.connect(flt);
        flt.connect(g);
        g.connect(masterGain);
        osc.start(now);
        osc.stop(now + 0.85);
      });
    },
    typeBell: function () {
      tone(2093, 0.28, 'sine', 0.16);
      tone(4186, 0.16, 'triangle', 0.06);
    },
    playMusicBox: function (slow) {
      // Hộp nhạc hư của bé Thiên An (cung Rê thứ, lệch tông nhẹ gây ám ảnh & xót xa)
      var notes = [587.33, 698.46, 880.0, 830.61, 698.46, 659.25, 587.33, 440.0];
      var stepMs = slow ? 460 : 320;
      notes.forEach(function (freq, idx) {
        setTimeout(function () {
          withAudio(function (ac) {
            var now = ac.currentTime;
            var detune = (idx % 3 === 1 ? -14 : 6);
            var osc = ac.createOscillator();
            var over = ac.createOscillator();
            var g = ac.createGain();
            osc.type = 'sine';
            over.type = 'triangle';
            osc.frequency.setValueAtTime(freq, now);
            over.frequency.setValueAtTime(freq * 2.004, now);
            if (osc.detune) osc.detune.setValueAtTime(detune, now);
            g.gain.setValueAtTime(0.001, now);
            g.gain.linearRampToValueAtTime(0.14, now + 0.012);
            g.gain.exponentialRampToValueAtTime(0.001, now + (slow ? 1.15 : 0.78));
            osc.connect(g);
            over.connect(g);
            g.connect(masterGain);
            osc.start(now);
            over.start(now);
            osc.stop(now + (slow ? 1.2 : 0.82));
            over.stop(now + (slow ? 1.2 : 0.82));
          });
        }, idx * stepMs);
      });
    },
    footstepsSpatial: function () {
      // 4 bước chân ướt cỡ 19cm đi ngang hành lang từ tai TRÁI sang tai PHẢI (3D Stereo)
      var pans = [-0.85, -0.32, 0.28, 0.82];
      pans.forEach(function (panVal, idx) {
        setTimeout(function () {
          withAudio(function (ac) {
            var now = ac.currentTime;
            var src = ac.createBufferSource();
            src.buffer = makeNoiseBuffer(ac, 0.14, true);
            var bp = ac.createBiquadFilter();
            bp.type = 'bandpass';
            bp.frequency.setValueAtTime(420 + idx * 35, now);
            bp.Q.value = 1.8;
            var g = ac.createGain();
            g.gain.setValueAtTime(0.001, now);
            g.gain.linearRampToValueAtTime(0.24, now + 0.018);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

            src.connect(bp);
            bp.connect(g);
            if (typeof ac.createStereoPanner === 'function') {
              var panner = ac.createStereoPanner();
              panner.pan.setValueAtTime(panVal, now);
              g.connect(panner);
              panner.connect(masterGain);
            } else {
              g.connect(masterGain);
            }
            src.start(now);
            src.stop(now + 0.14);
          });
        }, idx * 540);
      });
    },
    epilogueChord: function () {
      // Hợp âm piano ấm áp & xót xa khi khép lại Hồ Sơ 01 (Dm9 → Fmaj7)
      var chords = [
        [293.66, 349.23, 440.0, 523.25, 659.25],
        [349.23, 440.0, 523.25, 659.25, 783.99],
      ];
      chords.forEach(function (notes, ci) {
        setTimeout(function () {
          withAudio(function (ac) {
            var now = ac.currentTime;
            notes.forEach(function (f) {
              var osc = ac.createOscillator();
              var g = ac.createGain();
              osc.type = 'sine';
              osc.frequency.setValueAtTime(f, now);
              g.gain.setValueAtTime(0.001, now);
              g.gain.linearRampToValueAtTime(0.055, now + 0.35);
              g.gain.exponentialRampToValueAtTime(0.001, now + 2.4);
              osc.connect(g);
              g.connect(masterGain);
              osc.start(now);
              osc.stop(now + 2.45);
            });
          });
        }, ci * 1500);
      });
    },
    cutAmbientFor: function (ms) {
      // Kỹ thuật "Im lặng chết chóc" (Dead-Silence Drop): ngắt tiếng mưa 400ms ngay trước cú jumpscare để khuếch đại độ giật mình
      if (!enabled || !ctx) return;
      var dur = Math.max(200, Math.min(2500, Number(ms) || 450)) / 1000;
      var now = ctx.currentTime;
      if (rainGain) {
        var prevRain = roomMode === 'interrogate' ? 0.075 : 0.14;
        rainGain.gain.cancelScheduledValues(now);
        rainGain.gain.setValueAtTime(0.0005, now);
        rainGain.gain.setValueAtTime(0.0005, now + dur);
        rainGain.gain.linearRampToValueAtTime(prevRain, now + dur + 0.8);
      }
      if (droneGain) {
        droneGain.gain.cancelScheduledValues(now);
        droneGain.gain.setValueAtTime(0.0005, now);
        droneGain.gain.setValueAtTime(0.0005, now + dur);
        droneGain.gain.linearRampToValueAtTime(0.032, now + dur + 0.8);
      }
    },
    playBoardSolvedChord: function () {
      // Hợp âm mở khóa hầm kho đầy kịch tính khi nối đủ 3/3 dây đỏ
      tone(73.42, 0.9, 'sine', 0.36, 55);
      noiseBurst(0.24, 'bandpass', 950, 260, 0.22);
      [293.66, 349.23, 440.0, 587.33].forEach(function (f, idx) {
        setTimeout(function () {
          tone(f, 0.85, idx % 2 === 0 ? 'triangle' : 'sine', 0.14);
        }, idx * 75);
      });
    },
    playScareClip: function (variant) {
      if (!enabled) return;
      var map = {
        rush: '/audio/scare_woman_rush.mp3',
        bang: '/audio/scare_door_lock.mp3',
        lock: '/audio/scare_door_lock.mp3',
        punish: '/audio/scare_wrong_punish.mp3',
        mirror: '/audio/scare_mirror_crack.mp3',
        door: '/audio/scare_cellar_knock.mp3',
        knock: '/audio/scare_cellar_knock.mp3',
        glitch: '/audio/scare_cellar_knock.mp3',
      };
      var src = map[variant] || map.rush;
      try {
        if (!global.__hsScareCache) global.__hsScareCache = {};
        var el = global.__hsScareCache[src];
        if (!el) {
          el = new Audio(src);
          el.preload = 'auto';
          global.__hsScareCache[src] = el;
        }
        el.pause();
        el.currentTime = 0;
        el.volume = Math.min(1, Math.max(0, volume));
        var p = el.play();
        if (p && typeof p.catch === 'function') p.catch(function () {});
      } catch (e) {}
    },
    speakWithGeminiTts: async function (text, stylePrompt) {
      // Tùy chọn nâng cao: nếu người dùng đã dán Gemini API Key trong ⚙, gọi trực tiếp Gemini 2.5 Flash TTS diễn xuất cảm xúc thật
      if (!enabled) return false;
      var apiKey = '';
      try { apiKey = (localStorage.getItem('hs01_gemini_key') || '').trim(); } catch (e) {}
      if (!apiKey) return false;
      try {
        var url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=' + encodeURIComponent(apiKey);
        var resp = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: (stylePrompt || 'Nói bằng giọng tiếng Việt tuyệt vọng, run rẩy, hoảng loạn:') + '\n' + text }] }],
            generationConfig: {
              responseModalities: ['AUDIO'],
              speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } },
            },
          }),
        });
        if (!resp.ok) return false;
        var data = await resp.json();
        var part = data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts && data.candidates[0].content.parts[0];
        var inline = part && part.inlineData;
        if (!inline || !inline.data) return false;
        var bin = atob(inline.data);
        var bytes = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        // Gemini TTS trả PCM 24kHz 16-bit mono -> phát thẳng qua Web Audio
        var ac = ensureCtx();
        if (!ac) return false;
        var samples = bytes.length / 2;
        var buf = ac.createBuffer(1, samples, 24000);
        var ch = buf.getChannelData(0);
        var dv = new DataView(bytes.buffer);
        for (var s = 0; s < samples; s++) ch[s] = dv.getInt16(s * 2, true) / 32768;
        var src = ac.createBufferSource();
        src.buffer = buf;
        src.connect(masterGain);
        src.start();
        return true;
      } catch (e) {
        return false;
      }
    },
    getVoicemailAudio: function () {
      if (typeof Audio === 'undefined') return null;
      if (!global.__hsVmAudio) {
        var el = new Audio('/audio/voicemail_minh.mp3');
        el.preload = 'auto';
        global.__hsVmAudio = el;
      }
      global.__hsVmAudio.volume = enabled ? Math.min(1, Math.max(0, volume)) : 0;
      return global.__hsVmAudio;
    },
    playVoicemailAudio: function (fromProgress) {
      var el = this.getVoicemailAudio();
      if (!el) return null;
      el.volume = enabled ? Math.min(1, Math.max(0, volume)) : 0;
      if (typeof fromProgress === 'number' && el.duration && isFinite(el.duration)) {
        el.currentTime = Math.max(0, Math.min(el.duration - 0.05, fromProgress * el.duration));
      }
      var p = el.play();
      if (p && typeof p.catch === 'function') p.catch(function () {});
      return el;
    },
    pauseVoicemailAudio: function () {
      var el = global.__hsVmAudio;
      if (el) {
        try { el.pause(); } catch (e) {}
      }
    },
    playDecodedTape: function () {
      if (!enabled || typeof Audio === 'undefined') return;
      try {
        if (!global.__hsDecodedTape) {
          global.__hsDecodedTape = new Audio('/audio/tape_2115_final.mp3');
          global.__hsDecodedTape.preload = 'auto';
        }
        var el = global.__hsDecodedTape;
        el.pause();
        el.currentTime = 0;
        el.volume = Math.min(1, Math.max(0, volume));
        var p = el.play();
        if (p && typeof p.catch === 'function') p.catch(function () {});
      } catch (e) {}
    },
    startTunerPreview: function (freqHz, denoise) {
      this.stopTunerPreview();
      withAudio(function (ac) {
        var staticSrc = ac.createBufferSource();
        staticSrc.buffer = makeNoiseBuffer(ac, 2.5, false);
        staticSrc.loop = true;

        var bp = ac.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = freqHz || 400;
        bp.Q.value = 1.6;

        var staticGain = ac.createGain();
        staticGain.gain.value = 0.14;

        var humOsc = ac.createOscillator();
        var humGain = ac.createGain();
        humOsc.type = 'sawtooth';
        humOsc.frequency.value = 52;
        humGain.gain.value = 0.04;

        staticSrc.connect(bp);
        bp.connect(staticGain);
        staticGain.connect(masterGain);

        humOsc.connect(humGain);
        humGain.connect(masterGain);

        staticSrc.start();
        humOsc.start();

        // Kênh băng ghi âm thật (tape_2115_final.mp3) lọc qua bộ lọc bandpass sống
        var tapeEl = null;
        var tapeFilter = null;
        var tapeGain = null;
        try {
          if (typeof Audio !== 'undefined') {
            if (!global.__hsTunerTapeEl) {
              global.__hsTunerTapeEl = new Audio('/audio/tape_2115_final.mp3');
              global.__hsTunerTapeEl.loop = true;
              global.__hsTunerTapeEl.preload = 'auto';
              global.__hsTunerTapeNode = ac.createMediaElementSource(global.__hsTunerTapeEl);
            }
            tapeEl = global.__hsTunerTapeEl;
            tapeFilter = ac.createBiquadFilter();
            tapeFilter.type = 'bandpass';
            tapeFilter.frequency.value = freqHz || 400;
            tapeFilter.Q.value = 1.1;
            tapeGain = ac.createGain();
            tapeGain.gain.value = 0.25;
            try { global.__hsTunerTapeNode.disconnect(); } catch (e) {}
            global.__hsTunerTapeNode.connect(tapeFilter);
            tapeFilter.connect(tapeGain);
            tapeGain.connect(masterGain);
            tapeEl.currentTime = 0;
            var p = tapeEl.play();
            if (p && typeof p.catch === 'function') p.catch(function () {});
          }
        } catch (e) {}

        global.__hsTuner = {
          staticSrc: staticSrc,
          bp: bp,
          staticGain: staticGain,
          humOsc: humOsc,
          humGain: humGain,
          tapeEl: tapeEl,
          tapeFilter: tapeFilter,
          tapeGain: tapeGain,
        };
        if (global.NoirSound) global.NoirSound.updateTunerPreview(freqHz, denoise);
      });
    },
    updateTunerPreview: function (freqHz, denoise) {
      var t = global.__hsTuner;
      if (!t || !ctx) return;
      var f = Math.max(120, Math.min(2400, Number(freqHz) || 400));
      var d = Math.max(0, Math.min(100, Number(denoise) || 20));
      var fScore = Math.exp(-Math.pow(f - 820, 2) / (2 * 150 * 150));
      var dScore = Math.exp(-Math.pow(d - 75, 2) / (2 * 16 * 16));
      var clarity = 0.62 * fScore + 0.38 * dScore;
      var now = ctx.currentTime;
      t.bp.frequency.setTargetAtTime(f, now, 0.05);
      t.staticGain.gain.setTargetAtTime(Math.max(0.01, 0.2 * (1 - clarity * 0.92)), now, 0.06);
      t.humGain.gain.setTargetAtTime(Math.max(0.002, 0.055 * (1 - d / 100)), now, 0.06);
      if (t.tapeFilter && t.tapeGain) {
        t.tapeFilter.frequency.setTargetAtTime(f, now, 0.05);
        t.tapeFilter.Q.setTargetAtTime(Math.max(0.45, 2.8 - clarity * 2.2), now, 0.06);
        t.tapeGain.gain.setTargetAtTime(0.18 + clarity * 1.15, now, 0.06);
      }
    },
    stopTunerPreview: function () {
      var t = global.__hsTuner;
      if (!t) return;
      [t.staticSrc, t.humOsc].forEach(function (n) {
        try { n.stop(); n.disconnect(); } catch (e) {}
      });
      [t.bp, t.staticGain, t.humGain, t.tapeFilter, t.tapeGain].forEach(function (n) {
        if (n) { try { n.disconnect(); } catch (e) {} }
      });
      if (t.tapeEl) {
        try { t.tapeEl.pause(); } catch (e) {}
      }
      global.__hsTuner = null;
    },
    objectionSlam: function () {
      // Cú đập bàn thẩm vấn kiểu Ace Attorney Noir + hợp âm đồng sắc lẹm
      tone(110, 0.28, 'sine', 0.52, 34);
      noiseBurst(0.14, 'bandpass', 620, 140, 0.36);
      setTimeout(function () {
        tone(587.33, 0.24, 'sawtooth', 0.14, 560);
        tone(880.0, 0.28, 'triangle', 0.16);
      }, 45);
      setTimeout(function () {
        tone(2093, 0.22, 'sine', 0.12);
      }, 120);
    },
    cellarDrip: function () {
      // Giọt nước nhỏ vang trong hầm kho tối ẩm
      tone(1320, 0.085, 'sine', 0.09, 640);
      setTimeout(function () { tone(880, 0.06, 'sine', 0.04, 520); }, 95);
    },
    sortTone: function (idx) {
      var scale = [329.63, 392.0, 440.0, 523.25, 659.25, 783.99];
      var f = scale[Math.abs(Number(idx) || 0) % scale.length];
      tone(f, 0.075, 'triangle', 0.13);
    },
    dawnChime: function () {
      // Chuông bình minh 05:30 dịu ấm khi khép lại vụ án
      [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
        setTimeout(function () { tone(f, 0.9, 'sine', 0.09); }, i * 190);
      });
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
