// Lời giải dùng để KIỂM THỬ các màn 61 đến 68. Không có trong bản phát hành.
import { caravan, hop, who, type Solve } from './big-solutions.ts'
import { train } from './party-solutions.ts'
import { board, each, flyers, seat, still, together } from './rally-moves.ts'
import { push } from './rally1-solutions.ts'
import { handsOut, row } from './rally2-solutions.ts'
import type { Script } from './walker.ts'

/** Cả đội qua cửa có nút hai bên: người cuối danh sách qua trước. `near` hai nút bên này, `far` nút bên kia, `out` chỗ đợi sau cửa. */
export const gateway = (s: Script, near: [string, string], far: string, out: [number, number], step = 0.9) => {
  const all = who(s), L = all.at(-1)!, rest = all.filter((w) => w !== L)
  s.go({ 1: near[0], ...(all.length > 2 && { 2: near[1] }) }).go({ [L]: far }); s.go(Object.fromEntries(rest.map((w, i) => [w, { x: out[0] + i * step, y: out[1], near: 0.5 }])))
}

export const ROUND3_SOLUTIONS: Record<string, Solve> = {
  trampolines: (s, three) => {
    s.local = true; const all = who(s), L = all.at(-1)!
    for (const w of all) s.go({ [w]: { x: 26.6, y: 31, near: 1.4 } }); s.go({ 1: 'low1', ...(three && { 2: 'low2' }) }); flyers(s, 'sp1', [L], [36.6, 23]); s.go({ [L]: 'top' }); for (const w of all) if (w !== L) { flyers(s, 'sp1', [w], [36.6, 23]); s.go({ [w]: [39.4 + Number(w), 23] }) }
    for (const w of [...all].reverse()) { if (s.at(w).x < 42.3) s.go({ [w]: { x: 44, y: 23, done: (_, p) => p.flung } }); s.go({ [w]: { x: 52, y: 13, near: 1.4 } }) } together(s, 13, 53.5); s.flag(0)
    for (const w of all) s.go({ [w]: { x: 63.6, y: 13, near: 0.6 } }).go({ [w]: { x: 74, y: 13, near: 1.5 } }).go({ [w]: [79.3 + Number(w) * 0.4, 13] })
    s.go({ 1: 'k1', 2: [85.4, 13], ...(three && { 3: [84.8, 13] }) }).go(Object.fromEntries(all.map((w) => [w, { x: three ? 87.4 + Number(w) * 0.8 : 88 + Number(w), y: 13, near: 0.6 }]))); s.exits()
  },
  silence: (s, three) => {
    s.local = true; together(s, 13, 27.5); s.flag(0); together(s, 13, 42, 47.6, 53.2, 56)
    s.go(Object.fromEntries(who(s).map((w) => [w, { x: 65.8 + Number(w) * 0.8, y: 13, near: 0.5 }]))); gateway(s, ['ga', 'ga2'], 'gb', [76, 13]); s.go({ [three ? '3' : '2']: [79, 13] })
    together(s, 13, 80.6, 86.4, 96, 99, 104.5, 112.6); s.flag(1); s.go({ 1: { x: 121, y: 13, done: (q) => q.signals.trap!.on } }); for (const w of who(s)) s.go({ [w]: { x: 115 + Number(w), y: 31, near: 1.4 } })
    for (const w of who(s)) s.go({ [w]: { x: 109, y: 31, near: 1 } }); s.wait((q) => q.signals.slam!.on && q.signals['hù']!.on === false); each(s, [96, 31]); s.exits()
  },
  gears: (s, three) => {
    s.local = true; const all = who(s), L = all.at(-1)!
    for (const w of all) { s.go({ [w]: [13.4, 31] }); board(s, w, 'low', 4, (p) => p.y > 29.8 && p.x < 19); s.wait(() => s.at(w).y < 23.4 && s.at(w).x > 23).go({ [w]: [29 + Number(w) * 0.5, 23] }).go({ [w]: [36.6 - Number(w), 23] }) }
    s.go({ 1: 'kick1', ...(three && { 2: 'kick2' }) }); const over = (w: string) => { s.go({ [w]: [37.4, 23] }); board(s, w, 'mid', 5, (p) => p.x < 43 && p.y > 22 && p.y < 24.2); s.wait(() => s.at(w).x > 53.2 && s.at(w).y < 13.4).go({ [w]: [59 + Number(w) * 0.4, 12] }) }
    over(L); s.go({ [L]: 'kick3' }); for (const w of all) if (w !== L) { over(w); s.go({ [w]: [61.6 + Number(w), 12] }) } s.go({ [L]: [64.4, 12] }).flag(0)
    for (const w of all) { s.go({ [w]: [66.4, 12] }); s.timed((t) => { board(t, w, 'high', 4, (p) => p.x < 71 && p.y > 12.9 && p.y < 14.4); t.wait(() => t.at(w).x > 83.2 && t.at(w).y > 15).go({ [w]: { x: 90, y: 24, near: 1.5 } }) }, 400); if (w !== L) s.go({ [w]: 'exit' }) } s.exits()
  },
  cargo: (s, three) => {
    s.local = true
    s.go({ 1: [10.1, 13], 2: [9.3, 13], ...(three && { 3: [8.4, 13] }) }); s.steer(() => ({ 1: 'R', 2: 'R', ...(three && { 3: 'R' }) }), (q) => q.crates[0]!.x > 32.45, 30); still(s); each(s, [35, 13]); s.flag(0)
    const jump = (n: number, x: number, w: string) => s.go({ [w]: { x, y: 13, done: (q, p) => p.grounded && Math.abs(p.vx) < 0.01 && Math.abs(p.x - x) < 0.3 && Math.abs(p.y - 13) < 0.05 && Math.abs(q.crates[n]!.x - s.state.crates[n]!.x) < 3 } })
    jump(1, 42, '1'); s.go({ 2: [41, 13] }); push(s, ['1', '2'], 'R', (q) => q.crates[1]!.x > 48.45); for (const w of who(s)) s.go({ [w]: { x: 48.4, y: 12, near: 0.4 } }).go({ [w]: [49 + Number(w) * 0.8, 10] })
    push(s, ['1', '2'], 'R', (q) => q.held.scale!.includes('crate')); for (const w of who(s)) s.go({ [w]: [60 + Number(w) * 0.3, 13] }).go({ [w]: [63.2 + Number(w) * 0.5, 13] })
    push(s, ['1'], 'R', (q) => q.crates[3]!.x > 74.6); for (const w of who(s)) if (w !== '1') s.go({ [w]: seat(s, 'ship') }); s.wait((q) => q.movers.ship!.at === 1); for (const w of who(s)) s.go({ [w]: [84 + Number(w), 13] }); s.flag(1); s.exits()
  },
  slamdoors: (s, three) => {
    s.local = true; const all = who(s), low = three ? ['2', '3'] : ['2']
    each(s, [11, 13], [15.5, 13], [21.5, 13], [28, 13]); s.flag(0); each(s, [35.8, 13], [40.2, 13], [46.8, 13], [51, 13]); for (const w of all) s.go({ [w]: [53.6, 13] }).go({ [w]: { x: 56.5, y: 31, near: 1 } }).go({ [w]: [50.4 + Number(w), 31] })
    s.go({ 1: [44, 25] }); s.go(Object.fromEntries(low.map((w, i) => [w, i ? 'a1b' : 'a1']))).go({ 1: 'b1' }).go(Object.fromEntries(low.map((w, i) => [w, i ? 'a2' : 'a2b']))).go({ 1: 'b2' }).go(Object.fromEntries(low.map((w, i) => [w, [24 - i, 31]]))).go({ 1: { x: 22, y: 31, near: 0.8 } }); for (const w of all) s.go({ [w]: [18.6 + Number(w), 31] }); s.flag(1)
    for (const w of all) s.go({ [w]: [17.7, 31] }).go({ [w]: [14.5, 31] }).go({ [w]: 'exit' })
  },
  anchor: (s, three) => {
    s.local = true; const n = who(s).length, L = String(n), goal = (last: number, lead = true) => (three ? [last, last - 1, last - 2] : [last, last - 1]).map((_, i, a) => (lead ? a[i]! : a[a.length - 1 - i]!))
    // Người đi sau cùng làm bệ, người đi đầu trèo lên rồi ghì cho các bạn leo dây.
    if (three) s.go({ 1: [9.6, 13] }).go({ 2: [10.8, 13] }).go({ 1: [12.2, 13] }).go({ 3: [9.6, 13] }); else s.go({ 2: [10.4, 13] }).go({ 1: [12.2, 13] })
    s.mount('2', '1').go({ 2: [14, 10] }); s.brace('2'); const up = (w: string) => { s.brace('2'); s.go({ [w]: { x: 12.4, y: 13, near: 0.25 } }); s.press({ [w]: 'RJ', 2: 'D' }, () => s.at(w).grounded && s.at(w).y < 10.1 && s.at(w).x > 13, 12); still(s) }
    up('1'); if (three) up('3'); s.brace()
    caravan(s, row(10, 13.4, 14.6, 16, 17.4, 19, 20.4, 21.4).concat([[25.7, 12], [27, 12], [28.3, 12]], row(13, 29.8, 31, 32.2, 33.4)), goal(13, false)); s.brace(...who(s).filter((w) => w !== L)).go({ [L]: 'lv' }).press(Object.fromEntries(who(s).map((w) => [w, w === L ? 'LJ' : 'D'])), () => s.at(L).grounded && s.at(L).y < 13.1, 12); s.brace()
    caravan(s, row(13, 30, 31, 32.2, 33.8, 38.4, 40, 41.4, 43, 44.2, 46.6, 48, 49, 50.2), goal(12)); s.brace().flag(0)
    train(s, [...row(13, 47, 48, 49, 50.2, 51.6, 53.4), 'r0', 'r1', 'r2', 'r3', ...row(13, 68.6, 70, 71.4, 72.6)]); s.brace().flag(1)
    caravan(s, row(13, 70, 71.4, 72.6, 74, 75.4, 79.4, 80.5, 84.6, 85.3, 86, 87.4, 89, 90.4, 92), goal(12)); s.brace(); handsOut(s, 13); void hop
  },
  flood: (s, three) => {
    s.local = true; const L = three ? '3' : '2', legs = (y: number, ...xs: number[]) => together(s, y, ...xs), up = (...at: [number, number][]) => { for (const w of [...who(s)].reverse()) for (const [x, y] of at) s.go({ [w]: { x, y, near: 0.8 } }) }
    legs(68, 14, 23, 30, 43, 54); up([55, 59]); legs(59, 46, 36, 29, 20, 12); up([8.8, 57], [5, 55], [8.8, 53], [6, 51], [13, 50]); legs(50, 18); gateway(s, ['a1', 'a2'], 'a3', [31, 50]); s.go({ [L]: [37, 50] })
    legs(50, 42, 50, 55); for (const w of [...who(s)].reverse()) { s.go({ [w]: { x: 59.5, y: 50, done: (_, p) => p.flung } }).go({ [w]: { x: 54.6, y: 41, near: 1 } }).go({ [w]: [48 + Number(w), 41] }) }
    legs(41, 40, 30, 22, 13); s.flag(0); legs(41, 6); up([8.4, 32]); legs(32, 16, 25, 38, 53); up([57, 30], [61, 28], [57, 26], [53, 24], [48.6, 23]); legs(23, 44); gateway(s, ['b1', 'b2'], 'b3', [32, 23]); s.go({ [L]: [26, 23] }); legs(23, 18, 9)
    for (const w of who(s)) s.go({ [w]: { x: 5.5, y: 23, done: (_, p) => p.flung } }).go({ [w]: { x: 12, y: 14, near: 1.4 } }).go({ [w]: [18 - Number(w), 14] }); s.exits()
  },
  lighthouse: (s, three) => {
    s.local = true; const all = who(s)
    s.go({ 1: [11.1, 13], 2: [10.3, 13] }); push(s, ['1', '2'], 'R', (q) => q.crates[0]!.y > 15.5); still(s); s.wait((q) => q.signals.d1!.on && q.barriers.d1 === 1); for (const w of all) s.go({ [w]: [21, 13] }).go({ [w]: [26 + Number(w), 13] }); s.flag(0)
    s.go({ 1: 't1', ...(three && { 3: 't2' }) }).go({ 2: { x: 41.6, y: 13, near: 0.4 } }); push(s, ['2'], 'R', (q) => q.crates[1]!.y > 15.5); s.go({ 2: [50.8, 13] }).go({ 2: 'fix' }); for (const w of all) if (w !== '2') s.go({ [w]: [50.6, 13] }).go({ [w]: [57 + Number(w), 13] }); s.go({ 2: [59, 13] }).flag(1)
    s.go({ 1: [70, 8] }).go({ 2: 'sw1', ...(three && { 3: 'sw2' }) }).go({ 1: 'open' }); s.exits()
  },
}
