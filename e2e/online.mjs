// Bốn trình duyệt tách biệt, một server thật, đi qua một "đường dây" có thể cắt để giả lập mất mạng.
// Đây là thử nhiều máy khách trên CÙNG MỘT MÁY, chưa phải thử qua Internet hay điện thoại thật.
import { browser, check, errors, person as sit, result, serve } from './table.mjs'

let server = await serve(); const port = server.port
const person = (name, viewport) => sit(port, name, viewport)
const land = { width: 844, height: 390 }
const [an, binh, chi, dung] = await Promise.all([person('An', land), person('Bình', land), person('Chi', { width: 390, height: 844 }), person('Dũng', { width: 1280, height: 800 })])
await Promise.all([an, binh, dung].map((p) => p.open()))
await an.shot('o-home'); await dung.shot('o-home-pc')

await an.page.fill('#name', 'An'); await an.page.click('#create-btn'); await an.wait(() => online.room)
const { code } = await an.room(); check(/^[A-Z2-9]{5}$/.test(code) && (await an.page.textContent('#code')) === code, `An tạo phòng, mã ${code}`)
check(await an.page.isDisabled('#start-btn'), 'Một mình thì chưa bắt đầu được')
await binh.page.fill('#name', 'Bình'); await binh.page.fill('#code-box', ` ${code.toLowerCase()} `); await binh.page.click('#join-btn'); await binh.wait(() => online.room)
check((await an.wait(() => online.room.players.length === 2)) && await an.page.isDisabled('#start-btn') && (await an.page.textContent('#start-btn')).includes('Bình'), 'Bình vào bằng mã gõ chữ thường, An thấy ngay')
await chi.open(`?room=${code}`); await chi.shot('o-invite-portrait'); await chi.page.fill('#name', 'Chi'); await chi.page.click('#join-btn'); await chi.wait(() => online.room)
check((await chi.room()).players.length === 3, 'Chi vào bằng link mời, không phải gõ mã')
await dung.page.fill('#code-box', code); await dung.page.click('#join-btn'); await dung.wait(() => document.querySelector('#home-msg').textContent.includes('đủ 3 người'))
check(!(await dung.room()), 'Dũng là người thứ tư: bị từ chối, có thông báo')
await Promise.all([an.shot('o-lobby'), chi.shot('o-lobby-portrait')])
check(await binh.page.isHidden('#start-btn') && (await binh.page.textContent('#wait-text')).includes('An'), 'Chỉ chủ phòng có nút bắt đầu')

const team = [an, binh, chi], playing = (p) => p.wait(() => online.room?.match?.phase === 'playing' && !online.room.pause && online.link && !online.link.halted)
await chi.page.setViewportSize(land); await an.start(binh, chi); await Promise.all(team.map(playing)); await binh.shot('o-match')
const roles = await Promise.all(team.map((p) => p.role())), scenes = await Promise.all(team.map((p) => p.page.evaluate(() => JSON.stringify({ map: scene.map, state: { ...online.link.sure, tick: 0, phaseTicks: 0 } }))))
check(new Set(roles).size === 3, `Ba người ba vai khác nhau: ${roles.join(', ')}`)
check(new Set(scenes).size === 1, 'Ba máy dựng cùng một bản đồ, cùng luật puzzle, cùng trạng thái đầu')
check((await Promise.all(team.map((p, i) => p.page.evaluate((r) => document.querySelector('#match').dataset.role === r && scene.focus === r, roles[i])))).every(Boolean), 'Mỗi máy hiện đúng nhân vật của mình')

await binh.page.reload(); await playing(binh); check((await binh.role()) === roles[1], 'Bình tải lại trang giữa ván: vào thẳng ván, đúng vai cũ')
await chi.page.setViewportSize({ width: 390, height: 844 }); await an.wait(() => online.room.pause?.waiting.includes('Chi')); check(await chi.page.isVisible('#rotate'), 'Chi cầm dọc máy giữa ván: cả đội chờ Chi xoay lại')
chi.wire.cut(); await an.wait(() => online.room.pause); await chi.page.waitForSelector('#net:not([hidden])')
check((await an.page.textContent('#net-title')).includes('Chi') && (await chi.page.textContent('#net-title')) === 'Mất kết nối', 'Chi mất mạng: An thấy đang chờ Chi, Chi thấy mất kết nối')
await an.shot('o-waiting'); await chi.shot('o-offline-portrait')
await chi.page.click('#retry-btn'); await chi.page.waitForTimeout(300); check(await chi.page.isVisible('#net'), 'Bấm Thử lại khi chưa có mạng: vẫn báo mất kết nối, không hỏng gì'); chi.wire.mend(); await chi.page.setViewportSize(land); await Promise.all(team.map(playing))
check((await chi.role()) === roles[2] && (await an.page.isHidden('#net')), 'Có mạng lại: Chi về đúng vai, ván tiếp tục')

