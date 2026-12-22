import { AlexaCommand, GlobalKnxState, KnxSceneId, RoomBounds, RoomId, RoomKnxState } from '../types/knx';

export const FLOOR_HEIGHT = 3.9; // Ground floor 0 -> First floor 3.9m
export const WALL_HEIGHT = 3.55;
export const SLAB_THICKNESS = 0.35;

export const ROOM_BOUNDS: RoomBounds[] = [
  // ================= GROUND FLOOR (Floor 0) — calibrated from as-built plans =================
  {
    id: 'living01',
    name: 'Living 01 (Main Lounge)',
    arabicName: 'ليفنج 01 الرئيسية',
    floor: 0,
    minX: -8.2,
    maxX: -3.9,
    minZ: -8.45,
    maxZ: -0.25,
    cameraPreset: { pos: [-4.9, 2.3, -2.2], lookAt: [-8.6, 1.2, -5.6] },
    walkSpawn: [-4.6, 0, -2.8],
  },
  {
    id: 'living02',
    name: 'Living 02 (Reception)',
    arabicName: 'ليفنج 02 الاستقبال',
    floor: 0,
    minX: -3.9,
    maxX: 3.99,
    minZ: -8.45,
    maxZ: -3.45,
    cameraPreset: { pos: [-0.4, 2.3, -3.0], lookAt: [-0.4, 1.1, -7.2] },
    walkSpawn: [0.4, 0, -2.9],
  },
  {
    id: 'dining',
    name: 'Formal Dining',
    arabicName: 'غرفة الطعام',
    floor: 0,
    minX: 3.99,
    maxX: 7.8,
    minZ: -8.45,
    maxZ: -3.45,
    cameraPreset: { pos: [4.4, 2.3, -3.6], lookAt: [6.2, 1.1, -5.9] },
    walkSpawn: [7.1, 0, -4.1],
  },
  {
    id: 'outdoor_cinema',
    name: 'Poolside Outdoor Cinema',
    arabicName: 'السينما الخارجية أمام المسبح',
    floor: 0,
    minX: -5.8,
    maxX: 3.8,
    minZ: -21.8,
    maxZ: -15.8,
    cameraPreset: { pos: [-1.0, 2.8, -10.4], lookAt: [-1.0, 1.8, -21.2] },
    walkSpawn: [-1.0, 0, -16.0],
  },
  {
    id: 'foyer',
    name: 'Main Foyer & Elevator',
    arabicName: 'المدخل والمصعد',
    floor: 0,
    minX: -0.95,
    maxX: 1.73,
    minZ: 0.19,
    maxZ: 4.96,
    cameraPreset: { pos: [0.4, 2.4, 4.5], lookAt: [0.4, 1.5, -1.0] },
    walkSpawn: [0.65, 0, 3.9],
  },
  {
    id: 'breakfast',
    name: 'Breakfast Nook',
    arabicName: 'ركن الإفطار',
    floor: 0,
    minX: 4.35,
    maxX: 7.8,
    minZ: -0.5,
    maxZ: 0.19,
    cameraPreset: { pos: [5.1, 2.2, -0.7], lookAt: [6.2, 1.0, -2.7] },
    walkSpawn: [5.9, 0, -0.1],
  },
  {
    id: 'kitchen',
    name: 'Show Kitchen & Island',
    arabicName: 'المطبخ والجزيرة',
    floor: 0,
    minX: 4.35,
    maxX: 7.8,
    minZ: -3.45,
    maxZ: -0.5,
    cameraPreset: { pos: [5.1, 2.3, -0.9], lookAt: [6.0, 1.0, -2.0] },
    walkSpawn: [5.65, 0, -0.8],
  },
  {
    id: 'guest_bed',
    name: 'Guest Bedroom',
    arabicName: 'غرفة الضيوف',
    floor: 0,
    minX: -7.9,
    maxX: -3.75,
    minZ: -0.09,
    maxZ: 4.2,
    cameraPreset: { pos: [-5.4, 2.3, 3.9], lookAt: [-7.4, 1.0, 2.4] },
    walkSpawn: [-5.75, 0, 3.8],
  },
  {
    id: 'guest_bath',
    name: 'Guest Bath & Powder',
    arabicName: 'حمام الضيوف',
    floor: 0,
    minX: -5.46,
    maxX: -1.09,
    minZ: 1.95,
    maxZ: 4.85,
    cameraPreset: { pos: [-2.9, 2.2, 2.25], lookAt: [-1.4, 1.05, 3.15] },
    walkSpawn: [-2.85, 0, 2.35],
  },
  {
    id: 'staff_wing',
    name: 'Service, KNX Elec & Staff',
    arabicName: 'غرفة الكهرباء والخدمات',
    floor: 0,
    minX: 1.73,
    maxX: 8.0,
    minZ: 0.19,
    maxZ: 9.25,
    cameraPreset: { pos: [3.35, 2.0, 3.1], lookAt: [2.45, 1.25, 4.55] },
    walkSpawn: [3.35, 0, 3.1],
  },

  // ================= FIRST FLOOR (Floor 1) — aligned to as-built FF plan =================
  {
    id: 'upper_hall',
    name: 'Upper Gallery & Stairs',
    arabicName: 'البهو العلوي والسلم والمصعد',
    floor: 1,
    minX: -3.4,
    maxX: 4.06,
    minZ: -3.45,
    maxZ: 0.3,
    cameraPreset: { pos: [-1.9, 6.15, -2.75], lookAt: [2.8, 4.7, -1.35] },
    walkSpawn: [-1.6, FLOOR_HEIGHT, -2.5],
  },
  {
    id: 'alessandro_bed',
    name: "Alessandro's Suite & Bath",
    arabicName: 'جناح أليساندرو والحمام والملابس',
    floor: 1,
    // Main bedroom + NW dressing/bath wing (detectRoomAtPosition covers the NW wing extension)
    minX: -3.98,
    maxX: -0.2,
    minZ: -8.45,
    maxZ: -3.65,
    cameraPreset: { pos: [-0.55, 6.15, -3.85], lookAt: [-3.0, 4.6, -6.85] },
    walkSpawn: [-1.45, FLOOR_HEIGHT, -4.3],
  },
  {
    id: 'family_living',
    name: 'Family Living & North Balcony',
    arabicName: 'صالة المعيشة العلوية والبلكونة',
    floor: 1,
    // Open living zone (balcony detected separately in detectRoomAtPosition)
    minX: -0.2,
    maxX: 4.06,
    minZ: -8.45,
    maxZ: -3.58,
    cameraPreset: { pos: [3.55, 6.15, -3.95], lookAt: [0.25, 4.6, -7.35] },
    walkSpawn: [1.4, FLOOR_HEIGHT, -4.35],
  },
  {
    id: 'master_bed',
    name: 'Master Bedroom Suite',
    arabicName: 'غرفة النوم الرئيسية',
    floor: 1,
    minX: 4.06,
    maxX: 7.87,
    minZ: -6.77,
    maxZ: 0.8,
    cameraPreset: { pos: [6.3, 6.2, 0.35], lookAt: [6.15, 4.85, -5.1] },
    walkSpawn: [6.0, FLOOR_HEIGHT, -3.25],
  },
  {
    id: 'master_bath',
    name: 'Master Dressing & Spa Bath',
    arabicName: 'الملابس والحمام الرئيسي',
    floor: 1,
    minX: 4.42,
    maxX: 7.73,
    minZ: 0.88,
    maxZ: 4.2,
    cameraPreset: { pos: [4.75, 6.15, 3.95], lookAt: [7.45, 4.2, 1.05] },
    walkSpawn: [5.25, FLOOR_HEIGHT, 1.35],
  },
  {
    id: 'rossella_bed',
    name: "Rossella's Suite",
    arabicName: 'جناح روسيلا',
    floor: 1,
    minX: -7.7,
    maxX: -3.7,
    minZ: -3.05,
    maxZ: 2.5,
    cameraPreset: { pos: [-4.4, 6.1, -2.4], lookAt: [-7.2, 4.8, 0.8] },
    walkSpawn: [-4.35, FLOOR_HEIGHT, -2.2],
  },
  {
    id: 'rebecca_bed',
    name: "Rebecca's Suite & Bath",
    arabicName: 'جناح ريبيكا والحمام والبلكونة',
    floor: 1,
    minX: -3.35,
    maxX: 4.17,
    minZ: 0.3,
    maxZ: 4.45,
    cameraPreset: { pos: [-3.05, 7.15, 0.65], lookAt: [-1.6, 4.3, 3.35] },
    walkSpawn: [-1.7, FLOOR_HEIGHT, 0.73],
  },
];

