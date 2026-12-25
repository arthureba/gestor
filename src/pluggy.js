// Ponte com a API da Pluggy (Pluggy Passport, o antigo Meu Pluggy · Acesso via API).
// Devolve os dados no mesmo formato que o app já usava com a Belvo, pra o app não precisar mudar.
let API = 'https://api.pluggy.ai';
// só pra testes locais: aponta pra uma Pluggy de mentira
export const setApi = (u) => { if (u) API = String(u).replace(/\/$/, ''); };

export class BankError extends Error {
  constructor(code, message, retryable = false) {
    super(message || code);
    this.code = code;
    this.retryable = retryable;
  }
}

// data local de São Paulo (UTC-3, sem horário de verão desde 2019)
export const spDate = (iso) => {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return String(iso || '').slice(0, 10);
  return new Date(t - 3 * 3600e3).toISOString().slice(0, 10);
};

async function apiKey(cfg, store, force) {
  if (!force) {
    // quem guarda (o espaço da pessoa) pode guardar a chave fechada: aí ele mesmo lê e grava
    const o = store.pkLer ? await store.pkLer() : JSON.parse(store.meta('pk') || 'null');
    if (o && typeof o.key === 'string' && o.exp > Date.now() + 60e3 && o.id === cfg.clientId) return o.key;
  }
  let r;
  try {
    r = await fetch(API + '/auth', {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ clientId: cfg.clientId, clientSecret: cfg.clientSecret }),
    });
  } catch (e) {
    throw new BankError('network', 'Sem resposta da Pluggy', true);
  }
  if (r.status === 400 || r.status === 401 || r.status === 403) throw new BankError('needs_reauth', 'A Pluggy recusou a chave');
  if (!r.ok) throw new BankError('pluggy', 'Pluggy respondeu ' + r.status, r.status >= 500 || r.status === 429);
  const j = await r.json();
  if (!j.apiKey) throw new BankError('needs_reauth', 'A Pluggy não devolveu a chave');
  const guardar = { key: j.apiKey, exp: Date.now() + 100 * 60e3, id: cfg.clientId };
  if (store.pkGuardar) await store.pkGuardar(guardar); else store.setMeta('pk', JSON.stringify(guardar));
  return j.apiKey;
}

