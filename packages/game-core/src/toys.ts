import * as C from './constants.ts'
import { cos, hypot, sin } from './math.ts'
import { cell, HAZARD, plankY, tileAt, type World } from './puzzle.ts'
import type { Barrier, BallState, GameEvent, GameState, LevelMap, PlayerState } from './types.ts'

/**
 * Các món đồ chơi vật lý của màn 85 trở đi: trọng lực ngược, gió, băng chuyền, bạt nhún, nam châm cẩu, móc đu, bể soda,
 * phòng biết đi, kim đồng hồ, bè chòng chành, quả cầu lăn. Màn nào không dùng thì không tốn gì và không đổi gì.
 * Chỗ vẽ và chỗ tính dùng chung các hàm ở đây nên hình luôn khớp với va chạm.
 */
type Pick1<B, K> = B extends { kind: infer Q } ? (K extends Q ? B : never) : never
export type Of<K extends Barrier['kind']> = Pick1<Barrier, K>
const HALF = C.BODY_W / 2
const EPS = 1e-6
const shelf = new WeakMap<LevelMap, Map<string, [string, Barrier][]>>()
/** Mọi vật cùng loại trong bản đồ, gom một lần. */
export function all<K extends Barrier['kind']>(map: LevelMap, kind: K): [string, Of<K>][] {
  let m = shelf.get(map)
  if (!m) { shelf.set(map, (m = new Map())); for (const e of Object.entries(map.barriers)) m.set(e[1].kind, [...(m.get(e[1].kind) ?? []), e]) }
  return (m.get(kind) ?? []) as [string, Of<K>][]
}
/** Không có luật cùng tên thì luôn chạy. */
export const live = (s: GameState, id: string) => s.signals[id]?.on ?? true
const mid = (p: PlayerState) => p.y - C.BODY_H / 2
const inside = (b: { x: number; y: number; w: number; h: number }, x: number, y: number) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h

// ---------- Lực lên người ----------
export const upside = (map: LevelMap, s: GameState, p: PlayerState) => all(map, 'gravity').some(([id, b]) => live(s, id) && inside(b, p.x, mid(p)))
/** Mặt soda tại chỗ người này, null nếu không ở trong bể. */
export function surface(map: LevelMap, s: GameState, x: number, y: number): number | null {
  for (const [id, b] of all(map, 'tank')) if (inside(b, x, y)) { const at = s.movers[id]!.at; if (at > 0) return b.y + b.h * (1 - at) }
  return null
}
export interface Push { /** Tốc độ bị cuốn theo phương ngang. */ dx: number; /** Tốc độ dọc mà gió đưa tới, null là không có gió nâng. */ lift: number | null; /** Mặt soda, khi thắt lưng đã chìm. */ sea: number | null }
export function pushOn(w: World, s: GameState, p: PlayerState): Push {
  const { map } = w, out: Push = { dx: 0, lift: null, sea: null }
  for (const [id, b] of all(map, 'wind')) if (live(s, id) && inside(b, p.x, mid(p))) { out.dx += b.vx ?? 0; if (b.vy) out.lift = b.vy }
  if (p.grounded) {
    for (const [id, b] of all(map, 'belt')) if (live(s, id) && Math.abs(p.y - b.y) < EPS && p.x > b.x && p.x < b.x + b.w) out.dx += b.speed
    for (const [id, b] of all(map, 'boat')) { const k = boatPlank(b, s, id); if (p.x > k.x && p.x < k.x + k.w && Math.abs(p.y - plankY(k, p.x)) < 0.06) out.dx += k.slope * C.DECK_SLIDE }
  }
  const sea = surface(map, s, p.x, mid(p))
  if (sea !== null && mid(p) > sea) out.sea = sea
  return out
}

