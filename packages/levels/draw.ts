import type { BallSpot, Barrier, CoopConfig, CrateSpot, Expr, LevelFile, LevelMap, Role, Sensor, Signal } from '@trio/game-core'
import { cos, ROLES, sin } from '@trio/game-core'

/**
 * Viết màn chơi bằng bản đồ chữ. Mỗi ô một ký tự:
 *   # đất, . trống, H thang, F W A hồ lửa, nước, axít
 *   1 2 3 chỗ xuất phát; 7 8 9 cửa ra của lửa, nước, axít; r b g vật phẩm của lửa, nước, axít; * vật phẩm chung
 * Mọi ký tự khác được giải nghĩa trong `at`. Cửa, cầu, tia chiếm cả vùng chữ giống nhau; cầu nằm ở hàng mặt đất.
 */
export type Mark =
  | { plate: string; crates?: boolean }
  | { lever: string }
  | { door: string }
  | { bridge: string; /** Thứ nằm dưới cầu. */ under?: '.' | 'F' | 'W' | 'A' }
  | { beam: string; dir: 'left' | 'right' | 'down'; element?: Role }
  | { crate: Omit<CrateSpot, 'x' | 'y'> }
  /** Cờ lưu thứ mấy, từ 0. */
  | { flag: number }
export interface Sketch {
  id: string; name: string; stack?: boolean; toss?: boolean; lantern?: number
  map: string
  at: Record<string, Mark>
  /** Nền di chuyển, và những tia chồng lên vật khác. */
  more?: Record<string, Barrier>
  /** Màn lớn: các khu [x, y, rộng, cao] và khung nhìn chung. */
  areas?: [number, number, number, number][]; view?: { w: number; h: number }
  fog?: LevelMap['fog']
  /** Bản đồ đã dựng sẵn bằng `paper` thay cho bản đồ chữ. */
  shared?: LevelFile['sharedMap']
  coop2: Omit<CoopConfig, 'slots'>; coop3: Omit<CoopConfig, 'slots'>
  /** Gợi ý lời giải cho đội 2 và 3 người. */
  hint2: string[]; hint3: string[]
}

export const held = (id: string, by?: string): Expr => (by ? { held: id, by } : { held: id })
export const lever = (id: string): Expr => ({ lever: id })
export const sig = (id: string): Expr => ({ signal: id })
export const all = (...e: Expr[]): Expr => ({ all: e })
export const any = (...e: Expr[]): Expr => ({ any: e })
export const not = (e: Expr): Expr => ({ not: e })
/** Bật khi điều kiện còn đúng. */
export const hold = (id: string, when: Expr, holdSeconds?: number): Signal => ({ id, mode: 'hold', when, ...(holdSeconds && { holdSeconds }) })
/** Bật rồi giữ luôn. */
export const latch = (id: string, when: Expr, holdSeconds?: number): Signal => ({ id, mode: 'latch', when, ...(holdSeconds && { holdSeconds }) })
/** Vừa nhấn là bật vài giây; muốn bật lại phải thả ra. */
export const pulse = (id: string, seconds: number, when: Expr): Signal => ({ id, mode: 'pulse', seconds, when })
export const flag = (n: number): Expr => ({ flag: n })
export const aboard = (id: string, min = 1): Expr => ({ aboard: id, min })
export const collected = (who: string): Expr => ({ collected: who })
/** Còn giữ thêm vài giây. */
export const timer = (id: string, seconds: number, when: Expr): Signal => ({ id, mode: 'timer', seconds, when })
/** Luôn bật trong chế độ này: cửa mở sẵn, cầu có sẵn, tia tắt hẳn. */
export const always = (id: string): Signal => ({ id, mode: 'hold', when: { all: [] } })

const ROLE: Record<string, Role> = { 7: 'fire', 8: 'water', 9: 'acid', r: 'fire', b: 'water', g: 'acid' }

