import { aboard, all, any, draw, flag, held, hold, latch, lever, not, paper, pulse, sig, timer, type Sketch } from './draw.ts'

/** Tia tắt trong `off` giây đầu của mỗi chu kỳ `every` giây. */
const blink = (id: string, every: number, off: number, from = 0) => hold(id, { clock: every, on: off, ...(from && { from }) })
const NONE = { map: '', at: {} }

/** Tám màn lớn: nhiều khu nối tiếp, mỗi khu cần cả đội; có cờ lưu của cả đội giữa các chặng. */
export const BIG = {
  gorge: {
    id: 'gorge', name: 'Hẻm Gió', ...NONE,
    shared: paper(3, 1, [[0, 0], [1, 0], [2, 0]], (d) => {
      d.air(1, 1, 94, 13)
      // Khu 1: hố sâu, phải kéo nhau lên; rồi hai nút cách nhau gần đúng một sợi dây.
      d.spawn(14, 2.5, 4.5, 6.5); d.air(10, 14, 7, 3); d.plate('pit', 16.4, 17); d.bridge('bridge.step', 14, 15, 1)
      d.air(20, 14, 11, 4); d.rock(22, 14, 2, 4); d.rock(26, 14, 1, 4); d.rock(29, 14, 1, 4)
      d.plate('p', 23, 14); d.plate('q', 26.5, 14); d.plate('r', 29.5, 14); d.door('door', 34, 14, 13)
      // Khu 2: năm cột đá trên vực, có một tia chớp chen giữa.
      d.flag(37, 14); d.air(40, 14, 20, 4)
      d.rock(42, 13, 2, 5); d.rock(46, 12, 2, 6); d.rock(50, 12, 1, 6); d.rock(49, 15, 1, 1); d.rock(53, 11, 2, 7); d.rock(57, 12, 2, 6)
      d.beam('laser0', 55, 1, 1, 17, 'down')
      // Khu 3: gọi phà, cả đội cùng né hai tia lệch nhịp.
      d.flag(66, 14); d.lever('call', 68.3, 14); d.air(70, 14, 18, 4)
      d.add('lift', { kind: 'mover', x: 70, y: 14, w: 6, to: { x: 82, y: 14 }, speed: 2.4 })
      d.beam('laser1', 77, 1, 1, 17, 'down'); d.beam('laser2', 81, 1, 1, 17, 'down')
      d.exits(14, 89.5, 91.5, 93.5)
      d.gem('fire', [11.5, 16.4], [54, 9.3]); d.gem('water', [47, 10.3], [66.5, 11.8]); d.gem('acid', [18.5, 11.8], [58, 10.3]); d.gem('team', [49.5, 14.4])
    }),
    coop2: { rope: 4.5, signals: [hold('bridge.step', held('pit')), latch('door', all(held('p'), held('q')), 0.3), hold('lift', all(lever('call'), aboard('lift', 2))), blink('laser0', 2.4, 1.4), blink('laser1', 3, 1.7), blink('laser2', 3, 1.7, 1.2)] },
    coop3: { rope: 3.5, signals: [hold('bridge.step', held('pit')), latch('door', all(held('p'), held('r')), 0.3), hold('lift', all(lever('call'), aboard('lift', 3))), blink('laser0', 2.4, 1.4), blink('laser1', 3, 1.7), blink('laser2', 3, 1.7, 1.2)] },
    hint2: ['Cả đội bị buộc dây. Nút Ghì (phím xuống) giữ chắc chân để bạn treo hoặc leo.', '{a} giữ nút dưới hố cho {b} trèo ra, rồi {b} ghì, {a} giữ nút nhảy để leo dây.', 'Hai nút cách nhau gần bằng sợi dây: mỗi người đứng một nút.', 'Qua cột đá từng người một: người đứng yên thì ghì.', 'Gạt cần, đủ người thì phà chạy. Dồn sang một bên để né tia.'],
    hint3: ['Cả đội bị buộc dây theo thứ tự {a}, {b}, {c}. Nút Ghì (phím xuống) giữ chắc chân.', '{a} giữ nút dưới hố, hai bạn trèo ra rồi ghì, {a} giữ nút nhảy để leo dây.', '{a} và {c} giữ hai nút ngoài cùng, {b} đứng giữa.', 'Qua cột đá theo thứ tự, ai đứng yên thì ghì.', 'Đủ ba người thì phà mới chạy. Chia chỗ đứng để né tia.'],
  },
} satisfies Record<string, Sketch>
void [any, draw, flag, not, pulse, sig, timer]
