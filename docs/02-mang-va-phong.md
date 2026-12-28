# 02. Mạng, phòng chơi và hosting miễn phí

Các con số đánh dấu (*) là giá trị khởi điểm, sẽ chỉnh sau khi đo. Mục 1 đến 5 đã chạy từ Giai đoạn 7.

## 1. Vòng đời phòng

```text
CHỜ ──chủ phòng bấm Bắt đầu (2–3 người)──► TẢI MÀN ──tất cả READY──► ĐANG CHƠI ──► KẾT QUẢ
 ▲                                                                   │   ▲          │
 │                                                          rớt mạng ▼   │ trở lại  │
 └──────────── hết 60 giây (*) ─────────────────────────────── TẠM DỪNG ─┘          │
 └────────────────────────── chơi lại / màn tiếp / về phòng ────────────────────────┘
```

- Mã phòng 5 ký tự, bỏ các ký tự dễ nhầm (0/O, 1/I/L). Link mời: `/?room=ABCDE`.
- Người thứ tư bị từ chối với thông báo "Phòng đã đủ 3 người".
- Vào khi đang chơi: nếu phòng còn chỗ thì ngồi ở phòng chờ đến màn sau, không đổi cấu hình đang chạy.
- Chủ phòng rời đi: người vào phòng sớm nhất còn kết nối thành chủ phòng. Chủ phòng chỉ rớt mạng thì sau 10 giây (*) mới tạm chuyển quyền, quay lại thì nhận lại.
- Người đang vắng lúc bấm Bắt đầu không bị tính vào đội, vẫn giữ ghế và chơi từ ván sau.
- Có người bấm Rời phòng giữa ván: cả đội về phòng chờ.
- Trong phòng chờ, ghế của người vắng được giữ 3 phút (*), đủ để sang ứng dụng khác gửi link.
- Phòng trống 5 phút (*) thì xóa.

## 2. Tự phân vai

1. Đếm số người để chọn COOP_2 hoặc COOP_3.
2. Liệt kê mọi cách phân vai đã qua kiểm tra của level.
3. Tính điểm lặp cho từng cách: số lần mỗi người đã giữ nhân vật đó và vị trí đó trong phòng này. Cùng nhân vật với màn vừa rồi bị cộng thêm điểm.
4. Chọn cách có điểm thấp nhất. Nếu bằng nhau thì chọn ngẫu nhiên.
5. Không có cách hợp lệ thì không cho bắt đầu và báo lý do.

Phòng 2 người vì thế lần lượt gặp cả ba cặp, Acidboy không bị bỏ quên. Vai được khóa đến hết màn và gắn với mã người chơi, nên vào lại vẫn đúng nhân vật.

## 3. Tin nhắn

Định nghĩa chính xác nằm ở `packages/protocol/index.ts`.

| Client → Server | Nội dung |
|---|---|
| `room:create`, `room:join`, `room:resume`, `room:leave` | tên, mã phòng, mã ghế |
| `room:level`, `room:start`, `room:stop` | chủ phòng chọn màn, bắt đầu ván mới (kèm màn nếu bấm Màn tiếp theo), về phòng chờ |
| `room:away`, `room:ping` | báo đang bận (mở menu, cầm dọc, sang ứng dụng khác); đo độ trễ |
| `game:ready` | đã tải xong màn, kèm mã kiểm tra dữ liệu level. Gửi lại sau mỗi lần kết nối |
| `game:input` | số nhịp và nút đang giữ, khoảng 30 lần/giây, kèm vài nhịp trước phòng khi mất tin |
| `game:restart` | đề nghị chơi lại màn; đủ cả đội thì làm lại. Hết hiệu lực sau 20 giây |
| `game:resync` | xin lại toàn bộ trạng thái |

| Server → Client | Nội dung |
|---|---|
| `room:state`, `room:notice`, `room:replaced`, `room:save` | người chơi, vai, tạm dừng, đề nghị chơi lại, kết quả; bản lưu có chữ ký |
| `game:sync` | toàn bộ trạng thái, chỉ khi bắt đầu, chơi tiếp hoặc bị lệch |
| `game:frames` | nút bấm **đã chốt** của cả đội cho 3 nhịp, 20 lần/giây; 2 giây một lần kèm mã kiểm tra trạng thái |

Server chỉ nhận **nút bấm**, không nhận vị trí hay kết quả. Tin sai định dạng hoặc gửi quá nhanh bị bỏ.

