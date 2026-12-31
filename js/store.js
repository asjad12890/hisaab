// Data layer: storage, mutations, and every money calculation.
// All amounts are whole or decimal rupees stored as numbers.

const LEGACY_KEY = 'hisaab.v1';
const VAULT_PREFIX = 'hisaab.vault.';
const LAST_KEY = 'hisaab.last';
const ITER = 310000;

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const today = () => iso(new Date());
export const parseISO = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const round2 = n => Math.round(n * 100) / 100;
const sum = (arr, f = x => x) => arr.reduce((a, x) => a + (Number(f(x)) || 0), 0);

const blank = () => ({
  v: 1,
  settings: { startingBalance: 0, setup: false },
  people: [],
  txns: [],
  debts: [],
  trips: [],
});

function migrate(s) {
  const b = blank();
  const out = { ...b, ...s, settings: { ...b.settings, ...(s.settings || {}) } };
  for (const k of ['people', 'txns', 'debts', 'trips']) if (!Array.isArray(out[k])) out[k] = [];
  for (const t of out.trips) {
    t.members ||= []; t.deposits ||= []; t.expenses ||= []; t.payouts ||= []; t.excluded ||= [];
  }
  return out;
}

/* ---------- encryption (AES-256-GCM, key from PBKDF2-SHA-256) ---------- */

const enc = new TextEncoder();
const dec = new TextDecoder();
const b64 = buf => {
  const u8 = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return btoa(s);
};
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

async function deriveKey(password, salt, iterations) {
  const base = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations, hash: 'SHA-256' }, base,
    { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function seal(key, obj) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(obj)));
  return { iv: b64(iv), ct: b64(ct) };
}
async function openBox(key, box) {
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(box.iv) }, key, unb64(box.ct));
  return JSON.parse(dec.decode(pt));
}

/* ---------- accounts on this device ---------- */

let state = null;
let session = null; // { id, username, key, salt, iter }
let saving = Promise.resolve();
const listeners = new Set();
const notify = () => listeners.forEach(fn => fn());
const normId = u => u.trim().toLowerCase();

export const cryptoReady = () => !!(globalThis.crypto && crypto.subtle && globalThis.isSecureContext !== false);
export const isUnlocked = () => !!session;
export const currentUser = () => session?.username || '';
export const lastUser = () => localStorage.getItem(LAST_KEY) || '';
export const hasLegacyData = () => !!localStorage.getItem(LEGACY_KEY);
export const validUsername = u => /^[a-z0-9._-]{3,24}$/i.test(String(u).trim());
export function deviceAccounts() {
  const out = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k.startsWith(VAULT_PREFIX)) continue;
    try { out.push(JSON.parse(localStorage.getItem(k)).username); } catch { /* skip broken */ }
  }
  return out.sort();
}

export const getState = () => state;
export const subscribe = fn => listeners.add(fn);

async function persist() {
  if (!session) return;
  const box = await seal(session.key, state);
  localStorage.setItem(VAULT_PREFIX + session.id, JSON.stringify({
    format: 'hisaab-vault', v: 1, username: session.username, salt: session.salt, iter: session.iter, ...box, updated: Date.now(),
  }));
}

export function commit() {
  const s = session;
  saving = saving.then(() => (s && s === session ? persist() : null)).catch(e => console.error('Save failed', e));
  notify();
}
export const flush = () => saving;

export async function createAccount(username, password) {
  const name = username.trim();
  const id = normId(name);
  if (!validUsername(name)) throw new Error('Use 3–24 letters, numbers, dots, dashes or underscores.');
  if (localStorage.getItem(VAULT_PREFIX + id)) throw new Error('That username is already taken on this device.');
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await deriveKey(password, salt, ITER);
  let data = blank(), imported = false;
  const legacy = localStorage.getItem(LEGACY_KEY);
  if (legacy) { try { const s = JSON.parse(legacy); if (s && s.v) { data = migrate(s); imported = true; } } catch { /* ignore */ } }
  session = { id, username: name, key, salt: b64(salt), iter: ITER };
  state = data;
  await persist();
  if (imported) localStorage.removeItem(LEGACY_KEY);
  localStorage.setItem(LAST_KEY, name);
  notify();
  return { imported };
}

