<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'

// ── Constants ──────────────────────────────────────────────────────────────
const VOWELS: Record<string, { label: string, name: string, f1: number, f2: number, f3: number, color: string }> = {
  "i":  { label: "/iː/", name: "FLEECE",  f1: 280,  f2: 2250, f3: 2900, color: "#00ff88" }, // Emerald
  "ɪ":  { label: "/ɪ/",  name: "KIT",     f1: 400,  f2: 1920, f3: 2550, color: "#44ccff" }, // Sky
  "e":  { label: "/eɪ/", name: "FACE",    f1: 530,  f2: 1840, f3: 2480, color: "#ffff44" }, // Yellow
  "ɛ":  { label: "/ɛ/",  name: "DRESS",   f1: 620,  f2: 1700, f3: 2350, color: "#ff44ff" }, // Magenta
  "æ":  { label: "/æ/",  name: "TRAP",    f1: 750,  f2: 1700, f3: 2400, color: "#ffaa00" }, // Amber
  "ɑ":  { label: "/ɑː/", name: "START",   f1: 800,  f2: 1100, f3: 2600, color: "#ff4444" }, // Coral
  "ɒ":  { label: "/ɒ/",  name: "LOT",     f1: 700,  f2: 1000, f3: 2500, color: "#8844ff" }, // Indigo
  "ɔ":  { label: "/ɔː/", name: "THOUGHT", f1: 590,  f2:  880, f3: 2540, color: "#ff4488" }, // Deep Pink
  "ʊ":  { label: "/ʊ/",  name: "FOOT",    f1: 430,  f2:  900, f3: 2200, color: "#00ff44" }, // Spring Green
  "u":  { label: "/uː/", name: "GOOSE",   f1: 310,  f2:  870, f3: 2250, color: "#4488ff" }, // Dodger Blue
  "ʌ":  { label: "/ʌ/",  name: "STRUT",   f1: 640,  f2: 1200, f3: 2400, color: "#ffbb77" }, // Apricot
  "ə":  { label: "/ə/",  name: "COMMA",   f1: 500,  f2: 1500, f3: 2500, color: "#aaaaaa" }, // Grey
};

const F1_MIN = 250, F1_MAX = 900;
const F2_MIN = 700, F2_MAX = 2600;
const PAD_W  = 300, PAD_H  = 240;
const FREQ_MAX = 4000;
const STEP = 3;

// ── Refs ───────────────────────────────────────────────────────────────────
const padCanvas     = ref<HTMLCanvasElement | null>(null);
const spectroCanvas = ref<HTMLCanvasElement | null>(null);
const overlayCanvas = ref<HTMLCanvasElement | null>(null);

const showAbout   = ref(false);
const started     = ref(false);
const voiced      = ref(true);
const f1          = ref(500);
const f2          = ref(1500);
const f3          = ref(2500);
const bw          = ref(80);
const vol         = ref(50);
const pitch       = ref(120);   // fundamental Hz for sawtooth
const fScale      = ref(100);   // formant scale %, 50–200
const activeVowel  = ref<string | null>(null);
const pendingVowel = ref<string | null>(null);
const dragging     = ref(false);
const error        = ref<string | null>(null);

// Pulse / Intermittent state
const isIntermittent     = ref(true);
const showPulseSettings  = ref(true);
const pAttack            = ref(50);   // ms
const pRelease           = ref(400);  // ms
const pLength            = ref(200);  // ms
const pPause             = ref(600);  // ms
let pulseTimer: any      = null;

// ── Computed ───────────────────────────────────────────────────────────────
const sf1 = computed(() => Math.round(f1.value * fScale.value / 100));
const sf2 = computed(() => Math.round(f2.value * fScale.value / 100));
const sf3 = computed(() => Math.round(f3.value * fScale.value / 100));

