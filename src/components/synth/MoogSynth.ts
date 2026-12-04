import * as Tone from 'tone'

export type MoogRangeLabel = "32'" | "16'" | "8'" | "4'" | "2'"
export type MoogWaveform = 'triangle' | 'sawtooth' | 'square' | 'pulse'
export type MoogNoiseType = 'pink' | 'white'
export type MoogPolyMode = 'poly' | 'mono'

export interface MoogParams {
  polyMode: MoogPolyMode

  osc1Range: MoogRangeLabel
  osc1Waveform: MoogWaveform
  osc1Level: number

  osc2Range: MoogRangeLabel
  osc2Waveform: MoogWaveform
  osc2Detune: number
  osc2Level: number

  osc3Range: MoogRangeLabel
  osc3Waveform: MoogWaveform
  osc3Detune: number
  osc3Level: number

  noiseType: MoogNoiseType
  noiseLevel: number

  drive: number
  glide: number

  filterCutoff: number
  filterResonance: number
  filterContour: number
  filterAttack: number
  filterDecay: number
  filterSustain: number

  ampAttack: number
  ampDecay: number
  ampSustain: number
  ampRelease: number
}

export const MOOG_RANGES: Array<{ label: MoogRangeLabel; octaves: number }> = [
  { label: "32'", octaves: -2 },
  { label: "16'", octaves: -1 },
  { label: "8'", octaves: 0 },
  { label: "4'", octaves: 1 },
  { label: "2'", octaves: 2 }
]

export const MOOG_WAVEFORMS: MoogWaveform[] = ['triangle', 'sawtooth', 'square', 'pulse']

export const DEFAULT_MOOG_PARAMS: MoogParams = {
  polyMode: 'poly',

  osc1Range: "16'",
  osc1Waveform: 'sawtooth',
  osc1Level: 0.85,

  osc2Range: "16'",
  osc2Waveform: 'sawtooth',
  osc2Detune: 9,
  osc2Level: 0.75,

  osc3Range: "32'",
  osc3Waveform: 'square',
  osc3Detune: -7,
  osc3Level: 0.45,

  noiseType: 'pink',
  noiseLevel: 0.05,

  drive: 0.25,
  glide: 0.04,

  filterCutoff: 900,
  filterResonance: 4.5,
  filterContour: 2.8,
  filterAttack: 0.01,
  filterDecay: 0.35,
  filterSustain: 0.25,

  ampAttack: 0.01,
  ampDecay: 0.3,
  ampSustain: 0.75,
  ampRelease: 0.25
}

