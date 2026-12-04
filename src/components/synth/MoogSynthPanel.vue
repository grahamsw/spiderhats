<template>
  <div class="moog-panel">
    <!-- Presets & Performance Row -->
    <div class="moog-section">
      <div class="section-header">
        <span class="section-title">Presets &amp; Analog Stage</span>
        <SelectButton
          :modelValue="modelValue.polyMode || 'poly'"
          @update:modelValue="updateField('polyMode', $event)"
          :options="polyModeOptions"
          optionLabel="label"
          optionValue="value"
          :allowEmpty="false"
          size="small"
          aria-label="Moog Voice Mode"
        />
      </div>

      <div class="preset-row">
        <Select
          v-model="selectedPreset"
          :options="presetNames"
          placeholder="Select Preset"
          class="preset-select"
          @change="applyPreset"
        />
      </div>

      <div class="dials-row">
        <div class="knob-group-small">
          <label class="control-label-small">Glide</label>
          <Knob
            :modelValue="modelValue.glide"
            @update:modelValue="updateField('glide', $event)"
            :min="0"
            :max="0.5"
            :step="0.01"
            :size="56"
            valueColor="#f59e0b"
          />
          <span class="value-display-small">{{ (modelValue.glide * 1000).toFixed(0) }} ms</span>
        </div>

        <div class="knob-group-small">
          <label class="control-label-small">Overload Drive</label>
          <Knob
            :modelValue="modelValue.drive"
            @update:modelValue="updateField('drive', $event)"
            :min="0"
            :max="1"
            :step="0.01"
            :size="56"
            valueColor="#f59e0b"
          />
          <span class="value-display-small">{{ Math.round(modelValue.drive * 100) }}%</span>
        </div>

        <div class="knob-group-small">
          <label class="control-label-small">Noise ({{ modelValue.noiseType }})</label>
          <Knob
            :modelValue="modelValue.noiseLevel"
            @update:modelValue="updateField('noiseLevel', $event)"
            :min="0"
            :max="1"
            :step="0.01"
            :size="56"
            valueColor="#f59e0b"
          />
          <span class="value-display-small">{{ Math.round(modelValue.noiseLevel * 100) }}%</span>
        </div>
      </div>

      <div class="noise-toggle">
        <SelectButton
          :modelValue="modelValue.noiseType"
          @update:modelValue="updateField('noiseType', $event)"
          :options="['pink', 'white']"
          :allowEmpty="false"
          size="small"
        />
      </div>
    </div>

    <Divider />

    <!-- 3-Oscillator Bank & Mixer -->
    <div class="moog-section">
      <div class="section-header">
        <span class="section-title">Oscillator Bank &amp; Mixer</span>
      </div>

      <!-- Oscillator 1 -->
      <div class="osc-row">
        <div class="osc-header">
          <span class="osc-badge">OSC 1</span>
          <SelectButton
            :modelValue="modelValue.osc1Range"
            @update:modelValue="updateField('osc1Range', $event)"
            :options="rangeLabels"
            :allowEmpty="false"
            size="small"
          />
        </div>
        <div class="osc-controls">
          <SelectButton
            :modelValue="modelValue.osc1Waveform"
            @update:modelValue="updateField('osc1Waveform', $event)"
            :options="MOOG_WAVEFORMS"
            :allowEmpty="false"
            size="small"
          />
          <div class="knob-group-small">
            <label class="control-label-small">Level</label>
            <Knob
              :modelValue="modelValue.osc1Level"
              @update:modelValue="updateField('osc1Level', $event)"
              :min="0"
              :max="1"
              :step="0.01"
              :size="52"
              valueColor="#f59e0b"
            />
            <span class="value-display-small">{{ Math.round(modelValue.osc1Level * 100) }}%</span>
          </div>
        </div>
      </div>

      <!-- Oscillator 2 -->
      <div class="osc-row">
        <div class="osc-header">
          <span class="osc-badge">OSC 2</span>
          <SelectButton
            :modelValue="modelValue.osc2Range"
            @update:modelValue="updateField('osc2Range', $event)"
            :options="rangeLabels"
            :allowEmpty="false"
            size="small"
          />
        </div>
        <div class="osc-controls">
          <SelectButton
            :modelValue="modelValue.osc2Waveform"
            @update:modelValue="updateField('osc2Waveform', $event)"
            :options="MOOG_WAVEFORMS"
            :allowEmpty="false"
            size="small"
          />
          <div class="osc-knobs">
            <div class="knob-group-small">
              <label class="control-label-small">Detune</label>
              <Knob
                :modelValue="modelValue.osc2Detune"
                @update:modelValue="updateField('osc2Detune', $event)"
                :min="-50"
                :max="50"
                :step="1"
                :size="52"
                valueColor="#f59e0b"
              />
              <span class="value-display-small">{{ modelValue.osc2Detune }} c</span>
            </div>
            <div class="knob-group-small">
              <label class="control-label-small">Level</label>
              <Knob
                :modelValue="modelValue.osc2Level"
                @update:modelValue="updateField('osc2Level', $event)"
                :min="0"
                :max="1"
                :step="0.01"
                :size="52"
                valueColor="#f59e0b"
              />
              <span class="value-display-small">{{ Math.round(modelValue.osc2Level * 100) }}%</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Oscillator 3 -->
      <div class="osc-row">
        <div class="osc-header">
          <span class="osc-badge">OSC 3</span>
          <SelectButton
            :modelValue="modelValue.osc3Range"
            @update:modelValue="updateField('osc3Range', $event)"
            :options="rangeLabels"
            :allowEmpty="false"
            size="small"
          />
        </div>
        <div class="osc-controls">
          <SelectButton
            :modelValue="modelValue.osc3Waveform"
            @update:modelValue="updateField('osc3Waveform', $event)"
            :options="MOOG_WAVEFORMS"
            :allowEmpty="false"
            size="small"
          />
          <div class="osc-knobs">
            <div class="knob-group-small">
              <label class="control-label-small">Detune</label>
              <Knob
                :modelValue="modelValue.osc3Detune"
                @update:modelValue="updateField('osc3Detune', $event)"
                :min="-50"
                :max="50"
                :step="1"
                :size="52"
                valueColor="#f59e0b"
              />
              <span class="value-display-small">{{ modelValue.osc3Detune }} c</span>
            </div>
            <div class="knob-group-small">
              <label class="control-label-small">Level</label>
              <Knob
                :modelValue="modelValue.osc3Level"
                @update:modelValue="updateField('osc3Level', $event)"
                :min="0"
                :max="1"
                :step="0.01"
                :size="52"
                valueColor="#f59e0b"
              />
              <span class="value-display-small">{{ Math.round(modelValue.osc3Level * 100) }}%</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <Divider />

    <!-- 24 dB/oct Ladder Filter -->
    <div class="moog-section">
      <div class="section-header">
        <span class="section-title">24 dB/oct Ladder Filter</span>
      </div>

      <div class="cutoff-slider-group">
        <label class="control-label-small">
          Cutoff Frequency: <strong>{{ Math.round(modelValue.filterCutoff) }} Hz</strong>
        </label>
        <Slider
          :modelValue="cutoffSliderPos"
          @update:modelValue="onCutoffSliderChange"
          :min="0"
          :max="100"
          :step="0.5"
          class="cutoff-slider"
        />
      </div>

      <div class="dials-row">
        <div class="knob-group-small">
          <label class="control-label-small">Emphasis (Q)</label>
          <Knob
            :modelValue="modelValue.filterResonance"
            @update:modelValue="updateField('filterResonance', $event)"
            :min="0.5"
            :max="18"
            :step="0.5"
            :size="58"
            valueColor="#f59e0b"
          />
          <span class="value-display-small">{{ modelValue.filterResonance.toFixed(1) }}</span>
        </div>

        <div class="knob-group-small">
          <label class="control-label-small">Contour Amt</label>
          <Knob
            :modelValue="modelValue.filterContour"
            @update:modelValue="updateField('filterContour', $event)"
            :min="0"
            :max="5"
            :step="0.1"
            :size="58"
            valueColor="#f59e0b"
          />
          <span class="value-display-small">{{ modelValue.filterContour.toFixed(1) }} oct</span>
        </div>
      </div>

      <div class="sub-label">Filter Contour</div>
      <div class="dials-row">
        <div class="knob-group-small">
          <label class="control-label-small">Attack</label>
          <Knob
            :modelValue="modelValue.filterAttack"
            @update:modelValue="updateField('filterAttack', $event)"
            :min="0.005"
            :max="2"
            :step="0.01"
            :size="52"
            valueColor="#f59e0b"
          />
          <span class="value-display-small">{{ modelValue.filterAttack.toFixed(2) }}s</span>
        </div>
        <div class="knob-group-small">
          <label class="control-label-small">Decay</label>
          <Knob
            :modelValue="modelValue.filterDecay"
            @update:modelValue="updateField('filterDecay', $event)"
            :min="0.01"
            :max="3"
            :step="0.01"
            :size="52"
            valueColor="#f59e0b"
          />
          <span class="value-display-small">{{ modelValue.filterDecay.toFixed(2) }}s</span>
        </div>
        <div class="knob-group-small">
          <label class="control-label-small">Sustain</label>
          <Knob
            :modelValue="modelValue.filterSustain"
            @update:modelValue="updateField('filterSustain', $event)"
            :min="0"
            :max="1"
            :step="0.01"
            :size="52"
            valueColor="#f59e0b"
          />
          <span class="value-display-small">{{ modelValue.filterSustain.toFixed(2) }}</span>
        </div>
      </div>
    </div>

    <Divider />

    <!-- Loudness Contour (ADSR) -->
    <div class="moog-section">
      <div class="section-header">
        <span class="section-title">Loudness Contour</span>
      </div>

      <div class="adsr-visualizer">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" class="adsr-svg">
          <polygon :points="ampAdsrPolygonPoints" class="adsr-fill" />
          <polyline :points="ampAdsrPoints" class="adsr-line" />
        </svg>
      </div>

      <div class="adsr-container">
        <div class="knob-group-small">
          <label class="control-label-small">Attack</label>
          <Knob
            :modelValue="modelValue.ampAttack"
            @update:modelValue="updateField('ampAttack', $event)"
            :min="0.005"
            :max="2"
            :step="0.01"
            :size="54"
            valueColor="#f59e0b"
          />
          <span class="value-display-small">{{ modelValue.ampAttack.toFixed(2) }}s</span>
        </div>
        <div class="knob-group-small">
          <label class="control-label-small">Decay</label>
          <Knob
            :modelValue="modelValue.ampDecay"
            @update:modelValue="updateField('ampDecay', $event)"
            :min="0.01"
            :max="2"
            :step="0.01"
            :size="54"
            valueColor="#f59e0b"
          />
          <span class="value-display-small">{{ modelValue.ampDecay.toFixed(2) }}s</span>
        </div>
        <div class="knob-group-small">
          <label class="control-label-small">Sustain</label>
          <Knob
            :modelValue="modelValue.ampSustain"
            @update:modelValue="updateField('ampSustain', $event)"
            :min="0"
            :max="1"
            :step="0.01"
            :size="54"
            valueColor="#f59e0b"
          />
          <span class="value-display-small">{{ modelValue.ampSustain.toFixed(2) }}</span>
        </div>
        <div class="knob-group-small">
          <label class="control-label-small">Release</label>
          <Knob
            :modelValue="modelValue.ampRelease"
            @update:modelValue="updateField('ampRelease', $event)"
            :min="0.01"
            :max="4"
            :step="0.01"
            :size="54"
            valueColor="#f59e0b"
          />
          <span class="value-display-small">{{ modelValue.ampRelease.toFixed(2) }}s</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import Knob from 'primevue/knob'
