// Lời giải dùng để KIỂM THỬ mười màn 35 đến 44. Không có trong bản phát hành.
import type { GameState } from '@trio/game-core'
import { caravan, deck, hop, who, type Solve, type Spot2 } from './big-solutions.ts'
import type { Script } from './walker.ts'

/** Đón nền chạy qua lại `id`, đứng yên tới khi nó tới đầu `end`, rồi bước ra. */
const ferry = (s: Script, w: string, id: string, end: 0 | 1, to: [number, number], dx = 1.5) => { if (s.skip < 0) s.wait((q) => Math.abs(q.movers[id]!.at - (1 - end)) < 0.02).go({ [w]: deck(id, dx, 0.7)(s) }).wait((q) => Math.abs(q.movers[id]!.at - end) < 0.02).go({ [w]: to }) }
const shove = (s: Script, w: string, dir: 'L' | 'R', until: (q: GameState) => boolean) => s.press({ [w]: dir }, until, 14)
/** Đi tới chỗ (x, y) mà không làm hộp thứ n nhúc nhích: phải nhảy qua nó. */
const past = (s: Script, w: string, x: number, y: number, n = 0) => { if (s.skip >= 0) return; const c = s.state.crates[n]!, x0 = c.x; s.go({ [w]: { x, y, done: (q, p) => p.grounded && Math.abs(p.vx) < 0.01 && Math.abs(p.x - x) < 0.35 && Math.abs(p.y - y) < 0.05 && Math.abs(q.crates[n]!.x - x0) < 0.02 } }) }
/** Nhảy lên đầu bạn đang đứng trên nền trôi. */
const climb = (s: Script, top: string, base: string) => { const r = s.role(base), b = s.at(base); s.go({ [top]: { x: b.x, y: b.y - 1.4, done: (q, p) => { const o = q.players.find((k) => k.role === r)!; return p.grounded && Math.abs(p.y - o.y + 1.4) < 0.02 && Math.abs(p.x - o.x) < 0.45 } } }) }
/** Đi qua sảnh sách, chỉ giẫm đúng quyển `id`; tới gần quyển khác thì nhảy qua. */
const book = (s: Script, w: string, id: string, done: (q: GameState) => boolean) => {
  const goal = s.skip < 0 ? s.map.sensors[id]!.x : 0, rest = Object.entries(s.map.sensors).filter(([k]) => /^b\d$/.test(k) && k !== id).map(([, q]) => q.x); let up = 0
  s.steer(() => { const p = s.at(w), dir = Math.sign(goal - p.x); if (up) up--; else if (p.grounded && rest.some((x) => (x - p.x) * dir > 0.9 && (x - p.x) * dir < 1.5)) up = 24; return { [w]: `${Math.abs(goal - p.x) < 0.3 ? '' : dir > 0 ? 'R' : 'L'}${up ? 'J' : ''}` } }, done, 8)
  s.wait(() => s.at(w).grounded)
}

/** Ở mép hố bên phải `edge` (cả đội tới từ bên trái): người đầu giữ nút tắt tia (đội ba người), người giữa ghì, người cuối treo xuống gạt cần. */
const plunge = (s: Script, edge: number, y: number, id: string, three: boolean) => {
  const L = three ? '3' : '2'
  if (three) hop(s, ['3', edge - 5, y], ['2', edge - 4, y], ['1', edge - 3.6, y], ['3', edge - 2.4, y], ['2', edge - 0.6, y], ['3', edge - 1.4, y]); else hop(s, ['1', edge - 2.8, y], ['2', edge - 1.4, y], ['1', edge - 0.6, y])
  s.brace(...who(s).filter((w) => w !== L)).go({ [L]: id })
}
/** Người treo leo dây lên lại. */
const haul = (s: Script, y: number, L: string) => { s.press(Object.fromEntries(who(s).map((w) => [w, w === L ? 'J' : 'D'])), () => s.at(L).grounded && s.at(L).y < y + 0.1); s.brace() }
const line = (y: number, ...xs: number[]): Spot2[] => xs.map((x) => [x, y])
/** Ba (hai) chỗ cuối của dãy, người thứ nhất đứng xa nhất nếu `lead`. */
const tail = (n: number, three: boolean, lead = true) => { const o = three ? [n - 1, n - 2, n - 3] : [n - 1, n - 2]; return lead ? o : o.reverse() }

