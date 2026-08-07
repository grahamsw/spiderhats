<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { Runtime, Adapter } from '@web-sonify/core'
import { ToneSonifier } from '@web-sonify/tone'
import { GeigerSonifier } from '@web-sonify/geiger'
import { PurrSonifier } from '@web-sonify/purr'
import { EngineSonifier } from '@web-sonify/engine'
import { LiquidSonifier } from '@web-sonify/liquid'
import { MalletSonifier } from '@web-sonify/mallet'
import { DroneSonifier } from '@web-sonify/drone'
import { VoscSonifier } from '@web-sonify/vosc'

// Import worklets as URLs
// @ts-ignore
import liquidWorkletUrl from '../../lib/web-sonifier/packages/liquid/src/LiquidResonatorProcessor.js?url'
// @ts-ignore
import droneWorkletUrl from '../../lib/web-sonifier/packages/drone-sonifier/src/DroneResonatorProcessor.js?url'
// @ts-ignore
import voscWorkletUrl from '../../lib/web-sonifier/packages/vosc/src/VoscProcessor.js?url'

// PrimeVue components
import Button from 'primevue/button'
import Select from 'primevue/select'
import Slider from 'primevue/slider'
import Dialog from 'primevue/dialog'
import InputNumber from 'primevue/inputnumber'

// Subclass to inject custom processor URLs
class CustomLiquidSonifier extends LiquidSonifier {
  constructor() {
    super(liquidWorkletUrl)
  }
}

class CustomDroneSonifier extends DroneSonifier {
  constructor() {
    super(droneWorkletUrl)
  }
}

class CustomVoscSonifier extends VoscSonifier {
  constructor() {
    super(voscWorkletUrl)
  }
}

// ---------------------------------------------------------------------------
// UI Configs and Metadata
// ---------------------------------------------------------------------------
const SONIFIER_OPTIONS = [
  { value: 'tone', label: 'Continuous Tone' },
  { value: 'geiger', label: 'Geiger Counter' },
  { value: 'purr', label: 'Purr' },
  { value: 'engine', label: 'Engine' },
  { value: 'liquid', label: 'Liquid Resonator' },
  { value: 'mallet', label: 'Mallet' },
  { value: 'drone', label: 'Drone' },
  { value: 'vosc', label: 'VOSC (Wavetable)' }
]

const FEED_RATE_OPTIONS = [
  { value: 200, label: 'Fast (5 / sec)' },
  { value: 1000, label: 'Medium (1 / sec)' },
  { value: 5000, label: 'Slow (1 / 5s)' },
  { value: 10000, label: 'Very Slow (1 / 10s)' }
]

const CURVE_OPTIONS = [
  { value: 'linear', label: 'Linear' },
  { value: 'exponential', label: 'Exponential' },
  { value: 'logarithmic', label: 'Logarithmic' }
]

interface ParamField {
  name: string
  label: string
  type: 'number' | 'enum'
  min?: number
  max?: number
  step?: number
  values?: any[]
}

