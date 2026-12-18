import * as THREE from 'three';
import {
  HvacDialTexture,
  ProceduralTexturePack,
  createAccessKeypadTexture,
  createFaceIdTexture,
  createKnxPanelTexture,
} from './textures';

export interface MaterialPalette {
  marble: THREE.MeshStandardMaterial;
  travertine: THREE.MeshStandardMaterial;
  oak: THREE.MeshStandardMaterial;
  chevronOak: THREE.MeshStandardMaterial;
  smokedOak: THREE.MeshStandardMaterial;
  walnut: THREE.MeshStandardMaterial;
  walnutSlats: THREE.MeshStandardMaterial;
  neroMarquina: THREE.MeshStandardMaterial;
  rossoLevanto: THREE.MeshStandardMaterial;
  calacattaViola: THREE.MeshStandardMaterial;
  patagoniaAmber: THREE.MeshStandardMaterial;
  checkerRosso: THREE.MeshStandardMaterial;
  diamondBw: THREE.MeshStandardMaterial;
  hammeredMetal: THREE.MeshStandardMaterial;
  boucleCream: THREE.MeshStandardMaterial;
  boucleWarmGray: THREE.MeshStandardMaterial;
  velvetTaupe: THREE.MeshStandardMaterial;
  velvetEmerald: THREE.MeshStandardMaterial;
  cognacVelvet: THREE.MeshStandardMaterial;
  burgundyVelvet: THREE.MeshStandardMaterial;
  leopardFabric: THREE.MeshStandardMaterial;
  shagRug: THREE.MeshStandardMaterial;
  brass: THREE.MeshPhysicalMaterial;
  darkMetal: THREE.MeshStandardMaterial;
  chrome: THREE.MeshPhysicalMaterial;
  mirrorGlass: THREE.MeshPhysicalMaterial;
  plaster: THREE.MeshStandardMaterial;
  glass: THREE.MeshPhysicalMaterial;
  ceramicWhite: THREE.MeshStandardMaterial;
  terracotta: THREE.MeshStandardMaterial;
  foliage: THREE.MeshStandardMaterial;
  water: THREE.MeshPhysicalMaterial;
  fireMat: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function createMaterialPalette(
  tex: ProceduralTexturePack,
  _isSoftwareGl: boolean
): MaterialPalette {
  const marble = new THREE.MeshStandardMaterial({
    map: tex.marbleFloor,
    roughnessMap: tex.marbleRoughness,
    roughness: 0.16,
    metalness: 0.04,
    envMapIntensity: 0.9,
  });

  const travertine = new THREE.MeshStandardMaterial({
    map: tex.travertine,
    roughness: 0.56,
    metalness: 0.02,
  });

  const oak = new THREE.MeshStandardMaterial({
    map: tex.oakParquet,
    bumpMap: tex.oakBump,
    bumpScale: 0.015,
    roughness: 0.45,
    metalness: 0.03,
  });

  const chevronOak = new THREE.MeshStandardMaterial({
    map: tex.chevronOak,
    bumpMap: tex.oakBump,
    bumpScale: 0.012,
    roughness: 0.42,
    metalness: 0.03,
  });

  const smokedOak = new THREE.MeshStandardMaterial({
    map: tex.smokedOakPlanks,
    roughness: 0.48,
    metalness: 0.04,
  });

  const walnut = new THREE.MeshStandardMaterial({
    color: 0x4a3121,
    roughness: 0.48,
    metalness: 0.04,
  });

  const walnutSlats = new THREE.MeshStandardMaterial({
    map: tex.walnutSlats,
    roughness: 0.52,
    metalness: 0.05,
  });

  const neroMarquina = new THREE.MeshStandardMaterial({
    map: tex.neroMarquina,
    roughness: 0.14,
    metalness: 0.08,
    envMapIntensity: 1.1,
  });

  const rossoLevanto = new THREE.MeshStandardMaterial({
    map: tex.rossoLevanto,
    roughness: 0.16,
    metalness: 0.06,
    envMapIntensity: 1.0,
  });

  const calacattaViola = new THREE.MeshStandardMaterial({
    map: tex.calacattaViola,
    roughness: 0.16,
    metalness: 0.05,
    envMapIntensity: 1.0,
  });

  const patagoniaAmber = new THREE.MeshStandardMaterial({
    map: tex.patagoniaAmber,
    roughness: 0.2,
    metalness: 0.06,
    emissive: new THREE.Color(0x523117),
    emissiveIntensity: 0.15,
  });

  const checkerRosso = new THREE.MeshStandardMaterial({
    map: tex.checkerRossoFloor,
    roughness: 0.18,
    metalness: 0.05,
  });

  const diamondBw = new THREE.MeshStandardMaterial({
    map: tex.diamondBwFloor,
    roughness: 0.18,
    metalness: 0.05,
  });

  const hammeredMetal = new THREE.MeshStandardMaterial({
    map: tex.hammeredDarkMetal,
    roughness: 0.34,
    metalness: 0.82,
    envMapIntensity: 1.2,
  });

  const boucleCream = new THREE.MeshStandardMaterial({
    map: tex.fabricBoucle,
    color: 0xf2ece2,
    roughness: 0.88,
    metalness: 0.0,
  });

  const boucleWarmGray = new THREE.MeshStandardMaterial({
    map: tex.fabricBoucle,
    color: 0xa69d91,
    roughness: 0.86,
    metalness: 0.0,
  });

  const velvetTaupe = new THREE.MeshStandardMaterial({
    color: 0x7a6b5d,
    roughness: 0.82,
    metalness: 0.02,
  });

  const velvetEmerald = new THREE.MeshStandardMaterial({
    color: 0x2b4b42,
    roughness: 0.82,
    metalness: 0.02,
  });

  const cognacVelvet = new THREE.MeshStandardMaterial({
    color: 0x9c4b2b,
    roughness: 0.78,
    metalness: 0.02,
  });

  const burgundyVelvet = new THREE.MeshStandardMaterial({
    color: 0x5c1a24,
    roughness: 0.78,
    metalness: 0.03,
  });

  const leopardFabric = new THREE.MeshStandardMaterial({
    map: tex.leopardPrint,
    roughness: 0.84,
    metalness: 0.0,
  });

  const shagRug = new THREE.MeshStandardMaterial({
    map: tex.shagRug,
    roughness: 0.96,
    metalness: 0.0,
  });

  const brass = new THREE.MeshPhysicalMaterial({
    color: 0xc9a463,
    metalness: 0.92,
    roughness: 0.22,
    anisotropy: 0.7,
    clearcoat: 0.4,
  });

  const darkMetal = new THREE.MeshStandardMaterial({
    color: 0x1e2127,
    metalness: 0.85,
    roughness: 0.32,
  });

  const chrome = new THREE.MeshPhysicalMaterial({
    color: 0xdbe2e8,
    metalness: 0.95,
    roughness: 0.12,
  });

  const mirrorGlass = new THREE.MeshPhysicalMaterial({
    color: 0xcfd6dc,
    metalness: 0.98,
    roughness: 0.04,
    envMapIntensity: 1.5,
  });

  const plaster = new THREE.MeshStandardMaterial({
    map: tex.plasterWall,
    color: 0xf0ebe2,
    roughness: 0.86,
    metalness: 0.0,
  });

  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xdcf0f7,
    metalness: 0.1,
    roughness: 0.05,
    transparent: true,
    opacity: 0.28,
    envMapIntensity: 1.5,
    depthWrite: false,
  });

  const ceramicWhite = new THREE.MeshStandardMaterial({
    color: 0xf7f5f2,
    roughness: 0.18,
    metalness: 0.05,
  });

  const terracotta = new THREE.MeshStandardMaterial({
    color: 0x9e5a42,
    roughness: 0.74,
    metalness: 0.0,
  });

  const foliage = new THREE.MeshStandardMaterial({
    color: 0x3f6438,
    roughness: 0.68,
    metalness: 0.0,
  });

  const water = new THREE.MeshPhysicalMaterial({
    color: 0x1888aa,
    roughness: 0.07,
    metalness: 0.18,
    transparent: true,
    opacity: 0.86,
    envMapIntensity: 1.4,
  });

  const fireMat = new THREE.MeshStandardMaterial({
    map: tex.linearFire,
    emissiveMap: tex.linearFire,
    emissive: new THREE.Color(0xff9d3b),
    emissiveIntensity: 2.0,
    roughness: 0.4,
  });

  return {
    marble,
    travertine,
    oak,
    chevronOak,
    smokedOak,
    walnut,
    walnutSlats,
    neroMarquina,
    rossoLevanto,
    calacattaViola,
    patagoniaAmber,
    checkerRosso,
    diamondBw,
    hammeredMetal,
    boucleCream,
    boucleWarmGray,
    velvetTaupe,
    velvetEmerald,
    cognacVelvet,
    burgundyVelvet,
    leopardFabric,
    shagRug,
    brass,
    darkMetal,
    chrome,
    mirrorGlass,
    plaster,
    glass,
    ceramicWhite,
    terracotta,
    foliage,
    water,
    fireMat,
    dispose: () => {
      [
        marble,
        travertine,
        oak,
        chevronOak,
        smokedOak,
        walnut,
        walnutSlats,
        neroMarquina,
        rossoLevanto,
        calacattaViola,
        patagoniaAmber,
        checkerRosso,
        diamondBw,
        hammeredMetal,
        boucleCream,
        boucleWarmGray,
        velvetTaupe,
        velvetEmerald,
        cognacVelvet,
        burgundyVelvet,
        leopardFabric,
        shagRug,
        brass,
        darkMetal,
        chrome,
        mirrorGlass,
        plaster,
        glass,
        ceramicWhite,
        terracotta,
        foliage,
        water,
        fireMat,
      ].forEach((m) => m.dispose());
    },
  };
}

