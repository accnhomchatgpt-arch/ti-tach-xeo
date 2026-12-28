import { draw, type Sketch } from '@trio/levels/draw.ts'
import { expect, it } from 'vitest'
import { beamBox, compileLevel, createState, ROLES, step, validateLevel, type Input, type Role } from '../src/index.ts'

const EMPTY = { signals: [] }
/** Phòng thử nhỏ, sàn ở y = 6. */
const room = (q: Partial<Sketch> & { map: string }, team: Role[] = [...ROLES]) => {
  const file = draw({ id: 't', name: 't', at: {}, coop2: EMPTY, coop3: q.coop3 ?? EMPTY, hint2: [], hint3: [], ...q })
  expect(validateLevel(file)).toEqual([])
  const map = compileLevel(file, team), s = createState(map, team); s.phase = 'PLAYING'
  const run = (keys: Partial<Record<Role, string>>, n: number) => { for (let i = 0; i < n; i++) step(map, s, Object.fromEntries(Object.entries(keys).map(([r, k]) => [r, { left: k.includes('L'), right: k.includes('R'), jump: k.includes('J'), down: false } satisfies Input]))) }
  return { map, s, run, p: (r: Role) => s.players.find((x) => x.role === r)! }
}
const OPEN = `
################
#..............#
#..............#
#..............#
#..............#
#1.2.3...7.8.9.#
################`

it('đứng lên đầu nhau: người dưới đi đâu người trên theo đó, và đang cõng thì không nhảy được', () => {
  const { s, run, p } = room({ map: OPEN, stack: true })
  Object.assign(p('water'), { x: 1.5, y: 3 }); run({}, 40)
  expect(p('water').y).toBeCloseTo(4.6, 5); expect(p('water').grounded).toBe(true)
  const gap = p('water').x - p('fire').x; run({ fire: 'R' }, 60)
  expect(p('fire').x).toBeGreaterThan(5); expect(p('water').x - p('fire').x).toBeCloseTo(gap, 5); expect(p('water').y).toBeCloseTo(4.6, 5)
  run({}, 20); run({ fire: 'J' }, 5); expect(p('fire').y).toBe(6)
  run({ water: 'J' }, 6); expect(p('water').y).toBeLessThan(4); run({ fire: 'J' }, 8); expect(p('fire').y).toBeLessThan(6)
  expect(s.phase).toBe('PLAYING')
})
it('màn không khai báo thì vẫn đi xuyên qua nhau như cũ', () => {
  const { run, p } = room({ map: OPEN }); Object.assign(p('water'), { x: 1.5, y: 3 }); run({}, 60); expect(p('water').y).toBe(6)
})
it('thùng nặng: một người đẩy không nhúc nhích, hai người cùng đẩy thì đi', () => {
  const { s, run, p } = room({ map: OPEN.replace('3...7', '3.c.7'), at: { c: { crate: { heavy: 2 } } } }), x = s.crates[0]!.x
  p('fire').x = p('water').x = 6; run({ fire: 'R' }, 60); expect(s.crates[0]!.x).toBe(x)
  run({ fire: 'R', water: 'L' }, 20); expect(s.crates[0]!.x).toBe(x)
  p('water').x = 6; run({ fire: 'R', water: 'R' }, 60); expect(s.crates[0]!.x).toBeGreaterThan(x + 1.5); expect(s.crates[0]!.x).toBeLessThan(x + 3.2)
})
it('tia nguyên tố: đúng nhân vật thì chắn được cho bạn phía sau, sai nhân vật thì chết', () => {
  const more = { laser: { kind: 'beam', x: 1, y: 5, w: 14, h: 1, dir: 'left', element: 'fire' } } as const
  const a = room({ map: OPEN, more }); a.p('fire').x = 8; a.run({}, 60)
  expect(a.s.phase).toBe('PLAYING'); expect(beamBox(a.map, a.s, 'laser')!.x).toBeCloseTo(8.1, 5)
  a.run({ water: 'R' }, 60); expect(a.s.phase).toBe('PLAYER_DIED')
  const b = room({ map: OPEN, more }); b.run({}, 2); expect(b.s.phase).toBe('PLAYER_DIED')
})
it('tia không nguyên tố nguy hiểm với mọi người, nhưng thùng và cửa đóng thì chắn được', () => {
  const more = { laser: { kind: 'beam', x: 1, y: 5, w: 14, h: 1, dir: 'left' } } as const
  const a = room({ map: OPEN.replace('3...7', '3.c.7'), at: { c: { crate: {} } }, more }); a.run({}, 30); expect(a.s.phase).toBe('PLAYING')
  const b = room({ map: OPEN.replace('3...7', '3.D.7'), at: { D: { door: 'door' } }, more }); b.run({}, 30); expect(b.s.phase).toBe('PLAYING')
  const c = room({ map: OPEN, more }); c.run({}, 2); expect(c.s.phase).toBe('PLAYER_DIED')
})
it('tia chớp theo nhịp đồng hồ của màn', () => {
  const { map, s, run } = room({ map: OPEN, more: { laser: { kind: 'beam', x: 13, y: 1, w: 1, h: 5, dir: 'down' } }, coop3: { signals: [{ id: 'laser', mode: 'hold', when: { clock: 2, on: 0.5 } }] } })
  const on: boolean[] = []; for (let i = 0; i < 240; i++) { run({}, 1); on.push(!!beamBox(map, s, 'laser')) }
  expect(on.filter((v) => !v).length).toBe(60); expect(on.slice(0, 120)).toEqual(on.slice(120))
})
it('thang máy đếm người, và điều kiện "không"', () => {
  const { s, run, p } = room({ map: OPEN.replace('3...7', '3.D.7'), at: { D: { door: 'door' } }, more: { lift: { kind: 'mover', x: 1, y: 6, w: 4, to: { x: 1, y: 3 } } }, coop3: { signals: [{ id: 'lift', mode: 'hold', when: { aboard: 'lift', min: 3 } }, { id: 'door', mode: 'hold', when: { not: { aboard: 'lift', min: 3 } } }] } })
  run({}, 60); expect(s.movers.lift!.at).toBe(0); expect(s.barriers.door).toBe(1)
  p('acid').x = 4; run({}, 60); expect(s.movers.lift!.at).toBe(1); expect(s.barriers.door).toBe(0); expect(p('acid').y).toBe(3)
})
it('thùng đi theo thang máy và được tính là một người', () => {
  const { s, run } = room({ map: OPEN.replace('3...7', '3.c.7'), at: { c: { crate: {} } }, more: { lift: { kind: 'mover', x: 6, y: 6, w: 3, to: { x: 6, y: 3 } } }, coop3: { signals: [{ id: 'lift', mode: 'hold', when: { aboard: 'lift' } }] } })
  run({}, 90); expect(s.movers.lift!.at).toBe(1); expect(s.crates[0]!.y).toBeCloseTo(3, 5)
})
