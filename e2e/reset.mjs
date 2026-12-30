// Từng nhân vật gặp nạn trong mọi đội 2 và 3 người, trên trình duyệt: cả đội phải về trạng thái đầu và chơi tiếp được.
import { createRequire } from 'node:module'
import { execSync } from 'node:child_process'
const { chromium } = createRequire(execSync('npm root -g').toString().trim() + '/')('playwright')
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 640, height: 480 } })
const errors = []; let failed = 0
page.on('pageerror', (e) => errors.push(e.message)); await page.route('https://fonts.*/**', (r) => r.abort())
await page.goto(new URL('../apps/client/dist-single/index.html#debug', import.meta.url).href); await page.waitForFunction(() => window.scene?.state)
  await page.evaluate(() => pickLevel('training')); await page.waitForFunction(() => scene.map.id === 'training' && scene.state.signals && !Object.keys(scene.map.barriers).length && scene.state.players.length)
const check = (ok, msg) => { console.log(ok ? 'ĐẠT ' : 'LỖI ', msg); if (!ok) failed++ }
const NAME = { fire: 'Tách', water: 'Tí', acid: 'Xèo' }, KEY = { fire: 'KeyD', water: 'ArrowRight', acid: 'KeyL' }
for (const team of [['fire', 'water', 'acid'], ['fire', 'water'], ['fire', 'acid'], ['water', 'acid']]) for (const [i, victim] of team.entries()) {
  const other = team.find((r) => r !== victim)
  await page.evaluate(([team, i, victim]) => {
    scene.restart(team); window.seen = []; window.start = JSON.stringify(scene.state.players.map((p) => [p.role, p.x, p.y]))
    scene.hooks.onEvent = (e) => { if (e.type === 'phase') seen.push(e.phase) }
    // Đang chơi dở: đồng đội ở trên thang, đã nhặt vật phẩm; nạn nhân rơi ngay trên hồ khác nguyên tố.
    const s = scene.state, pool = victim === 'fire' ? 15 : 9
    s.gems.fill(true); s.time = 900; s.phase = 'PLAYING'
    s.players.forEach((p, j) => Object.assign(p, j === i ? { x: pool, y: 16, vy: 0, grounded: false } : { x: 28.5, y: 15 }))
  }, [team, i, victim])
  await page.waitForFunction(() => seen.includes('LEVEL_READY'), null, { timeout: 15000 })
  const r = await page.evaluate(() => ({ seen: seen.join(), same: JSON.stringify(scene.state.players.map((p) => [p.role, p.x, p.y])) === start, clean: scene.state.time === 0 && scene.state.gems.every((g) => !g) && scene.state.players.every((p) => !p.dead), resets: scene.state.resets, notice: document.getElementById('notice').hidden }))
  const moved = await (async () => { for (const role of [victim, other]) { const j = team.indexOf(role), x = await page.evaluate((j) => scene.state.players[j].x, j); await page.keyboard.down(KEY[role]); const ok = await page.waitForFunction(([j, x]) => scene.state.players[j].x > x + 0.2, [j, x], { timeout: 5000 }).then(() => true, () => false); await page.keyboard.up(KEY[role]); if (!ok) return false } return true })()
  check(r.seen === 'PLAYER_DIED,LEVEL_RESETTING,LEVEL_READY' && r.same && r.clean && r.resets === 1 && r.notice && moved, `Đội ${team.map((t) => NAME[t]).join(' + ')}: ${NAME[victim]} gặp nạn, cả đội về đầu và điều khiển lại được`)
}
// Chết giữa lúc puzzle đang dở ở Đền: thang máy trên cao, cửa mở, cần đã gạt, hộp đã đẩy, đồng hồ đang đếm.
await page.evaluate(() => pickLevel('temple')); await page.waitForFunction(() => scene.map.id === 'w1-l01' && scene.state.movers.lift)
for (const team of [['fire', 'water'], ['fire', 'water', 'acid']]) {
  await page.evaluate((team) => {
    scene.slots = [...team]; scene.restart(team); const s = scene.state; window.start = JSON.stringify({ ...s, tick: 0, resets: 0, seen: 0, phaseTicks: 0 })
    s.phase = 'PLAYING'; s.gems.fill(true); s.crates[0].x = 11
    for (const k in s.levers) s.levers[k] = true
    s.players.forEach((p, i) => Object.assign(p, [{ x: 12, y: 6 }, { x: 24.7, y: 18 }, { x: 18, y: 10 }][i]))
  }, team)
  await page.waitForFunction(() => scene.state.time > 60)
  const busy = await page.evaluate(() => { const s = scene.state; const n = [Object.values(s.barriers).some((v) => v > 0) || s.movers.lift.at > 0, Object.values(s.held).some((h) => h.length), Object.values(s.signals).some((g) => g.on)]; Object.assign(s.players[0], { x: 22.5, y: 5.8, grounded: false }); return n.every(Boolean) })
  await page.waitForFunction(() => scene.state.phase === 'LEVEL_READY' && scene.state.resets === 1, null, { timeout: 15000 })
  check(busy && await page.evaluate(() => JSON.stringify({ ...scene.state, tick: 0, resets: 0, seen: 0, phaseTicks: 0 }) === start), `Đền, đội ${team.length} người: chết giữa puzzle, toàn bộ trạng thái về đúng như lúc đầu`)
}
check(!errors.length, `Không có lỗi JavaScript ${errors.join('; ')}`)
await browser.close(); process.exitCode = failed ? 1 : 0
