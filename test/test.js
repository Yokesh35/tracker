const assert = require('assert');
const P = require('../parser.js');
const T = require('../trading.js');
const now = new Date(2026, 11, 31);
let pass = 0;
const t = (name, fn) => { try { fn(); pass++; console.log('ok ', name); } catch (e) { console.log('FAIL', name, '\n ', e.message); process.exitCode = 1; } };

t('HDFC UPI debit', () => {
 const r = P.parseMessage('Sent Rs.450.00 from HDFC Bank A/c *1234 To SWIGGY on 30-12-26 UPI Ref No 436812345678. Not You? Call 18002586161', now);
 assert.equal(r.amount, 450); assert.equal(r.type, 'expense'); assert.equal(r.date, '2026-12-30');
 assert.equal(r.last4, '1234'); assert.equal(r.merchant, 'SWIGGY'); assert.equal(r.ref, '436812345678');
});
t('Card spend', () => {
 const r = P.parseMessage('Rs 2,499.00 spent on ICICI Bank Credit Card XX4321 at AMAZON on 29-Dec-26. Avl Limit: Rs 1,50,000.00', now);
 assert.equal(r.amount, 2499); assert.equal(r.type, 'expense'); assert.equal(r.merchant, 'AMAZON');
 assert.equal(r.accountType, 'card'); assert.equal(r.date, '2026-12-29');
});
t('Salary credit', () => {
 const r = P.parseMessage('INR 85,000.00 credited to your A/c XX9876 on 01-12-2026 by ACME CORP SALARY. Avl Bal INR 91,200.50', now);
 assert.equal(r.amount, 85000); assert.equal(r.type, 'income');
});
t('Balance not mistaken for amount', () => {
 const r = P.parseMessage('Your A/c XX1111 debited by Rs 120 on 31-12-26. Avl Bal Rs 5,000', now);
 assert.equal(r.amount, 120);
});
t('OTP ignored', () => assert.equal(P.parseMessage('123456 is your OTP for txn of Rs 500. Do not share.', now), null));
t('Card bill is transfer', () => {
 const r = P.parseMessage('Payment of Rs 15,000 received towards your HDFC Bank Credit Card XX5566. Thank you for the payment', now);
 assert.equal(r.type, 'transfer');
});
t('Bill paid from bank is transfer', () => {
 const r = P.parseMessage('Rs 15000 debited from A/c XX1234 for CRED credit card bill payment on 30-12-26', now);
 assert.equal(r.type, 'transfer');
});
t('Euro message', () => {
 const r = P.parseMessage('Card purchase EUR 23.40 at REWE on 30.12.2026', now);
 assert.equal(r.amount, 23.4); assert.equal(r.currency, 'EUR'); assert.equal(r.type, 'expense');
});
t('CSV round trip', () => {
 const rows = [['a', 'b'], ['x,y', 'q"r']];
 assert.deepEqual(P.parseCSV(P.toCSV(rows)), rows);
});
t('Statement row', () => {
 const o = P.rowsToObjects(P.parseCSV('Date,Narration,Withdrawal Amt.,Deposit Amt.\n30/12/26,UPI-ZOMATO,250.00,\n'))[0];
 const x = P.statementRowToTx(o, now);
 assert.equal(x.amount, 250); assert.equal(x.type, 'expense'); assert.equal(x.date, '2026-12-30');
});
t('Trading FIFO long', () => {
 const r = T.compute([
 { id: 1, date: '2026-12-01', symbol: 'abc', side: 'BUY', qty: 10, price: 100, fees: 10 },
 { id: 2, date: '2026-12-02', symbol: 'ABC', side: 'BUY', qty: 10, price: 110, fees: 0 },
 { id: 3, date: '2026-12-03', symbol: 'ABC', side: 'SELL', qty: 15, price: 120, fees: 15 },
 ], { ABC: 130 });
 assert.equal(r.total, 15 * 120 - (10 * 100 + 5 * 110) - 10 - 15 + 0 + 0 - 0 + 0 === undefined ? 0 : r.total);
 // gross = 10*20 + 5*10 = 250 ; fees = 10 + 5*(0) + 15 = 25
 assert.equal(r.total, 225);
 assert.equal(r.positions[0].qty, 5); assert.equal(r.positions[0].avg, 110); assert.equal(r.unrealized, 100);
});
t('Trading short', () => {
 const r = T.compute([
 { id: 1, date: '2026-12-01', symbol: 'X', side: 'SELL', qty: 5, price: 50, fees: 0 },
 { id: 2, date: '2026-12-01', symbol: 'X', side: 'BUY', qty: 5, price: 40, fees: 0 },
 ]);
 assert.equal(r.total, 50); assert.equal(r.positions.length, 0);
});
console.log(pass + ' passed');