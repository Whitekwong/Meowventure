import { afterEach, expect, it, vi } from 'vitest'
import { actTwo, isChallengeLevel } from '../../src/levels'
import { validateLevel } from '../../src/levels/lounge'
import { flight, roof } from '../../src/levels/roof'
import { market } from '../../src/levels/market'
import { actTwoBill, readArchive } from '../../src/systems/archive'
import { career } from '../../src/systems/career'
import { Rooftop } from '../../src/systems/roof'
import { RunState } from '../../src/systems/run'

afterEach(() => vi.unstubAllGlobals())
const floor = (x: number) => ({ x, y: roof.spawn.y })

it('两面反光板有落脚点，只有上升时能借风越过晾衣绳', () => {
  validateLevel(roof)
  expect(() => validateLevel({ ...roof, mirrors: [roof.mirrors[1], roof.mirrors[0]] })).toThrow()
  expect(isChallengeLevel('roof')).toBe(false)
  const drone = new Rooftop(roof)
  const point = { x: roof.vents[0]!, y: 510 }
  expect(drone.move(point, 300, false, 16, true).vy).toBe(-flight.lift)
  expect(drone.move(point, 0, false, 16, false).vy).toBeUndefined()
})

it('搜索锁定会被雨棚猫饼打断，拦截可以跑出或躲避，失败仅重置本段', () => {
  const state = new Rooftop(roof)
  const cover = floor(roof.shelters[0]!)
  expect(state.observe(cover, false, flight.lockMs - 1)).toBe(false)
  expect(state.observe(cover, true, 50)).toBe(false)
  expect(state.lock).toBe(0)
  expect(state.observe(cover, false, flight.lockMs)).toBe(true)
  state.retry()
  const hide = floor(roof.shelters[1]!)
  state.observe(hide, false, 1300)
  expect(state.mode).toBe('intercept')
  state.observe(hide, true, 50)
  expect(state.mode).toBe('track')
  state.observe(hide, false, 1300)
  state.observe(floor(hide.x + 260), false, 1000)
  expect(state.mode).toBe('track')
  state.observe(hide, false, 1000)
  expect(state.observe(hide, false, flight.interceptMs)).toBe(true)
  state.retry()
  state.observe(floor(flight.start), false, 16)
  state.observe(floor(flight.finish), false, 16)
  expect(state.mode).toBe('clear')
  expect(state.gold).toBe(false)
})

it('夜市解锁屋顶，两面依次向前拍才引开无人机，重玩替换账单并保留首次档案与独立金爪', () => {
  let raw = JSON.stringify({ version: 1, lounge: { bestStars: 3, bestTimeMs: 5500 } })
  vi.stubGlobal('localStorage', { getItem: () => raw, setItem: (_: string, v: string) => { raw = v } })
  expect(career().unlocked('roof')).toBe(false)
  const night = new RunState(market)
  night.elapsedMs = 42000
  night.falls = 1
  night.finish()
  expect(career().unlocked('roof')).toBe(true)
  const run = new RunState(roof)
  const state = run.prank as Rooftop
  const [west, east] = roof.mirrors
  expect(run.swat(east, 1)).toBe(false)
  expect(run.swat({ ...west, x: west.x - 44 }, -1)).toBe(false)
  expect(run.swat(west, 1)).toBe(true)
  state.retry()
  state.observe(floor(flight.start), false, 16)
  expect(run.swat(east, 1)).toBe(true)
  expect(state.mode).toBe('decoy')
  expect(state.observe(east, false, 5000)).toBe(false)
  state.observe(floor(flight.finish), false, 16)
  run.elapsedMs = 50000
  run.finish()
  run.finish()
  expect(actTwoBill(career().archive)).toMatchObject({ stages: 2, loss: 1011, shops: 1, falls: 1 })
  const replay = new RunState(roof)
  replay.elapsedMs = 47000
  for (const item of roof.fish) replay.collectedIds.add(item.id)
  replay.finish()
  const { archive, records } = career()
  expect(archive.roofPaw).toBe(true)
  expect(archive.cards.roof?.title).toBe(roof.title)
  expect(records.roof?.bestStars).toBe(2)
  expect(actTwoBill(archive)).toMatchObject({ stages: 2, loss: 84, shops: 0, fish: 12 })
})

it('整幕只计有效记录，五家全部捣蛋成为城市传说', () => {
  const archive = readArchive()
  for (const { id } of actTwo) archive.latest[id] = { loss: 6, falls: 0, fish: 1, prank: true }
  expect(actTwoBill(readArchive(archive))).toEqual({
    stages: 5, loss: 30, shops: 5, fish: 5, falls: 0, rank: '城市传说',
  })
  archive.latest.roof!.fish = 1000
  expect(actTwoBill(readArchive(archive)).stages).toBe(4)
})
