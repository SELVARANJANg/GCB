export const R = 23;
export const SR = 30;
export const PR = 44;
export const F = 80;
export const W = 1000 + F * 2;
export const POCKETS: readonly [number, number][] = [
  [46, 46],
  [954, 46],
  [46, 954],
  [954, 954],
];
export const BASE: readonly [number, number] = [815, 185];
export const XMIN = 235;
export const XMAX = 765;

export const rnd = (a: number, b: number) => a + Math.random() * (b - a);
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const today = () => new Date().toDateString();
export const fmt = (n: number) => n.toLocaleString('en-IN');

export const ARENAS: readonly [string, number, string, number][] = [
  ['Chennai', 100, '#8e2a1e', 0.055],
  ['Mumbai', 500, '#5b1a6e', 0.035],
  ['Dubai', 1000, '#14468c', 0.022],
  ['Tokyo', 5000, '#8a1a3a', 0.012],
  ['London', 10000, '#145c43', 0.005],
  ['New York', 15000, '#9a1b23', 0.004],
  ['Singapore', 25000, '#14338f', 0.002],
];

export interface ArenaMeta {
  tag: string;
  grad: [string, string];
  cp: number;
  tickets: number;
  chestPct: number;
  accent: string;
}

export const ARENA_META: readonly ArenaMeta[] = [
  { tag: 'CLUB', grad: ['#9c2f1f', '#52150c'], cp: 40, tickets: 1, chestPct: 35, accent: '#f5b942' },
  { tag: 'ARENA', grad: ['#68208a', '#2d0c42'], cp: 100, tickets: 1, chestPct: 50, accent: '#36d6e7' },
  { tag: 'PALACE', grad: ['#1656a8', '#0a2552'], cp: 160, tickets: 2, chestPct: 55, accent: '#ffd43b' },
  { tag: 'MASTER', grad: ['#a01f49', '#4a0b22'], cp: 240, tickets: 2, chestPct: 60, accent: '#ff922b' },
  { tag: 'ROYAL', grad: ['#147052', '#093626'], cp: 300, tickets: 3, chestPct: 65, accent: '#74e8b4' },
  { tag: 'SQUARE', grad: ['#b51f29', '#5a0c12'], cp: 350, tickets: 3, chestPct: 70, accent: '#60a5fa' },
  { tag: 'PLAZA', grad: ['#1c3fb5', '#0c1c5e'], cp: 400, tickets: 4, chestPct: 75, accent: '#facc15' },
];

export type RewardIconKind =
  | 'gem'
  | 'ticket'
  | 'chest'
  | 'coins'
  | 'box'
  | 'cp'
  | 'target'
  | 'star'
  | 'avatar'
  | 'striker';

export interface DailyCalItem {
  day: number;
  title: string;
  sub: string;
  icon: RewardIconKind;
  coins?: number;
  gems?: number;
  tickets?: number;
  chests?: number;
  xp?: number;
  featured?: boolean;
}

export const DAILY_CALENDAR: readonly DailyCalItem[] = [
  { day: 1, title: 'Starter Chest', sub: '1 Chest + 200 Coins', icon: 'chest', chests: 1, coins: 200 },
  { day: 2, title: '25 Gems', sub: '+100 Coins', icon: 'gem', gems: 25, coins: 100 },
  { day: 3, title: '500 Coins', sub: '+1 Ticket', icon: 'coins', coins: 500, tickets: 1 },
  { day: 4, title: '3 Tickets', sub: 'Jackpot spins', icon: 'ticket', tickets: 3 },
  { day: 5, title: 'Lucky Box', sub: '1 Chest + 35 Gems', icon: 'box', chests: 1, gems: 35 },
  { day: 6, title: '60 Gems', sub: '+500 Coins', icon: 'gem', gems: 60, coins: 500 },
  {
    day: 7,
    title: 'Grand GCB Bundle',
    sub: '2,500 Coins · 100 Gems · 5 Tickets · 2 Chests',
    icon: 'striker',
    coins: 2500,
    gems: 100,
    tickets: 5,
    chests: 2,
    xp: 120,
    featured: true,
  },
];

export interface JackpotPrize {
  id: string;
  label: string;
  icon: RewardIconKind;
  coins?: number;
  gems?: number;
  tickets?: number;
  chests?: number;
  unlockStriker?: boolean;
  tier: 'common' | 'rare' | 'epic';
}

