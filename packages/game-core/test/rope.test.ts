import { expect, it } from 'vitest'
import { BODY_H, BODY_W, cloneState, createState, ROLES, ropeLinks, step, type GameState, type Input, type LevelMap, type Role } from '../src/index.ts'

const EXITS = ROLES.map((role) => ({ role, x: 1.5, y: 2 }))
const world = (tiles: string[], spawns: [number, number][], rope: number, more: Partial<LevelMap> = {}): LevelMap => ({ id: 'r', name: 'r', tiles, spawns: spawns.map(([x, y]) => ({ x, y })), exits: EXITS, gems: [], sensors: {}, barriers: {}, crates: [], signals: [], rope, ...more })
const keys = (k = ''): Input => ({ left: k.includes('L'), right: k.includes('R'), jump: k.includes('J'), down: k.includes('D') })
const play = (map: LevelMap, team: Role[] = ['fire', 'water']) => {
  const s = createState(map, team); s.phase = 'PLAYING'
  const run = (k: Partial<Record<Role, string>>, n: number, each?: (s: GameState) => void) => { for (let i = 0; i < n; i++) { step(map, s, Object.fromEntries(Object.entries(k).map(([r, v]) => [r, keys(v)]))); each?.(s) } }
  return { s, run, p: (r: Role) => s.players.find((x) => x.role === r)!, len: (i = 0) => ropeLinks(map, s)[i]!.length }
}
const inRock = (map: LevelMap, s: GameState) => s.players.some((p) => {
  for (let y = Math.floor(p.y - BODY_H + 1e-3); y <= Math.floor(p.y - 1e-3); y++) for (let x = Math.floor(p.x - BODY_W / 2 + 1e-3); x <= Math.floor(p.x + BODY_W / 2 - 1e-3); x++) if ((map.tiles[y]?.[x] ?? (y >= map.tiles.length ? '.' : '#')) === '#') return true
  return false
})
const FLAT = ['##############################', ...Array(6).fill('#............................#') as string[], '##############################']
/** Bậc đá cao 6 ô: bên trái là mặt trên, bên phải là vực. */
const CLIFF = ['####################', ...Array(3).fill('#..................#') as string[], ...Array(9).fill('########...........#') as string[], '####################']

it('dây chùng thì đi tự do, căng thì người dẫn chậm lại và bạn bị kéo theo', () => {
  const { run, p, len } = play(world(FLAT, [[5, 7], [6, 7], [7, 7]], 4.5))
  run({ water: 'R' }, 20); expect(p('fire').x).toBe(5)
  run({ water: 'R' }, 120); expect(len()).toBeLessThan(4.51); expect(p('fire').x).toBeGreaterThan(9)
  const a = p('water').x; run({ water: 'R' }, 60); expect(p('water').x - a).toBeGreaterThan(2.7); expect(p('water').x - a).toBeLessThan(3.3)
})
it('ghì thì không bị kéo; hai người kéo thắng một người đi ngược', () => {
  const { run, p, len } = play(world(FLAT, [[5, 7], [6, 7], [7, 7]], 4.5))
  run({ water: 'R', fire: 'D' }, 200); expect(p('fire').x).toBe(5); expect(p('water').x).toBeCloseTo(9.5, 2); expect(len()).toBeLessThan(4.501)
  const t = play(world(FLAT, [[14, 7], [15, 7], [16, 7]], 3.5), [...ROLES]); t.run({ fire: 'L', water: 'L', acid: 'R' }, 200)
  expect(t.p('fire').x).toBeLessThan(11); expect(t.len(1)).toBeLessThan(3.55)
})
it('bạn rơi khỏi mép: ghì thì treo yên không rung, giữ nhảy thì leo lên tới nơi', () => {
  const map = world(CLIFF, [[6, 4], [7, 4], [5, 4]], 4.5), { s, run, p, len } = play(map)
  run({ fire: 'D' }, 1); run({ fire: 'D', water: 'R' }, 60); run({ fire: 'D' }, 240)
  expect(p('water').hang).toBe(1); expect(p('water').y).toBeGreaterThan(6.5); expect(p('fire').x).toBe(6)
  const { x, y } = p('water'); run({ fire: 'D' }, 300, () => { expect(Math.abs(p('water').x - x)).toBeLessThan(0.02); expect(Math.abs(p('water').y - y)).toBeLessThan(0.01) })
  expect(len()).toBeLessThan(4.52)
  run({ fire: 'D', water: 'J' }, 150, () => expect(inRock(map, s)).toBe(false))
  expect(p('water').grounded).toBe(true); expect(p('water').y).toBe(4)
})
it('không ghì thì bị kéo lê ra mép, chừng một giây để kịp ghì', () => {
  const { run, p } = play(world(CLIFF, [[5, 4], [7, 4], [4, 4]], 4.5))
  run({ water: 'R' }, 45); const x = p('fire').x; run({}, 60)
  expect(p('fire').x).toBeGreaterThan(x + 0.35); expect(p('fire').x).toBeLessThan(x + 2.6)
  const { x: at } = p('fire'); run({ fire: 'D' }, 120); expect(Math.abs(p('fire').x - at)).toBeLessThan(0.05); expect(p('water').hang).toBe(1)
})
it('đi lùi kéo được bạn lên mép mà không cần bạn leo', () => {
  const { run, p } = play(world(CLIFF, [[6, 4], [7, 4], [5, 4]], 4.5))
  run({ fire: 'D', water: 'R' }, 60); run({ fire: 'D' }, 120); const y = p('water').y
  run({ fire: 'L' }, 60); expect(p('water').y).toBeLessThan(y - 0.7)
})
it('đu đưa: lắc theo nhịp thì biên độ tăng, dây vẫn không dãn', () => {
  const map = world(['####################', ...Array(2).fill('#..................#') as string[], '#....###...........#', ...Array(10).fill('#..................#') as string[], '####################'], [[6.5, 3], [7.5, 3], [5.5, 3]], 4.5), { s, run, p, len } = play(map)
  run({ fire: 'D', water: 'R' }, 40); run({ fire: 'D' }, 200)
  let far = 0
  for (let i = 0; i < 480; i++) { run({ fire: 'D', water: p('water').vx >= 0 ? 'R' : 'L' }, 1); far = Math.max(far, Math.abs(p('water').x - 8)); expect(len()).toBeLessThan(4.6); expect(inRock(map, s)).toBe(false) }
  expect(far).toBeGreaterThan(2)
})

