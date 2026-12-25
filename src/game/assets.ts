import { STICKERS } from './constants.ts';

export const I: Record<string, string> = {
  full: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
  book: '<path d="M4 5c3-2 6-1 8 1 2-2 5-3 8-1v14c-3-2-6-1-8 1-2-2-5-3-8-1zM12 6v14"/>',
  star: '<path d="M12 3l2.7 5.8 6.3.7-4.7 4.3 1.3 6.2-5.6-3.1L6.4 20l1.3-6.2L3 9.5l6.3-.7z"/>',
  wheel: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18M6 6l12 12M18 6L6 18"/>',
  home: '<path d="M3 11l9-8 9 8v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z"/>',
  gift: '<path d="M4 11h16v10H4zM3 7h18v4H3zM12 7v14M12 7C8 7 6.5 3.5 9 3c1.6-.3 3 2 3 4zm0 0c4 0 5.5-3.5 3-4-1.6-.3-3 2-3 4z"/>',
  disc: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-8 15-8 16 0"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  next: '<path d="M9 5l7 7-7 7"/>',
  on: '<path d="M4 9h4l5-4v14l-5-4H4zM17 8c3 2 3 6 0 8"/>',
  off: '<path d="M4 9h4l5-4v14l-5-4H4zM17 9l5 6M22 9l-5 6"/>',
  chat: '<path d="M4 4h16v12H9l-5 4z"/>',
  aim: '<circle cx="12" cy="12" r="7"/><path d="M12 1v6M12 17v6M1 12h6M17 12h6"/>',
  undo: '<path d="M9 5L4 10l5 5M4 10h10c8 0 8 10 0 10"/>',
  reset: '<path d="M20 12a8 8 0 11-3-6M17 1v5h-5"/>',
  replay: '<path d="M4 12a8 8 0 103-6M7 1v5h5M10 9l5 3-5 3z"/>',
  hint: '<path d="M9 18h6M10 22h4M12 2a7 7 0 00-4 13v1h8v-1a7 7 0 00-4-13z"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c1-7 13-7 14 0M16 4.5a3.5 3.5 0 010 7M18 14c3 1 4 3 4 6"/>',
  trophy: '<path d="M7 3h10v6a5 5 0 01-10 0zM7 5H3c0 4 2 5 4 5M17 5h4c0 4-2 5-4 5M12 14v4M8 21h8M9 18h6"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  guide: '<path d="M5 19l2-2M10 14l2-2M15 9l4-4M13 5h6v6"/>',
  doc: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 12h6M9 16h6"/>',
};

export const ic = (n: string): string =>
  `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${I[n] || ''}</svg>`;

export const GMARK =
  '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.2C12.4 13.7 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M47 24.6c0-1.6-.2-3.1-.4-4.6H24v9h12.9c-.6 3-2.2 5.5-4.7 7.2l7.6 5.9c4.5-4.2 7.2-10.3 7.2-17.5z"/><path fill="#FBBC05" d="M10.5 28.6A14.5 14.5 0 019.7 24c0-1.6.3-3.2.8-4.6l-7.9-6.2A24 24 0 000 24c0 3.9.9 7.5 2.6 10.8l7.9-6.2z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.2-13.5-9.9l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>';

export const OFFICIAL_LOGO_ICON = '/assets/gcb-logo-icon.png';
export const OFFICIAL_LOGO_FULL = '/assets/gcb-logo-full.png';

export function logoSVG(variant: 'icon' | 'full' = 'icon'): string {
  const src = variant === 'full' ? OFFICIAL_LOGO_FULL : OFFICIAL_LOGO_ICON;
  const alt = variant === 'full' ? 'GAMURA Carom Board official logo' : 'GAMURA Carom Board emblem';
  return `<img src="${src}" alt="${alt}" class="gcb-official-logo ${variant === 'full' ? 'full' : 'icon'}" loading="eager" decoding="async" draggable="false" />`;
}

