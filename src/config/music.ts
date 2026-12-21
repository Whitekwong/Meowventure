export type TrackId = 'home' | 'lounge' | 'kitchen' | 'balcony' | 'garden' | 'store' | 'ending'

export type InstrumentId = 'celesta' | 'marimba' | 'epiano' | 'flute' | 'pizz' | 'bass' | 'pad' | 'wood'

export interface MusicNote {
  step: number
  pitch: number | readonly number[]
  duration: number
  velocity?: number
}

export interface MusicVoice {
  instrument: InstrumentId
  gain: number
  notes: readonly MusicNote[]
}

export interface MusicTrack {
  id: TrackId
  name: string
  bpm: number
  stepsPerBeat: number
  lengthSteps: number
  swing?: number
  voices: readonly MusicVoice[]
}

export const effectPeaks = {
  bell: 0.17, start: 0.16, jump: 0.18, fish: 0.21, punch: 0.20,
  bark: 0.18, splash: 0.19, success: 0.21, win: 0.22,
}

export const musicMix = {
  defaultPercent: 80,
  cueDuckMs: 480,
  masterGain: 0.36,
  duckedGain: 0.14,
  sampleGain: 0.33,
  sampleDuckedGain: 0.14,
  lowpassHz: 3800,
  lowpassQ: 0.6,
  lookaheadMs: 80,
  scheduleAheadSec: 0.18,
  fadeSec: 0.08,
  stopFadeSec: 0.03,
}

export const trackFiles: Partial<Record<TrackId, string>> = {
  home: './assets/audio/home.m4a',
  lounge: './assets/audio/lounge.m4a',
  kitchen: './assets/audio/kitchen.m4a',
  balcony: './assets/audio/balcony.m4a',
  garden: './assets/audio/garden.m4a',
  store: './assets/audio/store.m4a',
  ending: './assets/audio/ending.m4a',
}

const semitones: Record<string, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
}

export function noteToMidi(name: string): number {
  const match = /^([A-G])(#|b)?(-?\d+)$/.exec(name.trim())
  if (!match) throw new Error(`Invalid note name: ${name}`)
  const [, letter, accidental, octaveText] = match
  const base = letter ? semitones[letter] : undefined
  if (base === undefined || !octaveText) throw new Error(`Invalid note name: ${name}`)
  const shift = accidental === '#' ? 1 : accidental === 'b' ? -1 : 0
  const octave = Number(octaveText)
  return (octave + 1) * 12 + base + shift
}

export function midiToHz(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12)
}

function n(step: number, pitch: string, duration: number, velocity?: number): MusicNote {
  return velocity === undefined
    ? { step, pitch: noteToMidi(pitch), duration }
    : { step, pitch: noteToMidi(pitch), duration, velocity }
}

function ch(step: number, pitches: readonly string[], duration: number, velocity?: number): MusicNote {
  const midi = pitches.map(noteToMidi)
  return velocity === undefined
    ? { step, pitch: midi, duration }
    : { step, pitch: midi, duration, velocity }
}

const homeTrack: MusicTrack = {
  id: 'home',
  name: '午后猫窝',
  bpm: 104,
  stepsPerBeat: 2,
  lengthSteps: 64,
  swing: 0.12,
  voices: [
    {
      instrument: 'celesta',
      gain: 0.3,
      notes: [
        n(0, 'A4', 1.5, 0.8), n(2, 'C5', 1.5, 0.9), n(4, 'F5', 2, 0.95), n(6, 'E5', 1.5, 0.82),
        n(8, 'D5', 2, 0.85), n(10, 'C5', 1.5, 0.78), n(12, 'A4', 2.5, 0.82),
        n(16, 'Bb4', 1.5, 0.82), n(18, 'D5', 1.5, 0.88), n(20, 'C5', 1.5, 0.85), n(22, 'A4', 1.5, 0.8),
        n(24, 'G4', 3, 0.86), n(28, 'A4', 1.5, 0.75), n(30, 'C5', 1.5, 0.8),
        n(32, 'A4', 1.5, 0.82), n(34, 'C5', 1.5, 0.9), n(36, 'F5', 2, 0.95), n(38, 'G5', 1.5, 0.88),
        n(40, 'E5', 2, 0.88), n(42, 'C#5', 1.5, 0.8), n(44, 'A4', 2.5, 0.82),
        n(48, 'D5', 1.5, 0.88), n(50, 'F5', 1.5, 0.9), n(52, 'D5', 1.5, 0.82), n(54, 'C5', 1.5, 0.8),
        n(56, 'A4', 2, 0.84), n(58, 'G4', 2, 0.78), n(60, 'F4', 3, 0.82),
      ],
    },
    {
      instrument: 'epiano',
      gain: 0.24,
      notes: [
        ch(0, ['F3', 'A3', 'C4', 'E4'], 6.5, 0.75),
        ch(8, ['D3', 'F3', 'A3', 'C4'], 6.5, 0.72),
        ch(16, ['G3', 'Bb3', 'D4', 'F4'], 6.5, 0.74),
        ch(24, ['G3', 'Bb3', 'C4', 'E4'], 6.5, 0.72),
        ch(32, ['F3', 'A3', 'C4', 'E4'], 6.5, 0.75),
        ch(40, ['G3', 'A3', 'C#4', 'E4'], 6.5, 0.72),
        ch(48, ['D3', 'F3', 'A3', 'C4'], 3.5, 0.74),
        ch(52, ['Bb3', 'D4', 'F4', 'A4'], 3.5, 0.76),
        ch(56, ['G3', 'Bb3', 'D4', 'F4'], 3.5, 0.74),
        ch(60, ['G3', 'Bb3', 'C4', 'E4'], 3.5, 0.72),
      ],
    },
    {
      instrument: 'pizz',
      gain: 0.26,
      notes: [
        n(0, 'F2', 1.5, 0.85), n(4, 'C3', 1.5, 0.7),
        n(8, 'D3', 1.5, 0.82), n(12, 'A2', 1.5, 0.72),
        n(16, 'G2', 1.5, 0.84), n(20, 'D3', 1.5, 0.7),
        n(24, 'C3', 1.5, 0.85), n(28, 'G2', 1.5, 0.72),
        n(32, 'F2', 1.5, 0.85), n(36, 'C3', 1.5, 0.7),
        n(40, 'A2', 1.5, 0.82), n(44, 'E3', 1.5, 0.7),
        n(48, 'D3', 1.5, 0.8), n(52, 'Bb2', 1.5, 0.78),
        n(56, 'G2', 1.5, 0.8), n(60, 'C3', 1.5, 0.82), n(62, 'G2', 1, 0.65),
      ],
    },
  ],
}

