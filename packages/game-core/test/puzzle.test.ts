import { describe, expect, it } from 'vitest'
import { cloneState, compileLevel, createState, step, validateLevel, type Barrier, type Expr, type GameState, type LevelMap, type Role, type Signal } from '../src/index.ts'
import { levels } from '@trio/levels'
import { I, mapOf, run } from './helpers.ts'

const W = 24
/** Phòng phẳng, sàn ở y = 6. */
const room = (extra: Partial<LevelMap> = {}, floor = '#'.repeat(W)): LevelMap => ({
  ...mapOf([...Array(6).fill('#' + '.'.repeat(W - 2) + '#'), floor, '#'.repeat(W)]), spawns: [{ x: 2.5, y: 6 }, { x: 4.5, y: 6 }, { x: 6.5, y: 6 }], ...extra,
})
const plate = (x: number, more = {}) => ({ kind: 'plate' as const, x, y: 6, ...more }), lever = (x: number) => ({ kind: 'lever' as const, x, y: 6 })
const door = (x: number): Barrier => ({ kind: 'door', x, y: 3, w: 1, h: 3 })
const sig = (id: string, mode: Signal['mode'], when: Expr, more: Partial<Signal> = {}): Signal => ({ id, mode, when, ...more })
const start = (map: LevelMap, team: Role[] = ['fire', 'water']) => { const s = createState(map, team); s.phase = 'PLAYING'; return s }
const idle = (map: LevelMap, s: GameState, ticks: number) => run(map, s, 'fire', '', ticks)
const put = (s: GameState, i: number, x: number, y = 6) => Object.assign(s.players[i]!, { x, y, vx: 0, vy: 0, grounded: true })

describe('nút, cần gạt và tín hiệu', () => {
  it('Pressure Switch: cửa mở khi giữ nút, đóng khi rời', () => {
    const map = room({ sensors: { p: plate(2.5) }, barriers: { d: door(12) }, signals: [sig('d', 'hold', { held: 'p' })] }), s = start(map)
    idle(map, s, 40); expect(s.barriers.d).toBe(1); expect(s.held.p).toEqual(['fire'])
    put(s, 0, 9); idle(map, s, 40); expect(s.barriers.d).toBe(0)
    run(map, s, 'fire', 'R', 120); expect(s.players[0]!.x).toBeCloseTo(12 - 0.35)
  })
  it('Timed Switch: giữ thêm đúng số giây sau khi rời nút', () => {
    const map = room({ sensors: { p: plate(2.5) }, barriers: { d: door(12) }, signals: [sig('d', 'timer', { held: 'p' }, { seconds: 2 })] }), s = start(map)
    idle(map, s, 10); put(s, 0, 9); idle(map, s, 119); expect(s.signals.d!.on).toBe(true); idle(map, s, 3); expect(s.signals.d!.on).toBe(false)
  })
  it('Sequential Activation: gạt sai thứ tự thì chưa mở', () => {
    const map = room({ sensors: { one: lever(9), two: lever(15) }, barriers: { d: door(20) }, signals: [sig('first', 'latch', { lever: 'one' }), sig('d', 'latch', { all: [{ signal: 'first' }, { lever: 'two' }] })] }), s = start(map)
    put(s, 0, 15); idle(map, s, 5); expect(s.signals.d!.on).toBe(false); put(s, 0, 9); idle(map, s, 5); expect(s.signals.d!.on).toBe(true)
  })
  it('Simultaneous Activation: phải cùng giữ đủ lâu, ngắt là tính lại từ đầu', () => {
    const map = room({ sensors: { p: plate(2.5), q: plate(10) }, barriers: { d: door(20) }, signals: [sig('d', 'latch', { all: [{ held: 'p' }, { held: 'q' }] }, { holdSeconds: 1 })] }), s = start(map)
    put(s, 1, 10); idle(map, s, 50); expect(s.signals.d!.on).toBe(false)
    put(s, 1, 13); idle(map, s, 2); put(s, 1, 10); idle(map, s, 50); expect(s.signals.d!.on).toBe(false); idle(map, s, 15); expect(s.signals.d!.on).toBe(true)
  })
  it('Multi-Element Gate: đứng nhầm nút của nhau thì không mở', () => {
    const map = room({ sensors: { p: plate(2.5), q: plate(10) }, barriers: { d: door(20) }, signals: [sig('d', 'latch', { all: [{ held: 'p', by: 'fire' }, { held: 'q', by: 'water' }] })] }), s = start(map)
    put(s, 0, 10); put(s, 1, 2.5); idle(map, s, 60); expect(s.signals.d!.on).toBe(false); put(s, 0, 2.5); put(s, 1, 10); idle(map, s, 3); expect(s.signals.d!.on).toBe(true)
  })
  it('Collectible Gate: chỉ tính vật phẩm của người đang chơi', () => {
    const map = room({ gems: [{ role: 'fire', x: 9, y: 5 }, { role: 'water', x: 10, y: 5 }, { role: 'acid', x: 11, y: 5 }, { role: 'team', x: 12, y: 1 }], barriers: { d: door(20) }, signals: [sig('d', 'latch', { collected: 'all' })] }), s = start(map)
    put(s, 0, 9); idle(map, s, 3); expect(s.signals.d!.on).toBe(false); put(s, 1, 10); idle(map, s, 3); expect(s.signals.d!.on).toBe(true)
  })
  it('Cooperative Door: người qua trước giữ cửa cho người sau', () => {
    const map = room({ sensors: { near: plate(9), far: plate(15) }, barriers: { d: door(12) }, signals: [sig('d', 'hold', { any: [{ held: 'near' }, { held: 'far' }] })] }), s = start(map)
    put(s, 0, 9); idle(map, s, 30); run(map, s, 'water', 'R', 130); expect(s.players[1]!.x).toBeGreaterThan(14)
    put(s, 1, 15); run(map, s, 'fire', 'R', 90); expect(s.players[0]!.x).toBeGreaterThan(13.4)
  })
})

