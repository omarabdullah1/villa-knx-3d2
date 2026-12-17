import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bath,
  Blinds,
  BookOpen,
  Camera,
  ChevronDown,
  ChevronUp,
  Compass,
  DoorOpen,
  Eye,
  Flame,
  Footprints,
  Home,
  Lamp,
  Layers,
  Lightbulb,
  Lock,
  LogIn,
  LogOut,
  Mic,
  Monitor,
  Moon,
  Power,
  Radio,
  ScanFace,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sun,
  Sunset,
  Thermometer,
  Tv,
  Unlock,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { KNX_SCENES, ROOM_BOUNDS, getAlexaCommandsForRoom } from '../data/villaLayout';
import type { ActiveOverlay } from '../App';
import {
  AlexaCommand,
  CameraControlMode,
  FloorLevel,
  FloorViewMode,
  GlobalKnxState,
  HoveredInteractable,
  KnxEventLog,
  KnxSceneId,
  RoomId,
  RoomKnxState,
  TimeOfDay,
} from '../types/knx';

interface KnxHudProps {
  knx: GlobalKnxState;
  controlMode: CameraControlMode;
  floorView: FloorViewMode;
  activeRoomId: RoomId;
  playerFloor: FloorLevel;
  hoveredItem: HoveredInteractable | null;
  knxLogs: KnxEventLog[];
  audioEnabled: boolean;
  dockCollapsed: boolean;
  activeOverlay: ActiveOverlay;
  onCloseOverlay: () => void;
  onOpenOverlay: (overlay: ActiveOverlay) => void;
  onExecuteAlexaCommand: (roomId: RoomId, cmd: AlexaCommand) => void;
  onSwitchCameraView: (
    roomId: RoomId,
    viewKind: 'walk_room' | 'orbit_floor' | 'orbit_overview'
  ) => void;
  onToggleDock: () => void;
  onToggleAudio: () => void;
  onChangeControlMode: (mode: CameraControlMode) => void;
  onChangeFloorView: (view: FloorViewMode) => void;
  onSelectRoom: (roomId: RoomId) => void;
  onUpdateRoom: (roomId: RoomId, patch: Partial<RoomKnxState>, logAction?: string) => void;
  onTriggerScene: (sceneId: KnxSceneId) => void;
  onSetTimeOfDay: (tod: TimeOfDay) => void;
  onToggleAutoPresence: () => void;
  onToggleElevatorFloor: (targetFloor: FloorLevel) => void;
  onToggleElevatorDoors: () => void;
  onToggleOutdoorCinema: () => void;
  onToggleOutdoorHetafe: () => void;
  onTriggerLeakTest: () => void;
  onVirtualMove: (x: number, z: number) => void;
  onTurnStep: (dyaw: number) => void;
}

type DockTab = 'room' | 'scenes' | 'navigate' | 'automation';

