/* ---------- Dívida: prioridade, como vai pagar e a agenda que se monta sozinha ----------
   Prioridade: quatro níveis no lugar do número, em d.nivel (1 a 4). Dívida sem nível: a marcada
   "não pode atrasar" conta como 1, o resto como "Este mês"; d.priority desempata as antigas.
   Como vai pagar (d.forma):
    parcelas  faltam d.parcN parcelas de d.parcV; a próxima vence em d.nextDue.
    mensal    d.mesV por mês, ou o que for preciso pra quitar até d.ate (AAAA-MM); d.mesFixo diz qual a pessoa escolheu.
    dito      (o padrão) o roteiro decide quanto vai pra ela no mês.
   Dívida do primeiro acesso com "6x de R$ 450" no prazo já conta como parcelada.
   Cada pagamento vira um item na agenda (não fica guardado: sai das dívidas e do roteiro, sempre em dia).
   "Paguei" registra pelo payDebt, anda a parcela e guarda em d.payments {v, at, on, k, tx}.
   O app só lê o banco: se vê um Pix do mesmo valor perto do vencimento, pergunta se foi aquele pagamento. */
const PNIV=[
 [1,'Não pode atrasar','Atrasar corta o serviço, suja o nome ou junta juro alto. Vai pro topo do plano.','c'],
 [2,'Até a semana que vem','Tem que sair nos próximos dias.','pa'],
 [3,'Este mês','Dá pra pagar até o fim do mês.','n'],
 [4,'Pode esperar','Dá pra negociar ou pagar depois das outras.','m']];
function nivelDe(d){const n=+(d&&d.nivel);return n>=1&&n<=4?n:(d&&d.urgent?1:3)}
function pOrd(d){return nivelDe(d)*1000+(d&&+d.nivel?0:Math.min(999,+(d&&d.priority)||999))}
function pNome(d){return PNIV[nivelDe(d)-1][1]}
function pChip(d){const p=PNIV[nivelDe(d)-1];return `<span class="vchip ${p[3]} vpri" data-pri="${p[0]}">${esc(p[1])}</span>`}

