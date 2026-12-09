"""The public case file and the private testimony bank for Mặt B."""

CASE = {
    "title": "Mặt B",
    "briefing": (
        "17:06, một chiều mưa năm 1998. Chỉ còn bốn phút nữa là đến chương trình "
        "chia tay cuối cấp. Trên bàn phát thanh, chiếc hộp ghi “Mặt B · MB-07” "
        "đang mở. Cuộn băng gốc ghi lời nhắn của cả khối đã biến mất. Ba người "
        "còn ở lại trường. Ai đã mang băng đi, và vì sao?"
    ),
    "places": [
        {
            "id": "console", "name": "Bàn phát thanh",
            "description": "Một tập phiếu giấy than mắc dưới chân chiếc máy cassette.",
            "clue": {
                "id": "slip", "title": "Phiếu giao băng",
                "text": "Nghiêng tờ giấy dưới ánh cửa sổ, bạn đọc được nét hằn: "
                        "“17:03 · MB-07 · ô 04”. Ở dòng “Người trực tiếp chuyển” "
                        "là hai chữ viết tắt H.V. Ô lý do để trống.",
            },
        },
        {
            "id": "cabinet", "name": "Tủ lưu trữ",
            "description": "Sau lớp kính mờ là những ô đánh số và một xấp thẻ bảo quản.",
            "clue": {
                "id": "moisture", "title": "Thẻ theo dõi độ ẩm",
                "text": "Thẻ ở ô 04 ghi “17:04 · MB-07”. Bên cạnh có một dấu tích ở "
                        "mục “Chuyển khỏi chỗ dột”. Góc thẻ dính một sợi giấy thấm "
                        "còn ẩm. Ô 04 thuộc ngăn bảo quản khô.",
            },
        },
        {
            "id": "stage", "name": "Sân khấu hội trường",
            "description": "Trên bục gỗ, đuôi ruy-băng đỏ thò ra dưới nắp một hộp nhạc.",
            "clue": {
                "id": "ribbon", "title": "Mẩu ruy-băng đỏ",
                "text": "Mẩu ruy-băng buộc vào một cuộn băng ghi “HN-02 · Nhạc tập”. "
                        "Sổ văn nghệ bên cạnh ghi Lan Chi nhận HN-02 lúc 16:50. "
                        "Cả hai chỗ đều ghi HN-02, khác mã MB-07 trên hộp rỗng.",
            },
        },
    ],
    "witnesses": [
        {"id": "vy", "name": "Hà Vy", "role": "Trực phòng phát thanh", "initials": "HV",
         "suggestion": "Lúc 17:03 bạn đang làm gì?"},
        {"id": "lam", "name": "Minh Lâm", "role": "Biên tập lời dẫn", "initials": "ML",
         "suggestion": "Lời dẫn hôm nay có phải thu lại không?"},
        {"id": "chi", "name": "Lan Chi", "role": "Phụ trách văn nghệ", "initials": "LC",
         "suggestion": "Bạn mang cuộn băng nào ra hội trường?"},
    ],
    "theories": [
        {"id": "edit", "label": "Mang băng đi thu lại lời dẫn"},
        {"id": "protect", "label": "Cất băng gốc để tránh nước dột"},
        {"id": "rehearse", "label": "Mượn băng cho buổi tập văn nghệ"},
    ],
}

