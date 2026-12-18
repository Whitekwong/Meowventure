import { Movement, type Action } from './movement'

const keys = new Map<string, Action>([
  ['ArrowLeft', 'left'], ['KeyA', 'left'],
  ['ArrowRight', 'right'], ['KeyD', 'right'],
  ['Space', 'jump'], ['KeyJ', 'punch'], ['KeyK', 'flatten'],
])

export function bindControls(room: HTMLElement, signal: AbortSignal) {
  const input = new Movement()
  const options = { signal }
  const pad = room.querySelector<HTMLElement>('#pad')!
  const buttons = pad.querySelectorAll('button')
  const refresh = () => {
    for (const button of buttons) {
      button.classList.toggle('pressed', input.active(button.dataset.action as Action))
    }
  }
  const release = (source: string | number) => {
    input.release(source)
    refresh()
  }

  window.addEventListener('keydown', event => {
    const action = keys.get(event.code)
    if (!action || pad.inert || event.altKey || event.ctrlKey || event.metaKey) return
    event.preventDefault()
    if (event.repeat) return
    input.press(event.code, action)
    refresh()
  }, options)
  window.addEventListener('keyup', event => {
    if (keys.has(event.code)) release(event.code)
  }, options)

  const active = { signal, passive: false }
  const blockTouch = (event: TouchEvent) => {
    if (document.documentElement.classList.contains('zoomed') &&
      (event.touches.length > 1 || event.changedTouches.length > 1)) return
    event.preventDefault()
  }
  pad.addEventListener('touchstart', blockTouch, active)
  pad.addEventListener('touchmove', blockTouch, active)
  pad.addEventListener('touchend', blockTouch, active)

  for (const button of buttons) {
    button.addEventListener('pointerdown', event => {
      if (event.button !== 0 || pad.inert) return
      event.preventDefault()
      button.setPointerCapture(event.pointerId)
      input.press(event.pointerId, button.dataset.action as Action)
      refresh()
    }, options)
    button.addEventListener('pointerup', event => release(event.pointerId), options)
    button.addEventListener('pointercancel', event => release(event.pointerId), options)
    button.addEventListener('lostpointercapture', event => release(event.pointerId), options)
    button.addEventListener('contextmenu', event => event.preventDefault(), options)
  }

  return {
    input,
    reset(paused = false) {
      pad.inert = paused
      input.clear()
      refresh()
    },
  }
}
