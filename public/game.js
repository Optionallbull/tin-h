/* ==========================================================================
   GAME.JS — ĐIỀU KHIỂN 5 CƠ CHẾ GIẢI ĐỐ PYTHON + SIMULACRA + GEMINI AI
   1. Soi hiện trường ảnh bằng UV Loupe (POST /api/inspect)
   2. Đối chiếu Camera vs Lời khai (POST /api/timeline)
   3. Khôi phục tin nhắn vỡ Simulacra (POST /api/reconstruct)
   4. Giải mã PIN điện thoại (POST /api/decrypt) + Nối Dây Đỏ (POST /api/connect)
   5. Hỏi cung AI Gemini / Python TF-IDF (POST /api/ask), Trợ Lý Pháp Y (POST /api/hint) & Phá Án (POST /api/solve)
   ========================================================================== */
(function () {
  'use strict';

  var STORAGE_PROGRESS = 'hs01_progress_v3';
  var STORAGE_GEMINI = 'hs01_gemini_v1';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  function esc(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function loadJson(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function saveJson(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  }

  function freshProgress() {
    return {
      readDocs: ['S1'],
      hotspots: [],          // ['F1', 'F2', 'F3']
      pythonAudit: false,    // PY1
      pythonDecode: false,   // PY2
      reconstructed: false,  // P0
      timelineFlagged: [],   // ['T_LAN', 'T_ANH_2']
      timelineSolved: false, // T1
      unlockedNote: null,    // P1
      links: [],             // 3 red-string links
      chats: {},
      solved: false,
      epilogue: '',
    };
  }

  var state = {
    caseData: null,
    activeTab: 'scene',
    activeDocId: 'S1',
    activePhoneApp: 'restore',
    shardSlots: [null, null, null],
    pinBuffer: '',
    selectedBoardId: null,
    activeSuspectId: 'lan',
    presentedClue: '',
    busyAsk: false,
    traces: [],
    progress: Object.assign(freshProgress(), loadJson(STORAGE_PROGRESS, {})),
    gemini: loadJson(STORAGE_GEMINI, { apiKey: '', model: 'gemini-2.5-flash' }),
  };

  function persistProgress() {
    saveJson(STORAGE_PROGRESS, state.progress);
    updateStatsUI();
  }

  function persistGemini() {
    saveJson(STORAGE_GEMINI, state.gemini);
    updateAiStatusUI();
  }

  function recordTrace(trace) {
    if (!trace || !trace.function) return;
    var now = new Date();
    var ts = now.toTimeString().slice(0, 8);
    state.traces.unshift({
      time: ts,
      fn: trace.function,
      concepts: trace.concepts || 'Python',
      result: trace.result || 'OK',
    });
    if (state.traces.length > 20) state.traces.pop();
    renderTraceLog();
  }

  function renderTraceLog() {
    var box = $('#pythonTraceLog');
    if (!box) return;
    if (state.traces.length === 0) {
      box.innerHTML = '<div class="trace-empty">Hãy thử bấm soi hiện trường, chạy kiểm toán Python, giải mã nhị phân/xâu, nối dây đỏ hoặc hỏi cung — tên hàm Python &amp; cấu trúc dữ liệu vừa chạy sẽ hiện ngay tại đây.</div>';
      return;
    }
    box.innerHTML = state.traces.map(function (t) {
      return (
        '<div class="trace-row">' +
          '<span>[' + esc(t.time) + '] <b>' + esc(t.fn) + '</b></span>' +
          '<span>(' + esc(t.concepts) + ') → <em>' + esc(t.result) + '</em></span>' +
        '</div>'
      );
    }).join('');
  }

  function getCollectedClues() {
    var list = state.progress.readDocs.slice();
    state.progress.hotspots.forEach(function (h) {
      if (list.indexOf(h) === -1) list.push(h);
    });
    if (state.progress.pythonAudit && list.indexOf('PY1') === -1) list.push('PY1');
    if (state.progress.pythonDecode && list.indexOf('PY2') === -1) list.push('PY2');
    if (state.progress.reconstructed && list.indexOf('P0') === -1) list.push('P0');
    if (state.progress.timelineSolved && list.indexOf('T1') === -1) list.push('T1');
    if (state.progress.unlockedNote && list.indexOf('P1') === -1) list.push('P1');
    return list;
  }

  async function apiRequest(path, method, payload, extraHeaders) {
    var headers = Object.assign({ 'content-type': 'application/json' }, extraHeaders || {});
    var opts = { method: method || 'GET', headers: headers };
    if (payload !== undefined) opts.body = JSON.stringify(payload);
    var res = await fetch(path, opts);
    var data = await res.json();
    if (data && data.python_trace) recordTrace(data.python_trace);
    if (!res.ok && data && data.error) throw new Error(data.error);
    return data;
  }

  function sfx(name) {
    if (window.NoirSound && typeof window.NoirSound[name] === 'function') {
      window.NoirSound[name]();
    }
  }

  var auditUseCode = true;
  var vmState = { playing: false, progress: 0, timer: null };
  var missionTargetTab = 'scene';

  function updateMissionBar() {
    var p = state.progress;
    var txt = $('#missionText');
    var btn = $('#missionJumpBtn');
    if (!txt || !btn) return;
    if (p.solved) {
      txt.textContent = '✓ HỒ SƠ ĐÃ KHÉP — Bạn đã phá giải trọn vẹn vụ án! Bấm để xem lại Thẻ Chứng Nhận Phá Án.';
      btn.textContent = 'Xem Chứng Nhận →';
      missionTargetTab = 'victory';
      return;
    }
    if (p.hotspots.length < 3) {
      txt.textContent = '01 · Rê đèn UV trên 2 ảnh pháp y và bấm thu giữ đủ 3 vật chứng (' + p.hotspots.length + '/3).';
      btn.textContent = 'Tới Tab 01 →';
      missionTargetTab = 'scene';
    } else if (!p.pythonAudit) {
      txt.textContent = '02 · Sửa lỗi & biên dịch code Python AST lọc 9 lệnh rút ruột 1,8 tỷ từ bảng SAO_KE.';
      btn.textContent = 'Tới Tab 02 →';
      missionTargetTab = 'timeline';
    } else if (!p.pythonDecode) {
      txt.textContent = '02 · Viết & biên dịch 3 biểu thức Python giải mã tem nhị phân và xâu đảo ngược log_ma.';
      btn.textContent = 'Tới Tab 02 →';
      missionTargetTab = 'timeline';
    } else if (!p.timelineSolved) {
      txt.textContent = '02 · Gắn cờ đúng 2 mốc Camera có lời khai mâu thuẫn rồi bấm Đối chiếu bằng Python.';
      btn.textContent = 'Tới Tab 02 →';
      missionTargetTab = 'timeline';
    } else if (!p.reconstructed) {
      txt.textContent = '03 · Vào Điện Thoại Simulacra ghép lại 3 mảnh tin nhắn bị hỏng (P0).';
      btn.textContent = 'Tới Tab 03 →';
      missionTargetTab = 'phone';
    } else if (!p.unlockedNote) {
      txt.textContent = '03 · Nhập mã PIN 4 chữ số vừa giải từ Python / Hộp thư thoại để mở tệp mật (P1).';
      btn.textContent = 'Tới Tab 03 →';
      missionTargetTab = 'phone';
    } else if (p.links.length < 3) {
      txt.textContent = '04 · Nối đủ 3 cặp Dây Đỏ mâu thuẫn trên Bảng Obsidian (' + p.links.length + '/3).';
      btn.textContent = 'Tới Tab 04 →';
      missionTargetTab = 'board';
    } else {
      txt.textContent = '05 · Đặt chứng cứ thép lên bàn chất vấn nghi phạm bằng Gemini AI và nộp Phiếu Phá Án!';
      btn.textContent = 'Tới Tab 05 →';
      missionTargetTab = 'interrogate';
    }
  }

  /* ------------------------------------------------------------------------
     CẬP NHẬT TOPBAR & TRẠNG THÁI AI
     ------------------------------------------------------------------------ */
  function updateStatsUI() {
    var spots = state.progress.hotspots.length;
    var pyDone = (state.progress.pythonAudit ? 1 : 0) + (state.progress.pythonDecode ? 1 : 0) + (state.progress.timelineSolved ? 1 : 0);
    var sim = (state.progress.reconstructed ? 1 : 0) + (state.progress.unlockedNote ? 1 : 0);
    var links = state.progress.links.length;
    var totalLinks = state.caseData ? state.caseData.total_links : 3;

    $('#statSpots').textContent = spots + '/3';
    $('#statPy').textContent = pyDone + '/3';
    $('#statSim').textContent = sim + '/2';
    $('#statLinks').textContent = links + '/' + totalLinks;

    $('#tabBadgeScene').textContent = spots + '/3';
    $('#tabBadgeTime').textContent = pyDone + '/3';
    $('#tabBadgePhone').textContent = sim + '/2';
    $('#tabBadgeBoard').textContent = links + '/' + totalLinks;
    $('#linkCountText').textContent = links + '/' + totalLinks;
    $('#hotspotStatus').textContent = spots === 3
      ? '✓ Đã thu giữ đủ 3/3 vật chứng hiện trường'
      : 'Đã thu giữ ' + spots + '/3 vật chứng hiện trường';
    updateMissionBar();
  }

  function updateAiStatusUI() {
    var serverReady = Boolean(state.caseData && state.caseData.gemini_server_ready);
    var hasClientKey = Boolean(state.gemini.apiKey && state.gemini.apiKey.trim());
    var dot = $('#aiStatusDot');
    var label = $('#aiStatusLabel');

    if (hasClientKey) {
      dot.classList.add('live');
      label.textContent = 'Gemini AI · Đã kết nối';
    } else if (serverReady) {
      dot.classList.add('live');
      label.textContent = 'Gemini AI · Máy chủ sẵn sàng';
    } else {
      dot.classList.remove('live');
      label.textContent = 'Nhập Gemini Key (Python TF-IDF)';
    }

    var notice = $('#geminiServerNotice');
    if (notice && serverReady && !hasClientKey) {
      notice.innerHTML =
        'Máy chủ Cloudflare Worker đã cấu hình sẵn <code>GEMINI_API_KEY</code> — bạn có thể hỏi cung bằng AI Gemini ngay! ' +
        'Nếu muốn dùng khóa cá nhân, dán vào ô dưới (chỉ lưu trong <code>localStorage</code>).';
    }
  }

  /* ------------------------------------------------------------------------
     CHUYỂN TAB BÀN ĐIỀU TRA
     ------------------------------------------------------------------------ */
  function switchTab(tabName) {
    state.activeTab = tabName;
    $$('.tab-btn').forEach(function (btn) {
      var on = btn.dataset.tab === tabName;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    $$('.tab-panel').forEach(function (panel) {
      var on = panel.id === 'panel-' + tabName;
      panel.hidden = !on;
      panel.classList.toggle('active', on);
    });
    if (tabName === 'board') renderBoard();
    else if (tabName === 'timeline') renderTimeline();
    else if (tabName === 'phone') renderPhone();
    else if (tabName === 'interrogate') {
      renderPresentPills();
      renderChat();
    }
  }

  /* ------------------------------------------------------------------------
     TAB 01: CÂU ĐỐ 1 (UV MAGNIFIER HOTSPOTS) + 6 TÀI LIỆU DARK NOIR
     ------------------------------------------------------------------------ */
  function renderForensicScenes() {
    var grid = $('#forensicGrid');
    if (!state.caseData || !grid) return;
    grid.innerHTML = state.caseData.forensic_scenes.map(function (sc) {
      var spotsHtml = sc.hotspots.map(function (sp) {
        var found = state.progress.hotspots.indexOf(sp.id) !== -1;
        return (
          '<button type="button" class="hotspot-btn' + (found ? ' found' : '') + '" ' +
            'data-spot="' + esc(sp.id) + '" style="left:' + sp.x + '%;top:' + sp.y + '%" ' +
            'title="' + esc(sp.label) + '" aria-label="Soi vật chứng ' + esc(sp.label) + '"></button>'
        );
      }).join('');
      return (
        '<article class="forensic-card">' +
          '<div class="forensic-stage" data-stage="' + esc(sc.id) + '">' +
            '<img class="forensic-photo" src="' + esc(sc.image) + '" alt="' + esc(sc.title) + '" loading="lazy">' +
            '<div class="forensic-loupe"></div>' +
            spotsHtml +
          '</div>' +
          '<div class="forensic-meta">' +
            '<strong>' + esc(sc.title) + '</strong>' +
            '<p>' + esc(sc.caption) + '</p>' +
          '</div>' +
        '</article>'
      );
    }).join('');

    // Hiệu ứng đèn soi UV bám theo con trỏ chuột trên từng ảnh hiện trường
    $$('.forensic-stage', grid).forEach(function (stage) {
      stage.addEventListener('pointermove', function (ev) {
        var r = stage.getBoundingClientRect();
        if (!r.width || !r.height) return;
        var lx = ((ev.clientX - r.left) / r.width) * 100;
        var ly = ((ev.clientY - r.top) / r.height) * 100;
        stage.style.setProperty('--lx', lx.toFixed(1) + '%');
        stage.style.setProperty('--ly', ly.toFixed(1) + '%');
      });
    });

    $$('.hotspot-btn', grid).forEach(function (btn) {
      btn.addEventListener('click', function () { inspectHotspot(btn.dataset.spot); });
    });

    renderHotspotFindings();
  }

  function renderHotspotFindings() {
    var box = $('#hotspotFindings');
    if (!state.caseData || !box) return;
    var allSpots = [];
    state.caseData.forensic_scenes.forEach(function (sc) {
      sc.hotspots.forEach(function (sp) { allSpots.push(sp); });
    });
    var foundSpots = allSpots.filter(function (sp) {
      return state.progress.hotspots.indexOf(sp.id) !== -1;
    });
    if (foundSpots.length === 0) {
      box.innerHTML = '';
      return;
    }
    box.innerHTML = foundSpots.map(function (sp) {
      return (
        '<div class="finding-card">' +
          '<span>' + esc(sp.code) + ' · ĐÃ THU GIỮ</span>' +
          '<strong>' + esc(sp.title) + '</strong>' +
          '<p>' + esc(sp.detail) + '</p>' +
        '</div>'
      );
    }).join('');
  }

  async function inspectHotspot(spotId) {
    try {
      var res = await apiRequest('/api/inspect', 'POST', { spot_id: spotId });
      if (res.found && state.progress.hotspots.indexOf(spotId) === -1) {
        sfx('shutter');
        state.progress.hotspots.push(spotId);
        persistProgress();
        renderForensicScenes();
      }
    } catch (err) {}
  }

  function renderDocSidebar() {
    var listEl = $('#docList');
    if (!state.caseData || !listEl) return;
    listEl.innerHTML = state.caseData.documents.map(function (doc) {
      var active = doc.id === state.activeDocId;
      var read = state.progress.readDocs.indexOf(doc.id) !== -1;
      return (
        '<button type="button" class="doc-item' + (active ? ' active' : '') + '" data-doc-id="' + esc(doc.id) + '">' +
          '<div class="doc-item-top">' +
            '<span>' + esc(doc.code) + '</span>' +
            (read ? '<span class="read-mark">✓ Đã xem</span>' : '<span>Chưa mở</span>') +
          '</div>' +
          '<span class="doc-item-title">' + esc(doc.title) + '</span>' +
          '<span class="doc-item-sub">' + esc(doc.date) + ' · ' + esc(doc.category_label) + '</span>' +
        '</button>'
      );
    }).join('');

    $$('.doc-item', listEl).forEach(function (btn) {
      btn.addEventListener('click', function () { openDocument(btn.dataset.docId); });
    });
  }

  function openDocument(docId) {
    state.activeDocId = docId;
    if (state.progress.readDocs.indexOf(docId) === -1) {
      state.progress.readDocs.push(docId);
      persistProgress();
    }
    renderDocSidebar();

    var doc = state.caseData.documents.find(function (d) { return d.id === docId; });
    if (!doc) return;

    var viewer = $('#docViewer');
    var mediaHtml = doc.image
      ? '<figure class="sheet-plate-wrap">' +
          '<img class="sheet-photo" src="' + esc(doc.image) + '" alt="' + esc(doc.title) + '" loading="lazy">' +
          '<figcaption class="sheet-photo-hud">' + esc(doc.photo_caption || (doc.code + ' · ' + doc.date)) + '</figcaption>' +
        '</figure>'
      : '<div class="sheet-plate-wrap"><canvas id="docPlateCanvas" class="sheet-plate" width="560" height="260"></canvas></div>';

    viewer.innerHTML =
      '<div class="sheet-top">' +
        '<div>' +
          '<div class="sheet-code">' + esc(doc.code) + ' · ' + esc(doc.date) + '</div>' +
          '<h3 class="sheet-title">' + esc(doc.title) + '</h3>' +
        '</div>' +
        '<div class="sheet-stamp">' + esc(doc.stamp) + '</div>' +
      '</div>' +
      mediaHtml +
      '<p class="sheet-body">' + esc(doc.body) + '</p>' +
      '<div class="sheet-highlights">' +
        '<h4>Chi tiết mấu chốt</h4>' +
        '<ul>' + doc.highlights.map(function (h) { return '<li>' + esc(h) + '</li>'; }).join('') + '</ul>' +
      '</div>' +
      '<div class="sheet-footer">' +
        '<span>MÃ LƯU TRỮ: ' + esc(doc.id) + ' // ĐỐI CHIẾU CHÉO VỚI CAMERA &amp; ĐIỆN THOẠI</span>' +
        '<button type="button" class="btn btn-primary btn-sm" id="takeToAskBtn">Mang ' + esc(doc.id) + ' đi hỏi cung →</button>' +
      '</div>';

    if (!doc.image && window.DossierArt) {
      window.DossierArt.paintEvidencePlate($('#docPlateCanvas'), doc.art);
    }

    $('#takeToAskBtn').addEventListener('click', function () {
      state.presentedClue = doc.id;
      switchTab('interrogate');
    });
  }

  /* ------------------------------------------------------------------------
     TAB 02: CÂU ĐỐ 2 (ĐỐI CHIẾU CAMERA VS LỜI KHAI — PYTHON SET)
     ------------------------------------------------------------------------ */
  function renderTimeline() {
    var grid = $('#timelineGrid');
    if (!state.caseData || !grid) return;

    grid.innerHTML = state.caseData.timeline_events.map(function (ev) {
      var flagged = state.progress.timelineFlagged.indexOf(ev.id) !== -1;
      var media = ev.image
        ? '<div class="timeline-media"><img class="timeline-photo" src="' + esc(ev.image) + '" alt="' + esc(ev.cam) + '" loading="lazy"><span class="cam-hud">● REC ' + esc(ev.cam) + ' · ' + esc(ev.time) + '</span></div>'
        : '<canvas class="timeline-canvas" data-art="' + esc(ev.art) + '" width="560" height="260"></canvas>';
      return (
        '<article class="timeline-card' + (flagged ? ' flagged' : '') + '">' +
          media +
          '<div class="timeline-body">' +
            '<div class="timeline-top"><span>' + esc(ev.time) + '</span><span>' + esc(ev.cam) + '</span></div>' +
            '<strong>' + esc(ev.person) + '</strong>' +
            '<div class="timeline-fact"><strong>Camera ghi:</strong> ' + esc(ev.camera_fact) + '</div>' +
            '<div class="timeline-stmt">' + esc(ev.statement) + '</div>' +
            '<button type="button" class="flag-btn" data-tid="' + esc(ev.id) + '">' +
              (flagged ? '⚑ Đã gắn cờ mâu thuẫn (Bấm để bỏ)' : '○ Gắn cờ lời khai dối') +
            '</button>' +
          '</div>' +
        '</article>'
      );
    }).join('');

    $$('.timeline-canvas', grid).forEach(function (cv) {
      if (window.DossierArt) window.DossierArt.paintEvidencePlate(cv, cv.dataset.art);
    });

    $$('.flag-btn', grid).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.dataset.tid;
        var idx = state.progress.timelineFlagged.indexOf(id);
        if (idx === -1) state.progress.timelineFlagged.push(id);
        else state.progress.timelineFlagged.splice(idx, 1);
        persistProgress();
        renderTimeline();
      });
    });

    if (state.progress.timelineSolved) {
      var fb = $('#timelineFeedback');
      fb.className = 'feedback-bar ok';
      fb.textContent = '✓ Đã xác nhận bằng chứng T1: Chị Lan (14:04 · 12p08s vs khai 2–3p) và Hồ Quốc Anh (21:46 · xe đậu đầu ngõ vs nhắn về Quận 7).';
    }
  }

  async function verifyTimeline() {
    var fb = $('#timelineFeedback');
    try {
      var res = await apiRequest('/api/timeline', 'POST', { flagged: state.progress.timelineFlagged });
      if (res.verified) {
        sfx('compileOk');
        state.progress.timelineSolved = true;
        persistProgress();
        fb.className = 'feedback-bar ok';
        fb.textContent = '✓ ' + res.message;
      } else {
        sfx('compileErr');
        fb.className = 'feedback-bar err';
        fb.textContent = '✕ ' + res.message;
      }
    } catch (err) {
      fb.className = 'feedback-bar err';
      fb.textContent = err.message;
    }
  }

  var loopAnimTimer = null;
  function animateLedgerSteps(steps) {
    var box = $('#pyLoopVis');
    if (!box || !steps || !steps.length) return;
    if (loopAnimTimer) clearInterval(loopAnimTimer);
    box.hidden = false;
    box.innerHTML =
      '<div class="loop-vis-head">' +
        '<span>VÒNG LẶP: for gd in SAO_KE (12 bản ghi)</span>' +
        '<span id="loopCounter">tong_rut_ruot = 0 triệu</span>' +
      '</div>' +
      '<div class="loop-rows">' +
        steps.map(function (st, idx) {
          return (
            '<div class="loop-row" id="lrow-' + idx + '">' +
              '<span>' + esc(st.ma_gd) + ' · ' + esc(st.nguoi_nhan) + '</span>' +
              '<span>' + (st.co_phieu_nhap_kho ? 'Có phiếu' : 'Không phiếu') + ' · ' + esc(st.so_tien) + 'tr</span>' +
            '</div>'
          );
        }).join('') +
      '</div>';

    var idx = 0;
    loopAnimTimer = setInterval(function () {
      if (idx >= steps.length) {
        clearInterval(loopAnimTimer);
        loopAnimTimer = null;
        return;
      }
      var st = steps[idx];
      var row = $('#lrow-' + idx);
      if (row) {
        row.classList.add('scanning');
        setTimeout(function (el, matched) {
          el.classList.remove('scanning');
          el.classList.add(matched ? 'hit' : 'skip');
        }, 120, row, st.matched);
      }
      var cnt = $('#loopCounter');
      if (cnt) cnt.textContent = 'tong_rut_ruot = ' + st.running_total + ' triệu';
      idx++;
    }, 90);
  }

  async function submitPyAudit(ev) {
    ev.preventDefault();
    var out = $('#pyAuditOutput');
    var payload = auditUseCode
      ? { code: $('#pyCustomCode').value }
      : { receiver: $('#pyRecv').value, operator: $('#pyOp').value, receipt_flag: $('#pyRcpt').value };

    try {
      var res = await apiRequest('/api/python-audit', 'POST', payload);
      if (!res.compiled) {
        sfx('compileErr');
        out.className = 'py-output err';
        out.innerHTML = '<strong>✕ Lỗi biên dịch Python (ast.parse):</strong><br><code>' + esc(res.syntax_error || res.message) + '</code>';
        $('#pyLoopVis').hidden = true;
        return;
      }
      sfx(res.solved ? 'compileOk' : 'compileErr');
      out.className = 'py-output ' + (res.solved ? 'ok' : 'err');
      out.innerHTML =
        '<strong>' + (res.solved ? '✓ ' : '✕ ') + esc(res.message) + '</strong>' +
        '<code class="sql-line">AST đã biên dịch: ' + esc(res.ast_summary) + '  |  SQL: ' + esc(res.sql_equiv) + '</code>' +
        '<div>Kết quả chạy vòng lặp: <strong>' + esc(res.count) + ' giao dịch khớp</strong> · Tổng: <strong>' + esc(res.total_million) + ' triệu</strong></div>';
      animateLedgerSteps(res.steps || []);
      if (res.solved) {
        state.progress.pythonAudit = true;
        persistProgress();
      }
    } catch (err) {
      sfx('compileErr');
      out.className = 'py-output err';
      out.textContent = err.message;
    }
  }

  async function submitPyDecode(ev) {
    ev.preventDefault();
    var out = $('#pyDecodeOutput');
    try {
      var res = await apiRequest('/api/python-decode', 'POST', {
        expr_drug: $('#exprDrug').value,
        expr_account: $('#exprAcc').value,
        expr_pin: $('#exprPin').value,
      });
      sfx(res.solved ? 'compileOk' : 'compileErr');
      var o = res.outputs || {};
      out.className = 'py-output ' + (res.solved ? 'ok' : 'err');
      out.innerHTML =
        '<strong>' + (res.solved ? '✓ ' : '✕ ') + esc(res.message) + '</strong>' +
        '<code class="sql-line">&gt;&gt;&gt; ma_thuoc = ' + esc(JSON.stringify(o.drug)) +
        '  |  tai_khoan = ' + esc(JSON.stringify(o.account)) +
        '  |  ma_pin = ' + esc(JSON.stringify(o.pin)) + '</code>';
      if (res.solved) {
        state.progress.pythonDecode = true;
        persistProgress();
      }
    } catch (err) {
      sfx('compileErr');
      out.className = 'py-output err';
      out.textContent = err.message;
    }
  }

  /* ------------------------------------------------------------------------
     TAB 03: ĐIỆN THOẠI SIMULACRA (KHÔI PHỤC TIN NHẮN VỠ + HỘP THƯ THOẠI + PIN)
     ------------------------------------------------------------------------ */
  function stopVoicemail() {
    vmState.playing = false;
    if (vmState.timer) { clearInterval(vmState.timer); vmState.timer = null; }
  }

  function renderPhone() {
    if (!state.caseData) return;
    stopVoicemail();
    var phone = state.caseData.phone;
    var puzzle = state.caseData.corrupted_chat;
    var screen = $('#phoneScreen');

    $$('.papp-btn').forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.papp === state.activePhoneApp);
    });

    if (state.activePhoneApp === 'restore') {
      var shardMap = {};
      puzzle.shards.forEach(function (sh) { shardMap[sh.id] = sh.text; });

      if (state.progress.reconstructed) {
        var restoredOrder = ['A', 'B', 'C'];
        screen.innerHTML =
          '<div class="chat-thread corrupted">' +
            '<div class="thread-head"><span>' + esc(puzzle.thread_title) + '</span><span class="thread-tag">ĐÃ KHÔI PHỤC · P0</span></div>' +
            puzzle.context_slots.map(function (item) {
              var text = item.fixed ? item.text : shardMap[restoredOrder[item.slot - 1]];
              return (
                '<div class="msg-bubble">' +
                  '<div class="msg-meta"><strong>' + esc(item.from) + '</strong><span>' + esc(item.time) + '</span></div>' +
                  '<div>' + esc(text) + '</div>' +
                '</div>'
              );
            }).join('') +
          '</div>' +
          '<button type="button" class="btn btn-primary btn-sm" id="takeP0Btn">Mang bằng chứng P0 đi hỏi cung →</button>';

        $('#takeP0Btn').addEventListener('click', function () {
          state.presentedClue = 'P0';
          switchTab('interrogate');
        });
      } else {
        var usedIds = state.shardSlots.filter(Boolean);
        var slotsHtml = puzzle.context_slots.map(function (item) {
          if (item.fixed) {
            return (
              '<div class="msg-bubble">' +
                '<div class="msg-meta"><strong>' + esc(item.from) + '</strong><span>' + esc(item.time) + '</span></div>' +
                '<div>' + esc(item.text) + '</div>' +
              '</div>'
            );
          }
          var picked = state.shardSlots[item.slot - 1];
          return (
            '<button type="button" class="slot-box' + (picked ? ' filled' : '') + '" data-slot="' + item.slot + '">' +
              '<div class="msg-meta"><strong>' + esc(item.from) + ' · Ô #' + item.slot + '</strong><span>' + esc(item.time) + '</span></div>' +
              '<div>' + (picked ? esc(shardMap[picked]) : '[LỖI DỮ LIỆU #' + item.slot + '] ' + esc(item.hint)) + '</div>' +
            '</button>'
          );
        }).join('');

        var shardsHtml = puzzle.shards.map(function (sh) {
          var isUsed = usedIds.indexOf(sh.id) !== -1;
          return (
            '<button type="button" class="shard-btn' + (isUsed ? ' used' : '') + '" data-shard="' + esc(sh.id) + '" ' + (isUsed ? 'disabled' : '') + '>' +
              '<strong>Mảnh ' + esc(sh.id) + ':</strong> ' + esc(sh.text) +
            '</button>'
          );
        }).join('');

        screen.innerHTML =
          '<div class="chat-thread corrupted">' +
            '<div class="thread-head"><span>' + esc(puzzle.thread_title) + '</span><span class="thread-tag">SIMULACRA RESTORE</span></div>' +
            slotsHtml +
          '</div>' +
          '<div class="shard-bank">' +
            '<div class="msg-meta"><span>BẤM CHỌN LẦN LƯỢT 3 MẢNH BÊN DƯỚI (BẤM VÀO Ô ĐỂ XÓA)</span></div>' +
            shardsHtml +
          '</div>' +
          '<div style="display:flex;gap:8px;margin-top:4px">' +
            '<button type="button" class="btn btn-primary btn-sm" style="flex:1" id="verifyRestoreBtn">Khôi phục bằng Python</button>' +
            '<button type="button" class="btn btn-ghost btn-sm" id="clearRestoreBtn">Xếp lại</button>' +
          '</div>' +
          '<div id="restoreStatus" class="pin-status"></div>';

        $$('.shard-btn', screen).forEach(function (btn) {
          btn.addEventListener('click', function () {
            sfx('pinKey');
            var emptyIdx = state.shardSlots.indexOf(null);
            if (emptyIdx !== -1) {
              state.shardSlots[emptyIdx] = btn.dataset.shard;
              renderPhone();
            }
          });
        });
        $$('.slot-box', screen).forEach(function (btn) {
          btn.addEventListener('click', function () {
            var idx = Number(btn.dataset.slot) - 1;
            state.shardSlots[idx] = null;
            renderPhone();
          });
        });
        $('#clearRestoreBtn').addEventListener('click', function () {
          state.shardSlots = [null, null, null];
          renderPhone();
        });
        $('#verifyRestoreBtn').addEventListener('click', submitReconstruct);
      }
    } else if (state.activePhoneApp === 'calls') {
      var fam = phone.zalo_family;
      var vmCall = phone.calls[0];
      var otherCalls = phone.calls.slice(1);
      screen.innerHTML =
        '<div class="voicemail-box">' +
          '<div class="msg-meta"><strong>HỘP THƯ THOẠI · ' + esc(vmCall.name) + '</strong><span>' + esc(vmCall.time) + '</span></div>' +
          '<div class="voicemail-ctrl">' +
            '<button type="button" class="vm-play-btn" id="vmPlayBtn">▶ Phát</button>' +
            '<canvas id="voicemailWave" class="vm-wave" width="320" height="46"></canvas>' +
          '</div>' +
          '<div id="vmCaption" class="vm-caption">Bấm "▶ Phát" hoặc kéo thanh sóng âm để nghe gỡ băng hộp thư thoại của Luật sư Trần Minh...</div>' +
        '</div>' +
        otherCalls.map(function (c) {
          return (
            '<div class="call-row">' +
              '<strong>' + esc(c.name) + ' · ' + esc(c.number) + '</strong>' +
              '<div class="call-meta">' + esc(c.time) + ' · ' + esc(c.duration) + '</div>' +
              '<p class="call-note">' + esc(c.transcript) + '</p>' +
            '</div>'
          );
        }).join('') +
        '<div class="chat-thread">' +
          '<div class="thread-head"><span>' + esc(fam.thread) + '</span><span class="thread-tag">' + esc(fam.tag) + '</span></div>' +
          fam.messages.map(function (m) {
            return (
              '<div class="msg-bubble">' +
                '<div class="msg-meta"><strong>' + esc(m.from) + '</strong><span>' + esc(m.time) + '</span></div>' +
                '<div>' + esc(m.text) + '</div>' +
              '</div>'
            );
          }).join('') +
        '</div>';

      var waveCv = $('#voicemailWave');
      var vmCap = $('#vmCaption');
      var vmBtn = $('#vmPlayBtn');
      var vmLines = [
        { at: 0.0, text: '[00:01] “Anh Phúc ơi, giữ sức khỏe tối nay nhé...”' },
        { at: 0.34, text: '[00:03] “Đúng 09:00 sáng ngày 14 tháng 04 (14/04) anh qua Văn phòng Công chứng Tân An...”' },
        { at: 0.7, text: '[00:06] “...để ký bản di chúc mới và bàn giao hồ sơ kiểm toán Gia Hưng nhé anh.”' },
      ];
      function updateVmUI() {
        if (window.DossierArt) window.DossierArt.drawWaveform(waveCv, vmState.progress, vmState.playing);
        var line = vmLines[0].text;
        for (var i = 0; i < vmLines.length; i++) {
          if (vmState.progress >= vmLines[i].at) line = vmLines[i].text;
        }
        if (vmState.progress > 0) vmCap.textContent = line;
        vmBtn.textContent = vmState.playing ? '❚❚ Dừng' : '▶ Phát';
      }
      updateVmUI();
      vmBtn.addEventListener('click', function () {
        if (vmState.playing) {
          stopVoicemail();
          updateVmUI();
          return;
        }
        if (vmState.progress >= 1) vmState.progress = 0;
        vmState.playing = true;
        sfx('pinKey');
        vmState.timer = setInterval(function () {
          vmState.progress = Math.min(1, vmState.progress + 0.025);
          updateVmUI();
          if (vmState.progress >= 1) {
            stopVoicemail();
            updateVmUI();
          }
        }, 120);
      });
      waveCv.addEventListener('click', function (ev) {
        var r = waveCv.getBoundingClientRect();
        if (!r.width) return;
        vmState.progress = Math.max(0.02, Math.min(1, (ev.clientX - r.left) / r.width));
        updateVmUI();
      });
    } else {
      if (state.progress.unlockedNote) {
        var note = state.progress.unlockedNote;
        screen.innerHTML =
          '<div class="chat-thread corrupted">' +
            '<div class="thread-head"><span>' + esc(note.title) + '</span><span class="thread-tag">ĐÃ GIẢI MÃ · P1</span></div>' +
            note.content.map(function (m) {
              return (
                '<div class="msg-bubble">' +
                  '<div class="msg-meta"><strong>' + esc(m.from) + '</strong><span>' + esc(m.time) + '</span></div>' +
                  '<div>' + esc(m.text) + '</div>' +
                '</div>'
              );
            }).join('') +
          '</div>' +
          '<button type="button" class="btn btn-primary btn-sm" id="takeP1Btn">Mang bằng chứng P1 đi hỏi cung →</button>';

        $('#takeP1Btn').addEventListener('click', function () {
          state.presentedClue = 'P1';
          switchTab('interrogate');
        });
      } else {
        var dots = state.pinBuffer.padEnd(4, '•').split('').join(' ');
        screen.innerHTML =
          '<div class="pin-box">' +
            '<strong>' + esc(phone.locked_note.title) + '</strong>' +
            '<p class="call-note" style="margin-top:6px">' + esc(phone.locked_note.locked_preview) + '</p>' +
            '<div class="pin-display" id="pinDisplay">' + esc(dots) + '</div>' +
            '<div class="pin-pad">' +
              ['1','2','3','4','5','6','7','8','9','Xóa','0','Mở'].map(function (k) {
                return '<button type="button" class="pin-key" data-key="' + esc(k) + '">' + esc(k) + '</button>';
              }).join('') +
            '</div>' +
            '<div id="pinStatus" class="pin-status"></div>' +
          '</div>';

        $$('.pin-key', screen).forEach(function (btn) {
          btn.addEventListener('click', function () { handlePinKey(btn.dataset.key); });
        });
      }
    }

    // Cập nhật bảng thẻ bằng chứng điện thoại bên phải
    var badges = [];
    if (state.progress.reconstructed) {
      badges.push('<div class="unlocked-banner"><strong>✓ Đã khôi phục tin nhắn vỡ P0:</strong> Số 0907 334 417 (trùng SĐT Nguyễn Thị Hạnh trong TL-05) đã đặt cọc 80 triệu ép Chị Lan đổi thuốc ngăn CN.</div>');
    }
    if (state.progress.unlockedNote) {
      badges.push('<div class="unlocked-banner"><strong>✓ Đã giải mã Ghi chú mật P1:</strong> ' + esc(state.progress.unlockedNote.summary) + '</div>');
    }
    $('#phoneBadges').innerHTML = badges.join('');
  }

  async function submitReconstruct() {
    var st = $('#restoreStatus');
    if (state.shardSlots.indexOf(null) !== -1) {
      sfx('compileErr');
      if (st) st.textContent = 'Hãy xếp đủ cả 3 mảnh vào 3 ô bị hỏng trước khi khôi phục.';
      return;
    }
    try {
      var res = await apiRequest('/api/reconstruct', 'POST', { order: state.shardSlots });
      if (res.restored) {
        sfx('compileOk');
        state.progress.reconstructed = true;
        persistProgress();
        renderPhone();
      } else if (st) {
        sfx('glitch');
        st.textContent = res.message;
      }
    } catch (err) {
      sfx('glitch');
      if (st) st.textContent = err.message;
    }
  }

  async function handlePinKey(key) {
    sfx('pinKey');
    if (key === 'Xóa') {
      state.pinBuffer = state.pinBuffer.slice(0, -1);
      renderPhone();
      return;
    }
    if (key === 'Mở') {
      await submitPin();
      return;
    }
    if (state.pinBuffer.length < 4) {
      state.pinBuffer += key;
      var disp = $('#pinDisplay');
      if (disp) disp.textContent = state.pinBuffer.padEnd(4, '•').split('').join(' ');
      if (state.pinBuffer.length === 4) await submitPin();
    }
  }

  async function submitPin() {
    var st = $('#pinStatus');
    if (state.pinBuffer.length !== 4) {
      sfx('compileErr');
      if (st) st.textContent = 'Nhập đủ 4 chữ số (DDMM).';
      return;
    }
    try {
      var res = await apiRequest('/api/decrypt', 'POST', { pin: state.pinBuffer });
      if (res.unlocked && res.note) {
        sfx('compileOk');
        state.progress.unlockedNote = res.note;
        state.pinBuffer = '';
        persistProgress();
        renderPhone();
        renderVerdictForm();
      } else {
        sfx('glitch');
        if (st) st.textContent = res.message || 'Sai mã PIN.';
        state.pinBuffer = '';
        var disp = $('#pinDisplay');
        if (disp) disp.textContent = '• • • •';
      }
    } catch (err) {
      sfx('glitch');
      if (st) st.textContent = err.message;
    }
  }

  /* ------------------------------------------------------------------------
     TAB 04: BẢNG DÂY ĐỎ OBSIDIAN (CANVAS2D + PYTHON FROZENSET)
     ------------------------------------------------------------------------ */
  function renderBoard() {
    if (!state.caseData) return;
    var pins = state.caseData.board_pins;
    var links = state.progress.links;
    var linkedIds = {};
    links.forEach(function (lk) { (lk.pair || []).forEach(function (id) { linkedIds[id] = true; }); });

    if (window.DossierArt) {
      window.DossierArt.paintCorkboard($('#corkCanvas'), pins, links, state.selectedBoardId);
    }

    var nodesEl = $('#boardNodes');
    nodesEl.innerHTML = pins.map(function (p) {
      var sel = p.id === state.selectedBoardId ? ' selected' : '';
      var lnk = linkedIds[p.id] ? ' linked' : '';
      return (
        '<button type="button" class="pin-card' + sel + lnk + '" data-pin="' + esc(p.id) + '" style="left:' + p.x + '%;top:' + p.y + '%">' +
          '<strong>' + esc(p.label) + '</strong>' +
          '<span>' + esc(p.sub) + '</span>' +
        '</button>'
      );
    }).join('');

    $$('.pin-card', nodesEl).forEach(function (btn) {
      btn.addEventListener('click', function () { handlePinClick(btn.dataset.pin); });
    });

    var dedEl = $('#deductionList');
    if (links.length === 0) {
      dedEl.innerHTML = '<p class="muted">Chưa có dây đỏ nào. Hãy chọn 2 thẻ tài liệu mâu thuẫn để máy chủ Python xác nhận.</p>';
    } else {
      dedEl.innerHTML = links.map(function (lk) {
        return (
          '<article class="deduction-card">' +
            '<strong>' + esc(lk.pair.join(' ↔ ')) + ' · ' + esc(lk.title) + '</strong>' +
            '<p>' + esc(lk.insight) + '</p>' +
          '</article>'
        );
      }).join('');
    }
  }

  async function handlePinClick(pinId) {
    var fb = $('#boardFeedback');
    if (!state.selectedBoardId) {
      sfx('pinKey');
      state.selectedBoardId = pinId;
      fb.className = 'feedback-inline';
      fb.textContent = 'Đang chọn ' + pinId + ' — bấm thẻ thứ hai để kéo dây đỏ...';
      renderBoard();
      return;
    }
    if (state.selectedBoardId === pinId) {
      state.selectedBoardId = null;
      fb.className = 'feedback-inline';
      fb.textContent = 'Đã bỏ chọn. Chọn thẻ thứ nhất trên bảng...';
      renderBoard();
      return;
    }

    var a = state.selectedBoardId, b = pinId;
    state.selectedBoardId = null;
    try {
      var res = await apiRequest('/api/connect', 'POST', { a: a, b: b });
      if (res.matched && res.link) {
        sfx('stringSnap');
        if (!state.progress.links.some(function (x) { return x.id === res.link.id; })) {
          state.progress.links.push(res.link);
          persistProgress();
        }
        fb.className = 'feedback-inline';
        fb.textContent = '✓ ' + res.message;
      } else {
        sfx('compileErr');
        fb.className = 'feedback-inline err';
        fb.textContent = '✕ ' + res.message;
      }
    } catch (err) {
      sfx('compileErr');
      fb.className = 'feedback-inline err';
      fb.textContent = err.message;
    }
    renderBoard();
  }

  /* ------------------------------------------------------------------------
     TAB 05: HỎI CUNG AI GEMINI (4 CHÂN DUNG CANVAS2D) & PHIẾU PHÁ ÁN
     ------------------------------------------------------------------------ */
  function renderSuspectStrip() {
    var strip = $('#suspectStrip');
    if (!state.caseData || !strip) return;
    strip.innerHTML = state.caseData.suspects.map(function (s) {
      var active = s.id === state.activeSuspectId ? ' active' : '';
      var portraitEl = s.image
        ? '<div class="portrait-frame"><img class="suspect-photo" src="' + esc(s.image) + '" alt="' + esc(s.name) + '" loading="lazy"></div>'
        : '<canvas class="suspect-portrait" data-portrait="' + esc(s.portrait) + '" width="220" height="270"></canvas>';
      return (
        '<button type="button" class="suspect-card' + active + '" data-suspect="' + esc(s.id) + '">' +
          portraitEl +
          '<div class="suspect-meta">' +
            '<strong>' + esc(s.name) + '</strong>' +
            '<small>' + esc(s.role) + '</small>' +
          '</div>' +
        '</button>'
      );
    }).join('');

    $$('.suspect-portrait', strip).forEach(function (cv) {
      if (window.DossierArt) window.DossierArt.paintPortrait(cv, cv.dataset.portrait);
    });
    $$('.suspect-card', strip).forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.activeSuspectId = btn.dataset.suspect;
        renderSuspectStrip();
        renderChat();
      });
    });
  }

  function renderPresentPills() {
    var box = $('#presentCluePills');
    if (!state.caseData || !box) return;
    var labelMap = {
      F1: 'F1 · Viên K8 ngăn CN',
      F2: 'F2 · Hóa đơn Gia Hưng',
      F3: 'F3 · Viên V2 chân giường',
      PY1: 'PY1 · Kiểm toán 1,8 tỷ',
      PY2: 'PY2 · Giải mã K8 & HANH',
      P0: 'P0 · Tin nhắn 0907 334 417',
      T1: 'T1 · 2 Mốc Camera dối',
      P1: 'P1 · Tin nhắn mật 02/04',
    };
    var clues = getCollectedClues();
    box.innerHTML =
      '<button type="button" class="clue-pill' + (!state.presentedClue ? ' active' : '') + '" data-clue="">Không đính kèm</button>' +
      clues.map(function (cid) {
        var active = state.presentedClue === cid ? ' active' : '';
        return '<button type="button" class="clue-pill' + active + '" data-clue="' + esc(cid) + '">' + esc(labelMap[cid] || cid) + '</button>';
      }).join('');

    $$('.clue-pill', box).forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.presentedClue = btn.dataset.clue;
        renderPresentPills();
      });
    });
  }

  function renderChat() {
    if (!state.caseData) return;
    var suspect = state.caseData.suspects.find(function (s) { return s.id === state.activeSuspectId; });
    if (!suspect) return;

    $('#activeSuspectName').textContent = suspect.name;
    $('#activeSuspectRole').textContent = suspect.role + ' — ' + suspect.alibi;

    var history = state.progress.chats[suspect.id] || [];
    var log = $('#chatLog');
    var items = [
      '<div class="chat-msg model"><span class="msg-tag">LỜI MỞ ĐẦU · ' + esc(suspect.name.toUpperCase()) + '</span>' +
        esc(suspect.opening) + '</div>'
    ];
    history.forEach(function (m) {
      if (m.role === 'notice') {
        items.push('<div class="chat-notice">' + esc(m.text) + '</div>');
        return;
      }
      var tag = m.role === 'user'
        ? ('ĐIỀU TRA VIÊN' + (m.clue ? ' · ĐẶT CHỨNG CỨ ' + m.clue : ''))
        : (suspect.name.toUpperCase() + (m.mode === 'gemini' ? ' · GEMINI AI' : ' · PYTHON TF-IDF'));
      items.push('<div class="chat-msg ' + esc(m.role) + '"><span class="msg-tag">' + esc(tag) + '</span>' + esc(m.text) + '</div>');
    });

    log.innerHTML = items.join('');
    log.scrollTop = log.scrollHeight;

    var chips = $('#suggestionChips');
    chips.innerHTML = suspect.suggestions.map(function (q) {
      return '<button type="button" class="chip-q">' + esc(q) + '</button>';
    }).join('');
    $$('.chip-q', chips).forEach(function (btn) {
      btn.addEventListener('click', function () {
        $('#questionInput').value = btn.textContent;
        $('#questionInput').focus();
      });
    });
  }

  async function submitQuestion(ev) {
    ev.preventDefault();
    if (state.busyAsk || !state.caseData) return;
    var input = $('#questionInput');
    var question = input.value.trim();
    if (!question) return;

    var sid = state.activeSuspectId;
    var clue = state.presentedClue;
    var hist = state.progress.chats[sid] || [];
    var apiHistory = hist.filter(function (m) { return m.role === 'user' || m.role === 'model'; })
      .slice(-6)
      .map(function (m) { return { role: m.role, text: m.text }; });

    hist.push({ role: 'user', text: question, clue: clue });
    state.progress.chats[sid] = hist;
    input.value = '';
    renderChat();

    state.busyAsk = true;
    var sendBtn = $('#sendAskBtn');
    sendBtn.disabled = true;
    sendBtn.textContent = 'Đang hỏi...';

    try {
      var headers = {};
      if (state.gemini.apiKey && state.gemini.apiKey.trim()) headers['x-gemini-key'] = state.gemini.apiKey.trim();
      var res = await apiRequest('/api/ask', 'POST', {
        witness: sid,
        question: question,
        clues: getCollectedClues(),
        links: state.progress.links.map(function (l) { return l.title; }),
        history: apiHistory,
        presented_clue: clue,
        model: state.gemini.model || 'gemini-2.5-flash',
      }, headers);

      if (res.notice) hist.push({ role: 'notice', text: res.notice });
      hist.push({ role: 'model', text: res.answer, mode: res.mode });
      state.progress.chats[sid] = hist;
      persistProgress();

      var modeBadge = $('#chatModeBadge');
      modeBadge.className = 'mode-badge' + (res.mode === 'gemini' ? ' gemini' : '');
      modeBadge.textContent = res.mode === 'gemini' ? ('Gemini AI · ' + res.model) : 'Python TF-IDF';

      var pressBadge = $('#pressureBadge');
      var mapPress = { calm: 'Bình tĩnh', defensive: 'Phòng thủ', tense: 'Căng thẳng', cracking: 'Rạn nứt!' };
      pressBadge.className = 'pressure-badge' + (res.pressure === 'cracking' ? ' cracking' : '');
      pressBadge.textContent = mapPress[res.pressure] || 'Đang thẩm vấn';
    } catch (err) {
      hist.push({ role: 'notice', text: 'Lỗi: ' + err.message });
    } finally {
      state.busyAsk = false;
      sendBtn.disabled = false;
      sendBtn.textContent = 'Chất vấn';
      renderChat();
    }
  }

  /* ------------------------------------------------------------------------
     TRỢ LÝ PHÁP Y AI (GỢI Ý THEO TIẾN ĐỘ THẬT — POST /api/hint)
     ------------------------------------------------------------------------ */
  async function requestAdvisorHint() {
    var bar = $('#advisorBar');
    var txt = $('#advisorText');
    var tag = $('#advisorTag');
    bar.hidden = false;
    txt.textContent = 'Thượng úy Khoa đang phân tích các manh mối bạn đã thu thập...';

    try {
      var headers = {};
      if (state.gemini.apiKey && state.gemini.apiKey.trim()) headers['x-gemini-key'] = state.gemini.apiKey.trim();
      var res = await apiRequest('/api/hint', 'POST', {
        model: state.gemini.model || 'gemini-2.5-flash',
        progress: {
          hotspots: state.progress.hotspots,
          python_audit: state.progress.pythonAudit,
          python_decode: state.progress.pythonDecode,
          reconstructed: state.progress.reconstructed,
          timeline_solved: state.progress.timelineSolved,
          pin_unlocked: Boolean(state.progress.unlockedNote),
          links: state.progress.links.map(function (l) { return l.id; }),
        },
      }, headers);
      tag.textContent = res.mode === 'gemini' ? 'TRỢ LÝ PHÁP Y · GEMINI AI' : 'TRỢ LÝ PHÁP Y · PYTHON RULES';
      txt.textContent = res.hint;
    } catch (err) {
      txt.textContent = 'Không thể lấy gợi ý lúc này: ' + err.message;
    }
  }

  /* ------------------------------------------------------------------------
     PHIẾU KẾT LUẬN PHÁ ÁN (PYTHON /api/solve)
     ------------------------------------------------------------------------ */
  function renderVerdictForm() {
    if (!state.caseData) return;
    var opts = state.caseData.verdict_options;
    var selExec = $('#selExecutor');
    var selMast = $('#selMastermind');

    if (selExec.options.length === 0) {
      selExec.innerHTML = '<option value="">-- Chọn người trực tiếp đổi thuốc --</option>' +
        opts.executors.map(function (o) { return '<option value="' + esc(o.id) + '">' + esc(o.label) + '</option>'; }).join('');
    }
    if (selMast.options.length === 0) {
      selMast.innerHTML = '<option value="">-- Chọn kẻ chủ mưu đứng sau --</option>' +
        opts.masterminds.map(function (o) { return '<option value="' + esc(o.id) + '">' + esc(o.label) + '</option>'; }).join('');
    }

    var box = $('#proofCheckboxes');
    var prevChecked = $$('input[name="proof"]:checked', box).map(function (el) { return el.value; });
    box.innerHTML = opts.proofs.map(function (p) {
      var disabled = p.id === 'P1' && !state.progress.unlockedNote;
      var checked = prevChecked.indexOf(p.id) !== -1 ? ' checked' : '';
      return (
        '<label class="proof-opt" style="' + (disabled ? 'opacity:0.45' : '') + '">' +
          '<input type="checkbox" name="proof" value="' + esc(p.id) + '"' + checked + (disabled ? ' disabled' : '') + '>' +
          '<span>' + esc(p.label) + (disabled ? ' (Chưa giải mã PIN)' : '') + '</span>' +
        '</label>'
      );
    }).join('');

    $$('input[name="proof"]', box).forEach(function (chk) {
      chk.addEventListener('change', function () {
        if ($$('input[name="proof"]:checked', box).length > 2) chk.checked = false;
      });
    });

    if (state.progress.solved && state.progress.epilogue) {
      var resBox = $('#verdictResult');
      resBox.hidden = false;
      resBox.className = 'verdict-result win';
      resBox.innerHTML =
        '<div>' + esc(state.progress.epilogue) + '</div>' +
        '<button type="button" class="btn btn-primary btn-sm" id="reopenVictoryBtn" style="margin-top:10px">Mở Thẻ Chứng Nhận Phá Án (PNG) →</button>';
      var btn = $('#reopenVictoryBtn');
      if (btn) btn.addEventListener('click', openVictoryModal);
    }
  }

  function openVictoryModal() {
    var p = state.progress;
    var pyDone = (p.pythonAudit ? 1 : 0) + (p.pythonDecode ? 1 : 0) + (p.timelineSolved ? 1 : 0);
    var simDone = (p.reconstructed ? 1 : 0) + (p.unlockedNote ? 1 : 0);
    var score = p.hotspots.length + pyDone + simDone + p.links.length;
    var rank = score >= 10 ? 'S' : (score >= 6 ? 'A' : 'B');
    var stats = 'Soi ảnh ' + p.hotspots.length + '/3 · Python ' + pyDone + '/3 · Simulacra ' + simDone + '/2 · Dây đỏ ' + p.links.length + '/3';

    var badge = $('#victoryRankLabel');
    if (badge) badge.textContent = 'HẠNG ' + rank;
    var ep = $('#victoryEpilogue');
    if (ep) ep.textContent = p.epilogue || 'Hồ sơ 01 đã được khép lại. Toàn bộ chuỗi bằng chứng khớp hoàn toàn.';
    var cv = $('#victoryCardCanvas');
    if (cv && window.DossierArt) window.DossierArt.renderVictoryCard(cv, rank, stats);

    var dlg = $('#victoryModal');
    if (dlg && !dlg.open) dlg.showModal();
    sfx('victory');
  }

  async function submitVerdict(ev) {
    ev.preventDefault();
    var executor = $('#selExecutor').value;
    var mastermind = $('#selMastermind').value;
    var proofs = $$('input[name="proof"]:checked').map(function (el) { return el.value; });
    var resBox = $('#verdictResult');

    if (!executor || !mastermind || proofs.length !== 2) {
      sfx('compileErr');
      resBox.hidden = false;
      resBox.className = 'verdict-result err';
      resBox.textContent = 'Hãy chọn đủ: Người đổi thuốc, Chủ mưu và đúng 2 chứng cứ buộc tội.';
      return;
    }
    try {
      var res = await apiRequest('/api/solve', 'POST', { executor: executor, mastermind: mastermind, proofs: proofs });
      resBox.hidden = false;
      if (res.solved) {
        state.progress.solved = true;
        state.progress.epilogue = res.epilogue || res.message;
        persistProgress();
        renderVerdictForm();
        openVictoryModal();
      } else {
        sfx('compileErr');
        resBox.className = 'verdict-result err';
        resBox.textContent = res.message;
      }
    } catch (err) {
      sfx('compileErr');
      resBox.hidden = false;
      resBox.className = 'verdict-result err';
      resBox.textContent = err.message;
    }
  }

  /* ------------------------------------------------------------------------
     MODALS (GEMINI KEY + ĐỀ BÀI PYTHON 10-11 & TRACE)
     ------------------------------------------------------------------------ */
  function initModals() {
    var gModal = $('#geminiModal');
    var iModal = $('#infoModal');

    function openGemini() {
      $('#geminiKeyInput').value = state.gemini.apiKey || '';
      $('#geminiModelSelect').value = state.gemini.model || 'gemini-2.5-flash';
      $('#geminiTestStatus').hidden = true;
      gModal.showModal();
    }

    $('#openGeminiBtn').addEventListener('click', openGemini);
    $('#heroGeminiBtn').addEventListener('click', openGemini);
    $('#openInfoBtn').addEventListener('click', function () {
      renderTraceLog();
      iModal.showModal();
    });

    $$('[data-close]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var dlg = $('#' + btn.dataset.close);
        if (dlg && dlg.open) dlg.close();
      });
    });

    $('#geminiForm').addEventListener('submit', function (ev) {
      ev.preventDefault();
      state.gemini.apiKey = $('#geminiKeyInput').value.trim();
      state.gemini.model = $('#geminiModelSelect').value;
      persistGemini();
      var st = $('#geminiTestStatus');
      st.hidden = false;
      st.className = 'test-status ok';
      st.textContent = state.gemini.apiKey
        ? 'Đã lưu Gemini API Key vào localStorage. Bạn có thể hỏi cung & dùng Trợ Lý Pháp Y AI ngay!'
        : 'Đã chuyển về chế độ mặc định.';
    });

    $('#clearGeminiBtn').addEventListener('click', function () {
      state.gemini.apiKey = '';
      $('#geminiKeyInput').value = '';
      persistGemini();
      var st = $('#geminiTestStatus');
      st.hidden = false;
      st.className = 'test-status';
      st.textContent = 'Đã xóa khóa trên trình duyệt. Hệ thống sẽ dùng Python TF-IDF nội bộ.';
    });

    $('#testGeminiBtn').addEventListener('click', async function () {
      var st = $('#geminiTestStatus');
      var key = $('#geminiKeyInput').value.trim();
      var model = $('#geminiModelSelect').value;
      st.hidden = false;
      st.className = 'test-status';
      st.textContent = 'Đang kiểm tra kết nối Google Gemini API qua Python Worker...';
      try {
        var headers = key ? { 'x-gemini-key': key } : {};
        var res = await apiRequest('/api/gemini-test', 'POST', { model: model }, headers);
        if (res.ok) {
          state.gemini.apiKey = key;
          state.gemini.model = model;
          persistGemini();
          st.className = 'test-status ok';
          st.textContent = '✓ Thành công (' + res.model + '): ' + res.message;
        } else {
          st.className = 'test-status err';
          st.textContent = '✕ Chưa kết nối được: ' + res.message;
        }
      } catch (err) {
        st.className = 'test-status err';
        st.textContent = '✕ ' + err.message;
      }
    });
  }

  /* ------------------------------------------------------------------------
     KHỞI ĐỘNG ỨNG DỤNG
     ------------------------------------------------------------------------ */
  async function boot() {
    if (window.DossierArt) {
      window.DossierArt.installBrushTextures();
      window.DossierArt.paintBrandSeal($('#brandSeal'));
      window.DossierArt.startHeroOverlay($('#heroCanvas'));
    }

    initModals();

    var soundBtn = $('#soundToggleBtn');
    if (soundBtn && window.NoirSound) {
      soundBtn.addEventListener('click', function () {
        var on = window.NoirSound.toggle();
        soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
        soundBtn.textContent = on ? 'Âm thanh: Bật' : 'Âm thanh: Tắt';
        soundBtn.classList.toggle('btn-chip-teal', on);
      });
    }

    var jumpBtn = $('#missionJumpBtn');
    if (jumpBtn) {
      jumpBtn.addEventListener('click', function () {
        sfx('pinKey');
        if (missionTargetTab === 'victory') {
          openVictoryModal();
          return;
        }
        switchTab(missionTargetTab);
        var desk = $('#desk');
        if (desk && desk.scrollIntoView) desk.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    var auditModeBtn = $('#auditModeToggle');
    if (auditModeBtn) {
      auditModeBtn.addEventListener('click', function () {
        auditUseCode = !auditUseCode;
        $('#auditCodeWrap').hidden = !auditUseCode;
        $('#auditSelectWrap').hidden = auditUseCode;
        auditModeBtn.textContent = auditUseCode ? 'Đổi sang chọn nhanh' : 'Đổi sang gõ code Python';
      });
    }

    var auditHintBtn = $('#fillAuditHintBtn');
    if (auditHintBtn) {
      auditHintBtn.addEventListener('click', function () {
        var out = $('#pyAuditOutput');
        out.className = 'py-output';
        out.innerHTML =
          '<strong>Gợi ý cú pháp Python (Tin học 11):</strong> Dùng toán tử <code>and</code> để nối 2 điều kiện: đối tác phải là <code>"Gia Hưng"</code> và trạng thái phiếu nhập kho là <code>False</code> (viết hoa chữ F).<br>' +
          '<code class="sql-line">Mẫu: gd["nguoi_nhan"] == "..." and gd["co_phieu_nhap_kho"] == False</code>';
      });
    }

    var decodeHintBtn = $('#decodeHintBtn');
    if (decodeHintBtn) {
      decodeHintBtn.addEventListener('click', function () {
        var out = $('#pyDecodeOutput');
        out.className = 'py-output';
        out.innerHTML =
          '<strong>Gợi ý cú pháp Python (Tin học 10):</strong><br>' +
          '<code class="sql-line">1) Ghép 2 byte nhị phân thành ASCII: chr(int(byte1, 2)) + chr(int(byte2, 2))</code>' +
          '<code class="sql-line">2) Cắt xâu rồi đảo ngược bằng bước -1: log_ma[5:9][::-1]  và  log_ma[:4][::-1]</code>';
      });
    }

    var dlBtn = $('#downloadVictoryBtn');
    if (dlBtn) {
      dlBtn.addEventListener('click', function () {
        var cv = $('#victoryCardCanvas');
        if (!cv) return;
        var a = document.createElement('a');
        a.download = 'ho-so-01-chung-nhan-pha-an.png';
        a.href = cv.toDataURL('image/png');
        a.click();
      });
    }

    $$('.tab-btn').forEach(function (btn) {
      btn.addEventListener('click', function () { switchTab(btn.dataset.tab); });
    });
    $$('.papp-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.activePhoneApp = btn.dataset.papp;
        renderPhone();
      });
    });

    $('#pyAuditForm').addEventListener('submit', submitPyAudit);
    $('#pyDecodeForm').addEventListener('submit', submitPyDecode);
    $('#verifyTimelineBtn').addEventListener('click', verifyTimeline);
    $('#askForm').addEventListener('submit', submitQuestion);
    $('#verdictForm').addEventListener('submit', submitVerdict);
    $('#heroHintBtn').addEventListener('click', requestAdvisorHint);
    $('#deskHintBtn').addEventListener('click', requestAdvisorHint);
    $('#closeAdvisorBtn').addEventListener('click', function () { $('#advisorBar').hidden = true; });

    $('#resetProgressBtn').addEventListener('click', function () {
      if (!confirm('Xóa toàn bộ tiến độ điều tra hiện tại (giữ nguyên Gemini API Key)?')) return;
      state.progress = freshProgress();
      state.shardSlots = [null, null, null];
      state.selectedBoardId = null;
      state.presentedClue = '';
      persistProgress();
      renderForensicScenes();
      openDocument('S1');
      renderTimeline();
      renderPhone();
      renderBoard();
      renderChat();
      renderVerdictForm();
      var resBox = $('#verdictResult');
      if (resBox) resBox.hidden = true;
      var loopVis = $('#pyLoopVis');
      if (loopVis) loopVis.hidden = true;
      var cCode = $('#pyCustomCode');
      if (cCode) cCode.value = 'gd["nguoi_nhan"] == "Thép Miền Nam" or gd["co_phieu_nhap_kho"] == True';
      var eDrug = $('#exprDrug'), eAcc = $('#exprAcc'), ePin = $('#exprPin');
      if (eDrug) eDrug.value = 'chr(int(byte1, 2))';
      if (eAcc) eAcc.value = 'log_ma[5:9]';
      if (ePin) ePin.value = 'log_ma[:4]';
      var pyOut1 = $('#pyAuditOutput');
      if (pyOut1) { pyOut1.className = 'py-output'; pyOut1.innerHTML = '<span class="muted">Kết quả biên dịch AST, bộ đếm vòng lặp <code>for</code> từng dòng &amp; câu SQL lớp 11 sẽ hiện tại đây.</span>'; }
      var pyOut2 = $('#pyDecodeOutput');
      if (pyOut2) { pyOut2.className = 'py-output'; pyOut2.innerHTML = '<span class="muted">Python trên server sẽ biên dịch bằng <code>ast.parse()</code> và in kết quả thật (<code>&gt;&gt;&gt;</code>) của từng biểu thức — mã PIN xuất ra dùng để mở Điện thoại Simulacra!</span>'; }
    });

    try {
      state.caseData = await apiRequest('/api/case', 'GET');
      updateStatsUI();
      updateAiStatusUI();
      renderForensicScenes();
      openDocument(state.activeDocId);
      renderTimeline();
      renderPhone();
      renderBoard();
      renderSuspectStrip();
      renderPresentPills();
      renderChat();
      renderVerdictForm();
    } catch (err) {
      $('#docViewer').innerHTML = '<p class="muted">Không tải được dữ liệu từ Python Worker (/api/case): ' + esc(err.message) + '</p>';
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
