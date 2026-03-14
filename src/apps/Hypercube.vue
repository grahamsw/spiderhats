<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch } from 'vue'

const canvasRef = ref<HTMLCanvasElement | null>(null)
const size = ref(4.0)
const depth = ref(2.8)
const showColor = ref(true)
const showStereo = ref(false)
const autoRotate = ref(true)
const currentShape = ref('tesseract')

let ctx: CanvasRenderingContext2D | null = null
let width = 0
let height = 0
let animationFrameId: number
let angles = [0, 0, 0, 0, 0, 0]
let isDragging = false
let previousMousePosition = { x: 0, y: 0 }

// Geometries
const shapes = {
    tesseract: {
        vertices: (() => {
            const v = []
            for (let i = 0; i < 16; i++) {
                v.push([(i & 1) ? 1 : -1, (i & 2) ? 1 : -1, (i & 4) ? 1 : -1, (i & 8) ? 1 : -1])
            }
            return v
        })(),
        edges: (() => {
            const e = []
            for (let i = 0; i < 16; i++) {
                for (let j = i + 1; j < 16; j++) {
                    let diff = 0
                    for (let k = 0; k < 4; k++) {
                        let vi = (i >> k) & 1, vj = (j >> k) & 1
                        if (vi !== vj) diff++
                    }
                    if (diff === 1) e.push([i, j])
                }
            }
            return e
        })(),
        cells: [
            { name: "x-min", color: "rgba(255, 100, 100, 0.15)", fixed: [0, -1] },
            { name: "x-max", color: "rgba(100, 255, 100, 0.15)", fixed: [0, 1] },
            { name: "y-min", color: "rgba(100, 100, 255, 0.15)", fixed: [1, -1] },
            { name: "y-max", color: "rgba(255, 255, 100, 0.15)", fixed: [1, 1] },
            { name: "z-min", color: "rgba(100, 255, 255, 0.15)", fixed: [2, -1] },
            { name: "z-max", color: "rgba(255, 100, 255, 0.15)", fixed: [2, 1] },
            { name: "w-min", color: "rgba(255, 180, 100, 0.15)", fixed: [3, -1] },
            { name: "w-max", color: "rgba(100, 255, 180, 0.15)", fixed: [3, 1] }
        ]
    }
}

function getTesseractFaces() {
    const f = []
    for (let dim1 = 0; dim1 < 4; dim1++) {
        for (let dim2 = dim1 + 1; dim2 < 4; dim2++) {
            for (let val1 of [-1, 1]) {
                for (let val2 of [-1, 1]) {
                    const faceVertices = []
                    const otherDims = [0, 1, 2, 3].filter(d => d !== dim1 && d !== dim2)
                    const variations = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
                    for (let v of variations) {
                        let vert = [0, 0, 0, 0]
                        vert[dim1] = val1; vert[dim2] = val2
                        vert[otherDims[0]] = v[0]; vert[otherDims[1]] = v[1]
                        let idx = 0
                        if (vert[0] === 1) idx |= 1
                        if (vert[1] === 1) idx |= 2
                        if (vert[2] === 1) idx |= 4
                        if (vert[3] === 1) idx |= 8
                        faceVertices.push(idx)
                    }
                    f.push({ vertices: faceVertices, fixed: [[dim1, val1], [dim2, val2]] })
                }
            }
        }
    }
    return f
}

const tesseractFaces = getTesseractFaces()

const pentachoronVertices = [
    [1, 1, 1, -1 / Math.sqrt(5)],
    [1, -1, -1, -1 / Math.sqrt(5)],
    [-1, 1, -1, -1 / Math.sqrt(5)],
    [-1, -1, 1, -1 / Math.sqrt(5)],
    [0, 0, 0, Math.sqrt(5) - 1 / Math.sqrt(5)]
]
const pentachoronEdges = [[0, 1], [0, 2], [0, 3], [0, 4], [1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]]
const pentachoronCells = [
    { vertices: [1, 2, 3, 4], color: "rgba(255, 100, 100, 0.2)" },
    { vertices: [0, 2, 3, 4], color: "rgba(100, 255, 100, 0.2)" },
    { vertices: [0, 1, 3, 4], color: "rgba(100, 100, 255, 0.2)" },
    { vertices: [0, 1, 2, 4], color: "rgba(255, 255, 100, 0.2)" },
    { vertices: [0, 1, 2, 3], color: "rgba(255, 100, 255, 0.2)" }
]

