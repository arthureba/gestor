// Avisos por push quando entra movimentação nova no banco.
// Versão enxuta da lógica do app: o aviso completo, com conselho, continua aparecendo dentro do app.
export const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
const thou = (n) => String(Math.round(Math.abs(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
export const brl0 = (v) => (v < 0 ? '-' : '') + 'R$ ' + thou(v);
const val = (t) => Math.abs(Number(t.local_currency_amount ?? t.amount) || 0);

/* Quem recebeu (ou mandou), só com as letras do nome: "Pix enviado|FULANO DE TAL", "PIX TRANSF FULANO 12/12" e
   "Transferência enviada pelo Pix - Fulano - •••.123" dão a mesma chave. É ela, embaralhada, que marca o "cuidado".
   Tem que ser igual à cdChave de web/cuidado.js (o teste confere). */
export function chavePix(desc) {
  const p = String(desc || '').split('|'), fim = p[p.length - 1].trim() || String(desc || '');
  const limpa = (x) => norm(x).replace(/[^A-Z ]+/g, ' ').replace(/\b(PIX|TED|DOC|TEF|TRANSF|TRANSFERENCIA|ENVIAD[OA]|ENVIO|RECEBID[OA]|PAGAMENTO|PAGTO|QR ?CODE|QRS?|PELO|PARA|PRA|EFETUAD[OA]|REALIZAD[OA])\b/g, ' ').replace(/\s+/g, ' ').trim();
  return (fim.split(/\s[-–]\s/).map(limpa).find((x) => x.length > 1) || limpa(fim)).slice(0, 60);
}

const CAPS_DEF = { comida: 1200, transporte: 800, cuid: 1000 };

// essencial: mercado pra cozinhar, remédio, contas da casa, transporte público, impostos e boletos (igual ao app)
const ESS = /SUPERMERC|HIPERMERC|ATACAD|ASSAI|CARREFOUR|PAO DE ACUCAR|HORTIFRUT|SACOLAO|ACOUGUE|QUITANDA|FEIRA|FARMAC|DROGA|RAIA|PAGUE MENOS|PACHECO|PANVEL|NISSEI|HOSPITAL|CLINIC|LABORAT|ENEL|CEMIG|COPEL|CELESC|CPFL|ELETROPAULO|EQUATORIAL|NEOENERGIA|COELBA|ENERGISA|LIGHT S|SABESP|COPASA|SANEPAR|CEDAE|EMBASA|COMGAS|NATURGY|CLARO|\bVIVO\b|\bTIM\b|TELEFONICA|INTERNET|PROVEDOR|FIBRA|CONDOMIN|ALUGUEL|ENERGIA|\bAGUA\b|BOLETO|DARF|PGMEI|SIMPLES NAC|IPVA|IPTU|INSS|AUTOPASS|SPTRANS|BILHETE|\bMETRO\b|CPTM|ONIBUS|RIOCARD|\bBRT\b/;
// dinheiro que entrou de verdade (não é resgate, estorno nem pagamento da fatura)
export const entrada = (t) => t.type === 'INFLOW' && val(t) >= 100 && !/RESGATE|RDB|CAIXINHA|APLICA|ESTORNO|REEMBOLSO|CASHBACK|PAGAMENTO RECEBIDO|FATURA/.test(norm(t.description));
// gasto livre: tudo que sai e não é essencial, nem entre contas, fatura ou guardar
function livre(t, d, k) {
  if (t.type !== 'OUTFLOW' || t.internal || k === 'cuid') return false;
  if (/FATURA|APLICA|\bRDB\b|CAIXINHA|GUARDAD|INVESTIM|TESOURO|\bCDB\b/.test(d)) return false;
  if (ESS.test(d) || (/MERCADO/.test(d) && !/MERCADO ?(LIVRE|PAGO)|MERCADOLIVRE|MERCADOPAGO|MERCPAGO/.test(d))) return false;
  return true;
}
const ZERO = {
  lata: 'Precisava?',
  firme: 'Precisava mesmo?',
  calmo: 'Se precisava, tudo bem: me conta no app.',
  pistola: 'Precisava disso, porra?',
};
const LAB = { comida: 'comida', transporte: 'transporte' };

export function kindOf(t, st) {
  if (t.type !== 'OUTFLOW') return null;
  if (t._cuid === true) return 'cuid'; // achado pelo código embaralhado
  const d = norm(t.description);
  const b = norm(st?.cuidado?.busca || '').trim();
  if (b && d.includes(b)) return 'cuid';
  if (t.category === 'Food & Groceries' || /IFOOD|IFD\*|DELIVERY|PADARIA|RESTAUR|LANCH|MERCADO|BACIO|PASTEL|PIZZA|BURGUER|ACAI/.test(d)) return 'comida';
  if ((t.category === 'Transport & Travel' && t.subcategory !== 'Accommodation') || /UBER|99 ?POP|AUTOPASS|POSTO|ESTAC|PARK|PEDAG/.test(d)) return 'transporte';
  return null;
}

// nome de quem recebeu, limpo do jeito que aparece no extrato (IFD*, UBER *TRIP, PAG*...)
export function who(t) {
  const p = String(t.description || '').split('|');
  let w = (p[p.length - 1] || '').trim() || 'alguém';
  let pre = '';
  if (/^IFD\s*\*/i.test(w)) { pre = 'iFood'; w = w.replace(/^IFD\s*\*\s*/i, ''); }
  else if (/^UBER\s*\*?\s*EATS/i.test(w)) return 'Uber Eats';
  else if (/^UBER\b/i.test(w)) return 'Uber';
  else if (/^99\s*(POP|APP|\*)/i.test(w)) return '99';
  w = w.replace(/^(PAG|MP|PG|EC|SUMUP|STONE|PICPAY|PAYPAL|MERCPAGO|DL)\s*\*\s*/i, '').replace(/\*/g, ' ').replace(/\s{2,}/g, ' ').trim();
  if (w === w.toUpperCase()) w = w.toLowerCase().replace(/(^|[\s/-])\S/g, (c) => c.toUpperCase()).replace(/\b(De|Da|Do|Dos|Das|E)\b/g, (m) => m.toLowerCase());
  if (pre) w = w ? pre + ' · ' + w : pre;
  w = w || 'alguém';
  return w.length > 38 ? w.slice(0, 36) + '…' : w;
}

function monthSpent(monthTx, st, ym) {
  const o = { comida: 0, transporte: 0, cuid: 0 };
  for (const t of monthTx) {
    if (String(t.date).slice(0, 7) !== ym) continue;
    const k = kindOf(t, st);
    if (k) o[k] += val(t);
  }
  return o;
}

// de quanto pra cima vira notificação: o que a pessoa pagou e o que recebeu, sem encher por causa de troco
const MIN = 20;

/* Lembretes que não dependem de movimentação nova: no máximo um por dia, das 10h às 20h, sem valor e sem nome de nada.
     rev   a revisão das assinaturas, 3 meses depois da última (rev é o dia da próxima)
     ano   o recap do ano que fechou, nos primeiros dias de janeiro
     mes   o recap do mês que fechou, nos primeiros dias do mês seguinte
   ja: o que já foi lembrado, pra não repetir. Devolve os avisos e o novo ja. */
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const ISO = /^\d{4}-\d{2}-\d{2}$/;
export function mais3(iso) {
  const [a, m, d] = String(iso).split('-').map(Number), f = new Date(Date.UTC(a, m + 3, 0)).getUTCDate();
  return new Date(Date.UTC(a, m + 2, Math.min(d, f))).toISOString().slice(0, 10);
}
// só quem ficou com alguma assinatura tem o que revisar
export const proxRev = (st) => (st && ISO.test(st.assinRev) && Object.values(st.assin || {}).some((x) => x && x.r === 'usa') ? mais3(st.assinRev) : null);
export function lembretes({ hoje, h, rev = null, ja = {} }) {
  const nada = { msgs: [], ja };
  if (h < 10 || h >= 20 || ja.dia === hoje) return nada;
  const [a, m, d] = hoje.split('-').map(Number), foi = (k, v, msg) => ({ msgs: [msg], ja: { ...ja, [k]: v, dia: hoje } });
  if (m === 1 && d <= 10 && ja.ano !== a - 1) return foi('ano', a - 1, { title: `Seu ${a - 1} no Desatou chegou`, body: 'O ano inteiro, contado por mim: o que entrou, o que saiu e o que você desatou.', tag: 'recap-ano', url: '/#recap-ano' });
  const ym = m === 1 ? `${a - 1}-12` : `${a}-${String(m - 1).padStart(2, '0')}`;
  if (d <= 7 && ja.mes !== ym) return foi('mes', ym, { title: `Seu ${MESES[(m + 10) % 12]} fechou`, body: 'Vem ver pra onde foi o dinheiro e o que dá pra melhorar neste mês.', tag: 'recap-mes', url: '/#recap' });
  if (rev && ISO.test(rev) && rev <= hoje && ja.rev !== rev) return foi('rev', rev, { title: 'Hora de olhar as assinaturas', body: 'Faz 3 meses da última vez. Tem alguma que você nem usa mais?', tag: 'assinaturas', url: '/#assinaturas' });
  return nada;
}

/* A leitura do banco tem que ter quem avise quando para. x: o estado de um banco (estadoDe, em pluggy.js).
   Falha de passagem (rede, Pluggy fora do ar) não vira aviso: a vigia tenta de novo em 15 minutos. */
export function avisoBanco(x, agora = Date.now()) {
  const b = x.institution ? ' do ' + x.institution : ' do banco', D = 864e5;
  if (x.erro && (x.passa || !['needs_reauth', 'not_found'].includes(x.erro))) return null;
  const vence = Date.parse(x.vence || '');
  if (x.erro || x.caiu || vence < agora) return { k: 'caiu', title: 'Parei de receber os dados' + b, body: 'A conexão expirou. Reconecta no Pluggy Passport pra eu voltar a te avisar.' };
  const h = (agora - Date.parse(x.em || '')) / 36e5;
  if (h > 48) return { k: 'parado', title: `Faz ${Math.floor(h / 24)} dias sem dado novo` + b, body: x.diario ? 'Abre o Pluggy Passport e atualiza a conexão. Até lá, o que você vê no app é o de antes.' : 'Abre o app e toca em Atualizar. Até lá, o que você vê é o de antes.' };
  if (vence - agora < 7 * D) { const n = Math.max(1, Math.ceil((vence - agora) / D)); return { k: 'vence', title: `A conexão${b} vence em ${n === 1 ? '1 dia' : n + ' dias'}`, body: 'Renova no Pluggy Passport pra eu não parar de ler.' }; }
  return null;
}

export function buildPushes(news, monthTx, st, ym, ctx = {}) {
  const tom = st?.perfil?.tom || 'lata';
  let zero = ctx.zero || null;
  const caps = { ...CAPS_DEF, ...(st?.budgets || {}) };
  const sp = monthSpent(monthTx, st, ym);
  const out = [];
  for (const t of news) {
    const v = val(t), d = norm(t.description), k = kindOf(t, st);
    if (t.type === 'INFLOW') {
      if (v < MIN || t.account_type === 'CREDIT' || /RESGATE|RDB|CAIXINHA|APLICA|ESTORNO|REEMBOLSO|CASHBACK|PAGAMENTO RECEBIDO|FATURA/.test(d)) continue;
      if (v >= 100) zero = null; // caiu dinheiro: o dia zero espera o app fazer a conta de novo
      // dinheiro que volta de quem é "gasto em cuidado" também chega sem nome
      const b = norm(st?.cuidado?.busca || '').trim(), quieto = t._cuid === true || (b && d.includes(b));
      out.push({ title: 'Caiu ' + brl0(v), body: (quieto ? 'Entrou na conta.' : `De ${who(t)}.`) + (v >= 100 ? ' Antes de gastar, abre o app e toca em Dividir.' : ''), tag: t.transaction_id });
      continue;
    }
    // dinheiro entre as contas da própria pessoa não vira aviso
    if (t.type !== 'OUTFLOW') continue;
    if (k === 'cuid') {
      // a tela bloqueada não conta nada: nem nome, nem valor, nem que é um gasto. O resto só dentro do app
      out.push({ title: 'O Dito deixou um recado', body: 'Abre quando puder.', tag: t.transaction_id, private: true });
      continue;
    }
    // dia de gasto zero: gasto livre vira pergunta, na hora
    if (zero && String(t.date || '') >= zero.desde && v >= 5 && livre(t, d, k)) {
      const pix = /PIX|TRANSF/.test(d);
      const hoje = !ctx.today || String(t.date).slice(0, 10) === ctx.today;
      const head = tom === 'pistola' ? (hoje ? 'Hoje é zero, porra. ' : 'Era dia zero, porra. ') : hoje ? 'Hoje é dia de gasto zero. ' : 'Era dia de gasto zero. ';
      out.push({ title: pix ? `Saiu ${brl0(v)} pra ${who(t)}` : `${brl0(v)} em ${who(t)}`, body: head + (tom === 'pistola' ? 'Precisava disso?' : ZERO[tom] || ZERO.lata), tag: t.transaction_id, zero: true });
      continue;
    }
    if ((k === 'comida' || k === 'transporte') && v >= MIN) {
      const cap = +caps[k] || 0, over = cap && sp[k] > cap;
      const head = over ? (tom === 'pistola' ? 'Passou do teto, porra. ' : tom === 'calmo' ? 'Passou do teto. ' : 'Passou do teto. ') : '';
      out.push({ title: `${brl0(v)} em ${who(t)}`, body: `${head}No mês: ${brl0(sp[k])} de ${brl0(cap)} em ${LAB[k]}.`, tag: t.transaction_id });
      continue;
    }
    if (/APLICA|RDB|CAIXINHA|GUARDAD/.test(d) && v >= 50) {
      out.push({ title: 'Guardou ' + brl0(v), body: 'Foi pra caixinha. É assim que se constrói.', tag: t.transaction_id });
      continue;
    }
    if ((t.internal === 'fatura' || /FATURA/.test(d)) && t.account_type !== 'CREDIT' && v >= 80) {
      out.push({ title: 'Fatura paga', body: `${brl0(v)} pra fatura. Isso tira juros do caminho.`, tag: t.transaction_id });
      continue;
    }
    // o resto do que foi pago: no débito, no Pix ou no cartão
    if (v >= MIN && !/FATURA/.test(d)) out.push(t.account_type === 'CREDIT' ? { title: `${brl0(v)} em ${who(t)}`, body: 'No cartão de crédito.', tag: t.transaction_id } : { title: 'Saiu ' + brl0(v), body: `Pra ${who(t)}.`, tag: t.transaction_id });
  }
  return out;
}
