/* ================= DESATOU · O vídeo que ensina a conectar o banco =================
   O guia em três passos fica em web/itemid.js. Este é o vídeo dele, narrado, com os mesmos passos, na mesma ordem.
    - Tocou em "Conectar o banco" pela primeira vez: o vídeo abre em tela cheia, com som (o toque da pessoa já libera o som no
      iPhone). "Pular" leva pro guia, que já está pronto embaixo. Acabou, fecha sozinho.
    - Depois disso ele não abre mais sozinho: fica num cartão em cima do guia (.gb), nos três lugares (primeiro acesso,
      Conectar o banco e Outro banco). Em Outro banco, o cartão abre direto na parte do Item ID, o único código que falta.
    - Tocar no vídeo pausa; "10 s" volta dez segundos. Com "reduzir movimento", ele não abre sozinho.
    - Mudou o guia, a ordem dos campos ou o nome de um botão da Pluggy: o vídeo tem que ser refeito. O roteiro e o motor
      estão no doc claude/video-conectar-banco.md, do projeto.
   Nos testes (127.0.0.1), só abre sozinho com localStorage 'desatou-video-banco-teste' = '1'. */
(function(){
const V=window.VIO;if(!V)return;
const {hap,calm,E_OUT}=V;
const ARQ='/novidades/ajuda-conectar-banco.mp4',CAPA='/novidades/ajuda-conectar-banco.webp',ITEM=47.6,VISTO='desatou-video-banco';
const TESTE=location.hostname==='127.0.0.1'||location.hostname==='localhost',ls={g:k=>{try{return localStorage.getItem(k)}catch(e){return null}},s:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
const deve=()=>!ls.g(VISTO)&&!calm()&&(!TESTE||ls.g('desatou-video-banco-teste')==='1');
const SVG=(d,f)=>`<svg viewBox="0 0 24 24" width="22" height="22" fill="${f?'currentColor':'none'}" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const PLAY=SVG('<path d="M8.2 5.6v12.8a.8.8 0 0 0 1.2.7l10.3-6.4a.8.8 0 0 0 0-1.4L9.4 4.9a.8.8 0 0 0-1.2.7Z"/>',true),VOLTA=SVG('<path d="M4.6 12a7.4 7.4 0 1 0 2.5-5.5L4.6 8.8M4.6 4.6v4.2h4.2"/>');
const C={on:false,el:null,raf:0,prev:null,quer:false},$c=s=>C.el.querySelector(s);
function el(){if(C.el)return C.el;const r=document.createElement('div');r.id='cvd';r.className='nvv cvd';r.hidden=true;r.dataset.fase='filme';r.tabIndex=-1;
 r.setAttribute('role','dialog');r.setAttribute('aria-modal','true');r.setAttribute('aria-label','Como conectar o banco');
 r.innerHTML=`<div class="nvv-filme"><div class="nvv-quadro"><video class="nvv-v" playsinline webkit-playsinline preload="auto" disablepictureinpicture disableremoteplayback aria-label="Vídeo que ensina a conectar o banco"></video><span class="nvv-prog" aria-hidden="true"><i></i></span><button type="button" class="nvv-play" data-cvd="play" aria-label="Tocar o vídeo" hidden>${PLAY}</button><div class="nvv-cima"><button type="button" class="nvv-mini cvd-volta" data-cvd="volta" aria-label="Voltar dez segundos">${VOLTA}<span>10 s</span></button><button type="button" class="nvv-mini nvv-pula" data-cvd="fecha">Pular</button></div></div></div>`;
 document.body.appendChild(r);const v=r.querySelector('video');
 r.addEventListener('click',e=>{e.stopPropagation();const b=e.target.closest('[data-cvd]');e.preventDefault();
  if(b&&b.dataset.cvd==='fecha'){hap('sel');fecha();return}
  if(b&&b.dataset.cvd==='volta'){hap('sel');v.currentTime=Math.max(0,v.currentTime-10);if(v.paused)toca();return}
  if(b||e.target.closest('.nvv-quadro')){if(v.paused)toca();else{C.quer=false;v.pause()}}});
 r.addEventListener('keydown',e=>{if(e.key!=='Tab')return;const f=[...r.querySelectorAll('button')].filter(b=>!b.hidden),i=f.indexOf(document.activeElement);e.preventDefault();f[(i+(e.shiftKey?-1:1)+f.length)%f.length].focus()});
 v.addEventListener('ended',()=>fecha());
 v.addEventListener('error',()=>{if(C.on&&v.getAttribute('src'))fecha()}); // sem o arquivo ou sem internet: os campos estão embaixo
 v.addEventListener('playing',()=>{$c('.nvv-play').hidden=true;giro()});
 v.addEventListener('pause',()=>{if(C.on&&!v.ended&&!document.hidden)$c('.nvv-play').hidden=false});
 return C.el=r}
function giro(){cancelAnimationFrame(C.raf);const v=$c('video'),f=()=>{if(!C.on)return;$c('.nvv-prog i').style.transform=`scaleX(${(v.duration>0?v.currentTime/v.duration:0).toFixed(4)})`;if(!v.paused&&!v.ended)C.raf=requestAnimationFrame(f)};C.raf=requestAnimationFrame(f)}
function toca(){C.quer=true;const v=$c('video');let p;try{p=v.play()}catch(e){$c('.nvv-play').hidden=false;return}
 if(p&&p.catch)p.catch(()=>{if(C.on&&v.paused&&!document.hidden)$c('.nvv-play').hidden=false})} // o iPhone não deixou tocar com som sozinho: um toque resolve
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&C.on){e.preventDefault();e.stopImmediatePropagation();fecha()}},true); // é também por aqui que o voltar do Android fecha (web/aparelho.js)
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&C.on&&C.quer&&$c('video').paused)toca()});
/* tem que ser chamada dentro do toque da pessoa, sem esperar nada antes: é o toque que libera o som */
function abre(de=0){if(C.on)return;const r=el(),v=$c('video');C.on=true;C.prev=document.activeElement;if(C.prev&&C.prev.blur)C.prev.blur();
 ls.s(VISTO,'1');$c('.nvv-play').hidden=true;v.poster=de?'':CAPA;v.muted=false;v.src=ARQ+(de?'#t='+de:'');r.hidden=false;document.documentElement.classList.add('nvvon');document.body.classList.add('cvdon');
 if(de)v.addEventListener('loadedmetadata',()=>{if(v.currentTime<de-.5)v.currentTime=de},{once:true});
 toca();r.focus({preventScroll:true});if(!calm())r.animate([{opacity:0},{opacity:1}],{duration:240,easing:E_OUT})}
function fecha(){if(!C.on)return;C.on=false;C.quer=false;cancelAnimationFrame(C.raf);const r=C.el,v=$c('video');try{v.pause()}catch(e){}
 let a=null;const fim=()=>{if(a)a.cancel();if(C.on)return;r.hidden=true;document.documentElement.classList.remove('nvvon');document.body.classList.remove('cvdon');v.removeAttribute('src');v.load();const p=C.prev;C.prev=null;if(p&&p.isConnected&&p.focus)p.focus({preventScroll:true})};
 if(calm())fim();else{a=r.animate([{opacity:1},{opacity:0}],{duration:200,easing:E_OUT,fill:'forwards'});a.finished.then(fim,fim)}}

/* ---------- o cartão em cima dos campos ---------- */
const cartao=item=>`<button type="button" class="cvb" data-cvabre="${item?ITEM:0}"><span class="cvb-c" style="background-image:url(${CAPA})">${PLAY}</span><span class="cvb-t"><strong>${item?'Onde fica o Item ID?':'Eu te mostro como faz'}</strong><small>${item?'Um vídeo rapidinho, direto nessa parte':'Vídeo de 1 minuto, passo a passo'}</small></span></button>`;
function poe(){for(const g of document.querySelectorAll('.gb'))if(!g.querySelector(':scope>.cvb'))g.insertAdjacentHTML('afterbegin',cartao(g.dataset.gb==='vb'))}
let vez=0;new MutationObserver(()=>{if(!vez)vez=requestAnimationFrame(()=>{vez=0;poe()})}).observe(document.body,{childList:true,subtree:true});poe();

/* ---------- toques ---------- */
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-cvabre],[data-bkm="pluggy"]');if(!t)return;
 if(t.dataset.cvabre!=null){e.preventDefault();e.stopImmediatePropagation();hap('sel');abre(+t.dataset.cvabre);return}
 if(deve())abre()},true); // "Conectar o banco" no primeiro acesso: os campos abrem por baixo
if(typeof webBankForm==='function'){const f=webBankForm;webBankForm=function(){const r=f.apply(this,arguments);if(deve()&&!(S.bank&&S.bank.status==='ok'&&S.bank.fonte==='pluggy'))abre();return r}}
if(window.GWdev)window.GWdev.videoBanco={abre,fecha,get on(){return C.on},get t(){return C.el?$c('video').currentTime:0}};
})();
