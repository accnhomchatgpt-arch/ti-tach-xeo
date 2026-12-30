import { randomBytes } from 'node:crypto'
import type { Role } from '@trio/game-core'
import { levels, nextLevel, type LevelId } from '@trio/levels'
import { current, finish, isOpen, tidy, type Done } from '@trio/levels/progress.ts'
import { CODE_CHARS, CODE_LENGTH, levelHash, MAX_PLAYERS, NAME_LENGTH, type ErrorCode, type Match, type NoticeCode, type RoomView, type Seat, type ServerEvents } from '@trio/protocol'
import { assignRoles, newHistory, type History } from './roles.ts'
import { hashToken, openPass, seal, sealPass, tag, unseal } from './save.ts'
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
  /** Báo trước chừng này rồi mới làm lại màn; làm lại xong thì chừng này sau mới được yêu cầu tiếp. */
  redo: 2_500, calm: 5_000,
  /** Lời xin vào lại phòng chờ Trưởng phòng trả lời bao lâu; bị từ chối thì chừng này sau mới xin tiếp được. */
  ask: 60_000,
  emptyRoom: 300_000,
  save: 6 * 3_600_000,
}
export const MAX_ROOMS = 200
/** Không nhận được gì từ một máy trong 3 giây thì tạm dừng cả đội. */
const QUIET_TICKS = 180
/** Để cả đội xem cảnh chiến thắng trước khi hiện kết quả. */
const CHEER_TICKS = 100
/** Nhớ chừng này người bị mời ra gần nhất, để bản lưu phòng không phình to. */
const MAX_BANS = 8

interface Member { id: string; key: string; name: string; conn: string | null; away: boolean; goneAt: number | null; ready: number; readyBy: number; quiet: boolean; history: History; done: LevelId[]; /** Đã bấm Sẵn sàng. */ set: boolean; who: string; ip: string }
/** Người bị mời ra: dấu của ghế, của trình duyệt và của địa chỉ mạng. */
interface Ban { k: string; w: string; i: string }
interface Ask { id: string; conn: string; name: string; pass: string | undefined; from: From; w: string; ban: Ban; at: number }
interface Room { bans: Ban[]; asks: Ask[]; /** Máy đã được Trưởng phòng cho vào dù chung mạng với người bị mời ra. */ trusted: Set<string>; /** Bị từ chối tới lúc nào, theo trình duyệt hoặc theo cả lệnh chặn. */ denied: Map<string, number>; strikes: Map<string, number>; code: string; members: Member[]; levelId: LevelId; count: number; used: Partial<Record<Role, number>>; match: Match | null; loadLeft: number; host: string; sim: Sim | null; running: boolean; hold: number; redo: { by: string; left: number } | null; calm: number; agree: Set<string> }
interface Save { v: 1; at: number; code: string; levelId: LevelId; count: number; used: Room['used']; match: Match | null; bans?: Ban[]; members: Pick<Member, 'id' | 'key' | 'name' | 'history' | 'done'>[] }

export class Refused extends Error { code: ErrorCode; constructor(code: ErrorCode) { super(code); this.code = code } }
const refuse = (code: ErrorCode): never => { throw new Refused(code) }

/** Nhận dạng thô của máy, chỉ dùng để nhận ra người từng bị mời ra. */
export interface From { who?: string; ip?: string }
export type Send = <K extends keyof ServerEvents>(conn: string, event: K, ...args: Parameters<ServerEvents[K]>) => void
export interface HubOptions { secret: string; send: Send; maxRooms?: number; /** Mở mọi màn, chỉ để kiểm thử. */ openAll?: boolean; now?: () => number; random?: () => number }

const hashes = Object.fromEntries(Object.entries(levels).map(([id, file]) => [id, levelHash(file)]))
export const isLevel = (id: unknown): id is LevelId => typeof id === 'string' && Object.hasOwn(levels, id)
/** Bỏ ký tự điều khiển và ký tự ẩn, gộp khoảng trắng. */
const cleanName = (name: string) => [...name.normalize('NFC').replace(/[\p{C}\s]+/gu, ' ').trim()].slice(0, NAME_LENGTH).join('').trim()

