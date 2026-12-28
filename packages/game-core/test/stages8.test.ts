import { stageTests } from './stages.ts'
stageTests('springs', [0, 1]); stageTests('skygarden', [0]); stageTests('avalanche', [0])
// Nắm tay nhau thì không ai đi một mình được: chỉ kiểm tra cờ và việc cả đội về cờ.
stageTests('handhold', [])
