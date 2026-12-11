"""Dữ liệu vụ án 'Hồ sơ 01: Mâm Cơm Cho Người Chưa Đi' (Kinh dị tâm lý · Trinh thám · Tin học lớp 10-11).

Toàn bộ dữ liệu được tổ chức bằng các cấu trúc Python cơ bản:
- dict (từ điển): thông tin vụ án, tài liệu, điểm soi hiện trường, hồ sơ nghi phạm.
- list (danh sách): mốc thời gian camera, mảnh tin nhắn vỡ Simulacra, bảng sao kê 12 dòng.
- set / frozenset (tập hợp): luật nối dây đỏ, mốc mâu thuẫn camera, tập bằng chứng phá án.
"""

CASE_META = {
    "code": "HỒ SƠ 01 · ĐÊM GIỖ THỨ BẢY · TÂN AN HÒA",
    "title": "Mâm Cơm Cho Người Chưa Đi",
    "subtitle": "7 năm sau đêm bé Thiên An (9 tuổi) mất tích, ông Hồ Văn Phúc tắt thở trên giường tầng 2 trong đêm giỗ thứ 7 — mắt mở trừng nhìn ra khe cửa hé mở, dưới chân giường hằn vết chân ướt cỡ trẻ em.",
    "location": "Số 14 hẻm Tân An Hòa · 22:15 · Đêm mưa giông 13/04",
    "lead_officer": "Thượng úy Nguyễn Đăng Khoa",
    "hook": (
        "Người nhà run rẩy nói 'bé An đã về đón ông nội'. Nhưng sáng mai 09:00 ngày 14/04 — đúng tròn 7 năm "
        "ngày cháu gái biến mất — ông Phúc hẹn công chứng bản di chúc mới và nộp hồ sơ phanh phui một bí mật "
        "chôn giấu dưới tầng hầm."
    ),
    "pin_hint": "Mã PIN 4 chữ số (DDMM) là ngày định mệnh của bé Thiên An & buổi hẹn công chứng di chúc mới — xuất hiện trong TL-04, Hộp thư thoại 18:20 và bài giải mã Python Tab 02.",
}

