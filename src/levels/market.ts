import { viewport } from '../config/game.ts'
import type { MarketLevel } from './lounge'

export const chase = {
  crashMs: 2800, start: 4470, finish: 10770, lead: 390, speed: 294, sprint: 316,
  slowMs: 1100, reach: 68,
}

function stall(x: number, width = 360, swing = 0) {
  return [
    { id: 'stall' + x, label: '摊位', x, y: 502, width, height: 58 },
    { id: 'awning' + x, label: '雨棚', x: x + 255, y: 402, width: 295, height: 28, oneWay: true },
    { id: 'lamp' + x, label: '灯笼架', x: x + 543, y: 300, width: 255, height: 24, oneWay: true,
      slide: swing ? { range: swing, speed: 85 } : undefined },
  ]
}

export const market: MarketLevel = {
  id: 'market', chapter: '第九关 · 夜市大作战', title: '夜市终结者',
  worldBounds: { width: viewport.width * 9, height: viewport.height },
  spawn: { x: 240, y: 604 },
  platforms: [
    { id: 'floor', label: '石板路', x: 0, y: 604, width: 11520, height: 116 },
    ...stall(560), ...stall(1830), ...stall(2990, 440),
    ...stall(4840, 285), ...stall(5950, 370, 42), ...stall(7430, 445), ...stall(8500, 310),
    ...stall(9670, 305, 65),
    { id: 'step', label: '木箱', x: 10820, y: 506, width: 244, height: 98 },
    { id: 'roof', label: '瓦屋顶', x: 11160, y: 405, width: 360, height: 199 },
  ],
  checkpoint: { id: 'mat', x: 1430, y: 604 },
  dock: { id: 'alley', x: 4240, y: 604 },
  grill: { id: 'grill', x: 3240, y: 502 },
  crates: [5630, 8270, 9370].map(x => ({ id: 'box' + x, x, y: 604 })),
  sink: { id: 'drain', x: 2720, y: 602, width: 143 },
  water: { id: 'canal', x: 7000, y: 602, width: 168 },
  fish: [
    { id: 'low', x: 730, y: 581 }, { id: 'light', x: 2470, y: 243 },
    { id: 'grill-fish', x: 3080, y: 446 }, { id: 'lantern', x: 3630, y: 244 },
    { id: 'fruit', x: 4010, y: 550 }, { id: 'first-stall', x: 5000, y: 450 },
    { id: 'high', x: 6590, y: 245 }, { id: 'jump', x: 7080, y: 451 },
    { id: 'second-stall', x: 7570, y: 445 }, { id: 'third-stall', x: 8630, y: 442 },
    { id: 'last-light', x: 10310, y: 244 }, { id: 'tile', x: 10940, y: 450 },
  ],
  goal: { id: 'snack', x: 11390, y: 405 },
}
