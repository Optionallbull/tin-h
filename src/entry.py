"""Python game rules and the Vietnamese witness-retrieval chatbot."""

import json
import math
import re
import unicodedata
from collections import Counter
from urllib.parse import urlsplit

from workers import Response, WorkerEntrypoint

from case_data import CASE, FALLBACK, TESTIMONY

CLUES = {place["clue"]["id"] for place in CASE["places"]}
THEORIES = {theory["id"] for theory in CASE["theories"]}
STOP_WORDS = set("ban minh toi cau em cho hoi la cua co khong hay mot nhung duoc nhe a".split())


def words(text):
    # Dropping accents also accepts messages typed without a Vietnamese keyboard.
    normalized = unicodedata.normalize("NFD", text.lower().replace("đ", "d"))
    plain = "".join(char for char in normalized if not unicodedata.combining(char))
    return [word for word in re.findall(r"[a-z0-9]+", plain) if word not in STOP_WORDS]


# Build the small TF-IDF index once per Worker instance. Rare words count more
# than words which appear in most questions. No player data enters this index.
EXAMPLES = [
    (witness, entry, words(question))
    for witness, entries in TESTIMONY.items()
    for entry in entries
    for question in entry["questions"]
]
frequency = Counter(word for _, _, tokens in EXAMPLES for word in set(tokens))
IDF = {word: 1 + math.log((1 + len(EXAMPLES)) / (1 + count))
       for word, count in frequency.items()}


def unit_vector(tokens):
    weights = {word: count * IDF[word] for word, count in Counter(tokens).items() if word in IDF}
    length = math.sqrt(sum(value * value for value in weights.values()))
    return {word: value / length for word, value in weights.items()}


INDEX = {
    witness: [(entry, unit_vector(tokens)) for owner, entry, tokens in EXAMPLES if owner == witness]
    for witness in TESTIMONY
}


def witness_answer(witness, question, clues):
    vector = unit_vector(words(question))
    best_score = 0
    best_entry = None
    for entry, example in INDEX[witness]:
        score = sum(weight * example.get(word, 0) for word, weight in vector.items())
        if score > best_score:
            best_score, best_entry = score, entry
    if best_score < 0.32 or best_entry is None:
        return FALLBACK[witness]
    if best_entry.get("clue") in clues:
        return best_entry["revealed"]
    return best_entry["answer"]


def solve(witness, clues, theory):
    if set(clues) != {"slip", "moisture"}:
        return False, ("Hai vật chứng này chưa nối được người chuyển với lý do chuyển. "
                       "Hãy tìm cùng mã cuộn và cùng số ô trên hai giấy tờ.")
    if witness != "vy":
        return False, ("Hai giấy tờ đã khớp. Đọc lại chữ ký ở dòng “Người trực tiếp chuyển”, "
                       "rồi hỏi Minh Lâm về chữ ký đó.")
    if theory != "protect":
        return False, ("Chữ ký khớp với người bạn chọn. Xem lại mục được đánh dấu "
                       "trên thẻ bảo quản để giải thích vì sao cuộn băng rời bàn.")
    return True, ("Hà Vy chuyển MB-07 vào ngăn khô để tránh nước dột. Phiếu lúc 17:03 "
                  "xác nhận chữ ký H.V.; thẻ ở ô 04 lúc 17:04 xác nhận lý do. "
                  "Chiếc máy cassette lại quay. Lần này, lời nhắn của cả khối vang lên.")


def reply(payload, status=200, allow=None):
    headers = {"content-type": "application/json; charset=utf-8", "cache-control": "no-store"}
    if allow:
        headers["allow"] = allow
    return Response(json.dumps(payload, ensure_ascii=False), status=status, headers=headers)


class Default(WorkerEntrypoint):
    async def fetch(self, request):
        path = urlsplit(request.url).path
        methods = {"/api/case": "GET", "/api/ask": "POST", "/api/solve": "POST"}
        if path not in methods:
            return reply({"error": "Không tìm thấy đường dẫn."}, 404)
        if request.method != methods[path]:
            return reply({"error": "Phương thức không phù hợp."}, 405, methods[path])
        if path == "/api/case":
            return reply(CASE)

        size = request.headers.get("content-length") or ""
        if size.isdigit() and int(size) > 8192:
            return reply({"error": "Nội dung gửi lên quá dài."}, 413)
        try:
            body = await request.text()
            if len(body) > 8192:
                return reply({"error": "Nội dung gửi lên quá dài."}, 413)
            data = json.loads(body)
        except (ValueError, TypeError, UnicodeError, RecursionError):
            return reply({"error": "Nội dung phải là JSON hợp lệ."}, 400)
        if not isinstance(data, dict):
            return reply({"error": "Thiếu thông tin của lượt chơi."}, 400)
        witness, clues = data.get("witness"), data.get("clues")
        if not isinstance(witness, str) or witness not in TESTIMONY:
            return reply({"error": "Hãy chọn một trong ba nhân chứng."}, 400)
        if (not isinstance(clues, list) or len(clues) > len(CLUES)
                or any(not isinstance(clue, str) or clue not in CLUES for clue in clues)
                or len(set(clues)) != len(clues)):
            return reply({"error": "Danh sách vật chứng không hợp lệ."}, 400)
        if path == "/api/ask":
            question = data.get("question")
            if not isinstance(question, str) or not 1 <= len(question.strip()) <= 300:
                return reply({"error": "Hãy nhập câu hỏi từ 1 đến 300 ký tự."}, 400)
            return reply({"answer": witness_answer(witness, question, clues)})
        theory = data.get("theory")
        if not isinstance(theory, str) or theory not in THEORIES or len(clues) != 2:
            return reply({"error": "Chọn một lý do và đúng hai vật chứng khác nhau."}, 400)
        solved, message = solve(witness, clues, theory)
        return reply({"solved": solved, "message": message})
