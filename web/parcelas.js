/* ================= DESATOU · Parcelas no cartão =================
   O app acha sozinho as compras parceladas no cartão: pela Pluggy (t.parcela {n, de}, que o servidor guarda
   da creditCardMetadata) ou pelo texto da compra ("PARC 07/12", "Parcela 7 de 12", "7/12" no fim).
   Junta as parcelas da mesma compra (loja, número de parcelas, valor e o mês da compra), vê qual foi a
   última que já caiu, quantas faltam e quando acaba. Sem a pessoa digitar nada, elas entram:
    - no roteiro, como parcelas (fora do plano até acabar; depois o valor vai pro plano);
    - na agenda, dentro da fatura dos meses que ainda não têm fatura (a fatura de agora já soma tudo);
    - numa página só delas, Parcelas no cartão.
   Compra que parece uma dívida parcelada já cadastrada (mesmo valor, as mesmas parcelas faltando) não conta
   duas vezes: a pessoa confirma "É ela" e a dívida passa a andar sozinha pela fatura (d.naFatura {k, acc}).
   "Não é parcela" esconde a compra (settings.parcIgn); "Não é" guarda o par recusado (settings.parcNao). */
const PC_RE=/\bPARC(?:ELA)?S?\.?\s*(\d{1,2})\s*(?:\/|DE)\s*(\d{1,2})\b/i,PC_FIM=/(?:^|\s|-)(\d{1,2})\s*\/\s*(\d{1,2})\s*$/;
function pcNome(t){let s=(window.VIO&&VIO.txName)?VIO.txName(t):nameOf(t);
 s=String(s||'').replace(PC_RE,' ').replace(PC_FIM,' ').replace(/\bparc(?:ela)?s?\b\.?/ig,' ').replace(/\s*[-–·|/]+\s*$/,'').replace(/^\s*[-–·|/]+\s*/,'').replace(/\s+/g,' ').trim();
 if(s&&s===s.toUpperCase()&&/[A-ZÀ-Ú]{2}/.test(s))s=s.toLowerCase().replace(/(^|\s)(\S)/g,(m,a,c)=>a+c.toUpperCase()).replace(/\s(De|Da|Do|Das|Dos|E)\b/g,m=>m.toLowerCase());
 return s||'Compra no cartão'}
function pcTx(t){if(!t||t.type!=='OUTFLOW'||t.account_type!=='CREDIT'||t.internal)return null;
 let n=0,de=0,forte=false;const p=t.parcela;
 if(p&&+p.de>1){n=+p.n||0;de=+p.de;forte=true}
 else{const s=String(t.description||'').split('|')[0],m=s.match(PC_RE);if(m){n=+m[1];de=+m[2];forte=true}else{const f=s.match(PC_FIM);if(f){n=+f[1];de=+f[2]}}}
 if(!(de>=2&&de<=48&&n>=1&&n<=de))return null;const v=val(t),on=String(t.date||'').slice(0,10);
 if(!(v>=1)||!/^\d{4}-\d{2}-\d{2}$/.test(on))return null;
 const nome=pcNome(t);return {n,de,v,on,nome,kn:nrm(nome),acc:String(t.account_id||''),id:String(t.transaction_id||t.id||''),fat:t.fatura_id||null,forte}}
const pcDif=(a,b)=>(+b.slice(0,4)-+a.slice(0,4))*12+(+b.slice(5,7)-+a.slice(5,7));
/* a próxima parcela: a fatura fechada mais recente do cartão diz o mês. Se a parcela de agora já está nela,
   a próxima vem na fatura seguinte; se ainda está em aberto (sem fatura), vem na outra. Sem fatura, um mês depois. */
function pcProx(acc,ult,bl){const b=(bl||[]).find(x=>x.acc===acc)||((bl||[]).length===1?bl[0]:null);let nx;
 if(b&&/^\d{4}-\d{2}-\d{2}$/.test(b.due||''))nx=dvSoma(b.due,ult&&ult.fat&&ult.fat===b.id?1:ult&&ult.fat?1:2);
 else nx=dvSoma(ult?ult.on:TODAY,1);
 for(let i=0;i<60&&nx<TODAY;i++)nx=dvSoma(nx,1);return nx}
