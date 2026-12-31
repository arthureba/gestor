// Conversa com a chave da Anthropic: só a conta principal até CHAT_ABERTO=1, com custo por pergunta, limite por pessoa e teto do mês.
// A Anthropic aqui é de mentira (porta 8791). Fechada: IA_CHAVE=1 ./test/run.sh && node test/api_chat_dono.mjs
// Aberta: IA_CHAVE=1 IA_VARS="--var CHAT_ABERTO:1 --var TETO_IA:0.012 --var TETO_IA_PESSOA:0.005" ./test/run.sh && node test/api_chat_dono.mjs aberto
import assert from 'node:assert/strict';
import http from 'node:http';
import { custo } from '../src/ai.js';
let recebidos = [], falha = null;
const S = http.createServer((q, r) => { let t = ''; q.on('data', (d) => (t += d)); q.on('end', () => { recebidos.push(JSON.parse(t));
  if (falha) { r.writeHead(falha[0]); return r.end(falha[1]); }
  r.writeHead(200, { 'content-type': 'application/json' }); r.end(JSON.stringify({ stop_reason: 'end_turn', content: [{ type: 'text', text: '[cara:ok] Beleza.' }], usage: { input_tokens: 10000, cache_creation_input_tokens: 0, cache_read_input_tokens: 10000, output_tokens: 1800 } })); }); }).listen(8791);
const B = 'http://127.0.0.1:8787', J = { 'content-type': 'application/json' }, H = (t) => ({ ...J, authorization: 'Bearer ' + t });
const cria = async (invite) => (await (await fetch(B + '/api/register', { method: 'POST', headers: J, body: JSON.stringify({ invite }) })).json()).token;
const T = await cria(''), inv = await (await fetch(B + '/api/invite', { method: 'POST', headers: H(T), body: '{}' })).json(), F = await cria(inv.code);
const get = async (p, t) => (await fetch(B + p, { headers: H(t) })).json();
const fala = async (t, messages = [{ role: 'user', content: 'oi' }]) => { const r = await fetch(B + '/api/ai/chat', { method: 'POST', headers: H(t), body: JSON.stringify({ messages, tools: [] }) }); return { s: r.status, j: await r.json() }; };
const aberto = process.argv[2] === 'aberto';
assert.equal(custo('claude-haiku-5-5', { input_tokens: 1e4, output_tokens: 1e3 }).micro, 1500);
assert.equal(custo('claude-haiku-5-5', { input_tokens: 2e5, output_tokens: 0 }).micro, 1e5, 'acima de 100 mil tokens, 5 vezes mais');
assert.equal(custo('outro', { output_tokens: 1000 }).micro, 20000, 'modelo desconhecido conta pelo mais caro');
assert.equal((await get('/api/me', T)).ia, true); assert.equal((await get('/api/me', F)).ia, aberto);
if (!aberto) {
  let r = await fala(F); assert.equal(r.s, 503); assert.equal(r.j.error.code, 'no_key'); assert.equal(recebidos.length, 0, 'convidado nem chama a IA');
  r = await fala(T); assert.equal(r.s, 200); assert.equal(r.j.custo, 2000); assert.equal(r.j.content[0].text, 'Beleza.');
  await fala(T, [{ role: 'user', content: 'oi' }, { role: 'assistant', content: [{ type: 'tool_use', id: 'a', name: 'ler_situacao', input: {} }] }, { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'a', content: '{}' }] }]);
  const ia = (await get('/api/painel', T)).ia; assert.deepEqual([ia.q, ia.micro, ia.teto, ia.pessoa, ia.aberto], [1, 4000, 80e6, 2e6, false], 'a volta da ferramenta soma custo, não pergunta');
  for (const [f, m] of [[[401, '{}'], /recusou a chave/], [[400, 'Your credit balance is too low'], /crédito/], [[500, 'x'], /api 500/]]) { falha = f; r = await fala(T); assert.equal(r.s, 503); assert.match(r.j.error.message, m); }
} else {
  let r = await fala(F); assert.equal(r.s, 200); assert.equal(r.j.custo, undefined, 'convidado não vê custo');
  await fala(F); await fala(F); r = await fala(F); assert.equal(r.s, 429); assert.match(r.j.error.message, /bastante/); // 6000 de 5000
  for (let i = 0; i < 3; i++) assert.equal((await fala(T)).s, 200, 'a principal segue');
  r = await fala(T); assert.equal(r.s, 429); assert.match(r.j.error.message, /acabou/, 'o teto do mês vale pra todo mundo');
  falha = null; const p = await get('/api/painel', T); assert.equal(p.lista[0].ia.q, 3); assert.equal(p.ia.micro, 12000);
}
console.log('ok · conversa: acesso, custo, limite por pessoa e teto (' + (aberto ? 'aberta' : 'fechada') + ')'); process.exit(0);
