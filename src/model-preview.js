// Model-specific preview geometry with UVs projected in the original full-block space.
// Coordinates use a 2x2x2 block from -1 to +1 on each axis.
const FACE_MATERIAL_INDEX = Object.freeze({
  right: 0,
  left: 1,
  top: 2,
  bottom: 3,
  front: 4,
  back: 5
});

function projectUv(face, point) {
  if (face === 'top' || face === 'bottom') {
    return [(point.x + 1) / 2, (point.z + 1) / 2];
  }
  if (face === 'left' || face === 'right') {
    return [(point.z + 1) / 2, (point.y + 1) / 2];
  }
  return [(point.x + 1) / 2, (point.y + 1) / 2];
}

function addSurface(positions, normals, uvs, groups, face, points, expectedNormal) {
  if (points.length < 3) return;
  const a = points[0], b = points[1], c = points[2];
  const ab = [b.x - a.x, b.y - a.y, b.z - a.z];
  const ac = [c.x - a.x, c.y - a.y, c.z - a.z];
  const cross = [
    ab[1] * ac[2] - ab[2] * ac[1],
    ab[2] * ac[0] - ab[0] * ac[2],
    ab[0] * ac[1] - ab[1] * ac[0]
  ];
  const dot = cross[0] * expectedNormal[0] + cross[1] * expectedNormal[1] + cross[2] * expectedNormal[2];
  const ordered = dot < 0 ? [...points].reverse() : points;
  const start = positions.length / 3;
  for (let i = 1; i < ordered.length - 1; i++) {
    for (const point of [ordered[0], ordered[i], ordered[i + 1]]) {
      positions.push(point.x, point.y, point.z);
      normals.push(...expectedNormal);
      uvs.push(...projectUv(face, point));
    }
  }
  const count = positions.length / 3 - start;
  groups.push({ start, count, materialIndex: FACE_MATERIAL_INDEX[face] });
}

function buildGeometry(THREE, surfaces) {
  const positions = [], normals = [], uvs = [], groups = [];
  for (const surface of surfaces) {
    addSurface(positions, normals, uvs, groups, surface.face, surface.points, surface.normal);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  groups.forEach(group => geometry.addGroup(group.start, group.count, group.materialIndex));
  geometry.computeBoundingSphere();
  return geometry;
}

const p = (x, y, z) => ({ x, y, z });

function slabGeometry(THREE, upper = false) {
  const low = upper ? 0 : -1;
  const high = upper ? 1 : 0;
  const bottomY = upper ? 0 : -1;
  return buildGeometry(THREE, [
    { face: 'top', normal: [0, 1, 0], points: [p(-1, high, -1), p(1, high, -1), p(1, high, 1), p(-1, high, 1)] },
    { face: 'bottom', normal: [0, -1, 0], points: [p(-1, bottomY, 1), p(1, bottomY, 1), p(1, bottomY, -1), p(-1, bottomY, -1)] },
    { face: 'front', normal: [0, 0, 1], points: [p(-1, low, 1), p(1, low, 1), p(1, high, 1), p(-1, high, 1)] },
    { face: 'back', normal: [0, 0, -1], points: [p(1, low, -1), p(-1, low, -1), p(-1, high, -1), p(1, high, -1)] },
    { face: 'right', normal: [1, 0, 0], points: [p(1, low, 1), p(1, low, -1), p(1, high, -1), p(1, high, 1)] },
    { face: 'left', normal: [-1, 0, 0], points: [p(-1, low, -1), p(-1, low, 1), p(-1, high, 1), p(-1, high, -1)] }
  ]);
}

function stairsGeometry(THREE) {
  // Default stair faces +Z. The lower half spans the whole footprint;
  // the upper half occupies the rear half. UVs sample the same positions
  // they would occupy on a full 2x2x2 block.
  return buildGeometry(THREE, [
    { face: 'top', normal: [0, 1, 0], points: [p(-1, 0, 0), p(1, 0, 0), p(1, 0, 1), p(-1, 0, 1)] },
    { face: 'top', normal: [0, 1, 0], points: [p(-1, 1, -1), p(1, 1, -1), p(1, 1, 0), p(-1, 1, 0)] },
    { face: 'bottom', normal: [0, -1, 0], points: [p(-1, -1, 1), p(1, -1, 1), p(1, -1, -1), p(-1, -1, -1)] },
    { face: 'front', normal: [0, 0, 1], points: [p(-1, -1, 1), p(1, -1, 1), p(1, 0, 1), p(-1, 0, 1)] },
    { face: 'back', normal: [0, 0, -1], points: [p(1, -1, -1), p(-1, -1, -1), p(-1, 1, -1), p(1, 1, -1)] },
    { face: 'front', normal: [0, 0, 1], points: [p(-1, 0, 0), p(1, 0, 0), p(1, 1, 0), p(-1, 1, 0)] },
    { face: 'right', normal: [1, 0, 0], points: [p(1, -1, 1), p(1, -1, -1), p(1, 0, -1), p(1, 0, 1)] },
    { face: 'right', normal: [1, 0, 0], points: [p(1, 0, 0), p(1, 0, -1), p(1, 1, -1), p(1, 1, 0)] },
    { face: 'left', normal: [-1, 0, 0], points: [p(-1, -1, -1), p(-1, -1, 1), p(-1, 0, 1), p(-1, 0, -1)] },
    { face: 'left', normal: [-1, 0, 0], points: [p(-1, 0, -1), p(-1, 0, 0), p(-1, 1, 0), p(-1, 1, -1)] }
  ]);
}

export function createModelGeometry(THREE, layoutId) {
  if (layoutId === 'slab') return slabGeometry(THREE);
  if (layoutId === 'stairs') return stairsGeometry(THREE);
  return new THREE.BoxGeometry(2, 2, 2);
}
