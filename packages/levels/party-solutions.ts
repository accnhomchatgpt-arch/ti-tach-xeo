// Lời giải dùng để KIỂM THỬ các màn vận động. Không có trong bản phát hành.
import { moverPos, type GameState } from '@trio/game-core'
import { deck, hop, who, type Solve, type Spot2 } from './big-solutions.ts'
import type { Script } from './walker.ts'

/** `by` ném `w` đang đứng trên đầu mình về phía `dir`, rồi `w` tự lái tới chỗ `to`. */
const toss = (s: Script, by: string, w: string, dir: 'L' | 'R', to: [number, number] | string) => s.mount(w, by).press({ [by]: `D${dir}`, [w]: dir }, () => s.at(w).flung, 2).go({ [w]: to })

type Stop = [number, number] | string
/** Cả đội nắm tay đi qua dãy chỗ đứng và vòng bám (viết bằng tên). Người đi đầu là người ở gần cuối dãy hơn; máy tự xếp lượt cho tay luôn đủ dài. */
export function train(s: Script, stops: Stop[]) {
  if (s.skip >= 0) return
  const at = stops.map((q) => { if (typeof q !== 'string') return q; const b = s.map.barriers[q] as { x: number; y: number }; return [b.x, b.y + 1.4] as Spot2 }), n = s.team.length, L = s.map.rope! - 0.1
  const fits = (i: number, j: number) => Math.hypot(at[i]![0] - at[j]![0], at[i]![1] - at[j]![1]) <= L
  const start = who(s).map((w) => { const p = s.at(w); return at.reduce((b, [x, y], i) => (Math.hypot(x - p.x, y - p.y) < Math.hypot(at[b]![0] - p.x, at[b]![1] - p.y) ? i : b), 0) }), last = stops.length - 1
  const queue: { at: number[]; from: number; move: [number, number] }[] = [{ at: start, from: -1, move: [0, 0] }], seen = new Set([start.join()])
  for (let k = 0; k < queue.length; k++) {
    const now = queue[k]!.at
    if (now.every((v) => v > last - n && at[v]) && new Set(now).size === n) {
      const moves: [number, number][] = []; for (let q = k; queue[q]!.from >= 0; q = queue[q]!.from) moves.unshift(queue[q]!.move)
      for (const [i, to] of moves) { const w = String(i + 1), stop = stops[to]!, [x, y] = at[to]!; s.brace(...who(s).filter((o) => o !== w && s.at(o).grounded)).go({ [w]: typeof stop === 'string' ? { x, y, done: (_, p) => p.grip === stop } : { x, y, near: 0.3 } }) }
      return
    }
    // Ưu tiên người đi sau cùng bước trước, để không ai phải bám vòng lâu.
    for (const i of now.map((_, j) => j).sort((a, b) => now[a]! - now[b]!)) { const next = [...now]; next[i]!++; if (next[i]! > last || seen.has(next.join()) || (i && !fits(next[i - 1]!, next[i]!)) || (i + 1 < n && !fits(next[i]!, next[i + 1]!))) continue; seen.add(next.join()); queue.push({ at: next, from: k, move: [i, next[i]!] }) }
  }
  throw new Error(`tay quá ngắn cho đoạn ${JSON.stringify(stops)}; từ ${start}`)
}

/** Đứng lên ghế đu, tính theo chỗ ghế đang thật sự ở. */
const seated = (s: Script, id: string) => { const b = s.map.barriers[id] as Parameters<typeof moverPos>[0], at = (q: GameState) => { const p = moverPos(b, q.movers[id]!.at); return { x: p.x + b.w / 2, y: p.y } }; return { ...at(s.state), done: (q: GameState, p: { x: number; y: number; grounded: boolean }) => { const t = at(q); return p.grounded && Math.abs(p.y - t.y) < 0.05 && Math.abs(p.x - t.x) < b.w / 2 } } }
/** Bước lên một buồng của bánh xe quay khi có buồng nào đang ở chỗ thuận. */
const cabin = (s: Script, w: string, id: string, n: number, when: (p: { x: number; y: number }) => boolean) => {
  if (s.skip >= 0) return
  const at = (q: GameState, k: number) => { const b = s.map.barriers[id + k] as Parameters<typeof moverPos>[0]; const p = moverPos(b, q.movers[id + k]!.at); return { x: p.x + b.w / 2, y: p.y } }
  let k = -1; s.wait((q) => (k = Array.from({ length: n }, (_, i) => i).findIndex((i) => when(at(q, i)))) >= 0)
  s.go({ [w]: { ...at(s.state, k), done: (q, p) => { const t = at(q, k); return p.grounded && Math.abs(p.y - t.y) < 0.05 && Math.abs(p.x - t.x) < 1 && !p.jumpHeld } } })
}

