// O acesso ao banco guardado no servidor: fechado com o segredo BANK_KEY, e o que acontece sem ele ou quando ele muda.
// Roda sozinho: sobe o servidor quatro vezes, mantendo os dados entre uma e outra (não precisa do ./test/run.sh antes).
import { execFileSync } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import { temChave, fechado, fecha, abre } from '../src/guarda.js';
const B = 'http://127.0.0.1:8787', raiz = new URL('..', import.meta.url).pathname;
let fails = 0;
const ok = (c, msg) => { console.log((c ? '  ok  ' : '  FAIL') + ' ' + msg); if (!c) fails++; };
const call = async (path, { tok, method, body } = {}) => {
  let r;
  // depois que o servidor sobe de novo, a primeira ligação pode cair numa conexão antiga: tenta de novo
  for (let i = 0; ; i++) {
    try { r = await fetch(B + path, { method: method || (body !== undefined ? 'POST' : 'GET'), headers: { ...(tok ? { authorization: 'Bearer ' + tok } : {}), 'content-type': 'application/json' }, body: body !== undefined ? JSON.stringify(body) : undefined }); break; }
    catch (e) { if (i >= 3) throw e; await new Promise((ok) => setTimeout(ok, 400)); }
  }
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch { j = t; }
  return { s: r.status, j, t };
};
// sobe o servidor de teste. chave: undefined = o segredo de mentira de sempre; '' = sem segredo; outro texto = outro segredo
function sobe(chave, mantem) {
  const env = { ...process.env }; delete env.BANK_KEY; delete env.MANTEM;
  if (chave !== undefined) env.BANK_KEY = chave;
  if (mantem) env.MANTEM = '1';
  execFileSync('bash', ['test/run.sh'], { cwd: raiz, env, stdio: 'ignore' });
}
// o que está no disco sobre o banco, somando todas as contas (é o que veria quem pusesse a mão no armazenamento)
function noDisco() {
  const d = raiz + '.wrangler/state/v3/do/gestor-UserDO/', out = [];
  for (const f of fs.readdirSync(d)) {
    if (!f.endsWith('.sqlite') || f === 'metadata.sqlite') continue;
    const db = new DatabaseSync(d + f, { readOnly: true });
    try { for (const r of db.prepare("SELECT k, v FROM meta WHERE k IN ('bank','pk')").all()) out.push({ k: r.k, v: r.v, o: JSON.parse(r.v) }); } catch { /* espaço sem banco */ }
    db.close();
  }
  return out;
}
const texto = () => noDisco().map((x) => x.v).join('\n');
const contas = (tok) => call('/api/bank', { tok, body: { tool: 'open_finance_list_accounts' } });
const conecta = (tok, sec, item = 'item-123') => call('/api/bank/config', { tok, body: { clientId: 'client-abc-123', clientSecret: sec, itemId: item } });

console.log('— a cifra, sozinha');
const E = { BANK_KEY: 'um-segredo-de-teste-bem-comprido-123' };
const emb = await fecha(E, 'segredo-da-pluggy', 'rotulo:a');
ok(fechado(emb) && !JSON.stringify(emb).includes('segredo-da-pluggy') && (await abre(E, emb, 'rotulo:a')) === 'segredo-da-pluggy', 'fecha e abre de volta');
ok(JSON.stringify(await fecha(E, 'segredo-da-pluggy', 'rotulo:a')) !== JSON.stringify(emb), 'o mesmo texto nunca sai igual duas vezes');
ok(await abre(E, emb, 'rotulo:b').then(() => false, () => true), 'embrulho de um lugar não abre em outro');
ok(await abre({ BANK_KEY: 'outro-segredo-de-teste-bem-comprido-9' }, emb, 'rotulo:a').then(() => false, () => true), 'com outro segredo não abre');
ok(await abre(E, { ...emb, ct: emb.ct.slice(0, -2) + (emb.ct.endsWith('AA') ? 'BB' : 'AA') }, 'rotulo:a').then(() => false, () => true), 'embrulho mexido não abre');
ok(temChave(E) && !temChave({}) && !temChave({ BANK_KEY: '' }) && !temChave({ BANK_KEY: 'curto' }) && !temChave({ BANK_KEY: '   ' + ' '.repeat(30) }), 'segredo vazio ou curto conta como não cadastrado');

