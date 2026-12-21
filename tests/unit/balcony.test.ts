import { career } from '../../src/systems/career'
import { afterEach, expect, it, vi } from 'vitest'
import { balcony } from '../../src/levels/balcony'
import { blockedAbove, validateLevel } from '../../src/levels/lounge'
import { Laundry } from '../../src/systems/laundry'
import { RunState } from '../../src/systems/run'
import { inWater } from '../../src/systems/water'

afterEach(() => vi.unstubAllGlobals())

it('升降范围按高度检查，单向衣架不阻碍恢复站立', () => {
  validateLevel(balcony)
  const level = structuredClone(balcony)
  const rack = level.platforms.find(p => p.slide)!
  expect(blockedAbove({ x: rack.x + 80, y: rack.y + 52 }, level.platforms)).toBe(false)
  rack.slide!.range = 260
  expect(() => validateLevel(level)).toThrow(/slide/)
})

it('校验花盆和三只袜子，不能重复配置同一只', () => {
  const level = structuredClone(balcony)
  level.platforms = level.platforms.filter(p => p.id !== 'pot')
  expect(() => validateLevel(level)).toThrow(/laundry/)
  expect(() => validateLevel({ ...balcony, socks: balcony.socks.slice(1) })).toThrow(/laundry/)
  expect(() => validateLevel({ ...balcony, socks: [...balcony.socks, balcony.socks[0]!] })).toThrow(/duplicate/)
})

it('衣架高度、出拳距离和左右朝向都要对准袜子', () => {
  const task = new Laundry(balcony)
  expect(task.swat({ x: 2300, y: 382 }, 1)).toBe(false)
  expect(task.swat({ x: 2250, y: 302 }, 1)).toBe(false)
  expect(task.swat({ x: 2300, y: 302 }, -1)).toBe(false)
  expect(task.swat({ x: 2300, y: 302 }, 1)).toBe(true)
  expect(task.swat({ x: 2300, y: 302 }, 1)).toBe(false)
  expect(task.swat({ x: 2510, y: 432 }, 1)).toBe(false)
  expect(task.swat({ x: 2630, y: 432 }, -1)).toBe(true)
})

it('两片水池只在落水时触发', () => {
  for (const pool of [balcony.sink!, balcony.water]) {
    expect(inWater(balcony, pool, 0)).toBe(true)
    expect(inWater(balcony, { x: pool.x, y: pool.y - 1 }, 0)).toBe(false)
  }
})

it('三只袜子落进同一只花盆才计分，独立保存，重开清空', () => {
  const kitchen = { bestStars: 2, bestTimeMs: 16000 }
  let saved = JSON.stringify({ version: 1, kitchen })
  vi.stubGlobal('localStorage', { getItem: () => saved, setItem: (_: string, value: string) => { saved = value } })
  expect(career().unlocked('balcony')).toBe(true)
  const run = new RunState(balcony)
  const task = run.prank as Laundry
  for (const { x, y, facing } of balcony.socks) {
    expect(task.swat({ x: x - facing * 60, y }, facing)).toBe(true)
    task.step(300)
    expect(run.prankDone).toBe(false)
  }
  expect(task.count).toBe(2)
  task.step(300)
  expect(run.prankDone).toBe(true)
  for (const i of [0, 1, 2]) {
    const { x, y } = task.pose(i)
    expect(x).toBeGreaterThan(task.pot.x)
    expect(x).toBeLessThan(task.pot.x + task.pot.width)
    expect(y).toBeGreaterThanOrEqual(task.pot.y)
    expect(y).toBeLessThan(task.pot.y + task.pot.height)
  }
  run.elapsedMs = 24000
  expect(run.finish()?.bestStars).toBe(2)
  expect(JSON.parse(saved)).toEqual({ archive: expect.objectContaining({
    cards: expect.objectContaining({ balcony: expect.objectContaining({ title: balcony.title }) }),
  }), version: 1, kitchen, balcony: { bestStars: 2, bestTimeMs: 24000 } })
  expect(new RunState(balcony).prankDone).toBe(false)
})
