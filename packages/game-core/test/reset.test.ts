import { describe, expect, it } from 'vitest'
import { trainingLevel } from '@trio/levels'
import { cloneState, createState, DIED_TICKS, RESETTING_TICKS, ROLES, step, type GameEvent, type GameState, type LevelMap, type Role } from '../src/index.ts'
import { I, mapOf } from './helpers.ts'

const TILE: Record<Role, string> = { fire: 'F', water: 'W', acid: 'A' }
const other = (r: Role) => ROLES[(ROLES.indexOf(r) + 1) % 3]!
/** Đường thẳng: xuất phát, hồ ở ô 8–10, cửa thoát ở xa. */
const lane = (pool: string, extra: Partial<LevelMap> = {}): LevelMap => ({
  ...mapOf([...Array(6).fill('#' + '.'.repeat(18) + '#'), '########' + pool.repeat(3) + '#########', '#'.repeat(20)]),
  spawns: [{ x: 2, y: 6 }, { x: 3, y: 6 }, { x: 4, y: 6 }], ...extra,
})
const all = (roles: readonly Role[], keys: string) => Object.fromEntries(roles.map((r) => [r, I(keys)]))
function until(map: LevelMap, s: GameState, keys: Partial<Record<Role, string>>, stop: (s: GameState) => boolean, max = 600) {
  const events: GameEvent[] = []
  for (let i = 0; i < max && !stop(s); i++) events.push(...step(map, s, Object.fromEntries(Object.entries(keys).map(([r, k]) => [r, I(k)]))))
  expect(stop(s)).toBe(true)
  return events
}
const phases = (e: GameEvent[]) => e.flatMap((x) => (x.type === 'phase' ? [x.phase] : []))
/** So với màn mới tinh; chỉ bỏ qua đúng các trường được phép giữ lại (kể cả vùng bản đồ đã khám phá). */
const expectFresh = (map: LevelMap, s: GameState) => {
  const fresh = createState(map, s.players.map((p) => p.role))
  expect({ ...cloneState(s), tick: 0, resets: 0, seen: fresh.seen, phase: 'LEVEL_READY', phaseTicks: 0 }).toEqual(fresh)
}

const teams: Role[][] = [['fire', 'water'], ['fire', 'acid'], ['water', 'acid'], ['fire', 'water', 'acid']]
describe('một người chết thì cả màn làm lại', () => {
  for (const team of teams) for (const victim of team)
    it(`${team.length} người (${team.join('+')}): ${victim} chết`, () => {
      const map = lane(TILE[other(victim)], { gems: team.map((role, i) => ({ role, x: 5 + i * 0.4, y: 5.4 })) })
      const s = createState(map, team)
      const events = until(map, s, { ...Object.fromEntries(team.map((r) => [r, 'RJ'])), [victim]: 'R' }, (s) => s.phase === 'PLAYER_DIED')
      expect(s.gems.some(Boolean)).toBe(true); expect(s.time).toBeGreaterThan(30)
      events.push(...until(map, s, {}, (s) => s.phase === 'LEVEL_READY'))
      expect(phases(events)).toEqual(['PLAYING', 'PLAYER_DIED', 'LEVEL_RESETTING', 'LEVEL_READY'])
      expectFresh(map, s)
      expect(s.resets).toBe(1)
    })

  it('rơi khỏi bản đồ cũng là chết', () => {
    const map = { ...lane('F'), tiles: [...Array(6).fill('#' + '.'.repeat(18) + '#'), '#######.....########'] }
    const s = createState(map, ['fire', 'water'])
    const events = until(map, s, { fire: 'R' }, (s) => s.phase === 'PLAYER_DIED')
    expect(events.find((e) => e.type === 'death')).toMatchObject({ role: 'fire', cause: 'fall' })
    until(map, s, {}, (s) => s.phase === 'LEVEL_READY'); expectFresh(map, s)
  })
})

