import { ROLES, type GameState, type Input, type Role } from '@trio/game-core'
import type { LevelId } from '@trio/levels'

/** Tăng khi đổi tin nhắn mạng. Bản game cũ sẽ được nhắc tải lại trang. */
export const PROTOCOL = 8
export const MAX_PLAYERS = 3
export const NAME_LENGTH = 12
/** Không có 0/O, 1/I/L để đọc cho nhau nghe không nhầm. */
export const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
export const CODE_LENGTH = 5

/** Nhận cả mã gõ tay (thường, có cách) lẫn link mời dán nguyên. */
export function cleanCode(text: string): string {
  const link = /[?&]room=([^&#\s]+)/i.exec(text)
  return (link ? link[1]! : text).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODE_LENGTH)
}

export interface Match {
  /** Ván thứ mấy của phòng. */
  n: number
  phase: 'loading' | 'playing' | 'results'
  levelId: LevelId
  /** Mã người chơi → nhân vật. Khóa đến hết ván. */
  roles: Record<string, Role>
  /** Vai trong puzzle: slots[0] là $a, [1] là $b, [2] là $c. Số phần tử là chế độ 2 hay 3 người. */
  slots: Role[]
  result?: Result
}
export interface Result { time: number; resets: number; gems: boolean[] }
/**
 * `done`: số màn người này đã hoàn thành. `ready`: đã bấm Sẵn sàng cho màn đang chọn.
 * `guest`: người này chưa mở màn đang chọn, nên chơi cùng được nhưng thắng thì không tính vào tiến trình của họ.
 */
export interface PlayerView { id: string; name: string; present: boolean; done: number; ready: boolean; guest: boolean }
export interface RoomView {
  code: string
  you: string
  hostId: string
  levelId: LevelId
  players: PlayerView[]
  /** Người từng bị mời ra đang xin vào lại. Chỉ Trưởng phòng nhận được danh sách này. */
  asks: { id: string; name: string }[]
  /** Tiến trình của Trưởng phòng: màn đã xong, và màn được chọn. Do server tính. */
  done: LevelId[]
  open: LevelId[]
  match: Match | null
  /**
   * Ván đang dừng để chờ `waiting`; `left` là số ms còn lại trước khi cả đội về phòng chờ. `mine`: đang chờ chính bạn.
   * `waiting` rỗng nghĩa là đã đủ người, `left` là số ms đếm ngược trước khi chơi tiếp.
   */
  pause: { waiting: string[]; left: number; mine: boolean } | null
  /** Có người vừa bấm chơi lại màn: `by` là tên, `left` là số ms trước khi cả đội trở về đầu màn. */
  restart: { by: string; left: number } | null
  /** Mã những người đã bấm "Màn tiếp theo" ở màn kết quả. Đủ cả đội thì mới chuyển. */
  agree: string[]
}

export interface Progress { pass: string; done: LevelId[] }
export type ErrorCode = 'full' | 'not-found' | 'in-use' | 'not-host' | 'too-few' | 'busy' | 'too-fast' | 'bad-request' | 'old-client' | 'server-full' | 'locked' | 'not-ready' | 'owner' | 'ask' | 'kicked' | 'just-reset'
export type NoticeCode = 'timeout' | 'left' | 'load-failed' | 'stopped' | 'kicked'
export type Reply<T = unknown> = ({ ok: true } & T) | { ok: false; error: ErrorCode }
/** Mã bí mật của ghế, chỉ chủ ghế có. Ai giữ mã này thì vào lại đúng nhân vật cũ. */
export type Seat = { code: string; token: string }
type Ack<T = unknown> = (reply: Reply<T>) => void

export interface ClientEvents {
  'room:create': (q: { name: string; pass?: string; who?: string }, ack: Ack<Seat>) => void
  /** `who`: mã ngẫu nhiên của trình duyệt, chỉ để nhận ra người từng bị mời ra. Lỗi `ask`: đã chuyển lời xin vào cho Trưởng phòng, chờ `room:seat` hoặc `room:denied`. */
  'room:join': (q: { code: string; name: string; pass?: string; who?: string }, ack: Ack<Seat>) => void
  /** `sure`: đúng tab đang giữ ghế (tải lại trang, rớt mạng). Không `sure` thì chỉ nhận lại ghế đang trống. */
  'room:resume': (q: Seat & { sure: boolean; save?: string; pass?: string; who?: string }, ack: Ack<Seat>) => void
  'room:leave': (q: Record<string, never>, ack: Ack) => void
  'room:level': (q: { levelId: LevelId }, ack: Ack) => void
  /** Thành viên báo đã sẵn sàng cho màn `levelId`. Trưởng phòng đổi màn thì phải báo lại. */
  'room:ready': (q: { ready: boolean; levelId: LevelId }, ack: Ack) => void
  /** Trưởng phòng mời một người ra khỏi phòng. */
  'room:kick': (q: { id: string }, ack: Ack) => void
  /** Trưởng phòng trả lời người từng bị mời ra đang xin vào lại. */
  'room:answer': (q: { id: string; yes: boolean }, ack: Ack) => void
  /** Chơi màn đang chọn (từ phòng chờ), hoặc chơi lại màn vừa xong (từ màn kết quả). */
  'room:start': (q: Record<string, never>, ack: Ack) => void
  /** Đồng ý sang màn kế sau ván `n`. */
  'room:next': (q: { n: number }, ack: Ack) => void
  'room:ping': (q: Record<string, never>, ack: Ack) => void
  'room:stop': (q: Record<string, never>, ack: Ack) => void
  /** Người chơi chuyển sang ứng dụng khác hoặc quay lại. */
  'room:away': (q: { away: boolean }, ack: Ack) => void
  /** Đã tải xong màn. `hash` để chắc chắn mọi máy dùng cùng dữ liệu với server. */
  /** Nút bấm của các nhịp liên tiếp, nhịp cuối là `t`. Gửi kèm vài nhịp cũ phòng khi rơi mất. */
  'game:input': (q: { n: number; t: number; m: number[] }) => void
  /** Một người bấm là đủ: server báo cả đội, đếm ngược rồi làm lại từ đầu màn. Lỗi `just-reset`: màn vừa mới làm lại. */
  'game:restart': (q: Record<string, never>, ack: Ack) => void
  /** Trạng thái trên máy này lệch với server: xin lại toàn bộ. */
  'game:resync': (q: Record<string, never>, ack: Ack) => void
  'game:ready': (q: { n: number; hash: string }, ack: Ack) => void
}
export interface ServerEvents {
  'room:state': (room: RoomView) => void
  /** Bản lưu có chữ ký, dùng để dựng lại phòng nếu server khởi động lại. */
  'room:save': (save: string) => void
  /** Tiến trình của riêng người nhận. `pass` có chữ ký của server; gửi lại khi vào phòng thì server mới tin. */
  'room:progress': (p: Progress) => void
  /** Toàn bộ trạng thái: lúc bắt đầu, sau khi tạm dừng, hoặc khi client xin lại. */
  'game:sync': (q: { n: number; state: GameState }) => void
  'game:frames': (q: Frames) => void
  'room:notice': (n: { code: NoticeCode; name?: string }) => void
  /** Bị Trưởng phòng mời ra. Ghế cũ không còn dùng được. */
  'room:kicked': () => void
  /** Trưởng phòng đã cho vào, hoặc không. */
  'room:seat': (seat: Seat) => void
  'room:denied': () => void
  /** Ghế này vừa được mở ở nơi khác. */
  'room:replaced': () => void
}

/** Dấu vân tay của dữ liệu (FNV-1a): phát hiện máy đang chạy bản cũ, hoặc trạng thái bị lệch. */
export function checksum(level: unknown): string {
  let h = 0x811c9dc5
  for (const c of JSON.stringify(level)) h = Math.imul(h ^ c.codePointAt(0)!, 0x01000193)
  return (h >>> 0).toString(16)
}

/** Server gửi nút bấm đã chốt theo từng gói 3 nhịp, tức 20 gói mỗi giây. */
export const FRAME_TICKS = 3
export interface Frames {
  n: number
  /** Nhịp cuối của gói. */
  t: number
  /** Nút bấm của cả đội, mỗi nhịp một số. */
  f: number[]
  /** Mã kiểm tra trạng thái sau nhịp `t`. */
  h?: string
  /** Input của nhịp `a` tới server sớm `m` nhịp; số âm là tới trễ. */
  a?: number
  m?: number
}

/** 4 bit cho mỗi người: trái, phải, nhảy, xuống. */
export const packInput = (i: Input) => (i.left ? 1 : 0) | (i.right ? 2 : 0) | (i.jump ? 4 : 0) | (i.down ? 8 : 0)
export const unpackInput = (m: number): Input => ({ left: !!(m & 1), right: !!(m & 2), jump: !!(m & 4), down: !!(m & 8) })
export const packFrame = (masks: Partial<Record<Role, number>>) => ROLES.reduce((all, r, i) => all | ((masks[r] ?? 0) << (i * 4)), 0)
export const maskOf = (frame: number, role: Role) => (frame >> (ROLES.indexOf(role) * 4)) & 15
export const levelHash = checksum