export function createLShapedSofa(
  mats: MaterialPalette,
  fabricMat: THREE.Material,
  width = 3.2,
  chaiseLen = 2.0,
  withLeopardPillows = false
): THREE.Group {
  const g = new THREE.Group();
  const legH = 0.12;

  const legGeo = new THREE.CylinderGeometry(0.025, 0.018, legH, 8);
  [
    [-width / 2 + 0.15, -0.4],
    [width / 2 - 0.15, -0.4],
    [-width / 2 + 0.15, 0.45],
    [width / 2 - 0.15, chaiseLen - 0.55],
    [width / 2 - 0.95, chaiseLen - 0.55],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, mats.brass);
    leg.position.set(lx, legH / 2, lz);
    g.add(leg);
  });

  const baseMain = new THREE.Mesh(new THREE.BoxGeometry(width, 0.1, 0.95), mats.walnut);
  baseMain.position.set(0, legH + 0.05, 0);
  baseMain.castShadow = true;
  baseMain.receiveShadow = true;
  g.add(baseMain);

  const baseChaise = new THREE.Mesh(
    new THREE.BoxGeometry(1.05, 0.1, chaiseLen - 0.95),
    mats.walnut
  );
  baseChaise.position.set(width / 2 - 0.525, legH + 0.05, chaiseLen / 2);
  baseChaise.castShadow = true;
  g.add(baseChaise);

  const seatMain = new THREE.Mesh(new THREE.BoxGeometry(width - 0.08, 0.22, 0.88), fabricMat);
  seatMain.position.set(0, legH + 0.21, 0.02);
  seatMain.castShadow = true;
  seatMain.receiveShadow = true;
  g.add(seatMain);

  const seatChaise = new THREE.Mesh(
    new THREE.BoxGeometry(0.98, 0.22, chaiseLen - 0.9),
    fabricMat
  );
  seatChaise.position.set(width / 2 - 0.52, legH + 0.21, chaiseLen / 2 + 0.02);
  seatChaise.castShadow = true;
  g.add(seatChaise);

  const back = new THREE.Mesh(new THREE.BoxGeometry(width, 0.48, 0.22), fabricMat);
  back.position.set(0, legH + 0.46, -0.37);
  back.castShadow = true;
  g.add(back);

  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.36, 0.95), fabricMat);
  armL.position.set(-width / 2 + 0.11, legH + 0.36, 0);
  armL.castShadow = true;
  g.add(armL);

  const pillowGeo = new THREE.BoxGeometry(0.38, 0.34, 0.14);
  for (let i = 0; i < 4; i++) {
    const pMat = withLeopardPillows
      ? i % 2 === 0
        ? mats.leopardFabric
        : mats.boucleCream
      : i % 2 === 0
      ? mats.velvetTaupe
      : mats.velvetEmerald;
    const pillow = new THREE.Mesh(pillowGeo, pMat);
    pillow.position.set(-width / 2 + 0.55 + i * 0.72, legH + 0.46, -0.18);
    pillow.rotation.x = -0.22;
    pillow.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.08;
    g.add(pillow);
  }

  return g;
}

export function createCurvedSofa(
  mats: MaterialPalette,
  radius = 1.9,
  fabricMat: THREE.Material = mats.boucleCream
): THREE.Group {
  const g = new THREE.Group();
  const segments = 7;
  const startAngle = -Math.PI * 0.38;
  const step = (Math.PI * 0.76) / (segments - 1);

  for (let i = 0; i < segments; i++) {
    const ang = startAngle + i * step;
    const cx = Math.sin(ang) * radius;
    const cz = Math.cos(ang) * radius - radius * 0.6;

    const seg = new THREE.Group();
    seg.position.set(cx, 0, cz);
    seg.rotation.y = ang;

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.12, 0.85), mats.walnut);
    plinth.position.y = 0.06;
    seg.add(plinth);

    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.24, 0.82), fabricMat);
    seat.position.y = 0.24;
    seat.castShadow = true;
    seat.receiveShadow = true;
    seg.add(seat);

    const back = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.46, 0.2), fabricMat);
    back.position.set(0, 0.48, 0.32);
    back.castShadow = true;
    seg.add(back);

    if (i % 2 === 1) {
      const cushion = new THREE.Mesh(
        new THREE.BoxGeometry(0.35, 0.3, 0.12),
        mats.velvetTaupe
      );
      cushion.position.set(0, 0.46, 0.16);
      cushion.rotation.x = 0.2;
      seg.add(cushion);
    }
    g.add(seg);
  }
  return g;
}

export function createCoffeeTable(
  mats: MaterialPalette,
  round = false,
  topMat: THREE.Material = mats.marble
): THREE.Group {
  const g = new THREE.Group();
  if (round) {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, 0.34, 24), mats.chrome);
    base.position.y = 0.17;
    base.castShadow = true;
    g.add(base);

    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.05, 32), topMat);
    top.position.y = 0.365;
    top.castShadow = true;
    top.receiveShadow = true;
    g.add(top);
  } else {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.04, 0.72), mats.chrome);
    frame.position.y = 0.33;
    g.add(frame);

    const legGeo = new THREE.BoxGeometry(0.04, 0.33, 0.04);
    [
      [-0.6, -0.32],
      [0.6, -0.32],
      [-0.6, 0.32],
      [0.6, 0.32],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, mats.chrome);
      leg.position.set(lx, 0.165, lz);
      g.add(leg);
    });

    const top = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.05, 0.78), topMat);
    top.position.y = 0.375;
    top.castShadow = true;
    top.receiveShadow = true;
    g.add(top);
  }

  const book = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.04, 0.2), mats.darkMetal);
  book.position.set(-0.18, 0.42, 0.05);
  book.rotation.y = 0.2;
  g.add(book);

  const vase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.08, 0.18, 16),
    mats.terracotta
  );
  vase.position.set(0.16, 0.49, -0.04);
  g.add(vase);

  return g;
}

