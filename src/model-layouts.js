// Model-aware texture layout definitions for Magicraft Texture Studio.
// This module describes editor/model requirements; geometry and import rendering
// are implemented by the later model-specific stages.

const FACE_KEYS = ['top', 'bottom', 'front', 'back', 'left', 'right'];

export const MODEL_LAYOUTS = Object.freeze({
  cube6: Object.freeze({
    id: 'cube6',
    kind: 'single-block',
    editor: 'six-face',
    geometry: 'cube',
    projection: 'face-local',
    regions: FACE_KEYS
  }),
  slab: Object.freeze({
    id: 'slab',
    kind: 'single-block',
    editor: 'six-face',
    geometry: 'half-block',
    projection: 'full-block-space',
    regions: FACE_KEYS
  }),
  stairs: Object.freeze({
    id: 'stairs',
    kind: 'single-block',
    editor: 'six-face',
    geometry: 'staircase',
    projection: 'full-block-space',
    regions: FACE_KEYS
  }),
  fence: Object.freeze({
    id: 'fence',
    kind: 'component-model',
    editor: 'component-regions',
    geometry: 'fence-components',
    projection: 'component-uv',
    regions: ['post', 'rail'],
    reusableTextureSource: 'planks'
  }),
  fenceGate: Object.freeze({
    id: 'fence-gate',
    kind: 'component-model',
    editor: 'component-regions',
    geometry: 'fence-gate-components',
    projection: 'component-uv',
    regions: ['post', 'rail']
  }),
  door: Object.freeze({
    id: 'door',
    kind: 'multi-part',
    editor: 'multi-part-regions',
    geometry: 'two-part-door',
    projection: 'part-local',
    parts: ['upper', 'lower'],
    regionsPerPart: FACE_KEYS,
    import: Object.freeze({
      mode: 'split-image',
      axis: 'y',
      order: ['upper', 'lower'],
      split: 0.5,
      targetRegion: 'front'
    })
  }),
  boat: Object.freeze({
    id: 'boat',
    kind: 'multi-component',
    editor: 'component-regions',
    geometry: 'boat-components',
    projection: 'component-uv',
    regions: ['hull', 'seat', 'left-oar', 'right-oar'],
    import: Object.freeze({
      mode: 'manual-region-assignment'
    })
  }),

  trapdoor: Object.freeze({
    id: 'trapdoor', kind: 'single-block', editor: 'six-face',
    geometry: 'thin-panel', projection: 'full-block-space',
    regions: FACE_KEYS, states: ['closed-horizontal', 'open-vertical']
  }),
  sign: Object.freeze({
    id: 'sign', kind: 'multi-part', editor: 'component-regions',
    geometry: 'sign-and-post', projection: 'component-uv',
    regions: ['front-board', 'back-board', 'board-edges', 'post']
  }),
  hangingSign: Object.freeze({
    id: 'hanging-sign', kind: 'multi-component', editor: 'component-regions',
    geometry: 'hanging-sign-and-chains', projection: 'component-uv',
    regions: ['front-board', 'back-board', 'board-edges', 'chains', 'supports']
  }),
  torch: Object.freeze({
    id: 'torch', kind: 'component-model', editor: 'component-regions',
    geometry: 'torch-stick-and-flame', projection: 'component-uv',
    regions: ['stick', 'top']
  }),
  wallTorch: Object.freeze({
    id: 'wall-torch', kind: 'component-model', editor: 'component-regions',
    geometry: 'wall-mounted-torch', projection: 'component-uv',
    regions: ['stick', 'top']
  }),
  button: Object.freeze({
    id: 'button', kind: 'single-block', editor: 'six-face',
    geometry: 'thin-mounted-button', projection: 'full-block-space', regions: FACE_KEYS
  }),
  pressurePlate: Object.freeze({
    id: 'pressure-plate', kind: 'single-block', editor: 'six-face',
    geometry: 'thin-floor-plate', projection: 'full-block-space', regions: FACE_KEYS
  }),
  pane: Object.freeze({
    id: 'pane', kind: 'component-model', editor: 'component-regions',
    geometry: 'thin-connected-pane', projection: 'component-uv',
    regions: ['panel', 'edges'], supportsConnections: true
  }),
  wall: Object.freeze({
    id: 'wall', kind: 'component-model', editor: 'component-regions',
    geometry: 'connected-wall', projection: 'component-uv',
    regions: ['post', 'straight', 'inner-corner', 'outer-corner'], supportsConnections: true
  }),
  rail: Object.freeze({
    id: 'rail', kind: 'component-model', editor: 'component-regions',
    geometry: 'track-segments', projection: 'component-uv',
    regions: ['rail', 'ties'], supportsConnections: true
  }),
  ladder: Object.freeze({
    id: 'ladder', kind: 'component-model', editor: 'component-regions',
    geometry: 'wall-mounted-ladder', projection: 'component-uv',
    regions: ['side-rails', 'rungs']
  }),
  lever: Object.freeze({
    id: 'lever', kind: 'component-model', editor: 'component-regions',
    geometry: 'lever-base-and-handle', projection: 'component-uv',
    regions: ['base', 'handle']
  }),
  chain: Object.freeze({
    id: 'chain', kind: 'component-model', editor: 'component-regions',
    geometry: 'hanging-chain', projection: 'component-uv',
    regions: ['links']
  }),
  lantern: Object.freeze({
    id: 'lantern', kind: 'component-model', editor: 'component-regions',
    geometry: 'lantern-frame-and-core', projection: 'component-uv',
    regions: ['frame', 'glass', 'top', 'base']
  }),
  candle: Object.freeze({
    id: 'candle', kind: 'component-model', editor: 'component-regions',
    geometry: 'candle-wax-and-wick', projection: 'component-uv',
    regions: ['wax', 'wick']
  }),
  banner: Object.freeze({
    id: 'banner', kind: 'multi-part', editor: 'component-regions',
    geometry: 'banner-and-support', projection: 'component-uv',
    regions: ['cloth-front', 'cloth-back', 'cloth-edges', 'support']
  }),
  bed: Object.freeze({
    id: 'bed', kind: 'multi-part', editor: 'component-regions',
    geometry: 'bed-frame', projection: 'component-uv',
    parts: ['head', 'foot', 'frame'],
    regions: ['top', 'sides', 'ends', 'legs']
  }),
  campfire: Object.freeze({
    id: 'campfire', kind: 'multi-component', editor: 'component-regions',
    geometry: 'campfire-logs-and-flame', projection: 'component-uv',
    regions: ['logs', 'embers', 'flame']
  }),
  bell: Object.freeze({
    id: 'bell', kind: 'component-model', editor: 'component-regions',
    geometry: 'bell-and-support', projection: 'component-uv',
    regions: ['bell-body', 'rim', 'clapper', 'support']
  }),
  chest: Object.freeze({
    id: 'chest', kind: 'component-model', editor: 'component-regions',
    geometry: 'chest-body-and-lid', projection: 'component-uv',
    regions: ['body', 'lid', 'rim', 'lock']
  }),
  shelf: Object.freeze({
    id: 'shelf', kind: 'component-model', editor: 'component-regions',
    geometry: 'shelf-slats-and-supports', projection: 'component-uv',
    regions: ['top', 'front-edge', 'supports']
  }),
  scaffolding: Object.freeze({
    id: 'scaffolding', kind: 'component-model', editor: 'component-regions',
    geometry: 'scaffolding-frame', projection: 'component-uv',
    regions: ['poles', 'cross-braces', 'platform'], supportsConnections: true
  }),
  workstation: Object.freeze({
    id: 'workstation', kind: 'component-model', editor: 'component-regions',
    geometry: 'workstation-model', projection: 'component-uv',
    regions: ['top', 'base', 'legs', 'details']
  }),
  genericModel: Object.freeze({
    id: 'generic-model',
    kind: 'component-model',
    editor: 'component-regions',
    geometry: 'model-defined',
    projection: 'component-uv',
    regions: []
  }),
  sprite: Object.freeze({
    id: 'sprite',
    kind: 'sprite',
    editor: 'sprite',
    geometry: 'plane',
    projection: 'sprite-uv',
    regions: ['sprite']
  })
});

