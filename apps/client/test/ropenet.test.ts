import { BODY_H, NO_INPUT, ROLES, ropePath, type Input, type Role } from '@trio/game-core'
import { expect, it } from 'vitest'
import { settled, table } from './table.ts'

/** Nối dây qua mạng trễ: mọi máy khớp nhau, dây vẽ ra không dãn, và nhân vật không giật. */
for (const [team, delay, jitter] of [[['fire', 'water'], 65, 30], [[...ROLES], 65, 30], [[...ROLES], 130, 60]] as [Role[], number, number][]) it(`dây nối khi mạng trễ ${delay * 2} ms, ${team.length} người`, () => {
  const t = table('gorge', team, { delay, jitter, fps: 60 }); t.seconds(2)
  let seed = 5
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x80000000, plan = new Map<string, Input>()
  for (const s of t.seats) s.input = (n) => {
    // Bấm loạn ở khu đầu, quanh hố; đổi nút trung bình ba lần mỗi giây.
    const key = `${s.me}${Math.floor(n / 20)}`
    if (!plan.has(key)) { const d = rnd(); plan.set(key, { left: d < 0.4, right: d >= 0.4 && d < 0.85, jump: rnd() < 0.35, down: rnd() < 0.25 }) }
    return plan.get(key)!
  }
  const L = team.length === 2 ? 4.5 : 3.5, long: number[] = [], jump: number[] = [], last = new Map<string, { x: number; y: number; r: number }>()
  for (const s of t.seats) s.onFrame = (v) => {
    if (v.state.phase !== 'PLAYING') return void last.clear()
    const at = v.state.players.map((p, i) => { const q = v.prev.players[i]!; return { x: q.x + (p.x - q.x) * v.k, y: q.y + (p.y - q.y) * v.k } })
    at.forEach((p, i) => { const key = s.me + i, o = last.get(key); if (o && o.r === v.state.resets) jump.push(Math.hypot(p.x - o.x, p.y - o.y)); last.set(key, { ...p, r: v.state.resets }) })
    for (let i = 1; i < at.length; i++) { const a = { x: at[i - 1]!.x, y: at[i - 1]!.y - BODY_H / 2 }, b = { x: at[i]!.x, y: at[i]!.y - BODY_H / 2 }, path = ropePath(s.np.sure ? (s.np as unknown as { o: { map: never } }).o.map : null!, a, b, 12); if (path) long.push(path.slice(1).reduce((n, q, j) => n + Math.hypot(q.x - path[j]!.x, q.y - path[j]!.y), 0) - L) }
  }
  t.seconds(90); for (const s of t.seats) s.input = () => NO_INPUT; settled(t)
  const top = (l: number[], q: number) => [...l].sort((a, b) => a - b)[Math.floor(l.length * q)]!
  console.log(`${team.length} người ${delay * 2}ms: dãn 99% ${top(long, 0.99).toFixed(2)}, 99,9% ${top(long, 0.999).toFixed(2)}; bước mỗi khung 99% ${top(jump, 0.99).toFixed(2)}, 99,9% ${top(jump, 0.999).toFixed(2)}, lớn nhất ${top(jump, 0.99999).toFixed(2)}; chơi lại ${t.sim.state.resets}`)
  for (const s of t.seats) { expect(s.np.stats.resyncs).toBe(0); expect(s.np.sure.players).toEqual(t.sim.state.players) }
  expect(top(long, 0.99)).toBeLessThan(0.35); expect(top(jump, 0.999)).toBeLessThan(0.6)
}, 120_000)
