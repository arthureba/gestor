// Cofre no servidor: só aceita documento trancado, troca tudo de uma vez e avisa do banco sem abrir nada.
// Roda com o servidor zerado (./test/run.sh) e a Pluggy de mentira.
import crypto from 'node:crypto';
const B = 'http://127.0.0.1:8787', M = 'http://127.0.0.1:8790';
let fails = 0;
const ok = (c, msg) => { console.log((c ? '  ok  ' : '  FAIL') + ' ' + msg); if (!c) fails++; };
async function call(path, { tok, method, body } = {}) {
  const h = {};
  if (tok) h.authorization = 'Bearer ' + tok;
  if (body !== undefined) h['content-type'] = 'application/json';
  const r = await fetch(B + path, { method: method || (body !== undefined ? 'POST' : 'GET'), headers: h, body: body !== undefined ? JSON.stringify(body) : undefined });
  let j = null; const t = await r.text(); try { j = JSON.parse(t); } catch { j = t; }
  return { s: r.status, j };
}
const b64u = (b) => Buffer.from(b).toString('base64url');
const key = crypto.randomBytes(32);
const enc = (obj, aad) => {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key, iv);
  c.setAAD(Buffer.from(aad));
  const ct = Buffer.concat([c.update(Buffer.from(JSON.stringify(obj))), c.final(), c.getAuthTag()]);
  return { $c: 1, iv: b64u(iv), ct: b64u(ct) };
};
const dec = (e, aad) => {
  const ct = Buffer.from(e.ct, 'base64url'), d = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(e.iv, 'base64url'));
  d.setAAD(Buffer.from(aad)); d.setAuthTag(ct.subarray(ct.length - 16));
  return JSON.parse(Buffer.concat([d.update(ct.subarray(0, ct.length - 16)), d.final()]).toString());
};
async function decrypt(bodyB64, sub) {
  const buf = Buffer.from(bodyB64, 'base64');
  const salt = buf.subarray(0, 16), idlen = buf[20], asPub = buf.subarray(21, 21 + idlen), ct = buf.subarray(21 + idlen);
  const ecdh = crypto.createECDH('prime256v1'); ecdh.setPrivateKey(sub.priv);
  const secret = ecdh.computeSecret(asPub);
  const ikm = Buffer.from(crypto.hkdfSync('sha256', secret, sub.auth, Buffer.concat([Buffer.from('WebPush: info\0'), sub.pub, asPub]), 32));
  const cek = Buffer.from(crypto.hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: aes128gcm\0'), 16));
  const nonce = Buffer.from(crypto.hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: nonce\0'), 12));
  const d = crypto.createDecipheriv('aes-128-gcm', cek, nonce); d.setAuthTag(ct.subarray(ct.length - 16));
  const pt = Buffer.concat([d.update(ct.subarray(0, ct.length - 16)), d.final()]);
  let end = pt.length - 1; while (end > 0 && pt[end] === 0) end--;
  return JSON.parse(pt.subarray(0, end).toString());
}

console.log('— conta e dados abertos');
let r = await call('/api/register', { body: {} }); const A = r.j.token; ok(r.j.role === 'owner', 'dona criada');
const state = { cuidado: { nome: 'Fulano', busca: 'FULANO', desc: 'Pix pro Fulano' }, budgets: { comida: 1200, transporte: 800, cuid: 1000 }, perfil: { tom: 'pistola' } };
await call('/api/state', { tok: A, method: 'PUT', body: { data: state } });
await call('/api/doc/debts/divida0001', { tok: A, method: 'PUT', body: { data: { name: 'Cartão', total: 900, paid: 100 } } });
await call('/api/doc/alerts/aviso00001', { tok: A, method: 'PUT', body: { data: { title: 'Oi', at: 1 } } });
r = await call('/api/vault', { tok: A }); ok(r.j.vault === null, 'cofre começa desligado');

console.log('— ligar');
const salt = b64u(crypto.randomBytes(32));
const vault = { v: 1, salt, wraps: [{ t: 'pk', cred: b64u(crypto.randomBytes(16)), iv: b64u(crypto.randomBytes(12)), w: b64u(crypto.randomBytes(48)) }, { t: 'rc', iv: b64u(crypto.randomBytes(12)), w: b64u(crypto.randomBytes(48)) }] };
const envDocs = { debts: [{ ...enc({ name: 'Cartão', total: 900, paid: 100 }, 'debts/divida0001'), id: 'divida0001' }], alerts: [{ ...enc({ title: 'Oi', at: 1 }, 'alerts/aviso00001'), id: 'aviso00001' }] };
r = await call('/api/vault/on', { tok: A, body: { vault, state: enc(state, '/state'), cols: { debts: envDocs.debts } } });
ok(r.s === 409 && r.j.error.code === 'changed', 'faltou documento: recusa e nada muda');
r = await call('/api/vault/on', { tok: A, body: { vault: { ...vault, wraps: vault.wraps.filter((w) => w.t === 'pk') }, state: enc(state, '/state'), cols: envDocs } });
ok(r.s === 400, 'sem o código de recuperação: recusa (sem Face ID pode, sem código não)');
r = await call('/api/vault/on', { tok: A, body: { vault, state, cols: envDocs } });
ok(r.s === 400, 'documento aberto no meio: recusa');
r = await call('/api/data', { tok: A }); ok(r.j.state.cuidado.busca === 'FULANO', 'depois das recusas, tudo como estava');
r = await call('/api/vault/on', { tok: A, body: { vault, state: enc(state, '/state'), cols: envDocs } });
ok(r.s === 200 && r.j.ok, 'liga o cofre');
r = await call('/api/data', { tok: A });
const raw = JSON.stringify(r.j);
ok(r.j.state.$c === 1 && !/FULANO|Cart|pistola/i.test(raw), 'no servidor só tem embaralhado');
ok(dec(r.j.state, '/state').cuidado.busca === 'FULANO' && dec(r.j.cols.debts[0], 'debts/divida0001').paid === 100, 'com a chave, abre igual');
r = await call('/api/vault', { tok: A }); ok(r.j.vault && r.j.vault.salt === salt && r.j.vault.wraps.length === 2 && r.j.vault.at > 0, 'cadeados guardados');
r = await call('/api/vault/on', { tok: A, body: { vault, state: enc(state, '/state'), cols: envDocs } }); ok(r.s === 409 && r.j.error.code === 'exists', 'não liga duas vezes');

console.log('— trancado');
r = await call('/api/doc/debts/divida0002', { tok: A, method: 'PUT', body: { data: { name: 'Aberto' } } }); ok(r.s === 409 && r.j.error.code === 'locked', 'documento aberto é recusado');
r = await call('/api/doc/debts/divida0001', { tok: A, method: 'PATCH', body: { patch: { paid: 200 } } }); ok(r.s === 409, 'remendo é recusado');
r = await call('/api/state', { tok: A, method: 'PATCH', body: { patch: { x: 1 } } }); ok(r.s === 409, 'remendo nas configurações é recusado');
r = await call('/api/state', { tok: A, method: 'PUT', body: { data: { aberto: true } } }); ok(r.s === 409, 'configurações abertas são recusadas');
r = await call('/api/doc/debts/divida0002', { tok: A, method: 'PUT', body: { data: enc({ name: 'Nova', total: 50 }, 'debts/divida0002') } }); ok(r.s === 200, 'documento trancado entra');
r = await call('/api/import', { tok: A, body: { state: { aberto: 1 } } }); ok(r.s === 409, 'cópia aberta não entra');
r = await call('/api/import', { tok: A, body: { cols: { notes: [{ ...enc({ t: 'nota' }, 'notes/nota000001'), id: 'nota000001' }, { id: 'nota000002', t: 'aberta' }] } } });
ok(r.s === 200 && r.j.imported === 1, 'cópia trancada entra, pedaço aberto fica de fora');
for (let i = 0; i < 302; i++) await call('/api/doc/alerts/av' + String(i).padStart(6, '0'), { tok: A, method: 'PUT', body: { data: enc({ i }, 'alerts/av' + String(i).padStart(6, '0')) } });
r = await call('/api/data', { tok: A });
ok(r.j.cols.alerts.length === 300 && !r.j.cols.alerts.some((d) => d.id === 'aviso00001' || d.id === 'av000000') && r.j.cols.alerts.some((d) => d.id === 'av000301'), 'avisos: guarda os 300 mais novos mesmo trancados');

console.log('— aviso do banco com o cofre ligado');
const h = (w) => crypto.createHash('sha256').update(salt + ':' + w).digest('hex');
r = await call('/api/pushcfg', { tok: A, method: 'PUT', body: { cfg: { tom: 'pistola', budgets: { comida: 50, transporte: 800, cuid: 1000 }, cuidH: [h('FULANO')] } } }); ok(r.s === 200, 'guarda o mínimo pro aviso');
r = await call('/api/pushcfg', { tok: A, method: 'PUT', body: { cfg: { tom: 'pistola', budgets: { comida: 50 }, cuidH: ['nao-e-hash'] } } }); ok(r.s === 200, 'palavra que não é embaralhada é ignorada');
await call('/api/pushcfg', { tok: A, method: 'PUT', body: { cfg: { tom: 'pistola', budgets: { comida: 50, transporte: 800, cuid: 1000 }, cuidH: [h('FULANO')] } } });
r = await call('/api/bank/config', { tok: A, body: { clientId: 'client-abc-123', clientSecret: 'segredo-bom-123', itemId: 'item-123' } }); ok(r.s === 200, 'banco conectado');
const ecdh = crypto.createECDH('prime256v1'); ecdh.generateKeys();
const sub = { pub: ecdh.getPublicKey(), priv: ecdh.getPrivateKey(), auth: crypto.randomBytes(16) };
await call('/api/push/sub', { tok: A, body: { subscription: { endpoint: M.replace('http:', 'https:') + '/push/cofre1', keys: { p256dh: b64u(sub.pub), auth: b64u(sub.auth) } } } });
await fetch(M + '/_pushes');
r = await call('/api/push/checkin', { tok: A, method: 'POST' }); ok(r.j.seeded >= 1, 'primeira olhada');
const now = new Date().toISOString();
await fetch(M + '/_add', { method: 'POST', body: JSON.stringify({ id: 't-cof-cuid1', accountId: 'acc-bank', type: 'DEBIT', amount: 120, description: 'Transferência enviada', paymentData: { receiver: { name: 'Fulano de Tal' } }, date: now, category: 'Transfers' }) });
await fetch(M + '/_add', { method: 'POST', body: JSON.stringify({ id: 't-cof-ifood', accountId: 'acc-cc', type: 'DEBIT', amount: 62, description: 'IFD*PIZZARIA', date: now, category: 'Food delivery' }) });
await fetch(M + '/_add', { method: 'POST', body: JSON.stringify({ id: 't-cof-outro', accountId: 'acc-bank', type: 'DEBIT', amount: 300, description: 'Transferência enviada', paymentData: { receiver: { name: 'Beltrano Silva' } }, date: now, category: 'Transfers' }) });
r = await call('/api/push/checkin', { tok: A, method: 'POST' }); ok(r.j.news === 3 && r.j.sent === 3, 'três novidades, três avisos: ' + JSON.stringify(r.j));
const ps = await (await fetch(M + '/_pushes')).json();
const msgs = await Promise.all(ps.map((q) => decrypt(q.body, sub)));
for (const m of msgs) console.log('       ↳', m.title, '·', m.body);
ok(msgs.some((m) => m.title === 'O Dito deixou um recado' && !/fulano|R\$|\d|gasto/i.test(m.title + m.body)), 'o cuidado é achado pelas palavras embaralhadas e chega neutro');
ok(msgs.some((m) => /R\$ 62/.test(m.title) && /porra/.test(m.body)), 'tom e teto valem com o cofre ligado');
ok(msgs.some((m) => /Saiu R\$ 300/.test(m.title) && /Beltrano/.test(m.body)), 'outra pessoa não vira gasto em cuidado');

{ // jeito novo: o código de quem recebe vai no pushcfg, com o sal
  const s2 = 'cd'.repeat(16), cod = (n) => crypto.createHash('sha256').update(s2 + ':' + n).digest('hex'), base = { tom: 'lata', budgets: { comida: 50, transporte: 800, cuid: 0 } };
  const vez = async (id, nome) => { await fetch(M + '/_add', { method: 'POST', body: JSON.stringify({ id, accountId: 'acc-bank', type: 'DEBIT', amount: 210, description: 'Transferência enviada', paymentData: { receiver: { name: nome } }, date: new Date().toISOString(), category: 'Transfers' }) }); await call('/api/push/checkin', { tok: A, method: 'POST' }); return Promise.all((await (await fetch(M + '/_pushes')).json()).map((q) => decrypt(q.body, sub))); };
  await call('/api/pushcfg', { tok: A, method: 'PUT', body: { cfg: { ...base, cuidK: [cod('CICRANO MODELO')], cuidS: s2 } } });
  let c = await vez('t-cof-cod1', 'Cicrano Modelo'); ok(c.length === 1 && c[0].title === 'O Dito deixou um recado' && !/cicrano|\d/i.test(c[0].title + c[0].body), 'com o cofre ligado, o código também acha, e o aviso chega neutro');
  await call('/api/pushcfg', { tok: A, method: 'PUT', body: { cfg: { ...base, cuidK: [cod('CICRANO MODELO'), 'x'], cuidS: s2 } } });
  c = await vez('t-cof-cod2', 'Cicrano Modelo'); ok(c.length === 1 && /Saiu R\$ 210/.test(c[0].title), 'código estragado é ignorado');
  await call('/api/pushcfg', { tok: A, method: 'PUT', body: { cfg: { tom: 'pistola', budgets: { comida: 50, transporte: 800, cuid: 1000 }, cuidH: [h('FULANO')] } } });
}

console.log('— dia de gasto zero com o cofre');
{
  const hojeZ = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10), agoraZ = new Date().toISOString();
  r = await call('/api/pushcfg', { tok: A, method: 'PUT', body: { cfg: { tom: 'pistola', budgets: { comida: 50, transporte: 800, cuid: 1000 }, cuidH: [h('FULANO')], zero: { on: true, desde: hojeZ, at: Date.now() - 60000 } } } });
  ok(r.s === 200, 'dia zero guardado (só ligado, desde e a hora)');
  await fetch(M + '/_pushes');
  await fetch(M + '/_add', { method: 'POST', body: JSON.stringify({ id: 't-cof-zero1', accountId: 'acc-cc', type: 'DEBIT', amount: 27, description: 'IFD*ESFIHARIA', date: agoraZ, category: 'Food delivery' }) });
  await fetch(M + '/_add', { method: 'POST', body: JSON.stringify({ id: 't-cof-zero2', accountId: 'acc-bank', type: 'DEBIT', amount: 250, description: 'Transferência enviada', paymentData: { receiver: { name: 'Dono do Ap' } }, date: agoraZ, category: 'Transfers' }) });
  r = await call('/api/push/checkin', { tok: A, method: 'POST' }); ok(r.j.news === 2, 'duas novidades: ' + JSON.stringify(r.j));
  const pz = await (await fetch(M + '/_pushes')).json(), mz = await Promise.all(pz.map((q) => decrypt(q.body, sub)));
  for (const m of mz) console.log('       ↳', m.title, '·', m.body);
  ok(mz.some((m) => /R\$ 27/.test(m.title) && /Hoje é zero, porra\. Precisava disso\?/.test(m.body)), 'com o cofre ligado, o dia zero também pergunta, no tom');
  ok(mz.some((m) => /R\$ 250/.test(m.title) && /zero/.test(m.body)), 'Pix pra outra pessoa também pergunta (resposta não vira regra pro favorecido)');
  await call('/api/pushcfg', { tok: A, method: 'PUT', body: { cfg: { tom: 'pistola', budgets: { comida: 50, transporte: 800, cuid: 1000 }, cuidH: [h('FULANO')] } } });
}

console.log('— desligar');
r = await call('/api/data', { tok: A });
const plain = { state: dec(r.j.state, '/state'), cols: {} };
for (const [col, arr] of Object.entries(r.j.cols)) plain.cols[col] = arr.map((d) => ({ ...dec(d, col + '/' + d.id), id: d.id }));
r = await call('/api/vault/off', { tok: A, body: { state: plain.state, cols: { debts: plain.cols.debts } } }); ok(r.s === 409 && r.j.error.code === 'changed', 'faltou documento: recusa');
r = await call('/api/vault/off', { tok: A, body: plain }); ok(r.s === 200, 'desliga o cofre');
r = await call('/api/data', { tok: A }); ok(r.j.state.cuidado.busca === 'FULANO' && r.j.cols.debts.length === 2 && r.j.cols.alerts.length === 300, 'tudo aberto de novo, nada perdido');
r = await call('/api/vault', { tok: A }); ok(r.j.vault === null, 'cadeados apagados');
r = await call('/api/doc/debts/divida0001', { tok: A, method: 'PATCH', body: { patch: { paid: 200 } } }); ok(r.s === 200, 'remendo volta a valer');
r = await call('/api/pushcfg', { tok: A, method: 'PUT', body: { cfg: { tom: 'lata' } } }); ok(r.s === 409, 'sem cofre, não precisa do mínimo pro aviso');

console.log(fails ? `\n${fails} falha(s)` : '\ntudo certo');
process.exit(fails ? 1 : 0);
