"""Dữ liệu vụ án 'Hồ sơ 01: Mâm Cơm Giỗ Cuối Cùng' (Tin học lớp 10-11).

Cấu trúc dữ liệu sử dụng toàn bộ kiểu cơ bản của Python:
- dict (từ điển): lưu hồ sơ vụ án, tài liệu, nghi phạm, cấu hình lời khai.
- list (danh sách): lưu mốc thời gian, câu hỏi mẫu, đoạn tin nhắn điện thoại.
- set / frozenset (tập hợp): kiểm tra cặp dây đỏ mâu thuẫn và bằng chứng phá án.
"""

CASE_META = {
    "code": "HS-01 · TÂN AN HÒA",
    "title": "Mâm Cơm Giỗ Cuối Cùng",
    "subtitle": "Ông Hồ Văn Phúc, 68 tuổi, qua đời trong phòng ngủ sau bữa giỗ tối 13/04. Người nhà nói nhồi máu. Thượng úy Khoa chưa ký.",
    "location": "Nhà số 14, hẻm Tân An Hòa · Đêm Chủ nhật 13/04",
    "lead_officer": "Thượng úy Nguyễn Đăng Khoa",
    "hook": (
        "Sáng thứ Hai 14/04 lúc 09:00, ông Phúc có hẹn công chứng bản di chúc mới "
        "tước quyền điều hành đại lý vật liệu Phúc Thịnh. Nhưng 22:15 đêm Chủ nhật, "
        "ông không còn tỉnh lại nữa."
    ),
    "pin_hint": "Mật mã 4 chữ số là ngày/tháng (DDMM) của buổi hẹn quan trọng nhất mà ông Phúc ghi trong di chúc và cuộc gọi luật sư.",
}

