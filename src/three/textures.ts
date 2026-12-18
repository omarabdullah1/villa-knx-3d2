import * as THREE from 'three';

export interface ProceduralTexturePack {
  marbleFloor: THREE.CanvasTexture;
  marbleRoughness: THREE.CanvasTexture;
  travertine: THREE.CanvasTexture;
  oakParquet: THREE.CanvasTexture;
  oakBump: THREE.CanvasTexture;
  walnutSlats: THREE.CanvasTexture;
  fabricBoucle: THREE.CanvasTexture;
  rugLiving: THREE.CanvasTexture;
  poolTile: THREE.CanvasTexture;
  grass: THREE.CanvasTexture;
  plasterWall: THREE.CanvasTexture;
  neroMarquina: THREE.CanvasTexture;
  rossoLevanto: THREE.CanvasTexture;
  calacattaViola: THREE.CanvasTexture;
  patagoniaAmber: THREE.CanvasTexture;
  checkerRossoFloor: THREE.CanvasTexture;
  diamondBwFloor: THREE.CanvasTexture;
  chevronOak: THREE.CanvasTexture;
  hammeredDarkMetal: THREE.CanvasTexture;
  smokedOakPlanks: THREE.CanvasTexture;
  leopardPrint: THREE.CanvasTexture;
  shagRug: THREE.CanvasTexture;
  diningMural: THREE.CanvasTexture;
  pantherArt: THREE.CanvasTexture;
  cubistRelief: THREE.CanvasTexture;
  linearFire: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function configureTex(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  isColor: boolean,
  maxAniso: number
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(maxAniso: number): ProceduralTexturePack {
  // 1. Calacatta Marble (Ground floor living/foyer/dining/kitchen)
  const [mCan, mCtx] = makeCanvas(512, 512);
  mCtx.fillStyle = '#f3efe8';
  mCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 18; i++) {
    mCtx.strokeStyle = i % 3 === 0 ? 'rgba(182, 160, 125, 0.35)' : 'rgba(165, 162, 155, 0.25)';
    mCtx.lineWidth = 1 + (i % 4);
    mCtx.beginPath();
    let x = (i * 47) % 512;
    let y = 0;
    mCtx.moveTo(x, y);
    for (let s = 0; s < 8; s++) {
      x += Math.sin(i * 1.7 + s * 0.9) * 35;
      y += 64;
      mCtx.lineTo(x, y);
    }
    mCtx.stroke();
  }
  mCtx.strokeStyle = 'rgba(140, 134, 126, 0.28)';
  mCtx.lineWidth = 2;
  mCtx.strokeRect(1, 1, 255, 255);
  mCtx.strokeRect(256, 256, 255, 255);
  mCtx.strokeRect(256, 1, 255, 255);
  mCtx.strokeRect(1, 256, 255, 255);
  const marbleFloor = configureTex(mCan, 6, 6, true, maxAniso);

  // Marble roughness map (linear)
  const [mrCan, mrCtx] = makeCanvas(256, 256);
  mrCtx.fillStyle = '#2d2d2d';
  mrCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 200; i++) {
    mrCtx.fillStyle = `rgba(255,255,255,${0.03 + (i % 5) * 0.015})`;
    mrCtx.fillRect((i * 73) % 256, (i * 41) % 256, 22, 6);
  }
  const marbleRoughness = configureTex(mrCan, 6, 6, false, maxAniso);

