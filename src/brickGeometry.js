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
 * Generates geometry for house door with frame and handle
 */
function createDoorGeometry(def) {
  const { width, length, height } = def;
  const geometries = [];
  const bodyW = width * STUD_SPACING - 0.04;
  const bodyL = length * STUD_SPACING - 0.04;
  const frameThick = 0.22;

  // Left frame column
  const colL = new THREE.BoxGeometry(bodyW, height, frameThick);
  colL.translate(0, height / 2, -(bodyL / 2 - frameThick / 2));
  geometries.push(colL);

  // Right frame column
  const colR = new THREE.BoxGeometry(bodyW, height, frameThick);
  colR.translate(0, height / 2, bodyL / 2 - frameThick / 2);
  geometries.push(colR);

  // Top frame header
  const topHeader = new THREE.BoxGeometry(bodyW, 0.4, bodyL);
  topHeader.translate(0, height - 0.2, 0);
  geometries.push(topHeader);

  // Bottom threshold
  const bottomThresh = new THREE.BoxGeometry(bodyW, 0.2, bodyL);
  bottomThresh.translate(0, 0.1, 0);
  geometries.push(bottomThresh);

  // Recessed door panel
  const panelHeight = height - 0.6;
  const panelLength = bodyL - frameThick * 2;
  const panel = new THREE.BoxGeometry(bodyW * 0.45, panelHeight, panelLength);
  panel.translate(0, 0.2 + panelHeight / 2, 0);
  geometries.push(panel);

  // Door handle (knob)
  const knob = new THREE.CylinderGeometry(0.08, 0.08, 0.16, 12);
  knob.rotateZ(Math.PI / 2);
  knob.translate(bodyW * 0.32, height * 0.45, panelLength * 0.3);
  geometries.push(knob);

  // Top studs for connecting bricks on top
  for (let ix = 0; ix < width; ix++) {
    for (let iz = 0; iz < length; iz++) {
      const sx = (ix - (width - 1) / 2) * STUD_SPACING;
      const sz = (iz - (length - 1) / 2) * STUD_SPACING;
      const studGeo = createStudGeometry(sx, height, sz);
      geometries.push(studGeo);
    }
  }

  const merged = BufferGeometryUtils.mergeGeometries(geometries, false);
  merged.computeVertexNormals();
  return merged;
}

/**
 * Generates geometry for window with glass frame and cross pane
 */
function createWindowGeometry(def) {
  const { width, length, height } = def;
  const geometries = [];
  const bodyW = width * STUD_SPACING - 0.04;
  const bodyL = length * STUD_SPACING - 0.04;
  const frameThick = 0.2;

  // Outer frame: left, right, top, bottom
  const colL = new THREE.BoxGeometry(bodyW, height, frameThick);
  colL.translate(0, height / 2, -(bodyL / 2 - frameThick / 2));
  geometries.push(colL);

  const colR = new THREE.BoxGeometry(bodyW, height, frameThick);
  colR.translate(0, height / 2, bodyL / 2 - frameThick / 2);
  geometries.push(colR);

  const topH = new THREE.BoxGeometry(bodyW, 0.35, bodyL);
  topH.translate(0, height - 0.175, 0);
  geometries.push(topH);

  const botH = new THREE.BoxGeometry(bodyW, 0.35, bodyL);
  botH.translate(0, 0.175, 0);
  geometries.push(botH);

  // Window mullions (cross bars)
  const midH = new THREE.BoxGeometry(bodyW * 0.6, 0.12, bodyL - frameThick * 2);
  midH.translate(0, height / 2, 0);
  geometries.push(midH);

  const midV = new THREE.BoxGeometry(bodyW * 0.6, height - 0.7, 0.12);
  midV.translate(0, height / 2, 0);
  geometries.push(midV);

  // Recessed window pane
  const pane = new THREE.BoxGeometry(0.08, height - 0.7, bodyL - frameThick * 2);
  pane.translate(0, height / 2, 0);
  geometries.push(pane);

  // Top studs
  for (let ix = 0; ix < width; ix++) {
    for (let iz = 0; iz < length; iz++) {
      const sx = (ix - (width - 1) / 2) * STUD_SPACING;
      const sz = (iz - (length - 1) / 2) * STUD_SPACING;
      const studGeo = createStudGeometry(sx, height, sz);
      geometries.push(studGeo);
    }
  }

  const merged = BufferGeometryUtils.mergeGeometries(geometries, false);
  merged.computeVertexNormals();
  return merged;
}

