"""Dữ liệu vụ án 'Hồ sơ 01: Mâm Cơm Giỗ Cuối Cùng' (Tin học lớp 10-11).

Toàn bộ dữ liệu được tổ chức bằng các cấu trúc Python cơ bản:
- dict (từ điển): thông tin vụ án, tài liệu, điểm soi hiện trường, hồ sơ nghi phạm.
- list (danh sách): mốc thời gian camera, mảnh tin nhắn vỡ Simulacra, câu hỏi mẫu.
- set / frozenset (tập hợp): luật nối dây đỏ, mốc mâu thuẫn camera, tập bằng chứng phá án.
"""

CASE_META = {
    "code": "HỒ SƠ 01 · TÂN AN HÒA",
    "title": "Mâm Cơm Giỗ Cuối Cùng",
    "subtitle": "Ông Hồ Văn Phúc, 68 tuổi, qua đời trong phòng ngủ sau bữa giỗ tối 13/04. Người nhà nói nhồi máu. Thượng úy Khoa chưa ký.",
    "location": "Số 14 hẻm Tân An Hòa · 22:15 · Đêm Chủ nhật 13/04",
    "lead_officer": "Thượng úy Nguyễn Đăng Khoa",
    "hook": (
        "09:00 sáng Thứ Hai 14/04, ông Phúc có hẹn công chứng bản di chúc mới "
        "tước quyền điều hành đại lý Phúc Thịnh. Nhưng 22:15 đêm Chủ nhật, "
        "ông không bao giờ tỉnh lại nữa."
    ),
    "pin_hint": "Mã PIN 4 chữ số (DDMM) là ngày/tháng buổi hẹn công chứng di chúc mới — xuất hiện trong TL-04 và Hộp thư thoại của Luật sư Minh.",
}