import Slider from 'primevue/slider'
import SelectButton from 'primevue/selectbutton'
import Select from 'primevue/select'
import Divider from 'primevue/divider'
import { MOOG_RANGES, MOOG_WAVEFORMS, MOOG_PRESETS, type MoogParams } from './MoogSynth'

const props = defineProps<{
  modelValue: MoogParams
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: MoogParams): void
}>()

const polyModeOptions = [
  { label: 'POLY (6v)', value: 'poly' },
  { label: 'MONO', value: 'mono' }
]
const rangeLabels = MOOG_RANGES.map((r) => r.label)
const presetNames = Object.keys(MOOG_PRESETS)
const selectedPreset = ref<string>('Poly Brass')

const updateField = <K extends keyof MoogParams>(key: K, value: MoogParams[K] | null | undefined) => {
  if (value === null || value === undefined) return
  emit('update:modelValue', {
    ...props.modelValue,
    [key]: value
  })
}

const applyPreset = () => {
  const preset = MOOG_PRESETS[selectedPreset.value]
  if (preset) {
    emit('update:modelValue', { ...preset })
  }
}

const MIN_CUTOFF = 40
const MAX_CUTOFF = 12000

const cutoffSliderPos = computed(() => {
  const clamped = Math.max(MIN_CUTOFF, Math.min(MAX_CUTOFF, props.modelValue.filterCutoff))
  const ratio = Math.log(clamped / MIN_CUTOFF) / Math.log(MAX_CUTOFF / MIN_CUTOFF)
  return Math.round(ratio * 1000) / 10
})