export function createDiningSet(mats: MaterialPalette): THREE.Group {
  const g = new THREE.Group();
  // Twin brushed stainless/chrome architectural pedestal bases (HSD p.11-14)
  const ped1 = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.72, 24), mats.chrome);
  ped1.position.set(-0.85, 0.36, 0);
  ped1.castShadow = true;
  g.add(ped1);

  const ped2 = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.72, 24), mats.chrome);
  ped2.position.set(0.85, 0.36, 0);
  ped2.castShadow = true;
  g.add(ped2);

  const rim = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.04, 1.14), mats.brass);
  rim.position.y = 0.73;
  g.add(rim);

  const top = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.05, 1.1), mats.marble);
  top.position.y = 0.765;
  top.castShadow = true;
  top.receiveShadow = true;
  g.add(top);

  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.14, 0.11, 20), mats.darkMetal);
  bowl.position.y = 0.84;
  g.add(bowl);

  // 6 signature walnut-backed + cream boucle armchairs with bronze filigree side struts
  const chairCoords: Array<[number, number, number]> = [
    [-0.85, -0.78, 0],
    [0, -0.78, 0],
    [0.85, -0.78, 0],
    [-0.85, 0.78, Math.PI],
    [0, 0.78, Math.PI],
    [0.85, 0.78, Math.PI],
  ];

  chairCoords.forEach(([cx, cz, ry]) => {
    const ch = new THREE.Group();
    ch.position.set(cx, 0, cz);
    ch.rotation.y = ry;

    const legGeo = new THREE.CylinderGeometry(0.018, 0.014, 0.44, 8);
    [
      [-0.2, -0.18],
      [0.2, -0.18],
      [-0.2, 0.18],
      [0.2, 0.18],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, mats.walnut);
      leg.position.set(lx, 0.22, lz);
      ch.add(leg);
    });

    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.08, 0.46), mats.boucleCream);
    seat.position.y = 0.46;
    seat.castShadow = true;
    ch.add(seat);

    // Curved walnut backrest shell + inner cream pad + bronze armrest filigree
    const backShell = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.26, 0.36, 16, 1, true, Math.PI * 0.65, Math.PI * 0.7),
      mats.walnut
    );
    backShell.position.set(0, 0.68, 0.02);
    ch.add(backShell);

    const backPad = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.32, 0.06), mats.boucleCream);
    backPad.position.set(0, 0.67, -0.19);
    backPad.castShadow = true;
    ch.add(backPad);

    [-0.24, 0.24].forEach((ax) => {
      const armStrut = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.22, 0.36), mats.brass);
      armStrut.position.set(ax, 0.59, -0.02);
      ch.add(armStrut);
    });

    g.add(ch);
  });

  return g;
}

export function createKitchenIsland(mats: MaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.88, 2.75), mats.walnutSlats);
  body.position.set(0, 0.44, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const counter = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.06, 2.85), mats.marble);
  counter.position.set(0, 0.91, 0);
  counter.castShadow = true;
  counter.receiveShadow = true;
  g.add(counter);

  const cooktop = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.015, 0.78), mats.darkMetal);
  cooktop.position.set(0.05, 0.945, -0.55);
  g.add(cooktop);

  const sink = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.02, 0.56), mats.chrome);
  sink.position.set(0.05, 0.938, 0.58);
  g.add(sink);

  const faucetPost = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.28, 12), mats.brass);
  faucetPost.position.set(0.32, 1.07, 0.58);
  g.add(faucetPost);

  const faucetSpout = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.025, 0.025), mats.brass);
  faucetSpout.position.set(0.24, 1.2, 0.58);
  g.add(faucetSpout);

  [-0.85, 0, 0.85].forEach((sz) => {
    const stool = new THREE.Group();
    stool.position.set(-0.78, 0, sz);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.62, 10), mats.darkMetal);
    stem.position.y = 0.31;
    stool.add(stem);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.02, 16), mats.darkMetal);
    base.position.y = 0.01;
    stool.add(base);
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.19, 0.08, 20), mats.velvetTaupe);
    pad.position.y = 0.64;
    pad.castShadow = true;
    stool.add(pad);
    g.add(stool);
  });

  return g;
}

export function createLuxuryBed(
  mats: MaterialPalette,
  accentMat: THREE.Material,
  circular = false,
  headboardWidth = 2.55
): THREE.Group {
  const g = new THREE.Group();

  if (circular) {
    // Signature Rossella circular feature bed with leopard-trimmed headboard & platform
    const platform = new THREE.Mesh(
      new THREE.CylinderGeometry(1.34, 1.38, 0.2, 36),
      mats.leopardFabric
    );
    platform.position.y = 0.1;
    platform.castShadow = true;
    g.add(platform);

    const mattress = new THREE.Mesh(
      new THREE.CylinderGeometry(1.22, 1.22, 0.26, 36),
      mats.boucleCream
    );
    mattress.position.y = 0.33;
    mattress.castShadow = true;
    mattress.receiveShadow = true;
    g.add(mattress);

    const throwBlanket = new THREE.Mesh(
      new THREE.CylinderGeometry(1.24, 1.24, 0.06, 36, 1, false, 0, Math.PI * 1.05),
      accentMat
    );
    throwBlanket.position.y = 0.45;
    throwBlanket.rotation.y = Math.PI * 0.48;
    g.add(throwBlanket);

    const headboard = new THREE.Mesh(
      new THREE.BoxGeometry(headboardWidth, 1.35, 0.16),
      accentMat
    );
    headboard.position.set(0, 0.68, -1.25);
    headboard.castShadow = true;
    g.add(headboard);

    [-0.38, 0.38].forEach((px) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.38), mats.ceramicWhite);
      p.position.set(px, 0.51, -0.82);
      p.rotation.x = 0.25;
      g.add(p);
    });
    return g;
  }

  const frame = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.22, 2.2), mats.walnut);
  frame.position.set(0, 0.11, 0);
  frame.castShadow = true;
  frame.receiveShadow = true;
  g.add(frame);

  const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.26, 2.02), mats.ceramicWhite);
  mattress.position.set(0, 0.35, 0.02);
  mattress.castShadow = true;
  mattress.receiveShadow = true;
  g.add(mattress);

  const duvet = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.1, 1.35), accentMat);
  duvet.position.set(0, 0.46, 0.36);
  duvet.castShadow = true;
  g.add(duvet);

  const headboard = new THREE.Mesh(new THREE.BoxGeometry(2.45, 1.28, 0.14), mats.boucleWarmGray);
  headboard.position.set(0, 0.64, -1.06);
  headboard.castShadow = true;
  g.add(headboard);

  [-1.32, 1.32].forEach((nx) => {
    const stand = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.46, 0.44), mats.walnut);
    stand.position.set(nx, 0.23, -0.85);
    stand.castShadow = true;
    g.add(stand);

    const lampBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.08, 0.24, 12),
      mats.brass
    );
    lampBase.position.set(nx, 0.58, -0.85);
    g.add(lampBase);

    const lampShade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.14, 0.18, 14),
      mats.boucleCream
    );
    lampShade.position.set(nx, 0.74, -0.85);
    g.add(lampShade);
  });

  [-0.45, 0.45].forEach((px) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.14, 0.4), mats.ceramicWhite);
    p.position.set(px, 0.54, -0.68);
    p.rotation.x = 0.28;
    g.add(p);
  });

  return g;
}

export function createBathtubAndVanity(mats: MaterialPalette): THREE.Group {
  const g = new THREE.Group();

  const tubGroup = new THREE.Group();
  tubGroup.scale.set(1.0, 1.0, 1.75);
  const outer = new THREE.Mesh(
    new THREE.CylinderGeometry(0.54, 0.44, 0.58, 28),
    mats.ceramicWhite
  );
  outer.position.y = 0.29;
  outer.castShadow = true;
  tubGroup.add(outer);
  const waterPool = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.46, 0.02, 24),
    mats.water
  );
  waterPool.position.y = 0.54;
  tubGroup.add(waterPool);
  g.add(tubGroup);

  const filler = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.88, 10), mats.brass);
  filler.position.set(0.62, 0.44, 0);
  g.add(filler);
  const spout = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.03, 0.03), mats.brass);
  spout.position.set(0.52, 0.86, 0);
  g.add(spout);

  return g;
}

