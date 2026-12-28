import type { GameState } from '@trio/game-core'
import { levels, type LevelId } from '@trio/levels'
import { cleanCode, levelHash, type Frames, type Progress, type RoomView, type Seat } from '@trio/protocol'
import { CAMPAIGN } from '@trio/levels/progress.ts'
import { beforeEach, describe, expect, it } from 'vitest'
import { Hub, MAX_ROOMS, TIMES } from '../src/hub.ts'
import { openPass, seal, sealPass } from '../src/save.ts'

let clock = 0, hub: Hub, seen: Record<string, RoomView>, saves: Record<string, string>, passes: Record<string, Progress>, log: string[], syncs: Record<string, { n: number; state: GameState }[]>, frames: Record<string, Frames[]>
const boot = (secret = 's', openAll = false) => new Hub({ secret, openAll, now: () => clock, send: (conn, event, ...args) => {
  if (event === 'room:state') seen[conn] = structuredClone(args[0]) as RoomView
  else if (event === 'room:save') saves[conn] = args[0] as string
  else if (event === 'room:progress') passes[conn] = args[0] as Progress
  else if (event === 'game:sync') (syncs[conn] ??= []).push(structuredClone(args[0]) as { n: number; state: GameState })
  else if (event === 'game:frames') (frames[conn] ??= []).push(args[0] as Frames)
  else log.push(`${conn} ${event} ${JSON.stringify(args[0] ?? '')}`)
} })
beforeEach(() => { clock = 1e6; seen = {}; saves = {}; passes = {}; log = []; syncs = {}; frames = {}; hub = boot() })
const wait = (ms: number) => { for (let t = 0; t < ms; t += 250) { clock += 250; hub.tick() } }
const trio = (n = 3) => { const a = hub.create('a', 'An'), seats: Record<string, Seat> = { a }; if (n > 1) seats.b = hub.join('b', a.code, 'Bình'); if (n > 2) seats.c = hub.join('c', a.code, 'Chi'); return seats }
const ready = (...conns: string[]) => { for (const c of conns) { const m = seen[c]!.match!; hub.ready(c, m.n, levelHash(levels[m.levelId])) } }
const role = (c: string) => seen[c]!.match!.roles[seen[c]!.you]

describe('vào phòng', () => {
  it('mã phòng 5 ký tự, nhận cả chữ thường, dấu cách và link mời', () => {
    expect(trio(1).a!.code).toMatch(/^[A-HJKMNP-Z2-9]{5}$/)
    expect(cleanCode(' ab-c 23 ')).toBe('ABC23'); expect(cleanCode('https://x.vn/?a=1&room=abc23#z')).toBe('ABC23')
  })
  it('người thứ tư bị từ chối, phòng không đổi', () => {
    const { a } = trio(); expect(() => hub.join('d', a!.code, 'Dũng')).toThrow('full'); expect(seen.a!.players).toHaveLength(3); expect(seen.d).toBeUndefined()
  })
  it('sai mã thì báo không thấy phòng', () => expect(() => hub.join('x', 'ZZZZZ', '')).toThrow('not-found'))
  it('tên trống, trùng, quá dài hoặc có ký tự ẩn đều được xử lý', () => {
    const { code } = hub.create('a', '  '); hub.join('b', code, 'Người chơi 1'); hub.join('c', code, 'a\u202e\u0000b'.repeat(20))
    const names = seen.a!.players.map((p) => p.name); expect(new Set(names).size).toBe(3); expect(names[0]).toBe('Người chơi 1'); expect(names[2]).not.toMatch(/\p{C}/u); expect([...names[2]!].length).toBeLessThanOrEqual(12)
  })
  it('một kết nối không vào hai phòng', () => { trio(1); expect(() => hub.create('a', '')).toThrow('busy') })
  it('máy chủ có giới hạn số phòng', () => { for (let i = 0; i < MAX_ROOMS; i++) hub.create(`r${i}`, ''); expect(() => hub.create('z', '')).toThrow('server-full') })
})

