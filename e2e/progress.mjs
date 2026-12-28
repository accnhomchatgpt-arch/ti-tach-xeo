// Tiến trình mở khóa trong trình duyệt thật, server chạy đúng luật (không mở sẵn màn nào).
// Thắng nhanh bằng cách đặt nhân vật vào cửa ngay trên server; việc thắng bằng nút bấm đã có `netplay.mjs` và `live-play.mjs`.
import { browser, check, errors, person, result, serve } from './table.mjs'
let server = await serve(0, false); const port = server.port, land = { width: 800, height: 360 }
const team = await Promise.all(['An', 'Bình', 'Chi'].map((n) => person(port, n, land))), [an, binh, chi] = team
const text = (p, id) => p.page.textContent(id), states = (p, box = '#levels-grid') => p.page.$$eval(`${box} .level`, (l) => l.map((b) => `${b.dataset.level}:${b.dataset.state}${b.disabled ? '-' : '+'}`))
const each = (f, arg, who = team) => Promise.all(who.map((p) => p.wait(f, arg)))
const playing = (n, who = team) => each((n) => online.room?.match?.n === n && online.room.match.phase === 'playing' && online.link && !online.link.halted && !online.room.pause, n, who)
const win = async (n, who = team) => { await playing(n, who); [...server.hub.rooms.values()][0].sim.state.phase = 'LEVEL_COMPLETE'; await each((n) => online.room.match?.n === n && online.room.match.phase === 'results' && !document.querySelector('#win').hidden, n, who) }

for (const p of team) await p.open()
check(await an.page.isHidden('#home-progress'), 'Người mới: chưa có tiến trình')
await an.page.fill('#name', 'An'); await an.page.click('#create-btn'); await an.wait(() => online.room); const { code } = await an.room()
for (const p of [binh, chi]) { await p.page.fill('#name', p.name); await p.page.fill('#code-box', code); await p.page.click('#join-btn'); await p.wait(() => online.room) }
await an.wait(() => online.room.players.length === 3)
const peek = async (p) => { await p.page.click('#pick-btn'); const l = await states(p); await p.shot('g-pick'); await p.page.click('#levels-close'); return l }
let cards = await peek(an); const total = cards.length - 1
check(cards[1] === 'temple:now+' && cards.slice(2).every((c) => c.endsWith(':locked-')) && (await text(an, '#level-progress')) === `Đã hoàn thành 0/${total} màn`, `Ban đầu chỉ mở màn 1, ${total - 1} màn còn lại có ổ khóa và không bấm được`)
for (const p of [binh, chi]) await p.page.click('#ready-btn'); await an.wait(() => !document.querySelector('#start-btn').disabled)
check((await text(an, '#start-btn')) === 'Bắt đầu màn 1 với 3 người', 'Nút bắt đầu ghi rõ màn và số người'); await an.shot('g-lobby-new')
const cheat = await an.page.evaluate(() => Promise.all([online.socket.emitWithAck('room:level', { levelId: 'relay' }), online.socket.emitWithAck('room:next', { n: 0 }), online.socket.emitWithAck('room:start', { levelId: 'bonds' })])); await playing(1)
check(cheat[0].error === 'locked' && (await an.room()).match.levelId === 'temple', 'Gửi thẳng lệnh chọn màn khóa tới server: bị từ chối, vẫn vào màn 1')

await win(1); const roles = await Promise.all(team.map((p) => p.role())); await an.shot('g-win')
check((await text(chi, '#win-title')) === 'Hoàn thành màn 1!' && (await text(chi, '#win-open')).startsWith('Đã mở khóa màn 2:') && (await text(chi, '#win-next')) === 'MÀN TIẾP THEO', 'Thắng: cả đội thấy hoàn thành màn 1, đã mở khóa màn 2, nút MÀN TIẾP THEO')
await an.page.click('#win-next'); await binh.page.click('#win-next'); await chi.wait(() => online.room.agree.length === 2); await chi.page.waitForTimeout(1200)
check((await chi.room()).match.n === 1 && (await text(chi, '#win-wait')).includes('An và Bình đã sẵn sàng') && (await text(an, '#win-wait')).includes('Chi') && await an.page.isDisabled('#win-next'), 'Hai người đồng ý: vẫn chờ người thứ ba, có ghi tên'); await chi.shot('g-agree')
chi.wire.cut(); await an.wait(() => document.querySelector('#win-wait').textContent.includes('Đang chờ Chi quay lại')); chi.wire.mend(); await chi.wait(() => online.socket.connected && online.room.players.every((p) => p.present))
check((await an.room()).match.n === 1, 'Chi mất mạng ở màn kết quả: cả đội chờ, không tự chuyển màn')
await chi.page.reload(); await chi.wait(() => window.online?.room?.match?.phase === 'results' && !document.querySelector('#win').hidden); await chi.page.click('#win-next'); await playing(2)
const now = await Promise.all(team.map(async (p) => [await p.role(), await p.page.evaluate(() => scene.map.id), JSON.stringify((await p.room()).match)]))
check(now.every((x, i) => x[0] === roles[i] && x[1] === now[0][1] && x[2] === now[0][2]) && (await an.room()).match.levelId === 'relay', `Chi tải lại trang rồi đồng ý: cả ba cùng sang màn 2, giữ nguyên nhân vật ${roles.join(', ')}`)
// Một người chết thì cả đội làm lại, không ảnh hưởng tiến trình
await an.page.evaluate(() => {}); { const s = [...server.hub.rooms.values()][0].sim.state; s.phase = 'PLAYING'; Object.assign(s.players[0], { x: 3, y: 60 }) }
await each(() => online.link.sure.resets === 1); check((await an.room()).match.levelId === 'relay' && (await an.room()).done.length === 1, 'Một người gặp nạn: cả đội làm lại màn 2, tiến trình không đổi')

