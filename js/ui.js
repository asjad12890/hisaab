// Small presentation helpers: icons, money and date formatting, escaping.

const P = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9v12h14V9"/><path d="M10 21v-6h4v6"/>',
  timeline: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/>',
  friends: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><path d="M15.8 4.7a3.5 3.5 0 0 1 0 6.6M18 14.9c2 .8 3.1 2.5 3.5 5.1"/>',
  trips: '<path d="M2.5 20 9 8.5l3.8 6.6 2.4-3.6L21.5 20z"/><circle cx="17.2" cy="5.6" r="1.8"/>',
  stats: '<path d="M3 20.5h18"/><path d="M6.5 16.5v-5M11.5 16.5V5M16.5 16.5v-8"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  in: '<path d="M17 7 7 17"/><path d="M7 9.5V17h7.5"/>',
  out: '<path d="M7 17 17 7"/><path d="M9.5 7H17v7.5"/>',
  debt: '<path d="M7 7h11l-3-3M17 17H6l3 3"/>',
  wallet: '<rect x="3" y="6" width="18" height="14" rx="2.5"/><path d="M3 10.5h18M16 15h2"/>',
  settings: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
  left: '<path d="m15 6-6 6 6 6"/>',
  right: '<path d="m9 6 6 6-6 6"/>',
  trash: '<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l.9 13h9.2l.9-13"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  flag: '<path d="M5 21V4"/><path d="M5 4h11.5l-2.2 4 2.2 4H5"/>',
  userPlus: '<circle cx="10" cy="8" r="3.5"/><path d="M3.5 20c.6-3.6 3.2-5.5 6.5-5.5 1.5 0 2.9.4 4 1.2"/><path d="M19 13.5v6M16 16.5h6"/>',
  edit: '<path d="M4 20h4.2L19 9.2 14.8 5 4 15.8z"/><path d="m13 6.8 4.2 4.2"/>',
  download: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M4 19.5h16"/>',
  upload: '<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M4 19.5h16"/>',
  lock: '<rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/><path d="M12 14.5v2.5"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 8.5-8.5M16 7l2.5 2.5M14 9l2 2"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M4 4l16 16"/><path d="M9.9 5.8A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-3 3.8M6.4 7.6A16 16 0 0 0 2.5 12S6 18.5 12 18.5a9.4 9.4 0 0 0 4.2-1"/><path d="M9.9 10a3 3 0 0 0 4.1 4.1"/>',
  coins: '<ellipse cx="9" cy="7" rx="6" ry="2.8"/><path d="M3 7v4.5c0 1.5 2.7 2.8 6 2.8s6-1.3 6-2.8V7"/><path d="M9 14.3V17c0 1.5 2.7 2.8 6 2.8s6-1.3 6-2.8v-4.5c0-1.4-2.4-2.6-5.4-2.8"/>',
};

export function icon(name, cls = '') {
  return `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || ''}</svg>`;
}

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

const nf0 = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const nf2 = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function num(n) {
  const v = Math.abs(n) < 0.005 ? 0 : n;
  return Number.isInteger(Math.round(v * 100) / 100) ? nf0.format(v) : nf2.format(v);
}
export const rs = n => `Rs ${num(Math.abs(n))}`;
export const rsSigned = n => (n > 0.004 ? '+' : n < -0.004 ? '−' : '') + num(Math.abs(n));
export const compact = n => {
  const a = Math.abs(n);
  if (a >= 1e3) return (n / 1e3).toFixed(a >= 1e4 ? 0 : 1).replace(/\.0$/, '') + 'k';
  return nf0.format(n);
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function dayLabel(isoDate) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const now = new Date(); now.setHours(0, 0, 0, 0);
  const diff = Math.round((now - dt) / 86400000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  const base = `${DAYS[dt.getDay()]}, ${d} ${MONTHS[m - 1]}`;
  return y === now.getFullYear() ? base : `${base} ${y}`;
}
export function shortDate(isoDate) {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-').map(Number);
  const yr = y === new Date().getFullYear() ? '' : ` ${y}`;
  return `${d} ${MONTHS[m - 1]}${yr}`;
}
export function dateRange(a, b) {
  if (!b || a === b) return shortDate(a) + (b ? '' : ' – now');
  return `${shortDate(a)} – ${shortDate(b)}`;
}
export const monthName = (key, long = true) => {
  const [y, m] = key.split('-').map(Number);
  return `${(long ? MONTHS_LONG : MONTHS)[m - 1]} ${y}`;
};
export const monthShort = key => MONTHS[Number(key.slice(5, 7)) - 1];

export function parseAmount(v) {
  const n = parseFloat(String(v ?? '').replace(/[,\s]/g, ''));
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : NaN;
}

export function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => el.classList.remove('show'), 2200);
}
