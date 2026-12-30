import { afterEach, describe, expect, it, vi } from 'vitest'
import { ROLES } from '@trio/game-core'
import { chordNotes, noteHz, songSeconds, SONGS } from '../src/music.ts'
import { assignKey, DEFAULT_KEYS, keyHint, loadKeys, loadSettings, saveKeys } from '../src/settings.ts'

const store = (init: Record<string, string>) => { const m = new Map(Object.entries(init)); vi.stubGlobal('localStorage', { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => m.set(k, v) }) }
afterEach(() => vi.unstubAllGlobals())

describe('cài đặt', () => {
  it('đọc được cài đặt của bản cũ, bỏ qua giá trị lạ', () => {
    store({ 'trio.settings': '{"sound":"off","size":"large","view":"toString","hand":5}' })
    expect(loadSettings()).toEqual({ music: 'off', sfx: 'off', mini: 'on', view: 'all', size: 'large', lift: 'low', hand: 'right' })
    store({ 'trio.settings': 'hỏng' }); expect(loadSettings().music).toBe('mid')
  })
  it('đổi phím: phím đã có chủ thì hoán đổi, không bao giờ trùng', () => {
    store({}); const k = loadKeys(); assignKey(k, 'fire', 'jump', 'Space'); assignKey(k, 'water', 'left', 'KeyA')
    expect([k.fire.jump, k.water.left, k.fire.left]).toEqual(['Space', 'KeyA', 'ArrowLeft']); expect(new Set(ROLES.flatMap((r) => Object.values(k[r]))).size).toBe(12)
    saveKeys(k); expect(loadKeys()).toEqual(k); expect(keyHint(k.fire)).toBe('← D chạy, Cách nhảy, S xuống'); expect(DEFAULT_KEYS.fire.jump).toBe('KeyW')
  })
  it('phím đã lưu bị hỏng hoặc trùng thì về mặc định', () => {
    for (const bad of ['[]', '{"fire":{"left":"KeyD"}}', '{"fire":7}', 'null']) { store({ 'trio.keys': bad }); expect(loadKeys()).toEqual(DEFAULT_KEYS) }
  })
})

describe('nhạc nền', () => {
  for (const [id, s] of Object.entries(SONGS)) it(`${id}: đủ ô nhịp, nốt đầu ô thuộc hợp âm`, () => {
    expect(s.tune.length).toBe(s.chords.length); expect(s.bpm).toBeGreaterThanOrEqual(140); expect(songSeconds(s)).toBeGreaterThan(30)
    s.tune.forEach((bar, i) => {
      const cells = bar.split(' '); expect(cells).toHaveLength(8)
      const pc = (f: number) => Math.round(12 * Math.log2(f / 440) + 69) % 12
      for (const n of cells) if (n !== '.') { expect(noteHz(n)).toBeGreaterThan(190); expect(noteHz(n)).toBeLessThan(1200) }
      if (cells[0] !== '.') expect(chordNotes(s.chords[i]!, 4).map((m) => m % 12), `ô ${i + 1}`).toContain(pc(noteHz(cells[0]!)))
    })
  })
})
