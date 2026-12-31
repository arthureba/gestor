/* Gestor (site) — ponte entre o app e o servidor.
   O app nasceu dentro do Claude e conversa com ele por claude.use(...).
   Aqui a mesma conversa vai pro servidor do Gestor: dados de cada pessoa separados,
   banco lido pela Pluggy (só leitura) e a entrada com chave de acesso. */
(() => {
  'use strict';
  /* primeira pintura: a tela de lançamento nasce no roxo, vazia (o visual completo só chega no fim do index.html).
     O index já traz isso no <head> (web/critico.css); aqui é a garantia, caso um build novo deixe o trecho de fora. */
  try { if (!document.getElementById('v-critico')) { const s = document.createElement('style'); s.id = 'v-critico'; s.textContent = 'html .launch{background:#34116C!important}html .launch>*{display:none!important}'; document.head.appendChild(s); } } catch { /* segue sem */ }
  const TK = 'gestor-token', CK = 'gestor-cache-v1', IK = 'gestor-invite', PEND = 'gestor-token-novo';
  const ls = {
    get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); return true; } catch { return false; } },
    del: (k) => { try { localStorage.removeItem(k); } catch { /* sem espaço */ } },
  };
  /* convite: o iPhone separa os dados do Safari e os do app da Tela de Início. Por isso o código vai também num
     cookie (o iPhone copia os cookies quando a pessoa adiciona o ícone), no endereço e no manifesto do app. */
  const CVK = 'desatou-convite', SAIU = 'desatou-saiu';
  const cvNorm = (t) => String(t || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
  const cvLer = () => { try { const m = document.cookie.match(/(?:^|;\s*)desatou-convite=([A-Za-z0-9]{6,12})/); return m ? m[1].toUpperCase() : ''; } catch { return ''; } };
  const cvPor = (c) => { try { document.cookie = CVK + '=' + (c || '') + '; Max-Age=' + (c ? 2592000 : 0) + '; Path=/; SameSite=Lax; Secure'; } catch { /* sem cookie */ } };
  const cvGuardado = () => cvNorm(ls.get(IK) || cvLer());
  // tira o código do que a pessoa colou: a mensagem inteira, o link ou só o código
  const cvDoTexto = (t) => { const s = String(t || '').toUpperCase(); const m = s.match(/CONVITE\s*[=:]\s*([A-Z0-9]{6,12})/) || s.match(/^\s*([A-Z0-9]{6,12})\s*$/); return m ? m[1] : ''; };
  const cvManifesto = (c) => { try { const l = document.querySelector('link[rel="manifest"]'); if (l) l.setAttribute('href', c ? '/api/manifest?convite=' + c : '/manifest.webmanifest'); } catch { /* ok */ } };
  const cvLimpa = () => {
    ls.del(IK); cvPor(''); cvManifesto('');
    try { const u = new URL(location.href); if (u.searchParams.has('convite')) { u.searchParams.delete('convite'); history.replaceState(null, '', u.pathname + u.search + u.hash); } } catch { /* ok */ }
  };
  // quem entrou pelo Safari e adicionou o ícone depois: o cookie da conta veio junto e devolve a chave
  async function restaura() {
    if (ls.get(SAIU) === '1') return null;
    try {
      const r = await fetch('/api/a/sessao', { credentials: 'same-origin', cache: 'no-store' });
      const j = r.ok ? await r.json() : null;
      return j && typeof j.token === 'string' && j.token.length >= 20 ? j.token : null;
    } catch { return null; }
  }
  const clone = (o) => (o == null ? o : JSON.parse(JSON.stringify(o)));
  const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isNative = () => /GestorApp\//.test(navigator.userAgent);
  const isStandalone = () => isNative() || navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  /* a versão do iOS vem na identificação do Safari ("CPU iPhone OS 15_8 like Mac OS X"): 1508. Sem versão (iPad em modo computador), 0.
     iosAntes(1604): antes do 16.4. Usar só pro que a Apple liberou numa versão certa e o app não consegue descobrir testando */
  const iosVer = () => { const m = isIOS() && /\bOS (\d+)_(\d+)/.exec(navigator.userAgent); return m ? m[1] * 100 + +m[2] : 0; };
  const iosAntes = (n) => { const v = iosVer(); return v > 0 && v < n; };
  // notificação de site no iPhone é do iOS 16.4 pra cima, e só instalado. Antes disso não tem como: o app explica em vez de mandar instalar
  const semAviso = () => !isNative() && iosAntes(1604) && !('PushManager' in window);
  /* a biometria com o nome de cada aparelho: Touch ID no iPhone com botão (a tela dele é 16:9), Face ID nos outros, biometria no resto. a: com o artigo */
  const temBotao = () => /iPhone|iPod/.test(navigator.userAgent) && Math.max(screen.width, screen.height) / Math.min(screen.width, screen.height) < 1.9;
  const bioIOS = () => (temBotao() ? 'Touch ID' : 'Face ID');
  const FID = (a) => isIOS() ? (a ? 'o ' : '') + bioIOS() : (a ? 'a biometria' : 'biometria');

  /* ---------- cofre: os dados saem do aparelho trancados com uma chave que só a pessoa tem ---------- */
  const te = new TextEncoder(), td = new TextDecoder();
  const b64u = (buf) => { const u = buf instanceof Uint8Array ? buf : new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const unb64u = (t) => { let s = String(t).replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
  const rnd = (n) => crypto.getRandomValues(new Uint8Array(n));
  const isEnv = (o) => !!o && typeof o === 'object' && o.$c === 1 && typeof o.iv === 'string' && typeof o.ct === 'string';
  const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
  const hexHash = async (s) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', te.encode(s)))].map((x) => x.toString(16).padStart(2, '0')).join('');
  const KDF_SALT = te.encode('gestor-cofre-v1');
  const V = { meta: undefined, dk: null, push: null, ui: null };
  let vaultReadyResolve;
  const vaultReady = new Promise((r) => (vaultReadyResolve = r));
  const vaultOn = () => !!(V.meta && V.meta.v === 1);
  const dkKey = () => 'dk:' + String(token || '').slice(-10);
  function idb() { return new Promise((res, rej) => { const r = indexedDB.open('gestor-cofre', 1); r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
  async function idbGet(k) { try { const db = await idb(); return await new Promise((res) => { const q = db.transaction('k').objectStore('k').get(k); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); }); } catch { return null; } }
  async function idbSet(k, v) { const db = await idb(); await new Promise((res, rej) => { const t = db.transaction('k', 'readwrite'); t.objectStore('k').put(v, k); t.oncomplete = res; t.onerror = () => rej(t.error); }); }
  async function idbDel(k) { try { const db = await idb(); await new Promise((res) => { const t = db.transaction('k', 'readwrite'); t.objectStore('k').delete(k); t.oncomplete = res; t.onerror = res; }); } catch { /* ok */ } }
  async function kekFrom(secret, info) {
    const base = await crypto.subtle.importKey('raw', secret, 'HKDF', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: KDF_SALT, info: te.encode(info) }, base, { name: 'AES-GCM', length: 256 }, false, ['wrapKey', 'unwrapKey']);
  }
  async function wrapDk(dk, kek) { const iv = rnd(12); return { iv: b64u(iv), w: b64u(await crypto.subtle.wrapKey('raw', dk, kek, { name: 'AES-GCM', iv })) }; }
  const unwrapDk = (wr, kek) => crypto.subtle.unwrapKey('raw', unb64u(wr.w), kek, { name: 'AES-GCM', iv: unb64u(wr.iv) }, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
  async function encObj(obj, aad, key) { const iv = rnd(12); const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: te.encode(aad) }, key || V.dk, te.encode(JSON.stringify(obj ?? null))); return { $c: 1, iv: b64u(iv), ct: b64u(ct) }; }
  async function decObj(env, aad, key) { const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64u(env.iv), additionalData: te.encode(aad) }, key || V.dk, unb64u(env.ct)); return JSON.parse(td.decode(pt)); }
  const strip = (d) => { const o = { ...(d || {}) }; delete o.id; return o; };
  async function openData(j, key) {
    const cols = j.cols || {};
    const enc = isEnv(j.state) || Object.values(cols).some((a) => (a || []).some(isEnv));
    if (!enc) return { state: j.state == null ? null : j.state, cols };
    let k = key || V.dk;
    if (!k) k = V.dk = await idbGet(dkKey());
    if (!k) return null;
    try {
      const state = j.state == null ? null : isEnv(j.state) ? await decObj(j.state, '/state', k) : j.state;
      const out = {};
      for (const [col, arr] of Object.entries(cols)) {
        out[col] = await Promise.all((arr || []).map(async (d) => { if (!isEnv(d)) return d; const o = await decObj(d, col + '/' + d.id, k); return { ...(o && typeof o === 'object' ? o : {}), id: d.id }; }));
      }
      return { state, cols: out };
    } catch { if (!key) V.dk = null; return null; }
  }
  // código de recuperação: 20 bytes em base32 (sem letras que confundem), em grupos de 4
  const B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  function rcMake() { const b = rnd(20); let bits = 0, val = 0, s = ''; for (const x of b) { val = (val << 8) | x; bits += 8; while (bits >= 5) { bits -= 5; s += B32[(val >>> bits) & 31]; } val &= (1 << bits) - 1; } return { bytes: b, text: s.match(/.{4}/g).join('-') }; }
  function rcParse(t) { const c = String(t || '').toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1').replace(/[^0-9A-Z]/g, ''); if (c.length !== 32) return null; let bits = 0, val = 0; const out = []; for (const ch of c) { const i = B32.indexOf(ch); if (i < 0) return null; val = (val << 5) | i; bits += 5; if (bits >= 8) { bits -= 8; out.push((val >>> bits) & 255); } val &= (1 << bits) - 1; } return new Uint8Array(out); }
  // passkey: a chave nasce e mora no aparelho (Face ID); o app só recebe 32 bytes derivados dela
  const pkOk = () => !!(window.PublicKeyCredential && navigator.credentials && navigator.credentials.create && window.crypto && crypto.subtle);
  const prfOut = (cred) => { const x = (cred.getClientExtensionResults && cred.getClientExtensionResults()) || {}; return { enabled: x.prf && x.prf.enabled, out: x.prf && x.prf.results && x.prf.results.first ? new Uint8Array(x.prf.results.first) : null }; };
  async function pkCreate(salt) {
    const cred = await navigator.credentials.create({ publicKey: {
      challenge: rnd(32), rp: { name: 'Gestor' },
      user: { id: rnd(16), name: 'Cofre do Gestor', displayName: 'Cofre do Gestor' },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { residentKey: 'required', requireResidentKey: true, userVerification: 'required' },
      timeout: 120000, attestation: 'none', extensions: { prf: { eval: { first: salt } } } } });
    const r = prfOut(cred);
    if (r.enabled === false) throw Object.assign(new Error('prf'), { code: 'prf' });
    return { id: new Uint8Array(cred.rawId), out: r.out };
  }
  async function pkGet(salt, ids) {
    const a = await navigator.credentials.get({ publicKey: { challenge: rnd(32), userVerification: 'required', timeout: 120000,
      allowCredentials: ids.map((id) => ({ type: 'public-key', id })), extensions: { prf: { eval: { first: salt } } } } });
    const r = prfOut(a);
    if (!r.out) throw Object.assign(new Error('prf'), { code: 'prf' });
    return { id: new Uint8Array(a.rawId), out: r.out };
  }

  let token = ls.get(TK), role = null, authed = false, justJoined = false, ia = null, principal = false;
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
    const h = { accept: 'application/json' }, usado = token;
    if (usado) h.authorization = 'Bearer ' + usado;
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
    if (r.status === 401 && usado && usado === token) {
      // a chave que esta aba conhece não vale mais. Antes de sair da conta: outra aba deste navegador trocou a chave? Uma
      // troca ficou pela metade (a resposta se perdeu)? Nos dois casos a nova assume e o pedido vai de novo
      if (!o.denovo && (chaveDeOutraAba() || (await adotaPendente()))) return api(path, { ...o, denovo: true });
      if (!o.noLogout) lostAuth();
    } else if (r.status === 401 && usado && token && usado !== token && !o.denovo) {
      // o pedido saiu com a chave antiga e a troca aconteceu no meio do caminho: vai de novo com a nova
      return api(path, { ...o, denovo: true });
    }
    if (!r.ok || (j && j.error)) {
      const er = (j && j.error) || {};
      throw new ApiError(er.code || 'server', er.message || 'Deu erro (' + r.status + ')', r.status, er.retryable || r.status >= 500 || r.status === 429);
    }
    return j || {};
  }
  // aviso curto na tela, no mesmo lugar dos avisos do app (o app guarda o dele dentro de um bloco, daqui não dá pra chamar)
  let avisaT = 0;
  const avisa = (t) => {
    try {
      const e = document.getElementById('toast');
      if (!e) { alert(t); return; }
      e.textContent = t; e.classList.add('on'); clearTimeout(avisaT); avisaT = setTimeout(() => e.classList.remove('on'), 3500);
    } catch { /* sem aviso */ }
  };
  // pedido = a pessoa tocou em "Sair deste aparelho". Sem ele, é o app saindo sozinho porque a chave foi recusada
  function lostAuth(pedido) {
    // Troca da chave ainda sem resposta: a chave nova só existe neste aparelho. Sair agora jogava fora a única cópia dela.
    // O app espera: o próximo pedido confere de novo qual das duas chaves vale (e a pendente recusada some em 2 minutos)
    if (pendente()) {
      if (pedido) adotaPendente().then((ok) => {
        if (ok) avisa('A troca da chave terminou agora. Guarde a chave nova antes de sair.');
        else if (!pendente()) lostAuth(true);
        else avisa('A troca da chave ainda não terminou. Abre o app com internet e tenta de novo.');
      });
      return;
    }
    const k = dkKey();
    token = null; V.dk = null;
    ls.del(TK); ls.del(PEND); ls.del(CK); ls.del('desatou-trava'); ls.set(SAIU, '1');
    let gone = false;
    const go = () => { if (!gone) { gone = true; location.reload(); } };
    const sai = fetch('/api/a/sair', { method: 'POST', credentials: 'same-origin', keepalive: true }).catch(() => null);
    // o que a pessoa contou no "cuidado" (web/cuidado.js) mora só neste aparelho: sai junto com a conta
    const conta = new Promise((r) => { try { const q = indexedDB.deleteDatabase('desatou-cuidado'); q.onsuccess = q.onerror = q.onblocked = () => r(); } catch { r(); } });
    Promise.all([idbDel(k), sai, conta]).then(go, go); setTimeout(go, 1500);
  }

  /* ---------- trocar a chave de acesso ----------
     A chave nova nasce aqui no aparelho e fica guardada como "pendente" antes de o pedido sair; o servidor recebe só o
     hash dela. Se a resposta se perder no caminho, na próxima abertura (ou no primeiro pedido recusado) o app confere
     qual das duas vale. Sem isso, uma troca que deu certo no servidor e falhou na volta deixava a pessoa de fora.
     O cofre, o cache e a trava deste aparelho são amarrados ao fim da chave: mudam junto.
     A pendente é a única cópia da chave nova até a troca fechar. Por isso ela só some em três casos: a troca fechou, o
     servidor disse não ao pedido, ou ela foi recusada e já passaram 2 minutos (antes disso o pedido ainda pode estar a
     caminho: internet ruim entrega atrasado). E enquanto ela existir, o app não sai da conta sozinho. */
  const PEND_ESPERA = 120000;
  // guardada como "chave.hora do pedido"
  function pendente() { const m = /^([A-Za-z0-9_-]{20,200})\.(\d{10,16})$/.exec(ls.get(PEND) || ''); return m ? { k: m[1], at: +m[2] } : null; }
  // Outra aba deste navegador trocou a chave: esta passa a usar a que ficou guardada. Sem isso, o primeiro pedido
  // recusado aqui tirava a conta do navegador inteiro, e a chave nova ia embora junto
  // quem guarda coisa no aparelho pelo nome da chave (web/cuidado.js) fica sabendo que ela mudou
  const avisaChave = () => { try { dispatchEvent(new Event('gw-chave')); } catch { /* segue */ } };
  function chaveDeOutraAba() {
    const g = ls.get(TK);
    if (!g || !token || g === token) return false;
    token = g; avisaChave(); return true;
  }
  addEventListener('storage', (e) => { if (e.key === TK && e.newValue && token && e.newValue !== token) { token = e.newValue; avisaChave(); } });
  /* O "Meu cuidado" (web/cuidado.js) guarda o que a pessoa contou só neste aparelho, numa gaveta com o nome tirado da chave
     de acesso (a chave que cifra em "k:<nome>", o conteúdo em "d:<nome>"), e na abertura apaga as gavetas que não são da
     conta. Sem levar a gaveta pro nome novo, trocar a chave apagava tudo o que a pessoa contou.
     Aqui ela é copiada, as duas partes juntas e só se o nome novo ainda estiver vazio (nunca passa por cima do que já foi
     gravado nele). A antiga fica: se a troca não fechar, é ela que vale, e o próprio cuidado apaga a que sobrar na abertura
     seguinte. Se a cópia não der certo, a aba que está com o cuidado aberto grava de novo (o ouvinte de "gw-chave" lá). */
  async function levaCuidado(velho, novo) {
    if (!velho || velho === novo || !window.indexedDB) return;
    try {
      const de = (await hexHash('desatou-cuidado:' + velho)).slice(0, 24), pra = (await hexHash('desatou-cuidado:' + novo)).slice(0, 24);
      // sem número de versão: abre o banco como estiver (se ainda não existe, nasce igual ao que o cuidado cria)
      const db = await new Promise((ok, no) => { const r = indexedDB.open('desatou-cuidado'); r.onupgradeneeded = () => r.result.createObjectStore('c'); r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => no(r.error || new Error('ocupado')); });
      try {
        if (!db.objectStoreNames.contains('c')) return;
        await new Promise((ok, no) => {
          const t = db.transaction('c', 'readwrite'), g = t.objectStore('c'), jaK = g.get('k:' + pra), jaD = g.get('d:' + pra);
          jaD.onsuccess = () => {
            if (jaK.result !== undefined || jaD.result !== undefined) return;
            for (const p of ['k:', 'd:']) { const q = g.get(p + de); q.onsuccess = () => { if (q.result !== undefined) g.put(q.result, p + pra); }; }
          };
          t.oncomplete = () => ok(); t.onerror = t.onabort = () => no(t.error || new Error('não gravou'));
        });
      } finally { db.close(); }
    } catch { /* se não der, vale o que estiver aberto na aba */ }
  }
  async function mudaChave(novo) {
    const velho = token, kv = 'dk:' + String(velho || '').slice(-10), kn = 'dk:' + novo.slice(-10);
    // A chave do cofre muda de etiqueta junto. Se o banco do navegador travar (acontece no iPhone), a troca não espera por
    // ele mais que 3 segundos: nesse caso o cofre abre depois com o Face ID ou com o código de recuperação
    const levou = await Promise.race([(async () => {
      let dk = V.dk;
      if (!dk && velho) dk = await idbGet(kv);
      if (!dk || kn === kv) return false;
      try { await idbSet(kn, dk); return true; } catch { return false; }
    })(), new Promise((ok) => setTimeout(() => ok(false), 3000))]);
    await Promise.race([levaCuidado(velho, novo), new Promise((ok) => setTimeout(ok, 3000))]);
    // a cópia dos dados e a trava deste aparelho mudam de etiqueta antes da chave; a pendente só sai depois que a chave nova
    // ficou guardada de verdade. Se o app morrer no meio, a pendente ainda está lá e a próxima abertura termina o serviço
    const fim = novo.slice(-10);
    for (const k of [CK, 'desatou-trava']) { try { const c = JSON.parse(ls.get(k) || 'null'); if (c && c.k) { c.k = fim; ls.set(k, JSON.stringify(c)); } } catch { /* segue */ } }
    token = novo;
    if (ls.set(TK, novo)) ls.del(PEND);
    if (levou) idbDel(kv);
    avisaChave();
  }
  // confere no servidor se a pendente já vale. Vale: assume. Recusada há mais de 2 minutos: o pedido não chegou, some
  async function adotaPendente() {
    const p = pendente();
    if (!p) return false;
    if (p.k === token) { ls.del(PEND); return false; }
    try {
      const r = await fetch('/api/me', { headers: { accept: 'application/json', authorization: 'Bearer ' + p.k }, credentials: 'same-origin', cache: 'no-store' });
      if (r.ok) { await mudaChave(p.k); return true; }
      if (r.status === 401 && Math.abs(Date.now() - p.at) > PEND_ESPERA) ls.del(PEND);
    } catch { /* sem internet: fica pra próxima */ }
    return false;
  }
  // duas trocas pedidas ao mesmo tempo viram uma só
  let trocando = null;
  function trocaChave() {
    if (!trocando) trocando = trocaUma().finally(() => { trocando = null; });
    return trocando;
  }
  async function trocaUma() {
    if (!token) throw new ApiError('auth', 'Entre na sua conta primeiro.', 0);
    chaveDeOutraAba();
    if (pendente()) {
      // uma troca anterior ficou sem resposta: antes de fazer outra, descobre se ela valeu (fazer outra por cima perderia a chave)
      if (await adotaPendente()) { try { await pegaMe(); } catch { /* segue */ } return true; }
      if (pendente()) throw new ApiError('andamento', 'A troca anterior ainda não terminou. Espera um minuto e tenta de novo.', 0, true);
    }
    const novo = b64u(rnd(32)), th = await hexHash(novo);
    if (!ls.set(PEND, novo + '.' + Date.now())) throw new ApiError('local', 'Este aparelho está sem espaço pra guardar a chave nova.', 0);
    try { await api('chave', { body: { th }, noLogout: true, denovo: true }); }
    catch (e) {
      // só um "não" claro do servidor (4xx) apaga a pendente. Sem resposta ou com erro do servidor, a troca pode ter valido:
      // a pendente fica guardada e o app confere qual das duas chaves vale no próximo pedido ou na próxima abertura
      const q = pendente();
      if (e.status >= 400 && e.status < 500 && q && q.k === novo) ls.del(PEND);
      throw e;
    }
    await mudaChave(novo);
    try { await pegaMe(); } catch { /* o cookie da chave nova entra na próxima abertura */ }
    return true;
  }
  // este aparelho pode trocar a chave? true, false, ou null quando não deu pra perguntar (sem internet)
  async function podeTrocar() {
    if (!token) return null;
    try { await pegaMe(); return principal; } catch { return null; }
  }

  /* ---------- dados: mesma cara do banco de dados do Claude ---------- */
  const store = { rev: null, state: undefined, cols: {}, fresh: false, cached: false };
  const subs = new Set();
  let pending = 0, refreshing = false, again = false, wseq = 0;

  async function loadCache() {
    if (!token) return;
    try {
      const c = JSON.parse(ls.get(CK) || 'null');
      if (!c || c.k !== token.slice(-10)) return;
      let o = c;
      if (c.enc) {
        if (!V.dk) V.dk = await idbGet(dkKey());
        if (!V.dk) return;
        o = await decObj(c.enc, 'cache');
      }
      store.rev = c.rev; store.state = o.state; store.cols = o.cols || {}; store.cached = true;
    } catch { /* cache estragado */ }
  }
  let saveT = 0;
  function saveCache() {
    clearTimeout(saveT);
    saveT = setTimeout(async () => {
      if (!token) return;
      const cols = { ...store.cols };
      if (cols.chat && cols.chat.length > 120) cols.chat = [...cols.chat].sort((a, b) => (a.at || 0) - (b.at || 0)).slice(-120);
      let rec;
      if (V.dk) { try { rec = { k: token.slice(-10), rev: store.rev, enc: await encObj({ state: store.state, cols }, 'cache'), at: Date.now() }; } catch { return; } }
      else if (vaultOn()) { ls.del(CK); return; }
      else rec = { k: token.slice(-10), rev: store.rev, state: store.state, cols, at: Date.now() };
      if (!ls.set(CK, JSON.stringify(rec))) ls.del(CK);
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
        const o = await openData(j);
        if (wseq !== seq || pending) { again = true; return; }
        if (!o) { showLocked(); return; }
        store.rev = j.rev; store.state = o.state; store.cols = o.cols || {};
        store.fresh = true; saveCache(); emitAll(false);
        if (vaultOn()) syncPushCfg();
      } else if (!store.fresh) { store.fresh = true; emitAll(false); }
    } catch (e) {
      if (!store.fresh && !store.cached && e.code === 'offline') { store.cached = true; store.state = store.state ?? null; emitAll(true); }
    } finally {
      refreshing = false;
      if (again && !pending) { again = false; setTimeout(refresh, 300); }
    }
  }

  let chain = Promise.resolve();
  function write(apply, path, method, body, ref) {
    apply();
    pending++; wseq++;
    saveCache();
    emitAll(!store.fresh);
    const run = chain.then(async () => {
      try {
        await vaultReady;
        let m = method, b = body;
        if (ref && method !== 'DELETE' && vaultOn()) {
          if (!V.dk) throw new ApiError('locked', 'O cofre está trancado neste aparelho.', 409);
          const plain = ref.col ? strip(colArr(ref.col).find((d) => d.id === ref.id)) : (store.state || {});
          b = { data: await encObj(plain, ref.col ? ref.col + '/' + ref.id : '/state') };
          m = 'PUT';
        }
        const r = await api(path, { method: m, body: b });
        store.rev = r && store.rev != null && r.rev === store.rev + 1 ? r.rev : null;
        if (ref && !ref.col && vaultOn()) syncPushCfg();
      } catch (e) {
        store.rev = null;
        if (e.code === 'locked') setTimeout(() => refresh(true), 200);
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
      set: (data) => write(() => { const a = colArr(col), i = a.findIndex((d) => d.id === id), d = { ...clone(data || {}), id }; if (i >= 0) a[i] = d; else a.push(d); }, path, 'PUT', { data: clone(data || {}) }, { col, id }),
      update: (patch) => write(() => { const a = colArr(col), i = a.findIndex((d) => d.id === id); if (i >= 0) a[i] = { ...a[i], ...clone(patch || {}), id }; else a.push({ ...clone(patch || {}), id }); }, path, 'PATCH', { patch: clone(patch || {}) }, { col, id }),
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
    set: (data) => write(() => { store.state = clone(data || {}); }, 'state', 'PUT', { data: clone(data || {}) }, { col: null }),
    update: (patch) => write(() => { store.state = { ...(store.state || {}), ...clone(patch || {}) }; }, 'state', 'PATCH', { patch: clone(patch || {}) }, { col: null }),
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

  /* ---------- conversa com o gestor: o modelo roda no servidor, as ferramentas rodam aqui no aparelho ---------- */
  const b64 = (blob) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = no; r.readAsDataURL(blob); });
  const sample = async (prompt, o = {}) => {
    const tools = (o.tools || []).map((t) => ({ name: t.name, description: t.description, input_schema: t.inputSchema || { type: 'object', properties: {} } }));
    const byName = Object.fromEntries((o.tools || []).map((t) => [t.name, t]));
    const first = [];
    for (const im of (o.images || []).slice(0, 2)) first.push({ type: 'image', source: { type: 'base64', media_type: im.type || 'image/jpeg', data: await b64(im) } });
    first.push({ type: 'text', text: String(prompt) });
    const msgs = [{ role: 'user', content: first }];
    window.GW_CUSTO = 0; // quanto esta pergunta custou (só a conta principal recebe)
    for (let round = 0; round < 6; round++) {
      let r;
      try { r = await api('ai/chat', { body: { messages: msgs, tools } }); }
      catch (e) { throw Object.assign(new Error(e.message), { code: e.code === 'limit' ? 'rate_limited' : e.code, text: e.code === 'no_key' || e.code === 'limit' || e.code === 'ia_erro' ? e.message : undefined }); }
      if (+r.custo > 0) window.GW_CUSTO += +r.custo;
      const blocks = r.content || [];
      const text = blocks.filter((b) => b.type === 'text').map((b) => b.text).join('\n').trim();
      const uses = blocks.filter((b) => b.type === 'tool_use');
      if (!uses.length || r.stop_reason !== 'tool_use') { if (o.onText && text) o.onText({ text }); return { text, cara: r.cara || '' }; }
      msgs.push({ role: 'assistant', content: blocks });
      const results = [];
      for (const u of uses) {
        let out;
        try { const t = byName[u.name]; out = t ? await t.execute(u.input || {}) : { erro: 'ferramenta desconhecida' }; }
        catch (e) { out = { erro: String((e && e.message) || e).slice(0, 200) }; }
        results.push({ type: 'tool_result', tool_use_id: u.id, content: JSON.stringify(out).slice(0, 60000) });
      }
      msgs.push({ role: 'user', content: results });
    }
    return { text: 'Me perdi aqui. Pergunta de novo de um jeito mais simples?' };
  };

  /* ---------- ditado: grava, transcreve no servidor e devolve o texto ---------- */
  async function toWav(blob) {
    try {
      const C = window.AudioContext || window.webkitAudioContext, ctx = new C(), buf = await ctx.decodeAudioData(await blob.arrayBuffer()); if (ctx.close) ctx.close();
      const off = new OfflineAudioContext(1, Math.max(1, Math.ceil(buf.duration * 16000)), 16000), src = off.createBufferSource(); src.buffer = buf; src.connect(off.destination); src.start();
      const d = (await off.startRendering()).getChannelData(0), b = new ArrayBuffer(44 + d.length * 2), v = new DataView(b), w = (o, t) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
      w(0, 'RIFF'); v.setUint32(4, 36 + d.length * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 16000, true); v.setUint32(28, 32000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, d.length * 2, true);
      for (let i = 0; i < d.length; i++) { const x = Math.max(-1, Math.min(1, d[i])); v.setInt16(44 + i * 2, x < 0 ? x * 32768 : x * 32767, true); }
      return new Blob([b], { type: 'audio/wav' });
    } catch { return new Blob([blob], { type: (blob.type || 'audio/mp4').split(';')[0] }); }
  }
  const dictation = (() => {
    let fin = () => {}, sta = () => {}, R = null;
    const stop = async () => {
      if (!R) return; const r = R; R = null; clearTimeout(r.t);
      await new Promise((ok) => { r.rec.onstop = ok; try { r.rec.stop(); } catch { ok(); } });
      r.stream.getTracks().forEach((t) => t.stop()); sta({ state: 'idle' });
      try { const j = await api('ai/transcribe', { body: await toWav(new Blob(r.chunks, { type: r.rec.mimeType || 'audio/mp4' })) }); if (j.text) fin({ text: j.text }); } catch { /* sem texto */ }
    };
    return {
      onFinal: (f) => { fin = f; }, onState: (f) => { sta = f; },
      start: async () => {
        if (!navigator.mediaDevices || !window.MediaRecorder) throw Object.assign(new Error('sem microfone'), { code: 'unsupported' });
        let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } }); } catch { throw Object.assign(new Error('sem permissão'), { code: 'not_granted' }); }
        const rec = new MediaRecorder(stream), chunks = []; rec.ondataavailable = (e) => e.data && e.data.size && chunks.push(e.data);
        R = { rec, stream, chunks, t: setTimeout(stop, 90000) }; rec.start(250); sta({ state: 'listening' });
      },
      stop,
    };
  })();

  window.claude = {
    use: async (name) => {
      if (name === 'dictation') { await authP; return navigator.mediaDevices && window.MediaRecorder ? dictation : null; }
      if (name === 'sample') { await authP; return sample; }
      if (name === 'db') { await authP; return db; }
      if (name === 'mcp') { await authP; return mcp; }
      if (name === 'assets') { await authP; return assets; }
      return null;
    },
    authed: () => authed,
    whenAuthed,
    web: {
      api, refresh: () => refresh(true), role: () => role, ia: () => ia, token: () => token, fresh: () => store.fresh,
      chave: { pode: () => podeTrocar(), trocar: () => trocaChave() },
      isIOS, isStandalone, isNative, semAviso, justJoined: () => justJoined,
      logout: () => lostAuth(true),
      vault: { open: () => openVault(), status: () => ({ on: vaultOn(), open: !!V.dk, supported: pkOk(), since: V.meta && V.meta.at }) },
      trava: { status: () => trStatus(), disponivel: () => trDisp(), ligar: () => trLigar(), desligar: () => trDesligar(), agora: () => trMostra() },
      exportData, importData,
    },
  };

  /* ---------- entrada ---------- */
  const CSS = `
.gw-ov{position:fixed;inset:0;z-index:2147483000;background:#000;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;overflow:auto;-webkit-overflow-scrolling:touch;padding:calc(env(safe-area-inset-top) + 28px) 24px calc(env(safe-area-inset-bottom) + 28px);font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;-webkit-font-smoothing:antialiased}
.gw-box{width:100%;max-width:400px;margin:auto 0;flex-shrink:0;display:flex;flex-direction:column;align-items:stretch;animation:gwIn .5s ease both}
  .gw-box>*{flex-shrink:0}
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
  const VCSS = `
