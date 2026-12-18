import { afterEach, expect, it, vi } from 'vitest'
import { cats } from '../../src/config/cats'
import { loadProfile, nameCharacters } from '../../src/systems/catProfile'

afterEach(() => vi.unstubAllGlobals())

it('按完整字符限制名字，保留组合表情', () => {
  expect(nameCharacters('一二三四五六七🐈‍⬛九').join('')).toBe('一二三四五六七🐈‍⬛')
})

it('首次打开默认选中加菲猫，旧存档保留原来的品种和名字', () => {
  const getItem = vi.fn().mockReturnValueOnce(null)
    .mockReturnValueOnce(JSON.stringify({ selected: 'orange', names: { orange: '南瓜' } }))
  vi.stubGlobal('localStorage', { getItem })
  expect(loadProfile().selected.label).toBe('加菲猫')
  const previous = loadProfile()
  expect(previous.selected.id).toBe('orange')
  expect(previous.name).toBe('南瓜')
})

it('分别保存名字、允许清空，重新加载恢复所选猫猫', () => {
  const storage = new Map<string, string>()
  vi.stubGlobal('localStorage', { getItem: storage.get.bind(storage), setItem: storage.set.bind(storage) })
  const profile = loadProfile()
  profile.rename('  饼干  ')
  profile.select(cats[1])
  expect(profile.name).toBe('')
  profile.rename('一二三四五六七八九')
  const next = loadProfile()
  expect(next.selected).toBe(cats[1])
  expect(next.name).toBe('一二三四五六七八')
  next.select(cats[0])
  expect(next.name).toBe('饼干')
  next.rename('   ')
  expect(loadProfile().name).toBe('')
  expect(storage.has('meowventure.save.v1')).toBe(false)
})

it.each(['{', 'null', '{"selected":"__proto__","names":{"exotic":42}}'])(
  '损坏的猫猫存档回退到加菲猫 %s', value => {
    vi.stubGlobal('localStorage', { getItem: () => value })
    const profile = loadProfile()
    expect(profile.selected.id).toBe('exotic')
    expect(profile.name).toBe('')
  })

it('禁用本地存储仍可在本页切换猫猫并记住名字', () => {
  const denied = () => { throw new Error('Storage disabled') }
  vi.stubGlobal('localStorage', { getItem: denied, setItem: denied })
  const profile = loadProfile()
  profile.select(cats[3])
  profile.rename('椰子')
  profile.select(cats[2])
  profile.select(cats[3])
  expect(profile.name).toBe('椰子')
})