  // 2. Warm Honed Travertine Stone
  const [tCan, tCtx] = makeCanvas(512, 512);
  tCtx.fillStyle = '#d9cfbf';
  tCtx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 64) {
    for (let x = 0; x < 512; x += 128) {
      const shade = ((x * 7 + y * 13) % 16) - 8;
      tCtx.fillStyle = `rgb(${215 + shade}, ${204 + shade}, ${188 + shade})`;
      tCtx.fillRect(x + 2, y + 2, 124, 60);
    }
  }
  for (let i = 0; i < 60; i++) {
    tCtx.fillStyle = 'rgba(130,115,96,0.12)';
    tCtx.fillRect((i * 83) % 512, (i * 37) % 512, 48, 3);
  }
  const travertine = configureTex(tCan, 5, 5, true, maxAniso);

  // 3. Herringbone Warm Oak Parquet (Bedrooms & Upper Hall)
  const [oCan, oCtx] = makeCanvas(512, 512);
  const [obCan, obCtx] = makeCanvas(512, 512);
  oCtx.fillStyle = '#8b6543';
  oCtx.fillRect(0, 0, 512, 512);
  obCtx.fillStyle = '#808080';
  obCtx.fillRect(0, 0, 512, 512);
  const plankW = 64;
  const plankH = 256;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 8; col++) {
      const tone = ((row * 17 + col * 31) % 24) - 12;
      oCtx.fillStyle = `rgb(${148 + tone}, ${106 + Math.floor(tone * 0.7)}, ${70 + Math.floor(tone * 0.5)})`;
      const px = col * plankW;
      const py = row * 128 + (col % 2) * 32;
      oCtx.fillRect(px + 1, py % 512, plankW - 2, plankH / 2 - 2);
      obCtx.fillStyle = `rgb(${128 + tone}, ${128 + tone}, ${128 + tone})`;
      obCtx.fillRect(px + 1, py % 512, plankW - 2, plankH / 2 - 2);
      oCtx.strokeStyle = 'rgba(72, 46, 24, 0.16)';
      oCtx.lineWidth = 1;
      for (let g = 0; g < 4; g++) {
        oCtx.beginPath();
        oCtx.moveTo(px + 8 + g * 14, py % 512);
        oCtx.lineTo(px + 10 + g * 14, (py + 124) % 512);
        oCtx.stroke();
      }
    }
  }
  const oakParquet = configureTex(oCan, 4, 4, true, maxAniso);
  const oakBump = configureTex(obCan, 4, 4, false, maxAniso);

  // 4. Walnut Vertical Acoustic Slats
  const [wCan, wCtx] = makeCanvas(256, 256);
  wCtx.fillStyle = '#1b1714';
  wCtx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 16) {
    wCtx.fillStyle = x % 32 === 0 ? '#5c3d28' : '#4e3320';
    wCtx.fillRect(x + 2, 0, 10, 256);
    wCtx.fillStyle = 'rgba(255,220,185,0.08)';
    wCtx.fillRect(x + 2, 0, 2, 256);
  }
  const walnutSlats = configureTex(wCan, 3, 1, true, maxAniso);

  // 5. Boucle / Linen Fabric
  const [fCan, fCtx] = makeCanvas(256, 256);
  fCtx.fillStyle = '#e6dfd3';
  fCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 4) {
    fCtx.fillStyle = y % 8 === 0 ? 'rgba(180,170,155,0.18)' : 'rgba(255,255,255,0.15)';
    fCtx.fillRect(0, y, 256, 2);
  }
  for (let x = 0; x < 256; x += 4) {
    fCtx.fillStyle = x % 8 === 0 ? 'rgba(160,150,138,0.14)' : 'rgba(255,255,255,0.1)';
    fCtx.fillRect(x, 0, 2, 256);
  }
  const fabricBoucle = configureTex(fCan, 4, 4, true, maxAniso);

  // 6. Luxury Geometric Rug
  const [rCan, rCtx] = makeCanvas(512, 512);
  rCtx.fillStyle = '#d4cabd';
  rCtx.fillRect(0, 0, 512, 512);
  rCtx.strokeStyle = '#9c8a75';
  rCtx.lineWidth = 10;
  rCtx.strokeRect(24, 24, 464, 464);
  rCtx.strokeStyle = 'rgba(110, 96, 80, 0.35)';
  rCtx.lineWidth = 3;
  rCtx.strokeRect(54, 54, 404, 404);
  rCtx.beginPath();
  rCtx.moveTo(54, 256);
  rCtx.lineTo(458, 256);
  rCtx.moveTo(256, 54);
  rCtx.lineTo(256, 458);
  rCtx.stroke();
  const rugLiving = configureTex(rCan, 1, 1, true, maxAniso);

  // 7. Pool Mosaic Tiles
  const [pCan, pCtx] = makeCanvas(256, 256);
  pCtx.fillStyle = '#0e5a74';
  pCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) {
    for (let x = 0; x < 256; x += 16) {
      const v = ((x * 13 + y * 29) % 30) - 15;
      pCtx.fillStyle = `rgb(${16 + v}, ${118 + v}, ${150 + v})`;
      pCtx.fillRect(x + 1, y + 1, 14, 14);
    }
  }
  const poolTile = configureTex(pCan, 6, 3, true, maxAniso);

  // 8. Architectural Lawn Grass
  const [gCan, gCtx] = makeCanvas(256, 256);
  gCtx.fillStyle = '#36552f';
  gCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1200; i++) {
    const gx = (i * 73) % 256;
    const gy = (i * 137) % 256;
    gCtx.fillStyle = i % 2 === 0 ? '#44683a' : '#2d4727';
    gCtx.fillRect(gx, gy, 3, 5);
  }
  const grass = configureTex(gCan, 12, 12, true, maxAniso);

  // 9. Warm Matte Architectural Plaster Wall
  const [plCan, plCtx] = makeCanvas(256, 256);
  plCtx.fillStyle = '#eae5dc';
  plCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 400; i++) {
    plCtx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(180,172,160,0.05)';
    plCtx.fillRect((i * 59) % 256, (i * 97) % 256, 12, 12);
  }
  const plasterWall = configureTex(plCan, 2, 2, true, maxAniso);

  // 10. Nero Marquina Black Marble (Foyer Desk, Staircase Plinth, Living 01 Coffee Table)
  const [nmCan, nmCtx] = makeCanvas(512, 512);
  nmCtx.fillStyle = '#121316';
  nmCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 14; i++) {
    nmCtx.strokeStyle = i % 4 === 0 ? 'rgba(235, 200, 145, 0.55)' : 'rgba(244, 244, 246, 0.65)';
    nmCtx.lineWidth = i % 3 === 0 ? 2.4 : 1.2;
    nmCtx.beginPath();
    let x = (i * 61) % 512;
    let y = 0;
    nmCtx.moveTo(x, y);
    for (let s = 0; s < 10; s++) {
      x += Math.sin(i * 2.1 + s * 1.1) * 42;
      y += 52;
      nmCtx.lineTo(x, y);
    }
    nmCtx.stroke();
  }
  const neroMarquina = configureTex(nmCan, 2, 2, true, maxAniso);

  // 11. Rosso Levanto Burgundy Marble (Guest Bathroom)
  const [rlCan, rlCtx] = makeCanvas(512, 512);
  rlCtx.fillStyle = '#4a1b24';
  rlCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 20; i++) {
    rlCtx.strokeStyle = i % 2 === 0 ? 'rgba(245, 240, 236, 0.6)' : 'rgba(195, 165, 160, 0.35)';
    rlCtx.lineWidth = 1 + (i % 3);
    rlCtx.beginPath();
    let x = (i * 39) % 512;
    let y = 0;
    rlCtx.moveTo(x, y);
    for (let s = 0; s < 8; s++) {
      x += Math.cos(i * 1.4 + s * 0.8) * 38;
      y += 64;
      rlCtx.lineTo(x, y);
    }
    rlCtx.stroke();
  }
  const rossoLevanto = configureTex(rlCan, 2, 2, true, maxAniso);

  // 12. Calacatta Viola Marble (Rossella Bathroom Vanity & Shower)
  const [cvCan, cvCtx] = makeCanvas(512, 512);
  cvCtx.fillStyle = '#f2ece8';
  cvCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 18; i++) {
    cvCtx.strokeStyle = i % 2 === 0 ? 'rgba(104, 42, 74, 0.52)' : 'rgba(130, 82, 102, 0.32)';
    cvCtx.lineWidth = 2 + (i % 4);
    cvCtx.beginPath();
    let x = (i * 53) % 512;
    let y = 0;
    cvCtx.moveTo(x, y);
    for (let s = 0; s < 9; s++) {
      x += Math.sin(i * 1.9 + s * 0.7) * 44;
      y += 58;
      cvCtx.lineTo(x, y);
    }
    cvCtx.stroke();
  }
  const calacattaViola = configureTex(cvCan, 2, 2, true, maxAniso);

  // 13. Patagonia Amber / Calacatta Gold Feature Slab (Guest Bath, Guest Coffee Niche, Rebecca Bath)
  const [paCan, paCtx] = makeCanvas(512, 512);
  const paGrad = paCtx.createLinearGradient(0, 0, 512, 512);
  paGrad.addColorStop(0, '#f4ecdc');
  paGrad.addColorStop(0.45, '#d6a468');
  paGrad.addColorStop(0.75, '#7e482b');
  paGrad.addColorStop(1, '#e7d5bc');
  paCtx.fillStyle = paGrad;
  paCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 24; i++) {
    paCtx.fillStyle = i % 2 === 0 ? 'rgba(255,244,218,0.28)' : 'rgba(85,48,26,0.24)';
    paCtx.beginPath();
    paCtx.ellipse((i * 71) % 512, (i * 113) % 512, 48 + (i % 5) * 14, 24 + (i % 3) * 12, i * 0.4, 0, Math.PI * 2);
    paCtx.fill();
  }
  const patagoniaAmber = configureTex(paCan, 1, 1, true, maxAniso);

  // 14. Guest Bath Calacatta & Rosso Levanto Checkerboard Floor
  const [crCan, crCtx] = makeCanvas(512, 512);
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      crCtx.fillStyle = (r + c) % 2 === 0 ? '#efeae2' : '#4f1e28';
      crCtx.fillRect(c * 128, r * 128, 128, 128);
      crCtx.strokeStyle = 'rgba(255,255,255,0.16)';
      crCtx.lineWidth = 2;
      crCtx.beginPath();
      crCtx.moveTo(c * 128 + 12, r * 128 + 20);
      crCtx.lineTo(c * 128 + 110, r * 128 + 104);
      crCtx.stroke();
    }
  }
  const checkerRossoFloor = configureTex(crCan, 2, 3, true, maxAniso);

  // 15. Rebecca's Bathroom Black & White Diamond Checkerboard Floor
  const [dbCan, dbCtx] = makeCanvas(512, 512);
  dbCtx.fillStyle = '#f2ede6';
  dbCtx.fillRect(0, 0, 512, 512);
  dbCtx.save();
  dbCtx.translate(256, 256);
  dbCtx.rotate(Math.PI / 4);
  for (let r = -6; r <= 6; r++) {
    for (let c = -6; c <= 6; c++) {
      dbCtx.fillStyle = (r + c) % 2 === 0 ? '#f4efe8' : '#181a1f';
      dbCtx.fillRect(c * 90, r * 90, 90, 90);
    }
  }
  dbCtx.restore();
  const diamondBwFloor = configureTex(dbCan, 3, 3, true, maxAniso);

  // 16. French Chevron Warm Oak Parquet (1F Suites & Dressing)
  const [chCan, chCtx] = makeCanvas(512, 512);
  chCtx.fillStyle = '#9a7149';
  chCtx.fillRect(0, 0, 512, 512);
  for (let row = -2; row < 10; row++) {
    for (let col = 0; col < 4; col++) {
      const y = row * 64;
      const x = col * 128;
      const v = ((row * 13 + col * 29) % 22) - 11;
      chCtx.fillStyle = `rgb(${162 + v}, ${118 + Math.floor(v * 0.7)}, ${76 + Math.floor(v * 0.5)})`;
      chCtx.beginPath();
      chCtx.moveTo(x, y);
      chCtx.lineTo(x + 64, y + 32);
      chCtx.lineTo(x + 64, y + 96);
      chCtx.lineTo(x, y + 64);
      chCtx.closePath();
      chCtx.fill();
      chCtx.strokeStyle = 'rgba(65,40,20,0.22)';
      chCtx.stroke();

      chCtx.fillStyle = `rgb(${150 - v}, ${108 - Math.floor(v * 0.6)}, ${68 - Math.floor(v * 0.4)})`;
      chCtx.beginPath();
      chCtx.moveTo(x + 64, y + 32);
      chCtx.lineTo(x + 128, y);
      chCtx.lineTo(x + 128, y + 64);
      chCtx.lineTo(x + 64, y + 96);
      chCtx.closePath();
      chCtx.fill();
      chCtx.stroke();
    }
  }
  const chevronOak = configureTex(chCan, 4, 4, true, maxAniso);

  // 17. Hammered Dark Bronze/Charcoal Ceiling (Foyer & Guest Bath)
  const [hmCan, hmCtx] = makeCanvas(256, 256);
  hmCtx.fillStyle = '#1b1918';
  hmCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    const hx = (i * 53) % 256;
    const hy = (i * 89) % 256;
    hmCtx.fillStyle = i % 3 === 0 ? 'rgba(135, 112, 92, 0.22)' : 'rgba(10, 10, 12, 0.35)';
    hmCtx.beginPath();
    hmCtx.arc(hx, hy, 5 + (i % 5), 0, Math.PI * 2);
    hmCtx.fill();
  }
  const hammeredDarkMetal = configureTex(hmCan, 4, 4, true, maxAniso);

  // 18. Smoked Dark Oak Ceiling Planks (Living 01)
  const [soCan, soCtx] = makeCanvas(512, 512);
  soCtx.fillStyle = '#2d2219';
  soCtx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 64) {
    const v = ((y * 19) % 16) - 8;
    soCtx.fillStyle = `rgb(${48 + v}, ${36 + v}, ${27 + v})`;
    soCtx.fillRect(0, y + 2, 512, 60);
    soCtx.fillStyle = '#17110d';
    soCtx.fillRect(0, y, 512, 3);
  }
  const smokedOakPlanks = configureTex(soCan, 3, 4, true, maxAniso);

  // 19. Leopard / Spotted Luxury Accent Fabric (Living 01 cushions & Rossella circular bed)
  const [lpCan, lpCtx] = makeCanvas(256, 256);
  lpCtx.fillStyle = '#dfd0bc';
  lpCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 95; i++) {
    const lx = (i * 71) % 256;
    const ly = (i * 119) % 256;
    lpCtx.fillStyle = '#332218';
    lpCtx.beginPath();
    lpCtx.ellipse(lx, ly, 7 + (i % 4), 5 + (i % 3), i * 0.6, 0, Math.PI * 2);
    lpCtx.fill();
    lpCtx.fillStyle = '#a37146';
    lpCtx.beginPath();
    lpCtx.ellipse(lx + 1, ly + 1, 3, 2, i * 0.6, 0, Math.PI * 2);
    lpCtx.fill();
  }
  const leopardPrint = configureTex(lpCan, 3, 3, true, maxAniso);

  // 20. Plush Cream Shag Rug
  const [shCan, shCtx] = makeCanvas(256, 256);
  shCtx.fillStyle = '#ebe4d8';
  shCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1600; i++) {
    const sx = (i * 47) % 256;
    const sy = (i * 97) % 256;
    shCtx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.38)' : 'rgba(195,184,168,0.28)';
    shCtx.fillRect(sx, sy, 3, 6);
  }
  const shagRug = configureTex(shCan, 4, 4, true, maxAniso);

  // 21. Formal Dining Mural ("The Last Supper" warm impasto expressionist fresco, p.12)
  const [dmCan, dmCtx] = makeCanvas(512, 256);
  const dmGrad = dmCtx.createLinearGradient(0, 0, 512, 256);
  dmGrad.addColorStop(0, '#5f462c');
  dmGrad.addColorStop(0.5, '#d6ad72');
  dmGrad.addColorStop(1, '#4a3521');
  dmCtx.fillStyle = dmGrad;
  dmCtx.fillRect(0, 0, 512, 256);
  // Warm arched gallery backdrop & horizontal long table + silhouetted painterly figures
  dmCtx.fillStyle = 'rgba(250, 224, 175, 0.42)';
  dmCtx.fillRect(185, 36, 142, 110);
  dmCtx.fillStyle = '#f3ece0';
  dmCtx.fillRect(46, 152, 420, 32);
  for (let f = 0; f < 13; f++) {
    const fx = 62 + f * 31;
    const fy = f === 6 ? 112 : 118 + (f % 2) * 5;
    dmCtx.fillStyle = f === 6 ? '#9b3a2e' : f % 2 === 0 ? '#3b2b20' : '#7a5a3a';
    dmCtx.beginPath();
    dmCtx.ellipse(fx, fy, 11, 24, 0, 0, Math.PI * 2);
    dmCtx.fill();
    dmCtx.fillStyle = '#e5c19c';
    dmCtx.beginPath();
    dmCtx.arc(fx, fy - 24, 6, 0, Math.PI * 2);
    dmCtx.fill();
  }
  const diningMural = configureTex(dmCan, 1, 1, true, maxAniso);

  // 22. Rebecca's Bedroom Monochrome Black Panther Artwork (p.50-51)
  const [ptCan, ptCtx] = makeCanvas(256, 384);
  ptCtx.fillStyle = '#dfd9cf';
  ptCtx.fillRect(0, 0, 256, 384);
  ptCtx.fillStyle = '#18191c';
  ptCtx.beginPath();
  ptCtx.ellipse(128, 225, 58, 95, 0, 0, Math.PI * 2);
  ptCtx.fill();
  ptCtx.beginPath();
  ptCtx.arc(128, 128, 42, 0, Math.PI * 2);
  ptCtx.fill();
  // Ears
  ptCtx.beginPath();
  ptCtx.moveTo(92, 102); ptCtx.lineTo(100, 74); ptCtx.lineTo(116, 94);
  ptCtx.moveTo(164, 102); ptCtx.lineTo(156, 74); ptCtx.lineTo(140, 94);
  ptCtx.fill();
  // Piercing amber eyes
  ptCtx.fillStyle = '#eab308';
  ptCtx.beginPath();
  ptCtx.ellipse(112, 126, 6, 3.5, 0.2, 0, Math.PI * 2);
  ptCtx.ellipse(144, 126, 6, 3.5, -0.2, 0, Math.PI * 2);
  ptCtx.fill();
  const pantherArt = configureTex(ptCan, 1, 1, true, maxAniso);

  // 23. Guest Vestibule Black/Gold Cubist Relief Artwork (p.27-28)
  const [cbCan, cbCtx] = makeCanvas(256, 384);
  cbCtx.fillStyle = '#1c1917';
  cbCtx.fillRect(0, 0, 256, 384);
  const blocks = [
    [20, 24, 100, 140, '#d6b36a'],
    [130, 24, 106, 95, '#e8e0d2'],
    [20, 174, 140, 186, '#3b332d'],
    [170, 130, 66, 230, '#c89e52'],
    [54, 90, 90, 160, '#141414'],
  ] as const;
  blocks.forEach(([bx, by, bw, bh, col]) => {
    cbCtx.fillStyle = col;
    cbCtx.fillRect(bx, by, bw, bh);
  });
  const cubistRelief = configureTex(cbCan, 1, 1, true, maxAniso);

  // 24. Glowing Linear Fireplace Flames
  const [lfCan, lfCtx] = makeCanvas(256, 64);
  lfCtx.fillStyle = '#1a0a04';
  lfCtx.fillRect(0, 0, 256, 64);
  const fGrad = lfCtx.createLinearGradient(0, 64, 0, 8);
  fGrad.addColorStop(0, '#ff6b1a');
  fGrad.addColorStop(0.5, '#ffb347');
  fGrad.addColorStop(1, 'rgba(255, 240, 180, 0.15)');
  lfCtx.fillStyle = fGrad;
  for (let x = 8; x < 248; x += 12) {
    const h = 24 + ((x * 17) % 24);
    lfCtx.beginPath();
    lfCtx.moveTo(x - 6, 62);
    lfCtx.quadraticCurveTo(x, 62 - h, x + 6, 62);
    lfCtx.fill();
  }
  const linearFire = configureTex(lfCan, 1, 1, true, maxAniso);

  return {
    marbleFloor,
    marbleRoughness,
    travertine,
    oakParquet,
    oakBump,
    walnutSlats,
    fabricBoucle,
    rugLiving,
    poolTile,
    grass,
    plasterWall,
    neroMarquina,
    rossoLevanto,
    calacattaViola,
    patagoniaAmber,
    checkerRossoFloor,
    diamondBwFloor,
    chevronOak,
    hammeredDarkMetal,
    smokedOakPlanks,
    leopardPrint,
    shagRug,
    diningMural,
    pantherArt,
    cubistRelief,
    linearFire,
    dispose: () => {
      [
        marbleFloor,
        marbleRoughness,
        travertine,
        oakParquet,
        oakBump,
        walnutSlats,
        fabricBoucle,
        rugLiving,
        poolTile,
        grass,
        plasterWall,
        neroMarquina,
        rossoLevanto,
        calacattaViola,
        patagoniaAmber,
        checkerRossoFloor,
        diamondBwFloor,
        chevronOak,
        hammeredDarkMetal,
        smokedOakPlanks,
        leopardPrint,
        shagRug,
        diningMural,
        pantherArt,
        cubistRelief,
        linearFire,
      ].forEach((t) => t.dispose());
    },
  };
}

