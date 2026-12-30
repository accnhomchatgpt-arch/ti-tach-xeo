// Dùng để KIỂM THỬ: tìm nút bấm bằng chính vật lý của game để đi tới một chỗ, rồi ghi lại. Không can thiệp trạng thái. Không có trong bản phát hành.
import { cloneState, createState, step, tilesNow, type GameState, type Input, type LevelMap, type PlayerState, type Role } from '@trio/game-core'

type Keys = Partial<Input>
const pad = (k: Keys = {}): Input => ({ left: false, right: false, jump: false, down: false, ...k })
const MOVES: Input[] = [pad(), pad({ left: true }), pad({ right: true }), pad({ jump: true }), pad({ left: true, jump: true }), pad({ right: true, jump: true }), pad({ down: true })]
/** Mỗi lựa chọn giữ trong từng này nhịp. */
const HOLD = 6
export type Done = (s: GameState, p: PlayerState) => boolean
export interface Spot { x: number; y: number; near?: number; /** Điều kiện khác thay cho việc tới nơi. */ done?: Done }

const solid = (map: LevelMap, x: number, y: number) => (map.tiles[y]?.[x] ?? '#') === '#'
/** Quãng đường tính theo ô tới đích, bỏ qua cửa; chỉ để dẫn hướng cho việc tìm. */
function field(map: LevelMap, x: number, y: number): number[][] {
  const W = map.tiles[0]!.length, H = map.tiles.length, d = Array.from({ length: H }, () => new Array<number>(W).fill(Infinity)), q: [number, number][] = [[Math.floor(x), Math.min(H - 1, Math.ceil(y) - 1)]]
  d[q[0]![1]]![q[0]![0]] = 0
  for (let i = 0; i < q.length; i++) { const [a, b] = q[i]!; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const n = a + u, m = b + v; if (m >= 0 && m < H && n >= 0 && n < W && !solid(map, n, m) && d[m]![n] === Infinity) { d[m]![n] = d[b]![a]! + 1; q.push([n, m]) } } }
  return d
}
/** Hàng đợi ưu tiên đơn giản. */
class Heap<T> { private a: [number, T][] = []; get size() { return this.a.length }
  push(k: number, v: T) { const a = this.a; a.push([k, v]); let i = a.length - 1; while (i) { const p = (i - 1) >> 1; if (a[p]![0] <= a[i]![0]) break; [a[p], a[i]] = [a[i]!, a[p]!]; i = p } }
  pop(): T { const a = this.a, top = a[0]![1], last = a.pop()!; if (a.length) { a[0] = last; let i = 0; for (;;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < a.length && a[c]![0] < a[m]![0]) m = c; if (m === i) break; [a[m], a[i]] = [a[i]!, a[m]!]; i = m } } return top }
}
const clocked = new WeakMap<LevelMap, boolean>()
const drums = new WeakMap<LevelMap, [string, { x: number; y: number; w: number; h: number }, number][]>()
/** Những vật bật tắt theo nhịp, kèm chu kỳ tính bằng giây. */
function beats(map: LevelMap) {
  let out = drums.get(map)
  if (!out) {
    out = []
    for (const [id, b] of Object.entries(map.barriers)) { const m = /"clock":([\d.]+)/.exec(JSON.stringify(map.signals.find((q) => q.id === id || (b.kind === 'cabin' && q.id === b.drive)) ?? null)); if (m) { const c = b as { w?: number; h?: number }; out.push([id, { x: b.x, y: b.y, w: c.w ?? 1, h: c.h ?? 1 }, Number(m[1])]) } }
    drums.set(map, out)
  }
  return out
}
/** `near`: chỉ tính những nền tự chạy ở quanh người này; nền ở xa đang tới đâu thì chưa ảnh hưởng gì. */
const worldKey = (map: LevelMap, s: GameState, fine = 12, near?: PlayerState) => {
  if (!clocked.has(map)) clocked.set(map, JSON.stringify(map.signals).includes('"clock"'))
  let k = ''
  for (const v of Object.values(s.levers)) k += v ? 1 : 0
  for (const v of Object.values(s.barriers)) k += v >= 0.5 ? 1 : 0
  for (const v of Object.values(s.signals)) k += v.on ? 1 : 0
  for (const [id, v] of Object.entries(s.movers)) if (!near || ((b) => (b?.kind === 'hand' ? Math.abs(b.x - near.x) < b.len + 8 && Math.abs(b.y - near.y) < b.len + 5 : b?.kind === 'cabin' ? [b, ...(b.stops ?? [])].some((q) => near.x > q.x - 5 && near.x < q.x + b.w + 5 && near.y > q.y - 4 && near.y < q.y + b.h + 5) : !b || b.kind !== 'mover' || !(b.loop || b.swing || b.orbit) || (Math.min(b.x, b.to.x) - 24 < near.x && Math.max(b.x, b.to.x) + 40 > near.x && Math.min(b.y, b.to.y) - 9 < near.y && Math.max(b.y, b.to.y) + 9 > near.y)))(map.barriers[id]!)) k += `,${Math.round(v.at * fine)}${v.dir > 0 ? '' : '-'}${s.barriers[id] === undefined ? '' : `~${Math.ceil(v.wait / 12)}`}`
  for (const c of s.crates) k += `;${Math.round(c.x * 2)},${Math.round(c.y)}`
  // Quả cầu và phòng biết đi: chỉ kể thứ ở gần.
  for (const b of s.balls) if (b.lost || !near || (Math.abs(b.x - near.x) < 22 && Math.abs(b.y - near.y) < 14)) k += `o${Math.round(b.x * 2)},${Math.round(b.y)},${Math.round(b.vx / 2)}${b.lost ? '-' : ''}`
  // Vật theo nhịp ở xa thì đang bật hay tắt cũng không ảnh hưởng gì tới người này.
  if (near && clocked.get(map)) {
    let t = ''
    for (const [id, b, every] of beats(map)) if (Math.abs(b.x + b.w / 2 - near.x) < (map.barriers[id]!.kind === 'beam' ? 14 : 8) + b.w / 2 && Math.abs(b.y + b.h / 2 - near.y) < 9 + b.h / 2) { const now = `|${every}:${Math.floor((s.time % (every * 60)) / HOLD)}`; if (!t.includes(now)) t += now }
    return k + t
  }
  return clocked.get(map) ? k + `|${Math.floor((s.time % 180) / HOLD)}` : k
}
const bodyKey = (p: PlayerState, q: number) => `${Math.round(p.x * q)},${Math.round(p.y * q)},${Math.round(p.flung ? p.vx : p.vx / 3)},${Math.round(p.vy / 4)},${p.grounded ? 1 : 0}${p.climbing ? 1 : 0}${p.hang}${p.jumpHeld ? 1 : 0}${p.flung ? 1 : 0}${p.grip}${p.up ? '^' : ''}${p.stuck > 0 ? `s${Math.ceil(p.stuck / 60)}` : p.stuck < 0 ? 'f' : ''}${p.line && p.grip ? `l${Math.round(p.line * 2)},${Math.round(p.vx)},${Math.round(p.vy / 2)}` : ''}${p.vy > 14 ? `t${Math.round(p.y - p.top)}` : ''}${p.air < 600 ? `a${Math.ceil(p.air / 60)}` : ''}`
interface Node { s: GameState; from: Node | null; move: number; ticks: number }
const track = (n: Node) => { const out: Input[] = []; for (let k: Node | null = n; k?.from; k = k.from) for (let i = 0; i < HOLD; i++) out.unshift(MOVES[k.move]!); return out }

