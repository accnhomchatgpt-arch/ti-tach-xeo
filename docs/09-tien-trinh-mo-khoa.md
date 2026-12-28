# 09. Tiến trình và mở khóa màn

## Luật

- Thứ tự màn là thứ tự trong `levels` (`packages/levels/index.ts`). Màn 1 luôn mở; màn khác mở khi màn ngay trước đã xong. Màn đã xong chơi lại được. Sân tập luôn mở và không tính vào tiến trình.
- Khi chơi cùng bạn, màn được chọn theo tiến trình của **Trưởng phòng** (xem [10](10-quyen-truong-phong.md)). Bạn chưa mở màn đó vẫn chơi cùng được, nhưng thắng không tính vào tiến trình của bạn đó.
- Thắng là do server thấy, ghi cho cả đội cùng lúc.
- **MÀN TIẾP THEO**: mỗi người bấm một lần, server chỉ chuyển khi cả đội vừa thắng đều bấm và đều có mặt. Ai giữ nhân vật nấy; vai trong puzzle (`$a`, `$b`, `$c`) vẫn xoay. "Chơi lại, đổi vai" và bắt đầu từ phòng chờ thì chia vai mới như trước.
- Có người rớt mạng ở màn kết quả: đội chờ; họ quay lại thì chỗ và lời đồng ý vẫn còn. Quá 3 phút thì mất ghế, những người còn lại đi tiếp được nếu đủ 2 người.
- Người mới vào giữa ván thì ngồi chờ, tới ván sau mới vào.

## Mã nguồn

| Việc | Ở đâu |
|---|---|
| Mọi luật mở khóa, dùng chung server và giao diện | `packages/levels/progress.ts` |
| Ghi hoàn thành, gom đồng ý, chuyển màn | `apps/server/src/hub.ts` (`next`, `advanceTeam`, `lineup`) |
| Ký và đọc tiến trình | `apps/server/src/save.ts` (`sealPass`, `openPass`) |
| Lưu trên máy, thẻ màn | `apps/client/src/progress.ts` |

**Thêm màn mới:** thêm vào danh sách màn đúng chỗ. Số thứ tự, ổ khóa và "x/y màn" tự cập nhật. Tiến trình lưu theo tên màn nên người chơi cũ không mất gì; đừng đổi tên (`id`) của màn đã có.

## Lưu ở đâu

Không có tài khoản và không có database (giữ 0 đồng). Tiến trình nằm trong trình duyệt của từng người:

- `trio.pass`: chơi cùng bạn, có chữ ký của server. Sửa tay thì server bỏ qua.
- `trio.progress`: chơi một mình. Không mở khóa giùm phần chơi cùng bạn, vì server không thấy ván đó.

Vì vậy: xóa dữ liệu trình duyệt, dùng tab ẩn danh hoặc đổi máy thì bắt đầu lại từ màn 1. Đổi biến `ROOM_SECRET` trên Render thì chữ ký cũ hết giá trị và mọi người mất tiến trình chơi cùng bạn.

## Khi kiểm thử

- Server: `OPEN_ALL_LEVELS=1` mở mọi màn. Đừng đặt trên máy chủ thật.
- Chơi một mình: thêm `#debug-all` vào cuối địa chỉ.
- Bài thử: `progress.test.ts`, `hub.test.ts`, `node e2e/progress.mjs`.
