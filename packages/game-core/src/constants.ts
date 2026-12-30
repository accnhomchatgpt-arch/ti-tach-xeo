export const TICK_RATE = 60
export const DT = 1 / TICK_RATE

export const BODY_W = 0.7
export const BODY_H = 1.4

export const RUN_SPEED = 6
export const GROUND_ACCEL = 60
export const AIR_ACCEL = 40

export const JUMP_HEIGHT = 2.6
export const JUMP_APEX_TIME = 0.38
export const GRAVITY = (2 * JUMP_HEIGHT) / (JUMP_APEX_TIME * JUMP_APEX_TIME)
export const JUMP_SPEED = GRAVITY * JUMP_APEX_TIME
export const MAX_FALL = 18
/** Thả nút sớm thì vận tốc bay lên bị giới hạn còn mức này. */
export const JUMP_CUT_SPEED = 5

export const CLIMB_SPEED = 4
export const SLIDE_SPEED = 1.5
export const DESCEND_SPEED = 5
export const LADDER_SIDE_SPEED = 3.5

export const COYOTE_TICKS = 6
export const JUMP_BUFFER_TICKS = 6

/** Đủ cho hoạt ảnh chết và đọc thông báo. */
export const DIED_TICKS = 84
/** Màn đã khôi phục, màn che đang mở ra. */
export const RESETTING_TICKS = 24

/** Nhân vật hợp nguyên tố đi trên hồ, chìm xuống mức này. */
export const POOL_SINK = 0.3
/** Nhân vật khác chỉ chết khi thật sự chạm mặt hồ. */
export const POOL_SURFACE = 0.15
export const STEP_UP = 0.35

/** Cửa mở hoặc đóng hết trong từng này nhịp; đi lọt khi đã mở quá nửa. Cầu cũng vậy. */
export const DOOR_TICKS = 24
/** Nút nhận khi chân chạm vào, cần gạt nhận khi thân chạm vào (khoảng cách ngang, tính bằng ô). */
export const PLATE_REACH = 0.75
export const LEVER_REACH = 0.5
export const MOVER_SPEED = 4
/** Nền chạy qua lại dừng ở mỗi đầu từng này nhịp. */
export const MOVER_WAIT = 60
/** Ghế xích đu dừng lại ở mỗi đầu từng này nhịp. */
export const SWING_WAIT = 24
/** Nền biến mất: còn đứng được chừng này nhịp sau khi giẫm, rồi mất chừng này nhịp. */
export const CRUMBLE_HOLD = 48
export const CRUMBLE_GONE = 120
export const PUSH_SPEED = 3
/** Hộp rơi xuống hồ thì trở về chỗ cũ sau từng này nhịp. */
export const CRATE_RETURN_TICKS = 60

// ---------- Dây nối ----------
export const BRACE_LOAD = 3
/** Leo dây, và tốc độ người giữ bị kéo lê khi bạn leo mà mình không ghì. */
export const ROPE_CLIMB = 3
export const ROPE_DRAG = 1.5
/** Lực đung đưa khi đang treo; yếu hơn trọng lực nên phải lắc theo nhịp. */
export const SWING_ACCEL = 11
export const SWING_MAX = 10
/** Mỗi nhịp dây không dịch một người quá chừng này ô, nên không bao giờ xuyên đất. */
export const ROPE_CAP = 0.3
// ---------- Vận động ----------
/** Ném đồng đội đang đứng trên đầu: độ cao (ô, tính từ đầu người ném) và tốc độ ngang. */
export const TOSS_UP = 5
export const TOSS_SIDE = 7
/** Bập bênh bắn người hơi chếch ra ngoài. */
export const SEESAW_SIDE = 5
/** Đang bay vì bị ném hay bị bệ bật hất thì lái yếu hơn, và không bấm gì thì cứ bay theo đà. */
export const FLING_ACCEL = 12
export const ICE_ACCEL = 9
/** Với tay tới vòng bám được trong khoảng này; vòng lỏng giữ được chừng này nhịp rồi rơi. */
export const RING_REACH = 0.75
/** Phóng khỏi vòng: lên hơn 1 ô, bay ngang chừng 3 ô thì về đúng độ cao cũ. */
export const RING_JUMP = 9.4
export const RING_HOLD = 180
/** Sàn giả sập nhanh hơn nền gỗ. */
export const FAKE_HOLD = 14
/** Cờ sáng thì thứ đuổi theo lùi lại sau cờ ít nhất chừng này ô. */
export const CHASE_RELIEF = 18
/** Khoảng cách tới cờ để được tính là đã tới. */
export const FLAG_REACH = 3
/** Cờ sáng thì khói lùi xuống dưới cờ ít nhất chừng này ô. */
export const FOG_RELIEF = 9

// ---------- Đồ chơi vật lý (toys.ts) ----------
/** Gió và băng chuyền kéo người theo với gia tốc này khi đang bay theo đà. */
export const DRIFT_ACCEL = 20
export const LIFT_ACCEL = 45
/** Bơi: tốc độ ngang, lên, xuống, và lúc phóng lên khỏi mặt nước. */
export const SWIM_SPEED = 3.8
export const SWIM_UP = 4
export const SWIM_LEAP = 12.5
/** Nhịn được chừng này nhịp; lấy lại hơi nhanh gấp mười. */
export const AIR_TICKS = 600
export const AIR_SHARE = 1.6
/** Đu móc. */
export const HOOK_GRAVITY = 0.7
export const HOOK_SPEED = 13
export const HOOK_LEAP = 6
/** Dính keo: tự giãy ra sau chừng này nhịp; thoát rồi thì chừng này nhịp không dính lại. */
export const STUCK_TICKS = 420
export const FREE_TICKS = 90
export const FREE_REACH = 1.35
/** Nam châm kéo nhanh tới mức này. */
export const MAGNET_PULL = 9
/** Quả cầu: gia tốc mỗi người đẩy, tốc độ tối đa khi bị đẩy, và tốc độ đủ để húc văng người. */
export const BALL_PUSH = 9
export const BALL_SPEED = 4.5
export const BALL_KNOCK = 5
/** Trượt trên bè nghiêng: tốc độ trên mỗi đơn vị dốc. */
export const DECK_SLIDE = 7
/** Kim đồng hồ dốc hơn mức này thì không đứng được. */
export const HAND_STEEP = 1.15
/** Phần đầu của mỗi bước là lúc phòng đang chuyển động, phần còn lại đứng yên. */
export const CABIN_MOVE = 0.6
/** Bản đồ nhớ vùng đã qua theo từng mảng rộng, cao chừng này ô. */
export const SEEN_W = 8
export const SEEN_H = 6