# 6 tài liệu hồ sơ cốt lõi kèm ảnh chụp hiện trường dark-noir
DOCUMENTS = [
    {
        "id": "S1",
        "code": "TL-01 · PHÁP Y",
        "category_label": "Hiện trường & Độc chất",
        "title": "Biên bản khám nghiệm & Giám định độc chất",
        "date": "14/04 · 01:20",
        "stamp": "KHÔNG PHẢI NHỒI MÁU",
        "art": "scene",
        "image": "/img/scene_crime.jpg",
        "photo_caption": "ẢNH HIỆN TRƯỜNG · VẬT CHỨNG V2 (VIÊN K8) DƯỚI CHÂN GIƯỜNG",
        "summary": "Bác bỏ nhồi máu cơ tim. Trong dạ dày và dưới chân giường đều phát hiện viên nén bầu dục mã K8 không thuộc toa gốc.",
        "highlights": [
            "Thời điểm tử vong: 21:30–22:00 đêm 13/04; phòng không có dấu vết đột nhập hay giằng co.",
            "Hộp chia thuốc 7 ngày trên tủ đầu giường: ngăn Chủ Nhật (CN) bật mở và đã trống.",
            "Vật chứng V2 dưới chân giường: 01 viên bầu dục trắng ngà khắc mã K8 bị rơi khi thao tác vội.",
            "Độc chất học: hoạt chất hạ huyết áp cực mạnh tương ứng viên K8, hoàn toàn không có trong toa tim mạch H5."
        ],
        "body": (
            "Thi thể ông Hồ Văn Phúc (68 tuổi) được chị Trương Thị Lan phát hiện trên giường ngủ tầng 2 lúc 22:15. "
            "Gia đình đề nghị ghi nhận nhồi máu cơ tim, nhưng Thượng úy Khoa yêu cầu niêm phong toàn bộ căn phòng "
            "sau khi soi đèn phát hiện một viên nén bầu dục lạ (V2, mã K8) nằm sát chân giường.\n\n"
            "Kết quả giám định bác bỏ hoàn toàn nhồi máu cơ tim: ông Phúc tử vong do trụy mạch cấp sau khi uống "
            "viên K8 bị đánh tráo vào ngăn Chủ Nhật của hộp chia thuốc."
        ),
    },
    {
        "id": "S2",
        "code": "TL-02 · Y TẾ",
        "category_label": "Toa thuốc & Hóa đơn",
        "title": "Toa thuốc tim mạch gốc & Hóa đơn nhà thuốc 03/04",
        "date": "03/04 · 19:40",
        "stamp": "HÓA ĐƠN GIA HƯNG",
        "art": "pills",
        "image": "/img/scene_pills.jpg",
        "photo_caption": "HỘP CHIA THUỐC 7 NGÀY · 6 VIÊN H5 TRÒN VS 1 VIÊN K8 NGĂN CN",
        "summary": "Toa gốc chỉ kê viên tròn trắng H5. Nhưng ngày 03/04 có hóa đơn mua vỉ K8 xuất tên Công ty TNHH Gia Hưng.",
        "highlights": [
            "Toa bác sĩ tim mạch ngày 28/03: chỉ uống viên H5 (tròn trắng, 1 viên/tối), không kê K8.",
            "Ảnh Zalo chị Mai gửi nhóm lúc 08:12 sáng 13/04 cho thấy cả 7 ngăn đều là viên tròn H5.",
            "Hóa đơn MT-0304 tại Nhà thuốc Minh Tâm (03/04): mua 01 vỉ K8 (ghi chú 'thực phẩm bổ trợ'), trả tiền mặt.",
            "Đơn vị xuất hóa đơn VAT: Công ty TNHH Gia Hưng — người đại diện pháp luật: Nguyễn Thị Hạnh."
        ],
        "body": (
            "So sánh ảnh chụp hộp thuốc lúc 08:12 sáng với hiện trường ban đêm cho thấy việc đánh tráo viên K8 "
            "vào ngăn Chủ Nhật chỉ diễn ra trong khoảng 08:13 đến 21:30 ngày 13/04.\n\n"
            "Truy xuất lô thuốc K8 tại khu vực Tân An Hòa dẫn tới hóa đơn số MT-0304 ngày 03/04 của nhà thuốc Minh Tâm. "
            "Dù thanh toán tiền mặt và yêu cầu ghi nhãn mơ hồ, người mua vẫn lấy hóa đơn khấu trừ đứng tên "
            "Công ty TNHH Gia Hưng do bà Nguyễn Thị Hạnh (vợ Quốc Anh) làm giám đốc."
        ),
    },
    {
        "id": "S3",
        "code": "TL-03 · GIÁM SÁT",
        "category_label": "Camera hành lang & Đầu ngõ",
        "title": "Trích xuất Camera CAM-02 (tầng 2) & CAM-04 (đầu ngõ)",
        "date": "13/04 · 14:00–22:00",
        "stamp": "2 MÂU THUẪN LỚN",
        "art": "cctv",
        "image": "/img/scene_cctv.jpg",
        "photo_caption": "● REC CAM-02 · HÀNH LANG TẦNG 2 · 13/04 · 14:04:12 → 14:16:20",
        "summary": "Chị Lan ở trong phòng ông Phúc 12 phút 08 giây. Xe ô tô Quốc Anh đậu tắt đèn đầu ngõ lúc 21:46–21:53.",
        "highlights": [
            "14:04–14:16 (CAM-02): Trương Thị Lan (áo bà ba xanh) vào phòng trống 12 phút 08 giây khi ông Phúc tiếp khách dưới nhà.",
            "16:48–16:51 (CAM-02): Hồ Quốc Anh (sơ mi trắng) vào phòng 3 phút 12 giây, cầm tập hợp đồng đi ra.",
            "19:30–19:31 (CAM-02): Hồ Thị Mai mang ấm trà gừng lên, ở trong phòng đúng 38 giây rồi xuống ngay.",
            "21:46–21:53 (CAM-04 Đầu ngõ): Xe 51G-448.12 của Quốc Anh dừng tắt đèn cách cổng 30m, dù 21:35 anh nhắn đã 'về tới Quận 7'."
        ],
        "body": (
            "Camera hành lang tầng 2 chỉ ghi nhận 3 lượt người ra vào phòng ngủ ông Phúc trong suốt ngày 13/04 "
            "sau mốc 08:12. Không có bất kỳ người lạ nào lên tầng 2.\n\n"
            "Hãy đối chiếu trực tiếp từng mốc thời gian này với biên bản lời khai trong mục 'Khám hiện trường & Mốc thời gian' "
            "để gắn cờ 2 nhân vật đang nói dối."
        ),
    },
    {
        "id": "S4",
        "code": "TL-04 · PHÁP LÝ",
        "category_label": "Di chúc & Sao kê",
        "title": "Dự thảo Di chúc mới & Sao kê Đại lý Phúc Thịnh",
        "date": "21/03 – 13/04",
        "stamp": "CÔNG CHỨNG 09:00 · 14/04",
        "art": "will",
        "image": "/img/scene_will.jpg",
        "photo_caption": "HỒ SƠ DỰ THẢO DI CHÚC · HẸN CÔNG CHỨNG 09:00 NGÀY 14/04",
        "summary": "Sáng 14/04 ông Phúc sẽ ký di chúc tước đại lý của Quốc Anh vì 9 khoản chuyển 1,8 tỷ sang Gia Hưng không có phiếu nhập kho.",
        "highlights": [
            "Lịch ký công chứng di chúc mới: 09:00 sáng Thứ Hai 14/04 tại Văn phòng Công chứng Tân An.",
            "Điều 1 [THAY ĐỔI]: Thu hồi toàn bộ quyền điều hành Đại lý vật liệu Phúc Thịnh của Hồ Quốc Anh.",
            "Điều 2 & 4: Chia 40% cổ phần đại lý cho Hồ Thị Mai; tặng riêng 200 triệu cho chị Trương Thị Lan.",
            "Sao kê đại lý: 9 lệnh chuyển tiền (mỗi lệnh 200 triệu = 1,8 tỷ) sang Công ty TNHH Gia Hưng nhưng không có hàng nhập kho."
        ],
        "body": (
            "Theo di chúc cũ năm 2021, toàn bộ Đại lý vật liệu Phúc Thịnh trị giá hơn 14 tỷ đồng thuộc về con trai cả Hồ Quốc Anh. "
            "Cuối tháng 3, ông Phúc tự kiểm tra sổ sách và phát hiện 9 lệnh chuyển khống tổng cộng 1,8 tỷ đồng sang Công ty TNHH Gia Hưng "
            "của con dâu Nguyễn Thị Hạnh.\n\n"
            "Ông ấn định 09:00 sáng Thứ Hai 14/04 sẽ đi công chứng bản di chúc mới và yêu cầu kiểm toán độc lập. "
            "Nếu ông qua đời trước giờ hẹn đó, di chúc cũ năm 2021 vẫn giữ nguyên hiệu lực."
        ),
    },
    {
        "id": "S5",
        "code": "TL-05 · LỜI KHAI",
        "category_label": "Biên bản lấy lời khai",
        "title": "Trích lục lời khai ban đầu của 4 người trong nhà",
        "date": "14/04 · 02:30",
        "stamp": "SĐT 0907 334 417",
        "art": "alley",
        "image": "/img/scene_statements.jpg",
        "photo_caption": "BÀN THẨM VẤN · 04 BIÊN BẢN LỜI KHAI & MÁY GHI ÂM RẠNG SÁNG 14/04",
        "summary": "Chị Lan khai vào phòng 2–3 phút. Quốc Anh khai về Quận 7 từ 21:00. Bà Hạnh để lại số ĐT 0907 334 417 và phủ nhận liên hệ chị Lan.",
        "highlights": [
            "Trương Thị Lan: 'Tôi chỉ lên dọn gối khoảng hai ba phút rồi xuống phụ bếp ngay, không hề đụng tới hộp thuốc.'",
            "Hồ Quốc Anh: 'Chiều tôi lấy hợp đồng mất vài phút. Tối 21:00 tôi lái thẳng về Quận 7, 21:35 đã nhắn nhóm báo về tới nhà.'",
            "Nguyễn Thị Hạnh (SĐT: 0907 334 417): 'Tôi không hề biết ba định sửa di chúc, và chưa bao giờ nhắn tin riêng hay nhờ vả gì chị Lan.'",
            "Hồ Thị Mai: 'Sáng tôi chia thuốc H5 gửi nhóm. Tối 19:30 mang trà gừng lên chưa tới một phút rồi đi ra.'"
        ],
        "body": (
            "Cả 4 biên bản được lấy độc lập ngay rạng sáng 14/04 trước khi tổ điều tra công bố kết quả độc chất K8 "
            "và dữ liệu khôi phục từ điện thoại.\n\n"
            "Chú ý chi tiết nhỏ ở dòng tiêu đề biên bản của bà Nguyễn Thị Hạnh: số điện thoại cá nhân bà đăng ký với công an "
            "là 0907 334 417 — hãy đối chiếu với đoạn tin nhắn vỡ khôi phục trong Điện thoại hiện trường."
        ),
    },
    {
        "id": "S6",
        "code": "TL-06 · NHẬT KÝ EMAIL",
        "category_label": "Dữ liệu máy văn phòng",
        "title": "Lịch sử mở trộm Email Luật sư ngày 02/04",
        "date": "02/04 · 14:10",
        "stamp": "MỞ TRỘM DỰ THẢO",
        "art": "will",
        "image": "/img/scene_email_desk.jpg",
        "photo_caption": "MÁY TÍNH VĂN PHÒNG ĐẠI LÝ · 02/04 · 14:10 · LOG_MA = 4041_HNAH_0141",
        "summary": "Email dự thảo di chúc bị mở lúc 14:10 ngày 02/04 tại văn phòng đại lý — đúng lúc Quốc Anh đang ở công trình Long Thành.",
        "highlights": [
            "14:02 ngày 02/04: Luật sư Trần Minh gửi email đính kèm Dự thảo Di chúc và lịch công chứng 09:00 ngày 14/04.",
            "14:10 ngày 02/04: Email bị mở và tải tệp PDF từ máy tính văn phòng đại lý, sau đó đánh dấu lại thành 'Chưa đọc'.",
            "Định vị & chứng từ giao hàng: Từ 11:00 đến 17:30 ngày 02/04, Quốc Anh đang ở công trình Long Thành (cách 42km).",
            "Sổ bảo vệ đại lý: Chỉ có Nguyễn Thị Hạnh ghé văn phòng ký chứng từ Gia Hưng từ 13:50 đến 14:25."
        ],
        "body": (
            "Ai là người đầu tiên biết ông Phúc sắp tước đại lý và biết chính xác hạn chót 09:00 ngày 14/04? "
            "Nhật ký máy chủ cho thấy email luật sư bị mở trộm chỉ 8 phút sau khi gửi, đúng khung giờ bà Hạnh "
            "ngồi một mình tại bàn làm việc của ông Phúc.\n\n"
            "Đặc biệt, trình ghi nhật ký văn phòng tự động lưu lại một chuỗi mã hóa đảo ký tự: "
            "log_ma = \"4041_HNAH_0141\" (và tem lô thuốc ở nhà thuốc Minh Tâm in mã nhị phân 8-bit: "
            "01001011 00111000). Hãy mang hai chuỗi này sang tab 02 · Phòng Kỹ Thuật Python để giải mã!"
        ),
    },
]

