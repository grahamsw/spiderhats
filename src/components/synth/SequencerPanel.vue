<template>
  <Card :class="['sequencer-card', { 'moog-accent': synthType === 'moog' }]">
    <template #title>
      <div class="seq-header">
        <div class="seq-title-group">
          <i class="pi pi-list-check" style="margin-right: 0.5rem"></i>
          <span>Sequence Recorder &amp; Piano Roll</span>
          <Tag
            v-if="isRecording"
            value="REC"
            severity="danger"
            class="rec-badge"
          />
          <Tag
            v-else-if="sequence.settings"
            :value="snapshotBadgeLabel"
            :severity="sequence.settings.synthType === 'moog' ? 'warn' : 'info'"
            class="snapshot-badge"
          />
        </div>

        <div class="seq-header-actions">
          <Button
            :label="isRenderingWav ? 'Rendering WAV...' : 'Export WAV'"
            :icon="isRenderingWav ? 'pi pi-spin pi-spinner' : 'pi pi-volume-up'"
            severity="success"
            size="small"
            :disabled="sequence.notes.length === 0 || isRenderingWav"
            @click="handleExportWav"
            title="Render sequence to a downloadable .wav audio file"
          />
        </div>
      </div>
    </template>

    <template #content>
      <div class="sequencer-body">
        <!-- Row 1: Transport & Timing Controls -->
        <div class="toolbar-row">
          <div class="toolbar-group">
            <Button
              :label="isRecording ? 'Stop Rec' : 'Record'"
              :icon="isRecording ? 'pi pi-stop' : 'pi pi-circle-fill'"
              severity="danger"
              :outlined="!isRecording"
              size="small"
              @click="toggleRecord"
            />
            <Button
              :label="isPlaying ? 'Stop' : 'Play'"
              :icon="isPlaying ? 'pi pi-stop' : 'pi pi-play'"
              :severity="isPlaying ? 'secondary' : 'primary'"
              size="small"
              :disabled="sequence.notes.length === 0 && !isPlaying"
              @click="togglePlay"
            />
            <Button
              icon="pi pi-replay"
              :label="loopEnabled ? 'Loop On' : 'Loop Off'"
              :severity="loopEnabled ? 'info' : 'secondary'"
              :outlined="!loopEnabled"
              size="small"
              @click="loopEnabled = !loopEnabled"
            />
            <Button
              icon="pi pi-bell"
              :label="metronomeEnabled ? 'Click On' : 'Click Off'"
              :severity="metronomeEnabled ? 'warn' : 'secondary'"
              :outlined="!metronomeEnabled"
              size="small"
              @click="metronomeEnabled = !metronomeEnabled"
            />
          </div>

          <div class="toolbar-group">
            <div class="inline-field">
              <label class="field-label">BPM</label>
              <InputNumber
                v-model="sequence.bpm"
                :min="40"
                :max="240"
                :step="1"
                showButtons
                buttonLayout="horizontal"
                size="small"
                inputClass="bpm-input"
              />
            </div>

            <div class="inline-field">
              <label class="field-label">Length</label>
              <Select
                v-model="sequence.bars"
                :options="BAR_OPTIONS"
                optionLabel="label"
                optionValue="value"
                size="small"
                class="bars-select"
              />
            </div>

            <div class="inline-field">
              <label class="field-label">Quantize</label>
              <SelectButton
                v-model="sequence.quantize"
                :options="QUANTIZE_OPTIONS"
                optionLabel="label"
                optionValue="value"
                :allowEmpty="false"
                size="small"
              />
            </div>
          </div>

          <div class="toolbar-group">
            <div class="inline-field">
              <label class="field-label">Zoom</label>
              <Button
                icon="pi pi-search-minus"
                severity="secondary"
                outlined
                size="small"
                :disabled="pxPerBar <= 100"
                @click="pxPerBar = Math.max(100, pxPerBar - 40)"
                aria-label="Zoom out"
              />
              <Button
                icon="pi pi-search-plus"
                severity="secondary"
                outlined
                size="small"
                :disabled="pxPerBar >= 360"
                @click="pxPerBar = Math.min(360, pxPerBar + 40)"
                aria-label="Zoom in"
              />
            </div>
            <Button
              label="Clear"
              icon="pi pi-trash"
              severity="danger"
              text
              size="small"
              :disabled="sequence.notes.length === 0"
              @click="clearNotes"
            />
          </div>
        </div>

        <!-- Row 2: Visual Piano Roll -->
        <div class="piano-roll-wrapper">
          <div class="piano-roll-hint">
            <span>
              <strong>Tip:</strong> Click any grid cell to add a note, drag notes to move, drag the right edge to resize, right-click or double-click to remove.
              <template v-if="isRecording">
                &nbsp;<strong>Recording live — play the keyboard or keys A–K!</strong>
              </template>
            </span>
            <span class="note-count">{{ sequence.notes.length }} note{{ sequence.notes.length === 1 ? '' : 's' }}</span>
          </div>

          <div ref="scrollContainerRef" class="piano-roll-scroll">
            <div class="piano-roll" :style="rollStyle">
              <!-- Bar Ruler -->
              <div class="ruler-row">
                <div class="pitch-gutter ruler-corner">Note</div>
                <div class="ruler-track">
                  <div
                    v-for="barIdx in sequence.bars"
                    :key="barIdx"
                    class="ruler-bar"
                    :style="{ width: pxPerBar + 'px' }"
                  >
                    {{ barIdx }}
                  </div>
                </div>
              </div>

              <!-- Grid + Notes -->
              <div class="roll-main">
                <!-- Sticky Pitch Labels -->
                <div class="pitch-gutter">
                  <button
                    v-for="pitch in PIANO_ROLL_NOTES"
                    :key="pitch"
                    type="button"
                    :class="['pitch-key', { sharp: pitch.includes('#') }]"
                    @click="auditionNote(pitch, 0.25)"
                  >
                    {{ pitch }}
                  </button>
                </div>

                <!-- Interactive Grid Area -->
                <div
                  ref="gridRef"
                  class="roll-grid"
                  :style="gridBgStyle"
                  @mousedown="onGridMouseDown"
                  @contextmenu.prevent
                >
                  <!-- Horizontal Pitch Rows -->
                  <div
                    v-for="pitch in PIANO_ROLL_NOTES"
                    :key="'row-' + pitch"
                    :class="['grid-row', { sharp: pitch.includes('#') }]"
                  />

                  <!-- Live Recording Notes Preview -->
                  <div
                    v-for="live in liveRecordingBars"
                    :key="'live-' + live.note"
                    class="note-block recording-preview"
                    :style="noteStyle(live)"
                  />

                  <!-- Placed / Recorded Notes -->
                  <div
                    v-for="item in sequence.notes"
                    :key="item.id"
                    :class="[
                      'note-block',
                      {
                        selected: selectedNoteId === item.id,
                        playing: activePlaybackIds.has(item.id)
                      }
                    ]"
                    :style="noteStyle(item)"
                    @mousedown.stop="onNoteMouseDown($event, item)"
                    @dblclick.stop="removeNote(item.id)"
                    @contextmenu.prevent.stop="removeNote(item.id)"
                  >
                    <span class="note-label">{{ item.note }}</span>
                    <div
                      class="resize-handle"
                      @mousedown.stop="onResizeMouseDown($event, item)"
                    />
                  </div>

                  <!-- Playhead -->
                  <div
                    v-if="isPlaying || isRecording || playheadBeat > 0"
                    class="playhead"
                    :class="{ recording: isRecording }"
                    :style="{ left: ((playheadBeat / totalBeats) * 100) + '%' }"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Row 3: Save, Browser Library, Settings Snapshot & File I/O -->
        <div class="storage-row">
          <div class="storage-group">
            <InputText
              v-model="sequence.name"
              placeholder="Sequence Name"
              size="small"
              class="name-input"
            />
            <Button
              label="Save"
              icon="pi pi-save"
              size="small"
              @click="handleSaveToBrowser"
            />
            <Button
              label="New"
              icon="pi pi-plus"
              severity="secondary"
              outlined
              size="small"
              @click="handleNewSequence"
            />
          </div>

          <div class="storage-group">
            <Select
              v-model="selectedSavedId"
              :options="savedSequences"
              optionLabel="name"
              optionValue="id"
              placeholder="Saved in Browser..."
              class="library-select"
              size="small"
              @change="handleLoadFromBrowser"
            />
            <Button
              icon="pi pi-trash"
              severity="danger"
              outlined
              size="small"
              :disabled="!selectedSavedId"
              @click="handleDeleteFromBrowser"
              aria-label="Delete saved sequence"
            />
          </div>

          <div class="storage-group">
            <Button
              label="Capture Synth"
              icon="pi pi-camera"
              severity="secondary"
              outlined
              size="small"
              @click="captureCurrentSettings"
            />
            <Button
              label="Restore Synth"
              icon="pi pi-sliders-h"
              severity="secondary"
              outlined
              size="small"
              :disabled="!sequence.settings"
              @click="restoreSavedSettings"
            />
            <Button
              label="Download"
              icon="pi pi-download"
              severity="secondary"
              outlined
              size="small"
              @click="handleDownloadJson"
            />
            <Button
              label="Upload"
              icon="pi pi-upload"
              severity="secondary"
              outlined
              size="small"
              @click="triggerUploadInput"
            />
            <input
              ref="fileInputRef"
              type="file"
              accept=".json,application/json"
              style="display: none"
              @change="handleUploadJson"
            />
          </div>
        </div>

        <!-- Optional Status Banner / Exported Audio Preview -->
        <div v-if="statusMessage || renderedAudioUrl" class="status-row">
          <span v-if="statusMessage" :class="['status-text', statusSeverity]">
            <i :class="statusIcon" style="margin-right: 0.4rem"></i>
            {{ statusMessage }}
          </span>
          <div v-if="renderedAudioUrl" class="audio-preview">
            <audio :src="renderedAudioUrl" controls class="wav-player" />
          </div>
        </div>
      </div>
    </template>
  </Card>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import * as Tone from 'tone'