export async function unlock(username, password) {
  const id = normId(username);
  const raw = localStorage.getItem(VAULT_PREFIX + id);
  if (!raw) throw new Error('No account with that username on this device.');
  const v = JSON.parse(raw);
  const key = await deriveKey(password, unb64(v.salt), v.iter);
  let data;
  try { data = await openBox(key, v); } catch { throw new Error('Wrong password. Try again.'); }
  session = { id, username: v.username, key, salt: v.salt, iter: v.iter };
  state = migrate(data);
  localStorage.setItem(LAST_KEY, v.username);
  notify();
}

export async function lock() {
  await saving;
  session = null; state = null;
  notify();
}

export async function changePassword(oldPassword, newPassword) {
  await saving;
  const v = JSON.parse(localStorage.getItem(VAULT_PREFIX + session.id));
  const oldKey = await deriveKey(oldPassword, unb64(v.salt), v.iter);
  try { await openBox(oldKey, v); } catch { throw new Error('Your current password is wrong.'); }
  const salt = crypto.getRandomValues(new Uint8Array(16));
  session.key = await deriveKey(newPassword, salt, ITER);
  session.salt = b64(salt); session.iter = ITER;
  await persist();
}

export async function deleteAccount() {
  await saving;
  localStorage.removeItem(VAULT_PREFIX + session.id);
  if (lastUser().toLowerCase() === session.id) localStorage.removeItem(LAST_KEY);
  session = null; state = null;
  notify();
}

export async function exportBackup() {
  await saving;
  return localStorage.getItem(VAULT_PREFIX + session.id);
}

// Restore a backup into the current account. Encrypted backups need the password they were saved with
// (the current one works if it hasn't been changed since).
export async function importBackup(obj, password) {
  let data;
  if (obj && obj.format === 'hisaab-vault') {
    let key = obj.salt === session.salt && obj.iter === session.iter ? session.key : null;
    if (!key && !password) throw new Error('This backup was saved with a different password. Type that password.');
    if (password) key = await deriveKey(password, unb64(obj.salt), obj.iter);
    try { data = await openBox(key, obj); } catch { throw new Error('That password doesn\'t open this backup.'); }
  } else if (obj && obj.v) {
    data = obj; // older unencrypted backup
  } else {
    throw new Error('This file is not a Hisaab backup.');
  }
  state = migrate(data);
  commit();
}

/* ---------- generic mutations ---------- */

export function upsert(collection, obj) {
  const list = state[collection];
  const i = list.findIndex(x => x.id === obj.id);
  if (i >= 0) list[i] = { ...list[i], ...obj };
  else list.push({ id: uid(), created: Date.now(), ...obj });
  commit();
}

export function remove(collection, id) {
  state[collection] = state[collection].filter(x => x.id !== id);
  if (collection === 'people') {
    // keep history readable: entries stay but point at a deleted person
  }
  commit();
}

export const findTrip = id => state.trips.find(t => t.id === id);
export const findPerson = id => state.people.find(p => p.id === id);

export function tripUpsert(tripId, part, obj) {
  const tr = findTrip(tripId);
  const list = tr[part];
  const i = list.findIndex(x => x.id === obj.id);
  if (i >= 0) list[i] = { ...list[i], ...obj };
  else list.push({ id: uid(), created: Date.now(), ...obj });
  commit();
}

export function tripRemove(tripId, part, id) {
  const tr = findTrip(tripId);
  tr[part] = tr[part].filter(x => x.id !== id);
  commit();
}

export function addPerson(name) {
  const clean = name.trim();
  const existing = state.people.find(p => p.name.toLowerCase() === clean.toLowerCase());
  if (existing) return existing.id;
  const p = { id: uid(), name: clean, created: Date.now() };
  state.people.push(p);
  commit();
  return p.id;
}

export function personName(id) {
  if (id === 'me') return 'You';
  return findPerson(id)?.name ?? 'Removed person';
}

/* ---------- debts ---------- */

// Effect of a debt entry on my cash, and on "how much this person owes me".
export const DEBT_CASH = { lent: -1, got_back: 1, borrowed: 1, paid_back: -1 };
export const DEBT_NET = { lent: 1, got_back: -1, borrowed: -1, paid_back: 1 };
export const DEBT_LABEL = { lent: 'Lent', got_back: 'Got back', borrowed: 'Borrowed', paid_back: 'Paid back' };