/** Tìm chuỗi nút để một người tới đích trong khi những người khác làm đúng theo `others`. */
export function route(map: LevelMap, start: GameState, role: Role, to: Spot, others: Partial<Record<Role, Input[]>>, limit = 60000, keep: Partial<Record<Role, Input>> = {}, local = false): Input[] | null {
  const far = field({ ...map, tiles: tilesNow(map, start) }, to.x, to.y), i = start.players.findIndex((p) => p.role === role), near = to.near ?? 0.3
  const done: Done = to.done ?? ((_, p) => p.grounded && Math.abs(p.vx) < 0.01 && Math.abs(p.x - to.x) < near && Math.abs(p.y - to.y) < 0.35)
  const guess = (p: PlayerState) => { const x = Math.floor(p.x), y = Math.min(map.tiles.length - 1, Math.max(0, Math.ceil(p.y - 0.01) - 1)); return ((far[y]?.[x] ?? 99) === Infinity ? 99 : far[y]?.[x] ?? 99) * 10 + Math.abs(p.x - to.x) }
  const heap = new Heap<Node>(), seen = new Set<string>()
  heap.push(0, { s: cloneState(start), from: null, move: 0, ticks: 0 })
  while (heap.size && seen.size < limit) {
    const n = heap.pop()
    if (done(n.s, n.s.players[i]!)) return track(n)
    for (let m = 0; m < MOVES.length; m++) {
      const s = cloneState(n.s); let ok = true
      for (let k = 0; k < HOLD && ok; k++) {
        const inputs: Partial<Record<Role, Input>> = { ...keep, [role]: MOVES[m]! }
        for (const [r, t] of Object.entries(others) as [Role, Input[]][]) if (r !== role) inputs[r] = t[n.ticks + k] ?? keep[r] ?? MOVES[0]!
        step(map, s, inputs)
        ok = s.phase === 'PLAYING' || s.phase === 'LEVEL_READY' || s.phase === 'LEVEL_COMPLETE'
      }
      if (!ok) continue
      const p = s.players[i]!, key = bodyKey(p, 5) + worldKey(map, s, 12, local ? p : undefined)
      if (seen.has(key)) continue
      seen.add(key)
      heap.push(n.ticks + HOLD + guess(p) * 2.5, { s, from: n, move: m, ticks: n.ticks + HOLD })
    }
  }
  return null
}

