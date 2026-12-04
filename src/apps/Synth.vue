<template>
  <div class="home-container my-app-dark">
    <div class="page-layout">
      <div class="panels-wrapper">

      <!-- Synth Panel -->
      <Card :class="['control-panel', 'synth-panel', { 'moog-active': synthType === 'moog' }]">
        <template #title>
          <div class="synth-panel-header">
            <div class="panel-title">
              <i class="pi pi-wave-pulse" style="margin-right: 0.5rem"></i>
              {{ synthType === 'moog' ? 'Classic Analog Moog' : 'Polyphonic Synthesizer' }}
            </div>
            <SelectButton
              v-model="synthType"
              :options="synthOptions"
              optionLabel="label"
              optionValue="value"
              :allowEmpty="false"
              size="small"
              aria-label="Synthesizer Engine"
            />
          </div>
        </template>
        <template #content>
          <div class="controls-container">

            <!-- Classic Analog Moog Controls -->
            <MoogSynthPanel
              v-if="synthType === 'moog'"
              v-model="moogParams"
              @update:modelValue="updateMoogParams"
            />

            <!-- Polyphonic Synthesizer Controls -->
            <template v-else>
            <!-- Oscillator 1 -->
            <div class="control-group">
              <label class="control-label">Oscillator 1 Waveform</label>
              <SelectButton
                v-model="osc1Waveform"
                :options="waveforms"
                aria-labelledby="basic"
                @change="updateSynthParams"
                class="waveform-selector"
              />
            </div>

            <div v-if="osc1Waveform === 'pulse'" class="knob-group" style="margin-top: 0.5rem;">
              <label for="pw-knob-1" class="control-label">Pulse Width 1</label>
              <Knob
                v-model="osc1PulseWidth"
                :min="0"
                :max="1"
                :step="0.01"
                :size="80"
                id="pw-knob-1"
                @change="updateSynthParams"
              />
              <span class="value-display">{{ osc1PulseWidth.toFixed(2) }}</span>
            </div>

            <Divider />

            <!-- Oscillator 2 -->
            <div class="control-group">
              <label class="control-label">Oscillator 2 Waveform</label>
              <SelectButton
                v-model="osc2Waveform"
                :options="waveforms"
                aria-labelledby="basic"
                @change="updateSynthParams"
                class="waveform-selector"
              />
            </div>

            <div class="dials-container-small" style="margin-top: 0.5rem;">
              <div v-if="osc2Waveform === 'pulse'" class="knob-group">
                <label for="pw-knob-2" class="control-label-small">Pulse Width 2</label>
                <Knob
                  v-model="osc2PulseWidth"
                  :min="0"
                  :max="1"
                  :step="0.01"
                  :size="60"
                  id="pw-knob-2"
                  @change="updateSynthParams"
                />
                <span class="value-display-small">{{ osc2PulseWidth.toFixed(2) }}</span>
              </div>
              <div class="knob-group">
                <label for="detune-knob-2" class="control-label-small">Osc 2 Detune (Cents)</label>
                <Knob
                  v-model="osc2Detune"
                  :min="-100"
                  :max="100"
                  :step="1"
                  :size="60"
                  id="detune-knob-2"
                  @change="updateSynthParams"
                />
                <span class="value-display-small">{{ osc2Detune }} c</span>
              </div>
            </div>

            <Divider />

            <!-- ADSR Envelope Editor -->
            <div class="control-group">
              <label class="control-label">ADSR Envelope Editor</label>

              <!-- Visualizer -->
              <div class="adsr-visualizer">
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" class="adsr-svg">
                  <polygon :points="adsrPolygonPoints" class="adsr-fill" />
                  <polyline :points="adsrPoints" class="adsr-line" />
                </svg>
              </div>

              <!-- Controls -->
              <div class="adsr-container">
                <div class="knob-group-small">
                  <label class="control-label-small">Attack</label>
                  <Knob v-model="envAttack" :min="0" :max="2" :step="0.01" :size="60" @change="updateSynthParams" />
                  <span class="value-display-small">{{ envAttack.toFixed(2) }}s</span>
                </div>
                <div class="knob-group-small">
                  <label class="control-label-small">Decay</label>
                  <Knob v-model="envDecay" :min="0" :max="2" :step="0.01" :size="60" @change="updateSynthParams" />
                  <span class="value-display-small">{{ envDecay.toFixed(2) }}s</span>
                </div>
                <div class="knob-group-small">
                  <label class="control-label-small">Sustain</label>
                  <Knob v-model="envSustain" :min="0" :max="1" :step="0.01" :size="60" @change="updateSynthParams" />
                  <span class="value-display-small">{{ envSustain.toFixed(2) }}</span>
                </div>
                <div class="knob-group-small">
                  <label class="control-label-small">Release</label>
                  <Knob v-model="envRelease" :min="0" :max="5" :step="0.01" :size="60" @change="updateSynthParams" />
                  <span class="value-display-small">{{ envRelease.toFixed(2) }}s</span>
                </div>
              </div>
            </div>
            </template>

            <Divider />

            <!-- Interactive Keyboard -->
            <div class="control-group">
               <label class="control-label">Keyboard (Click or Touch)</label>
               <div class="keyboard">
                 <div
                   v-for="note in pianoKeys"
                   :key="note.note"
                   :class="['key', note.type, { active: activeNotes.has(note.note) }]"
                   @mousedown="playNote(note.note)"
                   @mouseup="stopNote(note.note)"
                   @mouseleave="stopNote(note.note)"
                   @touchstart.prevent="playNote(note.note)"
                   @touchend.prevent="stopNote(note.note)"
                   @touchcancel.prevent="stopNote(note.note)"
                 >
                   <span class="key-label" v-if="note.type === 'white'">{{ note.keyMapping.toUpperCase() }}</span>
                   <span class="key-label black-label" v-if="note.type === 'black'">{{ note.keyMapping.toUpperCase() }}</span>
                 </div>
               </div>
            </div>

          </div>
        </template>
      </Card>

      <!-- Modulators Panel -->
      <Card class="control-panel modulators-panel">
        <template #title>
          <div class="panel-title">
            <i class="pi pi-bolt" style="margin-right: 0.5rem"></i>
            Modulators (LFOs)
          </div>
        </template>
        <template #content>
          <div class="controls-container">

            <!-- Vibrato (Pitch Mod) -->
            <div class="mod-section">
              <h3 class="mod-title">Vibrato (Pitch)</h3>
              <div class="dials-container-small">
                <div class="knob-group">
                  <label class="control-label-small">Rate</label>
                  <Knob v-model="vibratoRate" :min="0" :max="20" :step="0.1" :size="80" @change="updateVibrato" />
                  <span class="value-display-small">{{ vibratoRate.toFixed(1) }} Hz</span>
                </div>
                <div class="knob-group">
                  <label class="control-label-small">Depth</label>
                  <Knob v-model="vibratoDepth" :min="0" :max="100" :size="80" @change="updateVibrato" />
                  <span class="value-display-small">{{ vibratoDepth }} %</span>
                </div>
              </div>
            </div>

            <Divider />

            <!-- Tremolo (Amp Mod) -->
            <div class="mod-section">
              <h3 class="mod-title">Tremolo (Amp)</h3>
              <div class="dials-container-small">
                <div class="knob-group">
                  <label class="control-label-small">Rate</label>
                  <Knob v-model="tremoloRate" :min="0" :max="20" :step="0.1" :size="80" @change="updateTremolo" />
                  <span class="value-display-small">{{ tremoloRate.toFixed(1) }} Hz</span>
                </div>
                <div class="knob-group">
                  <label class="control-label-small">Depth</label>
                  <Knob v-model="tremoloDepth" :min="0" :max="100" :size="80" @change="updateTremolo" />
                  <span class="value-display-small">{{ tremoloDepth }} %</span>
                </div>
              </div>
            </div>

          </div>
        </template>
      </Card>

      <!-- Effects Panel -->
      <Card class="control-panel effects-panel">
        <template #title>
          <div class="panel-title">
            <i class="pi pi-sliders-h" style="margin-right: 0.5rem"></i>
            Effects Channel
          </div>
        </template>
        <template #content>
          <div class="controls-container">

            <div class="knob-group">
              <label for="vol-knob" class="control-label">Master Volume (dB)</label>
              <Knob
                v-model="volume"
                :min="-60"
                :max="0"
                :size="120"
                id="vol-knob"
                @change="updateVolume"
              />
              <span class="value-display">{{ volume }}</span>
            </div>

            <Divider />

            <div class="control-group">
              <label for="reverb-slider" class="control-label">
                Reverb Mix: {{ (reverbMix * 100).toFixed(0) }}%
              </label>
              <Slider
                v-model="reverbMix"
                :min="0"
                :max="1"
                :step="0.01"
                id="reverb-slider"
                @change="updateReverb"
                style="width: 80%; max-width: 250px;"
              />
            </div>

          </div>
        </template>
      </Card>

      </div>

      <!-- Sequence Recorder & Visual Piano Roll -->
      <SequencerPanel
        ref="sequencerRef"
        :synthType="synthType"
        :getSettingsSnapshot="getSettingsSnapshot"
        :applySettingsSnapshot="applySettingsSnapshot"
        :triggerNoteOn="triggerSequencerNoteOn"
        :triggerNoteOff="triggerSequencerNoteOff"
        :auditionNote="auditionNote"
        :releaseAllNotes="releaseAllNotes"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import * as Tone from 'tone'

