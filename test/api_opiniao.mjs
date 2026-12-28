// Opinião: os três passos. O que entra é conferido, só a conta principal lê, e quem manda sem nome não deixa rastro.
import crypto from 'node:crypto';
const B = 'http://127.0.0.1:8787', M = 'http://127.0.0.1:8790'; let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok  ' : '  FAIL') + ' ' + m); if (!c) fails++; };
const call = async (p, { tok, method, body } = {}) => { const r = await fetch(B + p, { method: method || (body ? 'POST' : 'GET'), headers: { ...(tok ? { authorization: 'Bearer ' + tok } : {}), 'content-type': 'application/json' }, body: body && JSON.stringify(body) }); return { s: r.status, j: await r.json().catch(() => null) }; };
/* o receptor de push de mentira, com a decifra do aparelho */
const b64u = (b) => Buffer.from(b).toString('base64url'), ec = crypto.createECDH('prime256v1'); ec.generateKeys();
const sub = { pub: ec.getPublicKey(), auth: crypto.randomBytes(16) }, hm = (k, d) => crypto.createHmac('sha256', k).update(d).digest();
function abre(body) { const b = Buffer.from(body, 'base64'), salt = b.subarray(0, 16), n = b[20], chave = b.subarray(21, 21 + n), ct = b.subarray(21 + n);
  const ikm = hm(hm(sub.auth, ec.computeSecret(chave)), Buffer.concat([Buffer.from('WebPush: info\0'), sub.pub, chave, Buffer.from([1])])), prk = hm(salt, ikm);
  const d = crypto.createDecipheriv('aes-128-gcm', hm(prk, Buffer.from('Content-Encoding: aes128gcm\0\x01')).subarray(0, 16), hm(prk, Buffer.from('Content-Encoding: nonce\0\x01')).subarray(0, 12)); d.setAuthTag(ct.subarray(-16));
  const t = Buffer.concat([d.update(ct.subarray(0, -16)), d.final()]); return JSON.parse(t.subarray(0, t.lastIndexOf(2)).toString()); }
const chegou = async (ms = 900) => { await new Promise((z) => setTimeout(z, ms)); return (await (await fetch(M + '/_pushes')).json()).map((x) => abre(x.body)); };
const ronda = async () => { await fetch(B + '/__scheduled?cron=' + encodeURIComponent('6,21,36,51 * * * *')); return chegou(1500); };

const A = (await call('/api/register', { body: {} })).j.token;
const gente = async (nome) => { const code = (await call('/api/invite', { tok: A, method: 'POST' })).j.code; if (nome) await call('/api/painel/' + code, { tok: A, method: 'PATCH', body: { nome } }); return (await call('/api/register', { body: { invite: code } })).j.token; };
const F = await gente(), G = await gente('Bia do trabalho'), H = await gente();
await call('/api/push/sub', { tok: A, body: { subscription: { endpoint: M.replace('http:', 'https:') + '/push/cel1', keys: { p256dh: b64u(sub.pub), auth: b64u(sub.auth) } } } });
const manda = (tok, b) => call('/api/opiniao', { tok, body: { nota: 4, rec: 8, temas: [], txt: '', assina: true, nome: 'Fulana', ver: '28/12 às 12h00', ...b } });
const le = async () => (await call('/api/opinioes', { tok: A })).j;

console.log('o que entra');
ok((await call('/api/opiniao', { body: { nota: 5, rec: 10 } })).s === 401, 'sem conta não manda');
for (const [b, m] of [[{ nota: 0 }, 'cara fora da escala'], [{ nota: 6 }, 'cara acima da escala'], [{ nota: '5' }, 'cara em texto'], [{ rec: 11 }, 'nota acima de 10'], [{ rec: -1 }, 'nota negativa'], [{ rec: 7.5 }, 'nota quebrada'], [{ rec: null }, 'sem a nota']]) ok((await manda(H, b)).s === 400, m + ' é recusada');
let r = await le(); ok(r.lista.length === 0, 'e nada disso ficou guardado');
await manda(F, { nota: 5, rec: 9, temas: ['dito', 'dito', '<b>x</b>', 'erro', 42], txt: '  Gostei\r\nmuito\u0007 ' + 'a'.repeat(3000), nome: 'Ana\nMaria ' + 'x'.repeat(90) });
r = await le(); let x = r.lista[0];
ok(r.lista.length === 1 && x.nota === 5 && x.rec === 9 && x.nova === true && x.teste === false && x.em > 0, 'a resposta chega pra conta principal');
ok(JSON.stringify(x.temas) === '["dito","erro"]', 'só tema conhecido, sem repetir');
ok(x.txt.startsWith('Gostei\nmuito  aaa') && x.txt.length === 1000 && x.quem.startsWith('Ana Maria') && x.quem.length === 40, 'texto e nome cortados e sem caractere de controle');
ok(!/"uid"/.test(JSON.stringify(r)), 'o número da conta não vai junto');
let p = await chegou(); ok(p.length === 1 && p[0].url === '/#opinioes' && /9 de 10/.test(p[0].body) && !/Ana|Gostei/.test(JSON.stringify(p)), 'a notificação sai na hora, sem nome e sem o texto');