const loungeTrack: MusicTrack = {
  id: 'lounge',
  name: '客厅漫步',
  bpm: 114,
  stepsPerBeat: 2,
  lengthSteps: 64,
  swing: 0.14,
  voices: [
    {
      instrument: 'marimba',
      gain: 0.34,
      notes: [
        n(0, 'E4', 1, 0.85), n(1, 'G4', 1, 0.8), n(2, 'C5', 1.5, 0.92), n(4, 'B4', 1, 0.82), n(5, 'A4', 1, 0.8), n(6, 'G4', 1.5, 0.85),
        n(8, 'E4', 1.5, 0.82), n(10, 'G4', 1, 0.82), n(11, 'A4', 1, 0.85), n(12, 'G4', 2.5, 0.84),
        n(16, 'F4', 1, 0.82), n(17, 'A4', 1, 0.85), n(18, 'D5', 1.5, 0.92), n(20, 'C5', 1, 0.85), n(21, 'B4', 1, 0.82), n(22, 'A4', 1.5, 0.85),
        n(24, 'G4', 2, 0.86), n(27, 'E4', 1, 0.78), n(28, 'D4', 2.5, 0.8),
        n(32, 'E4', 1, 0.85), n(33, 'G4', 1, 0.82), n(34, 'C5', 1.5, 0.94), n(36, 'E5', 1.5, 0.96), n(38, 'D5', 1.5, 0.88),
        n(40, 'C5', 1.5, 0.9), n(42, 'A4', 1.5, 0.84), n(44, 'G4', 2.5, 0.82),
        n(48, 'A4', 1.5, 0.88), n(50, 'C5', 1.5, 0.92), n(52, 'Ab4', 1.5, 0.85), n(54, 'C5', 1.5, 0.88),
        n(56, 'G4', 1.5, 0.85), n(58, 'E4', 1.5, 0.82), n(60, 'D4', 1.5, 0.8), n(62, 'C4', 1.5, 0.85),
      ],
    },
    {
      instrument: 'epiano',
      gain: 0.22,
      notes: [
        ch(0, ['C4', 'E4', 'G4', 'B4'], 3.5, 0.72), ch(5, ['C4', 'E4', 'G4', 'B4'], 2.5, 0.64),
        ch(8, ['A3', 'C#4', 'E4', 'G4'], 3.5, 0.72), ch(13, ['A3', 'C#4', 'E4', 'G4'], 2.5, 0.62),
        ch(16, ['D3', 'F3', 'A3', 'C4'], 3.5, 0.74), ch(21, ['D3', 'F3', 'A3', 'C4'], 2.5, 0.64),
        ch(24, ['G3', 'B3', 'D4', 'F4'], 5.5, 0.74),
        ch(32, ['E3', 'G3', 'B3', 'D4'], 3.5, 0.72), ch(37, ['A3', 'C#4', 'E4', 'G4'], 3.5, 0.72),
        ch(40, ['D3', 'F3', 'A3', 'C4'], 3.5, 0.72), ch(44, ['G3', 'B3', 'D4', 'F4'], 3.5, 0.72),
        ch(48, ['F3', 'A3', 'C4', 'E4'], 3.5, 0.76), ch(52, ['F3', 'Ab3', 'C4', 'D4'], 3.5, 0.76),
        ch(56, ['E3', 'G3', 'C4', 'D4'], 3.5, 0.72), ch(60, ['G3', 'B3', 'D4', 'F4'], 3.5, 0.72),
      ],
    },
    {
      instrument: 'pizz',
      gain: 0.28,
      notes: [
        n(0, 'C3', 1, 0.85), n(2, 'G2', 1, 0.75), n(4, 'C3', 1, 0.82), n(6, 'E3', 1, 0.75),
        n(8, 'A2', 1, 0.85), n(10, 'E3', 1, 0.75), n(12, 'A2', 1, 0.8), n(14, 'G2', 1, 0.72),
        n(16, 'D3', 1, 0.85), n(18, 'A2', 1, 0.75), n(20, 'D3', 1, 0.82), n(22, 'F3', 1, 0.76),
        n(24, 'G2', 1, 0.86), n(26, 'B2', 1, 0.75), n(28, 'D3', 1, 0.82), n(30, 'G2', 1, 0.74),
        n(32, 'E2', 1, 0.84), n(34, 'B2', 1, 0.74), n(36, 'A2', 1, 0.82), n(38, 'E3', 1, 0.74),
        n(40, 'D3', 1, 0.84), n(42, 'A2', 1, 0.74), n(44, 'G2', 1, 0.84), n(46, 'D3', 1, 0.74),
        n(48, 'F2', 1, 0.86), n(50, 'C3', 1, 0.76), n(52, 'F2', 1, 0.84), n(54, 'Ab2', 1, 0.76),
        n(56, 'G2', 1, 0.85), n(58, 'D3', 1, 0.75), n(60, 'G2', 1, 0.84), n(62, 'B2', 1, 0.75),
      ],
    },
    {
      instrument: 'wood',
      gain: 0.12,
      notes: [
        n(2, 'G5', 0.4, 0.6), n(6, 'G5', 0.4, 0.65),
        n(10, 'G5', 0.4, 0.6), n(14, 'G5', 0.4, 0.65), n(15, 'C6', 0.35, 0.45),
        n(18, 'G5', 0.4, 0.6), n(22, 'G5', 0.4, 0.65),
        n(26, 'G5', 0.4, 0.6), n(30, 'G5', 0.4, 0.65),
        n(34, 'G5', 0.4, 0.6), n(38, 'G5', 0.4, 0.65),
        n(42, 'G5', 0.4, 0.6), n(46, 'G5', 0.4, 0.65),
        n(50, 'G5', 0.4, 0.6), n(54, 'G5', 0.4, 0.65),
        n(58, 'G5', 0.4, 0.6), n(62, 'G5', 0.4, 0.65), n(63, 'C6', 0.35, 0.5),
      ],
    },
  ],
}

