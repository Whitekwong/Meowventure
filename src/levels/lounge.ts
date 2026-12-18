import { catBody, viewport } from '../config/game.ts'

export type Point = { x: number; y: number }
type Size = { width: number; height: number }
type Item = Point & { id: string }
type Platform = Item & Size & { label: string; art?: string; slide?: { range: number; speed: number } }

// Platform positions are top-left, fish are centered and other points are feet.
export interface LevelDefinition {
  id: 'lounge' | 'kitchen'
  chapter: string
  title: string
  worldBounds: Size
  spawn: Point
  platforms: Platform[]
  checkpoint: Item
  fish: Item[]
  goal: Item
  water: Item & { width: number; timing?: { off: number; warning: number; on: number } }
  sink?: Item & { width: number }
  prankItem: Item
  robot: { left: number; right: number; target: number; y: number }
}

export const lounge: LevelDefinition = {
  id: 'lounge',
  chapter: '第一关 · 沙发底下有什么',
  title: '移动杯架',
  worldBounds: { width: viewport.width * 3, height: viewport.height },
  spawn: { x: 334, y: 604 },
  platforms: [
    { id: 'floor', label: '地面', x: 0, y: 604, width: 3840, height: 116 },
    { id: 'stool', label: '脚凳', art: 'stool', x: 460, y: 516, width: 188, height: 88 },
    { id: 'sofa', label: '沙发', art: 'sofa', x: 788, y: 432, width: 632, height: 126 },
    { id: 'pillow', label: '靠垫', art: 'pillow', x: 1010, y: 356, width: 236, height: 76 },
    { id: 'arm', label: '扶手', art: 'arm', x: 1246, y: 318, width: 174, height: 114 },
    { id: 'seat', label: '矮凳', art: 'stool', x: 1790, y: 516, width: 188, height: 88 },
    { id: 'tea', label: '茶几', art: 'table', x: 2030, y: 432, width: 340, height: 172 },
    { id: 'step', label: '小凳', art: 'stool', x: 2540, y: 516, width: 188, height: 88 },
    { id: 'books', label: '书堆', art: 'books', x: 3100, y: 516, width: 188, height: 88 },
    { id: 'lower', label: '餐车下层', art: 'shelf', x: 3330, y: 432, width: 198, height: 172 },
    { id: 'upper', label: '餐车上层', art: 'cart', x: 3528, y: 348, width: 286, height: 256 },
  ],
  checkpoint: { id: 'rug', x: 1610, y: 604 },
  fish: [
    { id: 'fish1', x: 555, y: 448 },
    { id: 'fish2', x: 896, y: 366 },
    { id: 'fish3', x: 1100, y: 582 },
    { id: 'fish4', x: 2140, y: 368 },
    { id: 'fish5', x: 3420, y: 364 },
  ],
  prankItem: { id: 'mug', x: 2336, y: 432 },
  robot: { left: 2434, right: 2660, target: 2470, y: 604 },
  water: { id: 'spill', x: 2830, y: 604, width: 114 },
  goal: { id: 'dinner', x: 3694, y: 348 },
}

export function blockedAbove(point: Point, platforms: Platform[]) {
  const half = catBody.width / 2
  return platforms.some(p => p.x < point.x + half && p.x + p.width > point.x - half &&
    p.y < point.y && p.y + p.height > point.y - catBody.height)
}

export function validateLevel(level: LevelDefinition) {
  const { id, worldBounds, spawn, platforms, fish, goal, checkpoint, water, prankItem, robot } = level
  const { width, height } = worldBounds
  const positive = (n: number) => Number.isFinite(n) && n > 0
  if (!id.trim() || !positive(width) || !positive(height)) throw new Error('Invalid level bounds or ID')

  const ids = new Set<string>()
  for (const p of [...platforms, ...fish, goal, checkpoint, water, prankItem, ...(level.sink ? [level.sink] : [])]) {
    if (!p.id.trim() || ids.has(p.id)) throw new Error('Invalid or duplicate object ID')
    ids.add(p.id)
    if (!(p.x >= 0 && p.x < width && p.y >= 0 && p.y < height)) throw new Error(`Item outside bounds: ${p.id}`)
  }
  for (const p of platforms) {
    if (p.slide && (!positive(p.slide.range) || !positive(Math.abs(p.slide.speed)) ||
      p.x < p.slide.range || p.x + p.width + p.slide.range > width)) throw new Error('Invalid slide')
    if (!(positive(p.width) && positive(p.height) && p.x + p.width <= width && p.y + p.height <= height)) {
      throw new Error(`Platform outside bounds: ${p.id}`)
    }
  }
  if (!(positive(water.width) && water.x + water.width <= width && prankItem.x < robot.left &&
    robot.left <= robot.target && robot.target < robot.right && robot.right < width &&
    robot.y > prankItem.y && robot.y < height)) throw new Error('Invalid hazard or robot bounds')

  if (level.sink && (!positive(level.sink.width) || level.sink.x + level.sink.width > width)) {
    throw new Error('Invalid sink')
  }
  if (water.timing && !Object.values(water.timing).every(positive)) throw new Error('Invalid water timing')

  for (const point of [spawn, checkpoint, goal, prankItem]) {
    const half = catBody.width / 2
    const supported = platforms.some(p => !p.slide && p.y === point.y && p.x <= point.x - half &&
      p.x + p.width >= point.x + half)
    if (!supported || blockedAbove(point, platforms) || point.y < catBody.height) {
      throw new Error('Invalid spawn or unsupported item')
    }
  }
}
