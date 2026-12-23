// Meu nome: faixas do score e o plano de uma proposta de acordo (as contas, sem tela).
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const ctx = { console }; ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(new URL('../web/nome_plano.js', import.meta.url), 'utf8'), ctx);
const N = ctx.NPLANO, HOJE = '2026-12-23';
const J = (x) => JSON.parse(JSON.stringify(x));
const plano = (x) => J(N.calc({ hoje: HOJE, ...x }));
let ok = 0; const t = (nome, fn) => { fn(); ok++; console.log('ok ·', nome); };

t('faixas do score', () => {
  assert.equal(N.faixa(0).nome, 'Baixo'); assert.equal(N.faixa(300).nome, 'Baixo');
  assert.equal(N.faixa(301).nome, 'Regular'); assert.equal(N.faixa(500).nome, 'Regular');
  assert.equal(N.faixa(501).nome, 'Bom'); assert.equal(N.faixa(700).nome, 'Bom');
  assert.equal(N.faixa(701).nome, 'Excelente'); assert.equal(N.faixa(1000).nome, 'Excelente');
  assert.deepEqual(J(N.proxima(548)), { nome: 'Excelente', de: 701, falta: 153 });
  assert.equal(N.proxima(820), null);
  assert.equal(N.PESOS.reduce((a, p) => a + p[2], 0), 100, 'os pesos somam 100');
});
t('datas', () => {
  assert.equal(N.dias('2026-12-23', '2027-01-02'), 10);
  assert.equal(N.soma('2026-12-23', 30), '2027-01-22');
  assert.equal(N.somaMes('2027-01-31', 1), '2027-02-28', 'fim de mês');
  assert.equal(N.somaMes('2026-12-10', 3), '2027-03-10');
});
t('tem dinheiro livre hoje: quita', () => {
  const p = plano({ devia: 5000, vista: 2500, agora: 3100, capMes: 400 });
  assert.equal(p.k, 'quitar'); assert.equal(p.sobra, 600); assert.equal(p.econV, 2500); assert.equal(Math.round(p.descV * 100), 50);
});
t('desconto pequeno e cartão caro: paga o cartão antes', () => {
  const p = plano({ devia: 1000, vista: 950, agora: 2000, capMes: 300, juros: 1, outras: [{ nome: 'Cartão', j: 15, rem: 3000 }] });
  assert.equal(p.k, 'outra'); assert.equal(p.cara.nome, 'Cartão');
});
t('desconto grande ganha mesmo com cartão caro', () => {
  const p = plano({ devia: 1000, vista: 400, agora: 2000, capMes: 300, outras: [{ nome: 'Cartão', j: 15, rem: 3000 }] });
  assert.equal(p.k, 'quitar');
});
t('sem dinheiro hoje, mas dá pra juntar até vencer', () => {
  const p = plano({ devia: 5000, vista: 1000, vale: '2027-01-20', agora: 200, capMes: 1000 });
  assert.equal(p.k, 'juntar'); assert.equal(p.ate, '2027-01-20'); assert.equal(p.falta, 800);
  assert.equal(p.semanas, 4); assert.equal(p.porSem, 200, '800 em 4 semanas');
});
t('sem prazo na proposta: mira em 30 dias', () => {
  const p = plano({ devia: 3000, vista: 900, agora: 0, capMes: 1000 });
  assert.equal(p.k, 'juntar'); assert.equal(p.ate, '2027-01-22');
});
t('parcelado cabe no mês', () => {
  const p = plano({ devia: 6000, vista: 3000, n: 10, parcela: 350, vale: '2026-12-30', agora: 100, capMes: 500 });
  assert.equal(p.k, 'parcelar'); assert.equal(p.totP, 3500); assert.equal(Math.round(p.descP * 100), 42);
});
t('nada cabe: contraproposta à vista do tamanho do bolso', () => {
  const p = plano({ devia: 8000, vista: 4000, vale: '2027-01-22', agora: 1500, capMes: 600 });
  assert.equal(p.k, 'contra'); assert.equal(p.tipo, 'vista');
  assert.equal(p.valor, 2090, '1.500 de hoje + o que sobra em 30 dias (uns 590), arredondado pra baixo');
});
t('nada cabe e não junta nem metade: contraproposta parcelada', () => {
  const p = plano({ devia: 20000, vista: 9000, n: 12, parcela: 900, agora: 0, capMes: 300 });
  assert.equal(p.k, 'contra'); assert.equal(p.tipo, 'parcelas'); assert.equal(p.parcela, 240); assert.equal(p.n, 38);
});
t('sem dinheiro e sem sobra no mês: deixa pra depois', () => {
  const p = plano({ devia: 3000, vista: 1500, agora: 0, capMes: 0 });
  assert.equal(p.k, 'depois');
});
t('proposta vencida', () => {
  assert.equal(plano({ devia: 3000, vista: 1500, vale: '2026-12-20', agora: 5000, capMes: 500 }).k, 'vencida');
});
t('sem valor da proposta', () => {
  assert.equal(plano({ devia: 3000, agora: 5000 }).k, 'faltadado');
  assert.equal(plano({ devia: 0, vista: 100 }).k, 'faltadado');
});
t('sem saldo no app: usa só a sobra do mês', () => {
  const p = plano({ devia: 4000, vista: 1200, agora: null, capMes: 1200, vale: '2027-01-23' });
  assert.equal(p.k, 'juntar'); assert.equal(p.agora, null); assert.equal(p.falta, 1200);
});
console.log(ok + ' testes do plano passaram');
