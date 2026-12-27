/* ================= DESATOU · Raio-X: o estudo de cada pessoa (a conta, sem tela) =================
   Recebe o retrato da pessoa (renda, sobra, dívidas, fatura, reserva, o que o roteiro já calculou) e devolve
   os indicadores, as quatro frentes, a nota, a fase com os passos, a triagem pela consequência, a vitória
   rápida, os alertas e pra onde encaminhar. Tudo em proporção da renda de cada um: a mesma conta serve pra
   quem ganha um salário mínimo e pra quem ganha trinta.
   Roda no aparelho, com os dados da própria pessoa. Não busca nem manda nada.
   Os textos do método (fases, passos, saídas) e os números com data vêm da base: window.SABER (saber/).
   A tela e a cola com o app ficam em web/raiox_tela.js. Testes: node test/raiox.mjs. */
(function (G) {
'use strict';
const CARO = 6;            // % ao mês: daqui pra cima é juro alto (o mesmo corte do roteiro). Cartão, cheque especial, empréstimo pessoal e carnê sem acordo
const FOLGA = 0.01;        // sobra até 1% da renda (ou R$ 20) conta como "não sobra nada"
const FR = ['gastar', 'guardar', 'dever', 'planejar'];
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const cl = (v, a, b) => Math.max(a, Math.min(b, v));
const lin = (v, x0, y0, x1, y1) => (v <= x0 ? y0 : v >= x1 ? y1 : y0 + ((y1 - y0) * (v - x0)) / (x1 - x0));
const soma = (a, f) => a.reduce((s, x) => s + (+f(x) || 0), 0);
const lista = (a) => (a.length < 2 ? a[0] || '' : a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1]);
const brl = (n) => 'R$ ' + Math.round(+n || 0).toLocaleString('pt-BR');
const pct = (n) => (Math.round((+n || 0) * 10) / 10).toLocaleString('pt-BR') + '%';
const pct0 = (n) => Math.round(+n || 0) + '%';
const prazo = (m) => { const a = Math.floor(m / 12), r = m % 12; return (a ? a + (a > 1 ? ' anos' : ' ano') : '') + (a && r ? ' e ' : '') + (r || !a ? r + (r === 1 ? ' mês' : ' meses') : ''); };
const mesNome = (ym) => MESES[+String(ym).slice(5, 7) - 1] || '';
const diaLongo = (iso) => (+iso.slice(8, 10) === 1 ? '1º' : String(+iso.slice(8, 10))) + ' de ' + mesNome(iso) + ' de ' + iso.slice(0, 4);
const mesesAntes = (iso, k) => { const d = new Date(+iso.slice(0, 4), +iso.slice(5, 7) - 1 - k, 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + iso.slice(7); };
const minus = (s) => String(s || '');

/* ---------- a conta ----------
   x: { hoje, renda, rendaSabida, sobra, gastos, varia, negocio, reserva (null = não sei), reservaDita, reservaAlvo,
        dividas: [{ id, nome, fam, escolhida, rem, juros, atrasada, nivel, nivelDado, forma, porMes, ordem, cartao }],
        plano: { livre, temFila, paraFila }, fatura: { aberta, vencida, parciais: [datas] }, contaNegativa,
        atrasos, adesao: { feitos, perdidos }, sonho, banco, mesesMedidos, hist: [fotos dos meses] }
   K: a base (SABER). fmt: como escrever dinheiro (a tela passa o dela, que respeita o olhinho). */
function calc(x, K, fmt) {
  fmt = fmt || brl; x = x || {};
  const hoje = String(x.hoje || ''), R = Math.max(1, +x.renda || 0), sobra = Math.max(0, +x.sobra || 0), gastos = Math.max(1, +x.gastos || R * 0.8);
  const ds = (x.dividas || []).filter((d) => d && +d.rem > 0.005).map((d) => {
    const t = K.classifica(d.nome, d.fam, !!d.escolhida);
    return { id: d.id, nome: String(d.nome || 'Dívida'), rem: +d.rem, juros: +d.juros || 0, porMes: +d.porMes || 0, nivel: +d.nivel || 3, nivelDado: !!d.nivelDado, forma: d.forma || 'dito',
      atrasada: !!d.atrasada, ordem: d.ordem == null ? 99 : +d.ordem, cartao: !!d.cartao, tipo: t.id, tipoNome: t.nome, cons: d.cartao ? 3 : t.cons, atraso: t.atraso, saidas: t.saidas, desconhecida: !d.cartao && t.desconhecida };
  });
  const tot = soma(ds, (d) => d.rem), parc = soma(ds, (d) => d.porMes), fila = ds.filter((d) => d.forma === 'dito').sort((a, b) => a.ordem - b.ordem);
  const jRot = K.num('juro_rotativo', 'mes', hoje, 15), jChq = K.num('juro_cheque', 'mes', hoje, 7.5), jParc = K.num('juro_parcelado_fatura', 'mes', hoje, null);
  const fat = x.fatura || null, rot = fat && fat.vencida && +fat.aberta > 1 ? +fat.aberta : 0, neg = Math.max(0, +x.contaNegativa || 0);
  const caras = fila.filter((d) => d.juros >= CARO), caro = soma(caras, (d) => d.rem);
  const atrasadas = ds.filter((d) => d.atrasada), graves = ds.filter((d) => d.cons === 1), gravesAtr = graves.filter((d) => d.atrasada);
  const pl = x.plano || {}, temFila = !!pl.temFila, livre = pl.livre == null ? null : +pl.livre;
  const semFolga = sobra <= Math.max(20, R * FOLGA);
  const reserva = x.reserva == null ? null : Math.max(0, +x.reserva), alvo = Math.max(1, +x.reservaAlvo || gastos * 3);
  const ad = x.adesao || {}, feitos = +ad.feitos || 0, perdidos = +ad.perdidos || 0, adN = feitos + perdidos, adP = adN ? feitos / adN : null;
  const contas = Math.max(0, +x.atrasos || 0);
  const deve = tot + rot + neg;
  const ind = { sobraPct: sobra / R, parcelasPct: parc / R, dividaMeses: deve / R, reservaMeses: reserva == null ? null : reserva / gastos, livre,
    deve, juroCaro: caro + rot + neg, custoJuroMes: (rot * jRot + neg * jChq) / 100, atrasadas: atrasadas.length + contas, adesao: adP };

  /* as quatro frentes, de 0 a 100, cada uma com o que puxa pra baixo (pontos perdidos, motivo) */
  const mot = { gastar: [], guardar: [], dever: [], planejar: [] }, fr = {};
  { // gastar: gastar menos do que entra e pagar as contas em dia
    const a = semFolga ? Math.min(5, lin(ind.sobraPct, 0, 0, 0.2, 70)) : lin(ind.sobraPct, 0, 15, 0.2, 70);
    if (semFolga) mot.gastar.push([70, 'não sobra nada depois das contas']);
    else if (ind.sobraPct < 0.1) mot.gastar.push([70 - a, 'sobra ' + pct0(ind.sobraPct * 100) + ' do que entra']);
    const b = Math.max(0, 30 - 10 * contas); if (contas) mot.gastar.push([30 - b, contas > 1 ? contas + ' contas atrasadas' : '1 conta atrasada']);
    fr.gastar = cl(a + b, 0, 100);
  }
  let incerto = false;
  { // guardar: a reserva contra a meta (3 meses de gastos; 6, se a renda varia). O primeiro pedaço vale mais.
    if (reserva != null) { const f = cl(reserva / alvo, 0, 1); fr.guardar = 100 * Math.sqrt(f);
      if (f < 0.03) mot.guardar.push([100, 'nenhuma reserva ainda']);
      else if (f < 0.995) { const m = reserva / gastos; mot.guardar.push([100 - fr.guardar, 'a reserva cobre ' + (m < 1 ? 'menos de 1 mês' : Math.floor(m) + (Math.floor(m) > 1 ? ' meses' : ' mês')) + ' de gastos']); } }
    else if (x.reservaDita) { fr.guardar = 70; incerto = true; }
    else { fr.guardar = semFolga ? 5 : 15; incerto = true; mot.guardar.push([85, 'ainda não sei de nenhuma reserva']); }
  }
  { // dever: o tamanho das dívidas na renda, o peso das parcelas, atraso e juro alto
    if (!ds.length && !rot && !neg) fr.dever = 100;
    else { const peso = lin(ind.dividaMeses, 0.5, 20, 12, 0), comp = parc > 0 ? lin(ind.parcelasPct, 0.15, 25, 0.5, 0) : lin(ind.dividaMeses, 1, 22, 12, 5);
      const nAtr = atrasadas.length + (rot > 0 ? 1 : 0), atr = gravesAtr.length ? 0 : Math.max(0, 25 - 10 * nAtr), jr = rot > 0 || neg > 0 ? 0 : caro > 0 ? 15 * (1 - caro / tot) : 30; // qualquer dívida em juro alto já leva metade desses pontos
      fr.dever = cl(peso + comp + atr + jr, 0, 100);
      if (rot > 0) mot.dever.push([40, 'a fatura no rotativo']); else if (neg > 0) mot.dever.push([30, 'a conta no cheque especial']); else if (caro > 0) mot.dever.push([30 - jr, caras.length > 1 ? 'dívidas em juro alto' : caras[0].nome + ' em juro alto']);
      if (gravesAtr.length) mot.dever.push([45, lista(gravesAtr.slice(0, 2).map((d) => d.nome)) + ' em atraso']);
      else if (atrasadas.length) mot.dever.push([25 - atr, atrasadas.length > 1 ? atrasadas.length + ' dívidas atrasadas' : atrasadas[0].nome + ' em atraso']);
      if (parc > 0 && ind.parcelasPct > 0.3) mot.dever.push([25 - comp, 'as parcelas levando ' + pct0(ind.parcelasPct * 100) + ' da renda']);
      if (ind.dividaMeses > 3) mot.dever.push([20 - peso, 'as dívidas somando ' + Math.round(ind.dividaMeses) + ' meses de renda']); }
  }
  { // planejar: um plano que fecha, sonho com meta, o combinado saindo e o app sabendo quanto entra
    const a = !temFila ? 40 : livre == null ? 0 : livre <= 24 ? 40 : lin(livre, 24, 40, 60, 20);
    if (temFila && livre == null) mot.planejar.push([40, 'no ritmo de hoje as dívidas passam de cinco anos']);
    const b = x.sonho ? 15 : 0; if (!x.sonho) mot.planejar.push([15, 'nenhum sonho com meta ainda']);
    const c = adP == null ? 15 : 30 * adP; if (adP != null && adN >= 2 && adP < 0.5) mot.planejar.push([30 - c, 'menos da metade dos pagamentos combinados saiu']);
    const d = x.banco && (+x.mesesMedidos || 0) >= 1 ? 15 : x.rendaSabida ? 10 : 0; if (!d) mot.planejar.push([15, 'ainda não sei quanto entra por mês']);
    fr.planejar = cl(a + b + c + d, 0, 100);
  }
  const W = {}; for (const f of K.nucleo.frentes) W[f.id] = (+f.peso || 0) / 100;
  const bruta = Math.round(soma(FR, (k) => fr[k] * W[k]));
  for (const k of FR) mot[k].sort((a, b) => b[0] - a[0]);
  const frentes = K.nucleo.frentes.map((f) => ({ id: f.id, nome: f.nome, n: Math.round(fr[f.id]), motivos: mot[f.id].filter((m) => m[0] > 0.5).map((m) => m[1]) }));
  /* a fase */
  let fid;
  const graveNaoCabe = gravesAtr.length > 0 && soma(gravesAtr, (d) => d.rem) > sobra; // o atraso grave que a sobra de um mês não cobre
  if (graveNaoCabe || (semFolga && (atrasadas.length > 0 || contas > 0 || fila.length > 0))) fid = 'socorro';
  else if (temFila && livre == null) fid = 'destravar';
  else if (rot > 0 || neg > 0 || caro > 0) fid = 'estancar';
  else if (temFila && livre > 6) fid = 'atacar';
  else if (temFila) fid = 'reta';
  else if (reserva != null ? reserva < alvo - 0.5 : !x.reservaDita) fid = 'construir';
  else fid = 'crescer';
  const F = K.fase(fid), teto = F.teto != null && bruta > F.teto ? F.teto : null, nota = teto != null ? teto : bruta, faixa = K.faixa(nota);
  // o que mais pesa: a frente que mais tira ponto da nota. Com dívida na frente, a reserva não entra nessa conta (ela vem depois).
  const comDivida = ['socorro', 'destravar', 'estancar', 'atacar', 'reta'].includes(fid);
  const pior = FR.filter((k) => !(comDivida && k === 'guardar')).map((k) => ({ k, perde: (100 - fr[k]) * W[k], f: frentes.find((f) => f.id === k) })).filter((z) => z.perde >= 3 && z.f.motivos.length).sort((a, b) => b.perde - a.perde)[0];
  const pesa = pior ? { frente: pior.k, nome: pior.f.nome, motivo: pior.f.motivos[0] } : null;

  /* vitória rápida: dívida pequena da fila que acaba em até três meses e não passa na frente do que é grave */
  let vit = null;
  { const pf = +pl.paraFila || 0, prim = fila[0];
    if (fid === 'atacar' && pf >= 1 && fila.length > 1 && prim.cons > 2 && prim.nivel !== 1) {
      const c = fila.slice(1).filter((d) => d.cons >= 3 && d.nivel < 4 && d.rem <= pf * 3 && d.rem < prim.rem).sort((a, b) => a.rem - b.rem)[0];
      if (c) vit = { id: c.id, nome: c.nome, meses: Math.max(1, Math.ceil(c.rem / pf)) }; } }

  const naofecha = (temFila && livre == null) || (semFolga && tot > 0);
  const cond = { graves: graves.length > 0, naofecha, rotativo: rot > 0, vitoria: !!vit, semfolga: semFolga };
  const maior = ds.slice().sort((a, b) => b.rem - a.rem)[0], cara = caras.slice().sort((a, b) => b.juros - a.juros || b.rem - a.rem)[0] || (neg > 0 ? { nome: 'o cheque especial' } : null);
  const vals = { graves: lista((gravesAtr.length ? gravesAtr : graves).slice(0, 3).map((d) => d.nome)), maior: maior ? maior.nome : 'a maior dívida', cara: cara ? cara.nome : 'a dívida mais cara',
    vitoria: vit ? vit.nome : '', vitoriaMeses: vit ? prazo(vit.meses) : '', reservaAlvo: fmt(alvo) };
  const passos = F.passos.map((p) => (typeof p === 'string' ? p : cond[p.se] ? p.t : p.senao || null)).filter(Boolean).map((t) => t.replace(/\{(\w+)\}/g, (m, k) => (k in vals ? vals[k] : m))).slice(0, 3);
  let porque;
  if (fid === 'socorro') porque = graveNaoCabe ? lista(gravesAtr.slice(0, 3).map((d) => d.nome)) + (gravesAtr.length > 1 ? ' estão em atraso' : ' está em atraso') + ', e isso vem antes de tudo.' : 'Não está sobrando nada depois das contas, e tem dívida esperando.';
  else if (fid === 'destravar') porque = 'Com ' + fmt(sobra) + ' por mês pro plano, as dívidas passam de cinco anos.';
  else if (fid === 'estancar') porque = rot > 0 ? 'Tem fatura no rotativo, o juro mais caro que existe.' : neg > 0 && !caras.length ? 'A conta está no cheque especial.' : (cara ? cara.nome : 'Uma dívida') + (caras.length > 1 ? ' e mais ' + (caras.length - 1) + ' estão' : ' está') + ' em juro alto.';
  else if (fid === 'atacar') porque = 'O plano fecha: no ritmo de hoje, a última dívida acaba em ' + prazo(livre) + '.';
  else if (fid === 'reta') porque = livre > 0 ? 'Falta pouco: ' + prazo(livre) + ' pra última dívida.' : 'Falta pouco pra última dívida.';
  else if (fid === 'construir') porque = reserva != null ? 'Sem dívida pra atacar. A reserva está em ' + fmt(reserva) + ' de ' + fmt(alvo) + '.' : 'Sem dívida pra atacar. Agora é a vez da reserva.';
  else porque = 'Sem dívida pra atacar e com a reserva completa.';

  /* triagem: onde a prioridade que a pessoa escolheu não bate com a consequência */
  const tri = [], poe = (d, k, o, para, det) => tri.push({ id: d.id, nome: d.nome, k, para, o, d: det, t: d.nome + ': ' + det });
  for (const d of ds) { if (d.cartao) continue;
    if (d.cons === 1 && d.nivel > 1) poe(d, 'subir', 0, 1, minus(d.atraso) + ' Eu deixaria como “Não pode atrasar”.');
    else if (d.cons === 2 && d.atrasada && d.nivel > 2) poe(d, 'subir', 1, 2, 'Está em atraso. ' + minus(d.atraso) + ' Eu subiria a prioridade.');
    else if (d.desconhecida && !d.nivelDado) poe(d, 'perguntar', 2, null, 'Ainda não sei o que acontece se essa atrasar. Me conta quem cobra, que eu ponho no lugar certo da fila.'); }
  tri.sort((a, b) => a.o - b.o); tri.splice(3); for (const t of tri) delete t.o;

  /* alertas, do mais sério pro mais leve */
  const al = [], minEx = K.num('minimo_existencial', 'valor', hoje, null), tetoRot = K.regra('teto_rotativo');
  if (gravesAtr.length && !graveNaoCabe) al.push({ k: 'grave', n: 3, t: lista(gravesAtr.slice(0, 2).map((d) => d.nome)) + ' em atraso', id: gravesAtr[0].id, d: minus(gravesAtr[0].atraso) + ' Cabe no que sobra neste mês: vale pagar antes de qualquer outra.' });
  if (rot > 0) al.push({ k: 'rotativo', n: 3, t: 'Fatura no rotativo', d: 'Faltam ' + fmt(rot) + ' da fatura. Pela média do mercado (' + pct(jRot) + ' ao mês), isso custa perto de ' + fmt((rot * jRot) / 100) + ' por mês de juro.' + (jParc ? ' Parcelar a fatura custa menos: ' + pct(jParc) + ' ao mês, em média.' : '') + (tetoRot ? ' E o juro do rotativo não pode passar de ' + tetoRot.teto_pct + '% do valor original.' : '') });
  if (neg > 0) al.push({ k: 'cheque', n: 3, t: 'Conta no negativo', d: fmt(neg) + ' no cheque especial. Pela média do mercado (' + pct(jChq) + ' ao mês), isso custa perto de ' + fmt((neg * jChq) / 100) + ' por mês de juro.' });
  { const rg = K.regra('limite_rotativo'), ps = (fat && fat.parciais) || [];
    if (rg && fat) { const de = mesesAntes(hoje, rg.janela_meses), n = new Set(ps.filter((d) => d >= de && d >= rg.conta_de && d <= hoje).map((d) => d.slice(0, 7))).size, antes = hoje < rg.vale_de, q = antes ? 'A partir de ' + diaLongo(rg.vale_de) + ', o' : 'O';
      if (n >= rg.faturas) al.push({ k: 'limite', n: 3, t: 'Limite do cartão em risco', d: 'Fatura paga só em parte em ' + n + ' meses dos últimos ' + rg.janela_meses + '. ' + q + ' banco passa a reduzir o seu limite aos poucos. Volta ao normal com ' + rg.volta_faturas + ' faturas seguidas pagas inteiras.' });
      else if (n === rg.faturas - 1) al.push({ k: 'limite', n: 2, t: 'Mais uma fatura e o limite pode cair', d: 'Fatura paga só em parte em ' + n + ' meses dos últimos ' + rg.janela_meses + '. Com ' + rg.faturas + ', ' + (antes ? 'a partir de ' + diaLongo(rg.vale_de) + ', ' : '') + 'o banco passa a reduzir o seu limite aos poucos.' });
      else if (hoje < rg.conta_de && (rot > 0 || ps.some((d) => d >= de))) al.push({ k: 'limite', n: 1, t: 'Regra nova do cartão', d: 'A partir de ' + diaLongo(rg.conta_de) + ', fatura paga só em parte passa a contar: com ' + rg.faturas + ' meses assim em ' + rg.janela_meses + ', o banco reduz o limite aos poucos (o corte vale a partir de ' + diaLongo(rg.vale_de) + ').' }); } }
  // o que vem antes de tudo: a conta grave em atraso. A tela põe como primeiro pagamento do mês, com o motivo
  const antes = gravesAtr.length ? { id: gravesAtr[0].id, nome: gravesAtr[0].nome, d: minus(gravesAtr[0].atraso) + (graveNaoCabe ? ' Isso vem antes de tudo.' : ' Cabe no que sobra neste mês: vale pagar antes de qualquer outra.') } : null;
  const poucoPraViver = parc > 0 && minEx != null && R - parc < minEx;
  if (parc > 0 && ind.parcelasPct > 0.5) al.push({ k: 'parcelas', n: 3, t: 'Mais da metade da renda em parcela', d: pct0(ind.parcelasPct * 100) + ' do que entra já sai em parcela.' + (poucoPraViver ? ' Sobram menos de ' + fmt(minEx) + ' por mês pra viver.' : '') + ' Vale renegociar pra baixar o valor do mês.' });
  else if (parc > 0 && ind.parcelasPct > 0.3) al.push({ k: 'parcelas', n: 2, t: 'Parcelas pesando', d: pct0(ind.parcelasPct * 100) + ' do que entra já sai em parcela. Antes de assumir parcela nova, vale esperar uma acabar.' });
  if (semFolga && fid !== 'socorro' && fid !== 'construir') al.push({ k: 'semfolga', n: 2, t: 'Mês sem folga', d: 'Não está sobrando nada depois das contas: qualquer imprevisto vira dívida nova. O primeiro passo é abrir espaço no mês.' });
  if (x.varia && reserva != null && reserva < gastos) al.push({ k: 'varia', n: 1, t: 'Renda que varia sem colchão', d: 'Num mês fraco, as contas fixas viram dívida. Um mês de gastos guardado é o primeiro alvo.' });
  al.sort((a, b) => b.n - a.n); al.splice(3);

  /* pra onde mandar */
  const enc = [], manda = (id) => { const e = K.nucleo.encaminhar.find((z) => z.id === id); if (e && !enc.some((z) => z.id === id)) enc.push({ id, rotulo: e.rotulo, para: e.para }); };
  if (fid === 'destravar' || (fid === 'socorro' && naofecha) || poucoPraViver) manda('superendividamento');
  if (ds.some((d) => d.atrasada && ['aluguel', 'casa', 'veiculo', 'financiamento', 'pensao'].includes(d.tipo))) manda('justica');
  if (x.negocio && ds.some((d) => d.tipo === 'impostos')) manda('contador');
  if (fid === 'crescer') manda('investir');
  if (fid === 'socorro') manda('cvv');

  /* o plano maior que o mês, e as orientações do perfil */
  const ori = (id) => { const o = K.nucleo.orientacoes.find((z) => z.id === id); return o ? o.voce || o.t : ''; };
  const adapta = adP != null && adN >= 2 && adP < 0.5 ? { k: 'passo_menor', t: ori('passo_menor') } : null;
  const dicas = []; if (x.varia) dicas.push({ k: 'renda_varia', t: ori('renda_varia') }); if (x.negocio) dicas.push({ k: 'negocio', t: ori('negocio') }); if (fid === 'reta') dicas.push({ k: 'depois', t: ori('depois') }); dicas.splice(2);

  /* contra o mês passado */
  const ym = hoje.slice(0, 7), ant = (x.hist || []).filter((h) => h && /^\d{4}-\d{2}$/.test(h.m || '') && h.m < ym).sort((a, b) => a.m.localeCompare(b.m)).pop() || null;
  const mudou = ant ? { desde: ant.m, nota: nota - (+ant.n || 0), fase: ant.fa && ant.fa !== fid && K.fase(ant.fa) ? K.fase(ant.fa).nome : null } : null;
  const confianca = x.banco && (+x.mesesMedidos || 0) >= 2 ? 'alta' : (x.banco && (+x.mesesMedidos || 0) >= 1) || x.rendaSabida ? 'media' : 'baixa';
  let frase = mudou && mudou.nota ? (mudou.nota > 0 ? 'Subiu ' : 'Caiu ') + Math.abs(mudou.nota) + (Math.abs(mudou.nota) === 1 ? ' ponto' : ' pontos') + ' desde ' + mesNome(mudou.desde) + '. ' : '';
  frase += pesa ? 'O que mais pesa hoje: ' + pesa.motivo + '.' : comDivida ? 'No rumo: agora é seguir o plano.' : 'Tudo no lugar: o trabalho agora é manter.';

  return { v: 1, em: hoje, nota, bruta, teto, faixa, frase, frentes, pesa, fase: { id: fid, nome: F.nome, quando: F.quando, porque, passos }, triagem: tri, vitoria: vit, alertas: al, antes, encaminhar: enc, adapta, dicas, mudou,
    ind, confianca, incerto, banco: !!x.banco,
    dividas: ds.map((d) => ({ id: d.id, nome: d.nome, tipo: d.tipo, tipoNome: d.tipoNome, cons: d.cons, atraso: d.atraso, saidas: d.saidas, atrasada: d.atrasada, desconhecida: d.desconhecida, cartao: d.cartao })),
    foto: { m: ym, n: nota, f: FR.map((k) => Math.round(fr[k])), fa: fid, ad: adP == null ? null : Math.round(adP * 100) } };
}

/* ---------- a foto do mês: uma por mês, no máximo 24; a do mês corrente é trocada pela mais nova.
   Só nota, frentes, fase e o combinado cumprido: nenhum valor em reais fica guardado nela. ---------- */
function guardaFoto(hist, foto, max) {
  const h = (hist || []).filter((z) => z && /^\d{4}-\d{2}$/.test(z.m || '') && z.m !== foto.m).concat([foto]).sort((a, b) => a.m.localeCompare(b.m));
  return h.slice(-(max || 24));
}
const fotoMudou = (a, b) => !a || a.n !== b.n || a.fa !== b.fa || a.ad !== b.ad;

/* ---------- o resumo que vai pra conversa com o Dito (campo raio_x de ler_situacao) ---------- */
function paraChat(r, limpa) {
  const t = limpa || ((s) => String(s == null ? '' : s)), CONS = ['', 'tira casa, luz ou liberdade', 'tira o bem ou desconta direto', 'pesa no nome e no crédito', 'dá pra combinar'];
  return { nota: r.nota, faixa: r.faixa.nome, nota_segurada_pela_fase: r.teto != null ? true : undefined, confianca: r.confianca,
    frentes: Object.fromEntries(r.frentes.map((f) => [f.id, { nota: f.n, o_que_pesa: f.motivos.slice(0, 2).map(t) }])),
    o_que_mais_pesa: r.pesa ? t(r.pesa.motivo) : null,
    fase: r.fase.nome, por_que_essa_fase: t(r.fase.porque), passos: r.fase.passos.map(t),
    triagem: r.triagem.map((x) => t(x.t)), vitoria_rapida: r.vitoria ? { divida: t(r.vitoria.nome), acaba_em_meses: r.vitoria.meses } : null,
    alertas: r.alertas.map((a) => ({ o_que: a.t, detalhe: t(a.d) })), encaminhar: r.encaminhar.map((e) => e.rotulo + ': ' + e.para),
    adaptacao: r.adapta ? r.adapta.t : null, orientacoes: r.dicas.map((d) => d.t),
    indicadores: { sobra_sobre_renda_pct: Math.round(r.ind.sobraPct * 100), parcelas_sobre_renda_pct: Math.round(r.ind.parcelasPct * 100), dividas_em_meses_de_renda: Math.round(r.ind.dividaMeses * 10) / 10,
      reserva_em_meses_de_gastos: r.ind.reservaMeses == null ? null : Math.round(r.ind.reservaMeses * 10) / 10, livre_das_dividas_em_meses: r.ind.livre, juro_estimado_por_mes: Math.round(r.ind.custoJuroMes) },
    dividas_por_tipo: r.dividas.filter((d) => !d.cartao).slice(0, 12).map((d) => ({ nome: t(d.nome), tipo: d.tipoNome, consequencia: CONS[d.cons] || '', se_atrasar: d.atraso, saidas: d.saidas, desconhecida: d.desconhecida || undefined })),
    mudou_desde_o_mes_passado: r.mudou ? { nota: r.mudou.nota, fase_anterior: r.mudou.fase } : null };
}

const API = { calc, paraChat, guardaFoto, fotoMudou, prazo, CARO };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else G.RAIOX = API;
})(typeof window !== 'undefined' ? window : globalThis);