import Card from 'primevue/card'
import Slider from 'primevue/slider'
import Knob from 'primevue/knob'
import Divider from 'primevue/divider'
import SelectButton from 'primevue/selectbutton'
import MoogSynthPanel from '../components/synth/MoogSynthPanel.vue'
import SequencerPanel from '../components/synth/SequencerPanel.vue'
import {
  MoogSynth,
  DEFAULT_MOOG_PARAMS,
  type MoogParams,
  type MoogPolyMode,
  type MoogRangeLabel,
  type MoogWaveform,
  type MoogNoiseType
} from '../components/synth/MoogSynth'
import type { SynthSettingsSnapshot } from '../components/synth/sequenceStorage'

// --- State ---
const route = useRoute()
const router = useRouter()

const parseNum = (val: any, defaultVal: number) => val !== undefined && val !== null && !isNaN(parseFloat(val)) ? parseFloat(val) : defaultVal;
const parseStr = (val: any, defaultVal: string) => val ? val : defaultVal;

const synthOptions = [
  { label: 'Poly Synth', value: 'poly' },
  { label: 'Analog Moog', value: 'moog' }
]
const synthType = ref<'poly' | 'moog'>(route.query.synth === 'moog' ? 'moog' : 'poly')

const moogParams = ref<MoogParams>({
  polyMode: parseStr(route.query.mpm, DEFAULT_MOOG_PARAMS.polyMode) as MoogPolyMode,
  osc1Range: parseStr(route.query.mo1r, DEFAULT_MOOG_PARAMS.osc1Range) as MoogRangeLabel,
  osc1Waveform: parseStr(route.query.mo1w, DEFAULT_MOOG_PARAMS.osc1Waveform) as MoogWaveform,
  osc1Level: parseNum(route.query.mo1l, DEFAULT_MOOG_PARAMS.osc1Level),
  osc2Range: parseStr(route.query.mo2r, DEFAULT_MOOG_PARAMS.osc2Range) as MoogRangeLabel,
  osc2Waveform: parseStr(route.query.mo2w, DEFAULT_MOOG_PARAMS.osc2Waveform) as MoogWaveform,
  osc2Detune: parseNum(route.query.mo2d, DEFAULT_MOOG_PARAMS.osc2Detune),
  osc2Level: parseNum(route.query.mo2l, DEFAULT_MOOG_PARAMS.osc2Level),
  osc3Range: parseStr(route.query.mo3r, DEFAULT_MOOG_PARAMS.osc3Range) as MoogRangeLabel,
  osc3Waveform: parseStr(route.query.mo3w, DEFAULT_MOOG_PARAMS.osc3Waveform) as MoogWaveform,
  osc3Detune: parseNum(route.query.mo3d, DEFAULT_MOOG_PARAMS.osc3Detune),
  osc3Level: parseNum(route.query.mo3l, DEFAULT_MOOG_PARAMS.osc3Level),
  noiseType: parseStr(route.query.mnt, DEFAULT_MOOG_PARAMS.noiseType) as MoogNoiseType,
  noiseLevel: parseNum(route.query.mnl, DEFAULT_MOOG_PARAMS.noiseLevel),
  drive: parseNum(route.query.mdrv, DEFAULT_MOOG_PARAMS.drive),
  glide: parseNum(route.query.mgld, DEFAULT_MOOG_PARAMS.glide),
  filterCutoff: parseNum(route.query.mfc, DEFAULT_MOOG_PARAMS.filterCutoff),
  filterResonance: parseNum(route.query.mfr, DEFAULT_MOOG_PARAMS.filterResonance),
  filterContour: parseNum(route.query.mfco, DEFAULT_MOOG_PARAMS.filterContour),
  filterAttack: parseNum(route.query.mfa, DEFAULT_MOOG_PARAMS.filterAttack),
  filterDecay: parseNum(route.query.mfd, DEFAULT_MOOG_PARAMS.filterDecay),
  filterSustain: parseNum(route.query.mfs, DEFAULT_MOOG_PARAMS.filterSustain),
  ampAttack: parseNum(route.query.maa, DEFAULT_MOOG_PARAMS.ampAttack),
  ampDecay: parseNum(route.query.mad, DEFAULT_MOOG_PARAMS.ampDecay),
  ampSustain: parseNum(route.query.mas, DEFAULT_MOOG_PARAMS.ampSustain),
  ampRelease: parseNum(route.query.mar, DEFAULT_MOOG_PARAMS.ampRelease)
})

