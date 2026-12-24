#!/usr/bin/env node
// Base de conhecimento do Dito: confere os arquivos desta pasta e gera o que o app e o servidor usam.
//
//   saber/nucleo.json   o que tem que estar certo: princípios, triagem, frentes, fases, limites (só muda com ok)
//   saber/fatos.json    fatos com data, fonte, dia da conferência e até quando revisar (a ronda atualiza)
//   saber/dividas.json  catálogo de tipos de dívida: consequência, palavras do nome e saídas
//   saber/manual.md     o manual do Dito pra conversa, com os lugares que este script preenche
//
// Gera  web/saber.js  (entra no app: window.SABER)  e  src/saber.js  (entra no servidor: o MANUAL da conversa).
//
// uso: node saber/gera.mjs                        gera os dois arquivos
//      node saber/gera.mjs --confere              sai com erro se a base tiver problema ou os gerados estiverem velhos
//      node saber/gera.mjs --vencidos [AAAA-MM-DD]  lista o que está na hora de conferir de novo (padrão: hoje)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url)), RAIZ = path.join(AQUI, '..');
const le = (f) => JSON.parse(fs.readFileSync(path.join(AQUI, f), 'utf8'));
const DATA = /^\d{4}-\d{2}-\d{2}$/;
const brData = (iso) => iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4);

export const FASES = ['socorro', 'destravar', 'estancar', 'atacar', 'reta', 'construir', 'crescer'];
export const FRENTES = ['gastar', 'guardar', 'dever', 'planejar'];
export const CONDICOES = ['graves', 'naofecha', 'rotativo', 'vitoria', 'semfolga'];
export const CAMPOS = ['graves', 'maior', 'cara', 'vitoria', 'vitoriaMeses', 'reservaAlvo'];
export const ENCAMINHAR = ['cvv', 'superendividamento', 'justica', 'contador', 'investir', 'golpe'];
export const ORIENTA_NA_TELA = ['renda_varia', 'negocio', 'depois', 'passo_menor'];
export const FAMILIAS = ['cartao', 'cheque', 'pessoal', 'carne', 'consignado', 'financiamento', 'contas', 'impostos', 'pessoa', 'outra'];
export const FATOS_DO_MOTOR = ['salario_minimo', 'juro_rotativo', 'juro_parcelado_fatura', 'juro_cheque', 'teto_rotativo', 'limite_rotativo', 'minimo_existencial'];
const LUGARES = ['versao', 'data', 'peic', 'fases', 'consequencias', 'orientacoes', 'limites', 'encaminhar', 'golpe', 'fatos'];
const NO_MANUAL_SOLTO = ['peic', 'golpe_nome_limpo', 'cvv']; // já aparecem em outro lugar do manual
const NO_MANUAL_ORIENTA = ['renda_varia', 'negocio', 'depois']; // as outras orientações já estão escritas no manual

export function carrega() {
  return { nucleo: le('nucleo.json'), fatos: le('fatos.json'), dividas: le('dividas.json'), manual: fs.readFileSync(path.join(AQUI, 'manual.md'), 'utf8') };
}
export const versao = (B) => [B.nucleo.atualizado, B.fatos.atualizado, B.dividas.atualizado].sort().pop();
export const semAcento = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9*]+/g, ' ').trim();
export const mesDoAno = (ano) => (Math.pow(1 + ano / 100, 1 / 12) - 1) * 100;

