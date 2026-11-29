import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  STUD_SPACING,
  BRICK_HEIGHT,
  PLATE_HEIGHT,
  STUD_RADIUS,
  STUD_HEIGHT,
  BASEPLATE_SIZE,
  BRICK_MAP
} from './constants.js';

const geometryCache = new Map();

/**
 * Creates a single stud geometry
 */
function createStudGeometry(x, y, z) {
  const studGeo = new THREE.CylinderGeometry(STUD_RADIUS, STUD_RADIUS, STUD_HEIGHT, 20);
  studGeo.translate(x, y + STUD_HEIGHT / 2, z);
  return studGeo;
}

/**
 * Generates geometry for a standard box brick or plate with studs
 */
function createStandardBrickGeometry(def) {
  const { width, length, height } = def;
  const geometries = [];

  // Main body box with a slight 0.04 margin for realistic seams between bricks
  const bodyW = width * STUD_SPACING - 0.04;
  const bodyL = length * STUD_SPACING - 0.04;
  const bodyH = height;

  const bodyGeo = new THREE.BoxGeometry(bodyW, bodyH, bodyL, 1, 1, 1);
  bodyGeo.translate(0, bodyH / 2, 0);
  geometries.push(bodyGeo);

  // Add studs on top
  for (let ix = 0; ix < width; ix++) {
    for (let iz = 0; iz < length; iz++) {
      const sx = (ix - (width - 1) / 2) * STUD_SPACING;
      const sz = (iz - (length - 1) / 2) * STUD_SPACING;
      const studGeo = createStudGeometry(sx, height, sz);
      geometries.push(studGeo);
    }
  }

  // Merge into a single BufferGeometry
  const merged = BufferGeometryUtils.mergeGeometries(geometries, false);
  merged.computeVertexNormals();
  return merged;
}

/**
 * Generates geometry for slope (roof) brick
 */
function createSlopeGeometry(def) {
  const { width, length, height } = def;
  const geometries = [];
  const bodyW = width * STUD_SPACING - 0.04;
  const bodyL = length * STUD_SPACING - 0.04;

  // Custom wedge shape using prism geometry
  const shape = new THREE.Shape();
  const halfL = bodyL / 2;
  // Cross section in Z-Y plane: triangle or slope profile
  shape.moveTo(-halfL, 0);
  shape.lineTo(halfL, 0);
  shape.lineTo(halfL, PLATE_HEIGHT); // back side has some height
  shape.lineTo(-halfL, height);
  shape.closePath();

  const extrudeSettings = {
    steps: 1,
    depth: bodyW,
    bevelEnabled: false
  };

  const wedgeGeo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
  wedgeGeo.rotateY(Math.PI / 2);
  wedgeGeo.translate(0, 0, 0);
  geometries.push(wedgeGeo);

  // Add 1 row of studs at the top flat edge
  for (let ix = 0; ix < width; ix++) {
    const sx = (ix - (width - 1) / 2) * STUD_SPACING;
    const sz = -bodyL / 2 + STUD_SPACING / 2;
    const studGeo = createStudGeometry(sx, height, sz);
    geometries.push(studGeo);
  }

  const merged = BufferGeometryUtils.mergeGeometries(geometries, false);
  merged.computeVertexNormals();
  return merged;
}

/**
 * Generates geometry for 1x1 cylinder brick
 */
function createCylinderBrickGeometry(def) {
  const geometries = [];
  const radius = (STUD_SPACING - 0.04) / 2;
  const bodyGeo = new THREE.CylinderGeometry(radius, radius, def.height, 24);
  bodyGeo.translate(0, def.height / 2, 0);
  geometries.push(bodyGeo);

  // Top stud
  const studGeo = createStudGeometry(0, def.height, 0);
  geometries.push(studGeo);

  const merged = BufferGeometryUtils.mergeGeometries(geometries, false);
  merged.computeVertexNormals();
  return merged;
}

/**
 * Generates geometry for wheel base brick
 */
function createWheelBaseGeometry(def) {
  const standard = createStandardBrickGeometry(def);
  const geometries = [standard];

  // Wheel axels and wheels
  const wheelRadius = 0.55;
  const wheelThickness = 0.25;
  const zOffsets = [-0.5 * STUD_SPACING, 0.5 * STUD_SPACING];
  const xOffset = (def.width * STUD_SPACING) / 2 + 0.12;

  zOffsets.forEach(z => {
    [-xOffset, xOffset].forEach(x => {
      const wheelGeo = new THREE.CylinderGeometry(wheelRadius, wheelRadius, wheelThickness, 20);
      wheelGeo.rotateZ(Math.PI / 2);
      wheelGeo.translate(x, 0.35, z);
      geometries.push(wheelGeo);
    });
  });

  const merged = BufferGeometryUtils.mergeGeometries(geometries, false);
  merged.computeVertexNormals();
  return merged;
}

