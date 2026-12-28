// Lời giải mẫu dùng để KIỂM THỬ: tạo ra input như người bấm nút, không can thiệp vào trạng thái. Không có trong bản phát hành.
import { createState, HAZARD_ROLE, moverPos, step, tileAt, type GameEvent, type GameState, type Input, type LevelMap, type PlayerState, type Role } from '@trio/game-core'

export interface Goal { x: number; y: number; /** Đứng yên chờ tới khi điều kiện đúng. */ until?: (s: GameState) => boolean; /** Nhảy tại chỗ khi tới nơi. */ hop?: boolean; /** Đẩy hộp thay vì nhảy qua. */ push?: boolean }
export type Phase = Partial<Record<Role, Goal[]>>
export const at = (x: number, y: number, extra: Omit<Goal, 'x' | 'y'> = {}): Goal => ({ x, y, ...extra })

function drive(map: LevelMap, s: GameState, p: PlayerState, g: Goal): Input {
  const out: Input = { left: false, right: false, jump: false, down: false }
  if (g.until && p.grounded) return out
  let x = g.x
  if (Math.abs(p.y - g.y) > 0.45 && !g.hop && !g.until) {
    // Khác tầng: tìm thang gần nhất nối hai tầng.
    const lo = Math.min(p.y, g.y), hi = Math.max(p.y, g.y), cols: number[] = []
    for (let c = 0; c < map.tiles[0]!.length; c++) { let ok = true; for (let y = Math.round(lo); y < Math.round(hi); y++) if (tileAt(map, c, y) !== 'H') ok = false; if (ok) cols.push(c + 0.5) }
    const ladder = cols.sort((a, b) => Math.abs(a - p.x) - Math.abs(b - p.x))[0]
    if (ladder !== undefined && (p.grounded || p.climbing)) {
      x = ladder
      if (Math.abs(p.x - ladder) < 0.2) { if (g.y < p.y) out.jump = p.climbing || !p.jumpHeld; else out.down = true; return out }
    }
  }
  const dx = x - p.x, dir = Math.abs(dx) < 0.12 ? 0 : Math.sign(dx)
  out.left = dir < 0; out.right = dir > 0
  if (p.climbing) { if (p.y > g.y + 0.02) out.jump = true; return out }
  if (!p.grounded) { out.jump = p.vy < 0; return out }
  if (dir) {
    const ax = p.x + dir * 0.55, role = HAZARD_ROLE[tileAt(map, Math.floor(ax), Math.floor(p.y + 0.5))]
    const bridged = Object.entries(map.barriers).some(([id, b]) => b.kind === 'bridge' && s.barriers[id]! >= 0.5 && ax >= b.x && ax < b.x + b.w && Math.abs(b.y - p.y) < 0.4)
    const crate = !g.push && s.crates.some((c) => (c.x - p.x) * dir > 0 && Math.abs(c.x - p.x) < 1.6 && Math.abs(c.y - p.y) < 0.5 && Math.abs(dx) > 1)
    const gap = tileAt(map, Math.floor(ax), Math.round(p.y)) === '.' && !Object.entries(map.barriers).some(([id, b]) => { if (b.kind !== 'mover') return false; const m = moverPos(b, s.movers[id]!.at); return Math.abs(m.y - p.y) < 0.4 && ax > m.x - 0.1 && ax < m.x + b.w + 0.1 })
    out.jump = !p.jumpHeld && (gap || (!!role && role !== p.role && !bridged) || crate)
  } else if (g.hop) out.jump = !p.jumpHeld
  return out
}