const UI_CONFIGS: Record<string, { mappedParam: string; paramLabel: string; params: ParamField[] }> = {
  tone: {
    mappedParam: 'frequency',
    paramLabel: 'Frequency (Hz)',
    params: [
      { name: 'waveform', label: 'Waveform Shape', type: 'enum', values: ['sine', 'square', 'sawtooth', 'triangle'] },
      { name: 'volume', label: 'Volume (0-1)', type: 'number', min: 0, max: 1, step: 0.05 }
    ]
  },
  geiger: {
    mappedParam: 'rate',
    paramLabel: 'Click Rate (clicks/sec)',
    params: [
      { name: 'volume', label: 'Volume (0-1)', type: 'number', min: 0, max: 1, step: 0.05 }
    ]
  },
  purr: {
    mappedParam: 'frequency',
    paramLabel: 'Base Frequency (Hz)',
    params: [
      { name: 'jitter', label: 'Jitter', type: 'number', min: 0, max: 1, step: 0.05 },
      { name: 'rumble', label: 'Rumble depth', type: 'number', min: 0, max: 1, step: 0.05 },
      { name: 'breath', label: 'Breath rate', type: 'number', min: 0, max: 1, step: 0.05 },
      { name: 'volume', label: 'Volume (0-1)', type: 'number', min: 0, max: 1, step: 0.05 }
    ]
  },
  engine: {
    mappedParam: 'pitch',
    paramLabel: 'Engine Pitch (Hz)',
    params: [
      { name: 'rate', label: 'Engine RPM Rate', type: 'number', min: 1, max: 100, step: 1 },
      { name: 'volumeVariance', label: 'Throttle Depth', type: 'number', min: 0, max: 1, step: 0.01 },
      { name: 'rolloff', label: 'Rolloff (dB)', type: 'enum', values: [-12, -24, -48, -96] },
      { name: 'volume', label: 'Volume (0-1)', type: 'number', min: 0, max: 1, step: 0.05 }
    ]
  },
  liquid: {
    mappedParam: 'frequency',
    paramLabel: 'Resonator Frequency (Hz)',
    params: [
      { name: 'viscosity', label: 'Viscosity', type: 'number', min: 0, max: 1, step: 0.05 },
      { name: 'resonatorVolume', label: 'Resonator Vol (Size)', type: 'number', min: 0, max: 1, step: 0.05 },
      { name: 'volume', label: 'Volume (0-1)', type: 'number', min: 0, max: 1, step: 0.05 }
    ]
  },
  mallet: {
    mappedParam: 'strikeRate',
    paramLabel: 'Strike Rate (Hz)',
    params: [
      { name: 'hardness', label: 'Hardness', type: 'number', min: 0, max: 1, step: 0.05 },
      { name: 'boxSize', label: 'Physical Box Size', type: 'number', min: 0.1, max: 3.0, step: 0.1 },
      { name: 'resonance', label: 'Resonance (Q)', type: 'number', min: 0, max: 1, step: 0.05 },
      { name: 'force', label: 'Strike Force', type: 'number', min: 0, max: 1, step: 0.05 },
      { name: 'volume', label: 'Volume (0-1)', type: 'number', min: 0, max: 1, step: 0.05 }
    ]
  },
  drone: {
    mappedParam: 'frequency',
    paramLabel: 'Base Frequency (Hz)',
    params: [
      { name: 'nharm', label: 'Harmonic Count', type: 'number', min: 1, max: 30, step: 1 },
      { name: 'detune', label: 'Voice Detuning', type: 'number', min: 0, max: 2, step: 0.05 },
      { name: 'pan', label: 'Stereo Pan', type: 'number', min: -1, max: 1, step: 0.1 },
      { name: 'volume', label: 'Volume (0-1)', type: 'number', min: 0, max: 1, step: 0.05 }
    ]
  },
  vosc: {
    mappedParam: 'frequency',
    paramLabel: 'Carrier Frequency (Hz)',
    params: [
      { name: 'waveSet', label: 'Harmonic Set (0-3)', type: 'number', min: 0, max: 3, step: 1 },
      { name: 'spread', label: 'Voice Spread', type: 'number', min: 0, max: 1, step: 0.05 },
      { name: 'bufLow', label: 'Buffer Low', type: 'number', min: 0, max: 7, step: 1 },
      { name: 'bufHigh', label: 'Buffer High', type: 'number', min: 0, max: 7, step: 1 },
      { name: 'detuneLow', label: 'Detune Low', type: 'number', min: 0, max: 12, step: 0.05 },
      { name: 'detuneHigh', label: 'Detune High', type: 'number', min: 0, max: 12, step: 0.05 },
      { name: 'volume', label: 'Volume (0-1)', type: 'number', min: 0, max: 1, step: 0.05 }
    ]
  }
}

// ---------------------------------------------------------------------------
// State Initialization
// ---------------------------------------------------------------------------
const currentPrice = ref(100)
const previousPrice = ref(100)
const priceHistory = ref<number[]>([])
const isPlaying = ref(false)
const sonifierType = ref('tone')
const feedIntervalMs = ref(1000)
const masterVolume = ref(0.8)
const statusText = ref('Ready. Click PLAY to start sonification.')
const showSettingsDialog = ref(false)