# 6 tài liệu vật lý gọn, sắc nét, mỗi tờ đều có chi tiết mấu chốt.
DOCUMENTS = [
    {
        "id": "S1",
        "code": "TL-01 · PHÁP Y",
        "category": "phap-y",
        "category_label": "Hiện trường & Pháp y",
        "title": "Biên bản khám nghiệm & Giám định pháp y",
        "date": "14/04 · 01:20",
        "stamp": "KHÔNG PHẢI NHỒI MÁU",
        "art": "scene",
        "summary": "Không có dấu hiệu nhồi máu cơ tim. Trong dạ dày và dưới gầm giường đều phát hiện viên thuốc mã K8 không thuộc toa gốc.",
        "highlights": [
            "Tử vong khoảng 21:30–22:00 đêm 13/04; cửa phòng khép hờ, không có dấu vết cạy phá.",
            "Hộp chia thuốc 7 ngày trên tủ đầu giường: ngăn Chủ Nhật (CN) đã trống; tách trà gừng còn nửa ly.",
            "Vật chứng V2 dưới gầm giường: 01 viên nén màu trắng ngà khắc mã K8 bị rơi khi thao tác vội.",
            "Xét nghiệm độc chất: nồng độ hoạt chất hạ áp cực mạnh tương ứng viên K8 — hoàn toàn không có trong toa tim mạch của nạn nhân."
        ],
        "body": (
            "Thi thể ông Hồ Văn Phúc (68 tuổi) được phát hiện trên giường ngủ tầng 2 lúc 22:15. "
            "Bác sĩ trực ban đầu ghi nhận nghi nhồi máu cơ tim theo lời gia đình, tuy nhiên Thượng úy Khoa "
            "yêu cầu niêm phong hộp thuốc vì phát hiện một viên nén lạ (V2, khắc mã K8) rơi sát chân giường.\n\n"
            "Kết luận giám định nhanh bác bỏ nhồi máu cơ tim: nạn nhân uống phải viên K8 gây tụt huyết áp cấp "
            "và trụy mạch sau 25–40 phút. Viên thuốc bị tráo thẳng vào ngăn Chủ Nhật (CN) của hộp chia thuốc."
        ),
    },
    {
        "id": "S2",
        "code": "TL-02 · Y TẾ",
        "category": "y-te",
        "category_label": "Toa thuốc & Hóa đơn",
        "title": "Toa thuốc gốc & Hóa đơn nhà thuốc tư nhân",
        "date": "03/04 · 19:40",
        "stamp": "HÓA ĐƠN GIA HƯNG",
        "art": "pills",
        "summary": "Toa tim mạch gốc chỉ có viên H5. Nhưng ngày 03/04 có hóa đơn mua viên K8 xuất tên Công ty TNHH Gia Hưng.",
        "highlights": [
            "Toa bệnh viện ngày 28/03: chỉ kê viên H5 (trắng tròn, 1 viên/tối), không kê K8.",
            "Ảnh Zalo chị Mai chụp lúc 08:12 sáng 13/04 cho thấy cả 7 ngăn hộp thuốc vẫn đầy đủ viên H5.",
            "Hóa đơn nhà thuốc Minh Tâm ngày 03/04: mua 01 vỉ thuốc mã K8 (đóng gói ghi chú 'thực phẩm bổ trợ') thanh toán tiền mặt.",
            "Thông tin xuất hóa đơn VAT: Công ty TNHH Gia Hưng — người đại diện pháp luật: Nguyễn Thị Hạnh."
        ],
        "body": (
            "Đối chiếu toa khám định kỳ của ông Phúc với hộp chia thuốc tại hiện trường cho thấy "
            "toàn bộ ngăn từ Thứ Hai đến Thứ Bảy đều là viên H5. Việc tráo viên K8 vào ngăn Chủ Nhật "
            "chỉ có thể diễn ra trong khoảng 08:13 đến 21:30 ngày 13/04.\n\n"
            "Truy xuất lô thuốc K8 tại các nhà thuốc quanh khu vực Tân An Hòa dẫn tới hóa đơn ngày 03/04 "
            "của nhà thuốc Minh Tâm. Người mua yêu cầu ghi nhãn mơ hồ nhưng vẫn lấy hóa đơn khấu trừ đứng tên "
            "Công ty TNHH Gia Hưng do bà Nguyễn Thị Hạnh (vợ con trai cả Quốc Anh) làm chủ."
        ),
    },
    {
        "id": "S3",
        "code": "TL-03 · CAMERA",
        "category": "camera",
        "category_label": "Trích xuất Camera",
        "title": "Nhật ký Camera hành lang tầng 2 & đầu ngõ",
        "date": "13/04 · 14:00–22:00",
        "stamp": "MÂU THUẪN THỜI GIAN",
        "art": "cctv",
        "summary": "Chị Lan ở trong phòng ông Phúc 12 phút 08 giây (gấp 4 lần lời khai). Xe Quốc Anh vẫn đậu đầu ngõ lúc 21:46–21:53.",
        "highlights": [
            "CAM-02 Hành lang tầng 2 · 14:04–14:16: Trương Thị Lan (áo bà ba xanh) vào phòng 12 phút 08 giây khi ông Phúc đang tiếp khách dưới nhà.",
            "CAM-02 Hành lang tầng 2 · 16:48–16:51: Hồ Quốc Anh (áo sơ mi trắng) vào phòng 3 phút 12 giây, cầm tập hợp đồng ra.",
            "CAM-02 Hành lang tầng 2 · 19:30–19:31: Hồ Thị Mai (áo đỏ) ghé đặt ấm trà gừng, ở trong đúng 38 giây.",
            "CAM-04 Đầu ngõ nhà bà Sáu · 21:46–21:53: Xe ô tô biển số 51G-448.12 của Quốc Anh dừng tắt đèn cách cổng 30m, dù anh nhắn nhóm đã 'về tới nhà' (cách 18km) từ 21:35."
        ],
        "body": (
            "Hệ thống camera hành lang tầng 2 chỉ ghi nhận 3 người bước vào phòng ngủ ông Phúc "
            "trong suốt ngày 13/04 sau thời điểm 08:12. Không có bất kỳ người lạ nào tiếp cận.\n\n"
            "Đáng chú ý nhất là hai khoảng thời gian bất thường: (1) chị Lan ở lại phòng trống tới 12 phút 08 giây "
            "vào đầu giờ chiều, và (2) xe của Quốc Anh vẫn đậu lặng lẽ ở đầu ngõ vào đúng khung giờ ông Phúc lên cơn nguy kịch."
        ),
    },
    {
        "id": "S4",
        "code": "TL-04 · PHÁP LÝ",
        "category": "phap-ly",
        "category_label": "Di chúc & Tài chính",
        "title": "Dự thảo Di chúc mới & Sao kê Đại lý Phúc Thịnh",
        "date": "21/03 – 13/04",
        "stamp": "CÔNG CHỨNG 09:00 · 14/04",
        "art": "will",
        "summary": "Sáng 14/04 ông Phúc sẽ ký di chúc tước đại lý của Quốc Anh vì 9 khoản chuyển 1,8 tỷ sang Công ty Gia Hưng không có phiếu nhập kho.",
        "highlights": [
            "Hẹn công chứng di chúc mới: 09:00 sáng Thứ Hai 14/04 tại Văn phòng Công chứng Tân An.",
            "Điều 1 [THAY ĐỔI]: Thu hồi quyền điều hành Đại lý Phúc Thịnh của Hồ Quốc Anh.",
            "Điều 2 & 4: Chia 40% cổ phần đại lý cho con gái Hồ Thị Mai; tặng riêng 200 triệu cho chị Trương Thị Lan.",
            "Sao kê đại lý: Quốc Anh đã duyệt 9 lệnh chuyển tiền (mỗi lệnh 200 triệu = 1,8 tỷ đồng) sang Công ty TNHH Gia Hưng nhưng kho không có hàng nhập."
        ],
        "body": (
            "Theo di chúc cũ lập năm 2021, toàn bộ Đại lý vật liệu Phúc Thịnh trị giá hơn 14 tỷ đồng "
            "thuộc về con trai cả Hồ Quốc Anh. Tuy nhiên cuối tháng 3, ông Phúc tự soát sổ và phát hiện "
            "9 khoản chuyển 1,8 tỷ đồng sang Công ty TNHH Gia Hưng của con dâu Nguyễn Thị Hạnh không có chứng từ nhập hàng.\n\n"
            "Ông lập dự thảo di chúc mới và ấn định ký công chứng lúc 09:00 sáng 14/04. "
            "Nếu ông Phúc qua đời trước thời điểm đó, bản di chúc cũ năm 2021 vẫn còn nguyên hiệu lực."
        ),
    },
    {
        "id": "S5",
        "code": "TL-05 · LỜI KHAI",
        "category": "loi-khai",
        "category_label": "Lời khai ban đầu",
        "title": "Trích lục biên bản lời khai 4 người liên quan",
        "date": "14/04 · 02:30",
        "stamp": "ĐỐI CHIẾU SƠ BỘ",
        "art": "scene",
        "summary": "Mỗi người khai một vẻ. Đặc biệt: số điện thoại bà Hạnh ghi trong biên bản là 0907 334 417.",
        "highlights": [
            "Trương Thị Lan: 'Tôi chỉ lên dọn gối khoảng hai ba phút rồi xuống phụ bếp ngay, không hề đụng hộp thuốc.'",
            "Hồ Quốc Anh: 'Chiều tôi lấy tập hợp đồng mất vài phút. Tối ăn giỗ xong tôi lái thẳng về nhà lúc 21:00, 21:35 đã nhắn nhóm báo về tới nơi.'",
            "Nguyễn Thị Hạnh (SĐT: 0907 334 417): 'Tôi hoàn toàn không biết ba định đổi di chúc, và chưa từng nhắn tin riêng hay nhờ vả gì chị Lan.'",
            "Hồ Thị Mai: 'Sáng tôi chụp ảnh hộp thuốc gửi nhóm cho yên tâm. Tối 19:30 tôi mang ly trà gừng lên chưa tới một phút rồi ra ngay.'"
        ],
        "body": (
            "Cả bốn lời khai được lấy độc lập ngay trong đêm 13 rạng sáng 14/04 trước khi công bố kết quả giám định K8 "
            "và dữ liệu trích xuất từ điện thoại.\n\n"
            "Lưu ý của Thượng úy Khoa: Hãy đối chiếu từng mốc thời gian trong biên bản này với Camera (TL-03) "
            "và kiểm tra kỹ số điện thoại 0907 334 417 trong mục Điện thoại hiện trường."
        ),
    },
    {
        "id": "S6",
        "code": "TL-06 · KỸ THUẬT SỐ",
        "category": "camera",
        "category_label": "Nhật ký Email văn phòng",
        "title": "Lịch sử truy cập Email luật sư ngày 02/04",
        "date": "02/04 · 14:10",
        "stamp": "MỞ TRỘM DỰ THẢO",
        "art": "will",
        "summary": "Email dự thảo di chúc bị mở lúc 14:10 ngày 02/04 trên máy văn phòng đại lý — lúc Quốc Anh đang ở công trình Long Thành.",
        "highlights": [
            "14:02 ngày 02/04: Luật sư Minh gửi email đính kèm bản Dự thảo Di chúc và lịch công chứng '09:00 ngày 14/04' vào máy tính văn phòng ông Phúc.",
            "14:10 ngày 02/04: Email bị mở và tải tệp PDF từ địa chỉ IP văn phòng đại lý, sau đó đánh dấu lại thành 'Chưa đọc'.",
            "Xác minh định vị: Từ 11:00 đến 17:30 ngày 02/04, Hồ Quốc Anh đang họp giao hàng tại công trình Long Thành (cách 42km).",
            "Sổ ra vào văn phòng: Chỉ có Nguyễn Thị Hạnh ghé văn phòng đại lý ký chứng từ Gia Hưng từ 13:50 đến 14:25."
        ],
        "body": (
            "Ai là người đầu tiên biết ông Phúc sắp tước đại lý và biết chính xác lịch hẹn công chứng 09:00 ngày 14/04? "
            "Nhật ký máy chủ cho thấy email của luật sư đã bị đọc trộm chỉ 8 phút sau khi gửi, "
            "ngay trong khung giờ bà Nguyễn Thị Hạnh ở một mình tại bàn làm việc của ông Phúc.\n\n"
            "Chỉ 22 phút sau khi đóng email (14:32 ngày 02/04), một tin nhắn khẩn đã được gửi đi — "
            "nhưng nội dung đang bị khóa trong Ghi chú bảo mật trên điện thoại."
        ),
    },
]

