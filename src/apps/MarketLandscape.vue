<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch, computed } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
// @ts-ignore
import { SECTORS, getIndexTickers, generateMockStocks, getSectorForTicker } from '../../lib/market-landscape/src/utils/marketData'

const SECTORS_TYPED = SECTORS as Record<string, { hue: number; name: string; label: string; description: string }>

// ── State Variables ────────────────────────────────────────────────────────
const stocks = ref<any[]>([])
const loading = ref(true)
const error = ref<string | null>(null)
const isLiveData = ref(false) // default to offline/mock for reliable startup, user can toggle
const lastUpdated = ref<string | null>(null)
const countdown = ref(60)

const selectedIndex = ref('s&p') // 's&p', 'dow', 'nasdaq', or 'ftse'
const heightMetric = ref('performance') // 'performance', 'marketCap', 'price', 'volume'
const areaMetric = ref('marketCap') // 'marketCap', 'volume', 'price'
const colorMetric = ref('performance') // 'performance', 'sector'
const layoutShape = ref('2-sided') // '2-sided' or '4-sided'

const selectedSector = ref<string | null>(null)
const searchQuery = ref('')
const selectedStock = ref<any | null>(null)
const hoveredStock = ref<any | null>(null)
const sectorLabels = ref<any[]>([])

// ── Three.js Refs ──────────────────────────────────────────────────────────
const containerRef = ref<HTMLDivElement | null>(null)
const tooltipRef = ref<HTMLDivElement | null>(null)

let scene: THREE.Scene
let camera: THREE.PerspectiveCamera
let renderer: THREE.WebGLRenderer
let controls: OrbitControls
let blocksGroup: THREE.Group
let shadesGroup: THREE.Group
let hoverOutline: THREE.Mesh
let sectorLinesMesh: THREE.LineSegments

const meshesMap = new Map<string, THREE.Mesh>()
let animationFrameId: number
let countdownInterval: any

// ── Fetching Logic ─────────────────────────────────────────────────────────
const fetchStocks = async (forceMock = false, indexOverride = selectedIndex.value) => {
  const index = indexOverride
  const tickers = getIndexTickers(index)

  if (forceMock) {
    const mockData = generateMockStocks(tickers)
    stocks.value = mockData
    isLiveData.value = false
    lastUpdated.value = new Date().toLocaleTimeString()
    loading.value = false
    error.value = null
    return
  }

  loading.value = true
  error.value = null
  try {
    const response = await fetch(`/api/stocks?index=${index}`)
    const json = await response.json()
    
    if (json.success && json.data && json.data.length > 0) {
      stocks.value = json.data
      isLiveData.value = true
      lastUpdated.value = new Date(json.timestamp).toLocaleTimeString()
    } else {
      throw new Error(json.error || 'Empty stock data returned')
    }
  } catch (err) {
    console.warn('[MarketLandscape] Server fetch failed, falling back to mock data:', err)
    const mockData = generateMockStocks(tickers)
    stocks.value = mockData
    isLiveData.value = false
    lastUpdated.value = new Date().toLocaleTimeString()
  } finally {
    loading.value = false
    countdown.value = 60
  }
}

const toggleDataMode = () => {
  const nextMode = !isLiveData.value
  fetchStocks(!nextMode, selectedIndex.value)
}

const clearFilters = () => {
  selectedSector.value = null
  searchQuery.value = ''
}

// ── Computed Statistics ────────────────────────────────────────────────────
const sectorCounts = computed(() => {
  const counts: Record<string, number> = {}
  Object.keys(SECTORS_TYPED).forEach(key => { counts[key] = 0 })
  
  stocks.value.forEach(stock => {
    const sector = getSectorForTicker(stock.symbol)
    if (sector && counts[sector] !== undefined) {
      counts[sector]++
    }
  })
  return counts
})

const currentStockDetails = computed(() => {
  if (!selectedStock.value) return null
  return stocks.value.find(s => s.symbol === selectedStock.value.symbol) || selectedStock.value
})

// ── Formatter Helpers ──────────────────────────────────────────────────────
const formatCurrency = (val: number) => {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val)
}

const formatMarketCap = (val: number) => {
  if (val >= 1e12) return `$${(val / 1e12).toFixed(2)}T`
  if (val >= 1e9) return `$${(val / 1e9).toFixed(2)}B`
  return `$${(val / 1e6).toFixed(2)}M`
}

const formatVolume = (val: number) => {
  if (val >= 1e6) return `${(val / 1e6).toFixed(2)}M shares`
  if (val >= 1e3) return `${(val / 1e3).toFixed(1)}K shares`
  return `${val} shares`
}

// ── Three.js Block Geometry Helpers ────────────────────────────────────────
const getBlockTransform = (
  side: string,
  column: string,
  cCenter: number,
  dValue: number,
  wAllocated: number
) => {
  let x = 0, z = 0
  let scaleX = 1, scaleZ = 1
  let rotationY = 0
  
  const gap = 0.03
  
  if (side === 'left') {
    z = cCenter
    scaleZ = wAllocated - gap
    
    if (column === 'inland') {
      x = -48 + 7
      scaleX = 14 - gap
    } else {
      x = -34 + dValue / 2
      scaleX = dValue - gap
    }
    rotationY = 0
  } 
  else if (side === 'right') {
    z = cCenter
    scaleZ = wAllocated - gap
    
    if (column === 'inland') {
      x = 48 - 7
      scaleX = 14 - gap
    } else {
      x = 34 - dValue / 2
      scaleX = dValue - gap
    }
    rotationY = 0
  }
  else if (side === 'north') {
    x = cCenter
    scaleX = wAllocated - gap
    
    if (column === 'inland') {
      z = 48 - 7
      scaleZ = 14 - gap
    } else {
      z = 34 - dValue / 2
      scaleZ = dValue - gap
    }
    rotationY = 0
  }
  else if (side === 'south') {
    x = cCenter
    scaleX = wAllocated - gap
    
    if (column === 'inland') {
      z = -48 + 7
      scaleZ = 14 - gap
    } else {
      z = -34 + dValue / 2
      scaleZ = dValue - gap
    }
    rotationY = 0
  }
  else if (side === 'east') {
    z = cCenter
    scaleZ = wAllocated - gap
    
    if (column === 'inland') {
      x = 48 - 7
      scaleX = 14 - gap
    } else {
      x = 34 - dValue / 2
      scaleX = dValue - gap
    }
    rotationY = 0
  }
  else if (side === 'west') {
    z = cCenter
    scaleZ = wAllocated - gap
    
    if (column === 'inland') {
      x = -48 + 7
      scaleX = 14 - gap
    } else {
      x = -34 + dValue / 2
      scaleX = dValue - gap
    }
    rotationY = 0
  }
  
  return { x, z, scaleX, scaleZ, rotationY }
}