describe('bắt đầu', () => {
  it('chỉ chủ phòng, và phải có ít nhất 2 người', () => {
    const { a } = trio(1); expect(() => hub.start('a')).toThrow('too-few')
    hub.join('b', a!.code, 'Bình'); expect(() => hub.start('b')).toThrow('not-host'); expect(() => hub.level('b', 'lab')).toThrow('not-host'); hub.start('a'); expect(() => hub.start('a')).toThrow('busy')
  })
  for (const n of [2, 3]) it(`${n} người: chế độ đúng số người, mỗi người một vai, mọi máy thấy như nhau`, () => {
    const conns = Object.keys(trio(n)); hub.start('a')
    expect(seen.a!.match!.slots).toHaveLength(n); expect(new Set(conns.map(role)).size).toBe(n)
    for (const c of conns) expect(seen[c]!.match).toEqual(seen.a!.match)
    ready(...conns.slice(1)); expect(seen.a!.match!.phase).toBe('loading'); ready('a'); expect(seen.a!.match!.phase).toBe('playing')
  })
  it('máy có dữ liệu màn cũ thì không được vào ván', () => { trio(2); hub.start('a'); expect(() => hub.ready('b', 1, 'khac')).toThrow('old-client') })
  it('tải quá 30 giây thì về phòng chờ, nêu tên người chưa tải xong', () => {
    trio(2); hub.start('a'); ready('a'); wait(TIMES.load); expect(seen.a!.match).toBeNull(); expect(log).toContain('a room:notice {"code":"load-failed","name":"Bình"}')
  })
  it('vào giữa ván: ngồi chờ, ván đang chạy không đổi, ván sau mới tham gia', () => {
    const { a } = trio(2); hub.start('a'); ready('a', 'b'); const before = structuredClone(seen.a!.match)
    hub.join('c', a!.code, 'Chi'); expect(seen.a!.match).toEqual(before); expect(role('c')).toBeUndefined()
    hub.drop('c'); expect(seen.a!.pause).toBeNull() // người ngồi chờ rớt mạng không làm dừng ván
    hub.stop('a'); hub.start('a'); expect(seen.a!.match!.slots).toHaveLength(2) // Chi đang vắng nên vẫn là đội 2 người
  })
})