const sliders = computed(() => [
  { lbl:"F1",    col:"#ff6655", val:f1.value,     set: (v: number) => { f1.value = v; activeVowel.value = null; }, min:F1_MIN, max:F1_MAX, unit:"Hz", desc: "First Formant: Controls vowel 'height'. High F1 = open mouth (e.g. /a/), Low F1 = closed (e.g. /i/)." },
  { lbl:"F2",    col:"#55ff88", val:f2.value,     set: (v: number) => { f2.value = v; activeVowel.value = null; }, min:F2_MIN, max:F2_MAX, unit:"Hz", desc: "Second Formant: Controls 'backness'. High F2 = front tongue (e.g. /i/), Low F2 = back (e.g. /u/)." },
  { lbl:"F3",    col:"#5588ff", val:f3.value,     set: (v: number) => { f3.value = v; },                           min:2000,   max:3500,   unit:"Hz", desc: "Third Formant: Adds realism and specific vocal character to the timbre." },
  { lbl:"BW",    col:"#ffaa33", val:bw.value,     set: (v: number) => { bw.value = v; },                           min:20,     max:300,    unit:"Hz", desc: "Bandwidth: Sharpness of the resonance. Narrower is more 'whistly'; wider is more natural." },
  { lbl:"PITCH", col:"#ff88ff", val:pitch.value,  set: (v: number) => { pitch.value = v; },                        min:60,     max:400,    unit:"Hz", desc: "Fundamental frequency (F0). Higher values simulate a higher voice pitch." },
  { lbl:"SCALE", col:"#88ddff", val:fScale.value, set: (v: number) => { fScale.value = v; },                       min:50,     max:200,    unit:"%",  desc: "Vocal Tract Scale: Stretches all resonances to simulate different physical tract lengths (e.g. child vs adult)." },
  { lbl:"VOL",   col:"#aaaaaa", val:vol.value,    set: (v: number) => { vol.value = v; },                          min:0,      max:100,    unit:"%",  desc: "Master output volume." },
]);

const pulseSliders = computed(() => [
  { lbl:"ATTACK",  col:"#ffff88", val:pAttack.value,  set: (v: number) => pAttack.value = v,  min:5,   max:500,  unit:"ms" },
  { lbl:"LENGTH",  col:"#ffff88", val:pLength.value,  set: (v: number) => pLength.value = v,  min:10,  max:2000, unit:"ms" },
  { lbl:"RELEASE", col:"#ffff88", val:pRelease.value, set: (v: number) => pRelease.value = v, min:5,   max:2000, unit:"ms" },
  { lbl:"PAUSE",   col:"#ffff88", val:pPause.value,   set: (v: number) => pPause.value = v,   min:10,  max:3000, unit:"ms" },
]);

// ── Helpers ────────────────────────────────────────────────────────────────
const f1ToY = (f1Val: number) => ((f1Val - F1_MIN) / (F1_MAX - F1_MIN)) * PAD_H;
const f2ToX = (f2Val: number) => (1 - (f2Val - F2_MIN) / (F2_MAX - F2_MIN)) * PAD_W;
const yToF1 = (y: number)  => Math.round(Math.max(F1_MIN, Math.min(F1_MAX, F1_MIN + (y / PAD_H) * (F1_MAX - F1_MIN))));
const xToF2 = (x: number)  => Math.round(Math.max(F2_MIN, Math.min(F2_MAX, F2_MAX - (x / PAD_W) * (F2_MAX - F2_MIN))));

function makeNoiseBuffer(ctx: AudioContext) {
  const len = ctx.sampleRate * 2;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let b0=0,b1=0,b2=0,b3=0,b4=0,b5=0,b6=0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    b0=0.99886*b0+w*0.0555179; b1=0.99332*b1+w*0.0750759;
    b2=0.96900*b2+w*0.1538520; b3=0.86650*b3+w*0.3104856;
    b4=0.55000*b4+w*0.5329522; b5=-0.7616*b5-w*0.0168980;
    d[i]=(b0+b1+b2+b3+b4+b5+b6+w*0.5362)/7; b6=w*0.115926;
  }
  return buf;
}

