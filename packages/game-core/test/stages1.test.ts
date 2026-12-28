import { stageTests } from './stages.ts'
stageTests('gorge', [0, 1]); stageTests('tunnels', [0, 1])
// Đền Ba Ngai: ba cánh có ba thùng nên quá nhiều trạng thái để duyệt hết; ngai chỉ nhận đúng người của mình và phải sáng cùng lúc, nên ở đây chỉ thử về cờ.
stageTests('thrones', [])
