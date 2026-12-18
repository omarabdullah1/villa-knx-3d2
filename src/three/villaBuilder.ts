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
  createAccessControlTerminal,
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
  poolWaterMat: THREE.MeshPhysicalMaterial;
  poolSteamSprites: THREE.Sprite[];
  poolSteamTex: THREE.CanvasTexture;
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
    isLuxuryEntrance = false,
    swingSign: 1 | -1 = 1
  ) {
    const frame = new THREE.Group();
    frame.position.set(x, baseY, z);
    frame.rotation.y = rotY;
    parent.add(frame);

    const doorH = isLuxuryEntrance ? 2.85 : 2.45;
    const archR = width / 2;
    const springY = isLuxuryEntrance ? doorH - archR : doorH;
    const jambThick = isLuxuryEntrance ? 0.3 : 0.18;
    const jambW = isLuxuryEntrance ? 0.12 : 0.08;
    const jambH = isLuxuryEntrance ? springY + 0.02 : doorH + 0.08;
    const jambL = new THREE.Mesh(
      new THREE.BoxGeometry(jambThick, jambH, jambW),
      mats.darkMetal
    );
    jambL.position.set(0, jambH / 2, -width / 2 - jambW / 2);
    jambL.castShadow = true;
    frame.add(jambL);

    const jambR = jambL.clone();
    jambR.position.z = width / 2 + jambW / 2;
    frame.add(jambR);

    if (!isLuxuryEntrance) {
      const header = new THREE.Mesh(
        new THREE.BoxGeometry(jambThick, 0.1, width + jambW * 2),
        mats.darkMetal
      );
      header.position.set(0, doorH + 0.06, 0);
      frame.add(header);

      const transomH = WALL_HEIGHT - (doorH + 0.1);
      if (transomH > 0.05) {
        const transom = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, transomH, width + jambW * 2),
          mats.plaster
        );
        transom.position.set(0, doorH + 0.1 + transomH / 2, 0);
        frame.add(transom);
      }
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
      const R = archR;
      const leafW = width / 2 - 0.015;
      const arcSegs = 32;
      const archTopAt = (u: number) => {
        const dz = R - u;
        return springY + Math.sqrt(Math.max(0, R * R - dz * dz));
      };

      // Shape coords: X = distance from outer pivot (or centered frame Z), Y = height.
      const addArchPiece = (
        target: THREE.Group,
        shape: THREE.Shape,
        depth: number,
        mat: THREE.Material,
        align: 1 | -1 | 0,
        baseY = 0
      ) => {
        const mesh = new THREE.Mesh(
          new THREE.ExtrudeGeometry(shape, {
            depth,
            bevelEnabled: false,
            curveSegments: 24,
          }),
          mat
        );
        if (align === 0) {
          mesh.rotation.y = -Math.PI / 2;
          mesh.position.x = depth / 2;
        } else {
          mesh.rotation.y = align === 1 ? -Math.PI / 2 : Math.PI / 2;
          mesh.position.x = align === 1 ? depth / 2 : -depth / 2;
        }
        mesh.position.y = baseY;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        target.add(mesh);
        return mesh;
      };

      const makeLeafShape = (inset: number, bottomInset: number) => {
        const s = new THREE.Shape();
        const u0 = inset;
        const u1 = leafW - inset;
        const yBottom = bottomInset;
        const topAt = (u: number) => Math.max(yBottom + 0.03, archTopAt(u) - inset);
        s.moveTo(u0, yBottom);
        s.lineTo(u0, topAt(u0));
        const steps = 28;
        for (let i = 1; i <= steps; i++) {
          const u = u0 + ((u1 - u0) * i) / steps;
          s.lineTo(u, topAt(u));
        }
        s.lineTo(u1, yBottom);
        s.closePath();
        return s;
      };

      const leafOuter = makeLeafShape(0, 0);
      const leafBandShape = makeLeafShape(0, 0);
      leafBandShape.holes.push(makeLeafShape(0.075, 0.11));
      const leafCoreShape = makeLeafShape(0.062, 0.095);

      const buildLuxuryLeaf = (leafPivot: THREE.Group, dirSign: 1 | -1) => {
        // Recessed arched walnut slab
        addArchPiece(leafPivot, leafCoreShape, 0.066, mats.walnutSlats, dirSign);

        // Dark bronze arched border frame (stiles, bottom rail & arch head)
        addArchPiece(leafPivot, leafBandShape, 0.086, mats.darkMetal, dirSign);

        // Slim brass inlay strip following the meeting-stile side
        const inlayU = leafW - 0.175;
        const inlayBottom = 0.17;
        const inlayTop = archTopAt(inlayU) - 0.115;
        const inlay = new THREE.Mesh(
          new THREE.BoxGeometry(0.08, inlayTop - inlayBottom, 0.024),
          mats.brass
        );
        inlay.position.set(0, (inlayTop + inlayBottom) / 2, dirSign * inlayU);
        leafPivot.add(inlay);

        // Long vertical brass pull bars mounted on the meeting stiles
        const pullU = leafW - 0.045;
        [-0.085, 0.085].forEach((hx) => {
          const pullBar = new THREE.Mesh(
            new THREE.CylinderGeometry(0.019, 0.019, 1.34, 14),
            mats.brass
          );
          pullBar.position.set(hx, 1.26, dirSign * pullU);
          pullBar.castShadow = true;
          leafPivot.add(pullBar);

          [0.78, 1.74].forEach((sy) => {
            const standoff = new THREE.Mesh(
              new THREE.CylinderGeometry(0.012, 0.012, 0.09, 8),
              mats.brass
            );
            standoff.rotation.z = Math.PI / 2;
            standoff.position.set(hx > 0 ? 0.047 : -0.047, sy, dirSign * pullU);
            leafPivot.add(standoff);
          });
        });

        // Arch-shaped invisible hit target matching the leaf silhouette
        const leafHit = new THREE.Mesh(
          new THREE.ExtrudeGeometry(leafOuter, {
            depth: 0.36,
            bevelEnabled: false,
            curveSegments: 16,
          }),
          new THREE.MeshBasicMaterial({ visible: false })
        );
        leafHit.rotation.y = dirSign === 1 ? -Math.PI / 2 : Math.PI / 2;
        leafHit.position.x = dirSign === 1 ? 0.18 : -0.18;
        leafPivot.add(leafHit);
        registerInteractable(leafHit, {
          id: dirSign === 1 ? id : `${id}-r`,
          type: 'door',
          roomId,
          label,
          sublabel: 'Click or press E · Face ID / Access Control entrance',
        });
      };

      buildLuxuryLeaf(pivot, 1);

      pivotRight = new THREE.Group();
      pivotRight.position.set(0, 0, width / 2);
      frame.add(pivotRight);
      buildLuxuryLeaf(pivotRight, -1);

      // Plaster spandrel filling above the arch up to wall head
      const spandrelShape = new THREE.Shape();
      spandrelShape.moveTo(-R, WALL_HEIGHT);
      spandrelShape.lineTo(R, WALL_HEIGHT);
      spandrelShape.lineTo(R, springY);
      for (let i = 1; i <= arcSegs; i++) {
        const a = (i / arcSegs) * Math.PI;
        spandrelShape.lineTo(Math.cos(a) * R, springY + Math.sin(a) * R);
      }
      spandrelShape.lineTo(-R, springY);
      spandrelShape.closePath();
      addArchPiece(frame, spandrelShape, 0.17, mats.plaster, 0);

      // Dark bronze semicircular arch surround (aligned with jamb outer edges)
      const ringDepth = 0.34;
      const ringOuterR = R + jambW;
      const ringShape = new THREE.Shape();
      for (let i = 0; i <= arcSegs; i++) {
        const a = (i / arcSegs) * Math.PI;
        const px = Math.cos(a) * ringOuterR;
        const py = Math.sin(a) * ringOuterR;
        if (i === 0) ringShape.moveTo(px, py);
        else ringShape.lineTo(px, py);
      }
      ringShape.lineTo(-R, 0);
      for (let i = 1; i <= arcSegs; i++) {
        const a = Math.PI - (i / arcSegs) * Math.PI;
        ringShape.lineTo(Math.cos(a) * R, Math.sin(a) * R);
      }
      ringShape.closePath();
      addArchPiece(frame, ringShape, ringDepth, mats.darkMetal, 0, springY);

      const portalGlowMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xffdfab,
          emissive: 0xffb85c,
          emissiveIntensity: 1.5,
        })
      );

      // Warm LED reveals along the exterior jamb faces
      [-1, 1].forEach((side) => {
        const strip = new THREE.Mesh(
          new THREE.BoxGeometry(0.022, springY - 0.06, 0.022),
          portalGlowMat
        );
        strip.position.set(
          -(jambThick / 2 + 0.006),
          springY / 2,
          side * (R + jambW / 2)
        );
        frame.add(strip);
      });

      // Arch LED halo on the exterior face of the bronze arch
      const haloInnerR = R + 0.032;
      const haloOuterR = R + 0.064;
      const haloShape = new THREE.Shape();
      for (let i = 0; i <= arcSegs; i++) {
        const a = (i / arcSegs) * Math.PI;
        const px = Math.cos(a) * haloOuterR;
        const py = Math.sin(a) * haloOuterR;
        if (i === 0) haloShape.moveTo(px, py);
        else haloShape.lineTo(px, py);
      }
      haloShape.lineTo(-haloInnerR, 0);
      for (let i = 1; i <= arcSegs; i++) {
        const a = Math.PI - (i / arcSegs) * Math.PI;
        haloShape.lineTo(Math.cos(a) * haloInnerR, Math.sin(a) * haloInnerR);
      }
      haloShape.closePath();
      const halo = addArchPiece(frame, haloShape, 0.014, portalGlowMat, 0, springY);
      halo.position.x = -(ringDepth / 2) - 0.002;
      halo.castShadow = false;

      const sill = new THREE.Mesh(
        new THREE.BoxGeometry(0.34, 0.025, width + 0.24),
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

      // Smart lock status LED on the meeting stile (amber locked / green unlocked)
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.045, 0.022), lockLedMat);
      led.position.set(0, 1.46, leafW - 0.045);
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
      openAngle: Math.PI * 0.48 * swingSign,
      lockLedMat,
      collider,
    });
  }

  // Double-leaf glazed French door set along an east-west wall (plan X axis).
  // swingSign 1 = leaves swing north (-Z / inward), -1 = south (+Z).
  function addGlassFrenchDoor(
    parent: THREE.Group,
    id: string,
    roomId: RoomId,
    label: string,
    px: number,
    pz: number,
    width: number,
    floor: FloorLevel,
    swingSign: 1 | -1 = 1
  ) {
    const x = ax(px);
    const z = az(pz);
    const baseY = FLOOR_HEIGHT;
    const doorH = 2.55;
    const frame = new THREE.Group();
    frame.position.set(x, baseY, z);
    frame.rotation.y = Math.PI / 2; // local Z runs along world +X
    parent.add(frame);

    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.17, doorH + 0.08, 0.09), mats.darkMetal);
    jamb.position.set(0, (doorH + 0.08) / 2, -width / 2 - 0.045);
    frame.add(jamb);
    const jambR = jamb.clone();
    jambR.position.z = width / 2 + 0.045;
    frame.add(jambR);

    const header = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.12, width + 0.18), mats.darkMetal);
    header.position.set(0, doorH + 0.06, 0);
    frame.add(header);

    const transomH = WALL_HEIGHT - (doorH + 0.12);
    if (transomH > 0.05) {
      const transom = new THREE.Mesh(new THREE.BoxGeometry(0.19, transomH, width + 0.18), mats.plaster);
      transom.position.set(0, doorH + 0.12 + transomH / 2, 0);
      frame.add(transom);
    }

    const sill = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.025, width + 0.2), mats.brass);
    sill.position.y = 0.0125;
    frame.add(sill);

    const lockLedMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x10b981,
        emissiveIntensity: 1.4,
      })
    );

    const leafW = width / 2 - 0.015;
    const buildLeaf = (leafPivot: THREE.Group, dirSign: 1 | -1) => {
      const centerZ = dirSign * (leafW / 2);
      const leafH = doorH - 0.12;
      const cy = 0.08 + leafH / 2;

      const stileOuter = new THREE.Mesh(new THREE.BoxGeometry(0.065, leafH, 0.075), mats.darkMetal);
      stileOuter.position.set(0, cy, dirSign * 0.04);
      stileOuter.castShadow = true;
      leafPivot.add(stileOuter);

      const stileInner = new THREE.Mesh(new THREE.BoxGeometry(0.065, leafH, 0.075), mats.darkMetal);
      stileInner.position.set(0, cy, dirSign * (leafW - 0.04));
      stileInner.castShadow = true;
      leafPivot.add(stileInner);

      const railTop = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.1, leafW - 0.1), mats.darkMetal);
      railTop.position.set(0, 0.08 + leafH - 0.05, centerZ);
      leafPivot.add(railTop);

      const railBot = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.12, leafW - 0.1), mats.darkMetal);
      railBot.position.set(0, 0.08 + 0.06, centerZ);
      leafPivot.add(railBot);

      const pane = new THREE.Mesh(new THREE.BoxGeometry(0.02, leafH - 0.24, leafW - 0.16), mats.glass);
      pane.position.set(0, cy, centerZ);
      pane.renderOrder = 4;
      leafPivot.add(pane);

      const pull = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.32, 10), mats.brass);
      pull.position.set(0.055, 1.12, dirSign * (leafW - 0.13));
      leafPivot.add(pull);
      const pullIn = pull.clone();
      pullIn.position.x = -0.055;
      leafPivot.add(pullIn);

      const hit = new THREE.Mesh(
        new THREE.BoxGeometry(0.3, leafH, leafW),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hit.position.set(0, cy, centerZ);
      leafPivot.add(hit);
      registerInteractable(hit, {
        id: dirSign === 1 ? id : `${id}-r`,
        type: 'door',
        roomId,
        label,
        sublabel: 'Click or press E to open / close French doors',
      });
    };

    const pivot = new THREE.Group();
    pivot.position.set(0, 0, -width / 2);
    frame.add(pivot);
    buildLeaf(pivot, 1);

    const led = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 0.012), lockLedMat);
    led.position.set(0.036, 1.32, -width / 2 + leafW - 0.12);
    pivot.add(led);

    const pivotRight = new THREE.Group();
    pivotRight.position.set(0, 0, width / 2);
    frame.add(pivotRight);
    buildLeaf(pivotRight, -1);

    const collider: ColliderBox = {
      minX: x - width / 2 - 0.14,
      maxX: x + width / 2 + 0.14,
      minZ: z - 0.2,
      maxZ: z + 0.2,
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
      openAngle: Math.PI * 0.48 * swingSign,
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
    floor: FloorLevel,
    variant: 'standard' | 'entrance' = 'standard'
  ) {
    const reader: FaceDetectionAssembly =
      variant === 'entrance'
        ? createAccessControlTerminal(mats, doorLabel)
        : createFaceDetectionTerminal(mats, doorLabel);
    reader.group.position.set(x, y, z);
    reader.group.rotation.y = rotY;
    parent.add(reader.group);

    registerInteractable(reader.hitbox, {
      id,
      type: 'face_id',
      roomId,
      label:
        variant === 'entrance'
          ? `Access Control · ${doorLabel}`
          : `Face Detection · ${doorLabel}`,
      sublabel:
        variant === 'entrance'
          ? 'Click or press E for Face ID / PIN / Card unlock'
          : 'Click or press E for Face ID biometric unlock',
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
  // PLAN -> APP COORDINATE HELPERS (appX = planX - 8.2, appZ = planZ - 8.45)
  // =========================================================================
  const OX = 8.2;
  const OZ = 8.45;
  const ax = (x: number) => x - OX;
  const az = (z: number) => z - OZ;
  const wPlan = (
    parent: THREE.Group,
    px1: number,
    pz1: number,
    px2: number,
    pz2: number,
    baseY: number,
    height: number,
    thickness: number,
    floor: FloorLevel,
    mat: THREE.Material = mats.plaster,
    addCollider = true
  ) => addWall(parent, ax(px1), az(pz1), ax(px2), az(pz2), baseY, height, thickness, floor, mat, addCollider);
  const gPlan = (
    parent: THREE.Group,
    px1: number,
    pz1: number,
    px2: number,
    pz2: number,
    baseY: number,
    height: number,
    floor: FloorLevel,
    isSliding = false
  ) => addGlassWindowWall(parent, ax(px1), az(pz1), ax(px2), az(pz2), baseY, height, floor, isSliding);
  const oPlan = (
    parent: THREE.Group,
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    baseY: number,
    mat: THREE.Material
  ) => addFloorOverlay(parent, ax(x1), az(z1), ax(x2), az(z2), baseY, mat);
  const dPlan = (
    parent: THREE.Group,
    id: string,
    roomId: RoomId,
    label: string,
    px: number,
    pz: number,
    baseY: number,
    rotY: number,
    width: number,
    floor: FloorLevel,
    isLuxury = false,
    swingSign: 1 | -1 = 1
  ) => addSmartDoor(parent, id, roomId, label, ax(px), az(pz), baseY, rotY, width, floor, isLuxury, swingSign);
  const frPlan = (
    parent: THREE.Group,
    id: string,
    roomId: RoomId,
    label: string,
    px: number,
    py: number,
    pz: number,
    rotY: number,
    floor: FloorLevel,
    variant: 'standard' | 'entrance' = 'standard'
  ) =>
    addFaceDetectionReader(
      parent,
      id,
      roomId,
      label,
      ax(px),
      py,
      az(pz),
      rotY,
      floor,
      variant
    );
  const P = (px: number, py: number, pz: number) => new THREE.Vector3(ax(px), py, az(pz));

  // =========================================================================
  // 1. EXTERIOR ARCHITECTURE, NORTH SWIMMING POOL & OUTDOOR CINEMA
  // =========================================================================
  const lawnMat = trackMat(
    new THREE.MeshStandardMaterial({ map: tex.grass, roughness: 0.92, metalness: 0 })
  );
  const groundLawn = new THREE.Mesh(new THREE.PlaneGeometry(95, 95), lawnMat);
  groundLawn.rotation.x = -Math.PI / 2;
  groundLawn.position.y = -0.07;
  groundLawn.receiveShadow = true;
  exteriorGroup.add(groundLawn);

  // Unified North Travertine Pool & Poolside Cinema Deck (meets new north facade at z = -8.45)
  const northTerrace = new THREE.Mesh(new THREE.BoxGeometry(20.0, 0.14, 13.75), mats.travertine);
  northTerrace.position.set(-0.8, -0.02, -15.38);
  northTerrace.receiveShadow = true;
  exteriorGroup.add(northTerrace);

  // --- SWIMMING POOL (kept in place: x=-7.0..5.0, z=-15.2..-11.0) ---
  const poolTileMat = trackMat(
    new THREE.MeshStandardMaterial({ map: tex.poolTile, roughness: 0.25, metalness: 0.05 })
  );
  const poolBasin = new THREE.Mesh(new THREE.BoxGeometry(12.0, 0.72, 4.2), poolTileMat);
  poolBasin.position.set(-1.0, -0.24, -13.1);
  exteriorGroup.add(poolBasin);

  const copingN = new THREE.Mesh(new THREE.BoxGeometry(12.72, 0.08, 0.36), mats.travertine);
  copingN.position.set(-1.0, 0.07, -15.38);
  const copingS = copingN.clone();
  copingS.position.z = -10.82;
  const copingW = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 4.92), mats.travertine);
  copingW.position.set(-7.18, 0.07, -13.1);
  const copingE = copingW.clone();
  copingE.position.x = 5.18;
  exteriorGroup.add(copingN, copingS, copingW, copingE);

  const sunShelf = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.36, 4.0), poolTileMat);
  sunShelf.position.set(-5.85, -0.1, -13.1);
  exteriorGroup.add(sunShelf);
  for (let ps = 0; ps < 3; ps++) {
    const pStep = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.14, 1.4), poolTileMat);
    pStep.position.set(-4.6 + ps * 0.34, -0.02 - ps * 0.1, -11.75);
    exteriorGroup.add(pStep);
  }

  const poolWaterMat = trackMat(mats.water.clone());
  const poolWater = new THREE.Mesh(new THREE.BoxGeometry(11.75, 0.06, 3.95), poolWaterMat);
  poolWater.position.set(-1.0, 0.04, -13.1);
  exteriorGroup.add(poolWater);
  registerInteractable(poolWater, {
    id: 'pool-water',
    type: 'pool',
    roomId: 'outdoor_cinema',
    label: 'Swimming Pool · Water Temperature',
    sublabel: 'Click to view & adjust water temperature',
  });

  // Subtle steam wisps shown above the pool when the heated water reaches spa temperatures
  const steamCanvas = document.createElement('canvas');
  steamCanvas.width = 64;
  steamCanvas.height = 64;
  const steamCtx = steamCanvas.getContext('2d');
  if (steamCtx) {
    const grad = steamCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,0.55)');
    grad.addColorStop(0.5, 'rgba(255,255,255,0.18)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    steamCtx.fillStyle = grad;
    steamCtx.fillRect(0, 0, 64, 64);
  }
  const poolSteamTex = new THREE.CanvasTexture(steamCanvas);
  const poolSteamSprites: THREE.Sprite[] = [];
  for (let si = 0; si < 12; si++) {
    const steamMat = trackMat(
      new THREE.SpriteMaterial({
        map: poolSteamTex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        color: 0xe6fbff,
      })
    );
    const wisp = new THREE.Sprite(steamMat);
    const col = si % 6;
    const row = Math.floor(si / 6);
    wisp.position.set(
      -5.4 + col * 1.85 + (row === 0 ? 0.35 : -0.45),
      0.3,
      -14.25 + row * 2.3 + (col % 2 === 0 ? 0.25 : -0.25)
    );
    wisp.scale.set(1.4, 0.85, 1);
    wisp.visible = false;
    exteriorGroup.add(wisp);
    poolSteamSprites.push(wisp);
  }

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

  // Entrance Stone Steps & Driveway aligned to new main entrance at plan X=8.835 (app x=0.635)
  const driveway = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.06, 10.2), mats.travertine);
  driveway.position.set(0.635, -0.03, 10.55);
  driveway.receiveShadow = true;
  exteriorGroup.add(driveway);

  for (let s = 0; s < 3; s++) {
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(4.4 + s * 0.45, 0.08, 0.5),
      mats.travertine
    );
    step.position.set(0.635, -0.01 + (2 - s) * 0.02, 5.55 + s * 0.48);
    step.receiveShadow = true;
    exteriorGroup.add(step);
  }

  // --- OUTDOOR CINEMA PERGOLA & SCREEN (kept in place directly across pool) ---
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

  const cinemaWall = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.3, 0.36), mats.travertine);
  cinemaWall.position.set(0, 1.65, -2.35);
  cinemaWall.castShadow = true;
  pergolaGroup.add(cinemaWall);
  colliders.push({ minX: -4.7, maxX: 2.7, minZ: -21.6, maxZ: -21.1, floor: 0 });

  const outdoorCinemaTv = createSmartTvUnit(mats, tvAnimator.texture, 4.2, 2.2, false);
  outdoorCinemaTv.group.rotation.y = 0;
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

  // Outdoor "Hetafe" Architectural Bollard Uplights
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
    [-2.2, 6.9],
    [3.4, 6.9],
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

  // North Terrace Porch outside Living 02 sliding doors (plan X 7.45..11.85)
  const northPorch = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.22, 2.14), mats.travertine);
  northPorch.position.set(ax(9.75), 0.06, -9.52);
  northPorch.receiveShadow = true;
  exteriorGroup.add(northPorch);
  [ax(7.75), ax(11.6)].forEach((px) => {
    const pCol = new THREE.Mesh(new THREE.BoxGeometry(0.32, WALL_HEIGHT, 0.32), mats.travertine);
    pCol.position.set(px, WALL_HEIGHT / 2, -10.28);
    pCol.castShadow = true;
    exteriorGroup.add(pCol);
  });

  // HSD Architectural Privacy Louvers & Travertine Cladding Blades
  const facadeGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffdfab,
      emissive: 0xffb85c,
      emissiveIntensity: 1.25,
    })
  );
  for (let ly = FLOOR_HEIGHT + 0.5; ly < FLOOR_HEIGHT + WALL_HEIGHT - 0.3; ly += 0.22) {
    const barS = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.04, 0.1), mats.darkMetal);
    barS.position.set(ax(0.35), ly, az(8.4));
    exteriorGroup.add(barS);
  }
  [
    [0.0, 0.0],
    [4.2, 0.0],
    [12.0, 0.0],
    [16.0, 0.0],
    [0.0, 9.0],
    [16.1, 17.7],
  ].forEach(([fx, fz]) => {
    const fin = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, FLOOR_HEIGHT + WALL_HEIGHT + 0.3, 0.42),
      mats.travertine
    );
    fin.position.set(ax(fx) - 0.1, (FLOOR_HEIGHT + WALL_HEIGHT) / 2, az(fz) - 0.1);
    fin.castShadow = true;
    exteriorGroup.add(fin);
  });

  // Instanced Perimeter Trees (kept clear of pool, cinema & new footprint)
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

  // --- DETACHED EXTERIOR GARAGE ANNEXE (east of staff wing, NOT a RoomId) ---
  const garageX = 10.9;
  const garageZ = 4.1;
  const garageBody = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.0, 6.4), mats.travertine);
  garageBody.position.set(garageX, 1.5, garageZ);
  garageBody.castShadow = true;
  garageBody.receiveShadow = true;
  exteriorGroup.add(garageBody);
  const garageRoof = new THREE.Mesh(new THREE.BoxGeometry(3.75, 0.16, 6.75), mats.darkMetal);
  garageRoof.position.set(garageX, 3.1, garageZ);
  garageRoof.castShadow = true;
  exteriorGroup.add(garageRoof);
  const garageSlab = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.08, 6.8), mats.travertine);
  garageSlab.position.set(garageX, 0.02, garageZ);
  exteriorGroup.add(garageSlab);
  const garageDoor = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.35, 2.9), mats.darkMetal);
  garageDoor.position.set(garageX - 1.73, 1.2, garageZ + 0.5);
  exteriorGroup.add(garageDoor);
  for (let gy = 0.35; gy < 2.3; gy += 0.32) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 2.78), mats.brass);
    slat.position.set(garageX - 1.78, gy, garageZ + 0.5);
    exteriorGroup.add(slat);
  }
  colliders.push({ minX: garageX - 1.75, maxX: garageX + 1.75, minZ: garageZ - 3.25, maxZ: garageZ + 3.25, floor: 0 });

  // =========================================================================
  // 2. GROUND FLOOR SLABS, OVERLAYS, WALLS, DOORS & WINDOWS (PLAN-ACCURATE)
  // =========================================================================
  const gfMainSlab = new THREE.Mesh(new THREE.BoxGeometry(16.0, 0.22, 13.65), mats.marble);
  gfMainSlab.position.set(ax(8.0), -0.11, az(6.8));
  gfMainSlab.receiveShadow = true;
  groundGroup.add(gfMainSlab);

  const gfStaffSlab = new THREE.Mesh(new THREE.BoxGeometry(6.3, 0.22, 9.07), mats.marble);
  gfStaffSlab.position.set(ax(13.08), -0.11, az(13.17));
  gfStaffSlab.receiveShadow = true;
  groundGroup.add(gfStaffSlab);

  // West terrace deck outside guest suite
  oPlan(groundGroup, -0.8, 8.8, 0.23, 13.05, 0.0, mats.travertine);
  // Floor overlays
  oPlan(groundGroup, 0.55, 8.36, 2.89, 12.63, 0, mats.chevronOak); // Guest bedroom
  oPlan(groundGroup, 2.89, 8.36, 4.45, 10.26, 0, mats.chevronOak); // Guest vestibule
  oPlan(groundGroup, 2.89, 10.4, 4.63, 12.63, 0, mats.checkerRosso); // Guest dressing/bath
  oPlan(groundGroup, 4.89, 9.6, 7.11, 13.15, 0, mats.checkerRosso); // Guest toilet

  // --- GROUND FLOOR NORTH FACADE (Z=0.125) ---
  gPlan(groundGroup, 0.45, 0.125, 4.0, 0.125, 0, WALL_HEIGHT, 0, false); // Living 01 fixed glass
  wPlan(groundGroup, 4.02, 0.125, 4.43, 0.125, 0, WALL_HEIGHT, 0.3, 0, mats.travertine); // Pier
  gPlan(groundGroup, 4.45, 0.125, 7.4, 0.125, 0, WALL_HEIGHT, 0, false); // Living 02 fixed glass
  gPlan(groundGroup, 7.45, 0.125, 11.85, 0.125, 0, WALL_HEIGHT, 0, true); // Living 02 sliding doors to porch
  wPlan(groundGroup, 11.87, 0.125, 12.18, 0.125, 0, WALL_HEIGHT, 0.3, 0, mats.travertine);
  gPlan(groundGroup, 12.2, 0.125, 15.9, 0.125, 0, WALL_HEIGHT, 0, true); // Dining sliding glass
  wPlan(groundGroup, 15.9, 0.125, 16.0, 0.125, 0, WALL_HEIGHT, 0.3, 0, mats.travertine);

  // NW corner glass + NE corner glass
  gPlan(groundGroup, 0.42, 0.125, 0.42, 1.55, 0, WALL_HEIGHT, 0, false);
  wPlan(groundGroup, 0.0, 1.6, 0.42, 1.6, 0, WALL_HEIGHT, 0.32, 0, mats.travertine);
  gPlan(groundGroup, 16.0, 0.125, 16.0, 1.55, 0, WALL_HEIGHT, 0, false);
  wPlan(groundGroup, 15.93, 1.72, 16.22, 1.72, 0, WALL_HEIGHT, 0.34, 0, mats.travertine);

  // --- WEST OUTER WALL (X=0.15) ---
  wPlan(groundGroup, 0.15, 1.55, 0.15, 2.62, 0, WALL_HEIGHT, 0.3, 0);
  gPlan(groundGroup, 0.15, 2.62, 0.15, 3.34, 0, WALL_HEIGHT, 0, false);
  wPlan(groundGroup, 0.15, 3.34, 0.15, 5.54, 0, WALL_HEIGHT, 0.3, 0);
  gPlan(groundGroup, 0.15, 5.54, 0.15, 6.27, 0, WALL_HEIGHT, 0, false);
  wPlan(groundGroup, 0.15, 6.27, 0.15, 8.26, 0, WALL_HEIGHT, 0.3, 0);

  // --- LIVING 01 SOUTH WALL & BOUNDARY PIERS ---
  wPlan(groundGroup, 0.0, 8.265, 4.46, 8.265, 0, WALL_HEIGHT, 0.19, 0);
  wPlan(groundGroup, 4.15, 3.52, 4.15, 4.01, 0, WALL_HEIGHT, 0.3, 0, mats.travertine);
  wPlan(groundGroup, 4.15, 4.65, 4.15, 5.14, 0, WALL_HEIGHT, 0.3, 0, mats.travertine);
  wPlan(groundGroup, 4.385, 7.06, 4.385, 8.36, 0, WALL_HEIGHT, 0.15, 0);
  wPlan(groundGroup, 4.385, 8.36, 4.385, 8.76, 0, WALL_HEIGHT, 0.3, 0, mats.travertine);

  // --- KITCHEN NORTH WALL + DOOR (Z=4.92) ---
  wPlan(groundGroup, 9.47, 4.92, 14.4, 4.92, 0, WALL_HEIGHT, 0.16, 0);
  dPlan(groundGroup, 'door-kitchen', 'kitchen', 'Kitchen Door', 14.86, 4.92, 0, Math.PI / 2, 0.92, 0);
  wPlan(groundGroup, 15.32, 4.92, 16.0, 4.92, 0, WALL_HEIGHT, 0.16, 0);
  frPlan(groundGroup, 'face-kitchen', 'kitchen', 'SHOW KITCHEN', 14.05, 1.46, 4.78, 0, 0);
  wPlan(groundGroup, 12.37, 4.84, 12.37, 8.92, 0, WALL_HEIGHT, 0.3, 0);
  wPlan(groundGroup, 9.93, 8.78, 12.55, 8.78, 0, WALL_HEIGHT, 0.28, 0);

  // --- EAST OUTER WALL (X=16.095) with kitchen + service windows ---
  wPlan(groundGroup, 16.095, 1.9, 16.095, 5.05, 0, WALL_HEIGHT, 0.25, 0);
  gPlan(groundGroup, 16.095, 5.05, 16.095, 5.95, 0, WALL_HEIGHT, 0, false);
  wPlan(groundGroup, 16.095, 5.95, 16.095, 6.55, 0, WALL_HEIGHT, 0.25, 0);
  gPlan(groundGroup, 16.095, 6.55, 16.095, 7.55, 0, WALL_HEIGHT, 0, false);
  wPlan(groundGroup, 16.095, 7.55, 16.095, 9.0, 0, WALL_HEIGHT, 0.25, 0);
  gPlan(groundGroup, 16.095, 9.0, 16.095, 10.1, 0, WALL_HEIGHT, 0, false);
  wPlan(groundGroup, 16.095, 10.1, 16.095, 17.7, 0, WALL_HEIGHT, 0.25, 0);

  // --- GUEST SUITE, CORRIDOR & FOYER WALLS ---
  // Guest bedroom west wall with two windows
  wPlan(groundGroup, 0.425, 8.36, 0.425, 9.1, 0, WALL_HEIGHT, 0.25, 0);
  gPlan(groundGroup, 0.425, 9.1, 0.425, 10.0, 0, WALL_HEIGHT, 0, false);
  wPlan(groundGroup, 0.425, 10.0, 0.425, 10.6, 0, WALL_HEIGHT, 0.25, 0);
  gPlan(groundGroup, 0.425, 10.6, 0.425, 11.5, 0, WALL_HEIGHT, 0, false);
  wPlan(groundGroup, 0.425, 11.5, 0.425, 12.78, 0, WALL_HEIGHT, 0.25, 0);

  // Guest suite south wall (Z=12.775) with three windows
  wPlan(groundGroup, 0.3, 12.775, 0.81, 12.775, 0, WALL_HEIGHT, 0.25, 0);
  gPlan(groundGroup, 0.81, 12.775, 1.42, 12.775, 0, WALL_HEIGHT, 0, false);
  wPlan(groundGroup, 1.42, 12.775, 1.79, 12.775, 0, WALL_HEIGHT, 0.25, 0);
  gPlan(groundGroup, 1.79, 12.775, 2.43, 12.775, 0, WALL_HEIGHT, 0, false);
  wPlan(groundGroup, 2.43, 12.775, 2.92, 12.775, 0, WALL_HEIGHT, 0.25, 0);
  gPlan(groundGroup, 2.92, 12.775, 3.36, 12.775, 0, WALL_HEIGHT, 0, false);
  wPlan(groundGroup, 3.36, 12.775, 4.89, 12.775, 0, WALL_HEIGHT, 0.25, 0);

  // Guest toilet south wall (Z=13.265) with two windows
  wPlan(groundGroup, 4.89, 13.265, 5.15, 13.265, 0, WALL_HEIGHT, 0.23, 0);
  gPlan(groundGroup, 5.15, 13.265, 5.85, 13.265, 0, WALL_HEIGHT, 0, false);
  wPlan(groundGroup, 5.85, 13.265, 6.2, 13.265, 0, WALL_HEIGHT, 0.23, 0);
  gPlan(groundGroup, 6.2, 13.265, 6.9, 13.265, 0, WALL_HEIGHT, 0, false);
  wPlan(groundGroup, 6.9, 13.265, 7.13, 13.265, 0, WALL_HEIGHT, 0.23, 0);

  // Guest suite entry wall X=4.53, door Z 9.12..9.92
  wPlan(groundGroup, 4.53, 8.64, 4.53, 9.12, 0, WALL_HEIGHT, 0.16, 0);
  dPlan(groundGroup, 'door-guest_bed', 'guest_bed', 'Guest Suite Door', 4.53, 9.52, 0, 0, 0.8, 0);
  wPlan(groundGroup, 4.53, 9.92, 4.53, 10.26, 0, WALL_HEIGHT, 0.16, 0);
  frPlan(groundGroup, 'face-guest_bed', 'guest_bed', 'GUEST SUITE', 4.66, 1.46, 9.75, -Math.PI / 2, 0);

  // Dressing/mid room walls + door
  wPlan(groundGroup, 2.74, 10.33, 3.55, 10.33, 0, WALL_HEIGHT, 0.14, 0);
  dPlan(groundGroup, 'door-guest_dressing', 'guest_bed', 'Guest Dressing Door', 3.96, 10.33, 0, Math.PI / 2, 0.82, 0);
  wPlan(groundGroup, 4.37, 10.33, 4.89, 10.33, 0, WALL_HEIGHT, 0.14, 0);
  wPlan(groundGroup, 2.815, 10.4, 2.815, 12.63, 0, WALL_HEIGHT, 0.15, 0);
  wPlan(groundGroup, 4.76, 10.4, 4.76, 13.15, 0, WALL_HEIGHT, 0.26, 0);

  // Guest toilet north wall + door (Z=9.52)
  wPlan(groundGroup, 4.63, 9.52, 5.08, 9.52, 0, WALL_HEIGHT, 0.16, 0);
  dPlan(groundGroup, 'door-guest_bath', 'guest_bath', 'Guest Bath Door', 5.53, 9.52, 0, Math.PI / 2, 0.9, 0);
  wPlan(groundGroup, 5.98, 9.52, 7.11, 9.52, 0, WALL_HEIGHT, 0.16, 0);
  frPlan(groundGroup, 'face-guest_bath', 'guest_bath', 'GUEST BATH', 6.2, 1.46, 9.66, Math.PI, 0);

  // Foyer west / guest toilet east continuous wall X=7.18
  wPlan(groundGroup, 7.18, 8.74, 7.18, 13.58, 0, WALL_HEIGHT, 0.14, 0);

  // --- FOYER SOUTH WALL + LUXURY MAIN ENTRANCE (Z=13.495) ---
  wPlan(groundGroup, 7.13, 13.495, 7.95, 13.495, 0, WALL_HEIGHT, 0.17, 0);
  dPlan(groundGroup, 'door-foyer', 'foyer', 'Main Villa Entrance Door', 8.835, 13.495, 0, Math.PI / 2, 1.77, 0, true);
  // Exterior wall-mounted access control unit (Face ID / PIN / NFC) left of the door, flush on wall face
  frPlan(groundGroup, 'face-foyer-ext', 'foyer', 'MAIN ENTRANCE', 7.46, 1.45, 13.581, 0, 0, 'entrance');
  // Interior flush exit reader on foyer side of the wall, left of the door
  frPlan(groundGroup, 'face-foyer-int', 'foyer', 'MAIN ENTRANCE', 7.72, 1.46, 13.409, Math.PI, 0);
  wPlan(groundGroup, 9.72, 13.495, 14.12, 13.495, 0, WALL_HEIGHT, 0.16, 0);

  // --- SERVICE BLOCK OUTER WALLS (plan X 9.93..16.22, Z 8.64..17.7) ---
  wPlan(groundGroup, 10.055, 8.64, 10.055, 17.55, 0, WALL_HEIGHT, 0.25, 0);
  wPlan(groundGroup, 9.93, 17.59, 16.22, 17.59, 0, WALL_HEIGHT, 0.22, 0);

  // Service block interior walls
  wPlan(groundGroup, 9.93, 11.0, 14.26, 11.0, 0, WALL_HEIGHT, 0.16, 0);
  dPlan(groundGroup, 'door-staff_kitchen', 'staff_wing', 'Staff Kitchen Door', 14.72, 11.0, 0, Math.PI / 2, 0.92, 0);
  wPlan(groundGroup, 15.18, 11.0, 16.22, 11.0, 0, WALL_HEIGHT, 0.16, 0);

  // Staff kitchen / pantry / staff room divider X=14.04 with gaps
  wPlan(groundGroup, 14.04, 10.92, 14.04, 11.88, 0, WALL_HEIGHT, 0.16, 0);
  wPlan(groundGroup, 14.04, 12.7, 14.04, 13.78, 0, WALL_HEIGHT, 0.16, 0);
  wPlan(groundGroup, 14.04, 14.7, 14.04, 17.48, 0, WALL_HEIGHT, 0.16, 0);
  // Sliding glass leaves in divider openings
  const staffSlideMat = mats.glass;
  const staffSlide1 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.35, 0.72), staffSlideMat);
  staffSlide1.position.set(ax(14.04), 1.175, az(12.3));
  groundGroup.add(staffSlide1);
  const staffSlide2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.35, 0.82), staffSlideMat);
  staffSlide2.position.set(ax(14.04), 1.175, az(14.25));
  groundGroup.add(staffSlide2);

  // Elec room east wall + door (X=11.935)
  wPlan(groundGroup, 11.935, 11.08, 11.935, 11.95, 0, WALL_HEIGHT, 0.15, 0);
  dPlan(groundGroup, 'door-elec', 'staff_wing', 'Elec Room Door', 11.935, 12.35, 0, 0, 0.8, 0);
  wPlan(groundGroup, 11.935, 12.75, 11.935, 13.36, 0, WALL_HEIGHT, 0.15, 0);

  // Staff kitchen / laundry wall (Z=14.87) + door
  wPlan(groundGroup, 14.12, 14.87, 14.3, 14.87, 0, WALL_HEIGHT, 0.16, 0);
  dPlan(groundGroup, 'door-laundry', 'staff_wing', 'Laundry Door', 14.75, 14.87, 0, Math.PI / 2, 0.9, 0);
  wPlan(groundGroup, 15.2, 14.87, 16.0, 14.87, 0, WALL_HEIGHT, 0.16, 0);

  // Staff room internal partition X=12.965 (with closet opening)
  wPlan(groundGroup, 12.965, 14.95, 12.965, 16.0, 0, WALL_HEIGHT, 0.17, 0);
  wPlan(groundGroup, 12.965, 16.8, 12.965, 17.2, 0, WALL_HEIGHT, 0.17, 0);

  // =========================================================================
  // 3. GRAND 3-RUN STAIRCASE WRAPPING CENTRAL OPEN VOID (23 RISERS)
  // Plan stairwell X 9.28..12.19, Z 5.0..8.64 -> app x 1.08..3.99, z -3.45..0.19
  // =========================================================================
  const rise = FLOOR_HEIGHT / 23;
  const stairStepMats: THREE.MeshStandardMaterial[] = [];
  const litTreadIdx = new Set<number>(
    Array.from({ length: 18 }, (_, k) => Math.round((k / 17) * 22))
  );
  interface TreadDef {
    idx: number;
    x: number;
    yTop: number;
    z: number;
    w: number;
    d: number;
    run: 1 | 2 | 3;
    rodX: number;
    rodZ: number;
  }
  const treads: TreadDef[] = [];
  const run1Step = (11.45 - 9.28) / 12;
  for (let i = 0; i < 12; i++) {
    const cx = ax(9.28 + (i + 0.5) * run1Step);
    const cz = az(8.12);
    treads.push({
      idx: i,
      x: cx,
      yTop: (i + 1) * rise,
      z: cz,
      w: run1Step,
      d: 0.92,
      run: 1,
      rodX: cx,
      rodZ: az(7.67),
    });
  }
  const run2Step = (7.5 - 6.0) / 5;
  for (let i = 0; i < 5; i++) {
    const cx = ax(11.805);
    const pz = 7.5 - (i + 0.5) * run2Step;
    treads.push({
      idx: 12 + i,
      x: cx,
      yTop: (13 + i) * rise,
      z: az(pz),
      w: 0.77,
      d: run2Step,
      run: 2,
      rodX: ax(11.43),
      rodZ: az(pz),
    });
  }
  const run3Step = (11.42 - 9.94) / 6;
  for (let i = 0; i < 6; i++) {
    const px = 11.42 - (i + 0.5) * run3Step;
    const cz = az(5.6);
    treads.push({
      idx: 17 + i,
      x: ax(px),
      yTop: (18 + i) * rise,
      z: cz,
      w: run3Step,
      d: 0.78,
      run: 3,
      rodX: ax(px),
      rodZ: az(6.0),
    });
  }

  const doubleHeight = FLOOR_HEIGHT + WALL_HEIGHT;
  treads.forEach((t) => {
    const tread = new THREE.Mesh(
      new THREE.BoxGeometry(t.w, 0.11, t.d),
      mats.travertine
    );
    tread.position.set(t.x, t.yTop - 0.055, t.z);
    tread.castShadow = true;
    tread.receiveShadow = true;
    groundGroup.add(tread);

    if (litTreadIdx.has(t.idx)) {
      const stepMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xffd28a,
          emissive: 0xffb347,
          emissiveIntensity: 0,
          roughness: 0.25,
        })
      );
      stairStepMats.push(stepMat);
      let led: THREE.Mesh;
      if (t.run === 1) {
        led = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.022, t.d - 0.08), stepMat);
        led.position.set(t.x + t.w / 2 - 0.025, t.yTop - 0.045, t.z);
      } else if (t.run === 2) {
        led = new THREE.Mesh(new THREE.BoxGeometry(t.w - 0.08, 0.022, 0.03), stepMat);
        led.position.set(t.x, t.yTop - 0.045, t.z - t.d / 2 + 0.025);
      } else {
        led = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.022, t.d - 0.08), stepMat);
        led.position.set(t.x - t.w / 2 + 0.025, t.yTop - 0.045, t.z);
      }
      groundGroup.add(led);
    }

    const rodH = doubleHeight - t.yTop;
    if (rodH > 0.2) {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, rodH, 8), mats.chrome);
      rod.position.set(t.rodX, t.yTop + rodH / 2, t.rodZ);
      groundGroup.add(rod);
    }
  });

  // Landings (after riser 12 and riser 17)
  const landing1 = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.14, 0.94), mats.travertine);
  landing1.position.set(ax(11.82), 12 * rise - 0.07, az(7.95));
  landing1.castShadow = true;
  landing1.receiveShadow = true;
  groundGroup.add(landing1);
  const landing2 = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.14, 0.84), mats.travertine);
  landing2.position.set(ax(11.805), 17 * rise - 0.07, az(5.6));
  landing2.castShadow = true;
  landing2.receiveShadow = true;
  groundGroup.add(landing2);

  // Stepped backlit travertine relief panels along stairwell east wall (plan X=12.19)
  for (let p = 0; p < 6; p++) {
    const pz = 5.35 + p * 0.48;
    const depthOffset = p % 2 === 0 ? 0.09 : 0.04;
    const stonePanel = new THREE.Mesh(
      new THREE.BoxGeometry(depthOffset, doubleHeight, 0.4),
      mats.travertine
    );
    stonePanel.position.set(ax(12.19) - depthOffset / 2, doubleHeight / 2, az(pz));
    stonePanel.receiveShadow = true;
    groundGroup.add(stonePanel);
    const backGlow = new THREE.Mesh(new THREE.BoxGeometry(0.02, doubleHeight * 0.92, 0.03), facadeGlowMat);
    backGlow.position.set(ax(12.19) - 0.1, doubleHeight / 2, az(pz) + 0.2);
    groundGroup.add(backGlow);
  }

  // Stairwell feature column at west entry
  const stairFlutedL = createFlutedChromeColumn(mats, WALL_HEIGHT);
  stairFlutedL.position.set(ax(9.28), 0, az(8.92));
  groundGroup.add(stairFlutedL);

  // Hero Liquid-Chrome Splash Sculpture on Nero Marquina Plinth in central void
  const stairSculpture = createChromeSplashSculpture(mats);
  stairSculpture.position.set(ax(10.72), 0, az(6.8));
  groundGroup.add(stairSculpture);
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.18, 1.15), mats.neroMarquina);
  plinth.position.set(ax(10.72), 0.09, az(6.8));
  groundGroup.add(plinth);

  // Stairwell double-height hero pendant + ambient cluster glow
  const foyerHeroDrop = createHeroTeardropPendant(mats, 3.35);
  foyerHeroDrop.position.set(ax(10.72), FLOOR_HEIGHT + WALL_HEIGHT, az(6.8));
  firstFloorGroup.add(foyerHeroDrop);
  const foyerChand = createTeardropClusterPendant(mats, 3, 1.1);
  foyerChand.group.position.set(ax(10.72), FLOOR_HEIGHT + WALL_HEIGHT, az(6.8));
  firstFloorGroup.add(foyerChand.group);
  roomRigs.foyer.chandelierMat = foyerChand.emissiveMat;

  const stairBottomSensor = createPirSensor(mats);
  stairBottomSensor.group.rotation.z = -Math.PI / 2;
  stairBottomSensor.group.position.set(1.35, 0.85, -0.15);
  groundGroup.add(stairBottomSensor.group);

  const stairTopSensor = createPirSensor(mats);
  stairTopSensor.group.rotation.x = Math.PI / 2;
  stairTopSensor.group.position.set(1.8, FLOOR_HEIGHT + 2.3, -2.95);
  firstFloorGroup.add(stairTopSensor.group);

  const stairs: StairRig = {
    stepMats: stairStepMats,
    stepLevels: new Array(18).fill(0),
    lightPos: new THREE.Vector3(ax(10.72), FLOOR_HEIGHT * 0.55, az(6.8)),
    lightIntensity: 0,
    bottomSensor: stairBottomSensor,
    topSensor: stairTopSensor,
  };

  // Stairwell glass safety balustrades (tempered glass + chrome rods)
  const stairGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xcbe7f5,
      metalness: 0.08,
      roughness: 0.08,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    })
  );
  // Ground floor glass screen along stair run 1 inner edge (north side of south lane)
  const gfStairGlass = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.05, 0.04), stairGlassMat);
  gfStairGlass.position.set(ax(10.36), 1.15, az(7.64));
  groundGroup.add(gfStairGlass);
  colliders.push({ minX: ax(10.36) - 1.05, maxX: ax(10.36) + 1.05, minZ: az(7.64) - 0.08, maxZ: az(7.64) + 0.08, floor: 0 });

  // FF glass balustrade around west & south edges of stairwell void (leaving run 3 arrival lane open)
  const f1GlassW = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.05, 2.48), stairGlassMat);
  f1GlassW.position.set(ax(9.94), FLOOR_HEIGHT + 0.525, az(7.28));
  firstFloorGroup.add(f1GlassW);
  const f1RailW = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.035, 2.5), mats.chrome);
  f1RailW.position.set(ax(9.94), FLOOR_HEIGHT + 1.06, az(7.28));
  firstFloorGroup.add(f1RailW);
  colliders.push({ minX: ax(9.94) - 0.08, maxX: ax(9.94) + 0.08, minZ: az(6.02), maxZ: az(8.55), floor: 1 });

  const f1GlassS = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.05, 0.045), stairGlassMat);
  f1GlassS.position.set(ax(11.1), FLOOR_HEIGHT + 0.525, az(8.48));
  firstFloorGroup.add(f1GlassS);
  const f1RailS = new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.035, 0.05), mats.chrome);
  f1RailS.position.set(ax(11.1), FLOOR_HEIGHT + 1.06, az(8.48));
  firstFloorGroup.add(f1RailS);
  colliders.push({ minX: ax(9.94), maxX: ax(12.26), minZ: az(8.48) - 0.08, maxZ: az(8.48) + 0.08, floor: 1 });

  // =========================================================================
  // PANORAMIC GLASS RESIDENTIAL ELEVATOR (center plan 5.17, 7.85 -> elevX -3.03, elevZ -0.60)
  // Shaft plan X 4.32..6.02, Z 7.00..8.70; doors open east onto landing plan X 6.0..7.25
  // =========================================================================
  const elevX = -3.03;
  const elevZ = -0.60;
  const shaftGroup = new THREE.Group();
  shaftGroup.position.set(elevX, 0, elevZ);
  groundGroup.add(shaftGroup);

  [
    { parent: groundGroup, y: 0, h: WALL_HEIGHT, fl: 0 as const },
    { parent: firstFloorGroup, y: FLOOR_HEIGHT, h: WALL_HEIGHT, fl: 1 as const },
  ].forEach(({ parent, y, h, fl }) => {
    addWall(parent, elevX - 0.85, elevZ - 0.85, elevX + 0.85, elevZ - 0.85, y, h, 0.16, fl, mats.travertine);
    addWall(parent, elevX - 0.85, elevZ - 0.85, elevX - 0.85, elevZ + 0.85, y, h, 0.18, fl, mats.travertine);
    addWall(parent, elevX - 0.85, elevZ + 0.85, elevX + 0.85, elevZ + 0.85, y, h, 0.16, fl, mats.travertine);
  });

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
  const shaftBack = new THREE.Mesh(new THREE.PlaneGeometry(1.46, FLOOR_HEIGHT + WALL_HEIGHT), shaftGlassMat);
  shaftBack.position.set(0, (FLOOR_HEIGHT + WALL_HEIGHT) / 2, -0.74);
  shaftGroup.add(shaftBack);
  const shaftLeft = new THREE.Mesh(new THREE.PlaneGeometry(1.46, FLOOR_HEIGHT + WALL_HEIGHT), shaftGlassMat);
  shaftLeft.rotation.y = Math.PI / 2;
  shaftLeft.position.set(-0.74, (FLOOR_HEIGHT + WALL_HEIGHT) / 2, 0);
  shaftGroup.add(shaftLeft);
  const shaftRightSouth = new THREE.Mesh(new THREE.PlaneGeometry(1.46, FLOOR_HEIGHT + WALL_HEIGHT), shaftGlassMat);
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

  // ================= GROUND FLOOR DECOR & KNX HARDWARE (PLAN-ACCURATE) =================

  // --- LIVING 01 (app x -7.9..-4.0, z -8.2..-0.28) ---
  const liv1Ceiling = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.05, 7.6), mats.smokedOak);
  liv1Ceiling.position.set(-5.95, WALL_HEIGHT - 0.025, -4.25);
  groundGroup.add(liv1Ceiling);

  [
    [-4.05, -4.68],
    [-4.05, -3.55],
  ].forEach(([cx, cz]) => {
    const col = createFlutedChromeColumn(mats, WALL_HEIGHT);
    col.position.set(cx, 0, cz);
    groundGroup.add(col);
  });

  const rug1 = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.015, 4.4), mats.shagRug);
  rug1.position.set(-6.35, 0.01, -4.6);
  rug1.receiveShadow = true;
  groundGroup.add(rug1);

  const sofa1 = createLShapedSofa(mats, mats.cognacVelvet, 3.0, 2.0, true);
  sofa1.rotation.y = Math.PI / 2;
  sofa1.position.set(-5.25, 0, -4.65);
  groundGroup.add(sofa1);

  const table1 = createCoffeeTable(mats, false, mats.neroMarquina);
  table1.position.set(-6.95, 0, -4.6);
  groundGroup.add(table1);

  const chaise1 = createTubularChaiseLounge(mats);
  chaise1.position.set(-7.2, 0, -1.35);
  chaise1.rotation.y = 0.65;
  groundGroup.add(chaise1);

  // West wall feature TV + linear fireplace console (wall center x=-8.05, east face -7.9)
  const tv1 = createSmartTvUnit(mats, tvAnimator.texture, 2.1, 1.18, false);
  tv1.group.rotation.y = Math.PI / 2;
  tv1.group.position.set(-7.82, 0.28, -4.65);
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
  fireplace1.position.set(-7.84, 0, -4.65);
  groundGroup.add(fireplace1);

  const curtain1 = createMotorizedCurtains(mats, 4.4, 3.25);
  curtain1.group.position.set(-5.95, 0, -8.18);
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
  alexa1.group.position.set(-6.95, 0.42, -4.5);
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
  plant1.position.set(-4.65, 0, -7.65);
  groundGroup.add(plant1);

  addWallKnxCluster(groundGroup, 'living01', 'LIVING 01', -4.075, 1.38, -4.68, -Math.PI / 2, true);
  const hvacLiv1 = createHvacDiffuser(mats, 1.6);
  hvacLiv1.group.rotation.y = -Math.PI / 2;
  hvacLiv1.group.position.set(-4.15, 3.05, -4.1);
  groundGroup.add(hvacLiv1.group);
  roomRigs.living01.hvacs.push(hvacLiv1);

  // --- LIVING 02 (app x -3.74..3.99, z -8.2..0.19, stair open west side) ---
  const rug2 = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 0.015, 4.2),
    trackMat(new THREE.MeshStandardMaterial({ map: tex.rugLiving, roughness: 0.9 }))
  );
  rug2.position.set(-1.2, 0.01, -5.6);
  rug2.receiveShadow = true;
  groundGroup.add(rug2);

  const sofa2a = createCurvedSofa(mats, 1.85, mats.boucleCream);
  sofa2a.rotation.y = -Math.PI / 2;
  sofa2a.position.set(-2.55, 0, -5.6);
  groundGroup.add(sofa2a);

  const sofa2b = createCurvedSofa(mats, 1.85, mats.boucleWarmGray);
  sofa2b.rotation.y = Math.PI / 2;
  sofa2b.position.set(0.15, 0, -5.6);
  groundGroup.add(sofa2b);

  const table2 = createCoffeeTable(mats, true, mats.travertine);
  table2.position.set(-1.2, 0, -5.6);
  groundGroup.add(table2);

  const accentChair2 = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.72, 0.76), mats.cognacVelvet);
  accentChair2.position.set(-2.2, 0.36, -7.3);
  accentChair2.castShadow = true;
  groundGroup.add(accentChair2);

  const ribbonChand = createRibbonWaveChandelier(mats);
  ribbonChand.group.position.set(-1.2, WALL_HEIGHT, -5.6);
  groundGroup.add(ribbonChand.group);
  roomRigs.living02.chandelierMat = ribbonChand.emissiveMat;

  const curtain2 = createMotorizedCurtains(mats, 4.2, 3.25);
  curtain2.group.position.set(1.45, 0, -8.2);
  groundGroup.add(curtain2.group);
  registerInteractable(curtain2.hitbox, {
    id: 'curtain-living02',
    type: 'curtain',
    roomId: 'living02',
    label: 'Living 02 Terrace Drapes',
    sublabel: 'Click to open / close drapes',
  });
  roomRigs.living02.curtains.push(curtain2);

  addWallKnxCluster(groundGroup, 'living02', 'LIVING 02', -3.7, 1.38, -4.0, Math.PI / 2, false);

  const alexa2 = createAlexaSpeaker(mats);
  alexa2.group.position.set(-1.2, 0.42, -5.55);
  groundGroup.add(alexa2.group);
  registerInteractable(alexa2.hitbox, {
    id: 'alexa-living02',
    type: 'alexa',
    roomId: 'living02',
    label: 'Alexa · Living 02',
    sublabel: 'Click for voice commands',
  });
  roomRigs.living02.alexas.push(alexa2);

  // --- FORMAL DINING (app x 4.0..7.8, z -8.2..-3.61) ---
  const diningSet = createDiningSet(mats);
  diningSet.rotation.y = Math.PI / 2;
  diningSet.position.set(5.95, 0, -5.9);
  groundGroup.add(diningSet);

  const diningConsole = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.85, 0.48), mats.walnut);
  diningConsole.position.set(5.0, 0.425, -3.85);
  diningConsole.castShadow = true;
  groundGroup.add(diningConsole);

  const muralMat = trackMat(
    new THREE.MeshStandardMaterial({ map: tex.diningMural, roughness: 0.45 })
  );
  const diningMuralMesh = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.5, 0.05), muralMat);
  diningMuralMesh.position.set(4.75, 1.85, -3.64);
  groundGroup.add(diningMuralMesh);

  const cubeChand = createWireframeCubeChandelier(mats);
  cubeChand.group.position.set(5.95, WALL_HEIGHT, -5.9);
  groundGroup.add(cubeChand.group);
  roomRigs.dining.chandelierMat = cubeChand.emissiveMat;

  const curtainDining = createMotorizedCurtains(mats, 3.4, 3.25);
  curtainDining.group.position.set(5.9, 0, -8.2);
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
  hvacDining.group.position.set(6.95, 3.1, -4.6);
  groundGroup.add(hvacDining.group);
  roomRigs.dining.hvacs.push(hvacDining);

  addWallKnxCluster(groundGroup, 'dining', 'DINING', 5.6, 1.38, -3.6, Math.PI, true);
  const alexaDining = createAlexaSpeaker(mats);
  alexaDining.group.position.set(5.95, 0.84, -5.9);
  groundGroup.add(alexaDining.group);
  registerInteractable(alexaDining.hitbox, {
    id: 'alexa-dining',
    type: 'alexa',
    roomId: 'dining',
    label: 'Alexa · Formal Dining',
    sublabel: 'Click for voice commands',
  });
  roomRigs.dining.alexas.push(alexaDining);

  // --- KITCHEN & BREAKFAST (app x 4.35..7.73, z -3.45..0.47) ---
  const island = createKitchenIsland(mats);
  island.position.set(6.0, 0, -1.9);
  island.rotation.y = Math.PI / 2;
  island.scale.set(0.74, 1, 0.71);
  groundGroup.add(island);

  const cabWall = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.9, 3.2), mats.walnut);
  cabWall.position.set(7.42, 0.45, -1.65);
  cabWall.castShadow = true;
  groundGroup.add(cabWall);
  const cabCounter = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.04, 3.24), mats.marble);
  cabCounter.position.set(7.4, 0.92, -1.65);
  groundGroup.add(cabCounter);
  const sinkInset = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.62), mats.neroMarquina);
  sinkInset.position.set(7.4, 0.945, -1.55);
  groundGroup.add(sinkInset);

  const kitchenWestBank = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.55, 3.0), mats.walnutSlats);
  kitchenWestBank.position.set(4.52, 1.275, -1.75);
  kitchenWestBank.castShadow = true;
  groundGroup.add(kitchenWestBank);
  const ovenGlass = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.72, 0.75), mats.darkMetal);
  ovenGlass.position.set(4.81, 1.25, -1.35);
  groundGroup.add(ovenGlass);

  const kitchenDoorSwitch = createKnxTouchPanel(mats, 'KITCHEN SW', true);
  kitchenDoorSwitch.group.position.set(6.05, 1.38, -3.42);
  groundGroup.add(kitchenDoorSwitch.group);
  registerInteractable(kitchenDoorSwitch.hitbox, {
    id: 'switch-kitchen',
    type: 'switch',
    roomId: 'kitchen',
    label: 'Kitchen Door Switch',
    sublabel: 'Click to toggle Kitchen lighting',
  });

  // Breakfast nook table at south-west of kitchen
  const breakfastTable = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.05, 1.4), mats.marble);
  breakfastTable.position.set(4.95, 0.75, -0.55);
  breakfastTable.castShadow = true;
  groundGroup.add(breakfastTable);
  const bLeg = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.72, 0.7), mats.walnut);
  bLeg.position.set(4.95, 0.36, -0.55);
  groundGroup.add(bLeg);
  [-1.45, 0.33].forEach((bz) => {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.42, 0.32), mats.velvetTaupe);
    bench.position.set(4.95, 0.21, bz);
    bench.castShadow = true;
    groundGroup.add(bench);
  });

  // Kitchen Water & Gas Leak Sensor
  const leakSensor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.09, 0.04, 14),
    mats.ceramicWhite
  );
  leakSensor.position.set(7.45, 0.02, -1.55);
  groundGroup.add(leakSensor);
  const leakSensorLed = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x10b981,
      emissiveIntensity: 1.5,
    })
  );
  const leakDot = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), leakSensorLed);
  leakDot.position.set(7.45, 0.045, -1.55);
  groundGroup.add(leakDot);
  const leakHitbox = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25, 0.25, 0.25, 10),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  leakHitbox.position.set(7.45, 0.12, -1.55);
  groundGroup.add(leakHitbox);
  registerInteractable(leakHitbox, {
    id: 'sensor-kitchen',
    type: 'sensor',
    roomId: 'kitchen',
    label: 'Kitchen Water & Gas Sensor',
    sublabel: 'Click to simulate / reset leak safety shutoff',
  });

  addWallKnxCluster(groundGroup, 'kitchen', 'KITCHEN', 4.36, 1.38, -1.0, Math.PI / 2, true);
  const hvacKitchen = createHvacDiffuser(mats, 1.4);
  hvacKitchen.group.rotation.y = -Math.PI / 2;
  hvacKitchen.group.position.set(6.8, 3.15, -2.4);
  groundGroup.add(hvacKitchen.group);
  roomRigs.kitchen.hvacs.push(hvacKitchen);

  const alexaBreakfast = createAlexaSpeaker(mats);
  alexaBreakfast.group.position.set(4.95, 0.78, -0.55);
  groundGroup.add(alexaBreakfast.group);
  registerInteractable(alexaBreakfast.hitbox, {
    id: 'alexa-breakfast',
    type: 'alexa',
    roomId: 'breakfast',
    label: 'Alexa · Breakfast & Kitchen',
    sublabel: 'Click for voice commands',
  });
  roomRigs.breakfast.alexas.push(alexaBreakfast);

  // --- GUEST SUITE (app x -7.9..-3.57, z -0.09..4.18) ---
  const guestBed = createWaveDrapeBed(mats);
  guestBed.rotation.y = Math.PI / 2;
  guestBed.position.set(-6.9, 0, 2.1);
  groundGroup.add(guestBed);

  const guestTv = createSmartTvUnit(mats, tvAnimator.texture, 1.45, 0.84, true);
  guestTv.group.position.set(-6.8, 0, -0.03);
  groundGroup.add(guestTv.group);
  registerInteractable(guestTv.hitbox, {
    id: 'tv-guest_bed',
    type: 'tv',
    roomId: 'guest_bed',
    label: 'Guest Bedroom TV',
    sublabel: 'Click to toggle TV',
  });
  roomRigs.guest_bed.tvs.push(guestTv);

  const guestCoffee = createSmegCoffeeCorner(mats);
  guestCoffee.position.set(-4.55, 0, -0.03);
  groundGroup.add(guestCoffee);

  const guestCurtain = createMotorizedCurtains(mats, 3.1, 3.2);
  guestCurtain.group.position.set(-6.3, 0, 4.15);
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

  addWallKnxCluster(groundGroup, 'guest_bed', 'GUEST SUITE', -3.77, 1.38, 0.42, -Math.PI / 2, true);
  const hvacGuest = createHvacDiffuser(mats, 1.4);
  hvacGuest.group.position.set(-6.6, 3.1, 0.6);
  groundGroup.add(hvacGuest.group);
  roomRigs.guest_bed.hvacs.push(hvacGuest);

  const alexaGuest = createAlexaSpeaker(mats);
  alexaGuest.group.position.set(-7.0, 0.48, 2.75);
  groundGroup.add(alexaGuest.group);
  registerInteractable(alexaGuest.hitbox, {
    id: 'alexa-guest_bed',
    type: 'alexa',
    roomId: 'guest_bed',
    label: 'Alexa · Guest Suite',
    sublabel: 'Click for voice commands',
  });
  roomRigs.guest_bed.alexas.push(alexaGuest);

  // Guest dressing / mid room Patagonia Amber feature wall + pedestal sink + shower glass
  const guestEnsuiteWall = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.8, 1.8), mats.patagoniaAmber);
  guestEnsuiteWall.position.set(-3.61, 1.4, 3.1);
  groundGroup.add(guestEnsuiteWall);
  const guestPedSink = createPedestalSink(mats);
  guestPedSink.position.set(-3.8, 0, 3.15);
  guestPedSink.rotation.y = -Math.PI / 2;
  groundGroup.add(guestPedSink);
  const guestShowerGlass = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.3, 1.2), mats.glass);
  guestShowerGlass.position.set(-4.6, 1.15, 3.6);
  groundGroup.add(guestShowerGlass);
  const guestDressCurtain = createMotorizedCurtains(mats, 1.6, 3.2);
  guestDressCurtain.group.position.set(-4.0, 0, 4.15);
  guestDressCurtain.group.rotation.y = Math.PI;
  groundGroup.add(guestDressCurtain.group);
  registerInteractable(guestDressCurtain.hitbox, {
    id: 'curtain-guest_dressing',
    type: 'curtain',
    roomId: 'guest_bed',
    label: 'Guest Dressing Curtains',
    sublabel: 'Click to toggle curtains',
  });
  roomRigs.guest_bed.curtains.push(guestDressCurtain);

  // --- GUEST POWDER BATHROOM (app x -3.31..-1.09, z 1.15..4.70) ---
  const guestBathCeil = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.05, 3.3), mats.hammeredMetal);
  guestBathCeil.position.set(-2.2, WALL_HEIGHT - 0.025, 2.9);
  groundGroup.add(guestBathCeil);

  const rossoWall = new THREE.Mesh(new THREE.BoxGeometry(0.05, WALL_HEIGHT, 3.2), mats.rossoLevanto);
  rossoWall.position.set(-1.13, WALL_HEIGHT / 2, 2.95);
  groundGroup.add(rossoWall);

  const guestTrough = createTroughVanity(mats, 1.65);
  guestTrough.position.set(-1.42, 0, 2.65);
  guestTrough.rotation.y = -Math.PI / 2;
  groundGroup.add(guestTrough);

  const guestBathPendant = createTeardropClusterPendant(mats, 3, 0.85);
  guestBathPendant.group.position.set(-2.2, WALL_HEIGHT, 2.9);
  groundGroup.add(guestBathPendant.group);
  roomRigs.guest_bath.chandelierMat = guestBathPendant.emissiveMat;

  const guestBathSwitch = createKnxTouchPanel(mats, 'GUEST BATH', true);
  guestBathSwitch.group.position.set(-1.07, 1.35, 1.55);
  guestBathSwitch.group.rotation.y = -Math.PI / 2;
  groundGroup.add(guestBathSwitch.group);
  registerInteractable(guestBathSwitch.hitbox, {
    id: 'switch-guest_bath',
    type: 'switch',
    roomId: 'guest_bath',
    label: 'Guest Bath Switch',
    sublabel: 'Click to toggle bathroom light',
  });

  // --- SERVICE WING (app x 1.73..8.02, z 0.19..9.25) ---
  const pantryShelf = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.1, 0.45), mats.walnut);
  pantryShelf.position.set(4.8, 1.05, 4.65);
  groundGroup.add(pantryShelf);

  [5.95, 7.85].forEach((sz) => {
    const staffBed = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.45, 0.9), mats.boucleWarmGray);
    staffBed.position.set(2.95, 0.225, sz);
    staffBed.castShadow = true;
    groundGroup.add(staffBed);
  });

  const staffCounter = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.9, 2.3), mats.walnut);
  staffCounter.position.set(7.47, 0.45, 4.2);
  groundGroup.add(staffCounter);
  const staffCounterTop = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.04, 2.34), mats.marble);
  staffCounterTop.position.set(7.46, 0.92, 4.2);
  groundGroup.add(staffCounterTop);

  [6.55, 7.25].forEach((wx) => {
    const washer = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.85, 0.65), mats.ceramicWhite);
    washer.position.set(wx, 0.425, 8.68);
    groundGroup.add(washer);
  });

  // ELEC R.M — KNX Distribution Cabinet
  const knxRack = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.1, 0.45), mats.darkMetal);
  knxRack.position.set(2.45, 1.05, 4.66);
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
  rackBusLed.position.set(2.45, 1.65, 4.4);
  groundGroup.add(rackBusLed);

  // --- FOYER (app x -0.95..1.73, z 0.19..4.96) ---
  const foyerCeil = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.05, 4.7), mats.hammeredMetal);
  foyerCeil.position.set(0.39, WALL_HEIGHT - 0.025, 2.58);
  groundGroup.add(foyerCeil);

  const foyerDesk = createFoyerReceptionDesk(mats);
  foyerDesk.position.set(0.35, 0, 2.35);
  foyerDesk.rotation.y = -Math.PI / 2;
  groundGroup.add(foyerDesk);

  addWallKnxCluster(groundGroup, 'foyer', 'SENIRO GOOD', -0.9, 1.38, 1.4, Math.PI / 2, false);

  const foyerSensor = createPirSensor(mats);
  foyerSensor.group.position.set(0.4, WALL_HEIGHT - 0.02, 2.4);
  groundGroup.add(foyerSensor.group);
  roomRigs.foyer.sensors.push(foyerSensor);

  const banquette = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.48, 1.45), mats.boucleCream);
  banquette.position.set(-0.64, 0.24, 3.75);
  banquette.castShadow = true;
  groundGroup.add(banquette);

  const foyerMirror = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.85, 1.3), mats.mirrorGlass);
  foyerMirror.position.set(-0.92, 1.55, 3.75);
  groundGroup.add(foyerMirror);

  const cubistMat = trackMat(
    new THREE.MeshStandardMaterial({ map: tex.cubistRelief, roughness: 0.45 })
  );
  const foyerArt = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.6, 1.15), cubistMat);
  foyerArt.position.set(1.7, 1.62, 3.4);
  groundGroup.add(foyerArt);

  const foyerConsole = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.72, 1.55), mats.walnut);
  foyerConsole.position.set(1.48, 0.36, 3.4);
  foyerConsole.castShadow = true;
  groundGroup.add(foyerConsole);

  const foyerAlexa = createAlexaSpeaker(mats);
  foyerAlexa.group.position.set(1.48, 0.74, 3.4);
  groundGroup.add(foyerAlexa.group);
  registerInteractable(foyerAlexa.hitbox, {
    id: 'alexa-foyer',
    type: 'alexa',
    roomId: 'foyer',
    label: 'Alexa · Main Foyer & Lift',
    sublabel: 'Click for voice commands (incl. Elevator)',
  });
  roomRigs.foyer.alexas.push(foyerAlexa);

  // =========================================================================
  // 4. FIRST FLOOR SLABS, WALLS, DOORS, WINDOWS, DECOR & ROOF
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

  // Main FF slab (app x -8.0..8.0, z -6.9..4.6) cut around elevator shaft,
  // stairwell void and Rossella open-air loggia recess (app x -6.45..-3.52, z 2.50..3.95)
  add1fSlab(-8.0, -6.9, 8.0, -3.42, mats.chevronOak);
  add1fSlab(-8.0, -3.42, 1.74, -1.37, mats.chevronOak);
  add1fSlab(4.06, -3.42, 8.0, -1.37, mats.chevronOak);
  add1fSlab(-8.0, -1.37, -3.8, 0.17, mats.chevronOak);
  add1fSlab(-2.26, -1.37, 1.74, 0.17, mats.chevronOak);
  add1fSlab(4.06, -1.37, 8.0, 0.17, mats.chevronOak);
  add1fSlab(-8.0, 0.17, 1.74, 0.19, mats.chevronOak);
  add1fSlab(4.06, 0.17, 8.0, 0.19, mats.chevronOak);
  add1fSlab(-8.0, 0.19, 8.0, 2.5, mats.chevronOak);
  add1fSlab(-8.0, 2.5, -6.45, 3.95, mats.chevronOak);
  add1fSlab(-3.52, 2.5, 8.0, 3.95, mats.chevronOak);
  add1fSlab(-8.0, 3.95, 8.0, 4.6, mats.chevronOak);
  // Rossella open-air loggia recess deck
  add1fSlab(-6.45, 2.5, -3.52, 3.95, mats.travertine);
  // North wing (Alessandro / Family Living)
  add1fSlab(-3.98, -8.55, 4.06, -6.9, mats.chevronOak);
  // North balcony
  add1fSlab(-0.75, -10.5, 3.8, -8.55, mats.travertine);
  // West terrace deck
  add1fSlab(-9.0, 0.35, -7.99, 4.6, mats.travertine);

  // FF Bath floor overlays
  addFloorOverlay(firstFloorGroup, ax(0.55), az(1.82), ax(4.22), az(3.12), FLOOR_HEIGHT, mats.travertine); // NW bath
  addFloorOverlay(firstFloorGroup, ax(12.62), az(9.33), ax(15.93), az(12.58), FLOOR_HEIGHT, mats.travertine); // Master bath
  addFloorOverlay(firstFloorGroup, ax(10.82), az(8.78), ax(12.37), az(12.7), FLOOR_HEIGHT, mats.diamondBw); // Rebecca bath

  // GF Roof Caps / soffits for single-storey areas outside FF footprint
  add1fSlab(-8.0, -8.45, -3.98, -6.9, mats.walnutSlats, roofGroup); // Over Living 01 north strip
  add1fSlab(4.06, -8.45, 7.8, -6.9, mats.walnutSlats, roofGroup); // Over Dining north strip
  add1fSlab(-8.0, 4.6, 1.73, 5.13, mats.travertine, roofGroup); // Over GF south strip
  add1fSlab(1.73, 4.6, 8.02, 9.25, mats.travertine, roofGroup); // Over Staff Wing

  const nSoffitLed = new THREE.Mesh(new THREE.BoxGeometry(16.0, 0.03, 0.05), facadeGlowMat);
  nSoffitLed.position.set(-0.2, FLOOR_HEIGHT - SLAB_THICKNESS - 0.01, -8.47);
  roofGroup.add(nSoffitLed);

  // ================= FIRST FLOOR PERIMETER WALLS & WINDOWS =================
  // Alessandro north wall (plan Z=0) with two windows
  wPlan(firstFloorGroup, 4.22, 0.0, 4.85, 0.0, FLOOR_HEIGHT, WALL_HEIGHT, 0.22, 1);
  gPlan(firstFloorGroup, 4.85, 0.0, 5.65, 0.0, FLOOR_HEIGHT, WALL_HEIGHT, 1, false);
  wPlan(firstFloorGroup, 5.65, 0.0, 5.95, 0.0, FLOOR_HEIGHT, WALL_HEIGHT, 0.22, 1);
  gPlan(firstFloorGroup, 5.95, 0.0, 6.75, 0.0, FLOOR_HEIGHT, WALL_HEIGHT, 1, false);
  wPlan(firstFloorGroup, 6.75, 0.0, 7.92, 0.0, FLOOR_HEIGHT, WALL_HEIGHT, 0.22, 1);

  // Family Living north wall + sliding glass onto north balcony
  wPlan(firstFloorGroup, 8.07, 0.0, 8.6, 0.0, FLOOR_HEIGHT, WALL_HEIGHT, 0.22, 1);
  gPlan(firstFloorGroup, 8.6, 0.0, 11.6, 0.0, FLOOR_HEIGHT, WALL_HEIGHT, 1, true);
  wPlan(firstFloorGroup, 11.6, 0.0, 12.0, 0.0, FLOOR_HEIGHT, WALL_HEIGHT, 0.22, 1);
  // Family Living east exterior return wall down to master north wall
  wPlan(firstFloorGroup, 12.0, 0.0, 12.0, 1.68, FLOOR_HEIGHT, WALL_HEIGHT, 0.24, 1);

  // Master bedroom north wall (Master suite is open to Family Living to the west)
  wPlan(firstFloorGroup, 12.0, 1.68, 16.07, 1.68, FLOOR_HEIGHT, WALL_HEIGHT, 0.24, 1);

  // West outer wall (X=0.355) with windows (ends at Z=10.95 where Rossella loggia recess begins)
  wPlan(firstFloorGroup, 0.355, 1.56, 0.355, 2.58, FLOOR_HEIGHT, WALL_HEIGHT, 0.29, 1);
  gPlan(firstFloorGroup, 0.355, 2.58, 0.355, 3.05, FLOOR_HEIGHT, WALL_HEIGHT, 1, false);
  wPlan(firstFloorGroup, 0.355, 3.05, 0.355, 3.85, FLOOR_HEIGHT, WALL_HEIGHT, 0.29, 1);
  gPlan(firstFloorGroup, 0.355, 3.85, 0.355, 4.2, FLOOR_HEIGHT, WALL_HEIGHT, 1, false);
  wPlan(firstFloorGroup, 0.355, 4.2, 0.355, 7.52, FLOOR_HEIGHT, WALL_HEIGHT, 0.29, 1);
  gPlan(firstFloorGroup, 0.355, 7.52, 0.355, 8.23, FLOOR_HEIGHT, WALL_HEIGHT, 1, false);
  wPlan(firstFloorGroup, 0.355, 8.23, 0.355, 10.12, FLOOR_HEIGHT, WALL_HEIGHT, 0.29, 1);
  gPlan(firstFloorGroup, 0.355, 10.12, 0.355, 10.82, FLOOR_HEIGHT, WALL_HEIGHT, 1, false);
  wPlan(firstFloorGroup, 0.355, 10.82, 0.355, 10.95, FLOOR_HEIGHT, WALL_HEIGHT, 0.29, 1);

  // East outer wall (X=16.07) with windows
  wPlan(firstFloorGroup, 16.07, 1.56, 16.07, 2.04, FLOOR_HEIGHT, WALL_HEIGHT, 0.28, 1);
  gPlan(firstFloorGroup, 16.07, 2.04, 16.07, 2.6, FLOOR_HEIGHT, WALL_HEIGHT, 1, false);
  wPlan(firstFloorGroup, 16.07, 2.6, 16.07, 10.85, FLOOR_HEIGHT, WALL_HEIGHT, 0.28, 1);
  gPlan(firstFloorGroup, 16.07, 10.85, 16.07, 12.45, FLOOR_HEIGHT, WALL_HEIGHT, 1, false);
  wPlan(firstFloorGroup, 16.07, 12.45, 16.07, 12.87, FLOOR_HEIGHT, WALL_HEIGHT, 0.28, 1);

  // ---- South facade: Rossella suite + open-air loggia recess ----
  // Rossella south wall at Z=10.95: solid + full-width sliding glass to loggia
  wPlan(firstFloorGroup, 0.21, 10.95, 1.82, 10.95, FLOOR_HEIGHT, WALL_HEIGHT, 0.25, 1);
  gPlan(firstFloorGroup, 1.82, 10.95, 4.7, 10.95, FLOOR_HEIGHT, WALL_HEIGHT, 1, true);
  // Loggia recess west boundary wall
  wPlan(firstFloorGroup, 1.7, 10.95, 1.7, 12.9, FLOOR_HEIGHT, WALL_HEIGHT, 0.25, 1);
  // Loggia recess south boundary wall with W-05 window (X 2.02..2.66)
  wPlan(firstFloorGroup, 1.7, 12.565, 2.02, 12.565, FLOOR_HEIGHT, WALL_HEIGHT, 0.23, 1);
  gPlan(firstFloorGroup, 2.02, 12.565, 2.66, 12.565, FLOOR_HEIGHT, WALL_HEIGHT, 1, false);
  wPlan(firstFloorGroup, 2.66, 12.565, 3.57, 12.565, FLOOR_HEIGHT, WALL_HEIGHT, 0.23, 1);
  // Recess column (plan X 3.58..3.92) + AC/service enclosure (plan X 4.0..4.68, Z 12.42..12.90)
  wPlan(firstFloorGroup, 3.57, 12.565, 4.0, 12.565, FLOOR_HEIGHT, WALL_HEIGHT, 0.27, 1);
  wPlan(firstFloorGroup, 4.0, 12.66, 4.68, 12.66, FLOOR_HEIGHT, WALL_HEIGHT, 0.48, 1);

  // ---- South facade: Rebecca bath at Z=12.70 (W-07 window X 11.08..11.73) ----
  wPlan(firstFloorGroup, 9.65, 12.7, 10.05, 12.7, FLOOR_HEIGHT, WALL_HEIGHT, 0.25, 1);
  wPlan(firstFloorGroup, 10.05, 12.7, 10.32, 12.7, FLOOR_HEIGHT, WALL_HEIGHT, 0.25, 1);
  wPlan(firstFloorGroup, 10.32, 12.7, 11.08, 12.7, FLOOR_HEIGHT, WALL_HEIGHT, 0.25, 1);
  gPlan(firstFloorGroup, 11.08, 12.7, 11.73, 12.7, FLOOR_HEIGHT, WALL_HEIGHT, 1, false);
  wPlan(firstFloorGroup, 11.73, 12.7, 12.6, 12.7, FLOOR_HEIGHT, WALL_HEIGHT, 0.25, 1);

  // ---- South facade: Master spa bath at Z=12.82 ----
  wPlan(firstFloorGroup, 12.2, 12.82, 14.37, 12.82, FLOOR_HEIGHT, WALL_HEIGHT, 0.25, 1);
  gPlan(firstFloorGroup, 14.37, 12.82, 15.93, 12.82, FLOOR_HEIGHT, WALL_HEIGHT, 1, false);
  wPlan(firstFloorGroup, 15.93, 12.82, 16.07, 12.82, FLOOR_HEIGHT, WALL_HEIGHT, 0.28, 1);

  // ---- South facade: Rebecca bedroom at Z=12.92 (window + glazing + inward French doors) ----
  wPlan(firstFloorGroup, 4.68, 12.92, 6.0, 12.92, FLOOR_HEIGHT, WALL_HEIGHT, 0.22, 1);
  gPlan(firstFloorGroup, 6.0, 12.92, 6.27, 12.92, FLOOR_HEIGHT, WALL_HEIGHT, 1, false);
  wPlan(firstFloorGroup, 6.27, 12.92, 6.33, 12.92, FLOOR_HEIGHT, WALL_HEIGHT, 0.22, 1);
  gPlan(firstFloorGroup, 6.33, 12.92, 6.57, 12.92, FLOOR_HEIGHT, WALL_HEIGHT, 1, false);
  wPlan(firstFloorGroup, 6.57, 12.92, 7.29, 12.92, FLOOR_HEIGHT, WALL_HEIGHT, 0.22, 1);
  gPlan(firstFloorGroup, 7.29, 12.92, 8.15, 12.92, FLOOR_HEIGHT, WALL_HEIGHT, 1, false);
  wPlan(firstFloorGroup, 8.15, 12.92, 8.28, 12.92, FLOOR_HEIGHT, WALL_HEIGHT, 0.22, 1);
  addGlassFrenchDoor(firstFloorGroup, 'door-rebecca_french', 'rebecca_bed', "Rebecca's French Doors", 8.965, 12.92, 1.37, 1);
  // East return jamb connecting stepped facade (Z 12.70 -> 12.92)
  wPlan(firstFloorGroup, 9.71, 12.7, 9.71, 13.03, FLOOR_HEIGHT, WALL_HEIGHT, 0.12, 1);

  // North balcony low parapet + glass railings + colliders
  wPlan(firstFloorGroup, 7.45, -1.9, 7.7, -1.9, FLOOR_HEIGHT, 1.05, 0.22, 1, mats.travertine);
  wPlan(firstFloorGroup, 11.75, -1.9, 12.0, -1.9, FLOOR_HEIGHT, 1.05, 0.22, 1, mats.travertine);
  wPlan(firstFloorGroup, 7.45, -1.9, 12.0, -1.9, FLOOR_HEIGHT, 1.05, 0.16, 1, mats.travertine);
  const northBalcGlass = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.95, 0.05), mats.glass);
  northBalcGlass.position.set(ax(9.725), FLOOR_HEIGHT + 1.55, az(-1.86));
  northBalcGlass.visible = false;
  firstFloorGroup.add(northBalcGlass);
  colliders.push({ minX: ax(7.45), maxX: ax(12.0), minZ: az(-2.0), maxZ: az(-1.78), floor: 1 });
  colliders.push({ minX: ax(7.45) - 0.05, maxX: ax(7.7) + 0.05, minZ: az(-1.9), maxZ: az(-0.2), floor: 1 });
  colliders.push({ minX: ax(11.75) - 0.05, maxX: ax(12.0) + 0.05, minZ: az(-1.9), maxZ: az(-0.2), floor: 1 });

  // West terrace glass rail
  const wtGlassS = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.05, 0.05), mats.glass);
  wtGlassS.position.set(-8.5, FLOOR_HEIGHT + 0.525, 4.58);
  firstFloorGroup.add(wtGlassS);
  const wtGlassW = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.05, 4.25), mats.glass);
  wtGlassW.position.set(-8.98, FLOOR_HEIGHT + 0.525, 2.47);
  firstFloorGroup.add(wtGlassW);
  colliders.push({ minX: -9.03, maxX: -7.99, minZ: 4.55, maxZ: 4.63, floor: 1 });
  colliders.push({ minX: -9.03, maxX: -8.95, minZ: 0.35, maxZ: 4.63, floor: 1 });

  // ================= FIRST FLOOR INTERIOR PARTITIONS, DOORS & FACE ID =================
  // Alessandro east wall
  wPlan(firstFloorGroup, 7.995, 0.0, 7.995, 4.75, FLOOR_HEIGHT, WALL_HEIGHT, 0.15, 1);
  // Alessandro west wall with window + open passage to NW dressing
  wPlan(firstFloorGroup, 4.3, -0.1, 4.3, 0.53, FLOOR_HEIGHT, WALL_HEIGHT, 0.16, 1);
  gPlan(firstFloorGroup, 4.3, 0.53, 4.3, 1.16, FLOOR_HEIGHT, WALL_HEIGHT, 1, false);
  wPlan(firstFloorGroup, 4.3, 1.16, 4.3, 3.27, FLOOR_HEIGHT, WALL_HEIGHT, 0.16, 1);
  wPlan(firstFloorGroup, 4.3, 4.57, 4.3, 5.42, FLOOR_HEIGHT, WALL_HEIGHT, 0.16, 1);

  // South wall of Alessandro / Family Living at plan Z=4.87 (upper hall opens east of X=5.92)
  wPlan(firstFloorGroup, 5.61, 4.87, 6.05, 4.87, FLOOR_HEIGHT, WALL_HEIGHT, 0.22, 1);
  dPlan(firstFloorGroup, 'door-alessandro_bed', 'alessandro_bed', "Alessandro's Suite Door", 6.5, 4.87, FLOOR_HEIGHT, Math.PI / 2, 0.9, 1, false, 1);
  wPlan(firstFloorGroup, 6.95, 4.87, 8.66, 4.87, FLOOR_HEIGHT, WALL_HEIGHT, 0.22, 1);
  // Open hall portal 8.66..9.94
  const hallPortalHeader = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.14, 0.24), mats.darkMetal);
  hallPortalHeader.position.set(ax(9.3), FLOOR_HEIGHT + 2.48, az(4.87));
  firstFloorGroup.add(hallPortalHeader);
  [8.66, 9.94].forEach((jx) => {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.07, 2.48, 0.24), mats.darkMetal);
    jamb.position.set(ax(jx), FLOOR_HEIGHT + 1.24, az(4.87));
    firstFloorGroup.add(jamb);
  });
  wPlan(firstFloorGroup, 9.94, 4.87, 12.26, 4.87, FLOOR_HEIGHT, WALL_HEIGHT, 0.22, 1);

  // NW bath / dressing wing walls
  wPlan(firstFloorGroup, 0.21, 1.68, 1.5, 1.68, FLOOR_HEIGHT, WALL_HEIGHT, 0.24, 1);
  gPlan(firstFloorGroup, 1.5, 1.68, 2.2, 1.68, FLOOR_HEIGHT, WALL_HEIGHT, 1, false);
  wPlan(firstFloorGroup, 2.2, 1.68, 4.38, 1.68, FLOOR_HEIGHT, WALL_HEIGHT, 0.24, 1);
  // X=2.9 is a short return stub off the north wall, not a full partition
  wPlan(firstFloorGroup, 0.5, 3.2, 3.25, 3.2, FLOOR_HEIGHT, WALL_HEIGHT, 0.16, 1);
  dPlan(firstFloorGroup, 'door-alessandro_bath', 'alessandro_bed', 'NW Bath Door', 3.65, 3.2, FLOOR_HEIGHT, Math.PI / 2, 0.8, 1, false, 1);
  wPlan(firstFloorGroup, 2.9, 1.8, 2.9, 2.36, FLOOR_HEIGHT, WALL_HEIGHT, 0.16, 1);
  // Shared Rossella / NW wing wall
  wPlan(firstFloorGroup, 0.21, 5.335, 5.92, 5.335, FLOOR_HEIGHT, WALL_HEIGHT, 0.17, 1);

  // Rossella vestibule / lift lobby: thick wall block at X=5.765, door on vertical wall
  // opening Z 5.95..6.85 hinged north and swinging west into the suite vestibule
  wPlan(firstFloorGroup, 5.765, 4.74, 5.765, 5.96, FLOOR_HEIGHT, WALL_HEIGHT, 0.3, 1);
  dPlan(firstFloorGroup, 'door-rossella_bed', 'rossella_bed', "Rossella's Suite Door", 5.78, 6.41, FLOOR_HEIGHT, 0, 0.9, 1, false, -1);
  wPlan(firstFloorGroup, 5.765, 6.86, 5.765, 7.0, FLOOR_HEIGHT, WALL_HEIGHT, 0.3, 1);
  // Rossella east wall along loggia recess to south facade
  wPlan(firstFloorGroup, 4.68, 8.45, 4.68, 12.9, FLOOR_HEIGHT, WALL_HEIGHT, 0.36, 1);

  // Master suite: continuous stairwell-east / master-west wall, then solid west wall to south facade
  wPlan(firstFloorGroup, 12.38, 4.75, 12.38, 8.63, FLOOR_HEIGHT, WALL_HEIGHT, 0.24, 1);
  wPlan(firstFloorGroup, 12.495, 8.63, 12.495, 12.9, FLOOR_HEIGHT, WALL_HEIGHT, 0.25, 1);
  // Master bath partition at Z=9.245: solid | door (opens south into bath) | pier | fixed glazing | wall
  wPlan(firstFloorGroup, 12.47, 9.245, 13.07, 9.245, FLOOR_HEIGHT, WALL_HEIGHT, 0.18, 1);
  dPlan(firstFloorGroup, 'door-master_bath', 'master_bath', 'Master Bath Door', 13.515, 9.245, FLOOR_HEIGHT, Math.PI / 2, 0.89, 1, false, -1);
  wPlan(firstFloorGroup, 13.96, 9.245, 14.21, 9.245, FLOOR_HEIGHT, WALL_HEIGHT, 0.18, 1);
  gPlan(firstFloorGroup, 14.21, 9.245, 15.47, 9.245, FLOOR_HEIGHT, WALL_HEIGHT, 1, false);
  wPlan(firstFloorGroup, 15.47, 9.245, 16.07, 9.245, FLOOR_HEIGHT, WALL_HEIGHT, 0.18, 1);

  // Rebecca / bath north wall at plan Z=8.63
  wPlan(firstFloorGroup, 4.49, 8.63, 6.05, 8.63, FLOOR_HEIGHT, WALL_HEIGHT, 0.3, 1);
  dPlan(firstFloorGroup, 'door-rebecca_bed', 'rebecca_bed', "Rebecca's Suite Door", 6.5, 8.63, FLOOR_HEIGHT, Math.PI / 2, 0.9, 1, false, -1);
  wPlan(firstFloorGroup, 6.96, 8.63, 12.37, 8.63, FLOOR_HEIGHT, WALL_HEIGHT, 0.3, 1);
  // Rebecca bath west wall at X=10.74 with door opening Z 8.88..9.76 (opens east into bath)
  wPlan(firstFloorGroup, 10.74, 8.55, 10.74, 8.88, FLOOR_HEIGHT, WALL_HEIGHT, 0.16, 1);
  dPlan(firstFloorGroup, 'door-rebecca_bath', 'rebecca_bed', "Rebecca's Bath Door", 10.74, 9.32, FLOOR_HEIGHT, 0, 0.88, 1, false, 1);
  wPlan(firstFloorGroup, 10.74, 9.76, 10.74, 12.82, FLOOR_HEIGHT, WALL_HEIGHT, 0.16, 1);
  // Partial freestanding TV partition inside Rebecca bedroom
  wPlan(firstFloorGroup, 7.325, 9.43, 7.325, 12.11, FLOOR_HEIGHT, WALL_HEIGHT, 0.15, 1);

  // Face detection readers (mounted flush on wall faces, upright)
  frPlan(firstFloorGroup, 'face-alessandro_bed', 'alessandro_bed', "ALESSANDRO'S SUITE", 7.35, FLOOR_HEIGHT + 1.46, 4.98, 0, 1);
  frPlan(firstFloorGroup, 'face-master_bed', 'master_bed', 'MASTER SUITE', 12.84, FLOOR_HEIGHT + 1.46, 9.155, Math.PI, 1);
  frPlan(firstFloorGroup, 'face-rossella_bed', 'rossella_bed', "ROSSELLA'S SUITE", 5.915, FLOOR_HEIGHT + 1.46, 5.74, Math.PI / 2, 1);
  frPlan(firstFloorGroup, 'face-rebecca_bed', 'rebecca_bed', "REBECCA'S SUITE", 7.15, FLOOR_HEIGHT + 1.46, 8.48, Math.PI, 1);
  frPlan(firstFloorGroup, 'face-master_bath', 'master_bath', 'MASTER SPA', 14.08, FLOOR_HEIGHT + 1.46, 9.335, 0, 1);
  frPlan(firstFloorGroup, 'face-rebecca_bath', 'rebecca_bed', 'REBECCA BATH', 10.48, FLOOR_HEIGHT + 1.46, 8.78, 0, 1);

  // ================= FIRST FLOOR DECOR & KNX HARDWARE =================

  // --- UPPER HALL ---
  addWallKnxCluster(firstFloorGroup, 'upper_hall', 'UPPER HALL LCD', ax(8.4), FLOOR_HEIGHT + 1.38, az(4.98), 0, false);
  const hallConsole = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.78, 0.42), mats.walnut);
  hallConsole.position.set(ax(8.0), FLOOR_HEIGHT + 0.39, az(5.2));
  firstFloorGroup.add(hallConsole);
  const upperAlexa = createAlexaSpeaker(mats);
  upperAlexa.group.position.set(ax(8.0), FLOOR_HEIGHT + 0.78, az(5.2));
  firstFloorGroup.add(upperAlexa.group);
  registerInteractable(upperAlexa.hitbox, {
    id: 'alexa-upper_hall',
    type: 'alexa',
    roomId: 'upper_hall',
    label: 'Alexa · Upper Hall & Lift',
    sublabel: 'Click for voice commands',
  });
  roomRigs.upper_hall.alexas.push(upperAlexa);

  // --- ALESSANDRO'S RM, NW DRESSING & NW BATH ---
  const alessandroBed = createLuxuryBed(mats, mats.boucleWarmGray, false);
  alessandroBed.rotation.y = Math.PI / 2;
  alessandroBed.position.set(ax(5.54), FLOOR_HEIGHT, -6.0);
  firstFloorGroup.add(alessandroBed);
  const beanBag = new THREE.Mesh(new THREE.SphereGeometry(0.48, 14, 10), mats.velvetTaupe);
  beanBag.scale.set(1.1, 0.72, 1.1);
  beanBag.position.set(ax(6.55), FLOOR_HEIGHT + 0.3, az(0.85));
  beanBag.castShadow = true;
  firstFloorGroup.add(beanBag);
  const alessandroTv = createSmartTvUnit(mats, tvAnimator.texture, 1.45, 0.84, true);
  alessandroTv.group.position.set(ax(7.92), FLOOR_HEIGHT, -6.0);
  alessandroTv.group.rotation.y = -Math.PI / 2;
  firstFloorGroup.add(alessandroTv.group);
  registerInteractable(alessandroTv.hitbox, {
    id: 'tv-alessandro_bed',
    type: 'tv',
    roomId: 'alessandro_bed',
    label: "Alessandro's Smart TV",
    sublabel: 'Click to toggle TV',
  });
  roomRigs.alessandro_bed.tvs.push(alessandroTv);

  const alessWardrobe = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.45, 0.55), mats.walnutSlats);
  alessWardrobe.position.set(-5.9, FLOOR_HEIGHT + 1.225, -3.52);
  firstFloorGroup.add(alessWardrobe);
  // Coffee bar along the bath south wall in the NW dressing lounge (flush to face Z=3.28)
  const alessCoffee = createSmegCoffeeCorner(mats);
  alessCoffee.position.set(ax(1.5), FLOOR_HEIGHT, az(3.57));
  alessCoffee.rotation.y = 0;
  firstFloorGroup.add(alessCoffee);

  const alessVanity = createDoubleVanity(mats, 1.4, mats.marble);
  alessVanity.position.set(-6.85, FLOOR_HEIGHT, az(2.09));
  firstFloorGroup.add(alessVanity);

  const alessandroCurtain = createMotorizedCurtains(mats, 2.2, 3.2);
  alessandroCurtain.group.position.set(ax(5.8), FLOOR_HEIGHT, az(0.17));
  firstFloorGroup.add(alessandroCurtain.group);
  registerInteractable(alessandroCurtain.hitbox, {
    id: 'curtain-alessandro_bed',
    type: 'curtain',
    roomId: 'alessandro_bed',
    label: "Alessandro's Curtains",
    sublabel: 'Click to toggle curtains',
  });
  roomRigs.alessandro_bed.curtains.push(alessandroCurtain);

  addWallKnxCluster(firstFloorGroup, 'alessandro_bed', 'ALESSANDRO RM', ax(7.92), FLOOR_HEIGHT + 1.38, az(4.10), -Math.PI / 2, true);
  const hvacAless = createHvacDiffuser(mats, 1.4);
  hvacAless.group.rotation.y = -Math.PI / 2;
  hvacAless.group.position.set(ax(7.83), FLOOR_HEIGHT + 3.05, az(4.05));
  firstFloorGroup.add(hvacAless.group);
  roomRigs.alessandro_bed.hvacs.push(hvacAless);

  const alessAlexa = createAlexaSpeaker(mats);
  alessAlexa.group.position.set(ax(2.20), FLOOR_HEIGHT + 0.91, az(3.57));
  firstFloorGroup.add(alessAlexa.group);
  registerInteractable(alessAlexa.hitbox, {
    id: 'alexa-alessandro_bed',
    type: 'alexa',
    roomId: 'alessandro_bed',
    label: "Alexa · Alessandro's Suite",
    sublabel: 'Click for voice commands',
  });
  roomRigs.alessandro_bed.alexas.push(alessAlexa);

  // --- FAMILY LIVING & NORTH BALCONY ---
  const famSofa = createCurvedSofa(mats, 1.75, mats.boucleCream);
  famSofa.rotation.y = -Math.PI / 2;
  famSofa.position.set(2.05, FLOOR_HEIGHT, -5.6);
  firstFloorGroup.add(famSofa);
  const famTable = createCoffeeTable(mats, true, mats.travertine);
  famTable.position.set(0.95, FLOOR_HEIGHT, -5.6);
  firstFloorGroup.add(famTable);
  const famDresser = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.8, 0.45), mats.walnut);
  famDresser.position.set(2.5, FLOOR_HEIGHT + 0.4, -3.97);
  firstFloorGroup.add(famDresser);
  const famTv = createSmartTvUnit(mats, tvAnimator.texture, 1.75, 1.0, true);
  famTv.group.position.set(ax(8.07), FLOOR_HEIGHT, -5.6);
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

  [0.0, 2.8].forEach((bx) => {
    const chair = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.55, 0.8), mats.boucleCream);
    chair.position.set(bx, FLOOR_HEIGHT + 0.275, -9.45);
    chair.castShadow = true;
    firstFloorGroup.add(chair);
  });

  const famCurtain = createMotorizedCurtains(mats, 2.8, 3.2);
  famCurtain.group.position.set(ax(10.1), FLOOR_HEIGHT, az(0.17));
  firstFloorGroup.add(famCurtain.group);
  registerInteractable(famCurtain.hitbox, {
    id: 'curtain-family_living',
    type: 'curtain',
    roomId: 'family_living',
    label: 'Family Living Balcony Drapes',
    sublabel: 'Click to toggle curtains',
  });
  roomRigs.family_living.curtains.push(famCurtain);

  addWallKnxCluster(firstFloorGroup, 'family_living', 'FAMILY LIVING', ax(7.65), FLOOR_HEIGHT + 1.38, az(4.76), Math.PI, true);
  const hvacFam = createHvacDiffuser(mats, 1.6);
  hvacFam.group.rotation.y = Math.PI;
  hvacFam.group.position.set(ax(8.4), FLOOR_HEIGHT + 3.05, az(4.4));
  firstFloorGroup.add(hvacFam.group);
  roomRigs.family_living.hvacs.push(hvacFam);

  const famAlexa = createAlexaSpeaker(mats);
  famAlexa.group.position.set(ax(9.35), FLOOR_HEIGHT + 0.39, az(2.55));
  firstFloorGroup.add(famAlexa.group);
  registerInteractable(famAlexa.hitbox, {
    id: 'alexa-family_living',
    type: 'alexa',
    roomId: 'family_living',
    label: 'Alexa · Family Living',
    sublabel: 'Click for voice commands',
  });
  roomRigs.family_living.alexas.push(famAlexa);

  // --- MASTER BEDROOM ---
  const masterBed = createLuxuryBed(mats, mats.velvetTaupe, false);
  masterBed.rotation.y = 0;
  masterBed.position.set(6.05, FLOOR_HEIGHT, az(2.93));
  firstFloorGroup.add(masterBed);
  const masterTv = createSmartTvUnit(mats, tvAnimator.texture, 1.65, 0.94, true);
  masterTv.group.position.set(ax(15.93), FLOOR_HEIGHT, az(5.40));
  masterTv.group.rotation.y = -Math.PI / 2;
  firstFloorGroup.add(masterTv.group);
  registerInteractable(masterTv.hitbox, {
    id: 'tv-master_bed',
    type: 'tv',
    roomId: 'master_bed',
    label: 'Master Suite Smart TV',
    sublabel: 'Click to toggle TV',
  });
  roomRigs.master_bed.tvs.push(masterTv);

  const masterCurtain = createMotorizedCurtains(mats, 0.9, 3.2);
  masterCurtain.group.position.set(ax(15.89), FLOOR_HEIGHT, az(2.32));
  masterCurtain.group.rotation.y = -Math.PI / 2;
  firstFloorGroup.add(masterCurtain.group);
  registerInteractable(masterCurtain.hitbox, {
    id: 'curtain-master_bed',
    type: 'curtain',
    roomId: 'master_bed',
    label: 'Master Suite Curtains',
    sublabel: 'Click to toggle curtains',
  });
  roomRigs.master_bed.curtains.push(masterCurtain);

  // KNX screen on the free east wall bay between the TV console and the dressing wardrobe
  addWallKnxCluster(firstFloorGroup, 'master_bed', 'MASTER SUITE', ax(15.93), FLOOR_HEIGHT + 1.38, az(6.85), -Math.PI / 2, true);
  const hvacMaster = createHvacDiffuser(mats, 1.6);
  hvacMaster.group.position.set(ax(14.2), FLOOR_HEIGHT + 3.05, az(6.0));
  firstFloorGroup.add(hvacMaster.group);
  roomRigs.master_bed.hvacs.push(hvacMaster);

  const masterAlexa = createAlexaSpeaker(mats);
  masterAlexa.group.position.set(ax(15.60), FLOOR_HEIGHT + 0.52, az(4.75));
  firstFloorGroup.add(masterAlexa.group);
  registerInteractable(masterAlexa.hitbox, {
    id: 'alexa-master_bed',
    type: 'alexa',
    roomId: 'master_bed',
    label: 'Alexa · Master Suite',
    sublabel: 'Click for voice commands',
  });
  roomRigs.master_bed.alexas.push(masterAlexa);

  // --- MASTER DRESSING & SPA BATH (`master_bath`) ---
  // Dressing furniture inside master suite (bedroom south half + west wall), not in Rebecca strip
  const masterWardW = new THREE.Mesh(new THREE.BoxGeometry(0.52, 2.5, 3.3), mats.walnut);
  masterWardW.position.set(ax(12.76), FLOOR_HEIGHT + 1.25, az(6.60));
  firstFloorGroup.add(masterWardW);
  const masterWardS = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.4, 0.5), mats.walnutSlats);
  masterWardS.position.set(ax(15.68), FLOOR_HEIGHT + 1.2, az(8.0));
  masterWardS.rotation.y = Math.PI / 2;
  firstFloorGroup.add(masterWardS);
  const dressIsland = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.88, 1.4), mats.walnutSlats);
  dressIsland.position.set(ax(14.2), FLOOR_HEIGHT + 0.44, az(7.55));
  dressIsland.castShadow = true;
  firstFloorGroup.add(dressIsland);
  const dressIslandTop = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.04, 1.45), mats.marble);
  dressIslandTop.position.set(ax(14.2), FLOOR_HEIGHT + 0.9, az(7.55));
  firstFloorGroup.add(dressIslandTop);
  const dressingSeat = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 0.55), mats.boucleCream);
  dressingSeat.position.set(ax(14.2), FLOOR_HEIGHT + 0.225, az(6.50));
  firstFloorGroup.add(dressingSeat);

  const tub = createBathtubAndVanity(mats);
  tub.rotation.y = 0;
  tub.position.set(ax(14.95), FLOOR_HEIGHT, az(11.65));
  firstFloorGroup.add(tub);
  const masterVanity = createDoubleVanity(mats, 1.85, mats.marble);
  masterVanity.position.set(ax(12.89), FLOOR_HEIGHT, az(11.10));
  masterVanity.rotation.y = Math.PI / 2;
  firstFloorGroup.add(masterVanity);
  // Tall storage beside bed along east wall (between window and TV console)
  const masterStorage = new THREE.Mesh(new THREE.BoxGeometry(1.25, 2.35, 0.45), mats.walnut);
  masterStorage.position.set(ax(15.705), FLOOR_HEIGHT + 1.175, az(3.60));
  masterStorage.rotation.y = Math.PI / 2;
  firstFloorGroup.add(masterStorage);
  const masterShowerGlass = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.35, 1.3), mats.glass);
  masterShowerGlass.position.set(ax(13.95), FLOOR_HEIGHT + 1.175, az(12.02));
  firstFloorGroup.add(masterShowerGlass);

  addWallKnxCluster(firstFloorGroup, 'master_bath', 'MASTER SPA', ax(15.93), FLOOR_HEIGHT + 1.38, az(9.90), -Math.PI / 2, true);
  const hvacBath = createHvacDiffuser(mats, 1.3);
  hvacBath.group.position.set(ax(14.5), FLOOR_HEIGHT + 3.05, az(10.45));
  firstFloorGroup.add(hvacBath.group);
  roomRigs.master_bath.hvacs.push(hvacBath);
  const bathSensor = createPirSensor(mats);
  bathSensor.group.position.set(ax(14.1), FLOOR_HEIGHT + WALL_HEIGHT - 0.02, az(11.05));
  firstFloorGroup.add(bathSensor.group);
  roomRigs.master_bath.sensors.push(bathSensor);

  const masterBathCurtain = createMotorizedCurtains(mats, 1.9, 3.2);
  masterBathCurtain.group.position.set(ax(15.89), FLOOR_HEIGHT, az(11.62));
  masterBathCurtain.group.rotation.y = -Math.PI / 2;
  firstFloorGroup.add(masterBathCurtain.group);
  registerInteractable(masterBathCurtain.hitbox, {
    id: 'curtain-master_bath',
    type: 'curtain',
    roomId: 'master_bath',
    label: 'Master Spa Curtains',
    sublabel: 'Click to toggle curtains',
  });
  roomRigs.master_bath.curtains.push(masterBathCurtain);

  // --- ROSSELLA'S SUITE ---
  const rossellaBed = createBurgundyArchCircularBed(mats, 1.72);
  rossellaBed.rotation.y = Math.PI / 2;
  rossellaBed.position.set(ax(2.0), FLOOR_HEIGHT, az(9.10));
  firstFloorGroup.add(rossellaBed);

  const rossIsland = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.88, 1.2), mats.walnutSlats);
  rossIsland.position.set(ax(3.05), FLOOR_HEIGHT + 0.44, az(6.82));
  rossIsland.castShadow = true;
  firstFloorGroup.add(rossIsland);
  const rossIslandTop = new THREE.Mesh(new THREE.BoxGeometry(0.97, 0.04, 1.25), mats.calacattaViola);
  rossIslandTop.position.set(ax(3.05), FLOOR_HEIGHT + 0.9, az(6.82));
  firstFloorGroup.add(rossIslandTop);
  const rossWardrobe = new THREE.Mesh(new THREE.BoxGeometry(3.0, 2.45, 0.52), mats.walnut);
  rossWardrobe.position.set(ax(2.65), FLOOR_HEIGHT + 1.225, az(5.68));
  firstFloorGroup.add(rossWardrobe);

  // Wall-mounted TV above linear fireplace console on solid east wall (X=4.68 inner face 4.50)
  const rossellaTv = createSmartTvUnit(mats, tvAnimator.texture, 1.45, 0.84, false);
  rossellaTv.group.position.set(ax(4.52), FLOOR_HEIGHT + 0.25, az(9.75));
  rossellaTv.group.rotation.y = -Math.PI / 2;
  firstFloorGroup.add(rossellaTv.group);
  registerInteractable(rossellaTv.hitbox, {
    id: 'tv-rossella_bed',
    type: 'tv',
    roomId: 'rossella_bed',
    label: "Rossella's Smart TV",
    sublabel: 'Click to toggle TV',
  });
  roomRigs.rossella_bed.tvs.push(rossellaTv);
  const rossFire = createLinearFireplaceConsole(mats, 1.9, mats.calacattaViola);
  rossFire.rotation.y = -Math.PI / 2;
  rossFire.position.set(ax(4.50), FLOOR_HEIGHT, az(9.75));
  firstFloorGroup.add(rossFire);

  // Coffee bar along solid west wall between wardrobe and window
  const rossSmeg = createSmegCoffeeCorner(mats);
  rossSmeg.rotation.y = Math.PI / 2;
  rossSmeg.position.set(ax(0.79), FLOOR_HEIGHT, az(6.41));
  firstFloorGroup.add(rossSmeg);

  // Two motorized curtains on the two west windows (Z 7.52..8.23 and 10.12..10.82)
  const rossellaCurtain = createMotorizedCurtains(mats, 0.7, 3.2);
  rossellaCurtain.group.position.set(ax(0.54), FLOOR_HEIGHT, az(7.875));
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

  const rossellaCurtain2 = createMotorizedCurtains(mats, 0.7, 3.2);
  rossellaCurtain2.group.position.set(ax(0.54), FLOOR_HEIGHT, az(10.47));
  rossellaCurtain2.group.rotation.y = Math.PI / 2;
  firstFloorGroup.add(rossellaCurtain2.group);
  registerInteractable(rossellaCurtain2.hitbox, {
    id: 'curtain-rossella_bed-2',
    type: 'curtain',
    roomId: 'rossella_bed',
    label: "Rossella's Curtains",
    sublabel: 'Click to toggle curtains',
  });
  roomRigs.rossella_bed.curtains.push(rossellaCurtain2);

  addWallKnxCluster(firstFloorGroup, 'rossella_bed', 'ROSSELLA RM', ax(5.615), FLOOR_HEIGHT + 1.38, az(5.59), -Math.PI / 2, true);
  const hvacRoss = createHvacDiffuser(mats, 1.4);
  hvacRoss.group.rotation.y = -Math.PI / 2;
  hvacRoss.group.position.set(ax(4.20), FLOOR_HEIGHT + 3.05, az(9.1));
  firstFloorGroup.add(hvacRoss.group);
  roomRigs.rossella_bed.hvacs.push(hvacRoss);
  const rossAlexa = createAlexaSpeaker(mats);
  rossAlexa.group.position.set(ax(3.05), FLOOR_HEIGHT + 0.92, az(6.82));
  firstFloorGroup.add(rossAlexa.group);
  registerInteractable(rossAlexa.hitbox, {
    id: 'alexa-rossella_bed',
    type: 'alexa',
    roomId: 'rossella_bed',
    label: "Alexa · Rossella's Suite",
    sublabel: 'Click for voice commands',
  });
  roomRigs.rossella_bed.alexas.push(rossAlexa);

  // --- REBECCA'S SUITE & BATH ---
  const rebeccaBed = createLuxuryBed(mats, mats.boucleCream, false);
  rebeccaBed.position.set(ax(6.04), FLOOR_HEIGHT, az(10.70));
  rebeccaBed.rotation.y = Math.PI / 2;
  firstFloorGroup.add(rebeccaBed);
  const saucerChand = createSaucerHaloChandelier(mats);
  saucerChand.group.position.set(ax(6.3), FLOOR_HEIGHT + WALL_HEIGHT, az(10.70));
  firstFloorGroup.add(saucerChand.group);
  roomRigs.rebecca_bed.chandelierMat = saucerChand.emissiveMat;

  const pantherMat = trackMat(
    new THREE.MeshStandardMaterial({ map: tex.pantherArt, roughness: 0.4 })
  );
  const pantherFrame = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.45, 0.04), pantherMat);
  pantherFrame.position.set(ax(5.45), FLOOR_HEIGHT + 1.65, az(12.79));
  pantherFrame.rotation.y = Math.PI;
  firstFloorGroup.add(pantherFrame);

  // Wall-mounted TV on bedroom-facing (west) face of the freestanding partition at X=7.325
  const rebeccaTv = createSmartTvUnit(mats, tvAnimator.texture, 1.45, 0.84, false);
  rebeccaTv.group.position.set(ax(7.27), FLOOR_HEIGHT + 0.22, az(10.70));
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

  // Wardrobe on the north wall bay east of the entry door (clear of door swing and nightstands)
  const rebWardrobe = new THREE.Mesh(new THREE.BoxGeometry(1.05, 2.45, 0.52), mats.boucleCream);
  rebWardrobe.position.set(ax(9.6), FLOOR_HEIGHT + 1.225, az(9.04));
  firstFloorGroup.add(rebWardrobe);

  // Bath strip vanity against east wall + glass shower screen at south end
  const rebVanity = createDoubleVanity(mats, 1.5, mats.patagoniaAmber);
  rebVanity.position.set(ax(12.1), FLOOR_HEIGHT, az(10.5));
  rebVanity.rotation.y = -Math.PI / 2;
  firstFloorGroup.add(rebVanity);
  const rebShowerGlass = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.35, 0.05), mats.glass);
  rebShowerGlass.position.set(ax(11.6), FLOOR_HEIGHT + 1.175, az(11.55));
  firstFloorGroup.add(rebShowerGlass);
  const rebPendant = createTeardropClusterPendant(mats, 3, 0.9);
  rebPendant.group.position.set(ax(8.6), FLOOR_HEIGHT + WALL_HEIGHT, az(10.65));
  firstFloorGroup.add(rebPendant.group);

  // Curtains aligned with south glazing + French doors (clear of stepped return wall at X=9.65)
  const rebCurtain = createMotorizedCurtains(mats, 2.3, 3.2);
  rebCurtain.group.position.set(ax(8.47), FLOOR_HEIGHT, az(12.75));
  firstFloorGroup.add(rebCurtain.group);
  registerInteractable(rebCurtain.hitbox, {
    id: 'curtain-rebecca_bed',
    type: 'curtain',
    roomId: 'rebecca_bed',
    label: "Rebecca's Curtains",
    sublabel: 'Click to toggle curtains',
  });
  roomRigs.rebecca_bed.curtains.push(rebCurtain);

  addWallKnxCluster(firstFloorGroup, 'rebecca_bed', 'REBECCA RM', ax(8.15), FLOOR_HEIGHT + 1.38, az(8.78), 0, true);
  const hvacReb = createHvacDiffuser(mats, 1.4);
  hvacReb.group.position.set(ax(8.8), FLOOR_HEIGHT + 3.05, az(10.8));
  firstFloorGroup.add(hvacReb.group);
  roomRigs.rebecca_bed.hvacs.push(hvacReb);
  const rebeccaAlexa = createAlexaSpeaker(mats);
  rebeccaAlexa.group.position.set(ax(5.29), FLOOR_HEIGHT + 0.46, az(9.25));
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
  const roofMain = new THREE.Mesh(new THREE.BoxGeometry(16.2, 0.28, 11.75), mats.travertine);
  roofMain.position.set(0.0, roofY, -1.15);
  roofMain.castShadow = true;
  roofMain.receiveShadow = true;
  roofGroup.add(roofMain);

  const roofNorthWing = new THREE.Mesh(new THREE.BoxGeometry(8.24, 0.28, 1.85), mats.travertine);
  roofNorthWing.position.set(0.04, roofY, -7.78);
  roofNorthWing.castShadow = true;
  roofNorthWing.receiveShadow = true;
  roofGroup.add(roofNorthWing);

  const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(16.4, 0.12, 11.95), mats.darkMetal);
  roofTrim.position.set(0.0, roofY + 0.12, -1.15);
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

  const r12 = 12 * rise;
  const r17 = 17 * rise;
  const r23 = FLOOR_HEIGHT;
  function getFloorElevation(x: number, z: number, currentY: number): number {
    if (
      x >= elevX - 0.72 &&
      x <= elevX + 0.72 &&
      z >= elevZ - 0.72 &&
      z <= elevZ + 0.72
    ) {
      return elevator.currentY;
    }

    // Run 1: west -> east along south lane (plan X 9.28..11.45, Z 7.66..8.58)
    if (x >= 1.08 && x <= 3.25 && z >= -0.82 && z <= 0.16 && currentY <= 2.4) {
      const t = THREE.MathUtils.clamp((x - 1.08) / (3.25 - 1.08), 0, 1);
      return t * r12;
    }
    // Landing 1 (SE corner)
    if (x >= 3.2 && x <= 4.03 && z >= -0.98 && z <= -0.02 && currentY >= r12 - 0.7 && currentY <= r12 + 1.2) {
      return r12;
    }
    // Run 2: south -> north along east lane (plan X 11.42..12.19, Z 7.5..6.0)
    if (x >= 3.2 && x <= 4.03 && z >= -2.48 && z <= -0.95 && currentY >= r12 - 0.7 && currentY <= r17 + 1.2) {
      const t = THREE.MathUtils.clamp((-0.95 - z) / (2.45 - 0.95), 0, 1);
      return r12 + t * (r17 - r12);
    }
    // Landing 2 (NE corner)
    if (x >= 3.2 && x <= 4.03 && z >= -3.28 && z <= -2.42 && currentY >= r17 - 0.7) {
      return r17;
    }
    // Run 3: east -> west along north lane (plan X 11.42..9.94, Z 5.95..5.2)
    if (x >= 1.74 && x <= 3.22 && z >= -3.3 && z <= -2.45 && currentY >= r17 - 0.7) {
      const t = THREE.MathUtils.clamp((3.22 - x) / (3.22 - 1.74), 0, 1);
      return r17 + t * (r23 - r17);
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
    poolWaterMat,
    poolSteamSprites,
    poolSteamTex,
    leakSensorLed,
    sunLight,
    tvAnimator,
    getFloorElevation,
    dispose: () => {
      tvAnimator.dispose();
      poolSteamTex.dispose();
      localMaterials.forEach((m) => m.dispose());
      Object.values(roomRigs).forEach((rig) => {
        rig.hvacDials.forEach((d) => d.dialTex.dispose());
      });
    },
  };
}
