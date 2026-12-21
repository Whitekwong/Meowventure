import { expect, it, vi } from 'vitest'
import { actions } from '../../src/config/game'
import { christmas } from '../../src/levels/christmas'
import { validateLevel } from '../../src/levels/lounge'
import { Bells } from '../../src/systems/bells'
import { RunState } from '../../src/systems/run'
import { route } from '../../src/systems/tournament'

it('三铃都有落脚点，隐藏关不进入五关赛', () => {
  validateLevel(christmas)
  const level = structuredClone(christmas)
  level.bells[0].x = level.spawn.x
  expect(() => validateLevel(level)).toThrow(/unsupported/)
  expect(route('all').map(l => l.id)).toEqual(['lounge', 'kitchen', 'balcony', 'garden', 'store'])
})

it('出拳要对准铃铛，两侧都能敲，同一只只算一次', () => {
  const bells = new Bells(christmas)
  const { x, y } = christmas.bells[0]
  expect(bells.swat({ x: x - actions.punchReach - 1, y }, 1)).toBe(false)
  expect(bells.swat({ x: x - 60, y }, -1)).toBe(false)
  expect(bells.swat({ x: x - 60, y: y + 80 }, 1)).toBe(false)
  expect(bells.swat({ x: x + 50, y }, -1)).toBe(true)
  expect(bells.swat({ x: x - 60, y }, 1)).toBe(false)
  bells.step()
  expect(bells.phase).toBe('ready')
  expect(bells.rung.size).toBe(1)
})

it('逆序敲完三铃也能得捣蛋星，结算不读写冒险档案', () => {
  const run = new RunState(christmas)
  for (const { x, y } of [...christmas.bells].reverse()) {
    expect(run.prankDone).toBe(false)
    run.swat({ x: x - 60, y }, 1)
    run.prank.step(16)
  }
  expect(run.prankDone).toBe(true)
  const storage = { getItem: vi.fn(), setItem: vi.fn() }
  vi.stubGlobal('localStorage', storage)
  try {
    expect(run.finish()).toBeUndefined()
    expect(run.stars).toBe(2)
    expect(storage.getItem).not.toHaveBeenCalled()
    expect(storage.setItem).not.toHaveBeenCalled()
  } finally {
    vi.unstubAllGlobals()
  }
})