/* ---------- confere a base: devolve a lista de problemas (vazia = tudo certo) ---------- */
export function valida(B) {
  const e = [], N = B.nucleo, F = B.fatos, D = B.dividas, txt = (x) => typeof x === 'string' && x.trim().length > 0;
  // núcleo
  if (!Array.isArray(N.principios) || !N.principios.length || N.principios.some((p) => !txt(p.id) || !txt(p.t))) e.push('nucleo: princípios precisam de id e texto');
  if ((N.consequencias || []).map((c) => c.n).join() !== '1,2,3,4') e.push('nucleo: as consequências são quatro, de 1 a 4, em ordem');
  const fx = N.faixas || [];
  if (!fx.length || fx[fx.length - 1].ate !== 100 || fx.some((f, i) => !txt(f.nome) || (i && f.ate <= fx[i - 1].ate))) e.push('nucleo: faixas em ordem crescente, a última até 100');
  if ((N.frentes || []).map((f) => f.id).join() !== FRENTES.join()) e.push('nucleo: as frentes são ' + FRENTES.join(', '));
  if ((N.frentes || []).reduce((a, f) => a + (+f.peso || 0), 0) !== 100) e.push('nucleo: os pesos das frentes somam 100');
  if ((N.fases || []).map((f) => f.id).join() !== FASES.join()) e.push('nucleo: as fases são ' + FASES.join(', ') + ' (o motor depende desses ids)');
  for (const f of N.fases || []) {
    if (!txt(f.nome) || !txt(f.quando)) e.push(`nucleo: fase ${f.id} sem nome ou sem "quando"`);
    if (f.teto != null && !(f.teto >= 1 && f.teto <= 100)) e.push(`nucleo: fase ${f.id} tem teto fora de 1 a 100`);
    if (!Array.isArray(f.passos) || !f.passos.length || f.passos.length > 3) e.push(`nucleo: fase ${f.id} tem de 1 a 3 passos`);
    for (const p of f.passos || []) {
      const ts = typeof p === 'string' ? [p] : [p.t, p.senao].filter((x) => x != null);
      if (typeof p !== 'string' && (!CONDICOES.includes(p.se) || !txt(p.t))) e.push(`nucleo: fase ${f.id} tem passo com condição desconhecida (${p.se})`);
      for (const t of ts) { if (!txt(t)) e.push(`nucleo: fase ${f.id} tem passo vazio`); for (const m of String(t).matchAll(/\{(\w+)\}/g)) if (!CAMPOS.includes(m[1])) e.push(`nucleo: fase ${f.id} usa o campo {${m[1]}}, que o motor não preenche`); }
    }
  }
  if (!Array.isArray(N.limites) || !N.limites.length || !N.limites.every(txt)) e.push('nucleo: limites vazios');
  if ((N.encaminhar || []).map((x) => x.id).join() !== ENCAMINHAR.join()) e.push('nucleo: encaminhar tem ' + ENCAMINHAR.join(', ') + ' (o motor depende desses ids)');
  if ((N.encaminhar || []).some((x) => !txt(x.rotulo) || !txt(x.quando) || !txt(x.para))) e.push('nucleo: encaminhar precisa de rotulo, "quando" e "para"');
  if (!Array.isArray(N.orientacoes) || N.orientacoes.some((x) => !txt(x.id) || !txt(x.t))) e.push('nucleo: orientações precisam de id e texto');
  for (const id of ORIENTA_NA_TELA) if (!(N.orientacoes || []).some((o) => o.id === id && txt(o.voce))) e.push(`nucleo: a orientação ${id} aparece na tela e precisa do texto "voce"`);
  // fatos
  const ids = new Set();
  for (const f of F.fatos || []) {
    const q = `fato ${f.id}`;
    if (!txt(f.id) || ids.has(f.id)) e.push(`${q}: id vazio ou repetido`); ids.add(f.id);
    if (!['vigente', 'anunciado', 'encerrado'].includes(f.situacao)) e.push(`${q}: situacao tem que ser vigente, anunciado ou encerrado`);
    if (!txt(f.t) || f.t.length > 420) e.push(`${q}: texto vazio ou com mais de 420 letras`);
    if (/https?:\/\//.test(f.t || '')) e.push(`${q}: link não entra no texto (vai em fonte)`);
    if (!txt(f.origem)) e.push(`${q}: falta a origem (quem publicou)`);
    if (!/^https:\/\/[^\s]+$/.test(f.fonte || '')) e.push(`${q}: falta a fonte (o endereço https da página que foi lida)`);
    if (!DATA.test(f.conferido_em || '') || !DATA.test(f.revisar_ate || '') || f.revisar_ate < f.conferido_em) e.push(`${q}: conferido_em e revisar_ate são datas AAAA-MM-DD, e revisar vem depois`);
    for (const k of ['vale_de', 'vale_ate']) if (f[k] != null && !DATA.test(f[k])) e.push(`${q}: ${k} é uma data AAAA-MM-DD`);
    if (!Array.isArray(f.usa) || !f.usa.length || f.usa.some((u) => !['motor', 'chat'].includes(u))) e.push(`${q}: usa é uma lista com motor, chat ou os dois`);
    if (f.ano != null || f.mes != null) { if (!(f.ano > 0) || !(f.mes > 0) || Math.abs(mesDoAno(f.ano) - f.mes) > 0.02) e.push(`${q}: ${f.ano}% ao ano dá ${mesDoAno(+f.ano || 0).toFixed(2)}% ao mês, não ${f.mes}%`); if (!/^\d{4}-\d{2}$/.test(f.ref || '')) e.push(`${q}: taxa precisa do mês de referência (ref: AAAA-MM)`); }
    if (f.valor != null && !Number.isFinite(+f.valor)) e.push(`${q}: valor não é número`);
  }
  for (const id of FATOS_DO_MOTOR) { const f = (F.fatos || []).find((x) => x.id === id); if (!f) e.push(`fatos: falta ${id}, que o motor usa`); else if (!f.usa.includes('motor')) e.push(`fato ${id}: o motor usa, então "usa" tem que ter motor`); }
  // catálogo de dívidas
  const tids = new Set();
  const tipo = (t, q, lista) => {
    if (!txt(t.id) || !txt(t.nome) || !txt(t.atraso)) e.push(`${q}: precisa de id, nome e o que acontece se atrasar`);
    if (![1, 2, 3, 4].includes(t.cons)) e.push(`${q}: cons vai de 1 a 4`);
    if (!FAMILIAS.includes(t.familia)) e.push(`${q}: familia desconhecida (${t.familia})`);
    if (!Array.isArray(t.saidas) || !t.saidas.length || !t.saidas.every(txt)) e.push(`${q}: precisa de pelo menos uma saída`);
    if (t.fato && !ids.has(t.fato)) e.push(`${q}: aponta pro fato ${t.fato}, que não existe`);
    if (lista) { if (!Array.isArray(t.palavras) || !t.palavras.length) e.push(`${q}: sem palavras`); for (const k of t.palavras || []) if (k !== semAcento(k)) e.push(`${q}: a palavra "${k}" tem que estar sem acento e em minúsculas`); }
  };
  for (const t of D.tipos || []) { if (tids.has(t.id)) e.push(`dívida ${t.id}: id repetido`); tids.add(t.id); tipo(t, `dívida ${t.id}`, true); }
  tipo(D.desconhecida || {}, 'dívida desconhecida'); tipo(D.conta_generica || {}, 'conta genérica');
  for (const [fam, id] of Object.entries(D.por_familia || {})) if (!FAMILIAS.includes(fam) || !tids.has(id)) e.push(`dívidas: por_familia ${fam} aponta pra ${id}, que não existe`);
  // manual
  const usados = [...B.manual.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]);
  for (const u of usados) if (!LUGARES.includes(u)) e.push(`manual: {{${u}}} não é um lugar que o gerador preenche`);
  for (const l of LUGARES) if (!usados.includes(l)) e.push(`manual: falta o lugar {{${l}}}`);
  if (!e.length) { const m = manual(B); if (m.length > 11000) e.push(`manual: ficou com ${m.length} letras, o limite é 11000 (ele vai em toda conversa)`); if (/\{\{|\}\}/.test(m)) e.push('manual: sobrou lugar sem preencher'); }
  return e;
}

