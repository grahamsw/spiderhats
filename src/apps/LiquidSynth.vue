<script setup lang="ts">
import { useLiquidSynth } from '../composables/useLiquidSynth'

const { params, isStarted, isReady, error, start, stop } = useLiquidSynth()

function toggleSynth() {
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
  <div class="home-container my-app-dark liquid-app">
    <div class="shell">
      <header class="liquid-header">
        <div class="title-block">
          <h1>Liquid</h1>
          <p>Physical Modeling Resonator</p>
        </div>
        <div class="transport">
          <div :class="['status-dot', isStarted ? 'alive' : '']"></div>
          <span class="status-label">{{ isStarted ? 'online' : 'offline' }}</span>
          
          <button :class="['gate-btn', isStarted ? 'on' : '']" @click="toggleSynth">
            {{ isStarted ? '■ stop' : '▶ start' }}
          </button>
        </div>
      </header>

      <div v-if="error" class="error-banner">
        <strong>Initialization Error:</strong> {{ error }}
        <p>Try refreshing the page or checking the console for more details.</p>
      </div>

      <div class="mapping-section control-panel">
        <div class="section-label"><span>◈</span>Physical Parameters</div>
        <div class="grid">
          <div class="param">
            <div class="param-header">
              <span class="param-name">Resonator Freq</span>
              <span class="param-value">{{ params.frequency.toFixed(1) }} Hz</span>
            </div>
            <input type="range" min="10" max="100" step="0.1" v-model.number="params.frequency" 
                   :style="{ '--pct': getPct(params.frequency, 10, 100) + '%' }">
          </div>

          <div class="param">
            <div class="param-header">
              <span class="param-name">Viscosity</span>
              <span class="param-value">{{ params.viscosity.toFixed(2) }}</span>
            </div>
            <input type="range" min="0" max="1" step="0.01" v-model.number="params.viscosity" 
                   :style="{ '--pct': params.viscosity * 100 + '%' }">
          </div>

          <div class="param">
            <div class="param-header">
              <span class="param-name">Volume / Size</span>
              <span class="param-value">{{ params.volume.toFixed(2) }}</span>
            </div>
            <input type="range" min="0" max="1" step="0.01" v-model.number="params.volume" 
                   :style="{ '--pct': params.volume * 100 + '%' }">
          </div>

          <div class="param">
            <div class="param-header">
              <span class="param-name">Amplitude</span>
              <span class="param-value">{{ params.amp.toFixed(2) }}</span>
            </div>
            <input type="range" min="0" max="1" step="0.01" v-model.number="params.amp" 
                   :style="{ '--pct': params.amp * 100 + '%' }">
          </div>
        </div>
      </div>

      <div class="footer-hint" v-if="!isStarted">
        Click START to initialize the physical model and begin vibrating.
      </div>
      <div class="footer-hint" v-else-if="!isReady && !error">
        Loading AudioWorklet...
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
}

.liquid-app {
  --liquid-bg:        #0d0e10;
  --liquid-surface:   #13151a;
  --liquid-surface2:  #1c1f27;
  --liquid-border:    #2a2e3a;
  --liquid-accent:    #7eb8c9;
  --liquid-text:      #d4cfc7;
  --liquid-text-dim:  #6b6860;
  --liquid-text-mute: #3a3830;
  --liquid-radius:    6px;
  --liquid-track-h:   3px;
  --liquid-thumb-sz:  16px;
  --liquid-danger:    #c96e6e;
}

.shell {
  width: 100%;
  max-width: 860px;
  margin: 0 auto;
}

.liquid-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  border-bottom: 1px solid var(--liquid-border);
  padding-bottom: 20px;
  margin-bottom: 32px;
  gap: 16px;
}

.title-block h1 {
  font-family: 'Syne', sans-serif;
  font-size: 36px;
  font-weight: 400;
  color: var(--liquid-accent);
  letter-spacing: -0.5px;
  line-height: 1;
  margin: 0;
}

.title-block p {
  color: var(--liquid-text-dim);
  margin: 6px 0 0;
  font-size: 10px;
  letter-spacing: 0.08em;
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
  background: var(--liquid-text-mute);
  transition: background 0.3s;
}
.status-dot.alive {
  background: #6ebd8a;
  box-shadow: 0 0 8px #6ebd8a88;
}

.status-label {
  font-size: 10px;
  color: var(--liquid-text-dim);
  text-transform: uppercase;
  min-width: 64px;
  font-family: 'Space Mono', monospace;
}

.gate-btn {
  background: var(--liquid-surface2);
  border: 1px solid var(--liquid-border);
  color: var(--liquid-text);
  font-family: 'Space Mono', monospace;
  font-size: 10px;
  padding: 8px 18px;
  border-radius: var(--liquid-radius);
  cursor: pointer;
  text-transform: uppercase;
  transition: all 0.2s;
}
.gate-btn:hover { border-color: var(--liquid-accent); color: var(--liquid-accent); }
.gate-btn.on { border-color: var(--liquid-danger); color: var(--liquid-danger); }

.control-panel {
  background: var(--liquid-surface);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: var(--liquid-radius);
  padding: 24px;
  margin-bottom: 32px;
}

.section-label {
  font-size: 9px;
  text-transform: uppercase;
  color: var(--liquid-text-dim);
  border-bottom: 1px solid var(--liquid-border);
  padding-bottom: 6px;
  margin-bottom: 18px;
  font-family: 'Space Mono', monospace;
}
.section-label span { color: var(--liquid-accent); margin-right: 8px; }

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 20px;
}

.param { display: flex; flex-direction: column; gap: 6px; }
.param-header { display: flex; justify-content: space-between; }
.param-name { color: var(--liquid-text-dim); font-size: 10px; font-family: 'Space Mono', monospace; }
.param-value { color: var(--liquid-accent); font-family: 'Space Mono', monospace; font-size: 11px; }

input[type=range] {
  -webkit-appearance: none;
  width: 100%;
  height: var(--liquid-track-h);
  background: linear-gradient(to right, var(--liquid-accent) 0%, var(--liquid-accent) var(--pct), var(--liquid-surface2) var(--pct), var(--liquid-surface2) 100%);
  border-radius: 2px;
  outline: none;
}

input[type=range]::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: var(--liquid-thumb-sz); height: var(--liquid-thumb-sz);
  border-radius: 50%;
  background: var(--liquid-accent);
  border: 2px solid var(--liquid-bg);
  cursor: pointer;
}

.error-banner {
  background: #c96e6e22;
  border: 1px solid var(--liquid-danger);
  color: #ff9999;
  padding: 16px;
  border-radius: var(--liquid-radius);
  margin-bottom: 32px;
  font-size: 11px;
  width: 100%;
}

.error-banner p {
  margin: 8px 0 0;
  opacity: 0.8;
}

.footer-hint {
  text-align: center;
  color: var(--liquid-text-mute);
  margin-top: 40px;
  font-size: 10px;
  font-family: 'Space Mono', monospace;
}
</style>
