import * as C from './constants.ts'
import { hypot } from './math.ts'
import { beamBox, cell, HAZARD, moveCrate, plankOf, plankY, STATIC, stepPuzzle, type World } from './puzzle.ts'
import { all, anchorOf, ballHits, carried, hookFor, live, magnetFor, pushOn, surface, touchBalls, upside, type Push } from './toys.ts'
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

const onIce = (w: World, p: PlayerState) => Object.values(w.map.barriers).some((b) => b.kind === 'ice' && Math.abs(p.y - b.y) < EPS && p.x > b.x && p.x < b.x + b.w)
const ringUp = (map: LevelMap, s: GameState, id: string) => { const b = map.barriers[id]; return b?.kind === 'ring' && (!b.loose || !s.movers[id]!.wait || s.movers[id]!.wait > C.CRUMBLE_GONE) }
/** Hất một người (và mọi người đang đứng trên đầu họ) lên cao `up` ô. */
function fling(w: World, p: PlayerState, up: number, vx: number): void {
  const riders = ridersOf(w, p)
  Object.assign(p, { vx, vy: -Math.sqrt(2 * C.GRAVITY * up), grounded: false, rising: false, climbing: false, coyote: 0, jumpBuffer: 0, flung: true, top: p.y })
  for (const q of riders) fling(w, q, up, vx)
}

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

/** Đang đu: con lắc có va chạm. Nhảy là phóng đi theo đà, giữ xuống thì thả dài dây. Trả về true nếu vẫn còn đu. */
function swingOn(w: World, p: PlayerState, input: Readonly<Input>, pressed: boolean, events: GameEvent[], state: GameState): boolean {
  const a = anchorOf(w.map, state, p.grip), dir = (input.right ? 1 : 0) - (input.left ? 1 : 0)
  if (!a || pressed) {
    p.grip = ''; p.flung = true; p.rising = false; p.jumpBuffer = 0
    if (pressed && a) { p.vy = Math.max(-13, p.vy - C.HOOK_LEAP); events.push({ type: 'jump', role: p.role, x: p.x, y: p.y }) }
    return false
  }
  if (input.down) p.line = Math.min(a.len, p.line + 3 * C.DT)
  p.vx = (p.vx + dir * C.SWING_ACCEL * C.DT) * (dir ? 1 : 0.996); p.vy += C.GRAVITY * C.HOOK_GRAVITY * C.DT
  let nx = p.x + p.vx * C.DT, ny = p.y + p.vy * C.DT
  const dx = nx - a.x, dy = ny - C.BODY_H / 2 - a.y, d = hypot(dx, dy)
  if (d > p.line) {
    const ux = dx / d, uy = dy / d, out = p.vx * ux + p.vy * uy, back = Math.min(C.ROPE_CAP, d - p.line)
    nx -= ux * back; ny -= uy * back
    if (out > 0) { p.vx -= out * ux; p.vy -= out * uy }
  }
  const v = hypot(p.vx, p.vy); if (v > C.HOOK_SPEED) { p.vx *= C.HOOK_SPEED / v; p.vy *= C.HOOK_SPEED / v }
  tug(w, p, nx - p.x, 0); if (Math.abs(p.x - nx) > 1e-3) p.vx *= -0.3
  tug(w, p, 0, ny - p.y); if (Math.abs(p.y - ny) > 1e-3) p.vy = 0
  if (p.grounded) { p.grip = ''; return false }
  return true
}

