import { any, held, hold, latch, lever, not, pulse, sig, type Paper, type Sketch } from './draw.ts'
import { blink } from './grand.ts'
import { hall, land, rules, tips } from './rally.ts'

/** Một phòng 10 × 8 của ngôi nhà: cửa trái, cửa phải, thang lên trần, lỗ dưới sàn. */
const room = (d: Paper, x: number, y: number, doors: string) => {
  d.air(x + 1, y + 1, 8, 6)
  if (doors.includes('L')) d.air(x, y + 4, 1, 3)
  if (doors.includes('R')) d.air(x + 9, y + 4, 1, 3)
  if (doors.includes('U')) d.ladder(x + 5, y, 7)
  if (doors.includes('D')) d.ladder(x + 5, y + 7, 1)
}
const pier = (d: Paper, x: number, y: number, w: number) => d.rock(x, y, w, 36 - y)
const glow = (d: Paper, id: string, x: number, y: number, w: number, lit: 'light' | 'dark') => d.add(id, { kind: 'bridge', x, y, w, h: 1, lit })

/** Màn 97 đến 100: tách nhau ra mà vẫn phải lo cho nhau. */
export const TOYBOX4 = {
  // Một người cầm đèn. Cầu sáng chỉ có khi đèn ở gần, cầu tối chỉ có khi đèn ở xa.
  shadow: {
    id: 'shadow', name: 'Thành Phố Ánh Sáng Và Bóng Tối', lantern: 7.5,
    ...land(4, 2, (d) => {
      d.air(1, 3, 126, 33); pier(d, 1, 14, 9); d.spawn(14, 3, 5, 7); for (const [i, x, y] of [[0, 11, 14], [1, 16, 13], [2, 21, 12], [3, 26, 14]] as const) glow(d, `s${i}`, x, y, 4, 'light'); pier(d, 31, 14, 6); d.flag(34, 14)
      for (const [i, x, y] of [[0, 38, 13], [1, 43, 12], [2, 48, 12], [3, 53, 13]] as const) glow(d, `d${i}`, x, y, 4, 'dark'); d.rock(37, 23, 3, 13); d.ladder(37, 14, 9); d.rock(37, 23, 2, 13); for (const [i, x] of [[0, 40], [1, 45], [2, 50], [3, 55]] as const) glow(d, `u${i}`, x, 23, 4, 'light')
      d.add('lampA', { kind: 'lamp', x: 50, y: 9, r: 6 }); d.rock(48, 25, 2, 1); d.rock(44, 23, 1, 1); d.flip('swA', 44.5, 23); d.rock(60, 23, 3, 13); d.ladder(60, 14, 9); pier(d, 58, 14, 2); d.air(58, 20, 2, 3); pier(d, 61, 14, 6); d.flag(64, 14)
      for (const [i, x] of [[0, 67], [1, 71], [2, 74], [3, 78], [4, 81], [5, 85], [6, 88]] as const) glow(d, `t${i}`, x, 14, i === 6 ? 5 : i % 2 ? 3 : 4, i % 2 ? 'dark' : 'light'); for (const [id, x] of [['lampB', 69], ['lampC', 76], ['lampD', 83]] as const) d.add(id, { kind: 'lamp', x, y: 10, r: 4.6 }); pier(d, 93, 14, 6); d.flag(96, 14)
      d.ladder(99, 8, 6); d.rock(100, 8, 18, 1); for (let i = 0; i < 3; i++) glow(d, `e${i}`, 100 + i * 4.5 - (i % 2) * 0.5, 14, 4, 'light'); d.door('gate', 109, 8, 5); d.rock(113, 14, 14, 22); d.plate('k', 119.4, 14); d.exits(14, 121.5, 123.6, 125.7)
      d.gem('fire', [23, 9.6], [103, 6.6]); d.gem('water', [50, 14.8], [113, 6.6]); d.gem('acid', [45, 9.6], [80, 11.6]); d.gem('team', [49, 23.8], [116, 6.6])
    }),
    ...rules(() => [hold('lampA', not(lever('swA'))), blink('lampB', 4, 2.6), blink('lampC', 4, 2, 1), blink('lampD', 4, 2.6, 2), latch('gate', held('k'))]),
    ...tips(['{a} cầm đèn. Cầu vàng chỉ hiện quanh ánh đèn, nên hãy đi sát nhau.', 'Cầu tím sợ sáng: bạn đi trên cao một mình, {a} xuống đường dưới và tắt cây đèn phố giúp bạn.', 'Đoạn cuối {a} đi trên cao soi đường cho bạn đi bên dưới. Bạn ra tới bờ thì mở cửa cho {a}.']),
  },
  // Cả đội buộc dây: thả bạn xuống giếng lấy chìa, ghì chân trong gió giật, kéo nhau lên vách.
  lifeline: {
    id: 'lifeline', name: 'Sợi Dây Sinh Tử', stack: true,
    ...land(4, 2, (d) => {
      const L = (x: number, y: number, w: number) => pier(d, x, y, w)
      d.air(1, 3, 126, 33); L(1, 18, 11); d.spawn(18, 3, 5, 7); d.rock(12, 30, 4, 6); d.rock(14, 21, 2, 15); d.lever('k0', 15.2, 21); d.ladder(13, 21, 9); L(16, 18, 10); d.door('d0', 23, 18, 15); d.flag(20, 18)
      d.add('gust', { kind: 'wind', x: 27, y: 3, w: 31, h: 20, vx: -9 }); L(24, 18, 5); for (const x of [32, 38, 44, 50]) L(x, 18, 3); L(56, 18, 9); d.flag(60, 18)
      L(65, 15, 5); L(70, 12, 5); L(75, 9, 6); d.flag(78, 9); d.crumble('c0', 82.5, 10, 2); L(86, 11, 5); d.crumble('c1', 92.5, 12, 2); L(96, 13, 5); d.crumble('c2', 102.5, 15, 2); L(106, 17, 5); L(111, 18, 16); d.exits(18, 119, 121.5, 124)
      d.gem('fire', [36.5, 15.6], [83.5, 8.4]); d.gem('water', [48.5, 15.6], [93.5, 10.4]); d.gem('acid', [54.4, 15.6], [103.5, 13.4]); d.gem('team', [13, 28.8], [73, 6.4])
    }),
    ...rules(() => [hold('d0', lever('k0')), blink('gust', 4, 1.6)], { rope: 7.5 }),
    ...tips(['Bạn ghì chân ở miệng giếng, mình thả người xuống gạt cần rồi giữ nhảy để leo dây lên.', 'Cả hai cùng rơi xuống giếng thì trèo thang, đứng lên đầu nhau mà ra. Gió giật thì ghì chân ngay, hết gió hãy nhảy. Lỡ có ai bị thổi bay thì ghì lại mà kéo.', 'Vách cao: đứng lên đầu nhau, người lên trước ghì dây cho người sau leo.', 'Ván mục chỉ chịu được chốc lát, qua lần lượt và giữ dây cho nhau.']),
  },
  // Cẩu nam châm: bạn lái, mình treo lủng lẳng; hút thùng sắt; nhả tay đúng lúc để ném nhau đi.
  magnet: {
    id: 'magnet', name: 'Nam Châm Khổng Lồ',
    ...land(4, 2, (d) => {
      d.air(1, 3, 126, 33); pier(d, 1, 14, 17); d.spawn(14, 2.6, 4.4, 6.2); d.plate('a0', 8.4, 14); d.plate('a1', 11, 14); d.add('m0', { kind: 'magnet', x: 14, y: 5, r: 9, to: { x: 35, y: 5 }, speed: 5 }); pier(d, 32, 14, 32); d.plate('b0', 43, 14); d.plate('b1', 45.6, 14); d.flag(51.6, 14)
      d.rock(59, 11, 2, 3); d.rock(58, 13, 1, 1); d.rock(61, 13, 1, 1); d.crate(55.5, 14, { min: 54.5, max: 57.5 }); d.plate('c0', 48.8, 14); d.add('m1', { kind: 'magnet', x: 55.5, y: 7, r: 7, to: { x: 63.5, y: 7 }, speed: 3 }); d.plate('box', 63.5, 14, true); d.door('d1', 66, 14, 11); d.flag(69, 14)
      pier(d, 64, 14, 14); d.plate('e1', 67, 14); d.plate('e0', 70.4, 14); d.add('m2', { kind: 'magnet', x: 76.4, y: 5, r: 8.6, to: { x: 86.4, y: 5 }, speed: 8.5 }); pier(d, 88, 14, 39); d.lever('u0', 100, 14); d.bridge('span', 78, 14, 10); d.exits(14, 118, 120.5, 123)
      d.rock(82, 20, 4, 1); d.gem('fire', [24, 9], [92, 9]); d.gem('water', [28, 9], [106, 11.6]); d.gem('acid', [20, 9], [111, 11.6]); d.gem('team', [60, 9.4], [84, 18.6])
    }),
    ...rules(() => [hold('m0', any(held('a1'), held('b1'))), hold('m0.right', any(held('a1'), held('b1'))), hold('m0.left', any(held('a0'), held('b0'))), hold('m1', held('c0')), hold('m1.right', held('c0')), hold('m1.left', not(held('c0'))), latch('d1', held('box', 'crate')), hold('m2', held('e0')), hold('m2.right', held('e0')), hold('m2.left', held('e1')), hold('span', lever('u0'))]),
    ...tips(['Bạn đứng dưới nam châm, mình giẫm nút bên phải: hút lên và chở sang. Nhả nút là bạn rơi!', 'Sang trước thì lái cẩu về đón bạn: nút trái gọi cẩu về, nút phải hút và chở.', 'Thùng sắt cũng bị hút: chở nó qua bậc đá rồi thả xuống nút.', 'Cẩu cuối chạy rất nhanh: nhả nút lúc đang chạy thì bạn văng qua vực.']),
  },
  // Các căn phòng đổi chỗ cho nhau; người ngoài bấm, người trong đi theo phòng.
  house: {
    id: 'house', name: 'Ngôi Nhà Dịch Chuyển',
    ...land(4, 2, (d) => {
      const ring = (names: string[], spots: [number, number][], doors: string[], drive: string, seconds: number) => names.forEach((id, i) => { const [x, y] = spots[i]!; room(d, x, y, doors[i]!); d.add(id, { kind: 'cabin', x, y, w: 10, h: 8, drive, seconds, stops: spots.map((_, k) => { const [u, v] = spots[(i + k) % spots.length]!; return { x: u, y: v } }) }) })
      hall(d, 1, 19, 17, 24); d.spawn(24, 6, 8, 10); d.plate('k0', 2.6, 24); ring(['ra', 'rb', 'rc', 'rd'], [[20, 9], [30, 9], [30, 17], [20, 17]], ['LR', 'RD', 'LU', 'L'], 'shift', 1.4)
      hall(d, 40, 14, 9, 16); d.plate('k1', 45, 16); d.flag(49, 16)
      ring(['qa', 'qb', 'qc', 'qd'], [[54, 9], [70, 9], [70, 22], [54, 22]], ['LR', 'LR', 'LR', 'LR'], 'tram', 1.8); d.pool('F', 58, 16, 2); d.pool('W', 74, 16, 2); d.pool('A', 74, 29, 2); d.air(64, 9, 6, 27)
      hall(d, 80, 47, 6, 16); d.flag(84, 16); d.rock(90, 14, 4, 2); d.air(98, 16, 4, 20); d.rock(98, 10, 3, 1); d.air(105, 16, 5, 4); d.ladder(105, 16, 4); d.exits(16, 118, 120.5, 123); d.rock(110, 13, 4, 1)
      d.gem('fire', [24, 13], [58, 14.4]); d.gem('water', [37, 13], [75, 14.4]); d.gem('acid', [23, 21], [75, 27.4]); d.gem('team', [108.5, 18.6], [112, 11.6])
    }),
    ...rules(() => [pulse('shift', 0.2, any(held('k0'), held('k1'))), hold('tram', { clock: 5, on: 0.3, from: 2 })]),
    ...tips(['Mỗi lần giẫm nút, bốn căn phòng dời một chỗ. Người trong phòng đi theo phòng.', 'Chỉ có một căn phòng nối thang lên tầng trên, và chỉ khi nó nằm đúng chỗ. Mở bản đồ mà nhìn!', 'Ai ra được tầng trên thì giẫm nút trên đó đưa bạn lên.', 'Ba toa phòng cuối đổi chỗ theo nhịp: vào toa, đợi nó chạy, rồi ra cửa bên kia.']),
  },
} satisfies Record<string, Sketch>
void latch; void sig