await an.page.evaluate(() => online.socket.emitWithAck('room:stop', {})); await each(() => !online.room.match && !document.querySelector('#lobby').hidden); await an.wait(() => online.room.done.length === 1)
cards = await peek(an); check(cards[1] === 'temple:done+' && cards[2] === 'relay:now+' && cards[3].endsWith(':locked-') && (await text(an, '#level-progress')) === `Đã hoàn thành 1/${total} màn`, 'Bỏ dở màn 2: màn 1 có dấu tích, màn 2 đang tới lượt, màn 3 vẫn khóa'); await an.shot('g-lobby')

// Thoát hẳn, đóng trang, server khởi động lại, rồi lập phòng mới
for (const p of team) await p.page.evaluate(() => online.socket.emitWithAck('room:leave', {})); await server.close(); server = await serve(port, false)
for (const p of [an, binh]) { await p.page.close(); p.page = await p.ctx.newPage(); p.page.on('pageerror', (e) => errors.push(e.stack)); await p.page.goto(`${p.wire.url}#debug`); await p.page.waitForFunction(() => window.online?.socket.connected) }
const on = (p) => ({ wait: (f, a) => p.page.waitForFunction(f, a, { timeout: 20000 }) })
check((await text(an, '#home-progress')) === `Đã hoàn thành 1/${total} màn`, 'Đóng trang, server khởi động lại, mở lại: trang chủ còn nhớ tiến trình'); await an.page.screenshot({ path: 'e2e/out/g-home.png' })
await an.page.click('#back-btn', { timeout: 500 }).catch(() => {}); await an.page.waitForTimeout(500); await an.page.click('#create-btn'); await on(an).wait(() => online.room)
check((await an.page.evaluate(() => online.room.levelId)) === 'relay', 'Lập phòng mới: vào thẳng màn 2, không phải chơi lại từ đầu')
// Người mới vào thì đội tính theo người mới
const dung = await person(port, 'Dũng', land); await dung.open(); await dung.page.fill('#name', 'Dũng'); await dung.page.fill('#code-box', await an.page.evaluate(() => online.room.code)); await dung.page.click('#join-btn'); await dung.wait(() => online.room)
await on(an).wait(() => online.room.players.length === 2); check((await an.page.evaluate(() => online.room.levelId)) === 'relay' && (await text(an, '#guest-note')).includes('Dũng chưa mở màn này') && (await text(dung, '#guest-note')).startsWith('Bạn chưa mở màn này') && (await text(dung, '#level-progress')).includes('theo An'), `Bạn mới vào: đội chơi theo Trưởng phòng, có ghi rõ: “${await text(dung, '#guest-note')}”`); await an.page.screenshot({ path: 'e2e/out/g-mixed.png' })
// Sửa tiến trình trên máy thì server không tin
await dung.page.evaluate(() => online.socket.emitWithAck('room:leave', {})); await dung.page.evaluate(() => { const all = Object.keys(levels); localStorage['trio.pass'] = JSON.stringify({ pass: `${btoa(JSON.stringify({ k: 'pass', done: all })).replace(/=+$/, '')}.gia-mao`, done: all }); localStorage.removeItem('trio.seat'); sessionStorage.clear() })
await dung.page.goto(`${dung.wire.url}#debug`); await dung.page.reload(); await dung.page.waitForFunction(() => window.online?.socket.connected); await dung.page.click('#create-btn'); await dung.wait(() => online.room)
check((await dung.room()).done.length === 0 && (await dung.room()).open.length === 2, 'Tự sửa tiến trình trong trình duyệt: server không tin, vẫn chỉ mở màn 1')

// Chơi một mình
const solo = await person(port, 'Một mình', land); await solo.open(); await solo.page.click('#solo-btn'); await solo.wait(() => scene.map.id === 'w1-l01' && !scene.paused); await solo.page.click('#pause-btn'); await solo.page.click('#options button')
cards = await states(solo, '#levels-grid'); check(cards[0] === 'training:open+' && cards[1] === 'temple:now+' && cards.slice(2).every((c) => c.endsWith(':locked-')), 'Chơi một mình: bảng chọn màn cũng chỉ mở màn 1 và Sân tập'); await solo.shot('g-solo'); await solo.page.click('#levels-close'); await solo.page.click('#resume-btn')
await solo.page.evaluate(() => { scene.state.phase = 'LEVEL_COMPLETE' }); await solo.page.waitForSelector('#win:not([hidden])'); await solo.page.click('#win-next'); await solo.wait(() => scene.map.id === 'relay')
await solo.page.reload(); await solo.page.waitForFunction(() => window.online?.socket.connected); await solo.page.click('#solo-btn'); await solo.wait(() => scene.map.id === 'relay' && !scene.paused); check(await solo.page.isHidden('#home-progress') && !(await solo.page.evaluate(() => JSON.parse(localStorage['trio.pass'] ?? '{}').done?.length)), 'Thắng một mình, tải lại trang: vào thẳng màn 2; không mở khóa giùm phần chơi cùng bạn')
await solo.page.click('#pause-btn'); await solo.page.click('#options button'); await solo.shot('g-solo-2'); await solo.page.click('#levels-grid [data-level=temple]'); await solo.wait(() => scene.map.id === 'w1-l01' && !scene.paused); check(true, 'Màn đã xong chơi lại được')
check(!errors.length, `Không có lỗi JavaScript ${errors.join('; ')}`)
await browser.close(); for (const p of [...team, dung, solo]) p.wire.close(); await server.close(); process.exit(result.failed ? 1 : 0)
