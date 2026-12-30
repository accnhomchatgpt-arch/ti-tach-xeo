// Lời giải dùng để KIỂM THỬ các màn 53 đến 60. Không có trong bản phát hành.
import type { GameState } from '@trio/game-core'
import { deck, hop, who, type Solve } from './big-solutions.ts'
import { train } from './party-solutions.ts'
import { drop, each, flyers, ride, seat, still, toss } from './rally-moves.ts'
import { push } from './rally1-solutions.ts'
import type { Script } from './walker.ts'

type XY = [number, number]
export const row = (y: number, ...xs: number[]): XY[] => xs.map((x) => [x, y])
/** Cả đội nắm tay ra cửa. */
export const handsOut = (s: Script, y: number) => { for (let n = 0; n < 3 && !s.won; n++) for (const w of who(s)) if (!s.won && !s.at(w).atExit) try { hop(s, [w, s.map.exits.find((e) => e.role === s.role(w))!.x, y]) } catch { /* thử người khác trước */ } }
/** Giữ và nhả nút để thang `id` đứng quanh mức `at`. */
export const drive = (s: Script, by: string[], plates: string[], id: string, at: number, off: number, until: Parameters<Script['steer']>[1], more: () => Record<string, string> = () => ({})) => s.steer((q) => ({ ...Object.fromEntries(by.map((w, i) => { const p = s.map.sensors[plates[i]!]!.x, x = s.at(w).x, want = q.movers[id]!.at < at ? p : p + off, d = want - x; return [w, Math.abs(d) < 0.25 ? '' : d > 0 ? 'R' : 'L'] })), ...more() }), until, 30)

