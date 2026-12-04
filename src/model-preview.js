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

function projectUv(face, point, uvStyle = 'standard') {
  const orientable = uvStyle === 'orientable';
  if (face === 'top' || face === 'bottom') {
    const u = (point.x + 1) / 2;
    const v = (point.z + 1) / 2;
    return [u, face === 'top' && orientable ? 1 - v : v];
  }
  const horizontal = face === 'left' || face === 'right' ? (point.z + 1) / 2 : (point.x + 1) / 2;
  const height = uvStyle === 'door' ? 1 - (point.y + 2) / 4 : (point.y + 1) / 2;
  // Vanilla's orientable template maps the 3-pixel side strip from texture rows 0–3;
  // the standard template maps it from rows 16–13.
  return [horizontal, orientable ? height : 1 - height];
}

function addSurface(positions, normals, uvs, groups, face, points, expectedNormal, uvStyle) {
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
      uvs.push(...projectUv(face, point, uvStyle));
    }
  }
  const count = positions.length / 3 - start;
  groups.push({ start, count, materialIndex: FACE_MATERIAL_INDEX[face] });
}

function buildGeometry(THREE, surfaces, uvStyle = 'standard') {
  const positions = [], normals = [], uvs = [], groups = [];
  for (const surface of surfaces) {
    addSurface(positions, normals, uvs, groups, surface.face, surface.points, surface.normal, uvStyle);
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


function boxSurfaces(x0, y0, z0, x1, y1, z1) {
  return [
    { face: 'top', normal: [0, 1, 0], points: [p(x0,y1,z0),p(x1,y1,z0),p(x1,y1,z1),p(x0,y1,z1)] },
    { face: 'bottom', normal: [0, -1, 0], points: [p(x0,y0,z1),p(x1,y0,z1),p(x1,y0,z0),p(x0,y0,z0)] },
    { face: 'front', normal: [0, 0, 1], points: [p(x0,y0,z1),p(x1,y0,z1),p(x1,y1,z1),p(x0,y1,z1)] },
    { face: 'back', normal: [0, 0, -1], points: [p(x1,y0,z0),p(x0,y0,z0),p(x0,y1,z0),p(x1,y1,z0)] },
    { face: 'right', normal: [1, 0, 0], points: [p(x1,y0,z1),p(x1,y0,z0),p(x1,y1,z0),p(x1,y1,z1)] },
    { face: 'left', normal: [-1, 0, 0], points: [p(x0,y0,z0),p(x0,y0,z1),p(x0,y1,z1),p(x0,y1,z0)] }
  ];
}

function fenceGeometry(THREE, gate = false) {
  const surfaces = [];
  const addBox = (x0,y0,z0,x1,y1,z1) => surfaces.push(...boxSurfaces(x0,y0,z0,x1,y1,z1));
  if (gate) {
    // Minecraft's closed gate is one panel inside the block, not a freestanding
    // fence with ground-reaching side posts. Reference model: 16x16x16 pixels.
    const px = value => -1 + value / 8;
    addBox(px(0), px(5), px(7), px(2), px(16), px(9));
    addBox(px(14), px(5), px(7), px(16), px(16), px(9));
    addBox(px(6), px(6), px(7), px(8), px(15), px(9));
    addBox(px(8), px(6), px(7), px(10), px(15), px(9));
    addBox(px(2), px(6), px(7), px(6), px(9), px(9));
    addBox(px(2), px(12), px(7), px(6), px(15), px(9));
    addBox(px(10), px(6), px(7), px(14), px(9), px(9));
    addBox(px(10), px(12), px(7), px(14), px(15), px(9));
  } else {
    // A connected fence preview: central post and rails in all four directions.
    addBox(-0.2, -1, -0.2, 0.2, 1, 0.2);
    for (const y of [-0.58, 0.38]) {
      addBox(-1, y, -0.12, -0.2, y + 0.2, 0.12);
      addBox(0.2, y, -0.12, 1, y + 0.2, 0.12);
      addBox(-0.12, y, -1, 0.12, y + 0.2, -0.2);
      addBox(-0.12, y, 0.2, 0.12, y + 0.2, 1);
    }
  }
  return buildGeometry(THREE, surfaces);
}

function bevelledDoorSurfaces() {
  const surfaces = [];
  const back = 0.625, outer = 1, bevel = 0.875;
  const inset = 0.875; // exactly one texture pixel in from each outer edge
  // Keep the centre panel a solid, full-thickness part of the door.
  surfaces.push(...boxSurfaces(-1, -1, back, 1, 1, outer).filter(surface => surface.face !== 'front'));
  // A one-pixel slanted wooden transition, not a broad flattened frame.
  surfaces.push({ face: 'front', normal: [0, 0, 1], points: [p(-1,-1,outer),p(1,-1,outer),p(inset,-inset,bevel),p(-inset,-inset,bevel)] });
  surfaces.push({ face: 'front', normal: [0, 0, 1], points: [p(1,-1,outer),p(1,1,outer),p(inset,inset,bevel),p(inset,-inset,bevel)] });
  surfaces.push({ face: 'front', normal: [0, 0, 1], points: [p(1,1,outer),p(-1,1,outer),p(-inset,inset,bevel),p(inset,inset,bevel)] });
  surfaces.push({ face: 'front', normal: [0, 0, 1], points: [p(-1,1,outer),p(-1,-1,outer),p(-inset,-inset,bevel),p(-inset,inset,bevel)] });
  // The recessed centre remains a 3D panel, with inner thickness walls.
  surfaces.push({ face: 'front', normal: [0, 0, 1], points: [p(-inset,-inset,bevel),p(inset,-inset,bevel),p(inset,inset,bevel),p(-inset,inset,bevel)] });
  return surfaces;
}

function doorGeometry(THREE) {
  // Two block cells form one door. The editor stacks upper/lower 16x16
  // textures into a 16x32 atlas for each face before previewing this mesh.
  const surfaces = boxSurfaces(-1, -2, 0.625, 1, 2, 1)
  return buildGeometry(THREE, surfaces, 'door')
}

function trapdoorGeometry(THREE, asset) {
  const surfaces = [];
  const bottom = -1, top = -0.625;
  const insetTop = -0.70;
  const insetBottom = bottom + (top - insetTop); // mirror the same recess depth underneath
  const outerEdge = 0.875; // first pixel: straight, level wooden rim
  const innerEdge = 0.75;  // second pixel: gentle slanted transition

  // Keep the outside wall at the full three-pixel thickness.
  surfaces.push(...boxSurfaces(-1, bottom, -1, 1, top, 1).filter(surface => surface.face !== 'top' && surface.face !== 'bottom'));

  // TOP: first pixel stays straight.
  surfaces.push({ face: 'top', normal: [0, 1, 0], points: [p(-1,top,-1),p(1,top,-1),p(outerEdge,top,-outerEdge),p(-outerEdge,top,-outerEdge)] });
  surfaces.push({ face: 'top', normal: [0, 1, 0], points: [p(1,top,-1),p(1,top,1),p(outerEdge,top,outerEdge),p(outerEdge,top,-outerEdge)] });
  surfaces.push({ face: 'top', normal: [0, 1, 0], points: [p(1,top,1),p(-1,top,1),p(-outerEdge,top,outerEdge),p(outerEdge,top,outerEdge)] });
  surfaces.push({ face: 'top', normal: [0, 1, 0], points: [p(-1,top,1),p(-1,top,-1),p(-outerEdge,top,-outerEdge),p(-outerEdge,top,outerEdge)] });

  // TOP: second pixel slopes inward; the centre remains a solid flat panel.
  surfaces.push({ face: 'top', normal: [0, 1, 0], points: [p(-outerEdge,top,-outerEdge),p(outerEdge,top,-outerEdge),p(innerEdge,insetTop,-innerEdge),p(-innerEdge,insetTop,-innerEdge)] });
  surfaces.push({ face: 'top', normal: [0, 1, 0], points: [p(outerEdge,top,-outerEdge),p(outerEdge,top,outerEdge),p(innerEdge,insetTop,innerEdge),p(innerEdge,insetTop,-innerEdge)] });
  surfaces.push({ face: 'top', normal: [0, 1, 0], points: [p(outerEdge,top,outerEdge),p(-outerEdge,top,outerEdge),p(-innerEdge,insetTop,innerEdge),p(innerEdge,insetTop,innerEdge)] });
  surfaces.push({ face: 'top', normal: [0, 1, 0], points: [p(-outerEdge,top,outerEdge),p(-outerEdge,top,-outerEdge),p(-innerEdge,insetTop,-innerEdge),p(-innerEdge,insetTop,innerEdge)] });
  surfaces.push({ face: 'top', normal: [0, 1, 0], points: [p(-innerEdge,insetTop,-innerEdge),p(innerEdge,insetTop,-innerEdge),p(innerEdge,insetTop,innerEdge),p(-innerEdge,insetTop,innerEdge)] });

  // BOTTOM mirrors the same construction: straight outer pixel, then a slope.
  surfaces.push({ face: 'bottom', normal: [0, -1, 0], points: [p(-1,bottom,1),p(1,bottom,1),p(outerEdge,bottom,outerEdge),p(-outerEdge,bottom,outerEdge)] });
  surfaces.push({ face: 'bottom', normal: [0, -1, 0], points: [p(1,bottom,1),p(1,bottom,-1),p(outerEdge,bottom,-outerEdge),p(outerEdge,bottom,outerEdge)] });
  surfaces.push({ face: 'bottom', normal: [0, -1, 0], points: [p(1,bottom,-1),p(-1,bottom,-1),p(-outerEdge,bottom,-outerEdge),p(outerEdge,bottom,-outerEdge)] });
  surfaces.push({ face: 'bottom', normal: [0, -1, 0], points: [p(-1,bottom,-1),p(-1,bottom,1),p(-outerEdge,bottom,outerEdge),p(-outerEdge,bottom,-outerEdge)] });

  surfaces.push({ face: 'bottom', normal: [0, -1, 0], points: [p(-outerEdge,bottom,outerEdge),p(outerEdge,bottom,outerEdge),p(innerEdge,insetBottom,innerEdge),p(-innerEdge,insetBottom,innerEdge)] });
  surfaces.push({ face: 'bottom', normal: [0, -1, 0], points: [p(outerEdge,bottom,outerEdge),p(outerEdge,bottom,-outerEdge),p(innerEdge,insetBottom,-innerEdge),p(innerEdge,insetBottom,innerEdge)] });
  surfaces.push({ face: 'bottom', normal: [0, -1, 0], points: [p(outerEdge,bottom,-outerEdge),p(-outerEdge,bottom,-outerEdge),p(-innerEdge,insetBottom,-innerEdge),p(innerEdge,insetBottom,-innerEdge)] });
  surfaces.push({ face: 'bottom', normal: [0, -1, 0], points: [p(-outerEdge,bottom,-outerEdge),p(-outerEdge,bottom,outerEdge),p(-innerEdge,insetBottom,innerEdge),p(-innerEdge,insetBottom,-innerEdge)] });
  surfaces.push({ face: 'bottom', normal: [0, -1, 0], points: [p(-innerEdge,insetBottom,innerEdge),p(innerEdge,insetBottom,innerEdge),p(innerEdge,insetBottom,-innerEdge),p(-innerEdge,insetBottom,-innerEdge)] });

  // Four interior walls connect the recessed top and bottom panels.
  surfaces.push({ face: 'front', normal: [0, 0, -1], points: [p(-innerEdge,insetBottom,-innerEdge),p(innerEdge,insetBottom,-innerEdge),p(innerEdge,insetTop,-innerEdge),p(-innerEdge,insetTop,-innerEdge)] });
  surfaces.push({ face: 'back', normal: [0, 0, 1], points: [p(innerEdge,insetBottom,innerEdge),p(-innerEdge,insetBottom,innerEdge),p(-innerEdge,insetTop,innerEdge),p(innerEdge,insetTop,innerEdge)] });
  surfaces.push({ face: 'left', normal: [-1, 0, 0], points: [p(-innerEdge,insetBottom,innerEdge),p(-innerEdge,insetBottom,-innerEdge),p(-innerEdge,insetTop,-innerEdge),p(-innerEdge,insetTop,innerEdge)] });
  surfaces.push({ face: 'right', normal: [1, 0, 0], points: [p(innerEdge,insetBottom,-innerEdge),p(innerEdge,insetBottom,innerEdge),p(innerEdge,insetTop,innerEdge),p(innerEdge,insetTop,-innerEdge)] });
  const name = String(asset?.id || asset?.name || '').toLowerCase().replace(/^minecraft:/, '');
  const uvStyle = ['jungle_trapdoor', 'bamboo_trapdoor'].includes(name) ? 'orientable' : 'standard';
  return buildGeometry(THREE, surfaces, uvStyle);
}

function signGeometry(THREE) {
  const surfaces = [];
  const addBox = (x0,y0,z0,x1,y1,z1) => surfaces.push(...boxSurfaces(x0,y0,z0,x1,y1,z1));
  addBox(-0.88, -0.12, -0.12, 0.88, 0.72, 0.12);
  addBox(-0.08, -1, -0.07, 0.08, -0.12, 0.07);
  return buildGeometry(THREE, surfaces);
}

function torchGeometry(THREE, wallMounted = false) {
  const surfaces = [];
  if (wallMounted) {
    surfaces.push(...boxSurfaces(-0.72, -0.35, 0.18, -0.42, 0.62, 0.42));
    surfaces.push(...boxSurfaces(-0.66, 0.48, 0.16, -0.34, 0.78, 0.48));
  } else {
    surfaces.push(...boxSurfaces(-0.12, -0.82, -0.12, 0.12, 0.55, 0.12));
    surfaces.push(...boxSurfaces(-0.17, 0.45, -0.17, 0.17, 0.82, 0.17));
  }
  return buildGeometry(THREE, surfaces);
}

function buttonGeometry(THREE) {
  const surfaces = [];
  // Small mounted button on the front face.
  surfaces.push(...boxSurfaces(-0.28, -0.28, 0.68, 0.28, 0.28, 0.9));
  return buildGeometry(THREE, surfaces);
}

function pressurePlateGeometry(THREE) {
  const surfaces = [];
  // Thin plate resting directly on the block's top surface.
  surfaces.push(...boxSurfaces(-1, 0.82, -1, 1, 1, 1));
  return buildGeometry(THREE, surfaces);
}

function ladderGeometry(THREE) {
  const surfaces = [];
  const addBox = (x0,y0,z0,x1,y1,z1) => surfaces.push(...boxSurfaces(x0,y0,z0,x1,y1,z1));
  addBox(-0.82, -1, 0.78, -0.68, 1, 0.92);
  addBox(0.68, -1, 0.78, 0.82, 1, 0.92);
  for (const y of [-0.72, -0.24, 0.24, 0.72]) {
    addBox(-0.68, y, 0.78, 0.68, y + 0.1, 0.92);
  }
  return buildGeometry(THREE, surfaces);
}

function paneGeometry(THREE) {
  const surfaces = []
  const add = (a,b,c,d,e,f) => surfaces.push(...boxSurfaces(a,b,c,d,e,f))
  add(-0.08,-1,-1,0.08,1,1)
  return buildGeometry(THREE,surfaces)
}
function wallGeometry(THREE) {
  const surfaces=[]
  const add=(a,b,c,d,e,f)=>surfaces.push(...boxSurfaces(a,b,c,d,e,f))
  add(-0.25,-1,-0.25,0.25,1,0.25)
  for (const [x,z] of [[0,-0.75],[0,0.75],[-0.75,0],[0.75,0]]) {
    if (Math.abs(x) > 0) add(Math.min(x,0),-0.45,-0.13,Math.max(x,0),0.15,0.13)
    else add(-0.13,-0.45,Math.min(z,0),0.13,0.15,Math.max(z,0))
  }
  return buildGeometry(THREE,surfaces)
}
function railGeometry(THREE) {
  const surfaces=[]
  const add=(a,b,c,d,e,f)=>surfaces.push(...boxSurfaces(a,b,c,d,e,f))
  add(-1,-0.9,-0.72,1,-0.78,-0.58)
  add(-1,-0.9,0.58,1,-0.78,0.72)
  add(-0.82,-0.78,-0.58,-0.68,-0.72,0.58)
  add(-0.25,-0.78,-0.58,-0.11,-0.72,0.58)
  add(0.32,-0.78,-0.58,0.46,-0.72,0.58)
  add(0.82,-0.78,-0.58,0.96,-0.72,0.58)
  return buildGeometry(THREE,surfaces)
}
function leverGeometry(THREE) {
  const surfaces=[]
  surfaces.push(...boxSurfaces(-0.5,-0.9,-0.5,0.5,-0.78,0.5))
  surfaces.push(...boxSurfaces(-0.1,-0.78,-0.1,0.1,-0.62,0.1))
  surfaces.push(...boxSurfaces(-0.07,-0.62,-0.07,0.07,0.65,0.07))
  surfaces.push(...boxSurfaces(-0.13,0.52,-0.13,0.13,0.82,0.13))
  return buildGeometry(THREE,surfaces)
}
function chainGeometry(THREE) {
  const surfaces=[]
  for(let y=-0.9;y<0.9;y+=0.24){
    const horizontal=Math.round((y+1)/0.24)%2===0
    const r=0.075
    if(horizontal) surfaces.push(...boxSurfaces(-r,y,-r,r,y+0.2,r))
    else surfaces.push(...boxSurfaces(-r,y,-r,r,y+0.2,r))
  }
  return buildGeometry(THREE,surfaces)
}
function lanternGeometry(THREE) {
  const surfaces=[]
  surfaces.push(...boxSurfaces(-0.55,-0.72,-0.55,0.55,0.48,0.55))
  surfaces.push(...boxSurfaces(-0.7,0.48,-0.7,0.7,0.65,0.7))
  surfaces.push(...boxSurfaces(-0.7,-0.82,-0.7,0.7,-0.68,0.7))
  surfaces.push(...boxSurfaces(-0.12,0.65,-0.12,0.12,0.9,0.12))
  return buildGeometry(THREE,surfaces)
}
function candleGeometry(THREE) {
  const surfaces=[]
  surfaces.push(...boxSurfaces(-0.22,-1,-0.22,0.22,0.65,0.22))
  surfaces.push(...boxSurfaces(-0.035,0.65,-0.035,0.035,0.9,0.035))
  return buildGeometry(THREE,surfaces)
}
function hangingSignGeometry(THREE) {
  const surfaces=[]
  surfaces.push(...boxSurfaces(-0.82,-0.45,-0.12,0.82,0.45,0.12))
  surfaces.push(...boxSurfaces(-0.62,0.45,-0.07,-0.48,0.9,0.07))
  surfaces.push(...boxSurfaces(0.48,0.45,-0.07,0.62,0.9,0.07))
  return buildGeometry(THREE,surfaces)
}
function bedGeometry(THREE) {
  const surfaces=[]
  surfaces.push(...boxSurfaces(-1,-0.55,-1,1,-0.12,1))
  surfaces.push(...boxSurfaces(-1,-0.12,0.25,1,0.45,1))
  surfaces.push(...boxSurfaces(-1,-0.12,-1,1,0.12,0.25))
  for(const x of [-0.82,0.82]) for(const z of [-0.82,0.82]) surfaces.push(...boxSurfaces(x,-1,z,x+0.18,-0.55,z+0.18))
  return buildGeometry(THREE,surfaces)
}
function campfireGeometry(THREE) {
  const surfaces=[]
  surfaces.push(...boxSurfaces(-0.72,-0.8,-0.16,0.72,-0.58,0.16))
  surfaces.push(...boxSurfaces(-0.16,-0.8,-0.72,0.16,-0.58,0.72))
  surfaces.push(...boxSurfaces(-0.42,-0.55,-0.42,0.42,-0.3,0.42))
  return buildGeometry(THREE,surfaces)
}
function bellGeometry(THREE) {
  const surfaces=[]
  surfaces.push(...boxSurfaces(-0.72,0.55,-0.3,0.72,0.78,0.3))
  surfaces.push(...boxSurfaces(-0.5,-0.72,-0.5,0.5,0.55,0.5))
  surfaces.push(...boxSurfaces(-0.62,-0.82,-0.62,0.62,-0.68,0.62))
  surfaces.push(...boxSurfaces(-0.1,-0.92,-0.1,0.1,-0.72,0.1))
  return buildGeometry(THREE,surfaces)
}
function chestGeometry(THREE) {
  const surfaces=[]
  surfaces.push(...boxSurfaces(-1,-1,-1,1,0.45,1))
  surfaces.push(...boxSurfaces(-1,0.45,-1,1,0.9,1))
  surfaces.push(...boxSurfaces(-0.12,-0.15,0.9,0.12,0.25,1))
  return buildGeometry(THREE,surfaces)
}
function shelfGeometry(THREE) {
  const surfaces=[]
  surfaces.push(...boxSurfaces(-1,-0.82,-0.9,1,-0.68,0.9))
  surfaces.push(...boxSurfaces(-1,0.0,-0.9,1,0.14,0.9))
  surfaces.push(...boxSurfaces(-0.9,-0.68,-0.82,-0.76,0.0,0.82))
  surfaces.push(...boxSurfaces(0.76,-0.68,-0.82,0.9,0.0,0.82))
  return buildGeometry(THREE,surfaces)
}
function scaffoldingGeometry(THREE) {
  const surfaces=[]
  for(const x of [-0.82,0.68]) for(const z of [-0.82,0.68]) surfaces.push(...boxSurfaces(x,-1,z,x+0.14,1,z+0.14))
  surfaces.push(...boxSurfaces(-0.82,0.65,-0.82,0.82,0.78,0.82))
  for(const y of [-0.65,0.15]) {
    surfaces.push(...boxSurfaces(-0.82,y,-0.05,0.82,y+0.08,0.05))
    surfaces.push(...boxSurfaces(-0.05,y,-0.82,0.05,y+0.08,0.82))
  }
  return buildGeometry(THREE,surfaces)
}
function workstationGeometry(THREE) {
  const surfaces=[]
  surfaces.push(...boxSurfaces(-1,0.55,-1,1,1,1))
  for(const x of [-0.82,0.68]) for(const z of [-0.82,0.68]) surfaces.push(...boxSurfaces(x,-1,z,x+0.14,0.55,z+0.14))
  return buildGeometry(THREE,surfaces)
}

function bannerGeometry(THREE) {
  const surfaces=[]
  surfaces.push(...boxSurfaces(-0.78,-0.72,-0.045,0.78,0.82,0.045))
  surfaces.push(...boxSurfaces(-0.84,0.82,-0.08,0.84,0.94,0.08))
  surfaces.push(...boxSurfaces(-0.06,-1,-0.06,0.06,0.82,0.06))
  return buildGeometry(THREE,surfaces)
}
function boatGeometry(THREE) {
  const surfaces=[]
  // Open-top hull assembled from a broad floor and four rising side planks.
  surfaces.push(...boxSurfaces(-0.72,-0.55,-0.82,0.72,-0.38,0.82))
  surfaces.push(...boxSurfaces(-0.9,-0.35,-0.82,-0.72,0.15,0.82))
  surfaces.push(...boxSurfaces(0.72,-0.35,-0.82,0.9,0.15,0.82))
  surfaces.push(...boxSurfaces(-0.72,-0.35,-0.98,0.72,0.15,-0.82))
  surfaces.push(...boxSurfaces(-0.72,-0.35,0.82,0.72,0.15,0.98))
  surfaces.push(...boxSurfaces(-0.48,-0.12,-0.08,0.48,0.0,0.08))
  // Oars are represented as long narrow paddles to make the boat silhouette legible.
  surfaces.push(...boxSurfaces(-1,-0.05,-0.18,-0.86,0.02,0.78))
  surfaces.push(...boxSurfaces(0.86,-0.05,-0.18,1,0.02,0.78))
  surfaces.push(...boxSurfaces(-1.04,-0.12,0.68,-0.82,0.08,0.98))
  surfaces.push(...boxSurfaces(0.82,-0.12,0.68,1.04,0.08,0.98))
  return buildGeometry(THREE,surfaces)
}

export function createModelGeometry(THREE, layoutId, asset = null) {
  if (layoutId === 'slab') return slabGeometry(THREE);
  if (layoutId === 'stairs') return stairsGeometry(THREE);
  if (layoutId === 'fence') return fenceGeometry(THREE);
  if (layoutId === 'fence-gate') return fenceGeometry(THREE, true);
  if (layoutId === 'door') return doorGeometry(THREE);
  if (layoutId === 'trapdoor') return trapdoorGeometry(THREE, asset);
  if (layoutId === 'sign') return signGeometry(THREE);
  if (layoutId === 'torch') return torchGeometry(THREE);
  if (layoutId === 'wall-torch') return torchGeometry(THREE, true);
  if (layoutId === 'button') return buttonGeometry(THREE);
  if (layoutId === 'pressure-plate') return pressurePlateGeometry(THREE);
  if (layoutId === 'ladder') return ladderGeometry(THREE);
  if (layoutId === 'pane') return paneGeometry(THREE);
  if (layoutId === 'wall') return wallGeometry(THREE);
  if (layoutId === 'rail') return railGeometry(THREE);
  if (layoutId === 'lever') return leverGeometry(THREE);
  if (layoutId === 'chain') return chainGeometry(THREE);
  if (layoutId === 'lantern') return lanternGeometry(THREE);
  if (layoutId === 'candle') return candleGeometry(THREE);
  if (layoutId === 'hanging-sign') return hangingSignGeometry(THREE);
  if (layoutId === 'bed') return bedGeometry(THREE);
  if (layoutId === 'campfire') return campfireGeometry(THREE);
  if (layoutId === 'bell') return bellGeometry(THREE);
  if (layoutId === 'chest') return chestGeometry(THREE);
  if (layoutId === 'shelf') return shelfGeometry(THREE);
  if (layoutId === 'scaffolding') return scaffoldingGeometry(THREE);
  if (layoutId === 'workstation') return workstationGeometry(THREE);
  if (layoutId === 'banner') return bannerGeometry(THREE);
  if (layoutId === 'boat') return boatGeometry(THREE);
  return new THREE.BoxGeometry(2, 2, 2);
}
