import { readFile } from 'node:fs/promises'
import { createServer, type IncomingMessage } from 'node:http'
import { extname, join, normalize, sep } from 'node:path'
import { promisify } from 'node:util'
import { gzip } from 'node:zlib'
import { TICK_RATE } from '@trio/game-core'
import { cleanCode, PROTOCOL, type ClientEvents, type ErrorCode, type ServerEvents } from '@trio/protocol'
import { Server, type Socket } from 'socket.io'
import { Hub, isLevel, Refused } from './hub.ts'

export interface ServerOptions {
  port: number
  secret: string
  /** Trang web được phép gọi, ngoài chính địa chỉ của server. */
  origins?: string[]
  /** Thư mục client đã build, để một server phục vụ cả trang lẫn phòng chơi. */
  clientDir?: string
  /** Đứng sau proxy đáng tin thì đọc IP thật từ đầu mục này. Render đặt sau Cloudflare, nên dùng `cf-connecting-ip`. */
  ipHeader?: string
  /** Số lần tạo phòng hoặc nhập sai mã mỗi phút trên một IP. */
  perMinute?: number
  /** Số kết nối cùng lúc trên một IP. Cả lớp học chung một Wi-Fi vẫn đủ, một máy không chiếm được hết phòng. */
  perIp?: number
  /** Số phòng cùng lúc, tùy sức máy chủ. */
  maxRooms?: number
  /** Mở mọi màn, chỉ để kiểm thử. */
  openAll?: boolean
}

const MIME: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2' }

/** Trang chỉ được chạy mã của chính nó, không cho trang khác nhúng vào khung. */
const SAFE = {
  'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'permissions-policy': 'camera=(), microphone=(), geolocation=()',
  'content-security-policy': "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; connect-src 'self' ws: wss:; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
}