const orthoplexVertices = [
    [1, 0, 0, 0], [-1, 0, 0, 0], [0, 1, 0, 0], [0, -1, 0, 0],
    [0, 0, 1, 0], [0, 0, -1, 0], [0, 0, 0, 1], [0, 0, 0, -1]
]
const orthoplexEdges: number[][] = []
for (let i = 0; i < 8; i++) {
    for (let j = i + 1; j < 8; j++) {
        if (!(i % 2 === 0 && j === i + 1)) orthoplexEdges.push([i, j])
    }
}

function hexToRgba(hex: string, alpha: number) {
    const r = parseInt(hex.slice(1, 2), 16) * 17
    const g = parseInt(hex.slice(2, 3), 16) * 17
    const b = parseInt(hex.slice(3, 4), 16) * 17
    return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

function getOrthoplexCells() {
    const c = []
    const colors = ["#f66", "#6f6", "#66f", "#ff6", "#f6f", "#6ff", "#f96", "#9f6", "#69f", "#96f", "#f69", "#6f9", "#ccc", "#999", "#666", "#333"]
    let colorIdx = 0
    for (let i = 0; i < 2; i++) {
        for (let j = 2; j < 4; j++) {
            for (let k = 4; k < 6; k++) {
                for (let l = 6; l < 8; l++) {
                    c.push({ vertices: [i, j, k, l], color: hexToRgba(colors[colorIdx++], 0.15) })
                }
            }
        }
    }
    return c
}
const orthoplexCells = getOrthoplexCells()

function resize() {
    if (canvasRef.value) {
        width = canvasRef.value.width = window.innerWidth
        height = canvasRef.value.height = window.innerHeight
    }
}

function applyRotations(v: number[], currentAngles: number[]) {
    let [x, y, z, w] = v
    let t1, t2
    const [xy, xz, xw, yz, yw, zw] = currentAngles
    t1 = x * Math.cos(xy) - y * Math.sin(xy); t2 = x * Math.sin(xy) + y * Math.cos(xy); x = t1; y = t2
    t1 = x * Math.cos(xz) - z * Math.sin(xz); t2 = x * Math.sin(xz) + z * Math.cos(xz); x = t1; z = t2
    t1 = x * Math.cos(xw) - w * Math.sin(xw); t2 = x * Math.sin(xw) + w * Math.cos(xw); x = t1; w = t2
    t1 = y * Math.cos(yz) - z * Math.sin(yz); t2 = y * Math.sin(yz) + z * Math.cos(yz); y = t1; z = t2
    t1 = y * Math.cos(yw) - w * Math.sin(yw); t2 = y * Math.sin(yw) + w * Math.cos(yw); y = t1; w = t2
    t1 = z * Math.cos(zw) - w * Math.sin(zw); t2 = z * Math.sin(zw) + w * Math.cos(zw); z = t1; w = t2
    return [x, y, z, w]
}

function project(v: number[], currentAngles: number[], offset = 0) {
    let [x, y, z, w] = applyRotations(v, currentAngles)
    x += offset
    const pDepth = 6.5 - depth.value
    const wf = 1 / (pDepth - w)
    let x3 = x * wf, y3 = y * wf, z3 = z * wf
    const zf = 1 / (pDepth - z3)
    let x2 = x3 * zf, y2 = y3 * zf
    const base = (Math.min(width, height) / 4) * size.value * (pDepth * pDepth / 8)
    return { px: x2 * base + width / 2, py: y2 * base + height / 2, z3, w }
}

function renderScene(offset: number, edgeColor: string) {
    if (!ctx) return
    let verts, edges_list, cell_list
    if (currentShape.value === 'tesseract') {
        verts = shapes.tesseract.vertices
        edges_list = shapes.tesseract.edges
        cell_list = shapes.tesseract.cells
    } else if (currentShape.value === 'pentachoron') {
        verts = pentachoronVertices
        edges_list = pentachoronEdges
        cell_list = pentachoronCells
    } else {
        verts = orthoplexVertices
        edges_list = orthoplexEdges
        cell_list = orthoplexCells
    }

    const projected = verts.map(v => project(v, angles, offset))

    if (showColor.value && offset === 0) {
        const sortedCells = cell_list.map(c => {
            let avg = 0
            if (currentShape.value === 'tesseract' && 'fixed' in c) {
                let count = 0
                for (let i = 0; i < 16; i++) {
                    if (verts[i][c.fixed[0]] === c.fixed[1]) { avg += projected[i].z3; count++ }
                }
                avg /= count
            } else if ('vertices' in c) {
                c.vertices.forEach(vIdx => avg += projected[vIdx].z3)
                avg /= c.vertices.length
            }
            return { ...c, avg }
        }).sort((a, b) => a.avg - b.avg)

        sortedCells.forEach(cell => {
            ctx!.fillStyle = cell.color
            if (currentShape.value === 'tesseract' && 'fixed' in cell) {
                tesseractFaces.forEach(face => {
                    if (face.vertices.every(vIdx => verts[vIdx][cell.fixed[0]] === cell.fixed[1])) {
                        ctx!.beginPath()
                        ctx!.moveTo(projected[face.vertices[0]].px, projected[face.vertices[0]].py)
                        for (let i = 1; i < 4; i++) ctx!.lineTo(projected[face.vertices[i]].px, projected[face.vertices[i]].py)
                        ctx!.closePath(); ctx!.fill()
                    }
                })
            } else if ('vertices' in cell) {
                const v = cell.vertices
                const triFaces = [[v[0], v[1], v[2]], [v[0], v[1], v[3]], [v[0], v[2], v[3]], [v[1], v[2], v[3]]]
                triFaces.forEach(f => {
                    ctx!.beginPath(); ctx!.moveTo(projected[f[0]].px, projected[f[0]].py)
                    ctx!.lineTo(projected[f[1]].px, projected[f[1]].py)
                    ctx!.lineTo(projected[f[2]].px, projected[f[2]].py)
                    ctx!.closePath(); ctx!.fill()
                })
            }
        })
    }

    edges_list.forEach(e => {
        const p1 = projected[e[0]], p2 = projected[e[1]]
        ctx!.beginPath(); ctx!.moveTo(p1.px, p1.py); ctx!.lineTo(p2.px, p2.py)
        let alpha = Math.max(0.3, Math.min(1.0, ((p1.w + p2.w) / 2 + 2.5) / 4))
        ctx!.strokeStyle = showStereo.value ? edgeColor : `rgba(0, 255, 255, ${alpha})`
        ctx!.lineWidth = Math.max(0.8, 2.5 * alpha); ctx!.stroke()
    })
}

function draw() {
    if (!ctx) return
    ctx.clearRect(0, 0, width, height)
    if (autoRotate.value && !isDragging) { angles[2] += 0.002; angles[5] += 0.003 }
    if (showStereo.value) {
        renderScene(-0.05, "rgba(255, 0, 0, 0.7)")
        ctx.globalCompositeOperation = "screen"
        renderScene(0.05, "rgba(0, 255, 255, 0.7)")
        ctx.globalCompositeOperation = "source-over"
    } else {
        renderScene(0, "rgba(0, 255, 255, 1.0)")
    }
    animationFrameId = requestAnimationFrame(draw)
}

const handleMouseDown = (e: MouseEvent) => {
    isDragging = true
    previousMousePosition = { x: e.clientX, y: e.clientY }
}

const handleMouseMove = (e: MouseEvent) => {
    if (isDragging) {
        let deltaX = e.clientX - previousMousePosition.x
        let deltaY = e.clientY - previousMousePosition.y
        const speed = 0.005
        if (e.shiftKey) { angles[2] += deltaX * speed; angles[4] += deltaY * speed }
        else if (e.altKey) { angles[1] += deltaX * speed; angles[5] += deltaY * speed }
        else { angles[0] += deltaX * speed; angles[3] += deltaY * speed }
        previousMousePosition = { x: e.clientX, y: e.clientY }
    }
}

const handleMouseUp = () => { isDragging = false }

const handleTouchStart = (e: TouchEvent) => {
    if (e.touches.length > 0) {
        isDragging = true
        // Use the first touch as the reference point for deltas
        previousMousePosition = { x: e.touches[0].clientX, y: e.touches[0].clientY }
    }
}

const handleTouchMove = (e: TouchEvent) => {
    if (isDragging && e.touches.length > 0) {
        const touch = e.touches[0]
        let deltaX = touch.clientX - previousMousePosition.x
        let deltaY = touch.clientY - previousMousePosition.y
        const speed = 0.005
        
        // Multi-touch rotation mapping:
        // 1 finger -> Drag (XY/YZ)
        // 2 fingers -> Shift+Drag (XW/YW)
        // 3 fingers -> Alt+Drag (XZ/ZW)
        if (e.touches.length === 2 || e.shiftKey) {
            angles[2] += deltaX * speed
            angles[4] += deltaY * speed
        } else if (e.touches.length >= 3 || e.altKey) {
            angles[1] += deltaX * speed
            angles[5] += deltaY * speed
        } else {
            angles[0] += deltaX * speed
            angles[3] += deltaY * speed
        }
        
        previousMousePosition = { x: touch.clientX, y: touch.clientY }
        if (e.cancelable) e.preventDefault()
    }
}

const handleTouchEnd = (e: TouchEvent) => {
    if (e.touches.length > 0) {
        // If fingers remain, update the reference point to the new first touch
        previousMousePosition = { x: e.touches[0].clientX, y: e.touches[0].clientY }
    } else {
        isDragging = false
    }
}

onMounted(() => {
    if (canvasRef.value) {
        ctx = canvasRef.value.getContext('2d')
        resize()
        window.addEventListener('resize', resize)
        window.addEventListener('mouseup', handleMouseUp)
        window.addEventListener('mousemove', handleMouseMove)
        window.addEventListener('touchend', handleTouchEnd)
        window.addEventListener('touchcancel', handleTouchEnd)
        window.addEventListener('touchmove', handleTouchMove, { passive: false })
        draw()
    }
})

onUnmounted(() => {
    window.removeEventListener('resize', resize)
    window.removeEventListener('mouseup', handleMouseUp)
    window.removeEventListener('mousemove', handleMouseMove)
    window.removeEventListener('touchend', handleTouchEnd)
    window.removeEventListener('touchcancel', handleTouchEnd)
    window.removeEventListener('touchmove', handleTouchMove)
    cancelAnimationFrame(animationFrameId)
})

watch(showColor, (val) => { if (val) showStereo.value = false })
watch(showStereo, (val) => { if (val) showColor.value = false })
</script>

<template>
  <div class="hypercube-container">
    <div id="ui">
        <h1>hypercube</h1>
        <p><strong>Drag:</strong> Rotate XY / YZ planes (3D)</p>
        <p><strong>Shift + Drag:</strong> Rotate XW / YW planes (4D)</p>
        <p><strong>Alt + Drag:</strong> Rotate XZ / ZW planes (4D)</p>
        <div class="shape-selector-container">
            <label for="shape-select">Select Shape:</label>
            <select id="shape-select" v-model="currentShape">
                <option value="pentachoron">Pentachoron (5-Cell)</option>
                <option value="tesseract">Tesseract (8-Cell)</option>
                <option value="orthoplex">Orthoplex (16-Cell)</option>
            </select>
        </div>
    </div>
    <div id="controls">
        <div class="slider-group">
            <input type="range" id="size-slider" min="0.2" max="10.0" step="0.05" v-model.number="size">
            <label for="size-slider">Scale</label>
        </div>
        <div class="slider-group">
            <input type="range" id="depth-slider" min="1.5" max="5.0" step="0.05" v-model.number="depth">
            <label for="depth-slider">Perspective</label>
        </div>
        <div class="toggles-column">
            <div class="toggle-item">
                <label for="color-toggle">Color</label>
                <input type="checkbox" id="color-toggle" v-model="showColor">
            </div>
            <div class="toggle-item">
                <label for="stereo-toggle">3D</label>
                <input type="checkbox" id="stereo-toggle" v-model="showStereo">
            </div>
            <div class="toggle-item">
                <label for="auto-toggle">Auto</label>
                <input type="checkbox" id="auto-toggle" v-model="autoRotate">
            </div>
        </div>
    </div>
    <canvas ref="canvasRef" @mousedown="handleMouseDown" @touchstart="handleTouchStart"></canvas>
  </div>
</template>

<style scoped>
.hypercube-container {
    width: 100%;
    height: 100vh;
    overflow: hidden;
    background-color: #050510;
    position: relative;
    cursor: grab;
    touch-action: none;
}

.hypercube-container:active {
    cursor: grabbing;
}

canvas {
    display: block;
    width: 100%;
    height: 100%;
    touch-action: none;
}

#ui {
    position: absolute;
    top: 20px;
    left: 20px;
    background: rgba(10, 20, 40, 0.7);
    padding: 20px;
    border-radius: 8px;
    border: 1px solid rgba(0, 255, 255, 0.3);
    pointer-events: auto;
    box-shadow: 0 4px 12px rgba(0,0,0,0.5);
    user-select: none;
    z-index: 10;
}

