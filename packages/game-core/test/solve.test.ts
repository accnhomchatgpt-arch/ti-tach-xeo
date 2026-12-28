import { labSolution, play, templeSolution } from '@trio/levels/bot.ts'
import { levels } from '@trio/levels'
import { run } from './helpers.ts'
import { describe, expect, it } from 'vitest'
import { compileLevel, createState, ROLES, type Role } from '../src/index.ts'

const teams: Role[][] = ROLES.flatMap((a) => ROLES.filter((b) => b !== a).flatMap((b) => [[a, b], [a, b, ROLES.find((c) => c !== a && c !== b)!]]))
describe('giải trọn màn bằng vật lý thật, chỉ bằng nút bấm', () => {
  for (const [name, solve] of [['temple', templeSolution], ['lab', labSolution]] as const) for (const team of teams)
    it(`${levels[name].name}: ${team.join(' + ')}`, () => {
      const r = play(compileLevel(levels[name], team), team, solve(team))
      expect(r.stuck).toBeNull(); expect(r.state.phase).toBe('LEVEL_COMPLETE'); expect(r.state.resets).toBe(0)
    })
})

it('đền: vật phẩm chung chỉ lấy được khi đẩy hộp tới dưới gờ đá', () => {
  const team: Role[] = ['fire', 'water'], map = compileLevel(levels.temple, team), gem = map.gems.findIndex((g) => g.role === 'team')
  const start = () => { const s = createState(map, team); s.phase = 'PLAYING'; Object.assign(s.players[0]!, { x: 16.5, y: 6 }); return s }
  const climb = (s: ReturnType<typeof start>) => {
    run(map, s, 'fire', 'R', 12); run(map, s, 'fire', '', 10); run(map, s, 'fire', 'LJ', 24); run(map, s, 'fire', '', 40)
    expect(s.players[0]!.y).toBe(5) // đang đứng trên hộp
    run(map, s, 'fire', 'LJ', 45); run(map, s, 'fire', 'L', 30)
  }
  const pushed = start(); run(map, pushed, 'fire', 'L', 150); expect(pushed.crates[0]!.x).toBe(10.5); climb(pushed); expect(pushed.gems[gem]).toBe(true)
  const lazy = start(); Object.assign(lazy.players[0]!, { x: 15.3 }); climb(lazy); expect(lazy.gems[gem]).toBe(false)
})
