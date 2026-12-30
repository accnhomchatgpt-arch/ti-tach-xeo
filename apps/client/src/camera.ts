import type { Box } from '@trio/game-core'

/** Chỗ camera nhắm tới: ngang tầm ngực nhân vật của mình. Đơn vị là ô. */
export interface Aim { x: number; y: number; /** Đang đứng vững hoặc đang bám: camera được phép về giữa theo chiều dọc. */ steady: boolean }

/** Nhân vật đi loanh quanh trong khung này thì camera đứng yên. Trên cao rộng hơn một cú nhảy nên nhảy tại chỗ không làm hình nhấp nhô. */
export const DEAD = { x: 1.1, up: 2.75, down: 0.9 }
const SMOOTH = 0.16, DRIFT_X = 1.4, DRIFT_Y = 3.2

/**
 * Camera chỉ bám một người: nhân vật của máy này. Không bao giờ đổi mục tiêu theo đồng đội.
 * Hai bước: `anchor` chỉ nhích khi nhân vật ra khỏi khung chết, rồi vị trí thật đuổi theo `anchor` bằng lò xo tắt dần tới hạn
 * (tốc độ liên tục, không vọt lố), sau cùng ép trong bản đồ. Hàm thuần, không đụng Phaser.
 */
export class Rig {
  x = 0; y = 0
  private ax = 0; private ay = 0; private vx = 0; private vy = 0
  private fresh = true
  /** Lần tới nhảy thẳng tới nơi: vào màn, làm lại từ cờ, đổi kiểu xem. */
  cut() { this.fresh = true }

  step(dt: number, aim: Aim, view: { w: number; h: number }, map: Box) {
    const far = Math.abs(aim.x - this.x) > view.w || Math.abs(aim.y - this.y) > view.h
    if (this.fresh || far || !Number.isFinite(this.x)) { this.ax = aim.x; this.ay = aim.y; this.vx = this.vy = 0; [this.x, this.y] = this.bound(view, map); this.fresh = false; return }
    if (dt <= 0) return
    // Màn hình nhỏ hoặc đang phóng to thì khung chết nhỏ lại theo, nhân vật không bao giờ sát mép.
    const s = Math.min(1, view.h / 14), t = Math.min(dt, 0.1)
    const pull = (a: number, v: number, lo: number, hi: number) => (v < a - lo ? v + lo : v > a + hi ? v - hi : a)
    this.ax = pull(this.ax, aim.x, DEAD.x * s, DEAD.x * s); this.ay = pull(this.ay, aim.y, DEAD.up * s, DEAD.down * s)
    this.ax += (aim.x - this.ax) * (1 - Math.exp(-t * DRIFT_X))
    if (aim.steady) this.ay += (aim.y - this.ay) * (1 - Math.exp(-t * DRIFT_Y))
    const [tx, ty] = this.bound(view, map);
    [this.x, this.vx] = spring(this.x, tx, this.vx, t); [this.y, this.vy] = spring(this.y, ty, this.vy, t)
  }
  private bound(view: { w: number; h: number }, m: Box): [number, number] {
    const fit = (v: number, half: number, from: number, size: number) => (size <= half * 2 ? from + size / 2 : Math.min(from + size - half, Math.max(from + half, v)))
    return [fit(this.ax, view.w / 2, m.x, m.w), fit(this.ay, view.h / 2, m.y, m.h)]
  }
}
/** Nghiệm đúng của lò xo tắt dần tới hạn, nên kết quả không phụ thuộc số hình mỗi giây. */
function spring(x: number, to: number, v: number, dt: number): [number, number] {
  const w = 2 / SMOOTH, e = Math.exp(-w * dt), d = x - to, k = (v + w * d) * dt
  return [to + (d + k) * e, (v - w * k) * e]
}
