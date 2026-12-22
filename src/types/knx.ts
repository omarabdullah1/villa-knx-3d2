export type FloorLevel = 0 | 1;

export type FloorViewMode = 'both' | 'ground' | 'first';

export type CameraControlMode = 'walk' | 'orbit';

export type TimeOfDay = 'day' | 'dusk' | 'night';

export type KnxSceneId =
  | 'welcome'
  | 'showcase'
  | 'morning'
  | 'cinema'
  | 'dinner'
  | 'away'
  | 'night';

export type RoomId =
  | 'living01'
  | 'living02'
  | 'dining'
  | 'foyer'
  | 'kitchen'
  | 'breakfast'
  | 'guest_bed'
  | 'guest_bath'
  | 'staff_wing'
  | 'outdoor_cinema'
  | 'family_living'
  | 'master_bed'
  | 'master_bath'
  | 'rossella_bed'
  | 'rebecca_bed'
  | 'alessandro_bed'
  | 'upper_hall';

export interface RoomBounds {
  id: RoomId;
  name: string;
  arabicName: string;
  floor: FloorLevel;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  cameraPreset: {
    pos: [number, number, number];
    lookAt: [number, number, number];
  };
  walkSpawn: [number, number, number];
}

export interface RoomKnxState {
  lightOn: boolean;
  dimmer: number; // 0..100
  coveLedOn: boolean;
  colorTemp: number; // 2700 (warm) .. 6000 (cool)
  curtainOpen: number; // 0 (closed) .. 100 (open)
  hasCurtain: boolean;
  tvOn: boolean;
  tvChannel: number;
  hasTv: boolean;
  hvacOn: boolean;
  targetTemp: number; // 18..28 C
  hasHvac: boolean;
  doorLocked: boolean;
  doorOpen: boolean;
  hasLock: boolean;
  motionDetected: boolean;
  airQualityPpm: number; // CO2 ppm
  alexaActive: boolean;
  hasAlexa: boolean;
}

export interface GlobalKnxState {
  timeOfDay: TimeOfDay;
  activeScene: KnxSceneId | null;
  autoPresenceLighting: boolean;
  elevatorFloor: FloorLevel;
  elevatorMoving: boolean;
  elevatorDoorsOpen: boolean;
  gasWaterAlert: boolean;
  gasValveShut: boolean;
  outdoorCinemaOn: boolean;
  outdoorHetafeOn: boolean;
  poolWaterTemp: number; // current pool water temperature in °C
  poolTargetTemp: number; // heat pump setpoint in °C (18..34)
  poolHeaterOn: boolean;
  rooms: Record<RoomId, RoomKnxState>;
}

export interface KnxEventLog {
  id: number;
  timestamp: string;
  groupAddress: string;
  room: string;
  action: string;
}

export interface HoveredInteractable {
  id: string;
  type:
    | 'switch'
    | 'knx_panel'
    | 'hvac_dial'
    | 'face_id'
    | 'tv'
    | 'curtain'
    | 'door'
    | 'elevator_call'
    | 'elevator_cabin'
    | 'alexa'
    | 'sensor'
    | 'pool';
  roomId: RoomId;
  label: string;
  sublabel: string;
}

export interface AlexaCommand {
  id: string;
  phrase: string;
  arabicLabel: string;
  englishLabel?: string;
  effect:
    | 'room_bright'
    | 'room_dim'
    | 'room_off'
    | 'curtains_open'
    | 'curtains_close'
    | 'tv_toggle'
    | 'hvac_cool'
    | 'scene_cinema'
    | 'scene_welcome'
    | 'scene_night'
    | 'scene_away'
    | 'scene_morning'
    | 'door_unlock'
    | 'door_lock'
    | 'elevator_gf'
    | 'elevator_1f'
    | 'check_sensors'
    | 'pool_temp'
    | 'pool_heater_on'
    | 'pool_heater_off'
    | 'pool_status';
  targetTemp?: number;
  desiredOn?: boolean;
  poolTemp?: number;
  /** 'villa' applies the command to the whole villa; omitted/'room' targets one room. */
  scope?: 'room' | 'villa';
}
