import * as S from './store.js';
import { icon, esc, rs, rsSigned, num, compact, dayLabel, shortDate, dateRange, monthName, monthShort, parseAmount, toast } from './ui.js';

const main = document.getElementById('main');
const sheet = document.getElementById('sheet');

const OUT_CATS = ['Food', 'Transport', 'Fuel', 'Shopping', 'Bills', 'Mobile', 'Rent', 'Health', 'Education', 'Fun', 'Gifts', 'Family', 'Other'];
const IN_CATS = ['Salary', 'Pocket money', 'Freelance', 'Business', 'Gift', 'Refund', 'Other'];
const TRIP_CATS = ['Food', 'Stay', 'Transport', 'Fuel', 'Activities', 'Shopping', 'Other'];

const ui = {
  tlFilter: 'all',
  tlMonth: 'all',
  statY: new Date().getFullYear(),
  statM: new Date().getMonth(),
  statDay: null,
  monthSel: null,
};

/* ============ routing ============ */

function route() {
  const h = location.hash.replace(/^#\/?/, '') || 'home';
  const [name, id] = h.split('/');
  return { name, id };
}

const VIEWS = { home: viewHome, timeline: viewTimeline, friends: viewFriends, person: viewPerson, trips: viewTrips, trip: viewTrip, stats: viewStats };
const TAB_OF = { person: 'friends', trip: 'trips' };

let authMode = null;

function render() {
  const locked = !S.isUnlocked();
  document.body.classList.toggle('locked', locked);
  if (locked) { renderAuth(); return; }
  authMode = null;
  const { name, id } = route();
  const view = VIEWS[name] || viewHome;
  main.innerHTML = view(id);
  const tab = TAB_OF[name] || name;
  document.querySelectorAll('.tab').forEach(t => t.setAttribute('aria-current', t.dataset.tab === tab ? 'page' : 'false'));
  document.title = 'Hisaab';
}

window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });
S.subscribe(render);

/* ============ shared pieces ============ */

const header = (title, right = '', back = '') => `
  <header class="top">
    ${back ? `<a class="icon-btn" href="${back}" aria-label="Back">${icon('left')}</a>` : ''}
    <h1 class="title">${esc(title)}</h1>
    <div class="top-right">${right}</div>
  </header>`;

const amtClass = n => (n > 0.004 ? 'pos' : n < -0.004 ? 'neg' : 'zero');

function flowRow(f) {
  const kindIcon = f.kind === 'in' ? 'in' : f.kind === 'out' ? 'out' : f.kind === 'debt' ? 'debt' : 'trips';
  let sub = f.sub || '';
  if (f.src === 'txn' && f.splits?.length) sub += ` · split, ${f.splits.map(s => esc(S.personName(s.personId))).join(', ')} owe${f.splits.length > 1 ? '' : 's'} ${rs(f.splits.reduce((a, s) => a + s.amount, 0))}`;
  if (f.src === 'debt' && f.ref.cash === false) sub += ' · record only';
  if (f.note) sub += ` · ${esc(f.note)}`;
  const shown = f.cash !== 0 ? f.cash : (f.src === 'debt' ? S.DEBT_NET[f.debtKind] * f.ref.amount : 0);
  return `
    <button class="row" data-act="openFlow" data-src="${f.src}" data-id="${esc(f.id)}" data-trip="${esc(f.tripId || '')}">
      <span class="row-ic k-${f.kind}">${icon(kindIcon)}</span>
      <span class="row-main"><span class="row-title">${esc(f.title)}</span><span class="row-sub">${sub}</span></span>
      <span class="row-amt ${f.cash === 0 ? 'zero' : amtClass(f.cash)}">${rsSigned(shown)}</span>
    </button>`;
}

const emptyState = (title, body, action = '') => `
  <div class="empty"><p class="empty-title">${title}</p><p class="empty-body">${body}</p>${action}</div>`;

/* ============ HOME ============ */

function viewHome() {
  const st = S.getState();
  const bal = S.balance();
  const now = new Date();
  const m = S.monthStats(now.getFullYear(), now.getMonth());
  const { owedToMe, iOwe } = S.debtTotals();
  const netDebt = owedToMe - iOwe;
  const recent = S.flows().filter(f => !f.hidden).slice(0, 6);
  const td = S.today();
  const active = st.trips.filter(t => t.kind === 'group' ? t.status !== 'ended' : t.start <= td && (!t.end || t.end >= td));

  return `
  ${header('Hisaab', `<button class="icon-btn" data-act="settings" aria-label="Settings">${icon('settings')}</button>`)}
  <section class="balance" aria-label="Balance">
    <div class="frame">
      <p class="balance-label">Your balance</p>
      <p class="balance-num ${bal < 0 ? 'neg' : ''}"><span class="cur">Rs</span>${bal < 0 ? '−' : ''}${num(Math.abs(bal))}</p>
      <p class="balance-sub">${m.spend > 0 ? `Spent ${rs(m.spend)} so far in ${monthName(m.key).split(' ')[0]}` : 'Nothing spent yet this month'}</p>
    </div>
    <div class="jhalar" aria-hidden="true"></div>
  </section>

  <section class="jewels three" aria-label="This month">
    <a class="jewel j-in" href="#stats"><span class="j-label">In</span><span class="j-num"><small>Rs</small>${num(m.income)}</span></a>
    <a class="jewel j-out" href="#stats"><span class="j-label">Out</span><span class="j-num"><small>Rs</small>${num(m.spend)}</span></a>
    <a class="jewel j-gold" href="#friends"><span class="j-label">${netDebt >= 0 ? 'Owed to you' : 'You owe'}</span><span class="j-num"><small>Rs</small>${num(Math.abs(netDebt))}</span></a>
  </section>
  ${owedToMe && iOwe ? `<p class="jewel-note">Friends owe you ${rs(owedToMe)} · you owe ${rs(iOwe)}</p>` : ''}

  ${active.map(t => tripStrip(t)).join('')}

  <section class="block">
    <div class="block-head"><h2>Recent</h2>${recent.length ? '<a class="link" href="#timeline">See all</a>' : ''}</div>
    ${recent.length ? `<div class="list">${recent.map(flowRow).join('')}</div>` :
      emptyState('No entries yet', 'Tap <b>+</b> to record money coming in or going out. You can pick any date, so older entries are fine too.')}
  </section>`;
}

function tripStrip(t) {
  if (t.kind === 'group') {
    const s = S.tripSummary(t);
    return `<a class="strip" href="#trip/${t.id}">
      <span class="strip-ic">${icon('trips')}</span>
      <span class="strip-main"><span class="strip-title">${esc(t.name)}</span><span class="strip-sub">Trip wallet · ${t.members.length + 1} people</span></span>
      <span class="strip-num">${rs(s.wallet)}</span></a>`;
  }
  const spent = S.soloTripTxns(t).reduce((a, x) => a + x.amount, 0);
  return `<a class="strip" href="#trip/${t.id}">
    <span class="strip-ic">${icon('trips')}</span>
    <span class="strip-main"><span class="strip-title">${esc(t.name)}</span><span class="strip-sub">${dateRange(t.start, t.end)}</span></span>
    <span class="strip-num">${rs(spent)} spent</span></a>`;
}

/* ============ TIMELINE ============ */

function viewTimeline() {
  const all = S.flows().filter(f => !f.hidden);
  const months = [...new Set(all.map(f => f.date.slice(0, 7)))];
  const filt = { all: () => true, in: f => f.kind === 'in', out: f => f.kind === 'out', debt: f => f.kind === 'debt', trip: f => f.kind === 'trip' };
  const list = all.filter(filt[ui.tlFilter]).filter(f => ui.tlMonth === 'all' || f.date.startsWith(ui.tlMonth));
  const groups = new Map();
  for (const f of list) { if (!groups.has(f.date)) groups.set(f.date, []); groups.get(f.date).push(f); }
  const chip = (v, l) => `<button class="fchip" aria-pressed="${ui.tlFilter === v}" data-act="tlFilter" data-v="${v}">${l}</button>`;
  const totalIn = list.reduce((a, f) => a + Math.max(0, f.cash), 0);
  const totalOut = list.reduce((a, f) => a + Math.max(0, -f.cash), 0);

  return `
  ${header('Timeline')}
  <div class="filters">
    <div class="fchips">${chip('all', 'All')}${chip('in', 'In')}${chip('out', 'Out')}${chip('debt', 'Debts')}${chip('trip', 'Trips')}</div>
    <label class="select"><span class="sr">Month</span>
      <select data-change="tlMonth">
        <option value="all">All time</option>
        ${months.map(m => `<option value="${m}" ${ui.tlMonth === m ? 'selected' : ''}>${monthName(m)}</option>`).join('')}
      </select>
    </label>
  </div>
  ${list.length ? `<p class="tl-sum"><span>${list.length} entr${list.length === 1 ? 'y' : 'ies'}</span><span class="pos">+${num(totalIn)}</span><span class="neg">−${num(totalOut)}</span></p>` : ''}
  ${list.length ? [...groups.entries()].map(([date, items]) => {
    const net = items.reduce((a, f) => a + f.cash, 0);
    const trips = S.tripForDate(date);
    return `<section class="day">
      <div class="day-head">
        <span class="day-label">${dayLabel(date)}</span>
        ${trips.map(t => `<a class="trip-tag" href="#trip/${t.id}">${icon('trips')}${esc(t.name)}</a>`).join('')}
        <span class="day-net ${amtClass(net)}">${rsSigned(net)}</span>
      </div>
      <div class="list">${items.map(flowRow).join('')}</div>
    </section>`;
  }).join('') : emptyState('Nothing here', all.length ? 'No entries match this filter.' : 'Entries you add will show up here, grouped by day.')}`;
}

/* ============ FRIENDS ============ */

