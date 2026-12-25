// Família no servidor: o código (48 horas, uma vez só, só o hash chega aqui), entrar, o limite de 5, os documentos
// sempre cifrados, só quem anotou muda o que é dele, sair (some o que a pessoa anotou) e a família desfeita quando
// fica uma pessoa só. Roda com o servidor zerado (./test/run.sh).
import crypto from 'node:crypto';
const B = 'http://127.0.0.1:8787';
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok  ' : '  FAIL') + ' ' + m); if (!c) fails++; };
async function call(path, { tok, method, body } = {}) {
  const h = {};
  if (tok) h.authorization = 'Bearer ' + tok;
  if (body !== undefined) h['content-type'] = 'application/json';
  const r = await fetch(B + path, { method: method || (body !== undefined ? 'POST' : 'GET'), headers: h, body: body !== undefined ? JSON.stringify(body) : undefined });
  let j = null; const t = await r.text(); try { j = JSON.parse(t); } catch { j = t; }
  return { s: r.status, j };
}
const b64u = (b) => Buffer.from(b).toString('base64url');
const ALF = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const codigo = () => [...crypto.randomBytes(24)].filter((b) => b < 248).slice(0, 12).map((b) => ALF[b % 31]).join('');
const busca = (c) => crypto.createHash('sha256').update('desatou-familia-busca:' + c).digest('hex');
// o mesmo que o app faz: chave tirada do código (PBKDF2, 600 mil voltas) e AES-GCM com o contexto junto
const chaveDo = (c, bus) => crypto.pbkdf2Sync(c, 'desatou-familia:' + bus, 600000, 32, 'sha256');
const cifra = (key, obj, ad) => { const iv = crypto.randomBytes(12), ci = crypto.createCipheriv('aes-256-gcm', key, iv); ci.setAAD(Buffer.from(ad)); const ct = Buffer.concat([ci.update(Buffer.from(JSON.stringify(obj))), ci.final(), ci.getAuthTag()]); return { iv: b64u(iv), ct: b64u(ct) }; };
const decifra = (key, x, ad) => { const ct = Buffer.from(x.ct, 'base64url'), de = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(x.iv, 'base64url')); de.setAAD(Buffer.from(ad)); de.setAuthTag(ct.subarray(ct.length - 16)); return JSON.parse(Buffer.concat([de.update(ct.subarray(0, ct.length - 16)), de.final()]).toString()); };
const K = crypto.randomBytes(32);
const conv = (c) => { const bus = busca(c); return { busca: bus, emb: cifra(chaveDo(c, bus), { k: b64u(K), nome: 'Ana' }, 'desatou-familia-convite:' + bus) }; };
const doc = (fid, col, id, obj) => cifra(K, obj, `desatou-familia:${fid}:${col}:${id}`);

const reg = async (invite) => (await call('/api/register', { body: { invite } })).j.token;
const A = await reg('');
const novoConvite = async () => (await call('/api/invite', { tok: A, method: 'POST' })).j.code;
const Bt = await reg(await novoConvite()), Ct = await reg(await novoConvite()), Dt = await reg(await novoConvite()), Et = await reg(await novoConvite());
ok(A && Bt && Ct && Dt && Et, 'cinco contas pra testar');

console.log('— criar o código');
ok((await call('/api/familia', { tok: A })).j.familia === null, 'sem família no começo');
const c1 = codigo(), v1 = conv(c1);
let r = await call('/api/familia/convite', { tok: A, body: v1 });
ok(r.s === 200 && r.j.fid && r.j.mid && Math.abs(r.j.expira - Date.now() - 48 * 3600e3) < 60e3, 'o código cria a família, com quem criou dentro, e vale 48 horas: ' + JSON.stringify(r.j));
const fid = r.j.fid, midA = r.j.mid;
ok((await call('/api/familia/convite', { tok: A, body: { busca: v1.busca, emb: { nome: 'Ana' } } })).s === 400, 'o embrulho precisa vir cifrado');
ok((await call('/api/familia/convite', { tok: A, body: { busca: 'x' + v1.busca.slice(1), emb: v1.emb } })).s === 400, 'a busca é um hash');
let f = (await call('/api/familia', { tok: A })).j.familia;
ok(f.fid === fid && f.eu === midA && f.membros.length === 1 && f.convites.length === 1 && f.convites[0].meu && f.max === 5, 'a família mostra quem é e o código em aberto: ' + JSON.stringify({ ...f, docs: f.docs.length }));
ok(!JSON.stringify(f).includes(c1), 'o código nunca chega no servidor');

