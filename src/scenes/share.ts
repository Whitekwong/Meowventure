import { book } from '../systems/challengeBook'
import { registerInvite, watchSync } from '../systems/challengeSync'
import { scoreText } from '../systems/challenge'
import { inviteLink, modeTitle, syncEnabled, total, type Ticket } from '../systems/tournament'

function createInvitation(ticket: Ticket, textures: Phaser.Textures.TextureManager) {
  const images = new Map<string, Promise<Blob>>()
  function image(anonymous: boolean) {
    const url = inviteLink(location.href, ticket, anonymous)
    let ready = images.get(url)
    if (!ready) {
      const shown = anonymous ? { ...ticket, by: undefined } : ticket
      ready = import('./poster').then(({ makePoster }) => makePoster(shown, url, textures))
      images.set(url, ready)
      // A failed preview must not prevent a later click from retrying.
      void ready.catch(() => images.delete(url))
    }
    return { url, ready }
  }
  return { ticket, image }
}

type Invitation = ReturnType<typeof createInvitation>

export function bindShare(
  trigger: HTMLElement, parent: HTMLElement, textures: Phaser.Textures.TextureManager, signal: AbortSignal,
) {
  let current: Invitation | undefined
  let timer: number | undefined
  trigger.addEventListener('click', () => {
    window.clearTimeout(timer)
    if (current) openShare(current, trigger, parent)
  }, { signal })
  signal.addEventListener('abort', () => prepare(), { once: true })
  function prepare(ticket?: Ticket) {
    if (current?.ticket === ticket) return
    window.clearTimeout(timer)
    current = ticket && createInvitation(ticket, textures)
    // Let the result paint first and skip records the player quickly pages past.
    if (ticket) timer = window.setTimeout(() => current?.image(!ticket.by), 120)
  }
  return prepare
}

function openShare({ ticket: t, image }: Invitation, trigger: HTMLElement, parent: HTMLElement) {
  const share = document.querySelector<HTMLElement>('#share')!
  const find = (selector: string) => share.querySelector<HTMLElement>(selector)!
  const link = share.querySelector<HTMLInputElement>('#share-link')!
  const anonymous = share.querySelector<HTMLInputElement>('#anonymous')!
  const status = find('#share-status')
  const send = find('#send-link')
  const copy = find('#copy-link')
  const poster = share.querySelector<HTMLImageElement>('#poster-image')!
  const save = share.querySelector<HTMLButtonElement>('#save-poster')!
  const sendPoster = find('#send-poster')
  const note = find('#poster-note')
  let file: File | undefined
  let revision = 0
  const events = new AbortController()
  const options = { signal: events.signal }
  const fallback = '把链接发给好友，收到回邀后打开即可记入战绩'
  book.remember(t)
  registerInvite(t)
  send.hidden = !navigator.share
  find('#share-score').textContent = modeTitle(t.mode) + '　' + scoreText(total(t.scores))
  anonymous.checked = !t.by
  anonymous.disabled = !t.by
  let hint = fallback
  watchSync(text => {
    if (!syncEnabled || t.id.length !== 32 || !text) return
    hint = text === '战绩已同步' ? '7 天内好友应战后，重进游戏自动收取战报' : text
    if (status.textContent === fallback || status.textContent === '正在同步…') status.textContent = hint
  }, events.signal)
  function resetPoster() {
    revision++
    if (poster.src) URL.revokeObjectURL(poster.src)
    poster.removeAttribute('src')
    file = undefined
    save.disabled = sendPoster.hidden = poster.hidden = true
  }
  function update() {
    resetPoster()
    const { url, ready } = image(anonymous.checked)
    link.value = url
    find('#share-by').textContent = anonymous.checked ? '匿名猫猫' : '分享猫名和头像 · ' + t.by?.name
    status.textContent = hint
    note.textContent = '正在绘制海报…'
    const current = revision
    void ready.then(blob => {
      if (current !== revision) return
      poster.src = URL.createObjectURL(blob)
      save.disabled = poster.hidden = false
      note.textContent = '微信长按图片保存或转发'
      if (typeof navigator.share === 'function' && typeof navigator.canShare === 'function' && typeof File === 'function') {
        file = new File([blob], '猫猫大冒险-好友挑战.png', { type: blob.type })
        sendPoster.hidden = !navigator.canShare({ files: [file] })
      }
    }).catch(() => {
      if (current === revision) note.textContent = '海报生成失败，请复制链接'
    })
  }
  update()
  parent.inert = true
  share.hidden = false
  copy.focus()
  anonymous.addEventListener('change', update, options)
  save.addEventListener('click', () => {
    const a = document.createElement('a')
    a.download = '猫猫大冒险-好友挑战.png'
    a.href = poster.src
    a.click()
  }, options)
  sendPoster.addEventListener('click', async () => {
    if (!file) return
    try { await navigator.share({ files: [file] }) }
    catch { if (!events.signal.aborted) status.textContent = '也可以长按海报保存后转发' }
  }, options)
  find('#close-share').addEventListener('click', () => {
    events.abort()
    resetPoster()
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
      if (!events.signal.aborted && !(error instanceof DOMException && error.name === 'AbortError')) status.textContent = hint
    }
  }, options)
}
