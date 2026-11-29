import './style.css'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { ASSET_CATALOG, ASSET_CATALOG_VERSION, MAGICRAFT_BLOCK_IDS } from './asset-catalog.js'
import { resolveModelLayout } from './model-layouts.js'
import { createModelGeometry } from './model-preview.js'

const app = document.querySelector('#app')

app.innerHTML = `
  <header class="topbar">
    <a class="brand" href="#" aria-label="Magicraft Texture Studio home">
      <span class="brand-mark">M</span>
      <span class="brand-copy"><strong>MAGICRAFT</strong><small>TEXTURE STUDIO</small></span>
    </a>
    <div class="project-name"><span class="status-dot"></span><span id="project-title">Untitled Block</span><span class="saved-label" id="save-status">Local project</span></div>
    <div class="top-actions">
      <button class="button button-quiet" id="open-library">Asset library</button>
      <button class="button button-quiet" id="open-project">Open</button>
      <button class="button button-quiet" id="save-project">Save project</button>
      <button class="button button-primary" id="sync-game">Sync to Magicraft</button>
      <button class="button button-primary" id="export-all">Export textures <span aria-hidden="true">↗</span></button>
    </div>
  </header>

  <div class="asset-library-modal" id="asset-library-modal" aria-hidden="true">
    <section class="asset-library-window" role="dialog" aria-modal="true" aria-labelledby="asset-library-title">
      <header class="asset-library-header">
        <div><span class="eyebrow">JAVA EDITION · VERSION ${ASSET_CATALOG_VERSION}</span><h2 id="asset-library-title">Asset Library</h2><p>Browse built-in assets or add your own.</p></div>
        <button class="icon-button" id="close-library" type="button" aria-label="Close asset library">×</button>
      </header>
      <div class="asset-library-controls">
        <input class="text-input" id="asset-search" type="search" placeholder="Search assets by name or ID…" />
        <select class="select-input" id="asset-kind-filter" aria-label="Filter by asset type">
          <option value="all">All asset types</option><option value="block">Blocks</option><option value="plant">Plants</option><option value="item">Items</option>
        </select>
        <select class="select-input" id="asset-category-filter" aria-label="Filter by category"><option value="all">All categories</option></select>
        <button class="button button-primary" id="add-custom-asset" type="button">＋ Add custom asset</button>
      </div>
      <div class="asset-library-count" id="asset-library-count"></div>
      <div class="asset-library-grid" id="asset-library-grid"></div>
      <footer class="asset-library-footer">
        <span>Original pixel previews · Editable textures are created in the editor</span>
        <button class="button button-outline" id="library-load-more" type="button">Load more</button>
      </footer>
    </section>
  </div>

  <div class="custom-asset-modal" id="custom-asset-modal" aria-hidden="true">
    <section class="custom-asset-window" role="dialog" aria-modal="true" aria-labelledby="custom-asset-title">
      <header class="asset-library-header">
        <div><span class="eyebrow">YOUR LIBRARY</span><h2 id="custom-asset-title">Add custom asset</h2><p>Create a new entry to edit from scratch.</p></div>
        <button class="icon-button" id="close-custom-asset" type="button" aria-label="Close">×</button>
      </header>
      <form id="custom-asset-form">
        <label class="field-label" for="custom-asset-name">Asset name</label>
        <input class="text-input" id="custom-asset-name" maxlength="60" required placeholder="e.g. Crystal Moss" />
        <label class="field-label" for="custom-asset-kind">Asset type</label>
        <select class="select-input" id="custom-asset-kind"><option value="block">Block · six-face texture</option><option value="plant">Plant · sprite texture</option><option value="item">Item · sprite texture</option></select>
        <label class="field-label" for="custom-asset-category">Category</label>
        <input class="text-input" id="custom-asset-category" maxlength="40" value="Custom Assets" required />
        <p class="muted small-copy">A unique ID will be generated from the name. You can edit the texture after creating the entry.</p>
        <div class="custom-asset-actions">
          <button class="button button-quiet" id="cancel-custom-asset" type="button">Cancel</button>
          <button class="button button-primary" type="submit">Create asset</button>
        </div>
      </form>
    </section>
  </div>

  <main class="workspace">
    <aside class="left-panel panel">
      <div class="panel-heading"><div><span class="eyebrow">WORKSPACE</span><h2>Asset setup</h2></div><span class="panel-icon">▦</span></div>
      <label class="field-label" for="block-name">Asset name</label>
      <input class="text-input" id="block-name" value="Grass Block" maxlength="40" />
      <label class="field-label" id="game-block-id-label" for="game-block-id-search">Magicraft block identity</label>
      <input class="text-input" id="game-block-id-search" type="search" placeholder="Search supported Magicraft blocks…" autocomplete="off" />
      <select class="select-input" id="game-block-id" size="5" aria-label="Choose a supported Magicraft block">
        <option value="">Choose a Magicraft block…</option>
      </select>
      <p class="muted small-copy" id="game-block-id-count"></p>
      <label class="field-label" for="block-type">Starting template</label>
      <select class="select-input" id="block-type">
        <option value="grass">Grass block</option>
        <option value="log">Oak log</option>
        <option value="stone">Stone block</option>
        <option value="blank">Blank block</option>
      </select>
      <div class="section-divider"></div>
      <div class="section-title-row" id="six-faces-heading"><span class="eyebrow">SIX FACES</span><span class="tiny-count">06 / 06</span></div>
      <p class="muted small-copy" id="six-faces-description">Choose a face to edit. Link two or more faces to share a texture; up to three color groups are available.</p>
      <div class="face-list" id="face-list"></div>
      <div class="door-part-switch" id="door-part-switch" hidden>
        <span class="eyebrow">DOOR SECTION</span>
        <div class="door-part-buttons">
          <button type="button" class="button button-outline" data-door-part="upper">Upper half</button>
          <button type="button" class="button button-outline" data-door-part="lower">Lower half</button>
        </div>
        <p class="muted small-copy">Capture each 16 × 16 face once for the upper half, then repeat for the lower half.</p>
      </div>
      <div class="section-divider" id="faces-divider"></div>
      <div class="section-title-row" id="texture-group-heading"><span class="eyebrow">TEXTURE GROUP</span><span class="group-indicator" id="group-indicator">INDEPENDENT</span></div>
      <p class="group-description" id="group-description">Select multiple faces, then choose a color to group them together.</p>
      <div class="group-select-tools">
        <span class="group-selection-count" id="group-selection-count">1 face selected</span>
        <button class="button button-quiet" id="clear-face-selection" type="button">Clear selection</button>
      </div>
      <div class="group-color-actions" id="group-color-actions" aria-label="Assign selected faces to a texture group">
        <button class="group-color-button" data-group-color="red" type="button"><i></i><span>Red group</span></button>
        <button class="group-color-button" data-group-color="blue" type="button"><i></i><span>Blue group</span></button>
        <button class="group-color-button" data-group-color="green" type="button"><i></i><span>Green group</span></button>
      </div>
      <button class="button button-outline full-width" id="split-face">Separate this face</button>
      <div class="hint-box"><span class="hint-icon">✦</span><p><strong>Texture tip</strong><br />Link any two or more faces to create a color group. Add faces, separate them, or combine groups whenever you like.</p></div>
    </aside>

    <section class="editor-panel">
      <div class="editor-toolbar">
        <div class="toolbar-left"><span class="eyebrow">2D TEXTURE EDITOR</span><span class="active-face-name" id="active-face-name">Top face</span></div>
        <div class="toolbar-right">
          <label class="resolution-label" for="resolution">Resolution</label>
          <select class="select-input resolution-select" id="resolution">
            <option>8</option><option selected>16</option><option>32</option><option>64</option><option>128</option>
          </select>
          <button class="icon-button" id="grid-toggle" title="Toggle pixel grid" aria-label="Toggle pixel grid">▦</button>
          <button class="icon-button" id="undo" title="Undo" aria-label="Undo">↶</button>
          <button class="icon-button" id="clear-texture" title="Clear texture" aria-label="Clear texture">⌫</button>
        </div>
      </div>
      <div class="canvas-stage">
        <div class="canvas-meta"><span id="canvas-size">16 × 16 PIXELS</span><span>PIXEL PERFECT <i class="live-dot"></i></span></div>
        <div class="canvas-wrap">
          <canvas id="texture-canvas" width="16" height="16" aria-label="Pixel texture drawing canvas"></canvas>
        </div>
        <div class="canvas-footer"><span>Click or drag to paint</span><span id="zoom-label">1 px = 1 texel</span></div>
      </div>
      <div class="tool-dock">
        <div class="tool-group">
          <button class="tool-button active" data-tool="pencil" title="Pencil (P)"><span>✎</span><small>Pencil</small></button>
          <button class="tool-button" data-tool="eraser" title="Eraser (E)"><span>◩</span><small>Eraser</small></button>
          <button class="tool-button" data-tool="fill" title="Fill bucket (G)"><span>▨</span><small>Fill</small></button>
          <button class="tool-button" data-tool="eyedropper" title="Eyedropper (I)"><span>⌖</span><small>Pick</small></button>
        </div>
        <div class="tool-separator"></div>
        <div class="color-control"><label for="color-picker">COLOR</label><input type="color" id="color-picker" value="#6fa84a" /><span id="color-value">#6FA84A</span></div>
        <div class="tool-separator"></div>
        <button class="button button-quiet import-button" id="import-image">＋ Import image</button>
        <input type="file" id="image-input" accept="image/png,image/jpeg,image/webp" hidden />
      </div>
      <div class="editor-note"><span class="note-symbol">ⓘ</span> Import an image, then select the exact square region to place on this face.</div>
    </section>

    <aside class="right-panel">
      <section class="preview-panel panel">
        <div class="panel-heading"><div><span class="eyebrow">LIVE PREVIEW</span><h2 id="preview-title">3D block</h2></div><button class="icon-button" id="reset-view" title="Reset camera" aria-label="Reset camera">⟳</button></div>
        <div class="preview-stage" id="preview3d"><div class="preview-loading" id="preview-fallback">Preparing 3D preview…</div></div>
        <div class="preview-controls"><span><i class="live-dot"></i> LIVE SYNC</span><span>DRAG TO ROTATE · SCROLL TO ZOOM</span></div>
      </section>
      <section class="palette-panel panel">
        <div class="panel-heading compact-heading"><div><span class="eyebrow">QUICK PALETTE</span><h2>Material colors</h2></div></div>
        <div class="swatch-grid" id="swatch-grid">
          <button class="swatch" data-color="#6fa84a" style="--swatch:#6fa84a" aria-label="Grass green"></button>
          <button class="swatch" data-color="#4f8238" style="--swatch:#4f8238" aria-label="Deep green"></button>
          <button class="swatch" data-color="#9a7047" style="--swatch:#9a7047" aria-label="Dirt brown"></button>
          <button class="swatch" data-color="#765236" style="--swatch:#765236" aria-label="Dark wood"></button>
          <button class="swatch" data-color="#a7a7a2" style="--swatch:#a7a7a2" aria-label="Stone gray"></button>
          <button class="swatch" data-color="#d5c18a" style="--swatch:#d5c18a" aria-label="Sand"></button>
          <button class="swatch" data-color="#477d9b" style="--swatch:#477d9b" aria-label="Water blue"></button>
          <button class="swatch" data-color="#d5d2c5" style="--swatch:#d5d2c5" aria-label="Light gray"></button>
        </div>
        <p class="muted small-copy">Select a swatch, then paint on the canvas.</p>
      </section>
      <section class="export-panel panel">
        <div class="panel-heading compact-heading"><div><span class="eyebrow">OUTPUT</span><h2>Texture set</h2></div></div>
        <div class="export-row"><span>Faces ready</span><strong id="faces-ready">6 / 6</strong></div>
        <div class="export-row"><span>Texture size</span><strong id="export-size">16 × 16</strong></div>
        <button class="button button-outline full-width" id="export-current">Export current face PNG</button>
      </section>
    </aside>
  </main>
  <footer class="statusbar"><span><i class="status-dot"></i> Changes autosave in this browser · Export a project file for backup or transfer</span><span>MAGICRAFT TEXTURE STUDIO <b>·</b> EDITOR PREVIEW</span></footer>
  <input type="file" id="project-input" accept="application/json,.json" hidden />
`

