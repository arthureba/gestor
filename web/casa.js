/* ================= DESATOU · a casa =================
   O Início responde três coisas: quanto eu tenho, quanto dá pra gastar hoje e qual é o próximo passo. Embaixo fica o
   motivo de tudo isso: um sonho, o primeiro da fila. O desenho é o 03-01, com as variações 03-01b, 03-02, 03-03, 03-03b, 03-04,
   03-10, 03-11, 03-13, 03-14, 03-15 e 03-22: em todas, a tela inteira cabe em 390 × 844 sem rolar.
   O que saiu daqui continua no app, a um toque:
     movimentações → toque no saldo · a conta, o cartão e os outros bancos → toque no nome do banco · próximos dias → aba
     Agenda · os outros sonhos e as conquistas → aba Sonhos · score → aba Dívidas e Meu perfil · time fundador → a plaquinha
     do topo · privacidade → Meu perfil.
   Um assunto por vez: pedido do app (ligar os avisos, a opinião, o presente, a pergunta do cuidado) entra no lugar do
   próximo passo só quando não tem nada urgente; com urgência, vira uma faixa embaixo do sonho. Nunca aparecem dois.
   Aqui ficam também a letra da pessoa e as entradas, que o Início divide com a aba Sonhos (web/sonhos.js). */
