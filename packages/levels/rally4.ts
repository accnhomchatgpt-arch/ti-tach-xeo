import { all, always, any, held, hold, latch, lever, not, sig, type Sketch } from './draw.ts'
import { blink } from './grand.ts'
import { block, gate, gulf, hall, land, lift, rings, rules, shuttle, tips, trapdoor, type Chase } from './rally.ts'
import { relay } from './rally3.ts'

/** Luật Hai Tầng Mật Báo: bảng tầng trên chỉ số nút tầng dưới và ngược lại. */
const twin = (make: Parameters<typeof rules>[0]) => { const m = (last: string) => ({ see1: 'Dưới: 2', see2: 'Trên: 3', see3: `Dưới: ${last}`, see4: 'Trên: 1' }), r = rules(make); return { coop2: { ...r.coop2, marks: m('2') }, coop3: { ...r.coop3, marks: m('2 và 3') } } }

/** Vòng 4, màn 69 đến 76. */
export const ROUND4 = {
  // Parkour trên tán cây: vòng bám, dây leo, nụ hoa nâng nhau lên ngọn.
  canopy: {
    id: 'canopy', name: 'Rừng Đu Dây',
    ...land(3, 2, (d) => {
      d.air(1, 3, 94, 28); d.spawn(31, 3, 5, 7); gulf(d, 12, 31, 16, 36); rings(d, 'r', [14, 28.4], [17, 28], [20, 27.6, 1], [23, 28, 1], [26, 28.4]); d.flag(34, 31); d.plate('w1', 30, 31); d.plate('w2', 37.5, 31)
      rings(d, 'u', [42, 28.4], [44.4, 27.2], [46.8, 26], [49.2, 24.8]); d.rock(51, 25, 6, 1); d.rock(38, 25, 2, 1); lift(d, 'bud', 57, 25, 4, [57, 13], 4); d.rock(61, 13, 9, 1); d.plate('top', 63, 13); d.flag(66.5, 13); gulf(d, 64, 31, 31, 36)
      d.swing('vine', { x: 75, y: 3, len: 10, span: 0.42, seconds: 2.4 }, 3); d.rock(80, 13, 2, 1); rings(d, 's', [84, 10.4, 1], [87, 10, 1]); d.rock(89, 12, 6, 1); d.exits(12, 90.4, 92.2, 94)
      d.gem('fire', [20, 30], [75, 9.6]); d.gem('water', [39, 23.4], [54, 20]); d.gem('acid', [48, 23], [69, 10]); d.gem('team', [85.5, 9], [59, 10])
    }),
    ...rules((three) => [relay('bud', ['w1', 'w2'], 'top', three)]),
    ...tips(['Nhảy tới vòng là tự bám, bấm nhảy để phóng sang vòng sau. Vòng cam giữ ba giây.', 'Bạn dưới đất tưới nước (giữ nút) thì nụ hoa nâng bạn trên cành lên ngọn.', 'Lên tới ngọn thì giẫm nút đón bạn.'], ['Nhảy tới vòng là tự bám, bấm nhảy để phóng sang vòng sau. Vòng cam giữ ba giây.', 'Hai bạn dưới đất tưới nước (giữ nút) thì nụ hoa nâng bạn trên cành lên ngọn.', 'Lên tới ngọn thì giẫm nút đón hai bạn.']),
  },
  // Bẫy: sàn đổ dây chuyền sau lưng, rồi lỗ hổng chạy như sóng, rồi đổ lần nữa có gờ chắn.
  dominoes: {
    id: 'dominoes', name: 'Sàn Đổ Dây Chuyền',
    ...land(4, 1, (d) => {
      hall(d, 1, 126, 3, 13); d.spawn(13, 3, 5, 7); d.board('b0', 11, 7, 'Đừng đụng vào!'); d.zone('go', 16, 13, 1, 6)
      gulf(d, 15, 13, 45, 18); for (let i = 0; i < 15; i++) d.add(`f${i}`, { kind: 'bridge', x: 15 + i * 3, y: 13, w: 3, h: 1, fake: true, ready: true }); d.rock(28, 12, 1, 1); d.rock(37, 11, 1, 2); d.rock(48, 12, 1, 1)
      d.plate('ga', 62, 13); d.plate('ga2', 65.4, 13); d.door('d1', 68, 13, 10); d.plate('gb', 71, 13); d.flag(74, 13)
      gulf(d, 77, 13, 21, 18); for (let i = 0; i < 7; i++) d.bridge(`w${i}`, 77 + i * 3, 13, 3); d.flag(101, 13); d.board('b1', 104.4, 7, 'Lần cuối, hứa!')
      d.zone('go2', 107, 13, 1, 6); gulf(d, 106, 13, 15, 18); for (let i = 0; i < 5; i++) d.add(`g${i}`, { kind: 'bridge', x: 106 + i * 3, y: 13, w: 3, h: 1, fake: true, ready: true }); d.rock(112, 11, 1, 2); d.rock(117, 12, 1, 1); d.exits(13, 122.2, 123.9, 125.6)
      d.gem('fire', [30, 10.4], [88, 10.4]); d.gem('water', [44, 10.4], [110, 10.4]); d.gem('acid', [53, 10.4], [94, 10.4]); d.gem('team', [37.5, 9], [112.5, 8.8])
    }),
    ...rules((three) => [latch('tip', held('go')), ...Array.from({ length: 15 }, (_, i) => [latch(`n${i}`, sig('tip'), 1 + i * 0.6), hold(`f${i}`, not(sig(`n${i}`)))]).flat(), relay('d1', ['ga', 'ga2'], 'gb', three),
      ...Array.from({ length: 7 }, (_, i) => blink(`w${i}`, 3.5, 2.8, (6 - i) * 0.5)), latch('tip2', held('go2')), ...Array.from({ length: 5 }, (_, i) => [latch(`m${i}`, sig('tip2'), 0.9 + i * 0.55), hold(`g${i}`, not(sig(`m${i}`)))]).flat()]),
    ...tips(['Bước vào là sàn đổ từ sau lưng: đủ cả đội rồi hãy chạy.', 'Đoạn giữa có lỗ hổng chạy ngược về phía mình: nhảy qua nó.', 'Đoạn cuối đổ nhanh hơn, có gờ đá chắn chân.']),
  },
  // Nền di chuyển: ghế đu nối nhau, ghế cao phải ném bạn lên.
  pendulums: {
    id: 'pendulums', name: 'Rừng Con Lắc', stack: true, toss: true,
    ...land(3, 1, (d) => {
      hall(d, 1, 94, 1, 13); d.spawn(13, 3, 5, 7); gulf(d, 10, 13, 18, 18); d.swing('s0', { x: 14.5, y: 1, len: 11, span: 0.4, seconds: 2.4 }, 3); d.swing('s1', { x: 23.5, y: 1, len: 11, span: 0.4, seconds: 2 }, 3); d.flag(33.4, 13)
      gulf(d, 40, 13, 14, 18); d.swing('hi', { x: 47, y: 1, len: 8.3, span: 0.6, seconds: 2.4 }, 3); d.bridge('net', 40, 13, 14); d.plate('b', 57, 13); d.flag(62, 13)
      gulf(d, 66, 13, 22, 18); d.swing('s2', { x: 70, y: 1, len: 11, span: 0.36, seconds: 2 }, 2); rings(d, 'v', [76.6, 9.6], [79.4, 9.6, 1]); d.swing('s4', { x: 84, y: 1, len: 11, span: 0.36, seconds: 2 }, 2)
      d.exits(13, 89.4, 91.4, 93.4)
      d.gem('fire', [19, 8.6], [70, 9]); d.gem('water', [47, 6], [84, 9]); d.gem('acid', [30, 10], [78, 7]); d.gem('team', [59.6, 9.6], [14.5, 8])
    }),
    ...rules(() => [hold('net', held('b'))]),
    ...tips(['Bước lên ghế lúc nó về sát bờ, đứng yên rồi nhảy khi nó tới bờ kia.', 'Ghế giữa treo cao: ném một bạn lên lúc ghế đu lại gần.', 'Bạn sang được thì giẫm nút cho cầu hiện ra. Chặng cuối phải từ ghế phóng vào vòng rồi rơi trúng ghế sau.']),
  },
  // Kéo, đỡ đồng đội: bập bênh bắn bạn vào vòng bám, qua vực, lên nóc.
  catapult: {
    id: 'catapult', name: 'Máy Bắn Bạn', stack: true, toss: true,
    ...land(3, 2, (d) => {
      d.air(1, 17, 27, 14); d.spawn(31, 3, 5, 7); d.add('t0', { kind: 'seesaw', x: 10, y: 30, w: 8, drop: 1, launch: 9 }); rings(d, 'r', [19.9, 23], [22.8, 22]); d.rock(26, 23, 19, 8); d.plate('p1', 29, 23)
      for (const [i, [x, y]] of ([[23, 29], [19, 27], [23, 25]] as const).entries()) d.bridge(`st${i}`, x, y, 2)
      d.air(28, 7, 67, 16); d.add('t1', { kind: 'seesaw', x: 34, y: 22, w: 8, drop: 1, launch: 10 }); gulf(d, 45, 23, 5, 36); d.plate('p2', 53, 23); d.bridge('br', 45, 23, 5); d.flag(57, 23)
      d.add('t2', { kind: 'seesaw', x: 62, y: 22, w: 8, drop: 1, launch: 14 }); d.air(60, 3, 34, 4); d.rock(74, 11, 21, 7); d.rock(74, 18, 21, 5); d.plate('p3', 78, 11); d.spring('sp', 71, 23, 2, 14.5); d.flag(82, 11); block(d, 85, 11, 2, 1); d.exits(11, 89, 91, 93)
      d.gem('fire', [21, 19.4], [86, 7.6]); d.gem('water', [47.5, 15], [66, 13]); d.gem('acid', [34, 20], [72, 8]); d.gem('team', [4, 27.6], [55, 19.6])
    }),
    ...rules(() => [hold('st0', held('p1')), hold('st1', held('p1')), hold('st2', held('p1')), hold('br', held('p2')), hold('sp', held('p3'))]),
    ...tips(['Đứng ở đầu bập bênh, bạn nhảy xuống đầu kia là mình bay.', 'Đang bay thì vẫn lái được: nhắm vào vòng bám hoặc bờ bên kia.', 'Ai bay qua trước thì giẫm nút cho bạn có đường đi.']),
  },
  // Vượt chướng ngại vật: một bạn ngồi trên đài tắt từng nhóm tia cho bạn chạy.
  gauntlet: {
    id: 'gauntlet', name: 'Điều Khiển Từ Xa',
    ...land(3, 1, (d) => {
      hall(d, 1, 94, 1, 13); d.spawn(13, 5, 7, 9); d.rock(4, 6, 47, 1); d.ladder(3, 6, 7); d.board('b0', 14, 3, 'Phòng điều khiển')
      for (const [i, [k, x]] of ([['a', 13], ['b', 18], ['a', 23], ['b', 28], ['c', 34], ['a', 39], ['c', 44]] as const).entries()) d.beam(`${k}${i}`, x, 7, 2, 6, 'down')
      d.plate('pa', 20, 6); d.plate('pb', 26, 6); d.plate('pc', 34, 6); d.beam('zu', 30, 1, 1, 5, 'down'); d.lever('off', 49, 13); d.flag(54, 13)
      gulf(d, 58, 13, 10, 18); shuttle(d, 'raft', 58, 13, 3, [65, 13], 3); d.beam('m0', 62, 1, 2, 17, 'down'); for (const [i, x] of [72, 76, 80].entries()) d.beam(`v${i}`, x, 1, 2, 12, 'down'); d.exits(13, 87.4, 89.7, 92)
      d.gem('fire', [21.5, 11.8], [63, 9.6]); d.gem('water', [31.4, 11.8], [75, 10]); d.gem('acid', [42, 11.8], [79, 10]); d.gem('team', [46, 4.4], [84, 9.6])
    }),
    ...rules(() => [latch('done', lever('off')), ...(['a0', 'a2', 'a5'] as const).map((k) => hold(k, any(held('pa'), sig('done')))), ...['b1', 'b3'].map((k) => hold(k, any(held('pb'), sig('done')))), ...['c4', 'c6'].map((k) => hold(k, any(held('pc'), sig('done')))),
      blink('zu', 2.4, 1.4), blink('m0', 3, 2.2), blink('v0', 2.6, 1.3), blink('v1', 2.6, 1.3, 0.65), blink('v2', 2.6, 1.3, 1.3)]),
    ...tips(['Một bạn lên đài, mỗi nút tắt một nhóm tia. Bạn ở dưới chạy từng khoảng một và nói cho bạn biết.', 'Chạy tới cuối thì gạt cần: mọi tia tắt hẳn, gọi bạn xuống.', 'Đoạn sau tia tắt như sóng: chạy một mạch.'], ['Một bạn lên đài, mỗi nút tắt một nhóm tia. Hai bạn ở dưới chạy từng khoảng một và nói cho bạn biết.', 'Chạy tới cuối thì gạt cần: mọi tia tắt hẳn, gọi bạn xuống.', 'Đoạn sau tia tắt như sóng: chạy một mạch.']),
  },
  // Buộc dây: cả đội bị trói chung mà tuyết lở đuổi theo.
  chaingang: {
    id: 'chaingang', name: 'Trốn Trại Dính Chùm',
    fog: { when: held('run'), from: 2, to: 112, speed: 2.2, chase: { look: 'snow', top: 3, bottom: 18 } } satisfies Chase,
    ...land(4, 1, (d) => {
      hall(d, 1, 126, 3, 13); d.spawnAt([4, 13], [5.6, 13], [7.2, 13]); block(d, 13, 13, 2, 1); d.flag(20, 13); d.zone('run', 27, 13, 1.5, 10); d.board('b0', 24, 7, 'Báo động!')
      block(d, 34, 13, 2, 2); gulf(d, 42, 13, 2, 18); gulf(d, 50, 13, 3, 18); block(d, 59, 13, 3, 1); block(d, 62, 13, 3, 2); d.plate('g0', 69.4, 13); d.door('d1', 74, 13, 10); gulf(d, 79, 13, 8, 18); for (let i = 0; i < 4; i++) d.crumble(`c${i}`, 79 + i * 2, 13, 2)
      block(d, 92, 13, 2, 2); gulf(d, 99, 13, 3, 18); d.spring('boing', 106, 13, 2, 3, 6); d.flag(115, 13); d.exits(13, 119, 121.4, 123.8)
      d.gem('fire', [35, 9.6], [100.5, 10.4]); d.gem('water', [43, 10.4], [93, 9.6]); d.gem('acid', [51.5, 10.4], [83, 10.4]); d.gem('team', [63.5, 9], [109, 9])
    }),
    ...rules(() => [always('rope'), latch('d1', held('g0'), 0.6)], { rope: 4.5 }),
    ...tips(['Cả đội bị trói chung một dây: hô "nhảy" rồi cùng nhảy.', 'Ai rớt xuống hố thì bạn ghì lại, giữ nhảy để leo dây lên.', 'Cửa cần đứng yên trên nút một chút mới mở. Đừng cuống!']),
  },
  // Thời gian: vào tận đáy hầm gạt kíp nổ rồi chạy ra, đường cũ đã sập.
  bomb: {
    id: 'bomb', name: 'Bom Hẹn Giờ',
    ...land(2, 2, (d) => {
      hall(d, 1, 62, 3, 13); d.spawn(13, 16, 18, 20); d.door('out', 11, 13, 10); d.exits(13, 3, 5.5, 8); d.board('b0', 5.5, 7, 'Lối ra (chưa mở)'); block(d, 36, 13, 2, 2); block(d, 46, 13, 2, 1)
      d.ladder(60, 13, 18); hall(d, 1, 62, 21, 31); gate(d, 'cap', 56, 31, 10); d.plate('k1', 50, 31); d.plate('k2', 47.6, 31); d.door('d1', 44, 31, 10); d.plate('k3', 40, 31); block(d, 34, 31, 2, 2)
      d.air(27, 13, 4, 8); trapdoor(d, 'lid', 27, 13, 4); d.board('b1', 10, 26, 'Đừng gạt cái này'); d.flag(8, 31); d.lever('fuse', 3, 31); d.air(14, 31, 4, 5); d.add('sink', { kind: 'bridge', x: 14, y: 31, w: 4, h: 1, fake: true, ready: true }); d.rock(20, 29, 2, 2); d.spring('up', 28, 31, 2, 19.5)
      d.rock(23, 12, 2, 1); d.beam('z0', 20, 3, 1, 10, 'down')
      d.gem('fire', [37, 9.6], [25, 28]); d.gem('water', [47, 10], [35, 27.6]); d.gem('acid', [54, 11.4], [16, 28]); d.gem('team', [42, 28], [29, 8])
    }),
    ...rules((three) => [latch('armed', lever('fuse')), hold('out', sig('armed')), hold('cap', not(sig('armed'))), hold('lid', not(sig('armed'))), latch('fall', sig('armed'), 5), hold('sink', not(sig('fall'))), hold('up', sig('armed')), hold('d1', any(sig('armed'), three ? all(held('k1'), held('k2')) : any(held('k1'), held('k2')), held('k3'))), hold('z0', any(not(sig('armed')), { clock: 2, on: 1.2 }))], { escape: { when: sig('armed'), seconds: 25 } }),
    ...tips(['Đi vào nhớ đường: cửa giữa phải giữ nút cho nhau.', 'Gạt kíp nổ là có 25 giây. Sàn sau lưng sập, thang bị chặn!', 'Đường ra mới: bệ bật dưới cái nắp vừa mở.']),
  },
  // Giải đố: hai tầng không thấy nhau, bảng ở tầng này chỉ nút cho tầng kia.
  twinmaze: {
    id: 'twinmaze', name: 'Hai Tầng Mật Báo',
    ...land(2, 2, (d) => {
      hall(d, 1, 62, 3, 13); d.spawn(13, 5, 7, 9); d.ladder(2, 13, 18); hall(d, 1, 62, 21, 31)
      // Mỗi chặng: ba nút, chỉ một nút đúng. Trên sai thì lọt sàn, dưới sai thì bị bật ngược.
      for (const [k, x] of [['p', 14], ['q', 38]] as const) for (let i = 0; i < 3; i++) { const u = x + i * 4; d.air(u, 14, 2, 7); trapdoor(d, `${k}t${i}`, u, 13, 2); d.zone(`${k}u${i}`, u, 13, 2, 1); d.board(`${k}m${i}`, u + 1, 10.4, String(i + 1)); d.plate(`${k}d${i}`, u + 1, 31); d.spring(`${k}s${i}`, u, 31, 2, 3, -7); d.board(`${k}n${i}`, u + 1, 28.4, String(i + 1)) }
      d.board('see1', 9, 7, '?'); d.board('see2', 8, 25, '?'); d.door('u1', 27, 13, 10); d.door('l1', 27, 31, 10); d.board('see3', 35.4, 7, '?'); d.board('see4', 35.4, 25, '?'); d.door('u2', 52, 13, 10); d.door('l2', 52, 31, 10)
      d.plate('end1', 57, 13); d.plate('end2', 55, 31); d.air(59, 13, 3, 8); d.door('cap', 59, 14, 1); d.exits(31, 57, 59, 61)
      d.gem('fire', [23.6, 7.6], [34, 28]); d.gem('water', [15, 27], [54.6, 9.6]); d.gem('acid', [47, 27], [35, 10]); d.gem('team', [24.6, 27.6], [11.6, 10])
    }),
    ...twin((three) => {
      const wrong = (good: number[]) => [0, 1, 2].filter((i) => !good.includes(i)), [a, b, c, e] = [[2], [1], [0], three ? [1, 2] : [1]]
      const lane = (k: string, up: number[], down: number[]) => [...wrong(up).map((i) => hold(`${k}x${i}`, held(`${k}u${i}`))), ...[0, 1, 2].map((i) => hold(`${k}t${i}`, up.includes(i) ? { all: [] } : not(sig(`${k}x${i}`)))), ...[0, 1, 2].map((i) => hold(`${k}s${i}`, down.includes(i) ? { any: [] } : held(`${k}d${i}`)))]
      return [...lane('p', a!, b!), latch('l1', held('pu2')), latch('u1', held('pd1')), ...lane('q', c!, e!), latch('l2', held('qu0')), latch('u2', all(...e!.map((i) => held(`qd${i}`)))), latch('cap', all(held('end1'), held('end2')), 0.4)]
    }),
    ...tips(['Chia nhau: một bạn tầng trên, một bạn tầng dưới. Bảng ở tầng này chỉ nút đúng cho tầng kia.', 'Nút sai: tầng trên lọt sàn, tầng dưới bị bật ngược. Leo thang bên trái để quay lại.', 'Cuối đường, hai bạn cùng đứng nút một lúc.'], ['Chia nhau: một bạn tầng trên, hai bạn tầng dưới. Bảng ở tầng này chỉ nút đúng cho tầng kia.', 'Nút sai: tầng trên lọt sàn, tầng dưới bị bật ngược. Leo thang bên trái để quay lại.', 'Cuối đường, trên và dưới cùng đứng nút một lúc.']),
  },
} satisfies Record<string, Sketch>
