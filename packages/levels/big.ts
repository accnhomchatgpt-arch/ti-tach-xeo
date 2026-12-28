import type { Expr } from '@trio/game-core'
import { aboard, all, always, any, flag, held, hold, latch, lever, not, paper, pulse, sig, timer, type Sketch } from './draw.ts'

/** Tia tắt trong `off` giây đầu của mỗi chu kỳ `every` giây. */
const blink = (id: string, every: number, off: number, from = 0) => hold(id, { clock: every, on: off, ...(from && { from }) })
const NONE = { map: '', at: {} }

const WELL = (n: number) => [latch('bridge1', lever('l1')), hold('lift1', held('b1')), timer('laser1', 1.5, held('b2')), hold('lift2', all(lever('l3'), aboard('lift2', n))), blink('laser2', 3, 1.7), hold('lift3', held('b3')), hold('lift4', held('b4'))]

const beat = (id: string) => sig(`${id}.beat`)
/** Nhà hát: nút chỉ sáng 0,6 giây; ba nhịp nối nhau, để quá lâu thì đếm lại từ đầu. */
const THEATER = (first: string[], beats: string[][], m: string[], w: string[], last: Expr[]) => [
  ...[...new Set([...first, ...beats.flat(), ...m, ...w])].map((id) => pulse(`${id}.beat`, 0.6, held(id))),
  latch('door1', all(...first.map(beat))), timer('beat1', 7, all(...beats[0]!.map(beat))), timer('beat2', 7, all(sig('beat1'), ...beats[1]!.map(beat))), latch('beat3', all(sig('beat2'), ...beats[2]!.map(beat))),
  timer('lift', 3, all(sig('beat3'), aboard('lift', last.length))), ...['up1', 'low1'].map((id) => timer(id, 2.2, all(...m.map(beat)))), ...['up2', 'low2'].map((id) => timer(id, 2.2, all(...w.map(beat)))),
  latch('chord', all(...last), 1), timer('stage', 4, all(sig('chord'), aboard('stage', last.length))),
]
const MACHINE = [latch('door2', held('m1', 'crate')), latch('pulse', held('m2', 'crate')), blink('hammer', 3, 1.8), latch('door3', held('m3', 'crate')), latch('spark', held('m4', 'crate'))]