export interface Run { inputs: Partial<Record<Role, Input>>[]; events: { tick: number; event: GameEvent }[]; state: GameState; marks: number[]; stuck: string | null }
/** Chơi lần lượt từng giai đoạn; mỗi giai đoạn xong khi mọi người có việc trong đó đã tới nơi. */
export function play(map: LevelMap, team: readonly Role[], phases: Phase[], maxTicksPerPhase = 1800, state: GameState = createState(map, team)): Run {
  const run: Run = { inputs: [], events: [], state, marks: [], stuck: null }
  const last: Partial<Record<Role, Goal>> = {}
  for (const [n, phase] of phases.entries()) {
    const queue = Object.fromEntries(team.map((r) => [r, [...(phase[r] ?? [])]])) as Record<Role, Goal[]>
    let ticks = 0
    for (;;) {
      if (state.phase === 'LEVEL_COMPLETE') return run
      const inputs: Partial<Record<Role, Input>> = {}
      for (const p of state.players) {
        const q = queue[p.role]
        while (q[0]) {
          const g = q[0], there = g.until ? g.until(state) : Math.abs(p.x - g.x) < 0.2 && (g.hop ? !p.grounded && p.vy > 0 : p.grounded && Math.abs(p.y - g.y) < 0.4)
          if (!there) break
          // Nhảy hay chờ xong thì đứng lại ở chỗ vừa rồi, không lặp lại.
          last[p.role] = { x: p.x, y: g.hop ? g.y : p.y }; if (!g.until && !g.hop) last[p.role] = g
          q.shift()
        }
        const g = q[0] ?? last[p.role]
        inputs[p.role] = g ? drive(map, state, p, g) : { left: false, right: false, jump: false, down: false }
      }
      if (team.every((r) => !queue[r].length)) break
      if (++ticks > maxTicksPerPhase || state.phase === 'PLAYER_DIED') { run.stuck = `giai đoạn ${n}, ${state.phase} ${state.failed ?? ''}: ${state.players.map((p) => `${p.role} (${p.x.toFixed(2)}, ${p.y.toFixed(2)})`).join(' ')}`; return run }
      run.inputs.push(inputs)
      for (const event of step(map, state, inputs)) run.events.push({ tick: state.tick, event })
    }
    run.marks.push(state.tick)
  }
  return run
}

/**
 * Một người chơi tự động khi chơi mạng: chỉ thấy những gì máy của mình thấy, và chỉ bấm nút của mình.
 * `see` nhận từng nhịp server đã chốt (để biết đồng đội làm tới đâu), `press` chọn nút theo trạng thái đang hiện.
 */
export class Pilot {
  private n = 0
  private queue: Partial<Record<Role, Goal[]>> = {}
  private last: Goal | null = null
  private map: LevelMap
  private team: readonly Role[]
  private me: Role
  private phases: Phase[]
  constructor(map: LevelMap, team: readonly Role[], me: Role, phases: Phase[]) { this.map = map; this.team = team; this.me = me; this.phases = phases; this.load() }
  private load() { this.queue = Object.fromEntries(this.team.map((r) => [r, [...(this.phases[this.n]?.[r] ?? [])]])) }
  private reach(s: GameState, role: Role) {
    const q = this.queue[role]!, p = s.players.find((x) => x.role === role)!
    for (let g = q[0]; g; g = q[0]) {
      if (!(g.until ? g.until(s) : Math.abs(p.x - g.x) < 0.25 && (g.hop ? !p.grounded && p.vy > 0 : p.grounded && Math.abs(p.y - g.y) < 0.4))) return
      if (role === this.me) this.last = !g.until && !g.hop ? g : { x: p.x, y: g.hop ? g.y : p.y }
      q.shift()
    }
  }
  see(s: GameState) {
    for (const r of this.team) if (r !== this.me) this.reach(s, r)
    this.next()
  }
  private next() {
    if (this.n < this.phases.length - 1 && this.team.every((r) => !this.queue[r]!.length)) { this.n++; this.load() }
  }
  press(s: GameState): Input {
    this.reach(s, this.me); this.next()
    const p = s.players.find((x) => x.role === this.me)!, g = this.queue[this.me]![0] ?? this.last
    return g ? drive(this.map, s, p, g) : { left: false, right: false, jump: false, down: false }
  }
}

const Y: Record<Role, number> = { fire: 10, water: 14, acid: 18 }, HALL = 6
const EXIT: Record<Role, number> = { fire: 1.9, water: 3.7, acid: 5.5 }
const top = (r: Role) => (s: GameState) => s.players.some((p) => p.role === r && p.y === HALL)
const exits = (team: readonly Role[]): Phase => Object.fromEntries(team.map((r) => [r, [at(EXIT[r], HALL)]]))

