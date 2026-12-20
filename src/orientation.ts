import { Core, type Game } from 'phaser'

export function bindOrientation(game: Game) {
  const root = document.documentElement
  const controls = new AbortController()
  const options = { signal: controls.signal }
  const active = { signal: controls.signal, passive: false }
  const restore = document.querySelector<HTMLButtonElement>('#restore')!
  let manual = false
  let lastTap = 0
  const isZoomed = () => (window.visualViewport?.scale ?? 1) > 1.05

  const sync = () => {
    const zoomed = isZoomed()
    root.classList.toggle('zoomed', zoomed)
    if (!zoomed && (window.scrollX || window.scrollY)) window.scrollTo(0, 0)
    // A rotated phone can still have a portrait layout in an embedded browser.
    // Prefer the real viewport as soon as it catches up to avoid rotating twice.
    const wide = window.innerWidth > window.innerHeight
    const type = screen.orientation?.type
    const sideways = type ? type.startsWith('landscape') : Math.abs(window.orientation) === 90
    const detected = navigator.maxTouchPoints > 0 && sideways
    if (wide || detected) manual = false
    restore.hidden = !manual
    const rotate = manual || detected
    const view = wide ? 'landscape' : rotate ? 'rotated' : 'portrait'

    const reverse = type ? type === 'landscape-secondary' : window.orientation === -90
    root.classList.toggle('reverse', view === 'rotated' && reverse)
    if (root.dataset.view === view) return
    root.dataset.view = view
    if (view === 'portrait') game.events.emit('portrait')
  }

  document.querySelector('#rotate')!.addEventListener('click', () => {
    manual = true
    sync()
  }, options)
  restore.addEventListener('click', () => {
    manual = false
    sync()
  }, options)
  window.addEventListener('resize', sync, options)
  window.addEventListener('orientationchange', sync, options)
  window.addEventListener('pageshow', sync, options)
  screen.orientation?.addEventListener('change', sync, options)
  window.visualViewport?.addEventListener('resize', sync, options)
  window.visualViewport?.addEventListener('scroll', sync, options)
  document.addEventListener('focusout', sync, options)
  document.addEventListener('gesturestart', event => {
    if (!isZoomed()) event.preventDefault()
  }, active)
  document.addEventListener('gesturechange', event => {
    const scale = 'scale' in event ? Number(event.scale) : 1
    if (!isZoomed() || scale >= 1) event.preventDefault()
  }, active)
  document.addEventListener('gestureend', event => {
    if (!isZoomed()) event.preventDefault()
  }, active)
  document.addEventListener('touchstart', event => {
    if (event.touches.length > 1 && !isZoomed()) event.preventDefault()
  }, active)
  document.addEventListener('touchmove', event => {
    if (event.touches.length > 1) {
      if (!isZoomed()) event.preventDefault()
      return
    }
    if (!isZoomed() && !(event.target instanceof HTMLInputElement &&
      (event.target.id === 'cat-name' || event.target.type === 'range'))) {
      event.preventDefault()
    }
  }, active)
  document.addEventListener('touchend', event => {
    if (event.touches.length > 0 || (event.target instanceof Element && event.target.closest('button, input, label'))) {
      lastTap = 0
      return
    }
    if (event.timeStamp - lastTap < 350 && !isZoomed()) event.preventDefault()
    lastTap = event.timeStamp
  }, active)
  sync()
  game.events.once(Core.Events.DESTROY, () => controls.abort())
}
