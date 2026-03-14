<script setup lang="ts">
import { ref, onUnmounted, onMounted, watch } from 'vue';

// Configuration for Canvas
const ROWS = 150;
const COLS = 200;
const CELL_SIZE = 5;
const MAX_STATES = 100;

const createEmptyGrid = () => new Int32Array(ROWS * COLS).fill(0);

const grid = ref(createEmptyGrid());
const isRunning = ref(false);
const speed = ref(50); // ms
const intervalId = ref<number | null>(null);

const isRandomActive = ref(false);
const mutationInterval = ref(10); // generations
const generationCount = ref(0);

const canvasRef = ref<HTMLCanvasElement | null>(null);

const getIndex = (r: number, c: number) => r * COLS + c;

const toggleCell = (e: MouseEvent) => {
  if (isRunning.value || !canvasRef.value) return;
  const rect = canvasRef.value.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  const c = Math.floor(x / CELL_SIZE);
  const r = Math.floor(y / CELL_SIZE);

  if (r >= 0 && r < ROWS && c >= 0 && c < COLS) {
    const idx = getIndex(r, c);
    grid.value[idx] = grid.value[idx] === 1 ? 0 : 1;
    draw();
  }
};

const countNeighbors = (row: number, col: number, currentGrid: Int32Array) => {
  let count = 0;
  for (let i = -1; i <= 1; i++) {
    for (let j = -1; j <= 1; j++) {
      if (i === 0 && j === 0) continue;
      const newRow = (row + i + ROWS) % ROWS;
      const newCol = (col + j + COLS) % COLS;
      if (currentGrid[getIndex(newRow, newCol)] === 1) count++;
    }
  }
  return count;
};

const runSimulation = () => {
  const currentGrid = grid.value;
  const newGrid = createEmptyGrid();

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const idx = getIndex(r, c);
      const neighbors = countNeighbors(r, c, currentGrid);
      const currentStatus = currentGrid[idx];

      if (neighbors === 3) {
        newGrid[idx] = 1;
      } else if (currentStatus === 1 && neighbors === 2) {
        newGrid[idx] = 1;
      } else if (currentStatus >= 1 && currentStatus < MAX_STATES) {
        newGrid[idx] = currentStatus + 1;
      } else {
        newGrid[idx] = 0;
      }
    }
  }

  generationCount.value++;
  if (isRandomActive.value && generationCount.value % mutationInterval.value === 0) {
    const r = Math.floor(Math.random() * ROWS);
    const c = Math.floor(Math.random() * COLS);
    newGrid[getIndex(r, c)] = 1;
  }

  grid.value = newGrid;
  draw();
};

const getCellColor = (status: number) => {
  if (status === 0) return '#0d0d12';
  if (status === 1) return '#ffff00';
  const t = (status - 2) / (MAX_STATES - 2);
  let h, s, l;
  if (t < 0.5) {
    const factor = t * 2;
    h = 0 + factor * 25;
    s = 100 - factor * 40;
    l = 27 + factor * 3;
  } else {
    const factor = (t - 0.5) * 2;
    h = 25 + factor * 95;
    s = 60 + factor * 40;
    l = 30 - factor * 5;
  }
  return `hsl(${h}, ${s}%, ${l}%)`;
};

const draw = () => {
  const canvas = canvasRef.value;
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#0d0d12';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const status = grid.value[getIndex(r, c)];
      if (status !== 0) {
        ctx.fillStyle = getCellColor(status);
        ctx.fillRect(c * CELL_SIZE, r * CELL_SIZE, CELL_SIZE - 0.5, CELL_SIZE - 0.5);
      }
    }
  }
};

const startGame = () => {
  if (isRunning.value) return;
  isRunning.value = true;
  intervalId.value = window.setInterval(runSimulation, speed.value);
};

const stopGame = () => {
  isRunning.value = false;
  if (intervalId.value) {
    clearInterval(intervalId.value);
    intervalId.value = null;
  }
};

const clearGrid = () => {
  stopGame();
  grid.value = createEmptyGrid();
  generationCount.value = 0;
  draw();
};

