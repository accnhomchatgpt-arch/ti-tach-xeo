import { describe, expect, it } from 'vitest'
import { AIR_TICKS, BODY_H, cloneState, createState, plankY, handPlank, step, tilesNow, type Barrier, type GameEvent, type GameState, type LevelMap, type Role, type Signal } from '../src/index.ts'
import { I, mapOf } from './helpers.ts'

/** Phòng rộng 40, cao 14, mặt đất ở y = 12. */
const box = (more: Partial<LevelMap> = {}, carve: (g: string[][]) => void = () => {}, at = { x: 4, y: 12 }): LevelMap => {
  const g = Array.from({ length: 15 }, (_, y) => Array.from({ length: 40 }, (_, x) => (y < 1 || y > 11 || x < 1 || x > 38 ? '#' : '.')))
  carve(g)
  const m = mapOf(g.map((r) => r.join('')), at)
  return { ...m, spawns: [at, { x: at.x + 1.5, y: at.y }, { x: at.x + 3, y: at.y }], ...more }
}
const play = (map: LevelMap, s: GameState, keys: Partial<Record<Role, string>>, n: number) => { const out: GameEvent[] = []; for (let i = 0; i < n; i++) out.push(...step(map, s, Object.fromEntries(Object.entries(keys).map(([r, k]) => [r, I(k!)])))); return out }
const on = (id: string): Signal => ({ id, mode: 'hold', when: { all: [] } })
const off = (id: string): Signal => ({ id, mode: 'hold', when: { any: [] } })
const B = (b: Barrier) => ({ b })