# ---------------------------------------------------------------------------
# DỮ LIỆU THỬ THÁCH TIN HỌC LỚP 10-11 (ÁP DỤNG TRỰC TIẾP VÀO MANH MỐI VỤ ÁN)
# ---------------------------------------------------------------------------
# 1. Bảng CSDL Sao kê Đại lý Phúc Thịnh (12 bản ghi: 9 lệnh chuyển khống = 1,8 tỷ sang Gia Hưng)
LEDGER_RECORDS = [
    {"ma_gd": "GD-01", "ngay": "04/03", "nguoi_nhan": "Gia Hưng", "so_tien": 200, "co_phieu_nhap_kho": False},
    {"ma_gd": "GD-02", "ngay": "06/03", "nguoi_nhan": "Thép Miền Nam", "so_tien": 340, "co_phieu_nhap_kho": True},
    {"ma_gd": "GD-03", "ngay": "08/03", "nguoi_nhan": "Gia Hưng", "so_tien": 200, "co_phieu_nhap_kho": False},
    {"ma_gd": "GD-04", "ngay": "11/03", "nguoi_nhan": "Gia Hưng", "so_tien": 200, "co_phieu_nhap_kho": False},
    {"ma_gd": "GD-05", "ngay": "13/03", "nguoi_nhan": "Xi Măng Hà Tiên", "so_tien": 410, "co_phieu_nhap_kho": True},
    {"ma_gd": "GD-06", "ngay": "15/03", "nguoi_nhan": "Gia Hưng", "so_tien": 200, "co_phieu_nhap_kho": False},
    {"ma_gd": "GD-07", "ngay": "18/03", "nguoi_nhan": "Gia Hưng", "so_tien": 200, "co_phieu_nhap_kho": False},
    {"ma_gd": "GD-08", "ngay": "21/03", "nguoi_nhan": "Gia Hưng", "so_tien": 200, "co_phieu_nhap_kho": False},
    {"ma_gd": "GD-09", "ngay": "24/03", "nguoi_nhan": "Gia Hưng", "so_tien": 200, "co_phieu_nhap_kho": True},
    {"ma_gd": "GD-10", "ngay": "26/03", "nguoi_nhan": "Gia Hưng", "so_tien": 200, "co_phieu_nhap_kho": False},
    {"ma_gd": "GD-11", "ngay": "29/03", "nguoi_nhan": "Gia Hưng", "so_tien": 200, "co_phieu_nhap_kho": False},
    {"ma_gd": "GD-12", "ngay": "01/04", "nguoi_nhan": "Gia Hưng", "so_tien": 200, "co_phieu_nhap_kho": False},
]

# 2. Manh mối Tin học lớp 10: Hệ nhị phân 8-bit ASCII & Cắt/Đảo xâu Python (slicing [::-1])
PYTHON_LAB_DATA = {
    "ledger_preview": LEDGER_RECORDS,
    "audit_prompt": (
        "Hoàn thiện câu lệnh điều kiện Python `if` (tương đương truy vấn SQL lớp 11 `WHERE`) "
        "để lọc đúng các lệnh chuyển tiền sang Công ty Gia Hưng KHÔNG có phiếu nhập kho:"
    ),
    "receiver_options": ["Gia Hưng", "Thép Miền Nam", "Xi Măng Hà Tiên"],
    "receipt_options": [
        {"value": "False", "label": "False (Không có phiếu nhập kho)"},
        {"value": "True", "label": "True (Có phiếu nhập kho)"},
    ],
    "operator_options": [
        {"value": "and", "label": "and (Thỏa mãn đồng thời cả hai điều kiện)"},
        {"value": "or", "label": "or (Chỉ cần thỏa một trong hai điều kiện)"},
    ],
    "binary_clue": {
        "bits": ["01001011", "00111000"],
        "hint": "Tin học 10 · Đổi từng byte nhị phân 8-bit sang hệ thập phân rồi tra bảng ASCII (ví dụ: 'A'=65, 'K'=75, '0'=48, '8'=56).",
        "ascii_ref": [
            {"char": "H", "dec": 72, "bin": "01001000"},
            {"char": "K", "dec": 75, "bin": "01001011"},
            {"char": "5", "dec": 53, "bin": "00110101"},
            {"char": "8", "dec": 56, "bin": "00111000"},
        ],
    },
    "slicing_clue": {
        "raw": "4041_HNAH_0141",
        "code": (
            'log_ma = "4041_HNAH_0141"\n'
            'ngay_hen = log_ma[:4][::-1]     # Cắt 4 ký tự đầu rồi đảo ngược\n'
            'tai_khoan = log_ma[5:9][::-1]   # Cắt chỉ số 5..8 rồi đảo ngược\n'
            'gio_mo = log_ma[10:][::-1]      # Cắt từ chỉ số 10 đến hết rồi đảo ngược'
        ),
        "hint": "Tin học 10 · Trong Python, s[a:b] cắt xâu từ chỉ số a đến b-1, còn [::-1] đảo ngược toàn bộ xâu!",
    },
}

# ---------------------------------------------------------------------------
# CÂU ĐỐ 1: KHÁM HIỆN TRƯỜNG ẢNH (HOTSPOT FORENSIC MAGNIFIER)
# Tọa độ % khớp chính xác với các chi tiết thật trong scene_pills.jpg & scene_crime.jpg
# ---------------------------------------------------------------------------
FORENSIC_SCENES = [
    {
        "id": "pills_tray",
        "title": "Ảnh pháp y A · Hộp chia thuốc 7 ngày trên mặt đá",
        "image": "/img/scene_pills.jpg",
        "caption": "Rê đèn soi qua bức ảnh và bấm vào 2 điểm bất thường: viên thuốc ở ngăn thứ 7 (CN) và mép giấy góc trên trái.",
        "hotspots": [
            {
                "id": "F1",
                "x": 75,
                "y": 51,
                "label": "Ngăn Chủ Nhật (CN)",
                "code": "VẬT CHỨNG F1",
                "title": "Viên bầu dục K8 bị đánh tráo",
                "detail": "6 ngăn từ Thứ Hai đến Thứ Bảy đều là viên tròn trắng H5. Duy nhất ngăn thứ 7 (Chủ Nhật) bật nắp và chứa viên bầu dục trắng ngà mã K8.",
            },
            {
                "id": "F2",
                "x": 15,
                "y": 18,
                "label": "Mép hóa đơn nhà thuốc",
                "code": "VẬT CHỨNG F2",
                "title": "Hóa đơn MT-0304 · Công ty TNHH Gia Hưng",
                "detail": "Biên lai Nhà thuốc Minh Tâm ngày 03/04: mua 01 vỉ K8 tiền mặt nhưng xuất hóa đơn VAT đứng tên Công ty TNHH Gia Hưng (Nguyễn Thị Hạnh làm chủ).",
            },
        ],
    },
    {
        "id": "bed_floor",
        "title": "Ảnh pháp y B · Sàn gỗ dưới chân giường tầng 2",
        "image": "/img/scene_crime.jpg",
        "caption": "Soi luồng sáng dưới chân giường để thu giữ vật chứng rơi V2.",
        "hotspots": [
            {
                "id": "F3",
                "x": 53,
                "y": 70,
                "label": "Viên thuốc rơi cạnh mốc đồng",
                "code": "VẬT CHỨNG F3 (V2)",
                "title": "Viên K8 thứ hai rơi do thao tác run tay",
                "detail": "Viên bầu dục K8 thứ hai nằm sát chân giường chứng minh kẻ tráo thuốc đã đứng thao tác trực tiếp trong phòng ngủ với tâm lý cực kỳ hoảng loạn.",
            },
        ],
    },
]