let PCM={k:'',v:[]};
// todas as compras parceladas achadas, com as que já acabaram (falta 0)
function pcGrupos(){const all=[...(S.txHist||[]),...(S.txPrev||[]),...(S.tx||[])],bl=typeof billsInfo==='function'?billsInfo():[];
 const k=[TODAY,all.length,all.length?String(all[all.length-1].transaction_id||''):'',bl.map(b=>b.acc+b.due+b.id).join()].join('|');if(PCM.k===k)return PCM.v;
 const vistos=new Set(),its=[];
 for(const t of all){const p=pcTx(t);if(!p)continue;if(p.id){if(vistos.has(p.id))continue;vistos.add(p.id)}its.push(p)}
 const gs=[];
 for(const p of its){const base=dvSoma(p.on.slice(0,7)+'-01',-(p.n-1)).slice(0,7);
  let g=gs.find(x=>x.kn===p.kn&&x.de===p.de&&x.acc===p.acc&&Math.abs(x.v-p.v)<=Math.max(1,x.v*.02)&&Math.abs(pcDif(x.base,base))<=1);
  if(!g){g={kn:p.kn,nome:p.nome,de:p.de,v:p.v,base,acc:p.acc,its:[],forte:false};gs.push(g)}
  g.forte=g.forte||p.forte;if(!g.its.some(x=>x.n===p.n))g.its.push(p)}
 const out=[];
 // "7/12" solto no fim do texto pode ser uma data: só vale com a Pluggy, com "PARC" no texto ou com duas parcelas da mesma compra
 for(const g of gs){if(!g.forte&&g.its.length<2)continue;const ja=g.its.filter(x=>x.on<=TODAY),atual=ja.length?Math.max(...ja.map(x=>x.n)):Math.min(...g.its.map(x=>x.n))-1;
  const falta=Math.max(0,g.de-atual),ult=ja.find(x=>x.n===atual)||null,next=pcProx(g.acc,ult,bl);
  // a parcela de agora, ainda sem fatura, vem na fatura que vai fechar (um mês antes da próxima)
  const agora=atual>=1&&ult&&!ult.fat?dvSoma(next,-1):'';
  out.push({k:g.kn+'|'+g.de+'|'+Math.round(g.v)+'|'+g.base,nome:g.nome,de:g.de,v:dvR2(g.v),atual,falta,next,agora,fim:falta?dvSoma(next,falta-1).slice(0,7):'',acc:g.acc,base:g.base,rem:dvR2(falta*g.v)})}
 out.sort((a,b)=>b.v-a.v||a.nome.localeCompare(b.nome));PCM={k,v:out};return out}
function pcCompras(){return pcGrupos().filter(c=>c.falta>=1)}
const pcIgn=()=>((sett()||{}).parcIgn)||[],pcNao=()=>((sett()||{}).parcNao)||[];
function pcLigada(c){return (S.debts||[]).find(d=>d.naFatura&&d.naFatura.k===c.k)||null}
function pcParece(c){if(pcLigada(c))return null;
 return (S.debts||[]).find(d=>{if(d.status==='quitada'||d.naFatura||pcNao().includes(d.id+'|'+c.k))return false;let p=null;try{p=dvParc(d)}catch(x){}
  return !!p&&Math.abs(p.v-c.v)<=Math.max(1,c.v*.02)&&Math.abs(p.n-c.falta)<=1})||null}
// as que entram sozinhas no roteiro e na agenda: não escondidas, sem dívida ligada e sem dívida parecida esperando resposta
function pcSoltas(){const ig=pcIgn();return pcCompras().filter(c=>!ig.includes(c.k)&&!pcLigada(c)&&!pcParece(c))}
function pcResumo(){const ig=pcIgn(),l=pcCompras().filter(c=>!ig.includes(c.k));return {l,mes:dvR2(l.reduce((a,c)=>a+c.v,0)),fim:l.reduce((a,c)=>c.fim>a?c.fim:a,'')}}