/* ---------- trips ---------- */

export function tripSummary(tr) {
  const deposited = sum(tr.deposits, d => d.amount);
  const fromWallet = sum(tr.expenses, e => e.fromWallet);
  const outOfPocket = sum(tr.expenses, e => e.paidAmount);
  const spent = sum(tr.expenses, e => e.amount);
  const paidOut = sum(tr.payouts, p => p.amount);
  const wallet = round2(deposited - fromWallet - paidOut);

  // Deposits grouped by who gave them
  const byFrom = new Map();
  for (const d of tr.deposits) {
    const key = d.from === 'sponsor' ? 's:' + (d.sponsor || 'Sponsor') : d.from;
    const label = d.from === 'sponsor' ? (d.sponsor || 'Sponsor') : personName(d.from);
    const row = byFrom.get(key) || { key, label, amount: 0, sponsor: d.from === 'sponsor' };
    row.amount += d.amount;
    byFrom.set(key, row);
  }

  // Pairwise: who owes whom from out-of-pocket payments that were split
  const pair = new Map(); // "a|b" => a owes b
  const add = (a, b, amt) => {
    if (a === b || !amt) return;
    const k1 = a + '|' + b, k2 = b + '|' + a;
    if (pair.has(k2)) pair.set(k2, pair.get(k2) - amt);
    else pair.set(k1, (pair.get(k1) || 0) + amt);
  };
  for (const e of tr.expenses) {
    if (!e.paidBy || !e.paidAmount || e.split !== 'shared') continue;
    for (const [who, amt] of Object.entries(e.shares || {})) add(who, e.paidBy, amt);
  }
  const owes = [];
  for (const [k, v] of pair) {
    const [a, b] = k.split('|');
    const amt = round2(v);
    if (amt > 0.009) owes.push({ from: a, to: b, amount: amt });
    else if (amt < -0.009) owes.push({ from: b, to: a, amount: -amt });
  }

  return { deposited, fromWallet, outOfPocket, spent, paidOut, wallet, byFrom: [...byFrom.values()], owes };
}

export function soloTripTxns(tr) {
  const end = tr.end || '9999-12-31';
  return state.txns.filter(t => t.type === 'out' && t.date >= tr.start && t.date <= end && !tr.excluded.includes(t.id));
}

export function tripForDate(date) {
  return state.trips.filter(t => date >= t.start && date <= (t.end || t.endDate || today()));
}

/* ---------- unified flow of my money ---------- */
// Every row: { id, date, ts, src, kind, title, sub, cash, spend, income, category, tripId, ref }
// cash   = effect on my balance
// spend  = my real cost (used for stats)
// income = counted as income (stats)

