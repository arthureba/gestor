/* ================= DESATOU · Cuidado: o Pix que se repete e o hábito que a pessoa quer mudar =================
   1. O app percebe, no aparelho, o Pix que se repete pra mesma pessoa (3 dias ou mais em 30, com valor que pesa) e
      pergunta o que é. Nunca diz que é vício: pode ser aluguel, mãe, empréstimo. Uma pergunta por vez, no máximo uma
      por semana, só dentro do app. "Prefiro não dizer" encerra o assunto praquela pessoa.
   2. "Conta pro Dito": o que é, a meta (parar, diminuir ou só acompanhar), por onde o dinheiro sai e, se quiser, o
      motivo nas palavras dela e alguém de confiança.
   3. "Meu cuidado": os dias sem, o que volta pro plano, "Tô com vontade agora", o freio no Pix e ajuda de graça.
   Privacidade: o que a pessoa conta (o que é, o motivo, o contato, o que anotou, quem é cada Pix) fica só neste
   aparelho, trancado (IndexedDB, com uma chave que não sai dele). Não vai pro servidor, pra cópia dos dados, pra
   família, pro painel nem pra IA, e some quando ela sai da conta. No servidor fica settings.cuidado = {v:2, m: a meta,
   em: o dia em que começou, s: sal, h: [código de quem recebe], x: [saídas que "não foram isso"]}, sem nome e sem
   dizer o que é: serve pra contar certo e pro aviso sair neutro (src/alerts.js). O jeito antigo (uma palavra do
   extrato, em settings.cuidado.busca) continua valendo pra quem já usava.
   Regras da casa: sem sermão, sem piada, sem tom pistola, sem confete e sem vermelho; um tropeço não zera o caminho.
   O app não é tratamento, e diz isso. Os telefones vêm da base (saber/fatos.json), que a ronda da semana confere. */

/* sha-256 na hora: a categoria é decidida enquanto a tela desenha, não dá pra esperar o crypto.subtle */
function cdSha(txt){const K=cdSha.K||(cdSha.K=('428a2f9871374491b5c0fbcfe9b5dba53956c25b59f111f1923f82a4ab1c5ed5d807aa9812835b01243185be550c7dc372be5d7480deb1fe9bdc06a7c19bf174e49b69c1efbe47860fc19dc6240ca1cc2de92c6f4a7484aa5cb0a9dc76f988da983e5152a831c66db00327c8bf597fc7c6e00bf3d5a7914706ca63511429296727b70a852e1b21384d2c6dfc53380d13650a7354766a0abb81c2c92e92722c85a2bfe8a1a81a664bc24b8b70c76c51a3d192e819d6990624f40e3585106aa07019a4c1161e376c082748774c34b0bcb5391c0cb34ed8aa4a5b9cca4f682e6ff3748f82ee78a5636f84c878148cc7020890befffaa4506cebbef9a3f7c67178f2').match(/.{8}/g).map(h=>parseInt(h,16)|0));
 const b=new TextEncoder().encode(txt),l=b.length,n=((l+8)>>6)+1,w=new Int32Array(n*16),W=new Int32Array(64),r=(x,k)=>(x>>>k)|(x<<(32-k));
 for(let i=0;i<l;i++)w[i>>2]|=b[i]<<(24-(i&3)*8);w[l>>2]|=128<<(24-(l&3)*8);w[n*16-1]=l*8;
 let H=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
 for(let i=0;i<n;i++){for(let t=0;t<64;t++){if(t<16){W[t]=w[i*16+t];continue}const p=W[t-15],q=W[t-2];W[t]=W[t-16]+(r(p,7)^r(p,18)^(p>>>3))+W[t-7]+(r(q,17)^r(q,19)^(q>>>10))}
  let [a,c,d,e,f,g,h,j]=H;for(let t=0;t<64;t++){const x=(j+(r(f,6)^r(f,11)^r(f,25))+((f&g)^(~f&h))+K[t]+W[t])|0,y=((r(a,2)^r(a,13)^r(a,22))+((a&c)^(a&d)^(c&d)))|0;j=h;h=g;g=f;f=(e+x)|0;e=d;d=c;c=a;a=(x+y)|0}
  H=[H[0]+a,H[1]+c,H[2]+d,H[3]+e,H[4]+f,H[5]+g,H[6]+h,H[7]+j].map(x=>x|0)}
 return H.map(x=>(x>>>0).toString(16).padStart(8,'0')).join('')}
/* quem recebeu, só com as letras do nome. Tem que ser igual à chavePix de src/alerts.js (o teste confere) */
function cdChave(desc){const p=String(desc||'').split('|'),fim=p[p.length-1].trim()||String(desc||'');
 const limpa=x=>nrm(x).replace(/[^A-Z ]+/g,' ').replace(/\b(PIX|TED|DOC|TEF|TRANSF|TRANSFERENCIA|ENVIAD[OA]|ENVIO|RECEBID[OA]|PAGAMENTO|PAGTO|QR ?CODE|QRS?|PELO|PARA|PRA|EFETUAD[OA]|REALIZAD[OA])\b/g,' ').replace(/\s+/g,' ').trim();
 return (fim.split(/\s[-–]\s/).map(limpa).find(x=>x.length>1)||limpa(fim)).slice(0,60)}
const CDK=new Map(),CDH={c:null,m:new Map(),s:new Set()};
const cdK=t=>{const d=String(t&&t.description||'');let k=CDK.get(d);if(k===undefined){k=cdChave(d);if(CDK.size>4000)CDK.clear();CDK.set(d,k)}return k};
const cdNovoJeito=()=>Array.isArray(cuidCfg().h);
const cdOn=()=>{const c=cuidCfg();return !!(c.busca||Array.isArray(c.h))};
// essa pessoa (ou loja) está marcada no cuidado? Compara o código dela com os guardados
function cdMarcada(t){const c=cuidCfg();if(!Array.isArray(c.h)||!c.h.length)return false;if(CDH.c!==c){CDH.c=c;CDH.m=new Map();CDH.s=new Set(c.h)}
 const k=cdK(t);if(!k)return false;let r=CDH.m.get(k);if(r===undefined){r=CDH.s.has(cdSha(c.s+':'+k));CDH.m.set(k,r)}return r}
const cdFora=t=>{const x=cuidCfg().x;return !!(x&&x.length&&x.includes(gtId(t)))};
/* o jeito novo não tem palavra pra procurar: cuidBusca só diz ao resto do app que o cuidado está ligado */
{const b0=cuidBusca;cuidBusca=function(){return b0()||(cdNovoJeito()?'\u0001':'')}}
{const k0=kind;kind=function(t){if(t&&t.type==='OUTFLOW'&&!t.internal&&!CATX.ovr(t)){if(cdMarcada(t)&&!cdFora(t))return 'cuid';const k=k0(t);return k==='cuid'&&cdFora(t)?null:k}return k0(t)}}
/* o aviso dentro do app também é neutro: sem nome, sem valor, sem bronca */
const CD_AV={title:'O Dito deixou um recado',msg:'É sobre o que a gente combinou. Abre quando der.'};
{const t0=txAlert;txAlert=function(t){const a=t0(t);if(!a)return a;if(a.cat==='cuid')return {kind:'out',cat:'cuid',...CD_AV};
 if(a.kind==='in'&&cdMarcada(t))return {...a,msg:inMsg(val(t),''),quieto:true};return a}}
{const s0=saveAlert;saveAlert=function(id,data){if(data&&(data.cat==='cuid'||data.quieto)){const {desc,quieto,...r}=data;if(r.cat==='cuid')delete r.amount;return s0(id,r)}return s0(id,data)}}
/* troféus do cuidado: sem ninguém marcado o banco não tem o que contar, então não dá troféu de graça; e o que a pessoa
   anotou neste aparelho também vale nos dias firmes */
{const q=id=>CQD.find(x=>x.id===id),segue=()=>{const c=cuidCfg();return !!(c.busca||(c.h||[]).length)},f=q('firme'),l=q('limite');
 if(f){const m0=f.m;f.m=c=>{const r=segue()?m0(c):null;if(r&&window.CUIDADO){const s=CUIDADO.sem();if(s!=null&&s<r.v)r.v=s}return r}}
 if(l){const m0=l.m;l.m=c=>segue()?m0(c):null;const d0=l.L[0].d;l.L[0].d=()=>capOf('cuid')?d0():'Fechou um mês inteiro sem '+cuidDesc()+'.'}}
/* a conversa sabe da meta e dos dias, nunca do que se trata; o nome de quem recebe não sai do aparelho */
{const sn0=snapshot;snapshot=function(){const o=sn0();try{const r=window.CUIDADO&&CUIDADO.resumo();if(r)o.meu_cuidado={...r,regra:'Assunto sensível e só da pessoa. Só fale se ela falar primeiro, com apoio e sem sermão. A página dela fica em Meu perfil › Meu cuidado.'}}catch(x){}return o}}
{const f=TOOLS.find(x=>x.name==='ler_transacoes');if(f){const e0=f.execute;f.execute=async a=>{const r=await e0(a);if(r&&Array.isArray(r.itens))for(const i of r.itens)if(i.categoria==='cuid')i.desc='gasto em cuidado (o nome fica só com a pessoa)';return r}}}

