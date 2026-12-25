// Guarda cifrada do acesso ao banco no servidor: o Client Secret da Pluggy e a chave temporária que ela devolve.
// A chave que tranca vem do segredo BANK_KEY do Worker (Cloudflare › gestor › Settings › Variables and Secrets).
// Sem o segredo, tudo segue como antes (em texto). Com ele, o que já estava guardado é regravado fechado na
// primeira leitura. Trocar ou apagar o BANK_KEY depois deixa os acessos guardados sem abrir: cada pessoa
// teria que conectar o banco de novo. Por isso ele se cadastra uma vez e não se mexe mais.
const te = new TextEncoder(), td = new TextDecoder();
const b64u = (buf) => { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = (t) => { let s = String(t).replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
const chaves = new Map(); // uma por segredo, feita uma vez por processo
const segredo = (env) => (env && typeof env.BANK_KEY === 'string' ? env.BANK_KEY.trim() : '');
function chave(env) {
  const s = segredo(env);
  if (!chaves.has(s)) chaves.set(s, crypto.subtle.digest('SHA-256', te.encode('desatou-banco-v1:' + s)).then((h) => crypto.subtle.importKey('raw', h, 'AES-GCM', false, ['encrypt', 'decrypt'])));
  return chaves.get(s);
}
// o segredo precisa ter tamanho de segredo: curto demais (ou vazio) conta como não cadastrado
export const temChave = (env) => segredo(env).length >= 24;
export const fechado = (o) => !!o && typeof o === 'object' && o.v === 1 && typeof o.iv === 'string' && typeof o.ct === 'string';
// rotulo: de quem é o que está sendo guardado (vai junto como dado autenticado: um embrulho não serve no lugar de outro)
export async function fecha(env, texto, rotulo) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: te.encode(rotulo) }, await chave(env), te.encode(String(texto)));
  return { v: 1, iv: b64u(iv), ct: b64u(ct) };
}
export async function abre(env, emb, rotulo) {
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64u(emb.iv), additionalData: te.encode(rotulo) }, await chave(env), unb64u(emb.ct));
  return td.decode(pt);
}
export const ROT_SEG = 'desatou-banco:segredo:', ROT_PK = 'desatou-banco:pk:';
