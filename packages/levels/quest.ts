import type { Expr, Signal } from '@trio/game-core'
import { aboard, all, always, any, flag, held, hold, latch, lever, not, sig, type Paper, type Sketch } from './draw.ts'
import { abyss, blink, NONE, sheet } from './grand.ts'

/** Bục đá rồi tới gờ cao: thứ đặt trên gờ (cao 4 ô) phải cố ý leo lên mới chạm, đi ngang bên dưới thì không. */
const perch = (d: Paper, x: number, y: number, dir: 1 | -1) => { d.rock(x, y - 2, 2, 2); d.rock(dir > 0 ? x + 3 : x - 4, y - 4, 3, 1) }
/** Dãy nền biến mất, mỗi tấm hai ô. */
const slabs = (d: Paper, id: string, x: number, y: number, n: number) => { for (let i = 0; i < n; i++) d.crumble(`${id}${i}`, x + i * 2, y, 2) }
const E3 = ['fire', 'water', 'acid']

// ---------- 35 ----------
const STATION = (three: boolean) => {
  const one = three ? held('w1') : lever('g1'), free = sig('drop')
  return [
    latch('drop', all(held('pT'), held('pB'))), hold('upB', any(not(one), free)), hold('loB', any(one, free)),
    hold('upD', any(all(lever('g2'), ...(three ? [held('post')] : [])), free)), hold('loD', any(not(lever('g2')), free)),
    hold('cover', not(free)), hold('lift', held('yel', 'crate')),
  ]
}

// ---------- 36 ----------
const GARDEN = (three: boolean) => [
  latch('vine', held('kite')), three ? hold('cloud', any(all(held('gL1'), held('gL2')), all(held('gL1'), held('gR1')), all(held('gR1'), held('gR2')))) : hold('cloud', any(held('gL1'), held('gR1'))),
  latch('rainbow', held('bell')), ...(three ? [hold('cloud2', held('gTop'))] : [always('step'), hold('cloud2', flag(0))]),
]

// ---------- 37 ----------
const LUMEN = (three: boolean) => {
  const done = sig('done')
  return [
    always('glass1'), always('glass2'), always('glass3'), hold('curtain', not(held('rem1'))), hold('shutter', held('rem3')), hold('lens', held('hold')), hold('m2', lever('gm')),
    latch('done', all(held('e3'), ...(three ? [held('rem2')] : []))), hold('door1', any(not(held('e1')), done)), hold('door2', any(all(held('e2'), ...(three ? [held('rem2')] : [])), done)), hold('hatch', done),
    blink('laser1', 3, 1.8),
  ]
}

// ---------- 38 ----------
const BOOKS = ['b1', 'b2', 'b3', 'b4', 'b5'], SIGNS = ['●', '▲', '◆', '■', '✕']
/** Bấm đúng ba quyển theo thứ tự trong lúc đèn sáng. Giẫm nhầm, giẫm sớm hoặc tắt đèn thì phải bấm lại từ quyển đầu. */
const code = (k: string, done: string, lit: Expr, [a, b, c]: string[]): Signal[] => {
  const wrong = BOOKS.filter((q) => q !== a && q !== b && q !== c).map((q) => held(q))
  return [
    hold(`${k}1`, all(lit, any(sig(`${k}1`), held(a!)), not(any(held(c!), ...wrong)))),
    hold(`${k}2`, all(lit, any(sig(`${k}2`), all(sig(`${k}1`), held(b!))), not(any(...wrong)))),
    latch(done, all(sig(`${k}2`), held(c!))),
  ]
}
const word = (c: string[]) => c.map((b) => SIGNS[BOOKS.indexOf(b)]).join('  ')
const CODEX = (three: boolean) => {
  const west = three ? ['b5', 'b2', 'b1'] : ['b3', 'b1', 'b2'], east = three ? ['b3', 'b4', 'b2'] : ['b4', 'b5', 'b1']
  const litW = all(held('lampW'), ...(three ? [held('switch')] : [])), litE = all(held('lampE'), ...(three ? [held('lampW')] : []))
  return {
    signals: [
      ...code('x', 'doorE', litW, west), hold('codeW', all(litW, not(sig('doorE')))), ...code('y', 'up', all(litE, sig('doorE')), east), hold('codeE', all(litE, not(sig('up')))),
      latch('down', all(held('shL'), held('shR'), ...(three ? [held('shM')] : []))), hold('shelfL', sig('up')), hold('shelfR', sig('up')), blink('laser1', 3, 1.8), blink('laser2', 3, 1.8, 1.5),
    ],
    marks: { codeW: word(west), codeE: word(east) },
  }
}

// ---------- 39 ----------
const MINE = (three: boolean) => [
  latch('bridge1', lever('lv1')), three ? hold('mid1', held('off1')) : always('mid1'), latch('door1', held('cartP', 'crate')), hold('beam', sig('door1')),
  three ? hold('gate', any(held('keep'), sig('door1'))) : always('gate'), latch('net3', lever('lv2')), three ? hold('mid2', any(held('off2'), sig('net3'))) : always('mid2'),
  latch('door2', all(held('do1'), held('do2'), ...(three ? [held('do3')] : [])), 0.3), blink('laser1', 2.6, 1.5), blink('laser2', 2.6, 1.5, 1.3),
]

// ---------- 40 ----------
const DAM = (three: boolean) => {
  const dry = sig('dry'), P = three ? E3 : ['$a', '$b'], valve: Record<string, string[]> = { fire: ['vF'], water: ['v0', 'vW'], acid: ['vA'] }
  // Đội hai người: van ở nhà van rút thêm hồ của người vắng mặt.
  return [
    latch('dry', held('vT')), ...(three ? [] : [hold('spare.$a', any()), hold('spare.$b', any()), hold('spare.$z', held('v0'))]), ...E3.map((e) => hold(`br.${e}`, any(...valve[e]!.map((v) => held(v)), ...(three ? [] : [sig(`spare.${e}`)]), dry))),
    hold('gate', dry), latch('nook', held('nk')), always('lift'), latch('out', all(...P.map((e) => held(`k.${e}`, e)))),
  ]
}

// ---------- 41 ----------
const CLOCK = (three: boolean) => [
  hold('bob.hook', all(held('ph1'), ...(three ? [held('ph2')] : []))), latch('rung', lever('ta')), latch('chime', all(held('cT'), held('cP'), ...(three ? [held('cG')] : []))),
  latch('noon', all(held('kD'), held('kN'), ...(three ? [held('wind')] : [])), 0.5), hold('out', sig('noon')), blink('laser1', 3, 1.8), blink('laser2', 3, 1.8, 1.5), blink('laser3', 2.6, 1.6), blink('laser4', 2.6, 1.6, 1.3),
]