/* ---------- datas e o jeito de pagar ---------- */
const dvR2=x=>Math.round((+x||0)*100)/100;
const dvBRL=v=>(+v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL',minimumFractionDigits:(+v%1?2:0),maximumFractionDigits:2});
function dvSoma(iso,k){const t=new Date(+iso.slice(0,4),+iso.slice(5,7)-1+k,1),dim=new Date(t.getFullYear(),t.getMonth()+1,0).getDate();return ymd(new Date(t.getFullYear(),t.getMonth(),Math.min(+iso.slice(8,10)||1,dim)))}
function dvDias(iso,n){const d=pd(iso);d.setDate(d.getDate()+n);return ymd(d)}
function dvOff(iso){return (+iso.slice(0,4)-NOW.getFullYear())*12+(+iso.slice(5,7)-1-NOW.getMonth())}
function dvMeses(ini,ate){return Math.max(1,(+ate.slice(0,4)-+ini.slice(0,4))*12+(+ate.slice(5,7)-+ini.slice(5,7))+1)}
function dvDiaMes(iso){if(iso.length===7)return dvMesNome(iso);return (+iso.slice(8,10))+' de '+MES[+iso.slice(5,7)-1]+(iso.slice(0,4)!==String(NOW.getFullYear())?' de '+iso.slice(0,4):'')}
function dvMesNome(iso,curto){const y=+iso.slice(0,4),m=+iso.slice(5,7)-1;return curto?MES[m].slice(0,3)+'/'+String(y).slice(2):MES[m]+' de '+y}
// o dia do plano: um dia depois que o dinheiro costuma cair (o roteiro mede); sem isso, dia 10
function dvDia(){try{const d=window.PLANO&&PLANO.dia&&PLANO.dia();if(d>=1&&d<=31)return d}catch(e){}return 10}
function dvNoMes(k,dia){const t=new Date(NOW.getFullYear(),NOW.getMonth()+k,1),dim=new Date(t.getFullYear(),t.getMonth()+1,0).getDate();return ymd(new Date(t.getFullYear(),t.getMonth(),Math.min(dia,dim)))}
function dvProx(d){const nd=String(d&&d.nextDue||'');if(/^\d{4}-\d{2}-\d{2}$/.test(nd))return nd;
 const m=String(d&&d.due||'').match(/dia\s+(\d{1,2})\b/i),dia=m?Math.min(31,Math.max(1,+m[1])):dvDia(),h=dvNoMes(0,dia);return h<TODAY?dvNoMes(1,dia):h}
function dvTexto(d){const m=String(d&&d.due||'').match(/(\d{1,3})\s*(?:x|vezes|parcelas?)\b(?:\s*de\s*(?:R\$\s*)?([\d.]+(?:,\d{1,2})?))?/i);if(!m)return null;
 const n=+m[1];if(!(n>0&&n<=480))return null;let v=m[2]?num(m[2]):NaN;if(!(v>0)){const r=remOf(d);v=r>0?dvR2(r/n):0}return v>0?{n,v}:null}
const DVATE=/^\d{4}-\d{2}(-\d{2})?$/;
// "Dito decide" com uma data longe (o campo "Vence em" da primeira versão do formulário): é o prazo pra quitar
// (mais de 45 dias pra frente: o "próximo pagamento" das versões antigas nunca fica tão longe)
function dvPrazoVelho(d){return d&&d.forma==='dito'&&/^\d{4}-\d{2}-\d{2}$/.test(d.nextDue||'')&&d.nextDue>dvDias(TODAY,45)?d.nextDue:''}
function dvForma(d){if(!d)return 'dito';if(d.acordo)return 'acordo';
 if(d.forma==='parcelas')return +d.parcN>0&&+d.parcV>0?'parcelas':'dito';
 if(d.forma==='mensal')return +d.mesV>0||DVATE.test(d.ate||'')?'mensal':'dito';
 if(dvPrazoVelho(d))return 'mensal';
 if(!d.forma&&dvTexto(d))return 'parcelas';
 return 'dito'}
function dvParc(d){if(dvForma(d)!=='parcelas')return null;const x=d.forma==='parcelas'?{n:Math.round(+d.parcN),v:+d.parcV}:dvTexto(d);if(!x)return null;
 return {n:x.n,v:x.v,next:dvProx(d),fim:dvSoma(dvProx(d),x.n-1).slice(0,7),inferida:d.forma!=='parcelas'}}
// o próximo dia do plano (o dia seguinte ao que o dinheiro cai), de hoje em diante
function dvProxPlano(){const dia=dvDia(),h=dvNoMes(0,dia);return h<TODAY?dvNoMes(1,dia):h}
// quantos pagamentos mensais cabem do primeiro até o prazo (o do mês do prazo conta, mesmo que tenha de vir antes do dia)
function dvCabeAte(next,ate){return next.slice(0,7)>ate.slice(0,7)?1:dvMeses(next,ate)}
// a data de cada pagamento: um por mês; o do mês do prazo não passa do prazo
function dvDataMes(p,k){const on=dvSoma(p.next,k);if(!(p.ate&&p.ate.length===10)||on<=p.ate)return on;return p.ate>=TODAY?p.ate:on}
function dvNoDia(iso,dia){const y=+iso.slice(0,4),m=+iso.slice(5,7)-1,dim=new Date(y,m+1,0).getDate();return ymd(new Date(y,m,Math.min(dia,dim)))}
// acordo em degraus (fechado na página Negociar): o valor muda nos meses combinados; depois do último, segue o último
function dvDegraus(d){const g=d&&Array.isArray(d.degraus)?d.degraus.filter(x=>x&&/^\d{4}-\d{2}$/.test(String(x.de))&&+x.v>0):[];return g.length?g.slice().sort((a,b)=>a.de<b.de?-1:a.de>b.de?1:0):null}
function dvDegrauV(g,mes){let v=+g[0].v;for(const x of g)if(x.de<=mes)v=+x.v;return v}
function dvMes(d){if(dvForma(d)!=='mensal')return null;const rem=remOf(d);if(!(rem>.005))return null;
 const velho=dvPrazoVelho(d),ate=velho||(DVATE.test(d.ate||'')?d.ate:''),n0=velho?dvProxPlano():dvProx(d),fixo=velho?'ate':d.mesFixo;
 // data escolhida pelo app (diaAuto): o mês fica, o dia acompanha o dia do plano (o dia seguinte ao que o dinheiro cai)
 const next=!velho&&d.diaAuto&&/^\d{4}-\d{2}-\d{2}$/.test(n0)?dvNoDia(n0,dvDia()):n0;
 const gr=!velho&&fixo!=='ate'?dvDegraus(d):null,vAt=gr?(k=>dvDegrauV(gr,dvSoma(next,k).slice(0,7))):null;
 let v=velho?0:vAt?vAt(0):+d.mesV||0;if(ate&&(fixo==='ate'||!(v>0)))v=Math.ceil(rem/dvCabeAte(next,ate)*100)/100;if(!(v>0))return null;
 let n=0;if(vAt){let s=0;while(s<rem-1e-6&&n<600){s+=vAt(n);n++}}else n=Math.ceil(rem/v-1e-6);n=Math.max(1,n);
 const p={v,n,next,ate,rem,prazo:fixo==='ate'&&!!ate,velho:!!velho};if(vAt)p.vAt=vAt;p.fim=dvDataMes(p,n-1).slice(0,7);return p}
// o próximo degrau que muda o valor (pra dizer "sobe pra R$ 1.000 em julho")
function dvProxDegrau(d,p){const g=dvDegraus(d);if(!g||!p)return null;const m=p.next.slice(0,7);return g.find(x=>x.de>m&&+x.v!==p.v)||null}
// acordo fechado: os pagamentos já estão na agenda (guardados), o roteiro só precisa do ritmo
function dvAcordo(d){const a=d&&d.acordo;if(!a)return null;const rem=remOf(d);if(!(rem>.005))return null;const next=/^\d{4}-\d{2}-\d{2}$/.test(d.nextDue||'')?d.nextDue:(a.data||TODAY);
 return {v:a.forma==='parcelas'&&+a.parcela>0?Math.min(rem,+a.parcela):rem,next,rem}}
function dvPalavras(s){return nrm(String(s||'')).split(/[^A-Z0-9]+/).filter(w=>w.length>=4&&!STOPW.includes(w))}
// a pessoa já pôs esse pagamento na agenda à mão: não repete
function dvTemAgenda(d,v){const ws=dvPalavras(d.name);if(!ws.length)return false;
 return (S.agenda||[]).some(a=>a.kind!=='receber'&&a.recurring==='monthly'&&(!a.until||a.until>=TODAY)&&Math.abs((+a.amount||0)-v)<=Math.max(1,v*.03)&&dvPalavras(a.title).some(w=>ws.includes(w)))}

// pro chat: como a dívida está sendo paga, em uma frase
function dvTextoIA(d){try{if(!d||d.status==='quitada')return null;const fo=dvForma(d);
 if(fo==='parcelas'){const p=dvParc(d);return `${p.n} parcela${p.n>1?'s':''} de ${dvBRL(p.v)}, a próxima em ${p.next}, a última em ${dvMesNome(p.fim)}${d.naFatura?' (compra no cartão: vem na fatura)':''}`}
 const ag=PLANO.agora();
 if(fo==='mensal'){const p=dvMes(d);if(!p)return null;const a=ag.ap.find(z=>z.x.id===d.id);
  const gr=p.vAt?dvDegraus(d):null,rv=d.negociado&&d.negociado.rever;
  return `${p.prazo?'com prazo pra quitar até '+p.ate+': ':''}${dvBRL(p.v)} por mês${gr?' agora (acordo em degraus: '+gr.map(x=>dvBRL(+x.v)+' a partir de '+x.de).join(', ')+(rv?'; rever o acordo em '+rv:'')+')':''}, ${p.n} pagamento${p.n>1?'s':''}, o próximo em ${p.next}, quita em ${dvMesNome(p.fim)}${a?`; não cabe no que sobra pro plano: faltam ${dvBRL(a.falta)} por mês${a.fit?', o prazo mais perto que cabe é '+a.fit.ate+' ('+dvBRL(a.fit.v)+' por mês)':''}`:''}`}
 if(fo==='acordo')return 'acordo fechado, com os pagamentos na agenda';
 const ct=ag.txt(d.id),fim=ag.fim[d.id];
 return `o Dito decide pelo plano${ct?': '+ct:''}${fim?', acaba em '+dvMesNome(fim):', passa de 5 anos'}`}catch(e){return null}}

/* ---------- os pagamentos na agenda ---------- */
let DVIN=false;
function dvItens(from,to){if(DVIN)return [];DVIN=true;try{return dvItens0(ymd(from),ymd(to))}catch(e){console.warn('agenda das dívidas',e);return []}finally{DVIN=false}}
function dvItens0(f,t){const out=[],add=x=>{if(x.on>=f&&x.on<=t)out.push({kind:'pagar',done:false,...x})};
 let ag=null;try{ag=window.PLANO&&PLANO.agora?PLANO.agora():null}catch(e){console.warn('roteiro',e)}
 for(const d of S.debts||[]){
  for(const p of d.payments||[]){if(!p||!p.k||!/^\d{4}-\d{2}-\d{2}$/.test(String(p.on||'')))continue;
   add({id:'_pg:'+d.id+':'+p.on+':'+p.at,debt:d.id,pg:p.k,plano:p.k==='plano',title:d.name,amount:+p.v||0,on:p.k==='plano'?String(p.at):p.on,done:true,sub:p.k==='parc'?'Parcela':p.k==='mes'?'Pagamento do mês':'Plano do Dito'})}
  if(d.status==='quitada'||!(remOf(d)>.005))continue;const fo=dvForma(d);
  if(fo==='parcelas'){const p=dvParc(d);if(!p||dvTemAgenda(d,p.v))continue;
   // compra no cartão ligada à dívida: a parcela vem na fatura; só aparece nos meses que ainda não têm fatura
   const nf=d.naFatura?dvFatLim(d.naFatura.acc):null;
   for(let k=0;k<p.n&&k<240;k++){const on=dvSoma(p.next,k);if(on>t)break;if(nf!=null&&(on<TODAY||(nf&&on.slice(0,7)<=nf)))continue;
    add({id:'_pg:'+d.id+':'+on,debt:d.id,pg:'parc',title:d.name,amount:p.v,on,sub:(nf!=null?'Na fatura · ':'')+(k===p.n-1?'Última parcela':(nf!=null?'faltam ':'Parcela · faltam ')+(p.n-k)),...(nf!=null?{naFatura:true,bill:true}:{})})}}
  else if(fo==='mensal'){const p=dvMes(d);if(!p||dvTemAgenda(d,p.v))continue;
   const pz=p.prazo&&p.ate?'pra quitar até '+dvDiaMes(p.ate):'';
   for(let k=0,soma=0;k<p.n&&k<240;k++){const on=dvDataMes(p,k);if(on>t)break;const vk=p.vAt?p.vAt(k):p.v,v=k<p.n-1?vk:Math.max(.01,dvR2(p.rem-soma));soma+=vk;
    add({id:'_pg:'+d.id+':'+on,debt:d.id,pg:'mes',title:d.name,amount:v,on,sub:(k===p.n-1?'Último pagamento':'Pagamento do mês')+(pz?' · '+pz:'')})}}
  else if(fo==='dito'&&ag){for(const k of [0,1]){const v=(ag.al[k]||{})[d.id]||0;if(v<1)continue;let on=dvNoMes(k,ag.dia);if(k===0&&on<TODAY)on=dvNoMes(0,31);
   add({id:'_pg:'+d.id+':'+on,debt:d.id,pg:'plano',plano:true,title:d.name,amount:dvR2(v),on,sub:'Plano do Dito'})}}}
 // parcelas no cartão que não viraram dívida: um item por cartão e por mês, só depois da última fatura conhecida
 try{if(typeof pcSoltas==='function'){const por={};
  for(const c of pcSoltas()){const lim=dvFatLim(c.acc);for(let k=c.agora?-1:0;k<c.falta&&k<48;k++){const on=k<0?c.agora:dvSoma(c.next,k);if(on>t)break;if(on<f||on<TODAY||(lim&&on.slice(0,7)<=lim))continue;
   const z=por[c.acc+'|'+on]||(por[c.acc+'|'+on]={acc:c.acc,on,v:0,n:[]});z.v+=c.v;z.n.push(c.nome)}}
  for(const z of Object.values(por))add({id:'_pc:'+z.acc+':'+z.on,pg:'cartao',naFatura:true,bill:true,title:'Parcelas no cartão',amount:dvR2(z.v),on:z.on,sub:z.n.length>2?z.n.slice(0,2).join(', ')+' e mais '+(z.n.length-2):z.n.join(' e ')})}}catch(e){console.warn('parcelas no cartão',e)}
 const ini=dvDias(TODAY,-40);for(const x of out)if(!x.done&&!x.naFatura&&x.on>=ini){const tx=dvPix(x);if(tx)x.pix=tx}
 return out}
// o mês da última fatura conhecida do cartão (AAAA-MM); '' quando o app ainda não leu nenhuma
function dvFatLim(acc){try{const bl=typeof billsInfo==='function'?billsInfo():[],b=bl.find(x=>x.acc===acc)||(bl.length===1?bl[0]:null);return b&&b.due?String(b.due).slice(0,7):''}catch(e){return ''}}
// o próximo pagamento da dívida com prazo é o da conta dela (não a data do prazo nem o dia antigo)
{const _du=dueOf;dueOf=function(d){try{if(d&&dvForma(d)==='mensal'){const p=dvMes(d);if(p)return {on:p.next}}}catch(e){}return _du(d)}}
{const _ib=itemsBetween;itemsBetween=function(from,to){const r=_ib(from,to);if(DVIN)return r;return r.concat(dvItens(from,to)).sort((a,b)=>a.on.localeCompare(b.on))}}
function dvAchar(id,on){const d=(S.debts||[]).find(x=>x.id===id);if(!d)return {};const l=dvItens(pd(dvDias(on,-1)),pd(dvDias(on,1))).filter(x=>x.debt===id&&x.on===on);
 return {d,x:l.find(x=>!x.done)||l[0]||null}}

/* ---------- o Pix que parece ser o pagamento ---------- */
function dvPix(x){const v=+x.amount||0;if(!(v>=5))return null;const ini=dvDias(x.on,-7);if(ini>TODAY)return null;const fim=dvDias(x.on,7)>TODAY?TODAY:dvDias(x.on,7);
 const d=(S.debts||[]).find(y=>y.id===x.debt),nao=new Set((d&&d.pixNao)||[]),us=new Set();for(const y of S.debts||[])for(const p of y.payments||[])if(p&&p.tx)us.add(p.tx);
 const tol=Math.max(.5,v*.01);let best=null;
 for(const t of [...(S.tx||[]),...(S.txPrev||[])]){if(!t||t.type!=='OUTFLOW'||t.internal||t.account_type==='CREDIT')continue;const id=String(t.transaction_id||t.id||'');if(!id||us.has(id)||nao.has(id))continue;
  const dt=String(t.date||'').slice(0,10);if(dt<ini||dt>fim||Math.abs(val(t)-v)>tol)continue;const dd=Math.abs(pd(dt)-pd(x.on));
  if(!best||dd<best.dd)best={dd,id,v:val(t),on:dt,nome:(window.VIO&&VIO.txName)?VIO.txName(t):nameOf(t)}}
 return best}

/* ---------- registrar o pagamento ---------- */
async function dvPaguei(d,x,v,tx){const k=x.pg==='parc'?'parc':x.pg==='mes'?'mes':'plano',rem=remOf(d);v=Math.min(dvR2(v),rem);if(rem-v<.5)v=rem;if(!(v>0))return false;
 const pay={v:dvR2(v),at:TODAY,on:x.on,k};if(tx)pay.tx=String(tx);
 const ex={payments:[...(d.payments||[]),pay].slice(-60)};
 if(k==='parc'){const p=dvParc(d);if(p){ex.forma='parcelas';ex.parcN=Math.max(0,p.n-1);ex.parcV=p.v;ex.nextDue=dvSoma(p.next,1);ex.due=p.n>1?`${p.n-1}x de ${dvBRL(p.v)}`:''}}
 else if(k==='mes'){const p=dvMes(d),velho=dvPrazoVelho(d);if(velho&&p)Object.assign(ex,{forma:'mensal',ate:velho,mesFixo:'ate',mesV:null,diaAuto:true,nextDue:dvSoma(x.on.slice(0,7)<velho.slice(0,7)?x.on:p.next,1)});else ex.nextDue=dvSoma(p?p.next:dvProx(d),1)}
 WEBX.debtExtra={...ex};const ok=await payDebt(d.id,v);if(!ok)WEBX.debtExtra=null;return ok}

/* ---------- formulário: prioridade e como vai pagar ---------- */
const DVF={dt:null,auto:{}};
const DVFO=[['dito','Dito decide'],['parcelas','Parcelado'],['mensal','Por mês']];
function pForm(id){const fm=document.getElementById('debtForm'),inp=fm&&fm.querySelector('#dfPrio');if(!inp||fm.querySelector('#dfNivel'))return;
 const d=id&&(S.debts||[]).find(x=>x.id===id),n=d?nivelDe(d):3,cell=inp.closest('.cell'),urg=fm.querySelector('#dfUrg'),uc=urg&&urg.closest('.cell');
 const sel=document.createElement('select');sel.id='dfNivel';
 sel.innerHTML=PNIV.map(p=>`<option value="${p[0]}"${p[0]===n?' selected':''}>${esc(p[1])}</option>`).join('');
 inp.type='hidden';inp.after(sel);if(uc)uc.hidden=true;
 if(cell){const g=document.createElement('div');g.className='grp';g.appendChild(cell);const ref=fm.querySelector('.mhint')||fm.querySelector('.grp');if(ref)ref.after(g);else fm.appendChild(g);
  const dica=document.createElement('p');dica.className='pdica';dica.id='dfNivelDica';g.after(dica)}
 const poe=()=>{const v=+sel.value||3,di=document.getElementById('dfNivelDica');if(di)di.textContent=PNIV[v-1][2];inp.value=String(v);if(urg)urg.checked=v===1};
 sel.addEventListener('change',poe);poe()}
const dvBr=v=>v>0?String(dvR2(v)).replace('.',','):'';
function dForm(id){const fm=document.getElementById('debtForm');if(!fm||fm.querySelector('#dfForma'))return;
 const d=id?(S.debts||[]).find(x=>x.id===id)||null:null,next=fm.querySelector('#dfNext'),nc=next&&next.closest('.cell'),due=fm.querySelector('#dfDue'),duc=due&&due.closest('.cell');
 if(duc)duc.hidden=true;if(nc)nc.hidden=true; // o "próximo pagamento" antigo fica escondido: na hora de salvar, ele leva a data certa
 // a data que vence, logo depois do valor (pra cada jeito de pagar, ela quer dizer uma coisa: o dvPoe troca o nome)
 const pc=(fm.querySelector('#dfPaid')||{}).closest?fm.querySelector('#dfPaid').closest('.cell'):null;
 const vc=document.createElement('label');vc.className='cell dvvence';vc.innerHTML='<span id="dfVenceL">Vence em</span><input type="date" id="dfVence" aria-describedby="dfVenceDica">';
 const vh=document.createElement('p');vh.className='pdica';vh.id='dfVenceDica';
 if(pc)pc.after(vc,vh);else{const g0=fm.querySelector('.grp');if(g0)g0.append(vc,vh)}
 const g=document.createElement('div');g.className='grp dvg';g.id='dfPagar';
 if(d&&d.acordo){vc.hidden=true;vh.hidden=true;g.innerHTML=`<div class="cell"><span>Como vai pagar</span><p class="dvac">${VIO.VI('checkBadge',18)}Acordo fechado: os pagamentos já estão na agenda.</p></div>`;}
 else{const fo0=d?dvForma(d):'dito',pm=d&&fo0==='mensal'?dvMes(d):null,p=d&&dvParc(d),iso=/^\d{4}-\d{2}-\d{2}$/;
  // com prazo (quitar até uma data) aparece como Dito decide com a data em "Vence em"; "Por mês" é o valor fixo por mês
  const fo=fo0==='mensal'&&pm&&pm.prazo?'dito':fo0;
  const ateV=pm&&pm.prazo?(pm.ate.length===7?ymd(new Date(+pm.ate.slice(0,4),+pm.ate.slice(5,7),0)):pm.ate):'';
  // cada jeito de pagar guarda a sua data: trocar de jeito não leva a data de um pro outro
  DVF.dt={dito:ateV||(d&&d.forma==='dito'&&iso.test(d.nextDue||'')?d.nextDue:''),parcelas:fo0==='parcelas'?dvProx(d):(d&&!d.forma&&iso.test(d.nextDue||'')?d.nextDue:''),mensal:pm&&!pm.prazo?pm.next:''};
  DVF.auto={mensal:pm&&!pm.prazo&&d.diaAuto?pm.next:''};
  const ve=vc.querySelector('input');ve.value=DVF.dt[fo]||'';
  g.innerHTML=`<div class="cell"><span>Como vai pagar</span><div class="seg dvseg" id="dfForma" data-v="${fo}" role="group" aria-label="Como vai pagar">${DVFO.map(([k,l])=>`<button type="button" data-dvforma="${k}" class="${k===fo?'on':''}" aria-pressed="${k===fo}">${l}</button>`).join('')}</div></div>
<div class="dvcols" data-f="parcelas"><label class="cell"><span>Parcelas que faltam</span><input id="dfParcN" inputmode="numeric" maxlength="3" autocomplete="off" placeholder="6" value="${p?p.n:''}"></label><label class="cell"><span>Valor da parcela</span><input id="dfParcV" inputmode="decimal" autocomplete="off" placeholder="R$ 0" value="${p?dvBr(p.v):''}"></label></div>
<label class="cell" data-f="mensal"><span>Quanto por mês</span><input id="dfMesV" inputmode="decimal" autocomplete="off" placeholder="R$ 0" value="${pm&&!pm.prazo?dvBr(+d.mesV||pm.v):''}"></label>
<label class="cell dvpix"><span>Chave Pix ou código do boleto</span><input id="dfPix" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Opcional: pra copiar na hora de pagar" value="${esc((d&&d.pix)||'')}"></label>`}
 const ref=document.getElementById('dfNivelDica')||fm.querySelector('.mhint')||fm.querySelector('.grp');if(ref)ref.after(g);else fm.appendChild(g);
 const dica=document.createElement('p');dica.className='pdica dvdica';dica.id='dfPagarDica';dica.setAttribute('aria-live','polite');g.after(dica);
 const vi=vc.querySelector('input');
 // o grupo antigo de prazo e "não pode atrasar" ficou vazio
 fm.querySelectorAll('.grp').forEach(x=>{if(x!==g&&x.querySelector('#dfDue')&&![...x.querySelectorAll('.cell')].some(c=>!c.hidden))x.hidden=true});
 if(!(d&&d.acordo)){dvPoe();['dfParcN','dfParcV','dfMesV','dfTotal','dfPaid','dfVence'].forEach(k=>{const el=document.getElementById(k);if(el)el.addEventListener('input',dvPoe)});
  if(vi)vi.addEventListener('change',dvPoe)}}
// mostra os campos do jeito escolhido e explica o que vai acontecer
function dvPoe(){const fm=document.getElementById('debtForm'),seg=document.getElementById('dfForma'),di=document.getElementById('dfPagarDica');if(!fm||!seg||!di)return;
 const fo=seg.dataset.v||'dito';fm.querySelectorAll('#dfPagar [data-f]').forEach(el=>{el.hidden=el.dataset.f!==fo});di.classList.remove('err');
 const ve=fm.querySelector('#dfVence'),vl=document.getElementById('dfVenceL');if(vl)vl.textContent=fo==='parcelas'?'Próxima parcela vence':fo==='mensal'?'Primeiro pagamento':'Vence em';
 const tot=num(fm.querySelector('#dfTotal').value)||0,paid=num(fm.querySelector('#dfPaid').value)||0,rem=Math.max(0,tot-paid),dt=/^\d{4}-\d{2}-\d{2}$/.test(ve&&ve.value||'')?ve.value:'';
 // o recado logo embaixo da data
 const vh=document.getElementById('dfVenceDica');if(vh){let h=fo==='parcelas'?'O dia que vence a próxima parcela.':fo==='mensal'?'O dia do primeiro pagamento.':'Opcional: o dia que ela tem que estar paga. Com data, eu divido até lá.';
  if(fo==='dito'&&dt){const nx=dvProxPlano(),k=dvCabeAte(nx,dt);h=dt<TODAY?'Essa data já passou: o valor todo vai pro próximo pagamento.':!rem?'Eu divido até lá, assim que você disser o valor.':k===1?`Vai pra agenda: ${dvBRL(rem)} em 1 pagamento.`:`Eu divido até lá: ${dvBRL(Math.ceil(rem/k*100)/100)} por mês, em ${k} pagamentos.`}
  vh.textContent=h}
 let t='';
 if(fo==='dito'){
  if(!dt)t='Tem dia pra pagar? Ponha em "Vence em": eu divido até lá e ponho cada pagamento na agenda. Sem data, eu decido quanto vai pra ela todo mês, pela prioridade e pelo que sobra na sua conta.';
  else if(!rem)t='Diga o valor da dívida pra eu calcular os pagamentos até essa data.';
  else{const nx=dvProxPlano(),k=dvCabeAte(nx,dt),v=Math.ceil(rem/k*100)/100,q={next:nx,ate:dt};
   t=dt<TODAY?`Essa data já passou: o valor todo (${dvBRL(rem)}) vai pro próximo pagamento, em ${dvDiaMes(dvDataMes(q,0))}.`
    :k===1?`Pra quitar até ${dvDiaMes(dt)}: ${dvBRL(rem)} em 1 pagamento, em ${dvDiaMes(dvDataMes(q,0))}.`
    :`Pra quitar até ${dvDiaMes(dt)}: ${dvBRL(v)} por mês, em ${k} pagamentos, de ${dvDiaMes(dvDataMes(q,0))} a ${dvDiaMes(dvDataMes(q,k-1))}. Cada um vai pra agenda no dia seguinte ao que o seu dinheiro cai.`;
   dvCabe(k===1?rem:v,x=>{t+=x})}}
 else if(fo==='parcelas'){const nx=dt||dvProx({}),n=parseInt(String(fm.querySelector('#dfParcN').value).replace(/\D/g,''))||0,v=num(fm.querySelector('#dfParcV').value)||0;
  if(!(n>0&&v>0))t='Diga quantas parcelas faltam e o valor de cada uma. Eu ponho cada parcela na agenda, até a última.';
  else{const fal=dvR2(n*v);t=`${n===1?'Uma parcela':n+' parcelas'} de ${dvBRL(v)}: ${dvBRL(fal)} ao todo. ${n===1?'Ela vence':'A última vence'} em ${dvMesNome(dvSoma(nx,n-1))}.`;
   if(tot>0&&Math.abs(rem-fal)>.5)t+=` Vou deixar faltando ${dvBRL(fal)} na dívida.`}}
 else{const mv=num(fm.querySelector('#dfMesV').value)||0,nx=dt||dvProxPlano();
  if(!rem)t='Diga o valor da dívida e quanto pode pagar por mês.';
  else if(mv>0){const k=Math.max(1,Math.ceil(rem/mv-1e-6));t=`${dvBRL(mv)} por mês: quita em ${dvMesNome(dvSoma(nx,k-1))}, ${k===1?'em 1 pagamento':'em '+k+' pagamentos'}.`;dvCabe(mv,x=>{t+=x})}
  else t='Diga quanto pode pagar por mês. Se tem uma data pra quitar, escolha Dito decide e ponha a data em "Vence em": eu calculo o valor do mês.'}
 di.textContent=t}
function dvCabe(v,add){try{const c=window.PLANO&&PLANO.cap?PLANO.cap():0;if(v>c+1)add(` Hoje sobram ${dvBRL(Math.max(0,c))} por mês pro plano: vão faltar ${dvBRL(v-Math.max(0,c))} por mês. Eu mostro no roteiro de onde dá pra tirar.`)}catch(e){}}
{const _de=debtEdit;debtEdit=function(id){const r=_de(id);try{pForm(id)}catch(x){console.warn('prioridade',x)}try{dForm(id)}catch(x){console.warn('como vai pagar',x)}return r}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-dvforma]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();
 const seg=document.getElementById('dfForma');if(!seg)return;const old=seg.dataset.v||'dito',nw=b.dataset.dvforma;
 seg.dataset.v=nw;seg.querySelectorAll('button').forEach(x=>{const on=x===b;x.classList.toggle('on',on);x.setAttribute('aria-pressed',String(on))});
 const ve=document.getElementById('dfVence'),id=(document.getElementById('debtForm')||{}).dataset;
 if(ve&&DVF.dt&&old!==nw){DVF.dt[old]=ve.value||'';let v=DVF.dt[nw]||'';
  if(!v&&nw==='parcelas')v=dvProx(((S.debts||[]).find(x=>id&&x.id===id.id))||{});
  if(!v&&nw==='mensal'){v=dvProxPlano();DVF.auto.mensal=v}
  ve.value=v}
 try{VIO.hap('sel')}catch(x){}dvPoe();const f=document.querySelector(`#dfPagar [data-f="${nw}"] input`);if(f&&!f.value)setTimeout(()=>{try{f.focus({preventScroll:true})}catch(x){}},60)},true);