# ---------------------------------------------------------------------------
# CÂU ĐỐ 2: SIMULACRA — KHÔI PHỤC TIN NHẮN BỊ VỠ (SCRAMBLED SHARDS)
# ---------------------------------------------------------------------------
CORRUPTED_CHAT_PUZZLE = {
    "thread_title": "0907 334 417 ↔ Chị Lan",
    "subtitle": "Dữ liệu xóa tạm ngày 12/04 bị hỏng 3 khối. Chọn đúng thứ tự 3 mảnh để Python khôi phục nguyên văn.",
    "context_slots": [
        {
            "slot": 1,
            "time": "12/04 · 20:14",
            "from": "0907 334 417",
            "hint": "Tin nhắn mở đầu trước khi Chị Lan cảm ơn rối rít.",
        },
        {
            "fixed": True,
            "time": "12/04 · 20:17",
            "from": "Chị Lan",
            "text": "Tôi mang ơn cô cả đời… nhưng viên thuốc kia có hại ông chủ không cô?",
        },
        {
            "slot": 2,
            "time": "12/04 · 20:18",
            "from": "0907 334 417",
            "hint": "Trả lời trực tiếp câu hỏi của Chị Lan về việc viên thuốc có hại hay không.",
        },
        {
            "slot": 3,
            "time": "12/04 · 20:19",
            "from": "0907 334 417",
            "hint": "Chỉ dẫn cụ thể thời điểm và ngăn thuốc cần đánh tráo vào chiều giỗ.",
        },
        {
            "fixed": True,
            "time": "13/04 · 14:18",
            "from": "0907 334 417",
            "text": "[ĐÃ THU HỒI] Xong chưa? Nhớ xóa sạch tin nhắn này đi.",
        },
    ],
    # Thứ tự hiển thị ban đầu cố ý xáo trộn (B, C, A); đáp án đúng là ["A", "B", "C"]
    "shards": [
        {"id": "B", "text": "Chỉ là thuốc ngủ mạnh cho ba mệt đỡ đi công chứng thứ Hai thôi, không hại gì đâu."},
        {"id": "C", "text": "Chiều giỗ chị lên phòng đổi đúng viên ngăn CN, xong việc em chuyển nốt phần còn lại."},
        {"id": "A", "text": "Tiền mổ tim cho thằng cu nhà chị em đã đặt cọc 80 triệu ở viện rồi. Em không để cháu thiếu đâu."},
    ],
}
CORRUPTED_CHAT_ANSWER = ["A", "B", "C"]

# ---------------------------------------------------------------------------
# CÂU ĐỐ 3: ĐỐI CHIẾU MỐC THỜI GIAN CAMERA VS LỜI KHAI (TIMELINE AUDIT)
# ---------------------------------------------------------------------------
TIMELINE_EVENTS = [
    {
        "id": "T_LAN",
        "time": "14:04 – 14:16",
        "cam": "CAM-02 · Hành lang tầng 2",
        "art": "cctv",
        "image": "/img/scene_cctv.jpg",
        "person": "Trương Thị Lan (áo bà ba xanh)",
        "camera_fact": "Camera ghi nhận ở trong phòng ngủ trống suốt 12 phút 08 giây.",
        "statement": "Lời khai TL-05: 'Tôi chỉ lên xếp gối khoảng hai ba phút rồi xuống bếp ngay.'",
    },
    {
        "id": "T_ANH_1",
        "time": "16:48 – 16:51",
        "cam": "CAM-02 · Hành lang tầng 2",
        "art": "cctv",
        "image": "/img/scene_cctv.jpg",
        "person": "Hồ Quốc Anh (sơ mi trắng)",
        "camera_fact": "Vào phòng 3 phút 12 giây, tay không đi vào, cầm tập hợp đồng đi ra.",
        "statement": "Lời khai TL-05: 'Chiều tôi ghé phòng ba lấy tập hợp đồng mất vài phút.'",
    },
    {
        "id": "T_MAI",
        "time": "19:30 – 19:31",
        "cam": "CAM-02 · Hành lang tầng 2",
        "art": "cctv",
        "image": "/img/scene_cctv.jpg",
        "person": "Hồ Thị Mai (áo đỏ trầm)",
        "camera_fact": "Bưng ấm trà gừng vào phòng đúng 38 giây rồi đóng cửa đi xuống.",
        "statement": "Lời khai TL-05: 'Tối 19:30 tôi mang trà gừng lên chưa tới một phút rồi ra.'",
    },
    {
        "id": "T_ANH_2",
        "time": "21:46 – 21:53",
        "cam": "CAM-04 · Đầu ngõ Tân An Hòa",
        "art": "alley",
        "image": "/img/scene_alley.jpg",
        "person": "Xe 51G-448.12 của Hồ Quốc Anh",
        "camera_fact": "Xe đậu tắt đèn cách cổng nhà 30m lúc 21:46; trạm phát sóng ghi nhận cuộc gọi 22 giây lúc 21:48.",
        "statement": "Tin nhắn Zalo 21:35: 'Vợ chồng anh về tới nhà Quận 7 (cách 18km) rồi nhé.'",
    },
]
TIMELINE_LIES_ANSWER = {"T_LAN", "T_ANH_2"}

# Dữ liệu Điện thoại hiện trường (Simulacra)
PHONE_DATA = {
    "owner": "Thiết bị trích xuất · Phòng Kỹ thuật hình sự",
    "status": "Tín hiệu yếu · Đã khôi phục 84% bộ nhớ xóa tạm",
    "zalo_family": {
        "thread": "Nhóm Zalo · Nhà Ông Phúc",
        "tag": "ĐỒNG BỘ ĐÁM MÂY",
        "messages": [
            {"from": "Hồ Thị Mai", "time": "08:12", "text": "Con vừa chia đủ thuốc H5 cho ba cả tuần tới CN rồi nha, chụp ảnh gửi cả nhà yên tâm."},
            {"from": "Hồ Quốc Anh", "time": "21:35", "text": "Vợ chồng anh về tới nhà bên Quận 7 rồi nhé, trời mưa to quá."},
            {"from": "Trương Thị Lan", "time": "22:16", "text": "Cậu Anh cô Mai ơi quay lại gấp!! Ông chủ nằm bất động trên giường rồi!!"},
        ],
    },
    "calls": [
        {
            "name": "Luật sư Trần Minh",
            "number": "0912 880 104",
            "time": "13/04 · 18:20",
            "duration": "02:14 · Hộp thư thoại đã gỡ băng",
            "transcript": "“Anh Phúc ơi, giữ sức khỏe tối nay nhé. Đúng 09:00 sáng ngày 14 tháng 04 (14/04) anh qua Văn phòng Công chứng Tân An để ký bản di chúc mới.”",
        },
        {
            "name": "Hồ Quốc Anh → 0907 334 417",
            "number": "Trạm BTS Tân An Hòa",
            "time": "13/04 · 21:48",
            "duration": "00:22 · Cuộc gọi đi",
            "transcript": "Định vị cột sóng xác nhận cuộc gọi phát đi ngay tại đầu ngõ Tân An Hòa — trùng khớp hoàn toàn với CAM-04.",
        },
        {
            "name": "Cấp cứu 115",
            "number": "115",
            "time": "13/04 · 22:18",
            "duration": "01:05 · Máy bàn phòng khách",
            "transcript": "Chị Lan gọi cấp cứu trong trạng thái hoảng loạn.",
        },
    ],
    "locked_note": {
        "id": "P1",
        "title": "Bản sao lưu tin nhắn đã xóa · 02/04",
        "locked_preview": "Tệp bị khóa bằng mã PIN 4 chữ số (DDMM — ngày công chứng di chúc mới trong TL-04 và Hộp thư thoại luật sư).",
        "pin_length": 4,
    },
}

