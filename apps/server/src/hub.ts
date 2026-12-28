import { randomBytes } from 'node:crypto'
import type { Role } from '@trio/game-core'
import { levels, type LevelId } from '@trio/levels'
import { CODE_CHARS, CODE_LENGTH, levelHash, MAX_PLAYERS, NAME_LENGTH, type ErrorCode, type Match, type RoomView, type Seat, type ServerEvents } from '@trio/protocol'
import { assignRoles, newHistory, type History } from './roles.ts'
import { hashToken, seal, unseal } from './save.ts'
import { Sim } from './sim.ts'

/** Mili giây. Giá trị khởi điểm, chỉnh sau khi đo trên mạng thật. */
export const TIMES = {
  /** Ván đang chơi chờ người rớt mạng bao lâu. */
  pause: 60_000,
  /** Ghế trong phòng chờ giữ bao lâu, đủ để sang Zalo gửi link rồi quay lại. */
  seat: 180_000,
  /** Chủ phòng vắng quá mức này thì người vào sớm nhất tạm làm chủ. */
  host: 10_000,
  load: 30_000,
  /** Đếm ngược trước khi chơi tiếp, để không ai bị bất ngờ. */
  resume: 2_000,
  /** Lời đề nghị chơi lại màn hết hiệu lực sau chừng này. */
  vote: 20_000,
  emptyRoom: 300_000,
  save: 6 * 3_600_000,
}
export const MAX_ROOMS = 200
/** Không nhận được gì từ một máy trong 3 giây thì tạm dừng cả đội. */
const QUIET_TICKS = 180
/** Để cả đội xem cảnh chiến thắng trước khi hiện kết quả. */
const CHEER_TICKS = 100

interface Member { id: string; key: string; name: string; conn: string | null; away: boolean; goneAt: number | null; ready: number; readyBy: number; quiet: boolean; history: History }
interface Room { code: string; members: Member[]; levelId: LevelId; count: number; used: Partial<Record<Role, number>>; match: Match | null; loadLeft: number; host: string; sim: Sim | null; running: boolean; hold: number; votes: Set<string>; voteLeft: number }
interface Save { v: 1; at: number; code: string; levelId: LevelId; count: number; used: Room['used']; match: Match | null; members: Pick<Member, 'id' | 'key' | 'name' | 'history'>[] }

export class Refused extends Error { code: ErrorCode; constructor(code: ErrorCode) { super(code); this.code = code } }
const refuse = (code: ErrorCode): never => { throw new Refused(code) }

export type Send = <K extends keyof ServerEvents>(conn: string, event: K, ...args: Parameters<ServerEvents[K]>) => void
export interface HubOptions { secret: string; send: Send; maxRooms?: number; now?: () => number; random?: () => number }

const hashes = Object.fromEntries(Object.entries(levels).map(([id, file]) => [id, levelHash(file)]))
export const isLevel = (id: unknown): id is LevelId => typeof id === 'string' && Object.hasOwn(levels, id)
/** Bỏ ký tự điều khiển và ký tự ẩn, gộp khoảng trắng. */
const cleanName = (name: string) => [...name.normalize('NFC').replace(/[\p{C}\s]+/gu, ' ').trim()].slice(0, NAME_LENGTH).join('').trim()

const idle = () => ({ sim: null, running: false, hold: 0, votes: new Set<string>(), voteLeft: 0 })

/** Mọi phòng chơi. Không biết gì về mạng: `conn` chỉ là một chuỗi, `send` là cách gửi tới nó. */
export class Hub {
  rooms = new Map<string, Room>()
  private seats = new Map<string, { room: Room; me: Member }>()
  private secret: string
  private maxRooms: number
  private send: Send
  private now: () => number
  private random: () => number
  private lastTick: number

  constructor(o: HubOptions) { this.secret = o.secret; this.maxRooms = o.maxRooms ?? MAX_ROOMS; this.send = o.send; this.now = o.now ?? Date.now; this.random = o.random ?? Math.random; this.lastTick = this.now() }

  create(conn: string, name: string): Seat {
    if (this.seats.has(conn)) refuse('busy')
    if (this.rooms.size >= this.maxRooms) refuse('server-full')
    let code: string
    do code = Array.from({ length: CODE_LENGTH }, () => CODE_CHARS[Math.floor(this.random() * CODE_CHARS.length)]).join(''); while (this.rooms.has(code))
    const room: Room = { code, members: [], levelId: 'temple', count: 0, used: {}, match: null, loadLeft: 0, host: '', ...idle() }
    this.rooms.set(code, room)
    return this.sit(room, conn, name)
  }