function viewFriends() {
  const people = S.peopleSummary();
  const { owedToMe, iOwe } = S.debtTotals();
  return `
  ${header('Friends', `<button class="icon-btn" data-act="newPerson" aria-label="Add friend">${icon('userPlus')}</button>`)}
  <section class="jewels">
    <div class="jewel j-in"><span class="j-label">They owe you</span><span class="j-num">${rs(owedToMe)}</span></div>
    <div class="jewel j-out"><span class="j-label">You owe them</span><span class="j-num">${rs(iOwe)}</span></div>
  </section>
  <div class="btn-row">
    <button class="btn" data-act="debtForm" data-kind="lent">${icon('out')} I lent money</button>
    <button class="btn" data-act="debtForm" data-kind="borrowed">${icon('in')} I borrowed</button>
  </div>
  <section class="block">
    ${people.length ? `<div class="list">${people.map(p => `
      <a class="row person st-${p.status}" href="#person/${p.id}">
        <span class="avatar">${esc(p.name.slice(0, 1).toUpperCase())}</span>
        <span class="row-main"><span class="row-title">${esc(p.name)}</span>
          <span class="row-sub">${p.status === 'settled' ? 'All settled' : p.status === 'new' ? 'No history yet' : p.net > 0 ? 'Owes you' : 'You owe'}${p.status === 'partial' ? ' · partly paid' : ''}</span>
          <span class="state-line" aria-hidden="true"></span></span>
        <span class="row-amt ${p.status === 'settled' || p.status === 'new' ? 'zero' : p.net > 0 ? 'pos' : 'owe'}">${p.status === 'settled' || p.status === 'new' ? '0' : num(Math.abs(p.net))}</span>
      </a>`).join('')}</div>`
      : emptyState('No friends added', 'Add the people you lend to, borrow from or go on trips with.', `<button class="btn primary" data-act="newPerson">${icon('userPlus')} Add a friend</button>`)}
  </section>
  <p class="legend-note"><span class="lg"><span class="lk solid"></span>nothing paid back yet</span><span class="lg"><span class="lk dashed"></span>partly paid</span><span class="lg"><span class="lk struck">Struck name</span>settled</span></p>`;
}

function viewPerson(id) {
  const p = S.findPerson(id);
  if (!p) return header('Friend', '', '#friends') + emptyState('Not found', 'This person was removed.');
  const L = S.personLedger(id);
  const owes = L.net > 0.004, owe = L.net < -0.004;
  return `
  ${header(p.name, `<button class="icon-btn" data-act="editPerson" data-id="${id}" aria-label="Edit">${icon('edit')}</button>`, '#friends')}
  <section class="person-hero ${owes ? 'is-pos' : owe ? 'is-neg' : ''}">
    <p class="ph-label">${owes ? `${esc(p.name)} owes you` : owe ? `You owe ${esc(p.name)}` : 'All settled'}</p>
    <p class="ph-num">${rs(L.net)}</p>
    ${(owes || owe) ? `<button class="btn primary" data-act="settle" data-id="${id}">${icon('check')} Settle ${rs(L.net)}</button>` : ''}
  </section>
  <div class="btn-grid">
    <button class="btn" data-act="debtForm" data-kind="lent" data-person="${id}">${icon('out')} Lent</button>
    <button class="btn" data-act="debtForm" data-kind="borrowed" data-person="${id}">${icon('in')} Borrowed</button>
    <button class="btn" data-act="debtForm" data-kind="got_back" data-person="${id}">${icon('in')} Got back</button>
    <button class="btn" data-act="debtForm" data-kind="paid_back" data-person="${id}">${icon('out')} Paid back</button>
  </div>
  <section class="block">
    <div class="block-head"><h2>History</h2></div>
    ${L.rows.length ? `<div class="list">${L.rows.map(r => `
      <button class="row" data-act="openPersonRow" data-src="${r.src}" data-id="${r.id}" data-trip="${r.tripId || ''}">
        <span class="row-main"><span class="row-title">${esc(r.title)}</span><span class="row-sub">${shortDate(r.date)}${r.note ? ' · ' + esc(r.note) : ''}</span></span>
        <span class="row-amt ${amtClass(r.net)}">${rsSigned(r.net)}</span>
      </button>`).join('')}</div>
      <p class="hint">+ means ${esc(p.name)} owes you more, − means you owe them more.</p>` : emptyState('No history', `Record money you lend to or borrow from ${esc(p.name)}.`)}
  </section>`;
}

/* ============ TRIPS ============ */

function viewTrips() {
  const trips = [...S.getState().trips].sort((a, b) => b.start.localeCompare(a.start));
  const active = trips.filter(t => t.status !== 'ended');
  const ended = trips.filter(t => t.status === 'ended');
  const card = t => {
    const s = t.kind === 'group' ? S.tripSummary(t) : null;
    const spent = s ? s.spent : S.soloTripTxns(t).reduce((a, x) => a + x.amount, 0);
    return `<a class="trip-card ${t.status === 'ended' ? 'ended' : ''}" href="#trip/${t.id}">
      <span class="tc-top"><span class="tc-name">${esc(t.name)}</span><span class="badge">${t.kind === 'group' ? 'Group wallet' : 'Dates only'}</span></span>
      <span class="tc-sub">${dateRange(t.start, t.end || t.endDate)}${t.kind === 'group' ? ` · ${t.members.length + 1} people` : ''}</span>
      <span class="tc-nums"><span><small>Spent</small>${rs(spent)}</span>${s && t.status !== 'ended' ? `<span><small>In wallet</small>${rs(s.wallet)}</span>` : ''}</span>
    </a>`;
  };
  return `
  ${header('Trips', `<button class="icon-btn" data-act="tripForm" aria-label="New trip">${icon('plus')}</button>`)}
  ${trips.length ? `
    ${active.length ? `<section class="block"><div class="block-head"><h2>Active</h2></div><div class="cards">${active.map(card).join('')}</div></section>` : ''}
    ${ended.length ? `<section class="block"><div class="block-head"><h2>Past trips</h2></div><div class="cards">${ended.map(card).join('')}</div></section>` : ''}`
    : emptyState('No trips yet', 'A <b>group wallet</b> trip holds everyone\'s money while you manage it. A <b>dates only</b> trip just groups your own spending, like “Murree, 12–14 Oct”.', `<button class="btn primary" data-act="tripForm">${icon('plus')} New trip</button>`)}`;
}

function viewTrip(id) {
  const t = S.findTrip(id);
  if (!t) return header('Trip', '', '#trips') + emptyState('Not found', 'This trip was deleted.');
  const edit = `<button class="icon-btn" data-act="tripForm" data-id="${id}" aria-label="Edit trip">${icon('edit')}</button>`;
  return t.kind === 'group' ? groupTrip(t, edit) : soloTrip(t, edit);
}

function groupTrip(t, edit) {
  const s = S.tripSummary(t);
  const ended = t.status === 'ended';
  const memberNames = ['You', ...t.members.map(S.personName)];
  const exp = [...t.expenses].sort((a, b) => b.date.localeCompare(a.date) || (b.created || 0) - (a.created || 0));
  const deps = [...t.deposits].sort((a, b) => b.date.localeCompare(a.date));
  return `
  ${header(t.name, edit, '#trips')}
  <p class="trip-meta">${dateRange(t.start, t.end || t.endDate)} · ${memberNames.map(esc).join(', ')}</p>
  <section class="wallet ${ended ? 'is-ended' : ''}">
    <div class="frame">
      <p class="balance-label">${ended ? 'Trip ended' : 'Trip wallet'}</p>
      <p class="balance-num"><span class="cur">Rs</span>${num(s.wallet)}</p>
      <p class="balance-sub">${rs(s.deposited)} put in · ${rs(s.spent)} spent${s.outOfPocket ? ` · ${rs(s.outOfPocket)} paid from pockets` : ''}</p>
    </div>
    <div class="jhalar" aria-hidden="true"></div>
  </section>
  ${ended ? '' : `<div class="btn-grid">
    <button class="btn primary" data-act="expenseForm" data-trip="${t.id}">${icon('out')} Add expense</button>
    <button class="btn" data-act="depositForm" data-trip="${t.id}">${icon('in')} Add money</button>
    <button class="btn" data-act="membersForm" data-trip="${t.id}">${icon('userPlus')} People</button>
    <button class="btn" data-act="endTrip" data-trip="${t.id}">${icon('flag')} End trip</button>
  </div>`}

  ${s.owes.length ? `<section class="block">
    <div class="block-head"><h2>Settle up</h2></div>
    <div class="list">${s.owes.map(o => `<div class="row static">
      <span class="row-main"><span class="row-title">${esc(S.personName(o.from))} ${o.from === 'me' ? 'owe' : 'owes'} ${o.to === 'me' ? 'you' : esc(S.personName(o.to))}</span>
      <span class="row-sub">${o.from === 'me' || o.to === 'me' ? 'Also shown on the Friends page' : 'Between them, not counted for you'}</span></span>
      <span class="row-amt ${o.to === 'me' ? 'pos' : o.from === 'me' ? 'owe' : 'zero'}">${num(o.amount)}</span></div>`).join('')}</div>
    <p class="hint">From expenses someone paid out of their own pocket and split.</p>
  </section>` : ''}

  <section class="block">
    <div class="block-head"><h2>Expenses</h2><span class="muted">${rs(s.spent)}</span></div>
    ${exp.length ? `<div class="list">${exp.map(e => {
      let sub = `${shortDate(e.date)} · ${esc(e.category)}`;
      if (e.paidBy && e.paidAmount) {
        sub += ` · ${esc(S.personName(e.paidBy))} paid ${e.fromWallet ? rs(e.paidAmount) : ''}`.trimEnd();
        sub += e.split === 'shared' ? ', split' : ', covered it';
      }
      return `<button class="row" data-act="expenseForm" data-trip="${t.id}" data-id="${e.id}" ${ended ? 'data-locked="1"' : ''}>
        <span class="row-ic k-out">${icon('out')}</span>
        <span class="row-main"><span class="row-title">${esc(e.title || e.category)}</span><span class="row-sub wrap">${sub}</span></span>
        <span class="row-amt">${num(e.amount)}</span></button>`;
    }).join('')}</div>` : emptyState('No expenses yet', 'Add hotel, food, fuel… It comes out of the trip wallet. If the wallet runs short, you\'ll be asked who paid.')}
  </section>

  <section class="block">
    <div class="block-head"><h2>Money put in</h2><span class="muted">${rs(s.deposited)}</span></div>
    ${s.byFrom.length ? `<div class="chips-static">${s.byFrom.map(b => `<span class="pill">${esc(b.label)}${b.sponsor ? ' <small>sponsor</small>' : ''} <b>${num(b.amount)}</b></span>`).join('')}</div>
      <div class="list">${deps.map(d => `<button class="row" data-act="depositForm" data-trip="${t.id}" data-id="${d.id}" ${ended ? 'data-locked="1"' : ''}>
        <span class="row-ic k-in">${icon('in')}</span>
        <span class="row-main"><span class="row-title">${esc(d.from === 'sponsor' ? d.sponsor : S.personName(d.from))}</span><span class="row-sub">${shortDate(d.date)}${d.from === 'me' ? ' · from your balance' : ''}${d.note ? ' · ' + esc(d.note) : ''}</span></span>
        <span class="row-amt pos">+${num(d.amount)}</span></button>`).join('')}</div>`
      : emptyState('Wallet is empty', 'Add the money you and your friends put in. Your share comes out of your balance; theirs doesn\'t.')}
  </section>

  ${ended ? `<section class="block">
    <div class="block-head"><h2>Leftover handed out</h2></div>
    ${t.payouts.filter(p => p.amount > 0).length ? `<div class="list">${t.payouts.filter(p => p.amount > 0).map(p => `<div class="row static"><span class="row-main"><span class="row-title">${esc(S.personName(p.to))}</span><span class="row-sub">${p.to === 'me' ? 'Back in your balance' : 'Given to them'}</span></span><span class="row-amt">${num(p.amount)}</span></div>`).join('')}</div>` : '<p class="hint">Nothing was left over.</p>'}
    <button class="btn" data-act="reopenTrip" data-trip="${t.id}">Reopen trip</button>
  </section>` : ''}`;
}

