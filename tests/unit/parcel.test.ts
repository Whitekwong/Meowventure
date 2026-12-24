import { afterEach, expect, it, vi } from 'vitest'
import { catBody, movement } from '../../src/config/game'
import { achievements } from '../../src/systems/archive'
import { parcel } from '../../src/levels/parcel'
import { validateLevel } from '../../src/levels/lounge'
import { Dispatch, scanHits } from '../../src/systems/dispatch'
import { RunState } from '../../src/systems/run'
import { career } from '../../src/systems/career'
import { route } from '../../src/systems/tournament'

afterEach(() => vi.unstubAllGlobals())

it('货架和两个安全点均有支撑，装货区回档点不能悬空', () => {
  validateLevel(parcel)
  expect(() => validateLevel({ ...parcel, dock: { ...parcel.dock, y: 420 } })).toThrow()
})

it('扫描区猫饼安全，跳跃无法绕过光幕', () => {
  const state = new Dispatch(parcel)
  const x = parcel.scanners[0]!.x
  expect(scanHits(parcel, { x, y: 604 }, false)).toBe(true)
  expect(scanHits(parcel, { x, y: 604 }, true)).toBe(false)
  expect(scanHits(parcel, { x, y: 500 }, true)).toBe(true)
  expect(state.belt(600, 604)).toBeGreaterThan(0)
  expect(state.belt(600, 580)).toBe(0)
  expect(state.belt(3600, 604)).toBeLessThan(0)
})

it('只允许在空中攀网，松开缓降，蹬墙后暂时不能吸回，回档清除惯性', () => {
  const state = new Dispatch(parcel)
  const rack = parcel.platforms.find(p => p.id === 'rack')!
  const left = { x: rack.x - catBody.width / 2, y: rack.y + 72 }
  const right = { x: rack.x + rack.width + catBody.width / 2, y: left.y }
  expect(state.grasp(left, true, false, 1)).toBe(0)
  expect(state.grasp(left, false, true, 1)).toBe(0)
  expect(state.grasp(left, false, false, -1)).toBe(0)
  expect(state.grasp(left, false, false, 1)).toBe(1)
  expect(state.move(left, movement.speed, false, 16).vy).toBeLessThan(0)
  expect(state.grasp(left, false, false, 0)).toBe(1)
  expect(state.move(left, 0, false, 16).vy).toBeGreaterThan(0)
  expect(state.move(left, 0, true, 16).vx).toBeLessThan(0)
  expect(state.grasp(left, false, false, 1)).toBe(0)
  state.detach()
  expect(state.move(left, 0, false, 16).vx).toBe(0)
  expect(state.grasp(right, false, false, -1)).toBe(-1)
  expect(state.move(right, -movement.speed, true, 16).vx).toBeGreaterThan(0)
})

it('先拍开关，再从右向左拍包裹，撞机后才算成功', () => {
  const state = new Dispatch(parcel)
  const lever = { x: parcel.lever.x - 60, y: parcel.lever.y }
  const box = { x: parcel.box.x + 60, y: parcel.box.y }
  expect(state.swat(box, -1)).toBe(false)
  expect(state.swat(lever, -1)).toBe(false)
  expect(state.swat(lever, 1)).toBe(true)
  expect(state.belt(3600, 604)).toBeGreaterThan(0)
  expect(state.swat(box, 1)).toBe(false)
  expect(state.swat(box, -1)).toBe(true)
  state.step(500)
  expect(state.phase).toBe('rolling')
  state.step(2200)
  expect(state.phase).toBe('caught')
  expect(state.swat(box, -1)).toBe(false)
})

it('独立计星、共享鱼干，金爪和秘密仓不覆盖第一幕，挑战仍为五关', () => {
  const best = { bestStars: 3, bestTimeMs: 10000 }
  let raw = JSON.stringify({ version: 1, store: best })
  vi.stubGlobal('localStorage', { getItem: () => raw, setItem: (_: string, value: string) => { raw = value } })
  expect(career().unlocked('parcel')).toBe(true)
  const run = new RunState(parcel)
  run.elapsedMs = 65000
  for (const fish of parcel.fish) run.collectedIds.add(fish.id)
  if (!(run.prank instanceof Dispatch)) throw new Error()
  run.prank.secret = true
  run.prank.phase = 'caught'
  run.finish()
  run.finish()
  const next = new RunState(parcel)
  next.elapsedMs = 58000
  if (!(next.prank instanceof Dispatch)) throw new Error()
  next.prank.scanned = true
  next.finish()
  expect(career()).toMatchObject({
    records: { store: best, parcel: { bestStars: 3, bestTimeMs: 58000 } },
    stars: 3, completed: 1, souvenirs: ['无限罐头猫碗'],
    archive: { balance: parcel.fish.length, mint: true, goldPaw: true, cards: { parcel: { title: parcel.title } } },
  })
  expect(route('all')).toHaveLength(5)
  const medal = achievements.find(a => a.name === '职业惯犯')!
  const archive = career().archive
  archive.pranks.push('lounge', 'kitchen', 'balcony')
  expect(medal.earned(archive)).toBe(false)
  archive.pranks.push('garden')
  expect(medal.earned(archive)).toBe(true)
})