(function(){const V=window.VIO,GW=window.claude&&claude.web;if(!V)return;
const {VI,B,panel,head,row,icon,V_page,PG,hap,cash,P,eyeBtn,calm,txName,dayLong,diaMes,MESL}=V,DIA=864e5;
VI('home');{const l=d=>`<path d="${d}"/>`,b=(d,a=.24)=>`<path d="${d}" fill="currentColor" fill-opacity="${a}"/>`,p=(x,y)=>`<circle cx="${x}" cy="${y}" r="1.15" stroke="none" fill="currentColor"/>`;
Object.assign(VI.s,{
 copo:b('M5.2 3.4h13.6l-1.44 14.7c-.2 1.9-1.1 2.7-2.96 2.7H9.6c-1.86 0-2.76-.8-2.96-2.7Z',.12)+l('M5.2 3.4h13.6l-1.44 14.7c-.2 1.9-1.1 2.7-2.96 2.7H9.6c-1.86 0-2.76-.8-2.96-2.7Z')+b('M6 10.2q3 1.5 6 0t6 0l-.8 7.7c-.18 1.7-.95 2.3-2.6 2.3H9.4c-1.65 0-2.42-.6-2.6-2.3Z',.3),
 dado:b('M8 3.2h8c3.4 0 4.8 1.4 4.8 4.8v8c0 3.4-1.4 4.8-4.8 4.8H8c-3.4 0-4.8-1.4-4.8-4.8V8c0-3.4 1.4-4.8 4.8-4.8Z')+p(8.1,8.1)+p(15.9,8.1)+p(12,12)+p(8.1,15.9)+p(15.9,15.9),
 capsula:'<g transform="rotate(-45 12 12)">'+b('M6.9 7.7h10.2a4.3 4.3 0 0 1 0 8.6H6.9a4.3 4.3 0 0 1 0-8.6Z',.12)+b('M12 7.7h5.1a4.3 4.3 0 0 1 0 8.6H12Z',.34)+'</g>',
 cigarro:b('M2.4 15h12.8v3.9H3.6q-1.2 0-1.2-1.2Z')+l('M18.3 15v3.9M21.4 15v3.9M18.3 12c0-2.7-2.9-1.9-2.9-4.5 0-1.5 1.1-1.7 1.1-3.4M21.4 12c0-3.4-2.3-3.1-2.3-5.6'),
 fone:b('M7 3.3l1.7 3.5q.6 1.3-.4 2.3l-1 1a13.5 13.5 0 0 0 6.6 6.6l1-1q1-1 2.3-.4l3.5 1.7q1.1.6.8 1.8-.8 2.6-3.6 2.6C10.6 21.4 2.6 13.4 2.6 6.1q0-2.8 2.6-3.6 1.2-.3 1.8.8Z'),
 mala:b('M5.6 7.6h12.8q3 0 3 3v6.9q0 3-3 3H5.6q-3 0-3-3v-6.9q0-3 3-3Z')+l('M8.4 7.6V6.2q0-2.5 2.5-2.5h2.2q2.5 0 2.5 2.5v1.4M2.8 12.7q9.2 3.6 18.4 0'),
 onda:l('M2.4 13.6c2.3 0 2.3-4.6 4.8-4.6s2.4 7 4.8 7 2.5-9 4.9-9 2.3 5 4.7 5'),
 pino:b('M12 21.6c-4.7-4.3-7.2-7.9-7.2-11.3a7.2 7.2 0 0 1 14.4 0c0 3.4-2.5 7-7.2 11.3Z')+'<circle cx="12" cy="10.2" r="2.6"/>'})}

/* ---------- o que fica só neste aparelho ---------- */
const VAZIO=()=>({v:1,em:TODAY,tipo:'',pq:'',cn:'',ct:'',fora:[],vont:[],quem:{},perg:{},ult:0,foi:[],ob:0,obn:0,casa:true});
const L={d:null,k:null,id:'',novo:true,fila:Promise.resolve()};
const conta=()=>{const t=GW&&GW.token&&GW.token();return t?cdSha('desatou-cuidado:'+t).slice(0,24):''};
const base=()=>new Promise((ok,no)=>{const r=indexedDB.open('desatou-cuidado',1);r.onupgradeneeded=()=>r.result.createObjectStore('c');r.onerror=()=>no(r.error);r.onblocked=()=>no(new Error('ocupado'));
 r.onsuccess=()=>{const b=r.result;b.onversionchange=()=>b.close();ok(b)}});
async function loja(modo,f){const b=await base();try{return await new Promise((ok,no)=>{const t=b.transaction('c',modo),q=f(t.objectStore('c'));t.oncomplete=()=>ok(q?q.result:undefined);t.onerror=t.onabort=()=>no(t.error||new Error('não gravou'))})}finally{b.close()}}
async function abre(){const id=conta();if(!id||(L.id===id&&L.d))return;L.id=id;let d=null;
 try{const ks=(await loja('readonly',s=>s.getAllKeys()))||[],outras=ks.filter(k=>!String(k).endsWith(id));
  if(outras.length)await loja('readwrite',s=>{outras.forEach(k=>s.delete(k))}); // sobra de outra conta que passou por aqui
  L.k=(await loja('readonly',s=>s.get('k:'+id)))||null;const e=await loja('readonly',s=>s.get('d:'+id));
  if(L.k&&e)d=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:e.iv},L.k,e.ct)))}
 catch(x){console.warn('cuidado: não abriu neste aparelho')}
 L.novo=!d;L.d={...VAZIO(),...(d||{})};desenha()}
function guarda(p){const d=Object.assign(L.d||(L.d=VAZIO()),p||{});d.fora=d.fora.slice(-200);d.vont=d.vont.slice(-200);d.foi=d.foi.slice(-300);L.novo=false;const txt=JSON.stringify(d);
 const vai=L.fila.then(async()=>{if(!L.id)L.id=conta();
  if(!L.k){L.k=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);await loja('readwrite',s=>s.put(L.k,'k:'+L.id))}
  const iv=crypto.getRandomValues(new Uint8Array(12)),ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},L.k,new TextEncoder().encode(txt));await loja('readwrite',s=>s.put({iv,ct},'d:'+L.id))});
 L.fila=vai.catch(()=>{});return vai}
const calado=p=>p.catch(()=>{});
/* o que vai pros dados da conta */
async function poe(patch){if(!root||!S.settingsFresh)throw new Error('Ainda carregando. Tenta em instantes.');await root.update(patch);S.settings={...(S.settings||{}),...patch}}

/* ---------- as saídas ---------- */
const dia=t=>String(t.date||t.transacted_at||'').slice(0,10);
const menos=n=>{const d=pd(TODAY);d.setDate(d.getDate()-n);return ymd(d)};
const dif=(a,b)=>Math.round((pd(a)-pd(b))/DIA);
const plural=(n,a,b)=>n+' '+(n===1?a:b);
function todas(){const m=new Map();for(const t of [...(S.txHist||[]),...(S.txPrev||[]),...(S.tx||[])]){const id=gtId(t);if(id)m.set(id,t)}return [...m.values()]}
const ehTransf=t=>t.type==='OUTFLOW'&&!t.internal&&!t.manual&&t.account_type!=='CREDIT'&&(t.category==='Transfers'||/\bPIX\b|\bTED\b|\bDOC\b|TRANSF/.test(nrm(t.description)));
function junta(l){const g={};for(const t of l){const k=cdK(t);if(k.length<3)continue;const x=g[k]||(g[k]={k,nome:txName(t),tx:[],v:0,dias:new Set()});x.tx.push(t);x.v+=val(t);x.dias.add(dia(t))}
 for(const x of Object.values(g))x.tx.sort((a,b)=>dia(b).localeCompare(dia(a)));return Object.values(g)}
const de30=()=>{const de=menos(30);return todas().filter(t=>dia(t)>de&&dia(t)<=TODAY&&ehTransf(t)&&!isDep(t))};
/* já dá pra saber o que é? Aí não pergunta */
function conhecido(x){const t=x.tx[0],p=sett().perfil||{},eu=nrm(p.nome).replace(/[^A-Z ]+/g,' ').replace(/\s+/g,' ').trim();
 if((sett().meusPix||[]).includes(x.k)||(eu.includes(' ')&&(x.k===eu||x.k.startsWith(eu+' '))))return true;
 if(x.tx.some(y=>CATX.ovr(y)||kind(y)))return true;
 if(['ess','fora','cuid'].includes(V.gastoTipo(t)))return true;
 if(debtFor(t))return true;
 const ws=x.k.split(' ').filter(w=>w.length>=4);return (S.agenda||[]).some(a=>{const q=nrm(a.title).split(/[^A-Z]+/);return ws.some(w=>q.includes(w))})}
/* o Pix que se repete: 3 dias ou mais em 30, com soma que pesa pra renda da pessoa (valor igual pesa mais cedo) */
function acha(){const renda=+((sett().perfil||{}).renda)||0,out=[];
 for(const x of junta(de30())){if(x.dias.size<3)continue;const c={};for(const t of x.tx){const v=Math.round(val(t)*100);c[v]=(c[v]||0)+1}
  let piso=renda>0?Math.max(150,Math.min(500,renda*.05)):200;if(Math.max(...Object.values(c))>=3)piso=Math.max(100,piso*.6);
  if(x.v>=piso&&!conhecido(x))out.push(x)}
 return out.sort((a,b)=>b.v-a.v)}
/* qual pergunta mostrar agora: uma por vez, uma por semana; "agora não" espera 14 dias e, na segunda, encerra */
function pergunta(){const d=L.d,p=sett().perfil,ag=Date.now();if(!d||!p||S.bank.status!=='ok'||!S.txOk||!S.prevOk)return null;if(+p.at&&ag-p.at<DIA)return null;
 for(const [k,r] of Object.entries(d.perg))if(r.v&&ag-r.v>5*DIA){d.perg[k]={n:(r.n||0)+1,ate:ag+14*DIA};calado(guarda())} // apareceu 5 dias e ninguém tocou
 const l=acha().filter(x=>{const r=d.perg[x.k];return !d.quem[x.k]&&!(r&&((r.n||0)>=2||(r.ate||0)>ag))}),na=l.find(x=>(d.perg[x.k]||{}).v);
 if(na)return na;return ag-(d.ult||0)<7*DIA?null:l[0]||null}
/* o que a pessoa já sabe que é: do banco e o que ela anotou aqui */
function vezes(){const out=[];for(const t of todas())if(t.type==='OUTFLOW'&&kind(t)==='cuid')out.push({id:gtId(t),d:dia(t),v:val(t),nome:txName(t),t});
 for(const f of (L.d||{}).fora||[])out.push({id:f.id,d:f.d,v:+f.v||0,nome:'Anotado por você',fora:true});return out.filter(x=>x.d&&x.d<=TODAY).sort((a,b)=>b.d.localeCompare(a.d))}
