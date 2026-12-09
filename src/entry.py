"""Backend Python (Tin học lớp 10-11) + Chatbot AI Gemini cho Hồ Sơ Số 01.

Ứng dụng trực tiếp kiến thức Python lớp 10–11 vào 5 cơ chế giải đố & AI:
1. check_hotspot(): tra cứu điểm soi ảnh hiện trường bằng dict & set.
2. reconstruct_message(): kiểm tra thứ tự mảnh tin nhắn vỡ Simulacra bằng list.
3. check_timeline_lies(): đối chiếu mốc mâu thuẫn Camera vs Lời khai bằng set.
4. decrypt_phone_note(): xử lý chuỗi kiểm tra mã PIN 4 chữ số mở tệp mật P1.
5. check_connection(): nối dây đỏ mâu thuẫn bằng tập hợp bất biến frozenset.
6. evaluate_verdict(): chấm phiếu kết luận phá án bằng if/elif và giao tập hợp (&).
7. build_gemini_prompt() + call_gemini_api() + build_hint_prompt():
   Chatbot hỏi cung & Trợ lý pháp y AI dùng Google Gemini API, tự động dự phòng
   bằng bộ suy luận TF-IDF + cosin viết hoàn toàn bằng Python chuẩn.
"""

import json
import math
import re
import unicodedata
from collections import Counter
from urllib.parse import urlsplit

from workers import Response, WorkerEntrypoint, fetch

from case_data import (
    CORRUPTED_CHAT_ANSWER,
    DOCUMENTS,
    EPILOGUE,
    FALLBACK_REPLY,
    FORENSIC_SCENES,
    MASTERMIND_KEY_PROOFS,
    PHONE_PIN_SECRET,
    RED_STRING_RULES,
    SUSPECT_PROFILES,
    SUSPECTS,
    TFIDF_BANK,
    TIMELINE_EVENTS,
    TIMELINE_LIES_ANSWER,
    UNLOCKED_NOTE_P1,
    public_case_payload,
)

# Tập hợp & từ điển tra cứu nhanh (O(1)) trên máy chủ Python
DOC_MAP = {doc["id"]: doc for doc in DOCUMENTS}
HOTSPOT_MAP = {
    spot["id"]: spot
    for scene in FORENSIC_SCENES
    for spot in scene["hotspots"]
}
VALID_TIMELINE_IDS = {ev["id"] for ev in TIMELINE_EVENTS}
VALID_CLUE_IDS = set(DOC_MAP.keys()) | set(HOTSPOT_MAP.keys()) | {"P0", "T1", "P1"}
VALID_BOARD_IDS = set(DOC_MAP.keys())
VALID_SUSPECT_IDS = {suspect["id"] for suspect in SUSPECTS}
ALLOWED_MODELS = {
    "gemini-2.5-flash",
    "gemini-2.5-flash-lite",
    "gemini-2.0-flash",
}
DEFAULT_MODEL = "gemini-2.5-flash"

STOP_WORDS = set(
    "ban minh toi cau em anh chi ong ba co chu cho hoi la cua khong hay mot nhung "
    "duoc nhe a vay thi sao nao dau gi ma ve voi trong".split()
)


# ---------------------------------------------------------------------------
# 1. Xử lý ngôn ngữ tự nhiên Python thuần (TF-IDF + Cosine Similarity)
# ---------------------------------------------------------------------------
def tokenize_vi(text):
    """Chuẩn hóa tiếng Việt (chuyển thường, bỏ dấu, tách từ) bằng Python chuẩn."""
    normalized = unicodedata.normalize("NFD", text.lower().replace("đ", "d"))
    plain = "".join(ch for ch in normalized if not unicodedata.combining(ch))
    return [tok for tok in re.findall(r"[a-z0-9]+", plain) if tok not in STOP_WORDS]


EXAMPLES = [
    (suspect_id, entry, tokenize_vi(question))
    for suspect_id, entries in TFIDF_BANK.items()
    for entry in entries
    for question in entry["questions"]
]
DOC_FREQ = Counter(token for _, _, tokens in EXAMPLES for token in set(tokens))
IDF = {
    token: 1.0 + math.log((1 + len(EXAMPLES)) / (1 + count))
    for token, count in DOC_FREQ.items()
}


def to_unit_vector(tokens):
    """Biến danh sách từ khóa thành vector đơn vị theo trọng số TF-IDF."""
    counts = Counter(tokens)
    weights = {tok: cnt * IDF[tok] for tok, cnt in counts.items() if tok in IDF}
    norm = math.sqrt(sum(v * v for v in weights.values()))
    if norm == 0:
        return {}
    return {tok: val / norm for tok, val in weights.items()}


