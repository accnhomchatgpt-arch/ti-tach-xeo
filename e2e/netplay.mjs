// Hai và ba trình duyệt chơi trọn màn qua server thật, đường dây trễ khoảng 120–160 ms khứ hồi. Mỗi trang có một người chơi tự động riêng: nhìn trạng thái đang hiện trên trang đó, rồi bấm phím mũi tên thật cho nhân vật của mình.
// Vẫn là nhiều máy khách trên CÙNG MỘT MÁY, chưa phải Internet hay điện thoại thật.
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { levels } from '../packages/levels/index.ts'
import { browser, check, errors, person, result, serve } from './table.mjs'

const [bundle] = await build({ configFile: false, logLevel: 'silent', build: { write: false, lib: { entry: fileURLToPath(new URL('../packages/levels/pilot-entry.ts', import.meta.url)), formats: ['iife'], name: 'Bot' } } })
const server = await serve(), land = { width: 640, height: 360 }, NAME = { fire: 'Tách', water: 'Tí', acid: 'Xèo' }
const everyone = (team, f, arg) => Promise.all(team.map((p) => p.page.waitForFunction(f, arg, { timeout: 45000 })))

async function seat(levelId, names) {
  const team = await Promise.all(names.map((n) => person(server.port, n, land, { delay: 60, jitter: 20, inject: true })))
  for (const p of team) { await p.open(); p.wire.slow = true }
  await team[0].page.click('#create-btn'); await team[0].wait(() => online.room); const { code } = await team[0].room()
  for (const p of team.slice(1)) { await p.page.fill('#code-box', code); await p.page.click('#join-btn'); await p.wait(() => online.room) }
  if (levelId !== 'temple') await team[0].page.evaluate((id) => online.socket.emitWithAck('room:level', { levelId: id }), levelId)
  await team[0].start(...team.slice(1)); await everyone(team, () => online.link && !online.link.halted && document.querySelector('#match').hidden)
  const { match } = await team[0].room(), room = server.hub.rooms.get(code), roles = await Promise.all(team.map((p) => p.role()))
  return { team, match, room, roles }
}