describe('đồ chơi vật lý', () => {
  it('trọng lực ngược: bước vào là rơi lên trần, đi và nhảy được trên trần, bước ra là rơi xuống', () => {
    const map = box({ barriers: B({ kind: 'gravity', x: 10, y: 1, w: 12, h: 11 }) }), s = createState(map, ['fire', 'water']), p = s.players[0]!
    play(map, s, { fire: 'R' }, 110)
    expect(p.up).toBe(true)
    play(map, s, {}, 70); expect(p.grounded).toBe(true); expect(p.y).toBeCloseTo(1 + BODY_H, 5)
    play(map, s, { fire: 'J' }, 23); expect(p.y).toBeGreaterThan(1 + BODY_H + 2.3); play(map, s, {}, 60); expect(p.y).toBeCloseTo(1 + BODY_H, 5)
    play(map, s, { fire: 'R' }, 130); play(map, s, {}, 60); expect(p.up).toBe(false); expect(p.y).toBe(12)
    expect(s.players[1]!.up).toBe(false)
  })
  it('nút dưới trần chỉ nhận người đang đi ngược', () => {
    const map = box({ barriers: B({ kind: 'gravity', x: 1, y: 1, w: 30, h: 11 }), sensors: { t: { kind: 'plate', x: 4, y: 1, up: true }, f: { kind: 'plate', x: 4, y: 12 } } }), s = createState(map, ['fire'])
    play(map, s, { fire: 'D' }, 100); expect(s.held.t).toEqual(['fire']); expect(s.held.f).toEqual([])
  })
  it('gió: nâng người lên, tắt thì rơi', () => {
    const map = box({ barriers: B({ kind: 'wind', x: 2, y: 3, w: 5, h: 9, vy: -5 }), signals: [{ id: 'b', mode: 'timer', seconds: 2, when: { not: { clock: 100, on: 90, from: 0.05 } } }] }), s = createState(map, ['fire']), p = s.players[0]!
    play(map, s, { fire: 'D' }, 100); expect(p.y).toBeLessThan(6)
    play(map, s, {}, 160); expect(p.y).toBe(12)
  })
  it('gió ngang đẩy người đứng yên, chạy ngược gió thì chậm', () => {
    const map = box({ barriers: B({ kind: 'wind', x: 1, y: 1, w: 38, h: 11, vx: 3 }) }), s = createState(map, ['fire', 'water'])
    play(map, s, { water: 'L' }, 60); expect(s.players[0]!.x).toBeGreaterThan(6.5); expect(5.5 - s.players[1]!.x).toBeLessThan(3.1)
  })
  it('băng chuyền cuốn cả người lẫn cầu', () => {
    const map = box({ barriers: B({ kind: 'belt', x: 2, y: 12, w: 30, speed: 4 }), balls: [{ x: 12, y: 12, r: 1 }] }), s = createState(map, ['fire'])
    play(map, s, { fire: 'D' }, 60); expect(s.players[0]!.x).toBeGreaterThan(7.5); expect(s.balls[0]!.x).toBeGreaterThan(13)
  })
  it('bạt nhún: giữ nhảy thì mỗi lần một cao, bạn đứng cùng bạt bị bật theo', () => {
    const map = box({ barriers: B({ kind: 'tramp', x: 2, y: 12, w: 6, max: 10 }) }), s = createState(map, ['fire', 'water']), p = s.players[0]!
    const peaks: number[] = []; let last = 12
    for (let i = 0; i < 700; i++) { const v = p.vy; play(map, s, { fire: p.vy >= 0 && p.y > 11.9 && i > 5 && i < 9 ? '' : 'J' }, 1); if (v < 0 && p.vy >= 0) peaks.push(12 - p.y); last = Math.min(last, s.players[1]!.y) }
    expect(peaks[1]!).toBeGreaterThan(peaks[0]! + 0.8); expect(Math.max(...peaks)).toBeGreaterThan(5.6); expect(Math.max(...peaks)).toBeLessThan(6.2); expect(last).toBeLessThan(6.1)
  })
  it('quả cầu: đẩy thì lăn, lao nhanh thì phá tường nứt; cầu nặng cần hai người', () => {
    const door: Barrier = { kind: 'door', x: 25, y: 8, w: 1, h: 4, crack: 3 }
    const map = box({ barriers: B(door), balls: [{ x: 10, y: 12, r: 1.2 }] }), s = createState(map, ['fire'])
    const seen = play(map, s, { fire: 'R' }, 400); expect(seen.some((e) => e.type === 'break')).toBe(true); expect(s.barriers.b).toBe(1); expect(s.balls[0]!.x).toBeGreaterThan(27)
    const big = box({ balls: [{ x: 11, y: 12, r: 1.2, heavy: 2 }] }), t = createState(big, ['fire', 'water'])
    play(big, t, { fire: 'R', water: '' }, 200); expect(t.balls[0]!.x).toBeLessThan(11.2)
    play(big, t, { fire: 'R', water: 'R' }, 200); expect(t.balls[0]!.x).toBeGreaterThan(14)
  })
  it('cầu lao nhanh húc văng người chứ không giết; cầu chết người thì giết; rơi vực thì trở lại', () => {
    const map = box({ balls: [{ x: 30, y: 12, r: 1.2, vx: -8, go: 'go' }], signals: [on('go')] }, undefined, { x: 14, y: 12 }), s = createState(map, ['fire'])
    const ev = play(map, s, { fire: 'D' }, 150); expect(ev.some((e) => e.type === 'bump')).toBe(true); expect(s.phase).toBe('PLAYING')
    const kill = { ...map, balls: [{ ...map.balls![0]!, deadly: true }] }, t = createState(kill, ['fire'])
    expect(play(kill, t, { fire: 'D' }, 150).some((e) => e.type === 'death' && e.cause === 'ball')).toBe(true)
    const pit = box({ balls: [{ x: 20, y: 12, r: 1, vx: 6 }] }, (g) => { for (const r of g.slice(12)) for (let x = 24; x < 29; x++) r[x] = '.' }), u = createState(pit, ['fire'])
    play(pit, u, { fire: 'D' }, 120); expect(u.balls[0]!.lost).toBeGreaterThan(0); play(pit, u, {}, 80); expect(u.balls[0]!.lost).toBe(0)
  })
  it('đứng trên cầu thì đi theo cầu', () => {
    const map = box({ balls: [{ x: 10, y: 12, r: 1.2, vx: 2 }] }), s = createState(map, ['fire']), p = s.players[0]!
    Object.assign(p, { x: 10, y: 12 - 2.4 }); play(map, s, { fire: 'D' }, 60); expect(p.y).toBeCloseTo(9.6, 3); expect(Math.abs(p.x - s.balls[0]!.x)).toBeLessThan(0.05); expect(p.x).toBeGreaterThan(11)
  })
  it('nam châm: hút người, chở đi, tắt thì thả', () => {
    const map = box({ barriers: B({ kind: 'magnet', x: 5, y: 3, r: 9, to: { x: 25, y: 3 }, speed: 5 }), sensors: { z: { kind: 'zone', x: 23, y: 1, w: 6, h: 8 } }, signals: [{ id: 'hit', mode: 'latch', when: { held: 'z' } }, { id: 'b', mode: 'hold', when: { not: { signal: 'hit' } } }, on('b.right')] }), s = createState(map, ['fire']), p = s.players[0]!
    play(map, s, { fire: 'D' }, 80); expect(p.grip).toBe('b'); expect(p.y).toBeLessThan(6)
    play(map, s, {}, 260); expect(p.grip).toBe(''); expect(p.x).toBeGreaterThan(22); expect(p.y).toBe(12)
  })
  it('móc đu: bấm nhảy trên không là bám, lắc lấy đà, phóng qua được vực rộng', () => {
    const map = box({ barriers: B({ kind: 'hook', x: 14, y: 3, len: 8 }) }, (g) => { for (const r of g.slice(12)) for (let x = 9; x < 20; x++) r[x] = '.' }), s = createState(map, ['fire']), p = s.players[0]!
    play(map, s, { fire: 'R' }, 45); play(map, s, { fire: 'RJ' }, 12); play(map, s, { fire: 'R' }, 3); play(map, s, { fire: 'RJ' }, 1); expect(p.grip).toBe('b')
    for (let i = 0; i < 200 && p.grip; i++) play(map, s, { fire: p.x > 16.5 && p.vx > 3 ? 'RJ' : 'R' }, 1)
    play(map, s, { fire: 'R' }, 60); expect(s.phase).toBe('PLAYING'); expect(p.x).toBeGreaterThan(20)
  })
  it('keo: dính thì không đi được, bạn tới gần là thoát', () => {
    const map = box({ barriers: B({ kind: 'goo', x: 9, y: 11, w: 1, h: 1 }) }), s = createState(map, ['fire', 'water']), [p, q] = s.players
    s.players[1]!.x = 2
    play(map, s, { fire: 'R' }, 80); expect(p!.stuck).toBeGreaterThan(0); expect(p!.x).toBeLessThan(10)
    play(map, s, { fire: 'R', water: 'R' }, 75); expect(p!.stuck).toBeLessThanOrEqual(0); expect(p!.x).toBeGreaterThan(10); expect(q).toBeTruthy()
  })
  it('cửa dịch chuyển: bấm xuống một lần đi một lần', () => {
    const map = box({ barriers: { a: { kind: 'warp', x: 4, y: 12, to: { x: 30, y: 12 } }, b: { kind: 'warp', x: 30, y: 12, to: { x: 4, y: 12 } } } }), s = createState(map, ['fire']), p = s.players[0]!
    play(map, s, { fire: 'D' }, 100); expect(p.x).toBe(30); play(map, s, {}, 20); play(map, s, { fire: 'D' }, 5); expect(p.x).toBe(4)
  })
  it('bể soda: bơi lên được, ngập lâu thì hết hơi, đứng gần nhân vật nước thì không', () => {
    const map = box({ barriers: B({ kind: 'tank', x: 1, y: 1, w: 38, h: 11, from: 1, speed: 1 }) }), s = createState(map, ['fire', 'acid']), p = s.players[0]!
    play(map, s, { fire: 'J' }, 100); expect(p.y).toBeLessThan(6); play(map, s, { fire: 'D' }, 60); expect(p.air).toBeLessThan(AIR_TICKS)
    expect(play(map, s, {}, AIR_TICKS + 30).some((e) => e.type === 'death' && e.cause === 'air')).toBe(true)
    const t = createState(map, ['fire', 'water']); play(map, t, { fire: 'D', water: 'D' }, AIR_TICKS + 60); expect(t.phase).toBe('PLAYING')
  })
  it('phòng xoay: tường thành sàn, người đi theo và đứng vững, bản đồ đổi theo', () => {
    // Phòng 7 × 7, vách ngăn ở cột 4 cao từ sàn lên giữa phòng.
    const carve = (g: string[][]) => { for (let y = 5; y < 12; y++) for (let x = 10; x < 17; x++) g[y]![x] = y === 11 || x === 16 || (x === 13 && y > 7) ? '#' : '.' }
    const map = box({ barriers: B({ kind: 'cabin', x: 10, y: 5, w: 7, h: 7, drive: 'go', seconds: 1.5, turn: 1 }), signals: [{ id: 'go', mode: 'hold', when: { clock: 1000, on: 0.5, from: 1 } }] }, carve), s = createState(map, ['fire', 'water']), p = s.players[0]!
    Object.assign(p, { x: 11.5, y: 11 }); play(map, s, { fire: 'D' }, 40); expect(p.y).toBe(11)
    play(map, s, {}, 140); expect(p.grounded).toBe(true); expect(p.grip).toBe(''); expect(p.x).toBeGreaterThan(10); expect(p.x).toBeLessThan(17)
    expect(tilesNow(map, s)[11]!.slice(10, 17)).toBe('#######'.replace(/./g, (_, i: number) => map.tiles[11 - i]![16]!)); expect(s.movers.b!.wait).toBe(1)
  })
  it('kim đồng hồ: đứng được khi thoải, dốc quá thì rơi', () => {
    const map = box({ barriers: B({ kind: 'hand', x: 15, y: 7, len: 5, turn: 12, from: 0 }) }), s = createState(map, ['fire']), p = s.players[0]!, b = map.barriers.b as Extract<Barrier, { kind: 'hand' }>
    Object.assign(p, { x: 12, y: 7 }); play(map, s, { fire: 'D' }, 60); const k = handPlank(b, s.movers.b!.at)!; expect(p.y).toBeCloseTo(plankY(k, p.x), 3); expect(p.y).toBeLessThan(6)
    play(map, s, {}, 200); expect(p.y).toBe(12)
  })
  it('bè: đứng lệch thì nghiêng và trượt, đứng cân thì chạy tới bờ kia', () => {
    const map = box({ barriers: B({ kind: 'boat', x: 5, y: 9, w: 8, toX: 25, speed: 3, drop: 2 }) }), s = createState(map, ['fire', 'water'])
    Object.assign(s.players[0]!, { x: 7, y: 9 }); Object.assign(s.players[1]!, { x: 11, y: 9 }); play(map, s, { fire: 'D' }, 450)
    expect(s.movers['b.x']!.at).toBe(1); expect(s.players[0]!.y).toBeCloseTo(9, 1)
    const t = createState(map, ['fire']); Object.assign(t.players[0]!, { x: 12, y: 9 }); play(map, t, { fire: 'D' }, 120); expect(t.players[0]!.y).toBeGreaterThan(9.5)
  })
  it('cầu soi đèn: có thật khi đèn tới gần', () => {
    const map = box({ lantern: 5, barriers: { l: { kind: 'bridge', x: 12, y: 12, w: 2, h: 1, lit: 'light' }, d: { kind: 'bridge', x: 15, y: 12, w: 2, h: 1, lit: 'dark' } } }, (g) => { for (let x = 12; x < 17; x++) g[12]![x] = '.' }), s = createState(map, ['fire'])
    play(map, s, { fire: 'D' }, 40); expect(s.barriers.l).toBe(0); expect(s.barriers.d).toBe(1); play(map, s, { fire: 'R' }, 85); expect(s.barriers.l).toBe(1); expect(s.barriers.d).toBeLessThan(0.5)
  })
  it('cầu mỏng: một người qua được, hai người thì sập', () => {
    const map = box({ barriers: { k: { kind: 'bridge', x: 12, y: 12, w: 8, h: 1, crumble: true, bear: 1 } } }, (g) => { for (let x = 12; x < 20; x++) for (const y of [12, 13, 14]) g[y]![x] = '.' }), s = createState(map, ['fire', 'water'])
    play(map, s, { fire: 'R' }, 190); expect(s.players[0]!.x).toBeGreaterThan(20); expect(s.barriers.k).toBe(1); const t = createState(map, ['fire', 'water']); play(map, t, { fire: 'R', water: 'R' }, 190); expect(t.phase).not.toBe('PLAYING')
  })
  it('bản sao trạng thái độc lập, và cùng nút bấm thì ra cùng kết quả', () => {
    const map = box({ barriers: { w: { kind: 'wind', x: 1, y: 1, w: 38, h: 11, vx: 2 }, k: { kind: 'hook', x: 14, y: 3, len: 8 } }, balls: [{ x: 9, y: 12, r: 1 }] }), a = createState(map, ['fire', 'water']), b = cloneState(a)
    const keys = ['R', 'RJ', 'R', 'J', 'L', 'RJ', '']; for (let i = 0; i < 600; i++) { const k = keys[Math.floor(i / 9) % 7]!, q = keys[Math.floor(i / 7) % 7]!; play(map, a, { fire: k, water: q }, 1); play(map, b, { fire: k, water: q }, 1) }
    expect(b).toEqual(a); expect(off('x').id).toBe('x')
  })
  it('vùng đã đi qua được nhớ cả khi làm lại màn', () => {
    const map = box(), s = createState(map, ['fire']); play(map, s, { fire: 'R' }, 200); expect(s.seen.some(Boolean)).toBe(true)
  })
})
