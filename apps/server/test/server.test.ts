import { mkdtemp, mkdir, writeFile } from 'node:fs/promises'
import { request } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { levels } from '@trio/levels'
import { levelHash, PROTOCOL, type RoomView } from '@trio/protocol'
import { io, type Socket } from 'socket.io-client'
import { afterEach, expect, it } from 'vitest'
import { startServer, type ServerOptions } from '../src/server.ts'

const open: Socket[] = [], servers: { close(): Promise<void> }[] = []
const serve = async (o: Partial<ServerOptions> = {}) => { const s = await startServer({ port: 0, secret: 'x', ...o }); servers.push(s); return s }
afterEach(async () => { for (const s of open.splice(0)) s.close(); for (const s of servers.splice(0)) await s.close() })

function client(port: number, opts: object = {}) {
  const s = io(`http://127.0.0.1:${port}`, { transports: ['websocket'], forceNew: true, reconnection: false, auth: { v: PROTOCOL }, ...opts }); open.push(s)
  const me = { s, room: null as RoomView | null, save: '', ask: (e: string, q: object = {}) => s.timeout(3000).emitWithAck(e, q) }
  s.on('room:state', (r: RoomView) => { me.room = r }); s.on('room:save', (v: string) => { me.save = v })
  return me
}
const until = async (f: () => unknown, ms = 9000) => { for (const end = Date.now() + ms; !f();) { if (Date.now() > end) throw new Error(`Hết giờ chờ: ${f}`); await new Promise((r) => setTimeout(r, 15)) } }

