// Lời giải dùng để KIỂM THỬ năm màn 30 đến 34. Không có trong bản phát hành.
import { ROLES, type GameState } from '@trio/game-core'
import { caravan, deck, hop, who, type Solve } from './big-solutions.ts'
import type { Script } from './walker.ts'

/** `w` lên thang trước, rồi các bạn trong `keep` mới bước lên nút giữ; tới nơi thì `w` ra chỗ `to`. */
const ride = (s: Script, w: string, id: string, keep: Record<string, string>, to: [number, number]) => { if (s.skip < 0) s.go({ [w]: deck(id, 1.5, 0.6)(s) }).go(keep).wait((q) => q.movers[id]!.at === 1).go({ [w]: to }) }
/** Đón nền chạy qua lại `id`, đứng yên tới khi nó tới đầu `end`, rồi bước ra. */
const ferry = (s: Script, w: string, id: string, end: 0 | 1, to: [number, number], dx = 1.5) => { if (s.skip < 0) s.wait((q) => Math.abs(q.movers[id]!.at - (1 - end)) < 0.02).go({ [w]: deck(id, dx, 0.7)(s) }).wait((q) => Math.abs(q.movers[id]!.at - end) < 0.02).go({ [w]: to }) }
/** Đẩy hộp gần nhất theo hướng `dir` tới khi điều kiện đúng. */
const shove = (s: Script, w: string, dir: 'L' | 'R', until: (q: GameState) => boolean) => s.press({ [w]: dir }, until, 12)

