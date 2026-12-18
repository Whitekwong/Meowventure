import { viewport } from '../config/game.ts'
import type { StoreLevel } from './lounge.ts'

export const store: StoreLevel = {
  id: 'store',
  chapter: '第五关 · 夜间便利店',
  title: '尾巴收银员',
  worldBounds: { width: viewport.width * 3, height: viewport.height },
  spawn: { x: 280, y: 604 },
  platforms: [
    { id: 'floor', label: '地面', x: 0, y: 604, width: 3840, height: 116 },
    { id: 'milk', label: '牛奶箱', art: 'crate', x: 460, y: 520, width: 196, height: 84 },
    { id: 'snacks', label: '零食架', art: 'rack', x: 740, y: 436, width: 360, height: 168 },
    { id: 'tunnel', label: '高货架', art: 'rack', x: 1320, y: 286, width: 340, height: 272 },
    { id: 'counter', label: '收银台', art: 'counter', x: 2450, y: 520, width: 540, height: 84 },
    { id: 'juice', label: '果汁箱', art: 'crate', x: 3210, y: 520, width: 196, height: 84 },
    { id: 'dinner', label: '罐头架', art: 'rack', x: 3480, y: 436, width: 360, height: 168 },
  ],
  checkpoint: { id: 'rug', x: 1880, y: 604 },
  door: { id: 'sensor', x: 2180, y: 604 },
  register: { id: 'till', x: 2780, y: 520 },
  fish: [
    { id: 'milk-fish', x: 550, y: 458 },
    { id: 'high', x: 930, y: 268 },
    { id: 'under', x: 1490, y: 582 },
    { id: 'checkout', x: 2530, y: 455 },
    { id: 'juice-fish', x: 3310, y: 458 },
  ],
  water: { id: 'spill', x: 3040, y: 604, width: 136 },
  goal: { id: 'last-can', x: 3720, y: 436 },
}
