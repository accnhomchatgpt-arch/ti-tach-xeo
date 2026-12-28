import { cloneState, compileLevel, NO_INPUT, type GameEvent, type Input, type Role } from '@trio/game-core'
import { levels, type LevelId } from '@trio/levels'
import type { Frames } from '@trio/protocol'
import { Sim } from '../../server/src/sim.ts'
import { Netplay, type NetView } from '../src/netplay.ts'

/** Mạng giả lập trên đồng hồ ảo: mỗi chiều trễ `delay` ± `jitter` ms, vẫn tới đúng thứ tự như TCP. */
export function table(levelId: LevelId, team: Role[], net: { delay: number; jitter: number; fps?: number; spike?: number }) {
  let clock = 0, seed = 7
  const rand = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x80000000 }
  const mail: { at: number; run(): void }[] = [], wire = () => { let last = 0; return (run: () => void) => { const spike = net.spike && rand() < 0.01 ? net.spike : 0; last = Math.max(last, clock + net.delay + rand() * net.jitter + spike); mail.push({ at: last, run }) } }
  const sim = new Sim(levelId, team), stats = { down: 0, up: 0 }
  const seats = team.map((me) => {
    const up = wire(), down = wire(), events: GameEvent[] = []
    const np: Netplay = new Netplay({ map: compileLevel(levels[levelId], team), me, now: () => clock,
      send: (t, m) => { stats.up += JSON.stringify({ n: 1, t, m }).length; up(() => sim.input(me, t, structuredClone(m))) },
      resync: () => up(() => { const s = cloneState(sim.state); down(() => np.sync(s, net.delay * 2)) }) })
    return { me, np, down, events, view: null as NetView | null, input: (_: number): Input => NO_INPUT, onFrame: null as null | ((v: NetView) => void), next: rand() * 16 }
  })
  const start = cloneState(sim.state); for (const s of seats) s.down(() => s.np.sync(start, net.delay * 2 + net.jitter))
  let ticks = 0
  const run = (until: () => boolean, max = 120_000) => {
    for (const end = clock + max; !until(); clock++) {
      if (clock > end) throw new Error('hết giờ')
      for (let i = 0; i < mail.length;) if (mail[i]!.at <= clock) mail.splice(i, 1)[0]!.run(); else i++
      while (ticks * (1000 / 60) <= clock) { ticks++; const f = sim.tick(); if (f) for (const s of seats) { const q = structuredClone({ n: 1, ...f, ...sim.timing(s.me) }) as Frames; stats.down += JSON.stringify(q).length; s.down(() => s.np.frames(q)) } }
      const step = 1000 / (net.fps ?? 60)
      for (const s of seats) if (s.np.guess && clock >= s.next) { s.next += step; s.view = s.np.frame(step, () => s.input(s.np.tick + 1)); s.events.push(...s.view.events); s.onFrame?.(s.view) }
    }
  }
  return { sim, seats, run, stats, clock: () => clock, seconds: (n: number) => { const end = clock + n * 1000; run(() => clock >= end) } }
}
export const settled = (t: ReturnType<typeof table>) => { for (const s of t.seats) s.input = () => NO_INPUT; t.seconds(1.5) }

