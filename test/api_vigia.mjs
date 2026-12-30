// A vigia do banco: roda sozinha, lê só quando tem dado novo, reenvia aviso que falhou e avisa quando a leitura para.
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

const mock = (q) => fetch(M + q).then((r) => r.json());
const horas = (h) => new Date(Date.now() - h * 3600e3).toISOString();
const add = (t) => fetch(M + '/_add', { method: 'POST', body: JSON.stringify({ date: new Date().toISOString(), ...t }) });
const ronda = async () => { const r = await fetch(B + '/__scheduled?cron=' + encodeURIComponent('6,21,36,51 * * * *')); await new Promise((z) => setTimeout(z, 1800)); return r.status; };
const ecdh = crypto.createECDH('prime256v1'); ecdh.generateKeys();
const sub = { pub: ecdh.getPublicKey(), priv: ecdh.getPrivateKey(), auth: crypto.randomBytes(16) };
const inscr = (n) => ({ endpoint: M.replace('http:', 'https:') + '/push/' + n, keys: { p256dh: b64u(sub.pub), auth: b64u(sub.auth) } });
const chegou = async () => { const ps = await mock('/_pushes'), ms = await Promise.all(ps.map((q) => decrypt(q.body, sub))); for (const m of ms) console.log('       ↳', m.title, '·', m.body); return ms; };

console.log('— a vigia, com o app fechado');
let r = await call('/api/register', { body: {} }); const A = r.j.token; ok(r.s === 200 && A, 'conta criada');
r = await call('/api/push/estado', { tok: A }); ok(r.j.aparelhos === 0 && r.j.conectado === false, 'estado: nada ligado ainda');
await mock('/_set?fixo=' + encodeURIComponent(horas(3)));
await call('/api/bank/config', { tok: A, body: { clientId: 'client-abc-123', clientSecret: 'segredo-bom-123', itemId: 'item-mp-nu' } });
await call('/api/push/sub', { tok: A, body: { subscription: inscr('cel1') } });
ok(await ronda() === 200, 'primeira volta'); ok((await chegou()).length === 0, 'primeira volta só marca o que já existe');
const l0 = (await mock('/_stats')).leituras;
await add({ id: 't-v-1', accountId: 'acc-mp-nu', type: 'DEBIT', amount: 50.78, description: 'Compra no débito|iFood', category: 'Food delivery' });
await ronda(); const l1 = (await mock('/_stats')).leituras;
ok(l1 === l0, 'banco sem dado novo: não gasta leitura de movimentação'); ok((await chegou()).length === 0, 'e não avisa');
await mock('/_set?fixo=' + encodeURIComponent(horas(0.1))); await ronda();
let ms = await chegou(); ok(ms.length === 1 && /R\$ 51 em iFood/.test(ms[0].title), 'chegou dado novo: avisa sozinha');
await ronda(); ok((await chegou()).length === 0, 'não repete');
r = await call('/api/push/estado', { tok: A });
ok(r.j.olhou > Date.now() - 20000 && r.j.aviso > Date.now() - 30000 && r.j.banco && r.j.diario === true, 'estado diz a última olhada, o último dado e o último aviso: ' + JSON.stringify(r.j));
ok((await mock('/_stats')).patchCalls === 0, 'Meu Pluggy não aceita pedido de dado novo: nem pede');

console.log('— o que vira aviso');
await add({ id: 't-v-2', accountId: 'acc-mp-nu', type: 'CREDIT', amount: 45, description: 'Pix recebido', paymentData: { payer: { name: 'CLIENTE K' } }, category: 'Transfers' });
await add({ id: 't-v-3', accountId: 'acc-mp-nu-cc', type: 'DEBIT', amount: 89.9, description: 'LOJA DE TENIS', category: 'Shopping' });
await add({ id: 't-v-4', accountId: 'acc-mp-nu', type: 'DEBIT', amount: 6.5, description: 'BANCA DO ZE', category: 'Shopping' });
await mock('/_set?fixo=' + encodeURIComponent(horas(0.05))); await ronda(); ms = await chegou();
ok(ms.some((m) => /Caiu R\$ 45/.test(m.title) && /De Cliente K/.test(m.body)), 'entrada pequena: diz quanto e de quem');
ok(ms.some((m) => /R\$ 90 em Loja de Tenis/.test(m.title) && /cartão/.test(m.body)), 'compra no cartão avisa');
ok(ms.length === 2, 'troco não vira aviso');

console.log('— aviso que não chegou');
await mock('/_pusherro?code=503&n=1');
await add({ id: 't-v-5', accountId: 'acc-mp-nu', type: 'DEBIT', amount: 33, description: 'UBER *TRIP', category: 'Taxi and ride-hailing' });
await mock('/_set?fixo=' + encodeURIComponent(horas(0.03))); await ronda(); ok((await chegou()).length === 0, 'a Apple falhou');
r = await call('/api/push/estado', { tok: A }); ok(r.j.fila === 1 && r.j.recusa === '503', 'fica na fila');
await ronda(); ms = await chegou(); ok(ms.length === 1 && /R\$ 33/.test(ms[0].title), 'sai na volta seguinte');
r = await call('/api/push/estado', { tok: A }); ok(r.j.fila === 0 && r.j.recusa === '', 'fila vazia');

