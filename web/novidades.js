/* ================= DESATOU · Novidades: o aviso das atualizações grandes =================
   Quando sai uma leva grande, o Início mostra uma vez um aviso com o vídeo de apresentação (vertical, uns 20
   segundos) e, depois dele, a lista do que mudou, com um atalho pra cada coisa.
    - O vídeo começa sozinho e sem som (o iPhone só deixa tocar sozinho assim), com botão de som, de pular, e
      pausa tocando no vídeo. Acabou ou pulou, vem a lista. Leva sem vídeo vai direto pra lista. Com "reduzir
      movimento" ligado, também vai direto pra lista, e o vídeo fica num botão.
    - Aparece uma vez por leva, e só pra quem fez o primeiro acesso antes dela (perfil.at < leva.desde): quem
      chega depois já encontra tudo pronto.
    - O que já foi visto fica nas configurações (settings.novidades.visto, que o cofre tranca). Uma leva vista
      sem vídeo aparece de novo, uma vez, quando o vídeo chega.
    - Espera o app ficar quieto: no Início, sem primeiro acesso, trava, comemoração, aviso do Dito ou página aberta.
    - Meu perfil › Novidades mostra as levas de novo, com os atalhos e o vídeo.
    - pra:'dona' deixa a leva só pra conta principal (pra conferir no celular antes de mandar pro mundo);
      pra:'todos' manda pra todo mundo. Item com "se" só aparece pra quem tem aquilo (o Raio-X, por enquanto,
      só a conta principal vê).
   O vídeo fica em public/novidades/<id>.mp4 (H.264, 1080x1920, uns 20 s, até uns 10 MB) e passa pelo servidor com
   "Range" (o Safari pede vídeo em pedaços), como o dos monstros. A capa (primeiro quadro, .webp) evita o preto.
   Nos testes (127.0.0.1), o aviso só abre sozinho com localStorage 'desatou-novidades-teste' = '1'. */
