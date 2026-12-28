import { compileLevel, ROLES, validateLevel, type LevelFile } from '@trio/game-core'
import lab from './data/lab.json' with { type: 'json' }
import temple from './data/temple.json' with { type: 'json' }
import training from './data/training.json' with { type: 'json' }

function load(raw: unknown): LevelFile {
  const file = raw as LevelFile
  const errors = validateLevel(file)
  if (errors.length) throw new Error(`Level "${file.id}" sai dữ liệu:\n${errors.join('\n')}`)
  return file
}

export const levels = { temple: load(temple), lab: load(lab), training: load(training) }
export type LevelId = keyof typeof levels
/** Màn kế tiếp; màn cuối thì không có. */
export const nextLevel: Partial<Record<LevelId, LevelId>> = { training: 'temple', temple: 'lab' }
/** Sân tập, không có puzzle nên giống nhau với mọi đội. */
export const trainingLevel = compileLevel(levels.training, ROLES)
