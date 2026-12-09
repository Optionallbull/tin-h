# Hồ Sơ 01: Mâm Cơm Giỗ Cuối Cùng

Trò chơi phá án tiếng Việt chạy trên **Cloudflare Python Workers**, kết hợp:
- **Kiến thức Python lớp 10–11** (`dict`, `list`, `set`/`frozenset`, `def`, `for`, `if/elif`) cho toàn bộ luật chơi trên máy chủ.
- **Chatbot AI Google Gemini** đóng vai 4 nghi phạm tại phòng hỏi cung (có hỗ trợ nhập **Gemini API Key** ngay trên web hoặc cấu hình bí mật Worker, kèm chế độ dự phòng **Python TF-IDF** khi chưa có khóa).
- **100% tranh vẽ cọ bằng JavaScript Canvas2D** (không ảnh AI diffusion, không ảnh chụp rời, không SVG tranh).

---

## Bảng trả lời nhanh câu hỏi vấn đáp (Tin học lớp 10–11)

| Giáo viên hỏi | Trả lời ngắn gọn & chính xác |
|---|---|
| **Thông tin vụ án, đáp án và mã PIN lưu ở đâu?** | Lưu hoàn toàn trên máy chủ Python tại [`src/case_data.py`](src/case_data.py). Đường dẫn `GET /api/case` chỉ gửi tài liệu công khai, **không** gửi đáp án phá án hay mã PIN `1404` xuống trình duyệt. |
| **Tiến độ chơi và Gemini API Key lưu ở đâu?** | Lưu cục bộ trong trình duyệt của người chơi bằng `localStorage` (`hs01_progress_v2` và `hs01_gemini_v1` trong [`public/game.js`](public/game.js)). Khóa API **không** lưu trên server và **không** commit lên GitHub. |
| **Kiến thức Python lớp 10–11 thể hiện ở đâu?** | Trong [`src/entry.py`](src/entry.py): dùng `frozenset` & vòng lặp `for` kiểm tra cặp Dây Đỏ (`check_connection`), xử lý chuỗi kiểm tra mã PIN (`decrypt_phone_note`), câu lệnh `if/elif` & giao tập hợp `&` chấm phá án (`evaluate_verdict`), cùng thuật toán TF-IDF + cosin bằng thư viện chuẩn Python (`math`, `re`, `unicodedata`, `collections`). |
| **AI Gemini được tích hợp thế nào?** | Hàm `build_gemini_prompt()` trong [`src/entry.py`](src/entry.py) ghép tính cách nghi phạm, sự thật bí mật, luật không tự thú sớm và các chứng cứ người chơi đang nắm thành một System Prompt tiếng Việt chặt chẽ, rồi `call_gemini_api()` gọi Google Gemini REST API qua `workers.fetch` với header `x-goog-api-key`. |
| **Nếu không có Gemini API Key thì web có chạy không?** | Có. Nếu không có khóa hoặc hết hạn mức, `src/entry.py` tự động chuyển sang bộ trả lời dự phòng `tfidf_answer()` viết bằng Python thuần và hiển thị nhãn `Python TF-IDF`. |
| **Muốn chỉnh sửa cốt truyện hoặc giao diện thì sửa tệp nào?** | Sửa tài liệu/nhân vật/đáp án: [`src/case_data.py`](src/case_data.py). Sửa logic & prompt AI: [`src/entry.py`](src/entry.py). Sửa bố cục & màu sắc: [`public/index.html`](public/index.html), [`public/style.css`](public/style.css), [`public/game.css`](public/game.css). Sửa tranh vẽ cọ Canvas2D: [`public/art.js`](public/art.js). |

---

## Cấu trúc thư mục

- [`src/case_data.py`](src/case_data.py) — Cốt truyện 6 tài liệu (`S1`–`S6`), điện thoại hiện trường (Zalo, cuộc gọi, ghi chú khóa PIN `1404`), 3 cặp dây đỏ, hồ sơ tâm lý 4 nghi phạm và dữ liệu TF-IDF.
- [`src/entry.py`](src/entry.py) — Cloudflare Python Worker (`GET /api/case`, `POST /api/connect`, `POST /api/decrypt`, `POST /api/ask`, `POST /api/gemini-test`, `POST /api/solve`).
- [`public/art.js`](public/art.js) — Động cơ 5 loại cọ Canvas2D vẽ tranh bìa 16:9 có mưa động, 4 ảnh hiện trường/pháp y, 4 chân dung chiaroscuro, con dấu sáp đỏ, bảng bần dây đỏ và vân cọ UI.
- [`public/index.html`](public/index.html), [`public/style.css`](public/style.css), [`public/game.css`](public/game.css), [`public/game.js`](public/game.js) — Bàn điều tra 4 tab (Kho Hồ Sơ · Điện Thoại · Bảng Dây Đỏ · Hỏi Cung AI & Phá Án).
- [`wrangler.jsonc`](wrangler.jsonc) — Cấu hình Cloudflare Python Worker phục vụ tài nguyên tĩnh `./public` và ưu tiên chạy Python cho `/api/*`.

---

## Cách cấu hình Gemini API Key

Có **2 cách** (đều an toàn, không bao giờ đưa khóa vào mã nguồn):
1. **Nhập trực tiếp trên web**: Bấm nút **Kết nối Gemini AI** trên thanh trên cùng → dán khóa từ Google AI Studio → bấm **Kiểm tra kết nối**. Khóa chỉ lưu trong `localStorage` của trình duyệt đó.
2. **Đặt Secret trên Cloudflare Worker (tùy chọn cho cả lớp dùng chung)**:
   ```bash
   npx wrangler secret put GEMINI_API_KEY
   ```
   Khi đã đặt secret này, mọi người truy cập web đều hỏi cung được bằng Gemini AI ngay mà không cần tự nhập khóa.