  join(conn: string, code: string, name: string): Seat {
    if (this.seats.has(conn)) refuse('busy')
    const room = this.rooms.get(code) ?? refuse('not-found')
    if (room.members.length >= MAX_PLAYERS) refuse('full')
    return this.sit(room, conn, name)
  }

  private sit(room: Room, conn: string, name: string): Seat {
    const token = randomBytes(16).toString('base64url')
    const taken = new Set(room.members.map((m) => m.name))
    let label = cleanName(name)
    for (let i = 1; !label || taken.has(label); i++) label = `${cleanName(name).slice(0, NAME_LENGTH - 2) || 'Người chơi'} ${i}`
    const me: Member = { id: randomBytes(4).toString('hex'), key: hashToken(token), name: label, conn, away: false, goneAt: null, ready: 0, readyBy: 0, quiet: false, history: newHistory() }
    room.members.push(me)
    this.seats.set(conn, { room, me })
    this.push(room, true)
    return { code: room.code, token }
  }

  resume(conn: string, code: string, token: string, sure: boolean, save?: string): Seat {
    if (this.seats.has(conn)) refuse('busy')
    const key = hashToken(token)
    const room = this.rooms.get(code) ?? this.restore(code, key, save) ?? refuse('not-found')
    const me = room.members.find((m) => m.key === key) ?? refuse('not-found')
    if (me.conn) {
      if (!sure) refuse('in-use')
      this.seats.delete(me.conn)
      this.send(me.conn, 'room:replaced')
    }
    // Kết nối mới phải báo đã tải xong màn thì ván mới tiếp tục.
    Object.assign(me, { conn, away: false, quiet: false, goneAt: null, ready: 0, readyBy: this.now() + TIMES.load })
    this.stall(room, me)
    this.seats.set(conn, { room, me })
    this.push(room, true)
    return { code, token }
  }

  /** Server vừa khởi động lại: dựng phòng từ bản lưu do chính server này ký. */
  private restore(code: string, key: string, save?: string): Room | null {
    const s = save ? (unseal(save, this.secret) as Save | null) : null, now = this.now()
    if (!s || s.v !== 1 || s.code !== code || now - s.at > TIMES.save || !s.members.some((m) => m.key === key) || !isLevel(s.levelId) || (s.match && !isLevel(s.match.levelId)) || this.rooms.size >= this.maxRooms) return null
    const room: Room = {
      code, levelId: s.levelId, count: s.count, used: s.used, loadLeft: TIMES.load, host: '', ...idle(),
      // Ván dựng lại từ đầu màn, nên mọi người phải tải xong lại từ đầu.
      match: s.match && s.match.phase !== 'results' ? { ...s.match, phase: 'loading' } : null,
      members: s.members.map((m) => ({ ...m, conn: null, away: false, goneAt: now, ready: 0, readyBy: 0, quiet: false })),
    }
    this.rooms.set(code, room)
    return room
  }

  private at(conn: string) { return this.seats.get(conn) ?? refuse('not-found') }

  leave(conn: string) {
    const { room, me } = this.at(conn)
    this.seats.delete(conn)
    this.remove(room, me)
  }
  private remove(room: Room, me: Member) {
    room.members = room.members.filter((m) => m !== me)
    if (!room.members.length) { this.rooms.delete(room.code); return }
    if (room.match?.roles[me.id] && room.match.phase !== 'results') this.end(room, 'left', me.name)
    this.push(room, true)
  }

  /** Mất kết nối: giữ ghế. */
  drop(conn: string) {
    const seat = this.seats.get(conn)
    if (!seat) return
    this.seats.delete(conn)
    seat.me.conn = null; seat.me.goneAt ??= this.now()
    this.stall(seat.room, seat.me)
    this.push(seat.room)
  }

  away(conn: string, away: boolean) {
    const { room, me } = this.at(conn)
    if (me.away === away && !me.quiet) return
    me.away = away; me.quiet = false; me.goneAt = away ? this.now() : null
    if (away) this.stall(room, me)
    this.push(room)
  }

  level(conn: string, levelId: LevelId) {
    const { room, me } = this.at(conn)
    if (this.host(room) !== me) refuse('not-host')
    if (room.match) refuse('busy')
    room.levelId = levelId
    this.push(room, true)
  }