export const ROUND2_SOLUTIONS: Record<string, Solve> = {
  glacier: (s, three) => {
    s.local = true; const L = three ? '3' : '2'
    each(s, [12.3, 8], [17.5, 10], [27.2, 10], [32.5, 12], [41.2, 12], [46, 14]); for (const w of who(s).reverse()) s.go({ [w]: { x: 53, y: 12, near: 0.8 } }).go({ [w]: { x: 55.6, y: 14, near: 0.8 } })
    s.go({ 1: 'low1', ...(three && { 2: 'low2' }) }); flyers(s, 'sp', [L], [68.6, 7]); s.go({ [L]: 'high' }); for (const w of who(s)) if (w !== L) { flyers(s, 'sp', [w], [73.5, 7]); s.go({ [w]: [75 + Number(w), 7] }) } s.go({ [L]: [77, 7] }).flag(0)
    for (const w of who(s)) { s.go({ [w]: [88.8, 10] }); drop(s, w, 91.5, 31) }
    each(s, [80.6, 31], [75, 31], [70.6, 31], [65, 31], [60.6, 31], [57, 31], [53, 31], [49, 31], [41.6, 31]); s.flag(1)
    for (const w of who(s)) s.go({ [w]: { x: 29, y: 31, done: (_, p) => p.flung && p.vy < -8 } }).go({ [w]: { x: 18, y: 31, near: 1.6 } }).go({ [w]: [10.4 - Number(w), 31] }); s.exits()
  },
  signs: (s, three) => {
    s.local = true; const up = three ? ['2', '3'] : ['2']
    s.go({ 1: [14.5, 13] }); for (const w of up) { toss(s, '1', w, 'R', [18 + Number(w), 8]); s.go({ [w]: w === '2' ? 'see1' : 'see2' }) }
    s.go({ 1: [32, 13] }).go({ 1: [36.2, 13] }).go({ 1: [39.5, 13] }).wait((q) => q.signals.d1!.on).go({ 1: [42.3, 13] }).go({ 1: [46.6, 13] }).go({ 1: [57, 13] }); for (const w of up) s.go({ [w]: [57 + Number(w), 13] }); s.flag(0)
    for (const w of who(s)) { s.go({ [w]: { x: 74.5, y: 31, near: 1.6 } }).go({ [w]: [68 + Number(w), 31] }) }
    s.go({ 1: [76, 31] }); toss(s, '1', '2', 'R', 'hop'); for (const w of who(s)) if (w !== '2') s.go({ [w]: [84.6 + Number(w) * 0.4, 31] }); s.exits()
  },
  gondola: (s, three) => {
    s.local = true; const L = three ? '3' : '2', by = three ? ['1', '2'] : ['1'], P = three ? ['drive1', 'drive2'] : ['drive1'], top = { x: 12, y: 9, near: 1 }
    s.go(Object.fromEntries(by.map((w, i) => [w, [11.6 + i * 3, 49]]))).go({ [L]: deck('cab', 2, 0.6)(s) })
    s.timed((t) => { drive(t, by, P, 'cab', 0.449, -1.4, (q) => Math.abs(q.movers.cab!.at - 0.45) < 0.012 && t.at(L).y < 32) }, 200)
    s.steer((q) => ({ ...Object.fromEntries(by.map((w, i) => { const p = s.map.sensors[P[i]!]!.x, want = q.movers.cab!.at < 0.449 ? p : p - 1.4, d = want - s.at(w).x; return [w, Math.abs(d) < 0.25 ? '' : d > 0 ? 'R' : 'L'] })), [L]: s.at(L).x > 14.8 ? '' : s.at(L).x > 7.9 && s.at(L).x < 9.8 ? 'RJ' : 'R' }), (q) => q.levers.key!, 8)
    s.go({ [L]: [11, 31] }); drive(s, by, P, 'cab', 0.449, -1.4, (q) => Math.abs(q.movers.cab!.at - 0.45) < 0.02, () => ({}))
    s.steer((q) => ({ ...Object.fromEntries(by.map((w, i) => { const p = s.map.sensors[P[i]!]!.x, want = q.movers.cab!.at < 0.449 ? p : p - 1.4, d = want - s.at(w).x; return [w, Math.abs(d) < 0.25 ? '' : d > 0 ? 'R' : 'L'] })), [L]: s.at(L).x > 7.2 ? (s.at(L).x < 10.8 && s.at(L).x > 9.6 ? 'LJ' : 'L') : '' }), () => s.at(L).x < 7.6 && s.at(L).grounded && Math.abs(s.at(L).vx) < 0.01, 8)
    s.go(Object.fromEntries(by.map((w, i) => [w, [11.6 + i * 3, 49]]))).timed((t) => { t.go(Object.fromEntries(by.map((w, i) => [w, P[i]!]))).wait((q) => q.movers.cab!.at === 1) }, 200)
    s.go({ [L]: top }).go({ [L]: 'top' }).wait((q) => q.signals.dk!.on); for (const [i, w] of by.entries()) s.go({ [w]: [23.2 - i, 49] }); s.go({ [L]: [16, 9] }).wait((q) => q.movers.cab2!.at === 0)
    s.go(Object.fromEntries(by.map((w, i) => [w, deck('cab2', 1.3 + i, 0.5)(s)]))).go({ [L]: 'top' }).wait((q) => q.movers.cab2!.at === 1).go(Object.fromEntries(by.map((w, i) => [w, i ? [34, 9] : 'top2']))); s.go({ [L]: [32.6, 9] }).go(Object.fromEntries(who(s).map((w) => [w, [33.2 + Number(w), 9]]))).flag(0)
    for (const w of who(s)) { ride(s, w, 's0', 1.5, (k) => k < 0.03); s.wait((q) => q.movers.s0!.at > 0.99).go({ [w]: [56.5, 20] }); ride(s, w, 's1', 1.5, (k) => k < 0.03); s.wait((q) => q.movers.s1!.at > 0.99).go({ [w]: [44.5, 32] }); ride(s, w, 's2', 1.5, (k) => k < 0.03); s.wait((q) => q.movers.s2!.at > 0.99).go({ [w]: { x: 55, y: 49, near: 0.8 } }); if (w !== who(s).at(-1)) s.go({ [w]: 'exit' }) } s.exits()
  },
  basket: (s, three) => {
    s.local = true; const more = three ? ['1', '3'] : ['1']
    s.go({ 1: [15.2, 14] }); toss(s, '1', '2', 'R', 'in'); for (const w of more) s.go({ [w]: [23.5 + Number(w), 14] }); s.go({ 2: [22.8, 14] }).go({ 1: [28.4, 14] })
    s.mount('2', '1').timed((t) => { t.wait((q) => q.movers.net!.at < 0.15 && q.movers.net!.dir < 0).press({ 1: 'DR', 2: 'R' }, () => t.at('2').flung, 2).go({ 2: deck('net', 2, 1.6)(t) }) }, 120)
    s.wait((q) => q.movers.net!.at > 0.95).go({ 2: 'score' }); for (const w of more) s.go({ [w]: [54 + Number(w), 14] }); s.go({ 2: [55, 14] }).flag(0)
    s.go({ 1: [65, 14] }); toss(s, '1', '2', 'R', 'hoist'); s.go({ 1: [62, 14] }); s.wait((q) => q.movers.jack!.at === 1)
    if (three) s.go({ 3: [61, 14] }); s.go({ 2: [67.4, 9] }).wait((q) => q.movers.jack!.at === 0).go({ 1: deck('jack', 0.7, 0.3)(s), ...(three && { 3: deck('jack', 1.4, 0.3)(s) }) }).go({ 2: 'hoist' }).wait((q) => q.movers.jack!.at === 1); for (const w of [...more].reverse()) s.go({ [w]: w === '1' ? [66.8, 9] : [70.2, 9] })
    s.go({ 1: [71.4, 9] }); toss(s, '1', '2', 'R', 'last'); for (const w of more) s.go({ [w]: [73, 7] }).go({ [w]: [75, 5] }).go({ [w]: [80.3, 4] }).go({ [w]: [83 + Number(w), 14] }); s.exits()
  },
  umbrella: (s, three) => {
    s.local = true; const all = who(s)
    // Người cùng màu đứng ở chỗ hai đám mưa giáp nhau, bạn đi sang đám sau rồi người đó mới đi tiếp.
    const pass = (role: string, stops: number[], wait: number[]) => { const lead = all.find((w) => s.role(w) === role), rest = all.filter((w) => w !== lead); stops.forEach((x, i) => { if (lead) s.go({ [lead]: { x, y: 13, near: 0.2 } }); still(s); for (const w of rest) s.go({ [w]: { x: wait[i]!, y: 13, near: 0.68 } }) }); return { lead, rest } }
    const walk = (role: string, x0: number, x1: number) => {
      const { lead, rest } = pass(role, [x0 + 4.5, x0 + 8.5, x0 + 12.5], [x0 + 5.9, x0 + 9.9, x0 + 13.9])
      if (lead) s.go({ [lead]: { x: x0 + 15.7, y: 13, near: 0.3 } }); for (const [i, w] of [...rest, ...(lead ? [lead] : [])].entries()) s.go({ [w]: [x1 - i * 0.9, 13] })
    }
    const home = (q: GameState) => q.movers.raft!.at === 0
    walk('fire', 11, 30.9); s.flag(0); const { lead, rest } = pass('water', [36.5, 38.5, 40.5], [37.9, 39.6, 42.3]); if (three) s.go({ [rest[1]!]: [41.6, 13] })
    if (lead) s.wait((q) => q.movers.raft!.at > 0.3).wait(home).go({ [lead]: seat(s, 'raft') }).wait((q) => q.movers.raft!.at === 1)
    s.wait((q) => q.movers.raft!.at > 0.3).wait(home).go(Object.fromEntries(rest.map((w) => [w, seat(s, 'raft')]))).wait((q) => q.movers.raft!.at === 1)
    s.go(Object.fromEntries(rest.map((w, i) => [w, { x: 58.6 - i, y: 13, near: 0.45 }]))); if (lead) s.wait((q) => q.movers.raft!.at === 1).go({ [lead]: [59.6, 13] })
    s.flag(1); walk('acid', 62, 83.6); s.flag(2)
    s.exits()
  },
  clothesline: (s, three) => {
    s.local = true
    train(s, [...row(13, 4.5, 6, 7.5, 9, 10.5, 12.6), 'a0', 'a1', 'a2', 'a3', 'a4', ...row(13, 29.4, 31, 32.8, 34.4, 36)]); s.brace().flag(0)
    train(s, row(13, 34.4, 36, 37.5, 39, 40.4, 42, 43.5, ...(three ? [45] : []))); s.brace().press(Object.fromEntries(who(s).map((w) => [w, 'R'])), () => who(s).every((w) => s.at(w).x > 51.6 && s.at(w).grounded), 8); still(s)
    s.go(Object.fromEntries(who(s).map((w) => [w, { x: 55.6 + Number(w) * 0.9, y: 11, near: 0.5 }]))).flag(1)
    train(s, [...row(11, 56, 57.5, 59, 60.5, 61.6, 62.6), 'b0', 'b1', 'b2', 'b3', ...row(13, 75.4, 76.6, 78, 79.4, 81, 83, 85, 86.8, 88.4, 90, 91.4)]); s.brace(); handsOut(s, 13)
  },
  baton: (s, three) => {
    s.local = true; const low = three ? ['2', '3'] : ['2'], dn = (xs: [number, number][]) => Object.fromEntries(low.map((w, i) => [w, { x: xs[i]![0], y: 14, near: xs[i]![1] }]))
    s.go({ 1: 'u1', 2: [20.8, 14], ...(three && { 3: [20, 14] }) }).go(dn([[23.4, 0.3], [23, 0.5]])).go({ 1: [29.3, 8] }).go(Object.fromEntries(low.map((w, i) => [w, i ? 'x1' : 'l1b']))).go({ 1: 'u2' })
    s.go(dn([[36.8, 0.3], [36, 0.3]])).go(dn([[40.6, 0.4], [39.8, 0.4]])).go({ 1: [38.5, 8] }).go({ 1: { x: 45.5, y: 8, near: 0.6 } }).go(Object.fromEntries(low.map((w, i) => [w, i ? 'x2' : 'l2b']))).go({ 1: 'u3' })
    s.go(dn([[53.8, 0.3], [53, 0.3]])).go(dn([[57.6, 0.4], [56.6, 0.4]])).go({ 1: [55.6, 8] }).go({ 1: { x: 61.8, y: 8, near: 0.6 } }).go({ 2: 'l3b' }).go({ 1: [66, 8] }).go({ 1: [74, 14] }); for (const w of low) s.go({ [w]: [74 + Number(w), 14] }); s.flag(0)
    s.go({ 1: 'f2', ...(three && { 2: 'f1', 3: [85, 14] }), ...(!three && { 2: [85, 14] }) }).go(Object.fromEntries(who(s).map((w) => [w, { x: three ? 91 - Number(w) : 88 + Number(w), y: 14, near: 0.6 }]))); s.exits()
  },
  weigh: (s, three) => {
    s.local = true
    s.go({ 2: deck('pan2', 2, 0.8)(s) }).go({ 1: [11.2, 12] }); push(s, ['1'], 'R', (q) => q.crates[0]!.x > 19.4); s.go({ 1: deck('pan1', 0.8, 0.5)(s) }); s.wait((q) => q.movers.pan2!.at === 0).go({ 2: 'down' })
    for (const w of three ? ['1', '3'] : ['1']) s.go({ [w]: [22.6, 12] }).go({ [w]: [24.5, 10] }).go({ [w]: [28.5, 9] }).go({ [w]: [32, 8] }).go({ [w]: [44 + Number(w), 12] }); s.go({ 2: [47, 12] }).flag(0)
    const past = (w: string, n: number, x: number) => { const c = s.state.crates[n]!, x0 = c.x; s.go({ [w]: { x, y: 12, done: (q, p) => p.grounded && Math.abs(p.vx) < 0.01 && Math.abs(p.x - x) < 0.35 && Math.abs(p.y - 12) < 0.05 && Math.abs(q.crates[n]!.x - x0) < 0.02 } }) }
    s.go({ 2: [55, 12] }).go({ 2: [64, 12] }).go({ 2: deck('pan4', 2, 0.8)(s) }); push(s, ['1'], 'R', (q) => q.crates[1]!.x > 58.6 || q.crates[1]!.y > 13); s.go({ 1: [64, 12] }); past('1', 2, 67.4); push(s, ['1'], 'L', (q) => q.crates[2]!.x < 62.2 || q.crates[2]!.y > 13)
    for (const w of who(s)) if (w !== '2') s.go({ [w]: [64, 12] }).go({ [w]: [w === '3' ? 78 : 75, w === '3' ? 12 : 10] }).go({ [w]: w === '3' ? 'third' : deck('pan4', 1.4 + Number(w), 0.6)(s) }); s.wait((q) => q.signals.d2!.on)
    for (const w of who(s)) s.go({ [w]: [82 + Number(w), 12] }); s.flag(1); s.exits()
  },
}
