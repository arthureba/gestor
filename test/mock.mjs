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
  // o mesmo pagamento chegando no cartão: não é entrada
  { id: 't-cc-pag01', accountId: 'acc-cc', type: 'CREDIT', amount: -900, description: 'Pagamento recebido', date: iso(5), category: 'Credit card payment' },
  // segundo banco (só aparece pra quem conecta o item-456)
  { id: 't-it-sal01', accountId: 'acc-itau', type: 'CREDIT', amount: 1200, description: 'Pix recebido', paymentData: { payer: { name: 'CLIENTE Z', documentNumber: { type: 'CPF', value: '111.222.333-44' } } }, date: iso(4), category: 'Transfers' },
  // a pessoa manda dinheiro da conta de um banco pra conta dela no outro: sai de um, entra no outro
  { id: 't-nu-envio', accountId: 'acc-bank', type: 'DEBIT', amount: 500, description: 'Pix enviado', paymentData: { receiver: { name: 'ANA TESTE', documentNumber: { type: 'CPF', value: '999.888.777-66' } } }, date: iso(2, 14), category: 'Transfers' },
  { id: 't-it-receb', accountId: 'acc-itau', type: 'CREDIT', amount: 500, description: 'Pix recebido', paymentData: { payer: { name: 'ANA TESTE', documentNumber: { type: 'CPF', value: '999.888.777-66' } } }, date: iso(2, 14), category: 'Transfers' },
  // mesmo valor no mesmo dia, mas de outra pessoa: continua sendo entrada
  { id: 't-it-outra', accountId: 'acc-itau', type: 'CREDIT', amount: 150, description: 'Pix recebido', paymentData: { payer: { name: 'BELTRANO', documentNumber: { type: 'CPF', value: '123.456.789-00' } } }, date: iso(1, 12), category: 'Transfers' },
  { id: 't-nu-150', accountId: 'acc-bank', type: 'DEBIT', amount: 150, description: 'Pix enviado', paymentData: { receiver: { name: 'CICLANO', documentNumber: { type: 'CPF', value: '555.444.333-22' } } }, date: iso(1, 11), category: 'Transfers' },
  { id: 't-it-cc01', accountId: 'acc-itau-cc', type: 'DEBIT', amount: 89.9, description: 'MERCADO BOM PRECO', date: iso(3), category: 'Groceries' },
];
// data local de São Paulo, como o servidor (o filtro de datas usa a mesma regra)
const sp = (s) => new Date(Date.parse(s) - 3 * 3600e3).toISOString().slice(0, 10);
const ITEMS = { 'item-123': 'Nubank', 'item-456': 'Itau', 'item-789': 'Inter',
  // quem conecta pelo Meu Pluggy: o conector não diz o banco, o nome sai das contas (api_banco.mjs)
  'item-mp-nu': 'MeuPluggy', 'item-mp-cartao': 'MeuPluggy', 'item-mp-mudo': 'MeuPluggy', 'item-mp-dois': 'MeuPluggy' };
