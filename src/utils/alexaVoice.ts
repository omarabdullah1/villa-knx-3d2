import { ROOM_BOUNDS } from '../data/villaLayout';
import type { AlexaCommand, RoomId } from '../types/knx';

export type VoiceLanguage = 'ar-EG' | 'en-US';

export interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

export interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

export interface SpeechRecognitionResultListLike {
  length: number;
  [index: number]: SpeechRecognitionResultLike;
}

export interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: SpeechRecognitionResultListLike;
}

export interface SpeechRecognitionErrorEventLike {
  error: string;
  message?: string;
}

export interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  onnomatch: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

export type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

export function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

const ARABIC_DIACRITICS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;

export function normalizeSpeechText(input: string): string {
  return input
    .toLowerCase()
    .replace(ARABIC_DIACRITICS, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ئ/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ة/g, 'ه')
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٫,]/g, '.')
    .replace(/[^\p{L}\p{N}\s.]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const normWords = (words: string[]): string[] => words.map(normalizeSpeechText);

const WAKE_WORDS = new Set(['alexa', 'hey', 'echo', 'يا', 'اليكسا', 'الكاسا', 'اكسا', 'اليکسا']);

function stripWakeWords(text: string): string {
  return text
    .split(' ')
    .filter((tok) => tok && !WAKE_WORDS.has(tok))
    .join(' ')
    .trim();
}

const ON_WORDS = normWords([
  'شغل',
  'شغلي',
  'شغلوا',
  'شعل',
  'شعلي',
  'ولع',
  'ولعي',
  'افتح',
  'افتحي',
  'فتح',
  'تشغيل',
  'فعل',
  'فعلي',
  'وصله',
  'on',
  'turn on',
  'switch on',
  'enable',
  'activate',
  'start',
  'open',
]);

const OFF_WORDS = normWords([
  'طفي',
  'طفيلي',
  'اطفي',
  'اطفيلي',
  'اقفل',
  'اقفلي',
  'اغلق',
  'اغلقي',
  'اوقف',
  'وقفي',
  'بند',
  'بندي',
  'طفئ',
  'غلق',
  'off',
  'turn off',
  'switch off',
  'disable',
  'deactivate',
  'stop',
  'close',
  'shut',
]);

const LOCK_WORDS = normWords([
  'اقفل',
  'اقفلي',
  'قفل',
  'بغلق',
  'اغلق',
  'اربط',
  'امن',
  'lock',
  'secure',
  'lock door',
  'close',
  'shut',
]);

const UNLOCK_OPEN_WORDS = normWords([
  'افتح',
  'افتحي',
  'فتح',
  'الغاء القفل',
  'unlock',
  'open',
  'open door',
]);

const DIM_WORDS = normWords([
  'خفف',
  'خففي',
  'هدي',
  'هاديه',
  'هادئ',
  'خافت',
  'خفيف',
  'dim',
  'dimmed',
  'soft',
  'relax',
  'low',
]);

const LIGHT_WORDS = normWords([
  'نور',
  'انوار',
  'اضاءه',
  'اضاء',
  'اضاءات',
  'لمبه',
  'لمبات',
  'لمض',
  'light',
  'lights',
  'lighting',
  'lamp',
  'lamps',
]);

const CURTAIN_WORDS = normWords([
  'ستائر',
  'ستاره',
  'شاتر',
  'شاترز',
  'شيش',
  'بليند',
  'curtain',
  'curtains',
  'shutter',
  'shutters',
  'blinds',
  'blind',
  'drape',
  'drapes',
]);

const TV_WORDS = normWords([
  'تليفزيون',
  'تلفزيون',
  'تلفاز',
  'شاشه',
  'tv',
  'television',
  'screen',
]);

const AC_WORDS = normWords([
  'تكييف',
  'مكيف',
  'تكييفات',
  'ac',
  'air conditioner',
  'air conditioning',
  'hvac',
  'cooling',
  'cool',
  'chill',
  'تبريد',
  'بروده',
  'بردي',
  'برد',
  'بارد',
  'براده',
]);

const DOOR_WORDS = normWords([
  'باب',
  'قفل',
  'door',
  'lock',
  'unlock',
  'entrance door',
  'main door',
]);

const ELEVATOR_WORDS = normWords(['اسانسير', 'اصانسير', 'مصعد', 'elevator', 'lift']);

const FLOOR_1_WORDS = normWords([
  'الاول',
  'اول',
  'فوق',
  'فوقاني',
  'first',
  'first floor',
  'upper',
  '1',
]);

const FLOOR_0_WORDS = normWords([
  'الارضي',
  'ارضي',
  'تحت',
  'تحتاني',
  'ground',
  'ground floor',
  'gf',
  '0',
]);

const SENSOR_WORDS = normWords([
  'حساس',
  'حساسات',
  'تسريب',
  'غاز',
  'ميه',
  'مياه',
  'sensor',
  'sensors',
  'leak',
  'gas',
  'water sensor',
  'gas sensor',
]);

const POOL_WORDS = normWords([
  'مسبح',
  'pool',
  'swimming pool',
  'poolside',
  'pool water',
  'water temp',
  'pool temp',
]);

const HEATER_WORDS = normWords([
  'سخان',
  'تسخين',
  'سخن',
  'سخني',
  'هيتر',
  'heater',
  'heat pump',
  'heating',
  'heat',
]);

const POOL_STATUS_WORDS = normWords([
  'درجه',
  'حراره',
  'كام',
  'temperature',
  'temp',
  'status',
  'حاله',
  'what',
  'how',
  'اخبار',
]);

const SCENE_CINEMA_WORDS = normWords([
  'سينما',
  'سينما نايت',
  'cinema',
  'cinema night',
  'movie',
  'فيلم',
  'فيلم نايت',
]);

const SCENE_NIGHT_WORDS = normWords([
  'good night',
  'goodnight',
  'night mode',
  'night',
  'تصبح علي خير',
  'نوم',
  'النوم',
  'sleep',
  'نايت',
]);

const SCENE_WELCOME_WORDS = normWords([
  'welcome',
  'welcome home',
  'back home',
  'ترحيب',
  'مشهد الترحيب',
  'رجعت',
  'وصلت',
  'home scene',
]);

const SCENE_AWAY_WORDS = normWords([
  'away',
  'security',
  'away mode',
  'امان',
  'الامان',
  'مسافر',
  'سفر',
  'خرجت',
  'اقفل البيت',
  'اقفل الفيلا',
  'lock all',
  'lock everything',
]);

const SCENE_MORNING_WORDS = normWords([
  'good morning',
  'morning',
  'morning scene',
  'صباح الخير',
  'صباح',
  'الصباح',
]);

const VILLA_EXPLICIT_WORDS = normWords([
  'كل الفيلا',
  'الفيلا كلها',
  'الفيلا',
  'فيلا',
  'البيت كله',
  'كل البيت',
  'البيت',
  'كل المكان',
  'كل الغرف',
  'كل الاوض',
  'whole villa',
  'whole house',
  'entire villa',
  'entire house',
  'everywhere',
  'all rooms',
  'every room',
  'villa wide',
]);

const VILLA_ALL_WORDS = normWords([
  'كل الانوار',
  'كل الاضاءه',
  'كل الاضاءات',
  'كل الشاترات',
  'كل الستائر',
  'all lights',
  'all the lights',
  'all curtains',
  'all blinds',
  'all',
]);

const ROOM_EXTRA_KEYWORDS: Partial<Record<RoomId, string[]>> = {
  living01: ['living 01', 'living 1', 'living room', 'living', 'main lounge', 'الصاله', 'الليفينج', 'ليفينج', 'المعيشه'],
  living02: ['living 02', 'living 2', 'reception', 'ريسبشن', 'الاستقبال', 'صاله الاستقبال'],
  dining: ['dining', 'dining room', 'سفره', 'السفره', 'الطعام', 'دايننج', 'طعام'],
  foyer: ['foyer', 'entrance', 'المدخل', 'الفوتر', 'انترانس'],
  kitchen: ['kitchen', 'المطبخ', 'مطبخ'],
  breakfast: ['breakfast', 'الفطار', 'فطار', 'بريكفاست'],
  guest_bed: ['guest bedroom', 'guest bed', 'غرفه الضيوف', 'اوضه الضيوف', 'ضيوف'],
  guest_bath: ['guest bath', 'powder', 'حمام الضيوف', 'حمام'],
  staff_wing: ['staff', 'service', 'الخدم', 'الستاف', 'الغرفه الخدميه', 'كهربا'],
  outdoor_cinema: ['outdoor cinema', 'cinema', 'poolside', 'السينما الخارجيه', 'السينما', 'بجانب المسبح'],
  family_living: ['family living', 'family room', 'الصاله العايليه', 'العايليه', 'فاميلي'],
  master_bed: ['master bedroom', 'master bed', 'master', 'bedroom', 'غرفه النوم الرئيسيه', 'اوضه النوم الرئيسيه', 'غرفه النوم', 'اوضه النوم', 'ماستر'],
  master_bath: ['master bath', 'master bathroom', 'حمام الماستر', 'حمام رئيسي'],
  rossella_bed: ['rossella', 'روزيلا', 'روزيلا'],
  rebecca_bed: ['rebecca', 'ريبيكا', 'ريبكا'],
  alessandro_bed: ['alessandro', 'اليساندرو', 'الساندرو', 'اليساندرو'],
  upper_hall: ['upper hall', 'upstairs', 'الاعلى', 'الصاله العلويه'],
};

interface RoomKeyword {
  roomId: RoomId;
  keyword: string;
}

const ROOM_KEYWORDS: RoomKeyword[] = (() => {
  const list: RoomKeyword[] = [];
  ROOM_BOUNDS.forEach((room) => {
    const raw = [
      room.name,
      room.arabicName,
      ...(ROOM_EXTRA_KEYWORDS[room.id] ?? []),
    ];
    raw.forEach((kw) => {
      const normalized = normalizeSpeechText(kw);
      if (normalized) list.push({ roomId: room.id, keyword: normalized });
    });
  });
  list.sort((a, b) => b.keyword.length - a.keyword.length);
  return list;
})();

function isArabicWord(word: string): boolean {
  return /^[\u0600-\u06FF]/.test(word);
}

function hasKeyword(padded: string, keyword: string): boolean {
  if (!keyword) return false;
  if (padded.includes(` ${keyword} `)) return true;
  if (!keyword.includes(' ') && isArabicWord(keyword)) {
    if (padded.includes(` ال${keyword} `)) return true;
  }
  return false;
}

function hasAny(padded: string, words: string[]): boolean {
  return words.some((w) => hasKeyword(padded, w));
}

function extractNumber(text: string): number | null {
  const m = text.match(/\d+(?:\.\d+)?/);
  if (!m) return null;
  const n = Number(m[0]);
  return Number.isFinite(n) ? n : null;
}

function findExplicitRoom(padded: string): RoomId | null {
  for (const item of ROOM_KEYWORDS) {
    if (hasKeyword(padded, item.keyword)) {
      return item.roomId;
    }
  }
  return null;
}

function makeCommand(
  rawText: string,
  effect: AlexaCommand['effect'],
  arabicLabel: string,
  englishLabel: string,
  extra: Partial<AlexaCommand> = {}
): AlexaCommand {
  return {
    id: `voice-${effect}-${Date.now()}`,
    phrase: rawText,
    arabicLabel,
    englishLabel,
    effect,
    ...extra,
  };
}

function roomArabicName(roomId: RoomId | null): string {
  if (!roomId) return '';
  return ROOM_BOUNDS.find((r) => r.id === roomId)?.arabicName ?? '';
}

function roomEnglishName(roomId: RoomId | null): string {
  if (!roomId) return '';
  return ROOM_BOUNDS.find((r) => r.id === roomId)?.name ?? '';
}

export interface ResolvedVoiceCommand {
  roomId: RoomId;
  cmd: AlexaCommand;
}

/**
 * Resolves a spoken/typed Arabic or English sentence into an executable villa command.
 * Returns null when the transcript does not match any known intent.
 */
export function resolveVoiceCommand(
  rawText: string,
  activeRoomId: RoomId,
  allowArabic = true
): ResolvedVoiceCommand | null {
  if (!allowArabic && /[\u0600-\u06FF]/.test(rawText)) return null;
  const normalized = normalizeSpeechText(rawText);
  if (!normalized) return null;
  const text = stripWakeWords(normalized);
  if (!text) return null;
  const padded = ` ${text} `;
  const num = extractNumber(text);
  const explicitRoom = findExplicitRoom(padded);
  const villaScope =
    hasAny(padded, VILLA_EXPLICIT_WORDS) ||
    (!explicitRoom && hasAny(padded, VILLA_ALL_WORDS));
  const targetRoom: RoomId = explicitRoom ?? activeRoomId;
  const pulseRoom: RoomId = villaScope ? activeRoomId : targetRoom;
  const roomName = roomArabicName(explicitRoom);
  const scopeSuffix = villaScope ? ' في الفيلا كلها' : roomName ? ` · ${roomName}` : '';
  const roomNameEn = roomEnglishName(explicitRoom);
  const scopeSuffixEn = villaScope ? ' · Whole Villa' : roomNameEn ? ` · ${roomNameEn}` : '';

  // 1. Swimming pool water temperature & heat pump
  const mentionsPool = hasAny(padded, POOL_WORDS);
  const mentionsHeater = hasAny(padded, HEATER_WORDS);
  if (mentionsPool || mentionsHeater) {
    if (mentionsPool && num !== null && num >= 10 && num <= 45) {
      const temp = Math.max(18, Math.min(34, Math.round(num * 2) / 2));
      return {
        roomId: explicitRoom ?? activeRoomId,
        cmd: makeCommand(
          rawText,
          'pool_temp',
          `ضبط حرارة المسبح على ${temp.toFixed(1)}°C`,
          `Set pool temperature to ${temp.toFixed(1)}°C`,
          { poolTemp: temp }
        ),
      };
    }
    if (mentionsHeater) {
      const wantsOff = hasAny(padded, OFF_WORDS);
      const on = wantsOff ? false : true;
      return {
        roomId: explicitRoom ?? activeRoomId,
        cmd: makeCommand(
          rawText,
          on ? 'pool_heater_on' : 'pool_heater_off',
          on ? 'تشغيل سخان المسبح' : 'إطفاء سخان المسبح',
          on ? 'Turn pool heater ON' : 'Turn pool heater OFF'
        ),
      };
    }
    if (mentionsPool && (hasAny(padded, POOL_STATUS_WORDS) || !hasAny(padded, ON_WORDS))) {
      return {
        roomId: explicitRoom ?? activeRoomId,
        cmd: makeCommand(
          rawText,
          'pool_status',
          'عرض درجة حرارة مياه المسبح',
          'Show pool water temperature'
        ),
      };
    }
  }

  // 2. Glass elevator
  if (hasAny(padded, ELEVATOR_WORDS)) {
    if (hasAny(padded, FLOOR_1_WORDS)) {
      return {
        roomId: activeRoomId,
        cmd: makeCommand(
          rawText,
          'elevator_1f',
          'إرسال الأسانسير للدور الأول',
          'Send elevator to 1st Floor'
        ),
      };
    }
    if (hasAny(padded, FLOOR_0_WORDS)) {
      return {
        roomId: activeRoomId,
        cmd: makeCommand(
          rawText,
          'elevator_gf',
          'استدعاء الأسانسير للدور الأرضي',
          'Call elevator to Ground Floor'
        ),
      };
    }
    return null;
  }

  // 3. Gas / water sensors
  if (hasAny(padded, SENSOR_WORDS)) {
    return {
      roomId: explicitRoom ?? activeRoomId,
      cmd: makeCommand(
        rawText,
        'check_sensors',
        'فحص حساسات الغاز والمياه',
        'Check gas & water sensors'
      ),
    };
  }

  // 4. Lighting (whole villa when "كل الفيلا / كل الأنوار / all lights" is said)
  if (hasAny(padded, LIGHT_WORDS)) {
    const scope = villaScope ? ('villa' as const) : undefined;
    if (hasAny(padded, DIM_WORDS)) {
      return {
        roomId: pulseRoom,
        cmd: makeCommand(
          rawText,
          'room_dim',
          `إضاءة هادئة${scopeSuffix}`,
          `Dim lighting${scopeSuffixEn}`,
          { scope }
        ),
      };
    }
    if (hasAny(padded, OFF_WORDS)) {
      return {
        roomId: pulseRoom,
        cmd: makeCommand(
          rawText,
          'room_off',
          `إطفاء الإضاءة${scopeSuffix}`,
          `Turn off lighting${scopeSuffixEn}`,
          { scope }
        ),
      };
    }
    return {
      roomId: pulseRoom,
      cmd: makeCommand(
        rawText,
        'room_bright',
        `تشغيل الإضاءة بالكامل${scopeSuffix}`,
        `Turn on lighting to 100%${scopeSuffixEn}`,
        { scope }
      ),
    };
  }

  // 5. Curtains / shutters
  if (hasAny(padded, CURTAIN_WORDS)) {
    const scope = villaScope ? ('villa' as const) : undefined;
    const wantsClose = hasAny(padded, OFF_WORDS);
    const wantsOpen = hasAny(padded, ON_WORDS);
    if (wantsClose && !wantsOpen) {
      return {
        roomId: pulseRoom,
        cmd: makeCommand(
          rawText,
          'curtains_close',
          `إغلاق الستائر والشاتر${scopeSuffix}`,
          `Close curtains & shutters${scopeSuffixEn}`,
          { scope }
        ),
      };
    }
    return {
      roomId: pulseRoom,
      cmd: makeCommand(
        rawText,
        'curtains_open',
        `فتح الستائر والشاتر${scopeSuffix}`,
        `Open curtains & shutters${scopeSuffixEn}`,
        { scope }
      ),
    };
  }

  // 6. Smart TV
  if (hasAny(padded, TV_WORDS)) {
    const scope = villaScope ? ('villa' as const) : undefined;
    const wantsOff = hasAny(padded, OFF_WORDS);
    const wantsOn = hasAny(padded, ON_WORDS);
    const desiredOn = wantsOff ? false : wantsOn ? true : undefined;
    const tvLabel =
      desiredOn === false
        ? `إغلاق التليفزيون${scopeSuffix}`
        : desiredOn === true
        ? `تشغيل التليفزيون${scopeSuffix}`
        : `تشغيل / إغلاق التليفزيون${scopeSuffix}`;
    const tvLabelEn =
      desiredOn === false
        ? `Turn the TV OFF${scopeSuffixEn}`
        : desiredOn === true
        ? `Turn the TV ON${scopeSuffixEn}`
        : `Toggle the TV${scopeSuffixEn}`;
    return {
      roomId: pulseRoom,
      cmd: makeCommand(rawText, 'tv_toggle', tvLabel, tvLabelEn, { desiredOn, scope }),
    };
  }

  // 7. Air conditioning
  if (hasAny(padded, AC_WORDS)) {
    const scope = villaScope ? ('villa' as const) : undefined;
    const targetTemp =
      num !== null && num >= 16 && num <= 32
        ? Math.max(18, Math.min(27, Math.round(num)))
        : 21;
    return {
      roomId: pulseRoom,
      cmd: makeCommand(
        rawText,
        'hvac_cool',
        `تبريد التكييف لـ ${targetTemp}°C${scopeSuffix}`,
        `Cool AC to ${targetTemp}°C${scopeSuffixEn}`,
        { targetTemp, scope }
      ),
    };
  }

  // 8. Door lock / unlock
  if (hasAny(padded, DOOR_WORDS)) {
    const targetRoom = explicitRoom ?? 'foyer';
    if (hasAny(padded, UNLOCK_OPEN_WORDS)) {
      return {
        roomId: targetRoom,
        cmd: makeCommand(
          rawText,
          'door_unlock',
          'فتح القفل والباب الذكي',
          'Unlock & open smart door'
        ),
      };
    }
    if (hasAny(padded, LOCK_WORDS)) {
      return {
        roomId: targetRoom,
        cmd: makeCommand(rawText, 'door_lock', 'قفل الباب الذكي', 'Lock smart door'),
      };
    }
    return null;
  }

  // 9. Scenes / moods
  if (hasAny(padded, SCENE_CINEMA_WORDS)) {
    return {
      roomId: activeRoomId,
      cmd: makeCommand(rawText, 'scene_cinema', 'تشغيل مود السينما', 'Activate Cinema Night'),
    };
  }
  if (hasAny(padded, SCENE_WELCOME_WORDS)) {
    return {
      roomId: activeRoomId,
      cmd: makeCommand(rawText, 'scene_welcome', 'مشهد الترحيب (Welcome)', 'Welcome Home scene'),
    };
  }
  if (hasAny(padded, SCENE_AWAY_WORDS)) {
    return {
      roomId: activeRoomId,
      cmd: makeCommand(
        rawText,
        'scene_away',
        'مشهد الأمان (Away / Security)',
        'Away / Security scene'
      ),
    };
  }
  if (hasAny(padded, SCENE_NIGHT_WORDS)) {
    return {
      roomId: activeRoomId,
      cmd: makeCommand(rawText, 'scene_night', 'وضع النوم (Good Night)', 'Good Night mode'),
    };
  }
  if (hasAny(padded, SCENE_MORNING_WORDS)) {
    return {
      roomId: activeRoomId,
      cmd: makeCommand(
        rawText,
        'scene_morning',
        'مشهد الصباح (Good Morning)',
        'Good Morning scene'
      ),
    };
  }

  return null;
}

export function speechErrorMessage(
  code: string,
  language: 'ar' | 'en' = 'ar'
): string {
  if (language === 'en') {
    switch (code) {
      case 'not-allowed':
      case 'service-not-allowed':
        return 'Microphone permission denied. Allow microphone access in your browser and try again.';
      case 'no-speech':
        return 'No speech detected. Tap the mic and speak clearly.';
      case 'audio-capture':
        return 'No microphone available or it is not connected.';
      case 'network':
        return 'Speech recognition needs an internet connection or is currently unavailable.';
      case 'language-not-supported':
        return 'The selected language is not supported in this browser. Try the other language.';
      case 'aborted':
        return '';
      default:
        return `Could not recognize speech (${code}). Try again or type the command below.`;
    }
  }
  switch (code) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'تم رفض إذن المايك. اسمح للمتصفح باستخدام الميكروفون ثم حاول مرة أخرى.';
    case 'no-speech':
      return 'لم يتم سماع كلام. اضغط على المايك وتحدث بوضوح.';
    case 'audio-capture':
      return 'لا يوجد ميكروفون متاح أو غير متصل.';
    case 'network':
      return 'خدمة التعرف على الصوت تحتاج اتصال إنترنت أو غير متاحة حالياً.';
    case 'language-not-supported':
      return 'اللغة المختارة غير مدعومة في هذا المتصفح. جرّب اللغة الأخرى.';
    case 'aborted':
      return '';
    default:
      return `تعذر التعرف على الصوت (${code}). جرّب مرة أخرى أو اكتب الأمر بالأسفل.`;
  }
}
