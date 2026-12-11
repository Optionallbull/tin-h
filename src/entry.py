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

import ast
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
    LEDGER_RECORDS,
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
VALID_CLUE_IDS = set(DOC_MAP.keys()) | set(HOTSPOT_MAP.keys()) | {"P0", "T1", "P1", "PY1", "PY2", "PY3", "C1", "A1", "CL1", "CL2", "CL3"}
VALID_BOARD_IDS = set(DOC_MAP.keys())
VALID_SUSPECT_IDS = {suspect["id"] for suspect in SUSPECTS}
ALLOWED_MODELS = {
    "gemini-4-hydrogen",
    "gemini-3.5-flash-lite",
    "gemini-3.1-flash-lite",
    "gemma-3-27b-it",
}
DEFAULT_MODEL = "gemini-4-hydrogen"
FALLBACK_MODEL_CHAIN = (
    "gemini-4-hydrogen",
    "gemini-3.5-flash-lite",
    "gemini-3.1-flash-lite",
    "gemma-3-27b-it",
)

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


def tfidf_answer_with_xray(suspect_id, question, clues, presented_clue=""):
    """Trả lời dự phòng bằng Python TF-IDF kèm dữ liệu AI X-Ray (tokens, cosine score)."""
    query_tokens = tokenize_vi(question)
    if presented_clue and presented_clue in DOC_MAP:
        query_tokens.extend(tokenize_vi(DOC_MAP[presented_clue]["title"]))
    elif presented_clue == "P1":
        query_tokens.extend(["1404", "02", "04", "email", "tin", "nhan", "chu", "muu"])
    elif presented_clue == "P0":
        query_tokens.extend(["0907", "334", "417", "80", "trieu", "mo", "tim", "tin", "nhan"])
    elif presented_clue == "T1":
        query_tokens.extend(["camera", "12", "phut", "dau", "ngo", "21", "46"])
    elif presented_clue == "C1":
        query_tokens.extend(["cua", "ham", "tang", "tret", "tranh", "sap", "do", "thien", "an"])
    elif presented_clue == "A1":
        query_tokens.extend(["ghi", "am", "21", "15", "loa", "bluetooth", "go", "kinh", "820"])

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
    if "PY1" in clue_set:
        clue_set.add("S4")
    if "PY2" in clue_set:
        clue_set.update({"S2", "S6", "P1"})
    if "C1" in clue_set or "F1" in clue_set or "F3" in clue_set:
        clue_set.add("S1")
    if "A1" in clue_set:
        clue_set.update({"S1", "S5"})
    if "F2" in clue_set:
        clue_set.add("S2")

    effective_present = presented_clue
    if presented_clue == "P0":
        effective_present = "S5"
    elif presented_clue == "T1":
        effective_present = "S3"
    elif presented_clue == "PY1":
        effective_present = "S4"
    elif presented_clue == "PY2":
        effective_present = "P1"
    elif presented_clue in {"F1", "F3", "C1", "CL1", "CL2", "CL3"}:
        effective_present = "S1"
    elif presented_clue == "A1":
        effective_present = "S5"
    elif presented_clue == "PY3":
        effective_present = "S3"
    elif presented_clue == "F2":
        effective_present = "S2"

    for entry, ex_vec in TFIDF_INDEX[suspect_id]:
        score = sum(w * ex_vec.get(tok, 0.0) for tok, w in q_vec.items())
        if effective_present and entry.get("clue") == effective_present:
            score += 0.45
        if score > best_score:
            best_score = score
            best_entry = entry

    xray = {
        "engine": "python-tfidf",
        "tokens": query_tokens[:12],
        "vector_dims": len(IDF),
        "top_score": round(min(1.0, best_score), 3),
        "matched_clue": best_entry.get("clue") if best_entry else None,
        "formula": "cos(q, d) = sum(w_q[t] * w_d[t])",
    }

    if best_entry is None or best_score < 0.24:
        return FALLBACK_REPLY[suspect_id], "calm", xray

    if best_entry.get("clue") in clue_set:
        return best_entry["revealed"], "cracking", xray
    return best_entry["answer"], "defensive", xray


def tfidf_answer(suspect_id, question, clues, presented_clue=""):
    """Giữ tương thích chữ ký cũ (ans, pressure) đồng thời tách X-Ray qua tfidf_answer_with_xray."""
    ans, pressure, _ = tfidf_answer_with_xray(suspect_id, question, clues, presented_clue)
    return ans, pressure


# ---------------------------------------------------------------------------
# 1b. Trình biên dịch & thực thi Python an toàn bằng cây cú pháp AST (ast.parse)
# ---------------------------------------------------------------------------
SAFE_FUNCS = {
    "int": int,
    "chr": chr,
    "ord": ord,
    "str": str,
    "len": len,
    "abs": abs,
    "bin": bin,
    "bool": bool,
}


def _eval_ast_node(node, env):
    """Duyệt cây cú pháp AST (chỉ cho phép toán tử Tin học 10-11 an toàn)."""
    if isinstance(node, ast.Expression):
        return _eval_ast_node(node.body, env)
    if isinstance(node, ast.Constant):
        if isinstance(node.value, (str, int, float, bool, type(None))):
            return node.value
        raise ValueError("Kiểu hằng số không được hỗ trợ.")
    if isinstance(node, ast.Name):
        if node.id in env:
            return env[node.id]
        raise NameError(f"Biến '{node.id}' không tồn tại trong phạm vi bài toán.")
    if isinstance(node, ast.BoolOp):
        if isinstance(node.op, ast.And):
            res = True
            for v in node.values:
                res = _eval_ast_node(v, env)
                if not res:
                    return res
            return res
        if isinstance(node.op, ast.Or):
            res = False
            for v in node.values:
                res = _eval_ast_node(v, env)
                if res:
                    return res
            return res
        raise ValueError("Toán tử logic không được hỗ trợ.")
    if isinstance(node, ast.UnaryOp):
        val = _eval_ast_node(node.operand, env)
        if isinstance(node.op, ast.Not):
            return not val
        if isinstance(node.op, ast.USub):
            return -val
        if isinstance(node.op, ast.UAdd):
            return +val
        raise ValueError("Toán tử một ngôi không được hỗ trợ.")
    if isinstance(node, ast.BinOp):
        left = _eval_ast_node(node.left, env)
        right = _eval_ast_node(node.right, env)
        if isinstance(node.op, ast.Add):
            return left + right
        if isinstance(node.op, ast.Sub):
            return left - right
        if isinstance(node.op, ast.Mult):
            if isinstance(left, str) and isinstance(right, int) and right > 32:
                raise ValueError("Chuỗi lặp quá dài.")
            return left * right
        if isinstance(node.op, ast.FloorDiv):
            return left // right
        if isinstance(node.op, ast.Mod):
            return left % right
        raise ValueError("Phép toán số học không được hỗ trợ.")
    if isinstance(node, ast.Compare):
        left = _eval_ast_node(node.left, env)
        for op, comparator in zip(node.ops, node.comparators):
            right = _eval_ast_node(comparator, env)
            if isinstance(op, ast.Eq):
                ok = left == right
            elif isinstance(op, ast.NotEq):
                ok = left != right
            elif isinstance(op, ast.Lt):
                ok = left < right
            elif isinstance(op, ast.LtE):
                ok = left <= right
            elif isinstance(op, ast.Gt):
                ok = left > right
            elif isinstance(op, ast.GtE):
                ok = left >= right
            elif isinstance(op, ast.Is):
                ok = left is right
            elif isinstance(op, ast.IsNot):
                ok = left is not right
            elif isinstance(op, ast.In):
                ok = left in right
            elif isinstance(op, ast.NotIn):
                ok = left not in right
            else:
                raise ValueError("Phép so sánh không được hỗ trợ.")
            if not ok:
                return False
            left = right
        return True
    if isinstance(node, ast.Subscript):
        container = _eval_ast_node(node.value, env)
        if isinstance(node.slice, ast.Slice):
            lo = _eval_ast_node(node.slice.lower, env) if node.slice.lower is not None else None
            hi = _eval_ast_node(node.slice.upper, env) if node.slice.upper is not None else None
            st = _eval_ast_node(node.slice.step, env) if node.slice.step is not None else None
            return container[slice(lo, hi, st)]
        idx = _eval_ast_node(node.slice, env)
        return container[idx]
    if isinstance(node, ast.Call):
        if not isinstance(node.func, ast.Name) or node.func.id not in SAFE_FUNCS:
            raise ValueError("Chỉ cho phép các hàm chuẩn Tin học 10: int(), chr(), ord(), str(), len(), bin().")
        if node.keywords:
            raise ValueError("Không hỗ trợ tham số từ khóa trong hàm.")
        args = [_eval_ast_node(a, env) for a in node.args]
        return SAFE_FUNCS[node.func.id](*args)
    raise ValueError(f"Cú pháp '{type(node).__name__}' không được phép trong hộp cát pháp y.")