// Reusable settings store matching default values
const settings = ref<Record<string, any>>({
  tone: { inputRange: [85, 115], outputRange: [110, 440], curve: 'exponential', waveform: 'sine', volume: 0.5 },
  geiger: { inputRange: [85, 115], outputRange: [1, 50], curve: 'linear', volume: 0.7 },
  purr: { inputRange: [85, 115], outputRange: [20, 150], curve: 'exponential', volume: 0.6, jitter: 0.5, rumble: 0.5, breath: 0.5 },
  engine: { inputRange: [85, 115], outputRange: [20, 2000], curve: 'exponential', volume: 0.25, rate: 25, volumeVariance: 0.1, rolloff: -96 },
  liquid: { inputRange: [85, 115], outputRange: [20, 80], curve: 'linear', volume: 0.5, viscosity: 0.5, resonatorVolume: 0.5 },
  mallet: { inputRange: [85, 115], outputRange: [0.5, 10], curve: 'linear', volume: 0.7, hardness: 0.5, boxSize: 1.0, resonance: 0.4, force: 0.7 },
  drone: { inputRange: [85, 115], outputRange: [20, 200], curve: 'linear', volume: 0.5, nharm: 12, detune: 0.2, pan: 0 },
  vosc: {
    inputRange: [85, 115],
    outputRange: [100, 800],
    curve: 'exponential',
    volume: 0.5,
    spread: 0.5,
    waveSet: 0,
    bufLow: 0,
    bufHigh: 7,
    bufSteps: 10,
    detuneLow: 0.01,
    detuneHigh: 0.1,
    detuneSteps: 10,
    panLow: -1,
    panHigh: 1,
    panSteps: 10,
    releaseTime: 10,
    gate: 1
  }
})

// Deep settings backup for dialog cancel
let settingsBackup: string | null = null

// ---------------------------------------------------------------------------
// Web Sonifier Setup
// ---------------------------------------------------------------------------
const runtime = new Runtime()
runtime.register('tone', ToneSonifier)
runtime.register('geiger', GeigerSonifier)
runtime.register('purr', PurrSonifier)
runtime.register('engine', EngineSonifier)
runtime.register('liquid', CustomLiquidSonifier)
runtime.register('mallet', MalletSonifier)
runtime.register('drone', CustomDroneSonifier)
runtime.register('vosc', CustomVoscSonifier)

let activeSonifier: any = null
let activeSonifierType: string | null = null
let activeAdapter: any = null
let dataIntervalId: any = null

function updatePriceFeed() {
  previousPrice.value = currentPrice.value
  currentPrice.value += (Math.random() - 0.5) * 4
  // Keep within bounds
  currentPrice.value = Math.max(70, Math.min(130, currentPrice.value))
  
  priceHistory.value.push(currentPrice.value)
  if (priceHistory.value.length > 50) {
    priceHistory.value.shift()
  }

  // Sonify the new data point
  if (isPlaying.value && activeAdapter && activeSonifier) {
    const mapped = activeAdapter.map(currentPrice.value)
    activeSonifier.setParam(activeAdapter.param, mapped)
  }
}

function startFeed() {
  if (dataIntervalId) clearInterval(dataIntervalId)
  dataIntervalId = setInterval(updatePriceFeed, feedIntervalMs.value)
}

function stopFeed() {
  if (dataIntervalId) {
    clearInterval(dataIntervalId)
    dataIntervalId = null
  }
}

function applyActiveSettings() {
  if (!activeAdapter || !activeSonifier) return

  const type = sonifierType.value
  const s = settings.value[type]
  const config = UI_CONFIGS[type]

  // Update Adapter config
  activeAdapter.setConfig({
    param: config.mappedParam,
    inputRange: s.inputRange,
    outputRange: s.outputRange,
    curve: s.curve
  })

  // Update Sonifier parameters
  for (const field of config.params) {
    if (s[field.name] !== undefined) {
      activeSonifier.setParam(field.name, s[field.name])
    }
  }

  // Update master volume on runtime
  runtime.setMasterVolume(masterVolume.value)
}

async function play() {
  try {
    statusText.value = 'Initializing audio context...'
    await runtime.start()

    const type = sonifierType.value
    const config = UI_CONFIGS[type]
    const s = settings.value[type]

    activeSonifier = runtime.create(type)
    activeSonifierType = type
    activeAdapter = new Adapter({
      param: config.mappedParam,
      inputRange: s.inputRange,
      outputRange: s.outputRange,
      curve: s.curve
    })

    applyActiveSettings()
    
    isPlaying.value = true
    statusText.value = `Sonifying via ${type}...`
  } catch (err: any) {
    console.error(err)
    statusText.value = `Initialization failed: ${err.message || err}`
    isPlaying.value = false
  }
}