const kitchenTrack: MusicTrack = {
  id: 'kitchen',
  name: '厨房滑滑梯',
  bpm: 126,
  stepsPerBeat: 2,
  lengthSteps: 64,
  swing: 0.06,
  voices: [
    {
      instrument: 'marimba',
      gain: 0.34,
      notes: [
        n(0, 'D5', 1, 0.9), n(1, 'B4', 1, 0.82), n(2, 'G4', 1, 0.85), n(3, 'A4', 1, 0.82),
        n(4, 'B4', 1, 0.88), n(5, 'D5', 1, 0.9), n(6, 'E5', 1.5, 0.94),
        n(8, 'D5', 1, 0.86), n(9, 'C5', 1, 0.84), n(10, 'B4', 1, 0.82), n(11, 'A4', 1, 0.8),
        n(12, 'B4', 1.5, 0.85), n(14, 'G4', 1.5, 0.82),
        n(16, 'C5', 1, 0.88), n(17, 'E5', 1, 0.92), n(18, 'G5', 1.5, 0.96), n(20, 'F#5', 1, 0.88), n(21, 'E5', 1, 0.85), n(22, 'D5', 1.5, 0.88),
        n(24, 'A4', 1, 0.82), n(25, 'B4', 1, 0.84), n(26, 'C5', 1, 0.88), n(27, 'D5', 1, 0.86),
        n(28, 'A4', 2.5, 0.84),
        n(32, 'G4', 1, 0.82), n(33, 'A4', 1, 0.85), n(34, 'B4', 1, 0.88), n(35, 'D5', 1, 0.9),
        n(36, 'G5', 1.5, 0.96), n(38, 'E5', 1.5, 0.88),
        n(40, 'D5', 1, 0.88), n(41, 'B4', 1, 0.84), n(42, 'C5', 1, 0.86), n(43, 'A4', 1, 0.82),
        n(44, 'B4', 2, 0.86), n(46, 'G4', 1.5, 0.82),
        n(48, 'E5', 1, 0.92), n(49, 'C5', 1, 0.85), n(50, 'D5', 1, 0.88), n(51, 'B4', 1, 0.84),
        n(52, 'C5', 1, 0.86), n(53, 'A4', 1, 0.82), n(54, 'B4', 1.5, 0.85),
        n(56, 'A4', 1, 0.84), n(57, 'G4', 1, 0.82), n(58, 'F#4', 1, 0.8), n(59, 'A4', 1, 0.85),
        n(60, 'G4', 2.5, 0.9),
      ],
    },
    {
      instrument: 'celesta',
      gain: 0.2,
      notes: [
        n(1, 'B4', 1, 0.65), n(3, 'D5', 1, 0.7), n(5, 'G5', 1, 0.75), n(7, 'D5', 1, 0.68),
        n(9, 'A4', 1, 0.65), n(11, 'D5', 1, 0.7), n(13, 'F#5', 1, 0.74), n(15, 'D5', 1, 0.68),
        n(17, 'G4', 1, 0.65), n(19, 'C5', 1, 0.7), n(21, 'E5', 1, 0.75), n(23, 'C5', 1, 0.68),
        n(25, 'A4', 1, 0.65), n(27, 'D5', 1, 0.7), n(29, 'F#5', 1, 0.72), n(31, 'D5', 1, 0.65),
        n(33, 'B4', 1, 0.65), n(35, 'D5', 1, 0.7), n(37, 'G5', 1, 0.75), n(39, 'D5', 1, 0.68),
        n(41, 'B4', 1, 0.65), n(43, 'E5', 1, 0.7), n(45, 'G5', 1, 0.74), n(47, 'E5', 1, 0.68),
        n(49, 'C5', 1, 0.68), n(51, 'E5', 1, 0.72), n(53, 'A4', 1, 0.68), n(55, 'D5', 1, 0.7),
        n(57, 'C5', 1, 0.66), n(59, 'F#5', 1, 0.7), n(61, 'G5', 2, 0.75),
      ],
    },
    {
      instrument: 'pizz',
      gain: 0.28,
      notes: [
        n(0, 'G2', 1, 0.88), n(2, 'D3', 1, 0.76), n(4, 'G2', 1, 0.86), n(6, 'D3', 1, 0.76),
        n(8, 'D3', 1, 0.86), n(10, 'A2', 1, 0.76), n(12, 'G2', 1, 0.86), n(14, 'B2', 1, 0.76),
        n(16, 'C3', 1, 0.88), n(18, 'G2', 1, 0.76), n(20, 'C3', 1, 0.86), n(22, 'E3', 1, 0.76),
        n(24, 'D3', 1, 0.88), n(26, 'A2', 1, 0.76), n(28, 'D3', 1, 0.86), n(30, 'F#2', 1, 0.76),
        n(32, 'G2', 1, 0.88), n(34, 'D3', 1, 0.76), n(36, 'G2', 1, 0.86), n(38, 'B2', 1, 0.76),
        n(40, 'E2', 1, 0.86), n(42, 'B2', 1, 0.76), n(44, 'E2', 1, 0.86), n(46, 'G2', 1, 0.76),
        n(48, 'C3', 1, 0.88), n(50, 'G2', 1, 0.76), n(52, 'A2', 1, 0.86), n(54, 'E3', 1, 0.76),
        n(56, 'D3', 1, 0.88), n(58, 'A2', 1, 0.76), n(60, 'G2', 1.5, 0.88), n(62, 'D3', 1, 0.74),
      ],
    },
    {
      instrument: 'wood',
      gain: 0.14,
      notes: [
        n(2, 'A5', 0.4, 0.65), n(6, 'A5', 0.4, 0.65),
        n(10, 'A5', 0.4, 0.65), n(14, 'A5', 0.4, 0.65),
        n(18, 'A5', 0.4, 0.65), n(22, 'A5', 0.4, 0.65),
        n(26, 'A5', 0.4, 0.65), n(30, 'D6', 0.4, 0.55), n(31, 'A5', 0.35, 0.5),
        n(34, 'A5', 0.4, 0.65), n(38, 'A5', 0.4, 0.65),
        n(42, 'A5', 0.4, 0.65), n(46, 'A5', 0.4, 0.65),
        n(50, 'A5', 0.4, 0.65), n(54, 'A5', 0.4, 0.65),
        n(58, 'A5', 0.4, 0.65), n(62, 'D6', 0.4, 0.65),
      ],
    },
  ],
}

