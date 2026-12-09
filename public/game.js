(() => {
  "use strict";

  const dialog = document.querySelector("#game");
  const root = document.querySelector("#game-content");
  if (!dialog || !root) return;

  const storageKey = "tin-h.mat-b.detective.v1";
  const stages = { scene: "Khám hiện trường", talk: "Hỏi nhân chứng", book: "Sổ điều tra" };
  const cleanState = () => ({
    started: false, stage: "scene", clues: [], chats: [], witness: "", accused: "",
    theory: "", evidence: [], solved: false, verdict: ""
  });
  const shortString = (value, limit = 100) => typeof value === "string" && value.length <= limit;
  const stringList = (value, limit) => Array.isArray(value)
    ? [...new Set(value.filter(item => shortString(item)))].slice(0, limit) : [];

  function restore() {
    try {
      const data = JSON.parse(localStorage.getItem(storageKey) || "null");
      if (!data || data.version !== 1 || data.started !== true) return cleanState();
      const chats = Array.isArray(data.chats) ? data.chats.filter(turn =>
        turn && shortString(turn.witness) && shortString(turn.question, 600) &&
        shortString(turn.answer, 5000)
      ).slice(-45) : [];
      return {
        started: true, stage: Object.hasOwn(stages, data.stage) ? data.stage : "scene",
        clues: stringList(data.clues, 20), chats,
        witness: shortString(data.witness) ? data.witness : "",
        accused: shortString(data.accused) ? data.accused : "",
        theory: shortString(data.theory) ? data.theory : "",
        evidence: stringList(data.evidence, 2),
        solved: data.solved === true,
        verdict: shortString(data.verdict, 5000) ? data.verdict : ""
      };
    } catch { return cleanState(); }
  }

  let state = restore();
  let caseFile;
  let pending = "";
  let error = "";
  let currentClue = "";
  let draft = "";
  let replayPrompt = false;
  let storageAvailable = true;
  window.caseProgress = () => ({ started: state.started, solved: state.solved, clues: state.clues.length });
  const notifyHome = () => window.dispatchEvent(new Event("case-progress"));

  function save() {
    try { localStorage.setItem(storageKey, JSON.stringify({ ...state, version: 1 })); }
    catch { storageAvailable = false; }
    notifyHome();
  }
  function escape(value) {
    return String(value ?? "").replace(/[&<>"']/g, m =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[m]);
  }
  const button = (action, label, kind = "", extra = "") =>
    '<button type="button" class="gd-btn ' + kind + '" data-g="' + action + '" ' + extra + '>' + label + '</button>';
  const labelTag = value => '<span class="gd-kicker">' + escape(value) + '</span>';
  const heading = (tag, title, description) => '<header class="gd-section">' + labelTag(tag) +
    '<h3>' + escape(title) + '</h3><p>' + escape(description) + '</p></header>';
  const placeByClue = id => caseFile.places.find(place => place.clue.id === id);
  const currentWitness = () => caseFile.witnesses.find(w => w.id === state.witness);
  function focusId(id) { root.querySelector("#" + id)?.focus({ preventScroll: false }); }

  async function api(path, data) {
    const response = await fetch("/api/" + path, data ? {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data)
    } : {});
    if (!response.ok) throw new Error("request");
    return response.json();
  }

  function tidyWithCase() {
    const goodClues = new Set(caseFile.places.map(p => p.clue.id));
    const people = new Set(caseFile.witnesses.map(w => w.id));
    state.clues = state.clues.filter(id => goodClues.has(id));
    state.evidence = state.evidence.filter(id => state.clues.includes(id));
    state.chats = state.chats.filter(turn => people.has(turn.witness));
    if (!people.has(state.witness)) state.witness = caseFile.witnesses[0]?.id || "";
    if (!people.has(state.accused)) state.accused = "";
    if (!caseFile.theories.some(t => t.id === state.theory)) state.theory = "";
  }

  async function loadCase() {
    if (pending === "load") return;
    pending = "load"; error = ""; render();
    try {
      const data = await api("case");
      if (!Array.isArray(data.places) || !data.places.length || !Array.isArray(data.witnesses) ||
          !data.witnesses.length || !Array.isArray(data.theories)) throw new Error("case");
      caseFile = data;
      tidyWithCase();
      save();
    } catch { error = "Chưa mở được hồ sơ. Kiểm tra kết nối rồi thử lại."; }
    pending = ""; render();
    if (dialog.open) focusId(caseFile ? "gd-stage-title" : "gd-retry");
  }

  function scene() {
    const selected = placeByClue(currentClue);
    const items = caseFile.places.map((p, i) => {
      const found = state.clues.includes(p.clue.id);
      return '<li><button class="gd-place" type="button" data-g="inspect" data-id="' + escape(p.clue.id) +
        '" aria-pressed="' + (currentClue === p.clue.id) + '"><span class="gd-marker">' +
        String(i + 1).padStart(2, "0") + '</span><span><strong>' + escape(p.name) +
        '</strong><small>' + escape(p.description) + '</small></span><span class="gd-status">' +
        (found ? 'Đã ghi ✓' : 'Xem ↗') + '</span></button></li>';
    }).join("");
    return heading("Hiện trường", "Lục tìm dấu vết", caseFile.briefing) +
      '<div class="gd-split"><ul class="gd-places">' + items + '</ul><aside class="gd-note" aria-label="Phiếu vật chứng">' +
      (selected ? labelTag("Phiếu vật chứng") + '<h4 tabindex="-1" id="gd-clue-title">' + escape(selected.clue.title) +
        '</h4><p>' + escape(selected.clue.text) + '</p><small>✓ Đã ghi vào sổ điều tra</small>'
        : labelTag("Phiếu vật chứng") + '<h4>Dấu vết đầu tiên</h4><p>Chọn một vị trí để xem kỹ. Mỗi vật chứng tìm thấy sẽ được ghi vào sổ.</p>') +
      '</aside></div><div class="gd-next">' + button("go-talk", "Đến bàn hỏi chuyện →", "gd-primary") + '</div>';
  }

  function talk() {
    const w = currentWitness();
    const tabs = caseFile.witnesses.map(person =>
      '<button type="button" class="gd-person" data-g="person" data-id="' + escape(person.id) +
      '" aria-pressed="' + (person.id === w.id) + '"><span class="gd-initial">' + escape(person.initials) +
      '</span><span><strong>' + escape(person.name) + '</strong><small>' + escape(person.role) +
      '</small></span></button>').join("");
    const turns = state.chats.filter(turn => turn.witness === w.id);
    const log = turns.length ? turns.map((t, i) =>
      '<div class="gd-turn"><div><b>Bạn hỏi</b><p>' + escape(t.question) + '</p></div><div><b>' +
      escape(w.name) + '</b><p' + (i === turns.length - 1 ? ' id="gd-last-answer" tabindex="-1"' : '') + '>' + escape(t.answer) + '</p></div></div>').join("")
      : '<p class="gd-empty">Chưa có lời khai. Bắt đầu bằng một câu hỏi về buổi phát thanh.</p>';
    const suggestion = typeof w.suggestion === "string" ? w.suggestion : "";
    const disabled = pending === "ask" ? " disabled" : "";
    return heading("Nhân chứng AI", "Hỏi nhân chứng", "Mỗi người chỉ biết một phần câu chuyện. Hãy thử hỏi lại sau khi tìm được vật chứng mới.") +
      '<div class="gd-people" aria-label="Chọn nhân chứng">' + tabs + '</div><section class="gd-interview"><header>' +
      labelTag("Biên bản phỏng vấn") + '<h4>' + escape(w.name) + '</h4></header><div class="gd-log" tabindex="0" aria-label="Lịch sử lời khai">' + log +
      '</div><form id="gd-ask-form"><label for="gd-question">Câu hỏi của bạn</label><div class="gd-input-row"><input id="gd-question" ' +
      'name="question" maxlength="300" required autocomplete="off" value="' + escape(draft) + '" placeholder="Hôm đó bạn đã thấy gì?"' + disabled + '>' +
      '<button class="gd-btn gd-primary" type="submit"' + disabled + '>' + (disabled ? 'Đang hỏi…' : 'Hỏi →') + '</button></div>' +
      (suggestion ? button("suggest", "Gợi ý: " + escape(suggestion), "gd-suggest", disabled) : "") +
      (state.clues.length ? '<div class="gd-topics"><small>Hỏi về vật chứng</small>' + state.clues.map(id =>
        button("ask-clue", escape(placeByClue(id).clue.title), "gd-topic", 'data-id="' + escape(id) + '"' + disabled)
      ).join("") + '</div>' : '') +
      '</form></section><div class="gd-next">' + button("go-book", "Mở sổ điều tra →", "gd-primary") + '</div>';
  }

  function options(items, key, selected, blank) {
    return '<option value="">' + escape(blank) + '</option>' + items.map(item =>
      '<option value="' + escape(item.id) + '"' + (item.id === selected ? ' selected' : '') + '>' + escape(item[key]) + '</option>').join("");
  }

  function book() {
    const evidenceList = state.clues.map(id => {
      const clue = placeByClue(id).clue;
      return '<details class="gd-detail"><summary>' + escape(clue.title) + '</summary><p>' + escape(clue.text) + '</p></details>';
    }).join("");
    const evidenceChoices = state.clues.map(id => {
      const checked = state.evidence.includes(id);
      return '<label class="gd-choice"><input type="checkbox" name="gd-evidence" value="' + escape(id) + '"' +
        (checked ? ' checked' : '') + '><span>' + escape(placeByClue(id).clue.title) + '</span></label>';
    }).join("");
    const flag = state.verdict ? '<div class="gd-verdict' + (state.solved ? " is-solved" : "") + '" role="status"><strong>' +
      (state.solved ? 'Hồ sơ đã khép lại' : 'Cần đối chiếu lại') + '</strong><p>' + escape(state.verdict) + '</p></div>' : "";
    const verdictForm = '<form id="gd-solve-form"><label for="gd-accused">Ai đã di chuyển cuộn băng?</label><select id="gd-accused" required>' +
      options(caseFile.witnesses, "name", state.accused, "Chọn một người") + '</select><label for="gd-theory">Vì sao?</label><select id="gd-theory" required>' +
      options(caseFile.theories, "label", state.theory, "Chọn một lời giải") +
      '</select><fieldset><legend>Hai vật chứng chứng minh kết luận</legend>' + evidenceChoices +
      '</fieldset><button type="submit" class="gd-btn gd-primary"' + (pending === "solve" ? ' disabled' : '') +
      '>' + (pending === "solve" ? 'Đang đối chiếu…' : 'Gửi kết luận →') + '</button></form>';
    const canVote = state.clues.length >= 2;
    return heading("Sổ điều tra", "Đối chiếu & kết luận", "Đọc lại vật chứng, chọn người đã di chuyển băng và lý do. Bạn có thể quay lại hỏi bất kỳ nhân chứng nào.") +
      '<div class="gd-split gd-book"><aside class="gd-notebook"><h4>Vật chứng đã ghi <span>' + state.clues.length + '/' +
      caseFile.places.length + '</span></h4>' + (evidenceList || '<p>Chưa có vật chứng trong sổ.</p>') +
      button("go-scene", "← Về hiện trường", "gd-inline") + '</aside><section class="gd-conclusion">' + flag +
      (state.solved ? button("replay", "Điều tra lại từ đầu", "gd-primary") :
        canVote ? verdictForm : '<p>Thu thập ít nhất hai vật chứng ở hiện trường để đưa ra kết luận.</p>') +
      '</section></div>';
  }

  function render() {
    const title = caseFile?.title || "Hồ sơ điều tra";
    const meter = caseFile ? state.clues.length + '/' + caseFile.places.length + ' vật chứng' : '';
    const top = '<header class="gd-top"><div>' + labelTag("Thám tử học đường") +
      '<h2 id="gd-title">' + escape(title) + '</h2></div>' + button("close", "Đóng ×", "gd-close") + '</header>';
    const alert = error ? '<p id="gd-error" role="alert" tabindex="-1" class="gd-error">' + escape(error) + '</p>' : '';
    let body;
    if (!caseFile) {
      body = '<div class="gd-body">' + (error ? alert + button("retry", "Mở lại hồ sơ", "gd-primary", 'id="gd-retry"') :
        '<p role="status">Đang mở hồ sơ…</p>') + '</div>';
    } else if (replayPrompt) {
      body = '<div class="gd-body">' + heading("Điều tra lại", "Mở một lượt chơi mới?", "Sổ vật chứng và lời khai của lượt này sẽ được xóa trên trình duyệt này.") +
        '<div class="gd-actions">' + button("cancel-replay", "Giữ lượt hiện tại", "gd-primary", 'id="gd-keep"') + button("confirm-replay", "Bắt đầu lại") + '</div></div>';
    } else {
      const nav = Object.entries(stages).map(([id, name], index) => button("go-" + id,
        '<span>' + String(index + 1).padStart(2, "0") + '</span> ' + name, "gd-step",
        state.stage === id ? 'aria-current="step"' : '')).join("");
      const stageContent = state.stage === "scene" ? scene() : state.stage === "talk" ? talk() : book();
      body = '<nav class="gd-nav" aria-label="Các bước điều tra">' + nav + '</nav><div class="gd-body" id="gd-stage-title" tabindex="-1">' +
        stageContent + alert + '</div><footer class="gd-foot"><span>' + escape(meter) + '</span><span>' +
        (storageAvailable ? 'Sổ lưu trên trình duyệt này' : 'Trình duyệt chỉ giữ sổ trong lượt này') + '</span></footer>';
    }
    root.innerHTML = top + body;
    if (pending === "solve" || pending === "ask") {
      root.querySelectorAll(".gd-nav button, .gd-people button, .gd-next button, #gd-solve-form select, #gd-solve-form input")
        .forEach(control => { control.disabled = true; });
    }
    dialog.setAttribute("aria-labelledby", "gd-title");
    if (state.stage === "talk") {
      const log = root.querySelector(".gd-log");
      if (log) log.scrollTop = log.scrollHeight;
    }
  }

  function navigate(stage) {
    if (pending) return;
    state.stage = stage; error = ""; replayPrompt = false;
    save(); render(); focusId("gd-stage-title");
  }

  document.addEventListener("click", event => {
    const opener = event.target.closest("[data-open-game]");
    if (!opener) return;
    event.preventDefault();
    const desired = opener.getAttribute("data-open-game");
    if (Object.hasOwn(stages, desired)) state.stage = desired;
    state.started = true; save();
    if (!dialog.open) dialog.showModal();
    if (!caseFile) loadCase();
    else { render(); focusId("gd-stage-title"); }
  });
  dialog.addEventListener("close", () => { replayPrompt = false; });
  dialog.addEventListener("click", event => {
    if (event.target === dialog) {
      const r = dialog.getBoundingClientRect();
      if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
      return;
    }
    const control = event.target.closest("[data-g]");
    if (!control) return;
    const action = control.dataset.g;
    if (action === "close") { dialog.close(); return; }
    if (action === "retry") { loadCase(); return; }
    if (pending || !caseFile) return;
    if (action.startsWith("go-")) { navigate(action.slice(3)); return; }
    if (action === "inspect") {
      currentClue = control.dataset.id;
      if (!state.clues.includes(currentClue)) state.clues.push(currentClue);
      save(); render(); focusId("gd-clue-title");
    } else if (action === "person") {
      state.witness = control.dataset.id; draft = ""; error = ""; save(); render(); focusId("gd-question");
    } else if (action === "suggest" || action === "ask-clue") {
      draft = action === "suggest" ? currentWitness().suggestion :
        "Bạn biết gì về " + placeByClue(control.dataset.id).clue.title.toLocaleLowerCase("vi") + "?";
      const input = root.querySelector("#gd-question");
      input.value = draft; input.focus();
    } else if (action === "replay") {
      replayPrompt = true; error = ""; render(); focusId("gd-keep");
    } else if (action === "cancel-replay") { replayPrompt = false; render(); focusId("gd-stage-title"); }
    else if (action === "confirm-replay") {
      state = cleanState(); state.started = true; currentClue = ""; draft = ""; replayPrompt = false;
      tidyWithCase(); navigate("scene");
    }
  });
  dialog.addEventListener("input", event => {
    if (event.target.id === "gd-question") draft = event.target.value;
  });
  dialog.addEventListener("change", event => {
    const field = event.target;
    if (field.id === "gd-accused") state.accused = field.value;
    else if (field.id === "gd-theory") state.theory = field.value;
    else if (field.name === "gd-evidence") {
      if (field.checked && state.evidence.length >= 2) {
        field.checked = false; error = "Bỏ chọn một vật chứng trước khi chọn vật chứng khác.";
        render(); focusId("gd-error"); return;
      }
      state.evidence = [...root.querySelectorAll('[name="gd-evidence"]:checked')].map(input => input.value);
    } else return;
    state.verdict = ""; error = ""; save();
    root.querySelector(".gd-verdict")?.remove();
    root.querySelector(".gd-error")?.remove();
  });
  dialog.addEventListener("submit", async event => {
    const isAsk = event.target.id === "gd-ask-form";
    if (!isAsk && event.target.id !== "gd-solve-form") return;
    event.preventDefault();
    if (pending) return;
    if (isAsk && !draft.trim()) {
      error = "Nhập một câu hỏi trước khi hỏi nhân chứng."; render(); focusId("gd-question"); return;
    }
    if (!isAsk && (state.evidence.length !== 2 || !state.accused || !state.theory)) {
      error = "Chọn một người, một lời giải và đúng hai vật chứng để gửi kết luận."; render(); focusId("gd-error"); return;
    }
    const question = draft.trim();
    const witness = state.witness;
    const data = isAsk ? { witness, question, clues: state.clues } :
      { witness: state.accused, theory: state.theory, clues: state.evidence };
    pending = isAsk ? "ask" : "solve"; error = ""; render();
    try {
      const result = await api(pending, data);
      if (isAsk) {
        if (typeof result.answer !== "string") throw new Error("answer");
        state.chats.push({ witness, question, answer: result.answer });
        state.chats = state.chats.slice(-45); draft = "";
      } else {
        if (typeof result.solved !== "boolean" || typeof result.message !== "string") throw new Error("verdict");
        state.solved = result.solved; state.verdict = result.message;
      }
      save();
    } catch {
      error = "Chưa nhận được phản hồi. Phần bạn vừa nhập vẫn còn, hãy thử gửi lại.";
    }
    pending = ""; render();
    if (!dialog.open) return;
    if (error) focusId("gd-error");
    else if (isAsk) focusId("gd-last-answer");
    else {
      const verdict = root.querySelector(".gd-verdict");
      if (verdict) { verdict.tabIndex = -1; verdict.focus(); }
    }
  });
  notifyHome();
})();
