import { DIED_TICKS, RESETTING_TICKS } from './constants.ts'
import { createPuzzle } from './puzzle.ts'
import { simulate, type Inputs } from './step.ts'
import type { GameEvent, GameState, LevelMap, LevelPhase, Role } from './types.ts'

export { canDescend, type Inputs } from './step.ts'
export { tileAt } from './puzzle.ts'

export function createState(map: LevelMap, roles: readonly Role[]): GameState {
  if (new Set(roles).size !== roles.length) throw new Error('Không được trùng nhân vật')
  return {
    tick: 0, time: 0, phase: 'LEVEL_READY', phaseTicks: 0, resets: 0,
    players: roles.map((role, i) => {
      const s = map.spawns[i]
      if (!s) throw new Error('Thiếu vị trí xuất phát')
      return {
        role, x: s.x, y: s.y, vx: 0, vy: 0, facing: 1, grounded: true, climbing: false,
        coyote: 0, jumpBuffer: 0, jumpHeld: false, rising: false, dead: false, atExit: false,
      }
    }),
    gems: map.gems.map(() => false),
    ...createPuzzle(map), escape: -1, failed: null,
  }
}

const mapValues = <A, B>(o: Record<string, A>, fn: (v: A) => B) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, fn(v)])) as Record<string, B>
export const cloneState = (s: GameState): GameState => ({
  ...s, players: s.players.map((p) => ({ ...p })), gems: [...s.gems],
  held: mapValues(s.held, (v) => [...v]), levers: { ...s.levers }, signals: mapValues(s.signals, (v) => ({ ...v })),
  barriers: { ...s.barriers }, movers: mapValues(s.movers, (v) => ({ ...v })), crates: s.crates.map((c) => ({ ...c })),
})

/**
 * Nơi DUY NHẤT đưa màn chơi về ban đầu. Thay toàn bộ trạng thái bằng một trạng thái mới tinh rồi chỉ giữ lại
 * vài trường liệt kê dưới đây, nên công tắc, cửa, thang máy... thêm vào GameState sau này tự động được reset.
 */
function resetLevel(map: LevelMap, state: GameState): void {
  const fresh = createState(map, state.players.map((p) => p.role))
  const held = state.players.map((p) => p.jumpHeld)
  Object.assign(state, fresh, { tick: state.tick, resets: state.resets + 1 })
  // Ai còn đang đè nút nhảy thì phải thả ra bấm lại, tránh tự nhảy ngay khi vào màn.
  state.players.forEach((p, i) => { p.jumpHeld = held[i]! })
}

/**
 * Tiến một nhịp. Sửa trực tiếp `state` và trả về sự kiện để phát hiệu ứng, âm thanh.
 * Cùng trạng thái và input luôn cho cùng kết quả; không đọc giờ hệ thống hay số ngẫu nhiên.
 * `guess` dùng cho client đoán trước: chết, hết giờ và chiến thắng chỉ đến từ server.
 */
export function step(map: LevelMap, state: GameState, inputs: Inputs, guess = false): GameEvent[] {
  const events: GameEvent[] = []
  const enter = (phase: LevelPhase) => { state.phase = phase; state.phaseTicks = 0; events.push({ type: 'phase', phase }) }
  state.tick++
  state.phaseTicks++

  if (state.phase === 'LEVEL_READY') {
    const begun = state.players.some((p) => {
      const i = inputs[p.role]
      return i && (i.left || i.right || i.down || (i.jump && !p.jumpHeld))
    })
    if (begun) enter('PLAYING')
  }

  if (state.phase === 'PLAYING') {
    state.time++
    // Cái chết luôn được xét trước chiến thắng: cùng một nhịp thì tính là thua.
    if (simulate(map, state, inputs, events, guess)) { state.failed ??= 'death'; enter('PLAYER_DIED') }
    else if (!guess && state.players.every((p) => p.atExit)) enter('LEVEL_COMPLETE')
    return events
  }

  // Ngoài lúc chơi, cả thế giới đứng yên và không ai điều khiển được; chỉ ghi nhớ nút nhảy còn đang đè.
  for (const p of state.players) p.jumpHeld = inputs[p.role]?.jump ?? false

  if (state.phase === 'PLAYER_DIED' && state.phaseTicks >= DIED_TICKS) {
    resetLevel(map, state)
    enter('LEVEL_RESETTING')
  } else if (state.phase === 'LEVEL_RESETTING' && state.phaseTicks >= RESETTING_TICKS) enter('LEVEL_READY')
  return events
}