console.log('— documentos sempre cifrados');
r = await call(`/api/familia/doc/membros/${midA}`, { tok: A, method: 'PUT', body: doc(fid, 'membros', midA, { nome: 'Ana' }) });
ok(r.s === 200, 'grava o próprio nome, cifrado');
ok((await call(`/api/familia/doc/membros/${midA}`, { tok: A, method: 'PUT', body: { nome: 'Ana' } })).s === 400, 'texto aberto não entra');
ok((await call('/api/familia/doc/membros/outro', { tok: A, method: 'PUT', body: doc(fid, 'membros', 'outro', { nome: 'X' }) })).s === 403, 'o nome de outra pessoa ninguém grava');
ok((await call('/api/familia/doc/segredo/x1', { tok: A, method: 'PUT', body: doc(fid, 'segredo', 'x1', {}) })).s === 400, 'só as coleções da família');
ok((await call('/api/familia/doc/contas/c1', { tok: Bt, method: 'PUT', body: doc(fid, 'contas', 'c1', { nome: 'Luz' }) })).s === 404, 'quem não é da família não grava nada');

console.log('— entrar');
r = await call('/api/familia/convite/' + v1.busca, { tok: Bt });
ok(r.s === 200 && r.j.membros === 1 && !r.j.meu, 'o código mostra quantas pessoas a família tem');
const dentro = decifra(chaveDo(c1, v1.busca), r.j.emb, 'desatou-familia-convite:' + v1.busca);
ok(dentro.nome === 'Ana' && dentro.k === b64u(K), 'só quem tem o código abre o embrulho (o nome de quem chamou e a chave da família)');
ok((await call('/api/familia/convite/' + busca(codigo()), { tok: Bt })).s === 404, 'código que não existe: não acha');
ok((await call('/api/familia/entrar', { tok: A, body: { busca: v1.busca } })).s === 409, 'quem criou não entra com o próprio código');
r = await call('/api/familia/entrar', { tok: Bt, body: { busca: v1.busca } });
ok(r.s === 200 && r.j.fid === fid && r.j.mid && r.j.mid !== midA, 'entra na família, com um id de membro só dele');
const midB = r.j.mid;
ok((await call('/api/familia/entrar', { tok: Ct, body: { busca: v1.busca } })).s === 404, 'o código vale uma vez só');
f = (await call('/api/familia', { tok: Bt })).j.familia;
ok(f.fid === fid && f.eu === midB && f.membros.map((m) => m.mid).join() === [midA, midB].join() && f.docs.length === 1 && f.convites.length === 0, 'os dois na família, na ordem de entrada');
ok(!JSON.stringify(f).includes('Ana') && f.docs.every((x) => x.iv && x.ct && x.by && !('nome' in x)), 'o servidor só devolve o que está cifrado');

