import type { Expr } from '@trio/game-core'
import { aboard, all, always, any, flag, held, hold, latch, lever, not, paper, sig, timer, type Paper, type Sketch } from './draw.ts'

/** Như `paper`, nhưng thang được vẽ sau cùng nên không bị chỗ khoét sau xóa mất. */
export const sheet: typeof paper = (cols, rows, areas, build) => paper(cols, rows, areas, (d) => { const later: [number, number, number][] = []; build({ ...d, ladder: (...a) => { later.push(a) } }); for (const a of later) d.ladder(...a) })
export const NONE = { map: '', at: {} }
const E3 = ['fire', 'water', 'acid']
/** Tia tắt trong `off` giây đầu của mỗi chu kỳ `every` giây. */
export const blink = (id: string, every: number, off: number, from = 0) => hold(id, { clock: every, on: off, ...(from && { from }) })
/** Vực: rơi quá tầm nhìn thì chạm tia dưới đáy. */
export const abyss = (d: Paper, id: string, x: number, y: number, w: number, floor: number) => { d.air(x, y, w, floor - y); d.beam(id, x, floor - 1, w, 1, 'right') }

// ---------- 30 ----------
const SEALS = all(...E3.map((e) => sig(`seal.${e}`)))
const SHRINE = (three: boolean) => [
  ...E3.map((e) => latch(`seal.${e}`, held(`s.${e}`))),
  ...E3.map((e) => hold(`door.${e}`, any(held(`h.${e}`), sig(`seal.${e}`)))),
  ...(three ? E3.map((e) => hold(`gate.${e}`, any(held(`o.${e}`), sig(`seal.${e}`)))) : E3.map((e) => always(`gate.${e}`))),
  ...(three ? E3 : ['$a', '$b']).map((e) => hold(`bridge.${e}`, sig(`seal.${e}`))), ...(three ? [] : [hold('bridge.$z', any(held('h.$z'), sig('seal.$z')))]),
  hold('lift.f', SEALS), hold('lift.w', SEALS), hold('door.crypt', SEALS),
  latch('done', all(SEALS, ...(three ? E3.map((e) => held(`t.${e}`, e)) : [held('t.$a', '$a'), held('t.$b', '$b'), held('t.$z', 'crate')])), 0.3),
  hold('door.west', sig('done')), hold('door.east', sig('done')), timer('lift.hall', 3, all(sig('done'), aboard('lift.hall'))),
]

// ---------- 32 ----------
const PRISM = (three: boolean): ReturnType<typeof hold>[] => {
  const p1 = sig('pin1')
  return [
    latch('pin1', held('ePin')), hold('door5', p1), hold('m1', three ? any(held('w1'), p1) : lever('g1')), hold('m2', lever('g2')), hold('m3', lever('g3')), hold('prism', held('pr')), always('bridge.glass'),
    hold('door1', any(held('eW'), p1)), hold('door2', any(held('eE'), p1)), hold('door3', any(held('eL'), p1)), latch('door4', any(lever('lv'), p1)),
    blink('laser1', 3, 1.8), hold('laser2', any(held('wA'), held('cr', 'crate'))), ...(three ? [hold('laser3', held('wB'))] : [always('laser3')]),
    hold('gateA', held('wA')), hold('gateB', held('wB')), ...(three ? [hold('gateC', held('wC'))] : [always('gateC')]),
    latch('pin2', held('eTop')), hold('cap', not(sig('pin2'))), timer('lift.core', 3, all(sig('pin2'), aboard('lift.core', three ? 3 : 2))),
  ]
}

// ---------- 33 ----------
const FORT = (three: boolean) => {
  const T = three ? ['T', 'P', 'G'] : ['T', 'P'], roof = sig('roof')
  return [
    latch('roof', all(...T.map((t) => held(`${t}3`)))),
    ...T.flatMap((t, k) => [0, 1, 2].map((i) => hold(`lift.${t}${i}`, all(...T.flatMap((u, j) => (u === t ? [] : [held(`${u}${j < k ? i + 1 : i}`)])))))),
    ...T.flatMap((t) => [0, 1, 2].map((i) => hold(`lift.${t}${i}.auto`, roof))), ...(three ? [] : [1, 2].map((i) => always(`lift.G${i}.auto`))),
    hold('door1', roof), hold('door2', roof), hold('door5', three ? { all: [] } : roof), hold('door3', any(lever('lv'), three ? all(held('keep'), held('G1')) : held('keep'))), hold('door4', lever('lv')),
    blink('laser1', 3, 1.8), blink('laser2', 3, 1.8, 1.5), blink('laser3', 2.6, 1.5), blink('laser4', 2.6, 1.5, 1.3),
  ]
}

