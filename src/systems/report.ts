import { actions } from '../config/game'
import type { PlayableLevel } from '../levels/lounge'
import type { RunState } from './run'

export interface CrimeReport {
  loss: number
  lossText: string
  pressure: number
  pressureText: string
  fallsText: string
  mood: string
  stamp: string
  crimeNote: string
}

const crimeBills: Record<PlayableLevel['id'], { prankAct: string; prankCost: number; prankPressure: number }> = {
  clinic: { prankAct: '放走三只病号，护士追到夜市', prankCost: 520, prankPressure: 48 },
  roof: { prankAct: '让无人机对着广告猫开了一夜罚单', prankCost: 999, prankPressure: 64 },
  market: { prankAct: '烤鱼引来大黄狗，西瓜撞走奶茶车', prankCost: 688, prankPressure: 56 },
  suds: { prankAct: '打翻三瓶洗涤剂，泡沫漫上整条街', prankCost: 398, prankPressure: 42 },
  parcel: { prankAct: '撞坏扫描机，327 件包裹原路退回', prankCost: 327, prankPressure: 39 },
  christmas: { prankAct: '半夜敲响三只铃铛，点亮圣诞树', prankCost: 25, prankPressure: 12 },
  lounge: { prankAct: '把水杯拍上扫地机器人', prankCost: 48, prankPressure: 18 },
  kitchen: { prankAct: '打翻面粉袋并给机器人印爪', prankCost: 128, prankPressure: 26 },
  balcony: { prankAct: '把三只袜子种进花盆', prankCost: 66, prankPressure: 20 },
  garden: { prankAct: '用毛线球溜晕看门大黄狗', prankCost: 88, prankPressure: 22 },
  store: { prankAct: '用尾巴扫收银机打出神秘小票', prankCost: 38, prankPressure: 16 },
}

export function buildCrimeReport(run: RunState): CrimeReport {
  const cfg = crimeBills[run.level.id]
  const fishCount = run.collectedIds.size
  const fishTotal = run.level.fish.length
  const stars = run.finished ? run.stars : 1 + Number(fishCount === fishTotal) + Number(run.prankDone)

  const loss = fishCount * 6 + (run.prankDone ? cfg.prankCost : 0) + run.falls * 12
  const pressure = 2 + fishCount * 2 + (run.prankDone ? cfg.prankPressure : 0) + Math.min(run.falls * 3, 15)

  const crimeNote = run.prankDone
    ? cfg.prankAct
    : fishCount === fishTotal
      ? '扫空全部小鱼干，但忍住没捣蛋'
      : fishCount > 0
        ? '顺走小鱼干，暂记作案未遂'
        : '直奔罐头，乖巧得不像猫'

  const mood = stars === 3 && run.falls === 0
    ? '非常满意 · 优雅退场'
    : stars === 3
      ? '非常满意'
      : stars === 2 && run.prankDone
        ? '理直气壮'
        : stars === 2
          ? '吃饱喝足'
          : run.falls >= actions.failLimit
            ? '毛湿了但嘴硬'
            : '还想再逛一圈'

  const stamp = run.prankDone ? '惯犯实锤' : stars >= 2 ? '吃货留档' : '暂予免责'

  return {
    loss,
    lossText: `¥ ${loss}`,
    pressure,
    pressureText: `↑ ${pressure}`,
    fallsText: `${run.falls} 次`,
    mood,
    stamp,
    crimeNote,
  }
}
