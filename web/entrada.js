/* ================= DESATOU · Caiu dinheiro: pra onde vai =================
   A mesma conta serve pro aviso de entrada, pra página "Dividir entrada" e pra conversa.
   1. Quanto dá pra dividir: o que caiu, ou o que sobrou na conta se uma parte já saiu.
   2. O que tem que pagar até a próxima entrada (no mínimo 15 dias), na ordem da consequência de atrasar:
      0 casa, luz, pensão, e cartão marcado "Não pode atrasar" · 1 cartão e fatura (o juro mais alto) ·
      2 o que a pessoa marcou "Não pode atrasar" · 3 o resto com data · 4 o plano do Dito e o que pode esperar.
      Dentro do grupo, pela data.
   3. O saldo que já estava na conta cobre primeiro; o que caiu continua de onde ele parou.
   4. Só o que sobrar depois disso segue a regra da pessoa (dívidas, caixinha e livre).
   Nunca pede pra separar mais do que tem: quando não dá, diz quanto falta.
   Usa a prioridade da dívida (nivelDe, web/divida.js) e o catálogo de consequências (window.SABER). */
const ENTX={id:null}; // a movimentação que abriu a divisão (o id do banco)
const entDia=n=>{const d=pd(TODAY);d.setDate(d.getDate()+n);return ymd(d)};
function entGrupo(titulo,d,x){let c={id:'',cons:4};
 if(x.fatura)c={id:'cartao',cons:3};else try{if(window.SABER)c=SABER.classifica(d?d.name:titulo,d?mFam(d)[0]:'',!!(d&&d.familia))}catch(e){}
 const nv=d?(+d.nivel||(d.urgent?1:0)):0,cartao=c.id==='cartao';
 if(nv===4||(x.plano&&nv!==1))return {g:4,cartao};
 if(c.cons===1&&!c.desconhecida||(cartao&&nv===1))return {g:0,cartao};
 return {g:cartao?1:nv===1?2:3,cartao}}
// tudo que tem data até a próxima entrada, sem repetir a fatura
function entContas(){const ini=entDia(-40),venc=entDia(-15);
 const rec=itemsBetween(pd(entDia(1)),pd(entDia(45))).filter(x=>x.kind==='receber'&&!x.done&&+x.amount>0)[0]||null;
 const ate=rec?(rec.on>entDia(15)?rec.on:entDia(15)):entDia(30),l=[];
 const bl=typeof billsInfo==='function'?billsInfo():[billInfo()].filter(Boolean),varias=bl.length>1;
 for(const b of bl)if(b.open>.5&&b.due&&b.due<=ate)l.push({nome:varias&&typeof billName==='function'?'Fatura '+billName(b):'Fatura do cartão',v:+b.open,on:b.due,fatura:true,...entGrupo('',null,{fatura:true})});
 for(const x of itemsBetween(pd(ini),pd(ate))){if(x.bill||x.done||x.pix||x.kind==='receber'||!(+x.amount>.5))continue;
  const nm=String(x.title||'').trim(),d=x.debt?(S.debts||[]).find(y=>y.id===x.debt):(S.debts||[]).find(y=>y.status!=='quitada'&&nm&&nrm(y.name)===nrm(nm));
  if(!x.debt&&x.on<venc)continue; // compromisso antigo que ninguém marcou como feito não vira conta
  l.push({nome:nm||'Conta',v:+x.amount,on:x.on,ag:x.debt?'':String(x.id||''),debt:d?d.id:'',plano:!!x.plano,...entGrupo(nm,d,x)})}
 return {l:l.sort((a,b)=>a.g-b.g||a.on.localeCompare(b.on)||a.v-b.v),ate,rec}}