const createBlockTexture = (text: string, baseColorHex: string) => {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  
  ctx.fillStyle = baseColorHex
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  
  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 64px "Outfit", "Inter", "Segoe UI", sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  
  ctx.shadowColor = 'rgba(0, 0, 0, 0.4)'
  ctx.shadowBlur = 6
  ctx.shadowOffsetX = 0
  ctx.shadowOffsetY = 2
  
  ctx.fillText(text, canvas.width / 2, canvas.height / 2)
  
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

const setMeshEmissiveIntensity = (mesh: THREE.Mesh, val: number) => {
  if (Array.isArray(mesh.material)) {
    mesh.material.forEach(m => { (m as THREE.MeshStandardMaterial).emissiveIntensity = val })
  } else if (mesh.material) {
    ;(mesh.material as THREE.MeshStandardMaterial).emissiveIntensity = val
  }
}

const getMeshEmissiveIntensity = (mesh: THREE.Mesh) => {
  if (Array.isArray(mesh.material)) {
    return (mesh.material[0] as THREE.MeshStandardMaterial).emissiveIntensity
  }
  return mesh.material ? (mesh.material as THREE.MeshStandardMaterial).emissiveIntensity : 0
}

const setMeshOpacity = (mesh: THREE.Mesh, opacity: number) => {
  if (Array.isArray(mesh.material)) {
    mesh.material.forEach(m => {
      m.transparent = opacity < 1.0
      m.opacity = opacity
    })
  } else if (mesh.material) {
    mesh.material.transparent = opacity < 1.0
    mesh.material.opacity = opacity
  }
}

// ── Three.js Initialize and Loops ──────────────────────────────────────────
const updateSectorLabels = () => {
  if (!camera || !containerRef.value) return
  const w = containerRef.value.clientWidth
  const h = containerRef.value.clientHeight
  const keys = Object.keys(SECTORS_TYPED)
  
  const labelsData = keys.map((key, idx) => {
    let lx = 0, lz = 0
    const ly = 0.5
    
    if (layoutShape.value === '2-sided') {
      if (idx < 5) {
        const zPct = (idx + 0.5) / 5
        lz = -44 + zPct * 88
        lx = -11.5
      } else {
        const zPct = (idx - 5 + 0.5) / 6
        lz = -44 + zPct * 88
        lx = 11.5
      }
    } else {
      if (idx < 3) {
        const xPct = (idx + 0.5) / 3
        lx = -44 + xPct * 88
        lz = 16.5
      } else if (idx < 6) {
        const zPct = (idx - 3 + 0.5) / 3
        lz = -44 + zPct * 88
        lx = 16.5
      } else if (idx < 9) {
        const xPct = (idx - 6 + 0.5) / 3
        lx = 44 - xPct * 88
        lz = -16.5
      } else {
        const zPct = (idx - 9 + 0.5) / 2
        lz = 44 - zPct * 88
        lx = -16.5
      }
    }
    
    const tempV = new THREE.Vector3(lx, ly, lz)
    tempV.project(camera)
    
    const isBehind = tempV.z > 1.0
    
    const xScreen = (tempV.x * 0.5 + 0.5) * w
    const yScreen = (-tempV.y * 0.5 + 0.5) * h
    
    return {
      id: key,
      name: SECTORS_TYPED[key].label,
      color: `hsl(${SECTORS_TYPED[key].hue}, 85%, 32%)`,
      x: xScreen,
      y: yScreen,
      visible: !isBehind,
    }
  })
  
  sectorLabels.value = labelsData
}

const buildBlocks = () => {
  if (!scene || !blocksGroup || !stocks.value || stocks.value.length === 0) return

  // Clean old blocks
  while (blocksGroup.children.length > 0) {
    const child = blocksGroup.children[0] as THREE.Mesh
    child.geometry.dispose()
    if (Array.isArray(child.material)) {
      child.material.forEach(mat => mat.dispose())
    } else {
      child.material.dispose()
    }
    if (child.userData.topTexture) {
      child.userData.topTexture.dispose()
    }
    blocksGroup.remove(child)
  }
  meshesMap.clear()

  // Clean old shades
  if (shadesGroup) {
    while (shadesGroup.children.length > 0) {
      const child = shadesGroup.children[0] as THREE.Mesh
      child.geometry.dispose()
      if (Array.isArray(child.material)) {
        child.material.forEach(mat => mat.dispose())
      } else {
        child.material.dispose()
      }
      shadesGroup.remove(child)
    }
  }

  const sectorKeys = Object.keys(SECTORS_TYPED)
  const stocksBySector: Record<string, any[]> = {}
  sectorKeys.forEach(k => { stocksBySector[k] = [] })
  
  stocks.value.forEach(stock => {
    const sector = getSectorForTicker(stock.symbol)
    if (sector && stocksBySector[sector]) {
      stocksBySector[sector].push(stock)
    }
  })

  const sectorPlacements: Record<string, any> = {}
  if (layoutShape.value === '2-sided') {
    sectorKeys.forEach((key, idx) => {
      if (idx < 5) {
        const L_c = 88 / 5
        sectorPlacements[key] = {
          side: 'left',
          cStart: -44 + idx * L_c,
          cEnd: -44 + (idx + 1) * L_c,
          L_c: L_c
        }
      } else {
        const L_c = 88 / 6
        const localIdx = idx - 5
        sectorPlacements[key] = {
          side: 'right',
          cStart: -44 + localIdx * L_c,
          cEnd: -44 + (localIdx + 1) * L_c,
          L_c: L_c
        }
      }
    })
  } else {
    sectorKeys.forEach((key, idx) => {
      if (idx < 3) {
        const L_c = 88 / 3
        sectorPlacements[key] = {
          side: 'north',
          cStart: -44 + idx * L_c,
          cEnd: -44 + (idx + 1) * L_c,
          L_c: L_c
        }
      } else if (idx < 6) {
        const L_c = 88 / 3
        const localIdx = idx - 3
        sectorPlacements[key] = {
          side: 'east',
          cStart: -44 + localIdx * L_c,
          cEnd: -44 + (localIdx + 1) * L_c,
          L_c: L_c
        }
      } else if (idx < 9) {
        const L_c = 88 / 3
        const localIdx = idx - 6
        sectorPlacements[key] = {
          side: 'south',
          cStart: 44 - localIdx * L_c,
          cEnd: 44 - (localIdx + 1) * L_c,
          L_c: L_c
        }
      } else {
        const L_c = 88 / 2
        const localIdx = idx - 9
        sectorPlacements[key] = {
          side: 'west',
          cStart: 44 - localIdx * L_c,
          cEnd: 44 - (localIdx + 1) * L_c,
          L_c: L_c
        }
      }
    })
  }

  sectorKeys.forEach((sectorKey) => {
    const sectorStocks = stocksBySector[sectorKey]
    if (!sectorStocks || sectorStocks.length === 0) return

    const placement = sectorPlacements[sectorKey]
    const sectorColorConfig = SECTORS_TYPED[sectorKey]
    const sortedStocks = [...sectorStocks].sort((a, b) => b.marketCap - a.marketCap)
    const totalInSector = sortedStocks.length

    let waterfrontStocks: any[] = []
    let inlandStocks: any[] = []
    
    if (totalInSector === 1) {
      waterfrontStocks = [sortedStocks[0]]
    } else {
      const numWaterfront = Math.ceil(totalInSector / 2)
      waterfrontStocks = sortedStocks.slice(0, numWaterfront)
      inlandStocks = sortedStocks.slice(numWaterfront)
    }

    const layoutColumn = (colStocks: any[], columnType: string) => {
      const K = colStocks.length
      if (K === 0) return

      const sizeFactors = colStocks.map(stock => {
        let footprintVal = stock.marketCap
        if (areaMetric.value === 'volume') footprintVal = stock.volume
        if (areaMetric.value === 'price') footprintVal = stock.price

        if (areaMetric.value === 'marketCap') {
          return Math.max(0.7, Math.min(3.2, 0.5 + Math.log10(footprintVal / 1e9) * 0.8))
        } else if (areaMetric.value === 'volume') {
          return Math.max(0.7, Math.min(3.2, 0.4 + Math.log10(footprintVal / 1e5) * 0.7))
        } else {
          return Math.max(0.7, Math.min(3.2, 0.4 + Math.log10(footprintVal) * 0.7))
        }
      })

      const sumSizeFactors = sizeFactors.reduce((a, b) => a + b, 0)

      let accumulatedWidth = 0
      colStocks.forEach((stock, colIdx) => {
        const sizeFactor = sizeFactors[colIdx]
        const wAllocated = (sizeFactor / sumSizeFactors) * Math.abs(placement.cEnd - placement.cStart)
        const cCenter = Math.min(placement.cStart, placement.cEnd) + accumulatedWidth + wAllocated / 2
        accumulatedWidth += wAllocated

        let dValue = 14.0
        if (columnType === 'waterfront') {
          dValue = Math.max(3.0, Math.min(14.0, sizeFactor * 4.2))
        }

        const transform = getBlockTransform(placement.side, columnType, cCenter, dValue, wAllocated)

        let heightVal = stock.changePercent
        let boxHeight = 2.5

        if (heightMetric.value === 'performance') {
          boxHeight = Math.max(0.3, 2.5 + heightVal * 0.7)
        } else if (heightMetric.value === 'marketCap') {
          boxHeight = Math.max(0.5, Math.log10(stock.marketCap / 1e9) * 2.2)
        } else if (heightMetric.value === 'price') {
          boxHeight = Math.max(0.5, Math.log10(stock.price) * 2.2)
        } else {
          boxHeight = Math.max(0.5, Math.log10(stock.volume / 1e5) * 2.0)
        }

        const matColor = new THREE.Color()
        const emissiveColor = new THREE.Color()
        let emissiveInt = 0.25

        if (colorMetric.value === 'performance') {
          const change = stock.changePercent
          if (change > 0) {
            const t = Math.min(1.0, change / 3.0) 
            matColor.set('#cbd5e1').lerp(new THREE.Color('#10b981'), t)
            emissiveColor.set('#10b981').multiplyScalar(t)
            emissiveInt = t * 0.4
          } else if (change < 0) {
            const t = Math.min(1.0, -change / 3.0) 
            matColor.set('#cbd5e1').lerp(new THREE.Color('#ef4444'), t)
            emissiveColor.set('#ef4444').multiplyScalar(t)
            emissiveInt = t * 0.4
          } else {
            matColor.set('#cbd5e1')
            emissiveColor.set('#000000')
            emissiveInt = 0.0
          }
        } else {
          const sectorHue = sectorColorConfig.hue
          const performanceOffset = Math.max(-15, Math.min(15, stock.changePercent * 3))
          const lightness = Math.max(30, Math.min(75, 52 + performanceOffset))
          
          matColor.setHSL(sectorHue / 360, 0.85, lightness / 100)
          emissiveColor.setHSL(sectorHue / 360, 0.9, 0.5)
          emissiveInt = 0.28
        }

        const geometry = new THREE.BoxGeometry(transform.scaleX, boxHeight, transform.scaleZ)
        geometry.translate(0, boxHeight / 2, 0)

        const sideMaterial = new THREE.MeshStandardMaterial({
          color: matColor,
          roughness: 0.15,
          metalness: 0.85,
          emissive: emissiveColor,
          emissiveIntensity: emissiveInt,
          flatShading: true
        })

        const topTexture = createBlockTexture(stock.symbol, '#' + matColor.getHexString())
        const topMaterial = new THREE.MeshStandardMaterial({
          color: '#ffffff',
          map: topTexture || undefined,
          roughness: 0.15,
          metalness: 0.85,
          emissive: emissiveColor,
          emissiveIntensity: emissiveInt,
          flatShading: true
        })

        const materials = [
          sideMaterial, // +X
          sideMaterial, // -X
          topMaterial,  // +Y (Top)
          sideMaterial, // -Y
          sideMaterial, // +Z
          sideMaterial  // -Z
        ]

        const box = new THREE.Mesh(geometry, materials)
        box.position.set(transform.x, -0.2, transform.z)
        box.rotation.y = transform.rotationY
        
        box.castShadow = true
        box.receiveShadow = true
        
        box.userData = {
          stock: stock,
          originalColor: matColor.clone(),
          originalEmissive: emissiveColor.clone(),
          originalEmissiveIntensity: emissiveInt,
          sector: sectorKey,
          topTexture: topTexture
        }

        if (selectedStock.value && selectedStock.value.symbol === stock.symbol) {
          setMeshEmissiveIntensity(box, 1.8)
          box.scale.set(1.05, 1.05, 1.05)
          
          const outline = hoverOutline
          if (outline) {
            outline.position.copy(box.position)
            outline.scale.copy(box.scale).multiplyScalar(1.01)
            outline.scale.y = box.scale.y
            outline.rotation.copy(box.rotation)
            ;(outline.material as THREE.MeshBasicMaterial).opacity = 0.8
            ;(outline.material as THREE.MeshBasicMaterial).color.set('#4f46e5')
          }
        }

        let isSearchMatch = false
        if (searchQuery.value) {
          const query = searchQuery.value.toLowerCase()
          isSearchMatch = stock.symbol.toLowerCase().includes(query) || stock.name.toLowerCase().includes(query)
        }
        
        if (isSearchMatch) {
          const currentInt = getMeshEmissiveIntensity(box)
          setMeshEmissiveIntensity(box, Math.min(1.8, currentInt + 0.8))
          box.scale.set(1.02, 1.02, 1.02)
        }

        let opacityVal = 1.0
        if (selectedSector.value && selectedSector.value !== sectorKey) {
          opacityVal = 0.45
        }
        
        if (opacityVal < 1.0) {
          setMeshOpacity(box, opacityVal)
          box.castShadow = false
        }

        blocksGroup.add(box)
        meshesMap.set(stock.symbol, box)
      })
    }

    layoutColumn(inlandStocks, 'inland')
    layoutColumn(waterfrontStocks, 'waterfront')
  })

  // Generate Shades
  if (shadesGroup) {
    sectorKeys.forEach((sectorKey) => {
      const placement = sectorPlacements[sectorKey]
      if (!placement) return
      
      const sectorColorConfig = SECTORS_TYPED[sectorKey]
      if (!sectorColorConfig) return
      
      const sectorHue = sectorColorConfig.hue
      
      let opacity = 0.24
      if (selectedSector.value && selectedSector.value !== sectorKey) {
        opacity = 0.05
      }
      
      let W = 1, H = 1
      let centerX = 0, centerZ = 0
      
      const { side, cStart, cEnd } = placement
      
      if (layoutShape.value === '2-sided') {
        if (side === 'left') {
          W = 43
          H = Math.abs(cEnd - cStart)
          centerX = -26.5
          centerZ = (cStart + cEnd) / 2
        } else {
          W = 43
          H = Math.abs(cEnd - cStart)
          centerX = 26.5
          centerZ = (cStart + cEnd) / 2
        }
      } else {
        if (side === 'north') {
          W = Math.abs(cEnd - cStart)
          H = 38
          centerX = (cStart + cEnd) / 2
          centerZ = 29
        } else if (side === 'south') {
          W = Math.abs(cEnd - cStart)
          H = 38
          centerX = (cStart + cEnd) / 2
          centerZ = -29
        } else if (side === 'east') {
          W = 38
          H = Math.abs(cEnd - cStart)
          centerX = 29
          centerZ = (cStart + cEnd) / 2
        } else if (side === 'west') {
          W = 38
          H = Math.abs(cEnd - cStart)
          centerX = -29
          centerZ = (cStart + cEnd) / 2
        }
      }
      
      const shadeGeo = new THREE.PlaneGeometry(W, H)
      shadeGeo.rotateX(-Math.PI / 2)
      
      const shadeMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color().setHSL(sectorHue / 360, 0.85, 0.52),
        transparent: true,
        opacity: opacity,
        side: THREE.DoubleSide
      })
      
      const shadeMesh = new THREE.Mesh(shadeGeo, shadeMat)
      shadeMesh.position.set(centerX, -0.19, centerZ)
      shadesGroup.add(shadeMesh)
    })
  }
}

