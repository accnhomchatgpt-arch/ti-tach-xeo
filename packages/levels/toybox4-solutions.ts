// Lời giải dùng để KIỂM THỬ các màn 97 đến 100. Không có trong bản phát hành.
import { caravan, hop, leave, who, type Solve } from './big-solutions.ts'
import { together } from './rally-moves.ts'
import type { Script } from './walker.ts'

const line = (s: Script, x: number, y: number, gap = 0.8) => { for (const w of [...who(s)].reverse()) s.go({ [w]: [x + Number(w) * gap, y] }) }
/** Giẫm nút rồi bước ra, chờ các phòng dời xong, tới khi phòng `cabin` đã dời `step` chỗ (tính trong một vòng bốn chỗ). */
export const spinTo = (s: Script, w: string, plate: string, off: [number, number], cabin: string, step: number) => {
  while (s.skip < 0 && s.state.movers[cabin]!.wait % 4 !== step) { const was = s.state.movers[cabin]!.wait; s.go({ [w]: plate }).go({ [w]: off }).wait((q) => q.movers[cabin]!.wait > was && q.movers[cabin]!.at === 0) }
}

export const TOYBOX4_SOLUTIONS: Record<string, Solve> = {
  shadow: (s, three) => {
    s.local = true; const all = who(s), rest = all.slice(1); void three
    for (const [x, y] of [[12.6, 14], [17.6, 13], [22.6, 12], [27.6, 14]] as const) s.go({ 1: [x + 0.2, y] }).go(Object.fromEntries(rest.map((w) => [w, [x + (Number(w) - 1) * 0.8, y]]))); s.go(Object.fromEntries(all.map((w) => [w, [32 + Number(w) * 0.8, 14]]))).flag(0)
    s.go({ 1: [41.6, 23] }).go({ 1: 'swA' }); for (const w of rest) s.go({ [w]: [62.4 + Number(w) * 0.8, 14] }); s.go({ 1: [48, 23] }).go({ 1: [57, 23] }).go({ 1: [62, 14] }).flag(1)
    for (const x of [69, 76, 83, 90.6]) s.go({ 1: [x, 14] }).go(Object.fromEntries(rest.map((w) => [w, [x + (Number(w) - 1) * 0.8, 14]]))); for (const w of [...all].reverse()) s.go({ [w]: [94 + Number(w) * 0.8, 14] }); s.flag(2)
    s.go({ 1: [102, 8] }); for (const [x, u] of [[101.6, 105], [105.6, 108.2], [110.4, 108.2]] as const) { s.go(Object.fromEntries(rest.map((w) => [w, [x + (Number(w) - 1) * 0.7, 14]]))).go({ 1: [u, 8] }) }
    for (const w of [...rest].reverse()) s.go({ [w]: [115 + Number(w), 14] }); s.go({ 2: 'k' }).go({ 1: [116, 14] }); s.exits()
  },
  lifeline: (s, three) => {
    s.local = true; const all = who(s), L = all.at(-1)!, near: [string, number, number][] = three ? [['3', 11.2, 18], ['2', 10.4, 18], ['1', 9.6, 18]] : [['2', 11.2, 18], ['1', 10.4, 18]]
    caravan(s, [[3, 18], [5, 18], [8, 18], [9.6, 18]]); hop(s, ...near.map(([w, x, y]): [string, number, number] => [w, x - 0.4, y])); s.brace(...all.filter((w) => w !== L)).go({ [L]: 'k0' }); hop(s, [L, 11, 18])
    caravan(s, [[11.4, 18], [17.4, 18], [20, 18]], all.map((_, i) => (i ? 2 : 1))); s.flag(0)
    caravan(s, [[20, 18], [22.4, 18], [25, 18], [28, 18], [33.4, 18], [39.4, 18], [45.4, 18], [51.4, 18], [57, 18], [60, 18]]); s.flag(1)
    for (const [x, y] of [[65, 18], [70, 15], [75, 12]] as const) { hop(s, ...all.map((w): [string, number, number] => [w, x - 0.4 - (all.length - Number(w)) * 0.75, y])); for (const w of [...all].reverse()) hop(s, [w, x + 0.7 + Number(w) * 0.8, y - 3]) } s.flag(2)
    caravan(s, [[76.8, 9], [80.6, 9], [86.8, 11], [90.4, 11], [96.8, 13], [100.7, 13], [106.5, 17], [110.4, 17], [114, 18], [116, 18]]); s.brace(); leave(s, 116.6, 18)
  },
  magnet: (s, three) => {
    s.local = true; const all = who(s), at = (id: string, v: number) => (q: { movers: Record<string, { at: number }> }) => q.movers[id]!.at === v
    for (const w of all.slice(1)) { s.go({ 1: 'a0' }).wait(at('m0', 0)).go({ [w]: [14, 14] }).go({ 1: 'a1' }).wait(at('m0', 1)).go({ 1: [12.6, 14] }).go({ [w]: [39 + Number(w), 14] }) } void three
    s.go({ 2: 'b0' }).wait(at('m0', 0)).go({ 1: [14, 14] }).go({ 2: 'b1' }).wait(at('m0', 1)).go({ 2: [47, 14] }); line(s, 48.4, 14); s.flag(0)
    s.go({ 1: 'c0' }).wait(at('m1', 1)).wait((q) => Math.abs(q.crates[0]!.x - 63.5) < 0.2).go({ 1: [50, 14] }).wait((q) => q.signals.d1!.on); line(s, 66.6, 14); s.flag(1)
    for (const w of all.slice(1)) { s.go({ 1: 'e1' }).wait(at('m2', 0)).go({ [w]: [76.4, 14] }).go({ 1: 'e0' }).wait((q) => q.movers.m2!.at > 0.8).press({ 1: 'L', [w]: 'R' }, () => s.at(w).grounded).go({ [w]: [97 + Number(w), 14], 1: [68.8, 14] }) }
    s.go({ 2: 'u0' }).go({ 1: [96, 14] }); together(s, 14, 115); s.exits()
  },
  house: (s, three) => {
    s.local = true; const all = who(s), rest = all.slice(1); void three
    spinTo(s, '1', 'k0', [4.8, 24], 'ra', 1); for (const w of rest) s.go({ [w]: [22 + Number(w), 24] }); spinTo(s, '1', 'k0', [4.8, 24], 'ra', 0)
    for (const w of rest) s.go({ [w]: [41 + Number(w), 16] }); spinTo(s, '2', 'k1', [47, 16], 'ra', 1); s.go({ 1: [24, 24] }); spinTo(s, '2', 'k1', [47, 16], 'ra', 0); s.go({ 1: [42, 16] }); line(s, 47, 16); s.flag(0)
    for (const w of [...all].reverse()) { s.go({ [w]: [53, 16] }).wait((q) => q.movers.qa!.at === 0).timed((t) => t.go({ [w]: [56.4, 16] }), 300); const was = s.state.movers.qa!.wait; s.wait((q) => q.movers.qa!.wait > was && q.movers.qa!.at === 0, 20).go({ [w]: [82 + Number(w), 16] }) } s.flag(1)
    s.exits()
  },
}
