// Gói người chơi tự động để chạy trong trình duyệt khi kiểm thử. Không có trong bản phát hành.
import { compileLevel, type Role } from '@trio/game-core'
import { labSolution, Pilot, templeSolution } from './bot.ts'
import { levels } from './index.ts'

export const pilot = (id: 'temple' | 'lab', team: Role[], me: Role) => new Pilot(compileLevel(levels[id], team), team, me, (id === 'temple' ? templeSolution : labSolution)(team))