let stickerUid = 0;
export function stickerSVG(i: number): string {
  const [w, f] = STICKERS[i] || STICKERS[0];
  const u = 's' + ++stickerUid;
  const C = [
    ['#ff7b70', '#b90f1f'],
    ['#69bcff', '#0b4aa8'],
    ['#7de08f', '#10772f'],
    ['#ffe27a', '#e08900'],
  ][i % 4];
  const eye = (x: number) =>
    `<ellipse cx="${x}" cy="46" rx="6" ry="8" fill="#2a1608"/><circle cx="${x + 2}" cy="43" r="2.4" fill="#fff"/>`;
  const ln = (d: string, w_ = 4.5) =>
    `<path d="${d}" stroke="#2a1608" stroke-width="${w_}" fill="none" stroke-linecap="round"/>`;
  const grin =
    '<path d="M40 61Q60 66 80 61Q76 82 60 82T40 61Z" fill="#5a1b0c"/><path d="M43 63Q60 67 77 63L75 68Q60 71 45 68Z" fill="#fff"/><path d="M50 78Q60 70 70 78Q60 84 50 78Z" fill="#ff6b7d"/>';
  let face = eye(46) + eye(74) + grin;
  if (f === 'wow') {
    face =
      eye(46) +
      eye(74) +
      ln('M37 32q8-7 17-1M66 31q9-6 17 1', 4) +
      '<ellipse cx="60" cy="70" rx="10" ry="12" fill="#5a1b0c"/>';
  }
  if (f === 'sad') {
    face =
      eye(46) +
      eye(74) +
      ln('M46 74Q60 61 74 74') +
      '<path d="M80 52q10 14 0 17q-10-3 0-17" fill="#3fb4ff"/>';
  }
  if (f === 'cool') {
    face =
      '<path d="M32 39H88V44Q85 58 74 57Q64 57 62 45H58Q56 57 46 57Q35 58 32 44Z" fill="#16131f"/><path d="M38 42l8 0-7 9z" fill="#fff" opacity=".45"/>' +
      ln('M46 68Q62 80 77 64');
  }
  if (f === 'crown') {
    face +=
      '<path d="M36 28L33 3l15 12L60 0l12 15 15-12-3 25z" fill="#ffcb1f" stroke="#8a5200" stroke-width="2.5"/><circle cx="60" cy="17" r="4" fill="#e5303a"/>';
  }
  if (f === 'angry') {
    face = eye(46) + eye(74) + ln('M35 31l20 9M85 31l-20 9', 5.5) + ln('M46 74Q60 66 74 74');
  }
  if (f === 'wink') {
    face = eye(46) + ln('M66 47q8-8 16 0') + grin;
  }
  if (f === 'love') {
    face =
      [46, 74]
        .map(
          (x) =>
            `<path d="M${x} 54c-16-9-9-22 0-13c9-9 16 4 0 13z" fill="#e5303a"/>`
        )
        .join('') + grin;
  }
  if (f === 'flame') {
    face =
      '<path d="M60 22c14 14 22 24 22 38a22 22 0 0 1-44 0c0-10 6-18 11-23 0 8 4 11 4 11s2-14 7-26z" fill="#ff3b30" stroke="#7a1208" stroke-width="2.5"/><path d="M60 39c8 9 11 15 11 22a11 11 0 0 1-22 0c0-8 5-14 11-22z" fill="#ffd43b"/>';
  }
  if (f === 'target') {
    face =
      '<circle cx="60" cy="56" r="26" fill="none" stroke="#1f2329" stroke-width="5"/><circle cx="60" cy="56" r="15" fill="none" stroke="#e0342b" stroke-width="5"/><circle cx="60" cy="56" r="6" fill="#e0342b"/><path d="M60 22v14M60 76v14M26 56h14M80 56h14" stroke="#1f2329" stroke-width="4.5" stroke-linecap="round"/>';
  }
  if (f === 'trophy') {
    face =
      '<path d="M40 31h40v18c0 12-9 20-20 20s-20-8-20-20z" fill="#ffcb1f" stroke="#7a4c00" stroke-width="2.8"/><path d="M40 37h-9c0 11 5 17 11 17M80 37h9c0 11-5 17-11 17" fill="none" stroke="#7a4c00" stroke-width="3.5" stroke-linecap="round"/><rect x="55" y="68" width="10" height="10" fill="#d99200"/><rect x="44" y="76" width="32" height="7" rx="3" fill="#8a5200"/>';
  }
  if (f === 'power') {
    face =
      '<circle cx="60" cy="56" r="28" fill="#18181b" stroke="#fff" stroke-width="3"/><path d="M60 36v20" stroke="#ff453a" stroke-width="6" stroke-linecap="round"/><path d="M46 43a19 19 0 1 0 28 0" fill="none" stroke="#ff453a" stroke-width="6" stroke-linecap="round"/>';
  }
  if (f === 'star') {
    face =
      '<path d="M60 24l9.5 19.3 21.3 3.1-15.4 15 3.6 21.2L60 72.6 41 82.6l3.6-21.2-15.4-15 21.3-3.1z" fill="#ffe066" stroke="#8a5200" stroke-width="2.8" stroke-linejoin="round"/>';
  }
  if (f === 'bolt') {
    face =
      '<path d="M66 22L38 60h18l-6 26 32-40H62z" fill="#38bdf8" stroke="#0b3b75" stroke-width="2.8" stroke-linejoin="round"/>';
  }
  return `<svg viewBox="-4 -6 128 132" role="img" aria-label="${w}"><defs><radialGradient id="${u}f" cx=".38" cy=".3" r=".8"><stop stop-color="#fff6b0"/><stop offset=".5" stop-color="#ffd52e"/><stop offset="1" stop-color="#e58e00"/></radialGradient><linearGradient id="${u}r" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${C[0]}"/><stop offset="1" stop-color="${C[1]}"/></linearGradient></defs>
<ellipse cx="62" cy="118" rx="44" ry="6" fill="#000" opacity=".18"/><circle cx="60" cy="56" r="55" fill="#fff" stroke="#0002"/>
${[
  'M13 56A47 47 0 0 1 60 9',
  'M60 9A47 47 0 0 1 107 56',
  'M107 56A47 47 0 0 1 60 103',
  'M60 103A47 47 0 0 1 13 56',
]
  .map(
    (d, k) =>
      `<path d="${d}" stroke="${['#e5303a', '#1f7ae0', '#ffc414', '#27a84a'][k]}" stroke-width="8" fill="none"/>`
  )
  .join('')}
<circle cx="60" cy="56" r="42" fill="url(#${u}f)"/>${face}<ellipse cx="44" cy="27" rx="17" ry="8" transform="rotate(-24 44 27)" fill="#fff" opacity=".6"/>
<rect x="4" y="88" width="112" height="28" rx="14" fill="url(#${u}r)" stroke="#fff" stroke-width="4"/><rect x="14" y="91" width="92" height="8" rx="4" fill="#fff" opacity=".28"/>
<text x="60" y="108" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-weight="900" font-size="${w.length > 8 ? 12.5 : 17}" fill="#fff" stroke="#0005" stroke-width="2.5" paint-order="stroke">${w}</text></svg>`;
}