import Card from 'primevue/card'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import InputNumber from 'primevue/inputnumber'
import Select from 'primevue/select'
import SelectButton from 'primevue/selectbutton'
import Tag from 'primevue/tag'

import {
  PIANO_ROLL_NOTES,
  QUANTIZE_OPTIONS,
  BAR_OPTIONS,
  makeId,
  quantizeValue,
  quantizeOptionToBeats,
  normalizeQuantizeOption,
  createEmptySequence,
  loadSavedSequences,
  saveSequenceToStorage,
  deleteSequenceFromStorage,
  exportSequenceJson,
  parseImportedSequenceJson,
  sanitizeFilename,
  type SequenceNote,
  type SequenceRecord,
  type SynthSettingsSnapshot
} from './sequenceStorage'
import { renderSequenceToWavBlob, downloadBlob } from './sequenceRenderer'

const props = defineProps<{
  synthType: 'poly' | 'moog'
  getSettingsSnapshot: () => SynthSettingsSnapshot
  applySettingsSnapshot: (settings: SynthSettingsSnapshot) => void
  triggerNoteOn: (note: string) => void | Promise<void>
  triggerNoteOff: (note: string) => void
  auditionNote: (note: string, durationSec?: number) => void | Promise<void>
  releaseAllNotes: () => void
}>()

