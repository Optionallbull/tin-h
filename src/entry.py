"""Backend Python (Tin học lớp 10-11) + Chatbot AI Gemini cho Hồ Sơ Số 01.

Cấu trúc lập trình rõ ràng, dễ giải thích khi giáo viên hỏi:
1. Kiểu dữ liệu Python: dict, list, set, frozenset (trong case_data.py và entry.py).
2. Logic trò chơi thuần Python:
   - check_connection(): đối chiếu cặp tài liệu mâu thuẫn bằng tập hợp (frozenset).
   - decrypt_phone_note(): kiểm tra mã PIN 4 chữ số mở khóa tin nhắn mật P1.
   - evaluate_verdict(): chấm phiếu kết luận phá án (người đổi thuốc, chủ mưu, 2 chứng cứ).
3. Trí tuệ nhân tạo (AI Chatbot hỏi cung):
   - Ưu tiên gọi Google Gemini API với prompt nhập vai điều tra chuyên sâu (build_gemini_prompt).
   - Hỗ trợ API Key từ biến môi trường Worker (GEMINI_API_KEY) HOẶC khóa người dùng tự nhập
     tạm trên trình duyệt (header X-Gemini-Key, lưu ở localStorage, không lưu trên server).
   - Tự động dự phòng bằng mô hình TF-IDF + độ tương đồng cosin viết bằng Python thuần
     khi chưa nhập API Key hoặc API tạm thời quá tải.
"""

import json
import math
import re
import unicodedata
from collections import Counter
from urllib.parse import urlsplit

from workers import Response, WorkerEntrypoint, fetch

from case_data import (
    DOCUMENTS,
    EPILOGUE,
    FALLBACK_REPLY,
    MASTERMIND_KEY_PROOFS,
    PHONE_PIN_SECRET,
    RED_STRING_RULES,
    SUSPECT_PROFILES,
    SUSPECTS,
    TFIDF_BANK,
    UNLOCKED_NOTE_P1,
    public_case_payload,
)

# Tập hợp ID hợp lệ để kiểm tra dữ liệu đầu vào an toàn
DOC_MAP = {doc["id"]: doc for doc in DOCUMENTS}
VALID_DOC_IDS = set(DOC_MAP.keys()) | {"P1"}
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
# 1. Bộ xử lý ngôn ngữ tự nhiên Python thuần (TF-IDF + Cosine Similarity)
# ---------------------------------------------------------------------------
def tokenize_vi(text):
    """Chuẩn hóa tiếng Việt (bỏ dấu, chuyển chữ thường, tách từ) bằng Python chuẩn."""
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
    """Trả lời dự phòng bằng Python TF-IDF khi chưa kết nối Gemini API."""
    query_tokens = tokenize_vi(question)
    if presented_clue and presented_clue in DOC_MAP:
        query_tokens.extend(tokenize_vi(DOC_MAP[presented_clue]["title"]))
    elif presented_clue == "P1":
        query_tokens.extend(["1404", "02", "04", "email", "tin", "nhan", "chu", "muu"])

    q_vec = to_unit_vector(query_tokens)
    best_score = 0.0
    best_entry = None

    for entry, ex_vec in TFIDF_INDEX[suspect_id]:
        score = sum(w * ex_vec.get(tok, 0.0) for tok, w in q_vec.items())
        # Nếu người chơi đưa đúng chứng cứ khóa của chủ đề này, cộng thêm ưu tiên khớp
        if presented_clue and entry.get("clue") == presented_clue:
            score += 0.45
        if score > best_score:
            best_score = score
            best_entry = entry

    if best_entry is None or best_score < 0.24:
        return FALLBACK_REPLY[suspect_id], "calm"

    clue_set = set(clues)
    if presented_clue:
        clue_set.add(presented_clue)
    if best_entry.get("clue") in clue_set:
        return best_entry["revealed"], "cracking"
    return best_entry["answer"], "defensive"


# ---------------------------------------------------------------------------
# 2. Logic trò chơi Python thuần (Dây đỏ, Giải mã PIN, Chấm phá án)
# ---------------------------------------------------------------------------
def check_connection(node_a, node_b):
    """Kiểm tra hai thẻ chứng cứ có tạo thành cặp mâu thuẫn hợp lệ hay không."""
    if node_a == node_b:
        return False, None, "Hãy chọn hai tài liệu khác nhau để nối dây đỏ."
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
                f"Đã khớp dây đỏ: {rule['title']}.",
            )
    return (
        False,
        None,
        "Hai tài liệu này chưa trực tiếp bác bỏ nhau. Hãy so: Pháp y với Hóa đơn, Camera với Lời khai, hoặc Di chúc với Email.",
    )


