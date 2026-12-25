import { useEffect, useRef } from 'react';
import {
  ACH,
  ARENAS,
  ARENA_META,
  BASE,
  BOARDS,
  BOTS,
  COLORS,
  DAILY_CALENDAR,
  DEF,
  F,
  JACKPOT_PRIZES,
  L,
  LEVELS,
  MISSIONS,
  MODES,
  POCKETS,
  PR,
  PUCKS,
  R,
  ROYAL_OFFERS,
  SENS,
  SR,
  STICKERS,
  STRIKERS,
  TABS,
  W,
  XMAX,
  XMIN,
  clamp,
  clean,
  fmt,
  gcbId,
  loadSave,
  persistSave,
  rnd,
  today,
  type Disc,
  type GameMode,
  type GearTab,
  type GraphicsMode,
  type Lang,
  type LookMode,
  type MatchKind,
  type SaveData,
  type SensMode,
  type TabId,
} from '../game/constants.ts';
import {
  GMARK,
  arenaLandmarkSVG,
  fmtShort,
  ic,
  logoSVG,
  rewardIconSVG,
  stickerSVG,
} from '../game/assets.ts';
import {
  disk,
  drawEquipmentPreview,
  drawGoldenHalo,
  drawLuckyTarget,
  lin,
  paintBoard,
  sprite,
  type LuckyTarget,
} from '../game/graphics.ts';
import { PTS, disc, forwardDir, rack, scatter, segDist, snapX, step } from '../game/physics.ts';
import { buzz, audio as initAudio, sfx as playSfx } from '../game/sound.ts';
import {
  createHybridRoom,
  joinHybridRoom,
  type RoomConnection,
  type RoomInfo,
  type RoomMessage,
  type RoomPlayer,
} from '../game/roomsClient.ts';
import {
  getFirebaseAuthErrorMessage,
  loadCloudProgress,
  saveCloudProgress,
  signInWithGoogleFirebase,
  signOutFirebase,
  subscribeToAuth,
} from '../firebase.ts';

interface GameAppProps {
  onOpenTerms: () => void;
}

interface RosterMember {
  id: string;
  name: string;
  bot: boolean;
}

interface FxItem {
  d?: Disc;
  x: number;
  y: number;
  px: number;
  py: number;
  sp: number;
  t: Disc['t'];
  r: number;
  life: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  decay: number;
  color: string;
}

