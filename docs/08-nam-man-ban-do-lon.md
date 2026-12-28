# 08. Năm màn bản đồ lớn (30 đến 34)

Năm màn nhiều tầng, đi vòng, tách ra rồi gặp lại. "Phòng thử" ở cuối danh sách. Bản đồ, hình và tên đều tự làm.

| # | Màn | Bản đồ (ô) | Ý chính | Khi có 3 người |
|---|---|---|---|---|
| 30 | Ngôi Đền Nguyên Tố | 128 × 54 | Ba cánh làm theo thứ tự nào cũng được, đủ ba ấn thì quay lại các cánh ở tầng trên, ba ngai cùng sáng | Mỗi cánh cần hai bạn giữ hai cửa |
| 31 | Hang Dây Xích | 128 × 54 | Ghế xích đu qua vực, cân, cầu bập bênh, thang ròng rọc, vòng về đảo giữa hang | Ghế xích cần hai nút phanh; cân 2 người với 1 người và 1 thùng |
| 32 | Mê Cung Laser | 96 × 72 | Một nguồn sáng, ba gương: ánh sáng tới mắt nào thì cửa cùng màu mở | Gương ở sảnh thành bánh xe phải có người giữ |
| 33 | Pháo Đài Chuyển Động | 96 × 72 | Người tháp này chạy thang cho người tháp kia, lên nóc rồi xuống lõi | Thêm tháp giữa, mỗi thang cần cả hai tháp kia |
| 34 | Thử Thách Liên Kết | 128 × 54 | Tách lối, buộc dây, ghì cho bạn xuống hố, rồi chuỗi cuối có đồng hồ | Ba lối nối vòng, thêm người giữ tia và nút giữa |

## Cơ chế mới

- **Ánh sáng** (`light`, `mirror`, cảm biến `eye`): tia vàng vô hại, đi xuyên người, bị đất, cửa đóng và thùng chặn. Gương có hai hướng. `lightPath` tính đường tia, dùng chung cho luật và hình vẽ.
- **Cần gạt qua gạt lại** (`flip`): mỗi lần bước tới là đổi chiều; đứng yên thì không đổi tiếp.
- **Ghế xích đu** (`swing`): đu trên cung tròn; tín hiệu `<tên>.hook` kéo ghế về bờ trái.
- **Dốc** (`ramp`): đi lên đi xuống không cần nhảy.
- **Nền biến mất** (`crumble`): đứng 0,8 giây thì mất, 2 giây sau hiện lại.
- **Cờ có điều kiện** (`when`): chỉ sáng khi việc của chặng đó đã xong.
- **Nút Bản đồ** (phím M): thu cả bản đồ vào màn hình, mỗi người một chấm màu. Game vẫn chạy và vẫn điều khiển được. Chỉ hiện ở năm màn này và các màn 35 đến 44.

Cờ lưu, camera theo khu và nút Ghì giống các màn 22 đến 29.

## Kiểm tra

| Việc | Cách làm |
|---|---|
| Thắng được với mọi cách ghép đội | `npm run levels -- shrine chains prism fortress bonds` |
| Thắng y hệt qua mạng trễ 130 ms | `apps/client/test/worlds*.test.ts` |
| Nút Bản đồ trên ba cỡ màn hình | `e2e/overview.mjs` |
| Luật của từng cơ chế mới | `packages/game-core/test/grand.test.ts` |
| Không ai một mình qua được chặng | `stages5` đến `stages7.test.ts` |
| Không kẹt | `node packages/levels/try-stage.ts <màn> --team=fwa`: bấm loạn từ từng cờ rồi chơi tiếp |

Chuỗi cuối màn 34 có 140 giây (2 người) và 200 giây (3 người); bot chơi không lỗi mất 80 và 117 giây.

## Giới hạn

- Chưa có người thật chơi. Độ khó và thời gian mới đo bằng bot.
- Chặng 2 màn 34 (khu buộc dây) và chặng cuối các màn không duyệt hết được; ở đó chỉ dựa vào luật: cửa cần nhiều người đứng nhiều nút cùng lúc.
