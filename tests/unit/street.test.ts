import { afterEach, expect, it, vi } from 'vitest'
import { clinic, ward } from '../../src/levels/clinic'
import { chase, market } from '../../src/levels/market'
import { validateLevel } from '../../src/levels/lounge'
import { Clinic } from '../../src/systems/clinic'
import { Market } from '../../src/systems/market'
import { hintFor } from '../../src/systems/hints'
import { RunState } from '../../src/systems/run'
import { career } from '../../src/systems/career'

afterEach(() => vi.unstubAllGlobals())
const floor = (x: number) => ({ x, y: 604 })

it('两关的安全点和道具必须有支撑，笼门都在钥匙之后', () => {
  validateLevel(clinic)
  validateLevel(market)
  expect(() => validateLevel({ ...clinic, cages: clinic.cages.slice(1) })).toThrow()
  expect(() => validateLevel({ ...market, dock: { ...market.dock, y: 300 } })).toThrow()
})

it('仅首次遇到玩具时短暂提示，背向出拳无效，变扁放下，失落复位', () => {
  const run = new RunState(clinic)
  const state = run.prank as Clinic
  const near = floor(clinic.toy.x - 45)
  state.observe(near, false, 16)
  expect(hintFor(run, near.x, near.y)).toContain('叼起')
  state.step(3000)
  state.observe(near, false, 16)
  expect(hintFor(run, near.x, near.y)).toBe('')
  expect(run.swat(near, -1)).toBe(false)
  run.swat(near, 1)
  state.observe(floor(1250), true, 16)
  expect(state.carrying).toBe(false)
  expect(state.toyX).toBe(1250)
  run.swat(floor(1240), 1)
  run.swat(floor(110), -1)
  expect(state.toyX).toBe(clinic.toy.x)
  expect(state.carrying).toBe(false)
})

it.each(['dog', 'bell', 'vent'])('医院的 %s 路线可以避开巡视，抵达钥匙', route => {
  const state = new Clinic(clinic)
  if (route === 'dog') {
    state.swat(clinic.toy, 1)
    state.swat(floor(clinic.dog.x - ward.toss), 1)
  }
  if (route === 'bell') state.swat(clinic.bell, 1)
  for (let x = 2020; x <= clinic.key.x; x += 5) {
    state.step(1000 / 60)
    expect(state.observe({ x, y: route === 'vent' && x < 3450 ? 401 : 604 }, false, 1000 / 60)).toBe(false)
  }
  expect(state.key).toBe(true)
  state.step(ward.barkMs)
  expect(state.observe(floor(state.nurseX(0)), false, ward.alertMs)).toBe(true)
  state.resetToy()
  expect(state.spotted).toBe(true)
  expect(state.key).toBe(true)
})

it('无钥匙无法开笼，先按铃无效，重复拍笼只记一次', () => {
  const state = new Clinic(clinic)
  expect(state.swat(clinic.cages[0]!, 1)).toBe(false)
  state.observe(clinic.key, false, 16)
  for (const cage of clinic.cages) {
    expect(state.swat(clinic.alarm, 1)).toBe(false)
    expect(state.swat(cage, 1)).toBe(true)
    expect(state.swat(cage, 1)).toBe(false)
  }
  expect(state.swat(clinic.alarm, 1)).toBe(true)
  expect(state.phase).toBe('caught')
})

it('夜市不弹文字，未拍鱼可以安静离开，连锁完成并过线才追逐', () => {
  const run = new RunState(market)
  const state = run.prank as Market
  expect(hintFor(run, market.grill.x, market.grill.y)).toBe('')
  state.observe(chase.finish)
  expect(state.phase).toBe('ready')
  expect(state.gold).toBe(false)
  expect(run.swat(market.grill, 1)).toBe(true)
  state.step(chase.crashMs - 1)
  state.observe(chase.start)
  expect(state.attempts).toBe(0)
  state.step(1)
  state.observe(chase.start - 1)
  expect(state.phase).toBe('waiting')
  state.observe(chase.start)
  expect(state.attempts).toBe(1)
  const x = state.dogX
  const box = market.crates[0]!
  expect(run.swat(box, 1)).toBe(true)
  expect(run.swat(box, 1)).toBe(false)
  state.step(chase.slowMs)
  expect(state.dogX).toBe(x)
  state.step(2000)
  expect(state.observe(chase.start)).toBe(true)
  state.retryChase()
  expect(state.tipped.size).toBe(0)
  expect(state.phase).toBe('waiting')
  state.observe(chase.start)
  state.observe(chase.finish)
  expect(run.prankDone).toBe(true)
  expect(state.gold).toBe(false)
})

it('通关解锁与两枚金爪按关保存，重复结算不增鱼干，第一幕奖励独立', () => {
  const save = { version: 1, suds: { bestStars: 1, bestTimeMs: 29000 } }
  let raw = JSON.stringify(save)
  vi.stubGlobal('localStorage', { getItem: () => raw, setItem: (_: string, v: string) => { raw = v } })
  expect(career().unlocked('clinic')).toBe(true)
  expect(career().unlocked('market')).toBe(false)
  const a = new RunState(clinic)
  a.elapsedMs = 35500
  a.finish()
  expect(career().unlocked('market')).toBe(true)
  const b = new RunState(market)
  const state = b.prank as Market
  state.swat(market.grill, 1)
  state.step(chase.crashMs)
  state.observe(chase.start)
  state.observe(chase.finish)
  b.elapsedMs = 49300
  b.collectedIds.add('low')
  b.finish()
  b.finish()
  const { records, archive, souvenirs } = career()
  expect(records.market?.bestStars).toBe(2)
  expect(archive.cards.market?.title).toBe(market.title)
  expect(archive.clinicPaw && archive.marketPaw).toBe(true)
  expect(archive.balance).toBe(1)
  expect(souvenirs).toEqual([])
})