const balconyTrack: MusicTrack = {
  id: 'balcony',
  name: '阳台晾猫日',
  bpm: 114,
  stepsPerBeat: 2,
  lengthSteps: 96,
  swing: 0.04,
  voices: [
    {
      instrument: 'flute',
      gain: 0.28,
      notes: [
        n(0, 'A4', 2, 0.85), n(2, 'D5', 2, 0.92), n(4, 'F#5', 2, 0.95),
        n(6, 'E5', 4, 0.9), n(10, 'D5', 2, 0.84),
        n(12, 'B4', 2, 0.85), n(14, 'D5', 2, 0.88), n(16, 'G5', 2, 0.94),
        n(18, 'F#5', 4, 0.9), n(22, 'D5', 2, 0.82),
        n(24, 'E5', 2, 0.88), n(26, 'C#5', 2, 0.84), n(28, 'A4', 2, 0.8),
        n(30, 'B4', 2, 0.85), n(32, 'D5', 2, 0.88), n(34, 'F#5', 2, 0.92),
        n(36, 'E5', 3.5, 0.88), n(40, 'D5', 1.5, 0.82),
        n(42, 'C#5', 2, 0.82), n(44, 'A4', 3.5, 0.8),
        n(48, 'F#5', 2, 0.92), n(50, 'G5', 2, 0.95), n(52, 'A5', 2, 0.98),
        n(54, 'G5', 4, 0.92), n(58, 'E5', 2, 0.86),
        n(60, 'D5', 2, 0.88), n(62, 'E5', 2, 0.9), n(64, 'F#5', 2, 0.94),
        n(66, 'E5', 4, 0.88), n(70, 'B4', 2, 0.82),
        n(72, 'G4', 2, 0.82), n(74, 'B4', 2, 0.86), n(76, 'D5', 2, 0.9),
        n(78, 'F#5', 2, 0.94), n(80, 'E5', 2, 0.88), n(82, 'D5', 2, 0.85),
        n(84, 'E5', 3.5, 0.88), n(88, 'C#5', 2, 0.82),
        n(90, 'D5', 5, 0.92),
      ],
    },
    {
      instrument: 'celesta',
      gain: 0.22,
      notes: [
        ch(2, ['F#4', 'A4', 'D5'], 1.5, 0.72), ch(4, ['F#4', 'A4', 'D5'], 1.5, 0.68),
        ch(8, ['G4', 'B4', 'E5'], 1.5, 0.72), ch(10, ['G4', 'B4', 'E5'], 1.5, 0.68),
        ch(14, ['G4', 'B4', 'D5'], 1.5, 0.72), ch(16, ['G4', 'B4', 'D5'], 1.5, 0.68),
        ch(20, ['F#4', 'A4', 'D5'], 1.5, 0.72), ch(22, ['F#4', 'A4', 'D5'], 1.5, 0.68),
        ch(26, ['E4', 'A4', 'C#5'], 1.5, 0.7), ch(28, ['E4', 'A4', 'C#5'], 1.5, 0.66),
        ch(32, ['F#4', 'B4', 'D5'], 1.5, 0.7), ch(34, ['F#4', 'B4', 'D5'], 1.5, 0.66),
        ch(38, ['G4', 'B4', 'E5'], 1.5, 0.7), ch(40, ['G4', 'B4', 'E5'], 1.5, 0.66),
        ch(44, ['G4', 'A4', 'C#5'], 1.5, 0.7), ch(46, ['G4', 'A4', 'C#5'], 1.5, 0.66),
        ch(50, ['F#4', 'A4', 'D5'], 1.5, 0.74), ch(52, ['F#4', 'A4', 'D5'], 1.5, 0.7),
        ch(56, ['G4', 'B4', 'E5'], 1.5, 0.74), ch(58, ['G4', 'B4', 'E5'], 1.5, 0.7),
        ch(62, ['F#4', 'A4', 'D5'], 1.5, 0.72), ch(64, ['F#4', 'A4', 'D5'], 1.5, 0.68),
        ch(68, ['G4', 'B4', 'E5'], 1.5, 0.72), ch(70, ['G4', 'B4', 'E5'], 1.5, 0.68),
        ch(74, ['G4', 'B4', 'D5'], 1.5, 0.72), ch(76, ['G4', 'B4', 'D5'], 1.5, 0.68),
        ch(80, ['F#4', 'A4', 'D5'], 1.5, 0.72), ch(82, ['F#4', 'A4', 'D5'], 1.5, 0.68),
        ch(86, ['G4', 'A4', 'C#5'], 1.5, 0.72), ch(88, ['G4', 'A4', 'C#5'], 1.5, 0.68),
        ch(92, ['F#4', 'A4', 'D5'], 1.5, 0.74), ch(94, ['F#4', 'A4', 'D5'], 1.5, 0.68),
      ],
    },
    {
      instrument: 'pizz',
      gain: 0.28,
      notes: [
        n(0, 'D3', 2, 0.85), n(6, 'E3', 2, 0.82), n(12, 'G2', 2, 0.84), n(18, 'D3', 2, 0.84),
        n(24, 'A2', 2, 0.84), n(30, 'B2', 2, 0.84), n(36, 'E2', 2, 0.82), n(42, 'A2', 2, 0.84),
        n(48, 'D3', 2, 0.86), n(54, 'C#3', 2, 0.82), n(60, 'B2', 2, 0.84), n(66, 'E2', 2, 0.82),
        n(72, 'G2', 2, 0.85), n(78, 'D3', 2, 0.84), n(84, 'A2', 2, 0.85), n(90, 'D3', 2, 0.86),
      ],
    },
  ],
}

