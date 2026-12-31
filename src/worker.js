import { DurableObject } from 'cloudflare:workers';
import { buildPushPayload } from '@block65/webcrypto-web-push';
import { bankCall, validate, maybeRefresh, spDate, setApi, itemsOf, MAXB, temNome, estadoDe } from './pluggy.js';
import { buildPushes, norm, entrada, avisoBanco, chavePix, lembretes, proxRev } from './alerts.js';
import { transcribe, parseOnboard, chat, checkChat, chatGratis, cfPode, cfVaiChamar } from './ai.js';
import { temChave, fechado, fecha, abre, ROT_SEG, ROT_PK } from './guarda.js';

/* Fundadores da Desatou (beta): quem entrou por convite da conta principal e faz as etapas até 31/01/2027
   (23h59 em São Paulo) vira fundador: 12 meses de Plus e 3 convites. Quem entra por convite de fundador ganha 6 meses.
   O Plus ainda não é cobrado: os meses começam a contar em PLUS_DESDE (variável da Cloudflare, data ISO), ou
   no dia do presente, se for depois. Sem PLUS_DESDE, o presente fica guardado. */
const FUND_ATE = Date.parse('2027-02-01T03:00:00Z');
const FUND_CONVITES = 3, FUND_MESES = 12, CONV_MESES = 6, FUND_DIAS = 7;
const plusDesde = (env) => { const t = Date.parse((env && env.PLUS_DESDE) || ''); return Number.isFinite(t) ? t : 0; };
const maisMeses = (t, m) => { const d = new Date(t); d.setUTCMonth(d.getUTCMonth() + m); return +d; };
/* Limite de tentativas erradas no cadastro e na entrada, por endereço de quem pede. Fica guardado só o hash do
   endereço, e some quando a janela acaba. Estourou, o servidor nem confere mais o convite ou a chave: responde 429
   até a janela fechar (sem isso, dava pra testar convites sem parar). [quantas, janela em ms]
   No cadastro conta o convite que não existe; convite já usado não conta (é o erro de quem toca duas vezes ou abre
   o link de novo, e não ajuda quem está chutando). 20 em 15 minutos deixa folga pra um wi-fi com muita gente
   entrando ao mesmo tempo e ainda segura o chute: de um endereço só, são décadas até acertar um convite de 6 letras. */
const TENT = { reg: [20, 900e3], log: [20, 900e3] };
const COLS = new Set(['debts', 'agenda', 'notes', 'dreams', 'alerts', 'chat', 'extrato', 'perfil', 'gastos']);
// cofre: documento cifrado no aparelho da pessoa. Aqui só chega o embrulho, que ninguém abre sem a chave dela.
const isEnv = (o) => !!o && typeof o === 'object' && !Array.isArray(o) && o.$c === 1 && typeof o.iv === 'string' && o.iv.length <= 32 && typeof o.ct === 'string' && Object.keys(o).length === 3;
const B64U = /^[A-Za-z0-9_-]*$/;
/* Família: o espaço que quem divide casa escolhe juntar (contas da casa, sonho e monstro em dupla, a renda de quem quiser
   mostrar). Cada família tem o seu FamiliaDO, só com documentos cifrados no aparelho, com a chave da família, que o
   servidor nunca vê. Quem é de qual família fica no Registry (fam_membros), com um id de membro que não é o da conta.
   O convite (48 horas, uma vez só) guarda a busca (o hash do código) e a chave embrulhada com outra tirada do código.
   No beta, tudo liberado: até 5 pessoas pra todo mundo. Quando o Plus for cobrado, o grátis junta só o casal (FAM_GRATIS). */
const FAM_MAX = 5, FAM_GRATIS = 2, FAM_CONV_H = 48, FAM_DOCS_MAX = 3000, FAM_CT_MAX = 30000;
const FAM_JUNTO = new Set(['contas', 'sonhos', 'monstros', 'casa']);                       // da família: qualquer um muda
const FAM_DONO = new Set(['membros', 'renda', 'pagos', 'gastos', 'aportes', 'golpes']);  // de quem anotou: só ele muda, e some quando ele sai
const HEX64 = /^[0-9a-f]{64}$/;
const famCifra = (b) => !!b && typeof b === 'object' && Object.keys(b).length === 2 && typeof b.iv === 'string' && b.iv.length >= 12 && b.iv.length <= 32 && B64U.test(b.iv) && typeof b.ct === 'string' && b.ct.length >= 16 && b.ct.length <= FAM_CT_MAX && B64U.test(b.ct);
/* Opinião: os três passos que a pessoa manda de dentro do app (como tá sendo, de 0 a 10 e o que melhorar). É a única coisa
   escrita por alguém que a conta principal lê, e a tela avisa isso antes de mandar. Vai só a resposta e a versão do app:
   nada do banco, das dívidas nem da conversa. Sem nome, não fica guardado de quem é nem a hora, só o dia. */
const OP_TEMAS = new Set(['banco', 'dividas', 'dito', 'agenda', 'visual', 'confuso', 'lento', 'erro', 'falta']);
const OP_DIA = 5, OP_TXT = 1000, OP_MAX = 3000, OP_RESUMO_H = 19;
function opiniaoLimpa(b) {
  const int = (v, de, ate) => (Number.isInteger(v) && v >= de && v <= ate ? v : null);
  const nota = int(b && b.nota, 1, 5), rec = int(b && b.rec, 0, 10);
  if (nota === null || rec === null) return null;
  const txt = (v, max) => (typeof v === 'string' ? v.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim().slice(0, max) : '');
  const assina = b.assina === true;
  return { nota, rec, assina, nome: assina ? txt(b.nome, 40).replace(/\n/g, ' ') : '', txt: txt(b.txt, OP_TXT), ver: txt(b.ver, 24), temas: Array.isArray(b.temas) ? [...new Set(b.temas.filter((t) => OP_TEMAS.has(t)))] : [] };
}
const enc = new TextEncoder();
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const hex = (buf) => [...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, '0')).join('');
const sha256 = async (s) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const rand = (n) => { const a = new Uint8Array(n); crypto.getRandomValues(a); return a; };
const json = (data, status = 200, extra = {}) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...extra } });
const fail = (code, message, status = 400) => json({ error: { code, message } }, status);
const cookie = (tok) => `gt=${encodeURIComponent(tok)}; Path=/api/a/; Max-Age=315360000; HttpOnly; Secure; SameSite=Strict`;
/* Pra onde o servidor aceita mandar aviso: só os serviços de push dos navegadores (Apple, Google, Mozilla e Microsoft),
   por https e na porta de sempre. Antes entrava qualquer endereço https, e o servidor fazia um pedido pra ele. */
const PUSH_OK = /(^|\.)(push\.apple\.com|googleapis\.com|google\.com|mozilla\.com|notify\.windows\.com)$/;
function pushOk(endpoint, dev) {
  let u;
  try { u = new URL(endpoint); } catch { return false; }
  if (u.protocol !== 'https:' || u.username || u.password) return false;
  if (dev && u.hostname === '127.0.0.1') return true; // receptor de mentira dos testes
  return !u.port && PUSH_OK.test(u.hostname);
}
/* Aparelho: um número aleatório num cookie que o navegador não deixa o app ler (HttpOnly). O servidor guarda só o hash.
   O aparelho principal da conta é o que criou a conta, e só dele sai a troca da chave de acesso: quem pegou a chave
   e entrou por outro aparelho não consegue trocar a chave e deixar a pessoa de fora.
   ap.novo = o pedido veio sem o cookie e este acabou de ser entregue. Fora do cadastro, um aparelho só entra na lista
   da conta quando volta trazendo o cookie: assim o principal nunca é um navegador que não guardou o cookie. */
