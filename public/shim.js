/* Gestor (site) — ponte entre o app e o servidor.
   O app nasceu dentro do Claude e conversa com ele por claude.use(...).
   Aqui a mesma conversa vai pro servidor do Gestor: dados de cada pessoa separados,
   banco lido pela Pluggy (só leitura) e a entrada com chave de acesso. */
(() => {
  'use strict';
  const TK = 'gestor-token', CK = 'gestor-cache-v1', IK = 'gestor-invite';
  const ls = {
    get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); return true; } catch { return false; } },
    del: (k) => { try { localStorage.removeItem(k); } catch { /* sem espaço */ } },
  };
  const clone = (o) => (o == null ? o : JSON.parse(JSON.stringify(o)));
  const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isStandalone = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

  let token = ls.get(TK), role = null, authed = false, justJoined = false;
  let authResolve;
  const authP = new Promise((r) => (authResolve = r));
  const waiters = [];
  function becomeAuthed(r) {
    if (r) role = r;
    if (authed) return;
    authed = true;
    authResolve();
    for (const f of waiters.splice(0)) { try { f(); } catch (e) { console.error(e); } }
  }
  const whenAuthed = (f) => (authed ? f() : waiters.push(f));

  class ApiError extends Error {
    constructor(code, message, status, retryable) { super(message || code); this.code = code; this.status = status; this.retryable = !!retryable; }
  }
  async function api(path, o = {}) {
    const h = { accept: 'application/json' };
    if (token) h.authorization = 'Bearer ' + token;
    let body = o.body;
    if (body instanceof Blob) h['content-type'] = body.type || 'application/octet-stream';
    else if (body !== undefined) { h['content-type'] = 'application/json'; body = JSON.stringify(body); }
    let r;
    try {
      r = await fetch('/api/' + path, { method: o.method || (body !== undefined ? 'POST' : 'GET'), headers: h, body, credentials: 'same-origin', cache: 'no-store' });
    } catch {
      throw new ApiError('offline', 'Sem internet agora.', 0, true);
    }
    let j = null;
    try { j = await r.json(); } catch { /* sem corpo */ }
    if (r.status === 401 && token && !o.noLogout) lostAuth();
    if (!r.ok || (j && j.error)) {
      const er = (j && j.error) || {};
      throw new ApiError(er.code || 'server', er.message || 'Deu erro (' + r.status + ')', r.status, er.retryable || r.status >= 500 || r.status === 429);
    }
    return j || {};
  }
  function lostAuth() {
    token = null;
    ls.del(TK); ls.del(CK);
    setTimeout(() => location.reload(), 50);
  }

  /* ---------- dados: mesma cara do banco de dados do Claude ---------- */
  const store = { rev: null, state: undefined, cols: {}, fresh: false, cached: false };
  const subs = new Set();
  let pending = 0, refreshing = false, again = false, wseq = 0;

  function loadCache() {
    if (!token) return;
    try {
      const c = JSON.parse(ls.get(CK) || 'null');
      if (!c || c.k !== token.slice(-10)) return;
      store.rev = c.rev; store.state = c.state; store.cols = c.cols || {}; store.cached = true;
    } catch { /* cache estragado */ }
  }
  let saveT = 0;
  function saveCache() {
    clearTimeout(saveT);
    saveT = setTimeout(() => {
      if (!token) return;
      const cols = { ...store.cols };
      if (cols.chat && cols.chat.length > 120) cols.chat = [...cols.chat].sort((a, b) => (a.at || 0) - (b.at || 0)).slice(-120);
      if (!ls.set(CK, JSON.stringify({ k: token.slice(-10), rev: store.rev, state: store.state, cols, at: Date.now() }))) ls.del(CK);
    }, 400);
  }
  const meta = (fromCache) => ({ fromCache: !!fromCache, hasPendingWrites: pending > 0 });
  function snapFor(s, fromCache) {
    const m = meta(fromCache);
    if (s.kind === 'doc') {
      const st = store.state;
      return { id: 'state', exists: st != null, data: () => clone(st == null ? undefined : st), metadata: m };
    }
    let arr = (store.cols[s.col] || []).slice();
    if (s.order) {
      const f = s.order, dir = s.dir === 'desc' ? -1 : 1;
      arr = arr.filter((d) => d[f] !== undefined).sort((a, b) => (a[f] < b[f] ? -dir : a[f] > b[f] ? dir : 0));
    }
    if (s.lim) arr = arr.slice(0, s.lim);
    const docs = arr.map((d) => ({ id: d.id, exists: true, data: () => { const o = clone(d); delete o.id; return o; }, metadata: m }));
    return { docs, size: docs.length, empty: !docs.length, metadata: m, forEach: (fn) => docs.forEach(fn) };
  }
  function emit(s, fromCache) { const snap = snapFor(s, fromCache); setTimeout(() => { try { s.next(snap); } catch (e) { console.error(e); } }, 0); }
  function emitAll(fromCache) { for (const s of subs) emit(s, fromCache); }
  function subscribe(s) {
    subs.add(s);
    if (store.fresh) emit(s, false);
    else if (store.cached) emit(s, true);
    return () => subs.delete(s);
  }

  async function refresh(force) {
    if (!authed || !token) return;
    if (refreshing || pending) { again = true; return; }
    refreshing = true;
    const seq = wseq;
    try {
      const j = await api('data' + (store.rev != null && !force ? '?rev=' + store.rev : ''));
      if (wseq !== seq || pending) { again = true; return; }
      if (!j.same) {
        store.rev = j.rev; store.state = j.state == null ? null : j.state; store.cols = j.cols || {};
        store.fresh = true; saveCache(); emitAll(false);
      } else if (!store.fresh) { store.fresh = true; emitAll(false); }
    } catch (e) {
      if (!store.fresh && !store.cached && e.code === 'offline') { store.cached = true; store.state = store.state ?? null; emitAll(true); }
    } finally {
      refreshing = false;
      if (again && !pending) { again = false; setTimeout(refresh, 300); }
    }
  }

  let chain = Promise.resolve();
  function write(apply, path, method, body) {
    apply();
    pending++; wseq++;
    saveCache();
    emitAll(!store.fresh);
    const run = chain.then(async () => {
      try {
        const r = await api(path, { method, body });
        store.rev = r && store.rev != null && r.rev === store.rev + 1 ? r.rev : null;
      } catch (e) {
        store.rev = null;
        if (e.code === 'too_big') e.code = 'quota_exceeded';
        throw e;
      } finally {
        pending--;
        if (!pending) { saveCache(); setTimeout(() => refresh(), 1200); }
      }
    });
    chain = run.catch(() => {});
    return run;
  }
  const AUTO = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const autoId = () => { const a = new Uint8Array(20); crypto.getRandomValues(a); return [...a].map((b) => AUTO[b % AUTO.length]).join(''); };
  const colArr = (col) => (store.cols[col] ||= []);

  function docRef(col, id) {
    const path = 'doc/' + encodeURIComponent(col) + '/' + encodeURIComponent(id);
    return {
      id,
      set: (data) => write(() => { const a = colArr(col), i = a.findIndex((d) => d.id === id), d = { ...clone(data || {}), id }; if (i >= 0) a[i] = d; else a.push(d); }, path, 'PUT', { data: clone(data || {}) }),
      update: (patch) => write(() => { const a = colArr(col), i = a.findIndex((d) => d.id === id); if (i >= 0) a[i] = { ...a[i], ...clone(patch || {}), id }; else a.push({ ...clone(patch || {}), id }); }, path, 'PATCH', { patch: clone(patch || {}) }),
      delete: () => write(() => { store.cols[col] = colArr(col).filter((d) => d.id !== id); }, path, 'DELETE'),
      get: async () => { const d = colArr(col).find((x) => x.id === id); return { id, exists: !!d, data: () => (d ? (({ id: _, ...o }) => clone(o))(d) : undefined), metadata: meta(!store.fresh) }; },
      onSnapshot: (next, err) => subscribe({ kind: 'col', col, next: (q) => { const d = q.docs.find((x) => x.id === id); next({ id, exists: !!d, data: () => (d ? d.data() : undefined), metadata: q.metadata }); }, err }),
    };
  }
  function query(col, order, dir, lim) {
    return {
      orderBy: (f, d) => query(col, f, d || 'asc', lim),
      limit: (n) => query(col, order, dir, n),
      onSnapshot: (next, err) => subscribe({ kind: 'col', col, order, dir, lim, next, err }),
      get: async () => snapFor({ kind: 'col', col, order, dir, lim }, !store.fresh),
    };
  }
  function colRef(col) {
    const q = query(col);
    return { ...q, id: col, doc: (id) => docRef(col, id || autoId()) };
  }
  const stateRef = {
    id: 'state',
    set: (data) => write(() => { store.state = clone(data || {}); }, 'state', 'PUT', { data: clone(data || {}) }),
    update: (patch) => write(() => { store.state = { ...(store.state || {}), ...clone(patch || {}) }; }, 'state', 'PATCH', { patch: clone(patch || {}) }),
    get: async () => snapFor({ kind: 'doc' }, !store.fresh),
    onSnapshot: (next, err) => subscribe({ kind: 'doc', next, err }),
    collection: colRef,
  };
  const db = { doc: () => stateRef, collection: colRef };

  /* ---------- banco: só leitura, pela Pluggy ---------- */
  const mcp = {
    callTool: async (_server, tool, input) => {
      try {
        const j = await api('bank', { body: { tool, input: input || {} } });
        return { payload: j.payload };
      } catch (e) {
        if (e.code === 'not_configured') return { payload: { items: [], next_cursor: null } };
        throw e;
      }
    },
  };

  /* ---------- fotos dos sonhos ---------- */
  const assets = {
    upload: async (blob) => { const j = await api('assets', { method: 'POST', body: blob }); return { id: j.id }; },
    delete: (id) => api('assets/' + encodeURIComponent(id), { method: 'DELETE' }),
  };

  window.claude = {
    use: async (name) => {
      if (name === 'db') { await authP; return db; }
      if (name === 'mcp') { await authP; return mcp; }
      if (name === 'assets') { await authP; return assets; }
      return null;
    },
    authed: () => authed,
    whenAuthed,
    web: {
      api, refresh: () => refresh(true), role: () => role, token: () => token,
      isIOS, isStandalone, justJoined: () => justJoined,
      logout: () => lostAuth(),
    },
  };

  /* ---------- entrada ---------- */
  const CSS = `
.gw-ov{position:fixed;inset:0;z-index:2147483000;background:#000;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:auto;-webkit-overflow-scrolling:touch;padding:calc(env(safe-area-inset-top) + 28px) 24px calc(env(safe-area-inset-bottom) + 28px);font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;-webkit-font-smoothing:antialiased}
.gw-box{width:100%;max-width:400px;display:flex;flex-direction:column;align-items:stretch;animation:gwIn .5s ease both}
@keyframes gwIn{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
.gw-orb{width:92px;height:92px;border-radius:50%;margin:0 auto 26px;background:radial-gradient(circle at 50% 120%,#ffb86b 0,#ff7a8a 28%,#7a2a6e 55%,#0b0b14 72%);box-shadow:0 0 60px rgba(255,122,138,.35),inset 0 -6px 20px rgba(255,184,107,.5)}
.gw-ov h1{margin:0;text-align:center;font-size:34px;font-weight:700;letter-spacing:-.02em}
.gw-sub{margin:8px 0 30px;text-align:center;color:rgba(235,235,245,.6);font-size:17px;line-height:1.35}
.gw-card{background:rgba(255,255,255,.075);border:1px solid rgba(255,255,255,.08);border-radius:24px;padding:18px 18px 16px;margin-bottom:14px}
.gw-card b{display:block;font-size:17px;margin-bottom:6px}
.gw-card p,.gw-card ol{margin:0;color:rgba(235,235,245,.7);font-size:15px;line-height:1.45}
.gw-card ol{padding-left:20px}.gw-card li{margin:4px 0}
.gw-ov label{display:block;font-size:14px;color:rgba(235,235,245,.6);margin:0 4px 8px}
.gw-in{display:block;width:100%;box-sizing:border-box;margin-top:8px;font:inherit;font-size:17px;color:#fff;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.1);border-radius:16px;padding:14px 16px;outline:none;resize:none}
.gw-in:focus{border-color:rgba(255,255,255,.35)}
.gw-btn{display:block;width:100%;height:56px;margin-top:14px;border:0;border-radius:999px;background:#fff;color:#000;font:inherit;font-size:17px;font-weight:600;cursor:pointer}
.gw-btn:active{transform:scale(.98)}.gw-btn[disabled]{opacity:.5}
.gw-link{display:block;margin:16px auto 0;background:none;border:0;color:rgba(235,235,245,.75);font:inherit;font-size:16px;text-decoration:underline;text-underline-offset:3px;cursor:pointer}
.gw-err{min-height:20px;margin:12px 4px 0;color:#ff8a80;font-size:15px;text-align:center}
.gw-fine{margin:22px 8px 0;text-align:center;color:rgba(235,235,245,.45);font-size:13px;line-height:1.4}
.gw-sh{display:inline-block;width:18px;height:18px;vertical-align:-3px}`;

  let ov = null;
  function showAuth() {
    if (ov) return;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    ov = document.createElement('div');
    ov.className = 'gw-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Entrar no Gestor');
    const inv = ls.get(IK) || '';
    const install = isIOS() && !isStandalone();
    const share = '<svg class="gw-sh" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5M5 11v8.5A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V11"/></svg>';
    ov.innerHTML = `<div class="gw-box"><span class="gw-orb" aria-hidden="true"></span><h1>Gestor</h1><p class="gw-sub">Seu dinheiro em foco.<br>Um passo de cada vez.</p>
<div id="gwInstall"${install ? '' : ' hidden'}><div class="gw-card"><b>Primeiro, instale no iPhone</b><ol><li>Toque em Compartilhar ${share} aqui embaixo no Safari.</li><li>Escolha <b style="display:inline">Adicionar à Tela de Início</b>.</li><li>Abra o Gestor pelo ícone novo e entre por lá.</li></ol><p style="margin-top:10px">É pelo ícone que as notificações funcionam.</p></div><button class="gw-link" id="gwGo" type="button">Continuar no navegador mesmo assim</button></div>
<div id="gwForms"${install ? ' hidden' : ''}>
<form id="gwNew"><label for="gwInv">Código do convite<input class="gw-in" id="gwInv" name="convite" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="12" placeholder="Ex.: K7Q2MZ" value="${inv.replace(/[^A-Z0-9]/gi, '')}"></label><button class="gw-btn" id="gwNewB">Criar meu acesso</button></form>
<button class="gw-link" id="gwHave" type="button">Já tenho uma chave de acesso</button>
<form id="gwKey" hidden><label for="gwTok">Sua chave de acesso<textarea class="gw-in" id="gwTok" rows="3" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Cole a chave aqui"></textarea></label><button class="gw-btn" id="gwKeyB">Entrar</button></form>
<p class="gw-err" id="gwErr" role="alert"></p></div>
<p class="gw-fine">Leitura do banco só com a sua permissão. O app não faz Pix, pagamento nem transferência.</p></div>`;
    document.body.appendChild(ov);
    const $ = (id) => ov.querySelector('#' + id), err = (t) => { $('gwErr').textContent = t || ''; };
    $('gwGo').onclick = () => { $('gwInstall').hidden = true; $('gwForms').hidden = false; };
    $('gwHave').onclick = () => { const k = $('gwKey'); k.hidden = !k.hidden; $('gwNew').hidden = !k.hidden; $('gwHave').textContent = k.hidden ? 'Já tenho uma chave de acesso' : 'Criar um acesso novo'; err(''); };
    $('gwNew').onsubmit = async (e) => {
      e.preventDefault(); err('');
      const b = $('gwNewB'); b.disabled = true; b.textContent = 'Criando…';
      try {
        const j = await api('register', { body: { invite: $('gwInv').value.trim().toUpperCase() }, noLogout: true });
        token = j.token; ls.set(TK, token); ls.del(IK); justJoined = true;
        done(j.role);
      } catch (x) {
        err(x.code === 'invite' ? 'Esse convite não vale ou já foi usado. Peça um novo pra quem te chamou.' : x.code === 'offline' ? 'Sem internet agora. Tenta de novo.' : 'Não deu pra criar agora. Tenta de novo.');
        b.disabled = false; b.textContent = 'Criar meu acesso';
      }
    };
    $('gwKey').onsubmit = async (e) => {
      e.preventDefault(); err('');
      const t = $('gwTok').value.trim();
      if (t.length < 20) { err('Essa chave parece incompleta.'); return; }
      const b = $('gwKeyB'); b.disabled = true; b.textContent = 'Entrando…';
      try {
        token = t;
        const j = await api('login', { body: { token: t }, noLogout: true });
        ls.set(TK, token);
        done(j.role);
      } catch (x) {
        token = null;
        err(x.code === 'bad_token' ? 'Não achei essa chave. Confere se copiou inteira.' : 'Não deu pra entrar agora. Tenta de novo.');
        b.disabled = false; b.textContent = 'Entrar';
      }
    };
  }
  function done(r) {
    if (ov) { ov.style.transition = 'opacity .35s'; ov.style.opacity = '0'; const o = ov; setTimeout(() => o.remove(), 380); ov = null; }
    becomeAuthed(r);
    refresh(true);
  }

  function registerSW() {
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }

  async function start() {
    registerSW();
    try {
      const u = new URL(location.href), c = u.searchParams.get('convite');
      if (c) { ls.set(IK, c.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12)); u.searchParams.delete('convite'); history.replaceState(null, '', u.pathname + u.search + u.hash); }
    } catch { /* ok */ }
    if (!token) { showAuth(); return; }
    loadCache();
    becomeAuthed(null);
    try { const me = await api('me', { noLogout: true }); role = me.role; } catch (e) { if (e.status === 401) { lostAuth(); return; } }
    refresh();
  }
  setInterval(() => { if (!document.hidden) refresh(); }, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
