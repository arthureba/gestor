/* ---------- Meu nome: as contas por trás da tela (sem tela nenhuma) ----------
   As faixas e os pesos do score que a Serasa divulga, e o plano de uma proposta de acordo:
   quitar agora, juntar até vencer, aceitar o parcelado, contrapropor ou deixar pra depois.
   Roda no app e no Node (testes). */
(function (G) {
'use strict';
// faixas do Serasa Score
const FX = [
  { i: 0, nome: 'Baixo', de: 0, ate: 300 },
  { i: 1, nome: 'Regular', de: 301, ate: 500 },
  { i: 2, nome: 'Bom', de: 501, ate: 700 },
  { i: 3, nome: 'Excelente', de: 701, ate: 1000 }];
const faixa = (v) => { v = Math.max(0, Math.min(1000, Math.round(+v || 0))); return FX.find((f) => v <= f.ate) || FX[3]; };
function proxima(v) { const f = faixa(v); if (f.i >= 3) return null; const n = FX[f.i + 1]; return { nome: n.nome, de: n.de, falta: n.de - Math.round(+v || 0) }; }
// os seis pilares, com o peso que a Serasa publica (os cinco somam 94; o resto é dos contratos ativos)
const PESOS = [
  ['pag', 'Pagamentos em dia', 29],
  ['exp', 'Tempo de mercado', 24],
  ['div', 'Dívidas', 21],
  ['busca', 'Pedidos de crédito', 12],
  ['cad', 'Dados cadastrais', 8],
  ['contr', 'Contratos ativos', 6]];

const isoD = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || '')); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : NaN; };
const dias = (a, b) => Math.round((isoD(b) - isoD(a)) / 864e5);
const soma = (a, n) => new Date(isoD(a) + n * 864e5).toISOString().slice(0, 10);
function somaMes(a, n) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(a || '')); if (!m) return '';
  const y = +m[1], mo = +m[2] - 1 + n, d = +m[3], ny = y + Math.floor(mo / 12), nm = ((mo % 12) + 12) % 12;
  const dim = new Date(Date.UTC(ny, nm + 1, 0)).getUTCDate();
  return new Date(Date.UTC(ny, nm, Math.min(d, dim))).toISOString().slice(0, 10);
}
const r10 = (v) => Math.floor(v / 10) * 10, c10 = (v) => Math.ceil(v / 10) * 10;

/* x: devia, vista, entrada, n, parcela, vale (AAAA-MM-DD), hoje,
   agora (dinheiro livre hoje, já tirando contas e o do dia a dia; null = não sei),
   capMes (quanto sobra por mês pra dívidas), caix (caixinhas), juros (% ao mês desta dívida),
   outras: [{nome, j, rem}] (as outras dívidas abertas) */
function calc(x) {
  const D = Math.max(0, +x.devia || 0), V = Math.max(0, +x.vista || 0), E = Math.max(0, +x.entrada || 0);
  const N = Math.max(0, Math.round(+x.n || 0)), P = Math.max(0, +x.parcela || 0);
  const temV = V > 0, temP = N > 0 && P > 0, totP = temP ? E + N * P : 0;
  const descV = temV && D > 0 ? 1 - V / D : null, descP = temP && D > 0 ? 1 - totP / D : null;
  const hoje = x.hoje, vale = /^\d{4}-\d{2}-\d{2}$/.test(x.vale || '') ? x.vale : '';
  const faltam = vale ? dias(hoje, vale) : null;
  const agora = x.agora == null || !Number.isFinite(+x.agora) ? null : Math.max(0, +x.agora);
  const capMes = Math.max(0, +x.capMes || 0), capSem = capMes / 4.345;
  const caix = Math.max(0, +x.caix || 0), j = +x.juros || 0;
  const cara = (x.outras || []).filter((o) => o && +o.rem > 0 && +o.j > 0).sort((a, b) => b.j - a.j)[0] || null;
  const base = {
    D, V, E, N, P, temV, temP, totP, descV, descP, vale, faltam, agora, capMes, capSem, caix,
    econV: temV ? Math.max(0, D - V) : 0, econP: temP ? Math.max(0, D - totP) : 0,
  };
  if (!(D > 0) || !(temV || temP)) return { k: 'faltadado', ...base };
  if (vale && faltam < 0) return { k: 'vencida', ...base };
  const alvo = temV && (!temP || V <= totP) ? V : totP; // o jeito mais barato de quitar
  // 1. dá pra quitar hoje sem mexer no dinheiro do dia a dia
  if (temV && agora != null && agora >= V) {
    // desconto pequeno e outra dívida cobrando caro: cada real lá rende mais
    if (descV < 0.15 && cara && cara.j >= 8 && cara.j > j) return { k: 'outra', cara, ...base };
    return { k: 'quitar', sobra: agora - V, ...base };
  }
  // 2. dá pra juntar até a proposta vencer (sem prazo: mira em 30 dias)
  if (temV && capSem > 0) {
    const janela = vale ? Math.max(1, faltam) : 30, sem = Math.max(1, janela / 7), falta = V - (agora || 0), porSem = c10(falta / sem);
    if (porSem <= c10(capSem)) return { k: 'juntar', porSem, semanas: Math.ceil(sem), ate: vale || soma(hoje, 30), falta, comCaixa: agora != null && agora + caix >= V, ...base };
  }
  // 3. o parcelado cabe no mês (a entrada sai do que tem hoje mais uma semana)
  if (temP && P <= capMes * 0.9 && E <= (agora || 0) + capSem) return { k: 'parcelar', ...base };
  // 4. contraproposta do tamanho do bolso
  const janela = vale ? Math.max(7, faltam) : 30, podeVista = r10((agora || 0) + capSem * (janela / 7));
  if (podeVista >= Math.max(50, alvo * 0.5)) return { k: 'contra', tipo: 'vista', valor: Math.min(podeVista, r10(alvo)), ate: soma(hoje, janela), ...base };
  if (capMes >= 30) {
    const Pc = Math.max(30, r10(capMes * 0.8)), Nc = Math.min(48, Math.ceil(alvo / Pc));
    return { k: 'contra', tipo: 'parcelas', n: Nc, parcela: Pc, ...base };
  }
  // 5. não cabe agora
  return { k: 'depois', ...base };
}

const API = { FX, PESOS, faixa, proxima, calc, dias, soma, somaMes };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else G.NPLANO = API;
})(typeof window !== 'undefined' ? window : globalThis);