// --- Sequence State ---
const sequence = ref<SequenceRecord>(createEmptySequence(props.getSettingsSnapshot()))
const savedSequences = ref<SequenceRecord[]>(loadSavedSequences())
const selectedSavedId = ref<string | null>(null)

// --- Transport & Recording State ---
const isPlaying = ref(false)
const isRecording = ref(false)
const loopEnabled = ref(true)
const metronomeEnabled = ref(true)
const playheadBeat = ref(0)
const selectedNoteId = ref<string | null>(null)
const activePlaybackIds = ref<Set<string>>(new Set())

const liveRecordingMap = ref<Map<string, { note: string; startBeat: number }>>(new Map())

// --- WAV Export & Status State ---
const isRenderingWav = ref(false)
const renderedAudioUrl = ref<string | null>(null)
const statusMessage = ref('')
const statusSeverity = ref<'info' | 'success' | 'error'>('info')
let statusTimer: ReturnType<typeof setTimeout> | null = null

const showStatus = (msg: string, severity: 'info' | 'success' | 'error' = 'info') => {
  statusMessage.value = msg
  statusSeverity.value = severity
  if (statusTimer) clearTimeout(statusTimer)
  statusTimer = setTimeout(() => {
    statusMessage.value = ''
  }, 4500)
}

const statusIcon = computed(() => {
  if (statusSeverity.value === 'error') return 'pi pi-exclamation-triangle'
  if (statusSeverity.value === 'success') return 'pi pi-check-circle'
  return 'pi pi-info-circle'
})

// --- Computed Layout Values ---
const pxPerBar = ref(200)
const scrollContainerRef = ref<HTMLElement | null>(null)
const totalBeats = computed(() => sequence.value.bars * 4)
const quantizeBeats = computed(() => quantizeOptionToBeats(sequence.value.quantize))
const gridWidthPx = computed(() => sequence.value.bars * pxPerBar.value)

const rollStyle = computed(() => ({
  width: `${gridWidthPx.value + 48}px`
}))

const gridBgStyle = computed(() => {
  const barPx = pxPerBar.value
  const beatPx = barPx / 4
  const stepPx = barPx / 16
  return {
    width: `${gridWidthPx.value}px`,
    backgroundImage: [
      `repeating-linear-gradient(to right, rgba(148,163,184,0.5) 0, rgba(148,163,184,0.5) 2px, transparent 2px, transparent ${barPx}px)`,
      `repeating-linear-gradient(to right, rgba(148,163,184,0.26) 0, rgba(148,163,184,0.26) 1px, transparent 1px, transparent ${beatPx}px)`,
      `repeating-linear-gradient(to right, rgba(148,163,184,0.1) 0, rgba(148,163,184,0.1) 1px, transparent 1px, transparent ${stepPx}px)`
    ].join(', ')
  }
})