TFIDF_INDEX = {
    suspect_id: [
        (entry, to_unit_vector(tokens))
        for owner, entry, tokens in EXAMPLES
        if owner == suspect_id
    ]
    for suspect_id in TFIDF_BANK
}


def tfidf_answer(suspect_id, question, clues, presented_clue=""):
    """Trả lời dự phòng bằng Python TF-IDF khi chưa nhập Gemini API Key."""
    query_tokens = tokenize_vi(question)
    if presented_clue and presented_clue in DOC_MAP:
        query_tokens.extend(tokenize_vi(DOC_MAP[presented_clue]["title"]))
    elif presented_clue == "P1":
        query_tokens.extend(["1404", "02", "04", "email", "tin", "nhan", "chu", "muu"])
    elif presented_clue == "P0":
        query_tokens.extend(["0907", "334", "417", "80", "trieu", "mo", "tim", "tin", "nhan"])
    elif presented_clue == "T1":
        query_tokens.extend(["camera", "12", "phut", "dau", "ngo", "21", "46"])

    q_vec = to_unit_vector(query_tokens)
    best_score = 0.0
    best_entry = None

    # Ánh xạ chứng cứ giải đố mới sang chứng cứ gốc để mở lời khai sâu
    clue_set = set(clues)
    if presented_clue:
        clue_set.add(presented_clue)
    if "P0" in clue_set:
        clue_set.add("S5")
    if "T1" in clue_set:
        clue_set.add("S3")
    if "F1" in clue_set or "F3" in clue_set:
        clue_set.add("S1")
    if "F2" in clue_set:
        clue_set.add("S2")

    effective_present = presented_clue
    if presented_clue == "P0":
        effective_present = "S5"
    elif presented_clue == "T1":
        effective_present = "S3"
    elif presented_clue in {"F1", "F3"}:
        effective_present = "S1"
    elif presented_clue == "F2":
        effective_present = "S2"

    for entry, ex_vec in TFIDF_INDEX[suspect_id]:
        score = sum(w * ex_vec.get(tok, 0.0) for tok, w in q_vec.items())
        if effective_present and entry.get("clue") == effective_present:
            score += 0.45
        if score > best_score:
            best_score = score
            best_entry = entry

    if best_entry is None or best_score < 0.24:
        return FALLBACK_REPLY[suspect_id], "calm"

    if best_entry.get("clue") in clue_set:
        return best_entry["revealed"], "cracking"
    return best_entry["answer"], "defensive"


# ---------------------------------------------------------------------------
# 2. Các hàm Logic trò chơi Python lớp 10-11 (5 câu đố + Phá án)
# ---------------------------------------------------------------------------
def check_hotspot(spot_id):
    """Câu đố 1: Soi ảnh hiện trường — tra cứu dict HOTSPOT_MAP."""
    spot = HOTSPOT_MAP.get(spot_id)
    if not spot:
        return False, None, "Không tìm thấy tọa độ vật chứng này."
    return True, spot, f"Đã thu giữ {spot['code']}: {spot['title']}."


def reconstruct_message(order):
    """Câu đố 2 (Simulacra): Khôi phục 3 mảnh tin nhắn vỡ bằng so sánh list Python."""
    if not isinstance(order, list) or len(order) != 3:
        return False, "Hãy xếp đủ cả 3 mảnh dữ liệu vào 3 ô bị hỏng."
    cleaned = [str(x).strip().upper() for x in order]
    if set(cleaned) != {"A", "B", "C"}:
        return False, "Mỗi mảnh A, B, C chỉ được dùng đúng một lần."
    if cleaned != CORRUPTED_CHAT_ANSWER:
        # Đếm số mảnh đã đúng vị trí để gợi ý công bằng cho người chơi
        exact = sum(1 for i in range(3) if cleaned[i] == CORRUPTED_CHAT_ANSWER[i])
        return (
            False,
            f"Thứ tự chưa khớp mạch hội thoại (đang đúng {exact}/3 vị trí). "
            "Mẹo: đọc kỹ câu trả lời cố định của Chị Lan lúc 20:17 ở giữa!",
        )
    return (
        True,
        "Khôi phục hoàn tất! Số 0907 334 417 đã đặt cọc 80 triệu mổ tim và ép Chị Lan đổi viên thuốc ngăn Chủ Nhật (đã lưu chứng cứ P0).",
    )


