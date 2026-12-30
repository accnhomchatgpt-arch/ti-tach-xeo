import { BODY_H, BODY_W, boatPlank, cloneState, DT, handPlank, moverPos, plankOf, plankY, ropeOn, ropePath, step, TICK_RATE, toysOf, type GameEvent, type GameState, type Input, type LevelMap, type Role } from '@trio/game-core'
import { checksum, maskOf, packInput, unpackInput, type Frames } from '@trio/protocol'

/** Đồng đội được vẽ trễ chừng này nhịp (100 ms) để chuyển động luôn mượt. */
const VIEW_DELAY = 6
/** Server im lặng quá 1 giây thì ngừng đoán tiếp. */
const MAX_LEAD = 60
/** Sai lệch được kéo về trong khoảng này (giây). */
const SMOOTH = 0.08
const HISTORY = 90

export interface NetOptions {
  map: LevelMap
  me: Role
  send(last: number, masks: number[]): void
  resync(): void
  /** Đồng hồ theo ms, chỉ để đo nhịp tới sớm hay trễ. */
  now?(): number
}
export interface NetView { state: GameState; prev: GameState; k: number; events: GameEvent[] }

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
/** Số liệu cần làm mượt khi lời đoán được sửa lại: vị trí của mình, nền di chuyển, hộp, rồi tới đồng đội (chỉ hiện khi cõng nhau hay căng dây). */
function dials(s: GameState, me: number): number[] {
  const p = s.players[me]!
  return [p.x, p.y, ...Object.values(s.movers).map((m) => m.at), ...s.crates.flatMap((c) => [c.x, c.y]), ...s.balls.flatMap((b) => [b.x, b.y]), ...s.players.flatMap((q, i) => (i === me ? [] : [q.x, q.y]))]
}
function turn(s: GameState, me: number, by: number[]) {
  const p = s.players[me]!
  let i = 2
  p.x += by[0]!; p.y += by[1]!
  for (const m of Object.values(s.movers)) m.at = clamp(m.at + by[i++]!, 0, 1)
  for (const c of s.crates) { c.x += by[i++]!; c.y += by[i++]! }
  for (const b of s.balls) { b.x += by[i++]!; b.y += by[i++]! }
  for (const [k, q] of s.players.entries()) if (k !== me) { q.x += by[i++]!; q.y += by[i++]! }
}

/**
 * Chơi qua mạng. Giữ hai thế giới:
 * - `sure`: đúng như server, chỉ tiến khi nhận nút bấm đã chốt của từng nhịp;
 * - `guess`: chạy trước server để nhân vật của mình phản ứng ngay, mỗi lần có tin mới thì dựng lại từ `sure`.
 * Không phụ thuộc hình ảnh hay socket.
 */
export class Netplay {
  sure!: GameState
  guess!: GameState
  private before!: GameState
  private history: GameState[] = []
  private mine = new Map<number, number>()
  private others: Partial<Record<Role, number>> = {}
  private offset: number[] = []
  private events: GameEvent[] = []
  private viewTick = 0
  private acc = 0
  private unsent = 0
  private born = new Map<number, number>()
  private samples: { at: number; lead: number }[] = []
  private crateNear: number[] = []
  private index: number
  private now: () => number
  /** Đang tạm dừng hoặc chưa nhận trạng thái đầu tiên. */
  halted = true
  private stackNear: number[] = []
  private tied = 0
  /** Thống kê để kiểm thử và chẩn đoán. */
  stats = { resyncs: 0, rollbacks: 0, biggestFix: 0 }

  constructor(private o: NetOptions) { this.now = o.now ?? (() => performance.now()); this.index = -1 }

  get tick() { return this.guess.tick }
  /** Đang chờ tin từ server quá lâu. */
  get stalled() { return !this.halted && this.guess.tick - this.sure.tick >= MAX_LEAD }

  /** Nhận toàn bộ trạng thái. `rtt` tính bằng ms, để đoán ban đầu nên chạy trước bao nhiêu. */
  sync(state: GameState, rtt: number) {
    const shown = this.guess ? this.shownDials() : null
    this.index = state.players.findIndex((p) => p.role === this.o.me)
    this.sure = cloneState(state); this.guess = cloneState(state); this.before = cloneState(state)
    this.history = [cloneState(state)]
    this.mine.clear(); this.born.clear(); this.samples = []; this.others = {}; this.unsent = 0; this.acc = 0
    this.viewTick = state.tick - VIEW_DELAY
    this.crateNear = state.crates.map(() => 1)
    this.offset = dials(this.guess, this.index).map(() => 0)
    this.halted = false
    // Chạy trước ngay một đoạn bằng thời gian tin đi và về, để nút bấm đầu tiên tới server kịp lúc.
    const lead = Math.min(MAX_LEAD - 10, Math.ceil((rtt / 1000) * TICK_RATE) + 3)
    for (let i = 0; i < lead; i++) this.forward(0)
    this.flush()
    if (shown) this.absorb(shown)
  }

