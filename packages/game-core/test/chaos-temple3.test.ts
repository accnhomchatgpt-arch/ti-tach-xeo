import { chaosTests } from './chaos.ts'
chaosTests('temple', [['fire', 'water', 'acid'], ['acid', 'fire', 'water'], ['water', 'acid', 'fire']])
