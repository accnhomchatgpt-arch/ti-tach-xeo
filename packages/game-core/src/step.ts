import * as C from './constants.ts'
import { hypot } from './math.ts'
import { beamBox, cell, HAZARD, moveCrate, plankY, STATIC, stepPuzzle, type World } from './puzzle.ts'
import { climbRope, pullRopes, ropeOn } from './rope.ts'
import { NO_INPUT, type GameEvent, type GameState, type Input, type LevelMap, type PlayerState, type Role } from './types.ts'

export type Inputs = Partial<Record<Role, Readonly<Input>>>

const HALF = C.BODY_W / 2
const EPS = 1e-6


/** Mặt trên của ô nếu ô đó cản được nhân vật này, ngược lại là null. */
function solidTop(w: World, role: Role, i: number, j: number): number | null {
  const c = cell(w, i, j)
  if (c === '#') return j
  return HAZARD[c] === role ? j + C.POOL_SINK : null
}

/** Mặt trên cao nhất trong các ô chồng lên thân nhân vật, hoặc null nếu trống. */
function overlapTop(w: World, role: Role, x: number, y: number): number | null {
  let top: number | null = null
  for (let j = Math.floor(y - C.BODY_H + EPS); j <= Math.floor(y - EPS); j++)
    for (let i = Math.floor(x - HALF + EPS); i <= Math.floor(x + HALF - EPS); i++) {
      const t = solidTop(w, role, i, j)
      if (t !== null && t < y - EPS && (top === null || t < top)) top = t
    }
  for (const c of w.crates)
    if (!c.lost && Math.abs(c.x - x) < HALF + 0.5 - EPS && y > c.y - 1 + EPS && y - C.BODY_H < c.y - EPS && (top === null || c.y - 1 < top)) top = c.y - 1
  return top
}

/** Ô thang ngang mặt sàn: đứng lên được từ phía trên. */
function isHatch(w: World, i: number, j: number): boolean {
  if (cell(w, i, j) !== 'H') return false
  if (cell(w, i, j - 1) !== 'H') return true
  return [i - 1, i + 1].some((k) => cell(w, k, j) === '#' && cell(w, k, j - 1) !== '#')
}

/** Mặt sàn gần nhất trong khoảng [y0, y1] dưới chân. */
function floorBetween(w: World, role: Role, x: number, y0: number, y1: number, hatches: boolean, self?: PlayerState): number | null {
  let best: number | null = null
  for (let j = Math.floor(y0 - C.POOL_SINK - EPS); j <= Math.floor(y1 + EPS); j++)
    for (let i = Math.floor(x - HALF + EPS); i <= Math.floor(x + HALF - EPS); i++) {
      const top = solidTop(w, role, i, j) ?? (hatches && isHatch(w, i, j) ? j : null)
      if (top !== null && top >= y0 - EPS && top <= y1 + EPS && (best === null || top < best)) best = top
    }
  for (const c of w.crates)
    if (!c.lost && Math.abs(c.x - x) < HALF + 0.5 - EPS && c.y - 1 >= y0 - EPS && c.y - 1 <= y1 + EPS && (best === null || c.y - 1 < best)) best = c.y - 1
  // Nền di chuyển chỉ đỡ từ trên xuống. Nền đang đi lên có thể đã vượt qua bàn chân một chút nên cộng thêm biên.
  for (const m of w.movers)
    if (x + HALF > m.x + EPS && x - HALF < m.x + m.w - EPS && m.y >= y0 - EPS - Math.max(0, -m.dy) && m.y <= y1 + EPS && (best === null || m.y < best) && overlapTop(w, role, x, m.y) === null) best = m.y
  // Cầu bập bênh: mặt cầu dốc nên đi lên dốc cũng phải được nâng theo.
  for (const k of w.planks) if (x > k.x && x < k.x + k.w) {
    const top = plankY(k, x)
    if (top >= y0 - 0.12 - Math.max(0, plankY({ ...k, slope: k.was }, x) - top) && top <= y1 + EPS && (best === null || top < best) && overlapTop(w, role, x, top) === null) best = top
  }
  // Đầu đồng đội cũng chỉ đỡ từ trên xuống.
  if (w.stack && self) for (const q of w.players) {
    const top = q.y - C.BODY_H
    if (q !== self && !q.dead && Math.abs(q.x - x) < HEAD && top >= y0 - EPS && top <= y1 + EPS && (best === null || top < best) && overlapTop(w, role, x, top) === null) best = top
  }
  return best
}

