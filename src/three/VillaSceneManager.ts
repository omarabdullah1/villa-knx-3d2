import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  FLOOR_HEIGHT,
  ROOM_BOUNDS,
  detectRoomAtPosition,
} from '../data/villaLayout';
import {
  CameraControlMode,
  FloorLevel,
  FloorViewMode,
  GlobalKnxState,
  HoveredInteractable,
  RoomId,
  TimeOfDay,
} from '../types/knx';
import { createMaterialPalette, MaterialPalette } from './furniture';
import { createProceduralTextures, ProceduralTexturePack } from './textures';
import { VillaBuildResult, buildVillaScene } from './villaBuilder';

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _targetSky = new THREE.Color();
const _targetLightColor = new THREE.Color();
const _ndc = new THREE.Vector2();

interface LightCandidate {
  pos: THREE.Vector3;
  color: THREE.Color;
  intensity: number;
  score: number;
}

const _lightCandidates: LightCandidate[] = Array.from({ length: 22 }, () => ({
  pos: new THREE.Vector3(),
  color: new THREE.Color(),
  intensity: 0,
  score: 0,
}));
const _stairColor = new THREE.Color(0xffb85c);
const _elevColor = new THREE.Color(0xfff1d6);
const _hefColor = new THREE.Color(0xffb347);
const _poolCoolColor = new THREE.Color(0x1888aa);
const _poolWarmColor = new THREE.Color(0x3dd6c0);

export interface SceneCallbacks {
  onHoverChange: (item: HoveredInteractable | null) => void;
  onInteract: (item: HoveredInteractable) => void;
  onRoomChange: (roomId: RoomId | null, floor: FloorLevel) => void;
  onElevatorArrived: (floor: FloorLevel) => void;
}

function kelvinToHex(kelvin: number): number {
  if (kelvin <= 3000) return 0xffcc88;
  if (kelvin <= 3800) return 0xffe4be;
  if (kelvin <= 4800) return 0xfff5e8;
  return 0xeef6ff;
}

export class VillaSceneManager {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private orbitControls: OrbitControls;
  private hemiLight: THREE.HemisphereLight;
  private texPack: ProceduralTexturePack;
  private mats: MaterialPalette;
  private villa: VillaBuildResult;
  private raycaster = new THREE.Raycaster();
  private callbacks: SceneCallbacks;
  private isSoftwareGl: boolean;

  private frameId = 0;
  private disposed = false;
  private clock = new THREE.Clock();
  private elapsed = 0;

  // Player / Camera State
  private controlMode: CameraControlMode = 'walk';
  private floorView: FloorViewMode = 'both';
  private walkPos = new THREE.Vector3(0.65, 0, 8.4);
  private walkYaw = 0; // 0 looks toward -Z (into villa)
  private walkPitch = 0.04;
  private keys = new Set<string>();
  private virtualMove = { x: 0, z: 0 };

  // Orbit Camera Preset Lerp
  private orbitTransition: {
    pos: THREE.Vector3;
    target: THREE.Vector3;
    active: boolean;
  } = {
    pos: new THREE.Vector3(16, 15, 18),
    target: new THREE.Vector3(0, 1.5, -1),
    active: false,
  };

  // Drag-look state for Walk Mode
  private isDraggingLook = false;
  private dragStart = { x: 0, y: 0 };
  private lastDragPos = { x: 0, y: 0 };
  private dragMoved = false;
  private lastRaycastTime = 0;
  private currentHover: HoveredInteractable | null = null;
  private currentRoomId: RoomId | null = null;
  private currentFloor: FloorLevel = 0;

  // Cascading Staircase PIR State
  private stairWavePos = -4;
  private stairWaveDir: 1 | -1 = 1;
  private stairActiveTimer = 0;

  // Latest KNX State ref
  private knxState: GlobalKnxState;
  private tvWasOn = true;
  private lastTvChannel = -1;

