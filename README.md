# Tí Tách Xèo

Game giải đố phối hợp online cho 2–3 người, ưu tiên điện thoại. Ba nhân vật: Tách (lửa), Tí (nước), Xèo (axít).
Chơi tại **https://ti-tach-xeo.onrender.com** (gói miễn phí: nếu lâu không ai vào, lần mở đầu chờ khoảng một phút).

Có Sân tập, 104 màn phối hợp và một phòng thử. Đã thử bằng nhiều trình duyệt trên một máy và qua Internet, **chưa** thử trên điện thoại thật. Xem [báo cáo kiểm thử](docs/04-bao-cao-kiem-thu.md).

## Chạy thử

Cần Node.js 22 trở lên.

| Lệnh | Tác dụng |
|---|---|
| `npm install` | Cài thư viện (chỉ cần một lần) |
| `npm run dev` | Mở game để phát triển |
| `npm test` | Kiểm thử vật lý, luật chơi và level |
| `npm run build` | Kiểm tra kiểu dữ liệu và đóng gói |
| `npm run levels` | Giải các màn mới bằng nút bấm; `-- --solo` và `-- --mess` để thử kỹ hơn |
| `npm run e2e` | Tự giải các màn, thử reset, cảm ứng, phòng chơi và ván 2–3 người, đo âm thanh, chơi lâu, máy yếu trong trình duyệt (cần Playwright cài toàn cục) |

Thử trên điện thoại cùng Wi-Fi: chạy `npm run dev:phone` rồi mở địa chỉ `Network` hiện ra bằng Chrome hoặc Safari.

## Cấu trúc

| Thư mục | Nội dung |
|---|---|
| `packages/game-core` | Vật lý và luật chơi, không phụ thuộc đồ họa hay mạng |
| `packages/protocol` | Tin nhắn giữa client và server |
| `apps/server` | Server phòng chơi: phân vai, giữ ghế, bản lưu, mô phỏng ván chơi |
| `packages/levels` | Dữ liệu màn chơi, công cụ kiểm tra và lời giải mẫu |
| `apps/client` | Hình ảnh, giao diện, bàn phím, cảm ứng, âm thanh (Phaser 4) |
| `docs` | Tài liệu thiết kế |

Nhạc và âm thanh do game tự tổng hợp từ bản nhạc trong `apps/client/src/music.ts` và `sound.ts`, hình vẽ bằng mã trong `characters.ts`, `scenery.ts`, `machines.ts`, nên không dùng tài nguyên của ai khác. Phông chữ Baloo 2 theo giấy phép OFL.

- [Thiết kế kỹ thuật](docs/01-thiet-ke-ky-thuat.md)
- [Mạng, phòng và hosting miễn phí](docs/02-mang-va-phong.md)
- [Level mẫu](docs/03-level-mau.md)
- [Hai mươi màn phối hợp và cách vẽ thêm màn](docs/06-hai-muoi-man.md)
- [Tám màn lớn: dây, cờ lưu, camera theo khu](docs/07-tam-man-lon.md)
- [Năm màn bản đồ lớn: ánh sáng và gương, ghế xích đu, nút Bản đồ](docs/08-nam-man-ban-do-lon.md)
- [Các màn bản đồ lớn 36, 39, 41, 42, 44](docs/11-muoi-man-moi.md)
- [Năm màn vận động 35, 37, 38, 40, 43: ném nhau, nắm tay, chạy trốn, bẫy bất ngờ](docs/12-nam-man-van-dong.md)
- [Bốn mươi màn mới 45 đến 84: danh sách, luật chung, cách kiểm thử](docs/13-bon-muoi-man.md)
- [Camera, bản đồ, chơi lại màn, mời ra giữa ván và hai mươi màn vật lý 85 đến 104](docs/14-hai-muoi-man-vat-ly.md)
- [Tiến trình và mở khóa màn](docs/09-tien-trinh-mo-khoa.md)
- [Quyền Trưởng phòng](docs/10-quyen-truong-phong.md)
- [Đưa game lên Internet](docs/05-dua-len-internet.md)
- [Báo cáo kiểm thử và phiếu thử trên máy thật](docs/04-bao-cao-kiem-thu.md)

## Thử phòng chơi online trên máy mình

Cần Node.js 22.18 trở lên.

```bash
npm install
```

```bash
npm run online
```

Cửa sổ lệnh in ra hai loại địa chỉ: một cho chính máy đó, một cho điện thoại cùng Wi-Fi. Mở địa chỉ thứ hai trên từng điện thoại, một người bấm **Tạo phòng**, những người khác nhập mã. Nếu điện thoại không mở được, cho phép Node.js qua tường lửa của máy tính.

Khi sửa code, chạy `npm run dev:server` và `npm run dev:phone` ở hai cửa sổ.

| Biến môi trường của server | Ý nghĩa |
|---|---|
| `PORT` | Cổng, mặc định 3000 |
| `ROOM_SECRET` | Khóa ký bản lưu phòng. Phải đặt khi lên mạng, nếu không các phòng mất khi server khởi động lại |
| `CLIENT_ORIGINS` | Địa chỉ trang web được phép gọi, cách nhau bằng dấu phẩy |
| `IP_HEADER` | Đầu mục chứa IP thật khi chạy sau proxy; trên Render là `cf-connecting-ip` |
| `MAX_ROOMS` | Số phòng cùng lúc, mặc định 200; gói miễn phí nên để 12 |

Khi build trang web ở nơi khác server, đặt `VITE_SERVER_URL` là địa chỉ server.
