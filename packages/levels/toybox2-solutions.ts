// Lời giải dùng để KIỂM THỬ các màn 89 đến 92. Không có trong bản phát hành.
import { who, type Solve } from './big-solutions.ts'
import { together } from './rally-moves.ts'
import type { Script, Spot } from './walker.ts'

const onCeiling = (x: number, y: number, near = 0.6): Spot => ({ x, y: y + 1.4, done: (_, p) => p.up && p.grounded && Math.abs(p.x - x) < near && Math.abs(p.y - y - 1.4) < 0.3 })
/** Giữ bè cân: ai cũng đứng về chỗ của mình, gặp cọc đá thì nhảy. */
const sail = (s: Script, id: string, spots: number[], posts: number[], beam = 0) => {
  const all = who(s), b = s.map.barriers[id] as { x: number; w: number; toX: number }, mid = (q: { movers: Record<string, { at: number }> }) => b.x + (b.toX - b.x) * q.movers[id + '.x']!.at + b.w / 2
  s.steer((q) => Object.fromEntries(all.map((w, i) => { const p = s.at(w), t = (q.time / 60) % 3.4, hold = beam && p.x < beam - 0.7 && !(t > 0.1 && t < 1.6), home = mid(q) + spots[i]! - (q.movers[id]!.at - 0.5) * 5, over = beam && (p.x >= beam - 0.7 || (!hold && q.movers[id + '.x']!.at === 1)) && p.x < beam + 2.6, want = over ? beam + 3 : hold ? Math.min(beam - 1.7, home) : home, d = want - p.x, post = posts.some((x) => x - p.x > -0.6 && x - p.x < 1.3); return [w, `${Math.abs(d) < 0.25 ? '' : d > 0 ? 'R' : 'L'}${post ? 'RJ' : ''}`] })), (q) => q.movers[id + '.x']!.at === 1 && all.every((w) => s.at(w).x > beam + 2.4), 80)
}

/** Chờ tới lúc vật này vừa hiện ra. */
export const fresh = (s: Script, id: string) => s.wait((q) => q.barriers[id]! < 0.1).wait((q) => q.barriers[id]! > 0.9)