export function fmtShort(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(n % 1000 === 0 ? 0 : 1)}K`;
  return String(n);
}

let rewardUid = 0;
export function rewardIconSVG(
  kind: 'gem' | 'ticket' | 'chest' | 'coins' | 'box' | 'cp' | 'target' | 'star' | 'avatar' | 'striker',
  size = 44
): string {
  const u = 'rw' + ++rewardUid;
  const s = `width="${size}" height="${size}"`;
  switch (kind) {
    case 'gem':
      return `<svg ${s} viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="${u}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#a5f3fc"/><stop offset=".45" stop-color="#2563eb"/><stop offset="1" stop-color="#1e3a8a"/></linearGradient></defs><polygon points="18,12 46,12 58,28 32,56 6,28" fill="url(#${u})" stroke="#e0f2fe" stroke-width="2.5" stroke-linejoin="round"/><polygon points="18,12 32,28 6,28" fill="#ffffff48"/><polygon points="46,12 58,28 32,28" fill="#0ea5e955"/><polygon points="18,12 46,12 32,28" fill="#e0f2fe66"/><polygon points="32,28 58,28 32,56" fill="#0f172a45"/><path d="M22 18l-6 9" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/></svg>`;
    case 'ticket':
      return `<svg ${s} viewBox="0 0 64 48" aria-hidden="true"><defs><linearGradient id="${u}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fde047"/><stop offset=".5" stop-color="#f59e0b"/><stop offset="1" stop-color="#b45309"/></linearGradient></defs><g transform="rotate(-8 32 24)"><path d="M6 10h52v9a5 5 0 000 10v9H6v-9a5 5 0 000-10z" fill="url(#${u})" stroke="#fef08a" stroke-width="2.2"/><rect x="13" y="15" width="38" height="18" rx="3" fill="#1d4ed8" stroke="#fde047" stroke-width="1.8"/><path d="M22 28l2-9 5 4 3-6 3 6 5-4 2 9z" fill="#fde047"/></g></svg>`;
    case 'coins':
      return `<svg ${s} viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="${u}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fef08a"/><stop offset=".5" stop-color="#f59e0b"/><stop offset="1" stop-color="#b45309"/></linearGradient></defs>${[
        [22, 44],
        [22, 36],
        [22, 28],
        [40, 46],
        [40, 38],
        [40, 30],
        [40, 22],
      ]
        .map(
          ([x, y]) =>
            `<ellipse cx="${x}" cy="${y + 4}" rx="15" ry="7" fill="#78350f"/><ellipse cx="${x}" cy="${y}" rx="15" ry="7" fill="url(#${u})" stroke="#fef9c3" stroke-width="1.4"/><ellipse cx="${x}" cy="${y}" rx="10" ry="4" fill="none" stroke="#b4530955" stroke-width="1.2"/>`
        )
        .join('')}<circle cx="31" cy="48" r="10" fill="url(#${u})" stroke="#fef9c3" stroke-width="1.8"/><path d="M27 50l2-5 2 2 2-3 2 6z" fill="#78350f"/></svg>`;
    case 'chest':
      return `<svg ${s} viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="${u}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fde047"/><stop offset="1" stop-color="#b45309"/></linearGradient></defs><rect x="8" y="26" width="48" height="28" rx="5" fill="#7c2d12" stroke="url(#${u})" stroke-width="3.5"/><path d="M8 28c0-11 9-16 24-16s24 5 24 16z" fill="#9a3412" stroke="url(#${u})" stroke-width="3.5"/><rect x="19" y="13" width="6" height="41" fill="url(#${u})"/><rect x="39" y="13" width="6" height="41" fill="url(#${u})"/><rect x="26" y="28" width="12" height="12" rx="3" fill="url(#${u})" stroke="#78350f" stroke-width="1.5"/><circle cx="32" cy="34" r="2.2" fill="#451a03"/><path d="M12 21h40" stroke="#fef08a88" stroke-width="2"/></svg>`;
    case 'box':
      return `<svg ${s} viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="${u}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fde047"/><stop offset="1" stop-color="#d97706"/></linearGradient></defs><rect x="10" y="22" width="44" height="32" rx="6" fill="url(#${u})" stroke="#fef9c3" stroke-width="2.5"/><rect x="8" y="16" width="48" height="10" rx="4" fill="#f59e0b" stroke="#fef9c3" stroke-width="2"/><rect x="28" y="16" width="8" height="38" fill="#e11d48"/><path d="M32 16c-8-10-18-6-14 0s14 0 14 0zm0 0c8-10 18-6 14 0s-14 0-14 0z" fill="#fb7185" stroke="#fff" stroke-width="1.8"/></svg>`;
    case 'cp':
      return `<svg ${s} viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="${u}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#60a5fa"/><stop offset="1" stop-color="#4338ca"/></linearGradient></defs><polygon points="32,6 56,20 56,44 32,58 8,44 8,20" fill="url(#${u})" stroke="#fde047" stroke-width="3.5" stroke-linejoin="round"/><path d="M20 40l4-16 8 7 8-7 4 16z" fill="#fde047" stroke="#b45309" stroke-width="1.5" stroke-linejoin="round"/></svg>`;
    case 'target':
      return `<svg ${s} viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="26" fill="none" stroke="#22d3ee" stroke-width="5"/><circle cx="32" cy="32" r="17" fill="none" stroke="#ef4444" stroke-width="5"/><circle cx="32" cy="32" r="8" fill="#facc15" stroke="#fef9c3" stroke-width="2"/></svg>`;
    case 'striker':
      return `<svg ${s} viewBox="0 0 64 64" aria-hidden="true"><defs><radialGradient id="${u}" cx=".35" cy=".3" r=".75"><stop stop-color="#fef9c3"/><stop offset=".5" stop-color="#facc15"/><stop offset="1" stop-color="#b45309"/></radialGradient></defs><circle cx="32" cy="32" r="26" fill="url(#${u})" stroke="#fef08a" stroke-width="2.5"/><circle cx="32" cy="32" r="20" fill="none" stroke="#78350f" stroke-width="2.5"/><circle cx="32" cy="32" r="12" fill="#dc2626" stroke="#fde047" stroke-width="2"/><path d="M32 23l2.6 5.4 6 .9-4.3 4.2 1 6-5.3-2.8-5.3 2.8 1-6-4.3-4.2 6-.9z" fill="#fef08a"/></svg>`;
    case 'avatar':
    case 'star':
    default:
      return `<svg ${s} viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="${u}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fef08a"/><stop offset="1" stop-color="#ea580c"/></linearGradient></defs><path d="M32 6l7.5 15.2L56 23.6l-12 11.7 2.8 16.5L32 44l-14.8 7.8L20 35.3 8 23.6l16.5-2.4z" fill="url(#${u})" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"/></svg>`;
  }
}

