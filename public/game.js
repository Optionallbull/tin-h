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
      caesarSolved: false,   // C1 (ord/chr % 26)
      pythonAudit: false,    // PY1
      pythonDecode: false,   // PY2
      pythonSorted: false,   // PY3 (Bubble Sort O(n^2))
      reconstructed: false,  // P0
      timelineFlagged: [],   // ['T_LAN', 'T_ANH_2']
      timelineSolved: false, // T1
      unlockedNote: null,    // P1
      audioTuned: false,     // A1 (21:15 forensic audio filter)
      audioTranscript: [],
      links: [],             // 3 red-string links
      cellarSpots: [],       // ['CL1', 'CL2', 'CL3']
      highlights: [],        // [{ id, docCode, text, color }]
      chats: {},
      elapsedSec: 0,
      solved: false,
      epilogue: '',
      unlockAll: false,
      seenStageRecaps: [],
    };
  }

  var INITIAL_SORT_LOGS = [
    { id: 'L5', time: '21:46', mins: 1306, label: 'CAM-04 · Xe 51G-448.12 dừng tắt đèn đầu ngõ' },
    { id: 'L1', time: '14:04', mins: 844, label: 'CAM-02 · Cửa phòng tầng 2 mở trong 12 phút 08 giây' },
    { id: 'L3', time: '20:17', mins: 1217, label: 'DỮ LIỆU XÓA TẠM · Đoạn tin nhắn vỡ từ số lạ' },
    { id: 'L2', time: '18:20', mins: 1100, label: 'NHẬT KÝ GỌI · Hộp thư thoại từ Luật sư Trần Minh' },
    { id: 'L4', time: '21:15', mins: 1275, label: 'BĂNG GHI ÂM · Tín hiệu nhiễu phát ra từ tầng 2' },
  ];

  var state = {
    caseData: null,
    activeTab: 'scene',
    activeDocId: 'S1',
    activePhoneApp: 'restore',
    caesarShift: 0,
    sortOrder: INITIAL_SORT_LOGS.map(function (x) { return x.id; }),
    sortAnimating: false,
    tunerFreq: 420,
    tunerDenoise: 25,
    tunerListening: false,
    shardSlots: [null, null, null],
    pinBuffer: '',
    selectedBoardId: null,
    boardHoverPt: null,
    cellarMouse: { x: 480, y: 220 },
    cellarFoundDetails: {},
    activeSuspectId: 'lan',
    suspectPressure: 'calm',
    suspectBpm: 72,
    presentedClue: '',
    aiXrayOpen: false,
    lastAiXray: null,
    activeContradiction: null,
    busyAsk: false,
    traces: [],
    progress: Object.assign(freshProgress(), loadJson(STORAGE_PROGRESS, {})),
    gemini: loadJson(STORAGE_GEMINI, { apiKey: '', model: 'gemini-4-hydrogen' }),
  };
  if (!state.gemini || typeof state.gemini !== 'object') state.gemini = { apiKey: '', model: 'gemini-4-hydrogen' };
  if (['gemini-4-hydrogen', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemma-3-27b-it'].indexOf(state.gemini.model) === -1) {
    state.gemini.model = 'gemini-4-hydrogen';
    saveJson(STORAGE_GEMINI, state.gemini);
  }
  if (!Array.isArray(state.progress.highlights)) state.progress.highlights = [];
  if (!Array.isArray(state.progress.audioTranscript)) state.progress.audioTranscript = [];
  if (!Array.isArray(state.progress.cellarSpots)) state.progress.cellarSpots = [];
  if (state.progress.pythonSorted) state.sortOrder = ['L1', 'L2', 'L3', 'L4', 'L5'];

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
    if (state.traces.length > 36) state.traces.pop();
    renderTraceLog();
  }

  function renderTraceLog() {
    var box = $('#pythonTraceLog');
    if (!box) return;
    if (state.traces.length === 0) {
      box.innerHTML = '<div class="trace-empty">Hãy thử bấm soi hiện trường, xoay Caesar, biên dịch Python AST, chạy Bubble Sort, lọc băng 21:15, soi hầm kho hoặc hỏi cung — tên hàm Python &amp; cấu trúc dữ liệu vừa chạy sẽ hiện ngay tại đây.</div>';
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
    if (state.progress.caesarSolved && list.indexOf('C1') === -1) list.push('C1');
    if (state.progress.pythonAudit && list.indexOf('PY1') === -1) list.push('PY1');
    if (state.progress.pythonDecode && list.indexOf('PY2') === -1) list.push('PY2');
    if (state.progress.pythonSorted && list.indexOf('PY3') === -1) list.push('PY3');
    if (state.progress.reconstructed && list.indexOf('P0') === -1) list.push('P0');
    if (state.progress.timelineSolved && list.indexOf('T1') === -1) list.push('T1');
    if (state.progress.unlockedNote && list.indexOf('P1') === -1) list.push('P1');
    if (state.progress.audioTuned && list.indexOf('A1') === -1) list.push('A1');
    (state.progress.cellarSpots || []).forEach(function (c) {
      if (list.indexOf(c) === -1) list.push(c);
    });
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

  function sfx(name, arg) {
    if (window.NoirSound && typeof window.NoirSound[name] === 'function') {
      window.NoirSound[name](arg);
    }
  }
  function toast(title, detail, tone) {
    if (window.NoirFX && window.NoirFX.showToast) window.NoirFX.showToast(title, detail, tone);
  }
  function stamp(el, text, tone) {
    if (window.NoirFX && window.NoirFX.slamStamp) window.NoirFX.slamStamp(el, text, tone);
  }

  var auditUseCode = false;
  var auditStepMode = false;
  var stepState = { steps: [], idx: 0 };
  var vmState = { playing: false, progress: 0, timer: null };
  var missionTargetTab = 'scene';
  var pendingHighlightText = '';

  /* ------------------------------------------------------------------------
     SỔ TAY THÁM TỬ (HIGHLIGHT TỪ TÀI LIỆU → ĐƯA THẲNG VÀO PHÒNG THẨM VẤN)
     ------------------------------------------------------------------------ */
  function renderNotebook() {
    var list = $('#notebookList');
    var cnt = $('#notebookCount');
    var items = state.progress.highlights || [];
    if (cnt) cnt.textContent = String(items.length);
    if (!list) return;
    if (items.length === 0) {
      list.innerHTML = '<p class="muted" style="font-size:12.5px">Chưa có dòng đánh dấu nào. Bấm vào cụm từ gạch chân mờ hoặc bôi đen chữ trong hồ sơ <strong>TL-01 → TL-06</strong> để lưu manh mối.</p>';
      return;
    }
    list.innerHTML = items.map(function (it) {
      return (
        '<article class="nb-item col-' + esc(it.color || 'amber') + '">' +
          '<div class="nb-item-meta"><span>' + esc(it.docCode || 'HỒ SƠ') + '</span><span>' + esc((it.color || 'amber').toUpperCase()) + '</span></div>' +
          '<div class="nb-item-quote">“' + esc(it.text) + '”</div>' +
          '<div class="nb-item-actions">' +
            '<button type="button" class="btn btn-primary btn-sm" data-ask-quote="' + esc(it.id) + '">Chất vấn →</button>' +
            '<button type="button" class="btn-text" data-del-hl="' + esc(it.id) + '">Xóa</button>' +
          '</div>' +
        '</article>'
      );
    }).join('');

    $$('[data-ask-quote]', list).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var found = (state.progress.highlights || []).find(function (x) { return x.id === btn.dataset.askQuote; });
        if (!found) return;
        toggleNotebook(false);
        switchTab('interrogate');
        var qIn = $('#questionInput');
        if (qIn) {
          qIn.value = 'Giải thích về chi tiết trong ' + found.docCode + ': "' + found.text + '"?';
          qIn.focus();
        }
        sfx('paperRustle');
      });
    });
    $$('[data-del-hl]', list).forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.progress.highlights = (state.progress.highlights || []).filter(function (x) { return x.id !== btn.dataset.delHl; });
        persistProgress();
        renderNotebook();
        if (state.activeTab === 'scene') openDocument(state.activeDocId, true);
      });
    });
  }

  function addHighlight(docCode, text, color) {
    var clean = String(text || '').replace(/\s+/g, ' ').trim();
    if (!clean || clean.length < 2) return false;
    if (clean.length > 180) clean = clean.slice(0, 177) + '...';
    var exists = (state.progress.highlights || []).some(function (x) { return x.text === clean; });
    if (exists) return false;
    state.progress.highlights.unshift({
      id: 'hl_' + Date.now() + '_' + Math.floor(Math.random() * 999),
      docCode: docCode || 'TL',
      text: clean,
      color: color || 'amber',
    });
    persistProgress();
    renderNotebook();
    sfx('highlightScratch');
    toast('+ Đã lưu vào Sổ Tay Thám Tử', '“' + clean + '” (' + (docCode || 'Hồ sơ') + ')', color || 'amber');
    return true;
  }

  function toggleNotebook(forceState) {
    var drawer = $('#notebookDrawer');
    if (!drawer) return;
    var show = typeof forceState === 'boolean' ? forceState : drawer.hidden;
    drawer.hidden = !show;
    if (show) {
      renderNotebook();
      sfx('paperRustle');
    }
  }

  /* ------------------------------------------------------------------------
     HỆ THỐNG KHÓA TIẾN TRÌNH 3 CHẶNG — KHÔNG LỘ BẰNG CHỨNG TRƯỚC KHI HOÀN THÀNH
     ------------------------------------------------------------------------ */
  function isTabUnlocked(tabName) {
    var p = state.progress;
    if (p.unlockAll || p.solved) return true;
    if (tabName === 'scene') return true;
    if (tabName === 'timeline') return p.hotspots.length >= 3 && p.caesarSolved;
    if (tabName === 'phone') return isTabUnlocked('timeline') && p.pythonAudit && p.pythonDecode && p.pythonSorted && p.timelineSolved;
    if (tabName === 'board') return isTabUnlocked('phone') && p.reconstructed && Boolean(p.unlockedNote) && p.audioTuned;
    if (tabName === 'interrogate') return isTabUnlocked('board') && p.links.length >= 3 && (p.cellarSpots || []).length >= 3;
    return false;
  }

  function getTabLockReason(tabName) {
    if (tabName === 'timeline') return 'Hoàn thành Chặng 1 (thu đủ 3/3 vật chứng UV & xoay Mật mã Caesar C1) để mở khóa Chặng 2!';
    if (tabName === 'phone') return 'Hoàn thành Chặng 2 (Python AST PY1, Giải mã PY2, Bubble Sort PY3 & Camera T1) để mở Điện Thoại Vỡ!';
    if (tabName === 'board') return 'Hoàn thành Điện Thoại Vỡ (khôi phục P0, mở PIN P1 & lọc Băng 21:15 A1) để mở Bảng Dây Đỏ!';
    if (tabName === 'interrogate') return 'Nối đủ 3/3 cặp Dây Đỏ và soi đèn pin tìm đủ 3/3 dấu vết Hầm Kho Tầng Trệt để mở Phòng Thẩm Vấn AI!';
    return 'Hoàn thành chặng hiện tại để mở niêm phong khu vực này.';
  }

  function isDocUnlocked(docId) {
    var p = state.progress;
    if (p.unlockAll || p.solved) return true;
    if (docId === 'S1') return true;
    if (docId === 'S2') return p.hotspots.indexOf('F1') !== -1 || p.hotspots.indexOf('F2') !== -1 || p.hotspots.length >= 3;
    if (docId === 'S3') return p.hotspots.length >= 3;
    if (docId === 'S4' || docId === 'S6') return Boolean(p.pythonAudit);
    if (docId === 'S5') return Boolean(p.timelineSolved);
    return false;
  }

  function getDocLockReason(docId) {
    if (docId === 'S2') return 'Soi kính lúp UV vào hộp chia thuốc ở Ảnh pháp y A để mở niêm phong TL-02.';
    if (docId === 'S3') return 'Hoàn thành soi đủ 3/3 vật chứng UV ở Chặng 1 để mở niêm phong TL-03.';
    if (docId === 'S4' || docId === 'S6') return 'Biên dịch thành công bài Kiểm toán Python ở Chặng 2 để mở niêm phong tài liệu này.';
    if (docId === 'S5') return 'Hoàn thành bài Đối chiếu Camera ở Chặng 2 để mở niêm phong biên bản lời khai TL-05.';
    return 'Tài liệu đang bị niêm phong. Hãy hoàn thành chặng hiện tại!';
  }

  var shiftClockTimer = null;
  function formatElapsed(sec) {
    var s = Math.max(0, Math.floor(Number(sec) || 0));
    var m = Math.floor(s / 60);
    var r = s % 60;
    return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0');
  }

  function updateShiftClockUI() {
    var el = $('#shiftClock');
    if (!el) return;
    if (state.progress.solved) {
      el.textContent = '05:30 · BÌNH MINH';
      el.classList.add('is-dawn');
      return;
    }
    el.classList.remove('is-dawn');
    var baseMin = 3 * 60 + 14;
    var addMin = Math.min(135, Math.floor((state.progress.elapsedSec || 0) / 15));
    var total = baseMin + addMin;
    var hh = String(Math.floor(total / 60)).padStart(2, '0');
    var mm = String(total % 60).padStart(2, '0');
    el.textContent = hh + ':' + mm;
  }

  function startShiftClock() {
    if (shiftClockTimer) clearInterval(shiftClockTimer);
    updateShiftClockUI();
    shiftClockTimer = setInterval(function () {
      if (document.hidden || state.progress.solved) return;
      state.progress.elapsedSec = (state.progress.elapsedSec || 0) + 1;
      if (state.progress.elapsedSec % 15 === 0) {
        saveJson(STORAGE_PROGRESS, state.progress);
        updateShiftClockUI();
      }
    }, 1000);
  }

  function updateMissionBar() {
    var p = state.progress;
    var txt = $('#missionText');
    var tag = $('#missionStageTag');
    var btn = $('#missionJumpBtn');
    var hdr = $('#headerStagePill');
    if (!txt || !btn) return;

    var ch1Done = p.hotspots.length >= 3 && p.caesarSolved;
    var ch2Done = ch1Done && p.pythonAudit && p.pythonDecode && p.pythonSorted && p.timelineSolved;
    var ch3Done = p.solved;

    var s1 = $('#chapStep1'), s2 = $('#chapStep2'), s3 = $('#chapStep3');
    if (s1) { s1.className = 'chapter-step ' + (ch1Done ? 'done' : 'active'); }
    if (s2) { s2.className = 'chapter-step ' + (ch2Done ? 'done' : (ch1Done || p.unlockAll ? 'active' : 'locked')); }
    if (s3) { s3.className = 'chapter-step ' + (ch3Done ? 'done' : (ch2Done || p.unlockAll ? 'active' : 'locked')); }

    if (p.solved) {
      if (tag) tag.textContent = 'HỒ SƠ ĐÃ KHÉP · BÌNH MINH 05:30 TÂN AN HÒA';
      if (hdr) hdr.textContent = 'ĐÃ PHÁ ÁN';
      txt.textContent = 'Bình minh 14/04 đã lên trên Tân An Hòa · Thời gian phá án: ' + formatElapsed(p.elapsedSec) + '. Bấm để xem lại Đoạn kết & Thẻ Chứng Nhận.';
      btn.textContent = 'Xem Chứng Nhận →';
      missionTargetTab = 'victory';
      return;
    }

    if (!ch1Done) {
      if (tag) tag.textContent = 'LỆNH GIAO · CHẶNG 1 / 3 · PHÒNG TẦNG 2';
      if (hdr) hdr.textContent = 'CHẶNG 1 / 3';
      txt.textContent = p.hotspots.length < 3
        ? 'Chặng 1A · Rê kính lúp UV trên 2 bức ảnh phòng tầng 2 để thu giữ đủ 3 vật chứng (' + p.hotspots.length + '/3).'
        : 'Chặng 1B · Xoay Vòng Mật Mã Caesar (ord/chr % 26) ngay bên dưới để giải dòng sáp đỏ sau khung tranh bé An!';
      btn.textContent = 'Tới Chặng 1 →';
      missionTargetTab = 'scene';
    } else if (!ch2Done) {
      if (tag) tag.textContent = 'LỆNH GIAO · CHẶNG 2 / 3 · DỮ LIỆU & CAMERA';
      if (hdr) hdr.textContent = 'CHẶNG 2 / 3';
      if (!p.pythonAudit) {
        txt.textContent = 'Chặng 2A · Chọn bộ lọc điều kiện Python trên bảng sao kê 12 giao dịch để khoanh vùng 9 lệnh chuyển khống & mở niêm phong tài chính.';
      } else if (!p.pythonDecode) {
        txt.textContent = 'Chặng 2B · Biên dịch 3 biểu thức Python (nhị phân ASCII & đảo xâu) để giải mã nhật ký văn phòng và tìm mã khóa.';
      } else if (!p.pythonSorted) {
        txt.textContent = 'Chặng 2C · Chạy thuật toán Sắp xếp nổi bọt Bubble Sort (Tin học 11) để khôi phục thứ tự 5 mốc đêm 13/04!';
      } else {
        txt.textContent = 'Chặng 2D · Đối chiếu các khung hình Camera đêm mưa để gắn cờ đúng 2 mốc bất thường.';
      }
      btn.textContent = 'Tới Chặng 2 →';
      missionTargetTab = 'timeline';
    } else if (!p.reconstructed || !p.unlockedNote || !p.audioTuned) {
      if (tag) tag.textContent = 'LỆNH GIAO · CHẶNG 3 / 3 · ĐIỆN THOẠI VỠ';
      if (hdr) hdr.textContent = 'CHẶNG 3 / 3';
      if (!p.reconstructed) {
        txt.textContent = 'Chặng 3A · Khôi phục đoạn tin nhắn bị nhiễu vỡ trong chiếc điện thoại rơi dưới gầm giường.';
      } else if (!p.unlockedNote) {
        txt.textContent = 'Chặng 3B · Nghe hộp thư thoại & nhập mã PIN 4 chữ số vừa giải được để mở tệp bị khóa.';
      } else {
        txt.textContent = 'Chặng 3C · Mở tab "Băng 21:15" trên Điện thoại Vỡ và kéo bộ lọc tần số để tách đoạn ghi âm cuối cùng!';
      }
      btn.textContent = 'Mở Điện Thoại →';
      missionTargetTab = 'phone';
    } else if (p.links.length < 3 || (p.cellarSpots || []).length < 3) {
      if (tag) tag.textContent = 'LỆNH GIAO · CHẶNG 3 / 3 · DÂY ĐỎ & HẦM KHO';
      if (hdr) hdr.textContent = 'CHẶNG 3 / 3';
      txt.textContent = p.links.length < 3
        ? 'Chặng 3D · Kéo dây đỏ nối đủ 3 cặp hồ sơ bác bỏ lẫn nhau (' + p.links.length + '/3) để mở khóa hầm kho tầng trệt.'
        : 'Chặng 3E · Chiếu đèn pin xuống Hầm Kho Tầng Trệt ngay dưới bảng dây đỏ tìm đủ 3 dấu vết cuối của bé Thiên An (' + (p.cellarSpots || []).length + '/3)!';
      btn.textContent = 'Tới Bảng & Hầm Kho →';
      missionTargetTab = 'board';
    } else {
      if (tag) tag.textContent = 'LỆNH GIAO · CHẶNG CUỐI · PHÒNG THẨM VẤN';
      if (hdr) hdr.textContent = 'CHẶNG CUỐI';
      txt.textContent = 'Đặt chứng cứ lên bàn đối chất, bấm ⚡ PHẢN BÁC khi nghi phạm nói dối và nộp Phiếu Kết Luận Phá Án!';
      btn.textContent = 'Vào Thẩm Vấn →';
      missionTargetTab = 'interrogate';
    }
  }

  /* ------------------------------------------------------------------------
     CẬP NHẬT TRẠNG THÁI CHẶNG, TAB KHÓA & AI
     ------------------------------------------------------------------------ */
  function updateStatsUI() {
    var spots = state.progress.hotspots.length;
    var ch1Count = spots + (state.progress.caesarSolved ? 1 : 0);
    var pyDone = (state.progress.pythonAudit ? 1 : 0) + (state.progress.pythonDecode ? 1 : 0) + (state.progress.pythonSorted ? 1 : 0) + (state.progress.timelineSolved ? 1 : 0);
    var sim = (state.progress.reconstructed ? 1 : 0) + (state.progress.unlockedNote ? 1 : 0) + (state.progress.audioTuned ? 1 : 0);
    var links = state.progress.links.length;
    var cellarCnt = (state.progress.cellarSpots || []).length;
    var totalLinks = state.caseData ? state.caseData.total_links : 3;

    var tabMap = {
      scene: { el: $('#tabBadgeScene'), val: ch1Count + '/4' },
      timeline: { el: $('#tabBadgeTime'), val: pyDone + '/4' },
      phone: { el: $('#tabBadgePhone'), val: sim + '/3' },
      board: { el: $('#tabBadgeBoard'), val: (links + cellarCnt) + '/' + (totalLinks + 3) },
      interrogate: { el: $('#tabBadgeAsk'), val: state.progress.solved ? '✓' : 'MỞ' },
    };

    $$('.tab-btn').forEach(function (btn) {
      var t = btn.dataset.tab;
      var unlocked = isTabUnlocked(t);
      btn.classList.toggle('is-locked', !unlocked);
      if (tabMap[t] && tabMap[t].el) {
        tabMap[t].el.textContent = unlocked ? tabMap[t].val : '🔒';
      }
    });

    var lc = $('#linkCountText');
    if (lc) lc.textContent = links + '/' + totalLinks;
    var cs = $('#cellarStatus');
    if (cs) {
      cs.textContent = cellarCnt === 3
        ? '✓ Đã soi đủ 3/3 dấu vết hầm kho — Đã mở Phòng Thẩm Vấn!'
        : 'Đã soi thấy ' + cellarCnt + '/3 dấu vết hầm kho';
    }
    var nbCnt = $('#notebookCount');
    if (nbCnt) nbCnt.textContent = String((state.progress.highlights || []).length);

    // Đếm tổng số manh mối & hồ sơ đã mở khóa để hiện lên HUD kiểu DossierVN
    var unlockedDocsCnt = ['S1', 'S2', 'S3', 'S4', 'S5', 'S6'].filter(isDocUnlocked).length;
    var cluesTotal =
      spots +
      (state.progress.caesarSolved ? 1 : 0) +
      (state.progress.pythonAudit ? 1 : 0) +
      (state.progress.pythonDecode ? 1 : 0) +
      (state.progress.pythonSorted ? 1 : 0) +
      (state.progress.timelineSolved ? 1 : 0) +
      (state.progress.reconstructed ? 1 : 0) +
      (state.progress.unlockedNote ? 1 : 0) +
      (state.progress.audioTuned ? 1 : 0) +
      links +
      cellarCnt;
    var recapCnt = $('#recapCount');
    if (recapCnt) recapCnt.textContent = String(cluesTotal);
    var hudDocs = $('#hudDocsCount');
    if (hudDocs) hudDocs.textContent = unlockedDocsCnt + ' / 6';
    var hudClues = $('#hudCluesCount');
    if (hudClues) hudClues.textContent = cluesTotal + ' / 17';

    var hs = $('#hotspotStatus');
    if (hs) {
      hs.textContent = spots === 3
        ? (state.progress.caesarSolved ? '✓ Hoàn tất Chặng 1 (3/3 UV + Caesar C1) — Chặng 2 đã mở!' : '✓ Đủ 3/3 vật chứng UV — Xoay Mật mã Caesar bên dưới!')
        : 'Đã thu giữ ' + spots + '/3 vật chứng phòng tầng 2';
    }
    updateShiftClockUI();
    updateMissionBar();
    checkStageRevealPopups();
  }

  /* ------------------------------------------------------------------------
     POPUP HÌNH CHỮ NHẬT SAU MỖI MÀN & BẢNG XEM LẠI HỒ SƠ ĐÃ TÌM (PHÍM R)
     ------------------------------------------------------------------------ */
  var STAGE_RECAP_DATA = {
    stage1: {
      badge: '✓ HOÀN THÀNH MÀN 1 / 4 · PHÒNG TẦNG 2',
      title: 'Không có bóng ma nào — Đây là vụ đầu độc dàn dựng',
      summary: 'Khám nghiệm ảnh hiện trường tầng 2 và giải mã dòng sáp đỏ sau bức tranh của bé Thiên An đã bác bỏ hoàn toàn giả thuyết "chết khiếp vì gặp ma".',
      points: [
        '<strong>Ngăn Chủ Nhật bị đánh tráo thuốc (F1):</strong> 6 ngăn còn lại đều là viên tim mạch tròn H5, duy nhất ngăn CN chứa viên an thần ức chế hô hấp liều tử vong mã <strong>K8</strong>.',
        '<strong>Nguồn gốc thuốc độc (F2):</strong> Hóa đơn VAT số <strong>MT-0304</strong> ngày 03/04 cho thấy đơn vị mua vỉ thuốc K8 là <strong>Công ty TNHH Gia Hưng</strong>.',
        '<strong>Dàn dựng bóng ma (F3):</strong> Dưới gầm giường rơi thêm 1 viên K8, chiếc loa siêu nhỏ phát 3 tiếng gõ kính và 3 dấu chân ướt cỡ 19cm in bằng đế giày vải nhúng nước.',
        '<strong>Mật mã sáp đỏ (C1):</strong> Dịch ngược Caesar <code>k = 3</code> (3 tiếng gõ kính) mở ra vị trí bí mật 7 năm trước: <strong>CUA HAM TANG TRET</strong> (Cửa hầm tầng trệt).',
      ],
      clues: [
        { code: 'F1 · VẬT CHỨNG', title: 'Viên độc dược K8 ngăn Chủ Nhật', desc: 'Gây ức chế hô hấp & cảm giác ngạt thở cấp.' },
        { code: 'F2 · HÓA ĐƠN', title: 'Biên lai MT-0304 · Công ty Gia Hưng', desc: 'Mua vỉ K8 ngày 03/04 tại Nhà thuốc Minh Tâm.' },
        { code: 'F3 · GẦM GIƯỜNG', title: 'Viên K8 rơi + loa gõ kính + dấu chân giả', desc: 'Chứng minh màn kịch bóng ma bé An là giả mạo.' },
        { code: 'C1 · CAESAR k=3', title: 'Mật mã “CUA HAM TANG TRET”', desc: 'Chỉ thẳng xuống hầm kho tầng trệt bỏ hoang.' },
      ],
      nextHint: 'Sang Tab 02 (Python & Camera) để kiểm toán dòng tiền Công ty Gia Hưng, giải mã nhật ký mở trộm email văn phòng và lật tẩy lời khai dối trước Camera!',
      nextTab: 'timeline',
      nextBtnLabel: 'Bước sang Màn 2: Dữ Liệu & Camera →',
    },
    stage2: {
      badge: '✓ HOÀN THÀNH MÀN 2 / 4 · DỮ LIỆU & CAMERA',
      title: '1,8 tỷ rút ruột, kẻ mở trộm email & hai lời khai dối',
      summary: 'Mã nguồn Python kiểm toán sổ sách, giải mã nhật ký máy văn phòng và đối chiếu 4 khung hình camera đã khoanh vùng rõ động cơ và hai người nói dối đêm 13/04.',
      points: [
        '<strong>Rút ruột 1,8 tỷ (PY1):</strong> 9 lệnh chuyển tiền <strong>không có phiếu nhập kho</strong> (200tr × 9 = 1.800 triệu) đã chảy sang <strong>Công ty Gia Hưng</strong> — đúng ngay trước hạn chót sáng <strong>14/04</strong> ông Phúc định lập Quỹ Thiên An (<code>TL-04</code>).',
        '<strong>Kẻ mở trộm Email (PY2):</strong> Chuỗi <code>log_ma</code> giải mã ra tài khoản <strong>HANH</strong> mở trộm thư Luật sư lúc <code>14:10</code> ngày <code>02/04</code> (trùng sổ bảo vệ văn phòng <code>TL-06</code>) và lộ mã PIN điện thoại <strong>1404</strong>.',
        '<strong>Hai lời khai dối trước Camera (T1 & PY3):</strong> <strong>Bà Lan</strong> ở trong phòng ngủ tầng 2 tới <strong>12 phút 08 giây</strong> lúc 14:04 (dù khai chỉ vào 2–3 phút), còn xe <strong>Hồ Quốc Anh</strong> vẫn đậu tắt đèn đầu ngõ lúc 21:46 (dù nhắn đã về Quận 7).',
      ],
      clues: [
        { code: 'PY1 · SAO KÊ', title: '9 lệnh rút ruột 1,8 tỷ sang Gia Hưng', desc: 'Đã mở niêm phong TL-04 (Di chúc 14/04) & TL-06 (Email).' },
        { code: 'PY2 · GIẢI MÃ', title: 'Mã thuốc K8 · Tài khoản HANH · PIN 1404', desc: 'Dùng PIN 1404 để mở tệp mật trên Điện thoại vỡ.' },
        { code: 'PY3 · BUBBLE SORT', title: 'Trình tự chuẩn 5 mốc đêm 13/04', desc: '14:04 → 18:20 → 20:17 → 21:15 → 21:46.' },
        { code: 'T1 · CAMERA SET', title: 'Lật tẩy 2 lời khai dối (Lan & Quốc Anh)', desc: 'Đã mở niêm phong TL-05 (Lời khai & SĐT 0907 334 417).' },
      ],
      nextHint: 'Sang Tab 03 (Điện Thoại Vỡ) để khôi phục tin nhắn tống tiền bị hỏng, nhập mã PIN 4 số vừa giải ở Python PY2 để mở ghi chú mật và lọc băng ghi âm 21:15!',
      nextTab: 'phone',
      nextBtnLabel: 'Bước sang Màn 3: Điện Thoại Vỡ →',
    },
    stage3: {
      badge: '✓ HOÀN THÀNH MÀN 3 / 4 · ĐIỆN THOẠI VỠ',
      title: 'Bí mật 7 năm dưới hầm kho & cuộc tống tiền tàn nhẫn',
      summary: 'Chiếc điện thoại vỡ dưới gầm giường đã ghép trọn bức tranh tội ác: ai trực tiếp đổi thuốc dưới áp lực, ai đứng sau giật dây và ông Phúc đã nói gì lúc 21:15.',
      points: [
        '<strong>Đoạn chat tống tiền (P0):</strong> Số <strong>0907 334 417</strong> (SĐT kê khai trong <code>TL-05</code>) đã dùng <strong>80 triệu cọc mổ tim của bé Nhi</strong> để ép bà Lan đổi viên K8 và đặt loa gõ kính — nói dối rằng đó chỉ là thuốc ngủ sâu. Trớ trêu thay, chính ông Phúc đã ký sẵn 200 triệu cứu bé Nhi sáng 14/04!',
        '<strong>Tin nhắn mật ngày 02/04 (P1):</strong> Ngay sau khi mở trộm email thấy bức tranh sáp đỏ tố cáo, Hạnh hoảng loạn thừa nhận với Quốc Anh chuyện <strong>khóa nhốt bé Thiên An trong hầm kho tầng trệt 7 năm trước</strong> và lên kế hoạch dàn dựng ma ám trước sáng 14/04.',
        '<strong>Băng ghi âm 21:15 (A1):</strong> Lọc dải tần <code>820Hz</code> chứng minh 3 tiếng gõ kính phát ra từ loa Bluetooth gầm giường — và giây phút cuối đời, ông Phúc chỉ nghẹn ngào gọi tên bé An chứ không hề sợ hãi.',
      ],
      clues: [
        { code: 'P0 · SIMULACRA', title: 'Tin nhắn tống tiền 80tr mổ tim bé Nhi', desc: 'Số 0907 334 417 ép bà Lan tráo thuốc & đặt loa.' },
        { code: 'P1 · PIN 1404', title: 'Tin nhắn mật 02/04 thú nhận khóa hầm kho', desc: 'Bằng chứng thép phơi bày bí mật 7 năm trước.' },
        { code: 'A1 · LỌC BĂNG', title: 'Băng 21:15 · Loa Bluetooth 820Hz', desc: 'Khẳng định tiếng gõ kính là giả & lưu lời ông Phúc.' },
      ],
      nextHint: 'Sang Tab 04 (Bảng Dây Đỏ & Hầm Kho) để nối đủ 3 cặp chứng cứ mâu thuẫn, phá ổ khóa hầm kho tầng trệt và soi tìm 3 di vật của bé Thiên An!',
      nextTab: 'board',
      nextBtnLabel: 'Bước sang Màn 4: Bảng Dây Đỏ & Hầm Kho →',
    },
    stage4: {
      badge: '✓ HOÀN THÀNH MÀN 4 / 4 · HẦM KHO TẦNG TRỆT',
      title: 'Toàn bộ sự thật 7 năm đã sáng tỏ — Sẵn sàng đối chất!',
      summary: 'Chuỗi 3 cặp dây đỏ mâu thuẫn đã khép kín và chùm đèn pin dưới hầm kho tầng trệt đã thu giữ đủ 3 di vật cuối cùng của bé Hồ Thiên An từ đêm mưa 14/04/2019.',
      points: [
        '<strong>Chuỗi 3 dây đỏ (3/3):</strong> Kết nối trọn vẹn nguồn độc dược <code>K8</code> (<code>TL-01 ↔ TL-02</code>), hai lời khai ngoại phạm dối (<code>TL-03 ↔ TL-05</code>) và kẻ biết trước hạn chót công chứng 14/04 (<code>TL-04 ↔ TL-06</code>).',
        '<strong>3 dấu vết dưới hầm kho (HẦM-01 → 03):</strong> 7 vết cào móng tay nhỏ sau cánh cửa gỗ, hộp bút sáp đỏ đã mòn cụt đầu và mẩu giấy học sinh trong khe tường giả: <em>“Ông nội ơi đừng khóc, An ngủ ngoan rồi.”</em>',
        '<strong>Đủ căn cứ phá án 100%:</strong> Bạn đã có đủ bằng chứng logic để đối chất 4 nhân vật trong nhà và điền chính xác Người trực tiếp đổi thuốc, Kẻ chủ mưu và 2 bằng chứng buộc tội chủ mưu!',
      ],
      clues: [
        { code: '3/3 DÂY ĐỎ', title: 'Khép kín 3 cặp chứng cứ mâu thuẫn', desc: 'Độc dược K8 · Ngoại phạm dối · Động cơ 14/04.' },
        { code: 'HẦM-01', title: '7 vết cào nhỏ sau cánh cửa gỗ hầm', desc: 'Dấu vết bé An cố gọi cứu đêm 14/04/2019.' },
        { code: 'HẦM-02', title: 'Hộp bút sáp đỏ 12 màu đã mòn', desc: 'Trùng nét vẽ bức tranh & mật mã Caesar.' },
        { code: 'HẦM-03', title: 'Mẩu giấy “An ngủ ngoan rồi”', desc: 'Lời nhắn cuối cùng giấu sau khe tường giả.' },
      ],
      nextHint: 'Bước vào Tab 05 (Phòng Thẩm Vấn AI) để đập chứng cứ phản bác nghi phạm và nộp Phiếu Kết Luận Phá Án!',
      nextTab: 'interrogate',
      nextBtnLabel: 'Bước vào Chặng Cuối: Phòng Thẩm Vấn →',
    },
  };

  var stageRevealNextTab = null;
  var pendingRevealTimer = null;

  function openStageReveal(stageKey) {
    var data = STAGE_RECAP_DATA[stageKey];
    var modal = $('#stageRevealModal');
    if (!data || !modal) return;
    $('#srBadge').textContent = data.badge;
    $('#srTitle').textContent = data.title;
    $('#srSummary').textContent = data.summary;
    $('#srPoints').innerHTML = data.points.map(function (pt) { return '<li>' + pt + '</li>'; }).join('');
    $('#srNextHint').textContent = data.nextHint;
    $('#srClueCards').innerHTML = data.clues.map(function (c) {
      return (
        '<div class="wrm-clue-item">' +
          '<div class="wrm-clue-top"><span class="wrm-clue-code">' + esc(c.code) + '</span></div>' +
          '<strong>' + esc(c.title) + '</strong>' +
          '<p>' + esc(c.desc) + '</p>' +
        '</div>'
      );
    }).join('');
    stageRevealNextTab = data.nextTab;
    var pBtn = $('#srProceedBtn');
    if (pBtn) pBtn.textContent = data.nextBtnLabel || 'Tiếp tục →';

    if (!modal.open && modal.showModal) {
      sfx('paperRustle');
      modal.showModal();
    }
  }

  function checkStageRevealPopups() {
    if (state.progress.unlockAll || state.progress.solved) return;
    var seen = state.progress.seenStageRecaps || [];
    var s1Done = (state.progress.hotspots || []).length >= 3 && state.progress.caesarSolved;
    var s2Done = s1Done && state.progress.pythonAudit && state.progress.pythonDecode && state.progress.pythonSorted && state.progress.timelineSolved;
    var s3Done = s2Done && state.progress.reconstructed && Boolean(state.progress.unlockedNote) && state.progress.audioTuned;
    var s4Done = s3Done && (state.progress.links || []).length >= 3 && (state.progress.cellarSpots || []).length >= 3;

    var toShow = null;
    if (s4Done && seen.indexOf('stage4') === -1) toShow = 'stage4';
    else if (s3Done && seen.indexOf('stage3') === -1) toShow = 'stage3';
    else if (s2Done && seen.indexOf('stage2') === -1) toShow = 'stage2';
    else if (s1Done && seen.indexOf('stage1') === -1) toShow = 'stage1';

    if (!toShow) return;
    seen.push(toShow);
    state.progress.seenStageRecaps = seen;
    saveJson(PROGRESS_KEY, state.progress);

    if (pendingRevealTimer) clearTimeout(pendingRevealTimer);
    // Chờ nhẹ để không đè lên popup jumpscare nếu vừa kích hoạt xong
    pendingRevealTimer = setTimeout(function () {
      var hp = $('#horrorPopup');
      var delayMore = (hp && !hp.hidden) ? 1450 : 0;
      setTimeout(function () { openStageReveal(toShow); }, delayMore);
    }, 680);
  }

  function renderRecapModal() {
    var p = state.progress;
    var s1Done = (p.hotspots || []).length >= 3 && p.caesarSolved;
    var s2Done = s1Done && p.pythonAudit && p.pythonDecode && p.pythonSorted && p.timelineSolved;
    var s3Done = s2Done && p.reconstructed && Boolean(p.unlockedNote) && p.audioTuned;
    var s4Done = s3Done && (p.links || []).length >= 3 && (p.cellarSpots || []).length >= 3;

    var pillsEl = $('#recapStagePills');
    if (pillsEl) {
      var defs = [
        { k: 'stage1', lbl: 'Màn 1 · Phòng Tầng 2', done: s1Done || p.unlockAll },
        { k: 'stage2', lbl: 'Màn 2 · Python & Camera', done: s2Done || p.unlockAll },
        { k: 'stage3', lbl: 'Màn 3 · Điện Thoại Vỡ', done: s3Done || p.unlockAll },
        { k: 'stage4', lbl: 'Màn 4 · Bảng Dây Đỏ & Hầm', done: s4Done || p.unlockAll },
      ];
      pillsEl.innerHTML = defs.map(function (d) {
        return '<button type="button" class="recap-pill' + (d.done ? ' is-done' : '') + '" data-replay-stage="' + d.k + '">' +
          (d.done ? '✓ ' : '🔒 ') + d.lbl + (d.done ? ' (Xem tóm tắt)' : '') +
        '</button>';
      }).join('');
      $$('.recap-pill.is-done', pillsEl).forEach(function (btn) {
        btn.addEventListener('click', function () {
          var rm = $('#recapModal');
          if (rm && rm.open) rm.close();
          openStageReveal(btn.dataset.replayStage);
        });
      });
    }

    // Tổng hợp diễn biến cốt truyện CHỈ gồm phần người chơi ĐÃ tự tìm ra
    var chapters = [];
    chapters.push({
      title: 'Khởi đầu · Đêm giỗ thứ 7 tại Tân An Hòa (22:15)',
      text: '7 năm sau đêm mưa bé Hồ Thiên An (9 tuổi) mất tích, ông Hồ Văn Phúc đột ngột tắt thở trên giường tầng 2. Cả nhà sợ hãi vì 3 vết chân ướt cỡ 19cm và 3 tiếng gõ kính trong mưa, nhưng sáng 14/04 ông có hẹn công chứng bản di chúc mới.',
    });
    if (s1Done || p.unlockAll) {
      chapters.push({ title: 'Màn 1 · ' + STAGE_RECAP_DATA.stage1.title, text: STAGE_RECAP_DATA.stage1.summary + ' (Thu giữ K8 ngăn CN, hóa đơn Gia Hưng MT-0304, loa gõ kính giả và mật mã CUA HAM TANG TRET).' });
    }
    if (s2Done || p.unlockAll) {
      chapters.push({ title: 'Màn 2 · ' + STAGE_RECAP_DATA.stage2.title, text: STAGE_RECAP_DATA.stage2.summary + ' (1,8 tỷ rút ruột sang Gia Hưng, tài khoản HANH mở trộm email 02/04, PIN 1404, bà Lan & Quốc Anh khai dối camera).' });
    }
    if (s3Done || p.unlockAll) {
      chapters.push({ title: 'Màn 3 · ' + STAGE_RECAP_DATA.stage3.title, text: STAGE_RECAP_DATA.stage3.summary + ' (0907 334 417 khống chế bà Lan bằng 80tr mổ tim bé Nhi; tin nhắn 02/04 lộ chuyện khóa hầm kho 7 năm trước; loa 820Hz giả tiếng gõ kính).' });
    }
    if (s4Done || p.unlockAll) {
      chapters.push({ title: 'Màn 4 · ' + STAGE_RECAP_DATA.stage4.title, text: STAGE_RECAP_DATA.stage4.summary });
    }

    var chapEl = $('#recapStoryChapters');
    if (chapEl) {
      chapEl.innerHTML = chapters.map(function (ch) {
        return '<article class="recap-chapter"><h4>' + esc(ch.title) + '</h4><p>' + esc(ch.text) + '</p></article>';
      }).join('');
    }

    // Danh sách chi tiết mọi bằng chứng đã thu giữ
    var found = [];
    if ((p.hotspots || []).indexOf('F1') !== -1) found.push({ code: 'F1 · UV', title: 'Viên thuốc độc K8 trong ngăn Chủ Nhật', desc: 'Đánh tráo thay viên tim mạch H5.' });
    if ((p.hotspots || []).indexOf('F2') !== -1) found.push({ code: 'F2 · UV', title: 'Hóa đơn MT-0304 · Công ty TNHH Gia Hưng', desc: 'Mua vỉ độc dược K8 ngày 03/04.' });
    if ((p.hotspots || []).indexOf('F3') !== -1) found.push({ code: 'F3 · UV', title: 'Viên K8 rơi + loa gõ kính + dấu giày 19cm', desc: 'Bằng chứng dàn dựng bóng ma bé Thiên An.' });
    if (p.caesarSolved) found.push({ code: 'C1 · CAESAR', title: 'Mật mã sáp đỏ “CUA HAM TANG TRET”', desc: 'Dịch ngược k = 3 theo 3 nhịp gõ kính.' });
    if (p.pythonAudit) found.push({ code: 'PY1 · SAO KÊ', title: '9 lệnh chuyển khống 1,8 tỷ sang Gia Hưng', desc: 'Không có phiếu nhập kho (loại GD-09 hợp lệ).' });
    if (p.pythonDecode) found.push({ code: 'PY2 · PYTHON', title: 'Giải mã K8 · Tài khoản HANH · PIN 1404', desc: 'Nhật ký mở trộm email luật sư lúc 14:10 ngày 02/04.' });
    if (p.pythonSorted) found.push({ code: 'PY3 · SORT', title: 'Trình tự chuẩn 5 mốc đêm 13/04', desc: '14:04 → 18:20 → 20:17 → 21:15 → 21:46.' });
    if (p.timelineSolved) found.push({ code: 'T1 · CAMERA', title: '2 lời khai dối (Bà Lan & Hồ Quốc Anh)', desc: 'Lan ở phòng 12p08s (khai 2–3p); xe Quốc Anh đậu ngõ 21:46.' });
    if (p.reconstructed) found.push({ code: 'P0 · CHAT', title: 'Tin nhắn tống tiền 80tr mổ tim bé Nhi', desc: 'Số 0907 334 417 ép bà Lan tráo thuốc & đặt loa.' });
    if (p.unlockedNote) found.push({ code: 'P1 · PIN 1404', title: 'Tin nhắn mật 02/04 (Hạnh → Quốc Anh)', desc: 'Thú nhận khóa hầm kho 7 năm trước & lập mưu giả ma.' });
    if (p.audioTuned) found.push({ code: 'A1 · BĂNG 21:15', title: 'Tần số 820Hz · Loa Bluetooth & lời ông Phúc', desc: 'Chứng minh 3 tiếng gõ kính là loa giả dưới gầm giường.' });
    (p.links || []).forEach(function (lk, i) {
      found.push({ code: 'DÂY ĐỎ ' + (i + 1) + '/3', title: lk.title, desc: lk.insight });
    });
    var cellarTitles = {
      CL1: { code: 'HẦM-01', title: '7 vết cào nhỏ sau cánh cửa gỗ hầm', desc: 'Vết móng tay trẻ 9 tuổi hằn dưới ổ khóa ngoài.' },
      CL2: { code: 'HẦM-02', title: 'Hộp bút sáp đỏ 12 màu đã mòn', desc: 'Loại sáp đỏ bé An vẽ bức tranh tố cáo.' },
      CL3: { code: 'HẦM-03', title: 'Mẩu giấy gấp sau khe tường giả', desc: '“Ông nội ơi đừng khóc, An ngủ ngoan rồi.”' },
    };
    (p.cellarSpots || []).forEach(function (cid) {
      if (cellarTitles[cid]) found.push(cellarTitles[cid]);
    });

    var badge = $('#recapProgressBadge');
    if (badge) badge.textContent = 'HỒ SƠ ĐÃ TÌM · ' + found.length + ' / 17 BẰNG CHỨNG';

    var listEl = $('#recapEvidenceList');
    if (listEl) {
      if (!found.length) {
        listEl.innerHTML = '<div class="wrm-clue-item"><strong>Chưa thu giữ bằng chứng nào</strong><p>Hãy bắt đầu ở Tab 01: dùng kính lúp UV soi 2 bức ảnh phòng tầng 2 và xoay đĩa Caesar để thu thập những manh mối đầu tiên!</p></div>';
      } else {
        listEl.innerHTML = found.map(function (it) {
          return (
            '<div class="wrm-clue-item">' +
              '<div class="wrm-clue-top"><span class="wrm-clue-code">' + esc(it.code) + '</span></div>' +
              '<strong>' + esc(it.title) + '</strong>' +
              '<p>' + esc(it.desc) + '</p>' +
            '</div>'
          );
        }).join('');
      }
    }
  }

  function openRecapModal() {
    var modal = $('#recapModal');
    if (!modal) return;
    renderRecapModal();
    sfx('paperRustle');
    if (!modal.open && modal.showModal) modal.showModal();
  }

  function updateAiStatusUI() {
    var serverReady = Boolean(state.caseData && state.caseData.gemini_server_ready);
    var hasClientKey = Boolean(state.gemini.apiKey && state.gemini.apiKey.trim());
    var dot = $('#aiStatusDot');
    var label = $('#aiStatusLabel');

    if (dot && label) {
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
    }

    var notice = $('#geminiServerNotice');
    if (notice && serverReady && !hasClientKey) {
      notice.innerHTML =
        'Máy chủ Cloudflare Worker đã cấu hình sẵn <code>GEMINI_API_KEY</code> — bạn có thể hỏi cung bằng AI Gemini ngay! ' +
        'Nếu muốn dùng khóa cá nhân, dán vào ô dưới (chỉ lưu trong <code>localStorage</code>).';
    }
  }

  /* ------------------------------------------------------------------------
     CHUYỂN TAB BÀN ĐIỀU TRA (KIỂM TRA NIÊM PHONG CHẶNG)
     ------------------------------------------------------------------------ */
  var boardFlashSeen = false;
  function switchTab(tabName) {
    if (!isTabUnlocked(tabName)) {
      sfx('lockRattle');
      toast('🔒 Khu vực đang bị niêm phong', getTabLockReason(tabName), 'crimson');
      return false;
    }
    if (tabName !== 'phone') stopAudioTuner();
    if (tabName !== 'board') stopCellarLoop();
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
    if (window.NoirSound) {
      window.NoirSound.setRoomMode(tabName === 'interrogate' ? 'interrogate' : 'normal');
      window.NoirSound.setHeartbeat(tabName === 'interrogate' ? state.suspectBpm : 0);
    }
    if (tabName === 'board') {
      renderBoard();
      renderCellar();
      if (!boardFlashSeen && window.NoirFX && window.NoirFX.triggerSubliminalFlash) {
        boardFlashSeen = true;
        setTimeout(function () { window.NoirFX.triggerSubliminalFlash('ĐỪNG ĐÓNG KÍN CỬA...'); }, 420);
      }
    } else if (tabName === 'timeline') {
      renderSortList();
      renderTimeline();
    } else if (tabName === 'phone') renderPhone();
    else if (tabName === 'interrogate') {
      renderPresentPills();
      renderChat();
    }
    if (window.NoirFX) window.NoirFX.attachTilt();
    return true;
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
        var tip = found ? sp.label : 'Điểm bất thường UV — bấm để thu giữ';
        return (
          '<button type="button" class="hotspot-btn' + (found ? ' found' : '') + '" ' +
            'data-spot="' + esc(sp.id) + '" style="left:' + sp.x + '%;top:' + sp.y + '%" ' +
            'title="' + esc(tip) + '" aria-label="' + esc(tip) + '"></button>'
        );
      }).join('');
      return (
        '<article class="forensic-card">' +
          '<div class="forensic-stage" data-stage="' + esc(sc.id) + '" data-img="' + esc(sc.image) + '">' +
            '<img class="forensic-photo" src="' + esc(sc.image) + '" alt="' + esc(sc.title) + '" loading="lazy">' +
            '<div class="forensic-loupe"></div>' +
            '<div class="uv-magnifier" style="background-image:url(\'' + esc(sc.image) + '\');background-size:185% 185%"></div>' +
            spotsHtml +
          '</div>' +
          '<div class="forensic-meta">' +
            '<strong>' + esc(sc.title) + '</strong>' +
            '<p>' + esc(sc.caption) + '</p>' +
          '</div>' +
        '</article>'
      );
    }).join('');

    // Đèn soi UV + kính lúp phóng đại quang học 1.85x bám theo chuột / dịch lên trên ngón tay khi chạm màn hình cảm ứng
    $$('.forensic-stage', grid).forEach(function (stage) {
      var mag = $('.uv-magnifier', stage);
      stage.addEventListener('pointermove', function (ev) {
        var r = stage.getBoundingClientRect();
        if (!r.width || !r.height) return;
        var yOffset = ev.pointerType === 'touch' ? -56 : 0;
        var lx = Math.max(0, Math.min(100, ((ev.clientX - r.left) / r.width) * 100));
        var ly = Math.max(0, Math.min(100, ((ev.clientY + yOffset - r.top) / r.height) * 100));
        stage.style.setProperty('--lx', lx.toFixed(1) + '%');
        stage.style.setProperty('--ly', ly.toFixed(1) + '%');
        if (mag) {
          mag.style.left = lx.toFixed(1) + '%';
          mag.style.top = ly.toFixed(1) + '%';
          mag.style.backgroundPosition = lx.toFixed(1) + '% ' + ly.toFixed(1) + '%';
        }
      });
    });

    $$('.hotspot-btn', grid).forEach(function (btn) {
      btn.addEventListener('click', function () { inspectHotspot(btn.dataset.spot); });
    });

    renderHotspotFindings();
    if (window.NoirFX) window.NoirFX.attachTilt();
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
        renderDocSidebar();
        toast('Đã thu giữ vật chứng ' + spotId, res.spot ? res.spot.title : 'Vật chứng hiện trường đã lưu vào hồ sơ.', 'teal');
        if (state.progress.hotspots.length === 3) {
          setTimeout(function () {
            if (state.progress.caesarSolved) {
              sfx('doorCreak');
              toast('✓ Hoàn thành Chặng 1!', 'Đã mở khóa Chặng 2 (Python & Camera) và mở niêm phong TL-02, TL-03!', 'teal');
            } else {
              toast('✓ Đủ 3/3 vật chứng UV!', 'Đã mở niêm phong TL-02, TL-03 — Xoay Mật mã Caesar (C1) bên dưới để mở Chặng 2!', 'teal');
            }
          }, 650);
        }
        if (spotId === 'F3' && window.NoirFX && window.NoirFX.triggerJumpscare) {
          window.NoirFX.triggerJumpscare('door', 'MỞ CỬA HẦM RA ĐI ÔNG...', { knocksFirst: true, onceKey: 'scare_f3' });
        }
      }
    } catch (err) {}
  }

  /* ------------------------------------------------------------------------
     MINIGAME 1B: VÒNG XOAY MẬT MÃ CAESAR (TIN HỌC 10 · ord / chr / % 26)
     ------------------------------------------------------------------------ */
  var CAESAR_RAW = 'FXD KDP WDQJ WUHW';
  function localCaesarDecode(shift) {
    var k = ((Number(shift) || 0) % 26 + 26) % 26;
    var out = '';
    for (var i = 0; i < CAESAR_RAW.length; i++) {
      var code = CAESAR_RAW.charCodeAt(i);
      if (code >= 65 && code <= 90) {
        out += String.fromCharCode(((code - 65 - k + 26) % 26) + 65);
      } else {
        out += CAESAR_RAW[i];
      }
    }
    return out;
  }

  function renderCaesarWheel(shiftVal) {
    if (shiftVal !== undefined) state.caesarShift = Number(shiftVal) || 0;
    if (state.progress.caesarSolved) state.caesarShift = 3;
    var k = state.caesarShift;
    var decoded = localCaesarDecode(k);

    var valEl = $('#caesarShiftVal');
    if (valEl) valEl.textContent = String(k);
    var rng = $('#caesarRange');
    if (rng) rng.value = String(k);
    var prev = $('#caesarPreviewText');
    if (prev) {
      prev.textContent = decoded;
      prev.classList.toggle('is-solved', state.progress.caesarSolved);
    }
    var formEl = $('#caesarFormulaText');
    if (formEl) formEl.textContent = 'chr((ord(ch) - 65 - (' + k + ')) % 26 + 65)';
    if (window.DossierArt && window.DossierArt.drawCipherWheel) {
      window.DossierArt.drawCipherWheel($('#caesarWheelCanvas'), k, state.progress.caesarSolved);
    }
    if (state.progress.caesarSolved) {
      var fb = $('#caesarFeedback');
      if (fb) {
        fb.className = 'py-output ok';
        fb.innerHTML = '<strong>✓ Đã giải mã C1 (k = 3):</strong> <code>CUA HAM TANG TRET</code> (CỬA HẦM TẦNG TRỆT) — gợi ý bằng sáp đỏ của bé Thiên An.';
      }
    }
  }

  async function submitCaesar() {
    var fb = $('#caesarFeedback');
    try {
      var res = await apiRequest('/api/caesar', 'POST', { shift: state.caesarShift });
      if (res.solved) {
        state.progress.caesarSolved = true;
        persistProgress();
        renderCaesarWheel(3);
        sfx('compileOk');
        sfx('playMusicBox', false);
        if (fb) {
          fb.className = 'py-output ok';
          fb.innerHTML = '<strong>✓ ' + esc(res.message) + '</strong><code class="sql-line">Python: ' + esc(res.formula) + ' → ' + esc(res.decoded) + '</code>';
        }
        stamp($('#caesarSection'), 'GIẢI MÃ · C1', 'teal');
        if (isTabUnlocked('timeline')) {
          sfx('doorCreak');
          toast('✓ Hoàn thành Chặng 1!', 'Đã mở khóa Chặng 2: Trình Biên Dịch Python & Đối Chiếu Camera!', 'teal');
        } else {
          toast('Đã giải mã C1 (CỬA HẦM TẦNG TRỆT)!', 'Thu giữ nốt đủ 3/3 vật chứng UV ở 2 bức ảnh trên để mở khóa Chặng 2.', 'teal');
        }
      } else {
        sfx('compileErr');
        if (fb) {
          fb.className = 'py-output err';
          fb.textContent = '✕ ' + res.message;
        }
        if (window.NoirFX && window.NoirFX.triggerWrongAnswerScare) {
          window.NoirFX.triggerWrongAnswerScare('Mật mã Caesar');
        }
      }
    } catch (err) {
      sfx('compileErr');
      if (fb) {
        fb.className = 'py-output err';
        fb.textContent = err.message;
      }
    }
  }

  function renderDocSidebar() {
    var listEl = $('#docList');
    if (!state.caseData || !listEl) return;
    listEl.innerHTML = state.caseData.documents.map(function (doc) {
      var unlocked = isDocUnlocked(doc.id);
      var active = doc.id === state.activeDocId;
      var read = state.progress.readDocs.indexOf(doc.id) !== -1;
      if (!unlocked) {
        return (
          '<button type="button" class="doc-item is-sealed' + (active ? ' active' : '') + '" data-doc-id="' + esc(doc.id) + '">' +
            '<div class="doc-item-top">' +
              '<span>' + esc(doc.code.split('·')[0].trim()) + '</span>' +
              '<span>🔒 Niêm phong</span>' +
            '</div>' +
            '<span class="doc-item-title">🔒 HỒ SƠ ĐANG NIÊM PHONG</span>' +
            '<span class="doc-item-sub">Hoàn thành chặng hiện tại để mở</span>' +
          '</button>'
        );
      }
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

  // Cụm từ pháp y & kinh dị có thể bấm đánh dấu trực tiếp bằng sáp màu trên tài liệu
  var CLUE_PHRASES = [
    { text: '12 phút 08 giây', color: 'crimson' },
    { text: '0907 334 417', color: 'crimson' },
    { text: 'bức tranh sáp đỏ', color: 'crimson' },
    { text: 'hầm kho tầng trệt', color: 'crimson' },
    { text: '3 tiếng gõ kính', color: 'crimson' },
    { text: 'cỡ 19cm', color: 'crimson' },
    { text: 'bé Thiên An', color: 'teal' },
    { text: 'bé Nhi', color: 'amber' },
    { text: 'Công ty Gia Hưng', color: 'amber' },
    { text: 'Gia Hưng', color: 'amber' },
    { text: '1,8 tỷ', color: 'crimson' },
    { text: 'viên K8', color: 'crimson' },
    { text: 'mã K8', color: 'crimson' },
    { text: '21:46', color: 'amber' },
    { text: '14/04', color: 'teal' },
    { text: '14:04', color: 'amber' },
    { text: '4041_HNAH_0141', color: 'teal' },
    { text: '01001011', color: 'teal' },
    { text: '00111000', color: 'teal' },
    { text: 'Chủ Nhật', color: 'amber' },
  ];

  function decorateDocText(rawText, docId) {
    var html = esc(rawText);
    var markedSet = {};
    (state.progress.highlights || []).forEach(function (h) { markedSet[h.text] = h.color || 'amber'; });

    // Thanh mực đen che mật (rê chuột để soi hoặc tự giải mật khi giải Python)
    if (docId === 'S4') {
      var cls4 = state.progress.pythonDecode ? 'redacted is-declassified' : 'redacted';
      html = html.replace(/14\/04/g, '<span class="' + cls4 + '" title="Rê chuột soi hoặc giải mã PY2 để giải mật">14/04</span>');
    }
    if (docId === 'S6') {
      var cls6 = state.progress.pythonAudit ? 'redacted is-declassified' : 'redacted';
      html = html.replace(/1,8 tỷ/g, '<span class="' + cls6 + '" title="Rê chuột soi hoặc chạy kiểm toán PY1 để giải mật">1,8 tỷ</span>');
    }

    CLUE_PHRASES.forEach(function (item) {
      if ((docId === 'S4' && item.text === '14/04') || (docId === 'S6' && item.text === '1,8 tỷ')) return;
      var safe = esc(item.text);
      var re = new RegExp(safe.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g');
      var marked = Boolean(markedSet[item.text]);
      var col = markedSet[item.text] || item.color;
      html = html.replace(re, '<span class="hl-clue' + (marked ? ' is-marked hl-' + col : '') + '" data-hl-phrase="' + safe + '" data-hl-col="' + col + '" title="Bấm để bôi sáp & lưu vào Sổ Tay">' + safe + '</span>');
    });
    return html;
  }

  function openDocument(docId, silent) {
    var viewer = $('#docViewer');
    if (!state.caseData || !viewer) return;

    if (!isDocUnlocked(docId)) {
      if (!silent) sfx('lockRattle');
      state.activeDocId = docId;
      renderDocSidebar();
      var reason = getDocLockReason(docId);
      viewer.innerHTML =
        '<div class="sealed-notice">' +
          '<div class="sealed-icon" aria-hidden="true">🔒</div>' +
          '<p class="kicker">NIÊM PHONG CHỨNG CỨ · CHƯA ĐƯỢC PHÉP XEM</p>' +
          '<h4>Tài Liệu Đang Bị Niêm Phong</h4>' +
          '<p>' + esc(reason) + '</p>' +
          '<button type="button" class="btn btn-primary btn-sm" id="sealedJumpBtn">Đi tới minigame đang mở →</button>' +
        '</div>';
      var jumpBtn = $('#sealedJumpBtn', viewer);
      if (jumpBtn) {
        jumpBtn.addEventListener('click', function () {
          sfx('pinKey');
          if (missionTargetTab && missionTargetTab !== 'victory') switchTab(missionTargetTab);
        });
      }
      return;
    }

    state.activeDocId = docId;
    if (state.progress.readDocs.indexOf(docId) === -1) {
      state.progress.readDocs.push(docId);
      persistProgress();
    }
    if (!silent) sfx('paperRustle');
    renderDocSidebar();

    var doc = state.caseData.documents.find(function (d) { return d.id === docId; });
    if (!doc) return;

    var mediaHtml = doc.image
      ? '<figure class="sheet-plate-wrap">' +
          '<img class="sheet-photo" src="' + esc(doc.image) + '" alt="' + esc(doc.title) + '" loading="lazy">' +
          '<figcaption class="sheet-photo-hud">' + esc(doc.photo_caption || (doc.code + ' · ' + doc.date)) + '</figcaption>' +
        '</figure>'
      : '<div class="sheet-plate-wrap"><canvas id="docPlateCanvas" class="sheet-plate" width="560" height="260"></canvas></div>';

    var canAsk = isTabUnlocked('interrogate');
    viewer.innerHTML =
      '<div class="sheet-top">' +
        '<div>' +
          '<div class="sheet-code">' + esc(doc.code) + ' · ' + esc(doc.date) + '</div>' +
          '<h3 class="sheet-title">' + esc(doc.title) + '</h3>' +
        '</div>' +
        '<div class="sheet-stamp">' + esc(doc.stamp) + '</div>' +
      '</div>' +
      mediaHtml +
      '<p class="sheet-body">' + decorateDocText(doc.body, doc.id) + '</p>' +
      '<div class="sheet-highlights">' +
        '<h4>Chi tiết mấu chốt <small style="color:var(--muted);font-weight:400">(Bấm cụm từ gạch chân hoặc bôi đen chữ để lưu vào Sổ Tay)</small></h4>' +
        '<ul>' + doc.highlights.map(function (h) { return '<li>' + decorateDocText(h, doc.id) + '</li>'; }).join('') + '</ul>' +
      '</div>' +
      '<div class="sheet-footer">' +
        '<span>MÃ LƯU TRỮ: ' + esc(doc.id) + ' // ĐỐI CHIẾU CHÉO CÁC CHẶNG ĐIỀU TRA</span>' +
        '<button type="button" class="btn btn-primary btn-sm" id="takeToAskBtn">' +
          (canAsk ? ('Mang ' + esc(doc.id) + ' đi hỏi cung →') : 'Tiếp tục chặng đang mở →') +
        '</button>' +
      '</div>';

    if (!doc.image && window.DossierArt) {
      window.DossierArt.paintEvidencePlate($('#docPlateCanvas'), doc.art);
    }

    $$('.hl-clue', viewer).forEach(function (el) {
      el.addEventListener('click', function () {
        var phrase = el.dataset.hlPhrase;
        var col = el.dataset.hlCol || 'amber';
        if (el.classList.contains('is-marked')) {
          state.progress.highlights = (state.progress.highlights || []).filter(function (x) { return x.text !== phrase; });
          persistProgress();
          renderNotebook();
          openDocument(docId, true);
        } else {
          addHighlight(doc.code.split('·')[0].trim(), phrase, col);
          openDocument(docId, true);
        }
      });
    });

    $('#takeToAskBtn').addEventListener('click', function () {
      if (isTabUnlocked('interrogate')) {
        state.presentedClue = doc.id;
        switchTab('interrogate');
      } else if (missionTargetTab && missionTargetTab !== 'victory') {
        switchTab(missionTargetTab);
      }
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
        sfx('pinKey');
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
    if (window.NoirFX) window.NoirFX.attachTilt();
  }

  async function verifyTimeline() {
    var fb = $('#timelineFeedback');
    try {
      var res = await apiRequest('/api/timeline', 'POST', { flagged: state.progress.timelineFlagged });
      if (res.verified) {
        sfx('compileOk');
        state.progress.timelineSolved = true;
        persistProgress();
        renderDocSidebar();
        fb.className = 'feedback-bar ok';
        fb.textContent = '✓ ' + res.message;
        stamp(fb, 'MÂU THUẪN · T1', 'teal');
        if (isTabUnlocked('phone')) {
          toast('✓ Hoàn thành Chặng 2!', 'Đã mở niêm phong TL-05 và mở khóa Tab 03: Điện Thoại Vỡ!', 'teal');
        } else {
          toast('Đã mở khóa bằng chứng T1 & TL-05', '2 mốc Camera nói dối đã được máy chủ Python xác nhận.', 'teal');
        }
      } else {
        sfx('compileErr');
        fb.className = 'feedback-bar err';
        fb.textContent = '✕ ' + res.message;
        if (window.NoirFX && window.NoirFX.triggerWrongAnswerScare) {
          window.NoirFX.triggerWrongAnswerScare('Đối chiếu Camera');
        }
      }
    } catch (err) {
      fb.className = 'feedback-bar err';
      fb.textContent = err.message;
    }
  }

  var loopAnimTimer = null;

  function renderLedgerTable() {
    var tbody = $('#ledgerTableBody');
    if (!tbody || !state.caseData || !state.caseData.python_lab) return;
    var rows = state.caseData.python_lab.ledger_preview || [];
    tbody.innerHTML = rows.map(function (r, idx) {
      var rcptBadge = r.co_phieu_nhap_kho
        ? '<span class="rcpt-badge has">Có phiếu</span>'
        : '<span class="rcpt-badge none">Không phiếu</span>';
      return (
        '<tr class="ledger-row" id="lrow-' + idx + '">' +
          '<td class="mono"><strong>' + esc(r.ma_gd) + '</strong> <span class="muted">' + esc(r.ngay) + '</span></td>' +
          '<td>' + esc(r.nguoi_nhan) + '</td>' +
          '<td>' + rcptBadge + '</td>' +
          '<td class="num mono">' + esc(r.so_tien) + 'tr</td>' +
          '<td class="st"><span class="lrow-status" id="lstat-' + idx + '">—</span></td>' +
        '</tr>'
      );
    }).join('');
    updateLedgerTally(0, false);
    var stepBar = $('#ledgerStepBar');
    if (stepBar) stepBar.hidden = true;
  }

  function updateLedgerTally(amount, isExactTarget) {
    var badge = $('#ledgerTallyBadge');
    if (badge) {
      badge.innerHTML = 'Đã lọc: <strong>' + amount.toLocaleString('vi-VN') + '</strong> / 1.800 triệu';
      badge.className = 'ledger-tally' + (isExactTarget ? ' exact' : (amount > 1800 ? ' over' : ''));
    }
    var fill = $('#ledgerProgressFill');
    if (fill) {
      var pct = Math.min(100, Math.round((amount / 1800) * 100));
      fill.style.width = pct + '%';
      fill.className = 'ledger-progress-fill' + (isExactTarget ? ' exact' : (amount > 1800 ? ' over' : ''));
    }
  }

  function updateAuditCodePreview() {
    var recvEl = $('#pyRecv');
    var opEl = $('#pyOp');
    var rcptEl = $('#pyRcpt');
    if (!recvEl || !opEl || !rcptEl) return;
    var recv = recvEl.value;
    var op = opEl.value;
    var rcpt = rcptEl.value;
    var expr = 'gd["nguoi_nhan"] == "' + recv + '" ' + op + ' gd["co_phieu_nhap_kho"] == ' + rcpt;
    var sql = "SELECT ma_gd, so_tien FROM SAO_KE WHERE nguoi_nhan = '" + recv + "' " + op.toUpperCase() + ' co_phieu_nhap_kho = ' + rcpt.toUpperCase() + ';';
    var livePy = $('#livePyExpr');
    if (livePy) livePy.textContent = 'for gd in SAO_KE: if ' + expr + ':';
    var liveSql = $('#liveSqlExpr');
    if (liveSql) liveSql.textContent = sql;
    var cCode = $('#pyCustomCode');
    if (cCode && !auditUseCode) {
      cCode.value = expr;
      if (window.NoirFX && window.NoirFX.syncSyntaxMirrors) window.NoirFX.syncSyntaxMirrors();
    }
  }

  function paintLedgerStepRow(idx, isSolvedFinal) {
    var st = stepState.steps[idx];
    if (!st) return;
    var row = $('#lrow-' + idx);
    var stat = $('#lstat-' + idx);
    if (row) {
      row.classList.remove('hit', 'skip');
      row.classList.add('scanning');
      setTimeout(function (el, stEl, matched) {
        el.classList.remove('scanning');
        el.classList.add(matched ? 'hit' : 'skip');
        if (stEl) {
          stEl.textContent = matched ? '✓ Rút ruột' : 'Bỏ qua';
          stEl.className = 'lrow-status ' + (matched ? 'hit' : 'skip');
        }
      }, 95, row, stat, st.matched);
    }
    var isFinal = idx === stepState.steps.length - 1;
    updateLedgerTally(st.running_total, isFinal && isSolvedFinal);
    var insp = $('#loopInspectText');
    if (insp) {
      insp.textContent =
        'Dòng ' + (idx + 1) + '/' + stepState.steps.length + ': ' + st.ma_gd +
        ' (' + st.nguoi_nhan + ', ' + (st.co_phieu_nhap_kho ? 'Có phiếu' : 'Không phiếu') +
        ') → ' + (st.matched ? 'KHỚP (+' + st.so_tien + 'tr)' : 'Bỏ qua');
    }
  }

  function animateLedgerSteps(steps, isSolvedFinal) {
    if (!steps || !steps.length) return;
    if (loopAnimTimer) { clearInterval(loopAnimTimer); loopAnimTimer = null; }
    // Đảm bảo bảng đã có 12 dòng trước khi quét
    if (!$('#lrow-0')) renderLedgerTable();
    for (var i = 0; i < steps.length; i++) {
      var r = $('#lrow-' + i);
      var s = $('#lstat-' + i);
      if (r) r.className = 'ledger-row';
      if (s) { s.textContent = '—'; s.className = 'lrow-status'; }
    }
    updateLedgerTally(0, false);
    stepState = { steps: steps, idx: 0 };

    var stepBar = $('#ledgerStepBar');
    if (auditStepMode) {
      if (stepBar) stepBar.hidden = false;
      var insp = $('#loopInspectText');
      if (insp) insp.textContent = 'Sẵn sàng quét từng dòng (0/' + steps.length + ')';
      var nextBtn = $('#nextStepBtn');
      if (nextBtn) {
        nextBtn.disabled = false;
        nextBtn.textContent = 'Quét dòng tiếp →';
        nextBtn.onclick = function () {
          if (stepState.idx >= stepState.steps.length) return;
          sfx('typeTick');
          paintLedgerStepRow(stepState.idx, isSolvedFinal);
          stepState.idx++;
          if (stepState.idx >= stepState.steps.length) {
            nextBtn.textContent = '✓ Hoàn tất 12/12';
            nextBtn.disabled = true;
          }
        };
      }
      return;
    }

    if (stepBar) stepBar.hidden = true;
    loopAnimTimer = setInterval(function () {
      if (stepState.idx >= stepState.steps.length) {
        clearInterval(loopAnimTimer);
        loopAnimTimer = null;
        return;
      }
      paintLedgerStepRow(stepState.idx, isSolvedFinal);
      stepState.idx++;
    }, 85);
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
        if (window.NoirFX && window.NoirFX.triggerWrongAnswerScare) window.NoirFX.triggerWrongAnswerScare('Lỗi cú pháp Python');
        return;
      }
      sfx(res.solved ? 'compileOk' : 'compileErr');
      out.className = 'py-output ' + (res.solved ? 'ok' : 'err');
      out.innerHTML =
        '<strong>' + (res.solved ? '✓ ' : '✕ ') + esc(res.message) + '</strong>' +
        '<div>Kết quả quét bảng: <strong>' + esc(res.count) + '/12 giao dịch khớp</strong> · Tổng tiền: <strong>' + Number(res.total_million || 0).toLocaleString('vi-VN') + ' triệu</strong></div>' +
        '<code class="sql-line">SQL lớp 11 tương đương: ' + esc(res.sql_equiv) + '</code>';
      animateLedgerSteps(res.steps || [], !!res.solved);
      if (res.solved) {
        state.progress.pythonAudit = true;
        persistProgress();
        renderDocSidebar();
        stamp(out.closest('.py-card'), 'ĐÃ KHOANH VÙNG · PY1', 'teal');
        if (isTabUnlocked('phone')) {
          toast('✓ Hoàn thành Chặng 2!', 'Đã mở niêm phong TL-04, TL-06 và mở khóa Tab 03: Điện Thoại Vỡ!', 'teal');
        } else {
          toast('Đã mở khóa PY1 & TL-04, TL-06', '9 lệnh rút ruột 1,8 tỷ sang Công ty Gia Hưng đã được giải mật!', 'teal');
        }
      } else if (window.NoirFX && window.NoirFX.triggerWrongAnswerScare) {
        setTimeout(function () { window.NoirFX.triggerWrongAnswerScare('Sai bộ lọc sao kê'); }, 450);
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
        renderDocSidebar();
        stamp(out.closest('.py-card'), 'ĐÃ GIẢI MÃ · PY2', 'teal');
        if (isTabUnlocked('phone')) {
          toast('✓ Hoàn thành Chặng 2!', 'Đã có mã PIN & mở khóa Tab 03: Điện Thoại Vỡ!', 'teal');
        } else {
          toast('Đã giải mã PY2 + Mã PIN!', 'Hoàn tất Đối chiếu Camera bên dưới để mở khóa Tab 03: Điện Thoại Vỡ!', 'teal');
        }
        if (window.NoirFX && window.NoirFX.triggerJumpscare) {
          setTimeout(function () {
            window.NoirFX.triggerJumpscare('lock', 'KHÓA CHẶT CỬA HẦM LẠI!', { force: true });
          }, 320);
        }
      } else if (window.NoirFX && window.NoirFX.triggerWrongAnswerScare) {
        window.NoirFX.triggerWrongAnswerScare('Sai biểu thức giải mã');
      }
    } catch (err) {
      sfx('compileErr');
      out.className = 'py-output err';
      out.textContent = err.message;
    }
  }

  /* ------------------------------------------------------------------------
     MINIGAME 2D: THUẬT TOÁN SẮP XẾP NỔI BỌT BUBBLE SORT O(n^2) (PY3)
     ------------------------------------------------------------------------ */
  var sortLogMap = {};
  INITIAL_SORT_LOGS.forEach(function (item) { sortLogMap[item.id] = item; });

  function renderSortList(highlightIdx, swapped) {
    var box = $('#sortList');
    if (!box) return;
    box.innerHTML = state.sortOrder.map(function (id, idx) {
      var item = sortLogMap[id] || INITIAL_SORT_LOGS[0];
      var pct = Math.max(18, Math.min(100, Math.round(((item.mins - 800) / 540) * 100)));
      var cls = state.progress.pythonSorted
        ? ' is-sorted'
        : ((highlightIdx === idx || highlightIdx === idx - 1) ? (swapped ? ' is-swapped' : ' is-comparing') : '');
      var swapBtn = (!state.progress.pythonSorted && !state.sortAnimating && idx < state.sortOrder.length - 1)
        ? '<button type="button" class="sort-swap-btn" data-swap-idx="' + idx + '">⇄ Hoán đổi dòng ' + (idx + 1) + ' &amp; ' + (idx + 2) + '</button>'
        : '';
      return (
        '<div class="sort-row-wrap">' +
          '<div class="sort-item' + cls + '">' +
            '<span class="sort-time">' + esc(item.time) + '</span>' +
            '<span class="sort-label">' + esc(item.label) + '</span>' +
            '<div class="sort-bar-track"><div class="sort-bar-fill" style="width:' + pct + '%"></div></div>' +
          '</div>' +
          swapBtn +
        '</div>'
      );
    }).join('');

    $$('.sort-swap-btn', box).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var i = Number(btn.dataset.swapIdx);
        var tmp = state.sortOrder[i];
        state.sortOrder[i] = state.sortOrder[i + 1];
        state.sortOrder[i + 1] = tmp;
        sfx('sortTone', i);
        renderSortList(i, true);
      });
    });

    if (state.progress.pythonSorted) {
      var out = $('#sortOutput');
      if (out && !out.classList.contains('ok')) {
        out.className = 'py-output ok';
        out.innerHTML = '<strong>✓ Đã sắp xếp chuẩn PY3 (Bubble Sort O(n²)):</strong> 14:04 → 18:20 → 20:17 → 21:15 → 21:46.';
      }
    }
  }

  async function verifyManualSort() {
    var out = $('#sortOutput');
    try {
      var res = await apiRequest('/api/python-sort', 'POST', { order: state.sortOrder });
      if (res.solved) {
        sfx('compileOk');
        state.progress.pythonSorted = true;
        persistProgress();
        renderSortList();
        if (out) { out.className = 'py-output ok'; out.innerHTML = '<strong>✓ ' + esc(res.message) + '</strong>'; }
        stamp($('#sortSection'), 'ĐÃ SẮP XẾP · PY3', 'teal');
        if (isTabUnlocked('phone')) {
          sfx('doorCreak');
          toast('✓ Hoàn thành Chặng 2!', 'Đã mở khóa Tab 03: Điện Thoại Vỡ!', 'teal');
        } else {
          toast('Đã mở khóa PY3 (Bubble Sort)!', 'Hoàn tất các bài còn lại trong Chặng 2 để mở Điện Thoại Vỡ.', 'teal');
        }
      } else {
        sfx('compileErr');
        if (out) { out.className = 'py-output err'; out.textContent = '✕ ' + res.message; }
        if (window.NoirFX && window.NoirFX.triggerWrongAnswerScare) window.NoirFX.triggerWrongAnswerScare('Sai thứ tự mốc giờ');
      }
    } catch (err) {
      if (out) { out.className = 'py-output err'; out.textContent = err.message; }
    }
  }

  async function runBubbleSort() {
    if (state.sortAnimating) return;
    var out = $('#sortOutput');
    state.sortAnimating = true;
    state.sortOrder = INITIAL_SORT_LOGS.map(function (x) { return x.id; });
    renderSortList();
    try {
      var res = await apiRequest('/api/python-sort', 'POST', {});
      var steps = res.steps || [];
      var idx = 0;
      var timer = setInterval(function () {
        if (idx >= steps.length) {
          clearInterval(timer);
          state.sortAnimating = false;
          state.progress.pythonSorted = true;
          state.sortOrder = ['L1', 'L2', 'L3', 'L4', 'L5'];
          persistProgress();
          renderSortList();
          sfx('compileOk');
          if (out) {
            out.className = 'py-output ok';
            out.innerHTML = '<strong>✓ ' + esc(res.message) + '</strong><code class="sql-line">Python: for i in range(n-1): for j in range(n-1-i): if arr[j] &gt; arr[j+1]: swap</code>';
          }
          stamp($('#sortSection'), 'BUBBLE SORT · PY3', 'teal');
          if (isTabUnlocked('phone')) {
            sfx('doorCreak');
            toast('✓ Hoàn thành Chặng 2!', 'Đã mở khóa Tab 03: Điện Thoại Vỡ!', 'teal');
          } else {
            toast('Bubble Sort PY3 hoàn tất!', res.comparisons + ' phép so sánh · ' + res.swaps + ' lần hoán đổi.', 'teal');
          }
          return;
        }
        var st = steps[idx];
        state.sortOrder = st.order;
        sfx('sortTone', st.swapped ? st.j + 2 : st.j);
        renderSortList(st.j, st.swapped);
        if (out) {
          out.className = 'py-output';
          out.innerHTML = '<code>' + esc(st.note) + '</code>';
        }
        idx++;
      }, 240);
    } catch (err) {
      state.sortAnimating = false;
      if (out) { out.className = 'py-output err'; out.textContent = err.message; }
    }
  }

  /* ------------------------------------------------------------------------
     TAB 03: ĐIỆN THOẠI SIMULACRA (KHÔI PHỤC TIN NHẮN VỠ + HỘP THƯ THOẠI + PIN)
     ------------------------------------------------------------------------ */
  var tunerAnimTimer = null;
  var tunerPhase = 0;

  function stopVoicemail() {
    vmState.playing = false;
    if (vmState.timer) { clearInterval(vmState.timer); vmState.timer = null; }
    if (window.NoirSound && window.NoirSound.pauseVoicemailAudio) window.NoirSound.pauseVoicemailAudio();
  }

  function stopAudioTuner() {
    state.tunerListening = false;
    if (tunerAnimTimer) { clearInterval(tunerAnimTimer); tunerAnimTimer = null; }
    if (window.NoirSound && window.NoirSound.stopTunerPreview) window.NoirSound.stopTunerPreview();
  }

  function computeLocalClarity(f, d) {
    var fs = Math.exp(-Math.pow(f - 820, 2) / (2 * 150 * 150));
    var ds = Math.exp(-Math.pow(d - 75, 2) / (2 * 16 * 16));
    return Math.round(100 * (0.62 * fs + 0.38 * ds));
  }

  function renderPhone() {
    if (!state.caseData) return;
    stopVoicemail();
    stopAudioTuner();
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
          '<button type="button" class="btn btn-primary btn-sm" id="takeP0Btn">' +
            (isTabUnlocked('interrogate') ? 'Mang bằng chứng P0 đi hỏi cung →' : (isTabUnlocked('board') ? 'Sang Tab 04: Bảng Dây Đỏ →' : 'Mở Ghi chú khóa PIN →')) +
          '</button>';

        $('#takeP0Btn').addEventListener('click', function () {
          if (isTabUnlocked('interrogate')) {
            state.presentedClue = 'P0';
            switchTab('interrogate');
          } else if (isTabUnlocked('board')) {
            switchTab('board');
          } else {
            state.activePhoneApp = 'vault';
            renderPhone();
          }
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
      // Mốc phụ đề khớp chính xác độ dài các đoạn trong /audio/voicemail_minh.mp3 (24.65s · Gemini 3.8 TTS + Veo 3)
      var vmLines = [
        { at: 0.0, text: '[00:01] “Anh Phúc ơi, nghe máy thì giữ bình tĩnh tối nay nhé...”' },
        { at: 0.10, text: '[00:03] “Đúng 09:00 sáng ngày 14 tháng 04 (14/04) — tròn 7 năm ngày của bé An — anh qua Công chứng Tân An...”' },
        { at: 0.30, haunted: true, text: '[00:07] [NHIỄU SÓNG · ĐẬP CỬA] “Ông ơi... cứu con với... lạnh quá ông ơi... mở cửa hầm ra đi ông... con sợ bóng tối lắm...”' },
        { at: 0.83, text: '[00:20] “...ký bản di chúc Quỹ Thiên An và nộp tờ tranh sáp đỏ cho công an nhé anh!”' },
      ];
      var vmHauntedFired = false;
      function updateVmUI() {
        if (window.DossierArt) window.DossierArt.drawWaveform(waveCv, vmState.progress, vmState.playing);
        var cur = vmLines[0];
        for (var i = 0; i < vmLines.length; i++) {
          if (vmState.progress >= vmLines[i].at) cur = vmLines[i];
        }
        if (vmState.progress > 0) {
          vmCap.textContent = cur.text;
          vmCap.classList.toggle('is-haunted', Boolean(cur.haunted));
          if (cur.haunted && !vmHauntedFired) {
            vmHauntedFired = true;
            if (window.NoirFX && window.NoirFX.triggerJumpscare) {
              window.NoirFX.triggerJumpscare('knock', 'ÔNG ƠI... CỨU CON... MỞ CỬA HẦM RA!', { silentClip: true, force: true });
            }
          } else if (!cur.haunted && vmState.progress < 0.27) {
            vmHauntedFired = false;
          }
        }
        vmBtn.textContent = vmState.playing ? '❚❚ Dừng' : '▶ Phát băng';
      }
      updateVmUI();
      vmBtn.addEventListener('click', function () {
        if (vmState.playing) {
          stopVoicemail();
          updateVmUI();
          return;
        }
        if (vmState.progress >= 0.99) { vmState.progress = 0; vmHauntedFired = false; }
        vmState.playing = true;
        var vmEl = (window.NoirSound && window.NoirSound.playVoicemailAudio)
          ? window.NoirSound.playVoicemailAudio(vmState.progress)
          : null;
        if (vmEl) {
          vmEl.onended = function () {
            vmState.progress = 1;
            stopVoicemail();
            updateVmUI();
          };
        }
        vmState.timer = setInterval(function () {
          if (vmEl && vmEl.duration && isFinite(vmEl.duration) && !vmEl.paused) {
            vmState.progress = Math.min(1, vmEl.currentTime / vmEl.duration);
          } else {
            vmState.progress = Math.min(1, vmState.progress + 0.0065);
          }
          updateVmUI();
          if (vmState.progress >= 1) {
            stopVoicemail();
            updateVmUI();
          }
        }, 70);
        updateVmUI();
      });
      waveCv.addEventListener('click', function (ev) {
        var r = waveCv.getBoundingClientRect();
        if (!r.width) return;
        vmState.progress = Math.max(0.01, Math.min(0.99, (ev.clientX - r.left) / r.width));
        if (vmState.progress < 0.27) vmHauntedFired = false;
        var vmEl = (window.NoirSound && window.NoirSound.getVoicemailAudio) ? window.NoirSound.getVoicemailAudio() : null;
        if (vmEl && vmEl.duration && isFinite(vmEl.duration)) {
          vmEl.currentTime = vmState.progress * vmEl.duration;
        }
        updateVmUI();
      });
    } else if (state.activePhoneApp === 'vault') {
      if (state.progress.unlockedNote) {
        var note = state.progress.unlockedNote;
        var nextLabel = isTabUnlocked('interrogate')
          ? 'Mang bằng chứng P1 đi hỏi cung →'
          : (isTabUnlocked('board')
            ? 'Sang Tab 04: Bảng Dây Đỏ →'
            : (!state.progress.audioTuned ? 'Lọc Băng Ghi Âm 21:15 (A1) →' : 'Khôi phục tin nhắn vỡ (P0) →'));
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
          '<button type="button" class="btn btn-primary btn-sm" id="takeP1Btn">' + nextLabel + '</button>';

        $('#takeP1Btn').addEventListener('click', function () {
          if (isTabUnlocked('interrogate')) {
            state.presentedClue = 'P1';
            switchTab('interrogate');
          } else if (isTabUnlocked('board')) {
            switchTab('board');
          } else {
            state.activePhoneApp = !state.progress.audioTuned ? 'tuner' : 'restore';
            renderPhone();
          }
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
    } else {
      // TAB 4 TRONG ĐIỆN THOẠI: MÁY LỌC TẦN SỐ BĂNG GHI ÂM 21:15 (A1 · PYTHON DSP + WEB AUDIO)
      if (state.progress.audioTuned) {
        state.tunerFreq = 820;
        state.tunerDenoise = 75;
      }
      var curClarity = computeLocalClarity(state.tunerFreq, state.tunerDenoise);
      var transcriptHtml = (state.progress.audioTuned && state.progress.audioTranscript.length)
        ? '<div class="tuner-transcript">' +
            state.progress.audioTranscript.map(function (ln, idx) {
              var emo = idx === 1 ? ' is-emotional' : '';
              return '<div class="tuner-line' + emo + '"><strong>[' + esc(ln.time) + '] ' + esc(ln.src) + '</strong>' + esc(ln.text) + '</div>';
            }).join('') +
          '</div>' +
          '<button type="button" class="btn btn-primary btn-sm" id="takeA1Btn">' +
            (isTabUnlocked('interrogate') ? 'Mang băng ghi âm A1 đi hỏi cung →' : (isTabUnlocked('board') ? 'Sang Tab 04: Bảng Dây Đỏ →' : 'Hoàn tất P0 / PIN P1 →')) +
          '</button>'
        : '';

      screen.innerHTML =
        '<div class="tuner-box">' +
          '<div class="thread-head"><span>BĂNG GHI ÂM PHÒNG TẦNG 2 · 21:15</span><span class="thread-tag">' + (state.progress.audioTuned ? 'ĐÃ LỌC · A1' : 'NHIỄU MƯA & RÈ LOA') + '</span></div>' +
          '<canvas id="tunerCanvas" class="tuner-canvas" width="320" height="118"></canvas>' +
          '<div class="tuner-slider-row">' +
            '<div class="tuner-slider-top"><span>Tần số lọc Bandpass</span><strong id="tunerFreqLabel">' + state.tunerFreq + ' Hz</strong></div>' +
            '<input type="range" id="tunerFreqSlider" min="200" max="2000" step="10" value="' + state.tunerFreq + '">' +
          '</div>' +
          '<div class="tuner-slider-row">' +
            '<div class="tuner-slider-top"><span>Ngưỡng khử nhiễu (Denoise)</span><strong id="tunerDenoiseLabel">' + state.tunerDenoise + '%</strong></div>' +
            '<input type="range" id="tunerDenoiseSlider" min="0" max="100" step="1" value="' + state.tunerDenoise + '">' +
          '</div>' +
          '<div class="tuner-actions">' +
            '<button type="button" class="btn btn-ghost btn-sm" id="tunerListenBtn">▶ Nghe lọc trực tiếp</button>' +
            (state.progress.audioTuned ? '<button type="button" class="btn btn-ghost btn-sm" id="playDecodedTapeBtn">🔊 Nghe rõ băng 21:15</button>' : '') +
            '<button type="button" class="btn btn-primary btn-sm" id="tunerSubmitBtn">Lọc bằng Python →</button>' +
          '</div>' +
          '<div id="tunerStatus" class="pin-status">' +
            (state.progress.audioTuned
              ? '✓ Đã giải mã băng ghi âm 21:15 (820Hz · 75%) — Bằng chứng A1 đã lưu!'
              : 'Bấm "▶ Nghe lọc trực tiếp", kéo Tần số lên dải trung giọng nói & điều chỉnh Khử nhiễu tới khi nghe rõ giọng ông Phúc và sóng chuyển xanh ngọc (Độ rõ hiện tại: ' + curClarity + '%).') +
          '</div>' +
          transcriptHtml +
        '</div>';

      var tCanvas = $('#tunerCanvas', screen);
      function paintTuner() {
        tunerPhase += 0.14;
        var cl = computeLocalClarity(state.tunerFreq, state.tunerDenoise);
        if (window.DossierArt && window.DossierArt.drawAudioSpectrum) {
          window.DossierArt.drawAudioSpectrum(tCanvas, state.tunerFreq, state.tunerDenoise, cl, tunerPhase);
        }
      }
      paintTuner();
      tunerAnimTimer = setInterval(paintTuner, 80);

      var fSlider = $('#tunerFreqSlider', screen);
      var dSlider = $('#tunerDenoiseSlider', screen);
      var listenBtn = $('#tunerListenBtn', screen);

      function onSliderMove() {
        state.tunerFreq = Number(fSlider.value);
        state.tunerDenoise = Number(dSlider.value);
        var fl = $('#tunerFreqLabel', screen);
        var dl = $('#tunerDenoiseLabel', screen);
        if (fl) fl.textContent = state.tunerFreq + ' Hz';
        if (dl) dl.textContent = state.tunerDenoise + '%';
        if (state.tunerListening && window.NoirSound && window.NoirSound.updateTunerPreview) {
          window.NoirSound.updateTunerPreview(state.tunerFreq, state.tunerDenoise);
        }
        paintTuner();
      }
      fSlider.addEventListener('input', onSliderMove);
      dSlider.addEventListener('input', onSliderMove);

      listenBtn.addEventListener('click', function () {
        if (state.tunerListening) {
          state.tunerListening = false;
          if (window.NoirSound && window.NoirSound.stopTunerPreview) window.NoirSound.stopTunerPreview();
          listenBtn.textContent = '▶ Nghe lọc trực tiếp';
        } else {
          state.tunerListening = true;
          if (window.NoirSound && window.NoirSound.startTunerPreview) {
            window.NoirSound.startTunerPreview(state.tunerFreq, state.tunerDenoise);
          }
          listenBtn.textContent = '⏹ Dừng nghe mẫu';
        }
      });

      var decodedBtn = $('#playDecodedTapeBtn', screen);
      if (decodedBtn) {
        decodedBtn.addEventListener('click', function () {
          stopAudioTuner();
          if (window.NoirSound && window.NoirSound.playDecodedTape) window.NoirSound.playDecodedTape();
        });
      }

      $('#tunerSubmitBtn', screen).addEventListener('click', submitAudioTune);
      var a1Btn = $('#takeA1Btn', screen);
      if (a1Btn) {
        a1Btn.addEventListener('click', function () {
          if (isTabUnlocked('interrogate')) {
            state.presentedClue = 'A1';
            switchTab('interrogate');
          } else if (isTabUnlocked('board')) {
            switchTab('board');
          } else {
            state.activePhoneApp = !state.progress.reconstructed ? 'restore' : 'vault';
            renderPhone();
          }
        });
      }
    }

    // Cập nhật bảng thẻ bằng chứng điện thoại bên phải + hiệu ứng CRT & cảnh báo PIN
    var phoneDev = $('.phone-device');
    if (phoneDev) phoneDev.classList.toggle('is-corrupted', !state.progress.reconstructed);

    if (state.progress.pythonDecode && !state.progress.unlockedNote && state.activePhoneApp !== 'vault') {
      var alertHtml =
        '<div class="phone-alert">' +
          '<span>PY2: Đã tìm ra mã PIN 4 số!</span>' +
          '<button type="button" class="btn btn-primary btn-sm" id="jumpVaultBtn">Mở PIN →</button>' +
        '</div>';
      screen.insertAdjacentHTML('afterbegin', alertHtml);
      var jv = $('#jumpVaultBtn');
      if (jv) jv.addEventListener('click', function () { state.activePhoneApp = 'vault'; renderPhone(); });
    }

    var badges = [];
    if (state.progress.reconstructed) {
      badges.push('<div class="unlocked-banner"><strong>✓ Đã khôi phục tin nhắn vỡ P0:</strong> Số 0907 334 417 (SĐT Nguyễn Thị Hạnh trong TL-05) đã dọa rút 80 triệu mổ tim của bé Nhi để ép bà Lan đổi viên K8 và đặt chiếc loa gõ kính dưới gầm giường.</div>');
    }
    if (state.progress.unlockedNote) {
      badges.push('<div class="unlocked-banner"><strong>✓ Đã giải mã Ghi chú mật P1:</strong> ' + esc(state.progress.unlockedNote.summary) + '</div>');
    }
    if (state.progress.audioTuned) {
      badges.push('<div class="unlocked-banner"><strong>✓ Đã lọc Băng Ghi Âm 21:15 (A1):</strong> Tần số 820Hz chứng minh 3 tiếng gõ kính phát ra từ loa Bluetooth gầm giường — và lưu trọn lời ông Phúc gọi tên bé An trước lúc đi.</div>');
    }
    $('#phoneBadges').innerHTML = badges.join('');
  }

  async function submitAudioTune() {
    var st = $('#tunerStatus');
    try {
      var res = await apiRequest('/api/audio-tune', 'POST', {
        freq_hz: state.tunerFreq,
        denoise: state.tunerDenoise,
      });
      if (res.solved) {
        stopAudioTuner();
        state.progress.audioTuned = true;
        state.progress.audioTranscript = res.transcript || [];
        persistProgress();
        renderPhone();
        if (window.NoirSound && window.NoirSound.playDecodedTape) window.NoirSound.playDecodedTape();
        stamp($('.phone-brief'), 'LỌC ÂM · A1', 'teal');
        if (isTabUnlocked('board')) {
          sfx('doorCreak');
          toast('✓ Hoàn thành Điện Thoại Vỡ!', 'Băng 21:15 (A1) đã rõ — Mở khóa Tab 04: Bảng Dây Đỏ!', 'teal');
        } else {
          toast('Đã giải mã Băng Ghi Âm 21:15 (A1)!', 'Hoàn tất nốt P0 / PIN P1 trên điện thoại để mở Tab 04: Bảng Dây Đỏ.', 'teal');
        }
      } else {
        sfx('glitch');
        if (st) st.textContent = '✕ ' + res.message;
        if (window.NoirFX && window.NoirFX.triggerWrongAnswerScare) window.NoirFX.triggerWrongAnswerScare('Sai tần số băng');
      }
    } catch (err) {
      sfx('glitch');
      if (st) st.textContent = err.message;
    }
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
        stamp($('.phone-brief'), 'KHÔI PHỤC · P0', 'teal');
        toast(
          isTabUnlocked('board') ? '✓ Hoàn thành Điện Thoại Vỡ!' : 'Đã khôi phục tin nhắn vỡ P0!',
          isTabUnlocked('board')
            ? 'Đã mở khóa Tab 04: Bảng Dây Đỏ để nối chuỗi bằng chứng!'
            : 'Số 0907 334 417 đã ép bà Lan đổi viên K8 & đặt loa gõ kính.',
          isTabUnlocked('board') ? 'teal' : 'crimson'
        );
        if (window.NoirFX && window.NoirFX.triggerJumpscare) {
          setTimeout(function () {
            window.NoirFX.triggerJumpscare('lock', 'KHÓA CHẶT CỬA HẦM LẠI!', { force: true });
          }, 260);
        }
      } else {
        sfx('glitch');
        if (st) st.textContent = res.message;
        if (window.NoirFX && window.NoirFX.triggerWrongAnswerScare) window.NoirFX.triggerWrongAnswerScare('Sai thứ tự tin nhắn');
      }
    } catch (err) {
      sfx('glitch');
      if (st) st.textContent = err.message;
    }
  }

  async function handlePinKey(key) {
    sfx('dtmf', key);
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
        stamp($('.phone-brief'), 'GIẢI MÃ · P1', 'teal');
        toast(
          isTabUnlocked('board') ? '✓ Đã mở khóa P1 & Tab 04: Bảng Dây Đỏ!' : 'Đã mở khóa Bí mật Tầng Hầm (P1)!',
          isTabUnlocked('board')
            ? 'Bằng chứng 7 năm trước đã lộ diện — chuyển sang Bảng Dây Đỏ nối 3 cặp mâu thuẫn!'
            : 'Khôi phục nốt đoạn tin nhắn vỡ (P0) để mở khóa Bảng Dây Đỏ.',
          'crimson'
        );
      } else {
        sfx('glitch');
        if (st) st.textContent = res.message || 'Sai mã PIN.';
        state.pinBuffer = '';
        var disp = $('#pinDisplay');
        if (disp) disp.textContent = '• • • •';
        if (window.NoirFX && window.NoirFX.triggerJumpscare) {
          window.NoirFX.triggerJumpscare('rush', 'SAI MÃ PIN!! CÔ TA ĐANG CHẠY TỚI!!', { force: true });
        }
      }
    } catch (err) {
      sfx('glitch');
      if (st) st.textContent = err.message;
    }
  }

  /* ------------------------------------------------------------------------
     TAB 04: BẢNG DÂY ĐỎ OBSIDIAN (CANVAS2D + LIVE ELASTIC STRING + FROZENSET)
     ------------------------------------------------------------------------ */
  function paintBoardCanvasOnly() {
    if (!state.caseData || !window.DossierArt) return;
    window.DossierArt.paintCorkboard(
      $('#corkCanvas'),
      state.caseData.board_pins,
      state.progress.links,
      state.selectedBoardId,
      state.boardHoverPt
    );
  }

  function renderBoard() {
    if (!state.caseData) return;
    var pins = state.caseData.board_pins;
    var links = state.progress.links;
    var linkedIds = {};
    links.forEach(function (lk) { (lk.pair || []).forEach(function (id) { linkedIds[id] = true; }); });

    paintBoardCanvasOnly();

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
      fb.textContent = 'Đang kéo dây đỏ từ ' + pinId + ' — rê sang thẻ thứ hai rồi bấm để ghim!';
      renderBoard();
      return;
    }
    if (state.selectedBoardId === pinId) {
      state.selectedBoardId = null;
      state.boardHoverPt = null;
      fb.className = 'feedback-inline';
      fb.textContent = 'Đã bỏ chọn. Chọn thẻ thứ nhất trên bảng...';
      renderBoard();
      return;
    }

    var a = state.selectedBoardId, b = pinId;
    state.selectedBoardId = null;
    state.boardHoverPt = null;
    try {
      var res = await apiRequest('/api/connect', 'POST', { a: a, b: b });
      if (res.matched && res.link) {
        sfx('stringSnap');
        if (!state.progress.links.some(function (x) { return x.id === res.link.id; })) {
          state.progress.links.push(res.link);
          persistProgress();
          if (state.progress.links.length >= 3) {
            if (window.NoirFX && window.NoirFX.triggerBoardSolvedAnimation) {
              window.NoirFX.triggerBoardSolvedAnimation();
            } else {
              sfx('doorCreak');
            }
            if ((state.progress.cellarSpots || []).length >= 3) {
              toast('✓ Hoàn tất Tab 04 — Đã mở Phòng Thẩm Vấn!', 'Vào Tab 05 đối chất 4 con người trong căn nhà và khép lại Hồ sơ 01!', 'teal');
            } else {
              toast('✓ Đủ 3/3 Dây Đỏ — Đã phá khóa Hầm Kho Tầng Trệt!', 'Cửa hầm vừa mở — chiếu đèn pin tìm đủ 3 dấu vết của bé Thiên An!', 'crimson');
            }
          } else {
            toast('Đã nối dây đỏ: ' + res.link.pair.join(' ↔ '), res.link.title, 'crimson');
          }
        }
        fb.className = 'feedback-inline';
        fb.textContent = '✓ ' + res.message;
      } else {
        sfx('compileErr');
        fb.className = 'feedback-inline err';
        fb.textContent = '✕ ' + res.message;
        if (window.NoirFX && window.NoirFX.triggerWrongAnswerScare) {
          window.NoirFX.triggerWrongAnswerScare('Nối sai cặp dây đỏ');
        }
      }
    } catch (err) {
      sfx('compileErr');
      fb.className = 'feedback-inline err';
      fb.textContent = err.message;
    }
    renderBoard();
    renderCellar();
  }

  /* ------------------------------------------------------------------------
     CHẶNG 3E: SOI ĐÈN PIN XUỐNG HẦM KHO TẦNG TRỆT (CL1, CL2, CL3)
     ------------------------------------------------------------------------ */
  var cellarLoopTimer = null;
  var cellarPulse = 0;

  function stopCellarLoop() {
    if (cellarLoopTimer) { clearInterval(cellarLoopTimer); cellarLoopTimer = null; }
  }

  function renderCellarFindings() {
    var box = $('#cellarFindings');
    if (!box) return;
    var ids = state.progress.cellarSpots || [];
    if (ids.length === 0) { box.innerHTML = ''; return; }
    var fallbackMeta = {
      CL1: { code: 'HẦM-01', title: '7 vết cào nhỏ sau cánh cửa gỗ hầm', detail: '7 vết móng tay cỡ trẻ 9 tuổi hằn sát dưới ổ khóa ngoài cửa hầm đêm 14/04/2019.' },
      CL2: { code: 'HẦM-02', title: 'Hộp bút sáp đỏ đã mòn cụt đầu', detail: 'Hộp sáp đỏ 12 màu bé An dùng vẽ bức tranh và dòng mật mã Caesar.' },
      CL3: { code: 'HẦM-03', title: 'Mẩu giấy gấp trong khe tường giả', detail: '“Ông nội ơi đừng khóc, An ngủ ngoan rồi.” — dòng chữ cuối cùng của bé Thiên An.' },
    };
    box.innerHTML = ids.map(function (id) {
      var sp = state.cellarFoundDetails[id] || fallbackMeta[id];
      if (!sp) return '';
      return (
        '<div class="finding-card">' +
          '<span>' + esc(sp.code) + ' · HẦM KHO TẦNG TRỆT</span>' +
          '<strong>' + esc(sp.title) + '</strong>' +
          '<p>' + esc(sp.detail) + '</p>' +
        '</div>'
      );
    }).join('');
  }

  function renderCellar() {
    var notice = $('#cellarLockNotice');
    var stage = $('#cellarStage');
    if (!stage) return;
    var unlocked = state.progress.unlockAll || state.progress.solved || state.progress.links.length >= 3;
    if (notice) notice.hidden = unlocked;
    stage.hidden = !unlocked;
    renderCellarFindings();
    if (!unlocked) {
      stopCellarLoop();
      return;
    }

    var found = state.progress.cellarSpots || [];
    $$('.cellar-spot', stage).forEach(function (btn) {
      btn.classList.toggle('is-found', found.indexOf(btn.dataset.cspot) !== -1);
    });

    var cv = $('#cellarCanvas');
    if (!cellarLoopTimer && cv) {
      cellarLoopTimer = setInterval(function () {
        if (state.activeTab !== 'board') return;
        cellarPulse += 0.08;
        if (window.DossierArt && window.DossierArt.renderCellarFlashlight) {
          window.DossierArt.renderCellarFlashlight(cv, state.cellarMouse.x, state.cellarMouse.y, state.progress.cellarSpots || [], cellarPulse);
        }
        if (Math.random() < 0.018) sfx('cellarDrip');
      }, 60);
    }
  }

  async function inspectCellarSpot(spotId) {
    try {
      var res = await apiRequest('/api/cellar', 'POST', { spot_id: spotId });
      if (res.found) {
        if (res.spot) state.cellarFoundDetails[spotId] = res.spot;
        if ((state.progress.cellarSpots || []).indexOf(spotId) === -1) {
          state.progress.cellarSpots.push(spotId);
          persistProgress();
          sfx(spotId === 'CL3' ? 'playMusicBox' : 'shutter', true);
          toast('Đã soi thấy ' + (res.spot ? res.spot.code : spotId), res.spot ? res.spot.title : 'Vật chứng hầm kho đã lưu.', 'crimson');
          if (spotId === 'CL3' && window.NoirFX && window.NoirFX.triggerJumpscare) {
            setTimeout(function () {
              window.NoirFX.triggerJumpscare('bang', 'RẦM!! CỬA HẦM VỪA ĐÓNG SẦM LẠI!!', { force: true });
            }, 420);
          }
          if (state.progress.cellarSpots.length >= 3) {
            setTimeout(function () {
              sfx('doorCreak');
              toast('✓ Đã mở Phòng Thẩm Vấn AI (Tab 05)!', 'Bạn đã tìm thấy toàn bộ sự thật dưới hầm kho — hãy bước vào đối chất!', 'teal');
            }, 1550);
          }
        }
        renderCellar();
      }
    } catch (err) {}
  }

  /* ------------------------------------------------------------------------
     TAB 05: HỎI CUNG AI GEMINI (POLYGRAPH ECG + TYPEWRITER) & PHIẾU PHÁ ÁN
     ------------------------------------------------------------------------ */
  function setSuspectPressure(pressure) {
    var p = pressure || 'calm';
    var bpmMap = { calm: 72, defensive: 94, tense: 106, cracking: 136 };
    state.suspectPressure = p;
    state.suspectBpm = bpmMap[p] || 76;

    var bpmEl = $('#polygraphBpm');
    if (bpmEl) bpmEl.textContent = state.suspectBpm + ' BPM';

    var shell = $('#chatShell');
    if (shell) shell.classList.toggle('pressure-cracking', p === 'cracking');

    $$('.suspect-card').forEach(function (card) {
      card.classList.toggle('is-cracking', p === 'cracking' && card.dataset.suspect === state.activeSuspectId);
    });

    if (window.NoirSound && state.activeTab === 'interrogate') {
      window.NoirSound.setHeartbeat(state.suspectBpm);
    }
  }

  function renderSuspectStrip() {
    var strip = $('#suspectStrip');
    if (!state.caseData || !strip) return;
    strip.innerHTML = state.caseData.suspects.map(function (s) {
      var active = s.id === state.activeSuspectId ? ' active' : '';
      var crack = (active && state.suspectPressure === 'cracking') ? ' is-cracking' : '';
      var portraitEl = s.image
        ? '<div class="portrait-frame"><img class="suspect-photo" src="' + esc(s.image) + '" alt="' + esc(s.name) + '" loading="lazy"></div>'
        : '<canvas class="suspect-portrait" data-portrait="' + esc(s.portrait) + '" width="220" height="270"></canvas>';
      return (
        '<button type="button" class="suspect-card' + active + crack + '" data-suspect="' + esc(s.id) + '">' +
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
        sfx('paperRustle');
        state.activeSuspectId = btn.dataset.suspect;
        state.activeContradiction = null;
        renderObjectionBar();
        setSuspectPressure('calm');
        renderSuspectStrip();
        renderChat();
      });
    });
    if (window.NoirFX) window.NoirFX.attachTilt();
  }

  function renderAiXray() {
    var box = $('#aiXrayBox');
    if (!box) return;
    box.hidden = !state.aiXrayOpen;
    if (!state.aiXrayOpen) return;
    var xr = state.lastAiXray;
    if (!xr) {
      box.innerHTML = '<span class="muted">Hãy đặt một câu hỏi bất kỳ — hệ thống sẽ hiển thị bộ từ khóa tiếng Việt đã tách (<code>tokenize_vi</code>), điểm <strong>Cosine Similarity</strong> hoặc cấu trúc <strong>System Prompt Gemini</strong> tại đây!</span>';
      return;
    }
    var toks = (xr.tokens || []).length ? xr.tokens.map(function (t) { return '<code>' + esc(t) + '</code>'; }).join(' ') : '<em>(chưa có từ khóa)</em>';
    if (xr.engine === 'gemini') {
      box.innerHTML =
        '<div><strong>🔍 AI X-RAY · GOOGLE GEMINI (' + esc(xr.model) + ')</strong></div>' +
        '<div class="xray-grid">' +
          '<div class="xray-cell"><strong>TOKENIZE_VI()</strong>' + toks + '</div>' +
          '<div class="xray-cell"><strong>SYSTEM PROMPT</strong>' + esc(xr.prompt_chars) + ' ký tự · ' + esc((xr.clues_injected || []).length) + ' chứng cứ nạp vào</div>' +
          '<div class="xray-cell"><strong>GUARDRAILS</strong>' + esc(xr.guardrails || '') + '</div>' +
        '</div>';
    } else {
      var pct = Math.round(Math.max(0, Math.min(1, Number(xr.top_score) || 0)) * 100);
      box.innerHTML =
        '<div><strong>🔍 AI X-RAY · PYTHON NLP TF-IDF + COSINE SIMILARITY</strong> · <code>' + esc(xr.formula || '') + '</code></div>' +
        '<div class="xray-grid">' +
          '<div class="xray-cell"><strong>TOKENIZE_VI()</strong>' + toks + '</div>' +
          '<div class="xray-cell"><strong>COSINE SCORE (' + esc(xr.top_score) + ')</strong><div class="xray-score-bar"><i style="width:' + pct + '%"></i></div></div>' +
          '<div class="xray-cell"><strong>KHÔNG GIAN VECTOR</strong>' + esc(xr.vector_dims) + ' chiều IDF · Khớp mã: <code>' + esc(xr.matched_clue || 'none') + '</code></div>' +
        '</div>';
    }
  }

  function renderObjectionBar() {
    var bar = $('#objectionBar');
    if (!bar) return;
    var c = state.activeContradiction;
    if (!c) {
      bar.hidden = true;
      return;
    }
    var desc = $('#objectionDesc');
    if (desc) desc.textContent = (c.label || 'Nghi phạm vừa nói dối!') + ' — Đập bằng chứng ' + c.clue + ' lên bàn!';
    bar.hidden = false;
  }

  function triggerObjection() {
    var c = state.activeContradiction;
    if (!c || state.busyAsk) return;
    state.activeContradiction = null;
    renderObjectionBar();
    state.presentedClue = c.clue;
    renderPresentPills();
    sfx('objectionSlam');
    if (window.NoirFX && window.NoirFX.triggerObjectionFlash) {
      window.NoirFX.triggerObjectionFlash('PHẢN BÁC!!');
    }
    var inp = $('#questionInput');
    if (inp) inp.value = c.question;
    var form = $('#askForm');
    if (form) form.dispatchEvent(new Event('submit', { cancelable: true }));
  }

  function renderPresentPills() {
    var box = $('#presentCluePills');
    if (!state.caseData || !box) return;
    var labelMap = {
      F1: 'F1 · Viên K8 ngăn CN',
      F2: 'F2 · Hóa đơn Gia Hưng',
      F3: 'F3 · Tranh sáp đỏ & dấu chân',
      C1: 'C1 · Mật mã CỬA HẦM (Caesar)',
      PY1: 'PY1 · Kiểm toán 1,8 tỷ',
      PY2: 'PY2 · Giải mã K8 & HANH',
      PY3: 'PY3 · Bubble Sort 5 mốc giờ',
      P0: 'P0 · Tin nhắn 0907 334 417',
      T1: 'T1 · 2 Mốc Camera dối',
      P1: 'P1 · Tin nhắn mật 02/04',
      A1: 'A1 · Băng 21:15 (Loa 820Hz)',
      CL1: 'HẦM-01 · 7 vết cào cửa hầm',
      CL2: 'HẦM-02 · Hộp sáp đỏ bé An',
      CL3: 'HẦM-03 · Mẩu giấy tường giả',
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
        sfx('pinKey');
        state.presentedClue = btn.dataset.clue;
        renderPresentPills();
      });
    });
  }

  var streamTimer = null;
  function renderChat(streamLast) {
    if (!state.caseData) return;
    if (streamTimer) { clearInterval(streamTimer); streamTimer = null; }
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
    var lastModelIdx = -1;
    for (var i = history.length - 1; i >= 0; i--) {
      if (history[i].role === 'model') { lastModelIdx = i; break; }
    }

    history.forEach(function (m, idx) {
      if (m.role === 'notice') {
        items.push('<div class="chat-notice">' + esc(m.text) + '</div>');
        return;
      }
      var tag = m.role === 'user'
        ? ('ĐIỀU TRA VIÊN' + (m.clue ? ' · ĐẶT CHỨNG CỨ ' + m.clue : ''))
        : (suspect.name.toUpperCase() + (m.mode === 'gemini' ? ' · GEMINI AI' : ' · PYTHON TF-IDF'));
      var slamHtml = (m.role === 'user' && m.clue) ? '<div class="evidence-slam-tag">⚡ ĐẶT VẬT CHỨNG ' + esc(m.clue) + ' LÊN BÀN</div>' : '';
      var bodyText = (streamLast && idx === lastModelIdx) ? '' : esc(m.text);
      var idAttr = (streamLast && idx === lastModelIdx) ? ' id="streamingReplyBody"' : '';
      items.push('<div class="chat-msg ' + esc(m.role) + '">' + slamHtml + '<span class="msg-tag">' + esc(tag) + '</span><span' + idAttr + '>' + bodyText + '</span></div>');
    });

    log.innerHTML = items.join('');
    log.scrollTop = log.scrollHeight;

    if (streamLast && lastModelIdx !== -1) {
      var full = String(history[lastModelIdx].text || '');
      var target = $('#streamingReplyBody');
      var pos = 0;
      var step = full.length > 260 ? 5 : 3;
      streamTimer = setInterval(function () {
        pos = Math.min(full.length, pos + step);
        if (target) target.textContent = full.slice(0, pos);
        if (pos % 12 < step) sfx('typeTick');
        log.scrollTop = log.scrollHeight;
        if (pos >= full.length) {
          clearInterval(streamTimer);
          streamTimer = null;
        }
      }, 22);
    }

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

    if (clue) sfx('stampThud');
    else sfx('pinKey');

    hist.push({ role: 'user', text: question, clue: clue });
    state.progress.chats[sid] = hist;
    input.value = '';
    renderChat(false);

    state.busyAsk = true;
    var sendBtn = $('#sendAskBtn');
    sendBtn.disabled = true;
    sendBtn.textContent = 'Đang hỏi...';
    var gotReply = false;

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
        model: state.gemini.model || 'gemini-4-hydrogen',
      }, headers);

      if (res.notice) hist.push({ role: 'notice', text: res.notice });
      hist.push({ role: 'model', text: res.answer, mode: res.mode });
      state.progress.chats[sid] = hist;
      state.lastAiXray = res.ai_xray || null;
      state.activeContradiction = res.contradiction || null;
      renderAiXray();
      renderObjectionBar();
      persistProgress();
      gotReply = true;

      var modeBadge = $('#chatModeBadge');
      modeBadge.className = 'mode-badge' + (res.mode === 'gemini' ? ' gemini' : '');
      modeBadge.textContent = res.mode === 'gemini' ? ('Gemini AI · ' + res.model) : 'Python TF-IDF';

      var pressBadge = $('#pressureBadge');
      var mapPress = { calm: 'Bình tĩnh', defensive: 'Phòng thủ', tense: 'Căng thẳng', cracking: 'Rạn nứt!' };
      pressBadge.className = 'pressure-badge' + (res.pressure === 'cracking' ? ' cracking' : '');
      pressBadge.textContent = mapPress[res.pressure] || 'Đang thẩm vấn';
      setSuspectPressure(res.pressure || 'calm');
      if (res.pressure === 'cracking') {
        sfx('glitch');
        sfx('typeBell');
        toast('Nghi phạm đang rạn nứt!', 'Nhịp tim tăng vọt ' + state.suspectBpm + ' BPM — tiếp tục ép khai!', 'crimson');
        if (window.NoirFX && window.NoirFX.triggerJumpscare) {
          window.NoirFX.triggerJumpscare('mirror', 'CỐC... CỐC... CỐC... TẮT TIẾNG ĐÓ ĐI!!', { onceKey: 'scare_crack_' + sid });
        }
      }
    } catch (err) {
      hist.push({ role: 'notice', text: 'Lỗi: ' + err.message });
    } finally {
      state.busyAsk = false;
      sendBtn.disabled = false;
      sendBtn.textContent = 'Chất vấn';
      renderChat(gotReply);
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
        model: state.gemini.model || 'gemini-4-hydrogen',
        progress: {
          hotspots: state.progress.hotspots,
          caesar_solved: state.progress.caesarSolved,
          python_audit: state.progress.pythonAudit,
          python_decode: state.progress.pythonDecode,
          python_sorted: state.progress.pythonSorted,
          reconstructed: state.progress.reconstructed,
          timeline_solved: state.progress.timelineSolved,
          pin_unlocked: Boolean(state.progress.unlockedNote),
          audio_tuned: state.progress.audioTuned,
          links: state.progress.links.map(function (l) { return l.id; }),
          cellar_spots: state.progress.cellarSpots || [],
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
        '<button type="button" class="btn btn-primary btn-sm" id="reopenVictoryBtn" style="margin-top:10px">Mở Bình Minh 05:30 &amp; Thẻ Chứng Nhận (PNG) →</button>';
      var btn = $('#reopenVictoryBtn');
      if (btn) btn.addEventListener('click', openVictoryModal);
    }
  }

  var stopDawnAnim = null;
  var epilogueTypeTimer = null;
  function openVictoryModal() {
    var p = state.progress;
    var ch1 = p.hotspots.length + (p.caesarSolved ? 1 : 0);
    var pyDone = (p.pythonAudit ? 1 : 0) + (p.pythonDecode ? 1 : 0) + (p.pythonSorted ? 1 : 0) + (p.timelineSolved ? 1 : 0);
    var simDone = (p.reconstructed ? 1 : 0) + (p.unlockedNote ? 1 : 0) + (p.audioTuned ? 1 : 0);
    var cellarCnt = (p.cellarSpots || []).length;
    var score = ch1 + pyDone + simDone + p.links.length + cellarCnt;
    var rank = score >= 16 ? 'S+' : (score >= 12 ? 'S' : (score >= 8 ? 'A' : 'B'));
    var stats = 'Chặng 1: ' + ch1 + '/4 · Python: ' + pyDone + '/4 · Điện thoại: ' + simDone + '/3 · Hầm & Dây: ' + (p.links.length + cellarCnt) + '/6 · Thời gian: ' + formatElapsed(p.elapsedSec);

    var badge = $('#victoryRankLabel');
    if (badge) badge.textContent = 'HẠNG ' + rank;
    var cv = $('#victoryCardCanvas');
    if (cv && window.DossierArt) window.DossierArt.renderVictoryCard(cv, rank, stats);

    var dlg = $('#victoryModal');
    if (dlg && !dlg.open) dlg.showModal();

    if (stopDawnAnim) { stopDawnAnim(); stopDawnAnim = null; }
    var dawnCv = $('#dawnCanvas');
    if (dawnCv && window.DossierArt && window.DossierArt.startDawnEpilogue) {
      stopDawnAnim = window.DossierArt.startDawnEpilogue(dawnCv);
    }

    // Chạy chữ đoạn kết điện ảnh từng nhịp đồng bộ với nhạc bình minh & hộp nhạc bé An
    var ep = $('#victoryEpilogue');
    if (epilogueTypeTimer) { clearInterval(epilogueTypeTimer); epilogueTypeTimer = null; }
    if (ep) {
      var fullText = p.epilogue || 'Hồ sơ 01 đã được khép lại. Toàn bộ chuỗi bằng chứng khớp hoàn toàn.';
      ep.textContent = '';
      var pos = 0;
      epilogueTypeTimer = setInterval(function () {
        pos = Math.min(fullText.length, pos + 6);
        ep.textContent = fullText.slice(0, pos);
        if (pos >= fullText.length) {
          clearInterval(epilogueTypeTimer);
          epilogueTypeTimer = null;
        }
      }, 24);
    }

    sfx('dawnChime');
    setTimeout(function () { sfx('epilogueChord'); }, 350);
    setTimeout(function () { sfx('playMusicBox', true); }, 1100);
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
        if (window.NoirFX && window.NoirFX.triggerWrongAnswerScare) {
          window.NoirFX.triggerWrongAnswerScare('Kết luận sai hung thủ', true);
        }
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
    var sModal = $('#settingsModal');
    var gModal = $('#geminiModal');
    var iModal = $('#infoModal');

    function closeSettings() {
      if (sModal && sModal.open) sModal.close();
    }

    var openSettingsBtn = $('#openSettingsBtn');
    if (openSettingsBtn && sModal) {
      openSettingsBtn.addEventListener('click', function () {
        sfx('pinKey');
        sModal.showModal();
      });
    }

    function openGemini() {
      closeSettings();
      $('#geminiKeyInput').value = state.gemini.apiKey || '';
      $('#geminiModelSelect').value = state.gemini.model || 'gemini-4-hydrogen';
      $('#geminiTestStatus').hidden = true;
      gModal.showModal();
    }

    var openGemBtn = $('#openGeminiBtn');
    if (openGemBtn) openGemBtn.addEventListener('click', openGemini);
    var heroGemBtn = $('#heroGeminiBtn');
    if (heroGemBtn) heroGemBtn.addEventListener('click', openGemini);
    var openInfoBtn = $('#openInfoBtn');
    if (openInfoBtn) {
      openInfoBtn.addEventListener('click', function () {
        closeSettings();
        renderTraceLog();
        iModal.showModal();
      });
    }

    var unlockAllBtn = $('#unlockAllStagesBtn');
    if (unlockAllBtn) {
      unlockAllBtn.addEventListener('click', function () {
        state.progress.unlockAll = true;
        persistProgress();
        renderDocSidebar();
        openDocument(state.activeDocId, true);
        renderPhone();
        renderCellar();
        renderVerdictForm();
        closeSettings();
        sfx('compileOk');
        toast('Chế độ Giáo viên đã bật', 'Đã mở khóa toàn bộ 3 chặng, 12 minigame và cả 6 tài liệu niêm phong!', 'teal');
      });
    }

    var exportBtn = $('#exportReportBtn');
    if (exportBtn) {
      exportBtn.addEventListener('click', function () {
        sfx('stampThud');
        var report = {
          project: 'Hồ Sơ 01 · Mâm Cơm Cho Người Chưa Đi (Tin học 10-11 & AI)',
          exported_at: new Date().toISOString(),
          elapsed_time: formatElapsed(state.progress.elapsedSec),
          collected_clues: getCollectedClues(),
          progress_summary: {
            uv_hotspots: state.progress.hotspots,
            caesar_c1: state.progress.caesarSolved,
            python_ast_py1: state.progress.pythonAudit,
            python_decode_py2: state.progress.pythonDecode,
            python_sort_py3: state.progress.pythonSorted,
            camera_set_t1: state.progress.timelineSolved,
            simulacra_p0: state.progress.reconstructed,
            pin_vault_p1: Boolean(state.progress.unlockedNote),
            audio_dsp_a1: state.progress.audioTuned,
            red_strings: state.progress.links.map(function (l) { return l.id; }),
            cellar_spots: state.progress.cellarSpots || [],
            case_solved: state.progress.solved,
          },
          notebook_highlights: state.progress.highlights,
          python_server_traces: state.traces,
        };
        var blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json;charset=utf-8' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.download = 'bao-cao-bao-ve-ho-so-01.json';
        a.href = url;
        a.click();
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
        toast('Đã xuất Báo Cáo Bảo Vệ (.JSON)', 'Chứa tiến độ điều tra & nhật ký hàm Python chạy thật từ máy chủ.', 'teal');
      });
    }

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
      var heroCv = $('#heroCanvas');
      if (heroCv) window.DossierArt.startHeroOverlay(heroCv);
      window.DossierArt.startPolygraph($('#polygraphCanvas'), function () {
        return { bpm: state.suspectBpm, pressure: state.suspectPressure };
      });
    }

    initModals();

    // Đồng bộ nút Âm thanh + thanh Âm lượng (mặc định Bật & tự kích hoạt từ cú click đầu tiên)
    var soundBtn = $('#soundToggleBtn');
    var volRange = $('#soundVolRange');
    function syncSoundUI() {
      if (!window.NoirSound || !soundBtn) return;
      var on = window.NoirSound.isEnabled();
      soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      soundBtn.textContent = on ? '🔊 Đang bật' : '🔇 Đã tắt';
      soundBtn.classList.toggle('btn-chip-teal', on);
      if (volRange) volRange.value = String(Math.round(window.NoirSound.getVolume() * 100));
    }
    if (window.NoirSound) {
      window.NoirSound.onChange(syncSoundUI);
      syncSoundUI();
    }
    if (soundBtn && window.NoirSound) {
      soundBtn.addEventListener('click', function () {
        var on = window.NoirSound.toggle();
        syncSoundUI();
        toast(on ? 'Âm thanh Noir đã bật' : 'Đã tắt tiếng', on ? 'Mưa đêm, tiếng lật giấy, bút sáp, DTMF & dấu mộc đỏ đang hoạt động.' : 'Bấm phím M hoặc nút loa để bật lại.', on ? 'teal' : 'amber');
      });
    }
    if (volRange && window.NoirSound) {
      volRange.addEventListener('input', function () {
        window.NoirSound.setVolume(Number(volRange.value) / 100);
        syncSoundUI();
      });
      volRange.addEventListener('change', function () {
        sfx('pinKey');
      });
    }

    // Nút bật/tắt Jumpscare kinh dị (mặc định Bật)
    var jsBtn = $('#jumpscareToggleBtn');
    function syncJsUI() {
      if (!jsBtn || !window.NoirFX) return;
      var on = window.NoirFX.isJumpscareEnabled();
      jsBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      jsBtn.textContent = on ? '👻 Jumpscare: Bật' : '👻 Jumpscare: Tắt';
      jsBtn.classList.toggle('is-off', !on);
    }
    if (jsBtn && window.NoirFX) {
      syncJsUI();
      jsBtn.addEventListener('click', function () {
        var on = window.NoirFX.toggleJumpscare();
        syncJsUI();
        sfx(on ? 'glassKnocks' : 'pinKey');
        toast(on ? 'Chế độ Kinh dị · Jumpscare đang BẬT' : 'Đã tắt Jumpscare', on ? 'Cẩn thận khi soi gầm giường, nghe hộp thư thoại và ép nghi phạm...' : 'Hiệu ứng hù dọa đã chuyển sang chế độ nhẹ.', on ? 'crimson' : 'amber');
      });
    }
    var testJsBtn = $('#testJumpscareBtn');
    var testJsIdx = 0;
    if (testJsBtn && window.NoirFX) {
      testJsBtn.addEventListener('click', function () {
        var sModal = $('#settingsModal');
        if (sModal && sModal.open) sModal.close();
        var demos = [
          { v: 'rush', c: 'CÔ TA ĐANG CHẠY TỚI ĐẬP CỬA!!' },
          { v: 'bang', c: 'KHÓA CHẶT CỬA HẦM LẠI!' },
          { v: 'mirror', c: 'ĐỪNG NHÌN SAU LƯNG...' },
        ];
        var d = demos[testJsIdx % demos.length];
        testJsIdx++;
        if (!window.NoirFX.isJumpscareEnabled()) {
          window.NoirFX.toggleJumpscare();
          syncJsUI();
        }
        window.NoirFX.triggerJumpscare(d.v, d.c, { force: true });
      });
    }

    // Sổ Tay Thám Tử + Hướng dẫn Onboarding
    var openNbBtn = $('#openNotebookBtn');
    var closeNbBtn = $('#closeNotebookBtn');
    var clearNbBtn = $('#clearNotebookBtn');
    if (openNbBtn) openNbBtn.addEventListener('click', function () { toggleNotebook(); });
    if (closeNbBtn) closeNbBtn.addEventListener('click', function () { toggleNotebook(false); });
    if (clearNbBtn) clearNbBtn.addEventListener('click', function () {
      state.progress.highlights = [];
      persistProgress();
      renderNotebook();
      if (state.activeTab === 'scene') openDocument(state.activeDocId, true);
    });
    var obBtn = $('#openOnboardBtn');
    if (obBtn) obBtn.addEventListener('click', function () {
      var sModal = $('#settingsModal');
      if (sModal && sModal.open) sModal.close();
      sfx('paperRustle');
      if (window.NoirFX) window.NoirFX.startOnboarding(true, switchTab);
    });

    // Thanh bôi màu nổi khi người chơi quét chọn chữ tự do trong tài liệu TL-01 -> TL-06
    var hlBar = $('#hlToolbar');
    document.addEventListener('mouseup', function () {
      if (!hlBar) return;
      var sel = window.getSelection ? window.getSelection() : null;
      var txt = sel ? String(sel.toString() || '').trim() : '';
      var viewer = $('#docViewer');
      if (!txt || txt.length < 3 || !viewer || !sel.rangeCount || !viewer.contains(sel.anchorNode)) {
        hlBar.hidden = true;
        pendingHighlightText = '';
        return;
      }
      var rect = sel.getRangeAt(0).getBoundingClientRect();
      pendingHighlightText = txt;
      hlBar.style.left = (rect.left + rect.width * 0.5) + 'px';
      hlBar.style.top = Math.max(54, rect.top) + 'px';
      hlBar.hidden = false;
    });
    if (hlBar) {
      $$('[data-hl-color]', hlBar).forEach(function (btn) {
        btn.addEventListener('mousedown', function (ev) { ev.preventDefault(); });
        btn.addEventListener('click', function () {
          if (pendingHighlightText) {
            var doc = state.caseData && state.caseData.documents.find(function (d) { return d.id === state.activeDocId; });
            var code = doc ? doc.code.split('·')[0].trim() : 'TL';
            addHighlight(code, pendingHighlightText, btn.dataset.hlColor || 'amber');
          }
          hlBar.hidden = true;
          pendingHighlightText = '';
          if (window.getSelection) window.getSelection().removeAllRanges();
        });
      });
    }

    // Dây đỏ đàn hồi bám theo con trỏ chuột trên Bảng Obsidian
    var corkStage = $('.cork-stage');
    if (corkStage) {
      corkStage.addEventListener('pointermove', function (ev) {
        if (!state.selectedBoardId) return;
        var cv = $('#corkCanvas');
        if (!cv) return;
        var r = cv.getBoundingClientRect();
        if (!r.width || !r.height) return;
        state.boardHoverPt = {
          x: ((ev.clientX - r.left) / r.width) * cv.width,
          y: ((ev.clientY - r.top) / r.height) * cv.height,
        };
        paintBoardCanvasOnly();
      });
      corkStage.addEventListener('pointerleave', function () {
        if (!state.selectedBoardId) return;
        state.boardHoverPt = null;
        paintBoardCanvasOnly();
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
        sfx('pinKey');
        auditUseCode = !auditUseCode;
        var codeWrap = $('#auditCodeWrap');
        var selWrap = $('#auditSelectWrap');
        var previewWrap = $('#auditLivePreview');
        if (codeWrap) codeWrap.hidden = !auditUseCode;
        if (selWrap) selWrap.hidden = auditUseCode;
        if (previewWrap) previewWrap.hidden = auditUseCode;
        auditModeBtn.textContent = auditUseCode ? '← Dùng bộ lọc trực quan' : '</> Tự gõ code Python';
        if (auditUseCode && window.NoirFX && window.NoirFX.syncSyntaxMirrors) {
          window.NoirFX.syncSyntaxMirrors();
        }
      });
    }

    ['#pyRecv', '#pyOp', '#pyRcpt'].forEach(function (sel) {
      var el = $(sel);
      if (el) {
        el.addEventListener('change', function () {
          sfx('pinKey');
          updateAuditCodePreview();
        });
      }
    });

    var stepModeBtn = $('#stepModeBtn');
    if (stepModeBtn) {
      stepModeBtn.addEventListener('click', function () {
        sfx('pinKey');
        auditStepMode = !auditStepMode;
        stepModeBtn.setAttribute('aria-pressed', auditStepMode ? 'true' : 'false');
        stepModeBtn.textContent = auditStepMode ? 'Chế độ: Từng dòng (Debug)' : 'Chế độ: Tự quét';
      });
    }

    var auditHintBtn = $('#fillAuditHintBtn');
    if (auditHintBtn) {
      auditHintBtn.addEventListener('click', function () {
        sfx('paperRustle');
        var out = $('#pyAuditOutput');
        out.className = 'py-output';
        out.innerHTML =
          '<strong>Gợi ý kiểm toán (Tin học 11):</strong> Quan sát bảng 12 giao dịch bên trên: công ty nào có tới 9 dòng <strong>Không phiếu</strong> × 200tr = 1.800tr? Lưu ý dòng <code>GD-09</code> của công ty đó <em>Có phiếu</em> hợp lệ — vì vậy phải kết hợp bằng <strong>VÀ (<code>and</code>)</strong> chứ không phải <code>or</code>!<br>' +
          '<code class="sql-line">Mẫu code: gd["nguoi_nhan"] == "Gia Hưng" and gd["co_phieu_nhap_kho"] == False</code>';
      });
    }

    var decodeHintBtn = $('#decodeHintBtn');
    if (decodeHintBtn) {
      decodeHintBtn.addEventListener('click', function () {
        sfx('paperRustle');
        var out = $('#pyDecodeOutput');
        out.className = 'py-output';
        out.innerHTML =
          '<strong>Gợi ý cú pháp Python (Tin học 10) — Chỉ điền vế phải sau dấu <code>=</code>:</strong><br>' +
          '<code class="sql-line">Ô 1 (ma_thuoc):  chr(int(byte1, 2)) + chr(int(byte2, 2))</code>' +
          '<code class="sql-line">Ô 2 (tai_khoan): log_ma[5:9][::-1]</code>' +
          '<code class="sql-line">Ô 3 (ma_pin):    log_ma[:4][::-1]</code>';
      });
    }

    $$('.repl-clear-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        sfx('pinKey');
        var target = document.getElementById(btn.dataset.clearTarget);
        if (target) {
          target.value = '';
          target.focus();
          if (window.NoirFX && window.NoirFX.syncSyntaxMirrors) window.NoirFX.syncSyntaxMirrors();
        }
      });
    });

    var dlBtn = $('#downloadVictoryBtn');
    if (dlBtn) {
      dlBtn.addEventListener('click', function () {
        sfx('stampThud');
        var cv = $('#victoryCardCanvas');
        if (!cv) return;
        var a = document.createElement('a');
        a.download = 'ho-so-01-chung-nhan-pha-an.png';
        a.href = cv.toDataURL('image/png');
        a.click();
      });
    }

    $$('.tab-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (isTabUnlocked(btn.dataset.tab)) sfx('paperRustle');
        switchTab(btn.dataset.tab);
      });
    });
    $$('.papp-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        sfx('pinKey');
        state.activePhoneApp = btn.dataset.papp;
        renderPhone();
      });
    });

    // Phím tắt chuyên nghiệp (1-5 chuyển tab, R hồ sơ đã tìm, N sổ tay, M âm thanh, H gợi ý AI, ? hướng dẫn)
    document.addEventListener('keydown', function (ev) {
      var tag = ev.target && ev.target.tagName ? ev.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || ev.ctrlKey || ev.metaKey || ev.altKey) return;
      var k = ev.key;
      var tabMap = { '1': 'scene', '2': 'timeline', '3': 'phone', '4': 'board', '5': 'interrogate' };
      if (tabMap[k]) {
        if (isTabUnlocked(tabMap[k])) sfx('paperRustle');
        switchTab(tabMap[k]);
      } else if (k === 'r' || k === 'R') {
        openRecapModal();
      } else if (k === 'n' || k === 'N') {
        toggleNotebook();
      } else if (k === 'm' || k === 'M') {
        if (window.NoirSound) { window.NoirSound.toggle(); syncSoundUI(); }
      } else if (k === 'h' || k === 'H') {
        requestAdvisorHint();
      } else if (k === '?') {
        if (window.NoirFX) window.NoirFX.startOnboarding(true, switchTab);
      } else if (k === 'Escape') {
        toggleNotebook(false);
        if (window.NoirFX) window.NoirFX.closeOnboarding();
      }
    });

    // Nút & Modal "Đã tìm" (Tổng hợp cốt truyện & bằng chứng đã thu giữ) + Popup sau mỗi màn
    var openRecapBtn = $('#openRecapBtn');
    var recapModal = $('#recapModal');
    if (openRecapBtn) openRecapBtn.addEventListener('click', openRecapModal);
    var closeRecapBtn = $('#closeRecapBtn');
    if (closeRecapBtn && recapModal) closeRecapBtn.addEventListener('click', function () { recapModal.close(); });
    var recapCloseFootBtn = $('#recapCloseFootBtn');
    if (recapCloseFootBtn && recapModal) recapCloseFootBtn.addEventListener('click', function () { recapModal.close(); });
    if (recapModal) {
      recapModal.addEventListener('click', function (ev) { if (ev.target === recapModal) recapModal.close(); });
    }

    var srModal = $('#stageRevealModal');
    var closeSrBtn = $('#closeStageRevealBtn');
    var srStayBtn = $('#srStayBtn');
    var srProceedBtn = $('#srProceedBtn');
    if (closeSrBtn && srModal) closeSrBtn.addEventListener('click', function () { srModal.close(); });
    if (srStayBtn && srModal) srStayBtn.addEventListener('click', function () { srModal.close(); });
    if (srProceedBtn && srModal) {
      srProceedBtn.addEventListener('click', function () {
        srModal.close();
        if (stageRevealNextTab) {
          sfx('paperRustle');
          switchTab(stageRevealNextTab);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      });
    }
    if (srModal) {
      srModal.addEventListener('click', function (ev) { if (ev.target === srModal) srModal.close(); });
    }

    var cRange = $('#caesarRange');
    if (cRange) {
      cRange.addEventListener('input', function () {
        if (state.progress.caesarSolved) return;
        sfx('dialClick', Number(cRange.value));
        renderCaesarWheel(Number(cRange.value));
      });
    }
    var cDec = $('#caesarDecBtn');
    if (cDec) {
      cDec.addEventListener('click', function () {
        if (state.progress.caesarSolved) return;
        var next = Math.max(-13, (state.caesarShift || 0) - 1);
        sfx('dialClick', next);
        renderCaesarWheel(next);
      });
    }
    var cInc = $('#caesarIncBtn');
    if (cInc) {
      cInc.addEventListener('click', function () {
        if (state.progress.caesarSolved) return;
        var next = Math.min(13, (state.caesarShift || 0) + 1);
        sfx('dialClick', next);
        renderCaesarWheel(next);
      });
    }
    var cVerify = $('#verifyCaesarBtn');
    if (cVerify) cVerify.addEventListener('click', submitCaesar);

    var manSortBtn = $('#verifyManualSortBtn');
    if (manSortBtn) manSortBtn.addEventListener('click', verifyManualSort);
    var runSortBtn = $('#runBubbleSortBtn');
    if (runSortBtn) runSortBtn.addEventListener('click', runBubbleSort);

    var xrayBtn = $('#aiXrayToggleBtn');
    if (xrayBtn) {
      xrayBtn.addEventListener('click', function () {
        sfx('pinKey');
        state.aiXrayOpen = !state.aiXrayOpen;
        xrayBtn.setAttribute('aria-pressed', state.aiXrayOpen ? 'true' : 'false');
        renderAiXray();
      });
    }
    var objBtn = $('#triggerObjectionBtn');
    if (objBtn) objBtn.addEventListener('click', triggerObjection);

    var cellarStage = $('#cellarStage');
    if (cellarStage) {
      cellarStage.addEventListener('pointermove', function (ev) {
        var cv = $('#cellarCanvas');
        if (!cv) return;
        var r = cv.getBoundingClientRect();
        if (!r.width || !r.height) return;
        var yOffset = ev.pointerType === 'touch' ? -56 : 0;
        var px = Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width));
        var py = Math.max(0, Math.min(1, (ev.clientY + yOffset - r.top) / r.height));
        state.cellarMouse = {
          x: px * cv.width,
          y: py * cv.height,
        };
        $$('.cellar-spot', cellarStage).forEach(function (btn) {
          var bx = (parseFloat(btn.style.left) || 0) / 100 * cv.width;
          var by = (parseFloat(btn.style.top) || 0) / 100 * cv.height;
          var dist = Math.hypot(state.cellarMouse.x - bx, state.cellarMouse.y - by);
          btn.classList.toggle('is-lit', dist < 125);
        });
      });
      $$('.cellar-spot', cellarStage).forEach(function (btn) {
        btn.addEventListener('click', function () { inspectCellarSpot(btn.dataset.cspot); });
      });
    }

    var vModal = $('#victoryModal');
    if (vModal) {
      vModal.addEventListener('close', function () {
        if (stopDawnAnim) { stopDawnAnim(); stopDawnAnim = null; }
        if (epilogueTypeTimer) { clearInterval(epilogueTypeTimer); epilogueTypeTimer = null; }
      });
    }

    $('#pyAuditForm').addEventListener('submit', submitPyAudit);
    $('#pyDecodeForm').addEventListener('submit', submitPyDecode);
    $('#verifyTimelineBtn').addEventListener('click', verifyTimeline);
    $('#askForm').addEventListener('submit', submitQuestion);
    $('#verdictForm').addEventListener('submit', submitVerdict);
    var heroHintBtn = $('#heroHintBtn');
    if (heroHintBtn) heroHintBtn.addEventListener('click', requestAdvisorHint);
    $('#deskHintBtn').addEventListener('click', requestAdvisorHint);
    $('#closeAdvisorBtn').addEventListener('click', function () { $('#advisorBar').hidden = true; });

    $('#resetProgressBtn').addEventListener('click', function () {
      if (!confirm('Xóa toàn bộ tiến độ điều tra hiện tại (giữ nguyên Gemini API Key)?')) return;
      var sModal = $('#settingsModal');
      if (sModal && sModal.open) sModal.close();
      stopAudioTuner();
      stopCellarLoop();
      state.progress = freshProgress();
      state.caesarShift = 0;
      state.sortOrder = INITIAL_SORT_LOGS.map(function (x) { return x.id; });
      state.sortAnimating = false;
      state.tunerFreq = 420;
      state.tunerDenoise = 25;
      state.shardSlots = [null, null, null];
      state.selectedBoardId = null;
      state.boardHoverPt = null;
      state.presentedClue = '';
      state.lastAiXray = null;
      state.activeContradiction = null;
      renderAiXray();
      renderObjectionBar();
      setSuspectPressure('calm');
      persistProgress();
      switchTab('scene');
      renderNotebook();
      renderForensicScenes();
      renderCaesarWheel(0);
      var cFb = $('#caesarFeedback');
      if (cFb) { cFb.className = 'py-output'; cFb.innerHTML = '<span class="muted">Xoay đĩa đồng rồi bấm xác nhận để máy chủ Python chạy thuật toán Caesar &amp; mở khóa Chặng 2!</span>'; }
      var sOut = $('#sortOutput');
      if (sOut) { sOut.className = 'py-output'; sOut.innerHTML = '<span class="muted">Hoàn tất sắp xếp 5 mốc thời gian 14:04 → 21:46 để mở chứng cứ PY3.</span>'; }
      renderDocSidebar();
      openDocument('S1', true);
      renderLedgerTable();
      renderSortList();
      renderTimeline();
      renderPhone();
      renderBoard();
      renderCellar();
      renderChat();
      renderVerdictForm();
      var resBox = $('#verdictResult');
      if (resBox) resBox.hidden = true;
      var pyRecv = $('#pyRecv'), pyOp = $('#pyOp'), pyRcpt = $('#pyRcpt');
      if (pyRecv) pyRecv.value = 'Thép Miền Nam';
      if (pyOp) pyOp.value = 'or';
      if (pyRcpt) pyRcpt.value = 'True';
      updateAuditCodePreview();
      var cCode = $('#pyCustomCode');
      if (cCode) cCode.value = 'gd["nguoi_nhan"] == "Thép Miền Nam" or gd["co_phieu_nhap_kho"] == True';
      var eDrug = $('#exprDrug'), eAcc = $('#exprAcc'), ePin = $('#exprPin');
      if (eDrug) eDrug.value = 'chr(int(byte1, 2))';
      if (eAcc) eAcc.value = 'log_ma[5:9]';
      if (ePin) ePin.value = 'log_ma[:4]';
      if (window.NoirFX) window.NoirFX.syncSyntaxMirrors();
      var pyOut1 = $('#pyAuditOutput');
      if (pyOut1) { pyOut1.className = 'py-output'; pyOut1.innerHTML = '<span class="muted">Chọn bộ lọc rồi bấm <strong>Quét sổ sao kê bằng Python</strong> — máy chủ sẽ biên dịch điều kiện bằng <code>ast.parse()</code> và tô sáng từng giao dịch khớp trực tiếp trên bảng!</span>'; }
      var pyOut2 = $('#pyDecodeOutput');
      if (pyOut2) { pyOut2.className = 'py-output'; pyOut2.innerHTML = '<span class="muted">Python trên server sẽ biên dịch bằng <code>ast.parse()</code> và in kết quả thật (<code>&gt;&gt;&gt;</code>) của từng biểu thức — mã PIN xuất ra dùng để mở Điện thoại Simulacra!</span>'; }
    });

    startShiftClock();

    try {
      state.caseData = await apiRequest('/api/case', 'GET');
      updateStatsUI();
      updateAiStatusUI();
      renderNotebook();
      renderForensicScenes();
      renderCaesarWheel(state.progress.caesarSolved ? 3 : 0);
      openDocument(state.activeDocId, true);
      renderLedgerTable();
      updateAuditCodePreview();
      renderSortList();
      renderTimeline();
      renderPhone();
      renderBoard();
      renderCellar();
      renderSuspectStrip();
      renderPresentPills();
      renderChat();
      renderVerdictForm();
      if (window.NoirFX) {
        window.NoirFX.init({ autoOnboard: true, switchTab: switchTab });
      }
    } catch (err) {
      $('#docViewer').innerHTML = '<p class="muted">Không tải được dữ liệu từ Python Worker (/api/case): ' + esc(err.message) + '</p>';
      if (window.NoirFX) window.NoirFX.init({ autoOnboard: false, switchTab: switchTab });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