/* ---------- a dívida ligada anda sozinha: a parcela que cai na fatura conta como paga ---------- */
const PCS={};
function pcAnda(){if(!(S.loaded&&S.loaded.debts)||!S.settingsFresh)return;const gs=pcGrupos();
 for(const d of S.debts||[]){if(!d.naFatura||d.status==='quitada')continue;const c=gs.find(x=>x.k===d.naFatura.k);if(!c)continue;
  const n0=Math.round(+d.parcN||0);if(c.falta>=n0)continue;const sig=d.id+'|'+c.falta;if(PCS[sig])continue;PCS[sig]=1;
  if(c.falta===0){WEBX.debtExtra={parcN:0,due:'',nextDue:d.nextDue||''};payDebt(d.id,remOf(d)).then(ok=>{if(!ok)WEBX.debtExtra=null});continue}
  const tot=+d.total||0,rem=dvR2(c.falta*c.v);
  put('debts',d.id,{...d,id:undefined,forma:'parcelas',parcN:c.falta,parcV:c.v,nextDue:c.next,paid:Math.max(0,dvR2(tot-rem)),due:`${c.falta}x de ${dvBRL(c.v)}`,status:'aberta',updatedAt:Date.now()})}}
async function pcLiga(d,c){const tot=+d.total||0,rem=dvR2(c.falta*c.v),paid=tot>=rem?dvR2(tot-rem):0,total=tot>=rem?tot:dvR2((+d.paid||0)+rem);
 return put('debts',d.id,{...d,id:undefined,forma:'parcelas',parcN:c.falta,parcV:c.v,nextDue:c.next,total,paid:tot>=rem?paid:(+d.paid||0),due:`${c.falta}x de ${dvBRL(c.v)}`,naFatura:{k:c.k,acc:c.acc},updatedAt:Date.now()})}

