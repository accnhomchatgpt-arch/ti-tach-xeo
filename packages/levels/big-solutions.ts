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
  for (const w of who(s)) if (!s.won && !s.at(w).atExit) hop(s, [w, s.map.exits.find((e) => e.role === s.role(w))!.x, y])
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
  well: (s, three) => {
    const L = three ? '3' : '2', all = who(s)
    const climb = (w: string, y: number) => s.press(Object.fromEntries(all.map((o) => [o, o === w ? 'J' : 'D'])), () => s.at(w).grounded && s.at(w).y < y + 0.1)
    // Người gần giếng nhất xuống gạt cần, bạn kế bên ghì.
    s.go(three ? { 3: [10.4, 7], 2: [9.6, 7], 1: [8.6, 7] } : { 2: [10.4, 7], 1: [9.4, 7] })
    hop(s, [three ? '2' : '1', 10.6, 7], [L, 11.5, 10]); climb(L, 7)
    s.brace().go(three ? { 3: [20.5, 7], 2: [19.5, 7], 1: [18.5, 7] } : { 2: [20.5, 7], 1: [19, 7] })
    s.press(Object.fromEntries(all.map((w) => [w, 'R'])), (q) => q.players.every((p) => p.y > 27.9))
    s.go(three ? { 3: [25, 28], 2: [26, 28], 1: [27, 28] } : { 2: [25, 28], 1: [26.5, 28] }).wait((q) => q.flag === 0)
    // Giữ nút cho bạn đi thang, rồi bạn kéo lên.
    const rise = (id: string, plate: string, top: number, side: 1 | -1, stay: string, riders: string[]) => {
      const lift = s.map.barriers[id]!, edge = lift.x + 0.5 + side * 0.5, plateAt = s.map.sensors[plate]!, ground = plateAt.y
      s.brace().go(Object.fromEntries([...riders, stay].map((w) => [w, { x: plateAt.x - side * 1.3, y: ground, near: 0.4 }])))
      s.go(Object.fromEntries(riders.map((w, i) => [w, deck(id, riders.length === 1 ? 0.5 : i ? 0.5 - side * 0.2 : 0.5 + side * 0.2, 0.25)(s)])))
      s.go({ [stay]: { x: plateAt.x + side * 0.25, y: ground, near: 0.2 } }).wait((q) => Math.abs(q.movers[id]!.at - 1) < 1e-9)
      s.go(Object.fromEntries(riders.map((w, i) => [w, { x: edge + side * (riders.length === 1 || i ? 0.45 : 1.1), y: top, near: 0.25 }])))
      s.brace(...riders).go({ [stay]: { x: edge - side * 0.4, y: ground, near: 0.3 } })
      s.press(Object.fromEntries(all.map((o) => [o, o === stay ? 'J' : 'D'])), () => s.at(stay).grounded && s.at(stay).y < top + 0.1); s.brace()
    }
    rise('lift1', 'b1', 25, -1, '1', three ? ['3', '2'] : ['2'])
    s.go(three ? { 3: [7.4, 25], 2: [8.2, 25], 1: [9, 25] } : { 2: [7.4, 25], 1: [8.4, 25] })
    for (const w of [...all].reverse()) hop(s, [w, 6.1, 28]); s.brace()
    s.press(Object.fromEntries(all.map((w) => [w, 'L'])), (q) => q.players.every((p) => p.y > 43.9)).go({ 1: [4, 44], 2: [5, 44], ...(three && { 3: [6, 44] }) }).wait((q) => q.flag === 1)
    // Treo người xuống mép vực.
    s.go(three ? { 3: [12.4, 44], 2: [11.6, 44], 1: [10.6, 44] } : { 2: [12.4, 44], 1: [11.4, 44] })
    hop(s, [three ? '2' : '1', 12.6, 44], [L, 13.5, 47]); climb(L, 44); s.brace()
    s.timed((q) => {
      q.go(Object.fromEntries(all.map((w) => [w, deck('lift2', 0.6 + 0.4 * Number(w), 0.45)(q)])))
      q.wait((g) => g.movers.lift2!.at === 1)
    })
    s.press(Object.fromEntries(all.map((w) => [w, 'R'])), (q) => q.players.every((p) => p.x > 36.4 && p.y > 49.9)); s.go(three ? { 1: [38, 50], 2: [39, 50], 3: [40, 50] } : { 1: [38.5, 50], 2: [40, 50] }).wait((q) => q.flag === 2)
    rise('lift3', 'b3', 47, 1, '1', three ? ['3', '2'] : ['2'])
    if (three) rise('lift4', 'b4', 44, 1, '3', ['1', '2']); else rise('lift4', 'b4', 44, 1, '2', ['1'])
    leave(s, 55.5, 44)
  },
  scales: (s, three) => {
    const all = who(s)
    s.press({ 1: 'R' }, (q) => q.crates[0]!.y > 12.9)
    s.go({ 1: { x: 8.6, y: 13, near: 1.2, done: (_, p) => p.grounded && p.x > 6.3 && p.x < 9.6 && p.y > 11.5 } })
    if (three) s.go({ 3: { x: 8.6, y: 13, near: 1, done: (_, p) => p.grounded && p.x > 7.6 && p.x < 9.7 && p.y > 12.9 && Math.abs(p.vx) < 0.01 } })
    s.go({ 2: [12.5, 11] }).go({ 2: deck('pan2', 1, 0.6)(s) }).wait((q) => q.movers.pan2!.at === 0)
    s.go({ 2: 'g1' }); s.go({ 1: 'g2', ...(three && { 3: [26.5, 14] }) }).go({ 2: [30, 8] })
    s.go(three ? { 1: [34, 14], 2: [35, 14], 3: [36, 14] } : { 1: [34, 14], 2: [36, 14] }).wait((q) => q.flag === 0)
    // Từng người qua cầu, bạn đứng đối xứng qua trụ để giữ cầu ngang.
    const mid = 48, cross = (go: string, hold: string, far: number) => {
      s.steer((q) => {
        const x = s.at(go).x, want = Math.min(47.4, 2 * mid - x), y = s.at(hold).x, d = want - y
        return { [go]: x < far && (x < mid || Math.abs(q.movers.see!.at - 0.5) < 0.08) ? 'R' : '', [hold]: x < 46 || Math.abs(d) < 0.25 ? '' : d > 0 ? 'R' : 'L' }
      }, () => s.at(go).x >= far && s.at(go).grounded && s.at(go).y < 14.1, 40)
      s.go({ [hold]: [36, 14] })
    }
    s.go({ 2: [37, 14] }); cross('1', '2', 59.6)
    if (three) { cross('3', '2', 59.6); s.go({ 1: 'k2', 3: 'k1' }) } else s.go({ 1: 'k1' })
    s.wait((q) => Math.abs(q.movers.see!.at - 0.5) < 1e-6).go({ 2: [61, 14] })
    s.go(three ? { 1: [65, 14], 2: [66, 14], 3: [67, 14] } : { 1: [65, 14], 2: [67, 14] }).wait((q) => q.flag === 1)
    s.go({ 1: { x: 89, y: 11 } }).press({ 1: 'L' }, (q) => q.crates[1]!.y > 14.9).go({ 1: [82.5, 14] }).go({ 1: [73.5, 7] }).go({ 2: [75.5, 7] })
    if (three) s.go({ 3: 'spare' })
    s.go({ 1: deck('pan3', 2, 1.2)(s) }).go({ 2: deck('pan4', 2, 1.2)(s) }).wait((q) => q.signals.door3!.on)
    void all; s.exits()
  },
  tunnels: (s, three) => {
    const c = <T extends object>(o: T): T | object => (three ? o : {})
    s.go({ 1: 'u1' }).go({ 2: 'l1', ...c({ 3: [17.2, 16] }) }).go({ 1: [17.2, 8] })
    const own = s.role('1')
    for (const [kind, plates, x] of [['fire', ['p1', 'p2'], 21.5], ['water', ['p2', 'p3'], 25.5], ['acid', ['p1', 'p3'], 29.5]] as const) {
      if (kind !== own) s.go(three ? { 2: plates[0], 3: plates[1] } : { 2: kind === 'fire' ? 'p1' : kind === 'water' ? 'p2' : 'p3' })
      s.go({ 1: [x, 8] })
    }
    s.go({ 1: [39.4, 16] }).go({ 2: [40.4, 16], ...c({ 3: [41.4, 16] }) }).wait((q) => q.flag === 0)
    s.go({ 1: 'low.a' }).go({ 2: 'up.b', ...c({ 3: 'up.c' }) }).wait((q) => q.signals.door3!.on)
    s.go({ 1: [55, 16] }).go({ 2: [56, 16] }); if (three) s.go({ 3: [57, 16] }); s.wait((q) => q.flag === 1)
    s.go({ 1: [65.6, 8] }).press({ 1: 'R' }, (q) => q.crates[0]!.y > 15.9)
    s.go({ 1: { x: 71, y: 15, near: 1.2, done: (_, p) => p.grounded && p.x > 66 } })
    if (s.state.crates[0]!.x < 71.4) s.go({ 1: [68.8, 16] }).press({ 1: 'R' }, (q) => q.crates[0]!.x > 71.45)
    s.go({ 2: [73, 13], ...c({ 3: [74, 13] }) }).go({ 1: 'h1' }).go({ 2: 'h2', ...c({ 3: [82.6, 13] }) }).go({ 1: 'j1' }).go({ 2: 'j2', ...c({ 3: 'j3' }) }).wait((q) => q.signals.door5!.on)
    s.exits()
  },
}
