import { capture } from '../systems/snapshots'

export function bindCamera(room: HTMLElement, canvas: HTMLCanvasElement, title: string, signal: AbortSignal) {
  const get = (id: string) => room.querySelector<HTMLElement>('#' + id)!
  const camera = get('capture')
  const notice = get('capture-status')
  const mode = get('photo-mode')
  const tools = get('capture-tools')
  const pause = get('pause')
  const options = { signal }
  let timeout = 0

  function notify(message: string) {
    if (signal.aborted || !get('result').hidden || !get('ending').hidden) return
    window.clearTimeout(timeout)
    notice.textContent = message
    notice.hidden = false
    timeout = window.setTimeout(() => { notice.hidden = true }, 2500)
  }
  function snap() {
    if (room.inert || room.hidden || !get('result').hidden || !get('ending').hidden ||
        document.hidden || document.documentElement.dataset.view === 'portrait') return
    const pending = capture(canvas, title)
    notify('正在保存…')
    pending.then(saved => notify(saved ? '已存入写真馆 · 我的抓拍' : '仅本页有效，请到「我的抓拍」下载'),
      () => notify('抓拍失败，请重试'))
  }

  function toggle() {
    tools.hidden = !tools.hidden
    notice.hidden = true
    get('capture-screen').focus()
  }
  function exit() {
    mode.hidden = true
    pause.inert = tools.hidden = false
    notice.hidden = true
    get('open-camera').focus()
  }
  camera.addEventListener('click', snap, options)
  // A held movement finger suppresses the synthetic click for a second touch.
  camera.addEventListener('touchstart', event => {
    event.preventDefault()
    snap()
  }, { signal, passive: false })
  get('open-camera').addEventListener('click', () => {
    notice.hidden = true
    pause.inert = true
    mode.hidden = false
    get('capture-screen').focus()
  }, options)
  get('capture-screen').addEventListener('click', toggle, options)
  get('hide-camera').addEventListener('click', toggle, options)
  get('close-camera').addEventListener('click', exit, options)
  get('keep-frame').addEventListener('click', snap, options)
  get('download-frame').addEventListener('click', () => {
    const link = document.createElement('a')
    link.href = canvas.toDataURL()
    link.download = title + '-' + Date.now() + '.png'
    link.click()
  }, options)
  window.addEventListener('keydown', event => {
    if (event.altKey || event.metaKey || event.ctrlKey || event.repeat) return
    if (event.code === 'KeyP') {
      event.preventDefault()
      snap()
    } else if (event.key === 'Escape' && !mode.hidden) {
      if (tools.hidden) toggle()
      else exit()
    }
  }, options)
  signal.addEventListener('abort', () => {
    window.clearTimeout(timeout)
    mode.hidden = notice.hidden = true
    pause.inert = tools.hidden = false
  })
}
