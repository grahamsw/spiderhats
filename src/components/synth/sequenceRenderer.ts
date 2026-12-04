import * as Tone from 'tone'
import { MoogSynth, DEFAULT_MOOG_PARAMS } from './MoogSynth'
import type { SequenceRecord } from './sequenceStorage'

export function audioBufferToWav(audioBuffer: AudioBuffer): Blob {
  const numChannels = audioBuffer.numberOfChannels
  const sampleRate = audioBuffer.sampleRate
  const numFrames = audioBuffer.length
  const bytesPerSample = 2
  const blockAlign = numChannels * bytesPerSample
  const byteRate = sampleRate * blockAlign
  const dataSize = numFrames * blockAlign
  const buffer = new ArrayBuffer(44 + dataSize)
  const view = new DataView(buffer)

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i))
    }
  }

  writeString(0, 'RIFF')
  view.setUint32(4, 36 + dataSize, true)
  writeString(8, 'WAVE')
  writeString(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, numChannels, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, byteRate, true)
  view.setUint16(32, blockAlign, true)
  view.setUint16(34, 16, true)
  writeString(36, 'data')
  view.setUint32(40, dataSize, true)

  const channels: Float32Array[] = []
  for (let ch = 0; ch < numChannels; ch++) {
    channels.push(audioBuffer.getChannelData(ch))
  }

  let offset = 44
  for (let i = 0; i < numFrames; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, channels[ch]?.[i] ?? 0))
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true)
      offset += 2
    }
  }

  return new Blob([buffer], { type: 'audio/wav' })
}

export async function renderSequenceToWavBlob(sequence: SequenceRecord): Promise<Blob> {
  const bpm = Math.max(30, Math.min(300, Number(sequence.bpm) || 120))
  const bars = Math.max(1, Number(sequence.bars) || 2)
  const secondsPerBeat = 60 / bpm
  const notes = Array.isArray(sequence.notes) ? sequence.notes : []

  const settings = sequence.settings || { synthType: 'poly' }
  const synthType = settings.synthType === 'moog' ? 'moog' : 'poly'
  const polyParams = settings.polyParams || {}
  const moogParams = { ...DEFAULT_MOOG_PARAMS, ...(settings.moogParams || {}) }
  const modulators = settings.modulators || {}
  const effects = settings.effects || {}

  const lastNoteEndBeat = notes.reduce(
    (max, n) => Math.max(max, (Number(n.startBeat) || 0) + (Number(n.durationBeats) || 0.25)),
    0
  )
  const maxNoteEndBeat = lastNoteEndBeat > 0 ? Math.ceil(lastNoteEndBeat / 4) * 4 : bars * 4

  const leadIn = 0.03
  const musicalDuration = maxNoteEndBeat * secondsPerBeat
  const releaseSec = synthType === 'moog' ? moogParams.ampRelease ?? 0.25 : polyParams.envRelease ?? 1
  const reverbMix = effects.reverbMix ?? 0.2
  const tailSec = Math.min(5.0, Math.max(0.4, releaseSec + (reverbMix > 0.01 ? 2.4 : 0.25)))
  const totalDuration = leadIn + musicalDuration + tailSec

  const toneBuffer = await Tone.Offline(async () => {
    const masterVolume = new Tone.Volume(effects.volume ?? -10).toDestination()
    const fxChannel = new Tone.Channel()
    fxChannel.connect(masterVolume)

    const tremoloDepth = modulators.tremoloDepth ?? 0
    const tremoloRate = modulators.tremoloRate ?? 5
    const tremoloGain = new Tone.Gain(1)
    if (tremoloDepth > 0) {
      const tremoloLFO = new Tone.LFO({
        frequency: tremoloRate,
        type: 'triangle',
        min: 1 - tremoloDepth / 100,
        max: 1
      }).start(0)
      tremoloLFO.connect(tremoloGain.gain)
    }

    const vibratoEffect = new Tone.Vibrato({
      maxDelay: 0.005,
      frequency: modulators.vibratoRate ?? 5,
      depth: (modulators.vibratoDepth ?? 0) / 100,
      type: 'sine'
    })

    const fxEntry = vibratoEffect
    if (reverbMix > 0.005) {
      const reverbEffect = new Tone.Reverb({
        decay: 3,
        wet: reverbMix
      })
      await reverbEffect.ready
      vibratoEffect.chain(reverbEffect, tremoloGain, fxChannel)
    } else {
      vibratoEffect.chain(tremoloGain, fxChannel)
    }

    const sortedNotes = [...notes].sort((a, b) => a.startBeat - b.startBeat)

    if (synthType === 'moog') {
      const moog = new MoogSynth(moogParams, 6)
      moog.connect(fxEntry)

      for (const item of sortedNotes) {
        const startSec = leadIn + (Number(item.startBeat) || 0) * secondsPerBeat
        const durSec = Math.max(0.03, (Number(item.durationBeats) || 0.25) * secondsPerBeat)
        moog.triggerAttackRelease(item.note, durSec, startSec)
      }
    } else {
      const osc1Type = (polyParams.osc1Waveform || 'sine') as any
      const osc2Type = (polyParams.osc2Waveform || 'sine') as any
      const env = {
        attack: polyParams.envAttack ?? 0.1,
        decay: polyParams.envDecay ?? 0.2,
        sustain: polyParams.envSustain ?? 0.5,
        release: polyParams.envRelease ?? 1
      }

      const poly1 = new Tone.PolySynth(Tone.Synth, {
        oscillator: {
          type: osc1Type,
          ...(osc1Type === 'pulse' && { width: polyParams.osc1PulseWidth ?? 0.5 })
        },
        envelope: env
      })

      const poly2 = new Tone.PolySynth(Tone.Synth, {
        oscillator: {
          type: osc2Type,
          ...(osc2Type === 'pulse' && { width: polyParams.osc2PulseWidth ?? 0.5 })
        },
        envelope: env
      })
      poly2.set({ detune: polyParams.osc2Detune ?? 10 })

      poly1.connect(fxEntry)
      poly2.connect(fxEntry)

      for (const item of sortedNotes) {
        const startSec = leadIn + (Number(item.startBeat) || 0) * secondsPerBeat
        const durSec = Math.max(0.03, (Number(item.durationBeats) || 0.25) * secondsPerBeat)
        poly1.triggerAttackRelease(item.note, durSec, startSec)
        poly2.triggerAttackRelease(item.note, durSec, startSec)
      }
    }
  }, totalDuration)

  const rawBuffer = toneBuffer.get()
  if (!rawBuffer) {
    throw new Error('Offline audio render produced an empty buffer.')
  }
  return audioBufferToWav(rawBuffer)
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
