// Avisos por push quando entra movimentação nova no banco.
// Versão enxuta da lógica do app: o aviso completo, com conselho, continua aparecendo dentro do app.
export const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
const thou = (n) => String(Math.round(Math.abs(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
export const brl0 = (v) => (v < 0 ? '-' : '') + 'R$ ' + thou(v);
const val = (t) => Math.abs(Number(t.local_currency_amount ?? t.amount) || 0);

const CAPS_DEF = { comida: 1200, transporte: 800, cuid: 1000 };
const LAB = { comida: 'comida', transporte: 'transporte' };

export function kindOf(t, st) {
  if (t.type !== 'OUTFLOW') return null;
  if (t._cuid === true) return 'cuid'; // achado pelas palavras embaralhadas (cofre ligado)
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

export function buildPushes(news, monthTx, st, ym) {
  const tom = st?.perfil?.tom || 'lata';
  const caps = { ...CAPS_DEF, ...(st?.budgets || {}) };
  const sp = monthSpent(monthTx, st, ym);
  const out = [];
  for (const t of news) {
    const v = val(t), d = norm(t.description), k = kindOf(t, st);
    if (t.type === 'INFLOW') {
      if (v < 100 || /RESGATE|RDB|CAIXINHA|APLICA|ESTORNO|REEMBOLSO|CASHBACK|PAGAMENTO RECEBIDO|FATURA/.test(d)) continue;
      out.push({ title: 'Caiu ' + brl0(v), body: 'Antes de gastar, abre o app e toca em Dividir.', tag: t.transaction_id });
      continue;
    }
    // dinheiro entre as contas da própria pessoa não vira aviso
    if (t.type !== 'OUTFLOW') continue;
    if (k === 'cuid') {
      const cap = +caps.cuid || 1000;
      out.push({ title: 'Um gasto que você está cuidando', body: `${brl0(v)}. No mês: ${brl0(sp.cuid)} de ${brl0(cap)}.`, tag: t.transaction_id, private: true });
      continue;
    }
    if ((k === 'comida' || k === 'transporte') && v >= 25) {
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
    if (v >= 150 && t.account_type !== 'CREDIT') out.push({ title: 'Saiu ' + brl0(v), body: `Pra ${who(t)}.`, tag: t.transaction_id });
  }
  return out;
}