export const MOOG_PRESETS: Record<string, MoogParams> = {
  'Fat Bass': {
    ...DEFAULT_MOOG_PARAMS,
    polyMode: 'mono'
  },
  'Poly Brass': {
    polyMode: 'poly',
    osc1Range: "8'",
    osc1Waveform: 'sawtooth',
    osc1Level: 0.8,
    osc2Range: "8'",
    osc2Waveform: 'sawtooth',
    osc2Detune: 14,
    osc2Level: 0.8,
    osc3Range: "16'",
    osc3Waveform: 'sawtooth',
    osc3Detune: -10,
    osc3Level: 0.5,
    noiseType: 'pink',
    noiseLevel: 0.04,
    drive: 0.2,
    glide: 0.02,
    filterCutoff: 420,
    filterResonance: 2.5,
    filterContour: 3.0,
    filterAttack: 0.12,
    filterDecay: 0.6,
    filterSustain: 0.55,
    ampAttack: 0.09,
    ampDecay: 0.4,
    ampSustain: 0.85,
    ampRelease: 0.45
  },
  'Funky Lead': {
    polyMode: 'mono',
    osc1Range: "8'",
    osc1Waveform: 'sawtooth',
    osc1Level: 0.85,
    osc2Range: "8'",
    osc2Waveform: 'square',
    osc2Detune: 12,
    osc2Level: 0.65,
    osc3Range: "4'",
    osc3Waveform: 'triangle',
    osc3Detune: -8,
    osc3Level: 0.3,
    noiseType: 'white',
    noiseLevel: 0.03,
    drive: 0.35,
    glide: 0.07,
    filterCutoff: 650,
    filterResonance: 6.5,
    filterContour: 3.6,
    filterAttack: 0.01,
    filterDecay: 0.22,
    filterSustain: 0.15,
    ampAttack: 0.01,
    ampDecay: 0.25,
    ampSustain: 0.8,
    ampRelease: 0.18
  },
  'Warm Pad': {
    polyMode: 'poly',
    osc1Range: "8'",
    osc1Waveform: 'sawtooth',
    osc1Level: 0.75,
    osc2Range: "8'",
    osc2Waveform: 'triangle',
    osc2Detune: 16,
    osc2Level: 0.7,
    osc3Range: "16'",
    osc3Waveform: 'sawtooth',
    osc3Detune: -14,
    osc3Level: 0.45,
    noiseType: 'pink',
    noiseLevel: 0.06,
    drive: 0.15,
    glide: 0.03,
    filterCutoff: 520,
    filterResonance: 2.0,
    filterContour: 2.2,
    filterAttack: 0.45,
    filterDecay: 0.9,
    filterSustain: 0.6,
    ampAttack: 0.35,
    ampDecay: 0.6,
    ampSustain: 0.85,
    ampRelease: 1.1
  },
  'Sub Drone': {
    polyMode: 'mono',
    osc1Range: "32'",
    osc1Waveform: 'triangle',
    osc1Level: 1.0,
    osc2Range: "32'",
    osc2Waveform: 'sawtooth',
    osc2Detune: 6,
    osc2Level: 0.65,
    osc3Range: "16'",
    osc3Waveform: 'square',
    osc3Detune: -6,
    osc3Level: 0.35,
    noiseType: 'pink',
    noiseLevel: 0.08,
    drive: 0.45,
    glide: 0.18,
    filterCutoff: 280,
    filterResonance: 5.0,
    filterContour: 1.8,
    filterAttack: 0.25,
    filterDecay: 1.1,
    filterSustain: 0.4,
    ampAttack: 0.2,
    ampDecay: 0.8,
    ampSustain: 0.9,
    ampRelease: 0.9
  },
  'Acid Squelch': {
    polyMode: 'mono',
    osc1Range: "16'",
    osc1Waveform: 'sawtooth',
    osc1Level: 0.9,
    osc2Range: "16'",
    osc2Waveform: 'pulse',
    osc2Detune: 5,
    osc2Level: 0.5,
    osc3Range: "8'",
    osc3Waveform: 'sawtooth',
    osc3Detune: -5,
    osc3Level: 0.2,
    noiseType: 'white',
    noiseLevel: 0.02,
    drive: 0.65,
    glide: 0.09,
    filterCutoff: 260,
    filterResonance: 13.5,
    filterContour: 4.4,
    filterAttack: 0.005,
    filterDecay: 0.18,
    filterSustain: 0.05,
    ampAttack: 0.005,
    ampDecay: 0.22,
    ampSustain: 0.6,
    ampRelease: 0.12
  }
}

const rangeToOctaves = (rangeLabel: MoogRangeLabel): number => {
  const found = MOOG_RANGES.find((r) => r.label === rangeLabel)
  return found ? found.octaves : 0
}

const computeFilterContourHz = (params: MoogParams): number => {
  const cutoff = Math.max(40, params.filterCutoff)
  const octaves = Math.max(0, params.filterContour)
  const target = Math.min(18000, cutoff * Math.pow(2, octaves))
  return Math.max(0, target - cutoff)
}

const makeSaturationCurve = (drive: number): Float32Array => {
  const samples = 1024
  const curve = new Float32Array(samples)
  const k = 1 + drive * 12
  const norm = Math.tanh(k)
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / (samples - 1) - 1
    const shaped = Math.tanh(k * (x + 0.04 * drive * x * x)) / norm
    curve[i] = Math.max(-1, Math.min(1, shaped))
  }
  return curve
}

class MoogVoice {
  params: MoogParams
  currentNote: string | null = null
  active = false
  lastUsed = 0
  releasedAt = 0

  private osc1: Tone.OmniOscillator<any>
  private osc2: Tone.OmniOscillator<any>
  private osc3: Tone.OmniOscillator<any>

  private osc1Gain: Tone.Gain
  private osc2Gain: Tone.Gain
  private osc3Gain: Tone.Gain
  private noiseGain: Tone.Gain
  private mixerSum: Tone.Gain

  private driveShaper: Tone.WaveShaper
  private filter: Tone.Filter
  private filterEnv: Tone.Envelope
  private filterEnvDepth: Tone.Gain

  private vca: Tone.Gain
  private ampEnv: Tone.Envelope