function soloTrip(t, edit) {
  const end = t.end || S.today();
  const inRange = S.getState().txns.filter(x => x.type === 'out' && x.date >= t.start && x.date <= end)
    .sort((a, b) => b.date.localeCompare(a.date));
  const used = inRange.filter(x => !t.excluded.includes(x.id));
  const total = used.reduce((a, x) => a + x.amount, 0);
  const cats = new Map();
  used.forEach(x => cats.set(x.category || 'Other', (cats.get(x.category || 'Other') || 0) + x.amount));
  const catList = [...cats.entries()].sort((a, b) => b[1] - a[1]);
  const days = Math.round((S.parseISO(end) - S.parseISO(t.start)) / 86400000) + 1;
  return `
  ${header(t.name, edit, '#trips')}
  <p class="trip-meta">${dateRange(t.start, t.end)} · ${days} day${days > 1 ? 's' : ''}</p>
  <section class="wallet">
    <div class="frame">
      <p class="balance-label">Spent on this trip</p>
      <p class="balance-num"><span class="cur">Rs</span>${num(total)}</p>
      <p class="balance-sub">${rs(Math.round(total / Math.max(1, days)))} a day · ${used.length} entr${used.length === 1 ? 'y' : 'ies'}</p>
    </div>
    <div class="jhalar" aria-hidden="true"></div>
  </section>
  ${catList.length ? `<section class="block"><div class="block-head"><h2>By category</h2></div>${hbars(catList)}</section>` : ''}
  <section class="block">
    <div class="block-head"><h2>Entries in these dates</h2></div>
    ${inRange.length ? `<div class="list">${inRange.map(x => {
      const off = t.excluded.includes(x.id);
      return `<div class="row toggle-row ${off ? 'off' : ''}">
        <span class="row-main"><span class="row-title">${esc(x.party || x.category)}</span><span class="row-sub">${shortDate(x.date)} · ${esc(x.category)}</span></span>
        <span class="row-amt">${num(x.amount)}</span>
        <button class="mini" data-act="toggleExclude" data-trip="${t.id}" data-id="${x.id}" aria-pressed="${!off}">${off ? 'Add back' : 'Not trip'}</button>
      </div>`;
    }).join('')}</div><p class="hint">Every “money out” entry between these dates counts. Tap “Not trip” to leave one out.</p>`
      : emptyState('Nothing spent in these dates', 'Add entries normally with + and pick dates inside the trip. They\'ll show up here.')}
  </section>`;
}

/* ============ STATS ============ */

function viewStats() {
  const m = S.monthStats(ui.statY, ui.statM);
  const L = S.lifetimeStats();
  const now = new Date();
  const atNow = ui.statY === now.getFullYear() && ui.statM === now.getMonth();
  const sel = ui.statDay != null && ui.statDay < m.days ? ui.statDay : null;

  return `
  ${header('Stats')}
  <div class="month-switch">
    <button class="icon-btn" data-act="statMonth" data-d="-1" aria-label="Previous month">${icon('left')}</button>
    <span class="ms-label">${monthName(m.key)}</span>
    <button class="icon-btn" data-act="statMonth" data-d="1" aria-label="Next month" ${atNow ? 'disabled' : ''}>${icon('right')}</button>
  </div>

  <section class="figures">
    <div class="fig"><span class="fig-l">Spent</span><span class="fig-n">${rs(m.spend)}</span></div>
    <div class="fig"><span class="fig-l">Daily average</span><span class="fig-n">${rs(Math.round(m.avg))}</span><span class="fig-s">${m.elapsed ? `over ${m.elapsed} day${m.elapsed > 1 ? 's' : ''}` : '—'}</span></div>
    <div class="fig"><span class="fig-l">${m.isCurrent ? 'On track for' : 'Came in'}</span><span class="fig-n">${rs(Math.round(m.isCurrent ? m.projected : m.income))}</span><span class="fig-s">${m.isCurrent ? 'by month end' : 'income'}</span></div>
    <div class="fig"><span class="fig-l">Biggest day</span><span class="fig-n">${m.maxDay >= 0 ? rs(m.maxVal) : '—'}</span><span class="fig-s">${m.maxDay >= 0 ? shortDate(`${m.key}-${String(m.maxDay + 1).padStart(2, '0')}`) : ''}</span></div>
  </section>

  <section class="block">
    <div class="block-head"><h2>Day by day</h2></div>
    ${calendar(m, sel)}
    <p class="cal-read" aria-live="polite">${sel != null ? dayReadout(m, sel) : 'Tap a day to see what you spent.'}</p>
    <p class="legend-note"><span class="lg"><span class="dot-k big"></span>above your daily average</span><span class="lg"><span class="dot-k hollow"></span>below it</span><span class="lg">dot size = amount</span></p>
  </section>

  ${m.categories.length ? `<section class="block"><div class="block-head"><h2>Where it went</h2></div>${hbars(m.categories)}</section>` : ''}

  <h2 class="section-title">All time</h2>
  ${L.first ? `
  <section class="figures">
    <div class="fig"><span class="fig-l">Average a day</span><span class="fig-n">${rs(Math.round(L.perDay))}</span><span class="fig-s">since ${shortDate(L.first)}</span></div>
    <div class="fig"><span class="fig-l">Average a month</span><span class="fig-n">${rs(Math.round(L.perMonth))}</span><span class="fig-s">${L.months.length} month${L.months.length > 1 ? 's' : ''}</span></div>
    <div class="fig"><span class="fig-l">Biggest month</span><span class="fig-n">${L.highest ? rs(L.highest.spend) : '—'}</span><span class="fig-s">${L.highest ? monthName(L.highest.key) : ''}</span></div>
    <div class="fig"><span class="fig-l">Lightest month</span><span class="fig-n">${L.lowest ? rs(L.lowest.spend) : '—'}</span><span class="fig-s">${L.lowest ? monthName(L.lowest.key) : 'needs 2 months'}</span></div>
    <div class="fig"><span class="fig-l">Total spent</span><span class="fig-n">${rs(L.spend)}</span></div>
    <div class="fig"><span class="fig-l">Total came in</span><span class="fig-n">${rs(L.income)}</span></div>
  </section>

  <section class="block">
    <div class="block-head"><h2>Spending by month</h2></div>
    ${monthChart(L)}
    <details class="table-view">
      <summary>Show as table</summary>
      <table><thead><tr><th>Month</th><th>In</th><th>Out</th><th>Net</th></tr></thead>
      <tbody>${[...L.months].reverse().map(x => `<tr><td>${monthName(x.key, false)}</td><td>${num(x.income)}</td><td>${num(x.spend)}</td><td class="${amtClass(x.income - x.spend)}">${rsSigned(x.income - x.spend)}</td></tr>`).join('')}</tbody></table>
    </details>
  </section>

  ${L.categories.length ? `<section class="block"><div class="block-head"><h2>Top categories</h2></div>${hbars(L.categories.slice(0, 8))}</section>` : ''}
  ${L.sources.length ? `<section class="block"><div class="block-head"><h2>Where money comes from</h2></div>${hbars(L.sources.slice(0, 6), 'in')}</section>` : ''}
  ${L.places.length ? `<section class="block"><div class="block-head"><h2>Where money goes</h2></div>${hbars(L.places, 'out')}</section>` : ''}
  ` : emptyState('No history yet', 'Once you add entries, you\'ll see your biggest months, your lifetime average and more here.')}`;
}

function dayReadout(m, i) {
  const d = m.daily[i];
  const date = `${m.key}-${String(i + 1).padStart(2, '0')}`;
  if (!d.spend && !d.income) return `<b>${dayLabel(date)}</b> · nothing recorded`;
  const vs = m.avg > 0 && d.spend > 0 ? ` · ${d.spend > m.avg ? `${rs(Math.round(d.spend - m.avg))} above` : `${rs(Math.round(m.avg - d.spend))} below`} average` : '';
  return `<b>${dayLabel(date)}</b> · spent ${rs(d.spend)}${d.income ? ` · got ${rs(d.income)}` : ''}${vs} <a class="link" href="#timeline" data-act="jumpMonth" data-m="${m.key}">See entries</a>`;
}

function calendar(m, sel) {
  const [y, mo] = m.key.split('-').map(Number);
  const firstDow = (new Date(y, mo - 1, 1).getDay() + 6) % 7; // Monday first
  const max = Math.max(...m.daily.map(d => d.spend), 1);
  const today = S.today();
  let cells = '';
  for (let i = 0; i < firstDow; i++) cells += '<span class="cal-cell blank"></span>';
  m.daily.forEach((d, i) => {
    const date = `${m.key}-${String(i + 1).padStart(2, '0')}`;
    const future = date > today;
    const size = d.spend > 0 ? Math.round(6 + 22 * Math.sqrt(d.spend / max)) : 0;
    const above = d.spend > m.avg && m.avg > 0;
    cells += `<button class="cal-cell ${future ? 'future' : ''} ${date === today ? 'is-today' : ''}" data-act="calDay" data-i="${i}" aria-pressed="${sel === i}"
      aria-label="${dayLabel(date)}: ${d.spend > 0 ? 'spent ' + rs(d.spend) : 'nothing spent'}" ${future ? 'disabled' : ''}>
      <span class="cal-n">${i + 1}</span>
      ${size ? `<span class="cal-dot ${above ? 'above' : 'below'}" style="--s:${size}px"></span>` : ''}
    </button>`;
  });
  return `<div class="cal"><div class="cal-head">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(d => `<span>${d}</span>`).join('')}</div><div class="cal-grid">${cells}</div></div>`;
}

