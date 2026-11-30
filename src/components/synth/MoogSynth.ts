import * as Tone from 'tone'

export type MoogRangeLabel = "32'" | "16'" | "8'" | "4'" | "2'"
export type MoogWaveform = 'triangle' | 'sawtooth' | 'square' | 'pulse'
export type MoogNoiseType = 'pink' | 'white'

export interface MoogParams {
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
    ...DEFAULT_MOOG_PARAMS
  },
  'Funky Lead': {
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
  'Warm Brass': {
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
  'Sub Drone': {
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

export class MoogSynth {
  private params: MoogParams
  private heldNotes: string[] = []
  private currentNote: string | null = null

  private osc1: Tone.OmniOscillator<any>
  private osc2: Tone.OmniOscillator<any>
  private osc3: Tone.OmniOscillator<any>
  private noise: Tone.Noise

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
  private driftLfo: Tone.LFO
  private output: Tone.Limiter

  constructor(initialParams: Partial<MoogParams> = {}) {
    this.params = { ...DEFAULT_MOOG_PARAMS, ...initialParams }

    this.osc1 = this._createOscillator(this.params.osc1Waveform, 0)
    this.osc2 = this._createOscillator(this.params.osc2Waveform, this.params.osc2Detune)
    this.osc3 = this._createOscillator(this.params.osc3Waveform, this.params.osc3Detune)
    this.noise = new Tone.Noise(this.params.noiseType)

    this.osc1Gain = new Tone.Gain(this.params.osc1Level * 0.38)
    this.osc2Gain = new Tone.Gain(this.params.osc2Level * 0.38)
    this.osc3Gain = new Tone.Gain(this.params.osc3Level * 0.38)
    this.noiseGain = new Tone.Gain(this.params.noiseLevel * 0.28)
    this.mixerSum = new Tone.Gain(1)

    this.driveShaper = new Tone.WaveShaper(makeSaturationCurve(this.params.drive), 1024)
    this.driveShaper.oversample = '2x'

    this.filter = new Tone.Filter({
      type: 'lowpass',
      rolloff: -24,
      frequency: this.params.filterCutoff,
      Q: this.params.filterResonance
    })

    this.filterEnv = new Tone.Envelope({
      attack: Math.max(0.003, this.params.filterAttack),
      decay: Math.max(0.01, this.params.filterDecay),
      sustain: this.params.filterSustain,
      release: Math.max(0.01, this.params.filterDecay),
      attackCurve: 'exponential',
      decayCurve: 'exponential',
      releaseCurve: 'exponential'
    })
    this.filterEnvDepth = new Tone.Gain(this._computeFilterContourHz())
    this.filterEnv.connect(this.filterEnvDepth)
    this.filterEnvDepth.connect(this.filter.frequency)

    this.vca = new Tone.Gain(0)
    this.ampEnv = new Tone.Envelope({
      attack: Math.max(0.003, this.params.ampAttack),
      decay: Math.max(0.01, this.params.ampDecay),
      sustain: this.params.ampSustain,
      release: Math.max(0.01, this.params.ampRelease),
      attackCurve: 'linear',
      decayCurve: 'exponential',
      releaseCurve: 'exponential'
    })
    this.ampEnv.connect(this.vca.gain)

    this.output = new Tone.Limiter(-1)

    this.driftLfo = new Tone.LFO({
      frequency: 0.17,
      min: -2.2,
      max: 2.2,
      type: 'sine'
    })
    this.driftLfo.connect(this.osc2.detune)

    this.osc1.connect(this.osc1Gain)
    this.osc2.connect(this.osc2Gain)
    this.osc3.connect(this.osc3Gain)
    this.noise.connect(this.noiseGain)

    this.osc1Gain.connect(this.mixerSum)
    this.osc2Gain.connect(this.mixerSum)
    this.osc3Gain.connect(this.mixerSum)
    this.noiseGain.connect(this.mixerSum)

    this.mixerSum.chain(this.driveShaper, this.filter, this.vca, this.output)

    this.osc1.start()
    this.osc2.start()
    this.osc3.start()
    this.noise.start()
    this.driftLfo.start()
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

  private _computeFilterContourHz(): number {
    const cutoff = Math.max(40, this.params.filterCutoff)
    const octaves = Math.max(0, this.params.filterContour)
    const target = Math.min(18000, cutoff * Math.pow(2, octaves))
    return Math.max(0, target - cutoff)
  }

  private _setOscillatorsToNote(note: string, glideTime: number): void {
    const baseFreq = Tone.Frequency(note).toFrequency()
    const f1 = baseFreq * Math.pow(2, rangeToOctaves(this.params.osc1Range))
    const f2 = baseFreq * Math.pow(2, rangeToOctaves(this.params.osc2Range))
    const f3 = baseFreq * Math.pow(2, rangeToOctaves(this.params.osc3Range))

    if (glideTime > 0.002 && this.currentNote !== null) {
      this.osc1.frequency.rampTo(f1, glideTime)
      this.osc2.frequency.rampTo(f2, glideTime)
      this.osc3.frequency.rampTo(f3, glideTime)
    } else {
      const now = Tone.now()
      this.osc1.frequency.setValueAtTime(f1, now)
      this.osc2.frequency.setValueAtTime(f2, now)
      this.osc3.frequency.setValueAtTime(f3, now)
    }
    this.currentNote = note
  }

  connect(destination: Tone.InputNode): this {
    this.output.connect(destination)
    return this
  }

  disconnect(): this {
    this.output.disconnect()
    return this
  }

  triggerAttack(note: string): void {
    const wasPlaying = this.heldNotes.length > 0
    this.heldNotes = this.heldNotes.filter((n) => n !== note)
    this.heldNotes.push(note)

    const glideTime = wasPlaying ? this.params.glide : 0
    this._setOscillatorsToNote(note, glideTime)

    const now = Tone.now()
    this.filterEnv.triggerAttack(now)
    this.ampEnv.triggerAttack(now)
  }

  triggerRelease(note: string): void {
    this.heldNotes = this.heldNotes.filter((n) => n !== note)

    if (this.heldNotes.length > 0) {
      const previousNote = this.heldNotes[this.heldNotes.length - 1]
      if (previousNote && previousNote !== this.currentNote) {
        this._setOscillatorsToNote(previousNote, this.params.glide)
      }
    } else {
      const now = Tone.now()
      this.filterEnv.triggerRelease(now)
      this.ampEnv.triggerRelease(now)
    }
  }

  releaseAll(): void {
    this.heldNotes = []
    const now = Tone.now()
    this.filterEnv.triggerRelease(now)
    this.ampEnv.triggerRelease(now)
  }

  updateParams(nextParams: Partial<MoogParams>): void {
    const prev = this.params
    this.params = { ...this.params, ...nextParams }
    const p = this.params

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
      this._setOscillatorsToNote(this.currentNote, 0.02)
    }

    this.osc2.detune.rampTo(p.osc2Detune, 0.02)
    this.osc3.detune.rampTo(p.osc3Detune, 0.02)

    this.osc1Gain.gain.rampTo(p.osc1Level * 0.38, 0.02)
    this.osc2Gain.gain.rampTo(p.osc2Level * 0.38, 0.02)
    this.osc3Gain.gain.rampTo(p.osc3Level * 0.38, 0.02)

    if (p.noiseType !== prev.noiseType) {
      this.noise.type = p.noiseType
    }
    this.noiseGain.gain.rampTo(p.noiseLevel * 0.28, 0.02)

    if (p.drive !== prev.drive) {
      this.driveShaper.curve = makeSaturationCurve(p.drive)
    }

    this.filter.frequency.rampTo(Math.max(40, Math.min(16000, p.filterCutoff)), 0.02)
    this.filter.Q.rampTo(Math.max(0.1, Math.min(18, p.filterResonance)), 0.02)
    this.filterEnvDepth.gain.rampTo(this._computeFilterContourHz(), 0.02)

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
    this.releaseAll()
    this.osc1.dispose()
    this.osc2.dispose()
    this.osc3.dispose()
    this.noise.dispose()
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
    this.driftLfo.dispose()
    this.output.dispose()
  }
}