export const JACKPOT_PRIZES: readonly JackpotPrize[] = [
  { id: 'c1000', label: '1,000', icon: 'coins', coins: 1000, tier: 'common' },
  { id: 'g25', label: '25 Gems', icon: 'gem', gems: 25, tier: 'common' },
  { id: 'c3000', label: '3,000', icon: 'coins', coins: 3000, tier: 'common' },
  { id: 'ch1', label: '1 Chest', icon: 'chest', chests: 1, tier: 'rare' },
  { id: 'c7500', label: '7,500', icon: 'coins', coins: 7500, tier: 'rare' },
  { id: 'g75', label: '75 Gems', icon: 'gem', gems: 75, tier: 'rare' },
  { id: 'tk2', label: '2 Tickets', icon: 'ticket', tickets: 2, tier: 'common' },
  { id: 'c10000', label: '10,000', icon: 'coins', coins: 10000, tier: 'epic' },
  { id: 'box1', label: 'Lucky Box', icon: 'box', chests: 2, gems: 40, tier: 'epic' },
  { id: 'sk1', label: 'Pro Striker', icon: 'striker', unlockStriker: true, coins: 2000, tier: 'epic' },
];

export interface RoyalOffer {
  id: string;
  title: string;
  badge: string;
  sub: string;
  icon: RewardIconKind;
  coins?: number;
  gems?: number;
  tickets?: number;
  chests?: number;
  xp?: number;
  color: string;
}

export const ROYAL_OFFERS: readonly RoyalOffer[] = [
  { id: 'r-coins', title: 'Gold Stack', badge: 'x600', sub: 'Free daily coins', icon: 'coins', coins: 600, color: '#6b3e14' },
  { id: 'r-tickets', title: 'Jackpot Pass', badge: 'x2', sub: 'Free roulette tickets', icon: 'ticket', tickets: 2, color: '#1b4f8c' },
  { id: 'r-gems', title: 'Sapphire Drop', badge: 'x20', sub: 'Sparkling gems', icon: 'gem', gems: 20, color: '#0f5c6e' },
  { id: 'r-chest', title: 'Victory Box', badge: 'x1', sub: 'Striker chance', icon: 'box', chests: 1, color: '#8f1f3d' },
  { id: 'r-xp', title: 'Master Boost', badge: '+40 XP', sub: 'Level & CP boost', icon: 'cp', xp: 40, coins: 250, color: '#4d2b8a' },
  { id: 'r-grand', title: 'Crown Bonus', badge: 'x1,200', sub: 'Premium daily drop', icon: 'star', coins: 1200, tickets: 1, color: '#7d5207' },
];

export const STRIKERS: readonly [string, number, string, string][] = [
  ['GAMURA Classic', 0, '#f7f4ec', '#1f6fe0'],
  ['Queen Red', 800, '#fbeaea', '#c81f2d'],
  ['Emerald', 2000, '#e9f8e6', '#178a43'],
  ['Sunburst', 5000, '#fff3cf', '#e07b00'],
  ['Midnight', 12000, '#1b2140', '#53e0ff'],
  ['Royal Gold', 25000, '#e9c25a', '#6b4300'],
  ['Striker Master', 1500, '#2a0d0a', '#ff5e1a'],
  ['Neon Crown', 3000, '#120d26', '#d946ef'],
  ['Never Miss', 4500, '#1f2329', '#ef4444'],
  ['Dragon Flame', 6500, '#220b0e', '#f59e0b'],
  ['Carrom Queen', 8500, '#5a0e22', '#ffcf5c'],
  ['Skull Striker', 11000, '#16161a', '#ff3b30'],
  ['Race Mode', 14000, '#f5f5f7', '#dc2626'],
  ['Gamura Legend', 20000, '#0f274c', '#facc15'],
];

export const PUCKS: readonly [string, number, string, string][] = [
  ['Ivory and ebony', 0, '#f1e2c2', '#2a292d'],
  ['Pearl and navy', 1500, '#eef2ff', '#1d3b8c'],
  ['Lime and plum', 4000, '#d6ee74', '#5a1d6c'],
  ['Gold and ruby', 10000, '#f6cc55', '#8d1532'],
  ['Frost and ember', 2500, '#dbeafe', '#7c2d12'],
  ['Cyber neon', 4500, '#22d3ee', '#2e1065'],
  ['Jade and onyx', 6000, '#6ee7b7', '#111827'],
  ['Marble and rose', 8500, '#faf3e6', '#831843'],
  ['Copper and slate', 12000, '#d97742', '#1e293b'],
  ['Champion gold', 18000, '#f7d354', '#18181b'],
];