export const PARTY_SOLUTIONS: Record<string, Solve> = {
  springs: (s, three) => {
    s.local = true; const all = who(s)
    s.go({ 1: [18.5, 31] }); toss(s, '1', '2', 'R', 'pop1'); s.go({ 1: [22, 26] }); if (three) s.go({ 3: [21, 26] })
    for (const w of all) s.go({ [w]: [50 + Number(w), 30] }); s.flag(0)
    const L = all.at(-1)!
    s.go({ 1: 'pumpA' }); if (three) s.go({ 2: 'pumpB' }); s.go({ [L]: 'pump2' }); for (const w of all) if (w !== L) s.go({ [w]: [79 + Number(w), 16] })
    s.go({ [L]: [83, 16] }).flag(1)
    for (const w of all) s.go({ [w]: [62 + Number(w), 16] }); for (const w of all) s.go({ [w]: [32 + Number(w) * 1.5, 16] })
    s.go({ 1: [31.5, 16] }); toss(s, '1', '2', 'L', 'pop3'); s.go({ 1: [26, 11] }); if (three) s.go({ 3: [25.5, 11] })
    s.exits()
  },
  avalanche: (s, three) => {
    s.local = true; const all = who(s)
    for (const w of all) s.go({ [w]: [33 + Number(w), 16] })
    s.go({ 1: [37, 16], 2: [36.2, 16] }).press({ 1: 'R', 2: 'R' }, (q) => q.crates[0]!.x > 48.4)
    for (const w of all) if (s.role(w) === 'water') s.go({ [w]: [54.8, 13] }).go({ [w]: [80, 16.3] }).go({ [w]: [95.4 - Number(w), 13] }); else s.go({ [w]: [54.8, 13] }).go({ [w]: { x: 60.5, y: 13, near: 1 } }).go({ [w]: { x: 66.5, y: 12, near: 1 } }).go({ [w]: [72.5, 11] }).go({ [w]: [84.5, 12] }).go({ [w]: [95.4 - Number(w), 13] }); s.flag(0)
    for (const w of all) s.go({ [w]: [116.5 - Number(w), 32] }); s.flag(1)
        const legs = (...xs: number[]) => { for (const x of xs) s.go(Object.fromEntries(all.map((w) => [w, { x: x + (Number(w) - 1) * 0.9, y: 32, near: 1.2 }]))) }
    legs(96, 82, 76); s.go({ 1: 'ga', 2: 'gb', ...(three && { 3: { x: 59.5, y: 32, near: 1 } }) })
    s.go({ 1: [57.5, 32], ...(three && { 3: [54.5, 32] }) }).go({ 2: [56, 32] }).flag(2)
    legs(39, 26.4, 19.5); s.exits()
  },
  handhold: (s) => {
    s.local = true; const all = who(s), row = (y: number, ...xs: number[]): Stop[] => xs.map((x) => [x, y]), rings = (id: string, n: number) => Array.from({ length: n }, (_, i) => id + i)
    train(s, [...row(14, 4.5, 6, 7.5, 9.5, 11, 12.9, 15.9, 17.6, 19.8), ...rings('r', 3), ...row(14, 30.2, 31.8, 33.2, 34.8, 36, 37.2)]); s.brace().flag(0)
    train(s, [...row(14, 34.8, 36, 37.2, 39, 41, 43, 44.9), ...rings('s', 4), ...row(14, 58.2, 60, 62, 64, 65.6), ...rings('u', 4), ...row(8, 76.2, 78.6, 80.4, 82, 84, 86, 87.2)])
    s.brace().press(Object.fromEntries(all.map((w) => [w, 'R'])), () => all.every((w) => s.at(w).y > 30.9), 8).go(Object.fromEntries(all.map((w) => [w, { x: 88, y: 31, near: 1.6 }]))).flag(1)
    train(s, [...row(31, 91, 89.5, 88, 86.5, 85, 83.4, 81.8, 80.2, 79.4)]); s.brace().press(Object.fromEntries(all.map((w) => [w, 'L'])), () => all.every((w) => s.at(w).y > 34.9), 8)
    s.press(Object.fromEntries(all.map((w) => [w, 'LJ'])), () => all.every((w) => s.at(w).y < 31.1 && s.at(w).grounded), 12)
    train(s, [...row(31, 75, 73.4, 72, 70.2, 68.2), ...rings('t', 4), ...row(31, 54.8, 53.4, 52)]); s.brace().flag(2)
    s.timed((t) => { t.press({}, (q) => q.movers.seat!.at > 0.96).go(Object.fromEntries(all.map((w) => [w, deck('seat', Number(w), 0.8)(t)]))).press({}, (q) => q.movers.seat!.at < 0.04).go(Object.fromEntries(all.map((w) => [w, { x: 34 + Number(w), y: 31, near: 1 }]))) }, 300)
    train(s, [...row(31, 37, 36, 35, 33.4, 31.2), ...rings('v', 6), ...row(31, 11.8, 10, 8.5, 7, 5.5, 4, 3)])
    for (let n = 0; n < 3 && !s.won; n++) for (const w of all) if (!s.won && !s.at(w).atExit) try { hop(s, [w, s.map.exits.find((e) => e.role === s.role(w))!.x, 31]) } catch { /* thử người khác trước */ }
  },
  funfair: (s) => {
    s.local = true; const all = who(s), L = all.at(-1)!
    s.go({ 1: 'crank1' }); for (const w of all) if (w !== '1') { s.go({ [w]: [14.4, 31] }); cabin(s, w, 'cab', 4, (p) => p.y > 29.5 && p.x < 20.5); s.wait(() => s.at(w).y < 23.6 && s.at(w).x > 23.5).go({ [w]: [29 + Number(w), 24] }) }
    s.go({ [L]: 'crank2' }); cabin(s, '1', 'cab', 4, (p) => p.y > 29.5 && p.x < 20.5); s.wait(() => s.at('1').y < 23.6 && s.at('1').x > 23.5).go({ 1: [29.5, 24] }).go(Object.fromEntries(all.map((w) => [w, [36.8 + Number(w), 31]]))).flag(0)
    const fly = all.filter((w) => w !== '1'); s.go({ 1: [42, 31] }); for (const w of fly) s.go({ [w]: { x: 49.8, y: 31, done: (_, p) => p.grounded && Math.abs(p.vx) < 0.01 && p.x > 49 && p.x < 51 && p.y > 30.2 } })
    s.go({ 1: { x: 44, y: 29, done: (q) => fly.every((w) => q.players.find((p) => p.role === s.role(w))!.flung) } }).go(Object.fromEntries(fly.map((w) => [w, { x: 57 + Number(w) * 0.4, y: 23, near: 0.6 }]))).go({ 2: 'pop1' }).go({ 1: [57, 23] }).go(Object.fromEntries(all.map((w) => [w, [59.5 + Number(w), 23]]))).flag(1)
    for (const w of all) { cabin(s, w, 'big', 5, (p) => p.x < 70.5 && p.y > 22.5 && p.y < 25.5); s.wait(() => s.at(w).y < 15).go({ [w]: [57 + Number(w), 15] }) } s.flag(2)
    s.go({ 1: [49.6, 15] }).go({ 1: [51, 15] })
    s.timed((t) => { t.mount('2', '1').press({}, (q) => q.movers.seat!.at > 0.8 && q.movers.seat!.dir > 0).press({ 1: 'DL', 2: 'L' }, () => t.at('2').flung, 2).go({ 2: seated(t, 'seat') }).press({}, (q) => q.movers.seat!.at < 0.05).go({ 2: 'pop2' }) }, 160)
    for (const w of all) if (w !== '2') s.go({ [w]: { x: 49, y: 15, done: (_, p) => p.flung } }).go({ [w]: [35, 15] })
    s.go({ 1: [23.5, 15] }); s.exits()
  },
  liars: (s) => {
    s.local = true; const all = who(s), legs = (y: number, ...xs: number[]) => { for (const x of xs) s.go(Object.fromEntries(all.map((w) => [w, { x: x + (Number(w) - 1) * 0.9, y, near: 1.2 }]))) }
    for (const w of all) (s.at(w).y < 11 ? s.go({ [w]: [11, 10] }) : s).go({ [w]: [14, 16] }).go({ [w]: [29 + Number(w), 16] })
    s.go({ 1: [37.3, 15] }); toss(s, '1', '2', 'R', 'pop1'); for (const w of all) if (w !== '2') s.go({ [w]: [43 + Number(w), 10] }); s.go({ 2: [46, 10] }).flag(0)
    // Ai lỡ rơi lại xuống hầm thì bạn giẫm nút bật bệ cho lên.
    if (s.skip < 0) for (const w of all) if (s.at(w).y > 11) s.go({ [all.find((o) => s.at(o).y < 11)!]: 'pop1' }).go({ [w]: [40, 10] })
    s.go({ 1: 'pu' }).go({ 2: 'pd' }); if (all.length > 2) s.go({ 3: [76, 10] }); s.go(Object.fromEntries(all.map((w) => [w, w === '2' ? [72.5, 10] : [79 + Number(w), 10]]))).go({ 2: [81, 10] }).flag(1)
    s.go({ 1: { x: 106, y: 10, done: (q) => q.signals.trap2!.on } }); for (const w of all) s.go({ [w]: { x: 103 + Number(w), y: 31, near: 0.3 } }); s.flag(2)
    legs(31, 89); legs(29, 79.6); legs(26, 71.6); legs(31, 66, 52); legs(31, 38, 27.5); s.go({ 1: [23.5, 31] }); toss(s, '1', '2', 'L', 'pop2'); for (const w of all) if (w !== '2') s.go({ [w]: [14, 26] }); s.exits()
  },
}
