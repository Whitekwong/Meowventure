import { cats } from '../config/cats'
import { physicsFps } from '../config/game'
import { Clinic } from './clinic'
import { Rooftop } from './roof'
import { Market } from './market'
import { WashCycle } from './suds'
import { Dispatch } from './dispatch'
import { actTwo, adventures, levels } from '../levels'
import type { AdventureLevel } from '../levels/lounge'
import { DogWatch } from './dogWatch'
import { buildCrimeReport } from './report'
import type { RunState } from './run'
import type { Identity } from './tournament'

type LevelId = AdventureLevel['id']
export type CaseCard = Identity & {
  title: string
  stamp: string
  mood: string
  crimeNote: string
  pressure: number
  loss: number
  falls: number
  fish: number
  stars: number
  ms: number
}

type Bill = Pick<CaseCard, 'fish' | 'loss' | 'falls'> & { prank: boolean }
export type Archive = {
  latest: Partial<Record<LevelId, Bill>>
  cards: Partial<Record<LevelId, CaseCard>>
  balance: number
  fish: LevelId[]
  pranks: LevelId[]
  mint: boolean
  goldPaw: boolean
  clinicPaw: boolean
  roofPaw: boolean
  marketPaw: boolean
  bubblePaw: boolean
  unseen: boolean
  passing: boolean
  flatTicks: number
  cups: number
  loss: number
}

export const clues: Record<LevelId, string> = {
  clinic: '笼门开了，谁来按铃？',
  roof: '两面镜子，能照出第三只猫吗？',
  market: '谁盯上了烤鱼？',
  suds: '三瓶洗涤剂，一起洗会怎样？',
  parcel: '试试让退货箱倒着走',
  lounge: '扫地机器人好像缺个杯架',
  kitchen: '面粉里能留下谁的爪印？',
  balcony: '花盆里能种出三只袜子吗？',
  garden: '大黄狗最爱追什么？',
  store: '尾巴上的条码值多少钱？',
}

export const achievements = [
  { name: '监控死角', icon: 'blind', clue: '躲开花园里的目光', detail: '花园通关，全程没被狗发现', earned: (a: Archive) => a.unseen },
  { name: '我只是路过', icon: 'passing', clue: '空着爪子去吃罐头', detail: '零鱼干、没捣蛋也通关', earned: (a: Archive) => a.passing },
  { name: '职业惯犯', icon: 'paw', clue: '每一关都要留下爪印', detail: '五关都曾捣蛋成功并通关', earned: (a: Archive) => levels.every(({ id }) => a.pranks.includes(id)) },
  { name: '液态生物', icon: 'liquid', clue: '多当一会儿猫饼', detail: '累计变成猫饼 60 秒', earned: (a: Archive) => a.flatTicks >= 60 * physicsFps },
  { name: '反牛顿学', icon: 'mug', clue: '水杯还会再回来的', detail: '累计拍落水杯 30 次', earned: (a: Archive) => a.cups >= 30 },
  { name: '铲屎官破产', icon: 'wallet', clue: '主人的钱包越来越轻', detail: '累计损失达到 10,000 元', earned: (a: Archive) => a.loss >= 10000 },
]

const count = (n: number) => Number.isSafeInteger(n) && n > 0 ? n : 0

function validCard(card: CaseCard, total: number) {
  return card && cats.some(c => c.id === card.cat) &&
    [card.name, card.title, card.stamp, card.mood, card.crimeNote].every(s =>
      typeof s === 'string' && s.length > 0 && s.length <= 128) &&
    [card.pressure, card.loss, card.falls, card.fish].every(n => Number.isSafeInteger(n) && n >= 0) &&
    card.fish <= total && card.stars === 2 + Number(card.fish === total) && count(card.ms) > 0
}

