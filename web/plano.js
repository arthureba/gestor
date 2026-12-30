/* ================= DESATOU · Seu perfil e roteiro =================
   Página do perfil mais a fundo: o perfil e os traços, como a pessoa está hoje e o roteiro de
   3 meses, 6 meses, 1 ano, 3 anos e 5 anos, feito com o que ela contou no primeiro acesso e com
   as dívidas e os sonhos do app. O dinheiro do plano segue a regra do app ("Dividir entrada").
   Conta simples: sem juros novos (as dívidas caras renegociadas no começo) e sem rendimento.
   "Onde investir" é educação financeira, não recomendação de produto.
   Abre sozinha no fim do primeiro acesso e fica em Meu perfil. Desde o desenho 08-01 são três abas:
   Hoje, Raio-X e Roteiro. As peças e o movimento ficam no web/perfil.js. */
(function(){
const V=window.VIO;if(!V||typeof PERFIS==='undefined')return;
const {VI,B,V_page,PG,MESL}=V;
let CENT=false; // em "Seu perfil" e na página da dívida a estimativa também sai com centavos (R$ 4.800,00); nas outras telas, sem
const cash=n=>V.cash(Math.round(Number(n)||0),!CENT);
const certo=n=>CENT?V.cash(Number(n)||0):cash(n); // valor combinado (parcela, prazo): os centavos são os de verdade
const r10=x=>Math.round(x/10)*10,r100=x=>Math.round(x/100)*100;
const pc=x=>Math.max(0,Math.min(100,Math.round((Number(x)||0)*100)));
const BARATAS=['financiamento','consignado']; // juros baixos e parcelas longas: seguem nas parcelas
const H=[3,6,12,36,60];
const HAB={recomeco:'Pagar as contas fixas no dia em que o dinheiro cai',impulso:'Esperar 24 horas antes de comprar o que não tava no plano',
 foco:'Contar pro Dito o gasto que foge do controle e escolher a meta',explorador:'Transformar a viagem em meta com data na aba Sonhos',
 construtor:'Separar o dinheiro do plano no dia em que ele cai',onda:'Viver da média da renda e guardar o que passar dela'};

/* ---------- perfis mais variados: o estado de hoje (no vermelho) pesa menos que o comportamento ---------- */
try{Object.assign(PESO.hoje,{vermelho:{recomeco:2},zero:{impulso:1,recomeco:1}});
 Object.assign(PESO.pega,{cartao:{impulso:2},dividas:{recomeco:1}});Object.assign(PESO.motivo,{dividas:{recomeco:1}});
 const ORD=['foco','onda','explorador','impulso','recomeco','construtor'];
 perfilDe=function(a){const s={recomeco:0,impulso:0,foco:0,explorador:0,construtor:0,onda:0},add=o=>{for(const k in o||{})s[k]+=o[k]};
  add(PESO.hoje[a.hoje]);for(const g of ['pega','motivo','entra'])for(const v of a[g]||[])add(PESO[g][v]);if(a.varia)s.onda+=2;
  // empate: fica o perfil que vem do jeito de lidar com o dinheiro, não da situação de hoje
  const r=Object.entries(s).sort((x,y)=>y[1]-x[1]||ORD.indexOf(x[0])-ORD.indexOf(y[0])),tipo=r[0][1]>0?r[0][0]:'construtor';
  return {tipo,tracos:r.slice(1).filter(([,v])=>v>=2&&v>=r[0][1]*.4).slice(0,2).map(([k])=>k)}}}catch(x){console.warn('perfis',x)}

function mesAno(h){const d=new Date(NOW.getFullYear(),NOW.getMonth()+h,1);return MESL[d.getMonth()]+' de '+d.getFullYear()}
function prazo(m){const a=Math.floor(m/12),r=m%12;return (a?a+(a>1?' anos':' ano'):'')+(a&&r?' e ':'')+(r?r+(r>1?' meses':' mês'):'')}
function idadeEm(nasc,h){if(!/^\d{4}-\d{2}-\d{2}$/.test(String(nasc||'')))return null;const n=new Date(nasc+'T12:00:00'),t=new Date(NOW.getFullYear(),NOW.getMonth()+h,NOW.getDate());
 let a=t.getFullYear()-n.getFullYear();if(t.getMonth()<n.getMonth()||(t.getMonth()===n.getMonth()&&t.getDate()<n.getDate()))a--;return a>=10&&a<=110?a:null}
const lista=a=>a.length<2?(a[0]||''):a.slice(0,-1).join(', ')+' e '+a[a.length-1];

/* ---------- o que o banco mostrou: os meses fechados ----------
   Entrada: o que caiu nas contas (sem transferência entre as próprias contas, resgate, empréstimo ou estorno).
   Sobra: entrada menos o que saiu, sem contar o que a pessoa pagou de dívida pelo plano (isso é o plano, não gasto).
   Só entram meses com dado do mês quase todo. */
const NAO_E=/Invest|Loan|Financ|Same person|Mesma titularidade|Credit card payment|Pagamento de fatura/i;
const catDe=t=>String(t.category||'')+' '+String(t.subcategory||'');
let MEDE={k:'',v:null};
function mede(){const all=[...(S.txHist||[]),...(S.txPrev||[]),...(S.tx||[])];
 const k=all.length+'|'+YM+'|'+Object.keys((S.settings||{}).passou||{}).length+'|'+(S.debts||[]).reduce((a,d)=>a+(d.payments||[]).length,0);if(MEDE.k===k)return MEDE.v;
 const por={},vistos=new Set();
 for(const t of all){if(!t)continue;const id=String(t.transaction_id||t.id||'');if(id){if(vistos.has(id))continue;vistos.add(id)}
  const d=String(t.date||'').slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(d))continue;const mo=d.slice(0,7);if(mo>=YM)continue;
  const z=por[mo]||(por[mo]={ent:0,sai:0,n:0,d0:31,d1:0,maior:null,plano:0}),dia=+d.slice(8,10);z.n++;z.d0=Math.min(z.d0,dia);z.d1=Math.max(z.d1,dia);
  if(t.internal)continue;const v=val(t),c=catDe(t);
  if(t.type==='INFLOW'){if(t.account_type==='CREDIT'){if(!/Credit card payment|Pagamento/i.test(c))z.sai-=v;continue}
   if(NAO_E.test(c))continue;z.ent+=v;if(!z.maior||v>z.maior.v)z.maior={v,dia}}
  else if(t.type==='OUTFLOW'&&!/Invest|Same person|Mesma titularidade/i.test(c))z.sai+=v}
 for(const d of S.debts||[])for(const p of d.payments||[]){if(!p||p.k==='parc')continue;const z=por[String(p.at||'').slice(0,7)];if(z)z.plano+=+p.v||0}
 const ms=Object.entries(por).filter(([,z])=>z.n>=5&&z.d0<=10&&z.d1>=20&&z.ent>0).sort((a,b)=>a[0].localeCompare(b[0])).slice(-6);
 let v=null;
 if(ms.length){const ent=ms.map(([,z])=>z.ent),sob=ms.map(([,z])=>z.ent-Math.max(0,z.sai-z.plano)),md=a=>a.reduce((x,y)=>x+y,0)/a.length;
  const R=md(ent),lo=Math.min(...ent),hi=Math.max(...ent),dias=ms.map(([,z])=>z.maior&&z.maior.dia).filter(Boolean).sort((a,b)=>a-b);
  v={n:ms.length,meses:ms.map(([m])=>m),R,G:md(sob),lo,hi,varia:ms.length>=2&&(hi-lo)/Math.max(1,R)>.3,tot:ent.reduce((x,y)=>x+y,0),dia:dias.length?dias[Math.floor(dias.length/2)]:null}}
 MEDE={k,v};return v}
/* ---------- quando o dinheiro entra ----------
   Junta as entradas por quem pagou (o nome que vem com a transação) e vê quais se repetem nos meses.
   A renda do plano é a que se repete e pesa mais; com um mês só, vale a que parece salário (SALÁRIO,
   FOLHA, PROVENTOS) ou a maior. Ordem: o dia que a pessoa escolheu, a renda que se repete no banco,
   o "a receber" fixo da agenda, a do banco que parece salário, e por último dia 10. */
const SAL=/SALARIO|FOLHA|PROVENTO|REMUNERA|ADIANTAMENTO|PRO LABORE|PROLABORE/;
let RD={k:'',v:null};
function rendaDia(){const st=sett()||{},esc_=+st.diaRenda;
 if(esc_>=1&&esc_<=31)return {dia:esc_,fonte:'voce',nome:''};
 const all=[...(S.txHist||[]),...(S.txPrev||[]),...(S.tx||[])],k=all.length+'|'+TODAY+'|'+(S.agenda||[]).length+'|'+Object.keys((S.settings||{}).passou||{}).length;
 let banco=RD.k===k?RD.v:null;
 if(RD.k!==k){const por={},tot={},vistos=new Set();
  for(const t of all){if(!t||t.type!=='INFLOW'||t.internal||t.account_type==='CREDIT')continue;const id=String(t.transaction_id||t.id||'');if(id){if(vistos.has(id))continue;vistos.add(id)}
   if(NAO_E.test(catDe(t)))continue;const d=String(t.date||'').slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||d>TODAY)continue;const v=val(t);if(v<50)continue;
   const quem=nrm(nameOf(t)).replace(/[^A-Z ]/g,' ').split(/\s+/).filter(w=>w.length>1).slice(0,3).join(' ')||'ENTRADA',mo=d.slice(0,7);
   const z=por[quem]||(por[quem]={quem,nome:typeof nameOf==='function'?nameOf(t):quem,ms:{},sal:false});(z.ms[mo]=z.ms[mo]||[]).push({dia:+d.slice(8,10),v});z.sal=z.sal||SAL.test(nrm(String(t.description||'')));tot[mo]=(tot[mo]||0)+v}
  const fs=Object.values(por).map(z=>{const ms=Object.keys(z.ms),dias=ms.map(m=>z.ms[m].reduce((a,x)=>x.v>a.v?x:a).dia).sort((a,b)=>a-b);
   return {...z,n:ms.length,dia:dias[Math.floor((dias.length-1)/2)],peso:ms.reduce((a,m)=>a+z.ms[m].reduce((s,x)=>s+x.v,0)/(tot[m]||1),0)/ms.length}}).filter(z=>z.peso>=.15);
  const rep=fs.filter(z=>z.n>=2).sort((a,b)=>b.peso-a.peso)[0]||null,um=fs.filter(z=>z.sal).sort((a,b)=>b.peso-a.peso)[0]||fs.sort((a,b)=>b.peso-a.peso)[0]||null;
  banco={rep,um};RD={k,v:banco}}
 if(banco&&banco.rep)return {dia:banco.rep.dia,fonte:'banco',nome:banco.rep.nome};
 const r=(S.agenda||[]).filter(a=>a.kind==='receber'&&a.recurring==='monthly'&&/^\d{4}-\d{2}-\d{2}$/.test(a.date||'')).sort((a,b)=>(+b.amount||0)-(+a.amount||0))[0];
 if(r)return {dia:pd(r.date).getDate(),fonte:'agenda',nome:String(r.title||'')};
 if(banco&&banco.um)return {dia:banco.um.dia,fonte:'banco',nome:banco.um.nome};
 return {dia:null,fonte:'padrao',nome:''}}
