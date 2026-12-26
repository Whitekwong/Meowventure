import { bindArchive, replayHint } from './archive'
import { actTwo, levels } from '../levels'
import type { AdventureLevel } from '../levels/lounge'
import { career } from '../systems/career'
import { clock } from '../systems/run'
import type { Identity } from '../systems/tournament'
import { showCat } from './standings'

export function bindCareer(home: HTMLElement, identity: () => Identity, enter: (id: AdventureLevel['id']) => void) {
  const panel = document.querySelector<HTMLElement>('#career')!
  const get = (selector: string) => panel.querySelector<HTMLElement>(selector)!
  const open = home.querySelector<HTMLButtonElement>('#open-career')!
  const back = get('#close-career')
  const list = get('#case-list')
  const template = panel.querySelector<HTMLTemplateElement>('#case-row')!

  const toggle = get('#switch-act')
  let second = false
  const archive = bindArchive(panel, enter)
  function render() {
    const progress = career()
    const stages = second ? actTwo : levels
    archive.render(progress, stages)
    toggle.textContent = second ? '第一幕 · 吃罐头' : '第二幕 · 猫猫出逃'
    list.classList.toggle('act-two', second)
    const { records, stars, completed, persistent, unlocked } = progress
    const max = levels.length * 3
    showCat(get('#career-cat'), identity())
    get('#career-rank').textContent = stars === max ? '满星大盗' : completed === levels.length ? '罐头大亨' :
      completed >= 3 ? '捣蛋惯犯' : completed ? '初露猫爪' : '清白之身'
    get('#career-totals').textContent = `通关 ${completed}/${levels.length}　星星 ${stars}/${max}`
    get('#career-note').textContent = persistent
      ? `鱼干 ${progress.archive.balance} · 纪念品 ${progress.souvenirs.length}/6`
      : `鱼干 ${progress.archive.balance} · 仅本页有效`
    if (second) {
      get('#career-rank').textContent = progress.archive.roofPaw ? '金爪 · 雨夜无伤' : progress.archive.marketPaw ? '金爪 · 一次逃脱' :
        progress.archive.clinicPaw ? '金爪 · 无声潜行' : progress.archive.bubblePaw ? '金爪 · 连踩五泡' : progress.archive.goldPaw ? '金爪 · 无痕' : '猫猫出逃记'
      const scores = actTwo.flatMap(({ id }) => records[id]?.bestStars ?? [])
      get('#career-totals').textContent = `通关 ${scores.length}/${actTwo.length}　星星 ${scores.reduce((a, b) => a + b, 0)}/${actTwo.length * 3}`
    }
    list.replaceChildren(...stages.map(({ id, chapter }, index) => {
      const row = template.content.querySelector('button')!.cloneNode(true) as HTMLButtonElement
      const best = records[id]
      row.disabled = !unlocked(id)
      const action = row.disabled ? `先过第${second ? index + 5 : index}关` : best ? '重玩' : '出发'
      row.querySelector('.case-number')!.textContent = String(second ? index + 6 : index + 1).padStart(2, '0')
      row.querySelector('.case-name span')!.textContent = chapter.split(' · ')[1]!
      if (progress.archive.fish.includes(id) && !progress.archive.pranks.includes(id)) {
        const tag = document.createElement('em')
        tag.textContent = '鱼干齐'
        row.querySelector('.case-name span')!.append(tag)
      }
      const hint = row.disabled ? '' : replayHint(progress, id)
      row.querySelector('.case-name small')!.textContent = hint
      row.querySelector('.case-action')!.textContent = action
      const ms = best?.bestTimeMs
      const time = ms ? `最快 ${clock(ms)}.${String(ms % 1000).padStart(3, '0')}` : '尚未通关'
      row.querySelector('.case-time')!.textContent = time
      row.querySelectorAll('svg').forEach((star, i) => star.classList.toggle('earned', i < (best?.bestStars ?? 0)))
      row.setAttribute('aria-label', `${chapter}，${best?.bestStars ?? 0} 星，${time}，${action} ${row.querySelector('em')?.textContent ?? ''} ${hint}`)
      row.onclick = () => enter(id)
      return row
    }))
    if (second) {
      const story = document.createElement('article')
      story.className = 'dispatch-note'
      const secret = document.createElement('p')
      secret.textContent = (progress.archive.mint ? '✓ 猫薄荷仓已发现' : '秘密仓 · 箱底绿叶') +
        (progress.archive.goldPaw ? '　✓ 无痕' : '　金爪 · 躲过扫描') +
        (progress.archive.bubblePaw ? '　✓ 连踩五泡' : '　金爪 · 连踩五泡') +
        (progress.archive.clinicPaw ? '　✓ 无声潜行' : '　金爪 · 躲过护士') +
        (progress.archive.marketPaw ? '　✓ 一次逃脱' : '　金爪 · 一次逃脱') +
        (progress.archive.roofPaw ? '　✓ 雨夜无伤' : '　金爪 · 雨夜无伤')
      story.append(secret)
      list.append(story)
    }
  }

  function close() {
    panel.hidden = true
    home.inert = false
    list.replaceChildren()
    archive.reset()
    open.focus()
  }
  toggle.onclick = () => {
    second = !second
    render()
  }
  open.onclick = () => {
    second = false
    render()
    home.inert = true
    panel.hidden = false
    back.focus()
  }
  back.onclick = close
  panel.onkeydown = event => {
    if (event.key === 'Escape') {
      if (list.hidden) archive.back()
      else close()
    }
  }
  return () => {
    if (!panel.hidden) close()
    archive.destroy()
    toggle.onclick = open.onclick = back.onclick = panel.onkeydown = null
  }
}
