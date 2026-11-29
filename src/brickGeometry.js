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
  const frameThick = 0.16;

  // Left frame column
  const colL = new THREE.BoxGeometry(bodyW, height, frameThick);
  colL.translate(0, height / 2, -(bodyL / 2 - frameThick / 2));
  geometries.push(colL);

  // Right frame column
  const colR = new THREE.BoxGeometry(bodyW, height, frameThick);
  colR.translate(0, height / 2, bodyL / 2 - frameThick / 2);
  geometries.push(colR);

  // Top frame header
  const topH = 0.22;
  const topHeader = new THREE.BoxGeometry(bodyW, topH, bodyL);
  topHeader.translate(0, height - topH / 2, 0);
  geometries.push(topHeader);

  // Bottom threshold
  const botH = 0.12;
  const bottomThresh = new THREE.BoxGeometry(bodyW, botH, bodyL);
  bottomThresh.translate(0, botH / 2, 0);
  geometries.push(bottomThresh);

  // Recessed door panel
  const panelHeight = height - (topH + botH);
  const panelLength = bodyL - frameThick * 2;
  const panel = new THREE.BoxGeometry(bodyW * 0.45, panelHeight, panelLength);
  panel.translate(0, botH + panelHeight / 2, 0);
  geometries.push(panel);

  // Door handle (knob)
  const knob = new THREE.CylinderGeometry(0.06, 0.06, 0.12, 10);
  knob.rotateZ(Math.PI / 2);
  knob.translate(bodyW * 0.28, height * 0.45, panelLength * 0.28);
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
 * Generates geometry for window with frame and transparent glass pane
 * Multi-material: Group 0 = Frame, Group 1 = Glass
 */
function createWindowGeometry(def) {
  const { width, length, height } = def;
  const frameGeos = [];
  const bodyW = width * STUD_SPACING - 0.04;
  const bodyL = length * STUD_SPACING - 0.04;
  const frameThick = 0.14;

  // Outer frame: left, right, top, bottom
  const colL = new THREE.BoxGeometry(bodyW, height, frameThick);
  colL.translate(0, height / 2, -(bodyL / 2 - frameThick / 2));
  frameGeos.push(colL);

  const colR = new THREE.BoxGeometry(bodyW, height, frameThick);
  colR.translate(0, height / 2, bodyL / 2 - frameThick / 2);
  frameGeos.push(colR);

  const topH = 0.18;
  const topHeader = new THREE.BoxGeometry(bodyW, topH, bodyL);
  topHeader.translate(0, height - topH / 2, 0);
  frameGeos.push(topHeader);

  const botH = 0.14;
  const bottomSill = new THREE.BoxGeometry(bodyW, botH, bodyL);
  bottomSill.translate(0, botH / 2, 0);
  frameGeos.push(bottomSill);

  // Window mullions (cross bars on the frame) for length >= 2
  if (length >= 2) {
    const midH = new THREE.BoxGeometry(bodyW * 0.5, 0.08, bodyL - frameThick * 2);
    midH.translate(0, height / 2, 0);
    frameGeos.push(midH);

    const midV = new THREE.BoxGeometry(bodyW * 0.5, height - (topH + botH), 0.08);
    midV.translate(0, height / 2, 0);
    frameGeos.push(midV);
  }

  // Top studs on the frame
  for (let ix = 0; ix < width; ix++) {
    for (let iz = 0; iz < length; iz++) {
      const sx = (ix - (width - 1) / 2) * STUD_SPACING;
      const sz = (iz - (length - 1) / 2) * STUD_SPACING;
      const studGeo = createStudGeometry(sx, height, sz);
      frameGeos.push(studGeo);
    }
  }

  const frameMerged = BufferGeometryUtils.mergeGeometries(frameGeos, false);

  // Group 1: Crystal-Clear Transparent Glass Pane
  const paneGeo = new THREE.BoxGeometry(0.06, height - (topH + botH), bodyL - frameThick * 2);
  paneGeo.translate(0, botH + (height - (topH + botH)) / 2, 0);

  // Multi-material merge (true preserves groups so Group 0 = Frame, Group 1 = Glass)
  const merged = BufferGeometryUtils.mergeGeometries([frameMerged, paneGeo], true);
  merged.computeVertexNormals();
  return merged;
}

