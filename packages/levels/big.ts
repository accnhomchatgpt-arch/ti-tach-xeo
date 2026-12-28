import { aboard, all, any, draw, flag, held, hold, latch, lever, not, paper, pulse, sig, timer, type Sketch } from './draw.ts'

/** Tia tắt trong `off` giây đầu của mỗi chu kỳ `every` giây. */
const blink = (id: string, every: number, off: number, from = 0) => hold(id, { clock: every, on: off, ...(from && { from }) })
const NONE = { map: '', at: {} }

const WELL = (n: number) => [latch('bridge1', lever('l1')), hold('lift1', held('b1')), timer('laser1', 1.5, held('b2')), hold('lift2', all(lever('l3'), aboard('lift2', n))), blink('laser2', 3, 1.7), hold('lift3', held('b3')), hold('lift4', held('b4'))]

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
      d.rock(1, 11, 5, 3); d.rock(6, 13, 4, 1); d.rock(10, 11, 4, 3); d.spawn(11, 1.6, 2.6, 3.6); d.crate(4.7, 11, { min: 4.5, max: 7.5 })
      pan('pan1', 6, 9, 13, 'can1'); pan('pan2', 14, 9, 13, 'can1')
      d.rock(18, 8, 14, 1); d.door('door1', 20, 14, 5); d.plate('g1', 24, 8); d.plate('g2', 25, 14); d.door('door2', 28, 8, 7)
      // Khu 2: cầu bập bênh trên vực.
      d.flag(35, 14); d.air(38, 14, 20, 4); d.add('see', { kind: 'seesaw', x: 38, y: 14, w: 20, drop: 4 }); d.plate('k1', 60, 14); d.plate('k2', 62.5, 14)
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
    hint3: ['Bên nặng đi xuống: hai bạn đứng đĩa trái để nâng một bạn ở đĩa phải.', 'Trên và dưới giữ nút mở cửa cho nhau.', 'Cầu bập bênh: từng người qua, luôn có người đứng phía đối diện làm đối trọng.', 'Hai người bên kia giữ hai nút để khóa cầu cho người cuối.', 'Ba đĩa nặng bằng nhau, và một người giữ nút dưới đất.'],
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
} satisfies Record<string, Sketch>
void [any, draw, flag, not, pulse, sig, timer]
