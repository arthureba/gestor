/* ================= TIME FUNDADOR DA DESATOU =================
   Quem entrou pelo convite da conta principal e faz as 6 etapas até 31 de janeiro de 2027 entra pro time fundador:
   1 ano de Plus e 3 convites. Quem entra por um desses convites ganha 6 meses de Plus. O Plus ainda não é cobrado,
   então os meses começam a contar no lançamento. Quem decide e guarda é o servidor (GET /api/fundador). */
(()=>{
if(typeof GW==='undefined'||!GW||!window.VIO)return;
const {VI,B,panel,head,icon,row,setH,hap,PG,V_page}=VIO;
const F={r:null,at:0,p:null,cq:false};
const TROFEU='/marca/trofeus/d-ouro.webp',TROFEU_P='/marca/trofeus/d-ouro-p.webp';
const ETAPA={
 inst:['Instalar o app','Na Tela de Início do iPhone ou o app da Desatou'],
 perfil:['Responder as perguntas de entrada','Pro Dito entender o seu momento'],
 banco:['Conectar o banco ou mandar o extrato','Pra ver o seu dinheiro de verdade'],
 avisos:['Ligar as notificações','Pra saber quando entra ou sai dinheiro, sem abrir o app'],
 cofre:['Trancar seus dados no cofre','Pra ninguém ler, nem quem faz o app'],
 dias:['Usar o app em 7 dias','Um pouquinho por dia já conta']};
const SP={timeZone:'America/Sao_Paulo'};
const dataLonga=t=>new Date(t).toLocaleDateString('pt-BR',{day:'numeric',month:'long',...SP});
const dataCurta=t=>new Date(t).toLocaleDateString('pt-BR',{day:'numeric',month:'short',year:'numeric',...SP}).replace(/\./g,'').replace(/ de /g,' ');
const faltam=()=>{if(!F.r)return 0;const d=Math.ceil((F.r.prazo-Date.now())/864e5);return Math.max(0,d)};
const feitas=()=>F.r&&F.r.etapas?F.r.etapas.filter(e=>e.ok).length:0;
const plusTxt=pl=>!pl||pl.tipo!=='plus'?'':pl.dona?'Plus da conta principal':pl.garantido?`${pl.meses===12?'1 ano':pl.meses+' meses'} de Plus garantido`:'Plus até '+dataCurta(pl.ate);
const plusSub=pl=>pl&&pl.garantido?'Começa a contar quando o Plus passar a ser cobrado. No beta, tudo já está liberado.':pl&&pl.ate?'Depois volta pro grátis, sem cobrança automática.':'';

/* ---------- servidor ---------- */
async function carrega(forca){
 if(!(window.claude&&window.claude.authed&&window.claude.authed()))return F.r;
 if(!forca&&F.r&&Date.now()-F.at<60000)return F.r;
 if(F.p)return F.p;
 F.p=GW.api('fundador').then(r=>{const antes=F.r&&F.r.status;F.r=r;F.at=Date.now();poeTrofeu();desenha();
  if(antes&&antes!==r.status||r.agora)try{renderAll()}catch{}
  return r}).catch(()=>F.r).finally(()=>{F.p=null});
 return F.p}
/* troféu de ouro do time fundador: só pra quem está no programa (a comemoração é a do ouro, em tela cheia) */
function poeTrofeu(){const st=F.r&&F.r.status;if(F.cq||typeof CQD==='undefined'||(st!=='candidato'&&st!=='fundador'))return;F.cq=true;
 if(CQD.some(d=>d.id==='fundador'))return;
 CQD.push({id:'fundador',f:'fundador',n:'Time fundador',m:()=>F.r?{v:F.r.status==='fundador'?1:0}:null,L:[
  {v:1,t:'o',n:'Time fundador',d:'Fez as 6 etapas do beta até 31 de janeiro. Ganhou 1 ano de Plus e 3 convites pros amigos.'}]})}

/* ---------- Início ---------- */
const ESC='desatou-presente-visto';
function cartao(){const r=F.r;if(!r)return '';
 if(r.status==='candidato'){const n=feitas(),d=faltam();
  return `<button type="button" class="vcard vfund" data-vfund><img class="vfund-d" src="${TROFEU_P}" alt=""><span class="info"><strong>Entre pro time fundador</strong><small>${n} de 6 etapas · ${d===1?'falta 1 dia':d===0?'último dia':'faltam '+d+' dias'}</small><span class="vfund-bar" aria-hidden="true"><i style="width:${(n/6*100).toFixed(1)}%"></i></span></span>${VI('next',18)}</button>`}
 if(r.status==='fundador'){const c=(r.convites||[]),livres=r.convitesMax-c.filter(x=>x.usado).length;if(livres<=0)return '';
  return `<button type="button" class="vcard vfund ok" data-vfund><img class="vfund-d" src="${TROFEU_P}" alt=""><span class="info"><strong>Você é do time fundador</strong><small>${livres===1?'1 convite':livres+' convites'} pra dar. Cada amigo ganha 6 meses de Plus.</small></span>${VI('next',18)}</button>`}
 if(r.status==='convidado'){let v='';try{v=localStorage.getItem(ESC)}catch{}if(v)return '';
  return `<div class="vcard vfund ok vfund-pr"><button type="button" class="vfund-x" data-vfundx aria-label="Fechar">${VI('close',16)}</button><button type="button" class="vfund-in" data-vfund>${icon('gift','var(--v-act)')}<span class="info"><strong>Você ganhou 6 meses de Plus</strong><small>Presente de quem te convidou, que é do time fundador da Desatou.</small></span>${VI('next',18)}</button></div>`}
 return ''}
function desenha(){const el=document.getElementById('vFund');if(el)setH(el,cartao())}

/* ---------- linha em Meu perfil ---------- */
function linha(){const r=F.r;if(!r)return '';
 if(r.status==='candidato')return row('data-vfund','trophy','Time fundador',`${feitas()} de 6 etapas · até 31 de janeiro`,'','#ffd98a');
 if(r.status==='fundador')return row('data-vfund','trophy','Time fundador','Você é do time. Convide até 3 amigos.','','#ffd98a');
 if(r.status==='convidado')return row('data-vfund','gift','Seu presente','6 meses de Plus','','var(--v-act)');
 if(r.status==='encerrado')return row('data-vfund','trophy','Time fundador','O prazo acabou em 31 de janeiro','','var(--v-dim)');
 return ''}

/* ---------- página ---------- */
const info=(ic,col,t,sub)=>`<div class="vrow vinfo">${icon(ic,col)}<span class="info"><strong>${t}</strong>${sub?`<small>${sub}</small>`:''}</span></div>`;
const premio=()=>panel(info('gift','var(--v-act)','1 ano de Plus','Começa a contar quando o Plus passar a ser cobrado')
 +info('user','var(--v-mint)','3 convites pros seus amigos','Cada um ganha 6 meses de Plus. Só o time fundador convida.')
 +info('trophy','#ffd98a','Troféu Time fundador','De ouro, na sua coleção'));
function etapas(){const r=F.r;return panel(r.etapas.map(e=>{const [t,s]=ETAPA[e.id]||[e.id,''];
 const sub=e.id==='dias'?`${e.n} de ${e.de} dias${e.ok?'':' · conta um por dia'}`:s;
 return e.ok?`<div class="vrow vinfo vfund-e ok">${icon('check','var(--v-mint)')}<span class="info"><strong>${t}</strong><small>${sub}</small></span><span class="val">Feito</span></div>`
  :e.id==='dias'?`<div class="vrow vinfo vfund-e">${icon('clock','var(--v-dim)')}<span class="info"><strong>${t}</strong><small>${sub}</small></span><span class="vfund-n" aria-hidden="true">${[...Array(e.de)].map((_,i)=>`<i${i<e.n?' class="on"':''}></i>`).join('')}</span></div>`
  :row(`data-vetapa="${e.id}"`,'clock',t,sub,'Fazer','var(--v-dim)')}).join(''))}
function convites(){const r=F.r,c=r.convites||[],sl=[];
 for(let i=0;i<r.convitesMax;i++){const x=c[i];
  if(!x){sl.push(B('data-vfnovo',`${icon('plus','var(--v-act)')}<span class="info"><strong>Criar convite ${i+1}</strong><small>Um código pra uma pessoa</small></span>${VI('next',16)}`,'vrow'));continue}
  sl.push(`<div class="vrow vinfo vfund-c${x.usado?' ok':''}">${icon(x.usado?'check':'gift',x.usado?'var(--v-mint)':'var(--v-act)')}<span class="info"><strong class="vfund-code">${esc(x.code)}</strong><small>${x.usado?'Usado em '+dataLonga(x.usado):'Ainda não usado'}</small></span>${x.usado?'':B(`data-vfshare="${esc(x.code)}"`,'Mandar','vbtn s vfund-m')}</div>`)}
 return panel(sl.join(''))}
PG.fundador=async function(){
 const abre=()=>{const r=F.r;
  if(!r){V_page('fundador','Time fundador',`<p class="vempty" role="status">Não deu pra carregar agora. Confere a internet e tenta de novo.</p>`);return}
  const topo=(t,p)=>`<div class="vfund-h"><img src="${TROFEU}" alt="" width="132" height="132"><h1 class="vt">${t}</h1><p class="vlead">${p}</p></div>`;
  let h='';
  if(r.status==='candidato'){const d=faltam();
   h=topo('Entre pro time fundador','Faça as 6 etapas até 31 de janeiro. Quem completa ganha:')+premio()
    +head(`Suas etapas · ${feitas()} de 6`)+etapas()
    +`<p class="vfine vfund-f">${d===0?'Hoje é o último dia.':d===1?'Falta 1 dia.':`Faltam ${d} dias.`} O prazo vai até 31 de janeiro, às 23h59. No beta, tudo já está liberado pra todo mundo; o ano de Plus vale a partir do lançamento.</p>`}
  else if(r.status==='fundador'){
   h=topo('Você é do time fundador',`Desde ${dataLonga(r.fundEm)}. Obrigado por testar a Desatou desde o começo.`)
    +panel(info('gift','var(--v-act)',plusTxt(r.plano)||'1 ano de Plus garantido',plusSub(r.plano)))
    +head('Seus convites')+convites()
    +`<p class="vfine vfund-f">Quem entrar pelo seu convite ganha 6 meses de Plus. Cada convite vale pra uma pessoa; quem entra tem um espaço só dela, e você não vê nada dos dados dela.</p>`}
  else if(r.status==='convidado'){
   h=`<div class="vfund-h">${icon('gift','var(--v-act)')}<h1 class="vt">Você ganhou 6 meses de Plus</h1><p class="vlead">Presente de quem te convidou, que é do time fundador da Desatou.</p></div>`
    +panel(info('gift','var(--v-act)',plusTxt(r.plano)||'6 meses de Plus garantidos',plusSub(r.plano)))
    +`<p class="vfine vfund-f">O time fundador é quem testou a Desatou desde o começo. Os convites são só deles.</p>`}
  else if(r.status==='encerrado'){
   h=topo('O prazo acabou','O time fundador fechou em 31 de janeiro. Obrigado por testar a Desatou.')+(r.etapas?head(`Suas etapas · ${feitas()} de 6`)+etapas():'')}
  else h=`<p class="vempty">O time fundador é pra quem entrou pelos primeiros convites.</p>`;
  V_page('fundador','Time fundador',`<div data-vfundpg>${h}</div>`,{reopen:()=>PG.fundador()})};
 if(!F.r)await carrega(true);else carrega(true).then(()=>{if(document.querySelector('#sheetBody [data-vfundpg]'))abre()});
 abre()};

/* ---------- instalar ---------- */
PG.instalar=function(){const share=`<svg class="vfund-sh" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5M5 11v8.5A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V11"/></svg>`;
 V_page('instalar','Instalar o app',`<h1 class="vt">Instalar na Tela de Início</h1><p class="vlead">Assim a Desatou abre como app, com notificação e sem a barra do Safari.</p>
 ${panel(['No Safari, toque em Compartilhar '+share+' na barra de baixo.','Escolha <b>Adicionar à Tela de Início</b>.','Abra a Desatou pelo ícone novo. A etapa conta sozinha.'].map((t,i)=>`<div class="vrow vinfo"><span class="vfund-i">${i+1}</span><span class="info"><strong>${t}</strong></span></div>`).join(''))}`)};

/* ---------- toques ---------- */
const fala=(code)=>`Te chamei pra Desatou, o app que ajuda a sair das dívidas e organizar o dinheiro. Entrando pelo meu convite, você ganha 6 meses de Plus. No iPhone, abre no Safari e adiciona à Tela de Início. Seu convite: ${code}`;
async function copia(t){try{await navigator.clipboard.writeText(t);return true}catch{return false}}
document.addEventListener('click',async e=>{const t=e.target.closest&&e.target.closest('[data-vfund],[data-vfundx],[data-vetapa],[data-vfnovo],[data-vfshare]');if(!t)return;e.preventDefault();e.stopImmediatePropagation();
 if(t.matches('[data-vfundx]')){try{localStorage.setItem(ESC,String(Date.now()))}catch{}hap('sel');desenha();return}
 if(t.matches('[data-vfund]')){hap('leve');PG.fundador();return}
 if(t.matches('[data-vetapa]')){hap('leve');const k=t.dataset.vetapa;
  if(k==='inst'){PG.instalar();return}
  if(k==='perfil'){try{obStart(!!(sett()&&sett().perfil))}catch{}return}
  if(k==='banco'){if(PG.conectar)PG.conectar();return}
  if(k==='avisos'){try{webPushSheet()}catch{}return}
  if(k==='cofre'){try{GW.vault.open()}catch{}return}
  return}
 if(t.matches('[data-vfnovo]')){if(t.disabled)return;t.disabled=true;hap('leve');
  try{await GW.api('invite',{method:'POST'});await carrega(true);toast('Convite criado');PG.fundador()}catch(x){t.disabled=false;toast(x&&x.message||'Não deu pra criar o convite')}
  return}
 if(t.matches('[data-vfshare]')){const code=t.dataset.vfshare,link=location.origin+'/?convite='+code,msg=fala(code);hap('leve');
  try{if(navigator.share){await navigator.share({title:'Desatou',text:msg,url:link});return}}catch(x){if(x&&x.name==='AbortError')return}
  toast(await copia(msg+' '+link)?'Convite copiado':'Copie o código: '+code)}},true);

/* ---------- quando carregar ---------- */
{const ra=renderAlerts;renderAlerts=function(){const r=ra.apply(this,arguments);try{desenha();if(!F.p&&(!F.r||Date.now()-F.at>60000))carrega()}catch{}return r}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)carrega(true)});
if(window.claude&&window.claude.whenAuthed)window.claude.whenAuthed(()=>carrega(true));
window.FUND={row:linha,status:()=>F.r,carrega};
})();