const faceNames = ['Top', 'Bottom', 'Front', 'Back', 'Left', 'Right']
const faceKeys = ['top', 'bottom', 'front', 'back', 'left', 'right']
const sizeOptions = [8, 16, 32, 64, 128]
let resolution = 16
let activeFace = 'top'
let selectedFaces = new Set(['top'])
let activeTool = 'pencil'
let showGrid = true
let currentColor = '#6fa84a'
let isDrawing = false
let history = []
let groups = {}
let groupCanvases = {}
let activeDoorPart = 'lower'
let doorParts = null
let doorPreviewCanvases = {}
let renderer, scene, camera, controls, cube, materials = []
let currentAsset = null
let previewMode = 'block'
const CUSTOM_ASSET_STORAGE_KEY = 'magicraft.texture-studio.custom-assets.v1'
const PROJECT_AUTOSAVE_KEY = 'magicraft.texture-studio.active-project.v1'
let autosaveTimer = null
let autosaveDirty = false
let autosaveBlocked = false
let customAssets = loadCustomAssets()
let filteredAssets = []
let assetVisibleCount = 120

const makeCanvas = (size, color = '#00000000') => {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (color !== '#00000000') {
    ctx.fillStyle = color
    ctx.fillRect(0, 0, size, size)
  }
  return canvas
}


function loadCustomAssets() {
  try {
    const saved = JSON.parse(localStorage.getItem(CUSTOM_ASSET_STORAGE_KEY) || '[]')
    return Array.isArray(saved) ? saved.filter(asset => asset && typeof asset.id === 'string' && typeof asset.name === 'string') : []
  } catch { return [] }
}
function saveCustomAssets() {
  try { localStorage.setItem(CUSTOM_ASSET_STORAGE_KEY, JSON.stringify(customAssets)) }
  catch { alert('The custom asset could not be saved in this browser. Check available site storage and try again.') }
}
function titleCaseAssetName(name) {
  return String(name || '').replace(/^custom:/, '').split(/[_\s-]+/).filter(Boolean).map(word => word[0].toUpperCase() + word.slice(1)).join(' ')
}
function escapeAssetText(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]))
}
function assetPreviewPalette(asset) {
  const name = asset.name || ''
  if (asset.kind === 'plant' || /Plants/.test(asset.category || '')) return ['#315b36', '#4f8a45', '#78ad55', '#b0ca69']
  if (/Wood|log|planks|bamboo/.test((asset.category || '') + name)) return ['#553a2b', '#805738', '#b17b49', '#d3a66b']
  if (/Ore|Materials|metal|iron|gold|copper|diamond|emerald|amethyst/.test((asset.category || '') + name)) return ['#3d5360', '#66818a', '#9db6b2', '#d4c8a0']
  if (/Food|Crops|apple|bread|carrot|potato|berry/.test((asset.category || '') + name)) return ['#74442e', '#b86a37', '#e1a34b', '#f0d17a']
  if (/Terrain|dirt|sand|mud|clay|snow|ice/.test((asset.category || '') + name)) return ['#655747', '#95816a', '#c2ad87', '#e0d2b2']
  if (/stone|deepslate|ore|brick|concrete/.test(name)) return ['#4e5358', '#747b80', '#a1a5a4', '#d0cfca']
  return ['#4d5262', '#737d8e', '#a3adbb', '#d9dce0']
}
function drawAssetPreview(canvas, asset) {
  const ctx = canvas.getContext('2d')
  const size = 16
  const palette = assetPreviewPalette(asset)
  const seedText = asset.name || asset.id || 'asset'
  let seed = 0
  for (let i = 0; i < seedText.length; i++) seed = (seed * 31 + seedText.charCodeAt(i)) >>> 0
  const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 }
  const pixels = document.createElement('canvas')
  pixels.width = size
  pixels.height = size
  const pctx = pixels.getContext('2d')
  pctx.clearRect(0, 0, size, size)
  if (asset.kind === 'plant') {
    pctx.fillStyle = palette[1]
    pctx.fillRect(7, 8, 2, 7)
    pctx.fillRect(5, 11, 3, 2)
    pctx.fillRect(8, 9, 4, 2)
    pctx.fillStyle = palette[2]
    pctx.fillRect(3, 5, 4, 3)
    pctx.fillRect(9, 3, 4, 4)
    pctx.fillRect(8, 7, 4, 3)
    pctx.fillStyle = palette[3]
    pctx.fillRect(4, 5, 2, 2)
    pctx.fillRect(10, 3, 2, 2)
  } else if (asset.kind === 'item') {
    pctx.fillStyle = '#242932'
    pctx.fillRect(2, 2, 12, 12)
    pctx.clearRect(3, 3, 10, 10)
    pctx.fillStyle = palette[1]
    pctx.fillRect(6, 3, 4, 10)
    pctx.fillRect(3, 6, 10, 4)
    pctx.fillStyle = palette[2]
    pctx.fillRect(6, 4, 2, 8)
    pctx.fillRect(4, 6, 8, 2)
    pctx.fillStyle = palette[3]
    pctx.fillRect(6, 5, 2, 2)
  } else {
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const edge = x === 0 || y === 0 || x === size - 1 || y === size - 1
      const choice = random()
      pctx.fillStyle = edge ? palette[0] : palette[choice > 0.92 ? 3 : choice > 0.65 ? 2 : choice > 0.28 ? 1 : 0]
      pctx.fillRect(x, y, 1, 1)
    }
    pctx.fillStyle = 'rgba(255,255,255,.12)'
    pctx.fillRect(2, 2, 3, 1)
  }
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(pixels, 0, 0, canvas.width, canvas.height)
}
function renderAssetLibrary() {
  const search = document.querySelector('#asset-search').value.trim().toLowerCase()
  const kind = document.querySelector('#asset-kind-filter').value
  const categorySelect = document.querySelector('#asset-category-filter')
  const allAssets = [...ASSET_CATALOG, ...customAssets]
  const categories = [...new Set(allAssets.map(asset => asset.category || 'Uncategorized'))].sort((a, b) => a.localeCompare(b))
  const previousCategory = categorySelect.value
  categorySelect.innerHTML = '<option value="all">All categories</option>' + categories.map(category => '<option value="' + escapeAssetText(category) + '">' + escapeAssetText(category) + '</option>').join('')
  categorySelect.value = categories.includes(previousCategory) ? previousCategory : 'all'
  const selectedCategory = categorySelect.value
  filteredAssets = allAssets.filter(asset => {
    if (kind !== 'all' && asset.kind !== kind) return false
    if (selectedCategory !== 'all' && asset.category !== selectedCategory) return false
    if (!search) return true
    return asset.name.toLowerCase().includes(search) || asset.id.toLowerCase().includes(search) || (asset.category || '').toLowerCase().includes(search)
  })
  const visible = filteredAssets.slice(0, assetVisibleCount)
  document.querySelector('#asset-library-count').textContent = 'Showing ' + visible.length.toLocaleString() + ' of ' + filteredAssets.length.toLocaleString() + ' matching assets · ' + ASSET_CATALOG.length.toLocaleString() + ' built-in · ' + customAssets.length.toLocaleString() + ' custom'
  document.querySelector('#asset-library-grid').innerHTML = visible.map(asset => {
    const label = titleCaseAssetName(asset.name)
    const typeLabel = asset.kind === 'plant' ? 'Plant' : asset.kind === 'item' ? 'Item' : 'Block'
    return '<button type="button" class="asset-card" data-asset-id="' + escapeAssetText(asset.id) + '">' +
      '<canvas class="asset-card-preview" width="48" height="48" aria-label="' + escapeAssetText(label) + ' preview"></canvas>' +
      '<strong>' + escapeAssetText(label) + '</strong>' +
      '<span class="asset-card-type">' + typeLabel + '</span>' +
      '</button>'
  }).join('') || '<div class="asset-library-empty">No assets match this search.</div>'
  document.querySelectorAll('#asset-library-grid .asset-card').forEach((card, index) => {
    const asset = visible[index]
    const preview = card.querySelector('.asset-card-preview')
    if (asset && preview) drawAssetPreview(preview, asset)
  })
  document.querySelector('#library-load-more').hidden = visible.length >= filteredAssets.length
}
function openAssetLibrary() {
  assetVisibleCount = 120
  renderAssetLibrary()
  const modal = document.querySelector('#asset-library-modal')
  modal.classList.add('is-open')
  modal.setAttribute('aria-hidden', 'false')
}
function closeAssetLibrary() {
  const modal = document.querySelector('#asset-library-modal')
  modal.classList.remove('is-open')
  modal.setAttribute('aria-hidden', 'true')
}
function openCustomAssetForm() {
  document.querySelector('#custom-asset-modal').classList.add('is-open')
  document.querySelector('#custom-asset-modal').setAttribute('aria-hidden', 'false')
  document.querySelector('#custom-asset-name').focus()
}
function closeCustomAssetForm() {
  document.querySelector('#custom-asset-modal').classList.remove('is-open')
  document.querySelector('#custom-asset-modal').setAttribute('aria-hidden', 'true')
}
function setupSpriteTemplate() {
  previewMode = 'sprite'
  groups = Object.fromEntries(faceKeys.map(face => [face, 'sprite']))
  groupCanvases = { sprite: makeCanvas(resolution) }
  history = []
  renderAll()
}
function setPreviewMode(mode) {
  previewMode = mode
  if (!cube) return
  cube.geometry.dispose()
  cube.geometry = mode === 'sprite'
    ? new THREE.PlaneGeometry(2, 2)
    : createModelGeometry(THREE, resolveModelLayout(currentAsset).id, currentAsset)
  if (mode !== 'sprite' && isDoorAsset()) camera.position.set(4.2, 3.2, 5.2)
  materials.forEach(material => { material.side = mode === 'sprite' ? THREE.DoubleSide : THREE.FrontSide })
  cube.material = mode === 'sprite' ? materials[0] : materials
}
function defaultTemplateForAsset(asset) {
  const name = String(asset.name || '').toLowerCase().replace(/^minecraft:/, '')
  if (name === 'grass_block') return 'grass'
  if (/(?:_log|_stem|_hyphae)$/.test(name)) return 'log'
  if (name.endsWith('_planks')) return 'planks'
  if (name === 'dirt' || name.endsWith('_dirt')) return 'dirt'
  if (name === 'stone' || name.endsWith('_stone')) return 'stone'
  if (name === 'andesite' || name.endsWith('_andesite')) return 'andesite'
  return 'blank'
}