it('ba máy qua socket thật: tạo, vào, từ chối người thứ tư, phân vai, rớt mạng, vào lại', async () => {
  const { port } = await serve(), [a, b, c, d] = [client(port), client(port), client(port, { transports: ['polling'] }), client(port)]
  const seat = await a!.ask('room:create', { name: 'An' }); expect(seat.ok).toBe(true)
  const sb = await b!.ask('room:join', { code: seat.code.toLowerCase(), name: 'Bình' }); await c!.ask('room:join', { code: `http://x/?room=${seat.code}`, name: 'Chi' })
  expect(await d!.ask('room:join', { code: seat.code, name: 'Dũng' })).toEqual({ ok: false, error: 'full' })
  expect(await b!.ask('room:start')).toEqual({ ok: false, error: 'not-host' }); expect(await a!.ask('room:start')).toEqual({ ok: false, error: 'not-ready' })
  for (const p of [b, c]) await p!.ask('room:ready', { ready: true, levelId: 'temple' }); expect((await a!.ask('room:start')).ok).toBe(true)
  await until(() => a!.room?.match && b!.room?.match && c!.room?.match)
  expect(b!.room!.match).toEqual(a!.room!.match); expect(c!.room!.match).toEqual(a!.room!.match); expect(new Set(Object.values(a!.room!.match!.roles)).size).toBe(3)
  for (const p of [a, b, c]) await p!.ask('game:ready', { n: 1, hash: levelHash(levels.temple) })
  await until(() => a!.room!.match!.phase === 'playing')
  const role = b!.room!.match!.roles[b!.room!.you]
  b!.s.io.engine.close(); await until(() => a!.room!.pause); expect(a!.room!.pause!.waiting).toEqual(['Bình'])
  const again = client(port); expect((await again.ask('room:resume', { code: sb.code, token: sb.token, sure: true })).ok).toBe(true)
  await again.ask('game:ready', { n: 1, hash: levelHash(levels.temple) })
  await until(() => again.room && !a!.room!.pause); expect(again.room!.match!.roles[again.room!.you]).toBe(role)
})
it('server tắt rồi bật lại giữa ván: hai người vào lại đúng phòng, đúng vai', async () => {
  const one = await serve(), [a, b] = [client(one.port), client(one.port)]
  const sa = await a!.ask('room:create', { name: 'An' }), sb = await b!.ask('room:join', { code: sa.code, name: 'Bình' })
  await b!.ask('room:ready', { ready: true, levelId: 'temple' }); await a!.ask('room:start'); await until(() => b!.room?.match && a!.room?.match); const { roles } = a!.room!.match!
  await one.close()
  const two = await serve({ port: one.port }), [a2, b2] = [client(two.port), client(two.port)]
  expect((await b2!.ask('room:resume', { code: sb.code, token: sb.token, sure: true, save: b!.save })).ok).toBe(true)
  expect((await a2!.ask('room:resume', { code: sa.code, token: sa.token, sure: true, save: a!.save })).ok).toBe(true)
  await until(() => a2!.room && !a2!.room.pause); expect(a2!.room!.match!.roles).toEqual(roles)
})
it('dữ liệu rác, spam và dò mã không làm hỏng server', async () => {
  const { port, hub } = await serve({ perMinute: 5 }), a = client(port)
  for (const q of [null, 5, 'x', [], {}, { name: {} }, { name: 'x'.repeat(500) }]) expect((await a.s.timeout(3000).emitWithAck('room:create', q)).error).toBe('bad-request')
  expect((await a.ask('room:level', { levelId: '__proto__' })).error).toBe('bad-request'); expect((await a.ask('room:next', { n: 'x' })).error).toBe('bad-request'); a.s.emit('room:start'); a.s.emit('khong-co', 1)
  const b = client(port), got = []; for (let i = 0; i < 7; i++) got.push((await b.ask('room:join', { code: 'AAAAA', name: '' })).error)
  expect(got).toEqual([...Array(5).fill('not-found'), 'too-fast', 'too-fast'])
  const c = client(port), many = await Promise.all(Array.from({ length: 80 }, () => c.ask('room:leave'))); expect(many.filter((r) => r.error === 'too-fast').length).toBeGreaterThan(20)
  expect(hub.rooms.size).toBe(0); expect((await (await fetch(`http://127.0.0.1:${port}/health`)).json()).ok).toBe(true)
})
it('từ chối bản game cũ và trang web lạ', async () => {
  const { port } = await serve({ origins: ['https://game.example'] })
  const tryIt = (o: object) => new Promise((done) => { const { s } = client(port, o); s.on('connect', () => done('vào được')); s.on('connect_error', (e) => done(e.message)) })
  expect(await tryIt({ auth: { v: 0 } })).toBe('old-client'); expect(await tryIt({ extraHeaders: { origin: 'https://la.example' } })).not.toBe('vào được')
  expect(await tryIt({ extraHeaders: { origin: 'https://game.example' } })).toBe('vào được'); expect(await tryIt({ extraHeaders: { origin: `http://127.0.0.1:${port}` } })).toBe('vào được')
})
it('phục vụ trang game, không cho đọc tệp bên ngoài', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'trio-')); await mkdir(join(dir, 'web')); await writeFile(join(dir, 'web/index.html'), 'game'); await writeFile(join(dir, 'secret.txt'), 'bí mật')
  const { port } = await serve({ clientDir: join(dir, 'web') })
  const get = (path: string) => new Promise<string>((done) => request({ port, host: '127.0.0.1', path }, (r) => { let t = ''; r.on('data', (d) => { t += d }).on('end', () => done(`${r.statusCode} ${t}`)) }).end())
  expect(await get('/?room=ABCDE')).toBe('200 game')
  for (const p of ['/../secret.txt', '/%2e%2e/secret.txt', '/..%2fsecret.txt', '/%00', '/%']) expect(await get(p)).toMatch(/^404/)
})
it('một IP không chiếm được hết chỗ; ngắt bớt thì vào lại được', async () => {
  const { port } = await serve({ perIp: 3 }), join = () => new Promise<string>((done) => { const { s } = client(port); s.on('connect', () => done('vào')); s.on('connect_error', (e) => done(e.message)) })
  expect([await join(), await join(), await join(), await join()]).toEqual(['vào', 'vào', 'vào', 'too-fast'])
  open[0]!.close(); await new Promise((r) => setTimeout(r, 200)); expect(await join()).toBe('vào')
})
it('gửi dồn nút bấm và gói quá lớn: người gửi chịu thiệt, đồng đội vẫn chơi', async () => {
  const { port, hub } = await serve(), a = client(port), b = client(port)
  const seat = await a.ask('room:create', { name: 'An' }); await b.ask('room:join', { code: seat.code, name: 'Bình' }); await b.ask('room:ready', { ready: true, levelId: 'temple' }); await a.ask('room:start')
  for (const p of [a, b]) await p.ask('game:ready', { n: 1, hash: levelHash(levels.temple) })
  await until(() => a.room!.match!.phase === 'playing' && !a.room!.pause); const sim = [...hub.rooms.values()][0]!.sim!
  const beat = setInterval(() => { for (const p of [a, b]) p.s.emit('game:input', { n: 1, t: sim.state.tick + 4, m: [0, 0, 0, 0] }) }, 16)
  // Nút của người khác, số lẻ, số âm, vô cực, mảng rỗng, mảng dài, khóa lạ.
  for (const q of [null, 1, {}, { n: 1, t: 1e300, m: [1] }, { n: 1, t: -5, m: [1] }, { n: 1, t: 1.5, m: [1] }, { n: 1, t: 9, m: [] }, { n: 1, t: 9, m: [99] }, { n: 1, t: 9, m: Array(500).fill(1) }, { n: 1, t: 9, m: [1], role: 'water', __proto__: { x: 1 } }]) b.s.emit('game:input', q)
  for (let i = 0; i < 3000; i++) b.s.emit('game:input', { n: 1, t: i, m: [15] })
  const from = sim.state.tick; await new Promise((r) => setTimeout(r, 1000)); expect(sim.state.tick - from).toBeGreaterThan(30)
  expect(sim.state.players.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y))).toBe(true)
  b.s.emit('room:create', { name: 'x'.repeat(20000) }); await until(() => a.room!.pause); expect(a.room!.pause!.waiting).toEqual(['Bình']); expect(a.s.connected).toBe(true)
  clearInterval(beat)
})
it('sau proxy: đếm theo IP thật của từng người, không gộp theo proxy', async () => {
  const { port } = await serve({ perIp: 1, ipHeader: 'cf-connecting-ip' })
  const join = (extraHeaders: Record<string, string>) => new Promise<string>((done) => { const { s } = client(port, { extraHeaders }); s.on('connect', () => done('vào')); s.on('connect_error', (e) => done(e.message)) })
  expect(await join({ 'cf-connecting-ip': '1.1.1.1', 'x-forwarded-for': '9.9.9.9, 10.0.0.1' })).toBe('vào'); expect(await join({ 'cf-connecting-ip': '2.2.2.2' })).toBe('vào')
  expect(await join({ 'cf-connecting-ip': '1.1.1.1' })).toBe('too-fast'); expect(await join({ 'x-forwarded-for': '3.3.3.3, 10.0.0.1' })).toBe('vào'); expect(await join({ 'x-forwarded-for': '4.4.4.4, 10.0.0.1' })).toBe('vào')
})
it('trang có đủ đầu mục bảo vệ', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'trio-')); await writeFile(join(dir, 'index.html'), 'game')
  const { port } = await serve({ clientDir: dir }), { headers } = await fetch(`http://127.0.0.1:${port}/`)
  expect(headers.get('content-security-policy')).toContain("frame-ancestors 'none'"); expect(headers.get('x-content-type-options')).toBe('nosniff'); expect(headers.get('referrer-policy')).toBe('no-referrer')
  expect(headers.get('content-encoding')).toBe('gzip'); expect(await (await fetch(`http://127.0.0.1:${port}/`)).text()).toBe('game')
  const plain = await fetch(`http://127.0.0.1:${port}/`, { headers: { 'accept-encoding': 'identity' } }); expect(plain.headers.get('content-encoding')).toBeNull(); expect(await plain.text()).toBe('game')
})

