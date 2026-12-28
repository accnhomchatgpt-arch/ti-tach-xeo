export type Role = 'fire' | 'water' | 'acid'
export const ROLES: readonly Role[] = ['fire', 'water', 'acid']

/** Điều kiện của một luật puzzle. */
export type Expr =
  | { all: Expr[] }
  | { any: Expr[] }
  /** Có người đứng trên nút; `by` giới hạn đúng một nhân vật. */
  | { held: string; by?: string }
  /** Trên nền di chuyển có ít nhất `min` người hoặc hộp (mặc định 1). */
  | { aboard: string; min?: number }
  | { not: Expr }
  /** Đúng trong `on` giây đầu của mỗi chu kỳ `clock` giây; `from` là độ trễ, tính bằng giây. */
  | { clock: number; on: number; from?: number }
  /** Cần đã được gạt. */
  | { lever: string }
  | { signal: string }
  /** Đã nhặt đủ vật phẩm riêng của nhân vật, hoặc 'all' là của mọi người đang chơi. */
  | { collected: string }
  /** Cờ thứ mấy đã sáng (tính từ 0). */
  | { flag: number }
  /** Mọi đĩa của một cân đều có người hoặc hộp, nặng bằng nhau và đang ngang nhau. */
  | { balanced: string }

/**
 * Tín hiệu có `id` trùng tên vật cản thì điều khiển vật cản đó; `<tên>.auto` cho thang máy tự lên khi có người bước vào.
 * hold: bật khi điều kiện còn đúng. latch: bật rồi giữ luôn. timer: giữ thêm `seconds` giây sau khi điều kiện hết đúng.
 * pulse: bật `seconds` giây kể từ lúc điều kiện VỪA đúng; muốn bật lại phải thả ra rồi làm lại (dùng cho nút nhấn đồng thời).
 */
export interface Signal { id: string; mode: 'hold' | 'latch' | 'timer' | 'pulse'; when: Expr; seconds?: number; holdSeconds?: number }

/**
 * plate: nút giẫm. lever: cần gạt một lần; có `flip` thì mỗi lần bước tới là đổi chiều.
 * eye: mắt thần, coi như "được giữ" khi có ánh sáng chiếu vào ô của nó.
 * zone: vùng vô hình rộng `w`, cao `h` (góc trên trái ở x, y), có người bước vào là biết.
 */
export interface Sensor { kind: 'plate' | 'lever' | 'eye' | 'zone'; x: number; y: number; w?: number; h?: number; flip?: boolean; zone?: string; /** Hộp cũng đè được nút. */ crates?: boolean; /** Chữ hiện trên nút, ví dụ thứ tự phải nhấn. */ mark?: string }
export type Barrier =
  | { kind: 'door' | 'bridge'; x: number; y: number; w: number; h: number; /** Lúc vào màn đã mở (cửa) hoặc đã có (cầu) sẵn. */ ready?: boolean; /** Cầu có sẵn, giẫm vào thì một lát sau biến mất rồi hiện lại. */ crumble?: boolean; /** Trông như đất thật nhưng giẫm vào là sập gần như ngay (hoặc sập khi luật cùng tên tắt). */ fake?: boolean }
  /** Bệ bật trên mặt đất: chạm vào là bay lên `up` ô, và bay ngang `side` ô mỗi giây. Có luật cùng tên thì chỉ bật khi luật đúng. */
  | { kind: 'spring'; x: number; y: number; w: number; up: number; side?: number }
  /** Mặt đất đóng băng: khó chạy đà, khó dừng. */
  | { kind: 'ice'; x: number; y: number; w: number }
  /** Vòng để bám khi ở trên không, tâm (x, y). `loose`: bám một lúc là rơi, lát sau có lại. */
  | { kind: 'ring'; x: number; y: number; loose?: boolean }
  /** Nền đứng được từ phía trên. Có `loop` thì chạy qua lại, không thì chạy tới `to` khi có tín hiệu và quay về khi mất. */
  | { kind: 'mover'; x: number; y: number; w: number; to: { x: number; y: number }; speed?: number; loop?: boolean; /** Đĩa cân: các đĩa cùng tên nối với nhau, bên nặng hơn đi về phía `to`. */ scale?: string; /** Quả cân đặt sẵn trên đĩa. */ weight?: number; /** Ghế xích đu theo cung tròn quanh trục (x, y), lệch tối đa `span` radian; bình thường đu giữa `lo` và `hi`, có tín hiệu `<tên>.hook` thì về hẳn đầu 0. */ /** Buồng của bánh xe quay quanh (x, y), bán kính `r`; `turn` giây một vòng (âm là quay ngược), bắt đầu ở phần `from` của vòng, 0 là đỉnh. */ orbit?: { x: number; y: number; r: number; turn: number; from: number }; swing?: { x: number; y: number; len: number; span: number; lo: number; hi: number; seconds: number } }
  /** Dốc cố định: mặt dốc đi từ (x, y) tới (x + w, y - rise). Đứng được từ phía trên. */
  | { kind: 'ramp'; x: number; y: number; w: number; rise: number }
  /** Nguồn sáng ở giữa ô (x, y). Ánh sáng chiếu qua người, bị chặn bởi đất, cửa đóng và hộp. */
  | { kind: 'light'; x: number; y: number; dir: 'left' | 'right' | 'down' | 'up' }
  /** Gương trong ô (x, y), nghiêng theo `at`; có tín hiệu cùng tên thì xoay sang hướng kia. `idle`: chưa có tín hiệu thì ánh sáng đi thẳng qua. */
  | { kind: 'mirror'; x: number; y: number; at: '/' | '\\'; idle?: boolean }
  /** Cầu bập bênh quanh trụ giữa; mỗi đầu lên xuống tối đa `drop` ô. Có tín hiệu cùng tên thì cầu bị khóa ngang. */
  | { kind: 'seesaw'; x: number; y: number; w: number; drop: number; /** Có người nhảy xuống một đầu thì bắn người đứng đầu kia lên chừng này ô. */ launch?: number }
  /**
   * Tia bắn từ mép vùng theo hướng `dir`, tới khi gặp đất, cửa đóng, hộp hoặc nhân vật cùng nguyên tố (người đó chắn cho bạn đứng sau).
   * Không có `element` thì nguy hiểm với mọi người. Tia luôn bật; có tín hiệu cùng tên thì tắt.
   */
  | { kind: 'beam'; x: number; y: number; w: number; h: number; dir: 'left' | 'right' | 'down'; element?: Role }
