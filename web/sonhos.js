/* ================= DESATOU · Sonhos =================
   A quarta aba (desenho 12-01). O primeiro sonho da fila com a foto da pessoa, o Dito perguntando o que tá afastando ela
   dele, o caminho até lá (dívidas primeiro, sonho depois, com as datas do roteiro), os outros sonhos e as conquistas.
   A data na foto é a meta que a pessoa escolheu; a última do caminho é a previsão no ritmo de hoje, e não uma promessa.
   "O que tá te afastando desse sonho?" tem quatro respostas, e cada uma abre um caminho feito com o dinheiro dela:
     As dívidas (12-07) → quando elas acabam e quando o sonho chega · Falta dinheiro (12-08) → onde achar · O prazo (12-09) →
     a data que cabe · Um hábito → "Conta pro Dito" (web/cuidado.js), que continua só no aparelho.
   O toque na resposta só abre a página: não é guardado, não vai pro servidor nem pra IA.
   Aqui fica também a página de um sonho (12-02): quanto custa, quanto por mês, quando chega no ritmo de hoje, e guardar. */
(function(){const V=window.VIO,C=window.CASA;if(!V||!C)return;
const {VI,B,head,setH,hap,calm,cash,PG,P,sh,sb,V_page,topTab,dreamIcon,E_VEM}=V,$=id=>document.getElementById(id);

/* ---------- a aba ---------- */
{const dv=$('v-nome')||$('v-dividas');
 if(dv&&!$('v-sonhos')){const s=document.createElement('section');s.className='view';s.id='v-sonhos';
  s.innerHTML='<div class="vv"><div class="vtop" id="vTopS"></div><div id="vSonhos"></div><div id="vCq"></div></div>';dv.after(s)}
 if(typeof TABS!=='undefined'&&!TABS.includes('sonhos'))TABS.splice(Math.max(0,TABS.indexOf('gestor')),0,'sonhos');
 if(location.hash==='#sonhos'&&typeof route==='function')setTimeout(route,0)}

/* ---------- contas ---------- */
const MES3=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
/* m: o mês do roteiro, contado a partir de 1 (o mês de agora) */
const ymDe=m=>{const d=new Date(NOW.getFullYear(),NOW.getMonth()+m-1,1);return [d.getFullYear(),d.getMonth()+1]};
const rot=t=>t?MES3[t[1]-1]+'/'+t[0]:'',iso=t=>t[0]+'-'+String(t[1]).padStart(2,'0'),mesesAte=t=>(t[0]-NOW.getFullYear())*12+t[1]-(NOW.getMonth()+1);
const fila=()=>(S.dreams||[]).filter(d=>!d.done).sort(dOrd),primeiro=()=>fila()[0]||null;
const tem=d=>({sv:+d.saved||0,ct:+d.cost||0,p:+d.cost?Math.min(100,(+d.saved||0)/d.cost*100):0});
/* o roteiro pronto: b é o que entra na conta, s é o mês a mês. chega: o mês em que o dinheiro do sonho fica completo */
function roteiro(){try{const a=window.PLANO&&PLANO.agora();if(!a)return null;const lendo=PLANO.chegando?PLANO.chegando():false;return {b:a.b,s:a.s,lendo}}catch(x){return null}}
const doRoteiro=(r,d)=>!!(r&&r.b.sonho&&d&&r.b.sonho.id===d.id);

/* ---------- peças ---------- */
const foto=d=>{const src=dImg(d);return src?`<img class="vph" src="${esc(src)}" alt="" draggable="false">`:''};
/* valor escondido some da tela e da leitura em voz alta */
const oculto=(n=4)=>`<span class="cobs" aria-hidden="true">${'•'.repeat(n)}</span><span class="vh">valor oculto</span>`,grana=n=>V.hide()?oculto():cash(n);
const pct=d=>{const {ct,p}=tem(d);return ct&&!V.hide()?Math.round(p)+'%':''}; // o número arredonda; a barra vai no ponto exato
const barra=(cls,p)=>`<span class="${cls}" aria-hidden="true">${V.hide()?'':`<i style="width:${p.toFixed(3)}%"></i>`}</span>`;
/* o sonho da frente: o cartão inteiro abre a página dele; Guardar é outro botão, por cima */
function capa(d){const {sv,ct,p}=tem(d),t=dTarget(d),pt=pct(d);
 return `<article class="vsh${dImg(d)?' vph':''}" aria-label="${esc(d.name)}">${foto(d)}<div class="vsh-t"><span class="lab">${VI(dreamIcon(d.name),17)}${t?'Meta · '+esc(rot(t)):ct?'Sem data ainda':'Sem valor ainda'}</span><span class="vsh-go" aria-hidden="true">${VI('upRight',21)}</span></div>
 <div class="vsh-i"><div class="vsh-n"><h2 class="nm">${esc(d.name)}</h2>${pt?`<b>${pt}</b>`:''}</div>${ct?barra('vsh-m',p):''}
 <div class="vsh-r"><div class="vsh-v">${ct?(V.hide()?`<b>${oculto(6)}</b>`:`<b>${cash(sv)}</b><small>de ${cash(ct)}</small>`):'<small>Quanto ele custa?</small>'}</div><button type="button" class="vsh-b" data-dream="${esc(d.id)}" aria-label="Abrir ${esc(d.name)}"></button>${ct?B(`data-sguarda="${esc(d.id)}"`,VI('plus',19)+'Guardar','vsh-g',`Guardar pra ${d.name}`):B(`data-dedit="${esc(d.id)}"`,'Pôr o valor','vsh-g')}</div></div></article>`}
/* o caminho: hoje, livre das dívidas, sonho. Um fio entre um marco e o outro */
function caminho(d,r){const {sv,p}=tem(d),n=S.debts.filter(x=>x.status!=='quitada'&&remOf(x)>0).length||r.b.todas.length,liv=r.s.livre,che=r.s.sonMes,longe='mais de 5 anos',src=dImg(d),t0=dTarget(d),tarde=t0&&che>1&&iso(ymDe(che))>iso(t0); // n: as mesmas que a aba Dívidas conta
 const l=[['ja',VI('check',21),'Hoje',sv>0?`${grana(sv)} guardados`:'Começa do zero, e tudo bem',V.hide()?'':Math.round(p)+'%']];
 if(r.b.todas.length&&liv!==0)l.push(['no',VI('knot',21),'Livre das dívidas',n===1?'1 dívida pra desatar':n+' dívidas pra desatar',liv!=null?rot(ymDe(liv)):longe]);
 l.push(['fim',src?`<img src="${esc(src)}" alt="" draggable="false">`:VI(dreamIcon(d.name),20),esc(d.name),tarde?`Você queria em ${rot(t0)}`:'O dinheiro todo guardado',che===0?'Já dá':'<small>Previsão</small>'+(che!=null?rot(ymDe(che)):longe)]);
 return `<ol class="vpanel vcam">${l.map(([c,no,t,sub,v],i)=>`<li class="${c}" data-en="m${i}"><span class="vcam-n">${no}</span><div class="vcam-t"><strong>${t}</strong><small>${sub}</small></div><b class="vcam-v">${v}</b>${i<l.length-1?`<i class="vcam-f ${c} ${l[i+1][0]}" aria-hidden="true"></i>`:''}</li>`).join('')}</ol>`}
const semCaminho=(r,d)=>!doRoteiro(r,d)||r.lendo||!(r.b.G>0);
const OPS=[['dividas','knot','As dívidas'],['sobra','coins','Falta dinheiro'],['habito','heart','Um hábito'],['prazo','calendar','O prazo']];
function pergunta(){const dev=S.debts.some(x=>x.status!=='quitada'&&remOf(x)>0),ops=OPS.filter(o=>o[0]!=='dividas'||dev).map(o=>o[0]==='habito'&&window.CUIDADO&&CUIDADO.on()?['habito','heart','Meu cuidado']:o);
 return `<article class="vdito vspq" aria-label="Conta pro Dito"><div class="vdito-row">${ditoFace('escuta')}<div class="vdito-b"><small class="vdito-by">${VI('sparkle',14)}Conta pro Dito</small><h2 class="vspq-t">O que tá te afastando desse sonho? <span>Posso te ajudar.</span></h2></div></div>
 <div class="vsp-o">${ops.map(([k,ic,t])=>B(`data-safasta="${k}"`,VI(ic,19)+`<span>${t}</span>`,'vdito-a')).join('')}</div></article>`}
/* os outros: uma linha pra cada, com o tanto que já tem. Os realizados também, com o visto no lugar do ícone */
const linha=d=>{const {sv,ct,p}=tem(d),src=dImg(d);return `<button type="button" class="vso" data-dream="${esc(d.id)}" data-en="s-${esc(d.id)}"><span class="vso-i">${src?`<img src="${esc(src)}" alt="" draggable="false">`:VI(dreamIcon(d.name),24)}</span><span class="vso-t"><strong>${esc(d.name)}</strong><small>${ct?(V.hide()?oculto(6):`${cash(sv)} de ${cash(ct)}`):'Sem valor ainda'}</small>${ct?barra('vso-p',p):''}</span>${VI('next',17)}</button>`};
const feito=d=>`<button type="button" class="vso ok" data-dream="${esc(d.id)}" data-en="s-${esc(d.id)}"><span class="vso-i">${VI('check',22)}</span><span class="vso-t"><strong>${esc(d.name)}</strong><small>Realizado</small></span>${VI('next',17)}</button>`;
/* nenhum sonho ainda (12-01c) */
const vazio=()=>`<section class="vsv" aria-labelledby="vsvT">${ditoFace('ideia')}<h2 id="vsvT">O que você <br>quer realizar?</h2><p>Uma viagem, a casa, um curso. Põe uma foto e o valor que eu faço a conta de quanto por mês.</p><button type="button" class="vaf-cta" data-dnew>${VI('plus',20)}Pôr meu primeiro sonho</button></section>`;
function render(){const box=$('vSonhos');if(!box)return;setH($('vTopS'),topTab('Sonhos'));
 if(!S.loaded.dreams){setH(box,'<span class="vsh vsk" aria-hidden="true"></span>');return}
 const l=fila(),d=l[0],fim=(S.dreams||[]).filter(x=>x.done).sort((a,b)=>(b.doneAt||0)-(a.doneAt||0));let h='';
 if(!d)h=vazio();
 else{const r=roteiro();h=capa(d)+pergunta()+(semCaminho(r,d)?'':head('O caminho até lá','data-vpage="roteiro"','Ver roteiro')+caminho(d,r))
  +`<div class="vhead"><h2>${l.length>1?'Outros sonhos':'Mais um?'}</h2>${B('data-dnew',VI('plus',16)+'Novo sonho','vlink')}</div>${l.slice(1).map(linha).join('')}`}
 if(fim.length)h+=head('Realizados').replace('class="vhead"','class="vhead ok"')+fim.map(feito).join('');
 if(setH(box,h)&&estreou){topoEntra();observa()}
 refaz();
 /* a resposta que abriu antes de o roteiro ficar pronto se completa quando ele chega */
 if(AF.lendo&&sh.classList.contains('on')&&P.key==='afasta:'+AF.k){const r=roteiro();if(r&&!r.lendo)PG.afasta(AF.k)}}
{const rd=renderDreams;renderDreams=function(){const r=rd.apply(this,arguments);try{render()}catch(x){console.warn('sonhos',x)}return r}}
/* o caminho muda quando muda dívida, renda ou agenda */
{const rd=renderDebts;renderDebts=function(){const r=rd.apply(this,arguments);try{render()}catch(x){console.warn('sonhos',x)}return r}}
{const rc=renderConq;renderConq=function(){const r=rc.apply(this,arguments);try{const e=document.querySelector('#vCq .vach');if(e)e.dataset.en='cq';if(estreou)observa()}catch(x){console.warn('sonhos',x)}return r}}

/* ---------- a entrada ----------
   Na primeira vez: a foto, a pergunta 55 ms depois e a barra, que cresce até o valor real. O que vem embaixo entra quando
   20% dele aparece acima do menu, uma vez só; o fio e a barrinha se desenham em seguida. O cabeçalho e o menu não se mexem */
let estreou=false,olho=null;const chegou=new Set();
function topoEntra(espera=0){const b=$('vSonhos'),i=b.querySelector('.vsh-m>i');C.entra('son-capa',b.querySelector('.vsh,.vsv'),C.SOBE(.12),420,espera);C.entra('son-dito',b.querySelector('.vspq'),C.SOBE(.12),420,espera+55);
 if(V.hide())C.ja('son-barra');else C.entra('son-barra',i,C.ENCHE,700,espera+190)}
function chega(e){const n='son:'+e.dataset.en;chegou.add(e.dataset.en);C.entra(n,e,C.SOBE(.12),420);C.entra(n+':fio',e.querySelector('.vcam-f'),C.DESCE,380,110);if(V.hide())C.ja(n+':barra');else C.entra(n+':barra',e.querySelector('.vso-p>i'),C.ENCHE,700,100)}
function observa(){if(calm()||!('IntersectionObserver' in window))return;const dk=document.querySelector('.vdock'),lim=dk?dk.getBoundingClientRect().top-3:innerHeight-105;
 if(olho)olho.disconnect();olho=new IntersectionObserver(l=>{for(const x of l)if(x.isIntersecting){olho.unobserve(x.target);chega(x.target)}},{rootMargin:`0px 0px -${Math.max(0,Math.round(innerHeight-lim))}px 0px`,threshold:.2});
 for(const e of document.querySelectorAll('#vSonhos .vcam>li,#vSonhos .vso,#vCq .vach')){if(chegou.has(e.dataset.en)){chega(e);continue}
  const r=e.getBoundingClientRect(),v=Math.min(r.bottom,lim)-Math.max(r.top,0);if(r.height&&v>=r.height*.2)chega(e);else olho.observe(e)}}
C.TELA.sonhos=espera=>{estreou=true;topoEntra(espera);observa()};

/* ---------- as respostas (12-07, 12-08 e 12-09) ----------
   A mesma página pras três: o nome da resposta, o título e a cabeça do Dito, a frase, o painel, as ações e, no pé, um botão */
const AF={k:'',lendo:false,de:''}; // k: a que está aberta; lendo: abriu com o roteiro ainda chegando; de: de onde a pessoa veio
const COR={dividas:'var(--v-act)',sobra:'var(--v-mint)',prazo:'#a6bdff'};
const topo=(k,cara,t,p)=>{const o=OPS.find(x=>x[0]===k);return `<div data-sobe><div class="vaf-h"><div><div class="vdito-by" style="color:${COR[k]}">${VI(o[1],17)}${o[2]}</div><h1 class="vaf-t" tabindex="-1">${t}</h1></div>${ditoFace(cara)}</div><p class="vaf-p">${p}</p></div>`};
/* a linha de ação: a linha inteira é o botão */
const li=(at,ic,nome,sub,o={})=>`<button type="button" class="vaf-l" ${at}><span class="vaf-i${o.verde?' m':''}">${VI(ic,22)}</span><span class="vaf-x"><b>${nome}</b><span>${sub}</span></span>${o.selo||''}${VI('next',17)}</button>`;
const lista=(t,h)=>`<section data-sobe><h2 class="vaf-s">${t}</h2><div class="vpanel">${h}</div></section>`;
const nota=h=>`<aside class="vaf-nt" data-sobe>${VI('coins',19)}<p>${V.hide()?oculto():h}</p></aside>`;
const pe=h=>`<div class="vaf-pe">${h}</div>`,cta=(at,t,cls='')=>`<button type="button" class="vaf-cta ${cls}" ${at}>${t}</button>`;
/* R$ 100 a mais por mês: quantos meses antes o sonho chega */
function maisCem(r){try{const s=PLANO.simula({mais:100});if(s.sonMes!=null&&r.s.sonMes!=null&&s.sonMes<r.s.sonMes)return {n:r.s.sonMes-s.sonMes,em:rot(ymDe(s.sonMes))};if(s.sonMes!=null&&r.s.sonMes==null)return {n:0,em:rot(ymDe(s.sonMes))}}catch(x){}return null}
const meses=n=>n===1?'1 mês':n+' meses';
/* o número que conta até o valor (só no comparativo): na tela conta; pra quem ouve, só o resultado */
const cifra=(v,cls='',vago='—')=>`<strong class="${cls}">${v==null?vago:V.hide()?oculto():`<span class="vh">${cash(v)}</span><span class="vaf-v" aria-hidden="true" data-v="${v}">${cash(v)}</span>`}</strong>`;
const RESP={
 dividas(d,r){const liv=r&&r.s.livre,ok=r&&!r.lendo&&r.b.G>0,m=ok?maisCem(r):null,cara=ok&&r.b.caras.find(x=>x.j>=6),dc=cara&&S.debts.find(x=>x.id===cara.id),cem=cash(100);
  const p=!ok?'Enquanto elas estão aí, o juro leva o dinheiro do sonho. Uma de cada vez, a gente solta esse nó.'
   :liv!=null?`No ritmo de hoje, elas acabam em ${rot(ymDe(liv))}. Aí o dinheiro que ia pra elas passa a ir pro sonho.`:'No ritmo de hoje, elas passam de 5 anos. Dá pra encurtar, e eu te mostro por onde.';
  return topo('dividas','fala','Primeiro a <br>gente desata',p)+(ok&&doRoteiro(r,d)?`<div data-sobe>${caminho(d,r)}</div>`:'')
   +lista('Pra chegar antes',(cara?li(dc&&typeof ngElegivel==='function'&&ngElegivel(dc)?`data-ngdebt="${esc(cara.id)}"`:'data-vpage="negociar"','chat','Renegociar '+esc(cara.nome),'É a que cobra mais juro'):li('data-vpage="negociar"','chat','Negociar com quem cobra','Quanto oferecer e a mensagem pronta'))
    +li('data-act="split"','arrows','Dividir o próximo dinheiro','Dívida, reserva e sonho, cada um com a sua parte',{verde:1}))
   +(m?nota(m.n?`<b>${cem} a mais por mês</b><br>O sonho chega ${meses(m.n)} antes, em <em>${m.em}</em>`:`<b>${cem} a mais por mês mudam o jogo</b><br>O sonho entra no plano e chega em <em>${m.em}</em>`):'')
   +pe(cta('data-ir="dividas"','Ver qual atacar primeiro'))},
 sobra(d,r){const pl=plan(d),pronto=r&&!r.lendo,G=r?Math.max(0,r.b.G0):0,quer=pl?Math.ceil(pl.pm):0,dev=r&&r.b.todas.length,m=pronto&&r.b.G>0?maisCem(r):null,as=PG.assinInfo?PG.assinInfo():null;
  const p=!pronto?'Deixa eu olhar onde o dinheiro tá indo.':G<=0?'Hoje não sobra nada no fim do mês. O primeiro passo é achar por onde ele vaza.':quer&&G>=quer?(dev?`Até sobra, só que as dívidas levam a maior parte. Cada real que você achar aqui adianta os dois.`:'Sobra, sim. Falta separar no dia em que o dinheiro cai.'):'Sobra pouco pro que o sonho pede. Dá pra achar mais sem cortar o que importa.';
  return topo('sobra','pensa','Bora achar <br>esse dinheiro',p)+`<div class="vaf-2" data-sobe><div><span>Sobra por mês</span>${cifra(pronto?Math.round(G):null,pronto&&G>0?'m':'','…')}</div><div><span>O sonho pede</span>${cifra(quer||null)}</div></div>`
   +lista('Onde procurar',li('data-vpage="assinaturas"','repeat','Gastos que se repetem',as?esc(as.sub):'Assinatura e cobrança que você nem lembra',{selo:PG.assinSelo?PG.assinSelo(as,'vaf-n'):''})+li('data-vpage="tetos"','target','Tetos do mês','Quanto já foi em comida, transporte e o resto')+li('data-act="split"','arrows','Dividir o próximo dinheiro','A parte do sonho sai antes de gastar',{verde:1}))
   +(m&&m.n?nota(`Com <b>${cash(100)} a mais por mês</b>, ${esc(d.name)} chega ${meses(m.n)} antes, em <em>${m.em}</em>.`):'')
   +pe(cta('data-vpage="assinaturas"','Rever o que se repete'))},
 prazo(d,r){const {ct}=tem(d),t0=dTarget(d);if(!ct)return topo('prazo','ideia','Quanto ele custa?','Com o valor e a data, eu faço a conta de quanto guardar por mês.')+pe(cta(`data-dedit="${esc(d.id)}"`,'Pôr o valor'));
  const op=opcoes(d,r),x=op.find(o=>o.rot)||op.find(o=>!o.atual)||op[0];PZ.id=d.id;PZ.v=iso(x.t); // abriu de novo: a escolha que não foi confirmada não vale mais
  return topo('prazo','ideia','Dá pra mexer <br>na data',t0?'Um prazo que cabe no mês anda mais do que um prazo que aperta. Escolhe um:':'Sonho com data anda. Escolhe uma que cabe no seu mês:')
   +`<div class="vpanel vaf-r" data-sobe role="radiogroup" aria-label="Prazo do sonho">${op.map(o=>`<label class="vaf-o"><input type="radio" name="vafPrazo" value="${iso(o.t)}" data-rot="${rot(o.t)}"${o.atual?' data-atual':''}${o===x?' checked':''}><span class="vaf-x"><b>${rot(o.t)}</b><span>${o.rot?'No ritmo do seu roteiro':o.atual?'Como está hoje':'Mais '+meses(mesesAte(o.t)-(t0?mesesAte(t0):0))}</span></span><span class="vaf-g">${V.hide()?oculto():`<b>${cash(Math.ceil(o.pm))}</b> <small>por mês</small>`}</span><span class="vaf-c" aria-hidden="true">${VI('check',16)}</span></label>`).join('')}</div>
   <aside class="vaf-nt i" data-sobe>${VI('info',17)}<p>A conta já põe a inflação, de uns 5% ao ano.</p></aside>`+pe(ctaPrazo(x.atual?'':rot(x.t),d.id))}};
const PZ={id:'',v:''};
/* a data de hoje marcada: não tem o que mudar, e o botão só volta */
const ctaPrazo=(dt,id)=>dt?cta(`id="vafGo" data-sprazogo="${esc(id)}"`,`Mudar pra <span class="vaf-dt">${dt}</span>`):cta('id="vafGo" data-vback','Deixar como está','s');
document.addEventListener('change',e=>{const i=e.target;if(!i.matches||!i.matches('input[name="vafPrazo"]')||!i.checked)return;PZ.v=i.value;hap('sel');
 const b=$('vafGo');if(b)b.outerHTML=ctaPrazo(i.hasAttribute('data-atual')?'':i.dataset.rot,PZ.id);if(calm())return;
 const bola=i.parentElement.querySelector('.vaf-c'),dt=document.querySelector('#vafGo .vaf-dt');sb.querySelectorAll('.vaf-c').forEach(x=>x.getAnimations().forEach(a=>a.cancel()));
 try{bola.animate([{transform:'scale(.81)'},{transform:'scale(1.035)',offset:.7},{transform:'none'}],{duration:300,easing:E_VEM});if(dt)dt.animate([{opacity:.4,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:210,easing:E_VEM})}catch(x){}});
/* as datas: a de hoje, seis meses e um ano depois, e a do roteiro (quando o dinheiro fica completo no ritmo dela) */
function opcoes(d,r){const t0=dTarget(d),n0=t0?Math.max(1,mesesAte(t0)):12,add=n=>{const x=new Date(NOW.getFullYear(),NOW.getMonth()+n,1);return [x.getFullYear(),x.getMonth()+1]};
 const l=[];if(t0&&mesesAte(t0)>0)l.push({t:t0,atual:true});l.push({t:add(n0+6)},{t:add(n0+12)});
 if(r&&!r.lendo&&doRoteiro(r,d)&&r.s.sonMes>1)l.push({t:ymDe(r.s.sonMes),rot:true});
 const vis=new Map();for(const o of l){const k=iso(o.t),e=vis.get(k);if(e)Object.assign(e,o);else vis.set(k,o)}
 return [...vis.values()].sort((a,b)=>iso(a.t).localeCompare(iso(b.t))).map(o=>{const p=plan({...d,target:iso(o.t),when:''});return {...o,pm:p?Math.max(0,p.pm):0}})}
let conta=0;
function para(){cancelAnimationFrame(conta);conta=0;sb.querySelectorAll('.vaf-v').forEach(e=>{e.textContent=cash(+e.dataset.v)})}
function conte(){const l=[...sb.querySelectorAll('.vaf-v')];if(calm()||V.hide()||!l.length)return;l.forEach(e=>{e.style.minWidth=Math.ceil(e.getBoundingClientRect().width)+'px'});const t0=performance.now();
 const q=t=>{if(!l[0].isConnected)return;const f=Math.min(1,Math.max(0,(t-t0)/620));if(f===1){para();return}const k=1-Math.pow(1-f,3);l.forEach(e=>{e.textContent=cash(Math.round(+e.dataset.v*k))});conta=requestAnimationFrame(q)};q(t0)}
PG.afasta=function(k){const d=primeiro();if(!d||!RESP[k])return;const r=roteiro(),volta=P.replay,mesma=sh.classList.contains('on')&&P.key==='afasta:'+k;AF.k=k;AF.lendo=!r||r.lendo;
 cancelAnimationFrame(conta);V_page('afasta:'+k,'Conta pro Dito',`<div class="vaf">${RESP[k](d,r).replace('<div class="vaf-pe">','</div><div class="vaf-pe">')}`,{reopen:()=>PG.afasta(k)});
 const cx=sb.querySelector(':scope>.vaf');if(!cx||volta||mesma)return;AF.de=k;
 /* a página tem a entrada dela: cancela a cascata das outras, na mesma hora, antes de qualquer quadro */
 for(const e of sb.querySelectorAll(':scope>.vaf,:scope>.vaf-pe'))e.getAnimations().forEach(a=>a.cancel());
 try{cx.querySelector('.vaf-t').focus({preventScroll:true})}catch(x){}
 if(calm())return;const an=(e,q,duration,delay)=>{try{e.animate(q,{duration,delay,easing:E_VEM,fill:'backwards'})}catch(x){}};
 cx.querySelectorAll('[data-sobe]').forEach((e,i)=>an(e,C.SOBE(.12),420,i*55));cx.querySelectorAll('.vcam-f').forEach((e,i)=>an(e,C.DESCE,380,135+i*110));if(k==='sobra')conte()};
/* fechou: para o que estava andando e devolve o foco pro que a pessoa tocou, no mesmo ponto da tela */
new MutationObserver(()=>{if(sh.classList.contains('on')||!AF.de&&!TELA2.de)return;const k=AF.de,s=TELA2.de;AF.de=TELA2.de=TELA2.id='';AF.lendo=false;cancelAnimationFrame(conta);
 try{sb.getAnimations({subtree:true}).forEach(a=>a.cancel())}catch(x){}
 const aba=document.body.dataset.tab;if(aba!=='sonhos'&&aba!=='inicio')return;const a=document.activeElement;if(a&&a!==document.body&&!sh.contains(a))return;
 const b=[...document.querySelectorAll(k?`.vsp-o [data-safasta="${k}"]`:`#v-${aba} [data-dream]`)].find(e=>k||e.dataset.dream===s);if(b)try{b.focus({preventScroll:true})}catch(x){}}).observe(sh,{attributes:true,attributeFilter:['class']});

/* ---------- a página de um sonho (12-02) ----------
   De cima pra baixo: quanto custa e quanto já tem (na foto da pessoa, se ela pôs uma) · quanto guardar por mês, e quando chega no
   ritmo de hoje · guardar um valor · pôr em primeiro e realizar. A conta inteira (inflação e rendimento) fica em "Ver cálculo".
   Valor de verdade sai com os centavos dele; o que é estimativa sai arredondado, com ,00 */
const TELA2={id:'',sig:'',de:'',p:0};
const est=n=>grana(Math.round(n)),forte=(t,c='')=>`<b${c?` class="${c}"`:''}>${t}</b>`;
/* a frase do ritmo: com o que sobra hoje, quando chega e quanto falta por mês pra data escolhida */
function ritmo(d,p){const c=cap0(),e=c!=null&&c>0?etaWith(d,c):null,pm=Math.ceil(p.pm),outros=S.dreams.filter(x=>x.id!==d.id&&!x.done).map(plan).filter(Boolean).reduce((a,x)=>a+x.pm,0);
 if(p.past)return `O prazo já passou. ${forte('Coloca uma data nova')} em Editar.`;
 if(c==null)return '';
 if(c<=0)return `${forte('Hoje não sobra pra guardar.')} Quando sobrar, esse é o valor do mês.`;
 if(p.pm>c+.5)return `Com ${grana(c)} por mês, você chega ${e?'em '+forte(e.lab):forte('bem depois')}. Pra bater ${p.lab}, faltam ${forte(est(Math.ceil(p.pm-c))+' por mês')}, ou dá pra esticar o prazo.`;
 if(p.pm+outros>c+.5)return `Somando os outros sonhos, as metas passam do que sobra (${grana(c)} por mês). Vale escolher qual vem primeiro.`;
 return e&&e.lab!==p.lab?`Com ${grana(c)} por mês, você chega em ${forte(e.lab,'m')}, antes do prazo.`:`Cabe no seu mês: hoje dá pra guardar ${grana(c)}.`}
function mes(d){const ct=+d.cost||0,p=plan(d),ed=t=>B(`data-dedit="${esc(d.id)}"`,t,'vlink vsd-ed');if(!ct||d.done)return '';
 if(!p)return `<section class="vpanel vsd-m so" data-sobe><p>${d.when?'Quando: '+esc(d.when)+'. ':''}Com uma data, eu calculo quanto guardar por mês.</p>${ed('Pôr uma data')}</section>`;
 if(p.need<=0)return `<section class="vpanel vsd-m so" data-sobe><p>${forte('Já dá!','m')} O que você guardou cobre o sonho, até com a inflação.</p></section>`;
 const pm=Math.ceil(p.pm),mi=monthIn(d),r=ritmo(d,p);
 return `<section class="vpanel vsd-m" data-sobe><div class="vsd-pm"><strong>${est(pm)}<small>/mês</small></strong><span>até ${p.lab}</span></div>${barra('vsd-b f',Math.min(100,mi/Math.max(1,pm)*100))}<p>Este mês: ${grana(mi)} de ${est(pm)}.</p>${r?`<div class="vsd-e">${r}</div>`:''}
 <details class="vsd-c"><summary><span>Ver cálculo</span>${VI('down',17)}</summary><div class="vsd-x"><p>Hoje custa ${grana(ct)}. Com a inflação de uns 5% ao ano, em ${p.lab} deve custar uns ${est(p.fv)}.</p><p>Se o dinheiro ficar numa caixinha rendendo uns 10% ao ano, cai pra ${est(Math.ceil(p.pmy))} por mês.</p></div></details></section>`}
function topoSonho(d){const {sv,ct,p}=tem(d),src=dImg(d),fim=d.done?'Realizado em '+new Date(d.doneAt||Date.now()).toLocaleDateString('pt-BR',{day:'numeric',month:'long',year:'numeric'}):'';
 return `<section class="vsd-s${src?' vph':''}" data-sobe>${foto(d)}<div class="vsd-t"><span class="vso-i${d.done?' ok':''}">${VI(d.done?'check':dreamIcon(d.name),24)}</span><label class="vsd-p" for="dvPhotoIn"><span id="dvPrev">${VI('camera',18)}<em>${src?'Trocar foto':'Pôr uma foto da galeria'}</em></span></label><input type="file" id="dvPhotoIn" class="vh" accept="image/*" data-id="${esc(d.id)}"></div>
 <h1 class="vsd-n" tabindex="-1">${esc(d.name)}</h1>${ct?`<strong class="vsd-v">${grana(ct)}</strong>`:''}
 ${d.done?`<p class="ok">${esc(fim)}</p>`:ct?`${barra('vsd-b',p)}<p>${grana(sv)} guardados${sv<ct?' · faltam '+grana(ct-sv):''}</p>`:`<p>Ainda sem valor. Quando souber quanto custa, eu faço a conta.</p>${B(`data-dedit="${esc(d.id)}"`,'Pôr o valor','vlink vsd-ed')}`}</section>`}
function corpoSonho(d){const l=fila(),li2=(at,ic,cls,t)=>`<button type="button" class="vsd-l" ${at}><span class="${cls}">${VI(ic,21)}</span><b>${t}</b>${VI('next',17)}</button>`;
 return topoSonho(d)+mes(d)+(d.done?'':`<form class="vsd-g" id="dsForm" data-id="${esc(d.id)}" data-sobe novalidate><input id="dsIn" class="vin" inputmode="decimal" enterkeyhint="done" autocomplete="off" maxlength="18" placeholder="Guardar quanto" aria-label="Guardar quanto"><button type="submit" class="vaf-cta" data-dsave="${esc(d.id)}">Guardar</button></form>
 <div class="vpanel vsd-a" data-sobe>${l.length>1&&l[0].id!==d.id?li2(`data-sprimeiro="${esc(d.id)}"`,'sonhos','','Pôr em primeiro'):''}${li2(`data-ddone="${esc(d.id)}"`,'checkBadge','m','Realizei esse sonho')}</div>`)
 +(d.note?`<section class="vpanel vsd-pq" data-sobe><h2>Por que eu quero</h2><p>${esc(d.note)}</p></section>`:'')}
const sigDe=d=>JSON.stringify([d.name,d.cost,d.saved,d.target,d.when,d.photo,d.note,d.done,dImg(d),V.hide(),cap0(),monthIn(d),fila().map(x=>[x.id,x.cost,x.saved,x.target])]);
dreamView=function(id){const d=S.dreams.find(x=>x.id===id);if(!d)return;const volta=P.replay,k='dream:'+id,mesma=sh.classList.contains('on')&&P.key===k,y=sh.scrollTop,antes=mesma?TELA2.p:0,i0=mesma&&$('dsIn'),txt=i0?i0.value:'',foco=i0&&document.activeElement===i0,aberto=mesma&&!!sb.querySelector('.vsd-c[open]');
 V_page(k,'Meu sonho',`<div class="vsd">${corpoSonho(d)}</div>`,{reopen:()=>dreamView(id),right:B(`data-dedit="${esc(id)}"`,'Editar','vlink')});
 const cx=sb.querySelector(':scope>.vsd'),p=tem(d).p;TELA2.id=id;TELA2.sig=sigDe(d);TELA2.p=p;if(!cx)return;
 if(aberto){const c=cx.querySelector('.vsd-c');if(c){c._sem=1;c.open=true;c.querySelector('summary span').textContent='Ocultar cálculo'}}
 const i=cx.querySelector('.vsd-s .vsd-b>i');
 if(mesma){sh.scrollTop=y;const n=$('dsIn');if(n&&txt)n.value=txt;if(n&&foco)n.focus({preventScroll:true}); // guardou: a barra cresce de onde estava, e o resto fica parado
  if(i&&p>antes&&!calm()&&!V.hide())try{i.animate([{transform:`scaleX(${antes/p})`},{transform:'none'}],{duration:700,easing:E_VEM})}catch(x){}return}
 if(volta)return;TELA2.de=id;for(const a of cx.getAnimations())a.cancel(); // a página tem a entrada dela, no lugar da cascata das outras
 try{cx.querySelector('.vsd-n').focus({preventScroll:true})}catch(x){}
 if(calm())return;const an=(e,q,duration,delay)=>{try{e.animate(q,{duration,delay,easing:E_VEM,fill:'backwards'})}catch(x){}};
 cx.querySelectorAll('[data-sobe]').forEach((e,n)=>an(e,C.SOBE(.1),420,n*55));if(i&&!V.hide())an(i,C.ENCHE,700,190)};
/* mudou alguma coisa do sonho com a página aberta (a foto chegou, guardou, editou em outro aparelho): ela se refaz no lugar */
function refaz(){if(!TELA2.id||!sh.classList.contains('on')||P.key!=='dream:'+TELA2.id)return;const d=S.dreams.find(x=>x.id===TELA2.id);if(d&&sigDe(d)!==TELA2.sig)dreamView(TELA2.id)}
/* "Ver cálculo": o painel cresce no lugar, e o que está embaixo desce junto com a borda dele */
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('.vsd-c>summary');if(!t||calm())return;const f=t.closest('.vsd-m');if(f)f._h=f.getBoundingClientRect().height},true);
document.addEventListener('toggle',e=>{const c=e.target;if(!c.classList||!c.classList.contains('vsd-c'))return;if(c._sem){c._sem=0;return}c.querySelector('summary span').textContent=c.open?'Ocultar cálculo':'Ver cálculo';hap('sel');
 const f=c.closest('.vsd-m'),h0=f&&f._h;if(!h0||calm())return;f._h=0;const dh=f.getBoundingClientRect().height-h0;if(Math.abs(dh)<2)return;const o={duration:dh>0?420:280,easing:E_VEM};
 try{for(let x=f.nextElementSibling;x;x=x.nextElementSibling)x.animate([{transform:`translateY(${-dh}px)`},{transform:'none'}],o);
  if(dh>0){f.animate([{clipPath:`inset(0 0 ${dh}px 0 round 26px)`},{clipPath:'inset(0 0 0 0 round 26px)'}],o);c.querySelector('.vsd-x').animate(C.SOBE(.1),o)}}catch(x){}},true);
/* guardar: um toque por vez, com a mesma conferência de sempre */
let guardando=false;
async function guardar(id){const d=S.dreams.find(x=>x.id===id),i=$('dsIn');if(guardando||!d||!i)return;const v=num(i.value);if(!(v>0)){toast('Digite quanto guardou');i.focus({preventScroll:true});return}
 guardando=true;const b=document.querySelector('#dsForm button');if(b)b.disabled=true;let ok;
 try{ok=await put('dreams',id,{...d,id:undefined,saved:(+d.saved||0)+v,deposits:[...(d.deposits||[]),{v,at:TODAY}].slice(-120),updatedAt:Date.now()})}finally{guardando=false;if(b)b.disabled=false}
 if(!ok)return;hap('ok');const n=$('dsIn');if(n&&P.key==='dream:'+id){n.value='';n.blur();setTimeout(refaz,60)}toast(cash(v)+' guardados pro sonho')}
document.addEventListener('submit',e=>{if(e.target.id!=='dsForm')return;e.preventDefault();e.stopImmediatePropagation();guardar(e.target.dataset.id)},true);

/* ---------- toques ---------- */
document.addEventListener('click',async e=>{const t=e.target.closest&&e.target.closest('[data-safasta],[data-sguarda],[data-sprazogo],[data-sprimeiro],[data-dsave]');if(!t)return;e.preventDefault();e.stopImmediatePropagation();const ds=t.dataset;
 if(ds.safasta){hap('leve');if(ds.safasta==='habito'){if(typeof webCuidSheet==='function')webCuidSheet();return}PG.afasta(ds.safasta);return}
 if(ds.dsave){guardar(ds.dsave);return}
 if(ds.sguarda){hap('leve');dreamView(ds.sguarda);const i=$('dsIn');if(i)try{i.focus({preventScroll:true});setTimeout(()=>{try{i.scrollIntoView({block:'center'})}catch(x){}},420)}catch(x){}return}
 if(ds.sprazogo){const d=S.dreams.find(x=>x.id===ds.sprazogo),m=/^(\d{4})-(\d{2})$/.exec(PZ.v);if(!d||!m)return;t.disabled=true;
  const ok=await put('dreams',d.id,{...d,id:undefined,target:PZ.v,when:rot([+m[1],+m[2]]),updatedAt:Date.now()});t.disabled=false;if(ok){hap('ok');toast('Data mudada pra '+rot([+m[1],+m[2]]));PZ.id='';closeSheet()}return}
 if(ds.sprimeiro){const d=S.dreams.find(x=>x.id===ds.sprimeiro),l=fila();if(!d)return;t.disabled=true;
  const ok=await put('dreams',d.id,{...d,id:undefined,order:Math.min(...l.map(x=>x.order??99))-1,updatedAt:Date.now()});t.disabled=false;if(ok){hap('ok');toast(d.name+' agora é o primeiro');closeSheet()}return}
},true);
if(window.GWdev)setTimeout(()=>{if(window.GWdev)window.GWdev.sonhos={render,abre:k=>PG.afasta(k),opcoes:()=>opcoes(primeiro(),roteiro()).map(o=>({t:iso(o.t),pm:Math.round(o.pm),rot:!!o.rot,atual:!!o.atual})),roteiro:()=>{const r=roteiro();return r&&{livre:r.s.livre,chega:r.s.sonMes,G:r.b.G,lendo:r.lendo}}}},0);
})();
