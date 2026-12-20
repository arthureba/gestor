import { DurableObject } from 'cloudflare:workers';
import { buildPushPayload } from '@block65/webcrypto-web-push';
import { bankCall, validate, maybeRefresh, spDate, setApi } from './pluggy.js';
import { buildPushes } from './alerts.js';

const COLS = new Set(['debts', 'agenda', 'notes', 'dreams', 'alerts', 'chat']);
const enc = new TextEncoder();
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const hex = (buf) => [...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, '0')).join('');
const sha256 = async (s) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const rand = (n) => { const a = new Uint8Array(n); crypto.getRandomValues(a); return a; };
const json = (data, status = 200, extra = {}) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra } });
const fail = (code, message, status = 400) => json({ error: { code, message } }, status);
const cookie = (tok) => `gt=${encodeURIComponent(tok)}; Path=/api/a/; Max-Age=315360000; HttpOnly; Secure; SameSite=Strict`;
const UUIDISH = /^[A-Za-z0-9_-]{8,80}$/;
const DOCID = /^[A-Za-z0-9_-]{1,80}$/;
const IMG = /^image\/(jpeg|png|webp|gif|heic)$/;
const toB64 = (buf) => { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
const fromB64 = (s) => { const b = atob(s); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };

const reg = (env) => env.REG.get(env.REG.idFromName('main'));
const userStub = (env, uid) => env.USER.get(env.USER.idFromName(uid));

/* ---------------- quem é quem: contas, convites e chaves de push ---------------- */
export class Registry extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    const s = (this.sql = ctx.storage.sql);
    s.exec('CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY, th TEXT UNIQUE, role TEXT, created INTEGER)');
    s.exec('CREATE TABLE IF NOT EXISTS invites(code TEXT PRIMARY KEY, created INTEGER, by TEXT, used_by TEXT)');
    s.exec('CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY, v TEXT)');
  }
  kv(k) { const r = this.sql.exec('SELECT v FROM kv WHERE k=?', k).toArray(); return r.length ? r[0].v : null; }
  setKv(k, v) { this.sql.exec('INSERT INTO kv(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v', k, v); }
  async register(invite, origin) {
    const token = b64u(rand(32)), th = await sha256(token), id = crypto.randomUUID();
    const n = this.sql.exec('SELECT COUNT(*) AS n FROM users').one().n;
    let role = 'user', code = '';
    if (n > 0) {
      code = String(invite || '').trim().toUpperCase();
      const inv = this.sql.exec('SELECT used_by FROM invites WHERE code=?', code).toArray()[0];
      if (!inv || inv.used_by) return { error: 'invite' };
    } else role = 'owner';
    this.sql.exec('INSERT INTO users(id,th,role,created) VALUES(?,?,?,?)', id, th, role, Date.now());
    if (code) this.sql.exec('UPDATE invites SET used_by=? WHERE code=?', id, code);
    this.setOrigin(origin);
    return { id, token, role };
  }
  userFor(th) { const r = this.sql.exec('SELECT id, role FROM users WHERE th=?', th).toArray(); return r.length ? { id: r[0].id, role: r[0].role } : null; }
  createInvite(uid) {
    const u = this.sql.exec('SELECT role FROM users WHERE id=?', uid).toArray()[0];
    if (!u || u.role !== 'owner') return null;
    const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const code = [...rand(6)].map((b) => A[b % A.length]).join('');
    this.sql.exec('INSERT INTO invites(code,created,by) VALUES(?,?,?)', code, Date.now(), uid);
    return code;
  }
  listUsers() { return this.sql.exec('SELECT id FROM users').toArray().map((r) => r.id); }
  setOrigin(o) { if (o && /^https:\/\//.test(o)) this.setKv('origin', o); }
  origin() { return this.kv('origin'); }
  async vapid() {
    const v = this.kv('vapid');
    if (v) return JSON.parse(v);
    const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    const o = { publicKey: b64u(await crypto.subtle.exportKey('raw', kp.publicKey)), privateKey: (await crypto.subtle.exportKey('jwk', kp.privateKey)).d };
    this.setKv('vapid', JSON.stringify(o));
    return o;
  }
}

/* ---------------- os dados de cada pessoa, separados um do outro ---------------- */
export class UserDO extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    const s = (this.sql = ctx.storage.sql);
    s.exec('CREATE TABLE IF NOT EXISTS docs(col TEXT, id TEXT, data TEXT, PRIMARY KEY(col,id))');
    s.exec('CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v TEXT)');
    s.exec('CREATE TABLE IF NOT EXISTS blobs(id TEXT PRIMARY KEY, type TEXT, data BLOB, created INTEGER)');
    s.exec('CREATE TABLE IF NOT EXISTS seen(id TEXT PRIMARY KEY, at INTEGER)');
    setApi(env.PLUGGY_API);
  }
  meta(k) { const r = this.sql.exec('SELECT v FROM meta WHERE k=?', k).toArray(); return r.length ? r[0].v : null; }
  setMeta(k, v) { this.sql.exec('INSERT INTO meta(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v', k, v); }
  delMeta(k) { this.sql.exec('DELETE FROM meta WHERE k=?', k); }
  rev() { return +(this.meta('rev') || 0); }
  bump() { const r = this.rev() + 1; this.setMeta('rev', String(r)); return r; }
  readDoc(col, id) { const r = this.sql.exec('SELECT data FROM docs WHERE col=? AND id=?', col, id).toArray(); return r.length ? JSON.parse(r[0].data) : null; }
  writeDoc(col, id, data) {
    const s = JSON.stringify(data ?? {});
    if (s.length > 500000) throw new Error('too_big');
    this.sql.exec('INSERT INTO docs(col,id,data) VALUES(?,?,?) ON CONFLICT(col,id) DO UPDATE SET data=excluded.data', col, id, s);
  }
  getAll(since) {
    const rev = this.rev();
    if (since != null && since !== '' && +since === rev) return { rev, same: true };
    let state = null;
    const cols = {};
    for (const r of this.sql.exec('SELECT col, id, data FROM docs').toArray()) {
      if (r.col === '') { if (r.id === 'state') state = JSON.parse(r.data); continue; }
      (cols[r.col] ||= []).push({ ...JSON.parse(r.data), id: r.id });
    }
    return { rev, state, cols };
  }
  setState(data) { this.writeDoc('', 'state', data || {}); return { rev: this.bump() }; }
  updateState(patch) { const cur = this.readDoc('', 'state') || {}; this.writeDoc('', 'state', { ...cur, ...(patch || {}) }); return { rev: this.bump() }; }
  checkCol(col, id) { if (!COLS.has(col) || !DOCID.test(id)) throw new Error('bad_path'); }
  put(col, id, data) {
    this.checkCol(col, id);
    const d = { ...(data || {}) }; delete d.id;
    this.writeDoc(col, id, d);
    if (col === 'alerts') this.prune('alerts', 300);
    if (col === 'chat') this.prune('chat', 400);
    return { rev: this.bump() };
  }
  update(col, id, patch) { this.checkCol(col, id); const cur = this.readDoc(col, id) || {}; const d = { ...cur, ...(patch || {}) }; delete d.id; this.writeDoc(col, id, d); return { rev: this.bump() }; }
  del(col, id) { this.checkCol(col, id); this.sql.exec('DELETE FROM docs WHERE col=? AND id=?', col, id); return { rev: this.bump() }; }
  prune(col, keep) {
    const rows = this.sql.exec('SELECT id, data FROM docs WHERE col=?', col).toArray();
    if (rows.length <= keep) return;
    rows.sort((a, b) => (JSON.parse(b.data).at || 0) - (JSON.parse(a.data).at || 0));
    for (const r of rows.slice(keep)) this.sql.exec('DELETE FROM docs WHERE col=? AND id=?', col, r.id);
  }
  exportAll() {
    const a = this.getAll();
    const assets = this.sql.exec('SELECT id, type, data FROM blobs').toArray().map((r) => ({ id: r.id, type: r.type, b64: toB64(r.data) }));
    return { version: 1, exportedAt: new Date().toISOString(), state: a.state, cols: a.cols, assets };
  }
  importAll(b) {
    let n = 0;
    if (b && b.state && typeof b.state === 'object') { const cur = this.readDoc('', 'state') || {}; this.writeDoc('', 'state', { ...cur, ...b.state }); n++; }
    for (const [col, arr] of Object.entries((b && b.cols) || {})) {
      if (!COLS.has(col) || !Array.isArray(arr)) continue;
      for (const d of arr) { if (!d || !DOCID.test(String(d.id || ''))) continue; const x = { ...d }; delete x.id; this.writeDoc(col, String(d.id), x); n++; }
    }
    for (const f of (b && Array.isArray(b.assets) ? b.assets : []).slice(0, 200)) {
      if (!f || !UUIDISH.test(String(f.id || '')) || !IMG.test(String(f.type || '')) || typeof f.b64 !== 'string' || f.b64.length > 2.6e6) continue;
      let buf; try { buf = fromB64(f.b64); } catch { continue; }
      this.sql.exec('INSERT OR REPLACE INTO blobs(id,type,data,created) VALUES(?,?,?,?)', String(f.id), f.type, buf, Date.now());
      n++;
    }
    return { imported: n, rev: this.bump() };
  }

  /* banco (Pluggy) */
  bankCfg() { const c = this.meta('bank'); return c ? JSON.parse(c) : null; }
  bankInfo() { const c = this.bankCfg(); return c ? { connected: true, clientId: c.clientId.slice(0, 8) + '…', itemId: c.itemId, institution: c.institution || '' } : { connected: false }; }
  async setBank(b) {
    const cfg = { clientId: String(b.clientId || '').trim(), clientSecret: String(b.clientSecret || '').trim(), itemId: String(b.itemId || '').trim() };
    if (!UUIDISH.test(cfg.clientId) || cfg.clientSecret.length < 8 || cfg.clientSecret.length > 200 || !UUIDISH.test(cfg.itemId)) return { error: { code: 'format', message: 'Confere os três campos: parece que falta um pedaço.' } };
    this.delMeta('pk');
    try {
      const v = await validate(cfg, this);
      cfg.institution = v.institution;
      this.setMeta('bank', JSON.stringify(cfg));
      this.delMeta('seeded'); this.delMeta('refreshAt');
      this.sql.exec('DELETE FROM seen');
      return { ok: true, ...v };
    } catch (e) {
      this.delMeta('pk');
      return { error: { code: e.code || 'server', message: e.code === 'needs_reauth' ? 'A Pluggy não aceitou o Client ID e o Client Secret.' : e.code === 'not_found' ? 'Não achei essa conexão (Item ID) na sua conta da Pluggy.' : 'Não deu pra falar com a Pluggy agora. Tenta de novo.' } };
    }
  }
  clearBank() { this.delMeta('bank'); this.delMeta('pk'); this.delMeta('seeded'); return { ok: true }; }
  async bank(tool, input) {
    const c = this.bankCfg();
    if (!c) return tool === 'list_connections' ? { payload: { items: [], next_cursor: null } } : { error: { code: 'not_configured', message: 'Banco não conectado' } };
    try {
      if (tool === 'list_connections') await maybeRefresh(c, this);
      return { payload: await bankCall(c, this, tool, input || {}) };
    } catch (e) {
      return { error: { code: e.code || 'server', message: String(e.message || e), retryable: !!e.retryable } };
    }
  }

  /* fotos dos sonhos */
  blobPut(type, buf) { const id = crypto.randomUUID().replace(/-/g, ''); this.sql.exec('INSERT INTO blobs(id,type,data,created) VALUES(?,?,?,?)', id, type, buf, Date.now()); return id; }
  blobGet(id) { const r = this.sql.exec('SELECT type, data FROM blobs WHERE id=?', String(id)).toArray(); return r.length ? { type: r[0].type, data: r[0].data } : null; }
  blobDel(id) { this.sql.exec('DELETE FROM blobs WHERE id=?', String(id)); return { ok: true }; }

  /* notificações */
  subs() { return JSON.parse(this.meta('push') || '[]'); }
  addSub(sub) {
    if (!sub || typeof sub.endpoint !== 'string' || sub.endpoint.length > 1000 || !/^https:\/\//.test(sub.endpoint) || !sub.keys || !sub.keys.p256dh || !sub.keys.auth) return { error: { code: 'bad_sub', message: 'Inscrição inválida' } };
    const list = this.subs().filter((s) => s.endpoint !== sub.endpoint);
    list.push({ endpoint: sub.endpoint, expirationTime: null, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth } });
    this.setMeta('push', JSON.stringify(list.slice(-5)));
    return { ok: true, devices: Math.min(list.length, 5) };
  }
  async sendPush(msgs) {
    const subs = this.subs();
    if (!subs.length) return { sent: 0, devices: 0 };
    const R = reg(this.env);
    const v = await R.vapid();
    const keys = { subject: (await R.origin()) || 'mailto:gestor@example.org', publicKey: v.publicKey, privateKey: v.privateKey };
    let sent = 0;
    const keep = [];
    for (const sub of subs) {
      let alive = true;
      for (const m of msgs) {
        try {
          const payload = await buildPushPayload({ data: m, options: { ttl: 6 * 3600, urgency: 'normal' } }, sub, keys);
          // só em teste local: o receptor de mentira roda sem https
          const to = this.env.DEV_PUSH === '1' ? sub.endpoint.replace(/^https:\/\/127\.0\.0\.1:/, 'http://127.0.0.1:') : sub.endpoint;
          const r = await fetch(to, payload);
          if (r.status === 404 || r.status === 410) { alive = false; break; }
          if (r.ok) sent++;
          else console.error('push recusado', r.status, (await r.text()).slice(0, 200));
        } catch (e) { console.error('push falhou', e && (e.stack || e.message)); }
      }
      if (alive) keep.push(sub);
    }
    this.setMeta('push', JSON.stringify(keep));
    return { sent, devices: keep.length };
  }
  pushTest() { return this.sendPush([{ title: 'Notificações ligadas', body: 'É assim que os avisos do Gestor vão chegar.', tag: 'teste', url: '/#inicio' }]); }

  /* olha o banco e avisa do que entrou ou saiu (roda de 2 em 2 horas) */
  async checkin() {
    const c = this.bankCfg();
    if (!c) return { skip: 'sem banco' };
    if (!this.subs().length) return { skip: 'sem notificação' };
    const today = spDate(new Date().toISOString()), ym = today.slice(0, 7);
    const d3 = spDate(new Date(Date.now() - 3 * 864e5).toISOString());
    const from = d3 < ym + '-01' ? d3 : ym + '-01';
    let tx;
    try {
      await maybeRefresh(c, this);
      tx = (await bankCall(c, this, 'open_finance_list_transactions', { start_date: from, end_date: today })).items;
    } catch (e) { return { error: e.code || 'server' }; }
    const seen = new Set(this.sql.exec('SELECT id FROM seen').toArray().map((r) => r.id));
    const first = !this.meta('seeded');
    const recent = tx.filter((t) => t.date >= d3);
    const news = first ? [] : recent.filter((t) => !seen.has(t.transaction_id));
    for (const t of recent) if (!seen.has(t.transaction_id)) this.sql.exec('INSERT OR IGNORE INTO seen(id,at) VALUES(?,?)', t.transaction_id, Date.now());
    this.sql.exec('DELETE FROM seen WHERE at<?', Date.now() - 60 * 864e5);
    if (first) { this.setMeta('seeded', '1'); return { seeded: recent.length }; }
    if (!news.length) return { news: 0 };
    const st = this.readDoc('', 'state') || {};
    news.sort((a, b) => String(a.transacted_at).localeCompare(String(b.transacted_at)));
    let msgs = buildPushes(news, tx, st, ym).map((m) => ({ ...m, url: '/#inicio' }));
    if (msgs.length > 3) msgs = [{ title: `${msgs.length} movimentações novas`, body: msgs.slice(0, 2).map((m) => m.title).join(' · ') + ' e mais. Abre o app pra ver.', tag: 'resumo', url: '/#inicio' }];
    if (!msgs.length) return { news: news.length, sent: 0 };
    return { news: news.length, ...(await this.sendPush(msgs)) };
  }
}

