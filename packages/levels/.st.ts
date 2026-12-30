import { compileLevel, ROLES, tilesNow } from '@trio/game-core'
import { draw } from './draw.ts'
import { SOLUTIONS } from './solutions.ts'
import { Script } from './walker.ts'
import { SKETCHES } from './world.ts'
const [id, t] = process.argv.slice(2), team = ROLES.filter((r) => t!.includes(r[0]!)), map = compileLevel(draw((SKETCHES as any)[id!]), team), s = new Script(map, team)
try { SOLUTIONS[id!]!(s, team.length === 3) } catch (e) { console.log((e as Error).message) }
const q = s.state; console.log(JSON.stringify({ sig: Object.entries(q.signals).filter(([, v]) => v.on).map(([k]) => k), bar: q.barriers, mov: Object.fromEntries(Object.entries(q.movers).map(([k, v]) => [k, +v.at.toFixed(2)])), lev: q.levers, held: q.held, balls: q.balls, crates: q.crates }))
void tilesNow