# Dữ liệu Điện thoại hiện trường (phong cách Simulacra gọn gàng: 3 ứng dụng)
PHONE_DATA = {
    "owner": "Thiết bị thu giữ · Tổ điều tra số",
    "status": "Tín hiệu yếu · Đã khôi phục 84% bộ nhớ",
    "chats": [
        {
            "thread": "Nhóm Zalo · Nhà Ông Phúc",
            "tag": "NHÓM GIA ĐÌNH",
            "messages": [
                {"from": "Mai", "time": "08:12", "text": "Con vừa chia đủ thuốc H5 cho ba cả tuần tới CN rồi nha, gửi ảnh để cả nhà yên tâm.", "clue": "Hộp thuốc còn đủ viên H5 lúc 08:12."},
                {"from": "Quốc Anh", "time": "21:35", "text": "Vợ chồng anh về tới nhà bên quận 7 rồi nhé, trời mưa quá.", "anomaly": "Lúc 21:46 camera đầu ngõ vẫn quay thấy xe Quốc Anh đậu cách cổng 30m!"},
                {"from": "Chị Lan", "time": "22:16", "text": "Cậu Anh cô Mai ơi quay lại gấp!! Ông chủ nằm bất động trên giường rồi!!", "clue": "Thời điểm phát hiện thi thể."},
            ],
        },
        {
            "thread": "0907 334 417 ↔ Chị Lan",
            "tag": "TIN NHẮN BỊ XÓA · KHÔI PHỤC",
            "corrupted": True,
            "messages": [
                {"from": "0907 334 417", "time": "12/04 · 20:14", "text": "Tiền mổ tim cho thằng cu nhà chị em đã đặt cọc 80 triệu rồi. Em không để cháu chị thiếu đâu."},
                {"from": "Chị Lan", "time": "12/04 · 20:17", "text": "Tôi mang ơn cô cả đời… nhưng viên thuốc kia có hại ông chủ không cô?"},
                {"from": "0907 334 417", "time": "12/04 · 20:19", "text": "Chỉ là thuốc ngủ mạnh cho ba mệt đỡ đi công chứng thứ Hai thôi. Chiều giỗ chị lên phòng đổi đúng viên ngăn CN, xong việc em chuyển nốt phần còn lại.", "anomaly": "Số 0907 334 417 chính là số điện thoại bà Nguyễn Thị Hạnh khai trong TL-05!"},
                {"from": "0907 334 417", "time": "13/04 · 14:18", "text": "[ĐÃ THU HỒI] Xong chưa? Nhớ xóa hết tin nhắn này đi."},
            ],
        },
    ],
    "calls": [
        {"name": "Luật sư Trần Minh", "number": "0912 880 104", "time": "13/04 · 18:20", "duration": "02:14 · Cuộc gọi đến", "note": "Nhắc ông Phúc giữ sức khỏe, đúng 09:00 sáng 14/04 qua ký công chứng di chúc mới."},
        {"name": "Quốc Anh (Con cả)", "number": "0903 771 209", "time": "13/04 · 21:48", "duration": "00:22 · Gọi cho 0907 334 417", "note": "Trạm phát sóng xác nhận cuộc gọi phát đi ngay tại đầu ngõ Tân An Hòa, không phải Quận 7!"},
        {"name": "Cấp cứu 115", "number": "115", "time": "13/04 · 22:18", "duration": "01:05 · Cuộc gọi đi", "note": "Chị Lan gọi bằng máy bàn phòng khách."},
    ],
    "locked_note": {
        "id": "P1",
        "title": "Bản sao lưu tin nhắn đã xóa · 02/04",
        "locked_preview": "Tệp bị khóa bằng mã PIN 4 chữ số (DDMM — ngày công chứng di chúc mới của ông Phúc).",
        "pin_length": 4,
    },
}