  start(conn: string, levelId?: LevelId) {
    const { room, me } = this.at(conn)
    if (this.host(room) !== me) refuse('not-host')
    if (room.match && room.match.phase !== 'results') refuse('busy')
    // Người đang vắng không bị tính vào đội; họ vẫn giữ ghế và chơi từ ván sau.
    const team = room.members.filter((m) => m.goneAt === null)
    if (team.length < 2) refuse('too-few')
    if (levelId) room.levelId = levelId
    const { roles, slots } = assignRoles(team.map((m) => m.history), room.used, this.random)
    team.forEach((m, i) => {
      const role = roles[i]!, h = m.history
      h.roles[role] = (h.roles[role] ?? 0) + 1; h.slots[slots.indexOf(role)]!++; h.last = role
      room.used[role] = (room.used[role] ?? 0) + 1
    })
    room.match = { n: ++room.count, phase: 'loading', levelId: room.levelId, roles: Object.fromEntries(team.map((m, i) => [m.id, roles[i]!])), slots }
    room.loadLeft = TIMES.load
    Object.assign(room, idle())
    this.push(room, true)
  }

  ready(conn: string, n: number, hash: string) {
    const { room, me } = this.at(conn), { match } = room
    if (!match || match.n !== n || !match.roles[me.id]) return
    if (hash !== hashes[match.levelId]) refuse('old-client')
    me.ready = n
    if (match.phase === 'loading' && this.team(room).every((m) => m.ready === n)) {
      match.phase = 'playing'
      room.sim = new Sim(match.levelId, match.slots)
      if (!this.missing(room).length) { this.run(room); return }
    }
    this.push(room)
    // Tải lại trang ở màn kết quả hay giữa ván: gửi ngay để có cảnh mà vẽ.
    if (room.sim && !room.running) this.sync(room, me)
  }

  // ---------- Ván đang chơi ----------
  private sync(room: Room, m: Member) { if (m.conn) this.send(m.conn, 'game:sync', { n: room.match!.n, state: room.sim!.state }) }
  /** Bắt đầu hoặc chơi tiếp: mọi máy nhận cùng một trạng thái rồi mới chạy. */
  private run(room: Room) {
    room.running = true
    room.sim!.rest()
    // Tin "hết tạm dừng" phải tới trước trạng thái, để máy khách biết là được chạy.
    this.push(room)
    for (const m of this.team(room)) this.sync(room, m)
  }
  /** Có người vắng: thế giới đứng yên cho tới khi đủ người. */
  private stall(room: Room, who: Member) {
    if (room.match?.phase !== 'playing' || !room.match.roles[who.id]) return
    room.running = false; room.hold = TIMES.resume
  }
  private missing = (room: Room) => room.match && room.match.phase !== 'results' ? this.team(room).filter((m) => m.goneAt !== null || (room.match!.phase === 'playing' && m.ready !== room.match!.n)) : []

  input(conn: string, n: number, t: number, masks: number[]) {
    const seat = this.seats.get(conn), role = seat?.room.match?.roles[seat.me.id]
    if (role && seat!.room.running && seat!.room.match!.n === n) seat!.room.sim!.input(role, t, masks)
  }

  resync(conn: string) {
    const { room, me } = this.at(conn)
    if (room.sim && room.match?.roles[me.id]) this.sync(room, me)
  }

  /** Làm lại màn khi cả đội cùng đồng ý. */
  restart(conn: string) {
    const { room, me } = this.at(conn)
    if (room.match?.phase !== 'playing' || !room.match.roles[me.id]) return
    room.votes.add(me.id); room.voteLeft = TIMES.vote
    if (this.team(room).every((m) => room.votes.has(m.id))) {
      room.votes.clear(); room.sim!.restart()
      this.push(room)
      for (const m of this.team(room)) this.sync(room, m)
    } else this.push(room)
  }

  /** Tiến mọi ván đang chạy một nhịp (gọi 60 lần mỗi giây). */
  advance() {
    for (const room of this.rooms.values()) {
      const { sim, match } = room
      if (!sim || !match || !room.running) continue
      const pack = sim.tick(), team = this.team(room)
      if (pack) for (const m of team) if (m.conn) this.send(m.conn, 'game:frames', { n: match.n, ...pack, ...sim.timing(match.roles[m.id]!) })
      const { state } = sim
      if (state.phase === 'LEVEL_COMPLETE' && state.phaseTicks >= CHEER_TICKS && pack) {
        match.phase = 'results'; match.result = { time: state.time, resets: state.resets, gems: state.gems }
        room.running = false
        this.push(room, true)
        continue
      }
      for (const m of team) if (sim.quiet(match.roles[m.id]!) > QUIET_TICKS) { m.quiet = true; m.goneAt ??= this.now(); this.stall(room, m); this.push(room) }
    }
  }