function computeColumn(H: number, f1Val: number, f2Val: number, f3Val: number, bwVal: number) {
  const col = new Float32Array(H);
  for (let row = 0; row < H; row++) {
    const hz = FREQ_MAX * (1 - row / H);
    const gauss = (fc: number, bwHz: number) => {
      const s = bwHz / 2.355, d = hz - fc;
      return Math.exp(-(d*d) / (2*s*s));
    };
    col[row] = Math.min(1,
      gauss(f1Val, bwVal * 1.4) * 1.0 +
      gauss(f2Val, bwVal * 1.1) * 1.0 +
      gauss(f3Val, bwVal * 0.9) * 0.85
    );
  }
  return col;
}

function scrollSpectrogram(canvas: HTMLCanvasElement | null, f1Val: number, f2Val: number, f3Val: number, bwVal: number, gain = 1.0) {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const W = canvas.width, H = canvas.height;
  ctx.drawImage(canvas, -STEP, 0);
  ctx.clearRect(W - STEP, 0, STEP, H);
  const col = computeColumn(H, f1Val, f2Val, f3Val, bwVal);
  const idata = ctx.createImageData(STEP, H);
  const px = idata.data;
  for (let row = 0; row < H; row++) {
    const v = Math.round((1 - col[row] * col[row] * gain) * 230 + 20);
    for (let s = 0; s < STEP; s++) {
      const i = (row * STEP + s) * 4;
      px[i] = px[i+1] = px[i+2] = v; px[i+3] = 255;
    }
  }
  ctx.putImageData(idata, W - STEP, 0);
}

function drawSpectrogramOverlay(canvas: HTMLCanvasElement | null) {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const W = canvas.width, H = canvas.height;
  ctx.clearRect(0, 0, W, H);
  [500,1000,1500,2000,2500,3000,3500].forEach(hz => {
    const y = Math.round((1 - hz / FREQ_MAX) * H);
    const lbl = hz >= 1000 ? `${hz/1000} kHz` : `${hz} Hz`;
    ctx.font = "bold 10px monospace";
    const tw = ctx.measureText(lbl).width;
    // White background pill
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(2, y - 11, tw + 8, 13);
    // Dark text
    ctx.fillStyle = "#111111";
    ctx.fillText(lbl, 6, y - 1);
  });
}

// ── Audio Engine ───────────────────────────────────────────────────────────
let audioNodes: { 
  ctx: AudioContext, 
  source: OscillatorNode | AudioBufferSourceNode, 
  f1Node: BiquadFilterNode, 
  f2Node: BiquadFilterNode, 
  f3Node: BiquadFilterNode, 
  envNode: GainNode,
  gainNode: GainNode 
} | null = null;

let animFrame: number | null = null;
let lastTime = 0;

async function startAudio() {
  try {
    error.value = null;
    const AudioContextClass = (window as any).AudioContext || (window as any).webkitAudioContext;
    const ctx = new AudioContextClass();
    await ctx.resume();

    const makeFilter = (freq: number, bandwidth: number) => {
      const node = ctx.createBiquadFilter();
      node.type = "bandpass";
      node.frequency.value = freq;
      node.Q.value = freq / Math.max(1, bandwidth);
      return node;
    };

    const f1Node = makeFilter(sf1.value, bw.value);
    const f2Node = makeFilter(sf2.value, bw.value);
    const f3Node = makeFilter(sf3.value, bw.value);
    const envNode = ctx.createGain();
    envNode.gain.value = isIntermittent.value ? 0 : 1;
    const gainNode = ctx.createGain();
    gainNode.gain.value = vol.value / 100 * 0.7;
    const merger = ctx.createGain();
    merger.gain.value = 1;

    let source: OscillatorNode | AudioBufferSourceNode;
    if (voiced.value) {
      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.value = pitch.value;
      source = osc;
      source.start();
    } else {
      const noiseSource = ctx.createBufferSource();
      noiseSource.buffer = makeNoiseBuffer(ctx);
      noiseSource.loop = true;
      source = noiseSource;
      source.start();
    }

    source.connect(f1Node); f1Node.connect(merger);
    source.connect(f2Node); f2Node.connect(merger);
    source.connect(f3Node); f3Node.connect(merger);
    merger.connect(envNode);
    envNode.connect(gainNode);
    gainNode.connect(ctx.destination);

    audioNodes = { ctx, source, f1Node, f2Node, f3Node, envNode, gainNode };
    started.value = true;
    if (isIntermittent.value) triggerPulse();
  } catch (e: any) {
    error.value = "Audio failed: " + e.message;
  }
}