const snapshotBadgeLabel = computed(() => {
  const s = sequence.value.settings
  if (!s) return 'No Snapshot'
  if (s.synthType === 'moog') {
    const mode = s.moogParams?.polyMode === 'mono' ? 'Mono' : 'Poly'
    return `Saved Patch: Moog (${mode})`
  }
  return 'Saved Patch: Poly Synth'
})

interface NoteVisual {
  note: string
  startBeat: number
  durationBeats: number
}

const liveRecordingBars = computed<NoteVisual[]>(() => {
  const arr: NoteVisual[] = []
  for (const [note, info] of liveRecordingMap.value.entries()) {
    const dur = Math.max(0.125, playheadBeat.value - info.startBeat)
    arr.push({ note, startBeat: info.startBeat, durationBeats: dur })
  }
  return arr
})

// --- Metronome Click Synth ---
let clickSynth: Tone.Synth | null = null
const playMetronomeClick = (isDownbeat: boolean) => {
  if (!metronomeEnabled.value) return
  if (!clickSynth) {
    clickSynth = new Tone.Synth({
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.001, decay: 0.03, sustain: 0, release: 0.02 },
      volume: -14
    }).toDestination()
  }
  clickSynth.triggerAttackRelease(isDownbeat ? 'C6' : 'G5', '64n')
}

// --- Playback & Record Scheduler Loop ---
let rafId: number | null = null
let lastFrameTime = 0
let lastBeatFloor = -1
const activePlaybackNotes = new Map<string, { note: string; endBeat: number }>()

const stopAll = () => {
  if (rafId !== null) {
    cancelAnimationFrame(rafId)
    rafId = null
  }
  if (isRecording.value) {
    finalizeAllRecordingNotes()
  }
  isPlaying.value = false
  isRecording.value = false
  playheadBeat.value = 0
  lastBeatFloor = -1

  for (const entry of activePlaybackNotes.values()) {
    props.triggerNoteOff(entry.note)
  }
  activePlaybackNotes.clear()
  activePlaybackIds.value = new Set()
  props.releaseAllNotes()
}

const releaseActivePlaybackNotes = () => {
  for (const entry of activePlaybackNotes.values()) {
    props.triggerNoteOff(entry.note)
  }
  activePlaybackNotes.clear()
  activePlaybackIds.value = new Set()
}

const tick = (now: number) => {
  if (!isPlaying.value && !isRecording.value) return

  const dtSec = Math.min(0.1, (now - lastFrameTime) / 1000)
  lastFrameTime = now

  const beatsPerSec = (Number(sequence.value.bpm) || 120) / 60
  const prevBeat = playheadBeat.value
  let nextBeat = prevBeat + dtSec * beatsPerSec
  const maxBeats = totalBeats.value

  const currentBeatFloor = Math.floor(prevBeat)
  if (isRecording.value && currentBeatFloor !== lastBeatFloor && currentBeatFloor < maxBeats) {
    playMetronomeClick(currentBeatFloor % 4 === 0)
    lastBeatFloor = currentBeatFloor
  }

  for (const item of sequence.value.notes) {
    if (item.startBeat >= prevBeat && item.startBeat < nextBeat) {
      props.triggerNoteOn(item.note)
      activePlaybackNotes.set(item.id, {
        note: item.note,
        endBeat: item.startBeat + item.durationBeats
      })
      activePlaybackIds.value.add(item.id)
    }
  }

  let changed = false
  for (const [id, entry] of activePlaybackNotes.entries()) {
    if (nextBeat >= entry.endBeat) {
      props.triggerNoteOff(entry.note)
      activePlaybackNotes.delete(id)
      activePlaybackIds.value.delete(id)
      changed = true
    }
  }
  if (changed) {
    activePlaybackIds.value = new Set(activePlaybackIds.value)
  }

  if (nextBeat >= maxBeats) {
    if (isRecording.value) {
      finalizeAllRecordingNotes(maxBeats)
    }
    if (loopEnabled.value) {
      releaseActivePlaybackNotes()
      nextBeat = nextBeat % maxBeats
      lastBeatFloor = -1
    } else {
      stopAll()
      return
    }
  }

  playheadBeat.value = nextBeat

  const container = scrollContainerRef.value
  if (container) {
    const playheadX = 48 + (nextBeat / maxBeats) * gridWidthPx.value
    const viewLeft = container.scrollLeft
    const viewRight = viewLeft + container.clientWidth
    if (playheadX > viewRight - 60 || playheadX < viewLeft + 48) {
      container.scrollLeft = Math.max(0, playheadX - 120)
    }
  }

  rafId = requestAnimationFrame(tick)
}