# 6 tài liệu hồ sơ cốt lõi (kèm 6 ảnh chụp hiện trường dark-noir khớp từng tài liệu)
DOCUMENTS = [
    {
        "id": "S1",
        "code": "TL-01 · PHÁP Y",
        "category_label": "Hiện trường & Độc chất",
        "title": "Biên bản khám nghiệm phòng tầng 2 & Vết chân ướt 19cm",
        "date": "14/04 · 01:20",
        "stamp": "KHÔNG PHẢI MA ÁM",
        "art": "scene",
        "image": "/img/scene_crime.jpg",
        "photo_caption": "HIỆN TRƯỜNG TẦNG 2 · VẬT CHỨNG V2 (VIÊN K8) & VẾT CHÂN ƯỚT CẠNH GIƯỜNG",
        "summary": "Bác bỏ 'chết khiếp vì gặp ma'. Trong dạ dày và dưới chân giường phát hiện viên an thần liều tử vong mã K8 cùng chiếc loa siêu nhỏ phát tiếng hát ru.",
        "highlights": [
            "Tư thế tử vong ám ảnh: mắt ông Phúc mở trừng nhìn khe cửa hé, tay nắm chặt bức vẽ sáp đỏ nhàu nát của bé Thiên An.",
            "Trên sàn gỗ cạnh giường có 3 dấu chân ướt cỡ 19cm (giống chân trẻ 9 tuổi), nhưng giám định xác định in từ đế giày vải cũ nhúng nước mưa.",
            "Vật chứng V2 dưới chân giường: 01 viên bầu dục trắng ngà khắc mã K8 rơi khi thao tác run tay, nằm cạnh 01 chiếc loa siêu nhỏ phát tiếng gõ kính & hát ru.",
            "Độc chất học: ông Phúc tử vong lúc 21:30–22:00 do suy hô hấp & trụy mạch cấp từ viên K8 bị đánh tráo vào ngăn Chủ Nhật."
        ],
        "body": (
            "Suốt 7 năm kể từ đêm mưa 14/04/2019 bé Hồ Thiên An (9 tuổi) biến mất, đêm nào trời trở gió ông Hồ Văn Phúc (68 tuổi) "
            "cũng tự tay nấu một chén canh chua cá lóc không ớt đặt cạnh đôi đũa trống trong phòng tầng 2, rồi để hé cánh cửa gỗ đúng ba ngón tay — "
            "chỉ vì khi còn nhỏ bé An sợ tối, cứ ôm cổ ông thì thầm: 'Ông đừng đóng kín cửa nhé, An sợ bóng tối lắm...'\n\n"
            "22:15 đêm giỗ thứ 7, ông Phúc tắt thở trên giường với đôi mắt mở trừng nhìn ra khe cửa hé, bàn tay lạnh ngắt nắm chặt một tờ tranh sáp đỏ nhàu nát. "
            "Cả nhà kinh hãi nhìn 3 dấu chân ướt cỡ 19cm trên sàn gỗ và tin 'bé An về đón ông'. Nhưng Thượng úy Khoa lập tức niêm phong hiện trường: "
            "dưới chân giường có một viên thuốc bầu dục lạ (V2, mã K8) nằm sát một chiếc loa tí hon đang phát đi phát lại 3 tiếng gõ kính rợn người."
        ),
    },
    {
        "id": "S2",
        "code": "TL-02 · Y TẾ",
        "category_label": "Toa thuốc & Hóa đơn",
        "title": "Toa tim mạch gốc & Hóa đơn mua viên K8 ngày 03/04",
        "date": "03/04 · 19:40",
        "stamp": "HÓA ĐƠN GIA HƯNG",
        "art": "pills",
        "image": "/img/scene_pills.jpg",
        "photo_caption": "HỘP CHIA THUỐC 7 NGÀY · 6 VIÊN H5 TRÒN VS 1 VIÊN K8 NGĂN CHỦ NHẬT",
        "summary": "Sáng 08:12 cả 7 ngăn đều là viên tròn H5. Nhưng hóa đơn MT-0304 ngày 03/04 lộ rõ Công ty TNHH Gia Hưng của Nguyễn Thị Hạnh đã mua vỉ K8.",
        "highlights": [
            "Toa bác sĩ tim mạch 28/03: chỉ uống viên tròn trắng H5 (1 viên/tối). Tuyệt đối cấm dùng thuốc ức chế hô hấp như K8.",
            "08:12 sáng 13/04: Hồ Thị Mai tự tay chia đủ 7 viên H5 và chụp ảnh gửi nhóm Zalo gia đình.",
            "Hóa đơn MT-0304 tại Nhà thuốc Minh Tâm (03/04): mua 01 vỉ K8 (thuốc an thần ức chế hô hấp cực mạnh, gây cảm giác ngạt thở như lên cơn hen cấp).",
            "Đơn vị xuất hóa đơn VAT: Công ty TNHH Gia Hưng — Giám đốc kiêm chủ sở hữu: Nguyễn Thị Hạnh."
        ],
        "body": (
            "Ảnh chụp hộp chia thuốc lúc 08:12 sáng 13/04 khẳng định cả 7 ngăn đều là viên tròn trắng H5. "
            "Như vậy, viên độc dược K8 chỉ có thể bị đánh tráo vào ngăn Chủ Nhật trong khoảng 08:13 đến 21:30 tối giỗ.\n\n"
            "Điều khiến đội pháp y rùng mình là cơ chế của K8: nó không giết ngay mà gây ức chế hô hấp, ảo giác thính giác và cảm giác ngạt thở dữ dội — "
            "giống hệt nỗi đau của một đứa trẻ lên cơn hen suyễn trong bóng tối. Lần theo số lô tem nhị phân, cảnh sát thu được "
            "hóa đơn MT-0304 ngày 03/04 xuất khấu trừ thẳng cho Công ty TNHH Gia Hưng của Nguyễn Thị Hạnh."
        ),
    },
    {
        "id": "S3",
        "code": "TL-03 · GIÁM SÁT",
        "category_label": "Camera hành lang & Đầu ngõ",
        "title": "Trích xuất Camera CAM-02 (hành lang tầng 2) & CAM-04 (đầu ngõ)",
        "date": "13/04 · 14:00–22:00",
        "stamp": "2 LỜI KHAI DỐI",
        "art": "cctv",
        "image": "/img/scene_cctv.jpg",
        "photo_caption": "● REC CAM-02 · HÀNH LANG TẦNG 2 · NHIỄU SÓNG LÚC 14:04 → 14:16",
        "summary": "Không có bóng ma nào lên tầng 2. Bà Lan ở trong phòng trống 12 phút 08 giây, còn xe Quốc Anh đậu tắt đèn dưới mưa đầu ngõ lúc 21:46.",
        "highlights": [
            "14:04–14:16 (CAM-02): Bà Trương Thị Lan (áo bà ba xanh) ôm túi vải bước vào phòng ông Phúc suốt 12 phút 08 giây, lúc đi ra tay run bần bật và ngoái lại khóc.",
            "16:48–16:51 (CAM-02): Hồ Quốc Anh (sơ mi trắng) vào phòng 3 phút 12 giây, lấy tập hợp đồng rồi xuống ngay.",
            "19:30–19:31 (CAM-02): Hồ Thị Mai mang ấm trà gừng lên đặt bàn, trò chuyện 38 giây rồi khép cửa rời đi.",
            "21:46–21:53 (CAM-04 Đầu ngõ): Xe 51G-448.12 của Quốc Anh dừng tắt đèn cách cổng 30m trong mưa tầm tã, dù 21:35 anh nhắn nhóm đã 'về tới Quận 7'."
        ],
        "body": (
            "Suốt ngày 13/04 sau 08:12, hành lang tầng 2 chỉ có đúng 3 lượt người mở cửa phòng ông Phúc. "
            "Đáng sợ nhất là khung hình 14:15:52 trên CAM-02: ngay trước khi bà Lan bước ra, chiếc đèn hành lang chớp tắt 3 lần "
            "và bà Lan quỳ sụp xuống thềm cửa lầm rầm khấn xin lỗi một cái tên nghe rất giống 'Thiên An'.\n\n"
            "Hãy đối chiếu trực tiếp 4 khung hình này với biên bản lời khai trong Tab 02 để gắn cờ đúng 2 nhân vật đang che giấu sự thật."
        ),
    },
    {
        "id": "S4",
        "code": "TL-04 · PHÁP LÝ",
        "category_label": "Di chúc & Quỹ Thiên An",
        "title": "Dự thảo Di chúc Quỹ Nhi Đồng Thiên An & Sao kê 1,8 tỷ",
        "date": "21/03 – 13/04",
        "stamp": "CÔNG CHỨNG 09:00 · 14/04",
        "art": "will",
        "image": "/img/scene_will.jpg",
        "photo_caption": "BẢN DỰ THẢO DI CHÚC · ẤN ĐỊNH 09:00 NGÀY 14/04 (TRÒN 7 NĂM NGÀY BÉ AN MẤT TÍCH)",
        "summary": "Sáng 14/04 ông Phúc định ký di chúc lập Quỹ Nhi Đồng Thiên An, trích ngay 200 triệu cứu bé Nhi nhà bà Lan và nộp hồ sơ kiểm toán 1,8 tỷ kèm bức tranh sáp đỏ dưới hầm kho.",
        "highlights": [
            "Lịch công chứng: 09:00 sáng Thứ Hai 14/04 — đúng tròn 7 năm ngày bé Hồ Thiên An (9 tuổi) biến mất trong đêm mưa.",
            "Điều 1 [THAY ĐỔI]: Tước quyền điều hành Đại lý Phúc Thịnh của Hồ Quốc Anh; chuyển 60% tài sản lập Quỹ Nhi Đồng Thiên An.",
            "Điều 4 [TRỚ TRÊU ĐAU LÒNG]: Ông Phúc ĐÃ KÝ TRÍCH NGAY 200 triệu tiền mặt sáng 14/04 để lo trọn ca mổ tim cho bé Nhi (cháu ngoại bà Lan) — nhưng bà Lan hoàn toàn KHÔNG HAY BIẾT!",
            "Sao kê đại lý & quỹ gia đình: 9 lệnh chuyển khống (200 triệu x 9 = 1,8 tỷ) sang Công ty TNHH Gia Hưng không có phiếu nhập kho."
        ],
        "body": (
            "Suốt 7 năm, ông Phúc sống trong nỗi tự trách xé lòng vì đêm mưa 14/04/2019 ông đã uống thuốc ngủ nên không nghe thấy tiếng cháu gọi dưới sàn nhà. "
            "Cuối tháng 3 vừa qua, khi tự kiểm toán 9 khoản chuyển khống 1,8 tỷ sang Công ty Gia Hưng, ông bàng hoàng tìm thấy tờ lịch rách giấu sau ngăn kéo cũ — "
            "mặt sau là bức tranh sáp đỏ bé An vẽ ông nắm tay cháu dưới nắng, còn ở góc giấy viết run rẩy: 'Cô Hạnh khóa cửa hầm, con gõ 3 tiếng mà không ai nghe...'\n\n"
            "Ông Phúc quỳ khóc trắng đêm, rồi gọi Luật sư Minh ấn định 09:00 sáng 14/04 sẽ lập Quỹ Nhi Đồng Thiên An, trao ngay 200 triệu cứu bé Nhi nhà bà Lan "
            "và nộp bức tranh sáp đỏ cho công an phá tường hầm kho. Bà Lan không hề biết người đàn ông bị bà ép đổi thuốc đêm nay chính là người duy nhất sắp cứu cháu mình vào sáng mai."
        ),
    },
    {
        "id": "S5",
        "code": "TL-05 · LỜI KHAI",
        "category_label": "Biên bản lấy lời khai",
        "title": "Trích lục lời khai đẫm nước mắt & nỗi sợ lúc rạng sáng 14/04",
        "date": "14/04 · 02:30",
        "stamp": "SĐT 0907 334 417",
        "art": "alley",
        "image": "/img/scene_statements.jpg",
        "photo_caption": "PHÒNG LẤY LỜI KHAI · 04 HỒ SƠ & MÁY GHI ÂM RẠNG SÁNG 14/04",
        "summary": "Bà Lan nói dối chỉ vào phòng 2–3 phút. Quốc Anh giấu chuyện quay lại đầu ngõ lúc 21:46. Bà Hạnh để lại SĐT 0907 334 417 và lạnh lùng đổ cho 'chuyện tâm linh'.",
        "highlights": [
            "Trương Thị Lan (run rẩy, mắt đỏ hoe): 'Tôi chỉ lên xếp gối khoảng hai ba phút rồi xuống ngay… Đêm nay trời nổi giông, chắc bé An nhớ ông nên về gọi…'",
            "Hồ Quốc Anh (mặt cắt không còn giọt máu): '21:00 tôi lái thẳng về Quận 7, 21:35 đã nhắn nhóm Zalo. Tôi không hề quay lại hẻm Tân An Hòa!'",
            "Nguyễn Thị Hạnh (SĐT: 0907 334 417 · giọng lạnh băng): 'Ông già lú lẫn ám ảnh đứa cháu 7 năm trước nên đau tim mà chết. Tôi chưa từng nhắn riêng hay liên hệ gì bà Lan.'",
            "Hồ Thị Mai (nức nở): 'Sáng 08:12 tôi chia đủ thuốc H5. Tối 19:30 mang trà lên, ba nắm tay tôi bảo sáng mai cuối cùng cũng đón được bé An về…'"
        ],
        "body": (
            "Cả 4 lời khai được ghi âm ngay rạng sáng 14/04 trong tiếng mưa gõ lộp độp ngoài cửa sổ phòng hỏi cung. "
            "Trừ Hồ Thị Mai suy sụp vì thương cha và cháu gái, ba người còn lại đều mang theo một nỗi kinh hoàng hoặc sự lạnh lẽo bất thường.\n\n"
            "Lưu ý chi tiết cốt tử ở góc trên biên bản của bà Nguyễn Thị Hạnh: số điện thoại cá nhân bà kê khai là 0907 334 417 — "
            "hãy đối chiếu trực tiếp với đoạn tin nhắn tống tiền vỡ nát trong chiếc Điện thoại Simulacra ở Tab 03."
        ),
    },
    {
        "id": "S6",
        "code": "TL-06 · NHẬT KÝ EMAIL",
        "category_label": "Dữ liệu máy văn phòng",
        "title": "Lịch sử mở trộm Email Luật sư & Tệp ảnh bức vẽ sáp đỏ 02/04",
        "date": "02/04 · 14:10",
        "stamp": "MỞ TRỘM HỒ SƠ MẬT",
        "art": "will",
        "image": "/img/scene_email_desk.jpg",
        "photo_caption": "BÀN LÀM VIỆC VĂN PHÒNG · 02/04 · 14:10 · LOG_MA = 4041_HNAH_0141",
        "summary": "Email chứa dự thảo di chúc & ảnh chụp bức vẽ tố cáo dưới hầm kho bị mở trộm lúc 14:10 ngày 02/04 — đúng lúc chỉ có Nguyễn Thị Hạnh ngồi một mình tại văn phòng.",
        "highlights": [
            "14:02 ngày 02/04: Luật sư Trần Minh gửi email đính kèm Dự thảo Di chúc Quỹ Thiên An, lịch công chứng 09:00 ngày 14/04 và bản scan bức vẽ của bé An.",
            "14:10 ngày 02/04: Email bị mở trộm, tải xuống toàn bộ tệp đính kèm từ máy văn phòng đại lý, rồi đánh dấu lại thành 'Chưa đọc'.",
            "Chứng từ định vị: Từ 11:00 đến 17:30 ngày 02/04, Hồ Quốc Anh đang ở công trình Long Thành (cách 42km).",
            "Sổ bảo vệ đại lý: Duy nhất Nguyễn Thị Hạnh có mặt tại văn phòng từ 13:50 đến 14:25 để ký giấy tờ Công ty Gia Hưng."
        ],
        "body": (
            "Ai là kẻ đã lạnh gáy phát hiện ông Phúc sắp phanh phui vụ rút ruột 1,8 tỷ lẫn tội ác dưới tầng hầm 7 năm trước? "
            "Chỉ 8 phút sau khi Luật sư Minh gửi email, ai đó đã mở trộm máy tính ông Phúc, tải bức vẽ sáp đỏ của bé An xuống rồi xóa sạch lịch sử trình duyệt.\n\n"
            "Tuy nhiên, trình ghi nhật ký bảo mật đã tự động khóa lại một chuỗi mã hóa đảo ngược: "
            "log_ma = \"4041_HNAH_0141\" (cùng tem lô thuốc nhị phân 8-bit tại Nhà thuốc Minh Tâm: 01001011 00111000). "
            "Hãy sang Tab 02 · Trình Biên Dịch Python để viết code giải mã chuỗi này và mở khóa mã PIN điện thoại!"
        ),
    },
]