function hbars(entries, tone = 'out') {
  const max = Math.max(...entries.map(e => e[1]), 1);
  const total = entries.reduce((a, e) => a + e[1], 0);
  return `<ul class="hbars">${entries.map(([k, v]) => `
    <li><span class="hb-top"><span class="hb-k">${esc(k)}</span><span class="hb-v">${num(v)} <small>${Math.round(v / total * 100)}%</small></span></span>
    <span class="hb-track"><span class="hb-bar t-${tone}" style="width:${Math.max(1.5, v / max * 100)}%"></span></span></li>`).join('')}</ul>`;
}

function monthChart(L) {
  const months = L.months.slice(-12);
  const W = 340, H = 170, padL = 4, padR = 4, padT = 18, padB = 22;
  const max = Math.max(...months.map(m => m.spend), 1);
  const nice = niceMax(max);
  const n = months.length;
  const slot = (W - padL - padR) / Math.max(n, 6);
  const bw = Math.min(26, slot - 6);
  const y = v => padT + (H - padT - padB) * (1 - v / nice);
  const avgY = y(L.perMonth);
  const hi = L.highest?.key;
  const bars = months.map((m, i) => {
    const x = padL + slot * i + (slot - bw) / 2;
    const h = H - padB - y(m.spend);
    const r = Math.min(4, h);
    const top = y(m.spend);
    const path = m.spend > 0
      ? `M${x},${H - padB} V${top + r} Q${x},${top} ${x + r},${top} H${x + bw - r} Q${x + bw},${top} ${x + bw},${top + r} V${H - padB} Z` : '';
    return `<g class="mbar ${m.key === hi ? 'hi' : ''}" data-act="monthBar" data-k="${m.key}" tabindex="0" role="button" aria-label="${monthName(m.key)}: spent ${rs(m.spend)}">
      <rect x="${padL + slot * i}" y="0" width="${slot}" height="${H}" fill="transparent"/>
      ${path ? `<path d="${path}"/>` : ''}
      <text x="${x + bw / 2}" y="${H - 6}" text-anchor="middle" class="ax">${monthShort(m.key)}</text>
    </g>`;
  }).join('');
  const selKey = ui.monthSel && months.find(m => m.key === ui.monthSel) ? ui.monthSel : hi;
  const selM = months.find(m => m.key === selKey);
  return `<div class="chart">
    <p class="chart-read">${selM ? `<b>${monthName(selM.key)}</b> · spent ${rs(selM.spend)} · came in ${rs(selM.income)}${selM.key === hi ? ' · your biggest month' : ''}` : ''}</p>
    <svg viewBox="0 0 ${W} ${H}" class="mchart" role="img" aria-label="Spending per month, last ${n} months">
      <line x1="0" x2="${W}" y1="${H - padB}" y2="${H - padB}" class="base"/>
      <line x1="0" x2="${W}" y1="${y(nice / 2)}" y2="${y(nice / 2)}" class="grid"/>
      <text x="${W}" y="${y(nice / 2) - 4}" text-anchor="end" class="ax">${compact(nice / 2)}</text>
      <line x1="0" x2="${W}" y1="${y(nice)}" y2="${y(nice)}" class="grid"/>
      <text x="${W}" y="${y(nice) - 4}" text-anchor="end" class="ax">${compact(nice)}</text>
      ${bars}
      ${L.perMonth > 0 ? `<line x1="0" x2="${W}" y1="${avgY}" y2="${avgY}" class="avg"/><text x="2" y="${avgY - 4}" class="ax avg-t">avg ${compact(L.perMonth)}</text>` : ''}
    </svg>
  </div>`.replace(`data-k="${selKey}" tabindex`, `data-k="${selKey}" data-sel="1" tabindex`);
}

