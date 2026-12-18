import { expect, it } from 'vitest'
import { Movement } from '../../src/systems/movement'
import { movement } from '../../src/config/game'

const frame = 1000 / 60

it('合并键盘、手指和同方向的多路输入，左右同时按住时停止', () => {
  const input = new Movement()
  input.press('KeyD', 'right')
  input.press(1, 'right')
  input.press(2, 'left')
  expect(input.step(true, frame).speed).toBe(0)
  input.release(2)
  input.release('KeyD')
  expect(input.step(true, frame).speed).toBe(movement.speed)
  input.release(1)
  input.press('ArrowLeft', 'left')
  expect(input.step(true, frame).speed).toBe(-movement.speed)
})

it('两指可同时移动跳跃，松开跳跃键保留方向', () => {
  const input = new Movement()
  input.press(1, 'right')
  input.press(2, 'jump')
  input.release(2)
  expect(input.step(true, frame)).toEqual({ speed: movement.speed, jump: true, punch: false })
  input.release(1)
  expect(input.step(false, frame)).toEqual({ speed: 0, jump: false, punch: false })
})

it('持续按跳跃或增加新触点不会在落地后自动连跳', () => {
  const input = new Movement()
  input.press('Space', 'jump')
  expect(input.step(true, frame).jump).toBe(true)
  input.step(false, frame)
  input.press(1, 'jump')
  input.release('Space')
  expect(input.step(true, frame).jump).toBe(false)
  input.release(1)
  input.press(2, 'jump')
  expect(input.step(true, frame).jump).toBe(true)
})

it.each([80, 90, 91])('离开平台 %i 毫秒后按跳跃，宽限只能使用一次', elapsed => {
  const input = new Movement()
  input.step(true, frame)
  input.press(1, 'jump')
  expect(input.step(false, elapsed).jump).toBe(elapsed < movement.coyoteMs)
  input.release(1)
  input.press(1, 'jump')
  expect(input.step(false, frame).jump).toBe(false)
})

it.each([100, 120, 140])('提前 %i 毫秒短按并松开，落地时只消费有效输入', elapsed => {
  const input = new Movement()
  input.press('Space', 'jump')
  input.release('Space')
  expect(input.step(false, elapsed).jump).toBe(false)
  expect(input.step(true, frame).jump).toBe(elapsed < movement.bufferMs)
  expect(input.step(true, frame).jump).toBe(false)
})

it('暂停与重试清空所有按键、宽限和缓冲', () => {
  const input = new Movement()
  input.step(true, frame)
  input.press(1, 'left')
  input.press('Space', 'jump')
  input.clear()
  expect(input.step(true, frame)).toEqual({ speed: 0, jump: false, punch: false })
  input.clear()
  input.press('Space', 'jump')
  expect(input.step(false, frame).jump).toBe(false)
})

it('出拳只在按下边沿触发，猫饼会丢弃拳和跳跃', () => {
  const input = new Movement()
  input.press(1, 'punch')
  expect(input.step(true, frame).punch).toBe(true)
  input.press(2, 'punch')
  expect(input.step(true, frame).punch).toBe(false)
  input.clear()
  input.press(1, 'punch')
  input.press(2, 'jump')
  input.press(3, 'right')
  const flat = input.step(true, frame, true)
  expect(flat.speed).toBeGreaterThan(0)
  expect(flat.speed).toBeLessThan(movement.speed)
  expect(flat).toMatchObject({ jump: false, punch: false })
  expect(input.step(true, frame)).toMatchObject({ jump: false, punch: false })
})