const metaDe=()=>{const c=cuidCfg();return c.m||((+sett().budgets.cuid||0)>0?'diminuir':'parar')},limite=()=>+sett().budgets.cuid||0;
function estado(){const l=vezes(),c=cuidCfg(),ult=l[0]?l[0].d:null,em=c.em||(L.d||{}).em||TODAY,dd=ult?dif(TODAY,ult):null,de=menos(29),set=new Set(l.filter(x=>x.d>=de).map(x=>x.d));
 const ini=c.busca||(c.h||[]).length?todas().reduce((a,t)=>dia(t)&&dia(t)<a?dia(t):a,em):em,dias=Array.from({length:30},(_,i)=>{const x=menos(29-i);return {d:x,foi:set.has(x),sei:x>=ini||set.has(x)}}),sei=dias.filter(x=>x.sei).length;
 const mes=l.filter(x=>x.d.slice(0,7)===YM);
 // dias inteiros sem: o de hoje ainda não acabou (igual aos troféus)
 return {l,ult,dd,em,sem:dd==null?Math.max(0,dif(TODAY,em)):Math.max(0,dd-1),dias,sei,livres:sei-set.size,mes:mes.reduce((a,x)=>a+x.v,0),mesDias:new Set(mes.map(x=>x.d)).size,m:metaDe(),lim:limite()}}
/* quanto esse gasto leva por mês: a média dos últimos 90 dias (ou do que o banco mostrou) */
function porMes(){const ts=todas().map(dia).filter(Boolean).sort(),n=ts.length?Math.min(90,Math.max(30,dif(TODAY,ts[0]))):30,de=menos(n);return vezes().filter(x=>x.d>de).reduce((a,x)=>a+x.v,0)/(n/30)}
const r10=n=>Math.round(n/10)*10;

/* ---------- peças ---------- */
const cara=(id,sz)=>`<span class="vface cd-cara" aria-hidden="true" style="--head:${sz||78}px"><img src="/dito/m/${id}.webp" alt="" decoding="async" draggable="false"></span>`;
const topo=(id,h,p)=>`<div class="cd-top"><h1 class="vt">${h}</h1>${cara(id,86)}${p?`<p class="vlead">${p}</p>`:''}</div>`;
const segredo=t=>`<p class="cd-seg">${VI('lock',17)}<span>${t}</span></p>`;
const cuida=t=>t?`<div class="cd-med">${VI('info',19)}<p>${t}</p></div>`:'';
const liga=(href,ic,t,s,col)=>`<a class="vrow cd-a" href="${href}"${/^https/.test(href)?' target="_blank" rel="noopener noreferrer"':''}>${icon(ic,col)}<span class="info"><strong>${t}</strong><small>${s}</small></span>${VI('next',16)}</a>`;
const escolha=(at,on,t,s)=>B(`${at} aria-pressed="${on}"`,`<span class="vbar"><strong>${t}</strong><span class="vradio">${on?VI('check',15):''}</span></span>${s?`<small>${s}</small>`:''}`,'vopt'+(on?' picked':''));
const so09=x=>String(x||'').replace(/\D/g,''),fato=id=>{try{const f=SABER.fato(id,TODAY);return f&&f.situacao==='vigente'?{...f,tel:so09(f.tel),whats:so09(f.whats)}:{}}catch(e){return {}}};
const TIPOS=[['bebida','Bebida','copo'],['apostas','Apostas','dado'],['droga','Droga','capsula'],['cigarro','Cigarro ou vape','cigarro'],['compras','Compras por impulso','bag'],['outro','Outra coisa','help'],['nd','Prefiro não dizer','lock']];
const METAS=[['parar','Parar','Zero, um dia de cada vez.'],['diminuir','Diminuir','Um limite por mês, do seu jeito.'],['olhar','Só acompanhar','Ver quanto é, sem meta. Já é um passo.']];
const tipoDe=k=>TIPOS.find(x=>x[0]===k)||null;
const medo=(tipo,m)=>m!=='parar'?'':tipo==='bebida'?'Se você bebe todo dia, não pare de uma vez por conta própria: o corpo pode reagir com tremor, confusão e até convulsão. O CAPS AD ou um médico te ajuda a parar com segurança.':tipo==='droga'?'Se tem calmante, remédio ou bebida no meio, não pare de uma vez por conta própria. Fala antes com o CAPS AD ou com um médico.':'';
const fone=t=>{let n=String(t||'').replace(/\D/g,'').replace(/^0+/,'');if(n.length>=12&&n.startsWith('55'))n=n.slice(2);return n.length===10||n.length===11?n:''};
const quem=()=>esc((L.d||{}).cn||'alguém de confiança');
function contatos(){const n=fone((L.d||{}).ct);return n?liga('tel:+55'+n,'fone','Ligar pra '+quem(),'Quem você escolheu pra essa hora','var(--v-mint)'):''}
function contato2(){const d=L.d||{},n=fone(d.ct);return n?`<div class="${n.length===11?'cd-b2':''} cd-ct"><a class="vbtn s" href="tel:+55${n}">${VI('fone',20)}<span>${d.cn?'Ligar<i> pra '+esc(d.cn.split(/\s+/)[0])+'</i>':'Ligar agora'}</span></a>${n.length===11?`<a class="vbtn s" href="https://wa.me/55${n}" target="_blank" rel="noopener noreferrer">${VI('chat',20)}<span>Mensagem</span></a>`:''}</div>`:''}
const cvv=()=>liga('tel:188','heart','CVV · 188','Pra conversar, 24 horas, de graça','#ffb3c7');
const F={de:'',tipo:'',m:'',lim:0,ks:new Set(),pq:'',cn:'',ct:'',busca:'',dia:'hoje',on:TODAY,ed:false};
const zeraF=()=>Object.assign(F,{de:'',tipo:'',m:'',lim:0,ks:new Set(),pq:'',cn:'',ct:'',busca:'',ed:false});
const doMapa=()=>{const d=L.d||VAZIO();Object.assign(F,{tipo:d.tipo||'',m:metaDe(),lim:limite(),pq:d.pq||'',cn:d.cn||'',ct:d.ct||''})};
// sai da pilha de páginas o caminho que já acabou: "voltar" não pode cair num formulário salvo
const limpaPilha=()=>{P.stack=P.stack.filter(e=>!/^cd(conta|meta|onde|hora|pix:|vf?$|n:|mais)/.test(String(e.key||'')))};
const erro=(id,t)=>{const e=document.getElementById(id);if(e)e.textContent=t;hap('warn')};

/* ---------- a pergunta ---------- */
const OPC=[['casa','home','Aluguel ou casa','Entra em Casa e contas','#8fd3ff'],['familia','user','Família ou amigo','Ajuda, presente, conta dividida','#9eafff'],['trabalho','mala','Trabalho ou serviço','Faxina, aula, freela','#f7aa81'],['divida','knot','Dívida ou empréstimo','Eu ponho no seu plano','var(--v-act)'],['eu','arrows','Eu mesmo, em outra conta','Para de contar como gasto','#a9a3b8'],['habito','heart','Um hábito que eu quero mudar','A gente cuida disso junto, sem sermão','#ffb3c7'],['nd','lock','Prefiro não dizer','Tudo bem. Não pergunto mais','#a9a3b8']];
const pessoa=k=>junta(todas().filter(t=>ehTransf(t)&&cdK(t)===k&&dia(t)>menos(30)))[0]||null;
PG.cdPix=function(k){const x=pessoa(k);if(!x){closeSheet();return}
 V_page('cdpix:'+k,'Só entre nós',`${topo('02-escuta','O que é esse Pix?','Não tem resposta errada. É só pra eu entender pra onde vai o seu dinheiro.')}
 <div class="vpanel cd-quem"><div class="vrow vinfo">${icon('arrows','#c5adff')}<span class="info"><strong>${esc(x.nome)}</strong><small>${plural(x.tx.length,'vez','vezes')} em 30 dias</small></span><span class="val">${cash(x.v)}</span></div>
 <div class="cd-fitas" aria-label="As últimas">${x.tx.slice(0,3).reverse().map(t=>`<span><small>${diaMes(dia(t))}</small><b>${cash(val(t),true)}</b></span>`).join('')}</div></div>
 <div class="cd-op">${panel(OPC.map(([r,ic,t,s,col])=>row(`data-cdr="${r}" data-cdk="${esc(k)}"`,ic,t,s,'',col,r==='habito'||r==='divida')).join(''))}</div>
 ${segredo('Isso não aparece em notificação nem pra família.')}`,{reopen:()=>PG.cdPix(k),right:eyeBtn()})};
async function responde(k,r){const x=pessoa(k);if(!x)return;hap('sel');
 if(r==='habito'){zeraF();F.de='pix';F.ks=new Set([k]);PG.cdConta();return}
 const d=L.d;delete d.perg[k];await calado(guarda({quem:{...d.quem,[k]:{r,at:Date.now()}},ult:Date.now()}));
 try{if(r==='casa')await poe({catLoja:{...((S.settings||{}).catLoja||{}),[gtLoja(x.tx[0])]:'casa'}});
  if(r==='eu')await poe({meusPix:[...new Set([...(sett().meusPix||[]),k])].slice(-20)})}catch(e){toast('Não salvou agora. Tenta de novo.');return}
 if(r==='divida'){debtEdit();limpaPilha();setTimeout(()=>{const n=document.getElementById('dfName');if(n&&!n.value)n.value=x.nome},60);renderAll();return}
 closeSheet();toast({casa:'Certo. Agora é Casa e contas',eu:'Certo. Não conta mais como gasto'}[r]||'Fechou. Não pergunto mais');renderAll()}