describe('cửa và cầu', () => {
  it('cửa không nghiền người đứng giữa, đóng khi người đó đi ra', () => {
    const map = room({ sensors: { p: plate(2.5) }, barriers: { d: door(12) }, signals: [sig('d', 'hold', { held: 'p' })] }), s = start(map)
    idle(map, s, 30); put(s, 1, 12.5); put(s, 0, 5); idle(map, s, 200); expect(s.barriers.d).toBeGreaterThanOrEqual(0.5)
    run(map, s, 'water', 'R', 60); expect(s.barriers.d).toBe(0)
  })
  const pool = '#'.repeat(8) + 'FFFFFF' + '#'.repeat(W - 14)
  const bridge = room({ sensors: { p: plate(2.5) }, barriers: { b: { kind: 'bridge', x: 8, y: 6, w: 6, h: 1 } }, signals: [sig('b', 'hold', { held: 'p' })] }, pool)
  it('Elemental Bridge: có người giữ nút thì đi qua được, thả ra thì chết', () => {
    const s = start(bridge); idle(bridge, s, 30); run(bridge, s, 'water', 'R', 60); expect(s.players[1]!.x).toBeGreaterThan(9); expect(s.phase).toBe('PLAYING')
    put(s, 1, 11); put(s, 0, 5); idle(bridge, s, 40); expect(s.phase).toBe('PLAYER_DIED')
  })
  it('cầu hiện ra khi Lửa đang lội: được nâng lên mặt cầu, không kẹt', () => {
    const s = start(bridge, ['water', 'fire']); put(s, 0, 5); put(s, 1, 11, 6.3); idle(bridge, s, 2); put(s, 0, 2.5); idle(bridge, s, 30)
    expect(s.players[1]!.y).toBe(6); const x = s.players[1]!.x; run(bridge, s, 'fire', 'R', 30); expect(s.players[1]!.x).toBeGreaterThan(x + 1.5)
  })
  it('nhảy từ dưới lên đụng đáy hồ thì cộc đầu, không chết', () => {
    const map = mapOf(['##########', '#........#', '####AAA###', '#........#', '#........#', '#........#', '##########'], { x: 5.5, y: 6 }), s = start(map, ['fire'])
    const e = run(map, s, 'fire', 'J', 60); expect(e.some((x) => x.type === 'jump')).toBe(true); expect(s.phase).toBe('PLAYING'); expect(s.players[0]!.y).toBe(6)
  })
})

