# 11. Mười màn bản đồ lớn (35 đến 44)

Mười màn dùng lại các cơ chế đã có, ghép theo cách mới. "Phòng thử" vẫn ở cuối danh sách, thành màn 45. Bản đồ, hình và tên đều tự làm.

| # | Màn | Bản đồ (ô) | Ý chính với 2 người | Khi có 3 người |
|---|---|---|---|---|
| 35 | Ga Bẻ Ghi | 96 × 54 | Cần ghi chỉ mở một trong hai đường: mở cho bạn là đóng của mình | Một người ở lại trạm giữ ghi |
| 36 | Vườn Trên Mây | 64 × 54 | Người dưới đất lái mây, cõng nhau tới chuông | Hai người lái, chồng lên nhau trong khi bạn giữ gió |
| 37 | Kho Ánh Sáng | 96 × 36 | Hai tia sáng xuyên tầng, gương và cửa chớp | Thêm người giữ cửa chớp |
| 38 | Thư Viện Mật Mã | 96 × 54 | Người ở phòng bên đọc mật mã, bạn bấm theo; đáp án đổi theo số người | Ba người đứng ba ký hiệu |
| 39 | Mỏ Đá Rơi | 128 × 36 | Buộc dây cả màn: ghì cho bạn xuống hố, sàn mục, goòng che tia | Thêm người giữ nút tắt tia và cửa chắn |
| 40 | Đập Ba Hồ | 96 × 54 | Ba hồ ba nguyên tố, giữ van đón nhau | Mỗi người lội một hồ, ba ổ khóa ba độ cao |
| 41 | Tháp Đồng Hồ | 64 × 72 | Hãm con lắc cho bạn lên, chuông cùng lúc, chạy đua xuống ngoài tháp | Hai phanh, ba chuông, thêm dây cót |
| 42 | Xưởng Đối Trọng | 96 × 36 | Thang nâng, cầu bập bênh, thùng nặng, cân cuối | Hai người mới đủ nặng, cân 2 người với 1 người và 1 thùng |
| 43 | Thành Phố Gương | 128 × 54 | Hai phía tách rời, gạt gương mở cửa cho nhau, gặp lại trên mái | Người thứ ba giữ nguồn sáng ở giữa |
| 44 | Trái Tim Núi Lửa | 128 × 72 | Ba lối nguyên tố, buộc dây lấy trái tim, khói dâng, leo về miệng núi | Ba lối nối vòng, thêm người giữ tia, ba nút cuối |

Màn nào cũng có vật phẩm riêng của từng người và một vật phẩm chung giấu ở lối phụ.

## Thêm vào game

- **Bảng chữ** (`boards`): bảng chỉ để đọc. Bảng trùng tên với một tín hiệu thì chỉ hiện khi tín hiệu đó bật. Bảng mật mã không hiện trong ô nhìn đồng đội và khi mở nút Bản đồ, nên phải nói cho nhau nghe.
- **Tín hiệu tự nhớ**: một tín hiệu được phép nhắc tới chính nó để bật, tắt như công tắc.

- **Phép tính giống nhau trên mọi máy** (`math.ts`): `Math.sin` và `Math.cos` của trình duyệt và của server khác nhau ở chữ số cuối, làm con lắc màn 41 lệch và máy phải xin đồng bộ lại. Nay tự tính, dùng cho cả ghế xích đu ở màn 31 và 34; `math.test.ts` chặn việc dùng lại các hàm đó trong luật chơi.

Cờ lưu, camera theo khu, nút Bản đồ và nút Ghì giống các màn 22 đến 34. Không đổi tin nhắn mạng, server hay bản lưu; số phiên bản giao thức tăng lên 5 để máy còn mở bản cũ được nhắc tải lại trang.

## Kiểm tra

| Việc | Cách làm |
|---|---|
| Thắng được với mọi cách ghép đội | `npm run levels -- station skygarden lumen codex mine dam clock counterweight mirrors volcano` |
| Thắng y hệt qua mạng trễ 130 ms | `apps/client/test/worlds*.test.ts` |
| Nút Bản đồ, bảng mật mã | `e2e/overview.mjs` |
| Không ai một mình tới được cờ | `node packages/levels/try-stage.ts <màn> --team=fw --solo`, và `stages8` đến `stages10.test.ts` |
| Không kẹt | `node packages/levels/try-stage.ts <màn> --team=fwa`: bấm loạn từ từng cờ rồi chơi tiếp |

Màn 41: từ lúc hai kim cùng chỉ XII, đội có 45 giây (2 người) hoặc 60 giây (3 người) để xuống chân tháp.

## Giới hạn

- Chưa có người thật chơi. Độ khó và thời gian mới đo bằng bot.
- Khu buộc dây (cả màn 39, chặng 2 màn 44) và một phần màn 43 không duyệt hết được mọi chỗ một người tới được. Ở đó dựa vào luật: việc gạt cần dưới hố phải có bạn ghì, cờ màn 43 chỉ sáng khi hai nút ở hai đầu bản đồ cùng có người.
- "Không kẹt" là thử ngẫu nhiên, không phải duyệt hết. Nếu vẫn kẹt, dùng "Đề nghị chơi lại màn" trong menu tạm dừng.
