import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import confetti from 'canvas-confetti';
import {
  STUD_SPACING,
  BASEPLATE_SIZE,
  BRICK_MAP,
  COLOR_MAP,
  LEGO_COLORS,
  BRICK_DEFINITIONS
} from './constants.js';
import {
  createBaseplate,
  getBrickGeometry
} from './brickGeometry.js';
import {
  snapCoordinate,
  yToLayer,
  layerToY,
  getEffectiveDimensions,
  getOccupiedVoxels,
  VoxelGrid,
  LAYER_HEIGHT
} from './gridSnapper.js';
import { BrickInstance, createLegoMaterial, createLegoGlassMaterial, createLegoTireMaterial } from './brickInstance.js';
import { soundEngine } from './soundEngine.js';
import { PRESET_MODELS } from './presets.js';
import { renderBrickSvg } from './brickSvgRenderer.js';
import { projectManager } from './projectManager.js';
import { getShareableUrl, decodeBuildFromHash } from './urlShare.js';

export class BrickStudioApp {
  constructor() {
    this.container = document.getElementById('canvas-container');
    this.bricks = new Map(); // id -> BrickInstance
    this.voxelGrid = new VoxelGrid();

    // App state
    this.currentMode = 'build'; // 'build' | 'orbit' | 'delete' | 'paint' | 'select'
    this.currentBrickId = 'brick_2x4';
    this.currentColorId = 'red';
    this.currentRotation = 0; // 0, 90, 180, 270

    this.selectedBrick = null;
    this.hoveredBrick = null;

    // History for Undo / Redo
    this.undoStack = [];
    this.redoStack = [];

    // Step-by-step Guide Mode State
    this.guideModeActive = false;
    this.guidePreset = null;
    this.guideCurrentStep = 0;
    this.guideMaxSteps = 0;

    // Three.js core
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.controls = null;
    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();
    this.baseplateGroup = null;

    // Ghost Preview
    this.ghostMesh = null;
    this.ghostValid = false;
    this.ghostPos = { x: 0, layer: 0, z: 0 };
    this.manualLayerOffset = 0;

    this.currentCategory = 'brick';

    this.initThree();
    this.initGhost();
    this.setupEvents();
    this.setupUI();
    this.checkInitialLoad();
    this.animate();
  }

  initThree() {
    this.scene = new THREE.Scene();
    const skyColor = new THREE.Color('#141722');
    this.scene.background = skyColor;
    // Horizon atmospheric fog: seamlessly fades the massive baseplate into the horizon so edges are invisible
    this.scene.fog = new THREE.Fog(skyColor, 80, 220);

    const aspect = this.container.clientWidth / this.container.clientHeight;
    this.camera = new THREE.PerspectiveCamera(45, aspect, 0.1, 1000);
    this.camera.position.set(28, 24, 34);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    // OrbitControls with full 360° spherical rotation in all axes!
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;

    // 360 degree full spherical rotation: allow looking from top, side, and all the way underneath!
    this.controls.minPolarAngle = 0.01;
    this.controls.maxPolarAngle = Math.PI - 0.01;
    this.controls.minDistance = 3;
    this.controls.maxDistance = 160;
    this.controls.target.set(0, 2, 0);

    // 360 Auto-Rotate configuration
    this.controls.autoRotate = false;
    this.controls.autoRotateSpeed = 2.0;

    // Default mouse buttons: Left click handled by our custom picker/placer, Right click orbits
    this.controls.mouseButtons = {
      LEFT: null,
      MIDDLE: THREE.MOUSE.DOLLY,
      RIGHT: THREE.MOUSE.ROTATE
    };

    this.controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN
    };