// ── Watch Configurations ───────────────────────────────────────────────────
watch(selectedIndex, (newVal) => {
  fetchStocks(isLiveData.value === false, newVal)
  selectedStock.value = null
})

watch([stocks, heightMetric, areaMetric, colorMetric, selectedSector, searchQuery, layoutShape], () => {
  buildBlocks()
})

// Camera fly-to when selected stock changes
watch(selectedStock, (newVal) => {
  if (!camera || !controls || !newVal) return
  
  const targetMesh = meshesMap.get(newVal.symbol)
  if (!targetMesh) return
  
  const startTarget = controls.target.clone()
  const endTarget = targetMesh.position.clone()
  endTarget.y += 1.0 
  
  const startCamPos = camera.position.clone()
  const offsetDir = new THREE.Vector3(0, 0, 1)
  
  if (layoutShape.value === '2-sided') {
    offsetDir.set(targetMesh.position.x > 0 ? 12 : -12, 10, 8)
  } else {
    offsetDir.copy(targetMesh.position).normalize().multiplyScalar(15)
    offsetDir.y = 10
  }
  
  const endCamPos = targetMesh.position.clone().add(offsetDir)
  
  let animProgress = 0
  const duration = 40 
  
  const flyCam = () => {
    animProgress++
    const t = animProgress / duration
    const ease = 1 - Math.pow(1 - t, 3)
    
    const currentTarget = new THREE.Vector3().lerpVectors(startTarget, endTarget, ease)
    controls.target.copy(currentTarget)
    
    const currentCamPos = new THREE.Vector3().lerpVectors(startCamPos, endCamPos, ease)
    camera.position.copy(currentCamPos)
    
    if (animProgress < duration) {
      requestAnimationFrame(flyCam)
    }
  }
  
  flyCam()
})