function niceMax(v) {
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  for (const f of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (f * p >= v) return f * p;
  return 10 * p;
}

/* ============ sheets ============ */

function openSheet(html, mount) {
  sheet.innerHTML = `<div class="sheet-in"><div class="grab" aria-hidden="true"></div>${html}</div>`;
  if (!sheet.open) sheet.showModal();
  sheet.classList.remove('closing');
  const form = sheet.querySelector('form');
  mount?.(sheet, form);
  const first = sheet.querySelector('[autofocus]');
  if (first) setTimeout(() => first.focus({ preventScroll: true }), 60);
}
function closeSheet() {
  if (!sheet.open) return;
  sheet.classList.add('closing');
  setTimeout(() => { sheet.close(); sheet.classList.remove('closing'); sheet.innerHTML = ''; }, 170);
}
sheet.addEventListener('click', e => { if (e.target === sheet) closeSheet(); });
sheet.addEventListener('cancel', e => { e.preventDefault(); closeSheet(); });

const sheetHead = (title, sub = '') => `<div class="sh-head"><div><h3>${title}</h3>${sub ? `<p class="sh-sub">${sub}</p>` : ''}</div><button type="button" class="icon-btn" data-act="close" aria-label="Close">${icon('x')}</button></div>`;
const amountField = (value = '', label = 'Amount') => `<label class="amount"><span class="sr">${label}</span><span class="cur">Rs</span><input name="amount" inputmode="decimal" autocomplete="off" placeholder="0" value="${value === '' ? '' : value}" autofocus required></label>`;
const field = (label, input, extra = '') => `<label class="field ${extra}"><span class="lbl">${label}</span>${input}</label>`;
const chips = (name, options, selected, type = 'radio') => `<div class="chips">${options.map(o => {
  const [v, l] = Array.isArray(o) ? o : [o, o];
  const on = Array.isArray(selected) ? selected.includes(v) : selected === v;
  return `<label class="chip"><input type="${type}" name="${name}" value="${esc(v)}" ${on ? 'checked' : ''}><span>${esc(l)}</span></label>`;
}).join('')}</div>`;
const delBtn = () => `<button type="button" class="btn danger" data-act="armDelete">${icon('trash')} Delete</button>`;
const errBox = () => `<p class="form-err" role="alert" hidden></p>`;
function showErr(form, msg) { const e = form.querySelector('.form-err'); e.textContent = msg; e.hidden = false; }

function armDelete(btn, onDelete) {
  if (btn.dataset.armed) { onDelete(); return; }
  btn.dataset.armed = '1';
  btn.innerHTML = `${icon('trash')} Tap again to delete`;
  setTimeout(() => { if (btn.isConnected) { delete btn.dataset.armed; btn.innerHTML = `${icon('trash')} Delete`; } }, 3000);
}

/* ---- transaction ---- */

function txnForm(existing, preset = {}) {
  const t = existing || { type: preset.type || 'out', amount: '', party: '', category: '', date: S.today(), note: '', splits: [] };
  const people = S.getState().people;
  openSheet(`
    <form class="form" novalidate>
      ${sheetHead(existing ? 'Edit entry' : 'New entry')}
      <div class="seg" role="radiogroup" aria-label="Type">
        <label><input type="radio" name="type" value="out" ${t.type === 'out' ? 'checked' : ''}><span>${icon('out')} Money out</span></label>
        <label><input type="radio" name="type" value="in" ${t.type === 'in' ? 'checked' : ''}><span>${icon('in')} Money in</span></label>
      </div>
      ${amountField(t.amount)}
      ${field(`<span data-lbl-out>Paid to / where</span><span data-lbl-in>Came from</span>`, `<input name="party" list="parties" value="${esc(t.party)}" placeholder="e.g. Daraz, Ammi, Office" autocomplete="off"><datalist id="parties"></datalist>`)}
      <div class="field"><span class="lbl">Category</span><div data-cats></div></div>
      <div class="grid2">
        ${field('Date', `<input type="date" name="date" value="${t.date}" max="2100-12-31" required>`)}
        ${field('Note', `<input name="note" value="${esc(t.note || '')}" placeholder="Optional">`)}
      </div>
      <div class="split-wrap" data-split>
        <label class="switch"><input type="checkbox" name="doSplit" ${t.splits?.length ? 'checked' : ''}><span class="sw"></span><span>Split with friends</span></label>
        <div class="split-body">
          ${people.length ? chips('splitWith', people.map(p => [p.id, p.name]), (t.splits || []).map(s => s.personId), 'checkbox') : ''}
          <input class="inline-new" name="splitNew" placeholder="${people.length ? 'Or type a new name' : 'Friend\'s name'}" autocomplete="off">
          <div class="shares" data-shares></div>
          <p class="hint" data-myshare></p>
        </div>
      </div>
      ${errBox()}
      <div class="actions">${existing ? delBtn() : ''}<button class="btn primary grow" type="submit">${icon('check')} Save</button></div>
    </form>`, (root, form) => {
    const cats = form.querySelector('[data-cats]');
    const shareState = new Map((t.splits || []).map(s => [s.personId, s.amount]));
    const touched = new Set(shareState.keys());
    const sync = () => {
      const type = form.type.value;
      form.classList.toggle('is-in', type === 'in');
      const cur = form.querySelector('input[name=category]:checked')?.value || t.category;
      const list = type === 'in' ? IN_CATS : OUT_CATS;
      cats.innerHTML = chips('category', list, list.includes(cur) ? cur : list[0]);
      form.querySelector('#parties').innerHTML = S.knownParties(type).map(p => `<option value="${esc(p)}">`).join('');
    };
    const renderShares = () => {
      const on = form.doSplit.checked && form.type.value === 'out';
      form.querySelector('[data-split]').classList.toggle('open', on);
      if (!on) return;
      const total = parseAmount(form.amount.value) || 0;
      const ids = [...form.querySelectorAll('input[name=splitWith]:checked')].map(i => i.value);
      const newName = form.splitNew.value.trim();
      const rows = ids.map(id => [id, S.personName(id)]);
      if (newName) rows.push(['new', newName]);
      const equal = rows.length ? Math.round(total / (rows.length + 1)) : 0;
      for (const [id] of rows) if (!touched.has(id)) shareState.set(id, equal);
      form.querySelector('[data-shares]').innerHTML = rows.map(([id, name]) => `
        <label class="share"><span>${esc(name)} owes</span><span class="share-in"><small>Rs</small><input data-share="${id}" inputmode="decimal" value="${shareState.get(id) ?? ''}"></span></label>`).join('');
      const others = rows.reduce((a, [id]) => a + (shareState.get(id) || 0), 0);
      form.querySelector('[data-myshare]').textContent = rows.length ? `Your share: ${rs(Math.max(0, total - others))}. Their part goes to the Friends page as money they owe you.` : 'Pick who to split with. Equal shares are filled in; change any amount.';
    };
    sync(); renderShares();
    form.addEventListener('change', e => {
      if (e.target.name === 'type') { sync(); renderShares(); }
      if (e.target.name === 'doSplit' || e.target.name === 'splitWith') renderShares();
    });
    form.addEventListener('input', e => {
      if (e.target.name === 'amount') {
        // re-split equally for rows the user has not edited by hand
        renderShares();
      }
      if (e.target.name === 'splitNew') renderShares();
      if (e.target.dataset.share) {
        touched.add(e.target.dataset.share);
        shareState.set(e.target.dataset.share, parseAmount(e.target.value) || 0);
        const total = parseAmount(form.amount.value) || 0;
        const others = [...form.querySelectorAll('[data-share]')].reduce((a, i) => a + (parseAmount(i.value) || 0), 0);
        form.querySelector('[data-myshare]').textContent = `Your share: ${rs(Math.max(0, total - others))}.`;
      }
    });
    form.addEventListener('submit', e => {
      e.preventDefault();
      const amount = parseAmount(form.amount.value);
      if (!(amount > 0)) return showErr(form, 'Enter an amount above zero.');
      if (!form.date.value) return showErr(form, 'Pick a date.');
      const type = form.type.value;
      let splits = [];
      if (type === 'out' && form.doSplit.checked) {
        for (const inp of form.querySelectorAll('[data-share]')) {
          const v = parseAmount(inp.value) || 0;
          if (v <= 0) continue;
          const pid = inp.dataset.share === 'new' ? S.addPerson(form.splitNew.value) : inp.dataset.share;
          splits.push({ personId: pid, amount: v });
        }
        const others = splits.reduce((a, s) => a + s.amount, 0);
        if (others > amount + 0.001) return showErr(form, 'Friends\' shares add up to more than the total.');
      }
      S.upsert('txns', {
        ...(existing ? { id: existing.id } : {}),
        type, amount, party: form.party.value.trim(),
        category: form.querySelector('input[name=category]:checked')?.value || 'Other',
        date: form.date.value, note: form.note.value.trim(), splits,
      });
      closeSheet(); toast(existing ? 'Entry updated' : 'Saved');
    });
    root.querySelector('[data-act=armDelete]')?.addEventListener('click', ev => armDelete(ev.currentTarget, () => { S.remove('txns', existing.id); closeSheet(); toast('Deleted'); }));
  });
}

/* ---- person & debts ---- */

function personPicker(selected) {
  const people = S.getState().people;
  return `<div class="field"><span class="lbl">Who</span>
    ${people.length ? chips('personId', people.map(p => [p.id, p.name]), selected || '') : ''}
    <input class="inline-new" name="newPerson" placeholder="${people.length ? 'Or type a new name' : 'Friend\'s name'}" autocomplete="off"></div>`;
}

const DEBT_HELP = {
  lent: 'You gave them money. It leaves your balance until they pay you back.',
  borrowed: 'They gave you money. It adds to your balance and you owe it back.',
  got_back: 'They paid you back. It returns to your balance.',
  paid_back: 'You paid them back. It leaves your balance.',
};

function debtForm(existing, preset = {}) {
  const d = existing || { kind: preset.kind || 'lent', personId: preset.person || '', amount: preset.amount || '', date: S.today(), note: '', cash: true };
  openSheet(`
    <form class="form" novalidate>
      ${sheetHead(existing ? 'Edit debt entry' : 'Friend money')}
      <div class="seg four" role="radiogroup" aria-label="What happened">
        ${[['lent', 'Lent'], ['borrowed', 'Borrowed'], ['got_back', 'Got back'], ['paid_back', 'Paid back']].map(([v, l]) => `<label><input type="radio" name="kind" value="${v}" ${d.kind === v ? 'checked' : ''}><span>${l}</span></label>`).join('')}
      </div>
      <p class="hint" data-help>${DEBT_HELP[d.kind]}</p>
      ${amountField(d.amount)}
      ${personPicker(d.personId)}
      <div class="grid2">
        ${field('Date', `<input type="date" name="date" value="${d.date}" required>`)}
        ${field('Note', `<input name="note" value="${esc(d.note || '')}" placeholder="Optional">`)}
      </div>
      <label class="switch"><input type="checkbox" name="cash" ${d.cash !== false ? 'checked' : ''}><span class="sw"></span><span>Money moved through my balance</span></label>
      <p class="hint">Turn off to only keep a record, for example a dinner bill you already entered.</p>
      ${errBox()}
      <div class="actions">${existing ? delBtn() : ''}<button class="btn primary grow" type="submit">${icon('check')} Save</button></div>
    </form>`, (root, form) => {
    form.addEventListener('change', e => { if (e.target.name === 'kind') form.querySelector('[data-help]').textContent = DEBT_HELP[e.target.value]; });
    form.addEventListener('submit', e => {
      e.preventDefault();
      const amount = parseAmount(form.amount.value);
      if (!(amount > 0)) return showErr(form, 'Enter an amount above zero.');
      let pid = form.newPerson.value.trim() ? S.addPerson(form.newPerson.value) : form.querySelector('input[name=personId]:checked')?.value;
      if (!pid) return showErr(form, 'Pick a friend or type a name.');
      S.upsert('debts', { ...(existing ? { id: existing.id } : {}), kind: form.kind.value, personId: pid, amount, date: form.date.value, note: form.note.value.trim(), cash: form.cash.checked });
      closeSheet(); toast('Saved');
    });
    root.querySelector('[data-act=armDelete]')?.addEventListener('click', ev => armDelete(ev.currentTarget, () => { S.remove('debts', existing.id); closeSheet(); toast('Deleted'); }));
  });
}

function personForm(existing) {
  openSheet(`
    <form class="form" novalidate>
      ${sheetHead(existing ? 'Edit friend' : 'Add a friend')}
      ${field('Name', `<input name="name" value="${esc(existing?.name || '')}" placeholder="e.g. Ali" autofocus required autocomplete="off">`)}
      ${existing ? '<p class="hint">Deleting a friend keeps their past entries, shown as “Removed person”.</p>' : ''}
      ${errBox()}
      <div class="actions">${existing ? delBtn() : ''}<button class="btn primary grow" type="submit">${icon('check')} Save</button></div>
    </form>`, (root, form) => {
    form.addEventListener('submit', e => {
      e.preventDefault();
      const name = form.name.value.trim();
      if (!name) return showErr(form, 'Type a name.');
      if (existing) S.upsert('people', { id: existing.id, name }); else S.addPerson(name);
      closeSheet(); toast('Saved');
    });
    root.querySelector('[data-act=armDelete]')?.addEventListener('click', ev => armDelete(ev.currentTarget, () => { S.remove('people', existing.id); closeSheet(); location.hash = '#friends'; toast('Removed'); }));
  });
}

/* ---- trips ---- */

function tripForm(existing) {
  const t = existing || { name: '', kind: 'group', start: S.today(), end: '', members: [] };
  const people = S.getState().people;
  openSheet(`
    <form class="form" novalidate>
      ${sheetHead(existing ? 'Edit trip' : 'New trip')}
      ${field('Trip name', `<input name="name" value="${esc(t.name)}" placeholder="e.g. Murree trip" autofocus required autocomplete="off">`)}
      ${existing ? '' : `<div class="seg" role="radiogroup" aria-label="Kind">
        <label><input type="radio" name="kind" value="group" ${t.kind === 'group' ? 'checked' : ''}><span>${icon('wallet')} Group wallet</span></label>
        <label><input type="radio" name="kind" value="solo" ${t.kind === 'solo' ? 'checked' : ''}><span>${icon('trips')} Dates only</span></label>
      </div>
      <p class="hint" data-kindhelp></p>`}
      <div class="grid2">
        ${field('Starts', `<input type="date" name="start" value="${t.start}" required>`)}
        ${field('Ends', `<input type="date" name="end" value="${t.end || ''}">`)}
      </div>
      <div class="field" data-members><span class="lbl">Who's going (besides you)</span>
        ${people.length ? chips('members', people.map(p => [p.id, p.name]), t.members, 'checkbox') : ''}
        <input class="inline-new" name="newMembers" placeholder="New names, separated by commas" autocomplete="off">
      </div>
      ${errBox()}
      <div class="actions">${existing ? delBtn() : ''}<button class="btn primary grow" type="submit">${icon('check')} ${existing ? 'Save' : 'Create trip'}</button></div>
    </form>`, (root, form) => {
    const sync = () => {
      const kind = existing ? t.kind : form.kind.value;
      root.querySelector('[data-members]').hidden = kind !== 'group';
      const h = root.querySelector('[data-kindhelp]');
      if (h) h.textContent = kind === 'group'
        ? 'You hold everyone\'s money. Track deposits, expenses, who paid extra, and split the leftover at the end.'
        : 'Just a label for your own spending between two dates, like a weekend away.';
    };
    sync();
    form.addEventListener('change', e => { if (e.target.name === 'kind') sync(); });
    form.addEventListener('submit', e => {
      e.preventDefault();
      const name = form.name.value.trim();
      if (!name) return showErr(form, 'Give the trip a name.');
      if (!form.start.value) return showErr(form, 'Pick a start date.');
      if (form.end.value && form.end.value < form.start.value) return showErr(form, 'The end date is before the start date.');
      const kind = existing ? t.kind : form.kind.value;
      let members = [...form.querySelectorAll('input[name=members]:checked')].map(i => i.value);
      form.newMembers.value.split(',').map(s => s.trim()).filter(Boolean).forEach(n => members.push(S.addPerson(n)));
      members = [...new Set(members)];
      const data = { name, start: form.start.value, end: form.end.value || '', members: kind === 'group' ? members : [] };
      if (existing) { S.upsert('trips', { id: existing.id, ...data }); closeSheet(); toast('Trip updated'); return; }
      const id = S.uid();
      S.getState().trips.push({ id, created: Date.now(), kind, status: 'active', deposits: [], expenses: [], payouts: [], excluded: [], ...data });
      S.commit();
      closeSheet();
      location.hash = `#trip/${id}`;
    });
    root.querySelector('[data-act=armDelete]')?.addEventListener('click', ev => armDelete(ev.currentTarget, () => {
      S.remove('trips', existing.id); closeSheet(); location.hash = '#trips'; toast('Trip deleted');
    }));
  });
}

function depositForm(tripId, existing) {
  const t = S.findTrip(tripId);
  const d = existing || { from: 'me', sponsor: '', amount: '', date: S.today(), note: '' };
  const opts = [['me', 'You'], ...t.members.map(id => [id, S.personName(id)]), ['sponsor', 'Sponsor']];
  openSheet(`
    <form class="form" novalidate>
      ${sheetHead(existing ? 'Edit money put in' : 'Add money to trip', esc(t.name))}
      ${amountField(d.amount)}
      <div class="field"><span class="lbl">Who put it in</span>${chips('from', opts, d.from)}</div>
      <div data-sponsor>${field('Sponsor\'s name', `<input name="sponsor" value="${esc(d.sponsor || '')}" placeholder="e.g. Abbu" autocomplete="off">`)}</div>
      <p class="hint" data-help></p>
      <div class="grid2">
        ${field('Date', `<input type="date" name="date" value="${d.date}" required>`)}
        ${field('Note', `<input name="note" value="${esc(d.note || '')}" placeholder="Optional">`)}
      </div>
      ${errBox()}
      <div class="actions">${existing ? delBtn() : ''}<button class="btn primary grow" type="submit">${icon('check')} Save</button></div>
    </form>`, (root, form) => {
    const sync = () => {
      const f = form.querySelector('input[name=from]:checked')?.value;
      root.querySelector('[data-sponsor]').hidden = f !== 'sponsor';
      root.querySelector('[data-help]').textContent = f === 'me' ? 'Comes out of your balance and goes into the trip wallet.'
        : f === 'sponsor' ? 'Someone not on the trip. They won\'t share any overspend or get leftover money.'
          : 'Their money. It goes into the trip wallet and doesn\'t touch your balance.';
    };
    sync();
    form.addEventListener('change', sync);
    form.addEventListener('submit', e => {
      e.preventDefault();
      const amount = parseAmount(form.amount.value);
      if (!(amount > 0)) return showErr(form, 'Enter an amount above zero.');
      const from = form.querySelector('input[name=from]:checked')?.value;
      if (from === 'sponsor' && !form.sponsor.value.trim()) return showErr(form, 'Type the sponsor\'s name.');
      if (existing) {
        const s = S.tripSummary(t);
        if (s.wallet - existing.amount + amount < -0.001) return showErr(form, 'That would leave the wallet below zero, since some of this money was already spent.');
      }
      S.tripUpsert(tripId, 'deposits', { ...(existing ? { id: existing.id } : {}), from, sponsor: from === 'sponsor' ? form.sponsor.value.trim() : '', amount, date: form.date.value, note: form.note.value.trim() });
      closeSheet(); toast('Added to wallet');
    });
    root.querySelector('[data-act=armDelete]')?.addEventListener('click', ev => armDelete(ev.currentTarget, () => {
      const s = S.tripSummary(t);
      if (s.wallet - existing.amount < -0.001) { showErr(form, 'Can\'t delete: this money was already spent from the wallet. Remove some expenses first.'); return; }
      S.tripRemove(tripId, 'deposits', existing.id); closeSheet(); toast('Deleted');
    }));
  });
}

function expenseForm(tripId, existing) {
  const t = S.findTrip(tripId);
  const e0 = existing || { title: '', category: 'Food', amount: '', date: S.today(), note: '', source: 'wallet', paidBy: '', split: 'shared', shares: {} };
  const s = S.tripSummary(t);
  const walletAvail = round(s.wallet + (existing?.fromWallet || 0));
  const everyone = [['me', 'You'], ...t.members.map(id => [id, S.personName(id)])];
  const source0 = existing ? (existing.fromWallet > 0 ? 'wallet' : existing.paidBy) : 'wallet';
  const extraPayer0 = existing && existing.fromWallet > 0 ? existing.paidBy : '';
  const sharedWith0 = existing && existing.split === 'shared' ? Object.keys(existing.shares || {}) : everyone.map(e => e[0]);

  openSheet(`
    <form class="form" novalidate>
      ${sheetHead(existing ? 'Edit expense' : 'Trip expense', `${esc(t.name)} · wallet has ${rs(walletAvail)}`)}
      ${amountField(e0.amount)}
      <div class="grid2">
        ${field('What for', `<input name="title" value="${esc(e0.title || '')}" placeholder="e.g. Hotel" autocomplete="off">`)}
        ${field('Date', `<input type="date" name="date" value="${e0.date}" required>`)}
      </div>
      <div class="field"><span class="lbl">Category</span>${chips('category', TRIP_CATS, e0.category)}</div>
      <div class="field"><span class="lbl">${walletAvail > 0 ? 'Paid from' : 'Wallet is empty. Who paid?'}</span>${chips('source', [...(walletAvail > 0 || source0 === 'wallet' && existing ? [['wallet', 'Trip wallet']] : []), ...everyone], walletAvail > 0 || existing ? source0 : '')}</div>
      <div class="short" data-short hidden>
        <p class="short-msg" data-shortmsg></p>
        <div class="field"><span class="lbl" data-restlbl>Who paid the rest?</span>${chips('extraPayer', everyone, extraPayer0)}</div>
      </div>
      <div class="field split-mode" data-splitmode hidden>
        <span class="lbl" data-splitlbl>How should it be shared?</span>
        <div class="seg" role="radiogroup">
          <label><input type="radio" name="split" value="shared" ${e0.split !== 'covered' ? 'checked' : ''}><span>Split it</span></label>
          <label><input type="radio" name="split" value="covered" ${e0.split === 'covered' ? 'checked' : ''}><span data-coverlbl>They cover it</span></label>
        </div>
        <div data-sharebox>
          <span class="lbl">Shared by</span>
          ${chips('sharedWith', everyone, sharedWith0, 'checkbox')}
          <div class="shares" data-shares></div>
          <p class="hint" data-sharesum></p>
        </div>
      </div>
      ${field('Note', `<input name="note" value="${esc(e0.note || '')}" placeholder="Optional">`)}
      ${errBox()}
      <div class="actions">${existing ? delBtn() : ''}<button class="btn primary grow" type="submit">${icon('check')} Save</button></div>
    </form>`, (root, form) => {
    const shareState = new Map(Object.entries(existing?.shares || {}));
    const touched = new Set(existing?.split === 'shared' ? Object.keys(existing.shares || {}) : []);
    let lastPaid = existing?.paidAmount || 0;

    const calc = () => {
      const amount = parseAmount(form.amount.value) || 0;
      const source = form.querySelector('input[name=source]:checked')?.value || (walletAvail > 0 ? 'wallet' : '');
      let fromWallet = 0, paidBy = '', paidAmount = 0;
      if (source === 'wallet') {
        fromWallet = Math.min(amount, Math.max(0, walletAvail));
        paidAmount = round(amount - fromWallet);
        if (paidAmount > 0) paidBy = form.querySelector('input[name=extraPayer]:checked')?.value || '';
      } else if (source) { paidBy = source; paidAmount = amount; }
      return { amount, source, fromWallet, paidBy, paidAmount };
    };

    const sync = () => {
      const c = calc();
      const short = c.source === 'wallet' && c.paidAmount > 0;
      root.querySelector('[data-short]').hidden = !short;
      if (short) {
        root.querySelector('[data-shortmsg]').innerHTML = `The wallet only has <b>${rs(walletAvail)}</b>, so that comes out first.`;
        root.querySelector('[data-restlbl]').textContent = `Who paid the other ${rs(c.paidAmount)}?`;
      }
      const needsSplit = c.paidAmount > 0 && (c.paidBy || c.source !== 'wallet');
      root.querySelector('[data-splitmode]').hidden = !needsSplit;
      if (!needsSplit) return;
      const payerName = S.personName(c.paidBy);
      root.querySelector('[data-splitlbl]').textContent = `${payerName} paid ${rs(c.paidAmount)}. How should that be shared?`;
      root.querySelector('[data-coverlbl]').textContent = c.paidBy === 'me' ? 'I\'m covering it' : `${payerName} covers it`;
      const shared = form.querySelector('input[name=split]:checked')?.value === 'shared';
      root.querySelector('[data-sharebox]').hidden = !shared;
      if (!shared) return;
      if (Math.abs(c.paidAmount - lastPaid) > 0.001) { for (const k of [...touched]) touched.delete(k); lastPaid = c.paidAmount; }
      const ids = [...form.querySelectorAll('input[name=sharedWith]:checked')].map(i => i.value);
      const untouched = ids.filter(id => !touched.has(id)).sort((x, y) => (x === c.paidBy) - (y === c.paidBy));
      const fixed = ids.filter(id => touched.has(id)).reduce((a, id) => a + (shareState.get(id) || 0), 0);
      const each = untouched.length ? Math.floor((c.paidAmount - fixed) / untouched.length) : 0;
      untouched.forEach((id, i) => {
        const last = i === untouched.length - 1;
        shareState.set(id, last ? round(c.paidAmount - fixed - each * (untouched.length - 1)) : each);
      });
      root.querySelector('[data-shares]').innerHTML = ids.map(id => `
        <label class="share"><span>${esc(S.personName(id))}${id === c.paidBy ? ' <small>(paid)</small>' : ''}</span><span class="share-in"><small>Rs</small><input data-share="${id}" inputmode="decimal" value="${shareState.get(id) ?? 0}"></span></label>`).join('');
      updateSum();
    };
    const updateSum = () => {
      const c = calc();
      const tot = [...form.querySelectorAll('[data-share]')].reduce((a, i) => a + (parseAmount(i.value) || 0), 0);
      const diff = round(c.paidAmount - tot);
      const el = root.querySelector('[data-sharesum]');
      el.classList.toggle('bad', Math.abs(diff) > 0.009);
      el.textContent = Math.abs(diff) <= 0.009 ? `Shares add up to ${rs(c.paidAmount)}.` : diff > 0 ? `${rs(diff)} still to assign.` : `${rs(-diff)} too much.`;
    };
    sync();
    form.addEventListener('change', e => { if (['source', 'extraPayer', 'split', 'sharedWith'].includes(e.target.name)) { if (e.target.name === 'sharedWith') { for (const k of [...touched]) touched.delete(k); } sync(); } });
    form.addEventListener('input', e => {
      if (e.target.name === 'amount') sync();
      if (e.target.dataset.share) { touched.add(e.target.dataset.share); shareState.set(e.target.dataset.share, parseAmount(e.target.value) || 0); updateSum(); }
    });
    form.addEventListener('submit', ev => {
      ev.preventDefault();
      const c = calc();
      if (!(c.amount > 0)) return showErr(form, 'Enter an amount above zero.');
      if (!c.source) return showErr(form, 'Pick who paid.');
      if (c.paidAmount > 0 && !c.paidBy) return showErr(form, 'Pick who paid the part the wallet couldn\'t cover.');
      let split = 'none', shares = {};
      if (c.paidAmount > 0) {
        split = form.querySelector('input[name=split]:checked')?.value || 'shared';
        if (split === 'shared') {
          for (const inp of form.querySelectorAll('[data-share]')) { const v = parseAmount(inp.value) || 0; if (v > 0) shares[inp.dataset.share] = v; }
          const tot = Object.values(shares).reduce((a, v) => a + v, 0);
          if (Math.abs(tot - c.paidAmount) > 0.01) return showErr(form, `Shares must add up to ${rs(c.paidAmount)} (now ${rs(tot)}).`);
        }
      }
      S.tripUpsert(tripId, 'expenses', {
        ...(existing ? { id: existing.id } : {}),
        title: form.title.value.trim(), category: form.querySelector('input[name=category]:checked')?.value || 'Other',
        amount: c.amount, date: form.date.value, note: form.note.value.trim(),
        fromWallet: c.fromWallet, paidBy: c.paidBy, paidAmount: c.paidAmount, split, shares,
      });
      closeSheet(); toast(c.paidAmount > 0 && split === 'shared' ? 'Saved · debts updated' : 'Saved');
    });
    root.querySelector('[data-act=armDelete]')?.addEventListener('click', ev => armDelete(ev.currentTarget, () => { S.tripRemove(tripId, 'expenses', existing.id); closeSheet(); toast('Deleted'); }));
  });
}

const round = n => Math.round(n * 100) / 100;

function membersForm(tripId) {
  const t = S.findTrip(tripId);
  const people = S.getState().people;
  const locked = new Set();
  t.deposits.forEach(d => locked.add(d.from));
  t.expenses.forEach(e => { if (e.paidBy) locked.add(e.paidBy); Object.keys(e.shares || {}).forEach(k => locked.add(k)); });
  openSheet(`
    <form class="form" novalidate>
      ${sheetHead('People on this trip', esc(t.name))}
      <p class="hint">You're always on the trip. People with money or expenses on this trip can't be removed.</p>
      ${people.length ? `<div class="chips">${people.map(p => `<label class="chip"><input type="checkbox" name="members" value="${p.id}" ${t.members.includes(p.id) ? 'checked' : ''} ${t.members.includes(p.id) && locked.has(p.id) ? 'disabled' : ''}><span>${esc(p.name)}</span></label>`).join('')}</div>` : ''}
      ${field('Add new people', '<input name="newMembers" placeholder="Names, separated by commas" autocomplete="off">')}
      ${errBox()}
      <div class="actions"><button class="btn primary grow" type="submit">${icon('check')} Save</button></div>
    </form>`, (root, form) => {
    form.addEventListener('submit', e => {
      e.preventDefault();
      let members = [...form.querySelectorAll('input[name=members]')].filter(i => i.checked).map(i => i.value);
      form.newMembers.value.split(',').map(s => s.trim()).filter(Boolean).forEach(n => members.push(S.addPerson(n)));
      S.upsert('trips', { id: tripId, members: [...new Set(members)] });
      closeSheet(); toast('People updated');
    });
  });
}

function endTripForm(tripId) {
  const t = S.findTrip(tripId);
  const s = S.tripSummary(t);
  const everyone = [['me', 'You'], ...t.members.map(id => [id, S.personName(id)])];
  const left = s.wallet;
  openSheet(`
    <form class="form" novalidate>
      ${sheetHead('End trip', esc(t.name))}
      ${left > 0 ? `
        <p class="lead-line"><b>${rs(left)}</b> is left in the wallet. Who gets it?</p>
        <div class="btn-row"><button type="button" class="btn" data-fill="me">All to me</button><button type="button" class="btn" data-fill="equal">Split equally</button></div>
        <div class="shares">${everyone.map(([id, n]) => `<label class="share"><span>${esc(n)}</span><span class="share-in"><small>Rs</small><input data-pay="${id}" inputmode="decimal" value="${id === 'me' ? left : 0}"></span></label>`).join('')}</div>
        <p class="hint" data-left></p>
        <p class="hint">Your part goes back into your balance. Sponsors don't get leftovers.</p>`
      : `<p class="lead-line">The wallet is empty.${s.owes.length ? ' Anything someone paid from their own pocket is already split; check “Settle up” on the trip and the Friends page.' : ''}</p>`}
      ${field('End date', `<input type="date" name="endDate" value="${t.end && t.end < S.today() ? t.end : S.today()}" required>`)}
      ${errBox()}
      <div class="actions"><button class="btn primary grow" type="submit">${icon('flag')} End trip</button></div>
    </form>`, (root, form) => {
    const upd = () => {
      if (left <= 0) return;
      const tot = [...form.querySelectorAll('[data-pay]')].reduce((a, i) => a + (parseAmount(i.value) || 0), 0);
      const diff = round(left - tot);
      const el = root.querySelector('[data-left]');
      el.classList.toggle('bad', Math.abs(diff) > 0.009);
      el.textContent = Math.abs(diff) <= 0.009 ? 'All of it is assigned.' : diff > 0 ? `${rs(diff)} still to assign.` : `${rs(-diff)} more than what's left.`;
    };
    upd();
    form.addEventListener('input', upd);
    root.querySelectorAll('[data-fill]').forEach(b => b.addEventListener('click', () => {
      const inputs = [...form.querySelectorAll('[data-pay]')];
      if (b.dataset.fill === 'me') inputs.forEach(i => { i.value = i.dataset.pay === 'me' ? left : 0; });
      else {
        const each = Math.floor(left / inputs.length);
        inputs.forEach((i, k) => { i.value = k === 0 ? round(left - each * (inputs.length - 1)) : each; });
      }
      upd();
    }));
    form.addEventListener('submit', e => {
      e.preventDefault();
      let payouts = [];
      if (left > 0) {
        payouts = [...form.querySelectorAll('[data-pay]')].map(i => ({ to: i.dataset.pay, amount: parseAmount(i.value) || 0 })).filter(p => p.amount > 0);
        const tot = payouts.reduce((a, p) => a + p.amount, 0);
        if (Math.abs(tot - left) > 0.01) return showErr(form, `Hand out exactly ${rs(left)} (now ${rs(tot)}).`);
      }
      S.upsert('trips', { id: tripId, status: 'ended', payouts, endDate: form.endDate.value, endedAt: Date.now(), end: t.end || form.endDate.value });
      closeSheet(); toast('Trip ended');
    });
  });
}