const gaCookie = (id) => `ga=${id}; Path=/api/; Max-Age=315360000; HttpOnly; Secure; SameSite=Strict`;
const gaDe = (req) => { const m = (req.headers.get('cookie') || '').match(/(?:^|;\s*)ga=([A-Za-z0-9_-]{20,80})(?:;|$)/); return m ? m[1] : ''; };
const aparelhoDe = async (req) => { let ga = gaDe(req); const novo = !ga; if (novo) ga = b64u(rand(24)); return { dh: await sha256('aparelho:' + ga), novo, cookie: novo ? gaCookie(ga) : '' }; };
const comAparelho = (res, ap) => { if (ap.cookie) res.headers.append('set-cookie', ap.cookie); return res; };
const UUIDISH = /^[A-Za-z0-9_-]{8,80}$/;
const DOCID = /^[A-Za-z0-9_-]{1,80}$/;
const IMG = /^image\/(jpeg|png|webp|gif|heic)$/;
const toB64 = (buf) => { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
const fromB64 = (s) => { const b = atob(s); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };

const reg = (env) => env.REG.get(env.REG.idFromName('main'));
const userStub = (env, uid) => env.USER.get(env.USER.idFromName(uid));
const famStub = (env, fid) => env.FAM.get(env.FAM.idFromName('fam:' + fid));
// sair da família: some o que a pessoa anotou; família que fica com uma pessoa só é desfeita
async function famSai(env, uid) {
  const r = await reg(env).famSair(uid);
  if (r) { const F = famStub(env, r.fid); await (r.desfeita ? F.apagarTudo() : F.sair(r.mid)); }
  return r;
}

/* ---------------- quem é quem: contas, convites e chaves de push ---------------- */
export class Registry extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    const s = (this.sql = ctx.storage.sql);
    s.exec('CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY, th TEXT UNIQUE, role TEXT, created INTEGER)');
    s.exec('CREATE TABLE IF NOT EXISTS invites(code TEXT PRIMARY KEY, created INTEGER, by TEXT, used_by TEXT)');
    s.exec('CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY, v TEXT)');
    // painel de convites: só sinais de uso (quando abriu, por quanto tempo, quantos toques). Nunca o conteúdo.
    s.exec('CREATE TABLE IF NOT EXISTS uso(uid TEXT, day TEXT, s INTEGER, t INTEGER, o INTEGER, PRIMARY KEY(uid,day))');
    // família: quem é de qual (com um id de membro, mid) e os convites em aberto (a busca é o hash do código)
    s.exec('CREATE TABLE IF NOT EXISTS fam_membros(uid TEXT PRIMARY KEY, fid TEXT, mid TEXT, ordem INTEGER, entrou INTEGER)');
    s.exec('CREATE TABLE IF NOT EXISTS fam_convites(busca TEXT PRIMARY KEY, fid TEXT, por TEXT, emb TEXT, criado INTEGER, expira INTEGER)');
    // opiniões: sem ROWID e com id sorteado, pra ordem de chegada não dizer a hora de quem mandou sem nome
    s.exec('CREATE TABLE IF NOT EXISTS opinioes(dia TEXT, id TEXT, uid TEXT, nome TEXT, em INTEGER, nota INTEGER, rec INTEGER, temas TEXT, txt TEXT, ver TEXT, lida INTEGER, avisada INTEGER, teste INTEGER, PRIMARY KEY(dia,id)) WITHOUT ROWID');
    // tentativas erradas no cadastro e na entrada: k = tipo + hash do endereço, n = quantas, ate = quando a janela fecha
    s.exec('CREATE TABLE IF NOT EXISTS tent(k TEXT PRIMARY KEY, n INTEGER, ate INTEGER)');
    // conversa com a IA: quanto cada conta usou no mês (perguntas, tokens e custo em milionésimos de dólar). Nunca o texto
    s.exec('CREATE TABLE IF NOT EXISTS ia_uso(uid TEXT, ym TEXT, q INTEGER, ent INTEGER, sai INTEGER, micro INTEGER, PRIMARY KEY(uid,ym))');
    // aparelhos de cada conta: dh = hash do cookie do aparelho, orig = 1 no principal (o primeiro que a conta registrou)
    s.exec('CREATE TABLE IF NOT EXISTS aparelhos(uid TEXT, dh TEXT, visto INTEGER, orig INTEGER, PRIMARY KEY(uid,dh))');
    const falta = (t, cols) => { const tem = new Set(s.exec(`PRAGMA table_info(${t})`).toArray().map((r) => r.name)); for (const [n, ty] of cols) if (!tem.has(n)) s.exec(`ALTER TABLE ${t} ADD COLUMN ${n} ${ty}`); };
    falta('users', [['nome', 'TEXT'], ['last', 'INTEGER'], ['inst', 'INTEGER'], ['perfil', 'INTEGER'], ['teste', 'INTEGER'], ['fund_em', 'INTEGER'], ['plus_meses', 'INTEGER'], ['plus_em', 'INTEGER'], ['plus_por', 'TEXT'], ['sempush', 'INTEGER']]);
    falta('invites', [['nome', 'TEXT'], ['visto', 'INTEGER'], ['teste', 'INTEGER'], ['tipo', 'TEXT'], ['usado', 'INTEGER']]);
    if (!this.kv('uso-desde')) this.setKv('uso-desde', String(Date.now()));
  }
  kv(k) { const r = this.sql.exec('SELECT v FROM kv WHERE k=?', k).toArray(); return r.length ? r[0].v : null; }
  setKv(k, v) { this.sql.exec('INSERT INTO kv(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v', k, v); }
  /* ---- limite de tentativas (cadastro e entrada) ---- */
  // quantos segundos faltam pra esse endereço poder tentar de novo (0 = pode)
  tentEspera(tipo, quem) {
    const r = this.sql.exec('SELECT n, ate FROM tent WHERE k=?', tipo + ':' + quem).toArray()[0], agora = Date.now();
    return r && r.ate > agora && r.n >= TENT[tipo][0] ? Math.ceil((r.ate - agora) / 1000) : 0;
  }
  // mais uma errada: a janela começa na primeira e não se estica com as seguintes
  tentErro(tipo, quem) {
    const agora = Date.now();
    this.sql.exec('DELETE FROM tent WHERE ate<=?', agora);
    this.sql.exec('INSERT INTO tent(k,n,ate) VALUES(?,1,?) ON CONFLICT(k) DO UPDATE SET n=n+1', tipo + ':' + quem, agora + TENT[tipo][1]);
  }
  // quem = hash do endereço de quem pede (vem da rota). A conta das tentativas e o cadastro andam juntos, sem espera no meio
  async register(invite, origin, quem, dh) {
    const token = b64u(rand(32)), th = await sha256(token), id = crypto.randomUUID();
    const espera = quem ? this.tentEspera('reg', quem) : 0;
    if (espera) return { error: 'limite', espera };
    const n = this.sql.exec('SELECT COUNT(*) AS n FROM users').one().n;
    let role = 'user', code = '', presente = false;
    if (n > 0) {
      code = String(invite || '').trim().toUpperCase();
      const inv = this.sql.exec('SELECT used_by, tipo FROM invites WHERE code=?', code).toArray()[0];
      if (!inv) { if (quem) this.tentErro('reg', quem); return { error: 'invite' }; }
      if (inv.used_by) return { error: 'invite_used' };
      presente = inv.tipo === 'fundador';
    } else role = 'owner';
    const agora = Date.now();
    this.sql.exec('INSERT INTO users(id,th,role,created) VALUES(?,?,?,?)', id, th, role, agora);
    if (code) this.sql.exec('UPDATE invites SET used_by=?, usado=? WHERE code=?', id, agora, code);
    if (presente) this.sql.exec("UPDATE users SET plus_meses=?, plus_em=?, plus_por='convite' WHERE id=?", CONV_MESES, agora, id);
    if (dh) this.sql.exec('INSERT INTO aparelhos(uid,dh,visto,orig) VALUES(?,?,?,1)', id, dh, agora);
    this.setOrigin(origin);
    return { id, token, role };
  }
  userFor(th) { const r = this.sql.exec('SELECT id, role FROM users WHERE th=?', th).toArray(); return r.length ? { id: r[0].id, role: r[0].role } : null; }
  /* ---- aparelhos e troca da chave de acesso ---- */
  // anota o aparelho na conta (só quem já voltou trazendo o cookie chega aqui). O principal é o de quem criou a conta;
  // nas contas de antes desta regra, que não têm nenhum anotado, é o primeiro que abrir o app.
  // Guarda até 30 por conta (os mais parados saem, menos o principal)
  aparelho(uid, dh) {
    const agora = Date.now(), r = this.sql.exec('SELECT orig, visto FROM aparelhos WHERE uid=? AND dh=?', uid, dh).toArray()[0];
    if (r) { if (agora - r.visto > 864e5) this.sql.exec('UPDATE aparelhos SET visto=? WHERE uid=? AND dh=?', agora, uid, dh); return { orig: !!r.orig }; }
    const n = this.sql.exec('SELECT COUNT(*) AS n FROM aparelhos WHERE uid=?', uid).one().n;
    if (n >= 30) this.sql.exec('DELETE FROM aparelhos WHERE uid=? AND orig=0 AND dh IN (SELECT dh FROM aparelhos WHERE uid=? AND orig=0 ORDER BY visto LIMIT 1)', uid, uid);
    this.sql.exec('INSERT INTO aparelhos(uid,dh,visto,orig) VALUES(?,?,?,?)', uid, dh, agora, n === 0 ? 1 : 0);
    return { orig: n === 0 };
  }
  // troca a chave: o aparelho principal manda o hash da chave nova (feita nele). A antiga morre na hora e os outros
  // aparelhos saem da lista. Até 5 trocas por dia por conta
  trocaChave(uid, dh, th) {
    const a = this.sql.exec('SELECT orig FROM aparelhos WHERE uid=? AND dh=?', uid, dh).toArray()[0];
    if (!a || !a.orig) return { error: 'aparelho' };
    const k = 'troca:' + uid, dia = spDate(new Date().toISOString());
    let c = {}; try { c = JSON.parse(this.kv(k) || '{}'); } catch {}
    const n = c.dia === dia ? c.n : 0;
    if (n >= 5) return { error: 'limite' };
    if (this.sql.exec('SELECT id FROM users WHERE th=?', th).toArray().length) return { error: 'repetida' };
    this.sql.exec('UPDATE users SET th=? WHERE id=?', th, uid);
    this.sql.exec('DELETE FROM aparelhos WHERE uid=? AND dh<>?', uid, dh);
    this.setKv(k, JSON.stringify({ dia, n: n + 1 }));
    return { ok: true };
  }
  // entrar com a chave (tela de entrada): chave errada conta no limite do endereço. th = null quando a chave nem tem formato de chave
  entrar(th, quem) {
    const espera = quem ? this.tentEspera('log', quem) : 0;
    if (espera) return { error: 'limite', espera };
    const u = th ? this.userFor(th) : null;
    if (!u && quem) this.tentErro('log', quem);
    return { user: u };
  }
  // a conta principal convida sem limite; fundador, até 3 (cada um vale 6 meses de Plus pra quem entra)
  createInvite(uid) {
    const u = this.sql.exec('SELECT role, fund_em FROM users WHERE id=?', uid).toArray()[0];
    if (!u) return { error: 'forbidden' };
    let tipo = null;
    if (u.role !== 'owner') {
      if (!u.fund_em) return { error: 'nao_fundador' };
      if (this.sql.exec('SELECT COUNT(*) AS n FROM invites WHERE by=?', uid).one().n >= FUND_CONVITES) return { error: 'sem_convites' };
      tipo = 'fundador';
    }
    const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    do code = [...rand(6)].map((b) => A[b % A.length]).join('');
    while (this.sql.exec('SELECT code FROM invites WHERE code=?', code).toArray().length);
    this.sql.exec('INSERT INTO invites(code,created,by,tipo) VALUES(?,?,?,?)', code, Date.now(), uid, tipo);
    return { code };
  }
  // revogar: só a conta principal, e só convite dela que ninguém usou. O código deixa de existir: o link para de valer na
  // hora, e o cadastro responde "não achei", como pra qualquer código que não existe. Quem já entrou não é afetado, e
  // convite de fundador (que é dele, e conta nos 3) não se revoga por aqui
  revogaConvite(uid, code) {
    if (!this.isOwner(uid)) return { error: 'forbidden' };
    const i = this.sql.exec('SELECT used_by, tipo FROM invites WHERE code=?', code).toArray()[0];
    if (!i || i.tipo === 'fundador') return { error: 'convite' };
    if (i.used_by) return { error: 'usado' };
    this.sql.exec('DELETE FROM invites WHERE code=? AND used_by IS NULL', code);
    return { ok: true };
  }
  /* ---- fundadores ---- */
  diasDeUso(uid) { return this.sql.exec('SELECT COUNT(*) AS n FROM uso WHERE uid=? AND (o>0 OR s>=20)', uid).one().n; }
  // quem é quem no programa: dona, candidato (entrou pelo convite da dona), fundador, convidado (por fundador), encerrado ou fora
  fundStatus(u) {
    if (u.role === 'owner') return 'dona';
    const inv = this.sql.exec('SELECT tipo FROM invites WHERE used_by=?', u.id).toArray()[0];
    if (!inv) return 'fora';
    if (inv.tipo === 'fundador') return 'convidado';
    if (u.fund_em) return 'fundador';
    return Date.now() < this.fundAte() ? 'candidato' : 'encerrado';
  }
  dev() { return !!(this.env && this.env.DEV_PUSH === '1'); }
  fundAte() { const t = this.dev() && +this.kv('dev-fund-ate'); return t || FUND_ATE; }
  devAjusta(uid, b) {
    if (!this.dev()) return null;
    if (b.dias) for (let i = 0; i < Math.min(30, +b.dias); i++) this.sql.exec('INSERT INTO uso(uid,day,s,t,o) VALUES(?,?,60,1,1) ON CONFLICT(uid,day) DO UPDATE SET o=o+1', uid, spDate(new Date(Date.now() - i * 864e5).toISOString()));
    if ('hora' in b) { this.setKv('dev-hora', String(+b.hora || 0)); this.setKv('op-resumo', ''); }
    if ('prazo' in b) this.setKv('dev-fund-ate', String(+b.prazo || 0));
    if ('desde' in b) this.setKv('dev-plus-desde', String(+b.desde || 0));
    if (b.semAparelho) this.sql.exec('DELETE FROM aparelhos WHERE uid=?', uid); // conta como as de antes da regra do aparelho principal
    return { ok: true };
  }
  fundPendente(uid) { const u = this.sql.exec('SELECT id, role, fund_em FROM users WHERE id=?', uid).toArray()[0]; return !!u && this.fundStatus(u) === 'candidato'; }
  plano(u, desde) {
    if (u.role === 'owner') return { tipo: 'plus', dona: true };
    if (!u.plus_meses) return { tipo: 'gratis' };
    const base = { tipo: 'plus', meses: u.plus_meses, por: u.plus_por, em: u.plus_em };
    if (!desde) return { ...base, garantido: true };
    const ini = Math.max(u.plus_em, desde), ate = maisMeses(ini, u.plus_meses);
    return Date.now() < ate ? { ...base, ini, ate } : { tipo: 'gratis', venceu: ate };
  }
  // sinais = o que o espaço da própria pessoa diz (banco, extrato, notificações, cofre); nada de conteúdo
  fundador(uid, sinais, desde) {
    let u = this.sql.exec('SELECT id, role, created, inst, perfil, sempush, fund_em, plus_meses, plus_em, plus_por FROM users WHERE id=?', uid).toArray()[0];
    if (!u) return null;
    if (this.dev() && +this.kv('dev-plus-desde')) desde = +this.kv('dev-plus-desde');
    let status = this.fundStatus(u);
    const out = { status, prazo: this.fundAte(), convitesMax: FUND_CONVITES, meses: { fundador: FUND_MESES, convidado: CONV_MESES } };
    if (status === 'candidato' || status === 'fundador' || status === 'encerrado') {
      const s = sinais || {}, dias = this.diasDeUso(uid);
      out.etapas = [
        { id: 'inst', ok: !!u.inst }, { id: 'perfil', ok: !!u.perfil }, { id: 'banco', ok: !!(s.banco || s.extrato) },
        // iPhone abaixo do iOS 16.4 não recebe notificação de site: a etapa não depende da pessoa, então conta (nao: a tela explica)
        { id: 'avisos', ok: !!(s.avisos || u.sempush), ...(u.sempush && !s.avisos ? { nao: true } : {}) }, { id: 'cofre', ok: !!s.cofre }, { id: 'dias', ok: dias >= FUND_DIAS, n: Math.min(dias, FUND_DIAS), de: FUND_DIAS },
      ];
      if (status === 'candidato' && sinais && out.etapas.every((e) => e.ok)) {
        const agora = Date.now();
        this.sql.exec("UPDATE users SET fund_em=?, plus_meses=?, plus_em=?, plus_por='fundador' WHERE id=? AND fund_em IS NULL", agora, FUND_MESES, agora, uid);
        u = { ...u, fund_em: agora, plus_meses: FUND_MESES, plus_em: agora, plus_por: 'fundador' };
        out.status = status = 'fundador';
        out.agora = true;
      }
    }
    if (status === 'fundador') {
      out.fundEm = u.fund_em;
      out.convites = this.sql.exec("SELECT code, created, used_by, usado FROM invites WHERE by=? AND tipo='fundador' ORDER BY created", uid).toArray()
        .map((r) => ({ code: r.code, criado: r.created, usado: r.used_by ? r.usado || r.created : null }));
    }
    out.plano = this.plano(u, desde);
    return out;
  }
  /* ---- custo da conversa com a IA ---- */
  // pode mais um pedido? 'teto' = o mês do app inteiro acabou; 'pessoa' = o mês dessa conta acabou (a principal não tem limite próprio)
  iaPode(uid, teto, porPessoa) {
    const ym = spDate(new Date().toISOString()).slice(0, 7), v = (sql, ...a) => +this.sql.exec(sql, ...a).one().n || 0;
    if (v('SELECT SUM(micro) AS n FROM ia_uso WHERE ym=?', ym) >= teto) return 'teto';
    if (!this.isOwner(uid) && v('SELECT SUM(micro) AS n FROM ia_uso WHERE ym=? AND uid=?', ym, uid) >= porPessoa) return 'pessoa';
    return '';
  }
  iaSoma(uid, q, u) {
    const ym = spDate(new Date().toISOString()).slice(0, 7);
    this.sql.exec('INSERT INTO ia_uso(uid,ym,q,ent,sai,micro) VALUES(?,?,?,?,?,?) ON CONFLICT(uid,ym) DO UPDATE SET q=q+excluded.q, ent=ent+excluded.ent, sai=sai+excluded.sai, micro=micro+excluded.micro', uid, ym, q, u.ent, u.sai, u.micro);
  }
  iaMes(uid) {
    if (!this.isOwner(uid)) return null;
    const ym = spDate(new Date().toISOString()).slice(0, 7), l = this.sql.exec('SELECT uid, q, micro FROM ia_uso WHERE ym=?', ym).toArray(), s = (a, k) => a.reduce((n, x) => n + x[k], 0), eu = l.filter((x) => x.uid === uid);
    return { q: s(l, 'q'), micro: s(l, 'micro'), eu: { q: s(eu, 'q'), micro: s(eu, 'micro') }, pessoas: Object.fromEntries(l.filter((x) => x.uid !== uid).map((x) => [x.uid, { q: x.q, micro: x.micro }])) };
  }
  /* ---- painel de convites (só a dona lê) ---- */
  isOwner(uid) { const u = this.sql.exec('SELECT role FROM users WHERE id=?', uid).toArray()[0]; return !!u && u.role === 'owner'; }
  conviteVisto(code) { this.sql.exec('UPDATE invites SET visto=? WHERE code=? AND visto IS NULL AND used_by IS NULL', Date.now(), code); }
  usar(uid, b) {
    if (this.isOwner(uid)) return;
    const n = (v, max) => Math.max(0, Math.min(max, Math.round(+v || 0)));
    const now = Date.now(), day = spDate(new Date(now).toISOString()), s = n(b.s, 3600), t = n(b.t, 5000), o = n(b.o, 20);
    this.sql.exec('INSERT INTO uso(uid,day,s,t,o) VALUES(?,?,?,?,?) ON CONFLICT(uid,day) DO UPDATE SET s=MIN(86400,s+excluded.s), t=t+excluded.t, o=o+excluded.o', uid, day, s, t, o);
    this.sql.exec('UPDATE users SET last=?, inst=MAX(COALESCE(inst,0),?), perfil=MAX(COALESCE(perfil,0),?) WHERE id=?', now, b.inst === true ? 1 : 0, b.perfil === true ? 1 : 0, uid);
    // vale o último aparelho em que a pessoa abriu: trocou de iPhone, a etapa das notificações volta a depender dela
    if (typeof b.sempush === 'boolean') this.sql.exec('UPDATE users SET sempush=? WHERE id=?', b.sempush ? 1 : 0, uid);
    this.sql.exec('DELETE FROM uso WHERE uid=? AND day<?', uid, spDate(new Date(now - 90 * 864e5).toISOString()));
  }
  painel(uid) {
    if (!this.isOwner(uid)) return null;
    const now = Date.now(), dias = [...Array(14)].map((_, i) => spDate(new Date(now - (13 - i) * 864e5).toISOString()));
    const uso = {};
    for (const r of this.sql.exec('SELECT uid, day, s, t, o FROM uso').toArray()) (uso[r.uid] ||= []).push(r);
    const us = Object.fromEntries(this.sql.exec("SELECT id, created, nome, last, inst, perfil, teste FROM users WHERE role<>'owner'").toArray().map((r) => [r.id, r]));
    const lista = [], usados = new Set();
    const pessoa = (u) => {
      const l = uso[u.id] || [], d = Object.fromEntries(l.map((x) => [x.day, x])), soma = (a, k) => a.reduce((n, x) => n + x[k], 0), sem = l.filter((x) => x.day >= dias[7]);
      return { uid: u.id, entrou: u.created, last: u.last || null, inst: !!u.inst, perfil: !!u.perfil, s7: soma(sem, 's'), s: soma(l, 's'), toques: soma(l, 't'), aberturas: soma(l, 'o'), diasAtivos: l.length, dias: dias.map((x) => ({ d: x, s: d[x] ? d[x].s : 0 })) };
    };
    const fc = { criados: 0, usados: 0 };
    for (const i of this.sql.exec('SELECT code, created, used_by, nome, visto, teste, tipo FROM invites ORDER BY created DESC').toArray()) {
      if (i.tipo === 'fundador') { fc.criados++; if (i.used_by) { fc.usados++; usados.add(i.used_by); } continue; }
      const u = i.used_by && us[i.used_by];
      if (i.used_by && !u) continue; // convite de quem hoje é a conta principal
      if (u) usados.add(u.id);
      lista.push({ k: i.code, code: i.code, criado: i.created, nome: i.nome || '', visto: i.visto || null, teste: !!i.teste, ...(u ? pessoa(u) : {}) });
    }
    for (const u of Object.values(us)) if (!usados.has(u.id)) lista.push({ k: u.id, code: null, criado: u.created, nome: u.nome || '', visto: null, teste: !!u.teste, ...pessoa(u) });
    return { agora: now, desde: +this.kv('uso-desde'), lista, fundadores: { prazo: FUND_ATE, convites: fc } };
  }
  marcar(uid, k, b) {
    if (!this.isOwner(uid)) return null;
    const tab = this.sql.exec('SELECT code FROM invites WHERE code=?', k).toArray().length ? ['invites', 'code'] : ['users', 'id'];
    if (typeof b.nome === 'string') this.sql.exec(`UPDATE ${tab[0]} SET nome=? WHERE ${tab[1]}=?`, b.nome.trim().slice(0, 40), k);
    if (typeof b.teste === 'boolean') this.sql.exec(`UPDATE ${tab[0]} SET teste=? WHERE ${tab[1]}=?`, b.teste ? 1 : 0, k);
    return { ok: true };
  }
  /* ---- opiniões ---- */
  opinar(uid, b) {
    const o = opiniaoLimpa(b);
    if (!o) return { error: 'bad' };
    // o limite do dia fica só na memória: guardar quem mandou, e quando, entregaria quem escolheu ir sem nome
    const dia = spDate(new Date().toISOString()), v = this.opVez && this.opVez.dia === dia ? this.opVez : (this.opVez = { dia, n: new Map() });
    if ((v.n.get(uid) || 0) >= OP_DIA) return { error: 'limite' };
    v.n.set(uid, (v.n.get(uid) || 0) + 1);
    const teste = this.isOwner(uid);
    this.sql.exec('INSERT INTO opinioes(dia,id,uid,nome,em,nota,rec,temas,txt,ver,teste) VALUES(?,?,?,?,?,?,?,?,?,?,?)', dia, crypto.randomUUID(), o.assina ? uid : null, o.nome || null, o.assina ? Date.now() : null, o.nota, o.rec, JSON.stringify(o.temas), o.txt, o.ver, teste ? 1 : 0);
    const sobra = this.sql.exec('SELECT COUNT(*) AS n FROM opinioes').one().n - OP_MAX;
    if (sobra > 0) this.sql.exec('DELETE FROM opinioes WHERE id IN (SELECT id FROM opinioes ORDER BY dia, id LIMIT ?)', sobra);
    // com nome, o aviso pra conta principal sai na hora; sem nome, só no resumo do dia, pra hora do aviso não dizer quem foi
    return { ok: true, ...(o.assina && !teste ? { avisa: { ...this.opDona(), rec: o.rec } } : {}) };
  }
  opDona() { const d = this.sql.exec("SELECT id FROM users WHERE role='owner'").toArray()[0]; return { dona: d ? d.id : null, novas: this.opNovas() }; }
  opNovas() { return this.sql.exec('SELECT COUNT(*) AS n FROM opinioes WHERE lida IS NULL AND teste=0').one().n; }
  // na primeira volta depois das 19h, uma vez por dia: quantas chegaram sem nome. A que chegar depois espera o dia seguinte
  opResumo(hora) {
    const hoje = spDate(new Date().toISOString());
    if (this.dev() && this.kv('dev-hora')) hora = +this.kv('dev-hora');
    if (hora < OP_RESUMO_H || this.kv('op-resumo') === hoje) return null;
    this.setKv('op-resumo', hoje);
    const n = this.sql.exec('SELECT COUNT(*) AS n FROM opinioes WHERE uid IS NULL AND lida IS NULL AND avisada IS NULL AND teste=0').one().n;
    if (!n) return null;
    this.sql.exec('UPDATE opinioes SET avisada=1 WHERE uid IS NULL AND avisada IS NULL');
    return this.opDona();
  }
  // só a conta principal lê. Quem mandou com nome aparece com o nome do convite (o que a dona pôs) ou o que a pessoa assinou
  opinioes(uid) {
    if (!this.isOwner(uid)) return null;
    const nomes = Object.fromEntries(this.sql.exec("SELECT used_by AS id, nome FROM invites WHERE used_by IS NOT NULL AND nome<>'' UNION ALL SELECT id, nome FROM users WHERE nome<>''").toArray().map((r) => [r.id, r.nome]));
    const vistos = new Set();
    const lista = this.sql.exec('SELECT * FROM opinioes ORDER BY dia DESC, em DESC, id').toArray().map((r) => {
      const velha = !!r.uid && vistos.has(r.uid);
      if (r.uid) vistos.add(r.uid);
      return { id: r.id, dia: r.dia, em: r.em || null, quem: r.uid ? nomes[r.uid] || r.nome || '' : null, nota: r.nota, rec: r.rec, temas: JSON.parse(r.temas || '[]'), txt: r.txt || '', ver: r.ver || '', nova: !r.lida, teste: !!r.teste, velha };
    });
    return { agora: Date.now(), hoje: spDate(new Date().toISOString()), lista };
  }
  opLidas(uid) { if (!this.isOwner(uid)) return null; this.sql.exec('UPDATE opinioes SET lida=? WHERE lida IS NULL', Date.now()); return { ok: true }; }
  opApaga(uid, id) { if (!this.isOwner(uid)) return null; this.sql.exec('DELETE FROM opinioes WHERE id=?', String(id)); return { ok: true }; }
  /* ---- família ---- */
  famDe(uid) { return this.sql.exec('SELECT fid, mid, ordem FROM fam_membros WHERE uid=?', uid).toArray()[0] || null; }
  famMembros(fid) { return this.sql.exec('SELECT mid, ordem, entrou FROM fam_membros WHERE fid=? ORDER BY ordem', fid).toArray(); }
  famQuantos(fid) { return this.sql.exec('SELECT COUNT(*) AS n FROM fam_membros WHERE fid=?', fid).one().n; }
  famLimpa() { this.sql.exec('DELETE FROM fam_convites WHERE expira<?', Date.now()); }
  // quantas vezes por dia cada conta pode criar código ou procurar um (código de 60 bits não se adivinha, mas não custa)
  famVez(uid, tipo, max) {
    const k = 'famvez:' + tipo + ':' + uid, dia = spDate(new Date().toISOString());
    let c = {}; try { c = JSON.parse(this.kv(k) || '{}'); } catch {}
    const n = c.dia === dia ? c.n : 0;
    if (n >= max) return false;
    this.setKv(k, JSON.stringify({ dia, n: n + 1 }));
    return true;
  }
  famPendentes(fid, uid) { this.famLimpa(); return this.sql.exec('SELECT expira, por FROM fam_convites WHERE fid=? ORDER BY criado', fid).toArray().map((r) => ({ expira: r.expira, meu: r.por === uid })); }
  // cria o código: quem ainda não tem família ganha uma, com ele dentro
  famConvite(uid, busca, emb, max) {
    this.famLimpa();
    if (!this.famVez(uid, 'conv', 12)) return { error: 'limite' };
    let f = this.famDe(uid);
    const agora = Date.now();
    if (!f) {
      f = { fid: b64u(rand(12)), mid: b64u(rand(6)), ordem: 0 };
      this.sql.exec('INSERT INTO fam_membros(uid,fid,mid,ordem,entrou) VALUES(?,?,?,?,?)', uid, f.fid, f.mid, 0, agora);
    }
    const pend = this.sql.exec('SELECT COUNT(*) AS n FROM fam_convites WHERE fid=?', f.fid).one().n;
    if (this.famQuantos(f.fid) + pend >= max) return { error: 'cheia', max };
    if (this.sql.exec('SELECT busca FROM fam_convites WHERE busca=?', busca).toArray().length) return { error: 'repetido' };
    const expira = agora + FAM_CONV_H * 3600e3;
    this.sql.exec('INSERT INTO fam_convites(busca,fid,por,emb,criado,expira) VALUES(?,?,?,?,?,?)', busca, f.fid, uid, emb, agora, expira);
    return { fid: f.fid, mid: f.mid, expira };
  }
  famVer(uid, busca) {
    this.famLimpa();
    if (!this.famVez(uid, 'ver', 40)) return { error: 'limite' };
    const c = this.sql.exec('SELECT fid, por, emb, expira FROM fam_convites WHERE busca=?', busca).toArray()[0];
    if (!c) return null;
    return { emb: JSON.parse(c.emb), expira: c.expira, membros: this.famQuantos(c.fid), meu: c.por === uid };
  }
  famCancela(uid, busca) { this.sql.exec('DELETE FROM fam_convites WHERE busca=? AND por=?', busca, uid); return { ok: true }; }
  famEntrar(uid, busca, max) {
    this.famLimpa();
    const c = this.sql.exec('SELECT fid, por FROM fam_convites WHERE busca=?', busca).toArray()[0];
    if (!c) return { error: 'convite' };
    if (c.por === uid) return { error: 'proprio' };
    const f = this.famDe(uid);
    if (f) return f.fid === c.fid ? { fid: f.fid, mid: f.mid, ordem: f.ordem } : { error: 'ja_tem' };
    const n = this.famQuantos(c.fid);
    if (!n) { this.sql.exec('DELETE FROM fam_convites WHERE busca=?', busca); return { error: 'convite' }; }
    if (n >= max) return { error: 'cheia', max };
    const ordem = this.sql.exec('SELECT COALESCE(MAX(ordem),0)+1 AS o FROM fam_membros WHERE fid=?', c.fid).one().o, mid = b64u(rand(6));
    this.sql.exec('INSERT INTO fam_membros(uid,fid,mid,ordem,entrou) VALUES(?,?,?,?,?)', uid, c.fid, mid, ordem, Date.now());
    this.sql.exec('DELETE FROM fam_convites WHERE busca=?', busca);
    return { fid: c.fid, mid, ordem };
  }
  // sair não precisa do aceite de ninguém. Com uma pessoa só, a família é desfeita
  famSair(uid) {
    const f = this.famDe(uid);
    if (!f) return null;
    this.sql.exec('DELETE FROM fam_membros WHERE uid=?', uid);
    this.sql.exec('DELETE FROM fam_convites WHERE fid=? AND por=?', f.fid, uid);
    const desfeita = this.famQuantos(f.fid) < 2;
    if (desfeita) { this.sql.exec('DELETE FROM fam_membros WHERE fid=?', f.fid); this.sql.exec('DELETE FROM fam_convites WHERE fid=?', f.fid); }
    return { fid: f.fid, mid: f.mid, desfeita };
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

/* ---------------- o espaço de cada família ----------------
   Só documentos cifrados no aparelho de quem gravou: {col, id, by (o membro), at, iv, ct}. O servidor não sabe o que é
   conta, sonho ou valor; sabe só quem gravou e quando. Do que é da família (FAM_JUNTO), qualquer membro muda; do que é
   de quem anotou (FAM_DONO), só ele, e some quando ele sai. */
export class FamiliaDO extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS docs(col TEXT, id TEXT, by TEXT, at INTEGER, iv TEXT, ct TEXT, PRIMARY KEY(col,id))');
  }
  todos() { return this.sql.exec('SELECT col, id, by, at, iv, ct FROM docs').toArray(); }
  gravar(mid, col, id, iv, ct) {
    const cur = this.sql.exec('SELECT by FROM docs WHERE col=? AND id=?', col, id).toArray()[0];
    if (cur && FAM_DONO.has(col) && cur.by !== mid) return { error: 'dono' };
    if (!cur && this.sql.exec('SELECT COUNT(*) AS n FROM docs').one().n >= FAM_DOCS_MAX) return { error: 'cheio' };
    this.sql.exec('INSERT INTO docs(col,id,by,at,iv,ct) VALUES(?,?,?,?,?,?) ON CONFLICT(col,id) DO UPDATE SET at=excluded.at, iv=excluded.iv, ct=excluded.ct', col, id, cur ? cur.by : mid, Date.now(), iv, ct);
    return { ok: true };
  }
  apagar(mid, col, id) {
    const cur = this.sql.exec('SELECT by FROM docs WHERE col=? AND id=?', col, id).toArray()[0];
    if (cur && FAM_DONO.has(col) && cur.by !== mid) return { error: 'dono' };
    this.sql.exec('DELETE FROM docs WHERE col=? AND id=?', col, id);
    return { ok: true };
  }
  sair(mid) { const cs = [...FAM_DONO]; this.sql.exec(`DELETE FROM docs WHERE by=? AND col IN (${cs.map(() => '?').join(',')})`, mid, ...cs); return { ok: true }; }
  apagarTudo() { this.sql.exec('DELETE FROM docs'); return { ok: true }; }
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
  // limite de uso da IA por pessoa e por dia
  aiTick(kind, max) {
    const day = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10), k = 'ai:' + kind;
    let c = {}; try { c = JSON.parse(this.meta(k) || '{}'); } catch {}
    const n = c.day === day ? c.n : 0;
    if (n >= max) return false;
    this.setMeta(k, JSON.stringify({ day, n: n + 1 }));
    return true;
  }
  // volume da conversa por pessoa e por dia, em letras: segura o gasto de quem manda todo pedido no teto de tamanho
  aiGasta(kind, n, max) {
    const day = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10), k = 'ai:v:' + kind;
    let c = {}; try { c = JSON.parse(this.meta(k) || '{}'); } catch {}
    const v = (c.day === day ? +c.v || 0 : 0) + Math.max(0, Math.round(+n || 0));
    if (v > max) return false;
    this.setMeta(k, JSON.stringify({ day, v }));
    return true;
  }
  rev() { return +(this.meta('rev') || 0); }
  // pro painel de convites: só se já guardou algo, se ligou banco, aviso e cofre. Nenhum dado sai daqui.
  sinais() { return { mexeu: this.rev() > 0, banco: !!this.bankCfg(), extrato: this.sql.exec("SELECT COUNT(*) AS n FROM docs WHERE col='extrato'").one().n > 0, avisos: this.subs().length > 0, cofre: !!this.meta('vault') }; }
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
  // com o cofre ligado, só entra documento embrulhado; o servidor não junta pedaços que não consegue ler
  locked(data) { return !!this.meta('vault') && !isEnv(data); }
  setState(data) {
    if (this.locked(data)) return { error: 'locked' };
    this.writeDoc('', 'state', data || {}); return { rev: this.bump() };
  }
  updateState(patch) {
    const cur = this.readDoc('', 'state') || {};
    if (this.meta('vault') || isEnv(cur)) return { error: 'locked' };
    this.writeDoc('', 'state', { ...cur, ...(patch || {}) }); return { rev: this.bump() };
  }
  checkCol(col, id) { if (!COLS.has(col) || !DOCID.test(id)) throw new Error('bad_path'); }
  put(col, id, data) {
    this.checkCol(col, id);
    const d = { ...(data || {}) }; delete d.id;
    if (this.locked(d)) return { error: 'locked' };
    this.writeDoc(col, id, d);
    if (col === 'alerts') this.prune('alerts', 300);
    if (col === 'chat') this.prune('chat', 400);
    return { rev: this.bump() };
  }
  update(col, id, patch) {
    this.checkCol(col, id);
    const cur = this.readDoc(col, id) || {};
    if (this.meta('vault') || isEnv(cur)) return { error: 'locked' };
    const d = { ...cur, ...(patch || {}) }; delete d.id; this.writeDoc(col, id, d); return { rev: this.bump() };
  }
  del(col, id) { this.checkCol(col, id); this.sql.exec('DELETE FROM docs WHERE col=? AND id=?', col, id); return { rev: this.bump() }; }
  // guarda os mais novos pela ordem de chegada (funciona com documento embrulhado também)
  prune(col, keep) {
    const n = this.sql.exec('SELECT COUNT(*) AS n FROM docs WHERE col=?', col).one().n;
    if (n <= keep) return;
    this.sql.exec('DELETE FROM docs WHERE col=? AND rowid IN (SELECT rowid FROM docs WHERE col=? ORDER BY rowid ASC LIMIT ?)', col, col, n - keep);
  }

  /* cofre: troca todos os documentos de uma vez, pelos embrulhados (ligar) ou pelos abertos (desligar) */
  vaultGet() { const v = this.meta('vault'); return v ? JSON.parse(v) : null; }
  docKeys() {
    return this.sql.exec('SELECT col, id FROM docs').toArray()
      .filter((r) => (r.col === '' && r.id === 'state') || COLS.has(r.col))
      .map((r) => r.col + '/' + r.id).sort();
  }
  checkSet(b, wantEnv) {
    if (!b || typeof b !== 'object') return 'bad';
    const keys = [], items = [];
    if (b.state != null) {
      if (wantEnv ? !isEnv(b.state) : isEnv(b.state) || typeof b.state !== 'object' || Array.isArray(b.state)) return 'bad';
      keys.push('/state'); items.push(['', 'state', b.state]);
    }
    for (const [col, arr] of Object.entries(b.cols || {})) {
      if (!COLS.has(col) || !Array.isArray(arr)) return 'bad';
      for (const d of arr) {
        const id = String((d && d.id) || '');
        if (!DOCID.test(id)) return 'bad';
        const x = { ...d }; delete x.id;
        if (wantEnv ? !isEnv(x) : isEnv(x)) return 'bad';
        keys.push(col + '/' + id); items.push([col, id, x]);
      }
    }
    keys.sort();
    const now = this.docKeys();
    if (keys.length !== now.length || keys.some((k, i) => k !== now[i])) return 'changed';
    return items;
  }
  vaultOk(v) {
    if (!v || typeof v !== 'object' || v.v !== 1 || typeof v.salt !== 'string' || !B64U.test(v.salt) || v.salt.length < 40 || v.salt.length > 64) return false;
    if (!Array.isArray(v.wraps) || !v.wraps.length || v.wraps.length > 10) return false;
    for (const w of v.wraps) {
      if (!w || (w.t !== 'pk' && w.t !== 'rc') || typeof w.iv !== 'string' || typeof w.w !== 'string' || !B64U.test(w.iv + w.w) || w.iv.length > 32 || w.w.length > 200) return false;
      if (w.t === 'pk' && (typeof w.cred !== 'string' || !B64U.test(w.cred) || !w.cred.length || w.cred.length > 1400)) return false;
    }
    // o código de recuperação é obrigatório; a chave do aparelho (Face ID) entra quando o aparelho deixa
    return JSON.stringify(v).length < 20000 && v.wraps.some((w) => w.t === 'rc');
  }
  vaultOn(b) {
    if (this.meta('vault')) return { error: 'exists' };
    if (!this.vaultOk(b && b.vault)) return { error: 'bad' };
    const items = this.checkSet(b, true);
    if (typeof items === 'string') return { error: items };
    const v = { v: 1, at: Date.now(), salt: b.vault.salt, wraps: b.vault.wraps.map((w) => (w.t === 'pk' ? { t: 'pk', cred: w.cred, iv: w.iv, w: w.w } : { t: 'rc', iv: w.iv, w: w.w })) };
    this.ctx.storage.transactionSync(() => {
      for (const [col, id, d] of items) this.writeDoc(col, id, d);
      this.setMeta('vault', JSON.stringify(v));
    });
    return { ok: true, rev: this.bump() };
  }
  vaultOff(b) {
    if (!this.meta('vault')) return { error: 'off' };
    const items = this.checkSet(b, false);
    if (typeof items === 'string') return { error: items };
    this.ctx.storage.transactionSync(() => {
      for (const [col, id, d] of items) this.writeDoc(col, id, d);
      this.delMeta('vault'); this.delMeta('pushcfg');
    });
    return { ok: true, rev: this.bump() };
  }
  // o mínimo que o aviso do banco precisa quando o resto está trancado: tom, tetos e as palavras do "gasto em cuidado" embaralhadas
  setPushCfg(c) {
    if (!this.meta('vault')) return { error: 'off' };
    if (!c || typeof c !== 'object') return { error: 'bad' };
    const out = {};
    if (['lata', 'firme', 'calmo', 'pistola'].includes(c.tom)) out.tom = c.tom;
    const bud = {};
    for (const [k, v] of Object.entries(c.budgets || {}).slice(0, 12)) if (/^[a-z]{2,16}$/.test(k) && Number.isFinite(+v) && +v >= 0 && +v <= 1e7) bud[k] = +v;
    out.budgets = bud;
    if (Array.isArray(c.cuidH) && c.cuidH.length && c.cuidH.length <= 8 && c.cuidH.every((h) => /^[0-9a-f]{64}$/.test(h))) out.cuidH = c.cuidH;
    // quem recebe o "cuidado", um código por pessoa (sha-256 com sal). Nem o nome, nem o que é, nem o que a pessoa contou vêm pra cá
    if (Array.isArray(c.cuidK) && c.cuidK.length && c.cuidK.length <= 60 && c.cuidK.every((h) => /^[0-9a-f]{64}$/.test(h)) && /^[0-9a-f]{16,64}$/.test(String(c.cuidS))) { out.cuidK = c.cuidK; out.cuidS = String(c.cuidS); }
    // dia de gasto zero: só se está ligado, desde quando e a hora (a resposta "era essencial" vale só pra aquela saída e fica no app)
    const z = c.zero;
    if (z && z.on === true && /^\d{4}-\d{2}-\d{2}$/.test(String(z.desde)) && Number.isFinite(+z.at)) out.zero = { on: true, desde: String(z.desde), at: +z.at };
    // o dia da próxima revisão das assinaturas: só a data, sem dizer de quais
    if (/^\d{4}-\d{2}-\d{2}$/.test(String(c.rev))) out.rev = String(c.rev);
    this.setMeta('pushcfg', JSON.stringify(out));
    return { ok: true };
  }
  exportAll() {
    const a = this.getAll();
    const assets = this.sql.exec('SELECT id, type, data FROM blobs').toArray().map((r) => ({ id: r.id, type: r.type, b64: toB64(r.data) }));
    return { version: 1, exportedAt: new Date().toISOString(), state: a.state, cols: a.cols, assets };
  }
  importAll(b) {
    let n = 0;
    const lock = !!this.meta('vault');
    if (b && b.state && typeof b.state === 'object') {
      if (lock) { if (!isEnv(b.state)) return { error: 'locked' }; this.writeDoc('', 'state', b.state); }
      else { const cur = this.readDoc('', 'state') || {}; this.writeDoc('', 'state', { ...cur, ...b.state }); }
      n++;
    }
    for (const [col, arr] of Object.entries((b && b.cols) || {})) {
      if (!COLS.has(col) || !Array.isArray(arr)) continue;
      for (const d of arr) { if (!d || !DOCID.test(String(d.id || ''))) continue; const x = { ...d }; delete x.id; if (lock && !isEnv(x)) continue; this.writeDoc(col, String(d.id), x); n++; }
    }
    for (const f of (b && Array.isArray(b.assets) ? b.assets : []).slice(0, 200)) {
      if (!f || !UUIDISH.test(String(f.id || '')) || !IMG.test(String(f.type || '')) || typeof f.b64 !== 'string' || f.b64.length > 2.6e6) continue;
      let buf; try { buf = fromB64(f.b64); } catch { continue; }
      this.sql.exec('INSERT OR REPLACE INTO blobs(id,type,data,created) VALUES(?,?,?,?)', String(f.id), f.type, buf, Date.now());
      n++;
    }
    return { imported: n, rev: this.bump() };
  }

  /* reiniciar do zero (só a dona, pra testar até o lançamento): apaga dados, fotos e o que o servidor
     já viu; mantém a conta, a chave, as notificações do aparelho, o cofre e os limites de uso do dia */
  resetAll(bank) {
    this.sql.exec('DELETE FROM docs');
    this.sql.exec('DELETE FROM blobs');
    this.sql.exec('DELETE FROM seen');
    const fica = (k) => k === 'rev' || k === 'push' || k === 'mortos' || k === 'vault' || k.startsWith('ai:') || (!bank && (k === 'bank' || k === 'pk' || k.startsWith('refreshAt')));
    for (const r of this.sql.exec('SELECT k FROM meta').toArray()) if (!fica(r.k)) this.delMeta(r.k);
    return { ok: true, rev: this.bump(), bank: !bank && !!this.bankCfg() };
  }

  /* banco (Pluggy) */
  bankCfg() {
    const raw = this.meta('bank');
    if (!raw) return null;
    const c = JSON.parse(raw), items = itemsOf(c);
    if (!items.length) return null;
    return { clientId: c.clientId, clientSecret: c.clientSecret, sec: fechado(c.sec) ? c.sec : undefined, items };
  }
  // o Client Secret fica guardado fechado (sec) quando o Worker tem o segredo BANK_KEY; sem ele, em texto, como antes
  saveBank(c) { this.setMeta('bank', JSON.stringify({ clientId: c.clientId, ...(c.sec ? { sec: c.sec } : { clientSecret: c.clientSecret }), items: c.items })); }
  // como guardar um Client Secret que acabou de chegar
  async guardaSeg(clientId, clientSecret) { return temChave(this.env) ? { sec: await fecha(this.env, clientSecret, ROT_SEG + clientId) } : { clientSecret }; }
  /* o acesso com o Client Secret aberto, só pra falar com a Pluggy. Registro de antes da cifra é regravado fechado aqui.
     Se o embrulho não abre (o BANK_KEY sumiu ou mudou), é como a Pluggy recusar: a pessoa conecta de novo. */
  async bankAberto() {
    const c = this.bankCfg();
    if (!c) return null;
    if (c.sec) {
      try {
        if (!temChave(this.env)) throw new Error('sem BANK_KEY');
        return { clientId: c.clientId, clientSecret: await abre(this.env, c.sec, ROT_SEG + c.clientId), items: c.items };
      } catch (e) { throw Object.assign(new Error('Não consegui abrir o acesso guardado ao banco'), { code: 'needs_reauth' }); }
    }
    if (temChave(this.env) && c.clientSecret) {
      const sec = await fecha(this.env, c.clientSecret, ROT_SEG + c.clientId), now = this.bankCfg();
      // só regrava se ninguém mexeu no registro enquanto a cifra era feita
      if (now && !now.sec && now.clientId === c.clientId && now.clientSecret === c.clientSecret) this.saveBank({ clientId: now.clientId, sec, items: now.items });
    }
    return { clientId: c.clientId, clientSecret: c.clientSecret, items: c.items };
  }
  // a chave temporária da Pluggy (vale umas 2 horas) segue a mesma regra
  async pkLer() {
    let o = null;
    try { o = JSON.parse(this.meta('pk') || 'null'); } catch { return null; }
    if (!o) return null;
    if (fechado(o.key)) {
      if (!temChave(this.env)) return null;
      try { o.key = await abre(this.env, o.key, ROT_PK + o.id); } catch { return null; }
    } else if (temChave(this.env)) return null; // guardada em texto antes da cifra: pede outra e grava fechada
    return o;
  }
  async pkGuardar(o) { this.setMeta('pk', JSON.stringify({ ...o, key: temChave(this.env) ? await fecha(this.env, o.key, ROT_PK + o.id) : o.key })); }
  bankInfo() {
    const c = this.bankCfg();
    if (!c) return { connected: false, banks: [], max: MAXB };
    const banks = c.items.map((x) => ({ itemId: x.itemId, institution: temNome(x.institution) ? x.institution : '' }));
    return { connected: true, clientId: c.clientId.slice(0, 8) + '…', itemId: banks[0].itemId, institution: banks[0].institution, banks, max: MAXB };
  }
  /* o nome do banco achado depois de conectar (pelo código de compensação das contas) fica guardado */
  nomeBanco(itemId, nome) {
    const c = this.bankCfg();
    if (!c || !nome || !c.items.some((x) => x.itemId === itemId && x.institution !== nome)) return;
    this.saveBank({ ...c, items: c.items.map((x) => (x.itemId === itemId ? { ...x, institution: nome } : x)) });
  }
  dropRefresh(c) { for (const x of (c ? c.items : [])) this.delMeta('refreshAt:' + x.itemId); this.delMeta('refreshAt'); }
  /* a Pluggy aceitou o Client ID e o Client Secret agora há pouco? A chave dela só fica guardada quando aceita, e vale
     100 minutos. Se aceitou e mesmo assim recusou a leitura, o problema é o Item ID, não o acesso */
  pluggyAceitou() { try { return JSON.parse(this.meta('pk')).exp > Date.now() + 99 * 60e3; } catch { return false; } }
  async setBank(b) {
    const cfg = { clientId: String(b.clientId || '').trim(), clientSecret: String(b.clientSecret || '').trim(), itemId: String(b.itemId || '').trim() };
    if (!UUIDISH.test(cfg.clientId) || cfg.clientSecret.length < 8 || cfg.clientSecret.length > 200 || !UUIDISH.test(cfg.itemId)) return { error: { code: 'format', message: 'Confere os três campos: parece que falta um pedaço.' } };
    this.delMeta('pk');
    try {
      const v = await validate(cfg, this);
      const seg = await this.guardaSeg(cfg.clientId, cfg.clientSecret);
      const old = this.bankCfg();
      // mesma conta da Pluggy (só trocou o segredo ou reconectou um banco): os outros bancos continuam
      if (old && old.clientId === cfg.clientId) {
        const items = old.items.map((x) => (x.itemId === cfg.itemId ? { ...x, institution: v.institution } : x));
        if (!items.some((x) => x.itemId === cfg.itemId)) {
          if (items.length >= MAXB) return { error: { code: 'limit', message: `Dá pra conectar até ${MAXB} bancos.` } };
          items.push({ itemId: cfg.itemId, institution: v.institution, fresh: true });
        }
        this.saveBank({ clientId: cfg.clientId, ...seg, items });
        return { ok: true, ...v, banks: items.length };
      }
      this.dropRefresh(old);
      this.saveBank({ clientId: cfg.clientId, ...seg, items: [{ itemId: cfg.itemId, institution: v.institution }] });
      this.delMeta('seeded'); this.delMeta('vigia'); this.delMeta('saude');
      this.sql.exec('DELETE FROM seen');
      return { ok: true, ...v, banks: 1 };
    } catch (e) {
      const entrou = this.pluggyAceitou();
      this.delMeta('pk');
      if (e.code === 'needs_reauth' && entrou) return { error: { code: 'item', message: 'A Pluggy não liberou esse Item ID.' } };
      return { error: { code: e.code || 'server', message: e.code === 'needs_reauth' ? 'A Pluggy não aceitou o Client ID e o Client Secret.' : e.code === 'not_found' ? 'Não achei essa conexão (Item ID) na sua conta da Pluggy.' : 'Não deu pra falar com a Pluggy agora. Tenta de novo.' } };
    }
  }
  clearBank() { this.dropRefresh(this.bankCfg()); this.delMeta('bank'); this.delMeta('pk'); this.delMeta('seeded'); this.delMeta('vigia'); this.delMeta('saude'); return { ok: true }; }
  /* outro banco, com o mesmo acesso da Pluggy */
  async addBank(b) {
    const c = this.bankCfg();
    if (!c) return { error: { code: 'not_configured', message: 'Conecte o primeiro banco antes.' } };
    const itemId = String(b?.itemId || '').trim();
    if (!UUIDISH.test(itemId)) return { error: { code: 'format', message: 'Confere o Item ID: parece que falta um pedaço.' } };
    if (c.items.some((x) => x.itemId === itemId)) return { error: { code: 'dup', message: 'Esse banco já está conectado.' } };
    if (c.items.length >= MAXB) return { error: { code: 'limit', message: `Dá pra conectar até ${MAXB} bancos.` } };
    try {
      const a = await this.bankAberto();
      if (!a) return { error: { code: 'not_configured', message: 'Conecte o primeiro banco antes.' } };
      const v = await validate({ clientId: a.clientId, clientSecret: a.clientSecret, itemId }, this);
      const now = this.bankCfg();
      if (!now) return { error: { code: 'not_configured', message: 'Conecte o primeiro banco antes.' } };
      if (now.items.some((x) => x.itemId === itemId)) return { error: { code: 'dup', message: 'Esse banco já está conectado.' } };
      if (now.items.length >= MAXB) return { error: { code: 'limit', message: `Dá pra conectar até ${MAXB} bancos.` } };
      // o primeiro olhar desse banco só marca o que já existe, pra não chegar uma enxurrada de avisos
      now.items.push({ itemId, institution: v.institution, fresh: true });
      this.saveBank(now);
      return { ok: true, ...v, banks: now.items.length };
    } catch (e) {
      if (e.code === 'needs_reauth' && this.pluggyAceitou()) return { error: { code: 'item', message: 'A Pluggy não liberou esse Item ID.' } };
      return { error: { code: e.code || 'server', message: e.code === 'needs_reauth' ? 'A Pluggy não aceitou o acesso guardado. Troque os códigos.' : e.code === 'not_found' ? 'Não achei essa conexão (Item ID) na sua conta da Pluggy.' : 'Não deu pra falar com a Pluggy agora.' } };
    }
  }
  delBank(itemId) {
    const c = this.bankCfg();
    if (!c) return { ok: true, banks: 0 };
    const items = c.items.filter((x) => x.itemId !== String(itemId || ''));
    if (items.length === c.items.length) return { error: { code: 'not_found', message: 'Esse banco não está conectado.' } };
    this.delMeta('refreshAt:' + itemId);
    if (!items.length) { this.clearBank(); return { ok: true, banks: 0 }; }
    this.saveBank({ ...c, items });
    return { ok: true, banks: items.length };
  }
  async bank(tool, input) {
    this._itens = new Map(); // o mesmo item, lido duas vezes no mesmo pedido, vai uma vez só na Pluggy
    const c = this.bankCfg();
    if (!c) return tool === 'list_connections' ? { payload: { items: [], next_cursor: null } } : { error: { code: 'not_configured', message: 'Banco não conectado' } };
    try {
      const a = await this.bankAberto();
      if (!a) return tool === 'list_connections' ? { payload: { items: [], next_cursor: null } } : { error: { code: 'not_configured', message: 'Banco não conectado' } };
      if (tool === 'list_connections') {
        const pediu = await maybeRefresh(a, this, !!(input && input.atualizar));
        return { payload: await bankCall(a, this, tool, { pediu }) };
      }
      return { payload: await bankCall(a, this, tool, input || {}) };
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
    if (!sub || typeof sub.endpoint !== 'string' || sub.endpoint.length > 1000 || !pushOk(sub.endpoint, this.env.DEV_PUSH === '1') || !sub.keys || typeof sub.keys.p256dh !== 'string' || typeof sub.keys.auth !== 'string' || !sub.keys.p256dh || !sub.keys.auth || sub.keys.p256dh.length > 200 || sub.keys.auth.length > 100) return { error: { code: 'bad_sub', message: 'Inscrição inválida' } };
    // endereço que a Apple ou o Google já disseram que morreu: o app tem que pedir um novo
    if (this.mortos().includes(sub.endpoint)) return { ok: false, morto: true };
    const list = this.subs().filter((s) => s.endpoint !== sub.endpoint);
    list.push({ endpoint: sub.endpoint, expirationTime: null, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth } });
    this.setMeta('push', JSON.stringify(list.slice(-5)));
    return { ok: true, devices: Math.min(list.length, 5) };
  }
  mortos() { return JSON.parse(this.meta('mortos') || '[]'); }
  // troca da chave: os aparelhos que saíram não recebem mais aviso (o que ficou se inscreve de novo sozinho)
  subsLimpa() { this.setMeta('push', '[]'); return { ok: true }; }
  /* manda cada aviso pra cada aparelho. Um aviso que não chegou em nenhum por falha de passagem (rede, 429, 5xx)
     vai pra fila e sai na próxima volta da vigia; aparelho que não existe mais sai da lista. */
  async sendPush(msgs, daFila = false) {
    const subs = this.subs();
    if (!subs.length) return { sent: 0, devices: 0 };
    const R = reg(this.env);
    const v = await R.vapid();
    const keys = { subject: (await R.origin()) || 'mailto:gestor@example.org', publicKey: v.publicKey, privateKey: v.privateKey };
    const mortos = new Set(), chegou = msgs.map(() => false), depois = msgs.map(() => false);
    let sent = 0, recusa = '';
    for (const sub of subs) {
      for (const [i, m] of msgs.entries()) {
        try {
          const payload = await buildPushPayload({ data: m, options: { ttl: 12 * 3600, urgency: 'high' } }, sub, keys);
          // só em teste local: o receptor de mentira roda sem https
          const to = this.env.DEV_PUSH === '1' ? sub.endpoint.replace(/^https:\/\/127\.0\.0\.1:/, 'http://127.0.0.1:') : sub.endpoint;
          const r = await fetch(to, payload);
          if (r.ok) { sent++; chegou[i] = true; continue; }
          const txt = r.status === 404 || r.status === 410 ? '' : (await r.text()).slice(0, 200);
          // 404 e 410: o aparelho saiu. VapidPkHashMismatch e BadDeviceToken (Apple): a inscrição não vale mais
          if (r.status === 404 || r.status === 410 || /VapidPkHashMismatch|BadDeviceToken|Unregistered/.test(txt)) { mortos.add(sub.endpoint); break; }
          if (r.status === 429 || r.status >= 500) depois[i] = true;
          recusa = String(r.status);
          console.error('push recusado', r.status, txt);
        } catch (e) { depois[i] = true; recusa = 'rede'; console.error('push falhou', e && (e.stack || e.message)); }
      }
    }
    // a lista pode ter mudado enquanto os avisos saíam (aparelho novo se inscrevendo): tira só os que morreram
    if (mortos.size) {
      this.setMeta('push', JSON.stringify(this.subs().filter((s) => !mortos.has(s.endpoint))));
      this.setMeta('mortos', JSON.stringify([...this.mortos(), ...mortos].slice(-10)));
    }
    if (sent) this.anota({ aviso: Date.now(), recusa: '' });
    else if (recusa) this.anota({ recusa });
    const falta = msgs.filter((m, i) => !chegou[i] && depois[i]);
    if (falta.length && !daFila) this.setMeta('fila', JSON.stringify([...this.fila(), ...falta.map((m) => ({ m, at: Date.now() }))].slice(-12)));
    return { sent, devices: subs.length - mortos.size, ...(falta.length ? { fila: falta.length } : {}), falta: daFila ? falta : undefined };
  }
  fila() { return JSON.parse(this.meta('fila') || '[]'); }
  // o que não saiu na volta passada; depois de 12 h não adianta mais avisar (continua no app)
  async entregaFila() {
    const tudo = this.fila(); if (!tudo.length) return;
    this.delMeta('fila');
    const vale = tudo.filter((x) => Date.now() - x.at < 12 * 3600e3); if (!vale.length) return;
    const r = await this.sendPush(vale.map((x) => x.m), true), volta = new Set(r.falta || []);
    const resta = vale.filter((x) => volta.has(x.m));
    if (resta.length) this.setMeta('fila', JSON.stringify([...resta, ...this.fila()].slice(-12)));
  }
  pushTest() { return this.sendPush([{ title: 'Notificações ligadas', body: 'É assim que os avisos do Dito vão chegar.', tag: 'teste', url: '/#inicio' }]); }

  /* a vigia: roda sozinha de 15 em 15 minutos, das 7h às 23h, com o app aberto ou fechado.
     Primeiro só pergunta a hora do último dado de cada banco, que é barato. Se mudou, lê as movimentações e avisa
     do que é novo; se não mudou, para por aí. Mesmo sem mudança, lê tudo de novo a cada 6 h, por garantia. */
  estado() { return JSON.parse(this.meta('vigia') || '{}'); }
  anota(p) { this.setMeta('vigia', JSON.stringify({ ...this.estado(), ...p })); }
  async pushEstado() {
    const v = this.estado(), n = this.subs().length;
    return { aparelhos: n, olhou: v.olhou || null, banco: v.banco || null, aviso: v.aviso || null, diario: !!v.diario, recusa: v.recusa || '', fila: this.fila().length, conectado: !!this.bankCfg() };
  }
  async checkin(sozinha = false) {
    this._itens = new Map();
    const c = this.bankCfg();
    if (!c) return { skip: 'sem banco' };
    // registro de antes da cifra: a rotina fecha, mesmo de quem não tem aviso ligado nem abre o app
    if (c.clientSecret && temChave(this.env)) { try { await this.bankAberto(); } catch (e) { /* segue: a leitura de baixo avisa */ } }
    if (!this.subs().length) return { skip: 'sem notificação' };
    await this.entregaFila();
    const today = spDate(new Date().toISOString()), ym = today.slice(0, 7);
    await this.lembra(today);
    const d3 = spDate(new Date(Date.now() - 3 * 864e5).toISOString());
    const from = d3 < ym + '-01' ? d3 : ym + '-01';
    // o acesso ao banco, aberto uma vez só pra volta inteira (com o BANK_KEY ele fica guardado cifrado)
    let est, a;
    try {
      a = await this.bankAberto();
      if (!a) return { skip: 'sem banco' };
      est = await estadoDe(a, this); await maybeRefresh(a, this);
    } catch (e) { return { error: e.code || 'server' }; }
    const v0 = this.estado(), vivos = est.filter((x) => x.em), marca = est.map((x) => x.itemId + '@' + (x.em || '')).join(' ');
    this.anota({ olhou: Date.now(), banco: vivos.map((x) => x.em).sort().pop() || v0.banco || null, diario: vivos.length > 0 && vivos.every((x) => x.diario) });
    await this.saude(est);
    if (sozinha && this.meta('seeded') && !c.items.some((x) => x.fresh) && marca === v0.marca && Date.now() - (v0.leu || 0) < 6 * 3600e3) return { skip: 'sem dado novo' };
    let tx, avisos = [];
    try {
      const r = await bankCall(a, this, 'open_finance_list_transactions', { start_date: from, end_date: today });
      tx = r.items; avisos = r.avisos || [];
    } catch (e) { return { error: e.code || 'server' }; }
    // só dá o dado por visto quando a leitura veio inteira e nenhum banco está no meio de uma busca
    this.anota(avisos.length || est.some((x) => x.lendo || x.erro) ? { leu: Date.now(), marca: '' } : { leu: Date.now(), marca });
    const seen = new Set(this.sql.exec('SELECT id FROM seen').toArray().map((r) => r.id));
    const first = !this.meta('seeded');
    const falhou = new Set(avisos.map((a) => a.connection_id));
    const novos = new Set(c.items.filter((x) => x.fresh).map((x) => x.itemId));
    const recent = tx.filter((t) => t.date >= d3);
    const news = first ? [] : recent.filter((t) => !seen.has(t.transaction_id) && !novos.has(t.connection_id));
    for (const t of recent) if (!seen.has(t.transaction_id)) this.sql.exec('INSERT OR IGNORE INTO seen(id,at) VALUES(?,?)', t.transaction_id, Date.now());
    this.sql.exec('DELETE FROM seen WHERE at<?', Date.now() - 60 * 864e5);
    if (novos.size) { const now = this.bankCfg(); if (now) { now.items = now.items.map((x) => (x.fresh && !falhou.has(x.itemId) ? { itemId: x.itemId, institution: x.institution } : x)); this.saveBank(now); } }
    if (first) { this.setMeta('seeded', '1'); return { seeded: recent.length }; }
    if (!news.length) return { news: 0 };
    let st = this.readDoc('', 'state') || {}, ck = null;
    if (isEnv(st)) {
      // trancado: usa só o tom e os tetos; o "gasto em cuidado" é achado comparando palavras embaralhadas
      const pc = JSON.parse(this.meta('pushcfg') || 'null') || {};
      st = { perfil: { tom: pc.tom }, budgets: pc.budgets || {}, zero: pc.zero || null };
      const v = this.vaultGet();
      if (pc.cuidH && pc.cuidH.length && v) {
        const memo = new Map();
        const h = async (w) => { if (!memo.has(w)) memo.set(w, await sha256(v.salt + ':' + w)); return memo.get(w); };
        for (const t of tx) {
          const ws = norm(t.description).split(/[^A-Z0-9]+/).filter((w) => w.length >= 2);
          const hs = new Set(await Promise.all(ws.map(h)));
          t._cuid = pc.cuidH.every((x) => hs.has(x));
        }
      }
      if (pc.cuidK) ck = { h: pc.cuidK, s: pc.cuidS };
    } else if (st.cuidado && Array.isArray(st.cuidado.h)) ck = st.cuidado;
    // "cuidado" pelo código de quem recebe (com o cofre ligado ou não): o aviso sai sem nome e sem valor
    if (ck && ck.h.length && typeof ck.s === 'string') {
      const hs = new Set(ck.h.slice(0, 60)), memo = new Map();
      for (const t of tx) {
        const c = chavePix(t.description);
        if (!c) continue;
        if (!memo.has(c)) memo.set(c, hs.has(await sha256(ck.s + ':' + c)));
        if (memo.get(c)) t._cuid = true;
      }
    }
    // dia de gasto zero: o app marca; uma entrada de dinheiro de verdade depois disso desliga até o app olhar de novo
    let zero = st.zero && st.zero.on ? { desde: String(st.zero.desde || today), at: +st.zero.at || 0 } : null;
    if (zero && tx.some((t) => entrada(t) && (Date.parse(t.transacted_at || t.date) || 0) > zero.at)) zero = null;
    news.sort((a, b) => String(a.transacted_at).localeCompare(String(b.transacted_at)));
    let msgs = buildPushes(news, tx, st, ym, { today, zero }).map((m) => ({ ...m, url: '/#inicio' }));
    if (msgs.length > 3) {
      // muita coisa junta: as perguntas do dia zero vêm separadas (até duas), o resto vira um resumo
      const z = msgs.filter((m) => m.zero).slice(0, 2), resto = msgs.filter((m) => !z.includes(m));
      msgs = resto.length > 1 ? [...z, { title: `${resto.length} movimentações novas`, body: resto.slice(0, 2).map((m) => m.title).join(' · ') + (resto.length > 2 ? ' e mais.' : '.') + ' Abre o app pra ver.', tag: 'resumo', url: '/#inicio' }] : [...z, ...resto];
    }
    msgs = msgs.map(({ zero: _z, ...m }) => m);
    if (!msgs.length) return { news: news.length, sent: 0 };
    const { falta: _f, ...env } = await this.sendPush(msgs);
    return { news: news.length, ...env };
  }
  // a revisão das assinaturas e os recaps (as regras estão no alerts.js). Com o cofre ligado, só a data da revisão vem do app
  async lembra(hoje) {
    const st = this.readDoc('', 'state') || {}, rev = isEnv(st) ? (JSON.parse(this.meta('pushcfg') || 'null') || {}).rev : proxRev(st);
    const dev = this.env.DEV_PUSH === '1';
    if (dev && !st.lembraTeste) return; // nos testes, só quando o teste pede: senão, em janeiro, sairia um aviso a mais
    const h = dev ? 12 : new Date(Date.now() - 3 * 3600e3).getUTCHours(), r = lembretes({ hoje, h, rev, ja: JSON.parse(this.meta('lembrou') || '{}') });
    if (!r.msgs.length) return;
    this.setMeta('lembrou', JSON.stringify(r.ja));
    await this.sendPush(r.msgs);
  }
  /* a leitura parou? A pessoa tem que saber, senão acha que está tudo certo e o silêncio é que é o problema.
     Um aviso por problema e por banco, repetido só depois de 3 dias se continuar igual. */
  async saude(est) {
    const g = JSON.parse(this.meta('saude') || '{}'), n = {}, msgs = [];
    for (const x of est) {
      const m = avisoBanco(x);
      if (!m) { if (x.erro && g[x.itemId]) n[x.itemId] = g[x.itemId]; continue; } // falha de passagem não apaga nem cria aviso
      const a = g[x.itemId];
      if (a && a.k === m.k && Date.now() - a.at < 3 * 864e5) { n[x.itemId] = a; continue; }
      n[x.itemId] = { k: m.k, at: Date.now() };
      msgs.push({ title: m.title, body: m.body, tag: 'banco-' + m.k, url: '/#inicio' });
    }
    if (JSON.stringify(g) !== JSON.stringify(n)) this.setMeta('saude', JSON.stringify(n));
    if (msgs.length) await this.sendPush(msgs);
  }
}