h1 {
    margin: 0 0 10px 0;
    font-size: 1.2rem;
    color: #0ff;
    text-shadow: 0 0 10px rgba(0, 255, 255, 0.5);
    font-family: 'Roboto Mono', monospace;
}

p {
    margin: 5px 0;
    font-size: 0.8rem;
    color: #aaa;
    font-family: 'Inter', sans-serif;
}

strong {
    color: #fff;
}

.shape-selector-container {
    margin-top: 15px;
    padding-top: 15px;
    border-top: 1px solid rgba(0, 255, 255, 0.2);
    display: flex;
    flex-direction: column;
}

.shape-selector-container label {
    font-size: 0.6rem;
    color: #0ff;
    text-transform: uppercase;
    letter-spacing: 1px;
    margin-bottom: 5px;
    opacity: 0.8;
}

#shape-select {
    background: rgba(0, 255, 255, 0.1);
    border: 1px solid rgba(0, 255, 255, 0.3);
    color: #0ff;
    font-size: 0.8rem;
    border-radius: 4px;
    padding: 5px;
    width: 100%;
    outline: none;
    cursor: pointer;
}

#shape-select option {
    background: #0a1428;
    color: #0ff;
}

#controls {
    position: absolute;
    right: 40px;
    top: 50%;
    transform: translateY(-50%);
    display: flex;
    flex-direction: row;
    align-items: stretch;
    background: rgba(10, 20, 40, 0.8);
    padding: 40px 10px 10px 10px;
    border-radius: 20px;
    border: 1px solid rgba(0, 255, 255, 0.2);
    box-shadow: 0 4px 20px rgba(0,0,0,0.6);
    height: 300px;
}