def safe_compile_ast(expr_str):
    """Biên dịch biểu thức Python thành cây AST và kiểm tra giới hạn an toàn."""
    code = str(expr_str or "").strip()
    if not code or len(code) > 220:
        raise SyntaxError("Biểu thức Python phải dài từ 1 đến 220 ký tự.")
    tree = ast.parse(code, mode="eval")
    nodes = list(ast.walk(tree))
    if len(nodes) > 65:
        raise ValueError("Biểu thức quá phức tạp (tối đa 65 nút AST).")
    summary = " -> ".join(type(n).__name__ for n in nodes[1:6])
    return tree, summary


def serialize_ast_graph(tree, max_nodes=15):
    """Chuyển cây AST thành danh sách nút phẳng để vẽ đồ thị cây AST bằng Canvas2D."""
    out = []

    def describe(node):
        if isinstance(node, ast.BoolOp):
            return ("and" if isinstance(node.op, ast.And) else "or", "op")
        if isinstance(node, ast.Compare):
            op = node.ops[0] if node.ops else None
            sym = {
                ast.Eq: "==", ast.NotEq: "!=", ast.Lt: "<", ast.LtE: "<=",
                ast.Gt: ">", ast.GtE: ">=", ast.Is: "is", ast.In: "in",
            }.get(type(op), "cmp")
            return (f"Compare ({sym})", "cmp")
        if isinstance(node, ast.UnaryOp):
            return ("not" if isinstance(node.op, ast.Not) else type(node.op).__name__, "op")
        if isinstance(node, ast.BinOp):
            return ("+" if isinstance(node.op, ast.Add) else type(node.op).__name__, "op")
        if isinstance(node, ast.Subscript):
            return ("Subscript []", "sub")
        if isinstance(node, ast.Call):
            fn = node.func.id if isinstance(node.func, ast.Name) else "call"
            return (f"{fn}()", "call")
        if isinstance(node, ast.Name):
            return (node.id, "var")
        if isinstance(node, ast.Constant):
            val = repr(node.value)
            return (val if len(val) <= 16 else val[:13] + "...", "val")
        return (type(node).__name__, "other")

    def walk(node, parent_id, depth):
        if len(out) >= max_nodes or depth > 4:
            return
        if isinstance(node, (ast.Load, ast.Eq, ast.NotEq, ast.And, ast.Or, ast.Add, ast.Sub)):
            return
        label, kind = describe(node)
        nid = len(out)
        out.append({"id": nid, "parent": parent_id, "label": label, "kind": kind, "depth": depth})
        for child in ast.iter_child_nodes(node):
            if isinstance(child, (ast.Load, ast.Eq, ast.NotEq, ast.And, ast.Or, ast.Add, ast.Sub, ast.Lt, ast.LtE, ast.Gt, ast.GtE, ast.Is, ast.IsNot, ast.In, ast.NotIn)):
                continue
            walk(child, nid, depth + 1)

    root = tree.body if isinstance(tree, ast.Expression) else tree
    walk(root, None, 0)
    return out


# ---------------------------------------------------------------------------
# 2. Các hàm Logic trò chơi Python lớp 10-11 (Giải đố trực tiếp trên manh mối)
# ---------------------------------------------------------------------------
def check_hotspot(spot_id):
    """Câu đố 1: Soi ảnh hiện trường — tra cứu dict HOTSPOT_MAP."""
    spot = HOTSPOT_MAP.get(spot_id)
    if not spot:
        return False, None, "Không tìm thấy tọa độ vật chứng này."
    return True, spot, f"Đã thu giữ {spot['code']}: {spot['title']}."


def run_ledger_audit(receiver=None, operator=None, receipt_flag=None, custom_code=""):
    """Câu đố Tin học 10-11: Biên dịch biểu thức Python bằng ast.parse và chạy từng bước trên 12 giao dịch SAO_KE."""
    raw_code = str(custom_code or "").strip()
    if raw_code.startswith("if "):
        raw_code = raw_code[3:].strip()
    if raw_code.endswith(":"):
        raw_code = raw_code[:-1].strip()

    if raw_code:
        expr_str = raw_code
        sql_equiv = f"SELECT ma_gd, so_tien FROM SAO_KE WHERE /* Python AST */ {raw_code};"
    else:
        want_receipt = True if str(receipt_flag) == "True" else False
        op = "or" if str(operator).strip().lower() == "or" else "and"
        target_receiver = str(receiver or "").strip()
        expr_str = f'gd["nguoi_nhan"] == "{target_receiver}" {op} gd["co_phieu_nhap_kho"] == {want_receipt}'
        sql_equiv = (
            f"SELECT ma_gd, so_tien FROM SAO_KE WHERE nguoi_nhan = '{target_receiver}' "
            f"{op.upper()} co_phieu_nhap_kho = {str(want_receipt).upper()};"
        )

    try:
        tree, ast_summary = safe_compile_ast(expr_str)
    except SyntaxError as exc:
        col = exc.offset or 1
        return {
            "compiled": False,
            "solved": False,
            "syntax_error": f"SyntaxError tại cột {col}: {exc.msg}. (Nhớ dùng == thay vì =, đóng đủ ngoặc & dấu nháy!)",
            "ast_summary": "",
            "steps": [],
            "matched_rows": [],
            "count": 0,
            "total_million": 0,
            "python_code": f"if {expr_str}:",
            "sql_equiv": sql_equiv,
            "message": f"Biên dịch thất bại (SyntaxError cột {col}): hãy kiểm tra lại cú pháp Python!",
        }
    except Exception as exc:
        return {
            "compiled": False,
            "solved": False,
            "syntax_error": str(exc),
            "ast_summary": "",
            "steps": [],
            "matched_rows": [],
            "count": 0,
            "total_million": 0,
            "python_code": f"if {expr_str}:",
            "sql_equiv": sql_equiv,
            "message": f"Lỗi biên dịch: {exc}",
        }

    steps = []
    matched_rows = []
    total_million = 0
    try:
        for gd in LEDGER_RECORDS:
            passed = bool(_eval_ast_node(tree, {"gd": gd, "True": True, "False": False}))
            if passed:
                matched_rows.append(gd)
                total_million += gd["so_tien"]
            steps.append({
                "ma_gd": gd["ma_gd"],
                "ngay": gd["ngay"],
                "nguoi_nhan": gd["nguoi_nhan"],
                "so_tien": gd["so_tien"],
                "co_phieu_nhap_kho": gd["co_phieu_nhap_kho"],
                "matched": passed,
                "running_total": total_million,
            })
    except Exception as exc:
        return {
            "compiled": False,
            "solved": False,
            "syntax_error": f"RuntimeError khi chạy vòng lặp for: {exc}",
            "ast_summary": ast_summary,
            "steps": [],
            "matched_rows": [],
            "count": 0,
            "total_million": 0,
            "python_code": f"if {expr_str}:",
            "sql_equiv": sql_equiv,
            "message": f"Lỗi thực thi Python: {exc}",
        }

    expected_ids = {r["ma_gd"] for r in LEDGER_RECORDS if r["nguoi_nhan"] == "Gia Hưng" and not r["co_phieu_nhap_kho"]}
    got_ids = {r["ma_gd"] for r in matched_rows}
    solved = (got_ids == expected_ids and total_million == 1800)

    if solved:
        msg = (
            "Biên dịch AST & kiểm toán thành công! Vòng lặp for lọc ra đúng 9 lệnh chuyển khống sang "
            "Công ty Gia Hưng (co_phieu_nhap_kho == False), tổng 1.800 triệu (1,8 tỷ). Đã lưu bằng chứng PY1!"
        )
    elif len(matched_rows) > 9:
        msg = (
            f"Điều kiện hiện tại lọc ra tới {len(matched_rows)} giao dịch (tổng {total_million} triệu — đang lẫn cả giao dịch hợp lệ!). "
            "Hãy kiểm tra lại bảng 12 dòng phía trên và chú ý toán tử AND vs OR."
        )
    else:
        msg = (
            f"Điều kiện hiện tại lọc ra {len(matched_rows)} giao dịch (tổng {total_million} triệu), "
            "chưa khớp đúng 1.800 triệu bị rút ruột. Quan sát lại đối tác nào có nhiều dòng 'Không phiếu' nhất trên bảng!"
        )

    return {
        "compiled": True,
        "solved": solved,
        "syntax_error": None,
        "ast_summary": ast_summary,
        "ast_nodes": serialize_ast_graph(tree),
        "steps": steps,
        "matched_rows": matched_rows,
        "count": len(matched_rows),
        "total_million": total_million,
        "python_code": f"if {expr_str}:",
        "sql_equiv": sql_equiv,
        "message": msg,
    }


