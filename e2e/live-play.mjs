// Bot chơi trọn một hoặc nhiều màn liền nhau qua server thật, mỗi người một trình duyệt, bấm phím thật; xong màn thì bấm "Màn tiếp theo".
//   node e2e/live-play.mjs https://dia-chi [màn đầu] [2|3 người] [số màn liền nhau]
import { createRequire } from 'node:module'
import { execSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { compileLevel, NO_INPUT, ROLES } from '../packages/game-core/src/index.ts'
import { levels, nextLevel } from '../packages/levels/index.ts'
import { SOLUTIONS } from '../packages/levels/solutions.ts'
import { Script } from '../packages/levels/walker.ts'
const { chromium } = createRequire(execSync('npm root -g').toString().trim() + '/')('playwright')
const [url, first = 'temple', count = '3', many = '1'] = process.argv.slice(2), errors = []; let failed = 0
const check = (ok, msg) => { console.log(ok ? 'ĐẠT ' : 'LỖI ', msg); if (!ok) failed++ }
const [bundle] = await build({ configFile: false, logLevel: 'silent', build: { write: false, lib: { entry: fileURLToPath(new URL('../packages/levels/pilot-entry.ts', import.meta.url)), formats: ['iife'], name: 'Bot' } } })
const browser = await chromium.launch(process.env.HTTPS_PROXY && url.startsWith('https') ? { proxy: { server: process.env.HTTPS_PROXY } } : {})
const team = await Promise.all(['An', 'Bình', 'Chi'].slice(0, Number(count)).map(async (name) => { const page = await (await browser.newContext({ viewport: { width: 640, height: 360 }, hasTouch: true, isMobile: true, bypassCSP: true })).newPage(); page.setDefaultTimeout(60000); page.on('pageerror', (e) => errors.push(e.message)); await page.goto(`${url}/#debug`); await page.waitForFunction(() => window.online?.socket.connected); await page.addScriptTag({ content: bundle.output[0].code }); return page }))
const all = (f, arg, timeout = 60000) => Promise.all(team.map((p) => p.waitForFunction(f, arg, { timeout })))
await team[0].click('#create-btn'); await team[0].waitForFunction(() => online.room); const code = await team[0].evaluate(() => online.room.code)
for (const p of team.slice(1)) { await p.fill('#code-box', code); await p.click('#join-btn'); await p.waitForFunction(() => online.room) }
if (first !== 'temple') await team[0].evaluate((id) => online.socket.emitWithAck('room:level', { levelId: id }), first)
for (const p of team.slice(1)) { await p.waitForFunction((id) => online.room.levelId === id, first); await p.click('#ready-btn') }
await team[0].click('#start-btn:enabled')

/** Kịch bản nút bấm, tính trước bằng đúng vật lý của game, theo đúng vai server vừa chia. */
const planFor = (id, slots) => { const s = new Script(compileLevel(levels[id], slots), ROLES.filter((r) => slots.includes(r))); SOLUTIONS[id](s, slots.length === 3); return s.log.map((q) => slots.map((r) => { const k = q[r] ?? NO_INPUT; return (k.left ? 1 : 0) | (k.right ? 2 : 0) | (k.jump ? 4 : 0) | (k.down ? 8 : 0) })) }
async function play(level, n) {
  await all(({ map, n }) => online.link && !online.link.halted && online.room.match.n === n && scene.map.id === map && document.querySelector('#match').hidden && document.querySelector('#win').hidden, { map: levels[level].id, n })
  const slots = await team[0].evaluate(() => online.room.match.slots), log = SOLUTIONS[level] ? planFor(level, slots) : null
  const zero = Math.max(...await Promise.all(team.map((p) => p.evaluate(() => online.link.tick)))) + 180
  await Promise.all(team.map((p) => p.evaluate(({ id, log, zero, n }) => {
    const K = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'], B = [1, 2, 4, 8], on = new Set(), { roles, slots } = online.room.match, me = roles[online.room.you], bot = log ? null : Bot.pilot(id, slots, me); let seen = 0
    window.readKeys ??= scene.hooks.readMine
    if (!window.waits) { let last = 0; online.socket.on('game:frames', () => { const t = performance.now(); if (last) waits.push(t - last); last = t }) } window.waits = []; window.off = 0
    // Đếm nhịp mà nút server nhận được khác kịch bản: chỉ xảy ra khi máy chạy bot bị khựng quá lâu.
    const shift = ['fire', 'water', 'acid'].indexOf(me) * 4, mine = (q) => { if (log && online.room.match?.n === n) q.f.forEach((v, i) => { const t = q.t - q.f.length + 1 + i; if (t >= zero && t < zero + log.length && ((v >> shift) & 15) !== log[t - zero][slots.indexOf(me)]) window.off++ }) }
    if (window.mine) online.socket.off('game:frames', window.mine); online.socket.on('game:frames', window.mine = mine)
    scene.hooks.readMine = () => {
      let mask = 0
      if (online.room?.match?.n === n) {
        if (bot) { for (const h of online.link.history) if (h.tick > seen) { seen = h.tick; bot.see(h) } const q = bot.press(online.link.guess); ['left', 'right', 'jump', 'down'].forEach((k, i) => { if (q[k]) mask |= B[i] }) }
        else mask = log[online.link.tick + 1 - zero]?.[slots.indexOf(me)] ?? 0
      }
      K.forEach((c, i) => { const d = !!(mask & B[i]); if (d === on.has(c)) return; if (d) on.add(c); else on.delete(c); dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: c })) })
      return readKeys()
    }
  }, { id: level, log, zero, n })))
  const won = await all((n) => online.room.match?.n === n && online.room.match.phase === 'results' && !document.querySelector('#win').hidden, n, 330000).then(() => true, () => false)
  const end = await Promise.all(team.map((p) => p.evaluate(() => ({ s: JSON.stringify([online.link?.sure.players.map((q) => [q.role, q.x, q.y]), online.link?.sure.gems]), role: online.room.match?.roles[online.room.you], time: online.link?.sure.time, resets: online.link?.sure.resets, resyncs: online.link?.stats.resyncs, off: window.off, rtt: Math.round(online.rtt), waits: waits.sort((a, b) => a - b) }))))
  const w = end[0].waits, q = (k) => Math.round(w[Math.floor((w.length - 1) * k)]), same = end.every((e) => e.s === end[0].s && !e.resyncs)
  check(won && same && !end[0].resets, `${levels[level].name}, ${end.map((e) => e.role).join(' + ')}: ${won ? 'thắng' : 'CHƯA thắng'} sau ${(end[0].time / 60).toFixed(1)} giây, làm lại ${end[0].resets} lần, ${same ? 'các máy giống hệt nhau' : `CÁC MÁY LỆCH NHAU (đồng bộ lại ${end.map((e) => e.resyncs).join(', ')} lần; ${new Set(end.map((e) => e.s)).size} kết quả)`}; trễ khứ hồi ${end.map((e) => e.rtt).join(', ')} ms; tin cách nhau ${q(0.5)} ms, 95% dưới ${q(0.95)}, lâu nhất ${q(1)}; nút lệch kịch bản ${end.map((e) => e.off).join(', ')}`)
  return won
}
let level = first
for (let n = 1; n <= Number(many) && level; n++) {
  if (!await play(level, n)) break
  level = nextLevel[level]; if (level && n < Number(many)) await Promise.all(team.map((p) => p.click('#win-next')))
}
check(!errors.length, `Không có lỗi JavaScript ${errors.join('; ')}`); for (const p of team) await p.evaluate(() => online.socket.timeout(5000).emitWithAck('room:leave', {})).catch(() => {})
await browser.close(); process.exit(failed ? 1 : 0)