describe('mất kết nối', () => {
  it('đang chơi: tạm dừng, quay lại đúng vai cũ, chơi tiếp', () => {
    const { b } = trio(); hub.start('a'); ready('a', 'b', 'c'); const was = role('b')
    hub.drop('b'); expect(seen.a!.pause).toEqual({ waiting: ['Bình'], left: 60000, mine: false }); wait(20000)
    hub.resume('b2', b!.code, b!.token, true); expect(role('b2')).toBe(was); expect(seen.a!.pause!.waiting).toEqual(['Bình']) // còn đang tải màn
    ready('b2'); expect(seen.a!.pause).toEqual({ waiting: [], left: TIMES.resume, mine: false }); wait(TIMES.resume); expect(seen.a!.pause).toBeNull(); expect(seen.a!.match!.phase).toBe('playing'); expect(seen.a!.players).toHaveLength(3)
  })
  it('quá 60 giây: về phòng chờ, ghế vẫn còn thêm một lúc', () => {
    const { b } = trio(); hub.start('a'); hub.drop('b'); wait(59000); expect(seen.a!.match).not.toBeNull(); wait(1000)
    expect(seen.a!.match).toBeNull(); expect(log).toContain('a room:notice {"code":"timeout","name":"Bình"}')
    hub.resume('b2', b!.code, b!.token, true); expect(seen.b2!.players).toHaveLength(3)
  })
  it('chuyển sang ứng dụng khác cũng tạm dừng', () => { trio(2); hub.start('a'); hub.away('b', true); expect(seen.a!.pause!.waiting).toEqual(['Bình']); hub.away('b', false); expect(seen.a!.pause).toBeNull() })
  it('hai người cùng rớt: tính theo người rớt trước', () => { trio(); hub.start('a'); hub.drop('b'); wait(30000); hub.drop('c'); expect(seen.a!.pause).toEqual({ waiting: ['Bình', 'Chi'], left: 30000, mine: false }) })
  it('tải lại trang nhanh: kết nối mới thay kết nối cũ, kết nối cũ rớt sau không ảnh hưởng', () => {
    const { b } = trio(2); hub.resume('b2', b!.code, b!.token, true); expect(log).toContain('b room:replaced ""')
    hub.drop('b'); expect(seen.a!.players[1]!.present).toBe(true); expect(() => hub.leave('b')).toThrow('not-found')
  })
  it('mở thêm tab: không cướp ghế đang dùng', () => { const { b } = trio(2); expect(() => hub.resume('b2', b!.code, b!.token, false)).toThrow('in-use') })
  it('sai mã ghế thì không vào được chỗ người khác', () => { const { b } = trio(2); hub.drop('b'); expect(() => hub.resume('x', b!.code, 'doan-mo', true)).toThrow('not-found'); expect(JSON.stringify(seen.a)).not.toContain(b!.token) })
  it('chủ phòng vắng quá 10 giây: người vào sớm nhất làm chủ; quay lại thì nhận lại quyền', () => {
    const { a } = trio(), id = seen.a!.you; hub.drop('a'); wait(5000); expect(seen.b!.hostId).toBe(id); wait(5250); expect(seen.b!.hostId).toBe(seen.b!.you)
    hub.start('b'); expect(Object.keys(seen.b!.match!.roles)).toHaveLength(2) // người vắng không bị tính vào đội
    hub.resume('a2', a!.code, a!.token, true); expect(seen.b!.hostId).toBe(id); expect(seen.a2!.match!.roles[id]).toBeUndefined()
  })
  it('chủ phòng rời đi: chuyển quyền ngay', () => { trio(); hub.leave('a'); expect(seen.b!.hostId).toBe(seen.b!.you); expect(seen.b!.players).toHaveLength(2) })
  it('có người bấm rời giữa ván: cả đội về phòng chờ', () => { trio(); hub.start('a'); hub.leave('c'); expect(seen.a!.match).toBeNull(); expect(log).toContain('a room:notice {"code":"left","name":"Chi"}') })
  it('dọn ghế bỏ trống sau 3 phút và phòng trống sau 5 phút', () => {
    trio(2); hub.drop('b'); wait(TIMES.seat); expect(seen.a!.players).toHaveLength(1)
    hub.drop('a'); wait(TIMES.emptyRoom - 250); expect(hub.rooms.size).toBe(1); wait(250); expect(hub.rooms.size).toBe(0)
  })
  it('mọi người rời đi thì xóa phòng ngay', () => { trio(2); hub.leave('a'); hub.leave('b'); expect(hub.rooms.size).toBe(0) })
})

