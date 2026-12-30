import * as C from './constants.ts'
import { cos, hypot, sin } from './math.ts'
import { isLit, layCabins, setToys, stepToys } from './toys.ts'
import type { Barrier, CrateState, Expr, GameEvent, GameState, LevelMap, PlayerState, Role } from './types.ts'

/**
 * Toàn bộ cơ chế puzzle: cảm biến → tín hiệu → cửa, cầu, nền di chuyển → hộp.
 * Mọi thứ thay đổi được đều nằm trong GameState nên tự được reset và đồng bộ cùng màn.
 */
export const HAZARD: Record<string, Role> = { F: 'fire', W: 'water', A: 'acid' }
const HALF = C.BODY_W / 2
const EPS = 1e-6

/** Bản đồ tại một nhịp: địa hình tĩnh cộng với cửa đóng, cầu bật, nền di chuyển và hộp. */
export interface World {
  map: LevelMap
  over: Map<number, string>
  movers: { x: number; y: number; w: number; dy: number }[]
  /** Cầu bập bênh: mặt cầu tại x là y + (x - px) * slope. */
  planks: { x: number; w: number; px: number; y: number; slope: number; /** Độ dốc ở nhịp trước. */ was: number }[]
  crates: CrateState[]
  players: PlayerState[]
  stack: boolean
  carry(p: PlayerState, dx: number, dy: number): void
  /** Thế giới lật ngược, dành cho người đang đi trên trần: số hàng của bản đồ. */
  flip?: number
}
const bare = new WeakMap<LevelMap, World>()
/** Chỉ địa hình, không có cơ chế nào. */
export function STATIC(map: LevelMap): World {
  let w = bare.get(map)
  if (!w) bare.set(map, (w = { map, over: new Map(), movers: [], planks: [], crates: [], players: [], stack: false, carry: () => {} }))
  return w
}

/** Hai bên và phía trên bản đồ là tường; bên dưới là vực. */
export const tileAt = (map: LevelMap, x: number, y: number): string => map.tiles[y]?.[x] ?? (y >= map.tiles.length ? '.' : '#')
const cellKey = (x: number, y: number) => y * 1024 + x
export const cell = (w: World, x: number, y: number): string => w.flip ? upright(w, x, w.flip - 1 - y) : upright(w, x, y)
const upright = (w: World, x: number, y: number): string => (w.over.size ? w.over.get(cellKey(x, y)) : undefined) ?? tileAt(w.map, x, y)

export function createPuzzle(map: LevelMap): Pick<GameState, 'held' | 'levers' | 'signals' | 'barriers' | 'movers' | 'crates'> {
  const pick = <T>(list: [string, unknown][], fn: () => T) => Object.fromEntries(list.map(([id]) => [id, fn()])) as Record<string, T>
  const sensors = Object.entries(map.sensors), barriers = Object.entries(map.barriers)
  return {
    held: pick(sensors.filter(([, s]) => s.kind !== 'lever' || s.flip), () => []),
    levers: pick(sensors.filter(([, s]) => s.kind === 'lever'), () => false),
    signals: Object.fromEntries(map.signals.map((s) => [s.id, { on: false, t: 0 }])),
    barriers: Object.fromEntries(barriers.filter(([, b]) => b.kind === 'door' || b.kind === 'bridge').map(([id, b]) => [id, ('ready' in b && b.ready) || (b.kind === 'bridge' && b.crumble) ? 1 : 0])),
    movers: {
      ...pick(barriers.filter(([, b]) => b.kind === 'mover'), () => ({ at: 0, dir: 1 as const, wait: C.MOVER_WAIT })), ...tilts(barriers),
      ...pick(barriers.filter(([, b]) => b.kind === 'bridge' && b.crumble), () => ({ at: 0, dir: 1 as const, wait: 0 })),
      ...Object.fromEntries(barriers.flatMap(([id, b]) => (b.kind === 'ring' && b.loose ? [[id, { at: 0, dir: 1 as const, wait: 0 }]] : b.kind === 'mover' && b.swing ? [[id, { at: b.swing.lo, dir: 1 as const, wait: 0 }]] : []))), ...setToys(map),
    },
    crates: map.crates.map((c) => ({ x: c.x, y: c.y, vy: 0, lost: 0 })),
  }
}

