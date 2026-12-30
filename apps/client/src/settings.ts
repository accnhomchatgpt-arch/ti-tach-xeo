import { ROLES, type Input, type Role } from '@trio/game-core'

const volume = { off: 'Tắt', low: 'Nhỏ', mid: 'Vừa', high: 'Lớn' }
export const OPTIONS = {
  music: { label: 'Nhạc nền', values: volume },
  sfx: { label: 'Hiệu ứng', values: volume },
  mini: { label: 'Bản đồ nhỏ', values: { on: 'Hiện', off: 'Ẩn' } },
  view: { label: 'Góc nhìn', values: { all: 'Cả màn', follow: 'Phóng to' } },
  size: { label: 'Cỡ nút', touch: true, values: { small: 'Nhỏ', medium: 'Vừa', large: 'Lớn' } },
  lift: { label: 'Độ cao nút', touch: true, values: { low: 'Thấp', mid: 'Vừa', high: 'Cao' } },
  hand: { label: 'Nút nhảy', touch: true, values: { right: 'Bên phải', left: 'Bên trái' } },
} as const
type Volume = keyof typeof volume
export type Settings = { music: Volume; sfx: Volume; mini: 'on' | 'off'; view: 'all' | 'follow'; size: 'small' | 'medium' | 'large'; lift: 'low' | 'mid' | 'high'; hand: 'right' | 'left' }
export const VOLUME: Record<Volume, number> = { off: 0, low: 0.35, mid: 0.7, high: 1 }

const KEY = 'trio.settings', KEYS_KEY = 'trio.keys'
const defaults: Settings = { music: 'mid', sfx: 'mid', mini: 'on', view: 'all', size: 'medium', lift: 'low', hand: 'right' }
const read = (k: string) => { try { return (JSON.parse(localStorage.getItem(k) ?? '{}') ?? {}) as Record<string, unknown> } catch { return {} } } // chế độ riêng tư hoặc dữ liệu hỏng: dùng mặc định
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* không lưu được thì thôi */ } }

export function loadSettings(): Settings {
  const out: Record<string, string> = { ...defaults }, saved = read(KEY)
  if (saved.sound === 'off') out.music = out.sfx = 'off' // cài đặt của bản cũ
  for (const [k, o] of Object.entries(OPTIONS)) if (typeof saved[k] === 'string' && Object.hasOwn(o.values, saved[k])) out[k] = saved[k]
  return out as Settings
}
export const saveSettings = (s: Settings) => write(KEY, s)

// ---------- Phím ----------
export type Action = keyof Input
export const ACTIONS: Record<Action, string> = { left: 'Trái', right: 'Phải', jump: 'Nhảy', down: 'Xuống' }
export type KeyMap = Record<Role, Record<Action, string>>
export const DEFAULT_KEYS: KeyMap = {
  fire: { left: 'KeyA', right: 'KeyD', jump: 'KeyW', down: 'KeyS' },
  water: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', down: 'ArrowDown' },
  acid: { left: 'KeyJ', right: 'KeyL', jump: 'KeyI', down: 'KeyK' },
}
const all = (m: KeyMap) => ROLES.flatMap((r) => Object.values(m[r]))
export function loadKeys(): KeyMap {
  const saved = read(KEYS_KEY) as Partial<KeyMap>, out = structuredClone(DEFAULT_KEYS)
  for (const r of ROLES) for (const a of Object.keys(ACTIONS) as Action[]) { const v = saved[r]?.[a]; if (typeof v === 'string' && v && v !== 'Escape') out[r][a] = v }
  return new Set(all(out)).size === 12 ? out : structuredClone(DEFAULT_KEYS)
}
export const saveKeys = (m: KeyMap) => write(KEYS_KEY, m)
/** Gán phím. Phím đang dùng ở chỗ khác thì hai chỗ đổi phím cho nhau, nên không bao giờ trùng. */
export function assignKey(m: KeyMap, role: Role, action: Action, code: string) {
  const old = m[role][action]
  for (const r of ROLES) for (const a of Object.keys(ACTIONS) as Action[]) if (m[r][a] === code) m[r][a] = old
  m[role][action] = code
}
const NAMES: Record<string, string> = { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Space: 'Cách', Enter: 'Enter', ShiftLeft: 'Shift trái', ShiftRight: 'Shift phải', Tab: 'Tab', Backspace: 'Xóa', Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Quote: '\'', BracketLeft: '[', BracketRight: ']', Backslash: '\\', Minus: '-', Equal: '=', Backquote: '`' }
export const keyName = (code: string) => NAMES[code] ?? code.replace(/^Key|^Digit/, '').replace(/^Numpad/, 'Số ')
export const keyHint = (k: Record<Action, string>) => `${keyName(k.left)} ${keyName(k.right)} chạy, ${keyName(k.jump)} nhảy, ${keyName(k.down)} xuống`
