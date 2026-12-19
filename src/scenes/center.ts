import { levels } from '../levels'
import { book } from '../systems/challengeBook'
import { compare, scoreText } from '../systems/challenge'
import { modeTitle, total, type Mode, type Race, type Ticket } from '../systems/tournament'
import { openShare } from './share'
import { showCat, standings } from './standings'

export function bindCenter(home: HTMLElement, begin: (mode: Mode, target?: Ticket, resume?: Race) => void) {
  const center = document.querySelector<HTMLElement>('#center')!
  const open = home.querySelector<HTMLButtonElement>('#open-center')!
  const get = (selector: string) => center.querySelector<HTMLElement>(selector)!
  const select = center.querySelector<HTMLSelectElement>('#single-level')!
  const resume = get('#continue-cup')
  const newer = center.querySelector<HTMLButtonElement>('#newer')!
  const older = center.querySelector<HTMLButtonElement>('#older')!
  const events = new AbortController()
  const options = { signal: events.signal }
  let page = 0
  select.replaceChildren(...levels.map(level => new Option(level.chapter, level.id)))

  function render() {
    const history = get('#history')
    const count = book.history.length
    get('#stats').textContent = `${count} 场 · ${book.wins} 胜 · 胜率 ${count ? Math.round(100 * book.wins / count) : 0}%`
    get('#storage-note').textContent = book.persistent ? '本机最近 50 场对战 · 收到回邀后在本浏览器打开' : '存储不可用，进度仅在本页保留'
    get('#history-actions').hidden = !count
    const match = book.history[page]
    if (!match) {
      history.textContent = '还没有对战记录。跑完一场，给好友发战书吧！'
      return
    }
    newer.disabled = page === 0
    older.disabled = page === count - 1
    const { mine, friend, date } = match
    const head = document.createElement('div')
    head.className = 'match-head'
    const name = document.createElement('bdi')
    showCat(name, friend.by)
    head.append(name, `${modeTitle(mine.mode)} · ${new Date(date).toLocaleString('zh-CN', { dateStyle: 'short', timeStyle: 'short' })} · ${page + 1}/${count}`)
    standings(history, mine.mode, mine.scores, friend)
    history.prepend(head)
    get('#rematch').textContent = compare(total(mine.scores), total(friend.scores)) < 0 ? '复仇' : '再战'
  }

  open.addEventListener('click', () => {
    page = 0
    home.inert = true
    center.hidden = false
    resume.hidden = !book.resume
    if (book.resume) {
      const { done, spent } = book.resume
      const score = total(done)
      resume.textContent = `继续第 ${done.length + 1} 关 · ${scoreText({ ...score, ms: score.ms + spent })}`
    }
    render()
    get('#close-center').focus()
  }, options)
  get('#close-center').addEventListener('click', () => {
    center.hidden = true
    home.inert = false
    open.focus()
  }, options)
  get('#cup').addEventListener('click', () => begin('all'), options)
  get('#single').addEventListener('click', () => begin(levels[select.selectedIndex]!.id), options)
  resume.addEventListener('click', () => begin('all', book.resume?.target, book.resume), options)
  newer.addEventListener('click', () => { page--; render() }, options)
  older.addEventListener('click', () => { page++; render() }, options)
  get('#rematch').addEventListener('click', () => {
    const { friend } = book.history[page]!
    begin(friend.mode, friend)
  }, options)
  get('#reshare').addEventListener('click', () => openShare(book.history[page]!.mine, get('#reshare'), center), options)
  return () => {
    events.abort()
    center.hidden = true
    home.inert = false
  }
}