/**
 * Generates geometry for 2x4 aerodynamic windshield
 */
function createWindshieldGeometry(def) {
  const { width, length, height } = def;
  const geometries = [];
  const bodyW = width * STUD_SPACING - 0.04;
  const bodyL = length * STUD_SPACING - 0.04;

  // Base 2x4 plate
  const baseGeo = new THREE.BoxGeometry(bodyW, 0.3, bodyL);
  baseGeo.translate(0, 0.15, 0);
  geometries.push(baseGeo);

  // Slanted canopy wedge
  const shape = new THREE.Shape();
  const halfW = bodyW / 2;
  shape.moveTo(-halfW, 0.3);
  shape.lineTo(halfW, 0.3);
  shape.lineTo(0.3, height);
  shape.lineTo(-0.3, height);
  shape.closePath();

  const extrudeSettings = { steps: 1, depth: bodyL - 0.2, bevelEnabled: false };
  const canopy = new THREE.ExtrudeGeometry(shape, extrudeSettings);
  canopy.rotateY(Math.PI / 2);
  canopy.translate(0, 0, -(bodyL - 0.2) / 2);
  geometries.push(canopy);

  // Top header studs (1x4 studs across the top ridge)
  for (let iz = 0; iz < length; iz++) {
    const sz = (iz - (length - 1) / 2) * STUD_SPACING;
    const studGeo = createStudGeometry(0, height, sz);
    geometries.push(studGeo);
  }

  const merged = BufferGeometryUtils.mergeGeometries(geometries, false);
  merged.computeVertexNormals();
  return merged;
}

/**
 * Generates geometry for 2x4 car wheel pair (chassis + 4 wheels with rubber tires)
 */
function createWheelPairGeometry(def) {
  const { width, length, height } = def;
  const geometries = [];
  const bodyW = width * STUD_SPACING - 0.04;
  const bodyL = length * STUD_SPACING - 0.04;

  // Central chassis box
  const chassisGeo = new THREE.BoxGeometry(bodyW, height, bodyL);
  chassisGeo.translate(0, height / 2, 0);
  geometries.push(chassisGeo);

  // 4 Wheels
  const tireRadius = 0.62;
  const tireWidth = 0.32;
  const rimRadius = 0.38;
  const rimWidth = 0.34;
  const xOffset = bodyW / 2 + tireWidth / 2 + 0.05;
  const zOffsets = [-1.1 * STUD_SPACING, 1.1 * STUD_SPACING];

  zOffsets.forEach(z => {
    [-xOffset, xOffset].forEach(x => {
      // Rubber tire
      const tireGeo = new THREE.CylinderGeometry(tireRadius, tireRadius, tireWidth, 20);
      tireGeo.rotateZ(Math.PI / 2);
      tireGeo.translate(x, 0.42, z);
      geometries.push(tireGeo);

      // Hubcap / rim
      const rimGeo = new THREE.CylinderGeometry(rimRadius, rimRadius, rimWidth, 16);
      rimGeo.rotateZ(Math.PI / 2);
      rimGeo.translate(x, 0.42, z);
      geometries.push(rimGeo);
    });
  });

  // Top 2x4 studs
  for (let ix = 0; ix < width; ix++) {
    for (let iz = 0; iz < length; iz++) {
      const sx = (ix - (width - 1) / 2) * STUD_SPACING;
      const sz = (iz - (length - 1) / 2) * STUD_SPACING;
      const studGeo = createStudGeometry(sx, height, sz);
      geometries.push(studGeo);
    }
  }

  const merged = BufferGeometryUtils.mergeGeometries(geometries, false);
  merged.computeVertexNormals();
  return merged;
}

/**
 * Generates geometry for 2x2 large off-road wheels
 */
