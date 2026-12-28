import * as C from './constants.ts'
import { hypot } from './math.ts'
import type { GameState, LevelMap, PlayerState } from './types.ts'

/**
 * Dây nối các thành viên. Dây luôn đi đường ngắn nhất vòng qua góc đá, nên chiều dài thay đổi liên tục và không cần nhớ trạng thái riêng.
 * Dây chỉ kéo, không đẩy: chùng thì không làm gì cả, căng thì dịch hai đầu lại vừa đủ. Mọi cú dịch đều đi qua hàm va chạm của step.ts.
 */
type P = { x: number; y: number }
/** Dịch một người có va chạm, trả về quãng đã dịch. */
export type Tug = (p: PlayerState, dx: number, dy: number) => number

const HALF = C.BODY_W / 2
/** Dây buộc ở thắt lưng. */
const WAIST = C.BODY_H / 2
const waist = (p: P): P => ({ x: p.x, y: p.y - WAIST })
const rock = (map: LevelMap, x: number, y: number) => map.tiles[y]?.[x] === '#'

/** Đoạn thẳng không cắt ô đất nào (chạm mép thì được). */
function clear(map: LevelMap, a: P, b: P): boolean {
  const dx = b.x - a.x, dy = b.y - a.y, e = 0.004
  for (let y = Math.floor(Math.min(a.y, b.y)); y <= Math.floor(Math.max(a.y, b.y)); y++)
    for (let x = Math.floor(Math.min(a.x, b.x)); x <= Math.floor(Math.max(a.x, b.x)); x++) {
      if (!rock(map, x, y)) continue
      let t0 = 0, t1 = 1
      for (const [o, d, lo, hi] of [[a.x, dx, x + e, x + 1 - e], [a.y, dy, y + e, y + 1 - e]] as const) {
        if (Math.abs(d) < 1e-9) { if (o <= lo || o >= hi) { t1 = -1; break } continue }
        const u = (lo - o) / d, v = (hi - o) / d
        t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v))
      }
      if (t0 < t1) return false
    }
  return true
}

interface Corner extends P { /** Phía có đá, so với góc. */ sx: 1 | -1; sy: 1 | -1 }
const known = new WeakMap<LevelMap, { corners: Corner[]; sees: Map<number, boolean> }>()
/** Mọi góc lồi của đất, tính một lần cho mỗi bản đồ. */
function cornersOf(map: LevelMap) {
  let k = known.get(map)
  if (k) return k
  const corners: Corner[] = []
  for (let y = 0; y <= map.tiles.length; y++) for (let x = 0; x <= map.tiles[0]!.length; x++) {
    const solid = ([[-1, -1], [1, -1], [-1, 1], [1, 1]] as const).filter(([sx, sy]) => rock(map, x + (sx < 0 ? -1 : 0), y + (sy < 0 ? -1 : 0)))
    if (solid.length === 1) corners.push({ x, y, sx: solid[0]![0], sy: solid[0]![1] })
  }
  known.set(map, (k = { corners, sees: new Map() }))
  return k
}

/** Đường ngắn nhất của dây giữa hai điểm, vòng qua góc đá; null khi dài quá `max`. */
export function ropePath(map: LevelMap, a: P, b: P, max: number): (P | Corner)[] | null {
  if (clear(map, a, b)) return [a, b]
  const { corners, sees } = cornersOf(map), near: { c: Corner; i: number; cost: number; from: number; done: boolean }[] = []
  for (const [i, c] of corners.entries()) {
    if (Math.abs(c.x - a.x) > max || Math.abs(c.y - a.y) > max) continue
    const d = hypot(c.x - a.x, c.y - a.y)
    if (d + hypot(c.x - b.x, c.y - b.y) <= max) near.push({ c, i, cost: clear(map, a, c) ? d : Infinity, from: -1, done: false })
  }
  let best = Infinity, last = -1
  for (;;) {
    let n = -1
    for (let i = 0; i < near.length; i++) if (!near[i]!.done && near[i]!.cost < (n < 0 ? Infinity : near[n]!.cost)) n = i
    if (n < 0 || near[n]!.cost >= Math.min(best, max)) break
    const v = near[n]!; v.done = true
    const end = v.cost + hypot(v.c.x - b.x, v.c.y - b.y)
    if (end < best && clear(map, v.c, b)) { best = end; last = n }
    for (const u of near) {
      if (u.done) continue
      const cost = v.cost + hypot(u.c.x - v.c.x, u.c.y - v.c.y)
      if (cost >= u.cost || cost >= best) continue
      const key = Math.min(u.i, v.i) * 65536 + Math.max(u.i, v.i)
      let ok = sees.get(key)
      if (ok === undefined) sees.set(key, (ok = clear(map, v.c, u.c)))
      if (ok) { u.cost = cost; u.from = n }
    }
  }
  if (last < 0 || best > max) return null
  const mid: Corner[] = []
  for (let n = last; n >= 0; n = near[n]!.from) mid.unshift(near[n]!.c)
  return [a, ...mid, b]
}

