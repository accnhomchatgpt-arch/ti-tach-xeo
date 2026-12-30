// Quyền Trưởng phòng trong trình duyệt thật: mời ra, xin vào lại, chọn màn, sẵn sàng, chuyển quyền, và cố giả mạo.
import { sealPass } from '../apps/server/src/save.ts'
import { CAMPAIGN } from '../packages/levels/progress.ts'
import { browser, check, errors, person, result, serve } from './table.mjs'
const server = await serve(0, false), { port } = server, land = { width: 800, height: 360 }
const [an, binh, chi, dung] = await Promise.all(['An', 'Bình', 'Chi', 'Dũng'].map((n) => person(port, n, land))), team = [an, binh, chi]
const text = (p, id) => p.page.textContent(id), shown = (p, id) => p.page.isVisible(id), each = (f, arg, who = team) => Promise.all(who.map((p) => p.wait(f, arg)))
const playing = (who = team) => each(() => online.room?.match?.phase === 'playing' && online.link && !online.link.halted && !online.room.pause, null, who)
/** Tiến trình do chính server ký, như người đã chơi tới đó. */
const has = async (p, k) => { const done = CAMPAIGN.slice(0, k); await p.page.evaluate((v) => { localStorage['trio.pass'] = v }, JSON.stringify({ pass: sealPass(done, 'thu-nghiem'), done })) }
const join = async (p, code) => { await p.page.fill('#name', p.name); await p.page.fill('#code-box', code); await p.page.click('#join-btn') }
const kick = (p, who) => p.page.click(`#slots li:has(b:text-is("${who}")) .kick`)

for (const p of [an, binh, chi, dung]) await p.open(); await has(an, 30); await has(chi, 5); await has(binh, 8)
await an.page.fill('#name', 'An'); await an.page.click('#create-btn'); await an.wait(() => online.room); const { code } = await an.room()
for (const p of [binh, chi]) { await join(p, code); await p.wait(() => online.room) } await an.wait(() => online.room.players.length === 3)
check(await shown(an, '#pick-btn') && await shown(an, '#start-btn') && (await an.page.$$('.kick')).length === 2 && !(await shown(binh, '#pick-btn')) && !(await shown(binh, '#start-btn')) && !(await binh.page.$$('.kick')).length, 'Chỉ Trưởng phòng có nút CHỌN MÀN, Bắt đầu, Mời ra'); await an.shot('h-host'); await binh.shot('h-member')

// Chọn màn và sẵn sàng
await an.page.click('#pick-btn'); const cards = await an.page.$$eval('#levels-grid .level', (l) => l.map((b) => !b.disabled)); await an.shot('h-pick'); check(cards.filter(Boolean).length === 32 && !cards.at(-1), 'Bảng chọn màn: đúng 31 màn và Sân tập mà Trưởng phòng đã mở, còn lại khóa')
await an.page.click('#levels-grid [data-level="theater"]'); await each(() => online.room.levelId === 'theater' && document.querySelector('#picked').textContent.includes('Nhà Hát')); check((await text(chi, '#guest-note')).startsWith('Bạn chưa mở') && (await text(an, '#guest-note')).startsWith('Bình và Chi chưa mở'), 'Trưởng phòng chọn màn 26: cả ba máy cùng thấy; ai chưa mở thì được báo trước')
await an.pick('relay'); check(await an.page.isDisabled('#start-btn') && (await text(an, '#start-btn')) === 'Chờ Bình và Chi sẵn sàng', 'Chưa ai sẵn sàng: nút Bắt đầu bị khóa và ghi rõ đang chờ ai')
await binh.page.click('#ready-btn'); await an.wait(() => document.querySelector('#start-btn').textContent === 'Chờ Chi sẵn sàng'); await an.pick('temple'); await binh.wait(() => document.querySelector('#ready-btn').getAttribute('aria-pressed') === 'false'); check(true, 'Trưởng phòng đổi màn: Bình phải báo sẵn sàng lại')
const lies = await binh.page.evaluate(async () => { online.room.hostId = online.room.you; const ids = online.room.players.map((p) => p.id), out = []; for (const [e, q] of [['room:kick', { id: ids[2] }], ['room:kick', { id: ids[0] }], ['room:level', { levelId: 'relay' }], ['room:start', { hostId: ids[1] }], ['room:stop', {}], ['room:answer', { id: '1', yes: true }]]) out.push((await online.socket.emitWithAck(e, q)).error); return out })
check(lies.every((e) => e === 'not-host') && (await an.room()).players.length === 3 && (await an.room()).levelId === 'temple', 'Bình sửa dữ liệu trên máy để tự nhận là Trưởng phòng: server từ chối cả 6 lệnh')
await an.start(binh, chi); await playing(); check(new Set(await Promise.all(team.map((p) => p.page.evaluate(() => `${online.room.match.n} ${scene.map.id}`)))).size === 1, 'Đủ người sẵn sàng: cả ba vào cùng một màn')

