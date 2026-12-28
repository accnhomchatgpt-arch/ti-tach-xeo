// Đo sóng âm của mọi hiệu ứng và hai bản nhạc, rồi kiểm tra âm thanh trong lúc chơi thật. Máy đo được độ to, độ dài, vỡ tiếng; hay hay dở thì phải nghe.
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { compileLevel } from '../packages/game-core/src/index.ts'
import { play, templeSolution } from '../packages/levels/bot.ts'
import { levels } from '../packages/levels/index.ts'
import { browser, check, errors, person, result, serve } from './table.mjs'

const lib = async (file, name) => (await build({ configFile: false, logLevel: 'silent', build: { write: false, lib: { entry: fileURLToPath(new URL(`../apps/client/src/${file}`, import.meta.url)), formats: ['iife'], name } } }))[0].output[0].code
const server = await serve(), land = { width: 844, height: 390 }

// 1. Từng hiệu ứng
const lab = await person(server.port, 'đo', land, { inject: true, all: true }); await lab.open()
for (const [f, n] of [['sound.ts', 'S'], ['music.ts', 'M']]) await lab.page.addScriptTag({ content: await lib(f, n) })
const fx = await lab.page.evaluate(async () => {
  const roles = ['fire', 'water', 'acid'], at = { x: 0, y: 0 }, out = {}
  const list = Object.fromEntries(['step', 'climb', 'push', 'thud', 'lift', 'tick', 'click', 'join', 'go'].map((k) => [k, (s) => s.cue(k)]))
  for (const role of roles) { list['jump ' + role] = (s) => s.event({ type: 'jump', role, ...at }); list['death ' + role] = (s) => s.event({ type: 'death', role: 'fire', cause: role, ...at }) }
  for (const m of ['door', 'bridge', 'mover']) for (const on of [true, false]) if (on || m !== 'x') list[`${m} ${on}`] = (s) => s.event({ type: 'signal', id: 'a', on }, 1, m)
  Object.assign(list, { land: (s) => s.event({ type: 'land', role: 'fire', ...at }), gem: (s) => s.event({ type: 'gem', role: 'fire', gem: 0, ...at }), plate: (s) => s.event({ type: 'sensor', id: 'a', on: true }, 1, 'plate'), leverOn: (s) => s.event({ type: 'sensor', id: 'a', on: true }, 1, 'lever'), leverOff: (s) => s.event({ type: 'sensor', id: 'a', on: false }, 1, 'lever'), escape: (s) => s.event({ type: 'escape' }) })
  for (const phase of ['PLAYER_DIED', 'LEVEL_READY', 'LEVEL_COMPLETE']) list[phase] = (s) => s.event({ type: 'phase', phase })
  for (const [k, run] of Object.entries(list)) {
    const c = new OfflineAudioContext(1, 48000 * 3, 48000); run(new S.Synth(c, c.destination)); const d = (await c.startRendering()).getChannelData(0)
    let peak = 0, end = 0, ok = true; d.forEach((v, i) => { const a = Math.abs(v); if (!(a >= 0)) ok = false; if (a > peak) peak = a; if (a > 0.005) end = i }); out[k] = { peak, sec: end / 48000, ok }
  }
  return out
})
const quiet = Object.entries(fx).filter(([, v]) => !v.ok || v.peak < 0.02 || v.peak > 0.9 || v.sec > 2.2).map(([k, v]) => `${k} ${JSON.stringify(v)}`)
check(!quiet.length, `${Object.keys(fx).length} hiệu ứng đều có tiếng, không vỡ, dài nhất ${Math.max(...Object.values(fx).map((v) => v.sec)).toFixed(2)} giây ${quiet.join('; ')}`)

const M_BPM = await lab.page.evaluate(() => Object.fromEntries(Object.entries(M.SONGS).map(([k, v]) => [k, v.bpm])))
// 2. Nhạc: đủ to, không vỡ, chỗ lặp không có tiếng "bụp"
for (const id of ['temple', 'lab']) {
  const m = await lab.page.evaluate(async (id) => {
    const t = performance.now(), { data, rate } = await M.renderSong(M.SONGS[id], 24000), ms = performance.now() - t
    let peak = 0, sum = 0, jump = 0; data.forEach((v, i) => { peak = Math.max(peak, Math.abs(v)); sum += v * v; if (i) jump = Math.max(jump, Math.abs(v - data[i - 1])) })
    const bars = Array.from({ length: M.SONGS[id].chords.length }, (_, b) => { let q = 0; const n = Math.floor(data.length / M.SONGS[id].chords.length); for (let i = b * n; i < (b + 1) * n; i++) q += data[i] ** 2; return Math.sqrt(q / n) })
    return { sec: data.length / rate, ms, peak, rms: Math.sqrt(sum / data.length), jump, seam: Math.abs(data[0] - data.at(-1)), low: Math.min(...bars), high: Math.max(...bars), mb: data.byteLength / 1048576 }
  }, id)
  check(m.sec > 30 && m.peak < 0.95 && m.rms > 0.05 && m.seam <= m.jump && m.high / m.low < 2.5, `Nhạc ${id}: ${m.sec.toFixed(1)} giây, đỉnh ${m.peak.toFixed(2)}, to trung bình ${m.rms.toFixed(3)}, ${M_BPM[id]} nhịp/phút, chỗ lặp lệch ${m.seam.toFixed(3)} (nốt bình thường tới ${m.jump.toFixed(3)}), dựng mất ${Math.round(m.ms)} ms, ${m.mb.toFixed(1)} MB`)
}