/* ---------------- rotas ---------------- */
/* O corpo do pedido é lido contando os bytes. Antes o limite olhava só o cabeçalho content-length, que não vem quando
   o corpo é mandado aos pedaços: um pedido de qualquer tamanho passava, até nas rotas que não pedem chave. */
const grande = () => Object.assign(new Error('Pedido grande demais'), { code: 'too_big' });
async function readBytes(req, max) {
  if (+(req.headers.get('content-length') || 0) > max) throw grande();
  if (!req.body) return new Uint8Array(0);
  const rd = req.body.getReader(), partes = [];
  let n = 0;
  for (;;) {
    const { done, value } = await rd.read();
    if (done) break;
    n += value.byteLength;
    if (n > max) { rd.cancel().catch(() => {}); throw grande(); }
    partes.push(value);
  }
  const out = new Uint8Array(n);
  let o = 0;
  for (const p of partes) { out.set(p, o); o += p.byteLength; }
  return out;
}
async function readBody(req, max = 2e6) {
  const b = await readBytes(req, max);
  if (!b.byteLength) return {};
  try { const j = JSON.parse(new TextDecoder().decode(b)); return j && typeof j === 'object' ? j : {}; } catch { return {}; }
}

// o aviso não leva nome nem texto: a tela bloqueada do celular não é lugar pra isso
/* quem conversa com o Dito: com a chave da Anthropic, só a conta principal, até CHAT_ABERTO valer 1 (variável da Cloudflare) */
// tetos do mês, em dólar: TETO_IA pro app inteiro e TETO_IA_PESSOA por conta (variáveis da Cloudflare; sem elas, 80 e 2)
const tetoIA = (v, padrao) => { const n = parseFloat(v); return Math.round((n >= 0 ? n : padrao) * 1e6); };
const iaPode = (env, u) => !!env.DEV_AI || (!!env.ANTHROPIC_API_KEY && (u.role === 'owner' || env.CHAT_ABERTO === '1'));
const opAviso = (a) => ({ title: a.novas > 1 ? `${a.novas} opiniões novas sobre a Desatou` : 'Opinião nova sobre a Desatou', body: a.novas > 1 || a.rec == null ? 'Toque pra ler.' : `Recomendaria: ${a.rec} de 10. Toque pra ler.`, tag: 'opiniao', url: '/#opinioes' });
/* quem está pedindo, pro limite de tentativas: o IP que a Cloudflare informa. No IPv6 vale a rede (/64), porque cada
   aparelho troca o resto do endereço quando quer. Sai daqui só o hash. No servidor de teste, x-dev-ip faz as vezes do IP. */