.slider-group {
    display: flex;
    flex-direction: column;
    align-items: center;
    position: relative;
    width: 50px;
    height: 100%;
}

.toggles-column {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-around;
    width: 60px;
    padding-top: 40px;
    padding-bottom: 20px;
}

.toggle-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 33.3%;
}

.toggle-item label {
    font-size: 0.55rem;
    color: #0ff;
    text-transform: uppercase;
    letter-spacing: 1px;
    margin-bottom: 5px;
    opacity: 0.9;
    white-space: nowrap;
    pointer-events: none;
}

.slider-group input[type="range"] {
    appearance: none;
    -webkit-appearance: none;
    width: 240px;
    height: 4px;
    background: rgba(0, 255, 255, 0.2);
    outline: none;
    border-radius: 2px;
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%) rotate(-90deg);
    cursor: pointer;
}

.slider-group input[type="range"]::-webkit-slider-thumb {
    appearance: none;
    -webkit-appearance: none;
    width: 16px;
    height: 16px;
    background: #0ff;
    border: 2px solid #fff;
    border-radius: 50%;
    cursor: pointer;
    box-shadow: 0 0 8px rgba(0, 255, 255, 0.6);
}

.toggle-item input[type="checkbox"] {
    appearance: none;
    -webkit-appearance: none;
    width: 18px;
    height: 18px;
    background: rgba(0, 255, 255, 0.2);
    border: 1px solid rgba(0, 255, 255, 0.5);
    border-radius: 3px;
    cursor: pointer;
    outline: none;
    position: relative;
    margin: 0;
}