await server.close(); await an.page.waitForSelector('#net:not([hidden])'); server = await serve(port)
await Promise.all(team.map((p) => p.wait(() => online.socket.connected && online.room?.match?.phase === 'playing' && !online.room.pause && !online.link.halted)))
check(JSON.stringify(await Promise.all(team.map((p) => p.role()))) === JSON.stringify(roles) && server.hub.rooms.size === 1, 'Server khởi động lại giữa ván: cả ba tự vào lại phòng cũ, đúng vai cũ')

const other = await binh.ctx.newPage(); other.on('pageerror', (e) => errors.push(e.message)); await other.route('https://fonts.*/**', (r) => r.abort())
await other.goto(`${binh.wire.url}?room=${code}#debug`); await other.waitForFunction(() => window.online?.socket.connected); await other.waitForTimeout(400)
check(!(await other.evaluate(() => online.room)) && !!(await binh.room()), 'Mở thêm tab cùng link: không cướp chỗ của tab đang chơi'); await other.close()

await an.page.click('#pause-btn'); await binh.wait(() => online.room.pause?.waiting[0] === 'An'); check(await an.page.isVisible('#menu') && await an.page.isHidden('#net'), 'An mở menu: cả đội chờ An')
await an.page.click('#stop-btn'); await Promise.all(team.map((p) => p.wait(() => online.room && !online.room.match)))
await an.pick('lab'); await chi.wait(() => online.room.levelId === 'lab')
await an.start(binh, chi); await Promise.all(team.map(playing))
const again = await Promise.all(team.map((p) => p.role()))
check(again.every((r, i) => r !== roles[i]) && new Set(again).size === 3 && await chi.page.evaluate(() => scene.map.id === 'lab'), `Ván sau ở màn khác: ai cũng đổi vai: ${again.join(', ')}`)

await chi.page.click('#pause-btn'); await chi.page.click('#match-leave'); await chi.page.click('#match-leave'); await chi.wait(() => !online.room); await an.wait(() => online.room && !online.room.match)
check((await an.page.textContent('#lobby-msg')).includes('Chi') && (await an.room()).players.length === 2, 'Chi rời phòng: hai người còn lại về phòng chờ, có thông báo')
await an.start(binh); await Promise.all([an, binh].map(playing))
const two = [await an.role(), await binh.role()], used = await an.page.evaluate(() => [online.room.match.slots.length, scene.state.players.length])
check(new Set(two).size === 2 && used.join() === '2,2', `Chơi tiếp với hai người, chế độ COOP_2: ${two.join(', ')}`)
await dung.page.fill('#code-box', code); await dung.page.click('#join-btn'); await dung.wait(() => online.room)
check((await dung.page.textContent('#wait-text')).includes('ván sau') && (await an.room()).match.slots.length === 2, 'Dũng vào giữa ván: ngồi chờ, ván đang chạy không đổi')
await dung.shot('o-wait-pc')
an.wire.cut(); await Promise.all([dung, binh].map((p) => p.wait(() => online.room.hostId !== online.room.players[0].id))); check((await binh.room()).hostId === (await binh.room()).you, 'Chủ phòng mất mạng hơn 10 giây: Bình thành chủ phòng')
an.wire.mend(); await playing(an); check((await an.role()) === two[0] && (await an.room()).hostId === (await an.room()).you, 'An quay lại: đúng vai, nhận lại quyền chủ phòng')

await chi.page.setViewportSize(land); await chi.page.click('#solo-btn'); await chi.wait(() => scene.map.id === 'w1-l01' && !scene.paused && scene.state.tick > 5); await chi.page.keyboard.press('KeyD', { delay: 200 }); await chi.wait(() => scene.state.phase === 'PLAYING')
check(true, 'Chơi thử một mình vẫn chạy từ trang chủ'); await chi.page.click('#pause-btn'); await chi.page.click('#home-btn'); check(await chi.page.isVisible('#home'), 'Về lại được trang chủ')
const overflow = await Promise.all([an, binh, chi, dung].map((p) => p.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))); check(overflow.every(Boolean), 'Không màn hình nào bị tràn ngang')
check(!errors.length, `Không có lỗi JavaScript ${errors.join('; ')}`)
await browser.close(); for (const p of [an, binh, chi, dung]) p.wire.close(); await server.close()
process.exitCode = result.failed ? 1 : 0
