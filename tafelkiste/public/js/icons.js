// Eigene Linien-Icons (24er Raster, Strichstärke 1.75).
import { svg } from './lib.js';

const P = {
  kiste: '<rect x="3" y="7" width="18" height="13" rx="3"/><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M7 12h10M7 15.5h6"/>',
  umfrage: '<path d="M5 20V11M12 20V5M19 20v-6"/><path d="M3 20h18"/>',
  wortwolke: '<path d="M7 18a4 4 0 0 1-.6-7.96A5.5 5.5 0 0 1 17 8.5a4.75 4.75 0 0 1 .5 9.5H7z"/><path d="M9 13.5h6"/>',
  zeitstrahl: '<path d="M3 12h18"/><circle cx="6" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="18" cy="12" r="1.6"/><path d="M6 9V5h4M12 15v4h4M18 9V6"/>',
  standpunkt: '<path d="M3 17h18"/><path d="M3 15v4M21 15v4"/><path d="M14 17v-3"/><circle cx="14" cy="9" r="2.5"/><path d="M14 11.5v2.5"/>',
  gluecksrad: '<circle cx="12" cy="13" r="8"/><path d="M12 5v16M4 13h16M6.3 7.3l11.4 11.4M17.7 7.3 6.3 18.7"/><path d="m10 2.5 2 2.5 2-2.5"/>',
  winkel: '<path d="M4 19h16M4 19 15 6"/><path d="M10 19a6 6 0 0 0-1.9-4.4"/>',
  bruch: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5V12l6 6"/><path d="M12 12 3.6 13.5"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9.5 2.5h5M12 2.5V5"/>',
  lautstaerke: '<path d="M4 15v-6M8 18V6M12 21V3M16 17V7M20 14v-4"/>',
  satz: '<rect x="2.5" y="8" width="6" height="8" rx="1.5"/><rect x="9" y="8" width="6" height="8" rx="1.5"/><rect x="15.5" y="8" width="6" height="8" rx="1.5"/><path d="M4.5 8V6.5h2V8M11 8V6.5h2V8M17.5 8V6.5h2V8"/>',
  text: '<path d="M4 5h9M4 9h12M4 13h7"/><rect x="13" y="12" width="7" height="8" rx="1.5"/><path d="M15 15h3M15 17.5h2"/>',
  fluester: '<path d="M6 12c0-4 2.5-7 6-7s6 3 6 7-2.5 7-6 7c-1.4 0-2.7-.4-3.7-1.2L5 19l1-3.3A8 8 0 0 1 6 12z"/><circle cx="10" cy="11" r=".9" fill="currentColor"/><circle cx="14" cy="11" r=".9" fill="currentColor"/><path d="M10.5 14.5c.9.6 2.1.6 3 0"/>',
  paar: '<rect x="3" y="5" width="8" height="12" rx="2" transform="rotate(-8 7 11)"/><rect x="13" y="6" width="8" height="12" rx="2" transform="rotate(8 17 12)"/><path d="m15.5 12 1.2 1.2 2.3-2.4"/>',
  wippe: '<path d="M3 15 21 9"/><path d="M12 12l-3 8h6z"/><rect x="4" y="9.5" width="4" height="3" rx=".8"/><rect x="16" y="4" width="4" height="3" rx=".8"/>',
  wortsuche: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M7 8h.01M12 8h.01M17 8h.01M7 16h.01M17 16h.01"/><path d="M6.5 12h11" stroke-width="3" opacity=".35"/>',
  kreuzwort: '<path d="M4 4h5v5H4zM9 9h5v5H9zM14 9h5v5h-5zM9 14h5v5H9zM4 9h5v5H4z"/>',
  sitzplan: '<rect x="3" y="4" width="7" height="5" rx="1.2"/><rect x="14" y="4" width="7" height="5" rx="1.2"/><rect x="3" y="12" width="7" height="5" rx="1.2"/><rect x="14" y="12" width="7" height="5" rx="1.2"/><path d="M8 21h8"/>',
  qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M17 20h4v-3M14 20v.01"/>',
  begriffe: '<path d="M8 9a4 4 0 1 1 5.5 3.7c-.9.4-1.5 1.2-1.5 2.1V16"/><path d="M12 20h.01"/><path d="M3 5l2 1M21 5l-2 1M3 14l2-.5M21 14l-2-.5"/>',
  escape: '<rect x="4" y="10" width="16" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15" r="1.6"/><path d="M12 16.6V18"/>',
  gruppen: '<circle cx="7" cy="8" r="2.5"/><circle cx="17" cy="8" r="2.5"/><circle cx="12" cy="15" r="2.5"/><path d="M2.5 15c.5-2 2.2-3 4.5-3M21.5 15c-.5-2-2.2-3-4.5-3M7.5 21.5c.5-2 2.2-3 4.5-3s4 1 4.5 3"/>',
  wuerfel: '<rect x="4" y="4" width="16" height="16" rx="3.5"/><circle cx="9" cy="9" r="1.1" fill="currentColor"/><circle cx="15" cy="15" r="1.1" fill="currentColor"/><circle cx="12" cy="12" r="1.1" fill="currentColor"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  play: '<path d="M7 5v14l12-7z"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  reset: '<path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 4v4.5h4.5"/>',
  print: '<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  shuffle: '<path d="M3 7h3.5c4 0 6 10 10 10H21M3 17h3.5c1.6 0 2.8-1.6 3.8-3.6M21 7h-4.5c-1.6 0-2.8 1.6-3.8 3.6"/><path d="m18 4 3 3-3 3M18 14l3 3-3 3"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  unlock: '<rect x="4" y="10" width="16" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 7.8-1.2"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  rotate: '<path d="M20 12a8 8 0 1 1-2.4-5.7L20 8.5"/><path d="M20 4v4.5h-4.5"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
};

export function icon(name, cls = '') {
  const el = svg(`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="${cls}">${P[name] || P.kiste}</svg>`);
  return el;
}