const entR=n=>Math.round((+n||0)*100)/100;
/* v: o que caiu. dentro: o saldo que o app mostra já conta esse dinheiro (veio do banco) */
function entConta(v,dentro){const {l,ate,rec}=entContas(),b=S.bank||{},temSaldo=b.conta!=null&&!b.semSaldo&&['ok','loading'].includes(b.status),saldo=temSaldo?+b.conta||0:null;
 // uma parte já saiu da conta: só divide o que ficou
 const disp=dentro&&saldo!=null?Math.max(0,Math.min(v,saldo)):v,foi=entR(v-disp);
 let antes=saldo==null?0:Math.max(0,saldo-(dentro?disp:0)),resto=disp;const antes0=entR(antes);
 for(const x of l){x.ja=entR(Math.min(x.v,antes));antes-=x.ja;x.vai=entR(Math.min(x.v-x.ja,resto));resto-=x.vai;x.falta=entR(x.v-x.ja-x.vai)}
 const s=sett(),r=s.rule,need=Math.max(0,fixedTotal()-(+(s.covered||{})[YM]||0)),toFixed=entR(Math.min(resto,need));resto-=toFixed;
 const full=(b.caix??0)>=r.reserveCap;let debt=resto*r.debt/100,res=resto*r.reserve/100,free=resto*r.free/100;
 const abertas=(S.debts||[]).filter(d=>d.status!=='quitada'&&remOf(d)>.5);
 if(full){debt+=res;res=0}if(!abertas.length){res+=debt;debt=0}
 const alloc=[];let left=debt;
 for(const d of [...abertas].sort((a,z)=>nivelDe(a)-nivelDe(z)||(+(mJuros(z)??0)||0)-(+(mJuros(a)??0)||0)||pOrd(a)-pOrd(z))){if(left<1)break;
  const ja=l.filter(x=>x.debt===d.id).reduce((a,x)=>a+x.ja+x.vai,0),q=Math.min(Math.max(0,remOf(d)-ja),left);if(q<1)continue;alloc.push([d,entR(q)]);left-=q}
 const dividas=alloc.length>0;res+=Math.max(0,left);debt-=Math.max(0,left);
 return {v,disp,foi,antes:antes0,saldo,l,ate,rec,vai:l.filter(x=>x.vai>.005),sobra:entR(resto),toFixed,need,debt:entR(debt),res:entR(res),free:entR(free),full,alloc,dividas}}
const entD=on=>{const d=pd(on);return d.getDate()+' '+MES[d.getMonth()].slice(0,3).toLowerCase()};
const entQuando=on=>on<TODAY?'venceu '+entD(on):on===TODAY?'vence hoje':'vence '+entD(on);
/* a frase: pra onde vai, em até duas contas, e quanto falta pra fechar a que não coube */
function entFala(r){const a=r.vai;if(!a.length)return '';
 const x=a[0],y=a[1],u=a.length===1?x:a.length===2?y:null,f=u&&u.falta>.5?` Ainda faltam ${brl0(u.falta)}${a.length>1?' pra fechar '+u.nome:''}.`:'';
 if(a.length===1)return (x.falta>.5||x.vai>=r.disp-.5?'separa tudo pra ':`separa ${brl0(x.vai)} pra `)+`${x.nome} (${entQuando(x.on)}).`+f;
 return `separa ${brl0(x.vai)} pra ${x.nome} (${entQuando(x.on)}) e ${brl0(y.vai)} pra ${y.nome} (${entQuando(y.on)})${a.length>2?', e o resto pras próximas':''}.`+f}