/* ---------- conta pro Dito ---------- */
PG.cdConta=function(){V_page('cdconta',F.ed?'O que é':'Conta pro Dito',`${topo('02-escuta','O que você quer mudar?',F.ed?'':'Um hábito que leva o seu dinheiro. Pode falar: aqui não tem sermão.')}
 <div class="cd-tipos" role="group" aria-label="O que é">${TIPOS.map(([k,t,ic])=>B(`data-cdt="${k}" aria-pressed="${F.tipo===k}"`,`${VI(ic,27)}<span>${t}</span>`,'cd-tipo'+(F.tipo===k?' on':'')+(k==='nd'?' w':''))).join('')}</div>
 ${segredo('Fica só neste aparelho. Não vai pro servidor, pra família nem pra IA.')}`,{reopen:PG.cdConta})};
const somaF=()=>{const de=menos(30),l=(F.ks.size?todas().filter(t=>t.type==='OUTFLOW'&&!t.internal&&F.ks.has(cdK(t))).map(t=>({d:dia(t),v:val(t)})):cdOn()?vezes():[]).filter(x=>x.d>de);return {n:l.length,v:l.reduce((a,x)=>a+x.v,0)}};
PG.cdMeta=function(){const g=somaF(),su=g.v>0?Math.max(10,r10(g.v/2)):0;
 V_page('cdmeta',F.ed?'A meta':'Conta pro Dito',`<h1 class="vt">O que você quer?</h1><p class="vlead">${g.v>0?`Foram ${cash(g.v,true)} em 30 dias, em ${plural(g.n,'vez','vezes')}.`:'Dá pra trocar depois, quando quiser.'}</p>
 <div class="vvoices">${METAS.map(([k,t,s])=>escolha(`data-cdm="${k}"`,F.m===k,t,s)).join('')}</div>
 ${F.m==='diminuir'?`<label class="vfield">Limite por mês<input class="vin" id="cdLim" inputmode="decimal" autocomplete="off" placeholder="${su?'Ex.: '+esc(su.toLocaleString('pt-BR')):'R$ 0'}" value="${F.lim?esc(F.lim.toLocaleString('pt-BR')):''}"></label>`:''}
 ${cuida(medo(F.tipo,F.m))}<p class="verr" id="cdErr" role="alert"></p>
 <div class="vbottom">${B('data-cdok="meta"'+(F.m?'':' disabled'),F.ed?'Salvar':'Continuar','vbtn p')}</div>`,{reopen:PG.cdMeta,right:eyeBtn()})};
/* por onde sai: quem já recebeu nos últimos meses, os que se repetem primeiro */
function recebem(){return junta(todas().filter(t=>t.type==='OUTFLOW'&&!t.internal&&!t.manual&&!isDep(t)&&!['ess','fora',F.ed?'cuid':''].includes(V.gastoTipo(t)))).sort((a,b)=>(b.dias.size>=3)-(a.dias.size>=3)||b.v-a.v)}
const linhaRec=x=>{const on=F.ks.has(x.k);return B(`data-cdp="${esc(x.k)}" aria-pressed="${on}"`,`<span class="info"><strong>${esc(x.nome)}</strong><small>${plural(x.tx.length,'vez','vezes')} · ${cash(x.v,true)}</small></span><span class="vradio">${on?VI('check',15):''}</span>`,'vrow cd-rec'+(on?' on':''))};
function listaRec(){const q=nrm(F.busca).trim(),all=recebem(),l=q?all.filter(x=>nrm(x.nome).includes(q)||x.k.includes(q)):all.filter((x,i)=>i<8||F.ks.has(x.k));
 return l.length?panel(l.slice(0,40).map(linhaRec).join('')):`<div class="vnotice"><p style="margin:0">${q?'Não achei ninguém com esse nome no extrato.':S.bank.status==='ok'?'Ainda não vi saída pra marcar.':'Sem o banco conectado, eu ainda não vejo quem recebe.'}</p></div>`}
const okOnde=()=>F.ed?(F.ks.size?`Marcar ${F.ks.size}`:'Marcar'):F.ks.size?'Continuar':'Não passa pelo banco';
PG.cdOnde=function(){const c=cuidCfg(),n=recebem().length;
 const ja=F.ed?junta(todas().filter(t=>t.type==='OUTFLOW'&&!t.internal&&kind(t)==='cuid')):[];
 V_page('cdonde',F.ed?'Quem recebe':'Conta pro Dito',`<h1 class="vt">Por onde esse dinheiro sai?</h1><p class="vlead">Marca quem recebe. Eu conto isso separado, e o aviso no celular chega sem nome e sem valor.</p>
 ${F.ed&&(ja.length||c.busca||(c.h||[]).length)?`${head('Marcados')}${panel((c.busca?`<div class="vrow vinfo"><span class="info"><strong>Tudo que tem “${esc(c.busca)}”</strong><small>Do jeito antigo: a palavra fica nos seus dados</small></span>${ja.length?B('data-cdlegado','Esconder','vlink'):''}</div>`:'')+(c.busca?'':ja.map(x=>`<div class="vrow vinfo"><span class="info"><strong>${esc(x.nome)}</strong><small>${plural(x.tx.length,'vez','vezes')} · ${cash(x.v,true)}</small></span>${B(`data-cdtira="${esc(x.k)}"`,'Tirar','vlink')}</div>`).join('')))}${!c.busca&&(c.h||[]).length>ja.length?`<p class="vfine" style="margin:10px 2px 0">${plural(c.h.length-ja.length,'outro marcado não aparece','outros marcados não aparecem')} no extrato destes meses.</p>`:''}${head('Marcar mais alguém')}`:''}
 ${n>8?`<label class="vfield cd-bu"><span class="vh">Procurar</span><input class="vin" id="cdBusca" type="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Procurar pelo nome" value="${esc(F.busca)}"></label>`:''}
 <div class="cd-lista" id="cdLista">${listaRec()}</div><p class="verr" id="cdErr" role="alert"></p>
 <div class="vbottom">${B('data-cdok="onde" id="cdOndeOk"'+(F.ed&&!F.ks.size?' disabled':''),okOnde(),'vbtn '+(F.ed||F.ks.size?'p':'s'))}</div>`,{reopen:PG.cdOnde,right:eyeBtn()})};
PG.cdHora=function(){const t=tipoDe(F.tipo);V_page('cdhora',F.ed?'O que eu contei':'Conta pro Dito',`<h1 class="vt">Pra hora da vontade</h1><p class="vlead">Quando ela vier, eu te mostro isto aqui.</p>
 ${F.ed?`<div style="margin-top:18px">${panel(row('data-cdedt','heart',t?t[1]:'Não contei o que é','Toque pra trocar','','#ffb3c7'))}</div>`:''}
 <label class="vfield">Por que você quer mudar?<textarea class="vin cd-pq0" id="cdPq" rows="4" maxlength="400" placeholder="Escreve como se fosse pra um amigo">${esc(F.pq)}</textarea></label>
 <div class="vfield">Alguém de confiança<input class="vin" id="cdCn" maxlength="40" autocomplete="off" placeholder="Nome" aria-label="Nome de alguém de confiança" value="${esc(F.cn)}"><input class="vin" id="cdCt" type="tel" inputmode="tel" maxlength="20" autocomplete="off" placeholder="Telefone com DDD" aria-label="Telefone de alguém de confiança" value="${esc(F.ct)}"></div>
 <p class="vfine" style="margin:9px 2px 0">Eu não aviso ninguém. É só pra você ligar com um toque.</p><p class="verr" id="cdErr" role="alert"></p>
 ${segredo('Fica só neste aparelho. Não vai pro servidor, pra família nem pra IA.')}
 <div class="vbottom">${B('data-cdok="hora"','Guardar','vbtn p')}${F.ed?'':B('data-cdok="pula"','Pular isso','vbtn s')}</div>`,{reopen:PG.cdHora})};
const leHora=()=>{const g=i=>(document.getElementById(i)||{}).value;if(g('cdPq')!=null){F.pq=String(g('cdPq')).trim();F.cn=String(g('cdCn')).trim();F.ct=String(g('cdCt')).trim()}};
/* os avisos antigos dessas saídas tinham nome e valor: viram o recado neutro */
function neutraliza(){const ids=new Set(vezes().filter(x=>x.t).map(x=>x.id));for(const a of S.alerts||[])if(ids.has(a.id)&&(a.cat!=='cuid'||a.desc))calado(Promise.resolve(saveAlert(a.id,{kind:'out',cat:'cuid',...CD_AV,at:a.at||Date.now(),read:true,by:'app',createdAt:a.createdAt||Date.now()})))}
const sal=()=>[...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,'0')).join('');
/* o que vai pros dados da conta quando entra ou sai alguém: só o código */
function patchPoe(ks,ex){const c=cuidCfg(),s=c.s||sal(),h=new Set(Array.isArray(c.h)?c.h:[]);for(const k of ks)h.add(cdSha(s+':'+k));
 const lj={...((S.settings||{}).catLoja||{})};let mexeu=false;for(const n of Object.keys(lj))if(ks.includes(cdChave(n))){delete lj[n];mexeu=true}
 return {cuidado:{v:2,nome:'Cuidado',desc:'esse gasto',m:metaDe(),em:c.em||TODAY,s,h:[...h].slice(-60),x:(c.x||[]).slice(-200),...(c.busca&&!ks.length?{busca:c.busca}:{}),...(ex||{})},...(mexeu?{catLoja:lj}:{})}}
function patchTira(k){const c=cuidCfg();if(!Array.isArray(c.h))return {};const x=cdSha(c.s+':'+k);return c.h.includes(x)?{cuidado:{...c,h:c.h.filter(y=>y!==x)}}:{}}
async function salva(){await guarda({tipo:F.tipo,pq:F.pq,cn:F.cn,ct:F.ct});
 const m=F.m||'parar';await poe({...patchPoe([...F.ks],{m}),budgets:{...sett().budgets,cuid:m==='diminuir'?F.lim:0}});
 const d=L.d,quem={...d.quem},perg={...d.perg};for(const k of F.ks){quem[k]={r:'habito',at:Date.now()};delete perg[k]}
 await calado(guarda({quem,perg,foi:[...new Set([...d.foi,...vezes().filter(x=>x.t).map(x=>x.id)])],...(F.de==='pix'?{ult:Date.now()}:{}),obn:9}));neutraliza()}

