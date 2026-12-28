// node packages/levels/try-level.ts [màn...] [--solo]: chơi thử từng màn với mọi đội hình bằng vật lý thật.
import { cloneState, compileLevel, createState, ROLES, step, validateLevel, type Input, type LevelFile, type Role } from '@trio/game-core'
import { draw, type Sketch } from './draw.ts'
import { SOLUTIONS } from './solutions.ts'
import { alone, Script } from './walker.ts'
import { SKETCHES } from './world.ts'

const TEAMS: Role[][] = [['fire', 'water'], ['fire', 'acid'], ['water', 'acid'], [...ROLES]]
const pick = process.argv.slice(2).filter((a) => !a.startsWith('--')), solo = process.argv.includes('--solo'), mess = process.argv.includes('--mess'), one = Number(process.argv.find((a) => a.startsWith('--seed='))?.slice(7) ?? 0), only = process.argv.find((a) => a.startsWith('--team='))?.slice(7)
let bad = 0
const orders = (t: Role[]): Role[][] => (t.length < 2 ? [t] : t.flatMap((r) => orders(t.filter((q) => q !== r)).map((o) => [r, ...o])))
/** Bấm loạn một lúc rồi mới chơi theo lời giải: còn thắng được thì không có chỗ kẹt trên đường đi đó. Ai chết thì cả đội làm lại, đúng luật. */
function scramble(id: string, file: LevelFile, only?: string): number {
  let wrong = 0
  for (const team of [TEAMS[0]!, TEAMS[3]!]) {
    if (only && String(team.length) !== only) continue
    const map = compileLevel(file, team), notes: string[] = []; let fine = 0
    for (let seed = 1; seed <= 6; seed++) {
      if (one && seed !== one) continue
      let n = seed * 7919 + team.length
      const rnd = () => (n = (n * 1103515245 + 12345) % 2147483648) / 2147483648, s = createState(map, team), keys: Partial<Record<Role, Input>> = {}
      for (let t = 0; t < 1200 || s.phase !== 'PLAYING'; t++) {
        for (const r of team) if (!keys[r] || rnd() < 1 / 35) { const d = rnd(); keys[r] = { left: d < 0.42, right: d >= 0.42 && d < 0.9, jump: rnd() < 0.45, down: rnd() < 0.15 } }
        step(map, s, keys)
      }
      const play = new Script(map, team, s)
      for (let i = 0; i < 90 || !(s.phase === 'PLAYING' || s.phase === 'LEVEL_READY'); i++) step(map, s, {})
      const from = play.where()
      let why = '', won = false
      // Đổi người nhận việc: ai đang đứng gần nút nào thì lo nút đó.
      for (const seats of [team, ...(map.escape ? [] : orders(team).slice(1))]) {
        const p = new Script(map, seats, cloneState(s))
        try { if (seats === team) p.gather(); p.patience = map.escape ? 0 : 1; SOLUTIONS[id]!(p, team.length === 3); if (p.won) { won = true; break } why ||= 'chưa thắng' } catch (e) { why ||= (e as Error).message }
      }
      // Màn có đồng hồ: đứng yên tới hết giờ thì cả đội được làm lại từ đầu.
      if (!won && map.escape) { const z = cloneState(s), n = z.resets; for (let i = 0; i < 60 * (map.escape.seconds + 5) && z.resets === n; i++) step(map, z, {}); won = z.resets > n }
      if (won) fine++; else notes.push(`\n     #${seed} từ ${from}\n        ${why}`)
    }
    if (notes.length) wrong++
    console.log(notes.length ? 'XEM ' : 'ĐẠT ', id, team.length, `${fine}/${one ? 1 : 6}`, notes.join(''))
  }
  return wrong
}
for (const [id, q] of Object.entries(SKETCHES as Record<string, Sketch>)) {
  if (pick.length && !pick.includes(id)) continue
  let file; try { file = draw(q) } catch (e) { console.log('LỖI', id, (e as Error).message); bad++; continue }
  const wrong = validateLevel(file)
  if (wrong.length) { console.log('LỖI', id, wrong.slice(0, 6).join('\n     ')); bad++; continue }
  if (mess) { bad += scramble(id, file, only); continue }
  for (const team of TEAMS) {
    if (only && team.map((r) => r[0]).join('') !== only) continue
    const map = compileLevel(file, team), s = new Script(map, team), t = Date.now(); let note = ''
    try { if (!solo) SOLUTIONS[id]!(s, team.length === 3); if (!solo && !s.won) note = 'chưa thắng: ' + s.where() } catch (e) { note = (e as Error).message }
    if (note) bad++
    const lone = solo ? team.map((r) => { const a = alone(map, team, r); if (a.exit || !a.whole) bad++; return `${r}:${a.exit ? 'MỘT MÌNH THOÁT ĐƯỢC' : a.whole ? 'không' : 'CHƯA DUYỆT HẾT'}(${a.spots})` }).join(' ') : ''
    console.log(note ? 'LỖI ' : 'ĐẠT ', id, team.map((r) => r[0]).join(''), `${(s.state.time / 60).toFixed(0)}s`, note, lone, `[${Date.now() - t}ms]`)
  }
}
process.exit(bad ? 1 : 0)