# Bí mật chỉ nằm trên server Python — KHÔNG gửi trong /api/case!
PHONE_PIN_SECRET = "1404"
UNLOCKED_NOTE_P1 = {
    "id": "P1",
    "code": "DT-01 · GIẢI MÃ PIN 1404",
    "title": "Tin nhắn mật ngày 02/04 (Hạnh → Quốc Anh)",
    "date": "02/04 · 14:32",
    "stamp": "BẰNG CHỨNG CHỦ MƯU",
    "summary": "22 phút sau khi đọc trộm email luật sư, chính Hạnh nhắn cho Quốc Anh vạch kế hoạch trước hạn 14/04.",
    "content": [
        {"from": "Hạnh (0907 334 417)", "time": "14:32", "text": "Đại lý ba lấy lại hết rồi đó. Em vừa thấy email luật sư hẹn công chứng 09:00 ngày 14/04."},
        {"from": "Hạnh (0907 334 417)", "time": "14:33", "text": "1,8 tỷ chuyển sang Gia Hưng mà ba đưa ra công chứng kiểm toán thì cả hai vợ chồng đi tù. Còn đúng 12 ngày."},
        {"from": "Quốc Anh", "time": "14:38", "text": "Hay thôi anh về xin lỗi ba, trả dần… Đừng làm liều em ơi."},
        {"from": "Hạnh (0907 334 417)", "time": "14:40", "text": "Anh im đi để em lo. Bà Lan đang kẹt tiền mổ tim cho cháu. Tối giỗ anh chỉ cần canh ngoài đầu ngõ, còn lại để em tính."},
    ],
}

# 3 mối nối Dây Đỏ cốt lõi (gọn, rõ, sắc nét — kiểm tra bằng frozenset trong Python)
BOARD_PINS = [
    {"id": "S1", "label": "TL-01 · Pháp y K8", "sub": "Tử vong do viên K8, không phải nhồi máu", "x": 16, "y": 24},
    {"id": "S2", "label": "TL-02 · Hóa đơn K8", "sub": "Công ty Gia Hưng (Hạnh) mua K8 ngày 03/04", "x": 50, "y": 18},
    {"id": "S3", "label": "TL-03 · Camera", "sub": "Chị Lan ở phòng 12p08s · Xe Anh đậu ngõ 21:46", "x": 84, "y": 24},
    {"id": "S5", "label": "TL-05 · Lời khai", "sub": "Lan khai 2-3p · Hạnh dùng SĐT 0907 334 417", "x": 82, "y": 74},
    {"id": "S4", "label": "TL-04 · Di chúc 14/04", "sub": "Cắt đại lý Quốc Anh · 1,8 tỷ sang Gia Hưng", "x": 18, "y": 74},
    {"id": "S6", "label": "TL-06 · Email 02/04", "sub": "Hạnh mở trộm email luật sư lúc 14:10", "x": 50, "y": 80},
]

RED_STRING_RULES = [
    {
        "id": "link_poison",
        "pair": frozenset({"S1", "S2"}),
        "title": "Nguồn gốc viên thuốc độc K8",
        "insight": "Giám định xác nhận ông Phúc chết vì viên K8 không có trong toa H5; hóa đơn 03/04 chứng minh chính Công ty TNHH Gia Hưng của Nguyễn Thị Hạnh đã mua lô K8 này.",
    },
    {
        "id": "link_swap",
        "pair": frozenset({"S3", "S5"}),
        "title": "Vạch trần hai lời khai dối",
        "insight": "Chị Lan khai chỉ vào phòng 2–3 phút nhưng camera hành lang ghi 12 phút 08 giây — đủ thời gian tráo viên K8. Đồng thời Quốc Anh khai đã về nhà nhưng camera đầu ngõ bắt gặp xe anh đậu canh chừng lúc 21:46.",
    },
    {
        "id": "link_mastermind",
        "pair": frozenset({"S4", "S6"}),
        "title": "Động cơ & Người biết trước hạn chót 14/04",
        "insight": "Di chúc mới sẽ tước đại lý và phanh phui 1,8 tỷ chuyển sang Gia Hưng. Bà Hạnh là người duy nhất ở văn phòng mở trộm email luật sư lúc 14:10 ngày 02/04 khi Quốc Anh đang ở Long Thành.",
    },
]