function stepPlayer(w: World, p: PlayerState, input: Readonly<Input>, events: GameEvent[], roped: boolean, state: GameState, push: Push): void {
  const pressed = input.jump && !p.jumpHeld, held = p.grip
  p.jumpHeld = input.jump
  p.jumpBuffer = pressed ? C.JUMP_BUFFER_TICKS : Math.max(0, p.jumpBuffer - 1)
  let dir = (input.right ? 1 : 0) - (input.left ? 1 : 0)
  if (dir) p.facing = dir > 0 ? 1 : -1

  const hooked = held !== '' && w.map.barriers[held]?.kind !== 'ring'
  if (hooked && swingOn(w, p, input, pressed, events, state)) return
  if (pressed && !held && !p.grounded && !p.coyote && !p.climbing && !w.flip) {
    const id = hookFor(w.map, state, p), a = id ? anchorOf(w.map, state, id) : null
    if (a) { Object.assign(p, { grip: id, line: Math.max(1.2, hypot(a.x - p.x, a.y - p.y + C.BODY_H / 2)), jumpBuffer: 0, rising: false, flung: false, hang: 0 }); events.push({ type: 'grip', role: p.role, x: p.x, y: p.y }); return }
  }
  if (held && !hooked) {
    // Đang bám vòng: đứng yên và giữ được dây cho bạn; nhảy thì phóng đi, bấm xuống hoặc vòng rơi thì buông.
    p.brace = false; p.jumpBuffer = 0
    if (!pressed && !input.down && ringUp(w.map, state, held)) { p.vx = p.vy = 0; p.hang = 0; p.brace = true; return }
    p.grip = ''
    if (pressed && !input.down) { p.vx = dir * C.RUN_SPEED; p.vy = -C.RING_JUMP; p.rising = true; events.push({ type: 'jump', role: p.role, x: p.x, y: p.y }) }
  }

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

  if (p.grounded) p.flung = false
  const accel = (p.grounded ? (onIce(w, p) ? C.ICE_ACCEL : C.GROUND_ACCEL) : p.flung ? C.FLING_ACCEL : C.AIR_ACCEL) * C.DT
  const wet = push.sea !== null, target = dir * (wet && !p.grounded ? C.SWIM_SPEED : C.RUN_SPEED) + (p.brace ? 0 : push.dx) // ghì chân thì gió không xô được
  if (wet) p.flung = false
  if (push.lift !== null && push.lift < 0) { p.grounded = false; p.rising = false }
  if (p.hang) p.vx = Math.max(-C.SWING_MAX, Math.min(C.SWING_MAX, p.vx * (dir ? 0.997 : 0.98) + dir * C.SWING_ACCEL * C.DT))
  else if (p.flung) { if (dir && p.vx * dir < C.RUN_SPEED) p.vx += dir * accel; if (push.dx) p.vx += Math.max(-1, Math.min(1, push.dx - p.vx)) * C.DRIFT_ACCEL * C.DT }
  else p.vx = p.vx < target ? Math.min(target, p.vx + accel) : Math.max(target, p.vx - accel)

  p.coyote = p.grounded ? C.COYOTE_TICKS : Math.max(0, p.coyote - 1)
  if (p.jumpBuffer && p.coyote && !ridersOf(w, p).length) {
    p.vy = -C.JUMP_SPEED
    p.grounded = false; p.rising = true; p.coyote = 0; p.jumpBuffer = 0
    events.push({ type: 'jump', role: p.role, x: p.x, y: p.y })
  }
  // Nổi gần mặt soda mà giữ nhảy thì phóng lên khỏi mặt.
  else if (wet && input.jump && !p.grounded && p.y - C.BODY_H / 2 - push.sea! < 0.35 && p.vy < 0) { p.vy = -C.SWIM_LEAP; p.rising = false }
  if (p.rising && !input.jump && p.vy < -C.JUMP_CUT_SPEED) p.vy = -C.JUMP_CUT_SPEED

  moveX(w, p, p.vx * C.DT)

  if (p.grounded) {
    const floor = floorBetween(w, p.role, p.x, p.y, p.y + C.STEP_UP, true, p)
    if (floor !== null) { p.y = floor; p.vy = 0; return }
    p.grounded = false
  }
  const v0 = p.vy
  const goal = wet ? (input.jump ? -C.SWIM_UP : input.down ? C.SWIM_UP : -1.2) : push.lift
  p.vy = goal === null || v0 < -C.SWIM_LEAP + 1 ? Math.min(C.MAX_FALL, v0 + C.GRAVITY * C.DT) : v0 < goal ? Math.min(goal, v0 + C.GRAVITY * C.DT) : Math.max(goal, v0 - C.LIFT_ACCEL * C.DT)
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
      if (p.vy > 6) events.push({ type: 'land', role: p.role, x: p.x, y: p.y, v: p.vy, h: Math.max(0, p.y - p.top) })
      p.vy = 0
    } else p.y = ny
  }
}

