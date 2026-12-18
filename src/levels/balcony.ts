import { viewport } from '../config/game.ts'
import type { BalconyLevel } from './lounge.ts'

const basket = { art: 'basket', width: 206, height: 84, y: 520 }
const bench = { art: 'bench', width: 240, height: 172, y: 432 }
const rack = { art: 'rack', width: 224, height: 28 }

export const balcony: BalconyLevel = {
  id: 'balcony',
  chapter: '第三关 · 阳台晾猫日',
  title: '袜子种植家',
  worldBounds: { width: viewport.width * 3, height: viewport.height },
  spawn: { x: 316, y: 604 },
  platforms: [
    { id: 'floor', label: '地面', x: 0, y: 604, width: 3840, height: 116 },
    { id: 'basket', label: '洗衣篮', ...basket, x: 400 },
    { id: 'blue', label: '蓝衣架', ...rack, x: 690, y: 444, slide: { axis: 'y', range: 32, speed: -48 } },
    { id: 'gold', label: '黄衣架', ...rack, x: 1010, y: 368, slide: { axis: 'y', range: 48, speed: 60 } },
    { id: 'step', label: '小衣篮', ...basket, x: 1650 },
    { id: 'left', label: '左花架', ...bench, x: 1900 },
    { id: 'pot', label: '花盆', art: 'pot', x: 2220, y: 510, width: 200, height: 94 },
    { id: 'middle', label: '花盆上方的衣架', ...rack, x: 2208, y: 338, slide: { axis: 'y', range: 48, speed: -48 } },
    { id: 'right', label: '右花架', ...bench, x: 2510 },
    { id: 'last', label: '藤篮', ...basket, x: 2810 },
    { id: 'green', label: '绿衣架', ...rack, x: 3090, y: 444, slide: { axis: 'y', range: 36, speed: 60 } },
    { id: 'red', label: '红衣架', ...rack, x: 3380, y: 370, slide: { axis: 'y', range: 54, speed: -72 } },
    { id: 'shelf', label: '窗台', art: 'bench', x: 3650, y: 336, width: 190, height: 268 },
  ],
  sink: { id: 'basin', x: 630, y: 604, width: 670 },
  water: { id: 'pool', x: 3040, y: 604, width: 584 },
  checkpoint: { id: 'mat', x: 1470, y: 604 },
  fish: [
    { id: 'wash', x: 506, y: 458 },
    { id: 'sky', x: 1122, y: 171 },
    { id: 'mint', x: 1990, y: 370 },
    { id: 'rose', x: 2680, y: 370 },
    { id: 'sun', x: 3492, y: 300 },
  ],
  socks: [
    { id: 'coral', x: 2090, y: 432, facing: 1 },
    { id: 'lemon', x: 2384, y: 302, facing: 1 },
    { id: 'aqua', x: 2560, y: 432, facing: -1 },
  ],
  goal: { id: 'salmon', x: 3750, y: 336 },
}