const volume = ref(parseNum(route.query.vol, -10))
const reverbMix = ref(parseNum(route.query.rev, 0.2))

const osc1Waveform = ref(parseStr(route.query.o1w, 'sine'))
const osc1PulseWidth = ref(parseNum(route.query.o1pw, 0.5))

const osc2Waveform = ref(parseStr(route.query.o2w, 'sine'))
const osc2PulseWidth = ref(parseNum(route.query.o2pw, 0.5))
const osc2Detune = ref(parseNum(route.query.o2d, 10)) // Cents

const waveforms = ref(['sine', 'triangle', 'sawtooth', 'pulse'])

const vibratoRate = ref(parseNum(route.query.vr, 5))
const vibratoDepth = ref(parseNum(route.query.vd, 0)) // 0 to 100 %
const tremoloRate = ref(parseNum(route.query.tr, 5))
const tremoloDepth = ref(parseNum(route.query.td, 0)) // 0 to 100 %

const envAttack = ref(parseNum(route.query.ea, 0.1))
const envDecay = ref(parseNum(route.query.ed, 0.2))
const envSustain = ref(parseNum(route.query.es, 0.5))
const envRelease = ref(parseNum(route.query.er, 1))

const activeNotes = ref(new Set<string>())
const sequencerRef = ref<InstanceType<typeof SequencerPanel> | null>(null)

