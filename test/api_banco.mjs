// O nome do banco de quem conecta pelo Meu Pluggy: o conector vem como "MeuPluggy" e o banco de verdade
// sai do código de compensação das contas, da marca do cartão ou das transferências.
// uso: ./test/run.sh && node test/api_banco.mjs
import { nomeDoBanco, temNome } from '../src/pluggy.js';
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

console.log('— a regra, sem servidor');
const MP = { connector: { name: 'MeuPluggy' } }, conta = (tn, extra) => ({ type: 'BANK', name: 'Conta', bankData: tn ? { transferNumber: tn } : undefined, ...extra });
ok(nomeDoBanco({ connector: { name: 'Nubank' } }, [conta('341/1/2')], '') === 'Nubank', 'conector do próprio banco: vale o nome dele');
ok(nomeDoBanco(MP, [conta('260/0001/1234567-8')], 'MeuPluggy') === 'Nubank', 'Meu Pluggy com conta 260: Nubank');
ok(nomeDoBanco(MP, [conta('1/1234/5678-9')], '') === 'Banco do Brasil', 'código com um dígito só (1 = 001)');
ok(nomeDoBanco(MP, [conta('0341/1234/56789-0')], '') === 'Itaú', 'código com zero na frente');
ok(nomeDoBanco(MP, [conta('999/0001/1-1')], '') === 'Banco', 'código que não está na tabela não vira nome errado');
ok(nomeDoBanco(MP, [{ type: 'CREDIT', name: 'Cartão', marketingName: 'Nubank Ultravioleta' }], '') === 'Nubank', 'só cartão: a marca no nome');
ok(nomeDoBanco(MP, [{ type: 'CREDIT', name: 'Mastercard Internacional' }], '') === 'Banco', '"Internacional" não é o Inter');
ok(nomeDoBanco(MP, [conta('077/1/1'), conta('336/1/2'), conta('077/1/3')], '') === 'Inter e C6 Bank', 'duas instituições na mesma conexão');
ok(nomeDoBanco(MP, [], 'MeuPluggy') === 'Banco' && nomeDoBanco(MP, [], 'Meu Pluggy') === 'Banco', 'o nome do conector guardado nunca vira nome de banco');
ok(nomeDoBanco(MP, [], 'Nubank') === 'Nubank', 'nome bom já guardado continua valendo');
ok(!temNome('MeuPluggy') && !temNome('') && !temNome('Banco') && temNome('Pluggy Bank') && temNome('Inter'), 'o que conta como nome de banco');

console.log('— no servidor');
let r = await call('/api/register', { body: {} }); const A = r.j.token; ok(r.s === 200 && A, 'entrou');
const T = async (tool, input) => (await call('/api/bank', { tok: A, body: { tool, input: input || {} } })).j.payload;
const nomeDe = (p, id) => p.items.find((c) => c.connection_id === id)?.institution?.display_name;
r = await call('/api/bank/config', { tok: A, body: { clientId: 'client-abc-123', clientSecret: 'segredo-bom-123', itemId: 'item-mp-nu' } });
ok(r.s === 200 && r.j.institution === 'Nubank', 'conecta pelo Meu Pluggy e já sabe o banco: ' + JSON.stringify(r.j));
r = await call('/api/bank/config', { tok: A }); ok(r.j.banks[0].institution === 'Nubank' && !/pluggy/i.test(JSON.stringify(r.j.banks)), 'o nome guardado é o do banco');
let p = await T('list_connections'); ok(nomeDe(p, 'item-mp-nu') === 'Nubank' && p.items[0].institution.name === 'Nubank', 'lista de bancos: Nubank');
p = await T('open_finance_list_accounts', { page_size: 50 }); ok(p.items.length === 2 && p.items.every((a) => a.institution === 'Nubank'), 'conta e cartão dizem Nubank');

r = await call('/api/bank/config/item', { tok: A, body: { itemId: 'item-mp-cartao' } }); ok(r.s === 200 && r.j.institution === 'Itaú', 'banco só com cartão: a marca do cartão diz Itaú');
r = await call('/api/bank/config/item', { tok: A, body: { itemId: 'item-mp-mudo' } }); ok(r.s === 200 && r.j.institution === 'Banco', 'quando nada diz o banco, fica "Banco" (nunca "MeuPluggy")');
r = await call('/api/bank/config', { tok: A }); ok(r.j.banks.length === 3 && r.j.banks[2].institution === '', 'sem nome achado, o guardado fica vazio');
p = await T('list_connections'); ok(nomeDe(p, 'item-mp-mudo') === 'Banco' && nomeDe(p, 'item-mp-cartao') === 'Itaú' && !/pluggy/i.test(JSON.stringify(p)), 'lista: Nubank, Itaú e Banco, sem o nome do conector');

// uma saída da conta com o banco de quem paga: é o banco da pessoa
await fetch(M + '/_add', { method: 'POST', body: JSON.stringify({ id: 't-mp-pix1', accountId: 'acc-mp-mudo', type: 'DEBIT', amount: 40, description: 'Pix enviado', paymentData: { payer: { name: 'ANA TESTE', routingNumber: '341' }, receiver: { name: 'LOJA', routingNumber: '260' } }, category: 'Transfers' }) });
const hoje = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10), antes = new Date(Date.now() - 40 * 864e5).toISOString().slice(0, 10);
p = await T('open_finance_list_transactions', { start_date: antes, end_date: hoje });
ok(p.items.find((t) => t.transaction_id === 't-mp-pix1')?.institution === 'Itaú', 'a transferência mostra de que banco a pessoa paga: Itaú (e não o do recebedor)');
p = await T('list_connections'); ok(nomeDe(p, 'item-mp-mudo') === 'Itaú', 'o nome achado depois fica valendo na lista');
r = await call('/api/bank/config', { tok: A }); ok(r.j.banks[2].institution === 'Itaú', 'e fica guardado');

// a conta passa a trazer o código: ele vale mais que o palpite da transferência
await fetch(M + '/_set?compe=104');
p = await T('open_finance_list_accounts', { page_size: 50 }); ok(p.items.find((a) => a.account_id === 'acc-mp-mudo')?.institution === 'Caixa', 'o código da conta corrige o nome: Caixa');
p = await T('list_connections'); ok(nomeDe(p, 'item-mp-mudo') === 'Caixa', 'e a lista acompanha');

r = await call('/api/bank/config/item/item-mp-cartao', { tok: A, method: 'DELETE' }); ok(r.j.banks === 2, 'tira um banco');
r = await call('/api/bank/config/item', { tok: A, body: { itemId: 'item-mp-dois' } }); ok(r.s === 200 && r.j.institution === 'Inter e C6 Bank', 'duas instituições numa conexão: ' + r.j.institution);

console.log(fails ? `\n${fails} FALHA(S)` : '\ntudo certo');
process.exit(fails ? 1 : 0);
