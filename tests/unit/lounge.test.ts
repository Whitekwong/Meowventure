import { expect, it } from 'vitest'
import { lounge, validateLevel } from '../../src/levels/lounge'

it('allows the cat to stand at the configured spawn', () => {
  expect(() => validateLevel(lounge)).not.toThrow()
})

it('rejects duplicate platform IDs', () => {
  const level = structuredClone(lounge)
  level.platforms[1]!.id = 'floor'
  expect(() => validateLevel(level)).toThrow(/duplicate/)
})

it.each([-1, lounge.worldBounds.width, NaN])('rejects a platform outside the room at x=%s', x => {
  const level = structuredClone(lounge)
  level.platforms[1]!.x = x
  expect(() => validateLevel(level)).toThrow(/outside bounds/)
})

it.each([
  { x: 300, y: 603 }, // suspended
  { x: 5, y: 604 },   // body extends past the edge
  { x: 650, y: 604 }, // inside stool
  { x: 468, y: 516 }, // only part of the body is supported
])('rejects an unstable or obstructed spawn at $x, $y', spawn => {
  expect(() => validateLevel({ ...lounge, spawn })).toThrow(/spawn/)
})

it('拒绝重复的鱼干 ID 和越界的终点', () => {
  const level = structuredClone(lounge)
  level.fish[0]!.id = level.fish[1]!.id
  expect(() => validateLevel(level)).toThrow(/duplicate/)
  expect(() => validateLevel({ ...lounge, goal: { ...lounge.goal, y: -1 } })).toThrow(/outside bounds/)
})

it('地毯不能放在沙发底下', () => {
  const checkpoint = { ...lounge.checkpoint, x: 1100 }
  expect(() => validateLevel({ ...lounge, checkpoint })).toThrow(/spawn/)
})