    // Lights
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x444455, 0.85);
    hemiLight.position.set(0, 50, 0);
    this.scene.add(hemiLight);

    const dirLight1 = new THREE.DirectionalLight(0xffffff, 1.25);
    dirLight1.position.set(25, 40, 20);
    dirLight1.castShadow = true;
    dirLight1.shadow.mapSize.width = 2048;
    dirLight1.shadow.mapSize.height = 2048;
    dirLight1.shadow.camera.near = 0.5;
    dirLight1.shadow.camera.far = 100;
    const shadowD = 75;
    dirLight1.shadow.camera.left = -shadowD;
    dirLight1.shadow.camera.right = shadowD;
    dirLight1.shadow.camera.top = shadowD;
    dirLight1.shadow.camera.bottom = -shadowD;
    dirLight1.shadow.bias = -0.0005;
    this.scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0x90b0e0, 0.45);
    dirLight2.position.set(-25, 20, -20);
    this.scene.add(dirLight2);

    // Bottom light for 360° bottom view illumination
    const bottomLight = new THREE.DirectionalLight(0xffffff, 0.55);
    bottomLight.position.set(0, -35, 0);
    this.scene.add(bottomLight);

    // Baseplate: infinite horizon baseplate with seamless repeating studs
    this.baseplateGroup = createBaseplate(BASEPLATE_SIZE);
    this.scene.add(this.baseplateGroup);
  }

  initGhost() {
    this.updateGhostMesh();
  }

  updateGhostMesh() {
    if (this.ghostMesh) {
      this.scene.remove(this.ghostMesh);
      if (Array.isArray(this.ghostMesh.material)) {
        this.ghostMesh.material.forEach(m => m.dispose());
      } else if (this.ghostMesh.material) {
        this.ghostMesh.material.dispose();
      }
      this.ghostMesh = null;
    }

    const def = BRICK_MAP.get(this.currentBrickId);
    if (!def) return;

    const geo = getBrickGeometry(this.currentBrickId);
    const colorDef = COLOR_MAP.get(this.currentColorId) || COLOR_MAP.get('red');
    const ghostMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(colorDef.hex),
      transparent: true,
      opacity: 0.7,
      roughness: 0.3,
      metalness: 0.1,
      depthWrite: false
    });

    if (geo.groups && geo.groups.length > 1) {
      // Multi-material ghost: Primary (Material 0) + Secondary (Tire or Glass)
      const secondaryMat = def.type.includes('wheel')
        ? createLegoTireMaterial()
        : createLegoGlassMaterial();
      this.ghostMesh = new THREE.Mesh(geo, [ghostMat, secondaryMat]);
    } else if (def.type === 'glass') {
      this.ghostMesh = new THREE.Mesh(geo, createLegoGlassMaterial());
    } else {
      this.ghostMesh = new THREE.Mesh(geo, ghostMat);
    }

    this.ghostMesh.visible = false;
    this.ghostMesh.rotation.y = THREE.MathUtils.degToRad(this.currentRotation);
    this.scene.add(this.ghostMesh);
  }

  setGhostValidity(isValid) {
    this.ghostValid = isValid;
    if (!this.ghostMesh) return;
    const colorDef = COLOR_MAP.get(this.currentColorId) || COLOR_MAP.get('red');
    const mats = Array.isArray(this.ghostMesh.material) ? this.ghostMesh.material : [this.ghostMesh.material];
    mats.forEach((mat, idx) => {
      if (idx === 1) {
        mat.color.set(isValid ? 0xa8e5ff : 0xef4444);
        mat.opacity = isValid ? 0.35 : 0.45;
      } else {
        if (isValid) {
          mat.color.set(colorDef.hex);
          mat.opacity = 0.72;
        } else {
          mat.color.set(0xef4444);
          mat.opacity = 0.45;
        }
      }
    });
  }

  setupEvents() {
    window.addEventListener('resize', () => this.onWindowResize());

    const canvas = this.renderer.domElement;
    let isDragging = false;
    let pointerDownPos = { x: 0, y: 0 };
    let pointerDownTime = 0;

    canvas.addEventListener('pointerdown', (e) => {
      isDragging = false;
      pointerDownPos = { x: e.clientX, y: e.clientY };
      pointerDownTime = Date.now();
    });

    canvas.addEventListener('pointermove', (e) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 6) isDragging = true;
      if (e.pointerType !== 'touch' && this.currentMode !== 'orbit') {
        this.onPointerMove(e);
      }
    });

    canvas.addEventListener('pointerup', (e) => {
      const clickDuration = Date.now() - pointerDownTime;
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);

      if (!isDragging && dist < 10 && clickDuration < 350) {
        if (this.currentMode === 'orbit') {
          return;
        }

        if (e.pointerType === 'touch') {
          this.onPointerMove(e);
          if (this.currentMode !== 'build') {
            this.onPointerClick(e);
          } else {
            if (this.ghostMesh && this.ghostMesh.visible && this.ghostValid) {
              this.placeCurrentGhost();
            }
          }
        } else if (e.button === 0) {
          this.onPointerClick(e);
        }
      }
    });

    canvas.addEventListener('pointerleave', () => {
      if (this.ghostMesh) this.ghostMesh.visible = false;
      this.clearHover();
    });

    window.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        this.saveActiveProject(true);
      } else if (e.key === 'r' || e.key === 'R') {
        this.rotateCurrentBrick();
      } else if (e.key === 'q' || e.key === 'Q') {
        this.adjustHeightLayer(-1);
      } else if (e.key === 'e' || e.key === 'E') {
        this.adjustHeightLayer(1);
      } else if (e.key === 'v' || e.key === 'V') {
        this.setMode('orbit');
      } else if (e.key === 'b' || e.key === 'B') {
        this.setMode('build');
      } else if (e.key === 'd' || e.key === 'D') {
        this.setMode('delete');
      } else if (e.key === 'p' || e.key === 'P') {
        this.setMode('paint');
      } else if (e.key === 's' || e.key === 'S') {
        this.setMode('select');
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (this.selectedBrick) {
          this.removeBrick(this.selectedBrick.id, true);
          this.deselectBrick();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          this.redo();
        } else {
          this.undo();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        this.redo();
      } else if (e.key === ' ') {
        e.preventDefault();
        this.resetCamera();
      }
    });
  }

  onWindowResize() {
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  onPointerMove(e) {
    if (this.currentMode === 'orbit') return;

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.mouse, this.camera);

    const intersectables = [];
    if (this.baseplateGroup && this.baseplateGroup.children[0]) {
      intersectables.push(this.baseplateGroup.children[0]);
    }
    for (const b of this.bricks.values()) {
      if (b.mesh) intersectables.push(b.mesh);
    }

    const intersects = this.raycaster.intersectObjects(intersectables, false);

    if (this.currentMode === 'build') {
      this.clearHover();
      if (intersects.length > 0) {
        this.handleBuildHover(intersects[0]);
      } else {
        if (this.ghostMesh) this.ghostMesh.visible = false;
      }
    } else if (this.currentMode === 'delete' || this.currentMode === 'paint' || this.currentMode === 'select') {
      if (this.ghostMesh) this.ghostMesh.visible = false;
      const brickHit = intersects.find(hit => hit.object.userData && hit.object.userData.isBrick);
      if (brickHit) {
        this.setHoveredBrick(brickHit.object.userData.brickInstance);
      } else {
        this.clearHover();
      }
    }
  }

  handleBuildHover(hit) {
    if (!this.ghostMesh) return;
    this.ghostMesh.visible = true;

    const def = BRICK_MAP.get(this.currentBrickId);
    if (!def) return;

    const { effWidth, effLength, layers } = getEffectiveDimensions(def, this.currentRotation);
    const hitPoint = hit.point;
    const hitNormal = hit.face ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld) : new THREE.Vector3(0, 1, 0);

    const isDoor = def.type && (def.type.includes('door') || def.type === 'door');
    const isWheel = def.type && (def.type.startsWith('wheel') || def.type === 'wheel');

    let targetLayer = 0;
    let targetX = hitPoint.x;
    let targetZ = hitPoint.z;

    if (hit.object.userData && hit.object.userData.isBrick) {
      const hitBrick = hit.object.userData.brickInstance;
      const hitDims = hitBrick.getEffectiveDims();
      const hitBrickTopY = layerToY(hitBrick.layer + hitDims.layers);

      // Doors MUST ALWAYS be placed standing on top of blocks, never stuck sideways!
      if (isDoor || hitNormal.y > 0.25 || hitPoint.y >= hitBrickTopY - 0.35) {
        targetLayer = hitBrick.layer + hitDims.layers;
      } else {
        targetLayer = hitBrick.layer;
        targetX += hitNormal.x * 0.5;
        targetZ += hitNormal.z * 0.5;
      }

      // Edge snapping for doors: lock directly onto the outer perimeter/edge studs of the target block
      if (isDoor) {
        const bHalfW = hitDims.effWidth / 2;
        const bHalfL = hitDims.effLength / 2;
        const dHalfW = effWidth / 2;
        const dHalfL = effLength / 2;

        const minValidX = hitBrick.x - bHalfW + dHalfW;
        const maxValidX = hitBrick.x + bHalfW - dHalfW;
        const minValidZ = hitBrick.z - bHalfL + dHalfL;
        const maxValidZ = hitBrick.z + bHalfL - dHalfL;

        if (minValidX <= maxValidX) {
          targetX = Math.max(minValidX, Math.min(maxValidX, targetX));
        }
        if (minValidZ <= maxValidZ) {
          targetZ = Math.max(minValidZ, Math.min(maxValidZ, targetZ));
        }
      }
    } else {
      // Baseplate hit:
      // Wheel bricks default to Layer 1 (chassis elevated 0.4 units, wheels resting on floor)
      // so cars have realistic ground clearance and never get stuck into the baseplate!
      targetLayer = isWheel ? 1 : 0;
    }

    // Apply manual layer offset
    targetLayer = Math.max(0, targetLayer + this.manualLayerOffset);
    this.updateHeightDisplay(targetLayer);

    const snapX = snapCoordinate(targetX, effWidth);
    const snapZ = snapCoordinate(targetZ, effLength);

    this.ghostPos = { x: snapX, layer: targetLayer, z: snapZ };
    this.ghostMesh.position.set(snapX, layerToY(targetLayer), snapZ);
    this.ghostMesh.rotation.y = THREE.MathUtils.degToRad(this.currentRotation);

    const voxels = getOccupiedVoxels(snapX, targetLayer, snapZ, effWidth, effLength, layers);
    const canPlace = this.voxelGrid.canPlaceBrick(voxels, null, this.manualLayerOffset !== 0, isWheel, isDoor);
    this.setGhostValidity(canPlace);
  }

  setHoveredBrick(brick) {
    if (this.hoveredBrick === brick) return;
    this.clearHover();
    this.hoveredBrick = brick;
    if (this.hoveredBrick) {
      if (this.currentMode === 'delete') {
        this.hoveredBrick.setHighlight(true, 0xef4444);
      } else if (this.currentMode === 'paint') {
        const colorDef = COLOR_MAP.get(this.currentColorId);
        this.hoveredBrick.setHighlight(true, new THREE.Color(colorDef ? colorDef.hex : '#ffffff'));
      } else if (this.currentMode === 'select') {
        if (this.selectedBrick !== this.hoveredBrick) {
          this.hoveredBrick.setHighlight(true, 0x38bdf8);
        }
      }
    }
  }

  clearHover() {
    if (this.hoveredBrick && this.hoveredBrick !== this.selectedBrick) {
      this.hoveredBrick.setHighlight(false);
    }
    this.hoveredBrick = null;
  }

  onPointerClick(e) {
    if (this.currentMode === 'build') {
      this.placeCurrentGhost();
    } else if (this.currentMode === 'delete') {
      if (this.hoveredBrick) {
        this.removeBrick(this.hoveredBrick.id, true);
        this.hoveredBrick = null;
      }
    } else if (this.currentMode === 'paint') {
      if (this.hoveredBrick) {
        this.recolorBrick(this.hoveredBrick.id, this.currentColorId, true);
      }
    } else if (this.currentMode === 'select') {
      if (this.hoveredBrick) {
        this.selectBrick(this.hoveredBrick);
      } else {
        this.deselectBrick();
      }
    }
  }

  placeCurrentGhost() {
    if (this.ghostMesh && this.ghostMesh.visible && this.ghostValid) {
      this.placeBrick(
        this.currentBrickId,
        this.currentColorId,
        this.ghostPos.x,
        this.ghostPos.layer,
        this.ghostPos.z,
        this.currentRotation,
        true
      );
    }
  }

  placeBrick(defId, colorId, x, layer, z, rotation, recordUndo = true) {
    const brick = new BrickInstance(defId, colorId, x, layer, z, rotation);
    const voxels = brick.getVoxels();
    const isWheel = brick.def.type && (brick.def.type.startsWith('wheel') || brick.def.type === 'wheel');
    const isDoor = brick.def.type && (brick.def.type.includes('door') || brick.def.type === 'door');

    if (!this.voxelGrid.canPlaceBrick(voxels, null, this.manualLayerOffset !== 0, isWheel, isDoor)) {
      return null;
    }

    this.bricks.set(brick.id, brick);
    this.voxelGrid.addBrick(brick);
    this.scene.add(brick.mesh);

    soundEngine.playSnap();

    if (recordUndo) {
      this.undoStack.push({
        type: 'add',
        data: brick.toJSON()
      });
      this.redoStack = [];
      this.updateHistoryButtons();
      this.triggerAutoSave();
    }

    this.updateStats();

    if (this.ghostMesh) {
      const dims = brick.getEffectiveDims();
      this.ghostPos.layer = brick.layer + dims.layers;
      this.ghostMesh.position.y = layerToY(this.ghostPos.layer);
    }

    if (this.guideModeActive) {
      this.checkGuideStepCompleted(brick);
    }

    return brick;
  }

  adjustHeightLayer(delta) {
    this.manualLayerOffset += delta;
    this.updateHeightDisplay();
    if (this.ghostMesh && this.ghostMesh.visible) {
      const def = BRICK_MAP.get(this.currentBrickId);
      if (def) {
        const { effWidth, effLength, layers } = getEffectiveDimensions(def, this.currentRotation);
        this.ghostPos.layer = Math.max(0, this.ghostPos.layer + delta);
        this.ghostMesh.position.y = layerToY(this.ghostPos.layer);
        const voxels = getOccupiedVoxels(this.ghostPos.x, this.ghostPos.layer, this.ghostPos.z, effWidth, effLength, layers);
        const isWheel = def.type && (def.type.startsWith('wheel') || def.type === 'wheel');
        const isDoor = def.type && (def.type.includes('door') || def.type === 'door');
        const canPlace = this.voxelGrid.canPlaceBrick(voxels, null, this.manualLayerOffset !== 0, isWheel, isDoor);
        this.setGhostValidity(canPlace);
      }
    }
  }

  resetHeightLayer() {
    this.manualLayerOffset = 0;
    this.updateHeightDisplay();
  }

  updateHeightDisplay(currentLayer = null) {
    const heightEl = document.getElementById('height-level');
    if (!heightEl) return;
    if (this.manualLayerOffset === 0) {
      if (currentLayer !== null) {
        heightEl.textContent = `L${currentLayer} (자동)`;
      } else {
        heightEl.textContent = '자동 (Auto)';
      }
      heightEl.style.background = 'rgba(56, 189, 248, 0.15)';
      heightEl.style.color = '#38bdf8';
    } else {
      const sign = this.manualLayerOffset > 0 ? `+${this.manualLayerOffset}` : `${this.manualLayerOffset}`;
      if (currentLayer !== null) {
        heightEl.textContent = `L${currentLayer} (${sign})`;
      } else {
        heightEl.textContent = `수동 (${sign})`;
      }
      heightEl.style.background = 'rgba(234, 179, 8, 0.2)';
      heightEl.style.color = '#facc15';
    }
  }

  removeBrick(brickId, recordUndo = true) {
    const brick = this.bricks.get(brickId);
    if (!brick) return;

    if (recordUndo) {
      this.undoStack.push({
        type: 'remove',
        data: brick.toJSON()
      });
      this.redoStack = [];
      this.updateHistoryButtons();
    }

    soundEngine.playPop();

    this.voxelGrid.removeBrick(brick);
    this.scene.remove(brick.mesh);
    brick.dispose();
    this.bricks.delete(brickId);

    if (this.selectedBrick && this.selectedBrick.id === brickId) {
      this.deselectBrick();
    }

    this.updateStats();
    if (recordUndo) this.triggerAutoSave();
  }

  recolorBrick(brickId, newColorId, recordUndo = true) {
    const brick = this.bricks.get(brickId);
    if (!brick) return;

    const oldColorId = brick.colorId;
    if (oldColorId === newColorId) return;

    if (recordUndo) {
      this.undoStack.push({
        type: 'recolor',
        brickId: brickId,
        oldColor: oldColorId,
        newColor: newColorId
      });
      this.redoStack = [];
      this.updateHistoryButtons();
    }

    brick.setColor(newColorId);
    soundEngine.playPaint();

    if (recordUndo) this.triggerAutoSave();
  }

  selectBrick(brick) {
    this.deselectBrick();
    this.selectedBrick = brick;
    this.selectedBrick.setHighlight(true, 0xfacc15);
    this.showSelectedInfo(brick);
  }

  deselectBrick() {
    if (this.selectedBrick) {
      this.selectedBrick.setHighlight(false);
      this.selectedBrick = null;
    }
    this.hideSelectedInfo();
  }

  rotateCurrentBrick() {
    this.currentRotation = (this.currentRotation + 90) % 360;
    soundEngine.playRotate();
    if (this.ghostMesh) {
      this.ghostMesh.rotation.y = THREE.MathUtils.degToRad(this.currentRotation);
      const def = BRICK_MAP.get(this.currentBrickId);
      if (def) {
        const { effWidth, effLength } = getEffectiveDimensions(def, this.currentRotation);
        this.ghostPos.x = snapCoordinate(this.ghostPos.x, effWidth);
        this.ghostPos.z = snapCoordinate(this.ghostPos.z, effLength);
        this.ghostMesh.position.x = this.ghostPos.x;
        this.ghostMesh.position.z = this.ghostPos.z;
      }
    }
    this.updateRotateUI();
  }

  // Toggle 360° Automatic Turntable Rotation
  toggleAutoRotate() {
    this.controls.autoRotate = !this.controls.autoRotate;
    const isRotating = this.controls.autoRotate;

    const btn1 = document.getElementById('btn-auto-rotate');
    const btn2 = document.getElementById('btn-mobile-auto-rotate');
    const btn3 = document.getElementById('mobile-btn-auto-rotate');

    [btn1, btn2, btn3].forEach(btn => {
      if (btn) btn.classList.toggle('active-rotate', isRotating);
    });

    soundEngine.playRotate();
    this.showToast(isRotating ? '🔄 360도 자동 회전 시작' : '⏹ 360도 회전 정지');
  }

  setMode(mode) {
    this.currentMode = mode;
    this.clearHover();
    if (mode !== 'select') {
      this.deselectBrick();
    }

    if (mode === 'orbit') {
      // In 360 orbit mode: Left mouse button directly rotates camera around!
      this.controls.mouseButtons = {
        LEFT: THREE.MOUSE.ROTATE,
        MIDDLE: THREE.MOUSE.DOLLY,
        RIGHT: THREE.MOUSE.PAN
      };
      if (this.ghostMesh) this.ghostMesh.visible = false;
    } else {
      // In build/paint/delete modes: Left mouse button is reserved for action, Right mouse button rotates!
      this.controls.mouseButtons = {
        LEFT: null,
        MIDDLE: THREE.MOUSE.DOLLY,
        RIGHT: THREE.MOUSE.ROTATE
      };
      if (mode !== 'build' && this.ghostMesh) {
        this.ghostMesh.visible = false;
      }
    }

    document.querySelectorAll('.mode-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.mode === mode);
    });

    const placeBtn = document.getElementById('btn-mobile-place');
    if (placeBtn) {
      placeBtn.style.display = mode === 'build' ? 'inline-flex' : 'none';
    }

    this.showToast(`모드: ${this.getModeName(mode)}`);
  }

  getModeName(mode) {
    switch (mode) {
      case 'build': return '조립 (Build)';
      case 'orbit': return '360° 둘러보기 (Orbit)';
      case 'delete': return '삭제 (Delete)';
      case 'paint': return '색칠 (Paint)';
      case 'select': return '선택 (Select)';
      default: return mode;
    }
  }

  setBrickType(brickId) {
    this.currentBrickId = brickId;
    this.updateGhostMesh();

    document.querySelectorAll('.brick-item').forEach(el => {
      el.classList.toggle('active', el.dataset.id === brickId);
    });

    this.updateMobilePill();
  }

  setColor(colorId) {
    this.currentColorId = colorId;
    this.updateGhostMesh();

    if (this.selectedBrick) {
      this.recolorBrick(this.selectedBrick.id, colorId, true);
    }

    document.querySelectorAll('.color-swatch').forEach(el => {
      el.classList.toggle('active', el.dataset.id === colorId);
    });

    const activeColor = COLOR_MAP.get(colorId);
    const activeLabel = document.getElementById('active-color-name');
    if (activeLabel && activeColor) {
      activeLabel.textContent = activeColor.name;
    }

    this.renderBrickList(this.currentCategory);
    this.updateMobilePill();
  }

  undo() {
    if (this.undoStack.length === 0) return;
    const action = this.undoStack.pop();

    if (action.type === 'add') {
      const brick = this.bricks.get(action.data.id);
      if (brick) {
        this.voxelGrid.removeBrick(brick);
        this.scene.remove(brick.mesh);
        brick.dispose();
        this.bricks.delete(action.data.id);
        this.redoStack.push(action);
      }
    } else if (action.type === 'remove') {
      const restored = BrickInstance.fromJSON(action.data);
      this.bricks.set(restored.id, restored);
      this.voxelGrid.addBrick(restored);
      this.scene.add(restored.mesh);
      this.redoStack.push(action);
    } else if (action.type === 'recolor') {
      const brick = this.bricks.get(action.brickId);
      if (brick) {
        brick.setColor(action.oldColor);
        this.redoStack.push(action);
      }
    }

    soundEngine.playPop();
    this.updateHistoryButtons();
    this.updateStats();
    this.triggerAutoSave();
  }

  redo() {
    if (this.redoStack.length === 0) return;
    const action = this.redoStack.pop();

    if (action.type === 'add') {
      const restored = BrickInstance.fromJSON(action.data);
      this.bricks.set(restored.id, restored);
      this.voxelGrid.addBrick(restored);
      this.scene.add(restored.mesh);
      this.undoStack.push(action);
    } else if (action.type === 'remove') {
      const brick = this.bricks.get(action.data.id);
      if (brick) {
        this.voxelGrid.removeBrick(brick);
        this.scene.remove(brick.mesh);
        brick.dispose();
        this.bricks.delete(action.data.id);
        this.undoStack.push(action);
      }
    } else if (action.type === 'recolor') {
      const brick = this.bricks.get(action.brickId);
      if (brick) {
        brick.setColor(action.newColor);
        this.undoStack.push(action);
      }
    }

    soundEngine.playSnap();
    this.updateHistoryButtons();
    this.updateStats();
    this.triggerAutoSave();
  }

  clearAll(confirmPrompt = true) {
    if (this.bricks.size === 0) return;
    if (confirmPrompt && !confirm('조립된 모든 브릭을 비우시겠습니까?')) {
      return;
    }

    for (const brick of this.bricks.values()) {
      this.scene.remove(brick.mesh);
      brick.dispose();
    }
    this.bricks.clear();
    this.voxelGrid.clear();
    this.undoStack = [];
    this.redoStack = [];
    this.deselectBrick();
    this.updateHistoryButtons();
    this.updateStats();
    this.triggerAutoSave();
    soundEngine.playPop();
    this.showToast('전체 비우기가 완료되었습니다.');
  }

  resetCamera() {
    this.controls.target.set(0, 2, 0);
    this.camera.position.set(28, 24, 34);
    this.controls.autoRotate = false;
    document.querySelectorAll('.active-rotate').forEach(el => el.classList.remove('active-rotate'));
    this.controls.update();
  }

  // ==========================================
  // PROJECT & URL SHARE INTEGRATION
  // ==========================================

  checkInitialLoad() {
    const sharedBuild = decodeBuildFromHash(window.location.hash);
    if (sharedBuild && sharedBuild.bricks.length > 0) {
      const newProj = projectManager.createProject(sharedBuild.name, sharedBuild.bricks);
      history.replaceState(null, '', window.location.pathname + window.location.search);
      this.loadActiveProject();
      soundEngine.playFanfare();
      confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
      this.showToast(`🔗 링크에서 "${sharedBuild.name}"을(를) 성공적으로 불러왔습니다!`);
      return;
    }

    this.loadActiveProject();
  }

  generateThumbnail() {
    if (this.ghostMesh) this.ghostMesh.visible = false;
    this.clearHover();
    if (this.selectedBrick) this.selectedBrick.setHighlight(false);

    this.renderer.render(this.scene, this.camera);
    const thumbUrl = this.renderer.domElement.toDataURL('image/jpeg', 0.65);

    if (this.selectedBrick) this.selectedBrick.setHighlight(true, 0xfacc15);
    return thumbUrl;
  }

  loadActiveProject() {
    const project = projectManager.getCurrentProject();
    if (!project) return;

    for (const brick of this.bricks.values()) {
      this.scene.remove(brick.mesh);
      brick.dispose();
    }
    this.bricks.clear();
    this.voxelGrid.clear();
    this.undoStack = [];
    this.redoStack = [];

    if (Array.isArray(project.bricks) && project.bricks.length > 0) {
      for (const item of project.bricks) {
        const brick = BrickInstance.fromJSON(item);
        this.bricks.set(brick.id, brick);
        this.voxelGrid.addBrick(brick);
        this.scene.add(brick.mesh);
      }
    }

    this.updateProjectHeaderUI();
    this.updateStats();
    this.updateHistoryButtons();
  }

  saveActiveProject(showToast = true) {
    const bricksData = Array.from(this.bricks.values()).map(b => b.toJSON());
    const thumbnail = this.generateThumbnail();

    const saved = projectManager.saveCurrentProject(bricksData, thumbnail);
    this.updateProjectHeaderUI();

    if (showToast) {
      soundEngine.playSnap();
      this.showToast(`💾 "${saved.name}" 프로젝트가 저장되었습니다!`);

      const saveBtn = document.getElementById('btn-save-project');
      if (saveBtn) {
        const origText = saveBtn.innerHTML;
        saveBtn.innerHTML = '<span>✅</span> 저장됨!';
        setTimeout(() => { saveBtn.innerHTML = origText; }, 1600);
      }
    }
  }

  triggerAutoSave() {
    clearTimeout(this.autoSaveTimer);
    this.autoSaveTimer = setTimeout(() => {
      const bricksData = Array.from(this.bricks.values()).map(b => b.toJSON());
      projectManager.saveCurrentProject(bricksData);
    }, 800);
  }

  updateProjectHeaderUI() {
    const project = projectManager.getCurrentProject();
    if (!project) return;

    const desktopName = document.getElementById('current-project-name');
    const mobileName = document.getElementById('mobile-menu-project-name');

    if (desktopName) desktopName.textContent = project.name;
    if (mobileName) mobileName.textContent = project.name;
  }

  promptRenameCurrentProject() {
    const project = projectManager.getCurrentProject();
    if (!project) return;

    const newName = prompt('새로운 프로젝트 이름을 입력하세요:', project.name);
    if (newName && newName.trim() && newName.trim() !== project.name) {
      projectManager.renameProject(project.id, newName.trim());
      this.updateProjectHeaderUI();
      this.showToast(`프로젝트 이름이 "${newName.trim()}"(으)로 변경되었습니다.`);
    }
  }

  copyCurrentProjectShareLink(projectId = null) {
    const proj = projectId 
      ? projectManager.getAllProjects().find(p => p.id === projectId)
      : projectManager.getCurrentProject();
    if (!proj) return;

    if (!projectId || projectId === projectManager.getCurrentProjectId()) {
      proj.bricks = Array.from(this.bricks.values()).map(b => b.toJSON());
    }

    const shareUrl = getShareableUrl(proj);

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(shareUrl).then(() => {
        this.showToast('🔗 고정 공유 링크가 복사되었습니다!');
      }).catch(() => {
        prompt('아래 고정 링크를 복사하여 접속하세요:', shareUrl);
      });
    } else {
      prompt('아래 고정 링크를 복사하여 접속하세요:', shareUrl);
    }
  }

  createNewProject(name, template = 'empty') {
    this.saveActiveProject(false);

    let templateBricks = [];
    if (template === 'duck') {
      const p = PRESET_MODELS.find(m => m.id === 'duck');
      if (p) templateBricks = p.bricks;
    } else if (template === 'house') {
      const p = PRESET_MODELS.find(m => m.id === 'house');
      if (p) templateBricks = p.bricks;
    }

    const newProj = projectManager.createProject(name, templateBricks);
    this.loadActiveProject();
    this.resetCamera();
    soundEngine.playFanfare();
    this.showToast(`✨ 새 프로젝트 "${newProj.name}"이(가) 시작되었습니다!`);
  }

  renderProjectsList() {
    const grid = document.getElementById('projects-cards-grid');
    const countBadge = document.getElementById('projects-count-badge');
    if (!grid) return;
    grid.innerHTML = '';

    const allProjects = projectManager.getAllProjects();
    const currentId = projectManager.getCurrentProjectId();

    if (countBadge) {
      countBadge.textContent = `${allProjects.length}개 보관됨`;
    }

    allProjects.forEach(proj => {
      const isCurrent = proj.id === currentId;
      const card = document.createElement('div');
      card.className = `project-card ${isCurrent ? 'active-project' : ''}`;

      const dateStr = new Date(proj.updatedAt || proj.createdAt).toLocaleString('ko-KR', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });

      card.innerHTML = `
        <div class="project-card-thumb-wrapper">
          ${proj.thumbnail ? `<img src="${proj.thumbnail}" alt="${proj.name}" class="project-card-thumb" />` : `<div class="project-thumb-placeholder">🧱</div>`}
          ${isCurrent ? `<span class="project-active-badge">작업 중</span>` : ''}
        </div>
        <div class="project-card-body">
          <div class="project-card-title-row">
            <span class="project-card-title" title="${proj.name}">${proj.name}</span>
          </div>
          <div class="project-card-meta">
            <span>🧩 ${proj.brickCount || (proj.bricks ? proj.bricks.length : 0)}개</span>
            <span>${dateStr}</span>
          </div>
          <div class="project-card-actions">
            ${isCurrent 
              ? `<button class="btn btn-primary" style="flex: 1;" disabled>작업 중</button>`
              : `<button class="btn btn-secondary btn-open-proj" style="flex: 1;">열기</button>`}
            <button class="btn btn-share-proj" title="고정 링크 복사">🔗</button>
            <button class="btn btn-clone-proj" title="프로젝트 복제">📋</button>
            <button class="btn btn-export-proj" title="JSON 파일 내보내기">💾</button>
            <button class="btn btn-danger btn-delete-proj" title="프로젝트 삭제">🗑️</button>
          </div>
        </div>
      `;

      card.querySelector('.btn-open-proj')?.addEventListener('click', () => {
        this.saveActiveProject(false);
        projectManager.setCurrentProjectId(proj.id);
        this.loadActiveProject();
        document.getElementById('projects-modal')?.classList.add('hidden');
        this.showToast(`"${proj.name}" 프로젝트를 열었습니다!`);
      });

      card.querySelector('.btn-share-proj')?.addEventListener('click', () => {
        this.copyCurrentProjectShareLink(proj.id);
      });

      card.querySelector('.btn-clone-proj')?.addEventListener('click', () => {
        const cloned = projectManager.duplicateProject(proj.id);
        if (cloned) {
          this.renderProjectsList();
          this.showToast(`"${cloned.name}"이(가) 복제되었습니다.`);
        }
      });

      card.querySelector('.btn-export-proj')?.addEventListener('click', () => {
        const json = projectManager.exportProjectJSON(proj.id);
        if (json) {
          const blob = new Blob([json], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `${proj.name.replace(/\s+/g, '_')}_${Date.now()}.brick.json`;
          a.click();
          URL.revokeObjectURL(url);
          this.showToast('프로젝트 파일이 저장되었습니다.');
        }
      });

      card.querySelector('.btn-delete-proj')?.addEventListener('click', () => {
        if (confirm(`"${proj.name}" 프로젝트를 정말 삭제하시겠습니까?`)) {
          projectManager.deleteProject(proj.id);
          this.loadActiveProject();
          this.renderProjectsList();
          this.showToast('프로젝트가 삭제되었습니다.');
        }
      });

      grid.appendChild(card);
    });
  }

  loadPreset(presetId, asGuide = false) {
    const preset = PRESET_MODELS.find(p => p.id === presetId);
    if (!preset) return;

    if (asGuide) {
      this.clearAll(false);
      this.startGuideMode(preset);
      return;
    }

    if (confirm(`현재 프로젝트에 "${preset.name}" 모델을 불러오시겠습니까?`)) {
      this.clearAll(false);
      for (const b of preset.bricks) {
        const brick = new BrickInstance(b.defId, b.colorId, b.x, b.layer, b.z, b.rotation || 0);
        this.bricks.set(brick.id, brick);
        this.voxelGrid.addBrick(brick);
        this.scene.add(brick.mesh);
      }

      soundEngine.playFanfare();
      confetti({ particleCount: 70, spread: 60, origin: { y: 0.7 } });
      this.updateStats();
      this.saveActiveProject(false);
      this.showToast(`"${preset.name}" 모델을 불러왔습니다!`);
    }
  }

  startGuideMode(preset) {
    this.guideModeActive = true;
    this.guidePreset = preset;
    this.guideCurrentStep = 1;
    this.guideMaxSteps = Math.max(...preset.bricks.map(b => b.step || 1));

    document.getElementById('guide-hud').classList.remove('hidden');
    document.getElementById('guide-title').textContent = preset.name;
    this.updateGuideStepHUD();

    this.showToast(`"${preset.name}" 조립 설명서 시작!`);
  }

  updateGuideStepHUD() {
    if (!this.guidePreset) return;
    const currentStepBricks = this.guidePreset.bricks.filter(b => (b.step || 1) === this.guideCurrentStep);
    const stepNote = currentStepBricks[0]?.stepNote || `단계 ${this.guideCurrentStep} 조립`;

    document.getElementById('guide-step-count').textContent = `단계 ${this.guideCurrentStep} / ${this.guideMaxSteps}`;
    document.getElementById('guide-step-desc').textContent = stepNote;

    const progressPct = ((this.guideCurrentStep - 1) / this.guideMaxSteps) * 100;
    document.getElementById('guide-progress-bar').style.width = `${progressPct}%`;

    if (currentStepBricks.length > 0) {
      const firstB = currentStepBricks[0];
      this.setBrickType(firstB.defId);
      this.setColor(firstB.colorId);
    }
  }

  nextGuideStep() {
    if (!this.guidePreset) return;
    const currentBricks = this.guidePreset.bricks.filter(b => (b.step || 1) === this.guideCurrentStep);
    for (const b of currentBricks) {
      const existing = Array.from(this.bricks.values()).find(
        inst => inst.x === b.x && inst.layer === b.layer && inst.z === b.z
      );
      if (!existing) {
        this.placeBrick(b.defId, b.colorId, b.x, b.layer, b.z, b.rotation || 0, true);
      }
    }

    if (this.guideCurrentStep < this.guideMaxSteps) {
      this.guideCurrentStep++;
      this.updateGuideStepHUD();
      soundEngine.playSnap();
    } else {
      this.finishGuide();
    }
  }

  prevGuideStep() {
    if (this.guideCurrentStep > 1) {
      const currentBricks = this.guidePreset.bricks.filter(b => (b.step || 1) === this.guideCurrentStep);
      for (const b of currentBricks) {
        const found = Array.from(this.bricks.values()).find(
          inst => inst.x === b.x && inst.layer === b.layer && inst.z === b.z
        );
        if (found) {
          this.removeBrick(found.id, false);
        }
      }
      this.guideCurrentStep--;
      this.updateGuideStepHUD();
      soundEngine.playPop();
    }
  }

  finishGuide() {
    this.guideModeActive = false;
    document.getElementById('guide-hud').classList.add('hidden');
    document.getElementById('guide-progress-bar').style.width = '100%';
    soundEngine.playFanfare();
    confetti({ particleCount: 150, spread: 90, origin: { y: 0.6 } });
    this.showToast(`🎉 축하합니다! "${this.guidePreset.name}" 완성!`);
  }

  exitGuide() {
    this.guideModeActive = false;
    this.guidePreset = null;
    document.getElementById('guide-hud').classList.add('hidden');
    this.showToast('조립 설명서 모드를 종료했습니다.');
  }

  checkGuideStepCompleted(placedBrick) {
    if (!this.guidePreset) return;
    const stepBricks = this.guidePreset.bricks.filter(b => (b.step || 1) === this.guideCurrentStep);
    const allPlaced = stepBricks.every(sb =>
      Array.from(this.bricks.values()).some(b => b.x === sb.x && b.layer === sb.layer && b.z === sb.z)
    );

    if (allPlaced) {
      if (this.guideCurrentStep < this.guideMaxSteps) {
        this.guideCurrentStep++;
        this.updateGuideStepHUD();
        soundEngine.playFanfare();
      } else {
        this.finishGuide();
      }
    }
  }

  takeSnapshot() {
    if (this.ghostMesh) this.ghostMesh.visible = false;
    this.clearHover();
    if (this.selectedBrick) this.selectedBrick.setHighlight(false);

    this.renderer.render(this.scene, this.camera);
    const dataUrl = this.renderer.domElement.toDataURL('image/png');

    const a = document.createElement('a');
    a.href = dataUrl;
    const currentProj = projectManager.getCurrentProject();
    const projName = currentProj ? currentProj.name.replace(/\s+/g, '_') : 'brick_studio';
    a.download = `${projName}_${Date.now()}.png`;
    a.click();

    if (this.selectedBrick) this.selectedBrick.setHighlight(true, 0xfacc15);
    this.showToast('완성작 사진이 저장되었습니다 📸');
  }

  updateStats() {
    const countEl = document.getElementById('stat-brick-count');
    if (countEl) {
      countEl.textContent = `${this.bricks.size}`;
    }
  }

  updateHistoryButtons() {
    const undoBtn = document.getElementById('btn-undo');
    const redoBtn = document.getElementById('btn-redo');
    const mUndoBtn = document.getElementById('btn-mobile-undo');
    const mRedoBtn = document.getElementById('btn-mobile-redo');

    const canUndo = this.undoStack.length > 0;
    const canRedo = this.redoStack.length > 0;

    if (undoBtn) undoBtn.disabled = !canUndo;
    if (redoBtn) redoBtn.disabled = !canRedo;
    if (mUndoBtn) mUndoBtn.disabled = !canUndo;
    if (mRedoBtn) mRedoBtn.disabled = !canRedo;
  }

  updateRotateUI() {
    const degEl = document.getElementById('rotation-degree');
    const mDegEl = document.getElementById('mobile-rotation-degree');
    if (degEl) degEl.textContent = `${this.currentRotation}°`;
    if (mDegEl) mDegEl.textContent = `${this.currentRotation}°`;
  }

  updateMobilePill() {
    const def = BRICK_MAP.get(this.currentBrickId);
    if (!def) return;

    const nameEl = document.getElementById('mobile-current-brick-name');
    if (nameEl) nameEl.textContent = def.name;

    const iconEl = document.getElementById('mobile-current-brick-icon');
    if (iconEl) {
      const colorDef = COLOR_MAP.get(this.currentColorId) || COLOR_MAP.get('red');
      iconEl.innerHTML = renderBrickSvg(def, colorDef.hex);
    }
  }

  showToast(message) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.remove('hidden');
    toast.classList.add('show');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.classList.add('hidden'), 300);
    }, 2400);
  }

  showSelectedInfo(brick) {
    const bar = document.getElementById('selected-info-bar');
    if (bar) {
      bar.classList.remove('hidden');
      document.getElementById('selected-brick-name').textContent = brick.def.name;
      document.getElementById('selected-brick-color').textContent = brick.colorDef.name;
    }
  }

  hideSelectedInfo() {
    const bar = document.getElementById('selected-info-bar');
    if (bar) bar.classList.add('hidden');
  }

  setupUI() {
    document.querySelectorAll('.mode-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.setMode(btn.dataset.mode);
      });
    });

    const colorContainer = document.getElementById('color-palette');
    if (colorContainer) {
      colorContainer.innerHTML = '';
      LEGO_COLORS.forEach(c => {
        const swatch = document.createElement('button');
        swatch.className = `color-swatch ${c.id === this.currentColorId ? 'active' : ''}`;
        swatch.dataset.id = c.id;
        swatch.title = c.name;
        swatch.style.backgroundColor = c.hex;
        swatch.style.borderColor = c.border;
        swatch.addEventListener('click', () => this.setColor(c.id));
        colorContainer.appendChild(swatch);
      });
    }

    const categoryTabsContainer = document.querySelector('.category-tabs');
    const categoryTabs = document.querySelectorAll('.category-tab');
    categoryTabs.forEach(tab => {
      tab.addEventListener('click', () => {
        categoryTabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        this.currentCategory = tab.dataset.category;
        this.renderBrickList(this.currentCategory);
        tab.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      });
    });
    this.renderBrickList('brick');

    // Category Tabs Left / Right arrow navigation buttons
    document.getElementById('btn-tabs-prev')?.addEventListener('click', () => {
      categoryTabsContainer?.scrollBy({ left: -140, behavior: 'smooth' });
    });
    document.getElementById('btn-tabs-next')?.addEventListener('click', () => {
      categoryTabsContainer?.scrollBy({ left: 140, behavior: 'smooth' });
    });

    // Horizontal Mouse Wheel & Drag-to-Scroll for all horizontal bars
    this.setupHorizontalScrollControls();

    document.getElementById('btn-rotate')?.addEventListener('click', () => this.rotateCurrentBrick());
    document.getElementById('btn-mobile-rotate')?.addEventListener('click', () => this.rotateCurrentBrick());

    // Manual Height / Layer adjustment controls
    document.getElementById('btn-height-up')?.addEventListener('click', () => this.adjustHeightLayer(1));
    document.getElementById('btn-height-down')?.addEventListener('click', () => this.adjustHeightLayer(-1));
    document.getElementById('btn-height-auto')?.addEventListener('click', () => this.resetHeightLayer());

    // 360 Auto-Rotate Buttons
    document.getElementById('btn-auto-rotate')?.addEventListener('click', () => this.toggleAutoRotate());
    document.getElementById('btn-mobile-auto-rotate')?.addEventListener('click', () => this.toggleAutoRotate());
    document.getElementById('mobile-btn-auto-rotate')?.addEventListener('click', () => {
      document.getElementById('mobile-menu-modal')?.classList.add('hidden');
      this.toggleAutoRotate();
    });

    document.getElementById('btn-undo')?.addEventListener('click', () => this.undo());
    document.getElementById('btn-redo')?.addEventListener('click', () => this.redo());
    document.getElementById('btn-mobile-undo')?.addEventListener('click', () => this.undo());
    document.getElementById('btn-mobile-redo')?.addEventListener('click', () => this.redo());

    document.getElementById('btn-mobile-place')?.addEventListener('click', () => {
      this.placeCurrentGhost();
    });

    const drawer = document.getElementById('brick-drawer');
    const openDrawerBtn = document.getElementById('btn-mobile-brick-drawer');
    const closeDrawerBtn = document.getElementById('btn-close-drawer');

    openDrawerBtn?.addEventListener('click', () => {
      drawer?.classList.add('drawer-open');
    });

    closeDrawerBtn?.addEventListener('click', () => {
      drawer?.classList.remove('drawer-open');
    });

    const mobileMenuModal = document.getElementById('mobile-menu-modal');
    document.getElementById('btn-mobile-menu')?.addEventListener('click', () => {
      this.updateProjectHeaderUI();
      mobileMenuModal?.classList.remove('hidden');
    });
    document.getElementById('btn-close-mobile-menu')?.addEventListener('click', () => {
      mobileMenuModal?.classList.add('hidden');
    });

    document.getElementById('project-title-pill')?.addEventListener('click', () => {
      this.promptRenameCurrentProject();
    });

    document.getElementById('btn-save-project')?.addEventListener('click', () => this.saveActiveProject(true));
    document.getElementById('btn-mobile-save')?.addEventListener('click', () => this.saveActiveProject(true));
    document.getElementById('mobile-btn-save-project')?.addEventListener('click', () => {
      mobileMenuModal?.classList.add('hidden');
      this.saveActiveProject(true);
    });

    document.getElementById('btn-share-link')?.addEventListener('click', () => {
      this.copyCurrentProjectShareLink();
    });
    document.getElementById('mobile-btn-share-link')?.addEventListener('click', () => {
      mobileMenuModal?.classList.add('hidden');
      this.copyCurrentProjectShareLink();
    });

    const newProjModal = document.getElementById('new-project-modal');
    const inputProjName = document.getElementById('input-new-project-name');

    const openNewProjectModal = () => {
      mobileMenuModal?.classList.add('hidden');
      document.getElementById('projects-modal')?.classList.add('hidden');
      if (inputProjName) inputProjName.value = '';
      newProjModal?.classList.remove('hidden');
      setTimeout(() => inputProjName?.focus(), 100);
    };

    document.getElementById('btn-new-project')?.addEventListener('click', openNewProjectModal);
    document.getElementById('mobile-btn-new-project')?.addEventListener('click', openNewProjectModal);
    document.getElementById('modal-btn-new-project')?.addEventListener('click', openNewProjectModal);

    document.getElementById('btn-close-new-project')?.addEventListener('click', () => {
      newProjModal?.classList.add('hidden');
    });
    document.getElementById('btn-cancel-new-project')?.addEventListener('click', () => {
      newProjModal?.classList.add('hidden');
    });

    document.getElementById('btn-confirm-new-project')?.addEventListener('click', () => {
      const name = (inputProjName?.value || '').trim() || '새로운 레고 프로젝트';
      const templateRadio = document.querySelector('input[name="project-template"]:checked');
      const template = templateRadio ? templateRadio.value : 'empty';

      this.createNewProject(name, template);
      newProjModal?.classList.add('hidden');
    });

    const projectsModal = document.getElementById('projects-modal');
    const openProjectsModal = () => {
      this.saveActiveProject(false);
      this.renderProjectsList();
      mobileMenuModal?.classList.add('hidden');
      projectsModal?.classList.remove('hidden');
    };

    document.getElementById('btn-open-projects')?.addEventListener('click', openProjectsModal);
    document.getElementById('mobile-btn-open-projects')?.addEventListener('click', openProjectsModal);
    document.getElementById('btn-close-projects')?.addEventListener('click', () => {
      projectsModal?.classList.add('hidden');
    });

    const fileImportProj = document.getElementById('file-import-project');
    document.getElementById('modal-btn-import')?.addEventListener('click', () => {
      fileImportProj?.click();
    });
    fileImportProj?.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
          try {
            const imported = projectManager.importProjectJSON(event.target.result);
            this.renderProjectsList();
            this.showToast(`"${imported.name}" 프로젝트를 가져왔습니다!`);
          } catch (err) {
            alert('파일을 가져오는 중 오류 발생: ' + err.message);
          }
        };
        reader.readAsText(file);
      }
    });

    document.getElementById('btn-clear')?.addEventListener('click', () => this.clearAll());
    document.getElementById('mobile-btn-clear')?.addEventListener('click', () => {
      mobileMenuModal?.classList.add('hidden');
      this.clearAll();
    });

    document.getElementById('btn-camera-reset')?.addEventListener('click', () => this.resetCamera());
    document.getElementById('mobile-btn-camera-reset')?.addEventListener('click', () => {
      mobileMenuModal?.classList.add('hidden');
      this.resetCamera();
    });

    document.getElementById('btn-snapshot')?.addEventListener('click', () => this.takeSnapshot());
    document.getElementById('mobile-btn-snapshot')?.addEventListener('click', () => {
      mobileMenuModal?.classList.add('hidden');
      this.takeSnapshot();
    });

    document.getElementById('mobile-btn-export')?.addEventListener('click', () => {
      mobileMenuModal?.classList.add('hidden');
      const current = projectManager.getCurrentProject();
      if (current) {
        const json = projectManager.exportProjectJSON(current.id);
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${current.name}_${Date.now()}.brick.json`;
        a.click();
        URL.revokeObjectURL(url);
        this.showToast('프로젝트 JSON 저장 완료');
      }
    });

    const soundBtn = document.getElementById('btn-sound-toggle');
    const mSoundBtn = document.getElementById('mobile-btn-sound');
    const updateSoundIcons = () => {
      const isMuted = soundEngine.isMuted();
      if (soundBtn) soundBtn.textContent = isMuted ? '🔇' : '🔊';
      if (mSoundBtn) mSoundBtn.textContent = isMuted ? '🔇 효과음 끔' : '🔊 효과음 켬';
    };
    updateSoundIcons();

    const handleSoundToggle = () => {
      const muted = soundEngine.toggleMute();
      updateSoundIcons();
      this.showToast(muted ? '소리가 꺼졌습니다.' : '효과음이 켜졌습니다 🔊');
    };
    soundBtn?.addEventListener('click', handleSoundToggle);
    mSoundBtn?.addEventListener('click', handleSoundToggle);

    const presetsModal = document.getElementById('presets-modal');
    const openPresets = () => {
      this.renderPresetsList();
      mobileMenuModal?.classList.add('hidden');
      presetsModal?.classList.remove('hidden');
    };
    document.getElementById('btn-open-presets')?.addEventListener('click', openPresets);
    document.getElementById('mobile-btn-presets')?.addEventListener('click', openPresets);
    document.getElementById('btn-close-presets')?.addEventListener('click', () => {
      presetsModal?.classList.add('hidden');
    });

    const helpModal = document.getElementById('help-modal');
    const openHelp = () => {
      mobileMenuModal?.classList.add('hidden');
      helpModal?.classList.remove('hidden');
    };
    document.getElementById('btn-help')?.addEventListener('click', openHelp);
    document.getElementById('mobile-btn-help')?.addEventListener('click', openHelp);
    document.getElementById('btn-close-help')?.addEventListener('click', () => {
      helpModal?.classList.add('hidden');
    });

    document.getElementById('btn-guide-next')?.addEventListener('click', () => this.nextGuideStep());
    document.getElementById('btn-guide-prev')?.addEventListener('click', () => this.prevGuideStep());
    document.getElementById('btn-guide-exit')?.addEventListener('click', () => this.exitGuide());

    document.getElementById('btn-delete-selected')?.addEventListener('click', () => {
      if (this.selectedBrick) {
        this.removeBrick(this.selectedBrick.id, true);
        this.deselectBrick();
      }
    });

    this.updateRotateUI();
    this.updateHistoryButtons();
    this.updateMobilePill();
  }

  setupHorizontalScrollControls() {
    const containers = [
      document.querySelector('.category-tabs'),
      document.querySelector('.palette-wrapper'),
      document.getElementById('color-palette'),
      document.querySelector('.header-actions')
    ].filter(Boolean);

    containers.forEach(container => {
      // 1. Mouse Wheel Scroll (Translates vertical wheel deltaY to horizontal scrollLeft)
      container.addEventListener('wheel', (e) => {
        if (e.deltaY !== 0) {
          e.preventDefault();
          container.scrollLeft += e.deltaY;
        }
      }, { passive: false });

      // 2. Click and Drag to Scroll for Desktop Mouse
      let isDown = false;
      let startX = 0;
      let scrollStart = 0;

      container.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return; // Left mouse button only
        isDown = true;
        startX = e.pageX - container.offsetLeft;
        scrollStart = container.scrollLeft;
      });

      window.addEventListener('mouseup', () => {
        isDown = false;
      });

      container.addEventListener('mousemove', (e) => {
        if (!isDown) return;
        e.preventDefault();
        const x = e.pageX - container.offsetLeft;
        const walk = (x - startX) * 1.3;
        container.scrollLeft = scrollStart - walk;
      });
    });
  }

  renderBrickList(category) {
    const list = document.getElementById('brick-selector-list');
    if (!list) return;
    list.innerHTML = '';

    const colorDef = COLOR_MAP.get(this.currentColorId) || COLOR_MAP.get('red');
    const filtered = BRICK_DEFINITIONS.filter(b => b.category === category);

    filtered.forEach(def => {
      const item = document.createElement('div');
      item.className = `brick-item ${def.id === this.currentBrickId ? 'active' : ''}`;
      item.dataset.id = def.id;

      const svgIllustration = renderBrickSvg(def, colorDef.hex);

      item.innerHTML = `
        <div class="brick-svg-wrapper">
          ${svgIllustration}
        </div>
        <div class="brick-item-footer">
          <div class="brick-item-name">${def.name}</div>
          <span class="brick-stud-pill">${def.width}×${def.length}</span>
        </div>
      `;

      item.addEventListener('click', () => {
        this.setBrickType(def.id);
        if (this.currentMode !== 'build') {
          this.setMode('build');
        }
        const drawer = document.getElementById('brick-drawer');
        if (window.innerWidth <= 768 && drawer) {
          drawer.classList.remove('drawer-open');
        }
      });

      list.appendChild(item);
    });
  }

  renderPresetsList() {
    const list = document.getElementById('presets-cards-grid');
    if (!list) return;
    list.innerHTML = '';

    PRESET_MODELS.forEach(preset => {
      const card = document.createElement('div');
      card.className = 'preset-card';
      card.innerHTML = `
        <div class="preset-card-icon">${preset.icon}</div>
        <div class="preset-card-content">
          <h4>${preset.name}</h4>
          <p>${preset.description}</p>
          <span class="preset-difficulty">${preset.difficulty}</span>
        </div>
        <div class="preset-actions">
          <button class="btn btn-primary btn-load-direct">현재 판에 불러오기</button>
          <button class="btn btn-secondary btn-load-guide">조립 설명서 📖</button>
        </div>
      `;

      card.querySelector('.btn-load-direct').addEventListener('click', () => {
        this.loadPreset(preset.id, false);
        document.getElementById('presets-modal')?.classList.add('hidden');
      });

      card.querySelector('.btn-load-guide').addEventListener('click', () => {
        this.loadPreset(preset.id, true);
        document.getElementById('presets-modal')?.classList.add('hidden');
      });

      list.appendChild(card);
    });
  }

  animate() {
    requestAnimationFrame(() => this.animate());

    this.controls.update();

    if (this.ghostMesh && this.ghostMesh.visible) {
      const pulse = 0.65 + Math.sin(Date.now() * 0.006) * 0.12;
      if (Array.isArray(this.ghostMesh.material)) {
        this.ghostMesh.material[0].opacity = this.ghostValid ? pulse : 0.45;
      } else {
        this.ghostMesh.material.opacity = this.ghostValid ? pulse : 0.45;
      }
    }

    this.renderer.render(this.scene, this.camera);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.brickApp = new BrickStudioApp();
});