function assetAutosaveKey(assetId) {
  return PROJECT_AUTOSAVE_KEY + '.asset.' + encodeURIComponent(assetId || '__untitled__')
}

function loadAssetAutosave(asset) {
  try {
    const raw = localStorage.getItem(assetAutosaveKey(asset.id))
    if (!raw) return null
    const data = validateProjectData(JSON.parse(raw))
    return data.asset && data.asset.id === asset.id ? data : null
  } catch (error) {
    console.warn('Could not restore this asset autosave:', asset.id, error)
    return null
  }
}

function flushProjectAutosaveBeforeSwitch() {
  if (autosaveTimer) {
    clearTimeout(autosaveTimer)
    autosaveTimer = null
  }
  if (!Object.keys(groupCanvases).length || faceKeys.some(face => !groups[face] || !groupCanvases[groups[face]])) return
  autosaveDirty = true
  saveProjectAutosaveNow()
}

const gameBlockIdSelect = document.querySelector('#game-block-id')
const gameBlockIdSearch = document.querySelector('#game-block-id-search')
const gameBlockIdCount = document.querySelector('#game-block-id-count')
const gameBlockLabels = Object.fromEntries(MAGICRAFT_BLOCK_IDS.map(id => [
  id, titleCaseAssetName(id)
]))
function renderGameBlockIdentityOptions() {
  const query = gameBlockIdSearch.value.trim().toLowerCase()
  const selected = gameBlockIdSelect.value
  const matches = MAGICRAFT_BLOCK_IDS.filter(id =>
    id.includes(query) || gameBlockLabels[id].toLowerCase().includes(query)
  )
  gameBlockIdSelect.innerHTML = '<option value="">Choose a Magicraft block…</option>' +
    matches.map(id => '<option value="' + escapeAssetText(id) + '">' +
      escapeAssetText(gameBlockLabels[id]) + ' · ' + escapeAssetText(id) + '</option>').join('')
  if (matches.includes(selected)) gameBlockIdSelect.value = selected
  gameBlockIdCount.textContent = query
    ? matches.length + ' of ' + MAGICRAFT_BLOCK_IDS.length + ' supported block identities'
    : MAGICRAFT_BLOCK_IDS.length + ' supported block identities'
}
renderGameBlockIdentityOptions()
gameBlockIdSearch.addEventListener('input', renderGameBlockIdentityOptions)

function updateSyncAvailability(asset, selectMatchingAsset = false) {
  const syncButton = document.querySelector('#sync-game')
  const hasMapping = Boolean(asset && MAGICRAFT_BLOCK_IDS.includes(asset.name))
  if (selectMatchingAsset) {
    gameBlockIdSelect.value = hasMapping ? asset.name : ''
    gameBlockIdSearch.value = ''
    renderGameBlockIdentityOptions()
    gameBlockIdSelect.value = hasMapping ? asset.name : ''
  }
  const canSync = (!asset || asset.kind === 'block') && Boolean(gameBlockIdSelect.value)
  syncButton.disabled = !canSync
  syncButton.title = canSync ? '' : asset && asset.kind !== 'block'
    ? 'Only block textures can be synced to Magicraft.'
    : 'Choose a supported Magicraft block identity before syncing.'
}

gameBlockIdSelect.addEventListener('change', () => {
  updateSyncAvailability(currentAsset)
})

function openAssetInEditor(asset) {
  flushProjectAutosaveBeforeSwitch()
  const savedProject = loadAssetAutosave(asset)
  if (savedProject) {
    applyProjectData(savedProject)
  } else {
    const layoutId = resolveModelLayout(asset).id
    const isModelAsset = asset.kind === 'block' || layoutId === 'boat'

    // Resolve the selected model before initializing its canvases. Door setup,
    // canvas rendering and the part controls all depend on isDoorAsset().
    currentAsset = { ...asset, modelLayoutId: layoutId }
    const name = titleCaseAssetName(asset.name)
    document.querySelector('#block-name').value = name
    document.querySelector('#project-title').textContent = name
    const template = asset.kind === 'block' ? defaultTemplateForAsset(asset) : 'blank'
    document.querySelector('#block-type').value = template
    if (isModelAsset) {
      setupTemplate(template)
      if (layoutId === 'door') setupDoorParts()
      else { doorParts = null; renderDoorPartControls() }
      app.classList.remove('sprite-mode')
    } else {
      doorParts = null
      renderDoorPartControls()
      setupSpriteTemplate()
      app.classList.add('sprite-mode')
    }
    setPreviewMode(isModelAsset ? 'block' : 'sprite')
    if (layoutId === 'door') updatePreviewTextures()
    document.querySelector('#preview-title').textContent = isModelAsset ? (layoutId === 'boat' ? '3D boat' : '3D block') : '2D sprite'
    updateSyncAvailability(asset, true)
  }
  document.querySelector('#save-status').textContent = savedProject ? 'Restored this asset’s edits' : (asset.custom ? 'Custom asset' : 'Java ' + ASSET_CATALOG_VERSION + ' catalogue')
  closeAssetLibrary()
  scheduleProjectAutosave()
}
document.querySelector('#open-library').addEventListener('click', openAssetLibrary)
document.querySelector('#close-library').addEventListener('click', closeAssetLibrary)
document.querySelector('#asset-library-modal').addEventListener('click', event => {
  if (event.target.id === 'asset-library-modal') closeAssetLibrary()
})
document.querySelector('#asset-search').addEventListener('input', () => { assetVisibleCount = 120; renderAssetLibrary() })
document.querySelector('#asset-kind-filter').addEventListener('change', () => { assetVisibleCount = 120; renderAssetLibrary() })
document.querySelector('#asset-category-filter').addEventListener('change', () => { assetVisibleCount = 120; renderAssetLibrary() })
document.querySelector('#library-load-more').addEventListener('click', () => { assetVisibleCount += 120; renderAssetLibrary() })
document.querySelector('#asset-library-grid').addEventListener('click', event => {
  const card = event.target.closest('[data-asset-id]')
  if (!card) return
  const asset = [...ASSET_CATALOG, ...customAssets].find(entry => entry.id === card.dataset.assetId)
  if (asset) openAssetInEditor(asset)
})
document.querySelector('#add-custom-asset').addEventListener('click', openCustomAssetForm)
document.querySelector('#close-custom-asset').addEventListener('click', closeCustomAssetForm)
document.querySelector('#cancel-custom-asset').addEventListener('click', closeCustomAssetForm)
document.querySelector('#custom-asset-modal').addEventListener('click', event => {
  if (event.target.id === 'custom-asset-modal') closeCustomAssetForm()
})
document.querySelector('#custom-asset-form').addEventListener('submit', event => {
  event.preventDefault()
  const displayName = document.querySelector('#custom-asset-name').value.trim()
  const slug = displayName.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '')
  const kind = document.querySelector('#custom-asset-kind').value
  const category = document.querySelector('#custom-asset-category').value.trim() || 'Custom Assets'
  if (!slug) { alert('Enter a name containing letters or numbers.'); return }
  const id = 'custom:' + slug
  if ([...ASSET_CATALOG, ...customAssets].some(asset => asset.id === id)) { alert('An asset with this ID already exists. Choose a different name.'); return }
  const asset = { id, name: slug, kind, category, layout: kind === 'block' ? 'cube6' : 'sprite', custom: true }
  customAssets.push(asset)
  saveCustomAssets()
  document.querySelector('#custom-asset-form').reset()
  document.querySelector('#custom-asset-category').value = 'Custom Assets'
  closeCustomAssetForm()
  renderAssetLibrary()
  openAssetInEditor(asset)
})