document.addEventListener('submit',e=>{if(e.target.id!=='debtForm')return;const fm=e.target,s=document.getElementById('dfNivel');
 const v=s?+s.value||3:null,inp=document.getElementById('dfPrio'),urg=document.getElementById('dfUrg');
 if(v){if(inp)inp.value=String(v);if(urg)urg.checked=v===1}
 const seg=document.getElementById('dfForma'),ex=v?{nivel:v}:{};
 if(seg){const fo=seg.dataset.v||'dito',nl=document.getElementById('dfNext'),pix=String((document.getElementById('dfPix')||{}).value||'').trim().slice(0,200),di=document.getElementById('dfPagarDica');
  const para=t=>{e.preventDefault();e.stopImmediatePropagation();WEBX.debtExtra=null;if(di){di.textContent=t;di.classList.add('err')}try{VIO.hap('erro')}catch(x){}};
  const tf=fm.querySelector('#dfTotal'),pf=fm.querySelector('#dfPaid'),d0=(S.debts||[]).find(x=>x.id===fm.dataset.id)||{};
  ex.pix=pix;
  const ve=document.getElementById('dfVence'),dt=/^\d{4}-\d{2}-\d{2}$/.test(ve&&ve.value||'')?ve.value:'',temRem=()=>(num(tf.value)||0)-(num(pf.value)||0)>0;
  if(fo==='parcelas'){const n=parseInt(String(fm.querySelector('#dfParcN').value).replace(/\D/g,''))||0,pv=num(fm.querySelector('#dfParcV').value)||0;
   if(!(n>0&&n<=480&&pv>0))return para('Diga quantas parcelas faltam e o valor de cada uma.');
   const fal=dvR2(n*pv);let tot=num(tf.value)||0,paid=num(pf.value)||0;
   if(!tot)tot=dvR2(paid+fal);else if(Math.abs((tot-paid)-fal)>.5){if(tot>=fal)paid=dvR2(tot-fal);else tot=dvR2(paid+fal)}
   tf.value=dvBr(tot);pf.value=dvBr(paid)||'0';if(nl)nl.value=dt||dvProx(d0);
   const due=fm.querySelector('#dfDue');if(due)due.value=`${n}x de ${dvBRL(pv)}`;
   Object.assign(ex,{forma:'parcelas',parcN:n,parcV:dvR2(pv),mesV:null,ate:null,mesFixo:null,diaAuto:null,degraus:null})}
  else if(fo==='mensal'){const mv=num(fm.querySelector('#dfMesV').value)||0;
   if(!(mv>0))return para('Diga quanto pode pagar por mês.');
   if(!temRem())return para('Diga o valor da dívida pra eu calcular os pagamentos.');
   if(nl)nl.value=dt||dvProxPlano();
   Object.assign(ex,{forma:'mensal',mesV:dvR2(mv),ate:null,mesFixo:'v',parcN:null,parcV:null,diaAuto:!dt||dt===DVF.auto.mensal,...(dvDegraus(d0)&&dvR2(mv)===dvR2(+d0.mesV||0)?{diaAuto:!!d0.diaAuto}:{degraus:null})})}
  else if(dt){ // Dito decide com a data que vence: divide até lá (o "quitar até")
   if(!temRem())return para('Diga o valor da dívida pra eu calcular os pagamentos até essa data.');
   // a dívida que já estava com prazo segue do pagamento em que está (não volta um mês já pago)
   let pm0=null;try{pm0=dvForma(d0)==='mensal'&&!dvPrazoVelho(d0)?dvMes(d0):null}catch(x){}
   if(nl)nl.value=pm0?pm0.next:dvProxPlano();
   Object.assign(ex,{forma:'mensal',mesFixo:'ate',ate:dt,mesV:null,parcN:null,parcV:null,diaAuto:true,degraus:null})}
  else{if(nl)nl.value='';Object.assign(ex,{forma:'dito',parcN:null,parcV:null,mesV:null,ate:null,mesFixo:null,diaAuto:null,degraus:null})}}
 if(Object.keys(ex).length)WEBX.debtExtra={...(WEBX.debtExtra||{}),...ex}},true);

