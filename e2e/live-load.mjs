// Đo nhiều phòng 3 người cùng lúc trên game đang chạy trên Internet. Dùng: node e2e/live-load.mjs https://dia-chi [số phòng...]
import http from 'node:http'
import https from 'node:https'
import tls from 'node:tls'
import { io } from 'socket.io-client'
import { levels } from '../packages/levels/index.ts'
import { levelHash, PROTOCOL } from '../packages/protocol/index.ts'
const [url, ...n] = process.argv.slice(2), sizes = n.length ? n.map(Number) : [4, 12], host = new URL(url).host, all = [], sleep = (ms) => new Promise((r) => setTimeout(r, ms)); let failed = 0
/** Đi qua proxy HTTPS nếu máy này bắt buộc. */
class Tunnel extends https.Agent { createConnection(o, done) { const p = new URL(process.env.HTTPS_PROXY); http.request({ host: p.hostname, port: p.port, method: 'CONNECT', path: `${host}:443`, headers: { host: `${host}:443`, ...(p.username ? { 'proxy-authorization': `Basic ${Buffer.from(decodeURIComponent(`${p.username}:${p.password}`)).toString('base64')}` } : {}) } }).on('connect', (r, socket) => (r.statusCode === 200 ? done(null, tls.connect({ socket, servername: host })) : done(new Error(`proxy ${r.statusCode}`)))).on('error', done).end() } }
const agent = process.env.HTTPS_PROXY ? new Tunnel() : undefined
async function room() {
  const team = [0, 1, 2].map(() => { const p = { s: io(url, { transports: ['websocket'], forceNew: true, auth: { v: PROTOCOL }, agent }), tick: 0, on: false, at: 0, gaps: [], sent: 0, lead: 30 }
    p.s.on('connect_error', (e) => console.log('không nối được:', e.message)); p.s.on('room:state', (r) => { p.on = r.match?.phase === 'playing' && !r.pause }); p.s.on('game:sync', (q) => { p.tick = p.sent = q.state.tick; p.at = performance.now() })
    p.s.on('game:frames', (f) => { const now = performance.now(); if (p.at) p.gaps.push(now - p.at); p.at = now; p.tick = f.t }); return p })
  const ask = (p, e, q = {}) => p.s.timeout(20000).emitWithAck(e, q), seat = await ask(team[0], 'room:create', { name: 'A' }); if (!seat.ok) throw new Error(seat.error)
  for (const p of team.slice(1)) await ask(p, 'room:join', { code: seat.code, name: 'B' })
  for (const p of team.slice(1)) await ask(p, 'room:ready', { ready: true, levelId: 'temple' }); await ask(team[0], 'room:start'); for (const p of team) await ask(p, 'game:ready', { n: 1, hash: levelHash(levels.temple) }); all.push(team)
}
const beat = setInterval(() => { for (const team of all) for (const p of team) if (p.on) { const to = Math.floor(p.tick + p.lead + (performance.now() - p.at) * 0.06); if (to <= p.sent || to > p.tick + 110) continue; const m = Array.from({ length: Math.min(to - p.sent, 30) }, (_, i) => ((p.sent + i) % 80 < 40 ? 1 : 2)); p.sent = to; p.s.emit('game:input', { n: 1, t: to, m }) } }, 33)
try { for (const n of sizes) {
  while (all.length < n) await room()
  await sleep(3000); for (const p of all.flat()) p.gaps = []; const t = performance.now(), k = all.map((r) => r[0].tick); await sleep(15000)
  const sec = (performance.now() - t) / 1000, g = all.flat().flatMap((p) => p.gaps).sort((a, b) => a - b), speeds = all.map((r, i) => (r[0].tick - k[i]) / sec), q = (x) => g[Math.floor((g.length - 1) * x)]?.toFixed(0), ok = Math.min(...speeds) > 56
  if (!ok) failed++
  console.log(`${ok ? 'ĐẠT ' : 'LỖI '} ${n} phòng, ${n * 3} kết nối: phòng chậm nhất ${Math.min(...speeds).toFixed(1)} nhịp/giây, tin cách nhau ${q(0.5)} ms, 95% dưới ${q(0.95)}, 99% dưới ${q(0.99)}, lâu nhất ${q(1)} ms`)
} } catch (e) { failed++; console.log('LỖI ', e.message) }
clearInterval(beat); for (const p of all.flat()) p.s.emit('room:leave', {}); await sleep(1500); for (const p of all.flat()) p.s.close(); process.exit(failed ? 1 : 0)
