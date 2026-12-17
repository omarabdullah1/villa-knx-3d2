import * as THREE from 'three';
import {
  FLOOR_HEIGHT,
  ROOM_BOUNDS,
  SLAB_THICKNESS,
  WALL_HEIGHT,
} from '../data/villaLayout';
import { FloorLevel, HoveredInteractable, RoomId } from '../types/knx';
import {
  AlexaAssembly,
  CurtainAssembly,
  FaceDetectionAssembly,
  HvacAssembly,
  HvacDialAssembly,
  KnxPanelAssembly,
  MaterialPalette,
  SensorAssembly,
  TvAssembly,
  createAlexaSpeaker,
  createBathtubAndVanity,
  createBurgundyArchCircularBed,
  createChandelier,
  createChromeSplashSculpture,
  createCoffeeTable,
  createCurvedSofa,
  createDiningSet,
  createDoubleVanity,
  createFaceDetectionTerminal,
  createFlutedChromeColumn,
  createFoyerReceptionDesk,
  createGlobeSconce,
  createHeroTeardropPendant,
  createHvacDiffuser,
  createKitchenIsland,
  createKnxTouchPanel,
  createLShapedSofa,
  createLinearFireplaceConsole,
  createLuxuryBed,
  createMotorizedCurtains,
  createPedestalSink,
  createPirSensor,
  createPoolLounger,
  createPottedPlant,
  createRibbonWaveChandelier,
  createRotaryHvacDial,
  createSaucerHaloChandelier,
  createSmartTvUnit,
  createSmegCoffeeCorner,
  createTeardropClusterPendant,
  createTroughVanity,
  createTubularChaiseLounge,
  createWaveDrapeBed,
  createWireframeCubeChandelier,
} from './furniture';
import { AnimatedTvScreenTexture, ProceduralTexturePack } from './textures';

export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  floor: FloorLevel | 'both';
  doorId?: string;
}

export interface DoorRig {
  id: string;
  roomId: RoomId;
  pivot: THREE.Group;
  pivotRight?: THREE.Group;
  targetAngle: number;
  currentAngle: number;
  closedAngle: number;
  openAngle: number;
  lockLedMat: THREE.MeshStandardMaterial;
  collider: ColliderBox;
}

export interface FaceReaderRig {
  id: string;
  roomId: RoomId;
  floor: FloorLevel;
  worldPos: THREE.Vector3;
  ledMat: THREE.MeshStandardMaterial;
}

export interface RoomRig {
  id: RoomId;
  lightPos: THREE.Vector3;
  lightIntensity: number;
  lightColor: THREE.Color;
  coveMat: THREE.MeshStandardMaterial;
  downlightMat: THREE.MeshStandardMaterial;
  chandelierMat?: THREE.MeshStandardMaterial;
  curtains: CurtainAssembly[];
  tvs: TvAssembly[];
  alexas: AlexaAssembly[];
  hvacs: HvacAssembly[];
  hvacDials: HvacDialAssembly[];
  sensors: SensorAssembly[];
  panels: KnxPanelAssembly[];
}

export interface ElevatorRig {
  cabinGroup: THREE.Group;
  cabinDoors: [THREE.Mesh, THREE.Mesh];
  shaftDoorsGf: [THREE.Mesh, THREE.Mesh];
  shaftDoors1f: [THREE.Mesh, THREE.Mesh];
  currentY: number;
  targetY: number;
  doorOpenAmount: number;
  displayMat: THREE.MeshStandardMaterial;
  cabinLightPos: THREE.Vector3;
  cabinLightIntensity: number;
  cabinCoveMat: THREE.MeshStandardMaterial;
  pirSensor: SensorAssembly;
}

export interface StairRig {
  stepMats: THREE.MeshStandardMaterial[];
  stepLevels: number[];
  lightPos: THREE.Vector3;
  lightIntensity: number;
  bottomSensor: SensorAssembly;
  topSensor: SensorAssembly;
}

export interface VillaBuildResult {
  root: THREE.Group;
  groundGroup: THREE.Group;
  firstFloorGroup: THREE.Group;
  roofGroup: THREE.Group;
  exteriorGroup: THREE.Group;
  lightPool: THREE.PointLight[];
  roomRigs: Record<RoomId, RoomRig>;
  doors: DoorRig[];
  faceReaders: FaceReaderRig[];
  elevator: ElevatorRig;
  stairs: StairRig;
  colliders: ColliderBox[];
  interactables: Map<THREE.Object3D, HoveredInteractable>;
  outdoorCinemaTv: TvAssembly;
  outdoorHetafeLightPos: THREE.Vector3;
  outdoorHetafeIntensity: number;
  outdoorHetafeMats: THREE.MeshStandardMaterial[];
  leakSensorLed: THREE.MeshStandardMaterial;
  sunLight: THREE.DirectionalLight;
  tvAnimator: AnimatedTvScreenTexture;
  getFloorElevation: (x: number, z: number, currentY: number) => number;
  dispose: () => void;
}

