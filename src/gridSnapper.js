import * as THREE from 'three';
import {
  STUD_SPACING,
  PLATE_HEIGHT,
  BASEPLATE_SIZE,
  BRICK_MAP
} from './constants.js';

export const LAYER_HEIGHT = PLATE_HEIGHT; // 0.4

/**
 * Snap floating coordinate to integer stud or half-stud depending on dimension parity
 */
export function snapCoordinate(val, dim) {
  if (dim % 2 === 1) {
    // Odd size: center should be integer (e.g. -2, -1, 0, 1, 2)
    return Math.round(val);
  } else {
    // Even size: center should be half-integer (e.g. -1.5, -0.5, 0.5, 1.5)
    return Math.floor(val) + 0.5;
  }
}

/**
 * Convert world Y to layer index
 */
export function yToLayer(y) {
  return Math.round(y / LAYER_HEIGHT);
}

/**
 * Convert layer index to world Y
 */
export function layerToY(layer) {
  return Number((layer * LAYER_HEIGHT).toFixed(4));
}

/**
 * Returns the effective dimensions of a brick given its rotation angle (0, 90, 180, 270)
 */
export function getEffectiveDimensions(brickDef, rotationDeg) {
  const isQuarterTurn = Math.round(rotationDeg / 90) % 2 !== 0;
  return {
    effWidth: isQuarterTurn ? brickDef.length : brickDef.width,
    effLength: isQuarterTurn ? brickDef.width : brickDef.length,
    layers: Math.round(brickDef.height / LAYER_HEIGHT)
  };
}

/**
 * Computes all stud grid positions and height layers occupied by a brick
 */
export function getOccupiedVoxels(x, bottomLayer, z, effWidth, effLength, layers) {
  const voxels = [];
  const minX = Math.round(x - (effWidth - 1) / 2);
  const maxX = Math.round(x + (effWidth - 1) / 2);
  const minZ = Math.round(z - (effLength - 1) / 2);
  const maxZ = Math.round(z + (effLength - 1) / 2);

  for (let sx = minX; sx <= maxX; sx++) {
    for (let sz = minZ; sz <= maxZ; sz++) {
      for (let ly = bottomLayer; ly < bottomLayer + layers; ly++) {
        voxels.push({ x: sx, layer: ly, z: sz });
      }
    }
  }

  return voxels;
}

/**
 * Voxel Grid Manager to track brick occupancy and fast collision detection
 */
export class VoxelGrid {
  constructor() {
    this.grid = new Map(); // key: "x,layer,z" -> brickInstanceId
  }

  static makeKey(x, layer, z) {
    return `${x},${layer},${z}`;
  }

  clear() {
    this.grid.clear();
  }

  addBrick(brickInstance) {
    const voxels = brickInstance.getVoxels();
    for (const v of voxels) {
      this.grid.set(VoxelGrid.makeKey(v.x, v.layer, v.z), brickInstance.id);
    }
  }

  removeBrick(brickInstance) {
    const voxels = brickInstance.getVoxels();
    for (const v of voxels) {
      this.grid.delete(VoxelGrid.makeKey(v.x, v.layer, v.z));
    }
  }

  isVoxelOccupied(x, layer, z, ignoreBrickId = null) {
    const occupant = this.grid.get(VoxelGrid.makeKey(x, layer, z));
    if (!occupant) return false;
    if (ignoreBrickId && occupant === ignoreBrickId) return false;
    return true;
  }

  canPlaceBrick(voxels, ignoreBrickId = null, allowFloating = false, isWheel = false, isDoor = false) {
    // Check collision
    for (const v of voxels) {
      // Must not be below ground
      if (v.layer < 0) return false;
      // Infinite building boundary (-2000 to +2000 studs)
      const maxHalf = 2000;
      if (v.x < -maxHalf || v.x >= maxHalf || v.z < -maxHalf || v.z >= maxHalf) {
        return false;
      }
      if (this.isVoxelOccupied(v.x, v.layer, v.z, ignoreBrickId)) {
        return false;
      }
    }

    if (allowFloating) return true;

    // Check support: bottom layer must either be on baseplate (layer 0)
    // or rest on at least one brick below
    const minLayer = Math.min(...voxels.map(v => v.layer));
    if (minLayer === 0) {
      return true; // Directly on baseplate
    }
    // Wheel bricks at layer 1 are naturally supported by their wheels resting on the baseplate
    if (isWheel && minLayer === 1) {
      return true;
    }

    let hasSupport = false;
    const bottomVoxels = voxels.filter(v => v.layer === minLayer);
    for (const v of bottomVoxels) {
      if (this.isVoxelOccupied(v.x, minLayer - 1, v.z, ignoreBrickId)) {
        hasSupport = true;
        break;
      }
    }

    // Doors placed at the edge of blocks or vehicles are unconditionally supported
    if (isDoor && (hasSupport || minLayer === 1)) {
      return true;
    }

    return hasSupport;
  }
}