// Mời ra
await an.page.click('#pause-btn'); await an.page.click('#stop-btn'); await each(() => !online.room.match && !document.querySelector('#lobby').hidden)
await kick(an, 'Bình'); check(await shown(an, '#confirm') && (await text(an, '#confirm-title')) === 'Mời Bình ra khỏi phòng?', 'Bấm Mời ra: có hộp thoại hỏi lại'); await an.shot('h-confirm'); await an.page.click('#confirm-no'); await an.page.waitForTimeout(300); check((await an.room()).players.length === 3 && !(await shown(an, '#confirm')), 'Bấm Thôi: không ai bị mời ra')
await kick(an, 'Bình'); await an.page.click('#confirm-yes'); await binh.wait(() => !online.room && !document.querySelector('#home').hidden); check((await text(binh, '#home-msg')) === 'Bạn đã bị Trưởng phòng mời ra khỏi phòng.' && (await an.room()).players.length === 2 && !(await shown(binh, '#back-btn')), 'Bình về trang chủ, thấy đúng thông báo, không còn nút vào lại phòng cũ'); await binh.shot('h-kicked')
check((await text(chi, '#lobby-msg')).includes('Bình đã được mời ra'), 'Chi được báo Bình đã bị mời ra')
await binh.page.reload(); await binh.page.waitForFunction(() => window.online?.socket.connected); await binh.page.waitForTimeout(500); check(!(await binh.room()) && (await binh.page.evaluate(() => JSON.parse(localStorage['trio.pass']).done.length)) === 8, 'Bình tải lại trang: không tự vào lại, tiến trình cá nhân vẫn nguyên 8 màn')
// Xin vào lại
await join(binh, code); await an.wait(() => !document.querySelector('#asks').hidden); check((await text(binh, '#home-msg')).includes('Đang chờ trả lời') && !(await shown(chi, '#asks')) && (await an.room()).players.length === 2, 'Bình nhập lại mã: phải chờ, chỉ Trưởng phòng thấy lời xin'); await an.shot('h-ask'); await binh.shot('h-asking')
await an.page.click('#asks button:text-is("Không")'); await binh.wait(() => document.querySelector('#home-msg').textContent.includes('chưa đồng ý')); await binh.page.click('#join-btn'); await binh.wait(() => !document.querySelector('#join-btn').disabled); check(!(await binh.room()) && !(await shown(an, '#asks')), 'Từ chối: Bình được báo, xin dồn dập cũng không làm phiền Trưởng phòng')
await join(dung, code); await dung.wait(() => online.room || document.querySelector('#home-msg').textContent.includes('Trưởng phòng')); check(!(await dung.room()), 'Dũng dùng chung mạng với Bình: cũng phải hỏi Trưởng phòng'); await an.page.click('#asks .main'); await dung.wait(() => online.room?.players.length === 3); check(await shown(dung, '#lobby') && (await dung.page.evaluate(() => !!JSON.parse(localStorage['trio.seat']).token)), 'Trưởng phòng cho vào: Dũng vào thẳng phòng chờ')
await dung.page.reload(); await dung.wait(() => window.online?.room?.players.length === 3); check(true, 'Dũng tải lại trang: vào lại đúng ghế')
await dung.shot('h-lobby-3')