.toggle-item input[type="checkbox"]:checked {
    background: #0ff;
    box-shadow: 0 0 8px rgba(0, 255, 255, 0.6);
}

.slider-group label {
    font-size: 0.5rem;
    color: #0ff;
    text-transform: uppercase;
    letter-spacing: 1px;
    position: absolute;
    top: -25px;
    width: 100%;
    text-align: center;
    opacity: 0.9;
    white-space: nowrap;
}

@media (max-width: 768px) {
    #controls {
        right: 0;
        top: auto;
        bottom: 0;
        left: 0;
        transform: none;
        flex-direction: row;
        width: 100%;
        height: auto;
        min-height: 120px;
        border-radius: 20px 20px 0 0;
        padding: 40px 10px 20px 10px;
        box-sizing: border-box;
        justify-content: space-around;
        align-items: center;
    }

    .slider-group, .toggles-column {
        width: auto;
        flex: 1;
        height: 100px;
        margin: 0 5px;
    }

    .slider-group input[type="range"] {
        width: 120px;
        top: 60%;
    }

    .toggles-column {
        padding-top: 20px;
        flex: 1.5;
    }

    .toggle-item {
        flex-direction: row;
        justify-content: flex-start;
        height: 30px;
    }

    .toggle-item label {
        margin-bottom: 0;
        margin-right: 10px;
        width: 45px;
        text-align: right;
    }

    #ui {
        padding: 10px;
        font-size: 0.8rem;
        top: 10px;
        left: 10px;
        max-width: calc(100% - 40px);
    }
}
</style>