def check_python_decode(binary_drug="", sliced_account="", sliced_pin="", expr_drug="", expr_account="", expr_pin=""):
    """Câu đố Tin học 10: Biên dịch & chạy code Python đổi nhị phân 8-bit -> ASCII & cắt/đảo xâu [::-1]."""
    env = {
        "byte1": "01001011",
        "byte2": "00111000",
        "log_ma": "4041_HNAH_0141",
    }
    expected_drug = "".join(chr(int(b, 2)) for b in (env["byte1"], env["byte2"]))  # "K8"
    expected_account = env["log_ma"][5:9][::-1]   # "HANH"
    expected_pin = env["log_ma"][:4][::-1]        # "1404"
    expected_time = env["log_ma"][10:][::-1]      # "1410"

    outputs = {}
    errors = []

    def eval_or_literal(expr, literal, label):
        raw = str(expr or "").strip()
        if raw:
            # Nếu người chơi lỡ dán cả "tai_khoan = ..." hoặc "ma_thuoc = ..." thì tự bỏ vế trái
            cleaned = re.sub(r"^\s*(?:ma_thuoc|tai_khoan|ma_pin|ngay_hen)\s*=\s*", "", raw)
            try:
                tree, _ = safe_compile_ast(cleaned)
                val = _eval_ast_node(tree, env)
                return str(val)
            except SyntaxError as exc:
                errors.append(
                    f"[{label}] Sai cú pháp ({exc.msg}). Mẹo: bấm nút ✕ xóa sạch ô rồi nhập lại đúng biểu thức vế phải (kiểm tra đủ dấu ngoặc)."
                )
                return None
            except Exception as exc:
                errors.append(f"[{label}] Lỗi chạy Python: {exc}")
                return None
        return str(literal or "")

    got_drug_raw = eval_or_literal(expr_drug, binary_drug, "Mã thuốc")
    got_acc_raw = eval_or_literal(expr_account, sliced_account, "Tài khoản")
    got_pin_raw = eval_or_literal(expr_pin, sliced_pin, "Mã PIN")

    outputs = {
        "drug": got_drug_raw,
        "account": got_acc_raw,
        "pin": got_pin_raw,
    }

    if errors:
        return False, None, outputs, " ".join(errors)

    got_drug = re.sub(r"\s+", "", str(got_drug_raw or "")).upper()
    got_acc = re.sub(r"\s+", "", str(got_acc_raw or "")).upper()
    got_pin = re.sub(r"\s+", "", str(got_pin_raw or ""))

    if got_drug != expected_drug:
        errors.append(f"Kết quả mã thuốc đang ra '{got_drug_raw}' (cần ghép chr(int(byte1, 2)) + chr(int(byte2, 2))).")
    if got_acc != expected_account:
        errors.append(f"Kết quả tài khoản đang ra '{got_acc_raw}' (cần cắt log_ma[5:9] rồi đảo ngược [::-1]).")
    if got_pin != expected_pin:
        errors.append(f"Kết quả mã PIN đang ra '{got_pin_raw}' (cần cắt log_ma[:4] rồi đảo ngược [::-1]).")

    if errors:
        return False, None, outputs, " ".join(errors)

    decoded = {
        "drug_code": expected_drug,
        "account": expected_account,
        "time": f"{expected_time[:2]}:{expected_time[2:]}",
        "pin": expected_pin,
    }
    msg = (
        f"Biên dịch & giải mã thành công! Python xuất ra: mã thuốc '{expected_drug}', "
        f"tài khoản '{expected_account}' mở trộm email lúc {decoded['time']}, và mã PIN '{expected_pin}' "
        f"cho Điện thoại Simulacra (đã lưu PY2)!"
    )
    return True, decoded, outputs, msg


def reconstruct_message(order):
    """Câu đố Simulacra: Khôi phục 3 mảnh tin nhắn vỡ bằng so sánh list Python."""
    if not isinstance(order, list) or len(order) != 3:
        return False, "Hãy xếp đủ cả 3 mảnh dữ liệu vào 3 ô bị hỏng."
    cleaned = [str(x).strip().upper() for x in order]
    if set(cleaned) != {"A", "B", "C"}:
        return False, "Mỗi mảnh A, B, C chỉ được dùng đúng một lần."
    if cleaned != CORRUPTED_CHAT_ANSWER:
        exact = sum(1 for i in range(3) if cleaned[i] == CORRUPTED_CHAT_ANSWER[i])
        return (
            False,
            f"Thứ tự chưa khớp mạch hội thoại (đang đúng {exact}/3 vị trí). "
            "Mẹo: đọc kỹ câu trả lời cố định của Chị Lan lúc 20:17 ở giữa!",
        )
    return (
        True,
        "Khôi phục hoàn tất! Số 0907 334 417 đã dọa rút 80 triệu mổ tim của bé Nhi để ép bà Lan đổi viên K8 và đặt chiếc loa gõ kính dưới gầm giường (đã lưu P0).",
    )


def check_timeline_lies(flagged_ids):
    """Câu đố Camera vs Lời khai bằng phép so sánh tập hợp (set)."""
    if not isinstance(flagged_ids, list):
        return False, "Danh sách mốc thời gian không hợp lệ."
    flagged = {str(x) for x in flagged_ids if str(x) in VALID_TIMELINE_IDS}
    if len(flagged) == 0:
        return False, "Hãy gắn cờ ít nhất một mốc thời gian có lời khai trái ngược với Camera."
    if flagged == TIMELINE_LIES_ANSWER:
        return (
            True,
            "Chính xác! Bạn đã vạch trần 2 lời khai dối trong đêm mưa: Bà Lan (12p08s mang túi vải & quỳ khóc vs khai 2–3p) và Quốc Anh (đậu xe đầu ngõ 21:46 nghe tiếng gõ kính vs nhắn đã về Quận 7). Đã lưu T1!",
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
    """Câu đố Simulacra: Kiểm tra mã PIN 4 chữ số mở khóa tệp mật P1."""
    cleaned = re.sub(r"\s+", "", str(pin_code or ""))
    if not cleaned.isdigit() or len(cleaned) != 4:
        return False, None, "Mã PIN phải gồm đúng 4 chữ số (định dạng DDMM)."
    if cleaned != PHONE_PIN_SECRET:
        return (
            False,
            None,
            "Sai mã PIN — tín hiệu nhiễu mạnh! Gợi ý: giải mã log_ma[:4][::-1] ở Tab 02 hoặc xem ngày định mệnh của bé Thiên An & lịch công chứng trong TL-04 / Hộp thư thoại 18:20.",
        )
    return True, UNLOCKED_NOTE_P1, "Giải mã thành công! Bí mật kinh hoàng dưới hầm kho 7 năm trước đã hiện rõ trong tệp DT-01 (P1)."


def check_connection(node_a, node_b):
    """Câu đố Nối Dây Đỏ: kiểm tra cặp mâu thuẫn bằng tập hợp bất biến frozenset."""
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
        "Hai hồ sơ này chưa tạo thành cặp chứng cứ đối chứng trực tiếp. Hãy đối chiếu theo 3 trục: nguồn gốc thuốc, sự sai lệch thời gian, và kẻ biết trước hạn chót 14/04.",
    )


