import { all, any, flag, held, hold, latch, lever, not, timer, type Sketch } from './draw.ts'
import { blink } from './grand.ts'
import { block, gulf, hall, land, lift, post, rings, rules, shuttle, tips } from './rally.ts'

/** Vòng 1, màn 45 đến 52: mỗi màn làm quen một dạng thử thách. */
export const ROUND1 = {
  // Parkour: cột cao thấp giữa vực, cõng nhau lên bờ, cột cuối là cột giả.
  stilts: {
    id: 'stilts', name: 'Cột Cà Kheo', stack: true,
    ...land(3, 1, (d) => {
      hall(d, 1, 94, 2, 13); d.spawn(13, 3, 5, 7)
      gulf(d, 10, 13, 18, 18); post(d, 13, 12, 2, 18); post(d, 18, 10, 2, 18); post(d, 23, 12, 2, 18)
      d.flag(34, 13); block(d, 41, 13, 9, 3); d.plate('up1', 43.5, 10); d.plate('up2', 46.5, 10); d.bridge('step', 38, 12, 3)
      gulf(d, 50, 10, 22, 18); post(d, 53, 11, 2, 18); d.crumble('c0', 58, 9, 2); post(d, 63, 10, 2, 18); d.crumble('c1', 68, 11, 2)
      d.flag(75, 13); gulf(d, 79, 13, 8, 18); post(d, 81, 11, 1, 18); d.fake('fk', 83, 13, 2); d.board('b', 84, 6, 'Cột này chắc lắm!')
      d.exits(13, 89, 91, 93)
      d.gem('fire', [19, 8.6], [59, 7.6]); d.gem('water', [24, 10.4], [69, 9.6]); d.gem('acid', [14, 10.4], [64, 8.4]); d.gem('team', [84, 11.8], [31, 8.4])
    }),
    ...rules((three) => [hold('step', three ? all(held('up1'), held('up2')) : any(held('up1'), held('up2')))]),
    ...tips(['Bờ đá cao quá thì nhảy lên đầu bạn rồi nhảy tiếp.', 'Lên trước thì đứng lên nút: bậc thang hiện ra cho bạn.', 'Cột có vết nứt là cột giả.'], ['Bờ đá cao quá thì nhảy lên đầu bạn rồi nhảy tiếp.', 'Hai bạn lên trước cùng đứng hai nút: bậc thang hiện ra cho bạn cuối.', 'Cột có vết nứt là cột giả.']),
  },
  // Bẫy: quà nằm trên sàn giả; người rơi xuống hầm lại là người mở đường.
  gifts: {
    id: 'gifts', name: 'Quà Này Thật Không?', stack: true, toss: true,
    ...land(2, 2, (d) => {
      hall(d, 1, 61, 3, 13); d.spawn(13, 3, 5, 7); d.board('b1', 15.5, 7, 'Quà nè, lại đây!'); d.air(14, 14, 3, 8); d.fake('fk1', 14, 13, 3)
      d.air(18, 22, 28, 9); d.air(14, 22, 4, 9); d.plate('under1', 29, 31); d.plate('under2', 34.5, 31); d.door('d1', 26, 13, 10); d.ladder(20, 13, 18)
      d.plate('call', 36, 13); d.air(39, 13, 4, 9); d.spring('sp', 40, 31, 2, 20.5, 4); d.flag(47, 13)
      d.board('b2', 55, 7, 'Quà thật 100%'); d.air(52, 14, 8, 8); d.fake('fk2', 52, 13, 8)
      d.air(46, 22, 15, 9); d.board('b3', 53, 25, 'Hì hì'); block(d, 57, 31, 4, 5); d.plate('pop', 59.5, 26); d.door('d2', 45, 31, 9); d.plate('back1', 42, 31); d.plate('back2', 38, 31)
      d.door('dx', 13, 31, 9); d.air(1, 22, 13, 9); d.exits(31, 4, 6.5, 9)
      d.gem('fire', [15.5, 11.8], [54, 11.8]); d.gem('water', [22, 29.8], [56, 11.8]); d.gem('acid', [31, 11.8], [58, 11.8]); d.gem('team', [59.5, 24.6], [24, 29.8])
    }),
    ...rules((three) => [hold('d1', three ? all(held('under1'), held('under2')) : any(held('under1'), held('under2'))), hold('sp', held('call')), hold('d2', any(held('pop'), three ? all(held('back1'), held('back2')) : any(held('back1'), held('back2')))), hold('dx', flag(0))]),
    ...tips(['Cứ để một bạn lọt bẫy: dưới hầm có nút mở cửa cho người ở trên.', 'Người ở trên qua cửa rồi giẫm nút gọi bệ bật cho bạn lên.', 'Lần thứ hai thì cả đội cùng lọt. Ném một bạn lên bục giẫm nút.'], ['Để hai bạn lọt bẫy: dưới hầm có hai nút mở cửa cho người ở trên.', 'Người ở trên qua cửa rồi giẫm nút gọi bệ bật cho hai bạn lên.', 'Lần thứ hai thì cả đội cùng lọt. Ném một bạn lên bục giẫm nút, hai bạn qua cửa rồi giữ nút bên kia.']),
  },
  // Nền di chuyển: hai chuyến buýt lệch nhau, một chuyến phải có bạn cầm lái, một chuyến có gờ chắn.
  buses: {
    id: 'buses', name: 'Xe Buýt Bay',
    ...land(3, 1, (d) => {
      hall(d, 1, 94, 3, 13); d.spawn(13, 3, 5, 7); gulf(d, 10, 13, 28, 18); shuttle(d, 'bus1', 10, 13, 3, [18, 13]); post(d, 22, 12, 3, 18); shuttle(d, 'bus2', 26, 13, 3, [34, 10])
      d.flag(42, 13); d.plate('go1', 45.5, 13); gulf(d, 48, 13, 13, 18); lift(d, 'cab', 48, 13, 4, [57, 13], 5); d.plate('go2', 66.5, 13); d.plate('go3', 69, 13)
      d.flag(72.5, 13); gulf(d, 75, 13, 13, 18); shuttle(d, 'bus3', 75, 13, 4, [84, 13], 2.6); d.rock(80, 12, 1, 1); d.rock(84, 11, 1, 2); d.board('b', 82, 6, 'Coi chừng gờ!')
      d.exits(13, 89.4, 91.4, 93.4)
      d.gem('fire', [15, 10.6], [54, 10.4]); d.gem('water', [23.5, 9.4], [80.5, 9.8]); d.gem('acid', [30, 8.6], [84.5, 8.8]); d.gem('team', [35.5, 6.2], [77, 10.4])
    }),
    ...rules((three) => [hold('cab', any(held('go1'), three ? all(held('go2'), held('go3')) : any(held('go2'), held('go3'))))]),
    ...tips(['Chờ xe tới sát bến rồi hãy nhảy.', 'Xe giữa chỉ chạy khi có bạn giữ nút. Sang bờ rồi thì nhả ra cho xe về đón, xong giữ nút bên này.', 'Chuyến cuối có gờ đá chắn: nhảy qua gờ, không thì bị gạt xuống.'], ['Chờ xe tới sát bến rồi hãy nhảy.', 'Xe giữa chỉ chạy khi có bạn giữ nút. Bên kia cần hai bạn cùng giữ mới đón được người cuối.', 'Chuyến cuối có gờ đá chắn: nhảy qua gờ, không thì bị gạt xuống.']),
  },
  // Kéo, đỡ đồng đội: ném lên bục, ném vào vòng bám, hất bằng bập bênh.
  circus: {
    id: 'circus', name: 'Gánh Xiếc Tí Hon', stack: true, toss: true,
    ...land(3, 1, (d) => {
      hall(d, 1, 94, 1, 14); d.spawn(14, 3, 5, 7); block(d, 16, 14, 8, 5); d.plate('up', 20, 9); d.spring('sp1', 13, 14, 2, 6.5)
      gulf(d, 34, 14, 14, 18); rings(d, 'r', [36, 8], [39, 8], [42, 8], [45, 8]); d.plate('net', 51.5, 14); d.bridge('span', 34, 14, 14); d.flag(56, 14)
      d.add('tilt', { kind: 'seesaw', x: 67, y: 13, w: 8, drop: 1, launch: 9 }); block(d, 78, 14, 8, 7); d.plate('pop', 81.5, 7); d.spring('sp2', 76, 14, 2, 9)
      d.exits(14, 88.5, 90.7, 92.9)
      d.gem('fire', [18, 7.6], [73, 10]); d.gem('water', [40.5, 9.4], [79, 5]); d.gem('acid', [22.6, 7.6], [84, 5.6]); d.gem('team', [46.5, 5.6], [70, 6])
    }),
    ...rules(() => [hold('sp1', held('up')), hold('span', held('net')), hold('sp2', held('pop'))]),
    ...tips(['Nhảy lên đầu bạn, bạn bấm "Ném" là bay lên bục.', 'Bị ném về phía vòng thì tự bám. Bấm nhảy để phóng sang vòng sau.', 'Một bạn đứng đầu này bập bênh, bạn kia nhảy xuống đầu kia.']),
  },
  // Vượt chướng ngại vật: tia chớp tắt, sàn điện, đèn xanh đèn đỏ do bạn cầm.
  lasers: {
    id: 'lasers', name: 'Đèn Xanh Đèn Đỏ',
    ...land(3, 1, (d) => {
      hall(d, 1, 94, 3, 13); d.spawn(13, 3, 5, 7)
      for (const [i, x] of [11, 15, 19].entries()) d.beam(`z${i}`, x, 3, 2, 10, 'down')
      for (const x of [28, 35, 41]) block(d, x, 13, 2, 2)
      for (const [i, [x, w]] of ([[24, 4], [30, 5], [37, 4], [43, 4]] as const).entries()) d.beam(`e${i}`, x, 12, w, 1, 'right')
      d.flag(50, 13); d.plate('p1', 53, 13); d.plate('p2', 55, 13); d.beam('stop', 57, 3, 3, 10, 'down'); d.beam('wait', 61, 3, 2, 10, 'down'); d.plate('q1', 66, 13); d.board('b', 60.5, 2, 'Dừng')
      d.flag(70, 13); gulf(d, 74, 13, 10, 18); d.crumble('c0', 76, 13, 2); d.crumble('c1', 80, 13, 2); d.beam('z3', 78, 3, 2, 14, 'down'); d.beam('z4', 85, 3, 2, 10, 'down')
      d.exits(13, 89, 91, 93)
      d.gem('fire', [17.9, 11.8], [81, 11]); d.gem('water', [29, 9.6], [92, 9.6]); d.gem('acid', [36, 9.6], [77, 11]); d.gem('team', [42, 8.8], [60.5, 11.8])
    }),
    ...rules((three) => [blink('z0', 2.4, 1.2), blink('z1', 2.4, 1.2, 0.6), blink('z2', 2.4, 1.2, 1.2), blink('e0', 3, 1.6), blink('e1', 3, 1.6, 0.7), blink('e2', 3, 1.6, 1.4), blink('e3', 3, 1.6, 2.1), blink('z3', 2.4, 1.4), blink('z4', 2.4, 1.2, 1.2),
      hold('stop', any(three ? all(held('p1'), held('p2')) : any(held('p1'), held('p2')), held('q1'))), hold('wait', not({ signal: 'stop' }))]),
    ...tips(['Tia chớp tắt đều nhịp: đứng sát rồi chạy ngay khi tắt.', 'Sàn có điện thì đứng trên bục.', 'Bạn giữ nút thì tia đầu tắt, tia sau bật; nhả ra thì ngược lại. Hô cho nhau: xanh, đỏ!'], ['Tia chớp tắt đều nhịp: đứng sát rồi chạy ngay khi tắt.', 'Sàn có điện thì đứng trên bục.', 'Hai bạn cùng giữ nút thì tia đầu tắt, tia sau bật; nhả ra thì ngược lại. Hô cho nhau: xanh, đỏ!']),
  },
  // Buộc dây: dắt nhau qua khe, xuống hố gạt cần, lên chung một chuyến phà.
  leash: {
    id: 'leash', name: 'Dắt Nhau Đi Dạo',
    ...land(3, 1, (d) => {
      hall(d, 1, 94, 3, 13); d.spawnAt([3, 13], [5, 13], [7, 13]); gulf(d, 10, 13, 3, 18); block(d, 17, 13, 2, 2); gulf(d, 22, 13, 3, 18)
      d.air(35, 13, 4, 4); d.lever('lv', 37, 17); d.door('d1', 45, 13, 10); d.flag(49, 13)
      gulf(d, 54, 13, 17, 18); shuttle(d, 'raft', 54, 13, 5, [65, 13], 3); d.flag(75, 13)
      d.air(80, 14, 3, 1); d.fake('fk', 80, 13, 3); d.board('b', 81.5, 7, 'Đường êm lắm'); d.exits(13, 87, 89.5, 92)
      d.gem('fire', [18, 9.6], [81.5, 13.9]); d.gem('water', [11.5, 10.4], [62, 9.8]); d.gem('acid', [23.5, 10.4], [67, 9.8]); d.gem('team', [36, 15.8], [58, 9.8])
    }),
    ...rules(() => [hold('rope', { all: [] }), latch('d1', lever('lv'))], { rope: 6 }),
    ...tips(['Cả đội buộc chung một dây. Bạn nhảy thì mình giữ "Ghì".', 'Cần gạt nằm dưới hố: một bạn xuống, bạn kia ghì rồi kéo lên (giữ nhảy để leo dây).', 'Lên phà phải đi cùng nhau, đừng để ai còn đứng trên bờ.']),
  },
  // Thời gian: cùng bấm nút một lúc rồi cùng chạy trên sàn bắp rang.
  popcorn: {
    id: 'popcorn', name: 'Sàn Bắp Rang',
    ...land(3, 1, (d) => {
      hall(d, 1, 94, 2, 12); d.spawn(12, 2.4, 4, 5.6); for (const [i, x] of [8, 10, 12].entries()) d.plate(`s${i}`, x, 12)
      gulf(d, 14, 12, 21, 18); for (const [i, x] of [14, 16, 20, 22, 26, 28, 33].entries()) d.crumble(`a${i}`, x, 12, 2); post(d, 30, 11, 1, 18); d.door('d1', 38, 12, 10); d.plate('in1', 40.5, 12)
      d.flag(45, 12); gulf(d, 48, 12, 11, 18); d.crumble('b0', 49, 11, 2); d.crumble('b1', 53, 9, 2); d.crumble('b2', 57, 7, 2); d.rock(60, 6, 8, 12); d.spring('fly', 66, 6, 2, 3, 8); gulf(d, 68, 12, 5, 18)
      d.flag(78, 12); for (const [i, x] of [76.5, 78.5, 80.5].entries()) d.plate(`f${i}`, x, 12); gulf(d, 82, 12, 5, 18); d.crumble('e0', 82, 12, 2); d.crumble('e1', 85, 12, 2); d.door('d2', 88, 12, 10); d.plate('in2', 90, 12)
      d.exits(12, 91.1, 92.6, 94)
      d.gem('fire', [21, 9.8], [58, 5.4]); d.gem('water', [27, 9.8], [54, 7.6]); d.gem('acid', [31.2, 8.8], [50, 9.6]); d.gem('team', [71, 5], [36, 9.6])
    }),
    ...rules((three) => { const both = (k: string) => all(held(k + 0), held(k + 1), ...(three ? [held(k + 2)] : [])); return [timer('d1', 6, any(both('s'), held('in1'))), timer('d2', 3.2, any(both('f'), held('in2')))] }),
    ...tips(['Hai bạn cùng đứng nút: cửa cuối đường mở vài giây. Một, hai, chạy!', 'Sàn nổ ngay sau khi giẫm, đừng dừng lại.', 'Ai bị sót lại thì bạn bên trong giẫm nút mở cửa lần nữa.'], ['Ba bạn cùng đứng nút: cửa cuối đường mở vài giây. Một, hai, ba, chạy!', 'Sàn nổ ngay sau khi giẫm, đừng dừng lại.', 'Ai bị sót lại thì bạn bên trong giẫm nút mở cửa lần nữa.']),
  },
  // Giải đố bằng thùng: thả thùng xuống giếng làm bậc, đẩy thùng qua cầu do bạn giữ.
  boxes: {
    id: 'boxes', name: 'Bốc Vác Ca Đêm',
    ...land(2, 2, (d) => {
      hall(d, 1, 18, 4, 13); d.spawn(13, 6.5, 8, 9.5); d.crate(12.5, 13, { min: 11.5, heavy: 2 }); d.ladder(3, 13, 18); d.air(17, 13, 2, 10)
      hall(d, 1, 61, 23, 31); d.rock(23, 28, 6, 3); d.plate('br1', 33.4, 31); d.plate('br2', 35.4, 31); d.crate(38, 31, { min: 37.5, max: 49 }); gulf(d, 41, 31, 2, 36); d.bridge('span', 41, 31, 2); d.plate('box', 49, 31, true)
      d.door('d1', 52, 31, 8); d.flag(56, 31); d.ladder(60, 13, 18); hall(d, 40, 22, 4, 13); d.crate(57, 13, { min: 53.5, max: 57, heavy: 2 }); block(d, 51, 13, 2, 3); d.exits(13, 42, 44.5, 47)
      d.gem('fire', [26, 26.4], [58.5, 11.4]); d.gem('water', [6, 29.6], [49, 11.4]); d.gem('acid', [46, 28.4], [52, 8.4]); d.gem('team', [1.8, 11.6], [42, 28.2])
    }),
    ...rules((three) => [hold('span', three ? all(held('br1'), held('br2')) : any(held('br1'), held('br2'))), hold('d1', held('box', 'crate'))]),
    ...tips(['Thùng ghi x2 phải hai bạn cùng đẩy. Đẩy nó xuống giếng để làm bậc.', 'Một bạn giữ nút cho cầu hiện, bạn kia đẩy thùng qua đè lên nút.', 'Bờ đá cuối cũng cần thùng làm bậc.'], ['Thùng ghi x2 phải hai bạn cùng đẩy. Đẩy nó xuống giếng để làm bậc.', 'Hai bạn giữ nút cho cầu hiện, bạn thứ ba đẩy thùng qua đè lên nút.', 'Bờ đá cuối cũng cần thùng làm bậc.']),
  },
} satisfies Record<string, Sketch>