export function createDoubleVanity(
  mats: MaterialPalette,
  width = 1.8,
  stoneMat: THREE.Material = mats.marble
): THREE.Group {
  const g = new THREE.Group();
  const cab = new THREE.Mesh(new THREE.BoxGeometry(width, 0.52, 0.54), mats.walnut);
  cab.position.y = 0.56;
  cab.castShadow = true;
  g.add(cab);

  const counter = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, 0.06, 0.58), stoneMat);
  counter.position.y = 0.84;
  g.add(counter);

  const sinkOffsets = width > 1.3 ? [-0.45, 0.45] : [0];
  sinkOffsets.forEach((sx) => {
    const basin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.16, 0.11, 20),
      mats.ceramicWhite
    );
    basin.position.set(sx, 0.91, 0);
    g.add(basin);

    const mirror = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.36, 0.03, 24),
      mats.mirrorGlass
    );
    mirror.rotation.x = Math.PI / 2;
    mirror.position.set(sx, 1.48, -0.25);
    g.add(mirror);
  });

  return g;
}

// ================= BESPOKE HSD 3D ARCHITECTURAL HERO MODELS =================

/**
 * Signature fluted wavy brushed-chrome column (Living 01 / Living 02 & West TV feature wall)
 */
export function createFlutedChromeColumn(
  mats: MaterialPalette,
  height = 3.55
): THREE.Group {
  const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, height, 20), mats.chrome);
  core.position.y = height / 2;
  core.castShadow = true;
  g.add(core);

  const ribGeo = new THREE.CylinderGeometry(0.038, 0.038, height, 10);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const rib = new THREE.Mesh(ribGeo, mats.chrome);
    rib.position.set(Math.cos(a) * 0.225, height / 2, Math.sin(a) * 0.225);
    g.add(rib);
  }
  const collarTop = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.06, 20), mats.darkMetal);
  collarTop.position.y = height - 0.03;
  const collarBot = collarTop.clone();
  collarBot.position.y = 0.03;
  g.add(collarTop, collarBot);
  return g;
}

/**
 * Living 02 Flowing Sculptural Frosted-Glass Ribbon Wave Chandelier (HSD p.8, 15-16)
 */
export function createRibbonWaveChandelier(mats: MaterialPalette): {
  group: THREE.Group;
  emissiveMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();
  const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 24), mats.chrome);
  canopy.position.y = -0.025;
  group.add(canopy);

  const emissiveMat = new THREE.MeshStandardMaterial({
    color: 0xfef7ec,
    emissive: 0xffe0ac,
    emissiveIntensity: 2.2,
    roughness: 0.25,
  });

  // Two undulating sculptural glowing tubes forming a horizontal wave
  const ptsA: THREE.Vector3[] = [];
  const ptsB: THREE.Vector3[] = [];
  for (let i = 0; i <= 16; i++) {
    const t = (i / 16) * 2 - 1; // -1..1
    const x = t * 1.15;
    const y = -0.45 + Math.sin(t * Math.PI * 1.6) * 0.14;
    const z = Math.cos(t * Math.PI * 1.2) * 0.26;
    ptsA.push(new THREE.Vector3(x, y, z));
    ptsB.push(new THREE.Vector3(x * 0.9, y - 0.12, -z * 0.85));
  }
  const curveA = new THREE.CatmullRomCurve3(ptsA);
  const curveB = new THREE.CatmullRomCurve3(ptsB);
  group.add(new THREE.Mesh(new THREE.TubeGeometry(curveA, 28, 0.042, 8, false), emissiveMat));
  group.add(new THREE.Mesh(new THREE.TubeGeometry(curveB, 28, 0.036, 8, false), emissiveMat));

  [-0.8, 0, 0.8].forEach((wx) => {
    const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.5, 6), mats.chrome);
    wire.position.set(wx, -0.25, 0);
    group.add(wire);
  });

  return { group, emissiveMat };
}

/**
 * Formal Dining Black Wireframe 3D Grid Cube Chandelier (HSD p.9, 11-14)
 */
export function createWireframeCubeChandelier(mats: MaterialPalette): {
  group: THREE.Group;
  emissiveMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.04, 0.5), mats.darkMetal);
  canopy.position.y = -0.02;
  group.add(canopy);

  const emissiveMat = new THREE.MeshStandardMaterial({
    color: 0xfff5de,
    emissive: 0xffd07a,
    emissiveIntensity: 2.5,
    roughness: 0.15,
  });

  const frameY = -0.68;
  const strutGeoX = new THREE.BoxGeometry(1.85, 0.022, 0.022);
  const strutGeoZ = new THREE.BoxGeometry(0.022, 0.022, 0.65);
  const strutGeoY = new THREE.BoxGeometry(0.022, 0.45, 0.022);

  [-0.32, 0.32].forEach((zz) => {
    [frameY - 0.22, frameY + 0.22].forEach((yy) => {
      const bar = new THREE.Mesh(strutGeoX, mats.darkMetal);
      bar.position.set(0, yy, zz);
      group.add(bar);
    });
  });

  [-0.9, -0.3, 0.3, 0.9].forEach((xx) => {
    [frameY - 0.22, frameY + 0.22].forEach((yy) => {
      const cross = new THREE.Mesh(strutGeoZ, mats.darkMetal);
      cross.position.set(xx, yy, 0);
      group.add(cross);
    });
    [-0.32, 0.32].forEach((zz) => {
      const vert = new THREE.Mesh(strutGeoY, mats.darkMetal);
      vert.position.set(xx, frameY, zz);
      group.add(vert);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 10), emissiveMat);
      bulb.position.set(xx, frameY - 0.22, zz);
      group.add(bulb);
    });
  });

  [-0.7, 0.7].forEach((sx) => {
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.48, 6), mats.darkMetal);
    cable.position.set(sx, -0.24, 0);
    group.add(cable);
  });

  return { group, emissiveMat };
}

/**
 * Chrome / Crystal Teardrop Cluster Pendant (Stairwell Hero + Guest Bath + Rebecca Bath)
 */
export function createTeardropClusterPendant(
  mats: MaterialPalette,
  count = 5,
  scale = 1.0
): {
  group: THREE.Group;
  emissiveMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();
  const canopy = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24 * scale, 0.24 * scale, 0.04, 20),
    mats.chrome
  );
  canopy.position.y = -0.02;
  group.add(canopy);

  const emissiveMat = new THREE.MeshStandardMaterial({
    color: 0xfff8ea,
    emissive: 0xffd796,
    emissiveIntensity: 2.3,
    roughness: 0.12,
  });

  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2;
    const rad = count === 1 ? 0 : 0.18 * scale;
    const dropLen = (0.55 + (i % 3) * 0.28) * scale;
    const px = Math.cos(ang) * rad;
    const pz = Math.sin(ang) * rad;

    const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, dropLen, 6), mats.chrome);
    wire.position.set(px, -dropLen / 2, pz);
    group.add(wire);

    const dropTop = new THREE.Mesh(
      new THREE.ConeGeometry(0.11 * scale, 0.22 * scale, 14),
      mats.chrome
    );
    dropTop.position.set(px, -dropLen - 0.08 * scale, pz);
    group.add(dropTop);

    const dropBulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.11 * scale, 14, 12),
      emissiveMat
    );
    dropBulb.scale.y = 1.25;
    dropBulb.position.set(px, -dropLen - 0.2 * scale, pz);
    group.add(dropBulb);
  }

  return { group, emissiveMat };
}

/**
 * Hero Double-Height Stairwell Mirror-Bronze / Chrome Teardrop Sculpture Pendant (HSD Reception Render)
 */