function createWheelLargeGeometry(def) {
  const { width, length, height } = def;
  const geometries = [];
  const bodyW = width * STUD_SPACING - 0.04;
  const bodyL = length * STUD_SPACING - 0.04;

  // Central chassis box
  const chassisGeo = new THREE.BoxGeometry(bodyW, height, bodyL);
  chassisGeo.translate(0, height / 2, 0);
  geometries.push(chassisGeo);

  // 2 Large rugged wheels on left & right
  const tireRadius = 0.85;
  const tireWidth = 0.45;
  const xOffset = bodyW / 2 + tireWidth / 2 + 0.06;

  [-xOffset, xOffset].forEach(x => {
    const tireGeo = new THREE.CylinderGeometry(tireRadius, tireRadius, tireWidth, 24);
    tireGeo.rotateZ(Math.PI / 2);
    tireGeo.translate(x, 0.55, 0);
    geometries.push(tireGeo);

    const rimGeo = new THREE.CylinderGeometry(tireRadius * 0.55, tireRadius * 0.55, tireWidth + 0.02, 16);
    rimGeo.rotateZ(Math.PI / 2);
    rimGeo.translate(x, 0.55, 0);
    geometries.push(rimGeo);
  });

  // Top 2x2 studs
  for (let ix = 0; ix < width; ix++) {
    for (let iz = 0; iz < length; iz++) {
      const sx = (ix - (width - 1) / 2) * STUD_SPACING;
      const sz = (iz - (length - 1) / 2) * STUD_SPACING;
      const studGeo = createStudGeometry(sx, height, sz);
      geometries.push(studGeo);
    }
  }

  const merged = BufferGeometryUtils.mergeGeometries(geometries, false);
  merged.computeVertexNormals();
  return merged;
}

/**
 * Generates geometry for 1x3 vehicle car door (left or right)
 */
function createCarDoorGeometry(def, side = 'left') {
  const { width, length, height } = def;
  const geometries = [];
  const bodyW = width * STUD_SPACING - 0.04;
  const bodyL = length * STUD_SPACING - 0.04;
  const doorThickness = 0.28;

  // Lower solid door body
  const lowerHeight = height * 0.55;
  const lowerGeo = new THREE.BoxGeometry(doorThickness, lowerHeight, bodyL);
  lowerGeo.translate(0, lowerHeight / 2, 0);
  geometries.push(lowerGeo);

  // Upper window pillars & frame (hollow window opening)
  const upperHeight = height - lowerHeight;
  const pillarW = 0.25;

  // Front pillar
  const pillarFront = new THREE.BoxGeometry(doorThickness, upperHeight, pillarW);
  pillarFront.translate(0, lowerHeight + upperHeight / 2, bodyL / 2 - pillarW / 2);
  geometries.push(pillarFront);

  // Back pillar
  const pillarBack = new THREE.BoxGeometry(doorThickness, upperHeight, pillarW);
  pillarBack.translate(0, lowerHeight + upperHeight / 2, -(bodyL / 2 - pillarW / 2));
  geometries.push(pillarBack);

  // Upper window lintel
  const windowTop = new THREE.BoxGeometry(doorThickness, 0.2, bodyL);
  windowTop.translate(0, height - 0.1, 0);
  geometries.push(windowTop);

  // Door handle on outer side
  const handleSign = side === 'left' ? -1 : 1;
  const handle = new THREE.BoxGeometry(0.12, 0.12, 0.45);
  handle.translate(handleSign * (doorThickness / 2 + 0.06), lowerHeight * 0.75, 0.2);
  geometries.push(handle);

  // Top studs: 1 stud at each end
  const s1 = createStudGeometry(0, height, -(length - 1) / 2 * STUD_SPACING);
  const s2 = createStudGeometry(0, height, (length - 1) / 2 * STUD_SPACING);
  geometries.push(s1, s2);

  const merged = BufferGeometryUtils.mergeGeometries(geometries, false);
  merged.computeVertexNormals();
  return merged;
}

/**
 * Generates geometry for 1x2 steering wheel brick
 */