def evaluate_verdict(executor, mastermind, proofs):
    """Chấm phiếu kết luận phá án bằng if/elif và giao tập hợp (&)."""
    proof_set = set(proofs)
    if executor != "lan":
        return (
            False,
            "Chưa đúng người trực tiếp vào phòng đánh tráo thuốc! Hãy kiểm tra lại ai ở trong phòng tầng 2 lâu bất thường trên CAM-02 và đã bị khống chế qua tin nhắn P0.",
            None,
        )
    if mastermind != "hanh":
        return (
            False,
            "Đúng người trực tiếp ra tay, nhưng chưa đúng KẺ CHỦ MƯU đứng sau giật dây! Hãy kiểm tra chủ sở hữu hóa đơn thuốc, SĐT tống tiền trong TL-05, người ở văn phòng lúc 14:10 ngày 02/04 và tin nhắn giải mã DT-01.",
            None,
        )
    matched = proof_set & MASTERMIND_KEY_PROOFS
    if len(matched) < 2:
        return (
            False,
            "Người ra tay và kẻ chủ mưu đã chính xác! Nhưng 2 tài liệu bạn chọn chưa phải bằng chứng trực tiếp trói chặt kẻ chủ mưu (hãy chọn 2 tài liệu gắn liền trực tiếp với hóa đơn mua thuốc, SĐT tống tiền, nhật ký mở email hoặc tin nhắn mật 02/04).",
            None,
        )
    return True, "Chính xác tuyệt đối! Bạn đã giải oan sau 7 năm mưa giông và khép lại Hồ sơ số 01.", EPILOGUE


CAESAR_CIPHERTEXT = "FXD KDP WDQJ WUHW"
CAESAR_TARGET_SHIFT = 3


def decode_caesar_cipher(shift):
    """Giải mã dòng chữ sáp đỏ sau khung tranh bằng mật mã Caesar (Tin học 10: ord/chr/% 26)."""
    try:
        k = int(shift)
    except (TypeError, ValueError):
        return {
            "solved": False,
            "shift": 0,
            "ciphertext": CAESAR_CIPHERTEXT,
            "decoded": CAESAR_CIPHERTEXT,
            "message": "Độ dịch chuyển k phải là một số nguyên từ -13 đến +13.",
        }

    k_mod = k % 26
    chars = []
    for ch in CAESAR_CIPHERTEXT:
        if "A" <= ch <= "Z":
            chars.append(chr((ord(ch) - 65 - k_mod) % 26 + 65))
        else:
            chars.append(ch)
    decoded = "".join(chars)
    solved = decoded == "CUA HAM TANG TRET"
    if solved:
        msg = (
            "Giải mã thành công bằng Python (k = 3): 'FXD KDP WDQJ WUHW' → 'CUA HAM TANG TRET' "
            "(CỬA HẦM TẦNG TRỆT). Chính bé Thiên An đã khắc gợi ý này bằng sáp đỏ — khóa hầm kho tầng trệt chính là nơi 7 năm trước xảy ra biến cố!"
        )
    else:
        msg = (
            f"Với bước dịch k = {k}, công thức chr((ord(ch) - 65 - {k}) % 26 + 65) ra '{decoded}' (chưa có nghĩa). "
            "Gợi ý suy luận: đọc lại biên bản TL-01 xem đêm mưa có mấy nhịp gõ kính, rồi xoay đĩa đến khi dòng chữ hiện ra tiếng Việt có nghĩa!"
        )
    return {
        "solved": solved,
        "evidence_id": "C1" if solved else None,
        "shift": k,
        "ciphertext": CAESAR_CIPHERTEXT,
        "decoded": decoded,
        "formula": f"chr((ord(ch) - 65 - {k}) % 26 + 65)",
        "message": msg,
    }


def verify_audio_filter(freq_hz, denoise):
    """Lọc nhiễu số (Bandpass + SNR bằng math.exp/math.log10) trên băng ghi âm 21:15 của ông Phúc."""
    try:
        f = float(freq_hz)
        d = float(denoise)
    except (TypeError, ValueError):
        return {
            "solved": False,
            "clarity": 0,
            "snr_db": -12.0,
            "message": "Tham số tần số (Hz) và độ khử nhiễu (%) không hợp lệ.",
        }

    target_f = 820.0
    target_d = 75.0
    # Mô hình suy hao Gaussian theo sai lệch tần số & ngưỡng khử nhiễu
    freq_score = math.exp(-((f - target_f) ** 2) / (2.0 * (150.0 ** 2)))
    denoise_score = math.exp(-((d - target_d) ** 2) / (2.0 * (16.0 ** 2)))
    clarity = int(round(100.0 * (0.62 * freq_score + 0.38 * denoise_score)))
    snr_db = round(-8.0 + 26.0 * (clarity / 100.0), 1)
    solved = (760.0 <= f <= 880.0) and (68.0 <= d <= 84.0)

    if solved:
        transcript = [
            {"time": "21:14:52", "src": "LOA BLUETOOTH (820Hz)", "text": "[Cốc... Cốc... Cốc...] — Tín hiệu lặp đều đặn 0.42 giây/nhịp, có tiếng rè màng loa nhựa phát từ dưới gầm giường, KHÔNG phải tiếng gõ cửa kính thật!"},
            {"time": "21:15:08", "src": "ÔNG HỒ VĂN PHÚC", "text": "“…An ơi… ông mở cửa rồi đây… Lần này ông nghe thấy con gõ rồi… Ông không để con ở một mình trong bóng tối nữa đâu…”"},
            {"time": "21:15:24", "src": "PHÂN TÍCH PHÁP Y", "text": "Tiếng hộp nhạc bé An khẽ vang lên rồi tắt lịm. Ông lão đã tắt thở trong tình thương cháu chứ không phải nỗi sợ hãi mà kẻ thủ ác dàn dựng."},
        ]
        msg = (
            f"Lọc nhiễu thành công (Độ rõ {clarity}%, SNR +{snr_db} dB tại {int(round(f))}Hz)! "
            "Bằng chứng âm thanh A1 xác nhận 3 tiếng gõ kính phát ra từ loa Bluetooth gầm giường — và ghi lại lời trăn trối xé lòng của ông Phúc."
        )
    else:
        transcript = []
        hints = []
        if f < 760:
            hints.append("tần số đang quá trầm (bị lấn bởi tiếng ù mưa — hãy tăng dần về dải trung giọng nói)")
        elif f > 880:
            hints.append("tần số đang quá chói (bị rít loa — hãy giảm dần về dải trung giọng nói)")
        if d < 68:
            hints.append("mức khử nhiễu còn thấp — hãy kéo mạnh tay hơn")
        elif d > 84:
            hints.append("khử nhiễu quá mạnh làm méo giọng — hãy giảm bớt lại")
        msg = f"Độ rõ hiện tại: {clarity}% (SNR {snr_db:+.1f} dB) — chưa tách rõ giọng nói: " + "; ".join(hints) + "."

    return {
        "solved": solved,
        "evidence_id": "A1" if solved else None,
        "freq_hz": int(round(f)),
        "denoise": int(round(d)),
        "clarity": clarity,
        "snr_db": snr_db,
        "transcript": transcript,
        "message": msg,
    }


