import { draw, hold, latch, held, lever, paper, type Paper } from '@trio/levels/draw.ts'
import { SKETCHES } from '@trio/levels/world.ts'
import { expect, it } from 'vitest'
import { cloneState, compileLevel, createState, CRUMBLE_GONE, CRUMBLE_HOLD, lightPath, moverPos, ROLES, step, validateLevel, type Role, type Signal } from '../src/index.ts'

/** Phòng thử 32 x 18, mặt đất ở y = 14. */
const room = (build: (d: Paper) => void, signals: Signal[] = []) => {
  const shared = paper(1, 1, [[0, 0]], (d) => { d.air(1, 1, 30, 13); d.spawn(14, 2, 3, 4); d.exits(14, 28, 29, 30); for (const [i, r] of ROLES.entries()) d.gem(r, [28 + i, 12]); build(d) })
  const file = draw({ id: 't', name: 't', map: '', at: {}, shared, coop2: { signals }, coop3: { signals }, hint2: [], hint3: [] })
  expect(validateLevel(file)).toEqual([])
  const map = compileLevel(file, [...ROLES]), s = createState(map, [...ROLES]); s.phase = 'PLAYING'
  const run = (keys: Partial<Record<Role, string>>, n: number) => { for (let i = 0; i < n; i++) step(map, s, Object.fromEntries(Object.entries(keys).map(([r, k]) => [r, { left: k.includes('L'), right: k.includes('R'), jump: k.includes('J'), down: k.includes('D') }]))) }
  return { map, s, run, p: (r: Role) => s.players.find((q) => q.role === r)! }
}

