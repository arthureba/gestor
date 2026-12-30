/* ================= DESATOU · Recap: o mês, o ano e o histórico =================
   De onde vem: tudo o que o app já viu (tudo()): o mês, o mês passado, os 4 meses da caça, o ano que o banco guarda (busca só quando uma
   destas páginas precisa) e os extratos antigos que a pessoa mandou, que entram só onde o banco não chega. Nada é contado duas vezes.
     o mês       quanto saiu e quanto entrou, a linha do mês contra a do mês anterior, pra onde foi (assinatura é um grupo à parte), o que
                 isso faz com o sonho e os próximos passos: cortar, melhorar, guardar e ficar de olho, com o que muda se fizer tudo
     um grupo    os últimos meses, onde foi e quanto dá em um ano
     o histórico quais meses o app já leu, e mandar os que faltam
     os recaps   a lista dos meses e dos anos
     gere        os doze meses do ano: o que o app já tem, o que falta, mandar os extratos de uma vez e gerar o recap (e o vídeo)
   O recap do ano, em telas cheias, está no web/recap_ano.js.
   Quando aparece: nos 3 últimos dias do mês e nos 7 primeiros do seguinte, no recado do Dito e no topo do Extrato. Depois fica em Meu perfil ›
   Recaps. Estorno desconta do gasto; investimento e caixinha não são gasto; fatura e Pix entre contas da pessoa ficam de fora. */
