// Thử game đang chạy trên Internet bằng ba trình duyệt riêng. Dùng: npm run live -- https://dia-chi-cua-ban
import { createRequire } from 'node:module'
import { execSync } from 'node:child_process'
const { chromium } = createRequire(execSync('npm root -g').toString().trim() + '/')('playwright')
const url = (process.argv[2] ?? '').replace(/\/$/, ''); if (!url) { console.error('Thiếu địa chỉ'); process.exit(2) }
let failed = 0; const check = (ok, msg) => { console.log(ok ? 'ĐẠT ' : 'LỖI ', msg); if (!ok) failed++ }, errors = []
let t = Date.now(), health = null
while (!health && Date.now() - t < 120000) health = await fetch(`${url}/health`).then((r) => (r.ok ? r.json() : null)).catch(() => null) ?? await new Promise((r) => setTimeout(r, 2000, null))
check(health?.ok, `Máy chủ trả lời sau ${((Date.now() - t) / 1000).toFixed(1)} giây`); if (!health) process.exit(1)
const pings = []; for (let i = 0; i < 6; i++) { const s = performance.now(); await fetch(`${url}/health`); pings.push(performance.now() - s) }
const browser = await chromium.launch(process.env.HTTPS_PROXY && url.startsWith('https') ? { proxy: { server: process.env.HTTPS_PROXY } } : {})
const team = await Promise.all(['An', 'Bình', 'Chi'].map(async (name) => { const ctx = await browser.newContext({ viewport: { width: 740, height: 360 }, hasTouch: true, isMobile: true }), page = await ctx.newPage(); page.setDefaultTimeout(40000); page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`)); return { name, page } }))
try {
  t = Date.now(); await Promise.all(team.map((p) => p.page.goto(`${url}/#debug`).then(() => p.page.waitForFunction(() => window.online?.socket.connected)))); check(true, `Ba máy mở trang và nối máy chủ sau ${((Date.now() - t) / 1000).toFixed(1)} giây`)
  check((await team[0].page.title()) === 'Tí Tách Xèo', 'Đúng tên game')
  check((await team[0].page.evaluate(() => online.socket.io.engine.transport.name)) === 'websocket', 'Dùng WebSocket')
  await team[0].page.fill('#name', 'An'); await team[0].page.click('#create-btn'); await team[0].page.waitForFunction(() => online.room); const { code } = await team[0].page.evaluate(() => online.room)
  for (const p of team.slice(1)) { await p.page.fill('#name', p.name); await p.page.fill('#code-box', code); await p.page.click('#join-btn'); await p.page.waitForFunction(() => online.room) }
  await team[0].page.waitForFunction(() => online.room.players.length === 3); for (const p of team.slice(1)) await p.page.click('#ready-btn'); await team[0].page.click('#start-btn:enabled')
  await Promise.all(team.map((p) => p.page.waitForFunction(() => online.room.match?.phase === 'playing' && online.link && !online.link.halted && document.querySelector('#match').hidden)))
  const roles = await Promise.all(team.map((p) => p.page.evaluate(() => online.room.match.roles[online.room.you]))); check(new Set(roles).size === 3, `Ba người ba vai: ${roles.join(', ')}`)
  const me = roles[0], x = (p) => p.page.evaluate((r) => online.link.sure.players.find((q) => q.role === r).x, me), from = await x(team[1])
  await team[0].page.keyboard.down('ArrowLeft'); await team[0].page.waitForTimeout(500); await team[0].page.keyboard.up('ArrowLeft'); await team[1].page.waitForTimeout(1500)
  check(Math.abs((await x(team[1])) - from) > 0.5 && Math.abs((await x(team[1])) - (await x(team[2]))) < 0.01, 'An di chuyển: Bình và Chi thấy đúng cùng một chỗ')
  await team[0].page.waitForTimeout(8000); const st = await Promise.all(team.map((p) => p.page.evaluate(() => online.link.stats)))
  check(st.every((s) => !s.resyncs), `Chạy 10 giây không máy nào bị lệch; một lượt hỏi đáp HTTP ${Math.round(Math.min(...pings))}–${Math.round(Math.max(...pings))} ms ${JSON.stringify(st[0])}`)
  await team[2].page.reload(); await team[2].page.waitForFunction(() => online?.room?.match?.phase === 'playing' && online.link && !online.link.halted); check((await team[2].page.evaluate(() => online.room.match.roles[online.room.you])) === roles[2], 'Chi tải lại trang: về đúng vai')
  for (const p of team) await p.page.evaluate(() => online.socket.emit('room:leave', {}))
} catch (e) { check(false, String(e).slice(0, 600)) }
check(!errors.length, `Không có lỗi JavaScript ${errors.join('; ')}`); await browser.close(); process.exit(failed ? 1 : 0)