console.log('sem nome');
await manda(H, { nota: 2, rec: 3, assina: false, nome: 'Caio Segredo', txt: 'Achei confuso', temas: ['confuso'] });
r = await le(); x = r.lista.find((y) => y.nota === 2);
ok(x.quem === null && x.em === null && /^\d{4}-\d\d-\d\d$/.test(x.dia), 'chega sem dono e sem hora, só com o dia');
ok(!/Segredo/.test(JSON.stringify(r)), 'o nome não entra nem se vier no pedido');
ok((await chegou()).length === 0, 'e não avisa na hora');
await call('/api/_dev', { tok: A, body: { hora: 15 } }); ok(!(await ronda()).some((y) => y.tag === 'opiniao'), 'às 15h, nada');
await call('/api/_dev', { tok: A, body: { hora: 19 } }); p = (await ronda()).filter((y) => y.tag === 'opiniao'); ok(p.length === 1 && /2 opiniões/.test(p[0].title) && !/de 10/.test(p[0].body), 'às 19h, o resumo do dia');
await manda(H, { assina: false }); ok(!(await ronda()).some((y) => y.tag === 'opiniao'), 'a que chega depois do resumo espera o dia seguinte');

console.log('quem lê');
for (const [t, q] of [[F, 'quem usa'], [undefined, 'quem não tem conta']]) { const s = t ? 403 : 401;
  ok((await call('/api/opinioes', { tok: t })).s === s && (await call('/api/opinioes/novas', { tok: t })).s === s && (await call('/api/opinioes/lidas', { tok: t, body: {} })).s === s && (await call('/api/opinioes/' + x.id, { tok: t, method: 'DELETE' })).s === s, q + ' não lê, não marca e não apaga'); }
await manda(G, { nota: 3, rec: 6, nome: 'Bia' }); await manda(G, { nota: 5, rec: 10, nome: 'Bia' }); await manda(A, { nota: 1, rec: 0, nome: 'Dona' });
r = await le(); const bia = r.lista.filter((y) => y.quem === 'Bia do trabalho');
ok(bia.length === 2 && bia[0].rec === 10 && !bia[0].velha && bia[1].velha, 'quem mandou duas vezes: vale a mais nova, com o nome que está no convite');
ok(r.lista.find((y) => y.rec === 0).teste === true, 'a da própria conta principal é teste');
ok((await call('/api/opinioes/novas', { tok: A })).j.n === 5, 'conta as novas sem o teste');
await call('/api/opinioes/lidas', { tok: A, body: {} }); r = await le(); ok(r.lista.every((y) => !y.nova) && (await call('/api/opinioes/novas', { tok: A })).j.n === 0, 'marcar como lidas');
await call('/api/opinioes/' + x.id, { tok: A, method: 'DELETE' }); ok(!(await le()).lista.some((y) => y.id === x.id), 'apagar uma');
for (let i = 0; i < 4; i++) await manda(F, {});
ok((await manda(F, {})).s === 429 && (await manda(G, {})).s === 200, 'no máximo 5 por dia, por conta');
ok((await call('/api/opiniao', { tok: G, body: { nota: 5, rec: 10, txt: 'x'.repeat(20000) } })).s === 413, 'pedido gigante é recusado');
console.log(fails ? fails + ' falhas' : 'tudo certo'); process.exit(fails ? 1 : 0);
