import type { LevelDefinition, Point } from '../levels/lounge'

export function waterPhase({ timing }: LevelDefinition['water'], ms: number) {
  if (!timing) return 'on'
  const { off, warning, on } = timing
  const t = ms % (off + warning + on)
  return t < off ? 'off' : t < off + warning ? 'warning' : 'on'
}

export function inWater(level: LevelDefinition, feet: Point, ms: number) {
  const { sink, water } = level
  const inside = (area: Point & { width: number }) => feet.x >= area.x && feet.x <= area.x + area.width
  if (sink && feet.y >= sink.y && inside(sink)) return true
  return inside(water) && waterPhase(water, ms) === 'on' &&
    (!!water.timing || feet.y >= water.y)
}
