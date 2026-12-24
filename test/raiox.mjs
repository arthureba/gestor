// Raio-X: o estudo de cada pessoa (a conta, sem tela). Gente de bolsos bem diferentes cai em fases diferentes,
// a mesma situação em outra escala de renda dá a mesma leitura, e os textos saem inteiros. Não precisa do servidor.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { FASES } from '../saber/gera.mjs';

const ctx = { console }; ctx.window = ctx; vm.createContext(ctx);
for (const f of ['../web/saber.js', '../web/raiox.js']) vm.runInContext(fs.readFileSync(new URL(f, import.meta.url), 'utf8'), ctx);
const K = ctx.SABER, X = ctx.RAIOX, HOJE = '2026-12-24';
const J = (x) => JSON.parse(JSON.stringify(x));
const calc = (x) => X.calc({ hoje: HOJE, rendaSabida: true, ...x }, K);
let ok = 0; const t = (nome, fn) => { fn(); ok++; console.log('ok ·', nome); };
const D = (id, nome, fam, rem, o) => ({ id, nome, fam, rem, nivel: 3, forma: 'dito', ...o });

/* ---------- gente diferente, leitura diferente ---------- */
const P = {
  // um salário mínimo, nada sobrando, luz atrasada, cartão e carnê parados
  sufoco: { renda: 1621, sobra: 0, gastos: 1621, reserva: null, reservaAlvo: 4900, plano: { livre: null, temFila: true, paraFila: 0 },
    dividas: [D('luz', 'Conta de luz', 'contas', 380, { juros: 1, atrasada: true, ordem: 1 }), D('nu', 'Cartão Nubank', 'cartao', 2400, { juros: 15.19, ordem: 0 }), D('cb', 'Carnê Casas Bahia', 'carne', 900, { juros: 6.54, ordem: 2 })] },
  // sobra pouco e, no ritmo de hoje, as dívidas passam de cinco anos
  travado: { renda: 2800, sobra: 150, gastos: 2650, reserva: 0, reservaAlvo: 8000, banco: true, mesesMedidos: 2, plano: { livre: null, temFila: true, paraFila: 105 },
    dividas: [D('e1', 'Empréstimo Crefisa', 'pessoal', 14000, { juros: 6.54, ordem: 0 }), D('c1', 'Carnê', 'carne', 6000, { juros: 6.54, ordem: 1 })] },
  // classe média com a fatura no rotativo
  rotativo: { renda: 6000, sobra: 700, gastos: 5300, reserva: 800, reservaAlvo: 15900, sonho: true, banco: true, mesesMedidos: 3, adesao: { feitos: 3, perdidos: 1 }, plano: { livre: 12, temFila: true, paraFila: 0 },
    fatura: { aberta: 3200, vencida: true, parciais: ['2026-12-10'] }, dividas: [D('it', 'Empréstimo Itaú', 'pessoal', 5400, { escolhida: true, juros: 6.54, forma: 'parcelas', porMes: 450 })] },
  // organizou: acordos em dia e a fila andando
  atacando: { renda: 3200, sobra: 480, gastos: 2720, reserva: null, reservaAlvo: 8200, sonho: true, adesao: { feitos: 4, perdidos: 0 }, plano: { livre: 10, temFila: true, paraFila: 150 },
    dividas: [D('a', 'Carnê da loja', 'carne', 1800, { forma: 'acordo', porMes: 300 }), D('m', 'Mãe', 'pessoa', 1500, { juros: 0, ordem: 0 }), D('b', 'Farmácia', 'outra', 300, { juros: 0, nivelDado: true, ordem: 1 }), D('c', 'Cartão', 'cartao', 2500, { forma: 'acordo', porMes: 250 })] },
  // falta pouco
  reta: { renda: 4000, sobra: 900, gastos: 3100, reserva: 500, reservaAlvo: 9300, sonho: true, banco: true, mesesMedidos: 3, adesao: { feitos: 6, perdidos: 0 }, plano: { livre: 4, temFila: true, paraFila: 0 },
    dividas: [D('m', 'Moto', 'financiamento', 2400, { juros: 1.96, forma: 'parcelas', porMes: 600 })] },
  // sem dívida, juntando a reserva
  construindo: { renda: 5000, sobra: 800, gastos: 4200, reserva: 3000, reservaAlvo: 12600, sonho: true, banco: true, mesesMedidos: 3, plano: { livre: 0, temFila: false }, dividas: [] },
  // renda alta, sem dívida, reserva cheia
  folga: { renda: 30000, sobra: 9000, gastos: 21000, reserva: 120000, reservaAlvo: 63000, sonho: true, banco: true, mesesMedidos: 3, plano: { livre: 0, temFila: false }, dividas: [] },
  // renda alta e enrolada: mais da metade em parcela
  rico_enrolado: { renda: 25000, sobra: 500, gastos: 24500, reserva: 3000, reservaAlvo: 73500, banco: true, mesesMedidos: 3, plano: { livre: 48, temFila: true },
    dividas: [D('c', 'Financiamento do carro', 'financiamento', 150000, { juros: 1.96, forma: 'parcelas', porMes: 4200 }), D('p', 'Parcelas no cartão', 'cartao', 60000, { forma: 'parcelas', porMes: 6000, cartao: true }), D('e', 'Empréstimo', 'pessoal', 40000, { juros: 6.54, forma: 'parcelas', porMes: 3500 })] },
};
const R = Object.fromEntries(Object.entries(P).map(([k, x]) => [k, calc(x)]));