  frames(q: Frames) {
    if (this.halted || q.t <= this.sure.tick) return
    if (q.a !== undefined && q.m !== undefined) {
      const born = this.born.get(q.a)
      if (born !== undefined) {
        // `lead`: ở thời điểm đó, đồng hồ của mình nên đi trước bao nhiêu thì vừa kịp.
        this.samples.push({ at: born, lead: q.a - q.m - (born / 1000) * TICK_RATE })
        this.samples = this.samples.filter((s) => s.at > born - 2000)
      }
    }
    const shown = this.shownDials(), first = q.t - q.f.length + 1
    if (first > this.sure.tick + 1) { this.askAgain(); return }
    for (const [i, frame] of q.f.entries()) {
      if (first + i <= this.sure.tick) continue
      const inputs: Partial<Record<Role, Input>> = {}
      for (const p of this.sure.players) { const m = maskOf(frame, p.role); inputs[p.role] = unpackInput(m); this.others[p.role] = m }
      for (const e of step(this.o.map, this.sure, inputs)) if (!this.own(e)) this.events.push(e)
      this.history.push(cloneState(this.sure))
      this.mine.delete(this.sure.tick - 1)
    }
    while (this.history.length > HISTORY) this.history.shift()
    for (const t of this.born.keys()) { if (t > this.sure.tick - 60) break; this.born.delete(t) }
    if (q.h !== undefined && q.h !== checksum(this.sure)) { this.askAgain(); return }

    // Dựng lại lời đoán từ trạng thái chính thức cộng những nút mình đã bấm mà server chưa kịp xác nhận.
    const until = Math.max(this.guess.tick, this.sure.tick)
    this.guess = cloneState(this.sure); this.before = cloneState(this.sure)
    while (this.guess.tick < until) { this.before = cloneState(this.guess); step(this.o.map, this.guess, this.guessInputs(this.mine.get(this.guess.tick + 1) ?? 0), true) }
    this.stats.rollbacks++
    this.absorb(shown)
  }

  /** Gọi mỗi khung hình. */
  frame(deltaMs: number, read: () => Input): NetView {
    const dt = Math.min(deltaMs, 250) / 1000
    if (!this.halted) {
      this.acc += dt * this.rate()
      while (this.acc >= DT) {
        this.acc -= DT
        if (this.guess.tick - this.sure.tick >= MAX_LEAD) { this.acc = 0; break }
        this.forward(packInput(read()))
      }
      if (this.unsent >= 2) this.flush()
      this.viewTick += dt * TICK_RATE * (1 + clamp((this.sure.tick - VIEW_DELAY - this.viewTick) * 0.05, -0.5, 1))
      if (Math.abs(this.sure.tick - VIEW_DELAY - this.viewTick) > 40) this.viewTick = this.sure.tick - VIEW_DELAY
      this.viewTick = Math.min(this.viewTick, this.sure.tick)
      const fade = Math.exp(-dt / SMOOTH), slow = Math.exp(-dt / (SMOOTH * 2)), mates = this.offset.length - (this.guess.players.length - 1) * 2
      this.offset = this.offset.map((v, i) => (Math.abs(v) < 0.001 ? 0 : v * (i < mates ? fade : slow)))
    }
    const events = this.events; this.events = []
    return { ...this.compose(dt), events }
  }

  private guessInputs(mask: number): Partial<Record<Role, Input>> {
    // Đồng đội được đoán là vẫn giữ nguyên nút của nhịp gần nhất đã biết.
    return Object.fromEntries(this.guess.players.map((p) => [p.role, unpackInput(p.role === this.o.me ? mask : this.others[p.role] ?? 0)]))
  }

  private forward(mask: number) {
    this.before = cloneState(this.guess)
    for (const e of step(this.o.map, this.guess, this.guessInputs(mask), true)) if (this.own(e)) this.events.push(e)
    this.mine.set(this.guess.tick, mask); this.born.set(this.guess.tick, this.now())
    this.unsent++
  }

  private flush() {
    const masks: number[] = []
    for (let t = this.guess.tick; masks.length < Math.min(40, this.unsent + 6) && this.mine.has(t); t--) masks.unshift(this.mine.get(t)!)
    if (masks.length) this.o.send(this.guess.tick, masks)
    this.unsent = 0
  }

  /** Chỉnh đồng hồ chạy nhanh hay chậm chút ít để nút bấm luôn tới server vừa kịp, dù mạng thay đổi. */
  private rate(): number {
    if (!this.samples.length) return 1
    const target = Math.max(...this.samples.map((s) => s.lead)) + (this.now() / 1000) * TICK_RATE + 1.5
    const diff = target - this.guess.tick - this.acc / DT
    return diff > 20 ? 3 : diff < -20 ? 0 : 1 + clamp(diff * 0.04, -0.1, 0.3)
  }

