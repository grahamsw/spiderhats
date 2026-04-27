<script setup lang="ts">
import { useMalletSynth } from '../composables/useMalletSynth'

const { params, isStarted, isFlashing, start, stop } = useMalletSynth()

function toggleGate() {
  if (isStarted.value) {
    stop()
  } else {
    start()
  }
}

const getPct = (val: number, min: number, max: number) => {
  return ((val - min) / (max - min)) * 100
}
</script>

<template>
  <div class="home-container my-app-dark mallet-app" :class="{ 'flash': isFlashing }">
    <div class="shell">
      <header class="mallet-header">
        <div class="title-block">
          <h1>Mallet</h1>
          <p>Wooden Box Modal Synth</p>
        </div>
        <div class="transport">
          <div :class="['status-dot', isStarted ? 'alive' : '']"></div>
          <span class="status-label">{{ isStarted ? 'online' : 'offline' }}</span>
          
          <button :class="['gate-btn', isStarted ? 'on' : '']" @click="toggleGate">
            {{ isStarted ? '■ stop' : '▶ start' }}
          </button>
        </div>
      </header>

      <div class="visualizer-container control-panel">
        <div 
          class="box-rect" 
          :style="{ 
            transform: `scale(${0.5 + (params.boxSize / 100)})`,
            borderWidth: `${1 + (params.force / 100) * 10}px`,
            boxShadow: `0 0 ${params.resonance}px var(--mallet-accent)`
          }"
        ></div>
      </div>

      <div class="mapping-section control-panel">
        <div class="section-label"><span>◈</span>Synthesis Parameters</div>
        <div class="grid">
          <div class="param">
            <div class="param-header">
              <span class="param-name">box size</span>
              <span class="param-value">{{ params.boxSize }}%</span>
            </div>
            <input type="range" min="1" max="100" step="1" v-model.number="params.boxSize" 
                   :style="{ '--pct': getPct(params.boxSize, 1, 100) + '%' }">
          </div>

          <div class="param">
            <div class="param-header">
              <span class="param-name">resonance</span>
              <span class="param-value">{{ params.resonance }}%</span>
            </div>
            <input type="range" min="1" max="100" step="1" v-model.number="params.resonance" 
                   :style="{ '--pct': getPct(params.resonance, 1, 100) + '%' }">
          </div>

          <div class="param">
            <div class="param-header">
              <span class="param-name">strike rate</span>
              <span class="param-value">{{ params.strikeRate }} Hz</span>
            </div>
            <input type="range" min="0.1" max="50" step="0.1" v-model.number="params.strikeRate" 
                   :style="{ '--pct': getPct(params.strikeRate, 0.1, 50) + '%' }">
          </div>

          <div class="param">
            <div class="param-header">
              <span class="param-name">force</span>
              <span class="param-value">{{ params.force }}%</span>
            </div>
            <input type="range" min="1" max="100" step="1" v-model.number="params.force" 
                   :style="{ '--pct': getPct(params.force, 1, 100) + '%' }">
          </div>

          <div class="param">
            <div class="param-header">
              <span class="param-name">hardness</span>
              <span class="param-value">{{ params.hardness }}%</span>
            </div>
            <input type="range" min="1" max="100" step="1" v-model.number="params.hardness" 
                   :style="{ '--pct': getPct(params.hardness, 1, 100) + '%' }">
          </div>

          <div class="param">
            <div class="param-header">
              <span class="param-name">volume</span>
              <span class="param-value">{{ params.volume }}%</span>
            </div>
            <input type="range" min="0" max="100" step="1" v-model.number="params.volume" 
                   :style="{ '--pct': getPct(params.volume, 0, 100) + '%' }">
          </div>
        </div>
      </div>

      <div class="footer-hint" v-if="!isStarted">
        Click START to enable AudioContext and begin striking.
      </div>
    </div>
  </div>
</template>

<style scoped>
.home-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 8rem 2rem 4rem 2rem;
  background-color: transparent;
  transition: background-color 0.05s;
}

.home-container.flash {
  background-color: rgba(0, 255, 136, 0.1);
}