function normalizedAssetName(asset) {
  return String(asset?.name || asset?.id || '')
    .toLowerCase()
    .replace(/^minecraft:/, '')
    .replace(/^custom:/, '');
}

export function resolveModelLayout(asset) {
  const name = normalizedAssetName(asset);

  // Boats are item assets in the catalogue, but need a component model editor.
  if (/(?:^|_)boat$/.test(name) || name.endsWith('_chest_boat')) {
    return MODEL_LAYOUTS.boat;
  }
  if (asset?.kind !== 'block') {
    return MODEL_LAYOUTS.sprite;
  }
  if (/_stairs$/.test(name)) return MODEL_LAYOUTS.stairs;
  if (/_slab$/.test(name)) return MODEL_LAYOUTS.slab;
  if (/_trapdoor$/.test(name)) return MODEL_LAYOUTS.trapdoor;
  if (/_fence_gate$/.test(name)) return MODEL_LAYOUTS.fenceGate;
  if (/_fence$/.test(name)) return MODEL_LAYOUTS.fence;
  if (/_wall_hanging_sign$/.test(name) || /_hanging_sign$/.test(name)) return MODEL_LAYOUTS.hangingSign;
  if (/_wall_sign$/.test(name) || /_sign$/.test(name)) return MODEL_LAYOUTS.sign;
  if (name === 'wall_torch' || /_wall_torch$/.test(name)) return MODEL_LAYOUTS.wallTorch;
  if (name === 'torch' || /_torch$/.test(name)) return MODEL_LAYOUTS.torch;
  if (/_button$/.test(name)) return MODEL_LAYOUTS.button;
  if (/_pressure_plate$/.test(name)) return MODEL_LAYOUTS.pressurePlate;
  if (/_stained_glass_pane$/.test(name) || name === 'glass_pane') return MODEL_LAYOUTS.pane;
  if (/_wall$/.test(name)) return MODEL_LAYOUTS.wall;
  if (name === 'rail' || /_rail$/.test(name)) return MODEL_LAYOUTS.rail;
  if (name === 'ladder') return MODEL_LAYOUTS.ladder;
  if (name === 'lever') return MODEL_LAYOUTS.lever;
  if (/_chain$/.test(name) || name === 'chain') return MODEL_LAYOUTS.chain;
  if (/_lantern$/.test(name)) return MODEL_LAYOUTS.lantern;
  if (/_candle$/.test(name)) return MODEL_LAYOUTS.candle;
  if (/_banner$/.test(name)) return MODEL_LAYOUTS.banner;
  if (/_bed$/.test(name)) return MODEL_LAYOUTS.bed;
  if (name.includes('campfire')) return MODEL_LAYOUTS.campfire;
  if (name === 'bell') return MODEL_LAYOUTS.bell;
  if (/_chest$/.test(name) || name === 'chest') return MODEL_LAYOUTS.chest;
  if (/_shelf$/.test(name)) return MODEL_LAYOUTS.shelf;
  if (name === 'scaffolding') return MODEL_LAYOUTS.scaffolding;
  if (['crafting_table','furnace','blast_furnace','smoker','lectern','grindstone','smithing_table','cartography_table','fletching_table','loom','stonecutter'].includes(name)) return MODEL_LAYOUTS.workstation;
  if (/_door$/.test(name)) return MODEL_LAYOUTS.door;
  if (asset?.layout === 'cube6') return MODEL_LAYOUTS.cube6;
  if (asset?.layout === 'sprite') return MODEL_LAYOUTS.sprite;
  if (asset?.layout === 'model') return MODEL_LAYOUTS.genericModel;
  return MODEL_LAYOUTS.cube6;
}

export function getModelLayoutById(id) {
  return Object.values(MODEL_LAYOUTS).find(layout => layout.id === id) || null;
}
