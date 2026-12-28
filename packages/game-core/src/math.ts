/**
 * Chuẩn JavaScript không buộc mọi trình duyệt tính Math.sin, Math.cos, Math.hypot giống nhau tới bit cuối,
 * trong khi server và các máy phải ra đúng một kết quả. Ở đây chỉ dùng cộng, trừ, nhân, chia và căn bậc hai: những phép luôn giống nhau.
 */
const series = (a: number, first: number, from: number) => { let sum = first, t = first; for (let n = from; n < from + 28; n += 2) { t *= (-a * a) / (n * (n + 1)); sum += t } return sum }
/** Chỉ dùng cho góc trong khoảng [-π, π]. */
export const sin = (a: number) => series(a, a, 2)
export const cos = (a: number) => series(a, 1, 1)
export const hypot = (x: number, y: number) => Math.sqrt(x * x + y * y)
