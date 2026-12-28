import * as C from './constants.ts'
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
  crates: CrateState[]
  players: PlayerState[]
  carry(p: PlayerState, dx: number, dy: number): void
}
const bare = new WeakMap<LevelMap, World>()
/** Chỉ địa hình, không có cơ chế nào. */
export function STATIC(map: LevelMap): World {
  let w = bare.get(map)
  if (!w) bare.set(map, (w = { map, over: new Map(), movers: [], crates: [], players: [], carry: () => {} }))
  return w
}

/** Hai bên và phía trên bản đồ là tường; bên dưới là vực. */
export const tileAt = (map: LevelMap, x: number, y: number): string => map.tiles[y]?.[x] ?? (y >= map.tiles.length ? '.' : '#')
const cellKey = (x: number, y: number) => y * 1024 + x
export const cell = (w: World, x: number, y: number): string => (w.over.size ? w.over.get(cellKey(x, y)) : undefined) ?? tileAt(w.map, x, y)

export function createPuzzle(map: LevelMap): Pick<GameState, 'held' | 'levers' | 'signals' | 'barriers' | 'movers' | 'crates'> {
  const pick = <T>(list: [string, unknown][], fn: () => T) => Object.fromEntries(list.map(([id]) => [id, fn()])) as Record<string, T>
  const sensors = Object.entries(map.sensors), barriers = Object.entries(map.barriers)
  return {
    held: pick(sensors.filter(([, s]) => s.kind === 'plate'), () => []),
    levers: pick(sensors.filter(([, s]) => s.kind === 'lever'), () => false),
    signals: Object.fromEntries(map.signals.map((s) => [s.id, { on: false, t: 0 }])),
    barriers: pick(barriers.filter(([, b]) => b.kind !== 'mover'), () => 0),
    movers: pick(barriers.filter(([, b]) => b.kind === 'mover'), () => ({ at: 0, dir: 1 as const, wait: C.MOVER_WAIT })),
    crates: map.crates.map((c) => ({ x: c.x, y: c.y, vy: 0, lost: 0 })),
  }
}

export function evaluate(e: Expr, map: LevelMap, s: GameState): boolean {
  if ('all' in e) return e.all.every((x) => evaluate(x, map, s))
  if ('any' in e) return e.any.some((x) => evaluate(x, map, s))
  if ('held' in e) { const by = s.held[e.held] ?? []; return e.by ? by.includes(e.by) : by.length > 0 }
  if ('lever' in e) return s.levers[e.lever] ?? false
  if ('signal' in e) return s.signals[e.signal]?.on ?? false
  return map.gems.every((g, i) => s.gems[i] || g.role === 'team' || !(e.collected === 'all' ? s.players.some((p) => p.role === g.role) : g.role === e.collected))
}

/** Các cảm biến có trong một điều kiện, kể cả gián tiếp qua tín hiệu khác. */
export function sensorsOf(e: Expr, map: LevelMap): { id: string; by?: string }[] {
  if ('all' in e) return e.all.flatMap((x) => sensorsOf(x, map))
  if ('any' in e) return e.any.flatMap((x) => sensorsOf(x, map))
  if ('held' in e) return [{ id: e.held, by: e.by }]
  if ('lever' in e) return [{ id: e.lever }]
  if ('signal' in e) return map.signals.filter((s) => s.id === e.signal).flatMap((s) => sensorsOf(s.when, map))
  return []
}

export function moverPos(b: Extract<Barrier, { kind: 'mover' }>, at: number): { x: number; y: number } {
  return at <= 0 ? { x: b.x, y: b.y } : at >= 1 ? { ...b.to } : { x: b.x + (b.to.x - b.x) * at, y: b.y + (b.to.y - b.y) * at }
}

const overlapsBox = (p: PlayerState, x0: number, y0: number, x1: number, y1: number) =>
  p.x + HALF > x0 + EPS && p.x - HALF < x1 - EPS && p.y > y0 + EPS && p.y - C.BODY_H < y1 - EPS

function readSensors(map: LevelMap, s: GameState, events: GameEvent[]): void {
  for (const [id, q] of Object.entries(map.sensors)) {
    if (q.kind === 'plate') {
      const by: string[] = s.players.filter((p) => p.grounded && Math.abs(p.x - q.x) < C.PLATE_REACH && Math.abs(p.y - q.y) < 0.1).map((p) => p.role)
      if (q.crates && s.crates.some((c) => !c.lost && Math.abs(c.x - q.x) < C.PLATE_REACH && Math.abs(c.y - q.y) < 0.1)) by.push('crate')
      if (by.length > 0 !== s.held[id]!.length > 0) events.push({ type: 'sensor', id, on: by.length > 0 })
      s.held[id] = by
    } else if (!s.levers[id] && s.players.some((p) => Math.abs(p.x - q.x) < C.LEVER_REACH && p.y > q.y - 0.8 && p.y - C.BODY_H < q.y)) {
      s.levers[id] = true
      events.push({ type: 'sensor', id, on: true })
    }
  }
}