const rede6 = (ip) => {
  const [a, b] = ip.split('::'), h = a ? a.split(':') : [], t = b ? b.split(':') : [];
  const g = b === undefined ? h : [...h, ...Array(Math.max(0, 8 - h.length - t.length)).fill('0'), ...t];
  return g.slice(0, 4).map((x) => x.replace(/^0+(?=.)/, '')).join(':');
};
async function quemPede(req, env) {
  const ip = String((env.DEV_PUSH === '1' && req.headers.get('x-dev-ip')) || req.headers.get('cf-connecting-ip') || 'sem-ip').trim().toLowerCase();
  return (await sha256('tent:' + (ip.includes(':') ? rede6(ip) : ip))).slice(0, 32);
}
const muitas = (espera) => {
  const min = Math.max(1, Math.ceil(espera / 60));
  return json({ error: { code: 'limite', message: `Muitas tentativas seguidas. Tenta de novo em ${min === 1 ? '1 minuto' : min + ' minutos'}.` } }, 429, { 'retry-after': String(espera) });
};

async function who(req, env, allowCookie) {
  let tok = null;
  const h = req.headers.get('authorization') || '';
  if (h.startsWith('Bearer ')) tok = h.slice(7).trim();
  if (!tok && allowCookie) { const m = (req.headers.get('cookie') || '').match(/(?:^|;\s*)gt=([^;]+)/); if (m) tok = decodeURIComponent(m[1]); }
  if (!tok || tok.length < 20 || tok.length > 200) return null;
  const u = await reg(env).userFor(await sha256(tok));
  return u ? { ...u, tok } : null;
}