const gardenTrack: MusicTrack = {
  id: 'garden',
  name: '纸箱潜行',
  bpm: 112,
  stepsPerBeat: 2,
  lengthSteps: 64,
  swing: 0.16,
  voices: [
    {
      instrument: 'flute',
      gain: 0.26,
      notes: [
        n(0, 'A4', 1, 0.85), n(2, 'C5', 1, 0.88), n(4, 'E5', 1.5, 0.94), n(6, 'D#5', 0.8, 0.82), n(7, 'E5', 0.8, 0.86),
        n(8, 'C5', 1, 0.85), n(10, 'A4', 1, 0.82), n(12, 'E4', 2, 0.8),
        n(16, 'D5', 1, 0.88), n(18, 'F5', 1, 0.92), n(20, 'E5', 1, 0.88), n(22, 'D5', 1, 0.84),
        n(24, 'C5', 1, 0.86), n(26, 'B4', 1, 0.82), n(28, 'A4', 2, 0.84),
        n(32, 'G#4', 0.8, 0.8), n(33, 'A4', 1, 0.85), n(34, 'B4', 1, 0.86), n(36, 'C5', 1.5, 0.9), n(38, 'D5', 1.5, 0.88),
        n(40, 'E5', 1.5, 0.92), n(42, 'G5', 1.5, 0.94), n(44, 'E5', 2, 0.88),
        n(48, 'F5', 1, 0.9), n(50, 'D5', 1, 0.86), n(52, 'E5', 1, 0.88), n(54, 'C5', 1, 0.84),
        n(56, 'B4', 1, 0.84), n(58, 'G#4', 1, 0.82), n(60, 'A4', 2.5, 0.88),
      ],
    },
    {
      instrument: 'marimba',
      gain: 0.22,
      notes: [
        ch(2, ['C4', 'E4'], 0.8, 0.68), ch(6, ['C4', 'E4'], 0.8, 0.7),
        ch(10, ['C4', 'E4'], 0.8, 0.68), ch(14, ['B3', 'E4'], 0.8, 0.65),
        ch(18, ['D4', 'F4'], 0.8, 0.7), ch(22, ['D4', 'F4'], 0.8, 0.68),
        ch(26, ['C4', 'E4'], 0.8, 0.68), ch(30, ['B3', 'E4'], 0.8, 0.65),
        ch(34, ['B3', 'D4'], 0.8, 0.68), ch(38, ['C4', 'E4'], 0.8, 0.7),
        ch(42, ['C4', 'E4'], 0.8, 0.72), ch(46, ['C4', 'E4'], 0.8, 0.68),
        ch(50, ['D4', 'F4'], 0.8, 0.72), ch(54, ['C4', 'E4'], 0.8, 0.7),
        ch(58, ['B3', 'E4'], 0.8, 0.7), ch(62, ['C4', 'E4'], 0.8, 0.72),
      ],
    },
    {
      instrument: 'pizz',
      gain: 0.3,
      notes: [
        n(0, 'A2', 1.2, 0.88), n(2, 'B2', 1.2, 0.82), n(4, 'C3', 1.2, 0.85), n(6, 'E3', 1.2, 0.82),
        n(8, 'A2', 1.2, 0.88), n(10, 'E2', 1.2, 0.78), n(12, 'A2', 1.2, 0.84), n(14, 'G#2', 1.2, 0.78),
        n(16, 'D3', 1.2, 0.88), n(18, 'A2', 1.2, 0.78), n(20, 'D3', 1.2, 0.84), n(22, 'F3', 1.2, 0.8),
        n(24, 'A2', 1.2, 0.86), n(26, 'E3', 1.2, 0.78), n(28, 'A2', 1.2, 0.84), n(30, 'E2', 1.2, 0.76),
        n(32, 'E2', 1.2, 0.85), n(34, 'G#2', 1.2, 0.8), n(36, 'A2', 1.2, 0.85), n(38, 'B2', 1.2, 0.82),
        n(40, 'C3', 1.2, 0.88), n(42, 'G2', 1.2, 0.78), n(44, 'C3', 1.2, 0.84), n(46, 'E3', 1.2, 0.78),
        n(48, 'D3', 1.2, 0.88), n(50, 'F3', 1.2, 0.82), n(52, 'E3', 1.2, 0.85), n(54, 'C3', 1.2, 0.8),
        n(56, 'B2', 1.2, 0.84), n(58, 'E2', 1.2, 0.82), n(60, 'A2', 1.5, 0.88), n(62, 'E2', 1, 0.76),
      ],
    },
    {
      instrument: 'wood',
      gain: 0.13,
      notes: [
        n(0, 'E5', 0.35, 0.55), n(4, 'E5', 0.35, 0.55), n(7, 'A5', 0.35, 0.45),
        n(8, 'E5', 0.35, 0.55), n(12, 'E5', 0.35, 0.55),
        n(16, 'E5', 0.35, 0.55), n(20, 'E5', 0.35, 0.55), n(23, 'A5', 0.35, 0.45),
        n(24, 'E5', 0.35, 0.55), n(28, 'E5', 0.35, 0.55),
        n(32, 'E5', 0.35, 0.55), n(36, 'E5', 0.35, 0.55),
        n(40, 'E5', 0.35, 0.55), n(44, 'E5', 0.35, 0.55),
        n(48, 'E5', 0.35, 0.55), n(52, 'E5', 0.35, 0.55),
        n(56, 'E5', 0.35, 0.55), n(60, 'A5', 0.35, 0.6), n(62, 'E5', 0.35, 0.45),
      ],
    },
  ],
}