const onCutoffSliderChange = (pos: number | number[]) => {
  const numericPos = Array.isArray(pos) ? (pos[0] ?? 0) : pos
  const hz = MIN_CUTOFF * Math.pow(MAX_CUTOFF / MIN_CUTOFF, numericPos / 100)
  updateField('filterCutoff', Math.round(hz))
}

const ampAdsrPoints = computed(() => {
  const a = props.modelValue.ampAttack
  const d = props.modelValue.ampDecay
  const s = props.modelValue.ampSustain
  const r = props.modelValue.ampRelease

  const sustainWidth = 1
  const totalTime = a + d + sustainWidth + r || 0.001

  const p1 = `0,100`
  const p2 = `${(a / totalTime) * 100},0`
  const p3 = `${((a + d) / totalTime) * 100},${100 - s * 100}`
  const p4 = `${((a + d + sustainWidth) / totalTime) * 100},${100 - s * 100}`
  const p5 = `100,100`

  return `${p1} ${p2} ${p3} ${p4} ${p5}`
})

const ampAdsrPolygonPoints = computed(() => `${ampAdsrPoints.value} 0,100`)
</script>

<style scoped>
.moog-panel {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  width: 100%;
}

.moog-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
  width: 100%;
}

.section-header {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  width: 100%;
}