function setupTemplate(type) {
  currentAsset = null
  app.classList.remove('sprite-mode')
  previewMode = 'block'
  groups = {}
  groupCanvases = {}
  const groupColors = type === 'log'
    ? { top: '#b98a52', sides: '#765236' }
    : type === 'stone' || type === 'andesite'
      ? { all: '#92938f' }
      : type === 'planks'
        ? { all: '#b98a52' }
        : type === 'dirt'
          ? { all: '#9a7047' }
          : type === 'blank'
            ? Object.fromEntries(faceKeys.map(face => ['face-' + face, '#00000000']))
            : { grass: '#6fa84a', dirt: '#9a7047', side: '#8b794c' }

  Object.entries(groupColors).forEach(([id, color]) => {
    const canvas = makeCanvas(resolution, color)
    const ctx = canvas.getContext('2d')
    if (id === 'top' && type === 'log') {
      ctx.fillStyle = '#d4ad75'
      ctx.fillRect(2, 2, resolution - 4, resolution - 4)
      ctx.fillStyle = '#8a6039'
      ctx.fillRect(5, 5, resolution - 10, resolution - 10)
      ctx.fillStyle = '#c99a5c'
      ctx.fillRect(7, 7, resolution - 14, resolution - 14)
    }
    if (id === 'side' && type === 'grass') {
      ctx.fillStyle = '#6fa84a'
      ctx.fillRect(0, 0, resolution, Math.max(2, Math.floor(resolution / 4)))
      ctx.fillStyle = '#9a7047'
      ctx.fillRect(0, Math.floor(resolution / 4), resolution, resolution)
      ctx.fillStyle = '#795638'
      for (let i = 0; i < resolution; i += 4) ctx.fillRect((i * 3) % resolution, Math.floor(resolution / 2), 2, 2)
    }
    if (id === 'grass') {
      ctx.fillStyle = '#83b85b'
      for (let i = 0; i < resolution; i += 4) ctx.fillRect((i * 5) % resolution, (i * 3) % resolution, 2, 2)
      ctx.fillStyle = '#a0cb68'
      for (let i = 1; i < resolution; i += 5) ctx.fillRect((i * 7) % resolution, (i * 3) % resolution, 1, 2)
      ctx.fillStyle = '#5d963f'
      for (let i = 2; i < resolution; i += 6) ctx.fillRect((i * 3) % resolution, (i * 5) % resolution, 2, 1)
    }
    if (id === 'dirt') {
      ctx.fillStyle = '#b0875a'
      for (let i = 0; i < resolution; i += 3) ctx.fillRect((i * 5) % resolution, (i * 7) % resolution, 2, 2)
      ctx.fillStyle = '#765237'
      for (let i = 1; i < resolution; i += 5) ctx.fillRect((i * 3) % resolution, (i * 7) % resolution, 2, 1)
    }
    groupCanvases[id] = canvas
  })

  if (type === 'log') {
    Object.assign(groups, { top: 'top', bottom: 'top', front: 'sides', back: 'sides', left: 'sides', right: 'sides' })
  } else if (['stone', 'andesite', 'planks', 'dirt'].includes(type)) {
    faceKeys.forEach(face => groups[face] = 'all')
  } else if (type === 'blank') {
    faceKeys.forEach(face => groups[face] = 'face-' + face)
  } else {
    Object.assign(groups, { top: 'grass', bottom: 'dirt', front: 'side', back: 'side', left: 'side', right: 'side' })
  }
  history = []
  renderAll()
}

function isDoorAsset(asset = currentAsset) {
  return Boolean(asset && asset.kind === 'block' && resolveModelLayout(asset).id === 'door')
}
function captureActiveDoorPart() {
  if (isDoorAsset() && doorParts) {
    doorParts[activeDoorPart] = { groups: { ...groups }, groupCanvases: { ...groupCanvases } }
  }
}
function loadDoorPart(part) {
  if (!doorParts || !doorParts[part]) return
  activeDoorPart = part
  groups = { ...doorParts[part].groups }
  groupCanvases = { ...doorParts[part].groupCanvases }
  selectedFaces = new Set([activeFace])
  renderDoorPartControls()
  renderAll()
}
function setupDoorParts() {
  const createPart = prefix => {
    const nextGroups = {}, nextCanvases = {}
    faceKeys.forEach(face => {
      const id = prefix + '-' + face
      nextGroups[face] = id
      nextCanvases[id] = makeCanvas(resolution)
    })
    return { groups: nextGroups, groupCanvases: nextCanvases }
  }
  doorParts = { upper: createPart('door-upper'), lower: createPart('door-lower') }
  activeDoorPart = 'lower'
  groups = { ...doorParts.lower.groups }
  groupCanvases = { ...doorParts.lower.groupCanvases }
  renderDoorPartControls()
  renderAll()
}
function renderDoorPartControls() {
  const control = document.querySelector('#door-part-switch')
  const visible = isDoorAsset()
  control.hidden = !visible
  control.querySelectorAll('[data-door-part]').forEach(button => {
    button.classList.toggle('button-primary', button.dataset.doorPart === activeDoorPart)
    button.classList.toggle('button-outline', button.dataset.doorPart !== activeDoorPart)
    button.setAttribute('aria-pressed', String(button.dataset.doorPart === activeDoorPart))
  })
}
document.querySelector('#door-part-switch').addEventListener('click', event => {
  const button = event.target.closest('[data-door-part]')
  if (!button || button.dataset.doorPart === activeDoorPart || !doorParts) return
  captureActiveDoorPart()
  loadDoorPart(button.dataset.doorPart)
  scheduleProjectAutosave()
})
function activeGroup() {
  return groups[activeFace]
}

function pushHistory() {
  const id = activeGroup()
  history.push({ id, image: groupCanvases[id].getContext('2d').getImageData(0, 0, resolution, resolution) })
  if (history.length > 40) history.shift()
}

const GROUP_PALETTE = [
  { key: 'red', name: 'RED', color: '#e45b5b' },
  { key: 'blue', name: 'BLUE', color: '#5798ed' },
  { key: 'green', name: 'GREEN', color: '#48b77a' }
]
function sharedGroupColorMap() {
  const sharedGroups = [...new Set(faceKeys.map(face => groups[face]))]
    .filter(id => faceKeys.filter(face => groups[face] === id).length >= 2)
  return new Map(sharedGroups.slice(0, 3).map((id, index) => [id, GROUP_PALETTE[index]]))
}
function renderGroupActions() {
  const sharedGroups = [...new Set(faceKeys.map(face => groups[face]))]
    .filter(id => faceKeys.filter(face => groups[face] === id).length >= 2)
  const buttons = document.querySelectorAll('[data-group-color]')
  buttons.forEach((button, index) => {
    const palette = GROUP_PALETTE[index]
    const groupId = sharedGroups[index] || ''
    button.dataset.groupColor = palette.key
    button.classList.toggle('is-used', Boolean(groupId))
    button.classList.toggle('is-selected', Boolean(groupId && [...selectedFaces].some(face => groups[face] === groupId)))
    button.disabled = selectedFaces.size === 0 || (!groupId && sharedGroups.length >= 3)
    button.querySelector('span').textContent = palette.name + (groupId ? ' · change group' : sharedGroups.length >= 3 ? ' · full' : ' · create')
  })
  document.querySelector('#group-selection-count').textContent = selectedFaces.size + (selectedFaces.size === 1 ? ' face selected' : ' faces selected')
}
function assignSelectedFacesToGroup(colorKey) {
  const paletteIndex = GROUP_PALETTE.findIndex(item => item.key === colorKey)
  if (paletteIndex < 0 || !selectedFaces.size) return
  const existingGroups = [...new Set(faceKeys.map(face => groups[face]))]
    .filter(id => faceKeys.filter(face => groups[face] === id).length >= 2)
  let targetId = existingGroups[paletteIndex]
  if (!targetId) {
    if (existingGroups.length >= 3) return
    targetId = 'group-' + colorKey + '-' + Date.now()
    const sourceId = groups[activeFace]
    const canvas = makeCanvas(resolution)
    canvas.getContext('2d').drawImage(groupCanvases[sourceId], 0, 0)
    groupCanvases[targetId] = canvas
  }
  [...selectedFaces].forEach(face => { groups[face] = targetId })
  renderAll()
  scheduleProjectAutosave()
}