describe('trong lúc reset', () => {
  const start = () => { const map = lane('A'), s = createState(map, ROLES); until(map, s, { fire: 'R', water: 'R', acid: 'RJ' }, (s) => s.phase === 'PLAYER_DIED'); return { map, s } }
  it('mọi người bị khóa điều khiển và thế giới đứng yên', () => {
    const { map, s } = start(), frozen = s.players.map((p) => [p.x, p.y]), time = s.time
    for (let i = 0; i < DIED_TICKS - 1; i++) step(map, s, all(ROLES, i % 2 ? 'LJ' : 'R'))
    expect(s.phase).toBe('PLAYER_DIED'); expect(s.players.map((p) => [p.x, p.y])).toEqual(frozen); expect(s.time).toBe(time)
    for (let i = 0; i < RESETTING_TICKS; i++) step(map, s, all(ROLES, 'R'))
    expect(s.phase).toBe('LEVEL_RESETTING'); expect(s.players.map((p) => p.x)).toEqual([2, 3, 4])
  })
  it('hai người chết cùng nhịp hoặc gần nhau chỉ reset một lần', () => {
    for (const gap of [0, 0.05, 0.4]) {
      const map = lane('A', { spawns: [{ x: 4, y: 6 }, { x: 4 - gap, y: 6 }, { x: 2, y: 6 }] }), s = createState(map, ['fire', 'water'])
      const events = until(map, s, { fire: 'R', water: 'R' }, (s) => s.phase === 'PLAYER_DIED')
      if (!gap) expect(events.filter((e) => e.type === 'death')).toHaveLength(2)
      events.push(...until(map, s, {}, (s) => s.phase === 'LEVEL_READY'))
      for (let i = 0; i < 300; i++) events.push(...step(map, s, {}))
      expect(s.resets).toBe(1); expect(phases(events).filter((p) => p === 'LEVEL_RESETTING')).toHaveLength(1); expectFresh(map, s)
    }
  })
  it('đang leo thang lúc đồng đội chết: không bị giữ trạng thái leo', () => {
    const tiles = [...Array(2).fill('#' + '.'.repeat(18) + '#'), ...Array(4).fill('#.H' + '.'.repeat(16) + '#'), '########AAA#########', '#'.repeat(20)]
    const map = lane('A', { tiles, spawns: [{ x: 2.5, y: 6 }, { x: 6, y: 6 }, { x: 4, y: 6 }] }), s = createState(map, ['fire', 'water'])
    until(map, s, { fire: 'J', water: 'R' }, (s) => s.phase === 'PLAYER_DIED')
    expect(s.players[0]!.climbing).toBe(true)
    until(map, s, {}, (s) => s.phase === 'LEVEL_READY'); expectFresh(map, s)
  })
  it('đè nút suốt lúc reset: vẫn chạy được ngay, nhưng không tự nhảy', () => {
    const { map, s } = start()
    const events = until(map, s, { fire: 'RJ', water: 'J' }, (s) => s.phase === 'PLAYING')
    for (let i = 0; i < 20; i++) events.push(...step(map, s, { fire: I('RJ'), water: I('J') }))
    expect(events.some((e) => e.type === 'jump')).toBe(false); expect(s.players[0]!.x).toBeGreaterThan(3)
    step(map, s, {}); expect(step(map, s, { water: I('J') }).some((e) => e.type === 'jump')).toBe(true)
  })
  it('chết 50 lần liên tiếp vẫn về đúng trạng thái đầu và chơi tiếp được', () => {
    const map = lane('A'), s = createState(map, ROLES)
    for (let n = 1; n <= 50; n++) {
      until(map, s, { [n % 2 ? 'fire' : 'water']: 'R', acid: 'RJ' }, (s) => s.phase === 'PLAYER_DIED')
      until(map, s, {}, (s) => s.phase === 'LEVEL_READY'); expectFresh(map, s); expect(s.resets).toBe(n)
    }
  })
})

describe('thắng và thua sát nhau', () => {
  const exits = (fireX: number) => [{ role: 'fire' as const, x: fireX, y: 6 }, { role: 'water' as const, x: 3, y: 6 }, { role: 'acid' as const, x: 4, y: 6 }]
  it('chết đúng nhịp cả đội đủ điều kiện thắng: tính là thua', () => {
    const map = lane('A', { exits: exits(2) }), s = createState(map, ['fire', 'water'])
    step(map, s, { fire: I('J') }); for (let i = 0; i < 60; i++) if (s.phase !== 'LEVEL_COMPLETE') step(map, s, {})
    expect(s.phase).toBe('LEVEL_COMPLETE') // đối chứng: không ai chết thì thắng
    // Dừng ở đúng nhịp ngay trước khi thắng, rồi tách làm hai: một bên giữ nguyên, một bên Lửa chạm axít.
    const t = createState(map, ['fire', 'water']); let before = t
    step(map, t, { water: I('J') }); while (t.phase === 'PLAYING') { before = cloneState(t); step(map, t, {}) }
    const safe = cloneState(before), lost = cloneState(before)
    Object.assign(lost.players[0]!, { x: 9.5, y: 6.2, grounded: false })
    step(map, safe, {}); step(map, lost, {})
    expect(safe.phase).toBe('LEVEL_COMPLETE'); expect(lost.phase).toBe('PLAYER_DIED')
  })
  it('đã thắng thì không thể chết hay reset nữa', () => {
    const map = lane('A', { exits: exits(2) }), s = createState(map, ['fire', 'water', 'acid'])
    step(map, s, { fire: I('J') }); while (s.phase === 'PLAYING') step(map, s, {})
    const events: GameEvent[] = []; for (let i = 0; i < 400; i++) events.push(...step(map, s, all(ROLES, 'R')))
    expect(s.phase).toBe('LEVEL_COMPLETE'); expect(events).toEqual([]); expect(s.resets).toBe(0)
  })
})

it('đồng hồ chỉ chạy từ thao tác đầu tiên', () => {
  const s = createState(trainingLevel, ROLES)
  for (let i = 0; i < 100; i++) step(trainingLevel, s, {})
  expect([s.phase, s.time, s.tick]).toEqual(['LEVEL_READY', 0, 100])
  step(trainingLevel, s, { acid: I('R') }); expect([s.phase, s.time]).toEqual(['PLAYING', 1])
})