/* ---------- a página ---------- */
(function(){const V=window.VIO;if(!V)return;const {VI,PG,sb,hap}=V,din=v=>DA.grana(v);
 const card=c=>{const lig=pcLigada(c),par=lig?null:pcParece(c);
  return DA.cx(`<div class="da-r"><h3>${esc(c.nome)}</h3><span class="vchip">${esc(dvMesNome(c.fim,true))}</span></div>
<div class="da-r mt"><span>${c.atual?`${c.atual} de ${c.de}`:`${c.de} parcelas`}</span><b>${din(c.v)} por mês</b></div>${DA.barra(c.atual/c.de*100,c.atual?`${c.atual} de ${c.de} parcelas pagas`:'Nenhuma parcela paga')}
<span class="da-s">${c.falta>1?`Faltam ${c.falta}, a última em ${dvMesNome(c.fim)}`:`Falta a última, em ${dvMesNome(c.fim)}`}</span>
${lig?DA.ajuda('checkBadge',`É a dívida ${esc(lig.name)}: ela anda sozinha pela fatura.`)
 :par?`<div class="pc-q"><p class="da-p">Parece a dívida <b>${esc(par.name)}</b>. É ela?</p><div class="da-dois">${DA.bot(`data-pcliga="${esc(par.id)}" data-k="${esc(c.k)}"`,VI('check',20)+'É ela')}${DA.bot(`data-pcnao="${esc(par.id)}" data-k="${esc(c.k)}"`,'Não é','s')}</div></div>`
 :DA.ajuda('sparkle',`Já está no seu roteiro: quando acabar, os ${din(c.v)} vão pro plano.`)}
<button type="button" class="da-lk dim" data-pcign="${esc(c.k)}" aria-label="${esc('Não é parcela: '+c.nome)}">Não é parcela</button>`,'p gap pc','sobe')};
 PG.parcelas=function(foco){const ig=pcIgn(),cs=pcCompras(),vis=cs.filter(c=>!ig.includes(c.k)),esc_=cs.filter(c=>ig.includes(c.k)),r=pcResumo();
  const h=`<h1 class="ftitle" tabindex="-1">Parcelas no cartão</h1>
${vis.length?V.money(r.mes)+`<p class="da-p">por mês já estão comprometidos na fatura${r.fim?`, até ${dvMesNome(r.fim)}`:''}. Quando cada compra acaba, o valor dela vai pro seu plano.</p>`:`<p class="da-p">${cs.length?'Nenhuma compra parcelada contando agora.':'Não achei compra parcelada no cartão nas movimentações que o banco mostrou.'}</p>`}
${vis.map(card).join('')}
${esc_.length?DA.titulo('Escondidas')+DA.cx(esc_.map(c=>DA.linha(`data-pcmostra="${esc(c.k)}"`,'eyeOff',esc(c.nome),`${din(c.v)} por mês · toque pra mostrar de novo`)).join(''),'','sobe'):''}
${DA.ajuda('lock','Achei pelas compras do cartão que o banco mostra. O app só lê o banco: a fatura você paga como sempre.')}`;
  DA.pagina('parcelas','Parcelas no cartão',h,()=>PG.parcelas());
  if(typeof foco==='string'){const e=[...sb.querySelectorAll('[data-pcign],[data-pcmostra]')].find(x=>(x.dataset.pcign||x.dataset.pcmostra)===foco);DA.foca(e)}};
 const salva=async patch=>{try{await saveSettings(patch)}catch(x){}},refaz=(ms,foco)=>setTimeout(()=>{if(DA.aqui('parcelas'))PG.parcelas(foco)},ms);
 document.addEventListener('click',async e=>{const t=e.target.closest&&e.target.closest('[data-pcliga],[data-pcnao],[data-pcign],[data-pcmostra]');if(!t)return;e.preventDefault();e.stopImmediatePropagation();
  const ds=t.dataset,c=pcCompras().find(x=>x.k===(ds.k||ds.pcign||ds.pcmostra));
  if(ds.pcliga!=null){const d=(S.debts||[]).find(x=>x.id===ds.pcliga);if(!d||!c)return;t.disabled=true;await pcLiga(d,c);hap('ok');toast('Pronto: '+d.name+' anda sozinha pela fatura');refaz(400);return}
  if(ds.pcnao!=null){await salva({parcNao:[...pcNao(),ds.pcnao+'|'+ds.k].slice(-60)});hap('leve');refaz(300);return}
  if(ds.pcign!=null){t.disabled=true;await salva({parcIgn:[...pcIgn(),ds.pcign].slice(-60)});hap('leve');refaz(60,ds.pcign);return}
  if(ds.pcmostra!=null){t.disabled=true;await salva({parcIgn:pcIgn().filter(x=>x!==ds.pcmostra)});hap('leve');refaz(60,ds.pcmostra)}},true);
 // na aba Dívidas: um cartão com o total das parcelas no cartão
 const _rd=renderDebts;renderDebts=function(){const r=_rd.apply(this,arguments);try{
   const box=document.getElementById('vDebts');if(!box)return r;let el=document.getElementById('vPc');
   const z=pcResumo();if(!z.l.length){if(el)el.remove();return r}
   if(!el){el=document.createElement('div');el.id='vPc';box.after(el)}
   V.setH(el,DA.titulo('Parcelas no cartão','data-vpage="parcelas"')+DA.cx(DA.linha('data-vpage="parcelas"','card',z.l.length===1?esc(z.l[0].nome):plural(z.l.length,'compra','compras')+' parceladas',`${din(z.mes)} por mês na fatura${z.fim?' · até '+dvMesNome(z.fim,true):''}`),'','parcelas'))
  }catch(x){console.warn('parcelas no cartão',x)}
  try{setTimeout(pcAnda,0)}catch(x){}return r};
})();
if(window.GWdev)setTimeout(()=>{if(window.GWdev)window.GWdev.parcelas={compras:()=>pcCompras(),grupos:()=>pcGrupos(),soltas:()=>pcSoltas(),parece:k=>{const c=pcCompras().find(x=>x.k===k);return c&&pcParece(c)?pcParece(c).id:null},abre:()=>VIO.PG.parcelas()}},0);
