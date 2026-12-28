import { stageTests } from './stages.ts'
stageTests('shrine', [0]); stageTests('fortress', [0])
// Khu buộc dây (chặng 2) có quá nhiều thế đứng để duyệt hết; cửa ở đó cần hai người đứng hai nút cách nhau 3,3 ô cùng lúc.
stageTests('bonds', [0, 2])
