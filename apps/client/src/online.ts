import { type LevelMap, type Role } from '@trio/game-core'
import { levels, nextLevel, type LevelId } from '@trio/levels'
import { cleanCode, CODE_LENGTH, levelHash, MAX_PLAYERS, PROTOCOL, type Frames, type NoticeCode, type Result, type RoomView, type ServerEvents, type Progress, type Seat } from '@trio/protocol'
import { CAMPAIGN, keepTeam, levelCards, progressText, teamPass } from './progress.ts'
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
  winTitle(id: LevelId): void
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
  'not-host': 'Chỉ chủ phòng làm được việc này.', 'too-few': 'Cần ít nhất 2 người để bắt đầu.', busy: 'Phòng đang chơi.', 'too-fast': 'Bạn thao tác quá nhanh. Chờ một phút rồi thử lại.',
  'old-client': 'Game vừa có bản mới. Hãy tải lại trang.', 'server-full': 'Máy chủ đang đầy. Thử lại sau ít phút.', locked: 'Màn này chưa mở khóa.', offline: 'Chưa kết nối được máy chủ. Thử lại nhé.',
}
const NOTICE: Record<NoticeCode, (name: string) => string> = {
  timeout: (n) => `${n} chưa quay lại nên cả đội về phòng chờ.`, left: (n) => `${n} đã rời phòng nên ván chơi dừng lại.`,
  'load-failed': (n) => `${n || 'Một máy'} chưa tải xong màn. Thử bắt đầu lại nhé.`, stopped: (n) => `${n} đã đưa cả đội về phòng chờ.`,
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
    const r = await call(event, { ...q, name, pass: teamPass() }, 75_000)
    for (const b of buttons) b.disabled = false
    if (r.ok) { keep({ code: r.code!, token: r.token!, ...(seat?.save ? { save: seat.save } : {}) }); say('home-msg', ''); refresh() } else { seat = null; say('home-msg', ERROR[r.error!] ?? ERROR.offline!) }
  }
  async function resume(s: Saved, sure: boolean) {
    const r = await call('room:resume', { ...s, sure, pass: teamPass() })
    if (r.ok) keep({ ...s, ...(seat?.save ? { save: seat.save } : {}) })
    return r
  }
  async function back() {
    if (!seat) return
    const r = await resume(seat, true)
    if (r.ok && (busy || document.hidden)) void call('room:away', { away: true })
    if (r.ok || r.error === 'offline') return
    if (r.error === 'too-fast') { setTimeout(back, 5000); return }
    write(local, null); home('Phòng cũ không còn nữa. Tạo phòng mới nhé.')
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
  function hideMatch() { for (const id of ['vote-btn', 'stop-btn', 'match-leave', 'toast']) $(id).hidden = true; $<HTMLButtonElement>('win-btn').disabled = false; toastAt = 0 }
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
    if (!room || !me) return
    const host = room.hostId === room.you, here = room.players.filter((p) => p.present).length
    if (match) {
      if (opened !== match.n) {
        opened = match.n; say('lobby-msg', ''); unlink(); app.closeMenu(); void ping()
        for (const id of ['net-stop', 'vote-btn', 'match-leave', 'stop-btn']) $(id).blur()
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
    $('slots').replaceChildren(...Array.from({ length: MAX_PLAYERS }, (_, i) => {
      const p = room!.players[i], li = document.createElement('li'), name = document.createElement('b'), note = document.createElement('span')
      li.dataset.state = !p ? 'empty' : p.present ? 'on' : 'off'
      name.textContent = p ? p.name : i === 2 ? 'Người thứ ba' : 'Đang chờ…'
      note.textContent = !p ? (i === 2 ? 'Có thì vui hơn, không bắt buộc' : 'Gửi mã phòng cho bạn bè') : [p.id === room!.you && 'Bạn', p.id === room!.hostId && 'Chủ phòng', `Xong ${p.done} màn`, p.present ? (room!.match ? (room!.match.roles[p.id] ? 'Đang chơi' : 'Chờ ván sau') : 'Sẵn sàng') : 'Mất kết nối'].filter(Boolean).join(', ')
      li.append(name, note)
      return li
    }))
    const slow = room.players.filter((p) => p.present && p.done === room!.done.length), ahead = room.players.some((p) => p.present && p.done > room!.done.length)
    // Tiến trình cả đội tính theo người mới nhất, nên nói rõ là đang theo ai.
    $('level-progress').textContent = `${progressText(room.done)}${ahead && slow.length ? `, tính theo ${slow.map((p) => p.name).join(' và ')}` : ''}`
    const strip = $('level-row'), look = `${room.levelId} ${host} ${!!room.match} ${room.done.length} ${room.open.length}`
    if (strip.dataset.look !== look) { strip.dataset.look = look; const was = strip.scrollLeft; strip.replaceChildren(...levelCards({
      ids: Object.keys(levels) as LevelId[], done: room.done, open: (id) => room!.open.includes(id), picked: room.levelId, name: (id) => app.levelName[id], thumb: app.thumb, frozen: !host || !!room.match, go: 'Tới lượt',
      pick: async (levelId) => { const r = await call('room:level', { levelId }); if (!r.ok) say('lobby-msg', ERROR[r.error!] ?? '') } })); strip.scrollLeft = was; strip.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }) }
    const start = $<HTMLButtonElement>('start-btn')
    start.hidden = !host; start.disabled = here < 2 || !!room.match; start.textContent = here < 2 ? 'Cần thêm 1 người' : `Bắt đầu ${CAMPAIGN.includes(room.levelId) ? `màn ${CAMPAIGN.indexOf(room.levelId) + 1}` : 'Sân tập'} với ${here} người`
    $('wait-text').hidden = host; $('wait-text').textContent = room.match ? 'Phòng đang chơi dở. Bạn sẽ vào từ ván sau.' : `Chờ ${room.players.find((p) => p.id === room!.hostId)?.name} bắt đầu…`
  }
  const POOL = { fire: 'lửa', water: 'nước', acid: 'axít' }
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
    for (const id of ['vote-btn', 'match-leave']) $(id).hidden = false
    $('stop-btn').hidden = !host

    const asked = r.restart.length ? `${r.restart.join(' và ')} muốn chơi lại màn. Đồng ý thì mở menu và bấm “Đề nghị chơi lại màn”.` : ''
    const slow = link?.stalled ? 'Mạng đang chậm…' : ''
    toastAt = asked || link ? 1 : 0
    $('toast').hidden = !(asked || slow) || match.phase === 'results'; if (asked || slow) $('toast').textContent = slow || asked

    $('win').hidden = match.phase !== 'results'
    if (match.phase === 'results') {
      app.closeMenu(); $('match').hidden = true
      if (shownResult !== match.n) { shownResult = match.n; app.winTitle(match.levelId); $('win-text').replaceChildren(...app.summary(match.result!)) }
      const here = r.players.filter((p) => p.present).length
      const again = $<HTMLButtonElement>('win-btn'); again.textContent = here < 2 ? 'Cần thêm 1 người' : 'Chơi lại, đổi vai'; again.disabled = here < 2
      // Ai trong đội cũng có nút này; server chỉ chuyển màn khi tất cả đã bấm.
      const next = $<HTMLButtonElement>('win-next'), agreed = r.agree.includes(r.you), names = (l: typeof r.players) => l.map((p) => p.name).join(' và ')
      const others = r.players.filter((p) => match.roles[p.id] && p.id !== r.you), gone = others.filter((p) => !p.present), left = others.filter((p) => !r.agree.includes(p.id)), ready = others.filter((p) => r.agree.includes(p.id))
      next.hidden = !nextLevel[match.levelId]; next.disabled = agreed || here < 2; next.textContent = agreed ? 'BẠN ĐÃ ĐỒNG Ý' : 'MÀN TIẾP THEO'; again.classList.toggle('main', next.hidden)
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
  $('vote-btn').onclick = () => { void call('game:restart'); app.closeMenu() }
  $('start-btn').onclick = async () => { say('lobby-msg', ''); const r = await call('room:start'); if (!r.ok) say('lobby-msg', ERROR[r.error!] ?? ERROR.offline!) }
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
