/* ---------- movimento: toque, switch, abas, sheet, cards (padrão de app da Apple) ---------- */
(function(){
const RM=matchMedia('(prefers-reduced-motion: reduce)');
const calmo=()=>RM.matches;
const OUT='cubic-bezier(.23,1,.32,1)';
const MOLA='linear(0, 0.005 1.2%, 0.014 2%, 0.025 2.8%, 0.055 4.2%, 0.102 6%, 0.148 7.5%, 0.198 9%, 0.433 15.5%, 0.536 18.5%, 0.592 20.2%, 0.636 21.8%, 0.717 24.8%, 0.786 27.8%, 0.816 29.2%, 0.848 31%, 0.896 34.2%, 0.934 37.5%, 0.964 41%, 0.988 45%, 1.004 49.5%, 1.012 54.5%, 1.015 63.5%, 1.004 85%, 1)';

/* vibração: no app de iPhone pelo motor da Apple; no Android pelo navegador; no Safari não existe */
const HP=()=>{const C=window.Capacitor;return C&&C.Plugins&&C.Plugins.Haptics};
function hap(k){try{const h=HP();
  if(h){if(k==='ok')h.notification({type:'SUCCESS'});else if(k==='warn')h.notification({type:'WARNING'});else h.impact({style:k==='forte'?'MEDIUM':'LIGHT'});return}
  if(navigator.vibrate&&(!navigator.userActivation||navigator.userActivation.hasBeenActive))navigator.vibrate(k==='ok'?[12,60,18]:k==='forte'?18:8)}catch{}}
window.GWhap=hap;

const css=`
:root{--out:${OUT};--mola:${MOLA}}
html{-webkit-tap-highlight-color:transparent}
body.mo button,body.mo .tabcap a,body.mo .aibtn{touch-action:manipulation;transition:transform .5s var(--mola),opacity .2s,background-color .25s,color .25s}
body.mo button:active,body.mo .aibtn:active{transition:transform .09s var(--out),opacity .2s,background-color .25s,color .25s}
body.mo .bigbtn:active{transform:scale(.975)}
body.mo .dk,body.mo .dc{transition:transform .5s var(--mola),scale .5s var(--mola)}
body.mo .dk:active,body.mo .dc:active{scale:.97;transition:transform .09s var(--out),scale .09s var(--out)}
body.mo .sw{transition:background-color .3s var(--out),box-shadow .3s}
body.mo .sw::before{transition:transform .5s var(--mola),width .25s var(--out)}
body.mo .sw:active::before{width:33px}
body.mo .sw:checked:active::before{transform:translateX(14px)}
body.mo .tabcap a.on{background:none!important;box-shadow:none!important}
body.mo .tabcap a{position:relative;z-index:1}
.tabind{position:absolute;left:0;top:5px;bottom:5px;width:88px;border-radius:999px;pointer-events:none;z-index:0;
 background:linear-gradient(180deg,rgba(255,255,255,.24),rgba(255,255,255,.08));box-shadow:inset 0 1px 1px rgba(255,255,255,.55),inset 0 -1px 1px rgba(255,255,255,.14),0 4px 12px rgba(0,0,0,.18);
 transition:transform .75s var(--mola),opacity .25s,scale .3s var(--out)}
.tabind.off{opacity:0}
.tabcap:active .tabind{scale:1.04 1.08}
body.mo .view.on{animation:mvin .5s var(--out)}
@keyframes mvin{from{opacity:0;transform:scale(.985)}}
body.mo .scrim{display:block;opacity:0;pointer-events:none;transition:opacity .42s var(--out)}
body.mo .scrim.on{opacity:1;pointer-events:auto;animation:none}
body.mo .sheet{transition:transform .42s cubic-bezier(.32,.72,0,1)}
body.mo .sheet.on{transition:transform .68s cubic-bezier(.32,.72,0,1)}
body.mo .sheet.drag{transition:none!important}
body.mo .sheet .grab{transition:width .2s var(--out),background-color .2s}
body.mo .sheet.drag .grab{width:48px;background:rgba(255,255,255,.45)}
body.mo .toast{transition:transform .5s var(--mola)}
body.mo .alert{touch-action:pan-y}
body.mo .alert.swipe{transition:none}
@media (prefers-reduced-motion: reduce){
 body.mo .sheet,body.mo .sheet.on{transition:transform .2s ease-out}
 .tabind{transition:transform .15s ease-out,opacity .15s}
 body.mo .sw::before{transition:transform .15s ease-out}
 body.mo button:active,body.mo .dk:active,body.mo .dc:active{transform:none;scale:1}
}`;
const st=document.createElement('style');st.id='motion-css';st.textContent=css;document.head.appendChild(st);
document.body.classList.add('mo');
addEventListener('touchstart',()=>{},{passive:true}); /* liga o :active no iPhone */

/* entrada em cascata: até 8 itens, 30 ms entre eles */
function cascata(list,dist=18,dur=640){if(calmo())return;let i=0;
  for(const el of list){if(i>=8)break;if(!el||!el.getClientRects().length)continue;
    el.animate([{opacity:0,translate:`0 ${dist}px`},{opacity:1,translate:'0 0'}],{duration:dur,delay:i*50,easing:OUT,fill:'backwards'});i++}}

/* ---- abas: a pílula de vidro desliza até a aba tocada ---- */
const cap=document.querySelector('.tabcap');let ind=null;
function moveInd(anim){if(!cap)return;if(!ind){ind=document.createElement('i');ind.className='tabind';cap.prepend(ind)}
  const a=cap.querySelector('a.on');if(!a){ind.classList.add('off');return}
  ind.classList.remove('off');if(!anim){ind.style.transition='none'}
  ind.style.width=a.offsetWidth+'px';ind.style.transform=`translateX(${a.offsetLeft}px)`;
  if(!anim){void ind.offsetWidth;ind.style.transition=''}}
let lastTab=document.body.dataset.tab;
new MutationObserver(()=>{const t=document.body.dataset.tab;if(t===lastTab)return;lastTab=t;moveInd(true);
  const v=document.getElementById('v-'+t);if(v)cascata([...v.children].filter(e=>!e.matches('script,style')))}).observe(document.body,{attributes:true,attributeFilter:['data-tab']});
requestAnimationFrame(()=>moveInd(false));addEventListener('resize',()=>moveInd(false));

/* ---- sheet: entra com mola, conteúdo em cascata, fecha arrastando pra baixo ---- */
const sh=document.getElementById('sheet'),scrim=document.getElementById('scrim');
const open0=openSheet;openSheet=function(html,glow){const was=sh.classList.contains('on');open0(html,glow);
  if(!was)cascata([...document.getElementById('sheetBody').children],12,560)};
const close0=closeSheet;closeSheet=function(){sh.style.transform='';scrim.style.opacity='';close0()};
if(scrim)scrim.onclick=()=>closeSheet();
let D=null;
sh&&sh.addEventListener('touchstart',e=>{if(!sh.classList.contains('on')||e.touches.length>1)return;
  const t=e.touches[0];D={y0:t.clientY,x0:t.clientX,y:t.clientY,t:performance.now(),v:0,on:false,top:sh.scrollTop<=0,h:sh.offsetHeight}},{passive:true});
sh&&sh.addEventListener('touchmove',e=>{if(!D)return;const t=e.touches[0],dy=t.clientY-D.y0,dx=t.clientX-D.x0;
  if(!D.on){if(!D.top||dy<6||Math.abs(dx)>Math.abs(dy)||sh.scrollTop>0){if(Math.abs(dy)>6||Math.abs(dx)>6)D=null;return}
    if(e.target.closest('input[type=range],.cr-stage,textarea'))return;D.on=true;sh.classList.add('drag')}
  e.preventDefault();const now=performance.now();D.v=(t.clientY-D.y)/Math.max(1,now-D.t);D.y=t.clientY;D.t=now;
  const y=Math.max(0,dy);sh.style.transform=`translateY(${y}px)`;scrim.style.opacity=String(Math.max(0,1-y/D.h))},{passive:false});
function soltar(){if(!D)return;const d=D;D=null;if(!d.on)return;sh.classList.remove('drag');
  const y=d.y-d.y0;if(y>d.h*.28||d.v>.55){hap('leve');closeSheet()}else{sh.style.transform='';scrim.style.opacity=''}}
sh&&sh.addEventListener('touchend',soltar);sh&&sh.addEventListener('touchcancel',soltar);

/* ---- avisos: deslizar pro lado dispensa; Ok faz o card sair e o espaço fechar ---- */
async function sair(el,dir=1,v0){if(!el||calmo())return;const h=el.offsetHeight,cs=getComputedStyle(el);
  el.style.pointerEvents='none';
  await el.animate([{opacity:1},{opacity:0,translate:`${dir*(el.offsetWidth+40)}px 0`,rotate:`${dir*4}deg`}],{duration:v0?220:300,easing:v0?OUT:'cubic-bezier(.4,0,.9,.6)',fill:'forwards'}).finished.catch(()=>{});
  await el.animate([{height:h+'px',marginBottom:cs.marginBottom},{height:'0px',marginBottom:'-10px',paddingTop:'0px',paddingBottom:'0px'}],{duration:260,easing:'cubic-bezier(.65,0,.35,1)',fill:'forwards'}).finished.catch(()=>{})}
window.GWsair=sair;
const read0=readAlert;readAlert=async function(id,quick){const b=document.querySelector(`#alerts [data-aok="${CSS.escape(String(id))}"]`),el=b&&b.closest('.alert');
  if(el&&!quick)await sair(el,1);return read0(id)};
let A=null;
document.addEventListener('touchstart',e=>{const el=e.target.closest('#alerts .alert');if(!el||e.target.closest('button'))return;const t=e.touches[0];A={el,x0:t.clientX,y0:t.clientY,x:t.clientX,t:performance.now(),v:0,on:false}},{passive:true});
document.addEventListener('touchmove',e=>{if(!A)return;const t=e.touches[0],dx=t.clientX-A.x0,dy=t.clientY-A.y0;
  if(!A.on){if(Math.abs(dy)>8&&Math.abs(dy)>Math.abs(dx)){A=null;return}if(Math.abs(dx)<10)return;A.on=true;A.el.classList.add('swipe');A.hit=false}
  e.preventDefault();const now=performance.now();A.v=(t.clientX-A.x)/Math.max(1,now-A.t);A.x=t.clientX;A.t=now;
  A.el.style.translate=`${dx}px 0`;A.el.style.opacity=String(Math.max(.2,1-Math.abs(dx)/(A.el.offsetWidth*1.1)));
  const passou=Math.abs(dx)>A.el.offsetWidth*.35;if(passou!==A.hit){A.hit=passou;if(passou)hap('leve')}},{passive:false});
document.addEventListener('touchend',()=>{if(!A)return;const a=A;A=null;if(!a.on)return;a.el.classList.remove('swipe');
  const dx=a.x-a.x0;if(Math.abs(dx)>a.el.offsetWidth*.35||Math.abs(a.v)>.6){const b=a.el.querySelector('[data-aok]'),dir=Math.sign(dx||a.v)||1;
    a.el.style.translate='';a.el.style.opacity='';
    a.el.animate([{translate:`${dx}px 0`}],{duration:1,fill:'forwards'});
    sair(a.el,dir,true).then(()=>b&&readAlert(b.dataset.aok,true))}
  else{a.el.animate([{translate:`${dx}px 0`,opacity:a.el.style.opacity||1},{translate:'0 0',opacity:1}],{duration:520,easing:MOLA});a.el.style.translate='';a.el.style.opacity=''}});


/* ---- barra de cima: título pequeno aparece quando o título grande sai da tela (iOS) ---- */
const NAV={inicio:'Hoje',agenda:'Agenda',dividas:'Dívidas'};
const nav=document.createElement('div');nav.className='mnav';nav.innerHTML='<b></b>';document.body.appendChild(nav);
const navCss=document.createElement('style');navCss.textContent=`
.mnav{position:fixed;left:0;right:0;top:0;z-index:14;height:calc(env(safe-area-inset-top) + 64px);pointer-events:none;opacity:0;transition:opacity .3s var(--out);
 background:linear-gradient(180deg,rgba(0,0,0,.78),rgba(0,0,0,.5) 60%,rgba(0,0,0,0));-webkit-backdrop-filter:blur(18px) saturate(1.6);backdrop-filter:blur(18px) saturate(1.6);
 -webkit-mask:linear-gradient(#000 70%,transparent);mask:linear-gradient(#000 70%,transparent)}
.mnav b{position:absolute;left:0;right:0;bottom:22px;text-align:center;font:600 17px/1 var(--sf);letter-spacing:-.01em;color:var(--l1);transform:translateY(6px);transition:transform .35s var(--out),opacity .25s;opacity:0}
body.navon .mnav{opacity:1}body.navon .mnav b{transform:none;opacity:1}
body.onb .mnav,body[data-tab=gestor] .mnav{display:none}
body.mo .tabcap{transition:scale .45s var(--mola),translate .45s var(--mola)}
body.tabmin .tabcap{scale:.86;translate:0 10px}
body.mo .aibtn{transition:scale .45s var(--mola),translate .45s var(--mola),opacity .3s}
.ptr{position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 64px);z-index:13;width:34px;height:34px;margin-left:-17px;border-radius:50%;pointer-events:none;opacity:0;
 background:conic-gradient(from var(--pa,0deg),#8ea2ff,#d792ff,#ff7a8a,#ffb86b,#8ea2ff);-webkit-mask:radial-gradient(circle,transparent 11px,#000 12px);mask:radial-gradient(circle,transparent 11px,#000 12px)}
.ptr.spin{animation:ptrs .9s linear infinite}@keyframes ptrs{to{rotate:360deg}}
@media (prefers-reduced-motion: reduce){body.tabmin .tabcap{scale:1;translate:none}}`;document.head.appendChild(navCss);
let lastY=scrollY,acc=0;
function onScroll(){const y=scrollY,t=document.body.dataset.tab;
  nav.querySelector('b').textContent=t==='agenda'?(document.getElementById('mTitle')||{}).textContent||NAV.agenda:(NAV[t]||'');
  document.body.classList.toggle('navon',y>64&&!!NAV[t]);
  const dy=y-lastY;lastY=y;acc=Math.sign(dy)===Math.sign(acc)?acc+dy:dy;
  if(y<40||acc<-24)document.body.classList.remove('tabmin');else if(acc>40&&y>120)document.body.classList.add('tabmin')}
addEventListener('scroll',onScroll,{passive:true});
new MutationObserver(()=>{document.body.classList.remove('tabmin');onScroll()}).observe(document.body,{attributes:true,attributeFilter:['data-tab']});

/* ---- números grandes contam até o valor novo ---- */
const NUM=/^(R\$\s?)?-?[\d.]+(,\d{1,2})?$/;
const fmt=(v,dec)=>v.toLocaleString('pt-BR',{minimumFractionDigits:dec,maximumFractionDigits:dec});
const parse=t=>{const m=t.replace(/R\$\s?/,'');return Number(m.replace(/\./g,'').replace(',','.'))};
const big=new WeakMap();
function contar(el,from,to,txt){if(calmo())return;const pre=(txt.match(/^R\$\s?/)||[''])[0],dec=(txt.split(',')[1]||'').length,t0=performance.now(),D=Math.min(900,420+Math.log10(Math.abs(to-from)+1)*90);
  el._mo=true;const step=now=>{const k=Math.min(1,(now-t0)/D),e=1-Math.pow(1-k,4),v=from+(to-from)*e;
    if(el.textContent!==(k<1?pre+fmt(v,dec):txt)){el._mo=true;el.textContent=k<1?pre+fmt(v,dec):txt}
    if(k<1)requestAnimationFrame(step);else el._mo=false};requestAnimationFrame(step)}
new MutationObserver(ms=>{for(const m of ms){const el=m.type==='characterData'?m.target.parentElement:m.target;if(!el||el._mo||el.children.length)continue;
  if(document.body.classList.contains('hide'))continue;
  const txt=el.textContent.trim();if(!NUM.test(txt))continue;
  let ok=big.get(el);if(ok===undefined){ok=parseFloat(getComputedStyle(el).fontSize)>=28;big.set(el,ok)}if(!ok)continue;
  const to=parse(txt),old=el._last;el._last=to;if(!isFinite(to))continue;
  const from=old===undefined||!isFinite(old)?0:old;if(from===to)continue;contar(el,from,to,txt)}}).observe(document.body,{subtree:true,childList:true,characterData:true});

/* ---- puxar pra atualizar o banco, na tela inicial ---- */
const ptr=document.createElement('i');ptr.className='ptr';document.body.appendChild(ptr);const app=document.querySelector('.app');
let P=null;
addEventListener('touchstart',e=>{if(scrollY>0||document.body.dataset.tab!=='inicio'||document.body.classList.contains('onb')||sh&&sh.classList.contains('on')||e.touches.length>1)return;
  if(e.target.closest('.deck,.dk,.alert,input,textarea'))return;P={y0:e.touches[0].clientY,d:0,hit:false}},{passive:true});
addEventListener('touchmove',e=>{if(!P)return;const dy=e.touches[0].clientY-P.y0;if(dy<=0||scrollY>0){if(P.d){app.style.translate='';ptr.style.opacity='0'}P=null;return}
  const d=Math.min(140,dy*.45);P.d=d;app.style.transition='none';app.style.translate=`0 ${d}px`;ptr.style.opacity=String(Math.min(1,d/70));ptr.style.setProperty('--pa',d*3+'deg');
  if((d>70)!==P.hit){P.hit=d>70;if(P.hit)hap('leve')}},{passive:true});
addEventListener('touchend',()=>{if(!P)return;const p=P;P=null;app.style.transition='translate .5s '+MOLA;
  if(p.hit&&typeof loadBank==='function'){app.style.translate='0 56px';ptr.classList.add('spin');
    Promise.resolve(S.bank.status==='loading'?0:loadBank()).catch(()=>{}).finally(()=>setTimeout(()=>{app.style.translate='';ptr.classList.remove('spin');ptr.style.opacity='0'},500))}
  else{app.style.translate='';ptr.style.opacity='0'}});

/* ---- troféu: vibração de sucesso no impacto ---- */
if(typeof trofeuShow==='function'){const t0=trofeuShow;trofeuShow=function(o){setTimeout(()=>hap('ok'),650);return t0(o)}}

/* ---- switches: vibração leve ao virar ---- */
document.addEventListener('change',e=>{if(e.target.matches&&e.target.matches('input.sw'))hap('leve')});
if(location.hostname==='127.0.0.1'||location.hostname==='localhost')window.GWdev={get S(){return S},renderAlerts:()=>renderAlerts()};
})();