/** Đứng được trên đầu khi hai người lệch nhau ít hơn mức này. */
const HEAD = 0.6
const ridersOf = (w: World, p: PlayerState) => (w.stack ? w.players.filter((q) => q !== p && !q.dead && q.grounded && Math.abs(q.y - (p.y - C.BODY_H)) < EPS && Math.abs(q.x - p.x) < HEAD) : [])
/** Dịch một người cùng mọi người đang đứng trên đầu họ. */
function shift(w: World, p: PlayerState, dx: number, dy: number): void {
  const riders = ridersOf(w, p), { x, y } = p
  if (dx) moveX(w, p, dx)
  if (dy && overlapTop(w, p.role, p.x, p.y + dy) === null) p.y += dy
  for (const q of riders) shift(w, q, p.x - x, p.y - y)
}

/** Đáy hồ là đá: nhảy từ tầng dưới lên thì cộc đầu chứ không chui vào hồ. */
function underPool(w: World, x: number, y: number, ny: number): boolean {
  const j = Math.floor(ny - C.BODY_H)
  if (y - C.BODY_H < j + 1 - EPS) return false
  for (let i = Math.floor(x - HALF + EPS); i <= Math.floor(x + HALF - EPS); i++) if (HAZARD[cell(w, i, j)]) return true
  return false
}

const onLadder = (w: World, x: number, y: number) => cell(w, Math.floor(x), Math.floor(y - 0.05)) === 'H'

export function moveX(w: World, p: PlayerState, dx: number): void {
  if (!dx) return
  const nx = p.x + dx
  const top = overlapTop(w, p.role, nx, p.y)
  if (top === null) { p.x = nx; return }
  // Bước lên gờ thấp, ví dụ từ mặt hồ lên bờ.
  if (p.grounded && p.y - top <= C.STEP_UP + EPS && overlapTop(w, p.role, nx, top) === null) {
    p.x = nx; p.y = top; return
  }
  const crate = w.crates.find((c) => !c.lost && Math.abs(c.x - nx) < HALF + 0.5 - EPS && p.y > c.y - 1 + EPS && p.y - C.BODY_H < c.y - EPS)
  if (crate) {
    const side = crate.x > p.x ? 1 : -1
    if (side * dx < 0) { p.x = nx; return } // đang đi ra xa hộp
    if (p.grounded) moveCrate(w, crate, side * Math.min(Math.abs(dx), C.PUSH_SPEED * C.DT), p)
    const to = crate.x - side * (0.5 + HALF)
    // Không để việc áp sát hộp đẩy nhân vật xuyên vào tường phía sau.
    if ((to - p.x) * side > 0 && overlapTop(w, p.role, to, p.y) === null) p.x = to
    p.vx = side * Math.min(Math.abs(p.vx), C.PUSH_SPEED)
    return
  }
  p.x = dx > 0 ? Math.floor(nx + HALF) - HALF : Math.floor(nx - HALF) + 1 + HALF
  p.vx = 0
}

function touchedHazard(w: World, p: PlayerState): Role | null {
  for (let j = Math.floor(p.y - C.BODY_H); j <= Math.floor(p.y); j++)
    for (let i = Math.floor(p.x - HALF + 0.05); i <= Math.floor(p.x + HALF - 0.05); i++) {
      const h = HAZARD[cell(w, i, j)]
      if (h && h !== p.role && p.y > j + C.POOL_SURFACE && p.y - C.BODY_H < j + 1 - EPS) return h
    }
  return null
}

/** Dây dịch một người: va chạm như khi đi, không bao giờ vào trong đất hay hộp. Trả về quãng đã dịch. */
function tug(w: World, p: PlayerState, dx: number, dy: number): number {
  const { x, y } = p
  if (dx) {
    const nx = p.x + dx, top = overlapTop(w, p.role, nx, p.y)
    if (top === null) p.x = nx
    else if (p.grounded && p.y - top <= C.STEP_UP + EPS && overlapTop(w, p.role, nx, top) === null) { p.x = nx; p.y = top }
    else { const to = dx > 0 ? Math.floor(nx + HALF) - HALF : Math.floor(nx - HALF) + 1 + HALF; if ((to - p.x) * dx > 0 && overlapTop(w, p.role, to, p.y) === null) p.x = to }
  }
  if (dy < 0) {
    if (overlapTop(w, p.role, p.x, p.y + dy) === null && !underPool(w, p.x, p.y, p.y + dy)) { p.y += dy; p.grounded = false }
  } else if (dy > 0 && !p.grounded) {
    const floor = floorBetween(w, p.role, p.x, p.y, p.y + dy, true, p)
    if (floor !== null) { p.y = floor; p.vy = 0; p.grounded = true } else p.y += dy
  }
  return hypot(p.x - x, p.y - y)
}