const startTransport = async (mode: 'play' | 'record') => {
  await Tone.start()
  stopAll()

  if (mode === 'record') {
    sequence.value.settings = props.getSettingsSnapshot()
    isRecording.value = true
  } else {
    isPlaying.value = true
  }

  playheadBeat.value = 0
  lastBeatFloor = -1
  lastFrameTime = performance.now()
  rafId = requestAnimationFrame(tick)
}

const togglePlay = () => {
  if (isPlaying.value) {
    stopAll()
  } else {
    startTransport('play')
  }
}

const toggleRecord = () => {
  if (isRecording.value) {
    stopAll()
    showStatus('Recording stopped. Settings & notes captured.', 'success')
  } else {
    startTransport('record')
    showStatus('Recording... play the piano keys or computer keyboard (A–K).', 'info')
  }
}

// --- Live Recording Hooks ---
const recordNoteOn = (note: string) => {
  if (!isRecording.value) return
  if (!PIANO_ROLL_NOTES.includes(note)) return
  if (!liveRecordingMap.value.has(note)) {
    liveRecordingMap.value.set(note, {
      note,
      startBeat: playheadBeat.value
    })
    liveRecordingMap.value = new Map(liveRecordingMap.value)
  }
}

const commitRecordedNote = (note: string, startBeat: number, endBeat: number) => {
  const grid = quantizeBeats.value
  const maxBeats = totalBeats.value
  let s = startBeat
  let dur = Math.max(0.08, endBeat - startBeat)

  if (grid > 0) {
    s = quantizeValue(s, grid)
    dur = Math.max(grid, quantizeValue(dur, grid))
  } else {
    s = Math.round(s * 1000) / 1000
    dur = Math.round(dur * 1000) / 1000
  }

  if (s >= maxBeats) s = Math.max(0, maxBeats - (grid || 0.25))
  if (s + dur > maxBeats) dur = Math.max(grid || 0.125, maxBeats - s)

  sequence.value.notes.push({
    id: makeId('note'),
    note,
    startBeat: s,
    durationBeats: dur
  })
}

const recordNoteOff = (note: string) => {
  const info = liveRecordingMap.value.get(note)
  if (!info) return
  liveRecordingMap.value.delete(note)
  liveRecordingMap.value = new Map(liveRecordingMap.value)
  commitRecordedNote(note, info.startBeat, playheadBeat.value)
}

const finalizeAllRecordingNotes = (endBeatOverride?: number) => {
  const endBeat = endBeatOverride !== undefined ? endBeatOverride : playheadBeat.value
  for (const [note, info] of liveRecordingMap.value.entries()) {
    commitRecordedNote(note, info.startBeat, endBeat)
  }
  liveRecordingMap.value = new Map()
}

// --- Piano Roll Visual Editing ---
const gridRef = ref<HTMLElement | null>(null)

const noteStyle = (item: NoteVisual) => {
  const rowIdx = PIANO_ROLL_NOTES.indexOf(item.note)
  const rowCount = PIANO_ROLL_NOTES.length
  const topPct = (rowIdx / rowCount) * 100
  const heightPct = (1 / rowCount) * 100
  const pxPerBeat = pxPerBar.value / 4
  const leftPx = item.startBeat * pxPerBeat
  const widthPx = Math.max(10, item.durationBeats * pxPerBeat)

  return {
    top: `${topPct}%`,
    height: `${heightPct}%`,
    left: `${leftPx}px`,
    width: `${widthPx}px`
  }
}

const pointerToGridCoords = (clientX: number, clientY: number) => {
  const rect = gridRef.value!.getBoundingClientRect()
  const relX = Math.max(0, Math.min(rect.width, clientX - rect.left))
  const relY = Math.max(0, Math.min(rect.height - 1, clientY - rect.top))
  const beat = (relX / rect.width) * totalBeats.value
  const rowIdx = Math.min(
    PIANO_ROLL_NOTES.length - 1,
    Math.max(0, Math.floor((relY / rect.height) * PIANO_ROLL_NOTES.length))
  )
  return { beat, note: PIANO_ROLL_NOTES[rowIdx] ?? 'C4' }
}

