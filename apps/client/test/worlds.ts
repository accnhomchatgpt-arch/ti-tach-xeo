import { compileLevel, NO_INPUT, ROLES, type Role } from '@trio/game-core'
import { levels } from '@trio/levels'
import { SOLUTIONS } from '@trio/levels/solutions.ts'
import { Script } from '@trio/levels/walker.ts'
import { SKETCHES } from '@trio/levels/world.ts'
import { describe, expect, it } from 'vitest'
import { settled, table } from './table.ts'

const IDS = Object.keys(SKETCHES) as (keyof typeof SKETCHES)[]
/** Màn có luật theo nguyên tố, và màn có dây (cửa của hai vai không được xa hơn dây), thì thử mọi cặp; các màn khác, cặp nào cũng như nhau. */
const MIXED = new Set(['pioneer', 'shield', 'piggyback', 'ascent', 'tunnels', 'theater', 'smoke', 'thrones', 'shrine', 'bonds', 'avalanche', 'volcano', 'gorge', 'well', 'handhold', 'mine', 'leash', 'umbrella', 'clothesline', 'anchor', 'chaingang', 'reactor', 'spider', 'carnival', 'piggyrun', 'windmill', 'house', 'deluge', 'lifeline'])
/** Chia các màn thành `of` phần để chạy song song. */
export function worldTests(part: number, of: number) {
  IDS.forEach((id, i) => {
    if (i % of !== part) return
    describe(`màn ${i + 2}, ${levels[id].name}`, () => {
      const pairs: Role[][] = MIXED.has(id) ? [['fire', 'water'], ['fire', 'acid'], ['water', 'acid']] : [[['fire', 'water'], ['fire', 'acid'], ['water', 'acid']][i % 3] as Role[]]
      for (const team of [...pairs, [...ROLES]]) it(`${team.join(' + ')}: thắng bằng nút bấm, và thắng y hệt qua mạng trễ 130 ms`, () => {
        const plan = new Script(compileLevel(levels[id], team), team)
        SOLUTIONS[id]!(plan, team.length === 3)
        expect(plan.won).toBe(true); expect(plan.state.resets).toBe(0)
        const t = table(id, team, { delay: 65, jitter: 30, fps: 30 }); t.seconds(4)
        const zero = t.sim.state.tick + 90
        for (const s of t.seats) {
          s.input = (n) => plan.log[n - zero]?.[s.me] ?? NO_INPUT
          s.onFrame = (v) => { if (v.state.phase === 'PLAYING') expect(v.state.players.some((p) => p.dead)).toBe(false) }
        }
        t.run(() => t.sim.state.phase === 'LEVEL_COMPLETE', plan.log.length * 17 + 30_000); expect(t.sim.state.resets).toBe(0); expect(t.sim.state.time).toBe(plan.state.time); settled(t)
        for (const s of t.seats) { expect(s.np.stats.resyncs).toBe(0); expect(s.np.sure.phase).toBe('LEVEL_COMPLETE'); expect(s.np.sure.players).toEqual(t.sim.state.players); expect(s.np.sure.crates).toEqual(t.sim.state.crates) }
      }, 150_000)
    })
  })
}