async function req(cfg, store, method, path, params, body) {
  const u = new URL(API + '/' + path);
  for (const [k, v] of Object.entries(params || {})) if (v != null && v !== '') u.searchParams.set(k, String(v));
  for (let attempt = 0; attempt < 2; attempt++) {
    const key = await apiKey(cfg, store, attempt > 0);
    let r;
    try {
      r = await fetch(u, {
        method,
        headers: { 'X-API-KEY': key, accept: 'application/json', ...(body ? { 'content-type': 'application/json' } : {}) },
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch (e) {
      throw new BankError('network', 'Sem resposta da Pluggy', true);
    }
    if ((r.status === 401 || r.status === 403) && attempt === 0) continue;
    if (r.status === 401 || r.status === 403) throw new BankError('needs_reauth', 'A Pluggy recusou o acesso');
    if (r.status === 404) throw new BankError('not_found', 'Não achei isso na Pluggy');
    if (!r.ok) throw new BankError('pluggy', 'Pluggy respondeu ' + r.status, r.status >= 500 || r.status === 429);
    return r.status === 204 ? {} : r.json();
  }
}

const get = (cfg, store, path, params) => req(cfg, store, 'GET', path, params);

async function allPages(cfg, store, path, params) {
  const out = [];
  for (let page = 1; page <= 20; page++) {
    const j = await get(cfg, store, path, { ...params, page, pageSize: 500 });
    out.push(...(j.results || []));
    if (!j.totalPages || page >= j.totalPages) break;
  }
  return out;
}

async function cursorAll(cfg, store, path, params) {
  const out = [];
  let after = null;
  for (let i = 0; i < 20; i++) {
    const j = await get(cfg, store, path, { ...params, after });
    out.push(...(j.results || []));
    if (!j.next) break;
    after = new URL(j.next, API).searchParams.get('after');
    if (!after) break;
  }
  return out;
}

// categorias da Pluggy → as categorias que o app usa (as mesmas da Belvo)
const CAT = [
  [/food delivery|eating out|restaurant|groceries|food and drinks|bakery|supermarket/i, 'Food & Groceries'],
  [/taxi|ride-hailing|public transportation|gas station|parking|toll|transportation|automotive|car rental|bicycle/i, 'Transport & Travel'],
  [/accommodation|hotel|airline|travel|flight/i, 'Transport & Travel'],
  [/invest|fixed income|savings/i, 'Investments & Savings'],
  [/streaming|digital service|software|gaming|subscription/i, 'Online Platforms & Leisure'],
  [/shopping|clothing|electronics|department store|online shopping/i, 'Personal Shopping'],
  [/salary|income|retirement|proceeds/i, 'Income & Payments'],
  [/credit card payment/i, 'Credit card payment'],
  [/transfer|pix|ted|doc/i, 'Transfers'],
  [/tax|fee|interest|iof/i, 'Fees & Charges'],
  [/housing|rent|utilities|electricity|water|internet|phone/i, 'Home & Life'],
];
const mapCat = (c) => {
  if (!c) return null;
  for (const [re, v] of CAT) if (re.test(c)) return v;
  return c;
};
const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();

const docOf = (x) => String(x?.documentNumber?.value || '').replace(/\D/g, '');
const nomeOf = (s) => norm(s).replace(/[^A-Z ]/g, ' ').replace(/\s+/g, ' ').trim();
export function mapTx(t, acc, item) {
  const credit = acc && acc.type === 'CREDIT';
  const raw = Number(t.amountInAccountCurrency ?? t.amount) || 0;
  const out = credit ? raw > 0 : t.type === 'DEBIT';
  const type = out ? 'OUTFLOW' : 'INFLOW';
  const pd = t.paymentData || {};
  const who = (out ? pd.receiver?.name : pd.payer?.name) || t.merchant?.name || t.merchant?.businessName || '';
  let desc = String(t.description || t.descriptionRaw || '').trim();
  if (who && !norm(desc).includes(norm(who))) desc = desc ? desc + '|' + who : who;
  const cat = mapCat(t.category);
  const D = norm(desc);
  if (cat === 'Credit card payment' && !/FATURA/.test(D)) desc = 'Pagamento de fatura|' + desc;
  if (cat === 'Investments & Savings' && !/APLICA|RDB|CAIXINHA|GUARDAD|RESGATE/.test(D)) desc = (out ? 'Aplicação|' : 'Resgate|') + desc;
  const v = Math.abs(raw);
  return {
    transaction_id: t.id,
    account_id: t.accountId,
    type,
    amount: Math.abs(Number(t.amount) || 0),
    local_currency_amount: v,
    currency: t.currencyCode || 'BRL',
    description: desc,
    date: spDate(t.date),
    transacted_at: typeof t.date === 'string' ? t.date : new Date(t.date).toISOString(),
    category: cat,
    subcategory: t.category || null,
    operation_type: t.operationType || (pd.paymentMethod || null),
    status: t.status || null,
    payment_type: t.creditCardMetadata?.totalInstallments > 1 ? 'INSTALLMENT' : null,
    // compra parcelada no cartão: qual parcela é esta, de quantas, e a fatura em que entrou (se já fechou)
    parcela: t.creditCardMetadata?.totalInstallments > 1 ? { n: Number(t.creditCardMetadata.installmentNumber) || null, de: Number(t.creditCardMetadata.totalInstallments), total: Number(t.creditCardMetadata.totalAmount) || null } : null,
    fatura_id: t.creditCardMetadata?.billId || null,
    account_type: credit ? 'CREDIT' : 'BANK',
    connection_id: item?.itemId || null,
    institution: item?.institution || null,
    _pd: docOf(pd.payer), _rd: docOf(pd.receiver), _pn: nomeOf(pd.payer?.name), _rn: nomeOf(pd.receiver?.name),
  };
}

/* Nome do banco. Quem conecta pelo Meu Pluggy recebe um item do conector "MeuPluggy", que não diz qual é o banco.
   O banco sai do código de compensação no começo do transferNumber das contas (formato da Pluggy:
   compe/agência/conta), depois da marca no nome do cartão e, por último, do lado da pessoa nas transferências. */
const COMPE = {
  '001': 'Banco do Brasil', '003': 'Banco da Amazônia', '004': 'Banco do Nordeste', '021': 'Banestes', '033': 'Santander',
  '037': 'Banpará', '041': 'Banrisul', '047': 'Banese', '069': 'Crefisa', '070': 'BRB', '077': 'Inter', '085': 'Ailos',
  '102': 'XP', '104': 'Caixa', '121': 'Agibank', '125': 'Genial', '133': 'Cresol', '136': 'Unicred', '174': 'Pefisa',
  '197': 'Stone', '208': 'BTG Pactual', '212': 'Banco Original', '218': 'BS2', '237': 'Bradesco', '243': 'Banco Master',
  '246': 'ABC Brasil', '254': 'Paraná Banco', '260': 'Nubank', '280': 'Will Bank', '290': 'PagBank', '318': 'BMG',
  '323': 'Mercado Pago', '330': 'Banco Bari', '335': 'Digio', '336': 'C6 Bank', '340': 'Superdigital', '341': 'Itaú',
  '348': 'XP', '364': 'Efí', '368': 'Carrefour', '380': 'PicPay', '389': 'Mercantil', '403': 'Cora', '413': 'BV',
  '422': 'Safra', '461': 'Asaas', '536': 'Neon', '623': 'Pan', '633': 'Rendimento', '637': 'Sofisa', '643': 'Pine',
  '654': 'Digimais', '655': 'BV', '707': 'Daycoval', '735': 'Neon', '745': 'Citibank', '746': 'Modal', '748': 'Sicredi',
  '756': 'Sicoob',
};
const MARCAS = [
  [/\bNU(BANK)?\b|ULTRAVIOLETA/, 'Nubank'], [/\bITAU\b|ITAUCARD|UNICLASS|PERSONNALITE/, 'Itaú'], [/BRADESCO/, 'Bradesco'],
  [/SANTANDER/, 'Santander'], [/BANCO DO BRASIL|OUROCARD/, 'Banco do Brasil'], [/\bCAIXA\b/, 'Caixa'], [/\bINTER\b/, 'Inter'],
  [/\bC6\b/, 'C6 Bank'], [/PICPAY/, 'PicPay'], [/MERCADO ?PAGO/, 'Mercado Pago'], [/PAGBANK|PAGSEGURO/, 'PagBank'],
  [/\bBTG\b/, 'BTG Pactual'], [/\bXP\b/, 'XP'], [/\bNEON\b/, 'Neon'], [/\bPAN\b/, 'Pan'], [/SICREDI/, 'Sicredi'],
  [/SICOOB/, 'Sicoob'], [/\bSAFRA\b/, 'Safra'], [/WILL ?BANK/, 'Will Bank'], [/\bDIGIO\b/, 'Digio'], [/BANRISUL/, 'Banrisul'],
  [/\bBMG\b/, 'BMG'], [/PORTO (SEGURO|BANK)/, 'Porto Bank'], [/CREDICARD/, 'Credicard'],
];
const AGREGADOR = /^\s*meu\s*pluggy\s*$/i;
export const temNome = (n) => !!n && !AGREGADOR.test(n) && n !== 'Banco';
const doCompe = (cod) => { const d = String(cod ?? '').replace(/\D/g, ''); return d && d.length <= 4 ? COMPE[String(+d).padStart(3, '0')] || null : null; };
const daMarca = (nome) => { const n = norm(nome); if (!n) return null; for (const [re, v] of MARCAS) if (re.test(n)) return v; return null; };
const junta = (l) => (l.length < 3 ? l.join(' e ') : l.slice(0, 2).join(', ') + ' e mais ' + (l.length - 2));
const unicos = (l) => [...new Set(l.filter(Boolean))];
function nomePelasContas(contas) {
  const porCompe = unicos((contas || []).map((a) => doCompe(String(a?.bankData?.transferNumber || '').split('/')[0])));
  if (porCompe.length) return junta(porCompe);
  const porMarca = unicos((contas || []).map((a) => daMarca(a?.marketingName) || daMarca(a?.name)));
  return porMarca.length ? junta(porMarca) : null;
}
// numa saída, quem paga é a pessoa; numa entrada, quem recebe. O banco desse lado é o dela.
function nomePelasTransf(pares) {
  const n = {};
  for (const [t] of pares) { const pd = t.paymentData; if (!pd) continue; const b = doCompe((t.type === 'DEBIT' ? pd.payer : pd.receiver)?.routingNumber); if (b) n[b] = (n[b] || 0) + 1; }
  const top = Object.entries(n).sort((x, y) => y[1] - x[1])[0];
  return top ? top[0] : null;
}
export function nomeDoBanco(item, contas, guardado) {
  const c = String(item?.connector?.name || '').trim();
  if (c && !AGREGADOR.test(c)) return c;
  return nomePelasContas(contas) || (temNome(guardado) ? guardado : 'Banco');
}
// guarda o nome achado depois (conexões antigas ficaram com o nome do conector)
const guardaNome = (store, x, nome) => { if (temNome(nome) && nome !== x.institution) { x.institution = nome; if (typeof store.nomeBanco === 'function') store.nomeBanco(x.itemId, nome); } return nome; };

function mapAccount(a, item, ref) {
  const credit = a.type === 'CREDIT';
  const cd = a.creditData || {};
  let used = Math.abs(Number(a.balance) || 0);
  if (credit && Number.isFinite(cd.creditLimit) && Number.isFinite(cd.availableCreditLimit)) used = Math.max(0, cd.creditLimit - cd.availableCreditLimit);
  return {
    account_id: a.id,
    name: a.marketingName || a.name,
    category: credit ? 'CREDIT_CARD' : a.subtype === 'SAVINGS_ACCOUNT' ? 'SAVINGS_ACCOUNT' : 'CHECKING_ACCOUNT',
    balance: { current: credit ? used : Number(a.balance) || 0 },
    credit_data: credit ? { credit_limit: Number(cd.creditLimit) || 0, available: Number(cd.availableCreditLimit) || null } : null,
    collected_at: item?.lastUpdatedAt || null,
    connection_id: ref?.itemId || null,
    institution: ref?.institution || item?.connector?.name || null,
  };
}

const itemStatus = (it) => (it && ['LOGIN_ERROR', 'OUTDATED'].includes(it.status) ? 'invalid' : 'valid');

// o mesmo item lido há pouco (no mesmo pedido) não vai de novo na Pluggy
async function getItem(cfg, store, id) {
  const c = store._itens && store._itens.get(id);
  if (c && Date.now() - c.at < 20000) return c.it;
  const it = await get(cfg, store, 'items/' + encodeURIComponent(id));
  (store._itens ||= new Map()).set(id, { at: Date.now(), it });
  return it;
}

async function accountsOf(cfg, store, itemId) {
  const j = await get(cfg, store, 'accounts', { itemId });
  return j.results || [];
}

// confere a chave e o item antes de guardar
export async function validate(cfg, store) {
  const it = await getItem(cfg, store, cfg.itemId);
  const acc = await accountsOf(cfg, store, cfg.itemId);
  return { institution: nomeDoBanco(it, acc, ''), status: itemStatus(it), accounts: acc.length, consentExpiresAt: it.consentExpiresAt || null };
}

// cada banco é um item da Pluggy; a pessoa pode ter até 3 (no grátis, 1: quem controla é o app)
export const MAXB = 3;
export const itemsOf = (cfg) => (Array.isArray(cfg?.items) && cfg.items.length ? cfg.items : cfg?.itemId ? [{ itemId: cfg.itemId, institution: cfg.institution || '' }] : []);

/* Quem conecta pelo Meu Pluggy: a conexão é um espelho. Quem busca no banco é o próprio Meu Pluggy, uma vez a cada
   24 h, e o pedido de dado novo pela API é recusado (400 MEU_PLUGGY_ITEM_UPDATE_NOT_ALLOWED). Então nem pede. */
const espelho = (it) => it?.connector?.id === 200 || AGREGADOR.test(it?.connector?.name || '');
/* o estado de cada banco sem ler movimentação nenhuma: a hora do último dado e se a conexão está de pé */
export async function estadoDe(cfg, store) {
  const its = itemsOf(cfg);
  const rs = await Promise.allSettled(its.map((x) => getItem(cfg, store, x.itemId)));
  return rs.map((r, i) => {
    const b = { itemId: its[i].itemId, institution: temNome(its[i].institution) ? its[i].institution : '' };
    if (r.status !== 'fulfilled') return { ...b, erro: r.reason?.code || 'server', passa: !!r.reason?.retryable };
    const it = r.value;
    return { ...b, em: it.lastUpdatedAt || null, lendo: it.status === 'UPDATING', caiu: itemStatus(it) === 'invalid', diario: espelho(it), vence: it.consentExpiresAt || null };
  });
}

/* dado em dia: quando o banco está há mais de 4 h sem dado novo na Pluggy, pede pra ela buscar de novo.
   No máximo um pedido por hora por banco (10 min quando a pessoa toca em "Atualizar agora"); se a Pluggy
   recusar o pedido, espera um dia pra tentar de novo. Nunca trava a leitura: segue com o que tem. */
const PARADO = 4 * 3600e3, PARADO_JA = 30 * 60e3, ESPERA = 3600e3, ESPERA_JA = 10 * 60e3, RECUSOU = 24 * 3600e3;
const OCUPADO = new Set(['UPDATING', 'LOGIN_ERROR', 'WAITING_USER_INPUT', 'WAITING_USER_ACTION', 'MERGING']);
export async function maybeRefresh(cfg, store, ja = false) {
  const pediu = new Set();
  for (const it of itemsOf(cfg)) {
    const id = it.itemId, last = +(store.meta('refreshAt:' + id) || 0), nao = +(store.meta('refreshNo:' + id) || 0);
    if (Date.now() - last < (ja ? ESPERA_JA : ESPERA) || Date.now() - nao < RECUSOU) continue;
    let item;
    try { item = await getItem(cfg, store, id); } catch (e) { continue; }
    const upd = Date.parse(item.lastUpdatedAt || '') || 0;
    if (Date.now() - upd < (ja ? PARADO_JA : PARADO) || OCUPADO.has(item.status) || espelho(item)) continue;
    store.setMeta('refreshAt:' + id, String(Date.now()));
    try {
      await req(cfg, store, 'PATCH', 'items/' + encodeURIComponent(id), null, {});
      pediu.add(id);
      store._itens && store._itens.delete(id);
    } catch (e) {
      if (!e.retryable) store.setMeta('refreshNo:' + id, String(Date.now()));
    }
  }
  return pediu;
}

// roda o mesmo pedido em cada banco; se um falhar, os outros seguem (e o app fica sabendo qual falhou)
async function emCada(cfg, store, fn) {
  const its = itemsOf(cfg);
  await apiKey(cfg, store); // uma chave só pra todos os bancos
  const rs = await Promise.allSettled(its.map((it) => fn(it)));
  const ok = [], falhas = [];
  rs.forEach((r, i) => (r.status === 'fulfilled' ? ok.push(r.value) : falhas.push({ connection_id: its[i].itemId, institution: its[i].institution || '', code: r.reason?.code || 'server', e: r.reason })));
  if (!ok.length && falhas.length) throw falhas[0].e;
  return { ok, avisos: falhas.map(({ e, ...f }) => f) };
}

/* dinheiro da pessoa indo pra ela mesma não é gasto nem entrada:
   - pagamento que chega no cartão (o gasto já foi contado em cada compra)
   - Pix ou TED entre duas contas dela: mesmo valor, até 1 dia de diferença e o mesmo dono dos dois lados
   - o pagamento da fatura que sai da conta continua saída (o aviso "Fatura paga" é bom), mas fica marcado
     pra não somar duas vezes; só quando o cartão pago está conectado (se não estiver, é o único rastro do gasto)
   Na dúvida, não marca: esconder um gasto de verdade é pior que mostrar uma transferência a mais. */
const dias = (a, b) => Math.abs(Math.round((Date.parse(a) - Date.parse(b)) / 864e5));
const mesmoValor = (a, b) => Math.abs(a.local_currency_amount - b.local_currency_amount) < 0.005;
const pareceTransf = (t) => t.category === 'Transfers' || /\bPIX\b|\bTED\b|\bDOC\b|TRANSF/.test(norm(t.description));
const pareceFatura = (t) => t.category === 'Credit card payment' || /FATURA/.test(norm(t.description));
const pareceBoleto = (t) => /BOLETO|FATURA|CARTAO|CARTOES|PAGTO|PAGAMENTO/.test(norm(t.description));
function mesmoDono(o, i) {
  const a = o._rd, b = i._pd;
  if (a && b) {
    if (a === b) return true;
    if (a.length >= 11 && b.length >= 11) return false; // documentos inteiros e diferentes: são pessoas diferentes
  }
  const x = o._rn, y = i._pn;
  if (!x || !y) return false;
  if (x === y) return true;
  const [c, l] = x.length < y.length ? [x, y] : [y, x];
  return c.split(' ').length >= 2 && l.startsWith(c + ' ');
}
const vira = (t, internal, par) => {
  if (t.type !== 'TRANSFER') { t.dir = t.type === 'OUTFLOW' ? 'out' : 'in'; }
  if (internal === 'contas' || t.account_type === 'CREDIT') t.type = 'TRANSFER';
  t.internal = internal;
  if (par) t.pair = par.transaction_id;
};
export function marcaInternas(all, comCartao = new Set()) {
  const usado = new Set();
  // 1. pagamento chegando no cartão
  const pags = all.filter((t) => t.account_type === 'CREDIT' && t.type === 'INFLOW' && (t.category === 'Credit card payment' || /PAGAMENTO (RECEBIDO|DE FATURA|DA FATURA)|PAGTO FATURA/.test(norm(t.description))));
  for (const p of pags) vira(p, 'fatura');
  // 2. Pix/TED entre contas da mesma pessoa
  const outs = all.filter((t) => t.type === 'OUTFLOW' && t.account_type === 'BANK' && pareceTransf(t)).sort((a, b) => String(a.transacted_at).localeCompare(String(b.transacted_at)));
  const ins = all.filter((t) => t.type === 'INFLOW' && t.account_type === 'BANK' && pareceTransf(t));
  for (const o of outs) {
    const m = ins.find((i) => !usado.has(i) && i.account_id !== o.account_id && mesmoValor(i, o) && dias(i.date, o.date) <= 1 && mesmoDono(o, i));
    if (!m) continue;
    usado.add(m); usado.add(o);
    vira(o, 'contas', m); vira(m, 'contas', o);
  }
  // 3. a saída que pagou cada fatura: primeiro a que já diz que é fatura, depois um boleto/Pix com o mesmo valor
  const saidas = all.filter((t) => t.type === 'OUTFLOW' && t.account_type === 'BANK' && !usado.has(t));
  for (const p of pags) {
    const perto = (s) => !usado.has(s) && mesmoValor(s, p) && dias(s.date, p.date) <= 3;
    const s = saidas.find((x) => perto(x) && pareceFatura(x)) || saidas.find((x) => perto(x) && pareceBoleto(x));
    if (!s) continue;
    usado.add(s);
    vira(s, 'fatura', p); p.pair = s.transaction_id;
  }
  // 4. sem par, mas é fatura e o banco tem cartão conectado: é a fatura dele mesmo
  for (const t of saidas) if (!usado.has(t) && pareceFatura(t) && comCartao.has(t.connection_id)) vira(t, 'fatura');
  for (const t of all) { delete t._pd; delete t._rd; delete t._pn; delete t._rn; }
  return all;
}

// empréstimos e financiamentos (Open Finance): o que falta pra quitar, as parcelas e o custo.
// A Pluggy escreve as taxas como fração (1 = 100%).
function mapLoan(l, x, inst) {
  const ins = l.installments || {}, pay = l.payments || {}, rate = (l.interestRates || [])[0] || {};
  const pre = Number(rate.preFixedRate);
  let taxaMes = null;
  if (Number.isFinite(pre) && pre > 0) taxaMes = rate.taxPeriodicity === 'MONTHLY' ? pre * 100 : (Math.pow(1 + pre, 1 / 12) - 1) * 100;
  const cet = Number(l.CET);
  return {
    id: l.id,
    connection_id: x.itemId,
    institution: inst || x.institution || null,
    nome: l.productName || 'Empréstimo',
    tipo: l.kind || null,
    sub: l.type || null,
    consignado: !!l.cnpjConsignee,
    contratado: Number(l.contractAmount) || 0,
    saldo: Number(pay.contractOutstandingBalance) || 0,
    parcelas: {
      total: Number(ins.totalNumberOfInstallments) || 0,
      pagas: Number(ins.paidInstallments) || 0,
      aVencer: Number(ins.dueInstallments) || 0,
      atrasadas: Number(ins.pastDueInstallments) || 0,
    },
    taxaMes: taxaMes != null ? Math.round(taxaMes * 100) / 100 : null,
    cet: Number.isFinite(cet) && cet > 0 ? Math.round(cet * 1000) / 10 : null,
    fim: l.dueDate ? spDate(l.dueDate) : null,
    coletado: l.date ? spDate(l.date) : null,
  };
}

export async function bankCall(cfg, store, tool, input = {}) {
  // nome guardado que é só o do conector (Meu Pluggy) não serve de nome de banco em lugar nenhum
  for (const x of itemsOf(cfg)) if (x.institution && !temNome(x.institution)) x.institution = '';
  switch (tool) {
    case 'list_connections': {
      const its = itemsOf(cfg);
      await apiKey(cfg, store);
      const rs = await Promise.allSettled(its.map((x) => getItem(cfg, store, x.itemId)));
      if (rs.length && rs.every((r) => r.status === 'rejected')) throw rs[0].reason;
      // conector que não diz o banco (Meu Pluggy) e nome ainda não achado: olha as contas, no máximo uma vez por dia
      const nomes = await Promise.all(rs.map(async (r, i) => {
        const x = its[i];
        if (r.status !== 'fulfilled') return temNome(x.institution) ? x.institution : 'Banco';
        let n = nomeDoBanco(r.value, null, x.institution);
        if (!temNome(n) && Date.now() - +(store.meta('nome?:' + x.itemId) || 0) > 864e5) {
          try { n = nomeDoBanco(r.value, await accountsOf(cfg, store, x.itemId), x.institution); } catch (e) { /* segue sem o nome */ }
          if (!temNome(n)) store.setMeta('nome?:' + x.itemId, String(Date.now()));
        }
        return guardaNome(store, x, n);
      }));
      return {
        items: rs.map((r, i) => (r.status === 'fulfilled' ? {
          connection_id: its[i].itemId,
          institution: { display_name: nomes[i], name: temNome(nomes[i]) ? nomes[i] : '' },
          status: itemStatus(r.value),
          error_code: r.value.error?.code || null,
          last_synced_at: r.value.lastUpdatedAt || r.value.updatedAt || null,
          consent_expires_at: r.value.consentExpiresAt || null,
          updating: r.value.status === 'UPDATING' || (input.pediu instanceof Set && input.pediu.has(its[i].itemId)),
          next_sync_at: r.value.nextAutoSyncAt || null,
          daily: espelho(r.value), // Meu Pluggy: o banco só manda dado novo uma vez por dia
        } : {
          connection_id: its[i].itemId,
          institution: { display_name: nomes[i], name: temNome(nomes[i]) ? nomes[i] : '' },
          status: 'invalid',
          error_code: r.reason?.code || 'server',
          last_synced_at: null,
          consent_expires_at: null,
        })),
        next_cursor: null,
      };
    }
    case 'open_finance_list_accounts': {
      const r = await emCada(cfg, store, async (x) => {
        const it = await getItem(cfg, store, x.itemId);
        const acc = await accountsOf(cfg, store, x.itemId);
        const ref = { itemId: x.itemId, institution: guardaNome(store, x, nomeDoBanco(it, acc, x.institution)) };
        return { at: it.lastUpdatedAt || null, items: acc.map((a) => mapAccount(a, it, ref)) };
      });
      const at = r.ok.map((x) => x.at).filter(Boolean).sort().pop() || null;
      return { items: r.ok.flatMap((x) => x.items), last_synced_at: at, avisos: r.avisos, next_cursor: null };
    }
    case 'open_finance_list_transactions': {
      const from = input.start_date, to = input.end_date;
      const r = await emCada(cfg, store, async (x) => {
        const acc = await accountsOf(cfg, store, x.itemId);
        const pares = [];
        for (const a of acc) {
          const tx = await cursorAll(cfg, store, 'v2/transactions', { accountId: a.id, dateFrom: from, dateTo: to });
          for (const t of tx) pares.push([t, a]);
        }
        if (!temNome(x.institution)) guardaNome(store, x, nomePelasContas(acc) || nomePelasTransf(pares));
        return { out: pares.map(([t, a]) => mapTx(t, a, x)), cartao: acc.some((a) => a.type === 'CREDIT') ? x.itemId : null };
      });
      const comCartao = new Set(r.ok.map((x) => x.cartao).filter(Boolean));
      const all = marcaInternas(r.ok.flatMap((x) => x.out), comCartao).filter((t) => (!from || t.date >= from) && (!to || t.date <= to));
      return { items: all, avisos: r.avisos, next_cursor: null };
    }
    case 'open_finance_list_bills': {
      const r = await emCada(cfg, store, async (x) => {
        const acc = await accountsOf(cfg, store, x.itemId);
        const out = [];
        for (const a of acc.filter((y) => y.type === 'CREDIT')) {
          const bills = await allPages(cfg, store, 'bills', { accountId: a.id });
          for (const b of bills) out.push({
            bill_id: b.id,
            account_id: a.id,
            card_name: a.marketingName || a.name || null,
            connection_id: x.itemId,
            institution: x.institution || null,
            due_date: spDate(b.dueDate),
            closing_date: b.billClosingDate ? spDate(b.billClosingDate) : null,
            total_amount: Number(b.totalAmount) || 0,
            minimum_amount: Number(b.minimumPaymentAmount) || 0,
            payments: (b.payments || []).map((p) => ({ amount: Number(p.amount) || 0, date: p.paymentDate ? spDate(p.paymentDate) : null })),
          });
        }
        return out;
      });
      return { items: r.ok.flat(), avisos: r.avisos, next_cursor: null };
    }
    case 'open_finance_list_investments': {
      const r = await emCada(cfg, store, async (x) => {
        const inv = await allPages(cfg, store, 'investments', { itemId: x.itemId });
        return inv.map((i) => ({ investment_id: i.id, name: i.name, type: i.type, connection_id: x.itemId, institution: x.institution || null, balance: { gross_value: Number(i.balance) || 0 } }));
      });
      return { items: r.ok.flat(), avisos: r.avisos, next_cursor: null };
    }
    case 'open_finance_list_loans': {
      const r = await emCada(cfg, store, async (x) => {
        const it = await getItem(cfg, store, x.itemId);
        let ls;
        // banco sem esse produto (ou consentimento sem empréstimos): só não tem o que mostrar
        try { ls = await allPages(cfg, store, 'loans', { itemId: x.itemId }); } catch (e) {
          if (['not_found', 'needs_reauth'].includes(e.code) || (e.code === 'pluggy' && !e.retryable)) return [];
          throw e;
        }
        const n = nomeDoBanco(it, null, x.institution);
        return ls.map((l) => mapLoan(l, x, temNome(n) ? n : null));
      });
      return { items: r.ok.flat(), avisos: r.avisos, next_cursor: null };
    }
    default:
      throw new BankError('unknown_tool', 'Ferramenta desconhecida: ' + tool);
  }
}
