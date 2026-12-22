import { afterEach, expect, it, vi } from 'vitest'
import { levels } from '../../src/levels'
import { career } from '../../src/systems/career'
import { RunState } from '../../src/systems/run'

afterEach(() => vi.unstubAllGlobals())

function storage(initial = {}) {
  let data = JSON.stringify({ version: 1, ...initial })
  const setItem = vi.fn((_: string, value: string) => { data = value })
  vi.stubGlobal('localStorage', { getItem: () => data, setItem })
  return setItem
}

function collect(index = 0) {
  const run = new RunState(levels[index]!)
  run.elapsedMs = 12345
  run.collectedIds = new Set(run.level.fish.map(f => f.id))
  run.prank.phase = 'caught'
  return run
}

it('每局冒险只入账一次，挑战和未通关的重试不入账，重玩不再解锁', () => {
  const write = storage()
  const run = collect()
  collect().finish('challenge')
  expect(write).not.toHaveBeenCalled()
  run.finish()
  run.finish()
  expect(write).toHaveBeenCalledTimes(1)
  expect(run.rewards?.unlocked).toEqual(['骑扫地机器人'])
  const replay = collect()
  replay.finish()
  expect(replay.rewards).toMatchObject({ balance: 10, unlocked: [], replay: true })
  expect(career().archive.balance).toBe(10)
})

it('旧三星直接拥有纪念品，最后补齐任一关同时解锁项圈，旧鱼干不追补', () => {
  storage(Object.fromEntries(levels.slice(1).map(l => [l.id, { bestStars: 3, bestTimeMs: 1000 }])))
  expect(career().souvenirs).toEqual(['面粉爪印地毯', '袜子吊床', '小黄狗来做客', '无限罐头猫碗'])
  const last = collect()
  last.finish()
  expect(last.rewards).toMatchObject({ unlocked: ['骑扫地机器人', '黄金小鱼干项圈'], balance: 5 })
  const repeat = collect(1)
  repeat.finish()
  expect(repeat.rewards?.unlocked).toEqual([])
  expect(career().souvenirs).toHaveLength(6)
})

it('写入失败时暂存本局鱼干，恢复后只补存一次，损坏余额按零处理', () => {
  const write = storage({ archive: { balance: -4 } })
  write.mockImplementationOnce(() => { throw Error('full') })
  const partial = collect()
  partial.collectedIds = new Set(['a', 'b'])
  partial.finish()
  expect(career().archive.balance).toBe(2)
  expect(partial.rewards?.unlocked).toEqual([])
  collect().finish()
  expect(career().archive.balance).toBe(7)
  expect(career().persistent).toBe(true)
})
