/** Tính vị trí khung chơi và nút bấm. Hàm thuần, không đụng DOM, để kiểm thử được trên nhiều cỡ máy. */
export interface Rect { x: number; y: number; w: number; h: number }
export interface Insets { top: number; right: number; bottom: number; left: number }
export interface LayoutInput {
  w: number; h: number; insets: Insets
  touch: boolean
  /** Rộng / cao của màn chơi. */
  aspect: number
  /** Cỡ nút: 1 là chuẩn. */
  size: number
  /** 0 thấp, 1 vừa, 2 cao. */
  lift: number
  swap: boolean
  /** Màn nối dây: nút xuống thành nút ghì, hiện suốt nên phải có chỗ riêng. */
  brace?: boolean
  /** Màn có nút Bản đồ. */
  map?: boolean
  /** Chỉ dùng cho máy tính: chiều cao thanh trên và thanh dưới. */
  bars: { top: number; bottom: number }
}
export interface Layout {
  stage: Rect
  controls: null | { place: 'sides' | 'dock'; left: Rect; right: Rect; jump: Rect; down: Rect; dirZone: Rect; jumpZone: Rect; bar: Rect; chips: Rect; map: Rect }
}

const GAP = 12
/** Khoảng cách tối thiểu giữa nút và khung chơi. */
const PAD = 8
const HUD_H = 44
/** Thanh tạm dừng + đồng hồ, và cột ba nút chọn nhân vật. */
export const BAR_W = 104, CHIPS_H = HUD_H * 3 + PAD * 2, CHIP_W = 72

const fit = (box: Rect, aspect: number): Rect => {
  const w = Math.max(0, Math.min(box.w, box.h * aspect)), h = w / aspect
  return { x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w, h }
}

export function computeLayout(o: LayoutInput): Layout {
  const { w, h, insets: i, aspect } = o
  if (!o.touch) return { stage: fit({ x: 8, y: o.bars.top, w: w - 16, h: h - o.bars.top - o.bars.bottom }, aspect), controls: null }

  // Nút nằm ở góc dưới, nơi tai thỏ không che, nên được lấn nửa lề an toàn để khung chơi rộng hơn.
  const edgeL = Math.max(12, i.left / 2), edgeR = Math.max(12, i.right / 2)
  const top = Math.max(PAD, i.top), bottom = Math.max(PAD, i.bottom), base = h - bottom
  const arrowW = 60 * o.size, dirW = arrowW * 2 + GAP, jumpW = 80 * o.size, downD = 56
  const [needL, needR] = o.swap ? [jumpW, dirW] : [dirW, jumpW]
  const dirX = o.swap ? w - edgeR - dirW : edgeL, jumpX = o.swap ? edgeL : w - edgeR - jumpW

  // Cách 1, 'sides': nút và thông tin nằm ở khoảng trống hai bên. Hợp với màn hình dài (19,5:9, 20:9).
  const inner: Rect = { x: edgeL + needL + PAD, y: top, w: w - edgeL - edgeR - needL - needR - PAD * 2, h: base - top }
  let sides = fit(inner, aspect)
  sides = { ...sides, x: Math.min(inner.x + inner.w - sides.w, Math.max(inner.x, (w - sides.w) / 2)) }
  // Cách 2, 'dock': mọi thứ gom vào một dải thấp bên dưới. Hợp với màn hình ngắn hơn (16:9, máy tính bảng).
  const dockH = Math.min(110, Math.max(58, h * 0.18)) * o.size
  const dock = fit({ x: i.left + 4, y: top, w: w - i.left - i.right - 8, h: base - dockH - PAD - top }, aspect)

  if (sides.w >= dock.w) {
    const stage = sides, arrowH = 84 * o.size
    const room = Math.min(base - top - HUD_H * (o.map ? 2 : 1) - downD - arrowH - PAD * (o.map ? 4 : 3), base - top - CHIPS_H - jumpW - PAD)
    const y = base - Math.max(0, Math.min(room, o.lift * 44))
    const left = { x: dirX, y: y - arrowH, w: arrowW, h: arrowH }
    const barX = o.swap ? stage.x + stage.w + PAD : stage.x - PAD - BAR_W
    const zone = (isLeft: boolean, from: number): Rect => isLeft ? { x: 0, y: from, w: stage.x, h: h - from } : { x: stage.x + stage.w, y: from, w: w - stage.x - stage.w, h: h - from }
    return {
      stage, controls: {
        place: 'sides', left, right: { ...left, x: dirX + arrowW + GAP }, jump: { x: jumpX, y: y - jumpW, w: jumpW, h: jumpW },
        down: { x: dirX + (dirW - downD) / 2, y: left.y - downD - PAD, w: downD, h: downD },
        bar: { x: barX, y: top, w: BAR_W, h: HUD_H }, map: { x: barX, y: top + HUD_H + PAD, w: BAR_W, h: HUD_H },
        chips: { x: o.swap ? stage.x - PAD - CHIP_W : stage.x + stage.w + PAD, y: top, w: CHIP_W, h: CHIPS_H },
        // Vùng nhận chạm rộng hơn hình nút nhiều, để ngón cái không cần nhắm chính xác.
        dirZone: zone(!o.swap, top + (HUD_H + PAD) * (o.map ? 2 : 1) - PAD / 2), jumpZone: zone(o.swap, top + CHIPS_H + PAD / 2),
      },
    }
  }

  // Màn hình hẹp thì nút bớt bề ngang vừa đủ để không chạm cụm thông tin ở giữa.
  const chipsW = CHIP_W * 3 + PAD * 2, hold = o.brace ? 56 + GAP : 0, total = BAR_W + GAP + chipsW + hold
  const k = Math.min(o.size, (w - edgeL - edgeR - GAP * 3 - total) / 200)
  const aw = 60 * k, jw = 80 * k, dw = aw * 2 + GAP, [nl, nr] = o.swap ? [jw, dw] : [dw, jw]
  const y = base - dockH, dx = o.swap ? w - edgeR - dw : edgeL, left = { x: dx, y, w: aw, h: dockH }
  const hudX = edgeL + nl + GAP, hudR = w - edgeR - nr - GAP, hudY = y + (dockH - HUD_H) / 2
  const x0 = hudX + (hudR - hudX - total) / 2 + (o.swap ? 0 : hold)
  const zoneTop = dock.y + dock.h
  return {
    stage: dock, controls: {
      place: 'dock', left, right: { ...left, x: dx + aw + GAP }, jump: { x: o.swap ? edgeL : w - edgeR - jw, y, w: jw, h: dockH },
      // Nút xuống chỉ hiện khi ở thang, lúc đó tạm nằm đè lên đồng hồ chứ không che khung chơi.
      down: { x: o.swap ? x0 + total - downD : x0 - hold, y: hudY - (downD - HUD_H) / 2, w: downD, h: downD },
      // Dải dưới chật nên nút Bản đồ thay chỗ đồng hồ.
      bar: { x: o.swap ? x0 + chipsW + GAP : x0, y: hudY, w: BAR_W, h: HUD_H }, map: { x: (o.swap ? x0 + chipsW + GAP : x0) + 48, y: hudY, w: BAR_W - 48, h: HUD_H }, chips: { x: o.swap ? x0 : x0 + BAR_W + GAP, y: hudY, w: chipsW, h: HUD_H },
      dirZone: { x: o.swap ? hudR : 0, y: zoneTop, w: o.swap ? w - hudR : hudX, h: h - zoneTop }, jumpZone: { x: o.swap ? 0 : hudR, y: zoneTop, w: o.swap ? hudX : w - hudR, h: h - zoneTop },
    },
  }
}