/* ---------- meu cuidado ---------- */
function efeito(v){const mes=m=>{const d=new Date(NOW.getFullYear(),NOW.getMonth()+m-1,1);return MESL[d.getMonth()].toLowerCase()+' de '+d.getFullYear()};
 try{const a=PLANO.simula(),b=PLANO.simula({mais:v});
  if(a.tot>.5&&b.livre&&(!a.livre||b.livre<a.livre))return a.livre?`Indo pro plano, as dívidas acabam em ${mes(b.livre)}: ${plural(a.livre-b.livre,'mês','meses')} antes.`:`Indo pro plano, as dívidas acabam em ${mes(b.livre)}. Do jeito de hoje, passa de 5 anos.`;
  const s=(PLANO.base()||{}).sonho;if(s&&b.sonMes&&(!a.sonMes||b.sonMes<a.sonMes))return `Indo pro sonho, “${esc(s.name)}” chega em ${mes(b.sonMes)}${a.sonMes?', '+plural(a.sonMes-b.sonMes,'mês','meses')+' antes':''}.`}catch(e){}
 return `Em um ano, são ${cash(v*12,true)}.`}
function placar(e){const sei=e.sei<2?'Começou hoje. Cada bolinha é um dia.':`${e.livres} dos últimos ${e.sei} dias sem`,pt=`<div class="cd-dias" role="img" aria-label="${sei}">${e.dias.map(x=>`<i class="${x.foi?'foi':x.sei?'ok':''}${x.d===TODAY?' hj':''}"></i>`).join('')}</div><p class="vfine cd-leg">${sei}</p>`;
 if(e.m==='parar'){const t=e.dd===0?['Hoje teve.','Acontece. Um dia não apaga os outros.']:e.dd===1?['Primeiro dia.','O último foi ontem. Hoje já conta.']:null;
  return `<div class="cd-pl">${cara(e.dd===0?'13-acolhimento':e.sem>=7?'14-orgulho':'18-companhia',84)}<div>${t?`<strong class="cd-n t">${t[0]}</strong><span>${t[1]}</span>`:e.sem===0?'<strong class="cd-n t">Começou hoje.</strong><span>Um dia de cada vez.</span>':`<strong class="cd-n">${e.sem}</strong><span>${e.sem===1?'dia inteiro sem':'dias inteiros sem'}</span>`}</div></div>${pt}`}
 const nm=MESL[NOW.getMonth()].toLowerCase(),lim=e.m==='diminuir'&&e.lim,over=lim&&e.mes>e.lim+.004;
 return `<div class="cd-pl">${cara(over?'13-acolhimento':'18-companhia',84)}<div><strong class="cd-n m">${cash(e.mes,true)}</strong><span>${lim?`de ${cash(e.lim,true)} em ${nm}`:e.mesDias?`em ${nm}, em ${plural(e.mesDias,'dia','dias')}`:`em ${nm}`}</span></div></div>
 ${lim?`<div class="cd-tr">${V.track(e.mes/e.lim*100)}<p class="vfine">${over?`Passou ${cash(e.mes-e.lim,true)} do limite que você pôs. Sem bronca: dá pra segurar daqui pra frente.`:`Ainda cabem ${cash(e.lim-e.mes,true)} no limite que você pôs.`}</p></div>`:''}${pt}`}
function hub(){const d=L.d||VAZIO(),e=estado(),pm=porMes(),v=r10(e.m==='diminuir'?Math.max(0,pm-e.lim):pm),tr=GW&&GW.trava?GW.trava.status():null,c=cuidCfg(),n=Array.isArray(c.h)?c.h.length:c.busca?1:0,tp=tipoDe(d.tipo);
 V_page('cuid','Meu cuidado',`${placar(e)}
 <div class="cd-ja">${B('data-cdv',VI('onda',21)+'Tô com vontade agora','vbtn p')}</div>
 ${panel(contatos()+row('data-cdajuda','heart','Ajuda de verdade, de graça','Gente que entende disso, perto de você ou por telefone','','#ffb3c7'),'cd-aj')}
 ${v>=20?`${head(e.m==='olhar'?'Quanto isso leva':'O que volta pra você')}<div class="vcard cd-volta"><strong>${cash(v,true)}<small>por mês</small></strong><p>${efeito(v)}</p></div>`:''}
 ${head('As últimas vezes',e.l.length>3?'data-vpage="cdTodas"':'','Ver todas')}${panel(e.l.slice(0,3).map(linhaVez).join('')+row('data-cdmais','plus','Aconteceu e não passou pelo banco','Dinheiro vivo, conta de outra pessoa'))}
 ${head('Do nosso jeito')}${panel(row('data-cded="meta"','target','A meta',e.m==='diminuir'&&e.lim?'Até '+cash(e.lim,true)+' por mês':'',(METAS.find(m=>m[0]===e.m)||METAS[0])[1])+row('data-cded="onde"','user','Quem recebe',n?plural(n,'marcado','marcados'):'Ninguém marcado','','#9eafff')+row('data-cded="hora"','edit','O que eu contei',tp?tp[1]:'O que é, por que e quem chamar','','#ffb3c7')+row('data-cdfreio','shield','Freio no Pix','Baixar o limite no app do banco','','var(--v-mint)')+(tr&&!tr.on?row('data-vpage="trava"','faceid','Trancar o app','Pede o rosto pra abrir','','var(--v-mint)'):'')+`<label class="vrow" style="cursor:pointer">${icon('home')}<span class="info"><strong>Atalho no Início</strong><small>Aparece só “Meu cuidado”</small></span><input type="checkbox" class="sw" role="switch" id="cdCasa"${d.casa===false?'':' checked'}></label>`)}
 ${segredo('O que você contou fica só neste aparelho: não vai pro servidor, pra família nem pra IA. Se trocar de celular, não vai junto.')}
 <button type="button" class="del red cd-apaga" data-cdapaga>Apagar tudo</button>`,{reopen:PG.cuidado,right:eyeBtn()})}
const linhaVez=x=>row(`data-cdnovo="${esc(x.id)}"`,x.fora?'edit':'arrows',esc(V_dia(x.d)),esc(x.nome),x.v?cash(x.v):'','#c5adff');
PG.cdTodas=function(){const l=vezes();V_page('cdtodas','Meu cuidado',`<h1 class="vt">Todas as vezes</h1><p class="vlead">Nos últimos meses. Se alguma não foi isso, toque nela.</p><div class="cd-op">${panel(l.slice(0,90).map(linhaVez).join('')||'<p class="vempty">Nada por aqui.</p>')}</div>`,{reopen:PG.cdTodas,right:eyeBtn()})};
const V_dia=iso=>{const n=dif(TODAY,iso);return n===0?'Hoje':n===1?'Ontem':dayLong(iso)};
PG.cuidado=function(){if(!S.settingsFresh){toast('Ainda carregando, tenta em instantes');return}if(cdOn())hub();else{zeraF();F.de='menu';PG.cdConta()}};
webCuidSheet=function(){PG.cuidado()};
{const t0=PG.tetoCat;PG.tetoCat=function(k){if(k==='cuid'){PG.cuidado();return}return t0.apply(this,arguments)}}

/* ---------- uma vez: do banco (foi isso?) ou anotada ---------- */
PG.cdUma=function(id,ok){const x=vezes().find(y=>y.id===id);if(!x){PG.cuidado();return}const e=estado(),lim=e.m==='diminuir'&&e.lim;
 const t=!ok?['O que foi esse aqui?',`${x.v?cash(x.v)+(x.fora?', ':` pra ${esc(x.nome)}, `):''}${esc(V_dia(x.d).toLowerCase())}.`]
  :['Valeu por me contar.',lim?(e.mes>e.lim?`Passou ${cash(e.mes-e.lim,true)} do limite que você pôs. Sem bronca: o resto do mês ainda é seu.`:`Este mês: ${cash(e.mes,true)} de ${cash(e.lim,true)}.`):e.m==='olhar'?`Este mês: ${cash(e.mes,true)}.`:`Um dia não apaga os outros: foram ${e.livres} de ${e.sei} sem. Agora é o próximo passo.`];
 V_page('cdn:'+id,'Meu cuidado',`${topo('13-acolhimento',t[0],t[1])}
 ${ok?`<div class="cd-op">${panel(contatos()+row('data-cdajuda','heart','Falar com alguém','De graça, por telefone ou perto de você','','#ffb3c7')+row('data-cdfreio','shield','Pôr um freio no Pix','Baixar o limite vale na hora','','var(--v-mint)'))}</div><div class="vbottom">${B('data-cdvolta','Voltar pro meu cuidado','vbtn s')}</div>`
  :x.fora?`<div class="vbottom">${B(`data-cdsome="${esc(id)}"`,'Apagar essa anotação','vbtn s')}</div>`
  :`<div class="vbottom">${B(`data-cdfoi="${esc(id)}"`,'Foi isso','vbtn p')}${B(`data-cdnao="${esc(id)}"`,'Foi outra coisa','vbtn s')}</div>`}`,{reopen:()=>PG.cdUma(id,ok),right:eyeBtn()})};