  private askAgain() { this.stats.resyncs++; this.halted = true; this.o.resync() }

  /** Hành động của chính mình phát hiệu ứng ngay; mọi chuyện khác chờ server xác nhận, nên không bao giờ phát nhầm hay hai lần. */
  private own(e: GameEvent) { return (e.type === 'jump' || e.type === 'land' || (e.type === 'gem' && this.o.map.gems[e.gem]!.role === this.o.me)) && e.role === this.o.me }

  // ---------- Dựng hình ----------
  private shownDials() { return dials(this.guess, this.index).map((v, i) => v + this.offset[i]!) }
  private absorb(shown: number[]) {
    const now = dials(this.guess, this.index), dialed = 2 + Object.keys(this.guess.movers).length
    // Kim đồng hồ chạy vòng từ 1 về 0, phòng biết đi cũng vậy: chênh quá nửa vòng là đã sang vòng mới, không phải lệch.
    const diff = shown.map((v, i) => (i >= 2 && i < dialed && Math.abs(v - now[i]!) > 0.5 ? 0 : v - now[i]!))
    this.stats.biggestFix = Math.max(this.stats.biggestFix, Math.hypot(diff[0]!, diff[1]!))
    // Dịch chuyển lớn là do cả đội làm lại màn: hiện ngay ở chỗ mới.
    this.offset = this.guess.phase !== 'PLAYING' || Math.hypot(diff[0]!, diff[1]!) > 3 ? diff.map(() => 0) : diff.map((d, i) => (Math.abs(d) > (i < diff.length - (this.guess.players.length - 1) * 2 ? 3 : 12) ? 0 : d))
  }

  private rideNear: number[] = []
  private get moving() { const { map } = this.o; return !!map.balls || (['boat', 'hand', 'cabin', 'magnet'] as const).some((k) => toysOf(map, k).length) }
  private riding(p: GameState['players'][number]): boolean {
    const { map } = this.o, s = this.guess, on = (k: { x: number; w: number } & Parameters<typeof plankY>[0] | null) => !!k && p.x > k.x && p.x < k.x + k.w && Math.abs(p.y - plankY(k, p.x)) < 0.08
    if (p.grip[0] === '#' || map.barriers[p.grip]?.kind === 'magnet') return true
    return p.grounded && (toysOf(map, 'boat').some(([id, b]) => on(boatPlank(b, s, id))) || toysOf(map, 'hand').some(([id, b]) => on(handPlank(b, s.movers[id]!.at))) || s.balls.some((b, i) => !b.lost && Math.abs(p.x - b.x) < map.balls![i]!.r && Math.abs(p.y - (b.y - 2 * map.balls![i]!.r)) < 0.08))
  }