/**
 * Animated Live TV / Cinema Canvas Texture
 */
export class AnimatedTvScreenTexture {
  public canvas: HTMLCanvasElement;
  public ctx: CanvasRenderingContext2D;
  public texture: THREE.CanvasTexture;
  private lastDraw = -1;

  constructor(maxAniso: number) {
    const [canvas, ctx] = makeCanvas(512, 288);
    this.canvas = canvas;
    this.ctx = ctx;
    this.texture = new THREE.CanvasTexture(canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = maxAniso;
    this.draw(0, true, 0);
  }

  public draw(time: number, isOn: boolean, channel: number) {
    if (Math.abs(time - this.lastDraw) < 0.08 && this.lastDraw >= 0) return;
    this.lastDraw = time;
    const { ctx, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;

    if (!isOn) {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#090b0f');
      grad.addColorStop(0.5, '#12161f');
      grad.addColorStop(1, '#07080b');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.font = '600 14px sans-serif';
      ctx.fillText('STANDBY · KNX AV', 22, h - 22);
      this.texture.needsUpdate = true;
      return;
    }

    // Channel 0: Architectural Sunset / Cinema Panorama
    // Channel 1: Smart Home Energy & Weather Visualizer
    // Channel 2: Abstract Ambient Art Gallery
    const mode = channel % 3;
    if (mode === 0) {
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      const shift = Math.sin(time * 0.4) * 0.08;
      sky.addColorStop(0, '#102542');
      sky.addColorStop(0.55 + shift, '#d96b43');
      sky.addColorStop(1, '#f4c07a');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Sun disc
      ctx.fillStyle = 'rgba(255, 240, 195, 0.85)';
      ctx.beginPath();
      ctx.arc(w * 0.5 + Math.sin(time * 0.3) * 40, h * 0.56, 38, 0, Math.PI * 2);
      ctx.fill();

      // Mountain silhouette + water reflection
      ctx.fillStyle = '#0d1b2a';
      ctx.beginPath();
      ctx.moveTo(0, h * 0.72);
      for (let x = 0; x <= w; x += 32) {
        const yOff = Math.sin(x * 0.015 + 1.2) * 24 + Math.cos(x * 0.03) * 12;
        ctx.lineTo(x, h * 0.68 - Math.abs(yOff));
      }
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();

      // Shimmering water bars
      ctx.fillStyle = 'rgba(255, 210, 130, 0.35)';
      for (let i = 0; i < 8; i++) {
        const bw = 40 + Math.sin(time * 2 + i) * 25;
        ctx.fillRect(w * 0.5 - bw / 2, h * 0.74 + i * 9, bw, 3);
      }
    } else if (mode === 1) {
      ctx.fillStyle = '#09111c';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      // Animated waveform
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let x = 0; x < w; x += 6) {
        const y = h * 0.55 + Math.sin(x * 0.03 + time * 3) * 34 + Math.cos(x * 0.07 - time * 2) * 14;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '600 18px sans-serif';
      ctx.fillText('UPTOWN CAIRO VILLA · IGNOVA KNX', 28, 44);
      ctx.fillStyle = '#38bdf8';
      ctx.font = '500 14px monospace';
      ctx.fillText(`SOLAR: 6.4 kW  |  TEMP: 22.0°C  |  AIR: 410 PPM`, 28, 74);
    } else {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#1e1b4b');
      grad.addColorStop(0.5, '#0f766e');
      grad.addColorStop(1, '#b45309');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = `rgba(255,255,255,${0.08 + i * 0.02})`;
        ctx.beginPath();
        ctx.arc(
          w * 0.5 + Math.cos(time * 0.7 + i) * 140,
          h * 0.5 + Math.sin(time * 0.5 + i * 1.4) * 70,
          35 + i * 12,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
    }

    // Subtle cinema badge
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(16, 14, 96, 22);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '600 11px sans-serif';
    ctx.fillText(`KNX CH 0${mode + 1}`, 24, 29);

    this.texture.needsUpdate = true;
  }

  public dispose() {
    this.texture.dispose();
  }
}

export function createKnxPanelTexture(roomLabel: string): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);

  // Deep slate-navy gradient + starry glass look matching user reference panel
  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#0a1426');
  grad.addColorStop(0.55, '#10213d');
  grad.addColorStop(1, '#08101e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle starry specks
  for (let i = 0; i < 65; i++) {
    const sx = (i * 73 + 19) % 256;
    const sy = (i * 137 + 11) % 256;
    ctx.fillStyle = `rgba(215, 232, 255, ${0.15 + (i % 4) * 0.1})`;
    ctx.fillRect(sx, sy, 2, 2);
  }

  // Header bar ("My living room" / room label + gear icon)
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 13px sans-serif';
  ctx.fillText(roomLabel.slice(0, 18), 16, 28);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(232, 23, 6, 0, Math.PI * 2);
  ctx.stroke();

  // 6 Glass Icon Tiles (2 cols x 3 rows)
  const tiles = [
    ['Leave home', '#cbd5e1'],
    ['Back home', '#cbd5e1'],
    ['Shower', '#cbd5e1'],
    ['Reading', '#cbd5e1'],
    ['Switch', '#22c55e'],
    ['Floor lamp', '#cbd5e1'],
  ] as const;

  for (let i = 0; i < 6; i++) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 16 + col * 114;
    const y = 42 + row * 62;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(x, y, 108, 54);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, 108, 54);

    // Minimal icon badge
    ctx.fillStyle = tiles[i][1];
    ctx.beginPath();
    ctx.arc(x + 22, y + 22, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f1f5f9';
    ctx.font = '600 11px sans-serif';
    ctx.fillText(tiles[i][0], x + 12, y + 44);
  }

  // Pagination dots at bottom
  for (let d = 0; d < 7; d++) {
    ctx.fillStyle = d === 0 ? '#ffffff' : 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(98 + d * 10, 240, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export class HvacDialTexture {
  public canvas: HTMLCanvasElement;
  public ctx: CanvasRenderingContext2D;
  public texture: THREE.CanvasTexture;
  private lastTemp = -1;
  private lastOn = false;

  constructor() {
    const [canvas, ctx] = makeCanvas(256, 256);
    this.canvas = canvas;
    this.ctx = ctx;
    this.texture = new THREE.CanvasTexture(canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.draw(22, true);
  }

  public draw(temp: number, isOn: boolean) {
    if (temp === this.lastTemp && isOn === this.lastOn) return;
    this.lastTemp = temp;
    this.lastOn = isOn;
    const { ctx } = this;

    ctx.fillStyle = '#0f1218';
    ctx.fillRect(0, 0, 256, 256);

    // Outer scale ticks
    for (let i = 0; i <= 18; i++) {
      const ang = Math.PI * 0.75 + (i / 18) * Math.PI * 1.5;
      const r1 = 104;
      const r2 = i % 3 === 0 ? 118 : 112;
      ctx.strokeStyle = i / 18 < (temp - 18) / 9 ? (isOn ? '#38bdf8' : '#475569') : '#272c38';
      ctx.lineWidth = i % 3 === 0 ? 4 : 2;
      ctx.beginPath();
      ctx.moveTo(128 + Math.cos(ang) * r1, 128 + Math.sin(ang) * r1);
      ctx.lineTo(128 + Math.cos(ang) * r2, 128 + Math.sin(ang) * r2);
      ctx.stroke();
    }

    // Active arc
    const frac = Math.max(0, Math.min(1, (temp - 18) / 9));
    ctx.strokeStyle = isOn ? (temp <= 23 ? '#38bdf8' : '#f59e0b') : '#475569';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(128, 128, 86, Math.PI * 0.75, Math.PI * 0.75 + frac * Math.PI * 1.5);
    ctx.stroke();

    // Temperature readout
    ctx.fillStyle = isOn ? '#ffffff' : '#64748b';
    ctx.font = '700 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${temp}°`, 128, 138);

    ctx.fillStyle = isOn ? '#38bdf8' : '#64748b';
    ctx.font = '600 15px sans-serif';
    ctx.fillText(isOn ? 'AC COOL' : 'OFF', 128, 174);
    ctx.textAlign = 'start';

    this.texture.needsUpdate = true;
  }

  public dispose() {
    this.texture.dispose();
  }
}

export function createFaceIdTexture(doorLabel: string): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 384);

  // Dark brushed biometric slate glass background
  const grad = ctx.createLinearGradient(0, 0, 0, 384);
  grad.addColorStop(0, '#070b14');
  grad.addColorStop(0.5, '#0b1526');
  grad.addColorStop(1, '#060a12');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 384);

  // Top infrared camera sensor bar
  ctx.fillStyle = '#030508';
  ctx.fillRect(46, 18, 164, 34);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(46, 18, 164, 34);

  // Dual IR optical lenses
  [88, 168].forEach((lx) => {
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(lx, 35, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(lx, 35, 3.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Center IR emitter dot
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(128, 35, 3, 0, Math.PI * 2);
  ctx.fill();

  // Biometric Face Scan Reticle Frame
  const cx = 128;
  const cy = 185;
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 72, 0, Math.PI * 2);
  ctx.stroke();

  // Corner scan brackets
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 4;
  const b = 58;
  const len = 18;
  [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ].forEach(([sx, sy]) => {
    ctx.beginPath();
    ctx.moveTo(cx + sx * b, cy + sy * (b - len));
    ctx.lineTo(cx + sx * b, cy + sy * b);
    ctx.lineTo(cx + sx * (b - len), cy + sy * b);
    ctx.stroke();
  });

  // Minimalist Face Wireframe Silhouette
  ctx.strokeStyle = '#7dd3fc';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(cx, cy - 4, 30, 39, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Eyes + bridge + smile mesh
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(cx - 12, cy - 12, 3, 0, Math.PI * 2);
  ctx.arc(cx + 12, cy - 12, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 12);
  ctx.lineTo(cx, cy + 4);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy + 8, 13, 0.2 * Math.PI, 0.8 * Math.PI);
  ctx.stroke();

  // Bottom status typography
  ctx.textAlign = 'center';
  ctx.fillStyle = '#38bdf8';
  ctx.font = '700 18px sans-serif';
  ctx.fillText('FACE ID · KNX', cx, 306);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 14px sans-serif';
  ctx.fillText(doorLabel.slice(0, 18), cx, 332);

  ctx.fillStyle = '#10b981';
  ctx.font = '600 12px monospace';
  ctx.fillText('READY TO SCAN', cx, 358);
  ctx.textAlign = 'start';

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createAccessKeypadTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 152);

  // Smoked biometric glass panel background
  const grad = ctx.createLinearGradient(0, 0, 0, 152);
  grad.addColorStop(0, '#08111d');
  grad.addColorStop(0.55, '#0a1626');
  grad.addColorStop(1, '#050a12');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 152);

  // Header strip
  ctx.textAlign = 'left';
  ctx.fillStyle = '#c9a463';
  ctx.font = '700 15px sans-serif';
  ctx.fillText('IGNOVA', 14, 22);
  ctx.fillStyle = '#7dd3fc';
  ctx.font = '600 12px sans-serif';
  ctx.fillText('ACCESS', 80, 22);

  // Online indicator
  ctx.fillStyle = '#10b981';
  ctx.beginPath();
  ctx.arc(232, 17, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 10px monospace';
  ctx.textAlign = 'right';
  ctx.fillText('ONLINE', 222, 21);

  // PIN keypad grid (3 columns x 4 rows)
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];
  const kw = 39;
  const kh = 23;
  const gapX = 5;
  const gapY = 4;
  const startX = 13;
  const startY = 31;
  keys.forEach((k, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = startX + col * (kw + gapX);
    const y = startY + row * (kh + gapY);
    const r = 5;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + kw - r, y);
    ctx.quadraticCurveTo(x + kw, y, x + kw, y + r);
    ctx.lineTo(x + kw, y + kh - r);
    ctx.quadraticCurveTo(x + kw, y + kh, x + kw - r, y + kh);
    ctx.lineTo(x + r, y + kh);
    ctx.quadraticCurveTo(x, y + kh, x, y + kh - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.fillStyle = '#122131';
    ctx.fill();
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = k === '*' || k === '#' ? '#c9a463' : '#e2f2ff';
    ctx.font = '700 13px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(k, x + kw / 2, y + kh / 2 + 0.5);
  });
  ctx.textBaseline = 'alphabetic';

  // NFC contactless card reader tile
  const nx = 162;
  const ny = 31;
  const nw = 81;
  const nh = 106;
  ctx.beginPath();
  ctx.moveTo(nx + 7, ny);
  ctx.lineTo(nx + nw - 7, ny);
  ctx.quadraticCurveTo(nx + nw, ny, nx + nw, ny + 7);
  ctx.lineTo(nx + nw, ny + nh - 7);
  ctx.quadraticCurveTo(nx + nw, ny + nh, nx + nw - 7, ny + nh);
  ctx.lineTo(nx + 7, ny + nh);
  ctx.quadraticCurveTo(nx, ny + nh, nx, ny + nh - 7);
  ctx.lineTo(nx, ny + 7);
  ctx.quadraticCurveTo(nx, ny, nx + 7, ny);
  ctx.closePath();
  ctx.fillStyle = 'rgba(56, 189, 248, 0.07)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Contactless waves
  const ncx = nx + nw / 2 - 8;
  const ncy = ny + 40;
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 3;
  [10, 19, 28].forEach((rad, idx) => {
    ctx.globalAlpha = 1 - idx * 0.18;
    ctx.beginPath();
    ctx.arc(ncx - 6, ncy, rad, -Math.PI * 0.32, Math.PI * 0.32);
    ctx.stroke();
  });
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(ncx - 12, ncy, 4, 0, Math.PI * 2);
  ctx.fill();

  // NFC / CARD caption
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('NFC · CARD', nx + nw / 2, ny + 86);
  ctx.fillStyle = '#7dd3fc';
  ctx.font = '600 9px monospace';
  ctx.fillText('TAP TO ENTER', nx + nw / 2, ny + 99);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}


