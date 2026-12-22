import type { ChristmasLevel } from './lounge'

export const christmas: ChristmasLevel = {
  id: 'christmas',
  chapter: '隐藏关 · 平安夜响叮当',
  title: '平安夜叫醒全城',
  worldBounds: { width: 3200, height: 720 },
  spawn: { x: 284, y: 604 },
  platforms: [
    { id: 'floor', label: '雪地', x: 0, y: 604, width: 3200, height: 116 },
    { id: 'red', label: '红礼盒', art: 'red', x: 450, y: 516, width: 320, height: 88 },
    { id: 'bridge', label: '雪橇', art: 'sleigh', x: 920, y: 456, width: 350, height: 104 },
    { id: 'mint', label: '绿礼盒', art: 'mint', x: 2300, y: 516, width: 260, height: 88 },
    { id: 'berry', label: '红礼盒', art: 'red', x: 2600, y: 432, width: 226, height: 172 },
    { id: 'gold', label: '金礼盒', art: 'gold', x: 2850, y: 348, width: 316, height: 256 },
  ],
  bells: [
    { id: 'do', x: 710, y: 516 },
    { id: 'mi', x: 1510, y: 604 },
    { id: 'sol', x: 2500, y: 516 },
  ],
  fish: [
    { id: 'first', x: 562, y: 453 },
    { id: 'under', x: 1095, y: 582 },
    { id: 'arch', x: 2057, y: 434 },
    { id: 'mintFish', x: 2370, y: 452 },
    { id: 'berryFish', x: 2705, y: 370 },
  ],
  checkpoint: { id: 'rug', x: 1780, y: 604 },
  water: { id: 'melt', x: 2000, y: 604, width: 114 },
  goal: { id: 'dinner', x: 3040, y: 348 },
}