function renderCanvas() {
  const canvas = document.querySelector('#texture-canvas')
  const ctx = canvas.getContext('2d')
  canvas.width = resolution
  canvas.height = resolution
  ctx.imageSmoothingEnabled = false
  ctx.clearRect(0, 0, resolution, resolution)
  ctx.drawImage(groupCanvases[activeGroup()], 0, 0)
  canvas.classList.toggle('no-grid', !showGrid)
  document.querySelector('#canvas-size').textContent = resolution + ' × ' + resolution + ' PIXELS'
  document.querySelector('#zoom-label').textContent = '1 px = 1 texel'
  document.querySelector('#active-face-name').textContent = currentAsset && currentAsset.kind !== 'block' && resolveModelLayout(currentAsset).id !== 'boat' ? 'Sprite texture' : (isDoorAsset() ? activeDoorPart.charAt(0).toUpperCase() + activeDoorPart.slice(1) + ' · ' : '') + activeFace.charAt(0).toUpperCase() + activeFace.slice(1) + ' face'
  const groupColors = sharedGroupColorMap()
  const activeColor = groupColors.get(activeGroup())
  document.querySelector('#group-indicator').textContent = activeColor ? activeColor.name + ' GROUP' : 'INDEPENDENT'
  document.querySelector('#group-indicator').style.setProperty('--group-color', activeColor ? activeColor.color : '#87909d')
  const members = faceKeys.filter(face => groups[face] === activeGroup())
  document.querySelector('#group-description').textContent = members.length > 1
    ? members.map(face => face.charAt(0).toUpperCase() + face.slice(1)).join(', ') + ' share this texture.'
    : 'This face has an independent texture.'
  document.querySelector('#split-face').disabled = members.length === 1
  document.querySelector('#split-face').textContent = members.length === 1 ? 'Already independent' : 'Separate this face'
  renderFaceButtons()
  renderGroupActions()
}

function renderFaceButtons() {
  const list = document.querySelector('#face-list')
  list.innerHTML = faceKeys.map(face => {
    const active = face === activeFace ? ' selected' : ''
    const multi = selectedFaces.has(face) ? ' multi-selected' : ''
    const count = faceKeys.filter(item => groups[item] === groups[face]).length
    const color = sharedGroupColorMap().get(groups[face])
    const glyphStyle = color ? ' style="background:' + color.color + '22;color:' + color.color + ';border:1px solid ' + color.color + '66"' : ''
    return '<button class="face-item' + active + multi + '" data-face="' + face + '" type="button" aria-pressed="' + selectedFaces.has(face) + '">' +
      '<span class="face-glyph"' + glyphStyle + '>' + face.charAt(0).toUpperCase() + '</span>' +
      '<span class="face-copy"><strong>' + face.charAt(0).toUpperCase() + face.slice(1) + '</strong><small>' + (count > 1 ? color ? color.name + ' · ' + count + ' faces' : 'Shared · ' + count + ' faces' : 'Independent') + '</small></span>' +
      '<span class="face-arrow">' + (selectedFaces.has(face) ? '✓' : '＋') + '</span></button>'
  }).join('')
  list.querySelectorAll('[data-face]').forEach(button => button.addEventListener('click', event => {
    const face = button.dataset.face
    activeFace = face
    if (event.ctrlKey || event.metaKey || event.shiftKey) {
      if (selectedFaces.has(face)) selectedFaces.delete(face)
      else selectedFaces.add(face)
    } else {
      selectedFaces = new Set([face])
    }
    if (!selectedFaces.size) selectedFaces.add(face)
    renderCanvas()
    scheduleProjectAutosave()
  }))
}

function updatePreviewTextures() {
  if (!materials.length) return
  const order = ['right', 'left', 'top', 'bottom', 'front', 'back']
  if (isDoorAsset() && doorParts) {
    captureActiveDoorPart()
    faceKeys.forEach(face => {
      let canvas = doorPreviewCanvases[face]
      if (!canvas || canvas.width !== resolution || canvas.height !== resolution * 2) {
        canvas = document.createElement('canvas')
        canvas.width = resolution
        canvas.height = resolution * 2
        doorPreviewCanvases[face] = canvas
      }
      const ctx = canvas.getContext('2d')
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      const upper = doorParts.upper.groupCanvases[doorParts.upper.groups[face]]
      const lower = doorParts.lower.groupCanvases[doorParts.lower.groups[face]]
      ctx.drawImage(upper, 0, 0)
      ctx.drawImage(lower, 0, resolution)
    })
  }
  order.forEach((face, index) => {
    const canvas = isDoorAsset() && doorParts ? doorPreviewCanvases[face] : groupCanvases[groups[face]]
    const texture = materials[index].map
    texture.image = canvas
    texture.needsUpdate = true

    // Empty faces get a preview-only dark placeholder. The source canvas stays
    // fully transparent, so exports and game textures are not changed.
    const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data
    let hasPaint = false
    for (let alpha = 3; alpha < pixels.length; alpha += 4) {
      if (pixels[alpha] > 0) {
        hasPaint = true
        break
      }
    }
    materials[index].transparent = hasPaint
    materials[index].color.set(hasPaint ? 0xffffff : 0x252a33)
    materials[index].needsUpdate = true
  })
}

function renderAll() {
  captureActiveDoorPart()
  renderCanvas()
  updatePreviewTextures()
  document.querySelector('#faces-ready').textContent = previewMode === 'sprite' ? '1 / 1' : isDoorAsset() ? '12 / 12' : '6 / 6'
  document.querySelector('#export-size').textContent = resolution + ' × ' + resolution
}

function pixelAt(event) {
  const canvas = document.querySelector('#texture-canvas')
  const rect = canvas.getBoundingClientRect()
  const x = Math.max(0, Math.min(resolution - 1, Math.floor((event.clientX - rect.left) / rect.width * resolution)))
  const y = Math.max(0, Math.min(resolution - 1, Math.floor((event.clientY - rect.top) / rect.height * resolution)))
  return { x, y }
}

function paintAt(event) {
  const { x, y } = pixelAt(event)
  const ctx = groupCanvases[activeGroup()].getContext('2d')
  if (activeTool === 'eyedropper') {
    const pixel = ctx.getImageData(x, y, 1, 1).data
    currentColor = '#' + [...pixel].slice(0, 3).map(value => value.toString(16).padStart(2, '0')).join('')
    document.querySelector('#color-picker').value = currentColor
    document.querySelector('#color-value').textContent = currentColor.toUpperCase()
    setTool('pencil')
    return
  }
  if (activeTool === 'fill') {
    floodFill(ctx, x, y, currentColor)
  } else {
    ctx.fillStyle = activeTool === 'eraser' ? 'rgba(0,0,0,0)' : currentColor
    ctx.clearRect(x, y, 1, 1)
    if (activeTool !== 'eraser') ctx.fillRect(x, y, 1, 1)
  }
  renderCanvas()
  updatePreviewTextures()
  scheduleProjectAutosave()
}

function floodFill(ctx, startX, startY, hex) {
  const image = ctx.getImageData(0, 0, resolution, resolution)
  const data = image.data
  const start = (startY * resolution + startX) * 4
  const target = [...data.slice(start, start + 4)]
  const fill = [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16), 255]
  if (target.every((value, index) => value === fill[index])) return
  const stack = [[startX, startY]]
  const seen = new Uint8Array(resolution * resolution)
  while (stack.length) {
    const [x, y] = stack.pop()
    if (x < 0 || y < 0 || x >= resolution || y >= resolution) continue
    const index = y * resolution + x
    if (seen[index]) continue
    seen[index] = 1
    const offset = index * 4
    if (data[offset] !== target[0] || data[offset + 1] !== target[1] || data[offset + 2] !== target[2] || data[offset + 3] !== target[3]) continue
    data.set(fill, offset)
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1])
  }
  ctx.putImageData(image, 0, 0)
}

function setTool(tool) {
  activeTool = tool
  document.querySelectorAll('[data-tool]').forEach(button => button.classList.toggle('active', button.dataset.tool === tool))
  document.querySelector('#texture-canvas').style.cursor = tool === 'eyedropper' ? 'crosshair' : tool === 'fill' ? 'cell' : 'crosshair'
}

const drawingCanvas = document.querySelector('#texture-canvas')
drawingCanvas.addEventListener('pointerdown', event => {
  event.preventDefault()
  pushHistory()
  isDrawing = true
  drawingCanvas.setPointerCapture(event.pointerId)
  paintAt(event)
})
drawingCanvas.addEventListener('pointermove', event => {
  if (isDrawing && activeTool !== 'fill' && activeTool !== 'eyedropper') paintAt(event)
})
drawingCanvas.addEventListener('pointerup', () => { isDrawing = false })
drawingCanvas.addEventListener('pointercancel', () => { isDrawing = false })

document.querySelectorAll('[data-tool]').forEach(button => button.addEventListener('click', () => setTool(button.dataset.tool)))
document.querySelector('#color-picker').addEventListener('input', event => {
  currentColor = event.target.value
  document.querySelector('#color-value').textContent = currentColor.toUpperCase()
})
document.querySelectorAll('[data-color]').forEach(button => button.addEventListener('click', () => {
  currentColor = button.dataset.color
  document.querySelector('#color-picker').value = currentColor
  document.querySelector('#color-value').textContent = currentColor.toUpperCase()
}))
document.querySelector('#grid-toggle').addEventListener('click', event => {
  showGrid = !showGrid
  event.currentTarget.classList.toggle('is-on', showGrid)
  renderCanvas()
})
document.querySelector('#undo').addEventListener('click', () => {
  const previous = history.pop()
  if (!previous) return
  groupCanvases[previous.id].getContext('2d').putImageData(previous.image, 0, 0)
  renderAll()
  scheduleProjectAutosave()
})
document.querySelector('#clear-texture').addEventListener('click', () => {
  pushHistory()
  groupCanvases[activeGroup()].getContext('2d').clearRect(0, 0, resolution, resolution)
  renderAll()
  scheduleProjectAutosave()
})
document.querySelector('#split-face').addEventListener('click', () => {
  const oldId = activeGroup()
  if (faceKeys.filter(face => groups[face] === oldId).length < 2) return
  const newId = 'face-' + activeFace + '-' + Date.now()
  const clone = makeCanvas(resolution)
  clone.getContext('2d').drawImage(groupCanvases[oldId], 0, 0)
  groupCanvases[newId] = clone
  groups[activeFace] = newId
  renderAll()
  scheduleProjectAutosave()
})
document.querySelectorAll('[data-group-color]').forEach(button => button.addEventListener('click', () => assignSelectedFacesToGroup(button.dataset.groupColor)))
document.querySelector('#clear-face-selection').addEventListener('click', () => {
  selectedFaces = new Set([activeFace])
  renderCanvas()
})