const BELLS = (list: string[]) => ({ ...Object.fromEntries(list.map((b) => [b, '♪'])), kD: 'XII', kN: 'XII' })

// ---------- 42 ----------
const WEIGHTS = (three: boolean) => [
  hold('lift1', all(held('dia1'), ...(three ? [held('dia2')] : []))), hold('see', held('chot', 'crate')), latch('hook', lever('lvM')), latch('cap', held('y2', 'crate')), ...(three ? [always('stop')] : []),
  latch('out', all({ balanced: 'can' }, aboard('pan1', three ? 2 : 1), aboard('pan2', three ? 2 : 1)), 1), blink('laser1', 3, 1.8),
]

// ---------- 43 ----------
const MIRRORS = (three: boolean) => {
  const on = sig('lit')
  return [
    latch('lit', all(held('matT'), held('matD'), held('eT'), held('eY'))), ...(three ? ['shA', 'shB'].map((s) => hold(s, any(held('hub'), on))) : [always('shA'), always('shB')]),
    hold('mA1', all(lever('gT1'), not(lever('gT2')))), hold('mA2', lever('gT2')), hold('mB1', all(lever('gD1'), not(lever('gD2')))), hold('mB2', lever('gD2')),
    hold('doorK', any(held('eK'), on)), hold('doorP', any(held('eP'), on)), hold('doorT', any(held('eT'), on)), hold('liftW', on), hold('liftE', on), always('car1'), always('car2'),
    latch('star', all(held('ong1'), held('ong2'), ...(three ? [held('ong3')] : []))), hold('gL', sig('star')), hold('gR', sig('star')), blink('laser1', 3, 1.8), blink('laser2', 3, 1.8, 1.5),
  ]
}

// ---------- 44 ----------
const VOLCANO = (P: string[]) => {
  const three = P.length === 3, gap = sig('gap')
  return [
    latch('gap', all(...P.map((p) => held(`end.${p}`)))), ...P.map((p) => always(`lock.${p}`)), ...P.map((p, i) => { const q = P[(i + P.length - 1) % P.length]!; return hold(`door.${p}`, any(held(`an.${q}`), held(`end.${q}`), gap)) }), ...P.map((p) => hold(`dn.${p}`, gap)),
    hold('rope', all(flag(0), not(lever('heart')))), three ? hold('mid', any(held('off'), lever('heart'))) : always('mid'), hold('lava', lever('heart')),
    latch('pin', held('inner')), hold('doorT', any(all(held('t1'), ...(three ? [held('t2')] : [])), sig('pin'))), hold('cap', sig('pin')),
    latch('top', all(held('c1'), held('c2'), ...(three ? [held('c3')] : []))), hold('doorY', sig('top')), blink('laser1', 3, 1.8), blink('laser2', 3, 1.8, 1.5),
  ]
}

