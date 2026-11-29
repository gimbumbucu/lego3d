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
 * Creates the Baseplate with studs
 */
export function createBaseplate(size = BASEPLATE_SIZE) {
  const group = new THREE.Group();
  group.name = 'baseplate_group';

  const baseThickness = 0.3;
  const plateSize = size * STUD_SPACING;
  // Endless horizon slab: extends 500 units so the green baseplate stretches into the distant horizon
  const slabSize = Math.max(plateSize, 500);

  // Green baseplate slab
  const slabGeo = new THREE.BoxGeometry(slabSize, baseThickness, slabSize);
  slabGeo.translate(0, -baseThickness / 2, 0);

  // Instanced studs for high performance (128x128 = 16,384 studs)
  const studCount = size * size;
  const studGeo = new THREE.CylinderGeometry(STUD_RADIUS, STUD_RADIUS, STUD_HEIGHT, 12);
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x00852b, // Iconic Lego Green
    roughness: 0.35,
    metalness: 0.05
  });

  const slabMesh = new THREE.Mesh(slabGeo, baseMat);
  slabMesh.receiveShadow = true;
  group.add(slabMesh);

  // Baseplate studs as InstancedMesh
  const instancedStuds = new THREE.InstancedMesh(studGeo, baseMat, studCount);
  instancedStuds.castShadow = true;
  instancedStuds.receiveShadow = true;

  const dummy = new THREE.Object3D();
  let idx = 0;
  const half = size / 2;

  for (let x = 0; x < size; x++) {
    for (let z = 0; z < size; z++) {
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

  // Mark group userData for raycasting
  slabMesh.userData = { isBaseplate: true, surfaceY: 0 };

  return group;
}
