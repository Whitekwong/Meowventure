import { expect, it } from 'vitest'
import { hints, watch } from '../../src/config/game'
import { balcony } from '../../src/levels/balcony'
import { garden } from '../../src/levels/garden'
import { kitchen } from '../../src/levels/kitchen'
import { lounge } from '../../src/levels/lounge'
import { store } from '../../src/levels/store'
import { DogWatch } from '../../src/systems/dogWatch'
import { hintFor } from '../../src/systems/hints'
import { RunState } from '../../src/systems/run'

it('客厅保留起跳与猫饼教学', () => {
  const run = new RunState(lounge)
  expect(hintFor(run, lounge.spawn.x, lounge.spawn.y)).toBe('向右跳上脚凳')
  expect(hintFor(run, 720, 604)).toContain('猫饼')
})

it('厨房开场后只在水龙头附近预警，不报出拳和通行时机', () => {
  const run = new RunState(kitchen)
  const { water, prankItem } = kitchen
  expect(hintFor(run, 240, 604)).toContain('餐盘')
  run.elapsedMs = hints.kitchenIntroMs
  expect(hintFor(run, 240, 604)).toBe('')
  const { off, warning } = water.timing!
  run.elapsedMs = off
  expect(hintFor(run, prankItem.x - 60, prankItem.y)).toBe('')
  expect(hintFor(run, water.x - 90, 604)).toBe('水要来了！')
  run.elapsedMs += warning
  expect(hintFor(run, water.x - 90, 604)).toBe('')
})

it('阳台开场后不再指示跳跃或出拳', () => {
  const run = new RunState(balcony)
  expect(hintFor(run, 316, 604)).toContain('衣架')
  run.elapsedMs = hints.balconyIntroMs
  for (const { x, y } of [...balcony.platforms, ...balcony.socks]) {
    expect(hintFor(run, x, y)).toBe('')
  }
})

it('花园只在本局第一次被发现后短暂提示纸箱', () => {
  const run = new RunState(garden)
  const dog = run.prank as DogWatch
  const feet = { x: 730, y: garden.spawn.y }
  dog.step(watch.napMs + watch.warningMs)
  expect(hintFor(run, feet.x, feet.y)).toBe('')
  expect(dog.observe(feet, false, watch.spottedMs)).toBe(true)
  expect(hintFor(run, 280, 604)).toContain('纸箱')
  dog.step(hints.firstSightingMs)
  expect(hintFor(run, 280, 604)).toBe('')
  dog.step(watch.napMs + watch.warningMs)
  expect(dog.observe(feet, false, watch.spottedMs)).toBe(true)
  expect(hintFor(run, 280, 604)).toBe('')
})

it('便利店全程没有文字引导和中途检查点', () => {
  const run = new RunState(store)
  expect(store.checkpoint).toBeNull()
  for (const { x, y } of [store.spawn, store.door, store.register, store.water, store.goal]) {
    expect(hintFor(run, x, y)).toBe('')
  }
})