export function createHeroTeardropPendant(
  mats: MaterialPalette,
  dropLength = 4.6
): THREE.Group {
  const group = new THREE.Group();
  const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 20), mats.chrome);
  canopy.position.y = -0.02;
  group.add(canopy);

  const rod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.014, dropLength, 10),
    mats.chrome
  );
  rod.position.y = -dropLength / 2;
  group.add(rod);

  // Smooth sculpted LatheGeometry teardrop profile (radius 0..0.28m, height 1.25m)
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20; // 0 = bottom rounded tip, 1 = top slender stem
    const y = t * 1.25;
    const r = Math.sin(Math.pow(t, 0.58) * Math.PI) * (1 - 0.65 * t) * 0.27;
    pts.push(new THREE.Vector2(Math.max(0.002, r), y));
  }
  const dropGeo = new THREE.LatheGeometry(pts, 28);
  const dropMesh = new THREE.Mesh(dropGeo, mats.chrome);
  dropMesh.position.y = -dropLength - 1.18;
  dropMesh.castShadow = true;
  group.add(dropMesh);

  return group;
}

/**
 * Rebecca's Bedroom Giant Layered Cream Saucer Halo Chandelier (HSD p.48)
 */
export function createSaucerHaloChandelier(mats: MaterialPalette): {
  group: THREE.Group;
  emissiveMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 8), mats.brass);
  rod.position.y = -0.21;
  group.add(rod);

  const outerDish = new THREE.Mesh(
    new THREE.CylinderGeometry(0.72, 0.48, 0.1, 32),
    mats.boucleCream
  );
  outerDish.position.y = -0.45;
  group.add(outerDish);

  const emissiveMat = new THREE.MeshStandardMaterial({
    color: 0xfff5e2,
    emissive: 0xffd592,
    emissiveIntensity: 2.3,
    roughness: 0.22,
  });

  const innerRing = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 28), emissiveMat);
  innerRing.position.y = -0.51;
  group.add(innerRing);

  const lowerCap = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.14, 0.07, 20), mats.brass);
  lowerCap.position.y = -0.54;
  group.add(lowerCap);

  return { group, emissiveMat };
}

/**
 * Triple-Globe Brass Wall Sconce (Rebecca Bedroom p.48-51)
 */
export function createGlobeSconce(mats: MaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.02, 14), mats.brass);
  plate.rotation.x = Math.PI / 2;
  g.add(plate);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.36, 8), mats.brass);
  stem.position.set(0, 0.1, 0.06);
  g.add(stem);

  const globeMat = new THREE.MeshStandardMaterial({
    color: 0xfff8eb,
    emissive: 0xffdca4,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });
  [
    [-0.07, 0.28],
    [0.07, 0.16],
    [0, -0.04],
  ].forEach(([gx, gy]) => {
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), globeMat);
    globe.position.set(gx, gy, 0.07);
    g.add(globe);
  });
  return g;
}

/**
 * Living 01 Signature Ribbed Tubular Cream Boucle Chaise Lounge (HSD p.20-21)
 */
export function createTubularChaiseLounge(mats: MaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.1, 1.48), mats.darkMetal);
  frame.position.y = 0.08;
  frame.castShadow = true;
  g.add(frame);

  const ribGeo = new THREE.CylinderGeometry(0.095, 0.095, 0.86, 14);
  ribGeo.rotateZ(Math.PI / 2);
  for (let i = 0; i < 8; i++) {
    const z = -0.62 + i * 0.18;
    const rise = i < 2 ? (2 - i) * 0.14 : 0;
    const rib = new THREE.Mesh(ribGeo, mats.boucleCream);
    rib.position.set(0, 0.22 + rise, z);
    rib.castShadow = true;
    g.add(rib);
  }

  // Tall slender black round cafe side table beside chaise
  const sideStem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.56, 10), mats.darkMetal);
  sideStem.position.set(0.62, 0.28, -0.15);
  g.add(sideStem);
  const sideTop = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 18), mats.darkMetal);
  sideTop.position.set(0.62, 0.56, -0.15);
  g.add(sideTop);

  return g;
}

/**
 * Floating Media Console with Glowing Linear Fireplace (Living 01 & Rossella Bedroom)
 */
export function createLinearFireplaceConsole(
  mats: MaterialPalette,
  width = 2.8,
  baseMat: THREE.Material = mats.travertine
): THREE.Group {
  const g = new THREE.Group();
  const underPlinth = new THREE.Mesh(new THREE.BoxGeometry(width, 0.28, 0.44), baseMat);
  underPlinth.position.set(0, 0.14, 0.22);
  underPlinth.castShadow = true;
  g.add(underPlinth);

  const hearth = new THREE.Mesh(new THREE.BoxGeometry(width * 0.56, 0.06, 0.24), mats.darkMetal);
  hearth.position.set(0, 0.31, 0.2);
  g.add(hearth);

  const flameStrip = new THREE.Mesh(new THREE.PlaneGeometry(width * 0.48, 0.16), mats.fireMat);
  flameStrip.position.set(0, 0.4, 0.22);
  g.add(flameStrip);

  return g;
}

/**
 * Foyer Cantilevered Nero Marquina Black Marble Reception Desk + Stone Vase (HSD p.5-6)
 */
export function createFoyerReceptionDesk(mats: MaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const ped = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.72, 0.9), mats.chrome);
  ped.position.set(0, 0.36, -0.2);
  ped.castShadow = true;
  g.add(ped);

  const topSlab = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.1, 1.95), mats.neroMarquina);
  topSlab.position.set(0, 0.76, 0);
  topSlab.castShadow = true;
  topSlab.receiveShadow = true;
  g.add(topSlab);

  const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.32, 16), mats.travertine);
  vase.position.set(0, 0.97, 0.62);
  g.add(vase);

  const blossom = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 1), mats.boucleCream);
  blossom.position.set(0, 1.2, 0.62);
  g.add(blossom);

  return g;
}

/**
 * Hero Staircase Plinth + Organic Liquid-Chrome Splash Sculpture & Spheres (HSD Reception Render)
 */