console.log('— aparelho que saiu');
await mock('/_pusherro?code=410&n=1'); r = await call('/api/push/test', { tok: A, method: 'POST' });
r = await call('/api/push/estado', { tok: A }); ok(r.j.aparelhos === 0, 'inscrição morta sai da lista');
r = await call('/api/push/sub', { tok: A, body: { subscription: inscr('cel1') } }); ok(r.j.morto === true, 'e não volta com o mesmo endereço: o app pede um novo');
r = await call('/api/push/sub', { tok: A, body: { subscription: inscr('cel2') } }); ok(r.j.ok === true, 'endereço novo entra');
await mock('/_pusherro?code=403&n=1&txt=' + encodeURIComponent('{"reason":"VapidPkHashMismatch"}')); await call('/api/push/test', { tok: A, method: 'POST' });
r = await call('/api/push/estado', { tok: A }); ok(r.j.aparelhos === 0, 'inscrição com chave velha também sai');
await call('/api/push/sub', { tok: A, body: { subscription: inscr('cel3') } });

console.log('— a leitura parou');
await mock('/_down?item=item-mp-nu'); await ronda(); ok((await chegou()).length === 0, 'Pluggy fora do ar por um momento: não assusta');
await mock('/_down?item=item-mp-nu&off=1');
await mock('/_set?fixo=' + encodeURIComponent(horas(75))); await ronda(); ms = await chegou();
ok(ms.length === 1 && /Faz 3 dias sem dado novo do Nubank/.test(ms[0].title) && /Pluggy Passport/.test(ms[0].body), 'banco sem dado novo há dias: avisa');
await ronda(); ok((await chegou()).length === 0, 'uma vez só');
await mock('/_set?caiu=1&fixo=' + encodeURIComponent(horas(1))); await ronda(); ms = await chegou();
ok(ms.length === 1 && /Parei de receber os dados do Nubank/.test(ms[0].title), 'conexão caiu: avisa');
await mock('/_set?caiu=0'); await ronda(); ok((await chegou()).length === 0, 'voltou: silêncio');
await mock('/_set?consent=' + encodeURIComponent(horas(-72))); await ronda(); ms = await chegou();
ok(ms.length === 1 && /vence em 3 dias/.test(ms[0].title), 'conexão perto de vencer: avisa antes');

console.log('— os lembretes: revisão das assinaturas e recaps');
{ const { lembretes, mais3 } = await import('../src/alerts.js'), hoje = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10), rev = mais3('2026-01-31');
  const L = (h, dia, ja = {}, v = null) => lembretes({ hoje: dia, h, rev: v, ja }), tag = (x) => (x.msgs[0] || {}).tag || '';
  ok(rev === '2026-04-30' && mais3('2026-11-15') === '2027-02-15', 'três meses depois, sem inventar dia 31');
  ok(tag(L(12, '2027-01-03')) === 'recap-ano' && /2026/.test(L(12, '2027-01-03').msgs[0].title), 'começo de janeiro: o ano que fechou');
  ok(tag(L(12, '2027-01-04', { ano: 2026, dia: '2027-01-03' })) === 'recap-mes' && /dezembro/.test(L(12, '2027-01-04', { ano: 2026 }).msgs[0].title), 'no dia seguinte, o mês que fechou');
  ok(tag(L(12, '2027-03-02')) === 'recap-mes' && /fevereiro/.test(L(12, '2027-03-02').msgs[0].title) && tag(L(12, '2027-03-02', { mes: '2027-02' })) === '', 'nos outros meses, uma vez por mês');
  ok(tag(L(12, '2027-03-09')) === '' && tag(L(9, '2027-03-02')) === '' && tag(L(20, '2027-03-02')) === '', 'passou do dia 7, ou é cedo ou tarde demais: silêncio');
  ok(tag(L(12, '2026-04-30', {}, rev)) === 'assinaturas' && tag(L(12, '2026-04-29', {}, rev)) === '' && tag(L(12, '2026-05-20', { rev }, rev)) === '', 'assinaturas: no dia certo, e uma vez só');
  ok(L(12, '2026-04-30', { dia: '2026-04-30' }, rev).msgs.length === 0, 'no máximo um por dia');
  ok([L(12, '2027-01-03'), L(12, '2027-03-02'), L(12, '2026-04-30', {}, rev)].every((x) => !/R\$|\d{3,}(?!\d*\b)/.test(x.msgs[0].body)), 'nenhum leva valor');
  await chegou(); await mock('/_set?consent='); const velha = new Date(Date.now() - 130 * 864e5).toISOString().slice(0, 10);
  r = await call('/api/state', { tok: A, method: 'PATCH', body: { patch: { lembraTeste: true, assinRev: velha, assin: { 's|LOJA X|20': { r: 'usa', at: Date.now() - 130 * 864e5, v: 20 } } } } }); ok(r.s === 200, 'conta com a revisão vencida');
  const espero = lembretes({ hoje, h: 12, rev: mais3(velha), ja: {} }).msgs[0]; await ronda(); ms = await chegou();
  ok(ms.some((m) => m.title === espero.title && m.url === espero.url), 'com o app fechado, o lembrete chega: ' + espero.title); await ronda(); ok(!(await chegou()).some((m) => m.title === espero.title), 'e não repete no mesmo dia'); }

console.log(fails ? `\n${fails} falhas` : '\ntudo certo');
process.exit(fails ? 1 : 0);