/**
 * Generates geometry for pure glass pane
 */
function createGlassPaneGeometry(def) {
  const { width, length, height } = def;
  const geometries = [];
  const bodyW = width * STUD_SPACING - 0.04;
  const bodyL = length * STUD_SPACING - 0.04;

  // Solid transparent glass slab
  const glassBody = new THREE.BoxGeometry(bodyW * 0.28, height, bodyL);
  glassBody.translate(0, height / 2, 0);
  geometries.push(glassBody);

  // Top studs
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
 * Generates geometry for 2x4 aerodynamic windshield
 * Multi-material: Group 0 = Frame, Group 1 = Glass Canopy
 */
function createWindshieldGeometry(def) {
  const { width, length, height } = def;
  const frameGeos = [];
  const bodyW = width * STUD_SPACING - 0.04;
  const bodyL = length * STUD_SPACING - 0.04;

  // Base 2x4 plate frame
  const baseH = 0.2;
  const baseGeo = new THREE.BoxGeometry(bodyW, baseH, bodyL);
  baseGeo.translate(0, baseH / 2, 0);
  frameGeos.push(baseGeo);

  // Top header ridge across the top back (+X)
  const headerW = 0.45;
  const headerH = 0.18;
  const headerGeo = new THREE.BoxGeometry(headerW, headerH, bodyL);
  headerGeo.translate(bodyW / 2 - headerW / 2, height - headerH / 2, 0);
  frameGeos.push(headerGeo);

  // Top header studs (1x4 studs across the top ridge)
  for (let iz = 0; iz < length; iz++) {
    const sz = (iz - (length - 1) / 2) * STUD_SPACING;
    const studGeo = createStudGeometry(bodyW / 2 - headerW / 2, height, sz);
    frameGeos.push(studGeo);
  }

  const frameMerged = BufferGeometryUtils.mergeGeometries(frameGeos, false);

  // Group 1: Slanted transparent glass canopy sloping from front (-X) up to roof (+X)
  const shape = new THREE.Shape();
  const halfW = bodyW / 2;
  shape.moveTo(-halfW + 0.08, baseH);
  shape.lineTo(halfW - headerW, baseH);
  shape.lineTo(halfW - headerW, height - 0.02);
  shape.lineTo(-halfW + 0.16, baseH + 0.06);
  shape.closePath();

  // Extrude along Z across the 4-stud width of the car
  const extrudeSettings = { steps: 1, depth: bodyL - 0.08, bevelEnabled: false };
  const canopyGeo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
  canopyGeo.translate(0, 0, -(bodyL - 0.08) / 2);

  // Multi-material merge
  const merged = BufferGeometryUtils.mergeGeometries([frameMerged, canopyGeo], true);
  merged.computeVertexNormals();
  return merged;
}

/**
 * Generates geometry for classic picket fence
 */
function createFenceGeometry(def) {
  const { width, length, height } = def;
  const geometries = [];
  const bodyL = length * STUD_SPACING - 0.04;

  // Bottom rail
  const railH = 0.16;
  const railThick = 0.18;
  const botRail = new THREE.BoxGeometry(railThick, railH, bodyL);
  botRail.translate(0, railH / 2, 0);
  geometries.push(botRail);

  // Top handrail
  const topRail = new THREE.BoxGeometry(railThick + 0.04, railH, bodyL);
  topRail.translate(0, height - railH / 2, 0);
  geometries.push(topRail);

  // Vertical pickets / posts
  const postThick = 0.2;
  const postH = height;
  const numPosts = length;
  for (let i = 0; i < numPosts; i++) {
    const zPos = (i - (numPosts - 1) / 2) * STUD_SPACING;
    const postGeo = new THREE.BoxGeometry(postThick, postH, postThick);
    postGeo.translate(0, postH / 2, zPos);
    geometries.push(postGeo);

    // Top stud
    const studGeo = createStudGeometry(0, height, zPos);
    geometries.push(studGeo);
  }

  const merged = BufferGeometryUtils.mergeGeometries(geometries, false);
  merged.computeVertexNormals();
  return merged;
}

/**
 * Generates geometry for lattice / spindle fence railing
 */
function createFenceLatticeGeometry(def) {
  const { width, length, height } = def;
  const geometries = [];
  const bodyL = length * STUD_SPACING - 0.04;

  // Outer frame: Top and bottom rails
  const railH = 0.18;
  const railThick = 0.18;
  const botRail = new THREE.BoxGeometry(railThick, railH, bodyL);
  botRail.translate(0, railH / 2, 0);
  geometries.push(botRail);

  const topRail = new THREE.BoxGeometry(railThick + 0.04, railH, bodyL);
  topRail.translate(0, height - railH / 2, 0);
  geometries.push(topRail);

  // End posts on left and right
  const postW = 0.22;
  const postL = new THREE.BoxGeometry(postW, height, postW);
  postL.translate(0, height / 2, -(bodyL / 2 - postW / 2));
  geometries.push(postL);

  const postR = new THREE.BoxGeometry(postW, height, postW);
  postR.translate(0, height / 2, bodyL / 2 - postW / 2);
  geometries.push(postR);

  // Vertical spindles inside
  const innerH = height - railH * 2;
  const numSpindles = length * 2 - 1;
  const spindleSpacing = (bodyL - postW * 2) / (numSpindles + 1);
  for (let i = 1; i <= numSpindles; i++) {
    const zPos = -(bodyL / 2 - postW) + i * spindleSpacing;
    const spindle = new THREE.CylinderGeometry(0.04, 0.04, innerH, 8);
    spindle.translate(0, railH + innerH / 2, zPos);
    geometries.push(spindle);
  }

  // Top studs
  for (let i = 0; i < length; i++) {
    const zPos = (i - (length - 1) / 2) * STUD_SPACING;
    const studGeo = createStudGeometry(0, height, zPos);
    geometries.push(studGeo);
  }

  const merged = BufferGeometryUtils.mergeGeometries(geometries, false);
  merged.computeVertexNormals();
  return merged;
}

/**
 * Generates geometry for single wheel on 1x2 brick (left or right side)
 * Group 0 = Chassis + Hubcap + Studs
 * Group 1 = Real Charcoal Rubber Tire (touches ground at y = 0)
 */
function createSingleWheelGeometry(def, side = 'left', isLarge = false) {
  const { width, length, height } = def;
  const chassisGeos = [];
  const tireGeos = [];

  const bodyW = width * STUD_SPACING - 0.04;
  const bodyL = length * STUD_SPACING - 0.04;

  // 1x2 Base chassis block
  const chassisGeo = new THREE.BoxGeometry(bodyW, height, bodyL);
  chassisGeo.translate(0, height / 2, 0);
  chassisGeos.push(chassisGeo);

  // Top 1x2 studs
  for (let iz = 0; iz < length; iz++) {
    const sz = (iz - (length - 1) / 2) * STUD_SPACING;
    const studGeo = createStudGeometry(0, height, sz);
    chassisGeos.push(studGeo);
  }

  // Wheel dimensions (bottom extends to y = -0.40 so when placed at layer 1, wheels touch ground at y = 0 and chassis is elevated by 0.40)
  const tireRadius = isLarge ? 0.65 : 0.50;
  const tireWidth = isLarge ? 0.36 : 0.24;
  const rimRadius = isLarge ? 0.36 : 0.30;
  const rimWidth = isLarge ? 0.36 : 0.26;
  const sign = side === 'left' ? -1 : 1;
  const xPos = sign * (bodyW / 2 + tireWidth / 2 + 0.02);
  const yPos = -0.40 + tireRadius; // touches ground at y = 0 when at layer 1

  // Axle pin connecting chassis to wheel
  const pinGeo = new THREE.CylinderGeometry(0.12, 0.12, tireWidth + 0.06, 12);
  pinGeo.rotateZ(Math.PI / 2);
  pinGeo.translate(sign * (bodyW / 2 + 0.04), yPos, 0);
  chassisGeos.push(pinGeo);

  // Wheel Hubcap / Rim (Group 0 - chassis color)
  const rimGeo = new THREE.CylinderGeometry(rimRadius, rimRadius, rimWidth, 16);
  rimGeo.rotateZ(Math.PI / 2);
  rimGeo.translate(xPos, yPos, 0);
  chassisGeos.push(rimGeo);

  // Rubber Tire (Group 1 - real charcoal rubber)
  const tireGeo = new THREE.CylinderGeometry(tireRadius, tireRadius, tireWidth, isLarge ? 24 : 20);
  tireGeo.rotateZ(Math.PI / 2);
  tireGeo.translate(xPos, yPos, 0);
  tireGeos.push(tireGeo);

  const chassisMerged = BufferGeometryUtils.mergeGeometries(chassisGeos, false);
  const tireMerged = BufferGeometryUtils.mergeGeometries(tireGeos, false);

  const merged = BufferGeometryUtils.mergeGeometries([chassisMerged, tireMerged], true);
  merged.computeVertexNormals();
  return merged;
}

/**
 * Generates geometry for 2x2 wheel axle pair (Left & Right wheels on 2x2 base)
 * Group 0 = Chassis + Hubcaps + Studs
 * Group 1 = Real Charcoal Rubber Tires (touches ground at y = 0)
 */
function createWheelAxleGeometry(def) {
  const { width, length, height } = def;
  const chassisGeos = [];
  const tireGeos = [];

  const bodyW = width * STUD_SPACING - 0.04;
  const bodyL = length * STUD_SPACING - 0.04;

  // 2x2 Chassis block
  const chassisGeo = new THREE.BoxGeometry(bodyW, height, bodyL);
  chassisGeo.translate(0, height / 2, 0);
  chassisGeos.push(chassisGeo);

  // Top 2x2 studs
  for (let ix = 0; ix < width; ix++) {
    for (let iz = 0; iz < length; iz++) {
      const sx = (ix - (width - 1) / 2) * STUD_SPACING;
      const sz = (iz - (length - 1) / 2) * STUD_SPACING;
      const studGeo = createStudGeometry(sx, height, sz);
      chassisGeos.push(studGeo);
    }
  }

  // Wheels on Left and Right sides (bottom extends to y = -0.40)
  const tireRadius = 0.50;
  const tireWidth = 0.28;
  const rimRadius = 0.30;
  const rimWidth = 0.30;
  const yPos = -0.40 + tireRadius; // 0.10: touches ground at y = 0 when at layer 1

  [-1, 1].forEach(sign => {
    const xPos = sign * (bodyW / 2 + tireWidth / 2 + 0.03);

    // Axle pin
    const pinGeo = new THREE.CylinderGeometry(0.12, 0.12, tireWidth + 0.08, 12);
    pinGeo.rotateZ(Math.PI / 2);
    pinGeo.translate(sign * (bodyW / 2 + 0.06), yPos, 0);
    chassisGeos.push(pinGeo);

    // Rim
    const rimGeo = new THREE.CylinderGeometry(rimRadius, rimRadius, rimWidth, 16);
    rimGeo.rotateZ(Math.PI / 2);
    rimGeo.translate(xPos, yPos, 0);
    chassisGeos.push(rimGeo);

    // Tire
    const tireGeo = new THREE.CylinderGeometry(tireRadius, tireRadius, tireWidth, 20);
    tireGeo.rotateZ(Math.PI / 2);
    tireGeo.translate(xPos, yPos, 0);
    tireGeos.push(tireGeo);
  });

  const chassisMerged = BufferGeometryUtils.mergeGeometries(chassisGeos, false);
  const tireMerged = BufferGeometryUtils.mergeGeometries(tireGeos, false);

  const merged = BufferGeometryUtils.mergeGeometries([chassisMerged, tireMerged], true);
  merged.computeVertexNormals();
  return merged;
}

/**
 * Generates geometry for 2x4 car wheel chassis (4 wheels: front & rear, left & right)
 * Group 0 = Chassis + Hubcaps + Studs
 * Group 1 = Real Charcoal Rubber Tires (touches ground at y = 0)
 */
function createWheelChassisGeometry(def) {
  const { width, length, height } = def;
  const chassisGeos = [];
  const tireGeos = [];

  const bodyW = width * STUD_SPACING - 0.04;
  const bodyL = length * STUD_SPACING - 0.04;

  // 2x4 Chassis block
  const chassisGeo = new THREE.BoxGeometry(bodyW, height, bodyL);
  chassisGeo.translate(0, height / 2, 0);
  chassisGeos.push(chassisGeo);

  // Top 2x4 studs
  for (let ix = 0; ix < width; ix++) {
    for (let iz = 0; iz < length; iz++) {
      const sx = (ix - (width - 1) / 2) * STUD_SPACING;
      const sz = (iz - (length - 1) / 2) * STUD_SPACING;
      const studGeo = createStudGeometry(sx, height, sz);
      chassisGeos.push(studGeo);
    }
  }

  // 4 Wheels (bottom extends to y = -0.40)
  const tireRadius = 0.50;
  const tireWidth = 0.28;
  const rimRadius = 0.30;
  const rimWidth = 0.30;
  const yPos = -0.40 + tireRadius; // 0.10: touches ground at y = 0 when at layer 1
  const zOffsets = [-1.0 * STUD_SPACING, 1.0 * STUD_SPACING];

  zOffsets.forEach(z => {
    [-1, 1].forEach(sign => {
      const xPos = sign * (bodyW / 2 + tireWidth / 2 + 0.03);

      const pinGeo = new THREE.CylinderGeometry(0.12, 0.12, tireWidth + 0.08, 12);
      pinGeo.rotateZ(Math.PI / 2);
      pinGeo.translate(sign * (bodyW / 2 + 0.06), yPos, z);
      chassisGeos.push(pinGeo);

      const rimGeo = new THREE.CylinderGeometry(rimRadius, rimRadius, rimWidth, 16);
      rimGeo.rotateZ(Math.PI / 2);
      rimGeo.translate(xPos, yPos, z);
      chassisGeos.push(rimGeo);

      const tireGeo = new THREE.CylinderGeometry(tireRadius, tireRadius, tireWidth, 20);
      tireGeo.rotateZ(Math.PI / 2);
      tireGeo.translate(xPos, yPos, z);
      tireGeos.push(tireGeo);
    });
  });

  const chassisMerged = BufferGeometryUtils.mergeGeometries(chassisGeos, false);
  const tireMerged = BufferGeometryUtils.mergeGeometries(tireGeos, false);

  const merged = BufferGeometryUtils.mergeGeometries([chassisMerged, tireMerged], true);
  merged.computeVertexNormals();
  return merged;
}

/**
 * Generates geometry for 2x2 large off-road wheels
 */
function createWheelLargeGeometry(def) {
  const { width, length, height } = def;
  const chassisGeos = [];
  const tireGeos = [];

  const bodyW = width * STUD_SPACING - 0.04;
  const bodyL = length * STUD_SPACING - 0.04;

  const chassisGeo = new THREE.BoxGeometry(bodyW, height, bodyL);
  chassisGeo.translate(0, height / 2, 0);
  chassisGeos.push(chassisGeo);

  for (let ix = 0; ix < width; ix++) {
    for (let iz = 0; iz < length; iz++) {
      const sx = (ix - (width - 1) / 2) * STUD_SPACING;
      const sz = (iz - (length - 1) / 2) * STUD_SPACING;
      const studGeo = createStudGeometry(sx, height, sz);
      chassisGeos.push(studGeo);
    }
  }

  // 2 Large rugged wheels (bottom extends to y = -0.40)
  const tireRadius = 0.65;
  const tireWidth = 0.38;
  const rimRadius = 0.36;
  const yPos = -0.40 + tireRadius; // 0.25: touches ground at y = 0 when at layer 1

  [-1, 1].forEach(sign => {
    const xPos = sign * (bodyW / 2 + tireWidth / 2 + 0.04);

    const rimGeo = new THREE.CylinderGeometry(rimRadius, rimRadius, tireWidth + 0.02, 16);
    rimGeo.rotateZ(Math.PI / 2);
    rimGeo.translate(xPos, yPos, 0);
    chassisGeos.push(rimGeo);

    const tireGeo = new THREE.CylinderGeometry(tireRadius, tireRadius, tireWidth, 24);
    tireGeo.rotateZ(Math.PI / 2);
    tireGeo.translate(xPos, yPos, 0);
    tireGeos.push(tireGeo);
  });

  const chassisMerged = BufferGeometryUtils.mergeGeometries(chassisGeos, false);
  const tireMerged = BufferGeometryUtils.mergeGeometries(tireGeos, false);

  const merged = BufferGeometryUtils.mergeGeometries([chassisMerged, tireMerged], true);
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
      const yPos = -0.40 + wheelRadius;
      wheelGeo.translate(x, yPos, z);
      geometries.push(wheelGeo);
    });
  });

  const merged = BufferGeometryUtils.mergeGeometries(geometries, false);
  merged.computeVertexNormals();
  return merged;
}

