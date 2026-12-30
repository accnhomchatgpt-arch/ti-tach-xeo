// Động tác dùng chung cho lời giải các màn 45 đến 84. Chỉ dùng để KIỂM THỬ.
import { moverPos, type GameState } from '@trio/game-core'
import { deck, who } from './big-solutions.ts'
import type { Script, Spot } from './walker.ts'

type XY = [number, number]
/** Từng người lần lượt đi qua các chỗ, chỗ cuối giãn ra cho khỏi đè nhau. */
export const each = (s: Script, ...path: XY[]) => { for (const w of who(s)) path.forEach(([x, y], i) => { s.go({ [w]: i === path.length - 1 ? { x: x + (Number(w) - 1) * 0.9, y, near: 0.3 } : { x, y, near: 0.6 } }) }) }
/** Cả đội cùng đi tới quanh x. */
export const together = (s: Script, y: number, ...xs: number[]) => { for (const x of xs) s.go(Object.fromEntries(who(s).map((w) => [w, { x: x + (Number(w) - 1) * 0.9, y, near: 1.1 }]))) }
export const still = (s: Script) => s.press({}, () => s.team.every((r) => Math.abs(s.at(r).vx) < 0.01 && s.at(r).grounded))
/** Chỗ bám vào vòng `id`. */
export const grip = (s: Script, id: string): Spot => { const b = s.map.barriers[id] as { x: number; y: number }; return { x: b.x, y: b.y + 1.4, done: (_, p) => p.grip === id } }
export const grips = (s: Script, w: string, ...ids: string[]) => { for (const id of ids) s.go({ [w]: grip(s, id) }) }
/** `by` ném `w` về phía `dir`; đích là chỗ đứng, tên nút hoặc tên vòng bám. */
export const toss = (s: Script, by: string, w: string, dir: 'L' | 'R', to: XY | string | Spot) => s.mount(w, by).press({ [by]: `D${dir}`, [w]: dir }, () => s.at(w).flung, 2).go({ [w]: typeof to === 'string' && s.map.barriers[to]?.kind === 'ring' ? grip(s, to) : to })
/** Lần lượt bước vào bệ bật rồi lái tới chỗ `to`. */
export const flyers = (s: Script, id: string, ws: string[], [x, y]: XY) => { const b = s.map.barriers[id] as { x: number; y: number; w: number }; for (const w of ws) if (Number(w) <= s.team.length) s.go({ [w]: { x: b.x + b.w / 2, y: b.y, done: (_, p) => p.flung && p.vy < -8 } }).go({ [w]: { x: x + (Number(w) - 1) * 0.5, y, near: 0.7 } }) }
/** Lên nền `id` khi nó ở chỗ thuận, đứng cách mép trái `dx`. */
export const ride = (s: Script, w: string, id: string, dx: number, when: (at: number) => boolean, near = 0.8) => { if (s.skip >= 0) return; s.wait((q) => when(q.movers[id]!.at), 30); s.go({ [w]: deck(id, dx, near)(s) }) }
/** Nhảy xuống một đầu bập bênh quanh (x, y) tới khi mấy bạn ở đầu kia bay lên. */
export const bang = (s: Script, w: string, x: number, y: number, fly: string[]) => s.go({ [w]: { x, y, done: (q: GameState) => fly.every((o) => q.players.find((p) => p.role === s.role(o))!.flung) } })
/** Chờ buồng nào của bánh xe tới chỗ thuận rồi bước lên. */
export const board = (s: Script, w: string, id: string, n: number, when: (p: { x: number; y: number }) => boolean) => {
  if (s.skip >= 0) return
  const at = (q: GameState, k: number) => { const b = s.map.barriers[id + k] as Parameters<typeof moverPos>[0]; const p = moverPos(b, q.movers[id + k]!.at); return { x: p.x + b.w / 2, y: p.y } }
  let k = -1; s.wait((q) => (k = Array.from({ length: n }, (_, i) => i).findIndex((i) => when(at(q, i)))) >= 0, 40)
  s.go({ [w]: { ...at(s.state, k), done: (q, p) => { const t = at(q, k); return p.grounded && Math.abs(p.y - t.y) < 0.05 && Math.abs(p.x - t.x) < 1 && !p.jumpHeld } } })
}
/** Đứng lên ghế đu. */
export const seat = (s: Script, id: string): Spot => { const b = s.map.barriers[id] as Parameters<typeof moverPos>[0], at = (q: GameState) => { const p = moverPos(b, q.movers[id]!.at); return { x: p.x + b.w / 2, y: p.y } }; return { ...at(s.state), done: (q, p) => { const t = at(q); return p.grounded && Math.abs(p.y - t.y) < 0.05 && Math.abs(p.x - t.x) < b.w / 2 - 0.5 } } }
/** Rơi khỏi chỗ này xuống tới độ cao `y`. */
export const drop = (s: Script, w: string, x: number, y: number) => s.go({ [w]: { x, y, near: 1.6 } })