const onGridMouseDown = (e: MouseEvent) => {
  if (e.button !== 0 || !gridRef.value) return
  const { beat, note } = pointerToGridCoords(e.clientX, e.clientY)
  const q = quantizeBeats.value
  const snap = q > 0 ? q : 0.25
  const startBeat = q > 0 ? Math.floor(beat / snap) * snap : Math.round(beat * 1000) / 1000
  const durationBeats = Math.min(snap, totalBeats.value - startBeat)
  if (durationBeats <= 0) return

  const newNote: SequenceNote = {
    id: makeId('note'),
    note,
    startBeat: Math.round(startBeat * 1000) / 1000,
    durationBeats: Math.round(durationBeats * 1000) / 1000
  }
  sequence.value.notes.push(newNote)
  selectedNoteId.value = newNote.id
  props.auditionNote(note, Math.min(0.35, durationBeats * (60 / sequence.value.bpm)))
}

const onNoteMouseDown = (e: MouseEvent, item: SequenceNote) => {
  if (e.button !== 0 || !gridRef.value) return
  selectedNoteId.value = item.id

  const rect = gridRef.value.getBoundingClientRect()
  const startClientX = e.clientX
  const origStart = item.startBeat
  const q = quantizeBeats.value
  const snap = q > 0 ? q : 0.0625
  let lastAuditionedNote = item.note

  const onMove = (moveEvent: MouseEvent) => {
    const dx = moveEvent.clientX - startClientX
    const deltaBeats = (dx / rect.width) * totalBeats.value
    let nextStart = origStart + deltaBeats
    if (q > 0) {
      nextStart = Math.round(nextStart / snap) * snap
    }
    nextStart = Math.max(0, Math.min(totalBeats.value - item.durationBeats, nextStart))
    item.startBeat = Math.round(nextStart * 1000) / 1000

    const { note } = pointerToGridCoords(moveEvent.clientX, moveEvent.clientY)
    if (note !== item.note) {
      item.note = note
      if (note !== lastAuditionedNote) {
        lastAuditionedNote = note
        props.auditionNote(note, 0.15)
      }
    }
  }

  const onUp = () => {
    window.removeEventListener('mousemove', onMove)
    window.removeEventListener('mouseup', onUp)
  }

  window.addEventListener('mousemove', onMove)
  window.addEventListener('mouseup', onUp)
}

const onResizeMouseDown = (e: MouseEvent, item: SequenceNote) => {
  if (e.button !== 0 || !gridRef.value) return
  selectedNoteId.value = item.id

  const rect = gridRef.value.getBoundingClientRect()
  const startClientX = e.clientX
  const origDur = item.durationBeats
  const q = quantizeBeats.value
  const snap = q > 0 ? q : 0.125

  const onMove = (moveEvent: MouseEvent) => {
    const dx = moveEvent.clientX - startClientX
    const deltaBeats = (dx / rect.width) * totalBeats.value
    let nextDur = origDur + deltaBeats
    if (q > 0) {
      nextDur = Math.round(nextDur / snap) * snap
    }
    const maxDur = totalBeats.value - item.startBeat
    nextDur = Math.max(snap, Math.min(maxDur, nextDur))
    item.durationBeats = Math.round(nextDur * 1000) / 1000
  }

  const onUp = () => {
    window.removeEventListener('mousemove', onMove)
    window.removeEventListener('mouseup', onUp)
  }

  window.addEventListener('mousemove', onMove)
  window.addEventListener('mouseup', onUp)
}

const removeNote = (id: string) => {
  sequence.value.notes = sequence.value.notes.filter((n) => n.id !== id)
  if (selectedNoteId.value === id) selectedNoteId.value = null
}

const clearNotes = () => {
  stopAll()
  sequence.value.notes = []
  selectedNoteId.value = null
}

watch(
  () => sequence.value.bars,
  (bars) => {
    const maxBeats = bars * 4
    sequence.value.notes = sequence.value.notes
      .filter((n) => n.startBeat < maxBeats)
      .map((n) => ({
        ...n,
        durationBeats: Math.min(n.durationBeats, maxBeats - n.startBeat)
      }))
  }
)

// --- Settings Snapshot, Browser Storage & JSON I/O ---
const captureCurrentSettings = () => {
  sequence.value.settings = props.getSettingsSnapshot()
  showStatus('Captured current synth & effects settings into this sequence.', 'success')
}

const restoreSavedSettings = () => {
  if (!sequence.value.settings) return
  props.applySettingsSnapshot(sequence.value.settings)
  showStatus('Restored synth settings from this sequence.', 'success')
}

const handleSaveToBrowser = () => {
  if (!sequence.value.settings) {
    sequence.value.settings = props.getSettingsSnapshot()
  }
  const { record, list } = saveSequenceToStorage(sequence.value)
  sequence.value.id = record.id
  savedSequences.value = list
  selectedSavedId.value = record.id
  showStatus(`Saved "${record.name}" to browser storage.`, 'success')
}