// ---------- Bè và kim đồng hồ: mặt dốc có người đứng ----------
type Plank = World['planks'][number]
export function boatPlank(b: Of<'boat'>, s: GameState, id: string): Plank {
  const x = b.x + (b.toX - b.x) * s.movers[id + '.x']!.at, slope = ((s.movers[id]!.at - 0.5) * 2 * b.drop) / (b.w / 2)
  return { x, w: b.w, px: x + b.w / 2, y: b.y, slope, was: slope }
}
const lap = (v: number) => v - Math.round(v)
/** Góc của kim, tính bằng phần của nửa vòng, từ -0,5 tới 0,5; 0 là nằm ngang. */
export const handAngle = (b: Of<'hand'>, at: number) => Math.PI * lap(2 * (at + b.from))
export function handPlank(b: Of<'hand'>, at: number): Plank | null {
  const a = handAngle(b, at), c = cos(a), slope = sin(a) / (c || EPS)
  return Math.abs(slope) > C.HAND_STEEP ? null : { x: b.x - b.len * c, w: 2 * b.len * c, px: b.x, y: b.y, slope, was: slope }
}
const ridersOn = (s: GameState, k: Plank) => s.players.filter((p) => p.grounded && !p.dead && p.x > k.x && p.x < k.x + k.w && Math.abs(p.y - plankY(k, p.x)) < 0.06)
function ride(w: World, s: GameState, was: Plank, now: Plank, to: (x: number) => number) {
  const on = ridersOn(s, was)
  w.planks.push({ ...now, was: was.slope })
  for (const p of on) { const x = to(p.x); w.carry(p, x - p.x, plankY(now, x) - p.y) }
  for (const p of s.players) if (!on.includes(p) && p.x > now.x && p.x < now.x + now.w && p.x > was.x && p.x < was.x + was.w && p.y <= plankY(was, p.x) + 0.05 && p.y > plankY(now, p.x)) { w.carry(p, 0, plankY(now, p.x) - p.y); p.vy = Math.min(p.vy, 0) }
}

// ---------- Nam châm ----------
export function magnetAt(b: Of<'magnet'>, at: number) { return { x: b.x + (b.to.x - b.x) * at, y: b.y + (b.to.y - b.y) * at } }
/** Nam châm đang hút người này (chưa kéo dứt ra được), và chỗ người đó sẽ treo. */
export function magnetFor(map: LevelMap, s: GameState, p: PlayerState): { id: string; x: number; y: number } | null {
  for (const [id, b] of all(map, 'magnet')) {
    if (!live(s, id)) continue
    const m = magnetAt(b, s.movers[id]!.at)
    if (p.grip === id || hypot(p.x - m.x, mid(p) - m.y) < b.r) return { id, x: m.x + (s.players.indexOf(p) - (s.players.length - 1) / 2) * 0.8, y: m.y + 0.35 + C.BODY_H }
  }
  return null
}

// ---------- Móc đu ----------
/** Tâm của thứ đang bám: móc, hoặc chân của bạn đang treo. */
export function anchorOf(map: LevelMap, s: GameState, grip: string): { x: number; y: number; len: number } | null {
  const b = map.barriers[grip]
  if (b?.kind === 'hook') return live(s, grip) ? b : null
  if (grip[0] !== '@') return null
  const q = s.players.find((p) => '@' + p.role === grip)
  return q && !q.dead && q.grip ? { x: q.x, y: q.y, len: 6 } : null
}
/** Móc gần nhất ở phía trên trong tầm quăng dây; bạn đang treo cũng bám được. */
export function hookFor(map: LevelMap, s: GameState, p: PlayerState): string {
  let best = '', near = Infinity
  const hooks = all(map, 'hook')
  if (!hooks.length) return best
  const look = (id: string) => { const a = anchorOf(map, s, id); if (!a) return; const d = hypot(a.x - p.x, a.y - mid(p)); if (d < near && d <= a.len && a.y < mid(p) - 0.5) { near = d; best = id } }
  for (const [id] of hooks) look(id)
  if (!best) for (const q of s.players) if (q !== p && q.grip && q.grip !== '@' + p.role) look('@' + q.role)
  return best
}

