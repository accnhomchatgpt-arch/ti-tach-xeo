# 14. Camera bám theo, bản đồ, chơi lại màn, mời ra giữa ván, và hai mươi màn vật lý (85 đến 104)

## Những gì thay đổi

| Phần | Cách làm | Nằm ở đâu |
|---|---|---|
| Camera | Luôn bám nhân vật của chính mình, không đổi mục tiêu theo bạn. Có vùng chết để bước nhỏ không làm rung, lò xo tắt dần tới hạn để không giật, và khóa trong mép bản đồ. Bạn ở ngoài khung thì có mũi tên và khung nhìn nhỏ. | `apps/client/src/camera.ts` |
| Bản đồ | Bản đồ nhỏ ở góc khung chơi, chạm vào thành bản đồ lớn (phím M; N để ẩn hiện bản đồ nhỏ). Phóng bốn nấc, lăn chuột, chụm hai ngón, kéo. Vùng đã đi qua (`seen`) do lõi game ghi nên mọi máy giống nhau; chỗ chưa tới chỉ hiện mờ, không lộ cửa ra hay lối bí mật. | `minimap.ts`, `mapview.ts` |
| Chơi lại màn | Một người bấm là đủ. Server báo trước 2,5 giây rồi dựng lại toàn bộ trạng thái; bấm thêm trong lúc đếm hoặc trong 5 giây sau đó không có tác dụng. | `apps/server/src/hub.ts` |
| Mời ra | Trưởng phòng mời ra được cả ở phòng chờ lẫn giữa ván, luôn có hộp thoại hỏi lại, server kiểm tra quyền. Mời ra giữa ván thì cả đội về phòng chờ. | `hub.ts`, `online.ts` |
| Đồ chơi vật lý | Bạt nhún, bập bênh lực, quả cầu lăn, bè chòng chành, gió, băng chuyền, móc đu, nam châm, trọng lực ngược, bể nước, bãi keo, cửa dịch chuyển, phòng trượt và phòng quay, kim đồng hồ, đèn và bóng tối. | `packages/game-core/src/toys.ts` |

Mọi đồ chơi chạy trong lõi game 60 nhịp mỗi giây, server giữ bản đúng, máy người chơi chạy đoán trước và sửa lại khi lệch, giống phần còn lại của game.

Màn 1 đến 21 vừa trọn khung hình nên không có bản đồ nhỏ.

## Hai mươi màn

| # | Màn | Cơ chế riêng | Phối hợp trực tiếp |
|---|---|---|---|
| 85 | Bạt Nhún Liên Hoàn | bạt nhún, rơi càng cao nảy càng cao | nhảy xuống bật bạn đang đứng trên bạt |
| 86 | Cõng Nhau Qua Vực Thẳm | hồ khác màu, chỉ một người lội được | cõng, ném |
| 87 | Nhà Máy Gió Điên Loạn | luồng gió nâng và đẩy, quả cầu phá tường | người giữ quạt, người bay |
| 88 | Bập Bênh Khổng Lồ | lực bật theo độ cao rơi | làm "viên đạn" bắn bạn lên |
| 89 | Sàn Nhà Biết Biến Mất | sàn theo nhịp và theo số người đứng | chia nhau qua, không dồn cục |
| 90 | Đường Băng Hỗn Loạn | băng chuyền, thùng lăn, máy ép | giữ máy ép cho bạn |
| 91 | Thế Giới Đảo Ngược | trọng lực ngược, đi trên trần | người trần mở lối cho người sàn |
| 92 | Con Tàu Chênh Vênh | bè nghiêng theo chỗ đứng | cùng dời người để giữ thăng bằng |
| 93 | Quả Cầu Mất Kiểm Soát | cầu nặng lăn, phá vách, đè nút | cùng đẩy mới nổi |
| 94 | Lũ Tràn Trong Mê Cung | nước dâng rút, hết hơi | Tí không cần thở và cho bạn thở ké |
| 95 | Cây Cầu Sụp Đổ | cầu vỡ sau lưng | bám chân bạn đang treo mà đu |
| 96 | Đu Dây Không Phanh | móc đu, đà văng | đu vào chính bạn mình |
| 97 | Thành Phố Ánh Sáng Và Bóng Tối | cầu sáng, cầu tối | một người cầm đèn soi đường |
| 98 | Sợi Dây Sinh Tử | cả đội buộc dây, gió giật | ghì chân, thả và kéo nhau |
| 99 | Nam Châm Khổng Lồ | cẩu nam châm hút người và thùng sắt | lái cẩu chở bạn, nhả tay để ném |
| 100 | Ngôi Nhà Dịch Chuyển | bốn phòng đổi chỗ | tách nhau ra rồi đón nhau |
| 101 | Cỗ Máy Xoay Chuyển | căn phòng quay, trần thành cầu thang | người ngoài quay phòng cho người trong |
| 102 | Cánh Cửa Giả | cửa dịch chuyển thật giả, tường đi xuyên được | người thấy manh mối và người dùng nó ở hai phòng khác nhau |
| 103 | Cuộc Đào Thoát Khỏi Quái Vật | quái vật vồ từng nhịp, bãi keo | gỡ keo cho bạn, ném bạn qua vực |
| 104 | Tháp Đồng Hồ | bánh răng, kim quay, quả lắc | giữ kim lớn đúng lúc làm cầu cho bạn |

Phòng thử là màn 105. Tiến trình cũ giữ nguyên vì lưu theo tên màn.
Mã màn phải khác nhau: hai màn trùng mã thì màn sau đè màn trước mà không báo lỗi, nên có bài kiểm thử riêng cho việc này.

## Đã kiểm thử

- Lời giải bằng nút bấm thật của game qua hết cả 20 màn với bốn cách ghép đội: Tách + Tí, Tách + Xèo, Tí + Xèo, và cả ba.
- Trình duyệt thật chơi qua server thật: cả 20 màn với 2 người và cả 20 màn với 3 người đều thắng, các máy có cùng trạng thái cuối.
- Camera và bản đồ: kiểm trên mọi màn ở 800 × 360, 1024 × 768 và 1280 × 720 (`node e2e/overview.mjs`).
- Chơi lại màn: `node e2e/netplay.mjs`. Mời ra giữa ván: `node e2e/host.mjs`.
- Bấm loạn 20 giây rồi xem còn đường về không: `node packages/levels/try-stage.ts <màn> --stage=<chặng>`. Máy giải có thể báo XEM hoặc hết giờ ở màn có cơ quan chuyển động liên tục dù người chơi vẫn đi được, nên phải xem tay từng chỗ. Hai chỗ kẹt thật đã sửa: giếng ở màn 98 và hố cuối ở màn 93.

## Giới hạn

- Chưa có người thật chơi thử, nên độ khó mới chỉ là ước lượng. Chưa thử trên điện thoại thật.
- Vài chặng mở đầu (chẳng hạn chặng đầu màn 91) một người có thể tự tới cờ; cờ vẫn chỉ sáng khi cả đội tới đủ.
- Mời một người ra giữa ván làm ván dừng và cả đội về phòng chờ.
- Chơi lại màn giữ nguyên vùng bản đồ đã khám phá; mọi thứ khác về như đầu.
