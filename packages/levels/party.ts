import { all, always, any, flag, held, hold, latch, not, sig, type Paper, type Sketch } from './draw.ts'
import { abyss, NONE, sheet } from './grand.ts'

/** Cửa đang mở sẵn, chờ dịp đóng sập. */
const shut = (d: Paper, id: string, x: number, y: number, h: number) => d.add(id, { kind: 'door', x, y: y - h, w: 1, h, ready: true })
/** Đảo nhỏ nổi trên vực. */
const isle = (d: Paper, x: number, y: number, w: number) => d.rock(x, y, w, 2)

// ---------- 35 ----------
const SPRINGS = (three: boolean) => [
  hold('sp1', any(held('pop1'), held('far'))), hold('big', any(flag(1), three ? all(held('pumpA'), held('pumpB')) : any(held('pumpA'), held('pumpB')), held('pump2'))), hold('b1', flag(1)), hold('west', flag(1)), hold('sp3', held('pop3')),
]

// ---------- 37 ----------
const AVALANCHE = [hold('g1', any(held('ga'), held('gb')))]

// ---------- 38 ----------
/** Dãy vòng bám cách nhau ba ô từ x0; vòng nào có trong `loose` thì bám một lúc là rơi. */
const chain = (d: Paper, id: string, x0: number, y: number, step: number, n: number, loose: number[] = []) => { for (let i = 0; i < n; i++) d.ring(`${id}${i}`, x0 + i * step, y, loose.includes(i)) }

// ---------- 40 ----------
const FUNFAIR = [...[0, 1, 2, 3].map((i) => hold(`cab${i}`, any(held('crank1'), held('crank2')))), ...[0, 1, 2, 3, 4].map((i) => hold(`big${i}`, flag(1))), hold('sp1', any(held('pop1'), held('up'))), hold('sp2', any(held('pop2'), held('end')))]

// ---------- 43 ----------
const LIARS = [
  latch('trap1', held('z1')), hold('slam', not(sig('trap1'))), hold('sp1', held('pop1')), hold('dlo', any(held('pu'), held('pd'))), hold('dup', held('pd')),
  latch('trap2', all(held('loot'), flag(1))), hold('floor', not(sig('trap2'))), latch('trap3', held('z2')), hold('slam2', not(sig('trap3'))), hold('sp2', held('pop2')),
]