const entM=s=>s.charAt(0).toUpperCase()+s.slice(1);
/* o aviso de entrada: de quem veio e o que fazer com esse dinheiro, no tom da pessoa */
inMsg=function(v,who){const r=entConta(v,(S.bank||{}).fonte!=='manual'),f=entFala(r),P=tom()==='pistola',de=who?`De ${who}. `:'';
 if(r.disp<1)return de+(P?'E já saiu tudo, porra.':'Já saiu tudo da conta.')+' Se só passou por aqui, marca que não é seu.';
 const ficou=r.foi>=Math.max(20,v*.05)?`Uma parte já saiu: ficaram ${brl0(r.disp)}. `:'';
 if(f)return de+ficou+(P?`Nem pensa em torrar, porra. ${entM(f)}`:ficou?entM(f):`Antes de gastar, ${f}`);
 return de+ficou+(P?'Nem pensa em torrar, porra. Toca em Dividir primeiro.':'As contas até '+entD(r.ate)+' já têm dinheiro. Toca em Dividir pra ver o resto.')};
/* a conversa responde com a mesma ordem */
{const sn0=snapshot;snapshot=function(){const o=sn0();try{const {l,ate}=entContas();
 o.ordem_pra_pagar={ate,regra:'Se cair dinheiro, paga nesta ordem. Nunca mande separar mais do que caiu: se não cobre, diga quanto falta.',contas:l.slice(0,10).map(x=>({o_que:safeTxt(x.nome,60),valor:entR(x.v),vence:x.on,por_que:x.g===0?'não pode atrasar':x.cartao?'cartão: o atraso vira o juro mais alto':x.g===2?'marcada como não pode atrasar':x.plano?'plano do Dito':'tem data'}))}}catch(x){}return o}}

