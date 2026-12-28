import { createHash, createHmac, timingSafeEqual } from 'node:crypto'

const sign = (body: string, secret: string) => createHmac('sha256', secret).update(body).digest('base64url')
/** Server chỉ giữ dấu băm của mã ghế, nên bản lưu gửi cho người này không làm lộ ghế của người kia. */
export const hashToken = (token: string) => createHash('sha256').update(token).digest('base64url')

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
