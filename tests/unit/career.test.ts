import { afterEach, expect, it, vi } from 'vitest'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.resetModules()
})

const key = 'meowventure.save.v1'
const lounge = { bestStars: 3, bestTimeMs: 18000 }

function storage(initial: string | null) {
  let raw = initial
  const store = {
    getItem: vi.fn(() => raw),
    setItem: vi.fn((_: string, value: string) => { raw = value }),
  }
  vi.stubGlobal('localStorage', store)
  return store
}

it('重玩二星只更新更快的时间，重新加载后仍保留三星', async () => {
  const store = storage(JSON.stringify({ version: 1, lounge }))
  const { RunState } = await import('../../src/systems/run')
  const run = new RunState()
  run.elapsedMs = 15432
  run.prank.phase = 'caught'
  run.finish()
  const best = { bestStars: 3, bestTimeMs: 15432 }
  expect(store.setItem).toHaveBeenCalledWith(key, expect.any(String))
  expect(JSON.parse(store.getItem()!)).toMatchObject({ version: 1, lounge: best, archive: { pranks: ['lounge'] } })
  vi.resetModules()
  const { career } = await import('../../src/systems/career')
  expect(career()).toMatchObject({ records: { lounge: best }, completed: 1, stars: 3, persistent: true })
  expect(career().unlocked('kitchen')).toBe(true)
})

it('只保留合法关卡，损坏的纪录不计星也不解锁', async () => {
  const { career } = await import('../../src/systems/career')
  storage(JSON.stringify({
    version: 1, lounge,
    kitchen: { ...lounge, bestTimeMs: 0 },
    balcony: { ...lounge, bestStars: '3' },
    garden: { ...lounge, bestTimeMs: 1.5 },
    store: { ...lounge, bestStars: 4 },
    extra: lounge,
  }))
  expect(career().records).toEqual({ lounge })
  expect(career().unlocked('balcony')).toBe(false)
})

it('读失败或来自未来版本时不覆盖原存档，改用本页成绩', async () => {
  const { career, saveResult } = await import('../../src/systems/career')
  const store = storage(JSON.stringify({ version: 2, lounge }))
  store.getItem.mockImplementationOnce(() => { throw new Error('Blocked') })
  saveResult('lounge', 1, 20000)
  saveResult('kitchen', 2, 26000)
  expect(store.setItem).not.toHaveBeenCalled()
  expect(career()).toMatchObject({ completed: 2, stars: 3, persistent: false })
  expect(career().unlocked('balcony')).toBe(true)
})

it('写入恢复后补存所有关卡，并合并其他页面刷新过的纪录', async () => {
  const { career, saveResult } = await import('../../src/systems/career')
  const store = storage(null)
  const full = () => { throw new Error('Storage full') }
  store.setItem.mockImplementationOnce(full).mockImplementationOnce(full)
  saveResult('lounge', 2, 17000)
  saveResult('kitchen', 3, 27000)
  expect(career().persistent).toBe(false)
  store.setItem(key, JSON.stringify({ version: 1, lounge }))
  expect(career().stars).toBe(6)
  saveResult('balcony', 1, 45000)
  expect(career().persistent).toBe(true)
  expect(JSON.parse(store.getItem()!)).toMatchObject({
    version: 1, lounge: { bestStars: 3, bestTimeMs: 17000 },
    kitchen: { bestStars: 3, bestTimeMs: 27000 },
    balcony: { bestStars: 1, bestTimeMs: 45000 },
  })
})
