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
export const PUSH_SPEED = 3
/** Hộp rơi xuống hồ thì trở về chỗ cũ sau từng này nhịp. */
export const CRATE_RETURN_TICKS = 60
