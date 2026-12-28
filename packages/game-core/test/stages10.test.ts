import { stageTests } from './stages.ts'
stageTests('dam', [0]); stageTests('mirrors', [])
// Khu buộc dây và Thành Phố Gương không duyệt hết được: chỉ kiểm tra cờ và việc cả đội về cờ.
stageTests('mine', []); stageTests('volcano', [0])
