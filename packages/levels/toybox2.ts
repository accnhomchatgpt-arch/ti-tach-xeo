import { any, held, hold, latch, lever, not, timer, type Paper, type Sketch } from './draw.ts'
import { blink } from './grand.ts'
import { block, gulf, hall, land, rules, tips } from './rally.ts'
import { relay } from './rally3.ts'

const fan = (d: Paper, id: string, x: number, y: number, w: number, h: number, vx: number, vy = 0) => d.add(id, { kind: 'wind', x, y, w, h, ...(vx && { vx }), ...(vy && { vy }) })
const zero = (d: Paper, id: string, x: number, y: number, w: number, h: number) => d.add(id, { kind: 'gravity', x, y, w, h })
const press = (d: Paper, id: string, x: number, y: number, w: number, h: number) => d.add(id, { kind: 'beam', x, y, w, h, dir: 'down', look: 'press' })

/** Màn 89 đến 92: sàn, đường, trời đất đều không chịu đứng yên. */
export const TOYBOX2 = {
  // Sàn nháy theo nhịp, sàn của bạn là bóng của mình, cầu mỏng, tháp khối nháy.
  vanish: {
    id: 'vanish', name: 'Sàn Nhà Biết Biến Mất',
    ...land(3, 2, (d) => {
      d.air(1, 3, 32, 11); d.spawn(14, 3, 5, 7); d.air(9, 14, 19, 19); d.ladder(9, 14, 19); d.air(2, 28, 7, 5); d.add('v0', { kind: 'veil', x: 2, y: 28, w: 6, h: 5 })
      for (const [i, x, y] of [[0, 11, 14], [1, 15, 13], [2, 19, 12], [3, 23, 13]] as const) d.bridge(`a${i}`, x, y, 3); d.flag(30.4, 14)
      d.air(33, 3, 27, 30); d.rock(33, 12, 2, 2); d.rock(35, 10, 2, 1); d.rock(33, 14, 1, 19); d.rock(33, 17, 4, 16); d.ladder(37, 17, 16)
      for (let i = 0; i < 4; i++) { d.bridge(`u${i}`, 38 + i * 5, 10, 4); d.bridge(`l${i}`, 38 + i * 5, 17, 4) }
      for (let i = -1; i < 5; i++) { d.zone(`zu${i}`, i < 0 ? 33 : 38 + i * 5, 10, 5, 7); d.zone(`zl${i}`, i < 0 ? 33 : 38 + i * 5, 17, 5, 5.5) }
      d.rock(58, 10, 2, 1); d.rock(58, 16, 2, 17); d.rock(60, 14, 7, 19); d.air(60, 3, 35, 11); d.flag(63, 14); d.air(67, 14, 11, 22); d.add('thin', { kind: 'bridge', x: 67, y: 14, w: 11, h: 1, crumble: true, bear: 1 })
      d.zone('low', 78, 14, 17, 2); d.zone('top', 86, 4, 9, 2); d.bridge('k0', 81, 12, 3); d.bridge('k1', 84, 10, 3); d.bridge('k2', 79, 8, 3); d.bridge('k3', 83, 6, 3); d.rock(87, 4, 8, 1); d.air(78, 1, 17, 3); d.exits(4, 89, 91.2, 93.4)
      d.gem('fire', [20.5, 9.6], [40, 7.6]); d.gem('water', [12.5, 31.6], [50, 14.6]); d.gem('acid', [24.5, 10.4], [72, 11.6]); d.gem('team', [4, 31.6], [92, 12.6])
    }),
    ...rules(() => [blink('a0', 4, 2.4), blink('a1', 4, 2.4, 2), blink('a2', 4, 2.4), blink('a3', 4, 2.4, 2),
      ...[0, 1, 2, 3].flatMap((i) => [timer(`u${i}`, 0.25, any(...[-1, 0, 1].map((k) => held(`zl${i + k}`)))), timer(`l${i}`, 0.25, any(...[-1, 0, 1].map((k) => held(`zu${i + k}`))))]),
      hold('k0', any(held('low'), held('top'))), blink('k1', 3.6, 2.2), blink('k2', 3.6, 2.2, 1.8), blink('k3', 3.6, 2.2)]),
    ...tips(['Hai loại sàn thay nhau hiện. Đếm nhịp rồi hãy bước, rơi thì leo thang lên lại.', 'Chia hai tầng: sàn của bạn chỉ có khi mình đi ngay bên trên hoặc bên dưới. Đi song song nhé!', 'Cầu mỏng chỉ chịu được một người.', 'Bậc đầu của tháp chỉ hiện khi có người đứng dưới hoặc đã có người lên tới đỉnh.']),
  },
  // Thùng lăn từ tầng trên xuống, băng chuyền chạy ngược, máy ép.
  conveyor: {
    id: 'conveyor', name: 'Đường Băng Hỗn Loạn',
    ...land(3, 2, (d) => {
      hall(d, 1, 94, 25, 33); d.spawn(33, 3, 5, 7); gulf(d, 13, 33, 3, 36); d.air(1, 13, 94, 8); d.air(1, 2, 94, 8); d.air(1, 10, 6, 3); d.air(87, 21, 8, 4)
      const belt = (id: string, x: number, y: number, w: number, speed: number) => d.add(id, { kind: 'belt', x, y, w, speed })
      belt('b0', 20, 33, 26, -3); belt('b1', 58, 33, 22, -3); for (const x of [28, 50, 70]) d.rock(x, 31, 3, 1); d.ladder(84, 21, 12); d.flag(82, 21)
      belt('b2', 12, 21, 20, 3); d.rock(66, 19, 3, 1); d.plate('s0', 67.5, 19); belt('fast', 53, 21, 10, 8); d.rock(48, 19, 3, 1); d.plate('s1', 49.5, 19); press(d, 'p0', 38, 13, 3, 8); d.rock(33, 19, 3, 1); d.rock(18, 19, 3, 1); d.ladder(9, 10, 11); d.flag(11, 10)
      belt('b3', 18, 10, 18, -3); belt('b4', 50, 10, 16, -3); d.rock(26, 8, 3, 1); d.rock(44, 8, 3, 1); d.rock(60, 8, 3, 1); press(d, 'p1', 39, 2, 3, 8); press(d, 'p2', 54, 2, 3, 8); d.rock(71, 5, 16, 1)
      for (let i = 0; i < 5; i++) d.ball(73.5 + i * 2.6, 5, 0.45, { deadly: true, go: `g${i}`, vx: -3 }); d.exits(10, 89, 91.2, 93.4)
      d.gem('fire', [29.5, 29.6], [27.5, 6.6]); d.gem('water', [51.5, 29.6], [19.5, 17.6]); d.gem('acid', [71.5, 29.6], [61.5, 6.6]); d.gem('team', [3, 8.6], [79, 3.6])
    }),
    ...rules((three) => [blink('p0', 3, 1.7), blink('p1', 3, 1.7), blink('p2', 3, 1.7, 1.5), hold('brake', any(held('s0'), held('s1'))), hold('fast', not({ signal: 'brake' })), ...(three ? [] : []), ...[0, 1, 2, 3, 4].map((i) => blink(`g${i}`, 12, 0.3, 12 - i * 2.2))]),
    ...tips(['Thùng lăn chạm là gặp nạn. Nhảy qua, hoặc đứng trên bệ cao cho thùng chui bên dưới.', 'Băng chuyền giữa chạy nhanh hơn người: một bạn đứng nút phanh cho bạn kia qua, qua rồi thì phanh lại đón bạn.', 'Máy ép có nhịp: đợi nó nhấc lên rồi chạy.']),
  },
  // Trọng lực: ngã lên trần, đi hai mặt, căn phòng lật theo nhịp, bạn cầm cần gạt lật trời đất.
  upside: {
    id: 'upside', name: 'Thế Giới Đảo Ngược',
    ...land(4, 2, (d) => {
      hall(d, 1, 24, 12, 33); d.spawn(33, 3, 5, 7); zero(d, 'g0', 11, 12, 11, 21); d.rock(14, 12, 2, 2); d.rock(24, 20, 9, 13); d.air(24, 12, 9, 8); d.air(22, 12, 3, 21); d.rock(25, 20, 8, 13); d.flag(29, 20)
      hall(d, 33, 31, 4, 20); d.plate('s0', 34, 20); zero(d, 'gs', 36, 4, 3, 16); zero(d, 'g1', 39, 4, 21, 7); d.plateUp('c1', 42.5, 4); d.door('e1', 47, 11, 7); d.door('d1', 45, 20, 9); d.rock(39, 11, 23, 1); d.plate('f1', 49, 20); d.door('d2', 53, 20, 8); d.plateUp('c2', 51.5, 4); d.door('e2', 56, 11, 7); d.plate('f2', 57, 20); d.air(60, 4, 4, 16); d.rock(44, 4, 1, 1); d.flag(62, 20)
      hall(d, 64, 31, 8, 20); zero(d, 'flip', 68, 8, 24, 12); gulf(d, 72, 20, 5, 36); d.beam('t0', 79, 8, 5, 1, 'right'); d.rock(78, 8, 1, 2); d.rock(84, 8, 1, 2); gulf(d, 86, 20, 4, 36); d.flag(94, 20)
      hall(d, 95, 32, 5, 20); d.flip('z', 98, 20); zero(d, 'g3', 102, 5, 19, 15); for (const [id, x, y] of [['q0', 104, 19], ['q1', 108, 5], ['q2', 112, 19], ['q3', 116, 5]] as const) { d.rock(x - 1, y === 5 ? 5 : 19, 1, 1); d.rock(x + 3, y === 5 ? 5 : 19, 1, 1); d.beam(id, x, y, 3, 1, 'right') }
      d.plate('end', 123, 20); d.air(100, 25, 27, 6); d.air(99, 20, 2, 11); d.bridge('hatch', 99, 20, 2); d.ladder(125, 20, 11); d.exits(20, 122, 124.2, 126.4)
      d.gem('fire', [16, 30], [81.5, 17]); d.gem('water', [12.5, 14.6], [58.5, 5.6]); d.gem('acid', [23.4, 16], [69, 10]); d.gem('team', [106, 29.6], [74.5, 11])
    }),
    ...rules(() => [hold('gs', held('s0')), latch('d1', held('c1')), latch('e1', held('f1')), latch('d2', held('c2')), latch('e2', held('f2')), blink('flip', 4, 2), hold('g3', lever('z')), latch('open', held('end')), hold('hatch', not({ signal: 'open' }))]),
    ...tips(['Bước vào vùng tím là rơi lên trần. Trên trần vẫn chạy nhảy như thường.', 'Một bạn đi trần, một bạn đi sàn, mở cửa cho nhau.', 'Căn phòng lật mỗi hai giây: canh lúc lật để bay qua hố.', 'Người ở lại gạt cần để lật trời đất cho bạn tránh gai. Nhìn bạn mà gạt!']),
  },
  // Bè nghiêng theo chỗ đứng, chở theo thùng phuy lăn lung tung, gió xô hai bên.
  boat: {
    id: 'boat', name: 'Con Tàu Chênh Vênh',
    ...land(4, 2, (d) => {
      d.air(1, 3, 126, 33); const dock = (x: number, w: number) => d.rock(x, 24, w, 12), ship = (id: string, x: number, w: number, toX: number, speed: number) => d.add(id, { kind: 'boat', x, y: 24, w, toX, speed, drop: 1.6 })
      dock(1, 9); d.spawn(24, 3, 5, 7); ship('b0', 10, 8, 35, 3.4); d.rock(27, 23, 1, 13); d.rock(33, 3, 1, 18); dock(43, 10); d.flag(47, 24)
      ship('b1', 53, 14, 83, 3.2); d.ball(60, 23.5, 0.8, { deck: 'b1' }); d.rock(71, 3, 1, 18); d.beam('z0', 88, 3, 2, 33, 'down'); dock(97, 10); d.flag(101, 24)
      ship('b2', 107, 9, 112, 1); fan(d, 'g0', 107, 12, 14, 12, 2.6); fan(d, 'g1', 107, 12, 14, 12, -2.6); dock(121, 6); d.exits(24, 122.2, 124, 125.8)
      d.rock(12, 18, 3, 1); d.rock(17, 14, 5, 1); d.rock(25, 13, 4, 1); d.rock(56, 19, 3, 1); d.rock(62, 16, 4, 1)
      d.gem('fire', [29, 20.8], [64, 14.6]); d.gem('water', [38, 21], [80, 20.8]); d.gem('acid', [23, 20.8], [90, 21]); d.gem('team', [27, 11.6], [111.5, 20.8])
    }),
    ...rules(() => [blink('z0', 3.4, 2.2), blink('g0', 4, 1.3), blink('g1', 4, 1.3, 2)]),
    ...tips(['Đủ cả đội lên bè thì bè mới rời bến. Đứng cân hai bên, bè nghiêng là chậm lại và trượt chân.', 'Cọc đá nhô lên khỏi mặt bè: nhảy qua đúng lúc.', 'Thùng phuy trên bè cũng nặng như một người, lăn về bên nào là nghiêng bên đó.']),
  },
} satisfies Record<string, Sketch>
void relay; void block