/**
 * Dựng màn lớn bằng lệnh theo tọa độ ô. Ban đầu tất cả là đá, `air` khoét chỗ trống. Với vật đứng trên đất, `y` là mặt đất dưới chân.
 * Bản đồ được chia thành các khu bằng khung nhìn 32 × 18 ô; `areas` liệt kê [cột, hàng] của những khu có dùng.
 */
const at0 = (s: { x: number; y: number; len: number; span: number }, w: number) => ({ x: s.x - s.len * sin(s.span) - w / 2, y: s.y + s.len * cos(s.span) })
export function paper(cols: number, rows: number, areas: [number, number][], build: (d: Paper) => void): LevelFile['sharedMap'] {
  const W = cols * 32, H = rows * 18, grid = Array.from({ length: H }, () => new Array<string>(W).fill('#'))
  const map: LevelFile['sharedMap'] = { tiles: [], spawns: [], exits: [], gems: [], sensors: {}, barriers: {}, crates: [], flags: [], view: { w: 32, h: 18 }, areas: areas.map(([i, j]) => ({ x: i * 32, y: j * 18, w: 32, h: 18 })) }
  const fill = (c: string) => (x: number, y: number, w: number, h: number) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) grid[j]![i] = c }
  const d: Paper = {
    air: fill('.'), rock: fill('#'), pool: (kind, x, y, w) => fill(kind)(x, y, w, 1), ladder: (x, y, h) => fill('H')(x, y, 1, h),
    spawn: (y, ...xs) => { map.spawns = xs.map((x) => ({ x, y })) }, spawnAt: (...at) => { map.spawns = at.map(([x, y]) => ({ x, y })) }, exits: (y, ...xs) => { map.exits = ROLES.map((role, i) => ({ role, x: xs[i]!, y })) },
    gem: (role, ...at) => { for (const [x, y] of at) map.gems.push({ role, x, y }) }, flag: (x, y, when) => { map.flags!.push({ x, y, ...(when && { when }) }) },
    plate: (id, x, y, crates) => { map.sensors[id] = { kind: 'plate', x, y, ...(crates && { crates: true }) } }, lever: (id, x, y) => { map.sensors[id] = { kind: 'lever', x, y } },
    door: (id, x, y, h) => { map.barriers[id] = { kind: 'door', x, y: y - h, w: 1, h } }, bridge: (id, x, y, w, h = 1) => { map.barriers[id] = { kind: 'bridge', x, y, w, h } },
    beam: (id, x, y, w, h, dir, element) => { map.barriers[id] = { kind: 'beam', x, y, w, h, dir, ...(element && { element }) } },
    board: (id, x, y, mark) => { (map.boards ??= {})[id] = { x, y, ...(mark && { mark }) } },
    eye: (id, x, y) => { map.sensors[id] = { kind: 'eye', x: x + 0.5, y: y + 1 } }, flip: (id, x, y) => { map.sensors[id] = { kind: 'lever', x, y, flip: true } },
    crumble: (id, x, y, w) => { map.barriers[id] = { kind: 'bridge', x, y, w, h: 1, crumble: true } }, ramp: (id, x, y, w, rise) => { map.barriers[id] = { kind: 'ramp', x, y, w, rise } },
    swing: (id, s, w) => { map.barriers[id] = { kind: 'mover', w, ...at0(s, w), to: at0(s, w), swing: { lo: 0, hi: 1, ...s } } },
    fake: (id, x, y, w) => { for (let j = x; j < x + w; j++) grid[y]![j] = '.'; map.barriers[id] = { kind: 'bridge', x, y, w, h: 1, crumble: true, fake: true } },
    spring: (id, x, y, w, up, side) => { map.barriers[id] = { kind: 'spring', x, y, w, up, ...(side && { side }) } }, ice: (x, y, w) => { map.barriers[`ice${x}.${y}`] = { kind: 'ice', x, y, w } },
    ring: (id, x, y, loose) => { map.barriers[id] = { kind: 'ring', x, y, ...(loose && { loose }) } }, zone: (id, x, y, w, h) => { map.sensors[id] = { kind: 'zone', x, y: y - h, w, h } },
    wheel: (id, o, n, w) => { for (let i = 0; i < n; i++) map.barriers[id + i] = { kind: 'mover', x: o.x, y: o.y, w, to: { x: o.x, y: o.y }, orbit: { ...o, from: i / n } } },
    ball: (x, y, r, more) => { (map.balls ??= []).push({ x, y, r, ...more }) }, plateUp: (id, x, y) => { map.sensors[id] = { kind: 'plate', x, y, up: true } },
    add: (id, b) => { map.barriers[id] = b }, crate: (x, y, more) => { map.crates.push({ x, y, ...more }) },
  }
  build(d)
  map.tiles = grid.map((r) => r.join(''))
  return map
}
export interface Paper {
  air(x: number, y: number, w: number, h: number): void
  rock(x: number, y: number, w: number, h: number): void
  /** Hồ sâu một ô, mặt hồ ngang mặt đất `y`. */
  pool(kind: 'F' | 'W' | 'A', x: number, y: number, w: number): void
  ladder(x: number, y: number, h: number): void
  spawn(y: number, ...xs: number[]): void
  spawnAt(...at: [number, number][]): void
  /** Cửa ra của lửa, nước, axít. */
  exits(y: number, ...xs: number[]): void
  gem(role: Role | 'team', ...at: [number, number][]): void
  flag(x: number, y: number, when?: Expr): void
  /** Bảng chữ, tâm ở (x, y). */
  board(id: string, x: number, y: number, mark?: string): void
  /** Mắt thần trong ô (x, y). */
  eye(id: string, x: number, y: number): void
  /** Cần gạt qua gạt lại. */
  flip(id: string, x: number, y: number): void
  /** Nền biến mất sau khi giẫm. */
  crumble(id: string, x: number, y: number, w: number): void
  ramp(id: string, x: number, y: number, w: number, rise: number): void
  /** Ghế xích đu quanh trục (x, y). */
  swing(id: string, s: { x: number; y: number; len: number; span: number; seconds: number; lo?: number; hi?: number }, w: number): void
  plate(id: string, x: number, y: number, crates?: boolean): void
  lever(id: string, x: number, y: number): void
  /** Cửa cao `h`, chân cửa ở mặt đất `y`. */
  door(id: string, x: number, y: number, h: number): void
  bridge(id: string, x: number, y: number, w: number, h?: number): void
  beam(id: string, x: number, y: number, w: number, h: number, dir: 'left' | 'right' | 'down', element?: Role): void
  /** Sàn giả: trông như đất, giẫm vào là sập. */
  fake(id: string, x: number, y: number, w: number): void
  /** Bệ bật trên mặt đất `y`, hất lên `up` ô, bay ngang `side` ô mỗi giây. */
  spring(id: string, x: number, y: number, w: number, up: number, side?: number): void
  ice(x: number, y: number, w: number): void
  /** Vòng bám cho người đứng ở mặt đất `y` nhảy lên với tới, hoặc ở độ cao tùy ý. */
  ring(id: string, x: number, y: number, loose?: boolean): void
  /** Vùng vô hình rộng w, cao h, chân vùng ở mặt đất `y`. */
  zone(id: string, x: number, y: number, w: number, h: number): void
  /** Bánh xe quay quanh (x, y): `n` buồng rộng `w`, tên là `id` kèm số thứ tự. */
  wheel(id: string, o: { x: number; y: number; r: number; turn: number }, n: number, w: number): void
  /** Quả cầu bán kính `r`, đáy ở mặt đất `y`. */
  ball(x: number, y: number, r: number, more?: Omit<BallSpot, 'x' | 'y' | 'r'>): void
  /** Nút dưới trần, `y` là mặt trần. */
  plateUp(id: string, x: number, y: number): void
  add(id: string, b: Barrier): void
  crate(x: number, y: number, more?: Omit<CrateSpot, 'x' | 'y'>): void
}