// ── Lifecycle Hooks ────────────────────────────────────────────────────────
onMounted(async () => {
  // Initialize stock data
  await fetchStocks(true) // starts with mock data for instant load

  // Setup auto-refresh countdown
  countdownInterval = setInterval(() => {
    if (countdown.value <= 1) {
      fetchStocks(isLiveData.value === false, selectedIndex.value)
      countdown.value = 60
    } else {
      countdown.value--
    }
  }, 1000)

  // Initialize Three.js viewport
  if (!containerRef.value) return
  const width = containerRef.value.clientWidth
  const height = containerRef.value.clientHeight

  scene = new THREE.Scene()
  scene.background = new THREE.Color('#0f172a') // Sleek dark slate color for premium dark mode
  scene.fog = new THREE.Fog('#0f172a', 150, 450)

  camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 1000)
  if (layoutShape.value === '2-sided') {
    camera.position.set(45, 55, 65)
  } else {
    camera.position.set(0, 60, 75)
  }

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setSize(width, height)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.0

  containerRef.value.appendChild(renderer.domElement)

  controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.dampingFactor = 0.05
  controls.maxPolarAngle = Math.PI / 2 - 0.05
  controls.minDistance = 15
  controls.maxDistance = 180
  controls.target.set(0, 0, 0)

  // Lighting
  const ambientLight = new THREE.AmbientLight('#ffffff', 0.35)
  scene.add(ambientLight)

  const dirLight = new THREE.DirectionalLight('#ffffff', 0.75)
  dirLight.position.set(30, 80, 40)
  dirLight.castShadow = true
  dirLight.shadow.mapSize.width = 2048
  dirLight.shadow.mapSize.height = 2048
  dirLight.shadow.camera.near = 0.5
  dirLight.shadow.camera.far = 200
  const d = 50
  dirLight.shadow.camera.left = -d
  dirLight.shadow.camera.right = d
  dirLight.shadow.camera.top = d
  dirLight.shadow.camera.bottom = -d
  dirLight.shadow.bias = -0.0005
  scene.add(dirLight)

  // Ground plane
  const terrainMat = new THREE.MeshStandardMaterial({
    color: '#1e293b', // darker base for high contrast
    roughness: 0.85,
    metalness: 0.15,
    flatShading: true
  })

  const terrainGeo = new THREE.PlaneGeometry(1000, 1000)
  terrainGeo.rotateX(-Math.PI / 2)
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat)
  terrainMesh.position.y = -0.2
  terrainMesh.receiveShadow = true
  scene.add(terrainMesh)

  // Dividers
  const lineVertices: number[] = []
  if (layoutShape.value === '2-sided') {
    lineVertices.push(-48, -0.18, -48,  -10, -0.18, -48)
    lineVertices.push(-48, -0.18,  48,  -10, -0.18,  48)
    lineVertices.push(-48, -0.18, -48,  -48, -0.18,  48)
    lineVertices.push(-10, -0.18, -48,  -10, -0.18,  48)
    for (let j = 1; j < 5; j++) {
      const zVal = -44 + j * (88 / 5)
      lineVertices.push(-48, -0.18, zVal,  -10, -0.18, zVal)
    }
    lineVertices.push(10, -0.18, -48,  48, -0.18, -48)
    lineVertices.push(10, -0.18,  48,  48, -0.18,  48)
    lineVertices.push(10, -0.18, -48,  10, -0.18,  48)
    lineVertices.push(48, -0.18, -48,  48, -0.18,  48)
    for (let k = 1; k < 6; k++) {
      const zVal = -44 + k * (88 / 6)
      lineVertices.push(10, -0.18, zVal,  48, -0.18, zVal)
    }
  } else {
    lineVertices.push(-48, -0.18, -48,   48, -0.18, -48)
    lineVertices.push( 48, -0.18, -48,   48, -0.18,  48)
    lineVertices.push( 48, -0.18,  48,  -48, -0.18,  48)
    lineVertices.push(-48, -0.18,  48,  -48, -0.18, -48)
    lineVertices.push(-15, -0.18, -15,   15, -0.18, -15)
    lineVertices.push( 15, -0.18, -15,   15, -0.18,  15)
    lineVertices.push( 15, -0.18,  15,  -15, -0.18,  15)
    lineVertices.push(-15, -0.18,  15,  -15, -0.18, -15)
    lineVertices.push(-48, -0.18, -48,  -15, -0.18, -15)
    lineVertices.push( 48, -0.18, -48,   15, -0.18, -15)
    lineVertices.push( 48, -0.18,  48,   15, -0.18,  15)
    lineVertices.push(-48, -0.18,  48,  -15, -0.18,  15)
    for (let j = 1; j < 3; j++) {
      const xVal = -44 + j * (88 / 3)
      lineVertices.push(xVal, -0.18, 15,  xVal, -0.18, 48)
    }
    for (let j = 1; j < 3; j++) {
      const zVal = -44 + j * (88 / 3)
      lineVertices.push(15, -0.18, zVal,  48, -0.18, zVal)
    }
    for (let j = 1; j < 3; j++) {
      const xVal = 44 - j * (88 / 3)
      lineVertices.push(xVal, -0.18, -15,  xVal, -0.18, -48)
    }
    for (let j = 1; j < 2; j++) {
      const zVal = 44 - j * (88 / 2)
      lineVertices.push(-15, -0.18, zVal,  -48, -0.18, zVal)
    }
  }

  const linesGeo = new THREE.BufferGeometry()
  linesGeo.setAttribute('position', new THREE.Float32BufferAttribute(lineVertices, 3))
  const linesMat = new THREE.LineBasicMaterial({
    color: '#0f172a',
    linewidth: 2.0
  })
  sectorLinesMesh = new THREE.LineSegments(linesGeo, linesMat)
  scene.add(sectorLinesMesh)

  // Setup blocks and shades group
  blocksGroup = new THREE.Group()
  scene.add(blocksGroup)

  shadesGroup = new THREE.Group()
  scene.add(shadesGroup)

  // Outline
  const outlineGeo = new THREE.BoxGeometry(1.02, 1.02, 1.02)
  const outlineMat = new THREE.MeshBasicMaterial({
    color: '#00ffcc', // Match portal neon teal color
    wireframe: true,
    transparent: true,
    opacity: 0.0
  })
  hoverOutline = new THREE.Mesh(outlineGeo, outlineMat)
  scene.add(hoverOutline)

  // Raycasting
  const raycaster = new THREE.Raycaster()
  const mouse = new THREE.Vector2()
  let hoveredMesh: THREE.Mesh | null = null

  const handleMouseMove = (event: MouseEvent) => {
    if (!renderer || !containerRef.value) return
    const rect = renderer.domElement.getBoundingClientRect()
    mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
    mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1
    
    if (tooltipRef.value) {
      tooltipRef.value.style.left = `${event.clientX}px`
      tooltipRef.value.style.top = `${event.clientY}px`
    }
  }

  const handleMouseClick = () => {
    if (hoveredMesh) {
      selectedStock.value = hoveredMesh.userData.stock
    }
  }

  renderer.domElement.addEventListener('mousemove', handleMouseMove)
  renderer.domElement.addEventListener('click', handleMouseClick)

  // Animation loop
  const animate = () => {
    animationFrameId = requestAnimationFrame(animate)
    
    raycaster.setFromCamera(mouse, camera)
    
    if (blocksGroup && blocksGroup.children.length > 0) {
      const intersects = raycaster.intersectObjects(blocksGroup.children)
      
      if (intersects.length > 0) {
        const intersected = intersects[0].object as THREE.Mesh
        
        if (hoveredMesh !== intersected) {
          if (hoveredMesh) {
            setMeshEmissiveIntensity(hoveredMesh, hoveredMesh.userData.originalEmissiveIntensity)
            hoveredMesh.scale.set(1, 1, 1)
          }
          
          hoveredMesh = intersected
          hoveredStock.value = intersected.userData.stock
          
          intersected.userData.originalEmissiveIntensity = getMeshEmissiveIntensity(intersected)
          setMeshEmissiveIntensity(intersected, Math.min(2.0, intersected.userData.originalEmissiveIntensity + 0.6))
          intersected.scale.set(1.03, 1.03, 1.03)
          
          hoverOutline.position.copy(intersected.position)
          hoverOutline.scale.copy(intersected.scale).multiplyScalar(1.01)
          hoverOutline.scale.y = intersected.scale.y
          hoverOutline.rotation.copy(intersected.rotation)
          ;(hoverOutline.material as THREE.MeshBasicMaterial).opacity = 0.65
          
          if (tooltipRef.value) {
            tooltipRef.value.style.display = 'flex'
          }
        }
      } else {
        if (hoveredMesh) {
          setMeshEmissiveIntensity(hoveredMesh, hoveredMesh.userData.originalEmissiveIntensity)
          hoveredMesh.scale.set(1, 1, 1)
          hoveredMesh = null
          hoveredStock.value = null
          
          ;(hoverOutline.material as THREE.MeshBasicMaterial).opacity = 0
          if (tooltipRef.value) {
            tooltipRef.value.style.display = 'none'
          }
        }
      }
    }

    updateSectorLabels()
    controls.update()
    renderer.render(scene, camera)
  }

  animate()

  buildBlocks()

  const handleResize = () => {
    if (!containerRef.value || !camera || !renderer) return
    const w = containerRef.value.clientWidth
    const h = containerRef.value.clientHeight
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    renderer.setSize(w, h)
  }

  window.addEventListener('resize', handleResize)

  // Save for teardown
  onUnmounted(() => {
    window.removeEventListener('resize', handleResize)
    clearInterval(countdownInterval)
    cancelAnimationFrame(animationFrameId)
    
    if (renderer && renderer.domElement && containerRef.value) {
      renderer.domElement.removeEventListener('mousemove', handleMouseMove)
      renderer.domElement.removeEventListener('click', handleMouseClick)
      containerRef.value.innerHTML = ''
    }

    if (scene) {
      scene.remove(sectorLinesMesh)
      scene.remove(hoverOutline)
      scene.remove(blocksGroup)
      scene.remove(shadesGroup)
    }

    linesGeo.dispose()
    linesMat.dispose()
    terrainMat.dispose()
    outlineGeo.dispose()
    outlineMat.dispose()
    if (renderer) renderer.dispose()
  })
})
</script>