document.querySelector('#resolution').addEventListener('change', event => {
  const next = Number(event.target.value)
  if (!sizeOptions.includes(next) || next === resolution) return
  captureActiveDoorPart()
  const resizeCanvases = canvases => Object.keys(canvases).forEach(id => {
    const resized = makeCanvas(next)
    const ctx = resized.getContext('2d')
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(canvases[id], 0, 0, next, next)
    canvases[id] = resized
  })
  if (doorParts) {
    resizeCanvases(doorParts.upper.groupCanvases)
    resizeCanvases(doorParts.lower.groupCanvases)
    groupCanvases = { ...doorParts[activeDoorPart].groupCanvases }
  } else {
    resizeCanvases(groupCanvases)
  }
  resolution = next
  doorPreviewCanvases = {}
  history = []
  renderAll()
  scheduleProjectAutosave()
})

document.querySelector('#block-name').addEventListener('input', event => {
  document.querySelector('#project-title').textContent = event.target.value || 'Untitled Block'
  document.querySelector('#save-status').textContent = 'Unsaved changes'
  scheduleProjectAutosave()
})
document.querySelector('#block-type').addEventListener('change', event => {
  setupTemplate(event.target.value)
  document.querySelector('#sync-game').disabled = false
  document.querySelector('#sync-game').title = ''
  setPreviewMode('block')
  document.querySelector('#block-name').value = event.target.options[event.target.selectedIndex].text
  document.querySelector('#project-title').textContent = document.querySelector('#block-name').value
  scheduleProjectAutosave()
})

document.querySelector('#import-image').addEventListener('click', () => document.querySelector('#image-input').click())
// Image crop dialog: resize the fixed crop frame, and independently zoom/pan the photo beneath it.
const cropDialog = document.createElement('div')
cropDialog.className = 'crop-dialog'
cropDialog.innerHTML = `
  <section class="crop-window" role="dialog" aria-modal="true" aria-labelledby="crop-title">
    <header class="crop-header">
      <div><span class="eyebrow">IMAGE IMPORT</span><h2 id="crop-title">Choose the texture area</h2></div>
      <button class="icon-button" id="crop-close" type="button" aria-label="Close crop dialog">×</button>
    </header>
    <p class="crop-instructions">Drag the photo to reposition it. Drag a corner handle to resize the crop frame. Zoom changes the photo, not the frame.</p>
    <div class="crop-stage"><canvas id="crop-canvas" width="900" height="600"></canvas></div>
    <div class="crop-zoom"><label for="crop-zoom-slider">PHOTO ZOOM</label><input id="crop-zoom-slider" type="range" min="100" max="400" value="100" step="1"><output id="crop-zoom-value">100%</output></div>
    <footer class="crop-footer">
      <span id="crop-dimensions">Square crop</span>
      <div><button class="button button-quiet" id="crop-cancel" type="button">Cancel</button><button class="button button-primary" id="crop-apply" type="button">Apply crop</button></div>
    </footer>
  </section>`
document.body.appendChild(cropDialog)

let cropImage = null
let cropView = null
let cropSelection = null
let cropDrag = null
let cropZoom = 1
const cropCanvas = cropDialog.querySelector('#crop-canvas')
const cropCtx = cropCanvas.getContext('2d')
const cropHandleSize = 18

function updateCropZoomLimits() {
  if (!cropView || !cropSelection) return
  const slider = cropDialog.querySelector('#crop-zoom-slider')
  // Keep the image large enough to cover the square selection, even when zoomed out.
  const minimumZoom = Math.max(
    cropSelection.size / (cropView.baseScale * (cropImage.naturalWidth || cropImage.width)),
    cropSelection.size / (cropView.baseScale * (cropImage.naturalHeight || cropImage.height))
  )
  slider.min = String(Math.max(1, Math.ceil(minimumZoom * 100)))
  slider.max = '1000'
  if (cropZoom < minimumZoom) {
    const ratio = minimumZoom / cropZoom
    const centerX = cropView.x + cropView.width / 2
    const centerY = cropView.y + cropView.height / 2
    cropView.width *= ratio
    cropView.height *= ratio
    cropView.scale *= ratio
    cropView.x = centerX - cropView.width / 2
    cropView.y = centerY - cropView.height / 2
    cropZoom = minimumZoom
  }
  slider.value = String(Math.round(cropZoom * 100))
  cropDialog.querySelector('#crop-zoom-value').textContent = Math.round(cropZoom * 100) + '%'
}
function clampPhotoToFrame() {
  if (!cropView || !cropSelection) return
  const v = cropView, s = cropSelection
  const minX = s.x + s.size - v.width
  const maxX = s.x
  const minY = s.y + s.size - v.height
  const maxY = s.y
  v.x = Math.max(minX, Math.min(v.x, maxX))
  v.y = Math.max(minY, Math.min(v.y, maxY))
}
function drawCropPreview() {
  if (!cropImage || !cropView) return
  cropCtx.clearRect(0, 0, cropCanvas.width, cropCanvas.height)
  cropCtx.fillStyle = '#111419'
  cropCtx.fillRect(0, 0, cropCanvas.width, cropCanvas.height)
  cropCtx.drawImage(cropImage, cropView.x, cropView.y, cropView.width, cropView.height)
  const s = cropSelection
  cropCtx.fillStyle = 'rgba(0,0,0,.62)'
  cropCtx.fillRect(0, 0, cropCanvas.width, cropCanvas.height)
  cropCtx.clearRect(s.x, s.y, s.size, s.size)
  cropCtx.drawImage(cropImage,
    (s.x - cropView.x) / cropView.scale, (s.y - cropView.y) / cropView.scale,
    s.size / cropView.scale, s.size / cropView.scale,
    s.x, s.y, s.size, s.size)
  cropCtx.strokeStyle = '#c5ef7b'
  cropCtx.lineWidth = 3
  cropCtx.strokeRect(s.x + 1.5, s.y + 1.5, s.size - 3, s.size - 3)
  cropCtx.fillStyle = '#c5ef7b'
  ;[[s.x,s.y],[s.x+s.size,s.y],[s.x,s.y+s.size],[s.x+s.size,s.y+s.size]].forEach(([x,y]) => {
    cropCtx.fillRect(x - cropHandleSize/2, y - cropHandleSize/2, cropHandleSize, cropHandleSize)
  })
  cropDialog.querySelector('#crop-dimensions').textContent =
    Math.round(s.size / cropView.scale) + ' × ' + Math.round(s.size / cropView.scale) + ' source pixels'
}
function openCropDialog(image) {
  cropImage = image
  cropZoom = 1
  const baseScale = Math.max(cropCanvas.width / image.width, cropCanvas.height / image.height)
  const scale = baseScale
  const width = image.width * scale
  const height = image.height * scale
  cropSelection = { x: (cropCanvas.width - 420) / 2, y: (cropCanvas.height - 420) / 2, size: 420 }
  cropView = { x: (cropCanvas.width - width) / 2, y: (cropCanvas.height - height) / 2, width, height, scale, baseScale }
  updateCropZoomLimits()
  clampPhotoToFrame()
  cropDialog.classList.add('is-open')
  drawCropPreview()
}
function closeCropDialog() {
  cropDialog.classList.remove('is-open')
  cropImage = null
  cropSelection = null
  cropView = null
  cropDrag = null
}
function cropPoint(event) {
  const rect = cropCanvas.getBoundingClientRect()
  return { x: (event.clientX - rect.left) / rect.width * cropCanvas.width, y: (event.clientY - rect.top) / rect.height * cropCanvas.height }
}
function cropCornerAt(p) {
  const s = cropSelection
  const corners = [
    { name: 'nw', x: s.x, y: s.y }, { name: 'ne', x: s.x+s.size, y: s.y },
    { name: 'sw', x: s.x, y: s.y+s.size }, { name: 'se', x: s.x+s.size, y: s.y+s.size }
  ]
  return corners.find(c => Math.abs(p.x-c.x) <= cropHandleSize && Math.abs(p.y-c.y) <= cropHandleSize)?.name
}
cropCanvas.addEventListener('pointerdown', event => {
  if (!cropSelection || !cropView) return
  const p = cropPoint(event)
  const corner = cropCornerAt(p)
  const s = cropSelection
  const inside = p.x >= s.x && p.x <= s.x+s.size && p.y >= s.y && p.y <= s.y+s.size
  if (corner) {
    cropDrag = { mode: 'resize', corner, startX: p.x, startY: p.y, original: { ...s } }
  } else if (inside) {
    cropDrag = { mode: 'selection', startX: p.x, startY: p.y, originalX: s.x, originalY: s.y }
  } else {
    cropDrag = { mode: 'photo', startX: p.x, startY: p.y, originalX: cropView.x, originalY: cropView.y }
  }
  cropCanvas.setPointerCapture(event.pointerId)
})
cropCanvas.addEventListener('pointermove', event => {
  if (!cropDrag || !cropSelection || !cropView) return
  const p = cropPoint(event), d = cropDrag
  if (d.mode === 'photo') {
    cropView.x = d.originalX + p.x - d.startX
    cropView.y = d.originalY + p.y - d.startY
    clampPhotoToFrame()
  } else if (d.mode === 'selection') {
    cropSelection.x = Math.max(0, Math.min(cropCanvas.width - cropSelection.size, d.originalX + p.x - d.startX))
    cropSelection.y = Math.max(0, Math.min(cropCanvas.height - cropSelection.size, d.originalY + p.y - d.startY))
    clampPhotoToFrame()
  } else {
    const o = d.original
    let size
    if (d.corner === 'se') size = Math.max(48, Math.min(o.size + Math.max(p.x-d.startX,p.y-d.startY), 560))
    if (d.corner === 'nw') size = Math.max(48, Math.min(o.size + Math.max(d.startX-p.x,d.startY-p.y), 560))
    if (d.corner === 'ne') size = Math.max(48, Math.min(o.size + Math.max(p.x-d.startX,d.startY-p.y), 560))
    if (d.corner === 'sw') size = Math.max(48, Math.min(o.size + Math.max(d.startX-p.x,p.y-d.startY), 560))
    if (d.corner === 'se') { cropSelection.x=o.x; cropSelection.y=o.y }
    if (d.corner === 'nw') { cropSelection.x=o.x+o.size-size; cropSelection.y=o.y+o.size-size }
    if (d.corner === 'ne') { cropSelection.x=o.x; cropSelection.y=o.y+o.size-size }
    if (d.corner === 'sw') { cropSelection.x=o.x+o.size-size; cropSelection.y=o.y }
    cropSelection.size = size
    cropSelection.x = Math.max(0, Math.min(cropCanvas.width-size, cropSelection.x))
    cropSelection.y = Math.max(0, Math.min(cropCanvas.height-size, cropSelection.y))
    updateCropZoomLimits()
    clampPhotoToFrame()
  }
  drawCropPreview()
})
cropCanvas.addEventListener('pointerup', () => { cropDrag = null })
cropCanvas.addEventListener('pointercancel', () => { cropDrag = null })
cropDialog.querySelector('#crop-zoom-slider').addEventListener('input', event => {
  if (!cropView) return
  const nextZoom = Math.max(Number(event.target.min), Math.min(Number(event.target.max), Number(event.target.value))) / 100
  const centerX = cropView.x + cropView.width / 2
  const centerY = cropView.y + cropView.height / 2
  const ratio = nextZoom / cropZoom
  cropView.width *= ratio
  cropView.height *= ratio
  cropView.scale *= ratio
  cropView.x = centerX - cropView.width / 2
  cropView.y = centerY - cropView.height / 2
  cropZoom = nextZoom
  clampPhotoToFrame()
  cropDialog.querySelector('#crop-zoom-value').textContent = Math.round(cropZoom*100) + '%'
  drawCropPreview()
})
cropDialog.querySelector('#crop-close').addEventListener('click', closeCropDialog)
cropDialog.querySelector('#crop-cancel').addEventListener('click', closeCropDialog)
cropDialog.addEventListener('click', event => { if (event.target === cropDialog) closeCropDialog() })
cropDialog.querySelector('#crop-apply').addEventListener('click', () => {
  if (!cropImage || !cropSelection || !cropView) return
  const s = cropSelection
  const sourceX = (s.x - cropView.x) / cropView.scale
  const sourceY = (s.y - cropView.y) / cropView.scale
  const sourceSize = s.size / cropView.scale
  pushHistory()
  const canvas = groupCanvases[activeGroup()]
  const ctx = canvas.getContext('2d')
  // Resample explicitly from source pixel centres. This avoids browser
  // interpolation, keeps alpha values intact, and prevents edge-colour bleed.
  const sourceCanvas = document.createElement('canvas')
  sourceCanvas.width = cropImage.naturalWidth || cropImage.width
  sourceCanvas.height = cropImage.naturalHeight || cropImage.height
  const sourceContext = sourceCanvas.getContext('2d', { willReadFrequently: true })
  sourceContext.clearRect(0, 0, sourceCanvas.width, sourceCanvas.height)
  sourceContext.drawImage(cropImage, 0, 0)
  const sourcePixels = sourceContext.getImageData(0, 0, sourceCanvas.width, sourceCanvas.height)
  const output = new ImageData(resolution, resolution)
  for (let y = 0; y < resolution; y++) {
    const sampleY = Math.max(0, Math.min(sourceCanvas.height - 1,
      Math.floor(sourceY + (y + 0.5) * sourceSize / resolution)))
    for (let x = 0; x < resolution; x++) {
      const sampleX = Math.max(0, Math.min(sourceCanvas.width - 1,
        Math.floor(sourceX + (x + 0.5) * sourceSize / resolution)))
      const sourceIndex = (sampleY * sourceCanvas.width + sampleX) * 4
      const targetIndex = (y * resolution + x) * 4
      output.data[targetIndex] = sourcePixels.data[sourceIndex]
      output.data[targetIndex + 1] = sourcePixels.data[sourceIndex + 1]
      output.data[targetIndex + 2] = sourcePixels.data[sourceIndex + 2]
      output.data[targetIndex + 3] = sourcePixels.data[sourceIndex + 3]
    }
  }
  ctx.clearRect(0, 0, resolution, resolution)
  ctx.putImageData(output, 0, 0)
  closeCropDialog()
  renderAll()
  document.querySelector('#save-status').textContent = 'Unsaved changes'
  scheduleProjectAutosave()
})

