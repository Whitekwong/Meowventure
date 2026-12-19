import { musicMix, type TrackId } from '../config/music'
import { MusicPlayer } from './music'

// One audio graph for the page. Only create/resume it inside a user gesture.
let context: AudioContext | undefined
let output: GainNode | undefined
let synthFilter: BiquadFilterNode | undefined
let synthBus: GainNode | undefined
let sampleBus: GainNode | undefined
let muted = false
let lifecycleBound = false
const music = new MusicPlayer()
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
      context.addEventListener('statechange', () => music.sync())
      output = context.createGain()
      output.connect(context.destination)

      synthFilter = context.createBiquadFilter()
      synthFilter.type = 'lowpass'
      synthFilter.frequency.value = musicMix.lowpassHz
      synthFilter.Q.value = musicMix.lowpassQ
      synthFilter.connect(output)

      synthBus = context.createGain()
      synthBus.gain.value = musicMix.masterGain
      synthBus.connect(synthFilter)

      sampleBus = context.createGain()
      sampleBus.gain.value = musicMix.sampleGain
      sampleBus.connect(output)

      music.attach(context, synthBus, sampleBus)
    }
    if (context.state !== 'running') {
      void context.resume().then(() => music.sync()).catch(() => {})
    } else {
      music.sync()
    }
  } catch { /* The game remains playable without audio. */ }
}

export function setMusic(track: TrackId | null, options?: { delaySec?: number }) {
  music.setTrack(track, options)
}

export function pauseMusic() {
  music.setPaused(true)
}

export function resumeMusic() {
  music.setPaused(false)
}

export function setMusicDucked(ducked: boolean) {
  music.setDucked(ducked)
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
    music.setMuted(muted)
    if (!muted) {
      unlockSound()
      play('fish')
    }
    sync()
  })
  motion.forEach(b => b.onclick = () => {
    reduced = !reduced
    sync()
  })
  if (!lifecycleBound) {
    lifecycleBound = true
    // A browser may suspend audio again after the page returns from the background.
    const resumeOnGesture = (event: Event) => {
      if (context?.state === 'running' || document.hidden) return
      if (event.target instanceof Element && event.target.closest('[data-mute]')) return
      unlockSound()
    }
    document.addEventListener('click', resumeOnGesture, true)
    document.addEventListener('keydown', resumeOnGesture, true)
    document.addEventListener('visibilitychange', () => music.setHidden(document.hidden))
    window.addEventListener('pagehide', () => music.setHidden(true))
    window.addEventListener('pageshow', () => music.setHidden(document.hidden))
  }
  sync()
}