def check_timeline_lies(flagged_ids):
    """Câu đố 3: Đối chiếu Camera vs Lời khai bằng phép so sánh tập hợp (set)."""
    if not isinstance(flagged_ids, list):
        return False, "Danh sách mốc thời gian không hợp lệ."
    flagged = {str(x) for x in flagged_ids if str(x) in VALID_TIMELINE_IDS}
    if len(flagged) == 0:
        return False, "Hãy gắn cờ ít nhất một mốc thời gian có lời khai trái ngược với Camera."
    if flagged == TIMELINE_LIES_ANSWER:
        return (
            True,
            "Chính xác! Bạn đã vạch trần 2 lời khai dối: Chị Lan (12p08s vs khai 2–3 phút) và Hồ Quốc Anh (đậu xe đầu ngõ 21:46 vs nhắn đã về Quận 7 lúc 21:35). Đã lưu chứng cứ T1!",
        )
    wrong = flagged - TIMELINE_LIES_ANSWER
    missing = TIMELINE_LIES_ANSWER - flagged
    if wrong:
        return (
            False,
            "Có mốc bạn gắn cờ nhưng thực tế lời khai lại KHỚP với camera (Quốc Anh 16:48 lấy hợp đồng 3p12s và Mai 19:30 mang trà 38s đều khớp). Hãy bỏ chọn mốc khớp!",
        )
    return (
        False,
        f"Bạn đã tìm đúng {len(flagged)}/2 lời khai dối, vẫn còn thiếu {len(missing)} mốc mâu thuẫn nữa. Hãy kiểm tra cả CAM-02 (hành lang) và CAM-04 (đầu ngõ)!",
    )


def decrypt_phone_note(pin_code):
    """Câu đố 4a (Simulacra): Kiểm tra mã PIN 4 chữ số mở khóa tệp mật P1."""
    cleaned = re.sub(r"\s+", "", str(pin_code or ""))
    if not cleaned.isdigit() or len(cleaned) != 4:
        return False, None, "Mã PIN phải gồm đúng 4 chữ số (định dạng DDMM)."
    if cleaned != PHONE_PIN_SECRET:
        return (
            False,
            None,
            "Sai mã PIN. Gợi ý: đọc lại ngày công chứng di chúc mới trong TL-04 hoặc Hộp thư thoại của Luật sư Minh lúc 18:20.",
        )
    return True, UNLOCKED_NOTE_P1, "Giải mã thành công! Đã khôi phục chuỗi tin nhắn mật ngày 02/04 (DT-01 / P1)."


def check_connection(node_a, node_b):
    """Câu đố 4b: Kiểm tra hai thẻ tài liệu có tạo thành cặp dây đỏ hợp lệ (frozenset)."""
    if node_a == node_b:
        return False, None, "Hãy chọn hai tài liệu khác nhau để kéo dây đỏ."
    pair = frozenset({node_a, node_b})
    for rule in RED_STRING_RULES:
        if rule["pair"] == pair:
            return (
                True,
                {
                    "id": rule["id"],
                    "pair": sorted(rule["pair"]),
                    "title": rule["title"],
                    "insight": rule["insight"],
                },
                f"Khớp dây đỏ: {rule['title']}.",
            )
    return (
        False,
        None,
        "Hai tài liệu này chưa trực tiếp bác bỏ nhau. Hãy thử so: Pháp y ↔ Hóa đơn, Camera ↔ Lời khai, hoặc Di chúc ↔ Email.",
    )


def evaluate_verdict(executor, mastermind, proofs):
    """Câu đố 5: Chấm phiếu kết luận phá án bằng if/elif và giao tập hợp (&)."""
    proof_set = set(proofs)
    if executor != "lan":
        return (
            False,
            "Chưa đúng người trực tiếp đổi viên thuốc. Đối chiếu CAM-02 (12 phút 08 giây) với lời khai 2–3 phút.",
            None,
        )
    if mastermind != "hanh":
        return (
            False,
            "Đúng người đổi thuốc, nhưng chưa đúng CHỦ MƯU đứng sau. Hãy xem chủ Công ty Gia Hưng (TL-02), SĐT 0907 334 417 (TL-05/P0), Email 02/04 (TL-06) và tệp giải mã P1.",
            None,
        )
    matched = proof_set & MASTERMIND_KEY_PROOFS
    if len(matched) < 2:
        return (
            False,
            "Người đổi thuốc và chủ mưu đã chính xác! Nhưng cần chọn đúng 2 chứng cứ trực tiếp buộc tội Nguyễn Thị Hạnh (TL-02 Hóa đơn Gia Hưng, TL-05 SĐT 0907 334 417, TL-06 Email 02/04, hoặc DT-01 Tin nhắn mật).",
            None,
        )
    return True, "Chính xác tuyệt đối! Bạn đã phá giải trọn vẹn Hồ sơ số 01.", EPILOGUE


