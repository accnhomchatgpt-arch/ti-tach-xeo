import { ROLES, type Role } from '@trio/game-core'

/** Những gì một người đã chơi trong phòng này. */
export interface History { roles: Partial<Record<Role, number>>; slots: number[]; last: Role | null }
export const newHistory = (): History => ({ roles: {}, slots: [0, 0, 0], last: null })

export interface Assignment { roles: Role[]; slots: Role[] }

function* pick<T>(from: readonly T[], n: number): Generator<T[]> {
  if (!n) { yield []; return }
  for (const x of from) for (const rest of pick(from.filter((y) => y !== x), n - 1)) yield [x, ...rest]
}

/**
 * Chọn nhân vật và vai puzzle cho từng người, theo đúng thứ tự `players`.
 * Mọi cách phân vai của level đều đã qua kiểm tra, nên chỉ còn chọn cách ít lặp lại nhất:
 * ưu tiên nhân vật người đó ít chơi, rồi vai puzzle ít giữ, rồi nhân vật ít xuất hiện trong phòng.
 * `keep`: nhân vật phải giữ nguyên của từng người, dùng khi cả đội đi tiếp sang màn sau.
 */
export function assignRoles(players: readonly History[], used: Partial<Record<Role, number>>, random: () => number, keep: (Role | undefined)[] = []): Assignment {
  let best: Assignment[] = [], low = Infinity
  for (const roles of pick(ROLES, players.length)) for (const seats of pick(players.map((_, i) => i), players.length)) {
    if (roles.some((r, i) => keep[i] && keep[i] !== r)) continue
    let score = 0
    players.forEach((h, i) => {
      const role = roles[i]!
      score += 4 * (h.roles[role] ?? 0) ** 2 + 2 * h.slots[seats[i]!]! ** 2 + (h.last === role ? 6 : 0) + 3 * (used[role] ?? 0)
    })
    if (score > low) continue
    if (score < low) { low = score; best = [] }
    const slots: Role[] = []
    seats.forEach((seat, i) => { slots[seat] = roles[i]! })
    best.push({ roles, slots })
  }
  return best[Math.floor(random() * best.length)]!
}