/**
 * Generates geometry for minifigure head with classic face & hollow stud
 */
function createMinifigHeadGeometry(def) {
  const geometries = [];
  const headR = 0.44;
  const headH = 0.82;

  // Main head cylinder
  const headGeo = new THREE.CylinderGeometry(headR, headR, headH, 20);
  headGeo.translate(0, headH / 2 + 0.1, 0);
  geometries.push(headGeo);

  // Rounded top chin/cap bevel
  const topRim = new THREE.CylinderGeometry(headR * 0.9, headR, 0.1, 20);
  topRim.translate(0, headH + 0.15, 0);
  geometries.push(topRim);

  // Neck ring
  const neck = new THREE.CylinderGeometry(0.24, 0.24, 0.15, 16);
  neck.translate(0, 0.075, 0);
  geometries.push(neck);

  // Top stud with center hole (iconic Lego minifigure head!)
  const stud = new THREE.CylinderGeometry(STUD_RADIUS, STUD_RADIUS, STUD_HEIGHT, 16);
  stud.translate(0, def.height, 0);
  geometries.push(stud);

  // Eyes (2 small protruding pupils on +X front face)
  const eyeR = 0.045;
  const eyeL = new THREE.SphereGeometry(eyeR, 8, 8);
  eyeL.translate(headR * 0.94, headH * 0.55, -0.16);
  geometries.push(eyeL);

  const eyeR_geo = new THREE.SphereGeometry(eyeR, 8, 8);
  eyeR_geo.translate(headR * 0.94, headH * 0.55, 0.16);
  geometries.push(eyeR_geo);

  // Smile arc
  const smile = new THREE.TorusGeometry(0.14, 0.025, 6, 12, Math.PI * 0.8);
  smile.rotateY(Math.PI / 2);
  smile.rotateZ(Math.PI * 1.1);
  smile.translate(headR * 0.94, headH * 0.38, 0);
  geometries.push(smile);

  const merged = BufferGeometryUtils.mergeGeometries(geometries, false);
  merged.computeVertexNormals();
  return merged;
}

