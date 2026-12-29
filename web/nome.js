/* ---------- Meu nome: o score, as propostas de acordo e o que o banco sabe das dívidas ----------
   O score quem calcula é a Serasa: a pessoa anota o número que vê lá e o app acompanha e explica.
   As propostas ficam na própria dívida (d.ofertas); o plano sai das contas de NPLANO com o dinheiro
   de verdade (saldo menos as contas até a próxima entrada, menos o do dia a dia) e com a sobra do mês
   pra dívidas (a mesma do roteiro). Empréstimos e financiamentos vêm da Pluggy e viram dívida com um toque. */
(function(){
const V=window.VIO,NP=window.NPLANO;if(!V||!NP)return;
const {VI,B,R,panel,head,row,setH,hap,calm,E_OUT,SPRING,POP,V_page,PG,P,sb,eyeBtn,dayLong,cash,money,back}=V;
const diaMes=V.diaMes||(iso=>dayLong(iso));
const pct=x=>Math.round(Math.max(0,x)*100)+'%';
const pctJ=j=>(Math.round(j*10)/10).toLocaleString('pt-BR')+'%';
const nb=s=>{let t=String(s??'').trim().replace(/[R$\s\u00a0]/g,'');if(!t)return NaN;
 t=/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)||t.includes(',')?t.replace(/\./g,'').replace(',','.'):t;return Number(t)};
const vIn=n=>Number.isFinite(n)&&n>0?String(Math.round(n*100)/100).replace('.',','):'';
const espera=async(ok,ms=2500)=>{const t0=Date.now();while(!ok()&&Date.now()-t0<ms)await new Promise(r=>setTimeout(r,60));return ok()};
const tom=()=>{try{return ditoTom()}catch(x){return 'lata'}};
const face=k=>{try{return ditoFace(k)}catch(x){return ''}};

/* ---------- a tela (#nome). Abre por dentro de Dívidas ---------- */
{const dv=document.getElementById('v-dividas');
 if(dv&&!document.getElementById('v-nome')){const s=document.createElement('section');s.className='view';s.id='v-nome';
  s.innerHTML='<div class="vv"><div class="vnav" id="vTopN"></div><div id="vNome"></div></div>';dv.after(s)}
 if(typeof TABS!=='undefined'&&!TABS.includes('nome'))TABS.splice(Math.max(0,TABS.indexOf('gestor')),0,'nome');
 if(location.hash==='#nome'&&typeof route==='function')setTimeout(route,0)}

/* ---------- dados ---------- */
const scoreHist=()=>{const a=(sett()||{}).score;return (Array.isArray(a)?a:[]).filter(x=>x&&Number.isFinite(+x.v)&&/^\d{4}-\d{2}-\d{2}$/.test(x.em||'')).sort((x,y)=>x.em.localeCompare(y.em))};
const scoreAt=()=>{const h=scoreHist();return h[h.length-1]||null};
async function scoreSalva(v){if(!root||!S.settingsFresh){toast('Ainda carregando, tenta em instantes');return false}
 const h=scoreHist().filter(x=>x.em!==TODAY);h.push({v:Math.round(v),em:TODAY,at:Date.now()});
 try{await root.update({score:h.slice(-48)});return true}catch(x){toast('Não salvou, tenta de novo');return false}}
async function scoreApaga(em){if(!root)return;try{await root.update({score:scoreHist().filter(x=>x.em!==em)})}catch(x){toast('Não apagou')}}
const abertas=()=>(S.debts||[]).filter(d=>d.status!=='quitada'&&remOf(d)>0);
const ofs=d=>Array.isArray(d&&d.ofertas)?d.ofertas.filter(o=>o&&o.id):[];
const ofSt=o=>o.st==='aceita'?'aceita':o.st==='recusada'?'recusada':o.vale&&o.vale<TODAY?'vencida':'aberta';
const ofVal=o=>+o.vista>0?+o.vista:(+o.entrada||0)+(+o.n||0)*(+o.parcela||0);
function todas(){const out=[];for(const d of S.debts||[])for(const o of ofs(d))out.push({d,o,st:ofSt(o)});
 const ord={aberta:0,aceita:1,vencida:2,recusada:3};
 return out.sort((a,b)=>ord[a.st]-ord[b.st]||(a.st==='aberta'?String(a.o.vale||'9999').localeCompare(String(b.o.vale||'9999')):String(b.o.em||'').localeCompare(String(a.o.em||''))))}
const negs=()=>abertas().filter(d=>d.neg==='negativada'||d.neg==='protesto');
async function salvaDivida(d,patch){const id=await put('debts',d.id,{...d,id:undefined,...patch,updatedAt:Date.now()});return id}

/* o dinheiro de verdade pra um acordo: o livre até a próxima entrada, menos o do dia a dia nesse tempo */
function contexto(d){const T=V.teto?V.teto():null,g=T&&T.g,bud=(sett()||{}).budgets||{};let agora=null;
 if(g){const ess=Math.max(25,((+bud.comida||0)+(+bud.transporte||0))/30);agora=Math.max(0,g.livre-g.dias*ess)}
 let capMes=0;try{const b=window.PLANO&&PLANO.base();if(b)capMes=Math.round(b.alvo*((+b.rule.debt||70)/100))}catch(x){}
 const outras=(S.debts||[]).filter(x=>x!==d&&x.status!=='quitada'&&remOf(x)>0).map(x=>({nome:String(x.name||'Dívida'),j:+(mJuros(x)??0)||0,rem:remOf(x)}));
 return {agora,ate:g?g.ate:null,venc:g?g.venc:null,capMes,caix:+S.bank.caix||0,outras,juros:d?+(mJuros(d)??0)||0:0}}
const planoDe=(d,o,c)=>NP.calc({devia:o.devia,vista:o.vista,entrada:o.entrada,n:o.n,parcela:o.parcela,vale:o.vale,hoje:TODAY,...(c||contexto(d))});

/* ---------- o arco do score: os mesmos risquinhos do teto, com a cor de cada faixa ---------- */
const FXC=['#ff928f','#ffd166','#ceb7ff','#75e0bd'];
const corDe=s=>FXC[NP.faixa(s).i];
function scoreArc(v){const N=57,k=HIDE?-1:Math.round((N-1)*Math.max(0,Math.min(1,(+v||0)/1000)));let m='';
 const pt=(i,r)=>{const a=(-122+i*244/(N-1))*Math.PI/180;return [(165+Math.sin(a)*r).toFixed(1),(154-Math.cos(a)*r).toFixed(1)]};
 for(let j=0;j<N;j++){const big=j%7===0,a=pt(j,142),b=pt(j,142-(big?20:14)),on=j<=k;
  m+=`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"${on?` class="on" style="--i:${j}"`:''} stroke="${on?corDe(j/(N-1)*1000):big?'#655e73':'#403b4c'}"/>`}
 const p=k<0?null:pt(k,134);
 return `<svg viewBox="0 0 330 240" aria-hidden="true"><g stroke-width="5.2" stroke-linecap="round">${m}</g>${p?`<g class="pin" style="color:${corDe(v)}" transform="translate(${p[0]} ${p[1]})"><circle r="15" opacity=".17" fill="currentColor"/><circle r="8.8" fill="currentColor"/><circle r="4.4" fill="#221b30"/></g>`:''}</svg>`}
function gauge(s,lab){const f=NP.faixa(s.v);
 return `<div class="vgauge vnga" role="img" aria-label="${esc(HIDE?'Score oculto':`Score ${s.v}, faixa ${f.nome}`)}">${scoreArc(s.v)}<div class="vgm"><span class="vsmall">${esc(lab||'Seu score')}</span><b class="vnnum" data-v="${s.v}">${HIDE?'•••':s.v}</b><span class="vchip vnf${f.i}">${esc(f.nome)}</span></div></div>`}
/* acende os risquinhos um depois do outro e conta o número (uma vez por valor novo) */
let ANIM='';
function anima(box,v){if(calm()||HIDE)return;const g=box.querySelector('.vnga');if(!g)return;
 const ls=[...g.querySelectorAll('line.on')],pin=g.querySelector('.pin'),n=g.querySelector('.vnnum'),t=Math.min(900,ls.length*16);
 ls.forEach((l,i)=>l.animate([{opacity:.15},{opacity:1}],{duration:220,delay:i*16,easing:E_OUT,fill:'backwards'}));
 if(pin)pin.animate([{opacity:0,transform:pin.getAttribute('transform')+' scale(.4)'},{opacity:1,transform:pin.getAttribute('transform')+' scale(1)'}],{duration:520,delay:t,easing:POP,fill:'backwards'});
 if(n){const t0=performance.now(),go=now=>{const u=Math.min(1,(now-t0)/t),q=1-Math.pow(1-u,3);n.textContent=String(Math.round(v*q));if(u<1&&n.isConnected)requestAnimationFrame(go);else n.textContent=String(v)};requestAnimationFrame(go)}}

/* ---------- a tela do score ---------- */
function cardScore(){const s=scoreAt();
 if(!s)return `<div class="vcard vnsc vnsc0"><div class="vnsc-h">${VI('gauge',21)}<span>Seu score</span></div>
  <h2>Qual é o seu score hoje?</h2><p class="vsmall">Veja de graça no app ou no site da Serasa e anote aqui. Eu guardo a linha do tempo e mostro o que faz ele subir.</p>
  <div class="vnsc-in"><input class="vin" id="vnScore" inputmode="numeric" enterkeyhint="done" maxlength="4" autocomplete="off" placeholder="De 0 a 1000" aria-label="Seu score, de 0 a 1000">${B('id="vnScoreGo" disabled','Guardar','vbtn p')}</div>
  <p class="verr" id="vnScoreErr" role="alert"></p></div>`;
 const h=scoreHist(),ant=h.length>1?h[h.length-2]:null,dl=ant?s.v-ant.v:0,px=NP.proxima(s.v),idade=NP.dias(s.em,TODAY);
 const quando=s.em===TODAY?'Anotado hoje':idade===1?'Anotado ontem':'Anotado em '+diaMes(s.em);
 return `<div class="vcard vnsc"><div class="vnsc-h">${VI('gauge',21)}<span>Seu score</span>${B('data-vpage="score"','Atualizar'+VI('next',15),'vlink')}</div>
  ${gauge(s,'Serasa Score')}
  <p class="vnsc-l">${esc(quando)}${dl&&!HIDE?` · <b class="${dl>0?'vmint':'vnc'}">${dl>0?'+':'−'}${Math.abs(dl)}</b> desde ${esc(diaMes(ant.em))}`:''}</p>
  <p class="vnsc-p">${HIDE?'':px?`Faltam ${px.falta} pontos pra faixa ${px.nome}.`:'Faixa mais alta. Agora é manter.'}</p>
  ${idade>=30?'<p class="vnote warn">Faz mais de um mês. Vale olhar de novo na Serasa.</p>':''}</div>`}

/* o próximo passo: uma coisa só, a que mais pesa agora */
function passo(){const t=tom(),L=todas().filter(x=>x.st==='aberta'),c=contexto(null);c.venc=vencidas(c);
 const vence=L.filter(x=>x.o.vale&&NP.dias(TODAY,x.o.vale)<=7)[0];
 if(vence){const n=NP.dias(TODAY,vence.o.vale),q=n===0?'hoje':n===1?'amanhã':`em ${n} dias`;
  return {k:'vence',h:`A proposta de <strong>${esc(vence.d.name)}</strong> vence ${q}. ${HIDE?'':esc(cash(ofVal(vence.o),true))+(+vence.o.vista>0?' à vista.':' no total.')}`,go:`data-vnof="${esc(vence.d.id)}:${esc(vence.o.id)}"`,cta:'Ver o plano'}}
 if(c.venc&&c.venc.length){const tot=c.venc.reduce((a,x)=>a+x.v,0),n=c.venc.length;
  const fala={lata:`${n===1?'Uma conta venceu':n+' contas venceram'}: ${cash(tot,true)}. Pagar em dia é o que mais pesa no score.`,pistola:`${n===1?'Uma conta venceu':n+' contas venceram'}: ${cash(tot,true)}. Conta atrasada derruba o score, porra. Paga primeiro.`};
  return {k:'vence',h:esc(fala[t]||fala.lata),go:'data-vpage="teto"',cta:'Ver as contas'}}
 const ng=negs();if(ng.length){const tot=ng.reduce((a,d)=>a+remOf(d),0);
  return {k:'fala',h:`${ng.length===1?'Uma dívida está':ng.length+' dívidas estão'} no seu nome (${esc(cash(tot,true))}). Chegou proposta de desconto? Anote que eu faço o plano.`,go:'data-vpage="ofNova"',cta:'Chegou uma proposta'}}
 const s=scoreAt();
 if(s&&NP.dias(s.em,TODAY)>=30)return {k:'fala',h:'Faz um mês que você anotou o score. Bora ver se ele mudou?',go:'data-vpage="score"',cta:'Atualizar o score'}
 if(!s)return null;
 const ok={lata:'Tudo em dia por aqui. Agora é constância: fatura inteira, todo mês.',firme:'Tudo em dia. Mantém a fatura inteira todo mês que o score responde.',calmo:'Tudo em dia. Sem pressa: é a constância que faz o score subir.',pistola:'Tudo em dia. Agora é constância: fatura inteira todo mês, sem vacilo.'};
 return {k:'boa',h:esc(ok[t]||ok.lata)}}
function cardPasso(){const r=passo();if(!r)return '';
 return `<article class="vdito vndito" aria-label="Próximo passo"><div class="vdito-row">${face(r.k)}<div class="vdito-b"><small class="vdito-by">${VI('sparkle',13)}Próximo passo</small><p>${r.h}</p>${r.go?`<button type="button" class="vlink vdito-go" ${r.go}>${esc(r.cta)}${VI('arrowRight',16)}</button>`:''}</div></div></article>`}

function linhaOferta({d,o,st}){const pl=st==='aberta'?planoDe(d,o):null,v=ofVal(o),desc=+o.devia>0?1-v/(+o.devia):0;
 const sub=st==='aberta'?[VERD[pl.k]||'',o.vale?'vale até '+diaMes(o.vale):'sem prazo'].filter(Boolean).join(' · '):st==='aceita'?'Acordo fechado':st==='vencida'?'Venceu em '+diaMes(o.vale):'Você não fechou';
 const col=st==='aberta'?'var(--v-act)':st==='aceita'?'var(--v-mint)':'var(--v-dim2)';
 return row(`data-vnof="${esc(d.id)}:${esc(o.id)}"`,st==='aceita'?'checkBadge':'tag',esc(d.name),esc(sub),cash(v,true)+(desc>=.01&&!HIDE?`<small class="vnoff">−${pct(desc)}</small>`:''),col)}
const VERD={quitar:'Dá pra quitar',juntar:'Dá pra juntar',parcelar:'Parcelado cabe',contra:'Contraproposta',depois:'Agora não cabe',outra:'Outra dívida antes',vencida:'Venceu',faltadado:'Falta o valor'};
function secOfertas(){const L=todas(),ab=L.filter(x=>x.st==='aberta'),resto=L.filter(x=>x.st!=='aberta').slice(0,4);
 if(!L.length)return head('Propostas de acordo')+`<div class="vcard vnof0">${VI('tag',26)}<p>Chegou proposta pra quitar dívida com desconto? Anote aqui. Eu cruzo com o seu dinheiro e digo se dá pra quitar, juntar, parcelar ou contrapropor.</p>${B('data-vpage="ofNova"',VI('plus',18)+'Chegou uma proposta','vbtn p')}</div>`;
 return head('Propostas de acordo')+panel(ab.concat(resto).map(linhaOferta).join(''))+`<div class="vnacts">${B('data-vpage="ofNova"',VI('plus',18)+'Chegou uma proposta','vbtn s')}</div>`}

/* ---------- empréstimos do banco (Pluggy) ---------- */
const EMP={at:0,busy:false,sync:{}};
const ign=()=>{const a=(sett()||{}).emprIgn;return Array.isArray(a)?a:[]};
const ligada=l=>(S.debts||[]).find(d=>d.loanId===l.id);
const sugestoes=()=>((S.loans&&S.loans.items)||[]).filter(l=>+l.saldo>0&&!ligada(l)&&!ign().includes(l.id));
async function emprLe(force){if(S.bank.status!=='ok'||S.bank.fonte!=='pluggy'||EMP.busy)return;if(!force&&Date.now()-EMP.at<30*60e3)return;
 EMP.busy=true;EMP.at=Date.now();
 try{const r=await call('open_finance_list_loans',{});S.loans={items:Array.isArray(r.items)?r.items:[],at:Date.now()};await emprSync();renderNome()}
 catch(x){/* sem empréstimo pra mostrar: fica como estava */}finally{EMP.busy=false}}
/* dívida ligada a um empréstimo do banco acompanha o saldo que o banco informa */
async function emprSync(){for(const l of (S.loans&&S.loans.items)||[]){const d=ligada(l);if(!d||EMP.sync[d.id]===l.saldo)continue;
 const rem=remOf(d);if(Math.abs(rem-(+l.saldo||0))<1){EMP.sync[d.id]=l.saldo;continue}
 EMP.sync[d.id]=l.saldo;await salvaDivida(d,{total:(+d.paid||0)+(+l.saldo||0),status:+l.saldo>0?'aberta':'quitada',loanAt:l.coletado||TODAY})}}
const famDe=l=>l.tipo==='FINANCING'?'financiamento':l.consignado?'consignado':l.tipo==='UNARRANGED_ACCOUNT_OVERDRAFT'?'cheque':l.tipo==='INVOICE_FINANCING'?'cartao':'pessoal';
const subEmp=l=>{const p=l.parcelas||{};return [p.atrasadas>0?`${p.atrasadas===1?'1 parcela atrasada':p.atrasadas+' parcelas atrasadas'}`:'',p.total?`${p.pagas} de ${p.total} pagas`:'',l.institution||''].filter(Boolean).join(' · ')};
function secBanco(){const L=sugestoes();if(!L.length)return '';
 return head('Achei no seu banco')+panel(L.map(l=>row(`data-vnemp="${esc(l.id)}"`,'bank',esc(l.nome),esc(subEmp(l)),cash(l.saldo,true),l.parcelas&&l.parcelas.atrasadas>0?'var(--v-coral)':'var(--v-act)')).join(''))}

/* ---------- o que mexe no seu score, com o que o app sabe ---------- */
function faturasSeguidas(){const pdOf=b=>(b.payments||[]).reduce((a,p)=>a+(+p.amount||0),0);
 const bs=(S.bills||[]).filter(b=>+b.total_amount>0&&String(b.due_date).slice(0,10)<=TODAY).sort((a,b)=>String(b.due_date).localeCompare(String(a.due_date)));
 let n=0;for(const b of bs){if(pdOf(b)>=+b.total_amount-1)n++;else break}return n}
function vencidas(c){if(c.venc)return c.venc;try{return itemsBetween(pd(NP.soma(TODAY,-30)),pd(NP.soma(TODAY,-1))).filter(x=>!x.done&&x.kind!=='receber'&&+x.amount>0).map(x=>({nome:x.title,v:+x.amount,on:x.on}))}catch(x){return []}}
function checks(){const c=contexto(null),out=[],chk=(sett()||{}).nomeChk||{};c.venc=vencidas(c);
 if(c.venc&&c.venc.length){const tot=c.venc.reduce((a,x)=>a+x.v,0);out.push({st:'c',ic:'clock',p:29,t:c.venc.length===1?'1 conta vencida':c.venc.length+' contas vencidas',s:`${cash(tot,true)} em aberto. Pague antes de tudo: é o que mais pesa.`,go:'data-vpage="teto"'})}
 else out.push({st:'ok',ic:'clock',p:29,t:'Nenhuma conta vencida',s:'Pagar até o vencimento é o que mais pesa no score.'});
 if(S.billsOk&&(S.bills||[]).some(b=>+b.total_amount>0&&String(b.due_date).slice(0,10)<=TODAY)){const n=faturasSeguidas();
  out.push(n>0?{st:'ok',ic:'card',p:29,t:n===1?'Última fatura paga inteira':`${n} faturas seguidas pagas inteiras`,s:'Fatura inteira no vencimento conta a favor. Só o mínimo, conta contra.'}
   :{st:'w',ic:'card',p:29,t:'A última fatura não aparece paga inteira',s:'Pagar só o mínimo pesa contra o score e cai no rotativo. Se já pagou, o banco pode demorar pra mostrar.'})}
 const ng=negs(),ab=abertas();
 if(ng.length)out.push({st:'c',ic:'shield',p:21,t:ng.length===1?'1 dívida no seu nome':ng.length+' dívidas no seu nome',s:'Quitar ou fechar acordo tira a negativação. Pelo Limpa Nome, no Pix, o score sobe na hora.',go:'data-vpage="negativadas"'});
 else if(ab.length)out.push({st:'n',ic:'shield',p:21,t:'Alguma dívida está no seu nome?',s:'Marque as que estão negativadas ou protestadas. Eu priorizo essas.',go:'data-vpage="negativadas"'});
 else out.push({st:'ok',ic:'shield',p:21,t:'Nenhuma dívida aberta',s:'Sem dívida negativada, esse pedaço do score fica limpo.'});
 out.push({st:'n',ic:'search',p:12,t:'Pedir crédito em vários lugares',s:'Cada pedido de cartão ou empréstimo consulta seu CPF. Muitos em pouco tempo derrubam o score.'});
 out.push(chk.cad?{st:'ok',ic:'user',p:8,t:'Dados conferidos',s:`Você conferiu em ${diaMes(chk.cad)}: cadastro na Serasa e Cadastro Positivo.`}
  :{st:'n',ic:'user',p:8,t:'Dados e Cadastro Positivo',s:'Confira no app da Serasa se seu cadastro está certo e se o Cadastro Positivo está ativo.',btn:B('data-vncad','Já conferi','vchip k')});
 out.push({st:'n',ic:'calendar',p:24,t:'Tempo de mercado',s:'Quanto mais tempo pagando crédito em dia, melhor. Não precisa abrir conta nova pra isso.'});
 return out}
const COR={c:'var(--v-coral)',ok:'var(--v-mint)',w:'#ffd166',n:'var(--v-act)'};
function secMexe(){return head('O que mexe no seu score')+panel(checks().map(c=>{const ic=`<span class="vico" style="color:${COR[c.st]}">${VI(c.ic,23)}</span>`,inner=`${ic}<span class="info"><strong>${esc(c.t)}</strong><small>${esc(c.s)}</small>${c.btn||''}</span><span class="vnpeso" aria-label="Peso no score: ${c.p}%">${c.p}%</span>`;
 return c.go?`<button type="button" class="vrow vnchk ${c.st}" ${c.go}>${inner}${VI('next',16)}</button>`:`<div class="vrow vnchk ${c.st}">${inner}</div>`}).join(''),'vnmexe')}

const PTX={pag:'Fatura, empréstimo, carnê e contas de luz, água e telefone pagos até o vencimento. Pagar só o mínimo do cartão pesa contra.',
 exp:'Há quanto tempo você usa crédito: o primeiro cartão, o primeiro contrato. Quanto mais tempo pagando certo, melhor.',
 div:'Dívida negativada, protesto em cartório, cheque sem fundo. Quitar ajuda; quanto antes, menos pesa.',
 busca:'Cada pedido de cartão, empréstimo ou financiamento é uma consulta ao seu CPF. Muitas em pouco tempo parecem aperto.',
 cad:'Seus dados atualizados na Serasa e o Cadastro Positivo ativo.',contr:'Os créditos que você tem abertos hoje.'};
function secPesos(){return head('Como o score é feito')+`<div class="vcard vnpesos">${NP.PESOS.map(([k,n,p])=>`<details class="vnpd"><summary><span class="vnpn">${esc(n)}</span><b>${p}%</b><span class="vnbar" aria-hidden="true"><i style="--w:${(p/29*100).toFixed(1)}%"></i></span></summary><p>${esc(PTX[k])}</p></details>`).join('')}<p class="vfine">Pesos que a Serasa divulga. A conta é dela; o Desatou só explica.</p></div>`}

const MITOS=[['v','Pagar a fatura inteira até o vencimento ajuda o score.','É o hábito de maior peso. Cada fatura paga no prazo entra no Cadastro Positivo.'],
 ['s','Fatura maior sobe mais o score.','A Serasa não diz isso em lugar nenhum. O que conta é pagar em dia e inteiro, não o tamanho da fatura.'],
 ['m','Ganhar mais sobe o score.','A renda não entra direto na conta. O que conta é o jeito de pagar.'],
 ['m','Pagar a fatura adiantado dá ponto extra.','Não dá bônus. Pagar até o vencimento já conta igual.'],
 ['m','Olhar o próprio score derruba ele.','Ver o seu score é de graça e não mexe na pontuação.'],
 ['v','Quitar dívida negativada pelo Limpa Nome, no Pix, sobe o score na hora.','A Serasa atualiza na hora quando o acordo dela é pago no Pix.'],
 ['m','Pagando alguém, dá pra limpar o histórico.','É golpe. Ninguém apaga histórico por dinheiro.'],
 ['m','Cancelar ou diminuir o cartão sobe o score.','Mexer no limite, por si só, não muda. O que conta é pagar certo.'],
 ['m','Troféu do Desatou sobe o score.','Quem calcula o score é a Serasa. O troféu comemora os mesmos hábitos que fazem ele subir.']];
const MLAB={v:'Verdade',m:'Mito',s:'Sem base'};
function secMitos(){return head('Mitos e verdades')+`<div class="vcard vnmitos">${MITOS.map(([k,f,e])=>`<details class="vnmd"><summary><span class="vchip vnm-${k}">${MLAB[k]}</span><span>${esc(f)}</span></summary><p>${esc(e)}</p></details>`).join('')}</div>`}

function secSonho(){const d=(S.dreams||[]).find(x=>!x.done&&/\b(casa|ap(e|ê|artamento|to)?|im[oó]vel|carro|moto|financ)/i.test(String(x.name||'')));if(!d)return '';
 return `<div class="vcard vnsonho">${VI('flag',22)}<div><strong>Pro sonho: ${esc(d.name)}</strong><p class="vsmall">Pra financiar, o banco olha o score, a renda e quanto dela já vai pra parcela. Nome limpo e score na faixa Bom (501 ou mais) ajudam a abrir a porta.</p></div></div>`}

function renderNome(){const box=document.getElementById('vNome');if(!box)return;
 setH(document.getElementById('vTopN'),`<a class="vr" href="#dividas" aria-label="Voltar pra Dívidas">${VI('back',22)}</a><strong>Score</strong>${eyeBtn()}`);
 if(S.bank.status==='ok')emprLe();
 const c=contexto(null),s=scoreAt();
 const k=[HIDE,TODAY,tom(),JSON.stringify(scoreHist().slice(-2)),JSON.stringify((sett()||{}).nomeChk||{}),ign().join(),
  (S.debts||[]).map(d=>[d.id,d.name,remOf(d),d.status,d.neg||'',d.loanId||'',ofs(d).map(o=>o.id+ofSt(o)+ofVal(o)).join()].join(':')).join(),
  ((S.loans&&S.loans.items)||[]).map(l=>l.id+l.saldo).join(),c.venc?c.venc.map(x=>x.v).join():'-',c.agora==null?'-':Math.round(c.agora/50),c.capMes,
  S.billsOk?faturasSeguidas():'-',(S.dreams||[]).map(d=>d.name+(d.done?1:0)).join(),(S.agenda||[]).map(a=>a.id+(a.done?1:0)+(a.doneDates||[]).length).join()].join('|');
 if(box._k===k)return;box._k=k;
 box.innerHTML=cardScore()+cardPasso()+secOfertas()+secBanco()+secMexe()+secPesos()+secMitos()+secSonho()
  +`<p class="vfine vnrod">${VI('lock',14)}O Desatou não consulta seu CPF. Você anota o score e eu acompanho. Quem calcula é a Serasa.</p>`;
 if(s&&ANIM!==s.em+s.v&&document.body.dataset.tab==='nome'){ANIM=s.em+s.v;anima(box,s.v)}
 if(V.V&&V.V.roll)try{V.V.roll(box)}catch(x){}}
{const rd=renderDebts;renderDebts=function(){rd();try{renderNome()}catch(x){console.warn('meu nome',x)}}}
new MutationObserver(()=>{if(document.body.dataset.tab!=='nome')return;const s=scoreAt(),box=document.getElementById('vNome');
 if(box&&s&&ANIM!==s.em+s.v){ANIM=s.em+s.v;anima(box,s.v)}if(S.bank.status==='ok')emprLe()}).observe(document.body,{attributes:true,attributeFilter:['data-tab']});

/* ---------- página do score: atualizar e a linha do tempo ---------- */
function linha(h){if(h.length<2)return '';const pts=h.slice(-12),W=300,H=86,lo=Math.min(...pts.map(p=>p.v)),hi=Math.max(...pts.map(p=>p.v)),span=Math.max(60,hi-lo);
 const xy=(p,i)=>[(i/(pts.length-1)*(W-16)+8).toFixed(1),(H-10-((p.v-lo)/span)*(H-24)).toFixed(1)];
 const d=pts.map((p,i)=>xy(p,i).join(' ')).join(' L ');const last=xy(pts[pts.length-1],pts.length-1);
 return `<svg class="vnline" viewBox="0 0 ${W} ${H}" aria-hidden="true"><path d="M ${d}" fill="none" stroke="var(--v-act)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>${pts.map((p,i)=>{const q=xy(p,i);return `<circle cx="${q[0]}" cy="${q[1]}" r="${i===pts.length-1?5.5:3.2}" fill="${corDe(p.v)}"/>`}).join('')}<text x="${(+last[0]-12).toFixed(1)}" y="${Math.max(14,+last[1]-12).toFixed(1)}" text-anchor="end" fill="var(--v-dim)" font-size="12">${pts[pts.length-1].v}</text></svg>`}
PG.score=function(){const s=scoreAt(),h=scoreHist();
 V_page('score','Seu score',`${s?gauge(s,'Serasa Score'):''}
  <label class="vfield">Score de hoje<input class="vin" id="vnsIn" inputmode="numeric" enterkeyhint="done" maxlength="4" autocomplete="off" placeholder="De 0 a 1000"></label>
  <p class="vfine" style="margin:8px 2px 0">Veja de graça no app ou no <a class="vlink" href="https://www.serasa.com.br/score/" target="_blank" rel="noopener">site da Serasa</a>. Um por dia: anotar de novo hoje troca o de hoje.</p>
  <p class="verr" id="vnsErr" role="alert"></p>
  ${h.length?head('Linha do tempo')+(HIDE?'':linha(h))+panel(h.slice().reverse().slice(0,24).map(x=>{const f=NP.faixa(x.v);return `<button type="button" class="vrow vnhist" data-vnsdel="${esc(x.em)}" aria-label="${esc(`${HIDE?'Score oculto':x.v}, ${f.nome}, ${dayLong(x.em)}. Toque duas vezes pra apagar`)}"><span class="vico" style="color:${FXC[f.i]}">${VI('gauge',23)}</span><span class="info"><strong>${HIDE?'•••':x.v} · ${esc(f.nome)}</strong><small>${esc(dayLong(x.em))}</small></span></button>`}).join('')):''}
  <div class="vbottom">${B('id="vnsGo" disabled','Guardar','vbtn p')}</div>`,{reopen:PG.score});
 setTimeout(()=>{const i=document.getElementById('vnsIn');if(i&&matchMedia('(pointer:fine)').matches)i.focus()},380);
 const g=sb.querySelector('.vnga');if(g&&s)anima(sb,s.v)};
const scoreOk=s=>{const t=String(s||'').trim();return /^\d{1,4}$/.test(t)&&+t<=1000};
async function guardaScore(inp,btn,err){const t=inp.value.trim();if(!scoreOk(t)){err.textContent='O score vai de 0 a 1000.';return}
 btn.disabled=true;const ok=await scoreSalva(+t);btn.disabled=false;if(!ok)return;hap('ok');inp.value='';toast(`Score ${+t} anotado`);return true}

/* ---------- proposta nova ---------- */
const ONDE=[['serasa','Serasa'],['acordo','Acordo Certo'],['credor','App ou site do credor'],['email','E-mail'],['msg','SMS ou WhatsApp'],['ligacao','Ligação'],['cartorio','Carta do cartório']];
const NEG=[['negativada','Negativada'],['protesto','Protestada em cartório'],['nao','Nada disso'],['nsei','Não sei']];
const OFF={on:false};
function ofZera(dId){const d=dId?(S.debts||[]).find(x=>x.id===dId):null;
 Object.assign(OFF,{on:true,d:d?d.id:'',nova:false,nome:'',devia:d?vIn(remOf(d)):'',forma:'vista',vista:'',entrada:'',n:'',parcela:'',vale:'',onde:'',neg:d&&d.neg?d.neg:''})}
function ofLe(){const g=id=>{const e=document.getElementById(id);return e?e.value:null},set=(k,id)=>{const v=g(id);if(v!=null)OFF[k]=v};
 set('nome','vnfNome');set('devia','vnfDevia');set('vista','vnfVista');set('entrada','vnfEnt');set('n','vnfN');set('parcela','vnfParc');set('vale','vnfVale')}
const chip=(attr,on,lab)=>B(`${attr} aria-pressed="${!!on}"`,lab,'vchip'+(on?' on':''));
PG.ofNova=function(o){if(!OFF.on||(o&&o.d!==undefined))ofZera(o&&o.d);const ab=abertas(),f=OFF.forma;
 V_page('ofNova','Chegou uma proposta',`<p class="vsmall">Anote a proposta do jeito que chegou. Eu faço as contas com o seu dinheiro.</p>
  <div class="vfield">De qual dívida?<div class="vseg vnchips" role="group">${ab.map(d=>chip(`data-vnfd="${esc(d.id)}"`,OFF.d===d.id,esc(d.name))).join('')}${chip('data-vnfd=""',OFF.nova,VI('plus',14)+'Outra')}</div></div>
  ${OFF.nova?`<label class="vfield">De quem é a dívida<input class="vin" id="vnfNome" autocomplete="off" placeholder="Ex.: loja, banco, operadora" value="${esc(OFF.nome)}"></label>`:''}
  <label class="vfield">Quanto você devia<input class="vin" id="vnfDevia" inputmode="decimal" placeholder="R$ 0" value="${esc(OFF.devia)}"></label>
  <div class="vfield">Como é a proposta<div class="vseg" role="group">${[['vista','À vista'],['parcelas','Parcelado'],['ambos','Os dois']].map(([k,l])=>chip(`data-vnfm="${k}"`,f===k,l)).join('')}</div></div>
  ${f!=='parcelas'?`<label class="vfield">Valor à vista<input class="vin" id="vnfVista" inputmode="decimal" placeholder="R$ 0" value="${esc(OFF.vista)}"></label>`:''}
  ${f!=='vista'?`<div class="vn3col"><label class="vfield">Entrada<input class="vin" id="vnfEnt" inputmode="decimal" placeholder="R$ 0" value="${esc(OFF.entrada)}"></label><label class="vfield">Parcelas<input class="vin" id="vnfN" inputmode="numeric" maxlength="3" placeholder="10" value="${esc(OFF.n)}"></label><label class="vfield">Cada uma<input class="vin" id="vnfParc" inputmode="decimal" placeholder="R$ 0" value="${esc(OFF.parcela)}"></label></div>`:''}
  <label class="vfield">Vale até<input class="vin" id="vnfVale" type="date" min="${TODAY}" value="${esc(OFF.vale)}"></label>
  <div class="vfield">Onde chegou<div class="vseg vnchips" role="group">${ONDE.map(([k,l])=>chip(`data-vnfo="${k}"`,OFF.onde===k,l)).join('')}</div></div>
  <div class="vfield">Essa dívida está<div class="vseg vnchips" role="group">${NEG.map(([k,l])=>chip(`data-vnfn="${k}"`,OFF.neg===k,l)).join('')}</div></div>
  <p class="verr" id="vnfErr" role="alert"></p>
  <div class="vbottom">${B('id="vnfGo"','Ver o plano','vbtn p')}</div>`,{reopen:PG.ofNova})};
function ofValida(){ofLe();const D=nb(OFF.devia),Vv=nb(OFF.vista),E=nb(OFF.entrada)||0,N=Math.round(nb(OFF.n)),Pp=nb(OFF.parcela),f=OFF.forma;
 if(!OFF.d&&!OFF.nova)return 'Escolha a dívida.';if(OFF.nova&&!OFF.nome.trim())return 'Diga de quem é a dívida.';
 if(!(D>0))return 'Diga quanto você devia.';
 const okV=Vv>0,okP=N>0&&Pp>0;if(f==='vista'&&!okV)return 'Diga o valor à vista.';if(f==='parcelas'&&!okP)return 'Diga as parcelas e o valor de cada uma.';if(f==='ambos'&&!(okV||okP))return 'Diga o valor à vista ou as parcelas.';
 return {devia:D,vista:f!=='parcelas'&&okV?Vv:0,entrada:f!=='vista'&&okP?E:0,n:f!=='vista'&&okP?N:0,parcela:f!=='vista'&&okP?Pp:0,vale:/^\d{4}-\d{2}-\d{2}$/.test(OFF.vale)?OFF.vale:'',onde:OFF.onde,em:TODAY,st:'aberta'}}
async function ofGuarda(){const r=ofValida(),err=document.getElementById('vnfErr'),btn=document.getElementById('vnfGo');if(typeof r==='string'){if(err)err.textContent=r;return}
 btn.disabled=true;const o={id:'o'+Date.now().toString(36),...r},neg=['negativada','protesto'].includes(OFF.neg)?OFF.neg:OFF.neg==='nao'?'':undefined;
 let dId=OFF.d;
 if(OFF.nova){dId=await put('debts',null,{name:OFF.nome.trim(),total:o.devia,paid:0,priority:99,due:'',note:'',nextDue:'',urgent:false,status:'aberta',neg:neg||'',ofertas:[o],createdAt:Date.now(),updatedAt:Date.now()})}
 else{const d=(S.debts||[]).find(x=>x.id===dId);if(d)await salvaDivida(d,{ofertas:ofs(d).concat([o]).slice(-8),...(neg!==undefined?{neg}:{})})}
 btn.disabled=false;if(!dId)return;
 await espera(()=>{const d=(S.debts||[]).find(x=>x.id===dId);return !!(d&&ofs(d).some(x=>x.id===o.id))});
 OFF.on=false;hap('ok');P.key='ofVer';PG.ofVer(dId,o.id,true);if(V.sh)V.sh.scrollTop=0}

/* ---------- a proposta e o plano ---------- */
const canal=o=>({serasa:'o app ou o site da Serasa',acordo:'o app ou o site da Acordo Certo',cartorio:'o credor ou o cartório'}[o.onde]||'o app, o site ou a central do credor');
const canalPor=o=>({serasa:'pelo app ou pelo site da Serasa',acordo:'pelo app ou pelo site da Acordo Certo',cartorio:'com o credor ou no cartório'}[o.onde]||'pelo app, pelo site ou pela central do credor');
const abra=o=>({serasa:'Abra o app ou o site da Serasa e ache essa proposta.',acordo:'Abra o app ou o site da Acordo Certo e ache essa proposta.',cartorio:'Fale com o credor ou com o cartório e peça o boleto da proposta.'}[o.onde]||'Abra o app ou o site do credor, ou ligue na central, e ache essa proposta.');
function texto(pl,d,o,c){const t=tom(),nm=esc(d.name),L=[],S2=[];let tit='',msg='';
 const desc=pl.temV?pl.descV:pl.descP,econ=pl.temV?pl.econV:pl.econP;
 const linhaDesc=desc==null?'':desc>.005?`Desconto de ${pct(desc)}: você economiza ${cash(econ,true)}.`:'Essa proposta não tem desconto. Vale pedir um.';
 const ate=c.ate?' até '+diaMes(c.ate):'';
 switch(pl.k){
 case 'quitar':tit={lata:'Dá pra quitar hoje.',firme:'Dá pra quitar hoje. Bora?',calmo:'Dá pra quitar hoje, sem apertar o mês.',pistola:'Quita hoje, porra. Desconto desse não se larga.'}[t]||'Dá pra quitar hoje.';
  L.push(`Tirando as contas${ate} e o do dia a dia, sobram ${cash(pl.agora,true)} livres. Pagando ${cash(pl.V,true)} hoje, ainda ficam ${cash(pl.sobra,true)}.`,linhaDesc);
  S2.push(abra(o),'Confira o nome de quem recebe antes de pagar.',`Pague ${cash(pl.V,true)} e guarde o comprovante.`,'Volte aqui e toque em "Paguei".');break;
 case 'juntar':tit=`Junte ${cash(pl.porSem,true)} por semana e quite até ${diaMes(pl.ate)}.`;
  L.push(pl.agora!=null?`Hoje dá pra separar ${cash(pl.agora,true)}. Faltam ${cash(pl.falta,true)}.`:`Faltam ${cash(pl.falta,true)}.`,`No seu mês sobram uns ${cash(pl.capMes,true)} pra dívidas. ${pl.semanas===1?'Uma semana':pl.semanas+' semanas'} de ${cash(pl.porSem,true)} fecham a conta.`);
  if(pl.comCaixa)L.push('Com a caixinha daria pra quitar hoje, mas o colchão ficaria vazio.');
  if(!pl.vale)L.push('A proposta não tem prazo: mirei em 30 dias. Proposta pode mudar, então não demore.');
  L.push(linhaDesc);S2.push('Toque em "Pôr na agenda" pra eu lembrar da data.',`Toda semana, separe ${cash(pl.porSem,true)} numa caixinha.`,`Até ${diaMes(pl.ate)}, pague ${cash(pl.V,true)} ${canalPor(o)}.`);break;
 case 'parcelar':tit=`Aceite o parcelado: ${pl.N}× de ${cash(pl.P,true)}.`;
  L.push(`A parcela cabe no que sobra pra dívidas no mês (uns ${cash(pl.capMes,true)}).`,`No total, ${cash(pl.totP,true)}${pl.descP>.005?`: ${pct(pl.descP)} de desconto`:''}.`);
  if(pl.temV)L.push(`À vista seriam ${cash(pl.V,true)}, mas hoje não dá sem apertar.`);
  L.push('Se atrasar parcela, o acordo pode ser cancelado e a dívida volta inteira.');
  S2.push(`Feche ${canalPor(o)}.`);if(pl.E>0)S2.push(`Pague a entrada de ${cash(pl.E,true)}.`);S2.push('Toque em "Fechei o acordo" pra eu pôr as parcelas na agenda.');break;
 case 'contra':tit={lata:'Faça uma contraproposta.',firme:'Faça uma contraproposta. Dá pra chegar num acordo.',calmo:'Faça uma contraproposta, no seu ritmo.',pistola:'Isso não cabe. Contraproponha, porra.'}[t]||'Faça uma contraproposta.';
  if(pl.tipo==='vista'){L.push(`Até ${diaMes(pl.ate)} você junta uns ${cash(pl.valor,true)}. Proponha isso à vista.`);
   msg=`Olá! Recebi a proposta para quitar a dívida ${d.name}. Consigo pagar ${cash(pl.valor,true)} à vista até ${dayLong(pl.ate)}. Vocês aceitam esse valor para a quitação total?`}
  else{L.push(`Cabe uma parcela de até ${cash(pl.parcela,true)} por mês. Proponha ${pl.n}× de ${cash(pl.parcela,true)}.`);
   msg=`Olá! Recebi a proposta para a dívida ${d.name}. Consigo pagar em ${pl.n} parcelas de ${cash(pl.parcela,true)}. Vocês aceitam esse acordo para a quitação total?`}
  L.push('Do jeito que veio, a proposta aperta o seu mês.');S2.push(`Copie a mensagem e mande ${canalPor(o)}.`,'Se aceitarem, toque em "Fechei o acordo".');break;
 case 'depois':tit={lata:'Agora não cabe. Segure essa.',firme:'Agora não cabe. Respira, que dá pra voltar nela.',calmo:'Agora não cabe, e tudo bem. Vamos com calma.',pistola:'Agora não cabe. Não fecha o que não dá pra pagar, porra.'}[t]||'Agora não cabe.';
  L.push('Hoje não sobra dinheiro pra isso, nem no mês.','Acordo que não dá pra pagar pode ser cancelado, e a dívida volta inteira.','Primeiro as contas do mês. Quando entrar dinheiro, volte aqui que eu refaço a conta.');
  msg=`Olá! Recebi a proposta para a dívida ${d.name}. Agora não consigo pagar, mas quero quitar. Vocês conseguem manter uma proposta para o mês que vem?`;
  S2.push('Se quiser, peça pra segurarem a proposta. A mensagem está aqui embaixo.');break;
 case 'outra':tit=`Pague ${pl.cara.nome} primeiro.`;
  L.push(`O desconto aqui é pequeno (${pct(pl.descV)}) e ${pl.cara.nome} cobra ${pctJ(pl.cara.j)} ao mês.`,'Cada real lá economiza mais juros. Depois volte nesta.');break;
 case 'vencida':tit='Essa proposta venceu.';L.push('Veja no canal oficial se tem uma nova e anote aqui.');break;
 default:tit='Falta o valor da proposta.';}
 return {tit,L:L.filter(Boolean),S:S2,msg}}
function golpe(o){const m=['email','msg','ligacao'].includes(o.onde);
 return `<div class="vcard vngolpe">${VI('shield',22)}<div><strong>Antes de pagar</strong>${m?'<p class="vnwarn">Proposta que chega por mensagem ou ligação é onde mais tem golpe. Não pague pelo link: ache a proposta no app oficial.</p>':''}
  <ul><li>Feche só pelo canal oficial: ${esc(canal(o))}.</li><li>No boleto ou no Pix, confira o nome de quem recebe: tem que ser o credor ou a plataforma do acordo.</li><li>Não pague com cheque especial nem no cartão: você troca uma dívida parada por uma que cresce rápido.</li><li>Boleto de acordo da Serasa dá pra conferir no <a class="vlink" href="https://www.serasa.com.br/limpa-nome-online/validador-boletos/" target="_blank" rel="noopener">validador da Serasa</a>.</li></ul></div></div>`}
const notaNeg=d=>d.neg==='negativada'?'<p class="vnote">Depois que você paga, o credor tem até 5 dias úteis pra tirar seu nome da negativação.</p>'
 :d.neg==='protesto'?'<p class="vnote">Protesto sai em duas partes: pague o credor, peça a carta de anuência e leve ao cartório. O cancelamento tem custas do cartório.</p>':'';
function resumo(o,pl){const v=ofVal(o),desc=+o.devia>0?1-v/(+o.devia):0,st=ofSt(o),fal=o.vale?NP.dias(TODAY,o.vale):null;
 const prazo=st==='vencida'?`Venceu em ${diaMes(o.vale)}`:o.vale?(fal===0?'Vence hoje':fal===1?'Vence amanhã':`Vale até ${diaMes(o.vale)} · ${fal} dias`):'Sem prazo';
 return `<div class="vcard vnres"><span class="vsmall">Você devia ${cash(+o.devia,true)}</span>
  <div class="vnres-v">${money(v,{short:true})}<span class="vsmall">${+o.vista>0?'à vista':`em ${o.n}× de ${cash(+o.parcela,true)}${+o.entrada>0?` + ${cash(+o.entrada,true)} de entrada`:''}`}</span></div>
  <div class="vnres-c">${desc>.005&&!HIDE?`<span class="vchip ok">${VI('downLeft',14)}${pct(desc)} de desconto</span>`:''}<span class="vchip${st==='vencida'||fal!=null&&fal<=3?' c':' k'}">${VI('clock',14)}${esc(prazo)}</span></div>
  ${+o.vista>0&&+o.n>0?`<p class="vfine">Ou parcelado: ${+o.entrada>0?cash(+o.entrada,true)+' + ':''}${o.n}× de ${cash(+o.parcela,true)} = ${cash(pl.totP,true)}${pl.descP>.005&&!HIDE?` (${pct(pl.descP)} de desconto)`:''}.</p>`:''}</div>`}
const OFV={};
PG.ofVer=function(a,b,nova){let dId=a,oId=b;if(a&&typeof a==='object'){[dId,oId]=String(a.at||'').split(':')}
 const d=(S.debts||[]).find(x=>x.id===dId),o=d&&ofs(d).find(x=>x.id===oId),re=()=>PG.ofVer(dId,oId);
 if(!d||!o){V_page('ofVer','Proposta','<p class="vsmall" style="margin-top:8px">Essa proposta não está mais aqui.</p>',{reopen:re});return}
 Object.assign(OFV,{d:dId,o:oId});const st=ofSt(o),c=contexto(d),pl=planoDe(d,o,c),tx=texto(pl,d,o,c),id=`${esc(d.id)}:${esc(o.id)}`;
 let mid='';
 if(st==='aberta'){const k={quitar:'boa',parcelar:'boa',juntar:'confere',contra:'ideia',depois:'apoio',outra:'teto'}[pl.k]||'fala';
  mid=`<article class="vdito vnverd" aria-label="O plano do Dito"><div class="vdito-row">${face(k)}<div class="vdito-b"><small class="vdito-by">${VI('sparkle',13)}Plano do Dito</small><p><strong>${esc(tx.tit)}</strong></p></div></div>
   ${tx.L.length?`<ul class="vnls">${tx.L.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}</article>
   ${c.agora==null&&pl.k!=='vencida'?'<p class="vnote">Sem o saldo de hoje no app, fiz a conta só com o que sobra no mês.</p>':''}
   ${tx.S.length?head('O caminho')+`<ol class="vcard vnpassos">${tx.S.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>`:''}
   ${tx.msg?`<div class="vcard vnmsg"><small class="vsmall">Mensagem pronta</small><p id="vnMsg">${esc(tx.msg)}</p>${B('data-vncopy',VI('doc',17)+'Copiar','vchip k')}</div>`:''}
   ${pl.k==='juntar'?`<div class="vnacts">${B(`data-vnagenda="${id}"`,VI('calendar',18)+'Pôr na agenda','vbtn s')}</div>`:''}
   ${golpe(o)}${notaNeg(d)}`}
 else if(st==='aceita'){const a2=d.acordo||{};mid=`<div class="vcard vnfeito">${VI('checkBadge',24)}<div><strong>Acordo fechado</strong><p class="vsmall">${a2.forma==='parcelas'?`${a2.n}× de ${cash(a2.parcela,true)}${+a2.entrada>0?` + entrada de ${cash(a2.entrada,true)}`:''}, a partir de ${diaMes(a2.data)}.`:a2.valor?`${cash(a2.valor,true)} à vista em ${diaMes(a2.data)}.`:'Os pagamentos estão na agenda.'} ${d.status==='quitada'?'Já está quitada.':`Falta ${cash(remOf(d),true)}.`}</p></div></div>${notaNeg(d)}`}
 else mid=`<div class="vcard vnfeito off">${VI('clock',24)}<div><strong>${st==='vencida'?'Essa proposta venceu':'Você não fechou essa'}</strong><p class="vsmall">${st==='vencida'?'Veja no canal oficial se tem uma nova e anote aqui.':'Ela fica guardada aqui. Chegou outra? Anote que eu refaço a conta.'}</p></div></div>`;
 const acts=st==='aberta'?`<div class="vbottom">${pl.k==='quitar'?B(`data-vnpaguei="${id}"`,'Paguei','vbtn p')+B(`data-vnac="${id}"`,'Fechei o acordo de outro jeito','vbtn s'):B(`data-vnac="${id}"`,'Fechei o acordo','vbtn p')+B(`data-vnrec="${id}"`,'Não vou fechar','vbtn s')}</div>`
  :`<div class="vbottom">${st!=='aceita'?B(`data-vnnova="${esc(d.id)}"`,VI('plus',18)+'Chegou outra proposta','vbtn s'):''}<button type="button" class="del red" data-vnapaga="${id}" style="margin:0">Apagar esta proposta</button></div>`;
 V_page('ofVer',esc(d.name),resumo(o,pl)+mid+acts,{reopen:re});
 if(nova&&!calm()){const v=sb.querySelector('.vnverd');if(v)v.animate([{opacity:0,transform:'translateY(10px) scale(.98)'},{opacity:1,transform:'none'}],{duration:420,delay:120,easing:SPRING,fill:'backwards'})}};

/* ---------- fechei o acordo ---------- */
const AC={};
PG.acordo=function(dId,oId){const d=(S.debts||[]).find(x=>x.id===dId),o=d&&ofs(d).find(x=>x.id===oId);if(!d||!o)return;
 if(AC.o!==oId){const pl=planoDe(d,o);Object.assign(AC,{d:dId,o:oId,forma:+o.vista>0&&pl.k!=='parcelar'?'vista':+o.n>0?'parcelas':'vista',
  valor:vIn(+o.vista),entrada:vIn(+o.entrada),n:+o.n>0?String(o.n):'',parcela:vIn(+o.parcela),data:o.vale&&o.vale>=TODAY?o.vale:TODAY})}
 const f=AC.forma;
 V_page('acordo','Fechei o acordo',`<p class="vsmall">Conte como ficou. Eu atualizo a dívida e ponho os pagamentos na agenda.</p>
  <div class="vfield">Ficou<div class="vseg" role="group">${chip('data-vnam="vista"',f==='vista','À vista')}${chip('data-vnam="parcelas"',f==='parcelas','Parcelado')}</div></div>
  ${f==='vista'?`<label class="vfield">Valor do acordo<input class="vin" id="vnaV" inputmode="decimal" placeholder="R$ 0" value="${esc(AC.valor)}"></label>`
   :`<div class="vn3col"><label class="vfield">Entrada<input class="vin" id="vnaE" inputmode="decimal" placeholder="R$ 0" value="${esc(AC.entrada)}"></label><label class="vfield">Parcelas<input class="vin" id="vnaN" inputmode="numeric" maxlength="3" placeholder="10" value="${esc(AC.n)}"></label><label class="vfield">Cada uma<input class="vin" id="vnaP" inputmode="decimal" placeholder="R$ 0" value="${esc(AC.parcela)}"></label></div>`}
  <label class="vfield">${f==='vista'?'Dia do pagamento':'Dia do primeiro pagamento'}<input class="vin" id="vnaD" type="date" value="${esc(AC.data)}"></label>
  <p class="verr" id="vnaErr" role="alert"></p>
  <div class="vbottom">${B('id="vnaGo"','Salvar acordo','vbtn p')}</div>`,{reopen:()=>PG.acordo(dId,oId)})};
function acLe(){const g=id=>{const e=document.getElementById(id);return e?e.value:null};for(const [k,id] of [['valor','vnaV'],['entrada','vnaE'],['n','vnaN'],['parcela','vnaP'],['data','vnaD']]){const v=g(id);if(v!=null)AC[k]=v}}
async function acGuarda(){acLe();const err=document.getElementById('vnaErr'),btn=document.getElementById('vnaGo'),d=(S.debts||[]).find(x=>x.id===AC.d),o=d&&ofs(d).find(x=>x.id===AC.o);if(!d||!o)return;
 const vista=AC.forma==='vista',Vv=nb(AC.valor),E=nb(AC.entrada)||0,N=Math.round(nb(AC.n)),Pp=nb(AC.parcela),data=/^\d{4}-\d{2}-\d{2}$/.test(AC.data)?AC.data:'';
 if(vista&&!(Vv>0)){err.textContent='Diga o valor do acordo.';return}if(!vista&&!(N>0&&Pp>0)){err.textContent='Diga as parcelas e o valor de cada uma.';return}if(!data){err.textContent='Diga o dia do pagamento.';return}
 btn.disabled=true;const ok=await fechaAcordo(d,o,vista?{forma:'vista',valor:Vv,data}:{forma:'parcelas',entrada:E,n:N,parcela:Pp,valor:E+N*Pp,data});btn.disabled=false;
 if(!ok)return;AC.o='';hap('ok');back()}
async function fechaAcordo(d,o,a,semAgenda){const antes=remOf(d),paid=+d.paid||0,econ=Math.max(0,antes-a.valor);
 const acordo={...a,em:TODAY,of:o.id,antes:Math.round(antes*100)/100};
 const id=await salvaDivida(d,{total:paid+a.valor,juros:0,nextDue:a.data,acordo,ofertas:ofs(d).map(x=>x.id===o.id?{...x,st:'aceita'}:x.st==='aberta'?{...x,st:'recusada'}:x),status:'aberta'});
 if(!id)return false;
 const ag=(t,v,date,rec,until)=>put('agenda',null,{title:t,amount:Math.round(v*100)/100,kind:'pagar',date,until:until||'',recurring:rec?'monthly':'none',doneDates:[],done:false,updatedAt:Date.now()});
 try{if(semAgenda){}else if(a.forma==='vista')await ag('Acordo · '+d.name,a.valor,a.data);
  else{let ini=a.data;if(a.entrada>0){await ag('Entrada do acordo · '+d.name,a.entrada,a.data);ini=NP.somaMes(a.data,1)}
   await ag('Parcela do acordo · '+d.name,a.parcela,ini,true,NP.somaMes(ini,a.n-1))}}catch(x){}
 await espera(()=>{const x=(S.debts||[]).find(y=>y.id===d.id);return !!(x&&x.acordo&&x.acordo.of===o.id)});
 toast(econ>=1?`Acordo salvo. Economia de ${HIDE?'••••':brl0(econ)}.`:'Acordo salvo.');return true}
async function paguei(d,o){const V0=+o.vista;if(!(V0>0))return;
 const ok=await fechaAcordo(d,o,{forma:'vista',valor:V0,data:TODAY},true);if(!ok)return;
 await payDebt(d.id,V0);PG.ofVer(d.id,o.id)}

/* ---------- quais dívidas estão no seu nome ---------- */
PG.negativadas=function(){const ab=abertas();
 V_page('negativadas','No seu nome',`<p class="vsmall">Marque as dívidas que estão negativadas (Serasa, SPC) ou protestadas em cartório. Elas pesam no score, então eu ponho na frente.</p>
  ${ab.length?panel(ab.map(d=>`<div class="vrow vnnegr"><span class="info"><strong>${esc(d.name)}</strong><small>${cash(remOf(d),true)}</small></span><div class="vseg vnchips" role="group" aria-label="${esc(d.name)}">${[['','Não'],['negativada','Negativada'],['protesto','Cartório']].map(([k,l])=>chip(`data-vnneg="${esc(d.id)}:${k}"`,(d.neg||'')===k,l)).join('')}</div></div>`).join('')):'<p class="vempty">Nenhuma dívida aberta.</p>'}
  <p class="vfine" style="margin:12px 2px 0">Na dúvida, veja no app da Serasa ou consulte protesto de graça no site da Central de Protesto.</p>`,{reopen:PG.negativadas})};

/* ---------- empréstimo do banco ---------- */
const EMV={};
PG.emprestimo=function(id){const l=((S.loans&&S.loans.items)||[]).find(x=>x.id===id);if(!l)return;EMV.id=id;const p=l.parcelas||{},ab=abertas();
 V_page('emprestimo',esc(l.nome),`<div class="vcard vnres"><span class="vsmall">${esc(l.institution||'Seu banco')} · falta pra quitar</span><div class="vnres-v">${money(l.saldo,{short:true})}</div>
   <div class="vnres-c">${p.atrasadas>0?`<span class="vchip c">${VI('clock',14)}${p.atrasadas===1?'1 parcela atrasada':p.atrasadas+' parcelas atrasadas'}</span>`:''}${p.total?`<span class="vchip k">${p.pagas} de ${p.total} pagas</span>`:''}</div></div>
  ${panel([l.taxaMes!=null?row('','chart','Juros',`${pctJ(l.taxaMes)} ao mês`,'','var(--v-act)',false):'',l.cet!=null?row('','info','Custo total (CET)',`${pctJ(l.cet)} ao ano, com tarifas e seguros`,'','var(--v-act)',false):'',l.contratado?row('','doc','Valor contratado',cash(l.contratado,true),'','var(--v-act)',false):'',l.fim?row('','calendar','Termina em',diaMes(l.fim),'','var(--v-act)',false):''].join(''))}
  ${l.coletado?`<p class="vfine" style="margin:10px 2px 0">Dado do banco de ${esc(diaMes(l.coletado))}.</p>`:''}
  <p class="vsmall" style="margin:18px 2px 0">Ponha nas dívidas e o valor acompanha o banco sozinho.</p>
  ${ab.length?`<details class="vnlig"><summary>Já cadastrei essa dívida</summary><div class="vseg vnchips" role="group">${ab.map(d=>chip(`data-vnempld="${esc(d.id)}"`,false,esc(d.name))).join('')}</div></details>`:''}
  <div class="vbottom">${B(`data-vnemppor="${esc(id)}"`,'Pôr nas dívidas','vbtn p')}${B(`data-vnempig="${esc(id)}"`,'Ignorar','vbtn s')}</div>`,{reopen:()=>PG.emprestimo(id)})};
async function emprPor(l){const dId=await put('debts',null,{name:l.nome+(l.institution?' · '+l.institution:''),total:+l.saldo||0,paid:0,priority:99,due:'',note:'',nextDue:'',urgent:false,status:'aberta',familia:famDe(l),juros:l.taxaMes!=null?l.taxaMes:'',loanId:l.id,loanAt:l.coletado||TODAY,createdAt:Date.now(),updatedAt:Date.now()});
 if(!dId)return;EMP.sync[dId]=l.saldo;await espera(()=>(S.debts||[]).some(d=>d.id===dId));hap('ok');toast('Na lista de dívidas');back()}
async function emprLiga(l,dId){const d=(S.debts||[]).find(x=>x.id===dId);if(!d)return;
 await salvaDivida(d,{loanId:l.id,total:(+d.paid||0)+(+l.saldo||0),juros:l.taxaMes!=null?l.taxaMes:(d.juros??''),loanAt:l.coletado||TODAY});EMP.sync[d.id]=l.saldo;
 await espera(()=>{const x=(S.debts||[]).find(y=>y.id===dId);return !!(x&&x.loanId===l.id)});hap('ok');toast('Dívida ligada ao banco');back()}

/* ---------- toques ---------- */
const SEL='[data-vnof],[data-vnemp],[data-vncad],#vnScoreGo,#vnsGo,[data-vnsdel],[data-vnfd],[data-vnfm],[data-vnfo],[data-vnfn],#vnfGo,[data-vnac],[data-vnrec],[data-vnpaguei],[data-vnagenda],[data-vncopy],[data-vnam],#vnaGo,[data-vnneg],[data-vnapaga],[data-vnnova],[data-vnemppor],[data-vnempig],[data-vnempld]';
const par=s=>String(s||'').split(':');
const achar=s=>{const [dId,oId]=par(s),d=(S.debts||[]).find(x=>x.id===dId),o=d&&ofs(d).find(x=>x.id===oId);return {d,o}};
document.addEventListener('click',async e=>{const t=e.target.closest&&e.target.closest(SEL);if(!t||t.disabled)return;e.preventDefault();e.stopImmediatePropagation();const ds=t.dataset;
 if(ds.vnof!=null){const [dId,oId]=par(ds.vnof);hap('leve');PG.ofVer(dId,oId);return}
 if(ds.vnemp!=null){hap('leve');PG.emprestimo(ds.vnemp);return}
 if(ds.vncad!=null){t.disabled=true;try{await root.update({nomeChk:{...((sett()||{}).nomeChk||{}),cad:TODAY}});hap('ok')}catch(x){toast('Não salvou');t.disabled=false}return}
 if(t.id==='vnScoreGo'){const ok=await guardaScore(document.getElementById('vnScore'),t,document.getElementById('vnScoreErr'));return}
 if(t.id==='vnsGo'){const ok=await guardaScore(document.getElementById('vnsIn'),t,document.getElementById('vnsErr'));if(ok){await espera(()=>{const s=scoreAt();return !!(s&&s.em===TODAY)});back()}return}
 if(ds.vnsdel!=null){if(!t.dataset.sure){t.dataset.sure='1';const sm=t.querySelector('small');if(sm)sm.textContent='Toque de novo pra apagar';return}await scoreApaga(ds.vnsdel);await espera(()=>!scoreHist().some(x=>x.em===ds.vnsdel));PG.score();return}
 if(ds.vnfd!=null){ofLe();if(ds.vnfd===''){OFF.nova=true;OFF.d=''}else{const d=(S.debts||[]).find(x=>x.id===ds.vnfd);const pre=OFF.d?(S.debts||[]).find(x=>x.id===OFF.d):null;
   if(!OFF.devia||(pre&&nb(OFF.devia)===Math.round(remOf(pre)*100)/100))OFF.devia=d?vIn(remOf(d)):'';OFF.d=ds.vnfd;OFF.nova=false;if(d&&d.neg&&!OFF.neg)OFF.neg=d.neg}hap('sel');PG.ofNova();return}
 if(ds.vnfm!=null){ofLe();OFF.forma=ds.vnfm;hap('sel');PG.ofNova();return}
 if(ds.vnfo!=null){ofLe();OFF.onde=OFF.onde===ds.vnfo?'':ds.vnfo;hap('sel');PG.ofNova();return}
 if(ds.vnfn!=null){ofLe();OFF.neg=OFF.neg===ds.vnfn?'':ds.vnfn;hap('sel');PG.ofNova();return}
 if(t.id==='vnfGo'){await ofGuarda();return}
 if(ds.vnac!=null){const [dId,oId]=par(ds.vnac);AC.o='';hap('leve');PG.acordo(dId,oId);return}
 if(ds.vnam!=null){acLe();AC.forma=ds.vnam;hap('sel');PG.acordo(AC.d,AC.o);return}
 if(t.id==='vnaGo'){await acGuarda();return}
 if(ds.vnpaguei!=null){const {d,o}=achar(ds.vnpaguei);if(!d||!o)return;t.disabled=true;await paguei(d,o);return}
 if(ds.vnrec!=null){const {d,o}=achar(ds.vnrec);if(!d||!o)return;await salvaDivida(d,{ofertas:ofs(d).map(x=>x.id===o.id?{...x,st:'recusada'}:x)});
  await espera(()=>{const x=(S.debts||[]).find(y=>y.id===d.id);return !!(x&&ofs(x).some(y=>y.id===o.id&&y.st==='recusada'))});hap('leve');PG.ofVer(d.id,o.id);return}
 if(ds.vnapaga!=null){if(!t.dataset.sure){t.dataset.sure='1';t.textContent='Toque de novo pra apagar';return}const {d,o}=achar(ds.vnapaga);if(!d||!o)return;
  await salvaDivida(d,{ofertas:ofs(d).filter(x=>x.id!==o.id)});toast('Proposta apagada');back();return}
 if(ds.vnnova!=null){OFF.on=false;PG.ofNova({d:ds.vnnova});return}
 if(ds.vnagenda!=null){const {d,o}=achar(ds.vnagenda);if(!d||!o)return;const pl=planoDe(d,o);t.disabled=true;
  const id=await put('agenda',null,{title:'Acordo · '+d.name,amount:+o.vista||0,kind:'pagar',date:pl.ate||o.vale||TODAY,until:'',recurring:'none',doneDates:[],done:false,updatedAt:Date.now()});
  if(id){hap('ok');t.innerHTML=VI('check',18)+'Na agenda';toast('Na agenda: '+diaMes(pl.ate||o.vale||TODAY))}else t.disabled=false;return}
 if(ds.vncopy!=null){const m=document.getElementById('vnMsg');if(!m)return;try{await navigator.clipboard.writeText(m.textContent);hap('ok');toast('Mensagem copiada')}catch(x){const r=document.createRange();r.selectNodeContents(m);const s=getSelection();s.removeAllRanges();s.addRange(r);toast('Selecionei a mensagem: copie e mande')}return}
 if(ds.vnneg!=null){const [dId,k]=par(ds.vnneg),d=(S.debts||[]).find(x=>x.id===dId);if(!d||(d.neg||'')===k)return;hap('sel');
  t.closest('.vseg').querySelectorAll('.vchip').forEach(b=>{const on=b===t;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))});await salvaDivida(d,{neg:k});return}
 if(ds.vnemppor!=null){const l=((S.loans&&S.loans.items)||[]).find(x=>x.id===ds.vnemppor);if(!l)return;t.disabled=true;await emprPor(l);return}
 if(ds.vnempig!=null){t.disabled=true;try{await root.update({emprIgn:ign().concat([ds.vnempig]).slice(-60)})}catch(x){}hap('leve');back();return}
 if(ds.vnempld!=null){const l=((S.loans&&S.loans.items)||[]).find(x=>x.id===EMV.id);if(!l)return;await emprLiga(l,ds.vnempld);return}
});
document.addEventListener('input',e=>{const t=e.target;if(!t||!t.id)return;
 if(t.id==='vnScore'||t.id==='vnsIn'){t.value=t.value.replace(/\D/g,'').slice(0,4);const b=document.getElementById(t.id==='vnScore'?'vnScoreGo':'vnsGo'),er=document.getElementById(t.id==='vnScore'?'vnScoreErr':'vnsErr');if(b)b.disabled=!scoreOk(t.value);if(er)er.textContent=''}
 if(/^vnf/.test(t.id)){const er=document.getElementById('vnfErr');if(er)er.textContent=''}
 if(/^vna/.test(t.id)){const er=document.getElementById('vnaErr');if(er)er.textContent=''}});
document.addEventListener('keydown',e=>{if(e.key!=='Enter')return;const t=e.target;if(!t)return;
 if(t.id==='vnScore'){e.preventDefault();const b=document.getElementById('vnScoreGo');if(b&&!b.disabled)b.click()}
 if(t.id==='vnsIn'){e.preventDefault();const b=document.getElementById('vnsGo');if(b&&!b.disabled)b.click()}});

/* ---------- o Dito no Início: proposta vencendo ---------- */
function nomeRecado(){const t=tom(),L=todas().filter(x=>x.st==='aberta'&&x.o.vale&&NP.dias(TODAY,x.o.vale)<=3);if(!L.length)return null;const {d,o}=L[0],n=NP.dias(TODAY,o.vale),q=n===0?'hoje':n===1?'amanhã':`em ${n} dias`,v=HIDE?'••••':brl0(ofVal(o));
 const txt={lata:`A proposta de ${d.name} vence ${q}: ${v}. Bora decidir?`,firme:`A proposta de ${d.name} vence ${q}: ${v}. Vamos ver se cabe?`,calmo:`Sem pressa, mas a proposta de ${d.name} vence ${q}. Quer ver o plano?`,pistola:`A proposta de ${d.name} vence ${q}, porra. ${v}. Decide hoje.`};
 return {k:'vence',txt:txt[t]||txt.lata,go:'ofVer',at:d.id+':'+o.id,cta:'Ver o plano'}}
if(typeof ditoRecado==='function'){const d0=ditoRecado;ditoRecado=function(){const r=d0();if(r&&r.k!=='noite')return r;return nomeRecado()||r}}

/* ---------- troféus dos hábitos do score ---------- */
if(typeof CQD!=='undefined'&&!CQD.some(x=>x.id==='scoreolho')){
 const fxPrimeira=()=>{const h=scoreHist();return h.length?NP.faixa(h[0].v).i:0},fxAgora=()=>{const s=scoreAt();return s?NP.faixa(s.v).i:0};
 const acs=()=>{const ds=S.debts||[];return {f:ds.filter(d=>d.acordo).length,c:ds.filter(d=>d.acordo&&d.status==='quitada').length}};
 const novos=[
  {id:'scoreolho',f:'nome',n:'De olho no score',m:c=>c.set?{v:scoreHist().length?1:0}:null,L:[
   {v:1,t:'b',n:'De olho no score',d:'Anotou o score pela primeira vez. Agora dá pra ver ele mudar.'}]},
  {id:'scorefaixa',f:'nome',n:'Subindo de faixa',m:c=>c.set?{v:scoreHist().length&&fxAgora()>fxPrimeira()?1:0,top:fxAgora()}:null,L:[
   {v:1,t:'p',n:'Subiu de faixa',d:'O score passou pra uma faixa acima da primeira que você anotou.'},
   {ok:m=>m.top>=3,t:'o',n:'Score excelente',d:'Chegou na faixa excelente: 701 pontos ou mais.'}]},
  {id:'acordo',f:'nome',n:'Acordo',m:c=>c.debts?(x=>({v:x.f,c:x.c}))(acs()):null,L:[
   {v:1,t:'b',n:'Acordo fechado',d:'Fechou um acordo de dívida que cabe no bolso.'},
   {ok:m=>m.c>=1,t:'o',n:'Acordo cumprido',d:'Pagou um acordo até o fim. Nome limpo é assim.'}]},
  {id:'nomelimpo',f:'nome',n:'Nome limpo',m:c=>c.debts?{v:(S.debts||[]).some(d=>d.neg==='negativada'||d.neg==='protesto')&&!negs().length?1:0}:null,L:[
   {v:1,t:'o',n:'Nome limpo',d:'Quitou todas as dívidas que estavam negativadas ou protestadas.'}]},
  {id:'faturas',f:'nome',bank:1,n:'Faturas inteiras',u:'n',m:c=>c.bills?{v:faturasSeguidas()}:null,L:[
   {v:3,t:'p',n:'Três faturas inteiras',d:'Três faturas seguidas pagas inteiras. É o hábito que mais pesa no score.'},
   {v:6,t:'o',n:'Seis faturas inteiras',d:'Seis faturas seguidas pagas inteiras.'}]}];
 const i=CQD.findIndex(x=>x.id==='caminho');CQD.splice(i<0?CQD.length:i+1,0,...novos)}

/* o score em uma linha, pra Dívidas e Meu perfil */
function scoreLinha(){const s=scoreAt();if(!s)return null;const h=scoreHist(),a=h.length>1?h[h.length-2]:null,f=NP.faixa(s.v);return {v:s.v,faixa:f.nome,cor:corDe(s.v),dif:a?s.v-a.v:0,desde:a?a.em:''}}
window.NOME={render:renderNome,resumo:scoreLinha,emprLe,plano:(dId,oId)=>{const d=(S.debts||[]).find(x=>x.id===dId),o=d&&ofs(d).find(x=>x.id===oId);return d&&o?planoDe(d,o):null},contexto};
if(window.GWdev)window.GWdev.nome={...window.NOME,scoreSet:a=>root.update({score:a})};
})();