async function game(levelId, names, tag) {
  const { team, match, room, roles } = await seat(levelId, names)
  const bytes = team.map((p) => p.wire.bytes), began = Date.now(), firstLate = room.sim.lateInputs
  for (const p of team) await p.page.addScriptTag({ content: bundle.output[0].code })
  await Promise.all(team.map((p, i) => p.page.evaluate(({ id, slots, me }) => {
    const K = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'], on = new Set(), read = scene.hooks.readMine, event = scene.hooks.onEvent, bot = Bot.pilot(id, slots, me)
    const { n } = online.room.match; let seen = 0
    scene.hooks.readMine = () => {
      if (online.room?.match?.n !== n) { for (const code of on) dispatchEvent(new KeyboardEvent('keyup', { code })); on.clear(); return read() }
      for (const h of online.link.history) if (h.tick > seen) { seen = h.tick; bot.see(h) }
      const q = bot.press(online.link.guess);
      ['left', 'right', 'jump', 'down'].forEach((k, i) => { const d = q[k], code = K[i]; if (d === on.has(code)) return; if (d) on.add(code); else on.delete(code); dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code })) })
      return read()
    }
    window.heard = []; scene.hooks.onEvent = (e) => { heard.push([e.type, e.role, e.gem, e.id, e.on, e.phase].join()); event(e) }
    window.slowest = 0; let last = performance.now(); const beat = () => { const t = performance.now(); slowest = Math.max(slowest, t - last); last = t; requestAnimationFrame(beat) }; beat()
  }, { id: levelId, slots: match.slots, me: roles[i] })))
  const label = `${levels[levelId].name}, ${roles.map((r) => NAME[r]).join(' + ')}`
  await team[1].page.waitForFunction(() => scene.state.time > 720, null, { timeout: 25000 }).catch(() => {}); await team[1].shot(`n-${tag}`)
  const won = await everyone(team, () => online.room.match.phase === 'results' && !document.querySelector('#win').hidden).then(() => true, () => false)
  const { state } = room.sim, secs = (Date.now() - began) / 1000
  check(won && state.resets === 0, `${label}: ${won ? 'thắng' : 'CHƯA thắng'} sau ${(state.time / 60).toFixed(1)} giây, làm lại ${state.resets} lần, nút tới trễ ${room.sim.lateInputs - firstLate}`)
  if (!won) { await Promise.all(team.map((p, i) => p.shot(`n-stuck-${tag}-${i}`))); console.log(JSON.stringify(state.players.map((p) => [p.role, +p.x.toFixed(2), p.y])), state.phase, state.time, JSON.stringify([state.levers, state.held]), JSON.stringify(await Promise.all(team.map((p) => p.page.evaluate(() => [online.link.halted, online.link.tick, online.link.sure.tick, online.link.stats, online.room.pause, scene.paused])))), room.running, state.tick); return }
  const final = await Promise.all(team.map((p) => p.page.evaluate(() => ({ s: JSON.stringify([online.link.sure.players.map((p) => [p.role, p.x, p.y]), online.link.sure.gems, online.link.sure.levers, online.link.sure.time]), slowest, stats: online.link.stats, text: document.querySelector('#win-text').textContent, heard }))))
  check(final.every((f) => f.s === JSON.stringify([state.players.map((p) => [p.role, p.x, p.y]), state.gems, state.levers, state.time])), 'Mọi máy kết thúc với đúng trạng thái của server: vị trí, vật phẩm, cần gạt, thời gian')
  check(final.every((f) => f.stats.resyncs === 0 && f.text === final[0].text), `Không máy nào bị lệch; kết quả giống nhau: ${final[0].text}`)
  const heard = final.map((f) => f.heard.filter((k) => /^(gem|signal|phase)/.test(k)).sort().join('|')), gems = heard[0].split('|').filter((k) => k.startsWith('gem'))
  check(heard.every((h) => h === heard[0]) && gems.length === state.gems.filter(Boolean).length && new Set(gems).size === gems.length && heard[0].includes('LEVEL_COMPLETE'), 'Âm thanh nhặt đồ, mở cửa, chiến thắng: mỗi máy nghe đủ, không lặp')
  console.log(`      khung hình chậm nhất ở đây: ${final.map((f) => Math.round(f.slowest)).join(', ')} ms (máy không có card đồ họa); độ trễ đo được: ${(await Promise.all(team.map((p) => p.page.evaluate(() => Math.round(online.rtt))))).join(', ')} ms`)
  const use = team.map((p, i) => (p.wire.bytes - bytes[i]) / secs / 1024)
  check(Math.max(...use) < 12, `Mỗi máy dùng khoảng ${Math.max(...use).toFixed(1)} KB/giây cả hai chiều, tức ${(Math.max(...use) * 3.6).toFixed(0)} MB/giờ`)
  return { team, room, label }
}
// `two`, `three`, `lab` hoặc `fall`: chạy riêng một đội.
const only = process.argv[3]
for (const [tag, id] of [['three', 'temple'], ['lab', 'lab']]) if (!only || only === tag) await game(id, ['Mai', 'Nam', 'Oanh'], tag).then(async (g) => { for (const p of g?.team ?? []) { await p.ctx.close(); p.wire.close() } })
const two = only && only !== 'two' ? null : await game('temple', ['An', 'Bình'], 'two')
if (two) {
  const [a, b] = two.team, was = await a.role()
  await a.shot('n-results')
  check(await b.page.isHidden('#win-btn') && await b.page.isVisible('#win-next') && await a.page.isVisible('#win-next'), 'Màn kết quả: ai cũng có nút Màn tiếp theo, chỉ chủ phòng có nút chơi lại')
  await a.page.click('#win-next'); await a.page.waitForTimeout(1500); check((await a.room()).match.n === 1, 'Một người bấm thì chưa chuyển màn'); await b.page.click('#win-next'); await everyone(two.team, () => online.room.match?.n === 2 && online.room.match.levelId === 'relay' && scene.map.id === 'relay' && online.link && !online.link.halted && document.querySelector('#match').hidden)
  check((await a.role()) === was && (await b.page.isHidden('#win')), 'Bấm Màn tiếp theo ở màn kết quả: cả đội cùng bấm thì sang màn kế, ai giữ nhân vật nấy')

}