export function flows() {
  const out = [];
  for (const t of state.txns) {
    const others = sum(t.splits || [], s => s.amount);
    out.push({
      id: t.id, date: t.date, ts: t.created || 0, src: 'txn', kind: t.type,
      title: t.party || t.category || (t.type === 'in' ? 'Money in' : 'Money out'),
      sub: t.category, category: t.category || 'Other',
      cash: t.type === 'in' ? t.amount : -t.amount,
      spend: t.type === 'out' ? t.amount - others : 0,
      income: t.type === 'in' ? t.amount : 0,
      splits: t.splits || [], note: t.note, ref: t,
    });
  }
  for (const d of state.debts) {
    out.push({
      id: d.id, date: d.date, ts: d.created || 0, src: 'debt', kind: 'debt',
      title: personName(d.personId), sub: DEBT_LABEL[d.kind], category: 'Debts',
      cash: d.cash === false ? 0 : DEBT_CASH[d.kind] * d.amount,
      spend: 0, income: 0, debtKind: d.kind, note: d.note, ref: d,
    });
  }
  for (const tr of state.trips) {
    if (tr.kind !== 'group') continue;
    for (const dp of tr.deposits) {
      if (dp.from !== 'me') continue;
      out.push({
        id: dp.id, date: dp.date, ts: dp.created || 0, src: 'tripDeposit', kind: 'trip', tripId: tr.id,
        title: tr.name, sub: 'You added to trip wallet', category: 'Trips',
        cash: -dp.amount, spend: dp.amount, income: 0, note: dp.note, ref: dp,
      });
    }
    for (const ex of tr.expenses) {
      const shares = ex.shares || {};
      if (ex.paidBy === 'me' && ex.paidAmount > 0) {
        const othersShare = ex.split === 'shared'
          ? sum(Object.entries(shares).filter(([k]) => k !== 'me'), ([, v]) => v) : 0;
        out.push({
          id: ex.id, date: ex.date, ts: ex.created || 0, src: 'tripPaid', kind: 'trip', tripId: tr.id,
          title: ex.title || ex.category, sub: `${tr.name} · you paid`, category: 'Trips',
          cash: -ex.paidAmount, spend: ex.paidAmount - othersShare, income: 0, note: ex.note, ref: ex,
        });
      } else if (ex.paidBy && ex.paidBy !== 'me' && ex.split === 'shared' && shares.me > 0) {
        out.push({
          id: ex.id + ':share', date: ex.date, ts: ex.created || 0, src: 'tripShare', kind: 'trip', tripId: tr.id,
          title: ex.title || ex.category, sub: `${tr.name} · your share`, category: 'Trips',
          cash: 0, spend: shares.me, income: 0, ref: ex, hidden: true,
        });
      }
    }
    for (const po of tr.payouts) {
      if (po.to !== 'me' || !(po.amount > 0)) continue;
      out.push({
        id: tr.id + ':payout', date: tr.endDate || tr.start, ts: tr.endedAt || 0, src: 'tripPayout', kind: 'trip', tripId: tr.id,
        title: tr.name, sub: 'Leftover back to you', category: 'Trips',
        cash: po.amount, spend: -po.amount, income: 0, ref: tr,
      });
    }
  }
  out.sort((a, b) => b.date.localeCompare(a.date) || b.ts - a.ts);
  return out;
}

export function balance() {
  return round2(state.settings.startingBalance + sum(flows(), f => f.cash));
}

/* ---------- people ---------- */

export function personLedger(pid) {
  const rows = [];
  for (const d of state.debts) {
    if (d.personId !== pid) continue;
    rows.push({ id: d.id, date: d.date, ts: d.created || 0, src: 'debt', title: DEBT_LABEL[d.kind], note: d.note,
      net: DEBT_NET[d.kind] * d.amount, repay: d.kind === 'got_back' || d.kind === 'paid_back', ref: d });
  }
  for (const t of state.txns) {
    for (const s of t.splits || []) {
      if (s.personId !== pid) continue;
      rows.push({ id: t.id, date: t.date, ts: t.created || 0, src: 'txn', title: `Their share · ${t.party || t.category}`,
        net: s.amount, ref: t });
    }
  }
  for (const tr of state.trips) {
    if (tr.kind !== 'group') continue;
    for (const ex of tr.expenses) {
      if (ex.split !== 'shared') continue;
      const sh = ex.shares || {};
      if (ex.paidBy === 'me' && sh[pid] > 0) {
        rows.push({ id: ex.id, date: ex.date, ts: ex.created || 0, src: 'trip', tripId: tr.id,
          title: `${tr.name} · you paid ${ex.title || ex.category}`, net: sh[pid], ref: ex });
      }
      if (ex.paidBy === pid && sh.me > 0) {
        rows.push({ id: ex.id, date: ex.date, ts: ex.created || 0, src: 'trip', tripId: tr.id,
          title: `${tr.name} · they paid ${ex.title || ex.category}`, net: -sh.me, ref: ex });
      }
    }
  }
  rows.sort((a, b) => b.date.localeCompare(a.date) || b.ts - a.ts);
  const net = round2(sum(rows, r => r.net));
  const hasRepay = rows.some(r => r.repay);
  const status = rows.length === 0 ? 'new' : Math.abs(net) < 0.01 ? 'settled' : hasRepay ? 'partial' : 'open';
  return { rows, net, status };
}

export function peopleSummary() {
  return state.people.map(p => ({ ...p, ...personLedger(p.id) }))
    .sort((a, b) => (Math.abs(b.net) > 0.009) - (Math.abs(a.net) > 0.009) || Math.abs(b.net) - Math.abs(a.net) || a.name.localeCompare(b.name));
}