/* ---- settings ---- */

function settingsForm() {
  const st = S.getState();
  openSheet(`
    <form class="form" novalidate>
      ${sheetHead('Settings', `Logged in as <b>${esc(S.currentUser())}</b>`)}
      ${field('Starting balance', `<input name="start" inputmode="decimal" value="${st.settings.startingBalance}">`)}
      <p class="hint">What you had before your first entry. Your balance is this plus everything you record.</p>
      <div class="actions inline"><button class="btn primary grow" type="submit">${icon('check')} Save</button></div>
      <hr class="sep">
      <h4 class="sub-h">Account</h4>
      <div class="btn-row">
        <button type="button" class="btn" data-act="lockNow">${icon('lock')} Lock now</button>
        <button type="button" class="btn" data-act="passwordForm">${icon('key')} Change password</button>
      </div>
      <p class="hint">The app also locks itself when you close it, or after 5 minutes in the background.</p>
      <hr class="sep">
      <h4 class="sub-h">Backup</h4>
      <p class="hint">Your data lives only on this device. Save a backup file now and then and keep it on Drive or WhatsApp. It's locked with your password, so only you can open it.</p>
      <div class="btn-row">
        <button type="button" class="btn" data-act="exportData">${icon('download')} Save backup</button>
        <button type="button" class="btn" data-act="restoreForm">${icon('upload')} Restore</button>
      </div>
      <hr class="sep">
      <button type="button" class="btn danger" data-act="armWipe">${icon('trash')} Delete this account</button>
      ${errBox()}
    </form>`, (root, form) => {
    form.addEventListener('submit', e => {
      e.preventDefault();
      const v = parseAmount(form.start.value);
      if (!Number.isFinite(v)) return showErr(form, 'Enter a number, e.g. 25000.');
      st.settings.startingBalance = v; st.settings.setup = true; S.commit();
      closeSheet(); toast('Saved');
    });
    root.querySelector('[data-act=armWipe]').addEventListener('click', async ev => {
      const b = ev.currentTarget;
      if (!b.dataset.armed) { b.dataset.armed = 1; b.innerHTML = `${icon('trash')} Tap again: deletes this account and all its data`; return; }
      closeSheet(); location.hash = '#home'; await S.deleteAccount(); toast('Account deleted');
    });
  });
}