def python_rule_hint(progress):
    """Trợ lý gợi ý thông minh bằng luật if/elif Python dựa trên tiến độ thật."""
    hotspots = set(progress.get("hotspots") or [])
    reconstructed = bool(progress.get("reconstructed"))
    timeline_ok = bool(progress.get("timeline_solved"))
    pin_ok = bool(progress.get("pin_unlocked"))
    links = set(progress.get("links") or [])

    if len(hotspots) < 3:
        return "Bước tiếp theo: Vào mục 01 · Soi Hiện Trường, rê đèn soi trên hai bức ảnh pháp y để thu đủ 3 vật chứng (ngăn Chủ Nhật, mép hóa đơn và viên thuốc dưới chân giường)."
    if not reconstructed:
        return "Bước tiếp theo: Mở mục 03 · Điện Thoại (tab Khôi phục tin nhắn) và xếp lại 3 mảnh bị hỏng bằng cách bám vào câu hỏi cố định của Chị Lan lúc 20:17."
    if not timeline_ok:
        return "Bước tiếp theo: Vào mục 02 · Mốc Thời Gian, so sánh Camera với lời khai để gắn cờ đúng 2 nhân vật đang nói dối (hãy chú ý thời lượng ở phòng và vị trí ô tô lúc 21:46)."
    if not pin_ok:
        return "Bước tiếp theo: Nghe lại Hộp thư thoại của Luật sư Minh (18:20) hoặc đọc TL-04 để lấy ngày công chứng di chúc (DDMM), rồi nhập mã PIN 4 chữ số vào tab Ghi chú khóa PIN."
    if len(links) < 3:
        return "Bước tiếp theo: Vào mục 04 · Bảng Dây Đỏ để nối đủ 3 cặp tài liệu mâu thuẫn (TL-01↔TL-02, TL-03↔TL-05, TL-04↔TL-06) trước khi vào phòng hỏi cung."
    return "Bạn đã nắm đủ mọi chứng cứ thép! Hãy vào mục 05 · Hỏi Cung AI, đính kèm chứng cứ P1 hoặc S2 để ép Nguyễn Thị Hạnh lộ sơ hở, rồi nộp Phiếu Kết Luận Phá Án."