# 4 Nghi phạm / Nhân chứng — mỗi người có hồ sơ tâm lý & prompt riêng cho Gemini AI
SUSPECTS = [
    {
        "id": "lan",
        "name": "Trương Thị Lan",
        "role": "Người giúp việc 18 năm · 51 tuổi",
        "tag": "NGƯỜI TRỰC TIẾP ĐỔI THUỐC",
        "portrait": "lan",
        "alibi": "Khai chỉ lên phòng dọn gối 2–3 phút buổi chiều, không đụng hộp thuốc.",
        "opening": "Thưa anh công an… tôi làm cho ông chủ gần hai chục năm, ông thương tôi lắm. Tôi chỉ lên xếp lại cái gối rồi xuống bếp ngay thôi mà…",
        "suggestions": [
            "Camera hành lang ghi chị ở trong phòng 12 phút 08 giây, sao chị khai có 2-3 phút?",
            "Số điện thoại 0907 334 417 nhắn tin lo tiền mổ tim cho cháu chị là ai?",
            "Ai đã đưa viên thuốc K8 bảo chị thay vào ngăn Chủ Nhật?"
        ],
    },
    {
        "id": "quoc_anh",
        "name": "Hồ Quốc Anh",
        "role": "Con trai cả · 42 tuổi",
        "tag": "ĐỒNG LÕA CANH CHỪNG",
        "portrait": "quoc_anh",
        "alibi": "Khai ăn giỗ xong về thẳng Quận 7 lúc 21:00, nhắn nhóm 21:35 đã tới nhà.",
        "opening": "Ba tôi có bệnh tim nhiều năm rồi, tối qua trời trở gió nên xảy ra chuyện. Tôi là con trưởng, lo hậu sự còn chưa xong mà các anh cứ nghi ngờ người nhà…",
        "suggestions": [
            "21:35 anh nhắn đã về Quận 7, sao 21:46 camera đầu ngõ vẫn thấy xe 51G-448.12 của anh?",
            "9 khoản chuyển 1,8 tỷ sang Công ty Gia Hưng không có phiếu nhập kho là sao?",
            "Ngày 02/04 vợ anh đã nhắn gì cho anh về bản di chúc mới?"
        ],
    },
    {
        "id": "hanh",
        "name": "Nguyễn Thị Hạnh",
        "role": "Vợ Quốc Anh · Chủ Công ty Gia Hưng · 40 tuổi",
        "tag": "NGHI PHẠM TRỌNG TÂM",
        "portrait": "hanh",
        "alibi": "Khai không biết chuyện đổi di chúc và chưa từng nhắn riêng cho chị Lan.",
        "opening": "Chào cán bộ. Tôi chỉ là con dâu, việc đại lý hay di chúc của ba chồng tôi hoàn toàn không xen vào. Anh cần hỏi gì cứ hỏi thẳng, tôi không có gì phải giấu.",
        "suggestions": [
            "Sao hóa đơn mua viên K8 ngày 03/04 lại xuất tên Công ty TNHH Gia Hưng của chị?",
            "Số 0907 334 417 chị ghi trong biên bản chính là số nhắn ép chị Lan đổi thuốc?",
            "14:10 ngày 02/04 chị ở văn phòng mở trộm email luật sư rồi nhắn 'còn 12 ngày' phải không?"
        ],
    },
    {
        "id": "mai",
        "name": "Hồ Thị Mai",
        "role": "Con gái thứ hai · 39 tuổi",
        "tag": "NHÂN CHỨNG TRUNG THỰC",
        "portrait": "mai",
        "alibi": "Sáng 08:12 chụp ảnh hộp thuốc đủ H5; tối 19:30 mang trà gừng lên đúng 38 giây.",
        "opening": "Sáng hôm đó tôi tự tay xếp đủ 7 viên H5 rồi chụp gửi nhóm Zalo mà… Làm sao ba tôi lại uống nhầm viên lạ được? Xin các anh làm cho ra lẽ.",
        "suggestions": [
            "Chị có biết ba định chia 40% đại lý Phúc Thịnh cho chị trong di chúc mới không?",
            "Lúc 19:30 mang trà gừng lên, chị thấy ba và hộp thuốc có gì bất thường không?",
            "Trong nhà ai là người hay kiểm soát tài chính của anh Quốc Anh nhất?"
        ],
    },
]

# Hồ sơ bí mật phía server cho Gemini Prompt Engineering & hệ thống Python TF-IDF fallback
SUSPECT_PROFILES = {
    "lan": {
        "persona": (
            "Bạn nhập vai bà Trương Thị Lan (51 tuổi, người giúp việc trung thành 18 năm nhà ông Hồ Văn Phúc). "
            "Giọng nói miền Nam/Việt Nam chân chất, run sợ, hay ngập ngừng và dằn vặt lương tâm."
        ),
        "truth": (
            "Sự thật: Cháu ngoại của chị bị bệnh tim cần mổ gấp. Tối 12/04, bà Nguyễn Thị Hạnh (SĐT 0907 334 417) "
            "đặt cọc 80 triệu viện phí và đưa 2 viên K8, nói dối rằng đó chỉ là 'thuốc ngủ mạnh' để ông Phúc mệt không đi "
            "công chứng sáng thứ Hai. Lúc 14:04 ngày 13/04, chị lên phòng 12 phút 08 giây, tay run đánh rơi 1 viên xuống gầm giường (V2) "
            "và thay viên còn lại vào ngăn Chủ Nhật. Chị hoàn toàn không ngờ đó là thuốc độc gây chết người."
        ),
        "rules": (
            "- Nếu người chơi CHƯA đưa chứng cứ Camera (S3) hoặc tin nhắn SĐT 0907 334 417, chị chối quanh co, nói chỉ dọn phòng 2-3 phút.\n"
            "- Khi người chơi chỉ ra mâu thuẫn camera 12 phút 08 giây (S3) HOẶC tin nhắn tiền mổ tim từ 0907 334 417: chị bật khóc, "
            "thú nhận đã đổi viên thuốc theo lời bà Hạnh nhưng khăng khăng mình bị lừa rằng đó chỉ là thuốc ngủ."
        ),
    },
    "quoc_anh": {
        "persona": (
            "Bạn nhập vai Hồ Quốc Anh (42 tuổi, con trai cả). Bề ngoài cố tỏ ra điềm tĩnh, lịch sự kiểu doanh nhân, "
            "nhưng thực chất yếu bóng vía, dễ lúng túng và né tránh khi bị dồn bằng số liệu."
        ),
        "truth": (
            "Sự thật: Quốc Anh đã rút 1,8 tỷ (9 lệnh x 200 triệu) từ đại lý sang Công ty Gia Hưng của vợ để bù lỗ đầu tư. "
            "Ngày 02/04 khi anh ở công trình Long Thành, vợ anh (Hạnh) mở trộm email luật sư rồi nhắn tin báo ông Phúc sắp "
            "cắt di chúc sáng 14/04. Quốc Anh từng muốn xin lỗi ba nhưng Hạnh gạt đi và tự sắp đặt vụ đổi thuốc. "
            "Tối 13/04, Quốc Anh nhắn giả 'đã về tới Quận 7' lúc 21:35 nhưng thực ra đậu xe ngoài đầu ngõ 21:46–21:53 để canh chừng và gọi báo cho Hạnh."
        ),
        "rules": (
            "- Nếu chưa có bằng chứng camera đầu ngõ (S3) hoặc sao kê 1,8 tỷ (S4): anh chối, bảo mình về Quận 7 từ 21:00.\n"
            "- Nếu bị chất vấn bằng camera đầu ngõ 21:46 (S3) hoặc sao kê 1,8 tỷ (S4): anh đổ mồ hôi, thừa nhận nợ nần và đậu xe đầu ngõ đợi tin, nhưng vẫn cố bảo vệ vợ.\n"
            "- Nếu bị đối chất bằng tin nhắn giải mã ngày 02/04 (P1): anh suy sụp, thừa nhận chính Hạnh lên toàn bộ kế hoạch, còn anh chỉ biết trước và canh chừng."
        ),
    },
    "hanh": {
        "persona": (
            "Bạn nhập vai Nguyễn Thị Hạnh (40 tuổi, vợ Quốc Anh, giám đốc Công ty TNHH Gia Hưng). "
            "Sắc sảo, lạnh lùng, tính toán, trả lời ngắn gọn, tự tin và luôn tìm cách bẻ ngược lại câu hỏi."
        ),
        "truth": (
            "Sự thật: Hạnh là CHỦ MƯU duy nhất lên kế hoạch sát hại ông Phúc. 14:10 ngày 02/04 khi Quốc Anh ở Long Thành, "
            "Hạnh mở trộm email luật sư trên máy văn phòng, biết lịch công chứng 09:00 ngày 14/04. Lúc 14:32 Hạnh nhắn tin "
            "ép Quốc Anh im lặng ('còn 12 ngày'). Ngày 03/04 Hạnh dùng pháp nhân Công ty Gia Hưng mua viên K8 ở nhà thuốc Minh Tâm. "
            "Tối 12/04 Hạnh dùng chính số 0907 334 417 khống chế chị Lan bằng 80 triệu tiền mổ tim cho cháu để ép chị đổi thuốc ngăn CN."
        ),
        "rules": (
            "- Giữ thái độ lạnh lùng, phủ nhận mọi cáo buộc nếu người chơi chỉ hỏi chung chung.\n"
            "- Nếu bị chất vấn 1 chứng cứ đơn lẻ (ví dụ chỉ S2 hóa đơn hoặc chỉ S6 email), chị ta vẫn tìm lý do chối (đổ cho nhân viên mua thuốc bổ, nói ghé văn phòng ký giấy tờ).\n"
            "- CHỈ KHI người chơi ghép ít nhất 2 bằng chứng đanh thép (ví dụ S2 hóa đơn Gia Hưng + SĐT 0907 334 417, hoặc S6 email 02/04 + tin nhắn giải mã P1): "
            "giọng điệu chị ta mới rạn nứt, im lặng lạnh người rồi buông lời thách thức kiểu 'Nếu ông ấy không định đẩy vợ chồng tôi vào tù vì 1,8 tỷ thì đã chẳng có chuyện gì xảy ra'."
        ),
    },
    "mai": {
        "persona": (
            "Bạn nhập vai Hồ Thị Mai (39 tuổi, con gái thứ hai). Chân thành, đau buồn vì mất ba, "
            "hợp tác hết mình với công an và tinh ý nhận ra sự bất thường trong gia đình."
        ),
        "truth": (
            "Sự thật: Mai hoàn toàn vô tội. Sáng 13/04 lúc 08:12 cô chia thuốc H5 đủ 7 ngăn và chụp ảnh gửi nhóm Zalo. "
            "Tối 19:30 cô mang ly trà gừng lên đúng 38 giây rồi ra ngay. Cô từng khuyên ba đừng quá căng thẳng chuyện chia tài sản. "
            "Cô biết chị dâu (Hạnh) mới là người nắm toàn bộ sổ sách Công ty Gia Hưng và từng thấy chị Hạnh hỏi thăm chuyện bệnh tim của cháu chị Lan."
        ),
        "rules": (
            "- Luôn hợp tác, cung cấp chi tiết hữu ích để giúp người chơi định hướng điều tra.\n"
            "- Không nói toạc đáp án cuối cùng, nhưng có thể gợi ý người chơi kiểm tra camera, hóa đơn Gia Hưng hoặc xem điện thoại/mã PIN theo ngày công chứng 14/04."
        ),
    },
}