document.querySelector('#image-input').addEventListener('change', event => {
  const file = event.target.files?.[0]
  if (!file) return
  const url = URL.createObjectURL(file)
  const image = new Image()
  image.onload = () => {
    URL.revokeObjectURL(url)
    openCropDialog(image)
    event.target.value = ''
  }
  image.onerror = () => { URL.revokeObjectURL(url); alert('That image could not be opened.') }
  image.src = url
})

function serializeDoorPart(part) {
  const partData = doorParts?.[part]
  if (!partData) return null
  const textures = {}
  for (const id of new Set(Object.values(partData.groups))) {
    const pixels = partData.groupCanvases[id].getContext('2d').getImageData(0, 0, resolution, resolution).data
    textures[id] = Array.from(pixels)
  }
  return { groups: { ...partData.groups }, textures }
}
function projectData() {
  captureActiveDoorPart()
  const unique = [...new Set(Object.values(groups))]
  const textures = {}
  unique.forEach(id => {
    const data = groupCanvases[id].getContext('2d').getImageData(0, 0, resolution, resolution).data
    textures[id] = Array.from(data)
  })
  return { app: 'Magicraft Texture Studio', version: 1, name: document.querySelector('#block-name').value, resolution, activeFace, groups, textures, activeDoorPart, doorParts: isDoorAsset() && doorParts ? { upper: serializeDoorPart('upper'), lower: serializeDoorPart('lower') } : null, asset: currentAsset ? { id: currentAsset.id, name: currentAsset.name, kind: currentAsset.kind, category: currentAsset.category, layout: currentAsset.layout, modelLayoutId: resolveModelLayout(currentAsset).id, custom: Boolean(currentAsset.custom) } : null }
}

function validateProjectData(data) {
  if (!data || data.app !== 'Magicraft Texture Studio' || !sizeOptions.includes(data.resolution)) {
    throw new Error('Not a supported Texture Studio project')
  }
  if (!data.groups || typeof data.groups !== 'object' || Array.isArray(data.groups) ||
      !data.textures || typeof data.textures !== 'object' || Array.isArray(data.textures)) {
    throw new Error('Project texture data is missing')
  }
  const ids = new Set()
  for (const face of faceKeys) {
    const id = data.groups[face]
    if (typeof id !== 'string' || !Object.prototype.hasOwnProperty.call(data.textures, id)) {
      throw new Error('Project is missing the ' + face + ' face')
    }
    ids.add(id)
  }
  const expectedLength = data.resolution * data.resolution * 4
  for (const id of ids) {
    const pixels = data.textures[id]
    if (!Array.isArray(pixels) || pixels.length !== expectedLength ||
        pixels.some(value => !Number.isInteger(value) || value < 0 || value > 255)) {
      throw new Error('Texture data is incomplete or invalid')
    }
  }
  if (data.doorParts != null) {
    for (const part of ['upper', 'lower']) {
      const source = data.doorParts[part]
      if (!source || !source.groups || !source.textures) throw new Error('Door project is missing its ' + part + ' half')
      for (const face of faceKeys) {
        const id = source.groups[face]
        if (typeof id !== 'string' || !Array.isArray(source.textures[id]) || source.textures[id].length !== expectedLength ||
            source.textures[id].some(value => !Number.isInteger(value) || value < 0 || value > 255)) {
          throw new Error('Door ' + part + ' texture data is incomplete')
        }
      }
    }
  }
  return data
}

