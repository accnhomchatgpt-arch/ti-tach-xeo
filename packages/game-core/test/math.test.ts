import { readdirSync, readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { cos, hypot, sin } from '../src/index.ts'

it('sin, cos, hypot tự viết khớp với phép tính chuẩn', () => {
  for (let i = -2000; i <= 2000; i++) { const a = (i / 2000) * Math.PI; expect(Math.abs(sin(a) - Math.sin(a))).toBeLessThan(1e-14); expect(Math.abs(cos(a) - Math.cos(a))).toBeLessThan(1e-14) }
  expect(hypot(3, 4)).toBe(5)
})
it('luật chơi không dùng phép tính mà mỗi trình duyệt có thể ra khác nhau', () => {
  const dir = new URL('../src/', import.meta.url), draw = new URL('../../levels/draw.ts', import.meta.url)
  for (const f of [...readdirSync(dir).map((n) => new URL(n, dir)), draw]) expect(readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''), String(f)).not.toMatch(/Math\.(sin|cos|tan|a(sin|cos|tan2?)|hypot|pow|exp|log|random|cbrt)|\w \*\* /)
})