# Bí mật chỉ nằm trên máy chủ Python (KHÔNG xuất trong /api/case)
PHONE_PIN_SECRET = "1404"
UNLOCKED_NOTE_P1 = {
    "id": "P1",
    "code": "DT-01 · GIẢI MÃ THÀNH CÔNG",
    "title": "Tin nhắn mật ngày 02/04 (Nguyễn Thị Hạnh → Hồ Quốc Anh)",
    "date": "02/04 · 14:32",
    "stamp": "BẰNG CHỨNG CHỦ MƯU",
    "summary": "22 phút sau khi mở trộm email luật sư, chính Hạnh nhắn cho Quốc Anh vạch kế hoạch ép chị Lan đổi thuốc trước ngày 14/04.",
    "content": [
        {"from": "Hạnh (0907 334 417)", "time": "14:32", "text": "Đại lý ba lấy lại hết rồi đó. Em vừa thấy email luật sư hẹn công chứng 09:00 ngày 14/04."},
        {"from": "Hạnh (0907 334 417)", "time": "14:33", "text": "1,8 tỷ chuyển sang Gia Hưng mà ba đưa ra công chứng kiểm toán thì cả hai vợ chồng đi tù. Còn đúng 12 ngày."},
        {"from": "Quốc Anh", "time": "14:38", "text": "Hay thôi anh về xin lỗi ba, trả dần… Đừng làm liều em ơi."},
        {"from": "Hạnh (0907 334 417)", "time": "14:40", "text": "Anh im đi để em lo. Bà Lan đang kẹt tiền mổ tim cho cháu. Tối giỗ anh chỉ cần canh ngoài đầu ngõ, còn lại để em tính."},
    ],
}

# 3 mối nối Dây Đỏ cốt lõi (kiểm tra bằng frozenset trong Python)
BOARD_PINS = [
    {"id": "S1", "label": "TL-01 · Pháp y K8", "sub": "Tử vong do viên K8, rơi viên V2", "x": 16, "y": 24},
    {"id": "S2", "label": "TL-02 · Hóa đơn K8", "sub": "Công ty Gia Hưng (Hạnh) mua K8", "x": 50, "y": 17},
    {"id": "S3", "label": "TL-03 · Camera", "sub": "Lan 12p08s · Xe Anh đậu ngõ 21:46", "x": 84, "y": 24},
    {"id": "S5", "label": "TL-05 · Lời khai", "sub": "Lan khai 2-3p · Hạnh dùng 0907 334 417", "x": 82, "y": 76},
    {"id": "S4", "label": "TL-04 · Di chúc", "sub": "Cắt đại lý Quốc Anh · 1,8 tỷ rút ruột", "x": 18, "y": 76},
    {"id": "S6", "label": "TL-06 · Email 02/04", "sub": "Hạnh mở trộm email lúc 14:10", "x": 50, "y": 82},
]

RED_STRING_RULES = [
    {
        "id": "link_poison",
        "pair": frozenset({"S1", "S2"}),
        "title": "Nguồn gốc viên thuốc độc K8",
        "insight": "Pháp y xác định ông Phúc chết vì viên K8 không thuộc toa H5; hóa đơn MT-0304 chứng minh chính Công ty TNHH Gia Hưng của Nguyễn Thị Hạnh đã mua lô K8 này.",
    },
    {
        "id": "link_swap",
        "pair": frozenset({"S3", "S5"}),
        "title": "Bác bỏ hai lời khai ngoại phạm",
        "insight": "Chị Lan khai vào phòng 2–3 phút nhưng CAM-02 ghi 12 phút 08 giây — đủ thời gian đánh tráo viên K8. Quốc Anh khai đã về Quận 7 lúc 21:35 nhưng CAM-04 ghi xe anh vẫn đậu đầu ngõ lúc 21:46.",
    },
    {
        "id": "link_mastermind",
        "pair": frozenset({"S4", "S6"}),
        "title": "Động cơ & Kẻ biết trước hạn chót",
        "insight": "Di chúc mới sẽ tước đại lý và lộ 1,8 tỷ chuyển sang Gia Hưng. Bà Hạnh là người duy nhất ở văn phòng mở trộm email luật sư lúc 14:10 ngày 02/04 khi Quốc Anh đang ở Long Thành.",
    },
]

# 4 Nghi phạm / Nhân chứng (kèm chân dung chiaroscuro chuẩn The Witnesses)
SUSPECTS = [
    {
        "id": "lan",
        "name": "Trương Thị Lan",
        "role": "Người giúp việc 18 năm · 51 tuổi",
        "portrait": "lan",
        "image": "/img/portrait_lan.jpg",
        "alibi": "Khai chỉ lên phòng xếp gối 2–3 phút buổi chiều, không đụng hộp thuốc.",
        "opening": "Thưa anh… tôi ở nhà ông chủ gần hai chục năm, ông thương tôi lắm. Chiều đó tôi chỉ lên xếp cái gối rồi xuống phụ bếp ngay thôi mà…",
        "suggestions": [
            "Camera hành lang ghi chị ở trong phòng 12 phút 08 giây, sao chị khai có 2-3 phút?",
            "Số điện thoại 0907 334 417 nhắn tin đặt cọc 80 triệu mổ tim cho cháu chị là ai?",
            "Viên K8 rơi dưới chân giường là chị làm rơi khi đổi thuốc ngăn Chủ Nhật đúng không?"
        ],
    },
    {
        "id": "quoc_anh",
        "name": "Hồ Quốc Anh",
        "role": "Con trai cả · 42 tuổi",
        "portrait": "quoc_anh",
        "image": "/img/portrait_quoc_anh.jpg",
        "alibi": "Khai 21:00 lái xe về Quận 7, 21:35 nhắn nhóm Zalo đã tới nhà.",
        "opening": "Ba tôi có bệnh tim nhiều năm rồi, tối qua trời mưa lạnh nên trở nặng. Tôi là con trưởng, lo hậu sự chưa xong mà các anh cứ nghi ngờ người trong nhà…",
        "suggestions": [
            "21:35 anh nhắn đã về Quận 7, sao 21:46 camera đầu ngõ vẫn quay thấy xe 51G-448.12?",
            "9 lệnh chuyển 1,8 tỷ sang Công ty Gia Hưng không có phiếu nhập kho là sao?",
            "Ngày 02/04 vợ anh đã nhắn gì cho anh về bản di chúc mới?"
        ],
    },
    {
        "id": "hanh",
        "name": "Nguyễn Thị Hạnh",
        "role": "Vợ Quốc Anh · Giám đốc Gia Hưng · 40 tuổi",
        "portrait": "hanh",
        "image": "/img/portrait_hanh.jpg",
        "alibi": "Khai không biết chuyện đổi di chúc và chưa từng nhắn riêng chị Lan.",
        "opening": "Chào cán bộ. Tôi chỉ là con dâu, chuyện đại lý hay di chúc của ba chồng tôi không can dự. Anh có bằng chứng gì cụ thể thì cứ đặt thẳng lên bàn.",
        "suggestions": [
            "Sao hóa đơn MT-0304 mua viên K8 lại xuất tên Công ty TNHH Gia Hưng của chị?",
            "Số 0907 334 417 chị ghi trong biên bản chính là số nhắn ép chị Lan đổi thuốc?",
            "14:10 ngày 02/04 chị mở trộm email luật sư rồi nhắn 'còn đúng 12 ngày' phải không?"
        ],
    },
    {
        "id": "mai",
        "name": "Hồ Thị Mai",
        "role": "Con gái thứ hai · 39 tuổi",
        "portrait": "mai",
        "image": "/img/portrait_mai.jpg",
        "alibi": "08:12 chụp ảnh hộp thuốc đủ H5; 19:30 mang trà gừng lên đúng 38 giây.",
        "opening": "Sáng hôm đó tôi tự tay chia đủ 7 viên H5 tròn trắng rồi chụp gửi nhóm Zalo… Làm sao ngăn Chủ Nhật lại biến thành viên thuốc lạ được? Xin anh làm cho ra lẽ.",
        "suggestions": [
            "Chị có biết ba định chia 40% đại lý Phúc Thịnh cho chị trong di chúc mới không?",
            "Trong nhà ai là người hay gặp riêng chị Lan gần đây nhất?",
            "Ba có thói quen đặt mật khẩu ghi chú điện thoại theo quy luật gì không?"
        ],
    },
]

