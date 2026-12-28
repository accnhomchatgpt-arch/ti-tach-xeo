# 12. Năm màn vận động (35, 37, 38, 40, 43)

Yêu cầu: bỏ màn 38 và bốn màn mà việc chính là bấm công tắc theo thứ tự, thay bằng parkour, phối hợp và bất ngờ.

## Mười màn gần nhất: giữ hay thay

| # | Màn cũ | Việc chính | Quyết định |
|---|---|---|---|
| 35 | Ga Bẻ Ghi | Gạt cần ghi theo thứ tự | Thay bằng **Đảo Lò Xo** |
| 36 | Vườn Trên Mây | Lái mây, cõng nhau | Giữ |
| 37 | Kho Ánh Sáng | Xoay gương, giữ cửa chớp | Thay bằng **Sông Băng Nổi Giận** |
| 38 | Thư Viện Mật Mã | Bấm theo mật mã | Thay bằng **Móc Tay Qua Vực** |
| 39 | Mỏ Đá Rơi | Buộc dây, sàn mục | Giữ |
| 40 | Đập Ba Hồ | Giữ van theo thứ tự | Thay bằng **Hội Chợ Lộn Nhào** |
| 41 | Tháp Đồng Hồ | Con lắc, chạy đua | Giữ |
| 42 | Xưởng Đối Trọng | Thăng bằng, đẩy thùng | Giữ |
| 43 | Thành Phố Gương | Gạt gương mở cửa cho nhau | Thay bằng **Lâu Đài Nói Dối** |
| 44 | Trái Tim Núi Lửa | Buộc dây, khói đuổi | Giữ |

Tiến trình lưu theo tên riêng của màn chứ không theo số. Màn mới có tên riêng mới nên người từng qua màn cũ vẫn phải qua màn mới; các màn khác giữ nguyên dấu tích.

## Thiết kế

Bản đồ tính bằng ô. Mỗi khu trong sơ đồ rộng một màn hình, số là thứ tự đi.

### 35. Đảo Lò Xo (96 × 36), điểm nhấn: ném nhau

```
[6 cửa ra, sàn giả] <- [5 hai hồ, lò xo hất ngược] <- [4 bục cao, cờ 2]
                                                          ^ bệ lớn
[1 ném bạn lên vách] -> [2 đảo lò xo, sàn giả, cờ 1] -> [3 giếng trời]
```

2 người: một người đứng bơm cho bạn bay lên, bạn lên bơm lại. 3 người: hai người cùng bơm.

### 37. Sông Băng Nổi Giận (128 × 36), điểm nhấn: tuyết lở đuổi cả đội

```
[1 tập trượt] -> [2 đẩy tảng băng] -> [3 đảo băng, cờ 1] -> [4 quà... sàn giả!]
                                                                 v rơi
[8 bệ hất lên ban công] <- [7 cầu gãy, cờ 3] <- [6 cửa băng] <- [5 CHẠY, cờ 2]
```

Tí lội được dưới hồ nên có lối riêng. Cửa băng: người giữ nút cho bạn qua rồi đổi lại, trong lúc tuyết tới gần.

### 38. Móc Tay Qua Vực (96 × 36), điểm nhấn: nắm tay, một người trượt là cả đội bị kéo

```
[1 khe nhỏ, ba vòng] -> [2 vòng cam biết rơi, cờ 1] -> [3 leo vách rồi cùng nhảy xuống]
                                                              v
[6 sáu vòng, cửa ra] <- [5 ghế đu, cờ 3] <- [4 sàn giả, vòng, cờ 2]
```

3 người nắm thành chuỗi: người bám vòng giữ cả hai bạn bên dưới.

### 40. Hội Chợ Lộn Nhào (96 × 36), điểm nhấn: bập bênh hất người

```
[6 lò xo qua hồ, sàn giả, cửa ra] <- [5 ném bạn lên ghế đu, cờ 3] <- [4 xuống đu quay]
                                                                         ^
[1 đu quay có người đạp máy] -> [2 bập bênh hất lên bục, cờ 1, 2] -> [3 đu quay lớn]
```

3 người: hai người đứng một đầu bập bênh, người thứ ba nhảy là cả hai cùng bay.

### 43. Lâu Đài Nói Dối (128 × 36), điểm nhấn: đoạn tưởng an toàn thì có bẫy

```
[1 bảng "Lối ra", cửa sập] -> [2 hai đường mở cửa cho nhau, cờ 1] -> [3 kho báu] -> sàn sập!
                                                                          v
[7 ném bạn lên bục, cửa ra] <- [6 cầu gãy, lò xo] <- [5 lối thấp sập cửa] <- [4 tường gai, cờ 2]
```

Mỗi bẫy chỉ làm đổi đường, không giết ngay. Bảng chỉ đường nào cũng nói dối.

## Cơ chế thêm vào game-core

| Cơ chế | Cách chạy |
|---|---|
| Bệ bật (`spring`) | Hất lên đúng độ cao, có thể kèm đà ngang; nối tín hiệu thì phải có người bơm |
| Băng (`ice`) | Lấy đà và dừng đều chậm |
| Vòng bám (`ring`) | Nhảy tới là bám, bấm nhảy để phóng sang vòng sau, nút Xuống để thả. Vòng cam rơi sau 3 giây |
| Sàn giả (`fake`) | Trông như đất, có vết nứt để tinh mắt thì thấy |
| Đu quay (`orbit`) | Buồng luôn nằm ngang |
| Ném bạn (`toss`) | Bạn đứng trên đầu, bấm nút Xuống (hiện chữ "Ném") |
| Bập bênh hất (`launch`) | Rơi xuống đầu này thì người ở đầu kia bay |
| Vật đuổi (`fog.chase`) | Tuyết hoặc tường gai chạy ngang, dùng chung luật với khói dâng |
| Vùng (`zone`) | Bước vào là kích hoạt, không vẽ gì |

Nắm tay dùng lại luật dây, chỉ đổi cách vẽ. Trạng thái người chơi có thêm `grip` và `flung`; giao thức lên phiên bản 6, máy còn mở bản cũ được nhắc tải lại trang. Server, phòng, trưởng phòng và bản lưu không đổi.

Khi chết giữa lúc bị đuổi, cả đội về cờ và vật đuổi lùi lại xa cờ 18 ô.

## Kiểm tra

| Việc | Cách làm |
|---|---|
| Từng cơ chế | `packages/game-core/test/motion.test.ts` |
| Thắng với mọi cách ghép đội, và y hệt qua mạng trễ 130 ms | `apps/client/test/worlds*.test.ts` |
| Không ai một mình tới được cờ | `stages8.test.ts`, `stages10.test.ts` |
| Không kẹt | `node packages/levels/try-stage.ts <màn> --team=fw --seeds=3`: bấm loạn từ từng cờ rồi chơi tiếp |

## Giới hạn

- Chưa có người thật chơi. Độ khó, độ vui và độ công bằng mới đo bằng bot.
- Màn 38 là màn nắm tay, không duyệt hết được mọi chỗ một người tới được; hai người luôn dính nhau nên không có chuyện đi một mình.
- "Không kẹt" là thử ngẫu nhiên, không phải duyệt hết. Nếu vẫn kẹt, dùng "Đề nghị chơi lại màn" trong menu tạm dừng.