  constructor(
    params: MoogParams,
    sharedNoise: Tone.Noise,
    sharedDriftLfo: Tone.LFO,
    saturationCurve: Float32Array
  ) {
    this.params = params

    this.osc1 = this._createOscillator(params.osc1Waveform, 0)
    this.osc2 = this._createOscillator(params.osc2Waveform, params.osc2Detune)
    this.osc3 = this._createOscillator(params.osc3Waveform, params.osc3Detune)

    this.osc1Gain = new Tone.Gain(params.osc1Level * 0.38)
    this.osc2Gain = new Tone.Gain(params.osc2Level * 0.38)
    this.osc3Gain = new Tone.Gain(params.osc3Level * 0.38)
    this.noiseGain = new Tone.Gain(params.noiseLevel * 0.28)
    this.mixerSum = new Tone.Gain(1)

    this.driveShaper = new Tone.WaveShaper(saturationCurve, 1024)
    this.driveShaper.oversample = '2x'

    this.filter = new Tone.Filter({
      type: 'lowpass',
      rolloff: -24,
      frequency: params.filterCutoff,
      Q: params.filterResonance
    })

    this.filterEnv = new Tone.Envelope({
      attack: Math.max(0.003, params.filterAttack),
      decay: Math.max(0.01, params.filterDecay),
      sustain: params.filterSustain,
      release: Math.max(0.01, params.filterDecay),
      attackCurve: 'exponential',
      decayCurve: 'exponential',
      releaseCurve: 'exponential'
    })
    this.filterEnvDepth = new Tone.Gain(computeFilterContourHz(params))
    this.filterEnv.connect(this.filterEnvDepth)
    this.filterEnvDepth.connect(this.filter.frequency)

    this.vca = new Tone.Gain(0)
    this.ampEnv = new Tone.Envelope({
      attack: Math.max(0.003, params.ampAttack),
      decay: Math.max(0.01, params.ampDecay),
      sustain: params.ampSustain,
      release: Math.max(0.01, params.ampRelease),
      attackCurve: 'linear',
      decayCurve: 'exponential',
      releaseCurve: 'exponential'
    })
    this.ampEnv.connect(this.vca.gain)

    sharedNoise.connect(this.noiseGain)
    sharedDriftLfo.connect(this.osc2.detune)

    this.osc1.connect(this.osc1Gain)
    this.osc2.connect(this.osc2Gain)
    this.osc3.connect(this.osc3Gain)

    this.osc1Gain.connect(this.mixerSum)
    this.osc2Gain.connect(this.mixerSum)
    this.osc3Gain.connect(this.mixerSum)
    this.noiseGain.connect(this.mixerSum)

    this.mixerSum.chain(this.driveShaper, this.filter, this.vca)

    this.osc1.start()
    this.osc2.start()
    this.osc3.start()
  }

  private _createOscillator(waveform: MoogWaveform, detuneCents: number): Tone.OmniOscillator<any> {
    const options: any = {
      type: waveform,
      detune: detuneCents
    }
    if (waveform === 'pulse') {
      options.width = 0.25
    }
    return new Tone.OmniOscillator(options)
  }

  connect(destination: Tone.InputNode): void {
    this.vca.connect(destination)
  }

  setPitch(note: string, time?: number, glideTime = 0): void {
    const t = time !== undefined ? time : Tone.now()
    const baseFreq = Tone.Frequency(note).toFrequency()
    const f1 = baseFreq * Math.pow(2, rangeToOctaves(this.params.osc1Range))
    const f2 = baseFreq * Math.pow(2, rangeToOctaves(this.params.osc2Range))
    const f3 = baseFreq * Math.pow(2, rangeToOctaves(this.params.osc3Range))

    if (glideTime > 0.002 && this.currentNote !== null) {
      this.osc1.frequency.rampTo(f1, glideTime, t)
      this.osc2.frequency.rampTo(f2, glideTime, t)
      this.osc3.frequency.rampTo(f3, glideTime, t)
    } else {
      this.osc1.frequency.setValueAtTime(f1, t)
      this.osc2.frequency.setValueAtTime(f2, t)
      this.osc3.frequency.setValueAtTime(f3, t)
    }
    this.currentNote = note
  }

  triggerAttack(note: string, time?: number, glideTime = 0): void {
    const t = time !== undefined ? time : Tone.now()
    this.setPitch(note, t, glideTime)
    this.active = true
    this.filterEnv.triggerAttack(t)
    this.ampEnv.triggerAttack(t)
  }

  triggerRelease(time?: number): void {
    const t = time !== undefined ? time : Tone.now()
    this.active = false
    this.filterEnv.triggerRelease(t)
    this.ampEnv.triggerRelease(t)
  }