/**
 * Get or create cached geometry for a brick definition
 */
export function getBrickGeometry(brickDefId) {
  if (geometryCache.has(brickDefId)) {
    return geometryCache.get(brickDefId);
  }

  const def = BRICK_MAP.get(brickDefId);
  if (!def) {
    throw new Error(`Unknown brick definition: ${brickDefId}`);
  }

  let geo;
  switch (def.type) {
    case 'slope':
      geo = createSlopeGeometry(def);
      break;
    case 'cylinder':
      geo = createCylinderBrickGeometry(def);
      break;
    case 'wheel':
      geo = createWheelBaseGeometry(def);
      break;
    case 'standard':
    default:
      geo = createStandardBrickGeometry(def);
      break;
  }

  geometryCache.set(brickDefId, geo);
  return geo;
}

/**
 * Generates an authentic repeating Lego stud canvas texture for the endless baseplate
 */
function createStudCanvasTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  // Baseplate iconic Lego green background
  ctx.fillStyle = '#00852b';
  ctx.fillRect(0, 0, 128, 128);

  // Subtle grid division line
  ctx.strokeStyle = '#007525';
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, 127, 127);

  const cx = 64;
  const cy = 64;
  const radius = 32;

  // Soft ambient drop shadow around stud
  ctx.fillStyle = 'rgba(0, 40, 15, 0.45)';
  ctx.beginPath();
  ctx.arc(cx + 2, cy + 2, radius + 2, 0, Math.PI * 2);
  ctx.fill();

  // Cylindrical 3D stud top with directional lighting gradient (light from top-left)
  const grad = ctx.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);
  grad.addColorStop(0, '#0da83c');
  grad.addColorStop(0.5, '#00852b');
  grad.addColorStop(1, '#006420');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();

  // Specular rim highlight on top-left
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, radius - 1, Math.PI * 0.8, Math.PI * 1.8);
  ctx.stroke();

  // Embossed center ring for realistic Lego stud appearance
  ctx.strokeStyle = 'rgba(0, 55, 18, 0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.52, 0, Math.PI * 2);
  ctx.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Creates the Baseplate with infinite visual horizon and high-res central studs
 */
export function createBaseplate(size = BASEPLATE_SIZE) {
  const group = new THREE.Group();
  group.name = 'baseplate_group';

  const baseThickness = 0.4;
  // Infinite expanse: 8,000 units wide so the baseplate extends seamlessly to the horizon with zero visible edges!
  const slabSize = 8000;

  // Generate repeating stud texture
  const studTexture = createStudCanvasTexture();
  studTexture.repeat.set(slabSize / STUD_SPACING, slabSize / STUD_SPACING);

  const slabGeo = new THREE.BoxGeometry(slabSize, baseThickness, slabSize);
  slabGeo.translate(0, -baseThickness / 2, 0);

  const slabMat = new THREE.MeshStandardMaterial({
    map: studTexture,
    roughness: 0.35,
    metalness: 0.05
  });

  const slabMesh = new THREE.Mesh(slabGeo, slabMat);
  slabMesh.receiveShadow = true;
  group.add(slabMesh);

  // Instanced 3D cylinder studs for the central 64x64 zone (4,096 studs) for authentic close-up depth & shadows
  const core3DSize = Math.min(size, 64);
  const studCount = core3DSize * core3DSize;
  const studGeo = new THREE.CylinderGeometry(STUD_RADIUS, STUD_RADIUS, STUD_HEIGHT, 14);
  const studMat = new THREE.MeshStandardMaterial({
    color: 0x00852b,
    roughness: 0.35,
    metalness: 0.05
  });

  const instancedStuds = new THREE.InstancedMesh(studGeo, studMat, studCount);
  instancedStuds.castShadow = true;
  instancedStuds.receiveShadow = true;

  const dummy = new THREE.Object3D();
  let idx = 0;
  const half = core3DSize / 2;

  for (let x = 0; x < core3DSize; x++) {
    for (let z = 0; z < core3DSize; z++) {
      dummy.position.set(
        (x - half + 0.5) * STUD_SPACING,
        STUD_HEIGHT / 2,
        (z - half + 0.5) * STUD_SPACING
      );
      dummy.updateMatrix();
      instancedStuds.setMatrixAt(idx++, dummy.matrix);
    }
  }

  instancedStuds.instanceMatrix.needsUpdate = true;
  group.add(instancedStuds);

  // Mark slabMesh for raycasting and snapping
  slabMesh.userData = { isBaseplate: true, surfaceY: 0 };

  return group;
}
