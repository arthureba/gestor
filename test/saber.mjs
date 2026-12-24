// A base de conhecimento do Dito (saber/): a base está certa, os arquivos gerados estão em dia, as constantes do
// app batem com os fatos que valem hoje, o catálogo reconhece as dívidas pelo nome e o manual vai pra conversa.
// Não precisa do servidor. Fato com a revisão vencida não derruba o teste: quem cuida disso é a ronda
// (node saber/gera.mjs --vencidos mostra a lista).
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { carrega, valida, monta, manual, confereCodigo, vencidos, versao, hojeSP, mesDoAno, FASES } from '../saber/gera.mjs';

const le = (p) => fs.readFileSync(new URL(p, import.meta.url), 'utf8');
const B = carrega(), HOJE = hojeSP();
const ctx = { console }; ctx.window = ctx; vm.createContext(ctx); vm.runInContext(le('../web/saber.js'), ctx);
const S = ctx.SABER, J = (x) => JSON.parse(JSON.stringify(x));
let ok = 0; const t = (nome, fn) => { fn(); ok++; console.log('ok ·', nome); };

t('a base não tem problema', () => { assert.deepEqual(valida(B), []); });
t('o conferidor acha base quebrada', () => {
  const ruim = (muda) => { const b = J(B); muda(b); return valida(b).length > 0; };
  assert.ok(ruim((b) => { b.fatos.fatos[0].fonte = ''; }), 'fato sem fonte');
  assert.ok(ruim((b) => { b.fatos.fatos[0].conferido_em = 'ontem'; }), 'data torta');
  assert.ok(ruim((b) => { b.fatos.fatos.find((f) => f.id === 'juro_rotativo').mes = 12; }), 'taxa do mês que não bate com a do ano');
  assert.ok(ruim((b) => { b.fatos.fatos = b.fatos.fatos.filter((f) => f.id !== 'limite_rotativo'); }), 'falta um fato que o motor usa');
  assert.ok(ruim((b) => { b.nucleo.frentes[0].peso = 50; }), 'pesos que não somam 100');
  assert.ok(ruim((b) => { b.nucleo.fases.pop(); }), 'fase faltando');
  assert.ok(ruim((b) => { b.nucleo.fases[0].passos[0] = 'Pagar {banana}.'; }), 'campo que o motor não preenche');
  assert.ok(ruim((b) => { b.dividas.tipos[0].palavras = ['Pensão']; }), 'palavra com acento');
  assert.ok(ruim((b) => { b.dividas.tipos[0].cons = 7; }), 'consequência fora de 1 a 4');
  assert.ok(ruim((b) => { b.fatos.fatos[0].t = 'Veja em https://exemplo.com'; }), 'link no texto do fato');
});
t('os arquivos gerados estão em dia (senão: node saber/gera.mjs)', () => {
  const g = monta(B);
  assert.equal(le('../web/saber.js'), g.web, 'web/saber.js está velho');
  assert.equal(le('../src/saber.js'), g.src, 'src/saber.js está velho');
});
t('o app montado leva a base de hoje', () => {
  const html = le('../public/index.html');
  assert.equal(html.split(le('../web/saber.js')).length - 1, 1, 'o public/index.html não tem o web/saber.js atual: rode python3 test/monta.py');
  for (const f of ['raiox.js', 'raiox_tela.js', 'raiox.css']) assert.equal(html.split(le('../web/' + f)).length - 1, 1, 'o public/index.html não tem o web/' + f + ' atual');
});
t('as constantes do app batem com os fatos que valem hoje', () => {
  assert.deepEqual(confereCodigo(B, le('../public/index.html'), HOJE), []);
  const errado = le('../public/index.html').replace(/const MSALMIN=\d+/, 'const MSALMIN=1');
  if (B.fatos.fatos.some((f) => f.codigo === 'MSALMIN' && f.situacao === 'vigente' && (!f.vale_ate || f.vale_ate >= HOJE) && (!f.vale_de || f.vale_de <= HOJE))) assert.equal(confereCodigo(B, errado, HOJE).length, 1, 'acha a constante errada');
  assert.ok(Math.abs(mesDoAno(446) - 15.19) < 0.02);
});
t('no app não entra endereço de fonte nem pendência', () => {
  const w = le('../web/saber.js');
  assert.ok(!/https?:\/\//.test(w), 'link dentro do web/saber.js'); assert.ok(!w.includes('pendencias'));
  assert.ok(S.fatos.length >= 7 && S.fatos.every((f) => !('fonte' in f) && !('codigo' in f)));
});
t('fato pela data: vale o mais novo que já começou', () => {
  assert.equal(S.num('salario_minimo', 'valor', '2026-12-24'), 1621);
  const f27 = B.fatos.fatos.find((f) => f.serie === 'salario_minimo' && f.vale_de === '2027-01-01');
  if (f27) assert.equal(S.num('salario_minimo', 'valor', '2027-01-01'), f27.valor);
  assert.equal(S.num('nao_existe', 'valor', HOJE, 7), 7);
  assert.equal(S.fato('desenrola'), null, 'fato encerrado não vai pro motor');
  const r = S.regra('limite_rotativo'); assert.ok(r && r.faturas >= 2 && r.janela_meses >= 1 && /^\d{4}-\d{2}-\d{2}$/.test(r.conta_de) && /^\d{4}-\d{2}-\d{2}$/.test(r.vale_de));
});
t('faixas e fases', () => {
  assert.equal(S.faixa(0).i, 0); assert.equal(S.faixa(100).i, S.nucleo.faixas.length - 1); assert.equal(S.faixa(250).i, S.nucleo.faixas.length - 1);
  let ant = -1; for (let n = 0; n <= 100; n++) { const f = S.faixa(n); assert.ok(f.i >= ant && n >= f.de && n <= f.ate); ant = f.i; }
  for (const id of FASES) assert.ok(S.fase(id) && S.fase(id).passos.length >= 1);
});
t('o catálogo reconhece a dívida pelo nome', () => {
  const c = (n, f, e) => S.classifica(n, f, e).id, cons = (n, f, e) => S.classifica(n, f, e).cons;
  const casos = [['Conta de luz Enel', 'basicas'], ['Água', 'basicas'], ['Aluguel do apartamento', 'aluguel'], ['Condomínio do apartamento', 'condominio'], ['IPTU do imóvel', 'impostos'],
    ['Financiamento da casa', 'casa'], ['Carro', 'veiculo'], ['Financiamento da moto', 'veiculo'], ['Empréstimo do carro', 'pessoal'], ['Empréstimo Itaú', 'pessoal'], ['Cartão Nubank', 'cartao'], ['Nubank', 'cartao'],
    ['Cartão Renner', 'cartao'], ['Carnê Casas Bahia', 'carne'], ['Cheque especial Itaú', 'cheque'], ['Consignado INSS', 'consignado'], ['Crédito do trabalhador', 'consignado'], ['Pensão alimentícia', 'pensao'],
    ['Fatura Claro', 'servicos'], ['Internet', 'servicos'], ['MEI atrasado', 'impostos'], ['Mãe', 'pessoa'], ['Faculdade', 'estudo']];
  for (const [n, id] of casos) assert.equal(c(n), id, n);
  assert.equal(cons('Conta de luz'), 1); assert.equal(cons('Pensão'), 1); assert.equal(cons('Aluguel'), 1); assert.equal(cons('Carro'), 2); assert.equal(cons('Cartão'), 3); assert.equal(cons('Tia'), 4);
  // palavra inteira: pedaço de palavra não vale
  for (const n of ['Dívida das férias', 'Último boleto', 'Gasolina', 'Paixão', 'Interestadual']) assert.equal(c(n, 'outra'), 'outra', n);
  assert.equal(S.classifica('Coisa esquisita', 'outra').desconhecida, true);
  // a família que a pessoa marcou manda; a que o app adivinhou, não
  assert.equal(c('Fatura Claro', 'cartao', true), 'cartao'); assert.equal(c('Fatura Claro', 'cartao', false), 'servicos');
  assert.equal(c('João', 'pessoa'), 'pessoa'); assert.equal(c('Conta atrasada', 'contas'), 'conta'); assert.equal(c('Conta de luz', 'contas', true), 'basicas');
  assert.equal(c('', ''), 'outra'); assert.equal(c(null), 'outra');
  const x = S.classifica('Cartão'); x.saidas.push('mexi'); assert.ok(!S.classifica('Cartão').saidas.includes('mexi'), 'quem usa não estraga a base');
});
t('o manual vai pra conversa, com as regras e os fatos', () => {
  const m = manual(B);
  assert.ok(m.length > 3000 && m.length <= 11000, 'tamanho do manual: ' + m.length);
  assert.ok(!/\{\{|\}\}|undefined|\[object/.test(m)); assert.ok(!/https?:\/\//.test(m), 'o manual não leva link');
  for (const k of ['raio_x', 'CVV', '188', 'Não recomenda investimento', 'Procon', 'Defensoria', 'ler_situacao', 'não sabe', 'Tira casa, luz ou liberdade', 'golpe']) assert.ok(m.includes(k), 'o manual fala de: ' + k);
  for (const f of S.nucleo.fases) assert.ok(m.includes(f.nome), 'o manual lista a fase ' + f.nome);
  for (const f of B.fatos.fatos.filter((x) => x.usa.includes('chat') && x.situacao === 'vigente' && x.id !== 'cvv')) assert.ok(m.includes(f.t), 'o manual leva o fato ' + f.id);
  const anun = B.fatos.fatos.find((f) => f.situacao === 'anunciado' && f.usa.includes('chat')); if (anun) assert.ok(m.includes('Ainda não vale: ' + anun.t));
  const ai = le('../src/ai.js');
  assert.ok(/import \{[^}]*MANUAL[^}]*\} from '\.\/saber\.js'/.test(ai), 'src/ai.js importa o MANUAL');
  assert.ok(/system: \[\{ type: 'text', text: CEREBRO \}, \{ type: 'text', text: MANUAL, cache_control/.test(ai), 'o MANUAL vai junto com o CEREBRO em toda conversa');
});
t('a lista do que está pra revisar', () => {
  assert.equal(vencidos(B, '2000-01-01').length, 0);
  const todos = vencidos(B, '2999-01-01'); assert.ok(todos.length >= 10 && todos.every((f) => f.situacao !== 'encerrado'));
  assert.match(versao(B), /^\d{4}-\d{2}-\d{2}$/);
});
const pend = vencidos(B, HOJE);
console.log(`${ok} testes da base passaram · versão ${versao(B)}${pend.length ? ' · ' + pend.length + ' fato(s) na hora de revisar: ' + pend.map((f) => f.id).join(', ') : ''}`);
