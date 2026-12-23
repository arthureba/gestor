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

/* ---------- o que entra na conta ---------- */
function base(){const p=(sett()||{}).perfil||null,a=(p&&p.respostas)||{};
 const R=+((p&&p.renda)??a.renda)||0,R0=R>0?R:MSALMIN,G0=Math.max(0,+((p&&p.sobra)??a.sobra)||0),G=Math.min(G0,r10(R0*.8)); // nas contas, a sobra vai até 80% da renda
 const varia=!!((p&&p.varia)||a.varia||(p&&p.tipo==='onda'));
 const alvo=Math.max(G,r10(R0*.10)),lazer=r10(R0*.05);           // meta: 10% da renda pro plano (ou o que já sobra, se for mais)
 const gastos=Math.max(R0-G,R0*.6),resAlvo=Math.max(500,r100(gastos*(varia?6:3)));
 const rule=sett().rule||{debt:70,reserve:20,free:10,reserveCap:3000},capR=Math.min(+rule.reserveCap||3000,resAlvo);
 const ativas=(S.debts||[]).filter(d=>d.status!=='quitada'&&remOf(d)>0);
 const caras=ativas.filter(d=>!BARATAS.includes(mFam(d)[0])).map(d=>({id:d.id,nome:String(d.name||'Dívida').trim(),rem:remOf(d),j:+(mJuros(d)??0)||0})).sort((x,y)=>y.j-x.j||x.rem-y.rem);
 const baratas=ativas.filter(d=>BARATAS.includes(mFam(d)[0]));
 const sonho=(S.dreams||[]).filter(d=>!d.done&&(+d.cost||0)>0).sort((x,y)=>(x.order??99)-(y.order??99))[0]||null;
 return {p,a,R,R0,G,G0,varia,alvo,lazer,gastos,resAlvo,capR,rule,ativas,caras,baratas,sonho}}

/* ---------- mês a mês, 5 anos ----------
   Com dívida cara: a regra do app (dívidas / reserva até o colchão / sonho); colchão cheio, a parte dele vai pras dívidas.
   Sem dívida cara: reserva completa, depois o sonho, depois o futuro (uma parte sempre pro sonho). */
function simula(b,o){o=o||{};const pD=(+b.rule.debt||70)/100,pR=(+b.rule.reserve||20)/100,pF=Math.max(0,1-pD-pR);
 const ds=b.caras.map(d=>({...d})),tot=ds.reduce((x,d)=>x+d.rem,0),cost=b.sonho?+b.sonho.cost:0;
 let res=0,son=b.sonho?Math.min(+b.sonho.saved||0,cost):0,fut=0;
 const pagas={},snap={};let livre=ds.length?null:0,resMes=null,sonMes=b.sonho?(son>=cost?0:null):null;
 const alvo=b.alvo+(o.mais||0),cap=m=>m===1?b.G:m===2?(b.G+alvo)/2:alvo;
 const poe={div:v=>{for(const x of ds){if(v<=.005)break;if(x.rem<=.005)continue;const s=Math.min(x.rem,v);x.rem-=s;v-=s}return v},
  col:v=>{const s=Math.min(Math.max(0,b.capR-res),v);res+=s;return v-s},res:v=>{const s=Math.min(Math.max(0,b.resAlvo-res),v);res+=s;return v-s},
  son:v=>{if(!b.sonho)return v;const s=Math.min(Math.max(0,cost-son),v);son+=s;return v-s},fut:v=>{fut+=v;return 0}};
 const vai=(v,ord)=>{for(const k of ord){if(v<=.005)break;v=poe[k](v)}return v};
 for(let m=1;m<=60;m++){
  if(m===1&&o.extra)vai(o.extra,['div','res','son','fut']);
  const pool=cap(m);
  if(pool>0){if(ds.some(x=>x.rem>.005)){const r=vai(pool*pR,['col']);vai(pool*pD+r,['div','res','son','fut']);vai(pool*pF,['son','div','res','fut'])}
   else{vai(pool*pF,['son','res','fut']);vai(pool*(1-pF),['res','son','fut'])}}
  for(const x of ds)if(x.rem<=.005&&pagas[x.id]==null)pagas[x.id]=m;
  if(livre==null&&ds.every(x=>x.rem<=.005))livre=m;
  if(resMes==null&&res>=b.resAlvo-.5)resMes=m;
  if(b.sonho&&sonMes==null&&son>=cost-.5)sonMes=m;
  if(H.includes(m))snap[m]={div:ds.reduce((x,d)=>x+Math.max(0,d.rem),0),res,son,fut,pagas:ds.filter(x=>pagas[x.id]!=null).map(x=>({nome:x.nome,m:pagas[x.id]}))}}
 return {tot,snap,livre,resMes,sonMes,cost}}