// Synchronize state changes to URL
watch([synthType, moogParams, volume, reverbMix, osc1Waveform, osc1PulseWidth, osc2Waveform, osc2PulseWidth, osc2Detune, vibratoRate, vibratoDepth, tremoloRate, tremoloDepth, envAttack, envDecay, envSustain, envRelease], () => {
  const baseQuery = {
    synth: synthType.value,
    vol: volume.value.toFixed(1),
    rev: reverbMix.value.toFixed(2),
    vr: vibratoRate.value.toFixed(1),
    vd: vibratoDepth.value.toFixed(0),
    tr: tremoloRate.value.toFixed(1),
    td: tremoloDepth.value.toFixed(0)
  }

  const synthQuery = synthType.value === 'moog'
    ? {
        mpm: moogParams.value.polyMode || 'poly',
        mo1r: moogParams.value.osc1Range,
        mo1w: moogParams.value.osc1Waveform,
        mo1l: moogParams.value.osc1Level.toFixed(2),
        mo2r: moogParams.value.osc2Range,
        mo2w: moogParams.value.osc2Waveform,
        mo2d: moogParams.value.osc2Detune.toFixed(0),
        mo2l: moogParams.value.osc2Level.toFixed(2),
        mo3r: moogParams.value.osc3Range,
        mo3w: moogParams.value.osc3Waveform,
        mo3d: moogParams.value.osc3Detune.toFixed(0),
        mo3l: moogParams.value.osc3Level.toFixed(2),
        mnt: moogParams.value.noiseType,
        mnl: moogParams.value.noiseLevel.toFixed(2),
        mdrv: moogParams.value.drive.toFixed(2),
        mgld: moogParams.value.glide.toFixed(2),
        mfc: Math.round(moogParams.value.filterCutoff).toString(),
        mfr: moogParams.value.filterResonance.toFixed(1),
        mfco: moogParams.value.filterContour.toFixed(1),
        mfa: moogParams.value.filterAttack.toFixed(2),
        mfd: moogParams.value.filterDecay.toFixed(2),
        mfs: moogParams.value.filterSustain.toFixed(2),
        maa: moogParams.value.ampAttack.toFixed(2),
        mad: moogParams.value.ampDecay.toFixed(2),
        mas: moogParams.value.ampSustain.toFixed(2),
        mar: moogParams.value.ampRelease.toFixed(2)
      }
    : {
        o1w: osc1Waveform.value,
        o1pw: osc1PulseWidth.value.toFixed(2),
        o2w: osc2Waveform.value,
        o2pw: osc2PulseWidth.value.toFixed(2),
        o2d: osc2Detune.value.toFixed(0),
        ea: envAttack.value.toFixed(2),
        ed: envDecay.value.toFixed(2),
        es: envSustain.value.toFixed(2),
        er: envRelease.value.toFixed(2)
      }

  router.replace({
    query: {
      ...baseQuery,
      ...synthQuery
    }
  }).catch(() => {})
}, { deep: true })