export const BOARDS: readonly [string, number, string, string, string][] = [
  ['Tournament teak', 0, '#a9501c', '#6e2f0f', '#efcf9f'],
  ['Black champion', 3000, '#2b2826', '#0e0d0c', '#f1dcb0'],
  ['Rosewood', 7000, '#7d1f22', '#47090d', '#e6b77c'],
  ['Royal blue', 15000, '#1d3f77', '#0b1c3d', '#f3e2bd'],
  ['Emerald club', 5000, '#145c43', '#0a3325', '#eddab2'],
  ['Walnut royal', 9000, '#5a3821', '#2c180c', '#e8be80'],
  ['Cyber midnight', 14000, '#271e52', '#110c2b', '#d9dde8'],
  ['Marble prestige', 22000, '#c69a3f', '#6e4f16', '#f4eee3'],
];

export type GameMode = 'pool' | 'carrom' | 'freestyle';
export type Lang = 'en' | 'ta' | 'hi';
export type LookMode = 'auto' | 'light' | 'dark';
export type SensMode = 'low' | 'mid' | 'high';
export type GraphicsMode = 'high' | 'balanced';
export type TabId = 'play' | 'rewards' | 'gear' | 'profile' | 'settings';
export type GearTab = 's' | 'p' | 'b' | 'u';
export type MatchKind = 'ai' | 'two' | 'practice' | 'tutorial' | 'gold' | 'challenge' | 'room';

export const MODES: readonly [GameMode, string, string][] = [
  ['pool', 'Disc Pool', 'Pocket your nine first'],
  ['carrom', 'Carrom', 'Nine coins and the queen'],
  ['freestyle', 'Freestyle', 'First to 160 points'],
];

export const COLORS: readonly string[] = [
  '#1f6fe0',
  '#e0342b',
  '#27a84a',
  '#e08a00',
  '#7a3fd1',
  '#00857a',
];

export const BOTS: readonly [string, number, number, number, number, number, number][] = [
  ['Rookie', 0.06, 0.16, 6, 0, 0, 0],
  ['Amateur', 0.033, 0.11, 10, 0, 0, 0],
  ['Pro', 0.017, 0.07, 18, 0, 1, 0],
  ['Expert', 0.008, 0.04, 28, 1, 1, 0],
  ['Master', 0.003, 0.02, 36, 1, 1, 1],
  ['Legend', 0, 0, 48, 1, 1, 1],
];

export const CHALLENGE: Record<number, [number, number]> = {
  5: [3, 6],
  10: [4, 7],
  15: [5, 7],
  20: [5, 6],
  25: [6, 7],
};

export interface LevelDef {
  n: number;
  bot: number;
  md: GameMode;
  ch?: [number, number];
  tour: boolean;
}

export const LEVELS: LevelDef[] = Array.from({ length: 30 }, (_, i) => {
  const n = i + 1;
  return {
    n,
    bot: n === 30 ? 5 : Math.min(5, Math.floor(i / 5) + (i % 5 > 2 ? 1 : 0)),
    md: (['pool', 'carrom', 'freestyle'] as const)[i % 3],
    ch: CHALLENGE[n],
    tour: n > 20,
  };
});

