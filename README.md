# Hồ Sơ 01: Mâm Cơm Cho Người Chưa Đi

> 📖 **Hướng dẫn phá án chi tiết 100% Hạng S & Kịch bản bảo vệ điểm 10:** xem tại [**`WALKTHROUGH.md`**](WALKTHROUGH.md).  
> 🌐 **Bản chạy thực tế (Cloudflare Python Worker):** https://tin-h-mat-b.polyester-odometer.workers.dev

Trò chơi phá án kinh dị tâm lý & bi kịch gia đình **Dark Noir** chạy trên **Cloudflare Python Workers**, đáp ứng trọn vẹn đề bài **Tin học lớp 10–11 & Trí tuệ nhân tạo (AI)**:
- **10 minigame liên kết qua 3 chặng niêm phong (chống spoil bằng chứng)** chạy thuật toán Python thật trên server (`src/entry.py`): Kính lúp UV (`dict`), **Vòng xoay mật mã Caesar (`ord`/`chr`/`% 26`)**, Trình biên dịch **`ast.parse()`** (`for`, `if/and`, đồ thị cây AST, Debug từng dòng & SQL `WHERE` lớp 11), Giải mã nhị phân 8-bit ASCII & đảo xâu `[::-1]`, Đối chiếu Camera (`set`), Khôi phục tin nhắn Simulacra (`list`), Bàn phím DTMF mở khóa PIN (`re.sub`), **Máy lọc tần số Băng Ghi Âm 21:15 (`math.exp()` DSP + Web Audio thời gian thực)**, Bảng Dây Đỏ (`frozenset`) và Phiếu Phá Án (giao tập hợp `&`).
- **Chatbot AI (Google Gemini API + Python TF-IDF Cosine dự phòng)** cho Phòng Thẩm Vấn 4 nghi phạm (kèm máy đo nhịp tim ECG) & Trợ Lý Pháp Y gợi ý theo tiến độ thật.
- **Đồ họa Canvas2D + Hệ thống Âm thanh Web Audio 3D (`public/sound.js`)**: mưa đêm, sấm sét, chuông điện thoại bàn `03:14`, hộp nhạc hư của bé Thiên An, bước chân ướt 3D stereo trái→phải, bộ lọc tần số nhiễu trực tiếp, và hợp âm piano đoạn kết.
- **Bảo vệ lấy điểm 10 (`⚙ → Mở Đề bài & Trace`)**: Sơ đồ kiến trúc 3 tầng, Bảng ánh xạ 10 chủ đề SGK Tin học 10–11, Nhật ký hàm Python vừa chạy thật trên server, nút **Mở khóa GV** và nút **Tải Báo Cáo Bảo Vệ (.JSON)**.

---

## Đáp ứng Đề Bài & Trả lời nhanh khi giáo viên hỏi

| Giáo viên hỏi | Trả lời ngắn gọn & chính xác |
|---|---|
| **Python & Tin học lớp 10–11 ứng dụng ở đâu?** | Áp dụng trực tiếp vào **cả 10 minigame & manh mối** trong [`src/entry.py`](src/entry.py) (mở `⚙ → Mở Đề bài & Trace` để xem bảng ánh xạ 10 chủ đề SGK và log hàm Python vừa chạy): `check_hotspot()` (`dict`), `decode_caesar_cipher()` (`ord`/`chr`/`% 26`), `safe_compile_ast()` + `run_ledger_audit()` (`ast.parse()`, `for`, `if/and`, SQL `WHERE`), `check_python_decode()` (nhị phân ASCII & `[::-1]`), `check_timeline_lies()` (`set`), `reconstruct_message()` (`list`), `decrypt_phone_note()` (`re.sub`), `verify_audio_filter()` (`math.exp()` DSP), `check_connection()` (`frozenset`), `evaluate_verdict()` (`&`). |
| **Chatbot AI được tích hợp thế nào?** | `build_gemini_prompt()` ghép hồ sơ tâm lý 4 nhân vật, chứng cứ đã mở khóa và luật chống tiết lộ vào System Prompt rồi gọi Google Gemini REST API (`call_gemini_api`). Khi chưa có API Key, hệ thống tự chuyển sang thuật toán **Python TF-IDF + Cosine** (`tfidf_answer`). |
| **Thông tin trò chơi & khóa API lưu vào đâu?** | **Cốt truyện, 10 câu đố & đáp án mật (PIN `1404`, thủ phạm)** lưu trên máy chủ Python tại [`src/case_data.py`](src/case_data.py) — trình duyệt không xem lén được.<br>**Tiến độ chơi, ghi chú Sổ tay & Gemini API Key** lưu cục bộ trên trình duyệt bằng `localStorage` (`hs01_progress_v3`, `hs01_gemini_v1`), không ghi lên server hay GitHub. |
| **Muốn điều chỉnh cốt truyện, câu đố hoặc giao diện sửa ở đâu?** | Cốt truyện/dữ liệu: [`src/case_data.py`](src/case_data.py) · Thuật toán Python & Prompt AI: [`src/entry.py`](src/entry.py) · Giao diện/font chữ: [`public/style.css`](public/style.css), [`public/game.css`](public/game.css) · Đồ họa Canvas2D: [`public/art.js`](public/art.js) · Âm thanh Web Audio 3D: [`public/sound.js`](public/sound.js). |

---

## Cách cấu hình Gemini API Key

1. **Nhập trực tiếp trên web**: Bấm nút **`⚙`** góc phải trên → **Kết nối Gemini AI** → dán khóa từ Google AI Studio → bấm **Kiểm tra kết nối**.
2. **Đặt Secret dùng chung trên Cloudflare Dashboard**: Vào Worker `tin-h-mat-b` → **Settings → Variables and secrets** → thêm Secret tên `GEMINI_API_KEY`.

