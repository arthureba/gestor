/* ================= DESATOU · Seu perfil: três abas (Hoje, Raio-X e Roteiro) =================
   O que cada aba diz vem do web/plano.js e do web/raiox_tela.js. Aqui ficam as peças do desenho 08-01 e o
   movimento: a pílula que corre entre as abas, a contagem da nota, os marcos que chegam com a rolagem, as
   dobras e os painéis de baixo (ajuda e o dia do dinheiro).
   Nada aqui faz conta de dinheiro: o valor certo já está na página, e o movimento só passa por cima dele.
   Sem biblioteca, sem escutar a rolagem e com um relógio só pra todos os números. Com "Reduzir Movimento",
   com o app em segundo plano ou ao sair da página, tudo vai direto pro estado final. */
(function(){
const V=window.VIO;if(!V)return;
const {VI,B,R,P,PG,sh,sb,calm,hap,V_page}=V;
const CH='plano',E_MAIS='cubic-bezier(.2,.8,.22,1)',E_PILULA='cubic-bezier(.19,.87,.24,1)',E_DOBRA='cubic-bezier(.36,0,.18,1)',E_DESCE='cubic-bezier(.4,0,.65,1)';
const RMV=matchMedia('(prefers-reduced-motion: reduce)');
const mexe=()=>!calm()&&!document.hidden&&!!Element.prototype.animate;

/* ---------- a visita: a aba, as dobras e o que já foi lido ficam guardados enquanto a página está na pilha ---------- */
const E={aba:'hoje',dobra:{},visto:new Set(),primeira:false,pt:null,sinal:'',mud:null}; // mud: "O que mudou" desta visita (web/plano.js)
/* a pessoa chegou numa aba: quem montou a página pode querer saber (o Roteiro só guarda a foto nova depois de visto) */
const viu=()=>{const f=E.pt&&!E.pt.lendo&&E.pt.viu&&E.pt.viu[E.aba];if(f)try{f()}catch(e){console.warn('seu perfil',e)}};
const ligada=()=>sh.classList.contains('on');
const raiz=()=>sb.querySelector(':scope>.vpf');
const noTopo=()=>ligada()&&P.key===CH&&!!raiz();
function visita(o){o=o||{};
 // voltou de um detalhe, ou a página já está aberta: a visita é a mesma. Fora disso, começa em Hoje, do alto.
 if(!(P.replay||(ligada()&&(P.key===CH||P.stack.some(e=>e.key===CH))))){E.aba='hoje';E.dobra={};E.visto.clear();E.primeira=false;E.pt=null;E.mud=null}
 if(o.first)E.primeira=true;return E}

/* ---------- as peças ---------- */
const ic=(n,cor)=>`<span class="vpf-ic" style="--c:${cor||'var(--v-act)'}">${VI(n,22)}</span>`;
/* título da seção; com ação ao lado, ela já vem com 44 de toque */
const cab=(t,at='',cta='',seta)=>`<div class="vpf-h${at?' l':''}"><h2>${t}</h2>${at?B(at,cta+(seta?VI('next',17):''),'vpf-lk'+(seta?' s':'')):''}</div>`;
/* linha de lista: com atributo (at) é botão; sem ele, só leitura. o.fim: o valor é a data em que acaba */
const linha=(at,n,cor,nome,sub='',val='',o={})=>{const t=at?'button':'div';
 return `<${t}${at?' type="button" '+at:''} class="vpf-li">${ic(n,cor)}<span class="vpf-lc"><span class="vpf-lt"><span class="vpf-ln">${nome}</span>${sub?`<small>${sub}</small>`:''}</span>${val?`<span class="${o.fim?'vpf-fim':'vpf-vl'}">${val}${o.nota?`<em>${o.nota}</em>`:''}</span>`:''}${at?VI('next',15):''}</span></${t}>`};
const lista=h=>`<div class="vpf-c vpf-lista">${h}</div>`;
/* bloco que abre e fecha; k é a chave que lembra se a pessoa deixou aberto */
const dobra=(k,tit,corpo,o={})=>`<details class="vpf-dob ${o.cls==null?'vpf-c':o.cls}" data-dob="${k}"${(k in E.dobra?E.dobra[k]:!!o.abre)?' open':''}><summary>${tit}${VI('down',18)}</summary><div class="vpf-dc">${corpo}</div></details>`;
/* barras com o número ao lado: l = [[nome, de 0 a 100, atributo?]] */
const barras=(l,suf='',at='')=>`<div class="vpf-bs" style="--k:${l.length}"${at?' '+at:''}>${l.map(([n,v,a])=>`<div${a?' '+a:''}><div class="vpf-bl"><span>${n}</span><b>${v}${suf}</b></div><span class="vpf-b"><i style="width:${v}%"></i></span></div>`).join('')}</div>`;
/* frase com ícone na frente; tile: ícone dentro do bloco */
const frase=(n,t,o={})=>`<div class="vpf-co${o.cls?' '+o.cls:''}">${o.tile?ic(n,o.cor):VI(n,19)}<span>${t}</span></div>`;
const nota=(n,t,o={})=>`<div class="vpf-nt${o.cls?' '+o.cls:''}">${VI(n,16)}<span>${t}</span></div>`;
/* lugar guardado enquanto o banco não chega: superfície parada, sem valor de mentira */
const sk=(w,h)=>`<i class="vpf-sk" style="width:${w};height:${h}px" aria-hidden="true"></i>`;

/* ---------- a página ---------- */
function pagina(pt){if(!pt.abas.some(a=>a.id===E.aba))E.aba=pt.abas[0].id;
 return `<div class="vpf"><div class="vpf-hero">${pt.hero}</div>${pt.recado||''}<i class="vpf-marca" aria-hidden="true"></i>
<nav class="vpf-nav" aria-label="Seu perfil"><div class="vpf-tabs" role="tablist" aria-label="Partes do seu perfil" style="--n:${pt.abas.length}">${pt.abas.map(a=>{const on=a.id===E.aba;return `<button type="button" role="tab" id="vpf-t-${a.id}" data-vpf-aba="${a.id}" aria-controls="vpf-p-${a.id}" aria-selected="${on}" tabindex="${on?0:-1}">${a.nome}</button>`}).join('')}</div></nav>
${pt.abas.map(a=>`<section class="vpf-p" role="tabpanel" id="vpf-p-${a.id}" data-aba="${a.id}" aria-labelledby="vpf-t-${a.id}"${pt.lendo?' aria-busy="true"':''}${a.id===E.aba?'':' hidden'}>${a.html}</section>`).join('')}</div>`}
const guias=r=>[...r.querySelectorAll('.vpf-tabs [role=tab]')];
const painel=id=>{const r=raiz();return r&&r.querySelector(`.vpf-p[data-aba="${id||E.aba}"]`)};

/* abre a página, ou troca só o que mudou se ela já está na frente (mudou o dia, o banco chegou) */
function abre(pt,o){o=o||{};const r=!P.replay&&noTopo()&&raiz();
 if(r&&E.pt&&E.pt.abas.map(a=>a.id).join()===pt.abas.map(a=>a.id).join()){troca(r,pt);if(o.aba)vai(o.aba);return}
 if(o.aba)E.aba=o.aba;
 solta();V_page(CH,'Seu perfil',pagina(pt),{reopen:PG.plano,right:R('data-vpf-ajuda','help','Como eu vou te ajudar')});E.pt=pt;
 const n=sb.querySelector(':scope>.vnav'),el=raiz();if(!n||!el)return;
 // aqui quem fica preso no alto são as abas: o cabeçalho rola junto, e uma faixa lisa cobre o relógio
 n.classList.add('vpf-top');const c=document.createElement('i');c.className='vpf-capa';c.setAttribute('aria-hidden','true');sb.insertBefore(c,sb.firstChild);
 // o dinheiro aparece na primeira pintura: a página entra pronta, sem a cascata das outras
 try{el.getAnimations().forEach(a=>a.cancel())}catch(e){}
 medir();if(E.aba==='roteiro')observa();viu()}
function troca(r,pt){const de=E.pt;E.pt=pt;let mexeu=false;
 const h=r.querySelector('.vpf-hero');if(h&&de.hero!==pt.hero)h.innerHTML=pt.hero;
 pt.abas.forEach((a,i)=>{const p=r.querySelector(`.vpf-p[data-aba="${a.id}"]`);if(!p)return;
  if(pt.lendo)p.setAttribute('aria-busy','true');else p.removeAttribute('aria-busy');
  if(de.abas[i].html===a.html)return;
  if(a.id===E.aba){mexeu=true;solta()} // o dado mudou no meio da entrada: fica o dado novo, parado
  const f=p.contains(document.activeElement)?[...p.querySelectorAll('button,summary,select,a')].indexOf(document.activeElement):-1;
  p.innerHTML=a.html;if(f>=0){const z=p.querySelectorAll('button,summary,select,a')[f];z&&z.focus({preventScroll:true})}});
 if(mexeu&&E.aba==='roteiro')observa();viu()}
/* o app releu alguma coisa (banco, dívidas, ajustes): se a página está na frente, ela acompanha */
let fila=0;
function dados(){if(!noTopo()||!window.PLANO||!PLANO.sinal)return;cancelAnimationFrame(fila);
 fila=requestAnimationFrame(()=>{if(!noTopo())return;const k=PLANO.sinal();if(k===E.sinal)return;try{PG.plano()}catch(e){console.warn('seu perfil',e)}})}

/* ---------- letra da pessoa: 16 é o padrão do iPhone; daí pra cima, o texto cresce e o que não cabe empilha ---------- */
let sonda=null;
function medir(){const ap=!!(window.CSS&&CSS.supports&&CSS.supports('font','-apple-system-body'));
 if(ap&&!sonda){sonda=document.createElement('span');sonda.setAttribute('aria-hidden','true');sonda.style.cssText='font:-apple-system-body;position:absolute;left:-99px;top:0;visibility:hidden;pointer-events:none';sonda.textContent='M';document.body.appendChild(sonda);
  if(window.ResizeObserver)new ResizeObserver(()=>medir()).observe(sonda)}
 const px=ap?parseFloat(getComputedStyle(sonda).fontSize)*16/17:parseFloat(getComputedStyle(document.documentElement).fontSize),r=Math.max(16,px||16),w=innerWidth;
 document.documentElement.style.setProperty('--vpf-r',r.toFixed(2)+'px');
 for(const el of [raiz(),FO])if(el){el.classList.toggle('big',r>18||(r>16.5&&w<375));el.classList.toggle('huge',r>=25||(r>22&&w<375))}}

/* ---------- movimento: o que está correndo agora ---------- */
const correndo=new Set();
function toca(el,quadros,duration,delay=0,easing=E_MAIS){let a;try{a=el.animate(quadros,{duration,delay,easing,fill:'backwards'})}catch(e){return null}
 correndo.add(a);a.onfinish=a.oncancel=()=>correndo.delete(a);return a}

/* ---------- a pílula: corre da aba de antes pra nova levando o texto escuro com ela; dá pra mudar o destino no meio ---------- */
let pil=null;
function tiraPilula(){if(!pil)return;const p=pil;pil=null;p.a.onfinish=null;try{p.a.cancel();p.b.cancel()}catch(e){}p.el.remove();p.tr.classList.remove('vai')}
const ondeEsta=()=>{if(!pil)return null;const m=getComputedStyle(pil.el).transform;try{return m&&m!=='none'?new DOMMatrixReadOnly(m).m41:0}catch(e){return null}};
function correPilula(ts,x0,de,i){const r=raiz(),tr=r.querySelector('.vpf-tabs');if(r.classList.contains('big'))return; // empilhadas: troca no lugar
 const el=document.createElement('div');el.className='vpf-pil';el.setAttribute('aria-hidden','true');el.innerHTML=`<span>${ts.map(t=>`<i>${t.textContent}</i>`).join('')}</span>`;
 tr.appendChild(el);tr.classList.add('vai');const n=ts.length,x=k=>`translateX(${k})`,o={duration:320,easing:E_PILULA,fill:'both'};
 // a pílula anda pra um lado e o texto dentro dela anda o mesmo tanto pro outro: a letra fica parada no lugar
 try{const a=el.animate([{transform:x(x0==null?de*100+'%':x0+'px')},{transform:x(i*100+'%')}],o),
  b=el.firstChild.animate([{transform:x(x0==null?-de*100/n+'%':-x0+'px')},{transform:x(-i*100/n+'%')}],o);
  pil={el,tr,a,b};a.onfinish=tiraPilula}catch(e){el.remove();tr.classList.remove('vai')}}

/* ---------- trocar de aba ---------- */
function vai(id,foco){const r=raiz();if(!r)return;const ts=guias(r),de=ts.findIndex(t=>t.getAttribute('aria-selected')==='true'),i=ts.findIndex(t=>t.dataset.vpfAba===id);
 if(i<0)return;if(foco)ts[i].focus({preventScroll:true});if(i===de)return; // tocar de novo na mesma aba não mexe em nada
 const x0=ondeEsta(),nav=r.querySelector('.vpf-nav'),mc=r.querySelector('.vpf-marca'),presa=nav.getBoundingClientRect().top-mc.getBoundingClientRect().top;
 solta();E.aba=id;
 ts.forEach((t,k)=>{t.setAttribute('aria-selected',String(k===i));t.tabIndex=k===i?0:-1});
 const p=painel(id);p.style.minHeight='';
 r.querySelectorAll('.vpf-p').forEach(q=>{q.hidden=q!==p});
 // abas presas no alto: mostra o começo do painel novo com elas no mesmo lugar, mesmo que ele seja curto
 if(presa>.5){const alto=parseFloat(getComputedStyle(sh).paddingTop);
  p.style.minHeight=Math.max(0,Math.ceil(sh.clientHeight-alto-nav.offsetHeight-parseFloat(getComputedStyle(sb).paddingBottom)))+'px';
  sh.scrollTop+=mc.getBoundingClientRect().top-sh.getBoundingClientRect().top-alto}
 try{hap('sel')}catch(e){}viu();
 if(!mexe())return;
 correPilula(ts,x0,de,i);
 toca(p,[{opacity:.55,transform:'translateY(6px)'},{opacity:1,transform:'none'}],230);
 if(id==='raiox')conta();else if(id==='roteiro')observa()}

/* ---------- Raio-X: um relógio pinta o anel, a nota e as quatro barras ----------
   O valor final continua no HTML (é ele que o VoiceOver lê); por cima passa um contador escondido da leitura. */
let conto=null;
function fimConta(){if(!conto)return;const c=conto;conto=null;cancelAnimationFrame(c.q);
 c.arco.style.removeProperty('stroke-dasharray');c.arco.style.removeProperty('opacity');
 for(const z of c.l){z.cx.remove();z.b.classList.remove('vpf-ct');z.barra&&z.barra.style.removeProperty('transform')}}
function conta(){const p=painel('raiox'),k=p&&p.querySelector('.vpf-nota[data-n]'),arco=k&&k.querySelector('.vpf-arco');if(!arco)return;
 const l=[k.querySelector('.vpf-anel b'),...k.querySelectorAll('.vpf-bs b')].map((b,i)=>{const cx=document.createElement('span');cx.className='vpf-cx';cx.setAttribute('aria-hidden','true');
  return {b,cx,v:Number(b.textContent)||0,barra:i?b.closest('.vpf-bl').nextElementSibling.firstElementChild:null,de:i?160+(i-1)*45:60,dur:i?520:760}});
 for(const z of l){z.b.classList.add('vpf-ct');z.b.appendChild(z.cx)}
 const c=conto={l,arco,q:0},t0=performance.now();
 const pinta=agora=>{if(conto!==c)return;const ja=Math.max(0,agora-t0);
  for(const z of l){const t=Math.min(1,Math.max(0,(ja-z.de)/z.dur)),q=1-(1-t)**3*(1+3*t),s=String(t===1?z.v:Math.round(z.v*q));
   if(z.cx.textContent!==s)z.cx.textContent=s;
   if(z.barra)z.barra.style.transform=`scaleX(${q})`;else{arco.style.strokeDasharray=z.v*q+' 100';arco.style.opacity=q===0?'0':''}}
  if(ja<820)c.q=requestAnimationFrame(pinta);else fimConta()};
 pinta(t0)}

/* ---------- Roteiro: cada marco chega uma vez por visita, quando aparece na tela; as barras dele, quando ficam à vista ---------- */
let olho=null;
function fecharOlho(){if(olho){olho.disconnect();olho=null}sb.querySelectorAll('.vpf-espera').forEach(e=>e.classList.remove('vpf-espera'))}
function observa(){fecharOlho();const p=painel('roteiro');if(!p||p.hidden||!mexe()||!('IntersectionObserver' in window))return;
 const l=[...p.querySelectorAll('[data-vez]')].filter(e=>!E.visto.has(e.dataset.vez));if(!l.length)return;
 const o=olho=new IntersectionObserver(ls=>{if(olho!==o||p.hidden)return;
  for(const z of ls){const e=z.target;if(!z.isIntersecting||!e.getClientRects().length)continue;
   o.unobserve(e);E.visto.add(e.dataset.vez);e.classList.remove('vpf-espera');if(!mexe())continue;
   if(e.classList.contains('vpf-bs'))e.querySelectorAll('.vpf-b i').forEach((b,i)=>toca(b,[{transform:'scaleX(0)'},{transform:'none'}],420,i*45));
   else toca(e.firstElementChild,[{opacity:.32,transform:'translateY(12px)'},{opacity:1,transform:'none'}],360)}},{root:sh,rootMargin:'0px 0px -36px 0px',threshold:0});
 for(const e of l){e.classList.add('vpf-espera');o.observe(e)}}

/* ---------- dobras: abre e fecha pela altura de verdade; outro toque no meio inverte de onde está ---------- */
const dob=new Map();
function assenta(d){const z=dob.get(d);if(!z)return;dob.delete(d);d.open=z.abre;z.a.onfinish=null;try{z.a.cancel();z.s.cancel()}catch(e){}d.classList.remove('vpf-mv')}
function dobraVai(sm,e){const d=sm.parentElement,z=dob.get(d),abre=!(z?z.abre:d.open);if(d.dataset.dob)E.dobra[d.dataset.dob]=abre;
 if(!mexe())return; // o <details> abre e fecha sozinho
 e.preventDefault();const c=sm.nextElementSibling,s=sm.querySelector(':scope>svg'),cs=getComputedStyle(c),ja=d.open;
 const de={height:(ja?c.getBoundingClientRect().height:0)+'px',opacity:ja?cs.opacity:0,paddingTop:ja?cs.paddingTop:'0px',paddingBottom:ja?cs.paddingBottom:'0px'},gira=getComputedStyle(s).transform;
 assenta(d);d.open=true;const f=getComputedStyle(c),ate=abre?{height:c.getBoundingClientRect().height+'px',opacity:1,paddingTop:f.paddingTop,paddingBottom:f.paddingBottom}:{height:'0px',opacity:0,paddingTop:'0px',paddingBottom:'0px'};
 d.classList.add('vpf-mv');const o={duration:abre?280:200,fill:'both'};
 try{const a=c.animate([de,ate],{...o,easing:abre?E_MAIS:E_DOBRA}),g=s.animate([{transform:gira},{transform:`rotate(${abre?180:0}deg)`}],{...o,easing:abre?E_MAIS:E_DOBRA});
  dob.set(d,{abre,a,s:g});a.onfinish=()=>assenta(d)}catch(x){d.classList.remove('vpf-mv');d.open=abre}}

/* ---------- painéis de baixo: Ajuda e Mudar o dia ---------- */
let FO=null,origem=null,sobe=null,desce=null;
function folha(tit,corpo,de){if(!FO){FO=document.createElement('dialog');FO.className='vpf-fo';FO.setAttribute('aria-labelledby','vpf-fo-t');
  FO.addEventListener('cancel',e=>{e.preventDefault();fecha()});
  FO.addEventListener('keydown',e=>{if(e.key==='Escape')e.stopPropagation()}); // o Esc fecha só o painel, não a página
  FO.addEventListener('click',e=>{if(e.target===FO&&e.clientY<FO.getBoundingClientRect().top)fecha();else if(e.target.closest('[data-vpf-fecha]'))fecha()});
  document.body.appendChild(FO)}
 fechaJa();origem=de||null;
 FO.innerHTML=`<div class="vpf-fb"><h2 id="vpf-fo-t">${tit}</h2>${R('data-vpf-fecha autofocus','close','Fechar')}</div>${corpo}<p class="vpf-fm" role="status"></p>`;
 medir();if(typeof FO.showModal!=='function')return false;FO.showModal();FO.scrollTop=0;
 try{hap('leve')}catch(e){}
 if(mexe())sobe=toca(FO,[{transform:'translateY(32px)',opacity:.25},{transform:'none',opacity:1}],300);return true}
function fechaJa(){if(desce){desce.onfinish=null;try{desce.cancel()}catch(e){}desce=null}if(!FO)return;FO.classList.remove('sai');if(!FO.open)return;
 FO.close();const o=origem;origem=null;if(o&&o.isConnected&&ligada())o.focus({preventScroll:true})}
function fecha(){if(!FO||!FO.open||desce)return;if(!mexe()){fechaJa();return}
 const de=getComputedStyle(FO).transform;if(sobe){try{sobe.cancel()}catch(e){}sobe=null}FO.classList.add('sai');
 try{desce=FO.animate([{transform:de==='none'?'translateY(0)':de,opacity:1},{transform:'translateY(24px)',opacity:0}],{duration:180,easing:E_DESCE,fill:'both'});desce.onfinish=fechaJa}catch(e){fechaJa()}}
/* recado dentro do painel (o aviso comum do app ficaria atrás dele) */
function diz(t){if(FO&&FO.open&&!desce){const m=FO.querySelector('.vpf-fm');if(m)m.textContent=t;return true}return false}

/* ---------- tudo em repouso ---------- */
function solta(){tiraPilula();fimConta();for(const d of [...dob.keys()])assenta(d);fecharOlho();for(const a of [...correndo])if(a!==sobe){correndo.delete(a);try{a.cancel()}catch(e){}}}
function parado(){solta();if(desce)fechaJa();if(sobe){try{sobe.cancel()}catch(e){}sobe=null}}
RMV.addEventListener?RMV.addEventListener('change',parado):RMV.addListener&&RMV.addListener(parado);
document.addEventListener('visibilitychange',()=>{if(document.hidden)parado();else if(noTopo()){medir();dados()}});
addEventListener('pagehide',parado);
addEventListener('resize',()=>{if(!raiz())return;tiraPilula();for(const d of [...dob.keys()])assenta(d);medir()});
/* outra página por cima, ou a folha fechou: nada fica rodando (nem o painel de baixo aberto sozinho) */
{const o0=openSheet;openSheet=function(){try{parado()}catch(e){}return o0.apply(this,arguments)}}
new MutationObserver(()=>{if(!ligada()){parado();fechaJa()}}).observe(sh,{attributes:true,attributeFilter:['class']});
/* cada vez que o app redesenha com dado novo, a página confere se é com ela */
if(typeof renderDebts==='function'){const f0=renderDebts;renderDebts=function(){const r=f0.apply(this,arguments);try{dados()}catch(e){}return r}}

/* ---------- toques ---------- */
document.addEventListener('click',e=>{const t=e.target&&e.target.closest&&e.target.closest('[data-vpf-aba],[data-vpf-ajuda],[data-vpf-dia],.vpf summary');if(!t||!raiz()||!raiz().contains(t)&&!t.closest('.vpf-top'))return;
 if(t.tagName==='SUMMARY'){dobraVai(t,e);return}
 e.preventDefault();e.stopImmediatePropagation();
 if(t.dataset.vpfAba){vai(t.dataset.vpfAba);return}
 const pt=E.pt||{};if('vpfAjuda' in t.dataset)folha('Como eu vou te ajudar',pt.ajuda||'',t);else folha('Mudar o dia',pt.dia||'',t)},true);
sb.addEventListener('keydown',e=>{const t=e.target&&e.target.closest&&e.target.closest('.vpf-tabs [role=tab]');if(!t)return;
 const ts=guias(raiz()),i=ts.indexOf(t),n=ts.length,k={ArrowLeft:(i+n-1)%n,ArrowRight:(i+1)%n,Home:0,End:n-1}[e.key];if(k===undefined)return;
 e.preventDefault();vai(ts[k].dataset.vpfAba,true)});

window.PERFIL={ic,cab,linha,lista,dobra,barras,frase,nota,sk,visita,abre,vai,dados,folha,fecha,diz,aberta:()=>!!(FO&&FO.open),estado:E,marca:k=>{E.sinal=k}};
if(window.GWdev)setTimeout(()=>{if(window.GWdev)window.GWdev.perfil={vai,estado:()=>({aba:E.aba,dobra:{...E.dobra},visto:[...E.visto],primeira:E.primeira}),movendo:()=>({pilula:!!pil,conta:!!conto,olho:!!olho,dobras:dob.size,correndo:correndo.size}),medir,solta:parado}},0);
})();
