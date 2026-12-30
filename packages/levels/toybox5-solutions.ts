// Lời giải dùng để KIỂM THỬ các màn 101 đến 104. Không có trong bản phát hành.
import { handAngle, moverPos, type Barrier, type GameState } from '@trio/game-core'
import { who, type Solve } from './big-solutions.ts'
import { board, toss } from './rally-moves.ts'
import { spinTo } from './toybox4-solutions.ts'
import type { Script } from './walker.ts'

/** Quay phòng tới bước `step`, rồi chờ mọi người đứng vững. */
const turn = (s: Script, w: string, plate: string, off: [number, number], id: string, step: number) => { spinTo(s, w, plate, off, id, step); s.wait((q) => q.players.every((p) => p.grounded)) }
/** Đứng trước cửa rồi bấm xuống. */
const enter = (s: Script, w: string, id: string) => { if (s.skip >= 0) return; const b = s.map.barriers[id] as Extract<Barrier, { kind: 'warp' }>; s.go({ [w]: { x: b.x, y: b.y, near: 0.4 } }).press({ [w]: 'D' }, () => Math.abs(s.at(w).x - b.to.x) < 0.1 && Math.abs(s.at(w).y - b.to.y) < 0.1, 3).press({}, () => s.at(w).grounded) }
/** Bước lên kim khi nó xuống thấp, đứng yên tới khi nó lên cao rồi sang `to`. */
const lifted = (s: Script, w: string, id: string, x: number, top: number, to: [number, number]) => {
  if (s.skip >= 0) return
  const b = s.map.barriers[id] as Extract<Barrier, { kind: 'hand' }>, side = Math.sign(x - b.x)
  s.wait((q) => { const a = handAngle(b, q.movers[id]!.at) * side; return a > 0.7 && a < 0.85 }, 30)
  s.go({ [w]: { x, y: b.y + 1.5, near: 1.2, done: (q, p) => p.grounded && Math.abs(p.x - x) < 1.3 && p.y > b.y + 0.6 && p.y < b.y + 4.4 && handAngle(b, q.movers[id]!.at) * side > 0.15 && handAngle(b, q.movers[id]!.at) * side < 0.85 } })
  s.wait(() => s.at(w).y < top, 12).go({ [w]: to })
}