/* ---------- o manual da conversa, já preenchido ---------- */
export function manual(B) {
  const N = B.nucleo, fs_ = B.fatos.fatos, f = (id) => fs_.find((x) => x.id === id), t = (id) => { const x = f(id); return x && x.situacao === 'vigente' ? x.t : ''; };
  const solto = fs_.filter((x) => x.usa.includes('chat') && !NO_MANUAL_SOLTO.includes(x.id));
  const v = {
    versao: versao(B), data: brData(B.fatos.atualizado), peic: t('peic'), golpe: t('golpe_nome_limpo') || 'Promessa de limpar o nome sem pagar a dívida é golpe.',
    fases: N.fases.map((x) => `- ${x.nome}: ${x.quando}`).join('\n'),
    consequencias: N.consequencias.map((c) => `${c.n}. ${c.nome}: ${c.t}`).join('\n'),
    orientacoes: N.orientacoes.filter((o) => NO_MANUAL_ORIENTA.includes(o.id)).map((o) => `- ${o.t}`).join('\n'),
    limites: N.limites.map((l) => `- ${l}`).join('\n'),
    encaminhar: N.encaminhar.map((x) => `- ${x.quando}: ${x.para}`).join('\n'),
    fatos: solto.map((x) => `- ${x.situacao === 'anunciado' ? 'Ainda não vale: ' : x.situacao === 'encerrado' ? 'Já acabou: ' : ''}${x.t} (${x.origem}; ${brData(x.conferido_em)})`).join('\n'),
  };
  return B.manual.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in v ? v[k] : m)).replace(/\n{3,}/g, '\n\n').trim() + '\n';
}

