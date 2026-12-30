import { type LevelMap, type Role } from '@trio/game-core'
import { levels, nextLevel, type LevelId } from '@trio/levels'
import { cleanCode, CODE_LENGTH, levelHash, MAX_PLAYERS, PROTOCOL, type Frames, type NoticeCode, type Result, type RoomView, type ServerEvents, type Progress, type Seat } from '@trio/protocol'
import { browserId, CAMPAIGN, keepTeam, progressText, teamPass, type CardOptions } from './progress.ts'
import { io } from 'socket.io-client'
import { Netplay } from './netplay.ts'

/** Phần game mà lớp mạng cần dùng. */
export interface App {
  name: Record<Role, string>
  levelName: Record<LevelId, string>
  portrait(role: Role): HTMLCanvasElement
  show(screen: 'home' | 'lobby' | 'match' | 'solo'): void
  /** Dựng màn với đội hình do server giao; xong khi màn đã tải. */
  openMatch(levelId: LevelId, slots: Role[], me: Role): Promise<void>
  readonly map: LevelMap
  /** Nối cảnh với thế giới do server điều khiển; null là ngắt. */
  setLink(link: Netplay | null, names: Partial<Record<Role, string>> | null): void
  refresh(): void
  closeMenu(): void
  summary(r: Result): HTMLElement[]
  /** `counted`: thắng có được tính vào tiến trình của mình không. */
  winTitle(id: LevelId, counted: boolean): void
  /** Mở bảng chọn màn cho Trưởng phòng; null là đóng. */
  chooseLevel(o: Pick<CardOptions, 'done' | 'open' | 'picked' | 'go' | 'pick'> | null): void
  cue(c: 'join' | 'go'): void
  thumb(id: LevelId): HTMLCanvasElement
  /** Báo khi người chơi mở hay đóng menu, hoặc cầm dọc máy. */
  onBusy(fn: (busy: boolean) => void): void
  /** `next`: đồng ý sang màn kế; không thì chơi lại màn này. */
  onAgain(fn: (next: boolean) => void): void
}
type Saved = Seat & { save?: string }

const $ = <E extends HTMLElement>(id: string) => document.getElementById(id) as E
const ERROR: Record<string, string> = {
  full: 'Phòng đã đủ 3 người.', 'not-found': 'Không tìm thấy phòng này. Kiểm tra lại mã nhé.', 'in-use': 'Ghế này đang được dùng ở một tab khác.',
  'not-host': 'Chỉ Trưởng phòng làm được việc này.', 'not-ready': 'Chưa phải ai cũng sẵn sàng.', owner: 'Không thể mời Trưởng phòng ra khỏi phòng của họ.',
  ask: 'Phòng này cần Trưởng phòng đồng ý thì bạn mới vào được. Đang chờ trả lời…', kicked: 'Trưởng phòng chưa đồng ý cho bạn vào lại phòng này.', 'too-few': 'Cần ít nhất 2 người để bắt đầu.', busy: 'Phòng đang chơi.', 'too-fast': 'Bạn thao tác quá nhanh. Chờ một phút rồi thử lại.',
  'old-client': 'Game vừa có bản mới. Hãy tải lại trang.', 'server-full': 'Máy chủ đang đầy. Thử lại sau ít phút.', locked: 'Màn này chưa mở khóa.', 'just-reset': 'Màn vừa mới làm lại. Chờ vài giây nhé.', offline: 'Chưa kết nối được máy chủ. Thử lại nhé.',
}
const NOTICE: Record<NoticeCode, (name: string) => string> = {
  timeout: (n) => `${n} chưa quay lại nên cả đội về phòng chờ.`, left: (n) => `${n} đã rời phòng nên ván chơi dừng lại.`,
  'load-failed': (n) => `${n || 'Một máy'} chưa tải xong màn. Thử bắt đầu lại nhé.`, stopped: (n) => `${n} đã đưa cả đội về phòng chờ.`, kicked: (n) => `${n} đã được mời ra khỏi phòng.`,
}

