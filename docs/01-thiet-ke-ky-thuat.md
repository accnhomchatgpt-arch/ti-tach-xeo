# 01. Thiết kế kỹ thuật

Trạng thái: đã duyệt ở Giai đoạn 2. Mục 3 đến 7 đã cập nhật theo bản chạy được ở Giai đoạn 5. Các con số đánh dấu (*) là giá trị khởi điểm, sẽ chỉnh sau khi đo.

## 1. Ràng buộc đã chốt

- Chi phí 0 đồng. Chỉ dùng công cụ và dịch vụ miễn phí.
- 2 hoặc 3 người thật, mỗi người một thiết bị, không bot.
- Server tự phân vai. Một bản đồ chung, puzzle khác nhau giữa COOP_2 và COOP_3.
- Hình, nhạc, bản đồ tự làm. Tên game và nhân vật sẽ đổi trước khi public.

## 2. Các gói mã nguồn

| Gói | Nhiệm vụ | Không được làm |
|---|---|---|
| `packages/game-core` | Vật lý, luật nguyên tố, puzzle, điều kiện thắng | Vẽ hình, gọi mạng, đọc giờ hệ thống |
| `packages/protocol` | Kiểu tin nhắn, đóng gói trạng thái | Chứa luật chơi |
| `packages/levels` | Dữ liệu level và bộ kiểm tra | Chứa code riêng cho từng level |
| `apps/server` | Phòng, phân vai, chạy `game-core` chính thức | Tin vị trí do client gửi |
| `apps/client` | Phaser 4, giao diện, cảm ứng, âm thanh | Quyết định kết quả puzzle |

`game-core` có một hàm chính: `step(state, inputs) → { state, events }`. Cùng đầu vào phải cho cùng kết quả.

## 3. Vật lý

| Thông số | Giá trị (*) | Hệ quả thiết kế level |
|---|---|---|
| Kích thước nhân vật | 0,7 × 1,4 ô | Lối đi cao tối thiểu 2 ô |
| Tốc độ chạy | 6 ô/giây | |
| Nhảy cao | 2,6 ô | Leo được bậc 2 ô. Bậc 3 ô cần hộp |
| Nhảy xa | khoảng 4,5 ô | Hồ rộng tối đa 3 ô nhảy qua được. Hồ chắn đường phải từ 7 ô, hoặc 5 ô nếu trần chỉ cao 3 ô |
| Nhịp mô phỏng | 60 lần/giây | |

- Bấm nhảy sớm 0,1 giây trước khi chạm đất, hoặc muộn 0,1 giây sau khi rời mép, vẫn được tính (*). Điều này bù cho thao tác cảm ứng.
- Các nhân vật đi xuyên qua nhau, để không ai chặn đường hoặc đứng lên đầu nhau để bỏ qua puzzle.
- Thang: giữ nút nhảy để leo lên, thả ra thì trượt xuống chậm và dừng ở mỗi tầng. Đi ngang qua miệng thang không bị rơi. **Thay đổi so với bản duyệt:** cần thêm lệnh "xuống", vì đang đứng trên miệng thang thì không có cách nào khác để đi xuống. Trên điện thoại, nút này chỉ hiện khi đứng ở miệng thang (Giai đoạn 4).
- Nút và cần gạt kích hoạt khi chạm. Cửa không nghiền người: nếu có người đứng giữa thì chờ.
- Thứ tự mỗi nhịp: input → cảm biến → tín hiệu puzzle → cửa, cầu, thang → hộp rơi → nhân vật (và đẩy hộp) → nguy hiểm → vật phẩm → thắng.

## 4. Luật nguyên tố

| | Dung nham | Nước | Axít | Nền thường |
|---|---|---|---|---|
| Lửa | đi được | chết | chết | đi được |
| Nước | chết | đi được | chết | đi được |
| Axít | chết | chết | đi được | đi được |

Nhân vật hợp nguyên tố **lội trên mặt hồ** (chìm 0,3 ô) và tự bước lên bờ, không phải nhảy ra. Nhân vật khác chết khi chân chạm mặt hồ.

**Một người gặp nạn thì cả đội làm lại màn** (đổi ở Giai đoạn 4, thay cho điểm hồi sinh riêng). Rơi khỏi bản đồ cũng tính là gặp nạn.

| Trạng thái màn | Điều gì xảy ra | Chuyển tiếp |
|---|---|---|
| `LEVEL_READY` | Đứng ở vị trí xuất phát, đồng hồ bằng 0 | Thao tác đầu tiên → `PLAYING` |
| `PLAYING` | Chơi bình thường | Có người chết → `PLAYER_DIED`. Tất cả tới cửa → `LEVEL_COMPLETE` |
| `PLAYER_DIED` | Khóa điều khiển, thế giới đứng yên, hiện thông báo. 1,4 giây | → `LEVEL_RESETTING` |
| `LEVEL_RESETTING` | Dựng lại toàn bộ trạng thái ngay nhịp đầu. 0,4 giây | → `LEVEL_READY` |

