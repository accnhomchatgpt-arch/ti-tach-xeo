// Đo sức chịu tải: server chạy riêng một tiến trình, nhiều phòng 3 người bấm nút liên tục. Dùng: node e2e/load.mjs [số phòng...]
import { spawn } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { io } from 'socket.io-client'
import { levels } from '../packages/levels/index.ts'
import { levelHash, PROTOCOL } from '../packages/protocol/index.ts'

const steps = process.argv.slice(2).map(Number), sizes = steps.length ? steps : [5, 15, 30], port = 4600 + Math.floor(Math.random() * 300)
const child = spawn(process.execPath, ['--input-type=module', '-e', `import { startServer } from '${new URL('../apps/server/src/server.ts', import.meta.url)}'; await startServer({ port: ${port}, secret: 'x', perMinute: 9999, perIp: 9999 }); console.log('ok')`], { stdio: ['ignore', 'pipe', 'inherit'] })
await new Promise((r) => child.stdout.once('data', r))
// CPU_GROUP: thư mục cgroup có giới hạn CPU, để bắt chước máy chủ miễn phí 0,1 CPU.
if (process.env.CPU_GROUP) writeFileSync(`${process.env.CPU_GROUP}/cgroup.procs`, String(child.pid))
const cpu = () => { const f = readFileSync(`/proc/${child.pid}/stat`, 'utf8').split(') ')[1].split(' '); return (Number(f[11]) + Number(f[12])) * 10 }
const mem = () => Number(/VmRSS:\s+(\d+)/.exec(readFileSync(`/proc/${child.pid}/status`, 'utf8'))[1]) / 1024
const all = [], sleep = (ms) => new Promise((r) => setTimeout(r, ms)); let bytes = 0, failed = 0
async function room() {
  const team = [0, 1, 2].map(() => { const p = { s: io(`http://127.0.0.1:${port}`, { transports: ['websocket'], forceNew: true, auth: { v: PROTOCOL } }), tick: 0, on: false, at: 0, gaps: [], sent: 0 }
    p.s.on('room:state', (r) => { p.on = r.match?.phase === 'playing' && !r.pause }); p.s.on('game:sync', (q) => { p.tick = p.sent = q.state.tick })
    p.s.on('game:frames', (f) => { const now = performance.now(); if (p.at) p.gaps.push(now - p.at); p.at = now; p.tick = f.t }); p.s.on('connect', () => p.s.io.engine.on('data', (d) => { bytes += d.length ?? 0 })); return p })
  const { code } = await team[0].s.emitWithAck('room:create', { name: 'A' }); for (const p of team.slice(1)) await p.s.emitWithAck('room:join', { code, name: 'B' })
  for (const p of team.slice(1)) await p.s.emitWithAck('room:ready', { ready: true, levelId: 'temple' }); await team[0].s.emitWithAck('room:start', {}); for (const p of team) await p.s.emitWithAck('game:ready', { n: 1, hash: levelHash(levels.temple) }); all.push(team)
}
const beat = setInterval(() => { for (const team of all) for (const p of team) if (p.on) { const to = p.tick + 9; if (to <= p.sent) continue; const m = Array.from({ length: Math.min(to - p.sent, 30) }, (_, i) => ((p.sent + i) % 80 < 40 ? 1 : 2)); p.sent = to; p.s.volatile.emit('game:input', { n: 1, t: to, m }) } }, 33)
for (const n of sizes) {
  while (all.length < n) await Promise.all(Array.from({ length: Math.min(10, n - all.length) }, room))
  await sleep(1500); for (const p of all.flat()) { p.gaps = [] } bytes = 0
  const c = cpu(), t = performance.now(), k = all.map((r) => r[0].tick); await sleep(8000)
  const sec = (performance.now() - t) / 1000, used = (cpu() - c) / sec / 10, gaps = all.flat().flatMap((p) => p.gaps).sort((a, b) => a - b), speed = Math.min(...all.map((r, i) => (r[0].tick - k[i]) / sec))
  if (speed < 57) failed++
  console.log(`${speed < 57 ? 'LỖI ' : 'ĐẠT '} ${n} phòng, ${n * 3} người: ${used.toFixed(1)}% một nhân CPU (${(used / n).toFixed(2)}% mỗi phòng), ${mem().toFixed(0)} MB, phòng chậm nhất ${speed.toFixed(1)} nhịp/giây, gói cách nhau 50 ms, 99% dưới ${gaps[Math.floor(gaps.length * 0.99)].toFixed(0)} ms, lâu nhất ${gaps.at(-1).toFixed(0)} ms, gửi ${(bytes / sec / 1024 / n / 3).toFixed(1)} KB/giây mỗi người`)
}
clearInterval(beat); for (const p of all.flat()) p.s.close(); child.kill(); process.exit(failed ? 1 : 0)
