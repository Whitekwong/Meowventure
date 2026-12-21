import { career } from '../../src/systems/career'
import { afterEach, expect, it, vi } from 'vitest'
import { kitchen } from '../../src/levels/kitchen'
import { validateLevel } from '../../src/levels/lounge'
import { inWater, waterPhase } from '../../src/systems/water'
import { Prank } from '../../src/systems/prank'
import { RunState } from '../../src/systems/run'

afterEach(() => vi.unstubAllGlobals())

it('餐盘全程在界内，出生点不能落在移动餐盘上', () => {
  validateLevel(kitchen)
  const level = structuredClone(kitchen)
  const dish = level.platforms.find(p => p.slide)!
  expect(() => validateLevel({ ...level, spawn: { x: dish.x + 100, y: dish.y } })).toThrow(/spawn/)
  dish.slide!.range = 850
  expect(() => validateLevel(level)).toThrow(/slide/)
})

it('水槽落水才回档，水龙头先预警，出水时跳跃不能穿过', () => {
  const { water, sink } = kitchen
  const air = { x: water.x, y: 475 }
  expect(inWater(kitchen, sink!, 0)).toBe(true)
  expect(inWater(kitchen, { x: sink!.x, y: 600 }, 0)).toBe(false)
  expect(waterPhase(water, 3299)).toBe('off')
  expect(waterPhase(water, 3300)).toBe('warning')
  expect(inWater(kitchen, air, 4599)).toBe(false)
  expect(inWater(kitchen, air, 4600)).toBe(true)
  expect(inWater(kitchen, { x: water.x - 1, y: 604 }, 4800)).toBe(false)
  expect(inWater(kitchen, air, 6200)).toBe(false)
})

it('面粉袋只能向右拍倒，落空复位后可印爪，不能重复得分', () => {
  const prank = new Prank(kitchen)
  const point = { x: 2170, y: 436 }
  expect(prank.swat(point, -1)).toBe(false)
  expect(prank.swat(point, 1)).toBe(true)
  prank.step(320)
  expect(prank.pose.angle).toBe(90)
  expect(prank.flourProgress).toBeCloseTo(0.5)
  prank.step(160)
  expect(prank.phase).toBe('missed')
  prank.step(2000)
  expect(prank.pose.angle).toBe(0)
  for (let i = 0; i < 400 && !prank.lit; i++) prank.step(1000 / 60)
  expect(prank.lit).toBe(true)
  expect(prank.swat(point, 1)).toBe(true)
  prank.step(480)
  expect(prank.phase).toBe('caught')
  expect(prank.swat(point, 1)).toBe(false)
})

it('首关旧存档解锁厨房，各关星数和时间互不覆盖', () => {
  const lounge = { bestStars: 3, bestTimeMs: 13000 }
  let saved = JSON.stringify({ version: 1, lounge })
  vi.stubGlobal('localStorage', { getItem: () => saved, setItem: (_: string, value: string) => { saved = value } })
  expect(career().unlocked('kitchen')).toBe(true)
  const run = new RunState(kitchen)
  run.elapsedMs = 18000
  run.prank.phase = 'caught'
  run.finish()
  const first = new RunState()
  first.elapsedMs = 15000
  first.finish()
  expect(JSON.parse(saved)).toEqual({ archive: expect.objectContaining({
    cards: expect.objectContaining({ kitchen: expect.objectContaining({ title: kitchen.title }) }),
  }), version: 1, lounge, kitchen: { bestStars: 2, bestTimeMs: 18000 } })
})