export const KnxHud: React.FC<KnxHudProps> = ({
  knx,
  controlMode,
  floorView,
  activeRoomId,
  playerFloor,
  hoveredItem,
  knxLogs,
  audioEnabled,
  dockCollapsed,
  activeOverlay,
  onCloseOverlay,
  onOpenOverlay,
  onExecuteAlexaCommand,
  onSwitchCameraView,
  onToggleDock,
  onToggleAudio,
  onChangeControlMode,
  onChangeFloorView,
  onSelectRoom,
  onUpdateRoom,
  onTriggerScene,
  onSetTimeOfDay,
  onToggleAutoPresence,
  onToggleElevatorFloor,
  onToggleElevatorDoors,
  onToggleOutdoorCinema,
  onToggleOutdoorHetafe,
  onTriggerLeakTest,
  onVirtualMove,
  onTurnStep,
}) => {
  const [tab, setTab] = useState<DockTab>('room');
  const [showWalkPad, setShowWalkPad] = useState(false);
  const [lastAlexaExecuted, setLastAlexaExecuted] = useState<string | null>(null);
  const [faceScanStatus, setFaceScanStatus] = useState<'idle' | 'scanning' | 'verified'>('idle');
  const [selectedProfile, setSelectedProfile] = useState<string>('Owner · Master');

  const activeRoom = ROOM_BOUNDS.find((r) => r.id === activeRoomId) ?? ROOM_BOUNDS[0];
  const roomState = knx.rooms[activeRoomId];

  const groundRooms = ROOM_BOUNDS.filter((r) => r.floor === 0);
  const firstRooms = ROOM_BOUNDS.filter((r) => r.floor === 1);

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4">
      {/* TOP BAR: Compact Left Architectural Spec + Mode Switch (Zero Side Clutter) */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div
          className="pointer-events-auto flex flex-wrap items-center gap-3 rounded-xl border border-white/10 px-4 py-2.5 shadow-xl"
          style={{ backgroundColor: 'rgba(12, 14, 19, 0.90)' }}
        >
          <div className="flex flex-col">
            <span className="text-sm font-semibold tracking-tight text-zinc-100 whitespace-nowrap">
              Villa KNX 3D
            </span>
            <div className="flex items-center gap-1.5 text-xs text-zinc-400 whitespace-nowrap">
              <span>{activeRoom.name}</span>
              <span aria-hidden="true">·</span>
              <span className="text-amber-400/90">{activeRoom.arabicName}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {playerFloor === 0 ? 'GF' : '1F'}
              </span>
            </div>
          </div>

          <div className="h-7 w-px bg-white/10 hidden sm:block" />

          {/* Camera Control Mode Switch */}
          <div className="flex items-center gap-1 rounded-lg bg-zinc-900 p-1 border border-white/5">
            <button
              type="button"
              onClick={() => onChangeControlMode('walk')}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                controlMode === 'walk'
                  ? 'bg-amber-500 text-zinc-950'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              <Footprints className="h-3.5 w-3.5" />
              Walk Inside
            </button>
            <button
              type="button"
              onClick={() => onChangeControlMode('orbit')}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                controlMode === 'orbit'
                  ? 'bg-amber-500 text-zinc-950'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              <Compass className="h-3.5 w-3.5" />
              3D Cutaway
            </button>
          </div>

          {/* Floor Cutaway selector (visible in 3D Orbit mode) */}
          {controlMode === 'orbit' && (
            <div className="flex items-center gap-1 rounded-lg bg-zinc-900 p-1 border border-white/5">
              {(
                [
                  ['both', 'All'],
                  ['ground', 'Ground Floor'],
                  ['first', 'First Floor'],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => onChangeFloorView(val)}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    floorView === val
                      ? 'bg-zinc-700 text-white'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          {controlMode === 'walk' && (
            <button
              type="button"
              onClick={() => setShowWalkPad((v) => !v)}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showWalkPad
                  ? 'border-amber-500/60 bg-amber-500/15 text-amber-300'
                  : 'border-white/10 bg-zinc-900 text-zinc-300 hover:text-white'
              }`}
            >
              Touch Pad
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              onTriggerScene(knx.activeScene === 'showcase' ? 'welcome' : 'showcase')
            }
            title="Switch between Realistic PIR Entry and All Lights ON"
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              knx.activeScene === 'showcase'
                ? 'border-amber-400/60 bg-amber-500/20 text-amber-200'
                : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
            }`}
          >
            <Lightbulb className="h-3.5 w-3.5" />
            {knx.activeScene === 'showcase' ? 'All Lights ON' : 'Realistic PIR'}
          </button>

          <button
            type="button"
            onClick={onToggleAudio}
            title={audioEnabled ? 'Mute KNX Sound' : 'Enable KNX Sound'}
            className="rounded-lg border border-white/10 bg-zinc-900 p-2 text-zinc-300 hover:text-white transition-colors cursor-pointer"
          >
            {audioEnabled ? (
              <Volume2 className="h-3.5 w-3.5" />
            ) : (
              <VolumeX className="h-3.5 w-3.5 text-zinc-500" />
            )}
          </button>
        </div>

        {/* Leak / Gas Alert Banner (only shown when triggered) */}
        {knx.gasWaterAlert && (
          <div
            className="pointer-events-auto flex items-center gap-3 rounded-xl border border-red-500/50 px-4 py-2.5 text-xs text-red-100 shadow-xl"
            style={{ backgroundColor: 'rgba(127, 29, 29, 0.92)' }}
          >
            <ShieldAlert className="h-4 w-4 text-red-300 shrink-0" />
            <div>
              <p className="font-semibold">Kitchen Gas & Water Sensor Alert</p>
              <p className="text-red-200/80">
                Main KNX solenoid valve automatically shut off
              </p>
            </div>
            <button
              type="button"
              onClick={onTriggerLeakTest}
              className="rounded-md bg-white/15 px-2.5 py-1 font-medium hover:bg-white/25 cursor-pointer whitespace-nowrap"
            >
              Reset Valve
            </button>
          </div>
        )}
      </div>

      {/* Subtle Center Reticle in Walk Mode + Optional Touch D-Pad */}
      {controlMode === 'walk' && (
        <div className="pointer-events-none fixed inset-0 flex items-center justify-center">
          <div
            className={`h-1.5 w-1.5 rounded-full transition-transform ${
              hoveredItem ? 'scale-150 bg-amber-400' : 'bg-white/45'
            }`}
          />
        </div>
      )}

      {controlMode === 'walk' && showWalkPad && (
        <div
          className="pointer-events-auto fixed bottom-36 right-5 flex flex-col items-center gap-1.5 rounded-xl border border-white/10 p-2.5"
          style={{ backgroundColor: 'rgba(12, 14, 19, 0.90)' }}
        >
          <button
            type="button"
            onPointerDown={() => onVirtualMove(0, 1)}
            onPointerUp={() => onVirtualMove(0, 0)}
            onPointerLeave={() => onVirtualMove(0, 0)}
            className="rounded-lg bg-zinc-800 p-2.5 text-zinc-200 active:bg-amber-500 active:text-zinc-950 cursor-pointer"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onPointerDown={() => onTurnStep(0.35)}
              className="rounded-lg bg-zinc-800 p-2.5 text-zinc-200 active:bg-amber-500 active:text-zinc-950 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onPointerDown={() => onVirtualMove(0, -1)}
              onPointerUp={() => onVirtualMove(0, 0)}
              onPointerLeave={() => onVirtualMove(0, 0)}
              className="rounded-lg bg-zinc-800 p-2.5 text-zinc-200 active:bg-amber-500 active:text-zinc-950 cursor-pointer"
            >
              <ArrowDown className="h-4 w-4" />
            </button>
            <button
              type="button"
              onPointerDown={() => onTurnStep(-0.35)}
              className="rounded-lg bg-zinc-800 p-2.5 text-zinc-200 active:bg-amber-500 active:text-zinc-950 cursor-pointer"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
          <span className="text-[11px] text-zinc-400">WASD + Drag Look</span>
        </div>
      )}

      {/* INTERACTIVE IN-WORLD OVERLAY PANEL (Wall KNX Screen / Rotary AC Dial / Alexa Commands) */}
      {activeOverlay &&
        (() => {
          const ovRoom = ROOM_BOUNDS.find((r) => r.id === activeOverlay.roomId) ?? activeRoom;
          const ovState = knx.rooms[activeOverlay.roomId];
          if (!ovState) return null;

          const dialFrac = Math.max(0, Math.min(1, (ovState.targetTemp - 18) / 9));
          const dialAngleDeg = -135 + dialFrac * 270;
          const dialRad = ((dialAngleDeg - 90) * Math.PI) / 180;
          const ptrX = 80 + Math.cos(dialRad) * 46;
          const ptrY = 80 + Math.sin(dialRad) * 46;

          const alexaCmds = getAlexaCommandsForRoom(activeOverlay.roomId, ovState);
          const floorSiblings = ROOM_BOUNDS.filter((r) => r.floor === ovRoom.floor);

          return (
            <div
              className="pointer-events-auto fixed top-20 right-4 z-20 w-[390px] max-w-[calc(100vw-2rem)] max-h-[calc(100vh-14rem)] overflow-y-auto rounded-2xl border border-amber-400/35 p-4 shadow-2xl"
              style={{ backgroundColor: 'rgba(12, 14, 19, 0.95)' }}
            >
              {/* Overlay Header */}
              <div className="mb-3 flex items-start justify-between gap-2 border-b border-white/10 pb-2.5">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/15 text-amber-400 border border-amber-500/30">
                    {activeOverlay.type === 'knx_panel' ? (
                      <Monitor className="h-4 w-4" />
                    ) : activeOverlay.type === 'hvac_dial' ? (
                      <Thermometer className="h-4 w-4 text-emerald-400" />
                    ) : activeOverlay.type === 'face_id' ? (
                      <ScanFace className="h-4 w-4 text-sky-400" />
                    ) : (
                      <Mic className="h-4 w-4 text-cyan-400" />
                    )}
                  </div>
                  <div>
                    <h3 className="text-xs font-semibold text-zinc-100">
                      {activeOverlay.type === 'knx_panel'
                        ? 'شاشة التحكم KNX Touch Screen'
                        : activeOverlay.type === 'hvac_dial'
                        ? 'مفتاح التكييف الدوار · Rotary HVAC'
                        : activeOverlay.type === 'face_id'
                        ? 'نظام التعرف على الوجه · Face Detection'
                        : 'أوامر أليكسا الجاهزة · Alexa Voice'}
                    </h3>
                    <p className="text-[11px] text-amber-300/90">
                      {ovRoom.name} · {ovRoom.arabicName}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onCloseOverlay}
                  className="rounded-lg bg-zinc-800 p-1.5 text-zinc-400 hover:bg-zinc-700 hover:text-white cursor-pointer"
                  aria-label="Close panel"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* WALL KNX SCREEN: 6-Tile KNX Glass UI + Lights + Shutters + Views + HVAC */}
              {activeOverlay.type === 'knx_panel' && (
                <div className="space-y-3">
                  {/* 0. KNX 6-Tile Quick Touch Interface (Matches Glass Wall Panel Photo) */}
                  <div
                    className="rounded-xl border border-sky-400/20 p-3 shadow-inner"
                    style={{
                      background:
                        'linear-gradient(155deg, rgba(16,28,46,0.98) 0%, rgba(9,16,29,0.98) 100%)',
                    }}
                  >
                    <div className="mb-2 flex items-center justify-between text-[11px] text-slate-300">
                      <span className="font-semibold tracking-tight text-white">
                        {ovRoom.name}
                      </span>
                      <span className="font-mono text-[10px] text-sky-300/80">
                        KNX GLASS 6-KEY
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => onTriggerScene('away')}
                        className={`flex flex-col items-start gap-1 rounded-lg border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                          knx.activeScene === 'away'
                            ? 'border-sky-400/60 bg-sky-500/20 text-white'
                            : 'border-white/10 bg-slate-800/45 text-slate-200 hover:bg-slate-700/50'
                        }`}
                      >
                        <LogOut className="h-4 w-4 text-slate-200" />
                        <span className="text-[11px] font-medium">Leave home</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onTriggerScene('welcome')}
                        className={`flex flex-col items-start gap-1 rounded-lg border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                          knx.activeScene === 'welcome'
                            ? 'border-sky-400/60 bg-sky-500/20 text-white'
                            : 'border-white/10 bg-slate-800/45 text-slate-200 hover:bg-slate-700/50'
                        }`}
                      >
                        <LogIn className="h-4 w-4 text-slate-200" />
                        <span className="text-[11px] font-medium">Back home</span>
                      </button>

                      {(() => {
                        const bathId: RoomId =
                          ovRoom.floor === 1 ? 'master_bath' : 'guest_bath';
                        const bathOn = knx.rooms[bathId]?.lightOn;
                        return (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateRoom(
                                bathId,
                                { lightOn: !bathOn, coveLedOn: !bathOn },
                                `Shower Bath ${!bathOn ? 'ON' : 'OFF'}`
                              )
                            }
                            className={`flex flex-col items-start gap-1 rounded-lg border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                              bathOn
                                ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                                : 'border-white/10 bg-slate-800/45 text-slate-200 hover:bg-slate-700/50'
                            }`}
                          >
                            <Bath className="h-4 w-4" />
                            <span className="text-[11px] font-medium">Shower</span>
                          </button>
                        );
                      })()}

                      <button
                        type="button"
                        onClick={() =>
                          onUpdateRoom(
                            ovRoom.id,
                            {
                              lightOn: false,
                              coveLedOn: true,
                              dimmer: 35,
                              colorTemp: 2900,
                            },
                            'Reading Mood (2900K · 35%)'
                          )
                        }
                        className={`flex flex-col items-start gap-1 rounded-lg border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                          !ovState.lightOn && ovState.coveLedOn && ovState.dimmer <= 45
                            ? 'border-amber-400/60 bg-amber-500/20 text-amber-200'
                            : 'border-white/10 bg-slate-800/45 text-slate-200 hover:bg-slate-700/50'
                        }`}
                      >
                        <BookOpen className="h-4 w-4" />
                        <span className="text-[11px] font-medium">Reading</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onUpdateRoom(
                            ovRoom.id,
                            { lightOn: !ovState.lightOn },
                            `Switch ${!ovState.lightOn ? 'ON' : 'OFF'}`
                          )
                        }
                        className={`flex flex-col items-start gap-1 rounded-lg border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                          ovState.lightOn
                            ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-300'
                            : 'border-white/10 bg-slate-800/45 text-slate-200 hover:bg-slate-700/50'
                        }`}
                      >
                        <Power className="h-4 w-4" />
                        <span className="text-[11px] font-medium">Switch</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onUpdateRoom(
                            ovRoom.id,
                            { coveLedOn: !ovState.coveLedOn },
                            `Floor Lamp / Cove ${!ovState.coveLedOn ? 'ON' : 'OFF'}`
                          )
                        }
                        className={`flex flex-col items-start gap-1 rounded-lg border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                          ovState.coveLedOn
                            ? 'border-amber-400/60 bg-amber-500/20 text-amber-200'
                            : 'border-white/10 bg-slate-800/45 text-slate-200 hover:bg-slate-700/50'
                        }`}
                      >
                        <Lamp className="h-4 w-4" />
                        <span className="text-[11px] font-medium">Floor lamp</span>
                      </button>
                    </div>

                    <div className="mt-2.5 flex items-center justify-center gap-1.5">
                      {[0, 1, 2, 3, 4, 5, 6].map((dot) => (
                        <span
                          key={dot}
                          className={`h-1 w-1 rounded-full ${
                            dot === 0 ? 'bg-white' : 'bg-white/25'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  {/* 1. Room Lights */}
                  <div className="rounded-xl border border-white/5 bg-zinc-900/90 p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-xs font-medium text-zinc-200">
                        <Lightbulb className="h-3.5 w-3.5 text-amber-400" />
                        إضاءة الغرفة · Room Lights
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateRoom(
                            ovRoom.id,
                            { lightOn: !ovState.lightOn, coveLedOn: !ovState.lightOn },
                            `Screen Light ${!ovState.lightOn ? 'ON' : 'OFF'}`
                          )
                        }
                        className={`rounded-md px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                          ovState.lightOn
                            ? 'bg-amber-500 text-zinc-950'
                            : 'bg-zinc-800 text-zinc-400'
                        }`}
                      >
                        {ovState.lightOn ? 'ON' : 'OFF'}
                      </button>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-zinc-400">
                      <span>Dimmer</span>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={ovState.dimmer}
                        onChange={(e) =>
                          onUpdateRoom(ovRoom.id, {
                            dimmer: Number(e.target.value),
                            lightOn: Number(e.target.value) > 0,
                          })
                        }
                        className="knx-slider flex-1"
                      />
                      <span className="font-mono tabular-nums text-zinc-200 w-9 text-right">
                        {ovState.dimmer}%
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateRoom(ovRoom.id, { coveLedOn: !ovState.coveLedOn }, 'Cove LED Toggled')
                        }
                        className={`flex-1 rounded py-1 text-[11px] font-medium cursor-pointer ${
                          ovState.coveLedOn
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                            : 'bg-zinc-800 text-zinc-400'
                        }`}
                      >
                        Cove LED {ovState.coveLedOn ? 'ON' : 'OFF'}
                      </button>
                      {([2900, 4200, 5600] as const).map((k) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => onUpdateRoom(ovRoom.id, { colorTemp: k }, `${k}K Light`)}
                          className={`rounded px-2 py-1 font-mono text-[11px] cursor-pointer ${
                            Math.abs(ovState.colorTemp - k) < 400
                              ? 'bg-zinc-700 text-white'
                              : 'bg-zinc-800 text-zinc-400'
                          }`}
                        >
                          {k}K
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 2. Shutters / Curtains */}
                  <div className="rounded-xl border border-white/5 bg-zinc-900/90 p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-xs font-medium text-zinc-200">
                        <Blinds className="h-3.5 w-3.5 text-sky-400" />
                        الشاترات والستائر · Shutters
                      </span>
                      <span className="font-mono text-xs tabular-nums text-sky-300">
                        {ovState.hasCurtain ? `${ovState.curtainOpen}%` : 'No Window'}
                      </span>
                    </div>
                    {ovState.hasCurtain ? (
                      <>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={ovState.curtainOpen}
                          onChange={(e) =>
                            onUpdateRoom(ovRoom.id, { curtainOpen: Number(e.target.value) })
                          }
                          className="knx-slider w-full"
                        />
                        <div className="flex items-center gap-1.5">
                          {[
                            [0, 'Close (0%)'],
                            [50, 'Half (50%)'],
                            [100, 'Open (100%)'],
                          ].map(([val, lbl]) => (
                            <button
                              key={String(val)}
                              type="button"
                              onClick={() =>
                                onUpdateRoom(
                                  ovRoom.id,
                                  { curtainOpen: Number(val) },
                                  `Shutters ${val}%`
                                )
                              }
                              className={`flex-1 rounded py-1 text-[11px] font-medium cursor-pointer ${
                                Math.abs(ovState.curtainOpen - Number(val)) < 10
                                  ? 'bg-sky-500/25 text-sky-300 border border-sky-500/40'
                                  : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                              }`}
                            >
                              {lbl}
                            </button>
                          ))}
                        </div>
                      </>
                    ) : (
                      <p className="text-[11px] text-zinc-500">
                        لا توجد شاترات نوافذ في هذه المنطقة الداخلية.
                      </p>
                    )}
                  </div>

                  {/* 3. Camera Views */}
                  <div className="rounded-xl border border-white/5 bg-zinc-900/90 p-3 space-y-2">
                    <span className="flex items-center gap-1.5 text-xs font-medium text-zinc-200">
                      <Camera className="h-3.5 w-3.5 text-violet-400" />
                      المشاهدات · Views & Angles
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        onClick={() => onSwitchCameraView(ovRoom.id, 'walk_room')}
                        className="rounded-md bg-zinc-800 py-1.5 px-2 text-[11px] font-medium text-zinc-200 hover:bg-amber-500 hover:text-zinc-950 cursor-pointer"
                      >
                        Inside View
                      </button>
                      <button
                        type="button"
                        onClick={() => onSwitchCameraView(ovRoom.id, 'orbit_floor')}
                        className="rounded-md bg-zinc-800 py-1.5 px-2 text-[11px] font-medium text-zinc-200 hover:bg-amber-500 hover:text-zinc-950 cursor-pointer"
                      >
                        Floor 3D
                      </button>
                      <button
                        type="button"
                        onClick={() => onSwitchCameraView(ovRoom.id, 'orbit_overview')}
                        className="rounded-md bg-zinc-800 py-1.5 px-2 text-[11px] font-medium text-zinc-200 hover:bg-amber-500 hover:text-zinc-950 cursor-pointer"
                      >
                        Villa 3D
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {floorSiblings.slice(0, 5).map((sib) => (
                        <button
                          key={sib.id}
                          type="button"
                          onClick={() => {
                            onSelectRoom(sib.id);
                            onOpenOverlay({ type: 'knx_panel', roomId: sib.id });
                          }}
                          className={`rounded px-2 py-0.5 text-[10px] font-medium cursor-pointer ${
                            sib.id === ovRoom.id
                              ? 'bg-amber-500 text-zinc-950'
                              : 'bg-zinc-800 text-zinc-400 hover:text-zinc-200'
                          }`}
                        >
                          {sib.arabicName}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 4. Room AC / HVAC */}
                  <div className="rounded-xl border border-white/5 bg-zinc-900/90 p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-xs font-medium text-zinc-200">
                        <Thermometer className="h-3.5 w-3.5 text-emerald-400" />
                        التكييف · HVAC Climate
                      </span>
                      <span className="font-mono text-xs text-emerald-300">
                        {ovState.targetTemp}°C · {ovState.airQualityPpm} ppm
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateRoom(
                            ovRoom.id,
                            { targetTemp: Math.max(18, ovState.targetTemp - 1), hvacOn: true },
                            `AC ${Math.max(18, ovState.targetTemp - 1)}°C`
                          )
                        }
                        className="rounded bg-zinc-800 px-3 py-1 text-xs font-semibold text-zinc-200 hover:bg-zinc-700 cursor-pointer"
                      >
                        -
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateRoom(
                            ovRoom.id,
                            { hvacOn: !ovState.hvacOn },
                            `AC ${!ovState.hvacOn ? 'ON' : 'OFF'}`
                          )
                        }
                        className={`flex-1 rounded py-1 text-[11px] font-semibold cursor-pointer ${
                          ovState.hvacOn
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                            : 'bg-zinc-800 text-zinc-400'
                        }`}
                      >
                        {ovState.hvacOn ? `AC Cooling (${ovState.targetTemp}°C)` : 'AC Off'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateRoom(
                            ovRoom.id,
                            { targetTemp: Math.min(27, ovState.targetTemp + 1), hvacOn: true },
                            `AC ${Math.min(27, ovState.targetTemp + 1)}°C`
                          )
                        }
                        className="rounded bg-zinc-800 px-3 py-1 text-xs font-semibold text-zinc-200 hover:bg-zinc-700 cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* ROTARY HVAC THERMOSTAT DIAL */}
              {activeOverlay.type === 'hvac_dial' && (
                <div className="flex flex-col items-center space-y-3 py-1">
                  <svg width="160" height="160" viewBox="0 0 160 160" className="select-none">
                    <circle
                      cx="80"
                      cy="80"
                      r="68"
                      fill="#0b1019"
                      stroke="#2a3242"
                      strokeWidth="6"
                    />
                    <circle
                      cx="80"
                      cy="80"
                      r="56"
                      fill="#121926"
                      stroke={ovState.hvacOn ? '#10b981' : '#3f3f46'}
                      strokeWidth="3"
                    />
                    <line
                      x1="80"
                      y1="80"
                      x2={ptrX}
                      y2={ptrY}
                      stroke={ovState.hvacOn ? '#34d399' : '#71717a'}
                      strokeWidth="4"
                      strokeLinecap="round"
                    />
                    <circle
                      cx={ptrX}
                      cy={ptrY}
                      r="5"
                      fill={ovState.hvacOn ? '#34d399' : '#71717a'}
                    />
                    <text
                      x="80"
                      y="78"
                      textAnchor="middle"
                      fill="#f4f4f5"
                      fontSize="26"
                      fontWeight="700"
                      fontFamily="monospace"
                    >
                      {ovState.targetTemp}°
                    </text>
                    <text
                      x="80"
                      y="98"
                      textAnchor="middle"
                      fill={ovState.hvacOn ? '#34d399' : '#a1a1aa'}
                      fontSize="11"
                      fontWeight="600"
                    >
                      {ovState.hvacOn ? 'COOLING' : 'STANDBY'}
                    </text>
                  </svg>

                  <div className="w-full space-y-2 rounded-xl border border-white/5 bg-zinc-900/90 p-3">
                    <div className="flex items-center justify-between text-[11px] text-zinc-400">
                      <span>18°C</span>
                      <span className="text-zinc-200 font-medium">أدر المؤشر لضبط التكييف</span>
                      <span>27°C</span>
                    </div>
                    <input
                      type="range"
                      min={18}
                      max={27}
                      step={1}
                      value={ovState.targetTemp}
                      onChange={(e) =>
                        onUpdateRoom(
                          ovRoom.id,
                          { targetTemp: Number(e.target.value), hvacOn: true },
                          `Rotary AC ${e.target.value}°C`
                        )
                      }
                      className="knx-slider w-full"
                    />
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateRoom(
                            ovRoom.id,
                            { targetTemp: Math.max(18, ovState.targetTemp - 1), hvacOn: true },
                            `AC ${Math.max(18, ovState.targetTemp - 1)}°C`
                          )
                        }
                        className="rounded-lg bg-zinc-800 px-3.5 py-1.5 text-sm font-semibold text-zinc-200 hover:bg-zinc-700 cursor-pointer"
                      >
                        -
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateRoom(
                            ovRoom.id,
                            { hvacOn: !ovState.hvacOn },
                            `Rotary AC ${!ovState.hvacOn ? 'ON' : 'OFF'}`
                          )
                        }
                        className={`flex-1 rounded-lg py-1.5 text-xs font-semibold cursor-pointer ${
                          ovState.hvacOn
                            ? 'bg-emerald-500 text-zinc-950'
                            : 'bg-zinc-800 text-zinc-300'
                        }`}
                      >
                        {ovState.hvacOn ? 'Turn AC Off' : 'Turn AC On'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateRoom(
                            ovRoom.id,
                            { targetTemp: Math.min(27, ovState.targetTemp + 1), hvacOn: true },
                            `AC ${Math.min(27, ovState.targetTemp + 1)}°C`
                          )
                        }
                        className="rounded-lg bg-zinc-800 px-3.5 py-1.5 text-sm font-semibold text-zinc-200 hover:bg-zinc-700 cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* ALEXA READY VOICE COMMANDS */}
              {activeOverlay.type === 'alexa' && (
                <div className="space-y-2">
                  {lastAlexaExecuted && (
                    <div className="rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3 py-1.5 text-[11px] text-cyan-200">
                      Executed: {lastAlexaExecuted}
                    </div>
                  )}
                  <p className="text-[11px] text-zinc-400">
                    اختر أي أمر صوتي لتنفيذه فوراً داخل {ovRoom.arabicName} أو لتحريك الأسانسير:
                  </p>
                  <div className="space-y-1.5">
                    {alexaCmds.map((cmd) => {
                      const isElevator =
                        cmd.effect === 'elevator_1f' || cmd.effect === 'elevator_gf';
                      return (
                        <button
                          key={cmd.id}
                          type="button"
                          onClick={() => {
                            onExecuteAlexaCommand(ovRoom.id, cmd);
                            setLastAlexaExecuted(cmd.arabicLabel);
                          }}
                          className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-colors cursor-pointer ${
                            isElevator
                              ? 'border-amber-500/35 bg-amber-500/10 hover:bg-amber-500/20'
                              : 'border-white/10 bg-zinc-900 hover:border-cyan-400/50 hover:bg-zinc-800'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-medium text-zinc-100">
                              {cmd.arabicLabel}
                            </p>
                            <p className="truncate font-mono text-[10px] text-cyan-300/90">
                              "{cmd.phrase}"
                            </p>
                          </div>
                          <Mic className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* FACE ID BIOMETRIC ACCESS CONTROL */}
              {activeOverlay.type === 'face_id' && (
                <div className="space-y-3">
                  <div
                    className="flex flex-col items-center rounded-xl border border-sky-400/25 p-4 text-center"
                    style={{
                      background:
                        'linear-gradient(160deg, rgba(11,21,38,0.98) 0%, rgba(6,10,18,0.98) 100%)',
                    }}
                  >
                    <div
                      className={`mb-2.5 flex h-20 w-20 items-center justify-center rounded-2xl border-2 transition-colors ${
                        faceScanStatus === 'verified'
                          ? 'border-emerald-400 bg-emerald-500/15 text-emerald-300'
                          : faceScanStatus === 'scanning'
                          ? 'border-sky-400 bg-sky-500/20 text-sky-300'
                          : 'border-sky-400/40 bg-slate-900/80 text-sky-300'
                      }`}
                    >
                      {faceScanStatus === 'verified' ? (
                        <ShieldCheck className="h-10 w-10" />
                      ) : (
                        <ScanFace className="h-10 w-10" />
                      )}
                    </div>

                    <p className="text-xs font-semibold text-white">
                      {faceScanStatus === 'verified'
                        ? `تم التحقق: ${selectedProfile} · Door Unlocked`
                        : faceScanStatus === 'scanning'
                        ? 'جاري مسح بصمة الوجه 3D...'
                        : ovState.doorLocked
                        ? 'الباب مقفل · Ready for Face ID Scan'
                        : ovState.doorOpen
                        ? 'الباب مفتوح ومفعل · Access Active'
                        : 'الباب غير مقفل · Biometric Ready'}
                    </p>
                    <p className="mt-0.5 font-mono text-[10px] text-sky-300/80">
                      {activeOverlay.doorLabel}
                    </p>
                  </div>

                  {/* Authorized Resident Profile */}
                  <div className="rounded-xl border border-white/5 bg-zinc-900/90 p-3 space-y-2">
                    <span className="text-[11px] font-medium text-zinc-400">
                      Authorized Resident Face Profile
                    </span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {['Owner · Master', 'Alessandro', 'Rossella', 'Rebecca'].map((prof) => (
                        <button
                          key={prof}
                          type="button"
                          onClick={() => {
                            setSelectedProfile(prof);
                            setFaceScanStatus('idle');
                          }}
                          className={`rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition-colors cursor-pointer ${
                            selectedProfile === prof
                              ? 'bg-sky-500/25 text-sky-200 border border-sky-400/50'
                              : 'bg-zinc-800 text-zinc-400 hover:text-zinc-200'
                          }`}
                        >
                          {prof}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setFaceScanStatus('scanning');
                        window.setTimeout(() => {
                          setFaceScanStatus('verified');
                          onUpdateRoom(
                            ovRoom.id,
                            { doorLocked: false, doorOpen: true },
                            `Face ID Verified (${selectedProfile}) · Door Opened`
                          );
                        }, 520);
                      }}
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-sky-500 px-3 py-2.5 text-xs font-semibold text-zinc-950 hover:bg-sky-400 transition-colors cursor-pointer"
                    >
                      <ScanFace className="h-4 w-4" />
                      مسح الوجه وفتح الباب · Scan & Open
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFaceScanStatus('idle');
                        onUpdateRoom(
                          ovRoom.id,
                          { doorLocked: true, doorOpen: false },
                          'Door Locked via Face ID Terminal'
                        );
                      }}
                      className="flex items-center justify-center gap-1 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-2.5 text-xs font-semibold text-amber-300 hover:bg-amber-500/25 cursor-pointer"
                    >
                      <Lock className="h-3.5 w-3.5" />
                      قفل
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })()}

      {/* BOTTOM COLLAPSIBLE DOCK + CONTEXTUAL INTERACTION TOOLTIP */}
      <div className="flex flex-col items-center gap-2">
        {/* In-World Raycast Hover Prompt */}
        {hoveredItem && (
          <div
            className="pointer-events-none flex items-center gap-2.5 rounded-lg border border-amber-400/40 px-3.5 py-2 text-xs shadow-lg"
            style={{ backgroundColor: 'rgba(15, 18, 25, 0.94)' }}
          >
            <span className="font-semibold text-amber-300">{hoveredItem.label}</span>
            <span className="text-zinc-500" aria-hidden="true">
              ·
            </span>
            <span className="text-zinc-300">{hoveredItem.sublabel}</span>
          </div>
        )}

        {/* Collapse / Expand Toggle Handle */}
        <button
          type="button"
          onClick={onToggleDock}
          className="pointer-events-auto flex items-center gap-1.5 rounded-t-lg border border-b-0 border-white/10 px-3.5 py-1 text-xs font-medium text-zinc-300 hover:text-white transition-colors cursor-pointer"
          style={{ backgroundColor: 'rgba(12, 14, 19, 0.92)' }}
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="h-3.5 w-3.5 text-amber-400" />
              Show KNX Controls (H)
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5 text-amber-400" />
              Hide Controls (H)
            </>
          )}
        </button>

        {/* Main Unified Bottom Control Dock */}
        {!dockCollapsed && (
          <div
            className="pointer-events-auto w-full max-w-[940px] rounded-2xl border border-white/10 p-3.5 shadow-2xl"
            style={{ backgroundColor: 'rgba(12, 14, 19, 0.92)' }}
          >
            {/* Dock Tab Header */}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
              <div className="flex items-center gap-1 rounded-lg bg-zinc-900 p-1">
                {(
                  [
                    ['room', 'Room KNX', Lightbulb],
                    ['scenes', 'Scenes & Cinema', Sparkles],
                    ['navigate', 'Rooms & Elevator', Home],
                    ['automation', 'Bus & Sensors', Radio],
                  ] as const
                ).map(([id, label, Icon]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTab(id)}
                    className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      tab === id
                        ? 'bg-zinc-800 text-amber-300'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onOpenOverlay({ type: 'knx_panel', roomId: activeRoomId })}
                  className="flex items-center gap-1 rounded-md border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-[11px] font-medium text-amber-300 hover:bg-amber-500/25 cursor-pointer"
                >
                  <Monitor className="h-3 w-3" />
                  شاشة الغرفة
                </button>
                {roomState?.hasHvac && (
                  <button
                    type="button"
                    onClick={() => onOpenOverlay({ type: 'hvac_dial', roomId: activeRoomId })}
                    className="flex items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-medium text-emerald-300 hover:bg-emerald-500/25 cursor-pointer"
                  >
                    <Thermometer className="h-3 w-3" />
                    مفتاح التكييف
                  </button>
                )}
                {roomState?.hasLock && (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenOverlay({
                        type: 'face_id',
                        roomId: activeRoomId,
                        doorLabel: activeRoom.name,
                      })
                    }
                    className="flex items-center gap-1 rounded-md border border-sky-500/40 bg-sky-500/15 px-2.5 py-1 text-[11px] font-medium text-sky-300 hover:bg-sky-500/25 cursor-pointer"
                  >
                    <ScanFace className="h-3 w-3" />
                    Face ID
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onOpenOverlay({ type: 'alexa', roomId: activeRoomId })}
                  className="flex items-center gap-1 rounded-md border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-1 text-[11px] font-medium text-cyan-300 hover:bg-cyan-500/25 cursor-pointer"
                >
                  <Mic className="h-3 w-3" />
                  أوامر Alexa
                </button>
              </div>
            </div>

            {/* TAB 1: CURRENT ROOM KNX CONTROLS */}
            {tab === 'room' && roomState && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {/* Lighting & Dimmer */}
                <div className="rounded-xl border border-white/5 bg-zinc-900/80 p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-medium text-zinc-200">
                      Lighting & Cove LED
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateRoom(
                          activeRoomId,
                          { lightOn: !roomState.lightOn },
                          `Main Light ${!roomState.lightOn ? 'ON' : 'OFF'}`
                        )
                      }
                      className={`rounded-md px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                        roomState.lightOn
                          ? 'bg-amber-500 text-zinc-950'
                          : 'bg-zinc-800 text-zinc-400'
                      }`}
                    >
                      {roomState.lightOn ? 'ON' : 'OFF'}
                    </button>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-zinc-400">
                      <span>Dimmer</span>
                      <span className="font-mono tabular-nums text-zinc-200">
                        {roomState.dimmer}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={roomState.dimmer}
                      onChange={(e) =>
                        onUpdateRoom(activeRoomId, {
                          dimmer: Number(e.target.value),
                          lightOn: Number(e.target.value) > 0,
                        })
                      }
                      className="knx-slider w-full"
                    />
                    <div className="flex items-center justify-between pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateRoom(
                            activeRoomId,
                            { coveLedOn: !roomState.coveLedOn },
                            `LED Cove ${!roomState.coveLedOn ? 'ON' : 'OFF'}`
                          )
                        }
                        className={`rounded px-2 py-1 text-[11px] font-medium cursor-pointer ${
                          roomState.coveLedOn
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                            : 'bg-zinc-800 text-zinc-400'
                        }`}
                      >
                        Cove LED
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateRoom(
                            activeRoomId,
                            {
                              colorTemp:
                                roomState.colorTemp <= 3300
                                  ? 4200
                                  : roomState.colorTemp <= 4600
                                  ? 5600
                                  : 2900,
                            },
                            'Kelvin Temp Changed'
                          )
                        }
                        className="rounded bg-zinc-800 px-2 py-1 font-mono text-[11px] text-zinc-300 hover:text-white cursor-pointer"
                      >
                        {roomState.colorTemp}K
                      </button>
                    </div>
                  </div>
                </div>

                {/* Motorized Curtains & Blinds */}
                <div className="rounded-xl border border-white/5 bg-zinc-900/80 p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-medium text-zinc-200">
                      Motorized Curtains
                    </span>
                    <span className="font-mono text-xs tabular-nums text-sky-300">
                      {roomState.hasCurtain ? `${roomState.curtainOpen}%` : 'N/A'}
                    </span>
                  </div>
                  {roomState.hasCurtain ? (
                    <div className="space-y-2.5">
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={roomState.curtainOpen}
                        onChange={(e) =>
                          onUpdateRoom(activeRoomId, {
                            curtainOpen: Number(e.target.value),
                          })
                        }
                        className="knx-slider w-full"
                      />
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateRoom(activeRoomId, { curtainOpen: 0 }, 'Curtains Closed')
                          }
                          className="flex-1 rounded bg-zinc-800 py-1 text-[11px] text-zinc-300 hover:bg-zinc-700 cursor-pointer"
                        >
                          Close
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateRoom(activeRoomId, { curtainOpen: 50 }, 'Curtains 50%')
                          }
                          className="flex-1 rounded bg-zinc-800 py-1 text-[11px] text-zinc-300 hover:bg-zinc-700 cursor-pointer"
                        >
                          50%
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateRoom(activeRoomId, { curtainOpen: 100 }, 'Curtains Opened')
                          }
                          className="flex-1 rounded bg-zinc-800 py-1 text-[11px] text-zinc-300 hover:bg-zinc-700 cursor-pointer"
                        >
                          Open
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-zinc-500">
                      No motorized blinds in this interior zone.
                    </p>
                  )}
                </div>

                {/* Smart TV & Alexa */}
                <div className="rounded-xl border border-white/5 bg-zinc-900/80 p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-medium text-zinc-200">
                      <Tv className="h-3.5 w-3.5 text-sky-400" />
                      Smart TV & AV
                    </span>
                    {roomState.hasTv && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateRoom(
                            activeRoomId,
                            { tvOn: !roomState.tvOn },
                            `TV ${!roomState.tvOn ? 'ON' : 'OFF'}`
                          )
                        }
                        className={`rounded-md px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                          roomState.tvOn
                            ? 'bg-sky-500 text-zinc-950'
                            : 'bg-zinc-800 text-zinc-400'
                        }`}
                      >
                        {roomState.tvOn ? 'ON' : 'OFF'}
                      </button>
                    )}
                  </div>
                  {roomState.hasTv ? (
                    <div className="flex items-center gap-1.5 pt-1">
                      {[0, 1, 2].map((ch) => (
                        <button
                          key={ch}
                          type="button"
                          onClick={() =>
                            onUpdateRoom(
                              activeRoomId,
                              { tvOn: true, tvChannel: ch },
                              `TV Channel 0${ch + 1}`
                            )
                          }
                          className={`flex-1 rounded py-1.5 font-mono text-[11px] cursor-pointer ${
                            roomState.tvOn && roomState.tvChannel === ch
                              ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                              : 'bg-zinc-800 text-zinc-400 hover:text-zinc-200'
                          }`}
                        >
                          CH 0{ch + 1}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-zinc-500">
                      {roomState.hasAlexa
                        ? 'Alexa voice node active in this zone.'
                        : 'No screen installed in this zone.'}
                    </p>
                  )}
                  {roomState.hasAlexa && (
                    <button
                      type="button"
                      onClick={() => onOpenOverlay({ type: 'alexa', roomId: activeRoomId })}
                      className={`mt-2 w-full rounded py-1 text-[11px] font-medium cursor-pointer ${
                        roomState.alexaActive
                          ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                          : 'bg-zinc-800 text-cyan-300 hover:bg-zinc-700'
                      }`}
                    >
                      أوامر Alexa الجاهزة
                    </button>
                  )}
                </div>

                {/* HVAC & Door Lock */}
                <div className="rounded-xl border border-white/5 bg-zinc-900/80 p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-medium text-zinc-200">
                      <Thermometer className="h-3.5 w-3.5 text-emerald-400" />
                      HVAC & Lock
                    </span>
                    <span className="font-mono text-xs tabular-nums text-emerald-300">
                      {roomState.targetTemp}°C · {roomState.airQualityPpm} ppm
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateRoom(
                          activeRoomId,
                          { targetTemp: Math.max(18, roomState.targetTemp - 1), hvacOn: true },
                          `HVAC ${Math.max(18, roomState.targetTemp - 1)}°C`
                        )
                      }
                      className="rounded bg-zinc-800 px-2.5 py-1 text-xs text-zinc-200 hover:bg-zinc-700 cursor-pointer"
                    >
                      -
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateRoom(
                          activeRoomId,
                          { hvacOn: !roomState.hvacOn },
                          `HVAC ${!roomState.hvacOn ? 'ON' : 'OFF'}`
                        )
                      }
                      className={`flex-1 rounded py-1 text-[11px] font-medium cursor-pointer ${
                        roomState.hvacOn
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : 'bg-zinc-800 text-zinc-400'
                      }`}
                    >
                      {roomState.hvacOn ? 'AC Cooling' : 'AC Off'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateRoom(
                          activeRoomId,
                          { targetTemp: Math.min(27, roomState.targetTemp + 1), hvacOn: true },
                          `HVAC ${Math.min(27, roomState.targetTemp + 1)}°C`
                        )
                      }
                      className="rounded bg-zinc-800 px-2.5 py-1 text-xs text-zinc-200 hover:bg-zinc-700 cursor-pointer"
                    >
                      +
                    </button>
                  </div>

                  {roomState.hasLock && (
                    <div className="mt-2 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateRoom(
                            activeRoomId,
                            {
                              doorOpen: !roomState.doorOpen,
                              doorLocked: false,
                            },
                            `Door ${!roomState.doorOpen ? 'Opened' : 'Closed'}`
                          )
                        }
                        className="flex flex-1 items-center justify-center gap-1 rounded bg-zinc-800 py-1 text-[11px] text-zinc-200 hover:bg-zinc-700 cursor-pointer"
                      >
                        <DoorOpen className="h-3 w-3" />
                        {roomState.doorOpen ? 'Close' : 'Open'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateRoom(
                            activeRoomId,
                            {
                              doorLocked: !roomState.doorLocked,
                              doorOpen: !roomState.doorLocked ? false : roomState.doorOpen,
                            },
                            `Smart Lock ${!roomState.doorLocked ? 'Locked' : 'Unlocked'}`
                          )
                        }
                        className={`flex flex-1 items-center justify-center gap-1 rounded py-1 text-[11px] font-medium cursor-pointer ${
                          roomState.doorLocked
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                            : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        }`}
                      >
                        {roomState.doorLocked ? (
                          <>
                            <Lock className="h-3 w-3" /> Locked
                          </>
                        ) : (
                          <>
                            <Unlock className="h-3 w-3" /> Unlocked
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: KNX SCENES & OUTDOOR CINEMA */}
            {tab === 'scenes' && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                  {KNX_SCENES.map((sc) => {
                    const active = knx.activeScene === sc.id;
                    return (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() => onTriggerScene(sc.id)}
                        className={`flex flex-col items-start rounded-xl border p-2.5 text-left transition-colors cursor-pointer ${
                          active
                            ? 'border-amber-500 bg-amber-500/15 text-amber-200'
                            : 'border-white/5 bg-zinc-900/80 text-zinc-200 hover:border-white/20'
                        }`}
                      >
                        <span className="text-xs font-semibold">{sc.name}</span>
                        <span className="mt-0.5 text-[11px] leading-tight text-zinc-400 line-clamp-2">
                          {sc.subtitle}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/5 bg-zinc-900/70 px-3 py-2">
                  <span className="text-xs text-zinc-300">
                    Outdoor Terrace & Garden (Hetafe / Cinema)
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={onToggleOutdoorCinema}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
                        knx.outdoorCinemaOn
                          ? 'bg-sky-500 text-zinc-950'
                          : 'bg-zinc-800 text-zinc-300'
                      }`}
                    >
                      Outdoor Cinema: {knx.outdoorCinemaOn ? 'ON' : 'OFF'}
                    </button>
                    <button
                      type="button"
                      onClick={onToggleOutdoorHetafe}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
                        knx.outdoorHetafeOn
                          ? 'bg-amber-500 text-zinc-950'
                          : 'bg-zinc-800 text-zinc-300'
                      }`}
                    >
                      Hetafe Garden Lights: {knx.outdoorHetafeOn ? 'ON' : 'OFF'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: TELEPORT TO ROOMS & RIDE GLASS ELEVATOR */}
            {tab === 'navigate' && (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/5 bg-zinc-900/80 px-3 py-2">
                  <div className="flex items-center gap-2 text-xs text-zinc-200">
                    <Layers className="h-4 w-4 text-amber-400" />
                    <span>Glass Residential Elevator</span>
                    <span className="text-zinc-500" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-mono text-amber-300">
                      {knx.elevatorMoving
                        ? 'Moving...'
                        : knx.elevatorFloor === 0
                        ? 'Ground Floor (GF)'
                        : 'First Floor (1F)'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onToggleElevatorFloor(0)}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                        knx.elevatorFloor === 0
                          ? 'bg-amber-500 text-zinc-950'
                          : 'bg-zinc-800 text-zinc-300 hover:text-white'
                      }`}
                    >
                      Send GF
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleElevatorFloor(1)}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                        knx.elevatorFloor === 1
                          ? 'bg-amber-500 text-zinc-950'
                          : 'bg-zinc-800 text-zinc-300 hover:text-white'
                      }`}
                    >
                      Send 1F
                    </button>
                    <button
                      type="button"
                      onClick={onToggleElevatorDoors}
                      className="rounded-md bg-zinc-800 px-2.5 py-1 text-xs font-medium text-zinc-200 hover:bg-zinc-700 cursor-pointer"
                    >
                      {knx.elevatorDoorsOpen ? 'Close Doors' : 'Open Doors'}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div>
                    <p className="mb-1 text-[11px] font-medium text-zinc-400">
                      Ground Floor
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {groundRooms.map((r) => (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => onSelectRoom(r.id)}
                          className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                            activeRoomId === r.id
                              ? 'bg-amber-500 text-zinc-950'
                              : 'bg-zinc-800/90 text-zinc-300 hover:bg-zinc-700'
                          }`}
                        >
                          {r.name.replace(' (Main Lounge)', '').replace(' (Reception)', '')}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="mb-1 text-[11px] font-medium text-zinc-400">
                      First Floor
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {firstRooms.map((r) => (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => onSelectRoom(r.id)}
                          className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                            activeRoomId === r.id
                              ? 'bg-amber-500 text-zinc-950'
                              : 'bg-zinc-800/90 text-zinc-300 hover:bg-zinc-700'
                          }`}
                        >
                          {r.name}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: AUTOMATION, TIME OF DAY & KNX TELEGRAM BUS */}
            {tab === 'automation' && (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="space-y-2.5 rounded-xl border border-white/5 bg-zinc-900/80 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-zinc-200">
                      Environment Time of Day
                    </span>
                    <div className="flex items-center gap-1">
                      {(
                        [
                          ['day', 'Day', Sun],
                          ['dusk', 'Dusk', Sunset],
                          ['night', 'Night', Moon],
                        ] as const
                      ).map(([val, label, Icon]) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => onSetTimeOfDay(val)}
                          className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                            knx.timeOfDay === val
                              ? 'bg-amber-500 text-zinc-950'
                              : 'bg-zinc-800 text-zinc-300'
                          }`}
                        >
                          <Icon className="h-3 w-3" />
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <div className="flex items-center gap-2 text-xs text-zinc-300">
                      <Eye className="h-3.5 w-3.5 text-emerald-400" />
                      <span>PIR Motion Auto-Lighting</span>
                    </div>
                    <button
                      type="button"
                      onClick={onToggleAutoPresence}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                        knx.autoPresenceLighting
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                          : 'bg-zinc-800 text-zinc-400'
                      }`}
                    >
                      {knx.autoPresenceLighting ? 'Active' : 'Manual'}
                    </button>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <div className="flex items-center gap-2 text-xs text-zinc-300">
                      <Flame className="h-3.5 w-3.5 text-orange-400" />
                      <span>Kitchen Water & Gas Sensor</span>
                    </div>
                    <button
                      type="button"
                      onClick={onTriggerLeakTest}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                        knx.gasWaterAlert
                          ? 'bg-red-500 text-white'
                          : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                      }`}
                    >
                      {knx.gasWaterAlert ? 'Reset Shutoff Valve' : 'Simulate Leak Alert'}
                    </button>
                  </div>
                </div>

                {/* Live KNX Group Address Bus Monitor */}
                <div className="rounded-xl border border-white/5 bg-zinc-900/80 p-3">
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-xs font-medium text-zinc-200">
                      KNX Bus Telegrams
                    </span>
                    <span className="font-mono text-[11px] text-zinc-400">
                      TP1 · 9600 bps
                    </span>
                  </div>
                  <div className="max-h-24 space-y-1 overflow-y-auto pr-1 font-mono text-[11px] tabular-nums">
                    {knxLogs.slice(0, 5).map((log) => (
                      <div
                        key={log.id}
                        className="flex items-center justify-between gap-2 text-zinc-400"
                      >
                        <span className="text-amber-400 shrink-0">{log.groupAddress}</span>
                        <span className="truncate text-zinc-200">
                          {log.room}: {log.action}
                        </span>
                        <span className="text-zinc-500 shrink-0">{log.timestamp}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
