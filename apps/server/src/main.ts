import { randomBytes } from 'node:crypto'
import { existsSync } from 'node:fs'
import { networkInterfaces } from 'node:os'
import { fileURLToPath } from 'node:url'
import { startServer } from './server.ts'

const env = process.env, dist = fileURLToPath(new URL('../../client/dist', import.meta.url))
if (!env.ROOM_SECRET) console.warn('Chưa đặt ROOM_SECRET: nếu server khởi động lại, các phòng đang mở sẽ mất.')
const server = await startServer({
  port: Number(env.PORT ?? 3000), secret: env.ROOM_SECRET || randomBytes(32).toString('hex'),
  origins: (env.CLIENT_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean),
  ...(env.IP_HEADER ? { ipHeader: env.IP_HEADER.toLowerCase() } : {}), maxRooms: Number(env.MAX_ROOMS) || 0, openAll: env.OPEN_ALL_LEVELS === '1', ...(existsSync(`${dist}/index.html`) ? { clientDir: dist } : {}),
})
console.log(`Máy chủ đang chạy. Trên máy này: http://localhost:${server.port}`)
for (const list of Object.values(networkInterfaces())) for (const n of list ?? []) if (n.family === 'IPv4' && !n.internal) console.log(`Điện thoại cùng Wi-Fi: http://${n.address}:${server.port}`)
for (const sig of ['SIGINT', 'SIGTERM'] as const) process.once(sig, () => { void server.close().then(() => process.exit(0)) })
