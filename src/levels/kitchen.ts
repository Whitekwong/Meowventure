import { viewport } from '../config/game.ts'
import type { LevelDefinition } from './lounge.ts'

const dish = { art: 'dish', width: 228, height: 38 }
export const kitchen: LevelDefinition = {
  id: 'kitchen',
  chapter: '第二关 · 厨房滑滑梯',
  title: '面粉小画家',
  worldBounds: { width: viewport.width * 3, height: viewport.height },
  spawn: { x: 240, y: 604 },
  platforms: [
    { id: 'floor', label: '地面', x: 0, y: 604, width: 3840, height: 116 },
    { id: 'box', label: '面包箱', art: 'box', x: 400, y: 520, width: 206, height: 84 },
    { id: 'first', label: '第一只餐盘', ...dish, x: 690, y: 444, slide: { range: 48, speed: 60 } },
    { id: 'second', label: '第二只餐盘', ...dish, x: 1020, y: 376, slide: { range: 48, speed: -72 } },
    { id: 'tin', label: '饼干盒', art: 'box', x: 1660, y: 520, width: 190, height: 84 },
    { id: 'island', label: '料理台', art: 'island', x: 1910, y: 436, width: 380, height: 168 },
    { id: 'chest', label: '点心盒', art: 'box', x: 3000, y: 520, width: 206, height: 84 },
    { id: 'third', label: '最后一只餐盘', ...dish, x: 3290, y: 444, slide: { range: 56, speed: 84 } },
    { id: 'counter', label: '餐台', art: 'island', x: 3610, y: 368, width: 230, height: 236 },
  ],
  sink: { id: 'sink', x: 628, y: 604, width: 662 },
  checkpoint: { id: 'mat', x: 1470, y: 604 },
  fish: [
    { id: 'bread', x: 505, y: 460 },
    { id: 'saucer', x: 805, y: 382 },
    { id: 'high', x: 1134, y: 196 },
    { id: 'baking', x: 2060, y: 374 },
    { id: 'dessert', x: 3404, y: 382 },
  ],
  prankItem: { id: 'flour', x: 2250, y: 436 },
  robot: { left: 2356, right: 2590, target: 2392, y: 604 },
  water: { id: 'tap', x: 2760, y: 604, width: 100, timing: { off: 3300, warning: 1300, on: 1600 } },
  goal: { id: 'tuna', x: 3740, y: 368 },
}