function stopAudio() {
  clearTimeout(pulseTimer);
  if (audioNodes) {
    try { audioNodes.source.stop?.(); } catch(e) {}
    try { audioNodes.ctx.close(); } catch(e) {}
    audioNodes = null;
  }
  started.value = false;
}

function toggleVoiced() {
  const wasOn = !!audioNodes;
  if (wasOn) stopAudio();
  voiced.value = !voiced.value;
  activeVowel.value = null;
  if (wasOn) setTimeout(startAudio, 60);
}

function triggerPulse() {
  if (!audioNodes || !isIntermittent.value) return;

  // Apply pending vowel at the start of the pulse
  if (pendingVowel.value) {
    const v = VOWELS[pendingVowel.value];
    f1.value = v.f1; f2.value = v.f2; f3.value = v.f3;
    activeVowel.value = pendingVowel.value;
    pendingVowel.value = null;
  }

  const ctx = audioNodes.ctx;
  const now = ctx.currentTime;
  const g = audioNodes.envNode.gain;
  
  const atk = pAttack.value / 1000;
  const rel = pRelease.value / 1000;
  const len = pLength.value / 1000;
  const pause = pPause.value / 1000;

  g.cancelScheduledValues(now);
  g.setTargetAtTime(1.0, now, atk / 3);
  g.setTargetAtTime(0.0, now + atk + len, rel / 3);

  const totalCycle = atk + len + rel + pause;
  pulseTimer = setTimeout(triggerPulse, totalCycle * 1000);
}

function snapToVowel(key: string) {
  if (isIntermittent.value && started.value) {
    pendingVowel.value = key;
  } else {
    const v = VOWELS[key];
    f1.value = v.f1; f2.value = v.f2; f3.value = v.f3;
    activeVowel.value = key;
    pendingVowel.value = null;
  }
}

// ── Watchers ───────────────────────────────────────────────────────────────
watch([sf1, sf2, sf3, bw], () => {
  if (!audioNodes) return;
  const t = audioNodes.ctx.currentTime;
  audioNodes.f1Node.frequency.setTargetAtTime(sf1.value, t, 0.02);
  audioNodes.f1Node.Q.setTargetAtTime(sf1.value / Math.max(1, bw.value), t, 0.02);
  audioNodes.f2Node.frequency.setTargetAtTime(sf2.value, t, 0.02);
  audioNodes.f2Node.Q.setTargetAtTime(sf2.value / Math.max(1, bw.value), t, 0.02);
  audioNodes.f3Node.frequency.setTargetAtTime(sf3.value, t, 0.02);
  audioNodes.f3Node.Q.setTargetAtTime(sf3.value / Math.max(1, bw.value), t, 0.02);
});

watch(pitch, v => {
  if (!audioNodes || !(audioNodes.source instanceof OscillatorNode)) return;
  audioNodes.source.frequency.setTargetAtTime(v, audioNodes.ctx.currentTime, 0.02);
});

watch(vol, v => {
  if (!audioNodes) return;
  audioNodes.gainNode.gain.setTargetAtTime(v / 100 * 0.7, audioNodes.ctx.currentTime, 0.02);
});

watch(isIntermittent, v => {
  if (!audioNodes) return;
  if (v) {
    triggerPulse();
  } else {
    clearTimeout(pulseTimer);
    audioNodes.envNode.gain.cancelScheduledValues(audioNodes.ctx.currentTime);
    audioNodes.envNode.gain.setTargetAtTime(1.0, audioNodes.ctx.currentTime, 0.05);
  }
});

// ── Loops & Drawing ────────────────────────────────────────────────────────
function spectroLoop(ts: number) {
  animFrame = requestAnimationFrame(spectroLoop);
  if (ts - lastTime < 1000/60) return;
  lastTime = ts;
  if (started.value) {
    let currentGain = 1.0;
    if (isIntermittent.value && audioNodes) {
      currentGain = audioNodes.envNode.gain.value;
    }
    scrollSpectrogram(spectroCanvas.value, sf1.value, sf2.value, sf3.value, bw.value, currentGain);
  }
}

