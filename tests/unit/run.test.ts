import { afterEach, expect, it, vi } from 'vitest'
import { actions, cupMotion } from '../../src/config/game'
import { blockedAbove, lounge } from '../../src/levels/lounge'
import { RunState } from '../../src/systems/run'
import { Prank } from '../../src/systems/prank'

const near = { x: lounge.prankItem.x - 80, y: lounge.prankItem.y }

it('只能从左侧近距离向右拍一次，落空后等两秒', () => {
  const prank = new Prank()
  expect(prank.swat(near, -1)).toBe(false)
  expect(prank.swat({ ...near, x: lounge.prankItem.x + 1 }, 1)).toBe(false)
  expect(prank.swat({ ...near, x: lounge.prankItem.x - actions.punchReach - 1 }, 1)).toBe(false)
  expect(prank.swat({ ...near, y: 604 }, 1)).toBe(false)
  expect(prank.swat(near, 1)).toBe(true)
  expect(prank.swat(near, 1)).toBe(false)
  prank.step(cupMotion.flightMs)
  expect(prank.phase).toBe('missed')
  prank.step(1999)
  expect(prank.swat(near, 1)).toBe(false)
  prank.step(1)
  expect(prank.phase).toBe('ready')
  expect(prank.pose).toMatchObject({ x: lounge.prankItem.x, y: lounge.prankItem.y })
})

it('灯亮时拍杯可命中，机器人送过终点后仍锁定，重开可再拍', () => {
  for (let i = 0; i < 2; i++) {
    const prank = new Prank()
    for (let n = 0; n < 300 && !prank.lit; n++) prank.step(1000 / 60)
    expect(prank.lit).toBe(true)
    expect(prank.swat(near, 1)).toBe(true)
    prank.step(cupMotion.flightMs)
    expect(prank.phase).toBe('caught')
    prank.step(10000)
    expect(prank.pose.x).toBeGreaterThan(lounge.goal.x)
    expect(prank.swat(near, 1)).toBe(false)
  }
})

it.each([[754, false], [755, true], [1430, true], [1454, false]] as const)(
  '双向检查猫饼的站立空间 x=%i', (x, expected) => {
    expect(blockedAbove({ x, y: 604 }, lounge.platforms)).toBe(expected)
  })

afterEach(() => vi.unstubAllGlobals())

it.each([[false, false, 1], [true, false, 2], [false, true, 2], [true, true, 3]] as const)(
  '全收集 %s 捣蛋 %s 过关得 %i 星且只结算一次', (all, caught, stars) => {
    const storage = { getItem: () => '{', setItem: vi.fn() }
    vi.stubGlobal('localStorage', storage)
    const run = new RunState()
    run.elapsedMs = 10000
    if (all) for (const fish of lounge.fish) run.collectedIds.add(fish.id)
    if (caught) run.prank.phase = 'caught'
    expect(run.stars).toBe(0)
    run.finish()
    expect(run.stars).toBe(stars)
    expect(run.finish()).toBeUndefined()
    expect(storage.setItem).toHaveBeenCalledTimes(1)
  })

it('分别保留单局星数和最快用时', () => {
  let saved = ''
  vi.stubGlobal('localStorage', { getItem: () => saved, setItem: (_: string, value: string) => { saved = value } })
  const first = new RunState()
  first.elapsedMs = 18000
  first.prank.phase = 'caught'
  first.finish()
  const next = new RunState()
  next.elapsedMs = 16000
  for (const fish of lounge.fish) next.collectedIds.add(fish.id)
  expect(next.finish()).toEqual({ bestStars: 2, bestTimeMs: 16000 })
})

it('浏览器禁止写入时，旧纪录不会覆盖本次更高星数', () => {
  vi.stubGlobal('localStorage', {
    getItem: () => JSON.stringify({ version: 1, lounge: { bestStars: 1, bestTimeMs: 18000 } }),
    setItem: () => { throw new Error('Storage full') },
  })
  const run = new RunState()
  run.elapsedMs = 26000
  run.prank.phase = 'caught'
  for (const fish of lounge.fish) run.collectedIds.add(fish.id)
  expect(run.finish()).toEqual({ bestStars: 3, bestTimeMs: 18000 })
  const next = new RunState()
  next.elapsedMs = 15000
  expect(next.finish()).toEqual({ bestStars: 3, bestTimeMs: 15000 })
})
