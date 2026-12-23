// Dado em dia: o servidor pede dado novo pra Pluggy quando o banco está parado (mais de 4 h), uma vez por
// hora no máximo, e respeita quando a Pluggy recusa. E o extrato em arquivo entra na coleção certa.
const B = 'http://127.0.0.1:8787', M = 'http://127.0.0.1:8790';
let fails = 0;
const ok = (c, msg) => { console.log((c ? '  ok  ' : '  FAIL') + ' ' + msg); if (!c) fails++; };
async function call(path, { tok, method, body } = {}) {
  const h = {}; if (tok) h.authorization = 'Bearer ' + tok; if (body !== undefined) h['content-type'] = 'application/json';
  const r = await fetch(B + path, { method: method || (body !== undefined ? 'POST' : 'GET'), headers: h, body: body !== undefined ? JSON.stringify(body) : undefined });
  let j = null; const t = await r.text(); try { j = JSON.parse(t); } catch { j = t; }
  return { s: r.status, j };
}
const mock = (q) => fetch(M + q).then((r) => r.json());
const patches = async () => (await mock('/_stats')).patchCalls;
const conexoes = async (tok, input = {}) => (await call('/api/bank', { tok, body: { tool: 'list_connections', input } })).j.payload.items;

console.log('— dado em dia');
let r = await call('/api/register', { body: {} }); const A = r.j.token; ok(r.s === 200 && A, 'conta criada');
r = await call('/api/bank/config', { tok: A, body: { clientId: 'client-abc-123', clientSecret: 'segredo-bom-123', itemId: 'item-123' } }); ok(r.s === 200, 'banco conectado');
await mock('/_set?velho=0');
let p0 = await patches(), it = await conexoes(A);
ok((await patches()) === p0, 'banco em dia: não pede atualização');
ok(it[0].updating === false && !!it[0].next_sync_at && !!it[0].last_synced_at, 'devolve quando foi a última leitura e a próxima: ' + JSON.stringify(it[0]));
await mock('/_set?velho=30');
it = await conexoes(A);
ok((await patches()) === p0 + 1, 'banco parado há 30 h: pede dado novo');
ok(it[0].updating === true, 'e avisa que está atualizando');
it = await conexoes(A);
ok((await patches()) === p0 + 1, 'não pede de novo na mesma hora');
await new Promise((x) => setTimeout(x, 4300));
it = await conexoes(A);
ok(it[0].updating === false && Date.now() - Date.parse(it[0].last_synced_at) < 60e3, 'depois de atualizar, a data é nova');
await mock('/_set?velho=50');
it = await conexoes(A, { atualizar: true });
ok((await patches()) === p0 + 1, '"Atualizar agora" respeita os 10 min desde o último pedido');
ok(Date.now() - Date.parse(it[0].last_synced_at) > 48 * 3600e3, 'e mostra a data velha de verdade');

console.log('— Pluggy recusa o pedido');
const inv = (await call('/api/invite', { tok: A, method: 'POST' })).j.code;
r = await call('/api/register', { body: { invite: inv } }); const C = r.j.token; ok(!!C, 'segunda conta (convite)');
await call('/api/bank/config', { tok: C, body: { clientId: 'client-xyz-789', clientSecret: 'segredo-bom-456', itemId: 'item-789' } });
await mock('/_set?velho=30&recusa=item-789');
let p1 = await patches(); await conexoes(C);
ok((await patches()) === p1 + 1, 'tenta uma vez');
await conexoes(C, { atualizar: true });
ok((await patches()) === p1 + 1, 'depois da recusa, não insiste (nem no "Atualizar agora")');
await mock('/_set?recusa=&velho=0');

console.log('— extrato em arquivo');
const doc = { inst: 'Cora', tipo: 'conta', final: '0001', saldo: 120.5, saldoEm: '2026-12-20', de: '2026-12-01', ate: '2026-12-20', em: Date.now(), arq: 'ofx', t: [['f1', '2026-12-10', -12.5, 'PADARIA']] };
r = await call('/api/doc/extrato/abc123', { tok: A, method: 'PUT', body: { data: doc } }); ok(r.s === 200, 'guarda o extrato na coleção dele');
r = await call('/api/data', { tok: A }); ok(r.j.cols.extrato && r.j.cols.extrato[0].inst === 'Cora', 'volta com os dados');
r = await call('/api/doc/extratox/abc', { tok: A, method: 'PUT', body: { data: doc } }); ok(r.s === 400, 'coleção desconhecida continua recusada');
r = await call('/api/doc/extrato/abc123', { tok: A, method: 'DELETE' }); ok(r.s === 200, 'apaga');

console.log(fails ? `\n${fails} falha(s)` : '\ntudo certo');
process.exit(fails ? 1 : 0);
