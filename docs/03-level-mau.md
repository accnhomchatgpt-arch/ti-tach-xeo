# 03. Level mẫu: Đền Ba Dòng Chảy

Dữ liệu: `packages/levels/data/temple.json`.

![Đền Ba Dòng Chảy, chế độ 2 người](level-01.png)

## Bản đồ chung

34 × 19 ô (thu gọn từ 48 × 23 ở Giai đoạn 5 để thấy trọn màn trên điện thoại). Ba tuyến Lửa, Nước, Axít xếp chồng, mỗi tuyến bị chặn bởi một hồ rộng 5 ô. Cuối tuyến có cần gạt, nút và cửa sang **phòng giữa**. Thang máy đưa lên **sảnh cuối**, nơi có ba nút và cổng ra.

Màu của nút và cần cho biết nó điều khiển thứ gì **trong chế độ đang chơi**. Thứ không dùng thì mờ xám.

## COOP_2: "Đổi chỗ cho nhau"

A và B là hai người chơi. Tuyến của nguyên tố vắng mặt gọi là tuyến Z.

1. B đi tuyến của mình, gạt cần, rồi quay lại.
2. A sang tuyến của mình, giữ nút: cầu Z hiện ra.
3. B qua cầu Z, giữ nút ở đó: cửa của A mở.
4. A vào phòng giữa, giữ nút bên trái thang: cửa của B mở hẳn.
5. B đứng lên thang máy, A giữ nút sát thang máy đưa B lên. B gạt cần trên sảnh: từ đó thang máy tự lên khi có người bước vào.
6. Hai người giữ hai nút ngoài cùng, rồi một người có 6 giây chạy tới nút giữa. Cổng mở.

## COOP_3: "Ba mắt xích"

1. A giữ nút tuyến mình: cửa của B mở.
2. B vào phòng giữa, giữ nút bên trái thang: cửa của C mở hẳn.
3. **Cần cả ba cùng lúc:** A giữ nút, B giữ nút sát thang máy, C đi lên.
4. C gạt cần: cửa của A mở, thang máy tự chạy.
5. **Cần cả ba cùng lúc:** giữ ba nút trong sảnh 1 giây. Cổng mở.

A, B, C đổi giữa các nhân vật qua từng ván. Vật phẩm tím là phần thưởng thêm: phải đẩy hộp tới dưới gờ đá.

## Phòng thử puzzle

`packages/levels/data/lab.json` dùng năm module mà Đền chưa có: Multi-Element Gate, Collectible Gate, Moving Platform, Cooperative Door, Timed Escape.

## Đã kiểm tra

| Cách kiểm tra | Phạm vi |
|---|---|
| Mô hình rút gọn (`node packages/levels/check-level.mjs packages/levels/data/temple.json --solution`) | 210 tình huống đường đi, mọi trạng thái puzzle của 12 cách phân vai: đều giải được, 0 bế tắc, không ai thừa |
| Vật lý thật, chỉ bằng nút bấm | Giải trọn cả hai màn với cả 12 cách phân vai |
| Vật lý thật, dò mọi cách đi của một người | Đồng đội đứng yên thì không ai ra khỏi tuyến của mình |

## Giới hạn

- Vật lý thật với nhiều người cùng di chuyển được dò bằng cách bấm loạn từ mọi giai đoạn rồi giải tiếp (`packages/game-core/test/chaos.ts`): không gặp bế tắc, nhưng đây là thử ngẫu nhiên, không phải chứng minh.
- Hộp trong sảnh có thể che một nút. Đứng trên hộp thì không bấm được nút bên dưới, phải đẩy hộp ra.
- Lời giải mẫu mất khoảng 25–30 giây vì biết trước đường đi. Thời gian của người thật chưa đo.
- Điểm yếu cần theo dõi: ở COOP_3, A giữ nút suốt bước 1–3 (lời giải mẫu: khoảng 9 giây, người thật sẽ lâu hơn). Mục tiêu không ai chờ quá 20 giây (*).
- Chưa phải nghiệm thu. Nghiệm thu cần 2 và 3 người thật trên thiết bị riêng.