export const TOYBOX2_SOLUTIONS: Record<string, Solve> = {
  vanish: (s, three) => {
    s.local = true; const all = who(s)
    for (const w of [...all].reverse()) { s.go({ [w]: [8.4, 14] }).timed((t) => { t.go({ [w]: [29 + Number(w) * 0.7, 14] }) }, 240) } s.flag(0)
    const low = three ? ['2', '3'] : ['2']; for (const w of low) s.go({ [w]: [35.4, 10] }).go({ [w]: { x: 37.5, y: 17, near: 0.5 } }).go({ [w]: [35 + (Number(w) - 2) * 0.9, 17] }); s.go({ 1: [36, 10] })
    for (let i = 0; i < 4; i++) { s.go({ 1: [40 + i * 5, 10] }); for (const w of low) s.go({ [w]: [40.6 + i * 5 - (Number(w) - 2) * 0.9, 17] }) } s.go({ 1: [59, 10] }); for (const w of low) s.go({ [w]: [59, 16] }).go({ [w]: [61 + Number(w), 14] }); s.go({ 1: [62, 14] }).flag(1)
    for (const w of [...all].reverse()) s.go({ [w]: [66, 14] }).go({ [w]: { x: 73, y: 14, near: 1 } }).go({ [w]: [78.2 + Number(w) * 0.6, 14] }); const up = (w: string) => { s.go({ [w]: [82, 12] }); fresh(s, 'k1'); s.go({ [w]: [84.6, 10] }).wait((q) => q.barriers.k2! > 0.9).go({ [w]: [81.2, 8] }).wait((q) => q.barriers.k3! > 0.9).go({ [w]: [83.7, 6] }).go({ [w]: [88, 4] }).go({ [w]: 'exit' }) }; for (const w of all) up(w); s.exits()
  },
  conveyor: (s, three) => {
    s.local = true; const all = who(s); void three
    for (const w of [...all].reverse()) for (const [x, y] of [[29.5 , 31], [51.5, 31], [71.5, 31], [82 + Number(w) * 0.6, 21]] as [number, number][]) s.timed((t) => t.go({ [w]: [x, y] }), 400)
    s.flag(0); const rest = all.slice(1)
    s.timed((t) => t.go({ 1: 's0' }), 400); for (const w of rest) s.timed((t) => t.go({ [w]: w === '2' ? [49.5, 19] : [48.6, 19] }), 400); s.timed((t) => t.go({ 2: 's1' })).timed((t) => t.go({ 1: [50.2, 19] }), 400)
    for (const w of [...all].reverse()) for (const [x, y] of [[34.5, 19], [19.5, 19], [9.6 + Number(w) * 0.6, 10]] as [number, number][]) s.timed((t) => t.go({ [w]: [x, y] }), 400)
    s.flag(1); for (const w of [...all].reverse()) { for (const [x, y] of [[27.5, 8], [45.5, 8], [61.5, 8]] as [number, number][]) s.timed((t) => t.go({ [w]: [x, y] }), 400); s.timed((t) => t.go({ [w]: 'exit' }), 400) } s.exits()
  },
  upside: (s, three) => {
    s.local = true; const all = who(s), rest = all.slice(1)
    for (const w of [...all].reverse()) s.go({ [w]: onCeiling(20, 12, 1) }).go({ [w]: [28 + Number(w) * 0.8, 20] }); s.flag(0)
    s.go({ 1: 's0' }).go({ 2: onCeiling(40, 4, 1) }); if (three) s.go({ 3: [35.2, 20] }); const low = three ? ['1', '3'] : ['1']
    s.go({ 2: onCeiling(42.5, 4, 0.4) }); for (const w of low) s.go({ [w]: [49 + (Number(w) - 1) * 0.4, 20] }); s.go({ 2: onCeiling(51.5, 4, 0.4) }); for (const w of low) s.go({ [w]: [57 + (Number(w) - 1) * 0.4, 20] }); s.go({ 2: [62, 20] }); for (const w of low) s.go({ [w]: [62 + Number(w) * 0.5, 20] }); s.flag(1)
    for (const w of [...all].reverse()) s.go({ [w]: [67, 20] }).go({ [w]: [71, 20] }).go({ [w]: onCeiling(76.6, 8, 1) }).go({ [w]: { x: 80, y: 20, near: 2 } }).go({ [w]: [84.6, 20] }).go({ [w]: [92.6 + Number(w) * 0.6, 20] }); s.flag(2)
    const flipTo = (up: boolean) => { if (s.skip < 0 && s.state.signals.g3!.on !== up) s.go({ 1: [96.6, 20] }).go({ 1: 'z' }) }
    flipTo(false); for (const w of rest) { flipTo(false); s.go({ [w]: [101 , 20] }) } void rest
    for (const w of rest) { flipTo(true); s.go({ [w]: onCeiling(105.5, 5) }); flipTo(false); s.go({ [w]: [109.5, 20] }); flipTo(true); s.go({ [w]: onCeiling(113.5, 5) }); flipTo(false); s.go({ [w]: [119, 20] }).go({ [w]: [122 + Number(w) * 0.5, 20] }) }
    s.go({ 2: 'end' }).go({ 1: { x: 100, y: 31, near: 1 } }).go({ 1: 'exit' }); s.exits()
  },
  boat: (s, three) => {
    s.local = true; const ashore = (x: number) => { s.steer((q) => Object.fromEntries(who(s).map((w) => { const p = s.at(w); return [w, p.x > x + 0.6 ? '' : q.balls.some((o) => !o.lost && o.x > p.x && o.x - p.x < 2.2) || !p.grounded ? 'RJ' : 'R'] })), () => who(s).every((w) => s.at(w).x > x && s.at(w).grounded), 20); for (const k of [...who(s)].reverse()) s.go({ [k]: [x + Number(k), 24] }) }, spots = three ? [-3, 0, 3] : [-2, 2], all = who(s), aboard = (x: number, w: number) => { for (const [i, k] of [...all].reverse().entries()) { void i; s.go({ [k]: { x: x + w / 2 + spots[Number(k) - 1]! * (w < 9 ? 0.8 : 1), y: 24, done: (_, p) => p.grounded && p.x > x + 0.6 } }) } }
    aboard(10, 8); sail(s, 'b0', spots.map((v) => v * 0.8), [27.5]); ashore(45); s.flag(0)
    aboard(53, 14); sail(s, 'b1', three ? [-2.6, 0.6, 3.4] : [-3, 3], [], 88); ashore(99); s.flag(1)
    aboard(107, 9); sail(s, 'b2', spots, []); ashore(120.6); s.exits()
  },
}
void together
