import { actions, catBody, checkout, viewport, watch } from '../config/game.ts'

export type Point = { x: number; y: number }
type Size = { width: number; height: number }
type Item = Point & { id: string }
type Platform = Item & Size & {
  label: string
  art?: string
  oneWay?: boolean
  climb?: boolean | 'right'
  lift?: number
  slide?: { axis?: 'y'; range: number; speed: number }
}

// Platform positions are top-left, fish are centered and other points are feet.
interface RoomLayout {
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
}

export interface BalconyLevel extends RoomLayout {
  id: 'balcony'
  socks: (Item & { facing: 1 | -1 })[]
}

export interface RobotLevel extends RoomLayout {
  id: 'lounge' | 'kitchen'
  prankItem: Item
  robot: { left: number; right: number; target: number; y: number }
}

type Guard = Item & { left: number; boxes: number[] }

export interface GardenLevel extends RoomLayout {
  id: 'garden'
  guards: [Guard, Guard]
  yarn: Item
}

export interface StoreLevel extends Omit<RoomLayout, 'checkpoint'> {
  checkpoint: null
  id: 'store'
  door: Item
  register: Item
}

export type LevelDefinition = RobotLevel | BalconyLevel | GardenLevel | StoreLevel

export interface ChristmasLevel extends RoomLayout {
  id: 'christmas'
  bells: [Item, Item, Item]
}

export interface ParcelLevel extends RoomLayout {
  id: 'parcel'
  dock: Item
  scanners: Item[]
  belts: { left: number; right: number; speed: number; reversible?: boolean }[]
  lever: Item
  box: Item
  printer: Item
  secret: Item
}

export interface SudsLevel extends RoomLayout {
  id: 'suds'
  dock: Item
  sink: Item & { width: number }
  bottles: (Item & { scent: string })[]
  washer: Item
}

export interface ClinicLevel extends RoomLayout {
  id: 'clinic'
  wardMat: Item
  dock: Item
  toy: Item
  dog: Item
  bell: Item
  key: Item
  door: Item
  cages: Item[]
  alarm: Item
}

export interface MarketLevel extends RoomLayout {
  id: 'market'
  dock: Item
  grill: Item
  crates: Item[]
}

export interface RoofLevel extends RoomLayout {
  id: 'roof'
  dock: Item
  mirrors: [Item, Item]
  vents: number[]
  shelters: number[]
  sink: Item & { width: number }
}

// The original five stages remain the fixed challenge route.
export type AdventureLevel = LevelDefinition | ParcelLevel | SudsLevel | ClinicLevel | MarketLevel | RoofLevel
export type PlayableLevel = AdventureLevel | ChristmasLevel

export const lounge: RobotLevel = {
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
  return platforms.some(p => !p.oneWay && !p.slide && !p.lift && p.x < point.x + half && p.x + p.width > point.x - half &&
    p.y < point.y && p.y + p.height > point.y - catBody.height)
}

