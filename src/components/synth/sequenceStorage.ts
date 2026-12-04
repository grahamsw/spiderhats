import type { MoogParams } from './MoogSynth'

const STORAGE_KEY = 'synth_saved_sequences_v1'
export const SEQUENCE_SCHEMA_VERSION = 1

export type QuantizeOptionValue = 'off' | '16' | '8' | '4'

export interface SequenceNote {
  id: string
  note: string
  startBeat: number
  durationBeats: number
}

export interface SynthSettingsSnapshot {
  synthType: 'poly' | 'moog'
  polyParams?: {
    osc1Waveform?: string
    osc1PulseWidth?: number
    osc2Waveform?: string
    osc2PulseWidth?: number
    osc2Detune?: number
    envAttack?: number
    envDecay?: number
    envSustain?: number
    envRelease?: number
  }
  moogParams?: Partial<MoogParams>
  modulators?: {
    vibratoRate?: number
    vibratoDepth?: number
    tremoloRate?: number
    tremoloDepth?: number
  }
  effects?: {
    volume?: number
    reverbMix?: number
  }
}

export interface SequenceRecord {
  version: number
  id: string
  name: string
  bpm: number
  bars: number
  quantize: QuantizeOptionValue
  notes: SequenceNote[]
  settings: SynthSettingsSnapshot | null
  updatedAt: string
}

export const PIANO_ROLL_NOTES: string[] = [
  'C5', 'B4', 'A#4', 'A4', 'G#4', 'G4', 'F#4', 'F4', 'E4', 'D#4', 'D4', 'C#4', 'C4'
]

export const QUANTIZE_OPTIONS: Array<{ label: string; value: QuantizeOptionValue; beats: number }> = [
  { label: 'Off', value: 'off', beats: 0 },
  { label: '1/16', value: '16', beats: 0.25 },
  { label: '1/8', value: '8', beats: 0.5 },
  { label: '1/4', value: '4', beats: 1 }
]

export function quantizeOptionToBeats(quantizeVal: QuantizeOptionValue | number): number {
  if (typeof quantizeVal === 'number') return quantizeVal
  const found = QUANTIZE_OPTIONS.find((q) => q.value === quantizeVal)
  return found ? found.beats : 0.25
}

export function normalizeQuantizeOption(quantizeVal: unknown): QuantizeOptionValue {
  if (quantizeVal === 'off' || quantizeVal === 0) return 'off'
  if (quantizeVal === '16' || quantizeVal === 0.25) return '16'
  if (quantizeVal === '8' || quantizeVal === 0.5) return '8'
  if (quantizeVal === '4' || quantizeVal === 1) return '4'
  return '16'
}

export const BAR_OPTIONS: Array<{ label: string; value: number }> = [
  { label: '2 Bars', value: 2 },
  { label: '4 Bars', value: 4 },
  { label: '8 Bars', value: 8 },
  { label: '16 Bars', value: 16 },
  { label: '32 Bars', value: 32 },
  { label: '64 Bars', value: 64 }
]