CELLAR_SPOTS = {
    "CL1": {
        "id": "CL1",
        "code": "HẦM-01",
        "title": "7 vết cào nhỏ sau cánh cửa gỗ hầm",
        "detail": "Sát dưới ổ khóa ngoài của cửa hầm kho tầng trệt hằn sâu 7 vết móng tay nhỏ (bề ngang cỡ bàn tay trẻ 9 tuổi), trầy cả lớp sơn xanh cũ — bằng chứng bé Thiên An đã cố gõ và cào cửa trong đêm mưa 14/04/2019.",
    },
    "CL2": {
        "id": "CL2",
        "code": "HẦM-02",
        "title": "Hộp bút sáp đỏ đã mòn cụt đầu",
        "detail": "Nằm lăn lóc dưới kệ gỗ ẩm mốc là hộp sáp đỏ 12 màu của bé An — đúng loại sáp đỏ đã vẽ bức tranh cửa hầm và dòng mật mã Caesar FXD KDP WDQJ WUHW.",
    },
    "CL3": {
        "id": "CL3",
        "code": "HẦM-03",
        "title": "Mẩu giấy gấp trong khe tường giả",
        "detail": "Mẩu giấy học sinh ố vàng gấp làm tư nhét sát khe gạch: “Ông nội ơi đừng khóc, An ngủ ngoan rồi.” — dòng chữ cuối cùng của cô bé 9 tuổi trước khi bức tường giả bị kẻ thủ ác xây kín.",
    },
}


def check_cellar_spot(spot_id):
    """Kiểm tra vật chứng soi đèn pin trong hầm kho tầng trệt (dict lookup O(1))."""
    spot = CELLAR_SPOTS.get(str(spot_id or "").strip())
    if not spot:
        return False, None, "Chưa phát hiện dấu vết nào tại góc hầm này."
    return True, spot, f"Đã soi thấy vật chứng {spot['code']}: {spot['title']}"


SCRAMBLED_LOGS = [
    {"id": "L5", "time": "21:46", "mins": 21 * 60 + 46, "label": "CAM-04 · Xe 51G-448.12 dừng tắt đèn đầu ngõ"},
    {"id": "L1", "time": "14:04", "mins": 14 * 60 + 4, "label": "CAM-02 · Cửa phòng tầng 2 mở trong 12 phút 08 giây"},
    {"id": "L3", "time": "20:17", "mins": 20 * 60 + 17, "label": "DỮ LIỆU XÓA TẠM · Đoạn tin nhắn vỡ từ số lạ"},
    {"id": "L2", "time": "18:20", "mins": 18 * 60 + 20, "label": "NHẬT KÝ GỌI · Hộp thư thoại từ Luật sư Trần Minh"},
    {"id": "L4", "time": "21:15", "mins": 21 * 60 + 15, "label": "BĂNG GHI ÂM · Tín hiệu nhiễu phát ra từ tầng 2"},
]


def bubble_sort_logs(user_ids=None):
    """Thuật toán Sắp xếp nổi bọt Bubble Sort O(n^2) (Tin học 11) sắp xếp lại 5 mốc đêm 13/04."""
    expected_ids = ["L1", "L2", "L3", "L4", "L5"]
    if isinstance(user_ids, list) and len(user_ids) == len(expected_ids):
        if user_ids == expected_ids:
            return {
                "solved": True,
                "evidence_id": "PY3",
                "mode": "manual",
                "sorted_logs": sorted(SCRAMBLED_LOGS, key=lambda x: x["mins"]),
                "steps": [],
                "comparisons": 10,
                "swaps": 0,
                "message": "Chính xác! Bạn đã tự sắp xếp đúng 5 mốc thời gian tăng dần 14:04 → 18:20 → 20:17 → 21:15 → 21:46 (chứng cứ PY3).",
            }
        return {
            "solved": False,
            "evidence_id": None,
            "mode": "manual",
            "message": "Thứ tự mốc giờ chưa tăng dần tuyệt đối! Hãy đổi chỗ các thẻ kề nhau (hoặc bấm Chạy Bubble Sort Python để xem từng bước hoán đổi).",
        }

    # Chạy thuật toán Bubble Sort chuẩn SGK Tin học 11 & ghi lại từng bước so sánh / hoán đổi
    arr = [dict(item) for item in SCRAMBLED_LOGS]
    n = len(arr)
    steps = []
    comparisons = 0
    swaps = 0
    for i in range(n - 1):
        for j in range(n - 1 - i):
            comparisons += 1
            did_swap = False
            if arr[j]["mins"] > arr[j + 1]["mins"]:
                arr[j], arr[j + 1] = arr[j + 1], arr[j]
                swaps += 1
                did_swap = True
            steps.append({
                "pass": i + 1,
                "j": j,
                "swapped": did_swap,
                "order": [x["id"] for x in arr],
                "note": (
                    f"Lượt {i + 1}: so sánh {arr[j + 1]['time']} > {arr[j]['time']} → HOÁN ĐỔI (swap #{swaps})"
                    if did_swap
                    else f"Lượt {i + 1}: {arr[j]['time']} ≤ {arr[j + 1]['time']} → giữ nguyên"
                ),
            })

    return {
        "solved": True,
        "evidence_id": "PY3",
        "mode": "python-bubble-sort",
        "sorted_logs": arr,
        "steps": steps,
        "comparisons": comparisons,
        "swaps": swaps,
        "message": (
            f"Bubble Sort hoàn tất sau {comparisons} phép so sánh & {swaps} lần hoán đổi (O(n²))! "
            "Chuỗi thời gian chuẩn 14:04 → 18:20 → 20:17 → 21:15 → 21:46 (PY3) đã khớp khít toàn bộ vụ án."
        ),
    }


def detect_contradiction(suspect_id, pressure, clues, presented_clue=""):
    """Phát hiện cơ hội '⚡ PHẢN BÁC!' (Ace Attorney Noir) khi nghi phạm đang nói dối/chối tội."""
    if pressure == "cracking":
        return None
    clue_set = set(clues or [])
    if suspect_id == "lan" and ({"P0", "T1", "A1", "S3"} & clue_set):
        return {
            "clue": "P0" if "P0" in clue_set else ("A1" if "A1" in clue_set else "T1"),
            "label": "Bác bỏ lời khai 2–3 phút của Bà Lan",
            "question": "Bà nói dối! Camera ghi bà ở phòng 12 phút 08 giây, tin nhắn 0907 334 417 và băng ghi âm 820Hz đã chứng minh bà bị ép đổi viên K8 và đặt loa dưới gầm giường!",
        }
    if suspect_id == "hanh" and ({"P1", "PY1", "PY2", "CL3"} & clue_set):
        return {
            "clue": "P1" if "P1" in clue_set else ("PY2" if "PY2" in clue_set else "PY1"),
            "label": "Vạch trần bí mật tầng hầm & 1,8 tỷ của Hạnh",
            "question": "Dừng giả vờ lại bà Hạnh! Nhật ký tài khoản HANH, 1,8 tỷ rút ruột sang Gia Hưng và tin nhắn mật 02/04 đã vạch trần chính bà khóa cửa hầm tầng trệt 7 năm trước!",
        }
    if suspect_id == "quoc_anh" and ({"T1", "P1", "PY3"} & clue_set):
        return {
            "clue": "T1" if "T1" in clue_set else "P1",
            "label": "Bác bỏ ngoại phạm Quận 7 lúc 21:46",
            "question": "Anh không hề về Quận 7! Camera CAM-04 ghi rõ xe anh vẫn đậu đầu ngõ lúc 21:46 nghe tiếng gõ kính, và anh đã nhận tin nhắn mật của chị Hạnh từ 02/04!",
        }
    return None