export async function startServer(o: ServerOptions) {
  const allowed = (req: IncomingMessage) => {
    const { origin, host } = req.headers
    if (!origin) return true
    try { return new URL(origin).host === host || (o.origins ?? []).includes(origin) } catch { return false }
  }

  // File trong assets có tên theo nội dung nên nén một lần rồi giữ lại.
  const packed = new Map<string, Promise<Buffer>>()
  const http = createServer(async (req, res) => {
    const path = decodeURIComponentSafe((req.url ?? '/').split('?')[0]!)
    // Trang chủ gọi địa chỉ này để đánh thức server miễn phí đang ngủ.
    if (path === '/health') { res.writeHead(200, { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'cache-control': 'no-store' }).end(JSON.stringify({ ok: true, protocol: PROTOCOL, rooms: hub.rooms.size })); return }
    if (!o.clientDir || path === null || (req.method !== 'GET' && req.method !== 'HEAD')) { res.writeHead(404).end(); return }
    const file = normalize(join(o.clientDir, path === '/' ? 'index.html' : path))
    if (!file.startsWith(normalize(o.clientDir) + sep)) { res.writeHead(404).end(); return }
    try {
      let body: Buffer = await readFile(file)
      const zip = /\.(html|js|css|svg|json)$/.test(file) && /\bgzip\b/.test(String(req.headers['accept-encoding'] ?? ''))
      if (zip) {
        const fixed = path.startsWith('/assets/'), one = packed.get(file) ?? promisify(gzip)(body)
        if (fixed) packed.set(file, one)
        body = await one
      }
      res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream', 'content-length': body.length, vary: 'Accept-Encoding', ...(zip ? { 'content-encoding': 'gzip' } : {}), 'cache-control': path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache', ...SAFE }).end(req.method === 'HEAD' ? undefined : body)
    } catch { res.writeHead(404).end('Không tìm thấy') }
  })

  const io = new Server<ClientEvents, ServerEvents>(http, {
    // Phát hiện điện thoại mất mạng trong khoảng 6 giây.
    pingInterval: 2500, pingTimeout: 3500, maxHttpBufferSize: 8192, serveClient: false,
    cors: { origin: o.origins ?? [] }, allowRequest: (req, done) => done(null, allowed(req)),
  })
  const hub = new Hub({ secret: o.secret, ...(o.maxRooms ? { maxRooms: o.maxRooms } : {}), openAll: o.openAll ?? false, send: (conn, event, ...args) => { io.to(conn).emit(event, ...(args as never)) } })

  const limit = o.perMinute ?? 30, tries = new Map<string, number>()
  const wipe = setInterval(() => tries.clear(), 60_000), beat = setInterval(() => hub.tick(), 250)
  // Đồng hồ 60 nhịp/giây, tự bù khi bộ hẹn giờ chạy lệch; kẹt quá 1/4 giây thì bỏ phần dư.
  let clock = performance.now()
  const loop = setInterval(() => {
    const now = performance.now()
    clock = Math.max(clock, now - 250)
    while (clock <= now) { clock += 1000 / TICK_RATE; hub.advance() }
  }, 8)
  /** Thiếu đầu mục đã chọn thì lấy địa chỉ đầu của X-Forwarded-For: thà khó đếm còn hơn gộp mọi người chơi vào IP của proxy. */
  const ipOf = (s: Socket) => (o.ipHeader ? String(s.handshake.headers[o.ipHeader] ?? s.handshake.headers['x-forwarded-for'] ?? '').split(',')[0]!.trim() : '') || s.handshake.address
  const spend = (ip: string) => { const n = (tries.get(ip) ?? 0) + 1; tries.set(ip, n); if (n > limit) throw new Refused('too-fast') }

  const lines = new Map<string, number>(), perIp = o.perIp ?? 40
  io.use((s, next) => next((lines.get(ipOf(s)) ?? 0) < perIp ? undefined : new Error('too-fast' satisfies ErrorCode)))
  io.use((s, next) => next(s.handshake.auth?.v === PROTOCOL ? undefined : new Error('old-client' satisfies ErrorCode)))
  io.on('connection', (s) => {
    const conn = s.id, ip = ipOf(s)
    lines.set(ip, (lines.get(ip) ?? 0) + 1)
    s.once('disconnect', () => { const n = lines.get(ip)! - 1; if (n) lines.set(ip, n); else lines.delete(ip) })
    let budget = 40, last = Date.now()
    /** Bọc mọi tin nhắn: giới hạn tốc độ, kiểm tra kiểu dữ liệu, và luôn trả lời. */
    const on = <T extends object>(event: keyof ClientEvents, run: (q: Record<string, unknown>) => T | void) => {
      s.on(event as string as 'room:leave', ((q: unknown, ack: unknown) => {
        const now = Date.now(), reply = (r: object) => { if (typeof ack === 'function') ack(r) }
        budget = Math.min(40, budget + ((now - last) / 1000) * 20); last = now
        if (budget < 1) return reply({ ok: false, error: 'too-fast' })
        budget--
        if (typeof q !== 'object' || q === null) return reply({ ok: false, error: 'bad-request' })
        try { reply({ ok: true, ...run(q as Record<string, unknown>) }) } catch (e) {
          if (!(e instanceof Refused)) { console.error(event, e); return reply({ ok: false, error: 'bad-request' }) }
          reply({ ok: false, error: e.code })
        }
      }) as never)
    }
    const text = (v: unknown, max: number) => { if (typeof v !== 'string' || v.length > max) throw new Refused('bad-request'); return v }
    /** Tiến trình hỏng hay quá dài thì coi như chưa có, không chặn người chơi vào phòng. */
    const passOf = (q: Record<string, unknown>) => (typeof q.pass === 'string' && q.pass.length <= 4000 ? q.pass : undefined)
    /** Mã ngẫu nhiên của trình duyệt cùng địa chỉ mạng: nhận ra người từng bị mời ra. */
    const from = (q: Record<string, unknown>) => ({ ...(typeof q.who === 'string' && q.who.length <= 64 ? { who: q.who } : {}), ip })
    /** Dò mã phòng bằng cách thử liên tục sẽ hết lượt. */
    const guard = <T>(f: () => T) => { if ((tries.get(ip) ?? 0) >= limit) throw new Refused('too-fast'); try { return f() } catch (e) { if (e instanceof Refused && (e.code === 'not-found' || e.code === 'ask')) spend(ip); throw e } }

    on('room:create', (q) => { const name = text(q.name, 100); spend(ip); return hub.create(conn, name, passOf(q), from(q)) })
    on('room:join', (q) => { const code = cleanCode(text(q.code, 300)), name = text(q.name, 100); return guard(() => hub.join(conn, code, name, passOf(q), from(q))) })
    on('room:resume', (q) => { const code = text(q.code, 10), token = text(q.token, 64), save = q.save === undefined ? undefined : text(q.save, 6000); return guard(() => hub.resume(conn, code, token, q.sure === true, save, passOf(q), from(q))) })
    on('room:leave', () => hub.leave(conn))
    on('room:level', (q) => { if (!isLevel(q.levelId)) throw new Refused('bad-request'); hub.level(conn, q.levelId) })
    on('room:ready', (q) => { if (!isLevel(q.levelId)) throw new Refused('bad-request'); hub.set(conn, q.ready === true, q.levelId) })
    on('room:kick', (q) => hub.kick(conn, text(q.id, 16)))
    on('room:answer', (q) => hub.answer(conn, text(q.id, 16), q.yes === true))
    on('room:ping', () => {})
    on('room:start', () => hub.start(conn))
    on('room:next', (q) => { if (typeof q.n !== 'number') throw new Refused('bad-request'); hub.next(conn, q.n) })
    on('room:stop', () => hub.stop(conn))
    on('room:away', (q) => hub.away(conn, q.away === true))
    on('game:ready', (q) => { if (typeof q.n !== 'number') throw new Refused('bad-request'); hub.ready(conn, q.n, text(q.hash, 16)) })
    on('game:restart', () => hub.restart(conn))
    on('game:resync', () => hub.resync(conn))
    // Nút bấm tới 30–60 lần mỗi giây nên có hạn mức riêng và không cần trả lời.
    let inputs = 120, inputAt = Date.now()
    s.on('game:input', (q) => {
      const now = Date.now()
      inputs = Math.min(120, inputs + ((now - inputAt) / 1000) * 90); inputAt = now
      if (inputs < 1) return
      inputs--
      if (typeof q !== 'object' || q === null || !Number.isSafeInteger(q.n) || !Number.isSafeInteger(q.t) || !Array.isArray(q.m) || !q.m.length || q.m.length > 40 || !q.m.every((m) => Number.isInteger(m) && m >= 0 && m < 16)) return
      hub.input(conn, q.n, q.t, q.m)
    })
    s.on('disconnect', () => hub.drop(conn))
  })

  await new Promise<void>((done, fail) => { http.once('error', fail); http.listen(o.port, '0.0.0.0', done) })
  const address = http.address()
  return {
    hub, port: typeof address === 'object' && address ? address.port : o.port,
    async close() { clearInterval(wipe); clearInterval(beat); clearInterval(loop); await io.close() },
  }
}
const decodeURIComponentSafe = (s: string) => { try { const p = decodeURIComponent(s); return p.includes('\0') ? null : p } catch { return null } }