  /** Chủ phòng đưa cả đội về phòng chờ. */
  stop(conn: string) {
    const { room, me } = this.at(conn)
    if (this.host(room) !== me) refuse('not-host')
    if (!room.match) return
    if (room.match.phase === 'results') room.match = null
    else this.end(room, 'stopped', me.name)
    this.push(room, true)
  }

  private team = (room: Room) => room.members.filter((m) => room.match?.roles[m.id])
  private end(room: Room, code: Parameters<ServerEvents['room:notice']>[0]['code'], name?: string) {
    room.match = null
    Object.assign(room, idle())
    for (const m of room.members) if (m.conn) this.send(m.conn, 'room:notice', name === undefined ? { code } : { code, name })
  }
  private host(room: Room): Member {
    const now = this.now()
    return room.members.find((m) => m.goneAt === null || now - m.goneAt < TIMES.host) ?? room.members[0]!
  }

  /** Gọi đều đặn vài lần mỗi giây để xử lý các mốc hết giờ. */
  tick() {
    const now = this.now(), dt = now - this.lastTick
    this.lastTick = now
    for (const room of [...this.rooms.values()]) {
      if (room.members.every((m) => m.goneAt !== null && now - m.goneAt >= TIMES.emptyRoom)) {
        for (const m of room.members) if (m.conn) this.seats.delete(m.conn)
        this.rooms.delete(room.code)
        continue
      }
      let changed = false
      if (room.votes.size && (room.voteLeft -= dt) <= 0) { room.votes.clear(); this.push(room) }
      if (room.match && room.match.phase !== 'results') {
        const gone = this.team(room).filter((m) => m.goneAt !== null)
        const late = gone.find((m) => now - m.goneAt! >= TIMES.pause) ?? (room.match.phase === 'playing' ? this.team(room).find((m) => m.ready !== room.match!.n && now >= m.readyBy) : undefined)
        if (late) { this.end(room, 'timeout', late.name); changed = true }
        // Đồng hồ tải màn đứng yên khi đang chờ người rớt mạng.
        else if (room.match.phase === 'loading' && !gone.length && (room.loadLeft -= dt) <= 0) {
          this.end(room, 'load-failed', this.team(room).find((m) => m.ready !== room.match!.n)?.name); changed = true
        }
        else if (room.match.phase === 'playing' && !room.running && !this.missing(room).length && (room.hold -= dt) <= 0) this.run(room)
      }
      // Khi cả phòng cùng vắng thì giữ nguyên mọi ghế; phòng sẽ tự hết hạn sau.
      if (room.members.some((m) => m.goneAt === null)) for (const m of room.members) if ((!room.match?.roles[m.id] || room.match.phase === 'results') && m.goneAt !== null && now - m.goneAt >= TIMES.seat) {
        if (m.conn) { this.seats.delete(m.conn); this.send(m.conn, 'room:replaced') }
        room.members = room.members.filter((x) => x !== m); changed = true
      }
      if (changed || this.host(room).id !== room.host) this.push(room, changed)
    }
  }

  view(room: Room, me: Member): RoomView {
    const now = this.now(), gone = this.missing(room), waits = room.match?.phase === 'playing' && !room.running
    return {
      code: room.code, you: me.id, hostId: this.host(room).id, levelId: room.levelId, match: room.match,
      players: room.members.map((m) => ({ id: m.id, name: m.name, present: m.goneAt === null })),
      pause: gone.length ? { waiting: gone.map((m) => m.name), left: Math.max(0, Math.min(...gone.map((m) => (m.goneAt === null ? m.readyBy : m.goneAt + TIMES.pause))) - now), mine: gone.includes(me) }
        : waits ? { waiting: [], left: Math.max(0, room.hold), mine: false } : null,
      restart: room.members.filter((m) => room.votes.has(m.id)).map((m) => m.name),
    }
  }

  /** Gửi trạng thái phòng cho mọi người. `save`: có thay đổi cần nhớ qua lần khởi động lại. */
  private push(room: Room, save = false) {
    room.host = this.host(room).id
    const { code, levelId, count, used, match } = room
    const sealed = save ? seal({ v: 1, at: this.now(), code, levelId, count, used, match, members: room.members.map(({ id, key, name, history }) => ({ id, key, name, history })) } satisfies Save, this.secret) : ''
    for (const m of room.members) if (m.conn) {
      this.send(m.conn, 'room:state', this.view(room, m))
      if (save) this.send(m.conn, 'room:save', sealed)
    }
  }
}
