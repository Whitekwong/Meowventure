import { musicMix } from '../config/music'

const key = 'meowventure.volume.v1'
const defaults = { music: musicMix.defaultPercent, effects: musicMix.defaultPercent }
type Levels = typeof defaults

export function loadVolume(): Levels {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null')
    const valid = (v: unknown) => typeof v === 'number' && v >= 0 && v <= 100 && v % 5 === 0
    if (valid(saved?.music) && valid(saved?.effects)) return { music: saved.music, effects: saved.effects }
  } catch { /* Private browsing may block storage. */ }
  return { ...defaults }
}

export function bindVolume(levels: Levels, apply: () => void, preview: () => void) {
  const panel = document.querySelector<HTMLElement>('#mixer')!
  const music = panel.querySelector<HTMLInputElement>('#music-volume')!
  const effects = panel.querySelector<HTMLInputElement>('#effects-volume')!
  let opener: HTMLButtonElement | undefined

  const render = () => {
    for (const [input, value] of [[music, levels.music], [effects, levels.effects]] as const) {
      input.valueAsNumber = value
      const label = value ? value + '%' : '关闭'
      input.setAttribute('aria-valuetext', label)
      panel.querySelector<HTMLOutputElement>(`output[for="${input.id}"]`)!.value = label
    }
  }
  const save = () => {
    try { localStorage.setItem(key, JSON.stringify(levels)) } catch { /* Keep session levels. */ }
  }
  panel.oninput = () => {
    levels.music = music.valueAsNumber
    levels.effects = effects.valueAsNumber
    render()
    apply()
  }
  panel.onchange = event => {
    save()
    if (event.target === effects) preview()
  }
  panel.querySelector<HTMLButtonElement>('#reset-volume')!.onclick = () => {
    Object.assign(levels, defaults)
    render()
    apply()
    save()
    preview()
  }
  document.querySelectorAll<HTMLButtonElement>('[data-volume]').forEach(button => {
    button.onclick = () => {
      opener = button
      button.closest('section')!.inert = true
      panel.hidden = false
      render()
      music.focus()
    }
  })
  const close = () => {
    if (!opener) return
    panel.hidden = true
    opener.closest('section')!.inert = false
    opener.focus()
    opener = undefined
  }
  panel.querySelector<HTMLButtonElement>('#close-volume')!.onclick = close
  panel.onclick = event => { if (event.target === panel) close() }
  panel.onkeydown = event => { if (event.key === 'Escape') close() }
}