/* ---------- os dois arquivos gerados ---------- */
const RODA = String.raw`
const norm = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
// palavra inteira; com * no fim, começo de palavra
const bate = (n, k) => (k.charAt(k.length - 1) === '*' ? (' ' + n).indexOf(' ' + k.slice(0, -1)) >= 0 : (' ' + n + ' ').indexOf(' ' + k + ' ') >= 0);
const tipoDe = (id) => D.dividas.tipos.find((t) => t.id === id) || null;
// o tipo da dívida pelo nome. fam: a família do app; escolhida: foi a pessoa que marcou a família (aí ela manda)
function classifica(nome, fam, escolhida) {
  const n = norm(nome), f = fam || '';
  let hit = null;
  if (n) for (const t of D.dividas.tipos) if (t.palavras.some((k) => bate(n, k))) { hit = t; break; }
  const porFam = () => (f === 'contas' ? D.dividas.conta_generica : tipoDe(D.dividas.por_familia[f] || ''));
  const t = hit && (!escolhida || !f || f === 'outra' || f === 'contas' || hit.familia === f) ? hit : porFam() || hit || D.dividas.desconhecida;
  return { id: t.id, nome: t.nome, cons: t.cons, atraso: t.atraso, saidas: t.saidas.slice(), fato: t.fato || null, desconhecida: t.id === D.dividas.desconhecida.id };
}
// o fato pelo id (ou pela série): com a data de hoje, vale o mais novo que já começou
function fato(id, hoje) {
  const todos = D.fatos.filter((f) => f.situacao !== 'encerrado' && (f.id === id || f.serie === id));
  if (!todos.length) return null;
  const ja = hoje ? todos.filter((f) => !f.vale_de || f.vale_de <= hoje).sort((a, b) => String(b.vale_de || '').localeCompare(String(a.vale_de || ''))) : [];
  return ja[0] || todos.find((f) => f.id === id) || todos[0];
}
const num = (id, campo, hoje, padrao) => { const f = fato(id, hoje), v = f ? +f[campo] : NaN; return Number.isFinite(v) ? v : padrao; };
const regra = (id) => { const f = D.fatos.find((x) => x.id === id); return (f && f.regra) || null; };
const fase = (id) => D.nucleo.fases.find((f) => f.id === id) || null;
const faixa = (n) => { const fs = D.nucleo.faixas; let i = fs.findIndex((f) => n <= f.ate); if (i < 0) i = fs.length - 1; return { i, nome: fs[i].nome, de: i ? fs[i - 1].ate + 1 : 0, ate: fs[i].ate }; };
const API = { ver: D.ver, nucleo: D.nucleo, fatos: D.fatos, tipos: D.dividas.tipos, norm, classifica, fato, num, regra, fase, faixa };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else G.SABER = API;
`;

