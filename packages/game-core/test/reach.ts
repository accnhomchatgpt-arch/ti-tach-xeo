import { compileLevel, type Role } from '@trio/game-core'
import { levels, trainingLevel } from '@trio/levels'
import { expect, it } from 'vitest'
import { bake, explore } from './helpers.ts'

// Mỗi nhân vật một file test để vitest chạy song song.
export function reachTests(role: Role) {
  it(`${role} hoàn thành được sân tập và lấy đủ vật phẩm`, () => {
    const r = explore(trainingLevel, role, trainingLevel.spawns[0]!)
    expect(r.reaches(trainingLevel.exits.find((e) => e.role === role)!)).toBe(true)
    for (const g of trainingLevel.gems.filter((g) => g.role === role))
      expect(r.stands.some((s) => Math.abs(s.x - g.x) < 1 && s.y > g.y - 0.3 && s.y - g.y < 3.5)).toBe(true)
  }, 60_000)

  const file = levels.temple, z = file.sharedMap.zones!, map = compileLevel(file, [role])
  const zonesFrom = (on: string[], zone: string) => { const r = explore(bake(map, on), role, z[zone]!); return Object.keys(z).filter((k) => r.reaches(z[k]!)).sort() }
  const lanes = ['fire', 'water', 'acid'], others = lanes.filter((l) => l !== role)
  it(`đền, ${role}: mọi cửa đóng thì chỉ tới được tuyến của mình`, () => {
    expect(zonesFrom([], 'hub')).toEqual(['hub', `lane.${role}`]); expect(zonesFrom([], 'mid')).toEqual(['mid'])
    expect(zonesFrom([], 'hall')).toEqual(['hall', 'mid']); expect(zonesFrom([], 'lane.' + others[0])).toEqual(['lane.' + others[0]])
  }, 60_000)
  it(`đền, ${role}: cầu và cửa chỉ mở đúng một lối`, () => {
    const o = others[0]!
    expect(zonesFrom(['bridge.' + o], 'hub')).toEqual(['hub', ...lanes.filter((l) => l === o || l === role).map((l) => 'lane.' + l)].sort())
    expect(zonesFrom(['door.' + role], 'hub')).toEqual(['hub', 'lane.' + role, 'mid'].sort())
    expect(zonesFrom(['gate'], 'hall')).toEqual(['exit', 'hall', 'mid'])
  }, 60_000)
  it(`đền, ${role}: mở hết cửa và cầu vẫn không lên được sảnh nếu không có thang máy`, () => {
    expect(zonesFrom(Object.keys(map.barriers), 'hub')).toEqual(['hub', ...lanes.map((l) => 'lane.' + l), 'mid'].sort())
  }, 60_000)
}