export function arenaLandmarkSVG(index: number): string {
  const glow =
    '<defs><radialGradient id="ag' +
    index +
    '" cx=".5" cy=".78" r=".55"><stop stop-color="#ffd97d66"/><stop offset="1" stop-color="#ffd97d00"/></radialGradient></defs><ellipse cx="100" cy="68" rx="92" ry="42" fill="url(#ag' +
    index +
    ')"/>';
  switch (index) {
    case 5: // New York suspension bridge & skyline
      return `<svg class="arena-mark" viewBox="0 0 200 76" aria-hidden="true">${glow}<g fill="#cbd5e1" stroke="#0f172a66" stroke-width="1.2"><rect x="44" y="14" width="22" height="60" rx="2"/><rect x="134" y="14" width="22" height="60" rx="2"/><path d="M51 28a4 4 0 018 0v14h-8zM141 28a4 4 0 018 0v14h-8z" fill="#334155"/><rect x="40" y="12" width="30" height="6" rx="2"/><rect x="130" y="12" width="30" height="6" rx="2"/><rect x="0" y="62" width="200" height="10" fill="#475569"/></g><path d="M4 62Q55 18 55 18Q100 54 145 18Q196 62 196 62" fill="none" stroke="#93c5fd" stroke-width="2.4"/><path d="M18 52v10M30 42v20M42 32v30M72 32v30M86 42v20M100 48v14M114 42v20M128 32v30M158 32v30M170 42v20M182 52v10" stroke="#e2e8f0" stroke-width="1.2" opacity=".7"/></svg>`;
    case 6: // Singapore three towers & skybridge deck
      return `<svg class="arena-mark" viewBox="0 0 200 76" aria-hidden="true">${glow}<g stroke="#1e3a8a88" stroke-width="1.2"><rect x="42" y="18" width="24" height="56" rx="2" fill="#93c5fd"/><rect x="88" y="18" width="24" height="56" rx="2" fill="#bfdbfe"/><rect x="134" y="18" width="24" height="56" rx="2" fill="#93c5fd"/><path d="M22 14Q100 26 178 14L170 22Q100 32 30 22Z" fill="#e2e8f0"/></g><g fill="#1d4ed855">${[28, 36, 44, 52, 60]
        .map(
          (y) =>
            `<rect x="46" y="${y}" width="16" height="3"/><rect x="92" y="${y}" width="16" height="3"/><rect x="138" y="${y}" width="16" height="3"/>`
        )
        .join('')}</g><ellipse cx="100" cy="70" rx="76" ry="5" fill="#60a5fa55"/></svg>`;
    case 1: // Mumbai grand arch palace
      return `<svg class="arena-mark" viewBox="0 0 200 76" aria-hidden="true">${glow}<g fill="#e9d5ff" stroke="#3b076488" stroke-width="1.2"><rect x="28" y="34" width="144" height="40"/><rect x="42" y="18" width="16" height="56"/><rect x="142" y="18" width="16" height="56"/><path d="M40 18a10 10 0 0120 0zM140 18a10 10 0 0120 0zM74 34c0-20 52-20 52 0z"/><path d="M97 8h6v10h-6z" fill="#fde047"/></g><g fill="#4c1d9588"><path d="M88 74V54a12 12 0 0124 0v20z"/><rect x="64" y="48" width="12" height="14" rx="6"/><rect x="124" y="48" width="12" height="14" rx="6"/></g></svg>`;
    case 2: // Dubai soaring spire skyline
      return `<svg class="arena-mark" viewBox="0 0 200 76" aria-hidden="true">${glow}<g fill="#bae6fd" stroke="#0c4a6e88" stroke-width="1.2"><path d="M96 4h8l2 18h4l2 18h4l4 16h5v18H75V56h5l4-16h4l2-18h4z"/><rect x="52" y="38" width="18" height="36" rx="2" fill="#7dd3fc"/><rect x="130" y="34" width="20" height="40" rx="2" fill="#7dd3fc"/><rect x="28" y="50" width="18" height="24" rx="1" fill="#38bdf8"/><rect x="156" y="48" width="18" height="26" rx="1" fill="#38bdf8"/></g></svg>`;
    case 3: // Tokyo tower & lantern eaves
      return `<svg class="arena-mark" viewBox="0 0 200 76" aria-hidden="true">${glow}<g fill="#fecdd3" stroke="#88133788" stroke-width="1.2"><path d="M97 6h6l4 24h8l-2 7h-5l12 37h-12l-6-22h-4l-6 22H80l12-37h-5l-2-7h8z"/><path d="M40 50h36l-6-8H46zM44 40h28l-6-8H50z"/><rect x="48" y="50" width="20" height="24"/><rect x="132" y="42" width="24" height="32" rx="3"/></g><circle cx="100" cy="24" r="3" fill="#fde047"/></svg>`;
    case 4: // London clock tower & bridge
      return `<svg class="arena-mark" viewBox="0 0 200 76" aria-hidden="true">${glow}<g fill="#a7f3d0" stroke="#064e3b88" stroke-width="1.2"><path d="M92 6l8 14h-16z"/><rect x="82" y="20" width="16" height="54"/><circle cx="90" cy="30" r="5" fill="#fef08a" stroke="#064e3b"/><rect x="26" y="48" width="150" height="12" rx="2"/><path d="M42 74a14 14 0 0128 0zM122 74a14 14 0 0128 0z" fill="#064e3b"/></g></svg>`;
    case 0: // Chennai temple gopuram
    default:
      return `<svg class="arena-mark" viewBox="0 0 200 76" aria-hidden="true">${glow}<g fill="#fde68a" stroke="#7c2d1288" stroke-width="1.2"><path d="M62 74l6-14h64l6 14z"/><path d="M70 60l5-13h50l5 13z"/><path d="M78 47l5-13h34l5 13z"/><path d="M86 34l4-12h20l4 12z"/><rect x="88" y="14" width="24" height="8" rx="4"/><circle cx="92" cy="11" r="2.2" fill="#fff"/><circle cx="100" cy="10" r="2.6" fill="#fff"/><circle cx="108" cy="11" r="2.2" fill="#fff"/></g><path d="M92 74V62a8 8 0 0116 0v12z" fill="#7c2d12aa"/></svg>`;
  }
}