async function stop() {
  statusText.value = 'Ramping down volume...'
  isPlaying.value = false
  
  if (activeSonifier && activeSonifierType) {
    // Ramp volume to zero before destroying nodes to prevent pops/clicks (Teardown Integrity)
    runtime.setMasterVolume(0)
    await new Promise(resolve => setTimeout(resolve, 30))
    runtime.destroy(activeSonifierType)
    activeSonifier = null
    activeSonifierType = null
  }
  activeAdapter = null
  statusText.value = 'Stopped.'
}

// ---------------------------------------------------------------------------
// Watchers and Lifecycle
// ---------------------------------------------------------------------------
watch(sonifierType, async () => {
  if (isPlaying.value) {
    await stop()
    await play()
  }
})

watch(feedIntervalMs, () => {
  startFeed()
})

watch(masterVolume, (newVal) => {
  if (isPlaying.value) {
    runtime.setMasterVolume(newVal)
  }
})

onMounted(() => {
  // Pre-fill history
  for (let i = 0; i < 50; i++) {
    priceHistory.value.push(100 + (Math.random() - 0.5) * 5)
  }
  currentPrice.value = priceHistory.value[priceHistory.value.length - 1]
  startFeed()
})

onUnmounted(async () => {
  stopFeed()
  await runtime.destroyAll()
})

// ---------------------------------------------------------------------------
// Settings Dialog Actions
// ---------------------------------------------------------------------------
function openSettings() {
  settingsBackup = JSON.stringify(settings.value)
  showSettingsDialog.value = true
}

function saveSettings() {
  applyActiveSettings()
  showSettingsDialog.value = false
}

function cancelSettings() {
  if (settingsBackup) {
    settings.value = JSON.parse(settingsBackup)
    applyActiveSettings()
  }
  showSettingsDialog.value = false
}

// ---------------------------------------------------------------------------
// SVG Chart Path Generation
// ---------------------------------------------------------------------------
const chartPath = computed(() => {
  if (priceHistory.value.length < 2) return ''
  const min = Math.min(...priceHistory.value) - 2
  const max = Math.max(...priceHistory.value) + 2
  const range = max - min || 1

  return priceHistory.value.map((price, idx) => {
    const x = (idx / 49) * 450
    const y = 90 - ((price - min) / range) * 80
    return `${idx === 0 ? 'M' : 'L'} ${x} ${y}`
  }).join(' ')
})

const priceDiff = computed(() => currentPrice.value - previousPrice.value)
const isPriceUp = computed(() => priceDiff.value >= 0)
const priceDiffText = computed(() => {
  const sign = priceDiff.value >= 0 ? '+' : ''
  return `${sign}${priceDiff.value.toFixed(2)}`
})
</script>

