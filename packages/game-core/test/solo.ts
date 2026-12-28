import { levels } from '@trio/levels'
import { expect, it } from 'vitest'
import { cloneState, compileLevel, createState, ROLES, step, type GameState, type Role } from '../src/index.ts'
import { I } from './helpers.ts'

const MOVES = ['', 'L', 'R', 'J', 'LJ', 'RJ', 'D'].map(I)
/**
 * Một người thử MỌI cách đi bằng vật lý thật, kể cả nhảy lên thang máy đang chạy hay lách cửa đang đóng,
 * trong khi đồng đội đứng yên ở chỗ xuất phát. Không được chạm tới cần gạt cuối hay mở được cổng.
 */
export function soloTest(role: Role) {
  for (const n of [2, 3]) it(`đền, ${n} người: ${role} không thể tự làm hết một mình`, () => {
    const rest = ROLES.filter((r) => r !== role)
    for (const team of n === 2 ? [[role, rest[0]!], [rest[1]!, role]] : [[role, ...rest], [rest[0]!, role, rest[1]!], [...rest, role]]) {
      const map = { ...compileLevel(levels.temple, team), gems: [] }, me = team.indexOf(role)
      const seen = new Set<string>(), queue: GameState[] = [createState(map, team)], sensors = new Set<string>()
      for (let k = 0; k < queue.length; k++) for (const input of MOVES) {
        const s = cloneState(queue[k]!), p = s.players[me]!
        for (let i = 0; i < 6 && s.phase !== 'PLAYER_DIED'; i++) step(map, s, { [role]: input })
        if (s.phase === 'PLAYER_DIED') continue
        for (const [id, on] of Object.entries(s.levers)) if (on) sensors.add(id)
        for (const [id, by] of Object.entries(s.held)) if (by.includes(role)) sensors.add(id)
        const key = [Math.round(p.x * 4), Math.round(p.y * 3), Math.sign(Math.round(p.vx / 3)), Math.round(p.vy / 4), p.grounded, p.climbing, Object.values(s.levers).join(''), Object.values(s.barriers).map((b) => Math.round(b * 2)).join(''), Math.round(s.movers.lift!.at * 12), s.crates[0]!.x.toFixed(0)].join()
        if (!seen.has(key)) { seen.add(key); queue.push(s) }
      }
      expect(seen.size).toBeGreaterThan(300)
      expect([...sensors].sort(), team.join('+')).toEqual([`lever.${role}`, `plate.${role}`])
    }
  }, 60_000)
}
