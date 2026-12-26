import { adventures } from '../levels'
import type { AdventureLevel } from '../levels/lounge'
import { achievements, clues, type CaseCard } from '../systems/archive'
import type { career } from '../systems/career'
import { clock } from '../systems/run'
import { showCat } from './standings'

type Progress = ReturnType<typeof career>
type LevelId = AdventureLevel['id']

export function replayHint({ records, archive }: Progress, id: LevelId) {
  const fish = archive.fish.includes(id)
  const prank = archive.pranks.includes(id)
  const best = records[id]?.bestStars
  if (best === 3) return archive.cards[id] ? '鱼干、捣蛋全达成' : '三星 · 可补录档案'
  if (fish && prank) return '同一局完成两项可得三星'
  if (prank) return '捣蛋成功 · 再集齐鱼干'
  if (fish) return clues[id]
  return best === 2 ? '二星目标待补录' : clues[id]
}

function label(tag: string, text: string) {
  const node = document.createElement(tag)
  node.textContent = text
  return node
}

export function bindArchive(panel: HTMLElement, enter: (id: LevelId) => void) {
  const get = (selector: string) => panel.querySelector<HTMLElement>(selector)!
  const profile = get('#map-profile')
  const map = get('#case-list')
  const nav = get('#archive-nav')
  const files = get('#file-list')
  const medals = get('#medals')
  const detail = get('#case-detail')
  const open = get('#open-archive')
  const showFiles = get('#show-files')
  const showMedals = get('#show-medals')
  const replay = panel.querySelector<HTMLButtonElement>('#replay-file')!
  const events = new AbortController()
  const options = { signal: events.signal }
  let selected: HTMLButtonElement | undefined

  function view(page: HTMLElement, focus?: HTMLElement) {
    for (const section of [map, files, medals, detail]) section.hidden = section !== page
    profile.hidden = map.hidden
    nav.hidden = !map.hidden
    panel.setAttribute('aria-label', map.hidden ? '犯罪档案馆' : '我的犯罪生涯')
    showFiles.setAttribute('aria-pressed', String(page === files || page === detail))
    showMedals.setAttribute('aria-pressed', String(page === medals))
    focus?.focus()
  }

  function inspect(level: AdventureLevel, card: CaseCard, row: HTMLButtonElement, unlocked: boolean) {
    selected = row
    showCat(get('#culprit'), card)
    get('#file-stamp').textContent = card.stamp
    get('#case-detail h3').textContent = level.chapter + ' · ' + card.title
    get('#file-summary').textContent = `${card.stars} 星　用时 ${clock(card.ms)}　鱼干 ${card.fish}/${level.fish.length}`
    get('#file-stats').replaceChildren(
      label('span', '造成损失　¥ ' + card.loss), label('span', '主人血压　↑ ' + card.pressure),
      label('span', '失误　' + card.falls + ' 次'), label('span', '心情　' + card.mood),
    )
    get('#file-note').textContent = card.crimeNote
    replay.disabled = !unlocked
    replay.onclick = () => enter(level.id)
    view(detail, get('#back-files'))
  }

  function render({ archive, unlocked }: Progress, stages: AdventureLevel[]) {
    view(map)
    const count = stages.filter(stage => archive.cards[stage.id]).length
    showFiles.textContent = `捣蛋档案 ${count}/${stages.length}`
    showMedals.textContent = `隐藏成就 ${achievements.filter(a => a.earned(archive)).length}/${achievements.length}`
    files.replaceChildren(...stages.map((level) => {
      const { id, chapter } = level
      const row = document.createElement('button')
      const card = archive.cards[id]
      const name = label('span', chapter)
      name.append(label('small', card?.title ?? clues[id]))
      if (card) {
        const portrait = document.createElement('bdi')
        showCat(portrait, card)
        row.append(portrait, name, label('strong', '查看档案'))
        row.onclick = () => inspect(level, card, row, unlocked(id))
      } else {
        row.disabled = !unlocked(id)
        const action = row.disabled ? `先过第${adventures.indexOf(level)}关` : archive.pranks.includes(id) ? '去补录' : '去破案'
        row.append(label('i', '?'), name, label('strong', action))
        row.onclick = () => enter(id)
      }
      return row
    }))
    medals.replaceChildren(...achievements.map(({ name, clue, detail, earned, icon }) => {
      const item = document.createElement('div')
      const done = earned(archive)
      item.classList.toggle('earned', done)
      const badge = label('i', done ? '' : '?')
      badge.setAttribute('aria-hidden', 'true')
      if (done) {
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
        const use = document.createElementNS(svg.namespaceURI, 'use')
        use.setAttribute('href', '#' + icon)
        svg.setAttribute('viewBox', '0 0 32 32')
        svg.append(use)
        badge.append(svg)
      }
      item.append(badge, label('strong', done ? name : '未解锁'), label('small', done ? detail : clue))
      return item
    }))
  }

  function back() {
    if (!detail.hidden) view(files, selected)
    else view(map, open)
  }
  open.addEventListener('click', () => view(files, showFiles), options)
  showFiles.addEventListener('click', () => view(files), options)
  showMedals.addEventListener('click', () => view(medals), options)
  get('#back-files').addEventListener('click', back, options)
  get('#to-map').addEventListener('click', () => view(map, open), options)
  return {
    render, back,
    reset() {
      view(map)
      selected = undefined
      replay.onclick = null
      files.replaceChildren()
      medals.replaceChildren()
    },
    destroy() { events.abort() },
  }
}
