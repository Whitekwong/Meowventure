import { catBody, viewport } from '../config/game.ts'

type Point = { x: number; y: number }
type Size = { width: number; height: number }
type Platform = Point & Size & { id: string }

// Positions use the top left corner, except for spawn (center of the cat's feet).
export interface LevelDefinition {
  id: string
  worldBounds: Size
  spawn: Point
  platforms: Platform[]
}

export const stool = { id: 'stool', x: 626, y: 516, width: 188, height: 88 }

export const lounge = {
  id: 'lounge',
  worldBounds: viewport,
  spawn: { x: 440, y: 604 },
  platforms: [
    { id: 'floor', x: 0, y: 604, width: viewport.width, height: 116 },
    stool,
  ],
} satisfies LevelDefinition

export function validateLevel({ id, worldBounds, spawn, platforms }: LevelDefinition) {
  const { width, height } = worldBounds
  const positive = (n: number) => Number.isFinite(n) && n > 0
  if (!id.trim() || !positive(width) || !positive(height)) throw new Error('Invalid level bounds or ID')

  const ids = new Set<string>()
  for (const p of platforms) {
    if (!p.id.trim() || ids.has(p.id)) throw new Error('Invalid or duplicate platform ID')
    ids.add(p.id)
    if (!(positive(p.width) && positive(p.height) && p.x >= 0 && p.y >= 0 &&
      p.x + p.width <= width && p.y + p.height <= height)) {
      throw new Error(`Platform outside bounds: ${p.id}`)
    }
  }

  const left = spawn.x - catBody.width / 2
  const right = left + catBody.width
  const top = spawn.y - catBody.height
  const supported = platforms.some(p => p.y === spawn.y && p.x <= left && p.x + p.width >= right)
  const blocked = platforms.some(p => p.x < right && p.x + p.width > left &&
    p.y < spawn.y && p.y + p.height > top)
  if (!supported || blocked || top < 0) throw new Error('Invalid spawn')
}