def python_rule_hint(progress):
    """Trợ lý gợi ý thông minh bằng luật if/elif Python dựa trên tiến độ thật."""
    hotspots = set(progress.get("hotspots") or [])
    caesar_ok = bool(progress.get("caesar_solved"))
    py_audit = bool(progress.get("python_audit"))
    py_decode = bool(progress.get("python_decode"))
    py_sort = bool(progress.get("python_sorted"))
    reconstructed = bool(progress.get("reconstructed"))
    audio_ok = bool(progress.get("audio_tuned"))
    timeline_ok = bool(progress.get("timeline_solved"))
    pin_ok = bool(progress.get("pin_unlocked"))
    links = set(progress.get("links") or [])
    cellar = set(progress.get("cellar_spots") or [])

    if len(hotspots) < 3:
        return "Bước tiếp theo: Vào Tab 01 · Soi UV & Hồ Sơ, rê kính lúp UV trên 2 ảnh pháp y (Ảnh A có 2 điểm quanh khay thuốc & mép giấy, Ảnh B có 1 điểm dưới sàn chân giường) rồi bấm thu giữ đủ 3 vật chứng."
    if not caesar_ok:
        return "Bước tiếp theo: Ngay dưới 2 ảnh pháp y ở Tab 01, xoay Vòng Mật Mã Caesar (ord/chr % 26) về bước dịch k bằng đúng số tiếng gõ kính ghi trong biên bản TL-01 / vật chứng F3 để giải dòng sáp đỏ."
    if not py_audit:
        return "Bước tiếp theo: Vào Tab 02 · Python & Camera, dùng 3 ô Bộ lọc trực quan trên bảng sao kê 12 giao dịch — chọn đúng đối tác trên hóa đơn MT-0304 (F2), kết hợp đồng thời (and) với điều kiện không có phiếu nhập kho (False) để khoanh vùng 9 lệnh chuyển khống."
    if not py_decode:
        return "Bước tiếp theo: Ngay bên phải Tab 02, dựa theo thước cắt xâu log_ma và công thức ASCII (chr(int(byte, 2)), [::-1]) để biên dịch 3 biểu thức Python giải mã tên thuốc, tài khoản văn phòng và mã PIN."
    if not py_sort:
        return "Bước tiếp theo: Ở mục Sắp xếp nổi bọt Bubble Sort (Tab 02), bấm 'Chạy Bubble Sort (Python)' hoặc tự hoán đổi 5 mốc đêm 13/04 theo thứ tự tăng dần để mở chứng cứ PY3."
    if not timeline_ok:
        return "Bước tiếp theo: Ở cuối Tab 02, đọc kỹ dòng 'Camera' và dòng 'Lời khai' trên từng thẻ trong 4 khung hình đêm mưa rồi gắn cờ đúng 2 mốc có thời lượng hoặc vị trí trái ngược hẳn lời khai."
    if not reconstructed:
        return "Bước tiếp theo: Mở Tab 03 · Điện Thoại Vỡ (mục Khôi phục), đọc mốc tin nhắn cố định lúc 20:17 của Bà Lan rồi xếp 3 mảnh dữ liệu theo mạch: đe dọa viện phí → trấn an nói dối → ra lệnh chiều giỗ."
    if not pin_ok:
        return "Bước tiếp theo: Mở tab 'Ghi chú PIN' trên Điện thoại Vỡ và nhập mã PIN 4 chữ số (trùng kết quả ma_pin vừa giải ở Python PY2 và ngày hẹn công chứng trong Hộp thư thoại 18:20)."
    if not audio_ok:
        return "Bước tiếp theo: Mở tab 'Băng 21:15' trên Điện thoại Vỡ, bấm 'Nghe lọc trực tiếp' rồi kéo Tần số lên dải giọng nói trung và tăng Khử nhiễu tới khi sóng chuyển xanh ngọc (độ rõ ≥ 85%), sau đó bấm 'Lọc bằng Python'."
    if len(links) < 3:
        return "Bước tiếp theo: Vào Tab 04 · Bảng Dây Đỏ để nối đủ 3 cặp tài liệu bác bỏ lẫn nhau theo 3 trục: (1) Nguồn độc dược K8, (2) Hai lời khai ngoại phạm dối trước Camera, (3) Động cơ hạn chót 14/04 & kẻ mở trộm email."
    if len(cellar) < 3:
        return "Bước tiếp theo: Ngay dưới Bảng Dây Đỏ (Tab 04), quét đèn pin từ trái sang phải trong Hầm Kho Tầng Trệt (cửa gỗ, kệ thấp, khe tường) — bấm vào cả 3 vòng tín hiệu vàng khi chúng phát sáng trong chùm đèn!"
    return "Bạn đã nắm đủ mọi chứng cứ thép (17/17)! Vào Tab 05 · Phòng Thẩm Vấn, đặt chứng cứ đối chất, bấm ⚡ PHẢN BÁC khi nghi phạm nói dối rồi điền Phiếu Kết Luận Phá Án."