interface Callout {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

interface MatchState {
  kind: MatchKind;
  md: GameMode;
  arena: number;
  bot: number;
  career: number;
  tour: boolean;
  turnTime?: number;
  roster?: [RosterMember[], RosterMember[]];
  member?: [number, number];
  hints: number;
  last: Disc[] | null;
  replay: Disc[] | null;
  hint: { x: number; dx: number; dy: number; p: number } | null;
  thinking: boolean;
  waiting?: boolean;
  pending?: RoomStatePayload | null;
  turn: number;
  score: [number, number];
  cap: [number[], number[]];
  due: [number, number];
  queen: string | null;
  covered: boolean;
  moving: boolean;
  over: boolean;
  winner?: number;
  shot: Disc[];
  foul: boolean;
  time: number;
  frenzy: [number, number];
  shots: number;
  hist: { ds: Disc[]; score: [number, number]; x: number }[];
  lesson?: number;
  long?: boolean;
  note?: string;
  target?: LuckyTarget;
  striker: Disc;
  ds: Disc[];
}

interface RoomStatePayload {
  score: [number, number];
  cap: [number[], number[]];
  due: [number, number];
  queen: string | null;
  covered: boolean;
  turn: number;
  member: [number, number];
  roster: [RosterMember[], RosterMember[]];
  time: number;
  note: string;
  over: boolean;
  winner?: number;
  sx: number;
  ds: { x: number; y: number; out: boolean; pocket?: number; slot?: number }[];
}

interface NetSession {
  conn: RoomConnection;
  host: boolean;
  code: string;
  id: string;
  team: number;
  log: string[];
  room: RoomInfo;
}

interface DragState {
  id: number;
  x: number;
  y: number;
  x0: number;
  y0: number;
  type: 'pick' | 'aim' | 'move' | 'point';
  off?: number;
}

interface FineState {
  id: number;
  x: number;
  off: number;
}

interface BotMoveResult {
  x: number;
  dx: number;
  dy: number;
  pw: number;
  val?: number;
  rank?: number;
}

let hasShownSplash = false;

export default function GameApp({ onOpenTerms }: GameAppProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const onOpenTermsRef = useRef(onOpenTerms);
  onOpenTermsRef.current = onOpenTerms;

  useEffect(() => {
    if (!rootRef.current) return;
    const root: HTMLDivElement = rootRef.current;

    let destroyed = false;
    let rafId = 0;

    const $ = <T extends HTMLElement = HTMLElement>(id: string) =>
      root.querySelector<T>('#' + id) as T;
    const $$ = <T extends Element = Element>(q: string, e: ParentNode = root) =>
      [...e.querySelectorAll<T>(q)];

    let save: SaveData = loadSave();
    let cloudUid: string | null = null;
    let cloudSyncTimer = 0;
    const persist = () => {
      persistSave(save);
      if (cloudUid) {
        const uid = cloudUid;
        window.clearTimeout(cloudSyncTimer);
        cloudSyncTimer = window.setTimeout(() => {
          void saveCloudProgress(uid, save);
        }, 1200);
      }
    };
    const T = (k: string) => L[save.lang][k] || L.en[k] || k;
    const sfx = (kind: Parameters<typeof playSfx>[0], str = 1) =>
      playSfx(kind, str, save.set.sound, save.set.volume);
    const haptics = (ms: number) => buzz(ms, save.set.vibe);

    const nextLevel = () => Math.min(30, save.career.filter(Boolean).length + 1);
    const level = () => 1 + Math.floor(save.xp / 100);

    let G: MatchState | null = null;
    let net: NetSession | null = null;
    let aim: { dx: number; dy: number; p: number } | null = null;
    let fx: FxItem[] = [];
    let particles: Particle[] = [];
    let callouts: Callout[] = [];
    let shake = 0;
    let combo = 0;
    let trail: [number, number][] = [];
    let timers: number[] = [];
    let prec = false;
    let drag: DragState | null = null;
    let fine: FineState | null = null;
    let acc = 0;
    let sec = 0;
    let last = performance.now();
    let aimSent = 0;
    let boardImg: HTMLCanvasElement | null = null;
    let boardKey = '';
    let dpr = 1;
    let size = 360;
    let nudgeInterval = 0;
    const reducedMotion =
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    const highFx = () => save.set.graphics !== 'balanced' && !reducedMotion;

    const addCallout = (x: number, y: number, text: string, color = '#fff7df') => {
      if (reducedMotion || !save.set.fx) return;
      callouts.push({ x, y, text, color, life: 1 });
      if (callouts.length > 10) callouts.shift();
    };

    const spawnParticles = (
      x: number,
      y: number,
      count: number,
      speed: number,
      color: string,
      rad: number,
      decay = 0.04
    ) => {
      if (!save.set.fx || reducedMotion) return;
      const maxPool = highFx() ? 64 : 16;
      const n = highFx() ? count : Math.max(2, Math.ceil(count * 0.4));
      for (let i = 0; i < n; i++) {
        if (particles.length >= maxPool) particles.shift();
        const a = Math.random() * Math.PI * 2;
        const v = speed * (0.35 + Math.random() * 0.85);
        particles.push({
          x,
          y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          r: rad * (0.65 + Math.random() * 0.7),
          life: 1,
          decay: decay * (0.8 + Math.random() * 0.45),
          color,
        });
      }
    };

    const ui: {
      tab: TabId;
      mode: GameMode;
      opp: 'ai' | 'two';
      arena: number;
      gear: GearTab;
      confirm: boolean;
    } = { tab: 'play', mode: 'pool', opp: 'ai', arena: 0, gear: 's', confirm: false };

    let form = { tab: 'create' as 'create' | 'join', code: '', err: '' };

    const later = (fn: () => void, ms: number) => {
      const id = window.setTimeout(() => {
        if (!destroyed) fn();
      }, ms);
      timers.push(id);
      return id;
    };

    const clearTimers = () => {
      timers.forEach((id) => window.clearTimeout(id));
      timers = [];
    };

    const tourOn = () => save.set.tour || Boolean(G && G.tour);
    const safeSnapX = (x: number) => snapX(x, tourOn());
    const safeForward = (dy: number) => (!G ? true : forwardDir(dy, G.turn, tourOn()));

    function newDay() {
      const td = today();
      if (save.day !== td) {
        save.day = td;
        save.m = [0, 0, 0];
        save.claimed = [];
        save.goal = 0;
        save.goalClaimed = false;
        persist();
      }
      if (save.royalDay !== td) {
        save.royalDay = td;
        save.royalClaimed = [];
        persist();
      }
    }

    function timeUntilMidnight(): string {
      const now = new Date();
      const end = new Date(now);
      end.setHours(24, 0, 0, 0);
      const diff = Math.max(0, end.getTime() - now.getTime());
      const h = Math.floor(diff / 3_600_000);
      const m = Math.floor((diff % 3_600_000) / 60_000);
      return `${h}h ${String(m).padStart(2, '0')}m`;
    }

    function look() {
      if (save.set.look === 'auto') {
        document.documentElement.removeAttribute('data-look');
      } else {
        document.documentElement.setAttribute('data-look', save.set.look);
      }
    }

    const shooter = (): RosterMember => {
      const r = G!.roster!;
      const m = G!.member!;
      return r[G!.turn][m[G!.turn] % r[G!.turn].length];
    };

    const isBot = () =>
      Boolean(G && ((G.kind === 'ai' && G.turn === 1) || (G.kind === 'room' && shooter().bot)));
    const flip = () => Boolean(G && G.kind === 'room' && net && net.team === 1);
    const solo = () => Boolean(G && ['practice', 'tutorial', 'gold', 'challenge'].includes(G.kind));
    const human = () =>
      G ? (G.kind === 'room' ? Boolean(net && shooter().id === net.id) : !isBot()) : false;
    const names = (): [string, string] =>
      !G
        ? ['Guest', 'Bot']
        : G.kind === 'room'
          ? ['Team A', 'Team B']
          : G.kind === 'two'
            ? ['Player 1', 'Player 2']
            : [save.name || 'Guest', BOTS[G.bot][0] + ' Bot'];
    const speedMax = () =>
      G && G.kind !== 'room' && (G.turn === 0 || G.kind === 'two') ? 44 + save.up.power * 2.5 : 48;
    const free = (x: number, y: number) =>
      G ? G.ds.every((d) => d.out || Math.hypot(d.x - x, d.y - y) > d.r + SR + 1) : true;
    const ready = () => Boolean(G && !G.moving && !G.over && !G.replay && !G.waiting && human());

    const escHtml = (t: unknown) =>
      String(t ?? '').replace(/[&<>"']/g, (ch) => {
        if (ch === '&') return '&amp;';
        if (ch === '<') return '&lt;';
        if (ch === '>') return '&gt;';
        if (ch === '"') return '&quot;';
        return '&#39;';
      });

    /* ---------- Firebase cloud sync helper ---------- */
    async function syncFromCloud(uid: string) {
      const remote = await loadCloudProgress(uid);
      if (!remote || destroyed) return;
      const remoteXp = Number(remote.xp) || 0;
      const localXp = Number(save.xp) || 0;
      if (remoteXp > localXp || (remote.st?.played || 0) > save.st.played) {
        save = {
          ...save,
          ...remote,
          st: { ...save.st, ...(remote.st || {}) },
          set: { ...save.set, ...(remote.set || {}) },
          up: { ...save.up, ...(remote.up || {}) },
          own: Array.from(new Set([...(save.own || [0]), ...(remote.own || [0])])),
          ownP: Array.from(new Set([...(save.ownP || [0]), ...(remote.ownP || [0])])),
          ownB: Array.from(new Set([...(save.ownB || [0]), ...(remote.ownB || [0])])),
          career:
            (remote.career?.length || 0) >= save.career.length ? remote.career || save.career : save.career,
          acc: save.acc || remote.acc || null,
          name: save.name || remote.name || 'Player',
          gems: Math.max(save.gems || 0, typeof remote.gems === 'number' ? remote.gems : 0),
          tickets: Math.max(save.tickets || 0, typeof remote.tickets === 'number' ? remote.tickets : 0),
          cp: Math.max(save.cp || 0, typeof remote.cp === 'number' ? remote.cp : 0),
          goal: Math.max(save.goal || 0, typeof remote.goal === 'number' ? remote.goal : 0),
          royalClaimed: save.royalDay === remote.royalDay
            ? Array.from(new Set([...(save.royalClaimed || []), ...(remote.royalClaimed || [])]))
            : save.royalClaimed,
        };
        persistSave(save);
        look();
        draw(true);
      } else if (localXp > remoteXp || save.coins !== remote.coins || save.gems !== remote.gems) {
        void saveCloudProgress(uid, save);
      }
    }

    /* ---------- DOM helpers ---------- */
    const cv = $<HTMLCanvasElement>('cv');
    const cx = cv.getContext('2d')!;
    const wrap = $('wrap');
    const doneBtn = '<button data-a="close">Close</button>';

    function sheet(h: string) {
      $('sheet').innerHTML = h;
      $('veil').hidden = false;
      drag = fine = aim = null;
    }

    function closeSheet() {
      $('veil').hidden = true;
    }

    function notice(t: string, h: string) {
      sheet(`<h2>${t}</h2>${h}${doneBtn}`);
    }

    function toast(t: string) {
      const d = document.createElement('div');
      d.className = 'toast';
      d.textContent = t;
      $('app').appendChild(d);
      later(() => d.remove(), 2600);
    }

    function say(t: string) {
      const el = $('msg');
      if (el) el.textContent = t;
    }

    function thumb() {
      if (!G) return;
      const th = $<HTMLCanvasElement>('thumb');
      const c = th.getContext('2d');
      if (!c) return;
      if (th.width !== 96) {
        th.width = th.height = 96;
      }
      c.clearRect(0, 0, 96, 96);
      c.drawImage(sprite('s', save.striker, save.puck), 0, 0, 96, 96);
      th.style.left = (((flip() ? 1000 - G.striker.x : G.striker.x) + F) / W) * 100 + '%';
      $('sl').setAttribute('aria-valuenow', String(Math.round(G.striker.x)));
    }

    function resize() {
      if ($('game').hidden) return;
      size = Math.max(120, Math.floor(Math.min(wrap.clientWidth, wrap.clientHeight)));
      const maxDpr = save.set.graphics === 'balanced' ? 1.35 : 2;
      const maxPx = save.set.graphics === 'balanced' ? 1080 : 1600;
      dpr = Math.min(maxDpr, window.devicePixelRatio || 1, maxPx / size);
      cv.style.width = cv.style.height = $('ctl').style.width = size + 'px';
      cv.width = cv.height = Math.round(size * dpr);
      thumb();
    }

    function setX(x: number) {
      if (!G || G.moving || G.over || !human() || G.replay) return;
      G.hint = null;
      const s = G.striker;
      s.x = s.px = safeSnapX(x);
      thumb();
      sendAim();
    }

    function placeStriker(x: number) {
      if (!G) return;
      const y = BASE[G.turn];
      let chosen = safeSnapX(x);
      searchLoop: for (let o = 0; o <= 540; o += 5) {
        for (const c of [x - o, x + o]) {
          const q = safeSnapX(c);
          if (free(q, y)) {
            chosen = q;
            break searchLoop;
          }
        }
      }
      Object.assign(G.striker, { x: chosen, y, px: chosen, py: y, vx: 0, vy: 0, out: false });
      $<HTMLInputElement>('ang').value = String(G.turn ? 90 : -90);
      thumb();
    }

    function keep() {
      if (!G || G.kind !== 'ai') return;
      if (G.over) {
        save.match = null;
      } else {
        const { md, arena, bot, career, tour, hints, turn, score, cap, due, queen, covered, frenzy, shots } = G;
        save.match = JSON.parse(
          JSON.stringify({
            md,
            arena,
            bot,
            career,
            tour,
            hints,
            turn,
            score,
            cap,
            due,
            queen,
            covered,
            frenzy,
            shots,
            ds: G.ds.map(({ x, y, t, out }) => ({ x, y, t, out })),
          })
        );
      }
      persist();
    }

    function hud() {
      if (!G) return;
      const n = names();
      const free_ = G.md === 'freestyle';
      for (const p of [0, 1] as const) {
        const hide = solo() && p === 1;
        const ch = G.kind === 'challenge' ? LEVELS[G.career - 1]?.ch : null;
        $('n' + p).textContent = hide
          ? G.kind === 'gold'
            ? 'Prize'
            : ch
              ? 'Shots left'
              : 'Shots'
          : n[p];
        const got = G.score[p];
        const dots =
          !solo() && !free_
            ? `<span class="dots" style="--c:${p ? '#55535c' : '#d8b981'}">${Array.from(
                { length: 9 },
                (_, i) => `<i class="${i < got ? 'f' : ''}"></i>`
              ).join('')}</span>`
            : '';
        $('s' + p).textContent = hide
          ? G.kind === 'gold'
            ? 'Target bullseye'
            : ch
              ? String(Math.max(0, ch[1] - G.shots))
              : String(G.shots)
          : ch
            ? `Pocketed ${G.score[0]} / ${ch[0]}`
            : solo()
              ? 'Pocketed ' + G.score[0]
              : free_
                ? `${G.score[p]} / 160`
                : `${p ? 'Black ' : 'White '}${G.score[p]}/9${G.queen === 'p' + p ? ' ♛' : ''}`;
        $('s' + p).insertAdjacentHTML('beforeend', dots);

        const a = $('av' + p);
        a.textContent = hide ? '★' : (n[p][0] || 'G').toUpperCase();
        a.style.background = p ? '#8a1a3a' : COLORS[save.color];

        if (G.kind === 'room' && G.roster) {
          const t = G.roster[p];
          $('n' + p).textContent =
            G.turn === p ? '▸ ' + shooter().name : t[0].name + (t.length > 1 ? ' +' + (t.length - 1) : '');
          a.textContent = p ? 'B' : 'A';
        }
        const pct = G.turn === p && !G.over ? (solo() ? 100 : (G.time / (G.turnTime || 30)) * 100) : 0;
        $('ring' + p).style.background = `conic-gradient(var(--good) ${pct}%,var(--fill) 0)`;
      }

      $('pot').textContent = G.career
        ? 'Lv ' + G.career
        : G.kind === 'ai'
          ? fmt(ARENAS[G.arena][1] * 2)
          : free_ && !solo()
            ? '160'
            : 'VS';
      $('gSound').innerHTML = ic(save.set.sound ? 'on' : 'off');
      const off = G.moving || G.over || !human() || Boolean(G.replay) || Boolean(G.waiting);
      for (const id of ['strike', 'left', 'right', 'ang', 'pow']) {
        ($(id) as HTMLButtonElement | HTMLInputElement).disabled = off;
      }
      const u = root.querySelector<HTMLButtonElement>('#tUndo');
      if (u) u.disabled = G.moving || !G.hist.length;
      const rp = root.querySelector<HTMLButtonElement>('#tReplay');
      if (rp) rp.disabled = G.moving || !G.last || Boolean(G.replay);
      const h = root.querySelector<HTMLButtonElement>('#tHint');
      if (h) {
        h.disabled = off || G.thinking || (G.kind === 'ai' && !G.hints);
        if (h.lastChild) h.lastChild.textContent = G.kind === 'ai' ? 'Hint ' + G.hints : 'Hint';
      }
      $('track').style.opacity = $('thumb').style.opacity = off ? '0.45' : '1';
    }

    function tools() {
      if (!G) return;
      const k = G.kind;
      const list: [string, string, string][] = [];
      if (k !== 'gold') list.push(['tPrec', 'aim', 'Precision']);
      if (k !== 'gold' && k !== 'room') list.push(['tReplay', 'replay', 'Replay']);
      if (k === 'room') list.push(['tSay', 'chat', 'Chat'], ['tChat', 'gift', 'Stickers']);
      if (k === 'practice' || k === 'ai') list.push(['tHint', 'hint', 'Hint']);
      if (k === 'practice') {
        list.push(['tUndo', 'undo', 'Undo'], ['tReset', 'reset', 'Reset'], ['tGuide', 'guide', 'Guide']);
      }
      if ((k === 'ai' || k === 'two') && save.set.chat) list.push(['tChat', 'chat', 'Stickers']);
      list.push(['tMenu', 'menu', 'Menu']);
      $('tools').innerHTML = list
        .map(([id, i, l]) => `<button id="${id}" data-t="${id}">${ic(i)}${l}</button>`)
        .join('');
      $('prec').hidden = true;
    }

    function menu() {
      if (!G) return;
      const common = `<div class="two"><button data-a="mute">${ic(save.set.sound ? 'on' : 'off')}Sound ${save.set.sound ? 'on' : 'off'}</button><button data-a="rules">${ic('book')}Rules</button></div><button data-a="full">Full screen</button>`;
      if (G.kind === 'room' && net) {
        return sheet(
          `<h2>Room ${net.code}</h2><button class="cta" data-a="close">Continue</button>${common}${
            net.host ? '<button data-a="r-lobby">End match, back to lobby</button>' : ''
          }<button data-a="r-leave">Leave room</button>`
        );
      }
      const again = Boolean(G.career) || ['two', 'practice', 'tutorial'].includes(G.kind);
      sheet(
        `<h2>Paused</h2><button class="cta" data-a="close">Continue</button>${
          again ? '<button data-a="restart">Restart</button>' : ''
        }${common}${
          G.kind === 'ai' && !G.over && !G.career
            ? '<button data-a="home">Save and leave</button><button data-a="forfeit">Forfeit match</button>'
            : '<button data-a="home">Leave match</button>'
        }`
      );
    }

    function start(kind: MatchKind, resume = false, lv = 0) {
      clearTimers();
      aim = null;
      fx = [];
      particles = [];
      callouts = [];
      shake = 0;
      combo = 0;
      trail = [];
      drag = fine = null;
      prec = false;
      acc = sec = 0;

      let md = ui.mode;
      let arena = ui.arena;
      let bot = Math.min(BOTS.length - 1, Math.max(save.bot, arena));
      let career = lv || 0;
      const L_ = lv ? LEVELS[lv - 1] : null;
      if (L_) {
        md = L_.md;
        bot = L_.bot;
        kind = L_.ch ? 'challenge' : 'ai';
        arena = Math.min(4, Math.floor((lv - 1) / 6));
      }
      if (resume && save.match) {
        const m = save.match;
        kind = 'ai';
        md = m.md;
        arena = m.arena;
        bot = m.bot ?? m.arena;
        career = m.career || 0;
      }
      if (kind === 'ai' && !resume && !career) {
        const fee = ARENAS[arena][1];
        if (save.coins < fee) {
          return sheet(
            `<h2>Not enough coins</h2><p>${ARENAS[arena][0]} needs ${fee} coins. Choose a lower arena or a 2-player match.</p>${
              save.coins < 100 ? '<button class="cta" data-a="refill">Get 500 free coins</button>' : ''
            }<button data-a="close">Close</button>`
          );
        }
        save.coins -= fee;
      }

      const goldPresets: {
        g: [number, number];
        blockers: [number, number][];
        t: LuckyTarget;
      }[] = [
        { g: [330, 480], blockers: [[470, 480]], t: { x: 760, y: 720, rGold: 38, rRed: 96, rCyan: 162 } },
        { g: [650, 470], blockers: [[515, 470]], t: { x: 245, y: 310, rGold: 38, rRed: 96, rCyan: 162 } },
        { g: [500, 560], blockers: [[385, 420], [615, 420]], t: { x: 500, y: 245, rGold: 38, rRed: 96, rCyan: 162 } },
        { g: [350, 540], blockers: [[520, 440]], t: { x: 735, y: 315, rGold: 38, rRed: 96, rCyan: 162 } },
      ];
      const dayHash = [...today()].reduce((a, ch) => a + ch.charCodeAt(0), 0);
      const gp = goldPresets[dayHash % goldPresets.length];

      G = {
        kind,
        md,
        arena,
        bot,
        career,
        tour: career ? LEVELS[career - 1].tour : false,
        hints: 3,
        last: null,
        replay: null,
        hint: null,
        thinking: false,
        turn: 0,
        score: [0, 0],
        cap: [[], []],
        due: [0, 0],
        queen: null,
        covered: false,
        moving: false,
        over: false,
        shot: [],
        foul: false,
        time: 30,
        frenzy: [0, 0],
        shots: 0,
        hist: [],
        lesson: 0,
        target: kind === 'gold' ? { ...gp.t } : undefined,
        striker: disc(500, BASE[0], 's', SR, 2.3 + save.up.weight * 0.18),
        ds:
          kind === 'gold'
            ? [disc(gp.g[0], gp.g[1], 'g'), ...gp.blockers.map(([bx, by]) => disc(bx, by, 1))]
            : kind === 'tutorial'
              ? [disc(150, 150, 0)]
              : kind === 'challenge' && L_?.ch
                ? scatter(L_.ch[0])
                : rack(md),
      };

      if (resume && save.match) {
        const { ds, ...rest } = save.match;
        Object.assign(G, JSON.parse(JSON.stringify(rest)));
        G.ds = ds.map((d) => {
          const item = disc(d.x, d.y, d.t);
          item.out = d.out;
          return item;
        });
      }

      $('page').hidden = $('tabs').hidden = true;
      $('game').hidden = false;
      const luckyHud = $('luckyHud');
      luckyHud.hidden = kind !== 'gold';
      if (kind === 'gold') {
        luckyHud.innerHTML =
          `<div class="lucky-brand"><b>LUCKY</b><span>Shot</span></div>` +
          `<div class="lucky-tiers">` +
          `<div class="lt lt-gold"><i class="ring-dot gold"></i>${rewardIconSVG('gem', 20)}<b>75</b><span>+</span>${rewardIconSVG('ticket', 20)}<b>3</b></div>` +
          `<div class="lt lt-red"><i class="ring-dot red"></i>${rewardIconSVG('gem', 20)}<b>25</b><span>+</span>${rewardIconSVG('ticket', 20)}<b>2</b></div>` +
          `<div class="lt lt-cyan"><i class="ring-dot cyan"></i>${rewardIconSVG('coins', 20)}<b>1,000</b><span>+</span>${rewardIconSVG('ticket', 20)}<b>1</b></div>` +
          `</div>`;
      }
      closeSheet();
      $('title').textContent = career
        ? 'Level ' + career + (kind === 'ai' ? ' · ' + MODES.find((m) => m[0] === md)![1] : ' · Challenge')
        : kind === 'gold'
          ? 'Lucky Shot'
          : kind === 'practice'
            ? T('practice')
            : kind === 'tutorial'
              ? T('tutorial')
              : MODES.find((m) => m[0] === md)![1] + (kind === 'ai' ? ' · ' + ARENAS[arena][0] : '');

      placeStriker(kind === 'gold' ? 360 : 500);
      tools();
      hud();
      resize();
      keep();

      say(
        kind === 'challenge' && L_?.ch
          ? `Pocket ${L_.ch[0]} coins within ${L_.ch[1]} shots.`
          : G.tour
            ? 'Tournament rules: strike forward only.'
            : kind === 'gold'
              ? 'Land the Gold Puck on the target!'
              : kind === 'tutorial'
                ? 'Step 1 of 3: move the striker with the slider below the board.'
                : 'Drag back anywhere on the board, then release.'
      );
      if (isBot()) later(botMove, 800);
    }

    function shoot(dx: number, dy: number, power: number) {
      if (!G || G.moving || G.over || G.replay || G.waiting) return;
      const s = G.striker;
      const q = Math.hypot(dx, dy);
      if (!q) return;
      if (!safeForward(dy / q)) {
        return say('Tournament rules: strike forward, not behind your line.');
      }
      if (!free(s.x, s.y)) return say('Move the striker off the coin first.');
      const boost = human() && !solo() && G.kind !== 'room' && G.frenzy[G.turn] >= 100 ? 1.2 : 1;
      if (boost > 1) {
        G.frenzy[G.turn] = 0;
        say('Frenzy shot!');
        addCallout(s.x, s.y - 45, 'FRENZY!', '#ff922b');
      }
      if (G.kind === 'practice') {
        G.hist.push({ ds: G.ds.map((d) => ({ ...d })), score: [...G.score], x: s.x });
      }
      const v = speedMax() * power * boost;
      if (G.kind === 'room' && net) {
        aim = null;
        if (net.host) {
          roomShot(s.x, (dx / q) * v, (dy / q) * v);
        } else {
          G.waiting = true;
          net.conn.send({ t: 'shot', x: s.x, vx: (dx / q) * v, vy: (dy / q) * v });
          haptics(12);
          hud();
        }
        return;
      }
      s.vx = (dx / q) * v;
      s.vy = (dy / q) * v;
      G.last = [...G.ds, s].map((d) => ({ ...d }));
      G.hint = null;
      G.moving = true;
      G.shot = [];
      G.foul = false;
      G.shots++;
      trail = [];
      aim = null;
      if (G.kind === 'gold') {
        save.gold = today();
        persist();
      }
      sfx('shot', power);
      haptics(12);
      hud();
    }

    function onEvent(type: 'pocket' | 'wall' | 'hit', d: Disc, a: number, b?: number) {
      if (!G) return;
      if (type !== 'pocket') {
        const str = clamp(a / (type === 'hit' ? 30 : 45), 0.08, 1);
        if (type === 'hit' && a > 8) {
          spawnParticles(d.x, d.y, Math.min(8, Math.round(a / 5)), 1.6 + str * 2.2, '#fffaf0', 4.2, 0.055);
          if (highFx() && a > 20) shake = Math.max(shake, Math.min(9, a * 0.24));
        } else if (type === 'wall' && a > 12) {
          spawnParticles(d.x, d.y, 4, 1.2 + str * 1.6, '#ffeec8', 3.4, 0.06);
          if (highFx() && a > 26) shake = Math.max(shake, 4.5);
        }
        return sfx(type, a / (type === 'hit' ? 30 : 45));
      }
      d.pocket = POCKETS.findIndex((q) => q[0] === a && q[1] === b);
      d.slot = Math.random();
      fx.push({ d, x: d.x, y: d.y, px: a, py: b ?? a, sp: Math.hypot(d.vx, d.vy), t: d.t, r: d.r, life: 1 });
      spawnParticles(a, b ?? a, 12, 3.2, d.t === 'q' ? '#ff6b6b' : d.t === 'g' ? '#ffd43b' : '#fff4cf', 4.8, 0.032);
      if (d.t === 's') {
        addCallout(a, b ?? a, 'FOUL', '#ff5247');
        if (highFx()) shake = Math.max(shake, 8);
      } else {
        const label =
          d.t === 'q'
            ? 'QUEEN!'
            : d.t === 'g'
              ? '+1,000'
              : G.md === 'freestyle'
                ? `+${PTS(d.t)}`
                : '+1';
        const col = d.t === 'q' ? '#ff7b82' : d.t === 'g' ? '#ffd43b' : '#fff7dc';
        const offX = a < 500 ? 75 : -75;
        const offY = (b ?? a) < 500 ? 55 : -55;
        addCallout(a + offX, (b ?? a) + offY, label, col);
      }
      sfx('pocket');
      later(() => sfx('wall', 0.5), 170);
      haptics(30);
      if (d.t === 's') G.foul = true;
      else G.shot.push(d);
    }

    function bringBack(d: Disc) {
      if (!G) return;
      let x = 500;
      let y = 500;
      for (
        let i = 1;
        i < 300 && !G.ds.every((o) => o === d || o.out || Math.hypot(o.x - x, o.y - y) > 2 * R);
        i++
      ) {
        x = 500 + Math.cos(i * 0.7) * i * 1.5;
        y = 500 + Math.sin(i * 0.7) * i * 1.5;
      }
      Object.assign(d, { x, y, px: x, py: y, vx: 0, vy: 0, out: false });
    }

    function countPocketed(p: number) {
      if (!G || G.kind !== 'ai' || p !== 0) return;
      const n = G.shot.length;
      save.st.pocketed += n;
      save.m[0] += n;
    }

    function passTurn() {
      if (!G) return;
      if (G.kind === 'room' && G.member) G.member[G.turn]++;
      G.turn = 1 - G.turn;
    }

    function nextTurn() {
      if (!G) return;
      G.thinking = false;
      G.note = $('msg').textContent || '';
      G.time = G.turnTime || 30;
      sec = 0;
      placeStriker(500);
      hud();
      keep();
      if (isBot()) later(botMove, 900);
    }

    function levelDone(won: boolean, stars: number) {
      if (!G) return;
      G.over = true;
      hud();
      const n = G.career;
      const old = save.career[n - 1] || 0;
      let extra = 'Try again. Use precision aim for tight cuts.';
      if (won) {
        sfx('win');
        const coins = stars > old ? (old ? 100 : 100 + n * 50) : 0;
        save.career[n - 1] = Math.max(old, stars);
        save.coins += coins;
        save.xp += 30;
        save.cp += 30;
        save.goal = Math.min(100, save.goal + 15);
        extra = '★'.repeat(stars) + '☆'.repeat(3 - stars) + (coins ? ` · +${fmt(coins)} coins · +30 CP` : ' · +30 CP');
      }
      if (save.match?.career) save.match = null;
      persist();
      sheet(
        `<h2>Level ${n} ${won ? 'complete' : 'not cleared'}</h2><p>${extra}</p>${
          won && n < 30 ? `<button class="cta" data-a="level" data-v="${n + 1}">Next level</button>` : ''
        }<button ${won ? '' : 'class="cta"'} data-a="level" data-v="${n}">${
          won ? 'Replay level' : 'Try again'
        }</button><button data-a="home">Home</button>`
      );
    }

    function finish(w: number) {
      if (!G) return;
      if (G.kind === 'room') {
        G.over = true;
        G.winner = w;
        hud();
        return roomResult(w);
      }
      if (G.career) {
        const s = save.st;
        const won = w === 0;
        const o = G.score[1];
        s.played++;
        if (won) {
          s.won++;
          s.run++;
          s.best = Math.max(s.best, s.run);
          save.m[1]++;
        } else {
          s.run = 0;
        }
        return levelDone(
          won,
          G.md === 'freestyle' ? (o <= 50 ? 3 : o <= 100 ? 2 : 1) : o <= 3 ? 3 : o <= 6 ? 2 : 1
        );
      }
      G.over = true;
      hud();
      sfx('win');
      let extra = '';
      if (G.kind === 'ai') {
        const fee = ARENAS[G.arena][1];
        const won = w === 0;
        const s = save.st;
        s.played++;
        if (won) {
          const meta = ARENA_META[G.arena] || ARENA_META[0];
          save.coins += fee * 2;
          save.chests = Math.min(9, save.chests + 1);
          save.cp += meta.cp;
          save.tickets += meta.tickets;
          save.goal = Math.min(100, save.goal + 25);
          s.won++;
          s.run++;
          s.best = Math.max(s.best, s.run);
          save.m[1]++;
          extra = `<p>+${fmt(fee * 2)} coins · +${meta.cp} CP · +${meta.tickets} Ticket${
            meta.tickets > 1 ? 's' : ''
          } · 1 Victory Chest · +50 XP</p>`;
        } else if (w < 0) {
          save.coins += fee;
          save.goal = Math.min(100, save.goal + 10);
          extra = '<p>Your entry fee is returned.</p>';
        } else {
          s.run = 0;
          save.goal = Math.min(100, save.goal + 5);
          extra = '<p>+15 XP. Try precision mode for tight cuts.</p>';
        }
        save.xp += won ? 50 : 15;
        save.hist.unshift({
          md: G.md,
          a: G.arena,
          won,
          d: new Date().toLocaleDateString('en-IN'),
        });
        save.hist.length = Math.min(8, save.hist.length);
      }
      keep();
      persist();
      sheet(
        `<h2>${
          w < 0 ? 'Draw' : G.kind === 'ai' ? (w === 0 ? 'You win!' : 'GCB Bot wins') : names()[w] + ' wins'
        }</h2>${extra}<button class="cta" data-a="again">Play again</button><button data-a="home">Home</button>`
      );
    }

    function resolve() {
      if (!G) return;
      G.moving = false;
      if (G.kind === 'gold') {
        const goldDisc = G.ds.find((d) => d.t === 'g');
        const pocketed = Boolean(goldDisc && goldDisc.out && !G.foul);
        const tgt = G.target;
        const dist =
          goldDisc && !goldDisc.out && tgt ? Math.hypot(goldDisc.x - tgt.x, goldDisc.y - tgt.y) : Infinity;
        let heading = 'Missed the target';
        let detail = 'You earned 50 coins. A new Lucky Shot opens tomorrow.';
        let tierIcon: 'gem' | 'coins' | 'star' | 'target' = 'coins';
        save.gold = today();
        save.goal = Math.min(100, save.goal + 15);
        if (!G.foul && tgt && dist <= tgt.rGold + 6) {
          save.gems += 75;
          save.tickets += 3;
          save.coins += 1000;
          heading = 'GOLD BULLSEYE!';
          detail = '+75 Gems · +3 Tickets · +1,000 Coins';
          tierIcon = 'star';
          sfx('win');
        } else if (!G.foul && tgt && dist <= tgt.rRed + 6) {
          save.gems += 25;
          save.tickets += 2;
          save.coins += 500;
          heading = 'RED RING HIT!';
          detail = '+25 Gems · +2 Tickets · +500 Coins';
          tierIcon = 'gem';
          sfx('win');
        } else if (!G.foul && tgt && dist <= tgt.rCyan + 6) {
          save.coins += 1000;
          save.tickets += 1;
          heading = 'CYAN RING HIT!';
          detail = '+1,000 Coins · +1 Ticket';
          tierIcon = 'target';
          sfx('win', 0.7);
        } else if (pocketed) {
          save.coins += 500;
          heading = 'Gold Puck Pocketed!';
          detail = '+500 Coins bonus! Next time aim to stop it inside the glowing rings.';
          tierIcon = 'coins';
          sfx('win', 0.55);
        } else {
          save.coins += 50;
        }
        G.over = true;
        persist();
        hud();
        return sheet(
          `<div class="rw-hero">${rewardIconSVG(tierIcon, 62)}</div><h2 style="text-align:center">${heading}</h2><p style="text-align:center">${detail}</p><button class="cta" data-a="home">Collect &amp; Done</button>`
        );
      }
      if (G.kind === 'tutorial') {
        if (G.ds[0].out && !G.foul) {
          G.over = true;
          hud();
          return sheet(
            '<h2>Tutorial complete</h2><p>You can move, aim and pocket. Try practice next, or start a match.</p><button class="cta" data-a="home">Done</button>'
          );
        }
        if (G.foul && G.ds[0].out) bringBack(G.ds[0]);
        G.lesson = 2;
        say('Step 3 of 3: aim the striker through the coin into the pocket.');
        placeStriker(500);
        hud();
        return;
      }
      if (G.kind === 'challenge') {
        const ch = LEVELS[G.career - 1].ch!;
        const [need, max] = ch;
        if (G.foul) {
          G.shot.forEach(bringBack);
          say('Foul. Coins from that shot return.');
        } else {
          G.score[0] += G.shot.length;
          say(G.shot.length ? 'Pocketed ' + G.shot.length + '.' : 'No pocket.');
        }
        if (G.score[0] >= need) {
          const used = G.shots;
          return levelDone(true, used <= need ? 3 : used < max ? 2 : 1);
        }
        if (G.shots >= max) return levelDone(false, 0);
        placeStriker(500);
        hud();
        return;
      }
      if (G.kind === 'practice') {
        if (G.foul) {
          G.score[0] = Math.max(0, G.score[0]);
          say('Striker pocketed. In a match this is a foul.');
        } else {
          say(G.shot.length ? 'Pocketed ' + G.shot.length + '.' : 'No pocket. Undo to try again.');
        }
        G.score[0] += G.shot.length;
        if (G.ds.every((d) => d.out)) {
          say('Board cleared!');
          G.ds = rack(G.md);
          G.hist = [];
        }
        placeStriker(500);
        hud();
        return;
      }

      const p = G.turn;
      const o = 1 - p;
      const mine = G.shot.filter((d) => d.t === p);
      const q = G.shot.find((d) => d.t === 'q');
      const queen = G.ds.find((d) => d.t === 'q');
      let again = false;
      let note = '';
      let win: number | undefined;

      const giveBack = (t: number) => {
        const d = G!.ds.find((item) => item.t === t && item.out);
        if (d) bringBack(d);
        return Boolean(d);
      };

      if (G.md === 'freestyle') {
        if (G.foul) {
          G.shot.forEach(bringBack);
          const idx = G.cap[p].pop();
          if (idx !== undefined) {
            const d = G.ds[idx];
            bringBack(d);
            G.score[p] -= PTS(d.t);
          }
          note = 'Foul: striker pocketed.';
        } else {
          for (const d of G.shot) {
            G.cap[p].push(G.ds.indexOf(d));
            G.score[p] += PTS(d.t);
          }
          again = G.shot.length > 0;
          countPocketed(p);
          if (q) {
            note = 'Queen! +50';
            if (p === 0 && G.kind === 'ai') {
              save.st.queens++;
              save.m[2]++;
            }
          }
        }
        if (G.score[p] >= 160) win = p;
        else if (G.ds.every((d) => d.out)) {
          win = G.score[0] === G.score[1] ? -1 : G.score[1] > G.score[0] ? 1 : 0;
        }
      } else {
        const theirs = G.shot.filter((d) => d.t === o);
        G.score[o] += theirs.length;
        if (G.foul) {
          mine.forEach(bringBack);
          if ((q || G.queen === 'pend') && queen) {
            bringBack(queen);
            G.queen = null;
          }
          if (giveBack(p)) G.score[p]--;
          else G.due[p]++;
          note = 'Foul: striker pocketed. One coin returns.';
        } else {
          G.score[p] += mine.length;
          countPocketed(p);
          while (G.due[p] > 0 && G.score[p] > 0 && giveBack(p)) {
            G.score[p]--;
            G.due[p]--;
          }
          again = mine.length > 0;
          if (G.md === 'carrom') {
            const cover = () => {
              G!.covered = true;
              G!.queen = 'p' + p;
              note = 'Queen covered!';
              if (p === 0 && G!.kind === 'ai') {
                save.st.queens++;
                save.m[2]++;
              }
            };
            if (q) {
              if (mine.length) cover();
              else {
                G.queen = 'pend';
                again = true;
                note = 'Cover the queen with your next shot.';
              }
            } else if (G.queen === 'pend') {
              if (mine.length) cover();
              else if (queen) {
                bringBack(queen);
                G.queen = null;
                note = 'Not covered. The queen returns.';
              }
            }
          }
        }
        if (G.md === 'carrom' && !G.covered && G.queen !== 'pend') {
          for (const i of [0, 1]) {
            if (G.score[i] >= 9 && giveBack(i)) {
              G.score[i]--;
              again = false;
              note = 'Cover the queen first. A coin returns.';
            }
          }
        }
        win = [p, o].find((i) => G!.score[i] >= 9 && (G!.md !== 'carrom' || G!.covered));
      }

      if ((G.shot.length && !G.foul && G.md !== 'freestyle') || again) {
        G.frenzy[p] = Math.min(100, G.frenzy[p] + 25 * G.shot.length);
      }
      if (again && !G.foul) {
        combo++;
        if (combo >= 2 && G.kind !== 'room') {
          addCallout(500, 420, `COMBO ×${combo}!`, '#ffd43b');
        }
      } else {
        combo = 0;
      }
      if (note === 'Queen covered!') {
        addCallout(500, 500, 'COVERED!', '#51cf66');
      }
      if (win !== undefined) return finish(win);
      if (!again) passTurn();
      say(note || (again ? T('again') : G.turn === 0 && G.kind === 'ai' ? T('your') : names()[G.turn] + "'s turn"));
      nextTurn();
    }

    /* ---------- Computer AI ---------- */
    function judge(got: Disc['t'][], after: Disc[], p: number, pos: number): number {
      if (!G) return 0;
      const o = 1 - p;
      const n = (t: Disc['t']) => got.filter((g) => g === t).length;
      const foul = n('s') > 0;
      if (G.md === 'freestyle') {
        const pts: number = got.filter((t) => t !== 's').reduce<number>((a: number, t) => a + PTS(t), 0);
        if (foul) return -40 - pts / 4;
        return pts ? (G.score[p] + pts >= 160 ? 200 : pts) : 0;
      }
      const mine = n(p as 0 | 1);
      const theirs = n(o as 0 | 1);
      const q = n('q') > 0;
      const pend = G.queen === 'pend';
      const carrom = G.md === 'carrom';
      const after_ = G.score[p] + mine;
      const opp = G.score[o] + theirs;
      if (foul) return -35 - mine * 6 - (q || pend ? 10 : 0);
      let v = mine * 12 - theirs * 9;
      if (carrom) {
        if (q) v += mine ? 22 : after_ < 9 ? 8 : -10;
        if (pend) v += mine ? 22 : -16;
        if (!G.covered && !q && !pend && after_ >= 9) v -= 30;
        if (after_ >= 9 && (G.covered || (q && mine) || (pend && mine))) v += 200;
        if (opp >= 9 && G.covered) v -= 200;
      } else {
        if (after_ >= 9) v += 200;
        if (opp >= 9) v -= 200;
      }
      if (pos && !mine && !q) {
        for (const d of after) {
          if (d.out || d.t === 's') continue;
          const near = Math.min(...POCKETS.map((k) => Math.hypot(k[0] - d.x, k[1] - d.y)));
          if (near < 200) v += (d.t === p ? 1 : d.t === o ? -1.6 : 0) * ((200 - near) / 100);
        }
      }
      return v;
    }

    function* search(lv: number): Generator<void, BotMoveResult, void> {
      const me = G!;
      const B = BOTS[lv];
      const y = BASE[me.turn];
      const p = me.turn;
      const fs = me.md === 'freestyle';
      const cands: { x: number; dx: number; dy: number; rank: number }[] = [];
      const mineT = (t: Disc['t']) => (fs ? t !== 's' : t === p || (t === 'q' && me.md === 'carrom'));

      const xs: number[] = [];
      for (let x = XMIN; x <= XMAX; x += B[3] > 20 ? 38 : 66) {
        const q = safeSnapX(x);
        if (!xs.includes(q) && free(q, y)) xs.push(q);
      }

      const clear = (x: number, c: Disc, gx: number, gy: number) =>
        me.ds.filter((o) => !o.out && o !== c && segDist(o.x, o.y, x, y, gx, gy) < o.r + SR).length;

      const add = (c: Disc, tx: number, ty: number, pen: number) => {
        const len = Math.hypot(tx - c.x, ty - c.y);
        if (!len) return;
        const ux = (tx - c.x) / len;
        const uy = (ty - c.y) / len;
        const gx = c.x - ux * (SR + R);
        const gy = c.y - uy * (SR + R);
        for (const x of xs) {
          const d = Math.hypot(gx - x, gy - y);
          if (!d) continue;
          const cos = ((gx - x) * ux + (gy - y) * uy) / d;
          if (cos < 0.2 || !safeForward((gy - y) / d)) continue;
          cands.push({
            x,
            dx: gx - x,
            dy: gy - y,
            rank: cos * 2 - (d + len) / 900 - clear(x, c, gx, gy) - pen + (fs ? PTS(c.t) / 100 : 0),
          });
        }
      };

      for (const c of me.ds) {
        if (c.out || !mineT(c.t)) continue;
        for (const [px, py] of POCKETS) {
          add(c, px, py, 0);
          if (B[4]) {
            for (const [mx, my] of [
              [2 * R - px, py],
              [2 * (1000 - R) - px, py],
              [px, 2 * R - py],
              [px, 2 * (1000 - R) - py],
            ]) {
              add(c, mx, my, 1.1);
            }
          }
        }
      }

      cands.sort((a, b) => b.rank - a.rank);
      const list = cands.slice(0, B[3]);
      const left = me.ds.filter((d) => !d.out && mineT(d.t));
      for (let i = 0; i < 8; i++) {
        const x = safeSnapX(rnd(XMIN, XMAX));
        const t = left[i % left.length] || me.ds.find((d) => !d.out);
        if (t && free(x, y)) {
          const dx = t.x - x + rnd(-30, 30);
          const dy = t.y - y;
          const len = Math.hypot(dx, dy);
          if (len && safeForward(dy / len)) list.push({ x, dx, dy, rank: -2 });
        }
      }

      const sim = (c: { x: number; dx: number; dy: number }, pw: number, off: number) => {
        const a = Math.atan2(c.dy, c.dx) + off;
        const ds = me.ds.map((d) => ({ ...d }));
        const got: Disc['t'][] = [];
        const v = speedMax() * pw;
        ds.push({
          ...me.striker,
          x: c.x,
          y,
          out: false,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
        });
        for (let f = 0; f < 420 && step(ds, (tp, d) => {
          if (tp === 'pocket') got.push(d.t);
        }); f++);
        return judge(got, ds, p, B[5]);
      };

      const res: Required<BotMoveResult>[] = [];
      for (const c of list) {
        for (const pw of lv < 1 ? [0.55, 0.8] : [0.34, 0.52, 0.72, 0.95]) {
          res.push({ ...c, pw, val: sim(c, pw, 0) + c.rank * 0.3 });
          yield;
        }
      }
      res.sort((a, b) => b.val - a.val);
      if (B[6]) {
        const top = res.slice(0, 8);
        for (const c of top) {
          for (const off of [-0.006, 0.006]) {
            c.val += sim(c, c.pw, off);
            yield;
          }
          c.val /= 3;
        }
        top.sort((a, b) => b.val - a.val);
        if (top[0]) return top[0];
      }
      return res[0] || { x: safeSnapX(500), dx: 0, dy: 500 - y, pw: 0.6 };
    }

    function think(lv: number, done: (m: BotMoveResult) => void) {
      const me = G;
      const it = search(lv);
      const slice = () => {
        if (destroyed || G !== me) return;
        const end = performance.now() + 9;
        let r: IteratorResult<void, BotMoveResult>;
        do {
          r = it.next();
        } while (!r.done && performance.now() < end);
        if (r.done) done(r.value);
        else later(slice, 0);
      };
      slice();
    }

    function botMove() {
      if (!G || G.over || !isBot() || G.thinking || G.moving || (G.kind === 'room' && net && !net.host)) {
        return;
      }
      if ((!net && !$('veil').hidden) || G.replay) return later(botMove, 400);
      const B = BOTS[G.bot];
      G.thinking = true;
      say(B[0] + ' Bot is thinking…');
      think(G.bot, (m) => {
        if (!G) return;
        const me = G;
        const a = Math.atan2(m.dy, m.dx) + rnd(-1, 1) * B[1];
        const pw = clamp(m.pw * (1 + rnd(-1, 1) * B[2]), 0.12, 1);
        const from = G.striker.x;
        const t0 = performance.now();
        const ang = safeForward(Math.sin(a)) ? a : Math.atan2(m.dy, m.dx);

        const move = () => {
          if (destroyed || G !== me || G.over) return;
          const k = clamp((performance.now() - t0) / 550, 0, 1);
          G.striker.x = G.striker.px = from + (m.x - from) * (1 - (1 - k) ** 3);
          thumb();
          if (k < 1) return later(move, 16);
          const t1 = performance.now();
          const pull = () => {
            if (destroyed || G !== me || G.over) return;
            const q = clamp((performance.now() - t1) / 600, 0, 1);
            aim = { dx: Math.cos(ang), dy: Math.sin(ang), p: pw * q };
            if (q < 1 || (!net && !$('veil').hidden) || G.replay) return later(pull, 16);
            G.thinking = false;
            say('');
            shoot(Math.cos(ang), Math.sin(ang), pw);
          };
          pull();
        };
        move();
      });
    }

    /* ---------- Canvas rendering ---------- */
    function shadow(x: number, y: number, r: number) {
      const g = cx.createRadialGradient(x + 4, y + 7, r * 0.55, x + 4, y + 7, r * 1.22);
      g.addColorStop(0, '#00000070');
      g.addColorStop(1, '#0000');
      disk(cx, x + 4, y + 7, r * 1.22, g);
    }

    function piece(x: number, y: number, t: Disc['t'], r: number) {
      cx.drawImage(sprite(t, save.striker, save.puck), x - r, y - r, r * 2, r * 2);
    }

    function netted() {
      if (!G) return;
      for (const d of G.ds) {
        if (!d.out || d.pocket == null || fx.some((f) => f.d === d)) continue;
        const [px, py] = POCKETS[d.pocket];
        const a = (d.slot || 0) * 6.28;
        cx.save();
        cx.beginPath();
        cx.arc(px, py, PR - 2, 0, Math.PI * 2);
        cx.clip();
        cx.globalAlpha = 0.42;
        piece(px + Math.cos(a) * 13, py + Math.sin(a) * 13, d.t, d.r * 0.72);
        cx.restore();
      }
    }

    function falling(f: FxItem) {
      const k = 1 - f.life;
      const slide = clamp(k / 0.3, 0, 1);
      const fall = clamp((k - 0.3) / 0.7, 0, 1);
      const e = 1 - (1 - slide) ** 2;
      const drop = fall * fall * (3 - 2 * fall);
      const sp = clamp(f.sp / 30, 0.15, 1);
      const dx = f.px - f.x;
      const dy = f.py - f.y;
      const q = Math.hypot(dx, dy) || 1;
      const over = Math.sin(Math.PI * fall) * (1 - fall) * 14 * sp;
      const x = f.x + dx * e + (dx / q) * over;
      const y = f.y + dy * e + (dy / q) * over;
      const sc = 1 - drop * 0.3;

      cx.save();
      if (fall > 0) {
        cx.beginPath();
        cx.arc(f.px, f.py, PR - 1 + (1 - drop) * 6, 0, Math.PI * 2);
        cx.clip();
      }
      cx.translate(x, y);
      cx.scale(sc, sc * (1 - Math.sin(Math.PI * clamp(fall * 1.6, 0, 1)) * 0.28));
      cx.globalAlpha = 1 - drop * 0.5;
      cx.drawImage(sprite(f.t, save.striker, save.puck), -f.r, -f.r, f.r * 2, f.r * 2);
      disk(cx, 0, 0, f.r, `rgba(0,0,0,${drop * 0.55})`);
      cx.restore();

      if (save.set.fx && fall > 0) {
        cx.globalAlpha = f.life;
        disk(cx, f.px, f.py, PR + 8 + fall * 34, null, '#ffe08a', 5 * f.life + 0.5);
        cx.globalAlpha = 1;
      }
    }

    function render(alpha: number) {
      if (!G || !cv.width) return;
      const qual = save.set.graphics === 'balanced' ? 'b' : 'h';
      const key = `${cv.width}-${save.board}-${qual}`;
      if (key !== boardKey) {
        boardKey = key;
        boardImg = document.createElement('canvas');
        boardImg.width = boardImg.height = cv.width;
        paintBoard(boardImg.getContext('2d')!, cv.width, save.board, qual === 'h');
      }
      const sx = shake > 0.2 ? (Math.random() - 0.5) * shake : 0;
      const sy = shake > 0.2 ? (Math.random() - 0.5) * shake : 0;
      cx.setTransform(1, 0, 0, 1, 0, 0);
      cx.clearRect(0, 0, cv.width, cv.height);
      const k = cv.width / W;
      cx.drawImage(boardImg!, sx * k, sy * k);
      cx.setTransform(k, 0, 0, k, (F + sx) * k, (F + sy) * k);
      if (flip()) {
        cx.translate(1000, 1000);
        cx.rotate(Math.PI);
      }

      const pos = (d: Disc): [number, number] =>
        G!.moving || G!.replay ? [d.px + (d.x - d.px) * alpha, d.py + (d.y - d.py) * alpha] : [d.x, d.y];
      const list = G.replay || [...G.ds, G.striker];
      const s = G.replay ? list[list.length - 1] : G.striker;

      netted();
      const nowSec = performance.now() / 1000;
      if (G.kind === 'gold' && G.target) {
        drawLuckyTarget(cx, G.target, reducedMotion ? 0 : nowSec);
      }
      for (const d of list) {
        if (!d.out) {
          const [x, y] = pos(d);
          shadow(x, y, d.r);
        }
      }
      if (save.set.trail) {
        trail.forEach((t, i) =>
          disk(cx, t[0], t[1], SR * (0.3 + (0.6 * i) / trail.length), `rgba(255,255,255,${(i / trail.length) * 0.22})`)
        );
      }
      for (const d of list) {
        if (d !== s && !d.out) {
          const [x, y] = pos(d);
          if (d.t === 'g' && G.kind === 'gold') {
            drawGoldenHalo(cx, x, y, d.r, reducedMotion ? 0 : nowSec);
          }
          piece(x, y, d.t, d.r);
        }
      }
      if (!s.out) {
        const [x, y] = pos(s);
        if (G.kind === 'gold' && !G.moving && !G.over) {
          drawGoldenHalo(cx, x, y, SR, reducedMotion ? 0 : nowSec);
        }
        if (!G.moving && !G.over && !G.replay) {
          const spin = save.set.anim ? performance.now() / 600 : 0;
          cx.strokeStyle = free(s.x, s.y) ? '#ffcf33' : '#ff3b30';
          cx.lineWidth = 6;
          cx.setLineDash([26, 14]);
          cx.lineDashOffset = -spin * 30;
          disk(cx, x, y, SR + 12, null, cx.strokeStyle, 6);
          cx.setLineDash([]);
        }
        piece(x, y, 's', SR);
        if (!G.moving && !solo() && G.frenzy[G.turn] >= 100 && human()) {
          disk(cx, x, y, SR + 22, null, '#ff6a00', 5);
        }
      }
      if (G.hint && !G.moving && !G.replay) {
        const h = G.hint;
        cx.strokeStyle = '#12a150';
        cx.lineWidth = 9;
        cx.setLineDash([20, 14]);
        cx.beginPath();
        cx.moveTo(s.x, s.y);
        cx.lineTo(s.x + h.dx * 430, s.y + h.dy * 430);
        cx.stroke();
        cx.setLineDash([]);
      }

      let a = aim;
      if (prec && !G.replay && human() && !G.moving && !G.over) {
        const q = (Number($<HTMLInputElement>('ang').value) * Math.PI) / 180;
        a = { dx: Math.cos(q), dy: Math.sin(q), p: Number($<HTMLInputElement>('pow').value) / 100 };
      }
      if (a && !G.moving) {
        const len = G.long ? 900 : G.kind === 'gold' ? 150 : 220 + save.up.aim * 60;
        if (save.set.guide || prec) {
          let t = len;
          let hitDisc: Disc | null = null;
          for (const d of G.ds) {
            if (d.out) continue;
            const vx = d.x - s.x;
            const vy = d.y - s.y;
            const along = vx * a.dx + vy * a.dy;
            const off = vx * vx + vy * vy - along * along;
            const min = (SR + R) ** 2;
            if (along > 0 && off < min) {
              const cand = along - Math.sqrt(min - off);
              if (cand > 0 && cand < t) {
                t = cand;
                hitDisc = d;
              }
            }
          }
          // Distance to inner rail boundary for cushion bank-shot preview
          let wallT = Infinity;
          let wallNx = 0;
          let wallNy = 0;
          if (a.dx > 0.001) {
            const tx = (1000 - SR - s.x) / a.dx;
            if (tx > 0 && tx < wallT) {
              wallT = tx;
              wallNx = -1;
              wallNy = 0;
            }
          } else if (a.dx < -0.001) {
            const tx = (SR - s.x) / a.dx;
            if (tx > 0 && tx < wallT) {
              wallT = tx;
              wallNx = 1;
              wallNy = 0;
            }
          }
          if (a.dy > 0.001) {
            const ty = (1000 - SR - s.y) / a.dy;
            if (ty > 0 && ty < wallT) {
              wallT = ty;
              wallNx = 0;
              wallNy = -1;
            }
          } else if (a.dy < -0.001) {
            const ty = (SR - s.y) / a.dy;
            if (ty > 0 && ty < wallT) {
              wallT = ty;
              wallNx = 0;
              wallNy = 1;
            }
          }
          const hitWall = !hitDisc && wallT < t;
          const endT = hitWall ? wallT : t;
          const hx = s.x + a.dx * endT;
          const hy = s.y + a.dy * endT;

          cx.strokeStyle = '#fff';
          cx.lineWidth = 7;
          cx.lineCap = 'round';
          cx.setLineDash([1, 17]);
          cx.beginPath();
          cx.moveTo(s.x, s.y);
          cx.lineTo(hx, hy);
          cx.stroke();
          cx.setLineDash([]);

          if (hitDisc && endT < len) {
            disk(cx, hx, hy, SR, '#ffffff18', '#ffffffdc', 3);
            if (save.set.bounce !== false) {
              const tx = hitDisc.x - hx;
              const ty = hitDisc.y - hy;
              const tq = Math.hypot(tx, ty) || 1;
              const nx = tx / tq;
              const ny = ty / tq;
              const predLen = Math.min(280, Math.max(95, (len - endT) * 0.95));
              cx.strokeStyle = '#ffd43bcc';
              cx.lineWidth = 5;
              cx.setLineDash([12, 12]);
              cx.beginPath();
              cx.moveTo(hitDisc.x + nx * (R + 2), hitDisc.y + ny * (R + 2));
              cx.lineTo(hitDisc.x + nx * (R + predLen), hitDisc.y + ny * (R + predLen));
              cx.stroke();
              cx.setLineDash([]);
              disk(cx, hitDisc.x, hitDisc.y, R + 3, null, '#ffd43bcc', 2.5);
            }
          } else if (hitWall && save.set.bounce !== false) {
            const dot = a.dx * wallNx + a.dy * wallNy;
            const rx = a.dx - 2 * dot * wallNx;
            const ry = a.dy - 2 * dot * wallNy;
            const bLen = Math.max(90, len - endT);
            cx.strokeStyle = '#74c0fccc';
            cx.lineWidth = 5;
            cx.setLineDash([10, 12]);
            cx.beginPath();
            cx.moveTo(hx, hy);
            cx.lineTo(hx + rx * bLen, hy + ry * bLen);
            cx.stroke();
            cx.setLineDash([]);
            disk(cx, hx, hy, 8, '#74c0fc');
          }
        }
        const al = 55 + a.p * 170;
        const ex = s.x + a.dx * al;
        const ey = s.y + a.dy * al;
        const an = Math.atan2(a.dy, a.dx);
        disk(cx, s.x, s.y, al, '#00000012', '#00000040', 2);
        // Subtle 25/50/75/100% power reference ticks
        for (const tick of [0.25, 0.5, 0.75, 1]) {
          const tr = 55 + tick * 170;
          if (Math.abs(a.p - tick) < 0.03) {
            disk(cx, s.x, s.y, tr, null, '#ffd43b70', 2);
          } else if (tick < a.p) {
            disk(cx, s.x, s.y, tr, null, '#ffffff28', 1.4);
          }
        }
        cx.strokeStyle = cx.fillStyle = lin(cx, s.x, s.y, ex + 0.1, ey + 0.1, '#ffd21e', '#e5303a');
        cx.lineWidth = 12;
        cx.beginPath();
        cx.moveTo(s.x + a.dx * 36, s.y + a.dy * 36);
        cx.lineTo(ex, ey);
        cx.stroke();
        cx.beginPath();
        cx.moveTo(ex + a.dx * 30, ey + a.dy * 30);
        for (const o of [2.3, -2.3]) {
          cx.lineTo(ex + Math.cos(an + o) * 24, ey + Math.sin(an + o) * 24);
        }
        cx.fill();
        cx.fillStyle = '#201a17';
        cx.font = '800 34px system-ui,-apple-system,sans-serif';
        cx.textAlign = 'center';
        cx.save();
        cx.translate(s.x, s.y);
        if (flip()) cx.rotate(Math.PI);
        cx.fillText(Math.round(a.p * 100) + '%', 0, G.turn && !flip() ? -62 : 74);
        cx.restore();
      }
      for (const f of fx) falling(f);
      if (particles.length) {
        for (const pt of particles) {
          cx.globalAlpha = clamp(pt.life, 0, 1) * 0.85;
          disk(cx, pt.x, pt.y, pt.r * (0.5 + 0.5 * pt.life), pt.color);
        }
        cx.globalAlpha = 1;
      }
      if (callouts.length) {
        cx.save();
        cx.textAlign = 'center';
        cx.textBaseline = 'middle';
        cx.font = '900 42px system-ui,-apple-system,sans-serif';
        for (const co of callouts) {
          const rise = (1 - co.life) * 58;
          const sc = 0.86 + Math.min(1, (1 - co.life) * 6) * 0.22;
          cx.save();
          cx.translate(co.x, co.y - rise * (flip() ? -1 : 1));
          if (flip()) cx.rotate(Math.PI);
          cx.scale(sc, sc);
          cx.globalAlpha = clamp(co.life * 1.4, 0, 1);
          cx.lineWidth = 8;
          cx.lineJoin = 'round';
          cx.strokeStyle = 'rgba(24,14,8,0.82)';
          cx.strokeText(co.text, 0, 0);
          cx.fillStyle = co.color;
          cx.fillText(co.text, 0, 0);
          cx.restore();
        }
        cx.restore();
      }
    }

    function tick(now: number) {
      const dt = Math.min(document.hidden ? 1000 : 100, now - last);
      last = now;
      if (!G || $('game').hidden) return;
      if ($('veil').hidden || net) {
        const speedMul = G.replay && save.set.slowReplay ? 0.55 : 1;
        acc += dt * speedMul;
        while (acc >= 16.667) {
          acc -= 16.667;
          fx = fx.filter((f) => (f.life -= 0.026) > 0);
          if (particles.length) {
            for (const pt of particles) {
              pt.x += pt.vx;
              pt.y += pt.vy;
              pt.vx *= 0.92;
              pt.vy *= 0.92;
              pt.life -= pt.decay;
            }
            particles = particles.filter((pt) => pt.life > 0);
          }
          if (callouts.length) {
            callouts = callouts.filter((co) => (co.life -= 0.022) > 0);
          }
          if (shake > 0) {
            shake *= 0.84;
            if (shake < 0.2) shake = 0;
          }
          if (G.replay) {
            const all = G.replay;
            for (const d of all) {
              d.px = d.x;
              d.py = d.y;
            }
            if (
              !step(all, (tp, d, a, b) => {
                if (tp !== 'pocket') return sfx(tp, a / 40);
                fx.push({ x: d.x, y: d.y, px: a, py: b ?? a, sp: Math.hypot(d.vx, d.vy), t: d.t, r: d.r, life: 1 });
                sfx('pocket');
              })
            ) {
              G.replay = null;
              say('Replay finished.');
              hud();
            }
          }
          if (G.moving) {
            const all = [...G.ds, G.striker];
            for (const d of all) {
              d.px = d.x;
              d.py = d.y;
            }
            const m = step(all, onEvent);
            if (!G.striker.out) trail.push([G.striker.x, G.striker.y]);
            if (trail.length > 12) trail.shift();
            if (!m) trail = [];
            if (!m) {
              if (!net) resolve();
              else if (net.host) {
                resolve();
                sendState();
              } else {
                settle();
              }
            }
          }
          if (!G) return;
        }
        if (!G.moving && !G.over && !solo() && !G.replay && (net ? true : human())) {
          sec += dt;
          if (sec >= 1000) {
            sec = 0;
            G.time = Math.max(0, G.time - 1);
            if (G.time <= 5 && G.time > 0 && human()) sfx('tick', 0.4);
            if (G.time <= 0 && (!net || net.host)) {
              aim = null;
              drag = null;
              passTurn();
              if (G.queen === 'pend') {
                const q = G.ds.find((d) => d.t === 'q');
                if (q) bringBack(q);
                G.queen = null;
              }
              say('Time is up.');
              nextTurn();
              if (net) sendState();
            } else {
              hud();
            }
          }
        }
      }
      render(acc / 16.667);
    }

    function loop(now: number) {
      if (destroyed) return;
      rafId = requestAnimationFrame(loop);
      tick(now);
    }

    /* ---------- Input handling ---------- */
    const point = (e: PointerEvent): [number, number] => {
      const r = cv.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * W - F;
      const y = ((e.clientY - r.top) / r.height) * W - F;
      return flip() ? [1000 - x, 1000 - y] : [x, y];
    };

    function aimAt() {
      if (!G || !drag) return;
      const s = G.striker;
      const dx = s.x - drag.x;
      const dy = s.y - drag.y;
      const d = Math.hypot(dx, dy);
      if (d < 50) {
        aim = null;
        return say('Release here to cancel.');
      }
      const a = Math.atan2(dy, dx) + (drag.off || 0);
      const was = aim?.p || 0;
      aim = { dx: Math.cos(a), dy: Math.sin(a), p: clamp(0.08 + (d - 50) / SENS[save.set.sens], 0, 1) };
      if (aim.p === 1 && was < 1) haptics(15);
      sendAim();
      say(safeForward(aim.dy) ? 'Power ' + Math.round(aim.p * 100) + '%. Release to strike.' : 'Tournament rules: aim forward.');
    }

    const onWrapDown = (e: PointerEvent) => {
      if (!ready() || !G) return;
      e.preventDefault();
      initAudio();
      const [x, y] = point(e);
      const s = G.striker;
      if (drag) {
        if (drag.type === 'aim' && !fine && e.pointerId !== drag.id) {
          fine = { id: e.pointerId, x: e.clientX, off: drag.off || 0 };
          wrap.setPointerCapture(e.pointerId);
        }
        return;
      }
      wrap.setPointerCapture(e.pointerId);
      G.hint = null;
      const onLine = Math.abs(y - BASE[G.turn]) < 50 && x > XMIN - 45 && x < XMAX + 45;
      const near = Math.hypot(x - s.x, y - s.y) < SR * 2.2;
      drag = { id: e.pointerId, x, y, x0: x, y0: y, type: near ? 'pick' : 'aim' };
      if (prec) {
        if (onLine && save.set.tap) {
          setX(x);
          drag.type = 'move';
        } else {
          drag.type = 'point';
          track(e);
        }
      } else if (!near && onLine && save.set.tap) {
        setX(x);
        drag.type = 'move';
      }
    };

    const track = (e: PointerEvent) => {
      if (!drag || !ready() || !G) return;
      if (fine && e.pointerId === fine.id) {
        drag.off = fine.off + (e.clientX - fine.x) * 0.0016;
        return aimAt();
      }
      if (e.pointerId !== drag.id) return;
      const [x, y] = point(e);
      const s = G.striker;
      drag.x = x;
      drag.y = y;
      if (drag.type === 'pick') {
        const dx = Math.abs(x - drag.x0);
        const dy = Math.abs(y - drag.y0);
        if (Math.max(dx, dy) < 18) return;
        drag.type = dx > dy * 2 && save.set.tap ? 'move' : 'aim';
      }
      if (drag.type === 'move') return setX(x);
      if (drag.type === 'point') {
        $<HTMLInputElement>('ang').value = String((Math.atan2(y - s.y, x - s.x) * 180) / Math.PI);
        return;
      }
      aimAt();
    };

    const release = (e: PointerEvent, cancel = false) => {
      if (fine && e.pointerId === fine.id) {
        fine = null;
        return;
      }
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag;
      const a = aim;
      drag = fine = null;
      aim = null;
      sendAim(true);
      if (d.type === 'aim') {
        if (a && !cancel) shoot(a.dx, a.dy, a.p);
        else say('Shot cancelled.');
      }
    };

    wrap.addEventListener('pointerdown', onWrapDown);
    wrap.addEventListener('pointermove', track);
    wrap.addEventListener('pointerup', (e) => release(e));
    wrap.addEventListener('pointercancel', (e) => release(e, true));
    wrap.addEventListener('lostpointercapture', (e) => release(e, true));
    wrap.addEventListener('contextmenu', (e) => e.preventDefault());

    const onVisibility = () => {
      if (document.hidden && G && !net && !G.over && $('veil').hidden) {
        drag = fine = aim = null;
        menu();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    const slide = (e: PointerEvent) => {
      if (!G) return;
      const r = $('ctl').getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * W - F;
      setX(flip() ? 1000 - x : x);
      if (G.kind === 'tutorial' && G.lesson === 0) {
        G.lesson = 1;
        say('Step 2 of 3: pull back on the board and release to strike.');
      }
    };

    const sl = $('sl');
    sl.addEventListener('pointerdown', (e) => {
      if (!ready()) return;
      sl.setPointerCapture(e.pointerId);
      slide(e);
    });
    sl.addEventListener('pointermove', (e) => {
      if (sl.hasPointerCapture(e.pointerId) && ready()) slide(e);
    });
    sl.addEventListener('keydown', (e) => {
      const d = (e.key === 'ArrowLeft' ? -8 : e.key === 'ArrowRight' ? 8 : 0) * (flip() ? -1 : 1);
      if (d && G) setX(G.striker.x + d);
    });

    $('left').innerHTML = ic('back');
    $('right').innerHTML = ic('next');
    $('gBack').innerHTML = ic('back');
    $('gFull').innerHTML = ic('full');

    for (const [id, d] of [
      ['left', -1],
      ['right', 1],
    ] as const) {
      const b = $(id);
      let held = 0;
      const go = (n: number) => {
        if (!ready() || !G) return;
        const x = G.striker.x;
        const k = flip() ? -d : d;
        setX(x + k * n);
        if (tourOn() && G.striker.x === x) setX(x + k * 62);
      };
      const stop = () => window.clearInterval(nudgeInterval);
      b.addEventListener('pointerdown', () => {
        stop();
        go(4);
        held = 0;
        nudgeInterval = window.setInterval(() => {
          if (++held > 5) go(5);
        }, 50);
      });
      b.addEventListener('pointerup', stop);
      b.addEventListener('pointerleave', stop);
      b.addEventListener('pointercancel', stop);
      b.addEventListener('click', (e) => {
        if (!e.detail) go(4);
      });
    }

    const turnAim = (d: number) => {
      const el = $<HTMLInputElement>('ang');
      el.value = String(((Number(el.value) + d + 540) % 360) - 180);
    };
    $('angM').onclick = () => turnAim(-0.5);
    $('angP').onclick = () => turnAim(0.5);
    $('strike').onclick = () => {
      if (!ready()) return;
      const q = (Number($<HTMLInputElement>('ang').value) * Math.PI) / 180;
      shoot(Math.cos(q), Math.sin(q), Number($<HTMLInputElement>('pow').value) / 100);
    };

    $('gBack').onclick = menu;
    $('gSound').onclick = () => {
      save.set.sound = !save.set.sound;
      persist();
      hud();
    };

    $('tools').onclick = (e) => {
      const b = (e.target as Element).closest<HTMLElement>('[data-t]');
      if (!b || !G) return;
      const id = b.dataset.t;
      if (id === 'tPrec') {
        prec = !prec;
        b.classList.toggle('on', prec);
        $('prec').hidden = !prec;
        aim = null;
        resize();
        if (prec) say('Set angle and power, then press Strike.');
      }
      if (id === 'tGuide') {
        G.long = !G.long;
        b.classList.toggle('on', Boolean(G.long));
      }
      if (id === 'tUndo' && !G.moving && G.hist.length) {
        const s = G.hist.pop()!;
        G.ds = s.ds;
        G.score = s.score;
        G.shots--;
        placeStriker(s.x);
        hud();
        say('Last shot undone.');
      }
      if (id === 'tReset') start('practice');
      if (id === 'tReplay' && !G.moving && G.last && !G.replay) {
        G.replay = G.last.map((d) => ({ ...d, out: d.out, px: d.x, py: d.y }));
        trail = [];
        fx = [];
        aim = drag = null;
        say('Replaying the last shot…');
        hud();
      }
      if (id === 'tHint' && ready() && !G.thinking && (G.kind === 'practice' || G.hints > 0)) {
        if (G.kind === 'ai') G.hints--;
        G.thinking = true;
        say('Finding the best line…');
        hud();
        const me = G;
        const turn = G.turn;
        think(4, (m) => {
          if (G !== me) return;
          G.thinking = false;
          if (G.turn !== turn || G.moving) {
            hud();
            return;
          }
          const q = Math.hypot(m.dx, m.dy) || 1;
          G.hint = { x: m.x, dx: m.dx / q, dy: m.dy / q, p: m.pw };
          G.striker.x = G.striker.px = m.x;
          thumb();
          say('Follow the green line at ' + Math.round(m.pw * 100) + '% power.');
          hud();
        });
      }
      if (id === 'tChat') stickers();
      if (id === 'tSay') {
        sheet(
          `<h2>Chat</h2><div class="chips">${[
            'Good shot',
            'Well played',
            'Your turn, partner',
            'Go for the queen',
            'One more game?',
          ]
            .map((t) => `<button data-a="r-say" data-v="${t}">${t}</button>`)
            .join(
              ''
            )}</div><input type="text" id="gsay" maxlength="80" placeholder="Type a message" aria-label="Message"><button class="cta" data-a="r-say">Send</button>${doneBtn}`
        );
      }
      if (id === 'tMenu') menu();
    };

    /* ---------- Menus ---------- */
    const walletBar = () =>
      `<div class="wallet">` +
      `<span class="wpill gem" aria-label="${save.gems} gems">${rewardIconSVG('gem', 16)}<b>${fmt(save.gems)}</b></span>` +
      `<span class="wpill coin" aria-label="${save.coins} coins">${rewardIconSVG('coins', 16)}<b>${fmtShort(save.coins)}</b></span>` +
      `<button class="wpill tkt" data-a="jp-open" aria-label="${save.tickets} jackpot tickets">${rewardIconSVG('ticket', 16)}<b>${save.tickets}</b></button>` +
      `</div>`;

    const head = (t: string, brand = false) =>
      `<div class="row sp head-row"><div class="row grow" style="gap:10px;min-width:0">${
        brand ? `<img src="/assets/gcb-logo-icon.png" alt="" class="brand-mark" draggable="false" />` : ''
      }<h1 class="grow">${t}</h1></div>${walletBar()}</div>`;
    const seg = (a: string, cur: string, opts: [string, string][]) =>
      `<div class="seg">${opts
        .map(([v, l]) => `<button class="${v === cur ? 'on' : ''}" data-a="${a}" data-v="${v}">${l}</button>`)
        .join('')}</div>`;
    const sw = (k: keyof SaveData['set'], l: string) =>
      `<div><span class="grow">${l}</span><button class="sw" role="switch" aria-checked="${Boolean(
        save.set[k]
      )}" aria-label="${l}" data-a="sw" data-v="${k}"><i></i></button></div>`;
    const act = (a: string, l: string, s: string, right: string, dis: boolean) =>
      `<div><span class="grow">${l}<br><small>${s}</small></span><button data-a="${a}" ${
        dis ? 'disabled' : ''
      }>${right}</button></div>`;

    function idCard(manage: boolean) {
      const a = save.acc!;
      return `<div class="idcard"><small>GAMURA CAROM BOARD ID</small><b>${escHtml(a.id)}</b><small>${escHtml(
        clean(a.name)
      )} · ${escHtml(clean(a.email, 60))}<br>${
        a.google ? 'Signed in with Google · Cloud sync' : 'Registered on this device'
      }</small>${
        manage
          ? '<div class="row"><button data-a="acc-copy">Copy ID</button><button data-a="acc-open">Edit</button><button data-a="acc-out">Sign out</button></div>'
          : ''
      }</div>`;
    }

    const accountCard = () =>
      save.acc ? idCard(true) : '<button class="cta" data-a="acc-open">Register or sign in</button>';

    const PAGES: Record<TabId, () => string> = {
      play: () => {
        const goalPct = Math.min(100, Math.round((save.goal / 100) * 100));
        const goalReady = save.goal >= 100 && !save.goalClaimed;
        const modeLabel =
          ui.mode === 'carrom' ? '9 pieces Carrom' : ui.mode === 'pool' ? 'Disc Pool' : 'Freestyle 160';
        const arenaCarousel =
          ui.opp === 'ai'
            ? `<div class="arena-wrap">` +
              `<button class="arena-nav prev" data-a="arena-step" data-v="-1" aria-label="Previous arena">${ic('back')}</button>` +
              `<div class="arena-carousel" id="arenas">${ARENAS.map((a, i) => {
                const meta = ARENA_META[i] || ARENA_META[0];
                const isOn = i === ui.arena;
                return `<button class="arena-card ${isOn ? 'on' : ''}" style="--a1:${meta.grad[0]};--a2:${meta.grad[1]};--aa:${meta.accent}" data-a="arena" data-v="${i}">` +
                  `<div class="arena-sky">${arenaLandmarkSVG(i)}</div>` +
                  `<div class="arena-badge"><span class="arena-city">${a[0]}</span><span class="arena-tag">${meta.tag}</span></div>` +
                  `<span class="arena-cp">+${meta.cp} CP</span>` +
                  `<div class="arena-rew">` +
                  `<span>${rewardIconSVG('coins', 22)}<b>${fmtShort(a[1] * 2)}</b></span>` +
                  `<span>${rewardIconSVG('cp', 22)}<b>${meta.cp}</b></span>` +
                  `<span>${rewardIconSVG('ticket', 22)}<b>+${meta.tickets}</b></span>` +
                  `<span>${rewardIconSVG('chest', 22)}<b>${meta.chestPct}%</b></span>` +
                  `</div>` +
                  `<div class="arena-fee">Entry: <b>${fmt(a[1])}</b> coins</div>` +
                  `<div class="arena-rule">Rules: ${modeLabel}</div>` +
                  `</button>`;
              }).join('')}</div>` +
              `<button class="arena-nav next" data-a="arena-step" data-v="1" aria-label="Next arena">${ic('next')}</button>` +
              `</div>`
            : '';
        return (
          head(T('play'), true) +
          `<div class="cols"><div class="col">` +
          `<button class="card row acc" data-a="${
            save.acc ? 'acc-view' : 'acc-open'
          }"><span class="av" style="background:${COLORS[save.color]}">${escHtml(
            (save.name || 'G')[0].toUpperCase()
          )}</span><span class="grow"><b>${escHtml(save.name || 'Guest')}</b><small>${
            save.acc ? escHtml(save.acc.id) : 'Register to get your GCB ID'
          } · Lv ${level()} · ${fmt(save.cp)} CP</small><span class="bar"><i style="width:${save.xp % 100}%"></i></span></span>${ic(
            'next'
          )}</button>` +
          `<button class="goal-card ${goalReady ? 'ready' : ''}" data-a="goal-claim" ${
            goalReady ? '' : 'disabled'
          }>` +
          `<div class="grow"><b>Daily Goal · ${save.goalClaimed ? 'Claimed!' : `${save.goal} / 100`}</b>` +
          `<span class="bar goal-bar"><i style="width:${goalPct}%"></i></span></div>` +
          `<span class="goal-rew">${rewardIconSVG('ticket', 28)}<b>${goalReady ? 'Claim!' : '×5'}</b></span>` +
          `</button>` +
          (save.match ? `<button class="cta" data-a="resume">${T('resume')}</button>` : '') +
          `<button class="hero" data-a="r-open">${ic('users')}<span class="grow"><b>Room match</b><small>Play with friends on their own phones, 1v1 or 2v2</small></span>${ic(
            'next'
          )}</button>` +
          `<button class="hero gold" data-a="career">${ic('trophy')}<span class="grow"><b>Career · Level ${nextLevel()}</b><small>${save.career.reduce(
            (a, b) => a + (b || 0),
            0
          )} of 90 stars</small></span>${ic('next')}</button>` +
          `<div class="tiles">${[
            ['practice', 'aim', T('practice'), '#0a6cff', false],
            ['gold', 'star', 'Lucky Shot', '#d99200', save.gold === today()],
            ['jp-open', 'trophy', 'Jackpot', '#7c3aed', false],
            ['royal-open', 'gift', 'Royal Drops', '#e0487d', false],
            ['spin', 'wheel', 'Lucky Wheel', '#0d9488', save.spin === today()],
            ['tutorial', 'guide', T('tutorial'), '#27a84a', false],
          ]
            .map(
              ([a, i, l, c, d]) =>
                `<button data-a="${a}" ${d ? 'disabled' : ''}><i style="--c:${c}">${ic(String(i))}</i>${l}</button>`
            )
            .join('')}</div></div><div class="col"><h2>Quick match</h2>` +
          MODES.map(
            ([v, n, d]) =>
              `<button class="mode ${ui.mode === v ? 'on' : ''}" data-a="mode" data-v="${v}"><canvas data-mini="${v}" width="108" height="108"></canvas><span><b>${n}</b><small>${d}</small></span></button>`
          ).join('') +
          seg('opp', ui.opp, [
            ['ai', T('computer')],
            ['two', T('two')],
          ]) +
          (ui.opp === 'ai'
            ? `<small>Bot level</small><div class="chips fade-x">${BOTS.map(
                (b, i) =>
                  `<button class="${i === Math.min(BOTS.length - 1, Math.max(save.bot, ui.arena)) ? 'on' : ''}" ${
                    i < Math.min(BOTS.length - 1, ui.arena) ? 'disabled' : ''
                  } data-a="bot" data-v="${i}">${b[0]}</button>`
              ).join('')}</div>${arenaCarousel}`
            : '') +
          `<button class="cta" data-a="start">${T('start')}</button></div></div>`
        );
      },

      rewards: () => {
        const dayIdx = save.streak % 7;
        const claimedToday = save.daily === today();
        const doneCount = claimedToday ? (save.streak % 7 === 0 && save.streak > 0 ? 7 : dayIdx) : dayIdx;
        const royalLeft = ROYAL_OFFERS.length - save.royalClaimed.length;
        const jpFree = save.jackpotFree !== today();
        const calCards = DAILY_CALENDAR.map((item, i) => {
          const isDone = i < doneCount;
          const isNow = !claimedToday && i === dayIdx;
          const cls = `cal-card ${item.featured ? 'cal-day7' : ''} ${isDone ? 'done' : ''} ${
            isNow ? 'now' : !isDone ? 'locked' : ''
          }`;
          const btnAttr = isNow ? 'data-a="daily"' : 'disabled';
          return `<button class="${cls}" ${btnAttr}>` +
            `<span class="cal-top"><small>Day ${item.day}</small>${
              isDone ? '<i class="cal-ok">✓</i>' : isNow ? '<i class="cal-badge">Claim</i>' : '<i class="cal-lock">●</i>'
            }</span>` +
            `<span class="cal-ico">${rewardIconSVG(item.icon, item.featured ? 56 : 42)}</span>` +
            `<span class="cal-txt"><b>${item.title}</b><small>${item.sub}</small></span>` +
            `</button>`;
        }).join('');
        return (
          head(T('rewards')) +
          `<div class="jp-banner">` +
          `<div class="grow"><small>GCB SPECIAL</small><b>Jackpot Roulette</b><span>${
            jpFree ? '1 FREE daily spin ready!' : `${save.tickets} ticket${save.tickets === 1 ? '' : 's'} ready`
          }</span></div>` +
          `<button class="jp-go" data-a="jp-open">${rewardIconSVG('ticket', 22)} Spin</button>` +
          `</div>` +
          `<div class="daily-cal">` +
          `<div class="row sp"><div><b>Daily Reward Calendar</b><br><small>Streak: ${save.streak} day${
            save.streak === 1 ? '' : 's'
          } · Claim a new gift every day</small></div>${
            claimedToday
              ? '<span class="cal-pill done">Claimed today</span>'
              : '<button class="cal-pill" data-a="daily">Claim Day ' + (dayIdx + 1) + '</button>'
          }</div>` +
          `<div class="cal-grid">${calCards}</div>` +
          `</div>` +
          `<div class="list">` +
          act(
            'royal-open',
            'Royal Drops',
            `${royalLeft} free drop${royalLeft === 1 ? '' : 's'} · Refreshes in ${timeUntilMidnight()}`,
            royalLeft > 0 ? `Open (${royalLeft})` : 'View',
            false
          ) +
          act('gold', 'Lucky Shot', 'Land Gold Puck on target for up to 75 Gems', 'Play', save.gold === today()) +
          act('spin', 'Lucky wheel', 'One free spin a day', 'Spin', save.spin === today()) +
          act('chest', 'Victory chests', save.chests + ' waiting', 'Open', !save.chests) +
          `</div><h2>Daily missions</h2><div class="list">` +
          MISSIONS.map(([n, g, r], i) => {
            const cur = Math.min(save.m[i], g);
            const pct = Math.round((cur / g) * 100);
            const done = save.claimed.includes(i);
            return `<div><span class="grow">${n}<br><small>${cur} of ${g} · ${r} coins, against the computer</small><span class="bar m-bar"><i style="width:${pct}%"></i></span></span><button data-a="claim${i}" ${
              done || cur < g ? 'disabled' : ''
            }>${done ? 'Done' : 'Claim'}</button></div>`;
          }).join('') +
          `</div>`
        );
      },

      gear: () => {
        const k = ui.gear;
        const tuple =
          k === 's'
            ? [STRIKERS, save.own, save.striker]
            : k === 'p'
              ? [PUCKS, save.ownP, save.puck]
              : k === 'b'
                ? [BOARDS, save.ownB, save.board]
                : null;
        const ownedCount = tuple ? (tuple[1] as number[]).length : 0;
        const totalCount = tuple ? (tuple[0] as readonly unknown[]).length : 0;
        const canShuffle =
          save.own.length > 1 || save.ownP.length > 1 || save.ownB.length > 1;
        return (
          head(T('gear')) +
          `<div class="row sp gear-meta"><small>${
            tuple ? `${ownedCount} of ${totalCount} unlocked` : 'Boost striker physics'
          }</small>${
            canShuffle
              ? '<button class="rand-btn" data-a="rand-gear">Shuffle owned</button>'
              : ''
          }</div>` +
          seg('gear', k, [
            ['s', 'Strikers'],
            ['p', 'Coins'],
            ['b', 'Boards'],
            ['u', 'Upgrades'],
          ]) +
          `<div class="list">` +
          (tuple
            ? (tuple[0] as readonly [string, number, string, string, string?][])
                .map((it, i) => {
                  const own = tuple[1] as number[];
                  const cur = tuple[2] as number;
                  return `<div><canvas class="gprev ${k === 'b' ? 'sq' : ''}" data-prev="${k}" data-idx="${i}" width="96" height="96"></canvas><span class="grow">${it[0]}<br><small>${
                    own.includes(i) ? 'Owned' : fmt(it[1]) + ' coins'
                  }</small></span><button data-a="item" data-v="${i}" ${
                    i === cur || (!own.includes(i) && save.coins < it[1]) ? 'disabled' : ''
                  }>${i === cur ? 'In use' : own.includes(i) ? 'Use' : 'Buy'}</button></div>`;
                })
                .join('')
            : ([
                ['power', 'Power', 'Faster strikes · +2.5 max speed per tier'],
                ['aim', 'Aim line', 'Longer guide · +60 reach per tier'],
                ['weight', 'Weight', 'Heavier hit · +8% mass per tier'],
              ] as const)
                .map(([u, n, d]) => {
                  const l = save.up[u];
                  const c = 500 * (l + 1) ** 2;
                  const pips = Array.from(
                    { length: 4 },
                    (_, idx) => `<i class="${idx < l ? 'f' : ''}"></i>`
                  ).join('');
                  return `<div><span class="grow">${n} · ${l}/4<br><small>${d}</small><span class="pips">${pips}</span></span><button data-a="up-${u}" ${
                    l >= 4 || save.coins < c ? 'disabled' : ''
                  }>${l >= 4 ? 'Max' : fmt(c)}</button></div>`;
                })
                .join('')) +
          `</div>`
        );
      },

      profile: () => {
        const s = save.st;
        return (
          head(T('profile')) +
          accountCard() +
          `<div class="card row"><span class="av" style="background:${
            COLORS[save.color]
          };width:56px;height:56px;font-size:22px">${escHtml(
            (save.name || 'G')[0].toUpperCase()
          )}</span><div class="grow"><input type="text" id="nm" maxlength="14" value="${escHtml(
            save.name
          )}" placeholder="${T('name')}" aria-label="${T('name')}"><small>Level ${level()} · ${
            save.xp
          } XP</small></div></div>
<div class="row sp">${COLORS.map(
            (c, i) =>
              `<button class="av" style="background:${c};border:3px solid ${
                i === save.color ? 'var(--fg)' : 'transparent'
              }" data-a="color" data-v="${i}" aria-label="Avatar colour ${i + 1}"></button>`
          ).join('')}</div>
<div class="stats">${[
            ['Played', s.played],
            ['Won', s.won],
            ['Win rate', s.played ? Math.round((s.won / s.played) * 100) + '%' : '–'],
            ['Coins in', s.pocketed],
            ['Queens', s.queens],
            ['Best streak', s.best],
          ]
            .map(([l, v]) => `<div><b>${v}</b><small>${l}</small></div>`)
            .join('')}</div>
<h2>Achievements</h2><div class="list">${ACH.map(
            ([n, f]) => `<div><span class="grow">${n}</span><small>${f(s) ? 'Unlocked' : 'Locked'}</small></div>`
          ).join('')}</div>
<h2>Recent matches</h2><div class="list">${
            save.hist.length
              ? save.hist
                  .map(
                    (h) =>
                      `<div><span class="grow">${MODES.find((m) => m[0] === h.md)![1]} · ${
                        ARENAS[h.a][0]
                      }<br><small>${escHtml(h.d)}</small></span><b style="color:var(--${
                        h.won ? 'good' : 'bad'
                      })">${h.won ? 'Won' : 'Not won'}</b></div>`
                  )
                  .join('')
              : '<div class="mute">Matches against the computer appear here.</div>'
          }</div>`
        );
      },

      settings: () =>
        head(T('settings')) +
        `<div class="list">${sw('sound', 'Sound effects')}<div><span>Volume</span><input type="range" id="vol" value="${
          save.set.volume
        }" aria-label="Volume"></div>${sw('vibe', 'Vibration')}</div>
<h2>Gameplay</h2><div class="list">${sw('guide', 'Aim guide')}${sw(
          'bounce',
          'Rebound & target aim line'
        )}${sw('slowReplay', 'Slow-motion replay')}${sw(
          'tap',
          'Tap the line to place striker'
        )}${sw('trail', 'Striker trail')}${sw('fx', 'Pocket effects')}${sw(
          'anim',
          'Animated striker ring'
        )}${sw('chat', 'Stickers in matches')}${sw('tour', 'Tournament rules')}</div>
<h2>Graphics quality</h2>${seg('graphics', save.set.graphics || 'high', [
          ['high', 'High'],
          ['balanced', 'Balanced'],
        ])}
<h2>Touch sensitivity</h2>${seg('sens', save.set.sens, [
          ['low', 'Low'],
          ['mid', 'Medium'],
          ['high', 'High'],
        ])}
<h2>Appearance</h2>${seg('look', save.set.look, [
          ['auto', 'Auto'],
          ['light', 'Light'],
          ['dark', 'Dark'],
        ])}
<h2>${T('language')}</h2>${seg('lang', save.lang, [
          ['en', 'English'],
          ['ta', 'தமிழ்'],
          ['hi', 'हिंदी'],
        ])}
<div class="list"><button data-a="full"><span class="grow">Full screen</span>${ic(
          'full'
        )}</button><button data-a="rules"><span class="grow">Rules</span>${ic(
          'next'
        )}</button><button data-a="privacy"><span class="grow">Privacy</span>${ic(
          'next'
        )}</button><a href="/terms" data-a="terms"><span class="grow">${T('terms')}</span>${ic(
          'next'
        )}</a><button data-a="wipe" style="color:var(--bad)"><span class="grow">${
          ui.confirm ? 'Tap again to erase all progress' : 'Reset progress'
        }</span></button></div>
<div class="brand-foot"><img src="/assets/gcb-logo-icon.png" alt="GAMURA Carom Board" class="brand-foot-icon" draggable="false" /><small>GAMURA Carom Board (GCB) · Created by Selvaranjan Ganthi</small></div>`,
    };

    function draw(keepScroll = false) {
      newDay();
      const pg = $('page');
      const y = pg.scrollTop;
      const x = root.querySelector<HTMLElement>('#arenas')?.scrollLeft || 0;
      pg.innerHTML = PAGES[ui.tab]();
      pg.scrollTop = keepScroll ? y : 0;
      const arenas = root.querySelector<HTMLElement>('#arenas');
      if (arenas) arenas.scrollLeft = x;
      $('tabs').innerHTML = TABS.map(
        ([t, i]) =>
          `<button class="${t === ui.tab ? 'on' : ''}" data-tab="${t}">${ic(i)}${T(t)}</button>`
      ).join('');
      $$<HTMLCanvasElement>('[data-mini]').forEach((c) => {
        const g = c.getContext('2d')!;
        const m = c.dataset.mini;
        paintBoard(g, 108, save.board);
        const k = 108 / W;
        g.setTransform(k, 0, 0, k, F * k, F * k);
        const set: [number, number, Disc['t']][] =
          m === 'pool'
            ? [
                [500, 420, 0],
                [420, 540, 1],
                [590, 550, 0],
              ]
            : m === 'carrom'
              ? [
                  [500, 500, 'q'],
                  [420, 420, 0],
                  [590, 590, 1],
                ]
              : [
                  [360, 500, 0],
                  [500, 500, 'q'],
                  [640, 500, 1],
                ];
        for (const [px, py, t] of set) {
          g.drawImage(sprite(t, save.striker, save.puck), px - 70, py - 70, 140, 140);
        }
      });
      $$<HTMLCanvasElement>('[data-prev]').forEach((c) => {
        const kind = c.dataset.prev as 's' | 'p' | 'b';
        const idx = Number(c.dataset.idx) || 0;
        drawEquipmentPreview(c, kind, idx, save.striker, save.puck);
      });
    }

    function career() {
      sheet(
        `<h2>Career</h2><p class="mute">Levels 5, 10, 15, 20 and 25 are solo challenges. Levels 21 to 30 use tournament rules.</p><div class="lv">${LEVELS.map(
          (l) => {
            const s = save.career[l.n - 1] || 0;
            const open = l.n <= nextLevel();
            return `<button class="${l.n === nextLevel() && !s ? 'on' : ''}" data-a="level" data-v="${
              l.n
            }" ${open ? '' : 'disabled'} aria-label="Level ${l.n}, ${
              l.ch ? 'challenge' : BOTS[l.bot][0]
            }">${l.n}<small>${s ? '★'.repeat(s) : l.ch ? '◎' : ''}</small></button>`;
          }
        ).join('')}</div>${doneBtn}`
      );
    }

    function home() {
      clearTimers();
      if (net) leaveRoom();
      G = null;
      drag = fine = aim = null;
      $('luckyHud').hidden = true;
      $('game').hidden = true;
      $('page').hidden = $('tabs').hidden = false;
      closeSheet();
      draw();
    }

    function stickers() {
      sheet(
        `<h2>GAMURA stickers · ${STICKERS.length}</h2><div class="stk">${STICKERS.map(
          ([label], i) =>
            `<button data-a="send" data-v="${i}" aria-label="${label}">${stickerSVG(i)}</button>`
        ).join('')}</div>${doneBtn}`
      );
    }

    function fly(i: number, side: number) {
      const d = document.createElement('div');
      d.className = 'fly';
      d.style[side ? 'right' : 'left'] = '0';
      d.innerHTML = stickerSVG(i);
      $('app').appendChild(d);
      later(() => d.remove(), 2200);
      sfx('pop', 0.5);
    }

    function reward(c: number, title: string) {
      save.coins += c;
      persist();
      sfx('win', 0.6);
      draw(true);
      sheet(`<h2>${title}</h2><p>+${fmt(c)} coins</p><button class="cta" data-a="close">Collect</button>`);
    }

    function spin() {
      const seg_ = [100, 250, 150, 500, 100, 300, 200, 1000];
      const i = Math.floor(Math.random() * 8);
      const a = 360 / 8;
      save.spin = today();
      save.coins += seg_[i];
      persist();
      draw(true);
      sheet(
        `<h2>Lucky wheel</h2><div style="text-align:center;font-size:20px">▼</div><canvas id="wheel" width="520" height="520"></canvas><p id="won" style="text-align:center">Spinning…</p>${doneBtn}`
      );
      const wc = $<HTMLCanvasElement>('wheel');
      const c = wc.getContext('2d')!;
      c.translate(260, 260);
      seg_.forEach((v, k) => {
        const s = ((k * a - 90 - a / 2) * Math.PI) / 180;
        c.beginPath();
        c.moveTo(0, 0);
        c.arc(0, 0, 250, s, s + (a * Math.PI) / 180);
        c.fillStyle = ['#e0342b', '#1f6fe0', '#27a84a', '#e08a00'][k % 4];
        c.fill();
        c.save();
        c.rotate((k * a * Math.PI) / 180);
        c.fillStyle = '#fff';
        c.font = '800 34px system-ui,-apple-system,sans-serif';
        c.textAlign = 'center';
        c.fillText(String(v), 0, -175);
        c.restore();
      });
      disk(c, 0, 0, 44, '#fff');
      const end = () => {
        const wonEl = root.querySelector('#won');
        if (wonEl) wonEl.textContent = 'You won ' + seg_[i] + ' coins';
        sfx('win', 0.6);
      };
      if (wc.animate && !window.matchMedia('(prefers-reduced-motion:reduce)').matches) {
        wc.animate([{ transform: 'rotate(0)' }, { transform: `rotate(${1800 - i * a}deg)` }], {
          duration: 3200,
          easing: 'cubic-bezier(.15,.7,.1,1)',
          fill: 'forwards',
        }).onfinish = end;
      } else {
        wc.style.transform = `rotate(${-i * a}deg)`;
        end();
      }
    }

    let jpBusy = false;
    function openJackpot() {
      const free = save.jackpotFree !== today();
      const stripItems = Array.from({ length: 4 }, () => JACKPOT_PRIZES).flat();
      sheet(
        `<div class="jp-head"><div><small>100% AD-FREE</small><h2>Jackpot Roulette</h2></div><span class="wpill tkt">${rewardIconSVG(
          'ticket',
          18
        )}<b>${save.tickets}</b></span></div>` +
          `<div class="jp-strip-wrap"><div class="jp-pointer" aria-hidden="true">▼</div>` +
          `<div class="jp-strip" id="jpStrip">${stripItems
            .map(
              (p) =>
                `<div class="jp-slot ${p.tier}">${rewardIconSVG(p.icon, 36)}<b>${p.label}</b></div>`
            )
            .join('')}</div></div>` +
          `<p id="jpRes" class="mute" style="text-align:center">Spin with Tickets or claim your free daily pull!</p>` +
          `<div class="two">` +
          `<button class="cta" data-a="jp-spin" data-v="1" ${
            free || save.tickets >= 1 ? '' : 'disabled'
          }>${free ? 'Free Spin!' : 'Spin · 1 Ticket'}</button>` +
          `<button class="jp-five" data-a="jp-spin" data-v="5" ${
            save.tickets >= 5 ? '' : 'disabled'
          }>Spin ×5 Tickets</button>` +
          `</div>${doneBtn}`
      );
    }

    function runJackpot(count: number) {
      if (jpBusy) return;
      const isFree = count === 1 && save.jackpotFree !== today();
      if (!isFree && save.tickets < count) return;
      jpBusy = true;
      if (isFree) save.jackpotFree = today();
      else save.tickets -= count;

      const picks = Array.from({ length: count }, () => {
        const r = Math.random();
        if (r < 0.08) return 9; // Pro Striker / 2000
        if (r < 0.17) return 7; // 10,000 coins
        if (r < 0.27) return 8; // Lucky Box
        if (r < 0.4) return 5; // 75 Gems
        if (r < 0.55) return 4; // 7,500 coins
        return Math.floor(Math.random() * 4);
      });

      const wonSummary: string[] = [];
      let totalCoins = 0;
      let totalGems = 0;
      let totalTickets = 0;
      let totalChests = 0;
      let unlockedName = '';
      for (const idx of picks) {
        const p = JACKPOT_PRIZES[idx];
        if (p.coins) totalCoins += p.coins;
        if (p.gems) totalGems += p.gems;
        if (p.tickets) totalTickets += p.tickets;
        if (p.chests) totalChests += p.chests;
        if (p.unlockStriker) {
          const locked = STRIKERS.map((_, i) => i).filter((i) => !save.own.includes(i));
          if (locked.length) {
            const pick = locked[0];
            save.own.push(pick);
            unlockedName = STRIKERS[pick][0];
          } else {
            totalCoins += 3000;
          }
        }
      }
      save.coins += totalCoins;
      save.gems += totalGems;
      save.tickets += totalTickets;
      save.chests = Math.min(9, save.chests + totalChests);
      if (totalCoins) wonSummary.push(`+${fmt(totalCoins)} coins`);
      if (totalGems) wonSummary.push(`+${totalGems} gems`);
      if (totalTickets) wonSummary.push(`+${totalTickets} ticket${totalTickets > 1 ? 's' : ''}`);
      if (totalChests) wonSummary.push(`+${totalChests} chest${totalChests > 1 ? 's' : ''}`);
      if (unlockedName) wonSummary.push(`New striker: ${unlockedName}`);
      persist();
      draw(true);

      const finalIdx = picks[picks.length - 1];
      const strip = root.querySelector<HTMLElement>('#jpStrip');
      const wrapEl = strip?.parentElement;
      const slotW = 94;
      const targetIndex = JACKPOT_PRIZES.length * 2 + finalIdx;
      const centerOffset = wrapEl ? wrapEl.clientWidth / 2 : 160;
      const targetX = -(targetIndex * slotW + slotW / 2 - centerOffset);

      const finishSpin = () => {
        jpBusy = false;
        sfx('win', 0.7);
        const resEl = root.querySelector('#jpRes');
        if (resEl) {
          resEl.textContent = `You won ${wonSummary.join(' · ')}!`;
          resEl.classList.remove('mute');
        }
        const tktEl = root.querySelector('#sheet .wpill.tkt b');
        if (tktEl) tktEl.textContent = String(save.tickets);
        const b1 = root.querySelector<HTMLButtonElement>('[data-a="jp-spin"][data-v="1"]');
        const b5 = root.querySelector<HTMLButtonElement>('[data-a="jp-spin"][data-v="5"]');
        if (b1) {
          b1.textContent = 'Spin · 1 Ticket';
          b1.disabled = save.tickets < 1;
        }
        if (b5) b5.disabled = save.tickets < 5;
      };

      if (strip && strip.animate && !reducedMotion) {
        strip.animate(
          [{ transform: 'translateX(0px)' }, { transform: `translateX(${targetX}px)` }],
          { duration: 2900, easing: 'cubic-bezier(.12,.8,.18,1)', fill: 'forwards' }
        ).onfinish = finishSpin;
      } else {
        if (strip) strip.style.transform = `translateX(${targetX}px)`;
        finishSpin();
      }
    }

    function openRoyal() {
      newDay();
      const canRefresh = save.royalClaimed.length > 0 && save.gems >= 20;
      sheet(
        `<div class="jp-head"><div><small>Refreshes in ${timeUntilMidnight()}</small><h2>Royal Drops</h2></div><span class="wpill gem">${rewardIconSVG(
          'gem',
          18
        )}<b>${fmt(save.gems)}</b></span></div>` +
          `<div class="royal-grid">${ROYAL_OFFERS.map((o, i) => {
            const done = save.royalClaimed.includes(i);
            return `<div class="royal-card ${done ? 'done' : ''}" style="--rc:${o.color}">` +
              `<span class="rc-badge">${o.badge}</span>` +
              `<div class="rc-ico">${rewardIconSVG(o.icon, 44)}</div>` +
              `<b>${o.title}</b><small>${o.sub}</small>` +
              `<button data-a="royal-claim" data-v="${i}" ${done ? 'disabled' : ''}>${
                done ? 'Collected' : 'Collect Free'
              }</button></div>`;
          }).join('')}</div>` +
          `<button data-a="royal-refresh" ${canRefresh ? '' : 'disabled'}>Refresh all now · 20 Gems</button>` +
          doneBtn
      );
    }

    let signingInGoogle = false;
    async function googleSignIn() {
      if (signingInGoogle) return;
      signingInGoogle = true;
      const btn = root.querySelector<HTMLButtonElement>('#gg');
      const prevHtml = btn?.innerHTML || '';
      if (btn) {
        btn.disabled = true;
        btn.textContent = 'Signing in with Google…';
      }
      try {
        const user = await signInWithGoogleFirebase();
        cloudUid = user.uid;
        await syncFromCloud(user.uid);
        const accObj: NonNullable<SaveData['acc']> = {
          name: clean(user.displayName) || save.name || 'Player',
          email: user.email || '',
          google: true,
          id: gcbId(user.uid),
        };
        setAccount(accObj);
        void saveCloudProgress(user.uid, save);
      } catch (e: unknown) {
        const code = (e as { code?: string })?.code || '';
        if (!/popup-closed|cancelled-popup|user-cancelled/.test(code)) {
          notice('Google sign-in', `<p>${escHtml(getFirebaseAuthErrorMessage(code))}</p>`);
        }
      } finally {
        signingInGoogle = false;
        if (btn && btn.isConnected) {
          btn.disabled = false;
          btn.innerHTML = prevHtml;
        }
      }
    }

    function setAccount(accObj: NonNullable<SaveData['acc']>) {
      save.acc = accObj;
      save.name = accObj.name;
      persist();
      $('welcome').hidden = true;
      draw();
      if (form.code) return roomForm();
      sheet(`<h2>Welcome, ${escHtml(accObj.name)}</h2>${idCard(false)}<button class="cta" data-a="close">Start playing</button>`);
    }

    function welcome(keep_?: { n: string; e: string }) {
      const w = $('welcome');
      const a = save.acc;
      const known = Boolean(save.name);
      w.hidden = false;
      const v = keep_ || {
        n: a ? a.name : known && save.name !== 'Guest' ? save.name : '',
        e: a ? a.email : '',
      };
      w.innerHTML = `<div class="logo logo-full">${logoSVG('full')}</div>
<h1 class="sr-only">GAMURA CAROM BOARD</h1>
<div class="seg">${[
        ['en', 'English'],
        ['ta', 'தமிழ்'],
        ['hi', 'हिंदी'],
      ]
        .map(([k, l]) => `<button class="${k === save.lang ? 'on' : ''}" data-l="${k}">${l}</button>`)
        .join('')}</div>
${
  a?.google
    ? ''
    : `<button class="google" id="gg">${GMARK}Continue with Google</button><small>or register with your name and Gmail</small>`
}
<input type="text" id="wn" maxlength="14" placeholder="${T('name')}" aria-label="${T(
        'name'
      )}" autocomplete="name" value="${escHtml(v.n)}">
<input type="email" id="we" maxlength="60" placeholder="Gmail address" aria-label="Gmail address" autocomplete="email" autocapitalize="off" spellcheck="false" value="${escHtml(
        v.e
      )}" ${a?.google ? 'readonly' : ''}>
<div class="err" id="regErr" aria-live="polite"></div>
<button class="cta" id="reg">${a ? 'Save changes' : 'Create my GCB ID'}</button>
<button id="go">${known ? 'Back' : T('go')}</button>
<small>Your details and progress are saved on this device.<br>By continuing, you agree to our <a href="/terms" data-a="terms" class="terms-inline-link">${T('terms')}</a>.</small>`;

      $$<HTMLButtonElement>('[data-l]', w).forEach((b) => {
        b.onclick = () => {
          const typed = {
            n: ($('wn') as HTMLInputElement).value,
            e: ($('we') as HTMLInputElement).value,
          };
          save.lang = b.dataset.l as Lang;
          persist();
          draw();
          welcome(typed);
        };
      });

      const gg = root.querySelector<HTMLButtonElement>('#gg');
      if (gg) gg.onclick = googleSignIn;

      const submit = () => {
        const name = clean(($('wn') as HTMLInputElement).value);
        const email = ($('we') as HTMLInputElement).value.trim().toLowerCase();
        const err = (t: string) => {
          $('regErr').textContent = t;
        };
        if (name.length < 2) return err('Enter your name (at least 2 letters).');
        if (!a?.google && !/^[a-z0-9](\.?[a-z0-9_+-])*@gmail\.com$/.test(email)) {
          return err('Enter a valid Gmail address, like name@gmail.com.');
        }
        setAccount(
          a
            ? { ...a, name, email: a.google ? a.email : email }
            : { name, email, google: false, id: gcbId() }
        );
      };

      $('reg').onclick = submit;
      ($('wn') as HTMLInputElement).onkeydown = ($('we') as HTMLInputElement).onkeydown = (e) => {
        if (e.key === 'Enter') submit();
      };
      $('go').onclick = () => {
        if (!known) {
          save.name = clean(($('wn') as HTMLInputElement).value) || 'Guest';
          persist();
        }
        w.hidden = true;
        draw();
        if (form.code) roomForm();
      };
    }

    function fullScreen() {
      const fail = () =>
        sheet(
          `<h2>Full screen</h2><p>Full screen is blocked here. Open the deployed site in your browser, or add it to your home screen.</p>${doneBtn}`
        );
      if (document.fullscreenElement) return document.exitFullscreen().catch(() => {});
      if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(fail);
      } else {
        fail();
      }
    }

    if (!document.documentElement.requestFullscreen) {
      document.documentElement.classList.add('nofs');
    }

    /* ---------- Live Room Match (Express SSE + REST) ---------- */
    const pid = () => {
      if (!save.pid) {
        const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        save.pid = Array.from({ length: 12 }, () => abc[Math.floor(Math.random() * abc.length)]).join('');
        persist();
      }
      return save.pid;
    };

    function roomForm() {
      sheet(
        `<h2>Room match</h2>${seg('r-tab', form.tab, [
          ['create', 'Create room'],
          ['join', 'Join room'],
        ])}` +
          (form.tab === 'create'
            ? `<label class="field">Room name<input type="text" id="rName" maxlength="20" value="${escHtml(
                clean(save.name || 'Guest', 12)
              )}'s room"></label>