// 3. Trong trang thật
const p = lab.page, st = () => p.evaluate(() => sound.status), until = (f) => p.waitForFunction(f, null, { timeout: 15000 }).then(() => true, () => false)
check((await st()).state === 'none', 'Chưa chạm thì chưa có âm thanh')
await p.click('#solo-btn'); check(await until(() => sound.status.state === 'running' && sound.status.song === 'temple' && !sound.status.calm), 'Chạm lần đầu: nhạc Đền bắt đầu')
await p.click('#pause-btn'); check((await st()).calm, 'Mở menu: nhạc dịu lại'); await p.click('#resume-btn')
await lab.choose('lab'); check(await until(() => sound.status.song === 'lab'), 'Sang Phòng thử: đổi nhạc')
await lab.choose('temple'); await p.click('#pause-btn'); await p.click('#set-btn')
const pick = (label, v) => p.click(`#set-list .option:has-text("${label}") button:text-is("${v}")`)
await pick('Nhạc nền', 'Tắt'); check(await until(() => sound.status.song === null) && (await st()).state === 'running', 'Tắt nhạc: nhạc dừng, hiệu ứng vẫn còn')
await pick('Hiệu ứng', 'Tắt'); check(await until(() => sound.status.state === 'suspended'), 'Tắt cả hai: bộ âm thanh ngủ, không tốn pin')
await pick('Nhạc nền', 'Lớn'); await pick('Hiệu ứng', 'Vừa'); check(await until(() => sound.status.song === 'temple' && sound.status.state === 'running'), 'Bật lại: nhạc trở lại')
await p.reload(); await p.waitForFunction(() => window.scene?.state && window.online?.socket.connected); check(await p.evaluate(() => JSON.parse(localStorage['trio.settings']).music) === 'high', 'Cài đặt được nhớ sau khi tải lại')

// 4. Chơi trọn Đền: đủ loại tiếng, mỗi sự kiện một lần, và không khựng vì âm thanh
await p.click('#solo-btn'); await p.waitForFunction(() => scene.state.phase === 'LEVEL_READY')
const team = ['fire', 'water', 'acid'], run = play(compileLevel(levels.temple, team), team, templeSolution(team))
await p.evaluate((inputs) => {
  const { hooks } = scene, ev = hooks.onEvent, cue = hooks.onCue, start = scene.state.tick; window.seen = {}; window.act = 0; window.cost = []
  hooks.readInput = (r) => inputs[scene.state.tick - start - 1]?.[r] ?? { left: false, right: false, jump: false, down: false }
  hooks.onEvent = (e) => { const k = e.type === 'signal' ? `signal ${scene.map.barriers[e.id]?.kind}` : e.type; seen[k] = (seen[k] ?? 0) + 1; ev(e) }
  hooks.onCue = (c, r) => { seen[c] = (seen[c] ?? 0) + 1; cue(c, r) }
  const up = scene.sys.sceneUpdate; scene.sys.sceneUpdate = function (...a) { const t = performance.now(); up.apply(this, a); cost.push(performance.now() - t); for (const v of scene.avatars.values()) if (v.anim === 'interact') act++ }
}, run.inputs)
await p.waitForFunction(() => scene.state.phase === 'LEVEL_COMPLETE', null, { timeout: 60000 })
const got = await p.evaluate(() => ({ seen, act, cost: cost.sort((a, b) => a - b) })), want = {}
for (const { event: e } of run.events) want[e.type] = (want[e.type] ?? 0) + 1
check(['jump', 'land', 'gem', 'sensor'].every((k) => (got.seen[k] ?? 0) === (want[k] ?? 0)), `Mỗi sự kiện phát đúng một lần: nhảy ${got.seen.jump}, tiếp đất ${got.seen.land}, vật phẩm ${got.seen.gem ?? 0}, nút và cần ${got.seen.sensor}`)
check(['step', 'climb', 'lift', 'signal door', 'signal mover'].every((k) => got.seen[k] > 0) && got.act > 0, `Có tiếng bước chân ${got.seen.step}, leo thang ${got.seen.climb}, thang máy ${got.seen.lift}, cửa ${got.seen['signal door']}; có hoạt ảnh gạt cần`)
const q = (k) => got.cost[Math.floor(got.cost.length * k)]; check(q(0.95) < 8, `Phần tính toán mỗi khung hình: thường ${q(0.5).toFixed(2)} ms, 95% dưới ${q(0.95).toFixed(2)} ms`)

// 5. Hộp: tiếng đẩy và rơi, chỉ lúc nó thật sự chuyển động
await p.evaluate(() => { scene.hooks.readInput = () => ({ left: false, right: false, jump: false, down: false }); document.querySelector('#win').hidden = true; scene.restart(['fire', 'water', 'acid']); seen = {} })
await p.evaluate(() => { const c = scene.state.crates[0], f = scene.state.players[0]; Object.assign(f, { x: c.x - 1.2, y: c.y, vx: 0 }); scene.hooks.readInput = (r) => ({ left: false, right: r === 'fire', jump: false, down: false }) })
check(await until(() => seen.push > 0), 'Đẩy hộp có tiếng'); await p.evaluate(() => { scene.hooks.readInput = () => ({ left: false, right: false, jump: false, down: false }) }); await p.waitForTimeout(500); await p.evaluate(() => { seen.push = 0 }); await p.waitForTimeout(400)
check(await p.evaluate(() => seen.push === 0), 'Hộp đứng yên thì im'); await p.evaluate(() => { scene.state.crates[0].y -= 2; scene.state.phase = 'PLAYING' }); check(await until(() => seen.thud === 1), 'Hộp rơi xuống có tiếng va chạm, một lần')
check(!errors.length, `Không có lỗi JavaScript ${errors.join('; ')}`)
await browser.close(); lab.wire.close(); await server.close(); process.exit(result.failed ? 1 : 0)
