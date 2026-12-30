// Camera và bản đồ trên màn cỡ điện thoại, máy tính bảng, máy tính: mọi màn lớn đều thấy nhân vật, camera đi mượt trong phạm vi bản đồ;
// bản đồ nhỏ không đè lên nút điều khiển; bản đồ lớn phóng to thu nhỏ được, game vẫn chạy và vẫn điều khiển được.
import { createRequire } from 'node:module'
import { execSync } from 'node:child_process'
import { SKETCHES } from '../packages/levels/world.ts'
const { chromium } = createRequire(execSync('npm root -g').toString().trim() + '/')('playwright')
let failed = 0; const check = (ok, msg) => { console.log(ok ? 'ĐẠT ' : 'LỖI ', msg); if (!ok) failed++ }
const browser = await chromium.launch(), errors = [], all = Object.keys(SKETCHES), big = all.filter((id) => SKETCHES[id].shared), small = all.filter((id) => !SKETCHES[id].shared)
const url = new URL('../apps/client/dist-single/index.html#debug', import.meta.url).href
await Promise.all([[800, 360, true], [1024, 768, true], [1280, 720, false]].map(async ([w, h, touch]) => {
  const size = `${w}×${h}`, page = await (await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch })).newPage(); page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(url); await page.waitForFunction(() => window.scene?.state && !document.getElementById('loading'))
  let odd = []; for (const id of small) { await page.evaluate((i) => pickLevel(i), id); if (!(await page.locator('#map-btn').isHidden()) || await page.evaluate(() => scene.large)) odd.push(id) }
  check(!odd.length, `${size}: ${small.length} màn nhỏ vừa trọn khung hình, không cần nút Bản đồ ${odd}`)
  odd = []; const bad = (id, why) => odd.push(`${id} ${why}`)
  for (const id of big) {
    await page.evaluate((i) => pickLevel(i), id); await page.waitForTimeout(60)
    const s = await page.evaluate(async () => {
      const see = () => { const r = scene.cameras.main.worldView, q = scene.spots()[0], W = scene.map.tiles[0].length * 40, H = scene.map.tiles.length * 40; return { in: q.x * 40 > r.x && q.x * 40 < r.right && q.y * 40 <= r.bottom + 1 && q.y * 40 > r.y, edge: r.x > -2 && r.y > -2 && r.right < W + 2 && r.bottom < H + 2, x: r.x, y: r.y, n: scene.state.resets, px: q.x } }
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyD', key: 'd' })); const log = []
      for (let i = 0; i < 24; i++) { await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0))); log.push({ ...see(), t: performance.now() }) }
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyD', key: 'd' }))
      // Camera không bao giờ nhảy cóc: mỗi khung đi không quá nhanh so với thời gian trôi qua.
      let jump = 0; for (let i = 1; i < log.length; i++) jump = Math.max(jump, Math.hypot(log[i].x - log[i - 1].x, log[i].y - log[i - 1].y) / Math.max(17, log[i].t - log[i - 1].t))
      const hit = (a, b) => a && b && a.width && b.width && a.x < b.right && b.x < a.right && a.y < b.bottom && b.y < a.bottom, box = (q) => document.querySelector(q)?.getBoundingClientRect()
      return { ok: log.every((v) => v.in), edge: log.every((v) => v.edge), jump, moved: log.at(-1).px - log[0].px, over: ['#btn-left', '#btn-right', '#btn-jump', '#btn-down', '#timer'].filter((q) => hit(box('#mini'), box(q))), mini: !!box('#mini').width }
    })
    if (!s.ok) bad(id, 'nhân vật ra ngoài khung'); if (!s.edge) bad(id, 'camera ra ngoài bản đồ'); if (s.jump > 1.2) bad(id, `camera giật ${s.jump.toFixed(2)}`); if (!s.mini) bad(id, 'thiếu bản đồ nhỏ'); if (s.over.length) bad(id, `bản đồ nhỏ đè ${s.over}`)
    await page.click('#map-btn'); const at = () => page.evaluate(() => ({ t: scene.state.tick, x: scene.state.players[0].x, open: !document.querySelector('#bigmap').hidden, paused: scene.paused, mini: !document.querySelector('#mini').hidden }))
    const a = await at(); await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyA', key: 'a' }))); await page.waitForTimeout(120); await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyA', key: 'a' })))
    const b = await at(); if (!(a.open && !a.mini && !b.paused && b.t > a.t)) bad(id, `bản đồ lớn sai ${JSON.stringify([a, b])}`)
    await page.click('#map-close'); if ((await at()).open) bad(id, 'không đóng được bản đồ')
  }
  check(!odd.length, `${size}: ${big.length} màn lớn: camera bám nhân vật, không giật, không ra ngoài bản đồ; bản đồ nhỏ không đè nút; bản đồ lớn mở đóng được mà game vẫn chạy ${odd.slice(0, 6).join(' | ')}`)
  // Phóng to, thu nhỏ, kéo, ẩn bản đồ nhỏ, phím tắt; và bấm nút điều khiển khi bản đồ đang mở.
  await page.evaluate(() => pickLevel('rooftops')); await page.waitForTimeout(200)
  const shot = () => page.evaluate(() => document.querySelector('#bigmap canvas').toDataURL()); await page.click('#map-btn'); await page.waitForTimeout(150); const whole = await shot(); check(await page.locator('#map-out').isDisabled(), `${size}: mở bản đồ là thấy trọn màn`)
  await page.click('#map-in'); await page.waitForTimeout(150); const close = await shot(); await page.click('#map-in'); await page.click('#map-in'); check(close !== whole && await page.locator('#map-in').isDisabled(), `${size}: phóng to từng nấc tới mức lớn nhất`)
  const b = await page.locator('#bigmap canvas').boundingBox(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); const still = await shot(); await page.mouse.down(); await page.mouse.move(b.x + b.width / 2 + 90, b.y + b.height / 2 + 30, { steps: 4 }); await page.mouse.up(); await page.waitForTimeout(150); check((await shot()) !== still, `${size}: kéo được bản đồ`)
  if (touch) {
    const r = await page.locator('#btn-right').boundingBox(), cdp = await page.context().newCDPSession(page), x = await page.evaluate(() => scene.state.players[0].x)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: r.x + r.width / 2, y: r.y + r.height / 2 }] }); await page.waitForTimeout(400); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    check(await page.evaluate(() => scene.state.players[0].x) > x + 0.5, `${size}: bản đồ đang mở vẫn điều khiển được bằng nút cảm ứng`)
  }
  await page.click('#map-mini'); await page.click('#map-close'); check(await page.locator('#mini').isHidden(), `${size}: ẩn được bản đồ nhỏ`); await page.keyboard.press('n'); check(await page.locator('#mini').isVisible(), `${size}: phím N hiện lại bản đồ nhỏ`)
  await page.keyboard.press('m'); check(await page.locator('#bigmap').isVisible(), `${size}: phím M mở bản đồ lớn`); await page.keyboard.press('m'); await page.click('#mini'); check(await page.locator('#bigmap').isVisible(), `${size}: chạm bản đồ nhỏ cũng mở bản đồ lớn`)
}))
check(!errors.length, `Không có lỗi JavaScript ${errors.join('; ')}`); await browser.close(); process.exit(failed ? 1 : 0)
