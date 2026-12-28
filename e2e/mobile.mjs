// Kiểm thử cảm ứng đa điểm và bố cục trong Chromium giả lập điện thoại. Sự kiện chạm được gửi qua DevTools, đi đúng đường của ngón tay thật.
import { createRequire } from 'node:module'
import { execSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
const { chromium } = createRequire(execSync('npm root -g').toString().trim() + '/')('playwright')
const out = process.argv[2] ?? 'e2e/out'; mkdirSync(out, { recursive: true })
const url = new URL('../apps/client/dist-single/index.html#debug', import.meta.url).href
const browser = await chromium.launch()
const errors = []; let failed = 0
const check = (ok, msg) => { console.log(ok ? 'ĐẠT ' : 'LỖI ', msg); if (!ok) failed++ }
async function phone(w, h, insets, dpr = 1) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: dpr })
  const page = await ctx.newPage(), cdp = await ctx.newCDPSession(page)
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route('https://fonts.*/**', (r) => r.abort())
  await page.addInitScript(() => { window.audioCount = 0; const A = AudioContext; window.AudioContext = class extends A { constructor() { super(); window.audioCount++ } } })
  if (insets) await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets })
  await page.goto(url); await page.waitForFunction(() => window.scene?.state)
  await page.evaluate(() => pickLevel('training')); await page.waitForFunction(() => scene.map.id === 'training' && scene.state.signals && !Object.keys(scene.map.barriers).length && scene.state.players.length)
  const f = new Map()
  const send = (type) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...f].map(([id, [x, y]]) => ({ id, x, y })) })
  const finger = {
    down: (id, x, y) => (f.set(id, [x, y]), send('touchStart')), move: (id, x, y) => (f.set(id, [x, y]), send('touchMove')),
    up: (id) => { const [x, y] = f.get(id); f.delete(id); return cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ id, x, y }] }) } /* danh sách gửi kèm là ngón vừa nhấc */, cancel: () => (f.clear(), send('touchCancel')),
  }
  const at = async (sel) => { const b = await page.locator(sel).boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2] }
  return { ctx, page, finger, at }
}
const S = (page, fn) => page.evaluate(fn)

