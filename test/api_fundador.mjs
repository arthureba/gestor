// Time fundador: quem entrou pelo convite da conta principal e faz as 6 etapas até o prazo ganha 12 meses de Plus
// e 3 convites; quem entra por convite de fundador ganha 6 meses e não convida. Roda com o servidor zerado (./test/run.sh).
import crypto from 'node:crypto';
const B = 'http://127.0.0.1:8787', M = 'http://127.0.0.1:8790';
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
const key = crypto.randomBytes(32);
const enc = (obj, aad) => { const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key, iv); c.setAAD(Buffer.from(aad)); const ct = Buffer.concat([c.update(Buffer.from(JSON.stringify(obj))), c.final(), c.getAuthTag()]); return { $c: 1, iv: b64u(iv), ct: b64u(ct) }; };
const fund = async (tok) => (await call('/api/fundador', { tok })).j;
const etapa = (r, id) => (r.etapas || []).find((e) => e.id === id) || {};
const feitas = (r) => (r.etapas || []).filter((e) => e.ok).length;
const ecdh = crypto.createECDH('prime256v1'); ecdh.generateKeys();
const inscreve = (tok, n) => call('/api/push/sub', { tok, body: { subscription: { endpoint: M.replace('http:', 'https:') + '/push/fund' + n, keys: { p256dh: b64u(ecdh.getPublicKey()), auth: b64u(crypto.randomBytes(16)) } } } });
// faz as 6 etapas; com `semDias`, deixa os 7 dias pra depois; com `semAvisos`, não liga as notificações
async function etapas(tok, n, semDias, semAvisos) {
  await call('/api/uso', { tok, body: { s: 60, t: 3, o: 1, inst: true, perfil: true } });
  await call('/api/doc/extrato/conta' + n, { tok, method: 'PUT', body: { data: { inst: 'Banco', tipo: 'conta', t: [] } } });
  if (!semAvisos) await inscreve(tok, n);
  const salt = b64u(crypto.randomBytes(32));
  const vault = { v: 1, salt, wraps: [{ t: 'rc', iv: b64u(crypto.randomBytes(12)), w: b64u(crypto.randomBytes(48)) }] };
  const r = await call('/api/vault/on', { tok, body: { vault, cols: { extrato: [{ ...enc({ inst: 'Banco', tipo: 'conta', t: [] }, 'extrato/conta' + n), id: 'conta' + n }] } } });
  if (!r.j || !r.j.ok) console.log('    cofre:', JSON.stringify(r.j).slice(0, 200));
  if (!semDias) await call('/api/_dev', { tok, body: { dias: 7 } });
}

console.log('— conta principal');
const A = (await call('/api/register', { body: {} })).j.token;
let r = await fund(A); ok(r.status === 'dona' && r.plano.tipo === 'plus' && r.plano.dona && !r.etapas, 'a conta principal tem Plus e fica fora das etapas');
const conv = async (tok) => call('/api/invite', { tok, method: 'POST' });
const c1 = (await conv(A)).j.code, c2 = (await conv(A)).j.code, c3 = (await conv(A)).j.code;

console.log('— candidato');
const F = (await call('/api/register', { body: { invite: c1 } })).j.token;
r = await fund(F);
ok(r.status === 'candidato' && r.etapas.length === 6 && feitas(r) === 0 && r.plano.tipo === 'gratis', 'quem entrou pela conta principal começa nas etapas, sem Plus');
ok(r.prazo === Date.parse('2027-02-01T03:00:00Z') && r.convitesMax === 3 && r.meses.fundador === 12 && r.meses.convidado === 6, 'prazo 31/01 23h59 em São Paulo, 3 convites, 12 e 6 meses');
ok((await conv(F)).s === 403, 'candidato ainda não convida');
await call('/api/uso', { tok: F, body: { s: 60, t: 3, o: 1, inst: true, perfil: true } });
r = await fund(F); ok(etapa(r, 'inst').ok && etapa(r, 'perfil').ok && !etapa(r, 'banco').ok && etapa(r, 'dias').n === 1, 'instalou, respondeu e conta 1 dia');
await call('/api/doc/extrato/conta1', { tok: F, method: 'PUT', body: { data: { inst: 'Banco', tipo: 'conta', t: [] } } });
r = await fund(F); ok(etapa(r, 'banco').ok, 'mandar o extrato vale como banco');
await etapas(F, 1, true);
r = await fund(F); ok(feitas(r) === 5 && !etapa(r, 'dias').ok && r.status === 'candidato', 'cinco etapas, falta usar 7 dias');
await call('/api/_dev', { tok: F, body: { dias: 7 } });
r = await fund(F);
ok(r.status === 'fundador' && r.agora === true && r.fundEm > 0, 'completou: vira fundador na hora');
ok(r.plano.tipo === 'plus' && r.plano.meses === 12 && r.plano.garantido === true && r.plano.por === 'fundador', '1 ano de Plus guardado até o Plus ser cobrado');
ok(Array.isArray(r.convites) && r.convites.length === 0, 'ainda sem convites criados');
r = await fund(F); ok(r.status === 'fundador' && !r.agora, 'a comemoração é uma vez só');

