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
     4. MÀN VÀO CA TRỰC 03:14 (ATMOSPHERIC PRECINCT SHIFT INTRO)
     ------------------------------------------------------------------------ */
  function runIntroCurtain(onDone) {
    var curtain = $('#introCurtain');
    if (!curtain) {
      document.body.classList.add('is-revealed');
      if (onDone) onDone();
      return;
    }
    var seen = false;
    try { seen = sessionStorage.getItem(INTRO_KEY) === '1'; } catch (e) {}
    if (seen) {
      curtain.remove();
      document.body.classList.add('is-revealed');
      if (onDone) onDone();
      return;
    }

    var finished = false;
    function enterShift(playRing) {
      if (finished) return;
      finished = true;
      try { sessionStorage.setItem(INTRO_KEY, '1'); } catch (e) {}
      if (playRing && window.NoirSound && window.NoirSound.phoneRing) {
        window.NoirSound.phoneRing();
      }
      curtain.classList.add('is-opening');
      document.body.classList.add('is-revealed');
      setTimeout(function () {
        if (curtain.parentNode) curtain.remove();
        if (onDone) onDone();
      }, 640);
    }

    var enterBtn = $('#enterShiftBtn');
    var skipBtn = $('#skipShiftBtn');
    if (enterBtn) enterBtn.addEventListener('click', function () { enterShift(true); });
    if (skipBtn) skipBtn.addEventListener('click', function () { enterShift(false); });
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
     6. ONBOARDING SPOTLIGHT TOUR (3 CHẶNG MINIGAME LIÊN KẾT — KHÔNG SPOIL)
     ------------------------------------------------------------------------ */
  var ONBOARD_STEPS = [
    {
      selector: '.chapter-bar',
      tab: 'scene',
      kicker: 'HƯỚNG DẪN 01 / 03 · 3 CHẶNG ĐIỀU TRA NIÊM PHONG',
      title: 'Phá Giải Từng Chặng Để Mở Khóa Hồ Sơ Mật',
      body: 'Mỗi chặng là một minigame nối tiếp nhau. Các tài liệu và khu vực mật đều đang bị NIÊM PHONG — bạn chỉ nhìn thấy bằng chứng mới sau khi hoàn thành chặng trước!',
    },
    {
      selector: '#forensicGrid',
      tab: 'scene',
      kicker: 'HƯỚNG DẪN 02 / 03 · CHẶNG 1 · KÍNH LÚP UV & SỔ TAY',
      title: 'Soi Đèn UV Thu Vật Chứng & Bôi Đánh Dấu Manh Mối',
      body: 'Rê kính lúp UV 365nm trên 2 bức ảnh hiện trường để thu giữ đủ 3 điểm bất thường. Khi đọc biên bản, bấm vào từ gạch chân hoặc bôi đen chữ để lưu vào Sổ Tay Thám Tử (phím N).',
    },
    {
      selector: '#openSettingsBtn',
      tab: 'scene',
      kicker: 'HƯỚNG DẪN 03 / 03 · CÀI ĐẶT, ÂM THANH & AI GEMINI',
      title: 'Nút Bánh Răng (⚙) Chứa Âm Thanh, Jumpscare & Đề Bài',
      body: 'Mọi tùy chỉnh (Âm lượng, bật/tắt Jumpscare, Gemini AI Key, nhật ký hàm Python 10–11 cho giáo viên chấm bài) đều được cất gọn trong nút ⚙ ở góc trên bên phải. Nên đeo tai nghe!',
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
  var scareActive = false;
  var lastScareAt = 0;
  var popupCloseTimer = null;
  var rushImpactTimer = null;
  var wrongScareCount = 0;

  // Tải trước 3 ảnh kinh dị để bung popup trong 0ms không bị trễ
  if (typeof Image !== 'undefined') {
    ['/img/scare_woman_rush.jpg', '/img/scare_door_hands.jpg', '/img/scare_corridor.jpg'].forEach(function (u) {
      var im = new Image();
      im.src = u;
    });
  }

  try {
    if (localStorage.getItem(JS_KEY) === '0') jumpscareEnabled = false;
  } catch (e) {}

  function closeHorrorPopup() {
    var popup = $('#horrorPopup');
    var vid = $('#hpVideo');
    if (vid) {
      try { vid.pause(); vid.currentTime = 0; } catch (e) {}
      vid.hidden = true;
    }
    if (popup) {
      popup.classList.remove('is-open', 'mode-lock', 'mode-knock', 'mode-mirror', 'mode-rush', 'is-rush-hit', 'has-live-video');
      popup.hidden = true;
    }
    document.body.classList.remove('horror-shake', 'horror-shake-hard', 'lights-flicker');
    scareActive = false;
    if (popupCloseTimer) { clearTimeout(popupCloseTimer); popupCloseTimer = null; }
    if (rushImpactTimer) { clearTimeout(rushImpactTimer); rushImpactTimer = null; }
  }

  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && scareActive) closeHorrorPopup();
  });

  function setPopupImage(src) {
    $$('#horrorPopup .hp-img').forEach(function (im) {
      if (im.getAttribute('src') !== src) im.setAttribute('src', src);
    });
  }

  function fireHorrorPopup(variant, caption, opts) {
    opts = opts || {};
    var popup = $('#horrorPopup');
    if (!popup) return;
    closeHorrorPopup();
    scareActive = true;
    lastScareAt = Date.now();

    var v = variant || 'rush';
    var mode = 'knock';
    var imgSrc = '/img/scare_door_hands.jpg';
    var useVideo = false;
    var recText = '● CAM-02 HÀNH LANG · NHIỄU SÓNG';
    var badgeText = '⚠ PHÁT HIỆN BÓNG NGƯỜI';
    var defaultCap = 'MỞ CỬA HẦM RA ĐI ÔNG...';
    var duration = 2150;

    if (v === 'rush' || v === 'punish') {
      mode = 'rush';
      imgSrc = '/img/scare_woman_rush.jpg';
      recText = '● CAM-02 HÀNH LANG · CHẠY LAO TỚI';
      badgeText = '⚠ ĐANG ĐẬP CỬA!!';
      defaultCap = 'MỞ CỬA RA!! KHÔNG!! MỞ RA!!';
      duration = v === 'rush' ? 2550 : 1850;
    } else if (v === 'lock' || v === 'bang') {
      mode = 'lock';
      imgSrc = '/img/scare_door_hands.jpg';
      useVideo = true;
      recText = '● HẦM KHO TẦNG TRỆT · 03:14:07';
      badgeText = '🔒 ĐẬP CỬA & KHÓA HẦM';
      defaultCap = 'IM MIỆNG ĐI! KHÓA CHẶT CỬA HẦM LẠI!!';
      duration = 2350;
    } else if (v === 'mirror') {
      mode = 'mirror';
      imgSrc = '/img/scare_corridor.jpg';
      recText = '● PHÒNG THẨM VẤN · KÍNH RẠN';
      badgeText = '✕ VỠ KÍNH';
      defaultCap = 'CỐC... CỐC... TẮT TIẾNG ĐÓ ĐI!!';
      duration = 1950;
    } else {
      // knock / door
      mode = 'knock';
      imgSrc = '/img/scare_door_hands.jpg';
      useVideo = true;
      duration = 2150;
    }

    setPopupImage(imgSrc);
    var vid = $('#hpVideo');
    if (vid) {
      if (useVideo) {
        vid.hidden = false;
        try {
          vid.currentTime = 0;
          var p = vid.play();
          if (p && p.catch) p.catch(function () {});
        } catch (e) {}
        popup.classList.add('has-live-video');
      } else {
        try { vid.pause(); } catch (e) {}
        vid.hidden = true;
        popup.classList.remove('has-live-video');
      }
    }

    var recEl = $('#hpRecLabel');
    var badgeEl = $('#hpBadge');
    var capEl = $('#hpCaption');
    if (recEl) recEl.textContent = recText;
    if (badgeEl) badgeEl.textContent = badgeText;
    if (capEl) capEl.textContent = caption || defaultCap;

    // Kỹ thuật Dead-Silence Drop: ngắt tiếng mưa trước khi bùng nổ
    if (window.NoirSound && window.NoirSound.cutAmbientFor) {
      window.NoirSound.cutAmbientFor(duration + 350);
    }

    popup.hidden = false;
    void popup.offsetWidth;
    popup.classList.add('is-open', 'mode-' + mode);
    document.body.classList.add(mode === 'rush' ? 'horror-shake-hard' : 'horror-shake');
    popup.onclick = closeHorrorPopup;

    if (!opts.silentClip) {
      if (window.NoirSound && window.NoirSound.playScareClip) {
        window.NoirSound.playScareClip(v);
      } else if (window.NoirSound && window.NoirSound.jumpscare) {
        window.NoirSound.jumpscare(v);
      }
    } else if (window.NoirSound && window.NoirSound.subliminalThud) {
      window.NoirSound.subliminalThud();
    }

    // Với 'rush' (tiếng chạy dồn dập rồi đập cửa RẦM!), kích cú giật impact đúng khoảnh khắc đập cửa!
    if (v === 'rush') {
      rushImpactTimer = setTimeout(function () {
        if (!scareActive) return;
        popup.classList.add('is-rush-hit');
      }, 1250);
    } else if (v === 'punish') {
      rushImpactTimer = setTimeout(function () {
        if (!scareActive) return;
        popup.classList.add('is-rush-hit');
      }, 320);
    }

    popupCloseTimer = setTimeout(closeHorrorPopup, duration);
  }

  function triggerJumpscare(variant, caption, opts) {
    opts = opts || {};
    var now = Date.now();
    if (!opts.force && now - lastScareAt < 1500) return false;

    if (!jumpscareEnabled || reducedMotion) {
      if (caption) showToast('⚠ Tín hiệu rợn người', caption, 'crimson');
      if (window.NoirSound && window.NoirSound.glassKnocks) window.NoirSound.glassKnocks();
      return false;
    }
    if (scareActive && !opts.force) return false;

    if (opts.knocksFirst) {
      if (window.NoirSound && window.NoirSound.cutAmbientFor) window.NoirSound.cutAmbientFor(1800);
      if (window.NoirSound && window.NoirSound.glassKnocks) window.NoirSound.glassKnocks();
      document.body.classList.add('lights-flicker');
      setTimeout(function () {
        document.body.classList.remove('lights-flicker');
        fireHorrorPopup(variant, caption, opts);
      }, 820);
    } else {
      fireHorrorPopup(variant, caption, opts);
    }
    return true;
  }

  function triggerWrongAnswerScare(contextLabel, severe) {
    // Cơ chế trừng phạt khi làm sai câu đố: xoay vòng 4 kiểu kinh dị để người chơi không bao giờ quen mặt!
    wrongScareCount++;
    if (!jumpscareEnabled || reducedMotion) {
      if (window.NoirSound && window.NoirSound.glassKnocks) window.NoirSound.glassKnocks();
      return false;
    }
    var rotation = [
      { v: 'punish', cap: 'SAI RỒI!! CÓ TIẾNG CHẠY SAU LƯNG!!' },
      { v: 'rush', cap: 'CÔ TA ĐANG CHẠY TỚI ĐẬP CỬA!!' },
      { v: 'bang', cap: 'RẦM!! ĐỪNG LÀM SAI NỮA — MỞ CỬA RA!!' },
      { v: 'mirror', cap: 'SAI RỒI... ĐỪNG NHÌN VÀO GƯƠNG...' },
    ];
    var pick = severe
      ? (wrongScareCount % 2 === 1 ? rotation[1] : rotation[2])
      : rotation[(wrongScareCount - 1) % rotation.length];
    var finalCap = contextLabel ? (pick.cap + ' (' + contextLabel + ')') : pick.cap;
    return triggerJumpscare(pick.v, finalCap, { force: !!severe });
  }

  function triggerBoardSolvedAnimation() {
    var stage = $('.cork-stage');
    if (stage) {
      stage.classList.remove('is-solved-surge');
      void stage.offsetWidth;
      stage.classList.add('is-solved-surge');

      var oldSeal = $('.board-solved-fx', stage);
      if (oldSeal) oldSeal.remove();
      var fx = document.createElement('div');
      fx.className = 'board-solved-fx';
      fx.innerHTML =
        '<div class="bsfx-ring"></div>' +
        '<div class="bsfx-card">' +
          '<span class="bsfx-kicker">PYTHON FROZENSET · 3/3 MÂU THUẪN KHỚP</span>' +
          '<strong>🔓 ĐÃ PHÁ KHÓA HẦM KHO TẦNG TRỆT</strong>' +
          '<span>Bản lề cửa hầm đang mở — kéo xuống soi đèn pin ngay!</span>' +
        '</div>';
      stage.appendChild(fx);
      setTimeout(function () {
        if (fx.parentNode) fx.parentNode.removeChild(fx);
      }, 2200);
    }

    if (window.NoirSound && window.NoirSound.playBoardSolvedChord) {
      window.NoirSound.playBoardSolvedChord();
    }
    setTimeout(function () {
      if (window.NoirSound && window.NoirSound.doorCreak) window.NoirSound.doorCreak();
      var cellar = $('#cellarSection');
      if (cellar) {
        cellar.classList.add('is-just-unlocked');
        if (cellar.scrollIntoView) cellar.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setTimeout(function () { cellar.classList.remove('is-just-unlocked'); }, 2200);
      }
    }, 1050);
  }

  function triggerSubliminalFlash(caption) {
    if (!jumpscareEnabled || reducedMotion || scareActive) return false;
    var overlay = $('#jumpscareOverlay');
    var cv = $('#jumpscareCanvas');
    if (!overlay || !cv) return false;
    scareActive = true;
    overlay.hidden = false;
    document.body.classList.add('micro-shake');
    if (window.NoirSound && window.NoirSound.subliminalThud) {
      window.NoirSound.subliminalThud();
    }
    if (window.DossierArt && window.DossierArt.renderJumpscareFrame) {
      window.DossierArt.renderJumpscareFrame(cv, 'subliminal', 0.25, caption || '');
    }
    setTimeout(function () {
      overlay.hidden = true;
      document.body.classList.remove('micro-shake');
      scareActive = false;
    }, 170);
    return true;
  }

  function initHorrorFlicker() {
    if (reducedMotion) return;
    var h1 = $('.hero-copy h1');
    if (h1) {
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
        }, 260);
      }, 17000);
    }

    // Tâm lý "False Calm": đang yên lặng đọc hồ sơ bỗng mất điện + bước chân chạy hoặc 1 khung hình lướt qua 140ms
    var eerieBeat = 0;
    setInterval(function () {
      if (!jumpscareEnabled || scareActive || document.hidden) return;
      if ($('#introCurtain')) return;
      eerieBeat++;
      if (eerieBeat % 3 === 0) {
        triggerSubliminalFlash('CÔ TA ĐANG ĐỨNG SAU CỬA...');
        return;
      }
      if (window.NoirSound) {
        if (eerieBeat % 2 === 1 && window.NoirSound.glassKnocks) {
          window.NoirSound.glassKnocks();
        } else if (window.NoirSound.footstepsSpatial) {
          window.NoirSound.footstepsSpatial();
        }
      }
      document.body.classList.add('lights-flicker');
      setTimeout(function () { document.body.classList.remove('lights-flicker'); }, 900);
    }, 48000);
  }

  function triggerObjectionFlash(label) {
    var existing = $('#objectionBanner');
    if (existing) existing.remove();
    var el = document.createElement('div');
    el.id = 'objectionBanner';
    el.className = 'objection-banner';
    el.innerHTML = '<span>⚡ ' + String(label || 'PHẢN BÁC!!') + '</span>';
    document.body.appendChild(el);
    document.body.classList.add('micro-shake');
    setTimeout(function () { document.body.classList.remove('micro-shake'); }, 280);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 880);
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
    triggerWrongAnswerScare: triggerWrongAnswerScare,
    triggerBoardSolvedAnimation: triggerBoardSolvedAnimation,
    triggerSubliminalFlash: triggerSubliminalFlash,
    triggerObjectionFlash: triggerObjectionFlash,
  };
})(typeof window !== 'undefined' ? window : globalThis);