// o dia do plano: o dia seguinte ao que o dinheiro cai (sem saber, dia 10)
function diaPlano(){const r=rendaDia();return r.dia?Math.min(31,r.dia+1):10}
const ymOff=t=>{const d=new Date(NOW.getFullYear(),NOW.getMonth()+t,1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')};
const qm=m=>mesAno(m-1); // o mês em que acontece (m conta a partir de 1: o mês de agora)
const mesC=ym=>{const [y,m]=ym.split('-');return MESL[+m-1].slice(0,3).toLowerCase()+'/'+y.slice(2)};

/* ---------- o que entra na conta ---------- */
function base(){const p=(sett()||{}).perfil||null,a=(p&&p.respostas)||{};
 const Rd=+((p&&p.renda)??a.renda)||0,Gd=Math.max(0,+((p&&p.sobra)??a.sobra)||0),me=mede();
 let Ru=Rd,Gu=Gd,w=0;
 if(me&&me.R>0){w=me.n>=3?1:me.n===2?.75:.5;Ru=Rd>0?Rd*(1-w)+me.R*w:me.R;Gu=Rd>0?Gd*(1-w)+Math.max(0,me.G)*w:Math.max(0,me.G)}
 const R=Ru,R0=R>0?R:MSALMIN,G0=Gu,G=Math.min(G0,r10(R0*.8)); // nas contas, a sobra vai até 80% da renda
 const varia=!!((p&&p.varia)||a.varia||(p&&p.tipo==='onda')||(me&&me.varia));
 const alvo=Math.max(G,r10(R0*.10)),lazer=r10(R0*.05);           // meta: 10% da renda pro plano (ou o que já sobra, se for mais)
 const gastos=Math.max(R0-G,R0*.6),resAlvo=Math.max(500,r100(gastos*(varia?6:3)));
 const rule=sett().rule||{debt:70,reserve:20,free:10,reserveCap:3000},capR=Math.min(+rule.reserveCap||3000,resAlvo);
 const ativas=(S.debts||[]).filter(d=>d.status!=='quitada'&&remOf(d)>0);
 const fixas=[],mensais=[],caras=[],baratas=[],pagoMes={};let jaPago=0;
 for(const d of ativas){let fo='dito',nv=3;try{fo=dvForma(d);nv=nivelDe(d)}catch(x){}const nome=String(d.name||'Dívida').trim(),b0={id:d.id,nome,fam:mFam(d)[0],nv};
  try{if(fo==='parcelas'){const q=dvParc(d);if(q){fixas.push({...b0,v:q.v,n:q.n,ini:Math.max(0,dvOff(q.next)),rem:Math.round(q.n*q.v*100)/100,atr:q.next<TODAY&&!d.naFatura,naF:!!d.naFatura});continue}}}catch(x){}
  for(const x of d.payments||[])if(x&&x.k!=='parc'&&String(x.at||'').slice(0,7)===YM)pagoMes[d.id]=(pagoMes[d.id]||0)+(+x.v||0);
  try{if(fo==='mensal'){const q=dvMes(d);if(q){mensais.push({...b0,v:q.v,rem:remOf(d),ini:Math.max(0,dvOff(q.next)),escolha:q.prazo?'ate':'v',ate:q.ate,prazo:q.prazo,n:q.n,next:q.next,fimOn:dvDataMes(q,q.n-1),...(q.vAt?{vt:q.vAt,vo:dvOff(q.next)}:{})});continue}}
   if(fo==='acordo'){const q=dvAcordo(d);if(q){mensais.push({...b0,v:q.v,rem:q.rem,ini:Math.max(0,dvOff(q.next)),acordo:true});continue}}}catch(x){}
  if(BARATAS.includes(mFam(d)[0])){baratas.push(d);continue}
  caras.push({...b0,rem:remOf(d),j:+(mJuros(d)??0)||0})}
 caras.sort((x,y)=>x.nv-y.nv||y.j-x.j||x.rem-y.rem);                // primeiro o nível que a pessoa escolheu, depois o juro mais alto
 // parcelas no cartão achadas no banco (as que não viraram dívida): seguem como parcelas, fora do plano até acabar
 try{if(typeof pcSoltas==='function')for(const c of pcSoltas())fixas.push({id:'pc:'+c.k,nome:c.nome,fam:'cartao',nv:3,v:c.v,n:c.falta,ini:Math.max(0,dvOff(c.next)),rem:c.rem,atr:false,cartao:true})}catch(x){}
 for(const x of [...mensais,...caras])jaPago+=pagoMes[x.id]||0;
 const sonho=(S.dreams||[]).filter(d=>!d.done&&(+d.cost||0)>0).sort(dOrd)[0]||null; // o mesmo primeiro da fila que a aba Sonhos mostra
 return {p,a,R,R0,G,G0,Rd,Gd,me,w,varia,alvo,lazer,gastos,resAlvo,capR,rule,ativas,fixas,mensais,caras,baratas,todas:[...fixas,...mensais,...caras],sonho,
  m0:NOW.getDate()>20?1:0,jaPago,pagoMes}}

/* ---------- mês a mês, 5 anos (t=0 é o mês de agora) ----------
   O dinheiro do plano é o que sobra de verdade, todo mês (a meta de 10% da renda não entra na conta: fica num "e se").
   Parcelas: já estão no orçamento da pessoa e seguem nas datas delas; quando uma acaba, o valor dela vai pro plano.
   O plano começa neste mês até o dia 20 (depois, no mês que vem) e, neste mês, desconta o que já foi pago.
   Do dinheiro do plano: primeiro o valor por mês que a pessoa escolheu (e os acordos); o resto segue a regra do app
   (dívidas / reserva até o colchão / sonho), com as dívidas na ordem do nível e do juro; colchão cheio, a parte dele vai pras dívidas.
   Sem dívida: reserva completa, depois o sonho, depois o futuro (uma parte sempre pro sonho). */
function simula(b,o){o=o||{};const pD=(+b.rule.debt||70)/100,pR=(+b.rule.reserve||20)/100,pF=Math.max(0,1-pD-pR);
 const fx=b.fixas.map(d=>({...d})),ms=b.mensais.map(d=>({...d})),ds=b.caras.map(d=>({...d})),todas=[...fx,...ms,...ds];
 const tot=todas.reduce((x,d)=>x+d.rem,0),cost=b.sonho?+b.sonho.cost:0;
 let res=0,son=b.sonho?Math.min(+b.sonho.saved||0,cost):0,fut=0,T=0;
 const pagas={},snap={},al=Array.from({length:60},()=>({})),aperto={},faltou={},falta=Array(60).fill(0);let livre=todas.length?null:0,resMes=null,sonMes=b.sonho?(son>=cost?0:null):null;
 const mais=o.mais||0,cap=()=>b.G+mais; // o que sobra de verdade, todo mês (a meta de 10% fica num "e se")
 const marca=(x,s)=>{if(s>.005)al[T][x.id]=(al[T][x.id]||0)+s};
 const poe={div:v=>{for(const x of ds){if(v<=.005)break;if(x.rem<=.005)continue;const s=Math.min(x.rem,v);x.rem-=s;v-=s;marca(x,s)}return v},
  col:v=>{const s=Math.min(Math.max(0,b.capR-res),v);res+=s;return v-s},res:v=>{const s=Math.min(Math.max(0,b.resAlvo-res),v);res+=s;return v-s},
  son:v=>{if(!b.sonho)return v;const s=Math.min(Math.max(0,cost-son),v);son+=s;return v-s},fut:v=>{fut+=v;return 0}};
 const vai=(v,ord)=>{for(const k of ord){if(v<=.005)break;v=poe[k](v)}return v};
 for(let t=0;t<60;t++){T=t;const m=t+1;let solto=0;
  for(const x of fx){if(x.fim!=null&&t>x.fim)solto+=x.v;if(x.rem<=.005||t<x.ini)continue;const s=Math.min(x.rem,x.v);x.rem-=s;if(x.rem<=.005){x.rem=0;x.fim=t}}
  let pool=t<b.m0?0:cap()+solto;if(t===0)pool=Math.max(0,pool-b.jaPago);
  if(t===b.m0&&o.extra)vai(o.extra,['div','res','son','fut']);
  // o que a pessoa combinou (o prazo, o valor por mês, o acordo) é pago inteiro, como na agenda; o que passar do que sobra fica
  // marcado como falta, pra mostrar quanto falta e o prazo que cabe. Antes do plano começar, segue a data dela, como as parcelas.
  const pagaMs=x=>{if(x.rem<=.005||t<x.ini)return;const quer=Math.min(x.rem,x.vt?x.vt(t-x.vo):x.v);x.rem-=quer;marca(x,quer);if(t<b.m0)return;
   const s=Math.min(quer,Math.max(0,pool));pool-=quer;if(quer-s>.5){aperto[x.id]=(aperto[x.id]||0)+1;faltou[x.id]=Math.max(faltou[x.id]||0,quer-s);falta[T]+=quer-s}};
  // o que não pode atrasar vai pro topo do plano; depois o valor por mês que a pessoa escolheu
  for(const x of ms)if(x.nv===1)pagaMs(x);
  if(t>=b.m0)for(const x of ds){if(pool<=.005)break;if(x.nv!==1||x.rem<=.005)continue;const s=Math.min(x.rem,pool);x.rem-=s;pool-=s;marca(x,s)}
  for(const x of ms)if(x.nv!==1)pagaMs(x);
  if(pool<0)pool=0;
  if(pool>.005){if(ds.some(x=>x.rem>.005)){const r=vai(pool*pR,['col']);vai(pool*pD+r,['div','res','son','fut']);vai(pool*pF,['son','div','res','fut'])}
   else{vai(pool*pF,['son','res','fut']);vai(pool*(1-pF),['res','son','fut'])}}
  for(const x of todas)if(x.rem<=.005&&pagas[x.id]==null)pagas[x.id]=m;
  if(livre==null&&todas.every(x=>x.rem<=.005))livre=m;
  if(resMes==null&&res>=b.resAlvo-.5)resMes=m;
  if(b.sonho&&sonMes==null&&son>=cost-.5)sonMes=m;
  if(H.includes(m))snap[m]={div:todas.reduce((x,d)=>x+Math.max(0,d.rem),0),res,son,fut,pagas:todas.filter(x=>pagas[x.id]!=null).map(x=>({nome:x.nome,m:pagas[x.id]}))}}
 return {tot,snap,livre,resMes,sonMes,cost,pagas,al,aperto,faltou,falta}}

/* ---------- o prazo (ou o valor por mês) que a pessoa escolheu cabe no que sobra? ----------
   Se não couber: quanto falta por mês, quando ela acaba se o plano cuidar dela (sem prazo),
   e o prazo mais perto que cabe (o valor por mês fica no que sobra pra ela, no mês mais apertado). */
function prazos(b,s){const out=[],dia=diaPlano();
 for(const x of b.mensais){if(x.acordo||x.vt||!s.aperto[x.id])continue;const f=s.faltou[x.id]||0,cabe=Math.max(0,x.v-f),outros=b.mensais.filter(y=>y.id!==x.id);
  const b2={...b,mensais:outros,caras:[...b.caras,{id:x.id,nome:x.nome,fam:x.fam,nv:x.nv,rem:x.rem,j:0}].sort((p,q)=>p.nv-q.nv||q.j-p.j||p.rem-q.rem)};
  const sem=simula(b2).pagas[x.id]??null;
  // o prazo mais perto que cabe: o menor número de meses (a partir do mesmo primeiro pagamento) em que nenhum mês fica faltando
  const tenta=k=>{const v=Math.ceil(x.rem/k*100)/100;return simula({...b,mensais:[...outros,{...x,v}]}).aperto[x.id]?null:v};
  let fit=null,lo=Math.max(1,x.n)+1,hi=60-x.ini;
  if(lo<=hi&&tenta(hi)!=null){while(lo<hi){const mid=(lo+hi)>>1;if(tenta(mid)!=null)hi=mid;else lo=mid+1}const v=tenta(lo);if(v!=null)fit={k:lo,v,ate:dvNoMes(x.ini+lo-1,dia)}}
  out.push({x,falta:f,cabe,sem,fit})}
 return out}
function apTxt(a,b){const x=a.x,m=t=>mesC(ymOff(t)),fimT=x.fimOn?dvDiaMes(x.fimOn):'';
 const t1=x.prazo?`Pra quitar ${x.nome} até ${dvDiaMes(x.ate)}, são ${certo(x.v)} por mês${x.n>1?`, de ${m(x.ini)} a ${m(x.ini+x.n-1)}`:''}.`
  :`Você escolheu pagar ${certo(x.v)} por mês em ${x.nome}${fimT?`, pra quitar em ${fimT}`:''}.`;
 const t2=`Hoje sobram ${cash(b.G)} por mês pro plano${a.cabe<b.G-10?`, e ${cash(b.G-a.cabe)} já vão pro que vem antes dela`:''}: faltam ${certo(a.falta)} por mês.`;
 return [t1,t2]}

/* ---------- a conta de cada dívida: quanto por mês, de quando a quando ---------- */
function cron(s,id){const ps=[];for(let t=0;t<60;t++){const v=(s.al[t]||{})[id]||0;if(v>.5)ps.push([t,v])}if(!ps.length)return null;
 const seg=[];for(const [t,v] of ps){const g=seg[seg.length-1];if(g&&t===g.ate+1&&Math.abs(v-g.soma/g.n)<=Math.max(10,v*.03)){g.ate=t;g.n++;g.soma+=v}else seg.push({de:t,ate:t,n:1,soma:v})}
 for(const g of seg)g.v=g.soma/g.n;
 const main=seg.reduce((a,g)=>g.n>a.n?g:a,seg[0]);
 return {seg,ini:ps[0][0],fim:ps[ps.length-1][0],tot:ps.reduce((a,x)=>a+x[1],0),main}}
function cronTxt(c,curto){if(!c)return '';const m=t=>mesC(ymOff(t)),tr=g=>g.n===1?`${cash(g.v)} em ${m(g.de)}`:`${cash(g.v)} por mês de ${m(g.de)} a ${m(g.ate)}`;
 if(curto)return tr(c.main);
 const seg=c.seg.slice();let ult=null;if(seg.length>1&&seg[seg.length-1].n===1)ult=seg.pop(); // o último mês costuma ser o resto
 const ps=seg.slice(0,2).map(tr);if(seg.length>2)ps.push(`mais ${seg.length-2} ${seg.length-2>1?'trocas':'troca'} de valor no caminho`);if(ult)ps.push(tr(ult));
 return lista(ps)}
// quem recebe do plano antes de ela começar
function antes(s,b,id,c){if(!c)return [];const ids=new Set();for(let t=0;t<c.ini;t++)for(const k in s.al[t]||{})if(k!==id)ids.add(k);
 return [...b.mensais,...b.caras].filter(x=>ids.has(x.id)).map(x=>({nome:x.nome,fim:s.pagas[x.id]!=null?mesC(ymOff(s.pagas[x.id]-1)):''}))}
// de onde vem a conta, em uma frase pra cada passo
function porque(s,b,id){const c=cron(s,id),r=rendaDia(),av=antes(s,b,id,c),out=[],mx=b.mensais.find(x=>x.id===id);
 if(mx){const m=t=>mesC(ymOff(t));
  out.push(mx.prazo?`Você quer quitar até ${dvDiaMes(mx.ate)}: ${certo(mx.rem)} em ${mx.n>1?mx.n+' pagamentos de '+certo(mx.v)+', de '+m(mx.ini)+' a '+m(mx.ini+mx.n-1):'1 pagamento'}.`:`Você escolheu ${certo(mx.v)} por mês: ${mx.n>1?mx.n+' pagamentos, até '+m(mx.ini+mx.n-1):'1 pagamento'}.`);
  out.push(`Eu ponho cada um na agenda no dia ${diaPlano()}, ${r.dia?'logo depois do dia '+r.dia+', que é quando o seu dinheiro cai':'até descobrir o dia que o seu dinheiro cai'}.`);
  if(s.aperto[id]){const a=prazos(b,s).find(z=>z.x.id===id);if(a){out.push(apTxt(a,b)[1]);if(a.fit)out.push(`O prazo mais perto que cabe é ${dvDiaMes(a.fit.ate)}, com ${certo(a.fit.v)} por mês.`)}}
  else out.push(`Cabe no que sobra: ${cash(b.G)} por mês pro plano.`);
  return out}
 out.push(`Sobram ${cash(b.G)} por mês pro plano (${b.me?'o que entrou menos o que saiu no banco':'o que você me contou'}). Eu pago no dia ${diaPlano()}, ${r.dia?'logo depois do dia '+r.dia+', que é quando o seu dinheiro cai':'até descobrir o dia que o seu dinheiro cai'}.`);
 if(av.length)out.push(`Antes dela, o plano paga ${lista(av.map(x=>x.nome+(x.fim?' (até '+x.fim+')':'')))}.`);
 if(b.caras.length&&b.capR>0)out.push(`Enquanto o colchão não chega a ${cash(b.capR)}, uma parte (${+b.rule.reserve||20}%) vai pra ele.`);
 if(c)out.push(`Pra ela: ${cronTxt(c)}. Dá ${cash(c.tot)} no total.`);else out.push('Com o que sobra hoje, ela não entra no plano nos próximos 5 anos.');
 return out}

/* ---------- os cinco marcos ---------- */
function marcos(b,s,tipo,nasc){let prev=0;const nD=b.todas.length;return H.map(h=>{const z=s.snap[h],it=[],sn=b.sonho;let tit;
 const novas=z.pagas.filter(x=>x.m>prev&&x.m<=h).map(x=>x.nome);
 if(h===3){tit='Casa arrumada';
  it.push(b.alvo>b.G?`Liberar ${cash(b.alvo)} por mês pro plano${b.R>0||b.G>0?` (hoje sobram ${cash(b.G)})`:''}`:`Separar ${cash(b.alvo)} por mês, no dia em que o dinheiro cai`);
  const alta=b.caras.filter(d=>d.j>=6).slice(0,2).map(d=>d.nome);if(alta.length)it.push(`Renegociar ${lista(alta)} pra parar o juro alto`);
  it.push(HAB[tipo]||HAB.recomeco)}
 else if(nD&&z.div>.005)tit='Dívidas encolhendo';
 else if(nD&&s.livre>prev&&s.livre<=h)tit='Livre das dívidas';
 else if(z.res<b.resAlvo-.5)tit='Reserva crescendo';
 else if(sn&&s.sonMes!=null&&s.sonMes>prev&&s.sonMes<=h)tit='Sonho realizado';
 else if(sn&&z.son<s.cost-.5)tit='Sonho chegando';
 else tit='Futuro em construção';
 if(nD){if(z.div>.005){if(h>3)it.push(`${z.pagas.length} de ${nD} ${nD>1?'dívidas quitadas':'dívida quitada'} · faltam ${cash(z.div)}`)}
  else if(s.livre>prev&&s.livre<=h)it.push(`Última dívida quitada em ${qm(s.livre).toLowerCase()}`)}
 if(novas.length)it.push(`Tchau, ${lista(novas.slice(0,3))}${novas.length>3?' e mais '+(novas.length-3):''}`);
 if(z.res>=b.resAlvo-.5){if(s.resMes>prev)it.push(`Reserva completa: ${cash(b.resAlvo)}, ${b.varia?6:3} meses de gastos`)}
 else if(z.res>0)it.push(b.caras.length&&z.div>.005&&z.res<b.capR-.5?`Colchão: ${cash(z.res)} de ${cash(b.capR)}`:`Reserva: ${cash(z.res)} de ${cash(b.resAlvo)}`);
 if(sn){if(s.sonMes!=null&&s.sonMes<=h){if(s.sonMes>prev)it.push(`${String(sn.name)}: dinheiro todo guardado`)}
  else if(z.son>0)it.push(`${String(sn.name)}: ${pc(z.son/s.cost)}% guardado`)}
 if(z.fut>.5&&h>=12)it.push(`${cash(z.fut)} guardados pro futuro`);
 if(h===60)it.push('Hora de estudar investimentos de longo prazo, com calma');
 const bar=[];if(s.tot>0)bar.push(['Dívidas',1-z.div/s.tot]);bar.push(['Reserva',z.res/b.resAlvo]);if(sn)bar.push(['Sonho',z.son/(s.cost||1)]);
 prev=h;return {h,quando:mesAno(h),idade:idadeEm(nasc,h),tit,it:it.slice(0,4),bar}})}

/* ---------- e se ---------- */
function eSe(b,s){const out=[],dif=(a,c)=>a!=null&&c!=null&&c<a?a-c:0,meta=b.todas.length?['livre','as dívidas acabam']:b.sonho?['sonMes','o sonho chega']:['resMes','a reserva fica completa'];
 const s1=simula(b,{mais:100}),s2=simula(b,{extra:b.R0}),k=meta[0];
 if(b.alvo>b.G+10){const s3=simula(b,{mais:b.alvo-b.G});if(s3[k]!=null&&(s[k]==null||s3[k]<s[k]))out.push(['flag',`Se você separar ${cash(b.alvo)} por mês (10% do que entra; hoje sobram ${cash(b.G)}), ${meta[1]} em ${qm(s3[k]).toLowerCase()}${s[k]!=null?', '+prazo(s[k]-s3[k])+' antes':''}.`])}
 if(s[k]==null&&s1[k]!=null)out.push(['coins',`Com ${cash(100)} a mais por mês, ${meta[1]} em ${qm(s1[k]).toLowerCase()}, dentro dos 5 anos.`]);
 else if(dif(s[k],s1[k]))out.push(['coins',`Com ${cash(100)} a mais por mês, ${meta[1]} ${prazo(dif(s[k],s1[k]))} antes.`]);
 if(s[k]==null&&s2[k]!=null)out.push(['sparkle',`Um dinheiro extra do tamanho da sua renda (13º, restituição, um freela), ${b.caras.length?'direto na dívida mais cara':'direto no plano'}, traz isso pra ${qm(s2[k]).toLowerCase()}.`]);
 else if(dif(s[k],s2[k]))out.push(['sparkle',`Um dinheiro extra do tamanho da sua renda (13º, restituição, um freela), ${b.caras.length?'direto na dívida mais cara':'direto no plano'}, adianta tudo em ${prazo(dif(s[k],s2[k]))}.`]);
 if(b.caras.some(d=>d.j>=6))out.push(['arrows','Trocar uma dívida cara por uma mais barata, renegociando ou pela portabilidade, costuma ser o maior atalho.']);
 if(b.varia)out.push(['shield','Mês fraco? O colchão segura as contas fixas sem virar dívida nova.']);
 return out}

/* ---------- sair em até 2 anos: quanto falta por mês ---------- */
const META=24;
function meta24(b,s){if(!b.todas.length||(s.livre!=null&&s.livre<=META))return null;
 const ok=m=>{const z=simula(b,{mais:m});return z.livre!=null&&z.livre<=META};
 let hi=Math.max(200,b.R0),n=0;while(!ok(hi)&&n<6){hi*=2;n++}if(!ok(hi))return {falta:null};
 let lo=0;for(let i=0;i<16;i++){const mid=(lo+hi)/2;if(ok(mid))hi=mid;else lo=mid}
 return {falta:Math.ceil(hi/10)*10}}

/* ---------- o que mudou desde a última vez ---------- */
function fotoRoteiro(b,s){const fim={},nomes={};for(const x of b.todas){const m=s.pagas[x.id];fim[x.id]=m!=null?ymOff(m-1):'';nomes[x.id]=x.nome}
 return {em:TODAY,R:Math.round(b.R0),G:Math.round(b.G),livre:s.livre!=null?ymOff(s.livre-1):'',fim,nomes}}
function mudou(old,cur,b){if(!old||!old.em||old.em===cur.em)return [];const out=[],nm=x=>esc(String(x||'Dívida'));
 if(old.R>0&&Math.abs(cur.R-old.R)/old.R>.1)out.push(['downLeft',`A renda que eu uso foi de ${cash(old.R)} pra ${cash(cur.R)} por mês${b.me?', pelo que entrou no banco':''}.`]);
 for(const id in cur.fim){if(!old.fim||!(id in old.fim))continue;const a=old.fim[id],c=cur.fim[id];if(a===c)continue;
  if(!c)out.push(['clock',`${nm(cur.nomes[id])}: agora passa de 5 anos (era ${mesC(a)}).`]);
  else if(!a)out.push(['sparkle',`${nm(cur.nomes[id])}: agora acaba em ${mesC(c)}.`]);
  else if(c<a){const k=dvMeses(c,a)-1;out.push(['sparkle',`${nm(cur.nomes[id])}: acaba em ${mesC(c)}, ${k>1?k+' meses':'1 mês'} antes.`])}
  else out.push(['clock',`${nm(cur.nomes[id])}: foi pra ${mesC(c)} (era ${mesC(a)}).`])}
 for(const id in old.fim||{})if(!(id in cur.fim)&&old.nomes&&old.nomes[id])out.push(['checkBadge',`${nm(old.nomes[id])} saiu da lista.`]);
 for(const id in cur.fim)if(old.fim&&!(id in old.fim))out.push(['plus',`Entrou ${nm(cur.nomes[id])}${cur.fim[id]?', que acaba em '+mesC(cur.fim[id]):''}.`]);
 return out.slice(0,5)}
function guardaFoto(cur){const old=(sett()||{}).roteiro;if(old&&old.em&&(pd(TODAY)-pd(old.em))/864e5<14)return;
 try{if(S.settingsFresh&&typeof saveSettings==='function')saveSettings({roteiro:cur})}catch(x){}}

/* ---------- o caminho do dinheiro (educação financeira) ---------- */
const PASSOS=[['Colchão','Um pouco guardado pra imprevisto não virar dívida nova.'],
 ['Dívidas caras','Cartão, cheque especial e empréstimo primeiro: os juros delas são bem maiores que qualquer rendimento seguro.'],
 ['Reserva completa','3 meses de gastos (6, se a renda varia), num lugar seguro, com resgate no mesmo dia e garantia. Nada que oscile.'],
 ['Sonhos com data','Cada sonho com a sua meta, separado da reserva.'],
 ['Futuro','Pra objetivos de anos, vale estudar e diversificar com calma. Pra escolher produtos, fale com um profissional certificado.']];
function passoAtual(b){if(b.caras.length)return 1;if(((b.a&&b.a.hoje)||'')!=='reserva')return 2;return b.sonho?3:4}

const ICP=t=>t==='recomeco'?VI('sunrise',20):`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${(PERFIS[t]||PERFIS.construtor).ic}</svg>`;

/* ---------- o roteiro pronto pro resto do app (agenda, dívidas, formulário) ---------- */
let AG={k:'',v:null};
function agora(){const st=sett()||{},k=[TODAY,JSON.stringify((S.debts||[]).map(d=>[d.id,d.paid,d.total,d.status,d.forma,d.parcN,d.parcV,d.mesV,d.ate,d.mesFixo,d.nextDue,d.due,d.nivel,d.urgent,d.priority,d.juros,d.familia,(d.payments||[]).length,!!d.acordo,d.naFatura&&d.naFatura.k,!!d.diaAuto,d.degraus||0])),
  JSON.stringify(st.perfil||null),JSON.stringify(st.rule||null),JSON.stringify(st.parcIgn||[]),JSON.stringify(st.parcNao||[]),st.diaRenda||'',(S.bills||[]).length,(S.tx||[]).length,(S.txPrev||[]).length,(S.txHist||[]).length,(S.agenda||[]).length,(S.dreams||[]).map(x=>x.id+x.cost+x.saved+x.done).join()].join('|');
 if(AG.k===k)return AG.v;const b=base(),s=simula(b),fim={};for(const x of b.todas){const m=s.pagas[x.id];fim[x.id]=m!=null?ymOff(m-1):''}
 let ap=[];try{ap=prazos(b,s)}catch(x){console.warn('prazos',x)}
 AG={k,v:{b,s,al:s.al,fim,dia:diaPlano(),m0:b.m0,renda:rendaDia(),ap,cron:id=>cron(s,id),txt:(id,curto)=>cronTxt(cron(s,id),curto),porque:id=>porque(s,b,id),apTxt:a=>apTxt(a,b)}};return AG.v}
window.PLANO={cent:f=>{const c=CENT;CENT=true;try{return f()}finally{CENT=c}},base,simula:o=>simula(base(),o),agora,dia:diaPlano,renda:rendaDia,cap:()=>base().G,mede};

const ICF={cartao:'card',financiamento:'car',pessoal:'bank',consignado:'bank',cheque:'bank',carne:'bag',impostos:'bank',contas:'bolt',pessoa:'user'};
const CORAL='var(--v-coral)',MINT='var(--v-mint)';

/* ---------- os meses do banco ainda estão chegando? ----------
   Até lá a média e a sobra mudam sozinhas. A página guarda o lugar em vez de mostrar valor provisório, pede logo os
   meses que faltam e não espera mais que 12 segundos: depois disso, mostra o que tem. */
const ESPERA=12000;let desde=0;
function chegando(){const k=S.bank||{},st=k.status;
 if((S.txOk&&S.prevOk&&S.histOk)||!['idle','loading','ok'].includes(st)||(st==='ok'&&k.fonte!=='pluggy')){desde=0;return false}
 const t=Date.now();if(!desde){desde=t;setTimeout(()=>{try{PERFIL.dados()}catch(e){}},ESPERA+80)}
 if(t-desde>ESPERA)return false;
 if(st==='ok'&&S.prevOk&&!S.histOk&&V.hist)try{V.hist()}catch(e){}
 return true}
/* o que muda esta página: o mesmo do roteiro, mais a leitura do banco e o olhinho */
function sinal(){agora();const k=S.bank||{};return [AG.k,k.status,k.fonte,k.conta,k.caix,k.warn||'',k.velho?1:0,S.txOk?1:0,S.prevOk?1:0,S.histOk?1:0,S.billsOk?1:0,S.invOk?1:0,HIDE?1:0,chegando()?1:0].join('|')}
window.PLANO.sinal=sinal;window.PLANO.chegando=chegando;

/* ---------- a página ---------- */
PG.plano=function(o){CENT=true;try{return pagina(o||{})}finally{CENT=false}};
PG.raiox=()=>PG.plano({aba:'raiox'});PG.roteiro=()=>PG.plano({aba:'roteiro'}); // quem chama por uma parte dela cai na aba certa
function pagina(o){const b=base(),p=b.p;
 if(!p||!PERFIS[p.tipo]){V_page('plano','Seu perfil',`<div class="vpl-vazio">${ditoImg('pensa',{big:1,cls:'vpl-dv'})}<h1 class="vt">Seu roteiro começa nas perguntas</h1><p class="vlead">Me conta como o dinheiro entra, o que pega e qual é o seu sonho. Com isso eu monto o seu perfil e o plano de 3 meses a 5 anos.</p></div><div class="vbottom">${B('data-vplano-ob','Responder as perguntas','vbtn p')}</div>`,{reopen:PG.plano});return}
 const F=window.PERFIL,E=F.visita(o),lendo=chegando(),P=PERFIS[p.tipo],tr=(p.tracos||[]).filter(t=>PERFIS[t]),s=simula(b),me=b.me;
 F.marca(sinal());
 const rx=window.RXT&&RXT.ligado()?(lendo?null:RXT.estudo()):undefined; // undefined: desligado · null: sem estudo ainda
 const hero=`<div><div class="vpf-meta">${ICP(p.tipo)}${E.primeira?'Seu perfil':'Perfil'} ${tr.map(t=>`<span class="vpf-tag">+ ${esc(PERFIS[t].n)}</span>`).join('')}</div><h1>${esc(P.n)}</h1><p>${esc(P.d)}</p></div>${ditoImg('oi',{big:1,cls:'vpf-dt',alt:'Dito'})}`;
 // o que entrou no banco x o que a pessoa contou
 const idade=idadeEm(p.nasc,0);
 let fala=`${E.primeira?'Pronto! ':''}Montei seu roteiro com o que você me contou${idade?`, pros seus ${idade} anos`:''}. Ele se ajusta sozinho quando você paga uma dívida ou muda a renda.`;
 if(me&&b.Rd>0){const dif=me.tot-me.n*b.Rd;if(Math.abs(dif)>me.n*b.Rd*.1)fala=`${me.n>1?`Nos últimos ${me.n} meses`:'No mês passado'} entrou ${cash(me.tot)} nas suas contas, ${cash(Math.abs(dif))} ${dif>0?'a mais':'a menos'} do que você me contou. ${dif>0?'Por isso o roteiro ficou mais rápido.':'Ajustei o roteiro pra isso.'}`}
 else if(me)fala=`Montei seu roteiro com o que entrou nas suas contas ${me.n>1?`nos últimos ${me.n} meses`:'no mês passado'}. Ele se ajusta sozinho quando você paga uma dívida ou a renda muda.`;
 const redo=B('data-vplano-ob','Refazer as perguntas','vpf-cta');
 const ajuda=`<div class="vpf-co">${ditoImg('oi',{big:1,cls:'vpf-da',alt:'Dito'})}<p>${fala}</p></div><div class="vpf-aj">${P.h.map(t=>F.linha('','checkBadge',MINT,esc(t))).join('')}</div>${redo}`;
 const abas=[{id:'hoje',nome:'Hoje',html:abaHoje(F,b,s,rx,lendo)}];
 if(rx!==undefined)abas.push({id:'raiox',nome:'Raio-X',html:RXT.aba(rx,lendo,lendo?[]:eSe(b,s),redo)});
 abas.push({id:'roteiro',nome:'Roteiro',html:abaRoteiro(F,b,s,p,lendo,E,redo)});
 // a foto nova só entra quando a pessoa vê o Roteiro: antes disso, "O que mudou" ainda não foi lido
 F.abre({hero,lendo,ajuda,viu:{roteiro:()=>{if(E.foto)guardaFoto(E.foto)}},dia:diaPainel(),recado:E.primeira?`<div class="vpl-dito">${ditoImg('ideia',{cls:'vdav vpl-da'})}<p>${fala}</p></div>`:'',abas},o);
 if(rx)RXT.guarda(rx)}

/* o dia que o dinheiro cai e o dia do plano (painel "Mudar o dia") */
const quemE=x=>{const t=String(x||'').trim();if(!t)return '';const u=t===t.toUpperCase()?t.toLowerCase().replace(/(^|\s)\S/g,c=>c.toUpperCase()):t;return u.length>30?u.slice(0,29)+'…':u};
function diaTexto(){const rd=rendaDia(),dP=diaPlano();return rd.dia?`Você recebe dia ${rd.dia}${rd.fonte==='banco'?` (vi no banco${rd.nome?': '+esc(quemE(rd.nome)):''})`:rd.fonte==='agenda'?` (pela sua agenda${rd.nome?': '+esc(quemE(rd.nome)):''})`:' (você escolheu)'}. Os pagamentos do plano ficam pro dia ${dP}.`
 :`Ainda não sei o dia que o seu dinheiro cai: os pagamentos do plano ficam pro dia ${dP}.`}
function diaPainel(){const sel=+((sett()||{}).diaRenda)||0;
 return `<p>${diaTexto()}</p><label class="vpf-esc"><span>Mudar o dia</span><select data-vpl-dia aria-label="Dia que o seu dinheiro cai"><option value="">${rendaDia().fonte==='voce'?'Achar pelo banco':'Escolher…'}</option>${Array.from({length:31},(_,i)=>`<option value="${i+1}"${sel===i+1?' selected':''}>Recebo dia ${i+1}</option>`).join('')}</select></label>`}

/* ---------- aba Hoje ---------- */
function abaHoje(F,b,s,rx,lendo){const {cab,linha,lista,dobra,nota,sk}=F,me=b.me;
 const totDiv=b.ativas.reduce((x,d)=>x+remOf(d),0),viver=Math.max(0,b.R0-b.alvo-b.lazer),pF=Math.max(0,100-(+b.rule.debt||70)-(+b.rule.reserve||20));
 // o que pagar até o fim do mês do plano
 const fimMes=ymd(new Date(NOW.getFullYear(),NOW.getMonth()+b.m0+1,0));let its=[];
 if(!lendo)try{its=dvItens(pd(ymd(new Date(NOW.getFullYear(),NOW.getMonth()-2,1))),pd(fimMes)).filter(x=>!x.done).sort((x,y)=>x.on.localeCompare(y.on))}catch(x){}
 const tot=its.reduce((a,x)=>a+(+x.amount||0),0),dvD=id=>(S.debts||[]).find(x=>x.id===id),icD=x=>{const d=x.pg==='cartao'?null:dvD(x.debt);return x.pg==='cartao'?'card':d?ICF[mFam(d)[0]]||'knot':'knot'};
 const at=x=>x.pg==='cartao'?'data-vpage="parcelas"':`data-vpg="${esc(x.debt)}" data-on="${esc(x.on)}"`,tarde=x=>x.on<TODAY&&!x.plano;
 const sub=x=>`${esc(x.plano?'até '+V.diaMes(x.on):V.diaMes(x.on))}${x.sub?' · '+esc(x.sub):''}${x.pix?' · vi o Pix':''}`;
 // o que vem antes de tudo: quem diz é o Raio-X (conta grave em atraso). Sem isso, nenhuma linha ganha destaque.
 const an=rx&&rx.antes,pi=an?its.findIndex(x=>x.debt===an.id):-1,ad=an&&dvD(an.id);
 const urg=(a,n,nome,sb_,v)=>`<button type="button" ${a} class="vpf-urg"><span class="vpf-ul">${F.ic(n,CORAL)}<span class="vpf-lt"><span class="vpf-ln">${nome}</span>${sb_?`<small>${sb_}</small>`:''}</span><span class="vpf-vl">${v}<em>Em atraso</em></span>${VI('next',15)}</span><span class="vpf-pq">${esc(an.d)}</span></button>`;
 let destaque='';if(pi>=0)destaque=urg(at(its[pi]),icD(its[pi]),esc(its[pi].title),sub(its[pi]),V.cash(+its[pi].amount||0));
 else if(ad){let q=null;try{q=dueOf(ad)}catch(e){}destaque=urg(`data-dvver="${esc(ad.id)}"`,ICF[mFam(ad)[0]]||'knot',esc(ad.name),q&&q.on?esc(V.diaMes(q.on)):'',V.cash(remOf(ad)))}
 const lp=x=>linha(at(x),icD(x),tarde(x)?CORAL:'',esc(x.title),sub(x),V.cash(+x.amount||0),tarde(x)?{nota:'Em atraso'}:{}),outros=its.filter((_,i)=>i!==pi),cabe=destaque?7:8,resto=outros.slice(cabe);
 const skL=`<div class="vpf-li"><i class="vpf-sk vpf-ic" aria-hidden="true"></i><span class="vpf-lc"><span class="vpf-lt">${sk('62%',15)}${sk('44%',12)}</span>${sk('72px',15)}</span></div>`;
 const ate=`${pd(fimMes).getDate()} de ${MES[pd(fimMes).getMonth()]}`;
 const pagar=cab('O que pagar','data-vpf-dia',VI('calendar',17)+'Mudar o dia')
  +(lendo?`<p class="vpf-res">${sk('80%',14)}${sk('48%',14)}</p>${lista(skL.repeat(3))}`
  :`<p class="vpf-res">${its.length?`Até ${ate}: ${plural(its.length,'pagamento','pagamentos')}, <strong>${V.cash(tot)}.</strong> <span>Você faz o Pix, eu marco.</span>`:`Nada vencendo até ${ate}.`}</p>`
   +(rendaDia().dia?'':nota('calendar',diaTexto(),{cls:'antes'}))+destaque+(outros.length?lista(outros.slice(0,cabe).map(lp).join('')):'')
   +(resto.length?dobra('pgs',`Mais ${plural(resto.length,'pagamento','pagamentos')}`,resto.map(lp).join('')):''));
 const q=(n,cor,l,v,g)=>`<div><span${cor?` style="--c:${cor}"`:''}>${VI(n,17)}${l}</span><strong${g?' class="g"':''}>${v}</strong></div>`,nd=b.ativas.length,sab=b.R>0;
 const hoje=cab('Hoje')+`<div class="vpf-c vpf-gr">${q('downLeft','','Entra por mês',lendo?sk('92px',18):sab?cash(b.R):'—')}${q('coins',MINT,'Sobra por mês',lendo?sk('80px',18):sab||b.G0>0?cash(b.G0):'—',true)}${q('knot','',nd===1?'1 dívida':nd?nd+' dívidas':'Dívidas',nd?cash(totDiv):'Nenhuma')}${q('star',MINT,'Sonho',b.sonho?esc(String(b.sonho.name)):'Nenhum ainda')}</div>`;
 const gastar=cab('Onde gastar','data-vpage="teto"','Tetos',true)+`<div class="vpf-c vpf-lista"><div class="vpf-or">${lendo?sk('70%',15):`Com ${sab?'a sua renda de':'uma renda de'} ${cash(b.R0)} por mês`}<div class="vpf-fx" aria-hidden="true">${lendo?'<i style="flex:1;background:#ffffff12"></i>':`<i style="flex:${viver};background:#9997ff"></i><i style="flex:${b.lazer};background:#ffb5c5"></i><i style="flex:${b.alvo};background:${MINT}"></i>`}</div></div>
${linha('','home','#9997ff','Pra viver','Moradia, contas, mercado e transporte',lendo?sk('84px',15):cash(viver))}${linha('','heart','#ffb5c5','Pra você','Lazer e um mimo: sem isso ninguém aguenta',lendo?sk('70px',15):cash(b.lazer))}${linha('','flag',MINT,'Pro plano',`${+b.rule.debt||70}% dívidas · ${+b.rule.reserve||20}% reserva · ${pF}% sonho`,lendo?sk('70px',15):cash(b.alvo))}</div>`;
 return pagar+(lendo?'':aperto(b,s))+hoje+notaBanco(F,me,lendo)+gastar}

/* a média do banco; sem banco pra ler, o mesmo recado (e o mesmo botão) do Início */
function notaBanco(F,me,lendo){const k=S.bank||{},st=k.status;
 if(lendo)return F.nota('bank','Atualizando os dados do banco…');
 const m=me?F.nota('bank',me.n>1?`Pelo banco: média de ${cash(me.R)} por mês nos últimos ${me.n} meses${me.varia?`, de ${cash(me.lo)} a ${cash(me.hi)}`:''}. Sobrou ${cash(Math.max(0,me.G))} por mês.`:`Pelo banco: no mês passado entrou ${cash(me.R)} e ${me.G>=0?`sobrou ${cash(me.G)}`:`saiu ${cash(-me.G)} a mais do que entrou`}.`):'';
 const falhou=st==='err'||st==='off',txt=falhou&&V.bancoMsg?V.bancoMsg(k):st==='ok'&&k.warn?k.warn:'';
 return m+(txt?F.nota('info',`${esc(txt)}${falhou?B('data-vact="retry"','Tentar de novo','vpf-lk'):''}`,{cls:'w'}):'')}

/* o prazo (ou o valor por mês) que não cabe no que sobra: pede uma decisão, então fica na primeira aba */
function aperto(b,s){let aps=[];try{aps=prazos(b,s)}catch(x){console.warn('prazos',x)}
 if(!aps.length)return '';
 const ult=(()=>{try{const pm=ymOff(-1),o={comida:0,transporte:0},vi=new Set();for(const t of [...(S.txHist||[]),...(S.txPrev||[]),...(S.tx||[])]){if(!t||String(t.date||'').slice(0,7)!==pm)continue;const id=String(t.transaction_id||t.id||'');if(id){if(vi.has(id))continue;vi.add(id)}const k=kind(t);if(k==='comida'||k==='transporte')o[k]+=val(t)}return o}catch(x){return {comida:0,transporte:0}}})();
 return aps.map(a=>{const [t1,t2]=apTxt(a,b),x=a.x;
  const sem=a.sem!=null?`Sem prazo, com o que sobra hoje, eu quito ela em ${qm(a.sem).toLowerCase()}.`:'Sem prazo, com o que sobra hoje, ela passa de 5 anos.';
  const gas=[ult.comida>=50?`${cash(ult.comida)} em comida`:'',ult.transporte>=50?`${cash(ult.transporte)} em transporte`:''].filter(Boolean);
  const bt=a.fit?B(`data-vpl-prazo="${esc(x.id)}" data-ate="${esc(a.fit.ate)}"`,`Mudar o prazo pra ${esc(dvDiaMes(a.fit.ate))}`,'vbtn s')
   :a.sem!=null?B(`data-vpl-solta="${esc(x.id)}"`,'Deixar o Dito decidir','vbtn s'):'';
  return `<div class="vcard vpl-rap vpl-ap"><strong>${x.prazo?'O prazo não cabe no que sobra':'O valor por mês não cabe no que sobra'}</strong><p>${esc(t1)} ${esc(t2)}</p>
<ul><li>${VI('coins',17)}<span>Achar ${certo(a.falta)} por mês nos gastos${gas.length?`: no mês passado foram ${lista(gas)}`:''}.</span></li><li>${VI('search',17)}<span>Cortar as assinaturas que você não usa: <button type="button" class="vpl-lk" data-vpage="assinaturas">veja quais são</button>.</span></li><li>${VI('sparkle',17)}<span>Um dinheiro extra (13º, um freela) direto nela.</span></li></ul>
<p>${esc(sem)}${a.fit?` O prazo mais perto que cabe é ${esc(dvDiaMes(a.fit.ate))}: ${plural(a.fit.k,'pagamento','pagamentos')} de ${certo(a.fit.v)}.`:a.sem!=null?' Nenhum prazo cabe agora, porque o que vem antes dela leva o que sobra: deixando comigo, eu pago ela assim que sobrar.':''}</p>${bt}</div>`}).join('')}

/* ---------- aba Roteiro ---------- */
const nomeH=h=>h<12?h+' meses':h===12?'1 ano':h/12+' anos';
function abaRoteiro(F,b,s,p,lendo,E,redo){const {cab,linha,dobra,barras,frase,sk}=F,me=b.me,dP=diaPlano();
 const meta=(n,cor,l,v)=>`<div class="vpf-m">${F.ic(n,cor)}<span>${l}</span>${lendo?sk('104px',15):`<strong>${v}</strong>`}</div>`;
 const datas=cab('Seu roteiro')+`<div class="vpf-c vpf-ms">${b.todas.length?meta('knot','','Livre das dívidas',s.livre!=null?qm(s.livre):'Depois de 5 anos'):meta('knot','','Dívidas',b.ativas.length?'Só as baratas, nas parcelas':'Nenhuma')}${meta('shield',MINT,'Reserva completa',s.resMes!=null?qm(s.resMes):'Depois de 5 anos')}${b.sonho?meta('star','',esc(String(b.sonho.name)),s.sonMes!=null?(s.sonMes===0?'Já guardado':qm(s.sonMes)):'Depois de 5 anos'):''}</div>`;
 let meio;
 if(lendo)meio=`<ol class="vpf-tr">${`<li class="vpf-st">${sk('100%',79)}</li>`.repeat(5)}</ol>`;
 else{const cur=fotoRoteiro(b,s),old=(sett()||{}).roteiro;if(!E.mud)E.mud=mudou(old,cur,b);if(!old)guardaFoto(cur);E.foto=cur;
  const mud=E.mud.length?cab('O que mudou')+`<div class="vpf-c vpf-pad vpf-mud">${E.mud.map(([n,t])=>frase(n,t)).join('')}</div>`:'';
  const falta=meta24(b,s),caro=b.caras.find(d=>d.j>=6);
  const rapido=falta?`<div class="vpf-c vpf-pad vpf-rap"><h3>Pra sair em até 2 anos</h3><p class="vpf-mais">${falta.falta?`No ritmo de hoje, as dívidas acabam ${s.livre!=null?'em '+qm(s.livre).toLowerCase():'depois de 5 anos'}. Pra ficar livre até ${mesAno(META-1).toLowerCase()}, faltam ${cash(falta.falta)} por mês no plano.`:'Com o que sobra hoje, as dívidas passam de 5 anos. O primeiro passo é achar dinheiro no mês: sem isso, nenhum plano anda.'}</p>
${caro?frase('arrows',`Renegociar ${esc(caro.nome)}: acordo costuma cortar juro e multa.`):''}${frase('search','Cortar as assinaturas que você não usa: elas ficam em Movimentações › Assinaturas.')}${frase('coins','Renda extra (um freela, vender o que não usa): vai direto pro plano.')}</div>`:'';
  // cada dívida e quando ela acaba
  const lin=[...b.fixas.map(x=>({x,t:'fix'})),...b.mensais.map(x=>({x,t:'mes'})),...b.caras.map(x=>({x,t:'dito'}))].map(o=>({...o,m:s.pagas[o.x.id]})).sort((a,c)=>(a.m??999)-(c.m??999));
  const cada=lin.length||b.baratas.length?dobra('cada','Cada dívida',lin.map(({x,t,m})=>{
    const sub=t==='fix'?`${plural(x.n,'parcela','parcelas')} de ${V.cash(x.v)}${x.atr?' · uma atrasada':''}`:t==='mes'?(x.acordo?`Acordo · ${V.cash(x.v)} por mês`:x.prazo?`${V.cash(x.v)} por mês até ${dvDiaMes(x.ate)}${s.aperto[x.id]?' · não cabe no que sobra':''}`:`${V.cash(x.v)} por mês${x.vt?', em degraus combinados':', como você escolheu'}${s.aperto[x.id]?' · passa do que sobra':''}`)
     :`O Dito decide · ${cronTxt(cron(s,x.id),true)||'depois das outras'}`;
    return linha(x.cartao?'data-vpage="parcelas"':`data-dvver="${esc(x.id)}"`,ICF[x.fam]||'knot',t==='fix'?MINT:'',esc(x.nome),esc(x.cartao?'No cartão · '+sub:x.naF?'Na fatura · '+sub:sub),m!=null?mesC(ymOff(m-1)):'+5 anos',{fim:true})}).join('')
   +b.baratas.map(d=>linha(`data-edit="${esc(d.id)}"`,ICF[mFam(d)[0]]||'car','var(--v-dim)',esc(String(d.name||'Dívida')),'Me conta as parcelas pra eu saber quando acaba')).join('')):'';
  const M=marcos(b,s,p.tipo,p.nasc);
  meio=mud+rapido+cada+`<ol class="vpf-tr">${M.map((m,i)=>`<li class="vpf-st" data-vez="m${m.h}">${dobra('m'+m.h,`<span><span class="vpf-q"><b>${nomeH(m.h)}</b>${esc(m.quando)}${m.idade?' · você com '+m.idade:''}</span><strong>${esc(m.tit)}</strong></span>`,`<ul>${m.it.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>${barras(m.bar.map(([l,v])=>[esc(l),pc(v)]),'%',`data-vez="b${m.h}"`)}`,{abre:i===0})}</li>`).join('')}</ol>`}
 const at=passoAtual(b);
 const investir=cab('Onde investir')+`<div class="vpf-c vpf-dob">${PASSOS.map(([t,d],i)=>{const st=i===0&&at<=2?'on':i<at?'ok':i===at?'on':'';return `<div class="vpf-iv"><span class="vpf-n ${st}">${st==='ok'?VI('check',15):i+1}</span><div><div class="vpf-meta">${t}${i===at?'<span class="vpf-tag aq">Você está aqui</span>':st==='on'?'<span class="vpf-tag">Junto</span>':''}</div><p>${d}</p></div></div>`}).join('')}</div>
<div class="vpf-c vpf-pad vpf-ro"><strong>Regras de ouro.</strong> Desconfie de ganho alto e rápido. Aposta não é investimento. Não pegue empréstimo pra investir.<span>O Dito não indica investimento: isso aqui é educação financeira. Pra escolher onde aplicar, fale com um profissional certificado.</span></div>`;
 const como=lendo?'':dobra('contas','Como fiz as contas',`<p class="vpf-ex">Como fiz as contas: renda de ${cash(b.R0)}${me?` (o que entrou nas suas contas ${me.n>1?`nos últimos ${me.n} meses`:'no mês passado'}${b.w<1&&b.Rd>0?', junto com o que você me contou':''})`:b.R>0?'':' (o salário mínimo, porque você não informou)'} e ${b.R>0||b.G>0?`${cash(b.G)} por mês pro plano, que é o que sobra de verdade`:'nada pro plano por enquanto, porque ainda não sei quanto sobra'}${b.m0?', começando no mês que vem':''}, todo dia ${dP}. Parcelas (as do cartão também, que eu acho no banco) seguem nas datas delas e, quando uma acaba, o valor dela vai pro plano. Primeiro o que não pode atrasar, depois o prazo ou o valor por mês que você escolheu (inteiro, como na agenda: se não couber, eu mostro quanto falta); o resto segue a sua regra de dividir entrada, na ordem da prioridade e do juro. Conta simples: sem juros novos (as dívidas caras renegociadas no começo) e sem rendimento.${b.baratas.length?' Financiamento e consignado sem parcelas anotadas seguem fora da conta.':''}</p>`);
 return datas+meio+investir+como+redo}

document.addEventListener('change',async e=>{const t=e.target&&e.target.closest&&e.target.closest('[data-vpl-dia]');if(!t)return;
 const n=parseInt(t.value,10),dia=n>=1&&n<=31?n:null,F=window.PERFIL,avisa=x=>{if(!(F&&F.diz(x)))toast(x)};
 if(!S.settingsFresh||typeof saveSettings!=='function'){avisa('Ainda carregando, tenta em instantes');return}
 t.disabled=true;try{await saveSettings({diaRenda:dia});try{V.hap('sel')}catch(x){}if(F)F.fecha();
  toast(dia?`Pronto: o plano paga no dia ${Math.min(31,dia+1)}`:'Pronto: eu acho o dia pelo banco');setTimeout(()=>{try{PG.plano()}catch(x){}},120)}finally{t.disabled=false}},true);
document.addEventListener('click',async e=>{const t=e.target&&e.target.closest&&e.target.closest('[data-vpl-prazo]');if(!t)return;e.preventDefault();e.stopImmediatePropagation();
 const d=(S.debts||[]).find(x=>x.id===t.dataset.vplPrazo),ate=String(t.dataset.ate||'');if(!d||!/^\d{4}-\d{2}-\d{2}$/.test(ate))return;
 let next=d.nextDue;try{const q=dvMes(d);if(q)next=q.next}catch(x){}
 t.disabled=true;const ok=await put('debts',d.id,{...d,id:undefined,forma:'mensal',ate,mesFixo:'ate',mesV:null,parcN:null,parcV:null,nextDue:next,diaAuto:true,updatedAt:Date.now()});t.disabled=false;
 if(ok){try{V.hap('ok')}catch(x){}toast('Prazo mudado pra '+dvDiaMes(ate));setTimeout(()=>{try{PG.plano()}catch(x){}},150)}},true);
document.addEventListener('click',async e=>{const t=e.target&&e.target.closest&&e.target.closest('[data-vpl-solta]');if(!t)return;e.preventDefault();e.stopImmediatePropagation();
 const d=(S.debts||[]).find(x=>x.id===t.dataset.vplSolta);if(!d)return;
 t.disabled=true;const ok=await put('debts',d.id,{...d,id:undefined,forma:'dito',ate:null,mesFixo:null,mesV:null,parcN:null,parcV:null,nextDue:'',diaAuto:null,updatedAt:Date.now()});t.disabled=false;
 if(ok){try{V.hap('ok')}catch(x){}toast('Pronto: eu decido quanto vai pra ela');setTimeout(()=>{try{PG.plano()}catch(x){}},150)}},true);
document.addEventListener('click',e=>{const t=e.target&&e.target.closest&&e.target.closest('[data-vplano-ob]');if(!t)return;e.preventDefault();e.stopImmediatePropagation();
 try{closeSheet()}catch(x){}setTimeout(()=>{try{obStart(!!(sett().perfil))}catch(x){console.warn(x)}},250)},true);

/* fim do primeiro acesso: o app abre já no perfil */
{const f0=obFinish;obFinish=async function(){const r=await f0.apply(this,arguments);setTimeout(()=>{try{if(!OB.on&&sett().perfil)PG.plano({first:true})}catch(x){console.warn('perfil depois da entrada',x)}},1500);return r}}
if(window.GWdev)setTimeout(()=>{if(window.GWdev)window.GWdev.plano={base:()=>base(),simula:o=>simula(base(),o),abre:o=>PG.plano(o),agora:()=>agora(),mede:()=>mede(),meta:()=>{const b=base();return meta24(b,simula(b))}}},0);
})();
