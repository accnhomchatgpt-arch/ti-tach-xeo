// Chạy bản đóng gói trong trình duyệt thật, bấm phím thật (sự kiện bàn phím) để chơi hết sân tập.
//   npm run e2e   (cần có Playwright và đã build bản single)
import { createRequire } from 'node:module'
import { execSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
const require = createRequire(execSync('npm root -g').toString().trim() + '/')
const { chromium } = require('playwright')
const out = process.argv[2] ?? 'e2e/out'; mkdirSync(out, { recursive: true })
const url = new URL('../apps/client/dist-single/index.html#debug', import.meta.url).href
const browser = await chromium.launch()
const errors = []
let failed = 0
const check = (ok, msg) => { console.log(ok ? 'ĐẠT ' : 'LỖI ', msg); if (!ok) failed++ }
async function open(viewport, scale = 1) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: scale })
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route('https://fonts.*/**', (r) => r.abort())
  await page.goto(url); await page.waitForFunction(() => window.scene?.state)
  await page.evaluate(() => pickLevel('training')); await page.waitForFunction(() => scene.map.id === 'training' && scene.state.signals && !Object.keys(scene.map.barriers).length && scene.state.players.length)
  return page
}
const page = await open({ width: 1280, height: 860 })
const me = (r) => page.evaluate((r) => ({ ...scene.state.players.find((p) => p.role === r) }), r)

// 1. Phím thật qua Playwright: vừa chạy vừa nhảy, từng người độc lập
await page.keyboard.down('KeyD'); await page.waitForFunction(() => scene.state.players[0].vx > 5); await page.keyboard.down('KeyW')
const jumped = await page.waitForFunction(() => { const p = scene.state.players[0]; return p.vx > 5 && p.y < 15.5 }, null, { timeout: 5000 }).then(() => true, () => false)
const w = await me('water')
check(jumped, 'Lửa vừa chạy vừa nhảy khi giữ D + W'); check(w.x === 3.9 && w.y === 16, 'Nước đứng yên khi chỉ Lửa bấm phím')
await page.keyboard.up('KeyW'); await page.keyboard.up('KeyD')

// 2. Nước chạm dung nham thì chết rồi hồi sinh
await page.keyboard.down('ArrowRight'); await page.waitForFunction(() => scene.state.phase === 'PLAYER_DIED')
check(await page.isVisible('#notice'), 'Có thông báo khi một đồng đội gặp nạn'); await page.screenshot({ path: `${out}/death.png` })
await page.keyboard.up('ArrowRight'); await page.waitForFunction(() => scene.state.phase === 'LEVEL_READY')
const back = await page.evaluate(() => ({ x: scene.state.players.map((p) => p.x), t: scene.state.time, r: scene.state.resets, g: scene.state.gems.some(Boolean), cover: document.getElementById('notice').hidden }))
check(back.x.join() === '2.5,3.9,5.3' && back.t === 0 && back.r === 1 && !back.g && back.cover, 'Nước chết: cả đội về vị trí đầu, đồng hồ và vật phẩm về 0')

// 3. Chơi hết màn
await page.click('#pause-btn'); await page.click('#restart-btn')
await page.evaluate(() => {
  const K = { fire: ['KeyA', 'KeyD', 'KeyW'], water: ['ArrowLeft', 'ArrowRight', 'ArrowUp'], acid: ['KeyJ', 'KeyL', 'KeyI'] }, on = new Set(), leg = {}
  const key = (c, d) => { if (d === on.has(c)) return; d ? on.add(c) : on.delete(c); dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: c })) }
  const { map } = scene, own = { fire: 'F', water: 'W', acid: 'A' }
  const tick = () => {
    for (const p of scene.state.players) {
      const t = (x, y) => map.tiles[Math.floor(y)]?.[Math.floor(x)], exit = map.exits.find((e) => e.role === p.role)
      const l = (leg[p.role] ??= 0)
      if (l === 0 && p.y < 11.1 && p.grounded) leg[p.role] = 1
      if (l === 1 && p.y < 7.1 && p.grounded && p.x < 3) leg[p.role] = 2
      let dir, jump = false
      if (l === 0) { dir = Math.abs(p.x - 28.5) < 0.25 ? 0 : p.x < 28.5 ? 1 : -1; jump = dir === 0 }
      if (l === 1) dir = p.y < 9.1 && p.x < 2.2 ? 0 : -1
      if (l === 2) dir = Math.abs(p.x - exit.x) < 0.15 ? 0 : p.x < exit.x ? 1 : -1
      if (dir) {
        const a = p.x + dir * 0.55, front = t(a, p.y - 0.5), floor = t(a, p.y + 0.5)
        const danger = 'FWA'.includes(floor) && floor !== own[p.role], gap = l === 2 && floor === '.', wall = front === '#'
        jump = p.grounded ? danger || gap || wall || (l === 1 && p.y < 9.1 && p.x < 3.9) : p.vy < 0 && !p.climbing
        if (p.grounded && p.jumpHeld) jump = false
      }
      const [L, R, J] = K[p.role]; key(L, dir < 0); key(R, dir > 0); key(J, jump)
    }
  }
  // Phản xạ theo từng nhịp vật lý, không theo khung hình, để kết quả không phụ thuộc tốc độ máy chạy thử.
  const { hooks } = scene, read = hooks.readInput; let last = -1
  hooks.readInput = (role) => { if (scene.state.tick !== last) { last = scene.state.tick; tick() } return read(role) }
  window.stopBot = () => { hooks.readInput = read }
})
await page.waitForTimeout(2300); await page.screenshot({ path: `${out}/play.png` })
const won = await page.waitForFunction(() => scene.state.phase === 'LEVEL_COMPLETE', null, { timeout: 45000 }).then(() => true, () => false)
const s = await page.evaluate(() => { stopBot(); return scene.state })
check(won && s.resets === 0 && s.gems.every(Boolean), `Cả ba tới cửa thoát, ${(s.time / 60).toFixed(1)} giây, làm lại ${s.resets} lần, vật phẩm ${s.gems.filter(Boolean).length}/9`)
if (!won) console.log(s.players.map((p) => `${p.role} ${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' | '))
await page.waitForTimeout(700); await page.screenshot({ path: `${out}/victory.png` })
if (won) { await page.waitForSelector('#win:not([hidden])'); await page.screenshot({ path: `${out}/result.png` }); await page.click('#win-btn') }

// 4. Hai nhân vật, bảng hoạt ảnh, cửa sổ hẹp
await page.click('.card[data-role=acid]'); check(await page.evaluate(() => scene.state.players.length) === 2, 'Bớt được một nhân vật để thử chế độ hai người')
await page.click('#pause-btn'); await page.click('#gallery-btn'); await page.waitForTimeout(400); await page.screenshot({ path: `${out}/gallery.png` })
await page.click('#gallery-close')
const fps = await page.evaluate(() => new Promise((r) => { let n = 0; const t = performance.now(), f = () => (++n, performance.now() - t > 1500 ? r(n / 1.5) : requestAnimationFrame(f)); f() }))
console.log(`      Tốc độ khung hình ở đây: ${fps.toFixed(0)}/giây (máy chủ không có card đồ họa, không đại diện cho máy thật)`)
const small = await open({ width: 390, height: 780 }); await small.waitForTimeout(300); await small.screenshot({ path: `${out}/narrow.png` })
check(await small.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Không tràn ngang trên màn hình 390 px')
check(!errors.length, `Không có lỗi JavaScript ${errors.join('; ')}`)
await browser.close(); process.exitCode = failed ? 1 : 0