# ---------------------------------------------------------------------------
# 3. Gemini AI Prompt Engineering & REST Client
# ---------------------------------------------------------------------------
def build_gemini_prompt(suspect_id, clues, links, presented_clue=""):
    """Xây dựng System Prompt tiếng Việt phong cách kinh dị tâm lý & bi kịch gia đình cho Gemini."""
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
        elif cid == "C1":
            clue_lines.append("- [C1] Giải mã mật mã Caesar (k=3) dòng sáp đỏ sau tranh bé An: 'CUA HAM TANG TRET' (Cửa hầm tầng trệt).")
        elif cid == "A1":
            clue_lines.append("- [A1] Lọc nhiễu băng ghi âm 21:15 tại 820Hz: 3 tiếng gõ kính phát ra từ loa Bluetooth gầm giường (đều 0.42s), kèm lời gọi cháu xé lòng của ông Phúc.")
        elif cid == "P0":
            clue_lines.append("- [P0] Tin nhắn khôi phục từ 0907 334 417 dọa rút 80 triệu mổ tim của bé Nhi để ép bà Lan đổi viên K8 và đặt loa gõ kính dưới gầm giường.")
        elif cid == "T1":
            clue_lines.append("- [T1] Đối chiếu Camera: Bà Lan ở phòng 12p08s rồi quỳ sụp khóc (khai 2-3p); xe Quốc Anh đậu đầu ngõ 21:46 nghe tiếng gõ kính (khai về Quận 7).")
        elif cid == "P1":
            clue_lines.append(f"- [P1] {UNLOCKED_NOTE_P1['title']}: {UNLOCKED_NOTE_P1['summary']}")
        elif cid == "PY1":
            clue_lines.append("- [PY1] Kiểm toán Python bảng SAO_KE: 9 lệnh chuyển tiền sang Gia Hưng với co_phieu_nhap_kho == False, tổng 1,8 tỷ đồng.")
        elif cid == "PY2":
            clue_lines.append("- [PY2] Giải mã Tin học 10: tem nhị phân 01001011 00111000 = mã thuốc K8; log_ma='4041_HNAH_0141' đảo ngược ra tài khoản HANH mở trộm email & bức tranh sáp đỏ lúc 14:10 và mã PIN 1404.")
        elif cid == "CL1":
            clue_lines.append("- [CL1] Hầm kho tầng trệt: 7 vết cào móng tay trẻ 9 tuổi hằn sau cánh cửa gỗ dưới ổ khóa ngoài từ đêm mưa 14/04/2019.")
        elif cid == "CL2":
            clue_lines.append("- [CL2] Hầm kho tầng trệt: Hộp bút sáp đỏ 12 màu đã mòn cụt đầu của bé Thiên An.")
        elif cid == "CL3":
            clue_lines.append("- [CL3] Hầm kho tầng trệt: Mẩu giấy gấp sau khe tường giả ghi 'Ông nội ơi đừng khóc, An ngủ ngoan rồi.'")

    clue_block = "\n".join(clue_lines) if clue_lines else "- Điều tra viên mới bắt đầu thu thập chứng cứ."
    link_block = ", ".join(links) if links else "Chưa nối dây đỏ nào."

    presented_text = "Chưa có chứng cứ cụ thể nào được đặt lên bàn."
    if presented_clue == "P1":
        presented_text = (
            "ĐIỀU TRA VIÊN VỪA ĐẶT BẰNG CHỨNG THÉP LÊN BÀN: [P1] Tin nhắn mật ngày 02/04 của Hạnh gửi Quốc Anh "
            "thú nhận đã thấy TỜ TRANH SÁP ĐỎ của bé Thiên An, sợ lộ chuyện khóa cửa hầm kho tầng trệt 7 năm trước nên dàn dựng tiếng gõ kính & dấu chân bé An để giết ông Phúc."
        )
    elif presented_clue == "A1":
        presented_text = (
            "ĐIỀU TRA VIÊN VỪA PHÁT BĂNG GHI ÂM ĐÃ LỌC NHIỄU LÚC 21:15: [A1] Tần số 820Hz vạch trần 3 tiếng gõ kính phát ra từ chiếc loa Bluetooth dưới gầm giường, và ghi trọn lời ông Phúc gọi tên bé Thiên An trước khi trút hơi thở cuối."
        )
    elif presented_clue == "C1":
        presented_text = (
            "ĐIỀU TRA VIÊN VỪA ĐẶT BỨC TRANH SÁP ĐỎ ĐÃ GIẢI MÃ CAESAR LÊN BÀN: [C1] Dòng mật mã sáp đỏ giải ra 'CUA HAM TANG TRET' — chỉ thẳng vào hầm kho tầng trệt nơi bé Thiên An biến mất 7 năm trước."
        )
    elif presented_clue == "PY1":
        presented_text = (
            "ĐIỀU TRA VIÊN VỪA ĐẶT BÁO CÁO KIỂM TOÁN PYTHON LÊN BÀN: [PY1] 9 lệnh chuyển tiền sang Công ty TNHH Gia Hưng không có phiếu nhập kho, tổng 1,8 tỷ đồng."
        )
    elif presented_clue == "PY2":
        presented_text = (
            "ĐIỀU TRA VIÊN VỪA ĐẶT KẾT QUẢ GIẢI MÃ LOG VĂN PHÒNG LÊN BÀN: [PY2] Tem nhị phân lô thuốc giải mã ra K8; nhật ký đảo ngược 4041_HNAH_0141 chứng minh tài khoản HANH mở trộm email & ảnh bức vẽ sáp đỏ lúc 14:10 ngày 02/04."
        )
    elif presented_clue == "P0":
        presented_text = (
            "ĐIỀU TRA VIÊN VỪA ĐẶT BẰNG CHỨNG LÊN BÀN: [P0] Tin nhắn khôi phục giữa 0907 334 417 và Bà Lan đe dọa rút 80 triệu mổ tim của bé Nhi để ép đổi viên K8 và đặt chiếc loa gõ kính dưới gầm giường."
        )
    elif presented_clue == "T1":
        presented_text = (
            "ĐIỀU TRA VIÊN VỪA ĐẶT BẰNG CHỨNG LÊN BÀN: [T1] Kết quả đối chiếu Camera xác nhận Bà Lan ở phòng 12p08s rồi quỳ khóc, và xe Quốc Anh đậu đầu ngõ lúc 21:46."
        )
    elif presented_clue in DOC_MAP:
        doc = DOC_MAP[presented_clue]
        presented_text = f"ĐIỀU TRA VIÊN VỪA ĐẶT CHỨNG CỨ LÊN BÀN: [{doc['id']}] {doc['title']} — {doc['summary']}"
    elif presented_clue in HOTSPOT_MAP:
        sp = HOTSPOT_MAP[presented_clue]
        presented_text = f"ĐIỀU TRA VIÊN VỪA ĐẶT VẬT CHỨNG SOI HIỆN TRƯỜNG LÊN BÀN: [{sp['id']}] {sp['title']} — {sp['detail']}"

    return (
        "BỐI CẢNH TRÒ CHƠI PHÁ ÁN KINH DỊ TÂM LÝ & BI KỊCH GIA ĐÌNH TIẾNG VIỆT (NOIR HORROR-THRILLER):\n"
        "Vụ án: 'Mâm Cơm Cho Người Chưa Đi' — 7 năm sau đêm bé Hồ Thiên An (9 tuổi) mất tích (14/04/2019), "
        "ông Hồ Văn Phúc (68 tuổi) tắt thở trên giường tầng 2 trong đêm mưa giỗ thứ 7 (13/04), mắt mở trừng nhìn ra khe cửa hé, "
        "cạnh giường có dấu chân ướt 19cm, bức tranh sáp đỏ và chiếc loa phát 3 tiếng gõ kính rợn người.\n"
        "Người chơi là điều tra viên đang trực tiếp thẩm vấn bạn trong căn phòng tối lạnh lẽo.\n\n"
        f"NHÂN VẬT CỦA BẠN: {suspect_meta['name']} ({suspect_meta['role']}).\n"
        f"{profile['persona']}\n\n"
        f"SỰ THẬT BÍ MẬT MÀ NHÂN VẬT BIẾT:\n{profile['truth']}\n\n"
        f"QUY TẮC NHẬP VAI BẮT BUỘC:\n{profile['rules']}\n\n"
        f"CHỨNG CỨ ĐIỀU TRA VIÊN ĐANG NẮM:\n{clue_block}\n"
        f"Các dây đỏ đã nối: {link_block}\n"
        f"Tình huống ngay lúc này: {presented_text}\n\n"
        "YÊU CẦU TRẢ LỜI:\n"
        "1. Trả lời HOÀN TOÀN bằng tiếng Việt giàu cảm xúc (ám ảnh, run sợ, nghẹn ngào hoặc lạnh buốt tùy nhân vật), gói gọn 2–4 câu.\n"
        "2. Không phá vai, không nói mình là AI, không liệt kê gạch đầu dòng hay tiết lộ lời giải nếu chưa đủ bằng chứng.\n"
        "3. Giữ chính xác mọi con số trong hồ sơ (7 năm, 12 phút 08 giây, 0907 334 417, 1,8 tỷ, 09:00 ngày 14/04, 19cm, K8, H5, MT-0304).\n"
        "4. Mở đầu bằng một cử chỉ ngắn giàu không khí điện ảnh kinh dị/bi kịch (ví dụ: 'Đèn phòng thẩm vấn chợt chớp tắt, Hạnh siết chặt hai tay trắng bệch...')."
    )


async def _single_gemini_request(api_key, safe_model, system_prompt, history, question, presented_clue=""):
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{safe_model}:generateContent"
    is_gemma = safe_model.startswith("gemma-")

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
    if is_gemma and system_prompt:
        if contents and contents[0]["role"] == "user":
            contents[0]["parts"][0]["text"] = f"[CHỈ DẪN NHẬP VAI]\n{system_prompt}\n\n[CÂU HỎI]\n{contents[0]['parts'][0]['text']}"
        else:
            user_turn = f"[CHỈ DẪN NHẬP VAI]\n{system_prompt}\n\n[CÂU HỎI]\n{user_turn}"
    contents.append({"role": "user", "parts": [{"text": user_turn}]})

    payload = {
        "contents": contents,
        "generationConfig": {
            "temperature": 0.72,
            "maxOutputTokens": 280,
        },
    }
    if not is_gemma and system_prompt:
        payload["system_instruction"] = {"parts": [{"text": system_prompt}]}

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
        return None, err_msg, status

    parsed = json.loads(raw_text)
    candidates = parsed.get("candidates") or []
    if not candidates:
        return None, "Gemini không trả về nội dung phản hồi.", status
    parts = candidates[0].get("content", {}).get("parts") or []
    text_out = "".join(str(p.get("text", "")) for p in parts).strip()
    if not text_out:
        return None, "Phản hồi từ Gemini bị trống.", status
    return text_out, None, status


