import { describe, expect, it } from 'vitest'
import { DEAD, Rig, type Aim } from '../src/camera.ts'

const MAP = { x: 0, y: 0, w: 96, h: 54 }, VIEW = { w: 32, h: 18 }
/** Chạy theo đường đi `path(t)`, trả về vị trí camera từng hình. */
const follow = (path: (t: number) => Aim, seconds: number, fps: number | ((i: number) => number) = 60, view = VIEW, map = MAP) => {
  const rig = new Rig(), out: { t: number; x: number; y: number; aim: Aim }[] = []
  for (let t = 0, i = 0; t < seconds; i++) { const dt = 1 / (typeof fps === 'number' ? fps : fps(i)); t += dt; const aim = path(t); rig.step(dt, aim, view, map); out.push({ t, x: rig.x, y: rig.y, aim }) }
  return out
}
const jolt = (o: { t: number; x: number }[]) => Math.max(...o.slice(2).map((p, i) => Math.abs((p.x - o[i + 1]!.x) / (p.t - o[i + 1]!.t) - (o[i + 1]!.x - o[i]!.x) / (o[i + 1]!.t - o[i]!.t))))

describe('camera', () => {
  const run = (t: number): Aim => ({ x: 20 + 6 * t, y: 27, steady: true })
  it('chạy đều qua cả bản đồ: không vọt, không khựng, không lùi, nhân vật luôn gần giữa', () => {
    const o = follow(run, 9)
    for (let i = 1; i < o.length; i++) { expect(o[i]!.x).toBeGreaterThanOrEqual(o[i - 1]!.x - 1e-9); expect((o[i]!.x - o[i - 1]!.x) * 60).toBeLessThan(6.5); expect(Math.abs(o[i]!.x - o[i]!.aim.x)).toBeLessThan(2.4) }
    expect(jolt(o)).toBeLessThan(1)
  })
  it('đi qua đi lại trong khung chết hoặc nhảy tại chỗ thì hình gần như đứng yên', () => {
    const still = follow((t) => ({ x: 48 + Math.sign(Math.sin(t * 6)) * 0.5, y: 27, steady: true }), 6).slice(60)
    expect(Math.max(...still.map((p) => p.x)) - Math.min(...still.map((p) => p.x))).toBeLessThan(0.6)
    const hop = follow((t) => { const k = (t % 0.9) / 0.76; return { x: 48, y: k < 1 ? 27 - 2.6 * 4 * k * (1 - k) : 27, steady: k >= 1 } }, 6)
    expect(Math.max(...hop.map((p) => p.y)) - Math.min(...hop.map((p) => p.y))).toBeLessThan(0.3); expect(DEAD.up).toBeGreaterThan(2.6)
  })
  it('đổi hướng gấp: tốc độ camera đổi êm', () => expect(jolt(follow((t) => ({ x: 48 + (t % 2 < 1 ? t % 1 : 1 - (t % 1)) * 6, y: 27, steady: true }), 8))).toBeLessThan(2.2))
  it('rơi nhanh nhất vẫn thấy nhân vật và phía dưới chân', () => { for (const p of follow((t) => ({ x: 48, y: 5 + Math.min(40, 18 * t), steady: false }), 3)) expect(p.aim.y - p.y).toBeLessThan(6) })
  it('không bao giờ ra ngoài bản đồ; bản đồ nhỏ hơn khung thì đứng giữa', () => {
    for (const p of follow((t) => ({ x: 48 + 47 * Math.sin(t), y: 27 + 26 * Math.cos(t * 1.7), steady: true }), 20)) { expect(p.x).toBeGreaterThanOrEqual(16 - 1e-3); expect(p.x).toBeLessThanOrEqual(80 + 1e-3); expect(p.y).toBeGreaterThanOrEqual(9 - 1e-3); expect(p.y).toBeLessThanOrEqual(45 + 1e-3) }
    expect(follow(run, 1, 60, VIEW, { x: 0, y: 0, w: 20, h: 10 }).at(-1)).toMatchObject({ x: 10, y: 5 })
  })
  it('30, 60, 120 hình/giây hay nhịp hình thất thường đều cho cùng một đường đi', () => {
    const end = [30, 60, 120, (i: number) => [30, 60, 120, 45][i % 4]!].map((f) => follow((t) => run(Math.min(t, 3)), 5, f).at(-1)!.x)
    for (const x of end) expect(Math.abs(x - end[1]!)).toBeLessThan(0.12)
  })
  it('dịch chuyển xa hơn một khung thì tới thẳng, gần hơn thì lia êm; dt = 0 (tạm dừng) thì đứng yên', () => {
    const rig = new Rig(); rig.step(1 / 60, { x: 20, y: 20, steady: true }, VIEW, MAP); rig.step(1 / 60, { x: 70, y: 40, steady: true }, VIEW, MAP); expect(rig.x).toBe(70)
    const x = rig.x; rig.step(0, { x: 60, y: 40, steady: true }, VIEW, MAP); expect(rig.x).toBe(x); rig.step(1 / 60, { x: 60, y: 40, steady: true }, VIEW, MAP); expect(rig.x).toBeGreaterThan(69)
  })
})
