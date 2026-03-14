<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import * as Tone from 'tone'

// --- State ---
const route = useRoute()
const router = useRouter()

const parseNum = (val: any, defaultVal: number) => {
  const parsed = parseFloat(val)
  return isNaN(parsed) ? defaultVal : parsed
}
const parseStr = (val: any, defaultVal: string) => val ? val : defaultVal

const volume = ref(parseNum(route.query.vol, -10))
const reverbMix = ref(parseNum(route.query.rev, 0.2))

const osc1Waveform = ref(parseStr(route.query.o1w, 'sine') as any)
const osc1PulseWidth = ref(parseNum(route.query.o1pw, 0.5))

const osc2Waveform = ref(parseStr(route.query.o2w, 'triangle') as any)
const osc2PulseWidth = ref(parseNum(route.query.o2pw, 0.5))
const osc2Detune = ref(parseNum(route.query.o2d, 12)) // Cents

const waveforms = ['sine', 'triangle', 'sawtooth', 'pulse']

const vibratoRate = ref(parseNum(route.query.vr, 5))
const vibratoDepth = ref(parseNum(route.query.vd, 0)) // 0 to 100 %
const tremoloRate = ref(parseNum(route.query.tr, 5))
const tremoloDepth = ref(parseNum(route.query.td, 0)) // 0 to 100 %

const envAttack = ref(parseNum(route.query.ea, 0.1))
const envDecay = ref(parseNum(route.query.ed, 0.2))
const envSustain = ref(parseNum(route.query.es, 0.5))
const envRelease = ref(parseNum(route.query.er, 1))

const activeNotes = ref(new Set<string>())

// --- Sync to URL ---
watch([volume, reverbMix, osc1Waveform, osc1PulseWidth, osc2Waveform, osc2PulseWidth, osc2Detune, vibratoRate, vibratoDepth, tremoloRate, tremoloDepth, envAttack, envDecay, envSustain, envRelease], () => {
  router.replace({
    query: {
      vol: volume.value.toFixed(1),
      rev: reverbMix.value.toFixed(2),
      o1w: osc1Waveform.value,
      o1pw: osc1PulseWidth.value.toFixed(2),
      o2w: osc2Waveform.value,
      o2pw: osc2PulseWidth.value.toFixed(2),
      o2d: osc2Detune.value.toFixed(0),
      vr: vibratoRate.value.toFixed(1),
      vd: vibratoDepth.value.toFixed(0),
      tr: tremoloRate.value.toFixed(1),
      td: tremoloDepth.value.toFixed(0),
      ea: envAttack.value.toFixed(2),
      ed: envDecay.value.toFixed(2),
      es: envSustain.value.toFixed(2),
      er: envRelease.value.toFixed(2)
    }
  }).catch(() => {})
}, { deep: true })

// --- Keyboard ---
const pianoKeys = [
  { note: 'C4', key: 'a' }, { note: 'C#4', key: 'w' }, { note: 'D4', key: 's' },
  { note: 'D#4', key: 'e' }, { note: 'E4', key: 'd' }, { note: 'F4', key: 'f' },
  { note: 'F#4', key: 't' }, { note: 'G4', key: 'g' }, { note: 'G#4', key: 'y' },
  { note: 'A4', key: 'h' }, { note: 'A#4', key: 'u' }, { note: 'B4', key: 'j' },
  { note: 'C5', key: 'k' }
]

const keyToNoteMap = pianoKeys.reduce((acc, k) => {
  acc[k.key] = k.note
  return acc
}, {} as Record<string, string>)

// --- Tone.js ---
let polySynth: Tone.PolySynth | null = null
let polySynth2: Tone.PolySynth | null = null
let masterVolume: Tone.Volume | null = null
let reverbEffect: Tone.Reverb | null = null
let tremoloGain: Tone.Gain | null = null
let tremoloLFO: Tone.LFO | null = null
let vibratoEffect: Tone.Vibrato | null = null

const initAudio = async () => {
  if (!polySynth) {
    masterVolume = new Tone.Volume(volume.value).toDestination()
    
    reverbEffect = new Tone.Reverb({ decay: 3, wet: reverbMix.value })
    await reverbEffect.ready

    tremoloGain = new Tone.Gain(1)
    tremoloLFO = new Tone.LFO({
      frequency: tremoloRate.value,
      type: 'triangle',
      min: 1 - (tremoloDepth.value / 100),
      max: 1
    }).start()
    tremoloLFO.connect(tremoloGain.gain)

    vibratoEffect = new Tone.Vibrato({
      frequency: vibratoRate.value,
      depth: vibratoDepth.value / 100,
    })

    const commonParams = {
      envelope: {
        attack: envAttack.value,
        decay: envDecay.value,
        sustain: envSustain.value,
        release: envRelease.value
      }
    }

    polySynth = new Tone.PolySynth(Tone.Synth, {
      ...commonParams,
      oscillator: { 
        type: osc1Waveform.value === 'pulse' ? 'pulse' : (osc1Waveform.value as any),
        ...(osc1Waveform.value === 'pulse' && { width: osc1PulseWidth.value })
      }
    })

    polySynth2 = new Tone.PolySynth(Tone.Synth, {
      ...commonParams,
      detune: osc2Detune.value,
      oscillator: { 
        type: osc2Waveform.value === 'pulse' ? 'pulse' : (osc2Waveform.value as any),
        ...(osc2Waveform.value === 'pulse' && { width: osc2PulseWidth.value })
      }
    })

    polySynth.chain(vibratoEffect, reverbEffect, tremoloGain, masterVolume)
    polySynth2.chain(vibratoEffect, reverbEffect, tremoloGain, masterVolume)
  }
}