export function readArchive(saved?: Partial<Archive> | null): Archive {
  const archive: Archive = {
    latest: {},
    clinicPaw: saved?.clinicPaw === true,
    roofPaw: saved?.roofPaw === true,
    marketPaw: saved?.marketPaw === true,
    bubblePaw: saved?.bubblePaw === true,
    mint: saved?.mint === true, goldPaw: saved?.goldPaw === true,
    balance: count(saved?.balance ?? 0), cards: {}, fish: [], pranks: [], unseen: saved?.unseen === true, passing: saved?.passing === true,
    flatTicks: count(saved?.flatTicks ?? 0), cups: count(saved?.cups ?? 0), loss: count(saved?.loss ?? 0),
  }
  for (const { id, fish } of adventures) {
    const card = saved?.cards?.[id]
    if (card && validCard(card, fish.length)) archive.cards[id] = card
    if (Array.isArray(saved?.fish) && saved.fish.includes(id)) archive.fish.push(id)
    if (archive.cards[id] || (Array.isArray(saved?.pranks) && saved.pranks.includes(id))) archive.pranks.push(id)
  }
  for (const { id, fish } of actTwo) {
    const bill = saved?.latest?.[id]
    if (bill && typeof bill.prank === 'boolean' && bill.fish <= fish.length &&
      [bill.loss, bill.fish, bill.falls].every(n => Number.isSafeInteger(n) && n >= 0)) {
      archive.latest[id] = { loss: bill.loss, fish: bill.fish, falls: bill.falls, prank: bill.prank }
    }
  }
  return archive
}

export function actTwoBill(archive: Archive) {
  const bills = actTwo.flatMap(({ id }) => archive.latest[id] ?? [])
  const shops = bills.filter(b => b.prank).length
  const rank = ['离家出走的小猫', '屋顶常客', '街坊熟面孔', '全城通缉', '头号嫌疑猫', '城市传说'][shops]
  return {
    shops, rank, stages: bills.length,
    loss: bills.reduce((n, b) => n + b.loss, 0),
    fish: bills.reduce((n, b) => n + b.fish, 0),
    falls: bills.reduce((n, b) => n + b.falls, 0),
  }
}

// Only add unsaved runs to the snapshot, never two copies of the same lifetime totals.
export function combineArchive(base: Archive, delta: Archive): Archive {
  return {
    latest: { ...base.latest, ...delta.latest },
    clinicPaw: base.clinicPaw || delta.clinicPaw,
    roofPaw: base.roofPaw || delta.roofPaw,
    marketPaw: base.marketPaw || delta.marketPaw,
    bubblePaw: base.bubblePaw || delta.bubblePaw,
    mint: base.mint || delta.mint,
    goldPaw: base.goldPaw || delta.goldPaw,
    balance: Math.min(Number.MAX_SAFE_INTEGER, base.balance + delta.balance),
    cards: { ...delta.cards, ...base.cards },
    fish: [...new Set([...base.fish, ...delta.fish])],
    pranks: [...new Set([...base.pranks, ...delta.pranks])],
    passing: base.passing || delta.passing,
    unseen: base.unseen || delta.unseen,
    flatTicks: base.flatTicks + delta.flatTicks,
    cups: base.cups + delta.cups,
    loss: base.loss + delta.loss,
  }
}

export function archiveRun(run: RunState, by: Identity): Archive {
  const entry = readArchive()
  const { level, collectedIds, prankDone, stars, falls } = run
  const { loss, pressure, stamp, mood, crimeNote } = buildCrimeReport(run)
  if (level.id === 'christmas') return entry
  if (actTwo.some(stage => stage.id === level.id)) {
    entry.latest[level.id] = { loss, fish: collectedIds.size, falls, prank: prankDone }
  }
  if (collectedIds.size === level.fish.length) entry.fish.push(level.id)
  if (prankDone) {
    entry.pranks.push(level.id)
    entry.cards[level.id] = {
      ...by, title: level.title, stamp, mood, crimeNote, loss, pressure,
      stars, falls, fish: collectedIds.size, ms: Math.round(run.elapsedMs),
    }
  }
  if (run.prank instanceof Dispatch) {
    entry.mint = run.prank.secret
    entry.goldPaw = !run.prank.scanned
  }
  if (run.prank instanceof Clinic) entry.clinicPaw = !run.prank.spotted
  if (run.prank instanceof Rooftop) entry.roofPaw = run.prank.gold
  if (run.prank instanceof Market) entry.marketPaw = run.prank.gold
  if (run.prank instanceof WashCycle) entry.bubblePaw = run.prank.gold
  entry.unseen = run.prank instanceof DogWatch && !run.prank.spotted
  entry.passing = !collectedIds.size && !prankDone
  entry.flatTicks = run.flatTicks
  entry.cups = run.cups
  entry.balance = collectedIds.size
  entry.loss = loss
  return entry
}
