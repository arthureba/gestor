// Conversa com a chave da Anthropic: só a conta principal, até CHAT_ABERTO=1. A chave aqui é de mentira e a chamada nem
// chega na Anthropic pros convidados. Sobe com: IA_CHAVE=1 ./test/run.sh
import assert from 'node:assert/strict';
const B = 'http://127.0.0.1:8787', J = { 'content-type': 'application/json' };
const cria = async (invite) => (await (await fetch(B + '/api/register', { method: 'POST', headers: J, body: JSON.stringify({ invite }) })).json());
const H = (t) => ({ ...J, authorization: 'Bearer ' + t });
const dona = await cria(''), T = dona.token;
const inv = await (await fetch(B + '/api/invite', { method: 'POST', headers: H(T), body: '{}' })).json();
const conv = await cria(inv.code || inv.invite);
const me = async (t) => (await (await fetch(B + '/api/me', { headers: H(t) })).json());
const fala = (t) => fetch(B + '/api/ai/chat', { method: 'POST', headers: H(t), body: JSON.stringify({ messages: [{ role: 'user', content: 'oi' }], tools: [] }) });
const a = await me(T), b = await me(conv.token);
assert.equal(a.role, 'owner'); assert.equal(a.ia, true); assert.equal(a.iaTeste, undefined); assert.equal(b.role, 'user'); assert.equal(b.ia, false);
const r = await fala(conv.token); assert.equal(r.status, 503); assert.equal((await r.json()).error.code, 'no_key', 'convidado nem chama a IA');
const d = await fala(T); assert.notEqual((await d.json()).error?.code, 'no_key', 'a conta principal passa da trava');
console.log('ok · conversa só na conta principal');
