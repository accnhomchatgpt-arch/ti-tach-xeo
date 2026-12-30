import { any, held, hold, latch, lever, not, sig, type Paper, type Sketch } from './draw.ts'
import { blink } from './grand.ts'
import { block, gulf, hall, land, lift, rules, tips } from './rally.ts'

const hook = (d: Paper, id: string, x: number, y: number, len: number) => d.add(id, { kind: 'hook', x, y, len })
/** Cầu gỗ `n` tấm rộng `w`, tấm thứ i rơi sau `first + i × gap` giây kể từ khi `when` đúng. */
const planks = (d: Paper, id: string, n: number, x: number, y: number, w: number) => { for (let i = 0; i < n; i++) d.add(`${id}${i}`, { kind: 'bridge', x: x + i * w, y, w, h: 1, fake: true, ready: true }) }
const crash = (id: string, order: number[], when: string, first: number, gap: number) => order.flatMap((n, i) => [latch(`${id}.n${n}`, sig(when), first + i * gap), hold(`${id}${n}`, not(sig(`${id}.n${n}`)))])
const count = (n: number) => Array.from({ length: n }, (_, i) => i)

/** Màn 93 đến 96: vật nặng, nước dâng, cầu sập, dây đu. */
export const TOYBOX3 = {
  // Đẩy quả cầu xuống dốc phá tường, cầu lấp hố, cưỡi cầu qua bãi gai, cùng lấy đà phá cửa cuối.
  boulder: {
    id: 'boulder', name: 'Quả Cầu Mất Kiểm Soát',
    ...land(4, 2, (d) => {
      hall(d, 1, 19, 5, 14); d.spawn(14, 3, 5, 7); d.ball(13, 14, 1.4, { heavy: 2 }); d.air(20, 5, 9, 15); d.ramp('slope', 20, 14, 9, -6); hall(d, 29, 27, 9, 20); d.add('w0', { kind: 'door', x: 36, y: 9, w: 1, h: 11, crack: 5 }); d.add('w1', { kind: 'door', x: 44, y: 9, w: 1, h: 11, crack: 4 })
      d.air(52, 9, 4, 22); hall(d, 52, 75, 20, 31); d.air(63, 31, 6, 3); d.ladder(63, 31, 3); d.flag(73, 31); d.rock(47, 14, 5, 1); d.air(46, 26, 6, 5); d.add('v0', { kind: 'veil', x: 46, y: 26, w: 6, h: 5 })
      block(d, 78, 31, 3, 2); d.ball(83, 31, 1.5); d.add('goR', { kind: 'belt', x: 81, y: 31, w: 20, speed: 5 }); d.add('goL', { kind: 'belt', x: 81, y: 31, w: 20, speed: -5 }); d.beam('spike', 81, 30, 20, 1, 'right'); block(d, 101, 31, 2, 2); d.flag(104, 31)
      d.ball(107.5, 31, 1.3, { heavy: 2 }); d.air(124, 31, 3, 2); d.ladder(126, 31, 2); d.add('w2', { kind: 'door', x: 116, y: 20, w: 1, h: 11, crack: 3.8 }); d.exits(31, 118.6, 120.8, 123)
      d.rock(84, 24, 4, 1); d.rock(94, 24, 4, 1)
      d.gem('fire', [49, 12.4], [86, 26.4]); d.gem('water', [32, 17.6], [91, 26.4]); d.gem('acid', [66, 28], [96, 26.4]); d.gem('team', [48, 29.6], [96, 22.6])
    }),
    ...rules(() => [blink('goR', 14, 7), hold('goL', not(sig('goR')))]),
    ...tips(['Hai người cùng đẩy thì cầu mới nhúc nhích. Đẩy tới dốc rồi để nó tự lo mấy bức tường nứt.', 'Cầu lăn xuống hố thì thành cái bệ để nhảy qua.', 'Bãi gai: nhảy lên nóc quả cầu cho băng chuyền chở qua.', 'Tường cuối: lùi cầu lại, cùng đẩy lấy đà thật nhanh.']),
  },
  // Lặn qua hang ngập, van nước dâng hai ngăn mở cửa cho nhau, đứng giữ bơm cho bạn nổi lên.
  deluge: {
    id: 'deluge', name: 'Lũ Tràn Trong Mê Cung',
    ...land(3, 3, (d) => {
      hall(d, 1, 14, 33, 40); d.spawn(40, 3, 5, 7); d.air(13, 40, 48, 13); d.add('sea', { kind: 'tank', x: 13, y: 40, w: 48, h: 13, from: 1, speed: 1 }); hall(d, 13, 48, 36, 40); d.rock(18, 36, 35, 5)
      for (const [x, up] of [[18, 0], [26, 1], [34, 0], [42, 1], [50, 0]] as const) d.rock(x, up ? 45 : 41, 3, up ? 8 : 8); d.add('b0', { kind: 'vent', x: 30.5, y: 53 }); d.add('b1', { kind: 'vent', x: 46.5, y: 53 }); d.air(36, 41, 6, 12)
      hall(d, 61, 7, 33, 40); d.flag(64, 40); hall(d, 68, 26, 18, 40); d.add('well', { kind: 'tank', x: 68, y: 21, w: 26, h: 19, from: 0, speed: 0.9 }); d.rock(80, 22, 2, 14); d.lever('v1', 81, 40)
      d.rock(68, 33, 3, 1); d.bridge('hL', 71, 33, 9); d.rock(82, 27, 3, 1); d.bridge('hR', 85, 27, 9); d.rock(91, 36, 3, 1); d.plate('pR', 92.4, 36); d.rock(68, 29, 3, 1); d.plate('pL', 69.6, 29)
      hall(d, 58, 10, 13, 21); d.flag(64, 21); d.air(42, 5, 16, 16); d.rock(56, 5, 2, 12); d.plate('pump0', 60.4, 21); d.add('shaft', { kind: 'tank', x: 42, y: 6, w: 14, h: 15, from: 0.12, speed: 2.4 }); d.rock(42, 5, 4, 1); hall(d, 24, 18, 2, 8); d.plate('pump1', 39, 8); hall(d, 4, 20, 2, 8); d.rock(14, 6, 4, 2); d.exits(8, 5.5, 7.8, 10.1)
      d.rock(47, 11, 4, 1); d.air(36, 14, 6, 7); d.add('v0', { kind: 'veil', x: 36, y: 14, w: 6, h: 7 })
      d.gem('fire', [39, 50], [49, 9.4]); d.gem('water', [22.5, 51], [54, 18.6]); d.gem('acid', [55, 44], [73, 24]); d.gem('team', [38, 19.4], [16, 4.4])
    }),
    ...rules(() => [hold('well', lever('v1')), latch('oL', held('pR')), latch('oR', held('pL')), hold('hL', not(sig('oL'))), hold('hR', not(sig('oR'))), hold('shaft', any(held('pump0'), held('pump1')))]),
    ...tips(['Soda ngập đầu thì hết hơi dần. Ghé cột bong bóng để thở, hoặc bơi sát {water}: bạn ấy thở được dưới nước và chia hơi cho mình.', 'Mở van thì nước dâng, hai ngăn mở nắp cho nhau. Đừng để ai kẹt dưới nắp quá lâu.', 'Giữ nút bơm để bạn nổi lên cao, bạn lên rồi thì giữ nút trên cho mình.'], ['Soda ngập đầu thì hết hơi dần. Ghé cột bong bóng để thở, hoặc bơi sát Tí: bạn ấy thở được dưới nước và chia hơi cho mọi người.', 'Mở van thì nước dâng, chia người vào hai ngăn để mở nắp cho nhau.', 'Giữ nút bơm để bạn nổi lên cao, bạn lên rồi thì giữ nút trên cho mình.']),
  },
  // Cầu gỗ sập sau lưng, ném bạn qua chỗ gãy, đu qua khoảng trống, cuối cùng sập tứ tung.
  collapse: {
    id: 'collapse', name: 'Cây Cầu Sụp Đổ', stack: true, toss: true,
    ...land(5, 2, (d) => {
      d.air(1, 3, 158, 33); const pier = (x: number, y: number, w: number) => d.rock(x, y, w, 36 - y)
      pier(1, 18, 9); d.spawn(18, 3, 5, 7); d.zone('z0', 11, 18, 2, 8); planks(d, 'a', 20, 10, 18, 2); d.rock(20, 17, 1, 1); d.rock(29, 16, 1, 2); d.rock(38, 17, 1, 1); d.rock(43, 13, 3, 2); pier(50, 18, 9); d.flag(54, 18)
      d.bridge('span', 59, 18, 6); pier(65, 18, 6); d.lever('u0', 69, 18); d.zone('z1', 73, 18, 2, 8); planks(d, 'b', 7, 71, 18, 2); hook(d, 'h0', 89.5, 8, 10); planks(d, 'c', 6, 94, 18, 2); d.rock(100, 17, 1, 1); pier(106, 18, 8); d.flag(109, 18)
      d.zone('z2', 115, 18, 2, 8); planks(d, 'e', 12, 114, 18, 3); planks(d, 'f', 10, 117, 23, 3); d.spring('hop', 148, 23, 1, 7, 6); pier(147, 23, 3); pier(150, 18, 9); d.exits(18, 153, 155.2, 157.4)
      d.gem('fire', [29.5, 13.4], [126, 21]); d.gem('water', [44.5, 11.4], [100.5, 14]); d.gem('acid', [62, 14], [138, 21]); d.gem('team', [89.5, 17], [44.5, 16.6])
    }),
    ...rules(() => [latch('go0', held('z0')), ...crash('a', count(20), 'go0', 1.5, 0.45), hold('span', lever('u0')), latch('go1', held('z1')), ...crash('b', count(7), 'go1', 4.5, 0.8), ...crash('c', count(6), 'go1', 14, 0.6), latch('go2', held('z2')), ...crash('e', [0, 1, 5, 2, 3, 8, 4, 6, 10, 7, 9, 11], 'go2', 1.6, 0.5), ...crash('f', count(10), 'go2', 5.5, 0.55)]),
    ...tips(['Bước lên cầu là cầu bắt đầu rơi từ phía sau. Đủ cả đội rồi hãy chạy!', 'Chỗ gãy: ném một bạn sang gạt cần kéo ván ra.', 'Khoảng trống giữa cầu: nhảy ra, bấm nhảy lần nữa để quăng dây lên móc.', 'Đoạn cuối ván rơi tứ tung: rơi xuống cầu dưới vẫn chạy tiếp được.']),
  },
  // Quăng dây lên móc, chuyền móc, bám vào bạn đang treo, móc cao dần.
  hooks: {
    id: 'hooks', name: 'Đu Dây Không Phanh',
    ...land(4, 2, (d) => {
      d.air(1, 3, 126, 33); const pier = (x: number, y: number, w: number) => d.rock(x, y, w, 36 - y)
      pier(1, 20, 10); d.spawn(20, 3, 5, 7); hook(d, 'h0', 17, 10, 9); pier(23, 20, 10); d.flag(27, 20); hook(d, 'h1', 39, 9, 10); hook(d, 'h2', 50, 9, 10); d.rock(43, 24, 3, 1); pier(56, 20, 10); d.flag(60, 20)
      d.ring('r0', 68.6, 15.6); pier(76, 20, 11); d.lever('u0', 81, 20); hook(d, 'h3', 72, 10, 9); d.flag(85, 20); hook(d, 'h4', 94, 8, 11); d.rock(101, 17, 3, 1); hook(d, 'h5', 110, 5, 11); pier(116, 14, 11); d.exits(14, 119, 121.5, 124)
      d.rock(28, 14, 4, 1); d.rock(76, 8, 5, 1); d.gem('fire', [17, 18], [94, 18]); d.gem('water', [39, 18.4], [102.5, 14.6]); d.gem('acid', [50, 18.4], [110, 15]); d.gem('team', [44.5, 22.6], [30, 12.6])
    }),
    ...rules(() => [hold('h3', lever('u0'))]),
    ...tips(['Nhảy ra khỏi mép rồi bấm nhảy lần nữa để quăng dây lên móc. Bấm trái phải để lấy đà, bấm nhảy để phóng đi.', 'Qua vực rộng thì phóng khỏi móc này, bấm nhảy để bắt móc kia.', 'Một bạn bám vòng, các bạn khác quăng dây vào chân bạn ấy mà đu qua. Ai qua rồi gạt cần thả móc cho bạn.']),
  },
} satisfies Record<string, Sketch>
void blink; void lift; void gulf