/** Tám màn lớn: nhiều khu nối tiếp, mỗi khu cần cả đội; có cờ lưu của cả đội giữa các chặng. */
export const BIG = {
  gorge: {
    id: 'gorge', name: 'Hẻm Gió', ...NONE,
    shared: paper(3, 1, [[0, 0], [1, 0], [2, 0]], (d) => {
      d.air(1, 1, 94, 13)
      // Khu 1: hố sâu, phải kéo nhau lên; rồi hai nút cách nhau gần đúng một sợi dây.
      d.spawn(14, 2.5, 4.5, 6.5); d.air(10, 14, 7, 3); d.plate('pit', 16.4, 17); d.bridge('bridge.step', 14, 15, 1)
      d.air(20, 14, 11, 4); d.rock(22, 14, 2, 4); d.rock(26, 14, 1, 4); d.rock(29, 14, 1, 4)
      d.plate('p', 23, 14); d.plate('q', 26.5, 14); d.plate('r', 29.5, 14); d.door('door', 34, 14, 13)
      // Khu 2: năm cột đá trên vực, có một tia chớp chen giữa.
      d.flag(37, 14); d.air(40, 14, 20, 4)
      d.rock(42, 13, 2, 5); d.rock(46, 12, 2, 6); d.rock(50, 12, 1, 6); d.rock(49, 15, 1, 1); d.rock(53, 11, 2, 7); d.rock(57, 12, 2, 6)
      d.beam('laser0', 55, 1, 1, 17, 'down')
      // Khu 3: gọi phà, cả đội cùng né hai tia lệch nhịp.
      d.flag(66, 14); d.lever('call', 68.3, 14); d.air(70, 14, 18, 4)
      d.add('lift', { kind: 'mover', x: 70, y: 14, w: 6, to: { x: 82, y: 14 }, speed: 2.4 })
      d.beam('laser1', 77, 1, 1, 17, 'down'); d.beam('laser2', 81, 1, 1, 17, 'down')
      d.exits(14, 89.5, 91.5, 93.5)
      d.gem('fire', [11.5, 16.4], [54, 9.3]); d.gem('water', [47, 10.3], [66.5, 11.8]); d.gem('acid', [18.5, 11.8], [58, 10.3]); d.gem('team', [49.5, 14.4])
    }),
    coop2: { rope: 4.5, signals: [hold('bridge.step', held('pit')), latch('door', all(held('p'), held('q')), 0.3), hold('lift', all(lever('call'), aboard('lift', 2))), blink('laser0', 2.4, 1.4), blink('laser1', 3, 1.7), blink('laser2', 3, 1.7, 1.2)] },
    coop3: { rope: 3.5, signals: [hold('bridge.step', held('pit')), latch('door', all(held('p'), held('r')), 0.3), hold('lift', all(lever('call'), aboard('lift', 3))), blink('laser0', 2.4, 1.4), blink('laser1', 3, 1.7), blink('laser2', 3, 1.7, 1.2)] },
    hint2: ['Cả đội bị buộc dây. Nút Ghì (phím xuống) giữ chắc chân để bạn treo hoặc leo.', '{a} giữ nút dưới hố cho {b} trèo ra, rồi {b} ghì, {a} giữ nút nhảy để leo dây.', 'Hai nút cách nhau gần bằng sợi dây: mỗi người đứng một nút.', 'Qua cột đá từng người một: người đứng yên thì ghì.', 'Gạt cần, đủ người thì phà chạy. Dồn sang một bên để né tia.'],
    hint3: ['Cả đội bị buộc dây theo thứ tự {a}, {b}, {c}. Nút Ghì (phím xuống) giữ chắc chân.', '{a} giữ nút dưới hố, hai bạn trèo ra rồi ghì, {a} giữ nút nhảy để leo dây.', '{a} và {c} giữ hai nút ngoài cùng, {b} đứng giữa.', 'Qua cột đá theo thứ tự, ai đứng yên thì ghì.', 'Đủ ba người thì phà mới chạy. Chia chỗ đứng để né tia.'],
  },
  well: {
    id: 'well', name: 'Giếng Cứu Hộ', ...NONE,
    shared: paper(2, 3, [[0, 0], [0, 1], [0, 2], [1, 2]], (d) => {
      // Khu 1: miệng giếng. Thả bạn xuống gờ gạt cần, rồi kéo lên.
      d.air(1, 1, 30, 6); d.spawn(7, 2.5, 4.5, 6.5)
      d.air(11, 7, 7, 9); d.rock(11, 10, 1, 1); d.lever('l1', 11.5, 10); d.bridge('bridge1', 12, 7, 6); d.beam('spike1', 11, 15, 7, 1, 'right')
      d.air(26, 7, 4, 12); d.air(23, 12, 3, 2)
      // Khu 2: thang chỉ chạy khi có người giữ nút, người giữ nút được kéo lên sau cùng. Rồi cả đội cùng nhảy qua tia.
      d.air(18, 19, 13, 9); d.air(1, 19, 17, 6); d.flag(26, 28)
      d.add('lift1', { kind: 'mover', x: 18, y: 28, w: 1, to: { x: 18, y: 25 } }); d.plate('b1', 20, 28)
      d.air(2, 25, 5, 12); d.rock(5, 28, 2, 1); d.plate('b2', 5.9, 28); d.beam('laser1', 2, 33, 5, 1, 'right')
      // Khu 3: cần nằm dưới mép vực, phải treo người xuống; phà chở cả đội qua tia chớp.
      d.air(1, 37, 12, 7); d.flag(5, 44); d.air(13, 37, 10, 17); d.rock(13, 47, 1, 1); d.lever('l3', 13.5, 47)
      d.add('lift2', { kind: 'mover', x: 14, y: 44, w: 3, to: { x: 20, y: 44 }, speed: 2.4 }); d.beam('laser2', 18, 37, 1, 17, 'down')
      // Khu 4: hai bậc cao, mỗi bậc một người khác ở lại giữ nút.
      d.air(23, 37, 40, 7); d.air(36, 44, 18, 3); d.air(36, 47, 10, 3); d.flag(39.5, 50)
      d.add('lift3', { kind: 'mover', x: 45, y: 50, w: 1, to: { x: 45, y: 47 } }); d.plate('b3', 44, 50)
      d.add('lift4', { kind: 'mover', x: 53, y: 47, w: 1, to: { x: 53, y: 44 } }); d.plate('b4', 52, 47)
      d.exits(44, 57.5, 59.5, 61.5)
      d.gem('fire', [21.5, 4.6], [28.5, 41.5]); d.gem('water', [14.5, 5], [49.5, 44.6]); d.gem('acid', [10.5, 22.6], [40.5, 47.6]); d.gem('team', [23.6, 13.4])
    }),
    coop2: { rope: 4.8, signals: WELL(2) }, coop3: { rope: 4, signals: WELL(3) },
    hint2: ['{a} ghì ở miệng giếng, {b} xuống gờ đá gạt cần rồi giữ nút nhảy để leo dây lên.', 'Một người giữ nút cho thang đưa bạn lên, rồi bạn ghì và kéo mình lên.', 'Cả hai đứng ở gờ có nút, cùng nhảy xuống khi tia vừa tắt.', 'Treo người xuống mép vực để gạt cần gọi phà.', 'Hai bậc cuối: lần này đổi người ở lại giữ nút.'],
    hint3: ['Hai bạn ghì ở miệng giếng, một bạn xuống gờ đá gạt cần.', 'Một người giữ nút, hai bạn lên trước rồi ghì để kéo người cuối.', 'Cả ba xuống gờ có nút rồi cùng nhảy khi tia tắt.', 'Treo người xuống mép vực gạt cần, đủ ba người thì phà chạy.', 'Hai bậc cuối đổi người ở lại giữ nút.'],
  },
  scales: {
    id: 'scales', name: 'Cán Cân Khổng Lồ', ...NONE,
    shared: paper(3, 1, [[0, 0], [1, 0], [2, 0]], (d) => {
      const pan = (id: string, x: number, top: number, low: number, scale: string) => d.add(id, { kind: 'mover', x, y: top, w: 4, to: { x, y: low }, scale })
      d.air(1, 1, 94, 13)
      // Khu 1: cân hai đĩa đưa một người lên tầng trên.
      d.rock(1, 11, 5, 3); d.rock(6, 13, 4, 1); d.rock(10, 11, 4, 3); d.ladder(13, 11, 3); d.spawn(11, 1.6, 2.6, 3.6); d.crate(4.7, 11, { min: 4.5, max: 7.5 })
      pan('pan1', 6, 9, 13, 'can1'); pan('pan2', 14, 9, 13, 'can1')
      d.rock(18, 8, 14, 1); d.door('door1', 20, 14, 5); d.plate('g1', 24, 8); d.plate('g2', 25, 14); d.door('door2', 28, 8, 7)
      // Khu 2: cầu bập bênh trên vực.
      d.flag(35, 14); d.air(38, 14, 20, 4); d.add('see', { kind: 'seesaw', x: 38, y: 14, w: 20, drop: 4 }); d.rock(58, 12, 6, 2); d.plate('k1', 60, 12); d.plate('k2', 62.5, 12)
      // Khu 3: ba đĩa phải nặng bằng nhau.
      d.flag(66, 14)
      for (const [i, x] of [69, 76, 82].entries()) { d.air(x, 14, 4, 1); pan(`pan${i + 3}`, x, 7, 15, 'can3') }
      d.rock(73, 7, 3, 1); d.ladder(74, 7, 7); d.rock(87, 11, 8, 3); d.ladder(86, 11, 3); d.crate(87.7, 11, { min: 83.5, max: 88 })
      d.plate('spare', 80.2, 14); d.door('door3', 90, 11, 10); d.exits(11, 91.7, 92.9, 94.1)
      d.gem('fire', [12, 8.6], [74.5, 4.4]); d.gem('water', [26, 5.6], [67.5, 11.6]); d.gem('acid', [22.5, 11.6], [88.6, 8.6]); d.gem('team', [56, 16.4])
    }),
    coop2: { signals: [hold('door1', held('g1')), hold('door2', held('g2')), latch('see', held('k1')), latch('can3.lock', { balanced: 'can3' }, 1.5), latch('door3', sig('can3.lock'))] },
    coop3: { signals: [hold('door1', held('g1')), hold('door2', held('g2')), hold('see', all(held('k1'), held('k2'))), latch('can3.lock', all({ balanced: 'can3' }, held('spare')), 1.5), latch('door3', sig('can3.lock'))] },
    hint2: ['Bên nặng đi xuống. Đẩy thùng vào đĩa trái, {a} đứng cùng thùng, {b} đứng đĩa phải sẽ được nâng lên.', 'Trên và dưới giữ nút mở cửa cho nhau.', 'Cầu bập bênh: một người đi, người kia đứng phía đối diện để giữ cầu ngang.', 'Qua được thì giữ nút để khóa cầu cho bạn.', 'Ba đĩa phải nặng bằng nhau: một thùng và hai người.'],
    hint3: ['Bên nặng đi xuống: hai bạn đứng đĩa trái để nâng một bạn ở đĩa phải.', 'Trên và dưới giữ nút mở cửa cho nhau.', 'Cầu bập bênh: người đi trước, người sau làm đối trọng ở phía đối diện, rồi tới lượt bạn kế tiếp.', 'Hai người bên kia giữ hai nút để khóa cầu cho người cuối.', 'Ba đĩa nặng bằng nhau, và một người giữ nút dưới đất.'],
  },
  tunnels: {
    id: 'tunnels', name: 'Hai Đường Hầm', ...NONE,
    shared: paper(3, 1, [[0, 0], [1, 0], [2, 0]], (d) => {
      // Hầm trên: mặt đất 8. Hầm dưới: mặt đất 16.
      d.air(1, 1, 94, 7); d.air(1, 10, 94, 6); d.spawnAt([2.5, 8], [2.5, 16], [4.5, 16])
      // Chặng 1: mở cửa cho nhau, rồi hầm dưới bắc cầu cho hầm trên.
      d.plate('u1', 8, 8); d.door('door1', 12, 16, 6); d.plate('l1', 15.5, 16); d.door('door2', 12, 8, 7)
      d.rock(17, 1, 14, 5); d.pool('F', 18, 8, 3); d.pool('W', 22, 8, 3); d.pool('A', 26, 8, 3); d.bridge('bridge.fire', 18, 8, 3); d.bridge('bridge.water', 22, 8, 3); d.bridge('bridge.acid', 26, 8, 3)
      d.plate('p1', 19.5, 16); d.plate('p2', 23.5, 16); d.plate('p3', 27.5, 16)
      // Giếng giữa: đổi tầng.
      d.air(42, 8, 1, 2); d.ladder(42, 8, 8); d.flag(40, 16)
      d.plate('up.b', 46.5, 8); d.plate('up.c', 37.5, 8); d.plate('low.a', 46.5, 16); d.door('door3', 50, 8, 7); d.door('door4', 50, 16, 6)
      // Chặng 2: đẩy thùng cho bạn, giữ tia cho nhau.
      d.flag(56, 16); d.air(59, 8, 1, 2); d.ladder(59, 8, 8)
      d.crate(66.5, 8, { min: 66, max: 71.5 }); d.air(70, 8, 2, 2); d.rock(72, 13, 23, 3)
      d.plate('h1', 76, 8); d.beam('laser1', 78, 10, 1, 3, 'down'); d.plate('h2', 81, 13); d.beam('laser2', 80, 1, 1, 7, 'down')
      d.plate('j1', 84, 8); d.plate('j2', 85, 13); d.plate('j3', 83, 13); d.door('door5', 87, 13, 3); d.door('door6', 87, 8, 7)
      d.air(89, 8, 1, 2); d.ladder(89, 8, 5); d.exits(13, 91, 92.6, 94.2)
      d.gem('fire', [9.5, 5.4], [73.5, 5.5]); d.gem('water', [6.5, 13.4], [82, 10.6]); d.gem('acid', [33.5, 13.4], [61.5, 5.4]); d.gem('team', [94, 7.4])
    }),
    coop2: { signals: [hold('door1', held('u1')), hold('door2', held('l1')), hold('bridge.fire', held('p1')), hold('bridge.water', held('p2')), hold('bridge.acid', held('p3')),
      latch('door3', all(held('up.b', '$b'), held('low.a', '$a'))), latch('door4', all(held('up.b', '$b'), held('low.a', '$a'))),
      hold('laser1', held('h1')), hold('laser2', held('h2')), latch('door5', all(held('j1'), held('j2')), 0.3), latch('door6', all(held('j1'), held('j2')), 0.3)] },
    coop3: { signals: [hold('door1', held('u1')), hold('door2', held('l1')), hold('bridge.fire', all(held('p1'), held('p2'))), hold('bridge.water', all(held('p2'), held('p3'))), hold('bridge.acid', all(held('p1'), held('p3'))),
      latch('door3', all(held('up.b', '$b'), held('up.c', '$c'), held('low.a', '$a'))), latch('door4', all(held('up.b', '$b'), held('up.c', '$c'), held('low.a', '$a'))),
      hold('laser1', held('h1')), hold('laser2', held('h2')), latch('door5', all(held('j1'), held('j2'), held('j3')), 0.3), latch('door6', all(held('j1'), held('j2'), held('j3')), 0.3)] },
    hint2: ['{a} đi hầm trên, {b} đi hầm dưới. Nút của người này mở cửa cho người kia.', '{b} giữ nút bên dưới để bắc cầu qua từng hồ cho {a}.', 'Tới giếng giữa thì đổi tầng: {b} lên, {a} xuống, mỗi người một nút.', 'Người ở trên đẩy thùng rơi xuống làm bậc cho bạn.', 'Giữ nút tắt tia cho nhau, rồi cùng giữ hai nút cuối.'],
    hint3: ['{a} đi hầm trên, {b} và {c} đi hầm dưới. Nút của tầng này mở cửa cho tầng kia.', 'Mỗi cây cầu cần hai nút: {b} và {c} chia nhau giữ.', 'Tới giếng giữa thì đổi tầng: {b} và {c} lên, {a} xuống.', 'Người ở trên đẩy thùng rơi xuống làm bậc cho bạn.', 'Giữ nút tắt tia cho nhau, rồi cả ba cùng giữ ba nút cuối.'],
  },
  theater: {
    id: 'theater', name: 'Nhà Hát Đồng Thanh', ...NONE,
    shared: paper(2, 2, [[0, 1], [1, 1], [1, 0], [0, 0]], (d) => {
      // Hồi 1: hai ban công xa nhau, phải nhấn cùng lúc.
      d.air(1, 19, 31, 14); d.spawn(33, 2.5, 4.5, 13.5)
      d.rock(6, 26, 5, 1); d.ladder(11, 26, 7); d.rock(21, 26, 5, 1); d.ladder(20, 26, 7); d.rock(28, 24, 3, 1)
      d.plate('b1', 7.5, 26); d.plate('b2', 24.5, 26); d.plate('b3', 16, 33); d.door('door1', 31, 33, 14)
      // Hồi 2: ba nhịp nối nhau, mỗi nhịp đổi chỗ. Xong thì sân khấu nâng cả đội lên.
      d.air(32, 19, 31, 14); d.flag(35, 33); d.rock(45, 30, 5, 1); d.ladder(44, 30, 3); d.rock(52, 27, 5, 1); d.ladder(57, 27, 6)
      d.plate('a1', 39, 33); d.plate('a2', 47, 30); d.plate('a3', 54, 27); d.plate('a4', 59, 33); d.plate('a5', 50.5, 33)
      d.add('lift', { kind: 'mover', x: 60, y: 33, w: 3, to: { x: 60, y: 15 } }); d.air(60, 15, 3, 4)
      // Hồi 3: hai lối song song, nhấn cùng lúc mới tắt được tia ở cả hai lối.
      d.air(33, 1, 30, 14); d.flag(57, 15); d.rock(40, 9, 14, 1); d.ladder(54, 9, 6)
      d.plate('m1', 51, 9); d.plate('m2', 51, 15); d.plate('m3', 52.7, 15); d.plate('w1', 45, 9); d.plate('w2', 45, 15); d.plate('w3', 46.7, 15)
      d.beam('up1', 48, 1, 1, 8, 'down'); d.beam('low1', 48, 10, 1, 5, 'down'); d.beam('up2', 42, 1, 1, 8, 'down'); d.beam('low2', 42, 10, 1, 5, 'down')
      // Hợp xướng: mỗi người một nút của mình.
      d.air(31, 9, 2, 6); d.air(1, 1, 30, 14); d.flag(29, 15); d.rock(24, 10, 4, 1); d.ladder(23, 10, 5); d.rock(14, 10, 4, 1); d.ladder(18, 10, 5)
      d.plate('c1', 26, 10); d.plate('c2', 20.7, 15); d.plate('c3', 15.5, 10); d.add('stage', { kind: 'mover', x: 8, y: 15, w: 5, to: { x: 8, y: 6 } }); d.rock(1, 6, 7, 9); d.exits(6, 2, 4, 6)
      d.gem('fire', [9.5, 23.4], [43.5, 6]); d.gem('water', [22, 23.4], [36.5, 12.4]); d.gem('acid', [16, 30], [55, 24.4]); d.gem('team', [29.5, 23.4])
    }),
    coop2: { marks: { a1: '1 · 3', a2: '2', a3: '2 · 3', a4: '1' }, signals: THEATER(['b1', 'b2'], [['a1', 'a4'], ['a2', 'a3'], ['a1', 'a3']], ['m1', 'm2'], ['w1', 'w2'], [held('c1', '$a'), held('c2', '$b')]) },
    coop3: { marks: { a1: '1 · 3', a2: '2', a3: '2 · 3', a4: '1', a5: '1 · 2 · 3' }, signals: THEATER(['b1', 'b2', 'b3'], [['a1', 'a4', 'a5'], ['a2', 'a3', 'a5'], ['a1', 'a3', 'a5']], ['m1', 'm2', 'm3'], ['w1', 'w2', 'w3'], [held('c1', '$a'), held('c2', '$b'), held('c3', '$c')]) },
    hint2: ['Nút ở nhà hát chỉ sáng hơn nửa giây. Đếm "ba, hai, một" rồi cùng bước lên.', 'Số trên nút là nhịp phải nhấn: nhịp 1, rồi 2, rồi 3, không để quá lâu.', 'Một người lối trên, một người lối dưới: nhấn cùng lúc thì cả hai tia tắt, chạy ngay.', 'Cuối cùng mỗi người đứng nút có hình của mình trong một giây.'],
    hint3: ['Nút ở nhà hát chỉ sáng hơn nửa giây. Đếm "ba, hai, một" rồi cùng bước lên.', 'Số trên nút là nhịp phải nhấn. Một bạn dẫn nhịp ở nút giữa: bước ra rồi bước lại.', 'Một người lối trên, hai người lối dưới: nhấn cùng lúc thì các tia tắt, chạy ngay.', 'Cuối cùng mỗi người đứng nút có hình của mình trong một giây.'],
  },
  machine: {
    id: 'machine', name: 'Cỗ Máy Bốn Phòng', ...NONE,
    shared: paper(2, 2, [[0, 0], [1, 0], [1, 1], [0, 1]], (d) => {
      // Phòng 1: nạp thùng vào máy.
      d.air(1, 1, 31, 13); d.spawn(14, 2.5, 4.5, 10.5); d.crate(12.5, 14, { min: 10.5, max: 61.5 })
      d.plate('h1', 6, 14); d.rock(1, 9, 5, 1); d.ladder(6, 9, 5); d.plate('h2', 2.5, 9); d.door('door1', 17, 14, 13); d.plate('m1', 25, 14, true); d.door('door2', 31, 14, 13)
      // Phòng 2: thùng làm khiên che tia, rồi cả đội cùng thùng xuống thang giữa.
      d.air(32, 1, 31, 13); d.flag(35, 14); d.plate('k1', 38, 14); d.beam('pulse', 41, 12, 15, 2, 'left'); d.beam('saw', 47, 1, 1, 13, 'down'); d.plate('m2', 54, 14, true)
      d.add('core', { kind: 'mover', x: 57, y: 14, w: 6, to: { x: 57, y: 33 } }); d.air(57, 14, 6, 6)
      // Phòng 3: máy ép nâng thùng lên tầng, từng người lên theo.
      d.air(33, 20, 30, 13); d.flag(56.5, 33); d.rock(33, 29, 13, 5); d.add('press', { kind: 'mover', x: 46, y: 33, w: 3, to: { x: 46, y: 29 } })
      d.plate('p1', 53, 33); d.plate('p2', 55, 33); d.plate('p3', 44, 29); d.beam('hammer', 41, 20, 1, 9, 'down'); d.plate('m3', 37, 29, true); d.rock(50, 27, 3, 1)
      // Phòng 4: thùng rơi xuống hố làm bậc và mở cửa ra.
      d.air(1, 20, 32, 9); d.door('door3', 32, 29, 9); d.flag(28, 29); d.air(19, 29, 4, 3); d.plate('m4', 21.8, 32, true); d.beam('spark', 19, 31, 4, 1, 'right')
      d.plate('e2', 14, 29); d.door('door4', 11, 29, 9); d.exits(29, 3, 5.5, 8)
      d.gem('fire', [3.5, 7.4], [43.5, 26]); d.gem('water', [21, 11.4], [60, 24]); d.gem('acid', [44, 8.5], [14.5, 26.4]); d.gem('team', [51.5, 26.4])
    }),
    coop2: { signals: [hold('door1', any(held('h1'), held('m1', 'crate'))), ...MACHINE, always('saw'), latch('core', aboard('core', 3), 0.5), hold('press', any(held('p1'), held('p3'))), latch('door4', all(held('m4', 'crate'), held('e2')))] },
    coop3: { signals: [hold('door1', any(all(held('h1'), held('h2')), held('m1', 'crate'))), ...MACHINE, hold('saw', any(held('k1'), sig('pulse'))), latch('core', aboard('core', 4), 0.5), hold('press', any(all(held('p1'), held('p2')), held('p3'))), latch('door4', all(held('m4', 'crate'), held('e2')))] },
    hint2: ['{a} giữ nút mở cửa, {b} đẩy thùng qua đè lên nút của máy.', 'Đi sát sau thùng để thùng che tia. Đẩy thùng lên thang giữa rồi cả đội cùng vào.', 'Một người giữ nút, người kia cùng thùng lên máy ép, đẩy thùng qua lúc tia tắt.', 'Người ở trên giữ nút để đưa bạn lên.', 'Đẩy thùng rơi xuống hố, đè nút dưới hố, rồi dùng thùng làm bậc.'],
    hint3: ['Hai bạn giữ hai nút, một bạn đẩy thùng qua cửa đè lên nút của máy.', 'Một bạn giữ nút tắt tia dọc, hai bạn đi sát sau thùng. Rồi cả đội và thùng lên thang giữa.', 'Hai bạn giữ hai nút, một bạn cùng thùng lên máy ép, đẩy thùng qua lúc tia tắt.', 'Người ở trên giữ nút để đưa hai bạn lên.', 'Đẩy thùng rơi xuống hố, đè nút dưới hố, rồi dùng thùng làm bậc.'],
  },
  smoke: {
    id: 'smoke', name: 'Tháp Khói Tím', ...NONE, fog: { when: lever('alarm'), from: 88, to: 9, speed: 0.45 },
    shared: paper(1, 4, [[0, 3], [0, 2], [0, 1], [0, 0]], (d) => {
      // Tầng 1: gạt cần, khói dâng, giữ cửa cho nhau.
      d.air(1, 55, 30, 15); d.spawn(70, 5.5, 7.5, 9.5); d.lever('alarm', 2, 70); d.plate('r1', 9.2, 70); d.plate('r2', 7.2, 70); d.door('door1', 12, 70, 15); d.plate('r3', 15.7, 70)
      d.plate('r4', 17.5, 70); d.door('door2', 20, 70, 15); d.plate('r5', 23.6, 70); d.ladder(28, 52, 18)
      // Tầng 2: cầu bập bênh.
      d.air(1, 37, 30, 15); d.flag(27.5, 52); d.air(6, 52, 20, 3); d.add('see', { kind: 'seesaw', x: 6, y: 52, w: 20, drop: 4 }); d.plate('k1', 5, 52); d.plate('k2', 3.4, 52); d.ladder(1, 34, 18)
      // Tầng 3: sàn trượt phải gọi về cho bạn.
      d.air(1, 19, 30, 15); d.flag(5, 34); d.air(9, 34, 13, 3); d.add('sled', { kind: 'mover', x: 9, y: 34, w: 2, to: { x: 20, y: 34 } }); d.plate('s1', 7, 34); d.plate('s2', 24, 34); d.ladder(28, 16, 18)
      // Đỉnh tháp: ai chịu được màu nào thì đi trước chắn tia màu đó.
      d.air(1, 1, 30, 15); d.flag(27, 16); d.rock(1, 1, 22, 12); d.beam('beam.fire', 17, 14, 5, 2, 'right', 'fire'); d.beam('beam.water', 11, 14, 5, 2, 'right', 'water'); d.beam('beam.acid', 6, 14, 4, 2, 'right', 'acid')
      d.rock(24, 14, 2, 1); d.rock(28, 11, 3, 1); d.exits(16, 1.8, 3.4, 5)
      d.gem('fire', [18, 67.4], [12, 30.6]); d.gem('water', [16, 49], [25.5, 31.4]); d.gem('acid', [24, 67], [3.5, 49.4]); d.gem('team', [30, 10.4])
    }),
    coop2: { signals: [hold('door1', all(lever('alarm'), any(held('r1'), held('r3')))), hold('door2', any(held('r4'), held('r5'))), latch('see', held('k1')), hold('sled', any(held('s1'), held('s2'))), always('beam.$z')] },
    coop3: { signals: [hold('door1', all(lever('alarm'), any(all(held('r1'), held('r2')), held('r3')))), hold('door2', any(held('r4'), held('r5'))), hold('see', all(held('k1'), held('k2'))), hold('sled', any(held('s1'), held('s2')))] },
    hint2: ['Đứng sẵn vào chỗ rồi mới gạt cần: khói bắt đầu dâng ngay.', 'Người giữ cửa, người qua trước giữ nút bên trong cho bạn.', 'Cầu bập bênh: đi đối xứng nhau, sang trước thì giữ nút khóa cầu.', 'Sàn trượt chạy khi có người giữ nút. Sang trước thì gọi sàn đón bạn.', 'Tia cùng màu với ai thì người đó đi trước chắn cho bạn.'],
    hint3: ['Đứng sẵn vào chỗ rồi mới gạt cần: khói bắt đầu dâng ngay.', 'Hai bạn giữ cửa, bạn qua trước giữ nút bên trong.', 'Cầu bập bênh: từng người sang, hai người sang trước giữ hai nút.', 'Sàn trượt chở hai người trước, một người sau. Sang trước thì gọi sàn.', 'Tia cùng màu với ai thì người đó đi trước chắn cho hai bạn.'],
  },
  thrones: {
    id: 'thrones', name: 'Đền Ba Ngai', ...NONE,
    shared: paper(3, 2, [[1, 0], [0, 0], [2, 0], [1, 1], [0, 1]], (d) => {
      // Sảnh giữa. Ba ngai, sàn giữa nâng lên cửa ra.
      d.air(33, 1, 30, 13); d.spawn(14, 38.5, 40.5, 54.5); d.plate('help', 38, 14);
      d.plate('t1', 35, 14); d.plate('t2', 41, 14); d.plate('t3', 61, 14, true); d.add('stage', { kind: 'mover', x: 45, y: 14, w: 6, to: { x: 45, y: 6 } }); d.rock(51, 6, 8, 1); d.exits(6, 53.5, 55.5, 57.5); d.crate(57, 14, { min: 53, max: 61.5 })
      // Cánh Lửa bên trái, cánh Nước bên phải, cánh Axít dưới hầm. Mỗi cánh có thùng để người khác làm thay.
      d.air(1, 1, 32, 13); d.pool('F', 13, 14, 6); d.bridge('bridge.fire', 13, 14, 6); d.crate(23, 14, { min: 9.5, max: 24 }); d.plate('T.fire', 9.5, 14, true); d.beam('beam.fire', 27, 1, 1, 13, 'down')
      d.air(63, 1, 32, 13); d.pool('W', 77, 14, 6); d.bridge('bridge.water', 77, 14, 6); d.crate(73, 14, { min: 72, max: 86.5 }); d.plate('T.water', 86.5, 14, true); d.beam('beam.water', 68, 1, 1, 13, 'down')
      d.air(33, 19, 30, 14); d.ladder(43, 14, 19); d.pool('A', 51, 33, 6); d.bridge('bridge.acid', 51, 33, 6); d.crate(48, 33, { min: 47, max: 60.5 }); d.plate('T.acid', 60.5, 33, true); d.beam('beam.acid', 45, 19, 1, 14, 'down')
      // Đoạn dây cuối: chỉ mở khi ba cánh xong và cả đội đã xuống hầm.
      d.flag(39, 33); d.door('gate', 35, 33, 14); d.air(1, 19, 32, 11); d.air(6, 30, 27, 3); d.air(10, 33, 18, 3)
      d.rock(24, 32, 2, 4); d.rock(20, 31, 2, 5); d.rock(16, 31, 2, 5); d.rock(12, 32, 2, 4)
      d.add('hoist', { kind: 'mover', x: 6, y: 33, w: 1, to: { x: 6, y: 30 } }); d.plate('b', 8, 33); d.flag(3, 30); d.ladder(1, 14, 16)
      d.gem('fire', [20.5, 28.6], [6, 11.4]); d.gem('water', [91, 11.4], [34.5, 11]); d.gem('acid', [58.5, 30], [13, 29.6]); d.gem('team', [93.5, 13.4])
    }),
    coop2: { rope: 4.8, signals: [
      ...['fire', 'water', 'acid'].map((e) => always(`beam.${e}`)), latch('link', all(held('T.$a', '$a'), held('T.$b', '$b')), 0.5), latch('done', held('T.$z', 'crate')),
      hold('bridge.$z', any(all(sig('link'), held('help')), sig('done'))), hold('bridge.$a', sig('done')), hold('bridge.$b', sig('done')),
      latch('gate', all(sig('done'), flag(0))), hold('rope', all(sig('gate'), not(flag(1)))), hold('hoist', held('b')), latch('lit', all(flag(1), held('t1'), held('t2'), held('t3', 'crate')), 0.5), timer('stage', 4, all(sig('lit'), aboard('stage', 2)))] },
    coop3: { rope: 4, signals: [
      latch('done', all(held('T.$a', '$a'), held('T.$b', '$b'), held('T.$c', '$c')), 0.5), always('beam.$a'), hold('beam.$b', any(held('T.$a', '$a'), sig('done'))), hold('beam.$c', any(held('T.$b', '$b'), sig('done'))),
      ...['fire', 'water', 'acid'].map((e) => hold(`bridge.${e}`, sig('done'))),
      latch('gate', all(sig('done'), flag(0))), hold('rope', all(sig('gate'), not(flag(1)))), hold('hoist', held('b')), timer('lit', 15, all(flag(1), held('t1'), held('t2'), held('t3'))), timer('stage', 4, all(sig('lit'), aboard('stage', 3)))] },
    hint2: ['Mỗi người vào cánh đền của mình, lội qua hồ và cùng đứng lên hai ngai.', 'Cánh còn lại không ai lội được: một người giữ nút ở sảnh để bắc cầu, người kia đẩy thùng lên ngai.', 'Xuống hầm đủ cả đội thì cổng mở, từ đó cả hai bị buộc dây.', 'Một người giữ nút cho bạn lên, rồi bạn ghì và kéo.', 'Về sảnh: hai người và một thùng ngồi ba ngai, rồi lên sàn giữa.'],
    hint3: ['Ba người ba cánh đền. {a} đi trước: ngai của {a} tắt tia cho {b}, ngai của {b} tắt tia cho {c}.', 'Cả ba cùng đứng trên ngai một lúc thì mọi cánh đều mở.', 'Xuống hầm đủ ba người thì cổng mở, từ đó cả đội bị buộc dây.', 'Một người giữ nút, hai bạn lên trước rồi ghì để kéo.', 'Về sảnh: ba người ngồi ba ngai cùng lúc, rồi chạy về sàn giữa trong 15 giây.'],
  },
} satisfies Record<string, Sketch>