export function evaluate(e: Expr, map: LevelMap, s: GameState): boolean {
  if ('all' in e) return e.all.every((x) => evaluate(x, map, s))
  if ('any' in e) return e.any.some((x) => evaluate(x, map, s))
  if ('held' in e) { const by = s.held[e.held] ?? []; return e.by ? by.includes(e.by) : by.length > 0 }
  if ('lever' in e) return s.levers[e.lever] ?? false
  if ('not' in e) return !evaluate(e.not, map, s)
  if ('clock' in e) { const T = Math.round(e.clock * C.TICK_RATE), t = s.time - Math.round((e.from ?? 0) * C.TICK_RATE); return ((t % T) + T) % T < e.on * C.TICK_RATE }
  if ('aboard' in e) return aboard(map, s, e.aboard) >= (e.min ?? 1)
  if ('flag' in e) return s.flag >= e.flag
  if ('balanced' in e) { const pans = pansOf(map, e.balanced), n = pans.map(([id]) => load(map, s, id)); return n.every((v) => v > 0 && v === n[0]) && pans.every(([id]) => Math.abs(s.movers[id]!.at - 0.5) < 0.04) }
  if ('signal' in e) return s.signals[e.signal]?.on ?? false
  return map.gems.every((g, i) => s.gems[i] || g.role === 'team' || !(e.collected === 'all' ? s.players.some((p) => p.role === g.role) : g.role === e.collected))
}

type Mover = Extract<Barrier, { kind: 'mover' }>
const pansOf = (map: LevelMap, scale: string) => Object.entries(map.barriers).filter((e): e is [string, Mover] => e[1].kind === 'mover' && e[1].scale === scale)
/** Sức nặng trên một đĩa cân: người, hộp và quả cân đặt sẵn. */
const load = (map: LevelMap, s: GameState, id: string) => aboard(map, s, id) + ((map.barriers[id] as Mover).weight ?? 0)
/** Đĩa cân và cầu bập bênh bắt đầu ở thế ngang. */
function tilts(list: [string, Barrier][]) {
  return Object.fromEntries(list.filter(([, b]) => b.kind === 'seesaw' || (b.kind === 'mover' && b.scale)).map(([id]) => [id, { at: 0.5, dir: 1 as const, wait: 0 }]))
}
export const plankOf = (b: Extract<Barrier, { kind: 'seesaw' }>, at: number) => ({ x: b.x, w: b.w, px: b.x + b.w / 2, y: b.y, slope: ((at - 0.5) * 2 * b.drop) / (b.w / 2) })
export const plankY = (k: { px: number; y: number; slope: number }, x: number) => k.y + (x - k.px) * k.slope

/** Các cảm biến có trong một điều kiện, kể cả gián tiếp qua tín hiệu khác. */
export function sensorsOf(e: Expr, map: LevelMap): { id: string; by?: string }[] {
  if ('all' in e) return e.all.flatMap((x) => sensorsOf(x, map))
  if ('any' in e) return e.any.flatMap((x) => sensorsOf(x, map))
  if ('not' in e) return sensorsOf(e.not, map)
  if ('held' in e) return [{ id: e.held, by: e.by }]
  if ('lever' in e) return [{ id: e.lever }]
  if ('signal' in e) return map.signals.filter((s) => s.id === e.signal).flatMap((s) => sensorsOf(s.when, { ...map, signals: map.signals.filter((o) => o !== s) }))
  return []
}

export function moverPos(b: Extract<Barrier, { kind: 'mover' }>, at: number): { x: number; y: number } {
  if (b.orbit) { const { x, y, r, from } = b.orbit, k = at + from, a = 2 * Math.PI * (k - Math.round(k)); return { x: x + r * sin(a) - b.w / 2, y: y - r * cos(a) } }
  if (b.swing) { const { x, y, len, span } = b.swing, a = -span * cos(Math.PI * at); return { x: x + len * sin(a) - b.w / 2, y: y + len * cos(a) } }
  return at <= 0 ? { x: b.x, y: b.y } : at >= 1 ? { ...b.to } : { x: b.x + (b.to.x - b.x) * at, y: b.y + (b.to.y - b.y) * at }
}