// ---------- Phòng biết đi ----------
/** Bước đang ở, và phần chuyển động đã xong (0 tới 1) của bước kế. */
export function cabinPose(s: GameState, id: string): { step: number; k: number } {
  const m = s.movers[id]!, t = m.at / C.CABIN_MOVE
  return t >= 1 ? { step: m.wait + 1, k: 0 } : { step: m.wait, k: t * t * (3 - 2 * t) }
}
const stopOf = (b: Of<'cabin'>, step: number) => (b.stops ? b.stops[step % b.stops.length]! : b)
export function cabinSpot(b: Of<'cabin'>, step: number, k: number): { x: number; y: number; /** Góc quay, từ -π tới π. */ a: number } {
  const p = stopOf(b, step), q = stopOf(b, step + 1), turns = b.turn ? (b.turn * (step + k)) / 4 : 0
  return { x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k, a: 2 * Math.PI * lap(turns) }
}
export const cabinMoving = (s: GameState, id: string) => { const { at } = s.movers[id]!; return at > 0 && at < C.CABIN_MOVE }
/** Ghi đất của các phòng lên bản đồ hiện tại. Đang chuyển động thì cả chỗ đó là tường với người ở ngoài. */
export function layCabins(map: LevelMap, s: GameState, put: (x: number, y: number, c: string) => void) {
  const list = all(map, 'cabin')
  if (!list.length) return
  for (const [id, b] of list) if (cabinMoving(s, id)) for (const p of b.stops ?? [b]) for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) put(p.x + i, p.y + j, '#')
  for (const [id, b] of list) if (!cabinMoving(s, id)) {
    const { step } = cabinPose(s, id), p = stopOf(b, step), q = b.turn ? (((b.turn * step) % 4) + 4) % 4 : 0, n = b.w - 1
    for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) {
      const [u, v] = q === 0 ? [i, j] : q === 1 ? [j, n - i] : q === 2 ? [n - i, n - j] : [n - j, i]
      put(p.x + i, p.y + j, tileAt(map, b.x + u, b.y + v))
    }
  }
}
/** Bản đồ đất đúng như lúc này, để tìm đường và vẽ bản đồ nhỏ. */
export function tilesNow(map: LevelMap, s: GameState): string[] {
  if (!all(map, 'cabin').length) return map.tiles
  const rows = map.tiles.map((r) => [...r]); layCabins(map, s, (x, y, c) => { rows[y]![x] = c }); return rows.map((r) => r.join(''))
}
/** Người đang bị phòng mang đi thì đứng yên trong phòng. */
export const carried = (p: PlayerState) => p.grip[0] === '#'
function stepCabins(map: LevelMap, s: GameState, events: GameEvent[]) {
  for (const [id, b] of all(map, 'cabin')) {
    const m = s.movers[id]!, before = cabinPose(s, id), from = cabinSpot(b, before.step, before.k), c0 = { x: from.x + b.w / 2, y: from.y + b.h / 2 }
    if (m.at === 0) {
      if (!s.signals[b.drive]?.on) continue
      // Còn người đứng giữa cửa phòng thì chờ. Mọi phòng cùng luật phải cùng đi.
      const crew = all(map, 'cabin').filter(([, o]) => o.drive === b.drive)
      if (crew.some(([k, o]) => { if (s.movers[k]!.at > 0) return false; const at = cabinSpot(o, cabinPose(s, k).step, 0); return s.players.some((p) => !p.dead && p.x + HALF > at.x + EPS && p.x - HALF < at.x + o.w - EPS && p.y > at.y + EPS && p.y - C.BODY_H < at.y + o.h - EPS && !(p.x - HALF >= at.x - EPS && p.x + HALF <= at.x + o.w + EPS && p.y <= at.y + o.h + EPS && p.y - C.BODY_H >= at.y - EPS)) })) continue
      for (const p of s.players) if (!p.dead && p.x > from.x && p.x < from.x + b.w && mid(p) > from.y && mid(p) < from.y + b.h) Object.assign(p, { grip: '#' + id, vx: 0, vy: 0, climbing: false, hang: 0, flung: false, rising: false, jumpBuffer: 0 })
      events.push({ type: 'turn', id, x: c0.x, y: c0.y })
    }
    m.at += C.DT / b.seconds
    if (m.at >= 1) { m.at = 0; m.wait++ }
    const now = cabinPose(s, id), to = cabinSpot(b, now.step, now.k), c1 = { x: to.x + b.w / 2, y: to.y + b.h / 2 }, turn = 2 * Math.PI * lap((to.a - from.a) / (2 * Math.PI)), cs = cos(turn), sn = sin(turn)
    for (const p of s.players) if (p.grip === '#' + id) {
      const dx = p.x - c0.x, dy = mid(p) - c0.y
      p.x = c1.x + dx * cs - dy * sn; p.y = c1.y + dx * sn + dy * cs + C.BODY_H / 2; p.grounded = false
    }
  }
}