/* ---------- os cinco marcos ---------- */
function marcos(b,s,tipo,nasc){let prev=0;return H.map(h=>{const z=s.snap[h],it=[],sn=b.sonho;let tit;
 const novas=z.pagas.filter(x=>x.m>prev&&x.m<=h).map(x=>x.nome);
 if(h===3){tit='Casa arrumada';
  it.push(b.alvo>b.G?`Liberar ${cash(b.alvo)} por mês pro plano (hoje sobram ${cash(b.G)})`:`Separar ${cash(b.alvo)} por mês, no dia em que o dinheiro cai`);
  const alta=b.caras.filter(d=>d.j>=6).slice(0,2).map(d=>d.nome);if(alta.length)it.push(`Renegociar ${lista(alta)} pra parar o juro alto`);
  it.push(HAB[tipo]||HAB.recomeco)}
 else if(b.caras.length&&z.div>.005)tit='Dívidas encolhendo';
 else if(b.caras.length&&s.livre>prev&&s.livre<=h)tit='Livre das dívidas caras';
 else if(z.res<b.resAlvo-.5)tit='Reserva crescendo';
 else if(sn&&s.sonMes!=null&&s.sonMes>prev&&s.sonMes<=h)tit='Sonho realizado';
 else if(sn&&z.son<s.cost-.5)tit='Sonho chegando';
 else tit='Futuro em construção';
 if(b.caras.length){if(z.div>.005){if(h>3)it.push(`${z.pagas.length} de ${b.caras.length} ${b.caras.length>1?'dívidas caras quitadas':'dívida cara quitada'} · faltam ${cash(z.div)}`)}
  else if(s.livre>prev&&s.livre<=h)it.push(`Última dívida cara quitada em ${mesAno(s.livre).toLowerCase()}`)}
 if(novas.length)it.push(`Tchau, ${lista(novas.slice(0,3))}${novas.length>3?' e mais '+(novas.length-3):''}`);
 if(z.res>=b.resAlvo-.5){if(s.resMes>prev)it.push(`Reserva completa: ${cash(b.resAlvo)}, ${b.varia?6:3} meses de gastos`)}
 else if(z.res>0)it.push(b.caras.length&&z.div>.005?`Colchão: ${cash(z.res)} de ${cash(b.capR)}`:`Reserva: ${cash(z.res)} de ${cash(b.resAlvo)}`);
 if(sn){if(s.sonMes!=null&&s.sonMes<=h){if(s.sonMes>prev)it.push(`${String(sn.name)}: dinheiro todo guardado`)}
  else if(z.son>0)it.push(`${String(sn.name)}: ${pc(z.son/s.cost)}% guardado`)}
 if(z.fut>.5&&h>=12)it.push(`${cash(z.fut)} guardados pro futuro`);
 if(h===60)it.push('Hora de estudar investimentos de longo prazo, com calma');
 const bar=[];if(s.tot>0)bar.push(['Dívidas caras',1-z.div/s.tot]);bar.push(['Reserva',z.res/b.resAlvo]);if(sn)bar.push(['Sonho',z.son/(s.cost||1)]);
 prev=h;return {h,quando:mesAno(h),idade:idadeEm(nasc,h),tit,it:it.slice(0,4),bar}})}