/* ---------------- rotas ---------------- */
async function readBody(req, max = 2e6) {
  const len = +(req.headers.get('content-length') || 0);
  if (len > max) throw Object.assign(new Error('Pedido grande demais'), { code: 'too_big' });
  try { return await req.json(); } catch { return {}; }
}

async function who(req, env, allowCookie) {
  let tok = null;
  const h = req.headers.get('authorization') || '';
  if (h.startsWith('Bearer ')) tok = h.slice(7).trim();
  if (!tok && allowCookie) { const m = (req.headers.get('cookie') || '').match(/(?:^|;\s*)gt=([^;]+)/); if (m) tok = decodeURIComponent(m[1]); }
  if (!tok || tok.length < 20 || tok.length > 200) return null;
  const u = await reg(env).userFor(await sha256(tok));
  return u ? { ...u, tok } : null;
}

async function api(req, env, url) {
  const p = url.pathname.slice(5).split('/').filter(Boolean);
  const m = req.method;
  const R = reg(env);
  if (p[0] === 'register' && m === 'POST') {
    const b = await readBody(req);
    const r = await R.register(String(b.invite || ''), url.origin);
    if (r.error) return fail(r.error, 'Esse convite não vale ou já foi usado.', 403);
    return json({ ok: true, token: r.token, role: r.role }, 200, { 'set-cookie': cookie(r.token) });
  }
  if (p[0] === 'login' && m === 'POST') {
    const b = await readBody(req);
    const tok = String(b.token || '').trim();
    const u = tok.length >= 20 && tok.length <= 200 ? await R.userFor(await sha256(tok)) : null;
    if (!u) return fail('bad_token', 'Não achei essa chave.', 401);
    await R.setOrigin(url.origin);
    return json({ ok: true, role: u.role }, 200, { 'set-cookie': cookie(tok) });
  }
  if (p[0] === 'push' && p[1] === 'key' && m === 'GET') return json({ key: (await R.vapid()).publicKey });

  const isImg = p[0] === 'a' && m === 'GET';
  const u = await who(req, env, isImg);
  if (!u) return fail('auth', 'Entre de novo.', 401);
  const U = userStub(env, u.id);
  switch (p[0]) {
    case 'me': return json({ role: u.role }, 200, { 'set-cookie': cookie(u.tok) });
    case 'invite': if (m === 'POST') { const code = await R.createInvite(u.id); return code ? json({ code }) : fail('forbidden', 'Só quem criou o app pode convidar.', 403); } break;
    case 'data': if (m === 'GET') return json(await U.getAll(url.searchParams.get('rev'))); break;
    case 'state': {
      const b = await readBody(req);
      if (m === 'PUT') return json(await U.setState(b.data));
      if (m === 'PATCH') return json(await U.updateState(b.patch));
      break;
    }
    case 'doc': {
      const col = p[1], id = p[2] && decodeURIComponent(p[2]);
      if (!col || !id) break;
      if (!COLS.has(col) || !DOCID.test(id)) return fail('bad_path', 'Caminho inválido.');
      if (m === 'PUT') { const b = await readBody(req); return json(await U.put(col, id, b.data)); }
      if (m === 'PATCH') { const b = await readBody(req); return json(await U.update(col, id, b.patch)); }
      if (m === 'DELETE') return json(await U.del(col, id));
      break;
    }
    case 'bank': {
      if (p[1] === 'config') {
        if (m === 'GET') return json(await U.bankInfo());
        if (m === 'POST') { const r = await U.setBank(await readBody(req)); return r.error ? fail(r.error.code, r.error.message, 400) : json(r); }
        if (m === 'DELETE') return json(await U.clearBank());
        break;
      }
      if (m === 'POST') {
        const b = await readBody(req);
        const r = await U.bank(String(b.tool || ''), b.input || {});
        return r.error ? json({ error: r.error }, r.error.retryable ? 503 : 409) : json({ payload: r.payload });
      }
      break;
    }
    case 'assets': {
      if (m === 'POST') {
        const type = (req.headers.get('content-type') || '').split(';')[0];
        if (!IMG.test(type)) return fail('type', 'Só dá pra guardar imagem.');
        const buf = await req.arrayBuffer();
        if (buf.byteLength > 1.9e6) return fail('big', 'Foto grande demais.');
        return json({ id: await U.blobPut(type, buf) });
      }
      if (m === 'DELETE' && p[1]) return json(await U.blobDel(p[1]));
      break;
    }
    case 'a': {
      const b = p[1] && (await U.blobGet(p[1]));
      if (!b) return new Response('não achei', { status: 404 });
      return new Response(b.data, { headers: { 'content-type': b.type, 'cache-control': 'private, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' } });
    }
    case 'push': {
      if (p[1] === 'sub' && m === 'POST') { const b = await readBody(req); const r = await U.addSub(b.subscription); return r.error ? fail(r.error.code, r.error.message) : json(r); }
      if (p[1] === 'test' && m === 'POST') return json(await U.pushTest());
      if (p[1] === 'checkin' && m === 'POST') return json(await U.checkin());
      break;
    }
    case 'export': if (m === 'GET') return json(await U.exportAll(), 200, { 'content-disposition': 'attachment; filename="gestor-backup.json"' }); break;
    case 'import': if (m === 'POST') return json(await U.importAll(await readBody(req, 8e6))); break;
  }
  return fail('not_found', 'Rota não existe.', 404);
}