function makeRoomState(overrides: Partial<RoomKnxState> = {}): RoomKnxState {
  return {
    lightOn: true,
    dimmer: 82,
    coveLedOn: true,
    colorTemp: 3200,
    curtainOpen: 75,
    hasCurtain: false,
    tvOn: false,
    tvChannel: 0,
    hasTv: false,
    hvacOn: true,
    targetTemp: 22,
    hasHvac: false,
    doorLocked: false,
    doorOpen: false,
    hasLock: false,
    motionDetected: false,
    airQualityPpm: 420,
    alexaActive: false,
    hasAlexa: false,
    ...overrides,
  };
}

export function createInitialKnxState(): GlobalKnxState {
  return {
    timeOfDay: 'dusk',
    activeScene: 'welcome',
    autoPresenceLighting: true,
    elevatorFloor: 0,
    elevatorMoving: false,
    elevatorDoorsOpen: false,
    gasWaterAlert: false,
    gasValveShut: false,
    outdoorCinemaOn: false,
    outdoorHetafeOn: true,
    poolWaterTemp: 27,
    poolTargetTemp: 27,
    poolHeaterOn: false,
    rooms: {
      living01: makeRoomState({ lightOn: false, coveLedOn: false, hasCurtain: true, hasTv: true, tvOn: false, hasHvac: true, hasAlexa: true, dimmer: 82 }),
      living02: makeRoomState({ lightOn: false, coveLedOn: true, hasCurtain: true, hasAlexa: true, dimmer: 55, airQualityPpm: 410 }),
      dining: makeRoomState({ lightOn: false, coveLedOn: false, hasCurtain: true, hasHvac: true, hasAlexa: true, dimmer: 80 }),
      outdoor_cinema: makeRoomState({ lightOn: false, coveLedOn: false, hasTv: true, tvOn: false, dimmer: 70 }),
      foyer: makeRoomState({ lightOn: true, coveLedOn: true, hasLock: true, doorLocked: true, doorOpen: false, hasAlexa: true, dimmer: 82 }),
      breakfast: makeRoomState({ lightOn: false, coveLedOn: false, hasAlexa: true, dimmer: 75 }),
      kitchen: makeRoomState({ lightOn: false, coveLedOn: false, hasCurtain: true, hasHvac: true, hasLock: true, dimmer: 90 }),
      guest_bed: makeRoomState({ lightOn: false, coveLedOn: false, hasCurtain: true, hasTv: true, hasHvac: true, hasLock: true, hasAlexa: true, dimmer: 68 }),
      guest_bath: makeRoomState({ lightOn: false, coveLedOn: false, hasLock: true, dimmer: 72 }),
      staff_wing: makeRoomState({ lightOn: false, coveLedOn: false, dimmer: 65 }),
      upper_hall: makeRoomState({ lightOn: false, coveLedOn: true, hasAlexa: true, dimmer: 45 }),
      alessandro_bed: makeRoomState({ lightOn: false, coveLedOn: false, hasCurtain: true, hasTv: true, hasHvac: true, hasLock: true, hasAlexa: true, dimmer: 72 }),
      family_living: makeRoomState({ lightOn: false, coveLedOn: false, hasCurtain: true, hasTv: true, tvOn: false, hasHvac: true, hasLock: false, hasAlexa: true, dimmer: 80 }),
      master_bed: makeRoomState({ lightOn: false, coveLedOn: false, hasCurtain: true, hasTv: true, hasHvac: true, hasLock: true, hasAlexa: true, dimmer: 70 }),
      master_bath: makeRoomState({ lightOn: false, coveLedOn: false, hasCurtain: true, hasHvac: true, hasLock: true, hasAlexa: true, dimmer: 75 }),
      rossella_bed: makeRoomState({ lightOn: false, coveLedOn: false, hasCurtain: true, hasTv: true, hasHvac: true, hasLock: true, dimmer: 72, airQualityPpm: 395 }),
      rebecca_bed: makeRoomState({ lightOn: false, coveLedOn: false, hasCurtain: true, hasTv: true, hasHvac: true, hasLock: true, hasAlexa: true, dimmer: 70 }),
    },
  };
}