export const ropeOn = (map: LevelMap, s: GameState) => !!map.rope && (s.signals.rope?.on ?? true)
/** Đường đi của từng đoạn dây, để vẽ và để tính lực. */
export function ropeLinks(map: LevelMap, s: GameState): { a: number; b: number; path: P[]; length: number }[] {
  if (!ropeOn(map, s)) return []
  return s.players.slice(1).map((_, a) => {
    const from = waist(s.players[a]!), to = waist(s.players[a + 1]!), path = ropePath(map, from, to, map.rope! * 1.8) ?? [from, to]
    return { a, b: a + 1, path, length: lengthOf(path) }
  })
}
const lengthOf = (path: P[]) => path.slice(1).reduce((n, q, i) => n + hypot(q.x - path[i]!.x, q.y - path[i]!.y), 0)
const unit = (from: P, to: P): P => { const d = hypot(to.x - from.x, to.y - from.y) || 1; return { x: (to.x - from.x) / d, y: (to.y - from.y) / d } }

/** Kéo một người theo hướng `n` cho dây ngắn lại chừng `by`. */
function reel(p: PlayerState, n: P, by: number, tug: Tug): number {
  by = Math.min(by, C.ROPE_CAP)
  // Đứng trên đất mà dây kéo ngang hoặc xuống: chỉ trượt trên mặt đất. Kéo dốc lên thì nhấc khỏi đất.
  if (p.grounded && (n.y > 0 || Math.abs(n.x) > 0.5)) return tug(p, Math.sign(n.x) * Math.min(C.ROPE_CAP, n.y > 0 ? by : by / Math.abs(n.x)), 0)
  return tug(p, n.x * by, n.y * by)
}

/** Giữ mọi đoạn dây không dài quá mức. Người ghì chân không bị kéo; hai người kéo thì thắng một người. */
export function pullRopes(map: LevelMap, s: GameState, before: P[], tug: Tug): void {
  const L = map.rope!, team = s.players, hung = team.map(() => false)
  const stuck = team.map(() => false)
  // Người đứng giữa có bạn treo ở cả hai phía thì hai bên tự cân nhau.
  for (let i = 1; i + 1 < team.length; i++) {
    const p = team[i]!, sides = [team[i - 1]!, team[i + 1]!].map((q) => (q.dead || q.grounded || q.climbing ? null : ropePath(map, waist(p), waist(q), L * 1.8)))
    if (p.grounded && sides.every((v) => v && lengthOf(v) > L - 0.05) && (sides[0]![1]!.x - p.x) * (sides[1]![1]!.x - p.x) < 0) stuck[i] = true
  }
  const poised = [...stuck]
  for (let round = 0; round < 8; round++) {
    let loose = true
    if (round === 4) poised.forEach((v, i) => { if (v) stuck[i] = false })
    for (let i = 0; i + 1 < team.length; i++) {
      const a = team[i]!, b = team[i + 1]!
      if (a.dead || b.dead) continue
      const path = ropePath(map, waist(a), waist(b), L * 1.8)
      if (!path) continue
      const over = lengthOf(path) - L
      if (over <= 1e-4) continue
      loose = false
      const na = unit(path[0]!, path[1]!), nb = unit(path.at(-1)!, path.at(-2)!)
      const weigh = (p: PlayerState, k: number) => (stuck[k] ? 0 : p.brace ? 0 : p.climbing ? 0.4 : 1)
      let wa = weigh(a, i), wb = weigh(b, i + 1)
      // Không ai nhường được (ví dụ một người bị thang máy nâng đi): người ghì đành phải buông.
      if (!wa && !wb) { wa = a.brace ? 1 : 0; wb = b.brace ? 1 : 0; if (!wa && !wb) continue }
      const pa = (over * wa) / (wa + wb), pb = over - pa
      if (pa && reel(a, na, pa, tug) < Math.min(pa, C.ROPE_CAP) * 0.2) stuck[i] = true
      if (pb && reel(b, nb, pb, tug) < Math.min(pb, C.ROPE_CAP) * 0.2) stuck[i + 1] = true
      settle(a, na, b, nb); settle(b, nb, a, na)
      for (const [p, n, k] of [[a, na, i], [b, nb, i + 1]] as const) if (!p.grounded && !p.climbing && !p.grip && n.y < -0.2) hung[k] = true
    }
    if (loose) break
  }
  // Dây giữ lại bao nhiêu thì tốc độ rơi cũng chỉ còn bấy nhiêu, nếu không sẽ rung khi treo yên.
  team.forEach((p, i) => { if (hung[i] && p.vy > 0) p.vy = Math.min(p.vy, Math.max(0, (p.y - before[i]!.y) / C.DT)) })
  team.forEach((p, i) => { if (p.grounded || p.climbing || p.grip) p.hang = 0; else if (p.hang !== 2) p.hang = hung[i] ? 1 : p.hang && nearTaut(map, s, i) ? 1 : 0 })
  // Bạn ở trên đang ghì thì chỉ cần giữ nhảy là bám được dây, kể cả khi dây còn chùng.
  team.forEach((p, i) => { if (!p.hang && !p.grounded && !p.climbing && !p.grip && !p.dead && p.jumpHeld && p.vy >= 0 && [team[i - 1], team[i + 1]].some((q) => q && q.brace && !q.dead && q.y < p.y - 1 && ropePath(map, waist(p), waist(q), L * 1.8))) p.hang = 2 })
}

