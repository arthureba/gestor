// Ponte com a API da Pluggy (Meu Pluggy · Acesso à API).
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
    const c = store.meta('pk');
    if (c) {
      const o = JSON.parse(c);
      if (o.exp > Date.now() + 60e3 && o.id === cfg.clientId) return o.key;
    }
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
  store.setMeta('pk', JSON.stringify({ key: j.apiKey, exp: Date.now() + 100 * 60e3, id: cfg.clientId }));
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

function mapTx(t, acc) {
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
    account_type: credit ? 'CREDIT' : 'BANK',
  };
}

function mapAccount(a, item) {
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
  };
}

const itemStatus = (it) => (it && ['LOGIN_ERROR', 'OUTDATED'].includes(it.status) ? 'invalid' : 'valid');

async function getItem(cfg, store, id) {
  const it = await get(cfg, store, 'items/' + encodeURIComponent(id));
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
  return { institution: it.connector?.name || 'Banco', status: itemStatus(it), accounts: acc.length, consentExpiresAt: it.consentExpiresAt || null };
}

// pede pra Pluggy atualizar o item (no máximo a cada 4 h); se recusar, segue com o que tem
export async function maybeRefresh(cfg, store) {
  const last = +(store.meta('refreshAt') || 0);
  if (Date.now() - last < 4 * 3600e3) return;
  store.setMeta('refreshAt', String(Date.now()));
  try { await req(cfg, store, 'PATCH', 'items/' + encodeURIComponent(cfg.itemId), null, {}); } catch (e) { /* ok */ }
}

export async function bankCall(cfg, store, tool, input = {}) {
  const itemId = cfg.itemId;
  switch (tool) {
    case 'list_connections': {
      const it = await getItem(cfg, store, itemId);
      return {
        items: [{
          connection_id: it.id,
          institution: { display_name: it.connector?.name || 'Banco', name: it.connector?.name || '' },
          status: itemStatus(it),
          error_code: it.error?.code || null,
          last_synced_at: it.lastUpdatedAt || it.updatedAt || null,
          consent_expires_at: it.consentExpiresAt || null,
        }],
        next_cursor: null,
      };
    }
    case 'open_finance_list_accounts': {
      const it = await getItem(cfg, store, itemId);
      const acc = await accountsOf(cfg, store, itemId);
      return { items: acc.map((a) => mapAccount(a, it)), last_synced_at: it.lastUpdatedAt || null, next_cursor: null };
    }
    case 'open_finance_list_transactions': {
      const acc = await accountsOf(cfg, store, itemId);
      const from = input.start_date, to = input.end_date;
      const all = [];
      for (const a of acc) {
        const tx = await cursorAll(cfg, store, 'v2/transactions', { accountId: a.id, dateFrom: from, dateTo: to });
        for (const t of tx) all.push(mapTx(t, a));
      }
      return { items: all.filter((t) => (!from || t.date >= from) && (!to || t.date <= to)), next_cursor: null };
    }
    case 'open_finance_list_bills': {
      const acc = await accountsOf(cfg, store, itemId);
      const out = [];
      for (const a of acc.filter((x) => x.type === 'CREDIT')) {
        const bills = await allPages(cfg, store, 'bills', { accountId: a.id });
        for (const b of bills) out.push({
          bill_id: b.id,
          account_id: a.id,
          due_date: spDate(b.dueDate),
          closing_date: b.billClosingDate ? spDate(b.billClosingDate) : null,
          total_amount: Number(b.totalAmount) || 0,
          minimum_amount: Number(b.minimumPaymentAmount) || 0,
          payments: (b.payments || []).map((p) => ({ amount: Number(p.amount) || 0, date: p.paymentDate ? spDate(p.paymentDate) : null })),
        });
      }
      return { items: out, next_cursor: null };
    }
    case 'open_finance_list_investments': {
      const inv = await allPages(cfg, store, 'investments', { itemId });
      return { items: inv.map((i) => ({ investment_id: i.id, name: i.name, type: i.type, balance: { gross_value: Number(i.balance) || 0 } })), next_cursor: null };
    }
    default:
      throw new BankError('unknown_tool', 'Ferramenta desconhecida: ' + tool);
  }
}
