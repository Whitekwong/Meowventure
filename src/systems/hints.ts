import { actions, hints } from '../config/game'
import { lounge } from '../levels/lounge'
import { Clinic } from './clinic'
import { WashCycle } from './suds'
import { Dispatch } from './dispatch'
import { DogWatch } from './dogWatch'
import { Prank } from './prank'
import type { RunState } from './run'
import { waterPhase } from './water'

export const strikeHint = '灯亮啦，向右出拳！'

function loungeHint(x: number, y: number, run: RunState) {
  if (!(run.prank instanceof Prank)) return ''
  if (x < 455) return '向右跳上脚凳'
  if (x < 1460 && y > 540) return '按住猫饼钻沙发'
  if (x < 780) return '跳上沙发，或钻到底下'
  if (x < 1420) return '越过扶手，去地毯'
  if (x < 1730) return run.checkpoint === lounge.checkpoint ? '地毯已点亮' : '落在地毯上'
  if (x < 1790 && y > 540) return '跳上矮凳'
  if (x < 2100) return '跳上茶几'
  if (x < 2530 && !run.prankDone) {
    if (run.prank.phase === 'missed') return '落空啦，等杯子复位'
    if (run.prank.phase === 'flying') return '接住呀！'
    if (y > 462) return '从小凳跳回茶几'
    if (x > lounge.prankItem.x) return '站在杯子左边'
    if (x < lounge.prankItem.x - actions.punchReach) return '靠近杯子，向右出拳'
    return run.prank.lit ? strikeHint : '等机器人亮灯'
  }
  if (x < 2660 && run.prankDone) return '捣蛋成功 · 移动杯架'
  if (x >= 2540 && x < 2730 && y === 516) return '从小凳右边起跳'
  if (x < 2950) return '小心！跳过水洼'
  if (x < 3300) return '踩书堆跳上餐车'
  return '碰到罐头就过关'
}

export function hintFor(run: RunState, x: number, y: number): string {
  const { level, elapsedMs, prank } = run
  switch (level.id) {
    case 'clinic':
      return prank instanceof Clinic && prank.hintMs > 0 ? '爪印叼起 · 再按抛出' : ''
    case 'roof':
    case 'market':
      return ''
    case 'suds':
      return prank instanceof WashCycle ? prank.hint(x, y) : ''
    case 'parcel':
      return prank instanceof Dispatch ? prank.hint(x, y) : ''
    case 'christmas':
      if (x < 780) return '靠近铃铛，出拳敲响'
      if (x < 1300) return '变猫饼钻雪橇底'
      if (x < 1650) return '敲响三铃，点亮圣诞树'
      if (x < level.water.x + level.water.width) return '跳过融雪水洼'
      if (run.prankDone) return '树亮啦！去领罐头'
      return x < 2550 ? '跳上绿礼盒敲铃' : '碰到罐头就过关'
    case 'lounge':
      return loungeHint(x, y, run)
    case 'kitchen': {
      if (elapsedMs < hints.kitchenIntroMs) return '餐盘会带着你移动'
      const { water } = level
      if (x >= water.x - hints.tapRange && x < water.x + water.width && waterPhase(water, elapsedMs) === 'warning') {
        return '水要来了！'
      }
      return ''
    }
    case 'balcony':
      return elapsedMs < hints.balconyIntroMs ? '留意衣架的高低' : ''
    case 'garden':
      return prank instanceof DogWatch && prank.noticeMs > 0 ? '纸箱能藏身' : ''
    case 'store':
      return ''
  }
}