export function createChromeSplashSculpture(mats: MaterialPalette): THREE.Group {
  const g = new THREE.Group();

  // Wide Nero Marquina black-veined marble podium spanning under the staircase
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.16, 3.35), mats.neroMarquina);
  plinth.position.set(0, 0.1, 0);
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  g.add(plinth);

  // Warm recessed LED glow strip underneath the Nero Marquina podium edge
  const underGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffd596,
    emissive: 0xffb347,
    emissiveIntensity: 1.5,
    roughness: 0.3,
  });
  const ledFront = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.025, 0.04), underGlowMat);
  ledFront.position.set(0, 0.015, 1.66);
  const ledLeft = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.025, 3.3), underGlowMat);
  ledLeft.position.set(-1.71, 0.015, 0);
  g.add(ledFront, ledLeft);

  // Dark Smoked Oak square deck atop the black marble podium
  const woodDeck = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.06, 1.56), mats.smokedOak);
  woodDeck.position.set(0.08, 0.21, 0);
  woodDeck.receiveShadow = true;
  g.add(woodDeck);

  // Recessed circular brushed-brass basin ring + decorative orbs
  const basinRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.56, 0.03, 12, 32),
    mats.brass
  );
  basinRing.rotation.x = Math.PI / 2;
  basinRing.position.set(0.08, 0.245, 0);
  g.add(basinRing);

  const basinGlow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.54, 0.54, 0.015, 28),
    underGlowMat
  );
  basinGlow.position.set(0.08, 0.238, 0);
  g.add(basinGlow);

  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.055 + (i % 3) * 0.015, 12, 10),
      i % 2 === 0 ? mats.chrome : mats.brass
    );
    orb.position.set(0.08 + Math.cos(a) * 0.44, 0.28, Math.sin(a) * 0.44);
    g.add(orb);
  }

  // Organic molten liquid-chrome splash crown & ascending tendrils
  const splashCore = new THREE.Mesh(
    new THREE.TorusKnotGeometry(0.32, 0.07, 56, 14, 2, 3),
    mats.chrome
  );
  splashCore.position.set(0.08, 0.66, 0);
  splashCore.castShadow = true;
  g.add(splashCore);

  for (let t = 0; t < 5; t++) {
    const ang = (t / 5) * Math.PI * 2 + 0.4;
    const r0 = 0.26;
    const height = 1.15 + (t % 3) * 0.28;
    const tendrilCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.08 + Math.cos(ang) * r0, 0.34, Math.sin(ang) * r0),
      new THREE.Vector3(0.08 + Math.cos(ang + 0.3) * 0.44, 0.72, Math.sin(ang + 0.3) * 0.44),
      new THREE.Vector3(0.08 + Math.cos(ang - 0.15) * 0.32, height * 0.85, Math.sin(ang - 0.15) * 0.32),
      new THREE.Vector3(0.08 + Math.cos(ang + 0.1) * 0.2, height, Math.sin(ang + 0.1) * 0.2),
    ]);
    const tendril = new THREE.Mesh(
      new THREE.TubeGeometry(tendrilCurve, 20, 0.036, 8, false),
      mats.chrome
    );
    tendril.castShadow = true;
    g.add(tendril);

    const droplet = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), mats.chrome);
    droplet.position.set(
      0.08 + Math.cos(ang + 0.1) * 0.2,
      height + 0.09,
      Math.sin(ang + 0.1) * 0.2
    );
    g.add(droplet);
  }

  // Three large brushed-bronze & chrome spheres resting on the left black marble step (per HSD render)
  [
    [-1.18, 0.37, 0.35, 0.19, mats.brass],
    [-1.02, 0.28, 0.65, 0.1, mats.chrome],
    [-1.42, 0.26, 0.68, 0.08, mats.darkMetal],
  ].forEach(([sx, sy, sz, sr, mat]) => {
    const sph = new THREE.Mesh(
      new THREE.SphereGeometry(sr as number, 18, 14),
      mat as THREE.Material
    );
    sph.position.set(sx as number, sy as number, sz as number);
    sph.castShadow = true;
    g.add(sph);
  });

  return g;
}

/**
 * Guest Bedroom Ivory Wave-Drape Headboard + Rounded Bed + 4-Segment Foot Bench (HSD p.36-41)
 */
export function createWaveDrapeBed(mats: MaterialPalette): THREE.Group {
  const g = new THREE.Group();
  // Sculpted fluted ivory wave headboard backdrop
  const backPanel = new THREE.Mesh(new THREE.BoxGeometry(2.85, 2.35, 0.12), mats.boucleCream);
  backPanel.position.set(0, 1.175, -1.16);
  backPanel.castShadow = true;
  g.add(backPanel);

  for (let i = -5; i <= 5; i++) {
    const wave = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.32, 12), mats.plaster);
    wave.position.set(i * 0.24, 1.17, -1.09);
    g.add(wave);
  }

  // Inset smoked mirror strip inside headboard
  const mirrorInset = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.9, 0.04), mats.mirrorGlass);
  mirrorInset.position.set(0, 1.25, -1.06);
  g.add(mirrorInset);

  const frame = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.24, 2.2), mats.boucleCream);
  frame.position.set(0, 0.12, 0);
  frame.castShadow = true;
  g.add(frame);

  const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.26, 2.02), mats.ceramicWhite);
  mattress.position.set(0, 0.36, 0.02);
  g.add(mattress);

  const duvet = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.1, 1.3), mats.terracotta);
  duvet.position.set(0, 0.48, 0.36);
  g.add(duvet);

  // 4-segment cream/terracotta curved foot bench
  for (let b = 0; b < 4; b++) {
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.19, 0.38, 14),
      b % 2 === 0 ? mats.boucleCream : mats.terracotta
    );
    seg.rotation.z = Math.PI / 2;
    seg.position.set(-0.62 + b * 0.41, 0.22, 1.32);
    seg.castShadow = true;
    g.add(seg);
  }

  [-1.25, 1.25].forEach((nx) => {
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.46, 16), mats.smokedOak);
    stand.position.set(nx, 0.23, -0.85);
    g.add(stand);
  });

  return g;
}

/**
 * Rossella's Burgundy Arched Headboard Wall w/ Chrome Spheres + Circular Leopard Bed (HSD p.64-67)
 */
export function createBurgundyArchCircularBed(
  mats: MaterialPalette,
  archWidth = 3.2
): THREE.Group {
  const g = createLuxuryBed(
    mats,
    mats.burgundyVelvet,
    true,
    Math.min(2.55, archWidth - 0.12)
  );

  // Tall burgundy arch panel behind headboard studded with chrome spheres
  const archBackdrop = new THREE.Mesh(
    new THREE.BoxGeometry(archWidth, 2.6, 0.12),
    mats.burgundyVelvet
  );
  archBackdrop.position.set(0, 1.3, -1.32);
  archBackdrop.castShadow = true;
  g.add(archBackdrop);

  const sphereSpan = Math.min(1.14, archWidth / 2 - 0.26);
  const sphereStep = sphereSpan / 3;
  for (let i = -3; i <= 3; i++) {
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 10), mats.chrome);
    sphere.position.set(i * sphereStep, 2.38 - Math.abs(i) * 0.08, -1.24);
    g.add(sphere);
  }

  // Twin floating oak nightstands resting on chrome sphere clusters
  [-1.45, 1.45].forEach((nx) => {
    const standTop = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.06, 18), mats.oak);
    standTop.position.set(nx, 0.46, -0.85);
    g.add(standTop);

    const sphereBase = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), mats.chrome);
    sphereBase.position.set(nx, 0.22, -0.85);
    g.add(sphereBase);
  });

  return g;
}

/**
 * Guest Ensuite White Cylindrical Pedestal Basin + Floor Brass Faucet + Rounded Mirror (HSD p.42-45)
 */
export function createPedestalSink(mats: MaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.85, 24), mats.ceramicWhite);
  ped.position.y = 0.425;
  ped.castShadow = true;
  g.add(ped);

  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.24, 0.1, 24), mats.ceramicWhite);
  bowl.position.y = 0.88;
  g.add(bowl);

  const floorTap = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 1.05, 10), mats.brass);
  floorTap.position.set(0.32, 0.525, -0.05);
  g.add(floorTap);
  const spout = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.025, 0.025), mats.brass);
  spout.position.set(0.2, 1.04, -0.05);
  g.add(spout);

  const archMirror = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.25, 0.03), mats.mirrorGlass);
  archMirror.position.set(0, 1.65, -0.26);
  g.add(archMirror);

  return g;
}

/**
 * Guest Powder Bath Floating Travertine Trough Vanity on Fluted Chrome Pedestal (HSD p.29-34)
 */
export function createTroughVanity(mats: MaterialPalette, width = 1.65): THREE.Group {
  const g = new THREE.Group();
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.72, 20), mats.chrome);
  ped.position.set(0, 0.36, 0);
  ped.castShadow = true;
  g.add(ped);

  const trough = new THREE.Mesh(new THREE.BoxGeometry(width, 0.22, 0.52), mats.travertine);
  trough.position.set(0, 0.82, 0);
  trough.castShadow = true;
  g.add(trough);

  [-0.4, 0.4].forEach((tx) => {
    const spout = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.18), mats.brass);
    spout.position.set(tx, 1.06, -0.18);
    g.add(spout);
  });

  const mirror = new THREE.Mesh(new THREE.BoxGeometry(width * 0.9, 1.35, 0.03), mats.mirrorGlass);
  mirror.position.set(0, 1.72, -0.24);
  g.add(mirror);

  return g;
}

/**
 * Cream Retro SMEG Mini-Fridge + Illuminated Coffee Bar Niche (Rossella, Guest Bed, Rebecca)
 */
