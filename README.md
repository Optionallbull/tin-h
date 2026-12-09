# Mặt B im lặng

Một trò trinh thám học đường bằng tiếng Việt. Năm 1998, cuộn băng lời nhắn cuối cấp biến mất khỏi phòng phát thanh lúc 17 giờ 06. Khám ba địa điểm, hỏi nhân chứng bằng lời của mình và nộp kết luận với hai vật chứng.

## Chạy và xuất bản

Cài Node.js và uv, sau đó chạy các lệnh từ thư mục gốc của repo.

```sh
uv run pywrangler dev
```

Mở địa chỉ Wrangler in ra. Để xuất bản lên tài khoản Cloudflare của nhóm:

```sh
uv run pywrangler login
uv run pywrangler deploy
```

## Khi cô hỏi về code

| Câu hỏi | Mở ở đâu? |
| --- | --- |
| Đổi lời khai hay thêm câu hỏi mẫu ở đâu? | `src/case_data.py`. Mỗi nhân chứng có một nhóm câu hỏi mẫu, câu trả lời và một số lời khai chỉ mở sau khi tìm thấy vật chứng. |
| AI chọn câu trả lời thế nào? | `witness_answer()` trong `src/entry.py` chuẩn hóa tiếng Việt rồi so câu vừa nhập với các câu mẫu theo độ tương đồng cosine trên trọng số TF-IDF. Từ đặc trưng có trọng số lớn hơn. Nếu mức khớp quá thấp, nhân chứng gợi ý chủ đề mình biết. |
| Python lớp 10–11 dùng ở đâu? | Danh sách địa điểm và từ điển lời khai chứa dữ liệu. Vòng lặp so các câu hỏi. Các điều kiện trong `solve()` kiểm tra người, động cơ và cặp vật chứng. |
| Thông tin lượt chơi được lưu ở đâu? | `public/game.js` lưu tiến độ, vật chứng và lịch sử hỏi đáp trong localStorage của trình duyệt, dưới khóa `tin-h.mat-b.detective.v1`. Khi hỏi nhân chứng, trình duyệt gửi câu hỏi đến Python Worker để lấy câu trả lời. Ứng dụng không ghi tiến độ vào cơ sở dữ liệu trên máy chủ. |
| Tranh được làm thế nào? | `public/art.js` vẽ một lần lên Canvas 2D kích thước 1440 × 810 bằng JavaScript. Hạt giấy, nét chì và sắc độ được tạo theo một hạt giống cố định. Nút trên khung tranh mở bản lớn và cho lưu PNG. |
| Đổi giao diện ở đâu? | Chữ bìa nằm trong `public/index.html`. Màu, chữ và bố cục bìa nằm trong `public/style.css`. Bàn điều tra dùng `public/game.css`. |

Thử hỏi cùng một nhân chứng về phiếu giao băng hai lần, trước và sau khi khám bàn phát thanh. Bạn sẽ thấy vật chứng làm thay đổi mức độ cụ thể của lời khai.