function createSteeringGeometry(def) {
  const { width, length, height } = def;
  const geometries = [];
  const bodyW = width * STUD_SPACING - 0.04;
  const bodyL = length * STUD_SPACING - 0.04;

  // 1x2 low base plate
  const baseH = PLATE_HEIGHT;
  const baseGeo = new THREE.BoxGeometry(bodyW, baseH, bodyL);
  baseGeo.translate(0, baseH / 2, 0);
  geometries.push(baseGeo);

  // Angled steering column
  const column = new THREE.CylinderGeometry(0.08, 0.08, 0.8, 12);
  column.rotateX(Math.PI / 4);
  column.translate(0, baseH + 0.35, -0.1);
  geometries.push(column);

  // Steering wheel ring
  const ring = new THREE.TorusGeometry(0.32, 0.06, 8, 18);
  ring.rotateX(Math.PI / 4);
  ring.translate(0, baseH + 0.65, -0.4);
  geometries.push(ring);

  // Center spoke
  const spoke = new THREE.CylinderGeometry(0.04, 0.04, 0.6, 8);
  spoke.rotateZ(Math.PI / 2);
  spoke.rotateX(Math.PI / 4);
  spoke.translate(0, baseH + 0.65, -0.4);
  geometries.push(spoke);

  // Base stud on the front half
  const stud = createStudGeometry(0, baseH, 0.5 * STUD_SPACING);
  geometries.push(stud);

  const merged = BufferGeometryUtils.mergeGeometries(geometries, false);
  merged.computeVertexNormals();
  return merged;
}

/**
 * Generates geometry for 1x1 headlight / Erling brick with side stud
 */
function createHeadlightGeometry(def) {
  const geometries = [];
  const bodySize = STUD_SPACING - 0.04;

  // Main 1x1 body
  const bodyGeo = new THREE.BoxGeometry(bodySize, def.height, bodySize);
  bodyGeo.translate(0, def.height / 2, 0);
  geometries.push(bodyGeo);

  // Top stud
  const topStud = createStudGeometry(0, def.height, 0);
  geometries.push(topStud);

  // Front headlight stud protruding forward (+Z)
  const frontStud = new THREE.CylinderGeometry(STUD_RADIUS, STUD_RADIUS, STUD_HEIGHT, 16);
  frontStud.rotateX(Math.PI / 2);
  frontStud.translate(0, def.height * 0.5, bodySize / 2 + STUD_HEIGHT / 2);
  geometries.push(frontStud);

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
    case 'door':
      geo = createDoorGeometry(def);
      break;
    case 'window':
      geo = createWindowGeometry(def);
      break;
    case 'windshield':
      geo = createWindshieldGeometry(def);
      break;
    case 'wheel_pair':
      geo = createWheelPairGeometry(def);
      break;
    case 'wheel_large':
      geo = createWheelLargeGeometry(def);
      break;
    case 'car_door_left':
      geo = createCarDoorGeometry(def, 'left');
      break;
    case 'car_door_right':
      geo = createCarDoorGeometry(def, 'right');
      break;
    case 'steering':
      geo = createSteeringGeometry(def);
      break;
    case 'headlight':
      geo = createHeadlightGeometry(def);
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
 * Creates the Baseplate with real 3D studs across the entire field and endless horizon slab
 */
export function createBaseplate(size = 200) {
  const group = new THREE.Group();
  group.name = 'baseplate_group';

  const baseThickness = 0.4;
  const slabSize = 4000; // Extends seamlessly to 4,000 units into the atmospheric horizon

  // Pure authentic Lego Green plastic material
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x00852b,
    roughness: 0.35,
    metalness: 0.05
  });

  // Solid green base slab
  const slabGeo = new THREE.BoxGeometry(slabSize, baseThickness, slabSize);
  slabGeo.translate(0, -baseThickness / 2, 0);

  const slabMesh = new THREE.Mesh(slabGeo, baseMat);
  slabMesh.receiveShadow = true;
  group.add(slabMesh);

  // Real 3D cylinder studs across the entire baseplate (200x200 = 40,000 real 3D studs)
  // All studs point upright (+Y) with real 3D geometry and physical lighting!
  const studCount = size * size;
  const studGeo = new THREE.CylinderGeometry(STUD_RADIUS, STUD_RADIUS, STUD_HEIGHT, 10);
  const instancedStuds = new THREE.InstancedMesh(studGeo, baseMat, studCount);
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

  // Mark slabMesh for raycasting and snapping
  slabMesh.userData = { isBaseplate: true, surfaceY: 0 };

  return group;
}