it('quyền Trưởng phòng qua socket thật: không giả mạo được; mời ra rồi xin vào lại', async () => {
  const { port, hub } = await serve(), [a, b, c] = [client(port), client(port), client(port)], heard: string[] = []
  const seat = await a!.ask('room:create', { name: 'An', who: 'a' }), sb = await b!.ask('room:join', { code: seat.code, name: 'Bình', who: 'b' }); await c!.ask('room:join', { code: seat.code, name: 'Chi', who: 'c' })
  await until(() => a!.room?.players.length === 3 && b!.room?.players.length === 3 && c!.room?.players.length === 3); const ids = a!.room!.players.map((p) => p.id)
  // Gửi kèm mọi thứ có thể nghĩ ra để tự nhận là Trưởng phòng
  const lie = { hostId: b!.room!.you, you: ids[0], host: true, token: seat.token }
  for (const [e, q] of [['room:kick', { id: ids[2] }], ['room:level', { levelId: 'training' }], ['room:start', {}], ['room:stop', {}], ['room:answer', { id: 'x', yes: true }]] as const) expect(await b!.ask(e, { ...q, ...lie }), e).toEqual({ ok: false, error: 'not-host' })
  for (const id of [null, 5, {}, 'x'.repeat(99)]) expect((await a!.ask('room:kick', { id })).error).toBe('bad-request')
  b!.s.on('room:kicked', () => heard.push('kicked')); b!.s.on('room:seat', (s: { token: string }) => heard.push(s.token))
  expect((await a!.ask('room:kick', { id: ids[1] })).ok).toBe(true); await until(() => heard.length === 1 && a!.room!.players.length === 2)
  expect(b!.s.connected).toBe(true); expect((await b!.ask('room:ready', { ready: true, levelId: 'temple' })).error).toBe('not-found'); expect((await b!.ask('room:resume', { ...sb, sure: true, save: b!.save })).error).toBe('kicked')
  expect((await b!.ask('room:join', { code: seat.code, name: 'Bình', who: 'khac' })).error).toBe('ask'); await until(() => a!.room!.asks.length === 1); expect(c!.room!.asks).toEqual([])
  await a!.ask('room:answer', { id: a!.room!.asks[0]!.id, yes: true }); await until(() => heard.length === 2 && b!.room!.players.length === 3); expect(heard[1]).not.toBe(sb.token); expect(hub.rooms.size).toBe(1)
})
