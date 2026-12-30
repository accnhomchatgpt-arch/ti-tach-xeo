import { aboard, all, always, any, held, hold, latch, lever, not, pulse, timer, type Paper, type Sketch } from './draw.ts'
import { blink } from './grand.ts'
import { block, gate, gulf, hall, land, lift, post, rings, rules, tips, trapdoor, type Chase } from './rally.ts'

/** Cửa một bên có một (đội ba người: hai) nút, bên kia có một nút: ai cũng qua được, người cuối nhờ bạn đã qua. */
export const relay = (door: string, near: [string, string], far: string, three: boolean) => hold(door, any(three ? all(held(near[0]), held(near[1])) : any(held(near[0]), held(near[1])), held(far)))
const beams = (d: Paper, at: Record<string, [number, number, number, number, 'down' | 'left' | 'right']>) => { for (const [id, [x, y, w, h, dir]] of Object.entries(at)) d.beam(id, x, y, w, h, dir) }

/** Vòng 3, màn 61 đến 68. */
export const ROUND3 = {
  // Parkour: hai tầng phố toàn bệ bật, nhảy hụt thì bị hất ngược về.
  trampolines: {
    id: 'trampolines', name: 'Phố Lò Xo',
    ...land(3, 2, (d) => {
      hall(d, 1, 49, 20, 31); d.spawn(31, 3, 5, 7); d.spring('a0', 10, 31, 2, 4, 8); gulf(d, 12, 31, 13, 36); post(d, 16, 31, 5, 36); d.spring('a1', 19, 31, 2, 4, 8)
      d.plate('low1', 28, 31); d.plate('low2', 30.4, 31); d.spring('sp1', 33, 31, 2, 9.5); block(d, 36, 31, 9, 8); d.plate('top', 38, 23); d.rock(45, 20, 5, 11)
      d.air(41, 4, 9, 16); d.spring('up1', 43, 23, 2, 13, 3); hall(d, 50, 44, 4, 13); d.flag(53, 13); d.board('b0', 60, 6, 'Hụt thì về chỗ cũ')
      d.spring('b1', 57, 13, 2, 3, 8); d.air(59, 13, 4, 3); d.spring('n0', 59, 16, 4, 4.5, -8); d.spring('b2', 66, 13, 2, 5.5, 8); block(d, 69, 13, 2, 4); d.spring('b3', 77, 13, 2, 3.5, -8); d.board('b', 78, 7, 'Lò xo dỗi')
      d.plate('k1', 82, 13); d.door('d2', 86, 13, 9); d.plate('k2', 88, 13); d.exits(13, 89.6, 91.3, 93)
      d.gem('fire', [18.5, 27], [61, 14.6]); d.gem('water', [41, 21.4], [70, 6.6]); d.gem('acid', [46.5, 10], [74, 11.6]); d.gem('team', [14, 26.4], [84, 9.6])
    }),
    ...rules((three) => [relay('sp1', ['low1', 'low2'], 'top', three), timer('d2', 1.6, any(held('k1'), held('k2')))]),
    ...tips(['Bệ bật nối nhau: cứ giữ hướng là bay tiếp.', 'Bạn giữ nút thì bệ lớn mới bật. Lên rồi giẫm nút trên đó cho bạn.', 'Cửa cuối mở thêm một chút sau khi bạn nhả nút: chạy nhanh!'], ['Bệ bật nối nhau: cứ giữ hướng là bay tiếp.', 'Hai bạn giữ nút thì bệ lớn mới bật. Lên rồi giẫm nút trên đó cho hai bạn.', 'Cửa cuối mở thêm một chút sau khi bạn nhả nút: chạy nhanh!']),
  },
  // Bẫy: hành lang im lặng, rồi tường gai đuổi, rồi sàn "an toàn" sập.
  silence: {
    id: 'silence', name: 'Yên Ắng Quá',
    fog: { when: held('wake'), from: 8, to: 112, speed: 4, chase: { look: 'spikes', top: 3, bottom: 18 } } satisfies Chase,
    ...land(4, 2, (d) => {
      hall(d, 1, 126, 3, 13); d.spawn(13, 4, 6, 8); d.board('b0', 14, 7, 'Suỵt…'); d.board('b1', 22, 7, 'Đi nhẹ thôi'); d.flag(28, 13); d.zone('wake', 37, 13, 2, 10); d.board('b2', 42, 5, 'CHẠY!!!')
      block(d, 44, 13, 2, 2); d.air(49, 13, 3, 5); d.air(57, 13, 8, 5); for (let i = 0; i < 4; i++) d.crumble(`c${i}`, 57 + i * 2, 13, 2)
      d.plate('ga', 71.5, 13); d.plate('ga2', 69, 13); d.door('g1', 74, 13, 10); d.plate('gb', 77.5, 13); block(d, 82, 13, 3, 2); d.air(88, 13, 7, 5); d.rock(91, 11, 1, 7); block(d, 101, 13, 2, 2)
      d.flag(114, 13); d.board('b3', 121, 6, 'Hết rồi. Nghỉ đi'); trapdoor(d, 'floor', 118, 13, 6); d.air(118, 14, 6, 8); d.zone('boo', 122, 13, 3, 4)
      hall(d, 82, 44, 22, 31); d.board('b4', 112, 25, 'Lần này thật'); d.zone('hu', 107, 31, 1.5, 9); gate(d, 'slam', 104, 31, 9); block(d, 98, 31, 2, 2); d.exits(31, 85, 88, 91)
      d.gem('fire', [18, 11.6], [102, 9.6]); d.gem('water', [32, 11.6], [121, 26]); d.gem('acid', [61, 10.6], [99, 27.6]); d.gem('team', [83.5, 9.4], [124.5, 29.6])
    }),
    ...rules((three) => [relay('g1', ['ga', 'ga2'], 'gb', three), latch('trap', held('boo')), hold('floor', not({ signal: 'trap' })), pulse('hù', 1.6, held('hu')), hold('slam', not({ signal: 'hù' }))]),
    ...tips(['Đứng đủ cả đội ở cờ rồi hãy đi tiếp.', 'Tường gai đuổi theo: chạy sang phải, đừng quay lại.', 'Cửa giữa đường: một bạn giữ nút cho bạn qua, bạn qua rồi giữ nút bên kia.'], ['Đứng đủ cả đội ở cờ rồi hãy đi tiếp.', 'Tường gai đuổi theo: chạy sang phải, đừng quay lại.', 'Cửa giữa đường: hai bạn giữ nút cho bạn thứ ba qua, bạn đó giữ nút bên kia.']),
  },
  // Nền di chuyển: ba bánh răng, bánh giữa phải có người đạp.
  gears: {
    id: 'gears', name: 'Leo Bánh Răng',
    ...land(3, 2, (d) => {
      hall(d, 1, 35, 17, 31); d.spawn(31, 3, 5, 7); d.air(15, 31, 13, 5); d.wheel('low', { x: 20.5, y: 26, r: 5, turn: 11 }, 4, 3); block(d, 28, 31, 10, 8); d.plate('kick1', 31, 23); d.plate('kick2', 34, 23); d.air(28, 17, 10, 6)
      d.air(38, 3, 20, 33); d.wheel('mid', { x: 48, y: 18, r: 8, turn: 15 }, 5, 3); d.air(58, 3, 9, 9); d.plate('kick3', 60, 12); d.flag(63.5, 12)
      d.air(67, 3, 27, 33); d.wheel('high', { x: 77, y: 16, r: 7, turn: 13 }, 4, 3); d.rock(88, 24, 7, 12); beams(d, { z0: [80, 3, 2, 11, 'down'] }); d.exits(24, 89.4, 91.2, 93)
      d.gem('fire', [21, 19.4], [91, 21]); d.gem('water', [48, 17], [58.6, 9.6]); d.gem('acid', [77, 7.4], [30, 19.4]); d.gem('team', [77, 16], [54.6, 27])
    }),
    ...rules((three) => [...[0, 1, 2, 3, 4].map((i) => relay(`mid${i}`, ['kick1', 'kick2'], 'kick3', three)), blink('z0', 6.5, 4)]),
    ...tips(['Chờ buồng nào xuống thấp thì bước lên, giữ chân đứng yên.', 'Bánh giữa chỉ quay khi có bạn đạp. Sang được thì đạp máy bên đó đón bạn.', 'Bánh cuối: buồng qua được tia chớp, buồng không. Nhìn nhịp mà chọn buồng.'], ['Chờ buồng nào xuống thấp thì bước lên, giữ chân đứng yên.', 'Bánh giữa chỉ quay khi hai bạn cùng đạp. Sang được thì đạp máy bên đó đón hai bạn.', 'Bánh cuối: buồng qua được tia chớp, buồng không. Nhìn nhịp mà chọn buồng.']),
  },
  // Kéo đẩy: thùng to làm lá chắn, làm bậc, làm vé lên tàu.
  cargo: {
    id: 'cargo', name: 'Hàng Dễ Vỡ', stack: true, toss: true,
    ...land(3, 1, (d) => {
      hall(d, 1, 94, 2, 13); d.spawn(13, 3, 5, 7); d.crate(11, 13, { min: 10, max: 32.5, heavy: 2 }); beams(d, { ray: [13, 12, 20, 1, 'left'], z1: [18, 2, 2, 8, 'down'] }); d.board('b0', 8, 6, 'Núp sau thùng!')
      d.flag(37, 13); d.crate(43, 13, { min: 41.5, max: 48.5, heavy: 2 }); block(d, 49, 13, 9, 3); d.ladder(57, 10, 3); d.crate(53, 10, { min: 52, max: 58.6, heavy: 2 }); d.plate('scale', 58.6, 13, true); d.door('d1', 62, 13, 11)
      d.crate(66.5, 13, { min: 65.6 }); gulf(d, 70, 13, 13, 18); lift(d, 'ship', 70, 13, 6, [77, 13], 3); d.board('b1', 76, 6, 'Đủ hàng, đủ người mới chạy'); d.flag(85.4, 13); d.exits(13, 88.6, 90.8, 93)
      d.gem('fire', [25, 10.2], [79, 10]); d.gem('water', [50, 7.6], [87, 10.4]); d.gem('acid', [56, 7.6], [73, 10]); d.gem('team', [34.5, 8.6], [60, 11.6])
    }),
    ...rules((three) => [latch('d1', held('scale', 'crate')), latch('ship', aboard('ship', three ? 4 : 3))]),
    ...tips(['Thùng ghi x2 phải hai bạn cùng đẩy. Đi sát sau thùng thì tia không chạm được.', 'Đẩy thùng tới vách rồi trèo lên. Đẩy tiếp thùng trên cao rơi trúng nút.', 'Tàu chỉ chạy khi có thùng và cả đội trên tàu.']),
  },
  // Vượt chướng ngại vật: cửa sập theo nhịp, sàn mất theo nhịp, rồi hai làn mở cửa cho nhau.
  slamdoors: {
    id: 'slamdoors', name: 'Cửa Sập Rầm Rầm',
    ...land(2, 2, (d) => {
      hall(d, 1, 62, 3, 13); d.spawn(13, 3, 5, 7); for (const [i, x] of [12, 18, 24].entries()) d.door(`s${i}`, x, 13, 10); beams(d, { e0: [13, 12, 5, 1, 'right'], e1: [19, 12, 5, 1, 'right'] }); d.flag(29, 13)
      d.beam('w0', 37, 3, 2, 10, 'down'); d.door('s3', 41, 13, 10); d.beam('w1', 44, 3, 2, 10, 'down'); d.door('s4', 48, 13, 10)
      d.air(55, 13, 7, 18); for (const [i, y] of [13, 19, 25].entries()) d.bridge(`v${i}`, 55, y, 7); d.beam('w2', 55, 22, 7, 1, 'left')
      hall(d, 1, 54, 20, 31); d.rock(24, 25, 24, 1); d.ladder(48, 25, 6); d.rock(49, 25, 2, 1)
      d.plate('a1', 45, 31); d.plate('a1b', 42.5, 31); d.door('u1', 41, 25, 5); d.plate('b1', 37.5, 25); d.door('l1', 39, 31, 5); d.plate('a2', 35, 31); d.plate('a2b', 33.5, 31); d.door('u2', 31, 25, 5); d.plate('b2', 27.5, 25); d.door('l2', 28, 31, 5)
      d.flag(20, 31); d.door('s5', 16, 31, 11); d.door('s6', 12, 31, 11); d.exits(31, 3, 5.5, 8)
      d.gem('fire', [15.5, 9.6], [36, 22.4]); d.gem('water', [21.5, 9.6], [30, 29.6]); d.gem('acid', [46.6, 9.6], [26, 23.4]); d.gem('team', [58.5, 29.6], [14.5, 27.6])
    }),
    ...rules((three) => { const low = (a: string, b: string) => (three ? all(held(a), held(b)) : any(held(a), held(b))); return [blink('s0', 3, 1.5), blink('s1', 3, 1.5, 0.8), blink('s2', 3, 1.5, 1.6), blink('e0', 3, 1.9), blink('e1', 3, 1.9, 0.8), blink('w0', 2.4, 1.2), blink('s3', 3, 1.5), blink('w1', 2.4, 1.2, 1.2), blink('s4', 3, 1.5, 1.5),
      blink('v0', 3, 1.8), blink('v1', 3, 1.8, 1), blink('v2', 3, 1.8, 2), blink('w2', 3, 2), hold('u1', low('a1', 'a1b')), hold('l1', held('b1')), hold('u2', low('a2', 'a2b')), hold('l2', held('b2')), blink('s5', 2.4, 1.2), blink('s6', 2.4, 1.2, 0.8)] }),
    ...tips(['Cửa sập đều nhịp: đếm rồi hãy chạy.', 'Sàn trong giếng cũng biến mất theo nhịp, cứ để rơi từng tầng.', 'Tầng dưới: một bạn đi trên, một bạn đi dưới, giữ nút mở cửa cho nhau.'], ['Cửa sập đều nhịp: đếm rồi hãy chạy.', 'Sàn trong giếng cũng biến mất theo nhịp, cứ để rơi từng tầng.', 'Tầng dưới: một bạn đi trên, hai bạn đi dưới, giữ nút mở cửa cho nhau.']),
  },
  // Buộc dây: kiệu nhau lên vách rồi kéo bạn lên, thả bạn xuống vực gạt cần, đu qua dãy vòng.
  anchor: {
    id: 'anchor', name: 'Mỏ Neo Sống', stack: true,
    ...land(3, 1, (d) => {
      hall(d, 1, 94, 1, 13); d.spawnAt([3, 13], [5, 13], [7, 13]); block(d, 13, 13, 9, 3); gulf(d, 22, 13, 3, 18); d.rock(25, 12, 4, 6)
      gulf(d, 34, 13, 4, 18); d.rock(34, 17, 2, 1); d.lever('lv', 35, 17); d.door('d1', 45, 13, 12); d.flag(49, 13)
      gulf(d, 54, 13, 14, 18); rings(d, 'r', [56, 10.2], [59, 9.4, 1], [62, 9.4, 1], [65, 10.2]); d.flag(72, 13)
      d.ice(76, 13, 3); gulf(d, 81, 13, 3, 18); d.exits(13, 87, 89.5, 92)
      d.gem('fire', [18, 7.6], [63.5, 11.4]); d.gem('water', [23.5, 9.6], [82.5, 10.4]); d.gem('acid', [36.8, 15.6], [57.5, 11.4]); d.gem('team', [30, 10.4], [60.5, 8])
    }),
    ...rules(() => [always('rope'), latch('d1', lever('lv'))], { rope: 5 }),
    ...tips(['Trèo lên đầu bạn để lên vách, rồi ghì cho bạn leo dây lên.', 'Cần gạt ở dưới vực: bạn ghì làm mỏ neo, mình thả xuống gạt rồi leo dây về.', 'Tới dãy vòng thì từng người một, vòng cam giữ ba giây là rơi.']),
  },
  // Thời gian: nước dâng, leo sáu tầng tháp.
  flood: {
    id: 'flood', name: 'Nước Dâng Tới Cổ',
    fog: { when: held('go'), from: 78, to: 17, speed: 0.4 },
    ...land(2, 4, (d) => {
      d.air(1, 3, 62, 65); const slab = (y: number, x0: number, x1: number) => d.rock(x0, y, x1 - x0, 2)
      d.spawn(68, 6, 8, 10); d.board('b0', 14, 63, 'Ai vặn vòi nước vậy?'); d.zone('go', 18, 68, 2, 7); block(d, 26, 68, 2, 2); block(d, 36, 68, 3, 1); block(d, 39, 68, 2, 2)
      slab(59, 1, 56); d.ladder(56, 59, 9); d.air(40, 59, 4, 2); d.crumble('c0', 40, 59, 2); d.crumble('c1', 42, 59, 2); block(d, 24, 59, 2, 2)
      slab(50, 11, 63); d.rock(8, 57, 2, 1); d.rock(4, 55, 2, 1); d.rock(8, 53, 2, 1); d.rock(5, 51, 2, 1)
      d.plate('a1', 26, 50); d.plate('a2', 23, 50); d.door('d1', 29, 50, 7); d.plate('a3', 34, 50); block(d, 46, 50, 2, 2)
      slab(41, 1, 56); d.spring('sp', 58, 50, 3, 10.5); d.air(34, 41, 3, 2); block(d, 44, 41, 2, 2); block(d, 18, 41, 2, 2); d.crumble('c2', 34, 41, 3)
      d.flag(12.6, 41); slab(32, 7, 63); d.ladder(6, 32, 9); block(d, 20, 32, 2, 2); block(d, 34, 32, 2, 1)
      slab(23, 1, 50); for (const [i, [x, y]] of ([[56, 30], [60, 28], [56, 26], [52, 24]] as const).entries()) d.crumble(`k${i}`, x, y, 2)
      d.plate('b1', 38, 23); d.plate('b2', 41, 23); d.door('d2', 35, 23, 7); d.plate('b3', 29, 23)
      slab(14, 10, 63); d.spring('sp2', 4, 23, 3, 11); d.exits(14, 40, 44, 48)
      d.gem('fire', [48, 65.6], [47, 47.4]); d.gem('water', [15, 57.6], [19, 37.4]); d.gem('acid', [35.5, 39.6], [21, 28.4]); d.gem('team', [24.8, 55.4], [55, 12.4])
    }),
    ...rules((three) => [relay('d1', ['a1', 'a2'], 'a3', three), relay('d2', ['b1', 'b2'], 'b3', three)]),
    ...tips(['Nước dâng từ từ nhưng không dừng: cứ đi lên.', 'Gặp cửa thì một bạn giữ nút, bạn qua rồi giữ nút bên kia.', 'Bậc có vết nứt sập ngay sau khi giẫm.'], ['Nước dâng từ từ nhưng không dừng: cứ đi lên.', 'Gặp cửa thì hai bạn giữ nút, bạn thứ ba qua rồi giữ nút bên kia.', 'Bậc có vết nứt sập ngay sau khi giẫm.']),
  },
  // Giải đố ánh sáng: dọn thùng chắn sáng, xoay gương, một tia sáng hai cửa.
  lighthouse: {
    id: 'lighthouse', name: 'Xin Tí Ánh Sáng',
    ...land(3, 1, (d) => {
      hall(d, 1, 94, 3, 13); d.spawn(13, 4, 6, 8); d.add('l1', { kind: 'light', x: 1, y: 12, dir: 'right' }); d.crate(12, 13, { min: 11, heavy: 2 }); d.air(16, 13, 3, 3); d.ladder(18, 13, 3); d.eye('e1', 23, 12); d.door('d1', 25, 13, 10); d.flag(28, 13)
      d.add('l2', { kind: 'light', x: 27, y: 4, dir: 'right' }); d.add('m1', { kind: 'mirror', x: 39, y: 4, at: '\\', idle: true }); d.add('m2', { kind: 'mirror', x: 39, y: 12, at: '\\' }); d.plate('t1', 34, 13); d.plate('t2', 36.4, 13); d.crate(43, 13, { min: 41.6 }); d.air(46, 13, 3, 3); d.ladder(48, 13, 3); d.eye('e2', 52, 12); d.door('d2', 54, 13, 10); d.lever('fix', 57, 13); d.flag(60, 13)
      d.air(62, 1, 15, 1); d.air(71, 2, 1, 1); d.air(76, 2, 1, 1); d.add('l3', { kind: 'light', x: 62, y: 1, dir: 'right' }); d.add('m3', { kind: 'mirror', x: 76, y: 1, at: '\\' }); d.rock(68, 8, 14, 1); d.air(76, 8, 1, 1); d.bridge('glass', 76, 8, 1); d.ladder(67, 8, 5); d.eye('eDown', 76, 12); d.door('dn', 72, 13, 4); d.door('up', 73, 8, 5)
      d.add('m4', { kind: 'mirror', x: 71, y: 1, at: '\\', idle: true }); d.eye('eUp', 71, 7); d.plate('sw1', 79, 13); d.plate('sw2', 81, 13); d.lever('open', 80, 8); d.door('out', 84, 13, 10); d.exits(13, 88, 90.3, 92.6)
      d.gem('fire', [17.4, 14.6], [74.6, 11.6]); d.gem('water', [47.4, 14.6], [78.5, 6.4]); d.gem('acid', [30, 9.6], [69.4, 6.4]); d.gem('team', [22, 9.6], [86, 9.6])
    }),
    ...rules((three) => [always('glass'), hold('d1', held('e1')), latch('kept', lever('fix')), hold('m1', any({ signal: 'kept' }, three ? all(held('t1'), held('t2')) : any(held('t1'), held('t2')))), hold('d2', held('e2')), hold('m4', three ? all(held('sw1'), held('sw2')) : any(held('sw1'), held('sw2'))), hold('up', held('eUp')), latch('out', lever('open')), hold('dn', held('eDown'))]),
    ...tips(['Ánh sáng chiếu vào con mắt thì cửa mở. Thùng chắn sáng: đẩy nó xuống hố.', 'Một bạn giữ nút cho gương hiện ra, bạn kia dọn thùng rồi đi gạt cần giữ gương.', 'Đoạn cuối chỉ có một tia sáng: bạn đi dưới giữ nút thì sáng chuyển lên cửa trên, bạn trên kia gạt cần mở lối ra.'], ['Ánh sáng chiếu vào con mắt thì cửa mở. Thùng chắn sáng: đẩy nó xuống hố.', 'Hai bạn giữ nút cho gương hiện ra, bạn thứ ba dọn thùng rồi đi gạt cần giữ gương.', 'Đoạn cuối chỉ có một tia sáng: hai bạn đi dưới giữ nút thì sáng chuyển lên cửa trên, bạn trên kia gạt cần mở lối ra.']),
  },
} satisfies Record<string, Sketch>