# Each entry contains possible questions and a response. A clue can unlock a
# more precise version of the same testimony when it is shown to the witness.
TESTIMONY = {
    "vy": [
        {"questions": ["Lúc 17:03 bạn đang làm gì?", "Ở đâu khi chuông reo?",
                       "Lịch trực chiều nay thế nào?", "Alibi của bạn là gì?"],
         "answer": "Mình trực ca cuối. Gần năm giờ mình còn ngồi chép danh sách bài hát. "
                   "Đến lúc nghe tiếng nước nhỏ trên bậu cửa thì mình đứng dậy."},
        {"questions": ["Ai ký phiếu giao băng?", "H.V. là chữ ký của ai?",
                       "Ai đã lấy cuộn băng?", "Ai chuyển MB-07 đến ô số 04?",
                       "Phiếu giao băng", "Có phải bạn lấy băng không?"],
         "answer": "Muốn biết ai chuyển một cuộn, hãy xem liên giấy than trên bàn máy. "
                   "Phòng mình ai mang băng đi cũng phải ký.",
         "clue": "slip",
         "revealed": "Ừ, chữ H.V. này của mình. Ba phút sau năm giờ, mình chuyển đúng "
                     "cuộn MB-07 đến ô 04. Lý do có ghi trên thẻ của ô đó."},
        {"questions": ["Vì sao cất băng vào ngăn khô?", "Nước mưa dột có làm ướt băng?",
                       "Thẻ theo dõi độ ẩm", "Tại sao phải bảo quản cuộn băng?",
                       "Tại sao bạn làm vậy?", "Động cơ là gì?"],
         "answer": "Cơn mưa tạt nghiêng về phía cửa sổ. Xem thử thẻ bảo quản ở tủ nhé, "
                   "trên đó có ô đánh dấu lý do cho mỗi lần chuyển.",
         "clue": "moisture",
         "revealed": "Đúng là dấu tích ở mục nước dột. Mình nghe nước gõ lộp bộp lên nắp "
                     "máy nên đưa băng gốc vào ngăn khô trước khi nước chạm mép hộp."},
    ],
    "lam": [
        {"questions": ["Lời dẫn hôm nay có phải thu lại không?", "Mang băng đi sửa lời?",
                       "Bạn biên tập gì?", "Tại sao lại sửa kịch bản?",
                       "Lúc 17:03 bạn đang làm gì?", "Bạn ở đâu lúc đó?"],
         "answer": "Mình gạch một chữ trong lời chào rồi chép lại ra giấy. Đoạn ấy mình "
                   "sẽ đọc trực tiếp. Giọng các bạn cuối cấp trên cuộn gốc thì giữ nguyên."},
        {"questions": ["Có nghe thấy gì khi trời mưa?", "Tiếng nước dột ở đâu?",
                       "Có ai mang băng đi không?", "Bạn thấy ai bên máy?",
                       "Ai đã lấy băng?", "Manh mối gì?"],
         "answer": "Mình nghe ba tiếng tách, đều đến mức tưởng là nhịp thử mic. Nhìn lại "
                   "thì một giọt nước đang đọng trên bậu cửa, ngay sau bàn máy."},
        {"questions": ["H.V. là chữ ký của ai?", "Ai trực ca cuối?", "Phiếu giao băng",
                       "Ai ký nhận?", "Hà Vy làm gì?"],
         "answer": "Cuối ca có bảng phân công, còn liên phiếu giấy than nằm ở bàn phát thanh.",
         "clue": "slip", "revealed": "H.V. là cách Hà Vy ký tên trong sổ ca. Mình ký M.L. "
                     "Hai chữ ấy nằm ở dòng người chuyển, không phải người viết chương trình."},
    ],
    "chi": [
        {"questions": ["Bạn mang cuộn băng nào ra hội trường?", "Bạn lấy băng à?",
                       "Bạn mượn MB-07 để tập văn nghệ?", "Mẩu ruy-băng đỏ",
                       "HN-02 là gì?", "Cuộn băng nhạc tập có mã nào?"],
         "answer": "Cuộn của đội múa có buộc một sợi ruy-băng đỏ. Cậu cứ mở hộp ở bục "
                   "sân khấu và so mã trên nhãn với mã cuộn đang tìm.",
         "clue": "ribbon", "revealed": "HN-02 là nhạc tập của đội mình. Sợi ruy-băng đỏ "
                     "do mình buộc để khỏi lấy nhầm. MB-07 mới là cuộn lời nhắn cuối cấp."},
        {"questions": ["Lúc 17:03 bạn đang làm gì?", "Bạn ở đâu khi chuông reo?",
                       "Mấy giờ nhận nhạc tập?", "Ai ở hội trường?"],
         "answer": "Mình nhận nhạc lúc 16:50. Đến lúc chuông reo vẫn đang đếm nhịp cho "
                   "hai hàng múa ở hội trường. Sổ mượn nhạc còn để cạnh bục."},
        {"questions": ["Ai chuyển cuộn băng gốc?", "Ai lấy băng?", "Vì sao băng biến mất?",
                       "Bạn có manh mối gì?", "Nước dột", "Thấy ai cầm cuộn băng?"],
         "answer": "Từ hội trường mình không thấy được bàn máy. Người trực ca thường ghi "
                   "mã cuộn và số ô tủ khi di chuyển băng. Thử đối chiếu hai chỗ đó xem."},
    ],
}

FALLBACK = {
    "vy": "Mình chỉ biết chuyện ca trực. Cậu muốn hỏi về giờ trực, phiếu giao băng hay nước dột?",
    "lam": "Chuyện ấy mình không thấy. Mình có thể kể về lời dẫn, tiếng nước hoặc người trực ca.",
    "chi": "Đoạn ấy mình không ở đó. Cậu hỏi mình về giờ tập hay mã cuộn băng ở hội trường nhé.",
}