// ---------- 34 ----------
const BONDS = (P: string[]) => {
  const three = P.length === 3, meet = sig('meet'), c1 = sig('chain1')
  return [
    ...P.map((p) => hold(`m.${p}`, held(`w.${p}`))), latch('meet', all(...P.map((p) => held(`f.${p}`)))),
    ...P.map((p, i) => { const q = P[(i + P.length - 1) % P.length]!; return hold(`door.${p}`, any(held(`y.${q}`), held(`f.${q}`), meet)) }), ...P.map((p) => hold(`gate.${p}`, meet)),
    latch('bind', all(held('c1'), held('c2'), ...(three ? [held('c3')] : [])), 0.3), hold('rope', all(sig('bind'), not(flag(2)))), hold('door1', sig('bind')),
    blink('laser1', 2.6, 1.5), latch('door2', all(...(three ? [held('d1'), held('d2'), held('d3')] : [held('d1'), held('d2')])), 0.3),
    three ? hold('laser2', held('off')) : always('laser2'), latch('bridge1', lever('lv')),
    latch('chain1', all(held('wh'), held('up1'), ...(three ? [held('up2')] : []))), hold('liftA', any(held('wh'), c1)), hold('liftB', any(held('wh'), c1)), hold('door3', c1),
    latch('chain2', all(c1, { balanced: 'can' }, ...(three ? [held('third')] : [])), 0.5), hold('door4', sig('chain2')),
    hold('door5', any(held('r1'), held('r2'))), latch('door6', all(held('z1'), held('z2'), ...(three ? [held('z3')] : []))),
  ]
}