describe('thang máy và nền di chuyển', () => {
  const lift = (signals: Signal[]) => room({ sensors: { p: plate(2.5), l: lever(6.5) }, barriers: { up: { kind: 'mover', x: 10, y: 6, w: 3, to: { x: 10, y: 3 } } }, signals })
  it('Elevator: chở người lên khi có người giữ nút, đi xuống khi thả', () => {
    const map = lift([sig('up', 'hold', { held: 'p' })]), s = start(map)
    put(s, 1, 11.5); idle(map, s, 70); expect(s.players[1]).toMatchObject({ y: 3, grounded: true })
    put(s, 0, 5); idle(map, s, 70); expect(s.players[1]).toMatchObject({ y: 6, grounded: true })
  })
  it('chế độ tự động: chỉ lên khi có người bước vào, rồi quay về đón người sau', () => {
    const map = lift([sig('up.auto', 'hold', { lever: 'l' })]), s = start(map)
    idle(map, s, 60); expect(s.movers.up!.at).toBe(0); s.levers.l = true; idle(map, s, 60); expect(s.movers.up!.at).toBe(0)
    put(s, 1, 11.5); idle(map, s, 60); expect(s.players[1]!.y).toBe(3); put(s, 1, 20); idle(map, s, 60); expect(s.movers.up!.at).toBe(0)
  })
  it('nhảy trên thang máy đang chạy vẫn đáp xuống nó, cả lúc lên lẫn lúc xuống', () => {
    const map = lift([sig('up', 'hold', { held: 'p' })])
    for (const wait of [2, 10, 20, 30]) for (const down of [false, true]) {
      const s = start(map); put(s, 1, 11.5); if (down) { idle(map, s, 70); put(s, 0, 5) } else idle(map, s, wait)
      if (down) idle(map, s, wait); run(map, s, 'water', 'J', 4); idle(map, s, 120)
      expect(s.players[1]!.y).toBe(down ? 6 : 3)
    }
  })
  it('Moving Platform: chở người ngang qua hồ và đưa trở lại', () => {
    const floor = '#'.repeat(6) + 'AAAAAAAAAAAA' + '#'.repeat(W - 18)
    const map = room({ barriers: { f: { kind: 'mover', x: 6, y: 6, w: 3, to: { x: 15, y: 6 }, loop: true } } }, floor), s = start(map, ['fire'])
    put(s, 0, 7.5); const ride = (to: number) => { for (let i = 0; i < 400 && s.movers.f!.at !== to; i++) idle(map, s, 1) }; ride(1); expect(s.players[0]!.x).toBeCloseTo(16.5); expect(s.phase).toBe('PLAYING')
    ride(0); expect(s.players[0]!.x).toBeCloseTo(7.5)
  })
  it('đứng trên nền chạy vào tường thì bị tường giữ lại, không xuyên', () => {
    const tiles = [...Array(5).fill('#' + '.'.repeat(W - 2) + '#'), '#............#' + '.'.repeat(W - 15) + '#', '######AAAAAAAAAAAA######', '#'.repeat(W)]
    const map = { ...room({ barriers: { f: { kind: 'mover', x: 6, y: 6, w: 3, to: { x: 12, y: 6 }, loop: true } } }), tiles }, s = start(map, ['fire'])
    put(s, 0, 8.5); for (let i = 0; i < 160 && s.phase === 'PLAYING'; i++) { idle(map, s, 1); expect(s.players[0]!.x).toBeLessThanOrEqual(13 - 0.35 + 1e-6) }
  })
})

describe('Pushable Crate', () => {
  const crates = [{ x: 9, y: 6, min: 4, max: 18 }]
  it('đẩy được, chậm hơn chạy, dừng ở giới hạn, đứng lên trên được', () => {
    const map = room({ crates }), s = start(map, ['fire']); run(map, s, 'fire', 'R', 60); const x = s.crates[0]!.x; run(map, s, 'fire', 'R', 60)
    expect(s.crates[0]!.x - x).toBeCloseTo(3, 1); run(map, s, 'fire', 'R', 300); expect(s.crates[0]!.x).toBe(18); expect(s.players[0]!.x).toBeCloseTo(17.15)
    put(s, 0, 18, 5); idle(map, s, 5); expect(s.players[0]).toMatchObject({ y: 5, grounded: true })
  })
  it('không đẩy hộp xuyên đồng đội; người đứng trên hộp đi theo hộp', () => {
    const map = room({ crates }), s = start(map); put(s, 1, 11); run(map, s, 'fire', 'R', 200); expect(s.crates[0]!.x).toBeLessThanOrEqual(11 - 0.85 + 1e-6)
    const t = start(map); put(t, 1, 9, 5); idle(map, t, 2); run(map, t, 'fire', 'R', 160); expect(t.crates[0]!.x).toBeGreaterThan(10); expect(t.players[1]!.x).toBeCloseTo(t.crates[0]!.x, 1); expect(t.players[1]!.y).toBe(5)
  })
  it('hộp đè nút được nếu nút cho phép; rơi xuống hồ thì tự về chỗ cũ', () => {
    const floor = '#'.repeat(14) + 'WW' + '#'.repeat(W - 16)
    const map = room({ crates: [{ x: 9, y: 6 }], sensors: { yes: plate(9, { crates: true }), no: plate(9) } }, floor), s = start(map, ['fire']); idle(map, s, 2)
    expect([s.held.yes, s.held.no]).toEqual([['crate'], []])
    for (let i = 0; i < 400 && !s.crates[0]!.lost; i++) run(map, s, 'fire', 'R', 1)
    expect(s.crates[0]!.lost).toBeGreaterThan(0); put(s, 0, 2.5); idle(map, s, 90); expect(s.crates[0]).toMatchObject({ x: 9, y: 6, lost: 0 })
  })
})