<template>
  <div class="app-wrapper">
    <header class="app-header">
      <div class="brand">
        <div class="logo-icon">
          <i class="pi pi-map icon-styled"></i>
        </div>
        <div>
          <h1>Market Coastline 3D</h1>
          <span class="subtitle">Financial Landscape Visualizer</span>
        </div>
      </div>
      
      <div class="status-indicator">
        <div v-if="!isLiveData" class="fallback-warning">
          <i class="pi pi-info-circle warning-icon"></i>
          API Offline (Showing Fallback Data)
        </div>

        <div class="status-mode">
          <span :class="['status-dot', isLiveData ? 'live' : 'mock']"></span>
          <span class="status-text">{{ isLiveData ? 'Live Connection' : 'Demo Mode' }}</span>
        </div>
        
        <div class="updated-time">
          Updated: <span class="highlight">{{ lastUpdated || 'Loading...' }}</span>
        </div>
        
        <div class="refresh-countdown">
          Next refresh: <span class="highlight-primary">{{ countdown }}s</span>
        </div>
        
        <button 
          class="btn btn-secondary sync-btn" 
          @click="() => fetchStocks(isLiveData === false)" 
          :disabled="loading"
        >
          <i :class="['pi pi-sync', loading ? 'spinner' : '']"></i>
          <span>Sync</span>
        </button>
      </div>
    </header>

    <div class="main-layout">
      <!-- Sidebar Controls -->
      <aside class="sidebar">
        <div>
          <h2 class="section-title">
            <i class="pi pi-sliders-h section-icon"></i> Configure View
          </h2>
          <div class="controls-list">
            <div class="control-group">
              <label class="control-label">Market Index</label>
              <select class="custom-select" v-model="selectedIndex">
                <option value="s&p">S&P 500 Select</option>
                <option value="dow">Dow Jones 30</option>
                <option value="nasdaq">Nasdaq 100 (Top)</option>
                <option value="ftse">FTSE 100 (Top)</option>
              </select>
            </div>

            <div class="control-group">
              <label class="control-label">Layout Shape</label>
              <select class="custom-select" v-model="layoutShape">
                <option value="2-sided">2-Sided Channel</option>
                <option value="4-sided">4-Sided Harbor</option>
              </select>
            </div>
            
            <div class="control-group">
              <label class="control-label">Height (3D Amplitude)</label>
              <select class="custom-select" v-model="heightMetric">
                <option value="performance">Daily Gain/Loss (%)</option>
                <option value="marketCap">Market Capitalization</option>
                <option value="price">Share Price ($)</option>
                <option value="volume">Trading Volume</option>
              </select>
            </div>

            <div class="control-group">
              <label class="control-label">Footprint Area (Base Scale)</label>
              <select class="custom-select" v-model="areaMetric">
                <option value="marketCap">Market Capitalization</option>
                <option value="volume">Trading Volume</option>
                <option value="price">Share Price ($)</option>
              </select>
            </div>

            <div class="control-group">
              <label class="control-label">Color Coding Mode</label>
              <select class="custom-select" v-model="colorMetric">
                <option value="performance">Gain / Loss Heatmap</option>
                <option value="sector">Sector Color Identity</option>
              </select>
            </div>
          </div>
        </div>

        <div class="control-group search-section">
          <h2 class="section-title">Locate Asset</h2>
          <div class="search-container">
            <i class="pi pi-search search-icon"></i>
            <input 
              type="text" 
              placeholder="Search ticker or name..." 
              class="search-input"
              v-model="searchQuery"
            />
            <button v-if="searchQuery" @click="() => searchQuery = ''" class="clear-search-btn">
              <i class="pi pi-times"></i>
            </button>
          </div>
        </div>

        <div class="sectors-section">
          <div class="sectors-header">
            <h2 class="section-title">
              <i class="pi pi-clone section-icon"></i> Sectors
            </h2>
            <button 
              v-if="selectedSector || searchQuery" 
              @click="clearFilters"
              class="clear-all-filters-btn"
            >
              Clear All
            </button>
          </div>
          
          <div class="sector-list-container">
            <div 
              v-for="key in Object.keys(SECTORS_TYPED)" 
              :key="key" 
              :class="['sector-row', selectedSector === key ? 'active' : '']"
              @click="selectedSector = (selectedSector === key ? null : key)"
            >
              <div class="sector-row-left">
                <span 
                  class="sector-dot" 
                  :style="{ backgroundColor: `hsl(${SECTORS_TYPED[key].hue}, 85%, 55%)` }"
                />
                <span>{{ SECTORS_TYPED[key].label }}</span>
              </div>
              <span class="sector-count">{{ sectorCounts[key] || 0 }}</span>
            </div>
          </div>
        </div>

        <div class="data-mode-toggle-section">
          <button class="btn btn-secondary data-mode-btn" @click="toggleDataMode">
            <i class="pi pi-wifi"></i>
            <span>{{ isLiveData ? 'Use Offline Mock Data' : 'Use Live Yahoo Data' }}</span>
          </button>
        </div>
      </aside>

      <!-- WebGL Canvas Area -->
      <main class="canvas-wrapper">
        <div ref="containerRef" class="canvas-viewport" />

        <!-- Sector Labels Projected to 2D Screen Space -->
        <div
          v-for="label in sectorLabels"
          :key="label.id"
          v-show="label.visible"
          :style="{
            position: 'absolute',
            left: `${label.x}px`,
            top: `${label.y}px`,
            transform: 'translate(-50%, -50%)',
            pointerEvents: 'none',
            zIndex: 4,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center'
          }"
        >
          <div
            :style="{
              fontFamily: `'Outfit', sans-serif`,
              fontSize: '11px',
              fontWeight: 700,
              color: label.color,
              background: 'rgba(15, 23, 42, 0.95)',
              border: `1px solid ${label.color}80`,
              backdropFilter: 'blur(4px)',
              padding: '4px 10px',
              borderRadius: '12px',
              whiteSpace: 'nowrap',
              letterSpacing: '0.5px',
              boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
              opacity: selectedSector && selectedSector !== label.id ? 0.35 : 1.0,
              transition: 'opacity 0.2s ease'
            }"
          >
            {{ label.name }}
          </div>
          <div
            :style="{
              width: '1px',
              height: '8px',
              background: `linear-gradient(to bottom, ${label.color}, transparent)`,
              opacity: selectedSector && selectedSector !== label.id ? 0.2 : 0.6
            }"
          />
        </div>

        <!-- 3D Navigation Instructions HUD -->
        <div class="instructions-overlay">
          <div class="instruction-tag">
            <i class="pi pi-compass"></i>
            <span>Drag: Rotate view</span>
          </div>
          <div class="instruction-tag">
            <span class="mini-bullet"></span>
            <span>Scroll: Zoom</span>
          </div>
          <div class="instruction-tag">
            <span class="mini-bullet"></span>
            <span>Click Box: Inspect details</span>
          </div>
        </div>

        <!-- Floating Tooltip -->
        <div ref="tooltipRef" class="hover-tooltip">
          <div v-if="hoveredStock">
            <div class="tooltip-header">
              <span class="tooltip-symbol">{{ hoveredStock.symbol }}</span>
              <span :class="['tooltip-change', hoveredStock.changePercent >= 0 ? 'up' : 'down']">
                {{ hoveredStock.changePercent >= 0 ? '+' : '' }}{{ hoveredStock.changePercent.toFixed(2) }}%
              </span>
            </div>
            <div class="tooltip-name">{{ hoveredStock.name }}</div>
            <div class="tooltip-price">{{ formatCurrency(hoveredStock.price) }}</div>
            <div class="tooltip-cap">Cap: {{ formatMarketCap(hoveredStock.marketCap) }}</div>
          </div>
        </div>

        <!-- Loading HUD Overlay -->
        <div v-if="loading && stocks.length === 0" class="hud-overlay">
          <div class="spinner-spinner"></div>
          <div>
            <h3 class="hud-title">Surveying Landscape</h3>
            <p class="hud-desc">Acquiring market statistics and building coastal topography...</p>
          </div>
        </div>

        <!-- Failure HUD Overlay -->
        <div v-if="!loading && stocks.length === 0" class="hud-overlay">
          <i class="pi pi-database alert-icon"></i>
          <div>
            <h3 class="hud-title error-title">Survey Failed</h3>
            <p class="hud-desc">Could not connect to the backend server or acquire Yahoo Finance metrics.</p>
          </div>
          <button class="btn btn-primary" @click="() => fetchStocks()">Try Reconnecting</button>
        </div>

        <!-- Stock Details HUD Panel -->
        <div v-if="currentStockDetails" class="details-panel">
          <div class="details-header">
            <div>
              <span class="stock-symbol-badge">{{ currentStockDetails.symbol }}</span>
              <div class="stock-title">{{ currentStockDetails.name }}</div>
            </div>
            <button @click="selectedStock = null" class="close-details-btn">
              <i class="pi pi-times"></i>
            </button>
          </div>

          <div>
            <span 
              class="sector-tag"
              :style="{
                backgroundColor: `hsl(${SECTORS_TYPED[getSectorForTicker(currentStockDetails.symbol)]?.hue || 195}, 85%, 55%, 0.15)`,
                color: `hsl(${SECTORS_TYPED[getSectorForTicker(currentStockDetails.symbol)]?.hue || 195}, 85%, 55%)`,
                border: `1px solid hsl(${SECTORS_TYPED[getSectorForTicker(currentStockDetails.symbol)]?.hue || 195}, 85%, 55%, 0.3)`
              }"
            >
              {{ getSectorForTicker(currentStockDetails.symbol) || 'Market' }}
            </span>
            
            <div class="price-container">
              <span class="price-val">{{ formatCurrency(currentStockDetails.price) }}</span>
              <span :class="['change-badge', currentStockDetails.changePercent >= 0 ? 'up' : 'down']">
                <i class="pi pi-chart-line"></i>
                {{ currentStockDetails.changePercent >= 0 ? '+' : '' }}{{ currentStockDetails.changePercent.toFixed(2) }}%
              </span>
            </div>
          </div>

          <div class="details-grid">
            <div class="detail-item">
              <span class="detail-label">Market Capitalization</span>
              <span class="detail-value">{{ formatMarketCap(currentStockDetails.marketCap) }}</span>
            </div>
            
            <div class="detail-item">
              <span class="detail-label">Daily Net Change</span>
              <span :class="['detail-value', currentStockDetails.change >= 0 ? 'up-text' : 'down-text']">
                {{ currentStockDetails.change >= 0 ? '+' : '' }}{{ currentStockDetails.change.toFixed(2) }}
              </span>
            </div>

            <div class="detail-item">
              <span class="detail-label">Daily Range</span>
              <span class="detail-value text-small">
                {{ formatCurrency(currentStockDetails.low) }} - {{ formatCurrency(currentStockDetails.high) }}
              </span>
            </div>

            <div class="detail-item">
              <span class="detail-label">Trading Volume</span>
              <span class="detail-value text-small">
                {{ formatVolume(currentStockDetails.volume) }}
              </span>
            </div>

            <div class="detail-item">
              <span class="detail-label">Opening Price</span>
              <span class="detail-value">{{ formatCurrency(currentStockDetails.open) }}</span>
            </div>

            <div class="detail-item">
              <span class="detail-label">Previous Close</span>
              <span class="detail-value">{{ formatCurrency(currentStockDetails.prevClose) }}</span>
            </div>
          </div>

          <div class="sector-info-box">
            <div class="sector-info-header">Sector Landscape Info</div>
            <div class="sector-info-body">
              {{ SECTORS_TYPED[getSectorForTicker(currentStockDetails.symbol)]?.description || 'N/A' }}
            </div>
          </div>
        </div>
      </main>
    </div>
  </div>