// ---------- Quả cầu ----------
/** Cầu bị giữ lại tới khi có tín hiệu. */
const held = (map: LevelMap, s: GameState, i: number) => { const g = map.balls![i]!.go; return !!g && !s.signals[g]?.on && s.balls[i]!.x === map.balls![i]!.x }
function stepBalls(w: World, s: GameState, events: GameEvent[]) {
  const { map } = w
  s.balls.forEach((b, i) => {
    const spot = map.balls![i]!, r = spot.r
    if (b.lost) {
      if (!--b.lost) { Object.assign(b, { x: spot.x, y: spot.y, vx: spot.vx ?? 0, vy: 0 }); const d = spot.deck ? map.barriers[spot.deck] : undefined; if (d?.kind === 'boat') { const k = boatPlank(d, s, spot.deck!); b.x = k.px; b.y = plankY(k, k.px) - 1.5; b.vx = 0 } }
      return
    }
    if (held(map, s, i)) { b.vx = spot.vx ?? 0; return }
    const x0 = b.x, y0 = b.y, riders = s.players.filter((p) => p.grounded && !p.dead && Math.abs(p.y - (b.y - 2 * r)) < EPS && Math.abs(p.x - b.x) < r * 0.6 + HALF - EPS)
    // Mặt đang đỡ cầu: đất phẳng, hoặc mặt dốc.
    let slope = 0
    const floor = (x: number, a: number, z: number) => {
      let top: number | null = null; slope = 0
      for (let j = Math.floor(a - EPS); j <= Math.floor(z + EPS); j++) for (let c = Math.floor(x - r * 0.4); c <= Math.floor(x + r * 0.4); c++) if (cell(w, c, j) === '#' && cell(w, c, j - 1) !== '#' && j >= a - EPS && j <= z + EPS && (top === null || j < top)) top = j
      for (const k of w.planks) if (x > k.x && x < k.x + k.w) { const t = plankY(k, x); if (t >= a - 0.3 && t <= z + EPS && (top === null || t < top)) { top = t; slope = k.slope } }
      for (const m of w.movers) if (x > m.x && x < m.x + m.w && m.y >= a - 0.15 && m.y <= z + EPS && (top === null || m.y < top)) top = m.y
      return top
    }
    const under = floor(b.x, b.y - 0.05, b.y + 0.2)
    if (under !== null) {
      b.vx += slope * C.GRAVITY * 0.45 * C.DT
      for (const [id, q] of all(map, 'belt')) if (live(s, id) && Math.abs(b.y - q.y) < 0.05 && b.x > q.x && b.x < q.x + q.w) b.vx += Math.max(-12 * C.DT, Math.min(12 * C.DT, q.speed - b.vx))
      const drag = 0.7 * C.DT; if (!slope) b.vx = Math.abs(b.vx) <= drag ? 0 : b.vx - Math.sign(b.vx) * drag
    }
    for (const [id, q] of all(map, 'wind')) if (live(s, id) && inside(q, b.x, b.y - r)) { b.vx += Math.max(-10 * C.DT, Math.min(10 * C.DT, (q.vx ?? 0) - b.vx)) * (q.vx ? 1 : 0); if (q.vy) b.vy = Math.max(q.vy * 0.8, b.vy - (C.GRAVITY + 20) * C.DT) }
    b.vx = Math.max(-11, Math.min(11, b.vx))
    let nx = b.x + b.vx * C.DT
    const side = Math.sign(b.vx)
    if (side) {
      const c = Math.floor(nx + side * r)
      let wall = -1
      for (let j = Math.floor(b.y - 2 * r + 0.2); j <= Math.floor(b.y - 0.4); j++) if (cell(w, c, j) === '#') { wall = j; break }
      if (wall >= 0) {
        const hit = all(map, 'door').find(([id, d]) => d.crack && s.barriers[id]! < 0.5 && c >= d.x && c < d.x + d.w && wall >= d.y && wall < d.y + d.h)
        if (hit && Math.abs(b.vx) >= hit[1].crack!) { s.barriers[hit[0]] = 1; events.push({ type: 'break', id: hit[0], x: hit[1].x + hit[1].w / 2, y: hit[1].y + hit[1].h / 2 }); b.vx *= 0.75 }
        else { nx = side > 0 ? c - r - 1e-4 : c + 1 + r + 1e-4; b.vx *= -0.3; if (Math.abs(b.vx) < 0.4) b.vx = 0 }
      }
    }
    b.x = nx
    b.vy = Math.min(C.MAX_FALL, b.vy + C.GRAVITY * C.DT)
    const ny = b.y + b.vy * C.DT, top = b.vy >= 0 ? floor(b.x, b.y, Math.max(ny, b.y + (under !== null ? 0.25 : 0))) : null
    if (top !== null) { if (b.vy > 7 && !slope) b.vy *= -0.25; else b.vy = 0; b.y = top } else b.y = ny
    if (b.y - 2 * r > map.tiles.length || HAZARD[cell(w, Math.floor(b.x), Math.floor(b.y + 0.05))]) { b.lost = C.CRATE_RETURN_TICKS; return }
    for (const p of riders) w.carry(p, b.x - x0, b.y - y0)
    if (!spot.deadly) w.movers.push({ x: b.x - r * 0.6, y: b.y - 2 * r, w: r * 1.2, dy: b.y - y0 })
  })
}
/** Người chạm cầu: đi vào thì đẩy, bị cầu lao nhanh thì văng. `tug` dịch người có va chạm. */
export function touchBalls(map: LevelMap, s: GameState, inputs: (p: PlayerState) => number, tug: (p: PlayerState, dx: number, dy: number) => number, knock: (p: PlayerState, vx: number) => void, events: GameEvent[]) {
  s.balls.forEach((b, i) => {
    const spot = map.balls![i]!, r = spot.r
    if (b.lost || spot.deadly) return
    const near = (p: PlayerState) => !p.dead && p.y > b.y - 2 * r + 0.3 && p.y - C.BODY_H < b.y - 0.05
    for (const p of s.players) {
      const half = r * 0.88 + HALF, d = p.x - b.x
      if (!near(p) || Math.abs(d) >= half || p.grip) continue
      const side = d >= 0 ? 1 : -1, speed = b.vx * side
      if (speed > C.BALL_KNOCK && speed > p.vx * side + 2) { tug(p, side * (half - Math.abs(d)), 0); knock(p, b.vx * 1.1); events.push({ type: 'bump', role: p.role, x: p.x, y: p.y }); b.vx *= 0.92; continue }
      const team = s.players.filter((q) => near(q) && q.grounded && inputs(q) === -side && (q.x - b.x) * side > 0 && Math.abs(q.x - p.x) < 1.6).length
      if (p.grounded && inputs(p) === -side && !held(map, s, i) && team >= (spot.heavy ?? 1) && speed > -C.BALL_SPEED) b.vx -= side * C.BALL_PUSH * C.DT
      const want = half - Math.abs(d)
      if (tug(p, side * want, 0) < want - 0.01 && speed > 0) { b.x = p.x - side * half; b.vx = 0 }
      if (p.vx * side < 0) p.vx = side * Math.min(0, speed)
    }
  })
}
export const ballHits = (map: LevelMap, s: GameState, p: PlayerState) => s.balls.some((b, i) => { const { deadly, r } = map.balls![i]!; return !!deadly && !b.lost && hypot(Math.max(0, Math.abs(p.x - b.x) - HALF + 0.12), Math.max(0, Math.abs(mid(p) - (b.y - r)) - C.BODY_H / 2 + 0.12)) < r })