function stepPlayer(w: World, p: PlayerState, input: Readonly<Input>, events: GameEvent[], roped: boolean): void {
  const pressed = input.jump && !p.jumpHeld
  p.jumpHeld = input.jump
  p.jumpBuffer = pressed ? C.JUMP_BUFFER_TICKS : Math.max(0, p.jumpBuffer - 1)
  let dir = (input.right ? 1 : 0) - (input.left ? 1 : 0)
  if (dir) p.facing = dir > 0 ? 1 : -1

  // Thang: giữ nhảy để leo, nút xuống để tụt; không giữ gì thì trượt chậm.
  const ladder = onLadder(w, p.x, p.y)
  const hatchBelow = p.grounded && isHatch(w, Math.floor(p.x), Math.round(p.y)) && Math.abs(p.y - Math.round(p.y)) < EPS
  p.brace = roped && p.grounded && input.down && !hatchBelow
  if (p.brace) { dir = 0; p.jumpBuffer = 0 }
  if (p.hang && input.jump && !p.grounded) { p.hang = 2; p.climbing = p.rising = false; return } // phần leo dây do rope.ts lo
  if (p.hang === 2) { p.hang = 0; p.vx = p.vy = 0 }
  if (!p.climbing) {
    if (ladder && input.jump && (p.grounded || p.vy >= 0)) p.climbing = true
    else if (input.down && (hatchBelow || (ladder && !p.grounded))) p.climbing = true
    if (p.climbing) { p.grounded = false; p.rising = false; p.jumpBuffer = 0 }
  } else if (!ladder && !(input.down && hatchBelow)) p.climbing = false

  if (p.climbing) {
    p.vx = dir * C.LADDER_SIDE_SPEED
    p.vy = input.jump ? -C.CLIMB_SPEED : input.down ? C.DESCEND_SPEED : C.SLIDE_SPEED
    // Ô thang chỉ rộng 1 ô nên kéo nhân vật vào giữa khi không bấm sang bên.
    if (!dir) moveX(w, p, Math.max(-0.08, Math.min(0.08, Math.floor(p.x) + 0.5 - p.x)))
    moveX(w, p, p.vx * C.DT)
    const ny = p.y + p.vy * C.DT
    if (p.vy < 0) {
      const ceiling = overlapTop(w, p.role, p.x, ny)
      if (ceiling === null) p.y = ny
      if (!onLadder(w, p.x, p.y)) {
        // Lên tới đỉnh thang: đứng hẳn lên sàn.
        const top = floorBetween(w, p.role, p.x, p.y, p.y + 0.15, true)
        p.climbing = false; p.vy = 0
        if (top !== null) { p.y = top; p.grounded = true }
      }
    } else {
      const floor = floorBetween(w, p.role, p.x, p.y, ny, !input.down, p)
      if (floor !== null) { p.y = floor; p.vy = 0; p.grounded = true; p.climbing = false }
      else {
        p.y = ny
        if (!onLadder(w, p.x, p.y)) p.climbing = false
      }
    }
    return
  }

  const accel = (p.grounded ? C.GROUND_ACCEL : C.AIR_ACCEL) * C.DT
  const target = dir * C.RUN_SPEED
  if (p.hang) p.vx = Math.max(-C.SWING_MAX, Math.min(C.SWING_MAX, p.vx * (dir ? 0.997 : 0.98) + dir * C.SWING_ACCEL * C.DT))
  else p.vx = p.vx < target ? Math.min(target, p.vx + accel) : Math.max(target, p.vx - accel)

  p.coyote = p.grounded ? C.COYOTE_TICKS : Math.max(0, p.coyote - 1)
  if (p.jumpBuffer && p.coyote && !ridersOf(w, p).length) {
    p.vy = -C.JUMP_SPEED
    p.grounded = false; p.rising = true; p.coyote = 0; p.jumpBuffer = 0
    events.push({ type: 'jump', role: p.role, x: p.x, y: p.y })
  }
  if (p.rising && !input.jump && p.vy < -C.JUMP_CUT_SPEED) p.vy = -C.JUMP_CUT_SPEED

  moveX(w, p, p.vx * C.DT)

  if (p.grounded) {
    const floor = floorBetween(w, p.role, p.x, p.y, p.y + C.STEP_UP, true, p)
    if (floor !== null) { p.y = floor; p.vy = 0; return }
    p.grounded = false
  }
  const v0 = p.vy
  p.vy = Math.min(C.MAX_FALL, v0 + C.GRAVITY * C.DT)
  const ny = p.y + ((v0 + p.vy) / 2) * C.DT
  if (ny < p.y) {
    if (overlapTop(w, p.role, p.x, ny) === null && !underPool(w, p.x, p.y, ny)) p.y = ny
    else {
      // Cộc đầu: áp sát trần, trừ khi thứ cản là hộp.
      const flush = Math.floor(p.y - C.BODY_H + EPS) + C.BODY_H
      if (overlapTop(w, p.role, p.x, flush) === null) p.y = flush
      p.vy = 0; p.rising = false
    }
  } else {
    p.rising = false
    const floor = floorBetween(w, p.role, p.x, p.y, ny, true, p)
    if (floor !== null) {
      p.y = floor; p.grounded = true
      if (p.vy > 6) events.push({ type: 'land', role: p.role, x: p.x, y: p.y })
      p.vy = 0
    } else p.y = ny
  }
}