const CALM: Push = { dx: 0, lift: null, sea: null }
/** Những món tác động thẳng lên cách người chơi di chuyển. */
const TOYS = ['gravity', 'wind', 'belt', 'boat', 'magnet', 'goo', 'warp', 'tank', 'cabin'] as const

/** Đi trên trần: chạy đúng luật cũ trong một thế giới lật ngược theo chiều dọc. */
function ceilingWalk(w: World, p: PlayerState, key: Readonly<Input>, events: GameEvent[], state: GameState): void {
  const H = w.map.tiles.length, flip = () => { p.y = H - p.y + C.BODY_H; p.vy = -p.vy }, push = pushOn(w, state, p), n = events.length
  flip()
  stepPlayer({ ...w, flip: H, movers: [], planks: [], crates: [], players: [], stack: false }, p, key, events, false, state, { dx: push.dx, lift: push.lift === null ? null : -push.lift, sea: null })
  flip()
  for (const e of events.slice(n)) if ('role' in e) e.y = p.y - C.BODY_H
}
/** Phòng vừa dừng lại: nhích ra khỏi tường nếu thân người lỡ chạm. */
function land(w: World, p: PlayerState, state: GameState): void {
  // Đất của phòng chỉ hiện lại ở nhịp sau khi dừng hẳn.
  const b = w.map.barriers[p.grip.slice(1)] as Extract<LevelMap['barriers'][string], { kind: 'cabin' }>, { at } = state.movers[p.grip.slice(1)]!
  if (at > 0 && at - C.DT / b.seconds * 1.5 < C.CABIN_MOVE) return
  p.grip = ''; p.vx = p.vy = 0
  for (let r = 0; r <= 24; r++) for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]] as const) if (overlapTop(w, p.role, p.x + dx * r * 0.1, p.y + dy * r * 0.1) === null) { p.x += dx * r * 0.1; p.y += dy * r * 0.1; return }
}
function stuckIn(w: World, p: PlayerState, state: GameState, events: GameEvent[]): boolean {
  if (p.stuck < 0) p.stuck++
  const goo = all(w.map, 'goo')
  if (!goo.length) return false
  if (p.stuck > 0) {
    const mate = state.players.some((q) => q !== p && !q.dead && q.stuck <= 0 && Math.abs(q.x - p.x) < C.FREE_REACH && Math.abs(q.y - p.y) < 1.6)
    if (!--p.stuck || mate) { p.stuck = -C.FREE_TICKS; events.push({ type: 'free', role: p.role, x: p.x, y: p.y }); return false }
    return true
  }
  if (p.stuck === 0 && goo.some(([id, b]) => live(state, id) && p.x > b.x && p.x < b.x + b.w && p.y > b.y && p.y - C.BODY_H < b.y + b.h)) { p.stuck = C.STUCK_TICKS; p.climbing = false; events.push({ type: 'stuck', role: p.role, x: p.x, y: p.y }); return true }
  return false
}
/** Ngập đầu thì hết hơi dần. Nước không làm khó được nhân vật nước, và đứng sát bạn ấy cũng thở được. */
function breathe(map: LevelMap, state: GameState, p: PlayerState): void {
  const head = p.y - C.BODY_H + 0.25, sea = surface(map, state, p.x, head)
  const ok = sea === null || head < sea || p.role === 'water' || state.players.some((q) => q.role === 'water' && !q.dead && hypot(q.x - p.x, q.y - p.y) < C.AIR_SHARE) || all(map, 'vent').some(([, v]) => Math.abs(v.x - p.x) < 1.1 && v.y > head && v.y - head < 7)
  p.air = ok ? Math.min(C.AIR_TICKS, p.air + 10) : p.air - 1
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
  const toys = TOYS.some((k) => all(map, k).length)
  const before = roped ? state.players.map(({ x, y }) => ({ x, y })) : []
  for (const p of state.players) {
    if (p.dead) continue
    const key = inputs[p.role] ?? NO_INPUT
    if (map.toss && key.down && p.grounded && p.stuck <= 0 && !isHatch(w, Math.floor(p.x), Math.round(p.y))) for (const q of ridersOf(w, p)) {
      const dir = (key.right ? 1 : 0) - (key.left ? 1 : 0)
      fling(w, q, C.TOSS_UP, dir * C.TOSS_SIDE); events.push({ type: 'toss', role: q.role, x: q.x, y: q.y })
    }
    if (toys) {
      if (carried(p)) { p.jumpHeld = key.jump; land(w, p, state); continue }
      if (p.grip[0] === '#') p.grip = ''
      // Vùng trọng lực ngược: đổi chiều là rơi về phía bên kia.
      const up = upside(map, state, p)
      if (up !== p.up) Object.assign(p, { up, grounded: false, climbing: false, rising: false, flung: false, coyote: 0, grip: '' })
      const m = magnetFor(map, state, p)
      if (m) {
        if (p.grip !== m.id) events.push({ type: 'grip', role: p.role, x: p.x, y: p.y })
        const dx = m.x - p.x, dy = m.y - p.y, d = hypot(dx, dy), v = Math.min(1, (C.MAGNET_PULL * C.DT) / (d || 1))
        Object.assign(p, { grip: m.id, vx: 0, vy: 0, grounded: false, climbing: false, hang: 0, rising: false, flung: false, jumpHeld: key.jump, jumpBuffer: 0 })
        tug(w, p, dx * v, 0); tug(w, p, 0, dy * v); continue
      }
      const was = map.barriers[p.grip]
      if (was?.kind === 'magnet') { const far = hypot(was.to.x - was.x, was.to.y - was.y) || 1; p.vx = (state.movers[p.grip]!.wait * was.speed * (was.to.x - was.x)) / far; p.grip = ''; p.flung = true }
      if (stuckIn(w, p, state, events)) { p.jumpHeld = key.jump; p.vx = 0; stepPlayer(w, p, NO_INPUT, events, roped, state, CALM); continue }
      if (p.cool && !key.down) p.cool--
      if (key.down && !p.cool && p.grounded && !p.up) { const gate = all(map, 'warp').find(([id, b]) => live(state, id) && Math.abs(p.x - b.x) < 0.6 && Math.abs(p.y - b.y) < 0.1); if (gate) { const { to } = gate[1]; Object.assign(p, { x: to.x, y: to.y, vx: 0, vy: 0, cool: 10 }); events.push({ type: 'warp', role: p.role, x: p.x, y: p.y }); continue } }
      if (up) { ceilingWalk(w, p, key, events, state); continue }
    }
    const riders = ridersOf(w, p), { x, y } = p
    stepPlayer(w, p, key, events, roped, state, toys ? pushOn(w, state, p) : CALM)
    for (const q of riders) shift(w, q, p.x - x, p.y - y)
    if (p.hang === 2) climbRope(map, state, p, pull)
  }
  if (map.balls) touchBalls(map, state, (p) => { const k = inputs[p.role] ?? NO_INPUT; return p.stuck > 0 ? 0 : (k.right ? 1 : 0) - (k.left ? 1 : 0) }, pull, (p, vx) => fling(w, p, 1.3, vx), events)
  if (roped) pullRopes(map, state, before, pull)
  else for (const p of state.players) p.hang = 0
  for (const [id, b] of Object.entries(map.barriers)) {
    if (b.kind === 'seesaw' && b.launch) {
      const mid = b.x + b.w / 2, k = b.power ? plankOf(b, state.movers[id]!.at) : null, on = (p: { x: number; y: number }) => p.x > b.x && p.x < b.x + b.w && (k ? Math.abs(p.y - plankY(k, p.x)) < 0.3 : Math.abs(p.y - b.y) < b.drop + 0.5)
      for (const e of [...events]) if (e.type === 'land' && on(e)) for (const p of state.players) if (p.role !== e.role && !p.dead && p.grounded && on(p) && (p.x - mid) * (e.x - mid) < 0) { fling(w, p, b.power ? Math.min(b.launch, Math.max(1.5, b.power * e.h! * (1 + 0.35 * ridersOf(w, state.players.find((q) => q.role === e.role)!).length))) : b.launch, p.x > mid ? C.SEESAW_SIDE : -C.SEESAW_SIDE); events.push({ type: 'spring', role: p.role, x: p.x, y: p.y }) }
    } else if (b.kind === 'spring' && (state.signals[id]?.on ?? true)) {
      for (const p of state.players) if (!p.dead && p.grounded && Math.abs(p.y - b.y) < EPS && p.x > b.x && p.x < b.x + b.w) { fling(w, p, b.up, b.side ?? p.vx); events.push({ type: 'spring', role: p.role, x: p.x, y: p.y }) }
    } else if (b.kind === 'tramp' && live(state, id)) {
      const on = (p: { x: number; y: number }) => Math.abs(p.y - b.y) < EPS && p.x > b.x && p.x < b.x + b.w
      // `line` âm: đang nảy trên bạt. Người để mặc cho nảy thì không hất bạn nữa, nếu không cả đội nảy mãi không dừng.
      for (const p of state.players) if (p.grounded && p.line < 0 && !on(p)) p.line = 0
      for (const e of [...events]) if (e.type === 'land' && on(e)) {
        const idle = state.players.some((p) => p.role === e.role && p.line < 0 && !inputs[p.role]?.jump)
        const fell = e.h!
        for (const p of state.players) if (!p.dead && p.grounded && !p.up && on(p)) {
          const self = p.role === e.role, up = self ? Math.min(b.max * 0.6, fell * 0.8 + (inputs[p.role]?.jump ? 2.2 : 0)) : Math.min(b.max, fell + 3)
          if (up < 1 || (!self && idle)) { if (self) p.line = 0; continue }
          const { vx } = p; fling(w, p, up, vx); p.flung = false; p.line = -1; events.push({ type: 'spring', role: p.role, x: p.x, y: p.y })
        }
      }
    } else if (b.kind === 'ring' && ringUp(map, state, id)) {
      for (const p of state.players) if (!p.dead && !p.grip && !p.grounded && !p.climbing && p.vy > -5 && !inputs[p.role]?.down && hypot(p.x - b.x, p.y - C.BODY_H - b.y) < C.RING_REACH && overlapTop(w, p.role, b.x, b.y + C.BODY_H) === null) {
        Object.assign(p, { x: b.x, y: b.y + C.BODY_H, vx: 0, vy: 0, hang: 0, rising: false, flung: false, brace: true, grip: id }); events.push({ type: 'grip', role: p.role, x: p.x, y: p.y })
      }
    }
  }
  // Bị dây giật khỏi vòng thì buông tay.
  for (const p of state.players) { const b = p.grip ? map.barriers[p.grip] : undefined; if (b?.kind === 'ring' && hypot(p.x - b.x, p.y - C.BODY_H - b.y) > 0.05) { p.grip = ''; p.brace = false } }
  for (const p of state.players) {
    p.top = p.grounded || p.climbing || p.grip || p.hang ? p.y : Math.min(p.top, p.y)
    if (p.dead) continue
    if (toys) breathe(map, state, p)
    const cause = p.y - C.BODY_H > map.tiles.length ? 'fall' : p.air <= 0 ? 'air' : touchedHazard(w, p)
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
  if (!guess && state.fog !== null) for (const p of state.players) if (!p.dead && caught(map, p, state.fog)) { p.dead = died = true; p.atExit = false; events.push({ type: 'death', role: p.role, x: p.x, y: p.y, cause: 'fog' }) }
  if (!guess && map.balls) for (const p of state.players) if (!p.dead && ballHits(map, state, p)) { p.dead = died = true; p.atExit = false; events.push({ type: 'death', role: p.role, x: p.x, y: p.y, cause: 'ball' }) }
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

function caught(map: LevelMap, p: PlayerState, at: number): boolean {
  const c = map.fog?.chase
  if (!c) return p.y > at + 0.35
  return p.y > c.top && p.y - C.BODY_H < c.bottom && (map.fog!.to > map.fog!.from ? p.x < at : p.x > at)
}

/** Đang đứng trên miệng thang hoặc đang leo: có thể bấm "xuống". */
export const canDescend = (map: LevelMap, p: PlayerState): boolean =>
  p.climbing || (p.grounded && isHatch(STATIC(map), Math.floor(p.x), Math.round(p.y)))
