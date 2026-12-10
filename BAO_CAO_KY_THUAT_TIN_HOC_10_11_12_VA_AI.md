# BÁO CÁO KỸ THUẬT: TÍCH HỢP CHATBOT AI, LẬP TRÌNH PYTHON & ỨNG DỤNG KIẾN THỨC TIN HỌC LỚP 10 – 11 – 12

> **Dự án:** `Hồ Sơ Số 01 — Mâm Cơm Cho Người Chưa Đi`  
> **Website thực tế (Cloudflare Python Worker):** https://tin-h-mat-b.polyester-odometer.workers.dev  
> **Mã nguồn GitHub:** https://github.com/Optionallbull/tin-h  
> **Hướng dẫn phá án chi tiết:** [`WALKTHROUGH.md`](WALKTHROUGH.md)

---

## MỤC LỤC
1. [Tổng quan kiến trúc hệ thống (Client – Python Server – AI)](#1-tổng-quan-kiến-trúc-hệ-thống)
2. [Đã tích hợp Chatbot AI như thế nào?](#2-đã-tích-hợp-chatbot-ai-như-thế-nào)
3. [Đã sử dụng Python như thế nào?](#3-đã-sử-dụng-python-như-thế-nào)
4. [Đã ứng dụng Trí tuệ nhân tạo (AI) vào những đâu trên web?](#4-đã-ứng-dụng-trí-tuệ-nhân-tạo-ai-vào-những-đâu)
5. [Bảng tổng hợp ánh xạ kiến thức Tin học lớp 10, 11, 12 theo Chương trình GDPT 2018](#5-kiến-thức-tin-học-lớp-10-11-12-đã-được-áp-dụng-như-thế-nào)
   - [5.1. Tin học lớp 10](#51-tin-học-lớp-10--biểu-diễn-dữ-liệu-mã-hóa--lập-trình-python-cơ-bản)
   - [5.2. Tin học lớp 11](#52-tin-học-lớp-11--cấu-trúc-dữ-liệu-thuật-toán-csdl-sql--bảo-mật)
   - [5.3. Tin học lớp 12](#53-tin-học-lớp-12--thiết-kế-web-mạng-httpapi-cloud--trí-tuệ-nhân-tạo-ai)
6. [Minh chứng kiểm tra trực tiếp trên web khi bảo vệ trước giáo viên](#6-minh-chứng-kiểm-tra-trực-tiếp-khi-bảo-vệ-trước-giáo-viên)

---

## 1. Tổng quan kiến trúc hệ thống

Trang web được xây dựng theo **kiến trúc 3 tầng chuẩn Client – Server – AI**, không phải trang HTML tĩnh đơn thuần:

```text
┌─────────────────────────────────────────────────────────────────────────┐
│ TẦNG 1: TRÌNH DUYỆT (FRONTEND) — public/                                │
│ • index.html, style.css, game.css : Giao diện Dark Noir & Responsive    │
│ • game.js                         : Điều khiển 3 chặng & 12 minigame    │
│ • art.js                          : Đồ họa Canvas2D (AST, Caesar, Hầm)  │
│ • sound.js + fx.js                : Âm thanh Web Audio 3D & hiệu ứng    │
│ • localStorage                    : Lưu tiến độ chơi & Gemini API Key   │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │ HTTP GET/POST (JSON + Headers)
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ TẦNG 2: MÁY CHỦ PYTHON (CLOUDFLARE PYTHON WORKER) — src/                │
│ • src/entry.py      : 16 API endpoints, trình biên dịch ast.parse(),    │
│                       thuật toán Bubble Sort, Caesar, DSP, Set, AI      │
│ • src/case_data.py  : Kho cốt truyện, 12 câu đố & đáp án mật (không     │
│                       gửi về trình duyệt để chống F12 xem lén)          │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │ REST API (x-goog-api-key) / Fallback
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ TẦNG 3: TRÍ TUỆ NHÂN TẠO (HYBRID AI ENGINE)                             │
│ • Nhánh chính : Google Gemini API (gemini-2.5-flash / flash-lite / 2.0) │
│ • Nhánh dự phòng: Bộ NLP Python thuần (tokenize_vi + TF-IDF + Cosine)   │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Đã tích hợp Chatbot AI như thế nào?

Hệ thống Chatbot AI được thiết kế theo **mô hình Lai 2 tầng (Hybrid LLM + Classical NLP)** nhằm đảm bảo vừa đối thoại tự nhiên như người thật, vừa **không bao giờ sập** kể cả khi chưa nhập API Key hay hết hạn mức mạng:

### 2.1. Luồng xử lý một câu hỏi thẩm vấn (`POST /api/ask`)
1. **Phía trình duyệt (`public/game.js`):** Người chơi chọn 1 trong 4 nhân vật (Bà Lan, Nguyễn Thị Hạnh, Hồ Quốc Anh, Cô Mai), có thể đính kèm một thẻ bằng chứng (như `P0`, `P1`, `PY1`, `PY2`, `A1`, `CL3`...), rồi gửi `POST /api/ask` kèm câu hỏi, danh sách chứng cứ đã thu thập, 6 lượt hội thoại gần nhất (`history`) và header `x-gemini-key` (nếu người dùng đã nhập khóa cá nhân).
2. **Xây dựng System Prompt động (`build_gemini_prompt()` — `src/entry.py:962`):**
   - Máy chủ Python **không** gửi câu hỏi thô cho AI, mà tự động ghép 5 khối ngữ cảnh vào `system_instruction`:
     - **Bối cảnh vụ án** (đêm giỗ thứ 7, 13/04, phòng tầng 2, khe cửa hé 3 ngón tay, loa gõ kính).
     - **Hồ sơ tâm lý & sự thật bí mật** của đúng nhân vật đang bị thẩm vấn (`SUSPECT_PROFILES`).
     - **Danh sách chứng cứ điều tra viên đang nắm** (`clues`) và các cặp dây đỏ đã nối (`links`).
     - **Tình huống đối chất tức thời** (`presented_clue`) khi điều tra viên vừa đập một vật chứng cụ thể lên bàn.
     - **Quy tắc bảo vệ (Guardrails):** bắt buộc trả lời tiếng Việt 2–4 câu giàu cảm xúc, giữ đúng từng con số pháp y (`12 phút 08 giây`, `0907 334 417`, `1,8 tỷ`, `19cm`, `K8`), **tuyệt đối không phá vai**, không nói mình là AI và **không tiết lộ đáp án nếu người chơi chưa đưa đúng bằng chứng**.
3. **Gọi Google Gemini REST API từ máy chủ Python (`call_gemini_api()` — `src/entry.py:1051`):**
   - Gửi trực tiếp yêu cầu `POST` tới endpoint `https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent` với `temperature = 0.72`, `maxOutputTokens = 280` và khóa đặt trong header `x-goog-api-key` (không lộ khóa trên URL).
   - Hỗ trợ cả **2 cách cấp khóa an toàn**:
     - Khóa cá nhân người dùng dán trong `⚙ → Kết nối Gemini AI` (lưu cục bộ tại `localStorage['hs01_gemini_v1']`, **không** lưu lên máy chủ, **không** commit lên GitHub).
     - Hoặc biến môi trường bí mật `GEMINI_API_KEY` đặt trong Cloudflare Worker Secrets (`get_server_gemini_key()` — `src/entry.py:1112`).
4. **Cơ chế tự động dự phòng bằng Python TF-IDF + Cosine (`tfidf_answer_with_xray()` — `src/entry.py:111`):**
   - Nếu không có API Key hoặc Google API trả lỗi mạng/quota, máy chủ lập tức chuyển sang bộ NLP viết 100% bằng Python chuẩn:
     - Chuẩn hóa & bỏ dấu tiếng Việt bằng Unicode NFD (`tokenize_vi()` — `src/entry.py:71`), loại bỏ từ dừng (`STOP_WORDS`).
     - Tính trọng số **IDF** bằng `math.log((1 + N) / (1 + df))` và chuẩn hóa vector đơn vị (`to_unit_vector()` — `src/entry.py:91`).
     - Tính độ tương đồng **Cosine Similarity** giữa vector câu hỏi và ngân hàng lời khai, cộng thưởng `+0.45` nếu bằng chứng đối chất khớp đúng điểm yếu của nghi phạm, từ đó quyết định mức áp lực tâm lý: `calm` (72 BPM) → `defensive` (94 BPM) → `tense` (106 BPM) → `cracking` (136 BPM).
5. **Kiểm tra kết nối trực tiếp (`POST /api/gemini-test`):** Nút *"Kiểm tra kết nối"* trong giao diện gửi thử một yêu cầu xác nhận tới Gemini qua Python Worker và báo rõ mã model đang chạy hoặc lỗi HTTP nếu sai khóa.

---

## 3. Đã sử dụng Python như thế nào?

Python đóng vai trò **bộ não máy chủ toàn diện** chạy trên **Cloudflare Python Workers** (`src/entry.py` ~1.500 dòng và `src/case_data.py` ~1.100 dòng), xử lý **16 API endpoints** và là **trung tâm của chính các câu đố điều tra**:

| Nhóm chức năng Python | Endpoint & Hàm xử lý (`src/entry.py`) | Vai trò thực tế |
|---|---|---|
| **1. Trình biên dịch & Thực thi Python an toàn bằng AST** | `POST /api/python-audit`, `POST /api/python-decode`<br>`safe_compile_ast()` (`:316`), `_eval_ast_node()` (`:214`), `serialize_ast_graph()` (`:329`), `run_ledger_audit()` (`:388`), `check_python_decode()` (`:510`) | Người chơi gõ trực tiếp biểu thức Python trên web. Server dùng thư viện chuẩn `ast.parse()` biên dịch thành cây cú pháp, kiểm duyệt whitelist từng nút cây (tuyệt đối **không dùng `eval()`** để tránh lỗ hổng bảo mật RCE), vẽ lại **đồ thị cây AST**, chạy vòng lặp `for` từng dòng trên 12 bản ghi `SAO_KE` và sinh câu truy vấn **SQL `WHERE`** tương đương. |
| **2. Giải mã hệ cơ số, ASCII & Xử lý xâu** | `POST /api/caesar` → `decode_caesar_cipher()` (`:692`)<br>`POST /api/python-decode` → `check_python_decode()` (`:510`)<br>`POST /api/decrypt` → `decrypt_phone_note()` (`:625`) | Thực thi mật mã Caesar (`chr((ord(ch) - 65 - k) % 26 + 65)`), đổi nhị phân 8-bit → ký tự ASCII (`chr(int(b, 2))`), cắt & đảo ngược chuỗi (`log_ma[::-1]`), lọc ký tự số bằng Regex (`re.sub`). |
| **3. Thuật toán Sắp xếp trực quan** | `POST /api/python-sort` → `bubble_sort_logs()` (`:831`) | Thực thi thuật toán **Sắp xếp nổi bọt Bubble Sort `O(n²)`** trên 5 mốc giờ bị xáo trộn, trả về đầy đủ số phép so sánh (`comparisons`), số lần hoán đổi (`swaps`) và mảng `steps` từng lượt để frontend phát hoạt ảnh. |
| **4. Cấu trúc dữ liệu Tập hợp & Từ điển** | `POST /api/inspect` → `check_hotspot()` (`:380`)<br>`POST /api/cellar` → `check_cellar_spot()` (`:814`)<br>`POST /api/timeline` → `check_timeline_lies()` (`:600`)<br>`POST /api/reconstruct` → `reconstruct_message()` (`:580`)<br>`POST /api/connect` → `check_connection()` (`:639`)<br>`POST /api/solve` → `evaluate_verdict()` (`:663`) | Tra cứu vật chứng O(1) bằng `dict`; kiểm tra thứ tự mảnh tin nhắn bằng `list`; đối chiếu mốc nói dối bằng phép bằng & hiệu tập hợp (`set ==`, `set -`); nối dây đỏ không phân biệt thứ tự bằng `frozenset`; chấm phiếu phá án bằng giao tập hợp (`&`). |
| **5. Toán học số hóa & Xử lý tín hiệu (DSP)** | `POST /api/audio-tune` → `verify_audio_filter()` (`:735`) | Mô hình hóa độ suy hao bộ lọc tần số Bandpass (`820 Hz`) & khử nhiễu (`75%`) bằng hàm mũ Gaussian `math.exp()` và tính tỷ số tín hiệu trên nhiễu **SNR (dB)**. |
| **6. Bảo mật & Ghi nhật ký minh chứng (Trace)** | `read_json_body()` (`:1131`), `reply()` (`:1120`) | Giới hạn dung lượng payload `16KB` (HTTP `413`), kiểm tra định dạng JSON/HTTP Method (`400/404/405`), giữ kín mã PIN `1404` ở server, và đính kèm `python_trace` trong mọi phản hồi để hiển thị trực tiếp trong modal **`⚙ → Mở Đề bài & Trace`** và xuất ra file `.JSON`. |

---

## 4. Đã ứng dụng Trí tuệ nhân tạo (AI) vào những đâu?

AI không chỉ gắn vào một khung chat cho có, mà được ứng dụng sâu vào **5 tính năng cốt lõi**:

1. **Chatbot Thẩm Vấn Đa Nhân Cách (4 Nghi Phạm — `POST /api/ask`):** Mỗi nhân vật có System Prompt, tính cách, ký ức, lời nói dối và điểm yếu tâm lý riêng biệt; phản ứng thay đổi theo đúng các chứng cứ người chơi đã mở khóa.
2. **Cơ chế Chấm Áp Lực Tâm Lý & Máy Đo Nhịp Tim Polygraph + `⚡ PHẢN BÁC!` (`detect_contradiction()` — `src/entry.py:894`):** Kết hợp trạng thái tâm lý từ AI (`calm / defensive / tense / cracking`) với bộ phát hiện mâu thuẫn để kích hoạt nút **`⚡ PHẢN BÁC!`** kiểu *Ace Attorney Noir*, đồng bộ nhịp tim ECG (`72 → 136 BPM`) và âm thanh nhịp tim Web Audio.
3. **Trợ Lý Pháp Y AI theo Tiến Độ Thật (`POST /api/hint` — `python_rule_hint()` `src/entry.py:920`):** Đọc chính xác trạng thái tiến độ 12 minigame hiện tại của người chơi, đưa ra đúng 1 gợi ý ngắn (2 câu) qua Gemini AI (hoặc hệ luật `if/elif` dự phòng) mà **không spoil đáp án**.
4. **Kính hiển vi Giải thích AI (`🔍 AI X-Ray` — Explainable AI):** Tính năng đặc biệt giúp **minh bạch hóa cách AI suy luận** ngay trong phòng thẩm vấn — hiển thị rõ các từ khóa tiếng Việt vừa tách (`tokenize_vi`), thanh điểm **Cosine Similarity**, số chiều vector IDF (nhánh NLP Python) hoặc số ký tự System Prompt + danh sách chứng cứ & guardrails (nhánh Gemini AI).
5. **Trình tạo nội dung & Mỹ thuật kết hợp có kiểm soát:** Dùng mô hình AI tạo sinh chọn lọc các bức ảnh hiện trường / chân dung dark noir đúng ngữ cảnh, kết hợp chủ đạo với đồ họa **JavaScript Canvas2D** (đèn pin hầm kho, vòng xoay Caesar, đồ thị AST, dao động ký âm thanh, bảng dây đỏ, bình minh `05:30`) và **Web Audio API** tự tổng hợp.

---

## 5. Kiến thức Tin học lớp 10, 11, 12 đã được áp dụng như thế nào?

Dự án bao phủ trọn vẹn mạch kiến thức **Tin học THPT (Chương trình GDPT 2018)** xuyên suốt cả 3 khối lớp:

### 5.1. Tin học lớp 10 — Biểu diễn dữ liệu, Mã hóa & Lập trình Python cơ bản
| Chủ đề SGK Tin học 10 | Áp dụng thực tế trong dự án | Vị trí mã nguồn |
|---|---|---|
| **Biểu diễn thông tin, hệ nhị phân & bảng mã ASCII** | Đổi 2 byte nhị phân 8-bit (`01001011`, `00111000`) sang số thập phân bằng `int(b, 2)` và ký tự ASCII bằng `chr()` để giải ra mã độc dược `K8`. | `src/entry.py:510` (`check_python_decode`), Tab 02 |
| **Mã hóa cổ điển (ASCII `ord`/`chr` & phép chia lấy dư `%`)** | Vòng xoay mật mã Caesar dịch ngược `k = 3` bằng công thức `chr((ord(ch) - 65 - k) % 26 + 65)` giải dòng chữ sáp đỏ `FXD KDP WDQJ WUHW` → `CUA HAM TANG TRET`. | `src/entry.py:692` (`decode_caesar_cipher`), Tab 01 |
| **Xâu ký tự (String) & Cắt lát (Slicing)** | Cắt xâu `log_ma[5:9]` và đảo ngược bước `-1` (`[::-1]`) để tìm tài khoản `HANH` và mã PIN `1404`; làm sạch chuỗi bằng `re.sub` và `str.isdigit()`. | `src/entry.py:510`, `src/entry.py:625` |
| **Biến, kiểu dữ liệu, cấu trúc rẽ nhánh (`if/elif/else`) & vòng lặp (`for`)** | Duyệt 12 bản ghi `SAO_KE` với `for gd in SAO_KE:` và lọc điều kiện `if ... and ...`, hệ luật gợi ý `python_rule_hint()`. | `src/entry.py:388`, `src/entry.py:920` |
| **Kiểu danh sách (`list`) & Thiết kế hàm (`def`)** | So khớp thứ tự mảng 3 mảnh tin nhắn vỡ Simulacra (`["A", "B", "C"]`); tổ chức toàn bộ logic thành các hàm độc lập, tái sử dụng cao. | `src/entry.py:580` (`reconstruct_message`) |
| **Thiết kế đồ họa & Đa phương tiện số** | Vẽ tương tác bằng tọa độ, hình học, gradient trên Canvas2D (`public/art.js`) và số hóa sóng âm / tổng hợp tần số bằng Web Audio API (`public/sound.js`). | `public/art.js`, `public/sound.js` |

### 5.2. Tin học lớp 11 — Cấu trúc dữ liệu, Thuật toán, CSDL (SQL) & Bảo mật
| Chủ đề SGK Tin học 11 | Áp dụng thực tế trong dự án | Vị trí mã nguồn |
|---|---|---|
| **Thuật toán Sắp xếp & Đánh giá độ phức tạp** | Cài đặt **Sắp xếp nổi bọt (`Bubble Sort`)** độ phức tạp `O(n²)` với 2 vòng lặp lồng nhau và hoán đổi tuple `arr[j], arr[j+1] = arr[j+1], arr[j]`, ghi nhận từng lượt so sánh & hoán đổi để minh họa trực quan. | `src/entry.py:831` (`bubble_sort_logs`), Tab 02 |
| **Cấu trúc dữ liệu Từ điển (`dict`) & Tìm kiếm tra cứu `O(1)`** | Xây bảng băm `DOC_MAP`, `HOTSPOT_MAP`, `CELLAR_SPOTS` cho phép tra cứu tài liệu/vật chứng trong thời gian hằng số `O(1)`. | `src/entry.py:45-50`, `:380`, `:814` |
| **Tập hợp (`set`, `frozenset`) & Các phép toán tập hợp** | Đối chiếu 2 mốc Camera nói dối bằng so sánh tập hợp (`==`) và hiệu tập hợp (`-`); nối dây đỏ không phân biệt thứ tự bằng `frozenset`; chấm phiếu phá án bằng giao tập hợp (`&`). | `src/entry.py:600`, `:639`, `:663` |
| **Cơ sở dữ liệu quan hệ & Ngôn ngữ truy vấn SQL** | Mô hình hóa bảng giao dịch `SAO_KE` gồm khóa chính `ma_gd` và các thuộc tính; tự động sinh câu truy vấn tương đương `SELECT SUM(so_tien) FROM SAO_KE WHERE nguoi_nhan = 'Gia Hưng' AND co_phieu_nhap_kho = FALSE;`. | `src/entry.py:388` (`run_ledger_audit`), Tab 02 |
| **Cây cú pháp (Tree / AST) & Đệ quy** | Phân tích biểu thức người dùng bằng `ast.parse()` và duyệt đệ quy từng nút cây cú pháp (`_eval_ast_node()`), đồng thời tuần tự hóa thành đồ thị cây trực quan (`serialize_ast_graph()`). | `src/entry.py:214-379` |
| **An toàn, bảo mật thông tin & Phòng chống tấn công mã độc** | Tuyệt đối không dùng `eval()`/`exec()` (chống Code Injection); giới hạn dung lượng thân JSON `16KB` (chống quá tải bộ nhớ); giữ bí mật đáp án phía máy chủ (chống F12). | `src/entry.py:214`, `:1131`, `src/case_data.py` |

### 5.3. Tin học lớp 12 — Thiết kế Web, Mạng HTTP/API, Cloud & Trí tuệ nhân tạo (AI)
| Chủ đề SGK Tin học 12 | Áp dụng thực tế trong dự án | Vị trí mã nguồn |
|---|---|---|
| **Thiết kế trang web (HTML5, CSS3, Responsive, DOM & JS)** | Sử dụng thẻ ngữ nghĩa HTML5 (`header`, `main`, `section`, `article`, `aside`, `dialog`), CSS Grid/Flexbox, biến CSS, giao diện Dark Noir thích ứng cả máy tính & cảm ứng điện thoại (`pointerType === 'touch'`). | `public/index.html`, `public/style.css`, `public/game.css`, `public/game.js` |
| **Mạng máy tính, Giao thức HTTP & REST API (Client–Server)** | Thiết kế 16 endpoint REST chuẩn (`GET /api/case`, 15 `POST /api/...`), trao đổi dữ liệu JSON UTF-8, phân biệt chuẩn mã trạng thái HTTP (`200`, `400`, `404`, `405`, `413`), header `content-type`, `cache-control: no-store`, `x-goog-api-key`. | `src/entry.py:1120-1495`, `public/game.js:140` (`apiRequest`) |
| **Lưu trữ phía trình duyệt & Triển khai Điện toán đám mây (Cloud Serverless + CI/CD)** | Lưu trạng thái cục bộ bằng Web Storage (`localStorage`); triển khai serverless trên **Cloudflare Workers** (`wrangler.jsonc`); tự động kiểm chứng toàn vẹn tệp tĩnh bằng **SHA-256** qua **GitHub Actions** (`.github/workflows/verify-cloudflare.yml`). | `wrangler.jsonc`, `.github/workflows/verify-cloudflare.yml` |
| **Trí tuệ nhân tạo (AI) & Học máy / Xử lý ngôn ngữ tự nhiên (NLP)** | Ứng dụng Mô hình ngôn ngữ lớn (**LLM — Google Gemini**) với kỹ thuật **Prompt Engineering** & kiểm soát ảo giác (Guardrails); xây dựng thuật toán biểu diễn văn bản **TF-IDF + độ tương đồng Cosine** trong không gian vector; trực quan hóa **Explainable AI (`🔍 AI X-Ray`)**. | `src/entry.py:71-195`, `:962-1110`, Tab 05 |
| **Ứng xử nhân văn, Đạo đức & Bản quyền số trong kỷ nguyên AI** | Ghi chú minh bạch tình tiết hư cấu phục vụ học tập; bảo vệ quyền riêng tư khóa API cá nhân (không lưu trên server/GitHub); có nút tắt nhanh Jumpscare tôn trọng trải nghiệm người xem nhạy cảm. | `public/index.html` (`#settingsModal`, `#geminiModal`, `footer`) |

---

## 6. Minh chứng kiểm tra trực tiếp khi bảo vệ trước giáo viên

Để chứng minh ngay trên lớp rằng **Python và AI đều đang chạy thật 100%** (không phải giả lập tĩnh):
1. Mở nút **`⚙`** góc phải trên → bấm **`Mở Đề bài & Trace`**:
   - Cho cô xem **Sơ đồ kiến trúc 3 tầng** và **Bảng ánh xạ 12 chủ đề SGK Tin học**.
   - Bấm **`Tải Báo Cáo Bảo Vệ (.JSON)`** để xuất file nhật ký có dấu thời gian của từng hàm Python vừa thực thi trên máy chủ Cloudflare Worker (`decode_caesar_cipher`, `safe_compile_ast`, `bubble_sort_logs`, `verify_audio_filter`, `tfidf_answer_with_xray`...).
2. Thử gõ mã độc giả định **`import os`** vào ô code Python ở Tab 02 → máy chủ lập tức trả về lỗi biên dịch an toàn từ `ast.parse()`, chứng minh khả năng phòng chống lỗ hổng `eval()`.
3. Vào Tab 05, bật nút **`🔍 AI X-Ray`** và gửi một câu hỏi bất kỳ → hiện ngay mảng `tokenize_vi()`, thanh điểm **Cosine Similarity** hoặc độ dài **System Prompt Gemini** theo thời gian thực.