/** Năm màn thiên về vận động, bất ngờ và hỗn loạn: bay nhảy, ném nhau, nắm tay, bỏ chạy, lọt bẫy. */
export const PARTY = {
  springs: {
    id: 'springs', name: 'Đảo Lò Xo', ...NONE, stack: true, toss: true,
    shared: sheet(3, 2, [[0, 1], [1, 1], [2, 1], [2, 0], [1, 0], [0, 0]], (d) => {
      // Bãi xuất phát: vách cao năm ô, phải ném một bạn lên giẫm nút bật bệ cho cả nhóm.
      d.air(1, 20, 27, 11); d.spawn(31, 4, 6, 8); d.rock(20, 26, 8, 5); d.plate('pop1', 24, 26); d.spring('sp1', 16, 31, 2, 6.5)
      // Hai đảo lò xo hất người qua vực.
      d.air(28, 20, 38, 16); isle(d, 33, 30, 3); d.spring('a1', 33, 30, 2, 5, 7); isle(d, 40, 30, 4); d.spring('a2', 42, 30, 2, 5, 7)
      d.rock(48, 30, 18, 6); d.zone('far', 48, 30, 18, 6); d.flag(51, 30); d.air(53, 31, 8, 3); d.fake('fk1', 54, 30, 3); d.ladder(60, 30, 4); d.plate('pumpB', 58.5, 30); d.plate('pumpA', 63, 30)
      // Giếng trời: bạn đứng bơm thì bệ lớn mới bật được.
      d.air(66, 3, 6, 27); d.spring('big', 67, 30, 3, 15); d.air(72, 5, 22, 11); d.plate('pump2', 77, 16); d.flag(82, 16); d.rock(89, 13, 5, 3)
      // Bay ngược về bên trái, qua hồ.
      d.spring('b1', 73, 16, 2, 6, -8); d.air(1, 3, 65, 13); d.door('west', 62, 16, 13); d.spring('c1', 58, 16, 2, 5, -8); d.pool('F', 53, 16, 5); d.spring('c2', 47, 16, 2, 5, -8); d.pool('W', 41, 16, 6)
      d.rock(1, 11, 27, 5); d.plate('pop3', 24, 11); d.spring('sp3', 29, 16, 2, 6.5)
      d.pool('A', 17, 11, 4); d.air(9, 12, 6, 3); d.fake('fk2', 11, 11, 3); d.ladder(9, 11, 4); d.exits(11, 3, 5, 7)
      d.gem('fire', [37.7, 24.4], [92, 12]); d.gem('water', [46.6, 24.4], [54.8, 10.4]); d.gem('acid', [43.8, 10.4], [18.9, 10]); d.gem('team', [54.5, 33.2], [13.5, 14.2])
    }),
    coop2: { signals: SPRINGS(false) }, coop3: { signals: SPRINGS(true) },
    hint2: ['Nhảy lên đầu bạn rồi để bạn bấm "Ném": bay lên được vách cao.', 'Người lên trước giẫm nút thì bệ lò xo bên dưới bật cho bạn.', 'Muốn dùng bệ lớn thì bạn phải đứng bơm. Lên tới nơi, giẫm nút trên đó bơm lại cho bạn.', 'Chỗ đất có vết nứt là sàn giả.'],
    hint3: ['Nhảy lên đầu bạn rồi để bạn bấm "Ném": bay lên được vách cao.', 'Người lên trước giẫm nút thì bệ lò xo bên dưới bật cho hai bạn.', 'Bệ lớn cần hai bạn cùng bơm. Người bay lên giẫm nút trên cao bơm lại cho cả hai.', 'Chỗ đất có vết nứt là sàn giả.'],
  },
  avalanche: {
    id: 'avalanche', name: 'Sông Băng Nổi Giận', ...NONE,
    fog: { when: held('go'), from: 134, to: 13, speed: 4.2, chase: { look: 'snow', top: 23, bottom: 36 } },
    shared: sheet(4, 2, [[0, 0], [1, 0], [2, 0], [3, 0], [3, 1], [2, 1], [1, 1], [0, 1]], (d) => {
      // Tập trượt băng, rồi cả đội cùng đẩy tảng băng làm bậc.
      d.air(1, 4, 48, 12); d.spawn(16, 4, 6, 8); d.ice(10, 16, 11); d.pool('W', 21, 16, 3); d.ice(24, 16, 4); d.pool('A', 28, 16, 3)
      d.crate(38.5, 16, { min: 37.5, max: 48.5, heavy: 2 }); d.air(49, 4, 7, 9)
      // Đảo băng trên hồ lạnh; riêng Tí lội được bên dưới.
      d.air(56, 4, 33, 12); d.pool('W', 56, 16, 33); d.ladder(88, 13, 4)
      for (const [x, y] of [[59, 13], [65, 12], [71, 11], [83, 12]] as const) { d.rock(x, y, 3, 1); d.ice(x, y, 3) } d.crumble('cr0', 77, 12, 3)
      // Quà nằm cuối đường, nhưng sàn tuyết trước nó là sàn giả: cả đội rơi xuống hang.
      d.air(89, 4, 37, 9); d.flag(94, 13); d.air(112, 14, 6, 11); d.fake('snow', 112, 13, 6)
      d.air(104, 24, 22, 8); d.flag(115, 32)
      // Chạy! Tuyết lở đuổi sau lưng.
      d.zone('go', 98, 32, 4, 8); d.air(13, 24, 91, 8); d.air(91, 32, 3, 4); d.ice(80, 32, 11); d.air(77, 32, 3, 4); d.rock(72, 30, 3, 2)
      d.plate('ga', 69.5, 32); d.door('g1', 66, 32, 8); d.plate('gb', 61.5, 32); d.flag(56, 32)
      d.air(42, 32, 10, 4); for (let i = 0; i < 5; i++) d.crumble(`run${i}`, 42 + i * 2, 32, 2); d.ice(36, 32, 6); d.spring('leap', 33, 32, 2, 4, -7); d.air(29, 32, 4, 4); d.rock(23, 30, 2, 2)
      // Bệ cuối hất lên ban công an toàn, đứng nhìn tuyết trôi qua bên dưới.
      d.air(1, 19, 18, 3); d.air(13, 19, 6, 13); d.spring('home', 14, 32, 3, 11); d.exits(22, 3, 5.5, 8)
      d.gem('fire', [29.5, 13.4], [92.5, 30.6]); d.gem('water', [72.5, 14.6], [73.5, 28]); d.gem('acid', [22.5, 13.4], [31, 27.6]); d.gem('team', [123, 12], [66.5, 9.4])
    }),
    coop2: { signals: AVALANCHE }, coop3: { signals: AVALANCHE },
    hint2: ['Trên băng chạy lấy đà chậm và khó dừng, nhảy sớm một chút.', 'Tảng băng ghi x2 cần hai bạn cùng đẩy, dùng nó làm bậc.', 'Ra khỏi hang là tuyết lở đuổi theo: đứng đủ cả đội rồi hãy chạy.', 'Cửa băng: một bạn giẫm nút cho bạn qua, bạn qua rồi giẫm nút bên kia.'],
    hint3: ['Trên băng chạy lấy đà chậm và khó dừng, nhảy sớm một chút.', 'Tảng băng ghi x2 cần hai bạn cùng đẩy, dùng nó làm bậc.', 'Ra khỏi hang là tuyết lở đuổi theo: đứng đủ cả đội rồi hãy chạy.', 'Cửa băng: một bạn giẫm nút cho hai bạn qua, rồi hai bạn giẫm nút bên kia.'],
  },
  handhold: {
    id: 'handhold', name: 'Móc Tay Qua Vực', ...NONE,
    shared: sheet(3, 2, [[0, 0], [1, 0], [2, 0], [2, 1], [1, 1], [0, 1]], (d) => {
      // Khe nhỏ để tập nhảy khi đang nắm tay, rồi ba vòng bám đầu tiên.
      d.air(1, 3, 29, 11); d.spawn(14, 4.5, 6, 7.5); abyss(d, 'pit1', 13, 3, 3, 18); abyss(d, 'pit2', 20, 3, 10, 18); chain(d, 'r', 22, 11.4, 3, 3)
      d.air(30, 3, 46, 11); d.flag(36, 14)
      // Vòng cam giữ được ba giây rồi rơi.
      abyss(d, 'pit3', 45, 3, 13, 18); chain(d, 's', 47, 11.4, 3, 4, [1, 2])
      // Leo vách bằng vòng, rồi cả đội cùng nhảy xuống vực.
      d.ring('u0', 67.5, 11.4); d.ring('u1', 69.8, 10); d.ring('u2', 72.1, 8.6); d.ring('u3', 74.3, 7.4); d.air(76, 2, 18, 6); d.air(88, 8, 6, 12)
      d.air(69, 20, 26, 11); d.flag(88, 31)
      // Sàn giả: một người lọt là kéo cả đội xuống.
      d.air(73, 32, 6, 3); d.fake('fk', 74, 31, 5); d.ladder(73, 31, 4)
      d.air(1, 20, 68, 11); d.air(55, 31, 13, 5); chain(d, 't', 66, 28.4, -3, 4, [1, 2]); d.flag(53, 31)
      // Ghế đu chở cả nhóm.
      d.air(38, 31, 13, 5); d.swing('seat', { x: 44.5, y: 20, len: 10, span: 0.5, seconds: 2.6 }, 4)
      d.air(12, 31, 19, 5); chain(d, 'v', 29, 28.4, -3, 6, [1, 3]); d.exits(31, 3, 4.6, 6.2)
      d.gem('fire', [24.5, 13], [78.2, 34.2]); d.gem('water', [51, 13], [44.5, 28]); d.gem('acid', [81, 4.6], [22, 29.8]); d.gem('team', [92.6, 24], [10.8, 24.4])
    }),
    coop2: { signals: [always('rope')], rope: 3.8 }, coop3: { signals: [always('rope')], rope: 3.8 },
    hint2: ['Hai bạn nắm tay nhau. Bạn nhảy thì mình giữ "Ghì" để không bị kéo theo.', 'Nhảy tới vòng là tự bám; đang bám thì giữ được cả bạn. Bấm nhảy để phóng sang vòng sau.', 'Lỡ rơi thì giữ nhảy để leo theo tay bạn lên.', 'Vòng cam giữ được ba giây là rơi, đi liền tay.'],
    hint3: ['Ba bạn nắm tay nhau. Bạn nhảy thì mình giữ "Ghì" để không bị kéo theo.', 'Nhảy tới vòng là tự bám; đang bám thì giữ được cả nhóm. Bấm nhảy để phóng sang vòng sau.', 'Lỡ rơi thì giữ nhảy để leo theo tay bạn lên.', 'Vòng cam giữ được ba giây là rơi, đi liền tay.'],
  },
  funfair: {
    id: 'funfair', name: 'Hội Chợ Lộn Nhào', ...NONE, stack: true, toss: true,
    shared: sheet(3, 2, [[0, 1], [1, 1], [2, 1], [2, 0], [1, 0], [0, 0]], (d) => {
      // Đu quay chỉ chạy khi có bạn đạp máy.
      d.air(1, 19, 35, 12); d.spawn(31, 3, 5, 7); d.plate('crank1', 11, 31); d.air(15, 31, 13, 5); d.wheel('cab', { x: 21, y: 26, r: 5, turn: 13 }, 4, 3)
      d.rock(28, 24, 8, 7); d.plate('crank2', 33.5, 24); d.ladder(36, 24, 7)
      // Bập bênh: một bạn đứng đầu này, bạn kia nhảy xuống đầu kia là bay.
      d.air(36, 19, 28, 12); d.flag(38.5, 31); d.add('tilt', { kind: 'seesaw', x: 43, y: 30, w: 8, drop: 1, launch: 11 }); d.rock(54, 23, 10, 8); d.plate('pop1', 58, 23); d.spring('sp1', 52, 31, 2, 9); d.flag(61.5, 23)
      // Đu quay lớn chạy khi cả đội đã tới, xuống bên trái ở tầng trên; bên phải có quà.
      d.air(64, 3, 31, 33); d.wheel('big', { x: 75, y: 18, r: 8, turn: 17 }, 5, 3); d.rock(86, 13, 9, 4)
      // Xích đu cao: phải kiệu hoặc ném bạn lên.
      d.air(1, 3, 63, 12); d.flag(58, 15); d.pool('A', 37, 15, 11); d.swing('seat', { x: 42.5, y: 3, len: 9.5, span: 0.45, seconds: 2.6 }, 3); d.plate('pop2', 34, 15); d.zone('up', 1, 15, 63, 12); d.zone('end', 1, 15, 13, 12); d.spring('sp2', 48, 15, 2, 9, -9)
      // Bay nốt qua hồ cuối. Trước cửa ra còn một sàn giả.
      d.spring('sp3', 21, 15, 2, 5, -9); d.pool('F', 14, 15, 7); d.air(9, 16, 4, 1); d.fake('fk', 10, 15, 2); d.air(9, 15, 1, 1); d.exits(15, 2.5, 4.5, 6.5)
      d.gem('fire', [21, 19.8], [92, 12]); d.gem('water', [53, 21.4], [42.5, 10.8]); d.gem('acid', [75, 8.8], [17, 10]); d.gem('team', [93.6, 5.6], [12.4, 16.4])
    }),
    coop2: { signals: FUNFAIR }, coop3: { signals: FUNFAIR },
    hint2: ['Đu quay nhỏ chỉ chạy khi có bạn đứng đạp máy. Lên tới nơi thì đạp máy trên đó cho bạn.', 'Đứng một đầu bập bênh, bạn nhảy xuống đầu kia là bay lên bục cao.', 'Ghế đu treo cao: ném bạn lên lúc ghế đu lại gần.', 'Trước cửa ra có một chỗ đất nứt, coi chừng.'],
    hint3: ['Đu quay nhỏ chỉ chạy khi có bạn đứng đạp máy. Lên tới nơi thì đạp máy trên đó cho bạn cuối.', 'Hai bạn đứng một đầu bập bênh, bạn thứ ba nhảy xuống đầu kia là cả hai cùng bay.', 'Ghế đu treo cao: ném bạn lên lúc ghế đu lại gần.', 'Trước cửa ra có một chỗ đất nứt, coi chừng.'],
  },
  liars: {
    id: 'liars', name: 'Lâu Đài Nói Dối', ...NONE, stack: true, toss: true,
    fog: { when: held('run'), from: 131, to: 24, speed: 3.6, chase: { look: 'spikes', top: 19, bottom: 36 } },
    shared: sheet(4, 2, [[0, 0], [1, 0], [2, 0], [3, 0], [3, 1], [2, 1], [1, 1], [0, 1]], (d) => {
      // Bảng chỉ lối ra là bảng nói dối: tới gần thì cửa sập. Đường thật nằm dưới sàn nứt.
      d.air(1, 3, 22, 7); d.spawn(10, 3, 5, 7); d.board('b1', 12, 5, 'Lối ra →'); d.zone('z1', 17, 10, 3, 7); shut(d, 'slam', 23, 10, 7); d.air(24, 3, 26, 7); d.rock(24, 3, 5, 7)
      d.air(9, 11, 29, 5); d.fake('fk1', 12, 10, 3); d.pool('F', 18, 16, 3); d.pool('W', 24, 16, 3); d.rock(33, 15, 5, 1); d.air(35, 10, 3, 1); d.spring('sp1', 35, 15, 2, 6.5); d.plate('pop1', 41, 10); d.flag(45, 10)
      // Hai đường: trên có quà và sàn nứt, dưới bị cửa chặn. Hai bên mở cửa cho nhau.
      d.air(50, 2, 26, 8); d.rock(50, 8, 2, 2); d.rock(54, 6, 14, 1); d.air(58, 6, 3, 1); d.fake('fk2', 58, 6, 3); d.plate('pu', 66, 6); d.door('dlo', 68, 10, 3); d.rock(68, 6, 1, 1); d.door('dup', 68, 6, 4); d.plate('pd', 72.5, 10); d.board('b2', 55, 3.6, 'Đường an toàn →')
      d.air(76, 2, 50, 8); d.flag(81, 10); d.board('b3', 86, 6, 'Kho báu →')
      // Kho báu: chạm vào là cả sàn sập.
      d.air(98, 10, 14, 21); d.add('floor', { kind: 'bridge', x: 98, y: 10, w: 14, h: 1, fake: true, ready: true }); d.rock(107, 9, 3, 1); d.zone('loot', 106.5, 10, 4, 4); d.air(112, 3, 14, 7)
      // Tường gai đuổi theo ở dưới hầm.
      d.air(96, 21, 30, 10); d.flag(105, 31); d.zone('run', 91, 31, 4, 10); d.air(22, 21, 74, 10); d.air(84, 31, 4, 5)
      d.rock(79, 29, 2, 2); d.rock(75, 27, 3, 1); d.rock(71, 26, 3, 2); d.zone('z2', 77, 31, 1, 2); shut(d, 'slam2', 72, 31, 3)
      for (let i = 0; i < 4; i++) d.crumble(`w${i}`, 56 + i * 2, 31, 2); d.air(56, 31, 8, 5); d.spring('sp4', 49, 31, 2, 4, -8); d.air(43, 31, 6, 5); d.rock(35, 29, 2, 2)
      d.air(1, 20, 21, 6); d.spring('sp2', 25, 31, 2, 6.5); d.plate('pop2', 17, 26); d.exits(26, 3, 5.5, 8)
      d.gem('fire', [47.5, 4.6], [86, 28.6]); d.gem('water', [19.5, 13], [72.5, 24.8]); d.gem('acid', [25.5, 13], [46, 27.6]); d.gem('team', [62.6, 4.8], [108.5, 8])
    }),
    coop2: { signals: LIARS }, coop3: { signals: LIARS },
    hint2: ['Đừng tin bảng chỉ đường. Cửa sập rồi thì tìm chỗ đất nứt.', 'Hai đường đi song song: bạn ở trên mở cửa dưới, bạn ở dưới mở cửa trên.', 'Chạm vào kho báu là sàn sập. Đứng đủ cả đội ở cờ rồi hãy chạy.', 'Cuối đường, ném một bạn lên bục giẫm nút bật bệ cho người còn lại.'],
    hint3: ['Đừng tin bảng chỉ đường. Cửa sập rồi thì tìm chỗ đất nứt.', 'Hai đường đi song song: bạn ở trên mở cửa dưới, bạn ở dưới mở cửa trên.', 'Chạm vào kho báu là sàn sập. Đứng đủ cả đội ở cờ rồi hãy chạy.', 'Cuối đường, ném một bạn lên bục giẫm nút bật bệ cho hai người còn lại.'],
  },
} satisfies Record<string, Sketch>
