import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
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
  Send,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Square,
  Sun,
  Sunset,
  Thermometer,
  Tv,
  Unlock,
  Volume2,
  VolumeX,
  Waves,
  X,
} from 'lucide-react';
import { KNX_SCENES, ROOM_BOUNDS, getAlexaCommandsForRoom } from '../data/villaLayout';
import { knxAudio } from '../three/audio';
import type { ActiveOverlay } from '../App';
import {
  getSpeechRecognitionCtor,
  resolveVoiceCommand,
  speechErrorMessage,
} from '../utils/alexaVoice';
import type { SpeechRecognitionLike, VoiceLanguage } from '../utils/alexaVoice';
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
  onSetPoolTarget: (temp: number) => void;
  onTogglePoolHeater: () => void;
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
  onSetPoolTarget,
  onTogglePoolHeater,
  onTriggerLeakTest,
  onVirtualMove,
  onTurnStep,
}) => {
  const [tab, setTab] = useState<DockTab>('room');
  const [showWalkPad, setShowWalkPad] = useState(false);
  const [lastAlexaExecuted, setLastAlexaExecuted] = useState<string | null>(null);
  const [faceScanStatus, setFaceScanStatus] = useState<'idle' | 'scanning' | 'verified'>('idle');
  const [selectedProfile, setSelectedProfile] = useState<string>('Owner · Master');

  const [showSettings, setShowSettings] = useState(false);
  const [arabicVoiceEnabled, setArabicVoiceEnabled] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('ignova.voice.arabicEnabled') === '1';
    } catch {
      return false;
    }
  });
  const [voiceLang, setVoiceLang] = useState<VoiceLanguage>('en-US');
  const [voiceListening, setVoiceListening] = useState(false);
  const [voiceInterim, setVoiceInterim] = useState('');
  const [voiceHeard, setVoiceHeard] = useState('');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [voiceFeedback, setVoiceFeedback] = useState<{
    kind: 'info' | 'success' | 'error';
    title: string;
    detail?: string;
  } | null>(null);
  const [voiceText, setVoiceText] = useState('');
  const [voiceAutoStart, setVoiceAutoStart] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const activeRoomRef = useRef<RoomId>(activeRoomId);
  activeRoomRef.current = activeRoomId;
  const handleVoiceTextRef = useRef<(raw: string) => void>(() => {});
  const voiceSupported = getSpeechRecognitionCtor() !== null;
  const voiceUiAr = arabicVoiceEnabled && voiceLang === 'ar-EG';

  const activeRoom = ROOM_BOUNDS.find((r) => r.id === activeRoomId) ?? ROOM_BOUNDS[0];
  const roomState = knx.rooms[activeRoomId];

  const groundRooms = ROOM_BOUNDS.filter((r) => r.floor === 0);
  const firstRooms = ROOM_BOUNDS.filter((r) => r.floor === 1);

  function stopVoiceListening() {
    const rec = recognitionRef.current;
    recognitionRef.current = null;
    if (rec) {
      try {
        rec.onstart = null;
        rec.onresult = null;
        rec.onerror = null;
        rec.onend = null;
        rec.onnomatch = null;
        rec.abort();
      } catch {
        // ignore abort errors
      }
    }
    setVoiceListening(false);
    setVoiceInterim('');
  }

  function handleVoiceText(raw: string) {
    const heard = raw.trim();
    if (!heard) {
      setVoiceFeedback(
        voiceUiAr
          ? {
              kind: 'error',
              title: 'لم يتم سماع أي أمر',
              detail: 'اضغط على المايك وتحدث بوضوح.',
            }
          : {
              kind: 'error',
              title: 'No command heard',
              detail: 'Tap the mic and speak clearly.',
            }
      );
      return;
    }
    setVoiceHeard(heard);
    const resolved = resolveVoiceCommand(heard, activeRoomRef.current, arabicVoiceEnabled);
    if (!resolved) {
      setVoiceFeedback(
        voiceUiAr
          ? {
              kind: 'error',
              title: 'مش فاهم الأمر',
              detail:
                'جرّب: «شغلي النور» · «اقفلي الستائر» · «خلي حرارة المسبح 30» · «شغلي كل أنوار الفيلا» · "Turn on the lights"',
            }
          : {
              kind: 'error',
              title: 'Command not recognized',
              detail:
                'Try: "Turn on the lights" · "Close the curtains" · "Set pool temperature to 30" · "Turn on all lights"',
            }
      );
      return;
    }
    onExecuteAlexaCommand(resolved.roomId, resolved.cmd);
    const executedLabel = voiceUiAr
      ? resolved.cmd.arabicLabel
      : resolved.cmd.englishLabel ?? resolved.cmd.phrase;
    setLastAlexaExecuted(executedLabel);
    const rm = ROOM_BOUNDS.find((r) => r.id === resolved.roomId);
    const isGlobalEffect = [
      'pool_temp',
      'pool_heater_on',
      'pool_heater_off',
      'pool_status',
      'scene_cinema',
      'scene_welcome',
      'scene_night',
      'scene_away',
      'scene_morning',
      'elevator_gf',
      'elevator_1f',
      'check_sensors',
    ].includes(resolved.cmd.effect);
    setVoiceFeedback({
      kind: 'success',
      title: voiceUiAr ? `تم التنفيذ: ${executedLabel}` : `Executed: ${executedLabel}`,
      detail:
        resolved.cmd.scope === 'villa' || isGlobalEffect
          ? 'Scope: Whole Villa'
          : rm
          ? voiceUiAr
            ? `Scope: ${rm.arabicName} (${rm.name})`
            : `Scope: ${rm.name}`
          : undefined,
    });
  }
  handleVoiceTextRef.current = handleVoiceText;

  function startVoiceListening(langOverride?: VoiceLanguage) {
    const Ctor = getSpeechRecognitionCtor();
    const requestedLang = langOverride ?? voiceLang;
    const lang: VoiceLanguage = arabicVoiceEnabled ? requestedLang : 'en-US';
    const uiAr = arabicVoiceEnabled && lang === 'ar-EG';
    if (!Ctor) {
      setVoiceError(
        uiAr
          ? 'المتصفح ده مش بيدعم التعرف على الصوت. استخدم Chrome أو Edge، أو اكتب الأمر بالأسفل.'
          : 'Voice recognition is not supported in this browser. Use Chrome or Edge, or type the command below.'
      );
      return;
    }
    stopVoiceListening();
    const rec = new Ctor();
    rec.lang = lang;
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    recognitionRef.current = rec;
    let finalHandled = false;
    setVoiceError(null);
    setVoiceHeard('');
    setVoiceInterim('');
    setVoiceFeedback({
      kind: 'info',
      title: uiAr ? 'جاري الاستماع...' : 'Listening...',
      detail: uiAr
        ? 'اتكلم بالعربي المصري أو الإنجليزي'
        : arabicVoiceEnabled
        ? 'Speak English or Arabic'
        : 'Speak English',
    });
    rec.onstart = () => setVoiceListening(true);
    rec.onresult = (event) => {
      let interim = '';
      let finalText = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const transcript = result[0]?.transcript ?? '';
        if (result.isFinal) finalText += transcript;
        else interim += transcript;
      }
      if (interim) setVoiceInterim(interim);
      if (finalText.trim() && !finalHandled) {
        finalHandled = true;
        const text = finalText.trim();
        setVoiceInterim('');
        setVoiceListening(false);
        try {
          rec.stop();
        } catch {
          // ignore stop errors
        }
        handleVoiceTextRef.current(text);
      }
    };
    rec.onerror = (event) => {
      if (event.error === 'aborted') return;
      setVoiceListening(false);
      setVoiceInterim('');
      setVoiceFeedback(null);
      const msg = speechErrorMessage(event.error, uiAr ? 'ar' : 'en');
      if (msg) setVoiceError(msg);
    };
    rec.onnomatch = () => {
      setVoiceListening(false);
      setVoiceInterim('');
      setVoiceError(
        uiAr
          ? 'لم أتعرف على الكلام. جرّب مرة أخرى أو اكتب الأمر.'
          : "Couldn't recognize speech. Try again or type the command."
      );
    };
    rec.onend = () => {
      setVoiceListening(false);
      setVoiceInterim('');
      if (recognitionRef.current === rec) recognitionRef.current = null;
    };
    try {
      rec.start();
      setVoiceListening(true);
      knxAudio.playAlexaWake();
    } catch {
      setVoiceListening(false);
      setVoiceError(
        uiAr
          ? 'تعذر بدء الاستماع. جرّب مرة أخرى.'
          : 'Could not start listening. Please try again.'
      );
    }
  }

  function handleVoiceLanguageChange(lang: VoiceLanguage) {
    if (!arabicVoiceEnabled || lang === voiceLang) return;
    const wasListening = voiceListening;
    stopVoiceListening();
    setVoiceLang(lang);
    setVoiceFeedback(null);
    setVoiceError(null);
    if (wasListening) {
      window.setTimeout(() => startVoiceListening(lang), 180);
    }
  }

  function handleToggleArabicVoice() {
    const next = !arabicVoiceEnabled;
    stopVoiceListening();
    setVoiceFeedback(null);
    setVoiceError(null);
    setVoiceHeard('');
    setVoiceInterim('');
    if (!next) setVoiceLang('en-US');
    setArabicVoiceEnabled(next);
    try {
      window.localStorage.setItem('ignova.voice.arabicEnabled', next ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  }

  function openAlexaWithVoice() {
    setVoiceAutoStart(true);
    onOpenOverlay({ type: 'alexa', roomId: activeRoomId });
  }

  function submitVoiceText(e: React.FormEvent) {
    e.preventDefault();
    const text = voiceText.trim();
    if (!text) return;
    stopVoiceListening();
    setVoiceText('');
    handleVoiceText(text);
  }

  useEffect(() => {
    if (activeOverlay?.type !== 'alexa') {
      stopVoiceListening();
      setVoiceError(null);
      setVoiceInterim('');
      return;
    }
    if (voiceAutoStart) {
      setVoiceAutoStart(false);
      startVoiceListening();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeOverlay, voiceAutoStart]);

  useEffect(() => {
    return () => {
      const rec = recognitionRef.current;
      recognitionRef.current = null;
      if (rec) {
        try {
          rec.onstart = null;
          rec.onresult = null;
          rec.onerror = null;
          rec.onend = null;
          rec.onnomatch = null;
          rec.abort();
        } catch {
          // ignore abort errors
        }
      }
    };
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4">
      {/* TOP BAR: Compact Left Architectural Spec + Mode Switch (Zero Side Clutter) */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div
          className="pointer-events-auto flex flex-wrap items-center gap-3 rounded-xl border border-white/10 px-4 py-2.5 shadow-xl"
          style={{ backgroundColor: 'rgba(11, 24, 20, 0.92)' }}
        >
          <div className="flex items-center gap-3">
            <div className="flex items-center rounded-lg bg-white px-2.5 py-1.5 shadow-md ring-1 ring-black/5">
              <img
                src="/ignova-logo.svg"
                alt="IGNOVA Systems Integration"
                className="h-[18px] w-auto"
              />
            </div>
            <div className="flex flex-col leading-tight">
              <span className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-[#8fe0c2] whitespace-nowrap">
                Powered by IGNOVA Systems Integration
              </span>
              <span className="text-sm font-bold tracking-tight text-[#eef5f2] whitespace-nowrap">
                UPTOWN CAIRO VILLA PROJECT
              </span>
              <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#8fa8a0] whitespace-nowrap">
                <span>{activeRoom.name}</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#6fd3ae]/90">{activeRoom.arabicName}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {playerFloor === 0 ? 'GF' : '1F'}
                </span>
              </div>
            </div>
          </div>

          <div className="h-7 w-px bg-white/10 hidden sm:block" />

          {/* Camera Control Mode Switch */}
          <div className="flex items-center gap-1 rounded-lg bg-[#12211c] p-1 border border-white/5">
            <button
              type="button"
              onClick={() => onChangeControlMode('walk')}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                controlMode === 'walk'
                  ? 'bg-[#4CA585] text-[#07130f]'
                  : 'text-[#b9cdc5] hover:text-white'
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
                  ? 'bg-[#4CA585] text-[#07130f]'
                  : 'text-[#b9cdc5] hover:text-white'
              }`}
            >
              <Compass className="h-3.5 w-3.5" />
              3D Cutaway
            </button>
          </div>

          {/* Floor Cutaway selector (visible in 3D Orbit mode) */}
          {controlMode === 'orbit' && (
            <div className="flex items-center gap-1 rounded-lg bg-[#12211c] p-1 border border-white/5">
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
                      ? 'bg-[#27443a] text-white'
                      : 'text-[#8fa8a0] hover:text-[#d7e5df]'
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
                  ? 'border-[#4CA585]/60 bg-[#4CA585]/15 text-[#8fe0c2]'
                  : 'border-white/10 bg-[#12211c] text-[#b9cdc5] hover:text-white'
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
                ? 'border-[#6fd3ae]/60 bg-[#4CA585]/20 text-[#b7ecd9]'
                : 'border-[#4CA585]/40 bg-[#4CA585]/15 text-[#8fe0c2]'
            }`}
          >
            <Lightbulb className="h-3.5 w-3.5" />
            {knx.activeScene === 'showcase' ? 'All Lights ON' : 'Realistic PIR'}
          </button>

          <button
            type="button"
            onClick={openAlexaWithVoice}
            title={
              arabicVoiceEnabled
                ? 'Voice command — English / Arabic'
                : 'Voice command — English'
            }
            aria-label="Voice command (microphone)"
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeOverlay?.type === 'alexa'
                ? 'border-[#4CA585]/60 bg-[#4CA585]/15 text-[#8fe0c2]'
                : 'border-white/10 bg-[#12211c] text-[#b9cdc5] hover:text-white'
            }`}
          >
            <Mic className="h-3.5 w-3.5" />
            Voice
          </button>

          <button
            type="button"
            onClick={onToggleAudio}
            title={audioEnabled ? 'Mute KNX Sound' : 'Enable KNX Sound'}
            className="rounded-lg border border-white/10 bg-[#12211c] p-2 text-[#b9cdc5] hover:text-white transition-colors cursor-pointer"
          >
            {audioEnabled ? (
              <Volume2 className="h-3.5 w-3.5" />
            ) : (
              <VolumeX className="h-3.5 w-3.5 text-[#6d8a82]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowSettings((v) => !v)}
            title="Settings"
            aria-label="Settings"
            aria-expanded={showSettings}
            className={`rounded-lg border p-2 text-[#b9cdc5] hover:text-white transition-colors cursor-pointer ${
              showSettings
                ? 'border-[#4CA585]/60 bg-[#4CA585]/15 text-[#8fe0c2]'
                : 'border-white/10 bg-[#12211c]'
            }`}
          >
            <Settings className="h-3.5 w-3.5" />
          </button>

          {showSettings && (
            <div
              className="pointer-events-auto fixed left-4 top-[84px] z-30 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-[#6fd3ae]/35 p-4 shadow-2xl"
              style={{ backgroundColor: 'rgba(11, 24, 20, 0.97)' }}
            >
              <div className="mb-3 flex items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                <div className="flex items-center gap-2">
                  <Settings className="h-4 w-4 text-[#6fd3ae]" />
                  <h3 className="text-xs font-semibold text-[#eef5f2]">Settings</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSettings(false)}
                  aria-label="Close settings"
                  className="rounded-lg bg-[#1a2f28] p-1.5 text-[#8fa8a0] hover:bg-[#27443a] hover:text-white cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#eef5f2]">
                    Enable Arabic voice (AR مصري)
                  </p>
                  <p className="mt-1 text-[10px] leading-relaxed text-[#8fa8a0]">
                    Adds Arabic (ar-EG) speech recognition, Arabic text in the Alexa panel, and
                    Arabic command parsing. Off = English only.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={arabicVoiceEnabled}
                  aria-label="Enable Arabic voice"
                  onClick={handleToggleArabicVoice}
                  className={`relative mt-0.5 inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
                    arabicVoiceEnabled
                      ? 'border-[#6fd3ae]/60 bg-[#4CA585]'
                      : 'border-white/10 bg-[#1a2f28]'
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform ${
                      arabicVoiceEnabled ? 'translate-x-[18px]' : 'translate-x-[3px]'
                    }`}
                  />
                </button>
              </div>

              <p className="mt-3 rounded-lg border border-white/5 bg-[#0c1915] px-2.5 py-1.5 text-[10px] text-[#8fa8a0]">
                Current voice mode:{' '}
                <span className="font-semibold text-[#b7ecd9]">
                  {arabicVoiceEnabled ? 'English + Arabic (AR مصري)' : 'English only'}
                </span>
              </p>
            </div>
          )}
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
              hoveredItem ? 'scale-150 bg-[#6fd3ae]' : 'bg-white/45'
            }`}
          />
        </div>
      )}

      {controlMode === 'walk' && showWalkPad && (
        <div
          className="pointer-events-auto fixed bottom-36 right-5 flex flex-col items-center gap-1.5 rounded-xl border border-white/10 p-2.5"
          style={{ backgroundColor: 'rgba(11, 24, 20, 0.92)' }}
        >
          <button
            type="button"
            onPointerDown={() => onVirtualMove(0, 1)}
            onPointerUp={() => onVirtualMove(0, 0)}
            onPointerLeave={() => onVirtualMove(0, 0)}
            className="rounded-lg bg-[#1a2f28] p-2.5 text-[#d7e5df] active:bg-[#4CA585] active:text-[#07130f] cursor-pointer"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onPointerDown={() => onTurnStep(0.35)}
              className="rounded-lg bg-[#1a2f28] p-2.5 text-[#d7e5df] active:bg-[#4CA585] active:text-[#07130f] cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onPointerDown={() => onVirtualMove(0, -1)}
              onPointerUp={() => onVirtualMove(0, 0)}
              onPointerLeave={() => onVirtualMove(0, 0)}
              className="rounded-lg bg-[#1a2f28] p-2.5 text-[#d7e5df] active:bg-[#4CA585] active:text-[#07130f] cursor-pointer"
            >
              <ArrowDown className="h-4 w-4" />
            </button>
            <button
              type="button"
              onPointerDown={() => onTurnStep(-0.35)}
              className="rounded-lg bg-[#1a2f28] p-2.5 text-[#d7e5df] active:bg-[#4CA585] active:text-[#07130f] cursor-pointer"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
          <span className="text-[11px] text-[#8fa8a0]">WASD + Drag Look</span>
        </div>
      )}

      {/* INTERACTIVE IN-WORLD OVERLAY PANEL (Wall KNX Screen / Rotary AC Dial / Alexa Commands) */}
      {activeOverlay &&
        (() => {
          const ovRoomId: RoomId =
            activeOverlay.type === 'pool_control' ? 'outdoor_cinema' : activeOverlay.roomId;
          const ovRoom = ROOM_BOUNDS.find((r) => r.id === ovRoomId) ?? activeRoom;
          const ovState = knx.rooms[ovRoomId];
          if (!ovState) return null;

          const dialFrac = Math.max(0, Math.min(1, (ovState.targetTemp - 18) / 9));
          const dialAngleDeg = -135 + dialFrac * 270;
          const dialRad = ((dialAngleDeg - 90) * Math.PI) / 180;
          const ptrX = 80 + Math.cos(dialRad) * 46;
          const ptrY = 80 + Math.sin(dialRad) * 46;

          const alexaCmds = getAlexaCommandsForRoom(ovRoomId, ovState);
          const poolDiff = knx.poolTargetTemp - knx.poolWaterTemp;
          const poolStatus = !knx.poolHeaterOn
            ? 'Standby'
            : Math.abs(poolDiff) < 0.05
            ? 'At Target'
            : poolDiff > 0
            ? 'Heating'
            : 'Cooling';
          const floorSiblings = ROOM_BOUNDS.filter((r) => r.floor === ovRoom.floor);

          return (
            <div
              className="pointer-events-auto fixed top-20 right-4 z-20 w-[390px] max-w-[calc(100vw-2rem)] max-h-[calc(100vh-14rem)] overflow-y-auto rounded-2xl border border-[#6fd3ae]/35 p-4 shadow-2xl"
              style={{ backgroundColor: 'rgba(11, 24, 20, 0.95)' }}
            >
              {/* Overlay Header */}
              <div className="mb-3 flex items-start justify-between gap-2 border-b border-white/10 pb-2.5">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#4CA585]/15 text-[#6fd3ae] border border-[#4CA585]/30">
                    {activeOverlay.type === 'knx_panel' ? (
                      <Monitor className="h-4 w-4" />
                    ) : activeOverlay.type === 'hvac_dial' ? (
                      <Thermometer className="h-4 w-4 text-[#6fd3ae]" />
                    ) : activeOverlay.type === 'face_id' ? (
                      <ScanFace className="h-4 w-4 text-[#7fa4a6]" />
                    ) : activeOverlay.type === 'pool_control' ? (
                      <Waves className="h-4 w-4 text-[#38bdf8]" />
                    ) : (
                      <Mic className="h-4 w-4 text-[#7fa4a6]" />
                    )}
                  </div>
                  <div>
                    <h3 className="text-xs font-semibold text-[#eef5f2]">
                      {activeOverlay.type === 'knx_panel'
                        ? 'شاشة التحكم KNX Touch Screen'
                        : activeOverlay.type === 'hvac_dial'
                        ? 'مفتاح التكييف الدوار · Rotary HVAC'
                        : activeOverlay.type === 'face_id'
                        ? 'نظام التعرف على الوجه · Face Detection'
                        : activeOverlay.type === 'pool_control'
                        ? 'درجة حرارة مياه المسبح · Pool Water Temperature'
                        : voiceUiAr
                        ? 'أوامر أليكسا الجاهزة · Alexa Voice'
                        : 'Alexa Voice Commands'}
                    </h3>
                    <p className="text-[11px] text-[#8fe0c2]/90">
                      {activeOverlay.type === 'pool_control'
                        ? 'Swimming Pool · المسبح الخارجي'
                        : `${ovRoom.name} · ${ovRoom.arabicName}`}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onCloseOverlay}
                  className="rounded-lg bg-[#1a2f28] p-1.5 text-[#8fa8a0] hover:bg-[#27443a] hover:text-white cursor-pointer"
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
                    className="rounded-xl border border-[#7fa4a6]/20 p-3 shadow-inner"
                    style={{
                      background:
                        'linear-gradient(155deg, rgba(18,34,28,0.98) 0%, rgba(8,18,15,0.98) 100%)',
                    }}
                  >
                    <div className="mb-2 flex items-center justify-between text-[11px] text-slate-300">
                      <span className="font-semibold tracking-tight text-white">
                        {ovRoom.name}
                      </span>
                      <span className="font-mono text-[10px] text-[#a6c7c8]/80">
                        KNX GLASS 6-KEY
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => onTriggerScene('away')}
                        className={`flex flex-col items-start gap-1 rounded-lg border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                          knx.activeScene === 'away'
                            ? 'border-[#7fa4a6]/60 bg-[#5D777A]/20 text-white'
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
                            ? 'border-[#7fa4a6]/60 bg-[#5D777A]/20 text-white'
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
                                ? 'border-[#6fd3ae]/60 bg-[#4CA585]/20 text-[#b7ecd9]'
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
                            ? 'border-[#6fd3ae]/60 bg-[#4CA585]/20 text-[#b7ecd9]'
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
                            ? 'border-[#6fd3ae]/70 bg-[#4CA585]/20 text-[#8fe0c2]'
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
                            ? 'border-[#6fd3ae]/60 bg-[#4CA585]/20 text-[#b7ecd9]'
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
                  <div className="rounded-xl border border-white/5 bg-[#0f1c17]/90 p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-xs font-medium text-[#d7e5df]">
                        <Lightbulb className="h-3.5 w-3.5 text-[#6fd3ae]" />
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
                            ? 'bg-[#4CA585] text-[#07130f]'
                            : 'bg-[#1a2f28] text-[#8fa8a0]'
                        }`}
                      >
                        {ovState.lightOn ? 'ON' : 'OFF'}
                      </button>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-[#8fa8a0]">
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
                      <span className="font-mono tabular-nums text-[#d7e5df] w-9 text-right">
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
                            ? 'bg-[#4CA585]/20 text-[#8fe0c2] border border-[#4CA585]/40'
                            : 'bg-[#1a2f28] text-[#8fa8a0]'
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
                              ? 'bg-[#27443a] text-white'
                              : 'bg-[#1a2f28] text-[#8fa8a0]'
                          }`}
                        >
                          {k}K
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 2. Shutters / Curtains */}
                  <div className="rounded-xl border border-white/5 bg-[#0f1c17]/90 p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-xs font-medium text-[#d7e5df]">
                        <Blinds className="h-3.5 w-3.5 text-[#7fa4a6]" />
                        الشاترات والستائر · Shutters
                      </span>
                      <span className="font-mono text-xs tabular-nums text-[#a6c7c8]">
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
                                  ? 'bg-[#5D777A]/25 text-[#a6c7c8] border border-[#5D777A]/40'
                                  : 'bg-[#1a2f28] text-[#b9cdc5] hover:bg-[#27443a]'
                              }`}
                            >
                              {lbl}
                            </button>
                          ))}
                        </div>
                      </>
                    ) : (
                      <p className="text-[11px] text-[#6d8a82]">
                        لا توجد شاترات نوافذ في هذه المنطقة الداخلية.
                      </p>
                    )}
                  </div>

                  {/* 3. Camera Views */}
                  <div className="rounded-xl border border-white/5 bg-[#0f1c17]/90 p-3 space-y-2">
                    <span className="flex items-center gap-1.5 text-xs font-medium text-[#d7e5df]">
                      <Camera className="h-3.5 w-3.5 text-violet-400" />
                      المشاهدات · Views & Angles
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        onClick={() => onSwitchCameraView(ovRoom.id, 'walk_room')}
                        className="rounded-md bg-[#1a2f28] py-1.5 px-2 text-[11px] font-medium text-[#d7e5df] hover:bg-[#4CA585] hover:text-[#07130f] cursor-pointer"
                      >
                        Inside View
                      </button>
                      <button
                        type="button"
                        onClick={() => onSwitchCameraView(ovRoom.id, 'orbit_floor')}
                        className="rounded-md bg-[#1a2f28] py-1.5 px-2 text-[11px] font-medium text-[#d7e5df] hover:bg-[#4CA585] hover:text-[#07130f] cursor-pointer"
                      >
                        Floor 3D
                      </button>
                      <button
                        type="button"
                        onClick={() => onSwitchCameraView(ovRoom.id, 'orbit_overview')}
                        className="rounded-md bg-[#1a2f28] py-1.5 px-2 text-[11px] font-medium text-[#d7e5df] hover:bg-[#4CA585] hover:text-[#07130f] cursor-pointer"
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
                              ? 'bg-[#4CA585] text-[#07130f]'
                              : 'bg-[#1a2f28] text-[#8fa8a0] hover:text-[#d7e5df]'
                          }`}
                        >
                          {sib.arabicName}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 4. Room AC / HVAC */}
                  <div className="rounded-xl border border-white/5 bg-[#0f1c17]/90 p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-xs font-medium text-[#d7e5df]">
                        <Thermometer className="h-3.5 w-3.5 text-[#6fd3ae]" />
                        التكييف · HVAC Climate
                      </span>
                      <span className="font-mono text-xs text-[#8fe0c2]">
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
                        className="rounded bg-[#1a2f28] px-3 py-1 text-xs font-semibold text-[#d7e5df] hover:bg-[#27443a] cursor-pointer"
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
                            ? 'bg-[#4CA585]/20 text-[#8fe0c2] border border-[#4CA585]/40'
                            : 'bg-[#1a2f28] text-[#8fa8a0]'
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
                        className="rounded bg-[#1a2f28] px-3 py-1 text-xs font-semibold text-[#d7e5df] hover:bg-[#27443a] cursor-pointer"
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
                      fill="#0b1411"
                      stroke="#1a2f28"
                      strokeWidth="6"
                    />
                    <circle
                      cx="80"
                      cy="80"
                      r="56"
                      fill="#12211c"
                      stroke={ovState.hvacOn ? '#4CA585' : '#2a463d'}
                      strokeWidth="3"
                    />
                    <line
                      x1="80"
                      y1="80"
                      x2={ptrX}
                      y2={ptrY}
                      stroke={ovState.hvacOn ? '#4CA585' : '#6d8a82'}
                      strokeWidth="4"
                      strokeLinecap="round"
                    />
                    <circle
                      cx={ptrX}
                      cy={ptrY}
                      r="5"
                      fill={ovState.hvacOn ? '#4CA585' : '#6d8a82'}
                    />
                    <text
                      x="80"
                      y="78"
                      textAnchor="middle"
                      fill="#eef5f2"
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
                      fill={ovState.hvacOn ? '#4CA585' : '#8fa8a0'}
                      fontSize="11"
                      fontWeight="600"
                    >
                      {ovState.hvacOn ? 'COOLING' : 'STANDBY'}
                    </text>
                  </svg>

                  <div className="w-full space-y-2 rounded-xl border border-white/5 bg-[#0f1c17]/90 p-3">
                    <div className="flex items-center justify-between text-[11px] text-[#8fa8a0]">
                      <span>18°C</span>
                      <span className="text-[#d7e5df] font-medium">أدر المؤشر لضبط التكييف</span>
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
                        className="rounded-lg bg-[#1a2f28] px-3.5 py-1.5 text-sm font-semibold text-[#d7e5df] hover:bg-[#27443a] cursor-pointer"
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
                            ? 'bg-[#4CA585] text-[#07130f]'
                            : 'bg-[#1a2f28] text-[#b9cdc5]'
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
                        className="rounded-lg bg-[#1a2f28] px-3.5 py-1.5 text-sm font-semibold text-[#d7e5df] hover:bg-[#27443a] cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* SWIMMING POOL WATER TEMPERATURE CONTROL */}
              {activeOverlay.type === 'pool_control' && (
                <div className="space-y-3">
                  <div className="rounded-2xl border border-[#38bdf8]/25 bg-[#0b1613] p-4 text-center">
                    <div className="flex items-center justify-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8fa8a0]">
                      <Waves className="h-3.5 w-3.5 text-[#38bdf8]" />
                      Current Water Temperature
                    </div>
                    <div className="mt-1 font-mono text-5xl font-bold tabular-nums text-[#eef5f2]">
                      {knx.poolWaterTemp.toFixed(1)}
                      <span className="ml-1 text-2xl font-semibold text-[#8fa8a0]">°C</span>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center justify-center gap-2 text-[11px]">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-semibold ${
                          !knx.poolHeaterOn
                            ? 'bg-white/5 text-[#8fa8a0]'
                            : poolStatus === 'At Target'
                            ? 'bg-[#10b981]/15 text-[#6ee7b7]'
                            : 'bg-[#f59e0b]/15 text-[#fbbf24]'
                        }`}
                      >
                        <Flame className="h-3 w-3" />
                        {knx.poolHeaterOn ? `Heat Pump ON · ${poolStatus}` : 'Heat Pump OFF'}
                      </span>
                      <span className="font-mono text-[#a6c7c8]">
                        Target {knx.poolTargetTemp.toFixed(1)}°C
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2.5 rounded-xl border border-white/5 bg-[#0f1c17]/90 p-3">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-medium text-[#d7e5df]">
                        ضبط درجة الحرارة المطلوبة
                      </span>
                      <span className="font-mono text-xs tabular-nums text-[#8fe0c2]">
                        {knx.poolTargetTemp.toFixed(1)}°C
                      </span>
                    </div>
                    <input
                      type="range"
                      min={18}
                      max={34}
                      step={0.5}
                      value={knx.poolTargetTemp}
                      onChange={(e) => onSetPoolTarget(Number(e.target.value))}
                      className="knx-slider w-full"
                    />
                    <div className="flex items-center justify-between text-[10px] text-[#6d8a82]">
                      <span>18°C</span>
                      <span>26°C</span>
                      <span>34°C</span>
                    </div>

                    <div className="grid grid-cols-4 gap-1.5 pt-1">
                      {[
                        { temp: 26, label: '26° Comfort' },
                        { temp: 28, label: '28° Warm' },
                        { temp: 30, label: '30° Spa' },
                        { temp: 32, label: '32° Hot' },
                      ].map((preset) => (
                        <button
                          key={preset.temp}
                          type="button"
                          onClick={() => onSetPoolTarget(preset.temp)}
                          className={`rounded-lg border px-1.5 py-1.5 text-[10px] font-semibold transition-colors cursor-pointer ${
                            Math.abs(knx.poolTargetTemp - preset.temp) < 0.25
                              ? 'border-[#38bdf8]/50 bg-[#0ea5e9]/15 text-[#bae6fd]'
                              : 'border-white/5 bg-[#1a2f28] text-[#b9cdc5] hover:bg-[#27443a]'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onSetPoolTarget(knx.poolTargetTemp - 0.5)}
                        className="rounded-lg bg-[#1a2f28] px-3.5 py-1.5 text-sm font-semibold text-[#d7e5df] hover:bg-[#27443a] cursor-pointer"
                      >
                        −
                      </button>
                      <button
                        type="button"
                        onClick={onTogglePoolHeater}
                        className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                          knx.poolHeaterOn
                            ? 'bg-[#4CA585] text-[#07130f]'
                            : 'bg-[#1a2f28] text-[#b9cdc5] hover:bg-[#27443a]'
                        }`}
                      >
                        {knx.poolHeaterOn ? 'Heat Pump ON' : 'Heat Pump OFF'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onSetPoolTarget(knx.poolTargetTemp + 0.5)}
                        className="rounded-lg bg-[#1a2f28] px-3.5 py-1.5 text-sm font-semibold text-[#d7e5df] hover:bg-[#27443a] cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                    <p className="text-center text-[10px] leading-relaxed text-[#6d8a82]">
                      Water temperature updates gradually toward the target while the heat pump is ON (18–34°C).
                    </p>
                  </div>
                </div>
              )}

              {/* ALEXA LIVE VOICE RECOGNITION + QUICK COMMANDS */}
              {activeOverlay.type === 'alexa' && (
                <div className="space-y-2.5">
                  <div className="space-y-2.5 rounded-xl border border-[#5D777A]/40 bg-[#0c1915] p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[#d7e5df]">
                        {voiceUiAr ? 'التحدث مع Alexa · Real Voice' : 'Talk to Alexa · Real Voice'}
                      </span>
                      {arabicVoiceEnabled ? (
                        <div className="flex items-center gap-0.5 rounded-md border border-white/5 bg-[#12211c] p-0.5">
                          {(['ar-EG', 'en-US'] as const).map((lang) => (
                            <button
                              key={lang}
                              type="button"
                              onClick={() => handleVoiceLanguageChange(lang)}
                              className={`rounded px-2 py-0.5 text-[10px] font-semibold transition-colors cursor-pointer ${
                                voiceLang === lang
                                  ? 'bg-[#4CA585] text-[#07130f]'
                                  : 'text-[#8fa8a0] hover:text-white'
                              }`}
                            >
                              {lang === 'ar-EG' ? 'AR مصري' : 'EN'}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <span className="rounded-md border border-white/5 bg-[#12211c] px-2 py-0.5 text-[10px] font-semibold text-[#8fa8a0]">
                          EN
                        </span>
                      )}
                    </div>

                    <div className="flex flex-col items-center gap-2 py-1">
                      <button
                        type="button"
                        onClick={() =>
                          voiceListening ? stopVoiceListening() : startVoiceListening()
                        }
                        aria-label={
                          voiceListening ? 'Stop voice listening' : 'Start voice listening'
                        }
                        className={`flex h-16 w-16 items-center justify-center rounded-full border-2 transition-all cursor-pointer ${
                          voiceListening
                            ? 'animate-pulse border-[#6fd3ae] bg-[#4CA585]/25 text-[#8fe0c2] shadow-[0_0_0_6px_rgba(76,165,133,0.15)]'
                            : voiceSupported
                            ? 'border-[#7fa4a6]/50 bg-[#12211c] text-[#a6c7c8] hover:border-[#6fd3ae] hover:text-[#8fe0c2]'
                            : 'border-white/10 bg-[#12211c] text-[#6d8a82]'
                        }`}
                      >
                        {voiceListening ? (
                          <Square className="h-6 w-6" />
                        ) : (
                          <Mic className="h-7 w-7" />
                        )}
                      </button>
                      <p className="text-center text-[11px] font-medium text-[#d7e5df]">
                        {voiceListening
                          ? voiceUiAr
                            ? 'جاري الاستماع... اتكلم الآن'
                            : 'Listening... speak now'
                          : voiceSupported
                          ? voiceUiAr
                            ? 'اضغط المايك واتكلم بالعربي أو الإنجليزي'
                            : `Tap the mic and speak ${
                                arabicVoiceEnabled ? 'in English or Arabic' : 'in English'
                              }`
                          : voiceUiAr
                          ? 'التعرف الصوتي غير مدعوم في المتصفح ده — اكتب الأمر بالأسفل'
                          : 'Voice recognition is not supported in this browser — type the command below'}
                      </p>
                      {voiceListening && voiceInterim && (
                        <p
                          dir="auto"
                          className="max-w-full rounded-lg bg-[#12211c] px-2.5 py-1.5 text-center text-xs text-[#c9dede]"
                        >
                          {voiceInterim}
                        </p>
                      )}
                      {voiceHeard && (
                        <p dir="auto" className="text-center text-[10px] text-[#6d8a82]">
                          {voiceUiAr ? 'سمعت:' : 'Heard:'}{' '}
                          <span className="text-[#a6c7c8]">"{voiceHeard}"</span>
                        </p>
                      )}
                    </div>

                    {voiceError && (
                      <div className="flex items-start gap-1.5 rounded-lg border border-amber-400/30 bg-amber-400/10 px-2.5 py-1.5 text-[10px] leading-relaxed text-amber-200">
                        <AlertCircle className="mt-0.5 h-3 w-3 shrink-0" />
                        <span dir="auto">{voiceError}</span>
                      </div>
                    )}

                    {voiceFeedback && (
                      <div
                        dir="auto"
                        className={`rounded-lg border px-2.5 py-1.5 text-[11px] leading-relaxed ${
                          voiceFeedback.kind === 'success'
                            ? 'border-[#4CA585]/45 bg-[#4CA585]/15 text-[#b7ecd9]'
                            : voiceFeedback.kind === 'error'
                            ? 'border-red-400/35 bg-red-400/10 text-red-200'
                            : 'border-[#5D777A]/45 bg-[#5D777A]/15 text-[#c9dede]'
                        }`}
                      >
                        <p className="font-semibold">{voiceFeedback.title}</p>
                        {voiceFeedback.detail && (
                          <p className="text-[10px] opacity-85">{voiceFeedback.detail}</p>
                        )}
                      </div>
                    )}

                    <form onSubmit={submitVoiceText} className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={voiceText}
                        onChange={(e) => setVoiceText(e.target.value)}
                        placeholder={
                          voiceUiAr
                            ? 'أو اكتب أمر: شغلي النور / pool 30'
                            : 'Or type a command: turn on the lights / pool 30'
                        }
                        dir="auto"
                        aria-label="Type Alexa command"
                        className="min-w-0 flex-1 rounded-lg border border-white/10 bg-[#12211c] px-2.5 py-1.5 text-xs text-[#eef5f2] placeholder:text-[#6d8a82] focus:border-[#6fd3ae]/60 focus:outline-none"
                      />
                      <button
                        type="submit"
                        aria-label="Send typed command"
                        className="flex items-center justify-center rounded-lg bg-[#5D777A] px-2.5 py-1.5 text-[#07130f] hover:bg-[#7fa4a6] cursor-pointer"
                      >
                        <Send className="h-3.5 w-3.5" />
                      </button>
                    </form>

                    <p className="text-center text-[10px] leading-relaxed text-[#8fa8a0]">
                      {voiceUiAr ? (
                        <>
                          المكان الحالي:{' '}
                          <span className="font-semibold text-[#b7ecd9]">
                            {activeRoom.arabicName}
                          </span>{' '}
                          · قل «كل الفيلا» أو «كل الأنوار» لتطبيق الأمر على البيت كله.
                        </>
                      ) : (
                        <>
                          Current location:{' '}
                          <span className="font-semibold text-[#b7ecd9]">{activeRoom.name}</span> ·
                          Say "whole villa" or "all lights" to apply villa-wide.
                        </>
                      )}
                    </p>
                  </div>

                  {lastAlexaExecuted && (
                    <div className="rounded-lg border border-[#5D777A]/40 bg-[#5D777A]/15 px-3 py-1.5 text-[11px] text-[#c9dede]">
                      Executed: {lastAlexaExecuted}
                    </div>
                  )}
                  <p className="text-[11px] text-[#8fa8a0]">
                    {voiceUiAr
                      ? `أو اختر أمرًا جاهزًا لتنفيذه فورًا داخل ${ovRoom.arabicName} أو لتحريك الأسانسير:`
                      : `Or pick a ready command to run instantly in ${ovRoom.name} or control the elevator:`}
                  </p>
                  <div className="space-y-1.5">
                    {alexaCmds.map((cmd) => {
                      const isElevator =
                        cmd.effect === 'elevator_1f' || cmd.effect === 'elevator_gf';
                      const cmdLabel = voiceUiAr
                        ? cmd.arabicLabel
                        : cmd.englishLabel ?? cmd.phrase;
                      return (
                        <button
                          key={cmd.id}
                          type="button"
                          onClick={() => {
                            onExecuteAlexaCommand(ovRoom.id, cmd);
                            setLastAlexaExecuted(cmdLabel);
                          }}
                          className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-colors cursor-pointer ${
                            isElevator
                              ? 'border-[#4CA585]/35 bg-[#4CA585]/10 hover:bg-[#4CA585]/20'
                              : 'border-white/10 bg-[#12211c] hover:border-[#7fa4a6]/50 hover:bg-[#1a2f28]'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-medium text-[#eef5f2]">
                              {cmdLabel}
                            </p>
                            <p className="truncate font-mono text-[10px] text-[#a6c7c8]/90">
                              "{cmd.phrase}"
                            </p>
                          </div>
                          <Mic className="h-3.5 w-3.5 shrink-0 text-[#7fa4a6]" />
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
                    className="flex flex-col items-center rounded-xl border border-[#7fa4a6]/25 p-4 text-center"
                    style={{
                      background:
                        'linear-gradient(160deg, rgba(15,30,25,0.98) 0%, rgba(7,15,12,0.98) 100%)',
                    }}
                  >
                    <div
                      className={`mb-2.5 flex h-20 w-20 items-center justify-center rounded-2xl border-2 transition-colors ${
                        faceScanStatus === 'verified'
                          ? 'border-[#6fd3ae] bg-[#4CA585]/15 text-[#8fe0c2]'
                          : faceScanStatus === 'scanning'
                          ? 'border-[#7fa4a6] bg-[#5D777A]/20 text-[#a6c7c8]'
                          : 'border-[#7fa4a6]/40 bg-slate-900/80 text-[#a6c7c8]'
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
                    <p className="mt-0.5 font-mono text-[10px] text-[#a6c7c8]/80">
                      {activeOverlay.doorLabel}
                    </p>
                  </div>

                  {/* Authorized Resident Profile */}
                  <div className="rounded-xl border border-white/5 bg-[#0f1c17]/90 p-3 space-y-2">
                    <span className="text-[11px] font-medium text-[#8fa8a0]">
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
                              ? 'bg-[#5D777A]/25 text-[#c9dede] border border-[#7fa4a6]/50'
                              : 'bg-[#1a2f28] text-[#8fa8a0] hover:text-[#d7e5df]'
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
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#5D777A] px-3 py-2.5 text-xs font-semibold text-[#07130f] hover:bg-[#7fa4a6] transition-colors cursor-pointer"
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
                      className="flex items-center justify-center gap-1 rounded-xl border border-[#4CA585]/40 bg-[#4CA585]/15 px-3 py-2.5 text-xs font-semibold text-[#8fe0c2] hover:bg-[#4CA585]/25 cursor-pointer"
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
            className="pointer-events-none flex items-center gap-2.5 rounded-lg border border-[#6fd3ae]/40 px-3.5 py-2 text-xs shadow-lg"
            style={{ backgroundColor: 'rgba(11, 24, 20, 0.94)' }}
          >
            <span className="font-semibold text-[#8fe0c2]">
              {hoveredItem.type === 'pool'
                ? `Swimming Pool · Water ${knx.poolWaterTemp.toFixed(1)}°C`
                : hoveredItem.label}
            </span>
            <span className="text-[#6d8a82]" aria-hidden="true">
              ·
            </span>
            <span className="text-[#b9cdc5]">
              {hoveredItem.type === 'pool'
                ? `Current water temperature · Click to adjust (Target ${knx.poolTargetTemp.toFixed(1)}°C)`
                : hoveredItem.sublabel}
            </span>
          </div>
        )}

        {/* Collapse / Expand Toggle Handle */}
        <button
          type="button"
          onClick={onToggleDock}
          className="pointer-events-auto flex items-center gap-1.5 rounded-t-lg border border-b-0 border-white/10 px-3.5 py-1 text-xs font-medium text-[#b9cdc5] hover:text-white transition-colors cursor-pointer"
          style={{ backgroundColor: 'rgba(11, 24, 20, 0.92)' }}
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="h-3.5 w-3.5 text-[#6fd3ae]" />
              Show KNX Controls (H)
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5 text-[#6fd3ae]" />
              Hide Controls (H)
            </>
          )}
        </button>

        {/* Main Unified Bottom Control Dock */}
        {!dockCollapsed && (
          <div
            className="pointer-events-auto w-full max-w-[940px] rounded-2xl border border-white/10 p-3.5 shadow-2xl"
            style={{ backgroundColor: 'rgba(11, 24, 20, 0.92)' }}
          >
            {/* Dock Tab Header */}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
              <div className="flex items-center gap-1 rounded-lg bg-[#12211c] p-1">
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
                        ? 'bg-[#1a2f28] text-[#8fe0c2]'
                        : 'text-[#8fa8a0] hover:text-[#d7e5df]'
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
                  className="flex items-center gap-1 rounded-md border border-[#4CA585]/40 bg-[#4CA585]/15 px-2.5 py-1 text-[11px] font-medium text-[#8fe0c2] hover:bg-[#4CA585]/25 cursor-pointer"
                >
                  <Monitor className="h-3 w-3" />
                  شاشة الغرفة
                </button>
                {roomState?.hasHvac && (
                  <button
                    type="button"
                    onClick={() => onOpenOverlay({ type: 'hvac_dial', roomId: activeRoomId })}
                    className="flex items-center gap-1 rounded-md border border-[#4CA585]/40 bg-[#4CA585]/15 px-2.5 py-1 text-[11px] font-medium text-[#8fe0c2] hover:bg-[#4CA585]/25 cursor-pointer"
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
                    className="flex items-center gap-1 rounded-md border border-[#5D777A]/40 bg-[#5D777A]/15 px-2.5 py-1 text-[11px] font-medium text-[#a6c7c8] hover:bg-[#5D777A]/25 cursor-pointer"
                  >
                    <ScanFace className="h-3 w-3" />
                    Face ID
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onOpenOverlay({ type: 'alexa', roomId: activeRoomId })}
                  className="flex items-center gap-1 rounded-md border border-[#5D777A]/40 bg-[#5D777A]/15 px-2.5 py-1 text-[11px] font-medium text-[#a6c7c8] hover:bg-[#5D777A]/25 cursor-pointer"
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
                <div className="rounded-xl border border-white/5 bg-[#0f1c17]/85 p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-medium text-[#d7e5df]">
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
                          ? 'bg-[#4CA585] text-[#07130f]'
                          : 'bg-[#1a2f28] text-[#8fa8a0]'
                      }`}
                    >
                      {roomState.lightOn ? 'ON' : 'OFF'}
                    </button>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-[#8fa8a0]">
                      <span>Dimmer</span>
                      <span className="font-mono tabular-nums text-[#d7e5df]">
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
                            ? 'bg-[#4CA585]/20 text-[#8fe0c2] border border-[#4CA585]/40'
                            : 'bg-[#1a2f28] text-[#8fa8a0]'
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
                        className="rounded bg-[#1a2f28] px-2 py-1 font-mono text-[11px] text-[#b9cdc5] hover:text-white cursor-pointer"
                      >
                        {roomState.colorTemp}K
                      </button>
                    </div>
                  </div>
                </div>

                {/* Motorized Curtains & Blinds */}
                <div className="rounded-xl border border-white/5 bg-[#0f1c17]/85 p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-medium text-[#d7e5df]">
                      Motorized Curtains
                    </span>
                    <span className="font-mono text-xs tabular-nums text-[#a6c7c8]">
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
                          className="flex-1 rounded bg-[#1a2f28] py-1 text-[11px] text-[#b9cdc5] hover:bg-[#27443a] cursor-pointer"
                        >
                          Close
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateRoom(activeRoomId, { curtainOpen: 50 }, 'Curtains 50%')
                          }
                          className="flex-1 rounded bg-[#1a2f28] py-1 text-[11px] text-[#b9cdc5] hover:bg-[#27443a] cursor-pointer"
                        >
                          50%
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateRoom(activeRoomId, { curtainOpen: 100 }, 'Curtains Opened')
                          }
                          className="flex-1 rounded bg-[#1a2f28] py-1 text-[11px] text-[#b9cdc5] hover:bg-[#27443a] cursor-pointer"
                        >
                          Open
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-[#6d8a82]">
                      No motorized blinds in this interior zone.
                    </p>
                  )}
                </div>

                {/* Smart TV & Alexa */}
                <div className="rounded-xl border border-white/5 bg-[#0f1c17]/85 p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-medium text-[#d7e5df]">
                      <Tv className="h-3.5 w-3.5 text-[#7fa4a6]" />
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
                            ? 'bg-[#5D777A] text-[#07130f]'
                            : 'bg-[#1a2f28] text-[#8fa8a0]'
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
                              ? 'bg-[#5D777A]/20 text-[#a6c7c8] border border-[#5D777A]/40'
                              : 'bg-[#1a2f28] text-[#8fa8a0] hover:text-[#d7e5df]'
                          }`}
                        >
                          CH 0{ch + 1}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-[#6d8a82]">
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
                          ? 'bg-[#5D777A]/20 text-[#a6c7c8] border border-[#5D777A]/30'
                          : 'bg-[#1a2f28] text-[#a6c7c8] hover:bg-[#27443a]'
                      }`}
                    >
                      أوامر Alexa الجاهزة
                    </button>
                  )}
                </div>

                {/* HVAC & Door Lock */}
                <div className="rounded-xl border border-white/5 bg-[#0f1c17]/85 p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-medium text-[#d7e5df]">
                      <Thermometer className="h-3.5 w-3.5 text-[#6fd3ae]" />
                      HVAC & Lock
                    </span>
                    <span className="font-mono text-xs tabular-nums text-[#8fe0c2]">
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
                      className="rounded bg-[#1a2f28] px-2.5 py-1 text-xs text-[#d7e5df] hover:bg-[#27443a] cursor-pointer"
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
                          ? 'bg-[#4CA585]/20 text-[#8fe0c2] border border-[#4CA585]/30'
                          : 'bg-[#1a2f28] text-[#8fa8a0]'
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
                      className="rounded bg-[#1a2f28] px-2.5 py-1 text-xs text-[#d7e5df] hover:bg-[#27443a] cursor-pointer"
                    >
                      +
                    </button>
                  </div>

                  {roomState.hasLock && (
                    <div className="mt-2 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          if (roomState.doorLocked) {
                            onOpenOverlay({
                              type: 'face_id',
                              roomId: activeRoomId,
                              doorLabel:
                                activeRoomId === 'foyer' ? 'Main Villa Entrance Door' : activeRoom.name,
                            });
                            return;
                          }
                          onUpdateRoom(
                            activeRoomId,
                            { doorOpen: !roomState.doorOpen },
                            `Door ${!roomState.doorOpen ? 'Opened' : 'Closed'}`
                          );
                        }}
                        className="flex flex-1 items-center justify-center gap-1 rounded bg-[#1a2f28] py-1 text-[11px] text-[#d7e5df] hover:bg-[#27443a] cursor-pointer"
                        title={
                          roomState.doorLocked
                            ? 'Door is locked — authenticate via Face ID / Access Control'
                            : undefined
                        }
                      >
                        {roomState.doorLocked ? (
                          <Lock className="h-3 w-3 text-[#f59e0b]" />
                        ) : (
                          <DoorOpen className="h-3 w-3" />
                        )}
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
                            ? 'bg-[#4CA585]/20 text-[#8fe0c2] border border-[#4CA585]/40'
                            : 'bg-[#4CA585]/20 text-[#8fe0c2] border border-[#4CA585]/40'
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
                            ? 'border-[#4CA585] bg-[#4CA585]/15 text-[#b7ecd9]'
                            : 'border-white/5 bg-[#0f1c17]/85 text-[#d7e5df] hover:border-white/20'
                        }`}
                      >
                        <span className="text-xs font-semibold">{sc.name}</span>
                        <span className="mt-0.5 text-[11px] leading-tight text-[#8fa8a0] line-clamp-2">
                          {sc.subtitle}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#38bdf8]/20 bg-[#0f1c17]/75 px-3 py-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#b9cdc5]">
                    <Waves className="h-4 w-4 text-[#38bdf8]" />
                    <span>Swimming Pool · Water Temperature</span>
                    <span className="font-mono text-sm font-semibold tabular-nums text-[#eef5f2]">
                      {knx.poolWaterTemp.toFixed(1)}°C
                    </span>
                    <span className="text-[11px] text-[#8fa8a0]">
                      → Target {knx.poolTargetTemp.toFixed(1)}°C
                    </span>
                    {knx.poolHeaterOn && (
                      <span className="rounded-full bg-[#f59e0b]/15 px-2 py-0.5 text-[10px] font-semibold text-[#fbbf24]">
                        {Math.abs(knx.poolTargetTemp - knx.poolWaterTemp) < 0.05
                          ? 'At Target'
                          : knx.poolTargetTemp > knx.poolWaterTemp
                          ? 'Heating'
                          : 'Cooling'}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onSetPoolTarget(knx.poolTargetTemp - 0.5)}
                      aria-label="Decrease pool target temperature"
                      className="rounded-md bg-[#1a2f28] px-2.5 py-1 text-xs font-semibold text-[#d7e5df] hover:bg-[#27443a] cursor-pointer"
                    >
                      −
                    </button>
                    <button
                      type="button"
                      onClick={onTogglePoolHeater}
                      className={`rounded-md px-3 py-1 text-xs font-medium cursor-pointer ${
                        knx.poolHeaterOn
                          ? 'bg-[#4CA585] text-[#07130f]'
                          : 'bg-[#1a2f28] text-[#b9cdc5] hover:text-white'
                      }`}
                    >
                      Pool Heater: {knx.poolHeaterOn ? 'ON' : 'OFF'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetPoolTarget(knx.poolTargetTemp + 0.5)}
                      aria-label="Increase pool target temperature"
                      className="rounded-md bg-[#1a2f28] px-2.5 py-1 text-xs font-semibold text-[#d7e5df] hover:bg-[#27443a] cursor-pointer"
                    >
                      +
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenOverlay({ type: 'pool_control' })}
                      className="rounded-md bg-[#0ea5e9]/20 px-3 py-1 text-xs font-medium text-[#bae6fd] hover:bg-[#0ea5e9]/30 cursor-pointer"
                    >
                      Open Pool Control
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/5 bg-[#0f1c17]/75 px-3 py-2">
                  <span className="text-xs text-[#b9cdc5]">
                    Outdoor Terrace & Garden (Hetafe / Cinema)
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={onToggleOutdoorCinema}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
                        knx.outdoorCinemaOn
                          ? 'bg-[#5D777A] text-[#07130f]'
                          : 'bg-[#1a2f28] text-[#b9cdc5]'
                      }`}
                    >
                      Outdoor Cinema: {knx.outdoorCinemaOn ? 'ON' : 'OFF'}
                    </button>
                    <button
                      type="button"
                      onClick={onToggleOutdoorHetafe}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
                        knx.outdoorHetafeOn
                          ? 'bg-[#4CA585] text-[#07130f]'
                          : 'bg-[#1a2f28] text-[#b9cdc5]'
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
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/5 bg-[#0f1c17]/85 px-3 py-2">
                  <div className="flex items-center gap-2 text-xs text-[#d7e5df]">
                    <Layers className="h-4 w-4 text-[#6fd3ae]" />
                    <span>Glass Residential Elevator</span>
                    <span className="text-[#6d8a82]" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-mono text-[#8fe0c2]">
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
                          ? 'bg-[#4CA585] text-[#07130f]'
                          : 'bg-[#1a2f28] text-[#b9cdc5] hover:text-white'
                      }`}
                    >
                      Send GF
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleElevatorFloor(1)}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                        knx.elevatorFloor === 1
                          ? 'bg-[#4CA585] text-[#07130f]'
                          : 'bg-[#1a2f28] text-[#b9cdc5] hover:text-white'
                      }`}
                    >
                      Send 1F
                    </button>
                    <button
                      type="button"
                      onClick={onToggleElevatorDoors}
                      className="rounded-md bg-[#1a2f28] px-2.5 py-1 text-xs font-medium text-[#d7e5df] hover:bg-[#27443a] cursor-pointer"
                    >
                      {knx.elevatorDoorsOpen ? 'Close Doors' : 'Open Doors'}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div>
                    <p className="mb-1 text-[11px] font-medium text-[#8fa8a0]">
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
                              ? 'bg-[#4CA585] text-[#07130f]'
                              : 'bg-[#1a2f28]/90 text-[#b9cdc5] hover:bg-[#27443a]'
                          }`}
                        >
                          {r.name.replace(' (Main Lounge)', '').replace(' (Reception)', '')}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="mb-1 text-[11px] font-medium text-[#8fa8a0]">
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
                              ? 'bg-[#4CA585] text-[#07130f]'
                              : 'bg-[#1a2f28]/90 text-[#b9cdc5] hover:bg-[#27443a]'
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
                <div className="space-y-2.5 rounded-xl border border-white/5 bg-[#0f1c17]/85 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#d7e5df]">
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
                              ? 'bg-[#4CA585] text-[#07130f]'
                              : 'bg-[#1a2f28] text-[#b9cdc5]'
                          }`}
                        >
                          <Icon className="h-3 w-3" />
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <div className="flex items-center gap-2 text-xs text-[#b9cdc5]">
                      <Eye className="h-3.5 w-3.5 text-[#6fd3ae]" />
                      <span>PIR Motion Auto-Lighting</span>
                    </div>
                    <button
                      type="button"
                      onClick={onToggleAutoPresence}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                        knx.autoPresenceLighting
                          ? 'bg-[#4CA585]/20 text-[#8fe0c2] border border-[#4CA585]/40'
                          : 'bg-[#1a2f28] text-[#8fa8a0]'
                      }`}
                    >
                      {knx.autoPresenceLighting ? 'Active' : 'Manual'}
                    </button>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <div className="flex items-center gap-2 text-xs text-[#b9cdc5]">
                      <Flame className="h-3.5 w-3.5 text-orange-400" />
                      <span>Kitchen Water & Gas Sensor</span>
                    </div>
                    <button
                      type="button"
                      onClick={onTriggerLeakTest}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                        knx.gasWaterAlert
                          ? 'bg-red-500 text-white'
                          : 'bg-[#1a2f28] text-[#b9cdc5] hover:bg-[#27443a]'
                      }`}
                    >
                      {knx.gasWaterAlert ? 'Reset Shutoff Valve' : 'Simulate Leak Alert'}
                    </button>
                  </div>
                </div>

                {/* Live KNX Group Address Bus Monitor */}
                <div className="rounded-xl border border-white/5 bg-[#0f1c17]/85 p-3">
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-xs font-medium text-[#d7e5df]">
                      KNX Bus Telegrams
                    </span>
                    <span className="font-mono text-[11px] text-[#8fa8a0]">
                      TP1 · 9600 bps
                    </span>
                  </div>
                  <div className="max-h-24 space-y-1 overflow-y-auto pr-1 font-mono text-[11px] tabular-nums">
                    {knxLogs.slice(0, 5).map((log) => (
                      <div
                        key={log.id}
                        className="flex items-center justify-between gap-2 text-[#8fa8a0]"
                      >
                        <span className="text-[#6fd3ae] shrink-0">{log.groupAddress}</span>
                        <span className="truncate text-[#d7e5df]">
                          {log.room}: {log.action}
                        </span>
                        <span className="text-[#6d8a82] shrink-0">{log.timestamp}</span>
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