const onDeck = (x: number, half: number, y: number, at: { x: number; y: number }, w: number) => Math.abs(y - at.y) < EPS && x + half > at.x + EPS && x - half < at.x + w - EPS
/** Số người và hộp đang ở trên một nền di chuyển. */
export function aboard(map: LevelMap, s: GameState, id: string): number {
  const b = map.barriers[id]
  if (b?.kind !== 'mover') return 0
  const at = moverPos(b, s.movers[id]!.at)
  return s.players.filter((p) => p.grounded && onDeck(p.x, HALF, p.y, at, b.w)).length + s.crates.filter((c) => !c.lost && onDeck(c.x, b.scale ? 0 : 0.5, c.y, at, b.w)).length
}

/** Chừa mép tia một chút cho công bằng với người chơi. */
const BEAM_EDGE = 0.3
const PLUG = 0.6
/** Phần đang nguy hiểm của một tia, hoặc null khi tia tắt. */
export function beamBox(map: LevelMap, s: GameState, id: string): { x: number; y: number; w: number; h: number } | null {
  const b = map.barriers[id]
  if (b?.kind !== 'beam' || s.signals[id]?.on) return null
  const down = b.dir === 'down', back = b.dir === 'left', long = down ? b.h : b.w
  let len = long
  const x0 = b.x + (down ? BEAM_EDGE : 0), x1 = b.x + b.w - (down ? BEAM_EDGE : 0), y0 = b.y + (down ? 0 : BEAM_EDGE), y1 = b.y + b.h - (down ? 0 : BEAM_EDGE)
  // Vật cản [từ, tới] theo trục của tia.
  const stop = (lo: number, hi: number) => { const d = down ? lo - b.y : back ? b.x + b.w - hi : lo - b.x; if (d < len && (down ? hi - b.y : back ? b.x + b.w - lo : hi - b.x) > 0) len = Math.max(0, d) }
  const box = (ax: number, ay: number, bx: number, by: number) => { if (bx > x0 && ax < x1 && by > y0 && ay < y1) stop(down ? ay : ax, down ? by : bx) }
  for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) if (tileAt(map, x, y) === '#') box(x, y, x + 1, y + 1)
  for (const [k, d] of Object.entries(map.barriers)) if (d.kind === 'door' && s.barriers[k]! < 0.5) box(d.x, d.y, d.x + d.w, d.y + d.h)
  for (const c of s.crates) if (!c.lost) box(c.x - 0.5, c.y - 1, c.x + 0.5, c.y)
  for (const p of s.players) if (p.role === b.element && !p.dead) box(p.x - (down ? HALF : 0.1), p.y - C.BODY_H, p.x + (down ? HALF : 0.1), p.y)
  // Người chịu được tia đứng sát gốc tia thì bịt hẳn, bạn đi qua được.
  if (b.element && len < PLUG && s.players.some((p) => p.role === b.element)) len = 0
  return down ? { x: x0, y: b.y, w: x1 - x0, h: len } : { x: back ? b.x + b.w - len : b.x, y: y0, w: len, h: y1 - y0 }
}

const overlapsBox = (p: PlayerState, x0: number, y0: number, x1: number, y1: number) =>
  p.x + HALF > x0 + EPS && p.x - HALF < x1 - EPS && p.y > y0 + EPS && p.y - C.BODY_H < y1 - EPS

