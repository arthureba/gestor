// Teste de ponta a ponta do servidor rodando local (wrangler dev) contra a Pluggy de mentira.
import crypto from 'node:crypto';
const B = 'http://127.0.0.1:8787', M = 'http://127.0.0.1:8790';
let fails = 0;
const ok = (c, msg) => { console.log((c ? '  ok  ' : '  FAIL') + ' ' + msg); if (!c) fails++; };
async function call(path, { tok, method, body, raw, ctype, cookie } = {}) {
  const h = {};
  if (tok) h.authorization = 'Bearer ' + tok;
  if (cookie) h.cookie = cookie;
  if (body !== undefined && !raw) h['content-type'] = 'application/json';
  if (raw) h['content-type'] = ctype;
  const r = await fetch(B + path, { method: method || (body !== undefined || raw ? 'POST' : 'GET'), headers: h, body: raw || (body !== undefined ? JSON.stringify(body) : undefined) });
  let j = null; const t = await r.text(); try { j = JSON.parse(t); } catch { j = t; }
  return { s: r.status, j, h: r.headers };
}
const b64u = (b) => Buffer.from(b).toString('base64url');

// decifra a notificação como o celular faria (RFC 8291 / 8188)
async function decrypt(bodyB64, sub) {
  const buf = Buffer.from(bodyB64, 'base64');
  const salt = buf.subarray(0, 16), idlen = buf[20], asPub = buf.subarray(21, 21 + idlen), ct = buf.subarray(21 + idlen);
  const ecdh = crypto.createECDH('prime256v1'); ecdh.setPrivateKey(sub.priv);
  const secret = ecdh.computeSecret(asPub);
  const keyInfo = Buffer.concat([Buffer.from('WebPush: info\0'), sub.pub, asPub]);
  const ikm = Buffer.from(crypto.hkdfSync('sha256', secret, sub.auth, keyInfo, 32));
  const cek = Buffer.from(crypto.hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: aes128gcm\0'), 16));
  const nonce = Buffer.from(crypto.hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: nonce\0'), 12));
  const d = crypto.createDecipheriv('aes-128-gcm', cek, nonce);
  d.setAuthTag(ct.subarray(ct.length - 16));
  const pt = Buffer.concat([d.update(ct.subarray(0, ct.length - 16)), d.final()]);
  let end = pt.length - 1; while (end > 0 && pt[end] === 0) end--;
  return JSON.parse(pt.subarray(0, end).toString());
}

console.log('— páginas');
let r = await fetch(B + '/'); let html = await r.text();
ok(r.status === 200 && html.includes('/shim.js') && !/belvo/i.test(html), 'app abre, com a ponte e sem resto do banco antigo');
ok((r.headers.get('content-security-policy') || '').includes("connect-src 'self'"), 'proteção de conteúdo ativa');
for (const f of ['/shim.js', '/sw.js', '/manifest.webmanifest', '/icon-180.png']) { const x = await fetch(B + f); ok(x.status === 200, 'arquivo ' + f); }

console.log('— entrada e convites');
r = await call('/api/data'); ok(r.s === 401, 'sem chave não entra');
r = await call('/api/register', { body: {} }); const A = r.j.token; ok(r.s === 200 && r.j.role === 'owner' && A, 'primeira pessoa vira dona');
ok((r.h.get('set-cookie') || '').includes('HttpOnly'), 'cookie das fotos é HttpOnly');
r = await call('/api/register', { body: {} }); ok(r.s === 403, 'segunda pessoa sem convite é barrada');
r = await call('/api/invite', { tok: A, method: 'POST' }); const code = r.j.code; ok(/^[A-Z2-9]{6}$/.test(code || ''), 'convite criado: ' + code);
r = await call('/api/register', { body: { invite: code.toLowerCase() } }); const Bt = r.j.token; ok(r.s === 200 && r.j.role === 'user', 'amiga entra com o convite');
r = await call('/api/register', { body: { invite: code } }); ok(r.s === 403, 'convite não vale duas vezes');
r = await call('/api/invite', { tok: Bt, method: 'POST' }); ok(r.s === 403, 'amiga não cria convite');
r = await call('/api/login', { body: { token: A } }); ok(r.s === 200 && r.j.role === 'owner', 'entrar com a chave');
r = await call('/api/login', { body: { token: A.slice(0, -2) + 'xx' } }); ok(r.s === 401, 'chave errada não entra');

console.log('— dados separados');
r = await call('/api/state', { tok: A, method: 'PUT', body: { data: { cuidado: { nome: 'Fulano', busca: 'FULANO', desc: 'Pix pro Fulano' }, budgets: { comida: 1200, transporte: 800, cuid: 1000 }, perfil: { tom: 'pistola' } } } });
ok(r.s === 200 && r.j.rev === 1, 'guarda as configurações (rev 1)');
r = await call('/api/doc/debts/divida0001', { tok: A, method: 'PUT', body: { data: { name: 'Cartão', total: 900, paid: 100 } } }); ok(r.j.rev === 2, 'guarda dívida');
r = await call('/api/doc/debts/divida0001', { tok: A, method: 'PATCH', body: { patch: { paid: 300 } } }); ok(r.j.rev === 3, 'atualiza dívida');
r = await call('/api/data', { tok: A }); ok(r.j.state?.cuidado?.busca === 'FULANO' && r.j.cols?.debts?.[0]?.paid === 300 && r.j.cols.debts[0].name === 'Cartão', 'lê de volta');
r = await call('/api/data?rev=3', { tok: A }); ok(r.j.same === true, 'sem mudança, resposta curta');
r = await call('/api/data', { tok: Bt }); ok(r.j.state === null && !r.j.cols?.debts, 'amiga não vê nada da dona');
r = await call('/api/doc/debts/divida0001', { tok: Bt, method: 'DELETE' }); r = await call('/api/data', { tok: A }); ok(r.j.cols?.debts?.length === 1, 'amiga não apaga dado da dona');
r = await call('/api/doc/hack/divida0001', { tok: A, method: 'PUT', body: { data: {} } }); ok(r.s === 400, 'coleção estranha é recusada');
r = await call('/api/doc/debts/a%2F..', { tok: A, method: 'PUT', body: { data: {} } }); ok(r.s === 400, 'id estranho é recusado');
r = await call('/api/doc/debts/das', { tok: A, method: 'PUT', body: { data: { name: 'curto' } } }); ok(r.s === 200, 'id curto vale');
r = await call('/api/doc/debts/das', { tok: A, method: 'DELETE' });

console.log('— banco (Pluggy de mentira)');
r = await call('/api/bank', { tok: A, body: { tool: 'list_connections', input: {} } }); ok(r.s === 200 && r.j.payload.items.length === 0, 'sem banco: lista vazia');
r = await call('/api/bank/config', { tok: A, body: { clientId: 'client-abc-123', clientSecret: 'bad-secret-123', itemId: 'item-123' } }); ok(r.s === 400 && r.j.error.code === 'needs_reauth', 'segredo errado é recusado: ' + r.j.error?.message);
r = await call('/api/bank/config', { tok: A, body: { clientId: 'client-abc-123', clientSecret: 'segredo-bom-123', itemId: 'item-999' } }); ok(r.s === 400 && r.j.error.code === 'not_found', 'item errado é recusado');
r = await call('/api/bank/config', { tok: A, body: { clientId: 'client-abc-123', clientSecret: 'segredo-bom-123', itemId: 'item-preso' } }); ok(r.s === 400 && r.j.error.code === 'item', 'o acesso entrou, mas a Pluggy não liberou o Item ID: a culpa não cai no Client ID');
r = await call('/api/bank/config', { tok: A, body: { clientId: 'client-abc-123', clientSecret: 'segredo-bom-123', itemId: 'item-123' } }); ok(r.s === 200 && r.j.institution === 'Nubank', 'conecta: ' + JSON.stringify(r.j));
r = await call('/api/bank/config', { tok: A }); ok(r.j.connected && !JSON.stringify(r.j).includes('segredo'), 'o segredo nunca volta pro app');
r = await call('/api/bank/config', { tok: Bt }); ok(r.j.connected === false, 'banco da dona não aparece pra amiga');
const T = async (tool, input) => (await call('/api/bank', { tok: A, body: { tool, input } })).j.payload;
let p = await T('list_connections', {}); ok(p.items[0].institution.display_name === 'Nubank' && p.items[0].status === 'valid', 'conexão válida');
p = await T('open_finance_list_accounts', {}); const ch = p.items.find((a) => a.category === 'CHECKING_ACCOUNT'), cc = p.items.find((a) => a.category === 'CREDIT_CARD');
ok(ch.balance.current === 1234.56 && cc.balance.current === 2100 && cc.credit_data.credit_limit === 5000, 'saldo, cartão usado e limite');
const sp = new Date(Date.now() - 3 * 3600e3), today = sp.toISOString().slice(0, 10), from = new Date(sp - 40 * 864e5).toISOString().slice(0, 10);
p = await T('open_finance_list_transactions', { start_date: from, end_date: today });
const byId = Object.fromEntries(p.items.map((t) => [t.transaction_id, t]));
ok(p.items.length === 9, 'todas as movimentações, passando de página: ' + p.items.length);
ok(byId['t-cc-pag01'].type === 'TRANSFER' && byId['t-cc-pag01'].internal === 'fatura', 'pagamento chegando no cartão não vira entrada');
ok(byId['t-fat-0001'].type === 'OUTFLOW' && byId['t-fat-0001'].internal === 'fatura' && byId['t-fat-0001'].pair === 't-cc-pag01', 'a fatura paga fica marcada pra não contar duas vezes');
ok(byId['t-nu-envio'].type === 'OUTFLOW' && !byId['t-nu-envio'].internal, 'Pix pra outra conta sem o outro banco conectado: continua saída');
ok(byId['t-ifood-01'].connection_id === 'item-123' && byId['t-ifood-01'].institution === 'Nubank', 'cada movimentação diz de que banco é');
ok(byId['t-ifood-01'].type === 'OUTFLOW' && byId['t-ifood-01'].category === 'Food & Groceries' && byId['t-ifood-01'].account_type === 'CREDIT', 'compra no cartão vira saída de comida');
ok(byId['t-sal-0001'].type === 'INFLOW' && byId['t-sal-0001'].description.includes('EMPRESA X'), 'salário vira entrada com o nome de quem pagou');
ok(byId['t-pix-cuid'].description.includes('FULANO'), 'pix leva o nome de quem recebeu');
ok(/FATURA/i.test(byId['t-fat-0001'].description) && /Aplica/i.test(byId['t-rdb-0001'].description), 'fatura e aplicação reconhecidas');
p = await T('open_finance_list_bills', {}); ok(p.items[0].total_amount === 1850.4 && p.items[0].minimum_amount === 280, 'fatura');
p = await T('open_finance_list_investments', {}); ok(p.items[0].balance.gross_value === 3200, 'caixinhas');
r = await call('/api/bank', { tok: A, body: { tool: 'apagar_tudo', input: {} } }); ok(r.s === 409 && r.j.error.code === 'unknown_tool', 'ferramenta desconhecida é recusada');

console.log('— vários bancos');
r = await call('/api/bank/config/item', { tok: A, body: { itemId: 'item-456' } }); ok(r.s === 200 && r.j.institution === 'Itau' && r.j.banks === 2, 'segundo banco, com o mesmo acesso: ' + JSON.stringify(r.j));
r = await call('/api/bank/config/item', { tok: A, body: { itemId: 'item-456' } }); ok(r.s === 400 && r.j.error.code === 'dup', 'o mesmo banco não entra duas vezes');
r = await call('/api/bank/config/item', { tok: A, body: { itemId: 'item-998' } }); ok(r.s === 400 && r.j.error.code === 'not_found', 'banco que não existe é recusado');
r = await call('/api/bank/config/item', { tok: A, body: { itemId: 'item-preso' } }); ok(r.s === 400 && r.j.error.code === 'item', 'outro banco que a Pluggy não liberou: diz que é o Item ID, não o acesso');
r = await call('/api/bank/config/item', { tok: A, body: { itemId: 'x' } }); ok(r.s === 400 && r.j.error.code === 'format', 'código pela metade é recusado');
r = await call('/api/bank/config/item', { tok: Bt, body: { itemId: 'item-456' } }); ok(r.s === 400 && r.j.error.code === 'not_configured', 'amiga sem banco não usa o acesso da dona');
r = await call('/api/bank/config', { tok: A }); ok(r.j.banks.length === 2 && r.j.banks[1].institution === 'Itau' && r.j.max === 3 && !JSON.stringify(r.j).includes('segredo'), 'lista dos bancos, sem o segredo');
p = await T('list_connections', {}); ok(p.items.length === 2 && p.items.every((c) => c.status === 'valid') && p.items[1].institution.display_name === 'Itau', 'duas conexões válidas');
p = await T('open_finance_list_accounts', {});
const contas = p.items.filter((a) => a.category === 'CHECKING_ACCOUNT'), cartoes = p.items.filter((a) => a.category === 'CREDIT_CARD');
ok(contas.length === 2 && cartoes.length === 2 && Math.abs(contas.reduce((s, a) => s + a.balance.current, 0) - 2034.56) < 0.001, 'duas contas e dois cartões; saldo somado R$ 2.034,56');
ok(p.items.every((a) => a.connection_id && a.institution) && !(p.avisos || []).length, 'cada conta diz de que banco é');
p = await T('open_finance_list_transactions', { start_date: from, end_date: today });
const tx2 = Object.fromEntries(p.items.map((t) => [t.transaction_id, t]));
ok(p.items.length === 13, 'movimentações dos dois bancos juntas: ' + p.items.length);
ok(tx2['t-nu-envio'].type === 'TRANSFER' && tx2['t-it-receb'].type === 'TRANSFER' && tx2['t-nu-envio'].internal === 'contas' && tx2['t-nu-envio'].dir === 'out' && tx2['t-it-receb'].dir === 'in' && tx2['t-nu-envio'].pair === 't-it-receb', 'Pix de uma conta sua pra outra não vira gasto nem entrada');
ok(tx2['t-it-outra'].type === 'INFLOW' && tx2['t-nu-150'].type === 'OUTFLOW', 'mesmo valor e mesmo dia, mas outra pessoa: continua gasto e entrada');
ok(tx2['t-it-sal01'].type === 'INFLOW' && tx2['t-it-cc01'].institution === 'Itau' && tx2['t-it-cc01'].account_type === 'CREDIT', 'entrada e compra no cartão do outro banco');
ok(!p.items.some((t) => '_pd' in t || '_rd' in t || '_pn' in t || '_rn' in t), 'CPF e nome usados na comparação não vão pro app');
p = await T('open_finance_list_bills', {}); ok(p.items.length === 2 && p.items.some((b) => b.institution === 'Itau' && b.total_amount === 420 && b.card_name === 'Itau Click'), 'faturas dos dois cartões');
p = await T('open_finance_list_investments', {}); ok(p.items.length === 2 && p.items.reduce((s, i) => s + i.balance.gross_value, 0) === 4200, 'caixinhas dos dois bancos');
r = await call('/api/bank/config/item', { tok: A, body: { itemId: 'item-789' } }); ok(r.j.banks === 3, 'terceiro banco');
r = await call('/api/bank/config/item', { tok: A, body: { itemId: 'item-997' } }); ok(r.s === 400 && r.j.error.code === 'limit', 'quarto banco passa do limite');
await fetch(M + '/_down?item=item-789');
p = await T('open_finance_list_accounts', {}); ok(p.items.length === 4 && p.avisos.length === 1 && p.avisos[0].institution === 'Inter', 'um banco fora do ar não derruba os outros: ' + JSON.stringify(p.avisos));
p = await T('open_finance_list_transactions', { start_date: from, end_date: today }); ok(p.items.length === 13 && p.avisos.length === 1, 'movimentações dos outros bancos chegam mesmo assim');
p = await T('list_connections', {}); ok(p.items.length === 3 && p.items.find((c) => c.connection_id === 'item-789').status === 'invalid', 'o banco fora do ar aparece com problema');
await fetch(M + '/_down?item=item-789&off=1');
r = await call('/api/bank/config/item/item-789', { tok: A, method: 'DELETE' }); ok(r.j.banks === 2, 'tira um banco');
r = await call('/api/bank/config/item/item-789', { tok: A, method: 'DELETE' }); ok(r.s === 404, 'tirar de novo: já saiu');
r = await call('/api/bank/config', { tok: A, body: { clientId: 'client-abc-123', clientSecret: 'segredo-bom-123', itemId: 'item-123' } }); ok(r.j.banks === 2, 'reconectar com os mesmos códigos mantém os outros bancos');

console.log('— fotos');
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
r = await call('/api/assets', { tok: A, raw: png, ctype: 'image/png' }); const pid = r.j.id; ok(r.s === 200 && pid, 'foto guardada');
r = await call('/api/assets', { tok: A, raw: Buffer.from('<svg/>'), ctype: 'image/svg+xml' }); ok(r.s === 400, 'svg é recusado');
let x = await fetch(B + '/api/a/' + pid, { headers: { cookie: 'gt=' + encodeURIComponent(A) } }); ok(x.status === 200 && x.headers.get('content-type') === 'image/png', 'foto abre com o cookie da dona');
x = await fetch(B + '/api/a/' + pid); ok(x.status === 401, 'sem cookie não abre');
x = await fetch(B + '/api/a/' + pid, { headers: { cookie: 'gt=' + encodeURIComponent(Bt) } }); ok(x.status === 404, 'amiga não abre foto da dona');

console.log('— notificações');
r = await call('/api/push/key'); const key = r.j.key; ok(Buffer.from(key, 'base64url').length === 65, 'chave pública do servidor');
const ecdh = crypto.createECDH('prime256v1'); ecdh.generateKeys();
const sub = { pub: ecdh.getPublicKey(), priv: ecdh.getPrivateKey(), auth: crypto.randomBytes(16) };
const subscription = { endpoint: M.replace('http:', 'https:') + '/push/aparelho1', keys: { p256dh: b64u(sub.pub), auth: b64u(sub.auth) } };
r = await call('/api/push/sub', { tok: A, body: { subscription: { endpoint: 'http://evil.example/x', keys: subscription.keys } } }); ok(r.s === 400, 'endereço estranho de push é recusado');
r = await call('/api/push/sub', { tok: A, body: { subscription } }); ok(r.j.ok, 'aparelho inscrito');
await fetch(M + '/_pushes');
r = await call('/api/push/test', { tok: A, method: 'POST' }); ok(r.j.sent === 1, 'teste enviado');
let ps = await (await fetch(M + '/_pushes')).json();
ok(ps.length === 1 && ps[0].headers['content-encoding'] === 'aes128gcm' && /^vapid t=/.test(ps[0].headers.authorization || ''), 'chegou cifrada e assinada');
let msg = await decrypt(ps[0].body, sub); ok(msg.title === 'Notificações ligadas', 'decifra: ' + msg.title);
r = await call('/api/push/checkin', { tok: A, method: 'POST' }); ok(r.j.seeded >= 1, 'primeira olhada só marca o que já existe: ' + JSON.stringify(r.j));
ps = await (await fetch(M + '/_pushes')).json(); ok(ps.length === 0, 'sem enxurrada de avisos antigos');
const now = new Date().toISOString();
await fetch(M + '/_add', { method: 'POST', body: JSON.stringify({ id: 't-new-ifood', accountId: 'acc-cc', type: 'DEBIT', amount: 62, description: 'IFD*PIZZARIA', date: now, category: 'Food delivery' }) });
await fetch(M + '/_add', { method: 'POST', body: JSON.stringify({ id: 't-new-cuid1', accountId: 'acc-bank', type: 'DEBIT', amount: 120, description: 'Transferência enviada', paymentData: { receiver: { name: 'Fulano de Tal' } }, date: now, category: 'Transfers' }) });
await fetch(M + '/_add', { method: 'POST', body: JSON.stringify({ id: 't-new-sal01', accountId: 'acc-bank', type: 'CREDIT', amount: 800, description: 'Pix recebido', paymentData: { payer: { name: 'CLIENTE Y' } }, date: now, category: 'Transfers' }) });
r = await call('/api/push/checkin', { tok: A, method: 'POST' }); ok(r.j.news === 3 && r.j.sent === 3, 'três novidades, três avisos: ' + JSON.stringify(r.j));
ps = await (await fetch(M + '/_pushes')).json();
const msgs = await Promise.all(ps.map((q) => decrypt(q.body, sub)));
for (const m of msgs) console.log('       ↳', m.title, '·', m.body);
ok(msgs.some((m) => m.title === 'O Dito deixou um recado' && !/fulano|R\$|\d|gasto/i.test(m.title + m.body)), 'o cuidado chega neutro: sem nome, sem valor');
ok(msgs.some((m) => /Caiu R\$ 800/.test(m.title)), 'entrada avisada');
ok(msgs.some((m) => /R\$ 62/.test(m.title) && /teto/i.test(m.body + m.title) === false || /comida/.test(m.body)), 'comida com o total do mês');
r = await call('/api/push/checkin', { tok: A, method: 'POST' }); ok(r.j.news === 0, 'não repete aviso');
r = await call('/api/push/checkin', { tok: Bt, method: 'POST' }); ok(r.j.skip, 'amiga sem banco: nada acontece');

console.log('— a vigia (de 15 em 15 minutos)');
await fetch(M + '/_add', { method: 'POST', body: JSON.stringify({ id: 't-new-uber2', accountId: 'acc-cc', type: 'DEBIT', amount: 31, description: 'UBER *TRIP', date: new Date().toISOString(), category: 'Taxi and ride-hailing' }) });
x = await fetch(B + '/__scheduled?cron=' + encodeURIComponent('6,21,36,51 * * * *')); ok(x.status === 200, 'rotina disparada');
await new Promise((res) => setTimeout(res, 2500));
ps = await (await fetch(M + '/_pushes')).json(); const m2 = await Promise.all(ps.map((q) => decrypt(q.body, sub)));
ok(m2.length === 1 && /R\$ 31/.test(m2[0].title), 'a rotina avisou do uber: ' + (m2[0] && m2[0].title));

console.log('— cuidado pelo código de quem recebe (sem nome guardado)');
{
  const salC = 'ab'.repeat(16), codigo = (n) => crypto.createHash('sha256').update(salC + ':' + n).digest('hex');
  const antes = (await call('/api/data', { tok: A })).j.state.cuidado;
  const poeC = (c) => call('/api/state', { tok: A, method: 'PATCH', body: { patch: { cuidado: c } } });
  await poeC({ v: 2, nome: 'Cuidado', desc: 'esse gasto', m: 'parar', em: '2026-01-01', s: salC, h: [codigo('CICRANO MODELO')], x: [] });
  const nova = (o) => fetch(M + '/_add', { method: 'POST', body: JSON.stringify({ accountId: 'acc-bank', date: new Date().toISOString(), category: 'Transfers', ...o }) });
  const manda = async () => { r = await call('/api/push/checkin', { tok: A, method: 'POST' }); return Promise.all((await (await fetch(M + '/_pushes')).json()).map((q) => decrypt(q.body, sub))); };
  await nova({ id: 't-cod-1', type: 'DEBIT', amount: 310, description: 'Transferência enviada', paymentData: { receiver: { name: 'Cicrano Modelo' } } });
  await nova({ id: 't-cod-2', type: 'DEBIT', amount: 320, description: 'PIX TRANSF CICRANO MODELO 12/12' });
  await nova({ id: 't-cod-3', type: 'CREDIT', amount: 330, description: 'Pix recebido', paymentData: { payer: { name: 'CICRANO MODELO' } } });
  let c = await manda(); for (const m of c) console.log('       ↳', m.title, '·', m.body);
  ok(c.length === 3 && !c.some((m) => /cicrano/i.test(m.title + m.body)), 'nenhum aviso leva o nome');
  ok(c.filter((m) => m.title === 'O Dito deixou um recado' && !/R\$|\d/.test(m.title + m.body)).length === 2, 'os dois jeitos de o banco escrever o nome dão no mesmo código, e o valor não aparece');
  ok(c.some((m) => m.title === 'Caiu R$ 330' && /Entrou na conta/.test(m.body)), 'dinheiro que volta dessa pessoa também chega sem nome');
  await nova({ id: 't-cod-4', type: 'DEBIT', amount: 340, description: 'Transferência enviada', paymentData: { receiver: { name: 'CICRANO OUTRO' } } });
  c = await manda(); ok(c.length === 1 && /Saiu R\$ 340/.test(c[0].title) && /Cicrano Outro/.test(c[0].body), 'nome parecido não entra no cuidado');
  // dado estragado não derruba a vigia
  for (const [i, ruim] of [{ h: 'x', s: salC }, { h: [1, null], s: 5 }, { h: [] }].entries()) { await poeC({ v: 2, ...ruim }); await nova({ id: 't-cod-r' + i, type: 'DEBIT', amount: 41 + i, description: 'Pix enviado', paymentData: { receiver: { name: 'LOJA QUALQUER' } } }); c = await manda(); ok(r.s === 200 && c.length === 1, 'cuidado estragado (' + (i + 1) + '): o aviso sai normal'); }
  await poeC(antes);
}

console.log('— cópia');
r = await call('/api/export', { tok: A }); ok(r.j.version === 1 && r.j.state.cuidado && r.j.cols.debts.length === 1, 'baixa a cópia');
const copia = r.j;
ok(Array.isArray(copia.assets) && copia.assets.length === 1 && copia.assets[0].b64.length > 50, 'a cópia leva as fotos');
r = await call('/api/import', { tok: Bt, body: copia }); ok(r.j.imported >= 3, 'amiga traz uma cópia pro espaço dela');
x = await fetch(B + '/api/a/' + copia.assets[0].id, { headers: { cookie: 'gt=' + encodeURIComponent(Bt) } }); ok(x.status === 200 && Buffer.from(await x.arrayBuffer()).equals(png), 'foto veio junto, igualzinha');
r = await call('/api/data', { tok: Bt }); ok(r.j.cols.debts.length === 1, 'cópia chegou no espaço da amiga');
r = await call('/api/data', { tok: A }); ok(r.j.cols.debts.length === 1, 'espaço da dona igual');

console.log('— reiniciar do zero (só a dona)');
r = await call('/api/reset', { tok: Bt, body: { bank: true } }); ok(r.s === 403, 'amiga não reinicia');
r = await call('/api/data', { tok: Bt }); ok(r.j.cols.debts.length === 1, 'e os dados da amiga continuam');
r = await call('/api/reset', { tok: A, body: { bank: false } }); ok(r.s === 200 && r.j.ok && r.j.bank === true, 'reinicia mantendo o banco: ' + JSON.stringify(r.j));
r = await call('/api/data', { tok: A }); ok(r.j.state === null && !Object.keys(r.j.cols || {}).length, 'tudo apagado');
r = await call('/api/bank/config', { tok: A }); ok(r.j.connected === true, 'banco continua conectado');
x = await fetch(B + '/api/a/' + copia.assets[0].id, { headers: { cookie: 'gt=' + encodeURIComponent(A) } }); ok(x.status === 404, 'fotos apagadas');
r = await call('/api/reset', { tok: A, body: { bank: true } }); ok(r.j.ok && r.j.bank === false, 'reinicia desconectando o banco');
r = await call('/api/bank/config', { tok: A }); ok(r.j.connected === false, 'banco desconectado');
r = await call('/api/me', { tok: A }); ok(r.j.role === 'owner', 'a conta e a chave continuam');

console.log(fails ? `\n${fails} FALHA(S)` : '\ntudo certo');
process.exit(fails ? 1 : 0);