export const L: Record<Lang, Record<string, string>> = {
  en: {
    play: 'Play',
    rewards: 'Rewards',
    gear: 'Equipment',
    profile: 'Profile',
    settings: 'Settings',
    computer: 'Computer',
    two: '2 players',
    practice: 'Practice',
    tutorial: 'Tutorial',
    start: 'Start match',
    resume: 'Resume match',
    name: 'Your name',
    go: 'Play as guest',
    language: 'Language',
    your: 'Your turn',
    again: 'Shoot again',
    terms: 'Terms & Conditions',
  },
  ta: {
    play: 'விளையாடு',
    rewards: 'பரிசுகள்',
    gear: 'கருவிகள்',
    profile: 'சுயவிவரம்',
    settings: 'அமைப்புகள்',
    computer: 'கணினி',
    two: '2 பேர்',
    practice: 'பயிற்சி',
    tutorial: 'வழிகாட்டி',
    start: 'ஆட்டத்தைத் தொடங்கு',
    resume: 'ஆட்டத்தைத் தொடர்',
    name: 'உங்கள் பெயர்',
    go: 'விருந்தினராக விளையாடு',
    language: 'மொழி',
    your: 'உங்கள் முறை',
    again: 'மீண்டும் அடியுங்கள்',
    terms: 'விதிமுறைகள் & நிபந்தனைகள்',
  },
  hi: {
    play: 'खेलें',
    rewards: 'इनाम',
    gear: 'सामान',
    profile: 'प्रोफ़ाइल',
    settings: 'सेटिंग्स',
    computer: 'कंप्यूटर',
    two: '2 खिलाड़ी',
    practice: 'अभ्यास',
    tutorial: 'ट्यूटोरियल',
    start: 'मैच शुरू करें',
    resume: 'मैच जारी रखें',
    name: 'आपका नाम',
    go: 'मेहमान के रूप में खेलें',
    language: 'भाषा',
    your: 'आपकी बारी',
    again: 'फिर से मारें',
    terms: 'नियम एवं शर्तें',
  },
};

export const STICKERS: readonly [string, string][] = [
  ['NICE!', 'happy'],
  ['WOW!', 'wow'],
  ['OOPS!', 'sad'],
  ['GG', 'cool'],
  ['QUEEN!', 'crown'],
  ['HURRY!', 'angry'],
  ['LUCKY', 'wink'],
  ['GAMURA', 'cool'],
  ['BOOM!', 'wow'],
  ['THANKS', 'love'],
  ['SORRY', 'sad'],
  ['ALL THE BEST', 'wink'],
  ['KING', 'crown'],
  ['BOSS', 'cool'],
  ['LEGEND', 'star'],
  ['ON FIRE', 'flame'],
  ['NO MISS', 'target'],
  ['CHAMPION', 'trophy'],
  ['GAME ON', 'power'],
  ['REBOUND', 'bolt'],
  ['NO LIMITS', 'star'],
  ['PLAY HARD', 'flame'],
  ['DREAM BIG', 'crown'],
  ['SPEED!', 'bolt'],
];

export const TABS: readonly [TabId, string][] = [
  ['play', 'home'],
  ['rewards', 'gift'],
  ['gear', 'disc'],
  ['profile', 'user'],
  ['settings', 'gear'],
];

export const MISSIONS: readonly [string, number, number][] = [
  ['Pocket 10 coins', 10, 300],
  ['Win 1 match against the computer', 1, 500],
  ['Win the queen once', 1, 400],
];

export interface Stats {
  played: number;
  won: number;
  pocketed: number;
  queens: number;
  best: number;
  run: number;
}

export const ACH: readonly [string, (s: Stats) => boolean][] = [
  ['First win', (s) => s.won >= 1],
  ['Queen hunter: 5 queens', (s) => s.queens >= 5],
  ['Sharp shooter: 100 coins', (s) => s.pocketed >= 100],
  ['Hot streak: 3 wins in a row', (s) => s.best >= 3],
  ['Champion: 25 wins', (s) => s.won >= 25],
];

export type DiscType = 0 | 1 | 'q' | 'g' | 's';

export interface Disc {
  x: number;
  y: number;
  px: number;
  py: number;
  vx: number;
  vy: number;
  t: DiscType;
  r: number;
  m: number;
  out: boolean;
  pocket?: number;
  slot?: number;
}

export interface SavedMatch {
  md: GameMode;
  arena: number;
  bot: number;
  career: number;
  tour: boolean;
  hints: number;
  turn: number;
  score: [number, number];
  cap: [number[], number[]];
  due: [number, number];
  queen: string | null;
  covered: boolean;
  frenzy: [number, number];
  shots: number;
  ds: { x: number; y: number; t: DiscType; out: boolean }[];
}

export interface Account {
  name: string;
  email: string;
  google: boolean;
  id: string;
}

export interface MatchHistoryItem {
  md: GameMode;
  a: number;
  won: boolean;
  d: string;
}

export interface Settings {
  sound: boolean;
  volume: number;
  vibe: boolean;
  chat: boolean;
  trail: boolean;
  tap: boolean;
  hints: boolean;
  fx: boolean;
  anim: boolean;
  guide: boolean;
  look: LookMode;
  tour: boolean;
  sens: SensMode;
  graphics: GraphicsMode;
  bounce: boolean;
  slowReplay: boolean;
}