**Khác bản thiết kế đầu:** trước đây dự định gửi toàn bộ trạng thái 20 lần/giây. `game-core` cho kết quả giống hệt nhau trên mọi máy, nên chỉ cần gửi nút bấm đã chốt: nhẹ hơn nhiều, và âm thanh, cửa, thang máy của mọi máy luôn khớp. Server vẫn tự mô phỏng và là nơi duy nhất quyết định chết, thắng, mở cửa. Nếu mã kiểm tra không khớp, máy bị lệch xin lại trạng thái đầy đủ.

## 4. Giảm cảm giác trễ

- Mỗi máy giữ hai thế giới: một bản đúng như server, và một bản **đoán trước** cho cả thế giới để nhân vật của mình phản ứng ngay. Có tin mới thì dựng lại bản đoán từ bản đúng cộng những nút chưa được xác nhận.
- Chết, hết giờ và chiến thắng chỉ đến từ server. Bản đoán không bao giờ tự tuyên bố.
- Đồng đội hiển thị trễ 100 ms để luôn mượt. Sai lệch của mình được kéo về trong khoảng 80 ms.
- Đồng hồ mỗi máy tự nhanh chậm chút ít để nút bấm tới server vừa kịp.
- **Mạng khựng:** thiếu nút của ai thì thế giới đứng chờ người đó tối đa nửa giây, thay vì để nhân vật chạy tiếp theo nút cũ rồi rơi xuống hồ làm cả đội phải làm lại. Quá nửa giây thì coi như nhả nút, quá 3 giây thì tạm dừng cả đội.
- Đủ người trở lại thì đếm ngược 2 giây rồi chơi tiếp đúng chỗ cũ.

Đo trên cùng một máy tính với đường dây giả lập trễ 120–160 ms khứ hồi: mỗi máy khoảng 3 KB/giây cho cả hai chiều (11 MB/giờ), một phòng 3 người khoảng 33 MB/giờ. Server tốn khoảng 8 phần triệu giây cho mỗi nhịp của một phòng. Chưa đo trên Internet thật.

## 5. Kết nối lại

| Tình huống | Xử lý |
|---|---|
| Mất mạng ngắn, tải lại trang | Vào lại bằng mã ghế bí mật do server cấp, lưu trên máy, đúng nhân vật cũ. Server chỉ giữ dấu băm của mã này |
| Mở thêm tab bằng cùng link | Không cướp ghế của tab đang chơi; tab mới có thể vào như một người khác |
| Chuyển sang ứng dụng khác | Quá 3 giây (*) không có tín hiệu thì tạm dừng cả phòng |
| **Server miễn phí khởi động lại giữa ván** | Mỗi khi bắt đầu màn, server gửi cho mọi người một bản lưu có chữ ký. Khi vào lại, server kiểm tra chữ ký rồi dựng lại phòng ở đầu màn đang chơi |

## 6. Hosting 0 đồng

| Phần | Đề xuất | Giới hạn đã tra cứu (12/2026) |
|---|---|---|
| Frontend | **Cloudflare Pages** | Tệp tĩnh không giới hạn lượt tải và băng thông, 500 lần build/tháng |
| Frontend dự phòng | Netlify Free | 300 credit/tháng, 1 GB tốn 20 credit, tức khoảng 15 GB. Hết thì trang bị dừng đến kỳ sau |
| Backend | **Render Free, Singapore** | 750 giờ/tháng, đủ một server chạy cả tháng. Ngủ sau 15 phút không có ai, khoảng 1 phút để thức |
| Mã nguồn | GitHub Free | |

Cách sống chung với giới hạn của Render Free:

- Mở trang chủ là gọi đánh thức server ngay, trong lúc người chơi nhập tên. Hiện "Đang đánh thức máy chủ…" nếu cần.
- Trong ván luôn có tin nhắn nên server không ngủ.
- Bản lưu có chữ ký ở mục 5 xử lý việc khởi động lại bất ngờ.
- Một phòng 3 người tốn khoảng 33 MB/giờ (đo ở Giai đoạn 7, trên cùng một máy).

**Chưa xác nhận được:** mức băng thông miễn phí của Render và việc có bắt nhập thẻ khi đăng ký hay không. Không nhập thẻ thanh toán vào bất kỳ dịch vụ nào của dự án, để không thể phát sinh phí. Nếu Render bắt buộc thẻ thì dừng lại và chọn nơi khác; `game-core` không phụ thuộc nhà cung cấp.

Nguồn: [Render Free](https://render.com/docs/free) · [Netlify credit](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/credit-based-pricing-plans/) · [Cloudflare Pages](https://pages.cloudflare.com/) · [giới hạn Pages](https://developers.cloudflare.com/pages/platform/limits/index.md)
