import { afterEach, expect, it, vi } from 'vitest'
import { balcony } from '../../src/levels/balcony'
import { garden } from '../../src/levels/garden'
import { kitchen } from '../../src/levels/kitchen'
import { lounge } from '../../src/levels/lounge'
import { store } from '../../src/levels/store'
import { buildCrimeReport } from '../../src/systems/report'
import { RunState } from '../../src/systems/run'

afterEach(() => vi.unstubAllGlobals())

it('一星乖巧与多次失误时生成真实案情与心情', () => {
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: vi.fn() })
  const clean = new RunState(lounge)
  clean.finish()
  expect(buildCrimeReport(clean)).toEqual({
    loss: 0,
    lossText: '¥ 0',
    pressure: 2,
    pressureText: '↑ 2',
    fallsText: '0 次',
    mood: '还想再逛一圈',
    stamp: '暂予免责',
    crimeNote: '直奔罐头，乖巧得不像猫',
  })

  const wet = new RunState(lounge)
  wet.falls = 3
  wet.collectedIds.add(lounge.fish[0]!.id)
  wet.finish()
  expect(buildCrimeReport(wet)).toMatchObject({
    loss: 42,
    lossText: '¥ 42',
    pressure: 13,
    pressureText: '↑ 13',
    fallsText: '3 次',
    mood: '毛湿了但嘴硬',
    stamp: '暂予免责',
    crimeNote: '顺走小鱼干，暂记作案未遂',
  })
})

it('二星仅集齐鱼干与仅完成捣蛋分别归档', () => {
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: vi.fn() })
  const glutton = new RunState(kitchen)
  for (const fish of kitchen.fish) glutton.collectedIds.add(fish.id)
  glutton.finish()
  expect(buildCrimeReport(glutton)).toMatchObject({
    loss: 30,
    pressure: 12,
    mood: '吃饱喝足',
    stamp: '吃货留档',
    crimeNote: '扫空全部小鱼干，但忍住没捣蛋',
  })

  const prankOnly = new RunState(kitchen)
  prankOnly.prank.phase = 'caught'
  prankOnly.finish()
  expect(buildCrimeReport(prankOnly)).toMatchObject({
    loss: 128,
    pressure: 28,
    mood: '理直气壮',
    stamp: '惯犯实锤',
    crimeNote: '打翻面粉袋并给机器人印爪',
  })
})

it.each([
  [lounge, 78, 30, '把水杯拍上扫地机器人'],
  [kitchen, 158, 38, '打翻面粉袋并给机器人印爪'],
  [balcony, 96, 32, '把三只袜子种进花盆'],
  [garden, 118, 34, '用毛线球溜晕看门大黄狗'],
  [store, 68, 28, '用尾巴扫收银机打出神秘小票'],
] as const)('%s 关卡三星零失误与含失误报告一致', (level, loss, pressure, crimeNote) => {
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: vi.fn() })
  const perfect = new RunState(level)
  for (const fish of level.fish) perfect.collectedIds.add(fish.id)
  perfect.prank.phase = 'caught'
  perfect.finish()
  expect(buildCrimeReport(perfect)).toMatchObject({
    loss,
    lossText: `¥ ${loss}`,
    pressure,
    pressureText: `↑ ${pressure}`,
    fallsText: '0 次',
    mood: '非常满意 · 优雅退场',
    stamp: '惯犯实锤',
    crimeNote,
  })

  const messy = new RunState(level)
  for (const fish of level.fish) messy.collectedIds.add(fish.id)
  messy.prank.phase = 'caught'
  messy.falls = 2
  messy.finish()
  expect(buildCrimeReport(messy)).toMatchObject({
    loss: loss + 24,
    pressure: pressure + 6,
    fallsText: '2 次',
    mood: '非常满意',
    stamp: '惯犯实锤',
  })
})
