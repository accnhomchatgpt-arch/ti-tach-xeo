import { cloneState, compileLevel, createState, NO_INPUT, ROLES, type GameEvent, type GameState, type Input, type Role } from '@trio/game-core'
import { levels, type LevelId } from '@trio/levels'
import { checksum, type Frames } from '@trio/protocol'
import { describe, expect, it } from 'vitest'
import { labSolution, Pilot, play, templeSolution } from '../../../packages/levels/bot.ts'
import { Sim } from '../../server/src/sim.ts'
import { Netplay, type NetView } from '../src/netplay.ts'

/** Mạng giả lập trên đồng hồ ảo: mỗi chiều trễ `delay` ± `jitter` ms, vẫn tới đúng thứ tự như TCP. */
function table(levelId: LevelId, team: Role[], net: { delay: number; jitter: number; fps?: number; spike?: number }) {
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
const settled = (t: ReturnType<typeof table>) => { for (const s of t.seats) s.input = () => NO_INPUT; t.seconds(1.5) }

describe('giải trọn màn qua mạng có độ trễ', () => {
  const cases: [LevelId, Role[], Parameters<typeof table>[2]][] = [
    ['temple', ['fire', 'water'], { delay: 30, jitter: 10 }], ['temple', ['acid', 'fire', 'water'], { delay: 75, jitter: 40 }],
    ['lab', ['water', 'acid', 'fire'], { delay: 125, jitter: 60, fps: 30 }], ['temple', ['water', 'acid'], { delay: 60, jitter: 30, fps: 20 }],
  ]
  for (const [id, team, net] of cases) it(`${id}, ${team.join('+')}, trễ ${net.delay * 2} ms, dao động ${net.jitter} ms, ${net.fps ?? 60} hình/giây`, () => {
    const t = table(id, team, net), plan = play(compileLevel(levels[id], team), ROLES.filter((r) => team.includes(r)), (id === 'temple' ? templeSolution : labSolution)(team))
    t.seconds(4)
    const late = t.sim.lateInputs, zero = t.sim.state.tick + 90
    for (const s of t.seats) s.input = (n) => plan.inputs[n - zero]?.[s.me] ?? NO_INPUT
    t.run(() => t.sim.state.phase === 'LEVEL_COMPLETE')
    expect(t.sim.state.resets).toBe(0); expect(t.sim.state.time).toBe(plan.state.time); expect(t.sim.lateInputs - late).toBe(0)
    settled(t)
    for (const s of t.seats) {
      expect(s.np.stats.resyncs).toBe(0); expect(s.np.stats.rollbacks).toBeGreaterThan(100)
      expect(s.np.sure.phase).toBe('LEVEL_COMPLETE'); expect(s.view!.state.gems).toEqual(t.sim.state.gems)
      // Âm thanh và hiệu ứng: mỗi sự kiện đúng một lần, không thừa không thiếu.
      const count = (list: GameEvent[], key: string) => list.filter((e) => JSON.stringify([e.type, 'role' in e && e.role, 'gem' in e && e.gem, 'id' in e && e.id, 'on' in e && e.on, 'phase' in e && e.phase]) === key).length
      const key = (e: GameEvent) => JSON.stringify([e.type, 'role' in e && e.role, 'gem' in e && e.gem, 'id' in e && e.id, 'on' in e && e.on, 'phase' in e && e.phase]), want = plan.events.map((e) => e.event)
      for (const k of new Set(want.map(key))) if (!k.startsWith('["land"')) expect(count(s.events, k), `${s.me} ${k}`).toBe(count(want, k))
    }
    const secs = t.clock() / 1000
    expect(t.stats.down / secs / team.length).toBeLessThan(3000); expect(t.stats.up / secs / team.length).toBeLessThan(3000)
  }, 60_000)
})

describe('người chơi nhìn màn hình của mình rồi bấm, mạng xấu', () => {
  const cases: [LevelId, Role[], Parameters<typeof table>[2]][] = [
    ...([['fire', 'acid'], ['acid', 'fire'], ['fire', 'water'], ['water', 'fire'], ['water', 'acid'], ['acid', 'water']] as Role[][]).map((team): (typeof cases)[number] => ['temple', team, { delay: 60, jitter: 40, spike: 300, fps: 20 }]),
    ['temple', ['water', 'fire', 'acid'], { delay: 60, jitter: 40, spike: 300, fps: 20 }],
    ['temple', ['acid', 'water', 'fire'], { delay: 130, jitter: 80 }], ['lab', ['acid', 'fire', 'water'], { delay: 60, jitter: 40, spike: 300 }],
  ]
  for (const [id, team, net] of cases) it(`${id}, ${team.join('+')}, trễ ${net.delay * 2} ms${net.spike ? ', giật từng cơn 300 ms' : ''}`, () => {
    const t = table(id, team, net); t.seconds(3)
    for (const s of t.seats) {
      const pilot = new Pilot(compileLevel(levels[id], team), team, s.me, (id === 'temple' ? templeSolution : labSolution)(team)); let seen = 0
      s.input = () => { for (const h of (s.np as unknown as { history: GameState[] }).history) if (h.tick > seen) { seen = h.tick; pilot.see(h) } return pilot.press(s.np.guess) }
    }
    t.run(() => t.sim.state.phase === 'LEVEL_COMPLETE'); const seconds = t.sim.state.time / 60, { lateInputs } = t.sim; settled(t)
    expect(t.sim.state.resets).toBe(0); expect(seconds).toBeLessThan(45)
    // Mạng nghẽn thì thế giới đứng chờ, không ai chết oan vì nút tới trễ.
    expect(lateInputs).toBe(0)
    for (const s of t.seats) { expect(s.np.stats.resyncs).toBe(0); expect(s.np.sure.gems).toEqual(t.sim.state.gems); expect(s.np.sure.phase).toBe('LEVEL_COMPLETE') }
  }, 60_000)
})

describe('cảm giác khi chơi', () => {
  it('nhân vật của mình phản ứng ngay trong khung hình kế, dù mạng trễ 200 ms', () => {
    const t = table('training', ['fire', 'water'], { delay: 100, jitter: 20 }); t.seconds(3)
    const me = t.seats[0]!, x = me.view!.state.players[0]!.x, at = t.clock(); me.input = () => ({ ...NO_INPUT, right: true })
    t.run(() => me.view!.state.players[0]!.x > x + 0.05); expect(t.clock() - at).toBeLessThan(80)
    expect(t.sim.state.players[0]!.x).toBe(x) // server lúc này còn chưa nhận được
  })
  it('chuyển động của mình và của đồng đội đều mượt, không giật lùi', () => {
    const t = table('training', ['fire', 'water'], { delay: 70, jitter: 40 }); t.seconds(3)
    const [a, b] = t.seats as [typeof t.seats[0], typeof t.seats[0]]; let last: number[] | null = null, worst = 0, back = 0
    a!.input = b!.input = (n) => ({ ...NO_INPUT, right: true, jump: n % 90 < 12 })
    a!.onFrame = (v) => { const pos = v.state.players.map((p, i) => { const q = v.prev.players[i]!; return q.x + (p.x - q.x) * v.k }); if (last && v.state.phase === 'PLAYING') pos.forEach((x, i) => { worst = Math.max(worst, x - last![i]!); back = Math.max(back, last![i]! - x) }); last = pos }
    t.seconds(0.9)
    expect(worst).toBeLessThan(0.25); expect(back).toBeLessThan(0.02) // chạy đều là 0,1 ô mỗi khung hình
  })
  it('đồng đội dừng sát hồ: máy mình đoán sai cũng không báo chết nhầm', () => {
    const t = table('training', ['fire', 'water'], { delay: 120, jitter: 30 }); t.seconds(3)
    const [a, b] = t.seats as [typeof t.seats[0], typeof t.seats[0]], pool = t.seats[0]!.np.sure.players[1]!.x
    b!.input = () => { const x = b!.np.guess.players[1]!.x; return { ...NO_INPUT, right: x < pool + 1.5 } }
    a!.onFrame = (v) => { expect(v.state.phase).not.toBe('PLAYER_DIED'); expect(v.state.players[1]!.dead).toBe(false) }
    t.seconds(3); expect(a!.events.some((e) => e.type === 'death')).toBe(false)
  })
  it('một người chết: mọi máy cùng làm lại màn, cùng trạng thái', () => {
    const team: Role[] = ['fire', 'water', 'acid'], t = table('temple', team, { delay: 80, jitter: 30 }); t.seconds(3)
    t.seats[0]!.input = () => ({ ...NO_INPUT, right: true }); t.seats[1]!.input = (n) => ({ ...NO_INPUT, right: true, jump: n % 40 < 10 })
    t.sim.state.players[0]!.y = 14; for (const s of t.seats) s.np.sync(t.sim.state, 200) // Lửa đứng ở tuyến Nước
    // Từ khung hình đầu tiên của lượt mới, không ai còn hiện ở chỗ gặp nạn.
    const start = createState(compileLevel(levels.temple, team), team).players.map((p) => p.x); let checked = 0
    for (const s of t.seats) s.onFrame = (v) => { if (v.state.phase !== 'LEVEL_RESETTING') return; checked++; expect(v.state.players.map((p) => p.x)).toEqual(start) }
    t.run(() => t.sim.state.resets === 1); settled(t); expect(checked).toBeGreaterThan(30)
    for (const s of t.seats) { expect(s.events.filter((e) => e.type === 'death')).toHaveLength(1); expect(s.np.sure.resets).toBe(1); expect(s.view!.state.players.map((p) => [p.x, p.y])).toEqual(t.sim.state.players.map((p) => [p.x, p.y])) }
  })
  it('mạng giật từng cơn 400 ms: vẫn khớp với server, không phải xin lại', () => {
    const team: Role[] = ['fire', 'water'], t = table('temple', team, { delay: 40, jitter: 20, spike: 400 }); let n = 0
    t.seats[0]!.input = (k) => ({ ...NO_INPUT, right: k % 200 < 90, left: k % 200 > 120, jump: k % 37 < 9 }); t.seats[1]!.input = (k) => ({ ...NO_INPUT, left: k % 150 < 60, right: k % 150 > 80, jump: k % 53 < 20 })
    t.seconds(40); settled(t); t.seconds(3)
    for (const s of t.seats) { n += s.np.stats.resyncs; const h = checksum(s.np.sure); while (t.sim.state.tick < s.np.sure.tick) t.sim.tick(); expect(h).toMatch(/^[0-9a-f]+$/); expect(s.np.sure.players.map((p) => p.x)).toEqual(t.sim.state.players.map((p) => p.x)) }
    expect(n).toBe(0)
  })
  it('trạng thái bị sửa trên máy người chơi: bị phát hiện và đưa về đúng', () => {
    const t = table('training', ['fire', 'water'], { delay: 40, jitter: 10 }); t.seconds(3)
    t.seats[0]!.np.sure.players[0]!.x += 3; t.seconds(3)
    expect(t.seats[0]!.np.stats.resyncs).toBe(1); expect(t.seats[0]!.np.sure.players[0]!.x).toBe(t.sim.state.players[0]!.x)
  })
  it('server im lặng: ngừng đoán sau một giây rồi chạy tiếp được', () => {
    const map = compileLevel(levels.training, ['fire', 'water']); let clock = 0
    const np = new Netplay({ map, me: 'fire', now: () => clock, send() {}, resync() {} }); np.sync(createState(map, ['fire', 'water']), 50)
    for (let i = 0; i < 200; i++) { clock += 16; np.frame(16, () => ({ ...NO_INPUT, right: true })) }
    expect(np.stalled).toBe(true); expect(np.tick).toBe(60)
  })
})