export const GRAND_SOLUTIONS: Record<string, Solve> = {
  shrine: (s, three) => {
    const at = (e: string) => String(s.team.indexOf(e as never) + 1), z = ROLES.find((r) => !s.team.includes(r))
    for (const e of ROLES) {
      const w = e === z ? '2' : at(e), [h, o] = who(s).filter((q) => q !== w)
      s.go({ [h!]: `h.${e}` })
      if (three) s.go({ [o!]: `o.${e}` })
      s.go({ [w]: `s.${e}` })
      s.go({ [w]: e === 'fire' ? [30, 33] : e === 'water' ? [68, 33] : [44, 52] })
      s.go({ [w]: [51 + Number(w), 33] }); if (three) s.go({ [o!]: [51 + Number(o), 33] }); s.go({ [h!]: [51 + Number(h), 33] })
    }
    s.flag(0)
    const up = { fire: [5.5, 14], water: [122.5, 14], acid: [98.5, 52] } as Record<string, [number, number]>
    const rise = (w: string, e: string) => { if (e === 'acid') { if (s.skip < 0 && s.at(w).y < 15) for (const to of s.at(w).x < 64 ? [[6, 52], [30, 33]] : [[121, 33], [68, 33]]) s.go({ [w]: to as [number, number] }); s.go({ [w]: [44, 52] }).go({ [w]: up.acid! }) } else { s.go({ [w]: e === 'fire' ? [6, 52] : [121.5, 33] }); ferry(s, w, e === 'fire' ? 'lift.f' : 'lift.w', 1, up[e]!) } }
    if (!three) {
      const [plate, from, dir] = ({ fire: ['t.fire', 15.6, 'R'], water: ['t.water', 112.5, 'L'], acid: ['t.acid', 110.5, 'R'] } as const)[z!]
      rise('2', z!); s.go({ 2: [from, z === 'acid' ? 52 : 14] }); shove(s, '2', dir, (q) => q.held[plate]!.includes('crate'))
    }
    for (const w of who(s)) { rise(w, s.role(w)); s.go({ [w]: `t.${s.role(w)}` }) }
    s.wait((q) => q.signals.done!.on); s.exits()
  },
  chains: (s, three) => {
    const over = (w: string, free: () => void) => { s.go({ [w]: [29, 12] }).wait((q) => q.movers.seat!.at === 0).go({ [w]: deck('seat', 2.5, 1)(s) }); free(); s.go({ [w]: [65, 14] }) }
    s.go({ 1: 'hookL', ...(three && { 2: 'winch' }) })
    if (three) {
      over('3', () => s.go({ 1: [22.6, 10] })); s.go({ 3: 'hookR' }); over('1', () => s.go({ 3: [80.5, 14] }))
      s.go({ 3: 'hookR', 1: 'pin' }); over('2', () => s.go({ 3: [80.5, 14] }))
    } else { over('2', () => s.go({ 1: [22.6, 10] })); s.go({ 2: 'hookR' }); over('1', () => s.go({ 2: [80.5, 14] })) }
    s.go({ 1: [91, 14], 2: [92, 14], ...(three && { 3: [93, 14] }) }).flag(0)
    if (three) { s.go({ 3: [96.2, 14] }); shove(s, '3', 'R', (q) => q.crates[0]!.y > 14.5); s.go({ 3: deck('pan1', 2.8, 1)(s) }).wait((q) => q.movers.pan1!.at === 1).go({ 1: deck('pan2', 1, 0.8)(s) }).go({ 2: deck('pan2', 2.6, 0.8)(s) }) }
    else s.go({ 1: deck('pan1', 2, 1)(s) }).go({ 2: deck('pan2', 2, 1)(s) })
    s.wait((q) => q.signals.door1!.on); for (const [i, w] of who(s).entries()) s.go({ [w]: [120 - i, 14] }); s.flag(1)
    for (const w of who(s)) s.go({ [w]: [103 - Number(w), 29] }).go({ [w]: [101 - Number(w) * 0.6, 50] })
    const L = three ? '3' : '2'
    s.go({ 1: 'bal1', ...(three && { 2: 'bal2' }) }).go({ [L]: [68, 50] }).go({ [L]: 'lock' })
    for (const w of who(s)) s.go({ [w]: [57 + Number(w), 50] })
    for (const w of who(s)) { s.go({ [w]: [57, 50] }); ferry(s, w, 'swing2', 0, [36, 50], 2); s.go({ [w]: [27 + Number(w) * 0.7, 50] }) }; s.flag(2)
    s.go({ 1: 'b1', ...(three && { 2: 'b2' }) }).go({ [L]: [7, 50] }); ferry(s, L, 'lift1', 1, [7, 32]); s.go({ [L]: [13.4, 32] }); shove(s, L, 'R', (q) => q.crates[1]!.y > 33)
    s.go({ 1: [17, 50], ...(three && { 2: [18, 50] }) }).wait((q) => q.held.b1!.includes('crate'))
    for (const w of who(s)) { if (s.skip < 0 && s.at(w).y < 33) continue; s.go({ [w]: [7, 50] }); ferry(s, w, 'lift1', 1, [7, 32]); s.go({ [w]: [24, 32] }) }
    s.go({ [L]: 'rope' }); for (const w of who(s)) s.go({ [w]: [31, 32] }).go({ [w]: [60, 32] }); s.exits()
  },
  prism: (s, three) => {
    const L = three ? '3' : '2', W = three ? '2' : '1'
    s.go({ [W]: [28, 33] }); if (three) s.go({ 1: 'w1' }); else s.go({ 2: 'g1' })
    s.go({ [L]: [70, 31] }).go({ [W]: 'g2' }).go({ [L]: [88.5, 33] }).go({ [L]: [88, 50] }).go({ [L]: [60, 50] }).go({ [L]: 'lv' })
    s.go({ [W]: [21.5, 33] }).go({ [W]: [22, 50] }).go({ [W]: [60, 50] }).go({ [W]: 'pr' }).go({ [L]: [60, 50] }).go({ [L]: [88, 50] }).go({ [L]: [88.5, 33] }).go({ [L]: 'g3' })
    s.wait((q) => q.signals.pin1!.on)
    s.go({ [L]: [60, 29] }); s.go({ [W]: [88, 50] }).go({ [W]: [88.5, 33] }).go({ [W]: [60, 29] })
    for (const w of who(s)) s.go({ [w]: [30.5 + Number(w) * 0.8, 12] }); s.flag(0)
    s.go({ 1: 'wA' }).go({ [L]: [80, 12] }); shove(s, L, 'L', (q) => q.held.cr!.includes('crate')); s.go({ [L]: 'wB' }); if (three) s.go({ 2: 'wC' })
    s.wait((q) => q.signals.pin2!.on)
    for (const w of who(s)) s.go({ [w]: [34, 12] }).go({ [w]: [47 + Number(w), 33] })
    for (const w of who(s)) s.go({ [w]: deck('lift.core', 4 - Number(w) * 0.9, 0.9)(s) })
    s.wait((q) => q.movers['lift.core']!.at === 1); s.exits()
  },
  fortress: (s, three) => {
    const L = '1', R = '2', M = '3'
    // Đứng cạnh nút, bạn lên thang rồi mới bước vào nút: thang không chạy đi khi còn trống.
    const near: Record<string, [number, number]> = { T0: [14, 52], T1: [20, 43], T2: [11, 33], T3: [11, 14], P0: [81, 52], P1: [75, 43], P2: [84, 33], P3: [84, 14], G0: [52, 52], G1: [43, 43], G2: [44, 33], G3: [38, 14] }
    const c = (o: Record<string, string>) => (three ? o : {})
    s.go({ 1: [30, 52], 2: near.P0!, ...(three && { 3: near.G0! }) })
    for (const i of [0, 1, 2]) {
      ride(s, L, `lift.T${i}`, { [R]: `P${i}`, ...c({ [M]: `G${i}` }) }, near[`T${i + 1}`]!)
      ride(s, R, `lift.P${i}`, { ...c({ [M]: `G${i}` }), [L]: `T${i + 1}` }, near[`P${i + 1}`]!)
      if (three) ride(s, M, `lift.G${i}`, { [L]: `T${i + 1}`, [R]: `P${i + 1}` }, near[`G${i + 1}`]!)
      if (i < 2) s.go({ [L]: near[`T${i + 1}`]!, [R]: near[`P${i + 1}`]! })
    }
    s.go({ 1: 'T3', 2: 'P3', ...c({ 3: 'G3' }) })
    s.wait((q) => q.signals.roof!.on)
    if (three) s.go({ 3: [74, 14] })
    s.go({ 1: [38, 14] }).go({ 1: [57, 14] }).go({ 1: [75, 14] }).go({ 2: [76.4, 14] }).flag(0).go({ 2: 'keep' })
    const down = (w: string) => s.go({ [w]: [71, 33] }).go({ [w]: [77, 33] }).go({ [w]: [77, 43] }).go({ [w]: [66, 43] })
    down('1'); if (three) down('3').go({ 3: 'G1' })
    s.go({ 1: [36, 43] }).go({ 1: [24, 43] }).go({ 1: [8.5, 43] }).go({ 1: [4, 43] }).go({ 1: [4, 68] }).go({ 1: 'lv' })
    for (const w of who(s).slice(1)) { if (w === '2') down('2'); s.go({ [w]: [36, 43] }).go({ [w]: [24, 43] }).go({ [w]: [4, 43] }).go({ [w]: [4, 68] }).go({ [w]: [31, 68] }) }
    for (const w of who(s)) s.go({ [w]: [38, 68] }).go({ [w]: [56, 68] }).go({ [w]: [78, 68] }); s.exits()
  },
  bonds: (s, three) => {
    const e = (w: string) => s.role(w), L = three ? '3' : '2'
    s.go({ 1: `w.${e('1')}` }).go({ 2: `f.${e('2')}` }); if (three) s.go({ 3: `f.${e('3')}` }); s.go({ 1: `f.${e('1')}` }).wait((q) => q.signals.meet!.on)
    s.go({ 1: 'c1' }).go({ 2: 'c2' }); if (three) s.go({ 3: 'c3' }); s.wait((q) => q.signals.rope!.on)
    caravan(s, [[72, 17], [75, 17], [78, 17], [81, 17], [84, 17], [85.5, 17], [87, 17]], three ? [4, 5, 6] : [5, 6]); s.flag(0)
    s.patience = 6
    caravan(s, [[84, 17], [87, 17], [90, 17], [93, 17], [96, 17], [98, 17], [99.5, 17], [102.4, 16], [103.5, 16], [106.4, 15], [107.4, 15], [110.4, 16], [111.5, 16], [114.4, 17], [115.2, 17], [116.8, 17], [118.3, 17], [120, 17], [121.6, 17]], three ? [14, 16, 18] : [14, 16]); s.patience = 0
    s.wait((q) => q.signals.door2!.on).brace()
    s.press(Object.fromEntries(who(s).map((w) => [w, 'R'])), (q) => q.players.every((p) => p.y > 32.9), 8)
    s.go({ 1: [122.6, 33], 2: [123.8, 33], ...(three && { 3: [125, 33] }) }).flag(1)
    // Khu 3: người giữa ghì ở mép, bạn cuối xuống gạt cần rồi leo dây lên.
    const all = who(s), B = three ? '2' : '1'
    if (three) { hop(s, ['3', 122, 33], ['2', 121, 33], ['1', 120.6, 33], ['3', 119.4, 33], ['2', 117.6, 33], ['3', 118.4, 33]) } else hop(s, ['1', 119, 33], ['2', 118.4, 33], ['1', 117.6, 33])
    if (s.skip < 0) s.brace(...all.filter((w) => w !== L)).go({ [L]: 'lv' }).press(Object.fromEntries(all.map((w) => [w, w === L ? 'J' : 'D'])), () => s.at(L).grounded && s.at(L).y < 33.1).brace()
    void B
    caravan(s, [[121, 33], [119.4, 33], [117.6, 33], [114.5, 33], [112, 33], [109.5, 33], [107.5, 33], [105, 33], [102.6, 33], [101, 33], [99.6, 33], [98.4, 33]], three ? [9, 10, 11] : [10, 11]); s.flag(2); s.brace()
    // Khu 4: bánh xe, hai gác, rồi cân.
    s.go({ 2: deck('liftA', 1.5, 0.6)(s) }); if (three) s.go({ 3: deck('liftB', 1.5, 0.6)(s) })
    s.go({ 1: 'wh' }).wait((q) => q.movers.liftA!.at === 1 && q.movers.liftB!.at === 1); if (three) s.go({ 3: 'up2' }); s.go({ 2: 'up1' }).wait((q) => q.signals.chain1!.on)
    s.go({ 1: [61, 33] }).go({ 2: [58, 33] }); if (three) s.go({ 3: [60, 33] })
    s.go({ 1: deck('pan1', 2, 1)(s) }).go({ 2: [47, 33] }).go({ 2: deck('pan2', 2, 1)(s) }); if (three) s.go({ 3: 'third' }); s.wait((q) => q.signals.chain2!.on)
    for (const w of [2, 1, 3]) if (w <= all.length) s.go({ [w]: [34, 33] }).go({ [w]: [9, 33] }).go({ [w]: [5 + w * 0.5, 50] })
    s.go({ 1: 'r1' }).go({ 2: 'r2' }); if (three) s.go({ 3: [22, 50] }); s.go({ 1: [24, 50] })
    for (const w of all) { s.go({ [w]: [37.6, 50] }); ferry(s, w, 'swing', 1, [57.5, 50], 1.2); s.go({ [w]: [66, 50] }) }
    for (const w of all) s.go({ [w]: [90, 50] })
    s.go({ 1: 'z3', 2: 'z2', ...(three && { 3: 'z1' }) }); if (!three) s.go({ 1: 'z1' }); s.wait((q) => q.signals.door6!.on); s.exits()
  },
}