const playNote = async (note: string) => {
  await Tone.start()
  await initAudio()
  if (!activeNotes.value.has(note)) {
    activeNotes.value.add(note)
    polySynth?.triggerAttack(note)
    polySynth2?.triggerAttack(note)
  }
}

const stopNote = (note: string) => {
  if (activeNotes.value.has(note)) {
    activeNotes.value.delete(note)
    polySynth?.triggerRelease(note)
    polySynth2?.triggerRelease(note)
  }
}

const updateParams = () => {
  if (!polySynth) return
  const env = {
    attack: envAttack.value,
    decay: envDecay.value,
    sustain: envSustain.value,
    release: envRelease.value
  }
  polySynth.set({
    oscillator: { 
      type: osc1Waveform.value === 'pulse' ? 'pulse' : (osc1Waveform.value as any),
      ...(osc1Waveform.value === 'pulse' && { width: osc1PulseWidth.value })
    },
    envelope: env
  })
  polySynth2?.set({
    detune: osc2Detune.value,
    oscillator: { 
      type: osc2Waveform.value === 'pulse' ? 'pulse' : (osc2Waveform.value as any),
      ...(osc2Waveform.value === 'pulse' && { width: osc2PulseWidth.value })
    },
    envelope: env
  })
  if (masterVolume) masterVolume.volume.rampTo(volume.value, 0.1)
  if (reverbEffect) reverbEffect.wet.value = reverbMix.value
  if (vibratoEffect) {
    vibratoEffect.frequency.value = vibratoRate.value
    vibratoEffect.depth.value = vibratoDepth.value / 100
  }
  if (tremoloLFO) {
    tremoloLFO.frequency.value = tremoloRate.value
    tremoloLFO.min = 1 - (tremoloDepth.value / 100)
  }
}

watch([volume, reverbMix, osc1Waveform, osc1PulseWidth, osc2Waveform, osc2PulseWidth, osc2Detune, vibratoRate, vibratoDepth, tremoloRate, tremoloDepth, envAttack, envDecay, envSustain, envRelease], updateParams)

// --- Visualizer ---
const adsrPoints = computed(() => {
  const a = envAttack.value, d = envDecay.value, s = envSustain.value, r = envRelease.value
  const sustainWidth = 1
  const total = a + d + sustainWidth + r || 0.001
  return `0,100 ${(a/total)*100},0 ${((a+d)/total)*100},${100-(s*100)} ${((a+d+sustainWidth)/total)*100},${100-(s*100)} 100,100`
})

const handleKeyDown = (e: KeyboardEvent) => {
  if (e.repeat) return
  const note = keyToNoteMap[e.key.toLowerCase()]
  if (note) playNote(note)
}
const handleKeyUp = (e: KeyboardEvent) => {
  const note = keyToNoteMap[e.key.toLowerCase()]
  if (note) stopNote(note)
}

onMounted(() => {
  window.addEventListener('keydown', handleKeyDown)
  window.addEventListener('keyup', handleKeyUp)
})
onUnmounted(() => {
  window.removeEventListener('keydown', handleKeyDown)
  window.removeEventListener('keyup', handleKeyUp)
  polySynth?.dispose(); polySynth2?.dispose(); masterVolume?.dispose()
  reverbEffect?.dispose(); tremoloGain?.dispose(); tremoloLFO?.dispose(); vibratoEffect?.dispose()
})
</script>