- Chỉ có **một chỗ reset**: `resetLevel` trong `packages/game-core/src/level-flow.ts`. Nó tạo mới cả `GameState`, nên nút, cửa, thang máy thêm vào sau này tự được reset nếu nằm trong `GameState`.
- Nhiều người chết sát nhau chỉ gây một lần reset, vì ngoài `PLAYING` không còn xét chết.
- Chết và thắng cùng một nhịp: **tính là chết**. Đã thắng rồi thì không chết được nữa.

## 5. Dữ liệu level

Ví dụ đầy đủ: `packages/levels/data/temple.json`. `compileLevel(file, đội)` ghép bản đồ chung với bộ luật đúng số người và thay `$a`, `$b`, `$c`, `$z` bằng nhân vật.

```text
sharedMap    tiles, spawns, exits, zones, sensors, barriers, crates, gems
coop2/coop3  slots      vai trò trừu tượng: $a, $b, $c ($z = nguyên tố vắng mặt)
             signals    luật puzzle
             escape     tùy chọn: khi nào bắt đầu đếm ngược và bao nhiêu giây
design       chỉ dùng cho công cụ kiểm tra
```

`coop2` và `coop3` **không được** chứa địa hình, hồ hay vị trí. Bộ đọc level sẽ từ chối nếu có. Đây là cách bảo đảm hai chế độ luôn dùng chung bản đồ.

Mỗi luật puzzle có dạng "khi nào → cái gì bật → bật kiểu gì":

```json
{ "id": "lift", "mode": "hold", "when": { "all": [{ "held": "plate.$a" }, { "held": "plate.mid2" }] } }
```

| `mode` | Ý nghĩa |
|---|---|
| `hold` | Bật khi điều kiện còn đúng |
| `latch` | Bật một lần rồi giữ luôn |
| `timer` | Bật rồi tự tắt sau `seconds` giây |

## 6. 12 module puzzle

| Module | Cách ghép |
|---|---|
| Pressure Switch | cảm biến `plate` + `hold` |
| Timed Switch | `timer` |
| Multi-Element Gate | `held` có `by` (đúng nhân vật) + `all` |
| Moving Platform | vật cản `mover` có `loop`, chạy qua lại |
| Elevator | vật cản `mover`; tín hiệu `<tên>.auto` cho nó tự lên khi có người bước vào |
| Pushable Crate | `crates`, có giới hạn `min`/`max` để không kẹt; rơi xuống hồ thì tự về chỗ cũ |
| Elemental Bridge | vật cản `bridge` phủ lên hồ |
| Sequential Activation | tín hiệu sau phụ thuộc tín hiệu trước |
| Simultaneous Activation | `all` + `holdSeconds` |
| Cooperative Door | vật cản `door` + `all` |
| Collectible Gate | điều kiện `collected` |
| Timed Escape | `escape` cấp màn, hết giờ thì cả đội làm lại màn |

Mỗi module có bài kiểm thử riêng trong `packages/game-core/test/puzzle.test.ts`. Đền dùng 7 module: Pressure Switch, Timed Switch, Elevator, Pushable Crate, Elemental Bridge, Sequential và Simultaneous Activation. Phòng thử puzzle dùng 5 module còn lại.

- Đáy hồ là đá: nhảy từ tầng dưới lên thì cộc đầu, không chết. Nhờ vậy mỗi tầng chỉ cần sàn dày 1 ô.
- Cầu hiện ra khi có người đang lội thì nâng người đó lên. Cửa chờ người và hộp đi qua rồi mới đóng.
- Nền di chuyển chỉ đỡ từ phía trên, nên không bao giờ nghiền ai. Hộp không đặt được lên nền di chuyển.

## 7. Màn hình điện thoại

- Ưu tiên ngang. Mặc định **thấy trọn màn chơi**. Có tùy chọn "Phóng to" để camera theo nhân vật, khi đó mũi tên chỉ hướng đồng đội ngoài khung.
- Nút không bao giờ nằm trên khung chơi. `apps/client/src/layout.ts` thử hai cách xếp rồi chọn cách cho khung chơi lớn hơn: nút hai bên (màn hình dài 19,5:9, 20:9) hoặc một dải bên dưới (16:9, máy tính bảng).
- Người chơi chỉnh được cỡ nút, độ cao và đổi bên. Vùng nhận chạm rộng hơn hình nút.
- Màn hình dọc: hiện hướng dẫn xoay và tạm dừng.
- Độ nét tự giảm khi dưới 48 hình/giây.
- iPhone không hỗ trợ toàn màn hình cho web, nên có hướng dẫn "Thêm vào MH chính".
- Mục tiêu: tải lần đầu dưới 3 MB, giữ 60 khung hình/giây trên máy tầm trung (*).