console.log('— o que é de quem');
r = await call('/api/familia/doc/gastos/g1', { tok: Bt, method: 'PUT', body: doc(fid, 'gastos', 'g1', { desc: 'Mercado', v: 300 }) });
ok(r.s === 200, 'anota um gasto da casa');
ok((await call('/api/familia/doc/gastos/g1', { tok: A, method: 'PUT', body: doc(fid, 'gastos', 'g1', { desc: 'Mercado', v: 1 }) })).s === 403, 'o gasto que o outro anotou só ele muda');
ok((await call('/api/familia/doc/gastos/g1', { tok: A, method: 'DELETE' })).s === 403, 'e só ele apaga');
ok((await call('/api/familia/doc/contas/aluguel', { tok: Bt, method: 'PUT', body: doc(fid, 'contas', 'aluguel', { nome: 'Aluguel', valor: 2000 }) })).s === 200, 'a conta da casa é da família');
ok((await call('/api/familia/doc/contas/aluguel', { tok: A, method: 'PUT', body: doc(fid, 'contas', 'aluguel', { nome: 'Aluguel', valor: 2100 }) })).s === 200, 'e qualquer um muda');

console.log('— o limite');
const v2 = conv(codigo());
ok((await call('/api/familia/convite', { tok: Bt, body: v2 })).s === 200, 'quem já é da família também chama mais gente');
r = await call('/api/familia/entrar', { tok: Ct, body: { busca: v2.busca } });
const midC = r.j && r.j.mid;
ok(r.s === 200, 'a terceira pessoa entra');
await call('/api/familia/doc/golpes/gc', { tok: Ct, method: 'PUT', body: doc(fid, 'golpes', 'gc', { v: 50 }) });
await call('/api/familia/doc/sonhos/s1', { tok: Ct, method: 'PUT', body: doc(fid, 'sonhos', 's1', { nome: 'Viagem' }) });
const v3 = conv(codigo()), v4 = conv(codigo()), v5 = conv(codigo());
ok((await call('/api/familia/convite', { tok: A, body: v3 })).s === 200 && (await call('/api/familia/convite', { tok: A, body: v4 })).s === 200, 'até 5, contando os códigos em aberto');
r = await call('/api/familia/convite', { tok: A, body: v5 });
ok(r.s === 409 && r.j.error.code === 'cheia', 'o sexto não: ' + JSON.stringify(r.j));
ok((await call('/api/familia/convite/' + v4.busca, { tok: A, method: 'DELETE' })).s === 200 && (await call('/api/familia/convite', { tok: A, body: v5 })).s === 200, 'cancelar um código abre a vaga');
const outra = conv(codigo());
ok((await call('/api/familia/convite', { tok: Dt, body: outra })).s === 200, 'outra pessoa cria a própria família');
r = await call('/api/familia/entrar', { tok: Dt, body: { busca: v3.busca } });
ok(r.s === 409 && r.j.error.code === 'ja_tem', 'quem já tem família não entra em outra sem sair');

console.log('— sair');
r = await call('/api/familia/sair', { tok: Ct, method: 'POST' });
ok(r.s === 200 && !r.j.desfeita, 'a terceira sai sem precisar do aceite de ninguém');
f = (await call('/api/familia', { tok: A })).j.familia;
const ids = f.docs.map((x) => x.col + '/' + x.id);
ok(f.membros.length === 2 && !ids.includes('golpes/gc') && ids.includes('sonhos/s1') && ids.includes('contas/aluguel'), 'o que ela anotou some; o que é da família fica: ' + ids.join(', '));
ok((await call('/api/familia', { tok: Ct })).j.familia === null && (await call('/api/familia/doc/contas/x', { tok: Ct, method: 'PUT', body: doc(fid, 'contas', 'x', {}) })).s === 404, 'e ela perde o acesso na hora');
ok(midC && !f.membros.some((m) => m.mid === midC), 'ela não aparece mais');
r = await call('/api/familia/sair', { tok: Bt, method: 'POST' });
ok(r.s === 200 && r.j.desfeita, 'com uma pessoa só, a família é desfeita');
ok((await call('/api/familia', { tok: A })).j.familia === null, 'quem ficou também sai');
ok((await call('/api/familia/entrar', { tok: Et, body: { busca: v5.busca } })).s === 404, 'e os códigos em aberto param de valer');
console.log(fails ? `${fails} falhas` : 'tudo certo');
process.exit(fails ? 1 : 0);
