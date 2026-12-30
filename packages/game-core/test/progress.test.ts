import { levels, nextLevel, type LevelId } from '@trio/levels'
import { CAMPAIGN, current, finish, isOpen, numberOf, tidy } from '@trio/levels/progress.ts'
import { expect, it } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'

it('không có hai màn trùng mã: màn sau sẽ lặng lẽ đè mất màn trước', () => {
  const dir = new URL('../../levels/', import.meta.url), ids = readdirSync(dir).filter((f) => f.endsWith('.ts') && !f.includes('solutions') && !f.startsWith('.')).flatMap((f) => [...readFileSync(new URL(f, dir), 'utf8').matchAll(/\bid: '([a-z]+)', name: /g)].map((m) => m[1]!))
  expect(ids.length).toBeGreaterThan(95); expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([])
})

it('thứ tự màn: liền nhau, không thiếu màn nào, Sân tập đứng ngoài', () => {
  expect(CAMPAIGN).toHaveLength(Object.keys(levels).length - 1); expect(CAMPAIGN[0]).toBe('temple'); expect(numberOf('temple')).toBe(1); expect(numberOf('training')).toBe(0)
  CAMPAIGN.forEach((id, i) => expect(nextLevel[id]).toBe(CAMPAIGN[i + 1]))
})
it('đi từng màn: luôn chỉ mở thêm đúng một màn', () => {
  let done: LevelId[] = []
  for (const [i, id] of CAMPAIGN.entries()) {
    expect(CAMPAIGN.filter((x) => isOpen(done, x))).toEqual(CAMPAIGN.slice(0, i + 1)); expect(current(done)).toBe(id)
    for (const far of CAMPAIGN.slice(i + 1)) expect(finish(done, far)).toEqual(done) // màn khóa thì không ghi được
    done = finish(done, id); expect(finish(done, id)).toEqual(done)
  }
  expect(done).toEqual(CAMPAIGN); expect(current(done)).toBe(CAMPAIGN.at(-1)); expect(finish([], 'training')).toEqual([]); expect(isOpen([], 'training')).toBe(true)
})
it('dữ liệu rác bị lọc; đội tính theo phần chung', () => {
  for (const raw of [null, 5, 'temple', {}, ['x', '__proto__', 'constructor']]) expect(tidy(raw)).toEqual([])
  expect(isOpen([], 'constructor' as LevelId)).toBe(false)
})
it('sau này chen màn mới vào giữa: màn đã xong vẫn chơi lại được, màn mới thành màn đang tới lượt', () => {
  const done = CAMPAIGN.slice(0, 6).filter((_, i) => i !== 3); expect(current(done)).toBe(CAMPAIGN[3]); expect(isOpen(done, CAMPAIGN[5]!)).toBe(true); expect(isOpen(done, CAMPAIGN[6]!)).toBe(true); expect(isOpen(done, CAMPAIGN[7]!)).toBe(false)
})
