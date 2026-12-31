(function (root) {
 const EPS = 1e-9;
 const r2 = (n) => Math.round(n * 100) / 100;

 function compute(trades, prices) {
prices = prices || {};
 const sorted = trades
 .slice()
 .sort((a, b) => (a.date === b.date ? (a.created || 0) - (b.created || 0) : a.date < b.date ? -1 : 1));
 const books = {};
 const realized = [];
 const perTrade = {};

 for (const t of sorted) {
 const sym = String(t.symbol || '').toUpperCase();
 const qty = Number(t.qty), price = Number(t.price), fees = Number(t.fees || 0);
 if (!sym || !(qty > 0) || !(price >= 0)) continue;
 const lots = (books[sym] = books[sym] || []);
 const feePU = fees / qty;
 let remaining = t.side === 'SELL' ? -qty : qty;

 while (Math.abs(remaining) > EPS && lots.length && Math.sign(lots[0].qty) !== Math.sign(remaining)) {
 const lot = lots[0];
 const m = Math.min(Math.abs(lot.qty), Math.abs(remaining));
 const gross = lot.qty > 0 ? (price - lot.price) * m : (lot.price - price) * m;
 const f = (lot.feePU + feePU) * m;
 const row = { date: t.date, symbol: sym, qty: m, gross: r2(gross), fees: r2(f), pnl: r2(gross - f), tradeId: t.id };
 realized.push(row);
 perTrade[t.id] = r2((perTrade[t.id] || 0) + row.pnl);
 lot.qty -= Math.sign(lot.qty) * m;
 remaining -= Math.sign(remaining) * m;
 if (Math.abs(lot.qty) < EPS) lots.shift();
 }
 if (Math.abs(remaining) > EPS) lots.push({ qty: remaining, price, feePU });
 }

 const positions = [];
 for (const sym of Object.keys(books)) {
 const lots = books[sym];
 if (!lots.length) continue;
 const qty = lots.reduce((s, l) => s + l.qty, 0);
 if (Math.abs(qty) < EPS) continue;
 const cost = lots.reduce((s, l) => s + l.qty * l.price, 0);
 const avg = cost / qty;
 const last = prices[sym] != null && prices[sym] !== '' ? Number(prices[sym]) : null;
 positions.push({ symbol: sym, qty, avg, cost, last, unrealized: last == null ? null : r2((last - avg) * qty) });
 }

 const total = r2(realized.reduce((s, r) => s + r.pnl, 0));
 const wins = realized.filter((r) => r.pnl > 0);
 const losses = realized.filter((r) => r.pnl < 0);
 const bySymbol = {};
 for (const r of realized) bySymbol[r.symbol] = r2((bySymbol[r.symbol] || 0) + r.pnl);
 const byDate = {};
 for (const r of realized) byDate[r.date] = r2((byDate[r.date] || 0) + r.pnl);

 return {
 realized,
 perTrade,
 positions,
 total,
 bySymbol,
 byDate,
 winRate: realized.length ? wins.length / realized.length : 0,
 avgWin: wins.length ? r2(wins.reduce((s, r) => s + r.pnl, 0) / wins.length) : 0,
 avgLoss: losses.length ? r2(losses.reduce((s, r) => s + r.pnl, 0) / losses.length) : 0,
 unrealized: r2(positions.reduce((s, p) => s + (p.unrealized || 0), 0)),
 };
 }

 const api = { compute };
 if (typeof module !== 'undefined' && module.exports) module.exports = api;
 else root.Trading = api;
})(typeof self !== 'undefined' ? self : this);