console.log('— convites do fundador');
const f1 = await conv(F), f2 = await conv(F), f3 = await conv(F), f4 = await conv(F);
ok([f1, f2, f3].every((x) => x.s === 200 && /^[A-Z2-9]{6}$/.test(x.j.code)) && f4.s === 403 && /3 convites/.test(f4.j.error.message), 'fundador cria 3 convites, o quarto é recusado');
const G = (await call('/api/register', { body: { invite: f1.j.code } })).j.token;
r = await fund(G);
ok(r.status === 'convidado' && r.plano.tipo === 'plus' && r.plano.meses === 6 && r.plano.por === 'convite' && !r.etapas, 'quem entra por fundador ganha 6 meses e não tem etapas');
ok((await conv(G)).s === 403, 'convidado do fundador não convida');
r = await fund(F); ok(r.convites.length === 3 && r.convites[0].usado > 0 && !r.convites[1].usado, 'o fundador vê qual convite foi usado');
const del = (c, tok) => call('/api/invite/' + c, { tok, method: 'DELETE' });
ok((await del(f2.j.code, F)).s === 403, 'fundador não revoga convite (só a conta principal)');
ok((await del(f2.j.code, A)).s === 404 && (await fund(F)).convites.length === 3, 'e a conta principal não revoga convite de fundador: ele continua lá');
ok(!JSON.stringify(r).includes(G.slice(0, 12)), 'nada de quem entrou');

console.log('— painel da conta principal');
let p = (await call('/api/painel', { tok: A })).j;
const xf = p.lista.find((x) => x.code === c1);
ok(xf && xf.fund && xf.fund.status === 'fundador' && xf.fund.convites === 3 && xf.fund.usados === 1 && xf.extrato === true, 'a dona vê o fundador e os convites dele');
ok(p.fundadores.convites.criados === 3 && p.fundadores.convites.usados === 1, 'convites dos fundadores só na contagem');
ok(p.lista.length === 3 && !p.lista.some((x) => x.code === f1.j.code), 'quem entrou por fundador não aparece um por um');

console.log('— completar sem abrir a página (pela medição de uso)');
const K = (await call('/api/register', { body: { invite: c2 } })).j.token;
await etapas(K, 2, false);
await call('/api/uso', { tok: K, body: { s: 30, t: 1, o: 1, inst: true, perfil: true } });
p = (await call('/api/painel', { tok: A })).j;
ok(p.lista.find((x) => x.code === c2).fund.status === 'fundador', 'virou fundador só usando o app');

console.log('— iPhone que não recebe notificação (antes do iOS 16.4)');
const c4 = (await conv(A)).j.code, V = (await call('/api/register', { body: { invite: c4 } })).j.token;
const usa = (o) => call('/api/uso', { tok: V, body: { s: 30, t: 1, o: 1, inst: true, perfil: true, ...o } });
await usa({}); r = await fund(V); ok(feitas(r) === 2 && !etapa(r, 'avisos').ok && !('nao' in etapa(r, 'avisos')), 'sem o aparelho dizer nada, a etapa das notificações espera a pessoa');
await usa({ sempush: 'sim' }); ok(!etapa(await fund(V), 'avisos').ok, 'só vale verdadeiro ou falso');
await usa({ sempush: true }); r = await fund(V); ok(etapa(r, 'avisos').ok && etapa(r, 'avisos').nao === true && feitas(r) === 3, 'o iPhone não recebe: a etapa conta, e diz o motivo');
p = (await call('/api/painel', { tok: A })).j; const xv = p.lista.find((x) => x.code === c4);
ok(xv.avisos === false && xv.fund.etapas.some((e) => e.id === 'avisos' && e.nao), 'a dona vê que ele não ligou, e por quê');
await usa({ sempush: false }); r = await fund(V); ok(!etapa(r, 'avisos').ok && !etapa(r, 'avisos').nao, 'abriu num iPhone que recebe: volta a depender da pessoa');
await usa({ sempush: true }); await etapas(V, 4, false, true);
r = await fund(V); ok(r.status === 'fundador' && r.plano.meses === 12, 'com as outras cinco feitas, vira fundador');

console.log('— Plus cobrado e prazo');
const desde = Date.now() - 864e5;
await call('/api/_dev', { tok: A, body: { desde } });
r = await fund(F); const um = new Date(r.plano.ini); um.setUTCMonth(um.getUTCMonth() + 12);
ok(r.plano.tipo === 'plus' && !r.plano.garantido && r.plano.ini === r.plano.em && r.plano.ate === +um, 'com o Plus cobrado, o ano conta do dia do presente');
r = await fund(G); ok(r.plano.tipo === 'plus' && r.plano.ate > Date.now() + 170 * 864e5 && r.plano.ate < Date.now() + 190 * 864e5, '6 meses pro convidado');
await call('/api/_dev', { tok: A, body: { desde: 0 } });
const H = (await call('/api/register', { body: { invite: c3 } })).j.token;
await call('/api/_dev', { tok: A, body: { prazo: Date.now() - 1000 } });
await etapas(H, 3, false);
r = await fund(H); ok(r.status === 'encerrado' && feitas(r) === 6 && r.plano.tipo === 'gratis', 'depois do prazo, completar não vira fundador');
r = await fund(F); ok(r.status === 'fundador', 'quem já era fundador continua');
ok((await call('/api/_dev', { tok: A, body: { prazo: 0 } })).s === 200, 'prazo de volta');
ok((await call('/api/fundador')).s === 401, 'sem chave não abre');

console.log(fails ? fails + ' falhas' : 'tudo certo'); process.exit(fails ? 1 : 0);
