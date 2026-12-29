/* ================= DESATOU · a casa =================
   O Início responde três coisas: quanto eu tenho, quanto dá pra gastar hoje e qual é o próximo passo. Embaixo fica o
   motivo de tudo isso: um sonho, o primeiro da fila. O que saiu daqui continua no app, a um toque:
     movimentações → toque no saldo (Minha conta) · próximos dias → aba Agenda · os outros sonhos e as conquistas →
     aba Sonhos · score → aba Dívidas e Meu perfil · time fundador → a plaquinha do topo · privacidade → Meu perfil.
   Um assunto por vez: pedido do app (ligar os avisos, a opinião, o presente, a pergunta do cuidado) entra no lugar do
   próximo passo só quando não tem nada urgente. Nunca aparecem dois. */
(function(){const V=window.VIO;if(!V||typeof ditoRecado!=='function')return;
const {VI,B,row,panel,setH,hap,cash,diaMes,PG,P}=V,$=id=>document.getElementById(id);
const tom=()=>{try{return ditoTom()}catch(x){return 'lata'}},fala=o=>o[tom()]||o.lata;
const amanha=()=>{const d=pd(TODAY);d.setDate(d.getDate()+1);return ymd(d)};
const val0=n=>cash(n,true),curto=s=>{const t=String(s||'Conta').trim();return t.length>30?t.slice(0,29).trim()+'…':t};
/* "dia 19" quando é deste mês, "19 nov" quando é de outro */
const noDia=on=>on.slice(0,7)===TODAY.slice(0,7)?'dia '+pd(on).getDate():diaMes(on);
const venceu=on=>{const n=Math.round((pd(TODAY)-pd(on))/864e5);return n===1?'venceu ontem':on.slice(0,7)===TODAY.slice(0,7)?'venceu '+noDia(on):'venceu em '+noDia(on)};
const abre=x=>x.fatura?'data-vpage="saldo"':x.debt?`data-vpg="${esc(x.debt)}" data-on="${esc(x.on)}"`:x.ag?`data-ag="${esc(x.ag)}" data-on="${esc(x.on)}"`:'data-ir="agenda"';

/* ---------- o próximo passo ----------
   Uma coisa só, a que mais pesa agora. A ordem: dinheiro que caiu e ninguém dividiu (é ele que tira a pessoa do Dia Zero, e
   some rápido) · a pergunta do Dia Zero · o Dia Zero · conta atrasada (primeiro casa, luz e o que dá problema, a mesma ordem de "Caiu dinheiro") · fatura e proposta vencendo ·
   o que vence hoje ou amanhã · recado do Dito (teto do mês, cobrança repetida) · o próximo pagamento · tudo em dia. */
function contas(){if(typeof entContas!=='function')return {atr:[],ja:[],prox:null};const l=entContas().l,am=amanha();
 const dt=l.filter(x=>!x.plano);
 return {atr:dt.filter(x=>x.on<TODAY),ja:dt.filter(x=>x.on>=TODAY&&x.on<=am).sort((a,b)=>a.on.localeCompare(b.on)||a.g-b.g),prox:l.filter(x=>x.on>am).sort((a,b)=>a.on.localeCompare(b.on)||a.g-b.g)[0]||null}}
function caiu(){if(V.isFree())return null; // no grátis, o conselho do aviso é do Plus (igual na lista de avisos)
 const d2=Date.now()-2*864e5,a=(S.alerts||[]).filter(x=>x.kind==='in'&&!x.read&&+x.amount>0&&new Date(x.at||0)>d2).sort((x,y)=>(y.at||0)-(x.at||0))[0];if(!a)return null;const v=val0(a.amount);
 return {k:'entrada',passo:1,urg:1,txt:fala({lata:`Caíram ${v}. Antes de gastar, divide.`,firme:`Caíram ${v}. Vamos dividir antes de gastar?`,calmo:`Caíram ${v}. Com calma: vamos ver pra onde vai.`,pistola:`Caíram ${v}. Nem pensa em torrar, porra. Divide primeiro.`}),bt:`data-asplit="${esc(a.id)}"`,cta:'Dividir agora'}}
function atrasada(c){const x=c.atr[0],n=c.atr.length-1,nm=curto(x.nome),q=venceu(x.on),v=val0(x.v),casa=x.g===0;
 const mais=n>0?` ${n===1?'Tem mais uma atrasada':`Tem mais ${n} atrasadas`} depois dela.`:'';
 return {k:'vence',passo:1,urg:1,txt:fala({lata:`${nm} ${q}: ${v}. ${casa?'Paga essa antes de tudo.':'Resolve essa primeiro.'}`,firme:`${nm} ${q}: ${v}. ${casa?'Essa vem antes de tudo.':'Vamos começar por ela?'}`,calmo:`${nm} ${q}: ${v}. Uma de cada vez: começa por ela.`,pistola:`${nm} ${q}, porra: ${v}. ${casa?'Essa vem antes de tudo.':'Resolve essa primeiro.'}`})+mais,bt:abre(x),cta:'Ver o pagamento'}}
function vencendo(c){const x=c.ja[0],h=x.on===TODAY,nm=curto(x.nome),v=val0(x.v),n=c.ja.length-1,mais=n>0?` E tem mais ${n===1?'uma':n} até amanhã.`:'';
 return {k:'vence',passo:1,urg:1,txt:fala({lata:`${nm} vence ${h?'hoje':'amanhã'}: ${v}. ${h?'Paga e risca da lista.':'Deixa separado hoje.'}`,firme:`${nm} vence ${h?'hoje':'amanhã'}: ${v}. ${h?'Bora pagar?':'Dá pra separar hoje?'}`,calmo:`${nm} vence ${h?'hoje':'amanhã'}: ${v}. ${h?'Paga quando puder parar um minuto.':'Se der, já deixa separado.'}`,pistola:`${nm} vence ${h?'hoje':'amanhã'}, porra: ${v}. ${h?'Paga logo.':'Separa hoje.'}`})+mais,bt:abre(x),cta:'Ver o pagamento'}}
function proximo(c){const x=c.prox,nm=curto(x.nome),v=val0(x.v),q=(x.plano?'até ':'')+(x.on.slice(0,7)===TODAY.slice(0,7)?noDia(x.on):diaMes(x.on));
 return {k:'ok',passo:1,txt:fala({lata:`Nada vencendo agora. O próximo é ${nm}: ${v}, ${q}.`,firme:`Tudo certo por hoje. O próximo é ${nm}: ${v}, ${q}.`,calmo:`Pode respirar. O próximo é ${nm}: ${v}, ${q}.`,pistola:`Tá em dia, caralho. O próximo é ${nm}: ${v}, ${q}.`}),bt:abre(x),cta:'Ver o pagamento'}}
function emDia(r){const d=(S.dreams||[]).filter(x=>!x.done).sort(dOrd)[0],vazio=S.loaded.debts&&S.loaded.agenda&&!S.debts.length&&!S.agenda.length;
 if(vazio)return {k:'oi',passo:1,txt:fala({lata:'Me conta a próxima conta que vence. Eu guardo a data e te aviso.',firme:'Vamos começar? Anota a próxima conta que vence e eu te aviso.',calmo:'Sem pressa. Anota a próxima conta que vence, e eu lembro pra você.',pistola:'Bora: anota a próxima conta que vence, que eu te cobro.'}),bt:'data-act="ag"',cta:'Anotar uma conta'};
 return {k:r&&r.k==='noite'?'noite':'boa',passo:1,txt:r&&r.k==='noite'?r.txt:fala({lata:'Nada pra pagar nos próximos dias.',firme:'Nada pra pagar nos próximos dias. Bom trabalho.',calmo:'Nada pra pagar nos próximos dias. Pode respirar.',pistola:'Nada pra pagar nos próximos dias, porra. É isso.'}),...(d?{bt:'data-ir="sonhos"',cta:'Ver meu sonho'}:{bt:'data-dnew',cta:'Pôr um sonho'})}}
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

/* ---------- um assunto por vez ---------- */
/* sem nada urgente, o pedido entra no lugar do próximo passo. Com urgência, ele espera embaixo do sonho (senão, quem vive com
   conta atrasada nunca ia ver o pedido de ligar os avisos). Enquanto o banco carrega, nenhum aparece: assim nada pula */
const cheio=id=>{const e=$(id);return !!(e&&e.firstElementChild)},PEDE=['vCui','vAvs','vFund','vOpi'];
function vez(){const u=$('vDito');if(!u)return;const art=u.querySelector('.vdito'),esp=!!(art&&art.classList.contains('vsk')),urg=!!(art&&art.classList.contains('urg')),pede=esp?'':PEDE.find(cheio)||'';
 for(const id of PEDE){const e=$(id);if(!e)continue;if(e.hidden!==(id!==pede))e.hidden=id!==pede;e.classList.toggle('baixo',urg&&id===pede)}
 const some=!!pede&&!urg;if(u.hidden!==some)u.hidden=some}
for(const id of [...PEDE,'vDito']){const e=$(id);if(e)new MutationObserver(vez).observe(e,{childList:true})}
vez();

/* ---------- o sonho no Início: só o primeiro da fila ---------- */
function faixa(){const box=$('vSonhoI');if(!box)return;if(!S.loaded.dreams){setH(box,'<span class="vsi vsk" aria-hidden="true"></span>');return}
 const d=S.dreams.filter(x=>!x.done).sort(dOrd)[0];
 if(!d){setH(box,`<button type="button" class="vdream add" data-dnew><span class="vdi">${VI('flag',22)}</span><span class="vdt"><span class="nm">Seu primeiro sonho</span><small>O que você quer realizar?</small></span>${VI('plus',22)}</button>`);return}
 const src=dImg(d),ct=+d.cost||0,sv=+d.saved||0,p=ct?Math.min(100,sv/ct*100):0,pt=ct&&!HIDE?Math.round(p)+'%':'';
 if(setH(box,`<button type="button" class="vsi${src?' vph':''}" data-ir="sonhos" aria-label="${esc(`Seu sonho: ${d.name}${pt?', '+pt+' guardado':''}. Abrir Sonhos`)}">${src?`<img class="vph" src="${esc(src)}" alt="">`:''}<span class="vsi-l"><span class="vsi-t"><small>Seu sonho</small><strong>${esc(d.name)}</strong></span>${pt?`<b>${pt}</b>`:''}${VI('next',18)}</span>${ct?V.track(p):''}</button>`))V.V.fill(box)}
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

window.CASA={contas,vez,passo:s=>ditoRecado(s)};if(window.GWdev)window.GWdev.casa=window.CASA;
})();
