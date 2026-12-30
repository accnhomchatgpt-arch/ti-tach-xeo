// tr.ts <màn> <đội>: in vị trí theo giây tới chỗ hỏng
import { compileLevel, createState, step, ROLES } from '@trio/game-core'
import { draw } from '/home/user/ti-tach-xeo/packages/levels/draw.ts'
import { SOLUTIONS } from '/home/user/ti-tach-xeo/packages/levels/solutions.ts'
import { Script } from '/home/user/ti-tach-xeo/packages/levels/walker.ts'
import { SKETCHES } from '/home/user/ti-tach-xeo/packages/levels/world.ts'
const [id, t, every = '30', from = '0'] = process.argv.slice(2), team = ROLES.filter((r) => t!.includes(r[0]!)), map = compileLevel(draw((SKETCHES as any)[id!]), team), s = new Script(map, team)
try { SOLUTIONS[id!]!(s, team.length === 3) } catch (e) { console.log((e as Error).message) }
const q = createState(map, team); if (process.argv[6]) s.log.length = 0; s.log.forEach((k, i) => { step(map, q, k); if (i >= Number(from) * 60 && (i % Number(every) === 0 || q.phase === 'PLAYER_DIED')) console.log((i / 60).toFixed(1), q.players.map((p) => `${p.role[0]}(${p.x.toFixed(1)},${p.y.toFixed(1)}${p.grip ? ' ' + p.grip : ''}${p.dead ? ' CHẾT' : ''})`).join(' '), q.balls.map((b) => `o(${b.x.toFixed(1)},${b.y.toFixed(1)})`).join(' '), Object.entries(k).map(([r, v]) => r[0] + ':' + Object.entries(v!).filter((x) => x[1]).map((x) => x[0][0]).join('')).join(' ')) })
