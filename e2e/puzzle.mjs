// Giải trọn Đền và Phòng thử puzzle trong trình duyệt. Lời giải mẫu chạy trước bằng game-core để ghi lại từng lần bấm phím,
// rồi phát lại đúng các phím đó vào trang. Trang phải tự ra cùng kết quả: đây cũng là phép thử tính nhất quán cho multiplayer sau này.
import { createRequire } from 'node:module'
import { execSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { compileLevel } from '../packages/game-core/src/index.ts'
import { labSolution, play, templeSolution } from '../packages/levels/bot.ts'
import { levels } from '../packages/levels/index.ts'
const { chromium } = createRequire(execSync('npm root -g').toString().trim() + '/')('playwright')
const out = process.argv[2] ?? 'e2e/out'; mkdirSync(out, { recursive: true })
const browser = await chromium.launch(), errors = []; let failed = 0
const check = (ok, msg) => { console.log(ok ? 'ĐẠT ' : 'LỖI ', msg); if (!ok) failed++ }
const NAME = { fire: 'Tách', water: 'Tí', acid: 'Xèo' }

async function solve(id, team, phone, shots = {}) {
  const run = play(compileLevel(levels[id], team), team, (id === 'temple' ? templeSolution : labSolution)(team)), label = `${levels[id].name}, ${team.map((r) => NAME[r]).join(' + ')}`
  if (run.stuck) return check(false, `${label}: ${run.stuck}`)
  const ctx = await browser.newContext(phone ? { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 820 } }), page = await ctx.newPage()
  page.on('pageerror', (e) => errors.push(e.message)); await page.route('https://fonts.*/**', (r) => r.abort())
  await page.goto(new URL('../apps/client/dist-single/index.html#debug', import.meta.url).href); await page.waitForFunction(() => window.scene?.state)
  if (id !== 'temple') { await page.evaluate((id) => pickLevel(id), id); await page.waitForFunction((id) => scene.map.id === id && scene.state.barriers.elements !== undefined, id) }
  await page.evaluate(({ inputs, team }) => {
    const K = { fire: ['KeyA', 'KeyD', 'KeyW', 'KeyS'], water: ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'], acid: ['KeyJ', 'KeyL', 'KeyI', 'KeyK'] }, on = new Set()
    const key = (c, d) => { if (d === on.has(c)) return; d ? on.add(c) : on.delete(c); dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: c })) }
    scene.slots = [...team]; scene.restart(team)
    const { hooks } = scene, read = hooks.readInput; let last = -1
    hooks.readInput = (role) => {
      const n = scene.state.tick - 1
      if (n !== last) { last = n; for (const r of team) { const i = inputs[n]?.[r]; ['left', 'right', 'jump', 'down'].forEach((k, j) => key(K[r][j], !!i?.[k])) } }
      return read(role)
    }
  }, { inputs: run.inputs, team })
  for (const [name, tick] of Object.entries(shots)) { await page.waitForFunction((t) => scene.state.tick >= t, tick < 0 ? run.marks.at(tick) : tick, { timeout: 60000 }); await page.screenshot({ path: `${out}/${name}.png` }) }
  const won = await page.waitForFunction(() => scene.state.phase === 'LEVEL_COMPLETE', null, { timeout: 60000 }).then(() => true, () => false)
  const got = await page.evaluate(() => JSON.stringify({ ...scene.state, tick: 0, phaseTicks: 0, players: scene.state.players.map((p) => [p.role, p.x, p.y]) }))
  const want = JSON.stringify({ ...run.state, tick: 0, phaseTicks: 0, players: run.state.players.map((p) => [p.role, p.x, p.y]) })
  check(won && got === want, `${label}: xong sau ${(run.state.time / 60).toFixed(1)} giây, trạng thái cuối trùng khít với bản chạy riêng`)
  if (!won) await page.screenshot({ path: `${out}/stuck-${id}.png` })
  await ctx.close()
}
await Promise.all([
  solve('temple', ['fire', 'water'], false, { 'p-temple2-bridge': 480, 'p-temple2-lift': 900, 'p-temple2-end': 1520 }),
  solve('temple', ['acid', 'water', 'fire'], true, { 'p-temple3-start': 30, 'p-temple3-lift': 720, 'p-temple3-end': 1370 }),
  solve('lab', ['fire', 'water', 'acid'], true, { 'p-lab-ferry': 930, 'p-lab-escape': 1230 }),
])
check(!errors.length, `Không có lỗi JavaScript ${errors.join('; ')}`)
await browser.close(); process.exitCode = failed ? 1 : 0