# ---------------------------------------------------------------------------
# DỮ LIỆU THỬ THÁCH TIN HỌC LỚP 10-11 (ÁP DỤNG TRỰC TIẾP VÀO MANH MỐI VỤ ÁN)
# ---------------------------------------------------------------------------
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

PYTHON_LAB_DATA = {
    "ledger_preview": LEDGER_RECORDS,
    "audit_prompt": (
        "Sửa và biên dịch câu lệnh điều kiện Python `if` (tương đương truy vấn SQL lớp 11 `WHERE`) "
        "để lọc đúng 9 lệnh rút ruột 1,8 tỷ từ Quỹ & Đại lý sang Công ty Gia Hưng KHÔNG có phiếu nhập kho:"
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
# CÂU ĐỐ 1: KHÁM HIỆN TRƯỜNG ẢNH (UV MAGNIFIER HOTSPOTS)
# ---------------------------------------------------------------------------
FORENSIC_SCENES = [
    {
        "id": "pills_tray",
        "title": "Ảnh pháp y A · Hộp chia thuốc trên tủ đầu giường tầng 2",
        "image": "/img/scene_pills.jpg",
        "caption": "Ảnh A có 2 điểm bất thường: rê kính lúp UV 365nm quanh khay chia thuốc và mép giấy trên mặt bàn rồi bấm để thu giữ.",
        "hotspots": [
            {
                "id": "F1",
                "x": 75,
                "y": 51,
                "label": "Ngăn Chủ Nhật (CN)",
                "code": "VẬT CHỨNG F1",
                "title": "Viên an thần ức chế hô hấp K8 bị đánh tráo",
                "detail": "6 ngăn từ Thứ Hai đến Thứ Bảy đều là viên tròn H5. Duy nhất ngăn Chủ Nhật bật nắp chứa viên bầu dục mã K8 — thứ gây ảo giác và cảm giác ngạt thở dữ dội trong đêm giỗ thứ 7.",
            },
            {
                "id": "F2",
                "x": 15,
                "y": 18,
                "label": "Mép hóa đơn nhà thuốc",
                "code": "VẬT CHỨNG F2",
                "title": "Hóa đơn MT-0304 · Công ty TNHH Gia Hưng",
                "detail": "Biên lai Nhà thuốc Minh Tâm ngày 03/04: mua 01 vỉ K8 bằng tiền mặt nhưng xuất hóa đơn VAT đứng tên Công ty TNHH Gia Hưng của Nguyễn Thị Hạnh.",
            },
        ],
    },
    {
        "id": "bed_floor",
        "title": "Ảnh pháp y B · Sàn gỗ dưới chân giường tầng 2",
        "image": "/img/scene_crime.jpg",
        "caption": "Ảnh B có 1 điểm bất thường: rê đèn UV 365nm xuống vùng sàn gỗ tối dưới chân giường để tìm vật chứng rơi.",
        "hotspots": [
            {
                "id": "F3",
                "x": 53,
                "y": 70,
                "label": "Viên K8 rơi & dấu chân ướt cạnh mốc đồng",
                "code": "VẬT CHỨNG F3 (V2)",
                "title": "Viên K8 thứ hai rơi cạnh chiếc loa gõ kính & dấu chân giả 19cm",
                "detail": "Viên K8 rơi vãi bên cạnh dấu giày vải trẻ em nhúng nước mưa và chiếc loa siêu nhỏ phát tiếng gõ kính 3 nhịp — bằng chứng kẻ thủ ác đã cố tình dàn dựng bóng ma bé Thiên An để che đậy vụ đầu độc!",
            },
        ],
    },
]

# ---------------------------------------------------------------------------
# CÂU ĐỐ 2: SIMULACRA — KHÔI PHỤC TIN NHẮN TỐNG TIỀN BỊ VỠ
# ---------------------------------------------------------------------------
CORRUPTED_CHAT_PUZZLE = {
    "thread_title": "0907 334 417 ↔ Bà Lan (Dữ liệu xóa tạm)",
    "subtitle": "3 khối tin nhắn đêm 12/04 bị hỏng nặng bởi nhiễu sóng. Hãy xếp đúng thứ tự 3 mảnh để Python khôi phục lời ép buộc tàn nhẫn.",
    "context_slots": [
        {
            "slot": 1,
            "time": "12/04 · 20:14",
            "from": "0907 334 417",
            "hint": "Tin nhắn đánh thẳng vào nỗi đau của bà Lan về bé Nhi (9 tuổi) đang chờ mổ tim.",
        },
        {
            "fixed": True,
            "time": "12/04 · 20:17",
            "from": "Bà Lan",
            "text": "Tôi lạy cô… bé Nhi nhà tôi bằng đúng tuổi bé An ngày xưa, tôi không thể mất nó được… Nhưng viên thuốc với cái loa đó có hại ông chủ không cô?",
        },
        {
            "slot": 2,
            "time": "12/04 · 20:18",
            "from": "0907 334 417",
            "hint": "Lời nói dối lạnh lùng trấn an bà Lan về viên thuốc và chiếc loa gõ kính.",
        },
        {
            "slot": 3,
            "time": "12/04 · 20:19",
            "from": "0907 334 417",
            "hint": "Mệnh lệnh cụ thể thời điểm tráo thuốc ngăn CN và đặt loa dưới gầm giường chiều giỗ.",
        },
        {
            "fixed": True,
            "time": "13/04 · 14:18",
            "from": "0907 334 417",
            "text": "[ĐÃ THU HỒI] Xong chưa? Khóa chặt cửa hầm tầng trệt lại, xóa sạch tin nhắn này đi!",
        },
    ],
    # Thứ tự hiển thị cố ý xáo trộn (B, C, A); đáp án đúng là ["A", "B", "C"]
    "shards": [
        {"id": "B", "text": "Chỉ là thuốc ngủ sâu cho ông đỡ gặp ác mộng sáng thứ Hai thôi. Còn cái loa chỉ dọa ông vài tiếng cho sợ không dám ra công chứng, không hại chết ai đâu."},
        {"id": "C", "text": "Chiều giỗ chị lên phòng đổi đúng viên ngăn CN, nhét cái loa dưới gầm giường rồi in mấy dấu giày ướt. Xong việc em chuyển nốt viện phí cho bé Nhi."},
        {"id": "A", "text": "80 triệu cọc mổ tim sáng 14/04 cho bé Nhi em đã đóng ở viện rồi. Nếu chị không nghe lời, sáng mai em rút tiền về — bệnh viện sẽ hủy ca mổ đấy."},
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
        "camera_fact": "Ở trong phòng ngủ trống suốt 12 phút 08 giây, mang theo túi vải; lúc đi ra đèn hành lang chớp tắt, bà quỳ thụp xuống khóc.",
        "statement": "Lời khai TL-05: 'Tôi chỉ lên xếp gối khoảng hai ba phút rồi xuống phụ bếp ngay, không mang gì lên.'",
    },
    {
        "id": "T_ANH_1",
        "time": "16:48 – 16:51",
        "cam": "CAM-02 · Hành lang tầng 2",
        "art": "cctv",
        "image": "/img/scene_cctv.jpg",
        "person": "Hồ Quốc Anh (sơ mi trắng)",
        "camera_fact": "Vào phòng 3 phút 12 giây, tay không đi vào, cầm tập hợp đồng vật liệu đi ra.",
        "statement": "Lời khai TL-05: 'Chiều tôi ghé phòng ba lấy tập hợp đồng công trình mất vài phút.'",
    },
    {
        "id": "T_MAI",
        "time": "19:30 – 19:31",
        "cam": "CAM-02 · Hành lang tầng 2",
        "art": "cctv",
        "image": "/img/scene_cctv.jpg",
        "person": "Hồ Thị Mai (áo đỏ trầm)",
        "camera_fact": "Bưng ấm trà gừng vào phòng đúng 38 giây, lau nước mắt rồi khép cửa xuống cầu thang.",
        "statement": "Lời khai TL-05: 'Tối 19:30 tôi mang trà gừng lên chưa tới một phút, ba bảo sáng mai sẽ đón bé An về.'",
    },
    {
        "id": "T_ANH_2",
        "time": "21:46 – 21:53",
        "cam": "CAM-04 · Đầu ngõ Tân An Hòa",
        "art": "alley",
        "image": "/img/scene_alley.jpg",
        "person": "Xe 51G-448.12 của Hồ Quốc Anh",
        "camera_fact": "Xe đậu tắt đèn cách cổng 30m giữa mưa giông; tài xế hạ kính nhìn lên cửa sổ tầng 2 rồi hoảng loạn gọi Hạnh 22 giây lúc 21:48 trước khi phóng đi.",
        "statement": "Tin nhắn Zalo 21:35: 'Vợ chồng anh về tới nhà Quận 7 (cách 18km) rồi nhé, mưa gió quá.'",
    },
]
TIMELINE_LIES_ANSWER = {"T_LAN", "T_ANH_2"}

# Dữ liệu Điện thoại hiện trường (Simulacra)
PHONE_DATA = {
    "owner": "Thiết bị vỡ màn hình · Thu dưới gầm giường ông Phúc",
    "status": "NHIỄU TÍN HIỆU · 03:14 AM · PHÁT HIỆN GHI ÂM BẤT THƯỜNG",
    "zalo_family": {
        "thread": "Nhóm Zalo · Nhà Ông Phúc (Đêm giỗ thứ 7)",
        "tag": "ĐỒNG BỘ ĐÁM MÂY",
        "messages": [
            {"from": "Hồ Thị Mai", "time": "08:12", "text": "Con vừa chia đủ 7 viên H5 cho ba rồi ạ. Chiều nay con mua thêm hộp sáp màu đặt lên bàn thờ nhỏ của bé An."},
            {"from": "Hồ Quốc Anh", "time": "21:35", "text": "Vợ chồng anh về tới nhà bên Quận 7 rồi nhé, trời mưa sấm to quá."},
            {"from": "Trương Thị Lan", "time": "22:16", "text": "Cậu Anh cô Mai ơi về gấp!! Ông chủ trợn mắt tắt thở rồi!! Có dấu chân ướt trên sàn nhà!! Cứu tôi với!!"},
        ],
    },
    "calls": [
        {
            "name": "Luật sư Trần Minh [NHIỄU ÂM THANH]",
            "number": "0912 880 104",
            "time": "13/04 · 18:20",
            "duration": "02:14 · Hộp thư thoại có tiếng gõ kính lạ",
            "transcript": "“Anh Phúc ơi, giữ bình tĩnh tối nay nhé. Đúng 09:00 sáng ngày 14 tháng 04 (14/04) — tròn 7 năm ngày của bé An — anh qua Văn phòng Công chứng Tân An ký di chúc lập Quỹ Thiên An và nộp bức vẽ sáp đỏ cho công an...” [TIẾNG GÕ KÍNH 3 NHỊP — NHIỄU SÓNG]",
        },
        {
            "name": "Hồ Quốc Anh → 0907 334 417",
            "number": "Trạm BTS Tân An Hòa",
            "time": "13/04 · 21:48",
            "duration": "00:22 · Cuộc gọi khẩn",
            "transcript": "Tín hiệu cột sóng phát đi ngay đầu ngõ Tân An Hòa trong cơn giông — tiếng Quốc Anh hốt hoảng gào lên: 'Em bật cái tiếng gì trên phòng ba thế?! Sao có tiếng gõ kính?!'",
        },
        {
            "name": "Cấp cứu 115",
            "number": "115",
            "time": "13/04 · 22:18",
            "duration": "01:05 · Máy bàn phòng khách",
            "transcript": "Bà Lan gào khóc lạc giọng trong tiếng sấm: 'Nó về thật rồi! Ông chủ không thở nữa!'",
        },
    ],
    "locked_note": {
        "id": "P1",
        "title": "Tệp ghi âm & tin nhắn ẩn · 02/04 [BỊ KHÓA PIN]",
        "locked_preview": "Tệp bị khóa bằng mã PIN 4 chữ số (DDMM — ngày bé Thiên An biến mất 7 năm trước & ngày hẹn công chứng trong TL-04 / Python PY2).",
        "pin_length": 4,
    },
}

# Bí mật chỉ nằm trên máy chủ Python (KHÔNG xuất trong /api/case)
PHONE_PIN_SECRET = "1404"
UNLOCKED_NOTE_P1 = {
    "id": "P1",
    "code": "DT-01 · GIẢI MÃ BÍ MẬT TẦNG HẦM",
    "title": "Tin nhắn máu lạnh ngày 02/04 (Nguyễn Thị Hạnh → Hồ Quốc Anh)",
    "date": "02/04 · 14:32",
    "stamp": "BẰNG CHỨNG CHỦ MƯU",
    "summary": "22 phút sau khi mở trộm email thấy bức vẽ sáp đỏ của bé Thiên An, chính Hạnh thú nhận bí mật 7 năm dưới hầm kho và vạch kế hoạch dàn dựng bóng ma để giết ông Phúc trước sáng 14/04.",
    "content": [
        {"from": "Hạnh (0907 334 417)", "time": "14:32", "text": "Chết rồi anh ơi! Em vừa mở trộm email luật sư: ba không chỉ cắt đại lý sáng 14/04 mà còn tìm ra TỜ TRANH SÁP ĐỎ con bé An vẽ 7 năm trước!"},
        {"from": "Hạnh (0907 334 417)", "time": "14:33", "text": "Ba định nộp hồ sơ 1,8 tỷ Gia Hưng với lệnh phá tường hầm kho tầng trệt cho công an. Nếu lộ chuyện đêm mưa đó em khóa cửa hầm bỏ con bé lại, em đi tù chung thân mất!"},
        {"from": "Quốc Anh", "time": "14:38", "text": "Trời đất ơi Hạnh!! Em nói 7 năm trước bé An tự lạc ra sông mà?! Sao em làm chuyện thất đức thế?! Thôi anh đi tự thú với ba…"},
        {"from": "Hạnh (0907 334 417)", "time": "14:40", "text": "Anh điên à! Im miệng để em lo! Bà Lan đang cần 80 triệu mổ tim cho con bé Nhi. Tối giỗ thứ 7, em cho dàn dựng đúng tiếng gõ kính với dấu chân bé An — ai cũng sẽ tin ông già chết khiếp vì gặp ma!"},
    ],
}

# 3 mối nối Dây Đỏ cốt lõi (kiểm tra bằng frozenset trong Python)
BOARD_PINS = [
    {"id": "S1", "label": "TL-01 · Pháp y tầng 2", "sub": "Viên K8 + loa gõ kính + vết chân 19cm", "x": 16, "y": 24},
    {"id": "S2", "label": "TL-02 · Hóa đơn MT-0304", "sub": "Toa H5 gốc vs đơn mua thuốc K8", "x": 50, "y": 17},
    {"id": "S3", "label": "TL-03 · Camera 13/04", "sub": "Hành lang 14:04 (12p08s) · Ngõ 21:46", "x": 84, "y": 24},
    {"id": "S5", "label": "TL-05 · Biên bản lời khai", "sub": "Khai 2–3p, đã về Q.7 · SĐT 0907 334 417", "x": 82, "y": 76},
    {"id": "S4", "label": "TL-04 · Di chúc & Sao kê", "sub": "Quỹ Thiên An 14/04 · 1,8 tỷ chuyển khống", "x": 18, "y": 76},
    {"id": "S6", "label": "TL-06 · Nhật ký Email", "sub": "Mở trộm thư Luật sư 14:10 ngày 02/04", "x": 50, "y": 82},
]

RED_STRING_RULES = [
    {
        "id": "link_poison",
        "pair": frozenset({"S1", "S2"}),
        "title": "Lật tẩy màn kịch bóng ma & nguồn độc dược K8",
        "insight": "Cái chết không hề do 'bé An về đòi mạng': pháp y thu được viên độc dược K8 cùng chiếc loa gõ kính giả mạo, và hóa đơn MT-0304 chứng minh chính Công ty Gia Hưng của Nguyễn Thị Hạnh đã mua lô K8 này.",
    },
    {
        "id": "link_swap",
        "pair": frozenset({"S3", "S5"}),
        "title": "Bác bỏ hai lời khai ngoại phạm trong đêm mưa",
        "insight": "Bà Lan khai vào phòng 2–3 phút nhưng CAM-02 ghi 12 phút 08 giây với túi vải đặt loa và đổi thuốc rồi quỳ sụp khóc. Quốc Anh nhắn đã về Quận 7 lúc 21:35 nhưng CAM-04 ghi xe anh vẫn đậu tắt đèn đầu ngõ lúc 21:46 nghe tiếng gõ kính.",
    },
    {
        "id": "link_mastermind",
        "pair": frozenset({"S4", "S6"}),
        "title": "Bí mật 7 năm tầng hầm & kẻ biết trước hạn chót 14/04",
        "insight": "Sáng 14/04 ông Phúc sẽ lập Quỹ Nhi Đồng Thiên An và nộp cả 1,8 tỷ rút ruột lẫn bức tranh sáp đỏ tố cáo tầng hầm. Duy nhất Nguyễn Thị Hạnh ngồi tại văn phòng mở trộm email luật sư lúc 14:10 ngày 02/04.",
    },
]

# 4 Nghi phạm / Nhân chứng
SUSPECTS = [
    {
        "id": "lan",
        "name": "Trương Thị Lan",
        "role": "Người giúp việc 18 năm · Từng bế bé An · 51 tuổi",
        "portrait": "lan",
        "image": "/img/portrait_lan.jpg",
        "alibi": "Run rẩy khai chỉ lên xếp gối 2–3 phút, tin rằng bóng ma bé An đã về gọi ông chủ.",
        "opening": "Chú công an ơi… tôi sợ lắm… Lúc tôi mở cửa phòng tầng 2, chén cơm nguội của bé An còn nguyên, trên sàn có vết chân ướt nhỏ xíu… Tôi chỉ lên xếp gối hai ba phút buổi chiều thôi mà…",
        "suggestions": [
            "Camera ghi bà ở trong phòng 12 phút 08 giây và quỳ sụp khóc khi đi ra, sao bà khai 2-3 phút?",
            "Số 0907 334 417 dọa rút 80 triệu mổ tim của bé Nhi để ép bà đổi viên K8 & đặt loa là ai?",
            "Viên K8 rơi cạnh chiếc loa gõ kính dưới chân giường là bà làm rơi khi tay run đúng không?"
        ],
    },
    {
        "id": "quoc_anh",
        "name": "Hồ Quốc Anh",
        "role": "Con trai thứ · Nợ nần & ám ảnh đêm mưa · 42 tuổi",
        "portrait": "quoc_anh",
        "image": "/img/portrait_quoc_anh.jpg",
        "alibi": "Khai 21:00 lái thẳng về Quận 7, phủ nhận chuyện quay lại đầu ngõ lúc 21:46.",
        "opening": "Ba tôi ám ảnh chuyện bé An suốt 7 năm rồi… Đêm nào trời mưa ông cũng bảo nghe 3 tiếng gõ kính. Tối qua tôi về Quận 7 sớm, xin đừng tra hỏi khi nhà tôi còn đang rối bời…",
        "suggestions": [
            "21:35 anh nhắn về Quận 7, sao 21:46 camera đầu ngõ quay thấy xe anh dừng nghe tiếng gõ kính?",
            "9 lệnh chuyển khống 1,8 tỷ từ quỹ gia đình sang Công ty Gia Hưng là sao?",
            "Ngày 02/04 vợ anh đã nhắn thú nhận bí mật kinh hoàng gì dưới hầm kho tầng trệt?"
        ],
    },
    {
        "id": "hanh",
        "name": "Nguyễn Thị Hạnh",
        "role": "Vợ Quốc Anh · Giám đốc Gia Hưng · 40 tuổi",
        "portrait": "hanh",
        "image": "/img/portrait_hanh.jpg",
        "alibi": "Lạnh lùng phủ nhận mọi liên quan, đổ cái chết cho 'nỗi ám ảnh tâm linh' của ông Phúc.",
        "opening": "Cán bộ đừng bị lây nỗi mê tín trong căn nhà này. Ba chồng tôi già yếu, 7 năm nay lúc nào cũng ảo giác thấy đứa cháu đã mất nên lên cơn đau tim thôi. Có bằng chứng thật thì cứ đặt lên bàn.",
        "suggestions": [
            "Sao hóa đơn MT-0304 mua độc dược K8 lại xuất tên Công ty Gia Hưng của chị?",
            "Số 0907 334 417 khống chế bà Lan bằng mạng sống bé Nhi và sai đặt loa gõ kính là của chị?",
            "14:10 ngày 02/04 chị mở trộm email thấy bức vẽ sáp đỏ về hầm kho tầng trệt phải không?"
        ],
    },
    {
        "id": "mai",
        "name": "Hồ Thị Mai",
        "role": "Con gái thứ hai · Người dạy bé An vẽ sáp màu · 39 tuổi",
        "portrait": "mai",
        "image": "/img/portrait_mai.jpg",
        "alibi": "08:12 chụp ảnh hộp thuốc đủ H5; 19:30 mang trà gừng lên 38 giây rồi xuống.",
        "opening": "Chú ơi… ba tôi không thể tự dưng chết như thế được. Tối 19:30 lúc tôi bưng trà lên, ba còn nắm chặt tay tôi khóc, bảo sáng mai 14/04 cuối cùng cũng tìm được công bằng cho bé An… Xin chú đừng để tội ác bị che bằng chuyện ma quỷ!",
        "suggestions": [
            "Bức vẽ sáp đỏ ba chị nắm chặt trong tay lúc qua đời vẽ điều gì?",
            "Trong nhà ai là người đột ngột quan tâm đến ca mổ tim của bé Nhi nhà bà Lan?",
            "Ba chị hay đặt mật khẩu 4 chữ số điện thoại theo ngày nào quan trọng nhất?"
        ],
    },
]

# Hồ sơ bí mật phía server cho Gemini Prompt Engineering & hệ thống Python TF-IDF fallback
SUSPECT_PROFILES = {
    "lan": {
        "persona": (
            "Bạn nhập vai bà Trương Thị Lan (51 tuổi, người giúp việc trung thành 18 năm từng bế ẵm bé Thiên An). "
            "Giọng Việt Nam nghẹn ngào, run rẩy, đầy tội lỗi và ám ảnh tâm lý sâu sắc."
        ),
        "truth": (
            "Sự thật đầy bi kịch: Cháu ngoại bà là bé Nhi (đúng 9 tuổi, bằng tuổi bé Thiên An khi mất tích) đang chờ mổ tim gấp sáng 14/04. "
            "Tối 12/04, Nguyễn Thị Hạnh (SĐT 0907 334 417) đóng cọc 80 triệu viện phí rồi đe dọa sẽ rút tiền để bệnh viện hủy ca mổ nếu bà không nghe lời. "
            "Hạnh đưa bà 2 viên K8 (nói dối chỉ là thuốc ngủ sâu giúp ông bớt gặp ác mộng), 1 chiếc loa siêu nhỏ phát tiếng gõ kính và đôi giày vải ướt cỡ 19cm. "
            "Lúc 14:04 ngày 13/04, bà ở trong phòng 12 phút 08 giây, tay run rẩy làm rơi 1 viên K8 dưới chân giường (V2), thay viên còn lại vào ngăn CN và đặt loa — lúc bước ra bà quỳ sụp khóc xin lỗi bé An. Bà hoàn toàn không biết K8 là thuốc độc."
        ),
        "rules": (
            "- Nếu người chơi CHƯA đưa chứng cứ Camera 12 phút 08 giây (S3/T1) hoặc tin nhắn tống tiền 0907 334 417 (P0/S5): bà run sợ chối quanh, nhắc tới dấu chân ướt và bóng ma bé An.\n"
            "- Khi người chơi chỉ ra camera 12 phút 08 giây HOẶC tin nhắn 80 triệu cứu bé Nhi từ 0907 334 417: bà gục xuống bật khóc nức nở đầy xúc động, "
            "thú nhận đã bị cô Hạnh dồn vào đường cùng vì mạng sống bé Nhi, thừa nhận đã đổi viên K8 và đặt chiếc loa giả tiếng gõ kính nhưng đau đớn khẳng định không hề biết nó giết chết ông chủ."
        ),
    },
    "quoc_anh": {
        "persona": (
            "Bạn nhập vai Hồ Quốc Anh (42 tuổi, con trai thứ). Bề ngoài cố giữ vẻ lạnh lùng nhưng thực chất đang hoảng loạn tột độ, "
            "mất ngủ và rùng mình kinh hãi trước bí mật vợ mình gây ra 7 năm trước."
        ),
        "truth": (
            "Sự thật: Quốc Anh đã ký khống 9 lệnh chuyển 1,8 tỷ sang Gia Hưng cho vợ bù lỗ. "
            "Ngày 02/04 khi anh đi Long Thành, Hạnh mở trộm email thấy ông Phúc định nộp bức tranh sáp đỏ tố cáo Hạnh đã khóa nhốt bé Thiên An trong hầm kho tầng trệt 7 năm trước khiến cháu lên cơn hen qua đời. "
            "Quốc Anh bàng hoàng muốn thú nhận với ba nhưng bị Hạnh bịt miệng. Tối 13/04 anh nhắn giả 'đã về Quận 7' lúc 21:35 nhưng vì quá bất an nên vòng xe đậu tắt đèn đầu ngõ lúc 21:46 — đúng lúc nghe tiếng gõ kính ma quái vọng ra từ phòng ba khiến anh sợ hãi tột độ gọi Hạnh 22 giây rồi phóng xe bỏ chạy."
        ),
        "rules": (
            "- Nếu chưa bị đối chất bằng camera đầu ngõ 21:46 (S3/T1) hoặc sao kê 1,8 tỷ (S4/PY1): anh chối quanh, nói sợ căn nhà u ám nên về Quận 7 sớm.\n"
            "- Nếu bị chất vấn bằng camera đầu ngõ 21:46 hoặc sao kê 1,8 tỷ: anh run giọng thừa nhận quay lại đầu ngõ và nghe tiếng gõ kính rợn người từ cửa sổ tầng 2.\n"
            "- Nếu bị đối chất bằng tin nhắn mật giải mã ngày 02/04 (P1): anh suy sụp hoàn toàn, ôm mặt khóc thừa nhận Hạnh là kẻ khóa cửa hầm 7 năm trước và dàn dựng màn kịch ma ám đêm nay."
        ),
    },
    "hanh": {
        "persona": (
            "Bạn nhập vai Nguyễn Thị Hạnh (40 tuổi, vợ Quốc Anh, Giám đốc Gia Hưng). "
            "Ban đầu băng giá, sắc sảo, mỉa mai đầy tự tin; nhưng bên trong ẩn chứa cơn hoảng loạn tâm thần bị dồn nén suốt 7 năm về tiếng gõ kính của bé Thiên An."
        ),
        "truth": (
            "Sự thật kinh hoàng: 7 năm trước (14/04/2019), bé Thiên An thấy Hạnh đốt sổ sách rút ruột quỹ từ thiện nên Hạnh đẩy ngã và khóa nhốt cô bé trong hầm kho tầng trệt bỏ hoang suốt đêm mưa — sáng hôm sau cháu đã không còn thở vì lên cơn hen cấp. "
            "Ngày 02/04 lúc 14:10, Hạnh mở trộm email luật sư trên máy văn phòng, thấy ông Phúc phát hiện 1,8 tỷ rút ruột và bức tranh sáp đỏ bé An vẽ mình khóa cửa hầm, chuẩn bị báo công an sáng 14/04. "
            "Hạnh lập tức mua vỉ độc dược K8 (hóa đơn MT-0304 Gia Hưng), khống chế bà Lan bằng 80 triệu tiền mổ tim bé Nhi (SĐT 0907 334 417) để đổi thuốc và dàn dựng dấu chân ướt cùng tiếng gõ kính giả ma."
        ),
        "rules": (
            "- Giữ giọng băng giá, chế giễu nếu người chơi hỏi chung chung.\n"
            "- Nếu chỉ đưa 1 bằng chứng đơn lẻ (chỉ S2 hoặc chỉ S6): chị ta vẫn bình tĩnh chối tội và đổ lỗi cho nhân viên.\n"
            "- CHỈ KHI bị đối chất bằng tin nhắn giải mã (P1) HOẶC kết hợp bằng chứng thép (PY2/S2/S6/P0): lớp vỏ lạnh lùng vỡ tan thành cơn hoảng loạn kinh dị — "
            "chị ta run rẩy thú nhận đã phải chặn ông Phúc trước sáng 14/04 vì bức tranh sáp đỏ và gào lên rằng suốt 7 năm đêm mưa nào cũng nghe 3 tiếng gõ kính từ tầng hầm!"
        ),
    },
    "mai": {
        "persona": (
            "Bạn nhập vai Hồ Thị Mai (39 tuổi, con gái thứ hai, cô ruột yêu thương bé Thiên An hết mực). "
            "Chân thành, đau xót sâu sắc, khao khát tìm công lý cho cả ba và đứa cháu nhỏ."
        ),
        "truth": (
            "Sự thật: Mai hoàn toàn vô tội. Sáng 13/04 lúc 08:12 cô chia đủ 7 viên tròn H5 gửi nhóm Zalo và mua hộp sáp màu mới cho bàn thờ bé An. "
            "Tối 19:30 cô mang trà gừng lên đúng 38 giây — lúc đó ba nắm tay cô khóc bảo sáng 14/04 cuối cùng sẽ tìm được sự thật cho bé An. "
            "Cô từng thấy chị dâu (Hạnh) luôn tránh né tầng hầm kho cũ, hay giật mình mỗi khi trời mưa có tiếng gõ kính, và gần đây lén hẹn gặp riêng bà Lan."
        ),
        "rules": (
            "- Luôn hợp tác, truyền cảm xúc thương nhớ sâu sắc về ba và bé Thiên An.\n"
            "- Không nói thẳng đáp án cuối cùng, nhưng có thể gợi ý người chơi soi kỹ gầm giường, giải mã log_ma ở Tab 02 và kiểm tra hộp thư thoại 18:20 để tìm mã PIN DDMM."
        ),
    },
}

# Bộ dữ liệu trả lời dự phòng Python TF-IDF (khi chưa nhập Gemini API Key)
TFIDF_BANK = {
    "lan": [
        {
            "questions": ["camera", "12 phut", "o trong phong lau", "thoi gian", "hai ba phut", "khoc", "quy"],
            "clue": "S3",
            "answer": "Tôi… tôi chỉ lên xếp chăn gối một lát rồi xuống ngay thôi chú ơi… Lúc đó đèn hành lang chớp tắt làm tôi sợ quá.",
            "revealed": "Bà Lan gục mặt vào hai lòng bàn tay, nức nở đến nghẹn thở: 'Đúng là tôi ở trong phòng hơn mười hai phút… Tay tôi run đến mức đánh rơi một viên xuống sàn. Lúc bước ra tôi quỳ xuống xin lỗi bé An… Tôi từng bế con bé từ lúc đỏ hỏn, tôi không muốn phản bội ông chủ đâu chú ơi!'",
        },
        {
            "questions": ["0907", "334", "417", "tin nhan", "tien mo tim", "80 trieu", "be nhi", "ai ep", "loa", "200 trieu", "di chuc"],
            "clue": "S5",
            "answer": "Tôi già rồi có biết nhắn tin gì đâu… Cháu Nhi nhà tôi bệnh nặng thì tôi tự đi vay mượn thôi…",
            "revealed": "Bà Lan gục xuống bàn khóc nấc từng cơn xé lòng: 'Là cô Hạnh (0907 334 417)! Cô ấy dọa rút 80 triệu mổ tim của bé Nhi... Sao chú bảo trong di chúc ông chủ đã để sẵn 200 triệu cứu bé Nhi rồi?! Trời ơi... chính tay tôi đã hại người duy nhất muốn cứu cháu tôi... Tôi từng tết tóc cho bé An mỗi sáng, sao đời lại ác với tôi thế này chú ơi!!'",
        },
        {
            "questions": ["vien thuoc", "k8", "hop thuoc", "ngan chu nhat", "doi thuoc", "dau chan", "v2"],
            "clue": "S1",
            "answer": "Thuốc của ông chủ sáng cô Mai chia sẵn hết rồi, còn dấu chân ướt là… là bé An về đón ông đấy chú ơi…",
            "revealed": "Bà Lan run lập cập: 'Không có ma nào cả chú ơi… Đôi giày vải ướt với chiếc loa phát 3 tiếng gõ kính là cô Hạnh nhét vào túi vải bắt tôi mang lên phòng tầng 2. Tôi đổi viên K8 xong tay run đánh rơi một viên xuống chân giường… Nếu biết là thuốc độc, có chết tôi cũng không làm!'",
        },
    ],
    "quoc_anh": [
        {
            "questions": ["camera", "dau ngo", "21:46", "21:35", "quan 7", "o to", "51g", "go kinh"],
            "clue": "S3",
            "answer": "Tôi ăn giỗ xong là lái thẳng về Quận 7 từ 21 giờ, 21 giờ 35 đã nhắn nhóm Zalo rồi. Căn nhà đó đêm mưa lạnh lẽo lắm, tôi quay lại làm gì?",
            "revealed": "Quốc Anh tái xanh mặt, giọng vỡ ra: 'Phải… tôi có vòng xe đậu tắt đèn đầu ngõ lúc 21:46! Tôi không yên tâm về những gì Hạnh định làm… Nhưng khi tôi hạ kính nhìn lên cửa sổ tầng 2, tôi nghe tiếng gõ kính 3 nhịp với tiếng hát ru vọng ra trong mưa… Tôi hoảng loạn gọi cho Hạnh 22 giây rồi phóng xe chạy mất!'",
        },
        {
            "questions": ["1,8 ty", "1.8 ty", "gia hung", "sao ke", "di chuc", "quy", "chuyen tien", "rut ruot"],
            "clue": "S4",
            "answer": "9 khoản chuyển sang Công ty Gia Hưng chỉ là tạm ứng làm ăn, ba tôi già rồi nên hiểu nhầm thôi.",
            "revealed": "Quốc Anh cúi gằm mặt: 'Đúng là 9 lệnh 1,8 tỷ đó tôi ký khống chuyển sang Gia Hưng cho vợ. Nhưng tôi thề tôi chỉ nghĩ ba giận chuyện tiền bạc — cho tới khi Hạnh đọc trộm email và nói về bức tranh sáp đỏ của bé An…'",
        },
        {
            "questions": ["hanh", "vo anh", "02/04", "1404", "tin nhan", "ham kho", "be an", "tranh sap do"],
            "clue": "P1",
            "answer": "Vợ tôi bận việc công ty, chuyện bé An 7 năm trước là tai nạn lạc ra sông, liên quan gì tới cô ấy?",
            "revealed": "Nhìn thấy đoạn tin nhắn giải mã ngày 02/04 trên màn hình, Quốc Anh run bắn, ôm đầu gục xuống bàn: 'Trời ơi… 7 năm qua cô ấy lừa cả tôi! Chính Hạnh đã khóa cửa hầm kho tầng trệt nhốt bé An đêm mưa năm đó! Khi tôi bảo đi tự thú với ba, cô ấy gạt phắt đi rồi tự mua K8, tự tống tiền bà Lan và dựng màn kịch bóng ma!'",
        },
    ],
    "hanh": [
        {
            "questions": ["hoa don", "k8", "nha thuoc", "minh tam", "03/04", "gia hung", "mua thuoc", "mt-0304"],
            "clue": "S2",
            "answer": "Công ty Gia Hưng mua thuốc bổ cho nhân viên là bình thường, cán bộ định lấy một tờ hóa đơn để vu khống tôi à?",
            "revealed": "Ánh mắt Hạnh sắc lạnh nhưng ngón tay gõ mạnh xuống mặt bàn: 'Hóa đơn MT-0304 chỉ ghi thực phẩm bổ trợ. Anh đừng cố ghép tôi vào mấy chuyện ma quỷ nhảm nhí trong căn nhà này.'",
        },
        {
            "questions": ["0907", "334", "417", "chi lan", "tin nhan", "mo tim", "80 trieu", "be nhi", "loa"],
            "clue": "S5",
            "answer": "Tôi thương hoàn cảnh bà Lan nên giúp tiền viện phí, có luật nào cấm làm từ thiện không?",
            "revealed": "Hạnh siết chặt hai bàn tay trắng bệch, giọng gắt lên: 'Bà già đó tự hoảng loạn dựng chuyện! Không có bằng chứng nào chứng minh tôi ra lệnh hạ độc hay đặt loa gõ kính cả.'",
        },
        {
            "questions": ["email", "luat su", "02/04", "14:10", "1404", "ham kho", "be an", "tranh sap do", "chu muu", "k8"],
            "clue": "P1",
            "answer": "Tôi chưa từng mở máy tính ba chồng, càng không biết bức tranh sáp đỏ nào hết. Bé An mất tích 7 năm rồi, đừng lôi người chết lên hù tôi!",
            "revealed": "Đèn phòng thẩm vấn vừa chớp tắt, nghe nhắc đến bức tranh sáp đỏ và dòng tin nhắn 'khóa cửa hầm' ngày 02/04, vẻ băng giá của Nguyễn Thị Hạnh sụp đổ hoàn toàn. Đồng tử chị ta giãn ra, giọng lạc đi rợn người: 'Nó thấy tôi đốt sổ sách! Tôi chỉ định nhốt nó trong hầm một lát cho nó sợ… Tôi đâu biết nó lên cơn hen! Nếu sáng 14/04 ông già đó phá tường hầm kho thì đời tôi tan nát! Tắt cái tiếng đó đi… đêm mưa nào nó cũng gõ cửa kính 3 tiếng… TẮT ĐI!!'",
        },
    ],
    "mai": [
        {
            "questions": ["hop thuoc", "h5", "08:12", "zalo", "tra gung", "19:30", "38 giay"],
            "clue": "S1",
            "answer": "Sáng 08:12 chính tay tôi chia đủ 7 viên H5 và đặt hộp sáp màu mới lên bàn thờ bé An. Tối 19:30 tôi bưng trà lên chỉ 38 giây, lúc đó ba vẫn tỉnh táo và đang khóc vì nhớ cháu.",
            "revealed": "Mai rưng rưng: 'Nếu viên K8 nằm ở ngăn Chủ Nhật và còn có chiếc loa giả tiếng gõ kính dưới gầm giường, nghĩa là kẻ đó đã lợi dụng chính nỗi đau mất cháu của ba tôi để giết ông… Tàn nhẫn quá chú ơi!'",
        },
        {
            "questions": ["di chuc", "be an", "tranh sap do", "ham kho", "hanh", "pin", "mat ma", "mat khau"],
            "clue": "S4",
            "answer": "Bé An thích vẽ bằng bút sáp đỏ lắm, chính tôi dạy con bé vẽ. Còn chị Hạnh từ 7 năm nay chưa bao giờ dám bước xuống gần tầng hầm kho cũ, hễ nghe tiếng gõ kính trời mưa là mặt tái mét.",
            "revealed": "Mai lau nước mắt nói nhỏ: 'Mật khẩu điện thoại của ba luôn là 4 chữ số DDMM — đúng ngày định mệnh của bé An cũng là ngày hẹn công chứng trong hộp thư thoại 18:20 của Luật sư Minh. Chú giải mã chuỗi log_ma ở Tab 02 cũng sẽ ra ngay!'",
        },
        {
            "questions": ["chi lan", "be nhi", "benh vien", "nghi ngo", "ai"],
            "clue": "S3",
            "answer": "Bà Lan thương ba và bé An lắm, nhưng mấy tuần nay bà khóc sưng mắt vì bé Nhi (9 tuổi) cần 80 triệu mổ tim. Tôi từng thấy chị Hạnh kéo riêng bà Lan ra góc hành lang tối thì thầm rất lâu.",
            "revealed": "Mai siết tay lại: 'Chiều giỗ bà Lan lên phòng ba lâu bất thường rồi bước ra quỳ khóc. Chú hãy kiểm tra số 0907 334 417 trong biên bản TL-05 và khôi phục đoạn tin nhắn vỡ trong điện thoại nhé!'",
        },
    ],
}

FALLBACK_REPLY = {
    "lan": "Tôi… tôi run quá không nhớ rõ nữa… Chú hỏi thẳng về camera 12 phút 08 giây, viên K8 hay số 0907 334 417 đi…",
    "quoc_anh": "Đừng hỏi vòng vo trong căn phòng tối này nữa… Hỏi thẳng chuyện xe đầu ngõ 21:46, 1,8 tỷ Gia Hưng hay tin nhắn ngày 02/04 đi.",
    "hanh": "Tôi không trả lời những câu chuyện ma quái vô căn cứ. Có hóa đơn Gia Hưng, email 02/04 hay tin nhắn thật thì đặt lên bàn.",
    "mai": "Chuyện đó tôi không biết rõ, nhưng chú có thể hỏi tôi về bức tranh sáp đỏ của bé An, hộp thuốc 08:12, bà Lan hay mật mã 4 chữ số của ba.",
}

VERDICT_OPTIONS = {
    "executors": [
        {"id": "quoc_anh", "label": "Hồ Quốc Anh (Con trai thứ · 42 tuổi)"},
        {"id": "mai", "label": "Hồ Thị Mai (Con gái thứ hai · 39 tuổi)"},
        {"id": "lan", "label": "Trương Thị Lan (Người giúp việc · 51 tuổi)"},
        {"id": "hanh", "label": "Nguyễn Thị Hạnh (Con dâu · Giám đốc Gia Hưng · 40 tuổi)"},
    ],
    "masterminds": [
        {"id": "quoc_anh", "label": "Hồ Quốc Anh (Con trai thứ · 42 tuổi)"},
        {"id": "lan", "label": "Trương Thị Lan (Người giúp việc · 51 tuổi)"},
        {"id": "mai", "label": "Hồ Thị Mai (Con gái thứ hai · 39 tuổi)"},
        {"id": "hanh", "label": "Nguyễn Thị Hạnh (Con dâu · Giám đốc Gia Hưng · 40 tuổi)"},
    ],
    "proofs": [
        {"id": "S1", "label": "TL-01 · Biên bản khám nghiệm phòng tầng 2 & dấu chân 19cm"},
        {"id": "S2", "label": "TL-02 · Toa tim mạch H5 & Hóa đơn nhà thuốc MT-0304"},
        {"id": "S3", "label": "TL-03 · Trích xuất Camera hành lang CAM-02 & đầu ngõ CAM-04"},
        {"id": "S4", "label": "TL-04 · Dự thảo Di chúc Quỹ Thiên An & Sao kê đại lý"},
        {"id": "S5", "label": "TL-05 · Trích lục biên bản lời khai rạng sáng 14/04"},
        {"id": "S6", "label": "TL-06 · Nhật ký truy cập Email văn phòng ngày 02/04"},
        {"id": "P1", "label": "DT-01 · Tệp tin nhắn mật giải mã từ điện thoại (02/04)"},
    ],
}

MASTERMIND_KEY_PROOFS = {"S2", "S5", "S6", "P1"}

EPILOGUE = (
    "HỒ SƠ ĐÃ KHÉP · ĐOẠN GHI ÂM CUỐI CÙNG LÚC 21:15\n\n"
    "Không có oan hồn nào trở về đòi mạng trong đêm giỗ thứ 7. Nguyễn Thị Hạnh đã giấu biệt trang di chúc ông Phúc để sẵn 200 triệu cứu bé Nhi, "
    "rồi tàn nhẫn dùng mạng sống cháu ngoại bà Lan ép bà đổi viên độc dược K8 và đặt chiếc loa phát 3 tiếng gõ kính dưới gầm giường nhằm che giấu "
    "tội ác khóa nhốt bé Thiên An (9 tuổi) dưới hầm kho tầng trệt 7 năm trước.\n\n"
    "Kẻ thủ ác định dùng 3 tiếng gõ kính giả mạo để dọa ông lão 68 tuổi chết khiếp trong bóng tối. "
    "Nhưng khi đội kỹ thuật phục hồi đoạn ghi âm cuối cùng trong điện thoại ông Phúc lúc 21:15 — ngay giây phút hơi thở cạn dần — "
    "không hề có một tiếng kêu sợ hãi nào. Chỉ có giọng ông già nghẹn ngào run run vươn tay về phía khe cửa để hé ba ngón tay:\n\n"
    "“An ơi… ông mở cửa rồi đây… Lần này ông nghe thấy con gõ rồi… Ông không để con ở một mình trong bóng tối nữa đâu…”\n\n"
    "Bình minh 14/04 hửng nắng trên sân nhà Tân An Hòa. Khi cảnh sát phá bức tường giả hầm kho tầng trệt, họ tìm thấy hộp sáp đỏ đã mòn cùng mẩu giấy gấp gọn: "
    "'Ông nội ơi đừng khóc, An ngủ ngoan rồi.' Quỹ Nhi Đồng Thiên An chính thức cứu sống bé Nhi — và từ đêm nay, mâm cơm tầng 2 không còn phải bày thêm đôi đũa trống nữa."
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
            {"id": "gemini-4-hydrogen", "label": "Gemini 4 Hydrogen (Mặc định · Tự chuyển khi 429)"},
            {"id": "gemini-3.5-flash-lite", "label": "Gemini 3.5 Flash-Lite (Quota cao)"},
            {"id": "gemini-3.1-flash-lite", "label": "Gemini 3.1 Flash-Lite (15 RPM · 500 RPD)"},
            {"id": "gemma-3-27b-it", "label": "Gemma 3 27B (30 RPM · 14.400 RPD)"},
        ],
    }