// --- Keyboard Definition ---
const pianoKeys = [
  { note: 'C4', name: 'C', keyMapping: 'a', type: 'white' as const },
  { note: 'C#4', name: 'C#', keyMapping: 'w', type: 'black' as const },
  { note: 'D4', name: 'D', keyMapping: 's', type: 'white' as const },
  { note: 'D#4', name: 'D#', keyMapping: 'e', type: 'black' as const },
  { note: 'E4', name: 'E', keyMapping: 'd', type: 'white' as const },
  { note: 'F4', name: 'F', keyMapping: 'f', type: 'white' as const },
  { note: 'F#4', name: 'F#', keyMapping: 't', type: 'black' as const },
  { note: 'G4', name: 'G', keyMapping: 'g', type: 'white' as const },
  { note: 'G#4', name: 'G#', keyMapping: 'y', type: 'black' as const },
  { note: 'A4', name: 'A', keyMapping: 'h', type: 'white' as const },
  { note: 'A#4', name: 'A#', keyMapping: 'u', type: 'black' as const },
  { note: 'B4', name: 'B', keyMapping: 'j', type: 'white' as const },
  { note: 'C5', name: 'C', keyMapping: 'k', type: 'white' as const },
]

const keyToNoteMap = pianoKeys.reduce((acc, key) => {
  acc[key.keyMapping] = key.note;
  return acc;
}, {} as Record<string, string>);

// --- Tone.js Audio Nodes ---
let polySynth: any = null
let polySynth2: any = null
let moogSynth: MoogSynth | null = null
let fxChannel: any = null
let masterVolume: any = null
let reverbEffect: any = null
let tremoloGain: any = null
let tremoloLFO: any = null
let vibratoEffect: any = null

let initAudioPromise: Promise<void> | null = null

const initAudio = async () => {
  if (polySynth) return
  if (initAudioPromise) return initAudioPromise

  initAudioPromise = (async () => {
    console.log('Initializing audio engine...')
    
    // 1. Core Output
    masterVolume = new Tone.Volume(volume.value).toDestination()
    fxChannel = new Tone.Channel().connect(masterVolume)

    // 2. Initializing Synths
    const commonSynthParams = {
      envelope: {
        attack: envAttack.value,
        decay: envDecay.value,
        sustain: envSustain.value,
        release: envRelease.value
      }
    }

    polySynth = new Tone.PolySynth(Tone.Synth, {
      ...commonSynthParams,
      oscillator: {
        type: osc1Waveform.value === 'pulse' ? 'pulse' : (osc1Waveform.value as any),
        ...(osc1Waveform.value === 'pulse' && { width: osc1PulseWidth.value })
      }
    }).connect(fxChannel)

    polySynth2 = new Tone.PolySynth(Tone.Synth, {
      ...commonSynthParams,
      detune: osc2Detune.value,
      oscillator: {
        type: osc2Waveform.value === 'pulse' ? 'pulse' : (osc2Waveform.value as any),
        ...(osc2Waveform.value === 'pulse' && { width: osc2PulseWidth.value })
      }
    }).connect(fxChannel)

    // 3. Deferred Effects (Adding them later to ensure core sound works)
    reverbEffect = new Tone.Reverb({ decay: 3, wet: reverbMix.value })
    vibratoEffect = new Tone.Vibrato({ frequency: vibratoRate.value, depth: vibratoDepth.value / 100 })
    
    tremoloGain = new Tone.Gain(1)
    tremoloLFO = new Tone.LFO({
      frequency: tremoloRate.value,
      min: 1 - (tremoloDepth.value / 100),
      max: 1
    }).start()
    tremoloLFO.connect(tremoloGain.gain)

    // 4. Classic Analog Moog Synth
    moogSynth = new MoogSynth(moogParams.value)

    // Wire in effects if they are active
    polySynth.disconnect()
    polySynth2.disconnect()
    polySynth.chain(vibratoEffect, reverbEffect, tremoloGain, fxChannel)
    polySynth2.connect(vibratoEffect)
    moogSynth.connect(vibratoEffect)
    
    console.log('Audio engine initialized.')
  })()

  return initAudioPromise
}

watch(synthType, () => {
  polySynth?.releaseAll()
  polySynth2?.releaseAll()
  moogSynth?.releaseAll()
  activeNotes.value.clear()
})

// --- Interaction & Handlers ---

const triggerEngineAttack = (note: string) => {
  if (synthType.value === 'moog') {
    moogSynth?.triggerAttack(note)
  } else if (polySynth && polySynth2) {
    polySynth.triggerAttack(note)
    polySynth2.triggerAttack(note)
  }
}

