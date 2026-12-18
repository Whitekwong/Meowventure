import { expect, it } from 'vitest'
import { cats } from '../../src/config/cats'
import { details } from '../../src/config/game'
import { CatMood, pickVisitors, visitorCount, visualFacingFor } from '../../src/systems/catMood'

const idleStep = { deltaMs: 1000, standing: true, moving: false, flat: false, hasInput: false, punching: false }

it('站立静止满 6 秒进入舔毛，任意输入或离地立即退出', () => {
  const mood = new CatMood()
  mood.step({ ...idleStep, deltaMs: details.groomIdleMs - 1 })
  expect(mood.state).toBe('idle')

  mood.step({ ...idleStep, deltaMs: 1 })
  expect(mood.state).toBe('grooming')

  mood.step({ ...idleStep, deltaMs: 250 })
  expect(mood.groomMs).toBe(250)

  mood.step({ ...idleStep, deltaMs: 16, hasInput: true })
  expect(mood.state).toBe('idle')
  expect(mood.groomMs).toBe(0)

  mood.step({ ...idleStep, deltaMs: details.groomIdleMs })
  expect(mood.state).toBe('grooming')
  mood.step({ ...idleStep, deltaMs: 16, standing: false })
  expect(mood.state).toBe('idle')
})

it('失误回档在落地后触发尴尬张望，支持自然结束和输入打断', () => {
  const mood = new CatMood()
  mood.markMistake()
  expect(mood.state).toBe('idle')

  // 下落途中未落地，不开始倒计时
  mood.step({ ...idleStep, deltaMs: 300, standing: false })
  expect(mood.state).toBe('idle')

  // 落地触发
  mood.step({ ...idleStep, deltaMs: 16, standing: true })
  expect(mood.state).toBe('embarrassed')
  expect(visualFacingFor(1, mood, false)).toBe(-1)
  expect(visualFacingFor(1, mood, true)).toBe(1)

  // 中段切回原朝向，末段再次反向
  mood.step({ ...idleStep, deltaMs: 450 })
  expect(visualFacingFor(1, mood, false)).toBe(1)
  mood.step({ ...idleStep, deltaMs: 450 })
  expect(visualFacingFor(1, mood, false)).toBe(-1)

  // 自然结束
  mood.step({ ...idleStep, deltaMs: 300 })
  expect(mood.state).toBe('idle')

  // 再次失误并被输入打断，或 reset 取消
  mood.markMistake()
  mood.step({ ...idleStep, deltaMs: 16, standing: true })
  expect(mood.state).toBe('embarrassed')
  mood.step({ ...idleStep, deltaMs: 16, moving: true })
  expect(mood.state).toBe('idle')

  mood.markMistake()
  mood.reset()
  mood.step({ ...idleStep, deltaMs: 16, standing: true })
  expect(mood.state).toBe('idle')
})

it('围观猫排除当前主角且按失误次数分级增加', () => {
  for (const cat of cats) {
    const visitors = pickVisitors(cat.id)
    expect(visitors).toHaveLength(2)
    expect(visitors[0]).not.toBe(visitors[1])
    expect(visitors).not.toContain(cat.id)
  }

  expect(visitorCount(0)).toBe(0)
  expect(visitorCount(2)).toBe(0)
  expect(visitorCount(3)).toBe(1)
  expect(visitorCount(4)).toBe(1)
  expect(visitorCount(5)).toBe(2)
  expect(visitorCount(7)).toBe(2)
})
