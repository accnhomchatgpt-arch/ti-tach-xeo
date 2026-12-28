# 06. Hai mươi màn phối hợp

Nối tiếp Đền Ba Dòng Chảy, tăng dần độ khó, kết thúc ở màn 21. Sau đó là [tám màn lớn](07-tam-man-lon.md), [năm màn bản đồ lớn](08-nam-man-ban-do-lon.md), rồi tới Phòng thử. Bản đồ, hình và tên đều tự làm. Mỗi màn dùng chung một bản đồ cho 2 và 3 người, chỉ khác bộ luật.

| # | Màn | Thử thách chính | Khi có 3 người |
|---|---|---|---|
| 2 | Nhường Đường | Giữ cửa cho nhau, luân phiên | Cửa sau cần hai người giữ |
| 3 | Người Mở Đường | Ba hồ, mỗi hồ chỉ một nguyên tố qua được để bật cầu | Mỗi người mở một tầng |
| 4 | Kiệu Nhau | Đứng lên đầu bạn để lên bậc cao, giữ cửa cho bạn | Hai nút trên cao |
| 5 | Hái Quả | Kiệu nhau lấy đủ vật phẩm thì cửa mở | Ba người ba vật phẩm |
| 6 | Đủ Người Mới Chạy | Cứu nhau ra khỏi phòng kín, thang máy đếm đủ người | Ba phòng, thang cần ba người |
| 7 | Thùng Nặng | Hai người cùng đẩy thùng | Người thứ ba giữ cửa |
| 8 | Tiếng Chuông | Bấm bốn chuông đúng thứ tự, mỗi tiếng chỉ vang vài giây | Năm chuông |
| 9 | Thế Chỗ | Đẩy thùng xuống nút để thay chỗ người giữ cầu | Cần cả hai thùng |
| 10 | Lá Chắn Sống | Đứng chắn tia cùng màu cho bạn đi sau | Ba tia, mỗi người chắn một tia |
| 11 | Song Hành | Hai tầng mở cửa cho nhau, cùng tiến | Tầng dưới hai người |
| 12 | Chuyến Phà | Người trên bờ lái sàn tránh tia chớp cho bạn | Hai người trên phà |
| 13 | Cửa Ngược | Nút mở cửa phải nhưng lại đóng cửa trái; một người xuống hố, bạn vòng lên cứu | Hai người giữ hai nút |
| 14 | Nhịp Đèn | Chạy theo khoảng tắt của tia, người khác giữ nhịp | Hai tầng, hai nút nhịp |
| 15 | Cõng Qua Hồ | Cõng bạn qua hồ của nguyên tố mình | Mỗi người cõng một lần |
| 16 | Phòng Điều Khiển | Một người bấm tổ hợp nâng cầu, bạn đi trên cầu | Hai người bấm |
| 17 | Đối Trọng | Dùng thùng làm đối trọng cho thang | Cần đủ hai thùng |
| 18 | Thùng Che Tia | Đẩy thùng che tia, bạn mở cửa từ tầng trên | Hai người lo cửa |
| 19 | Tiếp Sức | Cửa mở rất ngắn, 60 giây cho cả màn | Hai người nhấn cùng lúc |
| 20 | Tháp Người | Chồng người lên nhau, rồi 20 giây đón sàn nâng | Tháp ba người |
| 21 | Thang Ba Nguyên Tố | Thang đi qua ba tia, đúng người phải đứng chắn đúng lúc | Đủ cả ba nguyên tố |

## Cơ chế mới trong `game-core`

- **Đứng lên đầu nhau** (`stack: true`): chỉ bật ở màn cần; màn khác vẫn đi xuyên qua nhau như cũ. Người đang cõng không nhảy được.
- **Tia** (`beam`): không màu thì nguy hiểm với mọi người, thùng và cửa đóng chắn được. Có màu thì nhân vật cùng nguyên tố đi qua được và che cho bạn phía sau.
- **Thùng nặng** (`crate: { heavy: 2 }`), **sàn đếm người** (`aboard`), **nhịp đồng hồ** (`clock`), **điều kiện ngược** (`not`), **số ghi trên nút** (`mark`).

## Vẽ thêm một màn

1. Thêm một mục trong `packages/levels/world.ts`: bản đồ bằng ký tự (`#` đất, `H` thang, `1 2 3` chỗ xuất phát, `7 8 9` cửa ra, `r b g` vật phẩm), rồi khai báo nút, cửa, thùng trong `at` và luật trong `coop2`, `coop3`.
2. Thêm id vào danh sách trong `packages/levels/index.ts`.
3. Viết lời giải trong `packages/levels/solutions.ts`.
4. Chạy `npm run levels -- <id>`; thêm `--solo` để chứng minh một người không tự xong được, `--mess` để thử bấm loạn rồi giải tiếp.

## Cách kiểm tra

| Việc | Cách làm |
|---|---|
| Thắng được với cả bốn cách ghép đội | `npm run levels`: chỉ bằng nút bấm, vật lý thật |
| Thắng y hệt qua mạng trễ 130 ms, 2 và 3 người | `apps/client/test/worlds*.test.ts` |
| Cần đồng đội | `packages/game-core/test/alone*.test.ts` duyệt mọi chỗ một người tới được khi các bạn đứng yên |
| Không bế tắc | `npm run levels -- --mess`: bấm loạn 20 giây rồi giải tiếp, 6 lần cho mỗi số người |
| Trình duyệt thật qua server thật | `node e2e/live-play.mjs <địa chỉ> relay 2 20` (hoặc `3`) |

## Giới hạn

- Độ khó và cảm giác chơi mới do bot kiểm tra, chưa có người thật chơi thử.
- "Cần đồng đội" nghĩa là một người không thể tự xong. Chưa chứng minh rằng ở chế độ 3 người thì hai người không thể xong trước người thứ ba.
- "Không bế tắc" là thử ngẫu nhiên, không phải duyệt hết. Nếu vẫn kẹt, dùng "Đề nghị chơi lại màn" trong menu tạm dừng.