# ---------------------------------------------------------------------------
# 3. Gemini AI Prompt Engineering & REST Client
# ---------------------------------------------------------------------------
def build_gemini_prompt(suspect_id, clues, links, presented_clue=""):
    """Xây dựng System Prompt tiếng Việt sắc sảo cho phiên hỏi cung Gemini."""
    profile = SUSPECT_PROFILES[suspect_id]
    suspect_meta = next(s for s in SUSPECTS if s["id"] == suspect_id)

    clue_lines = []
    for cid in clues:
        if cid in DOC_MAP:
            doc = DOC_MAP[cid]
            clue_lines.append(f"- [{doc['id']}] {doc['title']}: {doc['summary']}")
        elif cid in HOTSPOT_MAP:
            sp = HOTSPOT_MAP[cid]
            clue_lines.append(f"- [{sp['id']}] {sp['title']}: {sp['detail']}")
        elif cid == "P0":
            clue_lines.append("- [P0] Tin nhắn khôi phục từ 0907 334 417 ép Chị Lan đổi viên thuốc ngăn CN bằng 80 triệu mổ tim.")
        elif cid == "T1":
            clue_lines.append("- [T1] Đối chiếu Camera: Chị Lan ở phòng 12p08s (khai 2-3p); xe Quốc Anh đậu ngõ 21:46 (khai về Quận 7).")
        elif cid == "P1":
            clue_lines.append(f"- [P1] {UNLOCKED_NOTE_P1['title']}: {UNLOCKED_NOTE_P1['summary']}")

    clue_block = "\n".join(clue_lines) if clue_lines else "- Điều tra viên mới bắt đầu thu thập chứng cứ."
    link_block = ", ".join(links) if links else "Chưa nối dây đỏ nào."

    presented_text = "Chưa có chứng cứ cụ thể nào được đặt lên bàn."
    if presented_clue == "P1":
        presented_text = (
            "ĐIỀU TRA VIÊN VỪA ĐẶT BẰNG CHỨNG THÉP LÊN BÀN: [P1] Tin nhắn mật ngày 02/04 của Hạnh gửi Quốc Anh "
            "('Đại lý ba lấy lại hết rồi đó... 1,8 tỷ chuyển sang Gia Hưng... Còn đúng 12 ngày. Bà Lan đang kẹt tiền mổ tim')."
        )
    elif presented_clue == "P0":
        presented_text = (
            "ĐIỀU TRA VIÊN VỪA ĐẶT BẰNG CHỨNG LÊN BÀN: [P0] Tin nhắn khôi phục giữa 0907 334 417 và Chị Lan về 80 triệu đặt cọc mổ tim và lệnh đổi viên thuốc ngăn CN."
        )
    elif presented_clue == "T1":
        presented_text = (
            "ĐIỀU TRA VIÊN VỪA ĐẶT BẰNG CHỨNG LÊN BÀN: [T1] Kết quả đối chiếu Camera xác nhận Chị Lan ở phòng 12p08s và xe Quốc Anh đậu đầu ngõ lúc 21:46."
        )
    elif presented_clue in DOC_MAP:
        doc = DOC_MAP[presented_clue]
        presented_text = f"ĐIỀU TRA VIÊN VỪA ĐẶT CHỨNG CỨ LÊN BÀN: [{doc['id']}] {doc['title']} — {doc['summary']}"
    elif presented_clue in HOTSPOT_MAP:
        sp = HOTSPOT_MAP[presented_clue]
        presented_text = f"ĐIỀU TRA VIÊN VỪA ĐẶT VẬT CHỨNG SOI HIỆN TRƯỜNG LÊN BÀN: [{sp['id']}] {sp['title']} — {sp['detail']}"

    return (
        "BỐI CẢNH TRÒ CHƠI PHÁ ÁN TIẾNG VIỆT (PHONG CÁCH NOIR ĐIỆN ẢNH):\n"
        "Vụ án: Ông Hồ Văn Phúc (68 tuổi) qua đời tối 13/04 sau bữa cơm giỗ tại Tân An Hòa. "
        "Người chơi là điều tra viên đang trực tiếp hỏi cung bạn tại phòng thẩm vấn.\n\n"
        f"NHÂN VẬT CỦA BẠN: {suspect_meta['name']} ({suspect_meta['role']}).\n"
        f"{profile['persona']}\n\n"
        f"SỰ THẬT BÍ MẬT MÀ NHÂN VẬT BIẾT:\n{profile['truth']}\n\n"
        f"QUY TẮC NHẬP VAI BẮT BUỘC:\n{profile['rules']}\n\n"
        f"CHỨNG CỨ ĐIỀU TRA VIÊN ĐANG NẮM:\n{clue_block}\n"
        f"Các dây đỏ đã nối: {link_block}\n"
        f"Tình huống ngay lúc này: {presented_text}\n\n"
        "YÊU CẦU TRẢ LỜI:\n"
        "1. Trả lời HOÀN TOÀN bằng tiếng Việt tự nhiên, giàu cảm xúc trinh thám, gói gọn 2–4 câu.\n"
        "2. Không phá vai, không nói mình là AI, không liệt kê gạch đầu dòng hay tiết lộ lời giải nếu chưa đủ bằng chứng.\n"
        "3. Giữ chính xác mọi con số trong hồ sơ (12 phút 08 giây, 0907 334 417, 1,8 tỷ, 09:00 ngày 14/04, K8, H5, MT-0304).\n"
        "4. Có thể mở đầu bằng một cử chỉ ngắn gọn (ví dụ: 'Hạnh khẽ siết cổ áo vest...') để tăng kịch tính."
    )