function drawPad() {
  const canvas = padCanvas.value;
  if (!canvas) return;
  const c = canvas.getContext("2d");
  if (!c) return;
  c.clearRect(0, 0, PAD_W, PAD_H);
  c.fillStyle = "#050d0a"; c.fillRect(0, 0, PAD_W, PAD_H);
  c.strokeStyle = "#0a2018"; c.lineWidth = 1;
  for (let i=0;i<=6;i++){const x=(i/6)*PAD_W;c.beginPath();c.moveTo(x,0);c.lineTo(x,PAD_H);c.stroke();}
  for (let i=0;i<=5;i++){const y=(i/5)*PAD_H;c.beginPath();c.moveTo(0,y);c.lineTo(PAD_W,y);c.stroke();}

  Object.entries(VOWELS).forEach(([key, v]) => {
    const x = f2ToX(v.f2), y = f1ToY(v.f1);
    const active = activeVowel.value === key;
    const pending = pendingVowel.value === key;

    c.beginPath(); c.arc(x, y, (active || pending) ? 9 : 5, 0, Math.PI*2);
    c.fillStyle = (active || pending) ? v.color : v.color + "44"; c.fill();
    
    if (active || pending) {
      c.strokeStyle = pending ? "#ffffff" : v.color;
      c.lineWidth = pending ? 3 : 2;
      if (pending) c.setLineDash([2, 2]);
      c.stroke();
      c.setLineDash([]);
    }

    c.fillStyle = "#ffffff";
    c.font = (active || pending) ? "bold 12px serif" : "11px serif";
    c.fillText(v.label, x + 8, y + 4);
  });

  const cx = f2ToX(f2.value), cy = f1ToY(f1.value);
  c.strokeStyle = "#ffffff33"; c.lineWidth = 1; c.setLineDash([3,3]);
  c.beginPath(); c.moveTo(cx,0); c.lineTo(cx,PAD_H); c.stroke();
  c.beginPath(); c.moveTo(0,cy); c.lineTo(PAD_W,cy); c.stroke();
  c.setLineDash([]);
  c.beginPath(); c.arc(cx, cy, 10, 0, Math.PI*2);
  c.strokeStyle = "#ffffff"; c.lineWidth = 2; c.stroke();
  c.beginPath(); c.arc(cx, cy, 3, 0, Math.PI*2);
  c.fillStyle = "#ffffff"; c.fill();
}

watch([f1, f2, activeVowel, pendingVowel], () => nextTick(drawPad));

function onPadDown(e: PointerEvent) {
  if (!padCanvas.value) return;
  padCanvas.value.setPointerCapture(e.pointerId);
  dragging.value = true;
  updatePadPos(e);
}
function onPadMove(e: PointerEvent) {
  if (!dragging.value) return;
  updatePadPos(e);
}
function updatePadPos(e: PointerEvent) {
  if (!padCanvas.value) return;
  const rect = padCanvas.value.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (PAD_W / rect.width);
  const y = (e.clientY - rect.top)  * (PAD_H / rect.height);
  f1.value = yToF1(y);
  f2.value = xToF2(x);
  activeVowel.value = null;
}

// ── Lifecycle ─────────────────────────────────────────────────────────────
onMounted(() => {
  const c = spectroCanvas.value;
  if (c) {
    const ctx = c.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#e8e8e8";
      ctx.fillRect(0, 0, c.width, c.height);
    }
  }
  drawSpectrogramOverlay(overlayCanvas.value);
  drawPad();
  animFrame = requestAnimationFrame(spectroLoop);
});

onUnmounted(() => {
  if (animFrame !== null) cancelAnimationFrame(animFrame);
  stopAudio();
});
</script>