describe('reset và dữ liệu', () => {
  it('Timed Escape: hết giờ thì cả đội làm lại màn', () => {
    const map = room({ sensors: { l: lever(9) }, escape: { when: { lever: 'l' }, seconds: 3 } }), s = start(map)
    idle(map, s, 100); expect(s.escape).toBe(-1); put(s, 0, 9); idle(map, s, 175); expect(s.phase).toBe('PLAYING'); idle(map, s, 10)
    expect([s.phase, s.failed]).toEqual(['PLAYER_DIED', 'timeout']); idle(map, s, 120); expect([s.phase, s.failed, s.escape, s.levers.l]).toEqual(['LEVEL_READY', null, -1, false])
  })
  it('một người chết giữa chừng: nút, cần, cửa, cầu, thang máy, hộp và đồng hồ đều về ban đầu', () => {
    const floor = '#'.repeat(16) + 'FF' + '#'.repeat(W - 18)
    const map = room({
      sensors: { p: plate(2.5), l: lever(4.5) }, crates: [{ x: 9, y: 6 }], gems: [{ role: 'fire', x: 2.5, y: 5 }], escape: { when: { lever: 'l' }, seconds: 60 },
      barriers: { d: door(20), b: { kind: 'bridge', x: 17, y: 6, w: 1, h: 1 }, up: { kind: 'mover', x: 6, y: 6, w: 2, to: { x: 6, y: 3 } }, f: { kind: 'mover', x: 11, y: 3, w: 2, to: { x: 14, y: 3 }, loop: true } },
      signals: [sig('d', 'latch', { held: 'p' }), sig('b', 'hold', { held: 'p' }), sig('up', 'hold', { held: 'p' }), sig('t', 'timer', { lever: 'l' }, { seconds: 5 })],
    }, floor), s = start(map), fresh = createState(map, ['fire', 'water'])
    s.crates[0]!.x = 12; idle(map, s, 90)
    for (const k of ['held', 'levers', 'signals', 'barriers', 'movers', 'crates', 'gems', 'escape'] as const) expect(s[k], k).not.toEqual(fresh[k])
    put(s, 1, 16.4, 6.2); s.players[1]!.grounded = false; idle(map, s, 130); expect(s.phase).toBe('LEVEL_READY')
    expect({ ...cloneState(s), tick: 0, resets: 0, phaseTicks: 0, seen: fresh.seen }).toEqual(fresh)
  })
  it('cloneState tách hẳn: chạy bản sao không làm đổi bản gốc', () => {
    const map = compileLevel(levels.temple, ['fire', 'water']), s = start(map); idle(map, s, 5)
    const copy = cloneState(s), before = JSON.stringify(s); put(copy, 0, 16.5, 10); copy.crates[0]!.x = 12; for (let i = 0; i < 100; i++) step(map, copy, { fire: I('R') }); expect(JSON.stringify(s)).toBe(before)
    expect(JSON.parse(before)).toEqual(s) // chỉ gồm dữ liệu thuần, gửi qua mạng được
  })
  it('bộ đọc level từ chối luật sai', () => {
    const bad = structuredClone(levels.temple); bad.coop2.signals[1]!.when = { held: 'plate.khongco' }; Object.assign(bad.coop3, { tiles: [] })
    const e = validateLevel(bad).join('\n'); expect(e).toContain('plate.khongco'); expect(e).toContain('dùng chung bản đồ')
    for (const f of Object.values(levels)) expect(validateLevel(f)).toEqual([])
  })
})
