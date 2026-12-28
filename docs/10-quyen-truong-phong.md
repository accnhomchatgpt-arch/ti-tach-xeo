# 10. Quyền Trưởng phòng

Mọi quyền do server giữ. Trình duyệt chỉ gửi yêu cầu; server tự xem ghế nào đang gửi, không tin dữ liệu người gửi tự khai.

## Ai là Trưởng phòng

1. Người tạo phòng.
2. Người đó **rời hẳn** (bấm Rời phòng, hoặc mất mạng quá 3 phút nên mất ghế): chuyển hẳn cho người vào sớm nhất còn lại.
3. Người đó **vắng tạm** quá 10 giây: người có mặt vào sớm nhất giữ quyền thay. Quay lại thì nhận lại quyền. Người giữ thay không mời được Trưởng phòng thật ra.

## Chọn màn và bắt đầu

- Chỉ Trưởng phòng có nút CHỌN MÀN, và chỉ chọn được màn trong tiến trình (có chữ ký) của mình.
- Đổi màn thì mọi người phải bấm Sẵn sàng lại. Tin sẵn sàng cho màn cũ tới muộn thì bị bỏ.
- Bắt đầu được khi có từ 2 người và mọi bạn **đang có mặt** đã sẵn sàng. Người đang vắng giữ ghế, chơi từ ván sau.
- Ở màn kết quả, "MÀN TIẾP THEO" cần cả đội đồng ý; "Chơi lại, đổi vai" là của Trưởng phòng.
- Trưởng phòng mới chưa mở màn đang chọn thì phòng lùi về màn của người đó.

## Mời ra

- Có hộp thoại hỏi lại. Người bị mời ra về trang chủ, thấy thông báo, mã ghế cũ hết giá trị. Giữa ván thì ván dừng, cả đội về phòng chờ.
- Nhập lại mã phòng thì phải chờ Trưởng phòng bấm Cho vào (tối đa 60 giây). Bị từ chối thì 60 giây sau mới xin tiếp được; ba lần thì cả nhóm chung mạng phải chờ.
- Nhận ra người bị mời ra bằng mã ngẫu nhiên của trình duyệt **hoặc** địa chỉ mạng. Bạn chung Wi-Fi vì vậy cũng phải hỏi một lần; cho vào rồi thì không hỏi nữa.
- Giới hạn: không có tài khoản, nên ai đổi cả trình duyệt lẫn mạng thì vào được như người lạ.
- Server chỉ giữ dấu băm của hai thứ trên. Bản lưu phòng có danh sách bị mời ra (8 người gần nhất), nên server khởi động lại vẫn nhớ, kể cả khi họ vào trước bằng bản lưu cũ.

## Mã nguồn

| Việc | Ở đâu |
|---|---|
| Luật | `apps/server/src/hub.ts`: `host`, `kick`, `answer`, `learnBans`, `level`, `set`, `start` |
| Tin nhắn (`PROTOCOL` 4) | `packages/protocol/index.ts`: `room:ready`, `room:kick`, `room:answer`, `room:kicked`, `room:seat`, `room:denied` |
| Giao diện | `apps/client/src/online.ts` |
| Bài thử | `hub.test.ts` ("quyền Trưởng phòng"), `server.test.ts`, `node e2e/host.mjs` |