export interface KnxSceneDefinition {
  id: KnxSceneId;
  name: string;
  subtitle: string;
  apply: (prev: GlobalKnxState) => GlobalKnxState;
}

export const KNX_SCENES: KnxSceneDefinition[] = [
  {
    id: 'welcome',
    name: 'Realistic Entry (PIR)',
    subtitle: 'Foyer & reception accent lit; rooms wake as you walk in',
    apply: (prev) => {
      const next = structuredClone(prev);
      next.activeScene = 'welcome';
      next.timeOfDay = 'dusk';
      next.autoPresenceLighting = true;
      next.outdoorCinemaOn = false;
      next.outdoorHetafeOn = true;
      (Object.keys(next.rooms) as RoomId[]).forEach((rid) => {
        const r = next.rooms[rid];
        r.lightOn = rid === 'foyer';
        r.coveLedOn = rid === 'foyer' || rid === 'living02' || rid === 'upper_hall';
        r.dimmer = rid === 'foyer' ? 82 : rid === 'living02' ? 55 : 75;
        r.colorTemp = 3100;
        if (r.hasCurtain) r.curtainOpen = 80;
        if (r.hasLock) r.doorLocked = false;
        if (r.hasTv) r.tvOn = false;
      });
      return next;
    },
  },
  {
    id: 'showcase',
    name: 'Full Villa Showcase',
    subtitle: 'All architectural lights, coves & TVs ON for tour',
    apply: (prev) => {
      const next = structuredClone(prev);
      next.activeScene = 'showcase';
      next.timeOfDay = 'dusk';
      next.autoPresenceLighting = false;
      next.outdoorCinemaOn = true;
      next.outdoorHetafeOn = true;
      (Object.keys(next.rooms) as RoomId[]).forEach((rid) => {
        const r = next.rooms[rid];
        r.lightOn = true;
        r.coveLedOn = true;
        r.dimmer = 85;
        r.colorTemp = 3100;
        if (r.hasCurtain) r.curtainOpen = 85;
        if (r.hasLock) r.doorLocked = false;
        if (r.hasTv) r.tvOn = rid === 'living01' || rid === 'family_living' || rid === 'outdoor_cinema';
      });
      return next;
    },
  },
  {
    id: 'morning',
    name: 'Good Morning',
    subtitle: 'Daylight, 100% open curtains & crisp 5200K',
    apply: (prev) => {
      const next = structuredClone(prev);
      next.activeScene = 'morning';
      next.timeOfDay = 'day';
      next.autoPresenceLighting = false;
      next.outdoorCinemaOn = false;
      next.outdoorHetafeOn = false;
      (Object.keys(next.rooms) as RoomId[]).forEach((rid) => {
        const r = next.rooms[rid];
        r.lightOn = rid === 'kitchen' || rid === 'foyer' || rid === 'master_bath';
        r.coveLedOn = false;
        r.dimmer = 55;
        r.colorTemp = 5200;
        if (r.hasCurtain) r.curtainOpen = 100;
        if (r.hasTv) r.tvOn = false;
        if (r.hasHvac) r.targetTemp = 23;
      });
      return next;
    },
  },
  {
    id: 'cinema',
    name: 'Cinema Night',
    subtitle: 'Blackout drapes, 18% cove glow, TVs & Outdoor Cinema',
    apply: (prev) => {
      const next = structuredClone(prev);
      next.activeScene = 'cinema';
      next.timeOfDay = 'night';
      next.autoPresenceLighting = false;
      next.outdoorCinemaOn = true;
      next.outdoorHetafeOn = true;
      (Object.keys(next.rooms) as RoomId[]).forEach((rid) => {
        const r = next.rooms[rid];
        r.lightOn = false;
        r.coveLedOn = rid === 'living01' || rid === 'living02' || rid === 'family_living';
        r.dimmer = 20;
        r.colorTemp = 2700;
        if (r.hasCurtain) r.curtainOpen = 0;
        if (r.hasTv) r.tvOn = rid === 'living01' || rid === 'family_living' || rid === 'outdoor_cinema';
      });
      return next;
    },
  },
  {
    id: 'dinner',
    name: 'Gala Dinner',
    subtitle: 'Dining & Living 02 highlight, warm 2800K',
    apply: (prev) => {
      const next = structuredClone(prev);
      next.activeScene = 'dinner';
      next.timeOfDay = 'night';
      next.autoPresenceLighting = false;
      next.outdoorCinemaOn = false;
      next.outdoorHetafeOn = true;
      (Object.keys(next.rooms) as RoomId[]).forEach((rid) => {
        const r = next.rooms[rid];
        const isSocial = ['dining', 'living02', 'living01', 'foyer', 'kitchen', 'breakfast'].includes(rid);
        r.lightOn = isSocial;
        r.coveLedOn = isSocial;
        r.dimmer = rid === 'dining' ? 95 : isSocial ? 70 : 0;
        r.colorTemp = 2800;
        if (r.hasCurtain) r.curtainOpen = 35;
        if (r.hasTv) r.tvOn = false;
      });
      return next;
    },
  },
  {
    id: 'away',
    name: 'Away / Security',
    subtitle: 'All locks engaged, all lights OFF, Eco HVAC 26°C',
    apply: (prev) => {
      const next = structuredClone(prev);
      next.activeScene = 'away';
      next.timeOfDay = 'night';
      next.autoPresenceLighting = false;
      next.outdoorCinemaOn = false;
      next.outdoorHetafeOn = false;
      (Object.keys(next.rooms) as RoomId[]).forEach((rid) => {
        const r = next.rooms[rid];
        r.lightOn = false;
        r.coveLedOn = false;
        r.dimmer = 0;
        if (r.hasCurtain) r.curtainOpen = 0;
        if (r.hasTv) r.tvOn = false;
        if (r.hasLock) {
          r.doorLocked = true;
          r.doorOpen = false;
        }
        if (r.hasHvac) r.targetTemp = 26;
      });
      return next;
    },
  },
  {
    id: 'night',
    name: 'Good Night',
    subtitle: 'Villa dark for sleep, subtle night-path LEDs only',
    apply: (prev) => {
      const next = structuredClone(prev);
      next.activeScene = 'night';
      next.timeOfDay = 'night';
      next.autoPresenceLighting = false;
      next.outdoorCinemaOn = false;
      next.outdoorHetafeOn = false;
      (Object.keys(next.rooms) as RoomId[]).forEach((rid) => {
        const r = next.rooms[rid];
        r.lightOn = false;
        r.coveLedOn = rid === 'upper_hall' || rid === 'master_bath';
        r.dimmer = r.coveLedOn ? 14 : 0;
        r.colorTemp = 2700;
        if (r.hasCurtain) r.curtainOpen = 0;
        if (r.hasTv) r.tvOn = false;
        if (r.hasLock) r.doorLocked = rid === 'foyer';
        if (r.hasHvac) r.targetTemp = 21;
      });
      return next;
    },
  },
];

