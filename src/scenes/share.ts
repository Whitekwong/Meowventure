import { challengeLink, scoreText, type Challenge } from '../systems/challenge'

export function bindShare(result: HTMLElement, signal: AbortSignal, current: () => Challenge) {
  const find = (selector: string) => result.querySelector<HTMLElement>(selector)!
  const share = find('#share-card')
  const score = find('#score-card')
  const link = result.querySelector<HTMLInputElement>('#share-link')!
  const status = find('#share-status')
  const send = find('#send-link')
  const copy = find('#copy-link')
  const open = find('#challenge')
  const options = { signal }
  const fallback = '请选中链接，手动复制给好友'
  send.hidden = !navigator.share

  open.addEventListener('click', () => {
    const challenge = current()
    link.value = challengeLink(location.href, challenge)
    find('#share-score').textContent = challenge.level.chapter + '　' + scoreText(challenge)
    status.textContent = fallback
    result.setAttribute('aria-labelledby', 'share-title')
    score.hidden = true
    share.hidden = false
    copy.focus()
  }, options)
  find('#close-share').addEventListener('click', () => {
    result.setAttribute('aria-labelledby', 'win')
    share.hidden = true
    score.hidden = false
    open.focus()
  }, options)
  link.addEventListener('click', () => link.select(), options)
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(link.value)
      status.textContent = '链接已复制，快发给好友吧！'
    } catch {
      if (signal.aborted || share.hidden) return
      link.focus()
      link.select()
      status.textContent = '请手动复制已选中的链接'
    }
  }, options)
  send.addEventListener('click', async () => {
    try {
      await navigator.share({ title: '猫猫大冒险 · 好友挑战', text: find('#share-score').textContent!, url: link.value })
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) status.textContent = fallback
    }
  }, options)
}
