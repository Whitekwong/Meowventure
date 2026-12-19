import { cats } from '../config/cats'
import { compare, scoreText } from '../systems/challenge'
import { route, total, type Identity, type Mode, type Stage, type Ticket } from '../systems/tournament'

export function showCat(node: HTMLElement, by?: Identity) {
  node.textContent = by?.name ?? '神秘猫猫'
  const cat = cats.find(c => c.id === by?.cat)
  if (!cat) return
  const portrait = document.createElement('span')
  portrait.className = 'portrait'
  portrait.style.setProperty('--cat-count', String(cats.length))
  portrait.style.backgroundPositionY = `${100 * cat.row / (cats.length - 1)}%`
  node.prepend(portrait)
}

function outcome(a: Stage, b: Stage) {
  const diff = compare(a, b)
  return diff > 0 ? '胜' : diff < 0 ? '负' : '平'
}

export function standings(container: HTMLElement, mode: Mode, scores: Stage[], friend?: Ticket) {
  const table = document.createElement('table')
  const levels = route(mode)
  const row = (cells: string[]) => {
    const tr = table.insertRow()
    for (const cell of cells) tr.insertCell().textContent = cell
  }
  row(friend ? ['关卡', '我', '好友', '胜负'] : ['关卡', '本局成绩', '失误'])
  scores.forEach((score, i) => {
    const title = levels[i]!.chapter.split(' · ')[1]!
    const other = friend?.scores[i]
    row(other ? [title, scoreText(score), scoreText(other), outcome(score, other)] :
      [title, scoreText(score), String(score.falls)])
  })
  const mine = total(scores)
  const target = friend && total(friend.scores.slice(0, scores.length))
  if (mode === 'all') {
    const label = scores.length === levels.length ? '总成绩' : '暂计'
    row(target ? [label, scoreText(mine), scoreText(target), outcome(mine, target)] :
      [label, scoreText(mine), String(mine.falls)])
  }
  container.replaceChildren(table)
  if (target && friend?.id !== 'legacy') {
    const note = document.createElement('small')
    note.textContent = `失误次数　我 ${mine.falls}　好友 ${target.falls}`
    container.append(note)
  }
}