export function monta(B) {
  const ver = versao(B);
  // no app só entra o que o motor usa, sem os endereços das fontes
  const fatos = B.fatos.fatos.filter((f) => f.usa.includes('motor')).map(({ fonte, codigo, usa, tema, ...r }) => r);
  const { nota: _n1, versao: _v1, atualizado: _a1, ...nucleo } = B.nucleo;
  const { nota: _n2, versao: _v2, atualizado: _a2, ...dividas } = B.dividas;
  const dados = JSON.stringify({ ver, nucleo, fatos, dividas });
  const web = `/* ================= DESATOU · a base de conhecimento do Dito =================
   Gerado por saber/gera.mjs a partir de saber/nucleo.json, saber/fatos.json e saber/dividas.json.
   Não edite aqui: mude a base e rode "node saber/gera.mjs". Versão ${ver}.
   window.SABER: o núcleo (princípios, triagem, frentes, fases, limites), os fatos com data que o
   motor usa e o catálogo de tipos de dívida. Roda no aparelho; não manda nem busca nada. */
(function (G) {
'use strict';
const D = ${dados};
${RODA.trim()}
})(typeof window !== 'undefined' ? window : globalThis);
`;
  const src = `// Gerado por saber/gera.mjs a partir de saber/. Não edite aqui: mude a base e rode "node saber/gera.mjs".
// O MANUAL vai junto com o CEREBRO em toda conversa com o Dito (src/ai.js).
export const SABER_VER = ${JSON.stringify(ver)};
export const MANUAL = ${JSON.stringify(manual(B))};
`;
  return { web, src };
}

/* ---------- as constantes do app batem com os fatos que valem hoje? ---------- */
export function confereCodigo(B, html, hoje) {
  const e = [];
  for (const f of B.fatos.fatos) {
    if (!f.codigo || f.situacao !== 'vigente' || (f.vale_de && f.vale_de > hoje) || (f.vale_ate && f.vale_ate < hoje)) continue;
    let m, quer;
    if (f.codigo === 'MSALMIN') { m = html.match(/const MSALMIN=(\d+(?:\.\d+)?)/); quer = +f.valor; }
    else if (/^MFAM\.\w+$/.test(f.codigo)) { m = html.match(new RegExp(`\\['${f.codigo.slice(5)}','[^']*','[^']*',([\\d.]+)\\]`)); quer = +f.mes; }
    else { e.push(`fato ${f.id}: não sei conferir o codigo ${f.codigo}`); continue; }
    if (!m) e.push(`fato ${f.id}: não achei ${f.codigo} no app`);
    else if (Math.abs(+m[1] - quer) > 0.005) e.push(`fato ${f.id}: o app usa ${m[1]} em ${f.codigo}, e o fato diz ${quer}`);
  }
  return e;
}

export function vencidos(B, hoje) {
  return B.fatos.fatos.filter((f) => f.situacao !== 'encerrado' && f.revisar_ate <= hoje).sort((a, b) => a.revisar_ate.localeCompare(b.revisar_ate));
}
export const hojeSP = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const B = carrega(), erros = valida(B), arg = process.argv[2];
  if (arg === '--vencidos') {
    const hoje = DATA.test(process.argv[3] || '') ? process.argv[3] : hojeSP(), v = vencidos(B, hoje);
    console.log(v.length ? `Pra conferir de novo (até ${brData(hoje)}):` : `Nada vencido em ${brData(hoje)}.`);
    for (const f of v) console.log(`  ${f.id}  (revisar até ${brData(f.revisar_ate)})  ${f.origem}`);
    if ((B.fatos.pendencias || []).length) { console.log('Pendências:'); for (const p of B.fatos.pendencias) console.log('  - ' + p); }
    process.exit(0);
  }
  if (erros.length) { console.error('A base tem problema:\n' + erros.map((x) => '  - ' + x).join('\n')); process.exit(1); }
  const { web, src } = monta(B), pw = path.join(RAIZ, 'web/saber.js'), ps = path.join(RAIZ, 'src/saber.js');
  const atual = (p) => (fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '');
  if (arg === '--confere') {
    const velho = [[pw, web], [ps, src]].filter(([p, t]) => atual(p) !== t).map(([p]) => path.relative(RAIZ, p));
    if (velho.length) { console.error('Gerado velho: ' + velho.join(', ') + '. Rode "node saber/gera.mjs".'); process.exit(1); }
    console.log('base certa e gerados em dia · versão ' + versao(B)); process.exit(0);
  }
  fs.writeFileSync(pw, web); fs.writeFileSync(ps, src);
  console.log(`gerado · versão ${versao(B)} · web/saber.js ${web.length} letras · src/saber.js ${src.length} letras`);
}