const triggerEngineRelease = (note: string) => {
  if (synthType.value === 'moog') {
    moogSynth?.triggerRelease(note)
  } else {
    polySynth?.triggerRelease(note)
    polySynth2?.triggerRelease(note)
  }
}

const playNote = async (note: string) => {
  try {
    await Tone.start()
    await initAudio()

    if (!activeNotes.value.has(note)) {
      activeNotes.value.add(note)
      triggerEngineAttack(note)
      sequencerRef.value?.recordNoteOn(note)
    }
  } catch (err) {
    console.error('Audio playback error:', err)
  }
}

const stopNote = (note: string) => {
  if (activeNotes.value.has(note)) {
    activeNotes.value.delete(note)
    triggerEngineRelease(note)
    sequencerRef.value?.recordNoteOff(note)
  }
}

const triggerSequencerNoteOn = async (note: string) => {
  try {
    await Tone.start()
    await initAudio()
    activeNotes.value.add(note)
    triggerEngineAttack(note)
  } catch (err) {
    console.error('Sequencer playback error:', err)
  }
}

const triggerSequencerNoteOff = (note: string) => {
  activeNotes.value.delete(note)
  triggerEngineRelease(note)
}

const auditionNote = async (note: string, durationSec = 0.25) => {
  try {
    await Tone.start()
    await initAudio()
    triggerEngineAttack(note)
    setTimeout(() => {
      triggerEngineRelease(note)
    }, Math.max(50, durationSec * 1000))
  } catch (err) {
    console.error('Audition error:', err)
  }
}

const releaseAllNotes = () => {
  polySynth?.releaseAll()
  polySynth2?.releaseAll()
  moogSynth?.releaseAll()
  activeNotes.value.clear()
}

const getSettingsSnapshot = (): SynthSettingsSnapshot => ({
  synthType: synthType.value,
  polyParams: {
    osc1Waveform: osc1Waveform.value,
    osc1PulseWidth: osc1PulseWidth.value,
    osc2Waveform: osc2Waveform.value,
    osc2PulseWidth: osc2PulseWidth.value,
    osc2Detune: osc2Detune.value,
    envAttack: envAttack.value,
    envDecay: envDecay.value,
    envSustain: envSustain.value,
    envRelease: envRelease.value
  },
  moogParams: { ...moogParams.value },
  modulators: {
    vibratoRate: vibratoRate.value,
    vibratoDepth: vibratoDepth.value,
    tremoloRate: tremoloRate.value,
    tremoloDepth: tremoloDepth.value
  },
  effects: {
    volume: volume.value,
    reverbMix: reverbMix.value
  }
})

const applySettingsSnapshot = (settings: SynthSettingsSnapshot) => {
  if (!settings) return
  if (settings.synthType === 'moog' || settings.synthType === 'poly') {
    synthType.value = settings.synthType
  }
  if (settings.polyParams) {
    const p = settings.polyParams
    if (p.osc1Waveform !== undefined) osc1Waveform.value = p.osc1Waveform
    if (p.osc1PulseWidth !== undefined) osc1PulseWidth.value = Number(p.osc1PulseWidth)
    if (p.osc2Waveform !== undefined) osc2Waveform.value = p.osc2Waveform
    if (p.osc2PulseWidth !== undefined) osc2PulseWidth.value = Number(p.osc2PulseWidth)
    if (p.osc2Detune !== undefined) osc2Detune.value = Number(p.osc2Detune)
    if (p.envAttack !== undefined) envAttack.value = Number(p.envAttack)
    if (p.envDecay !== undefined) envDecay.value = Number(p.envDecay)
    if (p.envSustain !== undefined) envSustain.value = Number(p.envSustain)
    if (p.envRelease !== undefined) envRelease.value = Number(p.envRelease)
    updateSynthParams()
  }
  if (settings.moogParams) {
    moogParams.value = { ...DEFAULT_MOOG_PARAMS, ...settings.moogParams }
    updateMoogParams(moogParams.value)
  }
  if (settings.modulators) {
    const m = settings.modulators
    if (m.vibratoRate !== undefined) vibratoRate.value = Number(m.vibratoRate)
    if (m.vibratoDepth !== undefined) vibratoDepth.value = Number(m.vibratoDepth)
    if (m.tremoloRate !== undefined) tremoloRate.value = Number(m.tremoloRate)
    if (m.tremoloDepth !== undefined) tremoloDepth.value = Number(m.tremoloDepth)
    updateVibrato()
    updateTremolo()
  }
  if (settings.effects) {
    const fx = settings.effects
    if (fx.volume !== undefined) volume.value = Number(fx.volume)
    if (fx.reverbMix !== undefined) reverbMix.value = Number(fx.reverbMix)
    updateVolume()
    updateReverb()
  }
}