/**
 * Generates geometry for minifigure torso with angled arms and claw hands
 */
function createMinifigTorsoGeometry(def) {
  const { width, length, height } = def;
  const geometries = [];
  const bodyW = width * STUD_SPACING - 0.04;
  const bodyL = length * STUD_SPACING - 0.04;

  // Trapezoidal torso (wider at waist, narrower at shoulders)
  const shape = new THREE.Shape();
  const botHalfL = bodyL / 2;
  const topHalfL = (bodyL * 0.74) / 2;
  shape.moveTo(-botHalfL, 0);
  shape.lineTo(botHalfL, 0);
  shape.lineTo(topHalfL, height);
  shape.lineTo(-topHalfL, height);
  shape.closePath();

  const extrudeSettings = { steps: 1, depth: bodyW, bevelEnabled: false };
  const torsoGeo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
  torsoGeo.rotateY(Math.PI / 2);
  torsoGeo.translate(0, 0, 0);
  geometries.push(torsoGeo);

  // Neck post on top
  const neckPost = new THREE.CylinderGeometry(0.22, 0.22, 0.25, 16);
  neckPost.translate(0, height + 0.125, 0);
  geometries.push(neckPost);

  // Left & Right Arms
  [-1, 1].forEach(side => {
    // Upper arm angled down/forward
    const arm = new THREE.CylinderGeometry(0.14, 0.12, 0.7, 12);
    arm.rotateZ(side * 0.35);
    arm.rotateX(0.25);
    arm.translate(0, height * 0.55, side * (topHalfL + 0.12));
    geometries.push(arm);

    // Hand (Iconic Lego C-clamp claw)
    const hand = new THREE.TorusGeometry(0.12, 0.035, 6, 14, Math.PI * 1.4);
    hand.rotateY(Math.PI / 2);
    hand.rotateX(-0.3);
    hand.translate(0, height * 0.2, side * (topHalfL + 0.22));
    geometries.push(hand);
  });

  // Top studs (2 studs on shoulders for connecting pieces)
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
 * Generates geometry for minifigure legs & hips
 */
function createMinifigLegsGeometry(def) {
  const { width, length, height } = def;
  const geometries = [];
  const bodyW = width * STUD_SPACING - 0.04;
  const bodyL = length * STUD_SPACING - 0.04;

  // Hips block at top
  const hipHeight = 0.35;
  const hipGeo = new THREE.BoxGeometry(bodyW, hipHeight, bodyL);
  hipGeo.translate(0, height - hipHeight / 2, 0);
  geometries.push(hipGeo);

  // 2 Legs (left and right)
  const legHeight = height - hipHeight;
  const legLength = bodyL * 0.44;
  const legW = bodyW;
  const zOffsets = [-bodyL * 0.26, bodyL * 0.26];

  zOffsets.forEach(z => {
    // Leg column
    const leg = new THREE.BoxGeometry(legW, legHeight, legLength);
    leg.translate(0, legHeight / 2, z);
    geometries.push(leg);

    // Front foot extension (toe)
    const toe = new THREE.BoxGeometry(0.18, 0.22, legLength);
    toe.translate(legW / 2 + 0.08, 0.11, z);
    geometries.push(toe);
  });

  // Top hip studs (2 studs connecting to torso)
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
 * Generates geometry for minifigure cap
 */
function createMinifigCapGeometry(def) {
  const geometries = [];
  const capR = 0.48;

  // Dome cap
  const dome = new THREE.SphereGeometry(capR, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5);
  dome.translate(0, 0.1, 0);
  geometries.push(dome);

  // Visor brim extending forward (+X)
  const visor = new THREE.CylinderGeometry(capR * 1.3, capR * 1.3, 0.08, 16, 1, false, -Math.PI * 0.35, Math.PI * 0.7);
  visor.translate(capR * 0.35, 0.12, 0);
  geometries.push(visor);

  // Top button knob
  const button = new THREE.CylinderGeometry(0.08, 0.08, 0.06, 10);
  button.translate(0, capR + 0.1, 0);
  geometries.push(button);

  const merged = BufferGeometryUtils.mergeGeometries(geometries, false);
  merged.computeVertexNormals();
  return merged;
}

/**
 * Generates geometry for minifigure hairpiece
 */
function createMinifigHairGeometry(def) {
  const geometries = [];
  const headR = 0.48;

  // Stylized hair helmet/cap
  const crown = new THREE.SphereGeometry(headR, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55);
  crown.translate(0, 0.15, 0);
  geometries.push(crown);

  // Sideburns
  const sideL = new THREE.BoxGeometry(0.12, 0.45, 0.12);
  sideL.translate(-0.15, 0.15, headR * 0.75);
  geometries.push(sideL);

  const sideR = new THREE.BoxGeometry(0.12, 0.45, 0.12);
  sideR.translate(-0.15, 0.15, -headR * 0.75);
  geometries.push(sideR);

  // Swept fringe on forehead (+X)
  const fringe = new THREE.CylinderGeometry(0.12, 0.18, 0.65, 12);
  fringe.rotateZ(Math.PI / 2);
  fringe.translate(headR * 0.55, 0.35, 0);
  geometries.push(fringe);

  const merged = BufferGeometryUtils.mergeGeometries(geometries, false);
  merged.computeVertexNormals();
  return merged;
}

/**
 * Generates geometry for complete minifigure (Legs + Torso + Head + Cap)
 */
function createMinifigCompleteGeometry(def) {
  const geometries = [];
  // 1. Legs at y = 0..1.2
  const legs = createMinifigLegsGeometry({ width: 1, length: 2, height: 1.2 });
  geometries.push(legs);

  // 2. Torso at y = 1.2..2.4
  const torso = createMinifigTorsoGeometry({ width: 1, length: 2, height: 1.2 });
  torso.translate(0, 1.2, 0);
  geometries.push(torso);

  // 3. Head at y = 2.4..3.6
  const head = createMinifigHeadGeometry({ width: 1, length: 1, height: 1.2 });
  head.translate(0, 2.4, 0);
  geometries.push(head);

  // 4. Cap on head at y = 3.4
  const cap = createMinifigCapGeometry({ width: 1, length: 1, height: 0.4 });
  cap.translate(0, 3.4, 0);
  geometries.push(cap);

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
    case 'wheel_single_left':
      geo = createSingleWheelGeometry(def, 'left', false);
      break;
    case 'wheel_single_right':
      geo = createSingleWheelGeometry(def, 'right', false);
      break;
    case 'wheel_single_large_left':
      geo = createSingleWheelGeometry(def, 'left', true);
      break;
    case 'wheel_single_large_right':
      geo = createSingleWheelGeometry(def, 'right', true);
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
    case 'glass':
      geo = createGlassPaneGeometry(def);
      break;
    case 'fence':
      geo = createFenceGeometry(def);
      break;
    case 'fence_lattice':
      geo = createFenceLatticeGeometry(def);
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
    case 'minifig_complete':
      geo = createMinifigCompleteGeometry(def);
      break;
    case 'minifig_head':
      geo = createMinifigHeadGeometry(def);
      break;
    case 'minifig_torso':
      geo = createMinifigTorsoGeometry(def);
      break;
    case 'minifig_legs':
      geo = createMinifigLegsGeometry(def);
      break;
    case 'minifig_cap':
      geo = createMinifigCapGeometry(def);
      break;
    case 'minifig_hair':
      geo = createMinifigHairGeometry(def);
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