const fresh = () => ({ trusted: new Set<string>(), denied: new Map<string, number>(), strikes: new Map<string, number>() })
const seatMark = (key: string) => key.slice(0, 12)

const idle = () => ({ sim: null, running: false, hold: 0, redo: null as { by: string; left: number } | null, calm: 0, agree: new Set<string>() })

/** Mọi phòng chơi. Không biết gì về mạng: `conn` chỉ là một chuỗi, `send` là cách gửi tới nó. */
export class Hub {
  rooms = new Map<string, Room>()
  private seats = new Map<string, { room: Room; me: Member }>()
  private asking = new Map<string, Room>()
  private secret: string
  private maxRooms: number
  private openAll: boolean
  private send: Send
  private now: () => number
  private random: () => number
  private lastTick: number

  constructor(o: HubOptions) { this.secret = o.secret; this.maxRooms = o.maxRooms ?? MAX_ROOMS; this.openAll = o.openAll ?? false; this.send = o.send; this.now = o.now ?? Date.now; this.random = o.random ?? Math.random; this.lastTick = this.now() }

  create(conn: string, name: string, pass?: string, from: From = {}): Seat {
    if (this.seats.has(conn)) refuse('busy')
    if (this.rooms.size >= this.maxRooms) refuse('server-full')
    let code: string
    do code = Array.from({ length: CODE_LENGTH }, () => CODE_CHARS[Math.floor(this.random() * CODE_CHARS.length)]).join(''); while (this.rooms.has(code))
    const room: Room = { code, bans: [], asks: [], ...fresh(), members: [], levelId: 'temple', count: 0, used: {}, match: null, loadLeft: 0, host: '', ...idle() }
    this.rooms.set(code, room)
    room.levelId = current(openPass(pass, this.secret))
    return this.sit(room, conn, name, pass, from)
  }

  join(conn: string, code: string, name: string, pass?: string, from: From = {}): Seat {
    if (this.seats.has(conn)) refuse('busy')
    const room = this.rooms.get(code) ?? refuse('not-found')
    if (room.members.length >= MAX_PLAYERS) refuse('full')
    // Từng bị mời ra: không được ngồi ngay mà phải chờ Trưởng phòng đồng ý. Cùng mạng Wi-Fi cũng tính, vì cái giá chỉ là một lần hỏi.
    const w = tag(from.who, this.secret), i = tag(from.ip, this.secret), ban = room.trusted.has(w) ? undefined : room.bans.find((b) => (w && b.w === w) || (i && b.i === i))
    if (ban) {
      this.cancel(conn)
      if (this.now() < Math.max(room.denied.get(w) ?? 0, room.denied.get(ban.k) ?? 0) || room.asks.length >= MAX_PLAYERS) refuse('kicked')
      room.asks.push({ id: randomBytes(4).toString('hex'), conn, name: cleanName(name) || 'Người chơi', pass, from, w, ban, at: this.now() })
      this.asking.set(conn, room); this.push(room)
      refuse('ask')
    }
    return this.sit(room, conn, name, pass, from)
  }
  /** Người đang xin vào đổi ý, mất mạng, hoặc đã ngồi vào phòng khác. */
  private cancel(conn: string) {
    const room = this.asking.get(conn)
    if (!room) return
    this.asking.delete(conn); room.asks = room.asks.filter((a) => a.conn !== conn); this.push(room)
  }
  private turnAway(room: Room, ask: Ask) {
    room.asks = room.asks.filter((a) => a !== ask); this.asking.delete(ask.conn); 
    // Từ chối tính cho từng trình duyệt, để bạn chung Wi-Fi không bị vạ lây; cứ ba lần thì chặn cả nhóm, để không đổi trình duyệt mà xin mãi được.
    const until = this.now() + TIMES.ask, n = (room.strikes.get(ask.ban.k) ?? 0) + 1
    room.strikes.set(ask.ban.k, n); room.denied.set(ask.w || ask.ban.k, until); if (n % 3 === 0) room.denied.set(ask.ban.k, until)
    this.send(ask.conn, 'room:denied')
  }
  /** Trưởng phòng trả lời một lời xin vào lại. */
  answer(conn: string, id: string, yes: boolean) {
    const { room, me } = this.at(conn)
    if (this.host(room) !== me) refuse('not-host')
    const ask = room.asks.find((a) => a.id === id)
    if (!ask) return
    if (!yes) { this.turnAway(room, ask); this.push(room); return }
    if (room.members.length >= MAX_PLAYERS) refuse('full')
    // Đúng người bị mời ra thì bỏ lệnh chặn; người khác chung mạng thì chỉ cho riêng máy đó vào.
    if (!ask.w || ask.w === ask.ban.w) room.bans = room.bans.filter((b) => b !== ask.ban && (!ask.w || b.w !== ask.w)); else room.trusted.add(ask.w)
    this.send(ask.conn, 'room:seat', this.sit(room, ask.conn, ask.name, ask.pass, ask.from))
  }