# Hồ sơ bí mật phía server cho Gemini Prompt Engineering & hệ thống Python TF-IDF fallback
SUSPECT_PROFILES = {
    "lan": {
        "persona": (
            "Bạn nhập vai bà Trương Thị Lan (51 tuổi, người giúp việc trung thành 18 năm nhà ông Hồ Văn Phúc). "
            "Giọng Việt Nam chân chất, run sợ, hay ngập ngừng và dằn vặt lương tâm."
        ),
        "truth": (
            "Sự thật: Cháu ngoại chị bị bệnh tim cần mổ gấp. Tối 12/04, bà Nguyễn Thị Hạnh (SĐT 0907 334 417) "
            "đặt cọc 80 triệu viện phí và đưa 2 viên K8, nói dối đó chỉ là 'thuốc ngủ mạnh' để ông Phúc mệt không đi "
            "công chứng sáng Thứ Hai. Lúc 14:04 ngày 13/04, chị lên phòng 12 phút 08 giây, tay run đánh rơi 1 viên dưới chân giường (V2) "
            "và thay viên còn lại vào ngăn Chủ Nhật. Chị hoàn toàn không biết đó là thuốc độc gây tử vong."
        ),
        "rules": (
            "- Nếu người chơi CHƯA đưa chứng cứ Camera (S3/T1) hoặc tin nhắn 0907 334 417 (P0/S5), chị chối quanh co, nói chỉ dọn phòng 2-3 phút.\n"
            "- Khi người chơi chỉ ra camera 12 phút 08 giây HOẶC tin nhắn 80 triệu từ 0907 334 417: chị bật khóc, "
            "thú nhận đã đổi viên thuốc ngăn CN theo lời bà Hạnh nhưng khăng khăng bị lừa đó chỉ là thuốc ngủ."
        ),
    },
    "quoc_anh": {
        "persona": (
            "Bạn nhập vai Hồ Quốc Anh (42 tuổi, con trai cả). Bề ngoài cố giữ vẻ điềm tĩnh kiểu doanh nhân, "
            "nhưng thực chất yếu bóng vía, dễ lúng túng khi bị dồn bằng số liệu chính xác."
        ),
        "truth": (
            "Sự thật: Quốc Anh đã duyệt chuyển 1,8 tỷ (9 lệnh x 200 triệu) từ đại lý sang Công ty Gia Hưng của vợ để bù lỗ. "
            "Ngày 02/04 khi anh ở công trình Long Thành, vợ anh (Hạnh) mở trộm email luật sư rồi nhắn tin báo ông Phúc sắp "
            "cắt di chúc sáng 14/04. Quốc Anh từng muốn xin lỗi ba nhưng Hạnh gạt đi và tự sắp đặt vụ đổi thuốc. "
            "Tối 13/04, Quốc Anh nhắn giả 'đã về Quận 7' lúc 21:35 nhưng thực ra đậu xe ngoài đầu ngõ 21:46–21:53 để canh chừng và gọi báo Hạnh."
        ),
        "rules": (
            "- Nếu chưa bị đối chất bằng camera đầu ngõ (S3/T1) hoặc sao kê 1,8 tỷ (S4): anh chối, bảo về Quận 7 từ 21:00.\n"
            "- Nếu bị chất vấn bằng camera đầu ngõ 21:46 hoặc sao kê 1,8 tỷ: anh đổ mồ hôi, thừa nhận nợ nần và đậu xe đầu ngõ đợi tin.\n"
            "- Nếu bị đối chất bằng tin nhắn mật giải mã ngày 02/04 (P1): anh suy sụp, thừa nhận chính Hạnh lên toàn bộ kế hoạch, còn anh chỉ biết trước và canh chừng."
        ),
    },
    "hanh": {
        "persona": (
            "Bạn nhập vai Nguyễn Thị Hạnh (40 tuổi, vợ Quốc Anh, giám đốc Công ty TNHH Gia Hưng). "
            "Sắc sảo, lạnh lùng, tính toán, nói ngắn gọn, tự tin và hay phản đòn bằng lý lẽ."
        ),
        "truth": (
            "Sự thật: Hạnh là CHỦ MƯU duy nhất lên kế hoạch sát hại ông Phúc. 14:10 ngày 02/04 khi Quốc Anh ở Long Thành, "
            "Hạnh mở trộm email luật sư trên máy văn phòng, biết lịch công chứng 09:00 ngày 14/04. Lúc 14:32 Hạnh nhắn tin "
            "ép Quốc Anh im lặng ('còn đúng 12 ngày'). Ngày 03/04 Hạnh dùng pháp nhân Công ty Gia Hưng mua viên K8 ở nhà thuốc Minh Tâm. "
            "Tối 12/04 Hạnh dùng chính số 0907 334 417 khống chế chị Lan bằng 80 triệu tiền mổ tim để ép đổi thuốc ngăn CN."
        ),
        "rules": (
            "- Giữ thái độ lạnh lùng, phủ nhận mọi cáo buộc nếu người chơi chỉ hỏi chung chung.\n"
            "- Nếu chỉ đưa 1 chứng cứ đơn lẻ (chỉ S2 hoặc chỉ S6), chị ta vẫn tìm lý do chối (đổ cho nhân viên mua thuốc bổ, nói ghé ký giấy tờ).\n"
            "- CHỈ KHI bị đối chất bằng tin nhắn giải mã (P1) HOẶC ghép từ 2 bằng chứng đanh thép (S2 hóa đơn Gia Hưng + P0/S5 số 0907 334 417 + S6 email): "
            "vẻ lạnh lùng mới rạn nứt, buông câu thừa nhận cay nghiệt rằng nếu không chặn trước sáng 14/04 thì 1,8 tỷ sẽ đẩy cả hai vợ chồng vào tù."
        ),
    },
    "mai": {
        "persona": (
            "Bạn nhập vai Hồ Thị Mai (39 tuổi, con gái thứ hai). Chân thành, đau buồn vì mất ba, "
            "hợp tác hết mình với công an và tinh ý nhận ra sự bất thường trong gia đình."
        ),
        "truth": (
            "Sự thật: Mai hoàn toàn vô tội. Sáng 13/04 lúc 08:12 cô chia đủ 7 viên tròn trắng H5 và chụp gửi nhóm Zalo. "
            "Tối 19:30 cô mang trà gừng lên đúng 38 giây rồi ra ngay. Cô từng khuyên ba đừng làm căng chuyện tài sản. "
            "Cô biết chị dâu (Hạnh) nắm sổ sách Gia Hưng và từng thấy chị Hạnh gọi riêng chị Lan hỏi thăm chuyện bệnh tim của cháu."
        ),
        "rules": (
            "- Luôn hợp tác, đưa ra chi tiết chân thực giúp người chơi suy luận.\n"
            "- Không nói toạc đáp án cuối cùng, nhưng có thể nhắc người chơi kiểm tra hộp thuốc, hộp thư thoại luật sư (mã PIN DDMM) và số điện thoại bà Hạnh."
        ),
    },
}

