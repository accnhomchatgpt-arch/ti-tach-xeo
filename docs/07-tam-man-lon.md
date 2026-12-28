# 07. Tám màn lớn (22 đến 29)

Tám màn khó, bản đồ rộng gồm nhiều khu nối tiếp. "Phòng thử" vẫn ở cuối danh sách, sau [năm màn bản đồ lớn](08-nam-man-ban-do-lon.md).

| # | Màn | Bản đồ (ô) | Cơ chế chính | Khi có 3 người |
|---|---|---|---|---|
| 22 | Hẻm Gió | 96 × 18 | Nối dây suốt màn: kéo nhau khỏi hố, nhảy cột, đi phà qua tia | Dây ngắn hơn, nối cả ba |
| 23 | Giếng Cứu Hộ | 64 × 54, đi xuống | Ghì cho bạn treo xuống gạt cần, kéo bạn lên, đổi người làm neo | Hai người cùng ghì |
| 24 | Cán Cân Khổng Lồ | 96 × 18 | Cân hai đĩa, cầu bập bênh, cân ba đĩa | Ba người, thêm một nút giữ |
| 25 | Hai Đường Hầm | 96 × 18, hai tầng | Tách đội, mở đường cho nhau, bắt buộc đổi tầng | Hai người một tầng |
| 26 | Nhà Hát Đồng Thanh | 64 × 36 | Nhấn cùng lúc trong 0,6 giây, ba nhịp nối nhau | Người thứ ba dẫn nhịp |
| 27 | Cỗ Máy Bốn Phòng | 64 × 36 | Một chiếc thùng đi qua cả bốn phòng: nạp, che tia, máy ép, bậc qua hố | Hai người giữ nút |
| 28 | Tháp Khói Tím | 32 × 72, leo lên | Khói dâng, cả đội cùng thoát | Hai người giữ cửa, sàn chở hai lượt |
| 29 | Đền Ba Ngai | 96 × 36 | Ba cánh đền ba việc cùng lúc, đoạn dây, ba ngai cùng sáng | Mỗi người một cánh, 15 giây về sàn |

## Luật riêng của tám màn này

- **Cờ lưu của cả đội** (`flags`): cờ sáng khi cả đội cùng tới. Có người gặp nạn thì cả đội về cờ gần nhất, và cửa, thùng, thang máy, khói trở về đúng lúc cờ sáng. Các màn khác vẫn làm lại từ đầu.
- **Camera theo khu** (`areas`, `view`): mỗi khu 32 × 18 ô hiện trọn trên màn hình. Bạn ở khu khác hiện trong ô nhỏ kèm mũi tên.
- **Dây** (`rope`): nối theo thứ tự xuất phát. Nút xuống thành nút **Ghì**: đứng ghì thì bạn treo không kéo mình đi được. Đang treo mà giữ nút nhảy thì leo lên. Dây không bao giờ đưa ai xuyên đất.
- **Cân** (`scale`), **cầu bập bênh** (`seesaw`), **nhấn cùng lúc** (`pulse`), **khói** (`fog`).
- **Bịt tia**: người chịu được tia đứng sát gốc tia thì tia tắt hẳn, bạn đi qua được.

## Kiểm tra

| Việc | Cách làm |
|---|---|
| Thắng được với mọi cách ghép đội | `npm run levels -- gorge well scales tunnels theater machine smoke thrones` |
| Thắng y hệt qua mạng trễ 130 ms | `apps/client/test/worlds*.test.ts` |
| Dây ổn định | `rope.test.ts` (kéo ngẫu nhiên trong 60 hang), `ropenet.test.ts` (mạng trễ 130 và 260 ms) |
| Không ai một mình qua được chặng | `stages*.test.ts` |
| Về cờ đúng trạng thái | `stages*.test.ts`, `bigmap.test.ts` |
| Không kẹt | `node packages/levels/try-stage.ts <màn> --team=fwa`: bấm loạn từ từng cờ rồi chơi tiếp |

## Giới hạn

- Chưa có người thật chơi. Độ khó và thời gian mới đo bằng bot.
- `try-stage.ts` đôi khi báo "XEM": bot không tìm ra đường tiếp. Đã đọc từng trường hợp và thấy vẫn còn đường, nhưng đây là suy luận, không phải chứng minh.
- Chưa duyệt hết cho chặng cuối các màn (cần cả đội vào cửa), chặng 3 màn 26 và Đền Ba Ngai.
- Mạng rất trễ (260 ms) thì hình đồng đội khi dây căng trượt chậm hơn vị trí thật một chút.