/* ---------- e se ---------- */
function eSe(b,s){const out=[],dif=(a,c)=>a!=null&&c!=null&&c<a?a-c:0,meta=b.caras.length?['livre','as dívidas caras acabam']:b.sonho?['sonMes','o sonho chega']:['resMes','a reserva fica completa'];
 const s1=simula(b,{mais:100}),s2=simula(b,{extra:b.R0}),k=meta[0];
 if(s[k]==null&&s1[k]!=null)out.push(['coins',`Com ${cash(100)} a mais por mês, ${meta[1]} em ${mesAno(s1[k]).toLowerCase()}, dentro dos 5 anos.`]);
 else if(dif(s[k],s1[k]))out.push(['coins',`Com ${cash(100)} a mais por mês, ${meta[1]} ${prazo(dif(s[k],s1[k]))} antes.`]);
 if(s[k]==null&&s2[k]!=null)out.push(['sparkle',`Um dinheiro extra do tamanho da sua renda (13º, restituição, um freela), ${b.caras.length?'direto na dívida mais cara':'direto no plano'}, traz isso pra ${mesAno(s2[k]).toLowerCase()}.`]);
 else if(dif(s[k],s2[k]))out.push(['sparkle',`Um dinheiro extra do tamanho da sua renda (13º, restituição, um freela), ${b.caras.length?'direto na dívida mais cara':'direto no plano'}, adianta tudo em ${prazo(dif(s[k],s2[k]))}.`]);
 if(b.caras.some(d=>d.j>=6))out.push(['arrows','Trocar uma dívida cara por uma mais barata, renegociando ou pela portabilidade, costuma ser o maior atalho.']);
 if(b.varia)out.push(['shield','Mês fraco? O colchão segura as contas fixas sem virar dívida nova.']);
 return out}

/* ---------- o caminho do dinheiro (educação financeira) ---------- */
const PASSOS=[['Colchão','Um pouco guardado pra imprevisto não virar dívida nova.'],
 ['Dívidas caras','Cartão, cheque especial e empréstimo primeiro: os juros delas são bem maiores que qualquer rendimento seguro.'],
 ['Reserva completa','3 meses de gastos (6, se a renda varia), num lugar seguro, com resgate no mesmo dia e garantia. Nada que oscile.'],
 ['Sonhos com data','Cada sonho com a sua meta, separado da reserva.'],
 ['Futuro','Pra objetivos de anos, vale estudar e diversificar com calma. Pra escolher produtos, fale com um profissional certificado.']];
function passoAtual(b){if(b.caras.length)return 1;if(((b.a&&b.a.hoje)||'')!=='reserva')return 2;return b.sonho?3:4}

const ICP=t=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${(PERFIS[t]||PERFIS.construtor).ic}</svg>`;

window.PLANO={base};
PG.plano=function(o){o=o||{};const b=base(),p=b.p;
 if(!p||!PERFIS[p.tipo]){V_page('plano','Seu perfil',`<div class="vpl-vazio">${ditoImg('pensa',{big:1,cls:'vpl-dv'})}<h1 class="vt">Seu roteiro começa nas perguntas</h1><p class="vlead">Me conta como o dinheiro entra, o que pega e qual é o seu sonho. Com isso eu monto o seu perfil e o plano de 3 meses a 5 anos.</p></div><div class="vbottom">${B('data-vplano-ob','Responder as perguntas','vbtn p')}</div>`,{reopen:PG.plano});return}
 const P=PERFIS[p.tipo],tr=(p.tracos||[]).filter(t=>PERFIS[t]),s=simula(b),M=marcos(b,s,p.tipo,p.nasc),E=eSe(b,s);
 const totDiv=b.ativas.reduce((x,d)=>x+remOf(d),0),viver=Math.max(0,b.R0-b.alvo-b.lazer),pF=Math.max(0,100-(+b.rule.debt||70)-(+b.rule.reserve||20));
 const at=passoAtual(b),idade=idadeEm(p.nasc,0);
 const resumo=[b.caras.length?['knot','Dívidas caras',s.livre!=null?mesAno(s.livre):'Depois de 5 anos']:['knot','Dívidas caras',b.ativas.length?'Só as baratas, nas parcelas':'Nenhuma'],
  ['shield','Reserva completa',s.resMes!=null?mesAno(s.resMes):'Depois de 5 anos'],b.sonho?['star',String(b.sonho.name),s.sonMes!=null?(s.sonMes===0?'Já guardado':mesAno(s.sonMes)):'Depois de 5 anos']:null].filter(Boolean);
 const h=`<div class="vpl-hero"><span class="vpl-ic" style="--c1:${P.c[0]};--c2:${P.c[1]}">${ICP(p.tipo)}</span><div><p class="vpl-lab">${o.first?'Seu perfil':'Perfil'}</p><h1 class="vpl-nome">${esc(P.n)}</h1></div></div>
