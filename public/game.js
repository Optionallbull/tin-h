/* ==========================================================================
   GAME.JS — ĐIỀU KHIỂN BÀN ĐIỀU TRA, ĐIỆN THOẠI SIMULACRA, DÂY ĐỎ & GEMINI AI
   Tiến độ chơi & Gemini API Key chỉ lưu cục bộ trong localStorage trình duyệt.
   Mọi luật chơi, kiểm tra PIN, nối dây đỏ, gọi Gemini AI và chấm phá án chạy trên Python (src/entry.py).
   ========================================================================== */
(function () {
  'use strict';

  var STORAGE_PROGRESS = 'hs01_progress_v2';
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
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {}
  }

  var state = {
    caseData: null,
    activeTab: 'docs',
    activeDocId: 'S1',
    activePhoneApp: 'zalo',
    pinBuffer: '',
    selectedBoardId: null,
    activeSuspectId: 'lan',
    presentedClue: '',
    busyAsk: false,
    progress: loadJson(STORAGE_PROGRESS, {
      readDocs: ['S1'],
      links: [],
      unlockedNote: null,
      chats: {},
      solved: false,
      epilogue: '',
    }),
    gemini: loadJson(STORAGE_GEMINI, {
      apiKey: '',
      model: 'gemini-2.5-flash',
    }),
  };

  function persistProgress() {
    saveJson(STORAGE_PROGRESS, state.progress);
    updateStatsUI();
  }

  function persistGemini() {
    saveJson(STORAGE_GEMINI, state.gemini);
    updateAiStatusUI();
  }

  function getCollectedClues() {
    var list = state.progress.readDocs.slice();
    if (state.progress.unlockedNote && list.indexOf('P1') === -1) {
      list.push('P1');
    }
    return list;
  }

  async function apiRequest(path, method, payload, extraHeaders) {
    var headers = Object.assign({ 'content-type': 'application/json' }, extraHeaders || {});
    var opts = { method: method || 'GET', headers: headers };
    if (payload !== undefined) {
      opts.body = JSON.stringify(payload);
    }
    var res = await fetch(path, opts);
    var data = await res.json();
    if (!res.ok && data && data.error) {
      throw new Error(data.error);
    }
    return data;
  }

  /* ------------------------------------------------------------------------
     CẬP NHẬT TRẠNG THÁI TOPBAR & GEMINI STATUS
     ------------------------------------------------------------------------ */
  function updateStatsUI() {
    var totalDocs = state.caseData ? state.caseData.documents.length : 6;
    var totalLinks = state.caseData ? state.caseData.total_links : 3;
    var readCount = state.progress.readDocs.length;
    var linkCount = state.progress.links.length;
    var pinUnlocked = Boolean(state.progress.unlockedNote);

    $('#statDocs').textContent = readCount + '/' + totalDocs;
    $('#statLinks').textContent = linkCount + '/' + totalLinks;
    $('#statPin').textContent = pinUnlocked ? 'Đã mở' : 'Khóa';

    $('#tabBadgeDocs').textContent = readCount + '/' + totalDocs;
    $('#tabBadgePhone').textContent = pinUnlocked ? 'P1 ✓' : 'PIN';
    $('#tabBadgeBoard').textContent = linkCount + '/' + totalLinks;
    $('#linkCountText').textContent = linkCount + '/' + totalLinks;
  }

  function updateAiStatusUI() {
    var serverReady = Boolean(state.caseData && state.caseData.gemini_server_ready);
    var hasClientKey = Boolean(state.gemini.apiKey && state.gemini.apiKey.trim());
    var dot = $('#aiStatusDot');
    var label = $('#aiStatusLabel');

    if (hasClientKey) {
      dot.classList.add('live');
      label.textContent = 'Gemini AI · Khóa trình duyệt';
    } else if (serverReady) {
      dot.classList.add('live');
      label.textContent = 'Gemini AI · Máy chủ sẵn sàng';
    } else {
      dot.classList.remove('live');
      label.textContent = 'Nhập Gemini Key (đang dùng Python)';
    }

    var notice = $('#geminiServerNotice');
    if (notice && serverReady && !hasClientKey) {
      notice.innerHTML =
        'Máy chủ Worker đã cấu hình sẵn <code>GEMINI_API_KEY</code> — bạn có thể hỏi cung bằng AI Gemini ngay! ' +
        'Nếu muốn dùng khóa riêng của mình, dán vào ô dưới đây (chỉ lưu cục bộ trong <code>localStorage</code>).';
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
    if (tabName === 'board') {
      renderBoard();
    } else if (tabName === 'interrogate') {
      renderPresentPills();
      renderChat();
    }
  }

  /* ------------------------------------------------------------------------
     TAB 1: KHO HỒ SƠ (6 TÀI LIỆU + TRANH CỌ PHÁP Y CANVAS2D)
     ------------------------------------------------------------------------ */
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
            (read ? '<span class="read-mark">✓ Đã đọc</span>' : '<span>Mới</span>') +
          '</div>' +
          '<span class="doc-item-title">' + esc(doc.title) + '</span>' +
          '<span class="doc-item-sub">' + esc(doc.date) + ' · ' + esc(doc.category_label) + '</span>' +
        '</button>'
      );
    }).join('');

    $$('.doc-item', listEl).forEach(function (btn) {
      btn.addEventListener('click', function () {
        openDocument(btn.dataset.docId);
      });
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
    viewer.innerHTML =
      '<div class="paper-top">' +
        '<div>' +
          '<div class="paper-code">' + esc(doc.code) + ' · ' + esc(doc.date) + '</div>' +
          '<h3 class="paper-title">' + esc(doc.title) + '</h3>' +
        '</div>' +
        '<div class="paper-stamp">' + esc(doc.stamp) + '</div>' +
      '</div>' +
      '<div class="paper-plate-wrap">' +
        '<canvas id="docPlateCanvas" class="paper-plate" width="560" height="280"></canvas>' +
      '</div>' +
      '<p class="paper-body">' + esc(doc.body) + '</p>' +
      '<div class="paper-highlights">' +
        '<h4>Chi tiết mấu chốt cần lưu ý</h4>' +
        '<ul>' + doc.highlights.map(function (h) { return '<li>' + esc(h) + '</li>'; }).join('') + '</ul>' +
      '</div>' +
      '<div class="paper-footer">' +
        '<span class="paper-note">Ghi chú Thượng úy Khoa: đối chiếu chéo với Camera &amp; Điện thoại.</span>' +
        '<button type="button" class="btn btn-primary btn-sm" id="takeToAskBtn">Mang ' + esc(doc.id) + ' đi hỏi cung →</button>' +
      '</div>';

    if (window.DossierArt) {
      window.DossierArt.paintEvidencePlate($('#docPlateCanvas'), doc.art);
    }

    $('#takeToAskBtn').addEventListener('click', function () {
      state.presentedClue = doc.id;
      switchTab('interrogate');
    });
  }

  /* ------------------------------------------------------------------------
     TAB 2: ĐIỆN THOẠI HIỆN TRƯỜNG (SIMULACRA + PYTHON /api/decrypt)
     ------------------------------------------------------------------------ */
  function renderPhone() {
    if (!state.caseData) return;
    var phone = state.caseData.phone;
    var screen = $('#phoneScreen');
    $('#pinHintText').textContent = state.caseData.meta.pin_hint;

    $$('.papp-btn').forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.papp === state.activePhoneApp);
    });

    if (state.activePhoneApp === 'zalo') {
      screen.innerHTML = phone.chats.map(function (thread) {
        return (
          '<div class="chat-thread' + (thread.corrupted ? ' corrupted' : '') + '">' +
            '<div class="thread-head">' +
              '<span>' + esc(thread.thread) + '</span>' +
              '<span class="thread-tag">' + esc(thread.tag) + '</span>' +
            '</div>' +
            thread.messages.map(function (m) {
              return (
                '<div class="msg-bubble">' +
                  '<div class="msg-meta"><strong>' + esc(m.from) + '</strong><span>' + esc(m.time) + '</span></div>' +
                  '<div>' + esc(m.text) + '</div>' +
                  (m.anomaly ? '<div class="msg-anomaly">⚠ ' + esc(m.anomaly) + '</div>' : '') +
                '</div>'
              );
            }).join('') +
          '</div>'
        );
      }).join('');
    } else if (state.activePhoneApp === 'calls') {
      screen.innerHTML = phone.calls.map(function (c) {
        return (
          '<div class="call-row">' +
            '<strong>' + esc(c.name) + ' · ' + esc(c.number) + '</strong>' +
            '<div class="call-meta">' + esc(c.time) + ' · ' + esc(c.duration) + '</div>' +
            '<p class="call-note">' + esc(c.note) + '</p>' +
          '</div>'
        );
      }).join('');
    } else {
      // Ứng dụng Ghi chú khóa PIN 4 chữ số
      if (state.progress.unlockedNote) {
        var note = state.progress.unlockedNote;
        screen.innerHTML =
          '<div class="chat-thread corrupted">' +
            '<div class="thread-head">' +
              '<span>' + esc(note.title) + '</span>' +
              '<span class="thread-tag">ĐÃ GIẢI MÃ · P1</span>' +
            '</div>' +
            note.content.map(function (m) {
              return (
                '<div class="msg-bubble">' +
                  '<div class="msg-meta"><strong>' + esc(m.from) + '</strong><span>' + esc(m.time) + '</span></div>' +
                  '<div>' + esc(m.text) + '</div>' +
                '</div>'
              );
            }).join('') +
          '</div>' +
          '<button type="button" class="btn btn-primary btn-sm" id="takeP1AskBtn">Mang bằng chứng P1 đi đối chất →</button>';

        $('#takeP1AskBtn').addEventListener('click', function () {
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

    var banner = $('#unlockedNoteCard');
    if (state.progress.unlockedNote) {
      banner.hidden = false;
      banner.innerHTML =
        '<strong>✓ Đã giải mã bằng chứng thép P1</strong><br>' +
        esc(state.progress.unlockedNote.summary);
    } else {
      banner.hidden = true;
    }
  }

  async function handlePinKey(key) {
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
      if (state.pinBuffer.length === 4) {
        await submitPin();
      }
    }
  }

  async function submitPin() {
    var statusEl = $('#pinStatus');
    if (state.pinBuffer.length !== 4) {
      if (statusEl) statusEl.textContent = 'Nhập đủ 4 chữ số (DDMM).';
      return;
    }
    try {
      var res = await apiRequest('/api/decrypt', 'POST', { pin: state.pinBuffer });
      if (res.unlocked && res.note) {
        state.progress.unlockedNote = res.note;
        state.pinBuffer = '';
        persistProgress();
        renderPhone();
        renderVerdictForm();
      } else {
        if (statusEl) {
          statusEl.classList.remove('ok');
          statusEl.textContent = res.message || 'Sai mã PIN.';
        }
        state.pinBuffer = '';
        var disp = $('#pinDisplay');
        if (disp) disp.textContent = '• • • •';
      }
    } catch (err) {
      if (statusEl) statusEl.textContent = err.message;
    }
  }

  /* ------------------------------------------------------------------------
     TAB 3: BẢNG DÂY ĐỎ (CANVAS2D CORKBOARD + PYTHON /api/connect)
     ------------------------------------------------------------------------ */
  function renderBoard() {
    if (!state.caseData) return;
    var pins = state.caseData.board_pins;
    var links = state.progress.links;
    var linkedIds = {};
    links.forEach(function (lk) {
      (lk.pair || []).forEach(function (id) { linkedIds[id] = true; });
    });

    if (window.DossierArt) {
      window.DossierArt.paintCorkboard($('#corkCanvas'), pins, links, state.selectedBoardId);
    }

    var nodesEl = $('#boardNodes');
    nodesEl.innerHTML = pins.map(function (p) {
      var sel = p.id === state.selectedBoardId ? ' selected' : '';
      var lnk = linkedIds[p.id] ? ' linked' : '';
      return (
        '<button type="button" class="pin-card' + sel + lnk + '" data-pin="' + esc(p.id) + '" ' +
          'style="left:' + p.x + '%;top:' + p.y + '%">' +
          '<strong>' + esc(p.label) + '</strong>' +
          '<span>' + esc(p.sub) + '</span>' +
        '</button>'
      );
    }).join('');

    $$('.pin-card', nodesEl).forEach(function (btn) {
      btn.addEventListener('click', function () {
        handlePinClick(btn.dataset.pin);
      });
    });

    var dedEl = $('#deductionList');
    if (links.length === 0) {
      dedEl.innerHTML = '<p class="muted">Chưa có dây đỏ nào được nối. Chọn 2 thẻ có thông tin đối lập trên bảng bần để Python xác nhận.</p>';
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
      state.selectedBoardId = pinId;
      fb.className = 'board-feedback';
      fb.textContent = 'Đang giữ ' + pinId + ' — chạm thẻ thứ hai để kéo dây đỏ...';
      renderBoard();
      return;
    }
    if (state.selectedBoardId === pinId) {
      state.selectedBoardId = null;
      fb.className = 'board-feedback';
      fb.textContent = 'Đã bỏ chọn. Chọn thẻ thứ nhất trên bảng bần...';
      renderBoard();
      return;
    }

    var a = state.selectedBoardId;
    var b = pinId;
    state.selectedBoardId = null;

    try {
      var res = await apiRequest('/api/connect', 'POST', { a: a, b: b });
      if (res.matched && res.link) {
        var exists = state.progress.links.some(function (x) { return x.id === res.link.id; });
        if (!exists) {
          state.progress.links.push(res.link);
          persistProgress();
        }
        fb.className = 'board-feedback ok';
        fb.textContent = '✓ ' + res.message;
      } else {
        fb.className = 'board-feedback err';
        fb.textContent = '✕ ' + res.message;
      }
    } catch (err) {
      fb.className = 'board-feedback err';
      fb.textContent = err.message;
    }
    renderBoard();
  }

  /* ------------------------------------------------------------------------
     TAB 4: HỎI CUNG AI GEMINI (HOẶC PYTHON TF-IDF) & PHIẾU PHÁ ÁN
     ------------------------------------------------------------------------ */
  function renderSuspectStrip() {
    var strip = $('#suspectStrip');
    if (!state.caseData || !strip) return;
    strip.innerHTML = state.caseData.suspects.map(function (s) {
      var active = s.id === state.activeSuspectId ? ' active' : '';
      return (
        '<button type="button" class="suspect-card' + active + '" data-suspect="' + esc(s.id) + '">' +
          '<canvas class="suspect-portrait" data-portrait="' + esc(s.portrait) + '" width="220" height="250"></canvas>' +
          '<strong>' + esc(s.name) + '</strong>' +
          '<small>' + esc(s.role) + '</small>' +
        '</button>'
      );
    }).join('');

    $$('.suspect-portrait', strip).forEach(function (cv) {
      if (window.DossierArt) {
        window.DossierArt.paintPortrait(cv, cv.dataset.portrait);
      }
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
    var clues = getCollectedClues();
    var html =
      '<button type="button" class="clue-pill' + (!state.presentedClue ? ' active' : '') + '" data-clue="">Không đính kèm</button>' +
      clues.map(function (cid) {
        var active = state.presentedClue === cid ? ' active' : '';
        var label = cid === 'P1' ? 'P1 · Tin nhắn mật' : cid;
        return '<button type="button" class="clue-pill' + active + '" data-clue="' + esc(cid) + '">' + esc(label) + '</button>';
      }).join('');
    box.innerHTML = html;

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
      items.push(
        '<div class="chat-msg ' + esc(m.role) + '">' +
          '<span class="msg-tag">' + esc(tag) + '</span>' +
          esc(m.text) +
        '</div>'
      );
    });

    log.innerHTML = items.join('');
    log.scrollTop = log.scrollHeight;

    // Gợi ý 3 câu hỏi sắc bén cho nhân vật đang chọn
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
      if (state.gemini.apiKey && state.gemini.apiKey.trim()) {
        headers['x-gemini-key'] = state.gemini.apiKey.trim();
      }
      var res = await apiRequest('/api/ask', 'POST', {
        witness: sid,
        question: question,
        clues: getCollectedClues(),
        links: state.progress.links.map(function (l) { return l.title; }),
        history: apiHistory,
        presented_clue: clue,
        model: state.gemini.model || 'gemini-2.5-flash',
      }, headers);

      if (res.notice) {
        hist.push({ role: 'notice', text: res.notice });
      }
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
     PHIẾU KẾT LUẬN PHÁ ÁN (PYTHON /api/solve)
     ------------------------------------------------------------------------ */
  function renderVerdictForm() {
    if (!state.caseData) return;
    var opts = state.caseData.verdict_options;
    var selExec = $('#selExecutor');
    var selMast = $('#selMastermind');

    if (selExec.options.length === 0) {
      selExec.innerHTML = '<option value="">-- Chọn người trực tiếp đổi thuốc --</option>' +
        opts.executors.map(function (o) {
          return '<option value="' + esc(o.id) + '">' + esc(o.label) + '</option>';
        }).join('');
    }
    if (selMast.options.length === 0) {
      selMast.innerHTML = '<option value="">-- Chọn kẻ chủ mưu đứng sau --</option>' +
        opts.masterminds.map(function (o) {
          return '<option value="' + esc(o.id) + '">' + esc(o.label) + '</option>';
        }).join('');
    }

    var box = $('#proofCheckboxes');
    var prevChecked = $$('input[name="proof"]:checked', box).map(function (el) { return el.value; });
    box.innerHTML = opts.proofs.map(function (p) {
      var disabled = p.id === 'P1' && !state.progress.unlockedNote;
      var checked = prevChecked.indexOf(p.id) !== -1 ? ' checked' : '';
      return (
        '<label class="proof-opt" style="' + (disabled ? 'opacity:0.48' : '') + '">' +
          '<input type="checkbox" name="proof" value="' + esc(p.id) + '"' + checked + (disabled ? ' disabled' : '') + '>' +
          '<span>' + esc(p.label) + (disabled ? ' (Chưa giải mã PIN)' : '') + '</span>' +
        '</label>'
      );
    }).join('');

    // Giới hạn chọn đúng tối đa 2 chứng cứ một cách mượt mà
    $$('input[name="proof"]', box).forEach(function (chk) {
      chk.addEventListener('change', function () {
        var checked = $$('input[name="proof"]:checked', box);
        if (checked.length > 2) {
          chk.checked = false;
        }
      });
    });

    if (state.progress.solved && state.progress.epilogue) {
      var resBox = $('#verdictResult');
      resBox.hidden = false;
      resBox.className = 'verdict-result win';
      resBox.textContent = state.progress.epilogue;
    }
  }

  async function submitVerdict(ev) {
    ev.preventDefault();
    var executor = $('#selExecutor').value;
    var mastermind = $('#selMastermind').value;
    var proofs = $$('input[name="proof"]:checked').map(function (el) { return el.value; });
    var resBox = $('#verdictResult');

    if (!executor || !mastermind || proofs.length !== 2) {
      resBox.hidden = false;
      resBox.className = 'verdict-result err';
      resBox.textContent = 'Hãy chọn đủ: Người đổi thuốc, Chủ mưu và đúng 2 chứng cứ then chốt.';
      return;
    }

    try {
      var res = await apiRequest('/api/solve', 'POST', {
        executor: executor,
        mastermind: mastermind,
        proofs: proofs,
      });
      resBox.hidden = false;
      if (res.solved) {
        resBox.className = 'verdict-result win';
        resBox.textContent = res.epilogue || res.message;
        state.progress.solved = true;
        state.progress.epilogue = res.epilogue || res.message;
        persistProgress();
      } else {
        resBox.className = 'verdict-result err';
        resBox.textContent = res.message;
      }
    } catch (err) {
      resBox.hidden = false;
      resBox.className = 'verdict-result err';
      resBox.textContent = err.message;
    }
  }

  /* ------------------------------------------------------------------------
     MODAL GEMINI API KEY & GÓC TIN HỌC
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
    $('#openInfoBtn').addEventListener('click', function () { iModal.showModal(); });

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
        ? 'Đã lưu Gemini API Key vào localStorage trình duyệt. Hãy thử hỏi cung ngay!'
        : 'Đã chuyển về chế độ mặc định.';
    });

    $('#clearGeminiBtn').addEventListener('click', function () {
      state.gemini.apiKey = '';
      $('#geminiKeyInput').value = '';
      persistGemini();
      var st = $('#geminiTestStatus');
      st.hidden = false;
      st.className = 'test-status';
      st.textContent = 'Đã xóa khóa trên trình duyệt. Phòng hỏi cung sẽ dùng Python TF-IDF nội bộ (trừ khi máy chủ có bí mật GEMINI_API_KEY).';
    });

    $('#testGeminiBtn').addEventListener('click', async function () {
      var st = $('#geminiTestStatus');
      var key = $('#geminiKeyInput').value.trim();
      var model = $('#geminiModelSelect').value;
      st.hidden = false;
      st.className = 'test-status';
      st.textContent = 'Đang gửi thử 1 câu tới Google Gemini API qua Python Worker...';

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
     KHỞI TẠO TOÀN BỘ ỨNG DỤNG
     ------------------------------------------------------------------------ */
  async function boot() {
    if (window.DossierArt) {
      window.DossierArt.installBrushTextures();
      window.DossierArt.paintBrandSeal($('#brandSeal'));
      window.DossierArt.startHeroLoop($('#heroCanvas'));
    }

    initModals();

    $$('.tab-btn').forEach(function (btn) {
      btn.addEventListener('click', function () { switchTab(btn.dataset.tab); });
    });

    $$('.papp-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.activePhoneApp = btn.dataset.papp;
        renderPhone();
      });
    });

    $('#askForm').addEventListener('submit', submitQuestion);
    $('#verdictForm').addEventListener('submit', submitVerdict);

    $('#resetProgressBtn').addEventListener('click', function () {
      if (!confirm('Xóa toàn bộ tiến độ điều tra hiện tại (giữ nguyên Gemini API Key)?')) return;
      state.progress = {
        readDocs: ['S1'],
        links: [],
        unlockedNote: null,
        chats: {},
        solved: false,
        epilogue: '',
      };
      state.selectedBoardId = null;
      state.presentedClue = '';
      persistProgress();
      openDocument('S1');
      renderPhone();
      renderBoard();
      renderChat();
      renderVerdictForm();
      var resBox = $('#verdictResult');
      if (resBox) resBox.hidden = true;
    });

    try {
      state.caseData = await apiRequest('/api/case', 'GET');
      updateStatsUI();
      updateAiStatusUI();
      openDocument(state.activeDocId);
      renderPhone();
      renderBoard();
      renderSuspectStrip();
      renderPresentPills();
      renderChat();
      renderVerdictForm();
    } catch (err) {
      $('#docViewer').innerHTML =
        '<p class="muted">Không tải được dữ liệu từ Python Worker (/api/case): ' + esc(err.message) + '</p>';
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