def decrypt_phone_note(pin_code):
    """Kiểm tra mã PIN 4 chữ số mở khóa ghi chú mật trên điện thoại (Simulacra)."""
    cleaned = re.sub(r"\s+", "", str(pin_code or ""))
    if not cleaned.isdigit() or len(cleaned) != 4:
        return False, None, "Mã PIN phải gồm đúng 4 chữ số (định dạng DDMM)."
    if cleaned != PHONE_PIN_SECRET:
        return (
            False,
            None,
            "Sai mã PIN. Gợi ý: xem ngày/tháng buổi hẹn công chứng di chúc mới trong TL-04 hoặc Nhật ký cuộc gọi.",
        )
    return True, UNLOCKED_NOTE_P1, "Giải mã thành công! Đã khôi phục chuỗi tin nhắn mật ngày 02/04 (DT-01)."


def evaluate_verdict(executor, mastermind, proofs):
    """Chấm phiếu kết luận phá án bằng câu lệnh điều kiện & tập hợp Python."""
    proof_set = set(proofs)
    if executor != "lan":
        return (
            False,
            "Chưa đúng người trực tiếp đổi viên thuốc. Hãy đối chiếu thời gian trong phòng ở Camera hành lang (TL-03) với Lời khai (TL-05).",
            None,
        )
    if mastermind != "hanh":
        return (
            False,
            "Bạn đã tìm đúng người đổi thuốc, nhưng chưa đúng CHỦ MƯU đứng sau. Hãy xem ai đứng tên hóa đơn mua K8 (TL-02), ai mở trộm email (TL-06) và ai nhắn tin từ 0907 334 417.",
            None,
        )
    matched_key_proofs = proof_set & MASTERMIND_KEY_PROOFS
    if len(matched_key_proofs) < 2:
        return (
            False,
            "Hung thủ và chủ mưu đã chính xác! Nhưng bạn cần chọn ít nhất 2 chứng cứ trực tiếp buộc tội Nguyễn Thị Hạnh (như Hóa đơn Gia Hưng TL-02, SĐT 0907 334 417 TL-05, Email 02/04 TL-06, hoặc Tin nhắn giải mã PIN 1404).",
            None,
        )
    return True, "Chính xác tuyệt đối! Bạn đã phá giải toàn bộ Hồ sơ số 01.", EPILOGUE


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
        elif cid == "P1":
            clue_lines.append(
                f"- [P1] {UNLOCKED_NOTE_P1['title']}: {UNLOCKED_NOTE_P1['summary']}"
            )
    clue_block = "\n".join(clue_lines) if clue_lines else "- Điều tra viên chưa thu thập nhiều tài liệu."

    link_block = ", ".join(links) if links else "Chưa nối được dây đỏ nào."

    presented_text = "Không có chứng cứ cụ thể nào được đặt lên bàn."
    if presented_clue == "P1":
        presented_text = (
            "ĐIỀU TRA VIÊN VỪA ĐẶT BẰNG CHỨNG THÉP LÊN BÀN: [P1] Tin nhắn mật giải mã PIN 1404 ngày 02/04 "
            "của Hạnh gửi Quốc Anh ('Đại lý ba lấy lại hết rồi đó... Còn đúng 12 ngày. Bà Lan đang kẹt tiền mổ tim')."
        )
    elif presented_clue in DOC_MAP:
        doc = DOC_MAP[presented_clue]
        presented_text = (
            f"ĐIỀU TRA VIÊN VỪA ĐẶT CHỨNG CỨ LÊN BÀN: [{doc['id']}] {doc['title']} — {doc['summary']}"
        )

    return (
        "BỐI CẢNH TRÒ CHƠI PHÁ ÁN TIẾNG VIỆT (PHONG CÁCH DOSSIER NOIR):\n"
        "Vụ án: Ông Hồ Văn Phúc (68 tuổi) qua đời tối 13/04 sau bữa cơm giỗ tại Tân An Hòa. "
        "Người chơi là điều tra viên đang trực tiếp hỏi cung bạn tại phòng thẩm vấn.\n\n"
        f"NHÂN VẬT CỦA BẠN: {suspect_meta['name']} ({suspect_meta['role']}).\n"
        f"{profile['persona']}\n\n"
        f"SỰ THẬT BÍ MẬT MÀ NHÂN VẬT BIẾT:\n{profile['truth']}\n\n"
        f"QUY TẮC NHẬP VAI BẮT BUỘC:\n{profile['rules']}\n\n"
        f"CÁC CHỨNG CỨ ĐIỀU TRA VIÊN ĐANG NẮM:\n{clue_block}\n"
        f"Các dây đỏ mâu thuẫn đã nối được: {link_block}\n"
        f"Tình huống ngay lúc này: {presented_text}\n\n"
        "YÊU CẦU TRẢ LỜI:\n"
        "1. Trả lời HOÀN TOÀN bằng tiếng Việt tự nhiên, giàu cảm xúc điện ảnh trinh thám, chỉ 2 đến 4 câu ngắn gọn.\n"
        "2. Không bao giờ phá vai, không nói mình là AI, không liệt kê gạch đầu dòng hay giải thích luật chơi.\n"
        "3. Bám sát chính xác thời gian, con số (12 phút 08 giây, 0907 334 417, 1,8 tỷ, 09:00 ngày 14/04, K8, H5) như hồ sơ.\n"
        "4. Có thể mở đầu bằng một cử chỉ ngắn gọn (ví dụ: 'Chị Lan siết chặt mép khăn...') để tăng không khí thẩm vấn."
    )


