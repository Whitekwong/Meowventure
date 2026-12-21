import { career } from '../../src/systems/career'
import { afterEach, expect, it, vi } from 'vitest'
import { checkout } from '../../src/config/game'
import { validateLevel } from '../../src/levels/lounge'
import { store } from '../../src/levels/store'
import { Checkout } from '../../src/systems/checkout'
import { RunState } from '../../src/systems/run'

afterEach(() => vi.unstubAllGlobals())

it('货架只允许扁猫通过，感应门在货架和收银机之间', () => {
  validateLevel(store)
  const level = structuredClone(store)
  const rack = level.platforms.find(p => p.id === 'tunnel')!
  for (const gap of [29, 68]) {
    rack.height = level.spawn.y - rack.y - gap
    expect(() => validateLevel(level)).toThrow(/tunnel/)
  }
  expect(() => validateLevel({ ...store, door: { ...store.door, x: rack.x + rack.width } })).toThrow(/store route/)
})

it.each([-1, 1])('从方向 %i 进入感应区，落地站立才开门，门下变扁不会夹住', sign => {
  const task = new Checkout(store)
  const near = { ...store.door, x: store.door.x + sign * checkout.sensorRange }
  const far = { ...near, x: near.x + sign }
  task.observe(far, false, 1, checkout.openMs)
  task.observe(near, true, 1, checkout.openMs)
  task.observe({ ...near, y: near.y - 10 }, false, 1, checkout.openMs)
  expect(task.liftMs).toBe(0)
  task.observe(near, false, 1, checkout.openMs - 1)
  expect(task.open).toBe(false)
  task.observe(near, false, 1, 1)
  task.observe(store.door, true, -1, checkout.openMs)
  expect(task.open).toBe(true)
  task.observe(far, false, 1, checkout.openMs)
  expect(task.liftMs).toBe(0)
})

it('只有近距离对准爪印向右拍才能扫描，走开、转身或变扁会中断并允许重试', () => {
  const task = new Checkout(store)
  const pad = { x: task.padX, y: store.register.y }
  const outside = { ...pad, x: pad.x - checkout.padRadius - 1 }
  for (const [point, facing, flat] of [[outside, 1, false], [pad, -1, false],
    [pad, 1, true], [{ ...pad, y: pad.y - 1 }, 1, false]] as const) {
    task.observe(pad, false, 1, 1)
    expect(task.swat(pad, 1)).toBe(true)
    task.step(checkout.scanMs - 1)
    expect(task.phase).toBe('scanning')
    task.observe(point, flat, facing, 1)
    expect(task.phase).toBe('ready')
    expect(task.scanMs).toBe(0)
    expect(task.swat(point, facing)).toBe(false)
  }
})

it('收银机只计一次，花园解锁和三星纪录在重开后保留', () => {
  const garden = { bestStars: 1, bestTimeMs: 21000 }
  let saved = JSON.stringify({ version: 1, garden })
  vi.stubGlobal('localStorage', { getItem: () => saved, setItem: (_: string, value: string) => { saved = value } })
  expect(career().unlocked('store')).toBe(true)
  const run = new RunState(store)
  const task = run.prank as Checkout
  const pad = { x: task.padX, y: store.register.y }
  task.swat(pad, 1)
  task.step(checkout.scanMs)
  task.observe(store.spawn, false, 1, 1)
  expect(task.swat(pad, 1)).toBe(false)
  expect(run.prankDone).toBe(true)
  for (const item of store.fish) run.collectedIds.add(item.id)
  run.elapsedMs = 23000
  run.finish()
  const next = new RunState(store)
  expect(next.prankDone).toBe(false)
  next.elapsedMs = 19000
  next.finish()
  expect(JSON.parse(saved)).toEqual({ archive: expect.objectContaining({
    cards: expect.objectContaining({ store: expect.objectContaining({ title: store.title }) }),
  }), version: 1, garden, store: { bestStars: 3, bestTimeMs: 19000 } })
})