(function(){const V=window.VIO;if(!V||typeof ditoRecado!=='function')return;
const {VI,B,row,panel,setH,hap,cash,diaMes,PG,P,calm,E_VEM}=V,$=id=>document.getElementById(id);

/* ---------- a letra da pessoa ----------
   16 é o padrão do iPhone (Ajustes › Tela e Brilho › Tamanho do Texto). Daí pra cima, o texto cresce, e o que não cabe lado
   a lado empilha (.vgr). O px é só pra teste */
let sonda=null,fixa=0;
function letra(px){if(px!=null)fixa=+px||0;const H=document.documentElement,ap=!!(window.CSS&&CSS.supports&&CSS.supports('font','-apple-system-body'));
 if(ap&&!sonda){sonda=document.createElement('span');sonda.setAttribute('aria-hidden','true');sonda.textContent='M';sonda.style.cssText='font:-apple-system-body;position:absolute;left:-99px;top:0;visibility:hidden;pointer-events:none';
  document.body.appendChild(sonda);if(window.ResizeObserver)new ResizeObserver(()=>letra()).observe(sonda)}
 const n=fixa||(ap?parseFloat(getComputedStyle(sonda).fontSize)*16/17:parseFloat(getComputedStyle(H).fontSize)),r=Math.max(16,n||16),w=innerWidth;
 H.style.setProperty('--cr',r.toFixed(2)+'px');H.classList.toggle('vgr',r>18||(r>16.5&&w<371)||w<320)}
letra();addEventListener('resize',()=>letra());

/* ---------- as entradas ----------
   Cada coisa entra uma vez só: sobe 7 e aparece, em 420 ms. A hora de cada entrada fica guardada pelo nome: se a tela for
   redesenhada no meio (chegou um dado), a peça nova continua de onde a antiga estava, em vez de recomeçar ou pular pro fim.
   Só opacidade e transformação, e nada segura o toque. */
const HORA=new Map(),CORRE=new Set(),SOBE=de=>[{opacity:de,transform:'translateY(7px)'},{opacity:1,transform:'none'}],ENCHE=[{transform:'scaleX(0)'},{transform:'none'}],DESCE=[{transform:'scaleY(0)'},{transform:'none'}];
function entra(nome,el,quadros,duration,delay=0){if(!el||calm()||!el.animate)return;const n=performance.now();if(!HORA.has(nome))HORA.set(nome,n+delay);const t=HORA.get(nome);if(n>=t+duration)return;
 try{const a=el.animate(quadros,{duration,delay:t-n,easing:E_VEM,fill:'backwards'}),o={a,nome};CORRE.add(o);a.onfinish=a.oncancel=()=>CORRE.delete(o)}catch(x){}}
/* a abertura pelo "d" acabou antes da hora: o que estava esperando começa já, na mesma ordem */
function adianta(){const n=performance.now(),l=[...CORRE].filter(o=>HORA.get(o.nome)>n);if(!l.length)return;const d=Math.min(...l.map(o=>HORA.get(o.nome)))-n;
 for(const o of l)try{o.a.currentTime=(+o.a.currentTime||0)+d;HORA.set(o.nome,HORA.get(o.nome)-d)}catch(x){}}
/* a primeira vez de cada aba tem a entrada dela (TELA); voltar de um detalhe ou de outra aba não repete */
const TROCA=[{opacity:.28,transform:'translateY(5px)'},{opacity:1,transform:'none'}];
const TELA={},feita=new Set();
function estreia(t,espera=0){if(feita.has(t)||!TELA[t])return false;feita.add(t);if(calm())return false;TELA[t](espera);return true}
/* o app acabou de abrir (web/movimento.js): espera é quanto falta pro "d" deixar a tela aparecer */
function abre(espera){if(document.querySelector('.gw-ov')||document.body.classList.contains('onb'))return;estreia(document.body.dataset.tab||'inicio',espera||0)}
const passou=t=>feita.has(t)&&!(performance.now()<(HORA.get('ini-sonho')||0)+420);
/* saldo e resumo juntos; o próximo passo 55 ms depois; o sonho, 105; a faixa embaixo dele, 155. O topo e o menu ficam parados */
TELA.inicio=espera=>{const de=SOBE(.1);entra('ini-saldo',$('vBankBox'),de,420,espera);entra('ini-duo',$('vDuo'),de,420,espera);
 for(const id of ['vDito',...PEDE,'vCuiL']){const e=$(id);entra('ini-'+id,e,de,420,espera+(id==='vCuiL'||e&&e.classList.contains('baixo')?155:55))}entra('ini-sonho',$('vSonhoI'),de,420,espera+105);entra('ini-plano',$('vPlanBox'),de,420,espera+105);barra()};
/* a barra do sonho cresce da esquerda uma vez, 190 ms depois do saldo; o número já está certo desde o começo */
function barra(){const t0=HORA.get('ini-saldo'),i=$('vSonhoI')&&$('vSonhoI').querySelector('.vsi-p>i');if(t0==null)return;if(V.hide()){HORA.set('ini-barra',-1e9);return}
 if(i)entra('ini-barra',i,ENCHE,700,Math.max(0,t0+190-performance.now()))}

const tom=()=>{try{return ditoTom()}catch(x){return 'lata'}},fala=o=>o[tom()]||o.lata;
const amanha=()=>{const d=pd(TODAY);d.setDate(d.getDate()+1);return ymd(d)};
const cap1=x=>x.charAt(0).toUpperCase()+x.slice(1),curto=s=>{const t=String(s||'Conta').trim();return t.length>30?t.slice(0,29).trim()+'…':t};
/* "dia 19" quando é deste mês, "19 nov" quando é de outro */
const noDia=on=>on.slice(0,7)===TODAY.slice(0,7)?'dia '+pd(on).getDate():diaMes(on);
const venceu=on=>{const n=Math.round((pd(TODAY)-pd(on))/864e5);return n===1?'venceu ontem':on.slice(0,7)===TODAY.slice(0,7)?'venceu '+noDia(on):'venceu em '+noDia(on)};
const vai=x=>x.fatura?'data-vpage="saldo"':x.debt?`data-vpg="${esc(x.debt)}" data-on="${esc(x.on)}"`:x.ag?`data-ag="${esc(x.ag)}" data-on="${esc(x.on)}"`:'data-ir="agenda"';

/* ---------- o próximo passo ----------
   Uma coisa só, a que mais pesa agora. A ordem: dinheiro que caiu e ninguém dividiu (é ele que tira a pessoa do Dia Zero, e
   some rápido) · a pergunta do Dia Zero · o Dia Zero · conta atrasada (primeiro casa, luz e o que dá problema, a mesma ordem de "Caiu dinheiro") · fatura e proposta vencendo ·
   o que vence hoje ou amanhã · recado do Dito (teto do mês, cobrança repetida) · o próximo pagamento · tudo em dia.
   Todo passo sai em linhas (web/dito.js): nome e v, o quê e quanto; q, quando; o, o que o Dito diz. txt é a frase inteira,
   pra saber se mudou */
const passo=o=>({passo:1,...o,txt:[o.nome+(o.v!=null?(o.cola||' · ')+cash(o.v)+'.':''),o.q].concat(o.o||[]).filter(Boolean).join(' ')});
function contas(){if(typeof entContas!=='function')return {atr:[],ja:[],prox:null};const l=entContas().l,am=amanha();
 const dt=l.filter(x=>!x.plano);
 return {atr:dt.filter(x=>x.on<TODAY),ja:dt.filter(x=>x.on>=TODAY&&x.on<=am).sort((a,b)=>a.on.localeCompare(b.on)||a.g-b.g),prox:l.filter(x=>x.on>am).sort((a,b)=>a.on.localeCompare(b.on)||a.g-b.g)[0]||null}}
function caiu(){if(V.isFree())return null; // no grátis, o conselho do aviso é do Plus (igual na lista de avisos)
 const d2=Date.now()-2*864e5,a=(S.alerts||[]).filter(x=>x.kind==='in'&&!x.read&&+x.amount>0&&new Date(x.at||0)>d2).sort((x,y)=>(y.at||0)-(x.at||0))[0];if(!a)return null;
 return passo({k:'entrada',urg:1,nome:'Caíram',cola:' ',fim:'.',v:+a.amount,o:fala({lata:'Antes de gastar, divide.',firme:'Vamos dividir antes de gastar?',calmo:'Com calma: vamos ver pra onde vai.',pistola:'Nem pensa em torrar, porra. Divide primeiro.'}),bt:`data-asplit="${esc(a.id)}"`,cta:'Dividir agora'})}
const palavrao=()=>tom()==='pistola'?', porra':'';
function atrasada(c){const x=c.atr[0],n=c.atr.length-1,casa=x.g===0;
 return passo({k:'vence',urg:1,nome:curto(x.nome),v:x.v,late:1,q:cap1(venceu(x.on))+palavrao()+(n>0?` · mais ${n} ${n===1?'atrasada':'atrasadas'}`:'.'),
  o:fala({lata:casa?'Paga essa antes de tudo.':'Resolve essa primeiro.',firme:casa?'Essa vem antes de tudo.':'Vamos começar por ela?',calmo:'Uma de cada vez: começa por ela.',pistola:casa?'Essa vem antes de tudo.':'Resolve essa primeiro.'}),bt:vai(x),cta:'Ver o pagamento'})}
function vencendo(c){const x=c.ja[0],h=x.on===TODAY,n=c.ja.length-1;
 return passo({k:'vence',urg:1,nome:curto(x.nome),v:x.v,q:`Vence ${h?'hoje':'amanhã'}${palavrao()}`+(n>0?` · mais ${n} até amanhã`:'.'),
  o:fala({lata:h?'Paga e risca da lista.':'Deixa separado hoje.',firme:h?'Bora pagar?':'Dá pra separar hoje?',calmo:h?'Paga quando puder parar um minuto.':'Se der, já deixa separado.',pistola:h?'Paga logo.':'Separa hoje.'}),bt:vai(x),cta:'Ver o pagamento'})}
/* nada atrasado: o que vem depois, sem cor de urgência e com o botão apagado */
function proximo(c){const x=c.prox,q=x.on.slice(0,7)===TODAY.slice(0,7)?noDia(x.on):'dia '+V.dayLong(x.on).replace(/^1 /,'1º ');
 return passo({k:'ok',nome:curto(x.nome),v:x.v,o:[fala({lata:'Nada vencendo agora.',firme:'Tudo certo por hoje.',calmo:'Pode respirar.',pistola:'Tá em dia, caralho.'}),`O próximo é ${x.plano?'até ':''}${q}.`],bt:vai(x),cta:'Ver o pagamento'})}
function emDia(r){const d=(S.dreams||[]).filter(x=>!x.done).sort(dOrd)[0],vazio=S.loaded.debts&&S.loaded.agenda&&!S.debts.length&&!S.agenda.length,frase=(k,l,o)=>{const [a,...z]=fala(l).split('|');return passo({k,nome:a,o:z.join(' '),...o})};
 if(vazio)return frase('ideia',{lata:'Me conta a próxima conta que vence.|Eu guardo a data e te aviso.',firme:'Vamos começar?|Anota a próxima conta que vence e eu te aviso.',calmo:'Sem pressa.|Anota a próxima conta que vence, e eu lembro pra você.',pistola:'Bora!|Anota a próxima conta que vence, que eu te cobro.'},{bt:'data-act="ag"',cta:'Anotar uma conta',curto:1});
 const ir=d?{bt:'data-ir="sonhos"',cta:'Ver meu sonho'}:{bt:'data-dnew',cta:'Pôr um sonho'},n=r&&r.k==='noite'&&/^(.+?[.?!])\s+(.+)$/.exec(r.txt);
 return n?passo({k:'noite',nome:n[1],o:n[2],...ir}):frase('boa',{lata:'Nada pra pagar nos próximos dias.',firme:'Nada pra pagar nos próximos dias.|Bom trabalho.',calmo:'Nada pra pagar nos próximos dias.|Pode respirar.',pistola:'Nada pra pagar nos próximos dias, porra.|É isso.'},ir)}
const rec0=ditoRecado;
/* sem: a pessoa fechou o recado de hoje. Recado some; o que tem que pagar, não */
ditoRecado=function(sem){DITO.sem=!!sem;let r=null;try{r=rec0()}finally{DITO.sem=false}const st=S.bank.status;
 const lendo=['idle','loading'].includes(st)||!S.loaded.debts||!S.loaded.agenda,e=lendo?null:caiu();if(e)return e;
 if(r&&r.ask)return {...r,urg:1};
 if(r&&r.at==='porque')return {...r,urg:1,fica:1};
 if(lendo)return null;
 const c=contas(),prazo=r&&(r.k==='vence');
 if(c.atr.length&&(c.atr[0].g===0||!prazo))return atrasada(c);
 if(prazo)return {...r,urg:1,fica:1};
 if(c.ja.length)return vencendo(c);
 if(r&&r.k!=='noite'&&!sem)return r;
 if(r&&r.k==='noite')return emDia(r);
 return c.prox?proximo(c):emDia(r)};

/* o aviso de dinheiro chega depois da tela, e some quando a pessoa abre: nos dois, o passo se refaz */
{const ra=renderAlerts;renderAlerts=function(){const r=ra.apply(this,arguments);try{ditoHome()}catch(x){console.warn('passo',x)}return r}}

/* ---------- o pedido do app, em duas formas ----------
   Sem nada urgente, ele fica no lugar do próximo passo: um cartão com ícone e um botão (03-03) ou, quando quem pede é o Dito (o.cara),
   o cartão da pergunta, com as duas respostas (03-14). Com urgência em cima, é uma faixa embaixo do sonho (03-03b). As duas vão
   juntas no HTML; quem mostra uma ou a outra é o lugar (.baixo, em vez()).
   o: t e p, o título e a explicação · cta e at, o botão e o que ele aciona · x, o que dispensa · ic e cor, o ícone · cara, o rosto do Dito
   (o arquivo) · sub, a linha de apoio da faixa · folha, um nome: aí a faixa abre a explicação numa folha, em vez de já acionar */
const PDS={};
function pedido(o){if(o.folha)PDS[o.folha]=o;const ic=`<span class="vped-i"${o.cor?` style="color:${o.cor}"`:''}>${VI(o.ic,20)}</span>`,X=B(o.x,VI('close',17),'vdito-x','Agora não');
 const card=o.cara?`<section class="vdito ask curto vped" aria-label="Pedido do Dito"><div class="vdito-row"><span class="vface" aria-hidden="true"><img src="/dito/m/${o.cara}.webp" alt="" decoding="async" draggable="false"></span><div class="vdito-b"><small class="vdito-by">${VI('sparkle',14)}Dito</small><h2 class="vp-n">${o.t}</h2><p class="vp-o">${o.p}</p></div></div><div class="vdito-q">${B(o.at,o.cta,'vdito-a')}${B(o.x,'Agora não','vdito-a')}</div></section>`
  :`<section class="vdito vped ic" aria-label="Pedido do app">${X}<div class="vped-t">${ic}<h2>${o.t}</h2></div><p>${o.p}</p>${o.at?`<div class="vdito-q um">${B(o.at,o.cta,'vdito-a on')}</div>`:''}</section>`;
 return card+`<div class="vpanel vfaixa"><button type="button" class="vfaixa-b" ${o.folha?`data-vfolha="${o.folha}" aria-haspopup="dialog"`:o.at}>${ic}<span class="vfaixa-t"><strong>${o.t}</strong><small>${o.sub||o.cta}</small></span>${VI('next',16)}</button>${X}</div>`}
/* a folha: a explicação inteira, o botão e o X, que volta pra faixa (quem dispensa o pedido é o X da faixa) */
let FL=null,deQuem=null;
function folha(k,de){const o=PDS[k];if(!o)return;if(!FL){FL=document.createElement('dialog');FL.className='vfolha';FL.setAttribute('aria-labelledby','vfolhaT');document.body.appendChild(FL);if(typeof FL.showModal!=='function'){FL.remove();FL=null;if(typeof webPushSheet==='function')webPushSheet();return}
  FL.addEventListener('click',e=>{const r=FL.getBoundingClientRect();if(e.target.closest('[data-vfolhax]')||e.target===FL&&(e.clientY<r.top||e.clientY>r.bottom||e.clientX<r.left||e.clientX>r.right))fechaFolha()});
  FL.addEventListener('cancel',e=>{e.preventDefault();fechaFolha()});FL.addEventListener('keydown',e=>{if(e.key==='Escape')e.stopPropagation()})}
 if(FL.open)return;deQuem=de||null;FL.innerHTML=`${B('data-vfolhax',VI('close',17),'vdito-x','Fechar')}<div class="vped-t"><span class="vped-i"${o.cor?` style="color:${o.cor}"`:''}>${VI(o.ic,20)}</span><h2 id="vfolhaT" tabindex="-1" autofocus>${o.t}</h2></div><p>${o.p}</p>${o.at?`<div class="vdito-q um">${B(o.at,o.cta,'vdito-a on')}</div>`:''}`;
 FL.showModal();hap('leve');if(!calm())try{FL.animate(SOBE(.1),{duration:300,easing:E_VEM})}catch(x){}}
function fechaFolha(){if(!FL||!FL.open||FL._sai)return;const fim=()=>{FL._sai=0;FL.getAnimations().forEach(a=>a.cancel());FL.classList.remove('sai');FL.close();const e=deQuem;deQuem=null;if(e&&e.isConnected&&e.getClientRects().length)try{e.focus({preventScroll:true})}catch(x){}};
 if(calm()){fim();return}FL._sai=1;FL.classList.add('sai');try{FL.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(7px)'}],{duration:150,easing:'ease-out',fill:'forwards'}).finished.then(fim,fim)}catch(x){fim()}}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-vfolha]');if(!t)return;e.preventDefault();e.stopImmediatePropagation();folha(t.dataset.vfolha,t)},true);

/* ---------- um assunto por vez ---------- */
/* sem nada urgente, o pedido entra no lugar do próximo passo. Com urgência, ele espera embaixo do sonho (senão, quem vive com
   conta atrasada nunca ia ver o pedido de ligar os avisos). Enquanto o banco carrega, nenhum aparece: assim nada pula.
   .vfino: tem uma faixa embaixo do sonho; o Início aperta os espaços pra continuar cabendo numa tela */
const cheio=id=>{const e=$(id);return !!(e&&e.firstElementChild)},PEDE=['vCui','vAvs','vFund','vOpi'];
function troca(el){if(!el||calm()||!passou('inicio'))return;const v=el.querySelector('.vdito');if(v)for(const c of v.children)try{c.animate(TROCA,{duration:320,easing:E_VEM})}catch(x){}}
function vez(){const u=$('vDito');if(!u)return;const art=u.querySelector('.vdito'),esp=!!(art&&art.classList.contains('vsk')),urg=!!(art&&art.classList.contains('urg')),pede=esp?'':PEDE.find(cheio)||'';
 for(const id of PEDE){const e=$(id);if(!e)continue;const era=!e.hidden&&e._no,no=id===pede&&!urg;if(e.hidden!==(id!==pede))e.hidden=id!==pede;e.classList.toggle('baixo',urg&&id===pede);e._no=no;if(no&&!era)troca(e)}
 const some=!!pede&&!urg;if(u.hidden!==some){u.hidden=some;if(!some)troca(u)}
 const I=$('v-inicio'),fino=!!(pede&&urg)||cheio('vCuiL');if(I)I.classList.toggle('vfino',fino)}
for(const id of [...PEDE,'vCuiL','vDito']){const e=$(id);if(e)new MutationObserver(vez).observe(e,{childList:true})}
vez();
/* dispensou a faixa, ou o pedido foi atendido: a leitura segue no sonho, que ficou no lugar */
function segue(id){const e=$(id);if(!e||!e.contains(document.activeElement))return;const s=$('vSonhoI')&&$('vSonhoI').querySelector('button'),d=$('vDito').firstElementChild;const p=e.classList.contains('baixo')?s:d;setTimeout(()=>{if(p&&p.isConnected&&!p.closest('[hidden]'))try{p.focus({preventScroll:true})}catch(x){}},0)}

/* ---------- o sonho no Início: só o primeiro da fila, com a foto da pessoa. Abre a página dele ---------- */
function faixa(){const box=$('vSonhoI');if(!box)return;if(!S.loaded.dreams){setH(box,'<span class="vsi vsk" aria-hidden="true"></span>');return}
 const d=S.dreams.filter(x=>!x.done).sort(dOrd)[0],H=V.hide();
 if(!d){setH(box,`<button type="button" class="vdream add" data-dnew><span class="vdi">${VI('sonhos',22)}</span><span class="vdt"><span class="nm">Seu primeiro sonho</span><small>O que você quer realizar?</small></span>${VI('plus',22)}</button>`);return}
 const src=dImg(d),ct=+d.cost||0,sv=+d.saved||0,p=ct?Math.min(100,sv/ct*100):0,pt=ct&&!H?Math.round(p)+'%':'';
 if(setH(box,`<button type="button" class="vsi${src?' vph':''}" data-dream="${esc(d.id)}" aria-label="${esc(`Seu sonho: ${d.name}${pt?', '+pt:''}`)}">${src?`<img class="vph" src="${esc(src)}" alt="" draggable="false">`:''}<span class="vsi-l"><span class="vsi-t"><small>Seu sonho</small><strong>${esc(d.name)}</strong></span>${pt?`<b>${pt}</b>`:''}${VI('next',18)}</span>${ct?`<span class="vsi-p${H?' cob0':''}" aria-hidden="true"><i style="width:${H?0:p.toFixed(2)}%"></i></span>`:''}</button>`))barra()}
{const rd=renderDreams;renderDreams=function(){const r=rd.apply(this,arguments);try{faixa()}catch(x){console.warn('sonho no Início',x)}return r}}

/* ---------- o score, dentro de Dívidas e em Meu perfil ---------- */
const arco=(v,c)=>{const N=17,k=HIDE?-1:Math.round((N-1)*Math.max(0,Math.min(1,v/1000)));let m='';for(let i=0;i<N;i++){const a=(-108+i*216/(N-1))*Math.PI/180,s=Math.sin(a),o=Math.cos(a);m+=`<line x1="${(36+s*33).toFixed(1)}" y1="${(35-o*33).toFixed(1)}" x2="${(36+s*26).toFixed(1)}" y2="${(35-o*26).toFixed(1)}" stroke="${i<=k?c:'#3a3547'}"/>`}
 return `<svg viewBox="0 0 72 52" aria-hidden="true"><g stroke-width="3.6" stroke-linecap="round">${m}</g></svg>`};
function cardScore(){const box=$('vDsc');if(!box||!window.NOME||!NOME.resumo)return;const s=NOME.resumo(),h=V.head('Seu score','data-ir="nome"','Ver');
 if(!s){setH(box,h+panel(row('data-ir="nome"','gauge','Anote o seu score','O número que a Serasa mostra de graça')));return}
 const dl=s.dif&&!HIDE?`<span class="${s.dif>0?'vmint':'vcoral'}">${s.dif>0?'+':'−'}${Math.abs(s.dif)}</span> desde ${esc(diaMes(s.desde))}`:'Serasa Score';
 setH(box,h+`<button type="button" class="vdsc" data-ir="nome" aria-label="${esc(HIDE?'Seu score. Abrir':`Seu score: ${s.v}, faixa ${s.faixa}. Abrir`)}"><span class="vdsc-a">${arco(s.v,s.cor)}<b>${HIDE?'•••':s.v}</b></span><span class="info"><strong>${esc(HIDE?'Valor escondido':s.faixa)}</strong><small>${dl}</small></span>${VI('next',18)}</button>`)}
{const dv=$('vDebts');if(dv){const e=document.createElement('div');e.id='vDsc';dv.after(e)}}
{const rd=renderDebts;renderDebts=function(){const r=rd.apply(this,arguments);try{cardScore()}catch(x){console.warn('score em Dívidas',x)}return r}}
/* em Meu perfil: score e, em cima, os sonhos levam pra aba */
{const m0=menuSheet;menuSheet=function(){const r=m0.apply(this,arguments);try{const a=V.sb.querySelector('[data-vpage="plano"].vrow');
  if(a&&window.NOME&&NOME.resumo&&!V.sb.querySelector('[data-ir="nome"]')){const s=NOME.resumo();a.insertAdjacentHTML('afterend',row('data-ir="nome"','gauge','Seu score',s?(HIDE?'••••':`${s.v} · ${esc(s.faixa)}`):'Anote o da Serasa'))}}catch(x){console.warn('score no perfil',x)}return r}}

window.CASA={contas,vez,pedido,folha,fechaFolha,segue,TROCA,passo:s=>ditoRecado(s),letra,entra,SOBE,ENCHE,DESCE,TELA,estreia,abre,adianta,passou,ja:n=>HORA.set(n,-1e9),vista:t=>feita.add(t)};if(window.GWdev)window.GWdev.casa=window.CASA;
})();