  triggerAttackRelease(note: string, duration: Tone.Unit.Time, time?: number, glideTime = 0): void {
    const t = time !== undefined ? time : Tone.now()
    const durSec = Tone.Time(duration).toSeconds()
    this.setPitch(note, t, glideTime)
    this.filterEnv.triggerAttackRelease(durSec, t)
    this.ampEnv.triggerAttackRelease(durSec, t)
  }

  updateParams(prev: MoogParams, p: MoogParams, saturationCurve: Float32Array | null): void {
    this.params = p

    if (p.osc1Waveform !== prev.osc1Waveform) {
      this.osc1.type = p.osc1Waveform as any
      if (p.osc1Waveform === 'pulse' && (this.osc1 as any).width) {
        ;(this.osc1 as any).width.value = 0.25
      }
    }
    if (p.osc2Waveform !== prev.osc2Waveform) {
      this.osc2.type = p.osc2Waveform as any
      if (p.osc2Waveform === 'pulse' && (this.osc2 as any).width) {
        ;(this.osc2 as any).width.value = 0.25
      }
    }
    if (p.osc3Waveform !== prev.osc3Waveform) {
      this.osc3.type = p.osc3Waveform as any
      if (p.osc3Waveform === 'pulse' && (this.osc3 as any).width) {
        ;(this.osc3 as any).width.value = 0.25
      }
    }

    if (
      this.currentNote &&
      (p.osc1Range !== prev.osc1Range ||
        p.osc2Range !== prev.osc2Range ||
        p.osc3Range !== prev.osc3Range)
    ) {
      this.setPitch(this.currentNote, Tone.now(), 0.02)
    }

    this.osc2.detune.rampTo(p.osc2Detune, 0.02)
    this.osc3.detune.rampTo(p.osc3Detune, 0.02)

    this.osc1Gain.gain.rampTo(p.osc1Level * 0.38, 0.02)
    this.osc2Gain.gain.rampTo(p.osc2Level * 0.38, 0.02)
    this.osc3Gain.gain.rampTo(p.osc3Level * 0.38, 0.02)
    this.noiseGain.gain.rampTo(p.noiseLevel * 0.28, 0.02)

    if (saturationCurve) {
      this.driveShaper.curve = saturationCurve
    }

    this.filter.frequency.rampTo(Math.max(40, Math.min(16000, p.filterCutoff)), 0.02)
    this.filter.Q.rampTo(Math.max(0.1, Math.min(18, p.filterResonance)), 0.02)
    this.filterEnvDepth.gain.rampTo(computeFilterContourHz(p), 0.02)

    this.filterEnv.attack = Math.max(0.003, p.filterAttack)
    this.filterEnv.decay = Math.max(0.01, p.filterDecay)
    this.filterEnv.sustain = p.filterSustain
    this.filterEnv.release = Math.max(0.01, p.filterDecay)

    this.ampEnv.attack = Math.max(0.003, p.ampAttack)
    this.ampEnv.decay = Math.max(0.01, p.ampDecay)
    this.ampEnv.sustain = p.ampSustain
    this.ampEnv.release = Math.max(0.01, p.ampRelease)
  }

  dispose(): void {
    this.osc1.dispose()
    this.osc2.dispose()
    this.osc3.dispose()
    this.osc1Gain.dispose()
    this.osc2Gain.dispose()
    this.osc3Gain.dispose()
    this.noiseGain.dispose()
    this.mixerSum.dispose()
    this.driveShaper.dispose()
    this.filter.dispose()
    this.filterEnv.dispose()
    this.filterEnvDepth.dispose()
    this.vca.dispose()
    this.ampEnv.dispose()
  }
}

export class MoogSynth {
  private params: MoogParams
  private maxVoices: number
  private heldNotes: string[] = []
  private _usageCounter = 0

  private noise: Tone.Noise
  private driftLfo: Tone.LFO
  private busGain: Tone.Gain
  private output: Tone.Limiter
  private voices: MoogVoice[] = []

  constructor(initialParams: Partial<MoogParams> = {}, maxVoices = 6) {
    this.params = { ...DEFAULT_MOOG_PARAMS, ...initialParams }
    this.maxVoices = maxVoices

    this.noise = new Tone.Noise(this.params.noiseType).start()
    this.driftLfo = new Tone.LFO({
      frequency: 0.17,
      min: -2.2,
      max: 2.2,
      type: 'sine'
    }).start()

    this.busGain = new Tone.Gain(this.params.polyMode === 'poly' ? 0.65 : 1.0)
    this.output = new Tone.Limiter(-1)
    this.busGain.connect(this.output)

    const initialCurve = makeSaturationCurve(this.params.drive)
    for (let i = 0; i < this.maxVoices; i++) {
      const voice = new MoogVoice(this.params, this.noise, this.driftLfo, initialCurve)
      voice.connect(this.busGain)
      this.voices.push(voice)
    }
  }