function passwordForm() {
  openSheet(`
    <form class="form" novalidate>
      ${sheetHead('Change password')}
      ${field('Current password', '<input type="password" name="old" autocomplete="current-password" autofocus required>')}
      ${field('New password', '<input type="password" name="pw" autocomplete="new-password" required>')}
      ${field('Type it again', '<input type="password" name="pw2" autocomplete="new-password" required>')}
      <p class="hint">At least 6 characters. There's no reset if you forget it, so pick one you'll remember.</p>
      ${errBox()}
      <div class="actions"><button class="btn primary grow" type="submit">${icon('check')} Change password</button></div>
    </form>`, (root, form) => {
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (form.pw.value.length < 6) return showErr(form, 'The new password needs at least 6 characters.');
      if (form.pw.value !== form.pw2.value) return showErr(form, 'The two new passwords don\'t match.');
      const btn = form.querySelector('[type=submit]'); btn.disabled = true;
      try { await S.changePassword(form.old.value, form.pw.value); closeSheet(); toast('Password changed'); }
      catch (err) { btn.disabled = false; showErr(form, err.message); }
    });
  });
}

function restoreForm() {
  openSheet(`
    <form class="form" novalidate>
      ${sheetHead('Restore a backup', 'This replaces everything in this account.')}
      <label class="btn file-btn">${icon('upload')} <span data-fname>Choose backup file</span><input type="file" name="file" accept="application/json,.json" hidden></label>
      ${field('Backup\'s password', '<input type="password" name="pw" autocomplete="off" placeholder="Only if you\'ve changed it since">')}
      ${errBox()}
      <div class="actions"><button class="btn primary grow" type="submit">${icon('check')} Restore</button></div>
    </form>`, (root, form) => {
    form.file.addEventListener('change', () => { root.querySelector('[data-fname]').textContent = form.file.files[0]?.name || 'Choose backup file'; });
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const file = form.file.files[0];
      if (!file) return showErr(form, 'Choose a backup file first.');
      let data;
      try { data = JSON.parse(await file.text()); } catch { return showErr(form, 'Couldn\'t read that file. Pick a backup saved from Hisaab.'); }
      try { await S.importBackup(data, form.pw.value); closeSheet(); toast('Backup restored'); }
      catch (err) { showErr(form, err.message); }
    });
  });
}

