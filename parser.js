(function (root) {
 const MONTHS = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
 const BANKS = ['HDFC', 'ICICI', 'SBI', 'Axis', 'Kotak', 'IDFC', 'Yes Bank', 'PNB', 'Canara', 'BOB', 'Bank of Baroda', 'IndusInd', 'Federal', 'RBL', 'AU', 'Citi', 'HSBC', 'Amex', 'American Express', 'Standard Chartered', 'Paytm', 'Deutsche', 'Commerzbank', 'ING', 'N26', 'Sparkasse', 'Chase', 'Barclays'];
 const SYMBOLS = { '₹': 'INR', 'rs': 'INR', 'inr': 'INR', '$': 'USD', 'usd': 'USD', 'us$': 'USD', '€': 'EUR', 'eur': 'EUR', '£': 'GBP', 'gbp': 'GBP' };

 const pad = (n) => String(n).padStart(2, '0');
 const iso = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
 const num = (s) => parseFloat(String(s).replace(/,/g, ''));

 function todayISO(now) {
 const d = now || new Date();
 return iso(d.getFullYear(), d.getMonth(), d.getDate());
 }

 function parseDate(t, now) {
 let m = t.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
 if (m) return iso(+m[1], +m[2] - 1, +m[3]);
 m = t.match(/\b(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4}|\d{2})\b/);
 if (m) {
 let d = +m[1], mo = +m[2] - 1, y = +m[3];
 if (y < 100) y += 2000;
 if (mo >= 0 && mo < 12 && d >= 1 && d <= 31) return iso(y, mo, d);
 }
 m = t.match(/\b(\d{1,2})(?:st|nd|rd|th)?[-\s\/]*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[-\s,\/]*(\d{4}|\d{2})?\b/i);
 if (m) {
 const ref = now || new Date();
 let y = m[3] ? +m[3] : ref.getFullYear();
 if (y < 100) y += 2000;
 return iso(y, MONTHS[m[2].toLowerCase()], +m[1]);
 }
 return null;
 }

 function findAmount(t) {
 const re = /(rs\.?|inr|₹|usd|us\$|\$|eur|€|£|gbp)\s*([\d,]+(?:\.\d+)?)/gi;
 let m;
 while ((m = re.exec(t))) {
 const before = t.slice(Math.max(0, m.index - 28), m.index);
 if (/(avl|avail|available|bal|balance|limit|outstanding|total due|min(imum)? due)[^.]{0,20}$/i.test(before)) continue;
 const amount = num(m[2]);
 if (!isNaN(amount) && amount > 0) return { amount, currency: SYMBOLS[m[1].toLowerCase()] || null };
 }
 const m2 = t.match(/\b([\d,]+\.\d{2})\s*(rs|inr|usd|eur)\b/i);
 if (m2) return { amount: num(m2[1]), currency: SYMBOLS[m2[2].toLowerCase()] };
 return null;
 }

 function firstIndex(t, re) {
 const m = re.exec(t);
 return m ? m.index : -1;
 }

 function clean(s) {
 return s.replace(/\s+/g, ' ').replace(/^[\s:\-*]+|[\s.,:;\-*]+$/g, '').trim();
 }

 function findMerchant(t, type) {
 const stop = '(?=\\s+(?:on|via|using|ref|txn|avl|avail|available|upi|from|towards|for|dated|date|at|is|has|bal|balance|if|not|call|sms|block)\\b|\\s*[.,;(]|\\s*$)';
 const tries = type === 'income'
 ? [new RegExp('\\b(?:from|by)\\s+(?:VPA\\s+)?([A-Za-z0-9@&.\'_ -]{2,40}?)' + stop, 'i'), /info[:\-\s]+([^\n.]{2,40})/i]
 : [
 new RegExp('\\b(?:at|@)\\s+([A-Za-z0-9&.\'*_ -]{2,40}?)' + stop, 'i'),
 new RegExp('\\bto\\s+(?:VPA\\s+)?([A-Za-z0-9@&.\'_ -]{2,40}?)' + stop, 'i'),
 /info[:\-\s]+([^\n.]{2,40})/i,
 new RegExp('\\bfor\\s+([A-Za-z0-9&.\'*_ -]{2,40}?)' + stop, 'i'),
 ];
 for (const re of tries) {
 const m = t.match(re);
 if (m) {
 let v = clean(m[1]);
 if (/^(a\/c|account|your|card|bank|the)\b/i.test(v) || v.length < 2) continue;
 v = v.replace(/^UPI[\/-]\d+[\/-]?/i, '');
 return v;
 }
 }
 return '';
 }

 function parseMessage(raw, now) {
 const t = String(raw || '').replace(/\s+/g, ' ').trim();
 if (!t) return null;
 const lower = t.toLowerCase();
 const amt = findAmount(t);
 if (!amt) return null;
 if (/\botp\b|one.time password|verification code/.test(lower) && !/debited|credited|spent/.test(lower)) return null;
 if (/\b(offer|cashback offer|apply now|pre-?approved|loan offer|win)\b/.test(lower) && !/debited|credited|spent|paid/.test(lower)) return null;

 const isCard = /\bcard\b|credit card|\bcc\b/.test(lower);
 const debitIdx = firstIndex(lower, /\b(debited|spent|purchase[d]?|paid|withdrawn|sent|debit|charged|used at|transferred to|payment of|txn of|autopay|auto-debit|mandate)\b/);
 const creditIdx = firstIndex(lower, /\b(credited|received|deposited|refund(?:ed)?|credit of|reversed|reversal|cashback|salary)\b/);

 let type;
 if (isCard && /(payment|paid)\b[^.]*\b(received|credited|successful|processed|posted)|thank you for (the |your )?payment|payment.*towards.*card/.test(lower) && !/spent|purchase/.test(lower)) {
 type = 'transfer';
 } else if (debitIdx === -1 && creditIdx === -1) {
 return null;
 } else if (creditIdx === -1 || (debitIdx !== -1 && debitIdx < creditIdx)) {
 type = 'expense';
 } else {
 type = 'income';
 }
 if (type === 'expense' && /credit card (bill|payment)|cc bill|card bill|cred club|cred\.club|\bcred\b.*bill/.test(lower)) type = 'transfer';

 let bank = '';
 for (const b of BANKS) {
 if (new RegExp('\\b' + b.replace(/ /g, '\\s') + '\\b', 'i').test(t)) { bank = b; break; }
 }
 const acc = t.match(/(?:a\/c|acct?|account|card)\s*(?:no\.?|number)?\s*(?:ending(?: with)?|xx+|x+|\*+|#)?\s*[:\-]?\s*([xX*]*\d{3,4})\b/i);
 const last4 = acc ? acc[1].replace(/\D/g, '').slice(-4) : '';
 const accountType = isCard ? 'card' : 'bank';
 const account = last4 ? `${bank || (isCard ? 'Card' : 'Account')} ${last4}` : bank;

 const ref = (t.match(/(?:ref(?:erence)?(?:\s*(?:no|number|id))?|rrn|utr|txn\s*id|transaction id|upi ref)[\s:.#-]*([A-Za-z0-9]{6,})/i) || [])[1] || '';
 const date = parseDate(t, now) || todayISO(now);
 let merchant = findMerchant(t, type);
 if (type === 'transfer' && !merchant) merchant = bank ? `${bank} card bill` : 'Card bill payment';

 let confidence = 0.4;
 if (merchant) confidence += 0.2;
 if (last4 || bank) confidence += 0.15;
 if (ref) confidence += 0.1;
 if (/(debited|credited|spent|received|paid)/.test(lower)) confidence += 0.15;

 return {
 amount: amt.amount,
 currency: amt.currency,
 type,
 date,
 merchant,
 account,
 accountType,
 bank,
 last4,
 ref,
 raw: String(raw).trim(),
 confidence: Math.min(1, +confidence.toFixed(2)),
 };
 }

 function splitMessages(text) {
 const parts = String(text || '').split(/\n\s*\n+/).map((s) => s.trim()).filter(Boolean);
 return parts.length ? parts : [];
 }

 function parseCSV(text) {
 text = String(text || '').replace(/^\uFEFF/, '');
 const first = text.split(/\r?\n/)[0] || '';
 const counts = { ',': 0, ';': 0, '\t': 0 };
 for (const ch of first) if (ch in counts) counts[ch]++;
 const delim = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
 const rows = [];
 let row = [], cur = '', q = false;
 for (let i = 0; i < text.length; i++) {
 const c = text[i];
 if (q) {
 if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; }
 else cur += c;
 } else if (c === '"') q = true;
 else if (c === delim) { row.push(cur); cur = ''; }
 else if (c === '\n' || c === '\r') {
 if (c === '\r' && text[i + 1] === '\n') i++;
 row.push(cur); cur = '';
 if (row.some((x) => x.trim() !== '')) rows.push(row);
 row = [];
 } else cur += c;
 }
 row.push(cur);
 if (row.some((x) => x.trim() !== '')) rows.push(row);
 return rows;
 }

 function toCSV(rows) {
 return rows.map((r) => r.map((v) => {
 const s = v == null ? '' : String(v);
 return /[",\n\r;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
 }).join(',')).join('\r\n');
 }

 function rowsToObjects(rows) {
 if (!rows.length) return [];
 const head = rows[0].map((h) => h.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''));
 return rows.slice(1).map((r) => {
 const o = {};
 head.forEach((h, i) => { o[h] = (r[i] || '').trim(); });
 return o;
 });
 }

 function pick(o, keys) {
 for (const k of keys) if (o[k] !== undefined && o[k] !== '') return o[k];
 return '';
 }

 function statementRowToTx(o, now) {
 const dateRaw = pick(o, ['date', 'txn_date', 'transaction_date', 'value_date', 'posting_date', 'booking_date', 'buchungstag', 'datum']);
 const date = parseDate(dateRaw, now);
 if (!date) return null;
 const desc = pick(o, ['description', 'narration', 'details', 'particulars', 'merchant', 'transaction_details', 'remarks', 'verwendungszweck', 'beschreibung']);
 const debit = num(pick(o, ['debit', 'withdrawal', 'withdrawal_amt', 'withdrawal_amount', 'debit_amount', 'dr', 'soll']) || 0);
 const credit = num(pick(o, ['credit', 'deposit', 'deposit_amt', 'deposit_amount', 'credit_amount', 'cr', 'haben']) || 0);
 let amount = 0, type = 'expense';
 if (debit > 0) { amount = debit; type = 'expense'; }
 else if (credit > 0) { amount = credit; type = 'income'; }
 else {
 const a = num(pick(o, ['amount', 'amt', 'betrag']).replace(/[^\d.,-]/g, '') || 0);
 if (!a) return null;
 const dc = pick(o, ['type', 'dr_cr', 'cr_dr', 'transaction_type']).toLowerCase();
 if (/cr|credit|income/.test(dc) && !/debit|dr\b/.test(dc)) type = 'income';
 else if (/dr|debit|expense/.test(dc)) type = 'expense';
 else type = a < 0 ? 'expense' : 'income';
 amount = Math.abs(a);
 }
 if (type === 'expense' && /credit card (bill|payment)|cc bill|card bill|autopay/i.test(desc)) type = 'transfer';
 return { date, type, amount, merchant: desc.slice(0, 80), raw: desc, ref: pick(o, ['ref_no', 'reference', 'cheque_ref_no', 'chq_ref_no', 'utr']) };
 }

 const api = { parseMessage, splitMessages, parseDate, parseCSV, toCSV, rowsToObjects, pick, statementRowToTx, todayISO };
 if (typeof module !== 'undefined' && module.exports) module.exports = api;
 else root.Parser = api;
})(typeof self !== 'undefined' ? self : this);