.section-title {
  font-size: 0.95rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: #f59e0b;
}

.mono-badge {
  font-size: 0.65rem;
  letter-spacing: 0.06em;
}

.preset-row {
  width: 100%;
  display: flex;
  justify-content: center;
}

.preset-select {
  width: 100%;
  max-width: 240px;
}

.noise-toggle {
  display: flex;
  justify-content: center;
}

.dials-row {
  display: flex;
  flex-wrap: wrap;
  gap: 1.25rem;
  justify-content: center;
  width: 100%;
}

.osc-row {
  width: 100%;
  padding: 0.65rem 0.75rem;
  border-radius: 6px;
  border: 1px solid rgba(245, 158, 11, 0.25);
  background: rgba(245, 158, 11, 0.06);
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}

.osc-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.osc-badge {
  font-family: monospace;
  font-size: 0.8rem;
  font-weight: 700;
  padding: 0.15rem 0.45rem;
  border-radius: 4px;
  background-color: #f59e0b;
  color: #111;
  letter-spacing: 0.05em;
}

.osc-controls {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.osc-knobs {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.cutoff-slider-group {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.6rem;
  width: 100%;
  padding: 0 0.5rem;
}

.cutoff-slider {
  width: 90%;
  max-width: 340px;
}

.sub-label {
  font-size: 0.8rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: rgba(255, 255, 255, 0.8);
  margin-top: 0.25rem;
}

.knob-group-small {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.35rem;
}

.control-label-small {
  font-size: 0.8rem;
  font-weight: 600;
  color: #fff;
  text-align: center;
}

.value-display-small {
  font-family: monospace;
  font-size: 0.85rem;
  font-weight: 700;
  color: #f59e0b !important;
  margin-top: -0.35rem;
}

.adsr-container {
  display: flex;
  gap: 0.75rem;
  justify-content: center;
  width: 100%;
  flex-wrap: wrap;
}

.adsr-visualizer {
  width: 100%;
  height: 70px;
  background-color: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 4px;
  overflow: hidden;
}

.adsr-svg {
  width: 100%;
  height: 100%;
  display: block;
}

.adsr-line {
  fill: none;
  stroke: #f59e0b;
  stroke-width: 2;
  vector-effect: non-scaling-stroke;
}

.adsr-fill {
  fill: #f59e0b;
  opacity: 0.16;
}
</style>
