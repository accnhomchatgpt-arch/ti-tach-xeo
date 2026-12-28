import { draw, flag, hold, pulse, all, sig, held, type Sketch } from '@trio/levels/draw.ts'
import { SKETCHES } from '@trio/levels/world.ts'
import { expect, it } from 'vitest'
import { cloneState, compileLevel, createState, plankOf, plankY, ROLES, step, validateLevel, type Input, type Role } from '../src/index.ts'

const EMPTY = { signals: [] }
const room = (q: Partial<Sketch> & { map: string }, team: Role[] = [...ROLES]) => {
  const file = draw({ id: 't', name: 't', at: {}, coop2: EMPTY, coop3: EMPTY, hint2: [], hint3: [], ...q })
  expect(validateLevel(file)).toEqual([])
  const map = compileLevel(file, team), s = createState(map, team); s.phase = 'PLAYING'
  const run = (keys: Partial<Record<Role, string>>, n: number) => { for (let i = 0; i < n; i++) step(map, s, Object.fromEntries(Object.entries(keys).map(([r, k]) => [r, { left: k.includes('L'), right: k.includes('R'), jump: k.includes('J'), down: k.includes('D') } satisfies Input]))) }
  return { map, s, run, p: (r: Role) => s.players.find((x) => x.role === r)! }
}
const HALL = `
##############################
#............................#
#............................#
#............................#
#............................#
#1.2.3.7.a.8.k....f9.D.......#
#########################..###`
const AT = { a: { plate: 'a' }, k: { crate: {} }, f: { flag: 0 }, D: { door: 'door' } }

it('cờ chỉ sáng khi cả đội tới đủ; có người gặp nạn thì cả đội về cờ, đúng trạng thái lúc cờ sáng', () => {
  const { s, run, p } = room({ map: HALL, at: AT, coop3: { signals: [hold('door', flag(0))] } })
  s.crates[0]!.x = 15; p('fire').x = p('water').x = 18
  run({}, 60); expect(s.flag).toBe(-1); expect(s.barriers.door).toBe(0)
  p('acid').x = 18.5; run({}, 60); expect(s.flag).toBe(0); expect(s.barriers.door).toBe(1)
  const was = cloneState(s.saved!); s.crates[0]!.x = 5
  run({ fire: 'R' }, 120); expect(s.phase).toBe('PLAYER_DIED'); run({}, 200)
  expect(s.resets).toBe(1); expect(s.phase).toBe('LEVEL_READY'); expect(s.flag).toBe(0); expect(s.crates[0]!.x).toBe(15)
  expect(s.players.map((q) => q.x)).toEqual(was.players.map((q) => q.x)); expect(s.players.every((q) => !q.dead)).toBe(true); expect(s.saved).toEqual(was)
})
it('chưa có cờ nào thì vẫn làm lại từ đầu như mọi màn', () => {
  const { s, run, p } = room({ map: HALL, at: AT }); p('fire').x = 26.5; run({}, 260); expect(s.resets).toBe(1); expect(p('fire').x).toBe(1.5); expect(s.flag).toBe(-1)
})
it('nhấn cùng lúc: phải nhấn trong 0,6 giây, giữ sẵn một nút thì không tính', () => {
  const { s, run, p } = room({ map: HALL.replace('8.k', '8ck'), at: { ...AT, c: { plate: 'b' } }, coop3: { signals: [pulse('p.a', 0.6, held('a')), pulse('p.b', 0.6, held('b')), { id: 'door', mode: 'latch', when: all(sig('p.a'), sig('p.b')) }] } })
  p('fire').x = 9.5; run({}, 60); p('water').x = 12.5; run({}, 30); expect(s.signals.door!.on).toBe(false)
  p('fire').x = 5; p('water').x = 6; run({}, 10); p('fire').x = 9.5; run({}, 30); p('water').x = 12.5; run({}, 5); expect(s.signals.door!.on).toBe(true)
})
it('cân hai đĩa: bên nặng xuống, bằng nhau thì ngang; quả cân đặt sẵn được tính', () => {
  const pan = (x: number, weight?: number) => ({ kind: 'mover', x, y: 3, w: 4, to: { x, y: 6 }, scale: 'can', ...(weight && { weight }) }) as const
  const { s, run, p } = room({ map: HALL.replace('k', '.'), at: { a: AT.a, f: AT.f, D: AT.D }, more: { 'pan.1': pan(3), 'pan.2': pan(12) }, coop3: { signals: [hold('door', { balanced: 'can' })] } })
  expect(s.movers['pan.1']!.at).toBe(0.5); p('acid').x = 18
  Object.assign(p('fire'), { x: 5, y: 4 }); run({}, 90); expect(s.movers['pan.1']!.at).toBe(1); expect(s.movers['pan.2']!.at).toBe(0); expect(p('fire').y).toBeCloseTo(6, 5)
  Object.assign(p('water'), { x: 14, y: 3 }); run({}, 120); expect(s.movers['pan.1']!.at).toBe(0.5); expect(p('water').y).toBeCloseTo(4.5, 5); expect(s.signals.door!.on).toBe(true)
  p('fire').x = 1.5; run({}, 60); expect(s.signals.door!.on).toBe(false)
})
it('cầu bập bênh: đứng lệch thì nghiêng, đối xứng thì ngang, đi trên mặt dốc không rơi', () => {
  const see = { kind: 'seesaw', x: 4, y: 4, w: 12, drop: 2 } as const
  const { s, run, p } = room({ map: HALL, at: AT, more: { bench: see } })
  Object.assign(p('fire'), { x: 12, y: 4 }); run({}, 150); expect(s.movers.bench!.at).toBeCloseTo(0.5 + 2 / 6, 2)
  expect(p('fire').y).toBeCloseTo(plankY(plankOf(see, s.movers.bench!.at), p('fire').x), 5)
  run({ fire: 'L' }, 40); expect(p('fire').x).toBeLessThan(11.5); expect(p('fire').grounded).toBe(true)
  Object.assign(p('fire'), { x: 13, y: 4, vx: 0 }); s.movers.bench!.at = 0.5; Object.assign(p('water'), { x: 7, y: 4 }); run({}, 60); expect(s.movers.bench!.at).toBeCloseTo(0.5, 6); expect(p('water').y).toBeCloseTo(4, 5)
})
it('khói dâng: chạm là cả đội về cờ, và khói lùi khi cờ sáng', () => {
  const { s, run } = room({ map: HALL, at: AT, fog: { when: { held: 'a' }, from: 12, to: 1, speed: 2 } })
  run({}, 60); expect(s.fog).toBe(null); s.players[0]!.x = 9.5; run({}, 60); expect(s.fog).toBeCloseTo(10, 1)
  s.players.forEach((q) => { q.x = 18 }); run({}, 1); expect(s.fog).toBeGreaterThan(14); run({}, 700); expect(s.resets).toBeGreaterThan(0); expect(s.failed === 'death' || s.flag === 0).toBe(true)
})
it('màn lớn: server xoay vai kiểu gì thì luật vẫn theo chỗ xuất phát', () => {
  for (const id of ['gorge', 'well', 'scales', 'tunnels', 'theater', 'machine', 'smoke', 'thrones'] as const) {
    const file = draw(SKETCHES[id])
    expect(compileLevel(file, ['acid', 'fire', 'water'])).toEqual(compileLevel(file, ['fire', 'water', 'acid']))
    expect(compileLevel(file, ['water', 'fire'])).toEqual(compileLevel(file, ['fire', 'water']))
  }
})
