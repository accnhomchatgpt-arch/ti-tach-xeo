import { describe, expect, it } from 'vitest'
import { cloneState, createState, moverPos, step, type GameState, type LevelMap, type Role } from '../src/index.ts'
import { I, mapOf } from './helpers.ts'

const flat = (w = 40, h = 16) => mapOf([...Array.from({ length: h - 1 }, () => '#' + '.'.repeat(w - 2) + '#'), '#'.repeat(w)])
const start = (map: LevelMap, ...at: [Role, number, number][]) => { const s = createState(map, at.map(([r]) => r)); at.forEach(([, x, y], i) => Object.assign(s.players[i]!, { x, y })); s.phase = 'PLAYING'; return s }
const go = (map: LevelMap, s: GameState, keys: Partial<Record<Role, string>>, n: number, see?: (s: GameState) => void) => { const ev = []; for (let i = 0; i < n; i++) { ev.push(...step(map, s, Object.fromEntries(Object.entries(keys).map(([r, k]) => [r, I(k)])))); see?.(s) } return ev }

describe('bệ bật', () => {
  const map: LevelMap = { ...flat(), barriers: { sp: { kind: 'spring', x: 5, y: 15, w: 2, up: 6, side: 7 } } }
  it('hất lên đúng độ cao rồi bay theo đà tới cùng một chỗ dù không bấm gì', () => {
    const s = start(map, ['fire', 4, 15]); let top = 15
    for (let i = 0; i < 40 && !s.players[0]!.flung; i++) go(map, s, { fire: 'R' }, 1, (q) => { top = Math.min(top, q.players[0]!.y) }); expect(s.players[0]!.flung).toBe(true)
    const ev = go(map, s, {}, 90, (q) => { top = Math.min(top, q.players[0]!.y) })
    expect(15 - top).toBeGreaterThan(5.7); expect(15 - top).toBeLessThan(6.05); expect(s.players[0]!.x).toBeGreaterThan(12); expect(s.players[0]!.x).toBeLessThan(14); expect(ev.some((e) => e.type === 'land')).toBe(true)
  })
  it('có luật thì chỉ bật khi luật đúng', () => {
    const m: LevelMap = { ...map, sensors: { p: { kind: 'plate', x: 20, y: 15 } }, signals: [{ id: 'sp', mode: 'hold', when: { held: 'p' } }] }
    const s = start(m, ['fire', 6, 15], ['water', 30, 15]); go(m, s, {}, 20); expect(s.players[0]!.grounded).toBe(true)
    s.players[1]!.x = 20; go(m, s, {}, 5); expect(s.players[0]!.vy).toBeLessThan(-10)
  })
})
describe('ném đồng đội', () => {
  const map: LevelMap = { ...flat(), stack: true, toss: true }
  it('người trên đầu bay cao gần 5 ô theo hướng người ném đang bấm', () => {
    const s = start(map, ['fire', 10, 15], ['water', 10, 13.6]); let top = 15
    go(map, s, {}, 3); const ev = go(map, s, { fire: 'DR' }, 1); expect(ev.some((e) => e.type === 'toss' && e.role === 'water')).toBe(true)
    go(map, s, {}, 90, (q) => { top = Math.min(top, q.players[1]!.y) })
    expect(top).toBeLessThan(8.9); expect(s.players[1]!.x).toBeGreaterThan(16); expect(s.players[0]!.x).toBeLessThan(10.5)
  })
  it('chồng ba người thì hai người trên cùng bay', () => {
    const s = start(map, ['fire', 10, 15], ['water', 10, 13.6], ['acid', 10, 12.2]); go(map, s, {}, 3); go(map, s, { fire: 'D' }, 10)
    expect(s.players[1]!.y).toBeLessThan(12); expect(s.players[2]!.y).toBeLessThan(10.6); expect(s.players[0]!.grounded).toBe(true)
  })
})
it('băng: chạy lấy đà lâu và trượt dài khi thả nút', () => {
  const map: LevelMap = { ...flat(), barriers: { ice: { kind: 'ice', x: 1, y: 15, w: 38 } } }, s = start(map, ['fire', 5, 15])
  go(map, s, { fire: 'R' }, 12); expect(s.players[0]!.vx).toBeLessThan(2.2); go(map, s, { fire: 'R' }, 60); const x = s.players[0]!.x; go(map, s, {}, 80); expect(s.players[0]!.x - x).toBeGreaterThan(1.5); expect(s.players[0]!.vx).toBe(0)
})
describe('vòng bám', () => {
  const map: LevelMap = { ...flat(), barriers: { r1: { kind: 'ring', x: 10, y: 11.8 }, r2: { kind: 'ring', x: 13, y: 11.8, loose: true } } }
  it('nhảy tới là bám, nhảy tiếp sang vòng sau; vòng lỏng thì rơi sau vài giây', () => {
    const s = start(map, ['fire', 8.4, 15]); go(map, s, { fire: 'RJ' }, 40, () => {}); expect(s.players[0]!.grip).toBe('r1'); expect(s.players[0]!.y).toBeCloseTo(13.2)
    go(map, s, {}, 60); expect(s.players[0]!.grip).toBe('r1')
    for (let i = 0; i < 90 && s.players[0]!.grip !== 'r2'; i++) go(map, s, { fire: 'RJ' }, 1)
    expect(s.players[0]!.grip).toBe('r2'); go(map, s, {}, 190); expect(s.players[0]!.grip).toBe(''); go(map, s, {}, 60); expect(s.players[0]!.grounded).toBe(true)
  })
  it('đang bám thì giữ được cả bạn treo bên dưới', () => {
    const m: LevelMap = { ...map, rope: 3 }, s = start(m, ['fire', 10, 13.2], ['water', 11, 14]); m.tiles = m.tiles.map((r, y) => (y === 15 ? '.'.repeat(40) : r)); s.players.forEach((p) => { p.grounded = false })
    go(m, s, {}, 120); expect(s.players[0]!.grip).toBe('r1'); expect(s.players[1]!.dead).toBe(false); expect(s.players[1]!.hang).toBe(1); expect(s.players[1]!.y).toBeLessThan(16.4)
    for (let i = 0; i < 200 && !s.players[1]!.grip; i++) go(m, s, { water: 'J' }, 1)
    expect(s.players[1]!.grip).toBe('r1')
  })
})
describe('vật đuổi theo', () => {
  const map: LevelMap = { ...flat(), sensors: { z: { kind: 'zone', x: 6, y: 10, w: 3, h: 5 } }, fog: { when: { held: 'z' }, from: -2, to: 30, speed: 4, chase: { look: 'snow', top: 8, bottom: 16 } } }
  it('chỉ chạy khi có người bước vào vùng, và bắt được người đứng yên trong dải', () => {
    const s = start(map, ['fire', 4, 15]); go(map, s, {}, 60); expect(s.fog).toBeNull()
    go(map, s, { fire: 'R' }, 30); expect(s.fog).not.toBeNull(); expect(s.phase).toBe('PLAYING'); const ev = go(map, s, {}, 300); expect(ev.some((e) => e.type === 'death' && e.cause === 'fog')).toBe(true)
  })
  it('người đứng cao hơn dải thì an toàn', () => { const s = start(map, ['fire', 7, 15]); s.fog = 0; const m = { ...map, tiles: map.tiles.map((r, y) => (y === 7 ? '#'.repeat(40) : r)) }; Object.assign(s.players[0]!, { x: 7, y: 7 }); go(m, s, {}, 300); expect(s.phase).toBe('PLAYING'); expect(s.players[0]!.y).toBe(7) })
})
it('bánh xe quay: buồng nằm ngang, chở người đi hết một vòng rồi về chỗ cũ', () => {
  const orbit = { x: 20, y: 8, r: 4, turn: 6, from: 0.5 }, b = { kind: 'mover' as const, x: 20, y: 8, w: 3, to: { x: 20, y: 8 }, orbit }, map: LevelMap = { ...flat(), barriers: { c: b } }
  const s = start(map, ['fire', 20, moverPos(b, 0).y]); const far = { x: 0, y: 99 }
  go(map, s, {}, 361, (q) => { const p = q.players[0]!, c = moverPos(b, q.movers.c!.at); expect(Math.abs(p.y - c.y)).toBeLessThan(1e-6); far.x = Math.max(far.x, Math.abs(p.x - 20)); far.y = Math.min(far.y, p.y) })
  expect(far.x).toBeGreaterThan(3.9); expect(far.y).toBeLessThan(4.1); expect(s.players[0]!.y).toBeGreaterThan(11.9)
})
it('sàn giả: đứng được một thoáng rồi sập, lát sau hiện lại', () => {
  const base = flat(), map: LevelMap = { ...base, tiles: base.tiles.map((r, y) => (y === 12 ? '#'.repeat(10) + '...' + '#'.repeat(27) : r)), barriers: { f: { kind: 'bridge', x: 10, y: 12, w: 3, h: 1, crumble: true, fake: true } } }
  const s = start(map, ['fire', 11.5, 12]); go(map, s, {}, 8); expect(s.players[0]!.grounded).toBe(true); go(map, s, {}, 50); expect(s.players[0]!.y).toBe(15); go(map, s, {}, 130); expect(s.barriers.f).toBe(1)
})
it('hai máy chạy cùng nút bấm thì ra cùng trạng thái, kể cả khi sao chép giữa chừng', () => {
  const map: LevelMap = { ...flat(), stack: true, toss: true, barriers: { sp: { kind: 'spring', x: 8, y: 15, w: 2, up: 6 }, r1: { kind: 'ring', x: 14, y: 11.8, loose: true }, ice: { kind: 'ice', x: 16, y: 15, w: 8 } } }
  let s = start(map, ['fire', 4, 15], ['water', 6, 15]); const t = cloneState(s); let n = 7; const rnd = () => (n = (n * 48271) % 2147483647) / 2147483647
  for (let i = 0; i < 1500; i++) { const k = { fire: I('LRJD'.split('').filter(() => rnd() < 0.4).join('')), water: I('LRJD'.split('').filter(() => rnd() < 0.4).join('')) }; step(map, s, k); step(map, t, k); if (i % 50 === 0) s = cloneState(s) }
  expect(s).toEqual(t)
})
it('bập bênh bật: nhảy xuống đầu này thì bạn ở đầu kia bay lên', () => {
  const peak = (launch?: number) => { const map: LevelMap = { ...flat(), barriers: { t: { kind: 'seesaw', x: 10, y: 14, w: 8, drop: 1, ...(launch && { launch }) } } }
    const s = start(map, ['fire', 16.8, 14], ['water', 11, 14]); go(map, s, {}, 120); s.players[1]!.y -= 4; s.players[1]!.grounded = false; let top = 99; go(map, s, {}, 90, (q) => { top = Math.min(top, q.players[0]!.y) }); return top }
  expect(peak(11)).toBeLessThan(peak() - 4)
})
it('sàn giả nối tín hiệu: có sẵn lúc vào màn, tín hiệu tắt là biến mất', () => {
  const base = flat(), map: LevelMap = { ...base, tiles: base.tiles.map((r, y) => (y === 12 ? '#'.repeat(10) + '...' + '#'.repeat(27) : r)), sensors: { z: { kind: 'zone', x: 3, y: 9, w: 2, h: 3 } }, signals: [{ id: 'f', mode: 'hold', when: { held: 'z' } }], barriers: { f: { kind: 'bridge', x: 10, y: 12, w: 3, h: 1, fake: true, ready: true } } }
  const s = start(map, ['fire', 11.5, 12], ['water', 4, 12]); go(map, s, {}, 60); expect(s.players[0]!.y).toBe(12); go(map, s, { water: 'R' }, 30); go(map, s, {}, 60); expect(s.players[0]!.y).toBe(15)
})
