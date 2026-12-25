import { viewport } from '../config/game.ts'
import type { SudsLevel } from './lounge'

export const wash = {
  lifeMs: 2300, refillMs: 1300, riseMs: 1050, foamMs: 1800,
  wetLeft: 3340, wetRight: 4730, glide: 580, acceleration: 660, drag: 340,
  fanLeft: 5580, fanRight: 6090, gust: 340, flatGust: 40, tailwind: 125,
  towel: 6450, chain: 5,
}

function bubble(id: string, label: string, center: number, lift = 42) {
  return { id, label, x: center - 86, y: 515, width: 172, height: 30, lift }
}

export const suds: SudsLevel = {
  id: 'suds', chapter: '第七关 · 泡泡洗衣店', title: '泡沫经济学家',
  worldBounds: { width: viewport.width * 7, height: viewport.height },
  spawn: { x: 240, y: 604 },
  platforms: [
    { id: 'floor', label: '瓷砖', x: 0, y: 604, width: 8960, height: 116 },
    bubble('rise', '大泡泡', 695, 156),
    { id: 'counter', label: '洗衣台', x: 898, y: 354, width: 440, height: 250, climb: 'right' },
    ...Array.from({ length: wash.chain }, (_, i) => bubble('hop' + i, '彩泡' + (i + 1), 1740 + i * 276)),
    { id: 'basket', label: '衣篮', x: 4860, y: 510, width: 235, height: 94 },
    { id: 'bench', label: '熨衣板', x: 5150, y: 420, width: 355, height: 138, climb: 'right' },
    { id: 'towel', label: '浴巾架', x: wash.towel, y: 295, width: 485, height: 309, climb: true },
    bubble('rinse', '漂洗泡泡', 8100),
    bubble('dry', '脱水泡泡', 8380),
    { id: 'exit', label: '取衣台', x: 8590, y: 446, width: 370, height: 158 },
  ],
  checkpoint: { id: 'mat', x: 3170, y: 604 },
  dock: { id: 'dry-mat', x: 7790, y: 604 },
  bottles: [
    { id: 'rose', x: 1200, y: 354, scent: '玫瑰' },
    { id: 'lemon', x: 4980, y: 510, scent: '柠檬' },
    { id: 'mint', x: 6800, y: 295, scent: '薄荷' },
  ],
  washer: { id: 'switch', x: 7380, y: 604 },
  sink: { id: 'drain', x: 4000, y: 602, width: 318 },
  water: { id: 'rinse-pool', x: 7950, y: 602, width: 640 },
  fish: [
    { id: 'soap', x: 460, y: 550 },
    { id: 'rose-fish', x: 1010, y: 295 },
    { id: 'rainbow', x: 2016, y: 465 },
    { id: 'foam', x: 2844, y: 465 },
    { id: 'jump', x: 4150, y: 445 },
    { id: 'lemon-fish', x: 4900, y: 452 },
    { id: 'high', x: 5340, y: 273 },
    { id: 'wind', x: 5820, y: 582 },
    { id: 'mint-fish', x: 6570, y: 237 },
    { id: 'rinse-fish', x: 8380, y: 456 },
  ],
  goal: { id: 'snack', x: 8820, y: 446 },
}
