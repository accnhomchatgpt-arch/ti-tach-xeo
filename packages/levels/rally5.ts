import { aboard, all, always, any, held, hold, latch, lever, not, pulse, sig, timer, type Paper, type Sketch } from './draw.ts'
import { blink } from './grand.ts'
import { block, gate, gulf, hall, land, lift, rings, rules, shuttle, tips, trapdoor, type Chase } from './rally.ts'
import { relay } from './rally3.ts'

/** Hai đám mưa màu chờm nhau một ô, dài tám ô. */
const curtain = (d: Paper, role: 'fire' | 'water' | 'acid', x: number, top: number, ground: number) => { d.beam(`rain.${role}.0`, x, top, 5, ground - top, 'down', role); d.beam(`rain.${role}.1`, x + 4, top, 4, ground - top, 'down', role) }
const noRain = [always('rain.$z.0'), always('rain.$z.1')]
/** Sàn đổ dây chuyền: tấm thứ i đổ sau `first + i × gap` giây kể từ khi `when` đúng. */
const topple = (id: string, n: number, when: ReturnType<typeof sig>, first: number, gap: number) => Array.from({ length: n }, (_, i) => [latch(`${id}.n${i}`, when, first + i * gap), hold(`${id}${i}`, not(sig(`${id}.n${i}`)))]).flat()
const tiles = (d: Paper, id: string, n: number, x: number, y: number, w: number) => { for (let i = 0; i < n; i++) d.add(`${id}${i}`, { kind: 'bridge', x: x + i * w, y, w, h: 1, fake: true, ready: true }) }

