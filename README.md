# Hồ Sơ 01: Mâm Cơm Giỗ Cuối Cùng

Trò chơi phá án tiếng Việt **Dark Mode (Awwwards Noir)** chạy trên **Cloudflare Python Workers**, đáp ứng trọn vẹn đề bài Tin học lớp 10–11:
- **Ứng dụng Python lớp 10–11 vào trình biên dịch & 5 cơ chế giải đố thật trên server** (`ast.parse()` biên dịch trực tiếp biểu thức Python của người chơi, `dict`, `list`, `set`, `frozenset`, `str`, `def`, `for`, `if/elif`) — kèm bảng **Nhật ký hàm Python đang chạy trực tiếp** ngay trong nút **Đề bài Python & AI** trên giao diện.
- **Ứng dụng AI (Google Gemini API)** cho cả **Phòng Hỏi Cung 4 Nghi Phạm** lẫn **Trợ Lý Pháp Y AI** (gợi ý theo tiến độ thật), tự động dự phòng bằng thuật toán **Python TF-IDF + độ tương đồng cosin** khi chưa nhập API Key.
- **Kết hợp ảnh hiện trường đúng ngữ cảnh từng tài liệu/nhân vật & nghệ thuật JavaScript Canvas2D + Web Audio API**: ảnh bìa phòng ngủ kết hợp lớp phủ mưa đêm, đèn ngủ nhấp nháy & đèn pin theo con trỏ (`startHeroOverlay`), bảng dây đỏ obsidian, sóng âm hộp thư thoại Simulacra, thẻ chứng nhận phá án xuất PNG 1200×630, và hệ thống âm thanh noir thuần Web Audio API (`public/sound.js`).

---

## Đáp ứng Đề Bài & Trả lời nhanh khi giáo viên hỏi

| Giáo viên hỏi | Trả lời ngắn gọn & chính xác |
|---|---|
| **Python & Tin học lớp 10–11 ứng dụng ở những chỗ nào trong trò chơi?** | Áp dụng trực tiếp vào **chính manh mối giải đố (Tab 02)** lẫn backend [`src/entry.py`](src/entry.py) (bấm **Đề bài Python & AI** trên web để xem hàm Python chạy thật):<br>1. `safe_compile_ast()` + `run_ledger_audit()` (**biên dịch Python thật bằng `ast.parse()`**, `list[dict]`, mô phỏng vòng lặp `for` từng dòng, `if/and`, `+=` & truy vấn **SQL `SELECT ... WHERE` lớp 11**) — người chơi tự gõ & sửa lỗi điều kiện Python lọc 9 lệnh chuyển khống 1,8 tỷ từ bảng `SAO_KE`.<br>2. `check_python_decode()` (**Biên dịch biểu thức Python lớp 10**: `chr(int(byte1, 2)) + chr(int(byte2, 2))` đổi nhị phân 8-bit → ASCII & cắt/đảo xâu `log_ma[5:9][::-1]`, `log_ma[:4][::-1]`) — giải mã tem `K8`, tài khoản `HANH`, và mã PIN mở Điện thoại Simulacra.<br>3. `check_hotspot()` (`dict`) — soi 3 vật chứng trên ảnh UV.<br>4. `reconstruct_message()` (`list`) — ghép 3 mảnh tin nhắn vỡ Simulacra.<br>5. `check_timeline_lies()` (`set ==`, `set -`) — đối chiếu Camera vs lời khai.<br>6. `check_connection()` (`frozenset`) & `evaluate_verdict()` (`&`) — nối dây đỏ và chấm phá án. |
| **Chatbot AI được tích hợp thế nào?** | Hàm `build_gemini_prompt()` trong [`src/entry.py`](src/entry.py) tạo System Prompt nhập vai tiếng Việt kèm chứng cứ người chơi đang nắm, rồi `call_gemini_api()` gọi Google Gemini REST API qua `workers.fetch` với header `x-goog-api-key`. Ngoài ra `POST /api/hint` dùng Gemini làm Trợ Lý Pháp Y gợi ý theo tiến độ thật. |
| **Thông tin trò chơi & khóa API lưu vào đâu?** | **Cốt truyện, 5 câu đố và đáp án mật (mã PIN, đáp án timeline/dây đỏ)** lưu trên máy chủ Python tại [`src/case_data.py`](src/case_data.py) — trình duyệt không thể xem lén đáp án.<br>**Tiến độ chơi & Gemini API Key** lưu cục bộ trên trình duyệt người dùng bằng `localStorage` (`hs01_progress_v3` và `hs01_gemini_v1` trong [`public/game.js`](public/game.js)), không ghi lên server hay GitHub. |
| **Muốn điều chỉnh cốt truyện, câu đố hoặc giao diện sửa ở đâu?** | Sửa vụ án/5 câu đố/đáp án: [`src/case_data.py`](src/case_data.py). Sửa trình biên dịch AST, luật Python & prompt AI: [`src/entry.py`](src/entry.py). Sửa màu dark mode & font chữ: [`public/style.css`](public/style.css), [`public/game.css`](public/game.css). Sửa hiệu ứng Canvas2D: [`public/art.js`](public/art.js). Sửa âm thanh Web Audio: [`public/sound.js`](public/sound.js). |

---

## Cách cấu hình Gemini API Key

1. **Nhập trực tiếp trên web**: Bấm **Kết nối Gemini AI** trên thanh trên cùng → dán khóa từ Google AI Studio → bấm **Kiểm tra kết nối**.
2. **Đặt Secret dùng chung trên Cloudflare Dashboard**: Vào Worker `tin-h-mat-b` → **Settings → Variables and secrets** → thêm Secret tên `GEMINI_API_KEY`.