/** Bấm loạn trong các hang ngẫu nhiên: không ai lọt vào đá, dây không dãn, cùng nút bấm thì cùng kết quả. */
for (const team of [['fire', 'water'], [...ROLES]] as Role[][]) it(`bấm loạn khi nối dây, ${team.length} người`, () => {
  let seed = 11 + team.length
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x80000000
  const L = team.length === 2 ? 4.5 : 3.5
  let worst = 0, hung = 0
  for (let cave = 0; cave < 60; cave++) {
    const W = 26, H = 20, tiles = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => (!x || !y || x === W - 1 || y === H - 1 ? '#' : y > 3 && rnd() < 0.14 ? '#' : '.') as string))
    for (let n = 0; n < 9; n++) { const x0 = 1 + Math.floor(rnd() * 20), y = 5 + Math.floor(rnd() * 13), w = 2 + Math.floor(rnd() * 5); for (let x = x0; x < Math.min(W - 1, x0 + w); x++) tiles[y]![x] = '#' }
    if (rnd() < 0.5) for (let y = 6; y < 14; y++) tiles[y]![12] = 'H'
    for (let x = 2; x < 8; x++) { tiles[4]![x] = '#'; tiles[3]![x] = tiles[2]![x] = '.' }
    const map = world(tiles.map((r) => r.join('')), [[3.5, 4], [4.5, 4], [5.5, 4]], L), { s, run } = play(map, team), held: Partial<Record<Role, string>> = {}
    for (let t = 0; t < 1800; t++) {
      for (const r of team) if (held[r] === undefined || rnd() < 1 / 25) held[r] = (rnd() < 0.42 ? 'L' : rnd() < 0.75 ? 'R' : '') + (rnd() < 0.4 ? 'J' : '') + (rnd() < 0.25 ? 'D' : '')
      run(held, 1)
      if (inRock(map, s)) throw new Error(`hang ${cave} nhịp ${t}: lọt vào đá ${JSON.stringify(s.players)}`)
      for (const l of ropeLinks(map, s)) { if (l.length - L > Math.max(worst, 0.3)) console.log(cave, t, (l.length - L).toFixed(2), JSON.stringify(held), s.players.map((p) => [p.x.toFixed(2), p.y.toFixed(2), p.vx.toFixed(1), p.vy.toFixed(1), p.grounded ? 'G' : p.climbing ? 'C' : p.hang, p.brace ? 'B' : ''].join(' ')).join(' | ')); worst = Math.max(worst, l.length - L) }
      hung += s.players.some((p) => p.hang) ? 1 : 0
    }
    // Buông hết phím thì sau một lúc mọi thứ phải nằm yên.
    run({}, 600); const rest = cloneState(s); let last = rest; run({}, 120, () => { s.players.forEach((p, i) => { if (Math.hypot(p.x - rest.players[i]!.x, p.y - rest.players[i]!.y) > 0.25 || Math.hypot(p.x - last.players[i]!.x, p.y - last.players[i]!.y) > 0.005) throw new Error(`hang ${cave}: còn rung ${i} ${JSON.stringify([rest, s].map((q) => q.players.map((o) => [o.x.toFixed(3), o.y.toFixed(3), o.vx.toFixed(2), o.vy.toFixed(2), o.grounded, o.hang].join(' '))))} dây ${ropeLinks(map, s).map((l) => l.length.toFixed(3))}\n${map.tiles.join('\n')}`) }); last = cloneState(s) })
  }
  console.log('dãn tối đa', worst, 'nhịp treo', hung)
  expect(worst).toBeLessThan(0.6); expect(hung).toBeGreaterThan(5000)
}, 120_000)
