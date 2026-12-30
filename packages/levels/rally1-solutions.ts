// Lời giải dùng để KIỂM THỬ các màn 45 đến 52. Không có trong bản phát hành.
import { caravan, deck, hop, who, type Solve } from './big-solutions.ts'
import { bang, each, flyers, grips, ride, still, toss, together } from './rally-moves.ts'
import type { Script } from './walker.ts'

/** Đẩy thùng tới khi điều kiện đúng. */
export const push = (s: Script, ws: string[], dir: 'L' | 'R', until: Parameters<Script['press']>[1]) => s.press(Object.fromEntries(ws.map((w) => [w, dir])), until, 20)

export const ROUND1_SOLUTIONS: Record<string, Solve> = {
  stilts: (s, three) => {
    s.local = true
    each(s, [14, 12], [19, 10], [24, 12], [32.5, 13]); s.flag(0)
    s.go({ 1: [40, 13] }).mount('2', '1').go({ 2: [43.5, 10] }); if (three) s.mount('3', '1').go({ 3: [46.5, 10] }); s.go({ 1: [39.4, 12] }).go({ 1: [42, 10] })
    each(s, [49.3, 10], [54, 11], [59, 9], [64, 10], [69, 11], [74, 13]); s.flag(1); each(s, [81.5, 11], [88, 13]); s.exits()
  },
  gifts: (s, three) => {
    s.local = true; const down = three ? ['1', '3'] : ['1']
    for (const w of down) s.go({ [w]: { x: 15.5, y: 31, near: 1.5 } }); s.go({ 1: 'under1', ...(three && { 3: 'under2' }) }).go({ 2: [28, 13] }).go({ 2: 'call' })
    for (const w of down) s.go({ [w]: [44 + Number(w) * 0.6, 13] }); s.go({ 2: [44, 13] }).go({ 2: [47, 13] }).flag(0)
    for (const w of who(s)) s.go({ [w]: { x: 53 + Number(w), y: 31, near: 0.6 } })
    s.go({ 1: [55.8, 31] }); toss(s, '1', '2', 'R', 'pop'); s.go({ 1: 'back1', ...(three && { 3: 'back2' }) }).go({ 2: [36, 31] }); s.exits()
  },
  buses: (s, three) => {
    s.local = true
    for (const w of who(s)) { ride(s, w, 'bus1', 1.5, (k) => k < 0.05); s.wait((q) => q.movers.bus1!.at > 0.98).go({ [w]: [23.5, 12] }); ride(s, w, 'bus2', 1.5, (k) => k < 0.05); s.wait((q) => q.movers.bus2!.at > 0.98).go({ [w]: [39 + Number(w), 13] }) } s.flag(0)
    const over = (go: string[], keep: string) => { s.go(Object.fromEntries(go.map((w, i) => [w, deck('cab', 1.2 + i, 0.5)(s)]))).go({ [keep]: 'go1' }).wait((q) => q.movers.cab!.at === 1).go(Object.fromEntries(go.map((w, i) => [w, [63 + i, 13]]))) }
    over(three ? ['2', '3'] : ['2'], '1'); s.go({ 1: [46.9, 13] }).wait((q) => q.movers.cab!.at === 0).go({ 1: deck('cab', 2, 0.6)(s) }).go({ 2: 'go2', ...(three && { 3: 'go3' }) }).wait((q) => q.movers.cab!.at === 1).go({ 1: [62, 13] })
    together(s, 13, 72); s.flag(1)
    for (const w of who(s)) { ride(s, w, 'bus3', 2, (k) => k < 0.05); s.go({ [w]: [88.2 + Number(w), 13] }) } s.exits()
  },
  circus: (s, three) => {
    s.local = true
    s.go({ 1: [13.5, 14] }); toss(s, '1', '2', 'R', 'up'); flyers(s, 'sp1', ['1', '3'], [17.5, 9]); each(s, [30, 14])
    s.go({ 1: [33, 14] }); toss(s, '1', '2', 'R', 'r0'); grips(s, '2', 'r1', 'r2', 'r3'); s.go({ 2: [50, 14] }).go({ 2: 'net' }); for (const w of three ? ['1', '3'] : ['1']) s.go({ [w]: [54 + Number(w), 14] }); s.go({ 2: [54.2, 14] }).flag(0)
    const fly = three ? ['2', '3'] : ['2']; s.go({ 1: [66, 14] })
    for (const w of fly) s.go({ [w]: { x: 73.8, y: 14, done: (_, p) => p.grounded && Math.abs(p.vx) < 0.01 && p.x > 73 && p.x < 74.7 && p.y > 13.2 } })
    bang(s, '1', 68, 12, fly); s.go(Object.fromEntries(fly.map((w) => [w, { x: 80 + Number(w) * 0.5, y: 7, near: 0.8 }]))).go({ 2: 'pop' }); flyers(s, 'sp2', ['1'], [79.5, 7]); s.exits()
  },
  lasers: (s, three) => {
    s.local = true
    each(s, [9.8, 13], [14, 13], [18, 13], [22.5, 13], [29, 11], [36, 11], [42, 11], [49, 13]); s.flag(0)
    const cross = (w: string, hold: Record<string, string>, off: Record<string, [number, number]>) => { s.go({ [w]: [56.2, 13] }).go(hold).go({ [w]: [60.5, 13] }).go(off).go({ [w]: [63.6, 13] }) }
    cross('2', three ? { 1: 'p1', 3: 'p2' } : { 1: 'p1' }, { 1: [51.5, 13] }); if (three) s.go({ 3: [54, 13] })
    for (const w of three ? ['1', '3'] : ['1']) { s.go({ [w]: [56.2, 13] }).go({ 2: 'q1' }).go({ [w]: [60.5, 13] }).go({ 2: [67.6, 13] }).go({ [w]: [64, 13] }).go({ [w]: [69 + Number(w), 13] }) } s.go({ 2: [70, 13] }).flag(1)
    each(s, [73, 13], [84.5, 13], [88, 13]); s.exits()
  },
  leash: (s, three) => {
    s.local = true; const row = (y: number, ...xs: number[]): [number, number][] => xs.map((x) => [x, y]), n = who(s).length, L = String(n)
    caravan(s, [...row(13, 3, 5, 7, 9.4, 13.6, 15.4), [18, 11], ...row(13, 20, 21.4, 25.6, 27, 28.6, 30.4, 32.2, 33.4, 34.4)], three ? [15, 14, 13] : [15, 14])
    if (three) hop(s, ['3', 34.4, 13], ['2', 33.8, 13], ['1', 32.5, 13]); else hop(s, ['2', 34.4, 13], ['1', 33.6, 13])
    s.brace(...who(s).filter((w) => w !== L)).go({ [L]: 'lv' }).press(Object.fromEntries(who(s).map((w) => [w, w === L ? 'LJ' : 'D'])), () => s.at(L).grounded && s.at(L).y < 13.1); s.brace()
    // Mép hố bên trái: đi vòng qua hố bằng cách nhảy sang, bạn sau được kéo theo.
    caravan(s, row(13, 31, 32.5, 33.4, 34.4, 39.6, 41, 43.6, 46.6, 48, 49, 50), three ? [10, 9, 8] : [10, 9]); s.brace(); s.flag(0)
    s.go(Object.fromEntries(who(s).map((w) => [w, [53.5 - Number(w) * 0.8, 13]]))).wait((q) => q.movers.raft!.at > 0.5).wait((q) => q.movers.raft!.at === 0)
    s.go(Object.fromEntries(who(s).map((w) => [w, deck('raft', 4.4 - Number(w), 0.5)(s)]))).wait((q) => q.movers.raft!.at === 1); s.go(Object.fromEntries(who(s).map((w) => [w, [75.6 - Number(w), 13]]))).flag(1)
    caravan(s, row(13, 72.6, 73.6, 74.6, 76, 77.4, 79.4, 83.6, 85, 87, 88.2, 89.5, 90.8, 92), s.team.map((r) => ({ fire: 8, water: 10, acid: 12 })[r])); s.brace()
    for (let k = 0; k < 2; k++) for (const w of who(s)) if (!s.won && !s.at(w).atExit) hop(s, [w, s.map.exits.find((e) => e.role === s.role(w))!.x, 13])
  },
  popcorn: (s) => {
    s.local = true; const all = who(s), n = all.length, xs = (k: number) => Object.fromEntries(all.map((w) => [w, { x: k + 0.9 * Number(w), y: 12, near: 0.5 }]))
    s.go(Object.fromEntries(all.map((w) => [w, `s${n - Number(w)}`]))).go(Object.fromEntries(all.map((w) => [w, { x: 37.4 - Number(w) * 0.6, y: 12, near: 0.4 }]))).go(xs(43)); s.flag(0)
    each(s, [47.4, 12], [50, 11], [54, 9], [58, 7], [61, 6]); for (const w of all) s.go({ [w]: { x: 67, y: 6, done: (_, p) => p.flung } }).go({ [w]: { x: 77 + Number(w) * 0.6, y: 12, near: 1.2 } }); s.flag(1)
    s.go(Object.fromEntries([...all].reverse().map((w) => [w, `f${n - Number(w)}`]))).go(Object.fromEntries(all.map((w) => [w, { x: 93 - Number(w), y: 12, near: 0.6 }]))); still(s); s.exits()
  },
  boxes: (s, three) => {
    s.local = true; const all = who(s)
    push(s, ['1', '2'], 'R', (q) => q.crates[0]!.y > 22); for (const w of all) s.go({ [w]: [3.5, 13] }).go({ [w]: [9 + Number(w), 31] }); push(s, ['1', '2'], 'R', (q) => q.crates[0]!.x > 22.4)
    each(s, [25, 28], [30.5, 31]); s.go({ 1: 'br1', ...(three && { 3: 'br2' }) }).go({ 2: { x: 36.6, y: 31, near: 0.3 } }); push(s, ['2'], 'R', (q) => q.held.box!.includes('crate')); still(s)
    if (three) s.go({ 3: [44.5, 31] }); s.go({ 1: [44, 31] }); for (const w of all) s.go({ [w]: [55 + Number(w), 31] }); s.flag(0)
    for (const w of all) s.go({ [w]: [60.5, 31] }).go({ [w]: [58.3 + Number(w) * 0.8, 13] }); push(s, ['1', '2'], 'L', (q) => q.crates[2]!.x < 53.6); each(s, [52, 10], [49, 13]); s.exits()
  },
}