const handleLoadFromBrowser = () => {
  const found = savedSequences.value.find((s) => s.id === selectedSavedId.value)
  if (!found) return
  stopAll()
  const loaded: SequenceRecord = JSON.parse(JSON.stringify(found))
  loaded.quantize = normalizeQuantizeOption(loaded.quantize)
  sequence.value = loaded
  if (sequence.value.settings) {
    props.applySettingsSnapshot(sequence.value.settings)
  }
  showStatus(`Loaded "${found.name}" and applied its synth settings.`, 'success')
}

const handleDeleteFromBrowser = () => {
  if (!selectedSavedId.value) return
  const target = savedSequences.value.find((s) => s.id === selectedSavedId.value)
  savedSequences.value = deleteSequenceFromStorage(selectedSavedId.value)
  selectedSavedId.value = null
  if (target) {
    showStatus(`Deleted "${target.name}" from browser storage.`, 'info')
  }
}

const handleNewSequence = () => {
  stopAll()
  selectedSavedId.value = null
  sequence.value = createEmptySequence(props.getSettingsSnapshot())
  showStatus('Started a new sequence with current synth settings.', 'info')
}

const handleDownloadJson = () => {
  if (!sequence.value.settings) {
    sequence.value.settings = props.getSettingsSnapshot()
  }
  exportSequenceJson(sequence.value)
  showStatus(`Downloaded "${sequence.value.name}" as JSON.`, 'success')
}

const fileInputRef = ref<HTMLInputElement | null>(null)
const triggerUploadInput = () => {
  fileInputRef.value?.click()
}

const handleUploadJson = async (e: Event) => {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  try {
    const text = await file.text()
    const imported = parseImportedSequenceJson(text)
    stopAll()
    sequence.value = imported
    if (imported.settings) {
      props.applySettingsSnapshot(imported.settings)
    }
    const { record, list } = saveSequenceToStorage(imported)
    savedSequences.value = list
    selectedSavedId.value = record.id
    showStatus(`Imported "${record.name}" (${record.notes.length} notes) and saved to browser.`, 'success')
  } catch (err: any) {
    showStatus(err?.message || 'Could not import sequence file.', 'error')
  } finally {
    input.value = ''
  }
}

// --- Offline WAV Audio Export ---
const handleExportWav = async () => {
  if (sequence.value.notes.length === 0 || isRenderingWav.value) return
  stopAll()
  isRenderingWav.value = true

  try {
    const seqForRender: SequenceRecord = {
      ...sequence.value,
      settings: sequence.value.settings || props.getSettingsSnapshot()
    }
    const wavBlob = await renderSequenceToWavBlob(seqForRender)
    const filename = `${sanitizeFilename(sequence.value.name)}.wav`
    downloadBlob(wavBlob, filename)

    if (renderedAudioUrl.value) {
      URL.revokeObjectURL(renderedAudioUrl.value)
    }
    renderedAudioUrl.value = URL.createObjectURL(wavBlob)
    showStatus(`Generated and downloaded ${filename}!`, 'success')
  } catch (err) {
    console.error('WAV export failed:', err)
    showStatus('Failed to render audio file. Check console for details.', 'error')
  } finally {
    isRenderingWav.value = false
  }
}

const handleWindowKeyDown = (e: KeyboardEvent) => {
  const target = e.target as HTMLElement | null
  const tag = target?.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
  if ((e.key === 'Delete' || e.key === 'Backspace') && selectedNoteId.value) {
    e.preventDefault()
    removeNote(selectedNoteId.value)
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleWindowKeyDown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleWindowKeyDown)
  stopAll()
  if (clickSynth) clickSynth.dispose()
  if (renderedAudioUrl.value) URL.revokeObjectURL(renderedAudioUrl.value)
  if (statusTimer) clearTimeout(statusTimer)
})

defineExpose({
  recordNoteOn,
  recordNoteOff,
  isRecording,
  stopAll
})
</script>

<style scoped>
.sequencer-card {
  width: 100%;
  background: #1a1a24 !important;
  border: 1px solid rgba(255, 255, 255, 0.1) !important;
  border-top: 4px solid var(--p-primary-color) !important;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5) !important;
  transition: border-color 0.2s ease;
}

.sequencer-card.moog-accent {
  border-top-color: #f59e0b !important;
}

.seq-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.seq-title-group {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem;
  font-size: 1.2rem;
  font-weight: 700;
  color: #fff;
}

.rec-badge {
  animation: pulse-rec 1s infinite;
}

@keyframes pulse-rec {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.45; }
}

.snapshot-badge {
  font-size: 0.72rem;
}