</template>

<style scoped>
.app-wrapper {
  display: flex;
  flex-direction: column;
  height: 100vh;
  width: 100%;
  background-color: #0d1117;
  color: #c9d1d9;
  overflow: hidden;
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
}

/* Header Styles */
.app-header {
  height: 70px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 24px;
  background: rgba(22, 27, 34, 0.8);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-bottom: 1px solid #30363d;
  z-index: 10;
  flex-shrink: 0;
}

.brand {
  display: flex;
  align-items: center;
  gap: 12px;
}

.logo-icon {
  width: 38px;
  height: 38px;
  background: linear-gradient(135deg, #00ffcc 0%, #3b82f6 100%);
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 12px rgba(0, 255, 204, 0.2);
}

.icon-styled {
  font-size: 16px;
  color: #0d1117;
  font-weight: bold;
}

.brand h1 {
  font-family: 'Outfit', sans-serif;
  font-size: 20px;
  font-weight: 700;
  letter-spacing: -0.5px;
  background: linear-gradient(to right, #00ffcc, #3b82f6);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}

.subtitle {
  font-size: 10px;
  color: #8b949e;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.status-indicator {
  display: flex;
  align-items: center;
  gap: 16px;
}

.fallback-warning {
  display: flex;
  align-items: center;
  gap: 6px;
  background: rgba(245, 158, 11, 0.12);
  border: 1px solid rgba(245, 158, 11, 0.3);
  padding: 4px 10px;
  border-radius: 16px;
  font-size: 11px;
  color: #f59e0b;
  font-weight: 600;
}

.warning-icon {
  font-size: 11px;
}

.status-mode {
  display: flex;
  align-items: center;
  gap: 8px;
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.status-dot.live {
  background-color: #00ffcc;
  box-shadow: 0 0 10px #00ffcc;
  animation: pulse 2s infinite;
}

.status-dot.mock {
  background-color: #f59e0b;
  box-shadow: 0 0 10px #f59e0b;
}

@keyframes pulse {
  0% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(0, 255, 204, 0.7); }
  70% { transform: scale(1); box-shadow: 0 0 0 8px rgba(0, 255, 204, 0); }
  100% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(0, 255, 204, 0); }
}

.status-text {
  font-size: 13px;
  color: #8b949e;
  font-weight: 500;
}

.updated-time {
  font-size: 12px;
  color: #8b949e;
  border-left: 1px solid #30363d;
  padding-left: 16px;
}

.highlight {
  color: #c9d1d9;
  font-weight: 600;
}

.refresh-countdown {
  font-size: 12px;
  color: #8b949e;
}

.highlight-primary {
  color: #00ffcc;
  font-weight: 700;
}

/* Main Layout */
.main-layout {
  display: grid;
  grid-template-columns: 320px 1fr;
  flex-grow: 1;
  width: 100%;
  position: relative;
  overflow: hidden;
}

/* Sidebar Styles */
.sidebar {
  background: rgba(13, 17, 23, 0.95);
  border-right: 1px solid #30363d;
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 24px;
  overflow-y: auto;
}

.section-title {
  font-family: 'Outfit', sans-serif;
  font-size: 13px;
  text-transform: uppercase;
  letter-spacing: 1.5px;
  color: #8b949e;
  margin-bottom: 12px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 6px;
}

.section-icon {
  font-size: 12px;
  color: #00ffcc;
}

.controls-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.control-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.control-label {
  font-size: 12px;
  font-weight: 500;
  color: #8b949e;
}

.custom-select {
  width: 100%;
  padding: 10px 14px;
  background: #161b22;
  border: 1px solid #30363d;
  border-radius: 8px;
  color: #c9d1d9;
  font-size: 14px;
  outline: none;
  cursor: pointer;
  transition: all 0.2s ease;
  appearance: none;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%238b949e' stroke-width='2'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' d='M19 9l-7 7-7-7'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 14px center;
  background-size: 16px;
}

.custom-select:hover {
  background-color: #21262d;
  border-color: #8b949e;
}

.custom-select:focus {
  border-color: #00ffcc;
  box-shadow: 0 0 0 3px rgba(0, 255, 204, 0.15);
}

.custom-select option {
  background: #0d1117;
  color: #c9d1d9;
}

.search-section {
  border-top: 1px solid #30363d;
  padding-top: 20px;
}

.search-container {
  position: relative;
}

.search-input {
  width: 100%;
  padding: 10px 36px 10px 36px;
  background: #161b22;
  border: 1px solid #30363d;
  border-radius: 8px;
  color: #c9d1d9;
  font-size: 14px;
  outline: none;
  transition: all 0.2s ease;
}

.search-input:focus {
  border-color: #00ffcc;
  box-shadow: 0 0 0 3px rgba(0, 255, 204, 0.15);
}

.search-icon {
  position: absolute;
  left: 12px;
  top: 50%;
  transform: translateY(-50%);
  color: #8b949e;
  pointer-events: none;
  font-size: 14px;
}

.clear-search-btn {
  position: absolute;
  right: 10px;
  top: 50%;
  transform: translateY(-50%);
  background: none;
  border: none;
  color: #8b949e;
  cursor: pointer;
  font-size: 12px;
}

.clear-search-btn:hover {
  color: #c9d1d9;
}

.sectors-section {
  flex-grow: 1;
  border-top: 1px solid #30363d;
  padding-top: 20px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.sectors-header {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin-bottom: 8px;
}

.clear-all-filters-btn {
  font-size: 11px;
  color: #00ffcc;
  background: none;
  border: none;
  cursor: pointer;
  font-weight: 600;
}

.clear-all-filters-btn:hover {
  text-decoration: underline;
}

.sector-list-container {
  display: flex;
  flex-direction: column;
  gap: 6px;
  overflow-y: auto;
  padding-right: 4px;
  flex-grow: 1;
}

.sector-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 10px;
  border-radius: 6px;
  background: rgba(22, 27, 34, 0.5);
  border: 1px solid transparent;
  cursor: pointer;
  transition: all 0.2s ease;
}

.sector-row:hover {
  background: rgba(33, 38, 45, 0.7);
  border-color: #30363d;
}

.sector-row.active {
  background: rgba(0, 255, 204, 0.08);
  border-color: rgba(0, 255, 204, 0.3);
}

.sector-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  display: inline-block;
  margin-right: 8px;
}

.sector-row-left {
  display: flex;
  align-items: center;
  font-size: 13px;
  font-weight: 500;
}

.sector-count {
  font-size: 11px;
  color: #8b949e;
  font-weight: 600;
  background: #161b22;
  padding: 2px 6px;
  border-radius: 10px;
}

.data-mode-toggle-section {
  border-top: 1px solid #30363d;
  padding-top: 16px;
}

.data-mode-btn {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-size: 13px;
}

/* Buttons */
.btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px 16px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
  border: none;
  outline: none;
}

