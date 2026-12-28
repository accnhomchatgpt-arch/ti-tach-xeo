// node packages/levels/try-stage.ts <màn> [--team=fw] [--seeds=6] [--solo]: thử từng chặng của màn lớn, tính từ mỗi cờ.
// Bấm loạn 20 giây rồi phải chơi tiếp được tới cờ sau; và không ai một mình tới được cờ sau.
import { cloneState, compileLevel, createState, evaluate, ROLES, step, type GameState, type Input, type LevelMap, type Role } from '@trio/game-core'
import { draw } from './draw.ts'
import { SOLUTIONS } from './solutions.ts'
import { lonely, Script } from './walker.ts'
import { SKETCHES } from './world.ts'

const arg = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3)
const id = process.argv[2]!, team = ROLES.filter((r) => (arg('team') ?? 'fw').includes(r[0]!)), seeds = Number(arg('seeds') ?? 6), solo = process.argv.includes('--solo'), pick = arg('stage')
const map = compileLevel(draw(SKETCHES[id as keyof typeof SKETCHES]), team), three = team.length === 3
/** Trạng thái ở đầu màn và ngay khi từng cờ sáng. */
const starts: GameState[] = [createState(map, team)]
{ const s = new Script(map, team); s.onFlag = () => { starts.push(cloneState(s.state)) }; SOLUTIONS[id]!(s, three) }

const orders = (t: Role[]): Role[][] => (t.length < 2 ? [t] : t.flatMap((r) => orders(t.filter((q) => q !== r)).map((o) => [r, ...o])))
function resume(map: LevelMap, from: GameState, n: number, seats: Role[]): string {
  const p = new Script(map, seats, cloneState(from)), stop = new Error('xong'); p.skip = n - 1; p.patience = 0; p.limit = Number(arg('limit') ?? 15000)
  const seen = p.state.flag; if (n === 0) p.skip = -1
  p.onFlag = (k) => { if (k > n - 1) throw stop }
  // Về lại chỗ quanh cờ nếu còn đường, theo thứ tự của lời giải.
  const at = n ? map.flags![n - 1]! : null
  for (let k = 0; k < 2; k++) for (const [i, r] of seats.entries()) { const h = at ? { x: at.x - 1 + i, y: at.y } : map.spawns[i]!; try { const sk = p.skip; p.skip = -1; p.go({ [r]: { ...h, near: 0.6 } }); p.skip = sk } catch { p.skip = n ? n - 1 : -1 } }
  if (n && p.state.flag !== seen) return ''
  try { SOLUTIONS[id]!(p, three); return p.won ? '' : 'chưa thắng' } catch (e) { return e === stop ? '' : (e as Error).message }
}
let bad = 0
for (const [n, from] of starts.entries()) {
  if (pick && Number(pick) !== n) continue
  const name = `${id} ${team.map((r) => r[0]).join('')} chặng ${n}`
  if (solo) {
    const next = map.flags![n], notes = team.filter((r) => !arg('role') || r === arg('role')).map((r) => { const a = lonely(map, from, r, id === 'thrones' && n === 0 ? (p) => p.x < 34 && p.y > 20 : next ? (p, q) => (!next.when || evaluate(next.when, map, q)) && Math.abs(p.x - next.x) < 3 && Math.abs(p.y - next.y) < 1.1 && p.grounded : (_, q) => q.phase === 'LEVEL_COMPLETE'); if (a.hit || !a.whole) bad++; return `${r}:${a.hit ? 'MỘT MÌNH TỚI ĐƯỢC' : a.whole ? 'không' : 'CHƯA DUYỆT HẾT'}(${a.spots})` })
    console.log(notes.some((q) => !q.includes('không')) ? 'XEM ' : 'ĐẠT ', name, notes.join(' ')); continue
  }
  let fine = 0; const notes: string[] = []
  for (let seed = 1; seed <= seeds; seed++) {
    let m = seed * 7919 + n * 131 + team.length
    const rnd = () => (m = (m * 1103515245 + 12345) % 2147483648) / 2147483648, s = cloneState(from), keys: Partial<Record<Role, Input>> = {}
    for (let t = 0; t < 1200 || s.phase !== 'PLAYING'; t++) {
      for (const r of team) if (!keys[r] || rnd() < 1 / 35) { const d = rnd(); keys[r] = { left: d < 0.42, right: d >= 0.42 && d < 0.9, jump: rnd() < 0.45, down: rnd() < 0.15 } }
      step(map, s, keys)
    }
    // Thả tay cho yên, chờ cả người còn đang rơi.
    for (let i = 0; i < 90 || !(s.phase === 'PLAYING' || s.phase === 'LEVEL_READY') || (i < 400 && s.players.some((p) => !p.grounded && p.vy > 3)); i++) step(map, s, {})
    const spot = new Script(map, team, s).where()
    if (s.flag >= n) { fine++; continue }
    let why = ''
    for (const seats of orders([...team])) { const w = resume(map, s, n, seats); if (!w) { why = ''; break } why ||= w }
    // Màn có khói: đứng yên thì khói chạm và cả đội được về cờ, nên không bao giờ kẹt.
    if (why && map.fog) { const z = cloneState(s), n0 = z.resets; if (z.fog === null) for (const l of Object.keys(z.levers)) z.levers[l] = true; for (let i = 0; i < 60 * 200 && z.resets === n0; i++) step(map, z, {}); if (z.resets > n0) why = '' }
    if (why) {
      // Kẹt thật thì để ai đó gặp nạn (khói) hoặc xin chơi lại; ghi ra để xem.
      notes.push(''); console.log(`     #${seed} từ ${spot} ${JSON.stringify(s.crates.map((c) => [+c.x.toFixed(1), c.y]))}\n        ${why}`)
    } else fine++
  }
  if (notes.length) bad++
  console.log(notes.length ? 'XEM ' : 'ĐẠT ', name, `${fine}/${seeds}`, notes.join(''))
}
process.exit(bad ? 1 : 0)
