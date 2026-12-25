/* ================= DESATOU · Raio-X: a cola com o app e a tela =================
   Junta o retrato da pessoa (o que o roteiro já calculou, as dívidas, a fatura, a reserva), chama a conta
   (web/raiox.js) com a base de conhecimento (web/saber.js) e mostra o resultado em "Seu perfil e roteiro",
   logo depois do "Hoje": a nota e as quatro frentes, a fase com os passos e o que pede atenção.
   Entrega o mesmo estudo pra conversa com o Dito (campo raio_x de ler_situacao) e guarda uma foto por mês
   neste aparelho (localStorage 'vio-raiox': nota, frentes e fase, sem valor em reais), pra mostrar o que
   mudou de um mês pro outro. Nada sai do aparelho: o estudo é feito aqui, com os dados de quem está usando.
   Por enquanto só a conta principal vê (PRA_TODOS = false). Pra liberar pra todo mundo, troque pra true. */
(function(){
const V=window.VIO,K=window.SABER,X=window.RAIOX;
if(!V||!K||!X||!window.PLANO||typeof PERFIS==='undefined')return;
const PRA_TODOS=false;
const {VI,panel,head,row,track,PG}=V;
let FORCA=null; // só nos testes, pelo GWdev
const dona=()=>{try{return typeof GW!=='undefined'&&!!GW&&!!GW.role&&GW.role()==='owner'}catch(e){return false}};
const ligado=()=>FORCA!=null?!!FORCA:PRA_TODOS||dona();
window.RXT={ligado}; // quem mais precisa saber se o Raio-X aparece (as Novidades)
const dinheiro=n=>V.cash(Math.round(Number(n)||0),true); // respeita o olhinho

/* ---------- o retrato: tudo o que a conta precisa, tirado do que o app já sabe ---------- */
function coleta(praChat){
 const ag=PLANO.agora(),b=ag.b,s=ag.s,a=b.a||{},bank=S.bank||{},ok=bank.status==='ok';
 if(!(b.R>0))return null;                                   // sem saber quanto entra, não tem estudo
 const nm=t=>{const z=String(t||'Dívida').trim()||'Dívida';return praChat?safeTxt(z,60):z};
 const info={},ord={};b.caras.forEach((x,i)=>{ord[x.id]=i});
 for(const x of b.fixas)info[x.id]={forma:'parcelas',porMes:x.v,atr:!!x.atr};
 for(const x of b.mensais)info[x.id]={forma:x.acordo?'acordo':'mensal',porMes:x.v,rem:x.acordo?x.rem:null};
 for(const x of b.caras)info[x.id]={forma:'dito'};
 const dv=[];
 for(const d of b.ativas){const i=info[d.id]||{forma:'barata'};let late=false;try{late=i.forma==='parcelas'?!!i.atr:mLate(d)}catch(e){}
  let nv=3;try{nv=nivelDe(d)}catch(e){}
  dv.push({id:d.id,nome:nm(d.name),fam:mFam(d)[0],escolhida:!!d.familia,rem:i.rem!=null?i.rem:remOf(d),juros:+(mJuros(d)??0)||0,atrasada:late,nivel:nv,nivelDado:+d.nivel>=1||!!d.urgent,forma:i.forma,porMes:i.porMes||0,ordem:ord[d.id]})}
 for(const x of b.fixas)if(x.cartao)dv.push({id:x.id,nome:nm(x.nome),fam:'cartao',rem:x.rem,nivel:3,forma:'parcelas',porMes:x.v,cartao:true});
 // o plano das dívidas de verdade (as compras parceladas no cartão seguem na fatura e não contam como fila)
 const reais=b.todas.filter(x=>!x.cartao);
 const livre=!reais.length?0:reais.every(x=>s.pagas[x.id]!=null)?Math.max(...reais.map(x=>s.pagas[x.id])):null;
 const paraFila=b.caras.reduce((t,x)=>t+(((s.al[b.m0]||{})[x.id])||0),0);
 // a fatura: o que venceu e ficou aberto, e as que foram pagas só em parte
 let fatura=null;
 if(ok){let bl=[];try{bl=typeof billsInfo==='function'?billsInfo():[billInfo()].filter(Boolean)}catch(e){}
  const venc=bl.filter(z=>z&&z.open>.5&&z.due<TODAY),parc=[];
  for(const z of S.bills||[]){const tot=+z.total_amount||0,due=String(z.due_date||'').slice(0,10);if(!(tot>0)||!(due<TODAY))continue;
   const pg=(z.payments||[]).reduce((t,p)=>t+(+p.amount||0),0);if(pg>.5&&pg<tot-.5)parc.push(due)}
  for(const z of venc)if(!parc.includes(z.due))parc.push(z.due);
  fatura={aberta:venc.reduce((t,z)=>t+z.open,0),vencida:venc.length>0,parciais:parc}}
 const neg=ok&&!bank.semSaldo&&+bank.conta<-1?-bank.conta:0;
 // contas da agenda que passaram do dia (as das dívidas entram pelo atraso de cada dívida)
 let atrasos=0;try{const de=new Date(NOW);de.setDate(de.getDate()-30);for(const x of itemsBetween(de,pd(TODAY)))if(!x.done&&x.kind!=='receber'&&!x.plano&&!x.debt&&!x.bill&&x.on<TODAY)atrasos++}catch(e){}
 // o combinado dos últimos 60 dias: o que saiu e o que ficou pra trás
 let feitos=0,perdidos=0;try{const de=new Date(NOW);de.setDate(de.getDate()-60);for(const x of dvItens(de,pd(TODAY))){if(x.on>=TODAY)continue;if(x.done)feitos++;else if(!x.naFatura&&!x.plano)perdidos++}}catch(e){}
 return {hoje:TODAY,renda:b.R0,rendaSabida:true,sobra:b.G0,gastos:b.gastos,varia:!!b.varia,negocio:(a.entra||[]).some(v=>v==='empresa'||v==='freela'),
  reserva:ok&&S.invOk&&bank.caix!=null?+bank.caix||0:null,reservaDita:a.hoje==='reserva',reservaAlvo:b.resAlvo,dividas:dv,plano:{livre,temFila:reais.length>0,paraFila},
  fatura,contaNegativa:neg,atrasos,adesao:{feitos,perdidos},sonho:!!b.sonho,banco:!!b.me,mesesMedidos:b.me?b.me.n:0,hist:fotos()}}

/* o estudo pronto: pra tela (dinheiro no jeito do app, que some com o olhinho) ou pra conversa */
function agora(praChat){if(!ligado())return null;const x=coleta(!!praChat);return x?X.calc(x,K,praChat?null:dinheiro):null}

/* ---------- a foto do mês, guardada neste aparelho (some no "Reiniciar o app", junto com o resto) ---------- */
const CHAVE='vio-raiox';
function fotos(){try{const z=JSON.parse(localStorage.getItem(CHAVE)||'null');return z&&Array.isArray(z.h)?z.h.filter(f=>f&&typeof f.m==='string'):[]}catch(e){return []}}
function guarda(r){try{if(!r)return false;const old=fotos(),cur=old.find(z=>z.m===r.foto.m);
 if(cur&&(!X.fotoMudou(cur,r.foto)||(cur.em&&(pd(TODAY)-pd(cur.em))/864e5<7)))return false;
 localStorage.setItem(CHAVE,JSON.stringify({v:1,h:X.guardaFoto(old,{...r.foto,em:TODAY})}));return true}catch(e){return false}}

/* ---------- a tela ---------- */
const linha=(ic,cor,tit,det)=>`<div class="vrow vpl-se">${V.icon(ic,cor)}<span class="info"><strong>${esc(tit)}</strong>${det?`<small>${esc(det)}</small>`:''}</span></div>`;
const COR=['','var(--v-dim)','var(--v-act)','var(--v-coral)'],ICA=['','info','bell','fire'];
const DICA={renda_varia:'Renda que varia',negocio:'Dinheiro do negócio',depois:'Depois da última parcela'};
function secao(r){
 const nota=`<div class="vcard vrx" data-rx="nota"><strong>${esc(r.faixa.nome)} · ${r.nota} de 100</strong><p>${esc(r.frase)}</p>
<div class="vpl-bars">${r.frentes.map(f=>`<div data-rxf="${f.id}"><span>${esc(f.nome)}<b>${f.n}</b></span>${track(f.n)}</div>`).join('')}</div></div>`;
 const fase=`<div class="vcard vrx" data-rx="fase"><strong>Sua fase: ${esc(r.fase.nome)}</strong><p>${esc(r.fase.porque)}</p>
<ul>${r.fase.passos.map((t,i)=>`<li>${VI(i?'arrowRight':'flag',17)}<span>${esc(t)}</span></li>`).join('')}</ul></div>`;
 const ls=[];
 for(const a of r.alertas)ls.push(linha(ICA[a.n],COR[a.n],a.t,a.d));
 for(const t of r.triagem)ls.push(row(`data-dvver="${esc(t.id)}"`,t.k==='perguntar'?'help':'upRight',esc(t.nome),esc(t.d),'',t.k==='perguntar'?'var(--v-act)':'var(--v-coral)'));
 if(r.vitoria)ls.push(row(`data-dvver="${esc(r.vitoria.id)}"`,'trophy','Vitória rápida: '+esc(r.vitoria.nome),esc(`É pequena e acaba em ${X.prazo(r.vitoria.meses)}. Vale matar antes das outras.`),'','var(--v-mint)'));
 if(r.adapta)ls.push(linha('gauge','var(--v-act)','Passo menor',r.adapta.t));
 for(const d of r.dicas)ls.push(linha('sparkle','var(--v-act)',DICA[d.k]||'Dica',d.t));
 for(const e of r.encaminhar)ls.push(linha(e.id==='cvv'?'heart':'shield',e.id==='cvv'?'#ffb3c7':'var(--v-mint)',e.rotulo,e.para));
 const W=K.nucleo.frentes.map(f=>`${f.nome.toLowerCase()} (${f.peso}%)`),como=`A nota junta quatro frentes: ${W.slice(0,-1).join(', ')} e ${W[W.length-1]}. A fase sai da sua sobra, dos atrasos, do juro e de quando o plano fecha. Tudo calculado aqui no seu aparelho, com os seus dados.`
  +(r.teto!=null?` Enquanto a fase for “${r.fase.nome}”, a nota não passa de ${r.teto}.`:'')+(r.confianca==='alta'?'':r.banco?' Com mais um mês de banco, a leitura fica mais certeira.':' Com o banco conectado, a leitura fica mais certeira.')+(r.incerto?' Ainda não sei quanto você tem guardado.':'');
 return `<div class="vrx-box">${head('Raio-X')}${nota}${fase}${ls.length?panel(ls.join(''),'vrx-l'):''}<p class="vnote vrx-como">${esc(como)}</p></div>`}

function poe(){if(!ligado())return;const box=document.querySelector('#sheetBody');if(!box||box.querySelector('.vrx-box'))return;
 const anc=box.querySelector('.vpl-banco')||box.querySelector('.vpl-hoje');if(!anc)return;const r=agora(false);if(!r)return;
 anc.insertAdjacentHTML('afterend',secao(r));guarda(r)}
{const f0=PG.plano;PG.plano=function(){const z=f0.apply(this,arguments);try{poe()}catch(e){console.warn('raio-x',e)}return z}}

/* ---------- a conversa: o Dito recebe o estudo junto com a situação ---------- */
if(typeof snapshot==='function'){const s0=snapshot;
 // o raio_x vai logo no começo da situação: a conversa de teste corta a situação quando ela é grande, e o estudo não pode ser o que fica de fora
 snapshot=function(){const z=s0.apply(this,arguments);try{const r=agora(true);if(r&&z&&typeof z==='object'){guarda(r);return Object.assign({hoje:z.hoje,raio_x:X.paraChat(r)},z)}}catch(e){console.warn('raio-x na conversa',e)}return z}}

if(window.GWdev)setTimeout(()=>{if(window.GWdev)window.GWdev.raiox={liga:v=>{FORCA=v==null?null:!!v},ligado,coleta:c=>coleta(!!c),agora:c=>agora(!!c),chat:()=>{const r=agora(true);return r?X.paraChat(r):null},guarda:()=>guarda(agora(false)),fotos,situacao:()=>snapshot(),secao:()=>{const r=agora(false);return r?secao(r):''}}},0);
})();