export interface Box { x: number; y: number; w: number; h: number }
export interface CrateSpot { x: number; y: number; /** Giới hạn tâm hộp, để không đẩy vào chỗ kẹt. */ min?: number; max?: number; /** Số người phải cùng đẩy. */ heavy?: number }

/** Bản đồ đã ghép luật puzzle cho một đội cụ thể (xem compileLevel). Tọa độ tính bằng ô, trục y hướng xuống; vật thể neo ở giữa cạnh đáy. */
export interface LevelMap {
  id: string
  name: string
  /** '#' đất, '.' trống, 'H' thang, 'F' dung nham, 'W' nước, 'A' axít */
  tiles: string[]
  spawns: { x: number; y: number }[]
  exits: { role: Role; x: number; y: number }[]
  gems: { role: Role | 'team'; x: number; y: number }[]
  sensors: Record<string, Sensor>
  barriers: Record<string, Barrier>
  crates: CrateSpot[]
  /** Bảng chữ treo trong màn, chỉ để đọc. */
  boards?: Record<string, { x: number; y: number; mark?: string }>
  signals: Signal[]
  /** Đứng được lên đầu nhau. Người đang cõng thì không nhảy được. */
  stack?: boolean
  /** Cả đội nối dây theo thứ tự xuất phát, mỗi đoạn dài chừng này ô. Có tín hiệu tên 'rope' thì chỉ nối khi tín hiệu bật. */
  rope?: number
  /** Khu của màn lớn: camera đứng ở từng khu. Mọi khu nằm gọn trong `view`. */
  areas?: Box[]
  view?: { w: number; h: number }
  /** Cờ lưu của cả đội, theo thứ tự. Sáng khi cả đội cùng đứng gần; có người gặp nạn thì cả đội về cờ gần nhất. */
  flags?: { x: number; y: number; /** Chỉ sáng được khi điều kiện này đúng. */ when?: Expr }[]
  /** Ném được người đang đứng trên đầu mình (cần `stack`). */
  toss?: boolean
  /**
   * Khói dâng từ hàng `from` lên hàng `to`, `speed` ô mỗi giây, bắt đầu khi điều kiện đúng. Chạm khói là gặp nạn.
   * Có `chase` thì là vật đuổi theo chiều ngang, từ cột `from` tới cột `to`, chỉ trong các hàng từ `top` tới `bottom`.
   */
  fog?: { when: Expr; from: number; to: number; speed: number; chase?: { look: 'snow' | 'spikes'; top: number; bottom: number } }
  /** Khi điều kiện đúng lần đầu, cả đội có `seconds` giây để thoát; hết giờ thì làm lại màn. */
  escape?: { when: Expr; seconds: number }
}