export function validateLevel(level: PlayableLevel) {
  const { id, worldBounds, spawn, platforms, fish, goal, checkpoint, water } = level
  const { width, height } = worldBounds
  const positive = (n: number) => Number.isFinite(n) && n > 0
  if (!id.trim() || !positive(width) || !positive(height)) throw new Error('Invalid level bounds or ID')

  const props = level.id === 'clinic' ? [level.wardMat, level.dock, level.toy, level.dog, level.bell, level.key, level.door, ...level.cages, level.alarm] :
    level.id === 'roof' ? [level.dock, ...level.mirrors] :
    level.id === 'market' ? [level.dock, level.grill, ...level.crates] :
    level.id === 'suds' ? [level.dock, ...level.bottles, level.washer] :
    level.id === 'parcel' ? [level.dock, ...level.scanners, level.lever, level.box, level.printer, level.secret] :
    level.id === 'christmas' ? level.bells :
    level.id === 'balcony' ? level.socks :
    level.id === 'garden' ? [...level.guards, level.yarn] :
    level.id === 'store' ? [level.door, level.register] : [level.prankItem]
  const ids = new Set<string>()
  const items = [...platforms, ...fish, goal, water, ...props]
  if (checkpoint) items.push(checkpoint)
  if (level.sink) items.push(level.sink)
  for (const p of items) {
    if (!p.id.trim() || ids.has(p.id)) throw new Error('Invalid or duplicate object ID')
    ids.add(p.id)
    if (!(p.x >= 0 && p.x < width && p.y >= 0 && p.y < height)) throw new Error(`Item outside bounds: ${p.id}`)
  }
  for (const p of platforms) {
    if (p.lift !== undefined && (level.id !== 'suds' || p.slide || !positive(p.lift) || p.lift >= p.y)) {
      throw new Error('Invalid bubble lift')
    }
    const vertical = p.slide?.axis === 'y'
    const start = vertical ? p.y : p.x
    const end = vertical ? height - p.height : width - p.width
    if (p.slide && (!positive(p.slide.range) || !positive(Math.abs(p.slide.speed)) ||
      start < p.slide.range || start + p.slide.range > end)) throw new Error('Invalid slide')
    if (!(positive(p.width) && positive(p.height) && p.x + p.width <= width && p.y + p.height <= height)) {
      throw new Error(`Platform outside bounds: ${p.id}`)
    }
  }
  if (!positive(water.width) || water.x + water.width > width) throw new Error('Invalid hazard')
  if (level.id === 'clinic') {
    if (level.cages.length !== 3 || !(level.toy.x < level.dog.x && level.dog.x < level.bell.x &&
      level.bell.x < level.key.x && level.key.x < level.door.x && level.door.x < level.wardMat.x &&
      level.cages.every(c => c.x > level.wardMat.x && c.x < level.alarm.x) &&
      level.alarm.x < level.dock.x && level.dock.x < water.x)) throw new Error('Invalid clinic route')
  } else if (level.id === 'roof') {
    if (!(level.checkpoint.x < level.mirrors[0].x && level.mirrors[0].x < level.sink.x &&
      level.sink.x < level.dock.x && level.dock.x < water.x && water.x < level.mirrors[1].x &&
      level.mirrors[1].x < goal.x)) throw new Error('Invalid rooftop route')
  } else if (level.id === 'market') {
    if (!(level.sink && level.checkpoint.x < level.sink.x && level.sink.x < level.grill.x &&
      level.grill.x < level.dock.x && level.dock.x < water.x && water.x < goal.x)) throw new Error('Invalid market route')
  } else if (level.id === 'suds') {
    if (level.bottles.length !== 3 || platforms.filter(p => p.lift).length < 5 ||
      !(level.checkpoint.x < level.sink.x && level.washer.x < level.dock.x && level.dock.x < water.x &&
        water.x + water.width < goal.x)) throw new Error('Invalid wash route')
  } else if (level.id === 'parcel') {
    if (!(level.checkpoint.x < level.printer.x && level.printer.x < level.lever.x &&
      level.lever.x < level.box.x && level.box.x < level.secret.x && level.secret.x < level.dock.x &&
      level.dock.x < water.x && water.x + water.width < goal.x)) throw new Error('Invalid parcel route')
    if (level.belts.some(b => !(0 <= b.left && b.left < b.right && b.right <= width && positive(Math.abs(b.speed))))) {
      throw new Error('Invalid conveyor')
    }
  } else if (level.id === 'balcony') {
    if (level.socks.length !== 3 || !platforms.some(p => p.id === 'pot')) throw new Error('Invalid laundry')
  } else if (level.id === 'garden') {
    const [pup, hound] = level.guards
    if (!(spawn.x < pup.left && pup.x < level.checkpoint.x && level.checkpoint.x < level.yarn.x &&
      level.yarn.x < hound.left && hound.x < water.x)) throw new Error('Invalid garden route')
    for (const guard of level.guards) {
      let edge = guard.left
      if (!guard.boxes.length) throw new Error('Missing box')
      for (const x of guard.boxes) {
        if (!(edge < x - watch.boxRadius && x + watch.boxRadius < guard.x)) throw new Error('Invalid box')
        edge = x + watch.boxRadius
      }
    }
  } else if (level.id === 'store') {
    const { door, register } = level
    const crate = platforms.find(p => p.id === 'juice')
    if (!crate || crate.x <= water.x || crate.x + crate.width >= water.x + water.width) {
      throw new Error('Invalid spill crossing')
    }
    const rack = platforms.find(p => p.id === 'tunnel')
    const gap = rack && spawn.y - rack.y - rack.height
    if (!rack || !gap || gap < actions.flatHeight || gap >= catBody.height) throw new Error('Invalid tunnel')
    if (!(rack.x + rack.width + checkout.sensorRange < door.x &&
      door.x + checkout.sensorRange < register.x - actions.punchReach && register.x < water.x &&
      water.x + water.width < goal.x)) throw new Error('Invalid store route')
  } else if (level.id !== 'christmas') {
    const { robot, prankItem } = level
    if (!(prankItem.x < robot.left && robot.left <= robot.target && robot.target < robot.right &&
      robot.right < width && robot.y > prankItem.y && robot.y < height)) throw new Error('Invalid robot bounds')
  }
  if (level.sink && (!positive(level.sink.width) || level.sink.x + level.sink.width > width)) {
    throw new Error('Invalid sink')
  }
  if (water.timing && !Object.values(water.timing).every(positive)) throw new Error('Invalid water timing')

  const supportedPoints = [spawn, goal]
  if (level.id === 'clinic' || level.id === 'market' || level.id === 'roof') supportedPoints.push(...props)
  if (checkpoint) supportedPoints.push(checkpoint)
  if (level.id === 'suds') supportedPoints.push(level.dock, ...level.bottles, level.washer)
  if (level.id === 'parcel') supportedPoints.push(level.dock, level.lever, level.box, level.printer, level.secret)
  if (level.id === 'christmas') supportedPoints.push(...level.bells)
  if ('robot' in level) supportedPoints.push(level.prankItem)
  if (level.id === 'garden') supportedPoints.push(level.yarn)
  if (level.id === 'store') supportedPoints.push(level.door, level.register,
    { x: level.register.x - actions.punchReach, y: level.register.y })
  for (const point of supportedPoints) {
    const half = catBody.width / 2
    const supported = platforms.some(p => !p.slide && !p.lift && p.y === point.y && p.x <= point.x - half &&
      p.x + p.width >= point.x + half)
    if (!supported || blockedAbove(point, platforms) || point.y < catBody.height) {
      throw new Error('Invalid spawn or unsupported item')
    }
  }
}
