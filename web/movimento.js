/* ================= DESATOU · Movimento do símbolo (V4) =================
   Abertura pelo "d": a tela de lançamento é só o roxo #34116C; quando a primeira tela da sessão
   está montada (entrar, primeiro acesso ou Início), o "d" se desenha e abre pra ela. Uma vez por
   inicialização (recarregar na mesma sessão não repete). Os dados carregam em paralelo.
   Atualização no Início: o "d" acompanha o dedo; depois do limite, uma única atualização real
   (dados do app e banco), com sucesso ou falha. Recursos em public/movimento (desatou.js + 3 WebP).
   Sem os recursos ou com Reduzir Movimento: abre direto e o Início usa o símbolo parado. */
(function(){
const M=window.Desatou,GW=window.claude&&claude.web;
const reduz=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const RC=['/movimento/desatou-quadros.webp','/movimento/desatou-curva.webp','/movimento/desatou-passagem.webp'];
const ASSETS=M&&GW?M.load(...RC).catch(e=>{console.warn('movimento',e);return null}):Promise.resolve(null);
const espera=(p,ms)=>Promise.race([p,new Promise(r=>setTimeout(()=>r(null),ms))]);
let aberto=false,abrindo=null;
try{aberto=sessionStorage.getItem('ds-aberto')==='1'}catch(x){}
function some(){const L=document.getElementById('launch');if(!L||L.classList.contains('off'))return;L.style.transition='none';L.classList.add('off')}

/* ---------- abertura pelo "d" ---------- */
/* a tela que aparece tem a entrada dela (web/casa.js): espera é quanto falta pro "d" abrir */
const entrada=espera=>{try{if(window.CASA)CASA.abre(espera)}catch(x){console.warn('entrada',x)}};
async function abre(){
 if(aberto||!M||!GW||reduz()){aberto=true;some();entrada(0);return}
 aberto=true;try{sessionStorage.setItem('ds-aberto','1')}catch(x){}
 const a=await espera(ASSETS,1800); // os recursos já vêm carregando desde o começo; sem eles, abre direto
 if(!a){some();entrada(0);return}
 const host=document.createElement('div');host.className='ds-abre';host.setAttribute('aria-hidden','true');document.body.appendChild(host);
 const ctl=new AbortController();abrindo=ctl;
 const fim=M.intro(host,a,{signal:ctl.signal}); // o 1º quadro (roxo + símbolo) sai na hora
 entrada(1720); // o "d" começa a abrir no quadro 103 de 60 por segundo
 /* a camada roxa some por baixo do "d", mas só "desliga" no fim: assim avisos e troféus esperam a abertura acabar */
 const L=document.getElementById('launch');if(L){L.style.transition='none';L.style.visibility='hidden'}
 try{await fim}finally{host.remove();some();if(window.CASA)CASA.adianta();if(abrindo===ctl)abrindo=null}}
if(GW&&typeof launchDone==='function'){
 // a tela de lançamento fica até a primeira tela estar montada; aí o "d" abre pra ela
 launchDone=function(){if(launched)return;launched=true;const need=obNeeded();
  setTimeout(()=>{if(need&&obNeeded())obStart(false);requestAnimationFrame(()=>abre())},need?120:0)};
 // sem conta neste aparelho: a primeira tela é a de entrar
 if(!GW.token()){const vez=(n)=>{if(document.querySelector('.gw-ov'))requestAnimationFrame(()=>abre());else if(n<40)setTimeout(()=>vez(n+1),50);else some()};vez(0)}
}

/* ---------- puxar pra atualizar o Início ---------- */
/* espera o banco terminar de ler (inclui a segunda tentativa automática) */
const aguarda=()=>new Promise(r=>{let n=0;const t=setInterval(()=>{const b=S.bank||{};if(!(['loading','idle'].includes(b.status)||b.tenta)||++n>250){clearInterval(t);r()}},100)});
/* só puxa quando o dedo começa no próprio Início (não num aviso, comemoração ou página por cima) */
let livre=true,puxaRef=null;const marca=e=>{
 /* decide uma vez, no começo do gesto: o Início pode redesenhar no meio e o elemento tocado sair da página */
 if(!puxaRef||puxaRef.state==='idle'){const t=e.target,app=document.querySelector('.app');livre=!t||t===document.body||t===document.documentElement||(!!app&&app.contains(t)&&!t.closest('#sheet'))}
 /* a ancoragem de rolagem do navegador às vezes deixa o Início 1–3 px pra baixo; aí o primeiro puxão não pegava */
 const sc=document.scrollingElement||document.documentElement;if(document.body.dataset.tab==='inicio'&&sc.scrollTop>0&&sc.scrollTop<4)sc.scrollTop=0};
document.addEventListener('touchstart',marca,{capture:true,passive:true});document.addEventListener('mousedown',marca,{capture:true,passive:true});
async function atualiza(){ const temBanco=typeof loadBank==='function'&&S.bank&&!['off','noconn'].includes(S.bank.status);
 await Promise.all([GW.refresh(),temBanco?(S.bank.status==='loading'?aguarda():loadBank().then(aguarda)):null]);
 if(!temBanco)return;
 const b=S.bank;
 /* o "d" só diz "Atualizado" se o banco respondeu de verdade */
 if(b.status!=='ok'||b.velho)throw Object.assign(new Error('banco'),{code:b.code||'banco'});
 if(b.warn)setTimeout(()=>toast(b.warn),450)}
ASSETS.then(a=>{const app=document.querySelector('.app'),sh=document.getElementById('sheet');if(!a||!GW||!app)return;
 const host=document.createElement('div');host.className='ds-puxa';document.body.appendChild(host);
 /* o "d" aparece abaixo da barra de status / ilha (área segura de cima) */
 const topo=document.createElement('div');topo.className='ds-topo';topo.setAttribute('aria-hidden','true');document.body.appendChild(topo);
 const puxa=puxaRef=M.pull({host,scroll:document.scrollingElement||document.documentElement,content:app,assets:a,
  enabled:()=>livre&&document.body.dataset.tab==='inicio'&&!document.body.classList.contains('onb')&&!(sh&&sh.classList.contains('on'))&&!abrindo&&!document.hidden&&!!GW.token(),
  refresh:atualiza,inset:()=>topo.offsetHeight,
  onError:e=>toast(e&&e.code==='needs_reauth'?'A conexão com o banco expirou. Reconecte no Pluggy Passport.':e&&e.message==='banco'?'O banco não respondeu agora. Tenta de novo daqui a pouco.':'Não deu pra atualizar agora. Tenta de novo.')});
 // pra quem não arrasta (leitor de tela, teclado)
 const b=document.createElement('button');b.type='button';b.id='dsAtualizar';b.className='ds-sr';b.textContent='Atualizar o Início';
 b.onclick=()=>{livre=true;puxa.trigger()};document.body.prepend(b);
 // saiu do Início: cancela o efeito
 new MutationObserver(()=>{if(document.body.dataset.tab!=='inicio'&&puxa.state!=='idle')puxa.cancel()}).observe(document.body,{attributes:true,attributeFilter:['data-tab']});
 if(window.GWdev)window.GWdev.mov={puxa,atualiza,get abrindo(){return !!abrindo},get aberto(){return aberto}};
});
})();
