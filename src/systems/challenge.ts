import { levels } from '../levels'
import type { LevelDefinition } from '../levels/lounge'
import { clock } from './run'

export type Score = { stars: number; ms: number }
export type Challenge = Score & { level: LevelDefinition }

export function challengeLink(page: string, { level, stars, ms }: Challenge) {
  const url = new URL(page)
  url.search = ''
  url.hash = ''
  url.searchParams.set('challenge', `v1.${level.id}.${stars}.${ms}`)
  return url.href
}

export function readChallenge(params: URLSearchParams): Challenge | undefined {
  const values = params.getAll('challenge')
  if (values.length !== 1) return
  const match = /^v1\.([a-z]+)\.([123])\.([1-9]\d{0,14})$/.exec(values[0]!)
  if (!match) return
  const level = levels.find(item => item.id === match[1])
  if (level) return { level, stars: Number(match[2]), ms: Number(match[3]) }
}

export function clearChallenge() {
  const url = new URL(location.href)
  url.searchParams.delete('challenge')
  url.searchParams.delete('cat')
  url.searchParams.delete('name')
  history.replaceState(history.state, '', url)
}

export function scoreText({ stars, ms }: Score) {
  return `${stars} 星 · ${clock(ms)}.${String(ms % 1000).padStart(3, '0')}`
}

export function compare(player: Score, friend: Score) {
  return player.stars - friend.stars || friend.ms - player.ms
}

export function verdict(player: Score, friend: Score) {
  const diff = compare(player, friend)
  return diff > 0 ? '挑战成功！' : diff < 0 ? '好友领先' : '平分秋色！'
}