export function detectRoomAtPosition(x: number, y: number, z: number): RoomBounds | null {
  const floor: 0 | 1 = y >= 2.2 ? 1 : 0;
  const find = (id: RoomId) => ROOM_BOUNDS.find((r) => r.id === id) ?? null;

  if (floor === 0) {
    // Open-plan south extension of Living 02 wrapping the stairwell front
    if (x >= -3.75 && x <= 4.05 && z >= -3.45 && z < 0.19) {
      if (x < 4.3) return find('living02');
    }
    // Guest suite vestibule + guest corridor
    if (x >= -3.75 && x < -1.09 && z >= 0.19 && z <= 4.85) {
      if (x < -3.3) return find('guest_bed');
      return find('guest_bath');
    }
  }

  if (floor === 1) {
    // Alessandro's NW dressing & bath wing (west of bedroom box, down to shared wall Z=5.335)
    if (x >= -7.9 && x < -3.98 && z >= -6.8 && z <= -3.1) {
      return find('alessandro_bed');
    }
    // Family Living north balcony (outside the living room box)
    if (x >= -0.8 && x <= 3.85 && z >= -10.4 && z < -8.4) {
      return find('family_living');
    }
    // Rossella suite vestibule (west of lift-lobby door at X=5.78)
    if (x >= -3.6 && x <= -2.42 && z >= -3.1 && z <= -1.4) {
      return find('rossella_bed');
    }
    // Rossella open-air loggia recess deck
    if (x >= -6.5 && x <= -3.5 && z > 2.5 && z <= 3.97) {
      return find('rossella_bed');
    }
    // Stairwell / lift lobby always belongs to upper hall
    if (x >= 1.74 && x <= 4.06 && z >= -3.45 && z <= 0.25) {
      return find('upper_hall');
    }
  }

  for (const room of ROOM_BOUNDS) {
    if (
      room.floor === floor &&
      x >= room.minX &&
      x <= room.maxX &&
      z >= room.minZ &&
      z <= room.maxZ
    ) {
      return room;
    }
  }
  return null;
}