PG.cdMais=function(){const ch=(k,t)=>B(`data-cdd="${k}" aria-pressed="${F.dia===k}"`,t,'vchip'+(F.dia===k?' on':''));
 V_page('cdmais','Meu cuidado',`${topo('13-acolhimento','Quando foi?','Obrigado por anotar. Fica só neste aparelho.')}
 <div class="vseg cd-seg2">${ch('hoje','Hoje')}${ch('ontem','Ontem')}${ch('outro','Outro dia')}</div>${F.dia==='outro'?`<input class="vin" id="cdDia" type="date" max="${TODAY}" value="${esc(F.on)}" aria-label="Dia">`:''}
 <label class="vfield">Quanto foi? <small>(se quiser)</small><input class="vin" id="cdVal" inputmode="decimal" autocomplete="off" placeholder="R$ 0"></label><p class="verr" id="cdErr" role="alert"></p>
 <div class="vbottom">${B('data-cdok="mais"','Anotar','vbtn p')}</div>`,{reopen:PG.cdMais})};

/* ---------- a hora da vontade: um fio cheio de nó que vai soltando enquanto a pessoa respira ---------- */
const VT={ini:0,dur:0,mais:0,raf:0,to:0,seg:-1,tela:null,pede:0};
/* a tela não pode apagar no meio dos 10 minutos (o iPhone apaga em 30 segundos). Onde não dá, o relógio segue igual */
const naVontade=()=>V.sh.classList.contains('on')&&P.key==='cdv';
async function acesa(on){try{if(!on){const t=VT.tela;VT.tela=null;if(t)await t.release();return}
  if(VT.tela||!navigator.wakeLock||Date.now()-VT.pede<2e4)return;VT.pede=Date.now();const t=await navigator.wakeLock.request('screen');if(!naVontade()){await t.release();return}VT.tela=t;t.addEventListener('release',()=>{if(VT.tela===t){VT.tela=null;VT.pede=0}})}catch(e){}}
function fio(cv,p,ar){const w=cv.clientWidth,h=cv.clientHeight,k=Math.min(3,window.devicePixelRatio||1);if(!w)return;if(cv.width!==Math.round(w*k)){cv.width=Math.round(w*k);cv.height=Math.round(h*k)}
 const c=cv.getContext('2d'),n=4,m=6,r=(w-2*m)/(n*2*Math.PI),amp=3.5*(1-p)*(1+.08*ar),dx=r*amp,dy=Math.min(h/2-6,r*amp*1.18),sm=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};c.setTransform(k,0,0,k,0,0);c.clearRect(0,0,w,h);
 const g=c.createLinearGradient(0,0,w,0);g.addColorStop(0,'#b58cff');g.addColorStop(.5,'#e3c8ff');g.addColorStop(1,'#75e0bd');c.strokeStyle=g;c.lineWidth=5.5;c.lineCap='round';c.lineJoin='round';c.beginPath();
 for(let i=0;i<=480;i++){const u=i/480,a=u*n*2*Math.PI,e=sm(u/.34)*sm((1-u)/.34),x=m+r*a-dx*e*Math.sin(a),y=h/2-dy*e*Math.cos(a);i?c.lineTo(x,y):c.moveTo(x,y)}c.stroke()}
function anda(){cancelAnimationFrame(VT.raf);clearTimeout(VT.to);const cv=document.getElementById('cdFio');if(!cv||!naVontade()){VT.seg=-1;acesa(false);return}
 const ag=Date.now(),t=Math.min(1,(ag-VT.ini)/VT.dur),falta=Math.max(0,Math.ceil((VT.ini+VT.dur-ag)/1000)),ci=(ag-VT.ini)%10000,puxa=ci<4000,q=calm(),x=puxa?ci/4000:1-(ci-4000)/6000,ar=q?0:(1-Math.cos(Math.PI*x))-1,p=1-Math.pow(1-t,1.7);
 fio(cv,.04+.96*p,ar);
 const pa=document.getElementById('cdAr');if(pa){const tx=t>=1?'Pronto':q?'Puxa o ar em 4, solta em 6':puxa?'Puxa o ar':'Solta devagar';if(pa._t!==tx){pa._t=tx;pa.textContent=tx;if(!q&&pa.animate)try{pa.animate([{opacity:.2},{opacity:1}],{duration:420,easing:'ease-out'})}catch(e){}}}
 if(falta!==VT.seg){VT.seg=falta;acesa(falta>0);const r=document.getElementById('cdRel');if(r)r.textContent=String(Math.floor(falta/60))+':'+String(falta%60).padStart(2,'0');
  if(!falta){const f=document.getElementById('cdFala');if(f)f.textContent='Você chegou até aqui. Como tá a vontade agora?';hap('ok')}}
 if(t<1){if(q)VT.to=setTimeout(anda,900);else VT.raf=requestAnimationFrame(anda)}}
PG.cdVontade=function(){const d=L.d||VAZIO(),cig=d.tipo==='cigarro',ag=Date.now();if(!VT.ini||ag>VT.ini+VT.dur+18e5)Object.assign(VT,{ini:ag,dur:(cig?5:10)*6e4,mais:0});VT.seg=-1;
 const fala=VT.mais?'Normal, às vezes ela vem em onda. Mais 5 minutos. Se puder, chama alguém agora.':cig?'A vontade de fumar costuma passar em uns 5 minutos. Fica aqui comigo.':'A vontade sobe, chega no topo e desce. Quase sempre em menos de 30 minutos. Vamos começar com 10.';
 const gente=panel((d.tipo==='droga'?liga('tel:'+(fato('na_132').tel||'132'),'fone','Narcóticos Anônimos · '+(fato('na_132').tel||'132'),'Alguém que já passou por isso','var(--v-act)'):'')+cvv());
 const pq=d.pq?`<figure class="cd-pq"><figcaption>Você me disse</figcaption><blockquote>${esc(d.pq)}</blockquote></figure>`:'';
 V_page('cdv','Fica comigo',`<div class="cd-v"><canvas id="cdFio" aria-hidden="true"></canvas><p class="cd-ar" id="cdAr" aria-hidden="true"></p><p class="cd-rel" id="cdRel" role="timer" aria-label="Tempo que falta"></p></div>
 <p class="vlead cd-fala" id="cdFala">${fala}</p>${contato2()}${VT.mais?`<div class="cd-op">${gente}</div>${pq}`:`${pq}<p class="cd-muda">${VI('repeat',18)}<span>Muda de lugar, se der: água, banho, uma volta na rua.</span></p><div class="cd-op">${gente}</div>`}
 <div class="vbottom">${B('data-cdfim="passou"','Passou','vbtn p')}<div class="cd-b2">${B('data-cdfim="mais"','Ainda não','vbtn s')}${B('data-cdfim="foi"','Acabei gastando','vbtn s')}</div></div>`,{reopen:PG.cdVontade});
 requestAnimationFrame(anda)};
function fim(r){const d=L.d||VAZIO();if(r==='mais'){VT.ini=Date.now();VT.dur=3e5;VT.mais++;PG.cdVontade();V.sh.scrollTop=0;return}
 VT.ini=0;acesa(false);calado(guarda({vont:[...d.vont,{at:Date.now(),r}]}));const n=L.d.vont.filter(x=>x.r==='passou').length;
 PG.cdFim(r,n)}
PG.cdFim=function(r,n){V_page('cdvf','Meu cuidado',r==='passou'?`<div class="cd-fim"><span class="cd-reta" aria-hidden="true"></span>${cara('17-alivio',128)}<h1 class="vt">Passou.</h1><p class="vlead">${n>1?`Essa foi sua. Já são ${n} vezes que você segurou por aqui.`:'Essa foi sua. Guarda essa sensação.'}</p></div><div class="vbottom">${B('data-cdvolta','Voltar pro meu cuidado','vbtn p')}</div>`
 :`${topo('13-acolhimento','Valeu por me contar.','Um dia não apaga os outros. Dá pra fazer uma coisa agora, se quiser:')}<div class="cd-op">${panel(contatos()+row('data-cdajuda','heart','Falar com alguém','De graça, por telefone ou perto de você','','#ffb3c7')+row('data-cdfreio','shield','Pôr um freio no Pix','Baixar o limite vale na hora','','var(--v-mint)')+row('data-cdmais','plus','Não passou pelo banco','Anotar aqui, só neste aparelho'))}</div><div class="vbottom">${B('data-cdvolta','Voltar pro meu cuidado','vbtn s')}</div>`,{reopen:()=>PG.cdFim(r,n)})};

/* ---------- ajuda de verdade ----------
   Os números (132, WhatsApp) e a data da conferência vêm da base; endereço de site não entra na base (saber/gera.mjs),
   então mora aqui. Conferidos em 26/12/2026, na página de cada serviço. */
