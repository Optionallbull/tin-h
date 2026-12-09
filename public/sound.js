/* ==========================================================================
   SOUND.JS — HỆ THỐNG ÂM THANH NOIR THUẦN WEB AUDIO API (KHÔNG TẢI MP3)
   Tạo tiếng mưa đêm, nút bấm điện thoại Simulacra, dây đỏ, biên dịch Python & phá án.
   ========================================================================== */
(function (global) {
  'use strict';

  var ctx = null;
  var enabled = false;
  var rainNode = null;
  var rainGain = null;

  function ensureCtx() {
    if (ctx) return ctx;
    var AudioCtx = global.AudioContext || global.webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();
    return ctx;
  }

  function startRain() {
    var ac = ensureCtx();
    if (!ac || rainNode) return;
    if (ac.state === 'suspended') ac.resume();

    // Tạo bộ đệm nhiễu hồng (pink noise) nhẹ mô phỏng mưa đêm ngoài cửa kính
    var bufSize = ac.sampleRate * 3;
    var buf = ac.createBuffer(1, bufSize, ac.sampleRate);
    var out = buf.getChannelData(0);
    var b0 = 0, b1 = 0, b2 = 0;
    for (var i = 0; i < bufSize; i++) {
      var white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      out[i] = (b0 + b1 + b2 + white * 0.018) * 0.25;
    }

    var src = ac.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    var filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 680;
    filter.Q.value = 0.65;

    var gain = ac.createGain();
    gain.gain.value = 0.045;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    src.start();
    rainNode = src;
    rainGain = gain;
  }

  function stopRain() {
    if (rainNode) {
      try { rainNode.stop(); } catch (e) {}
      rainNode.disconnect();
      rainNode = null;
    }
    if (rainGain) {
      rainGain.disconnect();
      rainGain = null;
    }
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!enabled) return;
    var ac = ensureCtx();
    if (!ac) return;
    if (ac.state === 'suspended') ac.resume();
    var now = ac.currentTime;
    var osc = ac.createOscillator();
    var g = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
    g.gain.setValueAtTime(vol || 0.07, now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(now);
    osc.stop(now + dur);
  }

  global.NoirSound = {
    isEnabled: function () { return enabled; },
    toggle: function () {
      enabled = !enabled;
      if (enabled) {
        startRain();
        tone(520, 0.08, 'sine', 0.04, 680);
      } else {
        stopRain();
      }
      return enabled;
    },
    shutter: function () { tone(1200, 0.05, 'triangle', 0.06, 280); },
    pinKey: function () { tone(740, 0.06, 'sine', 0.05, 760); },
    glitch: function () {
      tone(190, 0.09, 'sawtooth', 0.04, 88);
      setTimeout(function () { tone(420, 0.06, 'square', 0.03, 140); }, 55);
    },
    stringSnap: function () { tone(240, 0.14, 'triangle', 0.08, 125); },
    compileOk: function () {
      tone(523, 0.09, 'sine', 0.055);
      setTimeout(function () { tone(659, 0.14, 'sine', 0.06); }, 85);
    },
    compileErr: function () { tone(165, 0.18, 'sawtooth', 0.05, 110); },
    victory: function () {
      [440, 554, 659, 880].forEach(function (f, idx) {
        setTimeout(function () { tone(f, 0.36, 'triangle', 0.055); }, idx * 110);
      });
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