.gw-lk{display:block;width:64px;height:64px;margin:0 auto 22px;color:#9dffb0;filter:drop-shadow(0 0 18px rgba(125,255,106,.35))}
.gw-code{margin:6px 0 4px;padding:18px 14px;border-radius:20px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);font:600 19px/1.55 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.04em;text-align:center;word-spacing:.2em;user-select:all;-webkit-user-select:all}
.gw-sec{background:rgba(255,255,255,.12);color:#fff}
.gw-ov:focus{outline:none}
.gw-tr{z-index:2147483600}
.gw-capa{display:flex;align-items:center;justify-content:center;background:#09090d;padding:0}
.gw-capa .gw-lk{margin:0;color:#ceb7ff;filter:none}
.gw-tk .gw-colar{position:absolute;top:13px;right:14px;z-index:1;height:32px;padding:0 15px;border:0;border-radius:999px;background:rgba(255,255,255,.22);color:#fff;font:600 14px/32px Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:transform .12s ease-out}
.gw-tk .gw-colar:active{transform:scale(.96)} .gw-tk .gw-colar[hidden]{display:none}
.gw-cv .gw-code{margin:10px 0 12px;font-size:26px;letter-spacing:.18em} .gw-cv .gw-btn{height:48px;margin-top:14px}`;

  let ov = null, cssOn = false;
  function ensureCss() { if (cssOn) return; cssOn = true; const st = document.createElement('style'); st.textContent = CSS + VCSS; document.head.appendChild(st); }
  function showAuth() {
    if (ov) return;
    ensureCss();
    ov = document.createElement('div');
    ov.className = 'gw-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Entrar na Desatou');
    const inv = cvGuardado();
    const install = isIOS() && !isStandalone();
    const cvCard = inv ? `<div class="gw-card gw-cv"><b>Seu código de convite</b><div class="gw-code" id="gwCv">${inv}</div><p>Quando abrir pelo ícone, ele já deve estar lá. Se não estiver, toque em Colar.</p><button class="gw-btn gw-sec" id="gwCopy" type="button">Copiar o código</button></div>` : '';
    const share = '<svg class="gw-sh" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5M5 11v8.5A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V11"/></svg>';
    ov.innerHTML = `<div class="gw-box"><div class="gw-top"><img src="/marca/nome.svg" alt="Desatou"><span class="gw-beta">Beta</span></div>
<div id="gwInstall"${install ? '' : ' hidden'}><div class="gw-card"><b>Primeiro, instale no iPhone</b><ol><li>Toque em Compartilhar ${share} aqui embaixo no Safari.</li><li>Escolha <b style="display:inline">Adicionar à Tela de Início</b>.</li><li>Abra a Desatou pelo ícone novo e entre por lá.</li></ol>${semAviso() ? '' : '<p style="margin-top:10px">É pelo ícone que as notificações funcionam.</p>'}</div>${cvCard}<button class="gw-link" id="gwGo" type="button">Continuar no navegador mesmo assim</button></div>
<div id="gwForms"${install ? ' hidden' : ''}>
<form id="gwNew"><div class="gw-tk"><span class="gw-tkl"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" aria-hidden="true"><path d="M11.99 7.55C11.21 3.8 9.98 2 7.93 2c-3.65 0-3.08 5.55 1.03 5.55m3.03 0C12.77 3.8 14 2 16.05 2c3.65 0 3.08 5.55-1.03 5.55"/><path d="M4.34 12.76h15.32v5.49q0 3.28-3.28 3.28H7.62q-3.28 0-3.28-3.28Z" fill="currentColor" fill-opacity=".2"/><path d="M4.74 7.55h14.52q2.31 0 2.31 2.3v.61q0 2.3-2.31 2.3H4.74q-2.31 0-2.31-2.3v-.61q0-2.3 2.31-2.3Z" fill="currentColor" fill-opacity=".32"/><path d="M12 7.55v13.64"/></svg>Convite pessoal</span><button class="gw-colar" id="gwPaste" type="button"${inv ? ' hidden' : ''}>Colar</button><label for="gwInv"><span class="gw-vh">Código do convite</span><input class="gw-in" id="gwInv" name="convite" autocomplete="off" autocapitalize="characters" spellcheck="false" inputmode="text" placeholder="Seu código" value="${inv}"></label><div class="gw-perf"></div><div class="gw-foot"><span>Beta</span><i class="gw-bar" aria-hidden="true"></i></div></div><div class="gw-hi"><h1>Oi! Vamos começar?</h1><p>Seu convite dá acesso à versão de teste da Desatou.</p></div><button class="gw-btn" id="gwNewB">Criar meu acesso</button></form>
<form id="gwKey" hidden><div class="gw-tk"><span class="gw-tkl"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" aria-hidden="true"><path d="M8.05 11.28A6.87 6.87 0 1 1 12.72 16l-1.78 1.78H8.47v2.46l-1.29 1.29H2.49v-4.69Z" fill="currentColor" fill-opacity=".24"/><circle cx="16.17" cy="7.81" r="1.73" stroke="none" fill="currentColor"/></svg>Chave de acesso</span><label for="gwTok"><span class="gw-vh">Sua chave de acesso</span><textarea class="gw-in" id="gwTok" rows="3" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Cole a chave aqui"></textarea></label><div class="gw-perf"></div><div class="gw-foot"><span>Só sua</span><i class="gw-bar" aria-hidden="true"></i></div></div><div class="gw-hi"><h1>Oi de novo.</h1><p>Use a sua chave de acesso pra voltar à sua conta.</p></div><button class="gw-btn" id="gwKeyB">Entrar</button></form>
<button class="gw-link" id="gwHave" type="button">Já tenho uma chave de acesso</button>
<p class="gw-err" id="gwErr" role="alert"></p></div>
<p class="gw-fine">Leitura do banco só com a sua permissão. O app não faz Pix, pagamento nem transferência. No teste, quem te convidou vê se você entrou, o que já ligou e quanto usa o app, nunca os seus dados.</p></div>`;
    document.body.appendChild(ov);
    const $ = (id) => ov.querySelector('#' + id), err = (t) => { $('gwErr').textContent = t || ''; };
    $('gwGo').onclick = () => { $('gwInstall').hidden = true; $('gwForms').hidden = false; };
    $('gwHave').onclick = () => { const k = $('gwKey'); k.hidden = !k.hidden; $('gwNew').hidden = !k.hidden; $('gwHave').textContent = k.hidden ? 'Já tenho uma chave de acesso' : 'Usar um convite'; err(''); };
    const fld = $('gwInv'), cola = $('gwPaste');
    if ($('gwCopy')) $('gwCopy').onclick = async () => {
      try { await navigator.clipboard.writeText(inv); $('gwCopy').textContent = 'Código copiado'; }
      catch { $('gwCopy').textContent = 'Toque e segure o código pra copiar'; }
    };
    // aceita a mensagem inteira ou o link colados no campo e deixa só o código
    fld.addEventListener('input', () => {
      const v = fld.value, c = /[^A-Za-z0-9]/.test(v) || v.length > 12 ? (cvDoTexto(v) || cvNorm(v)) : v;
      if (c !== v) fld.value = c;
      cola.hidden = !!fld.value;
    });
    cola.onclick = async () => {
      err('');
      let t = '';
      try { t = await navigator.clipboard.readText(); } catch { fld.focus(); err('Toque no campo e cole o código que veio na mensagem do convite.'); return; }
      const c = cvDoTexto(t) || (cvNorm(t).length === 6 ? cvNorm(t) : '');
      if (c) { fld.value = c; cola.hidden = true; } else err('Não achei um código no que você copiou. Copie a mensagem do convite e toque em Colar de novo.');
    };
    $('gwNew').onsubmit = async (e) => {
      e.preventDefault(); err('');
      // sem código, quem decide é o servidor: a primeira conta de um app novo entra sem convite
      const code = cvNorm(fld.value), curto = code.length < 6;
      const b = $('gwNewB'); b.disabled = true; b.textContent = 'Criando…';
      try {
        const j = await api('register', { body: { invite: code }, noLogout: true });
        token = j.token; ls.set(TK, token); ls.del(SAIU); cvLimpa(); justJoined = true;
        done(j.role);
      } catch (x) {
        err(x.status === 429 ? x.message
          : x.code === 'invite_used' ? 'Esse convite já foi usado. Se foi você que entrou antes, toque em "Já tenho uma chave de acesso" e cole a chave de Meu perfil › Chave de acesso. Se não, peça um convite novo.'
          : x.code === 'invite' && curto ? 'Digite o código do convite: são 6 letras e números, no fim da mensagem que você recebeu.'
          : x.code === 'invite' ? 'Não achei esse convite. Confere as 6 letras e números que vieram na mensagem.'
          : x.code === 'offline' ? 'Sem internet agora. Tenta de novo.' : 'Não deu pra criar agora. Tenta de novo.');
        b.disabled = false; b.textContent = 'Criar meu acesso';
        if (curto && x.code === 'invite') fld.focus();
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
        ls.set(TK, token); ls.del(SAIU); cvLimpa();
        done(j.role);
      } catch (x) {
        token = null;
        err(x.status === 429 ? x.message : x.code === 'bad_token' ? 'Não achei essa chave. Confere se copiou inteira.' : 'Não deu pra entrar agora. Tenta de novo.');
        b.disabled = false; b.textContent = 'Entrar';
      }
    };
  }
  function done(r) {
    if (ov) { ov.style.transition = 'opacity .35s'; ov.style.opacity = '0'; const o = ov; setTimeout(() => o.remove(), 380); ov = null; }
    becomeAuthed(r);
    loadVault().then(() => refresh(true)).then(() => setTimeout(askCofre, 4000));
  }

  /* ---------- cofre: aviso do banco, ligar, destrancar, desligar ---------- */
  async function loadVault() {
    try { V.meta = (await api('vault', { noLogout: true })).vault || null; } catch { /* sem internet: fica como estava */ }
    if (vaultOn() && !V.dk) V.dk = await idbGet(dkKey());
    if (V.meta === null && V.dk) { V.dk = null; idbDel(dkKey()); saveCache(); }
    vaultReadyResolve();
  }
  // o servidor só recebe o mínimo pro aviso do banco: tom, tetos e as palavras do "gasto em cuidado" embaralhadas
  async function syncPushCfg() {
    if (!vaultOn() || !V.dk) return;
    const st = store.state || {};
    const words = norm(st.cuidado && st.cuidado.busca).split(/[^A-Z0-9]+/).filter((w) => w.length >= 2).slice(0, 8);
    const cuidH = await Promise.all(words.map((w) => hexHash(V.meta.salt + ':' + w)));
    const budgets = {};
    for (const [k, v] of Object.entries(st.budgets || {})) if (/^[a-z]{2,16}$/.test(k) && Number.isFinite(+v)) budgets[k] = +v;
    const z = st.zero && st.zero.on ? { on: true, desde: st.zero.desde, at: +st.zero.at || 0 } : null;
    const c = st.cuidado || {}, cuidK = Array.isArray(c.h) ? c.h.filter((h) => /^[0-9a-f]{64}$/.test(h)).slice(0, 60) : [];
    // a próxima revisão das assinaturas: só a data (a mesma conta do proxRev, no src/alerts.js)
    const u = String(st.assinRev || '').split('-').map(Number), rev = u.length === 3 && u.every(Boolean) && Object.values(st.assin || {}).some((x) => x && x.r === 'usa') ? new Date(Date.UTC(u[0], u[1] + 2, Math.min(u[2], new Date(Date.UTC(u[0], u[1] + 3, 0)).getUTCDate()))).toISOString().slice(0, 10) : null;
    const cfg = { tom: st.perfil && st.perfil.tom, budgets, cuidH, ...(cuidK.length && c.s ? { cuidK, cuidS: c.s } : {}), zero: z, ...(rev ? { rev } : {}) };
    const s = JSON.stringify(cfg);
    if (s === V.push) return;
    V.push = s;
    try { await api('pushcfg', { method: 'PUT', body: { cfg } }); } catch { V.push = null; }
  }
  async function idle() { for (let i = 0; i < 120 && (pending || refreshing); i++) await new Promise((r) => setTimeout(r, 150)); await chain; }
  const canon = (o) => JSON.stringify(o, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v).sort().reduce((a, x) => ((a[x] = v[x]), a), {}) : v));
  const byId = (cols) => { const o = {}; for (const [c, a] of Object.entries(cols || {})) if ((a || []).length) o[c] = [...a].sort((x, y) => (x.id < y.id ? -1 : x.id > y.id ? 1 : 0)); return o; };
  const sameData = (a, b) => canon({ s: a.state ?? null, c: byId(a.cols) }) === canon({ s: b.state ?? null, c: byId(b.cols) });
  const anyEnc = (j) => isEnv(j.state) || Object.values(j.cols || {}).some((a) => (a || []).some(isEnv));
  function setStore(j, o) { store.rev = j.rev; store.state = o.state; store.cols = o.cols || {}; store.fresh = true; saveCache(); emitAll(false); }

  // a chave dos dados nasce aqui; fica guardada neste aparelho e embrulhada pelo código de recuperação
  // (e pela chave de acesso com Face ID, quando o aparelho deixa)
  async function vaultKeys(salt, cred, out) {
    const dk0 = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
    const rc = rcMake(), wraps = [], pk = !!(cred && out);
    if (pk) { wraps.push({ t: 'pk', cred: b64u(cred), ...(await wrapDk(dk0, await kekFrom(out, 'kek-pk'))) }); out.fill(0); }
    wraps.push({ t: 'rc', ...(await wrapDk(dk0, await kekFrom(rc.bytes, 'kek-rc'))) });
    const raw = new Uint8Array(await crypto.subtle.exportKey('raw', dk0));
    const dk = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
    raw.fill(0); rc.bytes.fill(0);
    return { dk, rc: rc.text, pk, vault: { v: 1, salt: b64u(salt), wraps } };
  }
  const cofreOk = () => !!(window.crypto && crypto.subtle && window.indexedDB);
  // no app do iPhone, o Face ID no cofre só funciona depois da conta de desenvolvedor da Apple (domínio associado); até lá, só o código
  // e antes do iOS 18 a chave de acesso não entrega o segredo que abre o cofre (o PRF): vai direto pro código, sem pedir o rosto à toa
  const pkUsa = () => pkOk() && !isNative() && !iosAntes(1800);
  const temPk = () => !!(V.meta && (V.meta.wraps || []).some((w) => w.t === 'pk'));
  async function vaultActivate(k) {
    for (let tent = 0; ; tent++) {
      await idle();
      const j = await api('data');
      if (anyEnc(j)) throw new ApiError('exists', 'O cofre já está ligado.', 409);
      const plain = { state: j.state == null ? null : j.state, cols: j.cols || {} };
      const b = { vault: k.vault, cols: {} };
      if (plain.state != null) b.state = await encObj(plain.state, '/state', k.dk);
      for (const [col, arr] of Object.entries(plain.cols)) b.cols[col] = await Promise.all(arr.map(async (d) => ({ ...(await encObj(strip(d), col + '/' + d.id, k.dk)), id: d.id })));
      try { await api('vault/on', { body: b }); } catch (e) { if (e.code === 'changed' && tent < 2) continue; throw e; }
      // confere: o que voltou do servidor abre com a chave nova e é igual ao que saiu; se não, desfaz
      const j2 = await api('data');
      const o2 = await openData(j2, k.dk);
      if (!o2 || !sameData(o2, plain)) {
        await api('vault/off', { body: { state: plain.state, cols: plain.cols } }).catch(() => null);
        throw new ApiError('verify', 'Deu um problema na conferência e eu desfiz tudo.', 0);
      }
      V.meta = (await api('vault')).vault; V.dk = k.dk; V.push = null;
      await idbSet(dkKey(), k.dk);
      setStore(j2, o2); syncPushCfg();
      return true;
    }
  }
  async function vaultUnlock(kind, input) {
    const v = V.meta || (V.meta = (await api('vault')).vault || null);
    if (!v) { await refresh(true); return true; }
    let dk = null;
    if (kind === 'pk') {
      const pks = v.wraps.filter((w) => w.t === 'pk');
      const r = await pkGet(unb64u(v.salt), pks.map((w) => unb64u(w.cred)));
      const kek = await kekFrom(r.out, 'kek-pk'); r.out.fill(0);
      const id = b64u(r.id);
      for (const w of [...pks.filter((x) => x.cred === id), ...pks.filter((x) => x.cred !== id)]) { try { dk = await unwrapDk(w, kek); break; } catch { /* outra chave */ } }
    } else {
      const bytes = rcParse(input);
      if (!bytes) throw new ApiError('rc_format', 'Esse código está incompleto. São 32 letras e números.', 0);
      const kek = await kekFrom(bytes, 'kek-rc'); bytes.fill(0);
      for (const w of v.wraps.filter((x) => x.t === 'rc')) { try { dk = await unwrapDk(w, kek); break; } catch { /* não é esse */ } }
    }
    if (!dk) throw new ApiError('wrong', 'Essa chave não abre o cofre.', 0);
    const j = await api('data');
    const o = await openData(j, dk);
    if (!o) throw new ApiError('wrong', 'Essa chave não abre o cofre.', 0);
    V.dk = dk; await idbSet(dkKey(), dk);
    setStore(j, o); V.push = null; syncPushCfg();
    return true;
  }
  async function vaultDeactivate() {
    for (let tent = 0; ; tent++) {
      await idle();
      const j = await api('data');
      const o = await openData(j);
      if (!o) throw new ApiError('locked', 'Destranque o cofre primeiro.', 409);
      try { await api('vault/off', { body: { state: o.state, cols: o.cols } }); } catch (e) { if (e.code === 'changed' && tent < 2) continue; throw e; }
      const k = dkKey();
      V.meta = null; V.dk = null; V.push = null;
      await idbDel(k);
      const j2 = await api('data');
      setStore(j2, { state: j2.state == null ? null : j2.state, cols: j2.cols || {} });
      return true;
    }
  }
  // cópia dos dados: sai aberta pra pessoa; ao trazer uma cópia, tranca antes de mandar
  async function exportData() {
    const j = await api('export');
    if (!anyEnc(j)) return j;
    const o = await openData(j);
    if (!o) throw new ApiError('locked', 'Destranque o cofre primeiro.', 409);
    return { ...j, state: o.state, cols: o.cols };
  }
  async function importData(j) {
    await vaultReady;
    if (!vaultOn()) return api('import', { body: j });
    if (!V.dk) throw new ApiError('locked', 'Destranque o cofre primeiro.', 409);
    await idle();
    const b = { version: j.version, assets: j.assets, cols: {} };
    if (j.state && typeof j.state === 'object') b.state = await encObj({ ...(store.state || {}), ...j.state }, '/state');
    for (const [col, arr] of Object.entries(j.cols || {})) {
      if (!Array.isArray(arr)) continue;
      b.cols[col] = await Promise.all(arr.filter((d) => d && d.id).map(async (d) => ({ ...(await encObj(strip(d), col + '/' + String(d.id))), id: String(d.id) })));
    }
    const r = await api('import', { body: b });
    await refresh(true);
    return r;
  }

  /* telas do cofre */
  const LOCK = '<svg class="gw-lk" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/><path d="M12 14.5v2.5"/></svg>';
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function vaultOv(html, label) {
    ensureCss();
    if (!V.ui) {
      V.ui = document.createElement('div'); V.ui.className = 'gw-ov';
      V.ui.setAttribute('role', 'dialog'); V.ui.setAttribute('aria-modal', 'true');
      document.body.appendChild(V.ui);
    }
    V.ui.setAttribute('aria-label', label || 'Cofre');
    V.ui.innerHTML = `<div class="gw-box">${html}</div>`;
    V.ui.setAttribute('tabindex', '-1');
    setTimeout(() => { try { if (V.ui) V.ui.focus({ preventScroll: true }); } catch { /* ok */ } }, 50);
    return (id) => V.ui.querySelector('#' + id);
  }
  function vaultClose() { if (!V.ui) return; const o = V.ui; V.ui = null; V.locked = false; o.style.transition = 'opacity .3s'; o.style.opacity = '0'; setTimeout(() => o.remove(), 320); }
  const pkErr = (e) => (e && e.code === 'prf' ? `Este aparelho não deixa usar ${FID(1)} no cofre. Dá pra usar só o código de recuperação.`
    : e && e.name === 'NotAllowedError' ? 'Cancelado. Quando quiser, é só tentar de novo.'
    : e && e.name === 'InvalidStateError' ? 'Esse aparelho já tem uma chave do cofre. Tenta de novo.'
    : e && e.code === 'offline' ? 'Sem internet agora. Tenta de novo.'
    : (e && e.message) || 'Não deu certo agora. Tenta de novo.');
  const OUTSIDE = '<div class="gw-card"><b>Fica de fora, por enquanto</b><p>A conexão com o banco, porque o servidor precisa dela pra te avisar das movimentações, e as fotos dos sonhos.</p></div>';

  function openVault() {
    if (vaultOn() && !V.dk) { showLocked(); return; }
    if (vaultOn()) {
      const since = V.meta.at ? new Date(V.meta.at).toLocaleDateString('pt-BR') : '';
      const $ = vaultOv(`${LOCK}<h1>Cofre ligado</h1><p class="gw-sub">${since ? 'Desde ' + esc(since) + '. ' : ''}Seus dados saem deste aparelho trancados. No servidor, só ficam embaralhados.</p>${OUTSIDE}
<button class="gw-btn" id="vgClose">Fechar</button><button class="gw-link" id="vgOff">Desligar o cofre</button><p class="gw-err" id="vgErr" role="alert"></p>`);
      $('vgClose').onclick = vaultClose;
      $('vgOff').onclick = async (e) => {
        const b = e.currentTarget;
        if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Toque de novo: seus dados voltam a ficar abertos no servidor'; return; }
        b.disabled = true; b.textContent = 'Desligando…';
        try { await vaultDeactivate(); vaultDone('Cofre desligado', 'Seus dados voltaram a ficar abertos no servidor. Dá pra ligar de novo quando quiser.'); }
        catch (x) { $('vgErr').textContent = pkErr(x); b.disabled = false; b.dataset.sure = ''; b.textContent = 'Desligar o cofre'; }
      };
      return;
    }
    vaultOffer({ auto: false });
  }
  const CX = 'gestor-cofre-depois';
  function vaultOffer(o) {
    const pk = pkUsa(), pode = cofreOk();
    const $ = vaultOv(`${LOCK}<h1>Tranque seus dados</h1><p class="gw-sub">Dívidas, agenda, sonhos, extratos, conversas, foto do perfil e configurações passam a sair do seu celular trancados. No servidor fica tudo embaralhado: nem quem faz o app consegue ler.</p>
<div class="gw-card"><b>Como funciona</b><ol><li>Seu celular cria uma chave que só existe com você.</li><li>Neste celular, o cofre abre sozinho.${pk ? ` Num celular novo, ${FID(1)} abre também.` : ''}</li><li>Você ganha um código de recuperação. Guarde bem: num celular novo, ele abre seus dados${pk ? ` se ${FID(1)} não der` : ''}. Sem ele, ninguém abre, nem a gente.</li></ol></div>${OUTSIDE}
<button class="gw-btn" id="vgOn"${pode ? '' : ' disabled'}>Trancar meus dados</button><button class="gw-link" id="vgNoPk" hidden>Trancar sem ${FID()}</button><button class="gw-link" id="vgX">${o.auto ? 'Agora não' : 'Fechar'}</button>
<p class="gw-err" id="vgErr" role="alert">${pode ? '' : 'Esse navegador não consegue trancar os dados. Atualize o celular e abra pelo Safari.'}</p>`, 'Cofre');
    $('vgX').onclick = () => { if (o.auto) ls.set(CX, String(Date.now() + 864e5)); vaultClose(); };
    const semPk = async (b) => { b.disabled = true; try { vaultCode(await vaultKeys(rnd(32), null, null)); } catch (x) { $('vgErr').textContent = pkErr(x); b.disabled = false; } };
    $('vgNoPk').onclick = (e) => semPk(e.currentTarget);
    $('vgOn').onclick = async (e) => {
      const b = e.currentTarget, salt = rnd(32);
      b.disabled = true; b.textContent = 'Criando a chave…'; $('vgErr').textContent = '';
      if (!pk) { await semPk(b); return; }
      let r;
      try { r = await pkCreate(salt); }
      catch (x) {
        // cancelou ou o aparelho não deixou usar a chave de acesso: dá pra tentar de novo ou trancar só com o código
        $('vgErr').textContent = pkErr(x); $('vgNoPk').hidden = false;
        b.disabled = false; b.textContent = `Tentar com ${FID()} de novo`; return;
      }
      if (r.out) { vaultCode(await vaultKeys(salt, r.id, r.out)); return; }
      // alguns aparelhos só entregam o cadeado num segundo toque
      const $2 = vaultOv(`${LOCK}<h1>Falta um toque</h1><p class="gw-sub">A chave foi criada. Agora confirme com ${FID(1)} pra fazer o cadeado.</p>
<button class="gw-btn" id="vgConf">Confirmar com ${FID()}</button><button class="gw-link" id="vgNoPk2">Trancar sem ${FID()}</button><button class="gw-link" id="vgX2">Cancelar</button><p class="gw-err" id="vgErr2" role="alert"></p>`);
      $2('vgX2').onclick = vaultClose;
      $2('vgNoPk2').onclick = async (ev) => { ev.currentTarget.disabled = true; vaultCode(await vaultKeys(rnd(32), null, null)); };
      $2('vgConf').onclick = async (ev) => {
        const b2 = ev.currentTarget; b2.disabled = true; $2('vgErr2').textContent = '';
        try { const r2 = await pkGet(salt, [r.id]); vaultCode(await vaultKeys(salt, r.id, r2.out)); }
        catch (x) { $2('vgErr2').textContent = pkErr(x); b2.disabled = false; }
      };
    };
  }
  // todo mundo é convidado a trancar: uma vez por abertura, quando o app está parado no Início; "Agora não" espera um dia
  // (#tour: o tour pelo app, na fila ou rodando; o convite vem depois dele, com o cofre já explicado. web/tour.js)
  let cofreAsked = false;
  function askCofre(n = 0) {
    if (cofreAsked || !authed || !token || V.meta !== null || !cofreOk()) return;
    if ((+ls.get(CX) || 0) > Date.now()) return;
    const sh = document.getElementById('sheet');
    const busy = !document.body || V.ui || V.locked || document.hidden || !store.fresh || document.body.classList.contains('onb') || (sh && sh.classList.contains('on'))
      || document.querySelector('.gw-ov,.ds-abre,#nvv:not([hidden]),#vDitoF,#t3:not([hidden]),#cqv:not([hidden]),#tour');
    if (busy) { if (n < 400) setTimeout(() => askCofre(n + 1), 3000); return; }
    cofreAsked = true; vaultOffer({ auto: true });
  }
  function vaultCode(k) {
    const share = typeof navigator.share === 'function';
    const $ = vaultOv(`${LOCK}<h1>Código de recuperação</h1><p class="gw-sub">${k.pk ? `Num celular novo, ${FID(1)} abre o cofre. Se não der, é com este código.` : 'Neste celular o cofre abre sozinho. Num celular novo, só este código abre.'} Guarde fora do app: nas Notas, num gerenciador de senhas ou num papel.</p>
<div class="gw-code" id="vgCode">${esc(k.rc)}</div>
<button class="gw-btn" id="vgCopy">Copiar o código</button><button class="gw-btn gw-sec" id="vgShare">${share ? 'Salvar ou mandar pra mim' : 'Baixar em arquivo'}</button><button class="gw-btn gw-sec" id="vgSaved" disabled>Já guardei, pode trancar</button>
<p class="gw-err" id="vgErr" role="alert"></p><p class="gw-fine">Sem ${k.pk ? `${FID(1)}, sem ` : ''}este celular e sem esse código, ninguém consegue abrir seus dados. Nem a gente.</p>`, 'Código de recuperação');
    const saved = $('vgSaved');
    setTimeout(() => { if (saved) saved.disabled = false; }, 6000);
    $('vgCopy').onclick = async (e) => {
      const btn = e.currentTarget;
      let ok = false;
      try { await navigator.clipboard.writeText(k.rc); ok = true; } catch { /* sem permissão */ }
      btn.textContent = ok ? 'Copiado' : 'Copie à mão, segurando o código';
      saved.disabled = false;
    };
    const texto = 'Código de recuperação do cofre da Desatou:\n' + k.rc + '\n\nGuarde em segurança. Sem ele, ninguém abre seus dados num celular novo.';
    $('vgShare').onclick = async (e) => {
      const btn = e.currentTarget;
      if (share) { try { await navigator.share({ title: 'Código do cofre da Desatou', text: texto }); btn.textContent = 'Salvo'; saved.disabled = false; } catch { /* desistiu */ } return; }
      try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([texto], { type: 'text/plain' })); a.download = 'codigo-cofre-desatou.txt'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); btn.textContent = 'Baixado'; } catch { btn.textContent = 'Copie à mão, segurando o código'; }
      saved.disabled = false;
    };
    saved.onclick = async () => {
      saved.disabled = true; $('vgCopy').disabled = true;
      vaultOv(`${LOCK}<h1>Trancando…</h1><p class="gw-sub">Não feche o app. Leva só uns segundos.</p>`, 'Trancando');
      try { await vaultActivate(k); vaultDone('Cofre ligado', k.pk ? `Seus dados agora saem do celular trancados. Neste celular ele abre sozinho; num celular novo, use ${FID(1)} ou o código.` : 'Seus dados agora saem do celular trancados. Neste celular ele abre sozinho; num celular novo, use o código de recuperação.'); }
      catch (x) {
        const $e = vaultOv(`${LOCK}<h1>Não trancou</h1><p class="gw-sub">${esc(pkErr(x))} Seus dados continuam como estavam.</p><button class="gw-btn" id="vgAgain">Tentar de novo</button><button class="gw-link" id="vgX3">Fechar</button>`);
        $e('vgAgain').onclick = () => vaultCode(k);
        $e('vgX3').onclick = vaultClose;
      }
    };
  }
  function vaultDone(t, msg) {
    const $ = vaultOv(`${LOCK}<h1>${esc(t)}</h1><p class="gw-sub">${esc(msg)}</p><button class="gw-btn" id="vgEnd">Fechar</button>`);
    $('vgEnd').onclick = vaultClose;
  }
  async function showLocked() {
    if (V.locked) return;
    V.locked = true;
    if (V.meta === undefined) { try { V.meta = (await api('vault', { noLogout: true })).vault || null; } catch { /* segue */ } }
    const pk = temPk() && pkUsa();
    const $ = vaultOv(`${LOCK}<h1>Seus dados estão no cofre</h1><p class="gw-sub">${pk ? `Pra abrir neste aparelho, use a sua chave (${FID()}) ou o código de recuperação.` : 'Pra abrir neste aparelho, use o seu código de recuperação.'}</p>
${pk ? `<button class="gw-btn" id="vlPk"${pkOk() ? '' : ' disabled'}>Abrir com ${FID()}</button>
<button class="gw-link" id="vlRc">Usar o código de recuperação</button>` : '<button class="gw-link" id="vlRc" hidden>Usar o código de recuperação</button>'}
<form id="vlForm"${pk ? ' hidden' : ''}><label for="vlCode">Código de recuperação<textarea class="gw-in" id="vlCode" rows="2" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-…"></textarea></label><button class="gw-btn" id="vlRcB">Abrir</button></form>
<p class="gw-err" id="vlErr" role="alert"></p><button class="gw-link" id="vlOut">Sair da conta</button>`, 'Destrancar');
    const err = (t) => { $('vlErr').textContent = t || ''; };
    const ok = () => vaultClose();
    if ($('vlPk')) $('vlPk').onclick = async (e) => {
      const b = e.currentTarget; b.disabled = true; err('');
      try { await vaultUnlock('pk'); ok(); } catch (x) { err(pkErr(x)); b.disabled = false; }
    };
    $('vlRc').onclick = () => { const f = $('vlForm'); f.hidden = !f.hidden; if (!f.hidden) $('vlCode').focus(); };
    $('vlForm').onsubmit = async (e) => {
      e.preventDefault(); err('');
      const b = $('vlRcB'); b.disabled = true;
      try { await vaultUnlock('rc', $('vlCode').value); ok(); } catch (x) { err(pkErr(x)); b.disabled = false; }
    };
    $('vlOut').onclick = (e) => { const b = e.currentTarget; if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Toque de novo pra sair'; return; } lostAuth(true); };
  }

  /* ---------- trava: Face ID pra abrir o app. Vale só neste aparelho ----------
     No app do iPhone, quem confere o rosto é o próprio iPhone (plugin Biometria, que só responde sim ou não).
     No Safari e no ícone da Tela de Início, é uma chave de acesso (passkey) só pra isso, com o Face ID. */
  const TRK = 'desatou-trava', LONGE = 120000;
  const TR = { ui: null, capa: null, saiu: 0 };
  const FACE = '<svg class="gw-lk" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.5 3.2H6.2c-1.9 0-3 1.1-3 3v1.3M16.5 3.2h1.3c1.9 0 3 1.1 3 3v1.3M7.5 20.8H6.2c-1.9 0-3-1.1-3-3v-1.3M16.5 20.8h1.3c1.9 0 3-1.1 3-3v-1.3"/><path d="M9 9v1.6M15 9v1.6M12.2 9v3.9h-1"/><path d="M9.3 16q2.7 1.9 5.4 0"/></svg>';
  function trCfg() {
    try { const c = JSON.parse(ls.get(TRK) || 'null'); return c && c.on && token && c.k === token.slice(-10) ? c : null; } catch { return null; }
  }
  function bioNat() { const C = window.Capacitor; return isNative() && C && C.Plugins && C.Plugins.Biometria ? C.Plugins.Biometria : null; }
  function bioNome(t) { return t === 'touchid' ? 'Touch ID' : t === 'senha' ? 'a senha do iPhone' : t === 'faceid' ? 'Face ID' : isIOS() ? bioIOS() : 'biometria'; }
  function trStatus() { const c = trCfg(); return { on: !!c, nome: (c && c.nome) || bioNome(), via: (c && c.via) || null, minutos: LONGE / 60000 }; }
  async function trDisp() {
    const n = bioNat();
    if (n) { try { const d = await n.disponivel(); return { ok: !!(d && d.ok), via: 'nativo', nome: bioNome(d && d.tipo) }; } catch { return { ok: false, via: 'nativo', nome: bioNome() }; } }
    if (isNative()) return { ok: false, via: 'nativo', nome: bioNome(), atualizar: true };
    if (!pkOk()) return { ok: false, via: 'pk', nome: bioNome() };
    let plat = true;
    try { if (PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable) plat = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable(); } catch { /* segue */ }
    return { ok: !!plat, via: 'pk', nome: bioNome() };
  }
  function trCapaNativa(on) { const n = bioNat(); if (n && n.privacidade) n.privacidade({ ligada: !!on }).catch(() => {}); }
  async function trLigar() {
    if (!token) throw new ApiError('auth', 'Entre na sua conta primeiro.', 0);
    const base = { on: 1, k: token.slice(-10), at: Date.now() }, n = bioNat();
    if (n) {
      const d = await trDisp();
      if (!d.ok) throw new ApiError('bio_off', 'Ligue o Face ID ou a senha do iPhone nos Ajustes primeiro.', 0);
      base.nome = d.nome;
      const r = await n.verificar({ motivo: 'Ligar o ' + d.nome + ' pra abrir a Desatou' });
      if (!r || !r.ok) throw new ApiError(r && r.motivo === 'cancelado' ? 'cancelado' : 'bio_fail', r && r.motivo === 'cancelado' ? 'Cancelado. Quando quiser, é só tentar de novo.' : 'Não deu pra confirmar agora. Tenta de novo.', 0);
      ls.set(TRK, JSON.stringify({ ...base, via: 'nativo' }));
    } else {
      if (isNative()) throw new ApiError('bio_off', 'Falta atualizar o app do iPhone pra usar o Face ID aqui.', 0);
      if (!pkOk()) throw new ApiError('bio_off', isIOS() ? `Este navegador não deixa usar ${FID(1)}. Abra a Desatou pelo Safari ou pelo ícone da Tela de Início.` : 'Este navegador não deixa usar a biometria. Abra a Desatou pelo Chrome ou pelo ícone da tela inicial.', 0);
      base.nome = bioNome();
      // sem nada esperando antes: o Safari só mostra o Face ID se o pedido sair na hora do toque
      let cred;
      try {
        cred = await navigator.credentials.create({ publicKey: { challenge: rnd(32), rp: { name: 'Desatou' }, user: { id: rnd(16), name: 'Abrir a Desatou', displayName: 'Abrir a Desatou' }, pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }], authenticatorSelection: { authenticatorAttachment: 'platform', residentKey: 'preferred', userVerification: 'required' }, timeout: 120000, attestation: 'none' } });
      } catch (e) { throw new ApiError(e && e.name === 'NotAllowedError' ? 'cancelado' : 'bio_fail', e && e.name === 'NotAllowedError' ? 'Cancelado. Quando quiser, é só tentar de novo.' : 'Não deu pra ligar agora. Tenta de novo.', 0); }
      if (!cred || !cred.rawId) throw new ApiError('bio_fail', 'Não deu pra ligar agora. Tenta de novo.', 0);
      ls.set(TRK, JSON.stringify({ ...base, via: 'pk', cred: b64u(cred.rawId) }));
    }
    trCapaNativa(true);
    return trStatus();
  }
  function trDesligar() { ls.del(TRK); trCapaNativa(false); trCapa(false); return trStatus(); }
  async function trAbrir() {
    const c = trCfg();
    if (!c) return true;
    if (c.via === 'nativo') {
      const n = bioNat();
      if (!n) throw new ApiError('bio_off', 'O Face ID não respondeu. Entre com a chave de acesso.', 0);
      const r = await n.verificar({ motivo: 'Abrir a Desatou' });
      if (r && r.ok) return true;
      const m = r && r.motivo;
      throw new ApiError(m || 'bio_fail', m === 'cancelado' ? '' : m === 'bloqueado' ? 'O Face ID travou depois de várias tentativas. Desbloqueie o iPhone com a senha e tente de novo, ou use a chave de acesso.' : m === 'indisponivel' ? 'O Face ID está desligado neste iPhone. Entre com a chave de acesso.' : 'Não deu pra confirmar. Tenta de novo.', 0);
    }
    try {
      await navigator.credentials.get({ publicKey: { challenge: rnd(32), allowCredentials: [{ type: 'public-key', id: unb64u(c.cred) }], userVerification: 'required', timeout: 120000 } });
    } catch (e) { throw new ApiError(e && e.name === 'NotAllowedError' ? 'cancelado' : 'bio_fail', e && e.name === 'NotAllowedError' ? '' : 'Não deu pra confirmar. Tenta de novo ou use a chave de acesso.', 0); }
    return true;
  }
  function trCapa(on) {
    if (!on) { if (TR.capa) { TR.capa.remove(); TR.capa = null; } return; }
    if (TR.capa || TR.ui || !document.body) return;
    ensureCss();
    const v = document.createElement('div');
    v.className = 'gw-ov gw-tr gw-capa'; v.setAttribute('aria-hidden', 'true'); v.innerHTML = FACE;
    document.body.appendChild(v); TR.capa = v;
  }
  function trMostra() {
    const c = trCfg();
    if (!c || TR.ui || !document.body) return;
    ensureCss(); trCapa(false);
    const nome = c.nome || 'Face ID', nat = c.via === 'nativo';
    const el = document.createElement('div');
    el.className = 'gw-ov gw-tr'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Desatou trancada'); el.setAttribute('tabindex', '-1');
    el.innerHTML = `<div class="gw-box"><div class="gw-top"><img src="/marca/nome.svg" alt="Desatou"></div>
<div class="gw-hi">${FACE}<h1>Só você abre</h1><p class="gw-sub">Use ${nome === 'a senha do iPhone' ? nome : nome === 'biometria' ? 'a sua biometria' : 'o ' + esc(nome)} pra abrir a Desatou.</p></div>
<div class="gw-acts"><button class="gw-btn" id="trGo">Abrir com ${esc(nome)}</button>
<button class="gw-link" id="trKey">Entrar com a chave de acesso</button>
<form id="trForm" hidden><label for="trTok">Sua chave de acesso<textarea class="gw-in" id="trTok" rows="3" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Cole a chave aqui"></textarea></label><button class="gw-btn" id="trTokB">Abrir</button></form>
<p class="gw-err" id="trErr" role="alert"></p></div></div>`;
    document.body.appendChild(el); TR.ui = el;
    const $ = (id) => el.querySelector('#' + id), err = (t) => { $('trErr').textContent = t || ''; };
    const go = async () => {
      const b = $('trGo');
      if (!b || b.disabled) return;
      b.disabled = true; err('');
      try { await trAbrir(); trFecha(); } catch (x) { err(x && x.code === 'cancelado' ? '' : (x && x.message) || ''); b.disabled = false; }
    };
    $('trGo').onclick = go;
    $('trKey').onclick = () => { const f = $('trForm'); f.hidden = !f.hidden; if (!f.hidden) $('trTok').focus(); };
    $('trForm').onsubmit = (e) => { e.preventDefault(); const t = $('trTok').value.trim(); if (t && t === token) { trFecha(); return; } err('Essa não é a chave desta conta.'); };
    setTimeout(() => { try { el.focus({ preventScroll: true }); } catch { /* ok */ } }, 50);
    if (nat) setTimeout(go, 350);
  }
  function trFecha() {
    const o = TR.ui;
    if (!o) return;
    TR.ui = null; TR.saiu = 0;
    o.style.transition = 'opacity .25s'; o.style.opacity = '0';
    setTimeout(() => o.remove(), 260);
  }
  // saiu do app: esconde a tela na hora; voltou depois de 2 minutos: pede o Face ID de novo
  document.addEventListener('visibilitychange', () => {
    if (!trCfg()) return;
    if (document.hidden) { if (!TR.saiu) TR.saiu = Date.now(); trCapa(true); return; }
    if (!TR.ui && TR.saiu && Date.now() - TR.saiu >= LONGE) trMostra(); else trCapa(false);
    if (!TR.ui) TR.saiu = 0;
  });

  /* quem é esta conta (principal ou não). Se a internet falhar na abertura, tenta de novo sem travar o app */
  // Na primeira vez num navegador, o servidor entrega o cookie do aparelho junto com a resposta. A segunda pergunta já
  // vai com ele, e é ela que anota o aparelho na conta (uma vez só: se o navegador não guarda cookie, fica por isso)
  async function pegaMe() {
    let me = await api('me', { noLogout: true });
    if (me && me.aparelhoNovo) { try { me = await api('me', { noLogout: true }); } catch { /* fica pra próxima abertura */ } }
    setMe(me);
    return me;
  }
  function setMe(me) { role = (me && me.role) || role; principal = !!(me && me.trocaChave); if (me && typeof me.ia === 'boolean' && me.ia !== ia) { ia = me.ia; try { dispatchEvent(new Event('gw-ia')); } catch { /* ok */ } } }
  let meTry = null;
  function retryMe() {
    if (meTry) return;
    let n = 0;
    const go = async () => {
      try { await pegaMe(); meTry = null; }
      catch (e) { if (e.status === 401) { meTry = null; lostAuth(); return; } if (++n < 6) meTry = setTimeout(go, 2000 * n); else meTry = null; }
    };
    meTry = setTimeout(go, 1500);
  }

  function registerSW() {
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }

  /* ---------- uso: conta aberturas, toques e o tempo com o app na tela e a pessoa mexendo.
     Parou de mexer por 1 minuto, para de contar. Não manda o que ela vê, digita ou toca. ---------- */
  const U = { s: 0, t: 0, o: 1, mexeu: Date.now(), saiu: 0, env: 0 };
  function mandaUso() {
    if (!token || !authed || role === 'owner' || !(U.s || U.t || U.o)) return;
    const b = { s: U.s, t: U.t, o: U.o, inst: isStandalone(), perfil: !!(store.state && store.state.perfil), sempush: semAviso() };
    U.s = U.t = U.o = 0; U.env = Date.now();
    const volta = () => { U.s += b.s; U.t += b.t; U.o += b.o; };
    fetch('/api/uso', { method: 'POST', keepalive: true, credentials: 'same-origin', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token }, body: JSON.stringify(b) }).then((r) => { if (r.status >= 500) volta(); }, volta);
  }
  document.addEventListener('pointerdown', () => { U.mexeu = Date.now(); U.t++; }, { capture: true, passive: true });
  for (const ev of ['scroll', 'keydown', 'touchmove']) document.addEventListener(ev, () => { U.mexeu = Date.now(); }, { capture: true, passive: true });
  setInterval(() => {
    if (document.hidden || !authed) return;
    if (Date.now() - U.mexeu < 60000) U.s += 5;
    if (Date.now() - U.env > 60000 || (U.o && store.fresh)) mandaUso();
  }, 5000);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { U.saiu = Date.now(); mandaUso(); return; }
    U.mexeu = Date.now(); if (U.saiu && Date.now() - U.saiu > 30000) U.o++;
  });

  async function start() {
    registerSW();
    try {
      const u = new URL(location.href), c = cvNorm(u.searchParams.get('convite'));
      if (c) {
        ls.set(IK, c); cvPor(c);
        // sem conta ainda, o código fica no endereço: é dele que o iPhone tira o app da Tela de Início
        if (token) { u.searchParams.delete('convite'); history.replaceState(null, '', u.pathname + u.search + u.hash); }
        else api('convite/visto', { body: { code: c }, noLogout: true }).catch(() => {});
      }
    } catch { /* ok */ }
    if (token && pendente()) await adotaPendente();
    if (!token) { const t = await restaura(); if (t) { token = t; ls.set(TK, t); cvLimpa(); } }
    if (!token) { cvManifesto(cvGuardado()); showAuth(); return; }
    if (trCfg()) { trMostra(); trCapaNativa(true); }
    await loadCache();
    becomeAuthed(null);
    try { await pegaMe(); } catch (e) { if (e.status === 401 && !pendente()) { lostAuth(); return; } retryMe(); }
    await loadVault();
    refresh();
    setTimeout(askCofre, 4000);
  }
  setInterval(() => { if (!document.hidden) refresh(); }, 30000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) return; refresh(); if (token && !role) retryMe(); });
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
