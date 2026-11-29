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
  if (/_fence_gate$/.test(name)) return MODEL_LAYOUTS.fenceGate;
  if (/_fence$/.test(name)) return MODEL_LAYOUTS.fence;
  if (/_door$/.test(name)) return MODEL_LAYOUTS.door;
  if (asset?.layout === 'cube6') return MODEL_LAYOUTS.cube6;
  if (asset?.layout === 'sprite') return MODEL_LAYOUTS.sprite;
  if (asset?.layout === 'model') return MODEL_LAYOUTS.genericModel;
  return MODEL_LAYOUTS.cube6;
}

export function getModelLayoutById(id) {
  return Object.values(MODEL_LAYOUTS).find(layout => layout.id === id) || null;
}
