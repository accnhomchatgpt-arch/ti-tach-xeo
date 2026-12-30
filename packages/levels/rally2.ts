import { aboard, all, always, any, held, hold, latch, lever, not, pulse, timer, type Paper, type Sketch } from './draw.ts'
import { blink } from './grand.ts'
import { block, gate, gulf, hall, land, lift, rings, rules, shuttle, tips } from './rally.ts'

/** Đĩa cân: đi từ `y - 2` (nhẹ) xuống `y + 2` (nặng), bình thường ngang mặt đất `y`. */
const pan = (d: Paper, id: string, scale: string, x: number, y: number, w = 4) => d.add(id, { kind: 'mover', x, y: y - 2, w, to: { x, y: y + 2 }, speed: 3, scale })
/** Bốn đám mưa màu liền nhau, chờm lên nhau một ô. Người cùng màu đứng ở chỗ chờm thì che được cả hai đám. */
const rain = (d: Paper, role: 'fire' | 'acid', x: number, y: number, ground: number) => { for (let i = 0; i < 4; i++) d.beam(`rain.${role}.${i}`, x + i * 4, y, i < 3 ? 5 : 4, ground - y, 'down', role) }

/** Vòng 2, màn 53 đến 60: thêm tầng, thêm chỗ phải nhờ nhau. */
export const ROUND2 = {
  // Parkour trên băng: xuống dốc, đứng yên trên băng để bơm bệ cho bạn, rồi nhảy các tảng băng.
  glacier: {
    id: 'glacier', name: 'Trượt Vỏ Chuối',
    ...land(3, 2, (d) => {
      hall(d, 1, 12, 2, 8); d.spawn(8, 2.6, 4.2, 5.8); d.ice(7, 8, 6); d.air(13, 2, 3, 13); d.rock(13, 14, 3, 2); d.ladder(13, 10, 4); hall(d, 16, 12, 2, 10); d.ice(16, 10, 12)
      d.air(28, 2, 3, 13); d.ladder(30, 12, 3); hall(d, 31, 11, 2, 12); d.ice(34, 12, 8); d.air(42, 2, 3, 14); d.ladder(44, 14, 2); hall(d, 45, 22, 2, 14); d.ice(47, 14, 14); block(d, 52, 14, 2, 2)
      d.plate('low1', 57, 14); d.plate('low2', 59.4, 14); d.spring('sp', 65, 14, 2, 9); hall(d, 67, 14, 2, 7); d.plate('high', 71, 7); d.flag(77, 7); hall(d, 81, 9, 2, 10); d.air(90, 2, 4, 18)
      hall(d, 1, 93, 20, 31); gulf(d, 77, 31, 3, 36); d.ice(70, 31, 7); gulf(d, 67, 31, 3, 36); d.ice(60, 31, 7); gulf(d, 44, 31, 16, 36); for (const [i, x] of [56, 52, 48].entries()) d.crumble(`c${i}`, x, 31, 2)
      d.flag(41, 31); d.ice(30, 31, 8); d.spring('fly', 28, 31, 2, 4.5, -8); gulf(d, 22, 31, 6, 36); d.ice(15, 31, 7); gulf(d, 12, 31, 3, 36); d.exits(31, 3, 5.5, 8)
      d.gem('fire', [14.5, 7], [53, 28.4]); d.gem('water', [29.5, 8.4], [68.5, 28.6]); d.gem('acid', [53, 10.4], [24.5, 26.6]); d.gem('team', [86, 8.4], [13.5, 28.4])
    }),
    ...rules((three) => [hold('sp', any(three ? all(held('low1'), held('low2')) : any(held('low1'), held('low2')), held('high')))]),
    ...tips(['Trên băng đừng phanh gấp, nhả tay sớm.', 'Đứng yên trên nút giữa bãi băng thì bệ bật mới có sức cho bạn lên.', 'Bạn lên tới nơi thì giẫm nút trên đó gọi bệ cho mình.'], ['Trên băng đừng phanh gấp, nhả tay sớm.', 'Hai bạn cùng đứng yên trên hai nút giữa bãi băng thì bệ bật mới có sức.', 'Bạn lên tới nơi thì giẫm nút trên đó gọi bệ cho hai bạn dưới.']),
  },
  // Bẫy: ba nút, hai nút làm sập sàn; bạn trên ban công mới đọc được bảng thật.
  signs: {
    id: 'signs', name: 'Hỏi Đường Kẻ Nói Phét', stack: true, toss: true,
    ...land(3, 2, (d) => {
      hall(d, 1, 60, 1, 13); d.spawn(13, 5, 7, 9); d.rock(16, 8, 38, 1); d.ladder(2, 13, 18); d.ladder(54, 8, 5)
      d.board('b1', 27, 11, 'Bấm cái nào cũng được!'); d.board('b2', 50, 4, 'Chỉ nút giữa là thật'); d.plate('see1', 47, 8); d.plate('see2', 42, 8)
      d.air(33, 13, 13, 9); d.add('floor', { kind: 'bridge', x: 33, y: 13, w: 13, h: 1, ready: true }); d.zone('k1', 34, 13, 1, 2); d.zone('k2', 39, 13, 1, 2); d.zone('k3', 44, 13, 1, 2); d.door('d1', 48, 13, 4)
      for (const [i, x] of [34.5, 39.5, 44.5].entries()) d.board(`n${i}`, x, 10.6, String(i + 1))
      hall(d, 1, 46, 22, 31); d.board('b3', 24, 26, 'Đã bảo rồi mà. Đi lại!'); d.flag(57, 13)
      hall(d, 61, 33, 3, 13); d.board('b4', 82.5, 7, 'Lối ra →'); d.zone('bait', 88, 13, 5, 10); gate(d, 'slam', 86, 13, 10); d.board('b5', 74.5, 7, 'Đừng nhảy xuống đây!'); d.air(73, 13, 3, 9)
      hall(d, 66, 28, 22, 31); block(d, 80, 31, 3, 4); d.plate('hop', 81.5, 27); d.bridge('stair', 77, 29, 3); d.exits(31, 87, 89.5, 92)
      d.gem('fire', [39.5, 11.8], [91, 11.4]); d.gem('water', [30, 6.4], [70, 29.6]); d.gem('acid', [20, 6.4], [85, 29.6]); d.gem('team', [36, 29.6], [78.5, 24])
    }),
    ...rules((three) => [hold('watch', three ? all(held('see1'), held('see2')) : any(held('see1'), held('see2'))), hold('floor', not(any(held('k1'), held('k3'), all(held('k2'), not({ signal: 'watch' }))))), latch('d1', all(held('k2'), { signal: 'watch' })), pulse('lock', 4, held('bait')), hold('slam', not({ signal: 'lock' })), hold('stair', held('hop'))]),
    ...tips(['Ném một bạn lên ban công để đọc bảng thật.', 'Bạn trên đó phải đứng ở nút thì nút dưới này mới ăn.', 'Bảng cuối dặn đừng làm gì thì cứ làm đúng cái đó.'], ['Ném hai bạn lên ban công để đọc bảng thật.', 'Hai bạn trên đó phải đứng ở hai nút thì nút dưới này mới ăn.', 'Bảng cuối dặn đừng làm gì thì cứ làm đúng cái đó.']),
  },
  // Nền di chuyển: thang máy không phanh do bạn lái, dừng giữa chừng để lấy chìa.
  gondola: {
    id: 'gondola', name: 'Thang Máy Không Phanh',
    ...land(2, 3, (d) => {
      hall(d, 1, 30, 38, 49); d.spawn(49, 11, 13, 15.5); lift(d, 'cab', 5, 49, 4, [5, 9], 4); d.air(4, 3, 6, 46); d.plate('drive1', 13, 49); d.plate('drive2', 16, 49)
      d.beam('z0', 4, 41, 6, 1, 'right'); d.beam('z1', 4, 21, 6, 1, 'right'); hall(d, 10, 8, 25, 31); d.lever('key', 15, 31); d.board('b1', 14, 27, 'Xuống đây lấy chìa')
      d.door('dk', 21, 49, 11); lift(d, 'cab2', 25, 49, 4, [25, 9], 7); d.air(24, 3, 6, 46); hall(d, 1, 38, 2, 9); d.air(5, 9, 5, 1); d.air(25, 9, 5, 1); d.plate('top', 14, 9); d.plate('top2', 31.5, 9); d.flag(35.4, 9)
      d.air(39, 2, 24, 47); shuttle(d, 's0', 39, 9, 3, [50, 19]); shuttle(d, 's1', 59, 21, 3, [48, 31]); shuttle(d, 's2', 40, 33, 3, [51, 45], 3); d.rock(55, 20, 4, 1); d.rock(43, 32, 4, 1); d.rock(39, 49, 24, 5); d.beam('zap', 39, 48, 13, 1, 'right')
      d.exits(49, 56, 58.5, 61)
      d.gem('fire', [16.5, 29.6], [57, 18.4]); d.gem('water', [7, 36], [45, 30.4]); d.gem('acid', [27, 30], [46, 40]); d.gem('team', [11.2, 6], [61.6, 19])
    }),
    ...rules((three) => [blink('z0', 3, 1.7), blink('z1', 3, 2.1, 1), hold('cab', three ? all(held('drive1'), held('drive2')) : any(held('drive1'), held('drive2'))), latch('dk', lever('key')), hold('cab2', any(held('top'), held('top2')))]),
    ...tips(['Bạn giữ nút thì thang lên, nhả ra thì xuống. Canh tia chớp mà lái.', 'Ghé tầng giữa lấy chìa trước, rồi quay lại thang đi tiếp lên đỉnh.', 'Lên tới đỉnh thì giẫm nút đón bạn bằng thang bên phải. Bạn lên rồi thì giữ nút bên đó cho mình qua.'], ['Hai bạn cùng giữ nút thì thang lên, một người nhả là xuống. Canh tia chớp mà lái.', 'Ghé tầng giữa lấy chìa trước, rồi quay lại thang đi tiếp lên đỉnh.', 'Lên tới đỉnh thì giẫm nút đón hai bạn bằng thang bên phải.']),
  },
  // Kéo, đỡ đồng đội: ném bạn qua tường, vào rổ đang bay, rồi ném hai tầng.
  basket: {
    id: 'basket', name: 'Bóng Rổ Người', stack: true, toss: true,
    ...land(3, 1, (d) => {
      hall(d, 1, 94, 1, 14); d.spawn(14, 3, 5, 7); d.rock(16, 9, 2, 5); d.air(16, 10, 2, 4); d.door('hoop', 16, 14, 4); d.plate('in', 22, 14); d.board('b1', 17, 4, '+2 điểm')
      gulf(d, 29, 14, 17, 18); shuttle(d, 'net', 33, 9, 4, [41, 9], 3); d.rock(47, 8, 4, 6); d.plate('score', 49, 8); d.bridge('court', 29, 14, 17); d.air(47, 11, 4, 3); d.flag(56, 14)
      block(d, 66, 14, 6, 5); d.plate('hoist', 69, 9); lift(d, 'jack', 63, 14, 2, [63, 9], 4); d.rock(76, 4, 5, 10); d.plate('last', 78.5, 4); d.ladder(81, 4, 10); d.ladder(72, 9, 5); d.bridge('ramp1', 72, 7, 2); d.bridge('ramp2', 74, 5, 2); d.exits(14, 87, 89.5, 92)
      d.gem('fire', [17, 6], [75, 2.6]); d.gem('water', [40, 5.6], [69, 5.6]); d.gem('acid', [49, 5.4], [85, 12.6]); d.gem('team', [31, 8], [79, 1.9])
    }),
    ...rules(() => [hold('hoop', held('in')), hold('court', held('score')), hold('jack', held('hoist')), hold('ramp1', held('last')), hold('ramp2', held('last'))]),
    ...tips(['Đứng lên đầu bạn, giữ hướng, bạn bấm "Ném" là bay qua tường.', 'Rổ bay qua bay lại: canh lúc rổ lại gần hãy ném.', 'Ném lần nữa từ trên bục để với tới đỉnh.']),
  },
  // Vượt chướng ngại vật: mưa ba màu, người cùng màu làm dù cho cả nhóm.
  umbrella: {
    id: 'umbrella', name: 'Cây Dù Biết Đi',
    ...land(3, 1, (d) => {
      hall(d, 1, 94, 3, 13); d.spawn(13, 3, 5, 7); d.board('b', 5, 6, 'Che cho nhau!')
      rain(d, 'fire', 11, 3, 13); d.flag(30, 13); for (const i of [0, 1, 2]) d.beam(`rain.water.${i}`, 34 + i * 2, 3, 3, 10, 'down', 'water'); gulf(d, 43, 13, 12, 18); shuttle(d, 'raft', 43, 13, 5, [50, 13], 2.5); d.beam('rain.water.3', 40, 3, 16, 15, 'down', 'water'); d.flag(59, 13); d.ice(72, 13, 3); rain(d, 'acid', 62, 3, 13); d.flag(83, 13)
      d.exits(13, 88.5, 90.7, 92.9)
      d.gem('fire', [18, 10.6], [61, 10.6]); d.gem('water', [38, 11.8], [86, 10.6]); d.gem('acid', [66, 10.6], [24, 10.6]); d.gem('team', [48, 11.8], [80, 10.6])
    }),
    coop2: { signals: [0, 1, 2, 3].map((i) => always(`rain.$z.${i}`)) }, coop3: { signals: [] },
    ...tips(['Mưa màu nào thì bạn màu đó che được.', 'Người làm dù đi trước, đứng ở chỗ hai đám mưa giáp nhau là che được cả hai.', 'Trên phà: người làm dù lên trước, xuống sau cùng. Đừng nhảy cao hơn dù!']),
  },
  // Buộc dây: nắm tay đi qua dây phơi, cả chùm bay khỏi bệ bật.
  clothesline: {
    id: 'clothesline', name: 'Dây Phơi Ngoài Ban Công',
    ...land(3, 1, (d) => {
      hall(d, 1, 94, 1, 13); d.spawn(13, 4.5, 6, 7.5); gulf(d, 13, 13, 16, 18); rings(d, 'a', [15, 10.4], [17.8, 9.4], [20.6, 8.4], [23.4, 9.4], [26.2, 10.4]); d.flag(35, 13)
      d.spring('all', 41, 13, 5, 7, 8); for (const [i, x] of [42, 43.5, 45].entries()) d.plate(`fly${i}`, x, 13); gulf(d, 46, 13, 3, 18); d.rock(49, 11, 14, 7); d.flag(57, 11)
      gulf(d, 63, 13, 12, 18); d.air(63, 11, 12, 2); rings(d, 'b', [65, 8.4], [67.8, 7.4, 1], [70.6, 7.4, 1], [73.2, 9.4]); hall(d, 75, 19, 1, 13); d.exits(13, 90, 91.5, 93)
      d.gem('fire', [20.6, 11.4], [92, 9.4]); d.gem('water', [47, 5], [78, 10.4]); d.gem('acid', [69.2, 10.6], [40, 9.4]); d.gem('team', [84, 9], [24.8, 11.8])
    }),
    ...rules((three) => [always('rope'), timer('all', 0.4, all(held('fly0'), held('fly1'), ...(three ? [held('fly2')] : [])))], { rope: 3.8 }),
    ...tips(['Cả đội nắm tay nhau. Bạn nhảy thì mình giữ "Ghì".', 'Đi hết dãy vòng theo thứ tự, người sau chờ tay đủ dài rồi hãy nhảy.', 'Bệ bật chỉ nổ khi cả đội đã đứng lên nút: giữ hướng sang phải rồi cùng bay.']),
  },
  // Thời gian: hai làn trên dưới, nút ở làn này mở cửa làn kia trong vài giây.
  baton: {
    id: 'baton', name: 'Chạy Tiếp Sức',
    ...land(3, 1, (d) => {
      hall(d, 1, 94, 2, 14); d.rock(12, 8, 60, 1); d.spawn(14, 3, 5, 7); d.rock(9, 8, 3, 1); for (const x of [10, 24, 39, 56]) d.ladder(x, 8, 6)
      d.plate('u1', 17, 8); d.door('l1', 22, 14, 5); d.plate('l1b', 26, 14); d.door('u1d', 30, 8, 6); d.plate('u2', 35, 8); d.door('l2', 38, 14, 5); d.plate('l2b', 43, 14); d.door('u2d', 47, 8, 6); d.plate('u3', 52, 8); d.door('l3', 55, 14, 5); d.plate('l3b', 60, 14); d.door('u3d', 63, 8, 6)
      d.plate('x1', 28, 14); d.plate('x2', 45, 14); block(d, 33, 14, 2, 1); block(d, 50, 14, 2, 1); d.crumble('k0', 40, 8, 3); d.air(40, 8, 3, 1); d.crumble('k1', 57, 8, 3); d.air(57, 8, 3, 1)
      d.flag(76, 14); d.plate('f1', 79, 14); d.plate('f2', 81, 14); d.door('end', 86, 14, 12); d.exits(14, 88.6, 90.8, 93)
      d.gem('fire', [24, 12.6], [41.5, 5.6]); d.gem('water', [33, 5.6], [51, 11.4]); d.gem('acid', [58.5, 5.6], [66, 12.6]); d.gem('team', [68, 5.4], [36, 12.6])
    }),
    ...rules((three) => { const low = (k: string, x: string) => (three ? all(held(k), held(x)) : any(held(k), held(x))); return [timer('l1', 2.4, held('u1')), timer('u1d', 2.4, low('l1b', 'x1')), timer('l2', 2.4, held('u2')), timer('u2d', 2.4, low('l2b', 'x2')), timer('l3', 2.4, held('u3')), timer('u3d', 2.4, held('l3b')), timer('end', 2.6, three ? all(held('f1'), held('f2')) : any(held('f1'), held('f2')))] }),
    ...tips(['Một bạn chạy làn trên, một bạn làn dưới. Nút làn này mở cửa làn kia.', 'Cửa chỉ mở vài giây sau khi bạn nhả nút: chạy ngay!', 'Sàn gỗ ở làn trên sẽ sập, đừng đứng chờ.'], ['Một bạn chạy làn trên, hai bạn làn dưới. Làn dưới phải đứng đủ hai nút.', 'Cửa chỉ mở vài giây sau khi bạn nhả nút: chạy ngay!', 'Sàn gỗ ở làn trên sẽ sập, đừng đứng chờ.']),
  },
  // Giải đố bằng sức nặng: lấy thùng làm đối trọng đưa bạn lên, rồi chia đôi cho cân.
  weigh: {
    id: 'weigh', name: 'Cân Đo Cả Đội',
    ...land(3, 1, (d) => {
      hall(d, 1, 94, 2, 12); d.spawn(12, 3, 5, 7); d.crate(12, 12, { min: 11, max: 19.5 }); d.air(17, 12, 5, 3); pan(d, 'pan1', 'can', 17, 12, 5); d.air(27, 12, 4, 3); pan(d, 'pan2', 'can', 27, 12); block(d, 31, 12, 10, 4); d.plate('down', 37, 8); d.bridge('stair1', 24, 10, 2); d.bridge('stair2', 28, 9, 1); d.ladder(41, 8, 4)
      d.flag(47, 12)
      d.crate(51, 12, { min: 50.5, max: 59.4 }); d.crate(66, 12, { min: 61.4, max: 66.5 }); for (const x of [22, 26, 68]) d.ladder(x, 12, 3); d.air(58, 12, 5, 3); pan(d, 'pan3', 'can2', 58, 12, 5); d.air(69, 12, 5, 3); pan(d, 'pan4', 'can2', 69, 12, 5); block(d, 74, 12, 2, 2); d.plate('third', 78, 12); d.door('d2', 81, 12, 10); d.flag(84, 12); d.exits(12, 88.5, 90.7, 92.9)
      d.gem('fire', [33, 5.6], [60.5, 9.6]); d.gem('water', [19.5, 13.8], [71.5, 7]); d.gem('acid', [39, 5.6], [66, 9.8]); d.gem('team', [35, 3.8], [75, 8.4])
    }),
    // Đĩa trái đứng yên tới khi có thùng, để thùng không lọt xuống dưới đĩa.
    ...rules((three) => [hold('can.lock', not(aboard('pan1', 1))), hold('can2.lock', not(aboard('pan3', 2))), hold('stair1', held('down')), hold('stair2', held('down')), latch('d2', all({ balanced: 'can2' }, aboard('pan4', 2), ...(three ? [held('third')] : [])), 0.6)]),
    ...tips(['Một bạn đứng đĩa phải. Bạn kia đẩy thùng lên đĩa trái rồi đứng lên luôn: bên nặng chìm, bên nhẹ nổi.', 'Lên tới bục thì giẫm nút cho bậc thang hiện ra.', 'Cửa cuối cần cả hai bạn đứng đĩa phải, đĩa trái nặng bằng. Thùng nặng bằng một người.'], ['Một bạn đứng đĩa phải, bên kia phải nặng hơn thì bạn mới nổi lên.', 'Lên tới bục thì giẫm nút cho bậc thang hiện ra.', 'Cửa cuối cần hai đĩa nặng bằng nhau, và bạn thứ ba giữ nút.']),
  },
} satisfies Record<string, Sketch>
