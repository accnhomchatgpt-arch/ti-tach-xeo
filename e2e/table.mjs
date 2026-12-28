// Dùng chung cho các bài thử nhiều người: server thật, và mỗi người một "đường dây" riêng có thể cắt hoặc làm trễ.
import { createRequire } from 'node:module'
import { execSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import net from 'node:net'
import { fileURLToPath } from 'node:url'
import { startServer } from '../apps/server/src/server.ts'
const { chromium } = createRequire(execSync('npm root -g').toString().trim() + '/')('playwright')

export const out = process.argv[2] ?? 'e2e/out'; mkdirSync(out, { recursive: true })
export const errors = [], result = { failed: 0 }
const t0 = Date.now()
export const check = (ok, msg) => { console.log(ok ? 'ĐẠT ' : 'LỖI ', msg, `(${((Date.now() - t0) / 1000).toFixed(0)}s)`); if (!ok) result.failed++ }
const options = { secret: 'thu-nghiem', clientDir: fileURLToPath(new URL('../apps/client/dist', import.meta.url)) }
/** Mặc định mở mọi màn để thử được màn bất kỳ; `progress.mjs` thử đúng luật mở khóa. */
export const serve = (port = 0, openAll = true) => startServer({ ...options, port, openAll })

/** `cut` ngắt mọi kết nối và không cho nối lại. `delay`, `jitter`: ms cho mỗi chiều, vẫn đúng thứ tự như TCP. */
async function line(port, delay, jitter) {
  const live = new Set(); let down = false; const wire = { bytes: 0, slow: false }
  const proxy = net.createServer({ allowHalfOpen: true }, (a) => {
    if (down) return a.destroy()
    const b = net.connect({ port, host: '127.0.0.1', allowHalfOpen: true }); live.add(a).add(b); a.setNoDelay(); b.setNoDelay()
    for (const [x, y] of [[a, b], [b, a]]) {
      // Hàng đợi đúng thứ tự; đóng kết nối cũng xếp hàng, để dữ liệu còn trên đường vẫn tới nơi.
      const queue = []; let last = 0, timer = null
      const pump = () => { timer = null; while (queue.length && queue[0].at <= performance.now()) queue.shift().go(); if (queue.length) timer = setTimeout(pump, Math.max(1, queue[0].at - performance.now())) }
      const put = (go) => { last = Math.max(last, performance.now() + (wire.slow ? delay + Math.random() * jitter : 0)); queue.push({ at: last, go }); if (!timer) pump() }
      x.on('data', (d) => { wire.bytes += d.length; put(() => { if (!y.destroyed) y.write(d) }) })
      x.on('end', () => put(() => y.end())); x.on('error', () => {}); x.on('close', () => { live.delete(x); put(() => y.end()) })
    }
  })
  await new Promise((r) => proxy.listen(0, '127.0.0.1', r))
  return Object.assign(wire, { url: `http://localhost:${proxy.address().port}/`, cut() { down = true; for (const s of live) s.destroy() }, mend() { down = false }, close() { this.cut(); proxy.close() } })
}
export const browser = await chromium.launch()
/** `inject`: bài thử cần chèn mã của mình vào trang, điều mà quy tắc bảo vệ của server chặn. */
export async function person(port, name, viewport, { delay = 0, jitter = 0, inject = false, all = false } = {}) {
  const wire = await line(port, delay, jitter), phone = viewport.width < 1000
  const ctx = await browser.newContext({ viewport, hasTouch: phone, isMobile: phone, bypassCSP: inject })
  const page = await ctx.newPage(); page.setDefaultTimeout(15000)
  page.on('pageerror', (e) => errors.push(`${name}: ${e.stack}`)); await page.route('https://fonts.*/**', (r) => r.abort())
  return { name, wire, page, ctx, async open(query = '') { await page.goto(`${wire.url}${query}#debug${all ? '-all' : ''}`); await page.waitForFunction(() => window.online?.socket.connected) },
    room: () => page.evaluate(() => online.room), role: () => page.evaluate(() => online.room?.match?.roles[online.room.you]),
    wait: (f, arg) => page.waitForFunction(f, arg, { timeout: 20000 }), /** Chơi một mình: mở bảng chọn màn từ menu tạm dừng rồi bấm vào thẻ. */
    async choose(id) { await page.click('#pause-btn'); await page.click('#options button'); await page.click(`#levels-grid [data-level="${id}"]`) },
    /** Trưởng phòng chọn màn ở phòng chờ. */
    async pick(id) { await page.click('#pick-btn'); await page.click(`#levels-grid [data-level="${id}"]`); await page.waitForFunction((id) => online.room.levelId === id, id) },
    /** Bạn trong đội bấm Sẵn sàng, rồi Trưởng phòng bấm Bắt đầu. */
    async start(...others) { for (const o of others) await o.page.click('#ready-btn[aria-pressed=false]'); await page.click('#start-btn:enabled') },
    shot: (n) => page.screenshot({ path: `${out}/${n}.png` }) }
}
