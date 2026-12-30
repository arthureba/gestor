// O som do recap e o gravador de AAC, sem navegador: node test/som.mjs
// Se tiver o ffmpeg na máquina, abre o AAC de volta e compara com o original.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const raiz = path.join(path.dirname(new URL(import.meta.url).pathname), '..'); let ok = 0, ruim = 0;
const check = (c, m) => { if (c) ok++; else { ruim++; console.log('  FALHOU', m); } };
globalThis.window = {}; for (const f of ['recap_som.js', 'som_aac.js']) (0, eval)(fs.readFileSync(path.join(raiz, 'web', f), 'utf8'));
const R = window.RSOM, A = window.SOMAAC, SR = R.SR;

// as doze notas: mês caro é agudo, mês leve é grave, e qualquer ano dá música
const v = [3100, 2850, 3300, 3600, 2900, 3450, 4100, 3800, 3500, 3900, 4700, 4300], nt = R.notas(v);
check(nt.length === 12 && nt.every(z => z >= 0 && z <= 6), 'doze notas dentro da escala: ' + nt); check(nt[10] === 6 && nt[1] === 0, 'novembro, o mais caro, é a mais aguda; fevereiro, a mais grave: ' + nt);
check([0, 3, 6, 9].every(i => [0, 1, 3, 5, 6].includes(nt[i])) && [0, 3, 5].includes(nt[11]), 'o começo de cada trimestre cai no acorde e dezembro descansa: ' + nt);
const b = R.notas([null, null, 900, 1200, null, 800, 1000, 1500, null, null, 700, null]); check(b[0] === null && b[2] !== null && b.filter(z => z === null).length === 6, 'mês que o app não viu fica calado: ' + b);
for (const l of [[], [1, 2], Array(12).fill(500)]) check(R.notas(l).every(z => z >= 0), 'ano vazio, curto ou todo igual também toca');

// cada tela: dura o combinado, soa, não estoura e não deixa número quebrado
const base = { nt, y: '2026', caro: 10, leve: 1 }, dados = { fatias: { n: 4 }, lugar: { q: 96, top: 3 }, escada: { n: 9 }, semana: { dias: [.4, .45, .5, .62, 1, .85, .55] }, nos: { n: 4 }, futuro: { tem: true }, trofeus: { n: 3 } }, nivel = {};
for (const comp of [2, 3]) for (const id of Object.keys(R.EV)) {
  const c = R.cena({ id, comp, d: { ...base, ...dados[id] } }); let p = 0, s = 0, nan = 0; for (const x of [c.l, c.r]) for (let i = 0; i < x.length; i++) { const a = Math.abs(x[i]); if (a > p) p = a; if (!(a < 9)) nan++; if (i < c.n) s += x[i] * x[i]; }
  check(c.n === Math.round(comp * 2.4 * SR) && c.l.length >= c.n && c.l.length <= c.n + 2.6 * SR + 1, `${id} em ${comp} compassos dura o certo`); check(!nan && p > .2 && p < .8, `${id}: volume no lugar (${p.toFixed(2)})`); if (comp === 2) nivel[id] = 10 * Math.log10(s / 2 / c.n);
  check(c.ev.every(e => e[0] >= 0 && e[0] < comp * 2.4), `${id}: nenhum som marcado fora da tela`);
}
check(nivel.zero < nivel.fatias - 3, 'dia sem gastar é quase silêncio: ' + nivel.zero.toFixed(1) + ' contra ' + nivel.fatias.toFixed(1));
const q = (id, n) => R.cena({ id, comp: 3, d: { ...base, ...dados[id], n } }).ev; check(q('nos', 3).filter(e => e[1] === 'desata').map(e => +e[0].toFixed(2)).join() === '1.2,1.8,2.4', 'cada nó cede em cima da batida'); check(q('escada', 5).filter(e => e[1] === 'corda' && e[0] < 1.6).length === 5, 'uma nota por assinatura');
const a1 = R.cena({ id: 'meses', comp: 2, d: base }), a2 = R.cena({ id: 'meses', comp: 2, d: base }); check(a1.l.every((x, i) => x === a2.l[i]), 'o mesmo ano soa sempre igual');

