import { viewport } from '../config/game.ts'
import type { ClinicLevel } from './lounge'

export const ward = {
  patrol: [2830, 6300], range: 148, sight: 320, periodMs: 4800, alertMs: 240,
  hintMs: 2600, bellMs: 5600, barkMs: 7600, toss: 152, fetch: 120, safeHeight: 416,
}

export const clinic: ClinicLevel = {
  id: 'clinic', chapter: '第八关 · 宠物医院惊魂', title: '越狱总指挥',
  worldBounds: { width: viewport.width * 8, height: viewport.height },
  spawn: { x: 240, y: 604 },
  platforms: [
    { id: 'floor', label: '医院地砖', x: 0, y: 604, width: 10240, height: 116 },
    { id: 'bench', label: '候诊椅', x: 520, y: 410, width: 312, height: 150 },
    { id: 'tray', label: '托盘', x: 1910, y: 506, width: 305, height: 24, oneWay: true },
    { id: 'vent', label: '通风管', x: 2240, y: 401, width: 1210, height: 48, oneWay: true },
    { id: 'table', label: '诊疗台', x: 5040, y: 502, width: 480, height: 58 },
    { id: 'shelf', label: '药架', x: 5580, y: 400, width: 265, height: 32, oneWay: true },
    { id: 'bridge', label: '吊柜', x: 5970, y: 352, width: 310, height: 36, oneWay: true },
    { id: 'cabinet', label: '药柜', x: 6410, y: 390, width: 425, height: 36, oneWay: true },
    { id: 'bed', label: '病床', x: 5910, y: 500, width: 790, height: 60 },
    { id: 'cart', label: '推床', x: 8300, y: 510, width: 236, height: 44, slide: { range: 36, speed: 64 } },
    { id: 'lift', label: '升降床', x: 8650, y: 472, width: 205, height: 44, slide: { axis: 'y', range: 48, speed: 72 } },
    { id: 'stair', label: '药箱', x: 9270, y: 506, width: 255, height: 98 },
    { id: 'desk', label: '前台', x: 9610, y: 408, width: 630, height: 196 },
  ],
  checkpoint: { id: 'mat', x: 1320, y: 604 },
  wardMat: { id: 'ward', x: 4220, y: 604 },
  dock: { id: 'dock', x: 7950, y: 604 },
  toy: { id: 'toy', x: 1060, y: 604 },
  dog: { id: 'pup', x: 1640, y: 604 },
  bell: { id: 'call', x: 2000, y: 604 },
  key: { id: 'key', x: 3590, y: 604 },
  door: { id: 'door', x: 3890, y: 604 },
  cages: [{ id: 'momo', x: 4630, y: 604 }, { id: 'coco', x: 5340, y: 502 }, { id: 'mimi', x: 7120, y: 604 }],
  alarm: { id: 'alarm', x: 7510, y: 604 },
  water: { id: 'pool', x: 8200, y: 602, width: 745 },
  fish: [
    { id: 'under', x: 701, y: 582 }, { id: 'air', x: 2650, y: 346 },
    { id: 'keyring', x: 3620, y: 550 }, { id: 'ward-fish', x: 4800, y: 550 },
    { id: 'table-fish', x: 5170, y: 445 }, { id: 'roof', x: 6140, y: 294 },
    { id: 'cabinet-fish', x: 6580, y: 334 }, { id: 'exit', x: 7310, y: 550 },
    { id: 'float', x: 8750, y: 405 }, { id: 'box', x: 9400, y: 451 },
    { id: 'last', x: 9750, y: 350 },
  ],
  goal: { id: 'snack', x: 10060, y: 408 },
}