async def call_gemini_api(api_key, model, system_prompt, history, question, presented_clue=""):
    """Gọi trực tiếp Google Gemini REST API từ Cloudflare Python Worker."""
    safe_model = model if model in ALLOWED_MODELS else DEFAULT_MODEL
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{safe_model}:generateContent"

    contents = []
    # Giữ tối đa 6 lượt hội thoại gần nhất để tiết kiệm token và giữ mạch đối chất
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
            err_detail = err_json.get("error", {}).get("message")
            if err_detail:
                err_msg = f"Gemini HTTP {status}: {err_detail[:160]}"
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
    """Đọc bí mật GEMINI_API_KEY từ môi trường Cloudflare Worker (nếu đã cấu hình)."""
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
            "/api/connect": "POST",
            "/api/decrypt": "POST",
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

        # 1. Nối Dây Đỏ trên Bảng Chứng Cứ
        if path == "/api/connect":
            node_a = data.get("a")
            node_b = data.get("b")
            if node_a not in VALID_DOC_IDS or node_b not in VALID_DOC_IDS:
                return reply({"error": "Mã tài liệu nối dây không hợp lệ."}, 400)
            ok, link, message = check_connection(node_a, node_b)
            return reply({"matched": ok, "link": link, "message": message})

        # 2. Giải mã Ghi chú khóa PIN trên Điện thoại (Simulacra)
        if path == "/api/decrypt":
            ok, note, message = decrypt_phone_note(data.get("pin", ""))
            return reply({"unlocked": ok, "note": note, "message": message})

        # 3. Kiểm tra nhanh kết nối Gemini API Key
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
                    question="Trả lời đúng chữ: Kết nối Gemini AI sẵn sàng cho phòng hỏi cung.",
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

        # 4. Hỏi cung nghi phạm (Gemini AI ưu tiên + Python TF-IDF dự phòng)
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
            if not isinstance(clues, list) or any(c not in VALID_DOC_IDS for c in clues):
                return reply({"error": "Danh sách chứng cứ không hợp lệ."}, 400)
            if presented_clue and presented_clue not in VALID_DOC_IDS:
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
                        pressure = "cracking" if presented_clue in {"S2", "S3", "S5", "S6", "P1"} else "tense"
                        return reply({
                            "answer": answer,
                            "mode": "gemini",
                            "model": model if model in ALLOWED_MODELS else DEFAULT_MODEL,
                            "pressure": pressure,
                            "notice": "",
                        })
                    notice = f"Gemini tạm gián đoạn ({g_err}); đã tự chuyển sang Python TF-IDF."
                except Exception as exc:
                    notice = f"Không gọi được Gemini ({str(exc)[:80]}); đã dùng Python TF-IDF."

            fallback_ans, pressure = tfidf_answer(suspect_id, question, clues, presented_clue)
            return reply({
                "answer": fallback_ans,
                "mode": "python-tfidf",
                "model": "python-tfidf",
                "pressure": pressure,
                "notice": notice,
            })

        # 5. Chấm Phiếu Kết Luận Phá Án
        executor = data.get("executor")
        mastermind = data.get("mastermind")
        proofs = data.get("proofs")
        if executor not in VALID_SUSPECT_IDS or mastermind not in VALID_SUSPECT_IDS:
            return reply({"error": "Hãy chọn đầy đủ người đổi thuốc và chủ mưu."}, 400)
        if (
            not isinstance(proofs, list)
            or len(proofs) != 2
            or len(set(proofs)) != 2
            or any(p not in VALID_DOC_IDS for p in proofs)
        ):
            return reply({"error": "Hãy chọn đúng 2 chứng cứ khác nhau để buộc tội chủ mưu."}, 400)

        solved, message, epilogue = evaluate_verdict(executor, mastermind, proofs)
        return reply({"solved": solved, "message": message, "epilogue": epilogue})