export function draw(q: Sketch): LevelFile {
  if (q.shared) return { formatVersion: 2, id: q.id, name: q.name, sharedMap: { ...q.shared, ...(q.stack && { stack: true }), ...(q.toss && { toss: true }), ...(q.lantern && { lantern: q.lantern }), ...(q.fog && { fog: q.fog }) }, coop2: { slots: ['a', 'b'], ...q.coop2 }, coop3: { slots: ['a', 'b', 'c'], ...q.coop3 } }
  const rows = q.map.split('\n').map((r) => r.trim()).filter(Boolean)
  const spawns: { x: number; y: number }[] = [], exits: { role: Role; x: number; y: number }[] = [], gems: { role: Role | 'team'; x: number; y: number }[] = []
  const sensors: Record<string, Sensor> = {}, barriers: Record<string, Barrier> = {}, boxes: Record<string, { x: number; y: number; x1: number; y1: number }> = {}
  const tiles = rows.map((row, y) => [...row].map((c, x) => {
    if ('#.HFWA'.includes(c)) return c
    if ('123'.includes(c)) { spawns[Number(c) - 1] = { x: x + 0.5, y: y + 1 }; return '.' }
    if ('789'.includes(c)) { exits.push({ role: ROLE[c]!, x: x + 0.5, y: y + 1 }); return '.' }
    if ('rbg*'.includes(c)) { gems.push({ role: ROLE[c] ?? 'team', x: x + 0.5, y: y + 0.5 }); return '.' }
    const m = q.at[c]
    if (!m) throw new Error(`${q.id}: chưa giải nghĩa ký tự "${c}" ở hàng ${y}, cột ${x}`)
    const b = boxes[c] ??= { x, y, x1: x, y1: y }
    b.x = Math.min(b.x, x); b.y = Math.min(b.y, y); b.x1 = Math.max(b.x1, x); b.y1 = Math.max(b.y1, y)
    return 'bridge' in m ? m.under ?? '.' : '.'
  }).join(''))
  const crates: CrateSpot[] = [], flags: { x: number; y: number }[] = []
  for (const [c, m] of Object.entries(q.at)) {
    const b = boxes[c]
    if (!b) throw new Error(`${q.id}: ký tự "${c}" không có trên bản đồ`)
    const spot = { x: b.x + 0.5, y: b.y + 1 }, area = { x: b.x, y: b.y, w: b.x1 - b.x + 1, h: b.y1 - b.y + 1 }
    if ('plate' in m) sensors[m.plate] = { kind: 'plate', ...spot, ...(m.crates && { crates: true }) }
    else if ('lever' in m) sensors[m.lever] = { kind: 'lever', ...spot }
    else if ('door' in m) barriers[m.door] = { kind: 'door', ...area }
    else if ('bridge' in m) barriers[m.bridge] = { kind: 'bridge', ...area }
    else if ('beam' in m) barriers[m.beam] = { kind: 'beam', ...area, dir: m.dir, ...(m.element && { element: m.element }) }
    else if ('flag' in m) flags[m.flag] = spot
    else crates.push({ ...spot, ...m.crate })
  }
  return {
    formatVersion: 2, id: q.id, name: q.name,
    sharedMap: { tiles, spawns, exits, gems, sensors, barriers: { ...barriers, ...q.more }, crates, ...(q.stack && { stack: true }), ...(flags.length && { flags }), ...(q.areas && { areas: q.areas.map(([x, y, w, h]) => ({ x, y, w, h })) }), ...(q.view && { view: q.view }), ...(q.fog && { fog: q.fog }) },
    coop2: { slots: ['a', 'b'], ...q.coop2 }, coop3: { slots: ['a', 'b', 'c'], ...q.coop3 },
  }
}
