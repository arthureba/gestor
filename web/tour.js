/* ================= DESATOU · o tour pelo app =================
   Depois do primeiro acesso, o Dito mostra o app em cinco toques, na ordem que importa pra quem acabou de chegar:
   1. o cofre (segurança); 2. os troféus e pra que servem; 3. o sonho; 4. o caminho até lá (plano e roteiro);
   5. o próximo passo, no Início. Cada passo acende um lugar de verdade da tela (o foco pulsa até o toque) e o
   cartão do Dito diz uma coisa só. Tocar no foco ou em "Próximo" anda; "Pular" está sempre à mão.

   O que este arquivo garante:
   - O tour nunca prende a pessoa. Se o lugar de um passo não existir, vale o lugar reserva; sem reserva, o cartão
     aparece sozinho. Erro em qualquer ponto fecha o tour e devolve o app.
   - Ele só começa com o app parado (sem página aberta, troféu na tela ou convite do cofre) e, enquanto roda,
     segura a fila dos troféus e o convite do cofre (public/shim.js olha o #tour). O convite vem logo depois,
     já explicado.
   - A fala do cofre repete o que "Dados e privacidade" já diz, sem prometer nada além. A dos troféus não promete
     prêmio, marca, valor nem data: só que vão contar pro programa de benefícios.
   - Nenhum texto do tour vem de fora ou da pessoa: é tudo fixo, e entra na tela por textContent.
   - Movimento: só transform e opacity (o furo é uma máscara que abre e fecha; o lugar dele muda com ele fechado).
     Com "Reduzir Movimento" o foco não pulsa, nada desliza e as trocas viram um fade curto.

   PRA_TODOS = true (desde 29/12/2026, com o ok de quem cuida do app): toda conta tem a linha em Meu perfil e o
   começo sozinho depois do primeiro acesso (só do primeiro: refazer as perguntas não chama o tour). Com false, só a
   conta principal vê.
   Nos testes (127.0.0.1) ele só começa sozinho com localStorage 'desatou-tour-teste' = '1'. */