const KEY = 'trio.seat'
const read = (s: () => Storage): Saved | null => { try { return JSON.parse(s().getItem(KEY) ?? 'null') as Saved | null } catch { return null } }
const write = (s: () => Storage, v: Saved | null) => { try { if (v) s().setItem(KEY, JSON.stringify(v)); else s().removeItem(KEY) } catch { /* trình duyệt chặn lưu trữ: vẫn chơi được, chỉ không vào lại được sau khi tải lại trang */ } }
const session = () => sessionStorage, local = () => localStorage
const nameKey = 'trio.name'

export function startOnline(app: App) {
  const socket = io((import.meta.env.VITE_SERVER_URL as string | undefined) || location.origin, { auth: { v: PROTOCOL }, transports: ['websocket', 'polling'], tryAllTransports: true, reconnectionDelay: 500, reconnectionDelayMax: 3000 })
  let link: Netplay | null = null, rtt = 100, busy = false, claiming = false, revealed = 0, toastAt = 0
  let seat: Saved | null = null, room: RoomView | null = null, pauseEnd = 0, opened = 0, flash = 0, leaving = 0

  const call = async (event: string, q: object = {}, ms = 8000) => { try { return (await socket.timeout(ms).emitWithAck(event, q)) as { ok: boolean; error?: string } & Partial<Seat> } catch { return { ok: false, error: 'offline' } } }
  const say = (id: 'home-msg' | 'lobby-msg', text: string) => { $(id).textContent = text }
  const url = (code: string | null) => { const u = new URL(location.href); if (code) u.searchParams.set('room', code); else u.searchParams.delete('room'); return u }

  // ---------- Vào và rời phòng ----------
  function keep(s: Saved | null) { seat = s; write(session, s); write(local, s); history.replaceState(null, '', url(s?.code ?? null)) }
  function home(message = '') {
    seat = null; room = null; opened = 0; unlink(); write(session, null); history.replaceState(null, '', url(null))
    app.show('home'); hideMatch(); say('home-msg', message); refresh()
  }
  /** Khóa nút trong lúc chờ để bấm hai lần không tạo hai phòng. */
  async function enter(event: 'room:create' | 'room:join', q: { code?: string }) {
    const name = $<HTMLInputElement>('name').value.trim(), buttons = [...$('home').querySelectorAll('button')]
    try { localStorage.setItem(nameKey, name) } catch { /* bỏ qua */ }
    say('home-msg', socket.connected ? '' : 'Đang chờ máy chủ…'); for (const b of buttons) b.disabled = true
    const r = await call(event, { ...q, name, pass: teamPass(), who: browserId() }, 75_000)
    for (const b of buttons) b.disabled = false
    if (r.ok) { keep({ code: r.code!, token: r.token!, ...(seat?.save ? { save: seat.save } : {}) }); say('home-msg', ''); refresh() } else { seat = null; say('home-msg', ERROR[r.error!] ?? ERROR.offline!) }
  }
  async function resume(s: Saved, sure: boolean) {
    const r = await call('room:resume', { ...s, sure, pass: teamPass(), who: browserId() })
    if (r.ok) keep({ ...s, ...(seat?.save ? { save: seat.save } : {}) })
    return r
  }
  async function back() {
    if (!seat) return
    const r = await resume(seat, true)
    if (r.ok && (busy || document.hidden)) void call('room:away', { away: true })
    if (r.ok || r.error === 'offline') return
    if (r.error === 'too-fast') { setTimeout(back, 5000); return }
    write(local, null); home(r.error === 'kicked' ? KICKED : 'Phòng cũ không còn nữa. Tạo phòng mới nhé.')
  }

  socket.on('connect', () => { void back(); refresh() })
  socket.on('disconnect', () => { if (link) link.halted = true; app.refresh(); refresh() })
  socket.on('connect_error', (e) => { if (e.message === 'old-client') { say('home-msg', ERROR['old-client']!); socket.disconnect() } refresh() })
  socket.on('game:sync', (q: Parameters<ServerEvents['game:sync']>[0]) => {
    if (!room?.match || q.n !== built) return
    const roles = room.match.roles
    if (!link) {
      const { n } = q
      link = new Netplay({ map: app.map, me: roles[room.you]!, send: (t, m) => { if (socket.connected) socket.volatile.emit('game:input', { n, t, m }) }, resync: () => void call('game:resync') })
    }
    link.sync(q.state, rtt)
    // Trạng thái gửi lúc đang dừng chỉ để có cảnh mà vẽ; khi chơi tiếp server gửi lại lần nữa.
    if (room.pause || room.match.phase !== 'playing') { link.frame(0, () => ({ left: false, right: false, jump: false, down: false })); link.halted = true }
    app.setLink(link, Object.fromEntries(room.players.filter((p) => roles[p.id]).map((p) => [roles[p.id]!, p.name])))
  })
  socket.on('game:frames', (q: Frames) => { if (room?.match?.n === q.n) link?.frames(q) })
  socket.on('room:state', (r: RoomView) => {
    if (room && r.players.filter((p) => p.present).length > room.players.filter((p) => p.present).length) app.cue('join')
    if (r.match?.phase === 'playing' && room?.match?.phase === 'loading') app.cue('go')
    if (room && r.hostId !== room.hostId && room.code === r.code) say('lobby-msg', r.hostId === r.you ? 'Bạn là Trưởng phòng từ bây giờ.' : `${nameOf(r, r.hostId)} là Trưởng phòng từ bây giờ.`)
    room = r
    if (link && (r.pause || r.match?.phase !== 'playing')) { link.halted = true; app.refresh() }
    pauseEnd = r.pause ? performance.now() + r.pause.left : 0
    refresh()
    // Server tưởng máy này vắng (mạng vừa nghẽn) trong khi vẫn đang ở đây.
    if (r.pause?.mine && !busy && !document.hidden && built === r.match?.n && r.match.phase === 'playing' && !claiming) { claiming = true; void call('room:away', { away: false }).then(() => { claiming = false }) }
  })
  socket.on('room:save', (save: string) => { seat = { ...(seat ?? { code: '', token: '' }), save }; if (seat.token) keep(seat) })
  socket.on('room:progress', (p: Progress) => keepTeam(p))
  socket.on('room:notice', (n: { code: NoticeCode; name?: string }) => { say('lobby-msg', NOTICE[n.code](n.name ?? '')) })
  socket.on('room:kicked', () => { write(local, null); home(KICKED) })
  socket.on('room:seat', (s: Seat) => { keep({ ...s, ...(seat?.save ? { save: seat.save } : {}) }); say('home-msg', ''); refresh() })
  socket.on('room:denied', () => { if (!room) say('home-msg', ERROR.kicked!) })
  socket.on('room:replaced', () => home('Phòng đang mở ở một tab khác, hoặc bạn đã vắng quá lâu.'))

  // Điện thoại chuyển ứng dụng: báo cho đồng đội biết. Quay lại thì kiểm tra ngay kết nối còn sống không.
  document.addEventListener('visibilitychange', async () => {
    if (document.hidden) { if (room) void call('room:away', { away: true }); return }
    if (busy && socket.connected) return
    if (!socket.connected) { socket.connect(); return }
    if (room && (await call('room:away', { away: false }, 3000)).error === 'offline' && socket.connected) socket.disconnect().connect()
  })

  // Mở menu hay cầm dọc máy giữa ván thì cả đội chờ, giống như vắng mặt.
  app.onBusy((b) => { if (b === busy) return; busy = b; if (room && (!b || (room.match && room.match.phase !== 'results'))) void call('room:away', { away: b }) })
  function hideMatch() { for (const id of ['again-btn', 'stop-btn', 'match-leave', 'toast', 'crew']) $(id).hidden = true; $<HTMLButtonElement>('win-btn').disabled = false; toastAt = 0 }
  const nameOf = (r: RoomView, id: string) => r.players.find((p) => p.id === id)?.name ?? ''
  function unlink() { if (link) { link = null; app.setLink(null, null) } revealed = 0 }
  /** Đo thời gian tin đi và về, để biết nên chạy trước server bao nhiêu. */
  async function ping() { const t = performance.now(); if ((await call('room:ping', {}, 3000)).ok) rtt = Math.min(rtt * 1.5, performance.now() - t) }

  // ---------- Hiển thị ----------
  function refresh() {
    const server = $('server-state')
    server.dataset.on = String(socket.connected)
    if (socket.connected) server.textContent = 'Máy chủ sẵn sàng'
    else if (server.textContent !== WAKING) server.textContent = 'Đang kết nối máy chủ…'
    const me = room?.players.find((p) => p.id === room!.you), match = room?.match && room.match.roles[room.you] ? room.match : null
    const old = read(local)
    $('back-btn').hidden = !!room || !old?.token; if (old) $('back-btn').textContent = `Vào lại phòng ${old.code}`

    // Mất kết nối của chính mình được ưu tiên hơn chuyện chờ đồng đội.
    const cut = !!room && !socket.connected
    const solved = match?.phase === 'results', pause = match && !solved ? room?.pause ?? null : null
    $('net').hidden = !(cut || (pause && !(pause.mine && busy))); $('retry-btn').hidden = !cut
    $('net-stop').hidden = cut || !pause?.waiting.length || room?.hostId !== room?.you
    if (cut) { $('net-title').textContent = 'Mất kết nối'; $('net-text').textContent = 'Đang thử kết nối lại. Chỗ của bạn vẫn được giữ.' }
    else if (pause && !pause.waiting.length) { $('net-title').textContent = 'Đủ người rồi!'; $('net-text').textContent = `Chơi tiếp sau ${Math.max(1, Math.ceil((pauseEnd - performance.now()) / 1000))} giây.` }
    else if (pause) {
      const s = Math.max(0, Math.ceil((pauseEnd - performance.now()) / 1000))
      $('net-title').textContent = pause.mine ? 'Đang vào lại ván…' : `Đang chờ ${pause.waiting.join(' và ')} quay lại`; $('net-text').textContent = `Nếu không quay lại, cả đội về phòng chờ sau ${s} giây.`
      $('menu-wait').textContent = pause.mine ? `Cả đội đang chờ bạn. Còn ${s} giây.` : ''
    }
    if (!pause) $('menu-wait').textContent = ''
    drawAsks()
    // Hộp hỏi lại chỉ đóng khi mình thôi làm Trưởng phòng hoặc người kia đã đi.
    if (!room || !me || room.hostId !== room.you || !room.players.some((p) => p.id === target)) { target = ''; $('confirm').hidden = true }
    if (choosing && (!room || room.match || room.hostId !== room.you)) { choosing = false; app.chooseLevel(null) }
    if (!room || !me) return
    const host = room.hostId === room.you, here = room.players.filter((p) => p.present).length
    if (match) {
      if (opened !== match.n) {
        opened = match.n; say('lobby-msg', ''); unlink(); app.closeMenu(); void ping()
        for (const id of ['net-stop', 'again-btn', 'match-leave', 'stop-btn']) $(id).blur()
        const { n } = match, mine = match.roles[room.you]!
        app.show('match')
        void app.openMatch(match.levelId, match.slots, mine).then(() => { built = n; refresh() })
      } else if (built === match.n && socket.connected && readyFor !== `${socket.id}:${match.n}`) {
        // Báo một lần cho mỗi kết nối: server mới khởi động lại chưa biết máy này đã tải xong.
        readyFor = `${socket.id}:${match.n}`
        void call('game:ready', { n: match.n, hash: levelHash(levels[match.levelId]) }).then((r) => {
          if (r.error === 'old-client') tooOld = true; else if (!r.ok) readyFor = ''
          refresh()
        })
      }
      drawMatch(room, match, host)
      return
    }
    opened = built = 0; readyFor = ''; unlink()
    app.show('lobby'); hideMatch()
    $('code').textContent = room.code
    const slots = $('slots'), look = JSON.stringify([room.players, host, room.match?.roles, room.levelId])
    if (slots.dataset.look !== look) { slots.dataset.look = look; slots.replaceChildren(...Array.from({ length: MAX_PLAYERS }, (_, i) => {
      const p = room!.players[i], li = document.createElement('li'), name = document.createElement('b'), note = document.createElement('span'), boss = p?.id === room!.hostId
      li.dataset.state = !p ? 'empty' : p.present ? 'on' : 'off'; li.dataset.ready = String(!!p?.ready && !room!.match)
      name.textContent = p ? p.name : i === 2 ? 'Người thứ ba' : 'Đang chờ…'
      note.textContent = !p ? (i === 2 ? 'Có thì vui hơn, không bắt buộc' : 'Gửi mã phòng cho bạn bè') : [p.id === room!.you && 'Bạn', boss && 'Trưởng phòng', `Xong ${p.done} màn`, !p.present ? 'Mất kết nối' : room!.match ? (room!.match.roles[p.id] ? 'Đang chơi' : 'Chờ ván sau') : boss ? '' : p.ready ? 'Sẵn sàng' : 'Chưa sẵn sàng'].filter(Boolean).join(', ')
      li.append(name, note)
      if (host && p && p.id !== room!.you) {
        li.append(kickButton(p.id, p.name))
      }
      return li
    })) }
    const boss = nameOf(room, room.hostId), number = CAMPAIGN.indexOf(room.levelId) + 1, picked = $('picked')
    $('level-progress').textContent = `${progressText(room.done)}${host ? '' : ` (theo ${boss})`}`
    if (picked.dataset.level !== room.levelId) {
      picked.dataset.level = room.levelId
      const text = document.createElement('p'), small = document.createElement('span'), big = document.createElement('b')
      small.textContent = 'Màn đang chọn'; big.textContent = app.levelName[room.levelId]; text.append(small, big); picked.replaceChildren(app.thumb(room.levelId), text)
    }
    $('pick-btn').hidden = !host || !!room.match
    const guests = room.players.filter((p) => p.guest && p.present), others = guests.filter((p) => p.id !== room!.you).map((p) => p.name).join(' và ')
    const can = room.open.includes(room.levelId)
    $('guest-note').textContent = host ? (!can ? 'Bạn chưa mở màn này. Hãy chọn màn khác.' : others ? `${others} chưa mở màn này: chơi cùng được, nhưng thắng không tính cho ${others}.` : '') : me.guest ? 'Bạn chưa mở màn này: chơi cùng được, nhưng thắng không tính vào tiến trình của bạn.' : ''
    const start = $<HTMLButtonElement>('start-btn'), late = room.players.filter((p) => p.present && !p.ready).map((p) => p.name)
    start.hidden = !host; start.disabled = here < 2 || !!room.match || !!late.length || !can
    start.textContent = here < 2 ? 'Cần thêm 1 người' : room.match ? 'Phòng đang chơi' : late.length ? `Chờ ${late.join(' và ')} sẵn sàng` : `Bắt đầu ${number ? `màn ${number}` : 'Sân tập'} với ${here} người`
    const ready = $('ready-btn'); ready.hidden = host || !!room.match; ready.setAttribute('aria-pressed', String(me.ready)); ready.textContent = me.ready ? 'Đã sẵn sàng (bấm để đổi ý)' : 'SẴN SÀNG'
    $('wait-text').hidden = host; $('wait-text').textContent = room.match ? 'Phòng đang chơi dở. Bạn sẽ vào từ ván sau.' : me.ready ? `Chờ ${boss} bắt đầu…` : `${boss} chọn màn, bạn bấm Sẵn sàng.`
  }
  let target = '', choosing = false
  /** Bấm thì hỏi lại trước, tránh lỡ tay. Quyền do server kiểm tra lại. */
  function kickButton(id: string, name: string) {
    const out = document.createElement('button'); out.textContent = 'Mời ra'; out.className = 'kick'; out.setAttribute('aria-label', `Mời ${name} ra khỏi phòng`)
    out.onclick = () => {
      target = id; $('confirm-title').textContent = `Mời ${name} ra khỏi phòng?`
      $('confirm-text').textContent = room?.match?.roles[id] && room.match.phase !== 'results' ? 'Ván đang chơi sẽ dừng và cả đội về phòng chờ. Người này về trang chủ, chỉ vào lại được khi bạn đồng ý.' : 'Người này sẽ về trang chủ, và chỉ vào lại được khi bạn đồng ý.'
      $('confirm').hidden = false; $('confirm-no').focus()
    }
    return out
  }
  /** Danh sách thành viên trong menu lúc đang chơi, chỉ Trưởng phòng mới có. */
  function drawCrew(r: RoomView, host: boolean) {
    const box = $('crew'), others = host ? r.players.filter((p) => p.id !== r.you) : [], look = JSON.stringify([host, others.map((p) => [p.id, p.name, p.present])])
    box.hidden = !host || !others.length
    if (box.dataset.look === look) return
    box.dataset.look = look
    box.replaceChildren(...others.map((p) => { const li = document.createElement('li'), name = document.createElement('span'); name.textContent = p.present ? p.name : `${p.name} (mất kết nối)`; li.append(name, kickButton(p.id, p.name)); return li }))
  }
  /** Lời xin vào lại của người từng bị mời ra; hiện ở mọi màn hình của Trưởng phòng, kể cả giữa ván. */
  function drawAsks() {
    const box = $('asks'), list = room?.asks ?? [], look = JSON.stringify(list)
    box.hidden = !list.length
    if (box.dataset.look === look) return
    box.dataset.look = look
    box.replaceChildren(...list.map((a) => {
      const li = document.createElement('li'), text = document.createElement('span'); text.textContent = `${a.name} xin vào lại phòng`; li.append(text)
      for (const [label, yes] of [['Cho vào', true], ['Không', false]] as const) {
        const b = document.createElement('button'); b.textContent = label; if (yes) b.className = 'main'
        b.onclick = async () => { const r = await call('room:answer', { id: a.id, yes }); if (!r.ok) say('lobby-msg', ERROR[r.error!] ?? '') }
        li.append(b)
      }
      return li
    }))
  }
  const POOL = { fire: 'lửa', water: 'nước', acid: 'axít' }
  let redoEnd = 0, tip = '', tipEnd = 0
  let shownResult = 0, readyFor = '', built = 0, tooOld = false

  function drawMatch(r: RoomView, match: NonNullable<RoomView['match']>, host: boolean) {
    const mine = match.roles[r.you]!
    if ($('match').dataset.role !== mine) { $('match').dataset.role = mine; $('match-me').replaceChildren(app.portrait(mine)) }
    $('match-title').textContent = `Bạn là ${app.name[mine]}, lội được hồ ${POOL[mine]}`
    $('match-team').replaceChildren(...r.players.filter((p) => match.roles[p.id]).map((p) => {
      const li = document.createElement('li'); li.dataset.role = match.roles[p.id]!
      li.textContent = `${app.name[match.roles[p.id]!]}: ${p.id === r.you ? 'bạn' : p.name}`
      return li
    }))
    $('match-state').textContent = tooOld ? ERROR['old-client']! : match.phase === 'loading' ? 'Đang chờ mọi máy tải xong màn…' : `${levels[match.levelId].name}, ván ${match.n}`
    // Đủ máy rồi thì để bảng nhận vai thêm một chút cho kịp đọc.
    if (match.phase === 'loading') revealed = 0; else if (!revealed) revealed = performance.now()
    $('match').hidden = match.phase !== 'loading' && !!link && performance.now() - revealed > 1800
    for (const id of ['again-btn', 'match-leave']) $(id).hidden = false
    drawCrew(r, host)
    $('stop-btn').hidden = !host

    // Báo ngắn trước khi cả đội trở về đầu màn.
    if (r.restart && !redoEnd) redoEnd = performance.now() + r.restart.left
    if (!r.restart) redoEnd = 0
    const asked = r.restart ? `${r.restart.by} chơi lại màn, bắt đầu sau ${Math.max(1, Math.ceil((redoEnd - performance.now()) / 1000))}…` : performance.now() < tipEnd ? tip : ''
    const slow = link?.stalled ? 'Mạng đang chậm…' : ''
    toastAt = asked || link ? 1 : 0
    $('toast').hidden = !(asked || slow) || match.phase === 'results'; if (asked || slow) $('toast').textContent = slow || asked

    $('win').hidden = match.phase !== 'results'
    if (match.phase === 'results') {
      app.closeMenu(); $('match').hidden = true
      if (shownResult !== match.n) { shownResult = match.n; app.winTitle(match.levelId, !r.players.find((p) => p.id === r.you)!.guest); $('win-text').replaceChildren(...app.summary(match.result!)) }
      const here = r.players.filter((p) => p.present).length
      const again = $<HTMLButtonElement>('win-btn'); again.textContent = here < 2 ? 'Cần thêm 1 người' : 'Chơi lại, đổi vai'; again.disabled = here < 2 || !r.open.includes(r.levelId)
      // Ai trong đội cũng có nút này; server chỉ chuyển màn khi tất cả đã bấm.
      const next = $<HTMLButtonElement>('win-next'), agreed = r.agree.includes(r.you), names = (l: typeof r.players) => l.map((p) => p.name).join(' và ')
      const others = r.players.filter((p) => match.roles[p.id] && p.id !== r.you), gone = others.filter((p) => !p.present), left = others.filter((p) => !r.agree.includes(p.id)), ready = others.filter((p) => r.agree.includes(p.id))
      next.hidden = !nextLevel[match.levelId] || !r.open.includes(nextLevel[match.levelId]!); next.disabled = agreed || here < 2; next.textContent = agreed ? 'BẠN ĐÃ ĐỒNG Ý' : 'MÀN TIẾP THEO'; again.classList.toggle('main', next.hidden)
      again.hidden = $('win-lobby').hidden = !host
      $('win-wait').hidden = false
      $('win-wait').textContent = here < 2 ? 'Cần ít nhất 2 người để chơi tiếp.' : gone.length ? `Đang chờ ${names(gone)} quay lại…` : next.hidden ? (host ? '' : `Chờ ${r.players.find((p) => p.id === r.hostId)?.name} chọn ván tiếp theo…`)
        : agreed ? `Chờ ${names(left)} đồng ý…` : ready.length ? `${names(ready)} đã sẵn sàng, đang chờ bạn.` : 'Cả đội cùng bấm thì sang màn mới.'
    }
  }

  // ---------- Nút bấm ----------
  const nameBox = $<HTMLInputElement>('name'), codeBox = $<HTMLInputElement>('code-box')
  try { nameBox.value = localStorage.getItem(nameKey) ?? '' } catch { /* bỏ qua */ }
  const join = () => {
    const code = cleanCode(codeBox.value); codeBox.value = code
    if (code.length !== CODE_LENGTH) { say('home-msg', `Mã phòng có ${CODE_LENGTH} ký tự.`); codeBox.focus(); return }
    void enter('room:join', { code })
  }
  $('create-btn').onclick = () => void enter('room:create', {})
  $('join-btn').onclick = join
  codeBox.onkeydown = (e) => { if (e.key === 'Enter') { codeBox.blur(); join() } }
  nameBox.onkeydown = (e) => { if (e.key === 'Enter') nameBox.blur() }
  $('back-btn').onclick = async () => {
    const old = read(local); if (!old) return
    const r = await resume(old, false)
    if (!r.ok) { if (r.error === 'not-found') write(local, null); say('home-msg', r.error === 'not-found' ? 'Phòng cũ không còn nữa. Tạo phòng mới nhé.' : ERROR[r.error!] ?? ERROR.offline!); refresh() }
  }
  app.onAgain((next) => void (next ? call('room:next', { n: room?.match?.n ?? 0 }) : call('room:start')))
  $('win-lobby').onclick = () => void call('room:stop')
  $('again-btn').onclick = async () => { app.closeMenu(); const r = await call('game:restart'); if (!r.ok) { tip = ERROR[r.error!] ?? ERROR.offline!; tipEnd = performance.now() + 2500; refresh() } }
  $('start-btn').onclick = async () => { say('lobby-msg', ''); const r = await call('room:start'); if (!r.ok) say('lobby-msg', ERROR[r.error!] ?? ERROR.offline!) }
  $('ready-btn').onclick = async () => { if (!room) return; const r = await call('room:ready', { ready: !room.players.find((p) => p.id === room!.you)?.ready, levelId: room.levelId }); if (!r.ok) say('lobby-msg', ERROR[r.error!] ?? ERROR.offline!) }
  $('pick-btn').onclick = () => {
    if (!room) return
    const { open, done, levelId } = room; choosing = true
    app.chooseLevel({ done, open: (id) => open.includes(id), picked: levelId, go: 'Tới lượt', pick: async (id) => {
      choosing = false; app.chooseLevel(null); say('lobby-msg', '')
      const r = await call('room:level', { levelId: id }); if (!r.ok) say('lobby-msg', ERROR[r.error!] ?? ERROR.offline!)
    } })
  }
  $('confirm-no').onclick = () => { target = ''; $('confirm').hidden = true }
  $('confirm-yes').onclick = async () => { const id = target; target = ''; $('confirm').hidden = true; if (id) { const r = await call('room:kick', { id }); if (!r.ok) say('lobby-msg', ERROR[r.error!] ?? ERROR.offline!) } }
  $('stop-btn').onclick = $('net-stop').onclick = () => void call('room:stop')
  $('retry-btn').onclick = () => { socket.disconnect().connect() }
  for (const id of ['leave-btn', 'match-leave']) $(id).onclick = async () => {
    // Rời giữa ván làm cả đội dừng, nên hỏi lại một lần.
    if (id === 'match-leave' && performance.now() - leaving > 4000) { leaving = performance.now(); $(id).textContent = 'Bấm lần nữa để rời'; setTimeout(() => { $(id).textContent = 'Rời phòng' }, 4000); return }
    await call('room:leave', {}, 3000); write(local, null); home()
  }
  const told = (text: string) => { $('copy-btn').textContent = text; clearTimeout(flash); flash = window.setTimeout(() => { $('copy-btn').textContent = 'Sao chép link' }, 1800) }
  $('copy-btn').onclick = async () => {
    const link = url(seat!.code).href
    try { await navigator.clipboard.writeText(link); told('Đã sao chép') } catch {
      // Mở qua http trong mạng nhà thì trình duyệt không cho dùng clipboard mới.
      const t = document.createElement('textarea'); t.value = link; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select()
      const ok = document.execCommand('copy'); t.remove(); told(ok ? 'Đã sao chép' : 'Máy không cho sao chép')
    }
  }
  $('share-btn').hidden = !navigator.share
  $('share-btn').onclick = () => { navigator.share({ title: 'Tí Tách Xèo', text: `Vào chơi cùng mình, mã phòng ${seat!.code}`, url: url(seat!.code).href }).catch(() => {}) }

  setInterval(() => { if (room?.pause || revealed || toastAt) refresh() }, 250)
  setInterval(() => { if (socket.connected && !document.hidden) void ping() }, 5000)
  // Máy chủ miễn phí ngủ khi không ai chơi, mất khoảng một phút để thức.
  setTimeout(() => { if (!socket.connected) $('server-state').textContent = WAKING }, 4000)

  // ---------- Mở trang ----------
  const invited = cleanCode(new URL(location.href).searchParams.get('room') ?? ''), mine = read(session), last = read(local)
  app.show('home')
  if (mine?.token && (!invited || invited === mine.code)) seat = mine // `connect` sẽ vào lại
  else if (invited) {
    codeBox.value = invited; $('home').classList.add('invited')
    if (last?.token && last.code === invited) void resume(last, false)
  }
  refresh()
  return { socket, get room() { return room }, get link() { return link }, get rtt() { return rtt } }
}
const WAKING = 'Đang đánh thức máy chủ, có thể mất khoảng một phút…'
const KICKED = 'Bạn đã bị Trưởng phòng mời ra khỏi phòng.'