export function buildVillaScene(
  scene: THREE.Scene,
  mats: MaterialPalette,
  tex: ProceduralTexturePack,
  maxAniso: number,
  isSoftwareGl: boolean
): VillaBuildResult {
  const root = new THREE.Group();
  const groundGroup = new THREE.Group();
  const firstFloorGroup = new THREE.Group();
  const roofGroup = new THREE.Group();
  const exteriorGroup = new THREE.Group();
  root.add(exteriorGroup, groundGroup, firstFloorGroup, roofGroup);
  scene.add(root);

  const colliders: ColliderBox[] = [];
  const doors: DoorRig[] = [];
  const faceReaders: FaceReaderRig[] = [];
  const interactables = new Map<THREE.Object3D, HoveredInteractable>();
  const tvAnimator = new AnimatedTvScreenTexture(maxAniso);

  // Track artwork / overlay / pool materials created inside builder for clean disposal
  const localMaterials: THREE.Material[] = [];
  const trackMat = <T extends THREE.Material>(m: T): T => {
    localMaterials.push(m);
    return m;
  };

  function registerInteractable(
    obj: THREE.Object3D,
    info: HoveredInteractable
  ) {
    obj.layers.set(1);
    interactables.set(obj, info);
  }

  function addWall(
    parent: THREE.Group,
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    baseY: number,
    height: number,
    thickness: number,
    floor: FloorLevel,
    mat: THREE.Material = mats.plaster,
    addCollider = true
  ) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.05) return;
    const angle = Math.atan2(dx, dz);
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(thickness, height, len),
      mat
    );
    mesh.position.set((x1 + x2) / 2, baseY + height / 2, (z1 + z2) / 2);
    mesh.rotation.y = angle;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);

    if (addCollider) {
      const halfT = thickness / 2 + 0.14;
      const minX = Math.min(x1, x2) - (Math.abs(dx) < 0.1 ? halfT : 0.05);
      const maxX = Math.max(x1, x2) + (Math.abs(dx) < 0.1 ? halfT : 0.05);
      const minZ = Math.min(z1, z2) - (Math.abs(dz) < 0.1 ? halfT : 0.05);
      const maxZ = Math.max(z1, z2) + (Math.abs(dz) < 0.1 ? halfT : 0.05);
      colliders.push({ minX, maxX, minZ, maxZ, floor });
    }
  }

  function addGlassWindowWall(
    parent: THREE.Group,
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    baseY: number,
    height: number,
    floor: FloorLevel,
    isSlidingDoor = false
  ) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);

    const frameGroup = new THREE.Group();
    frameGroup.position.set((x1 + x2) / 2, baseY, (z1 + z2) / 2);
    frameGroup.rotation.y = angle;

    const topBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.09, len),
      mats.darkMetal
    );
    topBar.position.y = height - 0.045;
    frameGroup.add(topBar);

    const botBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.07, len),
      mats.darkMetal
    );
    botBar.position.y = 0.035;
    frameGroup.add(botBar);

    const count = Math.max(2, Math.round(len / 1.6));
    for (let i = 0; i <= count; i++) {
      const mz = -len / 2 + (i / count) * len;
      const post = new THREE.Mesh(
        new THREE.BoxGeometry(0.09, height, 0.07),
        mats.darkMetal
      );
      post.position.set(0, height / 2, mz);
      post.castShadow = true;
      frameGroup.add(post);
    }

    const pane = new THREE.Mesh(
      new THREE.PlaneGeometry(len - 0.08, height - 0.14),
      mats.glass
    );
    pane.rotation.y = Math.PI / 2;
    pane.position.y = height / 2;
    pane.renderOrder = 4;
    frameGroup.add(pane);

    parent.add(frameGroup);

    if (!isSlidingDoor) {
      const halfT = 0.18;
      colliders.push({
        minX: Math.min(x1, x2) - (Math.abs(dx) < 0.1 ? halfT : 0.05),
        maxX: Math.max(x1, x2) + (Math.abs(dx) < 0.1 ? halfT : 0.05),
        minZ: Math.min(z1, z2) - (Math.abs(dz) < 0.1 ? halfT : 0.05),
        maxZ: Math.max(z1, z2) + (Math.abs(dz) < 0.1 ? halfT : 0.05),
        floor,
      });
    }
  }

  function addFloorOverlay(
    parent: THREE.Group,
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    baseY: number,
    mat: THREE.Material
  ) {
    const w = x2 - x1;
    const d = z2 - z1;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.016, d), mat);
    mesh.position.set((x1 + x2) / 2, baseY + 0.009, (z1 + z2) / 2);
    mesh.receiveShadow = true;
    parent.add(mesh);
  }

  function addSmartDoor(
    parent: THREE.Group,
    id: string,
    roomId: RoomId,
    label: string,
    x: number,
    z: number,
    baseY: number,
    rotY: number,
    width: number,
    floor: FloorLevel,
    isLuxuryEntrance = false
  ) {
    const frame = new THREE.Group();
    frame.position.set(x, baseY, z);
    frame.rotation.y = rotY;
    parent.add(frame);

    const doorH = isLuxuryEntrance ? 2.85 : 2.45;
    const jambThick = isLuxuryEntrance ? 0.28 : 0.18;
    const jambW = isLuxuryEntrance ? 0.12 : 0.08;
    const jambL = new THREE.Mesh(
      new THREE.BoxGeometry(jambThick, doorH + 0.08, jambW),
      mats.darkMetal
    );
    jambL.position.set(0, (doorH + 0.08) / 2, -width / 2 - jambW / 2);
    frame.add(jambL);

    const jambR = jambL.clone();
    jambR.position.z = width / 2 + jambW / 2;
    frame.add(jambR);

    const header = new THREE.Mesh(
      new THREE.BoxGeometry(jambThick, isLuxuryEntrance ? 0.14 : 0.1, width + jambW * 2),
      mats.darkMetal
    );
    header.position.set(0, doorH + 0.06, 0);
    frame.add(header);

    const transomH = WALL_HEIGHT - (doorH + (isLuxuryEntrance ? 0.13 : 0.1));
    if (transomH > 0.05) {
      const transom = new THREE.Mesh(
        new THREE.BoxGeometry(isLuxuryEntrance ? 0.24 : 0.18, transomH, width + jambW * 2),
        mats.plaster
      );
      transom.position.set(0, doorH + (isLuxuryEntrance ? 0.13 : 0.1) + transomH / 2, 0);
      frame.add(transom);
    }

    const lockLedMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x10b981,
        emissiveIntensity: 1.4,
      })
    );

    const pivot = new THREE.Group();
    pivot.position.set(0, 0, -width / 2);
    frame.add(pivot);

    let pivotRight: THREE.Group | undefined;

    if (isLuxuryEntrance) {
      const leafW = width / 2 - 0.015;
      const buildLuxuryLeaf = (leafPivot: THREE.Group, dirSign: 1 | -1) => {
        const centerZ = dirSign * (leafW / 2);
        const borderV = new THREE.BoxGeometry(0.08, doorH, 0.08);
        const stileOuter = new THREE.Mesh(borderV, mats.darkMetal);
        stileOuter.position.set(0, doorH / 2, dirSign * 0.04);
        stileOuter.castShadow = true;
        leafPivot.add(stileOuter);

        const stileInner = new THREE.Mesh(borderV, mats.darkMetal);
        stileInner.position.set(0, doorH / 2, dirSign * (leafW - 0.04));
        stileInner.castShadow = true;
        leafPivot.add(stileInner);

        const railTop = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, leafW), mats.darkMetal);
        railTop.position.set(0, doorH - 0.05, centerZ);
        leafPivot.add(railTop);

        const railBot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, leafW), mats.darkMetal);
        railBot.position.set(0, 0.06, centerZ);
        leafPivot.add(railBot);

        const woodW = leafW - 0.34;
        const woodCore = new THREE.Mesh(
          new THREE.BoxGeometry(0.068, doorH - 0.22, woodW),
          mats.walnutSlats
        );
        woodCore.position.set(0, doorH / 2, dirSign * (0.08 + woodW / 2));
        woodCore.castShadow = true;
        leafPivot.add(woodCore);

        const brassTrim = new THREE.Mesh(
          new THREE.BoxGeometry(0.076, doorH - 0.2, 0.025),
          mats.brass
        );
        brassTrim.position.set(0, doorH / 2, dirSign * (0.08 + woodW + 0.015));
        leafPivot.add(brassTrim);

        const glassStrip = new THREE.Mesh(
          new THREE.BoxGeometry(0.028, doorH - 0.22, 0.15),
          mats.glass
        );
        glassStrip.position.set(0, doorH / 2, dirSign * (leafW - 0.155));
        leafPivot.add(glassStrip);

        [-0.085, 0.085].forEach((hx) => {
          const pullBar = new THREE.Mesh(
            new THREE.CylinderGeometry(0.017, 0.017, 1.48, 12),
            mats.brass
          );
          pullBar.position.set(hx, 1.32, dirSign * (leafW - 0.24));
          leafPivot.add(pullBar);

          [0.72, 1.92].forEach((sy) => {
            const standoff = new THREE.Mesh(
              new THREE.CylinderGeometry(0.012, 0.012, 0.065, 8),
              mats.brass
            );
            standoff.rotation.z = Math.PI / 2;
            standoff.position.set(hx * 0.52, sy, dirSign * (leafW - 0.24));
            leafPivot.add(standoff);
          });
        });

        const leafHit = new THREE.Mesh(
          new THREE.BoxGeometry(0.36, doorH, leafW),
          new THREE.MeshBasicMaterial({ visible: false })
        );
        leafHit.position.set(0, doorH / 2, centerZ);
        leafPivot.add(leafHit);
        registerInteractable(leafHit, {
          id: dirSign === 1 ? id : `${id}-r`,
          type: 'door',
          roomId,
          label,
          sublabel: 'Click or press E to open / close Villa Entrance',
        });
      };

      buildLuxuryLeaf(pivot, 1);

      pivotRight = new THREE.Group();
      pivotRight.position.set(0, 0, width / 2);
      frame.add(pivotRight);
      buildLuxuryLeaf(pivotRight, -1);

      const portalGlowMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xffdfab,
          emissive: 0xffb85c,
          emissiveIntensity: 1.5,
        })
      );
      [-width / 2 - 0.01, width / 2 + 0.01].forEach((lz) => {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.025, doorH, 0.02), portalGlowMat);
        strip.position.set(-0.125, doorH / 2, lz);
        frame.add(strip);
      });
      const sill = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.025, width + 0.24),
        mats.brass
      );
      sill.position.set(0, 0.012, 0);
      frame.add(sill);

      // Cantilevered Slatted Walnut & Dark Bronze Entrance Canopy
      const canopy = new THREE.Mesh(
        new THREE.BoxGeometry(1.6, 0.14, 3.6),
        mats.darkMetal
      );
      canopy.position.set(-0.82, 3.22, 0);
      canopy.castShadow = true;
      frame.add(canopy);
      const canopyWood = new THREE.Mesh(
        new THREE.BoxGeometry(1.44, 0.03, 3.38),
        mats.walnutSlats
      );
      canopyWood.position.set(-0.82, 3.14, 0);
      frame.add(canopyWood);
      const canopyLed = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.02, 3.15),
        portalGlowMat
      );
      canopyLed.position.set(-0.34, 3.12, 0);
      frame.add(canopyLed);

      const led = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.05, 0.03), lockLedMat);
      led.position.set(0, 1.38, leafW - 0.03);
      pivot.add(led);
    } else {
      const leaf = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, doorH, width),
        mats.walnut
      );
      leaf.position.set(0, doorH / 2, width / 2);
      leaf.castShadow = true;
      pivot.add(leaf);

      const handle = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 0.22, 0.04),
        mats.brass
      );
      handle.position.set(0, 1.05, width - 0.14);
      pivot.add(handle);

      const keypad = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.14, 0.05),
        mats.darkMetal
      );
      keypad.position.set(0.04, 1.25, width - 0.12);
      pivot.add(keypad);
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.025, 0.03), lockLedMat);
      led.position.set(0.04, 1.3, width - 0.12);
      pivot.add(led);

      const hitbox = new THREE.Mesh(
        new THREE.BoxGeometry(0.35, doorH, width),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitbox.position.set(0, doorH / 2, width / 2);
      pivot.add(hitbox);

      registerInteractable(hitbox, {
        id,
        type: 'door',
        roomId,
        label,
        sublabel: 'Click or press E to open / close door',
      });
    }

    const cos = Math.abs(Math.cos(rotY));
    const sin = Math.abs(Math.sin(rotY));
    const halfX = 0.18 * cos + (width / 2) * sin + 0.08;
    const halfZ = 0.18 * sin + (width / 2) * cos + 0.08;
    const collider: ColliderBox = {
      minX: x - halfX,
      maxX: x + halfX,
      minZ: z - halfZ,
      maxZ: z + halfZ,
      floor,
      doorId: id,
    };
    colliders.push(collider);

    doors.push({
      id,
      roomId,
      pivot,
      pivotRight,
      targetAngle: 0,
      currentAngle: 0,
      closedAngle: 0,
      openAngle: Math.PI * 0.48,
      lockLedMat,
      collider,
    });
  }

  // Fixed 6-PointLight Dynamic Pool
  const lightPool: THREE.PointLight[] = [];
  for (let i = 0; i < 6; i++) {
    const pt = new THREE.PointLight(0xffdfb8, 0, 13, 1.25);
    pt.castShadow = false;
    scene.add(pt);
    lightPool.push(pt);
  }

  // Initialize Room Rigs
  const roomRigs = {} as Record<RoomId, RoomRig>;
  const downlightGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.03, 12);
  ROOM_BOUNDS.forEach((rb) => {
    const cx = (rb.minX + rb.maxX) / 2;
    const cz = (rb.minZ + rb.maxZ) / 2;
    const baseY = rb.floor === 0 ? 0 : FLOOR_HEIGHT;
    const parent = rb.floor === 0 ? groundGroup : firstFloorGroup;

    const coveMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffecd2,
        emissive: 0xffcf87,
        emissiveIntensity: 0,
        roughness: 0.3,
      })
    );
    const downlightMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfff8eb,
        emissive: 0xffdfa8,
        emissiveIntensity: 0,
        roughness: 0.2,
      })
    );
    const w = Math.max(2.0, rb.maxX - rb.minX - 0.8);
    const d = Math.max(2.0, rb.maxZ - rb.minZ - 0.8);
    const coveY = baseY + WALL_HEIGHT - 0.06;

    const barN = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, 0.06), coveMat);
    barN.position.set(cx, coveY, cz - d / 2);
    const barS = barN.clone();
    barS.position.z = cz + d / 2;
    const barW = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, d), coveMat);
    barW.position.set(cx - w / 2, coveY, cz);
    const barE = barW.clone();
    barE.position.x = cx + w / 2;
    parent.add(barN, barS, barW, barE);

    [
      [cx - w * 0.28, cz - d * 0.28],
      [cx + w * 0.28, cz - d * 0.28],
      [cx - w * 0.28, cz + d * 0.28],
      [cx + w * 0.28, cz + d * 0.28],
    ].forEach(([sx, sz]) => {
      const spot = new THREE.Mesh(downlightGeo, downlightMat);
      spot.position.set(sx, coveY + 0.02, sz);
      parent.add(spot);
    });

    roomRigs[rb.id] = {
      id: rb.id,
      lightPos: new THREE.Vector3(cx, baseY + 3.05, cz),
      lightIntensity: 0,
      lightColor: new THREE.Color(0xffdfb8),
      coveMat,
      downlightMat,
      curtains: [],
      tvs: [],
      alexas: [],
      hvacs: [],
      hvacDials: [],
      sensors: [],
      panels: [],
    };
  });

  function addWallKnxCluster(
    parent: THREE.Group,
    roomId: RoomId,
    label: string,
    x: number,
    y: number,
    z: number,
    rotY: number,
    withHvacDial: boolean
  ) {
    const cluster = new THREE.Group();
    cluster.position.set(x, y, z);
    cluster.rotation.y = rotY;
    parent.add(cluster);

    const panel = createKnxTouchPanel(mats, label, false);
    cluster.add(panel.group);
    registerInteractable(panel.hitbox, {
      id: `panel-${roomId}`,
      type: 'knx_panel',
      roomId,
      label: `${label} KNX Screen (شاشة)`,
      sublabel: 'Click to control Lights, Shutters, Views & AC',
    });
    roomRigs[roomId].panels.push(panel);

    if (withHvacDial) {
      const dial = createRotaryHvacDial(mats);
      dial.group.position.set(0.28, 0, 0);
      cluster.add(dial.group);
      registerInteractable(dial.hitbox, {
        id: `hvac-dial-${roomId}`,
        type: 'hvac_dial',
        roomId,
        label: `${label} AC Rotary Dial`,
        sublabel: 'Click to adjust AC Temperature (18–27°C)',
      });
      roomRigs[roomId].hvacDials.push(dial);
    }
  }

  function addFaceDetectionReader(
    parent: THREE.Group,
    id: string,
    roomId: RoomId,
    doorLabel: string,
    x: number,
    y: number,
    z: number,
    rotY: number,
    floor: FloorLevel
  ) {
    const reader: FaceDetectionAssembly = createFaceDetectionTerminal(mats, doorLabel);
    reader.group.position.set(x, y, z);
    reader.group.rotation.y = rotY;
    parent.add(reader.group);

    registerInteractable(reader.hitbox, {
      id,
      type: 'face_id',
      roomId,
      label: `Face Detection · ${doorLabel}`,
      sublabel: 'Click or press E for Face ID biometric unlock',
    });

    faceReaders.push({
      id,
      roomId,
      floor,
      worldPos: new THREE.Vector3(x, y, z),
      ledMat: reader.ledMat,
    });
  }

  // =========================================================================
  // 1. EXTERIOR ARCHITECTURE, NORTH SWIMMING POOL & OUTDOOR CINEMA IN FRONT OF POOL
  // =========================================================================
  const lawnMat = trackMat(
    new THREE.MeshStandardMaterial({ map: tex.grass, roughness: 0.92, metalness: 0 })
  );
  const groundLawn = new THREE.Mesh(new THREE.PlaneGeometry(95, 95), lawnMat);
  groundLawn.rotation.x = -Math.PI / 2;
  groundLawn.position.y = -0.07;
  groundLawn.receiveShadow = true;
  exteriorGroup.add(groundLawn);

  // Unified North Travertine Pool & Poolside Cinema Deck (x=-10.8..9.2, z=-22.2..-8.5)
  const northTerrace = new THREE.Mesh(
    new THREE.BoxGeometry(20.0, 0.14, 13.7),
    mats.travertine
  );
  northTerrace.position.set(-0.8, -0.02, -15.35);
  northTerrace.receiveShadow = true;
  exteriorGroup.add(northTerrace);

  // --- SWIMMING POOL (Centered directly outside Living 02 & Dining: x=-7.0..5.0, z=-15.2..-11.0) ---
  const poolTileMat = trackMat(
    new THREE.MeshStandardMaterial({ map: tex.poolTile, roughness: 0.25, metalness: 0.05 })
  );
  const poolBasin = new THREE.Mesh(new THREE.BoxGeometry(12.0, 0.72, 4.2), poolTileMat);
  poolBasin.position.set(-1.0, -0.24, -13.1);
  exteriorGroup.add(poolBasin);

  // Coping Stone Border Rim around Pool
  const copingN = new THREE.Mesh(new THREE.BoxGeometry(12.72, 0.08, 0.36), mats.travertine);
  copingN.position.set(-1.0, 0.07, -15.38);
  const copingS = copingN.clone();
  copingS.position.z = -10.82;
  const copingW = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 4.92), mats.travertine);
  copingW.position.set(-7.18, 0.07, -13.1);
  const copingE = copingW.clone();
  copingE.position.x = 5.18;
  exteriorGroup.add(copingN, copingS, copingW, copingE);

  // Submerged West Sun Shelf (Baja Shelf) & Steps
  const sunShelf = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.36, 4.0), poolTileMat);
  sunShelf.position.set(-5.85, -0.1, -13.1);
  exteriorGroup.add(sunShelf);
  for (let ps = 0; ps < 3; ps++) {
    const pStep = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.14, 1.4), poolTileMat);
    pStep.position.set(-4.6 + ps * 0.34, -0.02 - ps * 0.1, -11.75);
    exteriorGroup.add(pStep);
  }

  // Shimmering Pool Water Surface & Underwater LED Strips
  const poolWater = new THREE.Mesh(new THREE.BoxGeometry(11.75, 0.06, 3.95), mats.water);
  poolWater.position.set(-1.0, 0.04, -13.1);
  exteriorGroup.add(poolWater);

  const poolGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.45,
    })
  );
  const poolLedN = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.03, 0.04), poolGlowMat);
  poolLedN.position.set(-1.0, -0.04, -15.12);
  const poolLedS = poolLedN.clone();
  poolLedS.position.z = -11.08;
  exteriorGroup.add(poolLedN, poolLedS);

  // Poolside Architectural Loungers (2 on West deck, 2 on East deck — keeping Pool-to-Cinema sightline clear)
  [
    [-8.6, -12.1, Math.PI / 2],
    [-8.6, -14.1, Math.PI / 2],
    [6.8, -12.1, -Math.PI / 2],
    [6.8, -14.1, -Math.PI / 2],
  ].forEach(([lx, lz, ry]) => {
    const lounger = createPoolLounger(mats);
    lounger.position.set(lx, 0.05, lz);
    lounger.rotation.y = ry;
    exteriorGroup.add(lounger);
  });

  // Entrance Stone Steps (01, 02, 03) & Driveway aligned to Main Entrance at x=-0.6
  const driveway = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.06, 9.5), mats.travertine);
  driveway.position.set(-0.6, -0.03, 11.4);
  driveway.receiveShadow = true;
  exteriorGroup.add(driveway);

  for (let s = 0; s < 3; s++) {
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(4.2 + s * 0.45, 0.08, 0.5),
      mats.travertine
    );
    step.position.set(-0.6, -0.01 + (2 - s) * 0.02, 6.4 + s * 0.48);
    step.receiveShadow = true;
    exteriorGroup.add(step);
  }

  // --- OUTDOOR CINEMA PERGOLA & SCREEN DIRECTLY IN FRONT OF THE POOL (x=-5.4..3.4, z=-21.4..-16.6) ---
  const pergolaGroup = new THREE.Group();
  pergolaGroup.position.set(-1.0, 0, -19.0);
  [
    [-4.3, -2.3],
    [4.3, -2.3],
    [-4.3, 2.3],
    [4.3, 2.3],
  ].forEach(([px, pz]) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.55, 0.18), mats.darkMetal);
    col.position.set(px, 1.775, pz);
    col.castShadow = true;
    pergolaGroup.add(col);
  });
  for (let b = -4.2; b <= 4.2; b += 0.7) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.11, 5.0), mats.walnut);
    beam.position.set(b, 3.55, 0);
    beam.castShadow = true;
    pergolaGroup.add(beam);
  }

  // North Cinema Feature Wall facing SOUTH (+Z) directly across the Swimming Pool & Villa
  const cinemaWall = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.3, 0.36), mats.travertine);
  cinemaWall.position.set(0, 1.65, -2.35);
  cinemaWall.castShadow = true;
  pergolaGroup.add(cinemaWall);
  colliders.push({ minX: -4.7, maxX: 2.7, minZ: -21.6, maxZ: -21.1, floor: 0 });

  const outdoorCinemaTv = createSmartTvUnit(mats, tvAnimator.texture, 4.2, 2.2, false);
  outdoorCinemaTv.group.rotation.y = 0; // Face South (+Z) straight across the pool
  outdoorCinemaTv.group.position.set(0, 0.55, -2.14);
  pergolaGroup.add(outdoorCinemaTv.group);
  registerInteractable(outdoorCinemaTv.hitbox, {
    id: 'tv-outdoor_cinema',
    type: 'tv',
    roomId: 'outdoor_cinema',
    label: 'Poolside Outdoor Cinema Screen',
    sublabel: 'Click to toggle Outdoor Cinema & Hetafe',
  });
  roomRigs.outdoor_cinema.tvs.push(outdoorCinemaTv);

  // Flanking Outdoor Lounge Sofas & Center Fire Pit (leaving center sightline from Pool to Screen open)
  const outdoorSofaW = createLShapedSofa(mats, mats.boucleWarmGray, 2.8, 1.7);
  outdoorSofaW.rotation.y = Math.PI * 0.35;
  outdoorSofaW.position.set(-2.65, 0, 0.35);
  pergolaGroup.add(outdoorSofaW);

  const outdoorSofaE = createCurvedSofa(mats, 1.9, mats.boucleWarmGray);
  outdoorSofaE.rotation.y = -Math.PI * 0.35;
  outdoorSofaE.position.set(2.65, 0, 0.35);
  pergolaGroup.add(outdoorSofaE);

  const fireTable = createCoffeeTable(mats, true, mats.neroMarquina);
  fireTable.position.set(0, 0, 0.25);
  const firePitBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.05, 20), mats.fireMat);
  firePitBowl.position.set(0, 0.4, 0.25);
  pergolaGroup.add(fireTable, firePitBowl);
  exteriorGroup.add(pergolaGroup);

  // Outdoor "Hetafe" Architectural Bollard & Poolside Cinema Uplights
  const outdoorHetafeLightPos = new THREE.Vector3(-1.0, 2.6, -16.2);
  const outdoorHetafeIntensity = 0;
  const outdoorHetafeMats: THREE.MeshStandardMaterial[] = [];
  const bollardCoords: Array<[number, number]> = [
    [-8.4, -10.8],
    [-3.8, -10.8],
    [1.8, -10.8],
    [6.2, -10.8],
    [-5.6, -16.4],
    [3.6, -16.4],
    [-5.6, -21.4],
    [3.6, -21.4],
    [-2.2, 7.8],
    [1.0, 7.8],
  ];
  bollardCoords.forEach(([bx, bz]) => {
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.055, 0.65, 10),
      mats.darkMetal
    );
    post.position.set(bx, 0.325, bz);
    exteriorGroup.add(post);

    const lampMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffd28a,
        emissive: 0xffb347,
        emissiveIntensity: 1.8,
      })
    );
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.12, 10), lampMat);
    cap.position.set(bx, 0.62, bz);
    exteriorGroup.add(cap);
    outdoorHetafeMats.push(lampMat);
  });

  // North Terrace Porch (+0.45) protruding outside Living 02 (x=-2.8..1.4, z=-10.6..-8.5)
  const northPorch = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.22, 2.1), mats.travertine);
  northPorch.position.set(-0.7, 0.06, -9.55);
  northPorch.receiveShadow = true;
  exteriorGroup.add(northPorch);
  [-2.8, 1.4].forEach((px) => {
    const pCol = new THREE.Mesh(new THREE.BoxGeometry(0.32, WALL_HEIGHT, 0.32), mats.travertine);
    pCol.position.set(px, WALL_HEIGHT / 2, -10.4);
    pCol.castShadow = true;
    exteriorGroup.add(pCol);
  });

  // HSD Architectural Exterior Privacy Louvers & Travertine Cladding Blades
  const facadeGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffdfab,
      emissive: 0xffb85c,
      emissiveIntensity: 1.25,
    })
  );
  // Horizontal bronze louver screen framing Rebecca South-West & Rossella West architectural massing
  for (let ly = FLOOR_HEIGHT + 0.5; ly < FLOOR_HEIGHT + WALL_HEIGHT - 0.3; ly += 0.22) {
    const barS = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.04, 0.1), mats.darkMetal);
    barS.position.set(-7.6, ly, 5.55);
    exteriorGroup.add(barS);
  }
  // Vertical travertine architectural fins on North & South facades
  [
    [-10.62, -8.5],
    [-4.2, -8.55],
    [4.2, -8.55],
    [8.92, -6.8],
    [-10.62, 5.4],
    [8.92, 5.8],
  ].forEach(([fx, fz]) => {
    const fin = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, FLOOR_HEIGHT + WALL_HEIGHT + 0.3, 0.42),
      mats.travertine
    );
    fin.position.set(fx, (FLOOR_HEIGHT + WALL_HEIGHT) / 2, fz);
    fin.castShadow = true;
    exteriorGroup.add(fin);
  });

  // Instanced Mediterranean Cypress / Olive Perimeter Trees (kept clear of North Pool & Poolside Cinema)
  const treePositions: Array<[number, number, number]> = [
    [-15, -16, 1.1],
    [-15, -9, 0.95],
    [-15, -2, 1.15],
    [-15, 5, 1.0],
    [-13.5, -23.2, 1.2],
    [-6.0, -24.2, 1.05],
    [4.0, -24.2, 1.1],
    [11.5, -21.5, 1.2],
    [14.8, -14, 1.15],
    [14.8, -5, 1.0],
    [14.8, 3, 1.1],
    [14.5, 10, 0.95],
    [-13, 11, 1.1],
    [-7, 13, 1.05],
    [8, 13, 1.15],
  ];
  const trunkGeo = new THREE.CylinderGeometry(0.14, 0.22, 2.2, 8);
  const crownGeo = new THREE.ConeGeometry(1.15, 4.4, 10);
  const trunks = new THREE.InstancedMesh(trunkGeo, mats.walnut, treePositions.length);
  const crowns = new THREE.InstancedMesh(crownGeo, mats.foliage, treePositions.length);
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  treePositions.forEach(([tx, tz, sc], i) => {
    dummy.position.set(tx, 1.1 * sc, tz);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx, 3.6 * sc, tz);
    dummy.updateMatrix();
    crowns.setMatrixAt(i, dummy.matrix);
    tint.setHSL(0.28 + (i % 3) * 0.02, 0.35, 0.26 + (i % 4) * 0.03);
    crowns.setColorAt(i, tint);
  });
  trunks.computeBoundingSphere();
  crowns.computeBoundingSphere();
  trunks.castShadow = true;
  crowns.castShadow = true;
  exteriorGroup.add(trunks, crowns);

  // =========================================================================
  // 2. GROUND FLOOR SLAB, WALLS & LUXURY HSD INTERIORS
  // =========================================================================
  const gfMainSlab = new THREE.Mesh(new THREE.BoxGeometry(19.6, 0.22, 14.9), mats.marble);
  gfMainSlab.position.set(-0.8, -0.11, -1.05);
  gfMainSlab.receiveShadow = true;
  groundGroup.add(gfMainSlab);

  const gfStaffSlab = new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.22, 5.2), mats.marble);
  gfStaffSlab.position.set(4.9, -0.11, 6.0);
  gfStaffSlab.receiveShadow = true;
  groundGroup.add(gfStaffSlab);

  // Custom Floor Overlays on Ground Floor (Guest Bath Rosso/Calacatta Checkerboard + Guest Bed Chevron Oak)
  addFloorOverlay(groundGroup, -4.1, 2.5, -2.1, 5.75, 0, mats.checkerRosso);
  addFloorOverlay(groundGroup, -5.9, 2.5, -4.3, 5.95, 0, mats.checkerRosso);
  addFloorOverlay(groundGroup, -10.35, 0.35, -6.1, 6.05, 0, mats.chevronOak);

  // Ground Floor North Facade (Glass Curtain Walls + Sliding Doors to Pool & N-E Outdoor Cinema)
  addWall(groundGroup, -10.5, -8.5, -8.8, -8.5, 0, WALL_HEIGHT, 0.25, 0);
  addGlassWindowWall(groundGroup, -8.8, -8.5, -4.4, -8.5, 0, WALL_HEIGHT, 0, false);
  addGlassWindowWall(groundGroup, -4.0, -8.5, 2.8, -8.5, 0, WALL_HEIGHT, 0, true);
  addGlassWindowWall(groundGroup, 3.2, -8.5, 8.8, -8.5, 0, WALL_HEIGHT, 0, true);

  [-10.5, -4.2, 3.0, 8.8].forEach((px) => {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.35, WALL_HEIGHT, 0.35), mats.travertine);
    pier.position.set(px, WALL_HEIGHT / 2, -8.5);
    pier.castShadow = true;
    groundGroup.add(pier);
  });

  // Ground Floor West & East Perimeter Walls (Dining East wall features tall HSD black-mullioned glazing)
  addWall(groundGroup, -10.5, -8.5, -10.5, 6.2, 0, WALL_HEIGHT, 0.25, 0);
  addWall(groundGroup, 8.8, -8.5, 8.8, -7.8, 0, WALL_HEIGHT, 0.25, 0);
  addGlassWindowWall(groundGroup, 8.8, -7.8, 8.8, -3.4, 0, WALL_HEIGHT, 0, false);
  addWall(groundGroup, 8.8, -3.4, 8.8, 8.5, 0, WALL_HEIGHT, 0.25, 0);

  // South Perimeter Walls + Chic Double-Leaf Main Entrance
  addWall(groundGroup, -10.5, 6.2, -8.8, 6.2, 0, WALL_HEIGHT, 0.25, 0);
  addGlassWindowWall(groundGroup, -8.8, 6.2, -5.8, 6.2, 0, WALL_HEIGHT, 0, false);
  addWall(groundGroup, -5.8, 6.2, -4.2, 6.2, 0, WALL_HEIGHT, 0.25, 0);
  addWall(groundGroup, -4.2, 5.8, -1.5, 5.8, 0, WALL_HEIGHT, 0.25, 0);
  addSmartDoor(
    groundGroup,
    'door-foyer',
    'foyer',
    'Main Villa Entrance Door',
    -0.6,
    5.8,
    0,
    Math.PI / 2,
    1.8,
    0,
    true
  );
  addFaceDetectionReader(groundGroup, 'face-foyer-ext', 'foyer', 'MAIN ENTRANCE', 0.58, 1.46, 5.927, 0, 0);
  addFaceDetectionReader(groundGroup, 'face-foyer-int', 'foyer', 'MAIN ENTRANCE', -1.72, 1.46, 5.673, Math.PI, 0);
  addWall(groundGroup, 0.3, 5.8, 1.0, 5.8, 0, WALL_HEIGHT, 0.25, 0);
  addWall(groundGroup, 1.0, 5.8, 1.0, 8.5, 0, WALL_HEIGHT, 0.22, 0);
  addWall(groundGroup, 1.0, 8.5, 8.8, 8.5, 0, WALL_HEIGHT, 0.25, 0);

  // Ground Floor Interior Partitions (Exact CAD & Open Foyer Sightline)
  const divider = new THREE.Mesh(new THREE.BoxGeometry(0.14, WALL_HEIGHT, 2.2), mats.walnutSlats);
  divider.position.set(-4.2, WALL_HEIGHT / 2, -3.5);
  divider.castShadow = true;
  groundGroup.add(divider);
  colliders.push({ minX: -4.4, maxX: -4.0, minZ: -4.6, maxZ: -2.4, floor: 0 });

  // Architectural fluted travertine pier at x=-2.35, z=-2.1 leaving open sightline from Entrance into Living 02!
  addWall(groundGroup, -2.55, -2.1, -2.15, -2.1, 0, WALL_HEIGHT, 0.28, 0, mats.travertine);
  addWall(groundGroup, 1.1, -2.1, 6.45, -2.1, 0, WALL_HEIGHT, 0.22, 0);
  addSmartDoor(groundGroup, 'door-kitchen', 'kitchen', 'Kitchen Door', 6.95, -2.1, 0, Math.PI / 2, 1.0, 0);
  addFaceDetectionReader(groundGroup, 'face-kitchen', 'kitchen', 'SHOW KITCHEN', 6.18, 1.46, -2.212, Math.PI, 0);
  addWall(groundGroup, 7.45, -2.1, 8.8, -2.1, 0, WALL_HEIGHT, 0.22, 0);

  addWall(groundGroup, 1.0, 1.45, 1.0, 5.8, 0, WALL_HEIGHT, 0.22, 0);
  addWall(groundGroup, 1.0, 1.45, 4.75, 1.45, 0, WALL_HEIGHT, 0.2, 0);
  addWall(groundGroup, 4.75, -2.1, 4.75, 1.45, 0, WALL_HEIGHT, 0.22, 0);

  // Living 01 South Corridor & Guest Bedroom / Baths (sealed cleanly to Elevator West wall x=-4.15)
  addWall(groundGroup, -10.5, 0.2, -4.15, 0.2, 0, WALL_HEIGHT, 0.2, 0);
  addWall(groundGroup, -6.0, 2.2, -6.0, 6.2, 0, WALL_HEIGHT, 0.2, 0);
  addSmartDoor(groundGroup, 'door-guest_bed', 'guest_bed', 'Guest Bedroom Door', -6.0, 1.7, 0, 0, 1.0, 0);
  addFaceDetectionReader(groundGroup, 'face-guest_bed', 'guest_bed', 'GUEST SUITE', -5.898, 1.46, 1.02, Math.PI / 2, 0);

  addWall(groundGroup, -4.2, 2.4, -4.2, 6.2, 0, WALL_HEIGHT, 0.18, 0);
  addWall(groundGroup, -6.0, 2.4, -5.7, 2.4, 0, WALL_HEIGHT, 0.18, 0);
  addWall(groundGroup, -4.8, 2.4, -3.9, 2.4, 0, WALL_HEIGHT, 0.18, 0);
  addSmartDoor(groundGroup, 'door-guest_bath', 'guest_bath', 'Guest Powder Bath Door', -3.4, 2.4, 0, Math.PI / 2, 1.0, 0);
  addFaceDetectionReader(groundGroup, 'face-guest_bath', 'guest_bath', 'GUEST BATH', -2.68, 1.46, 2.308, Math.PI, 0);
  addWall(groundGroup, -2.9, 2.4, -2.0, 2.4, 0, WALL_HEIGHT, 0.18, 0);
  addWall(groundGroup, -2.0, 2.4, -2.0, 5.8, 0, WALL_HEIGHT, 0.2, 0);

  // Service / Elec / Pantry / Staff Wing
  addWall(groundGroup, 1.0, 3.6, 6.4, 3.6, 0, WALL_HEIGHT, 0.2, 0);
  addWall(groundGroup, 7.4, 3.6, 8.8, 3.6, 0, WALL_HEIGHT, 0.2, 0);
  addWall(groundGroup, 3.2, 3.6, 3.2, 5.6, 0, WALL_HEIGHT, 0.18, 0);
  addWall(groundGroup, 5.8, 3.6, 5.8, 5.6, 0, WALL_HEIGHT, 0.18, 0);
  addWall(groundGroup, 1.0, 5.6, 5.8, 5.6, 0, WALL_HEIGHT, 0.18, 0);
  addWall(groundGroup, 5.5, 5.6, 5.5, 8.5, 0, WALL_HEIGHT, 0.18, 0);

  // ================= GROUND FLOOR DECOR & KNX HARDWARE (HSD 78-PAGE SPEC) =================

  // --- LIVING 01 (Smoked Oak Ceiling, Fluted Chrome Columns, Cognac Sofa + Leopard Pillows, Shag Rug, Chaise, Linear Fireplace) ---
  const liv1Ceiling = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.05, 8.4), mats.smokedOak);
  liv1Ceiling.position.set(-7.35, WALL_HEIGHT - 0.025, -4.15);
  groundGroup.add(liv1Ceiling);

  // Signature fluted wavy chrome columns between Living 01 & Living 02 and flanking West TV wall
  [
    [-4.2, -5.0],
    [-4.2, -2.2],
    [-10.18, -7.2],
    [-10.18, -3.5],
  ].forEach(([cx, cz]) => {
    const col = createFlutedChromeColumn(mats, WALL_HEIGHT);
    col.position.set(cx, 0, cz);
    groundGroup.add(col);
  });

  const rug1 = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.015, 4.4), mats.shagRug);
  rug1.position.set(-7.6, 0.01, -5.3);
  rug1.receiveShadow = true;
  groundGroup.add(rug1);

  const sofa1 = createLShapedSofa(mats, mats.cognacVelvet, 3.3, 2.1, true);
  sofa1.rotation.y = Math.PI / 2;
  sofa1.position.set(-6.4, 0, -5.5);
  groundGroup.add(sofa1);

  const table1 = createCoffeeTable(mats, false, mats.neroMarquina);
  table1.position.set(-8.0, 0, -5.4);
  groundGroup.add(table1);

  // Ribbed Tubular Cream Boucle Chaise Lounge in SW corner
  const chaise1 = createTubularChaiseLounge(mats);
  chaise1.position.set(-8.6, 0, -1.65);
  chaise1.rotation.y = 0.65;
  groundGroup.add(chaise1);

  // West Wall Smart TV + Linear Glowing Fireplace Console
  const tv1 = createSmartTvUnit(mats, tvAnimator.texture, 2.1, 1.18, false);
  tv1.group.rotation.y = Math.PI / 2;
  tv1.group.position.set(-10.32, 0.28, -5.4);
  groundGroup.add(tv1.group);
  registerInteractable(tv1.hitbox, {
    id: 'tv-living01',
    type: 'tv',
    roomId: 'living01',
    label: 'Living 01 OLED TV',
    sublabel: 'Click to toggle TV power / channel',
  });
  roomRigs.living01.tvs.push(tv1);

  const fireplace1 = createLinearFireplaceConsole(mats, 2.8, mats.travertine);
  fireplace1.rotation.y = Math.PI / 2;
  fireplace1.position.set(-10.34, 0, -5.4);
  groundGroup.add(fireplace1);

  const curtain1 = createMotorizedCurtains(mats, 5.4, 3.25);
  curtain1.group.position.set(-7.4, 0, -8.32);
  groundGroup.add(curtain1.group);
  registerInteractable(curtain1.hitbox, {
    id: 'curtain-living01',
    type: 'curtain',
    roomId: 'living01',
    label: 'Living 01 Motorized Curtains',
    sublabel: 'Click to open / close drapes',
  });
  roomRigs.living01.curtains.push(curtain1);

  const alexa1 = createAlexaSpeaker(mats);
  alexa1.group.position.set(-8.2, 0.4, -5.2);
  groundGroup.add(alexa1.group);
  registerInteractable(alexa1.hitbox, {
    id: 'alexa-living01',
    type: 'alexa',
    roomId: 'living01',
    label: 'Alexa · Living 01',
    sublabel: 'Click for voice scene command',
  });
  roomRigs.living01.alexas.push(alexa1);

  const plant1 = createPottedPlant(mats, 1.8);
  plant1.position.set(-9.7, 0, -7.8);
  groundGroup.add(plant1);

  // Guest Vestibule Wardrobe + SMEG Coffee Corner along z=0.62 corridor
  const smegCorridor = createSmegCoffeeCorner(mats);
  smegCorridor.position.set(-5.3, 0, 0.62);
  groundGroup.add(smegCorridor);

  const guestWardrobe = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.35, 0.6), mats.walnut);
  guestWardrobe.position.set(-8.5, 1.175, 0.65);
  guestWardrobe.castShadow = true;
  groundGroup.add(guestWardrobe);

  addWallKnxCluster(groundGroup, 'living01', 'LIVING 01', -4.272, 1.38, -3.5, -Math.PI / 2, true);
  const hvacLiv1 = createHvacDiffuser(mats, 1.6);
  hvacLiv1.group.rotation.y = -Math.PI / 2;
  hvacLiv1.group.position.set(-4.36, 3.05, -3.5);
  groundGroup.add(hvacLiv1.group);
  roomRigs.living01.hvacs.push(hvacLiv1);

  // --- LIVING 02 (Ribbon Wave Chandelier, Two Curved Boucle Sofas, Open Foyer Sightline) ---
  const rug2 = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.015, 4.4),
    trackMat(new THREE.MeshStandardMaterial({ map: tex.rugLiving, roughness: 0.9 }))
  );
  rug2.position.set(-0.6, 0.01, -5.4);
  rug2.receiveShadow = true;
  groundGroup.add(rug2);

  const sofa2a = createCurvedSofa(mats, 1.85, mats.boucleCream);
  sofa2a.rotation.y = -Math.PI / 2;
  sofa2a.position.set(-1.95, 0, -5.4);
  groundGroup.add(sofa2a);

  const sofa2b = createCurvedSofa(mats, 1.85, mats.boucleWarmGray);
  sofa2b.rotation.y = Math.PI / 2;
  sofa2b.position.set(0.85, 0, -5.4);
  groundGroup.add(sofa2b);

  const table2 = createCoffeeTable(mats, true, mats.travertine);
  table2.position.set(-0.55, 0, -5.4);
  groundGroup.add(table2);

  const accentChair2 = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.72, 0.76), mats.cognacVelvet);
  accentChair2.position.set(-1.6, 0.36, -7.2);
  accentChair2.castShadow = true;
  groundGroup.add(accentChair2);

  const ribbonChand = createRibbonWaveChandelier(mats);
  ribbonChand.group.position.set(-0.55, WALL_HEIGHT, -5.4);
  groundGroup.add(ribbonChand.group);
  roomRigs.living02.chandelierMat = ribbonChand.emissiveMat;

  const curtain2 = createMotorizedCurtains(mats, 5.8, 3.25);
  curtain2.group.position.set(-0.6, 0, -8.32);
  groundGroup.add(curtain2.group);
  registerInteractable(curtain2.hitbox, {
    id: 'curtain-living02',
    type: 'curtain',
    roomId: 'living02',
    label: 'Living 02 Terrace Drapes',
    sublabel: 'Click to open / close drapes',
  });
  roomRigs.living02.curtains.push(curtain2);

  addWallKnxCluster(groundGroup, 'living02', 'LIVING 02', 2.0, 1.38, -2.212, Math.PI, false);

  const alexa2 = createAlexaSpeaker(mats);
  alexa2.group.position.set(-0.55, 0.4, -5.3);
  groundGroup.add(alexa2.group);
  registerInteractable(alexa2.hitbox, {
    id: 'alexa-living02',
    type: 'alexa',
    roomId: 'living02',
    label: 'Alexa · Living 02',
    sublabel: 'Click for voice commands',
  });
  roomRigs.living02.alexas.push(alexa2);

  // --- FORMAL DINING (Wireframe Cube Chandelier, Last Supper Mural, Travertine Sideboard, Glass Patio to Outdoor Cinema) ---
  const diningSet = createDiningSet(mats);
  diningSet.rotation.y = Math.PI / 2;
  diningSet.position.set(5.9, 0, -5.4);
  groundGroup.add(diningSet);

  const diningConsole = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.85, 0.48), mats.walnut);
  diningConsole.position.set(5.0, 0.425, -2.42);
  diningConsole.castShadow = true;
  groundGroup.add(diningConsole);

  // Signature Formal Dining "Last Supper" Impasto Mural on South Dining Feature Wall
  const muralMat = trackMat(
    new THREE.MeshStandardMaterial({ map: tex.diningMural, roughness: 0.45 })
  );
  const diningMuralMesh = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.5, 0.05), muralMat);
  diningMuralMesh.position.set(4.8, 1.85, -2.24);
  groundGroup.add(diningMuralMesh);

  const cubeChand = createWireframeCubeChandelier(mats);
  cubeChand.group.position.set(5.9, WALL_HEIGHT, -5.4);
  groundGroup.add(cubeChand.group);
  roomRigs.dining.chandelierMat = cubeChand.emissiveMat;

  const curtainDining = createMotorizedCurtains(mats, 4.8, 3.25);
  curtainDining.group.position.set(5.9, 0, -8.32);
  groundGroup.add(curtainDining.group);
  registerInteractable(curtainDining.hitbox, {
    id: 'curtain-dining',
    type: 'curtain',
    roomId: 'dining',
    label: 'Dining Room Curtains',
    sublabel: 'Click to open / close drapes',
  });
  roomRigs.dining.curtains.push(curtainDining);

  const hvacDining = createHvacDiffuser(mats, 1.6);
  hvacDining.group.rotation.y = -Math.PI / 2;
  hvacDining.group.position.set(8.58, 3.1, -2.95);
  groundGroup.add(hvacDining.group);
  roomRigs.dining.hvacs.push(hvacDining);

  addWallKnxCluster(groundGroup, 'dining', 'DINING', 7.95, 1.38, -2.212, Math.PI, true);
  const alexaDining = createAlexaSpeaker(mats);
  alexaDining.group.position.set(5.9, 0.84, -5.4);
  groundGroup.add(alexaDining.group);
  registerInteractable(alexaDining.hitbox, {
    id: 'alexa-dining',
    type: 'alexa',
    roomId: 'dining',
    label: 'Alexa · Formal Dining',
    sublabel: 'Click for voice commands',
  });
  roomRigs.dining.alexas.push(alexaDining);

  // --- KITCHEN & BREAKFAST ---
  const island = createKitchenIsland(mats);
  island.position.set(6.95, 0, 0.65);
  groundGroup.add(island);

  const cabWall = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.9, 4.9), mats.walnut);
  cabWall.position.set(8.36, 0.45, 0.7);
  cabWall.castShadow = true;
  groundGroup.add(cabWall);
  const cabCounter = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.04, 4.95), mats.marble);
  cabCounter.position.set(8.35, 0.92, 0.7);
  groundGroup.add(cabCounter);

  const kitchenWestBank = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.55, 3.4), mats.walnutSlats);
  kitchenWestBank.position.set(5.075, 1.275, -0.25);
  kitchenWestBank.castShadow = true;
  groundGroup.add(kitchenWestBank);
  const ovenGlass = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.72, 0.75), mats.darkMetal);
  ovenGlass.position.set(5.36, 1.25, 0.55);
  groundGroup.add(ovenGlass);

  // Kitchen light rocker switch by Dining doorway (per e6bbbe7f.jpeg)
  const kitchenDoorSwitch = createKnxTouchPanel(mats, 'KITCHEN SW', true);
  kitchenDoorSwitch.group.position.set(6.15, 1.38, -1.98);
  groundGroup.add(kitchenDoorSwitch.group);
  registerInteractable(kitchenDoorSwitch.hitbox, {
    id: 'switch-kitchen',
    type: 'switch',
    roomId: 'kitchen',
    label: 'Kitchen Door Switch',
    sublabel: 'Click to toggle Kitchen lighting',
  });

  const breakfastTable = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.05, 0.92), mats.marble);
  breakfastTable.position.set(3.0, 0.75, 2.52);
  breakfastTable.castShadow = true;
  groundGroup.add(breakfastTable);
  const bLeg = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.72, 0.42), mats.walnut);
  bLeg.position.set(3.0, 0.36, 2.52);
  groundGroup.add(bLeg);
  [-0.68, 0.68].forEach((bz) => {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.42, 0.36), mats.velvetTaupe);
    bench.position.set(3.0, 0.21, 2.52 + bz);
    bench.castShadow = true;
    groundGroup.add(bench);
  });

  // Kitchen Water & Gas Leak Sensor
  const leakSensor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.09, 0.04, 14),
    mats.ceramicWhite
  );
  leakSensor.position.set(7.8, 0.02, 2.2);
  groundGroup.add(leakSensor);
  const leakSensorLed = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x10b981,
      emissiveIntensity: 1.5,
    })
  );
  const leakDot = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), leakSensorLed);
  leakDot.position.set(7.8, 0.045, 2.2);
  groundGroup.add(leakDot);
  const leakHitbox = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25, 0.25, 0.25, 10),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  leakHitbox.position.set(7.8, 0.12, 2.2);
  groundGroup.add(leakHitbox);
  registerInteractable(leakHitbox, {
    id: 'sensor-kitchen',
    type: 'sensor',
    roomId: 'kitchen',
    label: 'Kitchen Water & Gas Sensor',
    sublabel: 'Click to simulate / reset leak safety shutoff',
  });

  addWallKnxCluster(groundGroup, 'kitchen', 'KITCHEN', 5.352, 1.38, -1.05, Math.PI / 2, true);
  const hvacKitchen = createHvacDiffuser(mats, 1.4);
  hvacKitchen.group.rotation.y = -Math.PI / 2;
  hvacKitchen.group.position.set(8.58, 3.15, 0.5);
  groundGroup.add(hvacKitchen.group);
  roomRigs.kitchen.hvacs.push(hvacKitchen);

  const alexaBreakfast = createAlexaSpeaker(mats);
  alexaBreakfast.group.position.set(3.0, 0.78, 2.52);
  groundGroup.add(alexaBreakfast.group);
  registerInteractable(alexaBreakfast.hitbox, {
    id: 'alexa-breakfast',
    type: 'alexa',
    roomId: 'breakfast',
    label: 'Alexa · Breakfast & Kitchen',
    sublabel: 'Click for voice commands',
  });
  roomRigs.breakfast.alexas.push(alexaBreakfast);

  // --- GUEST BEDROOM & ENSUITE BATH (Wave-Drape Headboard, 4-Segment Bench, Pedestal Sink, Patagonia Amber Shower) ---
  const guestBed = createWaveDrapeBed(mats);
  guestBed.rotation.y = Math.PI / 2;
  guestBed.position.set(-9.1, 0, 3.7);
  groundGroup.add(guestBed);

  const guestTv = createSmartTvUnit(mats, tvAnimator.texture, 1.45, 0.84, true);
  guestTv.group.rotation.y = -Math.PI / 2;
  guestTv.group.position.set(-6.102, 0, 4.4);
  groundGroup.add(guestTv.group);
  registerInteractable(guestTv.hitbox, {
    id: 'tv-guest_bed',
    type: 'tv',
    roomId: 'guest_bed',
    label: 'Guest Bedroom TV',
    sublabel: 'Click to toggle TV',
  });
  roomRigs.guest_bed.tvs.push(guestTv);

  // Backlit Patagonia Amber coffee & desk niche inside Guest Bedroom North wall
  const guestCoffee = createSmegCoffeeCorner(mats);
  guestCoffee.position.set(-7.6, 0, 0.65);
  groundGroup.add(guestCoffee);

  const guestCurtain = createMotorizedCurtains(mats, 2.8, 3.2);
  guestCurtain.group.position.set(-7.3, 0, 6.02);
  guestCurtain.group.rotation.y = Math.PI;
  groundGroup.add(guestCurtain.group);
  registerInteractable(guestCurtain.hitbox, {
    id: 'curtain-guest_bed',
    type: 'curtain',
    roomId: 'guest_bed',
    label: 'Guest Bedroom Curtains',
    sublabel: 'Click to toggle curtains',
  });
  roomRigs.guest_bed.curtains.push(guestCurtain);

  addWallKnxCluster(groundGroup, 'guest_bed', 'GUEST SUITE', -6.102, 1.38, 2.85, -Math.PI / 2, true);
  const hvacGuest = createHvacDiffuser(mats, 1.4);
  hvacGuest.group.position.set(-8.2, 3.1, 0.39);
  groundGroup.add(hvacGuest.group);
  roomRigs.guest_bed.hvacs.push(hvacGuest);

  const alexaGuest = createAlexaSpeaker(mats);
  alexaGuest.group.position.set(-9.2, 0.48, 2.35);
  groundGroup.add(alexaGuest.group);
  registerInteractable(alexaGuest.hitbox, {
    id: 'alexa-guest_bed',
    type: 'alexa',
    roomId: 'guest_bed',
    label: 'Alexa · Guest Suite',
    sublabel: 'Click for voice commands',
  });
  roomRigs.guest_bed.alexas.push(alexaGuest);

  // Guest Ensuite Pedestal Sink & Patagonia Amber Feature Wall
  const guestEnsuiteWall = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.8, 1.6), mats.patagoniaAmber);
  guestEnsuiteWall.position.set(-5.85, 1.4, 4.9);
  groundGroup.add(guestEnsuiteWall);
  const guestPedSink = createPedestalSink(mats);
  guestPedSink.position.set(-4.58, 0, 3.6);
  guestPedSink.rotation.y = -Math.PI / 2;
  groundGroup.add(guestPedSink);

  const guestShowerGlass = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.3, 1.3), mats.glass);
  guestShowerGlass.position.set(-4.8, 1.15, 4.9);
  groundGroup.add(guestShowerGlass);

  // --- GUEST POWDER BATHROOM (Rosso Levanto Back Wall, Hammered Ceiling, Teardrop Cluster, Trough Vanity) ---
  const guestBathCeil = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.05, 3.3), mats.hammeredMetal);
  guestBathCeil.position.set(-3.1, WALL_HEIGHT - 0.025, 4.1);
  groundGroup.add(guestBathCeil);

  const rossoWall = new THREE.Mesh(new THREE.BoxGeometry(0.05, WALL_HEIGHT, 3.2), mats.rossoLevanto);
  rossoWall.position.set(-2.12, WALL_HEIGHT / 2, 4.1);
  groundGroup.add(rossoWall);

  const guestTrough = createTroughVanity(mats, 1.65);
  guestTrough.position.set(-2.42, 0, 4.1);
  guestTrough.rotation.y = -Math.PI / 2;
  groundGroup.add(guestTrough);

  const guestBathPendant = createTeardropClusterPendant(mats, 3, 0.85);
  guestBathPendant.group.position.set(-3.1, WALL_HEIGHT, 4.1);
  groundGroup.add(guestBathPendant.group);
  roomRigs.guest_bath.chandelierMat = guestBathPendant.emissiveMat;

  const guestBathSwitch = createKnxTouchPanel(mats, 'GUEST BATH', true);
  guestBathSwitch.group.position.set(-2.102, 1.35, 2.85);
  guestBathSwitch.group.rotation.y = -Math.PI / 2;
  groundGroup.add(guestBathSwitch.group);
  registerInteractable(guestBathSwitch.hitbox, {
    id: 'switch-guest_bath',
    type: 'switch',
    roomId: 'guest_bath',
    label: 'Guest Bath Switch',
    sublabel: 'Click to toggle bathroom light',
  });

  // Service Wing Details
  const pantryShelf = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.1, 0.45), mats.walnut);
  pantryShelf.position.set(4.5, 1.05, 3.9);
  groundGroup.add(pantryShelf);
  [6.3, 7.6].forEach((sz) => {
    const staffBed = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.45, 0.9), mats.boucleWarmGray);
    staffBed.position.set(2.3, 0.225, sz);
    staffBed.castShadow = true;
    groundGroup.add(staffBed);
  });
  [6.8, 7.7].forEach((wx) => {
    const washer = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.85, 0.65), mats.ceramicWhite);
    washer.position.set(wx, 0.425, 8.0);
    groundGroup.add(washer);
  });

  // --- FOYER (Hammered Metal Ceiling, Cantilevered Nero Marquina Reception Desk, Vestibule Cubist Relief, Banquette) ---
  const foyerCeil = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.05, 7.8), mats.hammeredMetal);
  foyerCeil.position.set(-0.6, WALL_HEIGHT - 0.025, 1.9);
  groundGroup.add(foyerCeil);

  const foyerDesk = createFoyerReceptionDesk(mats);
  foyerDesk.position.set(0.55, 0, 2.8);
  foyerDesk.rotation.y = -Math.PI / 2;
  groundGroup.add(foyerDesk);

  // Double-height stairwell hero Sculpted Teardrop Pendant + ambient cluster glow (matches HSD Reception Render)
  const foyerHeroDrop = createHeroTeardropPendant(mats, 3.35);
  foyerHeroDrop.position.set(2.96, FLOOR_HEIGHT + WALL_HEIGHT, -0.28);
  firstFloorGroup.add(foyerHeroDrop);
  const foyerChand = createTeardropClusterPendant(mats, 3, 1.1);
  foyerChand.group.position.set(2.96, FLOOR_HEIGHT + WALL_HEIGHT, -0.28);
  firstFloorGroup.add(foyerChand.group);
  roomRigs.foyer.chandelierMat = foyerChand.emissiveMat;

  addWallKnxCluster(groundGroup, 'foyer', 'SENIRO GOOD', 0.62, 1.38, 5.673, Math.PI, false);

  const foyerSensor = createPirSensor(mats);
  foyerSensor.group.position.set(-0.5, WALL_HEIGHT - 0.02, 3.5);
  groundGroup.add(foyerSensor.group);
  roomRigs.foyer.sensors.push(foyerSensor);

  const banquette = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.48, 1.45), mats.boucleCream);
  banquette.position.set(-1.62, 0.24, 3.15);
  banquette.castShadow = true;
  groundGroup.add(banquette);

  const foyerMirror = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.85, 1.3), mats.mirrorGlass);
  foyerMirror.position.set(-1.88, 1.55, 3.15);
  groundGroup.add(foyerMirror);

  // Guest Vestibule Black/Gold Cubist Relief Art
  const cubistMat = trackMat(
    new THREE.MeshStandardMaterial({ map: tex.cubistRelief, roughness: 0.45 })
  );
  const foyerArt = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.6, 1.15), cubistMat);
  foyerArt.position.set(-1.88, 1.62, 4.75);
  groundGroup.add(foyerArt);

  const foyerConsole = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.72, 1.55), mats.walnut);
  foyerConsole.position.set(-1.68, 0.36, 4.75);
  foyerConsole.castShadow = true;
  groundGroup.add(foyerConsole);

  const foyerAlexa = createAlexaSpeaker(mats);
  foyerAlexa.group.position.set(-1.68, 0.72, 4.75);
  groundGroup.add(foyerAlexa.group);
  registerInteractable(foyerAlexa.hitbox, {
    id: 'alexa-foyer',
    type: 'alexa',
    roomId: 'foyer',
    label: 'Alexa · Main Foyer & Lift',
    sublabel: 'Click for voice commands (incl. Elevator)',
  });
  roomRigs.foyer.alexas.push(foyerAlexa);

  // ELEC R.M — KNX Distribution Cabinet
  const knxRack = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.1, 0.45), mats.darkMetal);
  knxRack.position.set(2.1, 1.05, 5.2);
  knxRack.castShadow = true;
  groundGroup.add(knxRack);
  const rackBusLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.75, 0.04, 0.02),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x38bdf8,
        emissiveIntensity: 1.8,
      })
    )
  );
  rackBusLed.position.set(2.1, 1.65, 4.96);
  groundGroup.add(rackBusLed);

  // =========================================================================
  // 3. GRAND 3-RUN U-SHAPED STAIRCASE (HSD RECEPTION RENDER: STEPPED BACKLIT TRAVERTINE, CHROME RODS & SPLASH PLINTH)
  // =========================================================================
  const treadMat = mats.travertine;
  const stairStepMats: THREE.MeshStandardMaterial[] = [];

  for (let i = 0; i < 7; i++) {
    const t = i / 7;
    const y = 0.26 + t * (FLOOR_HEIGHT / 3 - 0.22);
    const x = 1.48 + t * 2.02;
    const tread = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.11, 1.02), treadMat);
    tread.position.set(x, y, 0.85);
    tread.castShadow = true;
    tread.receiveShadow = true;
    groundGroup.add(tread);

    const stepMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffd28a,
        emissive: 0xffb347,
        emissiveIntensity: 0,
        roughness: 0.25,
      })
    );
    stairStepMats.push(stepMat);

    const stepLed = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.022, 0.96), stepMat);
    stepLed.position.set(x - 0.14, y - 0.048, 0.85);
    groundGroup.add(stepLed);

    // Tall vertical brushed-chrome suspension rod rising from tread inner edge to 1F ceiling
    const rodH = FLOOR_HEIGHT + WALL_HEIGHT - y;
    const treadRod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.011, 0.011, rodH, 8),
      mats.chrome
    );
    treadRod.position.set(x, y + rodH / 2, 0.36);
    groundGroup.add(treadRod);
  }

  const landing1 = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.14, 1.02), treadMat);
  landing1.position.set(4.1, FLOOR_HEIGHT / 3 - 0.04, 0.85);
  landing1.receiveShadow = true;
  groundGroup.add(landing1);

  for (let i = 0; i < 5; i++) {
    const t = (i + 1) / 5;
    const y = FLOOR_HEIGHT / 3 + t * (FLOOR_HEIGHT / 3);
    const z = 0.35 - t * 1.15;
    const tread = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.11, 0.26), treadMat);
    tread.position.set(4.1, y - 0.035, z);
    tread.castShadow = true;
    tread.receiveShadow = true;
    groundGroup.add(tread);

    const stepMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffd28a,
        emissive: 0xffb347,
        emissiveIntensity: 0,
        roughness: 0.25,
      })
    );
    stairStepMats.push(stepMat);

    const stepLed = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.022, 0.03), stepMat);
    stepLed.position.set(4.1, y - 0.08, z + 0.11);
    groundGroup.add(stepLed);
  }

  const landing2 = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.14, 1.08), treadMat);
  landing2.position.set(4.1, (2 * FLOOR_HEIGHT) / 3 - 0.04, -1.4);
  landing2.receiveShadow = true;
  groundGroup.add(landing2);

  for (let i = 0; i < 6; i++) {
    const t = (i + 1) / 6;
    const y = (2 * FLOOR_HEIGHT) / 3 + t * (FLOOR_HEIGHT / 3);
    const x = 3.55 - t * 2.15;
    const tread = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.11, 1.08), treadMat);
    tread.position.set(x, y - 0.035, -1.4);
    tread.castShadow = true;
    tread.receiveShadow = true;
    groundGroup.add(tread);

    const stepMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffd28a,
        emissive: 0xffb347,
        emissiveIntensity: 0,
        roughness: 0.25,
      })
    );
    stairStepMats.push(stepMat);

    const stepLed = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.022, 1.0), stepMat);
    stepLed.position.set(x + 0.14, y - 0.08, -1.4);
    groundGroup.add(stepLed);

    const rodH = FLOOR_HEIGHT + WALL_HEIGHT - y;
    const upperRod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.011, 0.011, rodH, 8),
      mats.chrome
    );
    upperRod.position.set(x, y + rodH / 2, -0.88);
    groundGroup.add(upperRod);
  }

  // Stepped Backlit Travertine Relief Feature Wall behind Stairs (x=4.62 East & z=-1.96 North)
  const doubleHeight = FLOOR_HEIGHT + WALL_HEIGHT;
  for (let p = 0; p < 6; p++) {
    const pz = -1.72 + p * 0.54;
    const depthOffset = (p % 2 === 0 ? 0.09 : 0.04);
    const stonePanel = new THREE.Mesh(
      new THREE.BoxGeometry(depthOffset, doubleHeight, 0.46),
      mats.travertine
    );
    stonePanel.position.set(4.65 - depthOffset / 2, doubleHeight / 2, pz);
    stonePanel.receiveShadow = true;
    groundGroup.add(stonePanel);

    const backGlow = new THREE.Mesh(
      new THREE.BoxGeometry(0.02, doubleHeight * 0.92, 0.03),
      facadeGlowMat
    );
    backGlow.position.set(4.56, doubleHeight / 2, pz + 0.24);
    groundGroup.add(backGlow);
  }
  for (let n = 0; n < 5; n++) {
    const nx = 1.55 + n * 0.68;
    const depthOffset = n % 2 === 0 ? 0.055 : 0.028;
    const nPanel = new THREE.Mesh(
      new THREE.BoxGeometry(0.58, doubleHeight, depthOffset),
      mats.travertine
    );
    nPanel.position.set(nx, doubleHeight / 2, -1.94 + depthOffset / 2);
    groundGroup.add(nPanel);

    const nGlow = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, doubleHeight * 0.85, 0.02),
      facadeGlowMat
    );
    nGlow.position.set(nx + 0.3, doubleHeight / 2, -1.89);
    groundGroup.add(nGlow);
  }

  // Dark Smoked-Oak Architectural Feature Wall on South Stairwell Return (z=1.34) w/ Warm Light Slits
  const southOakWall = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, WALL_HEIGHT, 0.06),
    mats.smokedOak
  );
  southOakWall.position.set(2.95, WALL_HEIGHT / 2, 1.33);
  groundGroup.add(southOakWall);
  [1.75, 2.55, 3.45, 4.25].forEach((ox) => {
    const oakSlit = new THREE.Mesh(new THREE.BoxGeometry(0.025, WALL_HEIGHT * 0.9, 0.02), facadeGlowMat);
    oakSlit.position.set(ox, WALL_HEIGHT / 2, 1.29);
    groundGroup.add(oakSlit);
  });

  // Left Reception Fluted Chrome Columns & Warm Backlit Portal Reveal
  const stairFlutedL = createFlutedChromeColumn(mats, WALL_HEIGHT);
  stairFlutedL.position.set(0.95, 0, -1.95);
  groundGroup.add(stairFlutedL);
  const stairPortalReveal = new THREE.Mesh(new THREE.BoxGeometry(0.03, WALL_HEIGHT, 0.04), facadeGlowMat);
  stairPortalReveal.position.set(1.06, WALL_HEIGHT / 2, 1.34);
  groundGroup.add(stairPortalReveal);

  // Hero Liquid-Chrome Splash Sculpture on Full Nero Marquina Plinth in center of U-stairwell
  const stairSculpture = createChromeSplashSculpture(mats);
  stairSculpture.position.set(2.92, 0, -0.28);
  groundGroup.add(stairSculpture);

  const stairBottomSensor = createPirSensor(mats);
  stairBottomSensor.group.rotation.z = -Math.PI / 2;
  stairBottomSensor.group.position.set(1.18, 0.85, 0.85);
  groundGroup.add(stairBottomSensor.group);

  const stairTopSensor = createPirSensor(mats);
  stairTopSensor.group.rotation.x = Math.PI / 2;
  stairTopSensor.group.position.set(1.25, FLOOR_HEIGHT + 2.35, -1.93);
  firstFloorGroup.add(stairTopSensor.group);

  const stairs: StairRig = {
    stepMats: stairStepMats,
    stepLevels: new Array(18).fill(0),
    lightPos: new THREE.Vector3(2.9, FLOOR_HEIGHT * 0.55, -0.3),
    lightIntensity: 0,
    bottomSensor: stairBottomSensor,
    topSensor: stairTopSensor,
  };

  // Vertical Tensioned Chrome Balustrade Rods + Tempered Glass Safety Guard ("سور أزاز للسلم")
  const stairGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xcbe7f5,
      metalness: 0.08,
      roughness: 0.08,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    })
  );

  const gfStairGlassW = new THREE.Mesh(new THREE.BoxGeometry(0.04, WALL_HEIGHT, 2.38), stairGlassMat);
  gfStairGlassW.position.set(1.12, WALL_HEIGHT / 2, -0.87);
  groundGroup.add(gfStairGlassW);
  const gfStairShoeW = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 2.4), mats.darkMetal);
  gfStairShoeW.position.set(1.12, 0.04, -0.87);
  groundGroup.add(gfStairShoeW);
  for (let rz = -2.0; rz <= 0.25; rz += 0.28) {
    const rod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, FLOOR_HEIGHT, 8),
      mats.chrome
    );
    rod.position.set(1.12, FLOOR_HEIGHT / 2, rz);
    groundGroup.add(rod);
  }
  colliders.push({ minX: 1.04, maxX: 1.2, minZ: -2.06, maxZ: 0.32, floor: 0 });

  const f1StairGlassW = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.05, 2.3), stairGlassMat);
  f1StairGlassW.position.set(1.12, FLOOR_HEIGHT + 0.525, 0.3);
  firstFloorGroup.add(f1StairGlassW);
  const f1StairShoeW = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.06, 2.32), mats.darkMetal);
  f1StairShoeW.position.set(1.12, FLOOR_HEIGHT + 0.03, 0.3);
  firstFloorGroup.add(f1StairShoeW);
  const f1StairRailW = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.035, 2.34), mats.chrome);
  f1StairRailW.position.set(1.12, FLOOR_HEIGHT + 1.06, 0.3);
  firstFloorGroup.add(f1StairRailW);
  colliders.push({ minX: 1.04, maxX: 1.2, minZ: -0.85, maxZ: 1.48, floor: 1 });

  const f1StairGlassS = new THREE.Mesh(new THREE.BoxGeometry(3.65, 1.05, 0.045), stairGlassMat);
  f1StairGlassS.position.set(2.925, FLOOR_HEIGHT + 0.525, 1.44);
  firstFloorGroup.add(f1StairGlassS);
  const f1StairShoeS = new THREE.Mesh(new THREE.BoxGeometry(3.66, 0.06, 0.075), mats.darkMetal);
  f1StairShoeS.position.set(2.925, FLOOR_HEIGHT + 0.03, 1.44);
  firstFloorGroup.add(f1StairShoeS);
  const f1StairRailS = new THREE.Mesh(new THREE.BoxGeometry(3.68, 0.035, 0.05), mats.chrome);
  f1StairRailS.position.set(2.925, FLOOR_HEIGHT + 1.06, 1.44);
  firstFloorGroup.add(f1StairRailS);
  colliders.push({ minX: 1.1, maxX: 4.75, minZ: 1.36, maxZ: 1.52, floor: 1 });

  // Inner Lightwell 4-sided Chrome Tensioned Rods + Tempered Glass Enclosure
  [
    { x: 2.3, z: -0.265, w: 0.04, d: 1.22 },
    { x: 3.55, z: -0.265, w: 0.04, d: 1.22 },
    { x: 2.925, z: -0.86, w: 1.26, d: 0.04 },
    { x: 2.925, z: 0.33, w: 1.26, d: 0.04 },
  ].forEach((g) => {
    const pane = new THREE.Mesh(
      new THREE.BoxGeometry(g.w, FLOOR_HEIGHT + 1.0, g.d),
      stairGlassMat
    );
    pane.position.set(g.x, (FLOOR_HEIGHT + 1.0) / 2, g.z);
    groundGroup.add(pane);
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(g.w > g.d ? g.w : 0.05, 0.035, g.d > g.w ? g.d : 0.05),
      mats.chrome
    );
    rail.position.set(g.x, FLOOR_HEIGHT + 1.0, g.z);
    firstFloorGroup.add(rail);
  });
  // Vertical brushed chrome rods along lightwell corners & midpoints
  [
    [2.3, -0.86],
    [2.92, -0.86],
    [3.55, -0.86],
    [2.3, 0.33],
    [2.92, 0.33],
    [3.55, 0.33],
    [2.3, -0.26],
    [3.55, -0.26],
  ].forEach(([rx, rz]) => {
    const rod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, FLOOR_HEIGHT + WALL_HEIGHT, 8),
      mats.chrome
    );
    rod.position.set(rx, (FLOOR_HEIGHT + WALL_HEIGHT) / 2, rz);
    groundGroup.add(rod);
  });
  colliders.push({ minX: 2.26, maxX: 3.59, minZ: -0.9, maxZ: 0.36, floor: 'both' });

  // PROMINENT PANORAMIC GLASS RESIDENTIAL ELEVATOR (Aligned flush to x=-4.15 West wall, centered at z=+0.05)
  const elevX = -3.3;
  const elevZ = 0.05;
  const shaftGroup = new THREE.Group();
  shaftGroup.position.set(elevX, 0, elevZ);
  groundGroup.add(shaftGroup);

  // Solid architectural enclosure walls wrapping North, West & South of the Elevator shaft (split by floor for clean 3D cutaway)
  [
    { parent: groundGroup, y: 0, h: WALL_HEIGHT, fl: 0 as const },
    { parent: firstFloorGroup, y: FLOOR_HEIGHT, h: WALL_HEIGHT, fl: 1 as const },
  ].forEach(({ parent, y, h, fl }) => {
    addWall(parent, elevX - 0.85, elevZ - 0.85, elevX + 0.85, elevZ - 0.85, y, h, 0.16, fl);
    addWall(parent, elevX - 0.85, elevZ - 0.85, elevX - 0.85, elevZ + 0.85, y, h, 0.18, fl);
    addWall(parent, elevX - 0.85, elevZ + 0.85, elevX + 0.85, elevZ + 0.85, y, h, 0.16, fl);
  });

  // Shaft pit floor & top cap so no empty void is ever visible inside the lift shaft
  const shaftPit = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.08, 1.66), mats.darkMetal);
  shaftPit.position.set(0, -0.04, 0);
  shaftGroup.add(shaftPit);
  const shaftTopCap = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.14, 1.74), mats.darkMetal);
  shaftTopCap.position.set(0, FLOOR_HEIGHT + WALL_HEIGHT - 0.07, 0);
  shaftGroup.add(shaftTopCap);

  [
    [-0.78, -0.78],
    [0.78, -0.78],
    [-0.78, 0.78],
    [0.78, 0.78],
  ].forEach(([px, pz]) => {
    const post = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, FLOOR_HEIGHT + WALL_HEIGHT, 0.11),
      mats.brass
    );
    post.position.set(px, (FLOOR_HEIGHT + WALL_HEIGHT) / 2, pz);
    post.castShadow = true;
    shaftGroup.add(post);
  });

  const shaftGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xbae6fd,
      metalness: 0.05,
      roughness: 0.1,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    })
  );

  const shaftBack = new THREE.Mesh(
    new THREE.PlaneGeometry(1.46, FLOOR_HEIGHT + WALL_HEIGHT),
    shaftGlassMat
  );
  shaftBack.position.set(0, (FLOOR_HEIGHT + WALL_HEIGHT) / 2, -0.74);
  shaftGroup.add(shaftBack);

  const shaftLeft = new THREE.Mesh(
    new THREE.PlaneGeometry(1.46, FLOOR_HEIGHT + WALL_HEIGHT),
    shaftGlassMat
  );
  shaftLeft.rotation.y = Math.PI / 2;
  shaftLeft.position.set(-0.74, (FLOOR_HEIGHT + WALL_HEIGHT) / 2, 0);
  shaftGroup.add(shaftLeft);

  const shaftRightSouth = new THREE.Mesh(
    new THREE.PlaneGeometry(1.46, FLOOR_HEIGHT + WALL_HEIGHT),
    shaftGlassMat
  );
  shaftRightSouth.position.set(0, (FLOOR_HEIGHT + WALL_HEIGHT) / 2, 0.74);
  shaftGroup.add(shaftRightSouth);

  [0, FLOOR_HEIGHT].forEach((ey) => {
    const portalHeader = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 1.68), mats.darkMetal);
    portalHeader.position.set(0.8, ey + 2.48, 0);
    shaftGroup.add(portalHeader);

    const glowStrip = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.04, 1.48),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x38bdf8,
          emissiveIntensity: 1.8,
        })
      )
    );
    glowStrip.position.set(0.8, ey + 2.4, 0);
    shaftGroup.add(glowStrip);

    const sill = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 1.64), mats.brass);
    sill.position.set(0.8, ey + 0.015, 0);
    shaftGroup.add(sill);
  });

  const doorLeafGeo = new THREE.BoxGeometry(0.045, 2.32, 0.74);
  const gfShaftDoorL = new THREE.Mesh(doorLeafGeo, shaftGlassMat);
  gfShaftDoorL.position.set(0.78, 1.16, -0.37);
  const gfShaftDoorR = new THREE.Mesh(doorLeafGeo, shaftGlassMat);
  gfShaftDoorR.position.set(0.78, 1.16, 0.37);
  shaftGroup.add(gfShaftDoorL, gfShaftDoorR);

  const f1ShaftDoorL = new THREE.Mesh(doorLeafGeo, shaftGlassMat);
  f1ShaftDoorL.position.set(0.78, FLOOR_HEIGHT + 1.16, -0.37);
  const f1ShaftDoorR = new THREE.Mesh(doorLeafGeo, shaftGlassMat);
  f1ShaftDoorR.position.set(0.78, FLOOR_HEIGHT + 1.16, 0.37);
  shaftGroup.add(f1ShaftDoorL, f1ShaftDoorR);

  const cabinGroup = new THREE.Group();
  cabinGroup.position.set(0, 0, 0);
  shaftGroup.add(cabinGroup);

  const cabinFloor = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.1, 1.44), mats.marble);
  cabinFloor.position.y = 0.05;
  cabinFloor.receiveShadow = true;
  cabinGroup.add(cabinFloor);

  const cabinCeil = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.1, 1.44), mats.darkMetal);
  cabinCeil.position.y = 2.44;
  cabinGroup.add(cabinCeil);

  const cabinCoveMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff0d4,
      emissive: 0xffcf87,
      emissiveIntensity: 0,
      roughness: 0.25,
    })
  );
  const cabinCove = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.03, 1.15), cabinCoveMat);
  cabinCove.position.y = 2.38;
  cabinGroup.add(cabinCove);

  const elevPir = createPirSensor(mats);
  elevPir.group.position.set(0, 2.35, 0);
  cabinGroup.add(elevPir.group);

  const cabinDoorL = new THREE.Mesh(new THREE.BoxGeometry(0.035, 2.28, 0.7), shaftGlassMat);
  cabinDoorL.position.set(0.7, 1.2, -0.35);
  const cabinDoorR = new THREE.Mesh(new THREE.BoxGeometry(0.035, 2.28, 0.7), shaftGlassMat);
  cabinDoorR.position.set(0.7, 1.2, 0.35);
  cabinGroup.add(cabinDoorL, cabinDoorR);

  const displayMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.5,
    })
  );
  const cabinPanel = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.16), mats.brass);
  cabinPanel.position.set(0.62, 1.35, -0.56);
  cabinGroup.add(cabinPanel);
  const cabinScreen = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.12, 0.1), displayMat);
  cabinScreen.position.set(0.62, 1.42, -0.56);
  cabinGroup.add(cabinScreen);

  const cabinHitbox = new THREE.Mesh(
    new THREE.BoxGeometry(0.35, 0.65, 0.4),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  cabinHitbox.position.set(0.58, 1.35, -0.56);
  cabinGroup.add(cabinHitbox);
  registerInteractable(cabinHitbox, {
    id: 'elevator-cabin',
    type: 'elevator_cabin',
    roomId: 'foyer',
    label: 'Glass Elevator Control',
    sublabel: 'Click or press E to ride between GF & 1F',
  });

  [0, FLOOR_HEIGHT].forEach((ey, fIdx) => {
    const btnBox = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.26, 0.14), mats.brass);
    btnBox.position.set(elevX + 0.86, ey + 1.32, elevZ + 0.92);
    (fIdx === 0 ? groundGroup : firstFloorGroup).add(btnBox);

    const btnGlow = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.06), displayMat);
    btnGlow.position.set(elevX + 0.87, ey + 1.34, elevZ + 0.92);
    (fIdx === 0 ? groundGroup : firstFloorGroup).add(btnGlow);

    const btnHit = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.45, 0.32),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    btnHit.position.copy(btnBox.position);
    (fIdx === 0 ? groundGroup : firstFloorGroup).add(btnHit);
    registerInteractable(btnHit, {
      id: `elevator-call-${fIdx}`,
      type: 'elevator_call',
      roomId: fIdx === 0 ? 'foyer' : 'upper_hall',
      label: `Call Elevator (${fIdx === 0 ? 'GF' : '1F'})`,
      sublabel: 'Click to summon / open Glass Elevator',
    });
  });

  colliders.push({ minX: elevX - 0.88, maxX: elevX - 0.68, minZ: elevZ - 0.85, maxZ: elevZ + 0.85, floor: 'both' });
  colliders.push({ minX: elevX - 0.85, maxX: elevX + 0.85, minZ: elevZ - 0.88, maxZ: elevZ - 0.68, floor: 'both' });
  colliders.push({ minX: elevX - 0.85, maxX: elevX + 0.85, minZ: elevZ + 0.68, maxZ: elevZ + 0.88, floor: 'both' });

  const elevator: ElevatorRig = {
    cabinGroup,
    cabinDoors: [cabinDoorL, cabinDoorR],
    shaftDoorsGf: [gfShaftDoorL, gfShaftDoorR],
    shaftDoors1f: [f1ShaftDoorL, f1ShaftDoorR],
    currentY: 0,
    targetY: 0,
    doorOpenAmount: 0,
    displayMat,
    cabinLightPos: new THREE.Vector3(elevX, 2.25, elevZ),
    cabinLightIntensity: 0,
    cabinCoveMat,
    pirSensor: elevPir,
  };

  // =========================================================================
  // 4. FIRST FLOOR SLABS (DISJOINT RECTANGLES PER HSD 1F PLAN + BALCONIES + GF CEILING OVERHANGS)
  // =========================================================================
  function add1fSlab(
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    mat: THREE.Material,
    parent: THREE.Group = firstFloorGroup
  ) {
    const w = x2 - x1;
    const d = z2 - z1;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(w, SLAB_THICKNESS, d), mat);
    slab.position.set((x1 + x2) / 2, FLOOR_HEIGHT - SLAB_THICKNESS / 2, (z1 + z2) / 2);
    slab.receiveShadow = true;
    slab.castShadow = true;
    parent.add(slab);
  }

  // Main 1F structural slabs (non-overlapping around Elevator & Stairwell voids)
  add1fSlab(-10.5, -6.8, -4.2, -2.2, mats.chevronOak); // Alessandro NW Dressing & Bath
  add1fSlab(-10.5, -2.2, -4.2, 5.4, mats.chevronOak); // Rossella Suite & Bath
  add1fSlab(-4.2, -8.5, 4.2, -2.05, mats.chevronOak); // Alessandro Room & Family Living
  add1fSlab(4.2, -6.8, 8.8, -2.05, mats.chevronOak); // Master Bedroom & North Dressing
  add1fSlab(4.75, -2.05, 8.8, 1.45, mats.chevronOak); // Master Dressing
  add1fSlab(4.5, 1.45, 8.8, 5.8, mats.travertine); // Master Bathroom
  add1fSlab(-4.2, 1.45, 4.5, 5.8, mats.chevronOak); // Rebecca Suite & Bath
  add1fSlab(-4.2, -2.05, -4.1, 1.45, mats.oak); // Strip along Rossella East wall / Elevator back
  add1fSlab(-4.1, -2.05, -2.5, -0.75, mats.oak); // NW Alcove in front of Rossella's Suite Door
  add1fSlab(-4.1, 0.85, -2.5, 1.45, mats.oak); // South landing strip beside Elevator & Rebecca wall
  add1fSlab(-2.5, -2.05, 1.1, 1.45, mats.oak); // Upper Hall Center Bridge

  // Custom Stone Overlays for 1F Bathrooms
  addFloorOverlay(firstFloorGroup, -10.35, -6.65, -6.7, -4.9, FLOOR_HEIGHT, mats.travertine); // Alessandro Bath
  addFloorOverlay(firstFloorGroup, -10.35, 3.65, -4.3, 5.3, FLOOR_HEIGHT, mats.travertine); // Rossella Bath
  addFloorOverlay(firstFloorGroup, 1.88, 1.55, 4.42, 5.7, FLOOR_HEIGHT, mats.diamondBw); // Rebecca Bath B&W Diamond

  // 1F Balconies
  add1fSlab(-0.2, -10.3, 4.2, -8.5, mats.travertine); // Family Living North Balcony
  add1fSlab(-4.2, 5.8, -1.8, 6.75, mats.travertine); // Rebecca South Balcony

  // Cantilevered Architectural Soffits / GF Roof Caps for recessed 1F wings (Dining NE, Living 01 NW, Guest S, Staff S)
  add1fSlab(-10.5, -8.5, -4.2, -6.8, mats.walnutSlats, groundGroup); // Over Living 01 North
  add1fSlab(4.2, -8.5, 8.8, -6.8, mats.walnutSlats, groundGroup); // Over Formal Dining North-East
  add1fSlab(-10.5, 5.4, -4.2, 6.2, mats.walnutSlats, groundGroup); // Over Guest Bedroom South
  add1fSlab(1.0, 5.8, 8.8, 8.5, mats.travertine, groundGroup); // Over Staff Wing South

  // Cantilevered Warm Soffit Perimeter LEDs on North & South overhangs
  const nSoffitLed = new THREE.Mesh(new THREE.BoxGeometry(19.2, 0.03, 0.05), facadeGlowMat);
  nSoffitLed.position.set(-0.85, FLOOR_HEIGHT - SLAB_THICKNESS - 0.01, -8.42);
  groundGroup.add(nSoffitLed);

  // ================= FIRST FLOOR PERIMETER WALLS & BALCONY RAILINGS =================
  // North Facade
  addWall(firstFloorGroup, -10.5, -6.8, -9.2, -6.8, FLOOR_HEIGHT, WALL_HEIGHT, 0.24, 1);
  addGlassWindowWall(firstFloorGroup, -9.2, -6.8, -7.8, -6.8, FLOOR_HEIGHT, WALL_HEIGHT, 1, false);
  addWall(firstFloorGroup, -7.8, -6.8, -4.2, -6.8, FLOOR_HEIGHT, WALL_HEIGHT, 0.24, 1);
  addWall(firstFloorGroup, -4.2, -8.5, -4.2, -6.8, FLOOR_HEIGHT, WALL_HEIGHT, 0.24, 1);
  addWall(firstFloorGroup, -4.2, -8.5, -3.5, -8.5, FLOOR_HEIGHT, WALL_HEIGHT, 0.24, 1);
  addGlassWindowWall(firstFloorGroup, -3.5, -8.5, -0.3, -8.5, FLOOR_HEIGHT, WALL_HEIGHT, 1, false);
  addWall(firstFloorGroup, -0.3, -8.5, 0.8, -8.5, FLOOR_HEIGHT, WALL_HEIGHT, 0.24, 1);
  addGlassWindowWall(firstFloorGroup, 0.8, -8.5, 3.8, -8.5, FLOOR_HEIGHT, WALL_HEIGHT, 1, true);
  addWall(firstFloorGroup, 3.8, -8.5, 4.2, -8.5, FLOOR_HEIGHT, WALL_HEIGHT, 0.24, 1);
  addWall(firstFloorGroup, 4.2, -8.5, 4.2, -6.8, FLOOR_HEIGHT, WALL_HEIGHT, 0.24, 1);
  addWall(firstFloorGroup, 4.2, -6.8, 6.0, -6.8, FLOOR_HEIGHT, WALL_HEIGHT, 0.24, 1);
  addGlassWindowWall(firstFloorGroup, 6.0, -6.8, 8.0, -6.8, FLOOR_HEIGHT, WALL_HEIGHT, 1, false);
  addWall(firstFloorGroup, 8.0, -6.8, 8.8, -6.8, FLOOR_HEIGHT, WALL_HEIGHT, 0.24, 1);

  // West Facade (x=-10.5)
  addWall(firstFloorGroup, -10.5, -6.8, -10.5, -4.3, FLOOR_HEIGHT, WALL_HEIGHT, 0.24, 1);
  addGlassWindowWall(firstFloorGroup, -10.5, -4.3, -10.5, -3.1, FLOOR_HEIGHT, WALL_HEIGHT, 1, false);
  addWall(firstFloorGroup, -10.5, -3.1, -10.5, -1.6, FLOOR_HEIGHT, WALL_HEIGHT, 0.24, 1);
  addGlassWindowWall(firstFloorGroup, -10.5, -1.6, -10.5, -0.4, FLOOR_HEIGHT, WALL_HEIGHT, 1, false);
  addWall(firstFloorGroup, -10.5, -0.4, -10.5, 1.0, FLOOR_HEIGHT, WALL_HEIGHT, 0.24, 1);
  addGlassWindowWall(firstFloorGroup, -10.5, 1.0, -10.5, 3.0, FLOOR_HEIGHT, WALL_HEIGHT, 1, false);
  addWall(firstFloorGroup, -10.5, 3.0, -10.5, 5.4, FLOOR_HEIGHT, WALL_HEIGHT, 0.24, 1);

  // South Facade (Rossella Bath z=5.4 -> Rebecca Wardrobe Balcony z=5.8 -> Rebecca Bed -> Rebecca Bath -> Master Bath)
  addWall(firstFloorGroup, -10.5, 5.4, -8.8, 5.4, FLOOR_HEIGHT, WALL_HEIGHT, 0.24, 1);
  addGlassWindowWall(firstFloorGroup, -8.8, 5.4, -6.6, 5.4, FLOOR_HEIGHT, WALL_HEIGHT, 1, false);
  addWall(firstFloorGroup, -6.6, 5.4, -4.2, 5.4, FLOOR_HEIGHT, WALL_HEIGHT, 0.24, 1);
  addWall(firstFloorGroup, -4.2, 5.4, -4.2, 5.8, FLOOR_HEIGHT, WALL_HEIGHT, 0.24, 1);
  // Rebecca South Balcony sliding doors (x=-3.9..-2.1)
  addWall(firstFloorGroup, -4.2, 5.8, -3.9, 5.8, FLOOR_HEIGHT, WALL_HEIGHT, 0.24, 1);
  addGlassWindowWall(firstFloorGroup, -3.9, 5.8, -2.1, 5.8, FLOOR_HEIGHT, WALL_HEIGHT, 1, true);
  addWall(firstFloorGroup, -2.1, 5.8, -1.3, 5.8, FLOOR_HEIGHT, WALL_HEIGHT, 0.24, 1);
  addGlassWindowWall(firstFloorGroup, -1.3, 5.8, 1.0, 5.8, FLOOR_HEIGHT, WALL_HEIGHT, 1, false);
  addWall(firstFloorGroup, 1.0, 5.8, 8.8, 5.8, FLOOR_HEIGHT, WALL_HEIGHT, 0.24, 1);

  // East Facade (x=8.8: Master Bed, Master Dressing, Master Bathroom)
  addWall(firstFloorGroup, 8.8, -6.8, 8.8, -5.5, FLOOR_HEIGHT, WALL_HEIGHT, 0.24, 1);
  addGlassWindowWall(firstFloorGroup, 8.8, -5.5, 8.8, -4.1, FLOOR_HEIGHT, WALL_HEIGHT, 1, false);
  addWall(firstFloorGroup, 8.8, -4.1, 8.8, -1.2, FLOOR_HEIGHT, WALL_HEIGHT, 0.24, 1);
  addGlassWindowWall(firstFloorGroup, 8.8, -1.2, 8.8, 0.2, FLOOR_HEIGHT, WALL_HEIGHT, 1, false);
  addWall(firstFloorGroup, 8.8, 0.2, 8.8, 2.5, FLOOR_HEIGHT, WALL_HEIGHT, 0.24, 1);
  addGlassWindowWall(firstFloorGroup, 8.8, 2.5, 8.8, 4.7, FLOOR_HEIGHT, WALL_HEIGHT, 1, false);
  addWall(firstFloorGroup, 8.8, 4.7, 8.8, 5.8, FLOOR_HEIGHT, WALL_HEIGHT, 0.24, 1);

  // North Balcony & Rebecca South Balcony Glass Railings + Colliders
  const northBalcN = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.05, 0.05), mats.glass);
  northBalcN.position.set(2.0, FLOOR_HEIGHT + 0.525, -10.25);
  firstFloorGroup.add(northBalcN);
  [-0.2, 4.2].forEach((bx) => {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.05, 1.8), mats.glass);
    side.position.set(bx, FLOOR_HEIGHT + 0.525, -9.4);
    firstFloorGroup.add(side);
  });
  colliders.push({ minX: -0.25, maxX: 4.25, minZ: -10.35, maxZ: -10.12, floor: 1 });
  colliders.push({ minX: -0.3, maxX: -0.1, minZ: -10.3, maxZ: -8.5, floor: 1 });
  colliders.push({ minX: 4.1, maxX: 4.3, minZ: -10.3, maxZ: -8.5, floor: 1 });

  const rebBalcS = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.05, 0.05), mats.glass);
  rebBalcS.position.set(-3.0, FLOOR_HEIGHT + 0.525, 6.72);
  firstFloorGroup.add(rebBalcS);
  [-4.2, -1.8].forEach((bx) => {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.05, 0.95), mats.glass);
    side.position.set(bx, FLOOR_HEIGHT + 0.525, 6.27);
    firstFloorGroup.add(side);
  });
  colliders.push({ minX: -4.25, maxX: -1.75, minZ: 6.62, maxZ: 6.82, floor: 1 });
  colliders.push({ minX: -4.3, maxX: -4.1, minZ: 5.8, maxZ: 6.75, floor: 1 });
  colliders.push({ minX: -1.9, maxX: -1.7, minZ: 5.8, maxZ: 6.75, floor: 1 });

  // ================= FIRST FLOOR INTERIOR PARTITIONS, DOORS & FACE ID =================
  // 1) ALESSANDRO'S RM (x:-4.2..-0.1, z:-8.5..-2.05) + NW Bath (x:-10.5..-6.6, z:-6.8..-4.8) + Dressing (x:-10.5..-4.2, z:-4.8..-2.2)
  addWall(firstFloorGroup, -0.1, -8.5, -0.1, -2.05, FLOOR_HEIGHT, WALL_HEIGHT, 0.2, 1);
  // Wall between Alessandro Room and Dressing/Bath (open doorway at z=-4.5..-3.3)
  addWall(firstFloorGroup, -4.2, -6.8, -4.2, -4.5, FLOOR_HEIGHT, WALL_HEIGHT, 0.2, 1);
  addWall(firstFloorGroup, -4.2, -3.3, -4.2, -2.05, FLOOR_HEIGHT, WALL_HEIGHT, 0.2, 1);
  // NW Bath vs Dressing wall (door at x=-7.6..-6.8)
  addWall(firstFloorGroup, -10.5, -4.8, -7.8, -4.8, FLOOR_HEIGHT, WALL_HEIGHT, 0.18, 1);
  addWall(firstFloorGroup, -6.8, -4.8, -4.2, -4.8, FLOOR_HEIGHT, WALL_HEIGHT, 0.18, 1);
  addWall(firstFloorGroup, -6.6, -6.8, -6.6, -4.8, FLOOR_HEIGHT, WALL_HEIGHT, 0.18, 1);
  // South partition separating Alessandro from Upper Hall (door at x=-1.45)
  addWall(firstFloorGroup, -4.2, -2.05, -1.95, -2.05, FLOOR_HEIGHT, WALL_HEIGHT, 0.2, 1);
  addWall(firstFloorGroup, -0.95, -2.05, -0.1, -2.05, FLOOR_HEIGHT, WALL_HEIGHT, 0.2, 1);
  addSmartDoor(firstFloorGroup, 'door-alessandro_bed', 'alessandro_bed', "Alessandro's Suite Door", -1.45, -2.05, FLOOR_HEIGHT, Math.PI / 2, 1.0, 1);
  addFaceDetectionReader(firstFloorGroup, 'face-alessandro_bed', 'alessandro_bed', "ALESSANDRO'S SUITE", -0.68, FLOOR_HEIGHT + 1.46, -1.948, 0, 1);

  // 2) FAMILY LIVING (North-Center x:-0.1..4.2, z:-8.5..-2.05) — Open architectural portal (no door per Page 46 plan)
  addWall(firstFloorGroup, -0.1, -2.05, 0.05, -2.05, FLOOR_HEIGHT, WALL_HEIGHT, 0.2, 1);
  const famPortalHeader = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.12, 0.22), mats.darkMetal);
  famPortalHeader.position.set(0.55, FLOOR_HEIGHT + 2.48, -2.05);
  firstFloorGroup.add(famPortalHeader);
  const famPortalLintel = new THREE.Mesh(
    new THREE.BoxGeometry(1.06, WALL_HEIGHT - 2.54, 0.2),
    mats.plaster
  );
  famPortalLintel.position.set(0.55, FLOOR_HEIGHT + 2.54 + (WALL_HEIGHT - 2.54) / 2, -2.05);
  firstFloorGroup.add(famPortalLintel);
  [0.05, 1.05].forEach((jx) => {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.48, 0.22), mats.darkMetal);
    jamb.position.set(jx, FLOOR_HEIGHT + 1.24, -2.05);
    firstFloorGroup.add(jamb);
  });
  // Continuous North stairwell wall dropping cleanly by SLAB_THICKNESS so it never floats above the stairs
  addWall(firstFloorGroup, 1.05, -2.05, 4.75, -2.05, FLOOR_HEIGHT - SLAB_THICKNESS, WALL_HEIGHT + SLAB_THICKNESS, 0.22, 1);
  const stairNorthSoffit = new THREE.Mesh(
    new THREE.BoxGeometry(3.75, 0.08, 0.26),
    mats.smokedOak
  );
  stairNorthSoffit.position.set(2.9, FLOOR_HEIGHT - SLAB_THICKNESS + 0.04, -2.05);
  firstFloorGroup.add(stairNorthSoffit);

  // Slatted vertical privacy screen along x=4.2 between Living & Master Bedroom (z=-6.8..-3.3) + Solid jamb + Door at z=-2.75
  for (let sz = -6.65; sz <= -3.7; sz += 0.24) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.08, WALL_HEIGHT, 0.06), mats.walnut);
    slat.position.set(4.2, FLOOR_HEIGHT + WALL_HEIGHT / 2, sz);
    slat.castShadow = true;
    firstFloorGroup.add(slat);
  }
  colliders.push({ minX: 4.1, maxX: 4.3, minZ: -6.8, maxZ: -3.27, floor: 1 });
  addWall(firstFloorGroup, 4.2, -3.65, 4.2, -3.27, FLOOR_HEIGHT, WALL_HEIGHT, 0.2, 1);
  addWall(firstFloorGroup, 4.2, -2.2, 4.2, -2.05, FLOOR_HEIGHT, WALL_HEIGHT, 0.2, 1);
  addSmartDoor(firstFloorGroup, 'door-master_bed', 'master_bed', 'Master Suite Door', 4.2, -2.75, FLOOR_HEIGHT, 0, 1.05, 1);
  addFaceDetectionReader(firstFloorGroup, 'face-master_bed', 'master_bed', 'MASTER SUITE', 4.098, FLOOR_HEIGHT + 1.46, -3.45, -Math.PI / 2, 1);

  // 3) MASTER BEDROOM & MASTER DRESSING & MASTER BATHROOM
  // PARTITION TV wall between Master Bedroom (z<-3.3) and Master Dressing (z>-3.3), leaving open passage x=4.3..6.0
  addWall(firstFloorGroup, 6.0, -3.3, 8.8, -3.3, FLOOR_HEIGHT, WALL_HEIGHT, 0.22, 1, mats.walnutSlats);
  // Wall backing the Stairwell East edge (x=4.75, z=-2.05..1.45) separating Stairwell from Master Dressing
  addWall(firstFloorGroup, 4.75, -2.05, 4.75, 1.45, FLOOR_HEIGHT, WALL_HEIGHT, 0.2, 1);
  // Partition between Master Dressing (z<1.45) and Master Bathroom (z>1.45) with Smart Door x=5.0..6.0
  addWall(firstFloorGroup, 4.5, 1.45, 5.0, 1.45, FLOOR_HEIGHT, WALL_HEIGHT, 0.2, 1);
  addSmartDoor(firstFloorGroup, 'door-master_bath', 'master_bath', 'Master Bathroom Door', 5.5, 1.45, FLOOR_HEIGHT, Math.PI / 2, 1.0, 1);
  addFaceDetectionReader(firstFloorGroup, 'face-master_bath', 'master_bath', 'MASTER SPA', 6.22, FLOOR_HEIGHT + 1.46, 1.348, Math.PI, 1);
  addWall(firstFloorGroup, 6.0, 1.45, 8.8, 1.45, FLOOR_HEIGHT, WALL_HEIGHT, 0.2, 1);
  // Partition between Rebecca Bathroom (x<4.5) and Master Bathroom (x>4.5)
  addWall(firstFloorGroup, 4.5, 1.45, 4.5, 5.8, FLOOR_HEIGHT, WALL_HEIGHT, 0.2, 1);

  // 4) ROSSELLA'S SUITE & BATHROOM (West Wing x:-10.5..-4.2, z:-2.2..5.4) — Door NORTH of Elevator in NW Alcove (z=-1.42)
  addWall(firstFloorGroup, -10.5, -2.2, -4.2, -2.2, FLOOR_HEIGHT, WALL_HEIGHT, 0.2, 1);
  addWall(firstFloorGroup, -4.2, -2.2, -4.2, -1.92, FLOOR_HEIGHT, WALL_HEIGHT, 0.2, 1);
  addWall(firstFloorGroup, -4.2, -0.92, -4.2, 5.4, FLOOR_HEIGHT, WALL_HEIGHT, 0.2, 1);
  addSmartDoor(firstFloorGroup, 'door-rossella_bed', 'rossella_bed', "Rossella's Suite Door", -4.2, -1.42, FLOOR_HEIGHT, 0, 1.0, 1);
  addFaceDetectionReader(firstFloorGroup, 'face-rossella_bed', 'rossella_bed', "ROSSELLA'S SUITE", -3.55, FLOOR_HEIGHT + 1.46, -1.948, 0, 1);

  // Rossella's Bathroom Arched Black-Steel & Glass Partition (z=3.6, open center x=-7.4..-6.2)
  addWall(firstFloorGroup, -10.5, 3.6, -7.4, 3.6, FLOOR_HEIGHT, WALL_HEIGHT, 0.18, 1, mats.travertine);
  addWall(firstFloorGroup, -6.2, 3.6, -4.2, 3.6, FLOOR_HEIGHT, WALL_HEIGHT, 0.18, 1, mats.travertine);
  const rossBathHeader = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.9, 0.18), mats.darkMetal);
  rossBathHeader.position.set(-6.8, FLOOR_HEIGHT + WALL_HEIGHT - 0.45, 3.6);
  firstFloorGroup.add(rossBathHeader);

  // 5) REBECCA'S SUITE & BATHROOM (South-Center x:-4.2..4.5, z:1.45..5.8) — Door East of Elevator (x=-1.95)
  addWall(firstFloorGroup, -4.2, 1.45, -2.45, 1.45, FLOOR_HEIGHT, WALL_HEIGHT, 0.2, 1);
  addWall(firstFloorGroup, -1.45, 1.45, 4.5, 1.45, FLOOR_HEIGHT, WALL_HEIGHT, 0.2, 1);
  addSmartDoor(firstFloorGroup, 'door-rebecca_bed', 'rebecca_bed', "Rebecca's Suite Door", -1.95, 1.45, FLOOR_HEIGHT, Math.PI / 2, 1.0, 1);
  addFaceDetectionReader(firstFloorGroup, 'face-rebecca_bed', 'rebecca_bed', "REBECCA'S SUITE", -1.18, FLOOR_HEIGHT + 1.46, 1.348, Math.PI, 1);

  // Partition between Rebecca Wardrobe Gallery & Sleeping (-1.35, open portal z=1.55..2.75) + Partition into Rebecca Bathroom (x=1.8, doorway z=1.65..2.55)
  addWall(firstFloorGroup, -1.35, 2.75, -1.35, 5.8, FLOOR_HEIGHT, WALL_HEIGHT, 0.18, 1);
  addWall(firstFloorGroup, 1.8, 1.45, 1.8, 1.65, FLOOR_HEIGHT, WALL_HEIGHT, 0.18, 1);
  addWall(firstFloorGroup, 1.8, 2.55, 1.8, 5.8, FLOOR_HEIGHT, WALL_HEIGHT, 0.18, 1);

  // ================= FIRST FLOOR DECOR & KNX HARDWARE (HSD 78-PAGE SPEC) =================

  // --- UPPER HALL (LCD Screen + Console + Alexa) ---
  addWallKnxCluster(firstFloorGroup, 'upper_hall', 'UPPER HALL LCD', -0.25, FLOOR_HEIGHT + 1.38, 1.348, Math.PI, false);
  const hallConsole = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.78, 0.42), mats.walnut);
  hallConsole.position.set(-0.25, FLOOR_HEIGHT + 0.39, 1.15);
  firstFloorGroup.add(hallConsole);

  const upperAlexa = createAlexaSpeaker(mats);
  upperAlexa.group.position.set(-0.25, FLOOR_HEIGHT + 0.78, 1.15);
  firstFloorGroup.add(upperAlexa.group);
  registerInteractable(upperAlexa.hitbox, {
    id: 'alexa-upper_hall',
    type: 'alexa',
    roomId: 'upper_hall',
    label: 'Alexa · Upper Hall & Lift',
    sublabel: 'Click for voice commands',
  });
  roomRigs.upper_hall.alexas.push(upperAlexa);

  // --- ALESSANDRO'S RM, DRESSING & NW BATH ---
  const alessandroBed = createLuxuryBed(mats, mats.boucleWarmGray, false);
  alessandroBed.rotation.y = -Math.PI / 2;
  alessandroBed.position.set(-1.35, FLOOR_HEIGHT, -5.8);
  firstFloorGroup.add(alessandroBed);

  const beanBag = new THREE.Mesh(new THREE.SphereGeometry(0.48, 14, 10), mats.velvetTaupe);
  beanBag.scale.set(1.1, 0.72, 1.1);
  beanBag.position.set(-3.4, FLOOR_HEIGHT + 0.3, -7.5);
  beanBag.castShadow = true;
  firstFloorGroup.add(beanBag);

  const alessandroTv = createSmartTvUnit(mats, tvAnimator.texture, 1.45, 0.84, true);
  alessandroTv.group.position.set(-4.04, FLOOR_HEIGHT, -6.2);
  alessandroTv.group.rotation.y = Math.PI / 2;
  firstFloorGroup.add(alessandroTv.group);
  registerInteractable(alessandroTv.hitbox, {
    id: 'tv-alessandro_bed',
    type: 'tv',
    roomId: 'alessandro_bed',
    label: "Alessandro's Smart TV",
    sublabel: 'Click to toggle TV',
  });
  roomRigs.alessandro_bed.tvs.push(alessandroTv);

  // Alessandro Dressing Wardrobes + Coffee Corner w/ SMEG Frigobar + NW Bath
  const alessWardrobeN = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.45, 0.55), mats.walnutSlats);
  alessWardrobeN.position.set(-7.3, FLOOR_HEIGHT + 1.225, -2.55);
  firstFloorGroup.add(alessWardrobeN);
  const alessCoffee = createSmegCoffeeCorner(mats);
  alessCoffee.position.set(-5.2, FLOOR_HEIGHT, -2.6);
  alessCoffee.rotation.y = Math.PI;
  firstFloorGroup.add(alessCoffee);

  const alessVanity = createDoubleVanity(mats, 1.4, mats.marble);
  alessVanity.position.set(-7.8, FLOOR_HEIGHT, -6.4);
  firstFloorGroup.add(alessVanity);
  const alessShowerGlass = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.3, 1.2), mats.glass);
  alessShowerGlass.position.set(-9.1, FLOOR_HEIGHT + 1.15, -6.05);
  firstFloorGroup.add(alessShowerGlass);

  const alessandroCurtain = createMotorizedCurtains(mats, 3.2, 3.2);
  alessandroCurtain.group.position.set(-1.9, FLOOR_HEIGHT, -8.32);
  firstFloorGroup.add(alessandroCurtain.group);
  registerInteractable(alessandroCurtain.hitbox, {
    id: 'curtain-alessandro_bed',
    type: 'curtain',
    roomId: 'alessandro_bed',
    label: "Alessandro's Curtains",
    sublabel: 'Click to toggle curtains',
  });
  roomRigs.alessandro_bed.curtains.push(alessandroCurtain);

  addWallKnxCluster(firstFloorGroup, 'alessandro_bed', 'ALESSANDRO RM', -0.202, FLOOR_HEIGHT + 1.38, -3.5, -Math.PI / 2, true);
  const hvacAless = createHvacDiffuser(mats, 1.4);
  hvacAless.group.rotation.y = -Math.PI / 2;
  hvacAless.group.position.set(-0.29, FLOOR_HEIGHT + 3.05, -4.4);
  firstFloorGroup.add(hvacAless.group);
  roomRigs.alessandro_bed.hvacs.push(hvacAless);

  const alessAlexa = createAlexaSpeaker(mats);
  alessAlexa.group.position.set(-1.4, FLOOR_HEIGHT + 0.48, -4.45);
  firstFloorGroup.add(alessAlexa.group);
  registerInteractable(alessAlexa.hitbox, {
    id: 'alexa-alessandro_bed',
    type: 'alexa',
    roomId: 'alessandro_bed',
    label: "Alexa · Alessandro's Suite",
    sublabel: 'Click for voice commands',
  });
  roomRigs.alessandro_bed.alexas.push(alessAlexa);

  // --- FAMILY LIVING (North-Center x:-0.1..4.2, z:-8.5..-2.05 + North Balcony) ---
  const famSofa = createCurvedSofa(mats, 1.75, mats.boucleCream);
  famSofa.rotation.y = -Math.PI / 2;
  famSofa.position.set(2.85, FLOOR_HEIGHT, -5.6);
  firstFloorGroup.add(famSofa);

  const famTable = createCoffeeTable(mats, true, mats.travertine);
  famTable.position.set(1.65, FLOOR_HEIGHT, -5.6);
  firstFloorGroup.add(famTable);

  const famDresser = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.8, 0.45), mats.walnut);
  famDresser.position.set(2.4, FLOOR_HEIGHT + 0.4, -2.35);
  firstFloorGroup.add(famDresser);

  const famTv = createSmartTvUnit(mats, tvAnimator.texture, 1.75, 1.0, true);
  famTv.group.position.set(0.06, FLOOR_HEIGHT, -5.6);
  famTv.group.rotation.y = Math.PI / 2;
  firstFloorGroup.add(famTv.group);
  registerInteractable(famTv.hitbox, {
    id: 'tv-family_living',
    type: 'tv',
    roomId: 'family_living',
    label: 'Family Living Smart TV',
    sublabel: 'Click to toggle TV',
  });
  roomRigs.family_living.tvs.push(famTv);

  // North Balcony Lounge Chairs (x=-0.2..4.2, z=-10.3..-8.5)
  [0.9, 3.0].forEach((bx) => {
    const chair = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.55, 0.8), mats.boucleCream);
    chair.position.set(bx, FLOOR_HEIGHT + 0.275, -9.45);
    chair.castShadow = true;
    firstFloorGroup.add(chair);
  });

  const famCurtain = createMotorizedCurtains(mats, 3.0, 3.2);
  famCurtain.group.position.set(2.3, FLOOR_HEIGHT, -8.32);
  firstFloorGroup.add(famCurtain.group);
  registerInteractable(famCurtain.hitbox, {
    id: 'curtain-family_living',
    type: 'curtain',
    roomId: 'family_living',
    label: 'Family Living Balcony Drapes',
    sublabel: 'Click to toggle curtains',
  });
  roomRigs.family_living.curtains.push(famCurtain);

  addWallKnxCluster(firstFloorGroup, 'family_living', 'FAMILY LIVING', 2.4, FLOOR_HEIGHT + 1.38, -2.152, Math.PI, true);
  const hvacFam = createHvacDiffuser(mats, 1.6);
  hvacFam.group.rotation.y = Math.PI / 2;
  hvacFam.group.position.set(0.08, FLOOR_HEIGHT + 3.05, -4.4);
  firstFloorGroup.add(hvacFam.group);
  roomRigs.family_living.hvacs.push(hvacFam);

  const famAlexa = createAlexaSpeaker(mats);
  famAlexa.group.position.set(1.65, FLOOR_HEIGHT + 0.4, -5.6);
  firstFloorGroup.add(famAlexa.group);
  registerInteractable(famAlexa.hitbox, {
    id: 'alexa-family_living',
    type: 'alexa',
    roomId: 'family_living',
    label: 'Alexa · Family Living',
    sublabel: 'Click for voice commands',
  });
  roomRigs.family_living.alexas.push(famAlexa);

  // --- MASTER BEDROOM (North-East x:4.2..8.8, z:-6.8..-3.3) ---
  const masterBed = createLuxuryBed(mats, mats.velvetTaupe, false);
  masterBed.rotation.y = 0;
  masterBed.position.set(6.9, FLOOR_HEIGHT, -5.35);
  firstFloorGroup.add(masterBed);

  const masterTv = createSmartTvUnit(mats, tvAnimator.texture, 1.65, 0.94, true);
  masterTv.group.position.set(7.35, FLOOR_HEIGHT, -3.45);
  masterTv.group.rotation.y = Math.PI;
  firstFloorGroup.add(masterTv.group);
  registerInteractable(masterTv.hitbox, {
    id: 'tv-master_bed',
    type: 'tv',
    roomId: 'master_bed',
    label: 'Master Suite Smart TV',
    sublabel: 'Click to toggle TV',
  });
  roomRigs.master_bed.tvs.push(masterTv);

  const masterCurtain = createMotorizedCurtains(mats, 2.2, 3.2);
  masterCurtain.group.position.set(7.0, FLOOR_HEIGHT, -6.62);
  firstFloorGroup.add(masterCurtain.group);
  registerInteractable(masterCurtain.hitbox, {
    id: 'curtain-master_bed',
    type: 'curtain',
    roomId: 'master_bed',
    label: 'Master Suite Curtains',
    sublabel: 'Click to toggle curtains',
  });
  roomRigs.master_bed.curtains.push(masterCurtain);

  addWallKnxCluster(firstFloorGroup, 'master_bed', 'MASTER SUITE', 6.4, FLOOR_HEIGHT + 1.38, -3.41, Math.PI, true);
  const hvacMaster = createHvacDiffuser(mats, 1.6);
  hvacMaster.group.rotation.y = Math.PI;
  hvacMaster.group.position.set(7.2, FLOOR_HEIGHT + 3.05, -3.48);
  firstFloorGroup.add(hvacMaster.group);
  roomRigs.master_bed.hvacs.push(hvacMaster);

  const masterAlexa = createAlexaSpeaker(mats);
  masterAlexa.group.position.set(5.55, FLOOR_HEIGHT + 0.48, -6.15);
  firstFloorGroup.add(masterAlexa.group);
  registerInteractable(masterAlexa.hitbox, {
    id: 'alexa-master_bed',
    type: 'alexa',
    roomId: 'master_bed',
    label: 'Alexa · Master Suite',
    sublabel: 'Click for voice commands',
  });
  roomRigs.master_bed.alexas.push(masterAlexa);

  // --- MASTER DRESSING & MASTER BATHROOM (`master_bath`: Dressing z:-3.3..1.45 + Bathroom z:1.45..5.8) ---
  // Dressing Wardrobes East & West + Center ISLAND | SEAT | ISLAND
  const masterWardE = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.5, 4.2), mats.walnutSlats);
  masterWardE.position.set(8.4, FLOOR_HEIGHT + 1.25, -0.9);
  firstFloorGroup.add(masterWardE);
  const masterWardW = new THREE.Mesh(new THREE.BoxGeometry(0.52, 2.5, 3.1), mats.walnut);
  masterWardW.position.set(5.12, FLOOR_HEIGHT + 1.25, -0.35);
  firstFloorGroup.add(masterWardW);

  [
    [-1.85, 0.9, 1.15],
    [0.15, 0.9, 1.15],
  ].forEach(([iz, ih, ilen]) => {
    const islandBox = new THREE.Mesh(new THREE.BoxGeometry(0.85, ih, ilen), mats.walnutSlats);
    islandBox.position.set(6.8, FLOOR_HEIGHT + ih / 2, iz);
    islandBox.castShadow = true;
    firstFloorGroup.add(islandBox);
    const islandTop = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, ilen + 0.04), mats.marble);
    islandTop.position.set(6.8, FLOOR_HEIGHT + ih + 0.02, iz);
    firstFloorGroup.add(islandTop);
  });
  const dressingSeat = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.45, 0.65), mats.boucleCream);
  dressingSeat.position.set(6.8, FLOOR_HEIGHT + 0.225, -0.85);
  firstFloorGroup.add(dressingSeat);

  // Master Bathroom: Freestanding Oval Soaking Tub + Storage + Double Vanity + Shower Glass
  const tub = createBathtubAndVanity(mats);
  tub.rotation.y = 0;
  tub.position.set(7.65, FLOOR_HEIGHT, 3.6);
  firstFloorGroup.add(tub);

  const masterVanity = createDoubleVanity(mats, 1.85, mats.marble);
  masterVanity.position.set(4.92, FLOOR_HEIGHT, 3.85);
  masterVanity.rotation.y = Math.PI / 2;
  firstFloorGroup.add(masterVanity);

  const masterStorage = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.35, 0.48), mats.walnut);
  masterStorage.position.set(6.8, FLOOR_HEIGHT + 1.175, 1.8);
  firstFloorGroup.add(masterStorage);

  const masterShowerGlass = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.35, 1.45), mats.glass);
  masterShowerGlass.position.set(6.6, FLOOR_HEIGHT + 1.175, 4.9);
  firstFloorGroup.add(masterShowerGlass);

  addWallKnxCluster(firstFloorGroup, 'master_bath', 'MASTER SPA', 6.45, FLOOR_HEIGHT + 1.38, 1.56, 0, true);
  const hvacBath = createHvacDiffuser(mats, 1.3);
  hvacBath.group.position.set(6.8, FLOOR_HEIGHT + 3.05, -2.95);
  firstFloorGroup.add(hvacBath.group);
  roomRigs.master_bath.hvacs.push(hvacBath);

  const bathSensor = createPirSensor(mats);
  bathSensor.group.position.set(7.0, FLOOR_HEIGHT + WALL_HEIGHT - 0.02, 3.2);
  firstFloorGroup.add(bathSensor.group);
  roomRigs.master_bath.sensors.push(bathSensor);

  // --- ROSSELLA'S SUITE & BATHROOM (West Wing x:-10.5..-4.2, z:-2.2..5.4) ---
  // Burgundy Arched Chrome-Stud Headboard + Circular Leopard-Trim Bed (backed onto Elevator shaft x=-4.35)
  const rossellaBed = createBurgundyArchCircularBed(mats);
  rossellaBed.rotation.y = -Math.PI / 2;
  rossellaBed.position.set(-5.75, FLOOR_HEIGHT, 2.15);
  firstFloorGroup.add(rossellaBed);

  // North Dressing Zone: ISLAND&DRESSER + Burgundy Ribbed Vanity + Wardrobes
  const rossIsland = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.88, 1.65), mats.walnutSlats);
  rossIsland.position.set(-7.4, FLOOR_HEIGHT + 0.44, -0.7);
  rossIsland.castShadow = true;
  firstFloorGroup.add(rossIsland);
  const rossIslandTop = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.04, 1.7), mats.calacattaViola);
  rossIslandTop.position.set(-7.4, FLOOR_HEIGHT + 0.9, -0.7);
  firstFloorGroup.add(rossIslandTop);

  const rossDresser = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.78, 0.48), mats.burgundyVelvet);
  rossDresser.position.set(-5.95, FLOOR_HEIGHT + 0.39, -1.9);
  firstFloorGroup.add(rossDresser);
  const rossWardrobe = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.45, 0.52), mats.walnut);
  rossWardrobe.position.set(-8.5, FLOOR_HEIGHT + 1.225, -1.9);
  firstFloorGroup.add(rossWardrobe);

  // West Wall TV + Linear Fireplace + Cream Retro SMEG Coffee Corner
  const rossellaTv = createSmartTvUnit(mats, tvAnimator.texture, 1.45, 0.84, false);
  rossellaTv.group.position.set(-10.32, FLOOR_HEIGHT + 0.25, 2.1);
  rossellaTv.group.rotation.y = Math.PI / 2;
  firstFloorGroup.add(rossellaTv.group);
  registerInteractable(rossellaTv.hitbox, {
    id: 'tv-rossella_bed',
    type: 'tv',
    roomId: 'rossella_bed',
    label: "Rossella's Smart TV",
    sublabel: 'Click to toggle TV',
  });
  roomRigs.rossella_bed.tvs.push(rossellaTv);

  const rossFire = createLinearFireplaceConsole(mats, 2.0, mats.calacattaViola);
  rossFire.rotation.y = Math.PI / 2;
  rossFire.position.set(-10.34, FLOOR_HEIGHT, 2.1);
  firstFloorGroup.add(rossFire);

  const rossSmeg = createSmegCoffeeCorner(mats);
  rossSmeg.rotation.y = Math.PI / 2;
  rossSmeg.position.set(-10.08, FLOOR_HEIGHT, 0.55);
  firstFloorGroup.add(rossSmeg);

  // South Rossella's Bathroom (z=3.6..5.4): Calacatta Viola Vanity + Shower + WC
  const rossVanity = createDoubleVanity(mats, 1.45, mats.calacattaViola);
  rossVanity.position.set(-5.3, FLOOR_HEIGHT, 5.02);
  rossVanity.rotation.y = Math.PI;
  firstFloorGroup.add(rossVanity);

  const rossShowerGlass = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.3, 1.4), mats.glass);
  rossShowerGlass.position.set(-8.6, FLOOR_HEIGHT + 1.15, 4.5);
  firstFloorGroup.add(rossShowerGlass);

  const rossellaCurtain = createMotorizedCurtains(mats, 2.6, 3.2);
  rossellaCurtain.group.position.set(-10.32, FLOOR_HEIGHT, 2.0);
  rossellaCurtain.group.rotation.y = Math.PI / 2;
  firstFloorGroup.add(rossellaCurtain.group);
  registerInteractable(rossellaCurtain.hitbox, {
    id: 'curtain-rossella_bed',
    type: 'curtain',
    roomId: 'rossella_bed',
    label: "Rossella's Curtains",
    sublabel: 'Click to toggle curtains',
  });
  roomRigs.rossella_bed.curtains.push(rossellaCurtain);

  addWallKnxCluster(firstFloorGroup, 'rossella_bed', 'ROSSELLA RM', -4.302, FLOOR_HEIGHT + 1.38, -0.45, -Math.PI / 2, true);
  const hvacRoss = createHvacDiffuser(mats, 1.4);
  hvacRoss.group.rotation.y = -Math.PI / 2;
  hvacRoss.group.position.set(-4.39, FLOOR_HEIGHT + 3.05, -0.4);
  firstFloorGroup.add(hvacRoss.group);
  roomRigs.rossella_bed.hvacs.push(hvacRoss);

  // --- REBECCA'S SUITE & BATHROOM (South-Center x:-4.2..4.5, z:1.45..6.2) ---
  // Main Bedroom (x=-1.35..1.8): Saucer Halo Chandelier, Triple-Globe Sconces, Bed on West Partition, Panther Art North Wall
  const rebeccaBed = createLuxuryBed(mats, mats.boucleCream, false);
  rebeccaBed.position.set(-0.2, FLOOR_HEIGHT, 3.85);
  rebeccaBed.rotation.y = Math.PI / 2;
  firstFloorGroup.add(rebeccaBed);

  const saucerChand = createSaucerHaloChandelier(mats);
  saucerChand.group.position.set(0.25, FLOOR_HEIGHT + WALL_HEIGHT, 3.7);
  firstFloorGroup.add(saucerChand.group);
  roomRigs.rebecca_bed.chandelierMat = saucerChand.emissiveMat;

  [-2.55, 5.15].forEach((_sz, idx) => {
    const sconce = createGlobeSconce(mats);
    sconce.rotation.y = Math.PI / 2;
    sconce.position.set(-1.24, FLOOR_HEIGHT + 1.75, idx === 0 ? 2.65 : 5.05);
    firstFloorGroup.add(sconce);
  });

  // North Feature Wall (z=1.58): Black Panther Artwork + Twin Tall Floor Mirrors
  const pantherMat = trackMat(
    new THREE.MeshStandardMaterial({ map: tex.pantherArt, roughness: 0.4 })
  );
  const pantherFrame = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.45, 0.04), pantherMat);
  pantherFrame.position.set(0.25, FLOOR_HEIGHT + 1.65, 1.58);
  firstFloorGroup.add(pantherFrame);
  [-0.55, 1.05].forEach((mx) => {
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.05, 0.03), mats.mirrorGlass);
    mirror.position.set(mx, FLOOR_HEIGHT + 1.25, 1.58);
    firstFloorGroup.add(mirror);
  });

  const rebeccaTv = createSmartTvUnit(mats, tvAnimator.texture, 1.45, 0.84, true);
  rebeccaTv.group.position.set(1.66, FLOOR_HEIGHT, 3.85);
  rebeccaTv.group.rotation.y = -Math.PI / 2;
  firstFloorGroup.add(rebeccaTv.group);
  registerInteractable(rebeccaTv.hitbox, {
    id: 'tv-rebecca_bed',
    type: 'tv',
    roomId: 'rebecca_bed',
    label: "Rebecca's Smart TV",
    sublabel: 'Click to toggle TV',
  });
  roomRigs.rebecca_bed.tvs.push(rebeccaTv);

  // West Wardrobe Gallery (x=-4.2..-1.35) + Ivory Closets + SMEG Coffee Corner + South Balcony Access
  const rebWardrobe = new THREE.Mesh(new THREE.BoxGeometry(0.54, 2.45, 2.8), mats.boucleCream);
  rebWardrobe.position.set(-3.82, FLOOR_HEIGHT + 1.225, 3.1);
  firstFloorGroup.add(rebWardrobe);

  const rebCoffee = createSmegCoffeeCorner(mats);
  rebCoffee.position.set(-3.72, FLOOR_HEIGHT, 5.15);
  rebCoffee.rotation.y = Math.PI / 2;
  firstFloorGroup.add(rebCoffee);

  // Rebecca's Bathroom (x=1.8..4.5, z=1.45..5.8): Calacatta Gold Vanity, Teardrop Pendant, Fluted Shower Glass
  const rebVanity = createDoubleVanity(mats, 1.5, mats.patagoniaAmber);
  rebVanity.position.set(4.12, FLOOR_HEIGHT, 3.5);
  rebVanity.rotation.y = -Math.PI / 2;
  firstFloorGroup.add(rebVanity);

  const rebShowerGlass = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.35, 0.05), mats.glass);
  rebShowerGlass.position.set(3.5, FLOOR_HEIGHT + 1.175, 4.75);
  firstFloorGroup.add(rebShowerGlass);

  const rebCurtain = createMotorizedCurtains(mats, 2.3, 3.2);
  rebCurtain.group.position.set(0.25, FLOOR_HEIGHT, 5.62);
  rebCurtain.group.rotation.y = Math.PI;
  firstFloorGroup.add(rebCurtain.group);
  registerInteractable(rebCurtain.hitbox, {
    id: 'curtain-rebecca_bed',
    type: 'curtain',
    roomId: 'rebecca_bed',
    label: "Rebecca's Curtains",
    sublabel: 'Click to toggle curtains',
  });
  roomRigs.rebecca_bed.curtains.push(rebCurtain);

  addWallKnxCluster(firstFloorGroup, 'rebecca_bed', 'REBECCA RM', 1.698, FLOOR_HEIGHT + 1.38, 2.2, -Math.PI / 2, true);
  const hvacReb = createHvacDiffuser(mats, 1.4);
  hvacReb.group.rotation.y = -Math.PI / 2;
  hvacReb.group.position.set(1.72, FLOOR_HEIGHT + 3.05, 3.2);
  firstFloorGroup.add(hvacReb.group);
  roomRigs.rebecca_bed.hvacs.push(hvacReb);

  const rebeccaAlexa = createAlexaSpeaker(mats);
  rebeccaAlexa.group.position.set(-0.25, FLOOR_HEIGHT + 0.48, 2.55);
  firstFloorGroup.add(rebeccaAlexa.group);
  registerInteractable(rebeccaAlexa.hitbox, {
    id: 'alexa-rebecca_bed',
    type: 'alexa',
    roomId: 'rebecca_bed',
    label: "Alexa · Rebecca's Suite",
    sublabel: 'Click for voice commands',
  });
  roomRigs.rebecca_bed.alexas.push(rebeccaAlexa);

  // =========================================================================
  // 5. ARCHITECTURAL ROOF SLAB & SUNLIGHT KEY RIG
  // =========================================================================
  const roofY = FLOOR_HEIGHT + WALL_HEIGHT + 0.14;
  const roofMain = new THREE.Mesh(
    new THREE.BoxGeometry(19.6, 0.28, 14.8),
    mats.travertine
  );
  roofMain.position.set(-0.85, roofY, -1.3);
  roofMain.castShadow = true;
  roofMain.receiveShadow = true;
  roofGroup.add(roofMain);

  const roofTrim = new THREE.Mesh(
    new THREE.BoxGeometry(19.8, 0.12, 15.0),
    mats.darkMetal
  );
  roofTrim.position.set(-0.85, roofY + 0.12, -1.3);
  roofGroup.add(roofTrim);

  // Main Sun/Moon Key Light
  const sunLight = new THREE.DirectionalLight(0xffe7c2, 2.2);
  sunLight.position.set(16, 22, -18);
  sunLight.castShadow = !isSoftwareGl;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 70;
  sunLight.shadow.camera.left = -22;
  sunLight.shadow.camera.right = 22;
  sunLight.shadow.camera.top = 22;
  sunLight.shadow.camera.bottom = -22;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.02;
  scene.add(sunLight);

  function getFloorElevation(x: number, z: number, currentY: number): number {
    if (
      x >= elevX - 0.72 &&
      x <= elevX + 0.72 &&
      z >= elevZ - 0.72 &&
      z <= elevZ + 0.72
    ) {
      return elevator.currentY;
    }

    if (x >= 1.2 && x <= 3.55 && z >= 0.32 && z <= 1.38 && currentY < 1.8) {
      const t = THREE.MathUtils.clamp((x - 1.25) / 2.3, 0, 1);
      return t * (FLOOR_HEIGHT / 3);
    }

    if (
      x >= 3.55 &&
      x <= 4.7 &&
      z >= 0.32 &&
      z <= 1.38 &&
      currentY >= 0.7 &&
      currentY <= 2.1
    ) {
      return FLOOR_HEIGHT / 3;
    }

    if (
      x >= 3.55 &&
      x <= 4.7 &&
      z >= -0.85 &&
      z <= 0.32 &&
      currentY >= 0.7 &&
      currentY <= 3.1
    ) {
      const t = THREE.MathUtils.clamp((0.35 - z) / 1.2, 0, 1);
      return FLOOR_HEIGHT / 3 + t * (FLOOR_HEIGHT / 3);
    }

    if (
      x >= 3.55 &&
      x <= 4.7 &&
      z >= -2.0 &&
      z <= -0.85 &&
      currentY >= 1.9 &&
      currentY <= 3.5
    ) {
      return (2 * FLOOR_HEIGHT) / 3;
    }

    if (x >= 1.1 && x <= 3.55 && z >= -2.0 && z <= -0.85 && currentY >= 1.9) {
      const t = THREE.MathUtils.clamp((3.55 - x) / 2.3, 0, 1);
      return (2 * FLOOR_HEIGHT) / 3 + t * (FLOOR_HEIGHT / 3);
    }

    return currentY >= 2.2 ? FLOOR_HEIGHT : 0;
  }

  return {
    root,
    groundGroup,
    firstFloorGroup,
    roofGroup,
    exteriorGroup,
    lightPool,
    roomRigs,
    doors,
    faceReaders,
    elevator,
    stairs,
    colliders,
    interactables,
    outdoorCinemaTv,
    outdoorHetafeLightPos,
    outdoorHetafeIntensity,
    outdoorHetafeMats,
    leakSensorLed,
    sunLight,
    tvAnimator,
    getFloorElevation,
    dispose: () => {
      tvAnimator.dispose();
      localMaterials.forEach((m) => m.dispose());
      Object.values(roomRigs).forEach((rig) => {
        rig.hvacDials.forEach((d) => d.dialTex.dispose());
      });
    },
  };
}
