import { existsSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { midiToHz, musicMix, noteToMidi, trackFiles, tracks, validateTrack, validateTracks } from '../../src/config/music'
import { MusicPlayer } from '../../src/systems/music'

function createFakeAudio(initialState: AudioContextState = 'running') {
  let now = 10
  let state = initialState
  const oscStarts: number[] = []
  const oscStops: number[] = []
  const bufferStarts: Array<{ when: number; offset: number; loop: boolean }> = []
  const bufferStops: number[] = []
  const duckTargets: number[] = []

  const makeParam = (initial = 1) => ({
    value: initial,
    setValueAtTime: vi.fn((v: number) => {
      param.value = v
    }),
    linearRampToValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
    cancelScheduledValues: vi.fn(),
    setTargetAtTime: vi.fn((v: number) => {
      param.value = v
      duckTargets.push(v)
    }),
  })
  let param: ReturnType<typeof makeParam>
  param = makeParam(1)

  const makeGain = (initial = 1) => {
    const gain = makeParam(initial)
    const node = {
      gain,
      connect: vi.fn(() => node),
      disconnect: vi.fn(),
    }
    return node
  }

  const context = {
    get currentTime() {
      return now
    },
    get state() {
      return state
    },
    createGain: vi.fn(() => makeGain()),
    createBiquadFilter: vi.fn(() => {
      const filter = {
        type: 'lowpass' as BiquadFilterType,
        frequency: makeParam(3800),
        Q: makeParam(0.6),
        connect: vi.fn(() => filter),
        disconnect: vi.fn(),
      }
      return filter
    }),
    createOscillator: vi.fn(() => {
      const osc = {
        type: 'sine' as OscillatorType,
        frequency: makeParam(440),
        onended: null as null | (() => void),
        connect: vi.fn((dest: unknown) => dest),
        disconnect: vi.fn(),
        start: vi.fn((when = now) => {
          oscStarts.push(when)
        }),
        stop: vi.fn((when = now) => {
          oscStops.push(when)
          osc.onended?.()
        }),
      }
      return osc
    }),
    createBufferSource: vi.fn(() => {
      const source = {
        buffer: null as AudioBuffer | null,
        loop: false,
        onended: null as null | (() => void),
        connect: vi.fn((dest: unknown) => dest),
        disconnect: vi.fn(),
        start: vi.fn((when = now, offset = 0) => {
          bufferStarts.push({ when, offset, loop: source.loop })
        }),
        stop: vi.fn((when = now) => {
          bufferStops.push(when)
          source.onended?.()
        }),
      }
      return source
    }),
    decodeAudioData: vi.fn(async () => ({ duration: 60 } as AudioBuffer)),
  }

  const synthBus = makeGain(musicMix.masterGain)
  const sampleBus = makeGain(musicMix.sampleGain)

  return {
    context: context as unknown as AudioContext,
    synthBus: synthBus as unknown as GainNode,
    sampleBus: sampleBus as unknown as GainNode,
    decodeAudioData: context.decodeAudioData,
    setState(next: AudioContextState) {
      state = next
    },
    advance(sec: number) {
      const stepMs = 50
      const totalMs = Math.round(sec * 1000)
      for (let elapsed = 0; elapsed < totalMs; elapsed += stepMs) {
        const chunk = Math.min(stepMs, totalMs - elapsed)
        now += chunk / 1000
        vi.advanceTimersByTime(chunk)
      }
    },
    oscStarts,
    oscStops,
    bufferStarts,
    bufferStops,
    duckTargets,
  }
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

it('正确转换标准音名与频率并拒绝非法音名', () => {
  expect(noteToMidi('A4')).toBe(69)
  expect(noteToMidi('C4')).toBe(60)
  expect(noteToMidi('F#5')).toBe(78)
  expect(noteToMidi('Bb3')).toBe(58)
  expect(midiToHz(69)).toBeCloseTo(440, 6)
  expect(midiToHz(60)).toBeCloseTo(261.6256, 3)
  expect(() => noteToMidi('H4')).toThrow()
  expect(() => noteToMidi('C')).toThrow()
})

it('全部七首曲目的节拍、步数、音域和增益校验通过', () => {
  expect(Object.keys(tracks).sort()).toEqual([
    'balcony', 'ending', 'garden', 'home', 'kitchen', 'lounge', 'store',
  ])
  expect(() => validateTracks()).not.toThrow()

  const bad = structuredClone(tracks.home)
  bad.voices[0]!.notes[0]!.step = bad.lengthSteps
  expect(() => validateTrack(bad)).toThrow(/out of bounds/)

  const outOfRange = structuredClone(tracks.home)
  outOfRange.voices[0]!.notes[0]!.pitch = 120
  expect(() => validateTrack(outOfRange)).toThrow(/out of range/)
})

it('未绑定或 AudioContext 未就绪时不发声，运行后按节拍无缝循环', () => {
  const audio = createFakeAudio('suspended')
  const player = new MusicPlayer({})

  player.setTrack('home')
  audio.advance(1)
  expect(audio.oscStarts).toHaveLength(0)

  player.attach(audio.context, audio.synthBus, audio.sampleBus)
  audio.advance(1)
  expect(audio.oscStarts).toHaveLength(0)

  audio.setState('running')
  player.sync()
  expect(audio.oscStarts.length).toBeGreaterThan(0)

  const afterStart = audio.oscStarts.length
  // A full 8-bar loop at 104 BPM is ~18.46s; advance 20s to guarantee wraparound.
  audio.advance(20)
  expect(audio.oscStarts.length).toBeGreaterThan(afterStart + 30)
  player.dispose()
})

it('暂停、切后台、静音期间绝不触发发声，解除后恢复且切歌从头开始', () => {
  const audio = createFakeAudio('running')
  const player = new MusicPlayer({})
  player.attach(audio.context, audio.synthBus, audio.sampleBus)
  player.setTrack('lounge')
  const initialCount = audio.oscStarts.length
  expect(initialCount).toBeGreaterThan(0)

  player.setPaused(true)
  expect(audio.oscStops.length).toBeGreaterThan(0)
  const afterPause = audio.oscStarts.length
  audio.advance(1)
  expect(audio.oscStarts).toHaveLength(afterPause)

  player.setPaused(false)
  audio.advance(0.5)
  expect(audio.oscStarts.length).toBeGreaterThan(afterPause)

  player.setHidden(true)
  const afterHide = audio.oscStarts.length
  audio.advance(1)
  expect(audio.oscStarts).toHaveLength(afterHide)
  player.setHidden(false)
  audio.advance(0.5)
  expect(audio.oscStarts.length).toBeGreaterThan(afterHide)

  player.setMuted(true)
  const afterMute = audio.oscStarts.length
  player.setPaused(true)
  player.setPaused(false)
  player.setTrack('kitchen')
  audio.advance(1.5)
  expect(audio.oscStarts).toHaveLength(afterMute)

  player.setMuted(false)
  audio.advance(0.5)
  expect(audio.oscStarts.length).toBeGreaterThan(afterMute)
  player.dispose()
})

it('支持结局延迟起音与结算压低音量', () => {
  const audio = createFakeAudio('running')
  const player = new MusicPlayer({})
  player.attach(audio.context, audio.synthBus, audio.sampleBus)

  player.setTrack('ending', { delaySec: 0.45 })
  expect(audio.oscStarts).toHaveLength(0)
  audio.advance(0.5)
  expect(audio.oscStarts.length).toBeGreaterThan(0)
  expect(Math.min(...audio.oscStarts)).toBeGreaterThanOrEqual(10 + 0.45)

  player.setDucked(true)
  player.setDucked(false)
  expect(audio.duckTargets).toContain(musicMix.duckedGain)
  expect(audio.duckTargets).toContain(musicMix.masterGain)
  player.dispose()
})

it('采样模式支持缓存、断点续播、切歌防串音，并在加载失败时自动降级到合成音乐', async () => {
  const audio = createFakeAudio('running')
  let resolveStore!: (buf: ArrayBuffer) => void
  const loader = vi.fn((url: string) => {
    if (url.includes('store')) {
      return new Promise<ArrayBuffer>(resolve => {
        resolveStore = resolve
      })
    }
    if (url.includes('kitchen')) {
      return Promise.reject(new Error('404'))
    }
    return Promise.resolve(new ArrayBuffer(8))
  })
  const player = new MusicPlayer({
    home: './assets/audio/home.mp3',
    store: './assets/audio/store.mp3',
    kitchen: './assets/audio/kitchen.mp3',
  }, loader)
  player.attach(audio.context, audio.synthBus, audio.sampleBus)

  // 1. Load and play home.mp3
  player.setTrack('home')
  await Promise.resolve()
  await Promise.resolve()
  expect(loader).toHaveBeenCalledTimes(1)
  expect(audio.bufferStarts).toHaveLength(1)
  expect(audio.bufferStarts[0]!.loop).toBe(true)
  expect(audio.bufferStarts[0]!.offset).toBe(0)

  // 2. Pause after 5s and resume from saved offset without refetching
  audio.advance(5)
  player.setPaused(true)
  expect(audio.bufferStops).toHaveLength(1)
  player.setPaused(false)
  expect(loader).toHaveBeenCalledTimes(1)
  expect(audio.bufferStarts).toHaveLength(2)
  expect(audio.bufferStarts[1]!.offset).toBeGreaterThan(4.5)

  // 3. Switching away while store.mp3 is still loading prevents stale playback
  player.setTrack('store')
  player.setTrack('home')
  resolveStore(new ArrayBuffer(8))
  await Promise.resolve()
  await Promise.resolve()
  expect(audio.bufferStarts[audio.bufferStarts.length - 1]!.offset).toBe(0)

  // 4. Failed sample load falls back cleanly to synthesized BGM
  const beforeSynth = audio.oscStarts.length
  player.setTrack('kitchen')
  await Promise.resolve()
  await Promise.resolve()
  expect(audio.oscStarts.length).toBeGreaterThan(beforeSynth)
  player.dispose()
})

it('静态音频映射覆盖全部七个场景且本地音频文件存在', () => {
  const ids = Object.keys(tracks) as Array<keyof typeof tracks>
  expect(Object.keys(trackFiles).sort()).toEqual([...ids].sort())
  for (const id of ids) {
    const rel = trackFiles[id]!
    expect(rel.startsWith('./assets/audio/')).toBe(true)
    const filePath = resolve(process.cwd(), 'public', rel.slice(2))
    expect(existsSync(filePath)).toBe(true)
    expect(statSync(filePath).size).toBeGreaterThan(100_000)
  }
})

it('落水和犬吠暂时压低两种配乐，连续触发延长时间，结算与重试接管音量', () => {
  const audio = createFakeAudio()
  const player = new MusicPlayer()
  player.attach(audio.context, audio.synthBus, audio.sampleBus)
  const targets = () => audio.duckTargets.slice(-2)
  const normal = [musicMix.masterGain, musicMix.sampleGain]
  const quiet = [musicMix.duckedGain, musicMix.sampleDuckedGain]
  player.duckForCue()
  expect(targets()).toEqual(quiet)
  vi.advanceTimersByTime(300)
  player.duckForCue()
  vi.advanceTimersByTime(musicMix.cueDuckMs - 1)
  expect(targets()).toEqual(quiet)
  vi.advanceTimersByTime(1)
  expect(targets()).toEqual(normal)
  player.duckForCue()
  player.setDucked(true)
  vi.advanceTimersByTime(1000)
  expect(targets()).toEqual(quiet)
  player.setDucked(false)
  expect(targets()).toEqual(normal)
  player.duckForCue()
  player.dispose()
  expect(vi.getTimerCount()).toBe(0)
})