(function(){const V=window.VIO;if(!V)return;const {VI,B,panel,head,row,icon,V_page,PG,hap,cash,money,P,eyeBtn}=V;
const COR=['var(--v-coral)','#ffb48f','#ffd98a','var(--v-act)','#a9a3b8'];
const porque=x=>x.on<TODAY?'atrasada':x.g===0?'não pode atrasar':x.g===1?'atraso vira juro alto':x.g===2?'não pode atrasar':x.plano?'plano do Dito':'';
const ic=x=>x.cartao?'card':x.g===0?'home':x.debt?'knot':'calendar';
const alvo=x=>x.debt?`data-debt="${esc(x.debt)}"`:x.ag&&x.ag[0]!=='_'?`data-ag="${esc(x.ag)}" data-on="${esc(x.on)}"`:'data-vpage="saldo"';
const linha=(x,val,sub)=>row(alvo(x),ic(x),esc(x.nome),esc(sub),val,COR[x.g]);
const info=(i,col,t,sub,val)=>`<div class="vrow vinfo">${icon(i,col)}<span class="info"><strong>${t}</strong><small>${sub}</small></span><span class="val">${val}</span></div>`;
// o que a pessoa digitou já está no saldo? Só se o banco mostrou uma entrada desse valor nos últimos dias
function achaTx(v){const de=entDia(-3);return (S.tx||[]).filter(t=>t.type==='INFLOW'&&String(t.date).slice(0,10)>=de&&Math.abs(val(t)-v)<.5).sort((a,b)=>String(b.date).localeCompare(String(a.date)))[0]||null}
PG.dividir=function(v){const t=ENTX.id?(S.tx||[]).find(x=>gtId(x)===ENTX.id):null,tx=t&&Math.abs(val(t)-v)<.5?t:achaTx(v),r=entConta(v,!!tx);
 lastSplit=r;const T=tom(),f=entFala(r);
 const seg=[...r.vai.map(x=>[x.vai,COR[x.g]]),[r.toFixed,'#8e8e93'],[r.debt,'#ff9fc7'],[r.res,'#8ea2ff'],[r.free,'#ffd98a']].filter(x=>x[0]>.5);
 const ja=r.l.filter(x=>x.ja>=x.v-.005),fora=r.l.filter(x=>x.falta>.5&&!(x.vai>.005)&&x.g<4),falta=r.l.filter(x=>x.g<4).reduce((a,x)=>a+x.falta,0);
 const diz=r.disp<1?'Esse dinheiro já saiu da conta. Não sobrou nada pra dividir.':f?(T==='pistola'?`Nem pensa em torrar, porra. ${entM(f)}`:entM(f)):r.sobra>.5?`As contas até ${entD(r.ate)} já têm dinheiro. O resto segue a sua regra.`:'';
 const regra=[r.toFixed>.5?info('coins','#8e8e93','Pote do mês','Completa o custo fixo',cash(r.toFixed)):'',
  r.debt>.5?info('knot','#ff9fc7','Adiantar dívidas',esc(r.alloc.map(([d,g])=>d.name+' '+brl0(g)).join(' · ')),cash(r.debt)):'',
  r.res>.5?info('coins','#8ea2ff','Caixinha',r.full?'Reserva cheia: bom pra um sonho':r.dividas?'Até a reserva chegar a '+brl0(sett().rule.reserveCap):'Sem dívida pra adiantar agora',cash(r.res)):'',
  r.free>.5?info('sparkle','#ffd98a','Livre','Seu, sem culpa',cash(r.free)):''].join('');
 V_page('dividir','Dividir entrada',`<p class="vsmall">Caiu</p>${money(v,{k:'div'})}
 ${r.foi>=Math.max(20,v*.05)&&r.disp>=1?`<p class="vfine" style="margin:4px 2px 0">Uma parte já saiu da conta. Estou dividindo os ${cash(r.disp)} que ficaram.</p>`:''}
 ${seg.length?`<div class="ent-bar" aria-hidden="true">${seg.map(([n,c])=>`<i style="flex:${n};background:${c}"></i>`).join('')}</div>`:''}
 ${diz?`<div class="vnotice"><span class="vinline">${ditoImg(r.disp<1||falta>.5?'teto':'ok',{cls:'vdav vdn-f'})}<strong>Dito</strong></span><p>${esc(diz)}</p></div>`:''}
 ${r.vai.length?head('Pra onde vai')+panel(r.vai.map(x=>linha(x,cash(x.vai),[entM(entQuando(x.on)),x.falta>.5?'faltam '+brl0(x.falta):porque(x)].filter(Boolean).join(' · '))).join('')):''}
 ${regra?head(r.vai.length?'O que sobra':'Pra onde vai')+panel(regra):''}
 ${fora.length?head('Ainda sem dinheiro')+panel(fora.slice(0,6).map(x=>linha(x,cash(x.falta),[entM(entQuando(x.on)),porque(x)].filter(Boolean).join(' · '))).join('')):''}
 ${falta>.5&&r.l.length?`<p class="vfine" style="margin:12px 2px 0">Até ${entD(r.ate)}, faltam ${cash(falta)} pras contas com data.</p>`:''}
 ${ja.length?head('O saldo já cobre')+panel(ja.slice(0,6).map(x=>linha(x,cash(x.v),entM(entQuando(x.on)))).join('')):''}
 <p class="vfine" style="margin:14px 2px 0">A ordem: casa e contas básicas, depois cartão, depois o que você marcou “Não pode atrasar”, depois o resto pela data. Comida e remédio vêm antes de tudo. Pra mudar a ordem de uma dívida, toque nela e troque a prioridade.</p>
 ${r.toFixed>.5&&S.settingsFresh?`<div class="vacts">${B('id="markCov"',`Marcar ${cash(r.toFixed)} no pote do mês`,'vbtn s')}</div>`:''}
 <div class="ent-fim">${panel((tx?row(`data-entnao="${esc(gtId(tx))}"`,'arrows','Esse dinheiro não é meu','Só passou pela conta: para de contar','','var(--v-act)',false):'')+row('id="kpBack"','edit','Mudar o valor','Digitar outro valor pra dividir','','var(--v-act)',false))}</div>`,{reopen:()=>PG.dividir(v),right:eyeBtn()})};
splitResult=function(){const v=num(kp.s);if(!(v>0))return;kp.on=false;PG.dividir(v)};

/* "não é meu": dinheiro que só passou pela conta. A movimentação deixa de contar como entrada (ou como gasto), e a
   saída do mesmo valor, nos 2 dias seguintes, sai junto. Fica em settings.passou {id: dia}; dá pra desfazer. */
async function marca(id,on){const p={...((S.settings||{}).passou||{})},t=(S.tx||[]).concat(S.txPrev||[],S.txHist||[]).find(x=>gtId(x)===id);if(!t)return;let par=null;
 if(on){p[id]=TODAY;
  if(t.type==='INFLOW'){const d0=String(t.date).slice(0,10),lim=pd(d0);lim.setDate(lim.getDate()+2);const d1=ymd(lim);
   par=(S.tx||[]).find(x=>x.type==='OUTFLOW'&&!x.internal&&x.account_type!=='CREDIT'&&kind(x)!=='cuid'&&!p[gtId(x)]&&Math.abs(val(x)-val(t))<.01&&String(x.date).slice(0,10)>=d0&&String(x.date).slice(0,10)<=d1);if(par)p[gtId(par)]=TODAY}}
 else delete p[id];
 await saveSettings({passou:Object.fromEntries(Object.entries(p).slice(-300))});
 if(on){const a=(S.alerts||[]).find(x=>x.id===id);if(a&&!a.read)readAlert(id)}
 toast(on?(par?'Certo. A entrada e a saída não contam mais':t.type==='INFLOW'?'Certo. Não conta mais como entrada':'Certo. Não conta mais como gasto'):'Voltou a contar')}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('button,a');if(!t)return;
 // do aviso e da movimentação vai direto pra divisão, já com o valor
 const da=t.dataset.asplit?S.alerts.find(x=>x.id===t.dataset.asplit):null;
 if(da&&+da.amount>0){e.preventDefault();e.stopImmediatePropagation();hap('leve');ENTX.id=da.id;kp.on=false;kp.s=String(Math.round(+da.amount*100)/100).replace('.',',');if(!da.read)readAlert(da.id);PG.dividir(+da.amount);return}
 if(t.id==='splitBtn'){ENTX.id=null;const k=String(P.key||'');if(k.startsWith('mov:')){const m=(S.tx||[]).find(x=>txKey(x)===k.slice(4));if(m){e.preventDefault();e.stopImmediatePropagation();hap('leve');ENTX.id=gtId(m);kp.on=false;kp.s=String(Math.round(val(m)*100)/100).replace('.',',');PG.dividir(val(m))}}return}
 if(t.dataset.act==='split'){ENTX.id=null;return}
 if(t.dataset.entnao||t.dataset.entsim){e.preventDefault();e.stopImmediatePropagation();if(t.disabled)return;t.disabled=true;hap('sel');const on=!!t.dataset.entnao,id=t.dataset.entnao||t.dataset.entsim;
  marca(id,on).then(()=>{if(P.key==='dividir')closeSheet();else if(P.reopen&&String(P.key||'').startsWith('mov:'))setTimeout(()=>{P.replay=true;P.reopen()},120)}).catch(()=>{t.disabled=false;toast('Não salvou. Tenta de novo.')});return}
},true);
/* aviso de entrada ainda não lido: a conta é refeita com o que a pessoa tem agora (o texto guardado é o do dia) */
window.ENTRADA={msg:a=>{if(!a||a.kind!=='in'||a.read||!(+a.amount>0))return a&&a.msg;try{return inMsg(+a.amount,a.desc?pretty(a.desc):'')}catch(x){return a.msg}},passou:id=>!!((S.settings||{}).passou||{})[id]};
if(window.GWdev)setTimeout(()=>{if(window.GWdev)window.GWdev.entrada={conta:(v,d)=>entConta(v,d!==false),contas:()=>entContas(),msg:(v,w)=>inMsg(v,w||''),abre:(v,id)=>{ENTX.id=id||null;PG.dividir(v)},marca}},0);
})();