async def call_gemini_api(api_key, model, system_prompt, history, question, presented_clue="", fallback_api_key=""):
    """Gọi Google Gemini REST API từ Cloudflare Python Worker kèm tự động chuyển model khi gặp 429/404."""
    primary = model if model in ALLOWED_MODELS else DEFAULT_MODEL
    candidates = [primary] + [m for m in FALLBACK_MODEL_CHAIN if m != primary]
    keys = [api_key]
    if fallback_api_key and fallback_api_key != api_key:
        keys.append(fallback_api_key)

    last_err = "Không thể kết nối Gemini AI."
    for key in keys:
        auth_failed = False
        for cand_model in candidates:
            text_out, err_msg, status = await _single_gemini_request(
                key, cand_model, system_prompt, history, question, presented_clue
            )
            if text_out and not err_msg:
                return text_out, None, cand_model
            last_err = err_msg or last_err
            if status in (401, 403):
                auth_failed = True
                break
            if status in (404, 429, 500, 502, 503, 504):
                continue
            break
        if not auth_failed:
            break
    return None, last_err, primary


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
            "/api/caesar": "POST",
            "/api/python-audit": "POST",
            "/api/python-decode": "POST",
            "/api/python-sort": "POST",
            "/api/reconstruct": "POST",
            "/api/timeline": "POST",
            "/api/decrypt": "POST",
            "/api/audio-tune": "POST",
            "/api/connect": "POST",
            "/api/cellar": "POST",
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

        # Câu đố 1B (Tin học 10): Mật mã Caesar ord()/chr()/% 26 sau khung tranh bé An
        if path == "/api/caesar":
            res = decode_caesar_cipher(data.get("shift", 0))
            res["python_trace"] = {
                "function": f"decode_caesar_cipher(k={res.get('shift', 0)})",
                "concepts": "ord(), chr(), modulo (% 26), for loop",
                "result": "C1 (CUA HAM TANG TRET)" if res["solved"] else f"SHIFT_{res.get('shift', 0)}",
            }
            return reply(res)

        # Câu đố 2D (Tin học 11): Thuật toán Sắp xếp nổi bọt Bubble Sort O(n^2)
        if path == "/api/python-sort":
            res = bubble_sort_logs(data.get("order"))
            res["python_trace"] = {
                "function": f"bubble_sort_logs(mode='{res.get('mode')}')",
                "concepts": "nested for loops, tuple swap (a,b=b,a), O(n²)",
                "result": f"PY3 ({res.get('swaps', 0)} swaps)" if res["solved"] else "UNSORTED",
            }
            return reply(res)

        # Câu đố 3C (Xử lý tín hiệu số Python): Lọc tần số & khử nhiễu băng ghi âm 21:15
        if path == "/api/audio-tune":
            res = verify_audio_filter(data.get("freq_hz", 400), data.get("denoise", 20))
            res["python_trace"] = {
                "function": f"verify_audio_filter({res.get('freq_hz', 0)}Hz, {res.get('denoise', 0)}%)",
                "concepts": "math.exp(), Gaussian DSP, SNR (dB)",
                "result": f"A1 ({res.get('clarity', 0)}%)" if res["solved"] else f"CLARITY_{res.get('clarity', 0)}%",
            }
            return reply(res)

        # Cảnh Hầm Kho Tầng Trệt (Đèn pin soi 3 dấu vết cuối cùng của bé Thiên An)
        if path == "/api/cellar":
            spot_id = str(data.get("spot_id") or "").strip()
            ok, spot, message = check_cellar_spot(spot_id)
            return reply({
                "found": ok,
                "spot": spot,
                "message": message,
                "python_trace": {
                    "function": f"check_cellar_spot('{spot_id}')",
                    "concepts": "dict.get(), O(1) lookup",
                    "result": f"FOUND ({spot_id})" if ok else "MISS",
                },
            })

        # Câu đố Tin học 10-11 (A): Biên dịch AST biểu thức Python & chạy vòng lặp for trên 12 dòng SAO_KE
        if path == "/api/python-audit":
            res = run_ledger_audit(
                receiver=data.get("receiver"),
                operator=data.get("operator"),
                receipt_flag=data.get("receipt_flag"),
                custom_code=data.get("code", ""),
            )
            res["evidence_id"] = "PY1" if res["solved"] else None
            res["python_trace"] = {
                "function": "ast.parse() -> run_ledger_audit(for gd in SAO_KE)",
                "concepts": "ast.parse, for, if/and, SQL WHERE",
                "result": (
                    f"PY1 ({res['count']} rows / {res['total_million']}tr)"
                    if res["solved"]
                    else ("SYNTAX_ERR" if not res["compiled"] else f"{res['count']} rows")
                ),
            }
            return reply(res)

        # Câu đố Tin học 10 (B): Biên dịch & thực thi code đổi nhị phân ASCII + cắt/đảo xâu [::-1]
        if path == "/api/python-decode":
            solved, decoded, outputs, message = check_python_decode(
                binary_drug=data.get("binary_drug", ""),
                sliced_account=data.get("sliced_account", ""),
                sliced_pin=data.get("sliced_pin", ""),
                expr_drug=data.get("expr_drug", ""),
                expr_account=data.get("expr_account", ""),
                expr_pin=data.get("expr_pin", ""),
            )
            return reply({
                "solved": solved,
                "evidence_id": "PY2" if solved else None,
                "decoded": decoded,
                "outputs": outputs,
                "message": message,
                "python_trace": {
                    "function": "ast.parse() -> chr(int(b, 2)) & log_ma[::-1]",
                    "concepts": "ast.parse, Binary->ASCII, string slicing",
                    "result": "PY2 (K8 / HANH / PIN)" if solved else "RETRY",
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
                    ans, g_err, used_model = await call_gemini_api(
                        api_key, model, sys_p, [], q, fallback_api_key=server_key
                    )
                    if ans and not g_err:
                        return reply({
                            "hint": ans,
                            "mode": "gemini",
                            "model": used_model,
                            "python_trace": {
                                "function": f"call_gemini_api(role='advisor', model='{used_model}')",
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
                text_out, g_err, used_model = await call_gemini_api(
                    api_key=api_key,
                    model=model,
                    system_prompt="Bạn là trợ lý xác nhận kết nối. Trả lời đúng 1 câu tiếng Việt ngắn gọn.",
                    history=[],
                    question="Trả lời đúng chữ: Kết nối Gemini AI sẵn sàng cho phòng thẩm vấn.",
                    fallback_api_key=server_key,
                )
                if g_err:
                    return reply({"ok": False, "message": g_err}, 200)
                return reply({
                    "ok": True,
                    "model": used_model,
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
                    answer, g_err, used_model = await call_gemini_api(
                        api_key=api_key,
                        model=model,
                        system_prompt=sys_prompt,
                        history=history if isinstance(history, list) else [],
                        question=question,
                        presented_clue=presented_clue,
                        fallback_api_key=server_key,
                    )
                    if answer:
                        pressure = "cracking" if presented_clue in {"S2", "S3", "S5", "S6", "P0", "T1", "P1", "F1", "F2", "F3", "PY1", "PY2", "PY3", "C1", "A1", "CL1", "CL2", "CL3"} else "tense"
                        return reply({
                            "answer": answer,
                            "mode": "gemini",
                            "model": used_model,
                            "pressure": pressure,
                            "notice": "",
                            "contradiction": detect_contradiction(suspect_id, pressure, clues, presented_clue),
                            "ai_xray": {
                                "engine": "gemini",
                                "model": used_model,
                                "tokens": tokenize_vi(question)[:12],
                                "prompt_chars": len(sys_prompt),
                                "clues_injected": clues[:10],
                                "guardrails": "Anti-spoiler + Roleplay Persona + Exact Forensic Numbers",
                            },
                            "python_trace": {
                                "function": f"build_gemini_prompt('{suspect_id}') -> call_gemini_api('{used_model}')",
                                "concepts": "Prompt Engineering, async fetch, JSON",
                                "result": "GEMINI_REPLY",
                            },
                        })
                    notice = f"Gemini tạm gián đoạn ({g_err}); đã chuyển sang Python TF-IDF."
                except Exception as exc:
                    notice = f"Không gọi được Gemini ({str(exc)[:80]}); đã dùng Python TF-IDF."

            fallback_ans, pressure, xray = tfidf_answer_with_xray(suspect_id, question, clues, presented_clue)
            return reply({
                "answer": fallback_ans,
                "mode": "python-tfidf",
                "model": "python-tfidf",
                "pressure": pressure,
                "notice": notice,
                "contradiction": detect_contradiction(suspect_id, pressure, clues, presented_clue),
                "ai_xray": xray,
                "python_trace": {
                    "function": f"tfidf_answer_with_xray('{suspect_id}', clues={len(clues)})",
                    "concepts": "Counter, math.log, cosine similarity",
                    "result": f"TFIDF ({pressure}, cos={xray['top_score']})",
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
