import type { LevelMap, Signal } from '@trio/game-core'
import type { Paper, Sketch } from './draw.ts'
import { NONE, sheet } from './grand.ts'

/** Đồ nghề chung cho bốn mươi màn 45 đến 84. */

/** Khu của bản đồ `cols` × `rows`, đánh số theo đường rắn bò: hàng trên trái sang phải, hàng dưới phải sang trái. */
const snake = (cols: number, rows: number) => Array.from({ length: rows }, (_, j) => Array.from({ length: cols }, (_, i): [number, number] => [j % 2 ? cols - 1 - i : i, j])).flat()
export const land = (cols: number, rows: number, build: (d: Paper) => void) => ({ ...NONE, shared: sheet(cols, rows, snake(cols, rows), build) })
/** Luật cho 2 và 3 người viết chung một hàm. */
export const rules = (make: (three: boolean) => Signal[], more: Partial<Omit<Sketch['coop2'], 'signals'>> = {}): Pick<Sketch, 'coop2' | 'coop3'> => ({ coop2: { signals: make(false), ...more }, coop3: { signals: make(true), ...more } })
export const tips = (two: string[], three = two) => ({ hint2: two, hint3: three })
/** Hành lang: trống từ trần `top` xuống mặt đất `ground`. */
export const hall = (d: Paper, x: number, w: number, top: number, ground: number) => d.air(x, top, w, ground - top)
/** Vực thông xuống đáy bản đồ, chỉ dùng ở hàng khu cuối. */
export const gulf = (d: Paper, x: number, ground: number, w: number, bottom: number) => d.air(x, ground, w, bottom - ground)
/** Cột đá đứng giữa vực. */
export const post = (d: Paper, x: number, top: number, w: number, bottom: number) => d.rock(x, top, w, bottom - top)
/** Bậc đá trên mặt đất `ground`, cao `h`. */
export const block = (d: Paper, x: number, ground: number, w: number, h: number) => d.rock(x, ground - h, w, h)
/** Dãy vòng bám: mỗi phần tử [x, y] hoặc [x, y, 1] nếu là vòng lỏng. */
export const rings = (d: Paper, id: string, ...at: [number, number, 1?][]) => at.forEach(([x, y, loose], i) => d.ring(id + i, x, y, !!loose))
/** Nền chạy qua lại. */
export const shuttle = (d: Paper, id: string, x: number, y: number, w: number, to: [number, number], speed = 4) => d.add(id, { kind: 'mover', x, y, w, to: { x: to[0], y: to[1] }, speed, loop: true })
/** Nền chạy tới `to` khi có tín hiệu, mất tín hiệu thì về. */
export const lift = (d: Paper, id: string, x: number, y: number, w: number, to: [number, number], speed = 4) => d.add(id, { kind: 'mover', x, y, w, to: { x: to[0], y: to[1] }, speed })
/** Cửa đang mở sẵn, chờ dịp đóng sập. */
export const gate = (d: Paper, id: string, x: number, ground: number, h: number) => d.add(id, { kind: 'door', x, y: ground - h, w: 1, h, ready: true })
/** Sàn đặc đang có sẵn, sập khi luật cùng tên tắt. */
export const trapdoor = (d: Paper, id: string, x: number, y: number, w: number) => { d.air(x, y, w, 1); d.add(id, { kind: 'bridge', x, y, w, h: 1, fake: true, ready: true }) }
export type Chase = NonNullable<LevelMap['fog']>