export const TOYBOX5_SOLUTIONS: Record<string, Solve> = {
  turnhouse: (s, three) => {
    s.local = true; const all = who(s), rest = all.slice(1); void three
    s.go(Object.fromEntries(rest.map((w) => [w, [15 + Number(w) * 1.2, 15]]))); turn(s, '1', 'k0', [4.4, 15], 'ga', 2); for (const w of [...rest].reverse()) s.go({ [w]: [28 + Number(w), 8] })
    turn(s, '2', 'k1', [31, 8], 'ga', 0); s.go({ 1: [17, 15] }); turn(s, '2', 'k1', [31, 8], 'ga', 2); s.go({ 1: [29, 8] }); for (const w of [...all].reverse()) s.go({ [w]: [35.5 + Number(w), 15] }); s.flag(0)
    for (const w of [...all].reverse()) s.go({ [w]: [41 + Number(w), 15] }); const n = three ? '3' : '2'; while (s.skip < 0 && s.state.movers.gb!.wait % 2 === 0) { const was = s.state.movers.gb!.wait; s.go({ [n]: { x: 46, y: 15, near: 0.3 } }).wait((q) => q.movers.gb!.wait > was && q.movers.gb!.at === 0) } for (const w of [...all].reverse()) s.go({ [w]: [55 + Number(w), 33] }); s.flag(1)
    s.go(Object.fromEntries(rest.map((w) => [w, [69 + Number(w) * 1.2, 33]]))); turn(s, '1', 'k3', [44.6, 33], 'gc', 2); for (const w of rest) s.go({ [w]: [81.2 + Number(w), 33] })
    turn(s, '1', 'k3', [44.6, 33], 'gc', 0); for (const w of [...rest].reverse()) s.go({ [w]: [95 + Number(w), 33] });
    s.go({ 1: [71, 33] }); turn(s, '2', 'k4', [103.6, 33], 'gc', 2); s.go({ 1: [83, 33] }); turn(s, '2', 'k4', [103.6, 33], 'gc', 0); s.go({ 1: [96.4, 33] })
    for (const w of [...all].reverse()) { s.go({ [w]: [99.6, 33] }); board(s, w, 'top', 5, (p) => p.y > 30 && p.x > 98); s.wait(() => s.at(w).x > 102 && s.at(w).y < 21, 20).go({ [w]: [110 + Number(w), 17] }) } s.exits()
  },
  fakedoor: (s, three) => {
    s.local = true; const all = who(s)
    s.go({ 1: [27, 15] }).mount('2', '1').go({ 2: [40, 12] }).go({ 2: [29, 12] }).go({ 2: [24, 15] }); for (const w of all) enter(s, w, 'a1')
    for (const w of [...all].reverse()) s.go({ [w]: [51.6 + Number(w) * 0.8, 15] }); s.flag(0); for (const w of [...all].reverse()) s.go({ [w]: [83.4 + Number(w) * 0.8, 15] }); s.flag(1)
    enter(s, '1', 'inP'); enter(s, '2', 'inQ'); if (three) enter(s, '3', 'inQ'); s.go({ 1: 'm2' }); for (const w of three ? ['3', '2'] : ['2']) enter(s, w, 'c2')
    s.go({ 2: 'u' }); enter(s, '1', 'outP'); for (const w of [...all].reverse()) s.go({ [w]: [101 + Number(w), 15] }); for (const w of [...all].reverse()) s.go({ [w]: [111.4, 15] }).go({ [w]: [118 + Number(w), 15] }); s.exits()
  },
  monster: (s, three) => {
    s.local = true; const all = who(s), run = (x: number, y: number) => s.go(Object.fromEntries(all.map((w) => [w, [x + (Number(w) - 1) * 0.8, y]])))
    for (const w of [...all].reverse()) s.go({ [w]: [28 + Number(w) * 0.8, 14] }); s.flag(0); run(46, 14); run(57, 14); run(71, 14); run(87, 14); s.go({ 1: [90.4, 14] }); toss(s, '1', '2', 'R', [98.6, 14]); s.go({ 2: 'u0' }).go(Object.fromEntries(all.filter((w) => w !== '2').map((w) => [w, [99 + Number(w), 14]]))); void three
    run(107.6, 14); run(112.8, 14); run(121, 14); run(126, 14); run(130, 12); run(150, 14); s.go({ 1: 'bar' }); s.exits()
  },
  clockwork: (s, three) => {
    s.local = true; const all = who(s), up = [...all].reverse(); void three
    for (const w of up) { s.go({ [w]: [21, 70] }); board(s, w, 'w1', 4, (p) => p.y > 67.4); s.wait(() => s.at(w).x > 25 && s.at(w).y < 62, 20).go({ [w]: [31.5 + Number(w), 60] }) } s.flag(0)
    for (const w of up) { s.go({ [w]: [34.6, 60] }); lifted(s, w, 'h1', 36.8, 51.4, [30 - Number(w), 50]) }
    for (const w of up) { s.go({ [w]: [17.6, 49] }); board(s, w, 'w2', 4, (p) => p.y > 48 && p.x > 9); s.wait(() => s.at(w).x > 11.5 && s.at(w).y < 41.5, 20).go({ [w]: [21 + Number(w), 40] }) } s.flag(1)
    s.go({ 1: 'p2' }).wait((q) => { const a = handAngle(s.map.barriers.h2 as never, q.movers.h2!.at); return a > -0.2 && a < -0.1 }).go({ 1: [22, 40] }); for (const w of up) if (w !== '1') s.go({ [w]: [55 + Number(w), 34] }); s.go({ 2: 'u2' }).go({ 1: [56, 34] }).go({ 2: [58, 34] }); s.flag(2)
    for (const w of up) { s.go({ [w]: [52.4, 34] }); lifted(s, w, 'h3', 49.2, 27, [56 + Number(w), 25]) }
    for (const w of up) { const lac = s.map.barriers.lac as Parameters<typeof moverPos>[0], x = (q: GameState) => moverPos(lac, q.movers.lac!.at).x; let last = 99; s.go({ [w]: [52.5, 25] }).wait((q) => { const now = x(q), out = now > last && now > 44; last = now; return out }).steer(() => ({ [w]: s.at(w).x > x(s.state) + 2.4 ? 'LJ' : '' }), () => s.at(w).grounded && s.at(w).x < 51, 4).wait((q) => x(q) < 31.5).go({ [w]: [18 + Number(w) * 1.6, 23] }) } s.flag(3)
    for (const w of up) { s.go({ [w]: [15.6, 23] }); lifted(s, w, 'h4', 13.8, 14.8, [28 + Number(w), 13]) } s.exits()
  },
}
