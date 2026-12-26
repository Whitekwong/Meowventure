import { afterEach, expect, it, vi } from 'vitest'
import { suds, wash } from '../../src/levels/suds'
import { validateLevel } from '../../src/levels/lounge'
import { Bubble, WashCycle } from '../../src/systems/suds'
import { RunState } from '../../src/systems/run'
import { career } from '../../src/systems/career'

afterEach(() => vi.unstubAllGlobals())

it('洗衣店检查点必须有支撑，泡泡离脚后仍会破裂，随后补充', () => {
  validateLevel(suds)
  expect(() => validateLevel({ ...suds, dock: { ...suds.dock, y: 333 } })).toThrow()
  const bubble = new Bubble(120)
  expect(bubble.step(16, true)).toBeLessThan(0)
  bubble.step(wash.lifeMs - 17, false)
  expect(bubble.popped).toBe(false)
  bubble.step(1, true)
  expect(bubble.popped).toBe(true)
  bubble.step(wash.refillMs, false)
  expect(bubble.popped).toBe(false)
  expect(bubble.age).toBe(0)
})

it('同一泡不能刷连跳，落地与回档打断计数，拿到金爪后保留', () => {
  const state = new WashCycle(suds)
  const chain = suds.platforms.filter(p => p.lift).slice(1, 6)
  for (const p of chain.slice(0, 4)) state.land(p)
  state.land(chain[0]!)
  expect(state.gold).toBe(false)
  state.land(suds.platforms[0]!)
  expect(state.chain.size).toBe(0)
  state.land(chain[0]!)
  state.detach()
  expect(state.chain.size).toBe(0)
  for (const p of chain) state.land(p)
  state.detach()
  expect(state.gold).toBe(true)
})

it('洗衣台右侧可抓毛巾折返，左侧必须搭泡泡', () => {
  const state = new WashCycle(suds)
  const p = suds.platforms.find(item => item.id === 'counter')!
  expect(state.grasp({ x: p.x - 34, y: 510 }, false, false, 1)).toBe(0)
  expect(state.grasp({ x: p.x + p.width + 34, y: 510 }, false, false, -1)).toBe(-1)
})

it('湿地松手滑行，腾空保留速度，回档清空惯性，顶风要变扁', () => {
  const state = new WashCycle(suds)
  const pos = { x: 3700, y: 604 }
  for (let i = 0; i < 50; i++) state.move(pos, 300, false, 16)
  expect(state.move(pos, 0, false, 16).vx).toBeGreaterThan(300)
  expect(state.move({ ...pos, y: 540 }, 300, false, 16).vx).toBeGreaterThan(300)
  state.detach()
  expect(state.move(pos, 0, false, 16).vx).toBe(0)
  const fan = { x: 5800, y: 604 }
  expect(state.move(fan, 300, false, 16).vx).toBeLessThan(0)
  expect(state.move(fan, 175, false, 16, true).vx).toBeGreaterThan(0)
})

it('三种洗涤剂各拍一次，近距离朝向正确才能启动洗衣机，溢出才算捣蛋', () => {
  const state = new WashCycle(suds)
  const start = { ...suds.washer, x: suds.washer.x - 70 }
  expect(state.swat(start, 1)).toBe(false)
  for (const p of suds.bottles) {
    const feet = { x: p.x - 80, y: p.y }
    expect(state.swat(feet, -1)).toBe(false)
    expect(state.swat(feet, 1)).toBe(true)
    expect(state.swat(feet, 1)).toBe(false)
  }
  expect(state.swat(start, 1)).toBe(true)
  state.step(wash.foamMs - 1)
  expect(state.phase).toBe('spinning')
  state.step(1)
  expect(state.phase).toBe('caught')
  expect(state.swat(start, 1)).toBe(false)
})

it('旧第六关解锁第七关，金爪分关保存，不跨局拼星或重复入账', () => {
  let raw = JSON.stringify({ version: 1, parcel: { bestStars: 1, bestTimeMs: 10000 } })
  vi.stubGlobal('localStorage', { getItem: () => raw, setItem: (_: string, s: string) => { raw = s } })
  expect(career().unlocked('suds')).toBe(true)
  for (const full of [true, false]) {
    const run = new RunState(suds)
    if (!(run.prank instanceof WashCycle)) throw new Error()
    run.elapsedMs = 50000
    if (full) {
      for (const p of suds.fish) run.collectedIds.add(p.id)
      run.prank.gold = true
    } else run.prank.phase = 'caught'
    run.finish()
    run.finish()
  }
  expect(career()).toMatchObject({ stars: 0, records: { suds: { bestStars: 2 } },
    archive: { bubblePaw: true, goldPaw: false, balance: 10, cards: { suds: { title: suds.title } } } })
})