export function createSmegCoffeeCorner(mats: MaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const fridge = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.32, 0.56), mats.boucleCream);
  fridge.position.set(-0.38, 0.66, 0);
  fridge.castShadow = true;
  g.add(fridge);

  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.22, 0.05), mats.chrome);
  handle.position.set(-0.18, 0.95, 0.29);
  g.add(handle);

  const counterCab = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.86, 0.55), mats.walnutSlats);
  counterCab.position.set(0.42, 0.43, 0);
  counterCab.castShadow = true;
  g.add(counterCab);

  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.05, 0.58), mats.patagoniaAmber);
  counterTop.position.set(0.42, 0.885, 0);
  g.add(counterTop);

  const espresso = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.3, 0.28), mats.chrome);
  espresso.position.set(0.42, 1.06, 0);
  g.add(espresso);

  return g;
}

/**
 * Poolside Architectural Sun Lounger (North Pool Terrace)
 */
export function createPoolLounger(mats: MaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.12, 1.95), mats.walnut);
  frame.position.y = 0.16;
  frame.castShadow = true;
  g.add(frame);

  const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.09, 1.35), mats.boucleCream);
  cushion.position.set(0, 0.26, 0.28);
  g.add(cushion);

  const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.09, 0.58), mats.boucleCream);
  backrest.position.set(0, 0.4, -0.62);
  backrest.rotation.x = 0.48;
  g.add(backrest);

  return g;
}

export interface TvAssembly {
  group: THREE.Group;
  screenMat: THREE.MeshStandardMaterial;
  hitbox: THREE.Mesh;
}

export function createSmartTvUnit(
  mats: MaterialPalette,
  tvTexture: THREE.Texture,
  width = 2.0,
  height = 1.12,
  withCredenza = true
): TvAssembly {
  const group = new THREE.Group();

  if (withCredenza) {
    const credenza = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.5, 0.42, 0.44),
      mats.walnutSlats
    );
    credenza.position.set(0, 0.28, 0.22);
    credenza.castShadow = true;
    group.add(credenza);

    const top = new THREE.Mesh(new THREE.BoxGeometry(width + 0.54, 0.04, 0.46), mats.marble);
    top.position.set(0, 0.5, 0.22);
    group.add(top);
  }

  const bezel = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.06, height + 0.06, 0.04),
    mats.darkMetal
  );
  bezel.position.set(0, 1.42, 0.04);
  bezel.castShadow = true;
  group.add(bezel);

  const screenMat = new THREE.MeshStandardMaterial({
    map: tvTexture,
    emissiveMap: tvTexture,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.9,
    roughness: 0.18,
    metalness: 0.05,
  });

  const screen = new THREE.Mesh(new THREE.PlaneGeometry(width, height), screenMat);
  screen.position.set(0, 1.42, 0.065);
  group.add(screen);

  const hitbox = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.2, height + 0.2, 0.25),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitbox.position.set(0, 1.42, 0.08);
  hitbox.layers.set(1);
  group.add(hitbox);

  return { group, screenMat, hitbox };
}

export interface CurtainAssembly {
  group: THREE.Group;
  leftPanel: THREE.Mesh;
  rightPanel: THREE.Mesh;
  spanWidth: number;
  hitbox: THREE.Mesh;
}

export function createMotorizedCurtains(
  mats: MaterialPalette,
  spanWidth = 3.2,
  height = 3.1
): CurtainAssembly {
  const group = new THREE.Group();

  const track = new THREE.Mesh(new THREE.BoxGeometry(spanWidth + 0.2, 0.05, 0.08), mats.darkMetal);
  track.position.set(0, height - 0.03, 0);
  group.add(track);

  const motor = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.1), mats.brass);
  motor.position.set(spanWidth / 2 + 0.05, height - 0.1, 0);
  group.add(motor);

  const panelW = spanWidth / 2;
  const panelGeo = new THREE.BoxGeometry(panelW, height - 0.12, 0.07);

  const leftPanel = new THREE.Mesh(panelGeo, mats.boucleCream);
  leftPanel.position.set(-spanWidth / 4, (height - 0.12) / 2, 0.02);
  leftPanel.castShadow = true;
  group.add(leftPanel);

  const rightPanel = new THREE.Mesh(panelGeo, mats.boucleCream);
  rightPanel.position.set(spanWidth / 4, (height - 0.12) / 2, 0.02);
  rightPanel.castShadow = true;
  group.add(rightPanel);

  const hitbox = new THREE.Mesh(
    new THREE.BoxGeometry(spanWidth, height, 0.35),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitbox.position.set(0, height / 2, 0.02);
  hitbox.layers.set(1);
  group.add(hitbox);

  return { group, leftPanel, rightPanel, spanWidth, hitbox };
}

export interface KnxPanelAssembly {
  group: THREE.Group;
  ledMat: THREE.MeshStandardMaterial;
  hitbox: THREE.Mesh;
}

export function createKnxTouchPanel(
  mats: MaterialPalette,
  roomName: string,
  isSwitchOnly = false
): KnxPanelAssembly {
  const group = new THREE.Group();

  if (isSwitchOnly) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.02), mats.brass);
    frame.position.z = 0.01;
    group.add(frame);

    const rocker = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.025), mats.darkMetal);
    rocker.position.z = 0.015;
    group.add(rocker);

    const ledMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    });
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.008, 0.006), ledMat);
    led.position.set(0, -0.02, 0.029);
    group.add(led);

    const hitbox = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.28, 0.2),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitbox.layers.set(1);
    group.add(hitbox);
    return { group, ledMat, hitbox };
  }

  const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.028), mats.brass);
  bezel.position.z = 0.014;
  group.add(bezel);

  const innerFrame = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.21, 0.03), mats.darkMetal);
  innerFrame.position.z = 0.016;
  group.add(innerFrame);

  const panelTex = createKnxPanelTexture(roomName);
  const screenMat = new THREE.MeshStandardMaterial({
    map: panelTex,
    emissiveMap: panelTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.95,
    roughness: 0.2,
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.18), screenMat);
  screen.position.z = 0.033;
  group.add(screen);

  const ledMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.6,
  });
  const statusBar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.008, 0.004), ledMat);
  statusBar.position.set(0, -0.105, 0.033);
  group.add(statusBar);

  const hitbox = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.4, 0.26),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitbox.layers.set(1);
  group.add(hitbox);

  return { group, ledMat, hitbox };
}

export interface HvacDialAssembly {
  group: THREE.Group;
  knobGroup: THREE.Group;
  dialTex: HvacDialTexture;
  hitbox: THREE.Mesh;
}

export function createRotaryHvacDial(mats: MaterialPalette): HvacDialAssembly {
  const group = new THREE.Group();

  const backplate = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.16, 0.02),
    mats.darkMetal
  );
  backplate.position.z = 0.01;
  group.add(backplate);

  const dialTex = new HvacDialTexture();
  const faceMat = new THREE.MeshStandardMaterial({
    map: dialTex.texture,
    emissiveMap: dialTex.texture,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.068, 28), faceMat);
  face.position.z = 0.022;
  group.add(face);

  const knobGroup = new THREE.Group();
  knobGroup.position.z = 0.032;
  group.add(knobGroup);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.064, 0.011, 12, 28),
    mats.brass
  );
  knobGroup.add(ring);

  const pointer = new THREE.Mesh(
    new THREE.BoxGeometry(0.008, 0.022, 0.012),
    mats.chrome
  );
  pointer.position.set(0, 0.058, 0.005);
  knobGroup.add(pointer);

  const hitbox = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.28, 0.2),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitbox.position.z = 0.03;
  hitbox.layers.set(1);
  group.add(hitbox);

  return { group, knobGroup, dialTex, hitbox };
}

export interface FaceDetectionAssembly {
  group: THREE.Group;
  ledMat: THREE.MeshStandardMaterial;
  hitbox: THREE.Mesh;
}