(function(){
const V=window.VIO;if(!V||typeof S==='undefined')return;
const {VI,B,head,row,panel,PG,V_page,hap,calm,E_OUT}=V;

const LEVAS=[ // da mais nova pra mais antiga
 {id:'2026-12',mes:'Dezembro de 2026',titulo:'Família, negociação com noção, Raio-X e parcelas',pra:'dona',desde:Date.UTC(2026,11,25,3),
  video:'',   // '/novidades/2026-12.mp4' quando o filme ficar pronto
  capa:'',    // '/novidades/2026-12.webp'
  itens:[
   {k:'familia',ic:'home',cor:'#ffd27a',n:'Família',t:'Dividam as contas da casa e vejam quem passa quanto pra quem no fim do mês. O resto continua de cada um.'},
   {k:'negociar',ic:'chat',cor:'#8ec9ff',n:'Negociar',t:'Quanto oferecer pra cada dívida, em degraus que cabem no seu mês, e a mensagem pronta pra mandar.'},
   {k:'plano',ic:'gauge',cor:'var(--v-mint)',n:'Raio-X',t:'A nota do seu dinheiro em quatro frentes e o próximo passo. Fica em Seu perfil e roteiro.',se:()=>raioX()},
   {k:'parcelas',ic:'card',cor:'#ffb3c7',n:'Parcelas no cartão',t:'O app acha sozinho as compras parceladas e põe no roteiro e na agenda.'}]}
];

const TESTE=location.hostname==='127.0.0.1'||location.hostname==='localhost';
const dona=()=>{try{return typeof GW!=='undefined'&&!!GW&&!!GW.role&&GW.role()==='owner'}catch(e){return false}};
const raioX=()=>{try{return !!(window.RXT&&RXT.ligado())}catch(e){return false}};
const pode=L=>L.pra==='todos'||(L.pra==='dona'&&dona());
const itensDe=L=>L.itens.filter(i=>!i.se||i.se());
const levas=()=>LEVAS.filter(L=>pode(L)&&itensDe(L).length);
const chave=L=>L.id+(L.video?':v':'');
const vistos=()=>{try{const n=sett().novidades;return n&&Array.isArray(n.visto)?n.visto.map(String):[]}catch(e){return []}};
const visto=L=>vistos().includes(chave(L));
const antes=L=>{const p=sett().perfil;return !!p&&!(+p.at>=L.desde)}; // perfil sem data é de antes das datas
let salvando=false;
async function marca(ls){if(!S.settingsFresh||salvando)return;const v=vistos(),novo=ls.map(chave).filter(k=>!v.includes(k));if(!novo.length)return;
 salvando=true;try{await saveSettings({novidades:{visto:[...v,...novo].slice(-40)}})}catch(e){console.warn('novidades',e)}finally{salvando=false}}

/* ---------- desenhos que faltam no jogo de ícones ---------- */
const SVG=(d,f)=>`<svg viewBox="0 0 24 24" width="22" height="22" fill="${f?'currentColor':'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const FALA='<path d="M4.2 9.4h2.9l4.4-3.8v12.8l-4.4-3.8H4.2a.9.9 0 0 1-.9-.9V10.3a.9.9 0 0 1 .9-.9Z" fill="currentColor" fill-opacity=".22"/>';
const SOM_ON=SVG(FALA+'<path d="M15.2 9.2a3.9 3.9 0 0 1 0 5.6M17.9 6.6a7.6 7.6 0 0 1 0 10.8"/>');
const SOM_OFF=SVG(FALA+'<path d="m15.6 9.6 4.8 4.8m0-4.8-4.8 4.8"/>');
const PLAY=SVG('<path d="M8.2 5.6v12.8a.8.8 0 0 0 1.2.7l10.3-6.4a.8.8 0 0 0 0-1.4L9.4 4.9a.8.8 0 0 0-1.2.7Z"/>',true);

/* ---------- o aviso ---------- */
const NV={on:false,el:null,L:null,fase:'',raf:0,som:false,prev:null};
const $n=s=>NV.el.querySelector(s);
function el(){if(NV.el)return NV.el;const r=document.createElement('div');r.id='nvv';r.className='nvv';r.hidden=true;
 r.setAttribute('role','dialog');r.setAttribute('aria-modal','true');r.setAttribute('aria-labelledby','nvvT');r.tabIndex=-1;
 r.innerHTML=`<div class="nvv-top"><button type="button" class="vr" data-nvv="x" aria-label="Fechar">${VI('close',22)}</button><span class="nvv-lb">Novidades</span><button type="button" class="vr nvv-som" data-nvv="som" aria-label="Ligar o som" aria-pressed="false">${SOM_OFF}</button></div>
<div class="nvv-filme" hidden><div class="nvv-tela"><div class="nvv-quadro"><video class="nvv-v" playsinline webkit-playsinline muted preload="auto" disablepictureinpicture disableremoteplayback aria-label="Vídeo das novidades"></video><span class="nvv-prog" aria-hidden="true"><i></i></span><button type="button" class="nvv-play" data-nvv="play" aria-label="Tocar o vídeo" hidden>${PLAY}</button></div></div><div class="nvv-acts">${B('data-nvv="pula"','Pular','vbtn s')}</div></div>
<div class="nvv-lista" hidden><div class="nvv-rola"><span class="nvv-mes"></span><h1 id="nvvT">Tem coisa nova</h1><div class="nvv-itens"></div><p class="nvv-dona" hidden></p></div><div class="nvv-acts">${B('data-nvv="video"',PLAY+'Ver o vídeo','vbtn s nvv-vervideo')}${B('data-nvv="ok"','Bora','vbtn p')}</div></div>`;
 document.body.appendChild(r);
 r.addEventListener('click',e=>{const a=e.target.closest('[data-nvv-abre]');if(a){e.preventDefault();e.stopPropagation();const k=a.dataset.nvvAbre;hap('sel');fecha(()=>{const f=PG[k];if(typeof f==='function')f()});return}
  const b=e.target.closest('[data-nvv]');if(b){e.preventDefault();e.stopPropagation();acao(b.dataset.nvv);return}
  if(e.target.closest('.nvv-quadro')){e.preventDefault();pausa()}});
 r.addEventListener('keydown',e=>{if(e.key!=='Tab')return;const f=[...r.querySelectorAll('button')].filter(b=>b.offsetParent!==null&&getComputedStyle(b).visibility!=='hidden');if(!f.length)return;const i=f.indexOf(document.activeElement);
  if(i<0){e.preventDefault();(e.shiftKey?f[f.length-1]:f[0]).focus()}else if(e.shiftKey&&i===0){e.preventDefault();f[f.length-1].focus()}else if(!e.shiftKey&&i===f.length-1){e.preventDefault();f[0].focus()}});
 const v=r.querySelector('.nvv-v');
 v.addEventListener('ended',()=>{if(NV.on&&NV.fase==='filme')lista(true)});
 v.addEventListener('error',()=>{if(NV.on&&NV.fase==='filme')lista(true)}); // sem o arquivo, vai pra lista
 v.addEventListener('playing',()=>{$n('.nvv-play').hidden=true;giro()});
 v.addEventListener('pause',()=>{if(NV.on&&NV.fase==='filme'&&!v.ended)$n('.nvv-play').hidden=false});
 return NV.el=r}

function monta(L){$n('.nvv-mes').textContent=L.mes;
 $n('.nvv-itens').innerHTML=panel(itensDe(L).map(i=>row(`data-nvv-abre="${i.k}"`,i.ic,esc(i.n),esc(i.t),'',i.cor)).join(''));
 const d=$n('.nvv-dona'),so=L.pra==='dona';d.hidden=!so;d.textContent=so?'Só você vê este aviso por enquanto.'+(L.video?'':' O vídeo entra aqui quando ficar pronto.'):'';
 $n('.nvv-vervideo').hidden=!L.video}
function fase(f){NV.fase=f;NV.el.dataset.fase=f;$n('.nvv-filme').hidden=f!=='filme';$n('.nvv-lista').hidden=f!=='lista';
 const s=$n('.nvv-som');s.style.visibility=f==='filme'?'':'hidden';s.tabIndex=f==='filme'?0:-1}
function somUi(){const s=$n('.nvv-som');s.innerHTML=NV.som?SOM_ON:SOM_OFF;s.setAttribute('aria-pressed',NV.som?'true':'false');s.setAttribute('aria-label',NV.som?'Desligar o som':'Ligar o som')}
function prog(x){$n('.nvv-prog i').style.transform='scaleX('+Math.max(0,Math.min(1,x)).toFixed(4)+')'}
function giro(){cancelAnimationFrame(NV.raf);const v=$n('.nvv-v');
 const f=()=>{if(!NV.on||NV.fase!=='filme')return;prog(v.duration>0?v.currentTime/v.duration:0);if(!v.paused&&!v.ended)NV.raf=requestAnimationFrame(f)};NV.raf=requestAnimationFrame(f)}
function toca(){const v=$n('.nvv-v'),pl=$n('.nvv-play');let p;try{p=v.play()}catch(e){pl.hidden=false;return}
 if(p&&p.catch)p.catch(()=>{if(NV.on&&NV.fase==='filme'&&v.paused)pl.hidden=false})}
function pausa(){if(NV.fase!=='filme')return;const v=$n('.nvv-v');if(v.paused)toca();else v.pause()}
function filme(){const L=NV.L,v=$n('.nvv-v');if(!L||!L.video){lista(false);return}
 fase('filme');$n('.nvv-play').hidden=true;
 if(v.dataset.src!==L.video){v.dataset.src=L.video;if(L.capa)v.poster=L.capa;else v.removeAttribute('poster');v.src=L.video}
 try{v.currentTime=0}catch(e){}v.muted=!NV.som;somUi();prog(0);
 if(!calm())$n('.nvv-quadro').animate([{opacity:0,transform:'scale(.96)'},{opacity:1,transform:'none'}],{duration:320,easing:E_OUT});
 toca()}
function lista(anim){cancelAnimationFrame(NV.raf);try{$n('.nvv-v').pause()}catch(e){}fase('lista');$n('.nvv-rola').scrollTop=0;
 if(anim&&!calm()){const els=[$n('.nvv-mes'),$n('#nvvT'),...NV.el.querySelectorAll('.nvv-itens .vrow'),$n('.nvv-dona'),$n('.nvv-lista .nvv-acts')].filter(x=>x&&!x.hidden).slice(0,9);
  els.forEach((x,j)=>x.animate([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:440,delay:40+j*45,easing:E_OUT,fill:'backwards'}))}}
function abre(L,o={}){if(NV.on||!L)return;const r=el();NV.L=L;NV.on=true;monta(L);
 NV.prev=document.activeElement&&document.activeElement!==document.body?document.activeElement:null;
 r.hidden=false;document.documentElement.classList.add('nvvon');r.focus({preventScroll:true});
 if(!calm())r.animate([{opacity:0},{opacity:1}],{duration:260,easing:E_OUT});
 if(L.video&&(o.video||!calm()))filme();else lista(true);
 marca(o.auto?levas().filter(x=>x===L||(!visto(x)&&antes(x))):[L])} // abriu, está visto (e as antigas que ninguém viu ficam vistas junto)
function fecha(then){if(!NV.on)return;NV.on=false;cancelAnimationFrame(NV.raf);const r=NV.el,v=$n('.nvv-v');try{v.pause()}catch(e){}
 let a=null;const fim=()=>{if(a)try{a.cancel()}catch(e){}r.hidden=true;document.documentElement.classList.remove('nvvon');
  try{v.removeAttribute('src');delete v.dataset.src;v.load()}catch(e){}
  const prev=NV.prev;NV.prev=null;NV.L=null;
  if(then){try{then()}catch(x){console.warn('novidades',x)}}else if(prev&&prev.isConnected&&prev.focus)prev.focus({preventScroll:true})};
 if(calm())fim();else{a=r.animate([{opacity:1},{opacity:0}],{duration:200,easing:E_OUT,fill:'forwards'});a.finished.then(fim,fim)}}
function acao(k){const v=$n('.nvv-v');
 if(k==='x'||k==='ok'){if(k==='ok')hap('ok');fecha();return}
 if(k==='pula'){hap('sel');lista(true);return}
 if(k==='video'){hap('sel');filme();return}
 if(k==='play'){toca();return}
 if(k==='som'){NV.som=!NV.som;v.muted=!NV.som;somUi();hap('sel');if(NV.som&&v.paused&&!v.ended&&NV.fase==='filme')toca()}}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&NV.on){e.preventDefault();e.stopImmediatePropagation();fecha()}},true);

/* ---------- quando abrir sozinho: no Início, com o app quieto por uns 2 segundos ---------- */
function quieto(){
 try{if(!(window.claude&&claude.authed&&claude.authed()))return false}catch(e){return false}
 if(!S.settingsFresh||document.hidden)return false;
 try{if(typeof OB!=='undefined'&&OB&&OB.on)return false}catch(e){}
 const b=document.body;if(!b||b.classList.contains('obload'))return false;
 const ln=document.getElementById('launch');if(ln&&!ln.classList.contains('off'))return false;
 if(document.querySelector('.gw-ov'))return false;                                   // entrada, trava do Face ID
 const vis=id=>{const e=document.getElementById(id);return !!e&&!e.hidden};
 if(vis('t3')||vis('cqv')||document.getElementById('vDitoF'))return false;          // comemorações e o "Dito e feito!"
 const pop=document.getElementById('cqPop');if(pop&&pop.classList.contains('on'))return false;
 try{if(typeof CQ!=='undefined'&&CQ&&CQ.busy)return false}catch(e){}
 const sh=document.getElementById('sheet');if(sh&&sh.classList.contains('on'))return false;
 const h=String(location.hash||'').replace(/^#/,'');if(h&&h!=='inicio')return false;
 return true}
const proxima=()=>S.settingsFresh?levas().find(L=>!visto(L)&&antes(L))||null:null;
let quietas=0;
setInterval(()=>{if(NV.on)return;
 if(TESTE){try{if(localStorage.getItem('desatou-novidades-teste')!=='1')return}catch(e){return}}
 let L=null;try{L=proxima()}catch(e){}
 if(!L||!quieto()){quietas=0;return}
 if(++quietas>=2){quietas=0;abre(L,{auto:true})}},1200);

/* ---------- Meu perfil › Novidades ---------- */
function poeLinha(){const sb=document.getElementById('sheetBody');if(!sb||sb.querySelector('[data-vpage="novidades"]'))return;
 const ls=levas(),sig=sb.querySelector('.vsig');if(!ls.length||!sig)return;
 const nova=ls.some(L=>!visto(L)&&antes(L));
 sig.insertAdjacentHTML('beforebegin',`<div class="vpanel nvlinha">${row('data-vpage="novidades"','sparkle','Novidades','O que mudou na Desatou',nova?'<span class="nvnova">Nova</span>':'','var(--v-act)')}</div>`)}
{const _ms=menuSheet;menuSheet=function(){const r=_ms.apply(this,arguments);try{poeLinha()}catch(x){console.warn('novidades',x)}return r}}
PG.novidades=function(){const ls=levas();
 const h=`<h1 class="ftitle">Novidades</h1><p class="vlead">O que mudou na Desatou, da leva mais nova pra mais antiga.</p>`+(ls.length?ls.map(L=>`${head(esc(L.mes))}<div class="vcard nvcard"><p>${esc(L.titulo)}.</p>${B(`data-nvver="${esc(L.id)}"`,L.video?PLAY+'Ver o vídeo':VI('sparkle',18)+'Ver o aviso','vbtn s')}</div>${panel(itensDe(L).map(i=>row(`data-vpage="${i.k}"`,i.ic,esc(i.n),esc(i.t),'',i.cor)).join(''))}`).join(''):`<div class="vcard nvcard"><p>Ainda não tem novidade por aqui.</p></div>`);
 V_page('novidades','Novidades',h,{reopen:PG.novidades});
 marca(ls)};
document.addEventListener('click',e=>{const b=e.target&&e.target.closest&&e.target.closest('[data-nvver]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();
 const L=LEVAS.find(x=>x.id===b.dataset.nvver);if(L&&pode(L)){hap('sel');abre(L,{video:true})}},true);

if(window.GWdev)window.GWdev.novidades={LEVAS,abre:(id,o)=>abre(LEVAS.find(x=>x.id===id),o||{}),fecha:()=>fecha(),proxima:()=>{const L=proxima();return L?L.id:null},vistos,quieto,get on(){return NV.on},get fase(){return NV.fase}};
})();