describe('server khởi động lại', () => {
  it('dựng lại phòng từ bản lưu: cùng mã, cùng vai, chờ đủ người', () => {
    const { a, b } = trio(2); hub.start('a'); ready('a', 'b'); const match = structuredClone(seen.a!.match!), [sa, sb] = [saves.a!, saves.b!]
    hub = boot(); clock += 5000
    hub.resume('b2', b!.code, b!.token, true, sb); expect(seen.b2!.pause!.waiting).toEqual(['An'])
    hub.resume('a2', a!.code, a!.token, true, sa); expect(hub.rooms.size).toBe(1); expect(seen.a2!.match).toEqual({ ...match, phase: 'loading' }); expect(seen.a2!.hostId).toBe(seen.a2!.you)
    ready('a2', 'b2'); expect(seen.a2!.match!.phase).toBe('playing')
    hub.stop('a2'); hub.start('a2'); expect(role('a2')).not.toBe(match.roles[seen.a2!.you]) // vẫn nhớ để xoay vai
  })
  it('từ chối bản lưu bị sửa, khóa khác, quá hạn, hoặc của người khác', () => {
    const { a, b } = trio(2), save = saves.a!, [body, mac] = save.split('.')
    const forged = `${Buffer.from(Buffer.from(body!, 'base64url').toString().replace('An', 'Xx')).toString('base64url')}.${mac}`
    const tryWith = (s: string, token = a!.token) => () => hub.resume('n', a!.code, token, true, s)
    hub = boot(); expect(tryWith(forged)).toThrow('not-found'); expect(tryWith('rac')).toThrow('not-found'); expect(tryWith(save, 'ke-la')).toThrow('not-found')
    hub = boot('khoa-khac'); expect(tryWith(save)).toThrow('not-found')
    hub = boot(); clock += TIMES.save + 1; expect(tryWith(save)).toThrow('not-found')
    expect(Buffer.from(body!, 'base64url').toString()).not.toContain(b!.token)
  })
})