const randomizeGrid = () => {
  stopGame();
  const newGrid = createEmptyGrid();
  for (let i = 0; i < newGrid.length; i++) {
    if (Math.random() > 0.9) newGrid[i] = 1;
  }
  grid.value = newGrid;
  generationCount.value = 0;
  draw();
};

const updateSpeed = (newSpeed: number) => {
  speed.value = newSpeed;
  if (isRunning.value) {
    stopGame();
    startGame();
  }
};

const step = () => {
  if (isRunning.value) stopGame();
  runSimulation();
};

onMounted(() => {
  randomizeGrid();
  startGame();
});

onUnmounted(() => {
  stopGame();
});

watch(speed, () => {
  if (isRunning.value) {
    stopGame();
    startGame();
  }
});
</script>

<template>
  <div class="conway-container">
    <div class="header">
      <h1>Conway's Game of Life</h1>
      <div class="controls">
        <button v-if="!isRunning" @click="startGame" class="primary">Play</button>
        <button v-else @click="stopGame">Pause</button>
        <button @click="step">Step</button>
        <button @click="randomizeGrid">Shuffle</button>
        <button @click="clearGrid">Reset</button>
        <button
          @click="isRandomActive = !isRandomActive"
          :class="{ active: isRandomActive }"
        >
          Mutation: {{ isRandomActive ? 'ON' : 'OFF' }}
        </button>
      </div>
    </div>

    <div class="canvas-container">
      <canvas
        ref="canvasRef"
        :width="COLS * CELL_SIZE"
        :height="ROWS * CELL_SIZE"
        @mousedown="toggleCell"
      ></canvas>
    </div>

    <div class="footer">
      <div class="slider-container">
        <div class="control-group">
          <label for="speed">Speed: {{ speed }}ms</label>
          <input
            type="range"
            id="speed"
            min="10"
            max="500"
            step="10"
            :value="speed"
            @input="(e) => updateSpeed(parseInt((e.target as HTMLInputElement).value))"
          />
        </div>

        <div class="control-group">
          <label for="mutation">Mutation Every: {{ mutationInterval }} gens</label>
          <input
            type="range"
            id="mutation"
            min="1"
            max="100"
            step="1"
            v-model.number="mutationInterval"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.conway-container {
  width: 100%;
  height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: #0d0d12;
  color: #fff;
  font-family: 'Inter', sans-serif;
  overflow: hidden;
}

.header {
  padding: 2rem;
  text-align: center;
  z-index: 10;
}

h1 {
  font-size: 2.5rem;
  margin-bottom: 1.5rem;
  color: #00ffcc;
  text-shadow: 0 0 10px rgba(0, 255, 204, 0.5);
  font-family: 'Roboto Mono', monospace;
  font-weight: 300;
}

.controls {
  display: flex;
  gap: 1rem;
  justify-content: center;
  flex-wrap: wrap;
}

button {
  border-radius: 4px;
  border: 1px solid rgba(0, 255, 204, 0.3);
  padding: 0.6em 1.2em;
  font-size: 0.9em;
  font-weight: 500;
  font-family: 'Roboto Mono', monospace;
  background-color: #1a1a24;
  color: #00ffcc;
  cursor: pointer;
  transition: all 0.2s;
}

button:hover {
  border-color: #00ffcc;
  box-shadow: 0 0 15px rgba(0, 255, 204, 0.3);
  background-color: #252533;
}

button.primary, button.active {
  background-color: #00ffcc;
  color: #0d0d12;
}

.canvas-container {
  flex-grow: 1;
  display: flex;
  justify-content: center;
  align-items: center;
  overflow: auto;
  padding: 1rem;
}

canvas {
  cursor: crosshair;
  border: 1px solid #1a1a24;
  box-shadow: 0 0 30px rgba(0, 0, 0, 0.5);
}

.footer {
  padding: 2rem;
  background: rgba(26, 26, 36, 0.8);
  border-top: 1px solid rgba(0, 255, 204, 0.1);
}

.slider-container {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4rem;
}

.control-group {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
}

label {
  font-size: 0.7rem;
  color: #00ffcc;
  text-transform: uppercase;
  letter-spacing: 1px;
  font-family: 'Roboto Mono', monospace;
}

input[type="range"] {
  accent-color: #00ffcc;
  width: 200px;
}
</style>