const updateMoogParams = (params: MoogParams) => {
  if (moogSynth) {
    moogSynth.updateParams(params || moogParams.value)
  }
}

const updateVolume = () => {
  if (masterVolume) masterVolume.volume.rampTo(volume.value, 0.1)
}

const updateReverb = () => {
  if (reverbEffect) reverbEffect.wet.value = reverbMix.value
}

const updateSynthParams = () => {
  if (polySynth) {
    polySynth.set({
      oscillator: {
        type: osc1Waveform.value === 'pulse' ? 'pulse' : (osc1Waveform.value as any),
        ...(osc1Waveform.value === 'pulse' && { width: osc1PulseWidth.value })
      },
      envelope: {
        attack: envAttack.value,
        decay: envDecay.value,
        sustain: envSustain.value,
        release: envRelease.value
      }
    })
  }
  
  if (polySynth2) {
    polySynth2.set({
      detune: osc2Detune.value,
      oscillator: {
        type: osc2Waveform.value === 'pulse' ? 'pulse' : (osc2Waveform.value as any),
        ...(osc2Waveform.value === 'pulse' && { width: osc2PulseWidth.value })
      },
      envelope: {
        attack: envAttack.value,
        decay: envDecay.value,
        sustain: envSustain.value,
        release: envRelease.value
      }
    })
  }
}

const updateVibrato = () => {
  if (vibratoEffect) {
    vibratoEffect.frequency.value = vibratoRate.value
    vibratoEffect.depth.value = vibratoDepth.value / 100
  }
}

const updateTremolo = () => {
  if (tremoloLFO) {
    tremoloLFO.frequency.value = tremoloRate.value
    tremoloLFO.min = 1 - (tremoloDepth.value / 100)
  }
}

// --- ADSR Visualizer Logic ---
const adsrPoints = computed(() => {
  const a = envAttack.value
  const d = envDecay.value
  const s = envSustain.value
  const r = envRelease.value
  const sustainWidth = 1 
  const totalTime = a + d + sustainWidth + r || 0.001
  const p1 = `0,100`
  const p2 = `${(a / totalTime) * 100},0`
  const p3 = `${((a + d) / totalTime) * 100},${100 - (s * 100)}`
  const p4 = `${((a + d + sustainWidth) / totalTime) * 100},${100 - (s * 100)}`
  const p5 = `100,100`
  return `${p1} ${p2} ${p3} ${p4} ${p5}`
})

const adsrPolygonPoints = computed(() => {
  return `${adsrPoints.value} 0,100`
})

const isTypingInInput = (target: EventTarget | null) => {
  const el = target as HTMLElement | null
  const tag = el?.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(el?.isContentEditable)
}

const handleKeyDown = (e: KeyboardEvent) => {
  if (e.repeat || isTypingInInput(e.target)) return;
  const note = keyToNoteMap[e.key.toLowerCase()];
  if (note) playNote(note);
}

const handleKeyUp = (e: KeyboardEvent) => {
  if (isTypingInInput(e.target)) return;
  const note = keyToNoteMap[e.key.toLowerCase()];
  if (note) stopNote(note);
}

onMounted(() => {
  window.addEventListener('keydown', handleKeyDown)
  window.addEventListener('keyup', handleKeyUp)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeyDown)
  window.removeEventListener('keyup', handleKeyUp)
  if (polySynth) polySynth.dispose()
  if (polySynth2) polySynth2.dispose()
  if (moogSynth) moogSynth.dispose()
  if (fxChannel) fxChannel.dispose()
  if (reverbEffect) reverbEffect.dispose()
  if (tremoloGain) tremoloGain.dispose()
  if (tremoloLFO) tremoloLFO.dispose()
  if (vibratoEffect) vibratoEffect.dispose()
  if (masterVolume) masterVolume.dispose()
})
</script>

<style scoped>
.home-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 10rem 2rem 4rem 2rem;
  background-color: transparent;
}

.page-layout {
  display: flex;
  flex-direction: column;
  gap: 2rem;
  width: 100%;
  max-width: 1300px;
}

.panels-wrapper {
  display: flex;
  flex-wrap: wrap;
  gap: 2rem;
  width: 100%;
  justify-content: center;
}

@media (min-width: 1024px) {
  .panels-wrapper {
    flex-wrap: nowrap;
    align-items: flex-start;
  }
}