.btn-secondary {
  background: #21262d;
  color: #c9d1d9;
  border: 1px solid #30363d;
}

.btn-secondary:hover {
  background-color: #30363d;
  border-color: #8b949e;
}

.btn-primary {
  background: linear-gradient(135deg, #00ffcc 0%, #3b82f6 100%);
  color: #0d1117;
  box-shadow: 0 4px 12px rgba(0, 255, 204, 0.25);
}

.btn-primary:hover {
  opacity: 0.95;
  transform: translateY(-1px);
  box-shadow: 0 6px 16px rgba(0, 255, 204, 0.4);
}

.sync-btn {
  padding: 8px 14px;
}

.spinner {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* Canvas Viewport */
.canvas-wrapper {
  position: relative;
  width: 100%;
  height: 100%;
  background-color: #0f172a;
}

.canvas-viewport {
  width: 100%;
  height: 100%;
  display: block;
}

/* Floating HTML overlay tooltip */
.hover-tooltip {
  position: absolute;
  pointer-events: none;
  background: rgba(13, 17, 23, 0.92);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  border: 1px solid #30363d;
  border-radius: 8px;
  padding: 10px 14px;
  color: #c9d1d9;
  font-size: 12px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.5);
  z-index: 100;
  display: none;
  flex-direction: column;
  gap: 4px;
  transform: translate(-50%, -100%);
  margin-top: -12px;
  white-space: nowrap;
}

.tooltip-header {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  align-items: center;
}

.tooltip-symbol {
  font-family: 'Outfit', sans-serif;
  font-weight: 700;
  font-size: 14px;
}

.tooltip-change {
  font-weight: 600;
}

.tooltip-change.up { color: #00ffcc; }
.tooltip-change.down { color: #ff6b6b; }

.tooltip-name {
  color: #8b949e;
  font-size: 11px;
  overflow: hidden;
  text-overflow: ellipsis;
}

.tooltip-price {
  font-weight: 600;
  margin-top: 2px;
}

.tooltip-cap {
  color: #8b949e;
  font-size: 10px;
  margin-top: 2px;
}

/* Floating 3D controls prompt overlay */
.instructions-overlay {
  position: absolute;
  bottom: 24px;
  left: 24px;
  display: flex;
  gap: 16px;
  font-size: 12px;
  color: #8b949e;
  background: rgba(13, 17, 23, 0.7);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  padding: 8px 16px;
  border-radius: 20px;
  border: 1px solid #30363d;
  pointer-events: none;
  z-index: 5;
}

.instruction-tag {
  display: flex;
  align-items: center;
  gap: 6px;
}

.instruction-tag i {
  color: #00ffcc;
  font-size: 12px;
}

.mini-bullet {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background-color: #00ffcc;
}

/* HUD Overlay (loading/error) */
.hud-overlay {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  text-align: center;
  z-index: 100;
  background: rgba(13, 17, 23, 0.9);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  padding: 32px 48px;
  border-radius: 16px;
  border: 1px solid #30363d;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.6);
}

.spinner-spinner {
  width: 48px;
  height: 48px;
  border: 4px solid rgba(0, 255, 204, 0.1);
  border-top-color: #00ffcc;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

.hud-title {
  font-family: 'Outfit', sans-serif;
  font-size: 18px;
  font-weight: 600;
  color: #ffffff;
}

.hud-title.error-title {
  color: #ff6b6b;
}

.hud-desc {
  font-size: 14px;
  color: #8b949e;
  max-width: 250px;
  line-height: 1.5;
}

.alert-icon {
  color: #ff6b6b;
  font-size: 40px;
}

/* Details Panel overlay */
.details-panel {
  position: absolute;
  top: 24px;
  right: 24px;
  width: 320px;
  background: rgba(22, 27, 34, 0.9);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border: 1px solid #30363d;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 10px 35px rgba(0, 0, 0, 0.6);
  animation: slideIn 0.3s cubic-bezier(0.16, 1, 0.3, 1);
  display: flex;
  flex-direction: column;
  gap: 16px;
  z-index: 5;
}

@keyframes slideIn {
  from { opacity: 0; transform: translateX(20px); }
  to { opacity: 1; transform: translateX(0); }
}

.details-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.stock-symbol-badge {
  font-family: 'Outfit', sans-serif;
  font-size: 24px;
  font-weight: 700;
  letter-spacing: -0.5px;
  color: #ffffff;
}

.stock-title {
  font-size: 15px;
  color: #8b949e;
  font-weight: 500;
  margin-top: -4px;
}

.close-details-btn {
  background: none;
  border: none;
  color: #8b949e;
  cursor: pointer;
  padding: 4px;
  font-size: 16px;
  transition: color 0.2s;
}

.close-details-btn:hover {
  color: #ffffff;
}

.sector-tag {
  font-size: 11px;
  font-weight: 600;
  padding: 4px 8px;
  border-radius: 12px;
  text-transform: uppercase;
}

.price-container {
  display: flex;
  align-items: baseline;
  gap: 12px;
  margin-top: 4px;
}

.price-val {
  font-family: 'Outfit', sans-serif;
  font-size: 28px;
  font-weight: 600;
  color: #ffffff;
}

.change-badge {
  font-size: 13px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  gap: 4px;
}

.change-badge.up {
  background-color: rgba(0, 255, 204, 0.1);
  color: #00ffcc;
}

.change-badge.down {
  background-color: rgba(255, 107, 107, 0.1);
  color: #ff6b6b;
}

.details-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-top: 8px;
  border-top: 1px solid #30363d;
  padding-top: 16px;
}

.detail-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.detail-label {
  font-size: 11px;
  color: #8b949e;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.detail-value {
  font-size: 14px;
  font-weight: 600;
  color: #ffffff;
}

.detail-value.up-text {
  color: #00ffcc;
}

.detail-value.down-text {
  color: #ff6b6b;
}

.text-small {
  font-size: 13px;
}

.sector-info-box {
  margin-top: 8px;
  padding: 10px;
  background: rgba(255, 255, 255, 0.02);
  border-radius: 6px;
  border: 1px solid #30363d;
}

.sector-info-header {
  font-size: 10px;
  color: #8b949e;
  font-weight: 600;
  text-transform: uppercase;
  margin-bottom: 2px;
}

.sector-info-body {
  font-size: 12px;
  color: #c9d1d9;
}

/* Responsive UI */
@media (max-width: 900px) {
  .main-layout {
    grid-template-columns: 1fr;
    grid-template-rows: auto 1fr;
    height: calc(100vh - 70px);
  }
  .sidebar {
    border-right: none;
    border-bottom: 1px solid #30363d;
    max-height: 280px;
  }
  .canvas-wrapper {
    height: 100%;
  }
  .details-panel {
    position: fixed;
    bottom: 24px;
    right: 24px;
    top: auto;
    width: calc(100% - 48px);
    max-width: 320px;
  }
}
</style>