export interface Input {
  left: boolean
  right: boolean
  /** Nhảy; khi ở thang thì là leo lên. */
  jump: boolean
  /** Xuống thang. */
  down: boolean
}
export const NO_INPUT: Readonly<Input> = { left: false, right: false, jump: false, down: false }

export interface PlayerState {
  role: Role
  x: number
  y: number
  vx: number
  vy: number
  facing: 1 | -1
  grounded: boolean
  climbing: boolean
  /** Số nhịp còn được nhảy sau khi rời mép. */
  coyote: number
  /** Số nhịp còn nhớ lần bấm nhảy sớm. */
  jumpBuffer: number
  jumpHeld: boolean
  /** Đang bay lên do nhảy, nên thả nút sẽ cắt ngắn cú nhảy. */
  rising: boolean
  /** Trên dây: 0 không treo, 1 đang treo, 2 đang bám dây leo lên. */
  hang: 0 | 1 | 2
  /** Đang ghì chân để giữ dây. */
  brace: boolean
  /** Tên vòng đang bám, rỗng là không bám. */
  grip: string
  /** Đang bay theo đà vì bị ném hoặc bị bệ bật hất đi. */
  flung: boolean
  dead: boolean
  atExit: boolean
}

/**
 * Trạng thái của cả màn, do level-flow.ts quản lý. Nhân vật không bao giờ tự reset.
 * READY → PLAYING → COMPLETE, hoặc PLAYING → PLAYER_DIED → LEVEL_RESETTING → READY.
 */
export type LevelPhase = 'LEVEL_READY' | 'PLAYING' | 'PLAYER_DIED' | 'LEVEL_RESETTING' | 'LEVEL_COMPLETE'

export interface SignalState { on: boolean; /** Số nhịp đã giữ, hoặc còn lại với timer. */ t: number }
export interface MoverState { /** 0 ở đầu, 1 ở cuối. */ at: number; dir: 1 | -1; wait: number }
export interface CrateState { x: number; y: number; vy: number; /** Lớn hơn 0: đang mất, còn từng này nhịp thì trở về. */ lost: number }

/** Nguyên nhân chết: nguyên tố đã chạm, tia không nguyên tố, hoặc rơi khỏi bản đồ. */
export type DeathCause = Role | 'laser' | 'fall' | 'fog'

/** Toàn bộ trạng thái, chỉ gồm dữ liệu thuần để gửi qua mạng và tua lại được. */
export interface GameState {
  /** Nhịp mô phỏng, luôn tăng, không reset: dùng để đồng bộ mạng. */
  tick: number
  /** Thời gian chơi của lượt này, tính bằng nhịp. Bắt đầu từ thao tác đầu tiên của đội. */
  time: number
  phase: LevelPhase
  phaseTicks: number
  /** Số lần cả đội đã phải làm lại màn. */
  resets: number
  players: PlayerState[]
  gems: boolean[]
  /** Ai đang đè lên từng nút ('crate' là hộp). */
  held: Record<string, string[]>
  levers: Record<string, boolean>
  signals: Record<string, SignalState>
  /** Cửa và cầu: 0 là tắt hẳn, 1 là bật hẳn. */
  barriers: Record<string, number>
  movers: Record<string, MoverState>
  crates: CrateState[]
  /** Số nhịp còn lại để thoát; -1 khi chưa bắt đầu. */
  escape: number
  /** Độ cao mặt khói; null khi chưa có. */
  fog: number | null
  /** Cờ xa nhất đã sáng, -1 là chưa có; `saved` là cả màn đúng lúc cờ đó sáng (không sửa sau khi tạo). */
  flag: number
  saved: GameState | null
  /** Vì sao lượt này hỏng. */
  failed: 'death' | 'timeout' | null
}

export type GameEvent =
  | { type: 'jump' | 'land' | 'spring' | 'toss' | 'grip'; role: Role; x: number; y: number }
  | { type: 'death'; role: Role; x: number; y: number; cause: DeathCause }
  | { type: 'gem'; role: Role; x: number; y: number; gem: number }
  | { type: 'phase'; phase: LevelPhase }
  | { type: 'sensor'; id: string; on: boolean }
  | { type: 'signal'; id: string; on: boolean }
  | { type: 'escape' | 'timeout' | 'fog' }
  | { type: 'flag'; flag: number }