/** Một người có thể tự tới cửa của mình khi những người khác đứng yên không? Duyệt mọi chỗ tới được. */
export function alone(real: LevelMap, team: readonly Role[], role: Role, limit = 400000): { exit: boolean; whole: boolean; spots: number } {
  // Coi như tia chớp luôn ở lúc tắt: dễ hơn thật, nên nếu vẫn không thoát được thì chắc chắn không thoát được.
  const map: LevelMap = { ...real, signals: JSON.parse(JSON.stringify(real.signals).replace(/\{"clock"[^}]*\}/g, '{"all":[]}')) as LevelMap['signals'] }
  const start = createState(map, team), i = team.indexOf(role), seen = new Set<string>(), stack = [start]
  while (stack.length) {
    if (seen.size > limit) return { exit: false, whole: false, spots: seen.size }
    const from = stack.pop()!
    for (const m of MOVES) {
      const s = cloneState(from); let ok = true
      for (let k = 0; k < HOLD && ok; k++) { step(map, s, { [role]: m }); if (s.players[i]!.atExit) return { exit: true, whole: true, spots: seen.size }; ok = s.phase === 'PLAYING' || s.phase === 'LEVEL_READY' }
      const key = bodyKey(s.players[i]!, 3) + worldKey(map, s, Object.keys(s.movers).length > 2 ? 2 : 5)
      if (ok && !seen.has(key)) { seen.add(key); stack.push(s) }
    }
  }
  return { exit: false, whole: true, spots: seen.size }
}

/** Như `alone` nhưng tính từ một cờ: một mình `role` có tới được `goal` không, khi các bạn đứng yên. Chết hoặc rơi thì coi như hết đường. */
export function lonely(real: LevelMap, from: GameState, role: Role, goal: (p: PlayerState, s: GameState) => boolean, limit = 400000): { hit: boolean; whole: boolean; spots: number } {
  // Tia chớp coi như luôn tắt, khói coi như chưa dâng: dễ hơn thật.
  const map: LevelMap = { ...real, signals: JSON.parse(JSON.stringify(real.signals).replace(/\{"clock"[^}]*\}/g, '{"all":[]}')) as LevelMap['signals'] }
  delete map.fog
  const i = from.players.findIndex((p) => p.role === role), seen = new Set<string>(), first = cloneState(from); first.fog = null; first.saved = null
  const stack = [first]
  while (stack.length) {
    if (seen.size > limit) return { hit: false, whole: false, spots: seen.size }
    const at = stack.pop()!
    for (const m of MOVES) {
      const s = cloneState(at); let ok = true
      for (let k = 0; k < HOLD && ok; k++) { step(map, s, { [role]: m }); if (goal(s.players[i]!, s)) return { hit: true, whole: true, spots: seen.size }; ok = s.phase === 'PLAYING' || s.phase === 'LEVEL_READY' }
      const key = bodyKey(s.players[i]!, 2) + worldKey(map, s, 2, s.players[i]!) + s.players.map((p, j) => (j === i ? '' : `/${Math.round(p.x)},${Math.round(p.y)}`)).join('')
      if (ok && !seen.has(key)) { seen.add(key); stack.push(s) }
    }
  }
  return { hit: false, whole: true, spots: seen.size }
}