const SITE={na:'https://www.na.org.br/grupos',aa:'https://www.aa.org.br/linha-de-ajuda/',ja:'https://www.jogadoresanonimos.com.br/enderecos?tipo=online',sus:'https://www.gov.br/saude/pt-br/assuntos/saude-de-a-a-z/s/saude-mental/nao-aposte-sua-saude'};
PG.cdAjuda=function(){const d=L.d||{},t=d.tipo||'',tem=k=>!t||t==='outro'||t==='nd'||t===k,na=fato('na_132'),aa=fato('aa'),ja=fato('jogadores_anonimos'),sus=fato('sus_apostas'),fu=fato('parar_de_fumar'),ca=fato('caps_ad'),mapa=q=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(q),alc=tem('bebida')||tem('droga');
 const video=()=>liga(SITE.sus,'camera','SUS por vídeo, pra quem aposta','No app Meu SUS Digital, em sigilo. A família também pode','var(--v-mint)'),l=[];
 if(t==='apostas'&&sus.t)l.push(video());
 if(t==='cigarro'&&fu.t)l.push(liga(mapa('posto de saúde UBS'),'pino','Posto de saúde mais perto','O SUS trata de graça: conversa, grupo e, se precisar, adesivo ou remédio','var(--v-mint)'));
 else if(ca.t)l.push(liga(mapa(alc?'CAPS AD':'CAPS'),'pino',alc?'CAPS AD mais perto':'CAPS mais perto','SUS, de graça. É só chegar, sem encaminhamento','var(--v-mint)'));
 if(tem('droga')&&na.t)l.push(liga('tel:'+(na.tel||'132'),'fone','Narcóticos Anônimos · '+(na.tel||'132'),'Liga e fala com quem já passou por isso'),liga(SITE.na,'user','Reuniões de NA','Perto de você ou online'));
 if(tem('bebida')&&aa.t)l.push(liga(SITE.aa,'chat','Alcoólicos Anônimos','WhatsApp ou telefone, e reuniões perto ou online'));
 if(tem('apostas')){if(t!=='apostas'&&sus.t)l.push(video());if(ja.t){if(ja.whats)l.push(liga('https://wa.me/'+ja.whats,'chat','Jogadores Anônimos','WhatsApp com quem já passou por isso'));l.push(liga(SITE.ja,'user','Reuniões de Jogadores Anônimos','Presenciais e virtuais'))}}
 const conf=[na,aa,ja,sus,fu,ca].map(f=>f.conferido_em||'').filter(Boolean).sort()[0];
 V_page('cdajuda','Meu cuidado',`${topo('11-parceria','Ajuda de verdade','Eu cuido do dinheiro e fico do seu lado. Com gente que entende disso, fica mais leve. E começa de graça.')}
 <div class="cd-op">${panel(l.join(''))}</div>${cuida(medo(t==='bebida'||t==='droga'?t:tem('bebida')?'bebida':'','parar'))}
 ${head('Agora, se apertar')}${panel(contatos()+cvv()+liga('tel:192','fone','SAMU · 192','Desmaio, convulsão, confusão ou falta de ar','var(--v-coral)'))}
 <p class="vfine cd-pe">A Desatou não é tratamento e não substitui médico nem psicólogo.${conf?` Telefones e sites conferidos em ${conf.split('-').reverse().join('/')}.`:''}</p>`,{reopen:PG.cdAjuda})};
const passo=(n,t,s)=>`<div class="vrow vinfo"><span class="vfund-i">${n}</span><span class="info"><strong>${t}</strong>${s?`<small>${s}</small>`:''}</span></div>`;
PG.cdFreio=function(){V_page('cdfreio','Meu cuidado',`<h1 class="vt">Põe um freio no Pix</h1><p class="vlead">Baixar o limite vale na hora. Pra subir de novo, o banco leva de 24 a 48 horas. É esse tempo que segura a mão.</p>
 <div class="cd-op">${panel(passo(1,'Abra o app do seu banco','Procure por Pix e depois por Meus limites')+passo(2,'Baixe o limite do dia','Pro que você usa num dia normal')+passo(3,'Baixe mais ainda o da noite','Das 20h às 6h, pode ser bem pouco'))}</div>
 <p class="vfine" style="margin:14px 2px 0">O nome do menu muda de banco pra banco. Se não achar, pede no chat do banco. Eu só leio a sua conta: não consigo mudar o limite por você.</p>
 <div class="vbottom">${B('data-vback','Entendi','vbtn s')}</div>`,{reopen:PG.cdFreio})};

/* ---------- Início: um cartão por vez, sem nome e sem valor, e o atalho ---------- */
{const f=document.getElementById('vDito');if(f){const a=document.createElement('div'),b=document.createElement('div');a.id='vCui';b.id='vCuiL';f.before(a);f.after(b);
 const av=document.getElementById('vAvs');if(av)new MutationObserver(()=>desenha()).observe(av,{childList:true})}}
const nota=(id,t,p,at,cta,x,sub)=>window.CASA?CASA.pedido({cara:id,ic:'heart',cor:'#ffabbc',t,p,at,cta,x:`data-cdx="${esc(x)}"`,sub:sub||cta}):'';
function novo(){if(!cdOn()||!L.d||S.bank.status!=='ok')return null;const de=menos(3),l=vezes().filter(x=>x.t&&!x.t.manual&&x.d>=de&&x.d>=L.d.em&&!L.d.foi.includes(x.id));return l[0]||null}
function combinado(){const d=L.d,p=sett().perfil,r=(p&&p.respostas)||{};return !!(p&&!cdOn()&&['zerar','teto'].includes(r.cuidado)&&(d.obn||0)<2&&Date.now()>(d.ob||0))}
function cartao(){if(!L.d||!S.settingsFresh||!S.settings)return '';const n=novo();if(n)return nota('13-acolhimento',CD_AV.title,CD_AV.msg,`data-cdnovo="${esc(n.id)}"`,'Abrir','n:'+n.id);
 // um pedido por vez na tela: se já tem aviso pra ligar ou pergunta do dia zero, espera
 const av=document.getElementById('vAvs');if((av&&av.innerHTML.trim())||(typeof zeroPend==='function'&&zeroPend().length))return '';
 if(combinado())return nota('18-companhia','Ficou um combinado nosso','Você pediu minha ajuda com um gasto. Leva um minuto pra montar.','data-cdob','Montar agora','ob');
 const q=pergunta();if(!q)return '';const r=L.d.perg[q.k]||{};if(!r.v){L.d.perg[q.k]={...r,v:Date.now()};calado(guarda({ult:Date.now()}))}
 return nota('02-escuta','Posso te perguntar uma coisa?','Tem um Pix que vem se repetindo. Me conta o que é?',`data-cdq="${esc(q.k)}"`,'Pode','q:'+q.k,'Responder pro Dito')}
function desenha(){const a=document.getElementById('vCui'),b=document.getElementById('vCuiL');if(!a||!b)return;let h='';try{h=cartao()}catch(x){console.warn('cuidado',x)}if(!h&&window.CASA)CASA.segue('vCui');V.setH(a,h);
 V.setH(b,L.d&&S.settingsFresh&&cdOn()&&!h&&L.d.casa!==false?`<div class="vpanel vfaixa cd-l">${B('data-vpage="cuidado"',`<span class="vped-i" style="color:#ffabbc">${VI('heart',20)}</span><span class="vfaixa-t"><strong>Meu cuidado</strong></span>${VI('next',16)}`,'vfaixa-b')}</div>`:'');
 if(L.d&&L.novo&&S.settingsFresh&&cdOn())calado(guarda())}
{const rb=renderBank;renderBank=function(){const r=rb.apply(this,arguments);try{desenha()}catch(x){}return r}}

/* ---------- toques ---------- */
const SEL='[data-cdr],[data-cdt],[data-cdm],[data-cdp],[data-cdok],[data-cdv],[data-cdajuda],[data-cdfreio],[data-cded],[data-cdedt],[data-cdnovo],[data-cdfoi],[data-cdnao],[data-cdsome],[data-cdmais],[data-cdd],[data-cdfim],[data-cdvolta],[data-cdapaga],[data-cdq],[data-cdx],[data-cdob],[data-cdtira],[data-cdlegado]';
const volta=()=>{limpaPilha();hub();limpaPilha()};
document.addEventListener('click',async e=>{const t=e.target.closest&&e.target.closest(SEL);if(!t)return;e.preventDefault();e.stopImmediatePropagation();const s=t.dataset;if(t.disabled)return;
 if(s.cdr!=null){t.disabled=true;responde(s.cdk,s.cdr);return}
 if(s.cdt!=null){hap('sel');F.tipo=s.cdt;if(F.ed){try{await guarda({tipo:F.tipo})}catch(x){toast('Não deu pra guardar neste aparelho');return}V.back();return}PG.cdMeta();return}
 if(s.cdm!=null){hap('sel');const l=document.getElementById('cdLim');if(l&&num(l.value)>0)F.lim=Math.round(num(l.value));F.m=s.cdm;PG.cdMeta();return}
 if(s.cdp!=null){hap('sel');F.ks.has(s.cdp)?F.ks.delete(s.cdp):F.ks.add(s.cdp);const b=document.getElementById('cdLista'),o=document.getElementById('cdOndeOk');if(b)b.innerHTML=listaRec();if(o){o.textContent=okOnde();o.disabled=F.ed&&!F.ks.size;o.className='vbtn '+(F.ed||F.ks.size?'p':'s')}return}
 if(s.cdok!=null){ok(s.cdok,t);return}
 if(s.cdv!=null){hap('leve');if(VT.ini&&Date.now()>VT.ini+VT.dur)VT.ini=0;PG.cdVontade();return}
 if(s.cdajuda!=null){hap('leve');PG.cdAjuda();return}
 if(s.cdfreio!=null){hap('leve');PG.cdFreio();return}
 if(s.cded!=null){hap('leve');zeraF();doMapa();F.ed=true;({meta:PG.cdMeta,onde:PG.cdOnde,hora:PG.cdHora})[s.cded]();return}
 if(s.cdedt!=null){hap('leve');leHora();PG.cdConta();return}
 if(s.cdnovo!=null){hap('leve');const a=(S.alerts||[]).find(x=>x.id===s.cdnovo);if(a&&!a.read)readAlert(a.id);PG.cdUma(s.cdnovo);return}
 if(s.cdfoi!=null){hap('sel');calado(guarda({foi:[...new Set([...L.d.foi,s.cdfoi])]}));PG.cdUma(s.cdfoi,true);desenha();return}
 if(s.cdnao!=null){t.disabled=true;const c=cuidCfg(),id=s.cdnao,cx={...((S.settings||{}).catTx||{})},u=(vezes().find(y=>y.id===id)||{}).t,g=u&&u.manual&&S.gastos.find(y=>y.id===u.gid),mx=id in cx;delete cx[id];
  try{if(g)await GTDB.salva({...g,cat:'outros'},g.id);else await poe({cuidado:{...c,x:[...new Set([...(c.x||[]),id])].slice(-200)},...(mx?{catTx:cx}:{})})}catch(x){t.disabled=false;toast('Não salvou agora. Tenta de novo.');return}
  calado(guarda({foi:[...new Set([...L.d.foi,s.cdnao])]}));hap('ok');toast('Certo. Esse não conta');renderAll();if(P.stack.some(x=>x.key==='cuid'))volta();else closeSheet();return}
 if(s.cdsome!=null){calado(guarda({fora:L.d.fora.filter(x=>x.id!==s.cdsome)}));hap('ok');volta();return}
 if(s.cdmais!=null){hap('leve');F.dia='hoje';F.on=TODAY;PG.cdMais();return}
 if(s.cdd!=null){hap('sel');F.dia=s.cdd;const v=(document.getElementById('cdVal')||{}).value;PG.cdMais();const n=document.getElementById('cdVal');if(n&&v)n.value=v;return}
 if(s.cdfim!=null){hap(s.cdfim==='passou'?'ok':'sel');fim(s.cdfim);return}
 if(s.cdvolta!=null){hap('leve');volta();return}
 if(s.cdq!=null){hap('leve');PG.cdPix(s.cdq);return}
 if(s.cdob!=null){hap('leve');const r=((sett().perfil||{}).respostas)||{};zeraF();F.de='ob';F.m=r.cuidado==='teto'?'diminuir':'parar';F.tipo=(r.pega||[]).includes('apostas')?'apostas':'';PG.cdConta();return}
 if(s.cdx!=null){hap('leve');const x=s.cdx,d=L.d,ag=Date.now();if(x==='ob')calado(guarda({obn:(d.obn||0)+1,ob:ag+14*DIA}));else if(x.startsWith('n:'))calado(guarda({foi:[...d.foi,x.slice(2)]}));
  else if(x.startsWith('q:')){const k=x.slice(2);calado(guarda({perg:{...d.perg,[k]:{n:((d.perg[k]||{}).n||0)+1,ate:ag+14*DIA}},ult:ag}))}
  const c=t.closest('.vnotice');if(c)await V.anim(c,[{opacity:1,transform:'none'},{opacity:0,transform:'translateY(-6px)'}],{duration:200,easing:V.E_OUT,fill:'forwards'});desenha();return}
 if(s.cdtira!=null){t.disabled=true;try{await poe(patchTira(s.cdtira))}catch(x){t.disabled=false;toast('Não salvou agora. Tenta de novo.');return}const q={...L.d.quem};q[s.cdtira]={r:'nd',at:Date.now()};calado(guarda({quem:q}));hap('ok');toast('Tirado');renderAll();PG.cdOnde();return}
 if(s.cdlegado!=null){t.disabled=true;const ks=junta(todas().filter(x=>x.type==='OUTFLOW'&&!x.internal&&kind(x)==='cuid')).map(x=>x.k);try{await poe(patchPoe(ks))}catch(x){t.disabled=false;toast('Não salvou agora. Tenta de novo.');return}neutraliza();hap('ok');toast('Pronto. Agora é só um código, sem nome');renderAll();PG.cdOnde();return}
 if(s.cdapaga!=null){if(!s.sure){s.sure=1;t.textContent='Toque de novo pra apagar tudo';hap('leve');return}t.disabled=true;apaga().then(()=>{closeSheet();toast('Apagado. Se quiser voltar, é só me chamar');renderAll()}).catch(()=>{t.disabled=false;delete s.sure;t.textContent='Apagar tudo';toast('Não apagou agora. Tenta de novo.')})}},true);