# Bộ dữ liệu trả lời dự phòng Python TF-IDF (khi chưa nhập Gemini API Key)
TFIDF_BANK = {
    "lan": [
        {
            "questions": ["camera", "12 phut", "o trong phong lau", "thoi gian", "hai ba phut", "noi doi"],
            "clue": "S3",
            "answer": "Tôi… tôi chỉ lên xếp chăn gối một chút thôi mà, chắc đồng hồ nhà chạy sai chứ làm gì lâu thế.",
            "revealed": "Chị Lan tái mặt, hai tay bấu chặt vạt áo: 'Trời ơi… đúng là tôi ở trong phòng hơn mười hai phút. Tay tôi run quá làm rơi một viên xuống gầm giường… Nhưng cô ấy thề với tôi đó chỉ là thuốc ngủ mạnh thôi!'",
        },
        {
            "questions": ["0907", "334", "417", "tin nhan", "tien mo tim", "chau", "ai nhan", "ai ep"],
            "clue": "S5",
            "answer": "Tôi già rồi có biết nhắn tin gì đâu… Cháu tôi nằm viện thì tự gia đình tôi xoay xở thôi.",
            "revealed": "Nước mắt chị Lan rơi lã chã: 'Là cô Hạnh! Số 0907 334 417 là của cô Hạnh vợ cậu Anh. Cô ấy đặt cọc 80 triệu mổ tim cho cháu tôi rồi đưa viên thuốc bảo chiều giỗ thay vào ngăn Chủ Nhật… Nếu tôi biết là thuốc độc, có chết tôi cũng không làm!'",
        },
        {
            "questions": ["vien thuoc", "k8", "hop thuoc", "ngan chu nhat", "doi thuoc", "trao thuoc"],
            "clue": "S1",
            "answer": "Thuốc của ông chủ sáng cô Mai đã chia sẵn rồi, tôi đâu có dám đụng vào.",
            "revealed": "Chị Lan run giọng: 'Viên thuốc màu trắng ngà cô Hạnh đưa giống hệt thuốc bổ, cô ấy dặn đổi đúng viên ngăn Chủ Nhật để ông chủ mệt không đi công chứng sáng thứ Hai. Tôi lỡ làm rơi một viên xuống gầm giường…'",
        },
    ],
    "quoc_anh": [
        {
            "questions": ["camera", "dau ngo", "21:46", "21:35", "quan 7", "o to", "51g", "ve nha"],
            "clue": "S3",
            "answer": "Tôi ăn giỗ xong là lái thẳng về Quận 7 từ 21 giờ, 21 giờ 35 đã nhắn vào nhóm Zalo rồi đấy.",
            "revealed": "Quốc Anh sững lại vài giây rồi thở hắt ra: 'Được… tôi có vòng xe lại đậu đầu ngõ lúc 21:46. Tôi sốt ruột muốn biết tình hình trong nhà, gọi cho Hạnh có 22 giây rồi đi. Nhưng tôi không hề bước vào phòng ba!'",
        },
        {
            "questions": ["1,8 ty", "1.8 ty", "gia hung", "sao ke", "di chuc", "dai ly", "chuyen tien", "rut ruot"],
            "clue": "S4",
            "answer": "Chuyện làm ăn giữa đại lý và công ty vợ tôi chỉ là tạm ứng hàng hóa, có gì mà các anh phải làm căng?",
            "revealed": "Giọng Quốc Anh hạ thấp, đầy bất an: 'Đúng là 9 khoản 1,8 tỷ đó tôi duyệt chuyển sang Gia Hưng để cứu lỗ. Tôi biết ba định thu hồi đại lý sáng thứ Hai… nhưng tôi không phải kẻ nghĩ ra chuyện hạ độc ba mình!'",
        },
        {
            "questions": ["hanh", "vo anh", "02/04", "1404", "tin nhan", "chu muu", "email", "long thanh"],
            "clue": "P1",
            "answer": "Vợ tôi bận việc công ty Gia Hưng, cô ấy có liên quan gì tới chuyện di chúc đâu.",
            "revealed": "Nhìn thấy bản tin nhắn giải mã ngày 02/04, Quốc Anh ôm đầu: 'Tôi đã bảo cô ấy hay là về xin lỗi ba rồi… Nhưng Hạnh đọc trộm email luật sư lúc tôi đi Long Thành, rồi cô ấy tự mua thuốc, tự tìm chị Lan. Cô ấy chỉ bảo tôi tối giỗ đậu xe ngoài ngõ canh chừng thôi!'",
        },
    ],
    "hanh": [
        {
            "questions": ["hoa don", "k8", "nha thuoc", "minh tam", "03/04", "gia hung", "mua thuoc"],
            "clue": "S2",
            "answer": "Công ty Gia Hưng mua đồ văn phòng, thuốc bổ cho nhân viên là chuyện bình thường, sao tôi nhớ hết từng hóa đơn lẻ được.",
            "revealed": "Ánh mắt Hạnh thoáng lạnh: 'Hóa đơn 03/04 ghi rõ là thực phẩm bổ trợ, có chữ nào ghi thuốc độc đâu? Nhân viên bên tôi đi mua theo danh sách, cán bộ đừng vội quy chụp.'",
        },
        {
            "questions": ["0907", "334", "417", "chi lan", "tin nhan", "mo tim", "80 trieu", "khong che"],
            "clue": "S5",
            "answer": "Tôi với chị Lan chỉ xã giao mỗi dịp lễ giỗ, chưa bao giờ nhắn tin riêng hay nhờ vả gì.",
            "revealed": "Hạnh siết nhẹ quai túi, giọng cứng lại: 'Cho dù tôi có thương cháu chị ấy mà giúp tiền viện phí thì cũng là làm phúc. Không có bằng chứng nào nói tôi xúi chị ấy giết ba chồng.'",
        },
        {
            "questions": ["email", "luat su", "02/04", "14:10", "14:32", "1404", "con 12 ngay", "di chuc", "chu muu"],
            "clue": "P1",
            "answer": "Tôi không hề biết ba định sửa di chúc. Chuyện tài sản nhà chồng tôi chưa bao giờ tò mò.",
            "revealed": "Nghe nhắc đến email lúc 14:10 và dòng tin nhắn 'còn đúng 12 ngày' (PIN 1404), vẻ bình thản của Hạnh vỡ vụn. Chị ta im lặng hồi lâu rồi nhếch môi lạnh buốt: 'Ông ấy định sáng thứ Hai lôi 1,8 tỷ ra công chứng đẩy cả hai vợ chồng tôi vào tù… Nếu không chặn lại trước ngày 14/04 thì chúng tôi mất trắng tất cả!'",
        },
    ],
    "mai": [
        {
            "questions": ["hop thuoc", "h5", "08:12", "zalo", "tra gung", "19:30", "38 giay"],
            "clue": "S1",
            "answer": "Sáng 08:12 tôi tự tay chia đủ 7 viên H5 vào hộp rồi chụp ảnh gửi nhóm Zalo. Tối 19:30 tôi mang ly trà gừng lên chưa tới một phút rồi xuống ngay, lúc đó ba vẫn tỉnh táo.",
            "revealed": "Mai gật đầu chắc chắn: 'Sáng 08:12 chắc chắn là viên H5 tròn trắng. Nếu pháp y tìm thấy viên K8 trong dạ dày và dưới gầm giường, nghĩa là ai đó đã lén vào phòng ba đổi thuốc giữa buổi chiều!'",
        },
        {
            "questions": ["di chuc", "40%", "tai san", "quoc anh", "hanh", "gia hung", "pin", "mat ma"],
            "clue": "S4",
            "answer": "Tôi từng can ba đừng đổi di chúc đột ngột kẻo anh em sứt mẻ, tôi không hề đòi hỏi 40% đại lý. Còn chị Hạnh mới là người cực kỳ nhạy cảm mỗi lần nghe nhắc tới sổ sách Gia Hưng.",
            "revealed": "Mai hạ giọng: 'Ba rất cẩn thận, mật khẩu ghi chú trong điện thoại ba thường đặt theo ngày hẹn quan trọng nhất (4 chữ số DDMM). Anh thử kiểm tra ngày công chứng di chúc mới xem sao!'",
        },
        {
            "questions": ["chi lan", "chau", "benh vien", "nghi ngo", "ai"],
            "clue": "S3",
            "answer": "Chị Lan thương ba tôi thật lòng, nhưng mấy tuần gần đây chị cứ lo cuống lên vì tiền mổ tim cho cháu ngoại. Tôi thấy chị Hạnh hay gọi riêng chị Lan ra nói nhỏ.",
            "revealed": "Mai nhớ ra ngay: 'Chiều giỗ chị Lan lên phòng lâu hơn mọi khi, còn anh Quốc Anh thì cứ nhìn đồng hồ rồi nhắn tin liên tục cho chị Hạnh. Anh nhớ kiểm tra số điện thoại của chị Hạnh trong biên bản lời khai nhé.'",
        },
    ],
}