/** Năm màn 30 đến 34: bản đồ nhiều tầng, đi vòng và quay lại, có ánh sáng và gương, ghế xích đu, dốc, nền biến mất. */
export const GRAND = {
  shrine: {
    id: 'shrine', name: 'Ngôi Đền Nguyên Tố', ...NONE,
    shared: sheet(4, 3, [[1, 1], [0, 1], [0, 2], [0, 0], [2, 1], [3, 1], [3, 0], [2, 0], [1, 2], [2, 2], [3, 2], [1, 0]], (d) => {
      // Sảnh giữa: ba nút ở ba chỗ, mỗi nút mở một cánh.
      d.air(33, 20, 30, 13); d.spawn(33, 43.5, 45.5, 54.5); d.rock(34, 28, 6, 1); d.ladder(40, 28, 5); d.rock(56, 28, 6, 1); d.ladder(55, 28, 5)
      d.plate('h.fire', 36, 28); d.plate('h.water', 60, 28); d.plate('h.acid', 58, 33)
      d.air(31, 29, 2, 4); d.door('door.fire', 32, 33, 4); d.air(63, 29, 3, 4); d.door('door.water', 63, 33, 4); d.ladder(42, 33, 19); d.door('door.acid', 42, 34, 1)
      d.air(47, 14, 5, 6); d.add('lift.hall', { kind: 'mover', x: 47, y: 33, w: 5, to: { x: 47, y: 14 }, speed: 5 }); d.flag(53.3, 33, SEALS)
      // Cánh Lửa: phòng ngoài bên trái, bên trong ở dưới, lầu ở trên cùng.
      d.air(5, 20, 26, 13); d.plate('o.fire', 8, 33); d.rock(14, 31, 8, 2); d.rock(24, 29, 3, 1); d.ladder(27, 33, 19); d.door('gate.fire', 27, 34, 1)
      d.air(1, 38, 30, 14); d.pool('F', 12, 52, 8); d.bridge('bridge.fire', 12, 52, 8); d.plate('s.fire', 8, 52); d.rock(21, 47, 3, 1)
      d.air(1, 14, 3, 24); d.add('lift.f', { kind: 'mover', x: 1, y: 52, w: 3, to: { x: 1, y: 14 }, speed: 6, loop: true })
      d.air(1, 2, 30, 12); d.ramp('ramp1', 5, 14, 4, 2); d.rock(9, 12, 4, 2); d.crate(17, 14, { min: 15.5, max: 26 }); d.plate('t.fire', 25.5, 14, true); d.rock(20, 11, 4, 1)
      // Cánh Nước: phòng ngoài phải leo lên gờ, bên trong ở bên phải.
      d.air(66, 20, 29, 13); d.plate('o.water', 72, 33); d.rock(84, 27, 12, 6); d.ladder(83, 27, 6); d.rock(76, 30, 4, 1); d.air(95, 23, 3, 4); d.door('gate.water', 96, 27, 4)
      d.air(98, 20, 29, 13); d.rock(98, 27, 4, 6); d.ladder(102, 27, 6); d.pool('W', 106, 33, 8); d.bridge('bridge.water', 106, 33, 8); d.plate('s.water', 119, 33); d.rock(113, 28, 3, 1)
      d.air(124, 14, 3, 6); d.add('lift.w', { kind: 'mover', x: 124, y: 33, w: 3, to: { x: 124, y: 14 }, speed: 4, loop: true })
      d.air(97, 2, 30, 12); d.rock(115, 12, 4, 2); d.ramp('ramp2', 119, 12, 4, -2); d.crate(111, 14, { min: 101.5, max: 113 }); d.plate('t.water', 102, 14, true); d.rock(104, 11, 4, 1)
      // Vườn treo nối lầu Nước với cửa ra.
      d.air(95, 10, 2, 4); d.door('door.east', 96, 14, 4); d.air(65, 2, 30, 12); d.rock(70, 12, 5, 2); d.rock(80, 11, 5, 3); d.rock(85, 12, 3, 2); d.air(63, 10, 2, 4)
      // Hầm Axít: phòng ngoài dưới sảnh, bên trong, rồi hậu điện.
      d.air(33, 38, 30, 14); d.plate('o.acid', 36, 52); d.rock(48, 50, 3, 2); d.rock(51, 48, 4, 4); d.rock(55, 50, 3, 2); d.air(63, 47, 2, 5); d.door('gate.acid', 63, 52, 5)
      d.air(65, 38, 30, 14); d.pool('A', 71, 52, 8); d.bridge('bridge.acid', 71, 52, 8); d.plate('s.acid', 86, 52); d.rock(79, 47, 3, 1); d.air(95, 47, 2, 5); d.door('door.crypt', 95, 52, 5)
      d.air(97, 38, 30, 14); d.ramp('ramp3', 101, 52, 4, 2); d.rock(105, 50, 3, 2); d.crate(112, 52, { min: 110, max: 123 }); d.plate('t.acid', 122.5, 52, true); d.rock(115, 49, 4, 1)
      // Cửa ra trên đầu sảnh.
      d.air(33, 2, 30, 12); d.air(31, 10, 2, 4); d.door('door.west', 32, 14, 4); d.exits(14, 56, 58.5, 61)
      d.gem('fire', [25.5, 27.6], [13.5, 10.4]); d.gem('water', [109.5, 31.8], [106, 9.6]); d.gem('acid', [75, 50.8], [117, 47.6]); d.gem('team', [82, 9.4])
    }),
    coop2: { signals: SHRINE(false) }, coop3: { signals: SHRINE(true) },
    hint2: ['Ba nút ở sảnh mở ba cánh. Một người giữ nút, bạn kia vào trong. Cánh nào trước cũng được.', '{a} vào cánh của {a}, {b} vào cánh của {b}. Cánh của {z}: nút ở sảnh nối luôn cầu qua hồ.', 'Đủ ba ấn thì thang máy cuối cánh Lửa và Nước chạy, cửa hậu điện mở. Quay lại đó.', 'Đẩy thùng lên ngai của {z}, rồi {a} và {b} cùng ngồi ngai của mình.', 'Hai cửa nóc mở, sàn giữa sảnh chạy lên: gặp nhau ở cửa ra trên nóc.'],
    hint3: ['Mỗi cánh cần hai nút: một ở sảnh, một ở phòng ngoài. Người thứ ba mới vào được bên trong.', '{a} lội dung nham, {b} lội nước, {c} lội axít; hai bạn kia giữ cửa.', 'Đủ ba ấn thì mỗi người quay lại cánh của mình và lên lầu, {c} vào hậu điện.', 'Cả ba cùng đứng trên ngai của mình.', 'Hai cửa nóc mở, sàn giữa sảnh chạy lên: gặp nhau ở cửa ra trên nóc.'],
  },
  chains: {
    id: 'chains', name: 'Hang Dây Xích', ...NONE,
    shared: sheet(4, 3, [[0, 0], [1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [2, 2], [1, 2], [0, 2], [0, 1], [1, 1], [2, 1]], (d) => {
      // Bờ trái và ghế xích đu.
      d.air(1, 1, 31, 11); d.spawn(12, 3, 5, 7); d.plate('hookL', 21, 10); d.plate('winch', 11, 12); d.ramp('ramp1', 14, 12, 4, 2); d.rock(18, 10, 6, 2); d.ramp('ramp2', 24, 10, 4, -2)
      d.air(32, 1, 31, 11); abyss(d, 'abyss', 32, 12, 31, 20); d.swing('seat', { x: 46, y: 0.5, len: 16.6, span: 0.8, seconds: 3.6, lo: 0.52, hi: 0.9 }, 4)
      // Bờ phải.
      d.air(63, 1, 32, 13); d.plate('hookR', 78, 14); d.plate('pin', 86, 14); d.ramp('ramp3', 68, 14, 4, 2); d.rock(72, 12, 3, 2); d.flag(92, 14)
      // Buồng cân.
      d.air(95, 1, 32, 13)
      for (const [id, x] of [['pan1', 100], ['pan2', 108]] as const) { d.air(x, 14, 4, 2); d.add(id, { kind: 'mover', x, y: 12, w: 4, to: { x, y: 16 }, scale: 'can' }) }
      // Đội hai người không cần thùng: một then thấp chặn nó lại, để nó không nằm kẹt trong đĩa.
      d.crate(97.5, 14, { min: 96.5, max: 103 }); d.door('stop', 98, 14, 1); d.door('door1', 116, 14, 13); d.flag(119, 14); d.ladder(125, 14, 11)
      // Sườn dốc xuống đáy.
      d.air(97, 20, 30, 5); d.rock(112, 25, 15, 1); d.air(97, 25, 15, 4); d.ramp('ramp4', 104, 29, 8, 4); d.ladder(98, 29, 21); d.air(113, 27, 14, 6); d.air(102, 30, 12, 3); d.ladder(102, 29, 4)
      // Đáy hang: cầu bập bênh, rồi ghế xích nhỏ.
      d.air(33, 38, 94, 12); d.plate('bal1', 103, 50); d.plate('bal2', 110, 50); d.air(70, 50, 20, 4); d.add('see', { kind: 'seesaw', x: 70, y: 50, w: 20, drop: 3 }); d.lever('lock', 64, 50); d.rock(66, 48, 4, 2)
      d.air(38, 50, 18, 4); d.swing('swing2', { x: 47, y: 39, len: 13, span: 0.5686, seconds: 3 }, 4); d.air(31, 44, 2, 6); d.flag(28, 50)
      // Giếng ròng rọc và gác trái.
      d.air(1, 38, 30, 12); d.plate('b1', 21, 50, true); d.plate('b2', 26, 50); d.air(3, 32, 3, 6); d.add('lift1', { kind: 'mover', x: 3, y: 50, w: 3, to: { x: 3, y: 32 }, speed: 5, loop: true })
      d.air(1, 21, 31, 11); d.air(20, 32, 2, 6); d.crate(15, 32, { min: 14, max: 21 }); d.rock(8, 30, 1, 2); d.rock(11, 28, 3, 1); d.lever('rope', 28, 32)
      // Cầu dây ra đảo.
      d.air(32, 21, 63, 17); d.bridge('bridge.rope', 32, 32, 31); d.rock(63, 32, 2, 2); d.rock(68, 31, 2, 2); d.rock(73, 32, 14, 3); d.exits(32, 78, 81, 84)
      d.gem('fire', [46, 15], [73.5, 9.6]); d.gem('water', [80, 48.4], [12.5, 26.4]); d.gem('acid', [47, 49.8], [69, 28.6]); d.gem('team', [123, 31.6])
    }),
    coop2: { signals: [hold('seat.hook', any(held('hookL'), held('hookR'))), latch('door1', all({ balanced: 'can' }, aboard('pan1'), aboard('pan2')), 1), hold('see', any(lever('lock'), held('bal1'))), hold('lift1', held('b1')), hold('bridge.rope', lever('rope'))] },
    coop3: { signals: [always('stop'), hold('seat.hook', any(all(held('hookL'), held('winch')), all(held('hookR'), any(held('winch'), held('pin'))))), latch('door1', all({ balanced: 'can' }, aboard('pan1', 2), aboard('pan2', 2)), 1), hold('see', any(lever('lock'), all(held('bal1'), held('bal2')))), hold('lift1', any(held('b1', 'crate'), all(held('b1'), held('b2')))), hold('bridge.rope', lever('rope'))] },
    hint2: ['{a} giữ nút phanh trên gò, ghế xích dừng sát bờ cho {b} bước lên. {a} thả ra thì ghế đu đi, {b} nhảy sang bờ phải.', '{b} giữ nút phanh bên phải để ghế quay về đón {a}.', 'Mỗi người một đĩa cân, đứng yên cho cân ngang.', 'Một người giữ nút cho cầu bập bênh nằm yên, bạn kia sang gạt cần khóa cầu.', 'Một người đứng nút dưới giếng cho bạn lên gác, đẩy thùng rơi xuống thay chỗ. Gạt cần trên gác để có cầu ra đảo.'],
    hint3: ['Phanh ghế xích cần hai nút cùng lúc, người thứ ba mới bước lên được. Thả ra thì ghế đu đi, tới gần bờ phải thì nhảy.', 'Bờ phải cũng có hai nút: người sang trước giữ nút đón bạn.', 'Hai người một đĩa cân, đĩa kia một người và một thùng.', 'Hai người giữ hai nút cho cầu bập bênh nằm yên, người thứ ba sang gạt cần.', 'Hai người đứng hai nút dưới giếng cho bạn lên gác, đẩy thùng rơi xuống thay chỗ. Gạt cần trên gác để có cầu ra đảo.'],
  },
  prism: {
    id: 'prism', name: 'Mê Cung Laser', ...NONE,
    shared: sheet(3, 4, [[1, 1], [0, 1], [2, 1], [0, 2], [1, 2], [2, 2], [0, 0], [1, 0], [2, 0], [1, 3]], (d) => {
      // Sảnh gương: nguồn sáng, gương 1. Chiếu xuống là mắt cửa tây, chiếu lên là gương 2.
      d.air(33, 20, 30, 13); d.spawn(33, 39.5, 43.5, 45.5); d.add('light1', { kind: 'light', x: 33, y: 24, dir: 'right' }); d.add('m1', { kind: 'mirror', x: 48, y: 24, at: '\\' }); d.eye('eW', 48, 31)
      d.plate('w1', 41, 33); d.rock(57, 31, 2, 2); d.rock(59, 29, 4, 4); d.flip('g1', 61, 29); d.air(48, 17, 1, 3)
      d.air(31, 29, 2, 4); d.door('door1', 31, 33, 4); d.air(63, 25, 2, 4); d.door('door2', 64, 29, 4)
      // Đường hầm ánh sáng phía trên: gương 2 và gương 3.
      d.air(38, 14, 44, 3); d.add('m2', { kind: 'mirror', x: 48, y: 15, at: '\\' }); d.eye('eE', 38, 15); d.add('m3', { kind: 'mirror', x: 80, y: 15, at: '/' }); d.eye('eL', 80, 14); d.air(80, 17, 1, 3)
      // Buồng tây.
      d.air(1, 20, 30, 13); d.rock(8, 31, 3, 2); d.rock(4, 29, 4, 4); d.flip('g2', 5.5, 29); d.ladder(20, 33, 17); d.door('door4', 20, 34, 1); d.rock(26, 31, 2, 2); d.rock(21, 29, 3, 1)
      // Buồng đông: sàn kính cho tia xuống hầm.
      d.air(65, 20, 30, 13); d.rock(65, 29, 4, 4); d.rock(69, 31, 2, 2); d.rock(74, 29, 5, 1); d.rock(71, 31, 2, 1); d.rock(81, 31, 3, 1); d.flip('g3', 76.5, 29); d.air(80, 33, 1, 5); d.bridge('bridge.glass', 80, 33, 1); d.ladder(90, 33, 17); d.door('door3', 90, 34, 1); d.rock(86, 29, 4, 1)
      // Hầm lăng kính.
      d.air(1, 38, 94, 12); d.add('prism', { kind: 'mirror', x: 80, y: 46, at: '/', idle: true }); d.plate('pr', 84, 50); d.eye('ePin', 30, 46); d.lever('lv', 14, 50)
      d.beam('laser1', 62, 38, 1, 12, 'down'); d.pool('W', 70, 50, 3); d.pool('F', 40, 50, 3); d.pool('A', 26, 50, 3); d.rock(6, 46, 4, 1); d.rock(9, 48, 2, 1)
      d.air(52, 50, 4, 18); d.bridge('cap', 52, 50, 4); d.air(52, 33, 4, 5); d.add('lift.core', { kind: 'mover', x: 52, y: 33, w: 4, to: { x: 52, y: 68 }, speed: 6 })
      // Hành lang trên: hai (ba) bánh xe mở đường cho tia thứ hai.
      d.air(1, 1, 94, 11); d.ladder(35, 12, 21); d.door('door5', 35, 20, 1); d.flag(32, 12); d.add('light2', { kind: 'light', x: 1, y: 3, dir: 'right' }); d.eye('eTop', 94, 3)
      d.door('gateA', 18, 5, 4); d.door('gateC', 50, 5, 4); d.door('gateB', 78, 5, 4)
      d.plate('wA', 10, 12); d.rock(20, 10, 4, 2); d.plate('wC', 4, 12); d.beam('laser3', 7, 1, 1, 11, 'down'); d.beam('laser2', 66, 1, 1, 11, 'down'); d.crate(75, 12, { min: 70, max: 78 }); d.plate('cr', 70.5, 12, true); d.plate('wB', 86, 12); d.ramp('ramp1', 54, 12, 4, 2); d.rock(58, 10, 3, 2)
      // Tâm mê cung.
      d.air(33, 56, 30, 12); d.exits(68, 37, 41, 45)
      d.gem('fire', [22.5, 27.6], [41.5, 48.8]); d.gem('water', [92.5, 30], [71.5, 48.8]); d.gem('acid', [59.5, 7.6], [27.5, 48.8]); d.gem('team', [7.5, 44.6])
    }),
    coop2: { signals: PRISM(false) }, coop3: { signals: PRISM(true) },
    hint2: ['Ánh sáng chiếu vào mắt nào thì cửa cùng màu mở. Bước tới cần là gương đổi hướng.', 'Lúc đầu cửa tây mở: {a} sang buồng tây. {b} gạt gương ở sảnh, cửa đông mở, {b} sang buồng đông.', '{a} gạt gương 2 để tia đi về phía đông: lối xuống hầm mở. {b} xuống gạt cần cho {a} xuống theo.', 'Một người gạt gương 3 cho tia chiếu xuống hầm, người kia giữ nút lăng kính.', 'Hành lang trên: giữ nút tắt tia cho bạn qua, đẩy thùng đè nút, rồi cùng giữ hai bánh xe.', 'Quay về sảnh, cả đội đứng lên thang.'],
    hint3: ['Ánh sáng chiếu vào mắt nào thì cửa cùng màu mở.', 'Một bạn sang buồng tây. {a} đứng giữ bánh xe ở sảnh, cửa đông mở cho bạn còn lại.', 'Người buồng tây gạt gương 2: lối xuống hầm ở buồng đông mở. Xuống gạt cần cho bạn buồng tây xuống theo.', 'Ba việc cùng lúc: giữ bánh xe ở sảnh, gạt gương 3, giữ nút lăng kính.', 'Hành lang trên: giữ nút cho nhau qua hai tia, đẩy thùng đè nút, rồi cùng giữ ba bánh xe.', 'Quay về sảnh, cả đội đứng lên thang.'],
  },
  fortress: {
    id: 'fortress', name: 'Pháo Đài Chuyển Động', ...NONE,
    shared: sheet(3, 4, [[1, 2], [0, 2], [2, 2], [0, 1], [1, 1], [2, 1], [0, 0], [1, 0], [2, 0], [0, 3], [1, 3], [2, 3]], (d) => {
      const lift = (id: string, x: number, from: number, to: number) => { d.air(x, to, 3, from - to); d.add(id, { kind: 'mover', x, y: from, w: 3, to: { x, y: to }, speed: 5 }) }
      // Ba tháp, mỗi tháp bốn tầng: 52, 43, 33, 14. Tháp phải là hình gương của tháp trái.
      for (const x of [1, 33, 65]) { d.air(x, 37, 30, 6); d.air(x, 45, 30, 7); d.air(x, 20, 30, 13); d.air(x, 2, 30, 12) }
      for (const x of [31, 63]) { d.air(x, 47, 2, 5); d.air(x, 39, 2, 4); d.air(x, 10, 2, 4) }
      d.rock(1, 43, 5, 9); d.ladder(2, 43, 25); d.spawn(52, 40.5, 44.5, 46.5)
      lift('lift.T0', 26, 52, 43); lift('lift.T1', 14, 43, 33); lift('lift.T2', 26, 33, 14)
      lift('lift.P0', 67, 52, 43); lift('lift.P1', 79, 43, 33); lift('lift.P2', 67, 33, 14)
      lift('lift.G0', 58, 52, 43); lift('lift.G1', 36, 43, 33); lift('lift.G2', 58, 33, 14)
      d.plate('T1', 22, 43); d.plate('T2', 9, 33); d.plate('T3', 9, 14)
      d.plate('P0', 83, 52); d.plate('P1', 73, 43); d.plate('P2', 86, 33); d.plate('P3', 86, 14)
      d.plate('G0', 50, 52); d.plate('G1', 45, 43); d.plate('G2', 42, 33); d.plate('G3', 36, 14)
      d.beam('laser1', 34, 37, 1, 6, 'down'); d.beam('laser2', 62, 37, 1, 6, 'down'); d.beam('laser3', 22, 20, 1, 13, 'down'); d.beam('laser4', 73, 20, 1, 13, 'down')
      d.rock(3, 30, 3, 1); d.rock(6, 31, 1, 2); d.rock(89, 30, 3, 1); d.rock(88, 31, 1, 2); d.rock(48, 30, 3, 1); d.rock(53, 31, 1, 2); d.rock(15, 11, 3, 1); d.rock(20, 12, 1, 2); d.rock(76, 11, 4, 1)
      d.door('door5', 57, 43, 6)
      // Nóc: hai cửa thông tháp, nền biến mất ở tháp giữa, buồng lái ở tháp phải.
      d.door('door1', 31, 14, 4); d.door('door2', 64, 14, 4); d.air(42, 14, 12, 6); for (const x of [43, 47, 51]) d.crumble(`crumble${x}`, x, 14, 2)
      d.flag(75, 14, sig('roof')); d.rock(82, 7, 12, 1); d.ladder(81, 7, 7); d.plate('keep', 90, 7)
      // Lõi dưới đất: cửa sập ở tầng 1 tháp trái, xuống thang, gạt cần, chạy qua nền biến mất.
      d.air(1, 37, 6, 6); d.door('door3', 6, 43, 6)
      d.air(1, 56, 94, 12); d.pool('F', 8, 68, 3); d.pool('W', 14, 68, 3); d.pool('A', 20, 68, 3); d.lever('lv', 28, 68); d.door('door4', 34, 68, 12)
      d.air(40, 68, 14, 4); for (const x of [42, 46, 50]) d.crumble(`crumble${x}`, x, 68, 2); d.ramp('ramp1', 60, 68, 6, 3); d.rock(66, 65, 4, 3); d.ramp('ramp2', 70, 65, 6, -3); d.exits(68, 82, 86, 90)
      d.gem('fire', [4.5, 27.6], [16.5, 9.6]); d.gem('water', [90.5, 27.6], [78, 8.6]); d.gem('acid', [49.5, 28.6], [48, 66.4]); d.gem('team', [68, 62.4])
    }),
    coop2: { signals: FORT(false) }, coop3: { signals: FORT(true) },
    hint2: ['Nút ở tháp này chạy thang ở tháp kia. {b} giữ nút tháp phải cho {a} lên, rồi {a} giữ nút tháp trái cho {b}.', 'Cứ thế đổi vai qua từng tầng. Thả nút là thang tụt xuống.', 'Tới nóc, cả hai cùng đứng lên nút vàng: mọi thang tự chạy, hai cửa nóc mở.', 'Một người lên buồng lái giữ nút, bạn kia xuống tầng 1 tháp trái, vào lõi gạt cần.', 'Cả đội xuống lõi, chạy qua nền biến mất, đừng đứng lại.'],
    hint3: ['Mỗi thang cần hai tháp kia cùng giữ nút. Thứ tự lên: tháp trái, tháp phải, rồi tháp giữa.', 'Cứ thế đổi vai qua từng tầng. Thả nút là thang tụt xuống.', 'Tới nóc, cả ba cùng đứng lên nút vàng: mọi thang tự chạy, hai cửa nóc mở.', 'Một bạn giữ nút buồng lái, một bạn giữ nút tầng 1 tháp giữa, bạn thứ ba vào lõi gạt cần.', 'Cả đội xuống lõi, chạy qua nền biến mất, đừng đứng lại.'],
  },
  bonds: {
    id: 'bonds', name: 'Thử Thách Liên Kết', ...NONE,
    shared: sheet(4, 3, [[0, 0], [1, 0], [2, 0], [3, 0], [3, 1], [2, 1], [1, 1], [0, 1], [0, 2], [1, 2], [2, 2], [3, 2]], (d) => {
      // Khu 1: ba lối riêng, gương lối này mở cửa lối kế tiếp.
      d.air(1, 1, 9, 16); d.spawn(17, 2.5, 4.5, 6.5); d.ladder(9, 5, 12)
      for (const [i, e] of E3.entries()) {
        const g = 5 + i * 6
        d.air(10, g - 4, 53, 4); d.pool('FWA'[i] as 'F', 14, g, 7); d.plate(`w.${e}`, 27, g); d.add(`light.${e}`, { kind: 'light', x: 23, y: g - 4, dir: 'right' }); d.add(`m.${e}`, { kind: 'mirror', x: 31, y: g - 4, at: '\\', idle: true }); d.eye(`y.${e}`, 31, g - 1)
        d.door(`door.${e}`, 39, g, 4); d.plate(`f.${e}`, 47, g); d.door(`gate.${e}`, 60, g, 4)
      }
      // Bàn thờ: đứng đủ chỗ thì dây buộc cả đội lại.
      d.air(63, 1, 32, 16); d.rock(63, 11, 3, 1); d.plate('c1', 72, 17); d.plate('c2', 75, 17); d.plate('c3', 78, 17); d.flag(86, 17, sig('bind')); d.door('door1', 92, 17, 16)
      // Khu 2: cột đá trên vực, tia chen giữa, rồi hai (ba) nút giãn hết dây.
      d.air(95, 1, 32, 16); for (const x of [100, 104, 108, 112]) abyss(d, `abyss${x}`, x, 17, 2, 21); d.rock(102, 16, 2, 5); d.rock(106, 15, 2, 6); d.rock(110, 16, 2, 5); d.beam('laser1', 108, 1, 1, 16, 'down')
      d.plate('d1', 115, 17); d.plate('d2', 118.3, 17); d.plate('d3', 121.6, 17); d.door('door2', 123, 17, 16); d.air(124, 17, 3, 5)
      // Khu 3: ghì cho bạn xuống gạt cần.
      d.air(97, 22, 30, 11); d.flag(123.5, 33, sig('door2')); d.air(107, 33, 10, 7); d.beam('pit', 107, 39, 10, 1, 'right'); d.rock(116, 36, 1, 1); d.lever('lv', 116.5, 36); d.bridge('bridge1', 107, 33, 9); d.beam('laser2', 107, 35, 10, 1, 'right'); d.plate('off', 120.6, 33)
      d.flag(100, 33)
      // Khu 4: tháo dây. Bánh xe nâng bạn lên hai gác, rồi cân.
      d.air(65, 20, 32, 13); d.plate('wh', 93, 33); d.rock(66, 26, 14, 1); d.add('liftA', { kind: 'mover', x: 80, y: 33, w: 3, to: { x: 80, y: 26 } }); d.plate('up1', 70, 26); d.rock(86, 25, 9, 1); d.add('liftB', { kind: 'mover', x: 83, y: 33, w: 3, to: { x: 83, y: 25 } }); d.plate('up2', 91, 25)
      d.air(63, 29, 2, 4); d.door('door3', 64, 33, 4); d.air(33, 20, 30, 13)
      for (const [id, x] of [['pan1', 52], ['pan2', 40]] as const) { d.air(x, 33, 4, 2); d.add(id, { kind: 'mover', x, y: 31, w: 4, to: { x, y: 35 }, scale: 'can' }) }
      d.plate('third', 48, 33); d.air(31, 29, 2, 4); d.door('door4', 32, 33, 4); d.air(1, 20, 30, 13); d.air(3, 33, 4, 5); d.rock(12, 31, 5, 2); d.rock(20, 30, 4, 3); d.rock(24, 31, 2, 2)
      // Khu 5: chạy nước rút về cửa ra.
      d.air(1, 38, 30, 12); d.plate('r1', 9, 50); d.door('door5', 14, 50, 12); d.plate('r2', 18.5, 50); d.air(31, 40, 2, 10)
      d.air(33, 38, 30, 12); d.air(38, 50, 18, 4); d.swing('swing', { x: 47, y: 39, len: 13, span: 0.5686, seconds: 3 }, 4); d.air(63, 41, 34, 9)
      d.air(68, 50, 20, 4); for (const x of [70, 74, 78, 82, 86]) d.crumble(`crumble${x}`, x, 50, 1.5 + 0.5)
      d.air(97, 42, 30, 8); d.plate('z1', 100, 50); d.plate('z2', 104, 50); d.plate('z3', 108, 50); d.door('door6', 113, 50, 8); d.exits(50, 118, 121, 124)
      d.gem('fire', [17.5, 3.6], [107, 12.6]); d.gem('water', [17.5, 9.6], [67, 23.6]); d.gem('acid', [17.5, 15.6], [47, 49.8]); d.gem('team', [64.5, 9])
    }),
    coop2: { rope: 4.5, signals: BONDS(['$a', '$b']), escape: { when: sig('chain1'), seconds: 140 } }, coop3: { rope: 3.5, signals: BONDS(['$a', '$b', '$c']), escape: { when: sig('chain1'), seconds: 200 } },
    hint2: ['Mỗi người một lối. Đứng lên bánh xe để gương chiếu sáng cho bạn: cửa ở lối kia mở.', 'Đứng hai chỗ trên bàn thờ thì dây buộc cả đội lại. Nút Ghì giữ chắc chân.', 'Qua cột đá từng người một, rồi giãn dây đứng lên hai nút.', 'Một người ghì ở mép hố, bạn xuống gạt cần rồi giữ nút nhảy leo lên.', 'Bánh xe nâng bạn lên gác. Từ lúc hai nút cùng sáng là tính giờ: cân bằng hai đĩa rồi chạy.', 'Giữ cửa cho nhau, cưỡi ghế xích, chạy qua nền biến mất, cùng đứng lên hai nút cuối.'],
    hint3: ['Ba lối nối vòng: {a} mở cửa cho {b}, {b} cho {c}, {c} cho {a}. Tới cuối lối thì đứng lên nút giữ cửa cho bạn.', 'Đứng ba chỗ trên bàn thờ thì dây buộc cả đội lại. Nút Ghì giữ chắc chân.', 'Qua cột đá từng người một, rồi giãn dây đứng lên ba nút.', '{a} giữ nút tắt tia, {b} ghì ở mép hố, {c} xuống gạt cần rồi leo lên.', 'Bánh xe nâng hai bạn lên hai gác. Từ lúc ba nút cùng sáng là tính giờ: cân bằng hai đĩa, một người giữ nút giữa.', 'Giữ cửa cho nhau, cưỡi ghế xích, chạy qua nền biến mất, cùng đứng lên ba nút cuối.'],
  },
} satisfies Record<string, Sketch>
void (null as unknown as Expr)
