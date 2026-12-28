import { labSolution, play, templeRegroup, templeSolution } from '@trio/levels/bot.ts'
import { levels } from '@trio/levels'
import { expect, it } from 'vitest'
import { cloneState, compileLevel, ROLES, step, tileAt, type Input, type Role } from '../src/index.ts'
import { I } from './helpers.ts'

const MOVES = ['', 'L', 'R', 'L', 'R', 'J', 'LJ', 'RJ', 'LJ', 'RJ', 'D'].map(I)
/**
 * Chơi đúng tới giai đoạn k, rồi cả đội bấm loạn 25 giây như người mới chơi. Không ai được xuyên tường,
 * và từ chỗ đó vẫn phải giải được màn. Chết thì cả đội làm lại từ đầu nên không tính là kẹt.
 */
export function chaosTests(name: 'temple' | 'lab', teams: Role[][]) {
  const solve = name === 'temple' ? templeSolution : labSolution
  for (const team of teams)
  it(`${levels[name].name}, ${team.join(' + ')}: bấm loạn giữa chừng rồi vẫn giải được`, () => {
    const map = compileLevel(levels[name], team), phases = solve(team), stuck: string[] = []; let seed = 1, wins = 0, deaths = 0, games = 0
    const rand = (n: number) => { seed = (seed * 48271) % 2147483647; return seed % n }
    for (let k = 0; k < phases.length; k++) for (let game = 0; game < 8; game++) {
      games++; seed = 1000 + game * 7919 + k * 104729
      let s = play(map, team, phases.slice(0, k)).state, safe = cloneState(s); const now: Partial<Record<Role, Input>> = {}
      for (let t = 0; t < 1500 && s.phase !== 'LEVEL_COMPLETE'; t++) {
        for (const r of team) if (!now[r] || rand(18) === 0) now[r] = MOVES[rand(MOVES.length)]!
        step(map, s, now)
        for (const p of s.players) {
          if (!Number.isFinite(p.x + p.y + p.vx + p.vy)) throw new Error('vị trí hỏng')
          if (tileAt(map, Math.floor(p.x), Math.floor(p.y - 0.5)) === '#') throw new Error(`${p.role} ở trong tường (${p.x}, ${p.y}), giai đoạn ${k}, ván ${game}, nhịp ${t}`)
        }
        if (s.phase === 'PLAYER_DIED') { s = cloneState(safe); for (const r of ROLES) delete now[r] } else if (t % 60 === 0 && s.players.every((p) => p.grounded)) safe = cloneState(s)
      }
      if (s.phase === 'LEVEL_COMPLETE') { wins++; continue }
      // Đội có thể đã lùi lại, nên thử tiếp từ giai đoạn này rồi từ các giai đoạn trước.
      let ok = false, died = false; const why: string[] = []
      for (let j = Math.min(phases.length - 1, k + 1); j >= 0 && !ok; j--) { const r = play(map, team, phases.slice(j), 1200, cloneState(safe)); ok = r.state.phase === 'LEVEL_COMPLETE'; died ||= r.state.phase === 'PLAYER_DIED'; if (!ok) why.push(`${j}: ${r.stuck}`) }
      // Như người thật: chưa được thì nhìn lại chỗ đứng và thử tiếp, không làm lại màn.
      let from = safe
      for (let n = 0; n < 3 && !ok && !died && from.levers['lever.top']; n++) { const r = play(map, team, templeRegroup(team, from), 1800, cloneState(from)); from = r.state; ok = from.phase === 'LEVEL_COMPLETE'; died = from.phase === 'PLAYER_DIED'; if (!ok) why.unshift(`lên lại ${r.stuck}`) }
      if (ok) wins++; else if (died) deaths++; else stuck.push(`k=${k} ván ${game}, từ ${safe.players.map((p) => `${p.role} (${p.x.toFixed(1)}, ${p.y.toFixed(1)})`).join(' ')} ${JSON.stringify(safe.levers)} | ${why[0]}`)
    }
    console.log(`${name} ${team.join('+')}: ${games} ván, giải được ${wins}, chết ${deaths}, kẹt ${stuck.length}`)
    expect(stuck).toEqual([]); expect(wins).toBeGreaterThan(games * 0.5)
  }, 60_000)
}
