// Nút Bản đồ trên màn cỡ điện thoại: chỉ có ở các màn 30 đến 44, thu trọn bản đồ, game vẫn chạy và vẫn điều khiển được, bấm lại thì về như cũ.
import { createRequire } from 'node:module'
import { execSync } from 'node:child_process'
const { chromium } = createRequire(execSync('npm root -g').toString().trim() + '/')('playwright')
let failed = 0; const check = (ok, msg) => { console.log(ok ? 'ĐẠT ' : 'LỖI ', msg); if (!ok) failed++ }
const browser = await chromium.launch(), errors = []
for (const [w, h] of [[800, 360], [667, 375], [1024, 768]]) {
  const page = await (await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true })).newPage(); page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(new URL('../apps/client/dist-single/index.html#debug', import.meta.url).href); await page.waitForFunction(() => window.scene?.state && !document.getElementById('loading'))
  for (const id of ['training', 'temple', 'gorge', 'smoke', 'thrones']) { await page.evaluate((i) => pickLevel(i), id); check(await page.locator('#map-btn').isHidden(), `${w}×${h} ${id}: không có nút Bản đồ`) }
  for (const id of ['shrine', 'chains', 'prism', 'fortress', 'bonds', 'station', 'skygarden', 'lumen', 'codex', 'mine', 'dam', 'clock', 'counterweight', 'mirrors', 'volcano']) {
    await page.evaluate((i) => pickLevel(i), id); await page.waitForTimeout(100)
    const seen = await page.evaluate(() => { const r = scene.cameras.main.worldView, q = scene.state.players[0]; return q.x * 40 > r.x && q.x * 40 < r.right && q.y * 40 <= r.bottom && q.y * 40 > r.y })
    check(seen, `${w}×${h} ${id}: vào màn là thấy ngay nhân vật`)
    const zoom = () => page.evaluate(() => scene.scale.width / scene.cameras.main.zoom), before = await zoom()
    await page.tap('#map-btn'); await page.waitForTimeout(200)
    const v = await page.evaluate(() => { const c = scene.cameras.main, s = scene.map.tiles, W = s[0].length * 40, H = s.length * 40, r = c.worldView; return { whole: r.x <= 1 && r.y <= 1 && r.right >= W - 1 && r.bottom >= H - 1, time: scene.state.tick, x: scene.state.players[0].x, paused: scene.paused } })
    const b = await page.locator('#btn-right').boundingBox(), cdp = await page.context().newCDPSession(page)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: b.x + b.width / 2, y: b.y + b.height / 2 }] }); await page.waitForTimeout(300); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    const n = await page.evaluate(() => ({ time: scene.state.tick, x: scene.state.players[0].x }))
    await page.tap('#map-btn'); await page.waitForTimeout(200)
    check(v.whole && !v.paused && n.time > v.time && n.x > v.x + 0.5 && Math.abs(await zoom() - before) < 4, `${w}×${h} ${id}: thấy trọn bản đồ, vẫn chạy và điều khiển được, đóng lại đúng như cũ`)
  }
}
{ // Thư Viện Mật Mã: bảng mật mã chỉ người đứng trong phòng thấy, không lọt qua nút Bản đồ hay ô nhìn đồng đội.
  const page = await (await browser.newContext({ viewport: { width: 800, height: 360 }, hasTouch: true, isMobile: true })).newPage(); page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(new URL('../apps/client/dist-single/index.html#debug', import.meta.url).href); await page.waitForFunction(() => window.scene?.state && !document.getElementById('loading')); await page.evaluate(() => pickLevel('codex')); await page.waitForTimeout(300)
  const shown = () => page.evaluate(() => scene.machines.secrets.filter((q) => q.visible).length)
  const dark = await shown()
  await page.evaluate(() => { scene.state.phase = 'PLAYING'; const at = (p, id) => { const q = scene.map.sensors[id]; Object.assign(p, { x: q.x, y: q.y, vx: 0, vy: 0, grounded: true }) }, [a, b] = scene.state.players; at(a, 'lampW'); if (scene.state.players.length > 2) at(b, 'switch') }); await page.waitForTimeout(500)
  const lit = await shown(), leak = await page.evaluate(() => [...scene.lens.values()].some((c) => scene.machines.secrets.some((q) => !(q.cameraFilter & c.id))))
  await page.tap('#map-btn'); await page.waitForTimeout(300); const wide = await shown(); await page.tap('#map-btn'); await page.waitForTimeout(300)
  check(dark === 0 && lit === 2 && !leak && wide === 0 && await shown() === 2, `codex: bảng mật mã hiện khi có người giữ đèn, giấu ở nút Bản đồ và ô nhìn đồng đội (${[dark, lit, leak, wide]})`)
}
check(!errors.length, `Không có lỗi JavaScript ${errors.join('; ')}`); await browser.close(); process.exit(failed ? 1 : 0)
