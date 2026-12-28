import type { Barrier, CoopConfig, CrateSpot, Expr, LevelFile, Role, Sensor, Signal } from '@trio/game-core'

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
export interface Sketch {
  id: string; name: string; stack?: boolean
  map: string
  at: Record<string, Mark>
  /** Nền di chuyển, và những tia chồng lên vật khác. */
  more?: Record<string, Barrier>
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
/** Còn giữ thêm vài giây. */
export const timer = (id: string, seconds: number, when: Expr): Signal => ({ id, mode: 'timer', seconds, when })
/** Luôn bật trong chế độ này: cửa mở sẵn, cầu có sẵn, tia tắt hẳn. */
export const always = (id: string): Signal => ({ id, mode: 'hold', when: { all: [] } })

const ROLE: Record<string, Role> = { 7: 'fire', 8: 'water', 9: 'acid', r: 'fire', b: 'water', g: 'acid' }

export function draw(q: Sketch): LevelFile {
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
  const crates: CrateSpot[] = []
  for (const [c, m] of Object.entries(q.at)) {
    const b = boxes[c]
    if (!b) throw new Error(`${q.id}: ký tự "${c}" không có trên bản đồ`)
    const spot = { x: b.x + 0.5, y: b.y + 1 }, area = { x: b.x, y: b.y, w: b.x1 - b.x + 1, h: b.y1 - b.y + 1 }
    if ('plate' in m) sensors[m.plate] = { kind: 'plate', ...spot, ...(m.crates && { crates: true }) }
    else if ('lever' in m) sensors[m.lever] = { kind: 'lever', ...spot }
    else if ('door' in m) barriers[m.door] = { kind: 'door', ...area }
    else if ('bridge' in m) barriers[m.bridge] = { kind: 'bridge', ...area }
    else if ('beam' in m) barriers[m.beam] = { kind: 'beam', ...area, dir: m.dir, ...(m.element && { element: m.element }) }
    else crates.push({ ...spot, ...m.crate })
  }
  return {
    formatVersion: 2, id: q.id, name: q.name,
    sharedMap: { tiles, spawns, exits, gems, sensors, barriers: { ...barriers, ...q.more }, crates, ...(q.stack && { stack: true }) },
    coop2: { slots: ['a', 'b'], ...q.coop2 }, coop3: { slots: ['a', 'b', 'c'], ...q.coop3 },
  }
}