/** Chơi theo kịch bản. Người chơi gọi theo thứ tự xuất phát '1' '2' '3' hoặc theo nguyên tố. */
export class Script {
  readonly state: GameState
  readonly log: Partial<Record<Role, Input>>[] = []
  readonly map: LevelMap
  readonly team: readonly Role[]
  constructor(map: LevelMap, team: readonly Role[], state = createState(map, team)) { this.map = map; this.team = team; this.state = state }
  role(who: string): Role { return this.team[Number(who) - 1] ?? (who as Role) }
  at(who: string): PlayerState { return this.state.players.find((p) => p.role === this.role(who))! }
  where(): string { return this.state.players.map((p) => `${p.role} (${p.x.toFixed(1)}, ${p.y.toFixed(1)})`).join(', ') + ` ${this.state.phase} ${(this.state.time / 60).toFixed(1)}s${this.state.fog === null ? '' : ` khói ${this.state.fog.toFixed(1)}`}` }
  private tick(given: Partial<Record<Role, Input>>) {
    const inputs = { ...this.keep, ...given }
    if (this.state.phase === 'LEVEL_COMPLETE') return
    this.log.push(inputs); step(this.map, this.state, inputs)
    if (this.state.phase === 'PLAYER_DIED') throw new Error(`có người chết: ${this.where()}`)
  }
  spot(to: string | [number, number] | Spot, role: Role): Spot {
    if (Array.isArray(to)) return { x: to[0], y: to[1] }
    if (typeof to !== 'string') return to
    const q = to === 'exit' ? this.map.exits.find((e) => e.role === role) : this.map.sensors[to]
    if (!q) throw new Error(`không có "${to}"`)
    return { x: q.x, y: q.y, near: to === 'exit' ? 0.4 : 0.35, ...(this.map.sensors[to]?.kind === 'lever' && { done: ((was) => (s: GameState) => s.levers[to] !== was)(this.map.sensors[to]!.flip ? this.state.levers[to]! : false) }) }
  }
  /** Mọi người trong `plan` cùng đi tới chỗ của mình; ai tới rồi thì đứng yên. */
  /** Đường bị chặn thì chờ thêm chút rồi thử lại (canh nhịp, chờ cửa), tối đa ngần này lần. */
  patience = 0
  /** Nút những người không có tên trong lệnh vẫn giữ, ví dụ đang ghì dây. */
  private keep: Partial<Record<Role, Input>> = {}
  /** Từ giờ những người này ghì chân mỗi khi không phải đi đâu; gọi không tên thì thôi ghì. */
  brace(...who: string[]): this { if (this.skip < 0) this.keep = Object.fromEntries(who.map((w) => [this.role(w), pad({ down: true })])); return this }
  go(plan: Record<string, string | [number, number] | Spot>): this {
    if (this.skip >= 0) return this
    for (let n = this.patience; n > 0; n--) try { return this.walk(plan) } catch { for (let i = 0; i < 25; i++) this.tick({}) }
    return this.walk(plan)
  }
  private walk(plan: Record<string, string | [number, number] | Spot>): this {
    const tracks: Partial<Record<Role, Input[]>> = {}
    for (const [who, to] of Object.entries(plan)) {
      const role = this.role(who), spot = this.spot(to, role)
      // Mỗi nút giữ 6 nhịp nên có khi không dừng được đúng chỗ; nới thêm một chút.
      const t = route(this.map, this.state, role, spot, tracks, this.limit, this.keep, this.local) ?? (!spot.done && spot.near === this.near ? route(this.map, this.state, role, { ...spot, near: 0.3 }, tracks, this.limit, this.keep, this.local) : null)
      if (!t) throw new Error(`${who} (${role}) không tới được ${JSON.stringify(to)}: ${this.where()}`)
      tracks[role] = t
    }
    const n = Math.max(...Object.values(tracks).map((t) => t.length))
    for (let i = 0; i < n; i++) this.tick(Object.fromEntries(Object.entries(tracks).map(([r, t]) => [r, t[i] ?? this.keep[r as Role] ?? MOVES[0]!])))
    return this
  }
  /** Giữ nguyên các nút (L R J D) tới khi điều kiện đúng. */
  press(keys: Record<string, string>, until: (s: GameState) => boolean, seconds = 20): this {
    if (this.skip >= 0) return this
    const inputs = Object.fromEntries(Object.entries(keys).map(([w, k]) => [this.role(w), pad({ left: k.includes('L'), right: k.includes('R'), jump: k.includes('J'), down: k.includes('D') })]))
    for (let i = 0; !until(this.state); i++) { if (i > seconds * 60) throw new Error(`chờ mãi không xong ${JSON.stringify(keys)}: ${this.where()} ${JSON.stringify(this.state.crates)}`); this.tick(inputs) }
    return this
  }
  /** Nút bấm tính lại mỗi nhịp theo tình hình, như người chơi vừa nhìn vừa bấm. */
  steer(keys: (s: GameState) => Record<string, string>, until: (s: GameState) => boolean, seconds = 20): this {
    if (this.skip >= 0) return this
    for (let i = 0; !until(this.state); i++) { if (i > seconds * 60) throw new Error(`lái mãi không xong: ${this.where()}`); this.press(keys(this.state), ((n) => () => n++ > 0)(0)) }
    return this
  }
  wait(until: (s: GameState) => boolean, seconds = 20): this { return this.press({}, until, seconds) }
  /** Người `top` nhảy lên đầu người `base`. */
  mount(top: string, base: string): this { const b = this.at(base); return this.go({ [top]: { x: b.x, y: b.y - 1.4, near: 0.4, done: (_, p) => p.grounded && Math.abs(p.vx) < 0.01 && Math.abs(p.y - (b.y - 1.4)) < 0.02 && Math.abs(p.x - b.x) < 0.4 } }) }
  /** Chờ lâu dần tới khi đoạn sau chạy trót lọt, dùng cho chỗ phải canh nhịp. */
  timed(run: (s: Script) => void, max = 200): this {
    if (this.skip >= 0) return this
    let why = '', last: Script['log'] = []
    for (let wait = 0; wait <= max; wait += 10) {
      const s = new Script(this.map, this.team, cloneState(this.state)); s.keep = this.keep; s.local = this.local; s.limit = this.limit; s.near = this.near
      try { for (let i = 0; i < wait; i++) s.tick({}); run(s); this.log.push(...s.log); Object.assign(this.state, s.state); return this } catch (e) { why = (e as Error).message; last = s.log }
    }
    this.log.push(...last)
    throw new Error(`không canh được nhịp: ${why}`)
  }
  near = 0.2
  /** Khi tìm đường chỉ xét nền tự chạy và tia theo nhịp ở gần, cho màn thật lớn. */
  local = false
  /** Tìm đường tối đa ngần này trạng thái. */
  limit = 60000
  /** Bỏ qua mọi việc trước cờ này, dùng để chơi tiếp từ một cờ; -1 là không bỏ gì. */
  skip = -1
  /** Chờ cờ thứ n sáng; `onFlag` được báo ngay lúc đó. */
  flag(n: number): this { if (this.skip === n) { this.skip = -1; return this } this.wait((q) => q.flag === n); if (this.skip < 0) this.onFlag?.(n); return this }
  onFlag?: (n: number) => void
  exits(): this {
    if (this.skip >= 0) return this
    this.go(Object.fromEntries(this.team.map((r) => [r, 'exit'])))
    // Vướng nhau thì từng người đi lại.
    for (const r of this.team) if (!this.won && !this.at(r).atExit) this.go({ [r]: 'exit' })
    return this
  }
  /** Về chỗ xuất phát nếu còn đường về. */
  gather(): this {
    for (let n = 0; n < 2; n++) this.team.forEach((r, i) => { const h = this.map.spawns[i]!; try { this.go({ [r]: [h.x, h.y] }) } catch { /* không về được thì thôi */ } })
    return this
  }
  get won() { return this.state.phase === 'LEVEL_COMPLETE' }
}
