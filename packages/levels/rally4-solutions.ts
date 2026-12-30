// Lời giải dùng để KIỂM THỬ các màn 69 đến 76. Không có trong bản phát hành.
import { deck, who, type Solve } from './big-solutions.ts'
import { bang, each, flyers, grips, ride, seat, still, together } from './rally-moves.ts'
import { gateway } from './rally3-solutions.ts'
import type { Script } from './walker.ts'

const keys = (s: Script, k: string) => Object.fromEntries(who(s).map((w) => [w, k]))
/** Bước lên ghế `id` khi nó sát bờ trái rồi nhảy khỏi khi nó tới bờ phải, chết thì canh lại nhịp. */
export const swingOver = (s: Script, w: string, id: string, out: [number, number], near = 1) => s.timed((t) => { t.wait((q) => q.movers[id]!.at < 0.1).go({ [w]: seat(t, id) }).wait((q) => q.movers[id]!.at > 0.93).go({ [w]: { x: out[0], y: out[1], near } }) }, 260)

export const ROUND4_SOLUTIONS: Record<string, Solve> = {
  canopy: (s, three) => {
    s.local = true; const all = who(s), L = all.at(-1)!
    for (const w of [...all].reverse()) { s.go({ [w]: [11.4, 31] }); grips(s, w, 'r0', 'r1', 'r2', 'r3', 'r4'); s.go({ [w]: [32 + Number(w), 31] }) } s.flag(0)
    const top = (w: string) => { s.go({ [w]: [40.4, 31] }); grips(s, w, 'u0', 'u1', 'u2', 'u3'); s.go({ [w]: [53, 25] }).go({ [w]: [55.6, 25] }) }
    top(L); s.go({ 1: 'w1', ...(three && { 2: 'w2' }) }).wait((q) => q.movers.bud!.at === 1); s.go({ 1: [32, 31] }).wait((q) => q.movers.bud!.at === 0).go({ [L]: deck('bud', 2, 1)(s) }).go({ 1: 'w1' }).wait((q) => q.movers.bud!.at === 1).go({ [L]: [62, 13] }).go({ [L]: 'top' })
    for (const w of all) if (w !== L) { top(w); s.go({ [L]: [65, 13] }).wait((q) => q.movers.bud!.at === 0).go({ [w]: deck('bud', 2, 1)(s) }).go({ [L]: 'top' }).wait((q) => q.movers.bud!.at === 1).go({ [w]: [66 + Number(w), 13] }) } s.go({ [L]: [65, 13] }).flag(1)
    for (const w of all) { s.go({ [w]: [69.4, 13] }); swingOver(s, w, 'vine', [81, 13], 0.6); grips(s, w, 's0', 's1'); s.go({ [w]: 'exit' }) }
  },
  dominoes: (s, three) => {
    s.local = true; together(s, 13, 12.4); together(s, 13, 21, 26.4, 31, 35.6, 40, 47, 51, 57, 60.4); s.go(Object.fromEntries(who(s).map((w) => [w, { x: 60.4 + Number(w) * 0.8, y: 13, near: 0.6 }]))); gateway(s, ['ga', 'ga2'], 'gb', [72, 13]); s.go({ [three ? '3' : '2']: [74.4, 13] }).flag(0)
    for (const w of who(s)) s.go({ [w]: [76.4, 13] }).go({ [w]: { x: 99, y: 13, near: 0.6 } }).go({ [w]: [99.5 + Number(w), 13] }); s.flag(1); together(s, 13, 103.4); together(s, 13, 110.6, 115, 121); s.exits()
  },
  pendulums: (s, three) => {
    s.local = true; const more = three ? ['1', '3'] : ['1']
    for (const w of who(s)) { s.go({ [w]: [9.5, 13] }); s.timed((t) => { t.wait((q) => q.movers.s0!.at < 0.08).go({ [w]: seat(t, 's0') }).wait((q) => q.movers.s0!.at > 0.9).go({ [w]: seat(t, 's1') }).wait((q) => q.movers.s1!.at > 0.92).go({ [w]: { x: 29.6, y: 13, near: 1 } }) }, 280); s.go({ [w]: [31 + Number(w), 13] }) } s.flag(0)
    s.go({ 1: [39.2, 13] }).mount('2', '1').timed((t) => { t.wait((q) => q.movers.hi!.at < 0.25 && q.movers.hi!.dir < 0).press({ 1: 'DR', 2: 'R' }, () => t.at('2').flung, 2).go({ 2: seat(t, 'hi') }).wait((q) => q.movers.hi!.at > 0.93).go({ 2: { x: 56, y: 13, near: 1.2 } }) }, 160); s.go({ 2: 'b' })
    for (const w of more) s.go({ [w]: [59 + Number(w), 13] }); s.go({ 2: [61, 13] }).flag(1)
    for (const w of who(s)) { s.go({ [w]: [65.4, 13] }); s.timed((t) => { t.wait((q) => q.movers.s2!.at < 0.1).go({ [w]: seat(t, 's2') }).wait((q) => q.movers.s2!.at > 0.85); grips(t, w, 'v0', 'v1'); t.wait((q) => q.movers.s4!.at < 0.12 && q.movers.s4!.dir < 0).go({ [w]: seat(t, 's4') }).wait((q) => q.movers.s4!.at > 0.9).go({ [w]: { x: 89.4, y: 13, near: 1 } }) }, 400); s.go({ [w]: 'exit' }) }
  },
  catapult: (s, three) => {
    s.local = true; const fly = three ? ['2', '3'] : ['2'], one = three ? ['1', '3'] : ['1'], pad = (x: number, y: number) => ({ x, y, done: (_: unknown, p: { grounded: boolean; vx: number; x: number; y: number }) => p.grounded && Math.abs(p.vx) < 0.01 && Math.abs(p.x - x) < 0.9 && p.y > y - 0.8 })
    s.go({ 2: pad(16.8, 31) }).go({ 1: [9, 31] }); bang(s, '1', 11, 29, ['2']); grips(s, '2', 'r0', 'r1'); s.go({ 2: [27.4, 23] }).go({ 2: 'p1' }); for (const w of one) s.go({ [w]: { x: 20, y: 31, near: 1.4 } }).go({ [w]: [24, 29] }).go({ [w]: [20, 27] }).go({ [w]: [24, 25] }).go({ [w]: [26.8 + Number(w) * 0.3, 23] })
    for (const w of fly) s.go({ [w]: pad(41.2, 23) }); s.go({ 1: [33, 23] }); bang(s, '1', 35, 21, fly); s.go(Object.fromEntries(fly.map((w) => [w, { x: 50.6 + Number(w) * 0.4, y: 23, near: 0.7 }]))).go({ 2: 'p2' }); s.go({ 1: [55, 23] }).go({ 2: [56, 23], ...(three && { 3: [57, 23] }) }).flag(0)
    for (const w of fly) s.go({ [w]: pad(69, 23) }); s.go({ 1: [61, 23] }); bang(s, '1', 63, 21, fly); s.go(Object.fromEntries(fly.map((w) => [w, { x: 74.8 + Number(w) * 0.4, y: 11, near: 0.8 }]))).go({ 2: 'p3' }); flyers(s, 'sp', ['1'], [75.2, 11]); together(s, 11, 81.6); s.flag(1); s.exits()
  },
  gauntlet: (s, three) => {
    s.local = true; const run = three ? ['2', '3'] : ['2'], to = (x: number) => { for (const [i, w] of run.entries()) s.go({ [w]: { x: x - i * 0.8, y: 13, near: 0.3 } }) }
    s.go({ 1: [19, 6] }); for (const [p, x] of [['pa', 16.9], ['pb', 21.9], ['pa', 26.9], ['pb', 32.4], ['pc', 37.9], ['pa', 42.9], ['pc', 47.4]] as [string, number][]) { s.go({ 1: p }); to(x) }
    s.go({ 2: 'off' }).go({ 1: [51.8, 13] }); for (const w of who(s)) s.go({ [w]: [52.6 + Number(w), 13] }); s.flag(0)
    for (const w of who(s)) { s.go({ [w]: [57.4, 13] }); s.timed((t) => { ride(t, w, 'raft', 1.5, (k) => k < 0.05); t.wait((q) => q.movers.raft!.at > 0.97).go({ [w]: { x: 69.4, y: 13, near: 0.7 } }) }, 1300); s.go({ [w]: [71.2, 13] }).go({ [w]: { x: 84, y: 13, near: 1 } }).go({ [w]: 'exit' }) }
  },
  chaingang: (s) => {
    s.local = true; const legs = (...xs: number[]) => { for (const x of xs) { const y = s.map.tiles[11]![Math.floor(x)] === '#' ? 11 : s.map.tiles[12]![Math.floor(x)] === '#' ? 12 : 13; s.go(Object.fromEntries([...who(s)].reverse().map((w) => [w, { x: x + (Number(w) - 1) * 0.8, y, done: (_, p) => p.grounded && Math.abs(p.x - x - (Number(w) - 1) * 0.8) < 1 }]))) } }
    legs(9.4, 11.4, 13.4, 16, 18, 19); s.flag(0); legs(22, 25, 28, 30.4, 32.4, 34.8, 37.4, 39, 40.8, 44.8, 47, 48.8, 53.8, 56, 58, 60, 63, 66, 67.6); s.go({ [who(s).at(-1)!]: 'g0' }).wait((q) => q.barriers.d1 === 1); legs(70, 72.6, 75.4, 77.6, 80.4, 83, 85.6, 88, 90, 92.6, 95.4, 97.6, 102.8, 104)
    still(s); s.press(keys(s, 'R'), () => who(s).every((w) => s.at(w).x > 109.5), 8); legs(113); s.flag(1); s.exits()
  },
  bomb: (s) => {
    s.local = true; const all = who(s), L = all.at(-1)!; for (const w of all) s.go({ [w]: { x: 44, y: 13, near: 1 } }).go({ [w]: [60.5, 13] }).go({ [w]: [51 + Number(w), 31] }); gateway(s, ['k1', 'k2'], 'k3', [41.4, 31]); s.go({ [L]: [38, 31] }); together(s, 31, 32.6, 25, 17.4); each(s, [12, 31], [7, 31]); s.flag(0)
    s.go({ 1: 'fuse' }); together(s, 31, 12, 17.4, 24.4); for (const w of all) s.go({ [w]: { x: 29, y: 31, done: (_, p) => p.flung } }).go({ [w]: { x: 25.6, y: 13, near: 1 } }).go({ [w]: [22.4, 13] }); together(s, 13, 17); s.exits()
  },
  twinmaze: (s, three) => {
    s.local = true; const low = three ? ['2', '3'] : ['2'], down = (...xs: number[]) => { for (const x of xs) s.go(Object.fromEntries(low.map((w, i) => [w, { x: x + i * 0.7, y: 31, near: 0.45 }]))) }
    for (const w of low) s.go({ [w]: [4 + Number(w), 31] }); s.go({ 1: [13.2, 13] }).go({ 1: [17, 13] }).go({ 1: [21, 13] }).go({ 1: [23, 13] }); down(12.6, 16.6, 19); s.go({ 2: 'pd1' }); down(20.8, 24.6); s.go({ 1: [29, 13] }); down(29.6)
    s.go({ 1: [36.8, 13] }).go({ 1: [39, 13] }); down(36.4, 40.6); s.go({ 2: 'qd1', ...(three && { 3: 'qd2' }) }).wait((q) => q.signals.u2!.on); if (three) s.go({ 3: [50, 31] }); s.go({ 2: [44.7, 31] }).go({ 2: [50.6, 31] }); s.go({ 1: [40.8, 13] }).go({ 1: [44.8, 13] }).go({ 1: [48.8, 13] }).go({ 1: 'end1' }); for (const w of low) s.go({ [w]: w === '2' ? 'end2' : [58, 31] }); s.wait((q) => q.signals.cap!.on); s.exits()
  },
}