  private compose(dt: number): Omit<NetView, 'events'> {
    const { map, me } = this.o, k = this.halted ? 1 : clamp(this.acc / DT, 0, 1)
    const state = cloneState(this.guess), prev = cloneState(this.before)
    turn(state, this.index, this.offset); turn(prev, this.index, this.offset)
    const t = Math.floor(this.viewTick), f = this.viewTick - t
    const a = this.history.find((h) => h.tick === t) ?? this.history.findLast((h) => h.tick <= t) ?? this.history[0]!
    const b = this.history.find((h) => h.tick === a.tick + 1) ?? a
    const lerp = (x: number, y: number) => (Math.abs(y - x) > 1 ? y : x + (y - x) * f)

    const told = state.players.map((p, i) => { const q = prev.players[i]!; return { ...p, x: q.x + (p.x - q.x) * k, y: q.y + (p.y - q.y) * k } })
    state.players.forEach((_, i) => {
      if (i === this.index) return
      // Cả đội vừa về vạch xuất phát: đồng đội cũng về ngay, không nán lại chỗ gặp nạn.
      if (b.resets !== this.guess.resets) return
      const p = a.players[i]!, q = b.players[i]!, shown = { ...q, x: lerp(p.x, q.x), y: lerp(p.y, q.y) }
      // Đồng đội đang đứng trên nền di chuyển thì vẽ theo nền đang hiện, để chân không hụt khỏi nền.
      if (q.grounded) for (const [id, bar] of Object.entries(map.barriers)) if (bar.kind === 'mover') {
        const then = moverPos(bar, q === p ? b.movers[id]!.at : lerp(a.movers[id]!.at, b.movers[id]!.at)), on = moverPos(bar, b.movers[id]!.at)
        if (Math.abs(q.y - on.y) > 0.02 || q.x + BODY_W / 2 <= on.x || q.x - BODY_W / 2 >= on.x + bar.w) continue
        const here = moverPos(bar, prev.movers[id]!.at + (state.movers[id]!.at - prev.movers[id]!.at) * k)
        shown.x += here.x - then.x; shown.y += here.y - then.y
        break
      }
      // Trên cầu bập bênh cũng vậy: chân bám mặt cầu đang hiện.
      if (q.grounded) for (const [id, bar] of Object.entries(map.barriers)) if (bar.kind === 'seesaw' && q.x > bar.x && q.x < bar.x + bar.w) {
        const on = plankY(plankOf(bar, b.movers[id]!.at), q.x)
        if (Math.abs(q.y - on) < 0.06) shown.y = plankY(plankOf(bar, prev.movers[id]!.at + (state.movers[id]!.at - prev.movers[id]!.at) * k), shown.x)
      }
      // Đang đứng trên đồ chơi biết đi (bè, kim, phòng, quả cầu) hoặc bị nam châm hút: theo đúng chỗ món đồ đang hiện.
      if (this.moving) {
        const g = this.guess.players[i]!, w = this.rideNear[i] = clamp((this.rideNear[i] ?? 0) + (this.riding(g) ? dt : -dt) / 0.15, 0, 1), p = told[i]!
        if (w) { shown.x += (p.x - shown.x) * w; shown.y += (p.y - shown.y) * w }
      }
      // Đang cõng nhau thì cả chồng người theo cùng một lời đoán, để chân không trượt khỏi đầu bạn.
      if (map.stack) {
        const g = this.guess.players[i]!, me = this.guess.players[this.index]!, up = Math.abs(Math.abs(g.y - me.y) / BODY_H - Math.round(Math.abs(g.y - me.y) / BODY_H)) < 0.05 && Math.abs(g.y - me.y) > 1
        const w = this.stackNear[i] = clamp((this.stackNear[i] ?? 0) + (up && g.grounded && me.grounded && Math.abs(g.x - me.x) < 1.25 ? dt : -dt) / 0.15, 0, 1), p = told[i]!
        if (w) { shown.x += (p.x - shown.x) * w; shown.y += (p.y - shown.y) * w }
      }
      state.players[i] = shown; prev.players[i] = shown
    })
    // Dây sắp căng thì mọi người trên dây cũng theo cùng một lời đoán, để dây không giật hay dãn trên hình.
    if (ropeOn(map, this.guess)) {
      const g = this.guess.players, waist = (p: { x: number; y: number }) => ({ x: p.x, y: p.y - BODY_H / 2 }), L = map.rope!
      const taut = g.slice(1).some((q, n) => { const path = ropePath(map, waist(g[n]!), waist(q), L * 1.8); return !path || path.slice(1).reduce((d, v, i) => d + Math.hypot(v.x - path[i]!.x, v.y - path[i]!.y), 0) > L * 0.86 })
      const w = this.tied = clamp(this.tied + (taut ? dt : -dt) / 0.2, 0, 1)
      if (w && b.resets === this.guess.resets) state.players.forEach((shown, i) => {
        if (i === this.index) return
        const p = told[i]!
        shown.x += (p.x - shown.x) * w; shown.y += (p.y - shown.y) * w
        if (w > 0.5) { shown.hang = p.hang; shown.grounded = p.grounded }
      })
    }
    // Hộp ở gần mình thì theo lời đoán (đẩy là đi ngay), ở xa thì theo đồng đội đang đẩy nó.
    const mine = this.guess.players[this.index]!
    state.crates.forEach((c, i) => {
      const near = Math.abs(mine.x - this.guess.crates[i]!.x) < 1.4 && Math.abs(mine.y - this.guess.crates[i]!.y) < 1.6
      const w = this.crateNear[i] = clamp(this.crateNear[i]! + (near ? dt : -dt) / 0.2, 0, 1)
      const ca = a.crates[i]!, cb = b.crates[i]!, x = lerp(ca.x, cb.x), y = lerp(ca.y, cb.y)
      for (const s of [c, prev.crates[i]!]) { s.x = x + (s.x - x) * w; s.y = y + (s.y - y) * w }
      if (w < 0.5) c.lost = cb.lost
    })
    map.gems.forEach((g, i) => { if (g.role !== me) state.gems[i] = this.sure.gems[i]! })
    state.players[this.index]!.atExit = this.sure.players[this.index]!.atExit && state.players[this.index]!.atExit
    return { state, prev, k }
  }
}

/** Mọi phím của ba nhân vật đều điều khiển nhân vật của mình khi chơi mạng. */
export const anyOf = (inputs: Input[]): Input => ({ left: inputs.some((i) => i.left), right: inputs.some((i) => i.right), jump: inputs.some((i) => i.jump), down: inputs.some((i) => i.down) })