// `fall`: chết, làm lại và đề nghị chơi lại màn.
let g3 = null
if (!only || only === 'fall') {
  // Rơi vào hồ thật bằng phím, một người chết thì hai máy cùng làm lại.
  const g = await seat('temple', ['Hoa', 'Khôi']), [a, b] = g.team, { sim } = g.room
  for (const p of g.team) await p.page.evaluate(() => { window.notices = 0; new MutationObserver(() => { if (!document.querySelector('#notice').hidden) notices++ }).observe(document.querySelector('#notice'), { attributes: true }) })
  // Hồ của người vắng mặt được đậy sẵn, nên dùng hồ của người còn lại.
  const [first, second] = sim.state.players, POOL = { fire: 10, water: 14, acid: 18 }
  Object.assign(first, { x: 9, y: POOL[second.role] }); Object.assign(second, { x: 16, y: 18 })
  const victim = first.role
  for (const p of g.team) await p.page.evaluate(() => online.socket.emitWithAck('game:resync', {}))
  for (const p of g.team) if ((await p.role()) === victim) await p.page.keyboard.down('ArrowRight')
  await everyone(g.team, () => online.link.sure.phase === 'PLAYER_DIED').catch(async (e) => { console.log(JSON.stringify(sim.state), JSON.stringify(await Promise.all(g.team.map((p) => p.page.evaluate(() => [online.link.halted, online.link.sure, online.link.stats, online.room.pause])))), errors); throw e }); for (const p of g.team) await p.page.keyboard.up('ArrowRight')
  await everyone(g.team, () => scene.state.resets === 1 && scene.state.phase === 'LEVEL_READY')
  const spots = await Promise.all(g.team.map((p) => p.page.evaluate(() => JSON.stringify([scene.state.players.map((q) => [q.role, +q.x.toFixed(3), q.y]), notices > 0]))))
  check(spots[0] === spots[1] && spots[0].endsWith('true]'), `${NAME[victim]} rơi vào hồ: hai máy cùng hiện thông báo và cùng về vị trí đầu`)
  // Đi một đoạn rồi rớt mạng, tải lại trang: phải chơi tiếp đúng chỗ đang đứng.
  await b.page.keyboard.down('ArrowRight'); await b.page.waitForFunction((x) => online.link.sure.players.find((p) => p.role === online.room.match.roles[online.room.you]).x > x, 5); await b.page.keyboard.up('ArrowRight'); await b.page.waitForTimeout(600)
  const where = () => JSON.stringify([sim.state.time, sim.state.resets, sim.state.players.map((p) => [p.role, p.x, p.y])])
  b.wire.cut(); await a.wait(() => online.room.pause?.waiting.length === 1); const stop = where(); await a.shot('n-waiting')
  await a.page.waitForTimeout(1500); const still = where(); b.wire.mend(); await b.page.reload(); await b.page.waitForFunction(() => window.online?.socket.connected); await everyone(g.team, () => online.room?.pause?.waiting.length === 0); await a.shot('n-countdown')
  const again = where(); await everyone(g.team, () => online.link && !online.link.halted && !online.room.pause)
  const after = await b.page.evaluate(() => JSON.stringify(online.link.sure.players.map((p) => [p.role, p.x, p.y])))
  check(stop === still && still === again && stop.endsWith(`,${after}]`), 'Rớt mạng rồi tải lại trang giữa lúc đang chơi: thế giới đứng yên chờ, đủ người thì chơi tiếp đúng chỗ, đúng thời gian')
  await a.page.click('#pause-btn'); await a.page.waitForTimeout(300); await a.shot('n-menu'); await a.page.click('#again-btn')
  await everyone(g.team, () => online.room.restart && !document.querySelector('#toast').hidden && document.querySelector('#toast').textContent.includes('chơi lại màn')); await b.shot('n-again')
  // Người kia cũng bấm trong lúc đếm ngược, rồi bấm thêm ngay sau khi vừa làm lại: vẫn chỉ một lần.
  await b.page.evaluate(() => online.socket.emitWithAck('game:restart', {})); await everyone(g.team, () => online.link.sure.resets === 2 && !online.room.restart)
  const late = await b.page.evaluate(() => online.socket.emitWithAck('game:restart', {})); await a.page.waitForTimeout(3500)
  const fresh = await Promise.all(g.team.map((p) => p.page.evaluate(() => JSON.stringify([online.link.sure.resets, online.link.sure.gems, online.link.sure.levers, online.link.sure.players.map((q) => [q.role, q.x, q.y])]))))
  check(late.error === 'just-reset' && sim.state.resets === 2 && fresh.every((f) => f === fresh[0]), 'Một người bấm chơi lại màn: cả đội thấy báo trước rồi cùng làm lại đúng một lần, dù có người bấm thêm')
  g3 = g
}
check(!errors.length, `Không có lỗi JavaScript ${errors.join('; ')}`)
await browser.close(); for (const p of [...(two?.team ?? []), ...(g3?.team ?? [])]) p.wire.close(); await server.close()
process.exit(result.failed ? 1 : 0)
