const christmasKey = 'meowventure.photo.christmas'
const hudKey = 'meowventure.photo.hud'

function readFlag(key: string) {
  try { return localStorage.getItem(key) === '1' } catch { return false }
}

function writeFlag(key: string, value: boolean) {
  try { localStorage.setItem(key, value ? '1' : '0') } catch { /* Session only. */ }
}

// The hidden room has no ordinary career record.
let christmas = false
export function unlockChristmasPhoto() {
  christmas = true
  writeFlag(christmasKey, true)
}
export function hasChristmasPhoto() {
  return christmas || readFlag(christmasKey)
}

let hud = readFlag(hudKey)
export function keepHud() { return hud }
export function toggleHud() {
  hud = !hud
  writeFlag(hudKey, hud)
}