async def call_gemini_api(api_key, model, system_prompt, history, question, presented_clue=""):
    """Gọi trực tiếp Google Gemini REST API từ Cloudflare Python Worker."""
    safe_model = model if model in ALLOWED_MODELS else DEFAULT_MODEL
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{safe_model}:generateContent"

    contents = []
    for item in history[-6:]:
        if not isinstance(item, dict):
            continue
        role = "model" if item.get("role") == "model" else "user"
        text = str(item.get("text", "")).strip()
        if text:
            contents.append({"role": role, "parts": [{"text": text[:600]}]})

    user_turn = question.strip()
    if presented_clue:
        user_turn = f"[Đặt chứng cứ {presented_clue} lên bàn thẩm vấn] {user_turn}"
    contents.append({"role": "user", "parts": [{"text": user_turn}]})

    payload = {
        "system_instruction": {"parts": [{"text": system_prompt}]},
        "contents": contents,
        "generationConfig": {
            "temperature": 0.72,
            "maxOutputTokens": 280,
        },
    }

    response = await fetch(
        url,
        method="POST",
        body=json.dumps(payload, ensure_ascii=False),
        headers={
            "content-type": "application/json; charset=utf-8",
            "x-goog-api-key": api_key,
        },
    )
    raw_text = await response.text()
    status = int(response.status)
    if status < 200 or status >= 300:
        err_msg = f"Gemini HTTP {status}"
        try:
            err_json = json.loads(raw_text)
            detail = err_json.get("error", {}).get("message")
            if detail:
                err_msg = f"Gemini HTTP {status}: {detail[:160]}"
        except ValueError:
            pass
        return None, err_msg

    parsed = json.loads(raw_text)
    candidates = parsed.get("candidates") or []
    if not candidates:
        return None, "Gemini không trả về nội dung phản hồi."
    parts = candidates[0].get("content", {}).get("parts") or []
    text_out = "".join(str(p.get("text", "")) for p in parts).strip()
    if not text_out:
        return None, "Phản hồi từ Gemini bị trống."
    return text_out, None


def get_server_gemini_key(env):
    """Đọc bí mật GEMINI_API_KEY từ môi trường Cloudflare Worker (nếu đã đặt)."""
    if env is None:
        return ""
    value = getattr(env, "GEMINI_API_KEY", None)
    return str(value).strip() if value else ""


def reply(payload, status=200, allow=None):
    """Tạo JSON Response chuẩn UTF-8 và tắt cache cho API."""
    headers = {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "no-store",
    }
    if allow:
        headers["allow"] = allow
    return Response(json.dumps(payload, ensure_ascii=False), status=status, headers=headers)


async def read_json_body(request, max_bytes=16384):
    """Đọc và kiểm tra JSON body an toàn, giới hạn dung lượng."""
    size = request.headers.get("content-length") or ""
    if size.isdigit() and int(size) > max_bytes:
        return None, reply({"error": "Nội dung gửi lên quá dài."}, 413)
    try:
        body = await request.text()
        if len(body) > max_bytes:
            return None, reply({"error": "Nội dung gửi lên quá dài."}, 413)
        data = json.loads(body) if body.strip() else {}
    except (ValueError, TypeError, UnicodeError, RecursionError):
        return None, reply({"error": "Nội dung gửi lên phải là JSON hợp lệ."}, 400)
    if not isinstance(data, dict):
        return None, reply({"error": "Dữ liệu JSON phải là một đối tượng (object)."}, 400)
    return data, None


