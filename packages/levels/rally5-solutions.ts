// Lời giải dùng để KIỂM THỬ các màn 77 đến 84. Không có trong bản phát hành.
import type { GameState, Role } from '@trio/game-core'
import { deck, who, type Solve } from './big-solutions.ts'
import { train } from './party-solutions.ts'
import { bang, board, each, flyers, grips, ride, seat, still, together, toss } from './rally-moves.ts'
import { push } from './rally1-solutions.ts'
import { handsOut, row } from './rally2-solutions.ts'
import { gateway } from './rally3-solutions.ts'
import { swingOver } from './rally4-solutions.ts'
import type { Script, Spot } from './walker.ts'

const flung = (x: number, y: number): Spot => ({ x, y, done: (_, p) => p.flung })
const resting = (x: number, y: number, r = 0.9): Spot => ({ x, y, done: (_, p) => p.grounded && Math.abs(p.vx) < 0.01 && Math.abs(p.x - x) < r && p.y > y - 0.9 })
/** Đi qua màn mưa hai đám bắt đầu từ `x`, `dir` là chiều đi; người cùng màu đứng chỗ chờm. */
const shower = (s: Script, role: Role, x: number, y: number, dir: 1 | -1, out: number) => {
  const all = who(s), lead = all.find((w) => s.role(w) === role), rest = all.filter((w) => w !== lead), far = dir > 0 ? x + 9 : x - 1
  if (lead) { s.go({ [lead]: { x: x + 4.5, y, near: 0.2 } }); still(s) }
  for (const w of rest) s.go({ [w]: { x: far, y, near: 0.4 } }).go({ [w]: [out + (Number(w) - 1) * 0.9, y] }); if (lead) s.go({ [lead]: [out + (Number(lead) - 1) * 0.9, y] })
}