  /** Trưởng phòng mời một người ra. Người tạm giữ quyền thay không mời được Trưởng phòng thật đang vắng. */
  kick(conn: string, id: string) {
    const { room, me } = this.at(conn), who = room.members.find((m) => m.id === id)
    if (this.host(room) !== me) refuse('not-host')
    if (!who || who === me) return refuse('bad-request')
    if (who === room.members[0]) refuse('owner')
    room.bans = [...room.bans, { k: seatMark(who.key), w: who.who, i: who.ip }].slice(-MAX_BANS)
    room.trusted.delete(who.who)
    this.evict(room, who)
  }
  private evict(room: Room, who: Member) {
    if (who.conn) { this.seats.delete(who.conn); this.send(who.conn, 'room:kicked') }
    this.remove(room, who, 'kicked')
  }

  private sit(room: Room, conn: string, name: string, pass: string | undefined, from: From): Seat {
    this.cancel(conn)
    const token = randomBytes(16).toString('base64url')
    const taken = new Set(room.members.map((m) => m.name))
    let label = cleanName(name)
    for (let i = 1; !label || taken.has(label); i++) label = `${cleanName(name).slice(0, NAME_LENGTH - 2) || 'Người chơi'} ${i}`
    const me: Member = { id: randomBytes(4).toString('hex'), key: hashToken(token), name: label, conn, away: false, goneAt: null, ready: 0, readyBy: 0, quiet: false, history: newHistory(), done: openPass(pass, this.secret), set: false, who: tag(from.who, this.secret), ip: tag(from.ip, this.secret) }
    room.members.push(me)
    this.seats.set(conn, { room, me })
    this.push(room, true)
    return { code: room.code, token }
  }

  resume(conn: string, code: string, token: string, sure: boolean, save?: string, pass?: string, from: From = {}): Seat {
    if (this.seats.has(conn)) refuse('busy')
    const key = hashToken(token)
    const room = this.rooms.get(code) ?? this.restore(code, key, save) ?? refuse('not-found')
    this.learnBans(room, save)
    if (room.bans.some((b) => b.k === seatMark(key))) refuse('kicked')
    const me = room.members.find((m) => m.key === key) ?? refuse('not-found')
    this.cancel(conn)
    if (me.conn) {
      if (!sure) refuse('in-use')
      this.seats.delete(me.conn)
      this.send(me.conn, 'room:replaced')
    }
    // Kết nối mới phải báo đã tải xong màn thì ván mới tiếp tục.
    Object.assign(me, { conn, away: false, quiet: false, goneAt: null, ready: 0, readyBy: this.now() + TIMES.load, done: tidy([...me.done, ...openPass(pass, this.secret)]), who: tag(from.who, this.secret) || me.who, ip: tag(from.ip, this.secret) || me.ip })
    this.stall(room, me)
    this.seats.set(conn, { room, me })
    this.push(room, true)
    return { code, token }
  }