<label class="field">Game<select id="rMode">${MODES.map(
                (m) => `<option value="${m[0]}" ${m[0] === ui.mode ? 'selected' : ''}>${m[1]}</option>`
              ).join('')}</select></label>
<label class="field">Teams<select id="rSize"><option value="1">1 vs 1</option><option value="2">2 vs 2</option></select></label>
<label class="field">Password (leave empty so anyone with the code can join)<input type="text" id="rPw" maxlength="20" autocomplete="off"></label>
<button class="cta" data-a="r-create">Create room</button>`
            : `<label class="field">Room code<input type="text" id="rCode" maxlength="6" value="${escHtml(
                form.code
              )}" autocapitalize="characters" autocomplete="off"></label>
<label class="field">Password, if the room has one<input type="text" id="rPw" maxlength="20" autocomplete="off"></label>
<button class="cta" data-a="r-join">Join room</button>`) +
          `<p role="alert" style="color:var(--bad)">${escHtml(form.err)}</p>${doneBtn}`
      );
    }

    function leaveRoom() {
      const n = net;
      if (!n) return;
      net = null;
      try {
        n.conn.close();
      } catch {
        // ignore close error
      }
    }

    function roomFail(msg: string) {
      leaveRoom();
      G = null;
      $('game').hidden = true;
      $('page').hidden = $('tabs').hidden = false;
      draw();
      form.err = msg;
      roomForm();
    }

    function pushLobby() {
      if (!net || !net.host) return;
      net.conn.send({ t: 'lobby_update', room: net.room });
      if (!net.room.playing) showLobby(true);
    }

    function setTeam(q: RoomPlayer, team: number) {
      if (!net) return;
      if (team >= 0 && net.room.players.filter((x) => x !== q && x.team === team).length >= net.room.size) {
        return;
      }
      q.team = team;
      q.ready = q.id === net.room.hostId;
      if (q.id === net.id) net.team = team;
      pushLobby();
    }

    function fillLog() {
      const l = root.querySelector('#log');
      if (!l || !net) return;
      l.textContent = '';
      for (const t of net.log) {
        const d = document.createElement('div');
        d.textContent = t;
        l.appendChild(d);
      }
      l.scrollTop = 1e6;
    }

    function showChat(name: string, text: string) {
      if (!net) return;
      net.log.push(name + ': ' + text);
      if (net.log.length > 30) net.log.shift();
      fillLog();
      if (!$('game').hidden) {
        toast(name + ': ' + text);
        sfx('pop', 0.4);
      }
    }

    function relayChat(id: string, text: string) {
      if (!net) return;
      const q = net.room.players.find((x) => x.id === id);
      const t = clean(text, 80);
      if (!q || !t) return;
      net.conn.send({ t: 'chat', name: q.name, text: t });
      showChat(q.name, t);
    }

    function relaySticker(id: string, i: number) {
      if (!net) return;
      const q = net.room.players.find((x) => x.id === id);
      if (!q || !STICKERS[i]) return;
      const side = q.team === 1 ? 1 : 0;
      net.conn.send({ t: 'sticker', i, side });
      fly(i, side);
    }

    function sendAim(off = false) {
      if (!net || !G || G.kind !== 'room' || !human() || G.moving) return;
      const now = Date.now();
      if (!off && now - aimSent < 70) return;
      aimSent = now;
      const m = { t: 'aim', x: G.striker.x, a: off || !aim ? null : [aim.dx, aim.dy, aim.p] };
      net.conn.send(m);
    }

    function gotAim(m: RoomMessage) {
      if (!G || G.moving || human()) return;
      G.striker.x = G.striker.px = clamp(Number(m.x) || 500, XMIN, XMAX);
      const a = Array.isArray(m.a) ? (m.a as number[]) : null;
      aim = a ? { dx: +a[0], dy: +a[1], p: +a[2] } : null;
      thumb();
    }

    function turnText() {
      if (!G || G.over) return;
      const who = human() ? 'Your turn' : shooter().name + "'s turn";
      const note = G.note && !/turn$/i.test(G.note) && G.note !== T('again') ? G.note.replace(/[.!]?$/, '.') : '';
      say(note ? note + ' ' + who + '.' : who);
    }

    function startMsg() {
      return {
        t: 'start',
        md: G!.md,
        tour: G!.tour,
        turnTime: G!.turnTime,
        roster: G!.roster,
        member: G!.member,
        turn: G!.turn,
        ds: G!.ds.map(({ x, y, t, out }) => ({ x, y, t, out })),
      };
    }

    function beginRoom(m: RoomMessage) {
      if (!net) return;
      clearTimers();
      aim = drag = fine = null;
      fx = [];
      trail = [];
      prec = false;
      acc = sec = 0;
      const dsRaw = (m.ds as { x: number; y: number; t: Disc['t']; out: boolean }[]) || [];
      G = {
        kind: 'room',
        md: m.md as GameMode,
        arena: 0,
        bot: 2,
        career: 0,
        tour: Boolean(m.tour),
        turnTime: Number(m.turnTime) || 30,
        roster: m.roster as [RosterMember[], RosterMember[]],
        member: [...((m.member as [number, number]) || [0, 0])],
        hints: 0,
        last: null,
        replay: null,
        hint: null,
        thinking: false,
        waiting: false,
        pending: null,
        turn: Number(m.turn) || 0,
        score: [0, 0],
        cap: [[], []],
        due: [0, 0],
        queen: null,
        covered: false,
        moving: false,
        over: false,
        shot: [],
        foul: false,
        time: Number(m.turnTime) || 30,
        frenzy: [0, 0],
        shots: 0,
        hist: [],
        note: '',
        striker: disc(500, BASE[Number(m.turn) || 0], 's', SR, 2.3),
        ds: dsRaw.map((d) => {
          const q = disc(d.x, d.y, d.t);
          q.out = d.out;
          return q;
        }),
      };
      $('page').hidden = $('tabs').hidden = true;
      $('game').hidden = false;
      closeSheet();
      $('title').textContent = MODES.find((x) => x[0] === G!.md)![1] + ' · Room ' + net.code;
      placeStriker(500);
      tools();
      hud();
      resize();
      turnText();
    }

    function launch(x: number, vx: number, vy: number) {
      if (!G) return;
      const s = G.striker;
      Object.assign(s, { x, y: BASE[G.turn], px: x, py: BASE[G.turn], vx, vy, out: false });
      G.moving = true;
      G.waiting = false;
      G.shot = [];
      G.foul = false;
      G.shots++;
      trail = [];
      aim = drag = fine = null;
      G.hint = null;
      sfx('shot', Math.hypot(vx, vy) / 48);
      if (human()) haptics(12);
      say('');
      thumb();
      hud();
    }

    function roomShot(x: number, vx: number, vy: number) {
      if (!net) return;
      net.conn.send({ t: 'shot', x, vx, vy });
      launch(x, vx, vy);
    }

    function buildStatePayload(): RoomStatePayload {
      const { score, cap, due, queen, covered, turn, member, roster, time, note, over, winner } = G!;
      return JSON.parse(
        JSON.stringify({
          score,
          cap,
          due,
          queen,
          covered,
          turn,
          member,
          roster,
          time,
          note: note || '',
          over,
          winner,
          sx: G!.striker.x,
          ds: G!.ds.map(({ x, y, out, pocket, slot }) => ({ x, y, out, pocket, slot })),
        })
      );
    }

    function sendState() {
      if (!net || !net.host || !G) return;
      net.conn.send({ t: 'state', s: buildStatePayload() });
      if (!G.over && !G.moving) turnText();
    }

    function settle() {
      if (!G) return;
      G.moving = false;
      if (G.pending) applyState(G.pending);
      else hud();
    }

    function applyState(s: RoomStatePayload) {
      if (!G) return;
      G.pending = null;
      const changed = s.turn !== G.turn || s.note !== G.note;
      s.ds.forEach((d, i) => {
        if (G!.ds[i]) Object.assign(G!.ds[i], d, { px: d.x, py: d.y, vx: 0, vy: 0 });
      });
      const { ds: _ds, sx, over, winner, ...rest } = s;
      Object.assign(G, rest);
      G.moving = false;
      G.waiting = false;
      aim = null;
      Object.assign(G.striker, { x: sx, y: BASE[G.turn], px: sx, py: BASE[G.turn], vx: 0, vy: 0, out: false });
      if (changed) {
        $<HTMLInputElement>('ang').value = String(G.turn ? 90 : -90);
        sec = 0;
      }
      thumb();
      if (over && !G.over) {
        G.over = true;
        hud();
        return roomResult(winner ?? -1);
      }
      hud();
      turnText();
    }

    function roomResult(w: number) {
      if (!net) return;
      const s = save.st;
      if (net.team >= 0) {
        s.played++;
        if (w === net.team) {
          s.won++;
          s.run++;
          s.best = Math.max(s.best, s.run);
          save.xp += 50;
        } else {
          s.run = 0;
          save.xp += 15;
        }
        persist();
      }
      sfx('win');
      say(w < 0 ? 'Draw.' : 'Team ' + (w ? 'B' : 'A') + ' wins.');
      sheet(
        `<h2>${
          w < 0 ? 'Draw' : net.team === w ? 'Your team wins!' : 'Team ' + (w ? 'B' : 'A') + ' wins'
        }</h2>${
          net.host
            ? '<button class="cta" data-a="r-lobby">Back to lobby</button>'
            : '<p>The host can start the next match.</p>'
        }<button data-a="r-leave">Leave room</button>`
      );
    }

    function showLobby(keepScroll = false) {
      const n = net;
      if (!n || !n.room) return;
      const r = n.room;
      const me = r.players.find((q) => q.id === n.id);
      const typed = root.querySelector<HTMLInputElement>('#say')?.value || '';
      const had = document.activeElement?.id === 'say';
      const y = $('page').scrollTop;
      G = null;
      $('game').hidden = true;
      $('page').hidden = false;
      $('tabs').hidden = true;
      closeSheet();

      const row = (q: RoomPlayer) =>
        `<div><span class="av" style="background:${
          q.team === 1 ? '#8a1a3a' : q.team === 0 ? '#1f6fe0' : '#77777f'
        }">${escHtml((clean(q.name)[0] || 'G').toUpperCase())}</span><span class="grow">${escHtml(
          clean(q.name, 20)
        )}${q.id === n.id ? ' (you)' : ''}<br><small>${
          q.id === r.hostId ? 'Host' : q.bot ? 'Computer' : q.ready ? 'Ready' : 'Not ready'
        }${/^GCB-[A-Z2-9]{6}$/.test(q.gid) ? ' · ' + q.gid : ''}</small></span>${
          n.host && q.id !== r.hostId
            ? `<button data-a="r-swap" data-v="${q.id}" aria-label="Change team">Move</button><button data-a="r-kick" data-v="${q.id}" aria-label="Remove">✕</button>`
            : ''
        }</div>`;

      const team = (t: number) => {
        const l = r.players.filter((q) => q.team === t);
        return `<h2>Team ${t ? 'B · black' : 'A · white'}</h2><div class="list">${l
          .map(row)
          .join('')}${Array.from(
          { length: Math.max(0, r.size - l.length) },
          () =>
            `<div><span class="grow mute">Empty seat</span>${
              n.host
                ? `<button data-a="r-bot" data-v="${t}">Add bot</button>`
                : me && me.team !== t
                  ? `<button data-a="r-team" data-v="${t}">Sit here</button>`
                  : ''
            }</div>`
        ).join('')}</div>`;
      };

      const watching = r.players.filter((q) => q.team < 0);
      const full = [0, 1].every((t) => r.players.filter((q) => q.team === t).length === r.size);
      const allReady = r.players.every((q) => q.team < 0 || q.ready || q.bot);

      $('page').innerHTML = `<div class="row sp"><h1 class="grow" style="font-size:26px">${escHtml(
        clean(r.name, 24)
      )}</h1><button data-a="r-leave">Leave</button></div>
