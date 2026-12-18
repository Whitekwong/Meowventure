// One audio graph for the page. Only create/resume it inside a user gesture.
let context: AudioContext | undefined
let output: GainNode | undefined
let muted = false
export let reduced = matchMedia('(prefers-reduced-motion: reduce)').matches

const notes = {
  start: [392, 523], jump: [330, 494], fish: [784, 1047], punch: [196, 131],
  bark: [196, 147, 196, 131], splash: [392, 262, 165], success: [523, 659, 784], win: [523, 659, 784, 1047],
}

export function unlockSound() {
  if (muted || !window.AudioContext) return
  try {
    if (!context) {
      context = new AudioContext()
      output = context.createGain()
      output.connect(context.destination)
    }
    if (context.state === 'suspended') void context.resume().catch(() => {})
  } catch { /* The game remains playable without audio. */ }
}

export function play(cue: keyof typeof notes) {
  if (!context || !output || muted) return
  const audio = context
  for (const [i, frequency] of notes[cue].entries()) {
    const t = audio.currentTime + i * 0.075
    const tone = audio.createOscillator()
    const volume = audio.createGain()
    tone.type = 'triangle'
    tone.frequency.value = frequency
    volume.gain.setValueAtTime(0, t)
    volume.gain.linearRampToValueAtTime(0.09, t + 0.01)
    volume.gain.exponentialRampToValueAtTime(0.0001, t + 0.19)
    tone.connect(volume).connect(output)
    tone.start(t)
    tone.stop(t + 0.2)
  }
}

export function bindFeedback() {
  const sound = document.querySelectorAll<HTMLButtonElement>('[data-mute]')
  const motion = document.querySelectorAll<HTMLButtonElement>('[data-motion]')
  const sync = () => {
    sound.forEach(b => b.setAttribute('aria-pressed', String(muted)))
    motion.forEach(b => b.setAttribute('aria-pressed', String(reduced)))
  }
  sound.forEach(b => b.onclick = () => {
    muted = !muted
    if (output) output.gain.value = muted ? 0 : 1
    unlockSound()
    play('fish')
    sync()
  })
  motion.forEach(b => b.onclick = () => {
    reduced = !reduced
    sync()
  })
  sync()
}