FALLBACK_REPLY = {
    "lan": "Tôi… tôi thật sự rối quá không nhớ rõ chi tiết đó. Cán bộ thử hỏi thẳng về lúc tôi lên phòng theo camera, viên thuốc K8 hoặc số 0907 334 417 xem…",
    "quoc_anh": "Cán bộ hỏi chuyện gì cụ thể vào hồ sơ đi — ví dụ giờ tôi lái xe về, sổ sách Gia Hưng hay tin nhắn ngày 02/04 ấy.",
    "hanh": "Tôi không có thời gian trả lời mấy câu suy đoán mơ hồ. Nếu anh có hóa đơn, email hay tin nhắn cụ thể thì cứ đặt lên bàn.",
    "mai": "Chuyện đó tôi không rành lắm, nhưng anh có thể hỏi tôi về hộp thuốc lúc 08:12, ly trà gừng 19:30, hoặc cách ba hay đặt mật khẩu ghi chú.",
}

# Tùy chọn cho Phiếu Kết Luận Phá Án (đơn giản, rõ ràng: 3 lựa chọn)
VERDICT_OPTIONS = {
    "executors": [
        {"id": "lan", "label": "Trương Thị Lan (Người giúp việc)"},
        {"id": "quoc_anh", "label": "Hồ Quốc Anh (Con trai cả)"},
        {"id": "hanh", "label": "Nguyễn Thị Hạnh (Vợ Quốc Anh)"},
        {"id": "mai", "label": "Hồ Thị Mai (Con gái thứ hai)"},
    ],
    "masterminds": [
        {"id": "hanh", "label": "Nguyễn Thị Hạnh (Chủ Công ty Gia Hưng)"},
        {"id": "quoc_anh", "label": "Hồ Quốc Anh (Con trai cả)"},
        {"id": "lan", "label": "Trương Thị Lan (Người giúp việc)"},
        {"id": "mai", "label": "Hồ Thị Mai (Con gái thứ hai)"},
    ],
    "proofs": [
        {"id": "S1", "label": "TL-01 · Giám định độc chất viên K8"},
        {"id": "S2", "label": "TL-02 · Hóa đơn Gia Hưng mua viên K8"},
        {"id": "S3", "label": "TL-03 · Camera hành lang 12p08s & đầu ngõ"},
        {"id": "S4", "label": "TL-04 · Dự thảo Di chúc & 1,8 tỷ rút ruột"},
        {"id": "S5", "label": "TL-05 · SĐT 0907 334 417 của Hạnh"},
        {"id": "S6", "label": "TL-06 · Email luật sư bị mở trộm 02/04"},
        {"id": "P1", "label": "DT-01 · Tin nhắn mật giải mã trên điện thoại"},
    ],
}

