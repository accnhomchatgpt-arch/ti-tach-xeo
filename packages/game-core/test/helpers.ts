import { createState, step, type GameState, type Input, type LevelMap, type Role } from '../src/index.ts'

export const I = (keys = ''): Input => ({
  left: keys.includes('L'), right: keys.includes('R'), jump: keys.includes('J'), down: keys.includes('D'),
})

export function mapOf(rows: string[], spawn = { x: 2.5, y: rows.length - 1 }): LevelMap {
  return { id: 't', name: 't', tiles: rows, spawns: [spawn, spawn, spawn], exits: [], gems: [], sensors: {}, barriers: {}, crates: [], signals: [] }
}

/** Nướng cửa và cầu vào địa hình: cửa trong `on` là mở, cầu trong `on` là hiện. */
export function bake(map: LevelMap, on: string[]): LevelMap {
  const tiles = map.tiles.map((r) => [...r])
  for (const [id, b] of Object.entries(map.barriers)) {
    if ((b.kind !== 'door' && b.kind !== 'bridge') || (b.kind === 'door') === on.includes(id)) continue
    for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) tiles[y]![x] = '#'
  }
  return { ...map, tiles: tiles.map((r) => r.join('')) }
}

export function run(map: LevelMap, s: GameState, role: Role, keys: string, ticks: number) {
  const events = []
  for (let i = 0; i < ticks; i++) events.push(...step(map, s, { [role]: I(keys) }))
  return events
}

const MOVES = ['', 'L', 'R', 'J', 'LJ', 'RJ', 'D'].map(I)
/** Tìm mọi chỗ đứng được bằng vật lý thật: thử mọi tổ hợp nút, giữ mỗi tổ hợp vài nhịp. */
export function explore(map: LevelMap, role: Role, from: { x: number; y: number }, hold = 5) {
  const bare: LevelMap = { ...map, spawns: [from], gems: [], exits: [], sensors: {}, barriers: {}, crates: [], signals: [] }
  const start = createState(bare, [role])
  const seen = new Set<string>(), queue = [start], stands: { x: number; y: number }[] = []
  for (let n = 0; n < queue.length; n++) {
    for (const input of MOVES) {
      const s: GameState = { ...queue[n]!, players: [{ ...queue[n]!.players[0]! }], held: {}, crates: [] }
      const p = s.players[0]!
      for (let i = 0; i < hold && !p.dead; i++) step(bare, s, { [role]: input })
      if (p.dead) continue
      const key = [Math.round(p.x * 5), Math.round(p.y * 5), Math.round(p.vx / 3), Math.round(p.vy / 3), p.grounded, p.climbing, p.rising, p.jumpHeld].join()
      if (seen.has(key)) continue
      seen.add(key); queue.push(s)
      if (p.grounded) stands.push({ x: p.x, y: p.y })
    }
  }
  return { stands, reaches: (t: { x: number; y: number }, dx = 0.5) => stands.some((s) => Math.abs(s.x - t.x) < dx && Math.abs(s.y - t.y) < 0.35) }
}