export interface SaveData {
  coins: number;
  striker: number;
  puck: number;
  board: number;
  own: number[];
  ownP: number[];
  ownB: number[];
  up: { power: number; aim: number; weight: number };
  chests: number;
  gold: string;
  spin: string;
  daily: string;
  streak: number;
  xp: number;
  name: string;
  color: number;
  lang: Lang;
  match: SavedMatch | null;
  hist: MatchHistoryItem[];
  day: string;
  m: [number, number, number];
  claimed: number[];
  bot: number;
  career: number[];
  acc: Account | null;
  pid?: string;
  st: Stats;
  set: Settings;
  mute?: boolean;
  gems: number;
  tickets: number;
  cp: number;
  goal: number;
  goalClaimed: boolean;
  royalDay: string;
  royalClaimed: number[];
  jackpotFree: string;
}

export const DEF: SaveData = {
  coins: 1000,
  striker: 0,
  puck: 0,
  board: 0,
  own: [0],
  ownP: [0],
  ownB: [0],
  up: { power: 0, aim: 0, weight: 0 },
  chests: 0,
  gold: '',
  spin: '',
  daily: '',
  streak: 0,
  xp: 0,
  name: '',
  color: 0,
  lang: 'en',
  match: null,
  hist: [],
  day: '',
  m: [0, 0, 0],
  claimed: [],
  bot: 1,
  career: [],
  acc: null,
  st: { played: 0, won: 0, pocketed: 0, queens: 0, best: 0, run: 0 },
  set: {
    sound: true,
    volume: 70,
    vibe: true,
    chat: true,
    trail: true,
    tap: true,
    hints: true,
    fx: true,
    anim: true,
    guide: true,
    look: 'auto',
    tour: false,
    sens: 'mid',
    graphics: 'high',
    bounce: true,
    slowReplay: false,
  },
  gems: 50,
  tickets: 3,
  cp: 0,
  goal: 0,
  goalClaimed: false,
  royalDay: '',
  royalClaimed: [],
  jackpotFree: '',
};

export const SENS: Record<SensMode, number> = { low: 430, mid: 320, high: 230 };
export const ID_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function clean(s: unknown, n = 14): string {
  return String(s ?? '')
    .replace(/[<>&"`]/g, '')
    .trim()
    .slice(0, n);
}

export function gcbId(seed?: string): string {
  const fnv = (t: string) =>
    [...t].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
  let bytes: number[];
  if (seed) {
    bytes = [0, 1, 2, 3, 4, 5].map((i) => fnv(i + ':' + seed) >>> 7);
  } else {
    bytes = [...crypto.getRandomValues(new Uint8Array(6))];
  }
  return 'GCB-' + bytes.map((n) => ID_ABC[n % 32]).join('');
}

export function loadSave(): SaveData {
  const base: SaveData = JSON.parse(JSON.stringify(DEF));
  try {
    const raw = localStorage.getItem('gcb1');
    if (!raw) return base;
    const o = JSON.parse(raw) as Partial<SaveData>;
    const merged: SaveData = {
      ...base,
      ...o,
      st: { ...base.st, ...(o.st || {}) },
      set: { ...base.set, ...(o.set || {}) },
      up: { ...base.up, ...(o.up || {}) },
      gems: typeof o.gems === 'number' && Number.isFinite(o.gems) ? o.gems : base.gems,
      tickets: typeof o.tickets === 'number' && Number.isFinite(o.tickets) ? o.tickets : base.tickets,
      cp: typeof o.cp === 'number' && Number.isFinite(o.cp) ? o.cp : base.cp,
      goal: typeof o.goal === 'number' && Number.isFinite(o.goal) ? o.goal : base.goal,
      goalClaimed: Boolean(o.goalClaimed),
      royalDay: typeof o.royalDay === 'string' ? o.royalDay : '',
      royalClaimed: Array.isArray(o.royalClaimed) ? o.royalClaimed : [],
      jackpotFree: typeof o.jackpotFree === 'string' ? o.jackpotFree : '',
    };
    if (o.mute) merged.set.sound = false;
    return merged;
  } catch {
    return base;
  }
}

export function persistSave(save: SaveData): void {
  try {
    localStorage.setItem('gcb1', JSON.stringify(save));
  } catch {
    // ignore storage quota errors
  }
}
