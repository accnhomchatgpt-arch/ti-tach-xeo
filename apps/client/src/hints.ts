import type { LevelId } from '@trio/levels'
import { SKETCHES } from '@trio/levels/world.ts'

/** Gợi ý lời giải, dùng để chơi thử một mình. {a} {b} {c} là vai trong đội, {z} là nguyên tố vắng mặt. */
export const HINTS: Record<LevelId, { two: string[]; three: string[] }> = {
  ...(Object.fromEntries(Object.entries(SKETCHES).map(([id, q]) => [id, { two: q.hint2, three: q.hint3 }])) as Record<keyof typeof SKETCHES, { two: string[]; three: string[] }>),
  temple: {
    two: ['{b} đi tuyến của mình, gạt cần, rồi quay lại thang.', '{a} đi tuyến của mình, đứng giữ nút: cầu tuyến {z} hiện ra.', '{b} qua cầu tuyến {z}, giữ nút cuối tuyến: cửa của {a} mở.', '{a} sang phòng giữa, giữ nút bên trái thang: cửa của {b} mở hẳn.', '{b} đứng lên thang máy, {a} giữ nút sát thang máy để đưa {b} lên.', '{b} gạt cần bên phải: từ giờ ai bước vào thang máy cũng tự lên.', 'Hai người giữ hai nút ngoài cùng của sảnh, rồi một người chạy tới nút giữa trong 6 giây.'],
    three: ['{a} đi tuyến của mình, giữ nút: cửa của {b} mở.', '{b} sang phòng giữa, giữ nút bên trái thang: cửa của {c} mở hẳn.', '{c} đứng lên thang máy. {a} vẫn giữ nút, {b} giữ nút sát thang máy.', '{c} gạt cần bên phải sảnh: cửa của {a} mở, thang máy tự chạy.', 'Ba người cùng giữ ba nút trong sảnh một giây.'],
  },
  lab: {
    two: ['Mỗi người đứng lên nút có biểu tượng của mình.', 'Nhặt đủ vật phẩm thì cửa thứ hai mở.', 'Lên thang, đi nhờ bè qua hồ, lên thang trái.', 'Gạt cần: có 25 giây để thoát.', 'Một người giữ nút trước cửa, người kia qua rồi giữ nút bên trong.'],
    three: ['Mỗi người đứng lên nút có biểu tượng của mình.', 'Nhặt đủ vật phẩm thì cửa thứ hai mở.', 'Lên thang, đi nhờ bè qua hồ, lên thang trái.', 'Gạt cần: có 25 giây để thoát.', 'Một người giữ nút trước cửa, hai người kia qua rồi giữ nút bên trong.'],
  },
  training: { two: ['Tới cửa cùng màu.'], three: ['Tới cửa cùng màu.'] },
}