export function debtTotals() {
  let owedToMe = 0, iOwe = 0;
  for (const p of state.people) {
    const { net } = personLedger(p.id);
    if (net > 0) owedToMe += net; else iOwe -= net;
  }
  return { owedToMe: round2(owedToMe), iOwe: round2(iOwe) };
}

/* ---------- stats ---------- */

export function monthKey(date) { return date.slice(0, 7); }

export function monthStats(year, month) { // month 0-based
  const key = `${year}-${String(month + 1).padStart(2, '0')}`;
  const days = new Date(year, month + 1, 0).getDate();
  const daily = Array.from({ length: days }, () => ({ spend: 0, income: 0, count: 0 }));
  const cats = new Map();
  for (const f of flows()) {
    if (monthKey(f.date) !== key) continue;
    const d = Number(f.date.slice(8, 10)) - 1;
    daily[d].spend += f.spend; daily[d].income += f.income;
    if (f.spend || f.income) daily[d].count++;
    if (f.spend) cats.set(f.category, (cats.get(f.category) || 0) + f.spend);
  }
  const spend = sum(daily, d => d.spend);
  const income = sum(daily, d => d.income);
  const now = new Date();
  const isCurrent = now.getFullYear() === year && now.getMonth() === month;
  const isFuture = new Date(year, month, 1) > now;
  const elapsed = isCurrent ? now.getDate() : isFuture ? 0 : days;
  const avg = elapsed ? spend / elapsed : 0;
  let maxDay = -1, maxVal = 0;
  daily.forEach((d, i) => { if (d.spend > maxVal) { maxVal = d.spend; maxDay = i; } });
  return {
    key, days, daily, spend, income, elapsed, avg, isCurrent,
    projected: isCurrent ? avg * days : spend,
    maxDay, maxVal,
    categories: [...cats.entries()].filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]),
  };
}

export function lifetimeStats() {
  const all = flows();
  const months = new Map();
  const cats = new Map();
  const sources = new Map();
  const places = new Map();
  let first = null;
  for (const f of all) {
    if (!f.spend && !f.income) continue;
    if (!first || f.date < first) first = f.date;
    const k = monthKey(f.date);
    const m = months.get(k) || { key: k, spend: 0, income: 0 };
    m.spend += f.spend; m.income += f.income;
    months.set(k, m);
    if (f.spend) cats.set(f.category, (cats.get(f.category) || 0) + f.spend);
    if (f.income) { const s = f.ref.party || f.category || 'Other'; sources.set(s, (sources.get(s) || 0) + f.income); }
    if (f.src === 'txn' && f.kind === 'out' && f.ref.party) places.set(f.ref.party, (places.get(f.ref.party) || 0) + f.spend);
  }
  // Fill empty months between first and now so the chart has no silent gaps
  const list = [];
  if (first) {
    const start = parseISO(first.slice(0, 7) + '-01');
    const now = new Date();
    const end = new Date(now.getFullYear(), now.getMonth(), 1);
    for (let d = start; d <= end; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) {
      const k = iso(d).slice(0, 7);
      list.push(months.get(k) || { key: k, spend: 0, income: 0 });
    }
  }
  const spend = sum(list, m => m.spend);
  const income = sum(list, m => m.income);
  const days = first ? Math.max(1, Math.round((new Date().setHours(0, 0, 0, 0) - parseISO(first)) / 86400000) + 1) : 0;
  const withSpend = list.filter(m => m.spend > 0);
  const highest = withSpend.reduce((a, m) => (!a || m.spend > a.spend ? m : a), null);
  const lowest = withSpend.length > 1 ? withSpend.reduce((a, m) => (!a || m.spend < a.spend ? m : a), null) : null;
  const top = map => [...map.entries()].filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  return {
    first, months: list, spend, income, days,
    perDay: days ? spend / days : 0,
    perMonth: list.length ? spend / list.length : 0,
    highest, lowest,
    categories: top(cats), sources: top(sources), places: top(places).slice(0, 6),
  };
}

export function knownParties(type) {
  const counts = new Map();
  for (const t of state.txns) if (t.type === type && t.party) counts.set(t.party, (counts.get(t.party) || 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([p]) => p).slice(0, 30);
}