<div class="card"><small>Room code ${
        r.locked ? '· password on' : '· open'
      } · ${n.conn.transport === 'server' ? 'Live server' : 'Peer-to-peer'}</small><div class="code">${
        n.code
      }</div><div class="two" style="margin-top:8px"><button data-a="r-copy">Copy code</button><button class="cta" style="min-height:48px;font-size:15px;border-radius:12px" data-a="r-share">Invite friends</button></div></div>
${
  n.host
    ? `<div class="list"><div><span class="grow">Game</span><select data-r="mode" aria-label="Game" style="width:auto">${MODES.map(
        (m) => `<option value="${m[0]}" ${m[0] === r.mode ? 'selected' : ''}>${m[1]}</option>`
      ).join('')}</select></div>
<div><span class="grow">Teams</span><select data-r="size" aria-label="Teams" style="width:auto">${[1, 2]
        .map((v) => `<option value="${v}" ${v === r.size ? 'selected' : ''}>${v} vs ${v}</option>`)
        .join('')}</select></div>
<div><span class="grow">Turn time</span><select data-r="time" aria-label="Turn time" style="width:auto">${[
        20, 30, 45, 60,
      ]
        .map((v) => `<option value="${v}" ${v === r.time ? 'selected' : ''}>${v} seconds</option>`)
        .join('')}</select></div>
<div><span class="grow">Tournament rules</span><button class="sw" role="switch" aria-checked="${
        r.tour
      }" aria-label="Tournament rules" data-a="r-tour"><i></i></button></div></div>`
    : `<p class="mute">${MODES.find((m) => m[0] === r.mode)![1]} · ${r.size} vs ${r.size} · ${r.time} s${
        r.tour ? ' · tournament rules' : ''
      }</p>`
}
${team(0)}${team(1)}${watching.length ? `<h2>Watching</h2><div class="list">${watching.map(row).join('')}</div>` : ''}
${
  n.host
    ? `<button class="cta" data-a="r-start" ${full && allReady ? '' : 'disabled'}>${
        !full ? 'Fill every seat to start' : !allReady ? 'Waiting for players to be ready' : 'Start match'
      }</button>`
    : me && me.team >= 0
      ? `<button class="cta" data-a="r-ready">${
          me.ready ? 'Ready ✓ (tap to undo)' : 'I am ready'
        }</button><button data-a="r-team" data-v="-1">Watch instead</button>`
      : '<p class="mute">You are watching. Take an empty seat to play.</p>'
}
<h2>Room chat</h2><div class="card field"><div class="log" id="log"></div><div class="row"><input type="text" id="say" maxlength="80" placeholder="Message" aria-label="Message"><button data-a="r-say">Send</button></div></div>`;

      fillLog();
      const sayInput = root.querySelector<HTMLInputElement>('#say');
      if (sayInput) {
        sayInput.value = typed;
        if (had) sayInput.focus();
      }
      $('page').scrollTop = keepScroll ? y : 0;
    }

    function handleRoomEvent(ev: RoomMessage) {
      if (!net) return;
      const n = net;
      if (ev.t === 'closed') return roomFail('The host closed the room.');
      if (ev.t === 'kicked') return roomFail('The host removed you from the room.');
      if (ev.t === 'lobby' && ev.room) {
        n.room = ev.room as RoomInfo;
        n.host = n.id === n.room.hostId;
        const me = n.room.players.find((x) => x.id === n.id);
        n.team = me ? me.team : -1;
        if (!n.room.playing) showLobby(true);
        return;
      }

      if (n.host) {
        if (ev.t === 'peer_rejoin' && n.room.playing && G) {
          const id = String(ev.from || '');
          const p = n.room.players.find((x) => x.id === id);
          if (p) {
            p.bot = false;
            p.gone = false;
            p.name = p.name.replace(/ \(bot\)$/, '');
          }
          if (G.roster) {
            const seat = [...G.roster[0], ...G.roster[1]].find((q) => q.id === id);
            if (seat) {
              seat.bot = false;
              seat.name = seat.name.replace(/ \(bot\)$/, '');
            }
          }
          n.conn.send({ t: 'direct', targetId: id, payload: startMsg() });
          sendState();
          hud();
          pushLobby();
          return;
        }
        if (ev.t === 'peer_left') {
          const id = String(ev.from || '');
          const q = n.room.players.find((x) => x.id === id);
          if (!q) return;
          if (n.room.playing && q.team >= 0 && G && G.roster) {
            q.bot = true;
            q.gone = true;
            q.name = q.name.replace(/ \(bot\)$/, '') + ' (bot)';
            const seat = [...G.roster[0], ...G.roster[1]].find((x) => x.id === id);
            if (seat) {
              seat.bot = true;
              seat.name = q.name;
            }
            toast(q.name + ' took over.');
            hud();
            sendState();
            if (isBot() && !G.moving) later(botMove, 800);
          } else {
            n.room.players = n.room.players.filter((x) => x.id !== id);
          }
          pushLobby();
          return;
        }
        if (ev.t === 'from_peer' && ev.payload && typeof ev.payload === 'object') {
          const id = String(ev.from || '');
          const m = ev.payload as RoomMessage;
          const q = n.room.players.find((x) => x.id === id);
          if (!q) return;
          if (m.t === 'team' && !n.room.playing && [-1, 0, 1].includes(Number(m.team))) {
            setTeam(q, Number(m.team));
          } else if (m.t === 'ready' && !n.room.playing) {
            q.ready = !q.ready;
            pushLobby();
          } else if (m.t === 'chat') {
            relayChat(id, String(m.text || ''));
          } else if (m.t === 'sticker') {
            relaySticker(id, Number(m.i) | 0);
          } else if (G && G.kind === 'room' && !G.over && !G.moving && shooter().id === id) {
            const x = Number(m.x);
            const okx = Number.isFinite(x) && x >= XMIN && x <= XMAX;
            if (m.t === 'shot' && okx && Number.isFinite(Number(m.vx)) && Number.isFinite(Number(m.vy))) {
              const vx = Number(m.vx);
              const vy = Number(m.vy);
              const v = Math.hypot(vx, vy);
              if (v > 0 && v <= 48.5 && free(x, BASE[G.turn]) && safeForward(vy / v)) {
                roomShot(x, vx, vy);
              } else {
                n.conn.send({ t: 'direct', targetId: id, payload: { t: 'nope' } });
              }
            } else if (m.t === 'aim' && okx) {
              gotAim(m);
              n.conn.send({ ...m, t: 'aim' });
            }
          }
          return;
        }
      }

      if (ev.t === 'start') return beginRoom(ev);
      if (ev.t === 'chat') return showChat(clean(ev.name), clean(ev.text, 80));
      if (ev.t === 'sticker') {
        return fly(Math.min(STICKERS.length - 1, Math.max(0, Number(ev.i) | 0)), ev.side ? 1 : 0);
      }
      if (!G || G.kind !== 'room') return;
      if (ev.t === 'shot') {
        if (G.pending) applyState(G.pending);
        return launch(Number(ev.x), Number(ev.vx), Number(ev.vy));
      }
      if (ev.t === 'aim') return gotAim(ev);
      if (ev.t === 'nope') {
        G.waiting = false;
        say('That shot was not allowed.');
        return hud();
      }
      if (ev.t === 'state' && ev.s) {
        const s = ev.s as RoomStatePayload;
        if (G.moving) {
          G.pending = s;
          later(() => {
            if (G && G.pending === s) {
              G.moving = false;
              applyState(s);
            }
          }, 6000);
        } else {
          applyState(s);
        }
      }
    }

    async function hostRoom(o: { name: string; mode: GameMode; size: number; pw: string }) {
      sheet('<h2>Creating room…</h2><button data-a="r-leave">Cancel</button>');
      try {
        const res = await createHybridRoom(
          {
            roomName: o.name,
            mode: o.mode,
            size: o.size,
            pw: o.pw,
            name: clean(save.name || 'Guest'),
            gid: save.acc?.id || '',
            pid: pid(),
          },
          handleRoomEvent,
          () => {
            if (net) roomFail('Lost connection to the room server.');
          }
        );
        if (destroyed) {
          res.conn.close();
          return;
        }
        net = {
          conn: res.conn,
          host: true,
          code: res.code,
          id: res.playerId,
          team: 0,
          log: [],
          room: res.room,
        };
        showLobby();
      } catch (err) {
        roomFail(err instanceof Error ? err.message : 'Could not create the room.');
      }
    }

    async function joinRoom(code: string, pw: string) {
      sheet(`<h2>Joining ${escHtml(code)}…</h2><button data-a="r-leave">Cancel</button>`);
      try {
        const res = await joinHybridRoom(
          {
            code,
            pw,
            name: clean(save.name || 'Guest'),
            gid: save.acc?.id || '',
            pid: pid(),
          },
          handleRoomEvent,
          () => {
            if (net) roomFail('Lost connection to the host.');
          }
        );
        if (destroyed) {
          res.conn.close();
          return;
        }
        const me = res.room.players.find((p) => p.id === res.playerId);
        net = {
          conn: res.conn,
          host: false,
          code: res.code,
          id: res.playerId,
          team: me ? me.team : -1,
          log: [],
          room: res.room,
        };
        if (!res.room.playing) showLobby();
      } catch (err) {
        roomFail(err instanceof Error ? err.message : 'Could not join that room.');
      }
    }

    function startRoom() {
      if (!net || !net.host) return;
      const r = net.room;
      const side = (t: number): RosterMember[] =>
        r.players.filter((q) => q.team === t).map((q) => ({ id: q.id, name: q.name, bot: q.bot }));
      const roster: [RosterMember[], RosterMember[]] = [side(0), side(1)];
      if (roster.some((t) => t.length !== r.size)) return;
      r.playing = true;
      pushLobby();
      const msg: RoomMessage = {
        t: 'start',
        md: r.mode,
        tour: r.tour,
        turnTime: r.time,
        roster,
        member: [0, 0],
        turn: 0,
        ds: rack(r.mode).map(({ x, y, t, out }) => ({ x, y, t, out })),
      };
      net.conn.send(msg);
      beginRoom(JSON.parse(JSON.stringify(msg)));
      if (isBot()) later(botMove, 900);
    }

    function roomAction(a: string, v?: string) {
      const n = net;
      if (a === 'r-open') {
        form.err = '';
        return roomForm();
      }
      if (a === 'r-tab') {
        form.tab = v === 'join' ? 'join' : 'create';
        form.err = '';
        return roomForm();
      }
      if (a === 'r-create') {
        return void hostRoom({
          name: clean($<HTMLInputElement>('rName').value, 20) || 'GCB room',
          mode: $<HTMLSelectElement>('rMode').value as GameMode,
          size: Number($<HTMLSelectElement>('rSize').value),
          pw: $<HTMLInputElement>('rPw').value.trim(),
        });
      }
      if (a === 'r-join') {
        const code = $<HTMLInputElement>('rCode').value.toUpperCase().replace(/[^A-Z0-9]/g, '');
        form.code = code;
        if (code.length !== 6) {
          form.err = 'Enter the 6-character room code.';
          return roomForm();
        }
        return void joinRoom(code, $<HTMLInputElement>('rPw').value.trim());
      }
      if (a === 'r-leave') return home();
      if (!n) return closeSheet();
      if (a === 'r-say') {
        const box = root.querySelector<HTMLInputElement>('#gsay') || root.querySelector<HTMLInputElement>('#say');
        const t = clean(v || box?.value, 80);
        if (!t) return;
        if (n.host) relayChat(n.id, t);
        else n.conn.send({ t: 'chat', text: t });
        const sayBox = root.querySelector<HTMLInputElement>('#say');
        if (sayBox) sayBox.value = '';
        if (root.querySelector('#gsay')) closeSheet();
        return;
      }
      if (a === 'r-copy') {
        navigator.clipboard
          ?.writeText(n.code)
          .then(() => toast('Room code copied: ' + n.code), () => toast('Code: ' + n.code));
        return;
      }
      if (a === 'r-share') {
        const url = window.location.origin + '/#room-' + n.code;
        const text = 'Join my GCB room. Code: ' + n.code;
        const copy = () =>
          navigator.clipboard
            .writeText(text + ' ' + url)
            .then(() => toast('Invite copied'), () => toast('Share this code: ' + n.code));
        if (navigator.share) {
          navigator
            .share({ title: 'GAMURA CAROM BOARD', text, url })
            .catch((e: { name?: string }) => {
              if (e?.name !== 'AbortError') copy();
            });
        } else {
          copy();
        }
        return;
      }
      if (a === 'r-team') {
        const self = n.room.players.find((x) => x.id === n.id);
        return n.host && self ? setTeam(self, Number(v)) : void n.conn.send({ t: 'team', team: Number(v) });
      }
      if (a === 'r-ready') return void n.conn.send({ t: 'ready' });
      if (!n.host) return;
      const r = n.room;
      const q = r.players.find((x) => x.id === v);
      if (a === 'r-tour') r.tour = !r.tour;
      if (a === 'r-bot') {
        r.players.push({
          id: 'b' + Date.now().toString(36) + Math.floor(Math.random() * 99),
          name: 'GCB Bot ' + (r.players.filter((x) => x.bot).length + 1),
          gid: '',
          team: Number(v),
          ready: true,
          bot: true,
        });
      }
      if (a === 'r-swap' && q) {
        const to = q.team === 0 ? 1 : 0;
        if (r.players.filter((x) => x.team === to).length < r.size) {
          q.team = to;
          q.ready = q.bot;
        } else {
          toast('That team is full.');
        }
      }
      if (a === 'r-kick' && q) {
        n.conn.send({ t: 'kick', targetId: q.id });
        r.players = r.players.filter((x) => x !== q);
        showLobby(true);
        return;
      }
      if (a === 'r-start') return startRoom();
      if (a === 'r-lobby') {
        clearTimers();
        r.playing = false;
        r.players = r.players.filter((x) => !x.gone);
        for (const x of r.players) x.ready = x.bot || x.id === r.hostId;
      }
      pushLobby();
    }

    const RULES = `<h2>Rules</h2><p><b>Strike:</b> move the striker with the slider, pull back on the board and release. Pull back to the striker to cancel.</p><p><b>Precision:</b> touch the board to point the aim, fine-tune angle and power, then press Strike.</p><p><b>Disc Pool:</b> player 1 takes white, player 2 black. Clear your nine first.</p><p><b>Carrom:</b> after the red queen, pocket your own coin in the same or next shot to cover it. The queen must be covered before anyone can win.</p><p><b>Freestyle:</b> pocket any coin. Black 10, white 20, queen 50. First to 160 wins.</p><p><b>Tournament rules:</b> the striker must cover a base circle fully or not touch it, and must be struck forward. The bot follows the same rules.</p><p><b>Turn:</b> 30 seconds. A second finger while aiming gives fine control.</p><p><b>Fouls:</b> pocketing the striker returns one of your coins.</p><p><b>Frenzy:</b> pocketing fills a hidden meter. When the orange ring shows, the next shot is stronger.</p>`;

    /* ---------- Global event listeners ---------- */
    const onClick = (e: MouseEvent) => {
      const target = e.target as Element;
      const t = target.closest<HTMLElement>('[data-tab]');
      if (t) {
        ui.tab = t.dataset.tab as TabId;
        ui.confirm = false;
        sfx('tick', 0.2);
        return draw();
      }
      const b = target.closest<HTMLElement>('[data-a]');
      if (!b || (b as HTMLButtonElement).disabled) return;
      const a = b.dataset.a || '';
      const v = b.dataset.v;

      if (a === 'terms') {
        e.preventDefault();
        closeSheet();
        onOpenTermsRef.current();
        return;
      }
      if (a === 'close') return closeSheet();
      if (a === 'home') return home();
      if (a === 'forfeit') {
        save.match = null;
        save.st.played++;
        save.st.run = 0;
        persist();
        return home();
      }
      if (a === 'career') return career();
      if (a === 'level' || a === 'level-go') {
        const lv = Number(v);
        if (lv > nextLevel()) return;
        if (a === 'level' && save.match && !save.match.career && !LEVELS[lv - 1].ch) {
          return sheet(
            `<h2>Start level ${lv}?</h2><p>Your saved quick match and its entry fee will be lost.</p><button class="cta" data-a="resume">${T(
              'resume'
            )}</button><button data-a="level-go" data-v="${lv}">Start level</button>${doneBtn}`
          );
        }
        return start('ai', false, lv);
      }
      if (a === 'again' && G) {
        ui.mode = G.md;
        ui.arena = G.arena;
        return start(G.kind);
      }
      if (a === 'rules') {
        return sheet(
          RULES +
            (window.matchMedia('(pointer:fine)').matches
              ? '<h2>Keyboard</h2><p>← → move striker. A D aim, with Shift for bigger steps. W S power. Space strikes. H hint, R replay, U undo, F full screen.</p>'
              : '') +
            doneBtn
        );
      }
      if (a === 'privacy') {
        return sheet(
          `<h2>Privacy</h2><p>GCB has no ads. Your name, Gmail, GCB ID, coins and progress stay in this browser. If you continue with Google, Firebase Authentication, Analytics and Firestore handle sign-in and optional cloud progress sync. Room players see your name and GCB ID, never your Gmail. Live room match chat and moves are relayed via the room server or PeerJS only during the active session. Only join people you trust.</p><a href="/terms" data-a="terms" class="terms-inline-link" style="text-align:center;padding:8px 0;display:block">Read full Terms &amp; Conditions</a>${doneBtn}`
        );
      }
      if (a.startsWith('r-')) return roomAction(a, v);
      if (a === 'send' && G && G.kind === 'room' && net) {
        closeSheet();
        return net.host ? relaySticker(net.id, Number(v)) : void net.conn.send({ t: 'sticker', i: Number(v) });
      }
      if (a === 'send') {
        closeSheet();
        fly(Number(v), G && G.kind === 'two' ? G.turn : 0);
        if (G && G.kind === 'ai') later(() => fly(Math.floor(rnd(0, STICKERS.length)), 1), 1400);
        return;
      }
      if (a === 'full') return fullScreen();
      if (a === 'acc-open') return welcome();
      if (a === 'acc-view') {
        ui.tab = 'profile';
        return draw();
      }
      if (a === 'acc-copy' && save.acc) {
        const doneCopy = () => {
          b.textContent = 'Copied';
        };
        navigator.clipboard
          .writeText(save.acc.id)
          .then(doneCopy)
          .catch(() => {
            const el = b.closest('.idcard')?.querySelector('b');
            if (el) window.getSelection()?.selectAllChildren(el);
            b.textContent = 'Selected';
          });
        return;
      }
      if (a === 'acc-out') {
        return sheet(
          `<h2>Sign out?</h2><p>Your coins and progress stay on this device.</p><button class="cta" data-a="acc-leave">Sign out</button>${doneBtn}`
        );
      }
      if (a === 'acc-leave') {
        if (save.acc?.google) void signOutFirebase();
        cloudUid = null;
        save.acc = null;
        save.name = '';
        persist();
        closeSheet();
        draw();
        return welcome();
      }
      if (a === 'mute') {
        $('gSound').click();
        return menu();
      }
      if (a === 'restart' && G) {
        closeSheet();
        ui.mode = G.md;
        return G.career ? start('ai', false, G.career) : start(G.kind);
      }
      if (a === 'refill') {
        save.coins += 500;
        persist();
        closeSheet();
        return draw(true);
      }
      if (a === 'resume') return start('ai', true);
      if (a === 'start') {
        if (ui.opp === 'ai' && save.match) {
          return sheet(
            `<h2>Start a new match?</h2><p>Your saved match will be lost, with its entry fee.</p><button class="cta" data-a="resume">${T(
              'resume'
            )}</button><button data-a="fresh">Start new</button>`
          );
        }
        return start(ui.opp);
      }
      if (a === 'fresh') {
        save.match = null;
        return start('ai');
      }
      if (a === 'practice' || a === 'tutorial' || a === 'gold') return start(a);
      if (a === 'mode') ui.mode = v as GameMode;
      else if (a === 'opp') ui.opp = v as 'ai' | 'two';
      else if (a === 'arena') ui.arena = Number(v);
      else if (a === 'arena-step') {
        ui.arena = clamp(ui.arena + Number(v), 0, ARENAS.length - 1);
        draw(true);
        const card = root.querySelector<HTMLElement>(`#arenas .arena-card[data-v="${ui.arena}"]`);
        card?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', inline: 'center', block: 'nearest' });
        return;
      } else if (a === 'goal-claim') {
        if (save.goal >= 100 && !save.goalClaimed) {
          save.goalClaimed = true;
          save.tickets += 5;
          save.gems += 10;
          persist();
          sfx('win', 0.65);
          draw(true);
          return sheet(
            `<div class="rw-hero">${rewardIconSVG('ticket', 60)}</div><h2 style="text-align:center">Daily Goal Complete!</h2><p style="text-align:center">+5 Jackpot Tickets · +10 Gems</p><button class="cta" data-a="close">Awesome</button>`
          );
        }
        return;
      } else if (a === 'jp-open') return openJackpot();
      else if (a === 'jp-spin') return runJackpot(Number(v) || 1);
      else if (a === 'royal-open') return openRoyal();
      else if (a === 'royal-claim') {
        const idx = Number(v);
        const o = ROYAL_OFFERS[idx];
        if (o && !save.royalClaimed.includes(idx)) {
          save.royalClaimed.push(idx);
          if (o.coins) save.coins += o.coins;
          if (o.gems) save.gems += o.gems;
          if (o.tickets) save.tickets += o.tickets;
          if (o.chests) save.chests = Math.min(9, save.chests + o.chests);
          if (o.xp) {
            save.xp += o.xp;
            save.cp += 20;
          }
          persist();
          sfx('win', 0.55);
          draw(true);
          openRoyal();
        }
        return;
      } else if (a === 'royal-refresh') {
        if (save.gems >= 20) {
          save.gems -= 20;
          save.royalClaimed = [];
          persist();
          sfx('tick', 0.4);
          draw(true);
          openRoyal();
        }
        return;
      } else if (a === 'gear') ui.gear = v as GearTab;
      else if (a === 'color') save.color = Number(v);
      else if (a === 'bot') save.bot = Number(v);
      else if (a === 'graphics') {
        save.set.graphics = v as GraphicsMode;
        boardKey = '';
        resize();
      } else if (a === 'sens') save.set.sens = v as SensMode;
      else if (a === 'sw') {
        const key = v as keyof SaveData['set'];
        (save.set[key] as boolean) = !save.set[key];
      } else if (a === 'look') {
        save.set.look = v as LookMode;
        look();
      } else if (a === 'lang') save.lang = v as Lang;
      else if (a === 'daily') {
        if (save.daily === today()) return;
        const y = new Date(Date.now() - 864e5).toDateString();
        if (save.daily !== y) save.streak = 0;
        const dayIdx = save.streak % 7;
        const item = DAILY_CALENDAR[dayIdx];
        save.daily = today();
        save.streak++;
        if (item.coins) save.coins += item.coins;
        if (item.gems) save.gems += item.gems;
        if (item.tickets) save.tickets += item.tickets;
        if (item.chests) save.chests = Math.min(9, save.chests + item.chests);
        if (item.xp) save.xp += item.xp;
        persist();
        sfx('win', 0.7);
        draw(true);
        return sheet(
          `<div class="rw-hero">${rewardIconSVG(item.icon, 64)}</div><h2 style="text-align:center">Day ${item.day} Reward!</h2><p style="text-align:center"><b>${item.title}</b><br>${item.sub}</p><button class="cta" data-a="close">Collect</button>`
        );
      } else if (a === 'spin') return spin();
      else if (a === 'chest') {
        save.chests--;
        const locked = STRIKERS.map((_, i) => i).filter((i) => !save.own.includes(i));
        let title = 'Chest opened';
        if (locked.length && Math.random() < 0.2) {
          save.own.push(locked[0]);
          title = 'New striker: ' + STRIKERS[locked[0]][0];
        }
        return reward(Math.floor(rnd(150, 600)), title);
      } else if (a.startsWith('claim')) {
        const i = Number(a[5]);
        save.claimed.push(i);
        save.goal = Math.min(100, save.goal + 15);
        return reward(MISSIONS[i][2], 'Mission complete');
      } else if (a === 'rand-gear') {
        const pick = (arr: number[], cur: number) => {
          const pool = arr.length > 1 ? arr.filter((x) => x !== cur) : arr;
          return pool[Math.floor(Math.random() * pool.length)] ?? cur;
        };
        save.striker = pick(save.own, save.striker);
        save.puck = pick(save.ownP, save.puck);
        save.board = pick(save.ownB, save.board);
        boardKey = '';
        toast('New loadout equipped');
      } else if (a === 'item') {
        const i = Number(v);
        const [list, own, key] =
          ui.gear === 's'
            ? [STRIKERS, save.own, 'striker' as const]
            : ui.gear === 'p'
              ? [PUCKS, save.ownP, 'puck' as const]
              : [BOARDS, save.ownB, 'board' as const];
        if (!own.includes(i)) {
          save.coins -= list[i][1];
          own.push(i);
        }
        save[key] = i;
      } else if (a.startsWith('up-')) {
        const u = a.slice(3) as keyof SaveData['up'];
        save.coins -= 500 * (save.up[u] + 1) ** 2;
        save.up[u]++;
      } else if (a === 'wipe') {
        if (!ui.confirm) {
          ui.confirm = true;
          return draw(true);
        }
        ui.confirm = false;
        save = JSON.parse(JSON.stringify(DEF));
        persist();
        look();
        draw();
        return welcome();
      } else {
        return;
      }
      persist();
      sfx('tick', 0.2);
      draw(true);
    };

    const onInput = (e: Event) => {
      const target = e.target as HTMLInputElement;
      if (target.id === 'vol') {
        save.set.volume = Number(target.value);
        persist();
      }
      if (target.id === 'nm') {
        save.name = clean(target.value);
        if (save.acc && save.name) save.acc.name = save.name;
        persist();
      }
    };

    const onChange = (e: Event) => {
      const target = e.target as HTMLSelectElement;
      const k = target.dataset?.r;
      if (!k || !net || !net.host) return;
      const r = net.room;
      if (k === 'mode') r.mode = target.value as GameMode;
      if (k === 'time') r.time = Number(target.value);
      if (k === 'size') {
        r.size = Number(target.value);
        for (const t of [0, 1]) {
          r.players
            .filter((q) => q.team === t)
            .slice(r.size)
            .forEach((q) => {
              if (q.bot) r.players = r.players.filter((x) => x !== q);
              else q.team = -1;
            });
        }
      }
      pushLobby();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeSheet();
        return;
      }
      const target = e.target as HTMLElement;
      if (e.key === 'Enter' && (target.id === 'say' || target.id === 'gsay') && net) {
        roomAction('r-say');
        return;
      }
      if (
        !G ||
        $('game').hidden ||
        !$('veil').hidden ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        target.id === 'sl' ||
        (/^(INPUT|SELECT|TEXTAREA)$/.test(target.tagName) && (target as HTMLInputElement).type !== 'range')
      ) {
        return;
      }
      const k = e.key.toLowerCase();
      const press = (id: string) => {
        const b = root.querySelector<HTMLButtonElement>('#' + id);
        if (b && !b.disabled) b.click();
      };
      const precise = () => {
        if (!prec) press('tPrec');
        return prec;
      };
      if (k === 'arrowleft' || k === 'arrowright') {
        if (ready()) setX(G.striker.x + (k === 'arrowleft' ? -8 : 8) * (flip() ? -1 : 1));
      } else if (k === 'a' || k === 'd') {
        if (precise()) turnAim((k === 'a' ? -1 : 1) * (e.shiftKey ? 5 : 0.5));
      } else if (k === 'w' || k === 's' || k === 'arrowup' || k === 'arrowdown') {
        if (precise()) {
          const pEl = $<HTMLInputElement>('pow');
          pEl.value = String(Number(pEl.value) + (k === 'w' || k === 'arrowup' ? 2 : -2));
        }
      } else if (k === ' ') {
        if (prec) press('strike');
        else precise();
      } else if (k === 'p') press('tPrec');
      else if (k === 'h') press('tHint');
      else if (k === 'r') press('tReplay');
      else if (k === 'u') press('tUndo');
      else if (k === 'f') fullScreen();
      else return;
      e.preventDefault();
    };

    const onHashChange = () => {
      const m = window.location.hash.match(/^#room-([A-Z0-9]{6})$/);
      if (m && !net) {
        form = { tab: 'join', code: m[1], err: '' };
        if (save.name) roomForm();
      }
    };

    const onPageHide = () => {
      if (net) leaveRoom();
    };

    const onResize = () => resize();
    const ro = new ResizeObserver(() => resize());
    ro.observe(wrap);

    root.addEventListener('click', onClick);
    root.addEventListener('input', onInput);
    root.addEventListener('change', onChange);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);
    window.addEventListener('hashchange', onHashChange);
    window.addEventListener('pagehide', onPageHide);

    const hiddenInterval = window.setInterval(() => {
      if (document.hidden && net && net.host && G) tick(performance.now());
    }, 250);

    // Initial render
    look();
    draw();
    const unsubAuth = subscribeToAuth((user) => {
      if (destroyed) return;
      if (user) {
        cloudUid = user.uid;
        void syncFromCloud(user.uid);
      } else {
        cloudUid = null;
      }
    });

    if (!save.name) {
      welcome();
    } else {
      $('welcome').hidden = true;
    }

    if (!hasShownSplash) {
      hasShownSplash = true;
      $('splash').hidden = false;
      $('splash').style.opacity = '1';
      later(() => {
        $('splash').style.opacity = '0';
        later(() => {
          $('splash').hidden = true;
        }, 400);
      }, 900);
    } else {
      $('splash').hidden = true;
    }

    later(onHashChange, 1000);
    rafId = requestAnimationFrame(loop);

    return () => {
      destroyed = true;
      cancelAnimationFrame(rafId);
      clearTimers();
      window.clearInterval(nudgeInterval);
      window.clearInterval(hiddenInterval);
      window.clearTimeout(cloudSyncTimer);
      unsubAuth();
      ro.disconnect();
      root.removeEventListener('click', onClick);
      root.removeEventListener('input', onInput);
      root.removeEventListener('change', onChange);
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('hashchange', onHashChange);
      window.removeEventListener('pagehide', onPageHide);
      if (net) leaveRoom();
    };
  }, []);

  return (
    <div ref={rootRef} className="gcb-shell-lock">
      <div id="app">
        <main className="page" id="page" />
        <nav id="tabs" aria-label="Primary navigation" />
        <section id="game" hidden>
          <div id="side">
            <div id="bar">
              <button className="ib" id="gBack" aria-label="Menu" />
              <b id="title" />
              <div className="row">
                <button className="ib" id="gFull" data-a="full" aria-label="Full screen" />
                <button className="ib" id="gSound" aria-label="Sound" />
              </div>
            </div>
            <div id="players">
              <div className="pl">
                <div className="ring" id="ring0">
                  <span className="av" id="av0" />
                </div>
                <div className="grow">
                  <b id="n0" />
                  <small id="s0" />
                </div>
              </div>
              <div id="pot" />
              <div className="pl r">
                <div className="ring" id="ring1">
                  <span className="av" id="av1" />
                </div>
                <div className="grow">
                  <b id="n1" />
                  <small id="s1" />
                </div>
              </div>
            </div>
            <div id="msg" aria-live="polite" />
            <div id="prec" hidden>
              <span id="angL">Angle</span>
              <input type="range" id="ang" min="-180" max="180" step="0.5" aria-label="Aim angle" />
              <div className="row">
                <button className="ib" id="angM" aria-label="Rotate left">
                  −
                </button>
                <button className="ib" id="angP" aria-label="Rotate right">
                  +
                </button>
              </div>
              <span id="powL">Power</span>
              <input type="range" id="pow" min="10" max="100" defaultValue="60" aria-label="Power" />
              <button className="cta" id="strike">
                Strike
              </button>
            </div>
            <div id="tools" />
          </div>
            <div id="boardcol">
              <div id="luckyHud" hidden />
              <div id="wrap">
                <canvas id="cv" aria-label="Carrom board" />
              </div>
            <div id="ctl">
              <div id="track" />
              <div
                id="sl"
                role="slider"
                tabIndex={0}
                aria-label="Striker position"
                aria-valuemin={235}
                aria-valuemax={765}
              />
              <canvas id="thumb" />
              <button className="ib nudge" id="left" style={{ left: 0 }} aria-label="Move striker left" />
              <button className="ib nudge" id="right" style={{ right: 0 }} aria-label="Move striker right" />
            </div>
          </div>
        </section>
        <div id="veil" hidden>
          <div id="sheet" role="dialog" aria-modal="true" />
        </div>
        <div id="welcome" hidden />
        <div id="splash">
          <div className="logo logo-full">
            <img
              src="/assets/gcb-logo-full.png"
              alt="GAMURA Carom Board official logo"
              className="gcb-official-logo full"
              loading="eager"
              decoding="sync"
              draggable={false}
            />
          </div>
          <h1 className="sr-only">GAMURA CAROM BOARD</h1>
          <p className="mute">Setting up the board…</p>
        </div>
      </div>
    </div>
  );
}
