# 05. Đưa game lên Internet (0 đồng)

Một dịch vụ miễn phí trên Render phục vụ cả trang game lẫn phòng chơi, cấu hình sẵn trong `render.yaml`. Bản thiết kế cũ tách trang ra Cloudflare Pages; gộp lại thì chỉ cần một tài khoản và một link. Muốn tách sau này thì build trang với `VITE_SERVER_URL` và đặt `CLIENT_ORIGINS` cho server.

## Các bước

1. Đưa mã nguồn lên một kho GitHub (để riêng tư cũng được).
2. Vào render.com, chọn đăng nhập bằng GitHub. **Không nhập thẻ thanh toán.** Nếu Render bắt nhập thẻ thì dừng lại, đừng nhập.
3. Bấm **New**, chọn **Blueprint**, chọn kho vừa tạo, rồi xác nhận. Kiểm tra gói ghi **Free**.
4. Chờ vài phút tới khi trạng thái là **Live**. Địa chỉ có dạng `https://ti-tach-xeo.onrender.com`; nếu tên đã có người dùng, Render tự thêm vài ký tự.
5. Thử bằng ba trình duyệt tự động: `npm run live -- https://dia-chi-cua-ban`.

Từ đó, mỗi lần mã nguồn trên nhánh chính thay đổi thì Render tự cập nhật. Các phòng đang chơi sẽ tự nối lại và chơi tiếp từ đầu màn.

Nếu mục Blueprint đòi thẻ, thử **New → Web Service** với cùng kho rồi điền tay theo `render.yaml`: vùng Singapore, gói Free, lệnh build, lệnh chạy và bốn biến môi trường. `ROOM_SECRET` là một chuỗi ngẫu nhiên dài, không gửi cho ai.

## Giới hạn của gói miễn phí

| Giới hạn | Ảnh hưởng |
|---|---|
| Ngủ sau 15 phút không có ai | Người vào đầu tiên chờ khoảng một phút |
| 750 giờ mỗi tháng | Đủ cho một dịch vụ chạy cả tháng |
| 5 GB gửi ra mỗi tháng | Khoảng 0,5 MB cho lần mở đầu tiên của mỗi máy và 5 MB mỗi giờ chơi của mỗi người, tức chừng 1.000 giờ chơi. Không có thẻ thì quá mức chỉ bị tạm dừng tới tháng sau |
| 0,1 CPU, 512 MB | Đặt tối đa 12 phòng cùng lúc (`MAX_ROOMS`) |

Con số 12 phòng lấy từ phép đo trên máy phát triển bị ép xuống 0,1 CPU: 12 phòng 3 người vẫn đều nhịp, 16 phòng có lúc chậm. Chưa đo trên máy của Render.

Nguồn: [gói miễn phí](https://render.com/docs/free) · [băng thông](https://render.com/docs/outbound-bandwidth) · [hết hạn mức khi không có thẻ](https://render.com/docs/faq) · [render.yaml](https://render.com/docs/blueprint-spec)
