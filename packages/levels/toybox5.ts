import { all, any, held, hold, latch, lever, pulse, type Paper, type Sketch } from './draw.ts'
import { blink } from './grand.ts'
import { block, hall, land, rules, tips, type Chase } from './rally.ts'

/** Phòng tròn 12 × 12: một cửa ở góc dưới (trái, hoặc phải nếu `flip`), ba bậc treo trên trần. Lộn ngược hai lần thì bậc thành cầu thang tới cửa. */
const drum = (d: Paper, x: number, y: number, flip = false) => {
  const at = (u: number, w: number) => (flip ? x + 12 - u - w : x + u)
  d.air(x + 1, y + 1, 10, 10); d.air(at(0, 1), y + 8, 1, 3)
  d.rock(at(8, 3), y + 2, 3, 1); d.rock(at(5, 3), y + 4, 3, 1); d.rock(at(2, 3), y + 6, 3, 1)
}
const cog = (d: Paper, id: string, x: number, y: number, drive: string, turn: 1 | -1) => d.add(id, { kind: 'cabin', x, y, w: 12, h: 12, drive, seconds: 1.6, turn })
const warp = (d: Paper, id: string, x: number, y: number, to: [number, number], tint: number) => d.add(id, { kind: 'warp', x, y, to: { x: to[0], y: to[1] }, tint })