/** Dây căng thì người đang ở trên không không bay tiếp ra xa được; vận tốc theo phương ngang của dây vẫn giữ để đung đưa. */
function settle(p: PlayerState, n: P, other: PlayerState, m: P): void {
  if (p.grounded || p.climbing || p.grip) return
  const out = -(p.vx * n.x + p.vy * n.y)
  // Bạn đứng vững thì chặn hẳn, bạn không ghì thì bị kéo lê theo, cả hai đang bay thì chia đôi.
  const free = !other.grounded && !other.climbing && !other.grip, allow = free ? (out + (other.vx * m.x + other.vy * m.y)) / 2 : other.brace || other.climbing ? 0 : C.BRACE_LOAD
  if (out > Math.max(0, allow)) { const cut = out - Math.max(0, allow); p.vx += n.x * cut; p.vy += n.y * cut }
}
const nearTaut = (map: LevelMap, s: GameState, i: number) => ropeLinks(map, s).some((l) => (l.a === i || l.b === i) && l.length > map.rope! - 0.25)

/** Bám dây leo lên: men theo dây tới góc đá, vượt lên trên mép rồi bước vào. */
export function climbRope(map: LevelMap, s: GameState, p: PlayerState, tug: Tug): void {
  const me = s.players.indexOf(p), v = C.ROPE_CLIMB * C.DT
  let way: { path: (P | Corner)[]; mate: PlayerState; up: number } | null = null
  for (const k of [me - 1, me + 1]) {
    const mate = s.players[k]
    if (!mate || mate.dead || !(mate.grounded || mate.climbing || mate.hang || mate.grip)) continue
    const path = ropePath(map, waist(p), waist(mate), map.rope! * 1.8)
    if (path && (!way || mate.y < way.up)) way = { path, mate, up: mate.y }
  }
  if (!ropeOn(map, s) || !way || way.up > p.y + 0.3) { p.hang = 0; p.vx = p.vy = 0; return }
  const { path, mate } = way, q = path[1]!
  p.vx = p.vy = 0
  if ('sx' in q) {
    const side = q.x - q.sx * (HALF + 0.005)
    // Góc trên của bậc đá: leo tới khi chân cao hơn mép rồi bước vào; góc dưới: lách ra ngoài rồi leo tiếp.
    if (q.sy > 0 && p.y <= q.y - 0.001) tug(p, q.sx * v, 0)
    else {
      const gap = side - p.x
      if (Math.abs(gap) > 0.001) tug(p, Math.max(-v, Math.min(v, gap)), 0)
      tug(p, 0, -Math.min(v, q.sy > 0 ? Math.max(0.0005, p.y - q.y + 0.002) : v))
    }
  } else if (hypot(q.x - path[0]!.x, q.y - path[0]!.y) > 0.6) { const n = unit(path[0]!, q); if (tug(p, n.x * v, n.y * v) < v * 0.5) tug(p, 0, -v) }
  // Bạn đứng ngay sát mép: leo nốt tới ngang chân bạn rồi bước vào.
  else if (mate.grounded) { if (p.y > mate.y - 0.002) tug(p, 0, -Math.min(v, p.y - mate.y + 0.002)); else tug(p, Math.max(-v, Math.min(v, mate.x - p.x)), 0) }
  // Vừa qua mép: chạm được mặt đất thì đứng lên luôn.
  if (!p.grounded) { const y = p.y; tug(p, 0, 0.06); if (!p.grounded) p.y = y; else p.hang = 0 }
  // Người giữ mà không ghì thì bị kéo lê dần ra mép.
  if (mate.grounded && !mate.brace) reel(mate, unit(path.at(-1)!, path.at(-2)!), C.ROPE_DRAG * C.DT, tug)
}