// o gravador: a transformada contra a conta direta
{ const x = new Float64Array(2048), o = new Float64Array(1024); for (let i = 0; i < 2048; i++) x[i] = Math.sin(i * .05) * 1000 + ((i * 7919) % 101) * 3; A.mdct(x, o); let e = 0, s = 0;
  for (let k = 0; k < 1024; k += 29) { let w = 0; for (let n = 0; n < 2048; n++) w += 2 * Math.sin(Math.PI * (n + .5) / 2048) * x[n] * Math.cos(2 * Math.PI / 2048 * (n + 512.5) * (k + .5)); e += (w - o[k]) ** 2; s += w * w; } check(e / s < 1e-6, 'a transformada bate com a conta direta: ' + (e / s).toExponential(1)); }
const f = R.filme(['abre', 'meses', 'zero', 'nos', 'frase'].map(id => ({ id, comp: 2, d: { ...base, ...dados[id] } }))), g = await A.grava(f.l, f.r), kb = g.quadros.reduce((a, x) => a + x.length, 0) * 8 / (f.l.length / SR) / 1000;
check(g.quadros.length === Math.ceil(f.l.length / 1024) + 1 && g.asc[0] === 0x11 && g.asc[1] === 0x90, 'um quadro a cada 1024 amostras, AAC-LC, 48 kHz, dois canais'); check(kb > 60 && kb < 260 && g.quadros.every(x => x.length <= 1536), `tamanho no lugar: ${kb.toFixed(0)} kbps`);
{ const z = await A.grava(new Float32Array(9000), new Float32Array(9000)); check(z.quadros.every(x => x.length < 20), 'silêncio não gasta nada'); const r = Float32Array.from({ length: 48000 }, (_, i) => Math.sin(i * i * .0007) * .99); const y = await A.grava(r, r.map(x => -x)); check(y.quadros.every(x => x.length <= 1536), 'nem o pior som passa do tamanho de um quadro'); }
if (spawnSync('ffmpeg', ['-version']).status === 0) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'som-')), o = []; for (const x of g.quadros) { const N = x.length + 7; o.push(Buffer.from([0xff, 0xf1, 0x4c, 0x80 | N >> 11, (N >> 3) & 255, ((N & 7) << 5) | 0x1f, 0xfc]), Buffer.from(x)); } fs.writeFileSync(path.join(d, 'a.aac'), Buffer.concat(o));
  const r = spawnSync('ffmpeg', ['-v', 'error', '-xerror', '-i', path.join(d, 'a.aac'), '-f', 'f32le', '-ac', '2', '-ar', '48000', '-'], { maxBuffer: 1 << 28 }); check(r.status === 0 && !String(r.stderr).trim(), 'o ffmpeg abre sem reclamar: ' + String(r.stderr).slice(0, 200));
  const w = new Float32Array(r.stdout.buffer.slice(r.stdout.byteOffset, r.stdout.byteOffset + r.stdout.byteLength)); let s = 0, e = 0; for (let i = 0; i < f.l.length; i++) for (const [c, x] of [[0, f.l], [1, f.r]]) { const y = w[(i + g.atraso) * 2 + c] || 0; s += x[i] * x[i]; e += (x[i] - y) ** 2; }
  const db = 10 * Math.log10(s / e); check(db > 19, `volta igual ao que entrou: ${db.toFixed(1)} dB`); console.log(`  AAC: ${kb.toFixed(0)} kbps, ${db.toFixed(1)} dB`); fs.rmSync(d, { recursive: true });
} else console.log('  (sem ffmpeg aqui: não abri o AAC de volta)');
console.log(`${ok} conferências passaram` + (ruim ? `, ${ruim} falharam` : '')); process.exit(ruim ? 1 : 0);