console.log('— sem o segredo: tudo como antes');
sobe('');
let r = await call('/api/register', { body: {} }); const A = r.j.token;
const conv = async () => (await call('/api/invite', { tok: A, method: 'POST' })).j.code;
const Bt = (await call('/api/register', { body: { invite: await conv() } })).j.token;
ok((await conecta(A, 'segredo-texto-123')).s === 200 && (await contas(A)).j.payload.items.length === 2, 'conecta e lê o banco');
let d = noDisco(); ok(d.find((x) => x.k === 'bank').o.clientSecret === 'segredo-texto-123' && !d.find((x) => x.k === 'bank').o.sec, 'no disco, o Client Secret fica em texto (é o que o segredo vem resolver)');

console.log('— o segredo chega: o que já estava guardado é fechado na primeira leitura');
sobe(undefined, true);
ok((await call('/api/me', { tok: A })).j.role === 'owner', 'a conta continua lá');
ok(texto().includes('segredo-texto-123'), 'antes de alguém ler o banco, o registro antigo ainda está em texto');
r = await contas(A); ok(r.s === 200 && r.j.payload.items.length === 2, 'a leitura do banco segue funcionando');
d = noDisco(); const bk = d.find((x) => x.k === 'bank').o, pk = d.find((x) => x.k === 'pk').o;
ok(fechado(bk.sec) && bk.clientSecret === undefined && !texto().includes('segredo-texto-123'), 'depois da leitura, o Client Secret some do disco: fica só o embrulho');
ok(fechado(pk.key) && !/"key":"k-/.test(texto()), 'a chave temporária da Pluggy também fica fechada');
ok((await conecta(Bt, 'segredo-novo-456', 'item-456')).s === 200 && !texto().includes('segredo-novo-456'), 'banco conectado agora já entra fechado');
r = await call('/api/bank/config/item', { tok: A, body: { itemId: 'item-456' } }); ok(r.s === 200 && r.j.banks === 2, 'adicionar outro banco usa o acesso guardado');
r = await contas(A); ok(r.s === 200 && r.j.payload.items.length === 4, 'e os dois bancos respondem');
ok((await call('/api/bank/config/item/item-456', { tok: A, method: 'DELETE' })).j.banks === 1 && fechado(noDisco().find((x) => x.k === 'bank' && x.o.items.some((i) => i.itemId === 'item-123') && x.o.items.length === 1).o.sec), 'tirar um banco mantém o acesso fechado');
r = await call('/api/bank/config', { tok: A }); ok(r.j.connected && r.j.clientId === 'client-a…' && !/segredo/.test(r.t), 'o app continua recebendo só o começo do Client ID');
ok((await conecta(A, 'segredo-trocado-789')).s === 200 && (await contas(A)).s === 200 && !texto().includes('segredo-trocado-789'), 'trocar os códigos guarda o novo fechado');
ok(!/segredo-(texto|novo|trocado)/.test(texto()), 'nenhum Client Secret legível no disco');

console.log('— o segredo muda: o acesso guardado não abre, e a pessoa conecta de novo');
sobe('outro-segredo-diferente-9876543210', true);
r = await contas(A); ok(r.s === 409 && r.j.error.code === 'needs_reauth' && !/segredo/.test(r.t), 'a leitura avisa que precisa reconectar (' + r.s + ' ' + (r.j.error && r.j.error.code) + ')');
ok((await call('/api/bank/config', { tok: A })).j.connected === true && (await call('/api/data', { tok: A })).s === 200, 'o resto do app segue funcionando');
ok((await conecta(A, 'segredo-depois-000')).s === 200 && (await contas(A)).s === 200 && !texto().includes('segredo-depois-000'), 'conectou de novo: volta a ler, e fechado com o segredo novo');

console.log('— o segredo some: nada fechado vira texto sozinho');
sobe('', true);
r = await contas(Bt); ok(r.s === 409 && r.j.error.code === 'needs_reauth', 'sem o segredo, o acesso fechado não abre');
ok(!/segredo-(texto|novo|trocado|depois)/.test(texto()), 'e continua fechado no disco');
r = await call('/api/push/checkin', { tok: Bt, method: 'POST' }); ok(r.s === 200 && !/segredo/.test(r.t), 'a rotina do banco não quebra (' + JSON.stringify(r.j) + ')');

console.log(fails ? `\n${fails} FALHA(S)` : '\ntudo certo');
process.exit(fails ? 1 : 0);
