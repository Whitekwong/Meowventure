import { levels } from '../../src/levels'
import { expect, it } from 'vitest'
import { challengeLink, readChallenge, scoreText, verdict } from '../../src/systems/challenge'

it.each(levels)('$id 仅分享本局关卡、星数和毫秒，保留部署路径', level => {
  const challenge = { level, stars: 2, ms: 60003 }
  const link = challengeLink('https://example.com/game/?level=3&name=cat#test', challenge)
  expect(link).toBe(`https://example.com/game/?challenge=v1.${level.id}.2.60003`)
  expect(readChallenge(new URL(link).searchParams)).toEqual(challenge)
  expect(scoreText(challenge)).toBe('2 星 · 01:00.003')
})

it.each(['', 'v2.lounge.1.123', 'v1.moon.1.123', 'v1.lounge.4.123', 'v1.lounge.1.-2',
  'v1.lounge.1.0', 'v1.lounge.1.10.2', 'v1.lounge.1.9007199254740992', 'v1.store.1.123&challenge=x'])(
  '拒绝异常挑战 %s', value => {
    expect(readChallenge(new URLSearchParams('challenge=' + value))).toBeUndefined()
  })

it.each([[3, 50000, '挑战成功！'], [1, 10000, '好友领先'], [2, 19999, '挑战成功！'],
  [2, 20001, '好友领先'], [2, 20000, '平分秋色！']] as const)(
  '先比星数再比毫秒 %i 星 %i ms', (stars, ms, expected) => {
    expect(verdict({ stars, ms }, { stars: 2, ms: 20000 })).toBe(expected)
  })
