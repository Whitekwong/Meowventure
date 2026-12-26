import type { RoofLevel } from './lounge'

export const flight = {
  start: 5400, finish: 12050, lead: 475, speed: 302, beam: 115,
  patrol: 4040, range: 490, lockMs: 880, interceptMs: 1720,
  lift: 680, wind: 38, shelter: 150, ventRadius: 100,
}

const ropes = [740, 3180, 5900, 8950, 11100]
export const roof: RoofLevel = {
  id: 'roof', chapter: '第十关 · 屋顶上的猫', title: '城市头号嫌疑猫',
  worldBounds: { width: 12800, height: 720 },
  spawn: { x: 230, y: 604 },
  platforms: [
    { id: 'floor', label: '青瓦', x: 0, y: 604, width: 12800, height: 116 },
    ...[1800, 7580, 10100].map(x => ({
      id: 'tower' + x, label: '水塔', x, y: 354, width: 385, height: 250, climb: true,
    })),
    ...ropes.map(x => ({ id: 'line' + x, label: '晾衣绳', x, y: 385, width: 540, height: 18, oneWay: true })),
    { id: 'step', label: '窗台', x: 12330, y: 504, width: 470, height: 100 },
  ],
  vents: ropes.map(x => x - 130),
  shelters: [3980, 7020, 9720, 10840],
  checkpoint: { id: 'mat', x: 2580, y: 604 },
  dock: { id: 'launch', x: 5140, y: 604 },
  mirrors: [{ id: 'west', x: 3520, y: 385 }, { id: 'east', x: 11450, y: 385 }],
  sink: { id: 'runoff', x: 4500, y: 602, width: 130 },
  water: { id: 'pool', x: 8360, y: 602, width: 135 },
  fish: ([
    [1010, 329], [2010, 299], [2810, 550], [3380, 332],
    [4565, 452], [6150, 332], [7030, 570], [7790, 298],
    [8430, 452], [9230, 332], [10300, 298], [11300, 332],
  ] as const).map(([x, y], i) => ({ id: 'fish' + i, x, y })),
  goal: { id: 'dinner', x: 12610, y: 504 },
}