t('cada um na sua fase', () => {
  const fases = Object.fromEntries(Object.entries(R).map(([k, r]) => [k, r.fase.id]));
  assert.deepEqual(J(fases), { sufoco: 'socorro', travado: 'destravar', rotativo: 'estancar', atacando: 'atacar', reta: 'reta', construindo: 'construir', folga: 'crescer', rico_enrolado: 'atacar' });
  assert.deepEqual(new Set(Object.values(fases)), new Set(FASES), 'as sete fases aparecem nos exemplos');
});
t('a nota acompanha o aperto, do sufoco à folga', () => {
  const n = (k) => R[k].nota;
  assert.ok(n('sufoco') < n('travado') && n('travado') < n('rotativo') && n('rotativo') < n('atacando') && n('atacando') < n('folga'), JSON.stringify(Object.fromEntries(Object.keys(R).map((k) => [k, n(k)]))));
  assert.ok(n('sufoco') <= 44 && n('folga') >= 85 && n('rico_enrolado') < n('atacando'), 'renda alta não compra nota: ' + n('rico_enrolado'));
  for (const k of ['atacando', 'reta', 'construindo']) assert.ok(n(k) <= 84, k + ': a última faixa é só de quem não tem dívida pra atacar e já fechou a reserva');
  const carne = calc({ ...P.atacando, dividas: [...P.atacando.dividas, D('x', 'Carnê parado', 'carne', 900, { juros: 6.54, ordem: 5 })] }); assert.equal(carne.fase.id, 'estancar', 'dívida cara sem acordo: primeiro parar o juro');
  assert.equal(R.folga.faixa.i, K.nucleo.faixas.length - 1); assert.ok(R.sufoco.faixa.i <= 1);
  for (const r of Object.values(R)) { assert.ok(r.nota >= 0 && r.nota <= 100 && Number.isInteger(r.nota)); assert.equal(r.frentes.length, 4); for (const f of r.frentes) assert.ok(f.n >= 0 && f.n <= 100); }
});
t('a mesma vida em outra escala dá a mesma leitura', () => {
  const vezes = (x, k) => { const y = J(x); for (const c of ['renda', 'sobra', 'gastos', 'reserva', 'reservaAlvo', 'contaNegativa']) if (y[c] != null) y[c] *= k;
    for (const d of y.dividas || []) { d.rem *= k; if (d.porMes) d.porMes *= k; } if (y.plano && y.plano.paraFila) y.plano.paraFila *= k; if (y.fatura) y.fatura.aberta *= k; return y; };
  for (const [k, x] of Object.entries(P)) { if (k === 'rico_enrolado') continue; // esse esbarra no mínimo pra viver, que é em reais
    const a = R[k], b = calc(vezes(x, 12));
    assert.equal(b.nota, a.nota, k + ': nota'); assert.equal(b.fase.id, a.fase.id, k + ': fase'); assert.deepEqual(J(b.frentes.map((f) => f.n)), J(a.frentes.map((f) => f.n)), k + ': frentes'); }
});
t('os passos vêm da base, preenchidos e sem buraco', () => {
  for (const [k, r] of Object.entries(R)) { assert.ok(r.fase.passos.length >= 1 && r.fase.passos.length <= 3, k);
    for (const s of [...r.fase.passos, r.fase.porque, r.frase, ...r.alertas.map((a) => a.t + a.d), ...r.triagem.map((x) => x.t), ...r.dicas.map((d) => d.t), ...r.encaminhar.map((e) => e.rotulo + e.para)]) assert.ok(s && !/[{}]|undefined|NaN|null|\[object/.test(s), k + ': ' + s); }
  assert.ok(R.sufoco.fase.passos[1].includes('Conta de luz'), 'o passo cita a dívida grave');
  assert.ok(R.travado.fase.passos[0].includes('Empréstimo Crefisa'), 'renegociar a maior');
  assert.ok(R.rotativo.fase.passos[0].includes('rotativo')); assert.ok(R.construindo.fase.passos[0].includes('R$ 12.600'));
  assert.ok(R.atacando.fase.passos[2].includes('Farmácia') && R.atacando.vitoria.id === 'b' && R.atacando.vitoria.meses === 2, 'a vitória rápida entra no passo');
  assert.ok(R.folga.fase.passos.some((s) => s.includes('não indica investimento')));
});
t('triagem: a consequência manda, mas quem decide é a pessoa', () => {
  assert.equal(R.sufoco.triagem[0].id, 'luz'); assert.equal(R.sufoco.triagem[0].k, 'subir'); assert.ok(R.sufoco.triagem[0].t.includes('Não pode atrasar'));
  const jaSubiu = calc({ ...P.sufoco, dividas: P.sufoco.dividas.map((d) => (d.id === 'luz' ? { ...d, nivel: 1 } : d)) });
  assert.equal(jaSubiu.triagem.length, 0, 'luz já está como não pode atrasar: nada a sugerir');
  const desc = calc({ ...P.atacando, dividas: [D('z', 'Coisa esquisita', 'outra', 500, { ordem: 0 })] });
  assert.equal(desc.triagem[0].k, 'perguntar'); assert.equal(desc.dividas[0].desconhecida, true);
  const carro = calc({ ...P.reta, dividas: [D('m', 'Moto', 'financiamento', 2400, { forma: 'parcelas', porMes: 600, atrasada: true })] });
  assert.equal(carro.triagem[0].para, 2); assert.ok(carro.encaminhar.some((e) => e.id === 'justica'));
  assert.ok(!R.rico_enrolado.triagem.some((x) => x.id === 'p'), 'compra parcelada no cartão não entra na triagem');
});
t('atraso grave: se cabe no mês é alerta, se não cabe é a fase', () => {
  const base = { renda: 3200, sobra: 480, gastos: 2720, reserva: null, reservaAlvo: 8200, plano: { livre: 9, temFila: true, paraFila: 384 } };
  const cabe = calc({ ...base, dividas: [D('luz', 'Conta de luz', 'contas', 380, { atrasada: true, ordem: 0 })] });
  assert.equal(cabe.fase.id, 'atacar'); assert.equal(cabe.alertas[0].k, 'grave'); assert.ok(cabe.alertas[0].d.includes('Cabe no que sobra'));
  const naoCabe = calc({ ...base, dividas: [D('al', 'Aluguel', 'contas', 3600, { atrasada: true, nivel: 1, ordem: 0 })] });
  assert.equal(naoCabe.fase.id, 'socorro'); assert.equal(naoCabe.teto, 44); assert.ok(naoCabe.bruta > 44 && naoCabe.nota === 44, 'a fase segura a nota');
  assert.ok(naoCabe.encaminhar.some((e) => e.id === 'justica') && naoCabe.encaminhar.some((e) => e.id === 'cvv'));
  assert.ok(!cabe.encaminhar.some((e) => e.id === 'cvv'), 'o CVV só aparece na fase de aperto');
});
t('rotativo e cheque especial: o custo sai da taxa que está na base', () => {
  const a = R.rotativo.alertas.find((x) => x.k === 'rotativo'), j = K.num('juro_rotativo', 'mes', HOJE);
  assert.ok(a && a.n === 3 && a.d.includes('R$ 3.200') && a.d.includes('R$ ' + Math.round(3200 * j / 100)), a && a.d);
  assert.equal(Math.round(R.rotativo.ind.custoJuroMes), Math.round(3200 * j / 100));
  const neg = calc({ ...P.construindo, contaNegativa: 1000 });
  assert.equal(neg.fase.id, 'estancar'); assert.ok(neg.alertas[0].d.includes('R$ ' + Math.round(1000 * K.num('juro_cheque', 'mes', HOJE) / 100)));
  assert.ok(neg.nota <= 64, 'com juro alto correndo, a nota não passa de 64');
});
t('a regra nova do limite do cartão segue as datas da base', () => {
  const rg = K.regra('limite_rotativo'), com = (hoje, parciais, aberta) => X.calc({ ...P.construindo, hoje, rendaSabida: true, fatura: { aberta: aberta || 0, vencida: !!aberta, parciais } }, K).alertas.find((a) => a.k === 'limite');
  assert.equal(com(HOJE, [], 0), undefined, 'sem fatura parcial, sem aviso');
  assert.equal(com(HOJE, ['2026-11-10'], 0).n, 1); assert.ok(com(HOJE, ['2026-11-10'], 0).d.includes('1º de janeiro de 2027'));
  assert.equal(com('2027-03-20', ['2027-01-10'], 0), undefined, 'uma só ainda não avisa');
  const duas = com('2027-03-20', ['2027-01-10', '2027-03-10'], 0); assert.equal(duas.n, 2); assert.ok(duas.d.includes(String(rg.faturas)) && duas.d.includes('1º de julho de 2027'));
  const tres = com('2027-08-20', ['2027-03-10', '2027-06-10', '2027-08-10'], 0); assert.equal(tres.n, 3); assert.ok(tres.t.includes('Limite') && !tres.d.includes('A partir de'));
  assert.equal(com('2027-08-20', ['2026-12-10', '2027-01-10', '2027-08-10'], 0), undefined, 'fatura de antes de 2027 ou fora dos 6 meses não conta');
  assert.equal(com('2027-08-20', ['2027-07-05', '2027-07-20', '2027-08-10'], 0).n, 2, 'duas faturas no mesmo mês contam como um mês');
});
t('parcela demais e pouco pra viver', () => {
  const a = R.rico_enrolado.alertas.find((x) => x.k === 'parcelas'); assert.ok(a && a.n === 3 && a.d.includes('55%'));
  assert.ok(!R.rico_enrolado.encaminhar.some((e) => e.id === 'superendividamento'), 'com renda alta sobra mais que o mínimo pra viver');
  const min = K.num('minimo_existencial', 'valor', HOJE);
  const pouco = calc({ renda: 1621, sobra: 60, gastos: 1561, reserva: null, reservaAlvo: 4700, plano: { livre: 30, temFila: true }, dividas: [D('c', 'Consignado', 'consignado', 20000, { forma: 'parcelas', porMes: 1621 - min + 100 })] });
  assert.ok(pouco.alertas.some((x) => x.k === 'parcelas' && x.d.includes('pra viver'))); assert.ok(pouco.encaminhar.some((e) => e.id === 'superendividamento'));
  assert.ok(R.travado.encaminhar.some((e) => e.id === 'superendividamento') && R.sufoco.encaminhar.some((e) => e.id === 'superendividamento'));
  assert.ok(R.folga.encaminhar.some((e) => e.id === 'investir'));
});
t('o plano maior que o mês pede passo menor', () => {
  const r = calc({ ...P.atacando, adesao: { feitos: 1, perdidos: 3 } });
  assert.ok(r.adapta && r.adapta.k === 'passo_menor' && r.adapta.t.includes('esticar o prazo')); assert.ok(r.nota < R.atacando.nota);
  assert.equal(calc({ ...P.atacando, adesao: { feitos: 0, perdidos: 1 } }).adapta, null, 'um pagamento só não decide');
  assert.equal(R.atacando.adapta, null);
});
t('o que melhora de verdade sobe a nota', () => {
  const sem = calc({ ...P.rotativo, fatura: { aberta: 0, vencida: false, parciais: [] } }); assert.ok(sem.nota > R.rotativo.nota && sem.fase.id !== 'estancar');
  let ant = -1; for (const s of [0, 100, 300, 600, 1000, 1500]) { const r = calc({ ...P.construindo, sobra: s }); assert.ok(r.nota >= ant, 'mais sobra não baixa a nota'); ant = r.nota; }
  ant = -1; for (const v of [0, 1000, 4000, 9000, 12600, 20000]) { const r = calc({ ...P.construindo, reserva: v }); assert.ok(r.nota >= ant, 'mais reserva não baixa a nota'); ant = r.nota; }
  assert.equal(calc({ ...P.construindo, reserva: 12600 }).fase.id, 'crescer');
  const semSaber = calc({ ...P.construindo, reserva: null }); assert.equal(semSaber.incerto, true); assert.equal(semSaber.fase.id, 'construir');
  assert.equal(calc({ ...P.construindo, reserva: null, reservaDita: true }).fase.id, 'crescer');
});
t('orientação pelo jeito da renda', () => {
  const r = calc({ ...P.construindo, varia: true, negocio: true, reserva: 100 });
  assert.deepEqual(J(r.dicas.map((d) => d.k)), ['renda_varia', 'negocio']); assert.ok(r.alertas.some((a) => a.k === 'varia'));
  assert.ok(R.reta.dicas.some((d) => d.k === 'depois'));
  const mei = calc({ ...P.atacando, negocio: true, dividas: [...P.atacando.dividas, D('das', 'MEI atrasado', 'impostos', 700, { ordem: 3 })] }); assert.ok(mei.encaminhar.some((e) => e.id === 'contador'));
});
t('a foto do mês e o que mudou', () => {
  const f = R.atacando.foto; assert.deepEqual(Object.keys(f).sort(), ['ad', 'f', 'fa', 'm', 'n'], 'a foto não guarda valor em reais');
  assert.equal(f.m, '2026-12'); assert.equal(f.n, R.atacando.nota); assert.equal(f.fa, 'atacar');
  let h = X.guardaFoto([], { ...f, m: '2026-11', n: 60, fa: 'estancar' }); h = X.guardaFoto(h, f); h = X.guardaFoto(h, { ...f, n: f.n + 1 });
  assert.equal(h.length, 2); assert.equal(h[1].n, f.n + 1, 'a do mês corrente é trocada');
  const r = calc({ ...P.atacando, hist: h }); assert.equal(r.mudou.desde, '2026-11'); assert.equal(r.mudou.nota, r.nota - 60); assert.equal(r.mudou.fase, 'Estancar o juro'); assert.ok(r.frase.startsWith('Subiu ' + (r.nota - 60) + ' pontos desde novembro.'));
  assert.equal(R.atacando.mudou, null);
  let muitos = []; for (let i = 0; i < 40; i++) muitos = X.guardaFoto(muitos, { ...f, m: (2020 + Math.floor(i / 12)) + '-' + String((i % 12) + 1).padStart(2, '0') }); assert.equal(muitos.length, 24);
  assert.equal(X.fotoMudou(f, { ...f }), false); assert.equal(X.fotoMudou(f, { ...f, n: f.n + 1 }), true); assert.equal(X.fotoMudou(null, f), true);
});
t('o resumo pra conversa', () => {
  const c = J(X.paraChat(R.rotativo));
  for (const k of ['nota', 'faixa', 'confianca', 'frentes', 'fase', 'por_que_essa_fase', 'passos', 'triagem', 'alertas', 'encaminhar', 'indicadores', 'dividas_por_tipo']) assert.ok(k in c, k);
  assert.equal(c.fase, 'Estancar o juro'); assert.equal(c.confianca, 'alta'); assert.equal(c.indicadores.juro_estimado_por_mes, Math.round(R.rotativo.ind.custoJuroMes));
  assert.equal(c.dividas_por_tipo[0].tipo, 'Empréstimo pessoal'); assert.ok(c.dividas_por_tipo[0].saidas.length >= 1);
  const s = JSON.stringify(X.paraChat(R.rico_enrolado)); assert.ok(!s.includes('Parcelas no cartão'), 'as compras parceladas não viram dívida na conversa'); assert.ok(JSON.stringify(c).length < 4500, 'cabe na conversa');
  assert.equal(J(X.paraChat(calc({ ...P.sufoco, sobra: 400, plano: { livre: 9, temFila: true, paraFila: 300 }, dividas: [D('al', 'Aluguel', 'contas', 3600, { atrasada: true, nivel: 1 })] }))).nota_segurada_pela_fase, true);
});
t('qualquer entrada: não quebra, não passa de 0 a 100 e não deixa buraco no texto', () => {
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, pick = (a) => a[Math.floor(rnd() * a.length)];
  const nomes = ['Cartão', 'Luz', 'Aluguel', 'Mãe', 'Empréstimo', 'Carro', 'Pensão', 'IPTU', 'Xpto', '', 'Consignado', '<b>oi</b>', 'Conta {graves}'], fams = ['cartao', 'contas', 'pessoa', 'pessoal', 'financiamento', 'outra', 'impostos', 'consignado', undefined];
  for (let i = 0; i < 1500; i++) {
    const renda = pick([0, 800, 1621, 3000, 8000, 40000]), nd = Math.floor(rnd() * 6), dividas = [];
    for (let j = 0; j < nd; j++) dividas.push({ id: 'd' + j, nome: pick(nomes), fam: pick(fams), escolhida: rnd() < 0.5, rem: pick([0, 50, 900, 7000, 90000]), juros: pick([0, 1, 6.54, 15.19, undefined]), atrasada: rnd() < 0.3, nivel: pick([1, 2, 3, 4, undefined]), nivelDado: rnd() < 0.5,
      forma: pick(['dito', 'parcelas', 'mensal', 'acordo', 'barata']), porMes: pick([0, 120, 900]), ordem: j, cartao: rnd() < 0.1 });
    const x = { hoje: pick([HOJE, '2027-02-10', '2027-09-01']), renda, rendaSabida: rnd() < 0.8, sobra: pick([0, 10, 200, 2500, -50]), gastos: pick([0, 1500, 9000]), varia: rnd() < 0.3, negocio: rnd() < 0.3, reserva: pick([null, 0, 400, 30000]), reservaDita: rnd() < 0.2,
      reservaAlvo: pick([0, 4000, 30000]), dividas, plano: pick([{}, { livre: null, temFila: true, paraFila: 100 }, { livre: 3, temFila: true, paraFila: 400 }, { livre: 30, temFila: true }, { livre: 0, temFila: false }]),
      fatura: pick([null, { aberta: 0, vencida: false, parciais: [] }, { aberta: 900, vencida: true, parciais: ['2027-01-10', '2027-02-05'] }]), contaNegativa: pick([0, 0, 300]), atrasos: pick([0, 0, 1, 4]),
      adesao: pick([undefined, { feitos: 0, perdidos: 0 }, { feitos: 1, perdidos: 4 }, { feitos: 5, perdidos: 0 }]), sonho: rnd() < 0.5, banco: rnd() < 0.5, mesesMedidos: pick([0, 1, 3]), hist: pick([[], [{ m: '2026-10', n: 40, fa: 'socorro' }], [{ m: 'x' }, null]]) };
    const r = X.calc(x, K); assert.ok(Number.isInteger(r.nota) && r.nota >= 0 && r.nota <= 100, 'nota ' + r.nota); assert.ok(FASES.includes(r.fase.id)); assert.ok(r.fase.passos.length >= 1 && r.fase.passos.length <= 3);
    assert.ok(r.alertas.length <= 3 && r.triagem.length <= 3 && r.dicas.length <= 2);
    const textos = [r.frase, r.fase.porque, ...r.fase.passos, ...r.alertas.map((a) => a.t + ' ' + a.d), ...r.dicas.map((d) => d.t), ...r.encaminhar.map((e) => e.rotulo + ' ' + e.para), JSON.stringify(X.paraChat(r))];
    for (const z of textos) assert.ok(typeof z === 'string' && z.length > 0 && !/undefined|NaN|\[object|Infinity/.test(z), 'texto com buraco: ' + z);
    for (const z of [r.frase, r.fase.porque, ...r.alertas.map((a) => a.d)]) assert.ok(!/\{\w+\}/.test(z.replace('{graves}', '')), 'campo sem preencher: ' + z);
    if (r.fase.teto != null) assert.ok(r.nota <= r.fase.teto);
  }
});
console.log(ok + ' testes do raio-x passaram');