(function(){const V=window.VIO,D=window.DA,K=window.CACA,A=window.ASSIN;if(!V||!D||!K||!A)return;
const {VI,B,hap,calm,money,PG,P,sh,sb,dayLong,diaMes,MESL,E_VEM,row,panel}=V,{grana,cx,ico,linha,bot,titulo,dobra,ajuda,barra,pagina,aqui,foca}=D,$=id=>document.getElementById(id);
const cent=v=>Math.round((+v||0)*100)/100,dia=t=>String(t.date||t.transacted_at||'').slice(0,10),nomeMes=ym=>MESL[+ym.slice(5,7)-1],minMes=ym=>nomeMes(ym).toLowerCase();
const somaMes=(ym,k)=>{const d=new Date(+ym.slice(0,4),+ym.slice(5,7)-1+k,1);return ymd(d).slice(0,7)},diasDo=ym=>new Date(+ym.slice(0,4),+ym.slice(5,7),0).getDate();
/* valor redondo, sem centavos: pra frase e pra barra */
const reais=v=>V.hide()?D.oculto():'R$\u00a0'+Math.round(Math.abs(+v||0)).toLocaleString('pt-BR');

/* ---------- tudo o que o app já viu ---------- */
S.txAno=S.txAno||[];let T={k:'',l:[],m:{}};
const sigCat=()=>{const s=S.settings||{};return [Object.keys(s.catLoja||{}).length,Object.keys(s.catTx||{}).length,Object.keys(s.passou||{}).length,(s.meusPix||[]).length,s.cuidado?1:0,Object.keys(s.assin||{}).length].join('.')};
function tudo(){const hs=extHistorico(),k=[S.tx.length,S.txPrev.length,S.txHist.length,S.txAno.length,hs.length,(hs[0]||{}).transaction_id,sigCat(),TODAY].join('|');if(T.k===k)return T.l;
 const m=new Map();for(const t of [...gtPassou(S.txAno),...S.txHist,...S.txPrev,...S.tx]){const id=String(t.transaction_id||t.id||'');m.set(id||m.size+'?',t)}const l=[...m.values()];
 if(hs.length){const ini={},tem=new Map(),qual=t=>extUp(t.institution)+'|'+(t.account_type==='CREDIT'?'c':'b'),ass=t=>dia(t)+(t.type==='INFLOW'?'+':'-')+val(t).toFixed(2);
  for(const t of l)if(!t.manual){const q=qual(t),d=dia(t);if(!ini[q]||d<ini[q])ini[q]=d;const c=ass(t);tem.set(c,(tem.get(c)||0)+1)}
  for(const t of gtPassou(hs)){const q=qual(t),c=ass(t);if(ini[q]&&dia(t)>=ini[q])continue;if(tem.get(c)>0){tem.set(c,tem.get(c)-1);continue}l.push(t)}}
 l.sort((a,b)=>dia(a).localeCompare(dia(b)));const pm={};for(const t of l)(pm[dia(t).slice(0,7)]=pm[dia(t).slice(0,7)]||[]).push(t);T={k,l,m:pm};return l}
const doMes=ym=>{tudo();return T.m[ym]||[]},desde=()=>{const l=tudo();return l.length?dia(l[0]):''};
/* o ano que o banco guarda. Vai uma vez por sessão, e só quando alguém abre uma página que usa. Conectou outro banco, busca de novo */
const fila=[],quais=()=>(S.bank.bancos||[]).filter(x=>!x.arquivo).map(x=>x.id).sort().join();let tenta=0,volta=0;
/* falta buscar? Se o banco falhou, espera um minuto antes de pedir de novo (senão a página pediria sem parar) */
const falta=()=>S.bank.status==='ok'&&S.bank.fonte==='pluggy'&&!S.anoOk&&!(S.anoFalhou&&Date.now()-S.anoFalhou<6e4);
function ano(depois){if(depois)fila.push(depois);if(S.anoOk&&S.bank.status==='ok'&&S.bank.fonte==='pluggy'&&S.anoDe!==quais()){S.anoOk=false;S.txAno=[]}
 const pronto=()=>{const f=fila.splice(0);for(const x of f)try{x()}catch(e){console.warn('recap',e)}};
 if(S.anoOk||S.bank.status!=='ok'||S.bank.fonte!=='pluggy'){pronto();return}if(S.anoBusy)return;
 if(!S.histOk){const de=ms=>{clearTimeout(volta);volta=setTimeout(()=>ano(),ms)};if(S.histBusy){de(700);return}
  if(++tenta>5){tenta=0;S.anoFalhou=Date.now();pronto();return}K.hist(()=>ano());if(!S.histOk)de(S.histBusy?1500:900*tenta);return}
 tenta=0;clearTimeout(volta);S.anoBusy=true;const f=pd(TODAY);f.setDate(f.getDate()-126);
 (async()=>{try{S.txAno=(await pages('open_finance_list_transactions',{start_date:(NOW.getFullYear()-1)+'-01-01',end_date:ymd(f),page_size:50},30)).filter(t=>!t.arquivo);S.anoOk=true;S.anoDe=quais();S.anoFalhou=0}catch(e){S.anoFalhou=Date.now()}finally{S.anoBusy=false;K.zera();pronto()}})()}
const lendo=()=>S.bank.status==='ok'&&S.bank.fonte==='pluggy'&&!S.histOk,semBanco=()=>S.bank.status!=='ok'&&!tudo().length||S.bank.fonte==='manual'&&!tudo().length;

/* ---------- os grupos ---------- */
const GRUPO={comida:{n:'Comida',ic:'food',c:'#ff9cbd'},assin:{n:'Assinaturas',ic:'repeat',c:'#ceb7ff'},transporte:{n:'Transporte',ic:'car',c:'#9bafff'},lazer:{n:'Lazer',ic:'star',c:'#d7a8ff'},casa:{n:'Casa e contas',ic:'home',c:'#8fd3ff'},compras:{n:'Compras',ic:'tag',c:'#ffc48a'},saude:{n:'Saúde',ic:'heart',c:'#7ddfc8'},
 educacao:{n:'Educação',ic:'book',c:'#a6e3a1'},divida:{n:'Dívidas',ic:'knot',c:'#b79bff'},juros:{n:'Juros e tarifas',ic:'bolt',c:'#ff928f'},fatura:{n:'Fatura de outro cartão',ic:'card',c:'#c5adff'},cuid:{get n(){return capLab('cuid')},ic:'heart',c:'#ffb3c7'},outros:{n:'Pix e outros',ic:'arrows',c:'#b9b2c9'}};
const PARTE={delivery:'Delivery',comida:'Comer fora',mercado:'Mercado'};
const JUROS=/\bJUROS|\bMULTA\b|ENCARGO|ROTATIVO|\bIOF\b|TARIFA|ANUIDADE|\bMORA\b|CHEQUE ESPECIAL|PACOTE DE SERV/,ALUG=/\bALUGUEL\b|IMOBILI|LOCACAO DE IMOV|QUINTOANDAR/,VIAG=/\bHOTEL|POUSADA|AIRBNB|BOOKING|HOSTEL|RESORT|\bLATAM\b|GOL LINHAS|AZUL LINHAS|DECOLAR|HURB|\bCVC\b|PASSAGEM AEREA|PASSEIO/,DIV=/EMPREST|FINANCIAMENTO|CREDIARIO|\bCARNE\b|CONSORCIO|RENEGOCIA|\bACORDO\b/,VOLTA=/ESTORNO|REEMBOLSO|DEVOLUCAO|CHARGEBACK|CASHBACK/;
/* Pix que a pessoa confirmou como pagamento de dívida */
let PG0={k:'',s:new Set()};const pagos=()=>{const k=(S.debts||[]).map(d=>(d.payments||[]).length).join();if(PG0.k!==k||!PG0.s)PG0={k,s:new Set((S.debts||[]).flatMap(d=>(d.payments||[]).map(p=>p&&(p.tx||p.pix)).filter(Boolean).map(String)))};return PG0.s};
/* assinatura: a que a caça achou ou, nos meses que ela não olha, o serviço conhecido e a loja das que ela conhece */
let LJ={k:null,m:null};const lojas=()=>{const c=K.cacar();if(LJ.k!==c){LJ.k=c;LJ.m=new Map(A.todas().map(x=>[x.loja,x]))}return LJ.m};
function ehAssin(t){if(t.type!=='OUTFLOW'||t.internal)return false;const id=String(t.transaction_id||t.id||'');if(K.cacar().de.has(id))return !!A.daTx(t);const l=K.loja(t),x=lojas().get(l),v=val(t);if(x&&v<=x.cobra*1.6&&v>=x.cobra*.5)return true;const s=K.serv(t),r=K.RESP();return !!s&&!s.av&&!Object.keys(r).some(k=>k.startsWith('s|'+l+'|')&&r[k].r==='nao')}
function grupo(t){const id=String(t.transaction_id||t.id||''),d=nrm(t.description),c=String(t.category||'');if(kind(t)==='cuid')return 'cuid';if(ehAssin(t))return 'assin';
 if(!CATX.ovr(t)){if(pagos().has(id)||DIV.test(d)||/Loan/i.test(c))return 'divida';if(JUROS.test(d)||/^Fees/.test(c))return 'juros';if(/FATURA/.test(d)||/Credit card payment/i.test(c))return 'fatura'}
 const k=CATX.key(t);if((k==='transporte'||k==='outros')&&!CATX.ovr(t)&&VIAG.test(d))return 'lazer';return k==='delivery'||k==='mercado'?'comida':k==='outros'&&ALUG.test(nrm(V.txName(t))+' '+d)?'casa':GRUPO[k]?k:'outros'}
/* onde foi: os apps que juntam muita loja viram um lugar só; Pix pra pessoa não é lugar */
const APPS=[[/IFOOD|IFD\s?\*/,'iFood'],[/RAPPI/,'Rappi'],[/UBER ?\*? ?EATS/,'Uber Eats'],[/^UBER|\bUBER\b/,'Uber'],[/^99 ?(POP|APP|TAXI|\*|TECN)/,'99']];
const lugar=(t,k)=>{const s=K.serv(t);if(k==='assin'&&s)return s.nome;if(gtPixPessoa(t)||t.manual&&!t.description)return '';const d=nrm(t.description),a=APPS.find(([re])=>re.test(d));return a?a[1]:s?s.nome:V.txName(t)};

/* ---------- a conta de um mês (ym) ou de um ano (só o ano). ate: só até esse dia do mês, pra comparar no mesmo ponto ---------- */
let CT={k:'',m:{}};
function conta(per,ate=0){tudo();if(CT.k!==T.k)CT={k:T.k,m:{}};const ck=per+'|'+ate;if(CT.m[ck])return CT.m[ck];const mm=per.length===4?Array.from({length:12},(_,i)=>per+'-'+pad(i+1)):[per];
 const o={per,ate,ent:0,sai:0,guard:0,n:0,g:{},det:{},dias:{},livre:{},meses:{},l:{},txs:[]};
 for(const ym of mm)for(const t of doMes(ym)){const iso=dia(t),dd=+iso.slice(8,10);if(iso>TODAY||ate&&dd>ate||t.internal)continue;const v=val(t),d=nrm(t.description);
  if(isDep(t)){o.guard+=v;continue}if(isRes(t)){o.guard-=v;continue}
  let s=v,x=t;if(t.type==='INFLOW'){if(!VOLTA.test(d)&&t.account_type!=='CREDIT'){o.ent+=v;(o.meses[ym]=o.meses[ym]||{e:0,s:0}).e+=v;continue}s=-v;x={...t,type:'OUTFLOW'}}else if(t.type!=='OUTFLOW')continue;
  const k=grupo(x),g=o.g[k]=o.g[k]||{v:0,n:0};g.v+=s;o.sai+=s;(o.meses[ym]=o.meses[ym]||{e:0,s:0}).s+=s;const kk=per.length===4?iso:dd;o.dias[kk]=(o.dias[kk]||0)+s;
  if(s<0)continue;g.n++;o.n++;o.txs.push(t);if(k==='comida'){const c=CATX.key(t),p=PARTE[c]?c:'comida',z=o.det[p]=o.det[p]||{v:0,n:0};z.v+=v;z.n++}
  if(!/casa|divida|fatura|educacao/.test(k))o.livre[kk]=(o.livre[kk]||0)+v;
  if(k!=='cuid'&&k!=='divida'&&k!=='juros'&&k!=='fatura'){const n=lugar(t,k);if(n){const z=o.l[n]=o.l[n]||{n,v:0,q:0,g:k,c:GRUPO[k].c,ic:GRUPO[k].ic};z.v+=v;z.q++}}}
 for(const f of ['ent','sai','guard'])o[f]=cent(o[f]);for(const x of Object.values(o.g))x.v=cent(x.v);for(const x of [...Object.values(o.det),...Object.values(o.l)])x.v=cent(x.v);
 o.sobra=cent(o.ent-o.sai);o.lug=Object.values(o.l).sort((a,b)=>b.v-a.v);o.gr=Object.entries(o.g).map(([k,x])=>({k,...x})).filter(x=>x.v>.5).sort((a,b)=>b.v-a.v);return CT.m[ck]=o}
/* os meses que têm movimentação de verdade (o primeiro, se começou no meio, fica de fora das comparações) */
const meses=()=>{tudo();return Object.keys(T.m).filter(m=>m<=YM&&T.m[m].some(t=>!t.internal)).sort()},inteiro=ym=>{const l=meses();return l.includes(ym)&&(ym!==l[0]||+desde().slice(8,10)<=6)};
const par=ym=>{const parcial=ym===YM&&+TODAY.slice(8,10)<diasDo(YM),ate=parcial?+TODAY.slice(8,10):0,a=somaMes(ym,-1);return {m:conta(ym),p:inteiro(a)?conta(a,ate):null,parcial,ant:a}};

/* ---------- quando o recap aparece sozinho ---------- */
function vez(){const d=NOW.getDate(),n=diasDo(YM);return d>=n-2?YM:d<=7?somaMes(YM,-1):''}
const VISTO='desatou-recap-visto',visto=k=>{try{return (JSON.parse(localStorage.getItem(VISTO)||'[]')).includes(k)}catch(x){return false}},vi=k=>{try{const l=JSON.parse(localStorage.getItem(VISTO)||'[]');if(!l.includes(k))localStorage.setItem(VISTO,JSON.stringify([...l,k].slice(-24)))}catch(x){}};

/* ---------- a linha do mês: o que saiu, dia a dia, somando. A do mês passado vai atrás, apagada ---------- */
function suave(p){if(p.length<3)return 'M'+p.map(q=>q.map(n=>n.toFixed(1)).join(' ')).join('L');const n=p.length,dx=[],m=[],t=[];for(let i=0;i<n-1;i++){dx[i]=p[i+1][0]-p[i][0];m[i]=(p[i+1][1]-p[i][1])/dx[i]}t[0]=m[0];t[n-1]=m[n-2];for(let i=1;i<n-1;i++)t[i]=m[i-1]*m[i]<=0?0:3*(dx[i-1]+dx[i])/((2*dx[i]+dx[i-1])/m[i-1]+(dx[i]+2*dx[i-1])/m[i]);
 let s=`M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`;for(let i=0;i<n-1;i++){const h=dx[i]/3;s+=`C${(p[i][0]+h).toFixed(1)} ${(p[i][1]+t[i]*h).toFixed(1)} ${(p[i+1][0]-h).toFixed(1)} ${(p[i+1][1]-t[i+1]*h).toFixed(1)} ${p[i+1][0].toFixed(1)} ${p[i+1][1].toFixed(1)}`}return s}
function linhaMes(ym,m){const W=314,H=118,n=diasDo(ym),a=somaMes(ym,-1),pa=inteiro(a)?conta(a):null,fim=ym===YM?+TODAY.slice(8,10):n,ac=(o,k,q)=>{let s=0;const r=[[0,0]];for(let i=1;i<=q;i++){s+=Math.max(0,o.dias[i]||0);r.push([i/k,s])}return r},A1=ac(m,n,fim),B1=pa?ac(pa,diasDo(a),diasDo(a)):null,mx=Math.max(A1[A1.length-1][1],B1?B1[B1.length-1][1]:0,1),xy=l=>l.map(([x,y])=>[3+x*(W-10),H-5-y/mx*(H-17)]),u=xy(A1),e=u[u.length-1];
 const ds=[1,10,20,n].map(d=>`<span style="left:${(3+d/n*(W-10))/W*100}%">${d}</span>`).join('');
 return `<div class="rc-lin" role="img" aria-label="${esc(V.hide()?'Valores escondidos':`O que saiu, somando dia a dia. ${nomeMes(ym)}: ${V.cash(m.sai)}${pa?`. ${nomeMes(a)}: ${V.cash(pa.sai)}`:''}`)}"><svg viewBox="0 0 ${W} ${H}" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><defs><linearGradient id="rcG" x1="0" x2="1" y1="0" y2="0"><stop stop-color="#8f63ff"/><stop offset="1" stop-color="#ffb6e6"/></linearGradient></defs><path d="M3 ${H-5}H${W-7}" stroke="#ffffff14" stroke-width="1.4"/>${V.hide()?'':`${B1?`<path class="rc-b" d="${suave(xy(B1))}" stroke="#ffffff33" stroke-width="2.4" stroke-dasharray="1 7"/>`:''}<path class="rc-a" pathLength="1" d="${suave(u)}" stroke="url(#rcG)" stroke-width="5.5"/><circle class="rc-c" cx="${e[0].toFixed(1)}" cy="${e[1].toFixed(1)}" r="6.4" fill="#ffb6e6" stroke="#201c2a" stroke-width="3.4"/>`}</svg><div class="rc-x" aria-hidden="true">${ds}</div></div>
 <p class="rc-leg" aria-hidden="true"><span><i></i>${nomeMes(ym)}</span>${pa?`<span class="b"><i></i>${nomeMes(a)}</span>`:''}</p>`}

/* ---------- as peças ---------- */
const icone=(k,c='')=>`<span class="da-i as-i${c?' '+c:''}" style="color:${GRUPO[k].c}">${VI(GRUPO[k].ic,22)}</span>`;
const dif=(v,p,nome)=>{const d=v-p;return Math.abs(d)<Math.max(5,p*.03)?`Igual a ${nome}`:d>0?`<span class="${d>=20&&d>=p*.1?'late':''}">${reais(d)} a mais que em ${nome}</span>`:`<span class="m">${reais(d)} a menos que em ${nome}</span>`};
function liG(x,mx,p,ym,tot){const g=GRUPO[x.k],pv=p?(p.g[x.k]||{v:0}).v:null,s=x.k==='assin'?`<b class="lav">${reais(x.v*12)}</b> em um ano`:pv!=null&&!V.hide()?dif(x.v,pv,minMes(p.per)):V.hide()?`${x.n} ${x.n===1?'vez':'vezes'}`:Math.max(1,Math.round(x.v/tot*100))+'% do que saiu';
 return `<button type="button" class="da-l rc-g" data-rcg="${x.k}" data-ym="${ym}">${icone(x.k)}<span class="da-g"><span class="rc-gt"><span class="da-t">${esc(g.n)}</span><b>${grana(x.v)}</b></span><span class="da-m rc-m" aria-hidden="true">${V.hide()?'':`<i style="width:${Math.max(2,x.v/mx*100).toFixed(1)}%;background:${g.c}"></i>`}</span><span class="da-s">${s}</span></span>${VI('next',17)}</button>`}
/* o que o Dito acha do mês */
function fala(m,p,parcial){const T=ditoTom(),dz=o=>o[T]||o.lata,d=p?cent(m.sai-p.sai):null,ant=p?minMes(p.per):'',ex=['delivery'].reduce((a,k)=>a+((m.det[k]||{}).v||0),0)+((m.g.assin||{}).v||0),agora=parcial?'Até agora, ':'';
 if(!(m.ent>0))return {t:'Não vi entrada nesse mês.',p:`Saíram ${grana(m.sai)}. Se o dinheiro cai em outra conta, conecta ela também.`,cara:'confere',k:'pensa'};
 if(m.sobra<0)return {t:dz({lata:'Saiu mais do que entrou.',pistola:'Saiu mais do que entrou, porra.'}),p:`${agora}${parcial?'foram':'Foram'} ${grana(-m.sobra)} a mais. ${ex>=60?`Só assinatura e delivery deram ${grana(ex)}.`:'É daqui que nasce dívida.'}`,cara:'teto',k:'corta'};
 if(d!=null&&d<-Math.max(20,p.sai*.02))return {t:dz({lata:'Mês mais leve.',pistola:'Aí sim. Mês mais leve.'}),p:`${agora}${parcial?'saíram':'Saíram'} ${grana(-d)} a menos que em ${ant}, e ${m.sobra>=1?`sobraram ${grana(m.sobra)}`:'as contas fecharam'}.`,cara:'boa',k:'fica'};
 if(d!=null&&d>Math.max(20,p.sai*.02))return {t:'Sobrou, mas pesou mais.',p:`${agora}${parcial?'saíram':'Saíram'} ${grana(d)} a mais que em ${ant}. Aqui embaixo dá pra ver onde.`,cara:'pensa',k:'pensa'};
 return {t:'Fechou no azul.',p:`${agora}${parcial?'sobraram':'Sobraram'} ${grana(m.sobra)}. Agora é dar um destino pra eles antes que sumam.`,cara:'ok',k:'fica'}}
const falaBox=f=>`<section class="da-cx f as-a ${f.k}"><img src="/dito/m/${ditoCara(f.cara)}.webp" alt="" draggable="false"><div><h2 class="h3">${f.t}</h2><p class="da-p">${f.p}</p></div></section>`;

/* ---------- os próximos passos ----------
   v é quanto sobra a mais por mês se a pessoa fizer. Só entram na soma os de cortar e de melhorar */
const TIPO={cortar:{n:'Cortar',c:'#ff928f'},melhorar:{n:'Melhorar',c:'#ffcc83'},guardar:{n:'Guardar',c:'#75e0bd'},olho:{n:'Ficar de olho',c:'#9bafff'}};
function passos(ym,m,p){const L=[],mesN=minMes(ym),subs=A.todas(),cor=subs.filter(x=>x.e==='corta'||x.e==='voltou'),rev=subs.filter(x=>x.e==='rever'),nms=l=>l.length>3?l.slice(0,2).map(x=>x.nome).join(', ')+` e mais ${l.length-2}`:l.map(x=>x.nome).join(l.length===2?' e ':', '),r10=v=>Math.max(10,Math.round(v/10)*10);
 if(cor.length)L.push({k:'cortar',ic:'repeat',t:cor.length===1?`Cancelar ${esc(cor[0].nome)}`:`Cancelar as ${cor.length} assinaturas que você marcou`,p:cor.length===1?'Você marcou pra cortar e ela ainda cobra.':esc(nms(cor))+'.',v:A.soma(cor,x=>x.v),at:cor.length===1?`data-assin="${esc(cor[0].id)}"`:'data-vpage="assinaturas"'});
 if(rev.length)L.push({k:'cortar',ic:'repeat',t:rev.length===1?`Ver se ${esc(rev[0].nome)} vale a pena`:`Rever ${rev.length} assinaturas`,p:`São ${grana(A.soma(rev,x=>x.v))} por mês. O que você não usa, a gente corta.`,v:0,at:'data-asrev'});
 const j=(m.g.juros||{}).v||0;if(j>=5)L.push({k:'cortar',ic:'bolt',t:'Parar de pagar juros e tarifa',p:`Foram ${grana(j)} em ${mesN}. Pra tarifa de conta, todo banco tem um pacote básico de graça: é só pedir.`,v:j,at:`data-rcg="juros" data-ym="${ym}"`});
 // onde dá pra diminuir: o que mais subiu ou, se nada subiu, o maior dos que a pessoa escolhe gastar
 const vd=(o,k)=>o?(k==='delivery'||k==='comida'?(o.det[k]||{}).v:(o.g[k]||{}).v)||0:0,FR={delivery:['Voltar o delivery pro que era','Baixar um pouco o delivery'],comida:['Comer fora menos, como antes','Comer fora um pouco menos'],transporte:['Voltar o transporte pro que era','Baixar um pouco o transporte'],lazer:['Voltar o lazer pro que era','Baixar um pouco o lazer'],compras:['Voltar as compras pro que eram','Comprar um pouco menos']},cs=['delivery','comida','transporte','lazer','compras'].map(k=>({k,v:vd(m,k),a:vd(p,k)})).filter(x=>x.v>=40&&(x.k!=='compras'||x.a>=40)),up=p?cs.filter(x=>x.v-x.a>=30&&x.a>0).sort((a,b)=>b.v-b.a-(a.v-a.a)).slice(0,2):[];
 for(const x of up)L.push({k:'melhorar',ic:GRUPO[x.k==='delivery'?'comida':x.k].ic,t:FR[x.k][0],p:`Foram ${grana(x.v)}, contra ${grana(x.a)} em ${minMes(p.per)}. Um teto de ${reais(r10(x.a))} segura.`,v:cent(x.v-x.a),at:`data-rcteto="${x.k}" data-v="${r10(x.a)}"`});
 if(!up.length){const x=cs.sort((a,b)=>b.v-a.v)[0];if(x)L.push({k:'melhorar',ic:GRUPO[x.k==='delivery'?'comida':x.k].ic,t:FR[x.k][1],p:`Foram ${grana(x.v)} em ${mesN}. Com um teto de ${reais(r10(x.v*.8))}, um quinto disso volta pra você.`,v:cent(x.v*.2),at:`data-rcteto="${x.k}" data-v="${r10(x.v*.8)}"`})}
 const ganho=cent(L.reduce((a,x)=>a+x.v,0)),cara=(()=>{try{const c=PLANO.base().caras.find(x=>x.j>=3);return c&&S.debts.find(d=>d.id===c.id)}catch(e){return null}})(),so=(S.dreams||[]).filter(d=>!d.done&&+d.cost>(+d.saved||0)).sort(dOrd)[0];
 if(m.sobra>=20){const q=grana(m.sobra);if(cara)L.push({k:'guardar',ic:'knot',t:`Usar o que sobrou na dívida mais cara`,p:`Sobraram ${q}. ${esc(cara.name)} cobra juro todo mês: é o melhor lugar pra esse dinheiro.`,v:0,at:`data-debt="${esc(cara.id)}"`});
  else if(so)L.push({k:'guardar',ic:'sonhos',t:`Guardar pro sonho antes de gastar`,p:`Sobraram ${q}. No dia que o dinheiro cair, separa uma parte pra ${esc(so.name)}.`,v:0,at:`data-dream="${esc(so.id)}"`});
  else L.push({k:'guardar',ic:'coins',t:'Dar um destino pro que sobrou',p:`Sobraram ${q}. Sem destino, some. Cria um sonho e guarda nele.`,v:0,at:'data-ir="sonhos"'})}
 else L.push({k:'guardar',ic:'coins',t:'Começar pequeno, mas começar',p:`Não sobrou em ${mesN}. ${ganho>=20?`Com os cortes daqui de cima, dá pra separar ${reais(Math.min(ganho,Math.max(20,ganho/2)))} por mês.`:'Até R$ 20 no dia que o dinheiro cai já é um começo.'}`,v:0,at:so?`data-dream="${esc(so.id)}"`:'data-ir="sonhos"'});
 const late=(S.debts||[]).filter(d=>d.status!=='quitada'&&remOf(d)>0&&(()=>{const x=dueOf(d);return x&&x.on<TODAY})()),sobe=subs.filter(x=>x.mudou&&x.cobra>x.mudou.de&&x.mudou.em.slice(0,7)>=somaMes(ym,-1)&&x.e!=='fora');
 if(late.length)L.push({k:'olho',ic:'clock',t:late.length===1?`${esc(late[0].name)} está atrasada`:`${late.length} contas atrasadas`,p:'Cada dia aberta é mais juro. Resolve essa antes das outras.',v:0,at:late.length===1?`data-debt="${esc(late[0].id)}"`:'data-ir="dividas"'});
 if(sobe.length){const x=sobe[0];L.push({k:'olho',ic:'upRight',t:`${esc(x.nome)} subiu de preço`,p:`Era ${grana(x.mudou.de)}, agora é ${grana(x.cobra)}. Ainda vale?`,v:0,at:`data-assin="${esc(x.id)}"`})}
 {const v=vd(m,'compras'),a=vd(p,'compras');if(p&&v>=200&&a<40)L.push({k:'olho',ic:'tag',t:`As compras pesaram em ${mesN}`,p:`Foram ${grana(v)}. Se foi de uma vez só, tudo bem. Se virar costume, põe um teto.`,v:0,at:`data-rcg="compras" data-ym="${ym}"`})}
 if(ym.slice(5)==='12')L.push({k:'olho',ic:'calendar',t:'Janeiro vem pesado',p:'IPVA, IPTU e material escolar costumam cair juntos. Põe na agenda agora pra não virar susto.',v:0,at:'data-ir="agenda"'});
 return {l:L.sort((a,b)=>Object.keys(TIPO).indexOf(a.k)-Object.keys(TIPO).indexOf(b.k)),ganho}}
/* fazendo tudo: quanto volta e quando as dívidas ou o sonho chegam, pela conta do roteiro */
function efeito(g){if(!(g>=5))return '';let f='';try{const b=PLANO.base(),a=PLANO.simula(),n=PLANO.simula({mais:g}),em=x=>{const d=new Date(NOW.getFullYear(),NOW.getMonth()+x-1,1);return MES[d.getMonth()].toLowerCase()+' de '+d.getFullYear()};
  if(b.todas.length){if(n.livre!=null)f=a.livre!=null&&a.livre>n.livre?`As dívidas acabam em <b>${em(n.livre)}</b>, ${a.livre-n.livre===1?'um mês':a.livre-n.livre+' meses'} antes.`:a.livre==null?`As dívidas acabam em <b>${em(n.livre)}</b>. Hoje, passam de 5 anos.`:''}
  else if(b.sonho&&n.sonMes!=null)f=a.sonMes!=null&&a.sonMes>n.sonMes?`${esc(String(b.sonho.name))} chega em <b>${em(n.sonMes)}</b>, ${a.sonMes-n.sonMes===1?'um mês':a.sonMes-n.sonMes+' meses'} antes.`:a.sonMes==null?`${esc(String(b.sonho.name))} chega em <b>${em(n.sonMes)}</b>.`:''}catch(e){console.warn('recap',e)}
 return cx(`<div class="da-r de"><span>Fazendo tudo isso</span><span>${grana(g)} por mês</span></div>${money(cent(g*12),{k:'rcg'})}<span class="da-s">a mais no seu bolso em um ano</span>${f&&!V.hide()?`<p class="da-p rc-ef">${VI('sparkle',17)}<span>${f}</span></p>`:''}`,'f p gap rc-tot','sobe')}
const passoLi=x=>`<button type="button" class="da-l rc-p" ${x.at}><span class="da-i" style="color:${TIPO[x.k].c};background:${TIPO[x.k].c}1c">${VI(x.ic,22)}</span><span class="da-g"><span class="da-t">${x.t}</span><span class="da-s">${x.p}</span>${x.v>=1?`<span class="rc-v">+${grana(x.v)} por mês</span>`:''}</span>${VI('next',17)}</button>`;
/* o sonho, com a foto: quanto do sonho cabe no que foi embora em assinatura e delivery (ou no maior gasto que a pessoa escolhe) */
function sonho(ym,m){const s=(S.dreams||[]).filter(d=>!d.done&&+d.cost>(+d.saved||0)).sort(dOrd)[0];if(!s||V.hide())return '';const as=(m.g.assin||{}).v||0,de=(m.det.delivery||{}).v||0,x=as>=30&&de>=30?['Assinatura e delivery',as+de]:as>=60?['Assinatura',as]:de>=60?['Delivery',de]:(m.g.lazer||{}).v>=60?['Lazer',m.g.lazer.v]:null;if(!x)return '';
 const f=+s.cost-(+s.saved||0),a=x[1]*12,src=dImg(s),t=a>=f?`${x[0]} em um ano pagam o que falta pra ${esc(s.name)}.`:`${x[0]} em um ano dão ${Math.round(a/f*100)}% do que falta pra ${esc(s.name)}.`;
 return `<button type="button" class="da-cx rc-so${src?' ft':''}" data-dream="${esc(s.id)}" data-sobe>${src?`<img src="${esc(src)}" alt="" draggable="false">`:''}<span class="rc-sot"><span class="da-s">Foram ${grana(x[1])} em ${minMes(ym)}</span><span class="h3">${t}</span></span></button>`}
/* troféus que chegaram no mês (os que são só da pessoa ficam de fora) */
function trofeus(per){const c=cqGot(),l=Object.entries(c).filter(([,d])=>String(d).startsWith(per)).map(([k,d])=>{const [id,i]=k.split(':'),x=CQD.find(q=>q.id===id);return x&&!x.pv&&x.L[+i]?{n:x.L[+i].n,t:x.L[+i].t,d:String(d)}:null}).filter(Boolean);return l.sort((a,b)=>b.d.localeCompare(a.d))}
const METAL={b:'bronze',p:'prata',o:'ouro',l:'platina'},trof=t=>`/marca/trofeus/d-${METAL[t]||'platina'}-p.webp`;

/* ---------- a página do mês ---------- */
const E={ym:''};
const sk='<div class="da-r de"><span>Lendo os seus meses</span></div><span class="vsk da-sk v"></span><span class="vsk da-sk s"></span><span class="vsk da-sk g"></span><span class="vsk da-sk k"></span><p class="vh" role="status">Lendo os últimos meses</p>';
const vazio=()=>`<div class="da-zero as-zero"><img src="/dito/m/${ditoCara('confere')}.webp" alt="" draggable="false"><h1 class="ftitle" tabindex="-1">Ainda não vi o seu mês</h1><p class="da-p">Conecte o banco ou mande o extrato, e eu te conto pra onde foi o dinheiro e o que dá pra melhorar.</p></div><div class="da-fim">${bot('data-vpage="conectar"','Conectar ou mandar extrato')}</div>`;
PG.recap=function(ym){if(typeof ym!=='string'||!/^\d{4}-\d{2}$/.test(ym))ym=vez()||(P.replay||aqui('recap'))&&E.ym||somaMes(YM,-1);const mesma=aqui('recap')&&!P.replay,troca=mesma&&E.ym&&E.ym!==ym;let l=meses();
 if(!lendo()&&l.length&&!l.includes(ym))ym=l.includes(E.ym)?E.ym:l[l.length-1];const de=E.ym;E.ym=ym;
 let h;if(semBanco())h=vazio();else if(lendo()){K.hist(()=>{if(aqui('recap'))PG.recap(E.ym)});h=sk}else{const {m,p,parcial}=par(ym),fresco=ym>=somaMes(YM,-1),ps=fresco?passos(ym,m,p):{l:[],ganho:0},f=fala(m,p,parcial),mx=m.gr.length?m.gr[0].v:1,tr=trofeus(ym),prox=somaMes(ym,1),d=p?cent(m.sai-p.sai):null,i=l.indexOf(ym);if(!parcial||vez()===ym)vi(ym);
  const seta=(n,q,ic,lab)=>`<button type="button" class="vr" data-rcm="${q||''}" aria-label="${lab}"${q?'':' disabled'}>${VI(ic,22)}</button>`;
  h=`<div class="da-r rc-top"><div><h1 class="ftitle" tabindex="-1">${nomeMes(ym)}</h1><p class="da-p">${parcial?`Até hoje, dia ${NOW.getDate()}. ${diasDo(ym)-NOW.getDate()===1?'Falta 1 dia':`Faltam ${diasDo(ym)-NOW.getDate()} dias`} pra fechar.`:ym.slice(0,4)===YM.slice(0,4)?'Mês fechado.':'Mês fechado, de '+ym.slice(0,4)+'.'}</p></div><div class="da-mv">${seta(0,l[i-1],'back','Mês anterior')}${seta(1,l[i+1],'next','Próximo mês')}</div></div>
  ${cx(`<div class="da-r de"><span>Saiu</span>${d!=null&&Math.abs(d)>=5&&!V.hide()?`<span class="vchip ${d>0?'c':'ok'}">${VI(d>0?'upRight':'downLeft',14)}${reais(d)} ${d>0?'a mais':'a menos'}</span>`:''}</div>${money(m.sai,{k:'rc'+ym})}${linhaMes(ym,m)}<div class="rc-dois"><div><span>Entrou</span><b>${grana(m.ent)}</b></div><div><span>${m.sobra<0?'Faltou':'Sobrou'}</span><b class="${m.sobra<0?'late':'m'}">${grana(Math.abs(m.sobra))}</b></div></div>`,'f p gap rc-hero')}
  ${falaBox(f)}
  ${titulo('Pra onde foi')}${cx(m.gr.length?m.gr.map(x=>liG(x,mx,p,ym,m.sai)).join(''):'<p class="da-p" style="padding:16px">Nenhum gasto nesse mês.</p>','','sobe')}
  ${fresco?sonho(ym,m)+titulo('Próximos passos pra '+minMes(prox)):''}${Object.keys(TIPO).map(k=>{const q=ps.l.filter(x=>x.k===k);return q.length?`<div class="rc-sec"><h3 style="color:${TIPO[k].c}">${TIPO[k].n}</h3>${cx(q.map(passoLi).join(''),'','sobe')}</div>`:''}).join('')}
  ${efeito(ps.ganho)}
  ${valendo(ym)}
  ${tr.length?titulo(tr.length===1?'1 troféu nesse mês':tr.length+' troféus nesse mês')+cx(tr.slice(0,4).map(x=>`<div class="da-l"><img class="rc-tr" src="${trof(x.t)}" alt=""><span class="da-g"><span class="da-t">${esc(x.n)}</span><span class="da-s">${esc(dayLong(x.d))}</span></span></div>`).join('')+(tr.length>4?linha('data-vpage="conquistas"','trophy','Ver todos os troféus'):''),'','sobe'):''}
  <div class="da-fim">${bot('data-vpage="recaps"',VI('calendar',19)+'Ver todos os recaps','s')}</div>`}
 const r=pagina('recap','Recap do mês',h,()=>PG.recap(E.ym),{right:V.eyeBtn(),topo:troca,novo:true});if(!r)return;V.V.roll(r);if(!mesma||troca)anima(r,troca?(de>ym?-1:1):0)};
const an=(e,q,duration,delay=0,easing=E_VEM)=>{if(!e||calm()||!e.animate)return;try{e.animate(q,{duration,delay,easing,fill:'backwards'})}catch(x){}};
function anima(r,lado){const a=r.querySelector('.rc-a');if(a&&!calm()){a.style.strokeDasharray='1';an(a,[{strokeDashoffset:1},{strokeDashoffset:0}],1150,140,'cubic-bezier(.45,.05,.25,1)');an(r.querySelector('.rc-c'),[{opacity:0,transform:'scale(.2)'},{opacity:1,transform:'none'}],320,1120);an(r.querySelector('.rc-b'),[{opacity:0},{opacity:1}],600,300);setTimeout(()=>{if(a.isConnected)a.style.strokeDasharray=''},1400)}
 if(lado){for(const s of ['.rc-top>div','.rc-hero','.as-a'])an(r.querySelector(s),[{opacity:.1,transform:`translateX(${lado*22}px)`},{opacity:1,transform:'none'}],380)}
 r.querySelectorAll('.rc-m>i').forEach((b,i)=>an(b,[{transform:'scaleX(0)'},{transform:'none'}],700,220+Math.min(8,i)*50))}

/* ---------- um grupo do mês ---------- */
PG.recapGrupo=function(k,ym){const g=GRUPO[k];if(!g)return;if(falta())ano(()=>{if(aqui('recapg:'+k+ym))PG.recapGrupo(k,ym)});const {m,p,parcial}=par(ym),x=m.g[k]||{v:0,n:0},l=meses().filter(q=>q<=ym&&inteiro(q)).slice(-6),vs=l.map(q=>((conta(q).g[k]||{}).v)||0),mx=Math.max(1,...vs),fech=vs.slice(0,parcial?-1:undefined),md=fech.length?fech.reduce((a,b)=>a+b,0)/fech.length:0;
 const lug=m.lug.filter(z=>z.g===k).slice(0,6),maior=[...m.txs].filter(t=>grupo(t)===k).sort((a,b)=>val(b)-val(a))[0],teto={comida:'comida',transporte:'transporte',lazer:'lazer',compras:'compras',saude:'saude',educacao:'educacao',casa:'casa',outros:'outros'}[k],partes=k==='comida'?Object.entries(m.det).sort((a,b)=>b[1].v-a[1].v):[];
 const h=`<div class="as-topo">${icone(k,'g2')}<div><h1 class="ftitle nome" tabindex="-1">${esc(g.n)}</h1><span class="da-s">${nomeMes(ym)}${parcial?', até hoje':''} · ${x.n} ${x.n===1?'vez':'vezes'}</span></div></div>
 ${cx(`<div class="da-r de"><span>${parcial?'Até agora':'No mês'}</span>${p&&!V.hide()?`<span>${dif(x.v,(p.g[k]||{v:0}).v,minMes(p.per))}</span>`:''}</div>${money(x.v,{k:'rcg'+k+ym})}${l.length>1?`<div class="rc-seis" style="--n:${l.length};--c:${g.c}" role="img" aria-label="${esc(V.hide()?'Valores escondidos':l.map((q,i)=>nomeMes(q)+', '+V.cash(vs[i])).join('; '))}">${l.map((q,i)=>`<span class="${q===ym?'on':''}"><i style="height:${V.hide()?30:Math.max(3,vs[i]/mx*100).toFixed(1)}%"></i>${nomeMes(q).slice(0,3)}</span>`).join('')}</div>`:''}`,'f p')}
 ${cx(`<div class="da-r de"><span>Se todo mês for assim</span></div><p class="rc-ano">${reais(x.v*12)} <small>em um ano</small></p>${md>0&&!V.hide()&&l.length>2?`<p class="da-p">Sua média dos últimos meses é ${reais(md)}.</p>`:''}`,'p mt')}
 ${partes.length>1?titulo('Separando')+cx(partes.map(([q,z])=>linha('',q==='mercado'?'bag':q==='delivery'?'food':'dinner',PARTE[q],`${z.n} ${z.n===1?'vez':'vezes'}`,{v:grana(z.v)})).join(''),'','sobe'):''}
 ${lug.length?titulo('Onde foi')+cx(lug.map((z,i)=>`<div class="da-l"><span class="rc-n">${i+1}</span><span class="da-g"><span class="da-t">${esc(z.n)}</span><span class="da-s">${z.q} ${z.q===1?'vez':'vezes'}</span></span><span class="da-v">${grana(z.v)}</span></div>`).join(''),'','sobe'):''}
 ${maior&&x.n>1&&k!=='assin'?ajuda('clock',`O que mais pesou foi ${k==='cuid'||!lugar(maior,k)?'no dia '+esc(dayLong(dia(maior))):esc(lugar(maior,k))+', no dia '+esc(dayLong(dia(maior)))}: ${grana(val(maior))}.`,'guia'):''}
 <div class="da-fim">${k==='assin'?bot('data-vpage="assinaturas"','Ver as assinaturas'):teto?bot(`data-rcteto="${teto}" data-v="${Math.max(10,Math.round((md||x.v)*.9/10)*10)}"`,VI('target',19)+'Pôr um teto'):''}</div>`;
 const r=pagina('recapg:'+k+ym,'Recap de '+minMes(ym),h,()=>PG.recapGrupo(k,ym),{right:V.eyeBtn()});if(r){V.V.roll(r);r.querySelectorAll('.rc-seis i').forEach((b,i)=>an(b,[{transform:'scaleY(0)'},{transform:'none'}],480,120+i*60))}};

/* ---------- a lista: os anos e os meses ---------- */
const rotAno=a=>a===YM.slice(0,4)&&TODAY.slice(5)<'12-28'?'O ano até aqui':'O ano inteiro';
const anos=()=>[...new Set(meses().map(m=>m.slice(0,4)))].filter(a=>meses().filter(m=>m.startsWith(a)).length>=3).sort().reverse();
PG.recaps=function(){if(falta())ano(()=>{if(aqui('recaps'))PG.recaps()});const l=meses(),as=anos(),todosA=[...new Set(l.map(m=>m.slice(0,4)))].sort().reverse(),mx=Math.max(1,...l.map(m=>conta(m).sai));
 const h=!l.length?(lendo()?sk:`<div class="da-zero as-zero"><img src="/dito/m/${ditoCara('ideia')}.webp" alt="" draggable="false"><h1 class="ftitle" tabindex="-1">Gere o seu recap</h1><p class="da-p">Manda os extratos do ano e eu conto a história dele, com som e tudo. No fim sai um vídeo pra você postar.</p></div><div class="da-fim">${bot('data-vpage="gerar"',VI('sparkle',20)+'Gerar o recap de '+anoVez())}${bot('data-vpage="conectar"','Conectar o banco','s')}</div>`):`<h1 class="ftitle" tabindex="-1">Seus recaps</h1><p class="da-p">Todo mês eu fecho as contas com você. Todo ano, a gente vê tudo de uma vez.</p>${as.includes(anoVez())?'':cx(linha('data-vpage="gerar"','sparkle','Gere o recap do seu '+anoVez(),'Mande os extratos do ano, todos de uma vez'),'f gap')}
 ${todosA.map(a=>`${as.includes(a)?`<button type="button" class="da-cx rc-anoc" data-rcano="${a}" data-sobe><span class="rc-anot"><span class="da-s">${rotAno(a)}</span><span class="rc-anon">Seu ${a}</span><span class="da-lk">${a===YM.slice(0,4)&&YM.slice(5)!=='12'?'Ver até aqui':'Ver o recap'}${VI('next',17)}</span></span><img src="/dito/m/${ditoCara('feito')}.webp" alt="" draggable="false"></button>${cx((window.RVID?linha(`data-rcvid="${a}"`,'share','Vídeo do seu '+a,'Até 1 minuto, com som, pronto pro story'):'')+(doze(a).some(x=>!x.tem&&!x.fut)?linha(`data-gerar="${a}"`,'doc','Completar o ano',`Faltam extratos de ${a}`):''),'mt','sobe')}`:`<div class="da-h"><h2>${a}</h2></div>`}
 ${cx(l.filter(m=>m.startsWith(a)).reverse().map(m=>{const c=conta(m);return `<button type="button" class="da-l rc-g" data-rcq="${m}"><span class="rc-mm">${nomeMes(m).slice(0,3)}</span><span class="da-g"><span class="rc-gt"><span class="da-t">${nomeMes(m)}</span><b>${grana(c.sai)}</b></span><span class="da-m rc-m" aria-hidden="true">${V.hide()?'':`<i style="width:${Math.max(2,c.sai/mx*100).toFixed(1)}%"></i>`}</span><span class="da-s">${!inteiro(m)?'Só uma parte do mês':c.ent>0?`${c.sobra<0?`<span class="late">Faltou ${grana(-c.sobra)}</span>`:`Sobrou ${grana(c.sobra)}`}`:`${c.n} gastos`}</span></span>${VI('next',17)}</button>`}).join(''),as.includes(a)?'mt':'','sobe')}`).join('')}
 ${cx(linha('data-vpage="historia"','calendar','Seu histórico',S.anoBusy?'Buscando o resto do ano no banco…':`Desde ${esc(MES[+desde().slice(5,7)-1].toLowerCase())} de ${desde().slice(0,4)}. Mande extratos antigos pra ir mais longe`),'gap')}`;
 pagina('recaps','Recaps',h,()=>PG.recaps(),{right:V.eyeBtn()})};

/* ---------- o histórico: os meses que o app já leu ---------- */
function grade(){const tem=new Set(meses()),a0=NOW.getFullYear()-2,m0=NOW.getMonth()+1,ms=Array.from({length:24},(_,i)=>{const d=new Date(a0,m0+i,1);return ymd(d).slice(0,7)}),n=ms.filter(m=>tem.has(m)).length,as=[...new Set(ms.map(m=>m.slice(0,4)))];
 return `<section class="da-cx f p gap rc-gr" aria-label="Eu já li ${n} dos últimos 24 meses"><div class="da-r de"><span>Eu já li</span><span>últimos 2 anos</span></div><p class="rc-gn"><b>${n}</b> de 24 meses</p><div class="rc-anos" aria-hidden="true">${as.map(a=>`<div><span>${a}</span><div>${Array.from({length:12},(_,i)=>{const m=a+'-'+pad(i+1);return !ms.includes(m)?'<i class="x"></i>':`<i class="${tem.has(m)?'on':''}">${MES[i][0].toUpperCase()}</i>`}).join('')}</div></div>`).join('')}</div></section>`}
PG.historia=function(o){const novo=o&&o.novo;if(falta())ano(()=>{if(aqui('historia'))PG.historia(novo?{novo}:undefined)});const l=tudo(),as=anos(),hs=(S.extrato||[]).filter(d=>d&&Array.isArray(d.t)),bs=(S.bank.bancos||[]).filter(x=>!x.arquivo),d0=desde(),at=new Set(meses()).size;
 // o que o Dito achou lendo tudo: o mês mais caro, o lugar que mais aparece e quanto já foi em assinatura
 const ac=[];if(at>=2){const ms=meses().filter(inteiro).filter(m=>m!==YM).map(m=>[m,conta(m)]),c=ms.sort((a,b)=>b[1].sai-a[1].sai)[0];if(c)ac.push(['calendar',`Seu mês mais caro foi ${minMes(c[0])} de ${c[0].slice(0,4)}`,`Saíram ${grana(c[1].sai)}`,`data-rcq="${c[0]}"`]);
  const lg={};let as0=0;for(const m of meses()){const q=conta(m);as0+=(q.g.assin||{}).v||0;for(const z of q.lug){const y=lg[z.n]=lg[z.n]||{n:z.n,v:0,q:0};y.v+=z.v;y.q+=z.q}}const top=Object.values(lg).filter(z=>z.q>=4).sort((a,b)=>b.v-a.v)[0];if(top)ac.push(['bag',`${esc(top.n)} já levou ${grana(cent(top.v))}`,`${top.q} vezes desde ${MES[+d0.slice(5,7)-1].toLowerCase()} de ${d0.slice(0,4)}`,'']);if(as0>=50)ac.push(['repeat',`Já foram ${grana(cent(as0))} em assinatura`,'Somando todos os meses que eu li','data-vpage="assinaturas"'])}
 const h=`${novo?`<section class="as-fim"><img src="/dito/m/${ditoCara('ideia')}.webp" alt="" draggable="false"><h1 class="ftitle" tabindex="-1">Li tudo.</h1><p class="da-p">${(+novo).toLocaleString('pt-BR')} movimentações guardadas. Agora eu te conheço melhor.</p></section>`:`<h1 class="ftitle" tabindex="-1">Seu histórico</h1><p class="da-p">Quanto mais meses eu leio, melhor eu comparo, acho o que se repete e conto o seu ano.</p>`}
 ${grade()}${S.anoBusy?`<p class="da-s as-lendo"><span class="vspin" aria-hidden="true"></span>Buscando no banco o que ele ainda guarda…</p>`:S.anoFalhou&&!S.anoOk&&S.bank.fonte==='pluggy'?`<p class="da-s">O banco não mandou os meses mais antigos agora. Tento de novo quando você voltar aqui.</p>`:''}
 ${ac.length?titulo('O que eu já vi')+cx(ac.map(([i,t,s,q])=>linha(q,i,t,s)).join(''),'','sobe'):''}
 ${as.length?titulo('Recaps que já dá pra ver')+cx(as.map(a=>linha(`data-rcano="${a}"`,'sparkle','Seu '+a,rotAno(a))).join(''),'','sobe'):''}
 ${bs.length||hs.length?titulo('De onde vem')+cx(bs.map(b=>linha('','bank',esc(b.inst),'Banco conectado')).join('')+hs.map(d=>linha(`data-rcext="${esc(d.id)}"`,'doc',esc((d.inst||'Extrato')+(d.final?' final '+d.final:'')),`${MES[+d.de.slice(5,7)-1].slice(0,3).toLowerCase()}/${d.de.slice(0,4)} a ${MES[+d.ate.slice(5,7)-1].slice(0,3).toLowerCase()}/${d.ate.slice(0,4)} · ${d.t.length} movimentações${d.hist?' · só histórico':''}`)).join(''),'','sobe'):''}
 <div class="da-fim">${bot('data-vcx="'+(bs.length?'antigo':'extrato')+'"',VI('doc',20)+'Mandar extrato antigo')}</div>`;
 const r=pagina('historia','Seu histórico',h,()=>PG.historia(),{right:V.eyeBtn(),topo:!!novo,novo:!!novo});if(r&&!P.replay)r.querySelectorAll('.rc-anos i.on').forEach((e,i)=>an(e,[{transform:'scale(.4)',opacity:0},{transform:'none',opacity:1}],320,140+i*32))};
/* ---------- gere o seu recap ----------
   Os doze meses do ano numa tela: os que o app já tem acendem, nas cores do fio, e os que faltam a pessoa manda de uma vez, quantos arquivos
   forem. Quem conectou o banco quase nunca precisa mandar nada. Quem não conectou nem quer conectar gera do mesmo jeito: os extratos entram só no
   histórico, não viram conta e não mexem em saldo nenhum. A leitura é no aparelho. */
const GR={y:'',busy:'',ruins:[],lidos:new Set(),novos:null,err:''},anoVez=()=>window.RANO&&window.RANO.qual()||(+YM.slice(5)<=2?String(+YM.slice(0,4)-1):YM.slice(0,4));
const doze=y=>{const tem=new Set(meses()),ult=y===YM.slice(0,4)?+YM.slice(5):12;return Array.from({length:12},(_,i)=>({m:y+'-'+pad(i+1),tem:tem.has(y+'-'+pad(i+1)),fut:i+1>ult}))};
const lista=l=>l.length<2?l.join(''):l.slice(0,-1).join(', ')+' e '+l[l.length-1];
PG.gerar=function(o){const y=GR.y=String(o&&o.y||(aqui('gerar')||P.replay)&&GR.y||anoVez());if(!(aqui('gerar')||P.replay))Object.assign(GR,{busy:'',ruins:[],lidos:new Set(),novos:null,err:''});if(falta())ano(()=>{if(aqui('gerar')&&!GR.busy)PG.gerar()});vi('gerar:'+y);
 const d=doze(y),n=d.filter(x=>x.tem).length,cabem=d.filter(x=>!x.fut).length,falt=d.filter(x=>!x.tem&&!x.fut),pronto=n>=3,tudo12=n>=cabem,COR=(window.RANO&&window.RANO.pecas||{}).cor,arq=(t,c='')=>`<label class="da-b${c?' '+c:''}" for="rcArq" role="button">${t}</label>`,busca=falta()||S.anoBusy;
 const grade=`<section class="da-cx f p gap rc-ger" aria-label="${n} de ${cabem} meses de ${y}"><div class="da-r de"><span>${y}</span><span>${n} de ${cabem} ${cabem===1?'mês':'meses'}</span></div><div class="rc-doze" aria-hidden="true">${d.map((x,i)=>{const on=x.tem||GR.lidos.has(x.m),c=COR?COR((i+.5)/12).map(Math.round).join():'165,124,255';return `<i class="${on?'on':x.fut?'x':''}${GR.novos&&GR.novos.has(x.m)?' novo':''}" style="--c:rgb(${c})">${MES[i].slice(0,3)}</i>`}).join('')}</div>${GR.busy?`<p class="da-s as-lendo" role="status"><span class="vspin" aria-hidden="true"></span>${esc(GR.busy)}</p>`:busca?'<p class="da-s as-lendo"><span class="vspin" aria-hidden="true"></span>Vendo no banco os meses que ele ainda guarda…</p>':falt.length?`<p class="da-s">${!n?'Dá pra escolher os arquivos todos de uma vez.':falt.length>6?`Faltam ${falt.length} meses.`:`${falt.length===1?'Falta':'Faltam'} ${lista(falt.map(x=>minMes(x.m)))}.`}</p>`:''}</section>`;
 const h=`<input type="file" id="rcArq" class="vh" accept=".ofx,.csv,.txt,application/x-ofx,application/ofx,text/csv,text/plain" multiple tabindex="-1">
 <h1 class="ftitle" tabindex="-1">${tudo12?`Seu ${y} tá todo aqui`:`Gere o recap do seu ${y}`}</h1><p class="da-p">${tudo12?'Agora é só gerar. Eu conto o ano inteiro, com som, e o seu celular faz o vídeo pra você postar.':`Manda os extratos dos 12 meses, todos de uma vez. Eu conto a história do seu ano e o seu celular faz o vídeo pra você postar.`}</p>
 ${grade}
 ${GR.ruins.length?cx(`<h2 class="h3">${GR.ruins.length===1?'1 arquivo não deu certo':GR.ruins.length+' arquivos não deram certo'}</h2>${GR.ruins.slice(0,6).map(r=>`<p class="da-p"><b>${esc(r.n)}</b>: ${esc(r.m)}</p>`).join('')}`,'p mt ex-ruim'):''}${GR.err?`<p class="da-e" role="alert">${esc(GR.err)}</p>`:''}
 <div class="rc-gera">${GR.busy?'':pronto?bot(`data-rcano="${y}"`,VI('sparkle',20)+'Gerar o meu recap')+(tudo12?'':arq(VI('doc',20)+'Mandar os que faltam','s'))+`<button type="button" class="da-b t" data-rcvid="${y}">${VI('share',19)}Só o vídeo, pra postar</button>`:arq(VI('doc',20)+'Escolher os extratos')}</div>
 ${tudo12||GR.busy?'':dobra('Como pegar o extrato no banco',`<ol class="as-ps">${['No app ou no site do banco, abra o extrato e procure Exportar ou Compartilhar.','Escolha OFX (ou CSV). Dá pra baixar mês por mês ou o ano inteiro num arquivo só.','Volta aqui e escolhe todos juntos. Pode ser de mais de um banco.'].map(t=>`<li>${t}</li>`).join('')}</ol>`,'da-cx','comopega')+ajuda('info','PDF ainda não dá. Se o app do banco só tiver PDF, o site no computador costuma ter OFX.')}
 ${ajuda('lock',`Eu leio os arquivos aqui no celular e guardo só as movimentações, junto com o resto dos seus dados${GW&&GW.vault&&GW.vault.status().on?', no cofre':''}. O vídeo é feito no seu celular e não passa pela gente.`)}`;
 const r=pagina('gerar','Seu recap',h,()=>PG.gerar(),{topo:!!GR.novos});if(r&&GR.novos){r.querySelectorAll('.rc-doze .novo').forEach((e,i)=>an(e,[{transform:'scale(.4)',opacity:0},{transform:'scale(1.12)',opacity:1,offset:.6},{transform:'none',opacity:1}],420,120+i*75));GR.novos=null}};
async function gerLe(inp){const fs=[...(inp.files||[])].slice(0,48);inp.value='';if(!fs.length||GR.busy)return;const ant=new Set(meses()),rs=[],mostra=()=>{if(aqui('gerar'))PG.gerar()};Object.assign(GR,{ruins:[],err:'',lidos:new Set(),novos:null});
 for(const [i,f] of fs.entries()){GR.busy=fs.length>1?`Lendo ${i+1} de ${fs.length}…`:'Lendo o extrato…';mostra();try{const r=await EXT.ler(f);rs.push(r);for(const c of r.contas)for(const t of c.t)GR.lidos.add(String(t[1]).slice(0,7))}catch(x){GR.ruins.push({n:f.name||'Arquivo',m:x&&x.amigavel?x.message:'Não consegui ler esse arquivo. Tente o OFX do app do banco.'})}}
 if(rs.length){GR.busy='Guardando…';mostra();try{const r=EXTLER.une(rs,TODAY);for(const c of r.contas)c.hist=true;await EXT.salvar(r,[]);await new Promise(k=>setTimeout(k,80));hap('ok');GR.novos=new Set(meses().filter(m=>!ant.has(m)));if(!GR.novos.size)GR.err='Esses meses eu já tinha. Nada foi contado duas vezes.'}catch(e){GR.err=e&&e.message||'Não deu pra guardar agora. Tenta de novo.'}}
 GR.busy='';GR.lidos=new Set();mostra()}
document.addEventListener('change',e=>{if(e.target&&e.target.id==='rcArq')gerLe(e.target)});
/* um extrato que é só histórico: de quando a quando, e apagar */
PG.historiaExt=function(id){const d=(S.extrato||[]).find(x=>x.id===id);if(!d)return;if(!d.hist){PG.banco?PG.banco('arq-'+id):0;return}
 pagina('hext:'+id,'Extrato antigo',`<h1 class="ftitle" tabindex="-1">${esc((d.inst||'Extrato')+(d.final?' final '+d.final:''))}</h1><p class="da-p">Entra só no histórico e nos recaps. O saldo não soma com o do banco conectado.</p>${cx([['De',dayLong(d.de,true)],['Até',dayLong(d.ate,true)],['Movimentações',d.t.length.toLocaleString('pt-BR')]].map(([n,v])=>D.par(`<span>${n}</span>`,`<b>${esc(v)}</b>`)).join(''),'da-fx gap')}<div class="da-fim">${bot(`data-rcdel="${esc(id)}"`,'Apagar este extrato','d')}</div>`,()=>PG.historiaExt(id))};

/* ---------- troféu pra quem gasta menos no mês inteiro ----------
   Cem reais a menos de delivery não valem nada se o dinheiro saiu por outro lado. Aqui o que conta é o mês fechado, inteiro, contra o anterior.
   Os de delivery e de Uber (que são no meio do mês) agora só valem se o gasto do dia a dia também estiver menor. */
const fechados=()=>meses().filter(m=>m<YM&&inteiro(m)&&conta(m).n>=8);
/* os dois últimos meses fechados, seguidos. Se sumiu metade das movimentações, foi banco que saiu, não economia */
function dupla(){if(!S.histOk)return null;const l=fechados(),a=l[l.length-1],b=l[l.length-2];if(!a||!b||a!==somaMes(YM,-1)||b!==somaMes(a,-1)||conta(a).n<conta(b).n*.5)return null;return {l,a,b,A:conta(a),B:conta(b)}}
function tLeve(){const d=dupla();if(!d)return null;let seq=0;for(let i=d.l.length-1;i>0&&d.l[i-1]===somaMes(d.l[i],-1)&&conta(d.l[i]).sai<conta(d.l[i-1]).sai-1;i--)seq++;const q=cent(d.B.sai-d.A.sai);return {v:Math.max(0,q),q,seq,a:d.a,b:d.b}}
function tSobra(){if(!S.histOk)return null;const l=fechados();if(l[l.length-1]!==somaMes(YM,-1))return null;let v=0;for(let i=l.length-1;i>=0;i--){const c=conta(l[i]);if(!(c.ent>0&&c.sobra>0)||i<l.length-1&&l[i+1]!==somaMes(l[i],1))break;v++}return {v}}
const FRENTES=['comida','assin','transporte','lazer','compras','casa','juros','outros'];
function tFrentes(){const d=dupla();if(!d)return null;const l=FRENTES.filter(k=>{const a=(d.A.g[k]||{v:0}).v,b=(d.B.g[k]||{v:0}).v;return b-a>=20&&b-a>=b*.05});return {v:d.A.sai<d.B.sai?l.length:0,l}}
const tCortes=()=>{const l=A.todas().filter(x=>x.e==='fora');return {v:l.length,ano:cent(l.reduce((a,x)=>a+(+x.va||x.v*12||0),0))}};
/* o gasto do dia a dia até hoje contra o mesmo ponto do mês passado */
function ritmoDia(){if(!inteiro(somaMes(YM,-1)))return null;const d=NOW.getDate(),q=(ym,ate)=>Object.entries(conta(ym).livre).reduce((a,[k,v])=>+k<=ate?a+v:a,0);return cent(q(YM,d)-q(somaMes(YM,-1),Math.min(d,diasDo(somaMes(YM,-1)))))}
if(typeof CQD!=='undefined'&&!CQD.some(x=>x.id==='mesleve')){CQD.unshift(
  {id:'mesleve',f:'dia',bank:1,n:'Mês mais leve',u:'mesleve',m:tLeve,L:[
   {v:100,t:'b',n:'Mês mais leve',d:'Fechou um mês com R$ 100 a menos que o anterior. O mês inteiro, não só uma parte.'},
   {v:300,t:'p',n:'Mês bem mais leve',d:'Fechou um mês com R$ 300 a menos que o anterior, contando tudo.'},
   {ok:m=>m.seq>=3,pf:m=>m.seq/3,t:'o',n:'Três meses descendo',d:'Três meses seguidos, cada um mais leve que o outro.'}]},
  {id:'sobrou',f:'dia',bank:1,n:'Sobrou no fim',u:'sobra',m:tSobra,L:[
   {v:1,t:'b',n:'Fechou no azul',d:'Um mês inteiro em que entrou mais do que saiu.'},
   {v:3,t:'p',n:'Três meses no azul',d:'Três meses seguidos entrando mais do que saiu.'},
   {v:6,t:'o',n:'Meio ano no azul',d:'Seis meses seguidos entrando mais do que saiu.'}]},
  {id:'frentes',f:'dia',bank:1,n:'Corte geral',u:'frentes',m:tFrentes,L:[
   {v:2,t:'b',n:'Baixou em duas frentes',d:'Gastou menos em duas partes do mês, e o total também caiu.'},
   {v:3,t:'p',n:'Baixou em três frentes',d:'Gastou menos em três partes do mês, e o total também caiu.'},
   {v:5,t:'o',n:'Baixou em cinco frentes',d:'Gastou menos em cinco partes do mês, e o total também caiu.'}]},
  {id:'tesoura',f:'dia',n:'Tesoura',u:'n',m:tCortes,L:[
   {v:1,t:'b',n:'Primeira assinatura cortada',d:'Cancelou uma assinatura, e ela não cobrou mais.'},
   {v:3,t:'p',n:'Três assinaturas a menos',d:'Cancelou três assinaturas que não usava.'},
   {ok:m=>m.ano>=1000,pf:m=>m.ano/1000,t:'o',n:'R$ 1.000 por ano de volta',d:'Somando o que você cancelou, são R$ 1.000 por ano que ficam com você.'}]});
 for(const id of ['menosdeliv','menoscorr']){const d=CQD.find(x=>x.id===id);if(!d)continue;const m0=d.m;d.m=c=>{const m=m0(c);if(!m||!m.v)return m;const r=ritmoDia();return r!=null&&r>1?{...m,era:m.v,v:0,trava:r}:m};for(const L of d.L)L.d=L.d.replace(/\.$/,'')+'. Só vale com o gasto do dia a dia menor também.'}}
{const l0=lvLab;lvLab=function(d,L,m){if(m&&m.trava)return `${brl0(m.era)} a menos, mas o seu dia a dia tá ${brl0(m.trava)} acima de ${PM.name}`;if(!m)return l0.apply(this,arguments);
  if(d.id==='mesleve')return L.ok?`${m.seq} de 3 meses descendo`:m.q>0?`${nomeMes(m.a)} fechou ${brl0(m.q)} abaixo de ${minMes(m.b)}`:`${nomeMes(m.a)} fechou ${brl0(-m.q)} acima de ${minMes(m.b)}`;
  if(d.id==='sobrou')return `${m.v} de ${L.v} ${L.v===1?'mês':'meses'}`;if(d.id==='frentes')return `${m.v} de ${L.v} frentes no último mês`;if(d.id==='tesoura'&&L.ok)return `${brl0(m.ano)} de R$ 1.000`;return l0.apply(this,arguments)}}
/* o que está valendo no mês que vem, no fim do recap */
function valendo(ym){if(ym!==somaMes(YM,-1)&&ym!==YM)return '';const alvo=ym===YM?YM:YM,g=cqGot(),n=minMes(alvo),ant=minMes(somaMes(alvo,-1)),r=ritmoDia(),L=[];const falta=(id,i)=>!g[id+':'+i];
 const lv=falta('mesleve',0)?['b',`Feche ${n} R$ 100 mais leve que ${ant}`]:falta('mesleve',1)?['p',`Feche ${n} R$ 300 mais leve que ${ant}`]:falta('mesleve',2)?['o','Três meses seguidos descendo']:null;
 if(lv)L.push([...lv,r==null?'O mês inteiro conta, não só uma parte.':r>1?`Hoje o seu dia a dia tá ${grana(r)} acima do mesmo ponto de ${ant}.`:r<-1?`Hoje o seu dia a dia tá ${grana(-r)} abaixo do mesmo ponto de ${ant}. Segura.`:`Hoje você tá igual a ${ant}.`]);
 const sb=falta('sobrou',0)?['b',`Feche ${n} no azul`,'Um mês em que entra mais do que sai.']:falta('sobrou',1)?['p','Três meses seguidos no azul','Entrando mais do que sai.']:falta('sobrou',2)?['o','Seis meses seguidos no azul','Meio ano entrando mais do que sai.']:null;if(sb)L.push(sb);
 return L.length?titulo('Valendo troféu')+cx(L.map(([t,a,b])=>`<button type="button" class="da-l" data-vpage="conquistas"><img class="rc-tr" src="${trof(t)}" alt=""><span class="da-g"><span class="da-t">${a}</span><span class="da-s">${b}</span></span>${VI('next',17)}</button>`).join(''),'','sobe'):''}

/* ---------- onde ele aparece ---------- */
/* no topo do Extrato, quando é a vez dele */
{const e0=V.extrato;V.extrato=function(){const h=e0(),ym=vez(),y=window.RANO?window.RANO.qual():'';if(S.bank.status!=='ok'||S.bank.fonte==='manual')return h;const m=ym&&meses().includes(ym)?conta(ym):null,l=(y&&anos().includes(y)?linha(`data-rcano="${y}"`,'sparkle',`O seu ${y}`,'O ano inteiro, com som. No fim, um vídeo pra postar'):'')+(m?linha('data-vpage="recap"',y?'calendar':'sparkle',`Recap de ${minMes(ym)}`,`Saíram ${grana(m.sai)}${ym===YM?' até agora':''}. Vem ver onde foi`):'');return l?h.replace('<div class="vseg">',`<div class="da rc-ban">${cx(l,'f')}</div><div class="vseg">`):h}}
/* em Meu perfil */
{const m0=menuSheet;menuSheet=function(){const r=m0.apply(this,arguments);try{const a=V.sb.querySelector('[data-ir="nome"]')||V.sb.querySelector('[data-vpage="plano"].vrow');if(a&&!V.sb.querySelector('[data-vpage="recaps"]'))a.insertAdjacentHTML('afterend',row('data-vpage="recaps"','sparkle','Recaps','O seu mês e o seu ano, com os próximos passos'))}catch(x){console.warn('recaps no perfil',x)}return r}}
/* o recado do Dito: uma vez por mês, depois do que é urgente e antes das assinaturas */
function recado(){const ym=vez();if(!ym||visto(ym)||S.bank.status!=='ok'||S.bank.fonte==='manual'||!S.histOk||!inteiro(ym))return null;const m=conta(ym);if(m.n<8)return null;const n=nomeMes(ym),x=V.hide()?'••••':brl0(m.sai),fe=ym!==YM;
 return ditoNota({lata:[fe?`Seu ${n.toLowerCase()} fechou:`:`Seu ${n.toLowerCase()} tá fechando:`,`saíram ${x}${fe?'':' até agora'}.`,'Vem ver pra onde foi.'],firme:[`${n} em números:`,`saíram ${x}${fe?'':' até agora'}.`,'Bora ver o próximo passo?'],calmo:[`O recap de ${n.toLowerCase()} tá pronto.`,`Saíram ${x}${fe?'':' até agora'}.`,'Quer ver com calma?'],pistola:[`${n} levou ${x}${fe?'':' até agora'}.`,'','Vem ver onde foi parar esse dinheiro.']},{k:'confere',go:'recap',cta:'Ver o recap'})}
/* o que tem prazo, pergunta ou dinheiro que caiu vem antes. O resto espera: o recap tem hora pra aparecer */
const espera=r=>!r||!(r.urg||r.ask||r.fica||r.at==='porque'||/^(vence|entrada)$/.test(r.k||''));
{const c0=ditoRecado;ditoRecado=function(sem){const r=c0.apply(this,arguments);if(sem||!espera(r))return r;return recado()||r}}
if(window.CHEGA)CHEGA('#recap',()=>PG.recap());

/* o olhinho */
{const h0=applyHide;applyHide=function(){h0.apply(this,arguments);if(!sh.classList.contains('on')||!/^(recap|recaps|historia|gerar|recapg:.*)$/.test(P.key||'')||!P.reopen)return;const y=sh.scrollTop;P.replay=true;P.next={title:P.title,key:P.key,reopen:P.reopen};try{P.reopen();sh.scrollTop=y}catch(x){P.replay=false}}}

/* ---------- toques ---------- */
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-rcm],[data-rcg],[data-rcq],[data-rcteto],[data-rcext],[data-rcdel],[data-gerar],[data-rcvid]');if(!t||t.disabled)return;e.preventDefault();e.stopImmediatePropagation();const d=t.dataset;
 if(d.rcm){hap('sel');PG.recap(d.rcm);return}
 if(d.gerar){hap('leve');PG.gerar({y:d.gerar});return}
 if(d.rcvid){hap('leve');if(window.RANO)window.RANO.abre(d.rcvid,{envia:true});return}
 if(d.rcg){hap('leve');PG.recapGrupo(d.rcg,d.ym);return}
 if(d.rcq){hap('leve');PG.recap(d.rcq);return}
 if(d.rcteto){hap('leve');PG.tetoCat(d.rcteto);const i=$('gtTetoV');if(i&&!i.value&&+d.v>0)i.value=(+d.v).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});return}
 if(d.rcext){hap('leve');PG.historiaExt(d.rcext);return}
 if(d.rcdel){if(!d.sure){d.sure=1;t.textContent='Toque de novo pra apagar';hap('leve');return}t.disabled=true;EXT.apagar(d.rcdel).then(()=>{hap('ok');toast('Extrato apagado');setTimeout(()=>V.back(),0)}).catch(()=>{t.disabled=false;toast('Não deu agora, tenta de novo')})}},true);

window.RECAP={espera,tudo,fechados,dupla,ritmoDia,conta,meses,inteiro,par,passos,efeito,fala,grade,ano,falta,vez,visto,vi,anos,trofeus,trof,grupo,GRUPO,desde,lugar,nomeMes,somaMes,suave,reais,lendo,an};
if(window.GWdev)setTimeout(()=>{if(window.GWdev)window.GWdev.recap={abre:y=>PG.recap(y),trof:()=>({leve:tLeve(),sobra:tSobra(),frentes:tFrentes(),cortes:tCortes(),dia:ritmoDia()}),conta,meses,vez,recado,ano:()=>ano(),limpa:()=>{try{localStorage.removeItem(VISTO)}catch(x){}}}},0);
})();
