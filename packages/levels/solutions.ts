// Lời giải dùng để KIỂM THỬ hai mươi màn. Không có trong bản phát hành.
import type { GameState, PlayerState, Role } from '@trio/game-core'
import { BIG_SOLUTIONS } from './big-solutions.ts'
import { GRAND_SOLUTIONS } from './grand-solutions.ts'
import { QUEST_SOLUTIONS } from './quest-solutions.ts'
import { ROUND1_SOLUTIONS } from './rally1-solutions.ts'
import { ROUND2_SOLUTIONS } from './rally2-solutions.ts'
import { ROUND3_SOLUTIONS } from './rally3-solutions.ts'
import { ROUND4_SOLUTIONS } from './rally4-solutions.ts'
import { ROUND5_SOLUTIONS } from './rally5-solutions.ts'
import { TOYBOX1_SOLUTIONS } from './toybox1-solutions.ts'
import { TOYBOX2_SOLUTIONS } from './toybox2-solutions.ts'
import { TOYBOX3_SOLUTIONS } from './toybox3-solutions.ts'
import { TOYBOX4_SOLUTIONS } from './toybox4-solutions.ts'
import { TOYBOX5_SOLUTIONS } from './toybox5-solutions.ts'
import type { Script } from './walker.ts'

const GEM: Record<string, [number, number, number]> = { fire: [6.5, 8, 3.5], water: [12.5, 10, 5.5], acid: [18.5, 8, 3.5] }
type Solve = (s: Script, three: boolean) => void
/** '1' '2' '3' là người theo thứ tự xuất phát. */
export const SOLUTIONS: Record<string, Solve> = {
  ...BIG_SOLUTIONS,
  ...GRAND_SOLUTIONS,
  ...QUEST_SOLUTIONS,
  ...ROUND1_SOLUTIONS,
  ...ROUND2_SOLUTIONS,
  ...ROUND3_SOLUTIONS,
  ...ROUND4_SOLUTIONS,
  ...ROUND5_SOLUTIONS,
  ...TOYBOX1_SOLUTIONS,
  ...TOYBOX2_SOLUTIONS,
  ...TOYBOX3_SOLUTIONS,
  ...TOYBOX4_SOLUTIONS,
  ...TOYBOX5_SOLUTIONS,
  relay: (s, three) => {
    if (!three) return void s.go({ 1: 'a' }).go({ 2: 'b' }).go({ 1: 'c' }).go({ 2: 'd' }).go({ 1: 'f' }).go({ 2: 'k' }).go({ 1: 'exit' }).go({ 2: 'exit' })
    s.go({ 1: 'a' }).go({ 2: 'b', 3: [14.5, 10] }).go({ 1: 'c' }).go({ 3: 'd' }).go({ 1: 'f', 2: 'h' }).go({ 3: 'k' }).go({ 1: 'exit', 2: 'exit' }).go({ 3: 'exit' })
  },
  pioneer: (s) => {
    for (const [r, x, y] of [['fire', 20.5, 12], ['water', 3.8, 8], ['acid', 24.5, 4]] as [Role, number, number][]) {
      const rest = s.team.filter((q) => q !== r)
      if (s.team.includes(r)) s.go({ [r]: `plate.${r}` })
      s.go(Object.fromEntries(rest.map((q) => [q, [x, y]])))
    }
    s.exits()
  },
  shoulders: (s, three) => {
    s.go({ 1: [5.5, 12] }).mount('2', '1').go({ 2: [10.9, 9] }).go({ 1: [3.5, 12], ...(three && { 3: [2, 12] }) })
    s.press({ 2: 'L' }, (q) => q.crates[0]!.y > 11.9)
    s.go({ 2: [12, 9] })
    for (const w of three ? ['1', '3'] : ['1']) s.go({ [w]: [12.5, 9] })
    s.go({ 1: [13, 9] }).mount('2', '1').go({ 2: 'u' })
    if (three) s.mount('3', '1').go({ 3: 'v' })
    s.go({ 1: 'exit' }).exits()
  },
  orchard: (s, three) => {
    const team = s.team, last = three ? 3 : 2
    for (let i = 0; i < last; i++) {
      const me = team[i]!, base = team[(i + 1) % last]!, [x, y, h] = GEM[me]!, n = s.map.gems.findIndex((g) => g.role === me)
      s.go({ [base]: [x, y] }).mount(me, base).go({ [me]: { x, y: h + 1, done: (q) => q.gems[n]! } }).go({ [me]: [10, 10] })
    }
    s.exits()
  },
  rescue: (s, three) => {
    if (three) s.go({ 2: 'b' }).go({ 3: 'm' })
    s.go({ 1: 'a' }).go({ 2: 'n' }).go({ 1: [12, 12] })
    if (three) s.go({ 3: [13, 12] })
    s.go({ 2: { x: 14.2, y: 12, done: (q, me) => me.grounded && q.signals.lift!.on && q.movers.lift!.at > 0 && me.y < 11.99 } }).wait((q) => q.movers.lift!.at === 1).exits()
  },
  heavy: (s, three) => {
    const [x, y] = three ? ['2', '3'] : ['1', '2']
    if (three) s.go({ 1: 'p' }); else s.go({ 1: 'p', 2: 'u' })
    s.go({ [x!]: [7.6, 8] }).go({ [y!]: [7.6, 8] }).press({ [x!]: 'R', [y!]: 'R' }, (q) => q.crates[0]!.y > 10.9)
    if (three) s.go({ 2: 'q' }).go({ 1: [17, 8] })
    s.go({ [x!]: [17.5, 11], [y!]: [17.5, 11] }).press({ [x!]: 'R', [y!]: 'R' }, (q) => q.crates[0]!.x > 23.4).exits()
  },
  bells: (s, three) => {
    s.go({ 2: 'b', ...(three && { 3: 'c' }) }).go({ 1: 'a' }).go({ 1: 'd', 2: 'e' }).exits()
  },
  standin: (s, three) => {
    const p = three ? '3' : '2', behind = (n: number) => ({ x: 9.4, y: 10, done: (q: GameState, me: PlayerState) => me.grounded && me.y === 10 && me.x > q.crates[n]!.x + 0.8 && q.crates[n]!.x < 7.8 })
    const fetch = (n: number) => s.go({ [p]: [23, 5] }).go({ [p]: [n ? 21.6 : 16.6, 5] }).press({ [p]: 'L' }, (q) => q.crates[n]!.y > 9.9)
    s.go({ 1: 's', ...(three && { 2: 'p' }) }); fetch(0); s.go({ [p]: behind(0) })
    s.go({ 1: [10.3, 10], ...(three && { 2: [10.3, 10] }) }).go({ [p]: behind(0) }).press({ [p]: 'L' }, (q) => q.crates[0]!.x < 2.7)
    if (three) { s.go({ 2: 'p' }); fetch(1); s.go({ [p]: behind(1) }).go({ 2: [10.3, 10] }).go({ [p]: behind(1) }).press({ [p]: 'L' }, (q) => q.crates[1]!.x < 5.7) }
    s.exits()
  },
  shield: (s) => {
    for (const [r, stand, wait] of [['fire', [1.6, 12], [5, 12]], ['water', [25.6, 8], [21, 8]]] as [Role, [number, number], [number, number]][]) {
      if (s.team.includes(r)) s.go({ [r]: stand })
      // Người vừa chắn xong đi sau cùng, vì bạn vẫn cần được che.
      for (const q of [...s.team].reverse()) if (q !== r) s.go({ [q]: wait })
    }
    if (s.team.includes('acid')) s.go({ acid: 'exit' })
    s.exits()
  },
  sync: (s, three) => {
    s.go({ 1: 't', 2: 's' }).go({ 1: 'c', 2: 'i', ...(three && { 3: 'u' }) }).go({ 1: 'w' })
    if (!three) s.go({ 2: 'u' }); s.wait((q) => q.signals.top3!.on).exits()
  },
  ferry: (s, three) => {
    const home = (q: GameState) => q.movers.ferry!.at === 0, there = (q: GameState) => q.movers.ferry!.at === 1
    s.go({ 2: [8, 9], ...(three && { 3: [9, 9] }) })
    s.timed((t) => { t.go({ 1: 'p' }).wait(there, 5) })
    s.go({ 2: [24, 9], ...(three && { 3: [25, 9] }) }).go({ 1: [4, 9] }).wait(home).go({ 1: [8, 9] }).timed((t) => { t.go({ 2: 'q' }).wait(there, 5) }).go({ 1: [25, 9] }).exits()
  },
  inverse: (s, three) => {
    const who = three ? '3' : '2'
    s.go({ 1: 'x', ...(three && { 2: 'w' }) }).go({ [who]: 'o' }).go({ [who]: [13, 13] })
    if (three) s.go({ 2: [13, 9] })
    s.go({ 1: 'z', ...(three && { 2: 'v' }) }).go({ [who]: [2.5, 5] })
    if (three) s.go({ 2: [6.9, 5] }).go({ 1: 'exit' }).go({ 2: 'exit' })
    s.exits()
  },
  pulse: (s, three) => {
    s.go({ 1: 'p' })
    if (!three) s.go({ 2: 'o' }).go({ 1: 'exit' })
    else s.go({ 2: 'q' }).go({ 3: 'o' }).go({ 1: 'exit' }).go({ 2: 'exit' })
    s.exits()
  },
  piggyback: (s) => {
    for (const [r, near, far, y, key] of [['fire', 7.6, 19.4, 15, 'R'], ['water', 19.4, 7.6, 10, 'L'], ['acid', 7.6, 19.4, 5, 'R']] as [Role, number, number, number, string][]) {
      const past = key === 'R' ? 1 : -1, rest = s.team.filter((q) => q !== r)
      if (!s.team.includes(r)) { s.go(Object.fromEntries(rest.map((q) => [q, [far + past, y]]))); continue }
      for (const q of rest) {
        s.go({ [r]: [near, y] }).mount(q, r).press({ [r]: key }, (st) => (st.players.find((p) => p.role === r)!.x - far) * past > 0).go({ [q]: [far + past * 3, y] })
      }
    }
    s.exits()
  },
  control: (s, three) => {
    const who = three ? '3' : '2', up = (n: number) => (q: GameState) => q.movers[`step${n}`]!.at === 1
    s.go({ [who]: [6, 10] })
    const press = three ? [{ 1: 'p', 2: 'q' }, { 1: 's' }, { 2: 'p' }] : [{ 1: 'p' }, { 1: 'q' }, { 1: 's' }];
    (press as Record<string, string>[]).forEach((p, i) => { s.go(p).wait(up(i + 1)).go({ [who]: [9 + i * 4, 10] }) })
    s.go({ [who]: 'l' }).exits()
  },
  balance: (s, three) => {
    const who = three ? '3' : '2'
    s.go({ 1: 'p', ...(three && { 2: 'q' }) }).go({ [who]: [27.5, 5] }).go({ [who]: [24.4, 5] })
    if (!three) s.press({ 2: 'L' }, (q) => q.movers.liftR!.at > 0).wait((q) => q.movers.liftR!.at === 1)
    else s.press({ 3: 'L' }, (q) => q.crates[0]!.x <= 19.51).go({ 3: [24, 12] }).wait((q) => q.movers.liftR!.at === 0).go({ 3: [27, 5] }).press({ 3: 'L' }, (q) => q.crates[1]!.y > 11).wait((q) => q.movers.liftR!.at === 1).go({ 3: 'exit' }).wait((q) => q.movers.liftL!.at === 0)
    s.exits()
  },
  cover: (s, three) => {
    const who = three ? '3' : '2'
    s.go({ 1: 'u', ...(three && { 2: 'w' }) }).press({ [who]: 'R' }, (q) => q.players.some((p) => p.role === s.role(who) && p.x > 13.5))
    s.go({ 1: 'v' }).press({ [who]: 'R' }, (q) => q.crates[0]!.x > 24).go({ [who]: 'l' }).exits()
  },
  dash: (s, three) => {
    const w = three ? '3' : '2'
    s.go({ 1: 'l', ...(three && { 2: 'a2' }), [w]: [19, 12] }).go({ 1: 'a', [w]: 'b' }).go({ 1: [25.5, 12], ...(three && { 2: [25, 12] }) })
    s.go({ 1: 'c', ...(three && { 2: 'c2' }), [w]: [9.8, 8] }).go({ [w]: 'd' }).go({ 1: [3.6, 8], ...(three && { 2: [3.8, 8] }) })
    s.go({ 1: 'e', ...(three && { 2: 'e2' }), [w]: [18, 4] }).go({ [w]: 'k' }).go({ 1: 'exit', ...(three && { 2: 'exit' }) }).exits()
  },
  tower: (s, three) => {
    if (!three) s.go({ 1: [8.8, 12] }).mount('2', '1').go({ 2: 'l' }).wait((q) => q.movers.lift!.at === 0).go({ 1: [4, 14] })
    else s.go({ 1: [9.8, 14] }).mount('2', '1').mount('3', '2').go({ 3: 'l' })
    s.exits()
  },
  ascent: (s, three) => {
    const role = (r: Role) => s.team.includes(r), y = (q: GameState) => 16 - 12 * q.movers.lift!.at
    s.go({ 1: [5, 16] }).mount('2', '1').go({ 2: 'k' }).go({ 1: 'j' }); if (three) s.go({ 3: [21, 16] })
    s.go({ 2: [22, 16] })
    const place = (first: Role, side: 1 | -1, until: number) => {
      const team = [...s.team].sort((a, b) => Number(b === first) - Number(a === first)), x = (i: number) => (side > 0 ? 13.4 + i * 1.6 : 18.6 - i * 1.6)
      const aboard = (gx: number) => ({ x: gx, y: Math.max(4, y(s.state) - 0.5), done: (q: GameState, p: PlayerState) => p.grounded && Math.abs(p.x - gx) < 0.4 && Math.abs(p.vx) < 0.01 && Math.abs(p.y - y(q)) < 0.05 })
      s.go(Object.fromEntries(team.map((r, i) => [r, aboard(x(i))]))).wait((q) => y(q) <= until)
    }
    if (role('fire')) place('fire', 1, 11.2); if (role('water')) place('water', -1, 8.2); if (role('acid')) place('acid', 1, 4.01); else s.wait((q) => q.movers.lift!.at === 1)
    s.exits()
  },
}