<template>
  <div class="formants-app">
    <div class="content-wrap">
      <header>
        <div class="title-group">
          <span class="title">FORMANT</span>
          <span class="sub">VOCAL TRACT SYNTH</span>
        </div>
        <div class="btns">
          <button
            :class="started ? 'active-red' : 'active-green'"
            @click="started ? stopAudio() : startAudio()">
            {{ started ? '■ STOP' : '▶ START' }}
          </button>
          <button
            :class="isIntermittent ? 'active-yellow' : 'active-grey'"
            @click="isIntermittent = !isIntermittent">
            {{ isIntermittent ? 'INTERMITTENT' : 'CONTINUOUS' }}
          </button>
          <button
            :class="voiced ? 'active-cyan' : 'active-grey'"
            @click="toggleVoiced">
            {{ voiced ? 'VOICED' : 'NOISE' }}
          </button>
        </div>
      </header>

      <div v-if="error" class="error">{{ error }}</div>

      <!-- About / Help Section -->
      <div class="info-section">
        <div class="info-header" @click="showAbout = !showAbout">
          <span>[?] HOW IT WORKS / PARAMETERS</span>
          <span>{{ showAbout ? '▲ HIDE' : '▼ SHOW' }}</span>
        </div>
        <div v-if="showAbout" class="info-content">
          <p>This synth uses the <strong>Source-Filter model</strong> of speech. A raw sound (Source) is shaped by resonances (Filters) to create vocal sounds.</p>
          <p><strong>The Pad:</strong> Maps F1 (height) and F2 (backness). Dragging morphs between vowel shapes.</p>
          <p><strong>Formants (F1, F2, F3):</strong> These are resonant peaks created by the shape of the vocal tract. F1/F2 are the primary identifiers for vowels.</p>
          <ul>
            <li><strong>Pitch:</strong> The fundamental frequency of the 'glottal source' (the buzz of the vocal folds).</li>
            <li><strong>BW (Bandwidth):</strong> The 'width' of the resonance. Narrower bandwidths sound more like a whistle or a pure tone; wider sounds more natural.</li>
            <li><strong>Scale:</strong> Simulates a longer or shorter vocal tract (shifting all formants together). This makes the voice sound larger/deeper or smaller/brighter.</li>
          </ul>
        </div>
      </div>

      <div class="main-row">
        <!-- XY Pad -->
        <div class="pad-section">
          <div class="section-label">F1 / F2 VOWEL SPACE — DRAG TO MORPH</div>
          <div class="pad-wrap">
            <span class="pad-axis-top-right">← F2 HIGH</span>
            <span class="pad-axis-top-left">F2 LOW →</span>
            <canvas id="pad" ref="padCanvas" :width="PAD_W" :height="PAD_H"
              @pointerdown="onPadDown"
              @pointermove="onPadMove"
              @pointerup="dragging = false"
              @pointerleave="dragging = false">
            </canvas>
          </div>
        </div>

        <!-- Right panel -->
        <div class="right-panel">

          <!-- Vowel presets -->
          <div>
            <div class="section-label">VOWEL PRESETS</div>
            <div class="vowel-grid">
              <button
                v-for="(v, key) in VOWELS" :key="key"
                class="vowel-btn"
                :style="{
                  borderColor: (activeVowel === key || pendingVowel === key) ? (pendingVowel === key ? '#ffffff' : v.color) : '#1a5535',
                  borderStyle: pendingVowel === key ? 'dashed' : 'solid',
                  color: (activeVowel === key || pendingVowel === key) ? (pendingVowel === key ? '#ffffff' : v.color) : '#00ff88',
                  boxShadow: (activeVowel === key || pendingVowel === key) ? ('0 0 6px ' + v.color + '88') : 'none'
                }"
                :title="v.name"
                @click="snapToVowel(key.toString())">
                {{ v.label }}
              </button>
            </div>
          </div>

          <!-- Sliders -->
          <div class="sliders">
            <div class="slider-row" v-for="s in sliders" :key="s.lbl">
              <label :style="{ color: s.col }">{{ s.lbl }}</label>
              <input type="range" :min="s.min" :max="s.max"
                :style="{ accentColor: s.col }"
                :value="s.val"
                @input="s.set(Number(($event.target as HTMLInputElement).value))" />
              <span class="val">{{ s.val }}{{ s.unit }}</span>
              <span class="info-icon" :data-desc="s.desc">i</span>
            </div>
          </div>

          <!-- Pulse Settings (Hideable) -->
          <div v-if="isIntermittent">
            <div class="section-label" style="margin-top: 4px;">
              PULSE SETTINGS
              <button @click="showPulseSettings = !showPulseSettings" style="font-size: 8px; padding: 2px 5px; margin-left:8px;">
                {{ showPulseSettings ? 'HIDE' : 'SHOW' }}
              </button>
            </div>
            <div v-if="showPulseSettings" class="pulse-panel">
              <div class="slider-row" v-for="s in pulseSliders" :key="s.lbl">
                <label :style="{ color: s.col, width: '45px', fontSize: '10px' }">{{ s.lbl }}</label>
                <input type="range" :min="s.min" :max="s.max"
                  :style="{ accentColor: s.col }"
                  :value="s.val"
                  @input="s.set(Number(($event.target as HTMLInputElement).value))" />
                <span class="val">{{ s.val }}{{ s.unit }}</span>
              </div>
            </div>
          </div>

          <!-- Readout -->
          <div class="readout">
            <div class="section-label">READOUT (scaled)</div>
            <div class="readout-row">
              <span class="rlbl">F1</span>
              <span class="rval" style="color:#ff6655">{{ sf1 }} <span class="rhz">Hz</span></span>
            </div>
            <div class="readout-row">
              <span class="rlbl">F2</span>
              <span class="rval" style="color:#55ff88">{{ sf2 }} <span class="rhz">Hz</span></span>
            </div>
            <div class="readout-row">
              <span class="rlbl">F3</span>
              <span class="rval" style="color:#5588ff">{{ sf3 }} <span class="rhz">Hz</span></span>
            </div>
            <div v-if="activeVowel" class="active-vowel-line"
              :style="{ color: VOWELS[activeVowel].color }">
              {{ VOWELS[activeVowel].label }} — {{ VOWELS[activeVowel].name }}
            </div>
          </div>

        </div>
      </div>

      <!-- Spectrogram -->
      <div class="spectro-section">
        <div class="section-label">SPECTROGRAM — 0–4 kHz (scrolling, freq on Y axis)</div>
        <div style="position:relative;">
          <canvas id="spectro" ref="spectroCanvas" width="640" height="180"></canvas>
          <canvas ref="overlayCanvas" width="640" height="180"
            style="position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none;"></canvas>
        </div>
        <div v-if="!started" class="press-start">PRESS START TO BEGIN SCROLLING</div>
      </div>

      <footer>PARALLEL BANDPASS FILTER BANK · SAWTOOTH/NOISE SOURCE · WEB AUDIO API</footer>
    </div>
  </div>