async function exportData() {
  const text = await S.exportBackup();
  const blob = new Blob([text], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `hisaab-${S.currentUser()}-${S.today()}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast('Backup saved');
}

/* ---- login ---- */

function renderAuth(mode) {
  if (mode) authMode = mode;
  if (!authMode) authMode = S.deviceAccounts().length ? 'login' : 'create';
  closeSheet();
  if (!S.cryptoReady()) {
    main.innerHTML = `<section class="auth"><h1 class="auth-title">Hisaab</h1>
      <div class="empty"><p class="empty-title">Open Hisaab from a secure link</p>
      <p class="empty-body">To lock your data with a password, the browser needs a secure connection. Open it from its <b>https</b> link (GitHub Pages), or from <b>localhost</b> on the computer running it.</p></div></section>`;
    return;
  }
  const create = authMode === 'create';
  const accounts = S.deviceAccounts();
  main.innerHTML = `
  <section class="auth">
    <h1 class="auth-title">Hisaab</h1>
    <p class="auth-tag">Your money, your friends, your trips.</p>
    <div class="frame auth-frame">
      <form class="form" id="authForm" novalidate>
        <h2 class="auth-h">${create ? 'Create your account' : 'Log in'}</h2>
        ${field('Username', `<input name="user" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" value="${esc(create ? '' : S.lastUser())}" ${create || !S.lastUser() ? 'autofocus' : ''} required>`)}
        <div class="field"><span class="lbl">Password</span>
          <span class="pw-wrap"><input type="password" name="pw" autocomplete="${create ? 'new-password' : 'current-password'}" ${!create && S.lastUser() ? 'autofocus' : ''} required><button type="button" class="pw-eye" data-eye aria-label="Show password">${icon('eye')}</button></span></div>
        ${create ? field('Type the password again', '<input type="password" name="pw2" autocomplete="new-password" required>') : ''}
        ${create ? `<p class="hint">At least 6 characters. Your data is locked with this password, and <b>there's no reset if you forget it</b>.${S.hasLegacyData() ? ' The entries already on this device will move into this account.' : ''}</p>` : ''}
        ${errBox()}
        <button class="btn primary" type="submit">${icon(create ? 'check' : 'lock')} ${create ? 'Create account' : 'Log in'}</button>
      </form>
    </div>
    <div class="jhalar" aria-hidden="true"></div>
    <p class="auth-switch">${create
      ? (accounts.length ? `Already have an account? <button type="button" class="link" data-auth="login">Log in</button>` : '')
      : `New on this device? <button type="button" class="link" data-auth="create">Create an account</button>`}</p>
    <p class="auth-note">${icon('lock')} Your account stays on this device only.</p>
  </section>`;
  const form = main.querySelector('#authForm');
  setTimeout(() => main.querySelector('[autofocus]')?.focus({ preventScroll: true }), 50);
  main.querySelectorAll('[data-auth]').forEach(b => b.addEventListener('click', () => renderAuth(b.dataset.auth)));
  main.querySelector('[data-eye]').addEventListener('click', ev => {
    const show = form.pw.type === 'password';
    form.pw.type = show ? 'text' : 'password';
    ev.currentTarget.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    ev.currentTarget.innerHTML = icon(show ? 'eyeOff' : 'eye');
  });
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const user = form.user.value.trim(), pw = form.pw.value;
    if (!user) return showErr(form, 'Type your username.');
    if (create && !S.validUsername(user)) return showErr(form, 'Use 3–24 letters, numbers, dots, dashes or underscores.');
    if (create && pw.length < 6) return showErr(form, 'The password needs at least 6 characters.');
    if (create && pw !== form.pw2.value) return showErr(form, 'The two passwords don\'t match.');
    if (!pw) return showErr(form, 'Type your password.');
    const btn = form.querySelector('[type=submit]');
    btn.disabled = true; btn.textContent = create ? 'Creating…' : 'Unlocking…';
    try {
      if (create) await S.createAccount(user, pw); else await S.unlock(user, pw);
      if (!location.hash) location.hash = '#home';
      if (needsWelcome()) welcome();
    } catch (err) {
      btn.disabled = false; btn.innerHTML = `${icon(create ? 'check' : 'lock')} ${create ? 'Create account' : 'Log in'}`;
      showErr(form, err.message);
      if (!create) { form.pw.value = ''; form.pw.focus(); }
    }
  });
}

function needsWelcome() {
  const st = S.getState();
  if (st.settings.setup) return false;
  const hasData = st.txns.length || st.debts.length || st.trips.length || st.people.length || st.settings.startingBalance;
  if (hasData) { st.settings.setup = true; S.commit(); return false; }
  return true;
}

function welcome() {
  // Closing the sheet any way (Start, tapping outside, Esc) counts as done; balance can be set later in Settings.
  sheet.addEventListener('close', () => {
    const st = S.getState();
    if (st && !st.settings.setup) { st.settings.setup = true; S.commit(); }
  }, { once: true });
  openSheet(`
    <form class="form" novalidate>
      <div class="sh-head"><div><h3>Welcome to Hisaab</h3><p class="sh-sub">How much money do you have right now?</p></div></div>
      ${amountField('')}
      <p class="hint">Count everything you'd spend from: bank, cash, JazzCash. You can change it later in settings.</p>
      ${errBox()}
      <div class="actions"><button class="btn primary grow" type="submit">${icon('check')} Start</button></div>
    </form>`, (root, form) => {
    form.addEventListener('submit', e => {
      e.preventDefault();
      const v = form.amount.value.trim() === '' ? 0 : parseAmount(form.amount.value);
      if (!Number.isFinite(v)) return showErr(form, 'Enter a number, e.g. 25000.');
      const st = S.getState(); st.settings.startingBalance = v; st.settings.setup = true; S.commit();
      closeSheet();
    });
  });
}

function addMenu() {
  const active = S.getState().trips.filter(t => t.status !== 'ended' && t.kind === 'group');
  openSheet(`
    ${sheetHead('Add')}
    <div class="menu">
      <button class="menu-item" data-act="newTxn" data-type="out"><span class="row-ic k-out">${icon('out')}</span><span><b>Money out</b><small>Spent or paid something</small></span></button>
      <button class="menu-item" data-act="newTxn" data-type="in"><span class="row-ic k-in">${icon('in')}</span><span><b>Money in</b><small>Salary, pocket money, a gift…</small></span></button>
      <button class="menu-item" data-act="debtForm" data-kind="lent"><span class="row-ic k-debt">${icon('debt')}</span><span><b>Friend money</b><small>Lent, borrowed or paid back</small></span></button>
      ${active.map(t => `<button class="menu-item" data-act="expenseForm" data-trip="${t.id}"><span class="row-ic k-trip">${icon('trips')}</span><span><b>${esc(t.name)} expense</b><small>From the trip wallet</small></span></button>`).join('')}
    </div>`);
}

/* ============ actions ============ */

const ACTIONS = {
  close: closeSheet,
  add: addMenu,
  settings: settingsForm,
  exportData,
  passwordForm,
  restoreForm,
  lockNow: async () => { closeSheet(); await S.lock(); },
  newTxn: d => txnForm(null, { type: d.type }),
  newPerson: () => personForm(null),
  editPerson: d => personForm(S.findPerson(d.id)),
  debtForm: d => debtForm(null, { kind: d.kind, person: d.person }),
  settle: d => {
    const { net } = S.personLedger(d.id);
    debtForm(null, { kind: net > 0 ? 'got_back' : 'paid_back', person: d.id, amount: Math.abs(net) });
  },
  tripForm: d => tripForm(d.id ? S.findTrip(d.id) : null),
  depositForm: (d, el) => { if (el.dataset.locked) return toast('Reopen the trip to edit'); depositForm(d.trip, d.id ? S.findTrip(d.trip).deposits.find(x => x.id === d.id) : null); },
  expenseForm: (d, el) => { if (el.dataset.locked) return toast('Reopen the trip to edit'); expenseForm(d.trip, d.id ? S.findTrip(d.trip).expenses.find(x => x.id === d.id) : null); },
  membersForm: d => membersForm(d.trip),
  endTrip: d => endTripForm(d.trip),
  reopenTrip: d => { S.upsert('trips', { id: d.trip, status: 'active', payouts: [], endDate: '' }); toast('Trip reopened'); },
  toggleExclude: d => {
    const t = S.findTrip(d.trip);
    t.excluded = t.excluded.includes(d.id) ? t.excluded.filter(x => x !== d.id) : [...t.excluded, d.id];
    S.commit();
  },
  openFlow: d => openRef(d.src, d.id, d.trip),
  openPersonRow: d => openRef(d.src === 'trip' ? 'tripPaid' : d.src, d.id, d.trip),
  tlFilter: d => { ui.tlFilter = d.v; render(); },
  statMonth: d => {
    const dt = new Date(ui.statY, ui.statM + Number(d.d), 1);
    ui.statY = dt.getFullYear(); ui.statM = dt.getMonth(); ui.statDay = null; render();
  },
  calDay: d => { ui.statDay = Number(d.i); render(); },
  monthBar: d => {
    ui.monthSel = d.k; const [y, m] = d.k.split('-').map(Number);
    ui.statY = y; ui.statM = m - 1; ui.statDay = null; render();
  },
  jumpMonth: d => { ui.tlMonth = d.m; ui.tlFilter = 'all'; location.hash = '#timeline'; },
};

function openRef(src, id, tripId) {
  const st = S.getState();
  if (src === 'txn') return txnForm(st.txns.find(x => x.id === id));
  if (src === 'debt') return debtForm(st.debts.find(x => x.id === id));
  const t = S.findTrip(tripId);
  if (!t) return;
  if (t.status === 'ended' || src === 'tripPayout') { location.hash = `#trip/${tripId}`; return; }
  if (src === 'tripDeposit') return depositForm(tripId, t.deposits.find(x => x.id === id));
  if (src === 'tripPaid' || src === 'tripShare') return expenseForm(tripId, t.expenses.find(x => x.id === id.replace(':share', '')));
}

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const fn = ACTIONS[el.dataset.act];
  if (!fn) return;
  if (el.tagName === 'A' && el.dataset.act !== 'jumpMonth') return;
  if (el.dataset.act === 'jumpMonth') e.preventDefault();
  if (el.tagName === 'BUTTON' && el.type === 'submit' && el.form) return;
  fn(el.dataset, el);
});
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('g[data-act]')) { e.preventDefault(); ACTIONS[e.target.dataset.act]?.(e.target.dataset, e.target); }
});
document.addEventListener('change', e => {
  if (e.target.dataset.change === 'tlMonth') { ui.tlMonth = e.target.value; render(); }
});

/* ============ boot ============ */

render();

// Lock after 5 minutes in the background
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) hiddenAt = Date.now();
  else if (hiddenAt && Date.now() - hiddenAt > 5 * 60 * 1000 && S.isUnlocked()) S.lock();
});

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