export function createFaceDetectionTerminal(
  mats: MaterialPalette,
  doorLabel: string
): FaceDetectionAssembly {
  const group = new THREE.Group();

  const outerBezel = new THREE.Mesh(
    new THREE.BoxGeometry(0.145, 0.255, 0.024),
    mats.brass
  );
  outerBezel.position.z = 0.012;
  group.add(outerBezel);

  const housing = new THREE.Mesh(
    new THREE.BoxGeometry(0.132, 0.242, 0.028),
    mats.darkMetal
  );
  housing.position.z = 0.015;
  group.add(housing);

  const tex = createFaceIdTexture(doorLabel);
  const screenMat = new THREE.MeshStandardMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.92,
    roughness: 0.16,
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.114, 0.198), screenMat);
  screen.position.set(0, 0.008, 0.031);
  group.add(screen);

  [-0.024, 0.024].forEach((lx) => {
    const lens = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.008, 0.008, 12),
      mats.chrome
    );
    lens.rotation.x = Math.PI / 2;
    lens.position.set(lx, 0.088, 0.032);
    group.add(lens);
  });

  const ledMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });
  const statusLed = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.01, 0.008), ledMat);
  statusLed.position.set(0, -0.102, 0.032);
  group.add(statusLed);

  const hitbox = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.42, 0.24),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitbox.position.z = 0.04;
  hitbox.layers.set(1);
  group.add(hitbox);

  return { group, ledMat, hitbox };
}

export function createAccessControlTerminal(
  mats: MaterialPalette,
  doorLabel: string
): FaceDetectionAssembly {
  const group = new THREE.Group();

  // Wall-mounted brass bezel + dark housing for the main entrance access station
  const outerBezel = new THREE.Mesh(
    new THREE.BoxGeometry(0.226, 0.405, 0.03),
    mats.brass
  );
  outerBezel.position.z = 0.015;
  outerBezel.castShadow = true;
  group.add(outerBezel);

  const housing = new THREE.Mesh(
    new THREE.BoxGeometry(0.208, 0.387, 0.036),
    mats.darkMetal
  );
  housing.position.z = 0.019;
  group.add(housing);

  // Face ID biometric display
  const faceTex = createFaceIdTexture(doorLabel);
  const screenMat = new THREE.MeshStandardMaterial({
    map: faceTex,
    emissiveMap: faceTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 1.05,
    roughness: 0.16,
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.172, 0.258), screenMat);
  screen.position.set(0, 0.058, 0.039);
  group.add(screen);

  // Physical IR / camera lenses over the sensor bar
  [-0.027, 0.027].forEach((lx) => {
    const lens = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0095, 0.0095, 0.006, 14),
      mats.chrome
    );
    lens.rotation.x = Math.PI / 2;
    lens.position.set(lx, 0.162, 0.041);
    group.add(lens);
  });

  // Keypad + NFC contactless reader below the Face ID display
  const keyTex = createAccessKeypadTexture();
  const keyMat = new THREE.MeshStandardMaterial({
    map: keyTex,
    emissiveMap: keyTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.85,
    roughness: 0.18,
  });
  const keypad = new THREE.Mesh(new THREE.PlaneGeometry(0.172, 0.102), keyMat);
  keypad.position.set(0, -0.12, 0.039);
  group.add(keypad);

  // Status LED bar (blue = ready, amber = locked, green = unlocked)
  const ledMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });
  const statusLed = new THREE.Mesh(new THREE.BoxGeometry(0.172, 0.009, 0.006), ledMat);
  statusLed.position.set(0, -0.18, 0.04);
  group.add(statusLed);

  const hitbox = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.56, 0.26),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitbox.position.z = 0.055;
  hitbox.layers.set(1);
  group.add(hitbox);

  return { group, ledMat, hitbox };
}

export interface AlexaAssembly {
  group: THREE.Group;
  ringMat: THREE.MeshStandardMaterial;
  hitbox: THREE.Mesh;
}

export function createAlexaSpeaker(mats: MaterialPalette): AlexaAssembly {
  const group = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.072, 0.14, 18),
    mats.darkMetal
  );
  body.position.y = 0.07;
  group.add(body);

  const ringMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.4,
    roughness: 0.2,
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.007, 8, 24), ringMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.14;
  group.add(ring);

  const hitbox = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.24, 12),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitbox.position.y = 0.1;
  hitbox.layers.set(1);
  group.add(hitbox);

  return { group, ringMat, hitbox };
}

export interface HvacAssembly {
  group: THREE.Group;
  vane: THREE.Mesh;
  statusMat: THREE.MeshStandardMaterial;
}

export function createHvacDiffuser(mats: MaterialPalette, length = 1.4): HvacAssembly {
  const group = new THREE.Group();
  const housing = new THREE.Mesh(new THREE.BoxGeometry(length, 0.12, 0.18), mats.darkMetal);
  group.add(housing);

  const vane = new THREE.Mesh(new THREE.BoxGeometry(length - 0.08, 0.02, 0.12), mats.chrome);
  vane.position.set(0, -0.02, 0.03);
  group.add(vane);

  const statusMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.2,
  });
  const indicator = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.015, 0.015), statusMat);
  indicator.position.set(length / 2 - 0.08, 0.03, 0.09);
  group.add(indicator);

  return { group, vane, statusMat };
}

export interface SensorAssembly {
  group: THREE.Group;
  ledMat: THREE.MeshStandardMaterial;
  hitbox: THREE.Mesh;
}

export function createPirSensor(mats: MaterialPalette): SensorAssembly {
  const group = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.08, 0.028, 16), mats.ceramicWhite);
  group.add(base);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    mats.boucleCream
  );
  dome.position.y = -0.01;
  dome.rotation.x = Math.PI;
  group.add(dome);

  const ledMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x10b981,
    emissiveIntensity: 0.4,
  });
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), ledMat);
  led.position.set(0.045, -0.016, 0);
  group.add(led);

  const hitbox = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, 0.16, 10),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitbox.layers.set(1);
  group.add(hitbox);

  return { group, ledMat, hitbox };
}

export function createChandelier(mats: MaterialPalette, radius = 0.7): {
  group: THREE.Group;
  emissiveMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();
  const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 18), mats.brass);
  canopy.position.y = -0.02;
  group.add(canopy);

  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.55, 8), mats.brass);
  rod.position.y = -0.3;
  group.add(rod);

  const ringFrame = new THREE.Mesh(
    new THREE.TorusGeometry(radius, 0.022, 10, 36),
    mats.brass
  );
  ringFrame.rotation.x = Math.PI / 2;
  ringFrame.position.y = -0.58;
  group.add(ringFrame);

  const emissiveMat = new THREE.MeshStandardMaterial({
    color: 0xfff3d6,
    emissive: 0xffd28a,
    emissiveIntensity: 2.2,
    roughness: 0.2,
  });

  const lightRing = new THREE.Mesh(
    new THREE.TorusGeometry(radius - 0.025, 0.018, 10, 36),
    emissiveMat
  );
  lightRing.rotation.x = Math.PI / 2;
  lightRing.position.y = -0.59;
  group.add(lightRing);

  return { group, emissiveMat };
}

export function createPottedPlant(mats: MaterialPalette, height = 1.65): THREE.Group {
  const g = new THREE.Group();
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.17, 0.42, 16),
    mats.terracotta
  );
  pot.position.y = 0.21;
  pot.castShadow = true;
  g.add(pot);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.045, height * 0.55, 8),
    mats.walnut
  );
  trunk.position.y = 0.4 + height * 0.25;
  trunk.castShadow = true;
  g.add(trunk);

  const crownOffsets = [
    [0, height * 0.78, 0, 0.34],
    [-0.18, height * 0.65, 0.14, 0.25],
    [0.2, height * 0.68, -0.1, 0.24],
    [0.08, height * 0.88, 0.12, 0.22],
  ];
  crownOffsets.forEach(([cx, cy, cz, r]) => {
    const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), mats.foliage);
    leaf.position.set(cx, cy, cz);
    leaf.castShadow = true;
    g.add(leaf);
  });

  return g;
}
