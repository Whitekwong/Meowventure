import { Core, type Game } from 'phaser'

export function bindOrientation(game: Game) {
  const root = document.documentElement
  const controls = new AbortController()
  const options = { signal: controls.signal }
  const restore = document.querySelector<HTMLButtonElement>('#restore')!
  let manual = false

  const sync = () => {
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
  sync()
  game.events.once(Core.Events.DESTROY, () => controls.abort())
}