<template>
  <div class="synth-container">
    <div class="header">
      <h1>polyphonic synth</h1>
      <p>Use keys <strong>A-K</strong> and <strong>W-U</strong> to play.</p>
    </div>

    <div class="panels">
      <!-- Oscillators -->
      <div class="panel">
        <div class="section">
          <label>oscillator 1</label>
          <div class="wave-toggle">
            <button v-for="w in waveforms" :key="w" :class="{ active: osc1Waveform === w }" @click="osc1Waveform = w as any">{{ w }}</button>
          </div>
          <div v-if="osc1Waveform === 'pulse'" class="slider-group">
            <label>width</label>
            <input type="range" min="0" max="1" step="0.01" v-model.number="osc1PulseWidth">
          </div>
        </div>
        <div class="section">
          <label>oscillator 2</label>
          <div class="wave-toggle">
            <button v-for="w in waveforms" :key="w" :class="{ active: osc2Waveform === w }" @click="osc2Waveform = w as any">{{ w }}</button>
          </div>
          <div class="slider-group">
            <label>detune</label>
            <input type="range" min="-100" max="100" v-model.number="osc2Detune">
          </div>
        </div>
      </div>

      <!-- ADSR & Effects -->
      <div class="panel">
        <div class="section">
          <label>adsr envelope</label>
          <div class="adsr-viz">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none">
              <polyline :points="adsrPoints" class="adsr-line" />
            </svg>
          </div>
          <div class="grid-controls">
            <div class="slider-group"><label>A</label><input type="range" min="0" max="2" step="0.01" v-model.number="envAttack"></div>
            <div class="slider-group"><label>D</label><input type="range" min="0" max="2" step="0.01" v-model.number="envDecay"></div>
            <div class="slider-group"><label>S</label><input type="range" min="0" max="1" step="0.01" v-model.number="envSustain"></div>
            <div class="slider-group"><label>R</label><input type="range" min="0" max="5" step="0.01" v-model.number="envRelease"></div>
          </div>
        </div>
        <div class="section">
          <label>effects</label>
          <div class="grid-controls">
            <div class="slider-group"><label>vol</label><input type="range" min="-60" max="0" v-model.number="volume"></div>
            <div class="slider-group"><label>rev</label><input type="range" min="0" max="1" step="0.01" v-model.number="reverbMix"></div>
            <div class="slider-group"><label>vib</label><input type="range" min="0" max="100" v-model.number="vibratoDepth"></div>
            <div class="slider-group"><label>tre</label><input type="range" min="0" max="100" v-model.number="tremoloDepth"></div>
          </div>
        </div>
      </div>
    </div>

    <!-- Keyboard -->
    <div class="keyboard">
      <div 
        v-for="k in pianoKeys" :key="k.note" 
        :class="['key', k.note.includes('#') ? 'black' : 'white', { active: activeNotes.has(k.note) }]"
        @mousedown="playNote(k.note)" @mouseup="stopNote(k.note)" @mouseleave="stopNote(k.note)"
        @touchstart.prevent="playNote(k.note)" @touchend.prevent="stopNote(k.note)"
      >
        <span class="label">{{ k.key }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.synth-container {
  width: 100%;
  height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: #0d0d12;
  color: #fff;
  padding: 2rem;
  overflow: hidden;
  align-items: center;
  justify-content: center;
}

.header { text-align: center; margin-bottom: 2rem; }
h1 { font-family: 'Roboto Mono', monospace; color: #00ffcc; text-transform: lowercase; font-weight: 300; margin-bottom: 0.5rem; }
p { font-size: 0.8rem; color: #666; }

.panels {
  display: flex;
  gap: 2rem;
  max-width: 900px;
  width: 100%;
  margin-bottom: 3rem;
}

.panel {
  flex: 1;
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid rgba(0, 255, 204, 0.1);
  padding: 1.5rem;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.section { display: flex; flex-direction: column; gap: 0.75rem; }
label { font-family: 'Roboto Mono', monospace; font-size: 0.65rem; color: #00ffcc; text-transform: uppercase; letter-spacing: 1px; }

.wave-toggle { display: flex; gap: 4px; }
.wave-toggle button {
  flex: 1;
  background: #1a1a24;
  border: 1px solid #333;
  color: #666;
  padding: 0.4rem;
  font-size: 0.6rem;
  cursor: pointer;
  font-family: 'Roboto Mono', monospace;
  transition: all 0.2s;
}
.wave-toggle button.active { background: #00ffcc; color: #0d0d12; border-color: #00ffcc; }

.slider-group { display: flex; align-items: center; gap: 1rem; }
.slider-group label { width: 40px; color: #444; }
input[type="range"] { flex-grow: 1; accent-color: #00ffcc; }

.grid-controls { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }

.adsr-viz {
  width: 100%;
  height: 60px;
  background: #111;
  border: 1px solid #222;
  border-radius: 4px;
}
.adsr-line { fill: rgba(0, 255, 204, 0.1); stroke: #00ffcc; stroke-width: 2; }

.keyboard {
  display: flex;
  height: 150px;
  max-width: 600px;
  width: 100%;
  position: relative;
  background: #111;
  padding: 2px;
  border-radius: 4px;
}

.key {
  flex: 1;
  border: 1px solid #222;
  position: relative;
  cursor: pointer;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  padding-bottom: 10px;
  transition: background 0.1s;
}

.key.white { background: #eee; color: #999; z-index: 1; }
.key.white.active { background: #00ffcc; }
.key.black {
  background: #222;
  color: #666;
  z-index: 2;
  height: 60%;
  margin: 0 -1.5% 0 -1.5%;
  border-radius: 0 0 3px 3px;
}
.key.black.active { background: #00ffcc; }

.label { font-size: 0.7rem; font-family: 'Roboto Mono', monospace; pointer-events: none; }

@media (max-width: 768px) {
  .panels { flex-direction: column; }
  .synth-container { overflow-y: auto; height: auto; padding-top: 5rem; }
}
</style>