// Vídeo dos monstros em pedaços: o Safari só toca vídeo se o servidor responder "Range" com 206.
async function rangeAsset(req, env) {
  const full = await env.ASSETS.fetch(new Request(req.url, { method: 'GET' }));
  if (!full.ok) return full;
  const h = new Headers(full.headers);
  h.set('Accept-Ranges', 'bytes');
  h.set('Cache-Control', 'public, max-age=86400');
  const range = req.headers.get('range');
  const m = range && /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  if (!m || (m[1] === '' && m[2] === '')) {
    if (req.method === 'HEAD') return new Response(null, { status: 200, headers: h });
    return new Response(full.body, { status: 200, headers: h });
  }
  const buf = await full.arrayBuffer();
  const size = buf.byteLength;
  let start, end;
  if (m[1] === '') { start = Math.max(0, size - Number(m[2])); end = size - 1; }
  else { start = Number(m[1]); end = m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1); }
  if (start >= size || start > end) { h.set('Content-Range', `bytes */${size}`); return new Response(null, { status: 416, headers: h }); }
  h.set('Content-Range', `bytes ${start}-${end}/${size}`);
  h.set('Content-Length', String(end - start + 1));
  return new Response(req.method === 'HEAD' ? null : buf.slice(start, end + 1), { status: 206, headers: h });
}

export default {
  async fetch(req, env) {
    setApi(env.PLUGGY_API);
    const url = new URL(req.url);
    if (url.pathname.startsWith('/monstros/') && (req.method === 'GET' || req.method === 'HEAD')) return rangeAsset(req, env);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    try {
      return await api(req, env, url);
    } catch (e) {
      return fail(e.code || 'server', e.code === 'too_big' ? 'Pedido grande demais.' : 'Deu erro aqui. Tenta de novo.', e.code === 'too_big' ? 413 : 500);
    }
  },
  async scheduled(event, env, ctx) {
    const ids = await reg(env).listUsers();
    for (const id of ids) ctx.waitUntil(userStub(env, id).checkin().catch(() => null));
  },
};