const HEADING = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] } as const
/** Gương, mắt thần và cửa theo ô, dựng một lần cho mỗi bản đồ. */
const optics = new WeakMap<LevelMap, { mirrors: Map<number, string>; eyes: Map<number, string>; doors: Map<number, string>; lights: string[] }>()
function opticsOf(map: LevelMap) {
  let o = optics.get(map)
  if (o) return o
  const W = map.tiles[0]!.length
  optics.set(map, (o = { mirrors: new Map(), eyes: new Map(), doors: new Map(), lights: [] }))
  for (const [id, q] of Object.entries(map.sensors)) if (q.kind === 'eye') o.eyes.set((q.y - 1) * W + Math.floor(q.x), id)
  for (const [id, b] of Object.entries(map.barriers)) {
    if (b.kind === 'light') o.lights.push(id)
    if (b.kind === 'mirror') o.mirrors.set(b.y * W + b.x, id)
    if (b.kind === 'door') for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) o.doors.set(y * W + x, id)
  }
  return o
}
/** Đường đi của một tia sáng qua các gương, tính theo tâm ô; `eye` là mắt thần mà nó chiếu tới, nếu có. */
export function lightPath(map: LevelMap, s: GameState, id: string): { points: { x: number; y: number }[]; eye: string | null } {
  const src = map.barriers[id]
  if (src?.kind !== 'light') return { points: [], eye: null }
  const o = opticsOf(map), W = map.tiles[0]!.length, at = (x: number, y: number) => ({ x: x + 0.5, y: y + 0.5 }), points = [at(src.x, src.y)]
  let [dx, dy]: [number, number] = [...HEADING[src.dir]], { x, y } = src
  for (let n = 0; n < 400; n++) {
    x += dx; y += dy
    const cell = y * W + x, door = o.doors.get(cell)
    if (!map.tiles[y] || x < 0 || x >= W || map.tiles[y]![x] === '#' || (door !== undefined && s.barriers[door]! < 0.5) || s.crates.some((c) => !c.lost && Math.abs(c.x - x - 0.5) < 0.5 && y + 0.5 > c.y - 1 && y + 0.5 < c.y)) {
      points.push({ x: x + 0.5 - dx * 0.5, y: y + 0.5 - dy * 0.5 }); return { points, eye: null }
    }
    const eye = o.eyes.get(cell)
    if (eye !== undefined) { points.push(at(x, y)); return { points, eye } }
    const mid = o.mirrors.get(cell), m = mid === undefined ? undefined : map.barriers[mid]
    if (m?.kind !== 'mirror') continue
    const on = s.signals[mid!]?.on ?? false
    if (m.idle && !on) continue
    const slash = m.idle ? m.at === '/' : (m.at === '/') !== on
    ;[dx, dy] = slash ? [-dy, -dx] : [dy, dx]
    points.push(at(x, y))
  }
  return { points, eye: null }
}

function readSensors(map: LevelMap, s: GameState, events: GameEvent[]): void {
  const lit = new Set<string | null>()
  for (const id of opticsOf(map).lights) lit.add(lightPath(map, s, id).eye)
  for (const [id, q] of Object.entries(map.sensors)) {
    if (q.kind === 'eye') {
      const on = lit.has(id)
      if (on !== s.held[id]!.length > 0) events.push({ type: 'sensor', id, on })
      s.held[id] = on ? ['light'] : []
    } else if (q.kind === 'lever' && q.flip) {
      // Bước tới là gạt sang chiều kia; phải rời ra rồi quay lại mới gạt được lần nữa.
      const by = s.players.filter((p) => !p.dead && p.grounded && Math.abs(p.x - q.x) < C.LEVER_REACH && Math.abs(p.y - q.y) < 0.1).map((p) => p.role)
      if (by.length && !s.held[id]!.length) { s.levers[id] = !s.levers[id]; events.push({ type: 'sensor', id, on: true }) }
      if (by.length || !s.players.some((p) => Math.abs(p.x - q.x) < C.LEVER_REACH + 0.4 && Math.abs(p.y - q.y) < 3)) s.held[id] = by
    } else if (q.kind === 'plate') {
      const by: string[] = s.players.filter((p) => p.grounded && Math.abs(p.x - q.x) < C.PLATE_REACH && Math.abs((q.up ? p.y - C.BODY_H : p.y) - q.y) < 0.1 && !!q.up === p.up).map((p) => p.role)
      if (q.crates && s.balls.some((b) => !b.lost && Math.abs(b.x - q.x) < C.PLATE_REACH && Math.abs(b.y - q.y) < 0.15)) by.push('crate')
      if (q.crates && s.crates.some((c) => !c.lost && Math.abs(c.x - q.x) < C.PLATE_REACH && Math.abs(c.y - q.y) < 0.1)) by.push('crate')
      if (by.length > 0 !== s.held[id]!.length > 0) events.push({ type: 'sensor', id, on: by.length > 0 })
      s.held[id] = by
    } else if (q.kind === 'zone') {
      const by = s.players.filter((p) => !p.dead && overlapsBox(p, q.x, q.y, q.x + q.w!, q.y + q.h!)).map((p) => p.role as string)
      if (by.length > 0 !== s.held[id]!.length > 0) events.push({ type: 'sensor', id, on: by.length > 0 })
      s.held[id] = by
    } else if (!s.levers[id] && s.players.some((p) => Math.abs(p.x - q.x) < C.LEVER_REACH && p.y > q.y - 0.8 && p.y - C.BODY_H < q.y)) {
      s.levers[id] = true
      events.push({ type: 'sensor', id, on: true })
    }
  }
}