const down = new Set(); // bancos fora do ar (pra testar falha de um banco só)
const ACC = {
  'item-123': [
    { id: 'acc-bank', type: 'BANK', subtype: 'CHECKING_ACCOUNT', name: 'Conta', balance: 1234.56 },
    { id: 'acc-cc', type: 'CREDIT', subtype: 'CREDIT_CARD', name: 'Cartão', marketingName: 'Nubank Ultravioleta', balance: 2100, creditData: { creditLimit: 5000, availableCreditLimit: 2900 } } ],
  'item-456': [
    { id: 'acc-itau', type: 'BANK', subtype: 'CHECKING_ACCOUNT', name: 'Conta corrente', balance: 800 },
    { id: 'acc-itau-cc', type: 'CREDIT', subtype: 'CREDIT_CARD', name: 'Cartão', marketingName: 'Itau Click', balance: 450, creditData: { creditLimit: 3000, availableCreditLimit: 2550 } } ],
  'item-789': [{ id: 'acc-inter', type: 'BANK', subtype: 'CHECKING_ACCOUNT', name: 'Conta', balance: 50 }],
  // código de compensação no transferNumber (260 = Nubank); o cartão sozinho não diria nada
  'item-mp-nu': [
    { id: 'acc-mp-nu', type: 'BANK', subtype: 'CHECKING_ACCOUNT', name: 'Conta corrente', balance: 300, bankData: { transferNumber: '260/0001/1234567-8' } },
    { id: 'acc-mp-nu-cc', type: 'CREDIT', subtype: 'CREDIT_CARD', name: 'Mastercard Gold', balance: 120, creditData: { creditLimit: 1000, availableCreditLimit: 880 } }],
  // só cartão: a marca está no nome
  'item-mp-cartao': [{ id: 'acc-mp-it-cc', type: 'CREDIT', subtype: 'CREDIT_CARD', name: 'Cartão', marketingName: 'Itaú Uniclass Visa Platinum', balance: 80, creditData: { creditLimit: 2000, availableCreditLimit: 1920 } }],
  // nada diz o banco (até o teste ligar o código ou chegar uma transferência)
  'item-mp-mudo': [{ id: 'acc-mp-mudo', type: 'BANK', subtype: 'CHECKING_ACCOUNT', name: 'Conta', balance: 10 }],
  // duas instituições na mesma conexão
  'item-mp-dois': [
    { id: 'acc-mp-d1', type: 'BANK', subtype: 'CHECKING_ACCOUNT', name: 'Conta', balance: 1, bankData: { transferNumber: '077/0001/111111-1' } },
    { id: 'acc-mp-d2', type: 'BANK', subtype: 'CHECKING_ACCOUNT', name: 'Conta', balance: 2, bankData: { transferNumber: '336/0001/222222-2' } }],
};
const ACC_ITEM = Object.fromEntries(Object.entries(ACC).flatMap(([it, as]) => as.map((a) => [a.id, it])));
const pushes = [];
let billDue = -7, billAmt = 1850.4;
let authCalls = 0, patchCalls = 0;
// dado em dia: há quantas horas a Pluggy não traz dado novo (0 = agora); depois de um PATCH, fica "atualizando" 4 s
let velhoH = 0; const atualiza = {}, recusa = new Set();
// a vigia: hora fixa do último dado, conexão caída, e o receptor de push falhando (código e quantas vezes)
let fixo = '', caiu = false, vence = '2027-12-20T00:00:00Z', leituras = 0, pushErro = { code: 0, n: 0 };
// empréstimos de mentira (só quando o teste liga): um pessoal com parcelas atrasadas, um financiamento e um já quitado
let emprOn = false;
// nomes vindos do banco trocados por um texto do teste (ui_xss.py): conta, cartão, conector, empréstimo e investimento
let nomes = '';
const comNome = (l, ...campos) => (nomes ? l.map((x) => { const y = { ...x }; for (const c of campos) if (c in y || c === 'name' || c === 'productName') y[c] = nomes; return y; }) : l);
const LOANS = {
  'item-123': [
    { id: 'loan-pessoal', itemId: 'item-123', productName: 'Empréstimo pessoal', type: 'EMPRESTIMO_CREDITO_PESSOAL_SEM_CONSIGNACAO', kind: 'LOAN', date: iso(0), contractAmount: 5000, dueDate: day(-300) + 'T03:00:00.000Z', CET: 1.6, interestRates: [{ taxType: 'EFFECTIVE', interestRateType: 'COMPOUND', taxPeriodicity: 'YEARLY', preFixedRate: 1.2 }], installments: { totalNumberOfInstallments: 24, paidInstallments: 10, dueInstallments: 12, pastDueInstallments: 2 }, payments: { contractOutstandingBalance: 3480.5, releases: [] } },
    { id: 'loan-carro', itemId: 'item-123', productName: 'Financiamento de veículo', type: 'FINANCIAMENTO_AQUISICAO_BENS_VEICULOS_AUTOMOTORES', kind: 'FINANCING', date: iso(0), contractAmount: 42000, dueDate: day(-840) + 'T03:00:00.000Z', CET: 0.29, interestRates: [{ taxType: 'EFFECTIVE', interestRateType: 'COMPOUND', taxPeriodicity: 'YEARLY', preFixedRate: 0.21 }], installments: { totalNumberOfInstallments: 48, paidInstallments: 20, dueInstallments: 28, pastDueInstallments: 0 }, payments: { contractOutstandingBalance: 18200, releases: [] } },
    { id: 'loan-quitado', itemId: 'item-123', productName: 'Crédito pessoal antigo', kind: 'LOAN', date: iso(0), contractAmount: 1000, installments: { totalNumberOfInstallments: 6, paidInstallments: 6, dueInstallments: 0, pastDueInstallments: 0 }, payments: { contractOutstandingBalance: 0 } }],
};
// assinaturas de mentira (só quando o teste liga): todo mês, mesmo valor; e uma cobrança em dobro
const ASSIN = [
  ...[8, 38, 68].map((d, i) => ({ id: 't-netflix-' + i, accountId: 'acc-cc', type: 'DEBIT', amount: 39.9, description: 'NETFLIX.COM', date: iso(d, 13), category: 'Video streaming' })),
  ...[9, 40, 70].map((d, i) => ({ id: 't-spotify-' + i, accountId: 'acc-cc', type: 'DEBIT', amount: 21.9, description: 'Spotify', date: iso(d, 13), category: 'Music streaming' })),
  ...[11, 41, 72].map((d, i) => ({ id: 't-smartfit-' + i, accountId: 'acc-bank', type: 'DEBIT', amount: 119.9, description: 'SMARTFIT ACADEMIA', date: iso(d, 9), category: 'Sports' })),
  // mesmo valor, mesmo lugar, mesmo dia: cobrada duas vezes
  { id: 't-apple-1', accountId: 'acc-cc', type: 'DEBIT', amount: 49.9, description: 'APPLE.COM/BILL', date: iso(13, 10), category: 'Digital services' },
  { id: 't-apple-2', accountId: 'acc-cc', type: 'DEBIT', amount: 49.9, description: 'APPLE.COM/BILL', date: iso(13, 10), category: 'Digital services' },
  // valor muda todo mês: não é assinatura
  ...[10, 39, 69].map((d, i) => ({ id: 't-mercado-' + i, accountId: 'acc-bank', type: 'DEBIT', amount: [212.4, 187.1, 260][i], description: 'SUPERMERCADO DIA', date: iso(d, 18), category: 'Groceries' })),
  // Pix todo mês pra mesma pessoa: não entra na caça
  ...[12, 42, 73].map((d, i) => ({ id: 't-pixmes-' + i, accountId: 'acc-bank', type: 'DEBIT', amount: 300, description: 'Transferência enviada', paymentData: { receiver: { name: 'DONO DO AP' } }, date: iso(d, 9), category: 'Transfers' })),
];
const send = (res, code, obj) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(obj)); };
http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  let body = Buffer.alloc(0);
  for await (const c of req) body = Buffer.concat([body, c]);
  const p = u.pathname;
  if (p.startsWith('/push/') && pushErro.n > 0) { pushErro.n--; res.writeHead(pushErro.code); return res.end(pushErro.txt || ''); }
  if (p.startsWith('/push/')) { pushes.push({ path: p, headers: req.headers, body: body.toString('base64') }); res.writeHead(201); return res.end(); }
  if (p === '/_pushes') return send(res, 200, pushes.splice(0));
  if (p === '/_add' && req.method === 'POST') { const t = JSON.parse(body.toString()); t.date ||= new Date().toISOString(); tx.push(t); return send(res, 200, { ok: true }); }
  if (p === '/_stats') return send(res, 200, { authCalls, patchCalls, leituras });
  if (p === '/_pusherro') { pushErro = { code: +u.searchParams.get('code') || 503, n: +u.searchParams.get('n') || 0, txt: u.searchParams.get('txt') || '' }; return send(res, 200, pushErro); }
  if (p === '/_nomes') { nomes = u.searchParams.get('t') || ''; return send(res, 200, { ok: true }); }
  // saldo da conta e vencimento da fatura (dias atrás; negativo = no futuro), pra testar o dia de gasto zero
  if (p === '/_set') { if (u.searchParams.has('fixo')) fixo = u.searchParams.get('fixo'); if (u.searchParams.has('caiu')) caiu = u.searchParams.get('caiu') === '1'; if (u.searchParams.has('consent')) vence = u.searchParams.get('consent'); if (u.searchParams.has('compe')) ACC['item-mp-mudo'][0].bankData = { transferNumber: u.searchParams.get('compe') + '/0001/333333-3' }; if (u.searchParams.has('empr')) emprOn = u.searchParams.get('empr') === '1'; if (u.searchParams.has('saldo')) ACC['item-123'][0].balance = +u.searchParams.get('saldo'); if (u.searchParams.has('vence')) billDue = +u.searchParams.get('vence'); if (u.searchParams.has('velho')) { velhoH = +u.searchParams.get('velho'); for (const k in atualiza) delete atualiza[k]; } if (u.searchParams.has('recusa')) { u.searchParams.get('recusa') ? recusa.add(u.searchParams.get('recusa')) : recusa.clear(); } if (u.searchParams.has('assin') && !tx.some((t) => t.id === 't-netflix-0')) tx.push(...ASSIN); if (u.searchParams.has('fatura')) billAmt = +u.searchParams.get('fatura'); return send(res, 200, { ok: true }); }
  if (p === '/_down') { const it = u.searchParams.get('item'); u.searchParams.get('off') ? down.delete(it) : down.add(it); return send(res, 200, { down: [...down] }); }
  if (p === '/auth' && req.method === 'POST') { authCalls++; const j = JSON.parse(body.toString() || '{}'); if (String(j.clientSecret).startsWith('bad')) return send(res, 401, { message: 'invalid' }); return send(res, 200, { apiKey: 'k-' + Date.now() }); }
  if (!req.headers['x-api-key']) return send(res, 403, { message: 'no key' });
  const qi = u.searchParams.get('itemId') || ACC_ITEM[u.searchParams.get('accountId')] || (/^\/items\/([^/]+)$/.exec(p) || [])[1];
  if (qi && down.has(qi)) return send(res, 503, { message: 'banco fora do ar' });
  const im = /^\/items\/([^/]+)$/.exec(p);
  if (im && ITEMS[im[1]]) {
    if (req.method === 'PATCH') { patchCalls++; if (ITEMS[im[1]] === 'MeuPluggy') return send(res, 400, { code: 400, codeDescription: 'MEU_PLUGGY_ITEM_UPDATE_NOT_ALLOWED' }); if (recusa.has(im[1])) return send(res, 400, { message: 'item não atualiza' }); atualiza[im[1]] = Date.now() + 4000; return send(res, 200, { id: im[1], status: 'UPDATING' }); }
    const fim = atualiza[im[1]], ocupado = fim && Date.now() < fim, feito = fim && Date.now() >= fim;
    const last = fixo ? fixo : feito ? new Date(fim).toISOString() : new Date(Date.now() - velhoH * 3600e3).toISOString();
    return send(res, 200, { id: im[1], status: caiu ? 'LOGIN_ERROR' : ocupado ? 'UPDATING' : 'UPDATED', connector: { id: ITEMS[im[1]] === 'MeuPluggy' ? 200 : 1, name: nomes || ITEMS[im[1]] }, lastUpdatedAt: last, nextAutoSyncAt: new Date(Date.now() + 6 * 3600e3).toISOString(), consentExpiresAt: vence });
  }
  if (p === '/items/item-preso') return send(res, 403, { message: 'forbidden' }); // existe, mas não foi liberado pra este acesso
  if (p.startsWith('/items/')) return send(res, 404, { message: 'not found' });
  if (p === '/accounts') return send(res, 200, { results: comNome(ACC[u.searchParams.get('itemId')] || [], 'name', 'marketingName') });
  if (p === '/v2/transactions') {
    leituras++;
    const a = u.searchParams.get('accountId'), from = u.searchParams.get('dateFrom'), to = u.searchParams.get('dateTo'), after = u.searchParams.get('after');
    const all = tx.filter((t) => t.accountId === a && sp(t.date) >= from && sp(t.date) <= (to || '9999'));
    // duas páginas pra testar o cursor
    if (!after && all.length > 2) return send(res, 200, { results: all.slice(0, 2), next: '/v2/transactions?accountId=' + a + '&after=p2' });
    return send(res, 200, { results: after ? all.slice(2) : all, next: null });
  }
  if (p === '/bills') {
    const a = u.searchParams.get('accountId');
    if (a === 'acc-itau-cc') return send(res, 200, { results: [{ id: 'bill-it', dueDate: day(-3) + 'T03:00:00.000Z', totalAmount: 420, minimumPaymentAmount: 60, payments: [] }], totalPages: 1 });
    return send(res, 200, { results: [{ id: 'bill-1', dueDate: day(billDue) + 'T03:00:00.000Z', totalAmount: billAmt, minimumPaymentAmount: 280, payments: [] }], totalPages: 1 });
  }
  if (p === '/loans') {
    const it = u.searchParams.get('itemId');
    if (!emprOn) return send(res, 200, { results: [], totalPages: 1 });
    if (it === 'item-789') return send(res, 404, { message: 'produto não disponível' });
    return send(res, 200, { results: comNome(LOANS[it] || [], 'productName'), totalPages: 1 });
  }
  if (p === '/investments') {
    if (u.searchParams.get('itemId') === 'item-456') return send(res, 200, { results: [{ id: 'inv-it', name: 'CDB', type: 'FIXED_INCOME', balance: 1000 }], totalPages: 1 });
    return send(res, 200, { results: comNome([{ id: 'inv-1', name: 'Caixinha', type: 'FIXED_INCOME', balance: 3200 }], 'name'), totalPages: 1 });
  }
  send(res, 404, { message: 'nope ' + p });
}).listen(PORT, '127.0.0.1', () => console.log('mock on', PORT));