/** Vòng 5, màn 77 đến 84: bản đồ lớn nhiều tầng, nhiều cơ chế nối nhau. */
export const ROUND5 = {
  // Parkour: chạy trên mái nhà, dây phơi, ống khói, mái dốc.
  rooftops: {
    id: 'rooftops', name: 'Chạy Trên Mái Nhà', stack: true, toss: true,
    ...land(4, 2, (d) => {
      const roof = (x: number, y: number, w: number) => d.rock(x, y, w, 36 - y)
      d.air(1, 2, 126, 34); roof(1, 20, 11); d.spawn(20, 3, 5, 7); roof(15, 18, 9); d.crumble('c0', 26, 17, 3); roof(31, 21, 9); d.rock(34, 19, 1, 2); d.spring('up', 37, 21, 2, 9, 7); roof(43, 14, 11); d.rock(48, 12, 2, 2)
      rings(d, 't', [56.4, 11.2], [59.4, 10.8], [62.4, 10.8, 1]); roof(65, 13, 11); d.flag(69, 13); d.ramp('slide', 76, 13, 12, -10); roof(88, 23, 12); d.ice(88, 23, 4); d.flag(94, 23)
      roof(100, 18, 8); d.plate('pull', 104, 18); lift(d, 'hoist', 98, 23, 2, [98, 18], 4); d.flag(106, 18); d.crumble('c1', 110, 17, 2); d.crumble('c2', 114, 15, 2); roof(118, 14, 9); d.exits(14, 120.4, 122.7, 125)
      d.gem('fire', [27.5, 14.4], [82, 14.6]); d.gem('water', [41.6, 13.4], [115, 12.6]); d.gem('acid', [59.4, 13.4], [111, 14.6]); d.gem('team', [49, 9.6], [90, 20])
    }),
    ...rules(() => [hold('hoist', held('pull'))]),
    ...tips(['Bệ bật trên mái hất thẳng sang nhà bên, giữ hướng sang phải.', 'Từ dây phơi, phóng qua từng vòng rồi thả người xuống mái.', 'Mái cuối cao quá: ném một bạn lên, bạn đó giẫm nút kéo thang.']),
  },
  // Bẫy: biệt thự đóng cửa sau lưng, thảm sập, lối ra giả, rồi hành lang gai.
  mansion: {
    id: 'mansion', name: 'Biệt Thự Ma',
    fog: { when: held('run'), from: 2, to: 80, speed: 3.4, chase: { look: 'spikes', top: 39, bottom: 54 } } satisfies Chase,
    ...land(3, 3, (d) => {
      hall(d, 1, 94, 3, 13); d.spawn(13, 4, 6, 8); d.board('b0', 15, 7, 'Mời vào chơi'); d.zone('in', 18, 13, 2, 10); gate(d, 'front', 12, 13, 10); block(d, 24, 13, 2, 2)
      trapdoor(d, 'rug', 36, 13, 5); d.air(36, 14, 5, 7); d.zone('sit', 38, 13, 1, 2); d.board('b1', 38.5, 7, 'Thảm êm lắm'); d.board('b2', 60, 7, 'Lối ra →'); block(d, 52, 13, 2, 1); block(d, 70, 13, 2, 2); trapdoor(d, 'rug2', 84, 13, 5); d.air(84, 14, 5, 7); d.zone('sit2', 88, 13, 1, 2)
      hall(d, 1, 94, 21, 31); d.flag(44, 31); d.plate('a1', 49, 31); d.plate('a2', 51.4, 31); d.door('d1', 54, 31, 10); d.plate('a3', 57.5, 31); d.beam('z0', 68, 21, 2, 10, 'down'); d.beam('z1', 74, 21, 2, 10, 'down'); d.lever('key', 92, 31); d.board('b3', 90, 25, 'Chìa hầm')
      block(d, 28, 31, 2, 2); d.zone('hu', 20, 31, 1.5, 10); gate(d, 'slam', 17, 31, 10); d.door('cellar', 8, 31, 10); d.ladder(3, 31, 18)
      hall(d, 1, 94, 39, 49); d.flag(8, 49); d.zone('run', 18, 49, 2, 10); d.board('b4', 13, 43, 'Đừng ngoái lại'); block(d, 26, 49, 2, 2); gulf(d, 35, 49, 3, 54); gulf(d, 44, 49, 8, 54); for (let i = 0; i < 4; i++) d.crumble(`c${i}`, 44 + i * 2, 49, 2)
      block(d, 58, 49, 2, 2); d.spring('hop', 67, 49, 2, 3, 6); gulf(d, 69, 49, 5, 54); d.exits(49, 86, 89, 92)
      d.gem('fire', [53, 9.6], [59, 45.6]); d.gem('water', [71, 27], [36.5, 46.4]); d.gem('acid', [29, 27.6], [71, 9.6]); d.gem('team', [92, 11.4], [48, 46.4])
    }),
    ...rules((three) => [pulse('shut', 2.5, held('in')), hold('front', not(sig('shut'))), pulse('fall', 3, held('sit')), hold('rug', not(sig('fall'))), pulse('fall2', 3, held('sit2')), hold('rug2', not(sig('fall2'))), relay('d1', ['a1', 'a2'], 'a3', three), blink('z0', 2.6, 1.4), blink('z1', 2.6, 1.4, 1.3), latch('cellar', lever('key')), pulse('hù', 1.4, held('hu')), hold('slam', not(sig('hù')))]),
    ...tips(['Bảng trong nhà này toàn nói dối. Tấm thảm nào cũng đáng ngờ.', 'Tầng giữa: giữ cửa cho nhau, tới cuối phòng lấy chìa mở hầm.', 'Dưới hầm: đủ cả đội rồi hãy chạy, gai đuổi sau lưng.']),
  },
  // Nền di chuyển: cáp treo, bánh xe rồi cả đội lên một chuyến tàu có gờ chắn.
  skytrain: {
    id: 'skytrain', name: 'Tàu Lượn Trên Không',
    ...land(4, 2, (d) => {
      d.air(1, 3, 126, 33); d.rock(1, 13, 9, 2); d.spawn(13, 3, 5, 7); shuttle(d, 's0', 10, 13, 3, [19, 11]); d.rock(23, 11, 3, 1); d.wheel('w', { x: 36, y: 14, r: 7, turn: 12 }, 4, 3); d.rock(47, 11, 9, 2); d.flag(49, 11); d.plate('k1', 51.5, 11); d.plate('k2', 53.8, 11)
      lift(d, 'cab', 56, 11, 4, [72, 9], 6); d.rock(76, 9, 12, 2); d.plate('k3', 78.5, 9); d.flag(85, 9); shuttle(d, 's1', 88, 9, 3, [97, 9]); d.rock(103, 9, 3, 1); d.crumble('c0', 108, 10, 2); d.crumble('c1', 112, 11, 2)
      d.rock(102, 31, 25, 5); d.flag(108, 31); lift(d, 'train', 92, 31, 10, [12, 31], 2.7); d.rock(82, 30, 1, 1); d.rock(73, 29, 1, 2); d.rock(63, 30, 1, 1); d.rock(60, 29, 1, 2); d.beam('z0', 48, 18, 2, 18, 'down'); d.beam('z1', 38, 18, 2, 18, 'down'); d.rock(26, 29, 1, 2); d.rock(1, 31, 11, 5); d.exits(31, 3, 5.5, 8)
      d.gem('fire', [16, 7.6], [73.5, 26.6]); d.gem('water', [36, 14], [60.5, 26.6]); d.gem('acid', [66, 7], [26.5, 26.6]); d.gem('team', [111, 7.4], [44, 27.6])
    }),
    ...rules((three) => [relay('cab', ['k1', 'k2'], 'k3', three), latch('train', aboard('train', three ? 3 : 2), 0.6), blink('z0', 2.4, 1.6), blink('z1', 2.4, 1.6, 1)]),
    ...tips(['Toa cáp chỉ chạy khi có bạn giữ nút. Sang trước thì giữ nút bên đó đón bạn.', 'Nhảy xuống sân ga bên dưới rồi cả đội cùng lên tàu, tàu mới chạy.', 'Trên tàu: gờ đá thì nhảy qua, tia chớp thì canh lúc tắt. Đi tới đi lui trên toa được mà!'], ['Toa cáp chỉ chạy khi hai bạn giữ nút. Sang trước thì giữ nút bên đó đón hai bạn.', 'Nhảy xuống sân ga bên dưới rồi cả đội cùng lên tàu, tàu mới chạy.', 'Trên tàu: gờ đá thì nhảy qua, tia chớp thì canh lúc tắt. Đi tới đi lui trên toa được mà!']),
  },
  // Kéo, đỡ đồng đội: leo người khổng lồ bằng thùng kê chân, tay ném, bập bênh, vòng bám.
  giant: {
    id: 'giant', name: 'Vai Người Khổng Lồ', stack: true, toss: true,
    ...land(2, 3, (d) => {
      d.air(1, 3, 62, 46); d.spawn(49, 3, 5, 7); d.rock(14, 44, 16, 5); d.plate('a', 20, 44); lift(d, 'ja', 12, 49, 2, [12, 44]); d.crate(24.5, 44, { min: 22.5, max: 27.4, heavy: 2 })
      d.rock(30, 37, 14, 12); d.plate('b', 32.6, 37); lift(d, 'jb', 28, 44, 2, [28, 37]); d.flag(35.6, 37); d.add('tilt', { kind: 'seesaw', x: 34, y: 36, w: 8, drop: 1, launch: 9 }); d.rock(44, 30, 19, 19); d.plate('c', 50, 30); lift(d, 'jc', 42, 37, 2, [42, 30]); d.flag(54, 30)
      rings(d, 'r', [42.4, 24], [39.6, 22.8], [36.8, 21.6]); d.rock(12, 22, 23, 2); d.plate('e', 30, 22); d.bridge('st0', 41, 28, 2); d.bridge('st1', 38, 26, 2); d.bridge('st2', 35, 24, 2); d.flag(27, 22)
      d.crate(22, 22, { min: 16.4, max: 23, heavy: 2 }); d.rock(1, 15, 14, 9); d.plate('f', 12, 15); d.spring('home', 19, 22, 2, 8.5, -6); d.exits(15, 3, 5.5, 8)
      d.gem('fire', [26, 40.6], [38.2, 19.6]); d.gem('water', [38, 32], [32, 19.6]); d.gem('acid', [58, 27.6], [6, 11.6]); d.gem('team', [25, 19.4], [17, 41])
    }),
    ...rules(() => [hold('ja', held('a')), hold('jb', held('b')), hold('jc', held('c')), hold('st0', held('e')), hold('st1', held('e')), hold('st2', held('e')), hold('home', held('f'))]),
    ...tips(['Vách cao hơn tay ném thì kê thùng: đứng trên thùng mà ném bạn.', 'Ai lên trước cũng tìm nút để kéo bạn lên.', 'Bập bênh bắn lên vai, ném vào vòng bám để lên đầu.']),
  },
  // Vượt chướng ngại vật: màn sáng ba màu, thùng che tia, nền trôi giữa tia chớp.
  reactor: {
    id: 'reactor', name: 'Lò Phản Ứng',
    ...land(4, 2, (d) => {
      hall(d, 1, 126, 3, 13); d.spawn(13, 3, 5, 7); for (const [i, x] of [12, 16, 20].entries()) d.beam(`a${i}`, x, 3, 2, 10, 'down'); d.flag(26, 13); curtain(d, 'fire', 34, 3, 13); d.flag(46, 13)
      d.crate(52, 13, { min: 51, max: 72.5, heavy: 2 }); d.beam('ray', 54, 12, 19, 1, 'left'); d.flag(77, 13); d.plate('g1', 82, 13); d.plate('g2', 84.4, 13); d.door('d1', 87, 13, 10); d.plate('g3', 90, 13); curtain(d, 'water', 98, 3, 13); d.ladder(116, 13, 18); d.flag(111, 13)
      hall(d, 1, 122, 21, 31); d.flag(112, 31); gulf(d, 88, 31, 18, 36); shuttle(d, 'p0', 102, 31, 4, [96, 31], 3); d.rock(93, 31, 2, 5); shuttle(d, 'p1', 89, 31, 3, [90, 31], 1); d.beam('m0', 99, 21, 2, 15, 'down')
      d.flag(84, 31); curtain(d, 'acid', 68, 21, 31); d.flag(62, 31); for (const [i, x] of [54, 48, 42].entries()) d.door(`s${i}`, x, 31, 10); d.beam('e0', 49, 30, 5, 1, 'right'); d.beam('e1', 43, 30, 5, 1, 'right'); d.flag(37, 31)
      gulf(d, 14, 31, 18, 36); for (let i = 0; i < 4; i++) d.crumble(`c${i}`, 28 - i * 4, 31, 2); d.beam('v0', 26, 21, 1, 15, 'down'); d.beam('v1', 18, 21, 1, 15, 'down'); d.exits(31, 3, 5.5, 8)
      d.gem('fire', [15, 10], [51.6, 27.6]); d.gem('water', [63, 9.6], [45.6, 27.6]); d.gem('acid', [94, 9.6], [23, 28.4]); d.gem('team', [120, 11.4], [94, 28])
    }),
    ...((r) => ({ coop2: { signals: [...r.coop2.signals, ...noRain] }, coop3: r.coop3 }))(rules((three) => [blink('a0', 2.4, 1.2), blink('a1', 2.4, 1.2, 0.6), blink('a2', 2.4, 1.2, 1.2), relay('d1', ['g1', 'g2'], 'g3', three), blink('m0', 2.5, 1.9), blink('s0', 3, 1.8), blink('s1', 3, 1.8, 0.8), blink('s2', 3, 1.8, 1.6), blink('e0', 3, 2.3), blink('e1', 3, 2.3, 0.8), blink('v0', 2.4, 1.5), blink('v1', 2.4, 1.5, 1.2)])),
    ...tips(['Màn sáng màu nào thì bạn màu đó che: đứng ở chỗ hai màn giáp nhau cho bạn đi qua.', 'Thùng to che được tia sát đất: cùng đẩy, đi sát phía sau.', 'Tầng dưới: tia chớp cắt ngang đường bè, nhích tới nhích lui trên bè mà canh.']),
  },
  // Buộc dây: nắm tay leo hai chặng vòng, đu ghế, lọt lưới thì cùng leo ra.
  spider: {
    id: 'spider', name: 'Mạng Nhện Khổng Lồ',
    ...land(3, 2, (d) => {
      d.air(1, 3, 94, 33); const web = (x: number, y: number, w: number) => d.rock(x, y, w, 36 - y)
      web(1, 31, 13); d.spawn(31, 4.5, 6, 7.5); rings(d, 'r', [16, 28.4], [19, 28.4, 1], [22, 28.4, 1], [25, 28.4]); web(27, 31, 15); d.flag(34, 31)
      rings(d, 'u', [39.5, 28.4], [41.8, 27], [44.1, 25.6], [46.3, 24.4]); web(48, 25, 11); d.air(51, 26, 4, 3); d.fake('fk', 52, 25, 2); d.ladder(54, 25, 4); d.board('b', 53.4, 20, 'Lưới chắc lắm')
      d.swing('seat', { x: 65.5, y: 14, len: 10, span: 0.5, seconds: 2.6 }, 4); web(72, 25, 13); d.flag(77, 25); rings(d, 'v', [82.5, 22.4], [84.8, 21], [87.1, 19.6], [89.3, 18.4]); web(91, 19, 4); d.exits(19, 91.7, 93, 94.3)
      d.gem('fire', [20.5, 30], [87, 23]); d.gem('water', [52.6, 27.6], [44, 23]); d.gem('acid', [65.5, 21.6], [30, 28.4]); d.gem('team', [74, 21.6], [10, 27.6])
    }),
    ...rules(() => [always('rope')], { rope: 3.8 }),
    ...tips(['Cả đội nắm tay nhau. Người chưa đi thì giữ "Ghì".', 'Leo vòng thì từng người một, vòng cam giữ ba giây.', 'Ghế đu chở được cả nhóm: cùng bước lên lúc nó về sát bờ.']),
  },
  // Thời gian: xuống lõi bật chốt, khói dâng, chạy ngược lên hai tầng.
  meltdown: {
    id: 'meltdown', name: 'Chạy Trước Khi Nổ',
    fog: { when: lever('heart'), from: 60, to: 17, speed: 0.55 },
    ...land(3, 3, (d) => {
      hall(d, 1, 40, 3, 13); d.spawn(13, 4, 6, 8); d.board('b0', 11, 7, 'Xuống xem lõi nào'); block(d, 14, 13, 2, 2); d.air(20, 13, 5, 26); d.board('b1', 22.5, 7, '↓')
      hall(d, 1, 94, 39, 49); d.flag(16, 49); d.plate('h1', 8, 49); d.door('core', 5, 49, 10); d.plate('h2', 10.6, 49); d.lever('heart', 2.5, 49); d.door('way', 30, 49, 10); block(d, 38, 49, 2, 2); block(d, 46, 49, 2, 1); gulf(d, 54, 49, 6, 54); d.crumble('c0', 54, 49, 2); d.crumble('c1', 58, 49, 2)
      d.plate('t1', 68, 49); d.plate('t2', 70, 49); d.plate('t3', 72, 49); d.door('fast', 78, 49, 10); d.plate('back', 81, 49); d.air(86, 21, 6, 18); lift(d, 'cage', 86, 49, 6, [86, 31], 5)
      hall(d, 34, 60, 21, 31); d.rock(92, 31, 3, 18); tiles(d, 'f', 10, 50, 31, 3); d.zone('top', 80, 31, 3, 6); d.air(50, 32, 30, 3); d.rock(68, 30, 1, 1); d.rock(59, 29, 1, 2); d.ladder(49, 31, 4); d.air(49, 32, 1, 3)
      d.air(42, 3, 5, 18); d.spring('blast', 43, 31, 3, 19.5); hall(d, 47, 47, 3, 13); block(d, 56, 13, 2, 2); block(d, 64, 13, 2, 1); d.beam('z0', 72, 3, 2, 10, 'down'); d.exits(13, 86, 89, 92)
      d.gem('fire', [22.4, 30], [59.5, 26.4]); d.gem('water', [47, 45.4], [57, 9.6]); d.gem('acid', [57, 46.4], [78, 10.4]); d.gem('team', [36, 28.6], [91, 45])
    }),
    ...rules((three) => [hold('core', any(lever('heart'), three ? all(held('h1'), held('h2')) : any(held('h1'), held('h2')))), latch('way', lever('heart')), timer('fast', 2.6, any(all(held('t1'), held('t2'), ...(three ? [held('t3')] : [])), held('back'))), latch('cage', aboard('cage', three ? 3 : 2), 0.6), latch('tip', held('top')), ...topple('f', 10, sig('tip'), 0.8, 0.62), blink('z0', 2.4, 1.4)]),
    ...tips(['Một bạn giữ nút cho bạn vào gạt lõi. Gạt xong là khói dâng!', 'Cửa nhanh: cùng đứng nút một lúc rồi chạy ngay.', 'Buồng nâng chờ đủ cả đội. Lên tới nơi thì sàn đổ sau lưng, chạy tới bệ bật.'], ['Hai bạn giữ nút cho bạn vào gạt lõi. Gạt xong là khói dâng!', 'Cửa nhanh: cả ba cùng đứng nút một lúc rồi chạy ngay.', 'Buồng nâng chờ đủ cả đội. Lên tới nơi thì sàn đổ sau lưng, chạy tới bệ bật.']),
  },
  // Màn cuối: đi hết hội chợ, mỗi gian hàng một cơ chế, kết bằng cuộc tháo chạy.
  carnival: {
    id: 'carnival', name: 'Đại Hội Tí Tách Xèo', stack: true, toss: true,
    fog: { when: held('run'), from: -6, to: 108, speed: 3.2, chase: { look: 'snow', top: 39, bottom: 54 } } satisfies Chase,
    ...land(4, 3, (d) => {
      // Tầng trên: ném nhau lên sân khấu, đu ghế, sàn đổ dây chuyền, vòng bám.
      hall(d, 1, 126, 2, 13); d.spawn(13, 3, 5, 7); d.board('b0', 10, 6, 'Khai hội!'); block(d, 17, 13, 9, 5); d.plate('up', 22, 8); d.spring('sp1', 14, 13, 2, 6.5); d.air(30, 13, 14, 4); d.ladder(30, 13, 4); d.swing('seat', { x: 37, y: 2, len: 9.5, span: 0.55, seconds: 2.4 }, 3); d.flag(48, 13)
      d.zone('tip', 53, 13, 1, 5); d.air(52, 14, 24, 4); tiles(d, 'f', 8, 52, 13, 3); d.rock(61, 12, 1, 1); d.rock(69, 11, 1, 2); d.ladder(76, 13, 4); d.air(76, 14, 1, 3); d.flag(81, 13)
      d.plate('m1', 86, 13); d.plate('m2', 88.4, 13); d.door('d1', 91, 13, 11); d.plate('m3', 94.4, 13); d.air(102, 13, 23, 18); d.wheel('big', { x: 112, y: 20, r: 8, turn: 16 }, 5, 3)
      // Tầng giữa: ba màn mưa màu, bập bênh bắn qua vực, cửa sập theo nhịp.
      hall(d, 1, 124, 21, 31); d.flag(106, 31); curtain(d, 'fire', 90, 21, 31); curtain(d, 'water', 79, 21, 31); curtain(d, 'acid', 68, 21, 31); d.flag(62, 31)
      d.add('tilt', { kind: 'seesaw', x: 48, y: 30, w: 8, drop: 1, launch: 8 }); block(d, 36, 31, 11, 6); d.plate('pop', 40, 25); d.spring('sp2', 47, 31, 1, 7.5); d.flag(38, 25); d.door('s0', 27, 31, 10); d.door('s1', 21, 31, 10); d.beam('e0', 23, 30, 4, 1, 'right'); d.ladder(4, 31, 18)
      // Tầng dưới: tháo chạy.
      hall(d, 1, 126, 39, 49); d.flag(9, 49); d.zone('run', 17, 49, 2, 10); d.board('b1', 13, 43, 'Tuyết lở!'); block(d, 25, 49, 2, 2); gulf(d, 34, 49, 3, 54); d.spring('fly', 43, 49, 2, 4, 7); gulf(d, 45, 49, 6, 54); d.rock(47, 48, 1, 6); gulf(d, 58, 49, 8, 54); for (let i = 0; i < 4; i++) d.crumble(`c${i}`, 58 + i * 2, 49, 2)
      d.plate('r1', 74, 49); d.door('d2', 78, 49, 10); d.plate('r2', 81.5, 49); block(d, 88, 49, 2, 2); gulf(d, 97, 49, 4, 54); d.flag(112, 49); d.exits(49, 117, 120.5, 124); d.board('b2', 120.5, 43, 'Hết rồi! Giỏi quá')
      d.gem('fire', [37, 6], [44, 21.4]); d.gem('water', [70, 8.6], [98.8, 46]); d.gem('acid', [112, 9.4], [62, 46.4]); d.gem('team', [112, 20], [26, 45.6])
    }),
    ...((r) => ({ coop2: { signals: [...r.coop2.signals, ...noRain] }, coop3: r.coop3 }))(rules((three) => [hold('sp1', held('up')), latch('tipped', held('tip')), ...topple('f', 8, sig('tipped'), 1, 0.6), relay('d1', ['m1', 'm2'], 'm3', three), hold('sp2', held('pop')), blink('s0', 3, 1.6), blink('s1', 3, 1.6, 0.9), blink('e0', 3, 1.9), timer('d2', 1.5, any(held('r1'), held('r2')))])),
    ...tips(['Gian nào cũng quen rồi: ném bạn, đu ghế, chạy trên sàn đổ.', 'Mưa màu nào thì bạn màu đó làm dù. Bập bênh bắn bạn lên bục.', 'Tầng cuối: đủ cả đội rồi chạy một mạch, tuyết đuổi sau lưng!']),
  },
} satisfies Record<string, Sketch>