/** Số người đè lên một nhịp cầu, kể cả người đang đứng trên đầu bạn. */
function weightOn(s: GameState, b: { x: number; y: number; w: number }): number {
  const on = s.players.filter((p) => !p.dead && p.grounded && Math.abs(p.y - b.y) < EPS && p.x + HALF > b.x && p.x - HALF < b.x + b.w)
  for (const q of on) for (const p of s.players) if (!on.includes(p) && p.grounded && Math.abs(p.y - (q.y - C.BODY_H)) < 0.01 && Math.abs(p.x - q.x) < 0.7) on.push(p)
  return on.length + s.balls.filter((c) => !c.lost && Math.abs(c.y - b.y) < 0.05 && c.x > b.x && c.x < b.x + b.w).length * 2
}

function runSignals(map: LevelMap, s: GameState, events: GameEvent[]): void {
  for (const rule of map.signals) {
    const st = s.signals[rule.id]!, was = st.on, now = evaluate(rule.when, map, s)
    if (rule.mode === 'pulse') { st.t = !now ? Math.max(0, st.t - 1) : st.t > 1 ? st.t - 1 : st.t === 0 ? Math.round((rule.seconds ?? 0) * C.TICK_RATE) : -1; st.on = st.t > 0 }
    else if (rule.mode === 'timer') { st.t = now ? Math.round((rule.seconds ?? 0) * C.TICK_RATE) : Math.max(0, st.t - 1); st.on = st.t > 0 }
    else {
      st.t = now ? st.t + 1 : 0
      const ready = now && st.t >= Math.round((rule.holdSeconds ?? 0) * C.TICK_RATE)
      st.on = rule.mode === 'latch' ? st.on || ready : ready
    }
    if (st.on !== was) events.push({ type: 'signal', id: rule.id, on: st.on })
  }
  if (map.fog) {
    const haste = map.fog.lunge ? (s.time % 240 < 90 ? 1.7 : 0.58) : 1
    if (s.fog !== null) s.fog = map.fog.to > map.fog.from ? Math.min(map.fog.to, s.fog + map.fog.speed * haste * C.DT) : Math.max(map.fog.to, s.fog - map.fog.speed * haste * C.DT)
    else if (evaluate(map.fog.when, map, s)) { s.fog = map.fog.from; events.push({ type: 'fog' }) }
  }
  if (map.escape) {
    if (s.escape > 0) s.escape--
    else if (s.escape < 0 && evaluate(map.escape.when, map, s)) { s.escape = Math.round(map.escape.seconds * C.TICK_RATE); events.push({ type: 'escape' }) }
  }
}

function buildWorld(map: LevelMap, s: GameState, carry: World['carry']): World {
  const over = new Map<number, string>()
  for (const [id, b] of Object.entries(map.barriers)) {
    if (b.kind !== 'door' && b.kind !== 'bridge') continue
    const on = s.barriers[id]! >= 0.5
    if (b.kind === 'door' ? on : !on) continue
    for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) over.set(cellKey(x, y), '#')
  }
  layCabins(map, s, (x, y, c) => over.set(cellKey(x, y), c))
  return { map, over, movers: [], planks: [], crates: s.crates, players: s.players, stack: !!map.stack, carry }
}