.mallet-app {
  --mallet-bg:        #0d0e10;
  --mallet-surface:   #13151a;
  --mallet-surface2:  #1c1f27;
  --mallet-border:    #2a2e3a;
  --mallet-accent:    #00ff88;
  --mallet-text:      #d4cfc7;
  --mallet-text-dim:  #6b6860;
  --mallet-text-mute: #3a3830;
  --mallet-radius:    6px;
  --mallet-track-h:   3px;
  --mallet-thumb-sz:  16px;
  --mallet-danger:    #c96e6e;
}

.shell {
  width: 100%;
  max-width: 860px;
  margin: 0 auto;
}

.mallet-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  border-bottom: 1px solid var(--mallet-border);
  padding-bottom: 20px;
  margin-bottom: 32px;
  gap: 16px;
}

.title-block h1 {
  font-family: 'Space Mono', monospace;
  font-size: 36px;
  font-weight: 700;
  color: var(--mallet-accent);
  letter-spacing: -1px;
  line-height: 1;
  margin: 0;
  text-transform: uppercase;
}

.title-block p {
  color: var(--mallet-text-dim);
  margin: 6px 0 0;
  font-size: 10px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.transport {
  display: flex;
  align-items: center;
  gap: 12px;
}

.status-dot {
  width: 8px; height: 8px;
  border-radius: 50%;
  background: var(--mallet-text-mute);
  transition: background 0.3s;
}
.status-dot.alive {
  background: var(--mallet-accent);
  box-shadow: 0 0 8px var(--mallet-accent);
}

.status-label {
  font-size: 10px;
  color: var(--mallet-text-dim);
  text-transform: uppercase;
  min-width: 64px;
  font-family: 'Space Mono', monospace;
}

.gate-btn {
  background: var(--mallet-surface2);
  border: 1px solid var(--mallet-border);
  color: var(--mallet-text);
  font-family: 'Space Mono', monospace;
  font-size: 10px;
  padding: 8px 18px;
  border-radius: var(--mallet-radius);
  cursor: pointer;
  text-transform: uppercase;
  transition: all 0.2s;
}
.gate-btn:hover { border-color: var(--mallet-accent); color: var(--mallet-accent); }
.gate-btn.on { border-color: var(--mallet-danger); color: var(--mallet-danger); }

.visualizer-container {
  height: 200px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 32px;
  background: var(--mallet-surface);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: var(--mallet-radius);
  overflow: hidden;
}

.box-rect {
  width: 80px;
  height: 80px;
  border: 2px solid var(--mallet-accent);
  transition: transform 0.1s, border-width 0.1s, box-shadow 0.1s;
}

.control-panel {
  background: var(--mallet-surface);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: var(--mallet-radius);
  padding: 24px;
  margin-bottom: 32px;
}

.section-label {
  font-size: 9px;
  text-transform: uppercase;
  color: var(--mallet-text-dim);
  border-bottom: 1px solid var(--mallet-border);
  padding-bottom: 6px;
  margin-bottom: 18px;
  font-family: 'Space Mono', monospace;
}
.section-label span { color: var(--mallet-accent); margin-right: 8px; }

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 20px;
}

.param { display: flex; flex-direction: column; gap: 6px; }
.param-header { display: flex; justify-content: space-between; }
.param-name { color: var(--mallet-text-dim); font-size: 10px; font-family: 'Space Mono', monospace; text-transform: uppercase; }
.param-value { color: var(--mallet-accent); font-family: 'Space Mono', monospace; font-size: 11px; }

input[type=range] {
  -webkit-appearance: none;
  width: 100%;
  height: var(--mallet-track-h);
  background: linear-gradient(to right, var(--mallet-accent) 0%, var(--mallet-accent) var(--pct), var(--mallet-surface2) var(--pct), var(--mallet-surface2) 100%);
  border-radius: 2px;
  outline: none;
}

input[type=range]::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: var(--mallet-thumb-sz); height: var(--mallet-thumb-sz);
  border-radius: 50%;
  background: var(--mallet-accent);
  border: 2px solid var(--mallet-bg);
  cursor: pointer;
}

.footer-hint {
  text-align: center;
  color: var(--mallet-text-mute);
  margin-top: 40px;
  font-size: 10px;
  font-family: 'Space Mono', monospace;
  text-transform: uppercase;
}
</style>
