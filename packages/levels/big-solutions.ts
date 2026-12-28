// Lời giải dùng để KIỂM THỬ tám màn lớn. Không có trong bản phát hành.
import { ropePath, type GameState, type PlayerState } from '@trio/game-core'
import type { Script } from './walker.ts'

export type Solve = (s: Script, three: boolean) => void
export type Spot2 = [number, number]
export const who = (s: Script) => ['1', '2', '3'].slice(0, s.team.length)
/** Từng người đi tới chỗ của mình, những người còn lại ghì dây. */
export const hop = (s: Script, ...moves: [string, number, number][]) => { for (const [w, x, y] of moves) s.brace(...who(s).filter((o) => o !== w)).go({ [w]: { x, y, near: s.near } }) }
/**
 * Cả đội nối dây đi qua một dãy chỗ đứng. Máy tự xếp lượt (duyệt theo chiều rộng) sao cho lúc nào dây cũng đủ dài,
 * mỗi lượt một người sang chỗ kế bên. `goal` là chỗ dừng của từng người, mặc định cả đội tới chỗ cuối.
 */
export function caravan(s: Script, spots: Spot2[], goal = who(s).map(() => spots.length - 1)) {
  if (s.skip >= 0) return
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
export function leave(s: Script, x: number, y: number) {
  s.press(Object.fromEntries(who(s).map((w) => [w, 'R'])), () => s.team.every((r) => s.at(r).x > x), 6).press({}, () => s.team.every((r) => Math.abs(s.at(r).vx) < 0.01))
  const out = s.map.exits.map((e) => e.x).sort((p, q) => p - q), spots: Spot2[] = [[x + 0.5, y], ...out.filter((q) => q > x + 0.7).map((q): Spot2 => [q, y])]
  caravan(s, spots, s.team.map((r) => spots.reduce((best, [q], i) => (Math.abs(q - s.map.exits.find((e) => e.role === r)!.x) < 0.6 ? i : best), 0)))
  for (const w of who(s)) if (!s.won && !s.at(w).atExit) hop(s, [w, s.map.exits.find((e) => e.role === s.role(w))!.x, y])
}
/** Đứng ở vị trí `dx` tính từ mép trái của nền di chuyển. */
export const deck = (id: string, dx: number, near = 0.4) => (s: Script) => {
  const at = (q: GameState) => { const b = s.map.barriers[id]!; if (b.kind !== 'mover') throw new Error(id); const k = q.movers[id]!.at; return { x: b.x + (b.to.x - b.x) * k + dx, y: b.y + (b.to.y - b.y) * k } }
  const o = at(s.state)
  return { ...o, done: (q: GameState, p: PlayerState) => { const t = at(q); return p.grounded && Math.abs(p.x - t.x) < near && Math.abs(p.y - t.y) < 0.05 && Math.abs(p.vx) < 0.01 } }
}

/** Một người giữ nút cho thang đưa các bạn lên, rồi các bạn ghì và kéo người đó. */
const rise = (s: Script, id: string, plate: string, top: number, side: 1 | -1, stay: string, riders: string[]) => {
  const all = who(s), lift = s.map.barriers[id]!, edge = lift.x + 0.5 + side * 0.5, plateAt = s.map.sensors[plate]!, ground = plateAt.y
  s.brace().go(Object.fromEntries([...riders, stay].map((w) => [w, { x: plateAt.x - side * 1.3, y: ground, near: 0.4 }])))
  s.go(Object.fromEntries(riders.map((w, i) => [w, deck(id, riders.length === 1 ? 0.5 : i ? 0.5 - side * 0.2 : 0.5 + side * 0.2, 0.25)(s)])))
  s.go({ [stay]: { x: plateAt.x + side * 0.25, y: ground, near: 0.2 } }).wait((q) => Math.abs(q.movers[id]!.at - 1) < 1e-9)
  s.go(Object.fromEntries(riders.map((w, i) => [w, { x: edge + side * (riders.length === 1 || i ? 0.45 : 1.1), y: top, near: 0.25 }])))
  s.brace(...riders).go({ [stay]: { x: edge - side * 0.4, y: ground, near: 0.3 } })
  s.press(Object.fromEntries(all.map((o) => [o, o === stay ? 'J' : 'D'])), () => s.at(stay).grounded && s.at(stay).y < top + 0.1); s.brace()
}
/** Mọi người đứng cạnh nút của mình (cách `gap` ô về phía `side`), rồi cùng bước lên một lúc. */
function chord(s: Script, plan: Record<string, [string, 1 | -1]>, until: (q: GameState) => boolean) {
  const at = (w: string) => s.map.sensors[plan[w]![0]]!, list = Object.keys(plan)
  s.go(Object.fromEntries(list.map((w) => [w, { x: at(w).x + plan[w]![1] * 1.2, y: at(w).y, near: 0.22 }])))
  s.steer(() => Object.fromEntries(list.map((w) => { const d = at(w).x - s.at(w).x; return [w, Math.abs(d) < 0.35 ? '' : d > 0 ? 'R' : 'L'] })), until, 1.5)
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
    s.brace().go(three ? { 1: [36, 14], 2: [37, 14], 3: [38, 14] } : { 1: [36, 14], 2: [37, 14] }).flag(0)
    caravan(s, [[37, 14], [39.6, 14], [42.5, 13], [43.6, 13], [46.4, 12], [47.6, 12], [50.5, 12], [53.4, 11], [54.6, 11]])
    s.patience = 6
    caravan(s, [[54.6, 11], [57.5, 12], [58.6, 12], [60.6, 14], [63, 14]])
    s.patience = 0
    s.brace().go(three ? { 1: [65, 14], 2: [66, 14], 3: [67, 14] } : { 1: [65, 14], 2: [66.5, 14] }).flag(1)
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
    s.go(three ? { 3: [25, 28], 2: [26, 28], 1: [27, 28] } : { 2: [25, 28], 1: [26.5, 28] }).flag(0)
    rise(s, 'lift1', 'b1', 25, -1, '1', three ? ['3', '2'] : ['2'])
    s.go(three ? { 3: [7.4, 25], 2: [8.2, 25], 1: [9, 25] } : { 2: [7.4, 25], 1: [8.4, 25] })
    for (const w of [...all].reverse()) hop(s, [w, 6.1, 28]); s.brace()
    s.press(Object.fromEntries(all.map((w) => [w, 'L'])), (q) => q.players.every((p) => p.y > 43.9)).go({ 1: [4, 44], 2: [5, 44], ...(three && { 3: [6, 44] }) }).flag(1)
    // Treo người xuống mép vực.
    s.go(three ? { 3: [12.4, 44], 2: [11.6, 44], 1: [10.6, 44] } : { 2: [12.4, 44], 1: [11.4, 44] })
    hop(s, [three ? '2' : '1', 12.6, 44], [L, 13.5, 47]); climb(L, 44); s.brace()
    s.timed((q) => {
      q.go(Object.fromEntries(all.map((w) => [w, deck('lift2', 0.6 + 0.4 * Number(w), 0.45)(q)])))
      q.wait((g) => g.movers.lift2!.at === 1)
    })
    s.press(Object.fromEntries(all.map((w) => [w, 'R'])), (q) => q.players.every((p) => p.x > 36.4 && p.y > 49.9)); s.go(three ? { 1: [38, 50], 2: [39, 50], 3: [40, 50] } : { 1: [38.5, 50], 2: [40, 50] }).flag(2)
    rise(s, 'lift3', 'b3', 47, 1, '1', three ? ['3', '2'] : ['2'])
    if (three) rise(s, 'lift4', 'b4', 44, 1, '3', ['1', '2']); else rise(s, 'lift4', 'b4', 44, 1, '2', ['1'])
    leave(s, 55.5, 44)
  },
  scales: (s, three) => {
    const all = who(s)
    s.press({ 1: 'R' }, (q) => q.crates[0]!.y > 12.9)
    s.go({ 1: { x: 8.6, y: 13, near: 1.2, done: (_, p) => p.grounded && p.x > 6.3 && p.x < 9.6 && p.y > 11.5 } })
    if (three) s.go({ 3: { x: 8.6, y: 13, near: 1, done: (_, p) => p.grounded && p.x > 7.6 && p.x < 9.7 && p.y > 12.9 && Math.abs(p.vx) < 0.01 } })
    s.go({ 2: [12.5, 11] }).go({ 2: deck('pan2', 1, 0.6)(s) }).wait((q) => q.movers.pan2!.at === 0)
    s.go({ 2: 'g1' }); s.go({ 1: 'g2', ...(three && { 3: [26.5, 14] }) }).go({ 2: [30, 8] })
    s.go(three ? { 1: [34, 14], 2: [35, 14], 3: [36, 14] } : { 1: [34, 14], 2: [36, 14] }).flag(0)
    // Từng người qua cầu, bạn đứng đối xứng qua trụ để giữ cầu ngang.
    const mid = 48, cross = (go: string, hold: string, far: number) => {
      s.steer((q) => {
        const x = s.at(go).x, want = Math.min(47.4, 2 * mid - x), y = s.at(hold).x, d = want - y
        return { [go]: x < far && (x < mid || Math.abs(q.movers.see!.at - 0.5) < 0.08 || s.at(go).y < 13) ? (x > 55.8 && q.time % 40 < 24 ? 'RJ' : 'R') : '', [hold]: x < 46 || Math.abs(d) < 0.25 ? '' : d > 0 ? 'R' : 'L' }
      }, () => s.at(go).x >= far && s.at(go).grounded && s.at(go).y < 12.1, 40)
    }
    s.go({ 2: [37, 14] }); cross('1', '2', 58.6)
    if (three) { cross('2', '3', 58.6); s.go({ 1: 'k2', 2: 'k1' }) } else s.go({ 1: 'k1' })
    s.wait((q) => Math.abs(q.movers.see!.at - 0.5) < 1e-6).go({ [three ? '3' : '2']: [61, 12] })
    s.go(three ? { 1: [65, 14], 2: [66, 14], 3: [67, 14] } : { 1: [65, 14], 2: [67, 14] }).flag(1)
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
    s.go({ 1: [39.4, 16] }).go({ 2: [40.4, 16], ...c({ 3: [41.4, 16] }) }).flag(0)
    s.go({ 1: 'low.a' }).go({ 2: 'up.b', ...c({ 3: 'up.c' }) }).wait((q) => q.signals.door3!.on)
    s.go({ 1: [55, 16] }).go({ 2: [56, 16] }); if (three) s.go({ 3: [57, 16] }); s.flag(1)
    s.go({ 1: [65.6, 8] }).press({ 1: 'R' }, (q) => q.crates[0]!.y > 15.9)
    s.go({ 1: { x: 71, y: 15, near: 1.2, done: (_, p) => p.grounded && p.x > 66 } })
    if (s.state.crates[0]!.x < 71.4) s.go({ 1: [68.8, 16] }).press({ 1: 'R' }, (q) => q.crates[0]!.x > 71.45)
    s.go({ 2: [73, 13], ...c({ 3: [74, 13] }) }).go({ 1: 'h1' }).go({ 2: 'h2', ...c({ 3: [82.6, 13] }) }).go({ 1: 'j1' }).go({ 2: 'j2', ...c({ 3: 'j3' }) }).wait((q) => q.signals.door5!.on)
    s.exits()
  },
  theater: (s, three) => {
    const c = <T extends object>(o: T): T | object => (three ? o : {}), all = who(s)
    chord(s, { 1: ['b1', 1], 2: ['b2', -1], ...c({ 3: ['b3', -1] }) }, (q) => q.signals.door1!.on)
    s.go({ 1: [34, 33], 2: [36, 33], ...c({ 3: [35, 33] }) }).flag(0)
    chord(s, { 1: ['a1', 1], 2: ['a4', -1], ...c({ 3: ['a5', -1] }) }, (q) => q.signals.beat1!.on)
    chord(s, { 1: ['a2', -1], 2: ['a3', 1], ...c({ 3: ['a5', -1] }) }, (q) => q.signals.beat2!.on)
    chord(s, { 1: ['a1', 1], 2: ['a3', 1], ...c({ 3: ['a5', -1] }) }, (q) => q.signals.beat3!.on)
    s.go(Object.fromEntries(all.map((w) => [w, deck('lift', 0.5 + 0.5 * Number(w), 0.4)(s)]))).wait((q) => q.movers.lift!.at === 1)
    s.go({ 1: [56, 15], 2: [57, 15], ...c({ 3: [58, 15] }) }).flag(1)
    for (const [k, x, id] of [['m', 46.3, 'up1'], ['w', 40.6, 'up2']] as const) {
      chord(s, { 1: [`${k}1`, 1], 2: [`${k}2`, 1], ...c({ 3: [`${k}3`, 1] }) }, (q) => q.signals[id]!.on)
      s.press(Object.fromEntries(all.map((w) => [w, 'L'])), () => all.every((w) => s.at(w).x < x + (k === 'm' ? 0.5 : 0)), 3)
    }
    s.go({ 1: [28, 15], 2: [29, 15], ...c({ 3: [30, 15] }) }).flag(2)
    s.go({ 1: 'c1', 2: 'c2', ...c({ 3: 'c3' }) }).wait((q) => q.signals.chord!.on)
    s.go(Object.fromEntries(all.map((w) => [w, deck('stage', Number(w) * 1.2, 0.5)(s)]))).wait((q) => q.movers.stage!.at === 1); s.exits()
  },
  machine: (s, three) => {
    const c = <T extends object>(o: T): T | object => (three ? o : {}), push = three ? '3' : '2', stay = three ? ['1', '2'] : ['1'], all = who(s)
    s.go({ 1: 'h1', ...c({ 2: 'h2' }) }).go({ [push]: [11.3, 14] }).press({ [push]: 'R' }, (q) => q.crates[0]!.x > 24.8)
    s.go({ 1: [22, 14], ...c({ 2: [23, 14] }) }); s.press({ [push]: 'R' }, (q) => q.crates[0]!.x > 37)
    s.go({ 1: [34, 14], ...c({ 2: [33.2, 14] }) }).flag(0)
    // Một người đẩy, bạn đi sát sau; đội ba người có thêm một bạn giữ nút tắt tia dọc.
    if (three) s.go({ 1: 'k1' }).press({ 3: 'R', 2: 'R' }, (q) => q.crates[0]!.x > 53.8); else s.press({ 2: 'R', 1: 'R' }, (q) => q.crates[0]!.x > 53.8)
    s.wait((q) => q.signals.pulse!.on)
    s.press({ [push]: 'R' }, (q) => q.crates[0]!.x > 60.8); s.go(Object.fromEntries(stay.map((w, i) => [w, { x: 58 + i * 0.6, y: 14, near: 0.5 }]))).wait((q) => q.movers.core!.at === 1)
    s.go({ [push]: [58.6, 33], 1: [54.4, 33], ...c({ 2: [55.4, 33] }) }).flag(1)
    s.go({ [push]: { x: 61.7, y: 33, near: 0.3 } }); for (const w of stay) s.go({ [w]: { x: 62.4, y: 33, near: 0.3 } }); s.press({ [push]: 'L' }, (q) => q.crates[0]!.x < 46.9)
    s.go({ 1: 'p1', ...c({ 2: 'p2' }) }).wait((q) => q.movers.press!.at === 1)
    s.timed((q) => { q.press({ [push]: 'L' }, () => q.at(push).x < 39.6, 5) }); s.press({ [push]: 'L' }, (q) => q.crates[0]!.x < 37)
    s.timed((q) => { q.go({ [push]: 'p3' }) }); s.wait((q) => q.movers.press!.at === 1)
    s.go({ [push]: [45.4, 29], 1: [50.4, 33], ...c({ 2: [51.2, 33] }) }).wait((q) => q.movers.press!.at === 0).go(Object.fromEntries(stay.map((w, i) => [w, deck('press', 1.2 + i * 0.7, 0.4)(s)])))
    s.go({ [push]: 'p3' }).wait((q) => q.movers.press!.at === 1); s.go(Object.fromEntries(stay.map((w, i) => [w, [45.2 - i * 0.3, 29]])))
    for (const w of all) s.timed((q) => { q.go({ [w]: [39.5, 29] }) })
    s.press({ [push]: 'L' }, (q) => q.crates[0]!.x < 25.6); s.go({ 1: [28, 29], ...c({ 2: [29, 29] }) }).flag(2)
    s.press({ [push]: 'L' }, (q) => q.crates[0]!.y > 31.9)
    s.go({ 1: 'e2' }).wait((q) => q.signals.door4!.on); s.exits()
  },
  smoke: (s, three) => {
    const c = <T extends object>(o: T): T | object => (three ? o : {}), run = three ? '3' : '2'
    // Người gạt cần chạy về giữ nút (đội hai người), bạn kia đứng sẵn trước cửa.
    s.go(three ? { 2: 'r2', 3: [10.8, 70] } : { 2: [10.8, 70] }).go({ 1: 'alarm' }).go({ 1: 'r1' }).go({ [run]: 'r3' })
    s.go({ 1: [16.7, 70], ...c({ 2: [15, 70] }) }).go({ [run]: 'r4' }).go({ 1: [22.2, 70], ...c({ 2: [22.2, 70] }) }).go({ 1: 'r5' }).go({ [run]: [26, 70] })
    s.go({ [run]: { x: 27, y: 52, near: 0.7 } }).go({ 1: { x: 26, y: 52, near: 0.7 } }); if (three) s.go({ 2: { x: 25.4, y: 52, near: 0.7 } }); s.flag(0)
    const cross = (go: string, stay: string) => {
      s.steer((q) => {
        const x = s.at(go).x, want = Math.max(16.6, 32 - x), d = want - s.at(stay).x
        return { [go]: x > 4.8 && (x > 16.6 || x < 6.7 || s.at(stay).x < 25.5 && Math.abs(q.movers.see!.at - 0.5) < 0.1) ? 'L' : '', [stay]: x > 18 || Math.abs(d) < 0.25 ? '' : d > 0 ? 'R' : 'L' }
      }, () => s.at(go).x <= 4.8 && s.at(go).grounded && s.at(go).y < 52.1, 40)
      s.go({ [stay]: [27, 52] })
    }
    cross('1', '2'); if (three) { cross('3', '2'); s.go({ 1: 'k2', 3: 'k1' }) } else s.go({ 1: 'k1' })
    s.wait((q) => Math.abs(q.movers.see!.at - 0.5) < 1e-6).go({ 2: [4, 52] })
    s.go({ 2: [4, 34] }).go({ 1: [5, 34] }); if (three) s.go({ 3: [6, 34] }); s.flag(1)
    s.go({ 1: deck('sled', 1, 0.6)(s) }); if (three) s.go({ 2: deck('sled', 1, 0.7)(s) }); s.go({ [run]: 's1' }).wait((q) => q.movers.sled!.at === 1)
    s.go({ 1: [22.8, 34], ...c({ 2: [26, 34] }) }).go({ [run]: [8, 34] }).wait((q) => q.movers.sled!.at === 0).go({ [run]: deck('sled', 1, 0.6)(s) }).go({ 1: 's2' }).wait((q) => q.movers.sled!.at === 1).go({ [run]: [23, 34] })
    s.go({ [run]: { x: 27, y: 16, near: 0.7 } }).go({ 1: { x: 26, y: 16, near: 0.7 } }); if (three) s.go({ 2: { x: 27, y: 16, near: 0.9 } }); s.flag(2)
    // Người chịu được màu nào thì đứng chắn sát gốc tia cho các bạn đi qua.
    for (const [role, x, out] of [['fire', 17, 16.4], ['water', 11, 10.5], ['acid', 6, 5.4]] as const) {
      const w = String(s.team.indexOf(role) + 1); if (w === '0') continue
      s.go({ [w]: { x: x + 0.3, y: 16, near: 0.2 } }).go(Object.fromEntries(who(s).filter((o) => o !== w).map((o, i) => [o, { x: out - i * 0.2, y: 16, near: 0.25 }]))).go({ [w]: { x: out, y: 16, near: 0.3 } })
    }
    s.exits()
  },
  thrones: (s, three) => {
    const c = <T extends object>(o: T): T | object => (three ? o : {}), all = who(s), wing = { fire: { from: 24.3, dir: 'L' }, water: { from: 71.7, dir: 'R' }, acid: { from: 46.7, dir: 'R' } } as const
    for (const w of all) s.go({ [w]: `T.${s.role(w)}` })
    if (three) s.wait((q) => q.signals.done!.on)
    else {
      s.wait((q) => q.signals.link!.on)
      const z = (['fire', 'water', 'acid'] as const).find((r) => !s.team.includes(r))!, T = s.map.sensors[`T.${z}`]!
      s.go({ 1: 'help' }); if (s.role('2') === 'acid') s.go({ 2: [44.5, 33] }).go({ 2: [42, 14] })
      s.go({ 2: [z === 'fire' ? 30 : z === 'water' ? 65 : 44.5, T.y] }).go({ 2: [wing[z].from, T.y] }).press({ 2: wing[z].dir }, (q) => q.signals.done!.on)
    }
    s.go(three ? { 1: [38, 33], 2: [39, 33], 3: [40, 33] } : { 1: [38, 33], 2: [40, 33] }).flag(0).wait((q) => q.signals.gate!.on)
    caravan(s, [[40, 33], [38, 33], [36.6, 33], [34, 33], [31.6, 33], [28.6, 33], [25.5, 32], [24.5, 32], [21.4, 31], [20.6, 31], [17.4, 31], [16.5, 31], [13.5, 32], [12.5, 32], [9.4, 33], [8.8, 33]])
    rise(s, 'hoist', 'b', 30, -1, '1', three ? ['3', '2'] : ['2']); s.go({ 1: [4.6, 30], 2: [3.6, 30], ...(three && { 3: [2.6, 30] }) }).flag(1)
    for (const w of all) s.go({ [w]: [5 + Number(w), 14] }).go({ [w]: [21 - Number(w), 14] }).go({ [w]: [27 + Number(w), 14] })
    s.go({ 1: 't1' }).go({ 2: 't2' }); if (three) s.go({ 3: 't3' }); else s.go({ 1: [55.6, 14] }).press({ 1: 'R' }, (q) => q.crates.some((k) => k.y === 14 && Math.abs(k.x - 61) < 0.6)).go({ 1: 't1' })
    s.wait((q) => q.signals.lit!.on).go(Object.fromEntries(all.map((w) => [w, deck('stage', 1 + Number(w), 0.6)(s)]))).wait((q) => q.movers.stage!.at === 1); s.exits(); void c
  },
}