const storeTrack: MusicTrack = {
  id: 'store',
  name: '夜间便利店',
  bpm: 98,
  stepsPerBeat: 2,
  lengthSteps: 64,
  swing: 0.15,
  voices: [
    {
      instrument: 'celesta',
      gain: 0.28,
      notes: [
        n(0, 'G4', 1.5, 0.8), n(2, 'Bb4', 1.5, 0.86), n(4, 'Eb5', 2, 0.92), n(6, 'D5', 1.5, 0.84),
        n(8, 'C5', 2, 0.86), n(10, 'Bb4', 1.5, 0.8), n(12, 'G4', 2.5, 0.78),
        n(16, 'F4', 1.5, 0.8), n(18, 'Ab4', 1.5, 0.85), n(20, 'C5', 1.5, 0.88), n(22, 'Bb4', 1.5, 0.84),
        n(24, 'G4', 3, 0.82), n(28, 'Bb4', 1.5, 0.76), n(30, 'C5', 1.5, 0.8),
        n(32, 'Eb5', 1.5, 0.9), n(34, 'F5', 1.5, 0.94), n(36, 'G5', 2, 0.96), n(38, 'F5', 1.5, 0.88),
        n(40, 'Eb5', 1.5, 0.88), n(42, 'C5', 1.5, 0.84), n(44, 'Bb4', 2.5, 0.82),
        n(48, 'Ab4', 1.5, 0.84), n(50, 'C5', 1.5, 0.88), n(52, 'Bb4', 1.5, 0.84), n(54, 'G4', 1.5, 0.8),
        n(56, 'F4', 2, 0.82), n(58, 'D4', 1.5, 0.78), n(60, 'Eb4', 3, 0.84),
      ],
    },
    {
      instrument: 'epiano',
      gain: 0.24,
      notes: [
        ch(0, ['Eb3', 'G3', 'Bb3', 'D4'], 6.5, 0.76),
        ch(8, ['C3', 'G3', 'Bb3', 'Eb4'], 6.5, 0.74),
        ch(16, ['F3', 'Ab3', 'C4', 'Eb4', 'G4'], 6.5, 0.75),
        ch(24, ['Ab3', 'C4', 'D4', 'F4'], 6.5, 0.74),
        ch(32, ['Eb3', 'G3', 'Bb3', 'D4'], 6.5, 0.76),
        ch(40, ['C3', 'G3', 'Bb3', 'Eb4'], 6.5, 0.74),
        ch(48, ['F3', 'Ab3', 'C4', 'Eb4'], 6.5, 0.75),
        ch(56, ['Bb3', 'D4', 'Eb4', 'G4'], 3.5, 0.74),
        ch(60, ['Ab3', 'C4', 'D4', 'F4'], 3.5, 0.74),
      ],
    },
    {
      instrument: 'bass',
      gain: 0.3,
      notes: [
        n(0, 'Eb2', 3, 0.86), n(4, 'Bb2', 2, 0.74), n(6, 'G2', 1.5, 0.7),
        n(8, 'C3', 3, 0.85), n(12, 'G2', 2.5, 0.75),
        n(16, 'F2', 3, 0.86), n(20, 'C3', 2.5, 0.76),
        n(24, 'Bb2', 3, 0.86), n(28, 'F2', 2.5, 0.76),
        n(32, 'Eb2', 3, 0.86), n(36, 'Bb2', 2.5, 0.76),
        n(40, 'C3', 3, 0.85), n(44, 'G2', 2.5, 0.74),
        n(48, 'F2', 3, 0.86), n(52, 'C3', 2.5, 0.76),
        n(56, 'Bb2', 2.5, 0.84), n(60, 'Bb2', 2.5, 0.8),
      ],
    },
    {
      instrument: 'pad',
      gain: 0.14,
      notes: [
        ch(0, ['Bb3', 'Eb4', 'G4'], 14, 0.65),
        ch(16, ['C4', 'Eb4', 'Ab4'], 14, 0.65),
        ch(32, ['Bb3', 'Eb4', 'G4'], 14, 0.65),
        ch(48, ['Ab3', 'C4', 'F4'], 14, 0.65),
      ],
    },
  ],
}

