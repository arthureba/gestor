// Conversa na versão de teste, de graça (Workers AI): só a conta principal, sem a chave da Anthropic.
// A situação vem do aparelho antes do modelo, o modelo vê a conversa em texto e só lê movimentações
// ou registra pagamento; 20 perguntas por dia. Roda com o servidor zerado e a IA de teste: ./test/run.sh cf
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
const TOOLS = ['ler_situacao', 'ler_transacoes', 'salvar_nota', 'adicionar_compromisso', 'adicionar_sonho', 'registrar_pagamento'].map((name) => ({ name, description: 'teste ' + name, input_schema: { type: 'object', properties: {} } }));
const DADOS = { saldo: 300, dividas: [{ nome: 'Cartão', falta: 3000 }, { nome: 'Empréstimo', falta: 20000 }] };
const chat = (tok, messages) => call('/api/ai/chat', { tok, body: { messages, tools: TOOLS } });
// faz a pergunta como o app faz: manda, roda a ferramenta que pedirem e manda de volta, até vir texto
async function pergunta(tok, primeira, roda = {}) {
  const msgs = [{ role: 'user', content: primeira }], passos = [];
  for (let i = 0; i < 6; i++) {
    const r = await chat(tok, msgs);
    passos.push(r);
    if (r.s !== 200 || r.j.stop_reason !== 'tool_use') return { r, passos, msgs };
    msgs.push({ role: 'assistant', content: r.j.content });
    msgs.push({ role: 'user', content: r.j.content.filter((c) => c.type === 'tool_use').map((u) => ({ type: 'tool_result', tool_use_id: u.id, content: JSON.stringify(u.name === 'ler_situacao' ? DADOS : (roda[u.name] || { ok: true })) })) });
  }
  return { r: passos[passos.length - 1], passos, msgs };
}
const txt = (r) => ((r.j && r.j.content) || []).filter((c) => c.type === 'text').map((c) => c.text).join('\n');

console.log('— quem tem a versão de teste');
const A = (await call('/api/register', { body: {} })).j.token;
const code = (await call('/api/invite', { tok: A, method: 'POST' })).j.code;
const U = (await call('/api/register', { body: { invite: code } })).j.token;
let me = (await call('/api/me', { tok: A })).j;
ok(me.role === 'owner' && me.ia === true && me.iaTeste === true, 'a conta principal tem a conversa ligada, na versão de teste: ' + JSON.stringify(me));
me = (await call('/api/me', { tok: U })).j;
ok(me.role !== 'owner' && me.ia === false && !me.iaTeste, 'quem entrou por convite continua com o Dito se apresentando: ' + JSON.stringify(me));
let r = await chat(U, [{ role: 'user', content: [{ type: 'text', text: 'oi' }] }]);
ok(r.s === 503 && r.j.error && r.j.error.code === 'no_key', 'e o servidor não responde a conversa dele');

console.log('— uma pergunta');
let p = await pergunta(A, [{ type: 'text', text: 'Quanto eu devo?' }]);
const p0 = p.passos[0].j;
ok(p0.stop_reason === 'tool_use' && p0.content.length === 1 && p0.content[0].name === 'ler_situacao', 'primeiro pede a situação ao aparelho (sem gastar o modelo)');
let t = txt(p.r);
ok(p.r.s === 200 && p.r.j.stop_reason === 'end_turn' && /li 2 dívidas/.test(t), 'o modelo recebe os dados do aparelho e responde: ' + t);
ok(/Sistema: teste/.test(t) && /Ferramentas: ler_transacoes,registrar_pagamento\./.test(t), 'com a regra da versão de teste e só as ferramentas de ler movimentações e registrar pagamento');
ok(!t.includes('**') && !/\[cara:/.test(t) && p.r.j.cara === 'confere' && p.r.j.teste === true, 'sem markdown, com a cara do Dito à parte');

console.log('— registrar pagamento (o app confirma na tela)');
p = await pergunta(A, [{ type: 'text', text: 'Paguei 100 no cartão' }]);
const usa = p.passos.map((x) => (x.j.content || []).filter((c) => c.type === 'tool_use').map((c) => c.name + JSON.stringify(c.input)).join(','));
ok(usa[0] === 'ler_situacao{}' && usa[1] === 'registrar_pagamento{"divida":"Cartão","valor":100}', 'pede a situação e depois registrar_pagamento com a dívida e o valor: ' + usa.join(' | '));
ok(/Pagamento registrado/.test(txt(p.r)), 'e responde depois do resultado');

console.log('— chamada escrita como texto e foto');
p = await pergunta(A, [{ type: 'text', text: 'me mostra em json' }]);
ok(p.passos[1].j.stop_reason === 'tool_use' && p.passos[1].j.content.some((c) => c.type === 'tool_use' && c.name === 'ler_transacoes' && c.input.inicio === '2026-12-01'), 'quando o modelo escreve a chamada como texto, vira ferramenta');
p = await pergunta(A, [{ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: 'AAAA' } }, { type: 'text', text: 'olha esse boleto' }]);
ok(/Tem foto/.test(txt(p.r)), 'foto vira um aviso em texto (o modelo de teste não vê fotos)');

console.log('— limite de 20 respostas do modelo por dia');
let feitas = 6, bloqueou = null;   // até aqui: 1 + 2 + 2 + 1 respostas do modelo (a situação não conta)
for (let i = 0; i < 20 && !bloqueou; i++) {
  const q = await pergunta(A, [{ type: 'text', text: 'Quanto eu devo? ' + i }]);
  if (q.r.s === 429) bloqueou = q.r; else feitas += q.passos.length - 1;
}
ok(feitas === 20 && bloqueou && /limite da versão de teste/.test(bloqueou.j.error.message), 'para na 21ª resposta, com aviso: ' + feitas + ' ' + (bloqueou ? bloqueou.j.error.message : ''));
r = await chat(A, [{ role: 'user', content: [{ type: 'text', text: 'oi' }] }]);
ok(r.s === 200 && r.j.content[0].name === 'ler_situacao', 'pedir a situação não gasta o limite');
console.log(fails ? `${fails} falhas` : 'tudo certo');
process.exit(fails ? 1 : 0);