(function(){
const V=window.VIO;if(!V||typeof menuSheet!=='function'||typeof obFinish!=='function')return;
const {VI,row,sh,sb,P,calm,hap}=V;
if(!sh||!sb||!P)return;

const PRA_TODOS=true;
let FORCA=null; // só nos testes, pelo GWdev
const TESTE=location.hostname==='127.0.0.1'||location.hostname==='localhost';
const papel=()=>{try{return typeof GW!=='undefined'&&GW&&GW.role?GW.role()||'':''}catch(e){return ''}};
const sabe=()=>PRA_TODOS||FORCA!=null||!!papel(); // o papel da conta chega um instante depois da entrada
const ligado=()=>FORCA!=null?!!FORCA:PRA_TODOS||papel()==='owner';
const liga=()=>{if(!TESTE)return true;try{return localStorage.getItem('desatou-tour-teste')==='1'}catch(e){return false}};

/* ---------- o que fica guardado: {v, st: pendente | andando | feito | pulou, n, at, vezes} ---------- */
const CH='desatou-tour',DIA=864e5;
const le=()=>{try{const o=JSON.parse(localStorage.getItem(CH)||'null');return o&&typeof o==='object'?o:null}catch(e){return null}};
const poe=o=>{try{localStorage.setItem(CH,JSON.stringify(o))}catch(e){}};
/* quem já viu ou pulou fica marcado na conta (settings.tour), e é isso que vale no fim das perguntas: o que está guardado
   no aparelho pode ser de outra conta que usou o mesmo celular */
const jaViu=()=>{try{return !!sett().tour}catch(e){return false}};
const naFila=()=>{const o=le();return !!o&&(o.st==='pendente'||o.st==='andando')};

const q=(s,r)=>(r||document).querySelector(s);
const dorme=ms=>new Promise(r=>setTimeout(r,ms));
async function ate(f,max){const t0=Date.now();for(;;){try{const v=f();if(v)return v}catch(e){}if(Date.now()-t0>=max)return null;await dorme(50)}}
const TR={on:false,n:0,rodada:0,trans:false,aberto:false,alvo:null,esc:null,furo:'',temFuro:false,luz:0,luzVai:0,luzRaf:0,falta:0,refez:0,toque:0,auto:false,de:'aba',deAba:'inicio',fala:'',tick:0,raf:0};
let R=null; // as peças do tour na tela

/* ---------- como chegar em cada lugar ---------- */
const naFrente=()=>sh.classList.contains('on')&&P.key==='perfil-menu';
/* a página do app entra e sai deslizando: o foco só abre com ela no lugar (aberta) ou fora da tela (fechada) */
async function assenta(){if(calm()){await dorme(40);return}const t0=Date.now();
 while(Date.now()-t0<1000){const r=sh.getBoundingClientRect();
  if(sh.classList.contains('on')?Math.abs(r.left)<1.5&&Math.abs(r.top)<1.5:r.left>=innerWidth-1||r.right<=1||r.top>=innerHeight-1)return;await dorme(30)}}
/* troca de aba sem empilhar histórico: o voltar do Android não passeia pelas abas que o tour abriu */
function vira(t){if(document.body.dataset.tab===t)return false;try{location.replace('#'+t)}catch(e){location.hash='#'+t}return true}
/* as duas devolvem true quando a tela mudou */
async function perfil(){if(naFrente())return false;
 if(sh.classList.contains('on')){closeSheet();await dorme(80)}
 menuSheet();await ate(()=>naFrente()&&q('.vpstats',sb),1500);return true}
async function aba(t){const tinha=sh.classList.contains('on');if(!tinha&&document.body.dataset.tab===t)return false;
 if(vira(t))await ate(()=>document.body.dataset.tab===t,800); // a aba troca por baixo da página, e a página sai já mostrando a aba certa
 if(sh.classList.contains('on'))closeSheet();
 await ate(()=>!sh.classList.contains('on'),400);return true}

/* ---------- os cinco passos. Cada um tenta os lugares na ordem; o primeiro que existir na tela vale ---------- */
const cofreOn=()=>{try{return !!(GW&&GW.vault&&GW.vault.status().on)}catch(e){return false}};
const temDivida=()=>{try{return S.debts.some(x=>x.status!=='quitada'&&remOf(x)>0)}catch(e){return false}};
function caminho(){const c=q('#vSonhos .vcam');if(!c)return null;const h=c.previousElementSibling;return h&&h.classList.contains('vhead')?[h,c]:c}
const PASSOS=[
 {k:'cofre',cara:'11-parceria',op:[
  {lugar:'Meu perfil',vai:perfil,raio:20,acha:()=>q('#mwVault',sb),t:'Seus dados são seus',
   p:()=>cofreOn()
    ?'Esse é o seu cofre, e ele já está ligado. Seus dados saem do celular trancados, com uma chave que só existe nos seus aparelhos. Nem quem faz o app consegue ler.'
    :'Esse é o cofre. Com ele ligado, seus dados saem do celular trancados, com uma chave que só existe nos seus aparelhos. Nem quem faz o app consegue ler.'},
  {lugar:'Meu perfil',vai:perfil,raio:20,acha:()=>q('#mPriv',sb),t:'Seus dados são seus',
   p:'Em Dados e privacidade você vê onde seus dados ficam e quem consegue ler. E o banco é só leitura: eu não faço Pix, pagamento nem transferência.'}]},
 {k:'trofeus',cara:'15-vitoria',op:[
  {lugar:'Meu perfil',vai:perfil,raio:20,pad:8,acha:()=>q('#mConq',sb),t:'Cada passo vira troféu',
   p:'Pagou uma dívida, ficou dentro do teto, guardou pro sonho: vira troféu. Eles ficam com você e vão contar pro programa de benefícios que vem aí, com marcas parceiras.'}]},
 {k:'sonho',cara:'04-ideia',op:[
  {lugar:'Sonhos',vai:()=>aba('sonhos'),acha:()=>q('#vSonhos .vsh'),t:'Aqui mora o seu sonho',
   p:'É por ele que a gente põe a vida em ordem. Eu faço a conta de quanto guardar por mês e te mostro quanto falta.'},
  {lugar:'Sonhos',vai:()=>aba('sonhos'),acha:()=>q('#vSonhos .vsv'),t:'Aqui mora o seu sonho',
   p:'Uma viagem, a casa, um curso. Põe aqui o que você quer realizar, e eu faço a conta de quanto guardar por mês.'}]},
 {k:'caminho',cara:'12-vamos-ver',op:[
  {lugar:'Sonhos',vai:()=>aba('sonhos'),raio:30,acha:caminho,t:'Esse é o seu roteiro',
   p:()=>temDivida()
    ?'Primeiro desatar as dívidas, depois chegar no sonho. As datas são previsão, e eu refaço sempre que algo muda.'
    :'Ele te leva até o sonho. A data é previsão, e eu refaço sempre que algo muda.'},
  {lugar:'Meu perfil',vai:perfil,raio:20,acha:()=>q('[data-vpage="plano"].vrow',sb),t:'Seu plano mora aqui',
   p:'Em Seu perfil e roteiro fica o seu plano: o que fazer agora e o caminho dos próximos meses. Eu refaço sempre que algo muda.'}]},
 {k:'passo',cara:'09-piscada',op:[
  {lugar:'Início',vai:()=>aba('inicio'),cima:true,acha:()=>q('#vDito .vdito:not(.vsk)'),t:'Um passo por vez',
   p:'Aqui eu te digo o próximo passo, sempre um só. O resto fica no menu de baixo, e no + você adiciona um gasto ou fala comigo.'},
  {lugar:'Início',vai:()=>aba('inicio'),raio:40,acha:()=>q('.vdock'),t:'O resto fica aqui',
   p:'No menu de baixo ficam a Agenda, as Dívidas e os Sonhos. No + você adiciona um gasto ou fala comigo.'}]}
];
const N=PASSOS.length;

/* ---------- as peças ---------- */
function marca(){let r=document.getElementById('tour');if(r&&r.dataset.fim){r.remove();r=null}if(!r){r=document.createElement('div');r.id='tour';r.hidden=true;document.body.appendChild(r)}return r}
function desmarca(){if(TR.on)return;const r=document.getElementById('tour');if(r)r.remove();R=null}
function monta(){const r=marca();r.className='tour';r.setAttribute('role','dialog');r.setAttribute('aria-modal','true');r.setAttribute('aria-label','Tour pelo app');
 r.innerHTML=`<svg class="tour-veu" aria-hidden="true" focusable="false"><defs><mask id="tourMasc" maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%"><rect width="100%" height="100%" fill="#fff"/><rect id="tourFuro" x="0" y="0" width="0" height="0" fill="#000" fill-opacity="0"/></mask></defs><rect width="100%" height="100%" mask="url(#tourMasc)"/></svg>
<i class="tour-topo" id="tourTopo" aria-hidden="true"></i>
<button type="button" class="tour-foco" id="tourFoco" tabindex="-1" aria-hidden="true"><i class="tour-onda"></i></button>
<section class="tour-c" id="tourC"><i class="tour-bico" aria-hidden="true"></i><div class="tour-h"><span class="tour-cara" aria-hidden="true"><img id="tourCara" alt="" data-fb="/dito/m/11-parceria.webp" decoding="async" draggable="false"></span><div class="tour-hb"><p class="tour-by">${VI('sparkle',14)}<span id="tourLugar"></span><b id="tourN"></b></p><h2 id="tourT"></h2></div></div><p class="tour-p" id="tourP"></p><div class="tour-f"><button type="button" class="tour-x" id="tourX">Pular</button><button type="button" class="tour-go" id="tourGo"><span id="tourGoT">Próximo</span>${VI('next',17)}</button></div></section>
<p class="vh" id="tourVoz" aria-live="polite"></p>`;
 const g=s=>r.querySelector(s);
 R={r,furo:g('#tourFuro'),topo:g('#tourTopo'),foco:g('#tourFoco'),c:g('#tourC'),cara:g('#tourCara'),lugar:g('#tourLugar'),n:g('#tourN'),t:g('#tourT'),p:g('#tourP'),x:g('#tourX'),go:g('#tourGo'),goT:g('#tourGoT'),voz:g('#tourVoz')};
 /* o tour pega todo toque: o app embaixo não rola, não puxa pra atualizar e não abre nada */
 r.addEventListener('click',e=>{e.stopPropagation();const t=e.target.closest&&e.target.closest('#tourGo,#tourFoco,#tourX');if(!t)return;if(t.id==='tourX')sai('pulou');else avanca()});
 for(const ev of ['touchstart','touchend','touchcancel','pointerdown','pointerup','mousedown','mouseup'])r.addEventListener(ev,e=>e.stopPropagation(),{passive:true});
 for(const ev of ['touchmove','wheel'])r.addEventListener(ev,e=>{e.stopPropagation();if(e.cancelable)e.preventDefault()},{passive:false});
 r.hidden=false;return r}
function escreve(ps,o,n){const fim=n===N-1,p=typeof o.p==='function'?o.p():o.p;
 R.lugar.textContent=o.lugar;R.n.textContent=(n+1)+' de '+N;R.t.textContent=o.t;R.p.textContent=p;
 R.goT.textContent=fim?'Começar':'Próximo';R.c.classList.toggle('fim',fim);
 const src='/dito/m/'+ps.cara+'.webp';if(R.cara.getAttribute('src')!==src)R.cara.src=src;
 TR.fala='Passo '+(n+1)+' de '+N+', em '+o.lugar+'. '+o.t+'. '+p}

/* ---------- o lugar do foco ---------- */
const PAD=6;
const lista=a=>Array.isArray(a)?a:[a];
/* na tela de verdade: existe, tem tamanho e não está numa página que já saiu pelo lado (pra cima ou pra baixo vale: é só rolar) */
function visivel(alvo){if(!alvo)return false;const l=lista(alvo);return l.length>0&&l.every(e=>{if(!e||!e.isConnected)return false;const r=e.getBoundingClientRect();if(r.width<2||r.height<2||r.right<=1||r.left>=innerWidth-1)return false;const c=getComputedStyle(e);return c.visibility!=='hidden'&&c.display!=='none'})}
function ret(alvo){let a=null;for(const e of lista(alvo)){const r=e.getBoundingClientRect();a=a?{l:Math.min(a.l,r.left),t:Math.min(a.t,r.top),r:Math.max(a.r,r.right),b:Math.max(a.b,r.bottom)}:{l:r.left,t:r.top,r:r.right,b:r.bottom}}return a}
/* preso na tela (o menu de baixo): não adianta rolar a página pra ele subir */
function fixo(e){for(let x=e;x&&x!==document.body&&x!==sh;x=x.parentElement){if(getComputedStyle(x).position==='fixed')return true}return false}
/* onde o cartão fica quando para: a medida da tela menos o deslize da entrada, se ele ainda estiver no meio dela */
function caixa(){const r=R.c.getBoundingClientRect();let dy=0;try{const m=getComputedStyle(R.c).transform;if(m&&m!=='none')dy=new DOMMatrix(m).m42||0}catch(e){}
 return {t:r.top-dy,b:r.bottom-dy,l:r.left,w:r.width}}
/* a faixa da tela onde o foco pode ficar: fora do cartão; numa página, abaixo do cabeçalho dela; numa aba, acima do
   menu de baixo (com o cartão no alto, o menu fica à vista) */
function faixa(alvo){const H=innerHeight,c=caixa(),topo=R.topo.getBoundingClientRect().top,pag=sh.classList.contains('on');
 if(R.c.classList.contains('cima')){const dk=pag?null:q('.vdock'),d=dk?dk.getBoundingClientRect():null,solto=d&&d.height>0&&d.top>H/2&&alvo&&!lista(alvo).some(e=>dk.contains(e)||e.contains(dk));
  return {a:c.b+12,b:solto?Math.min(H-8,d.top-10):H-8}}
 const nav=pag?q(':scope>.vnav',sb):null,cab=nav?nav.getBoundingClientRect().bottom:topo;
 return {a:Math.max(topo,cab)+8,b:c.t-12}}
/* o que o app ainda está animando no caminho do alvo (a cascata da página) vai direto pro fim */
function firma(alvo){try{for(const el of lista(alvo))for(let e=el;e&&e!==document.body&&e!==sh;e=e.parentElement){
 if(e.getAnimations)for(const a of e.getAnimations()){const tm=a.effect&&a.effect.getComputedTiming?a.effect.getComputedTiming():null;if(tm&&tm.iterations!==Infinity)try{a.finish()}catch(x){}}
 if(e===sb||e.classList.contains('view'))break}}catch(x){}}
function desliza(sc,y0,y1,ja){const set=y=>{try{if(sc)sc.scrollTo({top:y,behavior:'instant'});else scrollTo({top:y,behavior:'instant'})}catch(e){if(sc)sc.scrollTop=y;else scrollTo(0,y)}};
 const d=Math.abs(y1-y0);if(ja||calm()||d<8){set(y1);return Promise.resolve()}
 const dur=Math.min(340,190+d*.1),t0=performance.now();let fim=false;
 return new Promise(ok=>{const acaba=()=>{if(fim)return;fim=true;set(y1);ok()};
  const f=t=>{if(fim)return;if(!TR.on){acaba();return}const k=Math.min(1,(t-t0)/dur);set(y0+(y1-y0)*(1-Math.pow(1-k,3)));if(k<1)requestAnimationFrame(f);else acaba()};
  requestAnimationFrame(f);setTimeout(acaba,dur+260)})} // app em segundo plano não desenha quadro: o relógio garante o fim
/* onde o cartão fica e quanto a tela rola pro alvo cair no meio do espaço livre. Só faz a conta, não mexe na tela
   (a não ser no lado do cartão). fora: quanto do alvo ainda ficaria escondido */
function plano(alvo,o,cima){R.c.classList.toggle('cima',cima);const e0=lista(alvo)[0],a=ret(alvo),pad=o.pad==null?PAD:o.pad,f=faixa(alvo),alt=a.b-a.t+2*pad,vao=f.b-f.a;
 let sc=null,y0=0,y1=0;
 if(!fixo(e0)){const quer=alt<=vao?f.a+(vao-alt)/2+pad:f.a+pad;sc=sh.contains(e0)?sh:null;y0=sc?sc.scrollTop:scrollY;
  const max=sc?sc.scrollHeight-sc.clientHeight:document.documentElement.scrollHeight-innerHeight;y1=Math.round(Math.max(0,Math.min(max,y0+(a.t-quer))))}
 const t=a.t-(y1-y0)-pad,b=a.b-(y1-y0)+pad;return {cima,sc,y0,y1,fora:Math.max(0,f.a-t)+Math.max(0,b-f.b)}}
/* o cartão fica embaixo, no alcance do polegar; sobe quando o alvo não sai de trás dele ou quando o passo pede
   (o.cima: o último, que fala do menu de baixo). ja: a tela acabou de trocar, então a rolagem vai direto */
async function encaixa(alvo,o,ja,preso){let p;
 if(preso)p=plano(alvo,o,R.c.classList.contains('cima'));
 else{const p1=plano(alvo,o,!!o.cima);p=p1;if(p1.fora>1){const p2=plano(alvo,o,!o.cima);if(p2.fora<p1.fora-24)p=p2;else R.c.classList.toggle('cima',p1.cima)}}
 if(Math.abs(p.y1-p.y0)>=2)await desliza(p.sc,p.y0,p.y1,ja)}
function poeFuro(g){const k=g?[g.x,g.y,g.w,g.h,g.r].map(n=>Math.round(n*2)/2).join(','):'';TR.temFuro=!!g;if(k===TR.furo)return;TR.furo=k;if(!g)return;
 const [x,y,w,h,r]=k.split(',').map(Number);
 for(const [n,v] of [['x',x],['y',y],['width',w],['height',h],['rx',r],['ry',r]])R.furo.setAttribute(n,v);
 const s=R.foco.style;s.left=x+'px';s.top=y+'px';s.width=w+'px';s.height=h+'px';s.borderRadius=r+'px';
 s.setProperty('--ox',((w+22)/w).toFixed(4));s.setProperty('--oy',((h+22)/h).toFixed(4));
 const c=caixa();R.c.style.setProperty('--bx',Math.round(Math.max(30,Math.min(c.w-30,x+w/2-c.l)))+'px')} // o bico do cartão aponta pro meio do foco
/* o furo abre e fecha pela opacidade do retângulo da máscara, quadro a quadro no atributo. Assim todo navegador
   redesenha a máscara (uma transição por CSS dentro de <mask> o Safari pode não redesenhar a cada quadro) */
function luz(v){if(TR.luzVai===v)return;TR.luzVai=v;cancelAnimationFrame(TR.luzRaf);const el=R.furo,de=TR.luz,dur=calm()?100:v?260:130,t0=performance.now();
 const acende=x=>{TR.luz=x;el.setAttribute('fill-opacity',x.toFixed(3))};
 const f=t=>{if(!R||R.furo!==el||TR.luzVai!==v)return;const k=Math.min(1,Math.max(0,(t-t0)/dur));acende(de+(v-de)*(1-Math.pow(1-k,3)));if(k<1)TR.luzRaf=requestAnimationFrame(f)};
 TR.luzRaf=requestAnimationFrame(f);setTimeout(()=>{if(R&&R.furo===el&&TR.luzVai===v)acende(v)},dur+140)} // sem quadro (app em segundo plano), o relógio termina
function pinta(){if(!R)return;const on=TR.aberto&&TR.temFuro;R.r.classList.toggle('foco',on);luz(on?1:0)}
/* mede o alvo e acerta o foco. Roda o tempo todo enquanto o passo está aberto: se a tela mexer, o foco vai junto */
function mede(){if(!R||!TR.on||!TR.esc)return;const o=TR.esc;let alvo=TR.alvo;if(!alvo)return;
 if(!visivel(alvo)){let n=null;try{n=o.acha()}catch(e){}
  if(visivel(n))alvo=TR.alvo=n;else{poeFuro(null);pinta();sumiu();return}}
 const a=ret(alvo),pad=o.pad==null?PAD:o.pad,f=faixa(alvo),W=innerWidth;
 const x=Math.max(4,a.l-pad),x2=Math.min(W-4,a.r+pad),y=Math.max(f.a-4,a.t-pad),y2=Math.min(f.b+4,a.b+pad);
 if(x2-x<24||y2-y<24){poeFuro(null);pinta();sumiu();return}
 TR.falta=0;
 let r=o.raio;if(r==null){const e=lista(alvo).slice(-1)[0],c=getComputedStyle(e).borderTopLeftRadius;r=(/%/.test(c)?Math.min(a.r-a.l,a.b-a.t)*parseFloat(c)/100:parseFloat(c)||12)+pad}
 poeFuro({x,y,w:x2-x,h:y2-y,r:Math.min(r,(x2-x)/2,(y2-y)/2)});pinta()}
/* o lugar sumiu debaixo do foco por mais de 0,7 s (o app trocou de tela sozinho): refaz o passo, e na terceira fica só o cartão */
function sumiu(){const t=performance.now();if(!TR.falta){TR.falta=t;return}if(t-TR.falta<700)return;TR.falta=0;if(TR.trans)return;
 if(TR.refez<2){TR.refez++;mostra(TR.n,true).catch(falha)}else{TR.alvo=null;poeFuro(null);pinta()}}
function segue(){cancelAnimationFrame(TR.raf);const t0=performance.now();const f=t=>{if(!TR.on)return;if(!TR.trans)mede();if(t-t0<800)TR.raf=requestAnimationFrame(f)};TR.raf=requestAnimationFrame(f)}

/* ---------- um passo: fecha o foco e o cartão, leva a tela até o lugar, abre os dois de novo ---------- */
async function mostra(n,refaz){const id=++TR.rodada,ps=PASSOS[n],vale=()=>id===TR.rodada&&TR.on&&!!R;
 TR.n=n;TR.trans=true;TR.aberto=false;if(!refaz)TR.refez=0;pinta();R.r.classList.remove('cartao');
 if(TR.auto){const g=le();if(g&&g.st==='andando')poe({...g,n})}
 const fecha=dorme(calm()?80:120);let esc=null,alvo=null,mudou=false;
 for(const o of ps.op){let m=false;try{m=await o.vai()}catch(e){console.warn('tour',e)}
  if(!vale())return;mudou=mudou||!!m;
  alvo=await ate(()=>{const a=o.acha();return visivel(a)?a:null},m?900:250);
  if(!vale())return;if(alvo){esc=o;break}}
 await fecha;if(!vale())return;
 TR.esc=esc||ps.op[ps.op.length-1];TR.alvo=alvo;TR.falta=0; // sem lugar nenhum na tela: vale a fala do reserva, que se explica sozinha
 escreve(ps,TR.esc,n);R.c.classList.remove('cima');
 if(alvo){firma(alvo);await encaixa(alvo,TR.esc,mudou);if(!vale())return}
 /* o Dito fala primeiro e aponta em seguida: o cartão já sobe enquanto a página do app termina de chegar */
 R.r.classList.add('cartao');R.voz.textContent=TR.fala;
 try{R.go.focus({preventScroll:true})}catch(e){}
 if(mudou){await assenta();if(!vale())return;if(alvo){await encaixa(alvo,TR.esc,true,true);if(!vale())return}} // a página abre do alto: confere o lugar com ela parada
 TR.furo='';poeFuro(null);TR.trans=false;TR.aberto=true;mede();segue()}
function avanca(){if(!TR.on||TR.trans)return;const t=Date.now();if(t-TR.toque<220)return;TR.toque=t;hap('sel');
 if(TR.n>=N-1){sai('feito');return}
 mostra(TR.n+1).catch(falha)}
function falha(e){console.warn('tour',e);sai('pulou',true)}

/* ---------- entrar e sair ---------- */
function guarda(st){try{if(typeof root==='undefined'||!root||!S.settingsFresh)return;const a=sett().tour;if(a&&(a.st==='feito'||a.st===st))return;saveSettings({tour:{v:1,st,at:Date.now()}})}catch(e){}}
function abre(o){o=o||{};if(TR.on)return false;if(!o.forca&&!ligado())return false;
 try{monta()}catch(e){console.warn('tour',e);desmarca();return false}
 clearInterval(VG);
 Object.assign(TR,{on:true,n:Math.max(0,Math.min(N-1,o.n|0)),rodada:TR.rodada+1,trans:true,aberto:false,alvo:null,esc:null,furo:'',temFuro:false,luz:0,luzVai:0,falta:0,refez:0,toque:0,auto:!!o.auto,de:naFrente()?'perfil':'aba',deAba:document.body.dataset.tab||'inicio'});
 try{const a=document.activeElement;if(a&&a!==document.body&&a.blur)a.blur()}catch(e){}
 if(TR.auto){const g=le()||{};poe({v:1,st:'andando',n:TR.n,at:g.at||Date.now(),vezes:g.vezes||0})}
 for(const p of PASSOS)try{new Image().src='/dito/m/'+p.cara+'.webp'}catch(e){} // as caras chegam antes do passo delas
 clearInterval(TR.tick);TR.tick=setInterval(()=>{if(TR.on&&!TR.trans)mede()},160);
 requestAnimationFrame(()=>{if(!TR.on||!R)return;R.r.classList.add('on');mostra(TR.n).catch(falha)});
 return true}
function sai(st,mudo){if(!TR.on)return;const r=R&&R.r,auto=TR.auto,de=TR.de,deAba=TR.deAba;
 TR.on=false;TR.rodada++;TR.trans=false;TR.aberto=false;clearInterval(TR.tick);cancelAnimationFrame(TR.raf);
 if(r){r.dataset.fim='1';r.classList.remove('foco','cartao','on');cancelAnimationFrame(TR.luzRaf)}
 const g=le();if(auto||!g||g.st!=='feito')poe({v:1,st,at:Date.now()});guarda(st);
 /* quem termina cai no Início, com o próximo passo na frente; quem pula volta pra onde estava */
 try{if(st==='feito'||de!=='perfil'){vira(st==='feito'?'inicio':deAba);if(sh.classList.contains('on'))closeSheet()}
  else if(!naFrente())menuSheet()}catch(e){console.warn('tour',e)}
 setTimeout(()=>{if(r)r.remove();if(R&&R.r===r)R=null;try{if(typeof cqPump==='function')cqPump()}catch(e){}
  if(!mudo)try{toast(st==='feito'?'Pra rever o tour: Meu perfil':'Beleza. O tour fica em Meu perfil')}catch(e){}
  /* um respiro antes do convite do cofre: a pessoa vê o app e o aviso primeiro. A marca escondida segura o convite por uns 3 s */
  if(!TR.on&&!document.getElementById('tour')){const m=marca();setTimeout(()=>{if(!TR.on&&!naFila()&&m.isConnected&&m.hidden)m.remove()},2800)}},calm()?90:200)}

/* teclado e o voltar do Android (web/aparelho.js manda um Esc pra toda camada aberta): Esc pula, seta anda */
addEventListener('keydown',e=>{if(!TR.on||!R||q('.gw-ov'))return;e.stopImmediatePropagation(); // com o cadeado do cofre por cima, o teclado é dele
 if(!/^(Shift|Control|Alt|Meta)$/.test(e.key))R.r.classList.add('tecla'); // o anel de foco só aparece pra quem usa teclado
 if(e.key==='Escape'){e.preventDefault();sai('pulou');return}
 if(e.key==='ArrowRight'){e.preventDefault();avanca();return}
 if(e.key==='Tab'){e.preventDefault();const l=R.c.classList.contains('fim')?[R.go]:[R.x,R.go],i=l.indexOf(document.activeElement);try{l[(i+(e.shiftKey?-1:1)+l.length)%l.length].focus({preventScroll:true})}catch(x){}}},true);
{let rz=0;addEventListener('resize',()=>{if(!TR.on)return;clearTimeout(rz);rz=setTimeout(()=>{if(TR.on&&!TR.trans)mostra(TR.n,true).catch(falha)},180)})}

/* ---------- começar sozinho, depois do primeiro acesso ---------- */
function parado(){try{if(document.hidden||OB.on)return false;const b=document.body;
 if(b.classList.contains('onb')||b.classList.contains('obrev')||b.classList.contains('cvdon'))return false; // cvdon: o vídeo que ensina a conectar o banco, em tela cheia
 const L=document.getElementById('launch');if(L&&!L.classList.contains('off'))return false;
 if(sh.classList.contains('on'))return false;
 if(q('.gw-ov,.ds-abre,#nvv:not([hidden]),#vDitoF,#t3:not([hidden]),#cqv:not([hidden])'))return false;
 if(typeof CQ==='object'&&CQ&&(CQ.busy||(CQ.q&&CQ.q.length)))return false; // troféu na tela ou na fila: ele primeiro, o tour depois
 if(typeof DITO==='object'&&DITO&&DITO.busy)return false;
 const a=document.activeElement;if(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))return false;
 return !!S.settingsFresh&&!!sett().perfil}catch(e){return false}}
let VG=0;
/* espera o app parar (a pessoa fechou o "Seu perfil" que abre no fim das perguntas) e começa */
function vigia(antes){clearInterval(VG);const t0=Date.now();let ok=0,n=0;
 VG=setInterval(()=>{if(TR.on){clearInterval(VG);return}
  if(!naFila()||++n>3000){clearInterval(VG);desmarca();return} // uns vinte minutos esperando: fica pra próxima abertura
  if(!sabe()||Date.now()-t0<antes)return;
  if(!ligado()){clearInterval(VG);try{localStorage.removeItem(CH)}catch(e){}desmarca();return} // não é pra esta conta: sai da fila sem deixar rastro
  ok=parado()?ok+1:0;if(ok<3)return;
  clearInterval(VG);const o=le();if(!abre({auto:true,n:o&&o.st==='andando'?o.n:0}))desmarca()},400)}
function agenda(){if(TR.on||!liga()||jaViu()||naFila())return false;if(sabe()&&!ligado())return false;
 poe({v:1,st:'pendente',n:0,at:Date.now(),vezes:0});marca();vigia(2600);return true} // 2,6 s: o "Seu perfil" do fim das perguntas abre aos 1,5 s
/* só o primeiro acesso de verdade chama o tour. Quem já tinha perfil e refez as perguntas não é interrompido: acha em Meu perfil */
{const f0=obFinish;obFinish=async function(){let tinha=true;try{tinha=!!sett().perfil}catch(e){}
 const r=await f0.apply(this,arguments);try{if(!OB.on&&!tinha)agenda()}catch(e){console.warn('tour',e)}return r}}
/* o app fechou com o tour na fila ou no meio: retoma na próxima abertura. Três aberturas ou sete dias, e ele desiste */
function retoma(){const o=le();if(!o||!naFila()||!liga())return;
 if((o.vezes||0)>=3||Date.now()-(o.at||0)>7*DIA){poe({v:1,st:'pulou',at:Date.now()});return}
 poe({...o,vezes:(o.vezes||0)+1});marca();vigia(1500)}
setTimeout(retoma,0);

/* enquanto o tour roda, os troféus esperam na fila (nada se perde: ela anda quando ele fecha) */
if(typeof cqPump==='function'&&typeof CQ==='object'&&CQ){const p0=cqPump;cqPump=function(){if(TR.on&&!CQ.busy&&CQ.q&&CQ.q.length){clearTimeout(CQ.wt);CQ.wt=setTimeout(cqPump,900);return}return p0.apply(this,arguments)}}

/* ---------- a linha em Meu perfil, pra rever quando quiser ---------- */
function poeLinha(){if(!ligado()||!naFrente()||q('[data-tour]',sb))return;
 const h=row('data-tour','help','Tour pelo app',PRA_TODOS?'Um minuto, cinco toques':'Em teste: só você vê por enquanto','','var(--v-act)');
 const nv=q('.nvlinha',sb),sig=q('.vsig',sb);
 if(nv)nv.insertAdjacentHTML('afterbegin',h);else if(sig)sig.insertAdjacentHTML('beforebegin','<div class="vpanel tourlinha" style="margin-top:12px">'+h+'</div>')}
{const m0=menuSheet;menuSheet=function(){const r=m0.apply(this,arguments);try{poeLinha()}catch(e){console.warn('tour',e)}return r}}
document.addEventListener('click',e=>{const t=e.target&&e.target.closest&&e.target.closest('[data-tour]');if(!t)return;e.preventDefault();abre()});

window.TOUR={abre:()=>abre(),ligado}; // o atalho da lista de Novidades (web/novidades.js)
if(window.GWdev)setTimeout(()=>{if(window.GWdev)window.GWdev.tour={abre:o=>abre(o),sai:st=>sai(st||'pulou'),avanca,agenda,retoma,parado,ligado,
 forca:v=>{FORCA=v},passos:PASSOS.map(p=>p.k),guardado:le,zera:()=>{try{localStorage.removeItem(CH)}catch(e){}desmarca()},
 estado:()=>({on:TR.on,n:TR.n,trans:TR.trans,aberto:TR.aberto,foco:TR.aberto&&TR.temFuro,furo:TR.furo,cima:!!(R&&R.c.classList.contains('cima')),lugar:TR.esc?TR.esc.lugar:'',titulo:R?R.t.textContent:'',texto:R?R.p.textContent:''})}},0);
})();