async function api(req, env, url, ctx) {
  const p = url.pathname.slice(5).split('/').filter(Boolean);
  const m = req.method;
  const R = reg(env);
  if (p[0] === 'register' && m === 'POST') {
    const b = await readBody(req, 2e3);
    const ap = await aparelhoDe(req);
    const r = await R.register(String(b.invite || ''), url.origin, await quemPede(req, env), ap.dh);
    if (r.error === 'limite') return muitas(r.espera);
    if (r.error) return fail(r.error, r.error === 'invite_used' ? 'Esse convite já foi usado.' : 'Não achei esse convite.', 403);
    return comAparelho(json({ ok: true, token: r.token, role: r.role }, 200, { 'set-cookie': cookie(r.token) }), ap);
  }
  if (p[0] === 'login' && m === 'POST') {
    const b = await readBody(req, 2e3);
    const tok = String(b.token || '').trim();
    const e = await R.entrar(tok.length >= 20 && tok.length <= 200 ? await sha256(tok) : null, await quemPede(req, env));
    if (e.error === 'limite') return muitas(e.espera);
    const u = e.user;
    if (!u) return fail('bad_token', 'Não achei essa chave.', 401);
    await R.setOrigin(url.origin);
    const ap = await aparelhoDe(req);
    if (!ap.novo) await R.aparelho(u.id, ap.dh);
    return comAparelho(json({ ok: true, role: u.role }, 200, { 'set-cookie': cookie(tok) }), ap);
  }
  // o link do convite foi aberto. Responde igual pra qualquer código, pra não servir de teste de convite
  if (p[0] === 'convite' && p[1] === 'visto' && m === 'POST') {
    const c = String((await readBody(req, 1e3)).code || '').toUpperCase();
    if (/^[A-Z0-9]{6}$/.test(c)) await R.conviteVisto(c);
    return json({ ok: true });
  }
  if (p[0] === 'push' && p[1] === 'key' && m === 'GET') return json({ key: (await R.vapid()).publicKey });
  // o iPhone separa o Safari do app da Tela de Início. Quem entrou pelo Safari e depois adicionou o ícone leva o
  // cookie junto (o iPhone copia os cookies na hora), e o app recupera a chave por aqui. Sem cookie, volta vazio.
  if (p[0] === 'a' && p[1] === 'sessao' && m === 'GET') {
    const s = await who(req, env, true);
    return json({ token: s ? s.tok : null });
  }
  // sair: apaga o cookie da conta neste aparelho, pra ele não trazer a conta de volta
  if (p[0] === 'a' && p[1] === 'sair' && m === 'POST') return json({ ok: true }, 200, { 'set-cookie': 'gt=; Path=/api/a/; Max-Age=0; HttpOnly; Secure; SameSite=Strict' });
  // manifesto com o convite no endereço de abertura: o app da Tela de Início já abre com o código preenchido
  if (p[0] === 'manifest' && m === 'GET') {
    const c = String(url.searchParams.get('convite') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
    const mf = { name: 'Desatou', short_name: 'Desatou', description: 'Uma conta de cada vez.', start_url: c.length >= 6 ? '/?convite=' + c : '/', scope: '/', display: 'standalone', background_color: '#34116C', theme_color: '#09090d', lang: 'pt-BR',
      icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] };
    return new Response(JSON.stringify(mf), { headers: { 'content-type': 'application/manifest+json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
  }

  const isImg = p[0] === 'a' && m === 'GET';
  const u = await who(req, env, isImg);
  if (!u) return fail('auth', 'Entre de novo.', 401);
  const U = userStub(env, u.id);
  switch (p[0]) {
    case 'me': {
      // sem a chave da Anthropic, a conta principal conversa com a versão de teste, de graça (Workers AI)
      const teste = !env.ANTHROPIC_API_KEY && !env.DEV_AI && u.role === 'owner' && cfPode(env);
      // aparelhoNovo: o cookie do aparelho acabou de ser entregue; o app pergunta de novo, já com ele, e aí o aparelho é anotado
      const ap = await aparelhoDe(req), principal = !ap.novo && (await R.aparelho(u.id, ap.dh)).orig;
      return comAparelho(json({ role: u.role, ia: iaPode(env, u) || teste, ...(teste ? { iaTeste: true } : {}), ...(principal ? { trocaChave: true } : {}), ...(ap.novo ? { aparelhoNovo: true } : {}) }, 200, { 'set-cookie': cookie(u.tok) }), ap);
    }
    // trocar a chave de acesso: só do aparelho principal. O corpo traz o hash (sha-256) da chave nova, que nasce no aparelho
    case 'chave': if (m === 'POST') {
      const th = String((await readBody(req, 1e3)).th || ''), ga = gaDe(req);
      if (!HEX64.test(th)) return fail('bad', 'Pedido inválido.');
      const r = ga ? await R.trocaChave(u.id, await sha256('aparelho:' + ga), th) : { error: 'aparelho' };
      if (r.error === 'aparelho') return fail('aparelho', 'A chave só troca no aparelho principal da conta: o primeiro em que você entrou.', 403);
      if (r.error === 'limite') return fail('limite', 'Muitas trocas hoje. Amanhã dá de novo.', 429);
      if (r.error) return fail('bad', 'Não deu pra trocar a chave. Tenta de novo.', 409);
      // os avisos param em todos os aparelhos; o que fez a troca se inscreve de novo em seguida. Se isso falhar, a troca já valeu
      try { await U.subsLimpa(); } catch (e) { console.error('troca da chave: não limpou os avisos', e && e.message); }
      return json({ ok: true });
    } break;
    case 'reset': {
      if (m !== 'POST') break;
      if (u.role !== 'owner') return fail('forbidden', 'Só quem criou o app pode reiniciar.', 403);
      const b = await readBody(req);
      await famSai(env, u.id);
      return json(await U.resetAll(b && b.bank !== false));
    }
    case 'invite': if (m === 'POST') {
      const r = await R.createInvite(u.id);
      if (r.code) return json({ code: r.code });
      return fail('forbidden', r.error === 'sem_convites' ? 'Seus 3 convites já foram criados.' : 'Só a conta principal e os fundadores podem convidar.', 403);
    } else if (m === 'DELETE' && p[1] && !p[2]) {
      // revogar um convite que ninguém usou (Seus convites): só a conta principal, e a conta sai da sessão
      if (u.role !== 'owner') return fail('forbidden', 'Só a conta principal revoga convite.', 403);
      const c = String(p[1]).toUpperCase();
      const r = /^[A-Z0-9]{6}$/.test(c) ? await R.revogaConvite(u.id, c) : { error: 'convite' };
      if (r.ok) return json({ ok: true });
      if (r.error === 'usado') return fail('usado', 'Essa pessoa já entrou com esse convite.', 409);
      return r.error === 'forbidden' ? fail('forbidden', 'Só a conta principal revoga convite.', 403) : fail('convite', 'Não achei esse convite.', 404);
    } break;
    case 'uso': if (m === 'POST') {
      await R.usar(u.id, (await readBody(req, 1e3)) || {});
      // quem está nas etapas de fundador vira fundador na hora em que completa, mesmo sem abrir a página
      if (await R.fundPendente(u.id)) await R.fundador(u.id, await U.sinais(), plusDesde(env));
      return json({ ok: true });
    } break;
    case 'fundador': if (m === 'GET') return json(await R.fundador(u.id, await U.sinais(), plusDesde(env))); break;
    case 'familia': {
      const fam = await R.famDe(u.id), FS = fam ? famStub(env, fam.fid) : null;
      const MSG = { limite: 'Muitas tentativas hoje. Amanhã dá de novo.', cheia: `A família já tem ${FAM_MAX} pessoas, contando os códigos em aberto.`, repetido: 'Esse código já existe. Crie outro.',
        convite: 'Esse código não vale mais: já foi usado, passou de 48 horas ou a família foi desfeita. Peça um novo.', proprio: 'Esse código é seu. Mande pra quem vai entrar.',
        ja_tem: 'Você já está numa família. Pra entrar em outra, saia da sua primeiro.' };
      const erro = (e) => fail(e, MSG[e] || 'Não deu certo.', e === 'limite' ? 429 : e === 'convite' ? 404 : 409);
      if (!p[1]) {
        if (m !== 'GET') break;
        if (!fam) return json({ familia: null });
        const [membros, docs, convites] = await Promise.all([R.famMembros(fam.fid), FS.todos(), R.famPendentes(fam.fid, u.id)]);
        return json({ familia: { fid: fam.fid, eu: fam.mid, max: FAM_MAX, gratis: FAM_GRATIS, membros, convites, docs } });
      }
      if (p[1] === 'convite') {
        if (!p[2] && m === 'POST') {
          const b = await readBody(req, 8e3);
          if (!HEX64.test(String(b.busca || '')) || !famCifra(b.emb) || b.emb.ct.length > 2000) return fail('bad', 'Código inválido.');
          const r = await R.famConvite(u.id, b.busca, JSON.stringify(b.emb), FAM_MAX);
          return r.error ? erro(r.error) : json(r);
        }
        if (p[2] && HEX64.test(p[2])) {
          if (m === 'GET') { const r = await R.famVer(u.id, p[2]); return !r ? erro('convite') : r.error ? erro(r.error) : json(r); }
          if (m === 'DELETE') return json(await R.famCancela(u.id, p[2]));
        }
        break;
      }
      if (p[1] === 'entrar' && m === 'POST') {
        const busca = String((await readBody(req, 1e3)).busca || '');
        if (!HEX64.test(busca)) return erro('convite');
        const r = await R.famEntrar(u.id, busca, FAM_MAX);
        return r.error ? erro(r.error) : json(r);
      }
      if (p[1] === 'doc' && p[2] && p[3]) {
        if (!fam) return fail('sem_familia', 'Você não está numa família.', 404);
        const col = p[2], id = decodeURIComponent(p[3]);
        if (!(FAM_JUNTO.has(col) || FAM_DONO.has(col)) || !DOCID.test(id)) return fail('bad_path', 'Caminho inválido.');
        if ((col === 'membros' || col === 'renda') && id !== fam.mid) return fail('dono', 'Esse é de outra pessoa.', 403);
        if (m === 'PUT') {
          const b = await readBody(req, 64e3);
          if (!famCifra(b)) return fail('bad', 'Na família, tudo vai cifrado.');
          const r = await FS.gravar(fam.mid, col, id, b.iv, b.ct);
          return r.error ? fail(r.error, r.error === 'dono' ? 'Só quem anotou pode mudar.' : 'O espaço da família está cheio.', r.error === 'dono' ? 403 : 413) : json({ ok: true });
        }
        if (m === 'DELETE') { const r = await FS.apagar(fam.mid, col, id); return r.error ? fail('dono', 'Só quem anotou pode apagar.', 403) : json({ ok: true }); }
        break;
      }
      if (p[1] === 'sair' && m === 'POST') { const r = await famSai(env, u.id); return json({ ok: true, desfeita: !!(r && r.desfeita) }); }
      break;
    }
    case '_dev': if (env.DEV_PUSH === '1' && m === 'POST') return json(await R.devAjusta(u.id, (await readBody(req, 1e3)) || {})); break;
    case 'painel': {
      if (u.role !== 'owner') return fail('forbidden', 'Só a conta principal vê os convites.', 403);
      if (m === 'GET') {
        const r = await R.painel(u.id), ia = await R.iaMes(u.id);
        if (ia) r.ia = { q: ia.q, micro: ia.micro, eu: ia.eu, teto: tetoIA(env.TETO_IA, 80), pessoa: tetoIA(env.TETO_IA_PESSOA, 2), aberto: env.CHAT_ABERTO === '1' };
        await Promise.all(r.lista.filter((x) => x.uid).map(async (x) => {
          const s = await userStub(env, x.uid).sinais().catch(() => null);
          Object.assign(x, s || {});
          const f = await R.fundador(x.uid, s, plusDesde(env)).catch(() => null);
          if (f && f.etapas) { x.fund = { status: f.status, etapas: f.etapas, em: f.fundEm || null, max: f.convitesMax, convites: (f.convites || []).length, usados: (f.convites || []).filter((c) => c.usado).length }; }
          if (ia && ia.pessoas[x.uid]) x.ia = ia.pessoas[x.uid];
          delete x.uid;
        }));
        return json(r);
      }
      if (m === 'PATCH' && p[1]) return json(await R.marcar(u.id, decodeURIComponent(p[1]), (await readBody(req, 1e3)) || {}));
      break;
    }
    // os três passos: qualquer conta manda a sua
    case 'opiniao': {
      if (m !== 'POST') break;
      const r = await R.opinar(u.id, await readBody(req, 8e3));
      if (r.error) return r.error === 'limite' ? fail('limit', 'Já chegou bastante opinião sua hoje. Amanhã manda mais.', 429) : fail('bad', 'Faltou responder um dos passos.');
      if (r.avisa && r.avisa.dona) ctx.waitUntil(userStub(env, r.avisa.dona).sendPush([opAviso(r.avisa)]).catch(() => null));
      return json({ ok: true });
    }
    // e só a conta principal lê
    case 'opinioes': {
      if (u.role !== 'owner') return fail('forbidden', 'Só a conta principal lê as opiniões.', 403);
      if (m === 'GET' && !p[1]) return json(await R.opinioes(u.id));
      if (m === 'GET' && p[1] === 'novas') return json({ n: await R.opNovas() });
      if (m === 'POST' && p[1] === 'lidas') return json(await R.opLidas(u.id));
      if (m === 'DELETE' && p[1]) return json(await R.opApaga(u.id, decodeURIComponent(p[1])));
      break;
    }
    case 'data': if (m === 'GET') return json(await U.getAll(url.searchParams.get('rev'))); break;
    case 'state': {
      const b = await readBody(req);
      if (m === 'PUT') return done(await U.setState(b.data));
      if (m === 'PATCH') return done(await U.updateState(b.patch));
      break;
    }
    case 'doc': {
      const col = p[1], id = p[2] && decodeURIComponent(p[2]);
      if (!col || !id) break;
      if (!COLS.has(col) || !DOCID.test(id)) return fail('bad_path', 'Caminho inválido.');
      if (m === 'PUT') { const b = await readBody(req); return done(await U.put(col, id, b.data)); }
      if (m === 'PATCH') { const b = await readBody(req); return done(await U.update(col, id, b.patch)); }
      if (m === 'DELETE') return json(await U.del(col, id));
      break;
    }
    case 'vault': {
      if (!p[1] && m === 'GET') return json({ vault: await U.vaultGet() });
      if (p[1] === 'on' && m === 'POST') return done(await U.vaultOn(await readBody(req, 8e6)));
      if (p[1] === 'off' && m === 'POST') return done(await U.vaultOff(await readBody(req, 8e6)));
      break;
    }
    case 'pushcfg': if (m === 'PUT') { const b = await readBody(req); return done(await U.setPushCfg(b.cfg)); } break;
    case 'bank': {
      if (p[1] === 'config' && p[2] === 'item') {
        if (m === 'POST' && !p[3]) { const r = await U.addBank(await readBody(req)); return r.error ? fail(r.error.code, r.error.message, 400) : json(r); }
        if (m === 'DELETE' && p[3]) { const r = await U.delBank(decodeURIComponent(p[3])); return r.error ? fail(r.error.code, r.error.message, 404) : json(r); }
        break;
      }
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
        let buf;
        try { buf = (await readBytes(req, 1.9e6)).buffer; } catch (e) { if (e.code === 'too_big') return fail('big', 'Foto grande demais.'); throw e; }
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
      if (p[1] === 'test' && m === 'POST') {
        // o aviso de teste é um pedido que sai do servidor: 30 por dia por pessoa chegam e sobram
        if (!(await U.aiTick('aviso-teste', 30))) return fail('limite', 'Muitos avisos de teste hoje. Amanhã dá de novo.', 429);
        return json(await U.pushTest());
      }
      if (p[1] === 'estado' && m === 'GET') return json(await U.pushEstado());
      if (p[1] === 'checkin' && m === 'POST') return json(await U.checkin());
      break;
    }
    case 'ai': {
      if (m !== 'POST') break;
      if (p[1] === 'transcribe') {
        if (!(await U.aiTick('voz', 30))) return fail('limit', 'Chegou no limite de áudios de hoje. Escreve aqui que eu entendo.', 429);
        const type = (req.headers.get('content-type') || '').split(';')[0];
        if (!/^audio\/(wav|x-wav|wave|mp4|m4a|mpeg|webm|ogg)$/.test(type)) return fail('type', 'Formato de áudio não suportado.');
        let buf;
        try { buf = (await readBytes(req, 6e6)).buffer; } catch (e) { if (e.code === 'too_big') return fail('big', 'Áudio grande demais. Fala até um minuto e meio.'); throw e; }
        if (buf.byteLength < 1000) return fail('short', 'Áudio curto demais.');
        try { return json({ text: await transcribe(env, buf) }); } catch { return fail('ai', 'Não consegui ouvir agora. Escreve que eu entendo.', 503); }
      }
      if (p[1] === 'chat') {
        const c = checkChat(await readBody(req, 4e6));
        if (!c) return fail('bad', 'Pedido inválido.');
        // 150 pedidos e 8 milhões de letras por dia (uma pergunta com as leituras do app gasta umas 120 mil)
        if (!(await U.aiTick('chat', 150)) || !(await U.aiGasta('chat', c.tam, 8e6))) return fail('limit', 'Chegou no limite de conversa de hoje. Amanhã a gente continua.', 429);
        // versão de teste (conta principal, sem a chave): 20 respostas do modelo por dia (umas 15 a 20 perguntas),
        // pra caber na cota grátis da Cloudflare e sobrar pro áudio e pro primeiro acesso de quem foi convidado
        const teste = !env.ANTHROPIC_API_KEY && !env.DEV_AI && u.role === 'owner' && cfPode(env);
        if (!teste && !iaPode(env, u)) return fail('no_key', 'Ainda não tô ligado aqui na conversa. Logo eu chego e respondo isso direitinho.', 503);
        if (teste && cfVaiChamar(c) && !(await U.aiTick('chatcf', 20))) return fail('limit', 'Chegou no limite da versão de teste de hoje. Amanhã a gente continua.', 429);
        const dona = u.role === 'owner';
        if (!teste) {
          const trava = await R.iaPode(u.id, tetoIA(env.TETO_IA, 80), tetoIA(env.TETO_IA_PESSOA, 2));
          if (trava) return fail('limit', trava === 'pessoa' ? 'A gente já conversou bastante este mês. No dia 1º eu volto.' : 'Minha conversa deste mês acabou. No dia 1º eu volto.', 429);
        }
        try {
          if (teste) return json(await chatGratis(env, c));
          const { uso, ...r } = await chat(env, c), ult = c.msgs[c.msgs.length - 1];
          // cada pergunta conta uma vez, mesmo quando o Dito vai e volta lendo os dados. O custo só vai pra conta principal
          if (uso) await R.iaSoma(u.id, Array.isArray(ult.content) && ult.content.some((x) => x.type === 'tool_result') ? 0 : 1, uso);
          return json(uso && dona ? { ...r, custo: uso.micro } : r);
        } catch (e) {
          if (dona && e.motivo) return fail('ia_erro', { chave: 'A Anthropic recusou a chave. Confere a ANTHROPIC_API_KEY na Cloudflare.', credito: 'A Anthropic diz que não tem crédito. Confere se a chave é da organização ligada ao seu plano.', teto: 'O limite de gasto do console da Anthropic foi atingido.', modelo: 'A chave não tem acesso ao modelo da conversa.' }[e.motivo] || 'A Anthropic respondeu com erro (' + e.motivo + '). Tenta de novo.', 503);
          if (e.code === 'no_key') return fail('no_key', 'Ainda não tô ligado aqui na conversa. Logo eu chego e respondo isso direitinho.', 503);
          if (e.code === 'cota') return fail('limit', 'A cota grátis de IA de hoje acabou. Amanhã eu volto.', 429);
          return fail('ai', 'Não consegui responder agora. Tenta de novo.', 503);
        }
      }
      if (p[1] === 'dividas') {
        if (!(await U.aiTick('texto', 40))) return fail('limit', 'Chegou no limite de hoje. Amanhã eu organizo de novo.', 429);
        const b = await readBody(req, 2e4);
        const text = String(b.text || '').trim();
        if (text.length < 3) return fail('empty', 'Conta um pouco sobre suas dívidas e o dinheiro que vai cair.');
        try { return json(await parseOnboard(env, text)); } catch { return fail('ai', 'Não consegui organizar agora. Tenta de novo em instantes.', 503); }
      }
      break;
    }
    case 'export': if (m === 'GET') return json(await U.exportAll(), 200, { 'content-disposition': 'attachment; filename="gestor-backup.json"' }); break;
    case 'import': if (m === 'POST') return done(await U.importAll(await readBody(req, 8e6))); break;
  }
  return fail('not_found', 'Rota não existe.', 404);
}

const VAULT_ERR = {
  locked: 'Seus dados estão no cofre: atualize o app pra continuar.',
  exists: 'O cofre já está ligado.',
  off: 'O cofre não está ligado.',
  changed: 'Seus dados mudaram no meio do caminho. Tenta de novo.',
  bad: 'Pedido inválido.',
};
function done(r) {
  if (r && r.error && VAULT_ERR[r.error]) return fail(r.error, VAULT_ERR[r.error], r.error === 'bad' ? 400 : 409);
  return json(r);
}

// Vídeo dos monstros e das novidades em pedaços: o Safari só toca vídeo se o servidor responder "Range" com 206.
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
  async fetch(req, env, ctx) {
    setApi(env.PLUGGY_API);
    const url = new URL(req.url);
    if ((url.pathname.startsWith('/monstros/') || url.pathname.startsWith('/novidades/')) && (req.method === 'GET' || req.method === 'HEAD')) return rangeAsset(req, env);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    try {
      return await api(req, env, url, ctx);
    } catch (e) {
      // o espaço de cada pessoa avisa pelo texto do erro (documento acima do limite, caminho inválido)
      const txt = String((e && e.message) || ''), code = (e && e.code) || (/\btoo_big\b/.test(txt) ? 'too_big' : /\bbad_path\b/.test(txt) ? 'bad_path' : 'server');
      if (code === 'too_big') return fail(code, 'Pedido grande demais.', 413);
      if (code === 'bad_path') return fail(code, 'Caminho inválido.', 400);
      return fail(code, 'Deu erro aqui. Tenta de novo.', 500);
    }
  },
  async scheduled(event, env, ctx) {
    // de madrugada ninguém quer notificação: o que chegar depois das 23h sai na primeira volta das 7h
    const h = new Date(Date.now() - 3 * 3600e3).getUTCHours();
    if ((h < 7 || h >= 23) && env.DEV_PUSH !== '1') return;
    ctx.waitUntil((async () => { const o = await reg(env).opResumo(h); if (o && o.dona) await userStub(env, o.dona).sendPush([opAviso(o)]); })().catch(() => null));
    const ids = await reg(env).listUsers();
    for (const id of ids) ctx.waitUntil(userStub(env, id).checkin(true).catch(() => null));
  },
};
