# 04. Báo cáo kiểm thử

Phân biệt bốn mức, vì mức sau mới chứng minh được điều mức trước không chứng minh được:

| Mức | Tình trạng |
|---|---|
| 1. Kiểm thử tự động từng phần (`npm test`) | Đã chạy |
| 2. Nhiều trình duyệt riêng trên một máy, qua server thật (`npm run e2e`) | Đã chạy, chỉ với Chromium |
| 3. Hai, ba điện thoại thật cùng Wi-Fi | **Chưa chạy**, cần người thật, xem phiếu thử bên dưới |
| 4. Qua Internet, trên game đang chạy thật | Đã chạy với trình duyệt tự động (`live.mjs`, `live-play.mjs`), **chưa** với người thật |

## Đối chiếu với tiêu chuẩn nghiệm thu

| Yêu cầu | Cách thử | Mức đã đạt |
|---|---|---|
| Tạo phòng, vào bằng mã và link, người thứ tư bị từ chối | `online.mjs`, `hub.test.ts` | 1, 2 |
| Tự phân vai, không trùng, luân phiên | `roles.test.ts`, `online.mjs` | 1, 2 |
| Đồng bộ nhân vật, nút, cửa, thang máy, hộp, vật phẩm | `netplay.mjs`, `netplay.test.ts` | 1, 2 |
| Mất mạng, tải lại trang, vào lại; server khởi động lại | `online.mjs`, `netplay.mjs` | 1, 2 |
| Người mới vào giữa ván không làm đổi ván | `online.mjs` | 1, 2 |
| COOP_2, COOP_3 giải được trên cùng bản đồ | Đền, Phòng thử: 24 lời giải và `netplay.mjs`; 20 màn mới: `npm run levels`, `worlds*.test.ts`, `live-play.mjs` | 1, 2 (bot), chưa có người thật |
| Không bế tắc | `check-level.mjs`, `chaos.ts`, `npm run levels -- --mess` | 1 |
| Không bỏ qua được puzzle | `solo.ts`, `reach.ts`, `alone.ts` | 1 |
| Thắng do server xác nhận | `hub.test.ts`, `netplay.mjs` | 1, 2 |
| Nhiều cỡ màn hình, vùng an toàn, nhiều ngón tay | `layout.test.ts`, `mobile.mjs` | 1, 2 (giả lập) |
| Chuyển ứng dụng, quay lại tab, toàn màn hình | `mobile.mjs`, `online.mjs` | 2 (giả lập) |

## Thêm ở Giai đoạn 9

- **Bấm loạn (`chaos.ts`)**: chơi tới từng giai đoạn của màn, cả đội bấm ngẫu nhiên 25 giây, rồi giải tiếp từ đó. Không ai xuyên tường, không gặp bế tắc.
- **Chống phá (`server.test.ts`)**: nút bấm giả hoặc dồn dập, gói quá lớn, giới hạn kết nối mỗi IP, tên chứa mã HTML, đầu mục bảo vệ trang.
- **Chơi lâu, máy yếu, mạng chậm (`soak.mjs`)**.
- **Tải server (`npm run load`)**: nhiều phòng 3 người bấm nút liên tục. Kết quả đo trên máy phát triển, nhanh hơn máy chủ miễn phí.

## Lỗi tìm ra và đã sửa

1. Server gửi file chưa nén: ở mạng 1,5 Mb/giây trang mất 11 giây mới mở, nay khoảng 5 giây.
2. Một máy có thể mở vô số kết nối: nay tối đa 40 trên một IP.
3. Nhạc dựng quá lâu nên vào chậm: từ gần 5 giây còn khoảng 0,15 giây trên máy phát triển.

## Hạn chế đã biết

- Chưa chạy trên Safari hay Firefox. iPhone luôn dùng Safari, nên đây là rủi ro lớn nhất.
- Đứng trên hộp thì không bấm được nút bên dưới; phải đẩy hộp ra.
- Tốc độ vẽ hình trên điện thoại chưa đo được: máy phát triển không có card đồ họa.
- Số phòng chịu được trên máy chủ miễn phí đang đặt 12, suy từ phép đo giả lập 0,1 CPU.
- Hai mươi màn mới: độ khó chưa có người thật đánh giá; xem thêm mục Giới hạn trong [tài liệu 06](06-hai-muoi-man.md).

## Phiếu thử trên máy thật (khoảng 20 phút)

Mở **https://ti-tach-xeo.onrender.com** trên từng máy. Nên có ít nhất một iPhone và một Android.

| # | Việc làm | Mong đợi | Kết quả |
|---|---|---|---|
| 1 | Một máy tạo phòng, máy kia vào bằng mã | Thấy tên nhau trong vài giây | |
| 2 | Chơi trọn Đền với 2 người, không xem gợi ý | Thắng được, không ai bế tắc. Ghi thời gian và số lần làm lại | |
| 3 | Bấm Màn tiếp theo | Sang Nhường Đường, đổi nhân vật | |
| 3b | Chơi tiếp các màn 2 tới 21 | Ghi màn nào quá khó, quá dễ hoặc khó hiểu | |
| 3c | Chơi các màn 22 tới 29 | Dây không giật, chữ và nhân vật đủ to, về đúng cờ, không ai bế tắc | |
| 3d | Chơi các màn 30 tới 34 | Tìm được đường, nút Bản đồ dễ bấm và dễ hiểu, máy không giật, không ai bế tắc | |
| 3d2 | Chơi các màn 35 tới 44 | Hiểu phải làm gì nhờ gợi ý, không ai bế tắc; ở màn 35, 37, 38, 40, 43 ném, nắm tay, chạy trốn thấy vui và công bằng | |
| 3d3 | Chơi các màn 85 tới 104 | Camera không giật, bản đồ nhỏ dễ nhìn, không ai bế tắc, thấy vui | |
| 3e | Thắng một màn, cùng bấm MÀN TIẾP THEO, đóng trình duyệt rồi mở lại | Cả đội sang cùng một màn, mở lại vẫn còn tiến trình | |
| 4 | Vừa giữ nút chạy vừa bấm nhảy | Nhảy ngay, không mất nút chạy | |
| 5 | Để ý khi cả hai cùng chạy | Hình mượt, đồng đội không giật | |
| 6 | Nghe nhạc và tiếng động bằng loa ngoài | Có tiếng, không rè, không quá to | |
| 7 | Tắt Wi-Fi một máy 10 giây rồi bật lại | Máy kia báo đang chờ, sau đó chơi tiếp đúng chỗ | |
| 8 | Sang ứng dụng khác rồi quay lại | Cả đội dừng chờ, nhạc trở lại | |
| 9 | Chơi 10 phút liên tục | Máy không nóng quá, không chậm dần | |
| 10 | Lặp lại việc 1 và 2 với 3 người | Cả ba đều có việc làm, không ai chờ quá 20 giây | |