/** Mười màn 35 đến 44: phối các cơ chế đã có theo cách mới, mỗi màn một kiểu nhờ cậy nhau. */
export const QUEST = {
  station: {
    id: 'station', name: 'Ga Bẻ Ghi', ...NONE,
    shared: sheet(3, 3, [[0, 1], [0, 0], [1, 1], [1, 0], [2, 1], [2, 0], [0, 2], [1, 2]], (d) => {
      // Sân ga ở dưới, chòi ghi ở trên. Mỗi ghi chỉ mở một trong hai đường.
      d.air(1, 20, 22, 13); d.spawn(33, 11, 13, 15); d.plate('post', 18.5, 33); d.air(1, 3, 22, 12); d.ladder(8, 15, 18); d.flip('g1', 2.5, 15); d.plate('w1', 3, 15)
      d.air(23, 3, 10, 35); d.bridge('upB', 23, 15, 10); d.bridge('loB', 23, 33, 10)
      // Hai toa tàu.
      d.air(33, 3, 22, 12); d.pool('F', 39, 15, 2); d.pool('A', 47, 15, 2); d.air(33, 20, 22, 13); perch(d, 38, 33, 1); d.flip('g2', 42.5, 29); d.pool('W', 48, 33, 2)
      d.air(55, 8, 1, 7); d.door('upD', 55, 15, 7); d.air(55, 26, 1, 7); d.door('loD', 55, 33, 7)
      // Kho ở trên, sân bốc hàng ở dưới, thùng rơi qua cửa sập.
      d.air(56, 3, 20, 12); d.plate('pT', 62, 15); d.crate(67, 15, { min: 60, max: 85.5 }); d.air(73, 15, 3, 5); d.bridge('cover', 73, 15, 3)
      d.air(56, 20, 38, 13); d.pool('F', 60, 33, 2); d.plate('pB', 80, 33); d.plate('yel', 85, 33, true); d.flag(68, 33, sig('drop'))
      d.air(90, 15, 3, 5); d.add('lift', { kind: 'mover', x: 90, y: 33, w: 3, to: { x: 90, y: 15 }, loop: true }); d.air(79, 3, 15, 12); d.exits(15, 81, 83.5, 86)
      // Gầm cầu: lối hầm kín.
      d.air(8, 38, 48, 12); d.ladder(21, 33, 17); d.pool('W', 34, 50, 3); d.pool('A', 40, 50, 3); d.rock(46, 48, 3, 2); d.rock(51, 46, 5, 1); d.rock(9, 48, 3, 2)
      d.gem('fire', [40, 12.4], [61, 31.6]); d.gem('water', [49, 31.4], [35.5, 47.6]); d.gem('acid', [48, 12.4], [41.5, 47.6]); d.gem('team', [54, 44.6])
    }),
    coop2: { signals: STATION(false) }, coop3: { signals: STATION(true) },
    hint2: ['Ghi trên chòi cho đi cầu trên HOẶC cầu dưới. Một người gạt ghi cho bạn sang cầu dưới.', 'Người dưới leo lên gờ trong toa gạt ghi thứ hai: cửa trên mở, cửa dưới đóng.', 'Người trên gạt ghi trả lại rồi qua cầu trên tới kho. Người dưới gạt trả lại để ra sân.', 'Người trên giữ nút trong kho, người dưới đứng nút ngoài sân: cửa sập mở. Đẩy thùng xuống.', 'Đẩy thùng đè nút vàng cho thang chạy, cả đội lên cửa ra.'],
    hint3: ['{a} giữ bánh ghi trên chòi cho {b} sang cầu dưới, {c} ở lại sân ga.', '{b} leo lên gờ trong toa gạt ghi thứ hai, {c} giữ nút ở sân ga: cửa toa trên mở.', '{a} thả bánh ghi, qua cầu trên tới kho. {b} gạt trả lại để ra sân.', '{a} giữ nút trong kho, {b} đứng nút ngoài sân: cửa sập mở, mọi cầu và cửa mở hẳn. Đẩy thùng xuống.', 'Đẩy thùng đè nút vàng cho thang chạy, cả đội lên cửa ra.'],
  },
  skygarden: {
    id: 'skygarden', name: 'Vườn Trên Mây', ...NONE, stack: true,
    shared: sheet(2, 3, [[0, 2], [1, 2], [0, 1], [1, 1], [0, 0], [1, 0]], (d) => {
      // Gốc cây: gờ cao năm ô, đội ba người thì chồng ba, đội hai người có thêm bậc.
      d.air(1, 37, 62, 15); d.spawn(52, 10, 12, 14); d.rock(32, 47, 5, 1); d.plate('kite', 34.5, 47); d.bridge('step', 28, 50, 3); d.ramp('bump', 39, 51.5, 3, -0.5); d.ladder(20, 33, 19); d.door('vine', 20, 37, 1)
      d.pool('F', 47, 52, 3); d.pool('W', 53, 52, 3); d.rock(59, 50, 4, 2)
      // Hai vườn và đám mây ở giữa.
      d.air(1, 20, 24, 13); d.air(25, 20, 14, 17); d.air(39, 20, 24, 13); d.plate('gL1', 8, 33); d.plate('gL2', 13, 33); d.plate('gR1', 54, 33); d.plate('gR2', 47, 33)
      d.add('cloud', { kind: 'mover', x: 25, y: 33, w: 4, to: { x: 35, y: 33 } }); d.flag(57, 33); d.ladder(61, 15, 18); d.rock(2, 30, 4, 1); d.rock(42, 30, 3, 1)
      // Mái mây: chuông trên gờ, phải kiệu nhau từ đám mây đang trôi.
      d.air(1, 2, 62, 13); d.air(22, 15, 24, 3); d.air(25, 18, 14, 2); d.add('cloud2', { kind: 'mover', x: 42, y: 15, w: 4, to: { x: 28, y: 15 }, loop: true, speed: 3 }); d.plate('gTop', 53, 15)
      d.rock(25, 2, 1, 11); d.rock(26, 12, 2, 1); d.plate('bell', 27, 12); d.bridge('rainbow', 22, 15, 24); d.exits(15, 5, 8, 11)
      // Hốc giấu dưới cửa ra.
      d.air(13, 15, 6, 3); d.rock(14, 15, 1, 1); d.rock(18, 15, 1, 1); d.crumble('trap', 15, 15, 3); d.ladder(13, 15, 3)
      d.gem('fire', [48.5, 49.4], [4, 28.6]); d.gem('water', [54.5, 49.4], [43.5, 28.6]); d.gem('acid', [61, 48.6], [34, 29.4]); d.gem('team', [17.5, 17.2])
    }),
    coop2: { signals: GARDEN(false), marks: { bell: '♪' } }, coop3: { signals: GARDEN(true), marks: { bell: '♪' } },
    hint2: ['Một người đứng trên bậc, bạn nhảy lên đầu rồi nhảy lên gờ. Giẫm nút trên gờ để thả dây leo.', 'Một người giữ nút gió bên trái, bạn cưỡi mây qua khoảng trống.', 'Người đã sang giữ nút gió bên phải, bạn bước lên mây.', 'Lên mái: đứng lên đầu nhau trên đám mây, khi mây sát gờ thì nhảy lên giẫm chuông.', 'Cầu vồng nối ra cửa ra.'],
    hint3: ['Chồng ba người ở bên phải gờ: người thứ ba lấy đà từ mô đất. Giẫm nút trên gờ để thả dây leo.', 'Hai người giữ hai nút gió, người thứ ba cưỡi mây sang.', 'Người đã sang giữ một nút, người ở lại giữ một nút cho bạn sang. Hai người bên phải đón người cuối.', 'Lên mái: một người giữ nút gió, hai người đứng lên đầu nhau trên mây, tới sát gờ thì nhảy lên giẫm chuông.', 'Cầu vồng nối ra cửa ra.'],
  },
  lumen: {
    id: 'lumen', name: 'Kho Ánh Sáng', ...NONE,
    shared: sheet(3, 2, [[0, 1], [0, 0], [1, 0], [1, 1], [2, 1], [2, 0]], (d) => {
      // Sảnh: cột sáng 1 rọi vào mắt dưới sàn. Mắt TỐI thì cửa 1 mở.
      d.air(1, 20, 30, 13); d.spawn(33, 7, 9, 11); d.add('light1', { kind: 'light', x: 20, y: 3, dir: 'down' }); d.air(20, 15, 1, 5); d.bridge('glass1', 20, 15, 1); d.eye('e1', 20, 32); d.rock(24, 30, 4, 1)
      d.air(31, 29, 2, 4); d.door('door1', 31, 33, 4); d.ladder(3, 15, 18)
      // Gác rèm.
      d.air(1, 3, 60, 12); d.door('curtain', 20, 8, 1); d.plate('rem1', 10, 15); d.pool('F', 26, 15, 2); d.pool('W', 33, 15, 2); d.pool('A', 40, 15, 2); d.beam('laser1', 45, 3, 1, 12, 'down'); d.plate('rem3', 51, 15)
      // Kho thùng: gương xoay cột sáng 2 vào mắt hồng.
      d.air(33, 20, 29, 13); d.crate(40, 33, { min: 20.5, max: 46 }); d.plate('rem2', 44, 33); d.add('light2', { kind: 'light', x: 57, y: 3, dir: 'down' }); d.air(57, 15, 1, 5); d.bridge('glass2', 57, 15, 1)
      d.add('m2', { kind: 'mirror', x: 57, y: 25, at: '/' }); d.eye('e2', 60, 25); perch(d, 48, 33, 1); d.flip('gm', 52.5, 29); d.air(62, 29, 3, 4); d.door('door2', 63, 33, 4)
      // Phòng tối: tia thứ ba phải qua cửa chớp rồi hắt lên đài.
      d.air(65, 20, 30, 13); d.add('light3', { kind: 'light', x: 65, y: 22, dir: 'right' }); d.door('shutter', 72, 23, 1); d.add('lens', { kind: 'mirror', x: 80, y: 22, at: '/', idle: true }); d.plate('hold', 86, 33); d.pool('W', 70, 33, 2); d.pool('F', 76, 33, 2)
      d.air(80, 15, 1, 5); d.bridge('glass3', 80, 15, 1); d.ladder(92, 15, 18); d.door('hatch', 92, 18, 1); d.flag(88, 33, sig('done'))
      d.air(66, 3, 29, 12); d.eye('e3', 80, 8); d.exits(15, 69, 72, 75)
      d.gem('fire', [27, 12.4], [77, 30.4]); d.gem('water', [34, 12.4], [71, 30.4]); d.gem('acid', [41, 12.4], [36, 31.6]); d.gem('team', [26, 28.6])
    }),
    coop2: { signals: LUMEN(false) }, coop3: { signals: LUMEN(true) },
    hint2: ['Mắt dưới sàn sảnh bị sáng thì cửa đóng. Một người lên gác giẫm nút kéo rèm che cột sáng.', 'Bạn qua cửa, đẩy thùng ngược ra sảnh cho đứng chặn cột sáng: người giữ rèm được tự do.', 'Leo lên gờ trong kho gạt gương cho sáng vào mắt: cửa phòng tối mở.', 'Một người giữ nút cuối gác, một người giữ nút trong phòng tối, cùng lúc.', 'Nắp mở, cả đội leo lên đài.'],
    hint3: ['Mắt dưới sàn sảnh bị sáng thì cửa đóng. Một người lên gác giẫm nút kéo rèm che cột sáng.', 'Hai bạn qua cửa, đẩy thùng ngược ra sảnh cho đứng chặn cột sáng.', 'Leo lên gờ trong kho gạt gương, và một người giữ nút trong kho: cửa phòng tối mở.', 'Ba nơi cùng lúc: nút cuối gác, nút trong kho, nút trong phòng tối.', 'Nắp mở, cả đội leo lên đài.'],
  },
  codex: {
    id: 'codex', name: 'Thư Viện Mật Mã', ...NONE,
    shared: sheet(3, 3, [[1, 1], [0, 1], [2, 1], [0, 0], [1, 0], [2, 0], [0, 2], [1, 2], [2, 2]], (d) => {
      // Sảnh sách: năm quyển. Hai phòng đọc hai bên, mã chỉ thấy ở phòng đọc.
      d.air(33, 20, 30, 13); d.spawn(33, 39.7, 45.2, 50.7); BOOKS.forEach((b, i) => { d.plate(b, 37 + i * 5.5, 33); d.board(`${b}.sign`, 37 + i * 5.5, 30.4, SIGNS[i]) })
      ;['x1', 'x2', 'y1', 'y2'].forEach((p) => d.board(p, p[1] === '1' ? 46 : 50, 24, '✔'))
      d.air(1, 20, 30, 13); d.air(31, 29, 2, 4); d.plate('lampW', 6, 33); d.plate('switch', 25, 33); d.board('codeW', 12, 26); d.rock(14, 31, 3, 2)
      d.air(65, 20, 30, 13); d.air(63, 29, 2, 4); d.door('doorE', 63, 33, 4); d.plate('lampE', 90, 33); d.board('codeE', 84, 26); d.rock(76, 31, 3, 2)
      d.ladder(34, 15, 18); d.door('up', 34, 18, 1); d.flag(56, 33, sig('up'))
      // Gác kệ trượt: hụt chân thì rơi về phòng đọc.
      d.air(1, 3, 94, 12); d.air(12, 15, 14, 5); d.air(70, 15, 14, 5); d.add('shelfL', { kind: 'mover', x: 22, y: 15, w: 4, to: { x: 12, y: 15 }, loop: true }); d.add('shelfR', { kind: 'mover', x: 70, y: 15, w: 4, to: { x: 80, y: 15 }, loop: true })
      d.beam('laser1', 8, 3, 1, 12, 'down'); d.beam('laser2', 87, 3, 1, 12, 'down'); d.plate('shL', 4, 15); d.plate('shR', 91, 15); d.plate('shM', 48, 15)
      // Hầm sách.
      d.ladder(61, 33, 18); d.door('down', 61, 36, 1); d.air(1, 38, 94, 13); d.pool('F', 50, 51, 3); d.pool('W', 43, 51, 3); d.pool('A', 36, 51, 3); d.exits(51, 24, 27, 30)
      d.rock(14, 49, 3, 2); d.rock(9, 47, 3, 1); d.rock(2, 45, 5, 1); d.rock(80, 49, 3, 2); d.rock(85, 47, 4, 1)
      d.gem('fire', [51.5, 48.2], [15.5, 29.6]); d.gem('water', [44.5, 48.2], [77.5, 29.6]); d.gem('acid', [37.5, 48.2], [87, 45.6]); d.gem('team', [4, 43.6])
    }),
    coop2: CODEX(false), coop3: CODEX(true),
    hint2: ['Một người sang phòng đọc bên trái, đứng lên nút đèn: bảng mã hiện ra. Đọc to cho bạn nghe.', 'Bạn ở sảnh giẫm ba quyển đúng thứ tự, nhảy qua những quyển khác. Giẫm nhầm thì làm lại từ quyển đầu.', 'Cửa đông mở: đổi vai, sang phòng đọc bên phải lấy mã mới.', 'Lên gác, mỗi người một đầu qua kệ trượt, cùng giẫm hai nút.', 'Nắp hầm ở sảnh mở, xuống cửa ra.'],
    hint3: ['Ở phòng đọc bên trái: một người đứng nút đèn, một người giữ nút góc phòng thì bảng mã mới hiện.', 'Người ở sảnh giẫm ba quyển đúng thứ tự, nhảy qua những quyển khác. Giẫm nhầm thì làm lại từ quyển đầu.', 'Cửa đông mở: một người đứng đèn phòng phải, một người đứng đèn phòng trái, người kia bấm mã mới.', 'Lên gác, hai người hai đầu qua kệ trượt, một người ở giữa, cùng giẫm ba nút.', 'Nắp hầm ở sảnh mở, xuống cửa ra.'],
  },
  mine: {
    id: 'mine', name: 'Mỏ Đá Rơi', ...NONE,
    shared: sheet(4, 2, [[0, 0], [1, 0], [2, 0], [3, 0], [0, 1], [1, 1], [2, 1], [3, 1]], (d) => {
      // Miệng hố thứ nhất: ghì cho bạn treo xuống gạt cần, cầu nối.
      d.air(1, 3, 20, 12); d.spawn(15, 7, 9, 11); d.plate('off1', 17.4, 15); d.air(21, 3, 10, 12); abyss(d, 'net1', 21, 15, 10, 21); d.rock(21, 18, 1, 1); d.lever('lv1', 21.5, 18); d.bridge('bridge1', 22, 15, 9); d.beam('mid1', 21, 17, 10, 1, 'left')
      // Sàn mục, rồi đường goòng: thùng nặng chắn tia cho cả đội.
      d.air(31, 3, 7, 12); d.air(38, 3, 12, 12); abyss(d, 'net2', 38, 15, 12, 21); slabs(d, 'old', 38, 15, 6); d.air(50, 3, 36, 12); d.flag(53, 15)
      d.crate(58.5, 15, { min: 57.5, max: 82.5, heavy: 2 }); d.beam('beam', 54, 13, 31, 2, 'left'); d.plate('keep', 69, 15); d.door('gate', 72, 15, 12); d.plate('cartP', 82, 15, true); d.air(86, 11, 1, 4); d.door('door1', 86, 15, 4)
      // Miệng hố thứ hai: cần nằm dưới gờ, gạt xong thì lưới tia tắt, cả đội nhảy xuống hầm dưới. Bên kia hố là ngách bỏ hoang.
      d.air(87, 3, 6, 12); d.plate('off2', 89.4, 15); d.air(93, 3, 4, 20); d.rock(93, 18, 1, 1); d.lever('lv2', 93.5, 18); d.beam('net3', 93, 21, 4, 1, 'right'); d.beam('mid2', 93, 17, 4, 1, 'left'); d.air(97, 3, 14, 12); d.rock(101, 13, 3, 2); d.rock(106, 11, 5, 4)
      // Hầm dưới, đi ngược về dưới chân lúc xuất phát.
      d.air(1, 23, 126, 10); d.rock(103, 31, 4, 2); d.rock(112, 29, 6, 4); d.rock(110, 31, 2, 2); d.flag(90, 33); d.plate('do1', 84, 33); d.plate('do2', 80.7, 33); d.plate('do3', 77.4, 33); d.door('door2', 72, 33, 10)
      d.beam('laser1', 63, 23, 1, 10, 'down'); d.air(40, 33, 12, 3); slabs(d, 'rot', 40, 33, 6); d.beam('laser2', 30, 23, 1, 10, 'down'); d.rock(20, 31, 3, 2); d.exits(33, 6, 8, 10)
      d.gem('fire', [44, 12.4], [46, 30.4]); d.gem('water', [66, 9.4], [116, 27.6]); d.gem('acid', [34.5, 12.4], [21.5, 29.4]); d.gem('team', [108.5, 9.6])
    }),
    coop2: { rope: 4.5, signals: MINE(false) }, coop3: { rope: 3.5, signals: MINE(true) },
    hint2: ['Dây buộc hai người từ đầu tới cuối. Một người ghì ở mép hố, bạn treo xuống gạt cần, cầu hiện ra.', 'Sàn mục mất sau khi giẫm: đứng sát nhau rồi cùng chạy một mạch.', 'Cùng đẩy goòng nặng, nấp sau nó cho tia không chạm tới, đẩy tới khi đè lên nút.', 'Ghì cho bạn xuống gạt cần thứ hai: lưới tia tắt, cùng nhảy xuống hầm dưới.', 'Giãn dây đứng lên hai nút cùng lúc, rồi chạy về cửa ra.'],
    hint3: ['Dây buộc ba người từ đầu tới cuối. Một người giữ nút tắt tia, một người ghì ở mép hố, người thứ ba treo xuống gạt cần.', 'Sàn mục mất sau khi giẫm: đứng sát nhau rồi cùng chạy một mạch.', 'Hai người đẩy goòng nặng, nấp sau nó; người thứ ba giữ nút cho cửa chắn mở ra.', 'Làm lại như hố đầu để gạt cần thứ hai: lưới tia tắt, cùng nhảy xuống hầm dưới.', 'Giãn dây đứng lên ba nút cùng lúc, rồi chạy về cửa ra.'],
  },
  dam: {
    id: 'dam', name: 'Đập Ba Hồ', ...NONE,
    shared: sheet(3, 3, [[0, 0], [1, 0], [1, 1], [0, 1], [0, 2], [1, 2], [2, 0], [2, 1], [2, 2]], (d) => {
      const lake = (e: string, y: number) => { d.air(25, y - 9, 12, 9); d.pool(e[0]!.toUpperCase() as 'F', 26, y, 10); d.bridge(`br.${e}`, 26, y, 10) }
      // Nhà van và hồ lửa.
      d.air(1, 3, 24, 12); d.spawn(15, 4, 6, 8); d.plate('v0', 21, 15); d.rock(12, 13, 2, 2); d.rock(7, 11, 4, 1); d.plate('nk', 8.5, 11); lake('fire', 15)
      d.air(37, 3, 22, 12); d.rock(44, 12, 5, 1); d.ladder(56, 15, 18); d.air(59, 11, 5, 4); d.door('nook', 59, 15, 4)
      // Bậc hai và hồ nước.
      d.air(37, 20, 22, 13); d.plate('vA', 45, 33); d.rock(49, 30, 4, 1); lake('water', 33)
      d.air(1, 20, 24, 13); d.plate('vF', 21, 33); d.plate('vW', 14, 33); d.ladder(5, 33, 18); d.rock(8, 30, 4, 1)
      // Bậc cuối và hồ axít; van tổng ở bờ bên kia.
      d.air(1, 38, 24, 13); lake('acid', 51); d.air(37, 38, 22, 13); d.plate('vT', 48, 51); d.flag(53, 51); d.air(59, 47, 6, 4); d.door('gate', 61, 51, 4)
      // Chân đập: ba ổ khóa ở ba độ cao, một thang nâng chạy suốt.
      d.air(65, 3, 15, 48); d.rock(65, 15, 9, 1); d.rock(65, 33, 9, 1); d.plate('k.fire', 68, 15); d.plate('k.water', 68, 33); d.plate('k.acid', 69, 51); d.add('lift', { kind: 'mover', x: 76, y: 51, w: 3, to: { x: 76, y: 15 }, speed: 5, loop: true })
      d.air(80, 39, 14, 12); d.door('out', 82, 51, 12); d.exits(51, 86, 88.5, 91)
      d.gem('fire', [31, 13.4], [10, 28.6]); d.gem('water', [31, 31.4], [46.5, 10.6]); d.gem('acid', [31, 49.4], [51, 28.6]); d.gem('team', [62, 13.6])
    }),
    coop2: { signals: DAM(false) }, coop3: { signals: DAM(true) },
    hint2: ['Mỗi người chỉ lội được hồ của mình. Đứng van ở nhà van thì hồ nước có cầu nổi, và cả hồ của {z} vắng mặt.', 'Người sang trước giữ van bên kia để đón bạn: van ở bậc hai cho hồ axít, hai van ở bậc ba cho hồ lửa và hồ nước.', 'Ai xuống tới bậc cuối trước thì giẫm van tổng: cả ba hồ có cầu.', 'Đi thang nâng tới ổ khóa đúng màu của mình, hai người giữ cùng lúc.', 'Cửa xả mở, xuống chân đập ra cửa.'],
    hint3: ['Mỗi người chỉ lội được hồ của mình. Van ở nhà van cho hồ nước, van ở bậc hai cho hồ axít.', '{a} lội hồ lửa trước, qua hồ nước nhờ bạn giữ van, rồi giữ hai van ở bậc ba đón từng bạn.', 'Ai xuống tới bậc cuối trước thì giẫm van tổng: cả ba hồ có cầu.', 'Đi thang nâng tới ổ khóa đúng màu của mình, ba người giữ cùng lúc.', 'Cửa xả mở, xuống chân đập ra cửa.'],
  },
  clock: {
    id: 'clock', name: 'Tháp Đồng Hồ', ...NONE,
    shared: sheet(2, 4, [[0, 3], [0, 2], [0, 1], [0, 0], [1, 0], [1, 1], [1, 2], [1, 3]], (d) => {
      // Chân tháp và con lắc.
      d.air(1, 37, 44, 32); d.spawn(69, 14, 16, 18); d.rock(1, 49, 10, 2); d.ladder(5, 49, 20); d.plate('ph1', 2.5, 49); d.plate('ph2', 8, 49)
      d.swing('bob', { x: 24, y: 36, len: 17.03, span: 0.7023, seconds: 3, lo: 0.52, hi: 0.9 }, 4); d.rock(39, 49, 6, 3); d.lever('ta', 42.4, 49); d.ladder(40, 49, 20); d.door('rung', 40, 52, 1); d.ladder(44, 33, 16)
      d.rock(26, 67, 4, 2); d.rock(31, 65, 4, 1)
      // Tầng chuông.
      d.air(1, 20, 44, 13); d.flag(40, 33); d.plate('cT', 4, 33); d.plate('cP', 36, 33); d.plate('cG', 20, 33); d.beam('laser1', 10, 20, 1, 13, 'down'); d.beam('laser2', 29, 20, 1, 13, 'down'); d.ladder(24, 15, 18); d.door('chime', 24, 18, 1); d.rock(13, 30, 3, 1)
      // Mặt đồng hồ, mái.
      d.air(1, 3, 44, 12); d.flag(27, 15); d.plate('kD', 8, 15); d.plate('kN', 38, 15); d.plate('wind', 18, 15); perch(d, 31, 15, 1); d.rock(38, 9, 4, 1); d.air(45, 11, 1, 4); d.door('out', 45, 15, 4)
      // Bên ngoài: các bậc vỡ dần xuống chân tháp.
      d.air(46, 3, 16, 66); for (const [i, y] of [15, 24, 33, 42, 51, 60].entries()) { const x = i % 2 ? 47 : 58; d.rock(46, y, 16, 1); d.air(x, y, 3, 1); d.crumble(`fall${i}`, x, y, 3) }
      d.beam('laser3', 53, 25, 1, 8, 'down'); d.beam('laser4', 53, 43, 1, 8, 'down'); d.exits(69, 52, 55, 58)
      d.gem('fire', [14.5, 28.6], [60.5, 31.6]); d.gem('water', [33, 63.6], [47.5, 40.6]); d.gem('acid', [24, 51], [60.5, 49.6]); d.gem('team', [40.5, 7.6])
    }),
    coop2: { signals: CLOCK(false), marks: BELLS(['cT', 'cP']), escape: { when: sig('noon'), seconds: 45 } }, coop3: { signals: CLOCK(true), marks: BELLS(['cT', 'cP', 'cG']), escape: { when: sig('noon'), seconds: 60 } },
    hint2: ['{a} giữ nút phanh cho con lắc dừng sát bờ, {b} bước lên. {a} thả ra, con lắc đu đi, {b} nhảy sang bờ phải.', '{b} gạt cần: thang bên phải buông xuống cho {a} lên.', 'Hai chuông ở hai đầu tầng, qua tia theo nhịp, giẫm cùng lúc.', 'Cùng giữ hai kim đồng hồ. Từ lúc đó là tính giờ!', 'Chạy xuống bên ngoài tháp: đứng lên tấm đá nứt chờ nó vỡ để rơi xuống tầng dưới.'],
    hint3: ['Hai người giữ hai nút phanh cho con lắc dừng sát bờ, {c} bước lên. Thả ra thì con lắc đu đi, {c} nhảy sang bờ phải.', '{c} gạt cần: thang bên phải buông xuống cho hai bạn lên.', 'Ba chuông giẫm cùng lúc, hai chuông hai đầu nằm sau tia theo nhịp.', 'Hai người giữ hai kim, một người giữ dây cót. Từ lúc đó là tính giờ!', 'Chạy xuống bên ngoài tháp: cùng đứng lên tấm đá nứt chờ nó vỡ để rơi xuống tầng dưới.'],
  },
  counterweight: {
    id: 'counterweight', name: 'Xưởng Đối Trọng', ...NONE,
    shared: sheet(3, 2, [[0, 1], [0, 0], [1, 0], [1, 1], [2, 0], [2, 1]], (d) => {
      // Sân dưới và thang nâng: đứng lên đĩa nặng thì thang đi lên.
      d.air(1, 20, 30, 13); d.spawn(33, 17, 19, 21); d.plate('dia1', 9, 33); d.plate('dia2', 13, 33); d.crate(25, 33, { min: 22, max: 38.3 }); d.air(28, 15, 3, 5); d.add('lift1', { kind: 'mover', x: 28, y: 33, w: 3, to: { x: 28, y: 15 } })
      d.air(1, 3, 41, 12); d.ladder(3, 15, 18); d.door('hook', 3, 18, 1); d.plate('chot', 38, 15, true); d.rock(8, 12, 5, 1); d.rock(16, 10, 5, 1)
      // Cầu bập bênh trên hố, dưới hố có lối quay về sân.
      d.air(42, 3, 20, 22); d.add('see', { kind: 'seesaw', x: 42, y: 15, w: 20, drop: 3 }); d.air(31, 22, 11, 3); d.rock(56, 23, 2, 2); d.rock(59, 21, 3, 4)
      // Giàn cẩu.
      d.air(62, 3, 33, 12); d.flag(69.5, 15); d.crate(73, 15, { min: 71, max: 80.5, heavy: 2 }); d.plate('y2', 80, 15, true); d.beam('laser1', 83, 3, 1, 12, 'down'); d.rock(85, 13, 2, 2); d.rock(88, 11, 2, 1); d.rock(91, 9, 4, 1); d.lever('lvM', 93, 9); d.ladder(65, 15, 18); d.door('cap', 65, 18, 1)
      // Buồng cân cuối. Đội hai người không cần thùng: một then thấp chặn nó lại.
      d.air(63, 20, 32, 13); for (const [id, x] of [['pan1', 72], ['pan2', 80]] as const) { d.air(x, 33, 4, 2); d.add(id, { kind: 'mover', x, y: 31, w: 4, to: { x, y: 35 }, scale: 'can' }) }
      d.crate(69.5, 33, { min: 68.5, max: 75 }); d.door('stop', 70, 33, 1); d.door('out', 86, 33, 13); d.exits(33, 88.5, 91, 93.5)
      d.gem('fire', [10.5, 10.6], [66.5, 9]); d.gem('water', [18.5, 8.6], [78, 29]); d.gem('acid', [52, 11.4], [89, 9.6]); d.gem('team', [60.5, 19.6])
    }),
    coop2: { signals: WEIGHTS(false) }, coop3: { signals: WEIGHTS(true) },
    hint2: ['{a} đứng lên đĩa nặng, thang đưa {b} lên sàn trên.', '{a} bước ra cho thang xuống, đẩy thùng vào thang rồi đứng lại lên đĩa.', '{b} đẩy thùng đè nút trước cầu bập bênh: cầu nằm yên. Sang bờ kia leo lên cao gạt cần, thang sân mở cho {a}.', 'Cùng đẩy thùng nặng đè nút vàng, xuống buồng cân.', 'Mỗi người một đĩa, đứng yên cho cân ngang.'],
    hint3: ['{a} và {b} đứng lên hai đĩa nặng, thang đưa {c} lên sàn trên.', '{a} và {b} bước ra cho thang xuống, đẩy thùng vào thang rồi đứng lại lên đĩa.', '{c} đẩy thùng đè nút trước cầu bập bênh: cầu nằm yên. Sang bờ kia leo lên cao gạt cần, thang sân mở cho hai bạn.', 'Hai người cùng đẩy thùng nặng đè nút vàng, xuống buồng cân.', 'Đẩy thùng lên một đĩa, một người đứng cùng thùng, hai người kia đứng đĩa bên kia.'],
  },
  mirrors: {
    id: 'mirrors', name: 'Thành Phố Gương', ...NONE,
    shared: sheet(4, 3, [[1, 1], [2, 1], [0, 1], [3, 1], [0, 0], [1, 0], [2, 0], [3, 0], [1, 2], [2, 2]], (d) => {
      // Quảng trường ở giữa, mỗi bên hai phố. Tia phía trên đi sang phố đối diện.
      d.air(50, 24, 28, 9); d.spawn(33, 59, 60.6, 62.2); d.plate('hub', 57, 33); d.flag(63, 33, sig('lit'))
      d.air(46, 29, 4, 4); d.air(28, 24, 18, 9); perch(d, 38, 33, 1); d.flip('gT1', 42.5, 29); d.air(23, 29, 5, 4); d.door('doorP', 25, 33, 4)
      d.air(1, 24, 22, 9); perch(d, 12, 33, 1); d.flip('gT2', 16.5, 29); d.plate('matT', 7, 33)
      d.air(78, 29, 4, 4); d.door('doorK', 79, 33, 4); d.air(82, 24, 18, 9); perch(d, 88, 33, -1); d.flip('gD1', 85.5, 29); d.air(100, 29, 4, 4); d.door('doorT', 101, 33, 4)
      d.air(104, 24, 23, 9); perch(d, 113, 33, -1); d.flip('gD2', 110.5, 29); d.plate('matD', 120, 33)
      // Hai đường tia.
      d.air(42, 20, 76, 1); d.air(94, 21, 1, 3); d.air(117, 21, 1, 3); d.add('light1', { kind: 'light', x: 42, y: 20, dir: 'right' }); d.door('shA', 44, 21, 1); d.add('mA1', { kind: 'mirror', x: 94, y: 20, at: '\\', idle: true }); d.add('mA2', { kind: 'mirror', x: 117, y: 20, at: '\\', idle: true }); d.eye('eK', 94, 30); d.eye('eT', 117, 30)
      d.air(9, 22, 76, 1); d.air(33, 23, 1, 1); d.air(9, 23, 1, 1); d.add('light2', { kind: 'light', x: 84, y: 22, dir: 'left' }); d.door('shB', 82, 23, 1); d.add('mB1', { kind: 'mirror', x: 33, y: 22, at: '/', idle: true }); d.add('mB2', { kind: 'mirror', x: 9, y: 22, at: '/', idle: true }); d.eye('eP', 33, 30); d.eye('eY', 9, 30)
      // Mái nhà: hai thang nâng hai đầu, xe trượt qua hai khoảng trống, tháp giữa.
      d.air(1, 15, 3, 9); d.add('liftW', { kind: 'mover', x: 1, y: 33, w: 3, to: { x: 1, y: 15 }, loop: true }); d.air(124, 15, 3, 9); d.add('liftE', { kind: 'mover', x: 124, y: 33, w: 3, to: { x: 124, y: 15 }, loop: true })
      d.air(1, 3, 126, 12); d.plate('ong1', 30, 15); d.plate('ong2', 98, 15); d.beam('laser1', 20, 3, 1, 12, 'down'); d.beam('laser2', 108, 3, 1, 12, 'down')
      d.air(36, 15, 20, 3); d.ladder(36, 15, 3); d.add('car1', { kind: 'mover', x: 37, y: 15, w: 4, to: { x: 52, y: 15 }, loop: true }); d.air(72, 15, 20, 3); d.ladder(91, 15, 3); d.add('car2', { kind: 'mover', x: 87, y: 15, w: 4, to: { x: 72, y: 15 }, loop: true })
      d.plate('ong3', 56.9, 15); d.door('gL', 58, 15, 12); d.door('gR', 70, 15, 12); d.exits(15, 65.2, 67.1, 69); d.rock(10, 12, 4, 1); d.rock(114, 12, 4, 1)
      // Hầm dưới quảng trường.
      d.air(72, 33, 2, 5); d.crumble('trap', 72, 33, 2); d.air(38, 38, 50, 12); d.ladder(75, 33, 17); d.pool('F', 64, 50, 3); d.pool('W', 57, 50, 3); d.pool('A', 50, 50, 3); d.rock(44, 48, 2, 2); d.rock(39, 46, 4, 1)
      d.gem('fire', [65.5, 47.6], [12, 10.6]); d.gem('water', [58.5, 47.6], [116, 10.6]); d.gem('acid', [51.5, 47.6], [61, 27]); d.gem('team', [40.5, 44.6])
    }),
    coop2: { signals: MIRRORS(false) }, coop3: { signals: MIRRORS(true) },
    hint2: ['{a} ở phía tây, {b} ở phía đông. {a} leo lên gờ gạt gương: cửa đông của {b} mở.', '{b} vào phố đông gạt gương trả ơn: cửa tây của {a} mở.', '{a} gạt gương thứ hai ở cuối phố tây: cửa cuối phố đông mở cho {b}.', '{b} gạt gương thứ hai, rồi mỗi người giữ nút ở đầu phố của mình.', 'Đi thang lên mái, cùng giẫm hai nút, qua xe trượt tới tháp giữa.'],
    hint3: ['{c} giữ nút ở quảng trường để hai nguồn sáng bật. {a} ở phía tây, {b} ở phía đông.', '{a} gạt gương mở cửa đông cho {b}, {b} gạt gương mở cửa tây cho {a}.', '{a} gạt gương thứ hai mở cửa cuối cho {b}, {b} gạt gương thứ hai.', '{a} và {b} giữ hai nút ở hai đầu phố, {c} vẫn giữ nguồn sáng: mọi cửa mở hẳn.', 'Đi thang lên mái. Ba nút trên mái cùng lúc: hai đầu, và một nút sát tháp giữa.'],
  },
  volcano: {
    id: 'volcano', name: 'Trái Tim Núi Lửa', ...NONE, fog: { when: lever('heart'), from: 78, to: 19, speed: 0.4 },
    shared: sheet(4, 4, [[1, 0], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2], [2, 3], [3, 3], [3, 2], [3, 1], [3, 0], [2, 0]], (d) => {
      // Miệng núi và ba lối nguyên tố, nối vòng: lối này mở cửa cho lối kia.
      d.air(33, 3, 30, 12); d.spawn(15, 46, 48, 50); d.ladder(35, 15, 18); d.ladder(39, 15, 18); d.ladder(61, 15, 18)
      d.air(31, 29, 6, 4); d.door('lock.fire', 32, 33, 4); d.air(1, 20, 30, 13); d.pool('F', 20, 33, 8); d.plate('an.fire', 16, 33); d.door('door.fire', 13, 33, 13); d.plate('end.fire', 9, 33); d.ladder(5, 33, 18); d.door('dn.fire', 5, 36, 1)
      d.air(39, 20, 20, 13); d.door('lock.water', 40, 33, 13); d.pool('W', 42, 33, 6); d.plate('an.water', 49.5, 33); d.door('door.water', 51, 33, 13); d.plate('end.water', 54, 33); d.ladder(57, 33, 18); d.door('dn.water', 57, 36, 1)
      d.air(61, 29, 4, 4); d.door('lock.acid', 64, 33, 4); d.air(65, 20, 30, 13); d.pool('A', 66, 33, 7); d.plate('an.acid', 75, 33); d.door('door.acid', 77, 33, 13); d.plate('end.acid', 80, 33); d.ladder(84, 33, 18); d.door('dn.acid', 84, 36, 1); d.rock(89, 31, 5, 2)
      // Bàn thờ và vực: ghì cho bạn treo xuống lấy trái tim.
      d.air(1, 38, 30, 13); d.air(31, 47, 2, 4); d.air(33, 38, 62, 13); d.rock(12, 49, 4, 2); d.rock(18, 47, 4, 4); d.flag(62, 51, sig('gap')); d.plate('off', 82.4, 51)
      d.air(86, 51, 9, 18); d.rock(86, 54, 1, 1); d.lever('heart', 86.5, 54); d.beam('lava', 86, 57, 9, 1, 'right'); d.beam('mid', 86, 53, 9, 1, 'left')
      // Khói dâng: đường dưới đáy, rồi leo tháp.
      d.air(95, 60, 32, 9); d.rock(97, 67, 2, 2); d.plate('t1', 102, 69); d.plate('t2', 107, 69); d.door('doorT', 111, 69, 9); d.plate('inner', 123, 69); d.ladder(117, 51, 18); d.door('cap', 117, 54, 1)
      d.air(97, 38, 30, 13); d.flag(112, 51); d.pool('W', 106, 51, 2); d.ladder(100, 33, 18); perch(d, 121, 51, 1)
      d.air(97, 20, 30, 13); d.plate('c1', 104, 33); d.plate('c3', 113, 33); d.plate('c2', 122, 33); d.beam('laser1', 108, 20, 1, 13, 'down'); d.beam('laser2', 118, 20, 1, 13, 'down'); d.ladder(125, 15, 18); d.door('top', 125, 18, 1)
      // Vòng về miệng núi.
      d.air(65, 3, 62, 12); d.air(86, 15, 9, 3); slabs(d, 'rim', 86, 15, 4); d.ladder(94, 15, 3); d.door('doorY', 80, 15, 12); d.exits(15, 69, 72, 75); d.rock(104, 13, 4, 2); d.rock(110, 11, 3, 1)
      d.gem('fire', [24, 30.4], [14, 47.6]); d.gem('water', [45, 30.4], [107, 48.4]); d.gem('acid', [69.5, 30.4], [111.5, 9.6]); d.gem('team', [125.5, 45.6])
    }),
    coop2: { rope: 4.5, marks: { heart: '♥' }, signals: VOLCANO(['$a', '$b']) }, coop3: { rope: 3.5, marks: { heart: '♥' }, signals: VOLCANO(['$a', '$b', '$c']) },
    hint2: ['Mỗi người lội hồ của mình. Nút sau hồ mở cửa ở lối của bạn. Cùng đứng tới nút cuối lối.', 'Xuống bàn thờ, dây buộc hai người lại. Một người ghì ở mép vực, bạn treo xuống chạm trái tim.', 'Khói dâng! Nhảy xuống vực, chạy sang phải.', 'Một người giữ nút trước cửa, bạn vào giẫm nút trong: cửa và nắp thang mở hẳn. Leo lên.', 'Hai nút trên cao cùng lúc, rồi chạy vòng về miệng núi.'],
    hint3: ['Ba lối nối vòng: {a} mở cho {b}, {b} mở cho {c}, {c} mở cho {a}. Cùng đứng tới nút cuối lối.', 'Xuống bàn thờ, dây buộc cả đội. {a} giữ nút tắt tia, {b} ghì ở mép vực, {c} treo xuống chạm trái tim.', 'Khói dâng! Nhảy xuống vực, chạy sang phải.', 'Hai người giữ hai nút trước cửa, người thứ ba vào giẫm nút trong: cửa và nắp thang mở hẳn. Leo lên.', 'Ba nút trên cao cùng lúc, rồi chạy vòng về miệng núi.'],
  },
} satisfies Record<string, Sketch>