<template>
  <div class="sonifier-container my-app-dark">
    <div class="shell">
      <header class="sonifier-header">
        <div class="title-block">
          <h1>Web Sonifier</h1>
          <p>Browser-Native Sonification Engine</p>
        </div>
        <div class="feed-badge">
          <span class="pulse-dot" :class="{ active: isPlaying }"></span>
          <span class="status-lbl">{{ statusText }}</span>
        </div>
      </header>

      <!-- Main Portal Dashboard Grid -->
      <div class="dashboard-grid">
        
        <!-- Live Data Feed Display Card -->
        <div class="glass-card feed-card">
          <div class="card-title">◈ Live Data Feed</div>
          
          <div class="value-readout">
            <span class="symbol">Feed Price:</span>
            <span class="value">{{ currentPrice.toFixed(2) }}</span>
            <span class="diff" :class="isPriceUp ? 'up' : 'down'">
              {{ priceDiffText }}
            </span>
          </div>

          <!-- Reactive SVG Sparkline -->
          <div class="sparkline-container">
            <svg class="sparkline" viewBox="0 0 450 100" preserveAspectRatio="none">
              <defs>
                <linearGradient id="chartGlow" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="var(--glow-color)" stop-opacity="0.3"/>
                  <stop offset="100%" stop-color="var(--glow-color)" stop-opacity="0.0"/>
                </linearGradient>
              </defs>
              <!-- Filled area -->
              <path :d="chartPath + ' L 450 100 L 0 100 Z'" fill="url(#chartGlow)" />
              <!-- Stroke line -->
              <path :d="chartPath" fill="none" stroke="var(--neon-accent)" stroke-width="2.5" />
            </svg>
          </div>
        </div>

        <!-- Master Controller Card -->
        <div class="glass-card controls-card">
          <div class="card-title">◈ Master Controls</div>
          
          <div class="control-row">
            <label>Active Sonifier</label>
            <Select 
              v-model="sonifierType" 
              :options="SONIFIER_OPTIONS" 
              optionLabel="label" 
              optionValue="value" 
              class="w-full prime-select"
            />
          </div>

          <div class="control-row">
            <label>Data Feed Rate</label>
            <Select 
              v-model="feedIntervalMs" 
              :options="FEED_RATE_OPTIONS" 
              optionLabel="label" 
              optionValue="value" 
              class="w-full prime-select"
            />
          </div>

          <div class="control-row">
            <div class="volume-header">
              <label>Master Volume</label>
              <span class="vol-disp">{{ (masterVolume * 100).toFixed(0) }}%</span>
            </div>
            <Slider v-model="masterVolume" :min="0" :max="1" :step="0.01" class="prime-slider" />
          </div>

          <div class="action-buttons">
            <Button 
              v-if="!isPlaying" 
              label="▶ PLAY" 
              class="btn-action play-btn" 
              @click="play" 
            />
            <Button 
              v-else 
              label="■ STOP" 
              class="btn-action stop-btn" 
              @click="stop" 
            />
            <Button 
              label="⚙ SETTINGS" 
              icon="pi pi-cog" 
              class="btn-action settings-btn" 
              @click="openSettings" 
            />
          </div>
        </div>

      </div>
    </div>

    <!-- Parameter Config Dialog -->
    <Dialog 
      v-model:visible="showSettingsDialog" 
      modal 
      header="Sonifier Parameter Configuration" 
      :style="{ width: '50vw' }" 
      class="settings-modal"
      :closable="false"
    >
      <div class="dialog-body">
        
        <!-- Parameter Mapping Settings -->
        <div class="config-section">
          <h3>◈ Data Value Mapping</h3>
          <div class="config-grid">
            <div class="config-row">
              <label>Data Input Range (Min to Max)</label>
              <div class="range-inputs">
                <InputNumber v-model="settings[sonifierType].inputRange[0]" :min="0" :max="200" class="prime-input" />
                <span class="separator">to</span>
                <InputNumber v-model="settings[sonifierType].inputRange[1]" :min="0" :max="200" class="prime-input" />
              </div>
            </div>

            <div class="config-row">
              <label>Audio Output Range (Min to Max)</label>
              <div class="range-inputs">
                <InputNumber v-model="settings[sonifierType].outputRange[0]" :min="0" :max="10000" class="prime-input" />
                <span class="separator">to</span>
                <InputNumber v-model="settings[sonifierType].outputRange[1]" :min="0" :max="10000" class="prime-input" />
              </div>
            </div>

            <div class="config-row">
              <label>Mapping Scale / Curve</label>
              <Select 
                v-model="settings[sonifierType].curve" 
                :options="CURVE_OPTIONS" 
                optionLabel="label" 
                optionValue="value" 
                class="w-full prime-select"
              />
            </div>
          </div>
        </div>

        <!-- Sonifier Specific Settings -->
        <div class="config-section">
          <h3>◈ Sonifier Properties ({{ sonifierType.toUpperCase() }})</h3>
          <div class="config-grid">
            <div v-for="field in UI_CONFIGS[sonifierType].params" :key="field.name" class="config-row">
              <div class="slider-val-header" v-if="field.type === 'number'">
                <label>{{ field.label }}</label>
                <span class="val-disp">{{ settings[sonifierType][field.name] }}</span>
              </div>
              <label v-else>{{ field.label }}</label>

              <!-- Enum Dropdown/Select -->
              <Select 
                v-if="field.type === 'enum'"
                v-model="settings[sonifierType][field.name]" 
                :options="field.values" 
                class="w-full prime-select"
              />

              <!-- Number Slider -->
              <Slider 
                v-else
                v-model="settings[sonifierType][field.name]" 
                :min="field.min" 
                :max="field.max" 
                :step="field.step"
                class="prime-slider"
              />
            </div>
          </div>
        </div>

      </div>

      <template #footer>
        <Button label="Cancel" icon="pi pi-times" class="p-button-text p-button-secondary dialog-btn" @click="cancelSettings" />
        <Button label="Apply & Save" icon="pi pi-check" class="dialog-btn save-btn" @click="saveSettings" />
      </template>
    </Dialog>
  </div>