class Default(WorkerEntrypoint):
    async def fetch(self, request):
        path = urlsplit(request.url).path
        routes = {
            "/api/case": "GET",
            "/api/inspect": "POST",
            "/api/reconstruct": "POST",
            "/api/timeline": "POST",
            "/api/decrypt": "POST",
            "/api/connect": "POST",
            "/api/hint": "POST",
            "/api/ask": "POST",
            "/api/gemini-test": "POST",
            "/api/solve": "POST",
        }
        if path not in routes:
            return reply({"error": "Không tìm thấy đường dẫn API."}, 404)
        if request.method != routes[path]:
            return reply({"error": "Phương thức HTTP không phù hợp."}, 405, routes[path])

        server_key = get_server_gemini_key(getattr(self, "env", None))

        if path == "/api/case":
            return reply(public_case_payload(gemini_server_ready=bool(server_key)))

        data, err = await read_json_body(request)
        if err is not None:
            return err

        # Câu đố 1: Soi điểm nóng hiện trường
        if path == "/api/inspect":
            spot_id = str(data.get("spot_id") or "").strip()
            ok, spot, message = check_hotspot(spot_id)
            return reply({
                "found": ok,
                "spot": spot,
                "message": message,
                "python_trace": {
                    "function": f"check_hotspot('{spot_id}')",
                    "concepts": "dict.get(), if/else",
                    "result": "FOUND" if ok else "MISS",
                },
            })

        # Câu đố 2: Simulacra khôi phục tin nhắn vỡ
        if path == "/api/reconstruct":
            order = data.get("order") or []
            ok, message = reconstruct_message(order)
            return reply({
                "restored": ok,
                "evidence_id": "P0" if ok else None,
                "message": message,
                "python_trace": {
                    "function": f"reconstruct_message({order})",
                    "concepts": "list, set, list comprehension",
                    "result": "RESTORED (P0)" if ok else "RETRY",
                },
            })

        # Câu đố 3: Đối chiếu mốc thời gian Camera vs Lời khai
        if path == "/api/timeline":
            flagged = data.get("flagged") or []
            ok, message = check_timeline_lies(flagged)
            return reply({
                "verified": ok,
                "evidence_id": "T1" if ok else None,
                "message": message,
                "python_trace": {
                    "function": f"check_timeline_lies({flagged})",
                    "concepts": "set equality (==), set difference (-)",
                    "result": "VERIFIED (T1)" if ok else "MISMATCH",
                },
            })

        # Câu đố 4a: Giải mã PIN 4 chữ số trên điện thoại
        if path == "/api/decrypt":
            pin_val = str(data.get("pin") or "")
            ok, note, message = decrypt_phone_note(pin_val)
            return reply({
                "unlocked": ok,
                "note": note,
                "message": message,
                "python_trace": {
                    "function": "decrypt_phone_note(pin='****')",
                    "concepts": "re.sub(), str.isdigit(), len()",
                    "result": "UNLOCKED (P1)" if ok else "DENIED",
                },
            })

        # Câu đố 4b: Nối Dây Đỏ mâu thuẫn
        if path == "/api/connect":
            node_a = data.get("a")
            node_b = data.get("b")
            if node_a not in VALID_BOARD_IDS or node_b not in VALID_BOARD_IDS:
                return reply({"error": "Mã tài liệu nối dây không hợp lệ."}, 400)
            ok, link, message = check_connection(node_a, node_b)
            return reply({
                "matched": ok,
                "link": link,
                "message": message,
                "python_trace": {
                    "function": f"check_connection('{node_a}', '{node_b}')",
                    "concepts": "frozenset, for loop, dict",
                    "result": f"LINKED ({link['id']})" if ok else "NO_LINK",
                },
            })

        # Trợ lý pháp y AI gợi ý theo tiến độ thật
        if path == "/api/hint":
            progress = data.get("progress") if isinstance(data.get("progress"), dict) else {}
            model = str(data.get("model") or DEFAULT_MODEL).strip()
            client_key = (request.headers.get("x-gemini-key") or "").strip()
            api_key = client_key or server_key
            fallback_hint = python_rule_hint(progress)

            if api_key:
                try:
                    sys_p = (
                        "Bạn là Thượng úy Nguyễn Đăng Khoa (cố vấn pháp y). "
                        "Dựa vào tiến độ hiện tại của điều tra viên, hãy đưa đúng 1 gợi ý ngắn gọn (2 câu tiếng Việt), "
                        "tuyệt đối KHÔNG tiết lộ thẳng đáp án hay mã PIN 1404."
                    )
                    q = f"Tiến độ hiện tại: {json.dumps(progress, ensure_ascii=False)}. Gợi ý gốc hệ thống: {fallback_hint}"
                    ans, g_err = await call_gemini_api(api_key, model, sys_p, [], q)
                    if ans and not g_err:
                        return reply({
                            "hint": ans,
                            "mode": "gemini",
                            "python_trace": {
                                "function": "call_gemini_api(role='advisor')",
                                "concepts": "async fetch, JSON, Gemini REST",
                                "result": "GEMINI_HINT",
                            },
                        })
                except Exception:
                    pass

            return reply({
                "hint": fallback_hint,
                "mode": "python-rules",
                "python_trace": {
                    "function": "python_rule_hint(progress)",
                    "concepts": "dict, set, if/elif chain",
                    "result": "RULE_HINT",
                },
            })

        # Kiểm tra nhanh Gemini API Key
        if path == "/api/gemini-test":
            client_key = (request.headers.get("x-gemini-key") or "").strip()
            api_key = client_key or server_key
            model = str(data.get("model") or DEFAULT_MODEL).strip()
            if not api_key:
                return reply({"ok": False, "message": "Chưa có Gemini API Key để kiểm tra."}, 400)
            try:
                text_out, g_err = await call_gemini_api(
                    api_key=api_key,
                    model=model,
                    system_prompt="Bạn là trợ lý xác nhận kết nối. Trả lời đúng 1 câu tiếng Việt ngắn gọn.",
                    history=[],
                    question="Trả lời đúng chữ: Kết nối Gemini AI sẵn sàng cho phòng thẩm vấn.",
                )
                if g_err:
                    return reply({"ok": False, "message": g_err}, 200)
                return reply({
                    "ok": True,
                    "model": model if model in ALLOWED_MODELS else DEFAULT_MODEL,
                    "message": text_out,
                })
            except Exception as exc:
                return reply({"ok": False, "message": f"Lỗi mạng khi gọi Gemini: {str(exc)[:120]}"}, 200)

        # Hỏi cung nghi phạm (Gemini AI ưu tiên + Python TF-IDF dự phòng)
        if path == "/api/ask":
            suspect_id = data.get("witness")
            question = data.get("question")
            clues = data.get("clues") or []
            links = data.get("links") or []
            history = data.get("history") or []
            presented_clue = str(data.get("presented_clue") or "").strip()
            model = str(data.get("model") or DEFAULT_MODEL).strip()

            if suspect_id not in VALID_SUSPECT_IDS:
                return reply({"error": "Hãy chọn một trong 4 nhân vật của hồ sơ."}, 400)
            if not isinstance(question, str) or not 1 <= len(question.strip()) <= 400:
                return reply({"error": "Câu hỏi cần dài từ 1 đến 400 ký tự."}, 400)
            if not isinstance(clues, list) or any(c not in VALID_CLUE_IDS for c in clues):
                return reply({"error": "Danh sách chứng cứ không hợp lệ."}, 400)
            if presented_clue and presented_clue not in VALID_CLUE_IDS:
                return reply({"error": "Chứng cứ đối chất không hợp lệ."}, 400)

            client_key = (request.headers.get("x-gemini-key") or "").strip()
            api_key = client_key or server_key
            notice = ""

            if api_key:
                try:
                    sys_prompt = build_gemini_prompt(
                        suspect_id=suspect_id,
                        clues=clues,
                        links=[str(x) for x in links if isinstance(x, str)],
                        presented_clue=presented_clue,
                    )
                    answer, g_err = await call_gemini_api(
                        api_key=api_key,
                        model=model,
                        system_prompt=sys_prompt,
                        history=history if isinstance(history, list) else [],
                        question=question,
                        presented_clue=presented_clue,
                    )
                    if answer:
                        pressure = "cracking" if presented_clue in {"S2", "S3", "S5", "S6", "P0", "T1", "P1", "F1", "F2", "F3"} else "tense"
                        return reply({
                            "answer": answer,
                            "mode": "gemini",
                            "model": model if model in ALLOWED_MODELS else DEFAULT_MODEL,
                            "pressure": pressure,
                            "notice": "",
                            "python_trace": {
                                "function": f"build_gemini_prompt('{suspect_id}') -> call_gemini_api()",
                                "concepts": "Prompt Engineering, async fetch, JSON",
                                "result": "GEMINI_REPLY",
                            },
                        })
                    notice = f"Gemini tạm gián đoạn ({g_err}); đã chuyển sang Python TF-IDF."
                except Exception as exc:
                    notice = f"Không gọi được Gemini ({str(exc)[:80]}); đã dùng Python TF-IDF."

            fallback_ans, pressure = tfidf_answer(suspect_id, question, clues, presented_clue)
            return reply({
                "answer": fallback_ans,
                "mode": "python-tfidf",
                "model": "python-tfidf",
                "pressure": pressure,
                "notice": notice,
                "python_trace": {
                    "function": f"tfidf_answer('{suspect_id}', clues={len(clues)})",
                    "concepts": "Counter, math.log, cosine similarity",
                    "result": f"TFIDF ({pressure})",
                },
            })

        # Chấm Phiếu Kết Luận Phá Án
        executor = data.get("executor")
        mastermind = data.get("mastermind")
        proofs = data.get("proofs")
        if executor not in VALID_SUSPECT_IDS or mastermind not in VALID_SUSPECT_IDS:
            return reply({"error": "Hãy chọn đầy đủ người đổi thuốc và chủ mưu."}, 400)
        if (
            not isinstance(proofs, list)
            or len(proofs) != 2
            or len(set(proofs)) != 2
            or any(p not in VALID_CLUE_IDS for p in proofs)
        ):
            return reply({"error": "Hãy chọn đúng 2 chứng cứ khác nhau để buộc tội chủ mưu."}, 400)

        solved, message, epilogue = evaluate_verdict(executor, mastermind, proofs)
        return reply({
            "solved": solved,
            "message": message,
            "epilogue": epilogue,
            "python_trace": {
                "function": f"evaluate_verdict('{executor}', '{mastermind}', {proofs})",
                "concepts": "if/elif, set intersection (&)",
                "result": "CASE_CLOSED" if solved else "INCOMPLETE",
            },
        })
