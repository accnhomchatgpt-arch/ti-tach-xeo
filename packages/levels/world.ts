import type { Barrier } from '@trio/game-core'
import { BIG } from './big.ts'
import { GRAND } from './grand.ts'
import { QUEST } from './quest.ts'
import { ROUND1 } from './rally1.ts'
import { ROUND2 } from './rally2.ts'
import { ROUND3 } from './rally3.ts'
import { ROUND4 } from './rally4.ts'
import { ROUND5 } from './rally5.ts'
import { TOYBOX1 } from './toybox1.ts'
import { TOYBOX2 } from './toybox2.ts'
import { TOYBOX3 } from './toybox3.ts'
import { TOYBOX4 } from './toybox4.ts'
import { TOYBOX5 } from './toybox5.ts'
import { all, always, any, draw, held, hold, latch, lever, not, sig, timer, type Sketch } from './draw.ts'

/** Hai mươi màn, khó dần. Mỗi màn một cách phối hợp riêng; bản đồ chung cho 2 và 3 người, chỉ khác luật. */
export const SKETCHES = {
  relay: {
    id: 'relay', name: 'Nhường Đường',
    map: `
############################
#.........C................#
#.........C.....r..........#
#.........C................#
#.7.8.9.k.C...f....h.....H.#
#########################H##
#..........D........B....H.#
#..........D..b.....B..g.H.#
#..........D........B....H.#
#123..a....D.e...c..B..z.H.#
############################`,
    at: { a: { plate: 'a' }, D: { door: 'door1' }, e: { plate: 'b' }, c: { plate: 'c' }, B: { door: 'door2' }, z: { plate: 'd' }, C: { door: 'door3' }, f: { plate: 'f' }, h: { plate: 'h' }, k: { plate: 'k' } },
    coop2: { signals: [hold('door1', any(held('a'), held('b'))), hold('door2', any(held('c'), held('d'))), hold('door3', any(held('f'), held('k')))] },
    coop3: { signals: [hold('door1', any(held('a'), held('b'))), hold('door2', any(all(held('b'), held('c')), held('d'))), hold('door3', any(all(held('f'), held('h')), held('k')))] },
    hint2: ['Một người giữ nút, người kia qua cửa.', 'Qua rồi thì giữ nút bên trong cho bạn sang.', 'Cứ thế luân phiên tới cửa cuối.'],
    hint3: ['Cửa đầu cần một người giữ nút.', 'Cửa sau cần hai người giữ cùng lúc cho người thứ ba qua.', 'Người qua trước giữ nút bên trong cho hai bạn.'],
  },
  pioneer: {
    id: 'pioneer', name: 'Người Mở Đường',
    map: `
############################
#..........................#
#...........g..............#
#.H................z.7.8.9.#
##H#####ZZZZZZZ#############
#.H........................#
#.H.............b..........#
#.H...y.................H..#
############YYYYYYY#####H###
#.......................H..#
#...........r...........H..#
#1.2.3............x.....H..#
########XXXXXXX#############`,
    at: { X: { bridge: 'bridge.fire', under: 'F' }, Y: { bridge: 'bridge.water', under: 'W' }, Z: { bridge: 'bridge.acid', under: 'A' }, x: { plate: 'plate.fire' }, y: { plate: 'plate.water' }, z: { plate: 'plate.acid' } },
    coop2: { signals: [hold('bridge.$a', held('plate.$a')), hold('bridge.$b', held('plate.$b')), always('bridge.$z')] },
    coop3: { signals: [hold('bridge.fire', held('plate.fire')), hold('bridge.water', held('plate.water')), hold('bridge.acid', held('plate.acid'))] },
    hint2: ['Ai lội được hồ thì qua trước.', 'Qua rồi đứng giữ nút: cầu hiện ra cho bạn.', 'Lên tầng, đổi người dẫn đường.'],
    hint3: ['Tách mở đường ở hồ lửa.', 'Tí mở đường ở hồ nước.', 'Xèo mở đường ở hồ axít.'],
  },
  shoulders: {
    id: 'shoulders', name: 'Kiệu Nhau', stack: true,
    map: `
############################
#..........................#
#..........................#
#..........................#
#.................*........#
#..............u....v......#
#.............#######H.....#
#.....r.......D......H.....#
#.......c...b.D..g...H7.8.9#
#......#####################
#......#####################
#1.2.3.#####################
############################`,
    at: { c: { crate: { min: 6.5, max: 8.5 } }, u: { plate: 'u' }, v: { plate: 'v' }, D: { door: 'door' } },
    coop2: { signals: [hold('door', held('u'))] },
    coop3: { signals: [hold('door', all(held('u'), held('v')))] },
    hint2: ['Nhảy lên đầu bạn rồi nhảy tiếp lên bậc đá.', 'Đẩy thùng xuống cho bạn làm bậc trèo.', 'Kiệu nhau lần nữa: người ở trên giữ nút, người dưới qua cửa.'],
    hint3: ['Nhảy lên đầu bạn rồi nhảy tiếp lên bậc đá.', 'Đẩy thùng xuống cho hai bạn làm bậc trèo.', 'Hai người lên cao giữ hai nút, người dưới qua cửa.'],
  },
  orchard: {
    id: 'orchard', name: 'Hái Quả', stack: true,
    map: `
##############################
#.....................########
#.....................########
#.....r...........g...########
#.....................########
#...........b.........########
#.....................########
#.....................G......#
#....###.........###..G......#
#1.2.###.3.......###..G.7.8.9#
##############################`,
    at: { G: { door: 'gate' } },
    coop2: { signals: [latch('gate', { collected: 'all' })] },
    coop3: { signals: [latch('gate', { collected: 'all' })] },
    hint2: ['Quả ở quá cao: phải có bạn làm bệ.', 'Quả màu nào thì đúng người đó mới hái được.', 'Đổi chỗ cho nhau: ai cũng phải một lần làm bệ.'],
    hint3: ['Quả ở quá cao: phải có bạn làm bệ.', 'Quả màu nào thì đúng người đó mới hái được.', 'Hái đủ ba quả thì cổng mở.'],
  },
  rescue: {
    id: 'rescue', name: 'Đủ Người Mới Chạy',
    map: `
############################
#..........................#
#..........r.b.g...........#
#.................7..8..9..#
#########.......############
#.......T.......############
#.......T.......############
#...3...T.......############
##########......############
#.......L.........R........#
#.......L.........R........#
#.1..a..Lm.......nR...e..2.#
############################`,
    at: { a: { plate: 'a' }, e: { plate: 'b' }, m: { plate: 'm' }, n: { plate: 'n' }, L: { door: 'doorL' }, R: { door: 'doorR' }, T: { door: 'doorT' } },
    more: { lift: { kind: 'mover', x: 11, y: 12, w: 4, to: { x: 11, y: 4 }, speed: 3.5 } },
    coop2: { signals: [hold('doorR', any(held('a'), held('b'))), hold('doorL', any(held('m'), held('n'), held('a'))), timer('lift', 3, { aboard: 'lift', min: 2 })] },
    coop3: { signals: [hold('doorR', any(held('a'), held('b'))), hold('doorT', held('b')), hold('doorL', any(all(held('m'), held('n')), held('a'))), timer('lift', 3, { aboard: 'lift', min: 3 })] },
    hint2: ['Người phòng trái giữ nút để mở phòng phải.', 'Người vừa ra giữ nút ở giữa để cứu bạn.', 'Thang máy chỉ chạy khi đủ hai người.'],
    hint3: ['Người phòng phải giữ nút: bạn ở phòng trên được ra.', 'Người phòng trái giữ nút: bạn ở phòng phải được ra.', 'Hai người ngoài giữ hai nút giữa để cứu người cuối.', 'Thang máy chỉ chạy khi đủ ba người.'],
  },
  heavy: {
    id: 'heavy', name: 'Thùng Nặng',
    map: `
##############################
#..........#.................#
#..........#.................#
#..........#.................#
#..........D.................#
#..........D......r..........#
#....g.....D..........b......#
#p123.u.c..D...q........7.8.9#
#############H####......######
#############H..........######
#############H..........######
##############################`,
    at: { p: { plate: 'p' }, u: { plate: 'u' }, q: { plate: 'q' }, D: { door: 'door' }, c: { crate: { min: 8.5, heavy: 2 } } },
    coop2: { signals: [latch('door', all(held('p'), held('u')))] },
    coop3: { signals: [hold('door', any(held('p'), held('q')))] },
    hint2: ['Hai nút cùng lúc thì cửa mở hẳn.', 'Thùng nặng: hai người đứng cùng bên, cùng đẩy.', 'Thùng rơi xuống hố thì đẩy tiếp sát bờ bên kia làm bậc.'],
    hint3: ['Một người giữ cửa.', 'Hai người cùng đẩy thùng qua cửa, rồi giữ cửa cho bạn thứ ba.', 'Đẩy thùng sát bờ bên kia làm bậc.'],
  },
  bells: {
    id: 'bells', name: 'Tiếng Chuông',
    map: `
############################
#........########..........#
#........G......#..........#
#...r....G......#.....b....#
#.d...H..G.7.8.9#...H...e..#
######H#############H#######
#.....H.............H......#
#.....H..........g..H......#
#.....H.............H......#
#.a...H.1.2.c.3.....H....k.#
############################`,
    at: { a: { plate: 'a' }, k: { plate: 'b' }, c: { plate: 'c' }, d: { plate: 'd' }, e: { plate: 'e' }, G: { door: 'gate' } },
    coop2: { marks: { a: '1', b: '2', d: '3', e: '4' }, signals: [timer('s1', 2.5, held('a')), timer('s2', 4, all(sig('s1'), held('b'))), timer('s3', 4, all(sig('s2'), held('d'))), latch('gate', all(sig('s3'), held('e')))] },
    coop3: { marks: { a: '1', b: '2', c: '3', d: '4', e: '5' }, signals: [timer('s1', 2, held('a')), timer('s2', 2, all(sig('s1'), held('b'))), timer('s3', 3.5, all(sig('s2'), held('c'))), timer('s4', 3.5, all(sig('s3'), held('d'))), latch('gate', all(sig('s4'), held('e')))] },
    hint2: ['Nhấn đúng thứ tự 1, 2, 3, 4.', 'Mỗi tiếng chỉ vang vài giây: đứng sẵn ở nút kế tiếp.', 'Người nhấn 1 chạy lên 3, người nhấn 2 chạy lên 4.'],
    hint3: ['Nhấn đúng thứ tự từ 1 tới 5.', 'Mỗi tiếng chỉ vang vài giây: đứng sẵn ở nút kế tiếp.', 'Nhấn 1 xong chạy lên 4, nhấn 2 xong chạy lên 5.'],
  },
  standin: {
    id: 'standin', name: 'Thế Chỗ',
    map: `
############################
#..........................#
#............b.............#
#..........................#
#..............k....c....H.#
#.......#################H##
#........................H.#
#.............g..........H.#
#........................H.#
#.s..p..123......r.7.8.9.H.#
###########BBBBBBB##########
###########.......##########`,
    at: { s: { plate: 's', crates: true }, p: { plate: 'p', crates: true }, k: { crate: { min: 2.5, max: 15.5 } }, c: { crate: { min: 5.5, max: 20.5 } }, B: { bridge: 'bridge' } },
    coop2: { signals: [hold('bridge', held('s'))] },
    coop3: { signals: [hold('bridge', all(held('s'), held('p')))] },
    hint2: ['Một người giữ nút, người kia qua cầu.', 'Lên thang, đẩy thùng dọc lối trên cho rơi về bờ trái.', 'Đẩy thùng đè lên nút thay người.'],
    hint3: ['Hai người giữ hai nút, người thứ ba qua cầu.', 'Đẩy cả hai thùng về bờ trái, thùng bên trái trước.', 'Mỗi thùng đè một nút thay người.'],
  },
  shield: {
    id: 'shield', name: 'Lá Chắn Sống',
    map: `
############################
#..........................#
#...........g..............#
#.9...7..8..............H..#
########################H###
#.......................H..#
#.............b.........H..#
#.......................H..#
###H########################
#..H.......................#
#..H.......r...............#
#..H.......................#
########################H###
#.......................H..#
#.......................H..#
#.1.2.3.................H..#
############################`,
    at: {},
    more: { 'beam.fire': { kind: 'beam', x: 1, y: 11, w: 26, h: 1, dir: 'right', element: 'fire' }, 'beam.water': { kind: 'beam', x: 1, y: 7, w: 26, h: 1, dir: 'left', element: 'water' }, 'beam.acid': { kind: 'beam', x: 1, y: 3, w: 26, h: 1, dir: 'right', element: 'acid' } },
    coop2: { signals: [always('beam.$z')] },
    coop3: { signals: [] },
    hint2: ['Tia màu nào thì nhân vật màu đó đứng chắn được.', 'Người chắn đi trước, bạn theo sát phía sau.', 'Người chắn đứng lại gần nguồn tia, để bạn leo thang trước.'],
    hint3: ['Tách chắn tia lửa, Tí chắn tia nước, Xèo chắn tia axít.', 'Người chắn đi trước, hai bạn theo sát phía sau.', 'Người chắn đứng lại gần nguồn tia, để các bạn leo thang trước.'],
  },
  sync: {
    id: 'sync', name: 'Song Hành',
    map: `
################################
#.......P......Q......R........#
#.......P......Q......R........#
#.......P..r...Q...b..R........#
#.1..t..P...c..Q..w...R........#
#############################H##
#.......X......Y......Z......H.#
#.......X......Y......Z......H.#
#.......X..g...Y......Z......H.#
#2.3.s..X......Y.i..u.Z7.8.9.H.#
################################`,
    at: { t: { plate: 't' }, s: { plate: 's' }, c: { plate: 'c' }, i: { plate: 'i' }, u: { plate: 'u' }, w: { plate: 'w' }, P: { door: 'top1' }, Q: { door: 'top2' }, R: { door: 'top3' }, X: { door: 'low1' }, Y: { door: 'low2' }, Z: { door: 'low3' } },
    coop2: { signals: [latch('top1', all(held('t'), held('s'))), latch('low1', all(held('t'), held('s'))), hold('low2', held('c')), hold('top2', held('i')), latch('top3', all(held('w'), held('u')), 1), latch('low3', all(held('w'), held('u')), 1)] },
    coop3: { signals: [latch('top1', all(held('t'), held('s'))), latch('low1', all(held('t'), held('s'))), hold('low2', held('c')), hold('top2', all(held('i'), held('u'))), latch('top3', all(held('w'), held('i'), held('u')), 1), latch('low3', all(held('w'), held('i'), held('u')), 1)] },
    hint2: ['Hai làn phải nhấn nút cùng lúc.', 'Người làn trên giữ nút mở cửa cho làn dưới, rồi ngược lại.', 'Cuối cùng cùng giữ hai nút một giây.'],
    hint3: ['Làn trên và làn dưới nhấn nút cùng lúc.', 'Làn trên giữ nút cho làn dưới qua, rồi hai bạn dưới cùng giữ nút cho làn trên.', 'Cuối cùng cả ba cùng giữ nút một giây.'],
  },
  ferry: {
    id: 'ferry', name: 'Chuyến Phà',
    map: `
################################
#..............................#
#..............................#
#..............................#
#..............................#
#..............................#
#..............................#
#.........r...b...g............#
#p.123................q.7.8.9..#
#######..............###########
#######..............###########
#######..............###########`,
    at: { p: { plate: 'p' }, q: { plate: 'q' } },
    more: { ferry: { kind: 'mover', x: 7, y: 9, w: 3, to: { x: 18, y: 9 }, speed: 3.5 }, laser1: { kind: 'beam', x: 12, y: 1, w: 1, h: 10, dir: 'down' }, laser2: { kind: 'beam', x: 16, y: 1, w: 1, h: 10, dir: 'down' } },
    coop2: { signals: [hold('ferry', any(held('p'), held('q'))), hold('laser1', { clock: 3, on: 1.6 }), always('laser2')] },
    coop3: { signals: [hold('ferry', any(held('p'), held('q'))), hold('laser1', { clock: 3, on: 1.6 }), hold('laser2', { clock: 3, on: 1.6, from: 1.5 })] },
    hint2: ['Giữ nút thì phà chạy tới, nhả nút thì phà lùi lại.', 'Người lái nhìn tia: tia tắt hãy cho phà qua.', 'Tới bờ bên kia thì đổi lái cho bạn.'],
    hint3: ['Giữ nút thì phà chạy tới, nhả nút thì phà lùi lại.', 'Có hai tia lệch nhịp: dừng phà ở giữa rồi mới qua tiếp.', 'Hai bạn qua trước, rồi lái phà đón người cuối.'],
  },
  inverse: {
    id: 'inverse', name: 'Cửa Ngược',
    map: `
############################
#..........G...............#
#..........G...............#
#.....r....G.....b.........#
#...z...v..G........7.8.9..#
##H#########################
#.H...B...............D....#
#.H...B.........g.....D....#
#.H...B.1.2.3..x...w..D....#
##H####################....#
#.H.......E................#
#.H.......E................#
#.H.......E..............o.#
############################`,
    at: { x: { plate: 'x' }, w: { plate: 'w' }, z: { plate: 'z' }, v: { plate: 'v' }, o: { lever: 'o' }, B: { door: 'back' }, D: { door: 'drop' }, E: { door: 'rescue' }, G: { door: 'gate' } },
    coop2: { signals: [hold('drop', held('x')), hold('back', not(held('x'))), hold('rescue', held('z')), hold('gate', all(lever('o'), not(held('z'))))] },
    coop3: { signals: [hold('drop', all(held('x'), held('w'))), hold('back', not(any(held('x'), held('w')))), hold('rescue', all(held('z'), held('v'))), hold('gate', all(lever('o'), not(any(held('z'), held('v')))))] },
    hint2: ['Giữ nút thì cửa phải mở nhưng cửa trái đóng.', 'Một người nhảy xuống hố gạt cần.', 'Người kia nhả nút, lên tầng trên giữ nút cứu bạn.', 'Cổng cuối chỉ mở khi không ai giữ nút.'],
    hint3: ['Hai người giữ hai nút thì cửa phải mở nhưng cửa trái đóng.', 'Người thứ ba nhảy xuống hố gạt cần.', 'Hai người nhả nút, lên tầng trên giữ hai nút cứu bạn.', 'Cổng cuối chỉ mở khi không ai giữ nút.'],
  },
  pulse: {
    id: 'pulse', name: 'Nhịp Đèn',
    map: `
##############################
#............................#
#............................#
#............b.......r.......#
#.7.8.9.o...............q....#
###########################H##
#..........................H.#
#..........................H.#
#.............g............H.#
#1.2.3..p..................H.#
##############################`,
    at: { p: { plate: 'p' }, q: { plate: 'q' }, o: { plate: 'o' } },
    more: Object.fromEntries([['low1', 12, 6], ['low2', 16, 6], ['low3', 20, 6], ['top1', 19, 1], ['top2', 15, 1], ['top3', 11, 1]].map(([id, x, y]) => [id, { kind: 'beam', x, y, w: 1, h: 4, dir: 'down' }])) as Record<string, Barrier>,
    coop2: { signals: ['low1', 'low2', 'low3', 'top1', 'top2', 'top3'].map((id, i) => hold(id, all(any(held('p'), held('o')), { clock: 3, on: 1, from: (i % 3) * 0.65 }))) },
    coop3: { signals: ['low1', 'low2', 'low3', 'top1', 'top2', 'top3'].map((id, i) => hold(id, all(i < 3 ? any(held('p'), held('q'), held('o')) : any(held('q'), held('o')), { clock: 3, on: 1, from: (i % 3) * 0.65 }))) },
    hint2: ['Tia chỉ chớp tắt khi có người giữ nút nhịp.', 'Khoảng tắt chạy như làn sóng: chạy theo nó.', 'Tới nút cuối thì giữ nhịp cho bạn.'],
    hint3: ['Tầng dưới và tầng trên có nút nhịp riêng.', 'Khoảng tắt chạy như làn sóng: chạy theo nó.', 'Tới nút cuối thì giữ nhịp cho hai bạn.'],
  },
  piggyback: {
    id: 'piggyback', name: 'Cõng Qua Hồ', stack: true,
    map: `
############################
#..........................#
#............r.............#
#..........................#
#....................7.8.9.#
##H######ZZZZZZZZZ##########
#.H........................#
#.H..........g.............#
#.H........................#
#.H........................#
#########YYYYYYYYY#######H##
#........................H.#
#............b...........H.#
#........................H.#
#1.2.3...................H.#
#########XXXXXXXXX##########
############################`,
    at: { X: { bridge: 'bridge.fire', under: 'F' }, Y: { bridge: 'bridge.water', under: 'W' }, Z: { bridge: 'bridge.acid', under: 'A' } },
    coop2: { signals: [always('bridge.$z')] },
    coop3: { signals: [] },
    hint2: ['Hồ quá rộng, không nhảy qua được.', 'Nhảy lên đầu bạn lội được hồ đó, để bạn cõng qua.', 'Người đang cõng thì không nhảy được.'],
    hint3: ['Tách cõng qua hồ lửa, Tí cõng qua hồ nước, Xèo cõng qua hồ axít.', 'Cõng từng người, hoặc chồng ba người qua một lượt.', 'Người đang cõng thì không nhảy được.'],
  },
  control: {
    id: 'control', name: 'Phòng Điều Khiển',
    map: `
################################
#...................#..........#
#...................#..........#
#...1.2.3..p..q..s..#..........#
##H##################..........#
#.H............................#
#.H............................#
#.H.......r...b...g............#
#.H............................#
#.H.....................l.7.8.9#
#######BBBBBBBBBBBBBB###########
#######..............###########
#######..............###########
#######..............###########`,
    at: { p: { plate: 'p' }, q: { plate: 'q' }, s: { plate: 's' }, l: { lever: 'l' }, B: { bridge: 'bridge' } },
    more: { step1: { kind: 'mover', x: 8, y: 16, w: 2, to: { x: 8, y: 10 }, speed: 5 }, step2: { kind: 'mover', x: 12, y: 16, w: 2, to: { x: 12, y: 10 }, speed: 5 }, step3: { kind: 'mover', x: 16, y: 16, w: 2, to: { x: 16, y: 10 }, speed: 5 } },
    coop2: { marks: { p: '1', q: '2', s: '3' }, signals: [timer('step1', 1.5, held('p')), timer('step2', 1.5, held('q')), timer('step3', 1.5, held('s')), latch('bridge', lever('l'))] },
    coop3: { marks: { p: '1+3', q: '1+2', s: '2+3' }, signals: [timer('step1', 1.5, all(held('p'), held('q'))), timer('step2', 1.5, all(held('q'), held('s'))), timer('step3', 1.5, all(held('p'), held('s'))), latch('bridge', lever('l'))] },
    hint2: ['Một người ở phòng trên, một người xuống bờ vực.', 'Mỗi nút nâng một bệ. Đổi nút đúng lúc bạn đứng vững.', 'Gạt cần bên kia để bắc cầu cho người điều khiển.'],
    hint3: ['Hai người ở phòng trên, một người xuống bờ vực.', 'Mỗi bệ cần hai nút cùng lúc: nhìn số trên nút.', 'Gạt cần bên kia để bắc cầu cho hai bạn.'],
  },
  balance: {
    id: 'balance', name: 'Đối Trọng',
    map: `
##############################
#............................#
#............................#
#........r...................#
#.7.8.9................c.k...#
###########.....##....#####H##
#................#.........H.#
#................#.........H.#
#................#.........H.#
#................D.........H.#
#..............b.D....g....H.#
#.1.2.3.p.q......D.........H.#
##############################`,
    at: { p: { plate: 'p' }, q: { plate: 'q' }, D: { door: 'door' }, c: { crate: { min: 19.5, max: 23.5 } }, k: { crate: { min: 20.5, max: 25.5 } } },
    more: { liftL: { kind: 'mover', x: 12, y: 12, w: 3, to: { x: 12, y: 5 }, speed: 3 }, liftR: { kind: 'mover', x: 19, y: 5, w: 3, to: { x: 19, y: 12 }, speed: 3 } },
    coop2: { signals: [hold('door', held('p')), hold('liftR', { aboard: 'liftR' }), hold('liftL', all({ aboard: 'liftR' }, { aboard: 'liftL' }))] },
    coop3: { signals: [hold('door', all(held('p'), held('q'))), hold('liftR', { aboard: 'liftR', min: 2 }), hold('liftL', all({ aboard: 'liftR', min: 2 }, { aboard: 'liftL' }))] },
    hint2: ['Giữ cửa cho bạn vòng ra sau, lên thang.', 'Đẩy thùng lên sàn bên phải: bên phải nặng thì bên trái được kéo lên.', 'Đứng lên sàn bên trái để đi lên.'],
    hint3: ['Hai người giữ cửa cho bạn thứ ba vòng ra sau.', 'Sàn bên phải cần đủ hai thùng mới hạ xuống.', 'Bên phải hạ thì sàn bên trái đưa hai bạn lên.'],
  },
  cover: {
    id: 'cover', name: 'Thùng Che Tia',
    map: `
################################
#...................X..........#
#...................X....r.....#
#...................X..........#
#..........b........X..........#
#........u..w..v....X..l.7.8.9.#
##H###################H#########
#.H.......S.....T.....H........#
#.H.......S.....T.....H........#
#.H.......S..g..T.....H........#
#.H1.2.3c.S.....T.....H........#
################################`,
    at: { u: { plate: 'u' }, w: { plate: 'w' }, v: { plate: 'v' }, l: { lever: 'l' }, X: { door: 'exit' }, S: { door: 'low1' }, T: { door: 'low2' }, c: { crate: { min: 8.5 } } },
    more: { laser: { kind: 'beam', x: 1, y: 10, w: 30, h: 1, dir: 'left' } },
    coop2: { signals: [hold('low1', held('u')), hold('low2', held('v')), latch('exit', lever('l'))] },
    coop3: { signals: [hold('low1', all(held('u'), held('w'))), hold('low2', all(held('w'), held('v'))), latch('exit', lever('l'))] },
    hint2: ['Núp sau thùng mà đẩy tới: tia không xuyên qua thùng.', 'Bạn ở tầng trên giữ nút mở từng cửa.', 'Qua khỏi thang thì leo lên, gạt cần cho bạn.'],
    hint3: ['Núp sau thùng mà đẩy tới: tia không xuyên qua thùng.', 'Mỗi cửa cần hai bạn tầng trên cùng giữ nút.', 'Qua khỏi thang thì leo lên, gạt cần cho hai bạn.'],
  },
  dash: {
    id: 'dash', name: 'Tiếp Sức',
    map: `
##############################
#..................Z.........#
#.............g....Z.........#
#....e...m.........Z.k..7.8.9#
##H###########################
#.H.....Y....................#
#.H.....Y......b.............#
#.H..d..Y..........n...c.....#
###########################H##
#...................X......H.#
#...............r...X......H.#
#1.2.3.l.a...o......X..i...H.#
##############################`,
    at: { l: { lever: 'l' }, a: { plate: 'a' }, o: { plate: 'a2' }, i: { plate: 'b' }, c: { plate: 'c' }, n: { plate: 'c2' }, d: { plate: 'd' }, e: { plate: 'e' }, m: { plate: 'e2' }, k: { plate: 'k' }, X: { door: 'door1' }, Y: { door: 'door2' }, Z: { door: 'door3' } },
    coop2: { signals: [timer('door1', 0.8, all(lever('l'), any(held('a'), held('b')))), timer('door2', 0.8, any(held('c'), held('d'))), timer('door3', 0.8, any(held('e'), held('k')))], escape: { when: lever('l'), seconds: 60 } },
    coop3: { signals: [timer('door1', 0.8, all(lever('l'), any(all(held('a'), held('a2')), held('b')))), timer('door2', 0.8, any(all(held('c'), held('c2')), held('d'))), timer('door3', 0.8, any(all(held('e'), held('e2')), held('k')))], escape: { when: lever('l'), seconds: 60 } },
    hint2: ['Gạt cần là đồng hồ chạy: 60 giây cho cả màn.', 'Cửa mở rất ngắn: đứng sẵn sát cửa trước khi bạn nhấn nút.', 'Qua rồi nhấn nút bên trong, bạn chạy tới.'],
    hint3: ['Gạt cần là đồng hồ chạy: 60 giây cho cả màn.', 'Hai người nhấn hai nút, người thứ ba đứng sẵn sát cửa.', 'Qua rồi giữ nút bên trong cho hai bạn chạy tới.'],
  },
  tower: {
    id: 'tower', name: 'Tháp Người', stack: true,
    map: `
##########################
#........................#
#........................#
#........................#
#........................#
#...............r.b.g....#
#........................#
#........................#
#............l.....7.8.9.#
#..........###############
#..........###############
#..........###############
#..........###############
#1.2.3.....###############
##########################`,
    at: { l: { lever: 'l' } },
    more: { step: { kind: 'mover', x: 7, y: 14, w: 3, to: { x: 7, y: 12 } }, lift: { kind: 'mover', x: 2, y: 14, w: 3, to: { x: 7, y: 9 }, speed: 4, loop: true } },
    coop2: { signals: [always('step'), hold('lift', lever('l'))], escape: { when: lever('l'), seconds: 20 } },
    coop3: { signals: [hold('lift', lever('l'))], escape: { when: lever('l'), seconds: 20 } },
    hint2: ['Một người đứng trên bệ, người kia nhảy lên đầu bạn rồi nhảy tiếp.', 'Gạt cần thì sàn nâng chạy, nhưng chỉ còn 20 giây.', 'Người ở dưới đón sàn nâng lên cửa.'],
    hint3: ['Chồng ba người thành tháp, người trên cùng nhảy lên bờ.', 'Gạt cần thì sàn nâng chạy, nhưng chỉ còn 20 giây.', 'Hai người ở dưới đón sàn nâng lên cửa.'],
  },
  ascent: {
    id: 'ascent', name: 'Thang Ba Nguyên Tố', stack: true,
    map: `
##############################
############.................#
############.................#
############.........7..8..9.#
############........##########
############........##########
############........##########
############........##########
############........##########
############........##########
#..........#........##########
#..........#........##########
#.k........#........##########
####.......D.................#
####.......D..........r.b.g..#
####1.2.3..D...........j.....#
##############################`,
    at: { k: { plate: 'k' }, j: { plate: 'j' }, D: { door: 'door' } },
    more: {
      lift: { kind: 'mover', x: 13, y: 16, w: 6, to: { x: 13, y: 4 }, speed: 1.3 },
      'beam.fire': { kind: 'beam', x: 12, y: 11, w: 8, h: 1, dir: 'right', element: 'fire' }, 'beam.water': { kind: 'beam', x: 12, y: 8, w: 8, h: 1, dir: 'left', element: 'water' }, 'beam.acid': { kind: 'beam', x: 12, y: 5, w: 8, h: 1, dir: 'right', element: 'acid' },
    },
    coop2: { signals: [hold('door', any(held('k'), held('j'))), timer('lift', 1.5, { aboard: 'lift', min: 2 }), always('beam.$z')] },
    coop3: { signals: [hold('door', any(held('k'), held('j'))), timer('lift', 1.5, { aboard: 'lift', min: 3 })] },
    hint2: ['Kiệu bạn lên bậc cao giữ nút mở cửa.', 'Đủ hai người thì thang mới chạy.', 'Trên đường đi, tia màu nào tới thì người màu đó đứng sát nguồn tia mà chắn.'],
    hint3: ['Kiệu một bạn lên bậc cao giữ nút mở cửa.', 'Đủ ba người thì thang mới chạy.', 'Tia lửa từ trái, tia nước từ phải, tia axít từ trái: đổi chỗ kịp để chắn cho nhau.'],
  },
  ...BIG,
  ...GRAND,
  ...QUEST,
  ...ROUND1,
  ...ROUND2,
  ...ROUND3,
  ...ROUND4,
  ...ROUND5,
  ...TOYBOX1,
  ...TOYBOX2,
  ...TOYBOX3,
  ...TOYBOX4,
  ...TOYBOX5,
} satisfies Record<string, Sketch>
export { draw }