/** Màn 101 đến 104: bốn màn cuối của hộp đồ chơi. */
export const TOYBOX5 = {
  // Cả căn phòng quay một góc vuông: tường thành sàn, trần thành cầu thang.
  turnhouse: {
    id: 'turnhouse', name: 'Cỗ Máy Xoay Chuyển',
    ...land(4, 2, (d) => {
      hall(d, 1, 13, 9, 15); d.spawn(15, 5, 7, 9); d.plate('k0', 2.6, 15); drum(d, 14, 4); cog(d, 'ga', 14, 4, 'spinA', 1); hall(d, 26, 9, 4, 8); d.plate('k1', 33, 8); d.air(35, 4, 5, 11); d.ladder(35, 8, 7); d.flag(37, 15)
      d.air(41, 5, 10, 10); d.air(40, 12, 1, 3); d.air(51, 5, 1, 3); d.rock(43, 9, 2, 1); d.rock(47, 8, 2, 1); cog(d, 'gb', 40, 4, 'spinB', 1); d.plate('k2', 46, 15); d.air(48, 16, 3, 17)
      hall(d, 41, 27, 27, 33); d.flag(56, 33); d.plate('k3', 42.6, 33); drum(d, 68, 22); cog(d, 'gc', 68, 22, 'spinC', 1); drum(d, 80, 22, true); cog(d, 'gd', 80, 22, 'spinC', -1); d.air(92, 11, 16, 22); d.plate('k4', 106.4, 33)
      d.wheel('top', { x: 100, y: 24, r: 6.9, turn: 13 }, 5, 2); hall(d, 108, 19, 9, 17); d.exits(17, 118, 120.5, 123)
      d.gem('fire', [20, 13.4], [84, 31.4]); d.gem('water', [29, 6.6], [100, 15]); d.gem('acid', [49.5, 28], [110, 15.6]); d.gem('team', [76, 31.4], [38, 6])
    }),
    ...rules(() => [pulse('spinA', 0.2, any(held('k0'), held('k1'))), pulse('spinB', 0.2, held('k2')), pulse('spinC', 0.2, any(held('k3'), held('k4')))]),
    ...tips(['Bạn vào phòng, mình ở ngoài giẫm nút: cả căn phòng quay một góc vuông!', 'Quay hai lần thì trần thành sàn, mấy bậc treo trên trần thành cầu thang lên cửa.', 'Ai qua trước thì giẫm nút bên kia quay phòng đón bạn.', 'Hai phòng cuối khớp răng với nhau, quay ngược chiều. Lúc cửa hai phòng gặp nhau thì nhảy sang.']),
  },
  // Cửa nào cũng giống cửa thật. Người thấy manh mối và người mở được cửa không phải là một.
  fakedoor: {
    id: 'fakedoor', name: 'Cánh Cửa Giả', stack: true, toss: true,
    ...land(4, 2, (d) => {
      hall(d, 1, 30, 5, 15); d.spawn(15, 4, 6, 8); const sign = ['A', 'B', 'C', 'D']; [13, 17, 21, 25].forEach((x, i) => { d.board('s' + i, x, 11.4, sign[i]); warp(d, 'a' + i, x, 15, i === 1 ? [52, 15] : [21, 33], i) })
      d.rock(28, 12, 3, 3); hall(d, 31, 14, 8, 12); d.board('clue1', 43, 9.4, '★ = B'); hall(d, 1, 24, 28, 33); d.add('mud', { kind: 'goo', x: 9, y: 32, w: 4, h: 1 }); d.ladder(2, 15, 18)
      hall(d, 49, 30, 6, 15); d.flag(53, 15); [58, 63, 68].forEach((x, i) => { d.board('t' + i, x, 11.4, '?'); warp(d, 'b' + i, x, 15, [51, 15], i) }); hall(d, 79, 16, 11, 15); d.add('wall', { kind: 'veil', x: 79, y: 11, w: 4, h: 4 }); d.air(83, 6, 12, 9); d.flag(85, 15)
      warp(d, 'inP', 88, 15, [84, 33], 1); warp(d, 'inQ', 92, 15, [101, 33], 2); d.board('p', 88, 11.4, 'P'); d.board('q', 92, 11.4, 'Q')
      hall(d, 81, 14, 27, 33); warp(d, 'outP', 82.4, 33, [86, 15], 1); ['1', '2', '3'].forEach((m, i) => { d.plate('m' + i, 86 + i * 2.6, 33); d.board('n' + i, 86 + i * 2.6, 30.4, m) }); d.board('clue2', 94, 28.4, '★ = 3')
      hall(d, 99, 27, 23, 33); warp(d, 'outQ', 101, 33, [86, 15], 2); [107, 114, 121].forEach((x, i) => { d.rock(x, 29, 3, 1); d.bridge('st' + i, x - 2, 31, 2); d.board('u' + i, x + 1.5, 25.4, String(i + 1)); warp(d, 'c' + i, x + 1.5, 29, i === 2 ? [101, 15] : [84.6, 15], i) })
      d.air(95, 11, 3, 4); d.door('mid', 96, 15, 4); hall(d, 98, 29, 6, 15); d.lever('u', 103, 15); d.air(106, 16, 11, 4); d.rock(110, 15, 3, 5); d.ladder(111, 15, 5); d.fake('f0', 106, 15, 4); d.fake('f1', 113, 15, 4); d.board('x0', 108, 11.6, '✓'); d.board('x1', 115, 11.6, '✓'); d.exits(15, 119, 121.5, 124)
      d.gem('fire', [4, 31.4], [115.5, 27.4]); d.gem('water', [36, 10.4], [81.5, 13.6]); d.gem('acid', [66, 8.4], [108.5, 27.4]); d.gem('team', [108, 18.6], [30, 10.4])
    }),
    ...rules(() => [hold('st0', held('m0')), hold('st1', held('m1')), hold('st2', held('m2')), latch('mid', lever('u'))]),
    ...tips(['Bốn cửa chỉ một cửa thật. Đứng lên đầu bạn trèo lên hốc cao, trong đó có manh mối.', 'Cả ba cửa này đều đưa về chỗ cũ? Vậy lối đi không phải là cửa. Thử đi xuyên bức tường xem.', 'Một người vào cửa P, một người vào cửa Q. Người ở P thấy số, đứng lên nút số đó để bắc bậc cho bạn ở Q.', 'Lối ra có dấu ✓ chưa chắc là thật: sàn ở đó sập đấy. Nhảy qua!']),
  },
  // Bước qua hang là quái vật tỉnh dậy. Nó vồ từng nhịp.
  monster: {
    id: 'monster', name: 'Cuộc Đào Thoát Khỏi Quái Vật', stack: true, toss: true,
    fog: { when: held('wake'), from: 12, to: 146.5, speed: 3.6, lunge: true, chase: { look: 'monster', top: 1, bottom: 18 } } satisfies Chase,
    ...land(5, 1, (d) => {
      hall(d, 1, 158, 4, 14); d.spawn(14, 4, 6, 8); block(d, 13, 14, 3, 2); block(d, 19, 14, 3, 3); d.rock(24, 8, 4, 1); d.spring('nest', 17, 14, 1, 5); d.flag(30, 14); d.zone('wake', 36, 4, 1, 10)
      d.air(42, 14, 3, 4); block(d, 48, 14, 2, 2); d.add('g0', { kind: 'goo', x: 53, y: 13, w: 3, h: 1 }); d.air(60, 14, 10, 4); d.crumble('c0', 61, 14, 3); d.crumble('c1', 66, 14, 3)
      block(d, 74, 14, 2, 1); block(d, 76, 14, 5, 2); d.add('g1', { kind: 'goo', x: 82, y: 13, w: 3, h: 1 }); d.air(91, 14, 7, 4); d.bridge('span', 91, 14, 7); d.lever('u0', 100, 14)
      d.beam('p0', 105, 4, 2, 10, 'down'); d.beam('p1', 110, 4, 2, 10, 'down'); d.air(116, 14, 4, 4); d.add('g2', { kind: 'goo', x: 122, y: 13, w: 3, h: 1 }); block(d, 128, 14, 9, 2); d.air(137, 14, 9, 4); d.add('t0', { kind: 'tramp', x: 134, y: 12, w: 3, max: 6 }); d.crumble('c2', 140, 13, 3)
      d.lever('bar', 156, 14); d.add('slam', { kind: 'door', x: 148, y: 4, w: 1, h: 10, ready: true }); d.exits(14, 152.5, 154.8, 157)
      d.gem('fire', [26, 6.6], [78, 9.4]); d.gem('water', [43.5, 10.8], [118, 10.8]); d.gem('acid', [65, 11], [132, 9]); d.gem('team', [20.5, 9], [94.5, 10])
    }),
    ...rules(() => [latch('span', lever('u0')), blink('p0', 2.4, 1.5), blink('p1', 2.4, 1.5, 1.2), hold('slam', { not: lever('bar') })]),
    ...tips(['Quái vật vồ tới rồi lại chậm. Lúc nó vồ thì đừng đứng ngắm.', 'Dính keo là đứng hình: bạn chạy sát bên là gỡ ra được. Đừng bỏ bạn lại!', 'Vực rộng: cõng rồi ném bạn qua, bạn gạt cần bắc cầu. Nhanh lên!', 'Ván sập, máy ép, bạt nhún: cứ chạy, cả đội qua cổng rồi hãy gạt cần đóng sập lại.']),
  },
  // Leo tháp đồng hồ: bánh răng, kim quay, quả lắc.
  clockwork: {
    id: 'clockwork', name: 'Tháp Đồng Hồ',
    ...land(2, 4, (d) => {
      d.air(1, 3, 62, 67); d.spawn(70, 5, 7, 9); d.wheel('w1', { x: 22, y: 63, r: 5, turn: 12 }, 4, 3); d.rock(30, 60, 33, 10); d.flag(33, 60)
      d.add('h1', { kind: 'hand', x: 41, y: 54, len: 6, turn: 16, from: 0 }); d.rock(17, 50, 17, 1); d.rock(17, 49, 2, 1); d.wheel('w2', { x: 10, y: 44, r: 5, turn: -13 }, 4, 3); d.rock(17, 40, 15, 1); d.rock(29, 39, 3, 1); d.flag(24, 40)
      d.plate('p2', 20, 40); d.add('h2', { kind: 'hand', x: 42, y: 36, len: 9, turn: 24, from: 0.25 }); d.rock(52, 34, 11, 1); d.lever('u2', 60, 34); d.bridge('span', 32, 40, 20); d.rock(52, 40, 4, 1); d.ladder(54, 34, 6); d.flag(57, 34)
      d.add('h3', { kind: 'hand', x: 46, y: 29, len: 5, turn: -14, from: 0 }); d.rock(52, 25, 11, 1); d.swing('lac', { x: 40, y: 16.5, len: 12, span: 0.9, seconds: 5 }, 4); d.rock(15, 23, 13, 1); d.flag(24, 23)
      d.add('h4', { kind: 'hand', x: 10, y: 17, len: 6, turn: -16, from: 0.1 }); d.rock(18, 13, 28, 1); d.exits(13, 36, 38.5, 41)
      d.gem('fire', [22, 56], [41, 53.4]); d.gem('water', [58, 58.6], [10, 37]); d.gem('acid', [61, 23.6], [40, 26]); d.gem('team', [3, 68.6], [26, 21.6])
    }),
    ...rules(() => [hold('h2', held('p2')), hold('span', lever('u2'))]),
    ...tips(['Kim đồng hồ quay tròn: bước lên đầu kim lúc nó xuống thấp, đứng yên cho nó nâng lên.', 'Kim lớn chỉ chạy khi có người giẫm nút. Dừng đúng lúc nó nối hai bờ rồi gọi bạn qua.', 'Quả lắc chở được cả đội, canh lúc nó lên cao nhất hãy nhảy.', 'Rơi thì chỉ rơi xuống tầng dưới thôi, leo lại nào.']),
  },
} satisfies Record<string, Sketch>
void all