/* ---------- o nível e o jeito de pagar no cartão e na página da dívida ---------- */
{const _rd=renderDebts;renderDebts=function(){const r=_rd.apply(this,arguments);try{
  const c=document.querySelector('#vDebts .vdcard[data-debt]'),d=c&&(S.debts||[]).find(x=>x.id===c.dataset.debt);if(!d)return r;
  let w=c.querySelector('.vdpri');if(!w){w=document.createElement('span');w.className='vdpri';const f=c.querySelector('.vfine');if(f)f.after(w);else c.appendChild(w)}
  if(w.dataset.pri!==String(nivelDe(d))){w.dataset.pri=String(nivelDe(d));w.innerHTML=pChip(d)}
 }catch(x){console.warn('prioridade',x)}return r}}
function dvComo(d){const fo=dvForma(d);
 if(fo==='parcelas'){const p=dvParc(d);return {ic:'calendar',t:p.n===1?`Última parcela: ${dvBRL(p.v)}`:`Faltam ${p.n} parcelas de ${dvBRL(p.v)}`,s:p.n===1?venceS(p.next):`A próxima ${dayLongS(p.next)} · a última em ${dvMesNome(p.fim)}`,at:`data-vpg="${esc(d.id)}" data-on="${esc(p.next)}"`,cta:'Pagar a parcela'}}
 let ag=null;try{ag=PLANO.agora()}catch(e){}
 const conta=()=>{try{return ag?ag.porque(d.id):[]}catch(e){return []}};
 if(fo==='mensal'){const p=dvMes(d);if(!p)return null;const a=ag&&ag.ap.find(z=>z.x.id===d.id);
  const sb=dvProxDegrau(d,p),rv=d.negociado&&/^\d{4}-\d{2}$/.test(d.negociado.rever||'')?d.negociado.rever:'';
  return {ic:'calendar',t:p.prazo?`${dvBRL(p.v)} por mês pra quitar até ${dvDiaMes(p.ate)}`:`${dvBRL(p.v)} por mês${sb?' agora':''}`,s:sb?`Sobe pra ${dvBRL(+sb.v)} em ${dvMesNome(sb.de)} · o próximo ${dayLongS(p.next)}${rv?' · rever o acordo em '+dvMesNome(rv):' · o último em '+dvMesNome(p.fim)}`:`${p.n>1?p.n+' pagamentos':'1 pagamento'} · o próximo ${dayLongS(p.next)}${rv?' · rever o acordo em '+dvMesNome(rv):p.n>1?' · o último em '+dvMesNome(p.fim):''}`,
   w:a?`Não cabe no que sobra: faltam ${dvBRL(a.falta)} por mês.${a.fit?' O prazo mais perto que cabe é '+dvDiaMes(a.fit.ate)+'.':''}`:'',conta:conta(),at:`data-vpg="${esc(d.id)}" data-on="${esc(p.next)}"`,cta:'Pagar o mês'}}
 if(fo==='acordo')return null;
 if(!ag)return null;const k=(ag.al[0]||{})[d.id]>=1?0:(ag.al[1]||{})[d.id]>=1?1:-1,fim=ag.fim[d.id];
 const on=k<0?'':k===0?(dvNoMes(0,ag.dia)<TODAY?dvNoMes(0,31):dvNoMes(0,ag.dia)):dvNoMes(1,ag.dia);
 const ct=ag.txt(d.id,true),cr=ag.cron(d.id),acaba=fim&&!(cr&&cr.main.ate===cr.fim);
 return {ic:'sparkle',t:k<0?'O Dito decide':`${k===0?'Este mês':'Em '+MES[pd(on).getMonth()]}: ${dvBRL(ag.al[k][d.id])}`,s:ct?`${ct.charAt(0).toUpperCase()+ct.slice(1)}${acaba?' · acaba em '+dvMesNome(fim,true):''}`:k<0?(fim?`No roteiro, ela acaba em ${dvMesNome(fim)}`:'Ela entra no plano depois das que vêm antes'):`O Dito decide pelo plano${fim?' · acaba em '+dvMesNome(fim):''}`,
  conta:conta(),at:k<0?'data-vpage="roteiro"':`data-vpg="${esc(d.id)}" data-on="${esc(on)}"`,cta:k<0?'Ver o roteiro':'Pagar'}}