function runSignals(map: LevelMap, s: GameState, events: GameEvent[]): void {
  for (const rule of map.signals) {
    const st = s.signals[rule.id]!, was = st.on, now = evaluate(rule.when, map, s)
    if (rule.mode === 'timer') { st.t = now ? Math.round((rule.seconds ?? 0) * C.TICK_RATE) : Math.max(0, st.t - 1); st.on = st.t > 0 }
    else {
      st.t = now ? st.t + 1 : 0
      const ready = now && st.t >= Math.round((rule.holdSeconds ?? 0) * C.TICK_RATE)
      st.on = rule.mode === 'latch' ? st.on || ready : ready
    }
    if (st.on !== was) events.push({ type: 'signal', id: rule.id, on: st.on })
  }
  if (map.escape) {
    if (s.escape > 0) s.escape--
    else if (s.escape < 0 && evaluate(map.escape.when, map, s)) { s.escape = Math.round(map.escape.seconds * C.TICK_RATE); events.push({ type: 'escape' }) }
  }
}

function buildWorld(map: LevelMap, s: GameState, carry: World['carry']): World {
  const over = new Map<number, string>()
  for (const [id, b] of Object.entries(map.barriers)) {
    if (b.kind === 'mover') continue
    const on = s.barriers[id]! >= 0.5
    if (b.kind === 'door' ? on : !on) continue
    for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) over.set(cellKey(x, y), '#')
  }
  return { map, over, movers: [], crates: s.crates, players: s.players, carry }
}

/** Đẩy hộp theo phương ngang; người đứng trên hộp đi theo. */
export function moveCrate(w: World, c: CrateState, dx: number, pusher?: PlayerState): void {
  const spot = w.map.crates[w.crates.indexOf(c)]
  let nx = Math.min(spot?.max ?? Infinity, Math.max(spot?.min ?? -Infinity, c.x + dx))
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
      for (let x = Math.floor(c.x - 0.5 + EPS); x <= Math.floor(c.x + 0.5 - EPS); x++) if (cell(w, x, j) === '#') ny = Math.min(ny, j)
    for (const o of w.crates) if (o !== c && !o.lost && Math.abs(o.x - c.x) < 1 - EPS && o.y - 1 >= c.y - EPS) ny = Math.min(ny, o.y - 1)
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
  if (!Object.keys(map.sensors).length && !Object.keys(map.barriers).length && !map.crates.length && !map.signals.length) return STATIC(map)
  readSensors(map, s, events)
  runSignals(map, s, events)

  const list = Object.entries(map.barriers)
  let changed = false
  for (const [id, b] of list) {
    if (b.kind === 'mover') continue
    const was = s.barriers[id]!, on = s.signals[id]?.on ?? false
    let now = Math.min(1, Math.max(0, was + (on ? 1 : -1) / C.DOOR_TICKS))
    // Cửa không nghiền: còn người hoặc hộp ở giữa thì chờ.
    if (b.kind === 'door' && was >= 0.5 && now < 0.5 && (s.players.some((p) => overlapsBox(p, b.x, b.y, b.x + b.w, b.y + b.h))
      || s.crates.some((c) => !c.lost && c.x + 0.5 > b.x + EPS && c.x - 0.5 < b.x + b.w - EPS && c.y > b.y + EPS && c.y - 1 < b.y + b.h - EPS))) now = was
    if (was >= 0.5 !== now >= 0.5) changed = true
    s.barriers[id] = now
  }
  const w: World = buildWorld(map, s, (p, dx, dy) => carry(w, p, dx, dy))
  if (changed) for (const p of s.players) unstick(w, p)

  for (const [id, b] of list) {
    if (b.kind !== 'mover') continue
    const m = s.movers[id]!, from = moverPos(b, m.at), stepSize = ((b.speed ?? C.MOVER_SPEED) * C.DT) / Math.hypot(b.to.x - b.x, b.to.y - b.y)
    const riders = s.players.filter((p) => p.grounded && Math.abs(p.y - from.y) < EPS && p.x + HALF > from.x + EPS && p.x - HALF < from.x + b.w - EPS)
    const rule = s.signals[id], powered = rule?.on ?? false
    if (b.loop) {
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
    if (dx || dy) for (const p of riders) w.carry(p, dx, dy)
    w.movers.push({ ...to, w: b.w, dy })
  }
  dropCrates(w)
  return w
}