export const ROUND5_SOLUTIONS: Record<string, Solve> = {
  rooftops: (s, three) => {
    s.local = true; const all = who(s)
    for (const w of [...all].reverse()) { s.go({ [w]: [11.6, 20] }).go({ [w]: [23.4, 18] }).go({ [w]: { x: 33, y: 21, near: 0.6 } }).go({ [w]: flung(38, 21) }).go({ [w]: { x: 45, y: 14, near: 1.4 } }).go({ [w]: [53.4, 14] }); grips(s, w, 't0', 't1', 't2'); s.go({ [w]: [67 + Number(w), 13] }) } s.flag(0)
    for (const w of [...all].reverse()) s.go({ [w]: { x: 87, y: 22, near: 1 } }).go({ [w]: [92.6 + Number(w) * 0.8, 23] }); s.flag(1)
    s.go({ 1: [97.5, 23] }); toss(s, '1', '2', 'R', 'pull'); for (const w of three ? ['1', '3'] : ['1']) { s.go({ 2: [102.4, 18] }).wait((q) => q.movers.hoist!.at === 0).go({ [w]: deck('hoist', 1, 0.5)(s) }).go({ 2: 'pull' }).wait((q) => q.movers.hoist!.at === 1).go({ [w]: [105 + Number(w) * 0.5, 18] }) } s.go({ 2: [105, 18] }).flag(2)
    each(s, [107.4, 18], [111, 17], [115, 15], [119, 14]); s.exits()
  },
  mansion: (s, three) => {
    s.local = true; const all = who(s); together(s, 13, 20, 28, 33.4); s.go({ 1: { x: 38.4, y: 13, done: (q) => q.signals.fall!.on } }); for (const w of all) s.go({ [w]: { x: 38, y: 31, near: 1.4 } }); together(s, 31, 43); s.flag(0)
    gateway(s, ['a1', 'a2'], 'a3', [60, 31]); s.go({ [three ? '3' : '2']: [63, 31] }); each(s, [66.6, 31], [72, 31], [78, 31]); s.go({ 1: 'key' }); together(s, 31, 78)
    each(s, [72, 31], [64, 31]); const L = all.at(-1)!; s.go({ [L]: 'a3' }).go(Object.fromEntries(all.filter((w) => w !== L).map((w, i) => [w, i ? 'a2' : 'a1']))).go({ [L]: [47, 31] }); together(s, 31, 40, 32, 25)
    each(s, [21, 31]); s.wait((q) => q.signals.slam!.on); s.wait((q) => !q.signals['hù']!.on); for (const w of all) s.go({ [w]: [13, 31] }).go({ [w]: [3.5, 31] }).go({ [w]: [6 + Number(w), 49] }); s.flag(1)
    together(s, 49, 15, 24, 30, 34, 39.6, 41.6, 53, 56.4, 62); s.go(Object.fromEntries([...all].reverse().map((w) => [w, { x: 76, y: 49, near: 1.6 }]))); together(s, 49, 82); s.exits()
  },
  skytrain: (s, three) => {
    s.local = true; const all = who(s), L = all.at(-1)!, rest = all.filter((w) => w !== L)
    for (const w of [...all].reverse()) { s.go({ [w]: [9, 13] }); ride(s, w, 's0', 1.5, (k) => k < 0.05); s.wait((q) => q.movers.s0!.at > 0.97).go({ [w]: [24.5, 11] }); s.timed((t) => { board(t, w, 'w', 4, (p) => p.x < 30.5 && p.y > 11.4 && p.y < 13.4); t.wait(() => t.at(w).x > 42 && t.at(w).y > 10.4).go({ [w]: { x: 48, y: 11, near: 1 } }) }, 100); s.go({ [w]: [47.6 + Number(w) * 0.8, 11] }) } s.flag(0)
    const go = (ws: string[], by: Record<string, string>, off: Record<string, [number, number]>) => { s.go(Object.fromEntries(Object.entries(off).map(([w, x]) => [w, x]))).wait((q) => q.movers.cab!.at === 0).go(Object.fromEntries(ws.map((w, i) => [w, deck('cab', 1.2 + i * 1.4, 0.5)(s)]))).go(by).wait((q) => q.movers.cab!.at === 1).go(Object.fromEntries(ws.map((w, i) => [w, [80.4 + i, 9]]))) }
    go([L], three ? { 1: 'k1', 2: 'k2' } : { 1: 'k1' }, { 1: [49.6, 11] }); s.go({ 1: [49.6, 11] }); go(rest, { [L]: 'k3' }, { [L]: [81, 9] }); s.go(Object.fromEntries(all.map((w) => [w, [83 + Number(w), 9]]))).flag(1)
    for (const w of [...all].reverse()) { s.go({ [w]: [87.4, 9] }); ride(s, w, 's1', 1.5, (k) => k < 0.05); s.wait((q) => q.movers.s1!.at > 0.97).go({ [w]: [104.5, 9] }).go({ [w]: { x: 106.6, y: 31, near: 0.8 } }).go({ [w]: [106.4 + Number(w), 31] }) } s.flag(2)
    s.go(Object.fromEntries(all.map((w) => [w, { x: 93 + Number(w) * 1.6, y: 31, near: 0.6 }])))
    // Trên tàu: từng người giữ chỗ của mình trên toa, gặp gờ thì nhảy, gặp tia thì đứng sát trước tia chờ tắt.
    const home = (q: GameState) => 92 - 80 * q.movers.train!.at, walls: [number, number][] = [[82, 1], [73, 2], [63, 1], [60, 2], [26, 2]]
    s.steer((q) => Object.fromEntries(all.map((w) => {
      const p = s.at(w), x0 = home(q), beam = ([[48, 'z0'], [38, 'z1']] as [number, string][]).find(([b]) => p.x > b + 1.8 && p.x < b + 5), wall = walls.find(([b]) => p.x > b + 0.9 && p.x < b + 2.7), inside = ([48, 38] as number[]).some((b) => p.x > b - 0.8 && p.x <= b + 2.4)
      let want = x0 + 5 + Number(w) * 1.2, k = ''
      if (inside) return [w, 'L']
      if (beam) { const sig = q.signals[beam[1]]!, prev = (q.time / 60 + (beam[1] === 'z1' ? 0 : 0)) % 2.4, fresh = sig.on && (beam[1] === 'z0' ? prev < 0.6 : (prev + 1.4) % 2.4 < 0.6); if (fresh && p.x < beam[0] + 4) return [w, 'L']; want = Math.max(beam[0] + 3.3, x0 + 1) }
      if (wall && p.grounded) return [w, 'LJ']
      if (!p.grounded && walls.some(([b]) => p.x > b - 0.6 && p.x < b + 2.7)) return [w, 'L' + (p.vy < 0 ? 'J' : '')]
      const d = want - p.x; k = Math.abs(d) < 0.3 ? '' : d > 0 ? 'R' : 'L'; return [w, k]
    })), (q) => q.movers.train!.at === 1, 60); s.exits()
  },
  giant: (s, three) => {
    s.local = true; const more = three ? ['1', '3'] : ['1'], up = (id: string, plate: string, off: [number, number], out: [number, number]) => { for (const w of more) { s.go({ 2: off }).wait((q) => q.movers[id]!.at === 0).go({ [w]: deck(id, 1, 0.5)(s) }).go({ 2: plate }).wait((q) => q.movers[id]!.at === 1).go({ [w]: [out[0] + Number(w) * 0.6, out[1]] }) } }
    s.go({ 1: [11.2, 49] }); toss(s, '1', '2', 'R', 'a'); up('ja', 'a', [18, 44], [15.4, 44])
    const p1 = (x: number): Spot => ({ x, y: 44, done: (q, p) => p.grounded && Math.abs(p.vx) < 0.01 && Math.abs(p.x - x) < 0.35 && p.y === 44 && q.crates[0]!.x < 25 }); s.go({ 2: p1(23.4) }).go({ 1: p1(22.6) }); push(s, ['1', '2'], 'R', (q) => q.crates[0]!.x > 27.35); if (three) s.go({ 3: [24, 44] })
    s.go({ 1: { x: 27.4, y: 43, near: 0.25 } }); toss(s, '1', '2', 'R', 'b'); for (const w of more) { s.go({ 2: [34, 37] }).wait((q) => q.movers.jb!.at === 0).go({ [w]: deck('jb', 1, 0.5)(s) }).go({ 2: 'b' }).wait((q) => q.movers.jb!.at === 1).go({ [w]: [30.4 + Number(w) * 0.4, 37] }) } s.go(Object.fromEntries(who(s).map((w) => [w, [32.8 + Number(w) * 0.8, 37]]))).flag(0)
    const fly = three ? ['2', '3'] : ['2']; for (const w of fly) s.go({ [w]: resting(41.2, 37) }); s.go({ 1: [33, 37] }); bang(s, '1', 35, 35, fly); s.go(Object.fromEntries(fly.map((w) => [w, { x: 45 + Number(w) * 0.4, y: 30, near: 0.7 }]))); s.go({ 1: [41, 37] }).go({ 1: deck('jc', 1, 0.5)(s) }).go({ 2: 'c' }).wait((q) => q.movers.jc!.at === 1).go({ 1: [51.6, 30] }); s.go(Object.fromEntries(who(s).map((w) => [w, [52.4 + Number(w), 30]]))).flag(1)
    s.go({ 1: [44.6, 30] }); toss(s, '1', '2', 'L', 'r0'); grips(s, '2', 'r1', 'r2'); s.go({ 2: [32.6, 22] }).go({ 2: 'e' }); for (const w of more) s.go({ [w]: [42, 28] }).go({ [w]: [39, 26] }).go({ [w]: [36, 24] }).go({ [w]: [32.6 - Number(w) * 0.3, 22] }); s.go(Object.fromEntries(who(s).map((w) => [w, [25 + Number(w), 22]]))).flag(2)
    s.go({ 1: [23, 22], 2: [23.8, 22] }); push(s, ['1', '2'], 'L', (q) => q.crates[1]!.x < 16.45); s.go({ 1: { x: 16.4, y: 21, near: 0.25 } }); toss(s, '1', '2', 'L', 'f'); for (const w of more) s.go({ [w]: flung(20, 22) }).go({ [w]: { x: 13.6, y: 15, near: 1 } }).go({ [w]: [10 - Number(w), 15] }); s.exits()
  },
  reactor: (s, three) => {
    s.local = true; const all = who(s); each(s, [11, 13], [15, 13], [19, 13], [25.4, 13]); s.flag(0); shower(s, 'fire', 34, 13, 1, 45.4); s.flag(1)
    s.go({ 1: [50.9, 13], 2: [50.1, 13], ...(three && { 3: [49.2, 13] }) }); s.steer(() => Object.fromEntries(all.map((w) => [w, 'R'])), (q) => q.crates[0]!.x > 72.45, 20); still(s); each(s, [75.8, 13]); s.flag(2)
    gateway(s, ['g1', 'g2'], 'g3', [92, 13]); s.go({ [all.at(-1)!]: [95, 13] }); shower(s, 'water', 98, 13, 1, 110.4); s.flag(3); for (const w of all) s.go({ [w]: [116.5, 13] }).go({ [w]: [111 + Number(w), 31] }); s.flag(4)
    for (const w of all) { s.go({ [w]: [106.6, 31] }); s.timed((t) => { ride(t, w, 'p0', 2, (k) => k < 0.05); t.wait((q) => q.movers.p0!.at > 0.97).go({ [w]: [94, 31] }) }, 1800); s.go({ [w]: [86, 31] }).go({ [w]: [82 + Number(w), 31] }) } s.flag(5)
    shower(s, 'acid', 68, 31, -1, 61.4); s.flag(6); each(s, [55.6, 31], [51.5, 31], [45.5, 31], [40, 31]); each(s, [37, 31]); s.flag(7); each(s, [33, 31], [12.6, 31]); s.exits()
  },
  spider: (s) => {
    s.local = true; train(s, [...row(31, 4.5, 6, 7.5, 9.5, 11, 12.6, 13.8), 'r0', 'r1', 'r2', 'r3', ...row(31, 27.4, 29, 30.6, 32.4, 34, 35.4)]); s.brace().flag(0)
    train(s, [...row(31, 32.4, 34, 35.4, 36.8, 37.8), 'u0', 'u1', 'u2', 'u3', ...row(25, 48.3, 49.6, 51.5), [55.1, 25], ...row(25, 56.6, 57.7, 58.6)]); s.brace()
    s.timed((t) => { t.press({}, (q) => q.movers.seat!.at < 0.04).go(Object.fromEntries(who(s).map((w) => [w, seat(t, 'seat')]))).press({}, (q) => q.movers.seat!.at > 0.96).go(Object.fromEntries(who(s).map((w) => [w, { x: 72 + Number(w), y: 25, near: 0.9 }]))) }, 300)
    train(s, row(25, 72.6, 74, 75.5, 77, 78.4)); s.brace().flag(1); train(s, [...row(25, 75.5, 77, 78.4, 79.6, 80.8), 'v0', 'v1', 'v2', 'v3', ...row(19, 91.6, 93, 94.3)]); s.brace(); handsOut(s, 19)
  },
  meltdown: (s, three) => {
    s.local = true; const all = who(s), L = all.at(-1)!; for (const w of all) s.go({ [w]: { x: 22, y: 49, near: 1.5 } }).go({ [w]: [14 + Number(w), 49] }); s.flag(0)
    s.go({ [L]: [6.6, 49] }).go({ 1: 'h1', ...(three && { 2: 'h2' }) }).go({ [L]: 'heart' }); together(s, 49, 16, 28, 34, 42, 50, 64); s.go(Object.fromEntries(all.map((w, i) => [w, `t${all.length - i}`]))).go(Object.fromEntries(all.map((w) => [w, { x: 82.6 - Number(w) * 0.8, y: 49, near: 0.5 }])))
    s.go(Object.fromEntries(all.map((w) => [w, { x: 86.6 + Number(w) * 1.2, y: 49, near: 0.6 }]))).wait((q) => q.movers.cage!.at === 1); together(s, 31, 82.4, 76, 71, 65.4, 57, 52)
    for (const w of all) s.go({ [w]: flung(44.5, 31) }).go({ [w]: { x: 48.6, y: 13, near: 1.4 } }).go({ [w]: [50 + Number(w), 13] }); together(s, 13, 54, 60, 68); each(s, [71, 13], [80, 13]); s.exits()
  },
  carnival: (s, three) => {
    s.local = true; const all = who(s), more = three ? ['1', '3'] : ['1'], L = all.at(-1)!
    s.go({ 1: [16.3, 13] }); toss(s, '1', '2', 'R', 'up'); flyers(s, 'sp1', more, [18, 8]); for (const w of [...all].reverse()) { s.go({ [w]: [29.4, 13] }); swingOver(s, w, 'seat', [45, 13], 1); s.go({ [w]: [46.6 + Number(w), 13] }) } s.flag(0)
    together(s, 13, 50); together(s, 13, 58.6, 64.4, 67, 73, 79.6); s.flag(1); s.go(Object.fromEntries(all.map((w) => [w, [82 + Number(w) * 0.8, 13]]))); gateway(s, ['m1', 'm2'], 'm3', [96, 13], 0.7); s.go({ [L]: [97.6, 13] })
    for (const w of all) { s.go({ [w]: [101.5, 13] }); s.timed((t) => { board(t, w, 'big', 5, (p) => p.x < 107 && p.y > 14.6 && p.y < 16.6); t.wait(() => t.at(w).y > 25.5 && t.at(w).x < 110).go({ [w]: { x: 106, y: 31, near: 1.6 } }) }, 100); s.go({ [w]: [104 + Number(w), 31] }) } s.flag(2)
    shower(s, 'fire', 88, 31, -1, 86.4); shower(s, 'water', 78, 31, -1, 76.4); shower(s, 'acid', 68, 31, -1, 61.4); s.flag(3)
    const fly = three ? ['2', '3'] : ['2']; for (const w of fly) s.go({ [w]: resting(49, 31) }); s.go({ 1: [57, 31] }); bang(s, '1', 55, 29, fly); s.go(Object.fromEntries(fly.map((w) => [w, { x: 46.4 - Number(w) * 0.4, y: 25, near: 0.7 }]))).go({ 2: 'pop' }).go({ 1: flung(47.5, 31) }).go({ 1: { x: 44, y: 25, near: 1 } }); s.go(Object.fromEntries(all.map((w) => [w, [36 + Number(w), 25]]))).flag(4)
    each(s, [28.6, 31], [22.5, 31], [19.4, 31]); for (const w of all) s.go({ [w]: [4.5, 31] }).go({ [w]: [7 + Number(w), 49] }); s.flag(5)
    together(s, 49, 14, 23, 29, 32.8, 39.4); s.go(Object.fromEntries([...all].reverse().map((w) => [w, { x: 52.6, y: 49, near: 1.2 }]))); together(s, 49, 56, 68, 71.4); s.go({ 1: 'r1', 2: [76.8, 49], ...(three && { 3: [76, 49] }) }).go(Object.fromEntries(all.map((w) => [w, { x: 80 + Number(w), y: 49, near: 0.6 }]))); together(s, 49, 86, 94, 104, 111); s.flag(6); s.exits()
  },
}
