import { midiToHz, musicMix, trackFiles, tracks, type InstrumentId, type MusicNote, type MusicTrack, type TrackId } from '../config/music'

interface ActiveVoice {
  osc: OscillatorNode
  gain: GainNode
}

interface ActiveSample {
  source: AudioBufferSourceNode
  gain: GainNode
  trackId: TrackId
  startedAt: number
}

async function defaultLoader(url: string): Promise<ArrayBuffer> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Failed to load audio ${url}: ${response.status}`)
  return response.arrayBuffer()
}

export class MusicPlayer {
  private context?: AudioContext
  private synthBus?: GainNode
  private sampleBus?: GainNode
  private trackId?: TrackId
  private track?: MusicTrack
  private muted = false
  private paused = false
  private hidden = false
  private ducked = false
  private duckTimer?: ReturnType<typeof setTimeout>
  private timer?: ReturnType<typeof setInterval>
  private nextStep = 0
  private nextStepTime = 0
  private readonly activeVoices = new Set<ActiveVoice>()
  private readonly bufferCache = new Map<TrackId, AudioBuffer>()
  private readonly inFlight = new Map<TrackId, Promise<void>>()
  private readonly failedFiles = new Set<TrackId>()
  private activeSample?: ActiveSample
  private sampleTrackId?: TrackId
  private sampleOffsetSec = 0
  private sampleReadyAt = 0

  constructor(
    private readonly files: Partial<Record<TrackId, string>> = trackFiles,
    private readonly loader: (url: string) => Promise<ArrayBuffer> = defaultLoader,
  ) {}

  attach(context: AudioContext, synthBus: GainNode, sampleBus: GainNode = synthBus) {
    this.context = context
    this.synthBus = synthBus
    this.sampleBus = sampleBus
    this.applyDucking()
    this.sync()
  }

  setTrack(id: TrackId | null, options?: { delaySec?: number }) {
    if (!id) {
      this.trackId = undefined
      this.track = undefined
      this.nextStep = 0
      this.sampleTrackId = undefined
      this.sampleOffsetSec = 0
      this.sampleReadyAt = 0
      this.stopPlayback()
      return
    }
    const nextTrack = tracks[id]
    if (this.trackId === id && this.track === nextTrack && !options?.delaySec) {
      this.sync()
      return
    }
    this.stopPlayback(false)
    this.trackId = id
    this.track = nextTrack
    this.nextStep = 0
    this.sampleTrackId = id
    this.sampleOffsetSec = 0
    const delaySec = options?.delaySec ?? 0
    this.sampleReadyAt = delaySec > 0 && this.context ? this.context.currentTime + delaySec : 0
    this.sync(delaySec)
  }

  setMuted(value: boolean) {
    if (this.muted === value) return
    this.muted = value
    if (value) {
      this.stopPlayback(true)
    } else {
      this.sync()
    }
  }

  setPaused(value: boolean) {
    if (this.paused === value) return
    this.paused = value
    if (value) {
      this.stopPlayback(true)
    } else {
      this.sync()
    }
  }

  setHidden(value: boolean) {
    if (this.hidden === value) return
    this.hidden = value
    if (value) {
      this.stopPlayback(true)
    } else {
      this.sync()
    }
  }

  duckForCue() {
    // A result screen owns its own ducking until the next scene.
    if (this.ducked && !this.duckTimer) return
    this.setDucked(true)
    this.duckTimer = setTimeout(() => this.setDucked(false), musicMix.cueDuckMs)
  }

  setDucked(value: boolean) {
    clearTimeout(this.duckTimer)
    this.duckTimer = undefined
    if (this.ducked === value) return
    this.ducked = value
    this.applyDucking()
  }

  sync(delaySec = 0) {
    const context = this.context
    const synthBus = this.synthBus
    const sampleBus = this.sampleBus
    const trackId = this.trackId
    const track = this.track
    if (!context || !synthBus || !sampleBus || !trackId || !track || this.muted || this.paused || this.hidden) {
      this.stopPlayback(true)
      return
    }
    if (context.state !== 'running') {
      this.clearTimer()
      return
    }

    const fileUrl = this.files[trackId]
    if (fileUrl && !this.failedFiles.has(trackId)) {
      this.clearTimer()
      this.stopVoices()
      const cached = this.bufferCache.get(trackId)
      if (cached) {
        if (!this.activeSample || this.activeSample.trackId !== trackId) {
          this.startSample(trackId, cached, delaySec)
        }
      } else {
        this.loadSample(trackId, fileUrl)
      }
      return
    }

    this.stopSample(true)
    if (this.timer) return
    this.nextStepTime = context.currentTime + Math.max(0.03, delaySec)
    this.tick()
    this.timer = setInterval(() => this.tick(), musicMix.lookaheadMs)
  }

  dispose() {
    this.setDucked(false)
    this.stopPlayback(false)
    this.trackId = undefined
    this.track = undefined
    this.sampleTrackId = undefined
    this.sampleOffsetSec = 0
    this.sampleReadyAt = 0
  }

  private applyDucking() {
    const context = this.context
    if (!context) return
    const now = context.currentTime
    const synthTarget = this.ducked ? musicMix.duckedGain : musicMix.masterGain
    const sampleTarget = this.ducked ? musicMix.sampleDuckedGain : musicMix.sampleGain
    if (this.synthBus) {
      this.synthBus.gain.cancelScheduledValues(now)
      this.synthBus.gain.setTargetAtTime(synthTarget, now, musicMix.fadeSec / 2)
    }
    if (this.sampleBus && this.sampleBus !== this.synthBus) {
      this.sampleBus.gain.cancelScheduledValues(now)
      this.sampleBus.gain.setTargetAtTime(sampleTarget, now, musicMix.fadeSec / 2)
    }
  }

  private clearTimer() {
    if (this.timer) {
      clearInterval(this.timer)
      this.timer = undefined
    }
  }

  private stopPlayback(preserveOffset = false) {
    this.clearTimer()
    this.stopVoices()
    this.stopSample(preserveOffset)
  }

  private stopVoices() {
    const context = this.context
    const now = context?.currentTime ?? 0
    for (const voice of [...this.activeVoices]) {
      this.activeVoices.delete(voice)
      try {
        voice.gain.gain.cancelScheduledValues(now)
        voice.gain.gain.setValueAtTime(Math.max(0.0001, voice.gain.gain.value), now)
        voice.gain.gain.exponentialRampToValueAtTime(0.0001, now + musicMix.stopFadeSec)
        voice.osc.stop(now + musicMix.stopFadeSec + 0.01)
      } catch {
        try {
          voice.osc.stop()
        } catch { /* ignore already stopped oscillators */ }
      }
    }
  }

  private stopSample(preserveOffset: boolean) {
    const sample = this.activeSample
    if (!sample) return
    this.activeSample = undefined
    const context = this.context
    const now = context?.currentTime ?? 0
    if (preserveOffset && this.sampleTrackId === sample.trackId) {
      const buffer = this.bufferCache.get(sample.trackId)
      const elapsed = Math.max(0, now - sample.startedAt)
      if (buffer && buffer.duration > 0) {
        this.sampleOffsetSec = (this.sampleOffsetSec + elapsed) % buffer.duration
      }
    } else if (!preserveOffset) {
      this.sampleOffsetSec = 0
    }
    try {
      sample.gain.gain.cancelScheduledValues(now)
      sample.gain.gain.setValueAtTime(Math.max(0.0001, sample.gain.gain.value), now)
      sample.gain.gain.exponentialRampToValueAtTime(0.0001, now + musicMix.stopFadeSec)
      sample.source.stop(now + musicMix.stopFadeSec + 0.01)
    } catch {
      try {
        sample.source.stop()
      } catch { /* ignore already stopped source */ }
    }
  }

  private loadSample(trackId: TrackId, url: string) {
    if (this.inFlight.has(trackId) || !this.context) return
    const task = (async () => {
      try {
        const raw = await this.loader(url)
        const context = this.context
        if (!context) return
        const decoded = await context.decodeAudioData(raw)
        this.bufferCache.set(trackId, decoded)
      } catch {
        this.failedFiles.add(trackId)
      } finally {
        this.inFlight.delete(trackId)
        if (this.trackId === trackId) {
          this.sync()
        }
      }
    })()
    this.inFlight.set(trackId, task)
  }

  private startSample(trackId: TrackId, buffer: AudioBuffer, delaySec: number) {
    const context = this.context
    const bus = this.sampleBus
    if (!context || !bus) return
    this.stopSample(true)
    const waitSec = Math.max(0.02, delaySec, this.sampleReadyAt - context.currentTime)
    this.sampleReadyAt = 0
    const startAt = context.currentTime + waitSec
    const offset = buffer.duration > 0 && this.sampleTrackId === trackId
      ? this.sampleOffsetSec % buffer.duration
      : 0
    this.sampleTrackId = trackId
    const source = context.createBufferSource()
    source.buffer = buffer
    source.loop = true
    const gain = context.createGain()
    gain.gain.setValueAtTime(0.0001, startAt)
    gain.gain.linearRampToValueAtTime(1, startAt + musicMix.fadeSec)
    source.connect(gain).connect(bus)
    const entry: ActiveSample = { source, gain, trackId, startedAt: startAt }
    this.activeSample = entry
    source.onended = () => {
      if (this.activeSample === entry) {
        this.activeSample = undefined
      }
      source.disconnect()
      gain.disconnect()
    }
    source.start(startAt, offset)
  }

  private tick() {
    const context = this.context
    const bus = this.synthBus
    const track = this.track
    if (!context || !bus || !track || this.muted || this.paused || this.hidden) return
    if (context.state !== 'running') return

    const now = context.currentTime
    if (this.nextStepTime < now - 0.2) {
      this.nextStepTime = now + 0.04
    }

    const stepSec = 60 / track.bpm / track.stepsPerBeat
    const swing = track.swing ?? 0

    while (this.nextStepTime < now + musicMix.scheduleAheadSec) {
      const step = this.nextStep
      const swingOffset = step % 2 === 1 ? stepSec * swing : 0
      const when = this.nextStepTime + swingOffset

      for (const voice of track.voices) {
        for (const note of voice.notes) {
          if (note.step === step) {
            this.scheduleNote(context, bus, voice.instrument, voice.gain, note, when, stepSec)
          }
        }
      }

      this.nextStep = (step + 1) % track.lengthSteps
      this.nextStepTime += stepSec
    }
  }

  private scheduleNote(
    context: AudioContext,
    bus: GainNode,
    instrument: InstrumentId,
    voiceGain: number,
    note: MusicNote,
    when: number,
    stepSec: number,
  ) {
    const pitches = typeof note.pitch === 'number' ? [note.pitch] : note.pitch
    const dur = Math.max(0.03, note.duration * stepSec)
    const velocity = note.velocity ?? 1
    const chordScale = pitches.length > 1 ? 1 / Math.sqrt(pitches.length) : 1
    const peak = Math.max(0.001, voiceGain * velocity * chordScale)

    for (const midi of pitches) {
      this.playTone(context, bus, instrument, midiToHz(midi), peak, when, dur)
    }
  }

  private playTone(
    context: AudioContext,
    bus: GainNode,
    instrument: InstrumentId,
    freq: number,
    peak: number,
    when: number,
    dur: number,
  ) {
    const start = Math.max(context.currentTime + 0.002, when)

    if (instrument === 'wood') {
      const osc = context.createOscillator()
      const gain = context.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(freq, start)
      osc.frequency.exponentialRampToValueAtTime(Math.max(80, freq * 0.46), start + 0.032)
      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.linearRampToValueAtTime(peak, start + 0.003)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.045)
      osc.connect(gain).connect(bus)
      this.trackVoice(osc, gain, start, start + 0.05)
      return
    }

    if (instrument === 'celesta') {
      this.spawnOsc(context, bus, 'sine', freq, peak * 0.85, start, 0.006, dur + 0.14)
      this.spawnOsc(context, bus, 'triangle', freq * 2, peak * 0.18, start, 0.005, Math.min(dur * 0.7, 0.22))
      return
    }

    if (instrument === 'marimba') {
      this.spawnOsc(context, bus, 'sine', freq, peak * 0.9, start, 0.005, dur + 0.06)
      this.spawnOsc(context, bus, 'triangle', freq * 4, peak * 0.12, start, 0.003, 0.065)
      return
    }

    if (instrument === 'epiano') {
      const filter = context.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(1800, start)
      filter.connect(bus)
      this.spawnOsc(context, filter, 'triangle', freq, peak * 0.8, start, 0.014, dur + 0.18, () => filter.disconnect())
      this.spawnOsc(context, filter, 'sine', freq * 2, peak * 0.22, start, 0.012, dur * 0.75 + 0.08)
      return
    }

    if (instrument === 'flute') {
      this.spawnOsc(context, bus, 'sine', freq, peak * 0.88, start, 0.032, dur + 0.08)
      this.spawnOsc(context, bus, 'triangle', freq, peak * 0.12, start, 0.04, dur + 0.04)
      return
    }

    if (instrument === 'pizz') {
      const filter = context.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(900, start)
      filter.frequency.exponentialRampToValueAtTime(240, start + Math.min(dur, 0.2))
      filter.connect(bus)
      this.spawnOsc(context, filter, 'triangle', freq, peak * 0.95, start, 0.006, Math.max(0.08, dur * 0.85), () => filter.disconnect())
      return
    }

    if (instrument === 'bass') {
      const filter = context.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(420, start)
      filter.connect(bus)
      this.spawnOsc(context, filter, 'sine', freq, peak * 0.9, start, 0.012, dur + 0.1, () => filter.disconnect())
      this.spawnOsc(context, filter, 'triangle', freq, peak * 0.25, start, 0.012, dur + 0.08)
      return
    }

    // pad
    this.spawnOsc(context, bus, 'sine', freq, peak * 0.85, start, 0.045, dur + 0.22)
  }

  private spawnOsc(
    context: AudioContext,
    dest: AudioNode,
    type: OscillatorType,
    freq: number,
    peak: number,
    start: number,
    attackSec: number,
    totalSec: number,
    onCleanup?: () => void,
  ) {
    const osc = context.createOscillator()
    const gain = context.createGain()
    const attack = Math.min(attackSec, totalSec * 0.4)
    const end = Math.max(start + attack + 0.015, start + totalSec)
    osc.type = type
    osc.frequency.setValueAtTime(freq, start)
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.linearRampToValueAtTime(Math.max(0.0005, peak), start + attack)
    gain.gain.exponentialRampToValueAtTime(0.0001, end)
    osc.connect(gain).connect(dest)
    this.trackVoice(osc, gain, start, end + 0.01, onCleanup)
  }

  private trackVoice(osc: OscillatorNode, gain: GainNode, startAt: number, stopAt: number, onCleanup?: () => void) {
    const entry: ActiveVoice = { osc, gain }
    this.activeVoices.add(entry)
    osc.onended = () => {
      this.activeVoices.delete(entry)
      osc.disconnect()
      gain.disconnect()
      onCleanup?.()
    }
    osc.start(startAt)
    osc.stop(Math.max(stopAt, startAt + 0.02))
  }
}
