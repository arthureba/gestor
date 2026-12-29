// iPhone antigo (iOS 15 e 16): o que faz o app parar ou quebrar neles não pode voltar. Roda sem servidor: node test/velhos.mjs
// Cada item aqui já derrubou alguma coisa de verdade. O porquê está no README, seção "iPhone antigo".
import fs from 'node:fs';
import { transformSync } from 'esbuild';
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok  ' : '  FAIL') + ' ' + m); if (!c) fails++; };
const le = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const html = le('public/index.html'), web = fs.readdirSync(new URL('../web/', import.meta.url));
const scripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((m, i) => ['index.html, script ' + (i + 1), m[1]]);
const js = [...scripts, ...['public/shim.js', 'public/sw.js', 'public/movimento/desatou.js'].map((f) => [f, le(f)])];

console.log('— o script principal');
// antes do iOS 17.4, função declarada num bloco solto { } da página não enxerga os const do bloco: o app parava no começo
for (const [n, s] of js) {
  const ini = s.replace(/^(\s|\/\*[\s\S]*?\*\/|\/\/[^\n]*\n)+/, '');
  ok(!ini.startsWith('{') && !/^\{\s*$/m.test(s), n + ': nada de bloco solto { } em volta do código');
}
ok(scripts.length > 0 && scripts.some(([, s]) => /^\s*\(\(\)=>\{\s*\nconst \$=/.test(s) && /\}\)\(\);\s*$/.test(s)), 'o app inteiro mora numa função: (()=>{ … })()');

console.log('— escrita que o Safari 15.4 não lê (um erro só derruba o arquivo inteiro)');
for (const [n, s] of js) {
  const op = { loader: 'js', legalComments: 'none', logLevel: 'silent', charset: 'utf8' };
  const a = transformSync(s, { ...op, target: 'esnext' }).code.split('\n'), t = transformSync(s, { ...op, target: 'ios15.4' }), b = t.code.split('\n');
  const i = a.findIndex((x, k) => x !== b[k]);
  ok(i < 0 && !t.warnings.length, n + (i < 0 && !t.warnings.length ? ': tudo que o iOS 15.4 entende' : ': escrita nova demais: ' + (t.warnings.map((w) => w.text)[0] || a[i].trim().slice(0, 120))));
  ok(!/\(\?<[=!]/.test(s.replace(/\/\*[\s\S]*?\*\//g, '')), n + ': sem (?<= ou (?<! em expressão (só do iOS 16.4 pra cima)');
}

console.log('— estilo');
const css = web.filter((f) => f.endsWith('.css') && f !== 'antigo.css').map((f) => [f, le('web/' + f).replace(/\/\*[\s\S]*?\*\//g, '')]);
const antigo = le('web/antigo.css').replace(/\/\*[\s\S]*?\*\//g, ''), semEsp = (t) => t.replace(/\s+/g, ' ').trim();
const antSel = new Set([...antigo.matchAll(/([^{}]+)\{[^{}]*\}/g)].flatMap((m) => m[1].split(',').map(semEsp)));
// sem color-mix() (iOS 16.2) a declaração some: a cor, o fundo ou a sombra. Cada regra precisa da versão em rgba no antigo.css
const falta = css.flatMap(([f, t]) => [...t.matchAll(/([^{}]+)\{([^{}]*color-mix\([^{}]*)\}/g)].flatMap((m) => m[1].split(',').map(semEsp).filter((s) => !antSel.has(s) && !antSel.has(s + ':before')).map((s) => f + ' ' + s)));
ok(!falta.length, 'toda cor em color-mix() tem o par no web/antigo.css' + (falta.length ? ': falta ' + falta.slice(0, 5).join(' · ') : ''));
// sem linear() (iOS 17.2) a transição some, e no animate() dá erro e para tudo. A mola é sempre var(--spring), var(--pop), SPRING ou POP
const molas = css.flatMap(([f, t]) => [...t.matchAll(/(--[\w-]+|[\w-]+)\s*:[^;{}]*\blinear\(/g)].filter((m) => !['--spring', '--pop'].includes(m[1])).map((m) => f + ' ' + m[1]));
ok(!molas.length && /--spring:cubic/.test(antigo) && /--pop:cubic/.test(antigo), 'mola em linear() só no --spring e no --pop, com a curva de reserva' + (molas.length ? ': ' + molas.join(' · ') : ''));
// sem @property (iOS 16.4) a variável fica sem valor, e some tudo que usa ela. Cada uma precisa de um valor no antigo.css
const prop = [...html.matchAll(/@property\s+(--[\w-]+)/g)].map((m) => m[1]).filter((v) => !new RegExp('\\' + v + ':').test(antigo));
ok(!prop.length, 'toda variável do @property tem valor no web/antigo.css' + (prop.length ? ': falta ' + prop.join(' · ') : ''));
const noJs = web.filter((f) => f.endsWith('.js') && f !== 'motion.js').flatMap((f) => le('web/' + f).replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '').split('\n').filter((l) => /['"`]linear\(/.test(l) && !/MOLA/.test(l)).map((l) => f + ': ' + l.trim().slice(0, 80)));
ok(!noJs.length, 'no código, linear() só com o teste antes (MOLA?…)' + (noJs.length ? ': ' + noJs.join(' · ') : ''));
const clip = css.flatMap(([f, t]) => [...t.matchAll(/overflow:clip/g)].filter((m) => !/overflow:hidden;$/.test(t.slice(0, m.index))).map((m) => f + ' …' + t.slice(m.index - 40, m.index)));
ok(!clip.length, 'overflow:clip (iOS 16) sempre com overflow:hidden antes' + (clip.length ? ': ' + clip.join(' · ') : ''));
const nova = css.flatMap(([f, t]) => [...t.matchAll(/light-dark\(|@scope\b|@container\b|[{;}]\s*&|\bcq[wihb]\b/g)].filter((m) => !/@supports\(height:1cqh\)\{[^@]*$/.test(t.slice(0, m.index + 20))).map((m) => f + ' ' + m[0].trim()));
ok(!nova.length, 'nada de light-dark(), @scope, @container ou regra dentro de regra sem @supports' + (nova.length ? ': ' + nova.slice(0, 5).join(' · ') : ''));
// no iOS 15, a prévia do compartilhar (.st-tela) com altura e aspect-ratio, sem largura, ficava com largura zero
ok(css.some(([f, t]) => f === 'story.css' && /\.st-tela\{--h:[^}]*width:calc\(var\(--h\)\*9\/16\)/.test(t)), 'a prévia do compartilhar tem a largura na conta');
// até o iOS 17, grade dentro de coluna flex com filho em altura % estica a fileira pela altura da tela e o conteúdo some
const regra = (s) => css.map(([, t]) => t).join('\n').split('}').filter((r) => semEsp(r.split('{')[0]) === s).map((r) => r.split('{')[1]).join(';');
ok(!/height:100%/.test(regra('.vw')) && ['.vzn', '.cd-top', '.cd-pl', '.op-um'].every((s) => /align-content:start/.test(regra(s))), 'as grades que esticavam até o iOS 17 continuam presas');

console.log(fails ? fails + ' falhas' : 'tudo certo'); process.exit(fails ? 1 : 0);
