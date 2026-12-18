import { useCallback, useEffect, useRef, useState } from 'react';
import { KnxHud } from './components/KnxHud';
import { KNX_SCENES, ROOM_BOUNDS, createInitialKnxState } from './data/villaLayout';
import { knxAudio } from './three/audio';
import { VillaSceneManager } from './three/VillaSceneManager';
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
} from './types/knx';

export type ActiveOverlay =
  | { type: 'knx_panel'; roomId: RoomId }
  | { type: 'hvac_dial'; roomId: RoomId }
  | { type: 'alexa'; roomId: RoomId }
  | { type: 'face_id'; roomId: RoomId; doorLabel: string }
  | { type: 'pool_control' }
  | null;

function nowTimeStr(): string {
  const d = new Date();
  return d.toTimeString().slice(0, 8);
}

const ROOM_GROUP_ADDR: Record<RoomId, string> = {
  living01: '1/1/01',
  living02: '1/1/02',
  dining: '1/1/03',
  outdoor_cinema: '1/1/04',
  foyer: '1/2/01',
  breakfast: '1/2/02',
  kitchen: '1/2/03',
  guest_bed: '1/3/01',
  guest_bath: '1/3/02',
  staff_wing: '1/4/01',
  upper_hall: '2/1/01',
  alessandro_bed: '2/2/01',
  family_living: '2/2/02',
  master_bed: '2/3/01',
  master_bath: '2/3/02',
  rossella_bed: '2/4/01',
  rebecca_bed: '2/4/02',
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<VillaSceneManager | null>(null);

  const [knx, setKnx] = useState<GlobalKnxState>(() => createInitialKnxState());
  const knxRef = useRef(knx);
  knxRef.current = knx;

  const [controlMode, setControlMode] = useState<CameraControlMode>('walk');
  const [floorView, setFloorView] = useState<FloorViewMode>('both');
  const [activeRoomId, setActiveRoomId] = useState<RoomId>('foyer');
  const [playerFloor, setPlayerFloor] = useState<FloorLevel>(0);
  const [hoveredItem, setHoveredItem] = useState<HoveredInteractable | null>(null);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [activeOverlay, setActiveOverlay] = useState<ActiveOverlay>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  const [knxLogs, setKnxLogs] = useState<KnxEventLog[]>([
    {
      id: 1,
      timestamp: nowTimeStr(),
      groupAddress: '0/0/01',
      room: 'System',
      action: 'KNX Bus Ready · Welcome Scene Active',
    },
  ]);
  const logSeq = useRef(2);
  const alexaTimerRef = useRef<number | null>(null);
  const prevPirRoomRef = useRef<RoomId | null>('foyer');

  const pushLog = useCallback((groupAddress: string, room: string, action: string) => {
    setKnxLogs((prev) => [
      {
        id: logSeq.current++,
        timestamp: nowTimeStr(),
        groupAddress,
        room,
        action,
      },
      ...prev.slice(0, 19),
    ]);
  }, []);

  // Push KNX state changes into Three.js manager
  useEffect(() => {
    sceneRef.current?.setKnxState(knx);
  }, [knx]);

  // Keyboard shortcuts: 'H' toggles HUD dock, 'Escape' closes interactive wall screen/Alexa modal
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        document.activeElement &&
        ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)
      ) {
        return;
      }
      if (e.code === 'KeyH') {
        setDockCollapsed((c) => !c);
      } else if (e.code === 'Escape') {
        setActiveOverlay(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    return () => {
      if (alexaTimerRef.current) window.clearTimeout(alexaTimerRef.current);
    };
  }, []);

  // Simulate pool heat pump gradually driving water temperature toward the setpoint
  useEffect(() => {
    const timer = window.setInterval(() => {
      setKnx((prev) => {
        if (!prev.poolHeaterOn) return prev;
        const diff = prev.poolTargetTemp - prev.poolWaterTemp;
        if (Math.abs(diff) < 0.05) return prev;
        const step = Math.min(Math.abs(diff), 0.2);
        const nextTemp =
          Math.round((prev.poolWaterTemp + Math.sign(diff) * step) * 10) / 10;
        return { ...prev, poolWaterTemp: nextTemp };
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const handleSetPoolTarget = useCallback(
    (temp: number) => {
      const clamped = Math.max(18, Math.min(34, Math.round(temp * 2) / 2));
      const prev = knxRef.current;
      const sameTarget = Math.abs(prev.poolTargetTemp - clamped) < 0.01;
      const needsHeating = Math.abs(clamped - prev.poolWaterTemp) > 0.05;
      if (sameTarget && (prev.poolHeaterOn || !needsHeating)) return;
      knxAudio.playRelayClick(true);
      setKnx((cur) => ({
        ...cur,
        activeScene: null,
        poolTargetTemp: clamped,
        poolHeaterOn: cur.poolHeaterOn || Math.abs(clamped - cur.poolWaterTemp) > 0.05,
      }));
      pushLog('1/1/06', 'Pool Heat Pump', `Target Temperature Set to ${clamped.toFixed(1)}°C`);
    },
    [pushLog]
  );

  const handleSetPoolHeater = useCallback(
    (on: boolean) => {
      if (knxRef.current.poolHeaterOn === on) return;
      knxAudio.playRelayClick(on);
      setKnx((prev) => ({
        ...prev,
        activeScene: null,
        poolHeaterOn: on,
      }));
      pushLog('1/1/06', 'Pool Heat Pump', `Pool Heater ${on ? 'ON' : 'OFF'}`);
    },
    [pushLog]
  );

  const handleTogglePoolHeater = useCallback(() => {
    handleSetPoolHeater(!knxRef.current.poolHeaterOn);
  }, [handleSetPoolHeater]);

  const handleUpdateRoom = useCallback(
    (roomId: RoomId, patch: Partial<RoomKnxState>, logAction?: string) => {
      setKnx((prev) => {
        const cur = prev.rooms[roomId];
        if (!cur) return prev;
        return {
          ...prev,
          activeScene: null,
          rooms: {
            ...prev.rooms,
            [roomId]: { ...cur, ...patch },
          },
        };
      });
      if (logAction) {
        const rm = ROOM_BOUNDS.find((r) => r.id === roomId);
        pushLog(ROOM_GROUP_ADDR[roomId], rm?.name ?? roomId, logAction);
      }
    },
    [pushLog]
  );

  const handleToggleElevatorFloor = useCallback(
    (targetFloor: FloorLevel) => {
      knxAudio.playElevatorDing();
      setKnx((prev) => ({
        ...prev,
        elevatorFloor: targetFloor,
        elevatorMoving: prev.elevatorFloor !== targetFloor,
        elevatorDoorsOpen: prev.elevatorFloor === targetFloor ? !prev.elevatorDoorsOpen : false,
      }));
      pushLog(
        '3/1/01',
        'Glass Elevator',
        `Called to ${targetFloor === 0 ? 'Ground Floor' : 'First Floor'}`
      );
    },
    [pushLog]
  );

  const handleTriggerScene = useCallback(
    (sceneId: KnxSceneId) => {
      const def = KNX_SCENES.find((s) => s.id === sceneId);
      if (!def) return;
      knxAudio.playAlexaWake();
      setKnx((prev) => def.apply(prev));
      pushLog('0/1/00', 'All Villa', `Scene "${def.name}" Activated`);
    },
    [pushLog]
  );

  const handleExecuteAlexaCommand = useCallback(
    (roomId: RoomId, cmd: AlexaCommand) => {
      knxAudio.playAlexaWake();
      const rmName = ROOM_BOUNDS.find((r) => r.id === roomId)?.name ?? roomId;

      // Pulse the Echo ring light for that room
      handleUpdateRoom(roomId, { alexaActive: true }, `Alexa: "${cmd.phrase}"`);
      if (alexaTimerRef.current) window.clearTimeout(alexaTimerRef.current);
      alexaTimerRef.current = window.setTimeout(() => {
        setKnx((prev) => {
          const cur = prev.rooms[roomId];
          if (!cur) return prev;
          return {
            ...prev,
            rooms: { ...prev.rooms, [roomId]: { ...cur, alexaActive: false } },
          };
        });
      }, 3200);

      const applyVilla = (
        effectLabel: string,
        updater: (room: RoomKnxState) => Partial<RoomKnxState>
      ) => {
        setKnx((prev) => {
          const nextRooms = { ...prev.rooms };
          (Object.keys(nextRooms) as RoomId[]).forEach((rid) => {
            nextRooms[rid] = { ...nextRooms[rid], ...updater(nextRooms[rid]) };
          });
          return { ...prev, activeScene: null, rooms: nextRooms };
        });
        pushLog('0/1/00', 'All Villa', `Alexa: ${effectLabel}`);
      };

      const isVilla = cmd.scope === 'villa';

      switch (cmd.effect) {
        case 'room_bright':
          if (isVilla) {
            applyVilla('All Villa Lights ON', () => ({
              lightOn: true,
              coveLedOn: true,
              dimmer: 100,
            }));
          } else {
            handleUpdateRoom(roomId, { lightOn: true, coveLedOn: true, dimmer: 100 });
          }
          break;
        case 'room_dim':
          if (isVilla) {
            applyVilla('All Villa Lights Dim 28%', () => ({
              lightOn: false,
              coveLedOn: true,
              dimmer: 28,
            }));
          } else {
            handleUpdateRoom(roomId, { lightOn: false, coveLedOn: true, dimmer: 28 });
          }
          break;
        case 'room_off':
          if (isVilla) {
            applyVilla('All Villa Lights OFF', () => ({
              lightOn: false,
              coveLedOn: false,
              dimmer: 0,
            }));
          } else {
            handleUpdateRoom(roomId, { lightOn: false, coveLedOn: false, dimmer: 0 });
          }
          break;
        case 'curtains_open':
          knxAudio.playCurtainMotor();
          if (isVilla) {
            applyVilla('All Villa Curtains Opened', (r) =>
              r.hasCurtain ? { curtainOpen: 100 } : {}
            );
          } else {
            handleUpdateRoom(roomId, { curtainOpen: 100 });
          }
          break;
        case 'curtains_close':
          knxAudio.playCurtainMotor();
          if (isVilla) {
            applyVilla('All Villa Curtains Closed', (r) =>
              r.hasCurtain ? { curtainOpen: 0 } : {}
            );
          } else {
            handleUpdateRoom(roomId, { curtainOpen: 0 });
          }
          break;
        case 'tv_toggle': {
          if (isVilla) {
            applyVilla(
              cmd.desiredOn === undefined
                ? 'All Villa TVs Toggled'
                : `All Villa TVs ${cmd.desiredOn ? 'ON' : 'OFF'}`,
              (r) => (r.hasTv ? { tvOn: cmd.desiredOn ?? !r.tvOn } : {})
            );
          } else {
            const curTv = knxRef.current.rooms[roomId]?.tvOn ?? false;
            handleUpdateRoom(roomId, { tvOn: cmd.desiredOn ?? !curTv });
          }
          break;
        }
        case 'hvac_cool': {
          const targetTemp = cmd.targetTemp ?? 21;
          if (isVilla) {
            applyVilla(`All Villa AC Cooling ${targetTemp}°C`, (r) =>
              r.hasHvac ? { hvacOn: true, targetTemp } : {}
            );
          } else {
            handleUpdateRoom(roomId, { hvacOn: true, targetTemp });
          }
          break;
        }
        case 'door_unlock':
          knxAudio.playLockChime(false);
          handleUpdateRoom(roomId, { doorLocked: false, doorOpen: true });
          break;
        case 'door_lock':
          knxAudio.playLockChime(true);
          handleUpdateRoom(roomId, { doorLocked: true, doorOpen: false });
          break;
        case 'check_sensors': {
          const alertActive = knxRef.current.gasWaterAlert;
          if (alertActive) {
            knxAudio.playRelayClick(true);
            setKnx((prev) => ({ ...prev, gasWaterAlert: false, gasValveShut: false }));
            pushLog('4/0/01', rmName, 'Alexa reset gas/water valve (All clear)');
          } else {
            pushLog('4/0/01', rmName, 'Alexa: Kitchen gas & water sensors normal');
          }
          break;
        }
        case 'pool_temp':
          if (cmd.poolTemp !== undefined) handleSetPoolTarget(cmd.poolTemp);
          break;
        case 'pool_heater_on':
          handleSetPoolHeater(true);
          break;
        case 'pool_heater_off':
          handleSetPoolHeater(false);
          break;
        case 'pool_status': {
          const cur = knxRef.current;
          setActiveOverlay({ type: 'pool_control' });
          pushLog(
            '1/1/06',
            'Pool Heat Pump',
            `Alexa Pool Status: Water ${cur.poolWaterTemp.toFixed(1)}°C · Target ${cur.poolTargetTemp.toFixed(1)}°C · Heater ${cur.poolHeaterOn ? 'ON' : 'OFF'}`
          );
          break;
        }
        case 'scene_cinema':
          handleTriggerScene('cinema');
          break;
        case 'scene_welcome':
          handleTriggerScene('welcome');
          break;
        case 'scene_night':
          handleTriggerScene('night');
          break;
        case 'scene_away':
          handleTriggerScene('away');
          break;
        case 'scene_morning':
          handleTriggerScene('morning');
          break;
        case 'elevator_1f':
          handleToggleElevatorFloor(1);
          break;
        case 'elevator_gf':
          handleToggleElevatorFloor(0);
          break;
      }
    },
    [
      handleSetPoolHeater,
      handleSetPoolTarget,
      handleToggleElevatorFloor,
      handleTriggerScene,
      handleUpdateRoom,
      pushLog,
    ]
  );

  const handleInteractInWorld = useCallback(
    (item: HoveredInteractable) => {
      const current = knxRef.current;
      const rs = current.rooms[item.roomId];
      const rmName = ROOM_BOUNDS.find((r) => r.id === item.roomId)?.name ?? item.roomId;

      if (item.type === 'switch') {
        knxAudio.playRelayClick(!rs.lightOn);
        handleUpdateRoom(
          item.roomId,
          { lightOn: !rs.lightOn, coveLedOn: !rs.lightOn },
          `Switch toggled ${!rs.lightOn ? 'ON' : 'OFF'}`
        );
        setActiveRoomId(item.roomId);
      } else if (item.type === 'knx_panel') {
        knxAudio.playRelayClick(true);
        setActiveRoomId(item.roomId);
        setActiveOverlay({ type: 'knx_panel', roomId: item.roomId });
        pushLog(ROOM_GROUP_ADDR[item.roomId], rmName, 'Opened Wall KNX Touch Screen');
      } else if (item.type === 'hvac_dial') {
        knxAudio.playRelayClick(true);
        setActiveRoomId(item.roomId);
        setActiveOverlay({ type: 'hvac_dial', roomId: item.roomId });
        pushLog(ROOM_GROUP_ADDR[item.roomId], rmName, 'Opened Rotary HVAC Thermostat');
      } else if (item.type === 'face_id') {
        knxAudio.playAlexaWake();
        setActiveRoomId(item.roomId);
        setActiveOverlay({ type: 'face_id', roomId: item.roomId, doorLabel: item.label });
        pushLog(ROOM_GROUP_ADDR[item.roomId], rmName, `Face Detection Reader Opened (${item.label})`);
      } else if (item.type === 'tv') {
        knxAudio.playRelayClick(true);
        if (item.roomId === 'outdoor_cinema') {
          setKnx((prev) => ({ ...prev, outdoorCinemaOn: !prev.outdoorCinemaOn }));
          pushLog('1/1/04', 'Outdoor Cinema', `Screen ${!current.outdoorCinemaOn ? 'ON' : 'OFF'}`);
        } else {
          handleUpdateRoom(item.roomId, { tvOn: !rs.tvOn }, `TV ${!rs.tvOn ? 'ON' : 'OFF'}`);
        }
      } else if (item.type === 'curtain') {
        knxAudio.playCurtainMotor();
        const nextVal = rs.curtainOpen > 40 ? 0 : 100;
        handleUpdateRoom(
          item.roomId,
          { curtainOpen: nextVal },
          `Curtains ${nextVal === 100 ? 'Opened' : 'Closed'}`
        );
      } else if (item.type === 'door') {
        if (rs.doorLocked) {
          knxAudio.playLockChime(true);
          if (item.roomId === 'foyer') {
            setActiveRoomId(item.roomId);
            setActiveOverlay({
              type: 'face_id',
              roomId: item.roomId,
              doorLabel: 'Main Villa Entrance Door',
            });
            pushLog(
              ROOM_GROUP_ADDR[item.roomId],
              rmName,
              'Main Entrance Locked · Authenticate via Face ID / Access Control'
            );
          } else {
            pushLog(
              ROOM_GROUP_ADDR[item.roomId],
              rmName,
              'Door Locked · Unlock via Face ID reader or Alexa'
            );
          }
        } else {
          knxAudio.playRelayClick(!rs.doorOpen);
          handleUpdateRoom(
            item.roomId,
            { doorOpen: !rs.doorOpen },
            `Door ${!rs.doorOpen ? 'Opened' : 'Closed'}`
          );
        }
      } else if (item.type === 'elevator_call') {
        const callFloor: FloorLevel = item.id.endsWith('-1') ? 1 : 0;
        if (current.elevatorFloor === callFloor) {
          knxAudio.playElevatorDing();
          setKnx((prev) => ({ ...prev, elevatorDoorsOpen: !prev.elevatorDoorsOpen }));
          pushLog('3/1/02', 'Glass Elevator', 'Doors Toggled');
        } else {
          handleToggleElevatorFloor(callFloor);
        }
      } else if (item.type === 'elevator_cabin') {
        const nextFloor: FloorLevel = current.elevatorFloor === 0 ? 1 : 0;
        handleToggleElevatorFloor(nextFloor);
      } else if (item.type === 'alexa') {
        knxAudio.playAlexaWake();
        setActiveRoomId(item.roomId);
        handleUpdateRoom(item.roomId, { alexaActive: true }, 'Alexa Voice Panel Opened');
        setActiveOverlay({ type: 'alexa', roomId: item.roomId });
      } else if (item.type === 'sensor') {
        knxAudio.playLeakAlert();
        setKnx((prev) => ({
          ...prev,
          gasWaterAlert: !prev.gasWaterAlert,
          gasValveShut: !prev.gasWaterAlert,
        }));
        pushLog('4/0/01', rmName, !current.gasWaterAlert ? 'Leak Alert! Valve Shut' : 'Sensor Reset');
      } else if (item.type === 'pool') {
        knxAudio.playRelayClick(true);
        setActiveOverlay({ type: 'pool_control' });
        pushLog(
          '1/1/06',
          'Pool Heat Pump',
          `Pool Control Opened · Water ${current.poolWaterTemp.toFixed(1)}°C (Target ${current.poolTargetTemp.toFixed(1)}°C)`
        );
      }
    },
    [handleToggleElevatorFloor, handleUpdateRoom, pushLog]
  );

  // Mount Three.js Scene once
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    let manager: VillaSceneManager;
    try {
      manager = new VillaSceneManager(container, knxRef.current, {
        onHoverChange: (item) => setHoveredItem(item),
        onInteract: (item) => handleInteractInWorld(item),
        onRoomChange: (roomId, floor) => {
          setPlayerFloor(floor);
          if (roomId) {
            setActiveRoomId(roomId);
          }
          const prevRid = prevPirRoomRef.current;
          if (roomId !== prevRid) {
            prevPirRoomRef.current = roomId;
            if (knxRef.current.autoPresenceLighting) {
              setKnx((prev) => {
                if (!prev.autoPresenceLighting) return prev;
                const nextRooms = { ...prev.rooms };
                if (prevRid && nextRooms[prevRid]) {
                  nextRooms[prevRid] = {
                    ...nextRooms[prevRid],
                    lightOn: false,
                    coveLedOn: prevRid === 'living02' || prevRid === 'upper_hall',
                  };
                }
                if (roomId && nextRooms[roomId]) {
                  nextRooms[roomId] = {
                    ...nextRooms[roomId],
                    lightOn: true,
                    coveLedOn: true,
                    dimmer: nextRooms[roomId].dimmer > 0 ? nextRooms[roomId].dimmer : 78,
                  };
                }
                return { ...prev, rooms: nextRooms };
              });
            }
          }
        },
        onElevatorArrived: (floor) => {
          knxAudio.playElevatorDing();
          setKnx((prev) => ({
            ...prev,
            elevatorFloor: floor,
            elevatorMoving: false,
            elevatorDoorsOpen: true,
          }));
        },
      });
    } catch (err) {
      console.error('Failed to initialize 3D scene:', err);
      setWebglError(err instanceof Error ? err.message : 'WebGL initialization failed');
      return;
    }

    sceneRef.current = manager;
    return () => {
      manager.dispose();
      sceneRef.current = null;
    };
  }, [handleInteractInWorld]);

  const handleSelectRoom = (roomId: RoomId) => {
    setActiveRoomId(roomId);
    const rb = ROOM_BOUNDS.find((r) => r.id === roomId);
    if (rb) {
      setPlayerFloor(rb.floor);
      if (controlMode === 'orbit') {
        setFloorView(rb.floor === 0 ? 'ground' : 'first');
      }
    }
    sceneRef.current?.teleportToRoom(roomId);
  };

  const handleSwitchCameraView = (
    roomId: RoomId,
    viewKind: 'walk_room' | 'orbit_floor' | 'orbit_overview'
  ) => {
    const rb = ROOM_BOUNDS.find((r) => r.id === roomId);
    setActiveRoomId(roomId);
    if (viewKind === 'walk_room') {
      setControlMode('walk');
      sceneRef.current?.setControlMode('walk');
      if (rb) setPlayerFloor(rb.floor);
      sceneRef.current?.teleportToRoom(roomId);
      pushLog(ROOM_GROUP_ADDR[roomId], rb?.name ?? roomId, 'View: Inside Room Walk');
    } else if (viewKind === 'orbit_floor') {
      const fv: FloorViewMode = rb?.floor === 1 ? 'first' : 'ground';
      setControlMode('orbit');
      setFloorView(fv);
      sceneRef.current?.setControlMode('orbit');
      sceneRef.current?.setFloorView(fv);
      sceneRef.current?.teleportToRoom(roomId);
      pushLog(ROOM_GROUP_ADDR[roomId], rb?.name ?? roomId, 'View: 3D Floor Cutaway');
    } else {
      setControlMode('orbit');
      setFloorView('both');
      sceneRef.current?.setControlMode('orbit');
      sceneRef.current?.setFloorView('both');
      pushLog('0/0/02', 'Villa Overview', 'View: Full 3D Villa Cutaway');
    }
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#0b1411]">
      {/* Isolated WebGL Viewport Container */}
      <div ref={canvasMountRef} className="h-full w-full" />

      {webglError && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#0b1411]/95 p-6">
          <div className="max-w-md rounded-2xl border border-[#4CA585]/40 bg-[#12211c] p-6 text-center shadow-2xl">
            <h1 className="mb-2 text-lg font-semibold text-[#6fd3ae]">
              3D View Unavailable
            </h1>
            <p className="mb-3 text-sm leading-relaxed text-[#b9cdc5]">
              Your browser could not start WebGL, which is required for the 3D villa view.
              Try enabling hardware acceleration or opening the app in an up-to-date Chrome,
              Edge, Firefox or Safari browser.
            </p>
            <p className="font-mono text-xs break-words text-[#6d8a82]">{webglError}</p>
          </div>
        </div>
      )}

      {/* Architectural KNX HUD Overlay */}
      <KnxHud
        knx={knx}
        controlMode={controlMode}
        floorView={floorView}
        activeRoomId={activeRoomId}
        playerFloor={playerFloor}
        hoveredItem={hoveredItem}
        knxLogs={knxLogs}
        audioEnabled={audioEnabled}
        dockCollapsed={dockCollapsed}
        activeOverlay={activeOverlay}
        onCloseOverlay={() => setActiveOverlay(null)}
        onOpenOverlay={(overlay) => {
          setActiveOverlay(overlay);
          if (overlay?.type === 'alexa') {
            knxAudio.playAlexaWake();
          } else {
            knxAudio.playRelayClick(true);
          }
        }}
        onExecuteAlexaCommand={handleExecuteAlexaCommand}
        onSwitchCameraView={handleSwitchCameraView}
        onToggleDock={() => setDockCollapsed((c) => !c)}
        onToggleAudio={() => {
          const next = !audioEnabled;
          knxAudio.enabled = next;
          setAudioEnabled(next);
        }}
        onChangeControlMode={(mode) => {
          setControlMode(mode);
          sceneRef.current?.setControlMode(mode);
        }}
        onChangeFloorView={(view) => {
          setFloorView(view);
          sceneRef.current?.setFloorView(view);
        }}
        onSelectRoom={handleSelectRoom}
        onUpdateRoom={(rid, patch, action) => {
          if (patch.curtainOpen !== undefined) knxAudio.playCurtainMotor();
          else if (patch.doorLocked !== undefined) knxAudio.playLockChime(patch.doorLocked);
          else knxAudio.playRelayClick(true);
          handleUpdateRoom(rid, patch, action);
        }}
        onTriggerScene={handleTriggerScene}
        onSetTimeOfDay={(tod: TimeOfDay) => {
          knxAudio.playRelayClick(true);
          setKnx((prev) => ({ ...prev, timeOfDay: tod }));
          pushLog('0/2/01', 'Environment', `Time set to ${tod.toUpperCase()}`);
        }}
        onToggleAutoPresence={() => {
          knxAudio.playRelayClick(true);
          setKnx((prev) => ({
            ...prev,
            autoPresenceLighting: !prev.autoPresenceLighting,
          }));
          pushLog(
            '4/1/01',
            'PIR Sensors',
            `Auto Presence ${!knx.autoPresenceLighting ? 'ON' : 'OFF'}`
          );
        }}
        onToggleElevatorFloor={handleToggleElevatorFloor}
        onToggleElevatorDoors={() => {
          knxAudio.playRelayClick(true);
          setKnx((prev) => ({ ...prev, elevatorDoorsOpen: !prev.elevatorDoorsOpen }));
        }}
        onToggleOutdoorCinema={() => {
          knxAudio.playRelayClick(true);
          setKnx((prev) => ({ ...prev, outdoorCinemaOn: !prev.outdoorCinemaOn }));
          pushLog('1/1/04', 'Outdoor Cinema', `Cinema ${!knx.outdoorCinemaOn ? 'ON' : 'OFF'}`);
        }}
        onToggleOutdoorHetafe={() => {
          knxAudio.playRelayClick(true);
          setKnx((prev) => ({ ...prev, outdoorHetafeOn: !prev.outdoorHetafeOn }));
          pushLog('1/1/05', 'Hetafe Lights', `Garden Lights ${!knx.outdoorHetafeOn ? 'ON' : 'OFF'}`);
        }}
        onSetPoolTarget={handleSetPoolTarget}
        onTogglePoolHeater={handleTogglePoolHeater}
        onTriggerLeakTest={() => {
          knxAudio.playLeakAlert();
          setKnx((prev) => ({
            ...prev,
            gasWaterAlert: !prev.gasWaterAlert,
            gasValveShut: !prev.gasWaterAlert,
          }));
          pushLog(
            '4/0/01',
            'Kitchen',
            !knx.gasWaterAlert ? 'Leak Alert Triggered' : 'Valve Reset'
          );
        }}
        onVirtualMove={(x, z) => sceneRef.current?.setVirtualMove(x, z)}
        onTurnStep={(dyaw) => sceneRef.current?.triggerLookStep(dyaw)}
      />
    </div>
  );
}

