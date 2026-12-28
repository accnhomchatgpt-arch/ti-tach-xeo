// Chơi lâu và máy yếu: chết 60 lần, đổi màn 12 lần, vào ra phòng 8 lần thì bộ nhớ có phình không; CPU chậm 6 lần thì có kịp không.
import { browser, check, errors, person, result, serve } from './table.mjs'
const server = await serve(), phone = { width: 844, height: 390 }
async function memory() {
  const a = await person(server.port, 'An', phone); await a.open(); const p = a.page, cdp = await a.ctx.newCDPSession(p); await cdp.send('HeapProfiler.enable')
  const look = async () => { await cdp.send('HeapProfiler.collectGarbage'); await p.waitForTimeout(100); await cdp.send('HeapProfiler.collectGarbage'); const { nodes, jsEventListeners } = await cdp.send('Memory.getDOMCounters'), { usedSize } = await cdp.send('Runtime.getHeapUsage'); return { mb: usedSize / 1048576, nodes, jsEventListeners, objects: await p.evaluate(() => scene.children.length), textures: await p.evaluate(() => Object.keys(scene.textures.list).length) } }
  const round = async (n) => { for (let i = 0; i < n; i++) {
    await p.evaluate(() => { const s = scene.state; s.phase = 'PLAYING'; Object.assign(s.players[0], { x: 3, y: 60 }) }); await p.waitForFunction((k) => scene.state.resets >= k && scene.state.phase !== 'PLAYER_DIED', (await p.evaluate(() => scene.state.resets)) + 1).catch(() => {})
  } }
  const maps = async (n) => { for (let i = 0; i < n; i++) { await p.click('#pause-btn'); const all = await p.$$eval('#options select option', (o) => o.map((q) => q.value)); await p.selectOption('#options select', all[(i * 2 + 1) % all.length]); await p.click('#resume-btn') } }
  const rooms = async (n) => { for (let i = 0; i < n; i++) { await p.click('#create-btn'); await p.waitForFunction(() => online.room); await p.click('#leave-btn'); await p.waitForFunction(() => !online.room) } }
  await rooms(2); await p.click('#solo-btn'); await maps(23); await round(3); const same = () => p.evaluate(() => scene.map.id), back = async () => { await p.click('#pause-btn'); await p.selectOption('#options select', 'temple'); await p.click('#resume-btn'); await p.waitForTimeout(500) }; await back(); const at = await same(), one = await look()
  await maps(46); await round(15); await p.click('#pause-btn'); await p.click('#home-btn'); await rooms(8); await p.click('#solo-btn'); await back(); const two = await look(); check(at === await same(), 'Hai lần đo ở cùng một màn')
  check(two.mb - one.mb < 3 && two.nodes - one.nodes < 300 && two.jsEventListeners - one.jsEventListeners < 40 && two.objects <= one.objects + 10 && two.textures <= one.textures + 2,
    `Chơi lâu không phình bộ nhớ: ${one.mb.toFixed(1)} → ${two.mb.toFixed(1)} MB, phần tử trang ${one.nodes} → ${two.nodes}, bộ nghe ${one.jsEventListeners} → ${two.jsEventListeners}, vật thể ${one.objects} → ${two.objects}, ảnh ${one.textures} → ${two.textures}`)
  check(server.hub.rooms.size === 0, 'Rời phòng thì server xóa phòng'); a.wire.close()
}
async function slow() {
  const a = await person(server.port, 'Máy yếu', phone), p = a.page, cdp = await a.ctx.newCDPSession(p)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 }); const t = Date.now(); await a.open(); const load = Date.now() - t
  await p.evaluate(() => { window.cost = []; const up = scene.sys.sceneUpdate; scene.sys.sceneUpdate = function (...x) { const t = performance.now(); up.apply(this, x); cost.push(performance.now() - t) }; window.long = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) long = Math.max(long, e.duration) }).observe({ entryTypes: ['longtask'] }) })
  await p.click('#solo-btn'); await p.waitForFunction(() => sound.status.song, null, { timeout: 30000 }); await p.keyboard.down('KeyD'); await p.waitForTimeout(1500); await p.keyboard.up('KeyD'); await p.waitForTimeout(4000)
  const c = await p.evaluate(() => cost.sort((x, y) => x - y)), q = (k) => c[Math.floor(c.length * k)]
  check(q(0.95) < 12, `CPU chậm 6 lần: trang sẵn sàng sau ${(load / 1000).toFixed(1)} giây, tính toán mỗi khung hình thường ${q(0.5).toFixed(1)} ms, 95% dưới ${q(0.95).toFixed(1)} ms (còn thời gian vẽ thì chỉ máy thật mới đo được)`); a.wire.close()
}
async function safety() {
  // Mạng 3G chậm, tên có mã độc, và đầu mục bảo vệ của trang không chặn nhầm game.
  const a = await person(server.port, 'An', phone), b = await person(server.port, 'Bình', phone), bad = []
  for (const x of [a, b]) x.page.on('console', (m) => { if (/Content Security Policy|Refused/i.test(m.text())) bad.push(m.text()) })
  const cdp = await a.ctx.newCDPSession(a.page); await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 200, downloadThroughput: 1.5e6 / 8, uploadThroughput: 5e5 / 8 })
  const t = Date.now(); await a.open(); check(Date.now() - t < 6000, `Mạng 1,5 Mb/giây: mở trang lần đầu mất ${((Date.now() - t) / 1000).toFixed(1)} giây`)
  const evil = '<img src=x onerror=alert(1)>'; await a.page.fill('#name', evil).catch(() => {}); await a.page.click('#create-btn'); await a.wait(() => online.room); await b.open(`?room=${(await a.room()).code}`); if (await b.page.isVisible('#join-btn')) await b.page.click('#join-btn'); await b.wait(() => online.room?.players.length === 2)
  check(await b.page.evaluate(() => !document.querySelector('#lobby img[src="x"]') && document.querySelector('#lobby').textContent.includes('<img')), 'Tên chứa mã HTML chỉ hiện thành chữ')
  check(!bad.length, `Quy tắc bảo vệ trang không chặn nhầm gì của game ${bad.join('; ').slice(0, 300)}`); a.wire.close(); b.wire.close()
}
for (const [n, f] of Object.entries({ memory, slow, safety })) await f().catch((e) => check(false, `${n}: ${String(e).slice(0, 500)}`))
check(!errors.length, `Không có lỗi JavaScript ${errors.join('; ')}`); await browser.close(); await server.close(); process.exit(result.failed ? 1 : 0)