</template>

<style scoped>
.formants-app {
  min-height: 100vh;
  background: #020b06;
  color: #00ff88;
  font-family: 'Courier New', monospace;
  padding: 80px 20px 20px 70px; /* Offset for side nav */
  display: flex;
  justify-content: center;
}

.content-wrap {
  max-width: 1000px;
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

header {
  display: flex;
  align-items: center;
  gap: 12px;
  border-bottom: 1px solid #0a3020;
  padding-bottom: 8px;
}

.title-group {
  display: flex;
  flex-direction: column;
}

header .title  { font-size: 20px; letter-spacing: 5px; font-weight: bold; }
header .sub    { font-size: 10px; color: #55aa77; letter-spacing: 3px; }
header .btns   { margin-left: auto; display: flex; gap: 8px; }

button {
  background: #020b06;
  border: 1px solid #0a3020;
  color: #55aa77;
  padding: 4px 10px;
  font-family: inherit;
  font-size: 11px;
  cursor: pointer;
  letter-spacing: 1px;
}
button:hover {
  background: #0a3020;
}
button.active-green  { border-color: #00ff88; color: #00ff88; }
button.active-red    { border-color: #ff4444; color: #ff4444; }
button.active-cyan   { border-color: #88ffcc; color: #88ffcc; }
button.active-grey   { border-color: #888888; color: #888888; }
button.active-yellow { border-color: #ffff44; color: #ffff44; }

.section-label {
  font-size: 9px;
  color: #55aa77;
  letter-spacing: 2px;
  margin-bottom: 4px;
}

.main-row {
  display: flex;
  gap: 24px;
  flex-wrap: wrap;
}

.pad-wrap { position: relative; margin-left: 8px; }
.pad-axis-top-right {
  position: absolute; top: -13px; right: 0;
  font-size: 8px; color: #55aa77;
}
.pad-axis-top-left {
  position: absolute; top: -13px; left: 0;
  font-size: 8px; color: #55aa77;
}

canvas { display: block; }
#pad    { cursor: crosshair; border: 1px solid #0a3020; }
#spectro {
  border: 1px solid #0a3020;
  width: 100%;
  background: #e8e8e8;
  image-rendering: pixelated;
}

.right-panel {
  display: flex;
  flex-direction: column;
  gap: 10px;
  flex: 1;
  min-width: 250px;
}

.vowel-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.vowel-btn {
  font-size: 12px;
  min-width: 44px;
  text-align: center;
}

.sliders {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.slider-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.slider-row label {
  font-size: 10px;
  width: 34px;
  letter-spacing: 1px;
  position: relative;
  cursor: help;
}

.slider-row input[type=range] {
  flex: 1;
  cursor: pointer;
}

.slider-row .val {
  color: #55aa77;
  font-size: 10px;
  width: 50px;
  text-align: right;
}

.pulse-panel {
  border: 1px solid #444400;
  background: #0a1005;
  padding: 8px;
  margin-top: 4px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.readout {
  border: 1px solid #0a3020;
  padding: 8px;
}

.readout-row {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
}

.readout-row .rlbl { color: #55aa77; }
.readout-row .rval { font-weight: bold; }
.readout-row .rhz  { color: #336655; }

.active-vowel-line {
  margin-top: 4px;
  border-top: 1px solid #0a3020;
  padding-top: 4px;
  font-size: 11px;
}

.press-start {
  text-align: center;
  margin-top: 4px;
  font-size: 9px;
  color: #55aa77;
  letter-spacing: 3px;
}

footer {
  font-size: 9px;
  color: #55aa77;
  border-top: 1px solid #0a2018;
  padding-top: 6px;
  text-align: center;
}

.error { color: #ff4444; font-size: 11px; }

/* Accordion / Info Section */
.info-section {
  border: 1px solid #0a3020;
  margin-bottom: 10px;
}
.info-header {
  background: #0a2018;
  padding: 6px 10px;
  font-size: 10px;
  cursor: pointer;
  display: flex;
  justify-content: space-between;
  align-items: center;
  user-select: none;
}
.info-content {
  padding: 10px;
  font-size: 11px;
  line-height: 1.4;
  color: #88ccaa;
  border-top: 1px solid #0a3020;
}
.info-content p { margin-bottom: 8px; }
.info-content ul { margin-left: 16px; margin-bottom: 8px; }

/* Tooltip styling */
.info-icon {
  font-size: 10px;
  color: #55aa77;
  cursor: help;
  margin-left: 6px;
  width: 14px;
  text-align: center;
  border: 1px solid #2a6645;
  border-radius: 50%;
  line-height: 12px;
  height: 14px;
  display: inline-block;
  user-select: none;
}
.info-icon:hover {
  color: #00ff88;
  border-color: #00ff88;
}

[data-desc] { position: relative; }
[data-desc]:hover::after {
  content: attr(data-desc);
  position: absolute;
  right: 20px;
  top: 50%;
  transform: translateY(-50%);
  background: #020b06;
  border: 1px solid #00ff88;
  color: #00ff88;
  padding: 8px;
  font-size: 10px;
  width: 180px;
  z-index: 1000;
  box-shadow: 6px 6px 0 #000;
  pointer-events: none;
  white-space: normal;
  line-height: 1.3;
}

@media (max-width: 800px) {
  .formants-app {
    padding-left: 60px;
  }
}
</style>
