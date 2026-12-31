/* ================= O Pix que paga a dívida =================
   O app lê o extrato: se o Pix foi pra pessoa da dívida, ele abate sozinho. Roda no aparelho, quando o banco e as dívidas chegam.
   Quem é a pessoa: d.recebe ("Quem recebe o Pix", no formulário) ou, sem isso, o nome da dívida sem as palavras de dívida.
    certeza  o nome bate por inteiro (duas palavras ou mais) ou é quem está em d.recebe: abate e avisa, com Desfazer
    dúvida   só o primeiro nome bate, tem duas dívidas com a mesma pessoa, ou a dívida foi mexida depois do Pix (o "já pago" pode
             já contar com ele): pergunta. "Foi sim" guarda o nome em d.recebe, e da próxima vez não precisa perguntar
   Só entra Pix de até 10 dias, feito depois que a dívida existe. O mesmo Pix nunca conta duas vezes (payments[].tx), e o que a pessoa já
   registrou na mão com o mesmo valor não entra de novo. Parcelada: só quando o valor é o da parcela. Gasto em cuidado fica de fora.
   Pagamento que entrou assim: {v, at: dia do Pix, tx, pix: nome, auto: 1, em, ant: como a dívida estava, pro Desfazer}. */
const PIXDIV=(()=>{
// por enquanto só a conta principal; PRA_TODOS=true abre pra todo mundo
const PRA_TODOS=false,liga=()=>PRA_TODOS||!!(GW&&GW.role&&GW.role()==='owner');
const {VI,txName}=VIO,DIAS=10,G=v=>DA.grana(v),ido=t=>String(t.transaction_id||t.id||''),dia=t=>String(t.date||'').slice(0,10),toks=s=>String(s||'').split(' ').filter(w=>w.length>1&&!/^(DE|DA|DO|DAS|DOS|E)$/.test(w));
const FORA=/^(DIVIDA|DEVO|DEVENDO|EMPRESTIMO|EMPRESTADO|EMPRESTOU|CARTAO|CONTA|PARCELA|PARCELAS|ACORDO|DINHEIRO|PIX|BANCO|FATURA|COM|PRA|PRO|PARA|AO|AMIGO|AMIGA|PAGAR|CREDITO|FINANCIAMENTO|CARNE|LOJA|DEBITO)$/;
const limpo=s=>nrm(s).replace(/[^A-Z ]+/g,' ').replace(/\s+/g,' ').trim();
const alvo=d=>toks(limpo(d.name)).filter(w=>!FORA.test(w));
const contem=(a,b)=>a.length>0&&a[0]===b[0]&&a.every(w=>b.includes(w));
// 2 = certeza, 1 = dúvida, 0 = não é
function bate(d,k){const b=toks(k);if(!b.length)return 0;const r=toks(limpo(d.recebe));if(r.length)return contem(r,b)?2:0;const a=alvo(d);return !contem(a,b)?0:a.length>=2?2:1}
const usados=()=>{const s=new Set();for(const d of S.debts||[])for(const p of d.payments||[])if(p&&p.tx)s.add(String(p.tx));return s};
const soma=(iso,n)=>{const d=pd(iso);d.setDate(d.getDate()+n);return ymd(d)};
const diaDe=ms=>ms?ymd(new Date(+ms)):'';
const naMao=(d,v,on)=>(d.payments||[]).some(p=>p&&!p.tx&&Math.abs((+p.v||0)-v)<=Math.max(.5,v*.01)&&p.at>=soma(on,-2)&&p.at<=soma(on,7));
function saidas(){const de=soma(TODAY,-DIAS),v=new Map();for(const t of [...(S.txPrev||[]),...(S.tx||[])]){if(!t||t.type!=='OUTFLOW'||t.internal||t.manual||t.account_type==='CREDIT')continue;const id=ido(t),on=dia(t);if(!id||on<de||on>TODAY||val(t)<1||kind(t)==='cuid')continue;v.set(id,t)}return [...v.values()].sort((a,b)=>dia(a).localeCompare(dia(b)))}
/* o que o extrato diz: [{d, t, id, v, on, nome, certo}] */
function acha(){if(!liga())return [];const us=usados(),out=[],ab=(S.debts||[]).filter(d=>d&&d.status!=='quitada'&&remOf(d)>0);
 for(const t of saidas()){const id=ido(t);if(us.has(id))continue;const k=cdK(t),v=val(t),on=dia(t),c=[];
  for(const d of ab){const n=bate(d,k);if(!n||(d.pixNao||[]).includes(id)||naMao(d,v,on))continue;const nasce=diaDe(d.createdAt);if(nasce&&on<nasce)continue;
   const fo=dvForma(d);if(fo==='acordo')continue;if(fo==='parcelas'){const p=dvParc(d);if(!p||d.naFatura||Math.abs(p.v-v)>Math.max(.5,v*.01))continue}
   const ult=(d.payments||[])[(d.payments||[]).length-1],foiEu=!!(ult&&ult.em&&Math.abs((+d.updatedAt||0)-ult.em)<15000),mx=diaDe(d.updatedAt||d.createdAt);
   c.push({d,t,id,v,on,nome:txName(t),k,certo:n===2&&(foiEu||!!mx&&mx<=on&&!(mx===on&&+d.paid>0))})}
  if(!c.length)continue;c.sort((a,b)=>nivelDe(a.d)-nivelDe(b.d));out.push(c.length>1?{...c[0],certo:false}:c[0])}
 return out}
async function abate(x,auto){const d=(S.debts||[]).find(y=>y.id===x.d.id);if(!d||d.status==='quitada'||usados().has(x.id))return false;
 const rem=remOf(d);let v=Math.min(dvR2(x.v),rem);if(rem-v<.5)v=rem;const fo=dvForma(d),ant={paid:+d.paid||0};for(const k of ['forma','parcN','parcV','nextDue','due','ate','mesFixo','mesV','diaAuto'])ant[k]=d[k]===undefined?null:d[k];
 const pay={v:dvR2(v),at:x.on,tx:x.id,pix:String(x.nome||'').slice(0,60),em:Date.now(),ant,...(auto?{auto:1}:{})},ex={recebe:d.recebe||x.k};
 if(fo==='parcelas'){const p=dvParc(d);Object.assign(pay,{k:'parc',on:p.next});Object.assign(ex,{forma:'parcelas',parcN:Math.max(0,p.n-1),parcV:p.v,nextDue:dvSoma(p.next,1),due:p.n>1?`${p.n-1}x de ${dvBRL(p.v)}`:''})}
 else if(fo==='mensal'){const p=dvMes(d);if(p&&!dvPrazoVelho(d)&&v>=p.v*.9){Object.assign(pay,{k:'mes',on:p.next});ex.nextDue=dvSoma(p.next,1)}}
 WEBX.debtExtra={...ex,payments:[...(d.payments||[]),pay].slice(-60)};const tela=WEBX.naTela;WEBX.naTela=true;let ok=false;try{ok=await payDebt(d.id,v)}catch(e){console.warn('pix da dívida',e)}finally{WEBX.naTela=tela}
 if(!ok)WEBX.debtExtra=null;else WEBX.bossEv=null;return ok}
let ANDA=false,FEITO=new Set(),TM=0;
async function roda(){if(ANDA||!S.txOk||!S.loaded.debts||!S.settingsFresh||document.getElementById('debtForm'))return;ANDA=true;
 try{const l=acha().filter(x=>x.certo&&!FEITO.has(x.id)),ok=[];for(const x of l){FEITO.add(x.id);if(await abate(x,true))ok.push(x)}
  if(ok.length){const x=ok[0];toast(HIDE?'Vi um Pix e abati da dívida':ok.length>1?`Vi ${ok.length} Pix e abati das dívidas`:`Vi seu Pix de ${brl(x.v)} e abati de ${x.d.name}`);renderAll()}}
 catch(e){console.warn('pix da dívida',e)}finally{ANDA=false}}
{const rd=renderDebts;renderDebts=function(){const r=rd.apply(this,arguments);clearTimeout(TM);TM=setTimeout(roda,900);return r}}
const duvidas=()=>acha().filter(x=>!x.certo);

/* ---------- na página da dívida: a pergunta, ou o que já foi abatido ---------- */
const quando=on=>on===TODAY?'de hoje':on===soma(TODAY,-1)?'de ontem':'de '+VIO.diaMes(on);
function cartao(d){if(!liga())return '';const q=duvidas().find(x=>x.d.id===d.id),card=(ic,h,p,b)=>`<div class="da-cx f p gap da-pix"><div class="da-ld">${ic}<div><h2 class="h3">${h}</h2><p class="da-p">${p}</p></div></div>${b}</div>`,ic=`<span class="da-i g">${VI('bank',22)}</span>`;
 if(q)return card(ic,`Vi um Pix de ${G(q.v)} pra ${esc(q.nome)}`,`É ${quando(q.on)}. Foi pra pagar essa dívida?`,`<div class="da-dois"><button type="button" class="da-b" data-pxd="sim" data-id="${esc(d.id)}" data-tx="${esc(q.id)}">Foi sim</button><button type="button" class="da-b s" data-pxd="nao" data-id="${esc(d.id)}" data-tx="${esc(q.id)}">Não foi</button></div>`);
 const u=(d.payments||[])[(d.payments||[]).length-1];if(!u||!u.auto||u.at<soma(TODAY,-DIAS))return '';
 return card(ic,`Abati ${G(u.v)} sozinho`,`Vi seu Pix ${quando(u.at)} pra ${esc(u.pix||'essa pessoa')}.`,`<button type="button" class="da-lk" data-pxd="volta" data-id="${esc(d.id)}" data-tx="${esc(u.tx)}">Não era dessa dívida? Desfazer</button>`)}
const campo=d=>{if(!liga())return '';const n=[...new Set(saidas().filter(t=>/pix|transf|ted/i.test(String(t.description)+String(t.category))).map(t=>txName(t)))].slice(0,30);
 return `<div class="da-c"><label for="dfRecebe">Quem recebe o Pix</label><input class="da-in" id="dfRecebe" autocomplete="off" maxlength="60" list="dfRecebeL" value="${esc((d&&d.recebe)||'')}" placeholder="O nome que aparece no extrato"><datalist id="dfRecebeL">${n.map(x=>`<option value="${esc(x)}">`).join('')}</datalist></div><p class="da-s">Quando eu vir um Pix pra essa pessoa no seu banco, abato daqui sozinho. Em branco, uso o nome da dívida.</p>`};
document.addEventListener('submit',e=>{if(e.target.id!=='debtForm')return;const i=document.getElementById('dfRecebe');if(i)WEBX.debtExtra={...(WEBX.debtExtra||{}),recebe:limpo(i.value).slice(0,60)}},true);
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-pxd]');if(!b||b.disabled)return;e.preventDefault();e.stopImmediatePropagation();
 const {pxd,id,tx}=b.dataset,d=(S.debts||[]).find(x=>x.id===id);if(!d)return;const bs=[...b.closest('.da-pix').querySelectorAll('button')];bs.forEach(x=>{x.disabled=true});let ok=false;
 try{if(pxd==='sim'){const x=duvidas().find(y=>y.id===tx&&y.d.id===id);ok=!!x&&await abate(x,false)}
  else{const nao=[...(d.pixNao||[]),tx].slice(-30);let m={pixNao:nao};
   if(pxd==='volta'){const p=(d.payments||[]).find(x=>String(x.tx)===tx);if(p){const {paid,...a}=p.ant||{};FEITO.add(tx);m={...a,pixNao:nao,recebe:'',paid:Math.max(0,dvR2((+d.paid||0)-(+p.v||0))),payments:d.payments.filter(x=>x!==p),status:'aberta'}}}
   ok=await put('debts',id,{...d,id:undefined,...m,updatedAt:Date.now()})}}catch(x){console.warn('pix da dívida',x)}
 if(!ok){bs.forEach(x=>{x.disabled=false});toast('Não deu pra guardar agora. Tenta de novo.');return}
 try{VIO.hap('ok')}catch(x){}toast(pxd==='sim'?'Abatido. Da próxima vez eu já sei.':pxd==='nao'?'Beleza, não era.':'Desfeito.');if(VIO.P.key==='debt:'+id)debtView(id)},true);

