import { ROLES, type Role } from '@trio/game-core'
import { expect, it } from 'vitest'
import { assignRoles, newHistory } from '../src/roles.ts'

function season(players: number, games: number, seed: number) {
  let x = seed; const random = () => { x = (x * 1103515245 + 12345) & 0x7fffffff; return x / 0x80000000 }
  const people = Array.from({ length: players }, newHistory), used: Partial<Record<Role, number>> = {}
  return Array.from({ length: games }, () => {
    const a = assignRoles(people, used, random)
    people.forEach((h, i) => { const r = a.roles[i]!; h.roles[r] = (h.roles[r] ?? 0) + 1; h.slots[a.slots.indexOf(r)]!++; h.last = r; used[r] = (used[r] ?? 0) + 1 })
    return a
  })
}
for (const n of [2, 3]) it(`${n} người: không trùng vai, ai cũng lần lượt chơi đủ ba nhân vật`, () => {
  for (let seed = 1; seed <= 300; seed++) {
    const all = season(n, 6, seed)
    for (const a of all) { expect(new Set(a.roles).size).toBe(n); expect([...a.slots].sort()).toEqual([...a.roles].sort()) }
    for (let p = 0; p < n; p++) {
      expect(new Set(all.slice(0, 3).map((a) => a.roles[p])).size).toBe(3)
      for (let g = 1; g < 6; g++) expect(all[g]!.roles[p]).not.toBe(all[g - 1]!.roles[p])
      // Vai trong puzzle ($a, $b, $c) cũng xoay vòng, không ai phải giữ nút mãi.
      expect(new Set(all.map((a) => a.slots.indexOf(a.roles[p]!))).size).toBe(n)
    }
    for (const r of ROLES) expect(all.slice(0, 2).some((a) => a.roles.includes(r)), `${r} bị bỏ quên`).toBe(true)
  }
})
it('ván đầu tiên ngẫu nhiên, không thiên vị người vào trước', () => {
  const first = new Set(Array.from({ length: 200 }, (_, s) => season(2, 1, s * 7919 + 1)[0]!.roles.join('+')))
  expect(first.size).toBe(6)
})
