import { always, any, held, hold, latch, lever, type Sketch } from './draw.ts'
import { blink } from './grand.ts'
import { block, gulf, hall, land, lift, rules, tips, type Chase } from './rally.ts'

/** Màn 85 đến 88: làm quen đồ chơi mới bằng những trò dễ cười. */
export const TOYBOX1 = {
  // Bạt nhún: tự nảy chỉ được sáu phần, bạn nhảy xuống thì mình mới bay hết cỡ.
  bounce: {
    id: 'bounce', name: 'Bạt Nhún Liên Hoàn',
    ...land(3, 2, (d) => {
      hall(d, 1, 30, 3, 33); d.spawn(33, 3, 5, 7); d.add('t0', { kind: 'tramp', x: 11, y: 33, w: 6, max: 11 }); d.rock(20, 25, 11, 11); d.lever('u0', 29, 25); lift(d, 'e0', 18, 33, 2, [18, 25], 5); d.flag(25, 25)
      d.rock(5, 27, 4, 1); d.rock(1, 21, 5, 1); d.add('v0', { kind: 'veil', x: 1, y: 17, w: 4, h: 4 })
      d.air(31, 3, 30, 33); d.rock(31, 25, 4, 11); d.rock(39, 27, 4, 9); d.add('t1', { kind: 'tramp', x: 39, y: 27, w: 4, max: 10 }); d.rock(47, 25, 4, 11); d.add('t2', { kind: 'tramp', x: 47, y: 25, w: 4, max: 10 }); d.rock(55, 23, 4, 13); d.add('t3', { kind: 'tramp', x: 55, y: 23, w: 4, max: 10 })
      d.rock(61, 18, 8, 18); d.air(61, 3, 8, 15); d.flag(65, 18); hall(d, 69, 26, 3, 33); d.ladder(69, 33 - 15, 15); d.add('t4', { kind: 'tramp', x: 74, y: 33, w: 8, max: 15 })
      d.rock(85, 20, 10, 2); lift(d, 'e1', 83, 33, 2, [83, 20], 6); d.lever('u1', 86.4, 20); d.exits(20, 89, 91.3, 93.6); d.add('v1', { kind: 'veil', x: 89, y: 28, w: 6, h: 5 })
      d.gem('fire', [14, 23], [49, 17.4]); d.gem('water', [22.5, 16.8], [57, 16]); d.gem('acid', [41, 20.4], [77, 19.4]); d.gem('team', [2.6, 19.6], [93, 31.6])
    }),
    ...rules(() => [hold('e0.auto', lever('u0')), hold('e1.auto', lever('u1'))]),
    ...tips(['Một mình nhảy thì nảy thấp. Đứng yên trên bạt để bạn nhảy xuống, mình sẽ bay vọt lên.', 'Từ gò cao lao xuống bạt lớn: càng cao thì bạn càng bay xa.', 'Ai lên trước thì gạt cần gọi thang máy cho bạn.']),
  },
  // Cõng: lội hồ, ném qua vực, kê đầu cho bạn trèo, kéo nhau khỏi bãi kẹo dính.
  piggyrun: {
    id: 'piggyrun', name: 'Cõng Nhau Qua Vực Thẳm', stack: true, toss: true,
    fog: { when: held('run'), from: 128, to: 88, speed: 2.7, chase: { look: 'snow', top: 21, bottom: 34 } } satisfies Chase,
    ...land(4, 2, (d) => {
      hall(d, 1, 58, 9, 15); d.spawn(15, 3, 5, 7)
      for (const [role, k, x] of [['fire', 'F', 13], ['water', 'W', 26], ['acid', 'A', 39]] as const) { d.pool(k, x, 15, 8); d.bridge(`br.${role}`, x, 15, 8) }
      d.flag(51, 15); d.air(59, 5, 6, 31); hall(d, 65, 17, 5, 15); d.lever('u0', 71, 15); d.bridge('span', 59, 15, 6); d.flag(75, 15)
      hall(d, 82, 45, 2, 12); d.crate(86.5, 12, { min: 80.5, max: 88 }); d.rock(93, 6, 6, 1); d.add('v0', { kind: 'veil', x: 93, y: 2, w: 6, h: 4 }); block(d, 104, 12, 2, 2); d.flag(119, 12); d.ladder(125, 12, 20)
      hall(d, 67, 60, 23, 32); d.zone('run', 113, 32, 2, 9); d.add('goo0', { kind: 'goo', x: 96, y: 31, w: 12, h: 1 }); block(d, 91, 32, 2, 1); d.add('goo1', { kind: 'goo', x: 79, y: 31, w: 9, h: 1 }); d.exits(32, 70, 72.5, 75)
      d.gem('fire', [17, 13.4], [102, 30]); d.gem('water', [30, 13.4], [85, 30]); d.gem('acid', [43, 13.4], [110, 9]); d.gem('team', [96, 4.6])
    }),
    ...rules(() => [always('br.$z'), hold('span', lever('u0'))]),
    ...tips(['Ai lội được hồ nào thì cõng bạn qua hồ đó.', 'Vực rộng quá: đứng sát mép rồi ném bạn sang, bạn gạt cần kéo cầu ra.', 'Bậc cao: đứng cho bạn trèo lên đầu, bạn đẩy thùng xuống làm bậc. Bãi kẹo cuối đường: đi sát nhau, ai dính thì bạn kéo ra ngay.']),
  },
  // Gió: quạt nâng, quạt đổi nhịp, thổi cầu phá tường, bay theo gió qua vực, chạy ngược gió.
  windmill: {
    id: 'windmill', name: 'Nhà Máy Gió Điên Loạn',
    ...land(4, 2, (d) => {
      hall(d, 1, 30, 3, 32); d.spawn(32, 2.5, 4.5, 6.5); d.plate('p0', 9, 32); d.add('fan0', { kind: 'wind', x: 14, y: 8, w: 4, h: 24, vy: -7 }); d.rock(19, 12, 12, 1); d.plate('p1', 27, 12); d.rock(22, 23, 4, 1); d.rock(6, 18, 5, 1); d.flag(23, 12)
      d.air(31, 3, 28, 33); d.rock(31, 12, 6, 2); const fan = (id: string, x: number, w: number) => d.add(id, { kind: 'wind', x, y: 6, w, h: 18, vy: -6 }); fan('fan1', 38, 5); fan('fan2', 46, 5); fan('fan3', 54, 4)
      hall(d, 59, 69, 3, 12); d.flag(61, 12); d.plate('p2', 63.6, 12); d.plate('p3', 65.6, 12); d.add('gale', { kind: 'wind', x: 68, y: 3, w: 38, h: 9, vx: 8 }); d.ball(73, 12, 1.3); block(d, 68, 12, 2, 2); d.rock(71, 8, 6, 1); d.add('wall0', { kind: 'door', x: 90, y: 3, w: 1, h: 9, crack: 4 }); d.add('wall1', { kind: 'door', x: 98, y: 3, w: 1, h: 9, crack: 4 })
      d.plate('p4', 104.5, 12); gulf(d, 107, 12, 9, 17); d.air(107, 12, 9, 8); d.pool('F', 107, 20, 3); d.pool('W', 110, 20, 3); d.pool('A', 113, 20, 3); d.add('gust', { kind: 'wind', x: 106, y: 3, w: 11, h: 9, vx: 7 }); d.plate('p5', 119, 12); d.flag(121, 12)
      d.air(123, 12, 4, 20); d.add('soft', { kind: 'wind', x: 123, y: 13, w: 4, h: 18, vy: 5 }); hall(d, 88, 39, 24, 32); d.add('blow', { kind: 'wind', x: 97, y: 24, w: 24, h: 8, vx: 10 }); block(d, 115, 32, 1, 2); block(d, 106, 32, 1, 2); d.pool('F', 100, 32, 1); d.pool('W', 101, 32, 1); d.pool('A', 102, 32, 1); d.exits(32, 90, 92.3, 94.6)
      d.gem('fire', [24, 21.6], [111, 9]); d.gem('water', [48.5, 4.6], [110, 29]); d.gem('acid', [40.5, 9], [94, 8]); d.gem('team', [8, 16.6], [125, 26])
    }),
    ...rules((three) => [hold('fan0', any(held('p0'), held('p1'))), blink('fan1', 4, 2.6), blink('fan2', 4, 2.6, 2), blink('fan3', 4, 2.6), hold('gale', three ? { all: [held('p2'), held('p3')] } : any(held('p2'), held('p3'))), hold('gust', any(held('p4'), held('p5'))), blink('blow', 3.6, 1.5)]),
    ...tips(['Giữ nút cho quạt chạy, bạn đứng vào luồng gió là bay lên.', 'Quạt giữa vực thở theo nhịp: đang bay thì lướt sang quạt kế trước khi nó tắt.', 'Bật gió lớn cho quả cầu lăn đi phá hai bức tường nứt. Đừng đứng trước mặt nó!', 'Nhảy thuận gió thì qua được vực. Ngược gió thì nép sau tường mà chờ.']),
  },
  // Bập bênh: rơi càng cao, bạn đầu kia bay càng cao; thay nhau làm đạn.
  slingseat: {
    id: 'slingseat', name: 'Bập Bênh Khổng Lồ',
    ...land(3, 2, (d) => {
      const see = (id: string, x: number, y: number, w: number, launch: number) => d.add(id, { kind: 'seesaw', x, y, w, drop: 2, launch, power: 3 })
      hall(d, 1, 31, 3, 33); d.spawn(33, 1.6, 2.6, 3.6); d.air(11, 33, 12, 2); see('see0', 11, 33, 12, 18); d.rock(5, 27, 4, 6); d.ladder(4, 27, 6); d.ladder(9, 27, 6); d.rock(26, 24, 6, 12); d.rock(3, 20, 6, 1); d.lever('u0', 4.4, 20); lift(d, 'e0', 24, 33, 2, [24, 24], 5); d.door('g0', 31, 24, 21)
      d.add('v0', { kind: 'veil', x: 1, y: 3, w: 5, h: 8 }); d.rock(1, 11, 5, 1)
      d.air(32, 3, 31, 33); d.rock(32, 24, 7, 12); d.flag(37, 24); d.rock(33, 19, 3, 5); d.ladder(32, 19, 5); d.ladder(36, 19, 5); see('see1', 39, 24, 12, 14); d.rock(39, 26, 12, 10); d.rock(56, 19, 7, 17); d.lever('u1', 60, 19); d.bridge('b1', 51, 24, 4); d.ladder(55, 19, 5); d.rock(55, 24, 1, 12); d.flag(61.4, 19)
      d.air(63, 3, 32, 30); d.rock(63, 19, 5, 14); d.ladder(68, 19, 14); d.air(71, 33, 14, 2); see('see2', 71, 33, 14, 23); d.rock(89, 15, 6, 1); lift(d, 'e1', 87, 33, 2, [87, 15], 7); d.lever('u2', 89.8, 15); d.exits(15, 91, 92.6, 94.2); d.rock(75, 11, 5, 1)
      d.gem('fire', [27, 21.4], [52, 13]); d.gem('water', [14, 22], [78, 9.6]); d.gem('acid', [34, 17.4], [85, 18]); d.gem('team', [3, 9.4], [93, 31.6])
    }),
    ...rules(() => [latch('g0', lever('u0')), hold('e0.auto', lever('u0')), latch('b1', lever('u1')), hold('e1.auto', lever('u2'))]),
    ...tips(['Bạn đứng một đầu bập bênh, mình leo lên gò rồi nhảy xuống đầu kia.', 'Ai đang ở trên cao thì làm viên đạn cho lượt sau: từ gờ phải nhảy xuống, bạn ở đầu trái bay lên lấy cần.', 'Rơi càng cao thì bạn bay càng cao. Nhớ kéo thang máy cho người ở lại.']),
  },
} satisfies Record<string, Sketch>
