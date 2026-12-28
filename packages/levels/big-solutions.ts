// Lời giải dùng để KIỂM THỬ tám màn lớn. Không có trong bản phát hành.
import { ropePath, type GameState, type PlayerState } from '@trio/game-core'
import type { Script } from './walker.ts'

type Solve = (s: Script, three: boolean) => void
type Spot2 = [number, number]
const who = (s: Script) => ['1', '2', '3'].slice(0, s.team.length)
/** Từng người đi tới chỗ của mình, những người còn lại ghì dây. */
const hop = (s: Script, ...moves: [string, number, number][]) => { for (const [w, x, y] of moves) s.brace(...who(s).filter((o) => o !== w)).go({ [w]: { x, y, near: 0.2 } }) }
/**
 * Cả đội nối dây đi qua một dãy chỗ đứng. Máy tự xếp lượt (duyệt theo chiều rộng) sao cho lúc nào dây cũng đủ dài,
 * mỗi lượt một người sang chỗ kế bên. `goal` là chỗ dừng của từng người, mặc định cả đội tới chỗ cuối.
 */
function caravan(s: Script, spots: Spot2[], goal = who(s).map(() => spots.length - 1)) {
  const L = s.map.rope! - 0.12, n = s.team.length, waist = ([x, y]: Spot2) => ({ x, y: y - 0.7 })
  const len = (a: Spot2, b: Spot2) => { const p = ropePath(s.map, waist(a), waist(b), L * 2); return p ? p.slice(1).reduce((d, q, i) => d + Math.hypot(q.x - p[i]!.x, q.y - p[i]!.y), 0) : Infinity }
  const fits = spots.map((a) => spots.map((b) => len(a, b) <= L))
  const start = who(s).map((w) => { const p = s.at(w); let best = 0; spots.forEach(([x, y], i) => { const [u, v] = spots[best]!; if (Math.hypot(x - p.x, y - p.y) < Math.hypot(u - p.x, v - p.y)) best = i }); return best })
  const queue: { at: number[]; from: number; move: [number, number] }[] = [{ at: start, from: -1, move: [0, 0] }], seen = new Set([start.join()])
  for (let k = 0; k < queue.length; k++) {
    const { at } = queue[k]!
    if (at.every((v, i) => v === goal[i])) {
      const moves: [number, number][] = []
      for (let q = k; queue[q]!.from >= 0; q = queue[q]!.from) moves.unshift(queue[q]!.move)
      for (const [i, to] of moves) hop(s, [String(i + 1), ...spots[to]!])
      return
    }
    for (let i = 0; i < n; i++) for (const d of [1, -1]) {
      const next = [...at]; next[i]! += d
      if (!spots[next[i]!] || seen.has(next.join()) || (i && !fits[next[i - 1]!]![next[i]!]) || (i + 1 < n && !fits[next[i]!]![next[i + 1]!])) continue
      seen.add(next.join()); queue.push({ at: next, from: k, move: [i, next[i]!] })
    }
  }
  throw new Error(`dây quá ngắn cho đoạn ${JSON.stringify(spots)}; từ ${start}`)
}
/** Ra cửa khi đang nối dây: cả đội tới chỗ `x` trước cửa, rồi từng người vào cửa của mình. */
function leave(s: Script, x: number, y: number) {
  s.press(Object.fromEntries(who(s).map((w) => [w, 'R'])), () => s.team.every((r) => s.at(r).x > x), 6).press({}, () => s.team.every((r) => Math.abs(s.at(r).vx) < 0.01))
  const out = s.map.exits.map((e) => e.x).sort((p, q) => p - q), spots: Spot2[] = [[x + 0.5, y], ...out.filter((q) => q > x + 0.7).map((q): Spot2 => [q, y])]
  caravan(s, spots, s.team.map((r) => spots.reduce((best, [q], i) => (Math.abs(q - s.map.exits.find((e) => e.role === r)!.x) < 0.6 ? i : best), 0)))
}
/** Đứng ở vị trí `dx` tính từ mép trái của nền di chuyển. */
const deck = (id: string, dx: number, near = 0.4) => (s: Script) => {
  const at = (q: GameState) => { const b = s.map.barriers[id]!; if (b.kind !== 'mover') throw new Error(id); const k = q.movers[id]!.at; return { x: b.x + (b.to.x - b.x) * k + dx, y: b.y + (b.to.y - b.y) * k } }
  const o = at(s.state)
  return { ...o, done: (q: GameState, p: PlayerState) => { const t = at(q); return p.grounded && Math.abs(p.x - t.x) < near && Math.abs(p.y - t.y) < 0.05 && Math.abs(p.vx) < 0.01 } }
}

export const BIG_SOLUTIONS: Record<string, Solve> = {
  gorge: (s, three) => {
    const up = (w: string) => s.press(Object.fromEntries(who(s).map((o) => [o, o === w ? 'J' : 'D'])), () => s.at(w).grounded && s.at(w).y < 14.1)
    s.go(three ? { 1: [11, 17], 2: [12, 17], 3: [12.6, 17] } : { 1: [11, 17], 2: [12, 17] }); s.go({ 1: 'pit' })
    if (three) hop(s, ['2', 13, 17], ['3', 12.4, 17], ['2', 14.5, 15], ['3', 13.2, 17], ['3', 14.4, 15], ['2', 17.5, 14], ['3', 17.6, 14])
    else hop(s, ['2', 13, 17], ['2', 14.5, 15], ['2', 17.5, 14])
    up('1')
    const row: Spot2[] = [[17.6, 14], [19.6, 14], [22.4, 14], [23.4, 14], [26.5, 14], [29.5, 14], [31.4, 14], [33, 14]]
    caravan(s, row, three ? [3, 4, 5] : [3, 4]); s.wait((q) => q.signals.door!.on)
    caravan(s, [...row, [36, 14]], undefined)
    s.brace().go(three ? { 1: [36, 14], 2: [37, 14], 3: [38, 14] } : { 1: [36, 14], 2: [37, 14] }).wait((q) => q.flag === 0)
    caravan(s, [[37, 14], [39.6, 14], [42.5, 13], [43.6, 13], [46.4, 12], [47.6, 12], [50.5, 12], [53.4, 11], [54.6, 11]])
    s.patience = 6
    caravan(s, [[54.6, 11], [57.5, 12], [58.6, 12], [60.6, 14], [63, 14]])
    s.patience = 0
    s.brace().go(three ? { 1: [65, 14], 2: [66, 14], 3: [67, 14] } : { 1: [65, 14], 2: [66.5, 14] }).wait((q) => q.flag === 1)
    s.go({ [three ? '3' : '2']: 'call' })
    // Cả đội dồn về cuối phà rồi lần lượt qua từng tia lúc nó tắt.
    s.timed((q) => {
      q.go(Object.fromEntries(who(q).map((w, i) => [w, { x: 71 + i * 0.7, y: 14, done: (_: GameState, p: PlayerState) => p.grounded && p.x > 70.4 + i * 0.6 && Math.abs(p.vx) < 0.01 }])))
      q.wait((g) => g.movers.lift!.at === 1)
    })
    leave(s, 89, 14)
  },
}
void deck