  /**
   * Sau khi server khởi động lại, người bị mời ra có thể vào trước bằng bản lưu cũ, trong đó họ vẫn còn ghế.
   * Ai mang tới bản lưu mới hơn thì những người đã bị mời ra trong bản đó lại mất ghế.
   */
  private learnBans(room: Room, save?: string) {
    const s = save ? (unseal(save, this.secret) as Save | null) : null
    if (s?.v !== 1 || s.code !== room.code) return
    for (const b of s.bans ?? []) {
      if (room.bans.some((x) => x.k === b.k)) continue
      const seated = room.members.find((m) => seatMark(m.key) === b.k)
      // Không còn ghế thì hoặc đã xử lý, hoặc đã được cho vào lại bằng ghế mới.
      if (!seated || room.members.length < 2) continue
      room.bans = [...room.bans, b].slice(-MAX_BANS); this.evict(room, seated)
    }
  }

  /** Server vừa khởi động lại: dựng phòng từ bản lưu do chính server này ký. */
  private restore(code: string, key: string, save?: string): Room | null {
    const s = save ? (unseal(save, this.secret) as Save | null) : null, now = this.now()
    if (!s || s.v !== 1 || s.code !== code || now - s.at > TIMES.save || !s.members.some((m) => m.key === key) || !isLevel(s.levelId) || (s.match && !isLevel(s.match.levelId)) || this.rooms.size >= this.maxRooms) return null
    const room: Room = {
      code, bans: s.bans ?? [], asks: [], ...fresh(), levelId: s.levelId, count: s.count, used: s.used, loadLeft: TIMES.load, host: '', ...idle(),
      // Ván dựng lại từ đầu màn, nên mọi người phải tải xong lại từ đầu.
      match: s.match && s.match.phase !== 'results' ? { ...s.match, phase: 'loading' } : null,
      members: s.members.map((m) => ({ ...m, conn: null, away: false, goneAt: now, ready: 0, readyBy: 0, quiet: false, done: tidy(m.done), set: false, who: '', ip: '' })),
    }
    this.rooms.set(code, room)
    return room
  }

  private at(conn: string) { return this.seats.get(conn) ?? refuse('not-found') }

  leave(conn: string) {
    if (this.asking.has(conn)) return this.cancel(conn)
    const { room, me } = this.at(conn)
    this.seats.delete(conn)
    this.remove(room, me)
  }
  private close(room: Room) { for (const a of [...room.asks]) this.turnAway(room, a); this.rooms.delete(room.code) }
  private remove(room: Room, me: Member, why: 'left' | 'kicked' = 'left') {
    room.members = room.members.filter((m) => m !== me)
    if (!room.members.length) { this.close(room); return }
    if (room.match?.roles[me.id] && room.match.phase !== 'results') this.end(room, why, me.name)
    else if (why === 'kicked') this.tell(room, why, me.name)
    this.push(room, true)
  }

  /** Mất kết nối: giữ ghế. */
  drop(conn: string) {
    this.cancel(conn)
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
    if (!this.open(me.done, levelId)) refuse('locked')
    // Đổi màn thì hỏi lại cả đội, để không ai bị kéo vào màn mình chưa đồng ý.
    if (levelId !== room.levelId) for (const m of room.members) m.set = false
    room.levelId = levelId
    this.push(room, true)
  }

  /** Báo sẵn sàng cho đúng màn đang thấy; tin tới sau khi Trưởng phòng vừa đổi màn thì bỏ. */
  set(conn: string, ready: boolean, levelId: LevelId) {
    const { room, me } = this.at(conn)
    if (room.match || room.levelId !== levelId) return
    me.set = ready
    this.push(room)
  }