const dayLongS=iso=>{const r=Math.round((pd(iso)-pd(TODAY))/864e5);return r===0?'vence hoje':r===1?'vence amanhã':r<0?'venceu dia '+pd(iso).getDate()+' de '+MES[pd(iso).getMonth()]:'dia '+pd(iso).getDate()+' de '+MES[pd(iso).getMonth()]};
const venceS=iso=>{const t=dayLongS(iso);return /^venc/.test(t)?t.charAt(0).toUpperCase()+t.slice(1):'Vence '+t}; // sozinha na frase: "Venceu dia 18", "Vence hoje", "Vence dia 5"
{const _dv=debtView;debtView=function(id){const r=_dv(id);try{const d=(S.debts||[]).find(x=>x.id===id),sb=document.getElementById('sheetBody');
  if(d&&sb&&d.status!=='quitada'&&!sb.querySelector('.vdpri')){const ms=sb.querySelectorAll('.vdmeta'),ref=sb.querySelector('.vdamt')||ms[ms.length-1];
   // a lista de baixo fala a mesma língua do cartão: o prazo de verdade e o nível de prioridade
   for(const it of sb.querySelectorAll('dl.dl>div')){const dt=it.querySelector('dt'),dd=it.querySelector('dd');if(!dt||!dd)continue;const k=dt.textContent.trim();
    if(k==='Prazo'){const fo=dvForma(d),pm=fo==='mensal'?dvMes(d):null,pp=fo==='parcelas'?dvParc(d):null;
     dd.textContent=pm&&pm.prazo?'Até '+dvDiaMes(pm.ate):pm?dvBRL(pm.v)+' por mês'+(pm.vAt?', em degraus':''):pp?`${pp.n}x de ${dvBRL(pp.v)}`:fo==='acordo'?'Acordo':'O Dito decide'}
    else if(k==='Prioridade'){try{dd.textContent=pNome(d)}catch(x){}}}
   // a etiqueta da prioridade já diz "Não pode atrasar": a frase antiga, embaixo, sai
   if(ref)for(const z of sb.querySelectorAll('p.dsub'))if(z.textContent.trim()==='Não pode atrasar')z.remove();
   if(ref){const c=dvComo(d);ref.insertAdjacentHTML('afterend',`<div class="vdpri">${pChip(d)}</div>`+(c?`<div class="vcard dvcomo">${VIO.icon(c.ic,'var(--v-act)')}<div class="dvcomo-t"><strong>${esc(c.t)}</strong><small>${esc(c.s)}</small>${c.w?`<small class="dvcomo-w">${esc(c.w)}</small>`:''}${c.conta&&c.conta.length?`<details class="dvcomo-d"><summary>De onde vem essa conta</summary><ul>${c.conta.map(l=>`<li>${esc(l)}</li>`).join('')}</ul></details>`:''}${VIO.B(c.at,esc(c.cta),'vpill on')}</div></div>`:''))}}
 }catch(x){console.warn('prioridade',x)}return r}}