  constructor(
    container: HTMLElement,
    initialState: GlobalKnxState,
    callbacks: SceneCallbacks
  ) {
    this.container = container;
    this.knxState = initialState;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.5)
    );
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x161b26);
    this.scene.fog = new THREE.FogExp2(0x161b26, 0.013);

    // Studio environment reflection (intensity scaled dynamically by timeOfDay so dark rooms stay dark)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.09;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(
      62,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      140
    );

    this.hemiLight = new THREE.HemisphereLight(0x88a4cc, 0x1c1917, 0.14);
    this.scene.add(this.hemiLight);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.texPack = createProceduralTextures(maxAniso);
    this.mats = createMaterialPalette(this.texPack, this.isSoftwareGl);
    this.villa = buildVillaScene(
      this.scene,
      this.mats,
      this.texPack,
      maxAniso,
      this.isSoftwareGl
    );

    // Raycaster only tests layer 1 (interactive hitboxes)
    this.raycaster.layers.set(1);
    this.raycaster.far = 18;

    this.orbitControls = new OrbitControls(this.camera, this.renderer.domElement);
    this.orbitControls.enableDamping = !this.isSoftwareGl;
    this.orbitControls.dampingFactor = 0.07;
    this.orbitControls.maxPolarAngle = Math.PI * 0.48;
    this.orbitControls.minDistance = 4;
    this.orbitControls.maxDistance = 48;
    this.orbitControls.enabled = false;
    this.orbitControls.addEventListener('start', () => {
      this.orbitTransition.active = false;
    });

    // Place camera at Villa entrance walk spawn
    this.syncWalkCamera();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.tick();
  }

  private bindEvents() {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerCancel);
    dom.addEventListener('webglcontextlost', this.onContextLost);
  }

  private unbindEvents() {
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerCancel);
    dom.removeEventListener('webglcontextlost', this.onContextLost);
  }

  private onWindowBlur = () => {
    this.isDraggingLook = false;
    this.keys.clear();
    this.virtualMove.x = 0;
    this.virtualMove.z = 0;
  };

  private onPointerCancel = (e: PointerEvent) => {
    this.isDraggingLook = false;
    try {
      if (this.renderer.domElement.hasPointerCapture(e.pointerId)) {
        this.renderer.domElement.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }
  };

  private onContextLost = (e: Event) => {
    e.preventDefault();
  };

  private onResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth;
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onKeyDown = (e: KeyboardEvent) => {
    if (
      document.activeElement &&
      ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)
    ) {
      return;
    }
    this.keys.add(e.code);
    if (e.code === 'KeyE' && this.currentHover) {
      this.callbacks.onInteract(this.currentHover);
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0 || e.target !== this.renderer.domElement) return;
    this.dragStart.x = e.clientX;
    this.dragStart.y = e.clientY;
    this.lastDragPos.x = e.clientX;
    this.lastDragPos.y = e.clientY;
    this.dragMoved = false;

    if (this.controlMode === 'walk') {
      this.isDraggingLook = true;
      try {
        this.renderer.domElement.setPointerCapture(e.pointerId);
      } catch {
        // ignore if unsupported
      }
    }
  };

  private onPointerMove = (e: PointerEvent) => {
    if (this.controlMode === 'walk' && this.isDraggingLook) {
      if (e.pointerType === 'mouse' && (e.buttons & 1) === 0) {
        this.isDraggingLook = false;
        return;
      }
      const stepX = THREE.MathUtils.clamp(e.clientX - this.lastDragPos.x, -45, 45);
      const stepY = THREE.MathUtils.clamp(e.clientY - this.lastDragPos.y, -45, 45);
      this.lastDragPos.x = e.clientX;
      this.lastDragPos.y = e.clientY;

      if (Math.hypot(e.clientX - this.dragStart.x, e.clientY - this.dragStart.y) > 4) {
        this.dragMoved = true;
      }

      this.walkYaw -= stepX * 0.0032;
      this.walkPitch = THREE.MathUtils.clamp(
        this.walkPitch - stepY * 0.0026,
        -1.15,
        1.15
      );
      return;
    } else if (this.controlMode === 'orbit') {
      if (Math.hypot(e.clientX - this.dragStart.x, e.clientY - this.dragStart.y) > 6) {
        this.dragMoved = true;
      }
    }

    // Throttled hover raycast (only when pointer isn't actively dragging look)
    const now = performance.now();
    if (now - this.lastRaycastTime > 80) {
      this.lastRaycastTime = now;
      this.performHoverRaycast(e);
    }
  };

  private onPointerUp = (e: PointerEvent) => {
    const wasDragging = this.dragMoved;
    this.isDraggingLook = false;
    try {
      if (this.renderer.domElement.hasPointerCapture(e.pointerId)) {
        this.renderer.domElement.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }

    if (!wasDragging && e.target === this.renderer.domElement) {
      this.performHoverRaycast(e);
      if (this.currentHover) {
        this.callbacks.onInteract(this.currentHover);
      }
    }
  };

  private performHoverRaycast(e: PointerEvent) {
    if (this.controlMode === 'walk' && document.pointerLockElement) {
      _ndc.set(0, 0);
    } else {
      const rect = this.renderer.domElement.getBoundingClientRect();
      _ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    }

    this.raycaster.setFromCamera(_ndc, this.camera);
    const targets = Array.from(this.villa.interactables.keys());
    const hits = this.raycaster.intersectObjects(targets, false);

    let nextHover: HoveredInteractable | null = null;
    for (const hit of hits) {
      const info = this.villa.interactables.get(hit.object);
      if (info && this.isInteractableOnActiveFloor(hit.object)) {
        const roomState = this.knxState.rooms[info.roomId];
        if (info.type === 'door' && roomState?.doorLocked) {
          nextHover = {
            ...info,
            sublabel:
              info.roomId === 'foyer'
                ? 'Locked · Use wall Access Control (Face ID / PIN / Card) or ask Alexa to unlock'
                : 'Locked · Unlock via Face ID reader or ask Alexa',
          };
        } else {
          nextHover = info;
        }
        break;
      }
    }

    if (nextHover?.id !== this.currentHover?.id) {
      this.currentHover = nextHover;
      this.renderer.domElement.style.cursor = nextHover ? 'pointer' : 'grab';
      this.callbacks.onHoverChange(nextHover);
    }
  }

  private isInteractableOnActiveFloor(obj: THREE.Object3D): boolean {
    let owner: THREE.Object3D | null = null;
    let cur: THREE.Object3D | null = obj;
    while (cur) {
      if (
        cur === this.villa.firstFloorGroup ||
        cur === this.villa.groundGroup ||
        cur === this.villa.exteriorGroup ||
        cur === this.villa.roofGroup
      ) {
        owner = cur;
        break;
      }
      cur = cur.parent;
    }
    if (!owner) return true;
    if (owner === this.villa.exteriorGroup) return true;

    if (this.controlMode === 'walk') {
      const playerFloor: FloorLevel = this.walkPos.y >= 2.2 ? 1 : 0;
      return owner === (playerFloor === 1 ? this.villa.firstFloorGroup : this.villa.groundGroup);
    }

    if (this.floorView === 'ground') {
      return owner === this.villa.groundGroup;
    }
    if (this.floorView === 'first') {
      return owner === this.villa.firstFloorGroup;
    }
    return true;
  }

  public setKnxState(state: GlobalKnxState) {
    this.knxState = state;
    this.villa.elevator.targetY = state.elevatorFloor === 1 ? FLOOR_HEIGHT : 0;
  }

  public setControlMode(mode: CameraControlMode) {
    if (this.controlMode === mode) return;
    this.controlMode = mode;
    this.isDraggingLook = false;
    this.keys.clear();
    if (mode === 'orbit') {
      this.orbitControls.enabled = true;
      this.orbitTransition.pos.set(15, 15, 17);
      this.orbitTransition.target.set(0, 1.4, -0.5);
      this.orbitTransition.active = true;
      this.applyFloorVisibility(this.floorView);
    } else {
      this.orbitControls.enabled = false;
      this.orbitTransition.active = false;
      // Restore full villa ceiling & both floors for immersive walking
      this.villa.groundGroup.visible = true;
      this.villa.firstFloorGroup.visible = true;
      this.villa.roofGroup.visible = true;
      this.syncWalkCamera();
    }
  }

  public setFloorView(view: FloorViewMode) {
    this.floorView = view;
    if (this.controlMode === 'orbit') {
      this.applyFloorVisibility(view);
    }
  }

  private applyFloorVisibility(view: FloorViewMode) {
    if (view === 'ground') {
      this.villa.groundGroup.visible = true;
      this.villa.firstFloorGroup.visible = false;
      this.villa.roofGroup.visible = false;
    } else if (view === 'first') {
      this.villa.groundGroup.visible = true;
      this.villa.firstFloorGroup.visible = true;
      this.villa.roofGroup.visible = false;
    } else {
      this.villa.groundGroup.visible = true;
      this.villa.firstFloorGroup.visible = true;
      this.villa.roofGroup.visible = true;
    }
  }

  public teleportToRoom(roomId: RoomId) {
    const room = ROOM_BOUNDS.find((r) => r.id === roomId);
    if (!room) return;

    if (this.currentHover) {
      this.currentHover = null;
      this.callbacks.onHoverChange(null);
    }

    if (this.controlMode === 'walk') {
      const [wx, wy, wz] = room.walkSpawn;
      this.walkPos.set(wx, wy, wz);
      const [lx, ly, lz] = room.cameraPreset.lookAt;
      this.walkYaw = Math.atan2(-(lx - wx), -(lz - wz));
      const horiz = Math.hypot(lx - wx, lz - wz);
      this.walkPitch = Math.atan2(ly - (wy + 1.65), Math.max(0.05, horiz));
      this.syncWalkCamera();
    } else {
      // Automatically switch floor cutaway if teleporting to Ground Floor room
      if (room.floor === 0 && this.floorView === 'both') {
        this.floorView = 'ground';
        this.applyFloorVisibility('ground');
      } else if (room.floor === 1) {
        this.floorView = 'first';
        this.applyFloorVisibility('first');
      }
      this.orbitTransition.pos.set(...room.cameraPreset.pos);
      this.orbitTransition.target.set(...room.cameraPreset.lookAt);
      this.orbitTransition.active = true;
    }
  }

  public setVirtualMove(x: number, z: number) {
    this.virtualMove.x = x;
    this.virtualMove.z = z;
  }

  public triggerLookStep(dyaw: number) {
    this.walkYaw += dyaw;
  }

  private syncWalkCamera() {
    this.camera.position.set(
      this.walkPos.x,
      this.walkPos.y + 1.65,
      this.walkPos.z
    );
    _vec3A.set(
      this.walkPos.x - Math.sin(this.walkYaw) * Math.cos(this.walkPitch),
      this.walkPos.y + 1.65 + Math.sin(this.walkPitch),
      this.walkPos.z - Math.cos(this.walkYaw) * Math.cos(this.walkPitch)
    );
    this.camera.lookAt(_vec3A);
  }

  private canMoveTo(nx: number, ny: number, nz: number): boolean {
    const r = 0.28;
    const playerFloor: FloorLevel = ny >= 2.1 ? 1 : 0;

    // Exterior outer perimeter fence safety
    if (nx < -17 || nx > 18 || nz < -24.8 || nz > 16) return false;

    for (const c of this.villa.colliders) {
      if (c.floor !== 'both' && c.floor !== playerFloor) continue;

      // Skip collision if door is open
      if (c.doorId) {
        const door = this.villa.doors.find((d) => d.id === c.doorId);
        if (door && door.currentAngle > 0.7) continue;
      }

      if (
        nx + r > c.minX &&
        nx - r < c.maxX &&
        nz + r > c.minZ &&
        nz - r < c.maxZ
      ) {
        return false;
      }
    }
    return true;
  }

  private updateWalkMovement(dt: number) {
    if (this.controlMode !== 'walk') return;

    const speed =
      (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') ? 8.6 : 5.4) *
      dt;

    let moveForward = this.virtualMove.z;
    let moveRight = this.virtualMove.x;

    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveForward += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveForward -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveRight += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveRight -= 1;

    // Rotate yaw gently with Q / E? No, E is interact; use Z / C if keyboard-only look needed
    if (this.keys.has('KeyQ')) this.walkYaw += 1.6 * dt;

    if (Math.abs(moveForward) > 0.01 || Math.abs(moveRight) > 0.01) {
      _forward.set(-Math.sin(this.walkYaw), 0, -Math.cos(this.walkYaw));
      _right.set(Math.cos(this.walkYaw), 0, -Math.sin(this.walkYaw));

      const dx = (_forward.x * moveForward + _right.x * moveRight) * speed;
      const dz = (_forward.z * moveForward + _right.z * moveRight) * speed;

      // Slide along walls cleanly by testing X and Z independently
      if (this.canMoveTo(this.walkPos.x + dx, this.walkPos.y, this.walkPos.z)) {
        this.walkPos.x += dx;
      }
      if (this.canMoveTo(this.walkPos.x, this.walkPos.y, this.walkPos.z + dz)) {
        this.walkPos.z += dz;
      }
    }

    // Smooth elevation on stairs & glass elevator
    const targetY = this.villa.getFloorElevation(
      this.walkPos.x,
      this.walkPos.z,
      this.walkPos.y
    );
    this.walkPos.y = THREE.MathUtils.damp(this.walkPos.y, targetY, 10, dt);

    this.syncWalkCamera();

    // Detect current room for HUD & PIR Motion Automation
    const room = detectRoomAtPosition(
      this.walkPos.x,
      this.walkPos.y,
      this.walkPos.z
    );
    const floor: FloorLevel = this.walkPos.y >= 2.2 ? 1 : 0;
    const roomId = room ? room.id : null;
    if (roomId !== this.currentRoomId || floor !== this.currentFloor) {
      this.currentRoomId = roomId;
      this.currentFloor = floor;
      this.callbacks.onRoomChange(roomId, floor);
    }
  }

  private updateAtmosphere(dt: number, tod: TimeOfDay) {
    let skyHex = 0x161b26;
    let sunIntensity = 0.65;
    let sunHex = 0x8fb4e8;
    let hemiIntensity = 0.14;
    let envIntensity = 0.09;
    let sunPos: [number, number, number] = [-12, 20, 14];

    if (tod === 'day') {
      skyHex = 0xbcd4e6;
      sunIntensity = 2.15;
      sunHex = 0xfff3dc;
      hemiIntensity = 0.52;
      envIntensity = 0.36;
      sunPos = [18, 28, -16];
    } else if (tod === 'dusk') {
      skyHex = 0x171a29;
      sunIntensity = this.isSoftwareGl ? 0.22 : 0.62;
      sunHex = 0xffa35c;
      hemiIntensity = 0.13;
      envIntensity = 0.08;
      sunPos = [-22, 10, -20];
    } else {
      skyHex = 0x050811;
      sunIntensity = this.isSoftwareGl ? 0.08 : 0.14;
      sunHex = 0x6a8fc4;
      hemiIntensity = 0.065;
      envIntensity = 0.045;
      sunPos = [12, 24, 16];
    }

    // Keep 3D Cutaway overview slightly more legible while Walk Inside stays true-to-life dark
    if (this.controlMode === 'orbit' && tod !== 'day') {
      envIntensity += 0.07;
      hemiIntensity += 0.08;
    }

    _targetSky.setHex(skyHex);
    (this.scene.background as THREE.Color).lerp(_targetSky, 1 - Math.exp(-3 * dt));
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.copy(this.scene.background as THREE.Color);
    }

    _targetLightColor.setHex(sunHex);
    this.villa.sunLight.color.lerp(_targetLightColor, 1 - Math.exp(-3 * dt));
    this.villa.sunLight.intensity = THREE.MathUtils.damp(
      this.villa.sunLight.intensity,
      sunIntensity,
      4,
      dt
    );
    this.villa.sunLight.position.lerp(
      _vec3B.set(...sunPos),
      1 - Math.exp(-2.5 * dt)
    );
    this.hemiLight.intensity = THREE.MathUtils.damp(
      this.hemiLight.intensity,
      hemiIntensity,
      4,
      dt
    );
    this.scene.environmentIntensity = THREE.MathUtils.damp(
      this.scene.environmentIntensity,
      envIntensity,
      4,
      dt
    );
  }

  private updateKnxVisuals(dt: number) {
    const state = this.knxState;

    // 1. Rooms (Virtual Pooled Lights, Downlights, Coves, Curtains, TVs, HVAC, Alexa, PIR Sensors)
    let candCount = 0;
    const camPos = this.camera.position;

    (Object.keys(this.villa.roomRigs) as RoomId[]).forEach((rid) => {
      const rig = this.villa.roomRigs[rid];
      const rs = state.rooms[rid];
      if (!rs) return;

      const dimFactor = rs.dimmer / 100;
      const isLit = rs.lightOn;
      const mainTargetIntensity = isLit
        ? 6.2 * Math.max(0.3, dimFactor)
        : rs.coveLedOn
        ? 0.9 * Math.max(0.25, dimFactor)
        : 0;

      rig.lightIntensity = THREE.MathUtils.damp(
        rig.lightIntensity,
        mainTargetIntensity,
        8,
        dt
      );
      _targetLightColor.setHex(kelvinToHex(rs.colorTemp));
      rig.lightColor.lerp(_targetLightColor, 1 - Math.exp(-6 * dt));

      const downlightTarget = isLit ? 2.6 * Math.max(0.3, dimFactor) : 0;
      rig.downlightMat.emissiveIntensity = THREE.MathUtils.damp(
        rig.downlightMat.emissiveIntensity,
        downlightTarget,
        8,
        dt
      );
      rig.downlightMat.emissive.copy(_targetLightColor);

      const coveTarget = rs.coveLedOn ? 1.85 * Math.max(0.25, dimFactor) : 0;
      rig.coveMat.emissiveIntensity = THREE.MathUtils.damp(
        rig.coveMat.emissiveIntensity,
        coveTarget,
        8,
        dt
      );
      rig.coveMat.emissive.copy(_targetLightColor);

      if (rig.chandelierMat) {
        rig.chandelierMat.emissiveIntensity = THREE.MathUtils.damp(
          rig.chandelierMat.emissiveIntensity,
          isLit ? 2.6 * Math.max(0.2, dimFactor) : 0.02,
          8,
          dt
        );
      }

      if (rig.lightIntensity > 0.03 && candCount < _lightCandidates.length) {
        const dSq = camPos.distanceToSquared(rig.lightPos);
        const c = _lightCandidates[candCount++];
        c.pos.copy(rig.lightPos);
        c.color.copy(rig.lightColor);
        c.intensity = rig.lightIntensity;
        c.score = rig.lightIntensity / (1 + dSq * 0.025);
      }

      // Motorized Curtains slide smoothly
      const openRatio = rs.curtainOpen / 100;
      const scaleX = THREE.MathUtils.lerp(1.0, 0.18, openRatio);
      rig.curtains.forEach((c) => {
        const halfSpan = c.spanWidth / 2;
        const targetX = halfSpan - (halfSpan * scaleX) / 2;
        c.leftPanel.scale.x = THREE.MathUtils.damp(c.leftPanel.scale.x, scaleX, 5, dt);
        c.rightPanel.scale.x = THREE.MathUtils.damp(c.rightPanel.scale.x, scaleX, 5, dt);
        c.leftPanel.position.x = THREE.MathUtils.damp(
          c.leftPanel.position.x,
          -targetX,
          5,
          dt
        );
        c.rightPanel.position.x = THREE.MathUtils.damp(
          c.rightPanel.position.x,
          targetX,
          5,
          dt
        );
      });

      // TVs
      rig.tvs.forEach((tv) => {
        const isCinema = rid === 'outdoor_cinema' ? state.outdoorCinemaOn : rs.tvOn;
        tv.screenMat.emissiveIntensity = THREE.MathUtils.damp(
          tv.screenMat.emissiveIntensity,
          isCinema ? 1.08 : 0.02,
          8,
          dt
        );
      });

      // Alexa ring glow
      rig.alexas.forEach((ax) => {
        const targetGlow = rs.alexaActive ? 2.2 : 0.35;
        ax.ringMat.emissiveIntensity = THREE.MathUtils.damp(
          ax.ringMat.emissiveIntensity,
          targetGlow,
          6,
          dt
        );
      });

      // HVAC airflow louver gentle oscillation
      rig.hvacs.forEach((hv) => {
        if (rs.hvacOn) {
          hv.vane.rotation.x = Math.sin(this.elapsed * 2.2) * 0.25;
          hv.statusMat.emissive.setHex(rs.targetTemp <= 23 ? 0x38bdf8 : 0xf59e0b);
          hv.statusMat.emissiveIntensity = 1.4;
        } else {
          hv.vane.rotation.x = THREE.MathUtils.damp(hv.vane.rotation.x, 0, 5, dt);
          hv.statusMat.emissiveIntensity = 0.05;
        }
      });

      // Rotary HVAC Thermostat Dials ("المفتاح المدور")
      rig.hvacDials.forEach((dial) => {
        dial.dialTex.draw(rs.targetTemp, rs.hvacOn);
        const targetAngle = -((rs.targetTemp - 22) / 5) * (Math.PI * 0.65);
        dial.knobGroup.rotation.z = THREE.MathUtils.damp(
          dial.knobGroup.rotation.z,
          targetAngle,
          8,
          dt
        );
      });

      // PIR Sensor LED
      rig.sensors.forEach((sn) => {
        const active = this.currentRoomId === rid;
        sn.ledMat.emissive.setHex(active ? 0x38bdf8 : 0x10b981);
        sn.ledMat.emissiveIntensity = active ? 2.4 : 0.35;
      });
    });

    // Sequential Cascading Staircase PIR Lighting ("حساس حركة علي أول وآخر السلم بحركة تتابعية")
    const stairs = this.villa.stairs;
    const px = this.walkPos.x;
    const py = this.walkPos.y;
    const pz = this.walkPos.z;

    const nearBottomPir =
      this.controlMode === 'walk' &&
      px >= 0.8 &&
      px <= 2.2 &&
      pz >= -0.6 &&
      pz <= 0.5 &&
      py < 1.2;
    const nearTopPir =
      this.controlMode === 'walk' &&
      px >= 0.8 &&
      px <= 2.4 &&
      pz >= -3.5 &&
      pz <= -2.3 &&
      py > 2.7;
    const onStairs =
      this.controlMode === 'walk' &&
      px >= 1.0 &&
      px <= 4.05 &&
      pz >= -3.5 &&
      pz <= 0.5;

    stairs.bottomSensor.ledMat.emissive.setHex(nearBottomPir ? 0x38bdf8 : 0x10b981);
    stairs.bottomSensor.ledMat.emissiveIntensity = nearBottomPir ? 2.8 : 0.4;
    stairs.topSensor.ledMat.emissive.setHex(nearTopPir ? 0x38bdf8 : 0x10b981);
    stairs.topSensor.ledMat.emissiveIntensity = nearTopPir ? 2.8 : 0.4;

    if (nearBottomPir) {
      this.stairWaveDir = 1;
      if (this.stairActiveTimer <= 0.1) this.stairWavePos = 0;
      this.stairActiveTimer = 3.5;
    } else if (nearTopPir) {
      this.stairWaveDir = -1;
      if (this.stairActiveTimer <= 0.1) this.stairWavePos = 17;
      this.stairActiveTimer = 3.5;
    }

    if (onStairs) {
      this.stairActiveTimer = 2.6;
      const playerStep = THREE.MathUtils.clamp((py / FLOOR_HEIGHT) * 17, 0, 17);
      const targetCenter = THREE.MathUtils.clamp(
        playerStep + this.stairWaveDir * 1.4,
        0,
        17
      );
      this.stairWavePos = THREE.MathUtils.damp(this.stairWavePos, targetCenter, 6, dt);
    } else if (this.stairActiveTimer > 0) {
      this.stairActiveTimer -= dt;
      this.stairWavePos += this.stairWaveDir * 6.5 * dt;
    }

    let sumSteps = 0;
    for (let i = 0; i < 18; i++) {
      const dist = Math.abs(i - this.stairWavePos);
      const active =
        this.stairActiveTimer > 0 && dist <= 3.2
          ? Math.max(0, 1 - dist / 3.4)
          : 0;
      stairs.stepLevels[i] = THREE.MathUtils.damp(stairs.stepLevels[i], active, 8, dt);
      stairs.stepMats[i].emissiveIntensity = stairs.stepLevels[i] * 2.8;
      sumSteps += stairs.stepLevels[i];
    }
    stairs.lightIntensity = Math.min(2.2, sumSteps * 0.32);
    stairs.lightPos.y = THREE.MathUtils.clamp(
      (this.stairWavePos / 17) * FLOOR_HEIGHT + 0.9,
      0.9,
      FLOOR_HEIGHT + 0.9
    );
    if (stairs.lightIntensity > 0.03 && candCount < _lightCandidates.length) {
      const dSq = camPos.distanceToSquared(stairs.lightPos);
      const c = _lightCandidates[candCount++];
      c.pos.copy(stairs.lightPos);
      c.color.copy(_stairColor);
      c.intensity = stairs.lightIntensity;
      c.score = (stairs.lightIntensity * 1.2) / (1 + dSq * 0.025);
    }

    // Update animated TV canvas texture only when needed
    const anyTvOn =
      state.outdoorCinemaOn ||
      Object.values(state.rooms).some((r) => r.hasTv && r.tvOn);
    const activeChannel =
      Object.values(state.rooms).find((r) => r.hasTv && r.tvOn)?.tvChannel ?? 0;
    if (anyTvOn || this.tvWasOn || activeChannel !== this.lastTvChannel) {
      this.villa.tvAnimator.draw(this.elapsed, anyTvOn, activeChannel);
      this.tvWasOn = anyTvOn;
      this.lastTvChannel = activeChannel;
    }

    // 2. Doors, Double-Leaf Luxury Entrance & Face Detection Biometric Terminals
    this.villa.doors.forEach((door) => {
      const rs = state.rooms[door.roomId];
      if (!rs) return;
      door.targetAngle = rs.doorOpen && !rs.doorLocked ? door.openAngle : door.closedAngle;
      door.currentAngle = THREE.MathUtils.damp(
        door.currentAngle,
        door.targetAngle,
        7,
        dt
      );
      door.pivot.rotation.y = door.currentAngle;
      if (door.pivotRight) {
        door.pivotRight.rotation.y = -door.currentAngle;
      }

      if (rs.doorLocked) {
        door.lockLedMat.emissive.setHex(0xf59e0b);
        door.lockLedMat.color.setHex(0xf59e0b);
      } else {
        door.lockLedMat.emissive.setHex(0x10b981);
        door.lockLedMat.color.setHex(0x10b981);
      }
    });

    const pFloor: FloorLevel = py >= 2.2 ? 1 : 0;
    this.villa.faceReaders.forEach((fr) => {
      const rs = state.rooms[fr.roomId];
      if (!rs) return;
      const distSq =
        this.controlMode === 'walk' && fr.floor === pFloor
          ? (px - fr.worldPos.x) * (px - fr.worldPos.x) +
            (pz - fr.worldPos.z) * (pz - fr.worldPos.z)
          : 999;
      if (distSq < 3.2) {
        fr.ledMat.emissive.setHex(0x38bdf8);
        fr.ledMat.emissiveIntensity = 2.6;
      } else if (rs.doorLocked) {
        fr.ledMat.emissive.setHex(0xf59e0b);
        fr.ledMat.emissiveIntensity = 1.25;
      } else {
        fr.ledMat.emissive.setHex(0x10b981);
        fr.ledMat.emissiveIntensity = 1.1;
      }
    });

    // 3. Glass Elevator smooth vertical ride & sliding doors
    const elev = this.villa.elevator;
    const prevY = elev.currentY;
    const dist = Math.abs(elev.targetY - elev.currentY);
    if (dist > 0.01) {
      elev.doorOpenAmount = THREE.MathUtils.damp(elev.doorOpenAmount, 0, 8, dt);
      if (elev.doorOpenAmount < 0.05) {
        const speed = 1.85 * dt;
        const dir = Math.sign(elev.targetY - elev.currentY);
        if (Math.abs(elev.targetY - elev.currentY) <= speed) {
          elev.currentY = elev.targetY;
          this.callbacks.onElevatorArrived(elev.targetY > 2 ? 1 : 0);
        } else {
          elev.currentY += dir * speed;
        }
      }
    } else {
      elev.currentY = elev.targetY;
      elev.doorOpenAmount = THREE.MathUtils.damp(
        elev.doorOpenAmount,
        state.elevatorDoorsOpen ? 1 : 0,
        7,
        dt
      );
    }
    elev.cabinGroup.position.y = elev.currentY;

    // Carry player smoothly if standing inside elevator + Internal PIR Cabin Lighting
    const playerInElevator =
      this.controlMode === 'walk' &&
      this.walkPos.x >= -3.81 &&
      this.walkPos.x <= -2.25 &&
      this.walkPos.z >= -1.38 &&
      this.walkPos.z <= 0.18 &&
      Math.abs(this.walkPos.y - elev.currentY) < 0.85;

    if (playerInElevator && Math.abs(elev.currentY - prevY) > 0.0001) {
      this.walkPos.y = elev.currentY;
    }

    // Elevator PIR Sensor turns ON cabin light only when inside, OFF when outside!
    elev.pirSensor.ledMat.emissive.setHex(playerInElevator ? 0x38bdf8 : 0x10b981);
    elev.pirSensor.ledMat.emissiveIntensity = playerInElevator ? 2.6 : 0.3;
    elev.cabinLightIntensity = THREE.MathUtils.damp(
      elev.cabinLightIntensity,
      playerInElevator ? 2.6 : 0,
      7,
      dt
    );
    elev.cabinLightPos.y = elev.currentY + 2.25;
    elev.cabinCoveMat.emissiveIntensity = THREE.MathUtils.damp(
      elev.cabinCoveMat.emissiveIntensity,
      playerInElevator ? 2.2 : 0,
      7,
      dt
    );
    if (elev.cabinLightIntensity > 0.03 && candCount < _lightCandidates.length) {
      const dSq = camPos.distanceToSquared(elev.cabinLightPos);
      const c = _lightCandidates[candCount++];
      c.pos.copy(elev.cabinLightPos);
      c.color.copy(_elevColor);
      c.intensity = elev.cabinLightIntensity;
      c.score = (elev.cabinLightIntensity * 1.4) / (1 + dSq * 0.025);
    }

    const slideOffset = elev.doorOpenAmount * 0.62;
    elev.cabinDoors[0].position.z = -0.35 - slideOffset;
    elev.cabinDoors[1].position.z = 0.35 + slideOffset;
    const atGf = elev.currentY < 0.2;
    const at1f = elev.currentY > FLOOR_HEIGHT - 0.2;
    elev.shaftDoorsGf[0].position.z = -0.37 - (atGf ? slideOffset : 0);
    elev.shaftDoorsGf[1].position.z = 0.37 + (atGf ? slideOffset : 0);
    elev.shaftDoors1f[0].position.z = -0.37 - (at1f ? slideOffset : 0);
    elev.shaftDoors1f[1].position.z = 0.37 + (at1f ? slideOffset : 0);

    // 4. Outdoor Hetafe Lights & Leak Sensor Alert
    const hetafeTarget = state.outdoorHetafeOn ? 1.6 : 0;
    this.villa.outdoorHetafeIntensity = THREE.MathUtils.damp(
      this.villa.outdoorHetafeIntensity,
      hetafeTarget,
      5,
      dt
    );
    this.villa.outdoorHetafeMats.forEach((mat) => {
      mat.emissiveIntensity = THREE.MathUtils.damp(
        mat.emissiveIntensity,
        state.outdoorHetafeOn ? 1.9 : 0.05,
        5,
        dt
      );
    });
    if (this.villa.outdoorHetafeIntensity > 0.03 && candCount < _lightCandidates.length) {
      const dSq = camPos.distanceToSquared(this.villa.outdoorHetafeLightPos);
      const c = _lightCandidates[candCount++];
      c.pos.copy(this.villa.outdoorHetafeLightPos);
      c.color.copy(_hefColor);
      c.intensity = this.villa.outdoorHetafeIntensity;
      c.score = this.villa.outdoorHetafeIntensity / (1 + dSq * 0.025);
    }

    // 4b. Swimming Pool Water Temperature Visual Feedback (cool blue -> warm turquoise + steam)
    const poolTemp = state.poolWaterTemp;
    const poolHeatFrac = THREE.MathUtils.clamp((poolTemp - 23) / 9, 0, 1);
    this.villa.poolWaterMat.color.lerpColors(
      _poolCoolColor,
      _poolWarmColor,
      poolHeatFrac
    );
    this.villa.poolWaterMat.emissive.copy(_poolWarmColor);
    this.villa.poolWaterMat.emissiveIntensity = poolHeatFrac * 0.42;
    const steamAmount = THREE.MathUtils.clamp((poolTemp - 28.5) / 3, 0, 1);
    this.villa.poolSteamSprites.forEach((wisp, idx) => {
      const mat = wisp.material as THREE.SpriteMaterial;
      if (steamAmount <= 0.01) {
        wisp.visible = false;
        mat.opacity = 0;
        return;
      }
      const phase = (this.elapsed * 0.28 + idx * 0.29) % 1;
      wisp.position.y = 0.28 + phase * 1.15;
      const size = 0.9 + phase * 1.5;
      wisp.scale.set(size * 1.55, size, 1);
      mat.opacity = steamAmount * Math.sin(phase * Math.PI) * 0.34;
      wisp.visible = mat.opacity > 0.01;
    });

    // 5. Assign Top-6 Active Pooled PointLights (Fixed Shader Cost = 60 FPS)
    const pool = this.villa.lightPool;
    for (let i = 0; i < pool.length; i++) {
      let bestIdx = -1;
      let bestScore = -1;
      for (let j = 0; j < candCount; j++) {
        if (_lightCandidates[j].score > bestScore) {
          bestScore = _lightCandidates[j].score;
          bestIdx = j;
        }
      }
      if (bestIdx >= 0 && bestScore > 0) {
        const chosen = _lightCandidates[bestIdx];
        pool[i].position.copy(chosen.pos);
        pool[i].color.copy(chosen.color);
        pool[i].intensity = chosen.intensity;
        chosen.score = -1;
      } else {
        pool[i].intensity = 0;
      }
    }

    if (state.gasWaterAlert) {
      const blink = Math.sin(this.elapsed * 10) > 0 ? 3.0 : 0.2;
      this.villa.leakSensorLed.emissive.setHex(0xef4444);
      this.villa.leakSensorLed.emissiveIntensity = blink;
    } else {
      this.villa.leakSensorLed.emissive.setHex(0x10b981);
      this.villa.leakSensorLed.emissiveIntensity = 1.4;
    }
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (status === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;
    const dt = Math.min(this.clock.getDelta(), 0.08);
    this.elapsed += dt;

    if (this.controlMode === 'orbit') {
      if (this.orbitTransition.active) {
        const alpha = 1 - Math.exp(-5.5 * dt);
        this.camera.position.lerp(this.orbitTransition.pos, alpha);
        this.orbitControls.target.lerp(this.orbitTransition.target, alpha);
        if (
          this.camera.position.distanceTo(this.orbitTransition.pos) < 0.08 &&
          this.orbitControls.target.distanceTo(this.orbitTransition.target) < 0.08
        ) {
          this.orbitTransition.active = false;
        }
      }
      this.orbitControls.update();
    } else {
      this.updateWalkMovement(dt);
    }

    this.updateAtmosphere(dt, this.knxState.timeOfDay);
    this.updateKnxVisuals(dt);

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.unbindEvents();
    this.orbitControls.dispose();
    this.villa.dispose();
    this.mats.dispose();
    this.texPack.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
