// Pluggy de mentira + receptor de push, pra testar o servidor sem internet.
import http from 'node:http';
const PORT = 8790;
const spNow = () => new Date(Date.now() - 3 * 3600e3);
const day = (n) => { const d = spNow(); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10); };
const iso = (n, h = 15) => day(n) + 'T' + String(h).padStart(2, '0') + ':10:00.000Z';
let tx = [
  { id: 't-sal-0001', accountId: 'acc-bank', type: 'CREDIT', amount: 3500, description: 'Transferência recebida', paymentData: { payer: { name: 'EMPRESA X LTDA' } }, date: iso(6), category: 'Transfers' },
  { id: 't-ifood-01', accountId: 'acc-cc', type: 'DEBIT', amount: 45.9, description: 'IFD*RESTAURANTE BOM', date: iso(2), category: 'Food delivery' },
  { id: 't-uber-001', accountId: 'acc-cc', type: 'DEBIT', amount: 23.5, description: 'UBER *TRIP', date: iso(1), category: 'Taxi and ride-hailing' },
  { id: 't-pix-cuid', accountId: 'acc-bank', type: 'DEBIT', amount: 150, description: 'Transferência enviada', paymentData: { receiver: { name: 'FULANO DE TAL' } }, date: iso(3), category: 'Transfers' },
  { id: 't-rdb-0001', accountId: 'acc-bank', type: 'DEBIT', amount: 200, description: 'Aplicação RDB', date: iso(4), category: 'Investments' },
  { id: 't-fat-0001', accountId: 'acc-bank', type: 'DEBIT', amount: 900, description: 'Pagamento de fatura', date: iso(5), category: 'Credit card payment' },
];
const pushes = [];
let authCalls = 0, patchCalls = 0;
const send = (res, code, obj) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(obj)); };
http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  let body = Buffer.alloc(0);
  for await (const c of req) body = Buffer.concat([body, c]);
  const p = u.pathname;
  if (p.startsWith('/push/')) { pushes.push({ path: p, headers: req.headers, body: body.toString('base64') }); res.writeHead(201); return res.end(); }
  if (p === '/_pushes') return send(res, 200, pushes.splice(0));
  if (p === '/_add' && req.method === 'POST') { const t = JSON.parse(body.toString()); t.date ||= new Date().toISOString(); tx.push(t); return send(res, 200, { ok: true }); }
  if (p === '/_stats') return send(res, 200, { authCalls, patchCalls });
  if (p === '/auth' && req.method === 'POST') { authCalls++; const j = JSON.parse(body.toString() || '{}'); if (String(j.clientSecret).startsWith('bad')) return send(res, 401, { message: 'invalid' }); return send(res, 200, { apiKey: 'k-' + Date.now() }); }
  if (!req.headers['x-api-key']) return send(res, 403, { message: 'no key' });
  if (p === '/items/item-123') {
    if (req.method === 'PATCH') { patchCalls++; return send(res, 200, { id: 'item-123' }); }
    return send(res, 200, { id: 'item-123', status: 'UPDATED', connector: { name: 'Nubank' }, lastUpdatedAt: new Date().toISOString(), consentExpiresAt: '2027-12-20T00:00:00Z' });
  }
  if (p.startsWith('/items/')) return send(res, 404, { message: 'not found' });
  if (p === '/accounts') return send(res, 200, { results: [
    { id: 'acc-bank', type: 'BANK', subtype: 'CHECKING_ACCOUNT', name: 'Conta', balance: 1234.56 },
    { id: 'acc-cc', type: 'CREDIT', subtype: 'CREDIT_CARD', name: 'Cartão', marketingName: 'Nubank Ultravioleta', balance: 2100, creditData: { creditLimit: 5000, availableCreditLimit: 2900 } } ] });
  if (p === '/v2/transactions') {
    const a = u.searchParams.get('accountId'), from = u.searchParams.get('dateFrom'), to = u.searchParams.get('dateTo'), after = u.searchParams.get('after');
    const all = tx.filter((t) => t.accountId === a && t.date.slice(0, 10) >= from && t.date.slice(0, 10) <= (to || '9999'));
    // duas páginas pra testar o cursor
    if (!after && all.length > 2) return send(res, 200, { results: all.slice(0, 2), next: '/v2/transactions?accountId=' + a + '&after=p2' });
    return send(res, 200, { results: after ? all.slice(2) : all, next: null });
  }
  if (p === '/bills') return send(res, 200, { results: [{ id: 'bill-1', dueDate: day(-7) + 'T03:00:00.000Z', totalAmount: 1850.4, minimumPaymentAmount: 280, payments: [] }], totalPages: 1 });
  if (p === '/investments') return send(res, 200, { results: [{ id: 'inv-1', name: 'Caixinha', type: 'FIXED_INCOME', balance: 3200 }], totalPages: 1 });
  send(res, 404, { message: 'nope ' + p });
}).listen(PORT, '127.0.0.1', () => console.log('mock on', PORT));