/* ---------- a página de um pagamento: quanto, quando, o Pix e o "Paguei" ---------- */
(function(){const V=window.VIO;if(!V)return;const {VI,B,panel,row,V_page,PG,back,hap,cash,money,diaMes,dayLong}=V;
 const quando=x=>{if(x.done)return 'Pago';if(x.plano)return 'Até '+dayLong(x.on);const r=Math.round((pd(x.on)-pd(TODAY))/864e5);
  return r===0?'Vence hoje':r===1?'Vence amanhã':r<0?(r===-1?'Venceu ontem':'Venceu há '+(-r)+' dias'):'Vence '+dayLong(x.on)};
 PG.pagar=function(id,on){const {d,x}=dvAchar(id,on);if(!d||!x){toast('Esse pagamento saiu da agenda');return}
  const naF=!!x.naFatura,late=!x.done&&!x.plano&&!naF&&x.on<TODAY,p=x.pg==='parc'?dvParc(d):x.pg==='mes'?dvMes(d):null,edit=!x.done&&x.pg!=='parc';
  let info='';
  if(x.pg==='parc'&&p&&!x.done)info=row('','calendar',p.n>1?`Depois desta, faltam ${p.n-1}`:'É a última parcela',p.n>1?'A última em '+dvMesNome(p.fim):'Depois dela, essa dívida acaba','','var(--v-act)',false);
  else if(x.pg==='mes'&&p&&!x.done){let a=null;try{a=PLANO.agora().ap.find(z=>z.x.id===d.id)}catch(e){}
   info=row('','calendar',p.prazo?`Pra quitar até ${dvDiaMes(p.ate)}`:`Quita em ${dvMesNome(p.fim)}`,`${p.n>1?p.n+' pagamentos de '+dvBRL(p.v)+', o último em '+dvMesNome(p.fim):'É o último pagamento'}${a?' · não cabe no que sobra: faltam '+dvBRL(a.falta)+' por mês':''}`,'','var(--v-act)',false)}
  else if(x.plano&&!x.done){let fim=null,ct='';try{const ag=PLANO.agora();fim=ag.fim[d.id];ct=ag.txt(d.id)}catch(e){}info=row('','sparkle','Do plano deste mês',`Pela prioridade (${pNome(d).toLowerCase()}) e pelos juros${ct?' · '+ct:''}${fim?' · ela acaba em '+dvMesNome(fim):''}`,'','var(--v-act)',false)}
  const pix=x.pix&&!x.done?`<div class="vcard dvp-pix">${V.icon('bank','var(--v-mint)')}<div><strong>Vi um Pix de ${cash(x.pix.v)} em ${dayLong(x.pix.on)}</strong><small>${esc(x.pix.nome||'Pix')}. Foi esse pagamento?</small>
<div class="dvp-bt">${B(`data-dvfoi="${esc(id)}|${esc(on)}"`,VI('check',16)+'Foi sim','vpill on')}${B(`data-dvnao="${esc(id)}|${esc(x.pix.id)}"`,'Não foi','vpill')}</div></div></div>`:'';
  const cop=row(`data-dvcopy="v" data-v="${esc(String(dvR2(x.amount)))}"`,'doc','Copiar o valor',esc(cash(x.amount)),'','var(--v-act)',false)
   +(d.pix?row('data-dvcopy="k"','key',/^\d[\d .]{30,}$/.test(d.pix)?'Copiar o código do boleto':'Copiar a chave Pix',esc(String(d.pix).slice(0,40)),'','var(--v-act)',false):'');
  const h=`<h1 class="ftitle">${esc(d.name)}</h1><p class="vlead" style="margin-top:6px">${esc(x.sub||'Pagamento')}</p>
<div class="vdamt dvp-amt">${money(x.amount)}</div>
<div class="vdmeta"><span class="${late?'vcoral':''}">${esc(quando(x))}</span>${x.done?'':pChip(d)}</div>
${pix}
${naF?`${panel(info)}<p class="vfine dvp-fim">${VI('card',14)}Essa parcela vem na fatura do cartão. Pagando a fatura, ela está paga: eu vejo no banco e ando a dívida sozinho.</p>`
 :x.done?'':`${edit?`<label class="vfield dvp-v">Quanto você pagou<input class="vin" id="dvpV" inputmode="decimal" autocomplete="off" value="${esc(String(dvR2(x.amount)).replace('.',','))}"></label>`:''}${panel(cop+info)}
<p class="vfine dvp-fim">${VI('lock',14)}O Desatou só lê o banco: o Pix você faz no app do seu banco. Depois toque em Paguei.</p>`}
<p class="verr" id="dvpErr" role="alert"></p>
<div class="vbottom">${x.done||naF?'':B(`data-dvpaguei="${esc(id)}|${esc(on)}"`,VI('check',18)+'Paguei','vbtn p')}${B(`data-dvver="${esc(id)}"`,'Ver a dívida','vbtn s')}</div>`;
  V_page('pagar:'+id+':'+on,x.done?'Pagamento':x.pg==='parc'?'Parcela':'Pagamento',h,{reopen:()=>PG.pagar(id,on)})};
 const par=s=>{const i=String(s||'').indexOf('|');return [s.slice(0,i),s.slice(i+1)]};
 document.addEventListener('click',async e=>{const t=e.target.closest&&e.target.closest('[data-vpg],[data-dvpaguei],[data-dvfoi],[data-dvnao],[data-dvcopy],[data-dvver]');if(!t)return;
  e.preventDefault();e.stopImmediatePropagation();const ds=t.dataset;
  if(ds.vpg!=null){hap('leve');PG.pagar(ds.vpg,ds.on);return}
  if(ds.dvver!=null){debtView(ds.dvver);return}
  if(ds.dvcopy!=null){const k=document.querySelector('#sheetBody [data-dvver]'),d=k&&(S.debts||[]).find(x=>x.id===k.dataset.dvver);
   const txt=ds.dvcopy==='v'?(+ds.v).toFixed(2).replace('.',','):String((d&&d.pix)||'');if(!txt)return;
   try{await navigator.clipboard.writeText(txt);hap('ok');toast(ds.dvcopy==='v'?'Valor copiado: '+txt:'Copiado. Cole no app do banco')}catch(x){toast('Não deu pra copiar: '+txt)}return}
  if(ds.dvnao!=null){const [id,tx]=par(ds.dvnao),d=(S.debts||[]).find(x=>x.id===id);if(!d)return;t.disabled=true;
   await put('debts',id,{...d,id:undefined,pixNao:[...(d.pixNao||[]),tx].slice(-30),updatedAt:Date.now()});
   const c=t.closest('.dvp-pix');if(c)c.remove();hap('leve');toast('Certo, não era esse');return}
  if(ds.dvfoi!=null||ds.dvpaguei!=null){const [id,on]=par(ds.dvfoi!=null?ds.dvfoi:ds.dvpaguei),{d,x}=dvAchar(id,on),err=document.getElementById('dvpErr');if(!d||!x||x.done)return;
   const vin=document.getElementById('dvpV');let v=ds.dvfoi!=null&&x.pix?x.pix.v:vin?num(vin.value):+x.amount;
   if(!(v>0)){if(err)err.textContent='Diga quanto você pagou.';return}
   t.disabled=true;const ok=await dvPaguei(d,x,v,ds.dvfoi!=null&&x.pix?x.pix.id:null);t.disabled=false;
   if(ok){hap('ok');back()}else if(err)err.textContent='Não deu pra registrar agora. Tenta de novo.'}},true);
})();
if(window.GWdev)setTimeout(()=>{if(window.GWdev)window.GWdev.divida={forma:id=>dvForma((S.debts||[]).find(x=>x.id===id)),parc:id=>dvParc((S.debts||[]).find(x=>x.id===id)),mes:id=>dvMes((S.debts||[]).find(x=>x.id===id)),
 itens:(a,b)=>dvItens(pd(a),pd(b)),pix:(id,on)=>{const r=dvAchar(id,on);return r.x&&r.x.pix||null},nivel:id=>nivelDe((S.debts||[]).find(x=>x.id===id)),
 edit:id=>debtEdit(id),view:id=>debtView(id),fecha:()=>closeSheet(),extra:()=>WEBX.debtExtra,sett:()=>sett(),ia:()=>(S.debts||[]).map(d=>dvTextoIA(d))}},0);
