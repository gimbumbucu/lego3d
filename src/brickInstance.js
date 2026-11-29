import * as THREE from 'three';
import {
  BRICK_MAP,
  COLOR_MAP,
  STUD_SPACING
} from './constants.js';
import { getBrickGeometry } from './brickGeometry.js';
import {
  layerToY,
  getEffectiveDimensions,
  getOccupiedVoxels
} from './gridSnapper.js';

let nextBrickId = 1;

/**
 * Creates crystal-clear transparent glass material for windows and windshields
 */
export function createLegoGlassMaterial() {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(0xa8e5ff), // Authentic Lego trans-light-blue / clear glass tint
    roughness: 0.04,
    metalness: 0.08,
    transparent: true,
    opacity: 0.35,
    depthWrite: false
  });
}

/**
 * Creates real charcoal rubber tire material for vehicle wheels
 */
export function createLegoTireMaterial() {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x1a1d22), // Real Lego Rubber Tire Charcoal Black
    roughness: 0.88,
    metalness: 0.08
  });
}

/**
 * Creates plastic material for a given Lego color
 */
export function createLegoMaterial(colorDef, options = {}) {
  const color = new THREE.Color(colorDef.hex);
  const isTrans = !!colorDef.transparent;

  return new THREE.MeshStandardMaterial({
    color: color,
    roughness: isTrans ? 0.1 : 0.28,
    metalness: 0.03,
    transparent: isTrans || options.opacity !== undefined,
    opacity: options.opacity !== undefined ? options.opacity : (isTrans ? (colorDef.opacity || 0.7) : 1.0),
    depthWrite: isTrans ? false : true,
    roughnessMap: null
  });
}

export class BrickInstance {
  constructor(defId, colorId, x, layer, z, rotation = 0, id = null) {
    this.id = id || `brick_${nextBrickId++}`;
    this.defId = defId;
    this.colorId = colorId;
    this.x = x;
    this.layer = layer;
    this.z = z;
    this.rotation = rotation % 360;

    this.def = BRICK_MAP.get(defId);
    if (!this.def) throw new Error(`Unknown brick definition ${defId}`);

    this.colorDef = COLOR_MAP.get(colorId) || COLOR_MAP.get('red');
    this.mesh = this.createMesh();
  }

  createMesh() {
    const geo = getBrickGeometry(this.defId);
    let mat;

    if (geo.groups && geo.groups.length > 1) {
      // Multi-material: Group 0 is Body/Frame, Group 1 is Secondary (Tire or Glass)
      const frameMat = createLegoMaterial(this.colorDef);
      const secondaryMat = this.def.type.includes('wheel')
        ? createLegoTireMaterial()
        : createLegoGlassMaterial();
      mat = [frameMat, secondaryMat];
    } else if (this.def.type === 'glass') {
      mat = createLegoGlassMaterial();
    } else {
      mat = createLegoMaterial(this.colorDef);
    }

    const mesh = new THREE.Mesh(geo, mat);

    mesh.castShadow = true;
    mesh.receiveShadow = true;

    mesh.position.set(this.x, layerToY(this.layer), this.z);
    mesh.rotation.y = THREE.MathUtils.degToRad(this.rotation);

    mesh.userData = {
      isBrick: true,
      brickInstance: this
    };

    return mesh;
  }

  getEffectiveDims() {
    return getEffectiveDimensions(this.def, this.rotation);
  }

  getVoxels() {
    const dims = this.getEffectiveDims();
    return getOccupiedVoxels(this.x, this.layer, this.z, dims.effWidth, dims.effLength, dims.layers);
  }

  setColor(newColorId) {
    this.colorId = newColorId;
    this.colorDef = COLOR_MAP.get(newColorId) || COLOR_MAP.get('red');
    if (this.mesh) {
      if (Array.isArray(this.mesh.material)) {
        if (this.mesh.material[0]) this.mesh.material[0].dispose();
        this.mesh.material[0] = createLegoMaterial(this.colorDef);
      } else {
        if (this.mesh.material) this.mesh.material.dispose();
        this.mesh.material = (this.def.type === 'glass') ? createLegoGlassMaterial() : createLegoMaterial(this.colorDef);
      }
    }
  }

  setHighlight(isHighlighted, highlightColor = 0x38bdf8) {
    if (!this.mesh || !this.mesh.material) return;
    const mats = Array.isArray(this.mesh.material) ? this.mesh.material : [this.mesh.material];
    mats.forEach((mat, idx) => {
      if (isHighlighted) {
        mat.emissive = new THREE.Color(highlightColor);
        mat.emissiveIntensity = idx === 1 ? 0.25 : 0.45;
      } else {
        mat.emissive = new THREE.Color(0x000000);
        mat.emissiveIntensity = 0.0;
      }
    });
  }

  dispose() {
    if (this.mesh) {
      if (Array.isArray(this.mesh.material)) {
        this.mesh.material.forEach(m => m.dispose());
      } else if (this.mesh.material) {
        this.mesh.material.dispose();
      }
      this.mesh.userData = null;
      this.mesh = null;
    }
  }

  toJSON() {
    return {
      id: this.id,
      defId: this.defId,
      colorId: this.colorId,
      x: this.x,
      layer: this.layer,
      z: this.z,
      rotation: this.rotation
    };
  }

  static fromJSON(data) {
    return new BrickInstance(
      data.defId,
      data.colorId,
      data.x,
      data.layer,
      data.z,
      data.rotation || 0,
      data.id
    );
  }
}