export function makeId(prefix = 'seq'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`
}

export function quantizeValue(beats: number, gridBeats: number): number {
  if (!gridBeats || gridBeats <= 0) return Math.round(beats * 1000) / 1000
  return Math.round(beats / gridBeats) * gridBeats
}

export function quantizeNotes(notes: SequenceNote[], gridBeats: number, totalBeats: number): SequenceNote[] {
  if (!gridBeats || gridBeats <= 0) return notes.map((n) => ({ ...n }))
  const minDur = gridBeats
  return notes.map((n) => {
    let startBeat = Math.max(0, quantizeValue(n.startBeat, gridBeats))
    if (startBeat >= totalBeats) {
      startBeat = Math.max(0, totalBeats - minDur)
    }
    let durationBeats = Math.max(minDur, quantizeValue(n.durationBeats, gridBeats))
    if (startBeat + durationBeats > totalBeats) {
      durationBeats = Math.max(minDur, totalBeats - startBeat)
    }
    return {
      ...n,
      startBeat: Math.round(startBeat * 1000) / 1000,
      durationBeats: Math.round(durationBeats * 1000) / 1000
    }
  })
}

export function createEmptySequence(settingsSnapshot: SynthSettingsSnapshot | null = null): SequenceRecord {
  return {
    version: SEQUENCE_SCHEMA_VERSION,
    id: makeId('seq'),
    name: 'Untitled Sequence',
    bpm: 120,
    bars: 16,
    quantize: '16',
    notes: [],
    settings: settingsSnapshot ? JSON.parse(JSON.stringify(settingsSnapshot)) : null,
    updatedAt: new Date().toISOString()
  }
}

export function loadSavedSequences(): SequenceRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function persistSavedSequences(sequences: SequenceRecord[]): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sequences))
    return true
  } catch {
    return false
  }
}

export function saveSequenceToStorage(sequence: SequenceRecord): {
  record: SequenceRecord
  list: SequenceRecord[]
} {
  const list = loadSavedSequences()
  const record: SequenceRecord = {
    ...JSON.parse(JSON.stringify(sequence)),
    version: SEQUENCE_SCHEMA_VERSION,
    id: sequence.id || makeId('seq'),
    name: (sequence.name || 'Untitled Sequence').trim() || 'Untitled Sequence',
    updatedAt: new Date().toISOString()
  }
  const idx = list.findIndex((item) => item.id === record.id)
  if (idx >= 0) {
    list[idx] = record
  } else {
    list.unshift(record)
  }
  persistSavedSequences(list)
  return { record, list }
}

export function deleteSequenceFromStorage(id: string): SequenceRecord[] {
  const list = loadSavedSequences().filter((item) => item.id !== id)
  persistSavedSequences(list)
  return list
}

export function sanitizeFilename(name: string): string {
  return (
    (name || 'sequence')
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'sequence'
  )
}

export function exportSequenceJson(sequence: SequenceRecord): void {
  const payload = {
    version: SEQUENCE_SCHEMA_VERSION,
    id: sequence.id || makeId('seq'),
    name: sequence.name || 'Untitled Sequence',
    bpm: sequence.bpm,
    bars: sequence.bars,
    quantize: sequence.quantize,
    notes: sequence.notes,
    settings: sequence.settings,
    exportedAt: new Date().toISOString()
  }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${sanitizeFilename(payload.name)}.synth.json`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function parseImportedSequenceJson(jsonText: string): SequenceRecord {
  const data = JSON.parse(jsonText)
  if (!data || typeof data !== 'object' || !Array.isArray(data.notes)) {
    throw new Error('Invalid sequence file: missing notes array.')
  }

  const bpm = Math.max(40, Math.min(240, Number(data.bpm) || 120))
  const bars = Math.max(1, Math.min(64, Math.round(Number(data.bars) || 16)))
  const quantize = normalizeQuantizeOption(data.quantize)
  const validNoteSet = new Set(PIANO_ROLL_NOTES)

  const notes: SequenceNote[] = data.notes
    .filter((n: any) => n && typeof n.note === 'string' && validNoteSet.has(n.note))
    .map((n: any) => ({
      id: n.id || makeId('note'),
      note: n.note,
      startBeat: Math.max(0, Number(n.startBeat) || 0),
      durationBeats: Math.max(0.0625, Number(n.durationBeats) || 0.25)
    }))

  return {
    version: SEQUENCE_SCHEMA_VERSION,
    id: makeId('seq'),
    name: typeof data.name === 'string' && data.name.trim() ? data.name.trim() : 'Imported Sequence',
    bpm,
    bars,
    quantize,
    notes,
    settings: data.settings && typeof data.settings === 'object' ? data.settings : null,
    updatedAt: new Date().toISOString()
  }
}
