import { draw, SKETCHES } from '@trio/levels/world.ts'
import { SOLUTIONS } from '@trio/levels/solutions.ts'
import { lonely, Script } from '@trio/levels/walker.ts'
import { describe, expect, it } from 'vitest'
import { cloneState, compileLevel, createState, evaluate, step, type GameState, type Input, type Role } from '../src/index.ts'

type Big = keyof typeof SKETCHES
/** Trạng thái ở đầu màn và ngay khi từng cờ sáng, lấy từ lời giải. */
export function starts(id: Big, team: readonly Role[]) {
  const map = compileLevel(draw(SKETCHES[id]), team), s = new Script(map, team), list: GameState[] = [createState(map, team)]
  s.onFlag = () => { list.push(cloneState(s.state)) }
  SOLUTIONS[id]!(s, team.length === 3)
  return { map, list, end: s.state }
}
/** Từ mỗi cờ, một mình không ai tới được cờ sau, dù coi như tia chớp luôn tắt và không có khói. `stages`: những chặng cần duyệt; `roles`: chỉ thử vai này khi hai vai như nhau ở chặng đó. */
export function stageTests(id: Big, stages: number[], roles: Role[] = ['fire', 'water']) {
  const team: Role[] = ['fire', 'water']
  describe(`${SKETCHES[id].name}: chặng nào cũng cần đồng đội`, () => {
    const { map, list } = starts(id, team)
    it('cờ sáng lần lượt, đủ số cờ', () => { expect(list.length).toBe(map.flags!.length + 1); list.forEach((s, i) => expect(s.flag).toBe(i - 1)) })
    for (const n of stages) for (const r of roles) it(`chặng ${n + 1}: ${r} một mình`, () => {
      const f = map.flags![n]!, a = lonely(map, list[n]!, r, id === 'thrones' && !n ? (p) => p.x < 34 && p.y > 20 : (p, s) => (!f.when || evaluate(f.when, map, s)) && Math.abs(p.x - f.x) < 3 && Math.abs(p.y - f.y) < 1.1 && p.grounded)
      expect(a.whole, 'duyệt hết').toBe(true); expect(a.hit, 'một mình tới được').toBe(false)
    }, 400_000)
    it('gặp nạn thì cả đội về đúng cờ, và mọi thứ như lúc cờ sáng', () => {
      for (const from of list.slice(1)) {
        const s = cloneState(from); let n = from.flag * 97 + 5
        const rnd = () => (n = (n * 48271) % 2147483647) / 2147483647, keys: Partial<Record<Role, Input>> = {}
        for (let t = 0; t < 600; t++) { for (const r of team) if (!keys[r] || rnd() < 1 / 30) keys[r] = { left: rnd() < 0.5, right: rnd() < 0.5, jump: rnd() < 0.5, down: rnd() < 0.1 }; step(map, s, keys) }
        const flag = s.flag, was = cloneState(s.saved!)
        // Ép một người rơi khỏi màn, chờ hết màn che.
        for (let t = 0; s.phase !== 'PLAYING' && t < 400; t++) step(map, s, { fire: { left: true, right: false, jump: false, down: false } })
        const resets = s.resets; s.players[1]!.y = map.tiles.length + 3; s.players[1]!.grounded = false
        for (let t = 0; s.phase !== 'LEVEL_READY' && t < 400; t++) step(map, s, {})
        expect(s.resets).toBe(resets + 1); expect(s.flag).toBe(flag)
        for (const k of ['crates', 'levers', 'movers', 'signals', 'fog', 'gems'] as const) expect(s[k], k).toEqual(was[k])
        expect(s.players.map((p) => [p.x, p.y])).toEqual(was.players.map((p) => [p.x, p.y]))
      }
    })
  })
}