it('ánh sáng: gương xoay thì tia đổi hướng, mắt thần sáng thì cửa mở; người không chắn tia, hộp thì có', () => {
  const { map, s, run, p } = room((d) => {
    d.add('sun', { kind: 'light', x: 1, y: 5, dir: 'right' }); d.add('m', { kind: 'mirror', x: 10, y: 5, at: '\\' }); d.eye('down', 10, 12); d.eye('up', 10, 2)
    d.flip('g', 6, 14); d.door('door', 25, 14, 13); d.crate(14, 14)
  }, [hold('m', lever('g')), hold('door', held('down'))])
  run({}, 3); expect(lightPath(map, s, 'sun').eye).toBe('down'); expect(s.signals.door!.on).toBe(true)
  p('acid').x = 10.5; run({}, 5); expect(s.held.down).toEqual(['light'])
  p('acid').x = 4; s.crates[0]!.x = 10.5; s.crates[0]!.y = 12; expect(lightPath(map, s, 'sun').eye).toBe(null); s.crates[0]!.x = 14
  p('fire').x = 6; run({}, 5); expect(s.levers.g).toBe(true); expect(lightPath(map, s, 'sun').eye).toBe('up'); expect(s.held.down).toEqual([]); expect(s.signals.door!.on).toBe(false)
  // Đứng yên trên cần thì không gạt lại; rời ra rồi quay lại thì gạt về.
  run({}, 60); expect(s.levers.g).toBe(true); p('fire').x = 2; run({}, 5); p('fire').x = 6; run({}, 5); expect(s.levers.g).toBe(false); expect(s.held.down).toEqual(['light'])
})
it('lăng kính: chưa ai giữ thì tia đi thẳng qua', () => {
  const { map, s, run, p } = room((d) => { d.add('sun', { kind: 'light', x: 1, y: 5, dir: 'right' }); d.add('m', { kind: 'mirror', x: 10, y: 5, at: '\\', idle: true }); d.eye('a', 20, 5); d.eye('b', 10, 10); d.plate('k', 7, 14) }, [hold('m', held('k'))])
  expect(lightPath(map, s, 'sun').eye).toBe('a'); p('fire').x = 7; run({}, 3); expect(lightPath(map, s, 'sun').eye).toBe('b')
})
it('ghế xích đu chở người qua vực, giữ phanh thì về bờ', () => {
  const { map, s, run, p } = room((d) => { d.air(8, 14, 16, 4); d.swing('seat', { x: 16, y: 1, len: 15, span: 0.45, seconds: 2, lo: 0.3, hi: 0.9 }, 3); d.plate('k', 6, 14) }, [hold('seat.hook', held('k'))])
  const seat = map.barriers.seat!; if (seat.kind !== 'mover') throw new Error()
  const ats: number[] = []; for (let i = 0; i < 600; i++) { run({}, 1); if (i > 120) ats.push(s.movers.seat!.at) }
  expect(Math.min(...ats)).toBeCloseTo(0.3, 5); expect(Math.max(...ats)).toBeCloseTo(0.9, 5)
  p('fire').x = 6; run({}, 200); expect(s.movers.seat!.at).toBe(0)
  const at = moverPos(seat, 0); Object.assign(p('water'), { x: at.x + 1.5, y: at.y }); run({}, 5); expect(p('water').grounded).toBe(true)
  p('fire').x = 2; let far = 0
  for (let i = 0; i < 180; i++) { run({}, 1); expect(p('water').grounded, `nhịp ${i}`).toBe(true); far = Math.max(far, p('water').x) }
  expect(far).toBeGreaterThan(at.x + 10)
})
it('dốc: đi lên đi xuống không cần nhảy, không lọt qua', () => {
  const { run, p } = room((d) => { d.ramp('up', 8, 14, 6, 3); d.rock(14, 11, 4, 3); d.ramp('down', 18, 11, 6, -3) })
  run({ acid: 'R' }, 110); expect(p('acid').y).toBeCloseTo(11, 5); run({ acid: 'R' }, 105); expect(p('acid').x).toBeGreaterThan(20); expect(p('acid').y).toBeCloseTo(14, 1); expect(p('acid').grounded).toBe(true)
})
it('nền biến mất: đứng một lát thì rơi, sau đó hiện lại', () => {
  const { s, run, p } = room((d) => { d.air(8, 14, 6, 4); d.crumble('c', 10, 14, 2) })
  expect(s.barriers.c).toBe(1); Object.assign(p('fire'), { x: 11, y: 14 })
  run({}, CRUMBLE_HOLD - 2); expect(p('fire').y).toBe(14); run({}, 30); expect(p('fire').y).toBeGreaterThan(14); expect(s.barriers.c).toBeLessThan(0.5)
  run({}, CRUMBLE_GONE + 400); expect(s.barriers.c).toBe(1); expect(s.resets).toBe(1)
})
it('cờ có điều kiện chỉ sáng khi điều kiện đúng', () => {
  const { s, run } = room((d) => { d.lever('l', 15, 14); d.flag(3, 14, { signal: 'x' }) }, [latch('x', lever('l'))])
  run({}, 60); expect(s.flag).toBe(-1); s.levers.l = true; run({}, 5); expect(s.flag).toBe(0)
})
it('mọi trạng thái của cơ chế mới đều được chụp và trả lại đúng khi tua lại', () => {
  const file = draw(SKETCHES.chains), map = compileLevel(file, [...ROLES]), a = createState(map, [...ROLES]); a.phase = 'PLAYING'
  for (let i = 0; i < 200; i++) step(map, a, {}); const b = cloneState(a)
  for (let i = 0; i < 300; i++) { step(map, a, { fire: { left: false, right: true, jump: i % 40 < 10, down: false } }); step(map, b, { fire: { left: false, right: true, jump: i % 40 < 10, down: false } }) }
  expect(b).toEqual(a)
})
it('năm màn mới: lớn hơn mọi màn cũ, nhiều tầng, server xoay vai kiểu gì luật cũng theo chỗ xuất phát', () => {
  const size = (id: keyof typeof SKETCHES) => { const m = draw(SKETCHES[id]).sharedMap; return m.tiles.length * m.tiles[0]!.length }
  const grand = ['shrine', 'chains', 'prism', 'fortress', 'bonds'] as const, old = Math.max(...(Object.keys(SKETCHES) as (keyof typeof SKETCHES)[]).filter((k) => !grand.includes(k as never)).map(size))
  for (const id of grand) {
    expect(size(id)).toBeGreaterThan(old); const file = draw(SKETCHES[id]); expect(file.sharedMap.tiles.length).toBeGreaterThanOrEqual(54)
    expect(compileLevel(file, ['acid', 'fire', 'water'])).toEqual(compileLevel(file, ['fire', 'water', 'acid']))
  }
})