// ---------- Ánh sáng ----------
/** Chỗ này có được đèn nào soi tới không: đèn của người cầm, hoặc đèn treo đang bật. */
export function isLit(map: LevelMap, s: GameState, x0: number, y0: number, x1: number, y1: number): boolean {
  const far = (x: number, y: number) => hypot(Math.max(x0 - x, 0, x - x1), Math.max(y0 - y, 0, y - y1)), p = s.players[0]!
  return (!!map.lantern && far(p.x, mid(p)) < map.lantern) || all(map, 'lamp').some(([id, b]) => live(s, id) && far(b.x, b.y) < b.r)
}

/** Trạng thái ban đầu của các món cần nhớ. */
export function setToys(map: LevelMap): GameState['movers'] {
  const out: GameState['movers'] = {}, put = (id: string, at: number) => { out[id] = { at, dir: 1, wait: 0 } }
  for (const [id] of all(map, 'magnet')) put(id, 0)
  for (const [id, b] of all(map, 'tank')) put(id, b.from)
  for (const [id] of all(map, 'cabin')) put(id, 0)
  for (const [id] of all(map, 'hand')) put(id, 0)
  for (const [id] of all(map, 'boat')) { put(id, 0.5); put(id + '.x', 0) }
  return out
}

/** Một nhịp của mọi món đồ chơi, chạy trước khi người chơi di chuyển. */
export function stepToys(w: World, s: GameState, events: GameEvent[]) {
  const { map } = w
  stepCabins(map, s, events)
  for (const [id, b] of all(map, 'magnet')) {
    const m = s.movers[id]!, len = hypot(b.to.x - b.x, b.to.y - b.y) || 1, go = (s.signals[id + '.right']?.on ? 1 : 0) - (s.signals[id + '.left']?.on ? 1 : 0)
    const was = m.at; m.at = Math.min(1, Math.max(0, m.at + (go * b.speed * C.DT) / len))
    if (!live(s, id)) continue // vừa nhả thì `wait` còn giữ chiều đang chạy, để người rơi văng theo
    m.wait = Math.sign(m.at - was)
    const p = magnetAt(b, m.at)
    for (const c of s.crates) if (!c.lost && hypot(c.x - p.x, c.y - 0.5 - p.y) < b.r) {
      const dx = p.x - c.x, dy = p.y + 1.3 - c.y, d = hypot(dx, dy), v = Math.min(1, (C.MAGNET_PULL * C.DT) / (d || 1)), nx = c.x + dx * v, ny = c.y + dy * v
      if (![nx - 0.45, nx + 0.45].some((x) => [ny - 0.95, ny - 0.05].some((y) => cell(w, Math.floor(x), Math.floor(y)) === '#'))) { c.x = nx; c.y = ny }
      c.vy = 0
    }
  }
  for (const [id, b] of all(map, 'tank')) if (s.signals[id]) { const m = s.movers[id]!; m.at = Math.min(1, Math.max(0, m.at + ((s.signals[id]!.on ? 1 : -1) * b.speed * C.DT) / b.h)) }
  for (const [id, b] of all(map, 'hand')) {
    const m = s.movers[id]!, was = handPlank(b, m.at), a0 = handAngle(b, m.at)
    if (live(s, id)) { m.at += ((s.signals[id + '.back']?.on ? -1 : 1) * C.DT) / b.turn; if (m.at >= 1) m.at -= 1; else if (m.at < 0) m.at += 1 }
    const now = handPlank(b, m.at)
    if (was && now) { const k = cos(handAngle(b, m.at)) / cos(a0); ride(w, s, was, now, (x) => b.x + (x - b.x) * k) } else if (now) w.planks.push(now)
  }
  for (const [id, b] of all(map, 'boat')) {
    const m = s.movers[id]!, go = s.movers[id + '.x']!, was = boatPlank(b, s, id), on = ridersOn(s, was), turn = [...on.map((p) => p.x), ...s.balls.flatMap((q, i) => (!q.lost && map.balls![i]!.deck === id && Math.abs(q.y - plankY(was, q.x)) < 0.3 ? [q.x] : []))].reduce((n, x) => n + (x - was.px) / (b.w / 2), 0)
    // Đang neo ở bến thì chỉ nghiêng nhẹ, để người lên sau không bị hất.
    const sway = (go.at === 0 && on.length < s.players.length) || go.at === 1 ? 0.1 : 0.5, aim = 0.5 + Math.min(sway, Math.max(-sway, turn * 0.5)), rate = 0.55 * C.DT
    m.at = Math.abs(aim - m.at) <= rate ? aim : m.at + Math.sign(aim - m.at) * rate
    // Đủ cả đội trên bè thì mới rời bến.
    if (on.length && (go.at > 0 || on.length === s.players.length) && live(s, id)) go.at = Math.min(1, go.at + (b.speed * Math.max(0.15, 1 - Math.abs(m.at - 0.5) * 2.2) * C.DT) / Math.abs(b.toX - b.x))
    const now = boatPlank(b, s, id)
    for (const [i, q] of s.balls.entries()) if (!q.lost && map.balls![i]!.deck === id && Math.abs(q.y - plankY(was, q.x)) < 0.3 && q.x > was.x && q.x < was.x + was.w) { q.x += now.x - was.x; q.y = plankY(now, q.x) }
    ride(w, s, was, now, (x) => x + now.x - was.x)
  }
  if (map.balls) stepBalls(w, s, events)
}

/** Vùng quanh cả đội được ghi vào bản đồ. */
export function explore(s: GameState) {
  for (const p of s.players) { const i = Math.floor(p.x / C.SEEN_W), j = Math.floor(mid(p) / C.SEEN_H); for (let y = Math.max(0, j - 1); y <= j + 1 && y < s.seen.length; y++) for (let x = Math.max(0, i - 1); x <= i + 1 && x < 30; x++) s.seen[y] = s.seen[y]! | (1 << x) }
}
export type { BallState }