  start(conn: string) {
    const { room, me } = this.at(conn)
    if (this.host(room) !== me) refuse('not-host')
    if (room.match && room.match.phase !== 'results') refuse('busy')
    if (!this.open(me.done, room.levelId)) refuse('locked')
    const team = this.lineup(room)
    if (team.length < 2) refuse('too-few')
    // Ở màn kết quả cả đội vừa chơi xong cùng nhau nên không hỏi lại.
    if (!room.match && team.some((m) => m !== me && !m.set)) refuse('not-ready')
    this.begin(room, team, room.levelId)
  }

  /** Một người đồng ý sang màn kế. Chỉ chuyển khi cả đội vừa thắng đều đồng ý và đều có mặt. */
  next(conn: string, n: number) {
    const { room, me } = this.at(conn), { match } = room
    if (match?.phase !== 'results' || match.n !== n || !match.roles[me.id] || !nextLevel[match.levelId]) return
    room.agree.add(me.id)
    if (!this.advanceTeam(room)) this.push(room)
  }
  private advanceTeam(room: Room): boolean {
    const { match } = room, to = match?.phase === 'results' ? nextLevel[match.levelId] : undefined
    if (!to || !this.open(this.host(room).done, to) || !this.team(room).length || !this.team(room).every((m) => m.goneAt === null && room.agree.has(m.id))) return false
    const team = this.lineup(room)
    if (team.length < 2) return false
    room.levelId = to
    this.begin(room, team, to, team.map((m) => match!.roles[m.id]))
    return true
  }

  // ---------- Tiến trình ----------
  private open = (done: Done, id: LevelId) => this.openAll || isOpen(done, id)
  /**
   * Ai vào ván: người đang vắng thì giữ ghế và chơi từ ván sau.
   * Màn do tiến trình của Trưởng phòng quyết định; bạn chưa mở màn đó vẫn chơi cùng được, nhưng `finish` không ghi cho họ.
   */
  private lineup = (room: Room) => room.members.filter((m) => m.goneAt === null)