# Bộ dữ liệu trả lời dự phòng Python TF-IDF (khi chưa nhập Gemini API Key)
TFIDF_BANK = {
    "lan": [
        {
            "questions": ["camera", "12 phut", "o trong phong lau", "thoi gian", "hai ba phut", "noi doi"],
            "clue": "S3",
            "answer": "Tôi… tôi chỉ lên xếp chăn gối một chút thôi mà, chắc đồng hồ camera chạy nhầm chứ làm gì lâu thế.",
            "revealed": "Chị Lan tái mặt, hai tay bấu chặt vạt áo bà ba: 'Trời ơi… đúng là tôi ở trong phòng hơn mười hai phút. Tay tôi run quá làm rơi một viên xuống chân giường… Nhưng cô ấy thề với tôi đó chỉ là thuốc ngủ mạnh thôi!'",
        },
        {
            "questions": ["0907", "334", "417", "tin nhan", "tien mo tim", "80 trieu", "chau", "ai nhan", "ai ep"],
            "clue": "S5",
            "answer": "Tôi già rồi có biết nhắn tin gì đâu… Cháu tôi nằm viện thì tự gia đình tôi xoay xở thôi.",
            "revealed": "Nước mắt chị Lan rơi lã chã: 'Là cô Hạnh! Số 0907 334 417 là của cô Hạnh vợ cậu Anh. Cô ấy đặt cọc 80 triệu mổ tim cho cháu tôi rồi đưa viên thuốc bảo chiều giỗ thay vào ngăn Chủ Nhật… Nếu tôi biết là thuốc độc, có chết tôi cũng không làm!'",
        },
        {
            "questions": ["vien thuoc", "k8", "hop thuoc", "ngan chu nhat", "doi thuoc", "trao thuoc", "v2"],
            "clue": "S1",
            "answer": "Thuốc của ông chủ sáng cô Mai đã chia sẵn rồi, tôi đâu có dám đụng vào.",
            "revealed": "Chị Lan run giọng: 'Viên thuốc bầu dục cô Hạnh đưa nhìn hơi khác viên tròn H5, cô ấy dặn đổi đúng ngăn Chủ Nhật để ông chủ mệt không đi công chứng sáng Thứ Hai. Tôi run quá làm rơi một viên xuống chân giường…'",
        },
    ],
    "quoc_anh": [
        {
            "questions": ["camera", "dau ngo", "21:46", "21:35", "quan 7", "o to", "51g", "ve nha"],
            "clue": "S3",
            "answer": "Tôi ăn giỗ xong là lái thẳng về Quận 7 từ 21 giờ, 21 giờ 35 đã nhắn vào nhóm Zalo rồi đấy.",
            "revealed": "Quốc Anh sững lại vài giây rồi thở hắt ra: 'Được… tôi có vòng xe lại đậu tắt đèn đầu ngõ lúc 21:46. Tôi sốt ruột muốn biết tình hình trong nhà, gọi cho Hạnh 22 giây rồi đi. Nhưng tôi không hề bước vào phòng ba!'",
        },
        {
            "questions": ["1,8 ty", "1.8 ty", "gia hung", "sao ke", "di chuc", "dai ly", "chuyen tien", "rut ruot"],
            "clue": "S4",
            "answer": "Chuyện làm ăn giữa đại lý và công ty vợ tôi chỉ là tạm ứng hàng hóa, có gì mà các anh phải làm căng?",
            "revealed": "Giọng Quốc Anh hạ thấp, đầy bất an: 'Đúng là 9 lệnh 1,8 tỷ đó tôi duyệt chuyển sang Gia Hưng để bù lỗ. Tôi biết ba định thu hồi đại lý sáng Thứ Hai… nhưng tôi không phải kẻ nghĩ ra chuyện hạ độc ba mình!'",
        },
        {
            "questions": ["hanh", "vo anh", "02/04", "1404", "tin nhan", "chu muu", "email", "long thanh"],
            "clue": "P1",
            "answer": "Vợ tôi bận việc công ty Gia Hưng, cô ấy có liên quan gì tới chuyện di chúc đâu.",
            "revealed": "Nhìn thấy đoạn tin nhắn giải mã ngày 02/04, Quốc Anh ôm đầu: 'Tôi đã bảo cô ấy hay là về xin lỗi ba rồi… Nhưng Hạnh đọc trộm email luật sư lúc tôi đi Long Thành, rồi cô ấy tự mua K8, tự tìm chị Lan. Cô ấy chỉ bảo tôi tối giỗ đậu xe ngoài ngõ canh chừng!'",
        },
    ],
    "hanh": [
        {
            "questions": ["hoa don", "k8", "nha thuoc", "minh tam", "03/04", "gia hung", "mua thuoc", "mt-0304"],
            "clue": "S2",
            "answer": "Công ty Gia Hưng mua đồ văn phòng, thực phẩm bổ trợ cho nhân viên là chuyện thường, sao tôi nhớ từng hóa đơn lẻ được.",
            "revealed": "Ánh mắt Hạnh thoáng lạnh: 'Hóa đơn MT-0304 ghi rõ thực phẩm bổ trợ, có chữ nào ghi thuốc độc đâu? Nhân viên công ty tôi đi mua, cán bộ đừng vội quy chụp.'",
        },
        {
            "questions": ["0907", "334", "417", "chi lan", "tin nhan", "mo tim", "80 trieu", "khong che"],
            "clue": "S5",
            "answer": "Tôi với chị Lan chỉ xã giao mỗi dịp giỗ chạp, chưa bao giờ nhắn tin riêng hay nhờ vả gì.",
            "revealed": "Hạnh siết nhẹ cổ áo vest, giọng cứng lại: 'Cho dù tôi có thương cháu chị ấy mà giúp tiền viện phí thì cũng là làm phúc. Không có bằng chứng nào nói tôi xúi chị ấy hại ba chồng.'",
        },
        {
            "questions": ["email", "luat su", "02/04", "14:10", "14:32", "1404", "con 12 ngay", "di chuc", "chu muu"],
            "clue": "P1",
            "answer": "Tôi không hề biết ba định sửa di chúc. Chuyện tài sản nhà chồng tôi chưa bao giờ tò mò.",
            "revealed": "Nghe nhắc đến email lúc 14:10 và dòng tin nhắn 'còn đúng 12 ngày', vẻ bình thản của Hạnh vỡ vụn. Chị ta im lặng hồi lâu rồi nhếch môi lạnh buốt: 'Ông ấy định sáng Thứ Hai lôi 1,8 tỷ ra công chứng đẩy cả hai vợ chồng tôi vào tù… Nếu không chặn lại trước sáng 14/04 thì chúng tôi mất trắng tất cả!'",
        },
    ],
    "mai": [
        {
            "questions": ["hop thuoc", "h5", "08:12", "zalo", "tra gung", "19:30", "38 giay"],
            "clue": "S1",
            "answer": "Sáng 08:12 tôi tự tay chia đủ 7 viên tròn trắng H5 rồi chụp ảnh gửi nhóm Zalo. Tối 19:30 tôi mang trà gừng lên chưa tới một phút rồi xuống ngay, lúc đó ba vẫn tỉnh táo.",
            "revealed": "Mai gật đầu chắc chắn: 'Sáng 08:12 chắc chắn cả 7 ngăn đều là viên tròn H5. Nếu ngăn Chủ Nhật thành viên bầu dục K8 và còn rơi viên V2 dưới chân giường, nghĩa là ai đó đã lén đổi thuốc ngay buổi chiều!'",
        },
        {
            "questions": ["di chuc", "40%", "tai san", "quoc anh", "hanh", "gia hung", "pin", "mat ma", "mat khau"],
            "clue": "S4",
            "answer": "Tôi từng khuyên ba đừng đổi di chúc đột ngột kẻo anh em sứt mẻ. Còn chị Hạnh mới là người cực kỳ nhạy cảm mỗi lần nghe nhắc tới sổ sách Gia Hưng.",
            "revealed": "Mai hạ giọng: 'Ba rất cẩn thận, mật khẩu ghi chú trên điện thoại ba hay đặt 4 chữ số DDMM theo ngày hẹn quan trọng nhất. Anh nghe lại hộp thư thoại của Luật sư Minh lúc 18:20 xem!'",
        },
        {
            "questions": ["chi lan", "chau", "benh vien", "nghi ngo", "ai"],
            "clue": "S3",
            "answer": "Chị Lan thương ba tôi thật lòng, nhưng mấy tuần nay chị lo cuống lên vì tiền mổ tim cho cháu ngoại. Tôi từng thấy chị Hạnh gọi riêng chị Lan ra nói nhỏ ngoài hiên.",
            "revealed": "Mai nhớ ra ngay: 'Chiều giỗ chị Lan lên phòng lâu bất thường, còn anh Quốc Anh thì cứ nhìn đồng hồ rồi nhắn tin liên tục. Anh nhớ kiểm tra số điện thoại của chị Hạnh trong biên bản TL-05 nhé.'",
        },
    ],
}