</template>

<style scoped>
/* Theme tokens */
.sonifier-container {
  --bg-color: #05060b;
  --surface-color: rgba(13, 17, 28, 0.7);
  --border-color: rgba(0, 255, 204, 0.2);
  --neon-accent: #00ffcc;
  --glow-color: #00ffcc;
  --text-primary: #e0e6f0;
  --text-dim: #8ba0bd;
  --alert-red: #ff5577;
  --alert-green: #00ffaa;
  
  width: 100%;
  min-height: 100vh;
  background-color: var(--bg-color);
  background-image: 
    radial-gradient(at 10% 20%, rgba(0, 255, 204, 0.05) 0px, transparent 50%),
    radial-gradient(at 90% 80%, rgba(139, 92, 246, 0.05) 0px, transparent 50%),
    linear-gradient(rgba(18, 24, 38, 0.4) 1px, transparent 1px),
    linear-gradient(90deg, rgba(18, 24, 38, 0.4) 1px, transparent 1px);
  background-size: 100% 100%, 100% 100%, 30px 30px, 30px 30px;
  color: var(--text-primary);
  font-family: 'Inter', sans-serif;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 2rem;
}

.shell {
  width: 100%;
  max-width: 1100px;
  display: flex;
  flex-direction: column;
  gap: 2rem;
}

.sonifier-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid var(--border-color);
  padding-bottom: 1.5rem;
}

.title-block h1 {
  font-family: 'Roboto Mono', monospace;
  font-size: 1.8rem;
  font-weight: 300;
  color: var(--neon-accent);
  text-shadow: 0 0 12px rgba(0, 255, 204, 0.4);
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.title-block p {
  font-size: 0.85rem;
  color: var(--text-dim);
  margin-top: 0.25rem;
}

.feed-badge {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  background: rgba(13, 17, 28, 0.8);
  border: 1px solid var(--border-color);
  padding: 0.5rem 1rem;
  border-radius: 20px;
}

.pulse-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--text-dim);
  transition: all 0.3s;
}

.pulse-dot.active {
  background: var(--alert-green);
  box-shadow: 0 0 10px var(--alert-green);
  animation: pulse 1.5s infinite;
}

@keyframes pulse {
  0% { transform: scale(1); opacity: 1; }
  50% { transform: scale(1.3); opacity: 0.5; }
  100% { transform: scale(1); opacity: 1; }
}

.status-lbl {
  font-family: 'Roboto Mono', monospace;
  font-size: 0.8rem;
  color: var(--text-primary);
}

/* Dashboard Layout */
.dashboard-grid {
  display: grid;
  grid-template-columns: 1.2fr 0.8fr;
  gap: 2rem;
}

@media (max-width: 900px) {
  .dashboard-grid {
    grid-template-columns: 1fr;
  }
}

.glass-card {
  background: var(--surface-color);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border: 1px solid var(--border-color);
  border-radius: 12px;
  padding: 2rem;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  transition: border-color 0.3s, box-shadow 0.3s;
}

.glass-card:hover {
  border-color: rgba(0, 255, 204, 0.4);
  box-shadow: 0 12px 40px rgba(0, 255, 204, 0.1);
}

.card-title {
  font-family: 'Roboto Mono', monospace;
  font-size: 0.9rem;
  color: var(--neon-accent);
  text-transform: uppercase;
  letter-spacing: 0.15em;
  border-bottom: 1px solid rgba(0, 255, 204, 0.1);
  padding-bottom: 0.75rem;
}

/* Feed Card */
.value-readout {
  display: flex;
  align-items: baseline;
  gap: 1rem;
}

.value-readout .symbol {
  font-size: 0.9rem;
  color: var(--text-dim);
}

.value-readout .value {
  font-size: 3rem;
  font-weight: 700;
  font-family: 'Roboto Mono', monospace;
  color: #fff;
  text-shadow: 0 0 20px rgba(255, 255, 255, 0.1);
}

.value-readout .diff {
  font-family: 'Roboto Mono', monospace;
  font-size: 1.1rem;
  font-weight: 600;
  padding: 0.25rem 0.5rem;
  border-radius: 4px;
}