describe('đang chơi', () => {
  const RIGHT = 2, go = (n: number) => { for (let i = 0; i < n; i++) hub.advance() }
  /** Mỗi nhịp gửi nút của nhịp kế, như một client có mạng tốt. */
  const hold = (conns: string[], mask: number, n: number, silent: string[] = []) => { for (let i = 0; i < n; i++) { for (const c of Object.keys(seen)) if (!silent.includes(c)) hub.input(c, seen[c]!.match?.n ?? 0, room().sim!.state.tick + 1, [conns.includes(c) ? mask : 0]); hub.advance() } }
  const room = () => [...hub.rooms.values()][0]!, begin = (n = 2) => { const s = trio(n); hub.start('a'); ready(...Object.keys(s)); return s }
  const x = (c: string) => room().sim!.state.players.find((p) => p.role === role(c))!.x

  it('mỗi người chỉ điều khiển được nhân vật của mình, người ngoài đội không điều khiển được ai', () => {
    const { a } = begin(); hub.join('c', a!.code, 'Chi'); const [xa, xb] = [x('a'), x('b')]
    hold(['a', 'c'], RIGHT, 30); expect(x('a')).toBeGreaterThan(xa + 1); expect(x('b')).toBe(xb)
    expect(syncs.a).toHaveLength(1); expect(syncs.a).toEqual(syncs.b); expect(syncs.c).toBeUndefined(); expect(frames.a).toHaveLength(10); expect(frames.c).toBeUndefined()
  })
  it('đang chờ người vắng thì thế giới đứng yên; đủ người thì đếm ngược rồi mọi máy nhận cùng trạng thái', () => {
    begin(); hold(['a', 'b'], RIGHT, 30); hub.away('b', true); const state = structuredClone(room().sim!.state)
    hold(['a'], RIGHT, 60); wait(3000); expect(room().sim!.state).toEqual(state)
    hub.away('b', false); wait(TIMES.resume - 250); go(5); expect(room().sim!.state).toEqual(state); wait(250)
    expect(syncs.a!.at(-1)!.state).toEqual(state); expect(syncs.b!.at(-1)).toEqual(syncs.a!.at(-1)); hold([], 0, 3); expect(room().sim!.state.tick).toBe(state.tick + 3)
  })
  it('mất tin thì cả thế giới chờ nửa giây rồi nhân vật nhả nút; ba giây thì tạm dừng cả đội; có tin lại thì chơi tiếp', () => {
    begin(); hold(['a', 'b'], RIGHT, 15); const { tick } = room().sim!.state; hold([], 0, 30, ['a']); expect(room().sim!.state.tick).toBe(tick); hold([], 0, 30, ['a']); expect(room().sim!.state.tick).toBe(tick + 30); expect(room().sim!.state.players.find((p) => p.role === role('a'))!.vx).toBe(0)
    hold([], 0, 150, ['a']); expect(seen.b!.pause!.waiting).toEqual(['An']); expect(seen.a!.pause!.mine).toBe(true)
    hub.away('a', false); expect(seen.b!.pause!.waiting).toEqual([]); wait(TIMES.resume); expect(seen.b!.pause).toBeNull()
  })
  it('chơi lại màn khi cả đội cùng đề nghị', () => {
    begin(3); hold(['a', 'b', 'c'], RIGHT, 30); hub.restart('a'); hub.restart('a'); hub.restart('b'); expect(seen.c!.restart).toEqual(['An', 'Bình']); expect(room().sim!.state.time).toBeGreaterThan(0)
    hub.restart('c'); expect(seen.c!.restart).toEqual([]); expect(syncs.c!.at(-1)!.state).toMatchObject({ phase: 'LEVEL_READY', time: 0, resets: 1 }); expect(syncs.c!.at(-1)!.state.tick).toBeGreaterThan(29)
  })
  it('thắng: có kết quả do server tính, rớt mạng lúc này không ảnh hưởng, chủ phòng mở ván mới với vai khác', () => {
    begin(); const was = role('a'), s = room().sim!.state; s.phase = 'LEVEL_COMPLETE'; s.time = 1800; s.gems[0] = true; hold(['a', 'b'], 0, 110)
    expect(seen.a!.match).toMatchObject({ phase: 'results', result: { time: 1800, resets: 0 } }); expect(seen.b!.match!.result!.gems[0]).toBe(true)
    hub.drop('b'); expect(seen.a!.pause).toBeNull(); wait(61000); expect(seen.a!.match!.phase).toBe('results')
    // Chủ phòng chọn "Màn tiếp theo" khi chỉ còn một mình thì bị từ chối và màn không đổi.
    const { levelId } = seen.a!; hub.next('a', 1); wait(500); expect(seen.a!.match).toMatchObject({ n: 1, phase: 'results' }); expect(seen.a!.levelId).toBe(levelId)
    expect(() => hub.start('a')).toThrow('too-few'); hub.join('c', seen.a!.code, 'Chi'); hub.start('a'); expect(seen.a!.match).toMatchObject({ n: 2, phase: 'loading' }); expect(role('a')).not.toBe(was)
  })
  it('về phòng chờ từ màn kết quả', () => { begin(); room().sim!.state.phase = 'LEVEL_COMPLETE'; hold(['a', 'b'], 0, 110); hub.stop('a'); expect(seen.b!.match).toBeNull(); expect(log).toEqual([]) })
  it('nút tới trễ vẫn có tác dụng, kể cả cú chạm rất ngắn', () => {
    begin(); hold(['a', 'b'], 0, 20); const t = room().sim!.state.tick, n = seen.a!.match!.n; hub.input('a', n, t, [0, 0]); hub.input('b', n, t + 1, [0])
    hub.input('a', n, t, [4, 0]); go(1); expect(room().sim!.lateInputs).toBe(0) // nhịp cũ gửi lặp thì bỏ qua
    hold([], 0, 40, ['a']); const late = room().sim!.state.tick; hub.input('a', n, late, [0, 4, 0, 0]); hold([], 0, 2, ['a']); expect(room().sim!.lateInputs).toBeGreaterThan(0); expect(room().sim!.state.players.find((p) => p.role === role('a'))!.vy).toBeLessThan(0)
  })
  it('input rác hay quá xa tương lai bị bỏ', () => { begin(); hub.input('a', 1, 1e9, [RIGHT]); hub.input('a', 7, 1, [RIGHT]); hub.input('zz', 1, 1, [RIGHT]); const at = x('a'); go(20); expect(x('a')).toBe(at) })
})

