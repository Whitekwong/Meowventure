import { career } from '../../src/systems/career'
import { afterEach, expect, it, vi } from 'vitest'
import { actions, watch } from '../../src/config/game'
import { garden } from '../../src/levels/garden'
import { validateLevel } from '../../src/levels/lounge'
import { DogWatch } from '../../src/systems/dogWatch'
import { RunState } from '../../src/systems/run'

const first = { x: garden.guards[0].boxes[0]!, y: garden.spawn.y }
const near = { ...garden.yarn, x: garden.yarn.x - 70 }

afterEach(() => vi.unstubAllGlobals())

it('出生点和地毯远离视线，箱子不能重叠或越界', () => {
  validateLevel(garden)
  expect(() => validateLevel({ ...garden, checkpoint: { ...first, id: 'rug' } })).toThrow(/garden route/)
  const copy = structuredClone(garden)
  copy.guards[0].boxes.push(1214)
  expect(() => validateLevel(copy)).toThrow(/box/)
  copy.guards[0].boxes = [100]
  expect(() => validateLevel(copy)).toThrow(/box/)
})

it('预警不抓猫，巡视时只有在箱内落地变扁才安全，离开视线重置宽限', () => {
  const task = new DogWatch(garden)
  const { napMs, warningMs, lookMs, spottedMs } = watch
  expect(task.signal).toBe('sleep')
  task.step(napMs)
  expect(task.signal).toBe('warning')
  expect(task.observe(first, false, spottedMs)).toBe(false)
  task.step(warningMs)
  expect(task.signal).toBe('look')
  expect(task.observe(first, false, spottedMs - 1)).toBe(false)
  expect(task.observe(first, true, spottedMs)).toBe(false)
  expect(task.hiddenAt).toBe(first.x)
  expect(task.observe(first, false, 1)).toBe(false)
  expect(task.observe(first, false, spottedMs - 1)).toBe(true)
  expect(task.observe({ ...first, y: first.y - 10 }, true, spottedMs)).toBe(true)
  expect(task.observe({ ...first, x: first.x + watch.boxRadius + 1 }, true, spottedMs)).toBe(true)
  expect(task.observe(garden.checkpoint, false, spottedMs)).toBe(false)
  task.step(lookMs)
  expect(task.signal).toBe('sleep')
})

it('毛线球只接受左边近距离同高度向右拍，第二只狗离岗，第一只仍巡视', () => {
  const task = new DogWatch(garden)
  expect(task.swat(near, -1)).toBe(false)
  expect(task.swat({ ...near, x: garden.yarn.x + 1 }, 1)).toBe(false)
  expect(task.swat({ ...near, x: garden.yarn.x - actions.punchReach - 1 }, 1)).toBe(false)
  expect(task.swat({ ...near, y: near.y - 80 }, 1)).toBe(false)
  expect(task.swat(near, 1)).toBe(true)
  expect(task.swat(near, 1)).toBe(false)
  task.step(watch.napMs + watch.warningMs)
  expect(task.observe({ ...first, x: 2330 }, false, watch.spottedMs)).toBe(false)
  expect(task.observe(first, false, watch.spottedMs)).toBe(true)
})

it('追满一圈才计一次，保留阳台成绩，重开清空追球', () => {
  const balcony = { bestStars: 1, bestTimeMs: 20300 }
  let saved = JSON.stringify({ version: 1, balcony })
  vi.stubGlobal('localStorage', { getItem: () => saved, setItem: (_: string, value: string) => { saved = value } })
  expect(career().unlocked('garden')).toBe(true)
  const run = new RunState(garden)
  const task = run.prank as DogWatch
  const start = task.pose.dog
  task.swat(near, 1)
  task.step(watch.tossMs + watch.lapMs / 2)
  expect(task.pose.dog.x).toBeLessThan(start.x)
  task.step(watch.lapMs / 2 - 1)
  expect(run.prankDone).toBe(false)
  task.step(1)
  expect(task.pose.dog).toEqual(start)
  expect(task.swat(near, 1)).toBe(false)
  expect(run.prankDone).toBe(true)
  run.elapsedMs = 23000
  run.finish()
  expect(JSON.parse(saved)).toEqual({ archive: expect.objectContaining({
    cards: expect.objectContaining({ garden: expect.objectContaining({ title: garden.title }) }),
  }), version: 1, balcony, garden: { bestStars: 2, bestTimeMs: 23000 } })
  expect(new RunState(garden).prankDone).toBe(false)
})
