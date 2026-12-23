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


// Dia de gasto zero: o servidor avisa na hora quando sai gasto livre (cofre desligado: lê o estado direto).
const today = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
console.log('— dia de gasto zero (aviso na hora)');
let r = await call('/api/register', { body: {} }); const A = r.j.token; ok(r.s === 200 && A, 'conta criada');
r = await call('/api/state', { tok: A, method: 'PUT', body: { data: { perfil: { tom: 'lata' }, zero: { on: true, desde: today, at: Date.now() - 60000 } } } }); ok(r.s === 200, 'dia zero marcado pelo app');
r = await call('/api/bank/config', { tok: A, body: { clientId: 'client-abc-123', clientSecret: 'segredo-bom-123', itemId: 'item-123' } }); ok(r.s === 200, 'banco conectado');
const ecdh = crypto.createECDH('prime256v1'); ecdh.generateKeys();
const sub = { pub: ecdh.getPublicKey(), priv: ecdh.getPrivateKey(), auth: crypto.randomBytes(16) };
await call('/api/push/sub', { tok: A, body: { subscription: { endpoint: M.replace('http:', 'https:') + '/push/zero1', keys: { p256dh: b64u(sub.pub), auth: b64u(sub.auth) } } } });
await fetch(M + '/_pushes');
r = await call('/api/push/checkin', { tok: A, method: 'POST' }); ok(r.j.seeded >= 1, 'primeira olhada');
const now = new Date().toISOString();
const add = (t) => fetch(M + '/_add', { method: 'POST', body: JSON.stringify({ date: now, ...t }) });
await add({ id: 't-z-ifood1', accountId: 'acc-cc', type: 'DEBIT', amount: 32.9, description: 'IFD*LANCHONETE', category: 'Food delivery' });
await add({ id: 't-z-merc01', accountId: 'acc-bank', type: 'DEBIT', amount: 87, description: 'SUPERMERCADO DIA', category: 'Groceries' });
await add({ id: 't-z-aluga1', accountId: 'acc-bank', type: 'DEBIT', amount: 300, description: 'Transferência enviada', paymentData: { receiver: { name: 'Dono do Ap' } }, category: 'Transfers' });
r = await call('/api/push/checkin', { tok: A, method: 'POST' }); ok(r.j.news === 3, 'três novidades: ' + JSON.stringify(r.j));
let ps = await (await fetch(M + '/_pushes')).json();
let msgs = await Promise.all(ps.map((q) => decrypt(q.body, sub)));
for (const m of msgs) console.log('       ↳', m.title, '·', m.body);
ok(msgs.some((m) => /R\$ 33/.test(m.title) && /Hoje é dia de gasto zero\. Precisava\?/.test(m.body)), 'delivery no dia zero: pergunta na hora');
ok(msgs.some((m) => /Saiu R\$ 300 pra Dono do Ap/.test(m.title) && /gasto zero/.test(m.body)), 'Pix pra outra pessoa: pergunta também (favorecido não vira regra)');
ok(!msgs.some((m) => /gasto zero/.test(m.body) && /R\$ 87/.test(m.title)), 'mercado é essencial');
// caiu dinheiro: o dia zero desliga até o app olhar de novo
await add({ id: 't-z-salar1', accountId: 'acc-bank', type: 'CREDIT', amount: 2500, description: 'Pix recebido', paymentData: { payer: { name: 'CLIENTE W' } }, category: 'Transfers' });
r = await call('/api/push/checkin', { tok: A, method: 'POST' });
await fetch(M + '/_pushes');
await add({ id: 't-z-ifood2', accountId: 'acc-cc', type: 'DEBIT', amount: 51, description: 'IFD*PIZZARIA', category: 'Food delivery' });
r = await call('/api/push/checkin', { tok: A, method: 'POST' });
ps = await (await fetch(M + '/_pushes')).json(); msgs = await Promise.all(ps.map((q) => decrypt(q.body, sub)));
for (const m of msgs) console.log('       ↳', m.title, '·', m.body);
ok(msgs.length === 1 && /R\$ 51/.test(msgs[0].title) && !/gasto zero/.test(msgs[0].body), 'depois que caiu dinheiro, aviso normal');
// o app tirou o dia zero: aviso normal
r = await call('/api/state', { tok: A, method: 'PATCH', body: { patch: { zero: { on: false, desde: today, ate: today, at: Date.now() } } } }); ok(r.s === 200, 'app desliga o dia zero');

console.log(fails ? `\n${fails} falhas` : '\ntudo certo');
process.exit(fails ? 1 : 0);