const endingTrack: MusicTrack = {
  id: 'ending',
  name: '猫碗团圆',
  bpm: 92,
  stepsPerBeat: 2,
  lengthSteps: 64,
  swing: 0.08,
  voices: [
    {
      instrument: 'celesta',
      gain: 0.3,
      notes: [
        n(0, 'C5', 2, 0.85), n(2, 'F5', 2, 0.92), n(4, 'E5', 2, 0.88), n(6, 'C5', 2, 0.82),
        n(8, 'D5', 2.5, 0.86), n(12, 'A4', 3, 0.8),
        n(16, 'Bb4', 2, 0.84), n(18, 'D5', 2, 0.88), n(20, 'C5', 2, 0.86), n(22, 'A4', 2, 0.82),
        n(24, 'G4', 4, 0.84), n(28, 'A4', 2, 0.76), n(30, 'C5', 2, 0.8),
        n(32, 'A4', 1.5, 0.82), n(34, 'C5', 1.5, 0.88), n(36, 'F5', 2.5, 0.94), n(39, 'G5', 1.5, 0.88),
        n(40, 'A5', 2, 0.92), n(42, 'G5', 2, 0.86), n(44, 'F5', 3, 0.88),
        n(48, 'D5', 2, 0.86), n(50, 'F5', 2, 0.9), n(52, 'E5', 2, 0.86), n(54, 'C5', 2, 0.82),
        n(56, 'A4', 2, 0.82), n(58, 'G4', 2, 0.78), n(60, 'F4', 3.5, 0.85),
      ],
    },
    {
      instrument: 'epiano',
      gain: 0.22,
      notes: [
        n(0, 'F3', 1.5, 0.7), n(2, 'A3', 1.5, 0.72), n(4, 'C4', 1.5, 0.75), n(6, 'E4', 1.5, 0.72),
        n(8, 'D3', 1.5, 0.7), n(10, 'F3', 1.5, 0.72), n(12, 'A3', 1.5, 0.74), n(14, 'C4', 1.5, 0.72),
        n(16, 'G3', 1.5, 0.7), n(18, 'Bb3', 1.5, 0.72), n(20, 'D4', 1.5, 0.74), n(22, 'F4', 1.5, 0.72),
        n(24, 'C3', 1.5, 0.7), n(26, 'G3', 1.5, 0.72), n(28, 'Bb3', 1.5, 0.74), n(30, 'E4', 1.5, 0.72),
        n(32, 'F3', 1.5, 0.72), n(34, 'A3', 1.5, 0.74), n(36, 'C4', 1.5, 0.76), n(38, 'E4', 1.5, 0.74),
        n(40, 'D3', 1.5, 0.72), n(42, 'A3', 1.5, 0.74), n(44, 'C4', 1.5, 0.76), n(46, 'F4', 1.5, 0.74),
        n(48, 'Bb2', 1.5, 0.72), n(50, 'F3', 1.5, 0.74), n(52, 'C4', 1.5, 0.76), n(54, 'E4', 1.5, 0.74),
        n(56, 'G3', 1.5, 0.7), n(58, 'C4', 1.5, 0.72), n(60, 'F3', 3, 0.75),
      ],
    },
    {
      instrument: 'pad',
      gain: 0.16,
      notes: [
        ch(0, ['F3', 'A3', 'C4'], 14, 0.7),
        ch(16, ['G3', 'Bb3', 'D4'], 14, 0.7),
        ch(32, ['F3', 'A3', 'C4'], 14, 0.7),
        ch(48, ['Bb3', 'D4', 'F4'], 7, 0.7),
        ch(56, ['G3', 'C4', 'E4'], 7, 0.7),
      ],
    },
    {
      instrument: 'bass',
      gain: 0.28,
      notes: [
        n(0, 'F2', 7, 0.85),
        n(8, 'D2', 7, 0.84),
        n(16, 'G2', 7, 0.84),
        n(24, 'C2', 7, 0.85),
        n(32, 'F2', 7, 0.86),
        n(40, 'D2', 7, 0.84),
        n(48, 'Bb2', 7, 0.85),
        n(56, 'C2', 7, 0.84),
      ],
    },
  ],
}