describe('tiến trình mở khóa', () => {
  const [one, two, three] = CAMPAIGN as [LevelId, LevelId, LevelId]
  const room = () => [...hub.rooms.values()][0]!, conns = (n: number) => ['a', 'b', 'c'].slice(0, n)
  const play = () => { ready(...Object.keys(seen).filter((c) => role(c) && !gone.has(c))) }, gone = new Set<string>()
  /** Cho đội thắng ván đang chơi, đi đúng đường của server. */
  const win = (cs: string[]) => { room().sim!.state.phase = 'LEVEL_COMPLETE'; for (let i = 0; i < 110; i++) { for (const c of cs) hub.input(c, seen[c]!.match!.n, room().sim!.state.tick + 1, [0]); hub.advance() } }
  const passFor = (k: number) => sealPass(CAMPAIGN.slice(0, k), 's')
  beforeEach(() => gone.clear())

  it('phòng mới chỉ mở màn đầu; chọn màn khóa thì bị từ chối', () => {
    trio(); expect(seen.a!.levelId).toBe(one); expect(seen.a!.open.filter((id) => id !== 'training')).toEqual([one]); expect(seen.a!.done).toEqual([])
    for (const id of CAMPAIGN.slice(1)) expect(() => hub.level('a', id)).toThrow('locked'); expect(seen.b!.levelId).toBe(one)
  })
  for (const n of [2, 3]) it(`${n} người thắng: cả đội cùng được ghi; phải đủ mọi người bấm thì mới sang màn sau, ai giữ nhân vật nấy`, () => {
    const cs = conns(n); trio(n); hub.start('a'); play(); for (const c of cs) expect(passes[c]!.done).toEqual([]); win(cs)
    for (const c of cs) { expect(passes[c]!.done).toEqual([one]); expect(openPass(passes[c]!.pass, 's')).toEqual([one]); expect(seen[c]!.done).toEqual([one]) }
    const before = Object.fromEntries(cs.map((c) => [c, role(c)]))
    for (const c of cs.slice(0, -1)) { hub.next(c, 1); hub.next(c, 1); wait(1000); expect(seen.a!.match).toMatchObject({ n: 1, phase: 'results' }) }
    expect(seen.a!.agree).toHaveLength(n - 1)
    hub.next(cs.at(-1)!, 1); for (const c of cs) { expect(seen[c]!.match).toMatchObject({ n: 2, phase: 'loading', levelId: two }); expect(seen[c]!.match).toEqual(seen.a!.match); expect(role(c)).toBe(before[c]) }
    play(); expect(room().sim!.state.phase).not.toBe('LEVEL_COMPLETE'); hub.next('a', 1); expect(seen.a!.agree).toEqual([]) // tin cũ tới muộn thì bỏ qua
  })
  it('chưa thắng thì không ai mở được gì: bỏ cuộc, rời phòng, chơi lại đều không tính', () => {
    trio(2); hub.start('a'); play(); hub.next('a', 1); hub.next('b', 1); hub.restart('a'); hub.restart('b'); expect(seen.a!.match).toMatchObject({ n: 1, levelId: one, phase: 'playing' })
    hub.stop('a'); expect(passes.a!.done).toEqual([]); expect(() => hub.level('a', two)).toThrow('locked')
  })
  it('đã đồng ý rồi mất kết nối: chờ quay lại; quay lại thì cả đội đi tiếp', () => {
    const { b } = trio(); hub.start('a'); play(); win(conns(3)); hub.next('b', 1); hub.drop('b'); hub.next('a', 1); hub.next('c', 1); wait(60_000)
    expect(seen.a!.match).toMatchObject({ n: 1, phase: 'results' }); const was = role('b')
    delete seen.b; hub.resume('b2', b!.code, b!.token, true); wait(250); expect(seen.b2!.match).toMatchObject({ n: 2, levelId: two }); expect(role('b2')).toBe(was)
  })
  it('người vắng mất ghế sau 3 phút: những người còn lại đã đồng ý thì đi tiếp với đội 2 người', () => {
    trio(); hub.start('a'); play(); win(conns(3)); hub.drop('c'); const was = [role('a'), role('b')]; hub.next('a', 1); hub.next('b', 1); wait(TIMES.seat - 1000); expect(seen.a!.match!.n).toBe(1)
    wait(1500); expect(seen.a!.match).toMatchObject({ n: 2, levelId: two }); expect(seen.a!.match!.slots).toHaveLength(2); expect([role('a'), role('b')]).toEqual(was)
  })
  it('tiến trình mang sang phòng khác; đội tính theo người mới nhất', () => {
    const { code } = hub.create('a', 'An', passFor(5)); expect(seen.a!.levelId).toBe(CAMPAIGN[5]); expect(seen.a!.done).toHaveLength(5); hub.level('a', CAMPAIGN[3]!)
    hub.join('b', code, 'Bình', passFor(2)); expect(seen.a!.levelId).toBe(three); expect(seen.b!.done).toHaveLength(2); expect(seen.a!.players.map((p) => p.done)).toEqual([5, 2]); expect(() => hub.level('a', CAMPAIGN[4]!)).toThrow('locked')
    hub.start('a'); play(); win(['a', 'b']); expect(passes.a!.done).toHaveLength(5); expect(passes.b!.done).toHaveLength(3)
  })
  it('người mới vào giữa chừng mà chưa mở màn sau thì ngồi chờ, không chặn đội và không bị kéo vào màn khóa', () => {
    const { code } = hub.create('a', 'An', passFor(4)); hub.join('b', code, 'Bình', passFor(4)); hub.start('a'); play(); hub.join('c', code, 'Chi'); win(['a', 'b'])
    expect(passes.c!.done).toEqual([]); hub.next('c', 1); expect(seen.a!.agree).toEqual([]); hub.next('a', 1); hub.next('b', 1)
    expect(seen.a!.match).toMatchObject({ levelId: CAMPAIGN[5] }); expect(role('c')).toBeUndefined(); hub.stop('a'); expect(seen.c!.levelId).toBe(one)
  })
  it('tự sửa tiến trình hoặc dùng nhầm bản lưu phòng thì server không tin', () => {
    const forged = `${Buffer.from(JSON.stringify({ k: 'pass', done: CAMPAIGN })).toString('base64url')}.${passFor(1).split('.')[1]}`
    for (const bad of [forged, sealPass(CAMPAIGN, 'khoa-khac'), 'rac', '', seal({ v: 1, done: CAMPAIGN }, 's')]) { hub = boot(); hub.create('a', 'An', bad); expect(seen.a!.done, bad).toEqual([]) }
    expect(openPass(seal({ k: 'pass', done: [three, 'la', 5, one, one] }, 's'), 's')).toEqual([one, three])
  })
  it('server khởi động lại: tiến trình vẫn còn', () => {
    const { a, b } = trio(2); hub.start('a'); play(); win(['a', 'b']); const [sa, sb] = [saves.a!, saves.b!]; hub = boot(); hub.resume('b2', b!.code, b!.token, true, sb); hub.resume('a2', a!.code, a!.token, true, sa)
    expect(seen.a2!.done).toEqual([one]); hub.level('a2', two); expect(seen.b2!.levelId).toBe(two)
  })
  it('về phòng chờ sau khi thắng thì đã chọn sẵn màn kế', () => { trio(2); hub.start('a'); play(); win(['a', 'b']); hub.stop('a'); expect(seen.b!.levelId).toBe(two) })
  it('đi hết mọi màn theo thứ tự, xong màn cuối thì không còn màn kế', () => {
    trio(2); hub.start('a')
    for (const [i, id] of CAMPAIGN.entries()) { expect(seen.a!.match!.levelId).toBe(id); play(); win(['a', 'b']); expect(passes.a!.done).toHaveLength(i + 1); hub.next('a', i + 1); hub.next('b', i + 1) }
    expect(seen.a!.match).toMatchObject({ phase: 'results', levelId: CAMPAIGN.at(-1) }); expect(seen.a!.done).toEqual(CAMPAIGN); expect(saves.a!.length).toBeLessThan(6000)
  })
})
