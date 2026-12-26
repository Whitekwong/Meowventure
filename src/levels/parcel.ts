import { viewport } from '../config/game.ts'
import type { ParcelLevel } from './lounge'

export const freight = {
  scanRadius: 45, clearance: 44, rollMs: 1650, climbSpeed: 164, slipSpeed: 85,
  kickMs: 420, kickSpeed: 350, secretRadius: 155,
}

export const parcel: ParcelLevel = {
  id: 'parcel', chapter: '第六关 · 快递大逃亡', title: '逆向物流专家',
  worldBounds: { width: viewport.width * 7, height: viewport.height },
  spawn: { x: 250, y: 604 },
  platforms: [
    { id: 'floor', label: '仓库地面', x: 0, y: 604, width: 8960, height: 116 },
    { id: 'in', label: '收件箱', x: 1410, y: 520, width: 220, height: 84 },
    { id: 'blue', label: '蓝标箱', x: 1720, y: 436, width: 250, height: 86, slide: { range: 45, speed: 60 } },
    { id: 'red', label: '红标箱', x: 2080, y: 370, width: 230, height: 86, slide: { axis: 'y', range: 42, speed: -60 } },
    { id: 'out', label: '分拣台', x: 2450, y: 496, width: 190, height: 108 },
    { id: 'rack', label: '退货架', x: 3200, y: 316, width: 1200, height: 242, climb: true },
    { id: 'west', label: '易碎箱左侧', x: 4770, y: 316, width: 150, height: 242, climb: true },
    { id: 'roof', label: '纸箱顶', x: 4920, y: 316, width: 520, height: 36 },
    { id: 'east', label: '易碎箱右侧', x: 5440, y: 316, width: 150, height: 242, climb: true },
    { id: 'wall', label: '高货架', x: 6420, y: 288, width: 340, height: 316, climb: true },
    { id: 'load', label: '装货台', x: 7150, y: 516, width: 250, height: 88 },
    { id: 'lift', label: '吊箱', x: 7510, y: 438, width: 205, height: 88, slide: { axis: 'y', range: 62, speed: 86 } },
    { id: 'truck', label: '转运箱', x: 7830, y: 370, width: 205, height: 88, slide: { range: 38, speed: 76 } },
    { id: 'drop', label: '落货箱', x: 8160, y: 428, width: 210, height: 88, slide: { axis: 'y', range: 78, speed: -96 } },
    { id: 'van', label: '快递车', x: 8490, y: 426, width: 470, height: 178, climb: true },
  ],
  scanners: [{ id: 'laser1', x: 890, y: 604 }, { id: 'laser2', x: 1190, y: 604 },
    { id: 'laser3', x: 7050, y: 604 }],
  belts: [
    { left: 400, right: 1320, speed: 105 },
    { left: 3220, right: 4380, speed: -82, reversible: true },
    { left: 5640, right: 5900, speed: -100 },
  ],
  checkpoint: { id: 'sorting', x: 1520, y: 520 },
  dock: { id: 'dock', x: 6110, y: 604 },
  lever: { id: 'switch', x: 3840, y: 316 },
  box: { id: 'return', x: 4140, y: 316 },
  printer: { id: 'scanner', x: 3610, y: 316 },
  secret: { id: 'mint', x: 5180, y: 604 },
  sink: { id: 'sort-pit', x: 1640, y: 602, width: 810 },
  water: { id: 'load-pit', x: 7400, y: 602, width: 1090 },
  fish: [
    { id: 'first', x: 550, y: 546 },
    { id: 'low', x: 1050, y: 581 },
    { id: 'sort', x: 1865, y: 372 },
    { id: 'high', x: 2205, y: 230 },
    { id: 'under', x: 3750, y: 581 },
    { id: 'lever-fish', x: 3390, y: 250 },
    { id: 'mint-fish', x: 5180, y: 542 },
    { id: 'kick', x: 6200, y: 226 },
    { id: 'freight', x: 7932, y: 302 },
    { id: 'last', x: 8265, y: 282 },
  ],
  goal: { id: 'road-snack', x: 8790, y: 426 },
}
