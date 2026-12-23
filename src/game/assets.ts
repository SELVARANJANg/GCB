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
