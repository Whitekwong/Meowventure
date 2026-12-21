import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { cupMotion, physicsFps, watch } from '../../src/config/game'
import { levels } from '../../src/levels'
import { garden } from '../../src/levels/garden'
import { lounge, type LevelDefinition } from '../../src/levels/lounge'
import { replayHint } from '../../src/scenes/archive'
import { achievements } from '../../src/systems/archive'
import { career } from '../../src/systems/career'
import { DogWatch } from '../../src/systems/dogWatch'
import { RunState } from '../../src/systems/run'

let saved: string | null
const write = vi.fn((_: string, value: string) => { saved = value })
beforeEach(() => {
  saved = null
  write.mockClear()
  vi.stubGlobal('localStorage', { getItem: () => saved, setItem: write })
})
afterEach(() => vi.unstubAllGlobals())

function play(level: LevelDefinition = lounge, ms = 20000) {
  const run = new RunState(level)
  run.elapsedMs = ms
  return run
}

function medals() {
  const { archive } = career()
  return achievements.filter(a => a.earned(archive)).map(a => a.name)
}

it('跨局目标不合成三星，首次成功的猫、案情和称号固定，刷新后仍可回看', async () => {
  const by = { cat: 'orange' as const, name: '奶糖' }
  for (const [fish, prank, ms, stars, fastest] of [
    [true, false, 22000, 2, 22000], [false, true, 21000, 2, 21000],
    [true, true, 26000, 3, 21000], [false, true, 17000, 3, 17000],
  ] as const) {
    const run = play(lounge, ms)
    if (fish) for (const item of lounge.fish) run.collectedIds.add(item.id)
    if (prank) run.prank.phase = 'caught'
    run.finish('adventure', by)
    vi.resetModules()
    const state = (await import('../../src/systems/career')).career()
    expect(state.records.lounge).toEqual({ bestStars: stars, bestTimeMs: fastest })
    if (!prank) {
      expect(state.archive.cards.lounge).toBeUndefined()
      expect(replayHint(state, 'lounge')).toContain('杯架')
    } else {
      expect(state.archive.cards.lounge).toEqual({
        cat: 'orange', name: '奶糖', title: '移动杯架', stamp: '惯犯实锤', loss: 48, pressure: 20,
        mood: '理直气壮', crimeNote: '把水杯拍上扫地机器人', fish: 0, falls: 0, ms: 21000, stars: 2,
      })
      if (stars === 2) expect(replayHint(state, 'lounge')).toContain('同一局')
      by.name = '改名了'
      expect(run.discoveries.length).toBe(ms === 21000 ? 1 : 0)
    }
  }
})

it('旧三星计入职业惯犯，旧二星待补录，最后一关补录才解锁', () => {
  saved = JSON.stringify({ version: 1, ...Object.fromEntries(levels.map(({ id }) =>
    [id, { bestStars: id === 'store' ? 2 : 3, bestTimeMs: 10000 }])) })
  expect(medals()).toEqual([])
  expect(career().archive.fish).toHaveLength(4)
  expect(career().archive.cards).toEqual({})
  expect(replayHint(career(), 'store')).toContain('待补录')
  const run = play(levels[4]!)
  run.prank.phase = 'caught'
  run.finish()
  expect(medals()).toEqual(['职业惯犯'])
  expect(run.discoveries.join()).toContain('职业惯犯')
  expect(Object.keys(career().archive.cards)).toEqual(['store'])
  expect(career().archive.loss).toBe(38)
})

it('狗发现后回安全点不清除判定，另开一局只踩水可以解锁监控死角', () => {
  const seen = play(garden)
  const dogs = seen.prank as DogWatch
  dogs.step(watch.napMs + watch.warningMs)
  expect(dogs.observe({ x: 730, y: 604 }, false, watch.spottedMs)).toBe(true)
  dogs.observe(garden.checkpoint, false, 50)
  seen.collectedIds.add('path')
  seen.finish()
  expect(medals()).toEqual([])
  const wet = play(garden)
  wet.falls = 1
  wet.collectedIds.add('path')
  wet.finish()
  expect(medals()).toEqual(['监控死角'])
})

it('零鱼干且没捣蛋才能解锁我只是路过，只揭晓一次', () => {
  const fish = play()
  fish.collectedIds.add('fish')
  fish.finish()
  const prank = play()
  prank.prank.phase = 'caught'
  prank.finish()
  expect(medals()).toEqual([])
  const clean = play()
  clean.finish()
  expect(clean.discoveries.join()).toContain('我只是路过')
  const again = play()
  again.finish()
  expect(again.discoveries).toEqual([])
})

it('猫饼、拍杯、损失按通关累计，复位再拍有效，重复结算不加账', () => {
  const first = play()
  first.flatTicks = 60 * physicsFps - 1
  first.cups = 28
  first.falls = 833
  first.swat(lounge.spawn, 1)
  first.swat(lounge.prankItem, 1)
  first.swat(lounge.prankItem, 1)
  expect(first.cups).toBe(29)
  first.finish()
  expect(career().archive.loss).toBe(9996)
  expect(medals()).toEqual(['我只是路过'])
  const next = play()
  next.flatTicks = 1
  next.collectedIds.add('fish')
  next.swat(lounge.prankItem, 1)
  next.prank.step(cupMotion.flightMs)
  next.prank.step(cupMotion.resetMs)
  next.swat(lounge.prankItem, 1)
  expect(next.cups).toBe(2)
  next.finish()
  next.finish()
  expect(write).toHaveBeenCalledTimes(2)
  expect(career().archive).toMatchObject({ cups: 31, flatTicks: 3600, loss: 10002 })
  expect(medals()).toEqual(['我只是路过', '液态生物', '反牛顿学', '铲屎官破产'])
})

it('挑战和重试前的未完成局均不入档，也不产生解锁提示', () => {
  for (const run of [play(), play(garden)]) {
    run.flatTicks = 3600
    run.cups = 30
    run.falls = 1000
    run.prank.phase = 'caught'
    if (run.level === garden) run.finish('challenge')
    expect(run.discoveries).toEqual([])
  }
  expect(write).not.toHaveBeenCalled()
  expect(career().archive.cards).toEqual({})
  expect(medals()).toEqual([])
})

it('损坏卡片可重新补录，连续写失败后只补存增量', () => {
  saved = JSON.stringify({ version: 1, archive: { cards: { lounge: { name: 123 } }, cups: 28, loss: -90 } })
  expect(career().archive.cards).toEqual({})
  const fail = () => { throw new Error('quota') }
  write.mockImplementationOnce(fail).mockImplementationOnce(fail)
  for (const name of ['最初', '第二', '第三']) {
    const run = play()
    run.prank.phase = 'caught'
    run.cups = 1
    run.finish('adventure', { name, cat: 'british' })
    expect(career().archive.cards.lounge?.name).toBe('最初')
  }
  expect(career().persistent).toBe(true)
  expect(career().archive).toMatchObject({ cups: 31, loss: 144 })
})

it('30 次、60 秒和一万元刚好达标，差一次、一步或一元时不解锁', () => {
  saved = JSON.stringify({ version: 1, archive: { flatTicks: 3599, cups: 29, loss: 9999 } })
  expect(medals()).toEqual([])
  saved = JSON.stringify({ version: 1, archive: { flatTicks: 3600, cups: 30, loss: 10000 } })
  expect(medals()).toEqual(['液态生物', '反牛顿学', '铲屎官破产'])
})