FALLBACK_REPLY = {
    "lan": "Tôi… tôi rối quá không nhớ rõ chuyện đó. Cán bộ thử hỏi thẳng về thời gian camera hành lang, viên K8 hoặc số 0907 334 417 xem…",
    "quoc_anh": "Cán bộ hỏi thẳng vào hồ sơ đi — như giờ tôi lái xe về, sao kê 1,8 tỷ Gia Hưng hay tin nhắn ngày 02/04 ấy.",
    "hanh": "Tôi không trả lời những suy đoán mơ hồ. Nếu anh có hóa đơn Gia Hưng, email 02/04 hay tin nhắn cụ thể thì hãy đặt lên bàn.",
    "mai": "Chuyện đó tôi không rõ lắm, nhưng anh có thể hỏi tôi về hộp thuốc lúc 08:12, chị Lan, hoặc cách ba đặt mật mã ghi chú điện thoại.",
}

# Tùy chọn Phiếu Kết Luận Phá Án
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
        {"id": "S1", "label": "TL-01 · Giám định độc chất viên K8 & V2"},
        {"id": "S2", "label": "TL-02 · Hóa đơn MT-0304 Công ty Gia Hưng mua K8"},
        {"id": "S3", "label": "TL-03 · Camera hành lang 12p08s & đầu ngõ 21:46"},
        {"id": "S4", "label": "TL-04 · Dự thảo Di chúc & 1,8 tỷ chuyển khống"},
        {"id": "S5", "label": "TL-05 · SĐT 0907 334 417 của Hạnh trùng tin nhắn"},
        {"id": "S6", "label": "TL-06 · Email luật sư bị mở trộm 14:10 ngày 02/04"},
        {"id": "P1", "label": "DT-01 · Tin nhắn mật giải mã trên điện thoại"},
    ],
}

MASTERMIND_KEY_PROOFS = {"S2", "S5", "S6", "P1"}

EPILOGUE = (
    "HỒ SƠ ĐÃ KHÉP · KẾT LUẬN CHÍNH THỨC CỦA THƯỢNG ÚY NGUYỄN ĐĂNG KHOA\n\n"
    "14:10 ngày 02/04, Nguyễn Thị Hạnh mở trộm email luật sư trên máy văn phòng đại lý khi Quốc Anh đang ở Long Thành, "
    "biết ông Phúc sẽ ký di chúc mới lúc 09:00 sáng 14/04 và phanh phui 1,8 tỷ chuyển khống sang Công ty TNHH Gia Hưng. "
    "22 phút sau, Hạnh gạt bỏ ý định dừng lại của chồng và tự tay lên kế hoạch.\n\n"
    "Ngày 03/04, Hạnh dùng pháp nhân Gia Hưng mua viên K8 (hóa đơn MT-0304) rồi dùng chính số 0907 334 417 khống chế "
    "bà Trương Thị Lan bằng 80 triệu đặt cọc mổ tim cho cháu ngoại, lừa bà rằng đó chỉ là thuốc ngủ mạnh. "
    "Chiều giỗ 13/04, bà Lan ở trong phòng 12 phút 08 giây để đánh tráo viên thuốc ngăn Chủ Nhật và run tay làm rơi viên V2 dưới chân giường. "
    "Tối cùng ngày, Quốc Anh giả vờ nhắn đã về Quận 7 nhưng vẫn đậu xe tắt đèn đầu ngõ canh chừng lúc 21:46.\n\n"
    "Trước chuỗi chứng cứ khớp nhau tuyệt đối từ pháp y, hộp thuốc, tin nhắn khôi phục, camera và tệp giải mã điện thoại, "
    "Nguyễn Thị Hạnh cùng Hồ Quốc Anh đã ký biên bản nhận tội."
)


def public_case_payload(gemini_server_ready=False):
    """Trả về dữ liệu công khai cho trình duyệt (không rò rỉ đáp án mật hay mã PIN)."""
    return {
        "meta": CASE_META,
        "documents": DOCUMENTS,
        "forensic_scenes": FORENSIC_SCENES,
        "python_lab": PYTHON_LAB_DATA,
        "corrupted_chat": CORRUPTED_CHAT_PUZZLE,
        "timeline_events": TIMELINE_EVENTS,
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