function applyProjectData(data) {
  validateProjectData(data)
  const nextCanvases = {}
  for (const id of new Set(Object.values(data.groups))) {
    const canvas = makeCanvas(data.resolution)
    const image = new ImageData(new Uint8ClampedArray(data.textures[id]), data.resolution, data.resolution)
    canvas.getContext('2d').putImageData(image, 0, 0)
    nextCanvases[id] = canvas
  }

  resolution = data.resolution
  activeFace = faceKeys.includes(data.activeFace) ? data.activeFace : 'top'
  groups = { ...data.groups }
  groupCanvases = nextCanvases
  history = []
  document.querySelector('#resolution').value = String(resolution)
  document.querySelector('#block-name').value = data.name || 'Untitled Asset'
  document.querySelector('#project-title').textContent = data.name || 'Untitled Asset'
  currentAsset = data.asset && typeof data.asset === 'object' ? { ...data.asset } : null
  if (currentAsset) currentAsset.modelLayoutId = resolveModelLayout(currentAsset).id
  doorParts = null
  if (isDoorAsset() && data.doorParts?.upper && data.doorParts?.lower) {
    const restorePart = part => {
      const source = data.doorParts[part], canvases = {}
      for (const id of new Set(Object.values(source.groups))) {
        const canvas = makeCanvas(data.resolution)
        canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(source.textures[id]), data.resolution, data.resolution), 0, 0)
        canvases[id] = canvas
      }
      return { groups: { ...source.groups }, groupCanvases: canvases }
    }
    doorParts = { upper: restorePart('upper'), lower: restorePart('lower') }
    activeDoorPart = data.activeDoorPart === 'upper' ? 'upper' : 'lower'
    groups = { ...doorParts[activeDoorPart].groups }
    groupCanvases = { ...doorParts[activeDoorPart].groupCanvases }
  } else if (isDoorAsset()) {
    setupDoorParts()
  }
  renderDoorPartControls()
  const isSpriteAsset = currentAsset && currentAsset.kind !== 'block' && resolveModelLayout(currentAsset).id !== 'boat'
  previewMode = isSpriteAsset ? 'sprite' : 'block'
  app.classList.toggle('sprite-mode', Boolean(isSpriteAsset))
  renderAll()
  setPreviewMode(previewMode)
  document.querySelector('#preview-title').textContent = isSpriteAsset ? '2D sprite' : resolveModelLayout(currentAsset).id === 'boat' ? '3D boat' : '3D block'
  updateSyncAvailability(currentAsset, true)
  document.querySelector('#save-status').textContent = 'Project restored'
}

function saveProjectAutosaveNow() {
  if (autosaveBlocked || !autosaveDirty) return false
  if (!Object.keys(groupCanvases).length || faceKeys.some(face => !groups[face] || !groupCanvases[groups[face]])) return false
  try {
    const snapshot = { ...projectData(), autosavedAt: new Date().toISOString() }
    const serialized = JSON.stringify(snapshot)
    localStorage.setItem(PROJECT_AUTOSAVE_KEY, serialized)
    localStorage.setItem(assetAutosaveKey(snapshot.asset?.id), serialized)
    autosaveDirty = false
    document.querySelector('#save-status').textContent = 'Autosaved locally'
    return true
  } catch (error) {
    console.warn('Project autosave failed:', error)
    document.querySelector('#save-status').textContent = 'Autosave unavailable'
    return false
  }
}

function scheduleProjectAutosave() {
  autosaveBlocked = false
  autosaveDirty = true
  if (autosaveTimer) clearTimeout(autosaveTimer)
  document.querySelector('#save-status').textContent = 'Saving locally…'
  autosaveTimer = setTimeout(() => {
    autosaveTimer = null
    saveProjectAutosaveNow()
  }, 300)
}

function restoreAutosavedProject() {
  let saved
  try {
    const raw = localStorage.getItem(PROJECT_AUTOSAVE_KEY)
    if (!raw) return false
    saved = JSON.parse(raw)
    applyProjectData(saved)
    autosaveDirty = false
    autosaveBlocked = false
    document.querySelector('#save-status').textContent = 'Restored autosave'
    return true
  } catch (error) {
    autosaveBlocked = true
    console.warn('Could not restore the local project autosave:', error)
    document.querySelector('#save-status').textContent = 'Autosave recovery failed'
    return false
  }
}

window.addEventListener('pagehide', () => {
  if (autosaveTimer) {
    clearTimeout(autosaveTimer)
    autosaveTimer = null
  }
  saveProjectAutosaveNow()
})

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
document.querySelector('#save-project').addEventListener('click', () => {
  const data = projectData()
  autosaveBlocked = false
  autosaveDirty = true
  const locallySaved = saveProjectAutosaveNow()
  downloadBlob(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), (data.name || 'block').toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.mtexture.json')
  document.querySelector('#save-status').textContent = locallySaved ? 'Project exported · autosaved' : 'Project exported · local save unavailable'
})
document.querySelector('#open-project').addEventListener('click', () => document.querySelector('#project-input').click())
document.querySelector('#project-input').addEventListener('change', async event => {
  const file = event.target.files?.[0]
  if (!file) return
  try {
    const data = validateProjectData(JSON.parse(await file.text()))
    applyProjectData(data)
    document.querySelector('#save-status').textContent = 'Project opened'
    scheduleProjectAutosave()
  } catch (error) {
    alert('Could not open project: ' + error.message)
  } finally {
    event.target.value = ''
  }
})

function exportFace(face, part = activeDoorPart) {
  const source = isDoorAsset() && doorParts ? doorParts[part] : { groups, groupCanvases }
  const id = source.groups[face]
  source.groupCanvases[id].toBlob(blob => {
    if (blob) {
      const half = isDoorAsset() ? '-' + part : ''
      downloadBlob(blob, (document.querySelector('#block-name').value || 'block').toLowerCase().replace(/[^a-z0-9]+/g, '-') + half + '-' + face + '.png')
    }
  }, 'image/png')
}
document.querySelector('#export-current').addEventListener('click', () => exportFace(activeFace))
document.querySelector('#export-all').addEventListener('click', () => {
  if (previewMode === 'sprite') { exportFace('top'); return }
  if (isDoorAsset() && doorParts) {
    ;['upper', 'lower'].forEach((part, partIndex) => faceKeys.forEach((face, index) =>
      setTimeout(() => exportFace(face, part), (partIndex * faceKeys.length + index) * 180)))
    return
  }
  faceKeys.forEach((face, index) => setTimeout(() => exportFace(face), index * 180))
})

async function syncToMagicraft() {
  const button = document.querySelector('#sync-game')
  if (button.disabled || (currentAsset && currentAsset.kind !== 'block')) return
  const status = document.querySelector('#save-status')
  const blockId = document.querySelector('#game-block-id').value
  const blockName = document.querySelector('#block-name').value || blockId
  captureActiveDoorPart()
  const faces = Object.fromEntries(faceKeys.map(face => [
    face,
    groupCanvases[groups[face]].toDataURL('image/png')
  ]))
  const doorTextureParts = isDoorAsset() && doorParts
    ? Object.fromEntries(['upper', 'lower'].map(part => [part, Object.fromEntries(faceKeys.map(face => [
        face,
        doorParts[part].groupCanvases[doorParts[part].groups[face]].toDataURL('image/png')
      ]))]))
    : undefined
  button.disabled = true
  button.textContent = 'Syncing…'
  try {
    const response = await fetch('http://127.0.0.1:5174/api/texture-library/block', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ blockId, blockName, resolution, faces, doorParts: doorTextureParts })
    })
    const result = await response.json()
    if (!response.ok || !result.ok) throw new Error(result.error || 'The game bridge rejected this texture.')
    status.textContent = 'Synced to Magicraft'
  } catch (error) {
    status.textContent = 'Sync failed'
    alert('Could not sync to Magicraft. Start the game texture bridge first with: npm run texture-bridge\n\n' + error.message)
  } finally {
    button.disabled = false
    button.innerHTML = 'Sync to Magicraft'
  }
}
document.querySelector('#sync-game').addEventListener('click', syncToMagicraft)


function init3D() {
  const host = document.querySelector('#preview3d')
  try {
    scene = new THREE.Scene()
    scene.background = new THREE.Color('#171a20')
    camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100)
    camera.position.set(4.2, 3.2, 5.2)
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.setSize(host.clientWidth, host.clientHeight)
    host.innerHTML = ''
    host.appendChild(renderer.domElement)
    controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.target.set(0, 0, 0)
    scene.add(new THREE.HemisphereLight(0xffffff, 0x50505c, 2.1))
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2)
    keyLight.position.set(4, 6, 5)
    scene.add(keyLight)
    const order = ['right', 'left', 'top', 'bottom', 'front', 'back']
    materials = order.map(face => {
      const texture = new THREE.CanvasTexture(groupCanvases[groups[face]])
      texture.magFilter = THREE.NearestFilter
      texture.minFilter = THREE.NearestFilter
      texture.colorSpace = THREE.SRGBColorSpace
      return new THREE.MeshStandardMaterial({ map: texture, color: 0x252a33, roughness: 1, metalness: 0, transparent: false, alphaTest: 0.5 })
    })
    cube = new THREE.Mesh(createModelGeometry(THREE, resolveModelLayout(currentAsset).id, currentAsset), materials)
    scene.add(cube)
    updatePreviewTextures()
    if (previewMode === 'sprite') setPreviewMode('sprite')
    const resize = () => {
      const width = host.clientWidth
      const height = host.clientHeight
      if (!width || !height) return
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      renderer.setSize(width, height)
    }
    new ResizeObserver(resize).observe(host)
    renderer.setAnimationLoop(() => {
      controls.update()
      renderer.render(scene, camera)
    })
  } catch (error) {
    host.innerHTML = '<div class="preview-error"><strong>3D preview unavailable</strong><span>Your 2D editor still works. This browser could not create a WebGL preview.</span></div>'
    console.warn('3D preview unavailable:', error)
  }
}
document.querySelector('#reset-view').addEventListener('click', () => {
  if (!camera || !controls) return
  camera.position.set(isDoorAsset() ? 4.2 : 3.4, isDoorAsset() ? 3.2 : 2.7, isDoorAsset() ? 5.2 : 4.2)
  controls.target.set(0, 0, 0)
  controls.update()
})

document.addEventListener('keydown', event => {
  if (['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement.tagName)) return
  const keys = { p: 'pencil', e: 'eraser', g: 'fill', i: 'eyedropper' }
  if (keys[event.key.toLowerCase()]) setTool(keys[event.key.toLowerCase()])
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') document.querySelector('#undo').click()
})

if (!restoreAutosavedProject()) setupTemplate('grass')
init3D()