# Tập bằng chứng then chốt buộc tội chủ mưu (chỉ cần chọn đúng 2 món trong nhóm cốt lõi này)
MASTERMIND_KEY_PROOFS = {"S2", "S5", "S6", "P1"}

EPILOGUE = (
    "HỒ SƠ ĐÃ KHÉP · KẾT LUẬN CHÍNH THỨC CỦA THƯỢNG ÚY KHOA\n\n"
    "14:10 ngày 02/04, Nguyễn Thị Hạnh mở trộm email luật sư trên máy văn phòng đại lý khi Quốc Anh đang ở Long Thành, "
    "biết ông Phúc sẽ ký di chúc mới lúc 09:00 sáng 14/04 và phanh phui 1,8 tỷ chuyển khống sang Công ty Gia Hưng. "
    "22 phút sau, Hạnh gạt bỏ ý định dừng lại của chồng và tự lên kế hoạch.\n\n"
    "Ngày 03/04, Hạnh dùng pháp nhân Gia Hưng mua viên K8 rồi dùng chính số 0907 334 417 khống chế bà Trương Thị Lan "
    "bằng 80 triệu viện phí mổ tim cho cháu ngoại, lừa bà rằng đó chỉ là thuốc ngủ mạnh. Chiều giỗ 13/04, bà Lan ở trong "
    "phòng 12 phút 08 giây để tráo viên thuốc ngăn Chủ Nhật và vô tình đánh rơi viên thứ hai (V2) dưới gầm giường. "
    "Tối cùng ngày, Quốc Anh giả vờ nhắn đã về Quận 7 nhưng vẫn đậu xe ngoài đầu ngõ canh chừng lúc 21:46.\n\n"
    "Trước chuỗi chứng cứ không thể chối cãi từ pháp y, hóa đơn Gia Hưng, camera và tin nhắn giải mã PIN 1404, "
    "Nguyễn Thị Hạnh cùng Hồ Quốc Anh đã ký biên bản nhận tội. Ánh đèn vàng phòng ngủ tầng 2 cuối cùng cũng được tắt trong yên bình."
)


def public_case_payload(gemini_server_ready=False):
    """Trả về dữ liệu công khai cho trình duyệt (không tiết lộ đáp án mật hay mã PIN)."""
    return {
        "meta": CASE_META,
        "documents": DOCUMENTS,
        "phone": PHONE_DATA,
        "board_pins": BOARD_PINS,
        "total_links": len(RED_STRING_RULES),
        "suspects": SUSPECTS,
        "verdict_options": VERDICT_OPTIONS,
        "gemini_server_ready": bool(gemini_server_ready),
        "allowed_models": [
            {"id": "gemini-2.5-flash", "label": "Gemini 2.5 Flash (Khuyên dùng)"},
            {"id": "gemini-2.5-flash-lite", "label": "Gemini 2.5 Flash-Lite (Nhanh)"},
            {"id": "gemini-2.0-flash", "label": "Gemini 2.0 Flash"},
        ],
    }
