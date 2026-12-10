/* ==========================================================================
   FX.JS — CON TRỎ PHÁP Y BIẾN HÌNH, ONBOARDING, NGHIÊNG 3D, DẤU MỘC & TOAST
   1. Custom Morphing Forensic Cursor (default / pointer / uv / highlight / pin / code)
   2. Magnetic Button Pull + 3D Card Tilt + Moving Dark-Glass Specular Sheen
   3. Cinematic Case Unsealing Intro Curtain (once per session, click to skip)
   4. 4-Step Interactive Onboarding Spotlight Tour (first visit + replayable)
   5. Physical Rubber-Stamp Slam + Micro Screen-Shake + Toast Stack
   6. Live Python Syntax Highlighter (for Tab 02 AST code editors)
   ========================================================================== */
(function (global) {
  'use strict';

  var ONBOARD_KEY = 'hs01_onboarded_v1';
  var INTRO_KEY = 'hs01_unsealed_v1';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var isTouch = false;
  try {
    isTouch = (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || ('ontouchstart' in window && navigator.maxTouchPoints > 0);
  } catch (e) {}

  var reducedMotion = false;
  try {
    reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch (e) {}

  /* ------------------------------------------------------------------------
     1. CON TRỎ PHÁP Y BIẾN HÌNH THEO NGỮ CẢNH (60FPS LERP)
     ------------------------------------------------------------------------ */
  function initCursor() {
    if (isTouch || reducedMotion) return;
    var root = $('#noirCursor');
    if (!root) return;
    var ring = $('.nc-ring', root);
    var dot = $('.nc-dot', root);
    var label = $('.nc-label', root);

    document.body.classList.add('has-custom-cursor');

    var mx = -120, my = -120;
    var rx = -120, ry = -120;
    var visible = false;
    var mode = 'default';
    var magEl = null;

    function setMode(next, text) {
      if (mode !== next) {
        root.className = 'noir-cursor is-visible mode-' + next;
        mode = next;
      }
      if (label) label.textContent = text || '';
    }

    function detectContext(target, clientX, clientY) {
      if (!target || target.nodeType !== 1) return setMode('default', '');
      var stage = target.closest('.forensic-stage');
      if (stage) {
        var r = stage.getBoundingClientRect();
        var px = Math.max(0, Math.round(clientX - r.left));
        var py = Math.max(0, Math.round(clientY - r.top));
        return setMode('uv', 'UV 365nm · ' + px + ',' + py);
      }
      if (target.closest('.cork-stage')) {
        return setMode('pin', 'GHIM DÂY ĐỎ');
      }
      if (target.closest('.code-input, .py-code-wrap')) {
        return setMode('code', 'PYTHON AST');
      }
      if (target.closest('.sheet-body, .sheet-highlights, .hl-clue')) {
        return setMode('highlight', 'BÔI ĐÁNH DẤU');
      }
      var interactive = target.closest('a, button, select, input[type="checkbox"], input[type="range"], .doc-item, .suspect-card, .pin-card');
      if (interactive) {
        return setMode('pointer', '');
      }
      setMode('default', '');
    }

    document.addEventListener('pointermove', function (ev) {
      mx = ev.clientX;
      my = ev.clientY;
      if (!visible) {
        rx = mx; ry = my;
        visible = true;
        root.classList.add('is-visible');
      }
      detectContext(ev.target, mx, my);

      // Hiệu ứng kéo nam châm nhẹ trên các nút chính
      var mBtn = ev.target && ev.target.closest ? ev.target.closest('.btn, .tab-btn, .btn-chip') : null;
      if (magEl && magEl !== mBtn) {
        magEl.style.transform = '';
        magEl = null;
      }
      if (mBtn && !mBtn.disabled) {
        var br = mBtn.getBoundingClientRect();
        var dx = ((mx - (br.left + br.width * 0.5)) / (br.width * 0.5)) * 3.5;
        var dy = ((my - (br.top + br.height * 0.5)) / (br.height * 0.5)) * 2.5;
        mBtn.style.transform = 'translate3d(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px,0)';
        magEl = mBtn;
      }
    }, { passive: true });

    document.addEventListener('pointerdown', function () {
      root.classList.add('is-down');
    }, { passive: true });
    document.addEventListener('pointerup', function () {
      root.classList.remove('is-down');
    }, { passive: true });
    document.addEventListener('pointerleave', function () {
      visible = false;
      root.classList.remove('is-visible');
    });

    // Âm thanh tick cực nhẹ khi lướt qua nút / tab
    document.addEventListener('pointerover', function (ev) {
      if (!ev.target || !ev.target.closest) return;
      if (ev.target.closest('.tab-btn, .btn, .btn-chip, .doc-item, .suspect-card, .pin-card')) {
        if (window.NoirSound) window.NoirSound.hoverTick();
      }
    }, { passive: true });

    function loop() {
      rx += (mx - rx) * 0.19;
      ry += (my - ry) * 0.19;
      if (ring) ring.style.transform = 'translate3d(' + rx.toFixed(1) + 'px,' + ry.toFixed(1) + 'px,0)';
      if (dot) dot.style.transform = 'translate3d(' + mx.toFixed(1) + 'px,' + my.toFixed(1) + 'px,0)';
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }

  /* ------------------------------------------------------------------------
     2. NGHIÊNG 3D TACTILE & ÁNH SÁNG VIỀN KÍNH TỐI (SPECULAR SHEEN)
     ------------------------------------------------------------------------ */
  function attachTilt() {
    if (isTouch || reducedMotion) return;
    var cards = $$('.suspect-card, .forensic-card, .timeline-card, .py-card');
    cards.forEach(function (card) {
      if (card.dataset.tiltBound) return;
      card.dataset.tiltBound = '1';
      card.addEventListener('pointermove', function (ev) {
        var r = card.getBoundingClientRect();
        if (!r.width || !r.height) return;
        var px = (ev.clientX - r.left) / r.width;
        var py = (ev.clientY - r.top) / r.height;
        var rotY = (px - 0.5) * 5.2;
        var rotX = (0.5 - py) * 4.4;
        card.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
        card.style.setProperty('--my', (py * 100).toFixed(1) + '%');
        card.style.transform = 'perspective(900px) rotateX(' + rotX.toFixed(2) + 'deg) rotateY(' + rotY.toFixed(2) + 'deg) translateY(-2px)';
      });
      card.addEventListener('pointerleave', function () {
        card.style.transform = '';
      });
    });
  }

  /* ------------------------------------------------------------------------
     3. PARALLAX NHẸ CHO BÌA HERO & REVEAL KHI CUỘN
     ------------------------------------------------------------------------ */
  function initScrollFx() {
    if (reducedMotion) return;
    var ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        var y = Math.min(480, window.scrollY || 0);
        document.documentElement.style.setProperty('--scroll-y', y.toFixed(1) + 'px');
        ticking = false;
      });
    }, { passive: true });
  }

  /* ------------------------------------------------------------------------
     4. MÀN MỞ NIÊM PHONG HỒ SƠ (CINEMATIC UNSEALING INTRO)
     ------------------------------------------------------------------------ */
  function runIntroCurtain(onDone) {
    var curtain = $('#introCurtain');
    if (!curtain) { if (onDone) onDone(); return; }
    var seen = false;
    try { seen = sessionStorage.getItem(INTRO_KEY) === '1'; } catch (e) {}
    if (seen || reducedMotion) {
      curtain.remove();
      document.body.classList.add('is-revealed');
      if (onDone) onDone();
      return;
    }

    var finished = false;
    function dismiss() {
      if (finished) return;
      finished = true;
      try { sessionStorage.setItem(INTRO_KEY, '1'); } catch (e) {}
      curtain.classList.add('is-opening');
      document.body.classList.add('is-revealed');
      setTimeout(function () {
        if (curtain.parentNode) curtain.remove();
        if (onDone) onDone();
      }, 620);
    }

    curtain.addEventListener('click', dismiss);
    setTimeout(dismiss, 1250);
  }

  /* ------------------------------------------------------------------------
     5. TOAST THÔNG BÁO PHÁP Y & ĐÓNG DẤU MỘC ĐỎ (RUBBER STAMP SLAM)
     ------------------------------------------------------------------------ */
  function showToast(title, detail, tone) {
    var stack = $('#toastStack');
    if (!stack) return;
    var el = document.createElement('div');
    el.className = 'noir-toast' + (tone ? ' tone-' + tone : '');
    el.innerHTML =
      '<div class="nt-title">' + escHtml(title) + '</div>' +
      (detail ? '<div class="nt-detail">' + escHtml(detail) + '</div>' : '');
    stack.appendChild(el);
    requestAnimationFrame(function () { el.classList.add('is-in'); });
    setTimeout(function () {
      el.classList.remove('is-in');
      setTimeout(function () { if (el.parentNode) el.remove(); }, 320);
    }, 3400);
  }

  function slamStamp(container, text, tone) {
    if (!container) return;
    var old = $('.ink-stamp-slam', container);
    if (old) old.remove();
    var el = document.createElement('div');
    el.className = 'ink-stamp-slam' + (tone ? ' tone-' + tone : '');
    el.textContent = text || 'ĐÃ XÁC MINH';
    if (getComputedStyle(container).position === 'static') {
      container.style.position = 'relative';
    }
    container.appendChild(el);
    if (window.NoirSound) window.NoirSound.stampThud();
    document.body.classList.add('micro-shake');
    setTimeout(function () { document.body.classList.remove('micro-shake'); }, 240);
  }

  /* ------------------------------------------------------------------------
     6. ONBOARDING SPOTLIGHT TOUR (4 BƯỚC HƯỚNG DẪN TƯƠNG TÁC)
     ------------------------------------------------------------------------ */
  var ONBOARD_STEPS = [
    {
      selector: '.desk-tabs',
      tab: 'scene',
      kicker: 'BƯỚC 01 / 04 · LỘ TRÌNH ĐIỀU TRA',
      title: '5 Khu Vực Phá Án Liên Kết Chặt Chẽ',
      body: 'Bắt đầu từ Tab 01 (Soi đèn UV & đọc 6 hồ sơ), sang Tab 02 biên dịch code Python thật (ast.parse), mở Điện thoại Simulacra ở Tab 03, kéo dây đỏ mâu thuẫn ở Tab 04, rồi đối chất 4 nghi phạm bằng AI Gemini ở Tab 05.',
    },
    {
      selector: '#forensicGrid',
      tab: 'scene',
      kicker: 'BƯỚC 02 / 04 · ĐÈN UV PHÓNG ĐẠI & BÚT HIGHLIGHT',
      title: 'Rê Kính Lúp UV & Bôi Đánh Dấu Manh Mối',
      body: 'Rê chuột trên 2 ảnh pháp y để bật kính lúp phóng đại UV 365nm và bấm thu giữ đủ 3 vật chứng. Khi đọc hồ sơ TL-01→TL-06 bên dưới, bạn có thể bấm trực tiếp hoặc bôi đen chữ để đánh dấu sáp màu và lưu vào Sổ Tay Thám Tử (phím N).',
    },
    {
      selector: '#panel-timeline .py-lab-grid',
      tab: 'timeline',
      kicker: 'BƯỚC 03 / 04 · TRÌNH BIÊN DỊCH PYTHON 10–11',
      title: 'Sửa & Biên Dịch Code Python Thật Ngay Trong Manh Mối',
      body: 'Gõ điều kiện Python (for/if/and) và biểu thức nhị phân ASCII / cắt đảo xâu [::-1]. Máy chủ Python biên dịch bằng ast.parse(), vẽ đồ thị cây AST và chạy từng dòng vòng lặp để mở khóa PY1, PY2 cùng mã PIN điện thoại!',
    },
    {
      selector: '.topbar-actions',
      tab: 'scene',
      kicker: 'BƯỚC 04 / 04 · AI GEMINI, ÂM THANH & PHÍM TẮT',
      title: 'Bật Âm Thanh Noir & Hỏi Cung Bằng Gemini AI',
      body: 'Bật "Âm thanh" (phím M) để nghe mưa đêm, sấm xa, tiếng lật giấy, dấu mộc đỏ và nhịp tim nghi phạm. Bấm "Kết nối Gemini AI" nếu muốn dùng khóa AI riêng. Mọi lúc bị bí, bấm "Gợi ý bước tiếp theo (AI)" hoặc phím H!',
    },
  ];

  var obIdx = 0;
  var obOpen = false;
  var obSwitchTabCb = null;

  function renderOnboardingStep() {
    var modal = $('#onboardOverlay');
    if (!modal || !obOpen) return;
    var step = ONBOARD_STEPS[obIdx];
    if (obSwitchTabCb && step.tab) obSwitchTabCb(step.tab);

    $('#obKicker').textContent = step.kicker;
    $('#obTitle').textContent = step.title;
    $('#obBody').textContent = step.body;
    $('#obPrevBtn').disabled = obIdx === 0;
    $('#obNextBtn').textContent = obIdx === ONBOARD_STEPS.length - 1 ? 'Bắt đầu phá án →' : 'Tiếp theo →';

    // Cập nhật chấm tiến độ
    var dots = $('#obDots');
    if (dots) {
      dots.innerHTML = ONBOARD_STEPS.map(function (_, i) {
        return '<span class="ob-dot' + (i === obIdx ? ' active' : '') + '"></span>';
      }).join('');
    }

    // Highlight vùng mục tiêu
    $$('.ob-spotlight-target').forEach(function (el) { el.classList.remove('ob-spotlight-target'); });
    var target = $(step.selector);
    if (target) {
      target.classList.add('ob-spotlight-target');
      try { target.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
    }
  }

  function closeOnboarding() {
    obOpen = false;
    var modal = $('#onboardOverlay');
    if (modal) modal.hidden = true;
    $$('.ob-spotlight-target').forEach(function (el) { el.classList.remove('ob-spotlight-target'); });
    try { localStorage.setItem(ONBOARD_KEY, '1'); } catch (e) {}
  }

  function startOnboarding(force, switchTabCb) {
    if (switchTabCb) obSwitchTabCb = switchTabCb;
    if (!force) {
      var done = false;
      try { done = localStorage.getItem(ONBOARD_KEY) === '1'; } catch (e) {}
      if (done) return;
    }
    var modal = $('#onboardOverlay');
    if (!modal) return;
    obIdx = 0;
    obOpen = true;
    modal.hidden = false;
    renderOnboardingStep();
  }

  function initOnboardingControls() {
    var prev = $('#obPrevBtn');
    var next = $('#obNextBtn');
    var skip = $('#obSkipBtn');
    if (prev) prev.addEventListener('click', function () {
      if (obIdx > 0) { obIdx--; renderOnboardingStep(); }
    });
    if (next) next.addEventListener('click', function () {
      if (obIdx < ONBOARD_STEPS.length - 1) { obIdx++; renderOnboardingStep(); }
      else {
        closeOnboarding();
        if (obSwitchTabCb) obSwitchTabCb('scene');
        showToast('Sẵn sàng phá án!', 'Rê đèn UV trên 2 ảnh pháp y hoặc nhấn phím 1–5 để chuyển nhanh giữa các tab.', 'teal');
      }
    });
    if (skip) skip.addEventListener('click', closeOnboarding);
  }

  /* ------------------------------------------------------------------------
     7. TÔ MÀU CÚ PHÁP PYTHON LIVE (SYNTAX HIGHLIGHTING)
     ------------------------------------------------------------------------ */
  function escHtml(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function highlightPythonSyntax(code) {
    var src = String(code || '');
    // Tokenize từng mảnh an toàn để không phá HTML escape
    var out = '';
    var re = /("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\b(?:and|or|not|in|is|True|False|None|if|for)\b|\b(?:int|chr|ord|str|len|abs|bin|bool)\b|\b\d+\b|==|!=|<=|>=|::)/g;
    var last = 0;
    var m;
    while ((m = re.exec(src)) !== null) {
      if (m.index > last) out += escHtml(src.slice(last, m.index));
      var tok = m[0];
      var cls = 'tok-op';
      if (tok[0] === '"' || tok[0] === "'") cls = 'tok-str';
      else if (/^(and|or|not|in|is|if|for)$/.test(tok)) cls = 'tok-kw';
      else if (/^(True|False|None)$/.test(tok)) cls = 'tok-bool';
      else if (/^(int|chr|ord|str|len|abs|bin|bool)$/.test(tok)) cls = 'tok-fn';
      else if (/^\d+$/.test(tok)) cls = 'tok-num';
      out += '<span class="' + cls + '">' + escHtml(tok) + '</span>';
      last = m.index + tok.length;
    }
    if (last < src.length) out += escHtml(src.slice(last));
    return out || '&nbsp;';
  }

  function bindSyntaxMirrors() {
    $$('.py-code-wrap').forEach(function (wrap) {
      var input = $('input.code-input', wrap);
      var mirror = $('.py-code-mirror', wrap);
      if (!input || !mirror || input.dataset.synBound) return;
      input.dataset.synBound = '1';
      function sync() {
        mirror.innerHTML = highlightPythonSyntax(input.value);
        mirror.scrollLeft = input.scrollLeft;
      }
      input.addEventListener('input', function () {
        sync();
        if (window.NoirSound) window.NoirSound.typeTick();
      });
      input.addEventListener('scroll', function () { mirror.scrollLeft = input.scrollLeft; });
      sync();
    });
  }

  function syncSyntaxMirrors() {
    $$('.py-code-wrap').forEach(function (wrap) {
      var input = $('input.code-input', wrap);
      var mirror = $('.py-code-mirror', wrap);
      if (input && mirror) mirror.innerHTML = highlightPythonSyntax(input.value);
    });
  }

  /* ------------------------------------------------------------------------
     8. HỆ THỐNG JUMPSCARE KINH DỊ TÂM LÝ & NHÁY TIÊU ĐỀ ÁM ẢNH
     ------------------------------------------------------------------------ */
  var JS_KEY = 'hs01_jumpscare_v1';
  var jumpscareEnabled = true;
  var playedScares = {};
  var scareActive = false;

  try {
    if (localStorage.getItem(JS_KEY) === '0') jumpscareEnabled = false;
  } catch (e) {}

  function fireScareBurst(variant, caption) {
    var overlay = $('#jumpscareOverlay');
    var cv = $('#jumpscareCanvas');
    if (!overlay || !cv) return;
    scareActive = true;
    overlay.hidden = false;
    overlay.classList.add('is-active');
    document.body.classList.add('horror-shake');
    if (window.NoirSound && window.NoirSound.jumpscare) {
      window.NoirSound.jumpscare(variant || 'door');
    }

    var start = Date.now();
    var duration = variant === 'mirror' ? 760 : 620;
    function frame() {
      var elapsed = Date.now() - start;
      var p = Math.min(1, elapsed / duration);
      if (window.DossierArt && window.DossierArt.renderJumpscareFrame) {
        window.DossierArt.renderJumpscareFrame(cv, variant || 'door', p, caption || '');
      }
      if (elapsed < duration) {
        requestAnimationFrame(frame);
      } else {
        overlay.classList.remove('is-active');
        overlay.hidden = true;
        document.body.classList.remove('horror-shake');
        scareActive = false;
      }
    }
    requestAnimationFrame(frame);
  }

  function triggerJumpscare(variant, caption, opts) {
    opts = opts || {};
    if (opts.onceKey && playedScares[opts.onceKey] && !opts.force) return false;
    if (opts.onceKey) playedScares[opts.onceKey] = true;

    if (!jumpscareEnabled || reducedMotion) {
      if (caption) showToast('⚠ Tín hiệu rợn người', caption, 'crimson');
      if (window.NoirSound && window.NoirSound.glassKnocks) window.NoirSound.glassKnocks();
      return false;
    }
    if (scareActive) return false;

    if (opts.knocksFirst) {
      if (window.NoirSound && window.NoirSound.glassKnocks) window.NoirSound.glassKnocks();
      document.body.classList.add('lights-flicker');
      setTimeout(function () {
        document.body.classList.remove('lights-flicker');
        fireScareBurst(variant, caption);
      }, 980);
    } else {
      fireScareBurst(variant, caption);
    }
    return true;
  }

  function initHorrorFlicker() {
    if (reducedMotion) return;
    var h1 = $('.hero-copy h1');
    if (!h1) return;
    var originalHtml = h1.innerHTML;
    var eerieLines = [
      'Mở Cửa Hầm<br><em>Ra Đi Ông...</em>',
      'Bảy Năm Dưới<br><em>Tầng Hầm Lạnh</em>',
      'Cốc... Cốc...<br><em>Cốc...</em>',
    ];
    setInterval(function () {
      if (!jumpscareEnabled || scareActive || document.hidden) return;
      if (window.scrollY > 420) return;
      var line = eerieLines[Math.floor(Math.random() * eerieLines.length)];
      h1.classList.add('is-haunted');
      h1.innerHTML = line;
      setTimeout(function () {
        h1.innerHTML = originalHtml;
        h1.classList.remove('is-haunted');
      }, 240);
    }, 18000);
  }

  global.NoirFX = {
    init: function (opts) {
      opts = opts || {};
      initCursor();
      initScrollFx();
      initOnboardingControls();
      bindSyntaxMirrors();
      attachTilt();
      initHorrorFlicker();
      runIntroCurtain(function () {
        if (opts.autoOnboard) startOnboarding(false, opts.switchTab);
      });
    },
    attachTilt: attachTilt,
    showToast: showToast,
    slamStamp: slamStamp,
    startOnboarding: startOnboarding,
    closeOnboarding: closeOnboarding,
    highlightPythonSyntax: highlightPythonSyntax,
    syncSyntaxMirrors: syncSyntaxMirrors,
    isJumpscareEnabled: function () { return jumpscareEnabled; },
    toggleJumpscare: function () {
      jumpscareEnabled = !jumpscareEnabled;
      try { localStorage.setItem(JS_KEY, jumpscareEnabled ? '1' : '0'); } catch (e) {}
      return jumpscareEnabled;
    },
    triggerJumpscare: triggerJumpscare,
  };
})(typeof window !== 'undefined' ? window : globalThis);
