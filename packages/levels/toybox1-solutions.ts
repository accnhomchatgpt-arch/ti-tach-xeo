// Lời giải dùng để KIỂM THỬ các màn 85 đến 88. Không có trong bản phát hành.
import { deck, who, type Solve } from './big-solutions.ts'
import { still, together, toss } from './rally-moves.ts'
import type { Script } from './walker.ts'

/** Đi thang máy tự động. */
export const elevator = (s: Script, w: string, id: string, dx = 1) => { s.wait((q) => q.movers[id]!.at === 0).go({ [w]: deck(id, dx, 0.5)(s) }).wait((q) => q.movers[id]!.at === 1) }
export const launched = (s: Script, w: string, x: number, y: number, fly: string[], up: number) => s.go({ [w]: { x, y, done: (q) => fly.every((o) => q.players.find((p) => p.role === s.role(o))!.vy < -Math.sqrt(72 * up)) } })
/** Người đang bay tìm chỗ đáp. */
export const alight = (s: Script, ws: string[], x: number, y: number, gap = 0.9) => s.go(Object.fromEntries(ws.map((w, i) => [w, { x: x + i * gap, y, near: 1 }])))

export const TOYBOX1_SOLUTIONS: Record<string, Solve> = {
  bounce: (s, three) => {
    s.local = true; const all = who(s), fly = three ? ['2', '3'] : ['2']
    s.go(Object.fromEntries(fly.map((w, i) => [w, [14.4 + i * 1, 33]]))); s.go({ 1: [7.6, 27] }); still(s); s.go(Object.fromEntries(fly.map((w, i) => [w, [14.4 + i * 1, 33]]))); still(s); launched(s, '1', 12, 33, fly, 8.4); alight(s, fly, 23, 25); s.go({ 2: 'u0' }).go({ 2: [26, 25] }); elevator(s, '1', 'e0'); s.go({ 1: [24, 25] }).flag(0)
    for (const w of [...all].reverse()) s.go({ [w]: [34, 25] }).go({ [w]: [41, 27] }).go({ [w]: [49, 25] }).go({ [w]: [57, 23] }).go({ [w]: [63 + Number(w), 18] }); s.flag(1)
    s.go(Object.fromEntries(fly.map((w, i) => [w, [80.2 + i, 33]]))); still(s); launched(s, '1', 75.4, 33, fly, 13.4); alight(s, fly, 87.4, 20); s.go({ 2: 'u1' }).go({ 2: [89, 20] }); elevator(s, '1', 'e1'); s.exits()
  },
  piggyrun: (s, three) => {
    s.local = true; const all = who(s)
    for (const [role, x] of [['fire', 13], ['water', 26], ['acid', 39]] as const) {
      const lead = all.find((w) => s.role(w) === role), rest = all.filter((w) => w !== lead)
      if (!lead) { together(s, 15, x + 10.4); continue }
      for (const w of rest) { s.go({ [lead]: [x - 1, 15] }).mount(w, lead).press({ [lead]: 'R' }, () => s.at(lead).x > x + 8.6); s.press({ [lead]: 'DR', [w]: 'R' }, () => s.at(w).flung, 2).go({ [w]: [x + 11.6 - Number(w) * 0.4, 15] }) }
    }
    together(s, 15, 51); s.flag(0)
    s.go({ 1: [58.4, 15] }); toss(s, '1', '2', 'R', 'u0'); together(s, 15, 74); s.flag(1)
    s.go({ 1: [80.4, 15] }).mount('2', '1').go({ 2: [83.4, 12] }).go({ 1: [77, 15] }).go({ 2: [87.6, 12] }).press({ 2: 'L' }, (q) => q.crates[0]!.y > 12.5).go({ 2: [84.4, 12] }).go({ 1: [84, 12], ...(three && { 3: [85, 12] }) }); together(s, 12, 102, 118); s.flag(2)
    for (const w of all) s.go({ [w]: [126 - Number(w) * 0.9 - 1, 32] }); together(s, 32, 116)
    const ends = [70, 72.5, 75]; void ends
    s.steer((q) => { const xs = all.map((w) => s.at(w).x), last = Math.max(...xs); void q; return Object.fromEntries(all.map((w) => { const p = s.at(w); return [w, p.stuck > 0 ? '' : last - p.x > 1 ? '' : 'L' + (p.x < 94 && p.x > 90.5 ? 'J' : '')] })) }, () => all.every((w) => s.at(w).x < 77.6), 40); s.exits()
  },
  windmill: (s, three) => {
    s.local = true; const all = who(s), up = all.slice(1)
    s.go({ 1: 'p0' }); for (const w of up) s.go({ [w]: [22 + Number(w), 12] }); s.go({ 2: 'p1' }).go({ 1: [22, 12] }).go({ 2: [24.6, 12] }); s.flag(0)
    for (const w of [...all].reverse()) s.go({ [w]: [35.6, 12] }).timed((t) => t.go({ [w]: [60 + Number(w) * 0.8, 12] }), 260); s.flag(1)
    s.go(three ? { 1: 'p2', 2: 'p3', 3: [61, 12] } : { 1: 'p3', 2: [62, 12] }).wait((q) => q.barriers.wall1! >= 1, 40).wait((q) => q.balls[0]!.lost > 0 || q.balls[0]!.x > 106 || q.balls[0]!.x < 80, 20)
    for (const w of all) s.go({ [w]: [60 + Number(w), 12] }); for (const w of [...all].reverse()) s.go({ [w]: [73.6, 8] }).go({ [w]: [100 + Number(w) * 0.8, 12] }); s.go({ 1: 'p4' }); for (const w of up) s.go({ [w]: [120 + Number(w) * 0.6, 12] }); s.go({ 2: 'p5' }).go({ 1: [120.4, 12] }).flag(2)
    for (const w of all) s.go({ [w]: { x: 122 + Number(w), y: 32, near: 1.2 } }); const calm = () => s.wait((q) => q.signals.blow!.on).wait((q) => !q.signals.blow!.on); for (const w of all) { calm(); s.go({ [w]: [114.4, 32] }); calm(); s.go({ [w]: [105.4, 32] }); calm(); s.go({ [w]: [95.6, 32] }).go({ [w]: 'exit' }) } s.exits()
  },
  slingseat: (s, three) => {
    s.local = true; const all = who(s), fly = three ? ['2', '3'] : ['2']
    s.go(Object.fromEntries(fly.map((w, i) => [w, { x: 21.6 - i * 0.9, y: 35, near: 0.4, done: (_: unknown, p: { grounded: boolean; vx: number; x: number }) => p.grounded && Math.abs(p.vx) < 0.01 && Math.abs(p.x - 21.6 + i * 0.9) < 0.4 }]))); s.go({ 1: [7.6, 27] }); launched(s, '1', 12.6, 31.4, fly, 9); alight(s, fly, 28, 24)
    s.go({ 1: { x: 12.4, y: 35, done: (_, p) => p.grounded && Math.abs(p.vx) < 0.01 && Math.abs(p.x - 12.4) < 0.4 } }); launched(s, '2', 21.5, 31.4, ['1'], 12.5); s.go({ 1: { x: 6, y: 20, near: 2.5 } }).go({ 1: 'u0' }); s.go({ 1: [8, 27] })
    for (const w of three ? ['1', '2'] : ['1', '2']) { elevator(s, w, 'e0'); s.go({ [w]: [28 + Number(w), 24] }) } s.go(Object.fromEntries(all.map((w) => [w, [36.3 + Number(w) * 0.7, 24]]))).flag(0)
    s.go(Object.fromEntries(fly.map((w, i) => [w, { x: 49.8 - i * 0.9, y: 26, done: (_: unknown, p: { grounded: boolean; vx: number; x: number }) => p.grounded && Math.abs(p.vx) < 0.01 && Math.abs(p.x - 49.8 + i * 0.9) < 0.4 }]))); s.go({ 1: [34.8, 19] }); launched(s, '1', 40.4, 22.4, fly, 6); alight(s, fly, 58, 19); s.go({ 2: 'u1' }).go({ 1: [58, 19] }); s.go(Object.fromEntries(all.map((w) => [w, [59.6 + Number(w) * 0.8, 19]]))).flag(1)
    s.go(Object.fromEntries(fly.map((w, i) => [w, { x: 83.8 - i * 0.9, y: 35, done: (_: unknown, p: { grounded: boolean; vx: number; x: number }) => p.grounded && Math.abs(p.vx) < 0.01 && Math.abs(p.x - 83.8 + i * 0.9) < 0.4 }]))); s.go({ 1: [67.4, 19] }); launched(s, '1', 72.4, 31.4, fly, 18); alight(s, fly, 91, 15); s.go({ 2: 'u2' }).go({ 2: [91, 15] }); elevator(s, '1', 'e1'); s.exits()
  },
}
