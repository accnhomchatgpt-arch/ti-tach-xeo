import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import type { LevelId } from '@trio/levels'
import { tidy, type Done } from '@trio/levels/progress.ts'

const sign = (body: string, secret: string) => createHmac('sha256', secret).update(body).digest('base64url')
/** Server chỉ giữ dấu băm của mã ghế, nên bản lưu gửi cho người này không làm lộ ghế của người kia. */
export const hashToken = (token: string) => createHash('sha256').update(token).digest('base64url')

/** Dấu ngắn, một chiều: đủ để nhận ra cùng một máy mà không lộ địa chỉ hay mã của máy đó. */
export const tag = (text: string | undefined, secret: string) => (text ? sign(`tag:${text}`, secret).slice(0, 10) : '')

export function seal(data: unknown, secret: string): string {
  const body = Buffer.from(JSON.stringify(data)).toString('base64url')
  return `${body}.${sign(body, secret)}`
}
/** Trả về null nếu bản lưu bị sửa hoặc do server có khóa khác ký. */
export function unseal(text: string, secret: string): unknown {
  const [body, mac, extra] = text.split('.')
  if (!body || !mac || extra !== undefined) return null
  const a = Buffer.from(mac), b = Buffer.from(sign(body, secret))
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null
  try { return JSON.parse(Buffer.from(body, 'base64url').toString()) } catch { return null }
}

/** Tiến trình của một người, do họ tự giữ trên máy mình. Có chữ ký nên không sửa để mở khóa được. */
export const sealPass = (done: Done, secret: string) => seal({ k: 'pass', done }, secret)
export function openPass(pass: string | undefined, secret: string): LevelId[] {
  const p = pass ? (unseal(pass, secret) as { k?: unknown; done?: unknown } | null) : null
  return p?.k === 'pass' ? tidy(p.done) : []
}
