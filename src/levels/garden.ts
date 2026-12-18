import { viewport } from '../config/game.ts'
import type { GardenLevel } from './lounge.ts'

export const garden: GardenLevel = {
  id: 'garden',
  chapter: '第四关 · 纸箱花园',
  title: '毛线驯犬师',
  worldBounds: { width: viewport.width * 3, height: viewport.height },
  spawn: { x: 280, y: 604 },
  platforms: [
    { id: 'floor', label: '地面', x: 0, y: 604, width: 3840, height: 116 },
    { id: 'stump', label: '树桩', art: 'stump', x: 2970, y: 520, width: 212, height: 84 },
    { id: 'step', label: '小树桩', art: 'stump', x: 3340, y: 520, width: 206, height: 84 },
    { id: 'table', label: '野餐桌', art: 'picnic', x: 3570, y: 432, width: 270, height: 172 },
  ],
  guards: [
    { id: 'pup', x: 1490, y: 410, left: 530, boxes: [730, 1210] },
    { id: 'hound', x: 2890, y: 410, left: 1980, boxes: [2140, 2620] },
  ],
  checkpoint: { id: 'rug', x: 1670, y: 604 },
  yarn: { id: 'yarn', x: 1860, y: 604 },
  fish: [
    { id: 'path', x: 438, y: 545 },
    { id: 'butterfly', x: 970, y: 425 },
    { id: 'meadow', x: 1700, y: 545 },
    { id: 'trail', x: 2380, y: 545 },
    { id: 'oak', x: 3440, y: 460 },
  ],
  water: { id: 'pond', x: 3198, y: 604, width: 130 },
  goal: { id: 'picnic-can', x: 3738, y: 432 },
}