async function ok(q,t){
 if(q==='meta'){if(F.m==='diminuir'){const v=num((document.getElementById('cdLim')||{}).value);if(!(v>0)){erro('cdErr','Diz quanto, por mês.');return}F.lim=Math.round(v)}
  if(F.ed){t.disabled=true;try{await poe({...patchPoe([],{m:F.m}),budgets:{...sett().budgets,cuid:F.m==='diminuir'?F.lim:0}})}catch(x){t.disabled=false;erro('cdErr',/carregando/i.test(x.message||'')?x.message:'Não salvou agora. Tenta de novo.');return}hap('ok');toast('Meta trocada');renderAll();volta();return}
  hap('leve');F.ks.size?PG.cdHora():PG.cdOnde();return}
 if(q==='onde'){if(F.ed){t.disabled=true;try{await poe(patchPoe([...F.ks]))}catch(x){t.disabled=false;erro('cdErr','Não salvou agora. Tenta de novo.');return}
   const quem={...L.d.quem};for(const k of F.ks)quem[k]={r:'habito',at:Date.now()};calado(guarda({quem,foi:[...new Set([...L.d.foi,...vezes().filter(x=>x.t).map(x=>x.id)])]}));neutraliza();F.ks=new Set();hap('ok');toast('Marcado');renderAll();volta();return}
  hap('leve');PG.cdHora();return}
 if(q==='hora'||q==='pula'){if(q==='pula'){F.pq='';F.cn='';F.ct=''}else leHora();if(F.ct&&!fone(F.ct)){erro('cdErr','Confere o telefone, com DDD.');return}
  t.disabled=true;try{if(F.ed)await guarda({pq:F.pq,cn:F.cn,ct:F.ct});else await salva()}catch(x){t.disabled=false;erro('cdErr',/carregando/i.test((x&&x.message)||'')?x.message:'Não deu pra guardar agora. Tenta de novo.');return}
  hap('ok');toast(F.ed?'Guardado':'Guardado. Tô com você nessa');renderAll();volta();return}
 if(q==='mais'){const di=document.getElementById('cdDia');if(di&&di.value)F.on=di.value;const d=F.dia==='hoje'?TODAY:F.dia==='ontem'?menos(1):F.on;if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||d>TODAY){erro('cdErr','Escolhe um dia até hoje.');return}
  const v=num((document.getElementById('cdVal')||{}).value);t.disabled=true;try{await guarda({fora:[...L.d.fora,{id:'f'+Date.now(),d,v:v>0?Math.round(v*100)/100:0}]})}catch(x){t.disabled=false;erro('cdErr','Não deu pra guardar neste aparelho.');return}hap('ok');toast('Anotado. Valeu por contar');volta()}}
/* apagar tudo: nos dados da conta e neste aparelho. Fica só o "não pergunte de novo" */
async function apaga(){const b={...sett().budgets};delete b.cuid;const ks=junta(todas().filter(x=>x.type==='OUTFLOW'&&!x.internal&&kind(x)==='cuid')).map(x=>x.k),av=(S.alerts||[]).filter(a=>a.cat==='cuid').map(a=>a.id);
 await poe({cuidado:null,budgets:b});if(S.cap==='cuid')S.cap='comida';const quem={};for(const k of [...Object.keys(L.d.quem),...ks])quem[k]={r:'nd',at:Date.now()};
 L.d={...VAZIO(),quem,ult:Date.now(),obn:9};await guarda();for(const id of av)calado(Promise.resolve(root.collection('alerts').doc(id).delete()))}
document.addEventListener('input',e=>{if(!e.target||e.target.id!=='cdBusca')return;F.busca=e.target.value;const b=document.getElementById('cdLista');if(b)b.innerHTML=listaRec()});
document.addEventListener('change',e=>{if(!e.target||e.target.id!=='cdCasa')return;hap('sel');calado(guarda({casa:e.target.checked}));desenha()});

/* o que o resto do app usa */
window.CUIDADO={on:cdOn,sem:()=>{const f=((L.d||{}).fora||[]).map(x=>x.d).filter(d=>d<=TODAY).sort().pop();return f?Math.max(0,dif(TODAY,f)-1):null},patchPoe:t=>patchPoe([cdK(t)]),patchTira:t=>patchTira(cdK(t)),
 /* se tem algo anotado aqui nos últimos 30 dias, a contagem não vai pra conversa: ela contaria o que era pra ficar só no aparelho */
 resumo:()=>{if(!cdOn())return null;const e=estado(),so=((L.d||{}).fora||[]).some(f=>dif(TODAY,f.d)<30);return {meta:{parar:'parar',diminuir:'diminuir, com limite por mês',olhar:'só acompanhar'}[e.m],...(e.m==='diminuir'?{limite_por_mes:e.lim}:{}),...(so?{}:{dias_inteiros_sem:e.sem,dias_sem:`${e.livres} dos últimos ${e.sei}`})}}};
let pronto=Promise.resolve();
if(window.claude&&claude.whenAuthed)claude.whenAuthed(()=>{pronto=abre().catch(()=>{})});
/* A chave de acesso foi trocada (public/shim.js avisa com "gw-chave", nesta aba ou em outra). A gaveta deste aparelho leva o
   nome tirado da chave, e a abertura apaga as que não são da conta: sem ir pro nome novo, trocar a chave apagava o que a
   pessoa contou. O shim já copiou a gaveta antes de avisar. Aqui: 1) daqui pra frente grava no nome novo; 2) se o nome novo
   estiver vazio (a cópia não deu certo, ou uma abertura em andamento apagou), grava nele o que está aberto nesta aba, a
   chave e o conteúdo juntos. Nunca passa por cima do que já estiver gravado no nome novo. */
addEventListener('gw-chave',()=>{if(!L.id)return;const id=L.id=conta();if(!id)return;
 pronto.then(()=>{if(!L.k||L.novo||!L.d||L.id!==id)return;const k=L.k;
  L.fila=L.fila.then(async()=>{const iv=crypto.getRandomValues(new Uint8Array(12)),ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},k,new TextEncoder().encode(JSON.stringify(L.d)));
   await loja('readwrite',s=>{const a=s.get('k:'+id),b=s.get('d:'+id);b.onsuccess=()=>{if(a.result===undefined&&b.result===undefined){s.put(k,'k:'+id);s.put({iv,ct},'d:'+id)}}})}).catch(()=>{})})});
if(window.GWdev)setTimeout(()=>{if(window.GWdev)window.GWdev.cuidado={trof:()=>CQD.filter(d=>d.id==='firme'||d.id==='limite').map(d=>{try{return d.m(cqCtx())}catch(e){return String(e)}}),sha:cdSha,chave:cdChave,acha,pergunta,novo,estado,porMes,local:()=>L.d,poeLocal:p=>guarda(p),desenha,abre:()=>PG.cuidado(),pg:PG,VT,F,resumo:()=>CUIDADO.resumo(),ler:()=>TOOLS.find(x=>x.name==='ler_transacoes'),alerta:t=>txAlert(t)}},0);
})();