.sequencer-body {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.toolbar-row,
.storage-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.toolbar-group,
.storage-group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.inline-field {
  display: flex;
  align-items: center;
  gap: 0.4rem;
}

.field-label {
  font-size: 0.82rem;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.8) !important;
}

:deep(.bpm-input) {
  width: 3.75rem;
  text-align: center;
  font-family: monospace;
  font-weight: 700;
}

.bars-select {
  min-width: 105px;
}

.name-input {
  width: 190px;
}

.library-select {
  min-width: 190px;
}

/* Piano Roll */
.piano-roll-wrapper {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.piano-roll-hint {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem;
  font-size: 0.8rem;
  color: rgba(255, 255, 255, 0.72);
}

.note-count {
  font-family: monospace;
  font-weight: 700;
  color: #fff;
}

.piano-roll-scroll {
  width: 100%;
  overflow-x: auto;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 6px;
  background: #12121a;
}

.piano-roll {
  display: flex;
  flex-direction: column;
  user-select: none;
}

.ruler-row {
  display: flex;
  height: 24px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(148, 163, 184, 0.12);
}

.pitch-gutter {
  width: 48px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  border-right: 1px solid rgba(255, 255, 255, 0.14);
  position: sticky;
  left: 0;
  z-index: 6;
  background: #181822;
}

.ruler-corner {
  align-items: center;
  justify-content: center;
  font-size: 0.7rem;
  font-weight: 700;
  color: rgba(255, 255, 255, 0.7);
  z-index: 7;
}

.ruler-track {
  flex: 1;
  display: flex;
}

.ruler-bar {
  flex-shrink: 0;
  font-size: 0.72rem;
  font-family: monospace;
  font-weight: 700;
  padding-left: 5px;
  display: flex;
  align-items: center;
  color: rgba(255, 255, 255, 0.85);
  border-left: 2px solid rgba(148, 163, 184, 0.5);
  box-sizing: border-box;
}

.roll-main {
  display: flex;
  height: 286px;
}

.pitch-key {
  flex: 1;
  border: none;
  border-bottom: 1px solid rgba(148, 163, 184, 0.18);
  background: transparent;
  color: #e2e8f0;
  font-size: 0.72rem;
  font-family: monospace;
  font-weight: 700;
  cursor: pointer;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background-color 0.1s;
}

.pitch-key:hover {
  background: rgba(148, 163, 184, 0.24);
}

.pitch-key.sharp {
  background: rgba(15, 23, 42, 0.6);
}

.roll-grid {
  flex-shrink: 0;
  position: relative;
  display: flex;
  flex-direction: column;
  cursor: crosshair;
  overflow: hidden;
}

.grid-row {
  flex: 1;
  border-bottom: 1px solid rgba(148, 163, 184, 0.14);
  box-sizing: border-box;
}

.grid-row.sharp {
  background: rgba(0, 0, 0, 0.25);
}

.note-block {
  position: absolute;
  box-sizing: border-box;
  border-radius: 4px;
  background: var(--p-primary-color);
  border: 1px solid rgba(255, 255, 255, 0.35);
  color: #fff;
  font-size: 0.68rem;
  font-family: monospace;
  font-weight: 700;
  display: flex;
  align-items: center;
  padding-left: 4px;
  cursor: grab;
  overflow: hidden;
  z-index: 3;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.35);
}

.moog-accent .note-block {
  background: #d97706;
}

.note-block.selected {
  outline: 2px solid #facc15;
  z-index: 4;
}

.note-block.playing {
  filter: brightness(1.25);
  box-shadow: 0 0 8px rgba(250, 204, 21, 0.7);
}

.note-block.recording-preview {
  background: #ef4444;
  opacity: 0.7;
  pointer-events: none;
}

.note-label {
  pointer-events: none;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.resize-handle {
  position: absolute;
  top: 0;
  right: 0;
  width: 7px;
  height: 100%;
  cursor: ew-resize;
  background: rgba(255, 255, 255, 0.22);
}

.resize-handle:hover {
  background: rgba(255, 255, 255, 0.5);
}

.playhead {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 2px;
  background: #38bdf8;
  pointer-events: none;
  z-index: 5;
  box-shadow: 0 0 6px rgba(56, 189, 248, 0.8);
}

.playhead.recording {
  background: #ef4444;
  box-shadow: 0 0 6px rgba(239, 68, 68, 0.85);
}

.status-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.5rem 0.75rem;
  border-radius: 6px;
  background: rgba(148, 163, 184, 0.12);
}

.status-text {
  font-size: 0.85rem;
  font-weight: 500;
  color: #e2e8f0;
}

.status-text.success {
  color: #4ade80;
}

.status-text.error {
  color: #f87171;
}

.wav-player {
  height: 34px;
  max-width: 300px;
}
</style>