/* ---------- no Início: a pergunta é o próximo passo quando não tem nada urgente ---------- */
{const d0=ditoRecado;ditoRecado=function(sem){const r=d0.apply(this,arguments);if(sem||!r||r.urg)return r;const x=duvidas()[0];if(!x)return r;const o='Foi pra pagar '+x.d.name+'?';
 return {passo:1,k:'pixdiv',nome:'Pix pra '+(x.nome.length>24?x.nome.slice(0,23)+'…':x.nome),v:x.v,o,bt:`data-dvver="${esc(x.d.id)}"`,cta:'Responder',txt:`Pix pra ${x.nome} · ${VIO.cash(x.v)}. ${o}`}}}

/* ---------- a conversa sabe do que aconteceu ---------- */
function resumo(){const de=soma(TODAY,-30),r5=v=>Math.round(v*100)/100,ms=new Map();for(const t of [...(S.txHist||[]),...(S.txPrev||[]),...(S.tx||[])]){const id=ido(t);if(id&&dia(t)>=de&&dia(t)<=TODAY&&!t.internal&&kind(t)!=='cuid'&&!(t.type==='INFLOW'&&t.account_type==='CREDIT'))ms.set(id,t)}
 const l=[...ms.values()].sort((a,b)=>dia(b).localeCompare(dia(a))),q={},nm=t=>safeTxt(txName(t),50);
 for(const t of l){const n=nm(t),x=q[n]||(q[n]={nome:n,entrou:0,saiu:0,vezes:0,ultima:dia(t)});x[t.type==='INFLOW'?'entrou':'saiu']+=val(t);x.vezes++}
 return {ultimas_movimentacoes:l.slice(0,25).map(t=>({data:dia(t),tipo:t.type==='INFLOW'?'entrou':'saiu',quem:nm(t),valor:r5(val(t))})),
  por_pessoa_ou_lugar_30_dias:Object.values(q).sort((a,b)=>b.entrou+b.saiu-a.entrou-a.saiu).slice(0,15).map(x=>({...x,entrou:r5(x.entrou),saiu:r5(x.saiu)})),
  pagamentos_de_dividas:(S.debts||[]).flatMap(d=>(d.payments||[]).filter(p=>p&&p.at>=soma(TODAY,-60)).map(p=>({divida:safeTxt(d.name,60),valor:p.v,data:p.at,como:p.auto?'o app viu o Pix no banco e abateu':p.tx?'Pix confirmado pela pessoa':'registrado pela pessoa',falta_agora:remOf(d)}))).sort((a,b)=>b.data.localeCompare(a.data)).slice(0,15),
  pix_esperando_resposta:duvidas().slice(0,5).map(x=>({pix_pra:safeTxt(x.nome,50),valor:x.v,data:x.on,pode_ser_a_divida:safeTxt(x.d.name,60)}))}}
{const s0=snapshot;snapshot=function(){const z=s0.apply(this,arguments);try{z.o_que_aconteceu=resumo()}catch(e){console.warn('o que aconteceu',e)}return z}}
if(window.GWdev)setTimeout(()=>{if(window.GWdev)window.GWdev.pixdiv={acha,roda,duvidas,bate,resumo}},0);
return {cartao,campo,acha}})();
