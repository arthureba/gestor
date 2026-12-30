// Leitor de extrato: OFX e CSV dos bancos mais comuns, com e sem saldo, conta e cartão.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const dir = new URL('./extratos/', import.meta.url);
const ctx = { TextDecoder, console }; ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(new URL('../web/extrato_ler.js', import.meta.url), 'utf8'), ctx);
const E = ctx.EXTLER, HOJE = '2026-12-20';
const J = (x) => JSON.parse(JSON.stringify(x)); // o resultado vem de outro contexto: vira objeto daqui
const ler = (n) => J(E.ler(new Uint8Array(fs.readFileSync(new URL(n, dir))), n, HOJE));
const um = (n) => { const r = ler(n); assert.equal(r.contas.length, 1, n + ': uma conta'); return r.contas[0]; };
let ok = 0; const t = (nome, fn) => { fn(); ok++; console.log('ok ·', nome); };

t('OFX do Itaú em Latin-1', () => {
  const c = um('itau.ofx');
  assert.equal(c.inst, 'Itaú'); assert.equal(c.tipo, 'conta'); assert.equal(c.final, '6789');
  assert.equal(c.saldo, 1234.56); assert.equal(c.saldoEm, '2026-12-20'); assert.equal(c.de, '2026-11-01'); assert.equal(c.ate, '2026-12-20');
  assert.equal(c.t.length, 5);
  const sal = c.t.find((x) => x[2] === 3500); assert.match(sal[3], /SALÁRIO/, 'acento do Latin-1');
  const pix = c.t.find((x) => x[2] === -120.5); assert.equal(pix[3], 'PIX ENVIADO JOÃO PADEIRO', 'vírgula decimal no OFX e nome sem repetir');
  assert.equal(new Set(c.t.map((x) => x[0])).size, 5, 'ids únicos');
  assert.ok(c.t[0][1] >= c.t[4][1], 'mais novas primeiro');
});
t('CSV da conta Nubank', () => {
  const c = um('NU_conta_2026-12.csv');
  assert.equal(c.inst, 'Nubank'); assert.equal(c.tipo, 'conta'); assert.equal(c.saldo, null, 'esse CSV não traz saldo');
  assert.deepEqual(c.t.map((x) => x[2]).sort((a, b) => a - b), [-45.9, -21.9, -21.9, 1500]);
  assert.match(c.t.find((x) => x[2] === -45.9)[3], /Padaria Pão Quente/);
});
t('CSV do cartão Nubank (compra vem positiva)', () => {
  const c = um('Nubank_2026-12-20.csv');
  assert.equal(c.tipo, 'cartao'); assert.equal(c.inst, 'Nubank');
  assert.equal(c.t.find((x) => /Ifood/.test(x[3]))[2], -62.4, 'compra vira saída');
  assert.equal(c.t.find((x) => /Pagamento/.test(x[3]))[2], 500, 'pagamento vira entrada no cartão');
});
t('CSV do Inter (cabeçalho no meio, saldo na coluna)', () => {
  const c = um('Extrato-Inter-conta.csv');
  assert.equal(c.inst, 'Inter'); assert.equal(c.t.length, 3);
  assert.equal(c.saldo, 980.1); assert.equal(c.saldoEm, '2026-12-20');
  assert.equal(c.t.find((x) => x[2] === 1030.1)[3], 'Pix recebido · Cliente Beta Ltda', 'milhar com ponto e duas colunas de descrição');
});
t('CSV do Banco do Brasil (linhas de saldo e tipo de lançamento)', () => {
  const c = um('bb.csv');
  assert.equal(c.t.length, 2, 'linhas de saldo não viram movimentação');
  assert.equal(c.t.find((x) => /Enviado/.test(x[3]))[2], -50, 'Saída fica negativa');
  assert.equal(c.t.find((x) => /Recebido/.test(x[3]))[2], 300);
  assert.equal(c.saldo, 350); assert.equal(c.saldoEm, '2026-12-03');
});
t('OFX de cartão', () => {
  const c = um('cartao.ofx');
  assert.equal(c.tipo, 'cartao'); assert.equal(c.final, '1234'); assert.equal(c.saldo, 812.3, 'fatura usada fica positiva');
  assert.equal(c.t.find((x) => /SPOTIFY/.test(x[3]))[2], -29.9);
});
t('CSV do Mercado Pago', () => {
  const c = um('account_statement.csv');
  assert.equal(c.inst, 'Mercado Pago'); assert.equal(c.t.length, 2); assert.equal(c.saldo, 87.53); assert.equal(c.saldoEm, '2026-12-02');
  assert.equal(c.t.find((x) => x[2] < 0)[3], 'Pagamento com QR Pix LOJA X');
});
t('Débito e crédito em colunas separadas', () => {
  const c = um('separado.csv');
  assert.deepEqual(c.t.map((x) => x[2]).sort((a, b) => a - b), [-14.9, 500]); assert.equal(c.saldo, 1485.1);
});
t('OFX em XML (versão 2)', () => {
  const c = um('xml.ofx');
  assert.equal(c.inst, 'Inter'); assert.equal(c.t[0][3], 'Uber & Cia'); assert.equal(c.saldo, 55);
});
t('PDF e lixo dão recado claro', () => {
  assert.throws(() => ler('extrato.pdf'), /PDF ainda não dá/);
  assert.throws(() => E.ler('oi, tudo bem?\nnada aqui', 'x.csv', HOJE), /colunas/);
  assert.throws(() => E.ler('', 'x.csv', HOJE), /vazio/);
  assert.throws(() => E.ler(new Uint8Array([0x50, 0x4b, 3, 4, 1, 2]), 'x.xlsx', HOJE), /Excel/);
});
t('Mandar o mesmo extrato de novo não repete nada', () => {
  const a = um('itau.ofx'), b = um('itau.ofx');
  const j = J(E.junta(a, { ...b, t: b.t.concat([['fnova', '2026-12-20', -5, 'CAFE']]), saldo: 1229.56, saldoEm: '2026-12-20' }, HOJE));
  assert.equal(j.t.length, 6); assert.equal(j.saldo, 1229.56); assert.equal(E.chave(a), E.chave(b));
  const c1 = um('NU_conta_2026-12.csv'), c2 = um('NU_conta_2026-12.csv');
  assert.equal(E.junta(c1, c2, HOJE).t.length, 4, 'CSV sem id também não repete');
});
t('Guarda os últimos 2 anos', () => {
  const linhas = ['Data;Descrição;Valor', '01/01/2024;VELHA;-1,00', '02/01/2025;DE DOIS ANOS;-3,00', '19/12/2026;NOVA;-2,00'];
  const c = J(E.ler(linhas.join('\n'), 'x.csv', HOJE)).contas[0];
  assert.deepEqual(c.t.map((x) => x[3]), ['NOVA', 'DE DOIS ANOS']);
});
t('Dois anos de extrato cheio cabem no documento', () => {
  const l = ['Data;Descrição;Valor']; for (let i = 0; i < 5200; i++) { const d = new Date(Date.UTC(2026, 11, 19 - (i % 700))); l.push([String(d.getUTCDate()).padStart(2, '0'), String(d.getUTCMonth() + 1).padStart(2, '0'), d.getUTCFullYear()].join('/') + `;COMPRA NO ESTABELECIMENTO DE NOME COMPRIDO ${i};-${(10 + i / 100).toFixed(2).replace('.', ',')}`); }
  const c = J(E.ler(l.join('\n'), 'x.csv', HOJE)).contas[0];
  assert.ok(c.t.length > 2000 && c.t.length <= 4000, 'guarda bastante: ' + c.t.length); assert.ok(JSON.stringify(c.t).length <= 330100, 'e cabe: ' + JSON.stringify(c.t).length);
  assert.ok(c.t[0][1] >= c.t[c.t.length - 1][1] && c.t[0][1] === '2026-12-19', 'quando não cabe, saem as mais velhas');
});
t('Vários arquivos da mesma conta viram uma só', () => {
  const p1 = E.ler('Data;Descrição;Valor\n10/02/2026;A;-1,00\n11/02/2026;B;-2,00', 'jan.csv', HOJE), p2 = E.ler('Data;Descrição;Valor\n11/02/2026;B;-2,00\n12/03/2026;C;-3,00', 'fev.csv', HOJE), ou = E.ler(new Uint8Array(fs.readFileSync(new URL('itau.ofx', dir))), 'itau.ofx', HOJE);
  const u = J(E.une([p1, p2, ou], HOJE));
  assert.equal(u.contas.length, 2, 'cada conta na sua'); assert.deepEqual(u.contas[0].t.map((x) => x[3]), ['C', 'B', 'A'], 'sem repetir o dia que aparece nos dois');
  assert.equal(u.contas[0].de, '2026-02-10'); assert.equal(u.contas[0].ate, '2026-03-12');
});
t('Só histórico é outro documento, pra não virar conta', () => {
  const c = um('itau.ofx'); assert.notEqual(E.chave(c), E.chave({ ...c, hist: true })); assert.equal(E.chave({ ...c, hist: false }), E.chave(c));
});
console.log(`\n${ok} testes do extrato passaram`);