export function templeSolution(team: readonly Role[]): Phase[] {
  const [a, b, c] = team as [Role, Role, Role?], z = (['fire', 'water', 'acid'] as const).find((r) => !team.includes(r))
  if (!c) return [
    { [a]: [at(18, Y[a])], [b]: [at(15.3, Y[b]), at(3.5, Y[b])] },
    { [b]: [at(3.5, Y[z!]), at(18, Y[z!])] },
    { [a]: [at(21.9, 18)] },
    { [b]: [at(27.5, 18)] },
    { [a]: [at(24.7, 18)], [b]: [at(27.5, 18, { until: top(b) }), at(31, HALL)] },
    { [a]: [at(27.5, 18), at(27.5, 18, { until: top(a) }), at(12, HALL)], [b]: [at(24.7, HALL)] },
    { [b]: [at(16.5, HALL)] },
    exits(team),
  ]
  return [
    { [a]: [at(18, Y[a])], [b]: [at(18, Y[b])], [c]: [at(18, Y[c])] },
    { [b]: [at(21.9, 18)] },
    { [c]: [at(27.5, 18)] },
    { [b]: [at(24.7, 18)], [c]: [at(27.5, 18, { until: top(c) }), at(31, HALL)] },
    { [a]: [at(27.5, 18), at(27.5, 18, { until: top(a) }), at(12, HALL)], [b]: [at(27.5, 18), at(27.5, 18, { until: top(b) }), at(16.5, HALL)], [c]: [at(29.8, HALL)] },
    { [c]: [at(24.7, HALL)] },
    { [c]: [at(24.7, HALL, { until: (s) => s.signals.gate!.on })] },
    exits(team),
  ]
}

/** Đã gạt cần trên sảnh mà có người tụt xuống: họ đi thang máy tự động lên lại, rồi cả đội làm nốt phần cuối. */
export function templeRegroup(team: readonly Role[], s: GameState): Phase[] {
  const spots = team.length === 2 ? [12, 24.7] : [12, 16.5, 24.7], gate = (x: GameState) => x.signals.gate!.on
  const back = (r: Role): Goal[] => {
    const p = s.players.find((q) => q.role === r)!, floor = [10, 14, 18].reduce((a, y) => (Math.abs(y - p.y) < Math.abs(a - p.y) ? y : a))
    return p.y <= HALL + 0.4 || p.x > 26 ? (p.x > 26 && p.x < 29.2 ? [at(27.5, 18, { until: top(r) }), at(30, HALL)] : []) : [...(p.x < 21.5 ? [at(21.9, floor)] : []), at(27.5, 18), at(27.5, 18, { until: top(r) }), at(30, HALL)]
  }
  const up: Phase = Object.fromEntries(team.map((r) => [r, back(r)]))
  if (gate(s)) return [up, exits(team)]
  // Hộp có thể đang che một nút: mọi người ra hết bên phải (ai kẹt dưới gờ đá thì đẩy hộp mà ra), rồi một người đẩy hộp về đầu gần nhất.
  const clear = (r: Role): Goal[] => { const p = s.players.find((q) => q.role === r)!; return p.y <= HALL + 0.4 && p.x < s.crates[0]!.x ? [at(13, HALL, { push: true }), at(20, HALL)] : [at(20, HALL)] }
  return [
    up, Object.fromEntries(team.map((r) => [r, clear(r)])),
    { [team[0]!]: s.crates[0]!.x > 15 ? [at(13.5, HALL), at(16.6, HALL, { push: true })] : [at(11.6, HALL, { push: true })] },
    Object.fromEntries(team.map((r, i) => [r, [at(spots[i]!, HALL)]])),
    { [team[1]!]: [at(16.5, HALL), at(16.5, HALL, { until: gate })] },
    exits(team),
  ]
}

export function labSolution(team: readonly Role[]): Phase[] {
  const [a, b, c] = team as [Role, Role, Role?], GEM: Record<Role, number> = { fire: 17, water: 19, acid: 21 }, OUT: Record<Role, number> = { fire: 23.5, water: 26, acid: 28.5 }
  const all = (goals: (r: Role) => Goal[]): Phase => Object.fromEntries(team.map((r) => [r, goals(r)]))
  return [
    { [a]: [at(8, 16)], [b]: [at(10.2, 16)], ...(c && { [c]: [at(12.4, 16)] }) },
    all((r) => [at(GEM[r], 16), at(GEM[r], 16, { hop: true })]),
    all(() => [at(22.8, 11)]),
    all(() => [at(22.8, 11, { until: (s) => s.movers.ferry!.at === 1 && s.movers.ferry!.wait > 35 }), at(20.5, 11), at(20.5, 11, { until: (s) => s.movers.ferry!.at === 0 && s.movers.ferry!.wait > 35 }), at(8, 11), at(2.5, 6)]),
    { [a]: [at(9.6, 6)] },
    { [b]: [at(15.4, 6)], ...(c && { [c]: [at(18, 6)] }) },
    all((r) => (r === b ? [] : [at(OUT[r], 6)])),
    { [b]: [at(OUT[b], 6)] },
  ]
}