  connect(destination: Tone.InputNode): this {
    this.output.connect(destination)
    return this
  }

  disconnect(): this {
    this.output.disconnect()
    return this
  }

  private _allocatePolyVoice(note: string): MoogVoice {
    const sameNote = this.voices.find((v) => v.active && v.currentNote === note)
    if (sameNote) return sameNote

    const inactive = this.voices
      .filter((v) => !v.active)
      .sort((a, b) => a.releasedAt - b.releasedAt)
    if (inactive.length > 0 && inactive[0]) return inactive[0]

    return this.voices.slice().sort((a, b) => a.lastUsed - b.lastUsed)[0]!
  }

  triggerAttack(note: string, time?: number): void {
    const t = time !== undefined ? time : Tone.now()

    if (this.params.polyMode === 'mono') {
      const wasPlaying = this.heldNotes.length > 0
      this.heldNotes = this.heldNotes.filter((n) => n !== note)
      this.heldNotes.push(note)
      const glideTime = wasPlaying ? this.params.glide : 0
      const voice = this.voices[0]!
      voice.lastUsed = ++this._usageCounter
      voice.triggerAttack(note, t, glideTime)
      return
    }

    const voice = this._allocatePolyVoice(note)
    voice.lastUsed = ++this._usageCounter
    voice.triggerAttack(note, t, 0)
  }

  triggerRelease(note: string, time?: number): void {
    const t = time !== undefined ? time : Tone.now()

    if (this.params.polyMode === 'mono') {
      const voice = this.voices[0]!
      this.heldNotes = this.heldNotes.filter((n) => n !== note)
      if (this.heldNotes.length > 0) {
        const previousNote = this.heldNotes[this.heldNotes.length - 1]
        if (previousNote && previousNote !== voice.currentNote) {
          voice.setPitch(previousNote, t, this.params.glide)
        }
      } else {
        voice.releasedAt = ++this._usageCounter
        voice.triggerRelease(t)
      }
      return
    }

    for (const voice of this.voices) {
      if (voice.active && voice.currentNote === note) {
        voice.releasedAt = ++this._usageCounter
        voice.triggerRelease(t)
      }
    }
  }

  triggerAttackRelease(note: string, duration: Tone.Unit.Time, time?: number): void {
    const t = time !== undefined ? time : Tone.now()
    const durSec = Tone.Time(duration).toSeconds()

    if (this.params.polyMode === 'mono') {
      const voice = this.voices[0]!
      const glideTime = voice.currentNote !== null ? this.params.glide : 0
      voice.lastUsed = ++this._usageCounter
      voice.triggerAttackRelease(note, durSec, t, glideTime)
      return
    }

    const voice = this.voices.slice().sort((a, b) => a.lastUsed - b.lastUsed)[0]!
    voice.lastUsed = ++this._usageCounter
    voice.triggerAttackRelease(note, durSec, t, 0)
  }

  releaseAll(time?: number): void {
    const t = time !== undefined ? time : Tone.now()
    this.heldNotes = []
    for (const voice of this.voices) {
      voice.releasedAt = ++this._usageCounter
      voice.triggerRelease(t)
    }
  }

  updateParams(nextParams: Partial<MoogParams>): void {
    const prev = this.params
    this.params = { ...this.params, ...nextParams }
    const p = this.params

    if (p.polyMode !== prev.polyMode) {
      this.releaseAll()
      this.busGain.gain.rampTo(p.polyMode === 'poly' ? 0.65 : 1.0, 0.03)
    }

    if (p.noiseType !== prev.noiseType) {
      this.noise.type = p.noiseType
    }

    const saturationCurve = p.drive !== prev.drive ? makeSaturationCurve(p.drive) : null
    for (const voice of this.voices) {
      voice.updateParams(prev, p, saturationCurve)
    }
  }

  dispose(): void {
    this.releaseAll()
    for (const voice of this.voices) {
      voice.dispose()
    }
    this.noise.dispose()
    this.driftLfo.dispose()
    this.busGain.dispose()
    this.output.dispose()
  }
}