  private begin(room: Room, team: Member[], levelId: LevelId, keep?: (Role | undefined)[]) {
    const { roles, slots } = assignRoles(team.map((m) => m.history), room.used, this.random, keep)
    team.forEach((m, i) => {
      const role = roles[i]!, h = m.history
      h.roles[role] = (h.roles[role] ?? 0) + 1; h.slots[slots.indexOf(role)]!++; h.last = role
      room.used[role] = (room.used[role] ?? 0) + 1
    })
    room.match = { n: ++room.count, phase: 'loading', levelId, roles: Object.fromEntries(team.map((m, i) => [m.id, roles[i]!])), slots }
    room.loadLeft = TIMES.load
    Object.assign(room, idle())
    for (const m of room.members) m.set = false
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

  /** Một người bấm là cả đội làm lại từ đầu màn, sau một lời báo ngắn. Bấm thêm trong lúc đếm thì không có gì mới; vừa làm lại xong thì từ chối. */
  restart(conn: string) {
    const { room, me } = this.at(conn)
    if (room.match?.phase !== 'playing' || !room.match.roles[me.id]) return
    if (room.redo || room.sim!.state.phase === 'LEVEL_COMPLETE') return
    if (this.now() < room.calm) refuse('just-reset')
    room.redo = { by: me.name, left: TIMES.redo }
    this.push(room)
  }
  /** Đếm xong: thắng trước đó thì thôi, còn không thì mọi máy nhận cùng một trạng thái mới. */
  private redo(room: Room) {
    const won = room.match?.phase !== 'playing' || room.sim!.state.phase === 'LEVEL_COMPLETE'
    room.redo = null
    if (!won) { room.calm = this.now() + TIMES.calm; room.sim!.restart() }
    this.push(room)
    if (!won) for (const m of this.team(room)) this.sync(room, m)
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
        // Server tự thấy cả đội thắng thì mới ghi, và ghi cho mọi người trong đội cùng lúc.
        for (const m of team) m.done = finish(m.done, match.levelId)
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
    if (room.match.phase === 'results') { room.levelId = nextLevel[room.match.levelId] ?? room.levelId; room.match = null; room.agree.clear() }
    else this.end(room, 'stopped', me.name)
    this.push(room, true)
  }

  private team = (room: Room) => room.members.filter((m) => room.match?.roles[m.id])
  private end(room: Room, code: NoticeCode, name?: string) {
    room.match = null
    Object.assign(room, idle())
    this.tell(room, code, name)
  }
  private tell(room: Room, code: NoticeCode, name?: string) { for (const m of room.members) if (m.conn) this.send(m.conn, 'room:notice', name === undefined ? { code } : { code, name }) }
  /**
   * Trưởng phòng là người đứng đầu danh sách: người tạo phòng, rồi tới người vào sớm nhất nếu người đó rời hẳn hoặc mất ghế.
   * Trưởng phòng chỉ vắng tạm (quá 10 giây) thì người có mặt vào sớm nhất giữ quyền thay cho tới khi họ quay lại.
   */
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
        this.close(room)
        continue
      }
      let changed = false
      for (const a of room.asks.filter((a) => now - a.at >= TIMES.ask)) { this.turnAway(room, a); changed = true }
      if (room.redo && (room.redo.left -= dt) <= 0) this.redo(room)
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
      // Người đã đồng ý rồi vắng, nay quay lại; hoặc người vắng quá lâu đã mất ghế.
      if (this.advanceTeam(room)) continue
      if (changed || this.host(room).id !== room.host) this.push(room, changed)
    }
  }

  view(room: Room, me: Member): RoomView {
    const now = this.now(), host = this.host(room), { done } = host, gone = this.missing(room), waits = room.match?.phase === 'playing' && !room.running
    return {
      code: room.code, you: me.id, hostId: host.id, levelId: room.levelId, match: room.match,
      players: room.members.map((m) => ({ id: m.id, name: m.name, present: m.goneAt === null, done: m.done.length, ready: m.set || m === host, guest: !this.open(m.done, room.match?.levelId ?? room.levelId) })), asks: me === host ? room.asks.map(({ id, name }) => ({ id, name })) : [], done, open: (Object.keys(levels) as LevelId[]).filter((id) => this.open(done, id)),
      pause: gone.length ? { waiting: gone.map((m) => m.name), left: Math.max(0, Math.min(...gone.map((m) => (m.goneAt === null ? m.readyBy : m.goneAt + TIMES.pause))) - now), mine: gone.includes(me) }
        : waits ? { waiting: [], left: Math.max(0, room.hold), mine: false } : null,
      restart: room.redo && { by: room.redo.by, left: Math.max(0, room.redo.left) }, agree: [...room.agree],
    }
  }

  /** Gửi trạng thái phòng cho mọi người. `save`: có thay đổi cần nhớ qua lần khởi động lại. */
  private push(room: Room, save = false) {
    room.host = this.host(room).id
    // Trưởng phòng đổi hẳn sang người khác: màn đang chọn mà người mới chưa mở thì lùi về màn của họ. Chỉ giữ quyền thay thì không đổi.
    if (!room.match && room.members[0]!.goneAt === null) { const { done } = room.members[0]!; if (!this.open(done, room.levelId)) { room.levelId = current(done); for (const m of room.members) m.set = false } }
    const { code, levelId, count, used, match, bans } = room
    const sealed = save ? seal({ v: 1, at: this.now(), code, levelId, count, used, match, bans, members: room.members.map(({ id, key, name, history, done }) => ({ id, key, name, history, done })) } satisfies Save, this.secret) : ''
    for (const m of room.members) if (m.conn) {
      this.send(m.conn, 'room:state', this.view(room, m))
      if (save) { this.send(m.conn, 'room:save', sealed); this.send(m.conn, 'room:progress', { pass: sealPass(m.done, this.secret), done: m.done }) }
    }
  }
}
