// Lời giải dùng để KIỂM THỬ các màn 93 đến 96. Không có trong bản phát hành.
import { who, type Solve } from './big-solutions.ts'
import { grip, together, toss } from './rally-moves.ts'
import type { Script, Spot } from './walker.ts'

const line = (s: Script, x: number, y: number, gap = 0.8) => { for (const w of [...who(s)].reverse()) s.go({ [w]: [x + Number(w) * gap, y] }) }
const holding = (id: string): Spot => ({ x: 0, y: 0, done: (_, p) => p.grip === id })
/** Quăng dây lên móc rồi phóng tới chỗ `to`. */
const swing = (s: Script, w: string, id: string, to: [number, number], near = 0.6) => { const b = s.map.barriers[id] as { x: number; y: number }; s.go({ [w]: { ...holding(id), x: b.x, y: b.y + 8 } }).go({ [w]: { x: to[0], y: to[1], near } }) }

export const TOYBOX3_SOLUTIONS: Record<string, Solve> = {
  boulder: (s, three) => {
    s.local = true; const all = who(s)
    s.go({ 1: [11, 14], 2: [10.4, 14] }).press({ 1: 'R', 2: 'R' }, (q) => q.balls[0]!.x > 20.5).wait((q) => q.balls[0]!.y > 33 && Math.abs(q.balls[0]!.vx) < 0.05, 40)
    line(s, 58, 31); for (const w of [...all].reverse()) s.go({ [w]: [71.4 + Number(w) * 0.8, 31] }); s.flag(0)
    for (const w of [...all].reverse()) { s.go({ [w]: [80.2, 29] }).wait((q) => q.balls[1]!.x < 83.2 && !q.signals.goR!.on, 30).go({ [w]: { x: 82.6, y: 28, done: (q, p) => p.grounded && p.y < 28.2 && Math.abs(p.x - q.balls[1]!.x) < 0.8 } }).wait((q) => q.balls[1]!.x > 98.5, 30).go({ [w]: [102.8 + Number(w) * 0.6, 31] }) } s.flag(1)
    s.go({ 1: [105.6, 31], 2: [105, 31] }).press({ 1: 'R', 2: 'R' }, (q) => q.barriers.w2! >= 1); void three; s.exits()
  },
  deluge: (s, three) => {
    s.local = true; const all = who(s), lead = all.find((w) => s.role(w) === 'water'), rest = all.filter((w) => w !== lead)
    for (const w of [...rest, ...(lead ? [lead] : [])]) { for (const [x, y] of [[23.5, 47], [30.5, 50.6], [39, 47], [46.5, 50.6]] as const) { s.go({ [w]: { x, y, done: (_, p) => Math.abs(p.x - x) < 0.8 && Math.abs(p.y - y) < 1.2 } }); if (w !== lead && y > 50) s.press({ [w]: 'D' }, () => s.at(w).air > 560) } s.go({ [w]: [62 + Number(w) * 0.8, 40] }) } s.flag(0)
    s.go({ 2: [84, 40], ...(three && { 3: [88, 40] }) }).go({ 1: 'v1' }).go({ 1: [76, 40] })
    const R = three ? { 2: 'pR', 3: [88, 40] as [number, number] } : { 2: 'pR' }; void R
    s.go({ 2: 'pR' }).press({ 1: 'J', ...(three && { 3: 'J' }) }, (q) => q.movers.well!.at > 0.5, 30).go({ 1: 'pL' }).press(Object.fromEntries(all.map((w) => [w, 'J'])), (q) => q.movers.well!.at > 0.96, 30); for (const w of all) s.go({ [w]: [62 + Number(w) * 0.8, 21] }); s.flag(1)
    s.go({ 1: 'pump0' }); for (const w of all.slice(1)) s.go({ [w]: [40 - (Number(w) - 1) * 0.9, 8] }); s.go({ 2: 'pump1' }).go({ 1: [36, 8] }); s.exits()
  },
  collapse: (s, three) => {
    s.local = true; const all = who(s), n = all.length, run = (from: number, to: number, y: number, ...hops: number[]) => { for (const [i, w] of [...all].reverse().entries()) { void i; s.go({ [w]: [from + Number(w) * 0.9, y] }) } s.steer(() => Object.fromEntries(all.map((w) => { const p = s.at(w); return [w, p.y > y + 3 && p.x > to - 2 && p.grounded ? 'L' : p.x > to + Number(w) * 0.9 ? '' : hops.some((h) => h - p.x > 0 && h - p.x < 1.5) || (!p.grounded && p.vy < 0) ? 'RJ' : 'R'] })), () => all.every((w) => s.at(w).x > to && s.at(w).grounded), 40) }
    run(6.2, 51.5, 18, 20, 29, 38); s.flag(0); s.go({ 1: [58.4, 18] }); toss(s, '1', '2', 'R', 'u0'); void three
    line(s, 66, 18); s.go(Object.fromEntries(all.map((w) => [w, { x: 81.8 + Number(w) * 0.8, y: 18, near: 0.5 }]))); for (const w of [...all].reverse()) { swing(s, w, 'h0', [97, 18], 2.4) } line(s, 107, 18); s.flag(1); void n
    run(109.6, 151, 18, 117, 121, 125, 129, 133, 137, 141); s.exits()
  },
  hooks: (s, three) => {
    s.local = true; const all = who(s), order = [...all].reverse()
    for (const w of order) { s.go({ [w]: [10, 20] }); swing(s, w, 'h0', [25 + Number(w) * 0.8, 20]) } s.flag(0)
    for (const w of order) { s.go({ [w]: [32, 20] }); s.go({ [w]: { x: 39, y: 17, done: (_, p) => p.grip === 'h1' } }).go({ [w]: { x: 50, y: 17, done: (_, p) => p.grip === 'h2' } }).go({ [w]: [58 + Number(w) * 0.8, 20] }) } s.flag(1)
    s.go({ 1: grip(s, 'r0') }); for (const w of order.filter((o) => o !== '1')) s.go({ [w]: { x: 68.6, y: 19, done: (_, p) => p.grip === '@' + s.role('1') && p.x > 67.2 } }).go({ [w]: { x: 77.4, y: 20, near: 1.2 } }).go({ [w]: [79 + Number(w) * 0.8, 20] }); s.go({ 2: 'u0' }); void three
    s.go({ 1: { x: 72, y: 18, done: (_, p) => p.grip === 'h3' } }).go({ 1: [80, 20] }); line(s, 83, 20); s.flag(2)
    for (const w of order) { s.go({ [w]: [86.4, 20] }); swing(s, w, 'h4', [102.5, 17], 1.2); swing(s, w, 'h5', [117 + Number(w), 14], 1) } together(s, 14, 118); s.exits()
  },
}