/** Đẩy hộp theo phương ngang; người đứng trên hộp đi theo. */
export function moveCrate(w: World, c: CrateState, dx: number, pusher?: PlayerState): void {
  const spot = w.map.crates[w.crates.indexOf(c)], dir = Math.sign(dx)
  // Thùng nặng: đủ số người cùng áp vào một bên và đang giữ nút đi về phía thùng.
  if (spot?.heavy && pusher && w.players.filter((p) => !p.dead && p.grounded && p.vx * dir > 0.5 && (c.x - p.x) * dir > 0 && Math.abs(c.x - p.x) < 0.5 + HALF + 0.12 && Math.abs(p.y - c.y) < 0.4).length < spot.heavy) return
  let nx = Math.min(spot?.max ?? Infinity, Math.max(spot?.min ?? -Infinity, c.x + (pusher ? dx / (spot?.heavy ?? 1) : dx)))
  if ((nx - c.x) * dx <= 0) return
  const edge = Math.floor(dx > 0 ? nx + 0.5 - EPS : nx - 0.5 + EPS)
  for (let j = Math.floor(c.y - 1 + EPS); j <= Math.floor(c.y - EPS); j++) if (cell(w, edge, j) === '#') nx = dx > 0 ? edge - 0.5 : edge + 1.5
  if ((nx - c.x) * dx <= 0) return
  if (w.crates.some((o) => o !== c && !o.lost && Math.abs(o.x - nx) < 1 - EPS && Math.abs(o.y - c.y) < 1 - EPS)) return
  if (w.players.some((p) => p !== pusher && overlapsBox(p, nx - 0.5, c.y - 1, nx + 0.5, c.y))) return
  const moved = nx - c.x
  const riders = w.players.filter((p) => p !== pusher && p.grounded && Math.abs(p.y - (c.y - 1)) < EPS && Math.abs(p.x - c.x) < 0.5 + HALF)
  c.x = nx
  for (const p of riders) w.carry(p, moved, 0)
}

function dropCrates(w: World): void {
  w.crates.forEach((c, i) => {
    const home = w.map.crates[i]!
    if (c.lost) {
      const blocked = w.players.some((p) => overlapsBox(p, home.x - 0.5, home.y - 1, home.x + 0.5, home.y))
      if (c.lost > 1 || !blocked) c.lost--
      if (!c.lost) Object.assign(c, { x: home.x, y: home.y, vy: 0 })
      return
    }
    c.vy = Math.min(C.MAX_FALL, c.vy + C.GRAVITY * C.DT)
    let ny = c.y + c.vy * C.DT
    for (let j = Math.ceil(c.y - EPS); j <= Math.floor(ny + EPS); j++)
      for (let x = Math.floor(c.x - 0.5 + EPS); x <= Math.floor(c.x + 0.5 - EPS); x++) if (cell(w, x, j) === '#' || (cell(w, x, j) === 'H' && cell(w, x, j - 1) !== 'H')) ny = Math.min(ny, j)
    for (const o of w.crates) if (o !== c && !o.lost && Math.abs(o.x - c.x) < 1 - EPS && o.y - 1 >= c.y - EPS) ny = Math.min(ny, o.y - 1)
    for (const m of w.movers) if (c.x + 0.5 > m.x + EPS && c.x - 0.5 < m.x + m.w - EPS && m.y >= c.y - EPS - Math.max(0, -m.dy)) ny = Math.min(ny, m.y)
    if (w.players.some((p) => overlapsBox(p, c.x - 0.5, c.y - 1, c.x + 0.5, ny) && p.y > c.y + EPS)) ny = c.y
    if (ny < c.y + c.vy * C.DT) c.vy = 0
    c.y = ny
    const j = Math.floor(c.y - EPS)
    if ((HAZARD[cell(w, Math.floor(c.x), j)] && c.y > j + 0.8) || c.y - 1 > w.map.tiles.length) c.lost = C.CRATE_RETURN_TICKS
  })
}