/**
 * Mô phỏng một nhịp khi đang chơi. Trả về true nếu có người chết trong nhịp này.
 * `guess`: client đang đoán trước server, nên ai chạm hồ chỉ nằm lại chờ server xác nhận chứ chưa kết thúc lượt.
 */
export function simulate(map: LevelMap, state: GameState, inputs: Inputs, events: GameEvent[], guess: boolean): boolean {
  let died = false
  const w = stepPuzzle(map, state, events, (w, p) => {
    // Cầu vừa hiện ra dưới chân người đang lội: nâng người đó lên mặt cầu.
    const top = overlapTop(w, p.role, p.x, p.y)
    if (top !== null && p.y - top <= C.STEP_UP + EPS && overlapTop(w, p.role, p.x, top) === null) { p.y = top; p.grounded = true; p.vy = 0 }
  }, (w, p, dx, dy) => {
    shift(w, p, dx, dy)
  })
  if (state.escape === 0 && !guess) { state.failed = 'timeout'; events.push({ type: 'timeout' }); return true }
  const roped = ropeOn(map, state), pull = (p: PlayerState, dx: number, dy: number) => tug(w, p, dx, dy)
  const before = roped ? state.players.map(({ x, y }) => ({ x, y })) : []
  for (const p of state.players) {
    if (p.dead) continue
    const riders = ridersOf(w, p), { x, y } = p
    stepPlayer(w, p, inputs[p.role] ?? NO_INPUT, events, roped)
    for (const q of riders) shift(w, q, p.x - x, p.y - y)
    if (p.hang === 2) climbRope(map, state, p, pull)
  }
  if (roped) pullRopes(map, state, before, pull)
  else for (const p of state.players) p.hang = 0
  for (const p of state.players) {
    if (p.dead) continue
    const cause = p.y - C.BODY_H > map.tiles.length ? 'fall' : touchedHazard(w, p)
    if (cause) {
      p.dead = true
      p.atExit = false
      if (guess) continue
      died = true
      events.push({ type: 'death', role: p.role, x: p.x, y: p.y, cause })
      continue
    }
    const near = (o: { x: number; y: number }, w: number) => Math.abs(p.x - o.x) < w
    map.gems.forEach((g, i) => {
      if (state.gems[i] || (g.role !== 'team' && g.role !== p.role)) return
      if (near(g, HALF + 0.3) && g.y > p.y - C.BODY_H - 0.3 && g.y < p.y + 0.3) {
        state.gems[i] = true
        events.push({ type: 'gem', role: p.role, x: g.x, y: g.y, gem: i })
      }
    })
    p.atExit = p.grounded && map.exits.some((e) => e.role === p.role && near(e, 0.5) && Math.abs(p.y - e.y) < 0.1)
  }
  if (!guess && state.fog !== null) for (const p of state.players) if (!p.dead && p.y > state.fog + 0.35) { p.dead = died = true; p.atExit = false; events.push({ type: 'death', role: p.role, x: p.x, y: p.y, cause: 'fog' }) }
  // Tia chỉ do server xét: máy khách đoán vị trí người chắn chưa chắc đúng.
  if (!guess) for (const [id, b] of Object.entries(map.barriers)) {
    if (b.kind !== 'beam') continue
    const z = beamBox(map, state, id)
    if (z && z.w > 0 && z.h > 0) for (const p of state.players) {
      if (p.dead || p.role === b.element || p.x + HALF - 0.1 <= z.x || p.x - HALF + 0.1 >= z.x + z.w || p.y <= z.y || p.y - C.BODY_H >= z.y + z.h) continue
      p.dead = died = true; p.atExit = false
      events.push({ type: 'death', role: p.role, x: p.x, y: p.y, cause: b.element ?? 'laser' })
    }
  }
  return died
}

/** Đang đứng trên miệng thang hoặc đang leo: có thể bấm "xuống". */
export const canDescend = (map: LevelMap, p: PlayerState): boolean =>
  p.climbing || (p.grounded && isHatch(STATIC(map), Math.floor(p.x), Math.round(p.y)))