.diff.up {
  color: var(--alert-green);
  background: rgba(0, 255, 170, 0.1);
}

.diff.down {
  color: var(--alert-red);
  background: rgba(255, 85, 119, 0.1);
}

.sparkline-container {
  width: 100%;
  height: 180px;
  background: rgba(5, 6, 11, 0.5);
  border: 1px solid rgba(0, 255, 204, 0.1);
  border-radius: 8px;
  overflow: hidden;
  padding: 0.5rem 0;
}

.sparkline {
  width: 100%;
  height: 100%;
  overflow: visible;
}

/* Controls Card */
.control-row {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.control-row label {
  font-size: 0.8rem;
  color: var(--text-dim);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.volume-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.vol-disp {
  font-family: 'Roboto Mono', monospace;
  color: var(--neon-accent);
  font-size: 0.9rem;
}

.action-buttons {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  margin-top: 1rem;
}

.btn-action {
  width: 100%;
  padding: 0.75rem;
  font-family: 'Roboto Mono', monospace;
  font-weight: 600;
  font-size: 0.95rem;
  letter-spacing: 0.1em;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
  border: none;
}

.play-btn {
  background: var(--neon-accent);
  color: #05060b;
}

.play-btn:hover {
  background: #fff;
  box-shadow: 0 0 15px rgba(0, 255, 204, 0.6);
}

.stop-btn {
  background: var(--alert-red);
  color: #fff;
}

.stop-btn:hover {
  background: #ff7799;
  box-shadow: 0 0 15px rgba(255, 85, 119, 0.6);
}

.settings-btn {
  background: rgba(13, 17, 28, 0.9);
  color: var(--text-primary);
  border: 1px solid var(--border-color);
}

.settings-btn:hover {
  border-color: var(--neon-accent);
  color: var(--neon-accent);
  background: rgba(0, 255, 204, 0.05);
}

/* Dialog Settings Styles */
.dialog-body {
  display: flex;
  flex-direction: column;
  gap: 2rem;
  padding: 1.5rem 0;
}

.config-section {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.config-section h3 {
  font-family: 'Roboto Mono', monospace;
  font-size: 0.85rem;
  color: var(--neon-accent);
  text-transform: uppercase;
  letter-spacing: 0.1em;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  padding-bottom: 0.5rem;
}

.config-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 1.25rem;
}

.config-row {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.config-row label {
  font-size: 0.85rem;
  color: var(--text-dim);
}

.slider-val-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.slider-val-header .val-disp {
  font-family: 'Roboto Mono', monospace;
  font-size: 0.85rem;
  color: var(--neon-accent);
}

.range-inputs {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.separator {
  color: var(--text-dim);
  font-size: 0.85rem;
}

/* PrimeVue Component Overrides */
:deep(.prime-select) {
  background: rgba(5, 6, 11, 0.8) !important;
  border: 1px solid var(--border-color) !important;
  color: var(--text-primary) !important;
}

:deep(.prime-select:hover) {
  border-color: var(--neon-accent) !important;
}

:deep(.prime-select .p-select-label) {
  color: var(--text-primary) !important;
  font-size: 0.85rem;
}

:deep(.prime-select .p-select-trigger) {
  color: var(--neon-accent) !important;
}

:deep(.prime-input .p-inputnumber-input),
:deep(.prime-input .p-inputtext),
:deep(.prime-input input) {
  background: rgba(5, 6, 11, 0.8) !important;
  border: 1px solid var(--border-color) !important;
  color: var(--text-primary) !important;
  width: 100% !important;
  padding: 0.5rem !important;
  font-size: 0.9rem !important;
  font-family: 'Roboto Mono', monospace !important;
  border-radius: 4px;
}

:deep(.prime-input .p-inputnumber-input:focus),
:deep(.prime-input .p-inputtext:focus),
:deep(.prime-input input:focus) {
  border-color: var(--neon-accent) !important;
  outline: none;
}

:deep(.prime-slider) {
  background: rgba(255, 255, 255, 0.1) !important;
  height: 6px !important;
}

:deep(.prime-slider .p-slider-range) {
  background: var(--neon-accent) !important;
}

:deep(.prime-slider .p-slider-handle) {
  background: #fff !important;
  border: 2px solid var(--neon-accent) !important;
  width: 16px !important;
  height: 16px !important;
  margin-top: -5px !important;
  box-shadow: 0 0 6px var(--neon-accent) !important;
}
</style>

<style>
/* Global overrides for teleported settings modal and its inner components */
.settings-modal.p-dialog {
  background: #0d111c !important;
  border: 1px solid rgba(0, 255, 204, 0.2) !important;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.8) !important;
  border-radius: 12px;
}

.settings-modal .p-dialog-header {
  background: #0d111c !important;
  border-bottom: 1px solid rgba(0, 255, 204, 0.15) !important;
  color: #fff !important;
  padding: 1.5rem !important;
}

.settings-modal .p-dialog-title {
  font-family: 'Roboto Mono', monospace !important;
  font-size: 1.1rem !important;
  color: #00ffcc !important;
  letter-spacing: 0.05em !important;
  text-transform: uppercase !important;
}

.settings-modal .p-dialog-content {
  background: #0d111c !important;
  padding: 1.5rem !important;
  color: #e0e6f0 !important;
}

.settings-modal .p-dialog-footer {
  background: #0d111c !important;
  border-top: 1px solid rgba(255, 255, 255, 0.05) !important;
  padding: 1.25rem 1.5rem !important;
  display: flex;
  justify-content: flex-end;
  gap: 1rem;
}

/* Style fields and input elements inside the modal */
.settings-modal .prime-input .p-inputnumber-input,
.settings-modal .prime-input .p-inputtext,
.settings-modal .prime-input input {
  background: #05060b !important;
  border: 1px solid rgba(0, 255, 204, 0.2) !important;
  color: #e0e6f0 !important;
  width: 100% !important;
  padding: 0.5rem !important;
  font-size: 0.9rem !important;
  font-family: 'Roboto Mono', monospace !important;
  border-radius: 4px;
}

.settings-modal .prime-input .p-inputnumber-input:focus,
.settings-modal .prime-input .p-inputtext:focus,
.settings-modal .prime-input input:focus {
  border-color: #00ffcc !important;
  outline: none;
}

.settings-modal .prime-select {
  background: #05060b !important;
  border: 1px solid rgba(0, 255, 204, 0.2) !important;
  color: #e0e6f0 !important;
}

.settings-modal .prime-select:hover {
  border-color: #00ffcc !important;
}

.settings-modal .prime-select .p-select-label {
  color: #e0e6f0 !important;
  font-size: 0.85rem;
}

.settings-modal .prime-select .p-select-trigger {
  color: #00ffcc !important;
}

.settings-modal .prime-slider {
  background: rgba(255, 255, 255, 0.1) !important;
  height: 6px !important;
}

.settings-modal .prime-slider .p-slider-range {
  background: #00ffcc !important;
}

.settings-modal .prime-slider .p-slider-handle {
  background: #fff !important;
  border: 2px solid #00ffcc !important;
  width: 16px !important;
  height: 16px !important;
  margin-top: -5px !important;
  box-shadow: 0 0 6px #00ffcc !important;
}

.settings-modal .config-section h3 {
  font-family: 'Roboto Mono', monospace;
  font-size: 0.85rem;
  color: #00ffcc;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  padding-bottom: 0.5rem;
}

.settings-modal .config-row label {
  font-size: 0.85rem;
  color: #8ba0bd;
}

.settings-modal .slider-val-header .val-disp {
  font-family: 'Roboto Mono', monospace;
  font-size: 0.85rem;
  color: #00ffcc;
}

.settings-modal .separator {
  color: #8ba0bd;
  font-size: 0.85rem;
}

.settings-modal .dialog-btn {
  padding: 0.5rem 1.25rem !important;
  font-family: 'Roboto Mono', monospace !important;
  font-size: 0.85rem !important;
  font-weight: 600 !important;
  border-radius: 4px;
}

.settings-modal .dialog-btn.p-button-text {
  color: #8ba0bd !important;
}

.settings-modal .dialog-btn.p-button-text:hover {
  background: rgba(255, 255, 255, 0.05) !important;
  color: #fff !important;
}

.settings-modal .save-btn {
  background: #00ffcc !important;
  color: #05060b !important;
  border: none !important;
}

.settings-modal .save-btn:hover {
  background: #fff !important;
  box-shadow: 0 0 10px rgba(0, 255, 204, 0.5) !important;
}
</style>