export function stepPuzzle(
  map: LevelMap, s: GameState, events: GameEvent[],
  unstick: (w: World, p: PlayerState) => void, carry: (w: World, p: PlayerState, dx: number, dy: number) => void,
): World {
  // Bản đồ không có cơ chế nào thì khỏi dựng gì cả.
  if (!Object.keys(map.sensors).length && !Object.keys(map.barriers).length && !map.crates.length && !map.signals.length && !map.stack && !map.rope && !map.fog && !map.balls) return STATIC(map)
  readSensors(map, s, events)
  runSignals(map, s, events)

  const list = Object.entries(map.barriers)
  let changed = false
  for (const [id, b] of list) {
    if (b.kind !== 'door' && b.kind !== 'bridge') continue
    const was = s.barriers[id]!
    let on = s.signals[id]?.on ?? false
    if (b.kind === 'bridge' && b.crumble) {
      const m = s.movers[id]!
      if (m.wait) m.wait--
      else if (weightOn(s, b)) { if (!b.bear || weightOn(s, b) > b.bear) m.wait = (b.fake ? C.FAKE_HOLD : C.CRUMBLE_HOLD) + C.CRUMBLE_GONE }
      on = !m.wait || m.wait > C.CRUMBLE_GONE
    }
    if (b.lit) on = isLit(map, s, b.x, b.y, b.x + b.w, b.y + b.h) === (b.lit === 'light') && (!s.signals[id] || on)
    if (b.crack) on = was > 0
    let now = Math.min(1, Math.max(0, was + (on ? 1 : -1) / C.DOOR_TICKS))
    // Cửa không nghiền: còn người hoặc hộp ở giữa thì chờ.
    if (b.kind === 'door' && was >= 0.5 && now < 0.5 && (s.players.some((p) => overlapsBox(p, b.x, b.y, b.x + b.w, b.y + b.h))
      || s.crates.some((c) => !c.lost && c.x + 0.5 > b.x + EPS && c.x - 0.5 < b.x + b.w - EPS && c.y > b.y + EPS && c.y - 1 < b.y + b.h - EPS))) now = was
    if (was >= 0.5 !== now >= 0.5) changed = true
    s.barriers[id] = now
  }
  const w: World = buildWorld(map, s, (p, dx, dy) => carry(w, p, dx, dy))
  // Phòng vừa bắt đầu đi thì cả chỗ đó thành tường: ai lỡ chạm vào thì được đẩy ra ngoài.
  if (list.some(([id, b]) => b.kind === 'cabin' && s.movers[id]!.at > 0 && s.movers[id]!.at < (C.DT / b.seconds) * 1.5)) changed = true
  if (changed) for (const p of s.players) if (p.grip[0] !== '#') unstick(w, p)

  // Đích của các đĩa cân tính trước khi đĩa nào nhúc nhích.
  const aims: Record<string, number> = {}
  for (const [id, b] of list) if (b.kind === 'mover' && b.scale && !s.signals[b.scale + '.lock']?.on) {
    const all = pansOf(map, b.scale), mean = all.reduce((n, [k]) => n + load(map, s, k), 0) / all.length
    aims[id] = Math.min(1, Math.max(0, 0.5 + (load(map, s, id) - mean) * (all.length / 2)))
  }
  for (const [id, b] of list) {
    if (b.kind === 'ring' && b.loose) { const m = s.movers[id]!; if (m.wait) m.wait--; else if (s.players.some((p) => p.grip === id)) m.wait = C.RING_HOLD + C.CRUMBLE_GONE; continue }
    if (b.kind === 'ramp') { const slope = -b.rise / b.w; w.planks.push({ x: b.x, w: b.w, px: b.x, y: b.y, slope, was: slope }); continue }
    if (b.kind === 'seesaw') {
      const m = s.movers[id]!, was = plankOf(b, m.at), on = s.players.filter((p) => p.grounded && p.x > b.x && p.x < b.x + b.w && Math.abs(p.y - plankY(was, p.x)) < 0.05)
      const turn = on.reduce((n, p) => n + (p.x - was.px) / (b.w / 2), 0), lean = on.length ? Math.min(0.5, Math.max(-0.5, turn)) : m.wait ? m.dir * 0.5 : 0, aim = s.signals[id]?.on ? 0.5 : 0.5 + lean, rate = (on.length === 1 ? 3 : 1) * C.DT // đứng lệch nửa cánh là nghiêng hẳn; chỉ có một người thì đổ rất nhanh, nên một mình không qua được
      m.at = Math.abs(aim - m.at) <= rate ? aim : m.at + Math.sign(aim - m.at) * rate
      // Nhấc chân lên thì cầu vẫn đổ theo đà cũ thêm một lúc rồi mới cân lại, nên không nhảy cóc qua được.
      if (on.length) { m.dir = turn < 0 ? -1 : 1; m.wait = Math.abs(turn) > 0.05 ? 75 : 0 } else if (m.wait) m.wait--
      const now = plankOf(b, m.at)
      w.planks.push({ ...now, was: was.slope })
      for (const p of on) { const dy = plankY(now, p.x) - p.y; if (dy) w.carry(p, 0, dy) }
      // Mặt cầu đang lên gặp người ở trên không thì nâng luôn, không chui qua người.
      for (const p of s.players) if (!on.includes(p) && p.x > b.x && p.x < b.x + b.w && p.y <= plankY(was, p.x) + 0.05 && p.y > plankY(now, p.x)) { w.carry(p, 0, plankY(now, p.x) - p.y); p.vy = Math.min(p.vy, 0) }
      continue
    }
    if (b.kind !== 'mover') continue
    const m = s.movers[id]!, from = moverPos(b, m.at), stepSize = b.orbit ? C.DT / b.orbit.turn : b.swing ? C.DT / b.swing.seconds : ((b.speed ?? C.MOVER_SPEED) * C.DT) / hypot(b.to.x - b.x, b.to.y - b.y)
    const riders = s.players.filter((p) => p.grounded && Math.abs(p.y - from.y) < EPS && p.x + HALF > from.x + EPS && p.x - HALF < from.x + b.w - EPS)
    const rule = s.signals[id], powered = rule?.on ?? false
    if (b.scale) { const aim = aims[id] ?? m.at; m.at = Math.abs(aim - m.at) <= stepSize ? aim : m.at + Math.sign(aim - m.at) * stepSize }
    else if (b.orbit) { if (!rule || powered) { m.at += stepSize; if (m.at >= 1) m.at -= 1; else if (m.at < 0) m.at += 1 } }
    else if (b.swing) {
      const { lo, hi } = b.swing
      if (s.signals[id + '.hook']?.on) { m.at = Math.max(0, m.at - stepSize); m.dir = 1; m.wait = 0 }
      else if (m.at < lo) m.at += stepSize
      else if (m.wait > 0) m.wait--
      else { m.at = Math.min(hi, Math.max(lo, m.at + m.dir * stepSize)); if (m.at === lo || m.at === hi) { m.dir = m.at === hi ? -1 : 1; m.wait = C.SWING_WAIT } }
    } else if (b.loop) {
      // Không có luật nào điều khiển thì nền luôn chạy.
      if (!rule || powered) {
        if (m.wait > 0) m.wait--
        else { m.at = Math.min(1, Math.max(0, m.at + m.dir * stepSize)); if (m.at === 0 || m.at === 1) { m.dir = m.at ? -1 : 1; m.wait = C.MOVER_WAIT } }
      }
    } else {
      const up = powered || (s.signals[id + '.auto']?.on && riders.some((p) => p.x > from.x && p.x < from.x + b.w))
      m.at = Math.min(1, Math.max(0, m.at + (up ? stepSize : -stepSize)))
    }
    const to = moverPos(b, m.at), dx = to.x - from.x, dy = to.y - from.y
    if (dx || dy) {
      for (const p of riders) w.carry(p, dx, dy)
      // Hộp trên nền đi theo nền, trừ khi vướng.
      for (const c of s.crates) if (!c.lost && onDeck(c.x, 0.5, c.y, from, b.w)) {
        const on = s.players.filter((p) => p.grounded && Math.abs(p.y - (c.y - 1)) < EPS && Math.abs(p.x - c.x) < 0.5 + HALF)
        if (dx) moveCrate(w, c, dx)
        // Màn lớn và đĩa cân: hộp còn gác một phần lên đất thì đất giữ nó lại.
        const held = (b.scale || map.areas) && dy > 0 && [c.x - 0.5 + EPS, c.x + 0.5 - EPS].some((x) => cell(w, Math.floor(x), Math.floor(c.y + dy - EPS)) === '#')
        if (dy && !held && !s.players.some((p) => !on.includes(p) && overlapsBox(p, c.x - 0.5, c.y - 1 + dy, c.x + 0.5, c.y + dy))) { c.y += dy; for (const p of on) w.carry(p, 0, dy) }
      }
    }
    w.movers.push({ ...to, w: b.w, dy })
  }
  if (Object.keys(map.barriers).length || map.balls) stepToys(w, s, events)
  dropCrates(w)
  return w
}
