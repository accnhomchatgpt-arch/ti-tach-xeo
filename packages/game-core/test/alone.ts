// Chỉ dùng khi kiểm thử: không màn nào một người tự xong được khi các bạn đứng yên (duyệt hết mọi chỗ tới được).
import { describe, expect, it } from 'vitest'
import { compileLevel, ROLES, type Role } from '../src/index.ts'
import { alone } from '@trio/levels/walker.ts'
import { draw, SKETCHES } from '@trio/levels/world.ts'

export const TEAMS: Role[][] = [['fire', 'water'], ['fire', 'acid'], ['water', 'acid'], [...ROLES]]
export function aloneTests(ids: string[], teams = TEAMS) {
  for (const id of ids) describe(`${SKETCHES[id as keyof typeof SKETCHES].name}: cần đồng đội`, () => {
    for (const team of teams) it(team.join(' + '), () => {
      const map = compileLevel(draw(SKETCHES[id as keyof typeof SKETCHES]), team)
      for (const r of team) { const a = alone(map, team, r); expect(a.whole, `${r} duyệt hết`).toBe(true); expect(a.exit, `${r} thoát một mình`).toBe(false) }
    }, 240_000)
  })
}