export function getAlexaCommandsForRoom(
  roomId: RoomId,
  roomState: RoomKnxState
): AlexaCommand[] {
  const cmds: AlexaCommand[] = [
    {
      id: `${roomId}-bright`,
      phrase: 'Alexa, turn lights to 100%',
      arabicLabel: 'تشغيل إضاءة الغرفة بالكامل',
      englishLabel: 'Turn room lights fully ON',
      effect: 'room_bright',
    },
    {
      id: `${roomId}-dim`,
      phrase: 'Alexa, dim room lighting',
      arabicLabel: 'إضاءة هادئة (Cove Dim)',
      englishLabel: 'Soft dim lighting (Cove Dim)',
      effect: 'room_dim',
    },
    {
      id: `${roomId}-off`,
      phrase: 'Alexa, turn off room lights',
      arabicLabel: 'إطفاء إضاءة الغرفة',
      englishLabel: 'Turn room lights OFF',
      effect: 'room_off',
    },
  ];

  if (roomState.hasCurtain) {
    cmds.push(
      {
        id: `${roomId}-copen`,
        phrase: 'Alexa, open shutters & curtains',
        arabicLabel: 'فتح الشاترات والستائر',
        englishLabel: 'Open shutters & curtains',
        effect: 'curtains_open',
      },
      {
        id: `${roomId}-cclose`,
        phrase: 'Alexa, close shutters',
        arabicLabel: 'إغلاق الشاترات والستائر',
        englishLabel: 'Close shutters & curtains',
        effect: 'curtains_close',
      }
    );
  }

  if (roomState.hasTv) {
    cmds.push({
      id: `${roomId}-tv`,
      phrase: `Alexa, turn ${roomState.tvOn ? 'off' : 'on'} the TV`,
      arabicLabel: roomState.tvOn ? 'إغلاق التليفزيون' : 'تشغيل التليفزيون',
      englishLabel: roomState.tvOn ? 'Turn the TV OFF' : 'Turn the TV ON',
      effect: 'tv_toggle',
    });
  }

  if (roomState.hasHvac) {
    cmds.push({
      id: `${roomId}-hvac`,
      phrase: 'Alexa, cool AC to 21°C',
      arabicLabel: 'تبريد التكييف لـ 21°C',
      englishLabel: 'Cool AC to 21°C',
      effect: 'hvac_cool',
    });
  }

  if (roomState.hasLock) {
    cmds.push({
      id: `${roomId}-lock`,
      phrase: 'Alexa, unlock & open door',
      arabicLabel: 'فتح القفل والباب الذكي',
      englishLabel: 'Unlock & open smart door',
      effect: 'door_unlock',
    });
  }

  if (roomId === 'kitchen') {
    cmds.push({
      id: 'kitchen-sensor',
      phrase: 'Alexa, check gas & water sensors',
      arabicLabel: 'فحص حساسات الغاز والمياه',
      englishLabel: 'Check gas & water sensors',
      effect: 'check_sensors',
    });
  }

  if (roomId === 'living01' || roomId === 'family_living' || roomId === 'outdoor_cinema') {
    cmds.push({
      id: 'scene-cinema',
      phrase: 'Alexa, activate Cinema Night',
      arabicLabel: 'تشغيل مود السينما',
      englishLabel: 'Activate Cinema Night',
      effect: 'scene_cinema',
    });
  } else if (roomId.includes('bed')) {
    cmds.push({
      id: 'scene-night',
      phrase: 'Alexa, Good Night mode',
      arabicLabel: 'وضع النوم (Good Night)',
      englishLabel: 'Good Night mode',
      effect: 'scene_night',
    });
  } else {
    cmds.push({
      id: 'scene-welcome',
      phrase: 'Alexa, Welcome Home scene',
      arabicLabel: 'مشهد الترحيب (Welcome)',
      englishLabel: 'Welcome Home scene',
      effect: 'scene_welcome',
    });
  }

  // Always include Elevator voice commands anywhere in the villa!
  cmds.push(
    {
      id: 'elev-up',
      phrase: 'Alexa, send elevator to 1st Floor',
      arabicLabel: 'إرسال الأسانسير للدور الأول',
      englishLabel: 'Send elevator to 1st Floor',
      effect: 'elevator_1f',
    },
    {
      id: 'elev-down',
      phrase: 'Alexa, call elevator to Ground Floor',
      arabicLabel: 'استدعاء الأسانسير للدور الأرضي',
      englishLabel: 'Call elevator to Ground Floor',
      effect: 'elevator_gf',
    }
  );

  return cmds;
}