export const tracks: Record<TrackId, MusicTrack> = {
  home: homeTrack,
  lounge: loungeTrack,
  kitchen: kitchenTrack,
  balcony: balconyTrack,
  garden: gardenTrack,
  store: storeTrack,
  ending: endingTrack,
}

export function validateTrack(track: MusicTrack) {
  if (track.bpm <= 0 || track.stepsPerBeat <= 0 || track.lengthSteps <= 0) {
    throw new Error(`Track ${track.id} has invalid tempo or length`)
  }
  if (track.voices.length === 0) {
    throw new Error(`Track ${track.id} has no voices`)
  }
  for (const voice of track.voices) {
    if (voice.gain <= 0 || voice.gain > 1) {
      throw new Error(`Track ${track.id} voice ${voice.instrument} has invalid gain`)
    }
    for (const note of voice.notes) {
      if (note.step < 0 || note.step >= track.lengthSteps) {
        throw new Error(`Track ${track.id} note step out of bounds: ${note.step}`)
      }
      if (note.duration <= 0) {
        throw new Error(`Track ${track.id} note duration must be positive`)
      }
      if (note.velocity !== undefined && (note.velocity <= 0 || note.velocity > 1)) {
        throw new Error(`Track ${track.id} note velocity out of range: ${note.velocity}`)
      }
      const pitches = typeof note.pitch === 'number' ? [note.pitch] : note.pitch
      if (pitches.length === 0) {
        throw new Error(`Track ${track.id} chord cannot be empty`)
      }
      for (const midi of pitches) {
        if (!Number.isFinite(midi) || midi < 36 || midi > 96) {
          throw new Error(`Track ${track.id} MIDI pitch out of range [36, 96]: ${midi}`)
        }
      }
    }
  }
}

export function validateTracks() {
  for (const track of Object.values(tracks)) {
    validateTrack(track)
  }
  for (const [id, url] of Object.entries(trackFiles)) {
    if (url !== undefined && url.trim().length === 0) {
      throw new Error(`Track ${id} has an empty audio file path`)
    }
  }
}
