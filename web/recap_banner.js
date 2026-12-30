/* ================= DESATOU · a faixa do recap, em cima de tudo no Início =================
   Do dia 28 de dezembro ao fim de janeiro (a mesma janela do recap do ano, RANO.qual), é a primeira coisa do app. Depois some sozinha.
   Fica até o último dia, mesmo pra quem já viu: aí ela chama pra postar. Enquanto está no ar, o Dito não repete o convite do ano no cartão dele.
   Nos testes (127.0.0.1), só aparece com localStorage 'desatou-banner-teste' = '1'. */
(function(){const V=window.VIO,R=window.RECAP,A=window.RANO;if(!V||!R||!A)return;
const {VI,hap,PG}=V,TESTE=/^(127\.0\.0\.1|localhost)$/.test(location.hostname);
const liga=()=>{if(!TESTE)return true;try{return localStorage.getItem('desatou-banner-teste')==='1'}catch(e){return false}},on=()=>liga()&&!!A.qual();
const casa=document.querySelector('#vTopI');if(!casa)return;const el=document.createElement('div');el.id='vRcb';el.hidden=true;casa.parentNode.insertBefore(el,casa);
/* pronto: o app já tem o ano. visto: a pessoa já assistiu. gera: falta mandar os extratos. '': ainda lendo o banco, então não promete nada */
function estado(){const y=A.qual(),b=S.bank.status;if(R.anos().includes(y))return A.tem(y)&&!S.histOk?'':R.visto('ano:'+y)?'visto':'pronto';return b==='loading'||!b||b==='ok'&&S.bank.fonte==='pluggy'&&!S.histOk?'':'gera'}
const DIZ={pronto:'Ver o meu recap',visto:'Postar o meu recap',gera:'Gerar o meu recap','':'Bora ver o seu?'};
function pinta(){const v=on();if(el.hidden===v)el.hidden=!v;if(!v)return;const y=A.qual(),e=estado(),k=y+e;if(el._k===k)return;el._k=k;
 el.innerHTML=`<button type="button" class="rcb" data-rcb><img src="/marca/recap-no.webp" alt="" draggable="false"><span class="rcb-t"><b>O filme do seu ${y}</b><span>${DIZ[e]}${VI('arrowRight',17)}</span></span></button>`}
document.addEventListener('click',ev=>{if(!(ev.target.closest&&ev.target.closest('[data-rcb]')))return;ev.preventDefault();ev.stopImmediatePropagation();hap('leve');const y=A.qual(),e=estado();if(e==='gera')PG.gerar({y});else if(e==='visto')A.abre(y,{envia:true});else if(e==='pronto')A.abre(y);else PG.recaps()},true);
for(const [n,f] of [['b',()=>{const o=renderBank;renderBank=function(){const r=o.apply(this,arguments);tenta();return r}}],['a',()=>{const o=renderAlerts;renderAlerts=function(){const r=o.apply(this,arguments);tenta();return r}}]])try{f()}catch(x){console.warn('faixa do recap',n,x)}
function tenta(){try{pinta()}catch(x){console.warn('faixa do recap',x)}}
tenta();window.RCB={on,pinta:tenta,estado};if(window.GWdev)window.GWdev.rcb=window.RCB;
})();
