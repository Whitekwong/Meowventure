import { effectPeaks, musicMix, type TrackId } from '../config/music'
import { MusicPlayer } from './music'
import { bindVolume, loadVolume } from './volume'

// One audio graph for the page. Only create/resume it inside a user gesture.
let context: AudioContext | undefined
let output: GainNode | undefined
let musicOutput: GainNode | undefined
let effectsOutput: GainNode | undefined
const levels = loadVolume()
let muted = false
let lifecycleBound = false
const music = new MusicPlayer()
export let reduced = matchMedia('(prefers-reduced-motion: reduce)').matches

const notes = {
  bell: [1047, 1568], start: [392, 523], jump: [330, 494], fish: [784, 1047], punch: [196, 131],
  bark: [196, 147, 196, 131], splash: [392, 262, 165], success: [523, 659, 784], win: [523, 659, 784, 1047],
}

function silent() {
  return muted || (!levels.music && !levels.effects)
}

function applyLevels() {
  music.setMuted(muted || !levels.music)
  if (!context || !musicOutput || !effectsOutput) return
  const now = context.currentTime
  musicOutput.gain.setTargetAtTime(levels.music / musicMix.defaultPercent, now, 0.01)
  effectsOutput.gain.setTargetAtTime(levels.effects / musicMix.defaultPercent, now, 0.01)
  if (silent()) setPlaybackSession(false)
}

// On iOS the default Web Audio session may follow the ring/silent switch.
function setPlaybackSession(active: boolean) {
  try {
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession
    const type = active ? 'playback' : 'auto'
    if (session && session.type !== type) session.type = type
  } catch { /* Embedded browsers may expose a read-only session. */ }
}

export function unlockSound() {
  const AudioContextClass = window.AudioContext ??
    (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (silent() || !AudioContextClass || document.hidden) return
  setPlaybackSession(true)
  try {
    if (!context) {
      context = new AudioContextClass()
      context.addEventListener('statechange', () => music.sync())
      output = context.createGain()
      output.connect(context.destination)

      musicOutput = context.createGain()
      musicOutput.gain.value = levels.music / musicMix.defaultPercent
      musicOutput.connect(output)
      effectsOutput = context.createGain()
      effectsOutput.gain.value = levels.effects / musicMix.defaultPercent
      effectsOutput.connect(output)

      const synthFilter = context.createBiquadFilter()
      synthFilter.type = 'lowpass'
      synthFilter.frequency.value = musicMix.lowpassHz
      synthFilter.Q.value = musicMix.lowpassQ
      synthFilter.connect(musicOutput)

      const synthBus = context.createGain()
      synthBus.gain.value = musicMix.masterGain
      synthBus.connect(synthFilter)

      const sampleBus = context.createGain()
      sampleBus.gain.value = musicMix.sampleGain
      sampleBus.connect(musicOutput)

      music.attach(context, synthBus, sampleBus)
    }
    if (context.state !== 'running') {
      void context.resume().then(() => music.sync()).catch(() => {})
    } else {
      music.sync()
    }
  } catch {
    setPlaybackSession(false)
  }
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
  if (!context || !effectsOutput || muted || !levels.effects) return
  if (cue === 'splash' || cue === 'bark') music.duckForCue()
  const audio = context
  for (const [i, frequency] of notes[cue].entries()) {
    const t = audio.currentTime + i * 0.075
    const tone = audio.createOscillator()
    const volume = audio.createGain()
    tone.type = 'triangle'
    tone.frequency.value = frequency
    volume.gain.setValueAtTime(0, t)
    volume.gain.linearRampToValueAtTime(effectPeaks[cue], t + 0.01)
    volume.gain.exponentialRampToValueAtTime(0.0001, t + 0.19)
    tone.connect(volume).connect(effectsOutput)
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
    applyLevels()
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
    applyLevels()
    bindVolume(levels, () => {
      applyLevels()
      if (!silent() && (!context || context.state !== 'running')) unlockSound()
      else if (!silent()) setPlaybackSession(true)
    }, () => play('fish'))
    // A browser may suspend audio again after the page returns from the background.
    const resumeOnGesture = (event: Event) => {
      if (context?.state === 'running' || document.hidden) return
      if (event.target instanceof Element && event.target.closest('[data-mute]')) return
      unlockSound()
    }
    // The touch pad cancels default touch events, so a click may never follow.
    document.addEventListener('touchend', resumeOnGesture, { capture: true, passive: true })
    document.addEventListener('click', resumeOnGesture, true)
    document.addEventListener('keydown', resumeOnGesture, true)
    const setHidden = (hidden: boolean) => {
      if (context && !silent()) setPlaybackSession(!hidden)
      music.setHidden(hidden)
    }
    document.addEventListener('visibilitychange', () => setHidden(document.hidden))
    window.addEventListener('pagehide', () => setHidden(true))
    window.addEventListener('pageshow', () => setHidden(document.hidden))
  }
  sync()
}
