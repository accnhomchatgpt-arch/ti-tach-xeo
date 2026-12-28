# 11. Các màn bản đồ lớn 35 đến 44

> Năm màn 35, 37, 38, 40, 43 của đợt này (Ga Bẻ Ghi, Kho Ánh Sáng, Thư Viện Mật Mã, Đập Ba Hồ, Thành Phố Gương) đã được thay. Màn mới ở [tài liệu 12](12-nam-man-van-dong.md); dưới đây chỉ còn năm màn giữ lại.

Năm màn dùng lại các cơ chế đã có, ghép theo cách mới. "Phòng thử" vẫn ở cuối danh sách, thành màn 45. Bản đồ, hình và tên đều tự làm.

| # | Màn | Bản đồ (ô) | Ý chính với 2 người | Khi có 3 người |
|---|---|---|---|---|
| 36 | Vườn Trên Mây | 64 × 54 | Người dưới đất lái mây, cõng nhau tới chuông | Hai người lái, chồng lên nhau trong khi bạn giữ gió |
| 39 | Mỏ Đá Rơi | 128 × 36 | Buộc dây cả màn: ghì cho bạn xuống hố, sàn mục, goòng che tia | Thêm người giữ nút tắt tia và cửa chắn |
| 41 | Tháp Đồng Hồ | 64 × 72 | Hãm con lắc cho bạn lên, chuông cùng lúc, chạy đua xuống ngoài tháp | Hai phanh, ba chuông, thêm dây cót |
| 42 | Xưởng Đối Trọng | 96 × 36 | Thang nâng, cầu bập bênh, thùng nặng, cân cuối | Hai người mới đủ nặng, cân 2 người với 1 người và 1 thùng |
| 44 | Trái Tim Núi Lửa | 128 × 72 | Ba lối nguyên tố, buộc dây lấy trái tim, khói dâng, leo về miệng núi | Ba lối nối vòng, thêm người giữ tia, ba nút cuối |

Màn nào cũng có vật phẩm riêng của từng người và một vật phẩm chung giấu ở lối phụ.

## Thêm vào game

- **Bảng chữ** (`boards`): bảng chỉ để đọc.
- **Tín hiệu tự nhớ**: một tín hiệu được phép nhắc tới chính nó để bật, tắt như công tắc.

- **Phép tính giống nhau trên mọi máy** (`math.ts`): `Math.sin` và `Math.cos` của trình duyệt và của server khác nhau ở chữ số cuối, làm con lắc màn 41 lệch và máy phải xin đồng bộ lại. Nay tự tính, dùng cho cả ghế xích đu ở màn 31 và 34; `math.test.ts` chặn việc dùng lại các hàm đó trong luật chơi.

Cờ lưu, camera theo khu, nút Bản đồ và nút Ghì giống các màn 22 đến 34. Không đổi tin nhắn mạng, server hay bản lưu; số phiên bản giao thức tăng lên 5 để máy còn mở bản cũ được nhắc tải lại trang.

## Kiểm tra

| Việc | Cách làm |
|---|---|
| Thắng được với mọi cách ghép đội | `npm run levels -- skygarden mine clock counterweight volcano` |
| Thắng y hệt qua mạng trễ 130 ms | `apps/client/test/worlds*.test.ts` |
| Nút Bản đồ | `e2e/overview.mjs` |
| Không ai một mình tới được cờ | `node packages/levels/try-stage.ts <màn> --team=fw --solo`, và `stages8` đến `stages10.test.ts` |
| Không kẹt | `node packages/levels/try-stage.ts <màn> --team=fwa`: bấm loạn từ từng cờ rồi chơi tiếp |

Màn 41: từ lúc hai kim cùng chỉ XII, đội có 45 giây (2 người) hoặc 60 giây (3 người) để xuống chân tháp.

## Giới hạn

- Chưa có người thật chơi. Độ khó và thời gian mới đo bằng bot.
- Khu buộc dây (cả màn 39, chặng 2 màn 44) không duyệt hết được mọi chỗ một người tới được. Ở đó dựa vào luật: việc gạt cần dưới hố phải có bạn ghì.
- "Không kẹt" là thử ngẫu nhiên, không phải duyệt hết. Nếu vẫn kẹt, dùng "Đề nghị chơi lại màn" trong menu tạm dừng.