export const QUEST_SOLUTIONS: Record<string, Solve> = {
  station: (s, three) => {
    s.local = true
    if (three) s.go({ 1: 'w1', 3: 'post' }); else s.go({ 1: 'g1' })
    s.go({ 2: [36, 33] }).go({ 2: 'g2' })
    if (three) s.go({ 1: [6, 15] }); else s.go({ 1: [6, 15] }).go({ 1: 'g1' })
    s.go({ 1: [35, 15] }).go({ 1: [58, 15] }).go({ 2: [45, 33] }).go({ 2: 'g2' }).go({ 2: [58, 33] })
    s.go({ 1: 'pT', 2: 'pB' }).wait((q) => q.signals.drop!.on).go({ 1: [65.6, 15] })
    shove(s, '1', 'R', (q) => q.crates[0]!.y > 32.9); past(s, '1', 70, 33); past(s, '2', 69, 33); if (three) s.go({ 3: [58, 33] }).go({ 3: [68, 33] }); s.flag(0)
    shove(s, '1', 'R', (q) => q.held.yel!.includes('crate'))
    for (const w of who(s)) { s.go({ [w]: [88.6, 33] }); ferry(s, w, 'lift', 1, [88.5 - Number(w), 15]) }
    s.exits()
  },
  skygarden: (s, three) => {
    s.local = true
    if (three) s.go({ 1: [38, 52] }).go({ 2: [42.5, 52], 3: [44, 52] }).mount('2', '1').go({ 3: [39.6, 51.6] }).mount('3', '2').go({ 3: 'kite' })
    else s.go({ 1: [30.4, 50] }).mount('2', '1').go({ 2: 'kite' })
    s.wait((q) => q.signals.vine!.on)
    for (const w of who(s)) s.go({ [w]: [20.5 - Number(w) * 1.5, 33] })
    const over = (gone: number) => s.wait((q) => q.movers.cloud!.at === gone)
    const L = three ? '3' : '2'
    s.go({ [L]: [24, 33] }).go({ [L]: deck('cloud', 2, 1)(s) }).go({ 1: 'gL1', ...(three && { 2: 'gL2' }) }); over(1); s.go({ [L]: 'gR1' })
    if (three) { s.go({ 2: [24, 33] }).go({ 1: [6, 33] }); over(0); s.go({ 2: deck('cloud', 2, 1)(s) }).go({ 1: 'gL1' }); over(1); s.go({ 2: [50, 33] }) }
    s.go({ [L]: [52, 33] }).go({ 1: [24, 33] }); over(0); s.go({ 1: deck('cloud', 2, 1)(s) }).go({ [L]: 'gR1', ...(three && { 2: 'gR2' }) }); over(1)
    for (const w of who(s)) s.go({ [w]: [54 + Number(w), 33] }); s.flag(0)
    for (const w of who(s)) s.go({ [w]: [50 - Number(w), 15] })
    if (three) s.go({ 3: 'gTop' })
    s.timed((t) => {
      t.wait((q) => q.movers.cloud2!.at < 0.02).go({ 1: deck('cloud2', 2, 0.8)(t) }).go({ 2: deck('cloud2', 3, 0.8)(t) }); climb(t, '2', '1'); t.wait((q) => q.movers.cloud2!.at > 0.98).go({ 2: 'bell' })
    }, 400)
    s.wait((q) => q.signals.rainbow!.on && q.barriers.rainbow === 1); if (three) s.go({ 3: [47, 15] }); s.exits()
  },
  lumen: (s, three) => {
    s.local = true
    const L = three ? '3' : '2'
    s.go({ 1: 'rem1' }); past(s, L, 42, 33); if (three) past(s, '2', 43, 33)
    shove(s, L, 'L', (q) => q.crates[0]!.x < 20.51); s.go({ [L]: [46, 33] }).go({ [L]: 'gm' })
    if (three) s.go({ 2: 'rem2' })
    s.go({ [L]: 'hold' }).go({ 1: [43.8, 15] }).go({ 1: 'rem3' }).wait((q) => q.signals.done!.on)
    s.go({ [L]: [87, 33] }); if (three) s.go({ 2: [88, 33] }); s.go({ 1: [30, 15] }).go({ 1: [4.6, 15] }).go({ 1: [15, 33] }).go({ 1: [30, 33] }).go({ 1: [60, 33] }).go({ 1: [86.5, 33] }).flag(0)
    for (const w of who(s)) s.go({ [w]: [90 - Number(w), 15] }); s.exits()
  },
  codex: (s, three) => {
    s.local = true
    const word = (r: string, p: string, done: string, c: string[]) => { book(s, r, c[0]!, (q) => q.signals[`${p}1`]!.on); book(s, r, c[1]!, (q) => q.signals[`${p}2`]!.on); book(s, r, c[2]!, (q) => q.signals[done]!.on) }
    s.go({ 1: 'lampW' }); if (three) s.go({ 2: 'switch' }); const L = three ? '3' : '2'
    word(L, 'x', 'doorE', three ? ['b5', 'b2', 'b1'] : ['b3', 'b1', 'b2'])
    if (three) s.go({ 2: 'lampE' }); else s.go({ 2: 'lampE' }).go({ 1: [39.7, 33] })
    word(three ? '3' : '1', 'y', 'up', three ? ['b3', 'b4', 'b2'] : ['b4', 'b5', 'b1'])
    for (const w of who(s)) s.go({ [w]: [54 + Number(w), 33] }); s.flag(0)
    for (const w of who(s)) s.go({ [w]: [36 + Number(w), 15] })
    if (three) s.go({ 3: 'shM' })
    s.go({ 1: [27, 15] }); ferry(s, '1', 'shelfL', 1, [10.4, 15], 2); s.patience = 8; s.go({ 1: 'shL' }).go({ 2: [68.6, 15] }); ferry(s, '2', 'shelfR', 1, [85.6, 15], 2); s.go({ 2: 'shR' }); s.patience = 0
    s.wait((q) => q.signals.down!.on)
    // Nhảy xuống khoảng trống cho nhanh: rơi về hai phòng đọc rồi ra nắp hầm.
    s.patience = 8; s.go({ 1: [10.4, 15] }).go({ 1: [30, 33] }).go({ 2: [85.6, 15] }).go({ 2: [66, 33] }); s.patience = 0; if (three) s.go({ 3: [36, 15] })
    for (const w of who(s)) s.go({ [w]: [59.5, 33] }).go({ [w]: [58, 51] }); s.exits()
  },
  mine: (s, three) => {
    s.local = true; const all = who(s), R = (k: string) => Object.fromEntries(all.map((w) => [w, k])), L = three ? '3' : '2', whole = (id: string) => s.wait((q) => Object.entries(q.movers).every(([k, m]) => !k.startsWith(id) || !m.wait))
    const a = line(15, 7, 9, 11, 13, 14.2, 15.4); caravan(s, a, tail(6, three)); plunge(s, 21, 15, 'lv1', three); haul(s, 15, L)
    const b = line(15, 17.4, 19.6, 20.4, 23.5, 26, 28.5, 31.6, 34, 35.4, 36.3, 37.2); caravan(s, b, tail(11, three)); whole('old')
    s.press(R('R'), () => all.every((w) => s.at(w).x > 50.6), 6).press({}, () => all.every((w) => Math.abs(s.at(w).vx) < 0.01 && s.at(w).grounded)); s.flag(0)
    // Hai người cùng đẩy goòng, người thứ ba theo sau rồi đứng lại giữ nút cho cửa chắn mở.
    s.steer((q) => ({ 1: 'R', 2: 'R', ...(three && { 3: q.crates[0]!.x < 71.9 && s.at('3').x > 68.9 ? '' : 'R' }) }), (q) => q.crates[0]!.x > 82.49, 40)
    s.press({}, () => all.every((w) => Math.abs(s.at(w).vx) < 0.01))
    const c: Spot2[] = [...line(15, 78, 79.4, 81), [82.5, 14], ...line(15, 84.2, 85, 86.2, 87.4)]; caravan(s, c, tail(8, three)); plunge(s, 93, 15, 'lv2', three)
    s.brace().press(R('R'), () => all.every((w) => s.at(w).y > 32.9), 10)
    if (!three) s.go({ 2: [98.6, 33] })
    const e = line(33, 101, 99.8, 98.5, 97, 95.5, 94, 92.6, 91.4, 90.2); caravan(s, e, tail(9, three)); s.flag(1)
    const f = line(33, 95.4, 94, 92.6, 91.4, 90.2, 89, 87.4, 85.7, 84, 82.4, 80.7, 79, 77.4); caravan(s, f, three ? [12, 10, 8] : [10, 8]); s.wait((q) => q.signals.door2!.on); s.patience = 8
    const g = line(33, 85.7, 84, 82.4, 80.7, 79, 77.4, 75.7, 74, 72.4, 70.7, 69, 67.3, 65.8, 64.7, 62.3, 60.8, 58.4, 56.8, 55.4, 54.4, 53.6, 52.8); caravan(s, g, tail(22, three)); s.patience = 0; whole('rot')
    s.press(R('L'), () => all.every((w) => s.at(w).x < 39.4), 6).press({}, () => all.every((w) => Math.abs(s.at(w).vx) < 0.01 && s.at(w).grounded)); s.patience = 8
    const h: Spot2[] = [...line(33, 39.4, 38, 36.6, 35.2, 33.6, 31.7, 29.3, 27.6, 25.6, 24), [22, 31], [20.6, 31], ...line(33, 18.6, 17, 15.4, 14, 12.6, 11.2, 10, 8, 6)], n = h.length - 1, x = { fire: n, water: n - 1, acid: n - 2 }
    caravan(s, h, s.team.map((r) => x[r]))
  },
  dam: (s) => {
    s.local = true
    const at = (r: string) => String(s.team.indexOf(r as never) + 1), F = at('fire'), W = at('water'), A = at('acid'), has = (r: string) => s.team.includes(r as never)
    const down = (w: string) => s.go({ [w]: [3.5, 33] }).go({ [w]: [8, 51] }), last = (w: string) => s.go({ [w]: [40, 51] }).go({ [w]: 'vT' })
    const lead = has('fire') ? F : W, mate = has('acid') ? A : W
    if (lead === W) s.go({ [mate]: 'v0' }).go({ [W]: [40, 15] }); else s.go({ [F]: [40, 15] }).go({ [has('water') ? W : A]: 'v0' })
    s.go({ [lead]: [54, 33] }).go({ [lead]: [23, 33] })
    if (!has('acid')) { down(lead); last(lead) } else {
      const rest = who(s).filter((w) => w !== lead)
      s.go({ [lead]: 'vF' }); for (const w of rest) s.go({ [w]: [40 + Number(w), 15] }).go({ [w]: [50 + Number(w), 33] })
      s.go({ [lead]: 'vW' }); for (const w of rest) s.go({ [w]: [17 - Number(w), 33] }); down(A); last(A)
    }
    for (const w of who(s)) { if (s.skip < 0 && s.at(w).x > 36 && s.at(w).y > 50) continue; if (s.skip < 0 && s.at(w).y < 20) s.go({ [w]: [40, 15] }).go({ [w]: [54, 33] }).go({ [w]: [23, 33] }); down(w); s.go({ [w]: [40, 51] }) }
    for (const w of who(s)) s.go({ [w]: [51 + Number(w), 51] }); s.flag(0)
    if (has('acid')) s.go({ [A]: 'k.acid' })
    for (const r of ['fire', 'water']) if (has(r)) { const w = at(r); s.go({ [w]: [72, 51] }); if (s.skip < 0) s.wait((q) => q.movers.lift!.at < 0.01).go({ [w]: deck('lift', 1, 0.7)(s) }); if (r === 'water' && s.skip < 0) s.wait((q) => q.movers.lift!.at > 0.42 && q.movers.lift!.dir > 0); else s.wait((q) => q.movers.lift!.at > 0.99); s.go({ [w]: `k.${r}` }) }
    s.wait((q) => q.signals.out!.on); for (const w of who(s)) s.go({ [w]: [80, 51] }); s.exits()
  },
  clock: (s, three) => {
    s.local = true; const L = three ? '3' : '2', all = who(s)
    for (const w of all) s.go({ [w]: [6.6, 69] }).go({ [w]: [9.8 - Number(w), 49] })
    s.go({ [L]: [10.4, 49] }).go({ 1: 'ph1', ...(three && { 2: 'ph2' }) }).wait((q) => q.movers.bob!.at === 0).go({ [L]: deck('bob', 2.5, 1)(s) }).go({ 1: [4, 49] }).go({ [L]: [39.6, 49] }).go({ [L]: 'ta' })
    for (const w of all) if (w !== L) s.go({ [w]: [3.4, 69] }).go({ [w]: [38, 69] }).go({ [w]: [41.4, 49] })
    for (const w of all) s.go({ [w]: [42 - Number(w), 33] }); s.flag(0); s.patience = 8
    if (three) s.go({ 3: 'cG' }); s.go({ 2: 'cP' }).go({ 1: [24, 33] }).go({ 1: 'cT' }).wait((q) => q.signals.chime!.on)
    for (const w of [1, 2, 3].slice(0, all.length)) s.go({ [w]: [23, 33] }).go({ [w]: [25.6 + w, 15] }); s.flag(1); s.patience = 0
    s.go({ 1: 'kD', ...(three && { 3: 'wind' }) }).go({ 2: 'kN' }).wait((q) => q.signals.noon!.on)
    s.go(Object.fromEntries(all.map((w) => [w, [48 + Number(w), 15]])))
    const steps = [24, 33, 42, 51, 60, 69]; s.patience = 6
    for (const y of steps) s.go(Object.fromEntries(all.map((w) => [w, { x: (y - 24) % 18 ? 48.5 : 59.5, y, done: (_, p) => p.grounded && Math.abs(p.y - y) < 0.05 }])))
    s.patience = 0; s.exits()
  },
  counterweight: (s, three) => {
    s.local = true; const L = three ? '3' : '2', rest = who(s).filter((w) => w !== L), press = { 1: 'dia1', ...(three && { 2: 'dia2' }) }, up = (q: GameState) => q.movers.lift1!.at === 1
    past(s, L, 27, 33); s.go({ [L]: deck('lift1', 1.5, 0.6)(s) }).go(press).wait(up).go({ [L]: [26, 15] })
    for (const w of rest) s.go({ [w]: [16 + Number(w), 33] }); s.wait((q) => q.movers.lift1!.at === 0); shove(s, '1', 'R', (q) => q.crates[0]!.x > 29.2)
    s.go(press).wait(up); shove(s, L, 'R', (q) => q.held.chot!.includes('crate')); s.press({}, (q) => Math.abs(q.movers.see!.at - 0.5) < 0.01)
    s.go({ [L]: [40.6, 15] }).go({ [L]: [63.4, 15] }); past(s, L, 81.6, 15, 1); s.patience = 8; s.go({ [L]: 'lvM' }).go({ [L]: [84.4, 15] }); s.patience = 0; past(s, L, 70, 15, 1)
    for (const w of rest) s.go({ [w]: [4.6, 33] }).go({ [w]: [6, 15] }).go({ [w]: [26.6, 15] }).go({ [w]: [32.4, 15] }).go({ [w]: [40.6, 15] }).go({ [w]: [67 + Number(w), 15] }); s.flag(0)
    s.press({ 1: 'R', 2: 'R' }, (q) => q.held.y2!.includes('crate'), 20)
    for (const w of who(s)) s.go({ [w]: [66.4, 15] }).go({ [w]: [64.5 + Number(w) * 0.5, 33] })
    if (three) { s.go({ 3: [67.4, 33] }); shove(s, '3', 'R', (q) => q.crates[2]!.y > 33.5); s.go({ 3: deck('pan1', 2.8, 1)(s) }).wait((q) => q.movers.pan1!.at === 1).go({ 1: [78, 33] }).go({ 1: deck('pan2', 1, 0.8)(s) }).go({ 2: [78, 33] }).go({ 2: deck('pan2', 2.6, 0.8)(s) }) }
    else s.go({ 1: [71.4, 33] }).go({ 1: deck('pan1', 2, 1)(s) }).go({ 2: [78, 33] }).go({ 2: deck('pan2', 2, 1)(s) })
    s.wait((q) => q.signals.out!.on); for (const w of [2, 1, 3].slice(0, three ? 3 : 2)) s.go({ [w]: [78, 33] }).go({ [w]: [85, 33] }); s.exits()
  },
  mirrors: (s, three) => {
    s.local = true; if (three) s.go({ 3: 'hub' })
    s.go({ 1: [45, 33] }).go({ 1: [39, 31] }).go({ 1: 'gT1' }).go({ 2: [70, 33] }).go({ 2: [84, 33] }).go({ 2: [89, 31] }).go({ 2: 'gD1' }).go({ 1: [30, 33] }).go({ 1: [20, 33] }).go({ 1: [13, 31] }).go({ 1: 'gT2' }).go({ 2: [98, 33] }).go({ 2: [106, 33] }).go({ 2: [114, 31] }).go({ 2: 'gD2' }).go({ 1: 'matT' }).go({ 2: 'matD' }).wait((q) => q.signals.lit!.on)
    s.go({ 1: [30, 33] }).go({ 1: [62, 33] }).go({ 2: [98, 33] }).go({ 2: [82.5, 33] }).go({ 2: [64, 33] }); if (three) s.go({ 3: [63, 33] }); s.flag(0)
    const west = (w: string) => { s.go({ [w]: [44, 33] }).go({ [w]: [27, 33] }).go({ [w]: [5, 33] }); ferry(s, w, 'liftW', 1, [5.5, 15]); s.patience = 8; s.go({ [w]: [28, 15] }); s.patience = 0 }
    if (three) { west('3'); s.go({ 3: [35, 15] }); ferry(s, '3', 'car1', 1, [56.7, 15], 2) }
    west('1'); s.go({ 2: [84, 33] }).go({ 2: [103, 33] }).go({ 2: [122.6, 33] }); ferry(s, '2', 'liftE', 1, [122, 15]); s.patience = 8; s.go({ 2: [100, 15] }); s.patience = 0
    s.go({ 1: 'ong1' }).go({ 2: 'ong2' }).wait((q) => q.signals.star!.on)
    s.go({ 1: [35, 15] }); ferry(s, '1', 'car1', 1, [57, 15], 2); s.go({ 2: [92.6, 15] }); ferry(s, '2', 'car2', 1, [70.6, 15], 2); s.exits()
  },
  volcano: (s, three) => {
    s.local = true; const all = who(s), e = (w: string) => s.role(w), L = three ? '3' : '2', R = (k: string) => Object.fromEntries(all.map((w) => [w, k]))
    for (const w of all) s.go({ [w]: `an.${e(w)}` })
    s.go({ 2: `end.${e('2')}` }); if (three) s.go({ 3: `end.${e('3')}` }); s.go({ 1: `end.${e('1')}` }).wait((q) => q.signals.gap!.on)
    const way: Record<string, [number, number][]> = { fire: [[3.6, 33], [7, 51], [30, 51]], water: [[56.5, 33], [58.6, 51]], acid: [[83, 33], [82.4, 51]] }
    for (const w of all) { for (const to of way[e(w)] ?? []) s.go({ [w]: to }); s.go({ [w]: [64.6 - Number(w), 51] }) } s.flag(0)
    const a = line(51, 60, 61.6, 62.6, 63.6, 66, 68, 70, 72, 74, 76, 78, 79.2, 80.4); caravan(s, a, tail(13, three)); plunge(s, 86, 51, 'heart', three); s.brace()
    s.press(R('R'), () => all.every((w) => s.at(w).y > 68.9), 10)
    s.go(Object.fromEntries(all.map((w) => [w, w === '1' ? 't1' : three && w === '2' ? 't2' : [109, 69]] as [string, string | [number, number]]))).go({ [L]: 'inner' }).wait((q) => q.signals.pin!.on)
    s.go(Object.fromEntries(all.map((w) => [w, [115.6 - Number(w), 51]] as [string, [number, number]]))); s.flag(1); s.patience = 8
    s.go(Object.fromEntries(all.map((w) => [w, [101 + Number(w) * 0.7, 33]] as [string, [number, number]]))).go({ 1: 'c1' }).go({ 2: 'c2' }); if (three) s.go({ 3: 'c3' }); s.wait((q) => q.signals.top!.on)
    for (const w of [2, 3, 1].filter((w) => w <= all.length)) s.go({ [w]: [122, 33] }).go({ [w]: [123.5, 15] })
    for (const w of all) s.go({ [w]: [97, 15] }).go({ [w]: [84, 15] }); s.patience = 0; s.exits()
  },
}
