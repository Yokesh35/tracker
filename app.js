(function () {
 'use strict';
 const $ = (s, r) => (r || document).querySelector(s);
 const KEY = 'money-tracker-v1';
 const CATS = {
 Food: ['🍔', ['swiggy', 'zomato', 'restaurant', 'cafe', 'starbucks', 'mcdonald', 'domino', 'pizza', 'kfc', 'rewe', 'lidl', 'edeka', 'aldi', 'bigbasket', 'blinkit', 'zepto', 'grocery', 'dmart', 'bakery', 'burger', 'dunzo', 'instamart']],
 Transport: ['🚗', ['uber', 'ola', 'rapido', 'fuel', 'petrol', 'diesel', 'hpcl', 'bpcl', 'iocl', 'metro', 'irctc', 'fastag', 'parking', 'bahn', 'bvg', 'redbus', 'toll']],
 Shopping: ['🛍️', ['amazon', 'flipkart', 'myntra', 'ajio', 'nykaa', 'meesho', 'ikea', 'zara', 'decathlon', 'reliance', 'croma', 'lifestyle']],
 Bills: ['💡', ['electricity', 'bescom', 'airtel', 'jio', 'vodafone', 'broadband', 'recharge', 'gas', 'insurance', 'lic', 'rent', 'water', 'bill', 'telekom', 'postpaid', 'dth', 'tata power']],
 Entertainment: ['🎬', ['netflix', 'spotify', 'prime video', 'hotstar', 'bookmyshow', 'youtube', 'cinema', 'pvr', 'disney', 'inox']],
 Health: ['💊', ['pharmacy', 'apollo', 'medplus', 'hospital', 'clinic', '1mg', 'pharmeasy', 'doctor', 'diagnostic', 'lab']],
 Travel: ['✈️', ['makemytrip', 'goibibo', 'indigo', 'airlines', 'airways', 'hotel', 'oyo', 'airbnb', 'booking.com', 'ryanair', 'lufthansa', 'cleartrip']],
 Education: ['📚', ['udemy', 'coursera', 'school', 'college', 'tuition', 'books', 'course']],
 Investments: ['📈', ['zerodha', 'groww', 'upstox', 'mutual fund', 'sip', 'nps', 'ppf', 'angel one', 'kite', 'ccil']],
 Cash: ['🏧', ['atm', 'cash withdrawal', 'cash wdl']],
 Friends: ['🤝', []],
 Income: ['💰', ['salary', 'interest', 'dividend', 'refund', 'cashback']],
 Transfer: ['🔁', []],
 Other: ['📦', []],
 };
 const EXP_CATS = Object.keys(CATS).filter((c) => c !== 'Income' && c !== 'Transfer');
 const COLORS = ['#0f766e', '#2563eb', '#d97706', '#9333ea', '#dc2626', '#0891b2', '#65a30d', '#db2777', '#4b5563', '#ea580c', '#7c3aed', '#059669'];

 let S = load();
 function blank() {
 return { tx: [], trades: [], prices: {}, budgets: {}, rules: {}, debts: [], settings: { currency: 'INR', remind: false, remindTime: '21:00', lastRemind: '' } };
 }
 function load() {
 try { return Object.assign(blank(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return blank(); }
 }
 function save() { localStorage.setItem(KEY, JSON.stringify(S)); }
 const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
 const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
 const today = () => Parser.todayISO();
 const mk = (d) => d.slice(0, 7);
 const sum = (a, f) => a.reduce((s, x) => s + f(x), 0);
 const r2 = (n) => Math.round(n * 100) / 100;

 function fmt(n, plain) {
 const v = Number(n) || 0;
 try {
 const s = new Intl.NumberFormat(S.settings.currency === 'INR' ? 'en-IN' : undefined, { style: 'currency', currency: S.settings.currency, minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(Math.abs(v));
 return plain ? s : (v < 0 ? '-' : '') + s;
 } catch (e) { return String(v); }
 }
 const signed = (n) => (n > 0 ? '+' : '') + fmt(n);
 const cls = (n) => (n > 0 ? 'grn' : n < 0 ? 'red' : 'mut');
 const catIcon = (c) => (CATS[c] ? CATS[c][0] : '📦');
 function prettyDate(d) {
 const t = today();
 if (d === t) return 'Today';
 const y = new Date(); y.setDate(y.getDate() - 1);
 if (d === Parser.todayISO(y)) return 'Yesterday';
 const dt = new Date(d + 'T00:00:00');
 return dt.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
 }
 function monthLabel(k) {
 const [y, m] = k.split('-');
 return new Date(+y, +m - 1, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
 }
 function shiftMonth(k, n) {
 const [y, m] = k.split('-').map(Number);
 const d = new Date(y, m - 1 + n, 1);
 return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
 }

 let toastT;
 function toast(msg) {
 const t = $('#toast'); t.textContent = msg; t.classList.add('on');
 clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3200);
 }
 function notify(title, body) {
 try {
 if ('Notification' in window && Notification.permission === 'granted' && navigator.serviceWorker) {
 navigator.serviceWorker.ready.then((r) => r.showNotification(title, { body, icon: 'icon-192.png', badge: 'icon-192.png' }));
 }
 } catch (e) {}
 }

 function categorize(merchant, raw, type) {
 if (type === 'transfer') return 'Transfer';
 const m = (merchant || '').toLowerCase();
 for (const k of Object.keys(S.rules)) if (m && (m === k || m.includes(k))) return S.rules[k];
 const hay = (m + ' ' + (raw || '')).toLowerCase();
 for (const c of Object.keys(CATS)) {
 if (type === 'income' && c !== 'Income') continue;
 if (type !== 'income' && c === 'Income') continue;
 if (CATS[c][1].some((k) => hay.includes(k))) return c;
 }
 return type === 'income' ? 'Income' : 'Other';
 }

 function dupKey(x) { return x.ref ? 'r|' + x.ref + '|' + x.amount : [x.date, x.amount, x.type, (x.merchant || '').toLowerCase()].join('|'); }
 function isDup(x) {
 const k = dupKey(x);
 return S.tx.some((y) => dupKey(y) === k || (x.raw && y.raw && x.raw === y.raw));
 }

 function addTx(x) {
 const tx = Object.assign({ id: uid(), created: Date.now(), note: '', source: 'manual', review: false }, x);
 tx.amount = r2(Number(tx.amount));
 if (!tx.category) tx.category = categorize(tx.merchant, tx.raw, tx.type);
 S.tx.push(tx);
 return tx;
 }

 function monthSpend(month, cat) {
 return sum(S.tx.filter((x) => x.type === 'expense' && mk(x.date) === month && (!cat || x.category === cat)), (x) => x.amount);
 }
 function checkBudgets(tx) {
 if (tx.type !== 'expense') return;
 const month = mk(tx.date);
 const check = (key, label, spent) => {
 const lim = Number(S.budgets[key]);
 if (!lim) return;
 const before = spent - tx.amount;
 if (before / lim < 1 && spent / lim >= 1) { const m = `Over budget: ${label} ${fmt(spent)} / ${fmt(lim)}`; toast(m); notify('Budget exceeded', m); }
 else if (before / lim < 0.8 && spent / lim >= 0.8) { const m = `${label} is at ${Math.round((spent / lim) * 100)}% of budget`; toast(m); notify('Budget warning', m); }
 };
 check(tx.category, tx.category, monthSpend(month, tx.category));
 check('_total', 'Monthly total', monthSpend(month));
 }

 function ingest(text, source) {
 let parts = Parser.splitMessages(text);
 let parsed = parts.map((p) => Parser.parseMessage(p)).filter(Boolean);
 if (!parsed.length && parts.length === 1 && parts[0].includes('\n')) {
 parsed = parts[0].split('\n').map((l) => Parser.parseMessage(l)).filter(Boolean);
 }
 let added = 0, dup = 0;
 const out = [];
 for (const p of parsed) {
 const cur = p.currency && p.currency !== S.settings.currency ? ` (${p.currency})` : '';
 const x = {
 date: p.date, type: p.type, amount: p.amount, merchant: p.merchant, account: p.account, accountType: p.accountType, ref: p.ref,
 raw: p.raw, source, note: cur.trim(),
 };
 if (isDup(x)) { dup++; continue; }
 x.category = categorize(x.merchant, x.raw, x.type);
 x.review = p.confidence < 0.7 || (x.category === 'Other' && x.type === 'expense');
 const tx = addTx(x);
 out.push(tx);
 added++;
 checkBudgets(tx);
 }
 save();
 return { added, dup, total: parsed.length, items: out };
 }

 const UI = { tab: 'today', addMode: 'quick', month: mk(today()), actMonth: 'all', q: '', preview: null, tradeMonth: 'all' };
 const TITLES = { today: 'Today', activity: 'Activity', add: 'Add', reports: 'Reports', trading: 'Trading', more: 'More' };

 const view = $('#view');
 function render() {
 document.querySelectorAll('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === UI.tab));
 $('#title').textContent = TITLES[UI.tab];
 $('#sub').textContent = new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' });
 view.innerHTML = VIEWS[UI.tab]();
 if (UI.tab === 'add') bindAdd();
 }
 function go(tab) { UI.tab = tab; render(); window.scrollTo(0, 0); }

 function txRow(x) {
 const sign = x.type === 'income' ? '+' : x.type === 'expense' ? '-' : '';
 const c = x.type === 'income' ? 'grn' : x.type === 'transfer' ? 'mut' : '';
 return `<div class="row" data-act="editTx" data-id="${x.id}">
 <div class="dot">${catIcon(x.category)}</div>
 <div class="grow"><div class="t">${esc(x.merchant || x.category)}${x.review ? '<span class="badge">review</span>' : ''}</div>
 <div class="mut sm">${esc(x.category)}${x.account ? ' · ' + esc(x.account) : ''}${x.source !== 'manual' ? ' · ' + esc(x.source) : ''}</div></div>
 <div class="amt ${c}">${sign}${fmt(x.amount)}</div></div>`;
 }

 function budgetBars(month, onlyWarn) {
 const keys = Object.keys(S.budgets).filter((k) => Number(S.budgets[k]) > 0);
 return keys.map((k) => {
 const lim = Number(S.budgets[k]);
 const sp = k === '_total' ? monthSpend(month) : monthSpend(month, k);
 const p = sp / lim;
 if (onlyWarn && p < 0.8) return '';
 const c = p >= 1 ? 'o' : p >= 0.8 ? 'w' : '';
 return `<div style="margin-bottom:10px"><div class="row" style="border:0;padding:0"><div class="grow">${k === '_total' ? '🧮 Total' : catIcon(k) + ' ' + esc(k)}</div><div class="sm ${p >= 1 ? 'red' : 'mut'}">${fmt(sp)} / ${fmt(lim)}</div></div><div class="bar ${c}"><i style="width:${Math.min(100, p * 100)}%"></i></div></div>`;
 }).join('');
 }

 function barChart(vals, labels, cl) {
 const max = Math.max(1, ...vals.map(Math.abs));
 return `<div class="bars ${cl || ''}">${vals.map((v, i) => `<div class="${v < 0 ? 'neg' : ''}" title="${esc(labels[i])}: ${fmt(v)}" style="height:${Math.max(2, (Math.abs(v) / max) * 100)}%"></div>`).join('')}</div>`;
 }

 function donut(items) {
 const total = sum(items, (i) => i[1]) || 1;
 let a = 0;
 const stops = items.map((it, i) => { const s = a; a += (it[1] / total) * 100; return `${COLORS[i % COLORS.length]} ${s}% ${a}%`; });
 return `<div class="row" style="border:0;align-items:center"><div class="donut" style="background:conic-gradient(${stops.join(',') || 'var(--line) 0 100%'})"></div>
 <div class="legend">${items.slice(0, 8).map((it, i) => `<div><span><i style="background:${COLORS[i % COLORS.length]}"></i>${esc(it[0])}</span><b>${Math.round((it[1] / total) * 100)}%</b></div>`).join('')}</div></div>`;
 }

 function tradingRes() { return Trading.compute(S.trades, S.prices); }

 const VIEWS = {
 today() {
 const t = today(), month = mk(t);
 const list = S.tx.filter((x) => x.date === t).sort((a, b) => b.created - a.created);
 const spent = sum(list.filter((x) => x.type === 'expense'), (x) => x.amount);
 const inc = sum(list.filter((x) => x.type === 'income'), (x) => x.amount);
 const mSpent = monthSpend(month);
 const mInc = sum(S.tx.filter((x) => x.type === 'income' && mk(x.date) === month), (x) => x.amount);
 const day = new Date().getDate();
 const days = [], labels = [];
 for (let i = 6; i >= 0; i--) {
 const d = new Date(); d.setDate(d.getDate() - i);
 const iso = Parser.todayISO(d);
 days.push(sum(S.tx.filter((x) => x.type === 'expense' && x.date === iso), (x) => x.amount)); labels.push(iso);
 }
 const warn = budgetBars(month, true);
 const review = S.tx.filter((x) => x.review).length;
 const tr = tradingRes();
 const tp = tr.byDate[t];
 const owe = sum(S.debts.filter((d) => d.dir === 'owe'), (d) => d.amount - d.paid);
 const lent = sum(S.debts.filter((d) => d.dir === 'lent'), (d) => d.amount - d.paid);
 return `
 <div class="card"><h2>Spent today</h2><div class="big ${spent ? 'red' : ''}">${fmt(spent)}</div>
 <div class="mut sm">${inc ? 'Income ' + fmt(inc) + ' · ' : ''}${list.length} transaction${list.length === 1 ? '' : 's'}${tp !== undefined ? ' · Trading ' + signed(tp) : ''}</div></div>
 ${review ? `<div class="alert" data-act="goReview">⚠️ ${review} transaction${review > 1 ? 's' : ''} need review. Tap to check.</div>` : ''}
 ${warn ? `<div class="card"><h2>Budget alerts</h2>${warn}</div>` : ''}
 <div class="grid" style="margin-bottom:12px"><div class="stat"><span class="mut sm">This month spent</span><b>${fmt(mSpent)}</b></div>
 <div class="stat"><span class="mut sm">Daily average</span><b>${fmt(mSpent / day)}</b></div>
 <div class="stat"><span class="mut sm">Month income</span><b class="grn">${fmt(mInc)}</b></div>
 <div class="stat"><span class="mut sm">Month net</span><b class="${cls(mInc - mSpent)}">${signed(mInc - mSpent)}</b></div></div>
 ${owe || lent ? `<div class="card" data-act="goDebts"><h2>Friends &amp; loans</h2><div class="grid"><div class="stat"><span class="mut sm">I owe</span><b class="red">${fmt(owe)}</b></div><div class="stat"><span class="mut sm">Owed to me</span><b class="grn">${fmt(lent)}</b></div></div></div>` : ''}
 <div class="card"><h2>Last 7 days</h2>${barChart(days, labels)}</div>
 <div class="card"><h2>Today's transactions</h2>${list.length ? list.map(txRow).join('') : '<div class="mut">Nothing logged yet today. Tap Add, or share a bank SMS to this app.</div>'}</div>`;
 },

 activity() {
 const months = [...new Set(S.tx.map((x) => mk(x.date)))].sort().reverse();
 let list = S.tx.slice();
 if (UI.actMonth === 'review') list = list.filter((x) => x.review);
 else if (UI.actMonth !== 'all') list = list.filter((x) => mk(x.date) === UI.actMonth);
 const q = UI.q.trim().toLowerCase();
 if (q) list = list.filter((x) => (x.merchant + ' ' + x.category + ' ' + x.account + ' ' + x.note).toLowerCase().includes(q));
 list.sort((a, b) => (a.date === b.date ? b.created - a.created : a.date < b.date ? 1 : -1));
 const groups = {};
 list.forEach((x) => (groups[x.date] = groups[x.date] || []).push(x));
 return `<div class="card"><input id="q" placeholder="Search merchant, category, account" value="${esc(UI.q)}">
 <select id="actMonth"><option value="all">All time</option><option value="review" ${UI.actMonth === 'review' ? 'selected' : ''}>Needs review</option>
 ${months.map((m) => `<option value="${m}" ${UI.actMonth === m ? 'selected' : ''}>${monthLabel(m)}</option>`).join('')}</select>
 <div class="mut sm">${list.length} transactions</div></div>
 ${Object.keys(groups).slice(0, 60).map((d) => {
 const dayTotal = sum(groups[d].filter((x) => x.type === 'expense'), (x) => x.amount);
 return `<div class="card"><h2>${prettyDate(d)} <span style="float:right;text-transform:none">${dayTotal ? fmt(dayTotal) : ''}</span></h2>${groups[d].map(txRow).join('')}</div>`;
 }).join('') || '<div class="card mut">No transactions found.</div>'}`;
 },

 add() {
 const m = UI.addMode;
 const seg = `<div class="seg">${[['quick', 'Quick add'], ['paste', 'Paste SMS'], ['stmt', 'Statement']].map(([k, l]) => `<button data-act="addMode" data-m="${k}" class="${m === k ? 'on' : ''}">${l}</button>`).join('')}</div>`;
 if (m === 'quick') {
 return `<div class="card">${seg}<form data-form="quick">
 <label>Amount</label><input name="amount" type="number" step="any" inputmode="decimal" required autofocus placeholder="0.00">
 <label>Type</label><select name="type"><option value="expense">Expense</option><option value="income">Income</option><option value="transfer">Card bill / transfer (not counted)</option></select>
 <label>Merchant / note</label><input name="merchant" placeholder="e.g. Swiggy">
 <label>Category (blank = auto)</label><select name="category"><option value="">Auto</option>${Object.keys(CATS).map((c) => `<option>${c}</option>`).join('')}</select>
 <label>Account</label><input name="account" list="accts" placeholder="HDFC 1234 / Cash">
 <datalist id="accts">${[...new Set(S.tx.map((x) => x.account).filter(Boolean))].map((a) => `<option value="${esc(a)}">`).join('')}</datalist>
 <label>Date</label><input name="date" type="date" value="${today()}" required>
 <button class="btn" style="width:100%">Save</button></form></div>`;
 }
 if (m === 'paste') {
 const pv = UI.preview;
 return `<div class="card">${seg}
 <label>Paste bank SMS, card alerts, or email receipt text. Separate several with a blank line.</label>
 <textarea id="pasteTxt" placeholder="Sent Rs.450.00 from HDFC Bank A/c *1234 To SWIGGY on 30-12-26..."></textarea>
 <div class="btns"><button class="btn" data-act="doPaste">Add</button><button class="btn sec" data-act="clip">Paste clipboard</button></div>
 ${pv ? `<p class="${pv.added ? 'grn' : 'amb'}">${pv.added} added, ${pv.dup} duplicate${pv.dup === 1 ? '' : 's'}, ${pv.total === 0 ? 'no transaction found in the text' : pv.total + ' found'}.</p>${pv.items.map(txRow).join('')}` : ''}
 </div><div class="card mut sm">Tip: in your Messages app, long-press an SMS, tap Share and choose Money Tracker. It adds the transaction automatically. See More for full automation.</div>`;
 }
 return `<div class="card">${seg}
 <label>Import a bank or credit card statement (CSV). Needs Date plus Debit/Credit or Amount columns.</label>
 <label>Account name</label><input id="stAcc" placeholder="HDFC Credit Card">
 <label>Account type</label><select id="stType"><option value="bank">Bank account</option><option value="card">Credit card</option></select>
 <input id="stFile" type="file" accept=".csv,text/csv,text/plain">
 <div id="stRes" class="mut sm">Excel files: use Save as CSV first.</div></div>`;
 },

 reports() {
 const month = UI.month;
 const ex = S.tx.filter((x) => x.type === 'expense' && mk(x.date) === month);
 const inc = sum(S.tx.filter((x) => x.type === 'income' && mk(x.date) === month), (x) => x.amount);
 const total = sum(ex, (x) => x.amount);
 const byCat = {};
 ex.forEach((x) => (byCat[x.category] = (byCat[x.category] || 0) + x.amount));
 const cats = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
 const byM = {};
 ex.forEach((x) => (byM[x.merchant || x.category] = (byM[x.merchant || x.category] || 0) + x.amount));
 const top = Object.entries(byM).sort((a, b) => b[1] - a[1]).slice(0, 5);
 const [y, mo] = month.split('-').map(Number);
 const dim = new Date(y, mo, 0).getDate();
 const daily = [], dl = [];
 for (let d = 1; d <= dim; d++) { const iso = `${month}-${String(d).padStart(2, '0')}`; dl.push(iso); daily.push(sum(ex.filter((x) => x.date === iso), (x) => x.amount)); }
 const trend = [], tl = [];
 for (let i = 5; i >= 0; i--) { const k = shiftMonth(month, -i); tl.push(k); trend.push(monthSpend(k)); }
 return `<div class="card"><div class="row" style="border:0"><button class="btn sec sm" data-act="mPrev">‹</button><div class="grow" style="text-align:center"><b>${monthLabel(month)}</b></div><button class="btn sec sm" data-act="mNext">›</button></div>
 <div class="grid"><div class="stat"><span class="mut sm">Spent</span><b class="red">${fmt(total)}</b></div><div class="stat"><span class="mut sm">Income</span><b class="grn">${fmt(inc)}</b></div></div></div>
 <div class="card"><h2>By category</h2>${cats.length ? donut(cats) + cats.map(([c, v]) => `<div class="row"><div class="dot">${catIcon(c)}</div><div class="grow">${esc(c)}</div><div class="amt">${fmt(v)}</div></div>`).join('') : '<div class="mut">No expenses this month.</div>'}</div>
 <div class="card"><h2>Daily spending</h2>${barChart(daily, dl)}</div>
 <div class="card"><h2>Last 6 months</h2>${barChart(trend, tl)}<div class="legend mut sm" style="display:flex;justify-content:space-between">${tl.map((k) => `<span>${k.slice(5)}</span>`).join('')}</div></div>
 <div class="card"><h2>Budgets</h2>${budgetBars(month) || '<div class="mut">No budgets set. Go to More &gt; Budgets.</div>'}</div>
 <div class="card"><h2>Top merchants</h2>${top.map(([n, v]) => `<div class="row"><div class="grow">${esc(n)}</div><div class="amt">${fmt(v)}</div></div>`).join('') || '<div class="mut">None</div>'}</div>
 <div class="btns"><button class="btn" data-act="exportMonth">Export this month (CSV)</button></div>`;
 },

 trading() {
 const r = tradingRes();
 const t = today(), month = mk(t);
 const dayP = r.byDate[t] || 0;
 const monthP = r2(sum(r.realized.filter((x) => mk(x.date) === month), (x) => x.pnl));
 const dates = Object.keys(r.byDate).sort().slice(-30);
 const trades = S.trades.slice().sort((a, b) => (a.date === b.date ? b.created - a.created : a.date < b.date ? 1 : -1));
 return `<div class="card"><h2>Realized P&amp;L (all time)</h2><div class="big ${cls(r.total)}">${signed(r.total)}</div>
 <div class="grid" style="margin-top:10px"><div class="stat"><span class="mut sm">Today</span><b class="${cls(dayP)}">${signed(dayP)}</b></div>
 <div class="stat"><span class="mut sm">This month</span><b class="${cls(monthP)}">${signed(monthP)}</b></div>
 <div class="stat"><span class="mut sm">Win rate</span><b>${Math.round(r.winRate * 100)}%</b></div>
 <div class="stat"><span class="mut sm">Unrealized</span><b class="${cls(r.unrealized)}">${signed(r.unrealized)}</b></div>
 <div class="stat"><span class="mut sm">Avg win</span><b class="grn">${fmt(r.avgWin)}</b></div>
 <div class="stat"><span class="mut sm">Avg loss</span><b class="red">${fmt(r.avgLoss)}</b></div></div></div>
 <div class="btns" style="margin-bottom:12px"><button class="btn" data-act="addTrade">+ Trade</button><button class="btn sec" data-act="importTrades">Import CSV</button><button class="btn sec" data-act="exportTrades">Export</button></div>
 <input type="file" id="trFile" accept=".csv,text/csv,text/plain" hidden>
 ${dates.length ? `<div class="card"><h2>Daily P&amp;L (last 30 trading days)</h2>${barChart(dates.map((d) => r.byDate[d]), dates, 'pl')}</div>` : ''}
 <div class="card"><h2>Open positions</h2>${r.positions.length ? `<div class="scroll"><table><tr><th>Symbol</th><th>Qty</th><th>Avg</th><th>Last</th><th>P&amp;L</th></tr>${r.positions.map((p) => `<tr data-act="setPrice" data-s="${esc(p.symbol)}"><td><b>${esc(p.symbol)}</b></td><td>${p.qty}</td><td>${r2(p.avg)}</td><td>${p.last == null ? '<span class="amb">set</span>' : p.last}</td><td class="${cls(p.unrealized)}">${p.unrealized == null ? '-' : signed(p.unrealized)}</td></tr>`).join('')}</table></div><div class="mut sm">Tap a row to update the last price.</div>` : '<div class="mut">No open positions.</div>'}</div>
 <div class="card"><h2>By symbol</h2>${Object.entries(r.bySymbol).sort((a, b) => b[1] - a[1]).map(([s, v]) => `<div class="row"><div class="grow">${esc(s)}</div><div class="amt ${cls(v)}">${signed(v)}</div></div>`).join('') || '<div class="mut">No closed trades yet.</div>'}</div>
 <div class="card"><h2>Trades</h2>${trades.slice(0, 80).map((x) => `<div class="row" data-act="editTrade" data-id="${x.id}"><div class="grow"><div class="t"><b class="${x.side === 'BUY' ? 'grn' : 'red'}">${x.side}</b> ${esc(x.symbol)} × ${x.qty} @ ${x.price}</div><div class="mut sm">${prettyDate(x.date)}${x.fees ? ' · fees ' + x.fees : ''}</div></div>${r.perTrade[x.id] !== undefined ? `<div class="amt ${cls(r.perTrade[x.id])}">${signed(r.perTrade[x.id])}</div>` : ''}</div>`).join('') || '<div class="mut">No trades yet. Add one or import your broker tradebook CSV.</div>'}</div>`;
 },

 more() {
 const url = location.origin + location.pathname;
 const pending = S.debts.filter((d) => d.amount - d.paid > 0.001).length;
 return `<div class="card"><h2>Tools</h2>
 <div class="row" data-act="goDebts"><div class="dot">🤝</div><div class="grow">Friends &amp; loans<div class="mut sm">${pending} open</div></div>›</div>
 <div class="row" data-act="goCards"><div class="dot">💳</div><div class="grow">Credit cards<div class="mut sm">Spend and bill payments</div></div>›</div>
 <div class="row" data-act="goBudgets"><div class="dot">🎯</div><div class="grow">Budgets<div class="mut sm">Monthly limits and alerts</div></div>›</div>
 <div class="row" data-act="goRules"><div class="dot">🏷️</div><div class="grow">Category rules<div class="mut sm">${Object.keys(S.rules).length} learned</div></div>›</div></div>
 <div class="card"><h2>Automatic capture setup</h2>
 <p class="sm">A web app cannot read your SMS by itself. These options make capture automatic on Android:</p>
 <p class="sm"><b>1. Share:</b> in Messages, Gmail or a payment app, tap Share and pick <b>Money Tracker</b>. It parses and saves the transaction. This works once the app is installed from Chrome (Menu &gt; Install app).</p>
 <p class="sm"><b>2. Fully automatic:</b> install MacroDroid or Tasker (free). Create a rule: <i>SMS received from your bank</i> then <i>Open URL</i> with the link below. Replace <code>[sms]</code> with the SMS body variable.</p>
 <pre id="autoUrl">${esc(url)}?sms=[sms]</pre>
 <div class="btns"><button class="btn sec sm" data-act="copyUrl">Copy link</button></div>
 <p class="sm mut">For email receipts, enable the same share from Gmail, or forward the text through the same automation.</p></div>
 <div class="card"><h2>Reminder</h2>
 <label><input type="checkbox" id="remOn" style="width:auto" ${S.settings.remind ? 'checked' : ''}> Daily summary notification</label>
 <label>Time</label><input type="time" id="remTime" value="${S.settings.remindTime}">
 <div class="mut sm">Shown when the app is opened after this time. Android does not allow web apps to run in the background reliably.</div></div>
 <div class="card"><h2>Settings</h2><label>Currency</label>
 <select id="cur">${['INR', 'USD', 'EUR', 'GBP'].map((c) => `<option ${S.settings.currency === c ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
 <div class="card"><h2>Data (stored only on this phone)</h2><div class="btns">
 <button class="btn sec" data-act="exportAll">Export CSV</button><button class="btn sec" data-act="backup">Backup (JSON)</button>
 <button class="btn sec" data-act="restore">Restore backup</button><button class="btn dng" data-act="wipe">Erase all</button></div>
 <input type="file" id="restoreFile" accept=".json,application/json" hidden></div>`;
 },

 debts() {
 const list = S.debts.slice().sort((a, b) => (a.amount - a.paid > 0.001 ? 0 : 1) - (b.amount - b.paid > 0.001 ? 0 : 1) || (a.date < b.date ? 1 : -1));
 const owe = sum(S.debts.filter((d) => d.dir === 'owe'), (d) => d.amount - d.paid);
 const lent = sum(S.debts.filter((d) => d.dir === 'lent'), (d) => d.amount - d.paid);
 return `<div class="btns" style="margin-bottom:12px"><button class="btn sec sm" data-act="go" data-t="more">‹ Back</button><button class="btn sm" data-act="addDebt">+ Add</button></div>
 <div class="grid" style="margin-bottom:12px"><div class="stat"><span class="mut sm">I owe</span><b class="red">${fmt(owe)}</b></div><div class="stat"><span class="mut sm">Owed to me</span><b class="grn">${fmt(lent)}</b></div></div>
 <div class="card">${list.map((d) => { const left = d.amount - d.paid; return `<div class="row" data-act="debt" data-id="${d.id}"><div class="dot">${d.dir === 'owe' ? '⬆️' : '⬇️'}</div><div class="grow"><div class="t">${esc(d.person)}</div><div class="mut sm">${d.dir === 'owe' ? 'I borrowed' : 'I lent'} ${fmt(d.amount)} · ${prettyDate(d.date)}${d.note ? ' · ' + esc(d.note) : ''}</div></div><div class="amt ${left > 0.001 ? (d.dir === 'owe' ? 'red' : 'grn') : 'mut'}">${left > 0.001 ? fmt(left) : 'settled'}</div></div>`; }).join('') || '<div class="mut">Track money you borrowed from or lent to friends.</div>'}</div>`;
 },

 cards() {
 const accts = {};
 S.tx.filter((x) => x.accountType === 'card' && x.account).forEach((x) => {
 const a = (accts[x.account] = accts[x.account] || { spent: 0, paid: 0, month: 0 });
 if (x.type === 'expense') { a.spent += x.amount; if (mk(x.date) === mk(today())) a.month += x.amount; }
 else if (x.type === 'transfer' || x.type === 'income') a.paid += x.amount;
 });
 const bills = S.tx.filter((x) => x.type === 'transfer').sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 15);
 return `<div class="btns" style="margin-bottom:12px"><button class="btn sec sm" data-act="go" data-t="more">‹ Back</button></div>
 <div class="card"><h2>Credit cards</h2>${Object.entries(accts).map(([n, a]) => `<div class="row"><div class="dot">💳</div><div class="grow"><div class="t">${esc(n)}</div><div class="mut sm">This month ${fmt(a.month)} · total spent ${fmt(a.spent)} · paid ${fmt(a.paid)}</div></div><div class="amt ${a.spent - a.paid > 0 ? 'red' : 'grn'}">${fmt(a.spent - a.paid)}</div></div>`).join('') || '<div class="mut">Card transactions will show here once an SMS or statement with a card is added.</div>'}
 <div class="mut sm" style="margin-top:8px">Amount on the right = estimated unpaid, from the transactions you have logged. Bill payments are marked as transfers and are not counted as spending.</div></div>
 <div class="card"><h2>Recent bill payments / transfers</h2>${bills.map(txRow).join('') || '<div class="mut">None</div>'}</div>`;
 },

 budgets() {
 return `<div class="btns" style="margin-bottom:12px"><button class="btn sec sm" data-act="go" data-t="more">‹ Back</button></div>
 <div class="card"><h2>Monthly budgets</h2><div class="mut sm" style="margin-bottom:8px">You get a warning at 80% and when you go over. Leave blank for no limit.</div>
 <form data-form="budgets"><label>🧮 Total monthly</label><input name="_total" type="number" step="any" value="${S.budgets._total || ''}">
 ${EXP_CATS.map((c) => `<label>${catIcon(c)} ${c}</label><input name="${c}" type="number" step="any" value="${S.budgets[c] || ''}">`).join('')}
 <button class="btn" style="width:100%">Save budgets</button></form></div>`;
 },

 rules() {
 const k = Object.keys(S.rules);
 return `<div class="btns" style="margin-bottom:12px"><button class="btn sec sm" data-act="go" data-t="more">‹ Back</button></div>
 <div class="card"><h2>Category rules</h2><div class="mut sm" style="margin-bottom:8px">Created when you change a category. Next time the same merchant is auto-filed.</div>
 ${k.map((m) => `<div class="row"><div class="grow">${esc(m)} → ${catIcon(S.rules[m])} ${esc(S.rules[m])}</div><button class="btn sec sm" data-act="delRule" data-k="${esc(m)}">Remove</button></div>`).join('') || '<div class="mut">None yet.</div>'}</div>`;
 },
 };

 const dlg = $('#dlg');
 function fieldHTML(f) {
 const v = f.value == null ? '' : f.value;
 const lab = `<label>${f.label}</label>`;
 if (f.options) return lab + `<select name="${f.k}">${f.options.map((o) => { const [val, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(val)}" ${String(val) === String(v) ? 'selected' : ''}>${esc(l)}</option>`; }).join('')}</select>`;
 return lab + `<input name="${f.k}" type="${f.type || 'text'}" ${f.type === 'number' ? 'step="any" inputmode="decimal"' : ''} value="${esc(v)}" ${f.req ? 'required' : ''}>`;
 }
 function openForm(title, fields, onSave, extra) {
 dlg.innerHTML = `<form id="dform"><h3 style="margin-top:0">${esc(title)}</h3>${fields.map(fieldHTML).join('')}
 <div class="btns"><button class="btn">Save</button><button type="button" class="btn sec" data-act="close">Cancel</button>${(extra || []).map((e, i) => `<button type="button" class="btn ${e.cls || 'sec'}" data-x="${i}">${e.label}</button>`).join('')}</div></form>`;
 const f = $('#dform');
 f.onsubmit = (e) => { e.preventDefault(); const v = {}; fields.forEach((x) => (v[x.k] = f.elements[x.k].value)); dlg.close(); onSave(v); };
 (extra || []).forEach((e, i) => { f.querySelector(`[data-x="${i}"]`).onclick = () => { dlg.close(); e.fn(); }; });
 dlg.showModal();
 }

 function editTx(id) {
 const x = S.tx.find((t) => t.id === id);
 if (!x) return;
 openForm('Edit transaction', [
 { k: 'date', label: 'Date', type: 'date', value: x.date, req: true },
 { k: 'type', label: 'Type', value: x.type, options: [['expense', 'Expense'], ['income', 'Income'], ['transfer', 'Transfer / card bill']] },
 { k: 'amount', label: 'Amount', type: 'number', value: x.amount, req: true },
 { k: 'merchant', label: 'Merchant', value: x.merchant },
 { k: 'category', label: 'Category', value: x.category, options: Object.keys(CATS) },
 { k: 'account', label: 'Account', value: x.account },
 { k: 'note', label: 'Note', value: x.note },
 ], (v) => {
 const catChanged = v.category !== x.category;
 Object.assign(x, v, { amount: r2(+v.amount), review: false });
 if (catChanged && x.merchant) S.rules[x.merchant.toLowerCase()] = x.category;
 save(); render(); toast('Saved');
 }, [
 x.raw ? { label: 'View SMS', fn: () => { dlg.innerHTML = `<h3 style="margin-top:0">Original message</h3><pre>${esc(x.raw)}</pre><button class="btn sec" data-act="close">Close</button>`; dlg.showModal(); } } : null,
 { label: 'Delete', cls: 'dng', fn: () => { S.tx = S.tx.filter((t) => t.id !== id); save(); render(); toast('Deleted'); } },
 ].filter(Boolean));
 }

 function tradeFields(t) {
 t = t || {};
 return [
 { k: 'date', label: 'Date', type: 'date', value: t.date || today(), req: true },
 { k: 'symbol', label: 'Symbol', value: t.symbol, req: true },
 { k: 'side', label: 'Side', value: t.side || 'BUY', options: ['BUY', 'SELL'] },
 { k: 'qty', label: 'Quantity', type: 'number', value: t.qty, req: true },
 { k: 'price', label: 'Price', type: 'number', value: t.price, req: true },
 { k: 'fees', label: 'Fees / brokerage (total)', type: 'number', value: t.fees || 0 },
 ];
 }
 function normTrade(v) { return { date: v.date, symbol: v.symbol.trim().toUpperCase(), side: v.side, qty: +v.qty, price: +v.price, fees: +v.fees || 0 }; }

 function download(name, text, type) {
 const a = document.createElement('a');
 a.href = URL.createObjectURL(new Blob([text], { type: type || 'text/csv' }));
 a.download = name; document.body.appendChild(a); a.click(); a.remove();
 }
 function txCSV(list) {
 const rows = [['date', 'type', 'amount', 'merchant', 'category', 'account', 'note', 'source']];
 list.sort((a, b) => (a.date < b.date ? -1 : 1)).forEach((x) => rows.push([x.date, x.type, x.amount, x.merchant, x.category, x.account, x.note, x.source]));
 return Parser.toCSV(rows);
 }
 function readFile(file) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsText(file); }); }

 async function importStatement(file) {
 const acc = $('#stAcc').value.trim(), at = $('#stType').value;
 const rows = Parser.rowsToObjects(Parser.parseCSV(await readFile(file)));
 let added = 0, dup = 0, bad = 0;
 for (const o of rows) {
 const p = Parser.statementRowToTx(o);
 if (!p) { bad++; continue; }
 const x = { date: p.date, type: p.type, amount: p.amount, merchant: p.merchant, ref: p.ref, raw: '', account: acc, accountType: at, source: 'statement' };
 if (at === 'card' && p.type === 'income' && /payment|thank/i.test(p.raw)) x.type = 'transfer';
 if (isDup(x)) { dup++; continue; }
 x.category = categorize(x.merchant, x.merchant, x.type);
 x.review = x.category === 'Other' && x.type === 'expense';
 const tx = addTx(x); added++;
 checkBudgets(tx);
 }
 save();
 $('#stRes').innerHTML = `<b class="grn">${added} imported</b>, ${dup} duplicates, ${bad} rows skipped.`;
 }

 async function importTrades(file) {
 const rows = Parser.rowsToObjects(Parser.parseCSV(await readFile(file)));
 let added = 0, bad = 0, dup = 0;
 for (const o of rows) {
 const date = Parser.parseDate(Parser.pick(o, ['date', 'trade_date', 'order_execution_time', 'datetime', 'time']));
 const symbol = Parser.pick(o, ['symbol', 'tradingsymbol', 'scrip', 'scrip_name', 'instrument', 'stock', 'ticker', 'security_name']).toUpperCase();
 const sd = Parser.pick(o, ['side', 'trade_type', 'buy_sell', 'type', 'action', 'b_s', 'transaction_type']).toUpperCase();
 const side = /^(B|BUY|BOUGHT)/.test(sd) ? 'BUY' : /^(S|SELL|SOLD)/.test(sd) ? 'SELL' : '';
 const qty = parseFloat(Parser.pick(o, ['qty', 'quantity', 'shares', 'units']).replace(/,/g, ''));
 const price = parseFloat(Parser.pick(o, ['price', 'rate', 'avg_price', 'trade_price', 'average_price', 'executed_price']).replace(/,/g, ''));
 const fees = parseFloat(Parser.pick(o, ['fees', 'brokerage', 'charges', 'commission', 'total_charges']).replace(/,/g, '')) || 0;
 if (!date || !symbol || !side || !(qty > 0) || isNaN(price)) { bad++; continue; }
 const id = Parser.pick(o, ['trade_id', 'order_id', 'id']);
 if (S.trades.some((t) => (id && t.ext === id) || (!id && t.date === date && t.symbol === symbol && t.side === side && t.qty === qty && t.price === price))) { dup++; continue; }
 S.trades.push({ id: uid(), created: Date.now() + added, date, symbol, side, qty, price, fees, ext: id });
 added++;
 }
 save(); render();
 toast(`${added} trades imported, ${dup} duplicates, ${bad} skipped`);
 }

 function bindAdd() {
 const f = view.querySelector('[data-form="quick"]');
 const sf = $('#stFile');
 if (sf) sf.onchange = () => sf.files[0] && importStatement(sf.files[0]);
 }

 const ACTS = {
 editTx: (el) => editTx(el.dataset.id),
 close: () => dlg.close(),
 go: (el) => { UI.tab = 'more'; const t = el.dataset.t; if (t === 'more') render(); },
 addMode: (el) => { UI.addMode = el.dataset.m; UI.preview = null; render(); },
 goReview: () => { UI.actMonth = 'review'; go('activity'); },
 goDebts: () => { view.innerHTML = VIEWS.debts(); UI.tab = 'more'; setHeader('Friends & loans'); },
 goCards: () => { view.innerHTML = VIEWS.cards(); setHeader('Credit cards'); },
 goBudgets: () => { view.innerHTML = VIEWS.budgets(); setHeader('Budgets'); },
 goRules: () => { view.innerHTML = VIEWS.rules(); setHeader('Category rules'); },
 doPaste: () => { UI.preview = ingest($('#pasteTxt').value, 'pasted'); render(); if (UI.preview.added) toast(`${UI.preview.added} transaction${UI.preview.added > 1 ? 's' : ''} added`); },
 clip: async () => {
 try { $('#pasteTxt').value = await navigator.clipboard.readText(); } catch (e) { toast('Clipboard blocked. Paste manually.'); }
 },
 mPrev: () => { UI.month = shiftMonth(UI.month, -1); render(); },
 mNext: () => { UI.month = shiftMonth(UI.month, 1); render(); },
 exportMonth: () => download(`expenses-${UI.month}.csv`, txCSV(S.tx.filter((x) => mk(x.date) === UI.month))),
 exportAll: () => download('expenses-all.csv', txCSV(S.tx.slice())),
 backup: () => download(`money-backup-${today()}.json`, JSON.stringify(S), 'application/json'),
 restore: () => $('#restoreFile').click(),
 wipe: () => { if (confirm('Erase ALL data on this phone? This cannot be undone.')) { S = blank(); save(); render(); toast('Erased'); } },
 copyUrl: () => { navigator.clipboard && navigator.clipboard.writeText($('#autoUrl').textContent); toast('Copied'); },
 delRule: (el) => { delete S.rules[el.dataset.k]; save(); ACTS.goRules(); },
 addTrade: () => openForm('Add trade', tradeFields(), (v) => { S.trades.push(Object.assign({ id: uid(), created: Date.now() }, normTrade(v))); save(); render(); toast('Trade added'); }),
 editTrade: (el) => {
 const t = S.trades.find((x) => x.id === el.dataset.id);
 openForm('Edit trade', tradeFields(t), (v) => { Object.assign(t, normTrade(v)); save(); render(); }, [{ label: 'Delete', cls: 'dng', fn: () => { S.trades = S.trades.filter((x) => x.id !== t.id); save(); render(); } }]);
 },
 setPrice: (el) => {
 const s = el.dataset.s;
 openForm('Last price: ' + s, [{ k: 'p', label: 'Current price', type: 'number', value: S.prices[s], req: true }], (v) => { S.prices[s] = +v.p; save(); render(); });
 },
 importTrades: () => $('#trFile').click(),
 exportTrades: () => {
 const rows = [['date', 'symbol', 'side', 'qty', 'price', 'fees', 'realized_pnl']];
 const r = tradingRes();
 S.trades.slice().sort((a, b) => (a.date < b.date ? -1 : 1)).forEach((t) => rows.push([t.date, t.symbol, t.side, t.qty, t.price, t.fees, r.perTrade[t.id] != null ? r.perTrade[t.id] : '']));
 download('trades.csv', Parser.toCSV(rows));
 },
 addDebt: () => openForm('Add friend / loan', [
 { k: 'person', label: 'Person', req: true },
 { k: 'dir', label: 'Type', options: [['owe', 'I borrowed from them'], ['lent', 'I lent to them']] },
 { k: 'amount', label: 'Amount', type: 'number', req: true },
 { k: 'date', label: 'Date', type: 'date', value: today(), req: true },
 { k: 'note', label: 'Note' },
 ], (v) => { S.debts.push({ id: uid(), person: v.person, dir: v.dir, amount: +v.amount, paid: 0, date: v.date, note: v.note }); save(); ACTS.goDebts(); }),
 debt: (el) => {
 const d = S.debts.find((x) => x.id === el.dataset.id);
 const left = d.amount - d.paid;
 openForm(`${d.person}: ${fmt(left)} left`, [{ k: 'pay', label: 'Record a payment', type: 'number', value: left > 0 ? left : '' }], (v) => {
 const p = +v.pay;
 if (p > 0) { d.paid = r2(d.paid + p); save(); ACTS.goDebts(); toast('Payment recorded'); }
 }, [{ label: 'Delete', cls: 'dng', fn: () => { S.debts = S.debts.filter((x) => x.id !== d.id); save(); ACTS.goDebts(); } }]);
 },
 };

 function setHeader(t) { $('#title').textContent = t; }

 document.addEventListener('click', (e) => {
 const tab = e.target.closest('#tabs button');
 if (tab) return go(tab.dataset.tab);
 const el = e.target.closest('[data-act]');
 if (!el) return;
 if (el.dataset.act === 'go') { render(); return; }
 ACTS[el.dataset.act] && ACTS[el.dataset.act](el, e);
 });

 document.addEventListener('submit', (e) => {
 const f = e.target.closest('[data-form]');
 if (!f) return;
 e.preventDefault();
 const d = Object.fromEntries(new FormData(f).entries());
 if (f.dataset.form === 'quick') {
 const tx = addTx({ date: d.date, type: d.type, amount: +d.amount, merchant: d.merchant.trim(), category: d.category, account: d.account.trim(), accountType: /card|credit/i.test(d.account) ? 'card' : 'bank' });
 save(); checkBudgets(tx);
 f.reset(); f.elements.date.value = today();
 toast(`Saved ${fmt(tx.amount)} · ${tx.category}`);
 } else if (f.dataset.form === 'budgets') {
 S.budgets = {};
 Object.keys(d).forEach((k) => { if (+d[k] > 0) S.budgets[k] = +d[k]; });
 save(); toast('Budgets saved'); render();
 }
 });

 document.addEventListener('input', (e) => {
 if (e.target.id === 'q') { UI.q = e.target.value; const pos = e.target.selectionStart; render(); const q = $('#q'); q.focus(); q.setSelectionRange(pos, pos); }
 });
 document.addEventListener('change', (e) => {
 const t = e.target;
 if (t.id === 'actMonth') { UI.actMonth = t.value; render(); }
 else if (t.id === 'cur') { S.settings.currency = t.value; save(); toast('Currency changed (amounts are not converted)'); }
 else if (t.id === 'remTime') { S.settings.remindTime = t.value; save(); }
 else if (t.id === 'remOn') {
 S.settings.remind = t.checked; save();
 if (t.checked && 'Notification' in window && Notification.permission === 'default') Notification.requestPermission();
 } else if (t.id === 'trFile' && t.files[0]) importTrades(t.files[0]);
 else if (t.id === 'restoreFile' && t.files[0]) {
 readFile(t.files[0]).then((txt) => { try { S = Object.assign(blank(), JSON.parse(txt)); save(); render(); toast('Restored'); } catch (err) { toast('Invalid backup file'); } });
 }
 });

 function dailyReminder() {
 const s = S.settings;
 if (!s.remind) return;
 const now = new Date(), t = today();
 const [h, m] = s.remindTime.split(':').map(Number);
 if (s.lastRemind === t || now.getHours() * 60 + now.getMinutes() < h * 60 + m) return;
 s.lastRemind = t; save();
 const sp = sum(S.tx.filter((x) => x.type === 'expense' && x.date === t), (x) => x.amount);
 const n = S.tx.filter((x) => x.date === t).length;
 const body = n ? `You spent ${fmt(sp)} today across ${n} transaction${n > 1 ? 's' : ''}.` : 'Nothing logged today. Add your expenses.';
 notify('Daily expense summary', body); toast(body);
 }

 function handleIncoming() {
 const p = new URLSearchParams(location.search);
 const text = p.get('sms') || [p.get('title'), p.get('text'), p.get('url')].filter(Boolean).join('\n');
 if (!text) return;
 history.replaceState(null, '', location.pathname);
 const r = ingest(text, p.get('sms') ? 'sms' : 'shared');
 UI.addMode = 'paste'; UI.preview = r; UI.tab = 'add';
 setTimeout(() => toast(r.added ? `Added ${r.added} transaction${r.added > 1 ? 's' : ''}` : r.dup ? 'Already recorded' : 'No transaction found in that message'), 300);
 }

 if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
 handleIncoming();
 render();
 dailyReminder();
 setInterval(dailyReminder, 60000);
 document.addEventListener('visibilitychange', () => { if (!document.hidden) { dailyReminder(); if (['today', 'activity'].includes(UI.tab)) render(); } });
})();