// Mời ra người đang mất mạng, rồi người đó có mạng lại
chi.wire.cut(); await an.wait(() => online.room.players.some((p) => !p.present)); await kick(an, 'Chi'); await an.page.click('#confirm-yes'); await an.wait(() => online.room.players.length === 2); chi.wire.mend(); await chi.wait(() => !online.room && document.querySelector('#home-msg').textContent.includes('bị Trưởng phòng mời ra')); check(true, 'Chi bị mời ra lúc mất mạng: có mạng lại thì về trang chủ với đúng thông báo')
// Chuyển quyền
an.wire.cut(); await dung.wait(() => online.room.hostId === online.room.you); check(await shown(dung, '#pick-btn') && (await text(dung, '#lobby-msg')) === 'Bạn là Trưởng phòng từ bây giờ.', 'An mất mạng hơn 10 giây: Dũng giữ quyền thay, có thông báo')
check((await dung.page.evaluate(() => online.socket.emitWithAck('room:kick', { id: online.room.players[0].id }))).error === 'owner', 'Người giữ quyền thay không mời được Trưởng phòng thật ra')
an.wire.mend(); await an.wait(() => online.socket.connected && online.room.hostId === online.room.you); await dung.wait(() => online.room.hostId !== online.room.you); check(await dung.page.isHidden('#pick-btn') && await shown(an, '#pick-btn'), 'An quay lại: nhận lại quyền, máy Dũng ẩn các nút')
await an.pick('theater'); await an.page.click('#leave-btn'); await dung.wait(() => online.room.players.length === 1); check((await dung.room()).hostId === (await dung.room()).you && (await dung.room()).levelId === 'temple' && await shown(dung, '#pick-btn'), 'An rời phòng: Dũng thành Trưởng phòng hẳn, màn đang chọn lùi về màn Dũng đã mở')
// Mời ra ngay giữa ván: An vào lại làm thành viên, Dũng đang là Trưởng phòng
await join(an, code); await dung.wait(() => !document.querySelector('#asks').hidden); await dung.page.click('#asks button:text-is("Cho vào")'); await dung.wait(() => online.room.players.length === 2); await dung.start(an); await playing([an, dung])
check(!(await an.page.$$('#crew .kick')).length && (await an.page.evaluate(() => online.socket.emitWithAck('room:kick', { id: online.room.players.find((p) => p.id !== online.room.you).id }))).error === 'not-host', 'Giữa ván, thành viên không có nút Mời ra và server từ chối lệnh của họ')
await dung.page.click('#pause-btn'); await dung.page.click('#crew li:has-text("An") .kick'); check(await shown(dung, '#confirm'), 'Giữa ván, Trưởng phòng bấm Mời ra: có hộp thoại hỏi lại'); await dung.shot('h-kick-match'); await dung.page.click('#confirm-yes')
await an.wait(() => !online.room && !document.querySelector('#home').hidden); await dung.wait(() => online.room.players.length === 1 && !online.room.match && !document.querySelector('#lobby').hidden)
const after = await an.page.evaluate(async () => (await Promise.all([['game:restart', {}], ['room:ready', { ready: true }], ['room:level', { levelId: 'temple' }]].map((q) => online.socket.emitWithAck(...q)))).map((r) => r.ok))
check(after.every((ok) => !ok) && (await dung.room()).players.length === 1, 'Người bị mời ra giữa ván về màn hình chính, mọi lệnh gửi tới phòng cũ đều bị từ chối')
check(!errors.length, `Không có lỗi JavaScript ${errors.join('; ')}`)
await browser.close(); for (const p of [an, binh, chi, dung]) p.wire.close(); await server.close(); process.exit(result.failed ? 1 : 0)