${tr.length?`<div class="vpl-tr">${tr.map(t=>`<span>+ ${esc(PERFIS[t].n)}</span>`).join('')}</div>`:''}
<p class="vpl-d">${esc(P.d)}</p>
<div class="vpl-dito">${ditoImg('ideia',{cls:'vdav vpl-da'})}<p>${o.first?'Pronto! ':''}Montei seu roteiro com o que você me contou${idade?`, pros seus ${idade} anos`:''}. Ele se ajusta sozinho quando você paga uma dívida ou muda a renda.</p></div>
${head('Hoje')}<div class="vstats vpl-hoje"><div><span>${VI('downLeft',18)}Entra por mês</span><b>${b.R>0?cash(b.R):'—'}</b></div><div><span class="vmint">${VI('coins',18)}Sobra hoje</span><b>${cash(b.G0)}</b></div>
<div><span>${VI('knot',18)}${b.ativas.length===1?'1 dívida':b.ativas.length+' dívidas'}</span><b>${cash(totDiv)}</b></div><div><span class="vmint">${VI('star',18)}Sonho</span><b class="vpl-sn">${b.sonho?esc(String(b.sonho.name)):'Nenhum ainda'}</b></div></div>
${head('Seu roteiro')}<div class="vpl-res">${resumo.map(([ic,l,v])=>`<div><span>${VI(ic,17)}${esc(l)}</span><b>${esc(v)}</b></div>`).join('')}</div>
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
<p class="vnote vpl-como">Como fiz as contas: renda de ${cash(b.R0)}${b.R>0?'':' (o salário mínimo, porque você não informou)'} e ${cash(b.alvo)} por mês pro plano a partir do 3º mês. O dinheiro do plano segue a sua regra de dividir entrada. Conta simples: sem juros novos (as dívidas caras renegociadas no começo) e sem rendimento.${b.baratas.length?' Financiamento e consignado seguem nas parcelas.':''}</p>
<div class="vbottom">${B('data-vplano-ob','Refazer as perguntas','vbtn s')}</div>`;
 V_page('plano','Seu perfil',h,{reopen:PG.plano});
 if(!calm()){const box=document.querySelector('#sheetBody .vpl-tl');if(box)[...box.children].forEach((el,i)=>el.animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:420,delay:120+i*60,easing:E_OUT,fill:'backwards'}))}};

document.addEventListener('click',e=>{const t=e.target&&e.target.closest&&e.target.closest('[data-vplano-ob]');if(!t)return;e.preventDefault();e.stopImmediatePropagation();
 try{closeSheet()}catch(x){}setTimeout(()=>{try{obStart(!!(sett().perfil))}catch(x){console.warn(x)}},250)},true);

/* fim do primeiro acesso: o app abre já no perfil */
{const f0=obFinish;obFinish=async function(){const r=await f0.apply(this,arguments);setTimeout(()=>{try{if(!OB.on&&sett().perfil)PG.plano({first:true})}catch(x){console.warn('perfil depois da entrada',x)}},1500);return r}}
if(window.GWdev)setTimeout(()=>{if(window.GWdev)window.GWdev.plano={base:()=>base(),simula:o=>simula(base(),o),abre:o=>PG.plano(o)}},0);
})();