// ---------- 1. Thao tác ----------
{
  const { ctx, page, finger, at } = await phone(844, 390, { left: 47, right: 47, bottom: 21, top: 0 })
  check(await S(page, () => audioCount) === 0, 'Chưa chạm thì chưa tạo âm thanh')
  await S(page, () => {
    window.log = { jumps: 0, ticks: [] }
    const h = scene.hooks, ev = h.onEvent, rd = h.readInput
    h.onEvent = (e) => { if (e.type === 'jump' && e.role === 'fire') log.jumps++; ev(e) }
    h.readInput = (r) => { const i = rd(r); if (r === 'fire') log.ticks.push({ ...i, vx: scene.state.players[0].vx }); return i }
  })
  const [L, R, J] = [await at('#btn-left'), await at('#btn-right'), await at('#btn-jump')]
  await page.screenshot({ path: `${out}/m-idle.png` })
  await finger.down(1, ...R); await page.waitForFunction(() => scene.state.players[0].vx > 5)
  await S(page, () => { log.ticks.length = 0 })
  for (let n = 0; n < 5; n++) {
    if (n === 2) await finger.move(1, ...L) // trượt ngón cái sang nút trái, không nhấc tay
    await finger.down(2, ...J); await page.waitForFunction((n) => log.jumps > n, n, { timeout: 4000 }).catch(() => {})
    if (n === 1) await page.screenshot({ path: `${out}/m-two-fingers.png` })
    await finger.up(2); await page.waitForFunction(() => scene.state.players[0].grounded)
  }
  const a = await S(page, () => ({ jumps: log.jumps, gap: log.ticks.filter((t) => !t.left && !t.right).length, both: log.ticks.filter((t) => t.jump && (t.left || t.right)).length, n: log.ticks.length, phase: scene.state.phase }))
  check(a.jumps === 5 && a.gap === 0 && a.both > 0 && a.phase === 'PLAYING', `Giữ hướng bằng ngón 1, nhảy ${a.jumps} lần bằng ngón 2: hướng không ngắt nhịp nào trong ${a.n} nhịp`)
  await finger.move(1, 420, 60); await page.waitForTimeout(150)
  check(await S(page, () => controls.read('fire').right), 'Ngón tay trượt ra tận giữa khung chơi vẫn giữ lệnh chạy')
  await finger.up(1); check(!(await S(page, () => controls.read('fire').right)), 'Nhấc tay là dừng')
  await S(page, () => { log.jumps = 0 }); await page.waitForFunction(() => scene.state.players[0].grounded)
  await finger.down(3, ...J); await finger.up(3); await page.waitForTimeout(250); check(await S(page, () => log.jumps) === 1, 'Chạm nhảy thật nhanh vẫn nhận')
  check(await S(page, () => audioCount) === 1, 'Âm thanh chỉ được tạo sau lần chạm đầu tiên')

  await finger.down(1, ...R); await finger.cancel(); check(!(await S(page, () => controls.read('fire').right)), 'Hệ điều hành ngắt cảm ứng thì nhả nút')
  await finger.down(1, ...R); await S(page, () => dispatchEvent(new Event('blur'))); check(!(await S(page, () => controls.read('fire').right)), 'Mất focus thì nhả nút'); await finger.up(1)

  // Kéo, chụm hai ngón và chạm đúp trên khung chơi
  await finger.down(1, 420, 300); for (let y = 280; y > 60; y -= 40) await finger.move(1, 420, y); await finger.up(1)
  await finger.down(1, 380, 200); await finger.down(2, 460, 200); await finger.move(1, 250, 200); await finger.move(2, 600, 200); await finger.up(1); await finger.up(2)
  for (let i = 0; i < 4; i++) { await finger.down(1, ...J); await finger.up(1) }
  const v = await S(page, () => [scrollX, scrollY, visualViewport.scale, document.documentElement.scrollHeight <= innerHeight, document.documentElement.scrollWidth <= innerWidth])
  check(v.join() === '0,0,1,true,true', 'Kéo, chụm, chạm đúp: trang không cuộn, không phóng to')

  // Đổi nhân vật rồi cho Nước chạy vào dung nham, giữ nguyên ngón tay suốt lúc reset
  await S(page, () => scene.restart(scene.roles)); await page.tap('.chip[data-role=water]')
  await finger.down(1, ...R); await page.waitForFunction(() => scene.state.phase === 'PLAYER_DIED', null, { timeout: 8000 })
  check(await S(page, () => scene.state.players[1].dead && scene.state.players[0].x === 2.5), 'Chạm vào ô nhân vật để đổi người điều khiển'); await page.waitForTimeout(250); await page.screenshot({ path: `${out}/m-notice.png` })
  await page.waitForFunction(() => scene.state.phase === 'LEVEL_RESETTING', null, { timeout: 8000 })
  check(await S(page, () => scene.state.players.map((p) => p.x).join() === '2.5,3.9,5.3' && scene.state.resets === 1), 'Reset cả đội khi chơi bằng cảm ứng'); await finger.up(1)
  await page.waitForFunction(() => scene.state.phase === 'LEVEL_READY', null, { timeout: 8000 }); await finger.down(1, ...L)
  await page.waitForFunction(() => scene.state.players[1].x < 3.7, null, { timeout: 4000 }); check(true, 'Sau reset điều khiển lại được ngay'); await finger.up(1)

  // Nút xuống chỉ hiện ở miệng thang và hoạt động
  check(!(await page.isVisible('#btn-down')), 'Nút xuống ẩn khi không ở thang')
  await S(page, () => Object.assign(scene.state.players[1], { x: 28.5, y: 11, vx: 0 })); await page.waitForSelector('#btn-down', { state: 'visible' })
  await page.screenshot({ path: `${out}/m-down.png` }); await finger.down(1, ...(await at('#btn-down'))); await page.waitForFunction(() => scene.state.players[1].y > 13, null, { timeout: 5000 }); await finger.up(1); check(true, 'Nút xuống đưa nhân vật xuống thang')

  // Tạm dừng, cài đặt, chuyển ứng dụng
  await page.tap('#pause-btn'); const t0 = await S(page, () => scene.state.tick); await page.waitForTimeout(300)
  check(await S(page, () => scene.state.tick) === t0, 'Tạm dừng thì game đứng yên'); await page.screenshot({ path: `${out}/m-menu.png` })
  const small = await S(page, () => [...document.querySelectorAll('#menu button, header button, #chips button')].filter((b) => b.offsetParent).map((b) => b.getBoundingClientRect()).filter((r) => r.height < 44 || r.width < 44).length)
  const font = await S(page, () => Math.min(...[...document.querySelectorAll('#menu *, header *')].filter((e) => e.offsetParent && e.children.length === 0 && e.textContent.trim()).map((e) => parseFloat(getComputedStyle(e).fontSize))))
  check(small === 0 && font >= 16, `Mọi nút menu từ 44 px, chữ nhỏ nhất ${font} px`)
  await page.tap('#set-btn'); await page.screenshot({ path: `${out}/m-settings.png` })
  const tiny = await S(page, () => [...document.querySelectorAll('#settings button')].filter((b) => b.offsetParent).map((b) => b.getBoundingClientRect()).filter((r) => r.height < 44 || r.width < 44 || r.right > innerWidth).length)
  check(tiny === 0 && await S(page, () => scene.paused), 'Bảng cài đặt: mọi nút từ 44 px, không tràn, game vẫn dừng')
  await page.tap('text=Phóng to'); await page.tap('#set-close'); check(await page.isVisible('#menu'), 'Đóng cài đặt thì về menu'); await page.tap('#resume-btn'); await page.waitForTimeout(500); await page.screenshot({ path: `${out}/m-follow.png` })
  await S(page, () => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')) })
  check(await S(page, () => scene.paused) && await page.isVisible('#menu'), 'Chuyển sang ứng dụng khác thì tự tạm dừng')
  await page.reload(); await page.waitForFunction(() => window.scene?.state); check(await S(page, () => scene.view) === 'follow', 'Cài đặt được nhớ sau khi tải lại'); await ctx.close()
}

// ---------- 2. Nhiều cỡ máy ----------
for (const [name, w, h, insets] of [['iPhone SE', 667, 375], ['iPhone 15 Pro Max', 932, 430, { left: 59, right: 59, bottom: 21, top: 0 }], ['Android 20:9', 800, 360], ['Chrome còn thanh địa chỉ', 800, 304], ['iPad', 1024, 768]]) {
  const { ctx, page } = await phone(w, h, insets); await page.waitForTimeout(150)
  const r = await S(page, () => {
    const v = scene.cameras.main.worldView, m = scene.map, T = 40, b = (id) => document.getElementById(id).getBoundingClientRect(), s = b('stage')
    const pts = [[0, 0], [m.tiles[0].length, m.tiles.length], ...m.gems.map((g) => [g.x, g.y]), ...m.exits.map((e) => [e.x, e.y - 2.2]), ...scene.state.players.map((p) => [p.x, p.y - 2])]
    const cover = ['btn-left', 'btn-right', 'btn-jump', 'bar', 'chips'].filter((id) => { const p = b(id); return p.left < s.right && s.left < p.right && p.top < s.bottom - 0.5 && s.top < p.bottom - 0.5 })
    return { all: pts.every(([x, y]) => x * T >= v.x - 1 && x * T <= v.right + 1 && y * T >= v.y - 1 && y * T <= v.bottom + 1), cover, tile: s.width / m.tiles[0].length, scroll: document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight }
  })
  check(r.all && !r.cover.length && !r.scroll, `${name} ${w}×${h}: thấy trọn màn, không nút nào che, không cuộn (${r.tile.toFixed(1)} px mỗi ô) ${r.cover}`)
  await page.screenshot({ path: `${out}/m-${w}x${h}.png` }); await ctx.close()
}
{
  // Màn hình rất thấp: bảng tạm dừng dài hơn màn hình thì phải vuốt được tới mục cuối
  const { ctx, page, finger } = await phone(800, 304); await page.tap('#pause-btn')
  await finger.down(1, 400, 250); for (let y = 230; y >= 50; y -= 20) await finger.move(1, 400, y); await finger.up(1); await page.waitForTimeout(400)
  const r = await S(page, () => { const m = document.getElementById('menu'), last = [...document.querySelectorAll('#options button')].at(-1).getBoundingClientRect(); return { top: m.scrollTop, fits: m.scrollHeight <= m.clientHeight, seen: last.bottom <= innerHeight } })
  check(r.seen && (r.fits || r.top > 0), `Bảng tạm dừng vuốt được tới mục cuối trên màn hình cao 304 px (đã cuộn ${Math.round(r.top)} px)`); await ctx.close()
}
{
  const { ctx, page } = await phone(390, 844); await page.waitForTimeout(150)
  check(await page.isVisible('#rotate') && await S(page, () => scene.paused), 'Màn hình dọc: hiện hướng dẫn xoay và tạm dừng'); await page.screenshot({ path: `${out}/m-portrait.png` })
  await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(400)
  check(!(await page.isVisible('#rotate')) && !(await S(page, () => scene.paused)), 'Xoay ngang thì vào chơi luôn'); await ctx.close()
}
check(!errors.length, `Không có lỗi JavaScript ${errors.join('; ')}`)
await browser.close(); process.exitCode = failed ? 1 : 0