.control-panel {
  flex: 1 1 320px;
  background: #1a1a24 !important;
  border: 1px solid rgba(255, 255, 255, 0.1) !important;
  box-shadow: 0 10px 30px rgba(0,0,0,0.5) !important;
}

/* Fix for SelectButton backgrounds */
:deep(.p-selectbutton) {
  background: #fff !important;
  border-radius: 6px !important;
  padding: 2px !important;
  border: 1px solid #ccc !important;
  overflow: hidden;
}

:deep(.p-selectbutton .p-button) {
  background: transparent !important;
  border: none !important;
  color: #333 !important;
  font-weight: 600 !important;
  padding: 0.5rem 1rem !important;
}

:deep(.p-selectbutton .p-button.p-highlight) {
  background: #00ffcc !important;
  color: #000 !important;
}

.synth-panel {
  flex: 1.5 1 450px;
  border-top: 4px solid var(--p-primary-color) !important;
  transition: border-color 0.2s ease;
}

.synth-panel.moog-active {
  border-top-color: #f59e0b !important;
}

.synth-panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.effects-panel {
  border-top: 4px solid var(--p-primary-color) !important;
}

.modulators-panel {
  border-top: 4px solid var(--p-orange-500) !important;
}

.panel-title {
  display: flex;
  align-items: center;
  font-size: 1.25rem;
  font-weight: 700;
  color: #fff !important;
}

/* Force all text elements inside the synth to be white */
:deep(.p-card-title),
:deep(.p-card-content),
:deep(.control-label),
:deep(.control-label-small),
:deep(label),
:deep(.value-display),
:deep(.value-display-small),
:deep(.mod-title) {
  color: #fff !important;
  opacity: 1 !important;
}

.controls-container {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  margin-top: 1rem;
}

.knob-group {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
}

.control-group {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
}

.waveform-selector {
  display: flex;
  justify-content: center;
}

.control-label {
  font-size: 0.95rem;
  font-weight: 600;
  color: #fff !important;
  text-align: center;
  text-transform: uppercase;
  letter-spacing: 1px;
}

.value-display {
  font-family: monospace;
  font-size: 1.25rem;
  font-weight: bold;
  color: var(--p-primary-color);
}

/* Modulators Specific Styles */
.mod-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
}

.mod-title {
  font-size: 1.1rem;
  margin: 0 0 0.5rem 0;
  color: #fff !important;
}

.dials-container-small {
  display: flex;
  gap: 2rem;
  justify-content: center;
}

.control-label-small {
  font-size: 0.85rem;
  font-weight: 600;
  color: #fff !important;
  text-align: center;
  text-transform: uppercase;
  letter-spacing: 1px;
}

.value-display-small {
  font-family: monospace;
  font-size: 1rem;
  font-weight: bold;
  color: var(--p-primary-color);
  margin-top: -0.5rem;
}

/* ADSR Editor Styles */
.adsr-container {
  display: flex;
  gap: 1rem;
  justify-content: center;
  width: 100%;
}

.adsr-visualizer {
  width: 100%;
  height: 100px;
  background-color: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 4px;
  margin-bottom: 1rem;
  overflow: hidden;
}

.adsr-svg {
  width: 100%;
  height: 100%;
  display: block;
}

.adsr-line {
  fill: none;
  stroke: var(--p-primary-color);
  stroke-width: 2;
  vector-effect: non-scaling-stroke;
}

.adsr-fill {
  fill: var(--p-primary-color);
  opacity: 0.15;
}

/* Keyboard Styles */
.keyboard {
  display: flex;
  position: relative;
  height: 160px;
  width: 100%;
  max-width: 450px;
  justify-content: center;
  margin-top: 1rem;
  padding-bottom: 1rem;
}

.key {
  position: relative;
  border: 1px solid rgba(0, 0, 0, 0.3);
  border-radius: 0 0 4px 4px;
  cursor: pointer;
  user-select: none;
  transition: background-color 0.1s;
  display: flex;
  align-items: flex-end;
  justify-content: center;
}

.key.white {
  background-color: #eee;
  flex: 1;
  height: 100%;
  z-index: 1;
  padding-bottom: 10px;
}

.key.white.active {
  background-color: #fff;
}

.key.black {
  background-color: #222;
  width: 32px;
  height: 60%;
  margin-left: -14px;
  margin-right: -14px;
  z-index: 2;
  border-radius: 0 0 4px 4px;
}

.key.black.active {
  background-color: var(--p-primary-color);
}

.key-label {
  font-size: 0.75rem;
  font-weight: bold;
  color: #666;
  pointer-events: none;
}

.key-label.black-label {
  color: #999;
}
</style>
