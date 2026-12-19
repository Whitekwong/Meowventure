import { book } from '../systems/challengeBook'
import { scoreText } from '../systems/challenge'
import { inviteLink, modeTitle, total, type Ticket } from '../systems/tournament'

export function openShare(t: Ticket, trigger: HTMLElement, parent: HTMLElement) {
  const share = document.querySelector<HTMLElement>('#share')!
  const find = (selector: string) => share.querySelector<HTMLElement>(selector)!
  const link = share.querySelector<HTMLInputElement>('#share-link')!
  const anonymous = share.querySelector<HTMLInputElement>('#anonymous')!
  const status = find('#share-status')
  const send = find('#send-link')
  const copy = find('#copy-link')
  const events = new AbortController()
  const options = { signal: events.signal }
  const fallback = '把链接发给好友，收到回邀后打开即可记入战绩'
  book.remember(t)
  send.hidden = !navigator.share
  find('#share-score').textContent = modeTitle(t.mode) + '　' + scoreText(total(t.scores))
  anonymous.checked = !t.by
  function update() {
    link.value = inviteLink(location.href, t, anonymous.checked)
    find('#share-by').textContent = anonymous.checked ? '匿名猫猫' : '分享猫名和头像 · ' + t.by?.name
    status.textContent = fallback
  }
  update()
  parent.inert = true
  share.hidden = false
  copy.focus()
  anonymous.addEventListener('change', update, options)
  find('#close-share').addEventListener('click', () => {
    events.abort()
    share.hidden = true
    parent.inert = false
    trigger.focus()
  }, options)
  link.addEventListener('click', () => link.select(), options)
  copy.addEventListener('click', async () => {
    const url = link.value
    try {
      await navigator.clipboard.writeText(url)
      if (!events.signal.aborted && link.value === url) status.textContent = '链接已复制，快发给好友吧！'
    } catch {
      if (events.signal.aborted) return
      link.focus()
      link.select()
      status.textContent = '请手动复制已选中的链接'
    }
  }, options)
  send.addEventListener('click', async () => {
    try {
      await navigator.share({ title: '猫猫大冒险 · 好友挑战', text: find('#share-score').textContent!, url: link.value })
    } catch (error) {
      if (!events.signal.aborted && !(error instanceof DOMException && error.name === 'AbortError')) status.textContent = fallback
    }
  }, options)
}
