import { compileLevel, createState, NO_INPUT, ROLES, step, type GameState, type Input, type LevelMap, type Role } from '@trio/game-core'
import { levels, type LevelId } from '@trio/levels'
import { checksum, FRAME_TICKS, packFrame, unpackInput, type Frames } from '@trio/protocol'

/** Input xa hơn mức này so với nhịp của server là rác. */
const MAX_AHEAD = 120
/**
 * Thiếu nút bấm của một người thì cả thế giới đứng chờ tối đa nửa giây, thay vì để nhân vật chạy tiếp theo nút cũ:
 * một người chết là cả đội làm lại, nên không được để ai chết vì mạng nghẽn. Quá mức này thì coi như đã nhả nút.
 */
const WAIT = 30
/** Mỗi 2 giây gửi kèm mã kiểm tra trạng thái. */
const CHECK_EVERY = 120

interface Pad { queue: Map<number, number>; held: number; tap: number; newest: number; quiet: number; waited: number; first: number; margin: number }

/** Thế giới chính thức của một ván. Client chỉ gửi nút bấm; mọi kết quả do đây quyết định. */
export class Sim {
  readonly map: LevelMap
  state: GameState
  private pads = new Map<Role, Pad>()
  private pending: number[] = []
  lateInputs = 0
  readonly roles: Role[]

  constructor(levelId: LevelId, slots: Role[]) {
    this.roles = ROLES.filter((r) => slots.includes(r))
    this.map = compileLevel(levels[levelId], slots)
    this.state = createState(this.map, this.roles)
    this.rest()
  }

  /** Quên mọi nút đang giữ, dùng khi bắt đầu và sau mỗi lần tạm dừng. */
  rest() {
    for (const r of this.roles) this.pads.set(r, { queue: new Map(), held: 0, tap: 0, newest: this.state.tick, quiet: 0, waited: 0, first: 0, margin: Infinity })
    this.pending = []
  }

  /** Cả đội chơi lại từ đầu màn, kể cả khi đã qua cờ. Bản đồ đã khám phá thì vẫn nhớ. Nhịp vẫn tăng để máy khách không lẫn với lượt cũ. */
  restart() {
    this.state = { ...createState(this.map, this.roles), tick: this.state.tick, resets: this.state.resets + 1, seen: this.state.seen }
    this.rest()
  }

  /** `masks` là các nút của những nhịp liên tiếp, nhịp cuối là `last`. */
  input(role: Role, last: number, masks: number[]) {
    const pad = this.pads.get(role)
    if (!pad || last > this.state.tick + MAX_AHEAD) return
    pad.quiet = 0
    masks.forEach((mask, i) => {
      const t = last - masks.length + 1 + i
      if (t <= pad.newest) return
      if (t - 1 === pad.newest || !pad.first) { const m = t - this.state.tick - 1; if (m < pad.margin) { pad.margin = m; pad.first = t } }
      const before = pad.queue.get(pad.newest) ?? pad.held
      pad.newest = t
      if (t > this.state.tick) pad.queue.set(t, mask)
      // Tới trễ: áp dụng ngay từ nhịp kế, và không bỏ mất cú chạm ngắn đã nhả rồi.
      else { this.lateInputs++; pad.held = mask; pad.tap |= mask & ~before }
    })
  }

  /** Số nhịp lâu nhất một người chưa gửi gì. */
  quiet(role: Role) { return this.pads.get(role)?.quiet ?? 0 }

  /** Tiến một nhịp. Trả về gói cần gửi khi đủ nhịp, chưa có phần riêng của từng người. */
  tick(): Omit<Frames, 'n' | 'a' | 'm'> | null {
    const t = this.state.tick + 1, masks: Partial<Record<Role, number>> = {}, inputs: Partial<Record<Role, Input>> = {}
    let missing = false
    for (const pad of this.pads.values()) { pad.quiet++; if (pad.newest < t && pad.waited < WAIT) { pad.waited++; missing = true } }
    if (missing) return null
    for (const [role, pad] of this.pads) {
      const got = pad.queue.get(t)
      if (got !== undefined) { pad.held = got; pad.queue.delete(t); pad.waited = 0 } else if (pad.newest < t) pad.held = 0
      masks[role] = pad.held | pad.tap; pad.tap = 0
      inputs[role] = masks[role] ? unpackInput(masks[role]) : NO_INPUT
    }
    step(this.map, this.state, inputs)
    this.pending.push(packFrame(masks))
    if (this.pending.length < FRAME_TICKS) return null
    const f = this.pending; this.pending = []
    return t % CHECK_EVERY < FRAME_TICKS ? { t, f, h: checksum(this.state) } : { t, f }
  }

  /** Input gần đây tới sớm bao nhiêu nhịp; client dùng để chỉnh đồng hồ của mình. */
  timing(role: Role): { a: number; m: number } | null {
    const pad = this.pads.get(role)!, out = pad.first ? { a: pad.first, m: pad.margin } : null
    pad.first = 0; pad.margin = Infinity
    return out
  }
}
