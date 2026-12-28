import { levels, type LevelId } from './index.ts'

/**
 * Luật tiến trình, dùng chung cho server và giao diện. Thứ tự lấy từ `levels`, nên thêm màn vào đó là đủ:
 * màn mới tự có số thứ tự, ổ khóa và được đếm vào "đã hoàn thành x/y".
 * Chỉ lưu những màn đã hoàn thành (theo tên, không theo số). Màn cao nhất đã mở được tính ra từ đó, nên hai thứ không bao giờ lệch nhau.
 */
export type Done = readonly LevelId[]

/** Sân tập không tính vào tiến trình và lúc nào cũng mở. */
const PRACTICE: readonly LevelId[] = ['training']
export const CAMPAIGN: readonly LevelId[] = (Object.keys(levels) as LevelId[]).filter((id) => !PRACTICE.includes(id))
const place = new Map(CAMPAIGN.map((id, i) => [id, i]))

/** Bỏ mọi thứ không phải màn đang có, xếp lại theo thứ tự chơi. */
export const tidy = (raw: unknown): LevelId[] => (Array.isArray(raw) ? CAMPAIGN.filter((id) => raw.includes(id)) : [])
/** Màn đầu luôn mở; màn khác mở khi màn ngay trước đã xong. Màn đã xong thì chơi lại được, kể cả khi sau này có màn mới chen vào trước nó. */
export function isOpen(done: Done, id: LevelId): boolean {
  const i = place.get(id)
  return i === undefined ? PRACTICE.includes(id) : i === 0 || done.includes(id) || done.includes(CAMPAIGN[i - 1]!)
}
/** Màn đang tới lượt: màn đầu tiên chưa xong. Xong hết thì là màn cuối. */
export const current = (done: Done): LevelId => CAMPAIGN.find((id) => !done.includes(id)) ?? CAMPAIGN.at(-1)!
/** Ghi nhận hoàn thành. Màn chưa mở thì không tính. */
export const finish = (done: Done, id: LevelId): LevelId[] => tidy(isOpen(done, id) ? [...done, id] : done)
/** Tiến trình chung của một đội: những màn mà ai cũng đã xong. */
export const shared = (team: Done[]): LevelId[] => CAMPAIGN.filter((id) => team.every((d) => d.includes(id)))
export const numberOf = (id: LevelId) => (place.get(id) ?? -1) + 1
