/* ================= DESATOU · Seu perfil e roteiro =================
   Página do perfil mais a fundo: o perfil e os traços, como a pessoa está hoje e o roteiro de
   3 meses, 6 meses, 1 ano, 3 anos e 5 anos, feito com o que ela contou no primeiro acesso e com
   as dívidas e os sonhos do app. O dinheiro do plano segue a regra do app ("Dividir entrada").
   Conta simples: sem juros novos (as dívidas caras renegociadas no começo) e sem rendimento.
   "Onde investir" é educação financeira, não recomendação de produto.
   Abre sozinha no fim do primeiro acesso e fica em Meu perfil. */
(function(){
const V=window.VIO;if(!V||typeof PERFIS==='undefined')return;
const {VI,B,panel,head,row,track,V_page,PG,calm,E_OUT,MESL}=V;
const cash=n=>V.cash(Math.round(Number(n)||0),true); // estimativa: sem centavos
const r10=x=>Math.round(x/10)*10,r100=x=>Math.round(x/100)*100;
const pc=x=>Math.max(0,Math.min(100,Math.round((Number(x)||0)*100)));
const BARATAS=['financiamento','consignado']; // juros baixos e parcelas longas: seguem nas parcelas
const H=[3,6,12,36,60];
const HAB={recomeco:'Pagar as contas fixas no dia em que o dinheiro cai',impulso:'Esperar 24 horas antes de comprar o que não tava no plano',
 foco:'Combinar comigo um teto pro gasto em cuidado (e, se quiser, zero)',explorador:'Transformar a viagem em meta com data no quadro dos sonhos',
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
 const k=all.length+'|'+YM+'|'+(S.debts||[]).reduce((a,d)=>a+(d.payments||[]).length,0);if(MEDE.k===k)return MEDE.v;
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
// o dia do plano: o dia seguinte ao que o dinheiro costuma cair
function diaPlano(){const me=mede();let d=me&&me.dia?me.dia+1:null;
 if(!d){const r=(S.agenda||[]).filter(a=>a.kind==='receber'&&a.recurring==='monthly'&&/^\d{4}-\d{2}-\d{2}$/.test(a.date||'')).sort((a,b)=>(+b.amount||0)-(+a.amount||0))[0];if(r)d=pd(r.date).getDate()+1}
 return Math.max(1,Math.min(28,d||10))}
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
  try{if(fo==='mensal'){const q=dvMes(d);if(q){mensais.push({...b0,v:q.v,rem:remOf(d),ini:Math.max(0,dvOff(q.next)),escolha:d.mesFixo==='ate'?'ate':'v',ate:q.ate});continue}}
   if(fo==='acordo'){const q=dvAcordo(d);if(q){mensais.push({...b0,v:q.v,rem:q.rem,ini:Math.max(0,dvOff(q.next)),acordo:true});continue}}}catch(x){}
  if(BARATAS.includes(mFam(d)[0])){baratas.push(d);continue}
  caras.push({...b0,rem:remOf(d),j:+(mJuros(d)??0)||0})}
 caras.sort((x,y)=>x.nv-y.nv||y.j-x.j||x.rem-y.rem);                // primeiro o nível que a pessoa escolheu, depois o juro mais alto
 // parcelas no cartão achadas no banco (as que não viraram dívida): seguem como parcelas, fora do plano até acabar
 try{if(typeof pcSoltas==='function')for(const c of pcSoltas())fixas.push({id:'pc:'+c.k,nome:c.nome,fam:'cartao',nv:3,v:c.v,n:c.falta,ini:Math.max(0,dvOff(c.next)),rem:c.rem,atr:false,cartao:true})}catch(x){}
 for(const x of [...mensais,...caras])jaPago+=pagoMes[x.id]||0;
 const sonho=(S.dreams||[]).filter(d=>!d.done&&(+d.cost||0)>0).sort((x,y)=>(x.order??99)-(y.order??99))[0]||null;
 return {p,a,R,R0,G,G0,Rd,Gd,me,w,varia,alvo,lazer,gastos,resAlvo,capR,rule,ativas,fixas,mensais,caras,baratas,todas:[...fixas,...mensais,...caras],sonho,
  m0:NOW.getDate()>20?1:0,jaPago,pagoMes}}

/* ---------- mês a mês, 5 anos (t=0 é o mês de agora) ----------
   Parcelas: já estão no orçamento da pessoa e seguem nas datas delas; quando uma acaba, o valor dela vai pro plano.
   O plano começa neste mês até o dia 20 (depois, no mês que vem) e, neste mês, desconta o que já foi pago.
   Do dinheiro do plano: primeiro o valor por mês que a pessoa escolheu (e os acordos); o resto segue a regra do app
   (dívidas / reserva até o colchão / sonho), com as dívidas na ordem do nível e do juro; colchão cheio, a parte dele vai pras dívidas.
   Sem dívida: reserva completa, depois o sonho, depois o futuro (uma parte sempre pro sonho). */
function simula(b,o){o=o||{};const pD=(+b.rule.debt||70)/100,pR=(+b.rule.reserve||20)/100,pF=Math.max(0,1-pD-pR);
 const fx=b.fixas.map(d=>({...d})),ms=b.mensais.map(d=>({...d})),ds=b.caras.map(d=>({...d})),todas=[...fx,...ms,...ds];
 const tot=todas.reduce((x,d)=>x+d.rem,0),cost=b.sonho?+b.sonho.cost:0;
 let res=0,son=b.sonho?Math.min(+b.sonho.saved||0,cost):0,fut=0,T=0;
 const pagas={},snap={},al=[{},{}],aperto={};let livre=todas.length?null:0,resMes=null,sonMes=b.sonho?(son>=cost?0:null):null;
 const alvo=b.alvo,mais=o.mais||0,cap=k=>(k===1?b.G:k===2?(b.G+alvo)/2:alvo)+mais;
 const marca=(x,s)=>{if(T<2&&s>.005)al[T][x.id]=(al[T][x.id]||0)+s};
 const poe={div:v=>{for(const x of ds){if(v<=.005)break;if(x.rem<=.005)continue;const s=Math.min(x.rem,v);x.rem-=s;v-=s;marca(x,s)}return v},
  col:v=>{const s=Math.min(Math.max(0,b.capR-res),v);res+=s;return v-s},res:v=>{const s=Math.min(Math.max(0,b.resAlvo-res),v);res+=s;return v-s},
  son:v=>{if(!b.sonho)return v;const s=Math.min(Math.max(0,cost-son),v);son+=s;return v-s},fut:v=>{fut+=v;return 0}};
 const vai=(v,ord)=>{for(const k of ord){if(v<=.005)break;v=poe[k](v)}return v};
 for(let t=0;t<60;t++){T=t;const m=t+1;let solto=0;
  for(const x of fx){if(x.fim!=null&&t>x.fim)solto+=x.v;if(x.rem<=.005||t<x.ini)continue;const s=Math.min(x.rem,x.v);x.rem-=s;if(x.rem<=.005){x.rem=0;x.fim=t}}
  let pool=t<b.m0?0:cap(t-b.m0+1)+solto;if(t===0)pool=Math.max(0,pool-b.jaPago);
  if(t===b.m0&&o.extra)vai(o.extra,['div','res','son','fut']);
  // antes do plano começar, o valor por mês que a pessoa marcou segue a data dela, como as parcelas
  const pagaMs=x=>{if(x.rem<=.005||t<x.ini)return;const quer=Math.min(x.rem,x.v),s=t<b.m0?quer:Math.min(quer,Math.max(0,pool));x.rem-=s;if(t>=b.m0)pool-=s;marca(x,s);if(s<quer-.5)aperto[x.id]=(aperto[x.id]||0)+1};
  // o que não pode atrasar vai pro topo do plano; depois o valor por mês que a pessoa escolheu
  for(const x of ms)if(x.nv===1)pagaMs(x);
  if(t>=b.m0)for(const x of ds){if(pool<=.005)break;if(x.nv!==1||x.rem<=.005)continue;const s=Math.min(x.rem,pool);x.rem-=s;pool-=s;marca(x,s)}
  for(const x of ms)if(x.nv!==1)pagaMs(x);
  if(pool>.005){if(ds.some(x=>x.rem>.005)){const r=vai(pool*pR,['col']);vai(pool*pD+r,['div','res','son','fut']);vai(pool*pF,['son','div','res','fut'])}
   else{vai(pool*pF,['son','res','fut']);vai(pool*(1-pF),['res','son','fut'])}}
  for(const x of todas)if(x.rem<=.005&&pagas[x.id]==null)pagas[x.id]=m;
  if(livre==null&&todas.every(x=>x.rem<=.005))livre=m;
  if(resMes==null&&res>=b.resAlvo-.5)resMes=m;
  if(b.sonho&&sonMes==null&&son>=cost-.5)sonMes=m;
  if(H.includes(m))snap[m]={div:todas.reduce((x,d)=>x+Math.max(0,d.rem),0),res,son,fut,pagas:todas.filter(x=>pagas[x.id]!=null).map(x=>({nome:x.nome,m:pagas[x.id]}))}}
 return {tot,snap,livre,resMes,sonMes,cost,pagas,al,aperto}}

/* ---------- os cinco marcos ---------- */
function marcos(b,s,tipo,nasc){let prev=0;const nD=b.todas.length;return H.map(h=>{const z=s.snap[h],it=[],sn=b.sonho;let tit;
 const novas=z.pagas.filter(x=>x.m>prev&&x.m<=h).map(x=>x.nome);
 if(h===3){tit='Casa arrumada';
  it.push(b.alvo>b.G?`Liberar ${cash(b.alvo)} por mês pro plano (hoje sobram ${cash(b.G)})`:`Separar ${cash(b.alvo)} por mês, no dia em que o dinheiro cai`);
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

const ICP=t=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${(PERFIS[t]||PERFIS.construtor).ic}</svg>`;

/* ---------- o roteiro pronto pro resto do app (agenda, dívidas, formulário) ---------- */
let AG={k:'',v:null};
function agora(){const st=sett()||{},k=[TODAY,JSON.stringify((S.debts||[]).map(d=>[d.id,d.paid,d.total,d.status,d.forma,d.parcN,d.parcV,d.mesV,d.ate,d.mesFixo,d.nextDue,d.due,d.nivel,d.urgent,d.priority,d.juros,d.familia,(d.payments||[]).length,!!d.acordo,d.naFatura&&d.naFatura.k])),
  JSON.stringify(st.perfil||null),JSON.stringify(st.rule||null),JSON.stringify(st.parcIgn||[]),JSON.stringify(st.parcNao||[]),(S.bills||[]).length,(S.tx||[]).length,(S.txPrev||[]).length,(S.txHist||[]).length,(S.agenda||[]).length,(S.dreams||[]).map(x=>x.id+x.cost+x.saved+x.done).join()].join('|');
 if(AG.k===k)return AG.v;const b=base(),s=simula(b),fim={};for(const x of b.todas){const m=s.pagas[x.id];fim[x.id]=m!=null?ymOff(m-1):''}
 AG={k,v:{b,s,al:s.al,fim,dia:diaPlano(),m0:b.m0}};return AG.v}
window.PLANO={base,simula:o=>simula(base(),o),agora,dia:diaPlano,cap:()=>base().alvo,mede};

const ICF={cartao:'card',financiamento:'car',pessoal:'bank',consignado:'bank',cheque:'bank',carne:'bag',impostos:'bank',contas:'bolt',pessoa:'user'};
PG.plano=function(o){o=o||{};const b=base(),p=b.p;
 if(!p||!PERFIS[p.tipo]){V_page('plano','Seu perfil',`<div class="vpl-vazio">${ditoImg('pensa',{big:1,cls:'vpl-dv'})}<h1 class="vt">Seu roteiro começa nas perguntas</h1><p class="vlead">Me conta como o dinheiro entra, o que pega e qual é o seu sonho. Com isso eu monto o seu perfil e o plano de 3 meses a 5 anos.</p></div><div class="vbottom">${B('data-vplano-ob','Responder as perguntas','vbtn p')}</div>`,{reopen:PG.plano});return}
 const P=PERFIS[p.tipo],tr=(p.tracos||[]).filter(t=>PERFIS[t]),s=simula(b),M=marcos(b,s,p.tipo,p.nasc),E=eSe(b,s),me=b.me;
 const totDiv=b.ativas.reduce((x,d)=>x+remOf(d),0),viver=Math.max(0,b.R0-b.alvo-b.lazer),pF=Math.max(0,100-(+b.rule.debt||70)-(+b.rule.reserve||20));
 const at=passoAtual(b),idade=idadeEm(p.nasc,0),cur=fotoRoteiro(b,s),mud=mudou((sett()||{}).roteiro,cur,b),falta=meta24(b,s);
 guardaFoto(cur);
 const resumo=[b.todas.length?['knot','Livre das dívidas',s.livre!=null?qm(s.livre):'Depois de 5 anos']:['knot','Dívidas',b.ativas.length?'Só as baratas, nas parcelas':'Nenhuma'],
  ['shield','Reserva completa',s.resMes!=null?qm(s.resMes):'Depois de 5 anos'],b.sonho?['star',String(b.sonho.name),s.sonMes!=null?(s.sonMes===0?'Já guardado':qm(s.sonMes)):'Depois de 5 anos']:null].filter(Boolean);
 // o que entrou no banco x o que a pessoa contou
 let fala=`${o.first?'Pronto! ':''}Montei seu roteiro com o que você me contou${idade?`, pros seus ${idade} anos`:''}. Ele se ajusta sozinho quando você paga uma dívida ou muda a renda.`;
 if(me&&b.Rd>0){const dif=me.tot-me.n*b.Rd;if(Math.abs(dif)>me.n*b.Rd*.1)fala=`${me.n>1?`Nos últimos ${me.n} meses`:'No mês passado'} entrou ${cash(me.tot)} nas suas contas, ${cash(Math.abs(dif))} ${dif>0?'a mais':'a menos'} do que você me contou. ${dif>0?'Por isso o roteiro ficou mais rápido.':'Ajustei o roteiro pra isso.'}`}
 else if(me)fala=`Montei seu roteiro com o que entrou nas suas contas ${me.n>1?`nos últimos ${me.n} meses`:'no mês passado'}. Ele se ajusta sozinho quando você paga uma dívida ou a renda muda.`;
 // o que pagar até o fim do mês do plano
 const fimMes=ymd(new Date(NOW.getFullYear(),NOW.getMonth()+b.m0+1,0));let its=[];try{its=dvItens(pd(ymd(new Date(NOW.getFullYear(),NOW.getMonth()-2,1))),pd(fimMes)).filter(x=>!x.done)}catch(x){}
 const totIts=its.reduce((a,x)=>a+(+x.amount||0),0),famDe=id=>{const d=(S.debts||[]).find(x=>x.id===id);return d?ICF[mFam(d)[0]]||'knot':'knot'};
 const pagar=its.length?`${head('O que pagar')}<p class="vfine vpl-ate">Até ${pd(fimMes).getDate()} de ${MES[pd(fimMes).getMonth()]}: ${plural(its.length,'pagamento','pagamentos')}, ${V.cash(totIts)}. Você faz o Pix, eu marco.</p>
${panel(its.slice(0,8).map(x=>row(`data-vpg="${esc(x.debt)}" data-on="${esc(x.on)}"`,famDe(x.debt),esc(x.title),`${esc(x.plano?'até '+V.diaMes(x.on):V.diaMes(x.on))} · ${esc(x.sub||'')}${x.pix?' · vi o Pix':''}`,V.cash(+x.amount||0),x.on<TODAY&&!x.plano?'var(--v-coral)':'var(--v-act)')).join(''))}`:'';
 // cada dívida e quando ela acaba
 const lin=[...b.fixas.map(x=>({x,t:'fix'})),...b.mensais.map(x=>({x,t:'mes'})),...b.caras.map(x=>({x,t:'dito'}))].map(o=>({...o,m:s.pagas[o.x.id]})).sort((a,c)=>(a.m??999)-(c.m??999));
 const cada=lin.length||b.baratas.length?`${head('Cada dívida')}${panel(lin.map(({x,t,m})=>{const a0=(s.al[0]||{})[x.id]||0,a1=(s.al[1]||{})[x.id]||0;
   const sub=t==='fix'?`${plural(x.n,'parcela','parcelas')} de ${V.cash(x.v)}${x.atr?' · uma atrasada':''}`:t==='mes'?(x.acordo?`Acordo · ${V.cash(x.v)} por mês`:`${V.cash(x.v)} por mês, como você escolheu${s.aperto[x.id]?' · passa do que sobra':''}`)
    :`O Dito decide · ${a0>=1?V.cash(a0)+' este mês':a1>=1?V.cash(a1)+' no mês que vem':'depois das outras'}`;
   return row(x.cartao?'data-vpage="parcelas"':`data-dvver="${esc(x.id)}"`,ICF[x.fam]||'knot',esc(x.nome),esc(x.cartao?'No cartão · '+sub:x.naF?'Na fatura · '+sub:sub),m!=null?`<span class="vpl-fim">${mesC(ymOff(m-1))}</span>`:'<span class="vpl-fim">+5 anos</span>',t==='fix'?'var(--v-mint)':'var(--v-act)')}).join('')
  +b.baratas.map(d=>row(`data-edit="${esc(d.id)}"`,ICF[mFam(d)[0]]||'car',esc(String(d.name||'Dívida')),'Me conta as parcelas pra eu saber quando acaba','','var(--v-dim)')).join(''))}`:'';
 const rapido=falta?`<div class="vcard vpl-rap"><strong>Pra sair em até 2 anos</strong><p>${falta.falta?`No ritmo de hoje, as dívidas acabam ${s.livre!=null?'em '+qm(s.livre).toLowerCase():'depois de 5 anos'}. Pra ficar livre até ${mesAno(META-1).toLowerCase()}, faltam ${cash(falta.falta)} por mês no plano.`:'Com o que sobra hoje, as dívidas passam de 5 anos. O primeiro passo é achar dinheiro no mês: sem isso, nenhum plano anda.'}</p>
<ul>${b.caras.some(d=>d.j>=6)?`<li>${VI('arrows',17)}Renegociar ${esc(b.caras.filter(d=>d.j>=6)[0].nome)}: acordo costuma cortar juro e multa.</li>`:''}<li>${VI('search',17)}Cortar assinaturas e cobranças repetidas: a Caça-assinatura acha.</li><li>${VI('coins',17)}Renda extra (um freela, vender o que não usa): vai direto pro plano.</li></ul></div>`:'';
 const banco=me?`<p class="vfine vpl-banco">${VI('bank',14)}${me.n>1?`Pelo banco: média de ${cash(me.R)} por mês nos últimos ${me.n} meses${me.varia?`, de ${cash(me.lo)} a ${cash(me.hi)}`:''}. Sobrou ${cash(Math.max(0,me.G))} por mês.`:`Pelo banco: no mês passado entrou ${cash(me.R)} e ${me.G>=0?`sobrou ${cash(me.G)}`:`saiu ${cash(-me.G)} a mais do que entrou`}.`}</p>`:'';
 const h=`<div class="vpl-hero"><span class="vpl-ic" style="--c1:${P.c[0]};--c2:${P.c[1]}">${ICP(p.tipo)}</span><div><p class="vpl-lab">${o.first?'Seu perfil':'Perfil'}</p><h1 class="vpl-nome">${esc(P.n)}</h1></div></div>
${tr.length?`<div class="vpl-tr">${tr.map(t=>`<span>+ ${esc(PERFIS[t].n)}</span>`).join('')}</div>`:''}
<p class="vpl-d">${esc(P.d)}</p>
<div class="vpl-dito">${ditoImg('ideia',{cls:'vdav vpl-da'})}<p>${fala}</p></div>
${mud.length?`${head('O que mudou')}${panel(mud.map(([ic,t])=>`<div class="vrow vpl-se">${V.icon?V.icon(ic,'var(--v-act)'):''}<span class="info"><strong style="font-weight:500">${t}</strong></span></div>`).join(''))}`:''}
${head('Hoje')}<div class="vstats vpl-hoje"><div><span>${VI('downLeft',18)}Entra por mês</span><b>${b.R>0?cash(b.R):'—'}</b></div><div><span class="vmint">${VI('coins',18)}Sobra por mês</span><b>${cash(b.G0)}</b></div>
<div><span>${VI('knot',18)}${b.ativas.length===1?'1 dívida':b.ativas.length+' dívidas'}</span><b>${cash(totDiv)}</b></div><div><span class="vmint">${VI('star',18)}Sonho</span><b class="vpl-sn">${b.sonho?esc(String(b.sonho.name)):'Nenhum ainda'}</b></div></div>
${banco}
${pagar}
${head('Seu roteiro')}<div class="vpl-res">${resumo.map(([ic,l,v])=>`<div><span>${VI(ic,17)}${esc(l)}</span><b>${esc(v)}</b></div>`).join('')}</div>
${rapido}
${cada}
<ol class="vpl-tl">${M.map((m,i)=>`<li class="vpl-st"><span class="vpl-dot" aria-hidden="true"></span><p class="vpl-q"><b>${m.h<12?m.h+' meses':m.h===12?'1 ano':m.h/12+' anos'}</b><span>${esc(m.quando)}${m.idade?' · você com '+m.idade:''}</span></p>
<h3>${esc(m.tit)}</h3><ul>${m.it.map(x=>`<li>${x}</li>`).join('')}</ul>
<div class="vpl-bars">${m.bar.map(([l,v])=>`<div><span>${esc(l)}<b>${pc(v)}%</b></span>${track(pc(v))}</div>`).join('')}</div></li>`).join('')}</ol>
${head('Onde gastar','data-vpage="teto"','Tetos')}<div class="vcard vpl-gas"><p class="vpl-gl">Com ${b.R>0?'a sua renda de':'uma renda de'} ${cash(b.R0)} por mês</p>
<div class="vpl-split" aria-hidden="true"><i style="flex:${viver};background:#8e90ff"></i><i style="flex:${b.lazer};background:#ffb3c7"></i><i style="flex:${b.alvo};background:var(--v-mint)"></i></div></div>
${panel(row('','home','Pra viver','Moradia, contas, mercado e transporte',cash(viver),'#8e90ff',false)+row('','heart','Pra você','Lazer e um mimo: sem isso ninguém aguenta',cash(b.lazer),'#ffb3c7',false)+row('','flag','Pro plano',`${+b.rule.debt||70}% dívidas · ${+b.rule.reserve||20}% reserva · ${pF}% sonho`,cash(b.alvo),'var(--v-mint)',false))}
${head('Onde investir')}<ol class="vpl-cam">${PASSOS.map(([t,d],i)=>{const st=i===0&&at<=2?'on':i<at?'ok':i===at?'on':'';return `<li class="${st}"><span class="n">${st==='ok'?VI('check',15):i+1}</span><div><b>${t}${i===at?'<em>Você está aqui</em>':st==='on'?'<em class="j">Junto</em>':''}</b><small>${d}</small></div></li>`}).join('')}</ol>
<div class="vnotice vpl-ouro"><p><b>Regras de ouro.</b> Desconfie de ganho alto e rápido. Aposta não é investimento. Não pegue empréstimo pra investir.</p><p class="vpl-fine">O Dito não indica investimento: isso aqui é educação financeira. Pra escolher onde aplicar, fale com um profissional certificado.</p></div>
${E.length?head('E se…')+panel(E.map(([ic,t])=>`<div class="vrow vpl-se">${V.icon?V.icon(ic,'var(--v-act)'):''}<span class="info"><strong style="font-weight:500">${t}</strong></span></div>`).join('')):''}
${head('Como eu vou te ajudar')}${panel(P.h.map(t=>`<div class="vrow vpl-se">${V.icon?V.icon('checkBadge','var(--v-mint)'):''}<span class="info"><strong style="font-weight:500">${esc(t)}</strong></span></div>`).join(''))}
<p class="vnote vpl-como">Como fiz as contas: renda de ${cash(b.R0)}${me?` (o que entrou nas suas contas ${me.n>1?`nos últimos ${me.n} meses`:'no mês passado'}${b.w<1&&b.Rd>0?', junto com o que você me contou':''})`:b.R>0?'':' (o salário mínimo, porque você não informou)'} e ${cash(b.alvo)} por mês pro plano a partir do 3º mês${b.m0?', começando no mês que vem':''}. Parcelas (as do cartão também, que eu acho no banco) seguem nas datas delas e, quando uma acaba, o valor dela vai pro plano. Primeiro o que não pode atrasar, depois o valor por mês que você escolheu; o resto segue a sua regra de dividir entrada, na ordem da prioridade e do juro. Conta simples: sem juros novos (as dívidas caras renegociadas no começo) e sem rendimento.${b.baratas.length?' Financiamento e consignado sem parcelas anotadas seguem fora da conta.':''}</p>
<div class="vbottom">${B('data-vplano-ob','Refazer as perguntas','vbtn s')}</div>`;
 V_page('plano','Seu perfil',h,{reopen:PG.plano});
 if(!calm()){const box=document.querySelector('#sheetBody .vpl-tl');if(box)[...box.children].forEach((el,i)=>el.animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:420,delay:120+i*60,easing:E_OUT,fill:'backwards'}))}};

document.addEventListener('click',e=>{const t=e.target&&e.target.closest&&e.target.closest('[data-vplano-ob]');if(!t)return;e.preventDefault();e.stopImmediatePropagation();
 try{closeSheet()}catch(x){}setTimeout(()=>{try{obStart(!!(sett().perfil))}catch(x){console.warn(x)}},250)},true);

/* fim do primeiro acesso: o app abre já no perfil */
{const f0=obFinish;obFinish=async function(){const r=await f0.apply(this,arguments);setTimeout(()=>{try{if(!OB.on&&sett().perfil)PG.plano({first:true})}catch(x){console.warn('perfil depois da entrada',x)}},1500);return r}}
if(window.GWdev)setTimeout(()=>{if(window.GWdev)window.GWdev.plano={base:()=>base(),simula:o=>simula(base(),o),abre:o=>PG.plano(o),agora:()=>agora(),mede:()=>mede(),meta:()=>{const b=base();return meta24(b,simula(b))}}},0);
})();
