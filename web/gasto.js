/* ================= DESATOU · gasto na mão, categorias e tetos =================
   - Gasto na mão: o que o banco não mostra (dinheiro vivo) ou ainda não mostrou (Pix, cartão). Fica na coleção
     "gastos", um documento por gasto {v, nome, cat, on, pago, at}, e entra no cofre quando ele está ligado.
     Vira movimentação no mesmo formato do banco (manual:true, account_type 'CASH'), então teto de hoje, Dia Zero,
     gastos por categoria, a conversa e os troféus enxergam igual. Pago no Pix ou no cartão: quando o banco mostrar
     uma saída do mesmo valor (do dia anterior até 5 dias depois), a anotada some e a do banco fica com a categoria
     que a pessoa escolheu. Nada conta duas vezes.
   - Saldo contado: o que a pessoa anotou depois de contar o saldo sai do saldo (o teto acompanha).
   - Categorias: a pessoa troca a de qualquer saída, só daquela ou de toda saída da mesma loja
     (settings.catTx {id: cat}, settings.catLoja {loja: cat}). O que o app achava antes continua valendo pro resto.
   - Tetos por categoria: comida, transporte e gasto em cuidado continuam em settings.budgets (os dois primeiros
     fazem o ritmo do teto de hoje); delivery, compras, lazer, casa, saúde, educação e outros ficam em
     settings.tetosCat. A página Gastos por categoria mostra cada um contra o seu teto.
   Roda dentro do bloco principal do app, depois do visual Violeta (window.VIO) e das parcelas. */
S.gastos=S.gastos||[];
const GC=[
 {k:'delivery',lab:'Delivery',ic:'food',col:'#ff9cbd',grp:'deliv',tipo:'livre',kind:'comida',ex:'iFood, Rappi, Zé Delivery'},
 {k:'comida',lab:'Alimentação',ic:'dinner',col:'#ce9efb',grp:'comida',tipo:'livre',kind:'comida',ex:'Restaurante, lanche, padaria'},
 {k:'mercado',lab:'Mercado',ic:'bag',col:'#f7aa81',grp:'comida',tipo:'ess',kind:'comida',ex:'Mercado, feira, açougue'},
 {k:'transporte',lab:'Transporte',ic:'car',col:'#9bafff',grp:'transp',tipo:'',kind:'transporte',ex:'Uber, ônibus, gasolina'},
 {k:'casa',lab:'Casa e contas',ic:'home',col:'#8fd3ff',grp:'casa',tipo:'ess',ex:'Aluguel, luz, água, internet'},
 {k:'saude',lab:'Saúde',ic:'heart',col:'#7ddfc8',grp:'saude',tipo:'ess',ex:'Farmácia, consulta, exame'},
 {k:'compras',lab:'Compras',ic:'tag',col:'#ffc48a',grp:'compras',tipo:'livre',ex:'Roupa, loja, presente'},
 {k:'lazer',lab:'Lazer e assinaturas',ic:'star',col:'#d7a8ff',grp:'lazer',tipo:'livre',ex:'Streaming, bar, cinema, jogo'},
 {k:'educacao',lab:'Educação',ic:'doc',col:'#a6e3a1',grp:'edu',tipo:'ess',ex:'Curso, escola, livro'},
 {k:'outros',lab:'Outros',ic:'wallet',col:'#c5adff',grp:'outros',tipo:'livre',ex:'O que não cabe nas outras'}];
const gcCuid=()=>({k:'cuid',lab:capLab('cuid'),ic:'heart',col:'#ffb3c7',grp:'cuid',tipo:'cuid',kind:'cuid',ex:'Só você vê'});
const gcLista=()=>cuidBusca()?GC.concat([gcCuid()]):GC;
const gcDe=k=>gcLista().find(c=>c.k===k)||null;
const gcVis=c=>c?{ic:c.ic,col:c.col,lab:c.lab,grp:c.grp,k:c.k}:null;
// o rótulo que o app já mostrava vira a chave da categoria (Pix, Cartão e Outros caem em Outros)
const GC_LAB={Delivery:'delivery','Alimentação':'comida',Mercado:'mercado',Transporte:'transporte','Saúde':'saude','Casa e contas':'casa',Compras:'compras','Lazer e assinaturas':'lazer','Educação':'educacao'};
const gtId=t=>String(t&&(t.transaction_id||t.id)||'');
const txKey=t=>String(t.id||t.transaction_id||((t.date||'')+'|'+(t.description||'')+'|'+(t.amount||'')));
const gtLoja=t=>{let n='';try{n=window.VIO&&VIO.txName?VIO.txName(t):nameOf(t)}catch(x){n=nameOf(t)}return nrm(n).replace(/\s+/g,' ').trim().slice(0,60)};
const gtPixPessoa=t=>/\bPIX\b|\bTED\b|TRANSF/.test(nrm(t.description))&&!/LTDA|S\.?A\b|EIRELI|\bME\b|COMERCIO|SERVICOS/.test(nrm(t.description));
/* bancos já conferidos: a saída do banco que é o gasto anotado (id do banco → id do gasto) */
let GT_PAR={};
const CATX={
 // a categoria escolhida: do gasto anotado, da saída (só ela) ou da loja; senão null
 ovr(t){if(!t||t.type!=='OUTFLOW')return null;if(t.manual)return gcDe(t.cat)?t.cat:'outros';
  const s=S.settings||{},id=gtId(t),g=GT_PAR[id]&&S.gastos.find(x=>x.id===GT_PAR[id]);
  if(g&&gcDe(g.cat))return g.cat;
  const a=(s.catTx||{})[id];if(a&&gcDe(a))return a;
  const l=(s.catLoja||{})[gtLoja(t)];if(l&&gcDe(l))return l;return null},
 cat(t){const k=CATX.ovr(t);return k?gcVis(gcDe(k)):null},
 // o que o app não sabia separar: assinatura, loja, conta da casa, curso
 auto(t){if(!t||t.type!=='OUTFLOW'||t.internal)return null;const d=nrm(t.description),c=String(t.category||'');
  if(/Online Platforms/.test(c)||/NETFLIX|SPOTIFY|DISNEY|\bHBO\b|PRIME VIDEO|AMAZON PRIME|GLOBOPLAY|PARAMOUNT|DEEZER|YOUTUBE|CRUNCHYROLL|STEAM|PLAYSTATION|\bPSN\b|XBOX|NINTENDO|CINEMA|INGRESSO|SYMPLA|EVENTIM/.test(d))return gcVis(gcDe('lazer'));
  if(/ALUGUEL|CONDOMIN|ENERGIA|\bLUZ\b|\bENEL\b|CEMIG|COPEL|CPFL|ELETROPAULO|EQUATORIAL|NEOENERGIA|SABESP|COPASA|SANEPAR|CEDAE|EMBASA|COMGAS|NATURGY|INTERNET|PROVEDOR|FIBRA|\bVIVO\b|\bCLARO\b|\bTIM\b|TELEFONICA/.test(d)||/Home & Life/.test(c)&&!/Personal/.test(c))return gcVis(gcDe('casa'));
  if(/Education/.test(c)||/ESCOLA|COLEGIO|FACULDADE|UNIVERSIDADE|\bCURSO|UDEMY|ALURA|HOTMART|DUOLINGO|LIVRARIA/.test(d))return gcVis(gcDe('educacao'));
  if(/Personal Shopping/.test(c)||/MAGAZINE|AMERICANAS|SHOPEE|SHEIN|MERCADO ?LIVRE|AMAZON|ALIEXPRESS|RENNER|RIACHUELO|\bC&A\b|ZARA|CENTAURO|NETSHOES|DECATHLON/.test(d))return gcVis(gcDe('compras'));
  return null},
 // essencial ou livre, quando a categoria foi escolhida (transporte fica com a regra do app: ônibus é essencial, corrida não)
 tipo(t){const k=CATX.ovr(t);if(!k)return null;if(((S.settings||{}).zeroResp||{})[gtId(t)]==='ess')return 'ess';const c=gcDe(k);return c&&c.tipo?c.tipo:null},
 // a categoria de qualquer saída, pra somar contra o teto
 key(t){const k=CATX.ovr(t);if(k)return k;let c=null;try{c=VIO.txCat(t)}catch(x){}if(!c)return 'outros';if(c.grp==='cuid')return 'cuid';return GC_LAB[c.lab]||'outros'}};
window.CATX=CATX;
/* os tetos do mês: comida e transporte fazem o ritmo do teto de hoje (budgets); os outros só acompanham */
const GT_BUD=['comida','transporte','cuid'];
function gtTetos(){const s=sett(),b=s.budgets||{},o={...((S.settings||{}).tetosCat||{})},r={};
 for(const k of GT_BUD)if(+b[k]>0)r[k]=+b[k];for(const [k,v] of Object.entries(o))if(+v>0&&gcDe(k)&&!GT_BUD.includes(k))r[k]=+v;return r}
// quanto saiu no mês em cada categoria; a comida soma delivery, mercado e alimentação (como o teto do app sempre fez)
function gtGastoMes(){const o={},sp=spent();for(const t of S.tx){if(t.type!=='OUTFLOW'||t.internal||isDep(t)||String(t.date).slice(0,7)!==YM)continue;const k=CATX.key(t);o[k]=(o[k]||0)+val(t)}
 o._comida=sp.comida||0;o._transporte=sp.transporte||0;o._cuid=sp.cuid||0;return o}
const gtUsado=(k,g)=>k==='comida'?g._comida:k==='transporte'?g._transporte:k==='cuid'?g._cuid:(g[k]||0);

/* ---------- o gasto anotado vira movimentação ---------- */
const gtR2=n=>Math.round((+n||0)*100)/100;
function gtTx(g){const on=/^\d{4}-\d{2}-\d{2}$/.test(g.on||'')?g.on:TODAY,v=gtR2(g.v);
 return {transaction_id:'man-'+g.id,account_id:'man',type:'OUTFLOW',amount:v,local_currency_amount:v,currency:'BRL',description:String(g.nome||'').trim()||(gcDe(g.cat)||{lab:'Gasto'}).lab,
  date:on,transacted_at:on+'T'+(g.hora||'12:00')+':00-03:00',category:null,subcategory:null,operation_type:null,status:'POSTED',payment_type:null,
  account_type:'CASH',connection_id:'man',institution:g.pago==='dinheiro'?'Dinheiro':g.pago==='cartao'?'Cartão (anotado)':'Pix (anotado)',manual:true,cat:g.cat,pago:g.pago||'dinheiro',gid:g.id}}
const GT={base:{tx:S.tx||[],txPrev:S.txPrev||[],txHist:S.txHist||[]},cur:{tx:[],txPrev:[],txHist:[]}};
const gtJanela=t=>{const d=String(t.date).slice(0,10);return d>=TXFROM?'tx':d>=PM.start?'txPrev':'txHist'};
const gtDias=(a,b)=>Math.round((pd(b)-pd(a))/864e5);
// "não é meu" (web/entrada.js): dinheiro que só passou pela conta não é entrada nem gasto
// "eu mesmo, em outra conta" (web/cuidado.js): settings.meusPix tem o nome de quem é a própria pessoa; o dinheiro só mudou de conta
const gtPassou=l=>{const s=S.settings||{},p=s.passou||{},eu=s.meusPix||[];if(!eu.length&&!Object.keys(p).length)return l;
 return l.map(t=>{if(t.internal||(t.type!=='INFLOW'&&t.type!=='OUTFLOW'))return t;const q=p[gtId(t)]?'passou':eu.length&&t.account_type!=='CREDIT'&&eu.includes(cdChave(t.description))?'contas':'';return q?{...t,dir:t.type==='OUTFLOW'?'out':'in',type:'TRANSFER',internal:q}:t})};
function gtCalc(){const base={tx:gtPassou(GT.base.tx),txPrev:gtPassou(GT.base.txPrev),txHist:gtPassou(GT.base.txHist)},banco=[...base.tx,...base.txPrev,...base.txHist].filter(t=>t.type==='OUTFLOW'&&!t.internal&&!t.manual);
 const par={},usado=new Set(),add={tx:[],txPrev:[],txHist:[]};
 for(const g of [...S.gastos].sort((a,b)=>String(a.on).localeCompare(String(b.on))||(+a.at||0)-(+b.at||0))){if(!(+g.v>0))continue;
  if(g.pago&&g.pago!=='dinheiro'){const m=banco.find(t=>{const id=gtId(t);if(usado.has(id))return false;const d=gtDias(g.on||TODAY,String(t.date).slice(0,10));
    return d>=-1&&d<=5&&Math.abs(val(t)-(+g.v))<.01&&(g.pago!=='cartao'||t.account_type==='CREDIT')&&(g.pago!=='pix'||t.account_type!=='CREDIT')});
   if(m){const id=gtId(m);usado.add(id);par[id]=g.id;continue}}
  const t=gtTx(g);add[gtJanela(t)].push(t)}
 GT_PAR=par;for(const w of ['tx','txPrev','txHist'])GT.cur[w]=add[w].length?base[w].concat(add[w]):base[w]}
for(const w of ['tx','txPrev','txHist'])Object.defineProperty(S,w,{configurable:true,enumerable:true,get(){return GT.cur[w]},set(v){GT.base[w]=(Array.isArray(v)?v:[]).filter(t=>!t.manual);gtCalc()}});
gtCalc();
/* saldo contado: o que foi anotado depois da contagem sai do saldo */
function gtSaldo(){const b=S.bank,m=typeof extManual==='function'?extManual():null;if(!b||b.fonte!=='manual'||!m)return;const t0=Date.parse(m.at)||0;
 const g=S.gastos.filter(x=>(+x.at||0)>t0&&+x.v>0).reduce((a,x)=>a+(+x.v),0);b.conta=gtR2(m.v-g);b.gastoDesde=gtR2(g)}
if(typeof extSemBanco==='function'){const e0=extSemBanco;extSemBanco=function(){const r=e0.apply(this,arguments);try{gtSaldo()}catch(x){}return r}}
/* a categoria escolhida também vale pros tetos do app (comida, transporte, gasto em cuidado) */
{const k0=kind;kind=function(t){const k=CATX.ovr(t);if(k){const c=gcDe(k);return c&&c.kind||null}return k0(t)}}
{let sig='',sigP='';const liga=()=>{if(!root){setTimeout(liga,150);return}
  root.onSnapshot(()=>{const k=Object.keys((S.settings||{}).passou||{}).join('|')+'#'+((S.settings||{}).meusPix||[]).join('|');if(k===sigP)return;sigP=k;gtCalc();try{renderAll()}catch(x){}},()=>{});
  root.collection('gastos').onSnapshot(q=>{S.gastos=q.docs.map(d=>({...d.data(),id:d.id}));S.loaded.gastos=1;
   const s=S.gastos.map(g=>[g.id,g.v,g.on,g.cat,g.pago,g.at].join(':')).join('|');if(s===sig)return;sig=s;gtCalc();gtSaldo();try{renderAll()}catch(x){}
   try{if(window.VIO&&VIO.P&&(VIO.P.key==='resumo'||VIO.P.key==='historico'||VIO.P.key==='tetos')&&VIO.sh.classList.contains('on')&&VIO.P.reopen){VIO.P.replay=true;VIO.P.reopen()}}catch(x){}},()=>{S.loaded.gastos=1})};
 liga()}
const GTDB={
 async salva(g,id){if(!root)throw new Error('Ainda carregando, tenta em instantes.');const d={v:gtR2(g.v),nome:String(g.nome||'').trim().slice(0,60),cat:gcDe(g.cat)?g.cat:'outros',on:g.on||TODAY,pago:['dinheiro','pix','cartao'].includes(g.pago)?g.pago:'dinheiro',hora:g.hora||'',at:g.at||Date.now()};
  if(id)await root.collection('gastos').doc(id).set(d);else await root.collection('gastos').doc().set(d);return d},
 async apaga(id){if(root&&id)await root.collection('gastos').doc(id).delete()}};

/* ---------- telas ---------- */
(function(){const V=window.VIO;if(!V)return;const {VI,B,head,panel,row,V_page,PG,hap,cash,money,track,icon,MESL,eyeBtn}=V;
 const chip=(attr,on,lab)=>B(`${attr} aria-pressed="${!!on}"`,lab,'vchip'+(on?' on':''));
 const hhmm=()=>{const d=new Date();return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
 const ontem=()=>{const d=pd(TODAY);d.setDate(d.getDate()-1);return ymd(d)};
 // pelo nome, a categoria que o app escolheria (o mesmo jeito das saídas do banco)
 const sugere=nome=>{const n=String(nome||'').trim();if(n.length<3)return null;const t={type:'OUTFLOW',description:n,account_type:'CASH'};let c=null;try{c=V.txCat(t)}catch(x){}
  const k=c&&(c.grp==='cuid'?'cuid':GC_LAB[c.lab]);if(k)return k;const kk=kind(t);return kk==='comida'?'comida':kk==='transporte'?'transporte':null};
 const F={id:null,v:0,nome:'',cat:'',catEu:false,pago:'dinheiro',quando:'hoje',on:TODAY,at:0,hora:''};
 const zera=()=>Object.assign(F,{id:null,v:0,nome:'',cat:'',catEu:false,pago:S.bank&&S.bank.fonte==='pluggy'?'pix':'dinheiro',quando:'hoje',on:TODAY,at:0,hora:''});
 /* 1. o valor, no mesmo teclado do "Caiu dinheiro" */
 PG.gasto=function(o){if(!o||!o.volta)zera();if(typeof kp!=='object')return PG.gastoDet();
  V_page('gasto','Novo gasto',`<p class="kpt">Quanto você gastou?</p><div class="kpv" id="kpv"></div><p class="kph">Dinheiro vivo, ou Pix e cartão que o banco ainda não mostrou</p>
<div class="keys">${['1','2','3','4','5','6','7','8','9',',','0','<'].map(k=>`<button type="button" data-k="${k}" aria-label="${k==='<'?'Apagar':k}">${k==='<'?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M9 5h11v14H9l-6-7z"/><path d="m12 9 5 6M17 9l-5 6" stroke-linecap="round"/></svg>':k}</button>`).join('')}</div>
<div class="vbottom">${B('id="kpGo" data-gtvalor disabled','Continuar','vbtn p')}</div>`,{reopen:()=>PG.gasto({volta:1})});
  kp.on=true;kp.s=F.v>0?String(F.v.toFixed(2)).replace('.',',').replace(/,00$/,''):'';try{kpShow()}catch(x){}};
 /* 2. o que foi, a categoria, como pagou e quando */
 const le=()=>{const n=document.getElementById('gtNome');if(n)F.nome=n.value;const d=document.getElementById('gtDia');if(d&&d.value)F.on=d.value};
 PG.gastoDet=function(){const ed=!!F.id,cats=gcLista(),sug=!F.catEu?sugere(F.nome):null;if(!F.catEu)F.cat=sug||F.cat||'';
  const pagos=[['dinheiro','Dinheiro vivo'],['pix','Pix'],['cartao','Cartão']];
  const nota=S.bank&&S.bank.fonte==='manual'?'Sai do saldo que você contou, e o teto de hoje acompanha.':F.pago==='dinheiro'?'Não mexe no saldo do banco: é dinheiro que já tava na sua mão.':S.bank&&S.bank.fonte==='pluggy'?'Quando o banco mostrar esse gasto, eu junto os dois. Não conta duas vezes.':'Se você conectar o banco depois, eu junto os dois. Não conta duas vezes.';
  V_page('gastoDet',ed?'Editar gasto':'Novo gasto',`<button type="button" class="gt-v" data-gtv aria-label="Mudar o valor">${money(F.v,{k:'gtv'})}<span class="vsmall">${VI('edit',14)}Mudar o valor</span></button>
<label class="vfield">No quê?<input class="vin" id="gtNome" autocomplete="off" maxlength="60" placeholder="Ex.: padaria, feira, uber" value="${esc(F.nome)}"></label>
<div class="vfield">Categoria${F.cat&&!F.catEu?`<small class="gt-sug">${VI('sparkle',13)}Escolhi pelo nome. Toque em outra se não for.</small>`:''}<div class="gt-cats" role="group" aria-label="Categoria">${cats.map(c=>B(`data-gtcat="${c.k}" aria-pressed="${F.cat===c.k}"`,`${icon(c.ic,c.col)}<span>${esc(c.lab)}</span>`,'gt-cat'+(F.cat===c.k?' on':''))).join('')}</div></div>
<div class="vfield">Como pagou<div class="vseg vnchips gt-seg" role="group">${pagos.map(([k,l])=>chip(`data-gtpg="${k}"`,F.pago===k,l)).join('')}</div><small class="gt-nota">${esc(nota)}</small></div>
<div class="vfield">Quando<div class="vseg vnchips gt-seg" role="group">${chip('data-gtq="hoje"',F.quando==='hoje','Hoje')}${chip('data-gtq="ontem"',F.quando==='ontem','Ontem')}${chip('data-gtq="outro"',F.quando==='outro','Outro dia')}</div>
${F.quando==='outro'?`<input class="vin gt-dia" id="gtDia" type="date" max="${TODAY}" value="${esc(F.on)}" aria-label="Dia do gasto">`:''}</div>
<p class="verr" id="gtErr" role="alert"></p>
<div class="vbottom">${B('id="gtSalva"',ed?'Salvar':'Anotar gasto','vbtn p')}${ed?B('data-gtapaga','Apagar este gasto','vbtn s gt-apaga'):''}</div>`,{reopen:()=>PG.gastoDet()})};
 const salvar=async btn=>{le();const err=document.getElementById('gtErr'),fala=m=>{if(err)err.textContent=m;hap('warn')};
  if(!(F.v>0))return fala('Diga quanto foi.');if(!gcDe(F.cat))return fala('Escolha a categoria.');
  if(F.quando==='hoje')F.on=TODAY;else if(F.quando==='ontem')F.on=ontem();
  if(!/^\d{4}-\d{2}-\d{2}$/.test(F.on)||F.on>TODAY)return fala('Escolha um dia até hoje.');
  btn.disabled=true;const ed=!!F.id,c=gcDe(F.cat);
  try{await GTDB.salva({...F,at:F.at||Date.now(),hora:F.hora||(F.on===TODAY?hhmm():'')},F.id)}catch(x){btn.disabled=false;return fala(x&&x.message&&/carregando/i.test(x.message)?x.message:'Não salvou agora. Tenta de novo.')}
  hap('ok');kp.on=false;closeSheet();
  setTimeout(()=>{let m=(ed?'Salvo: ':'Anotado: ')+cash(F.v,true)+' em '+c.lab;try{const t=V.teto();if(t&&t.pronto&&F.on===TODAY&&c.tipo==='livre')m+=t.zero?' · hoje é dia zero':' · livre hoje: '+cash(t.livre,true)}catch(x){}toast(m)},260)};
 /* trocar a categoria de uma saída do banco */
 const CF={id:'',sempre:true};
 PG.gtCat=function(id){const t=S.tx.find(x=>txKey(x)===String(id));if(!t)return;if(CF.id!==id){CF.id=id;CF.sempre=!gtPixPessoa(t)}
  const cur=CATX.key(t),loja=gtLoja(t),s=S.settings||{},tem=!!((s.catTx||{})[gtId(t)]||(s.catLoja||{})[loja]),nome=(()=>{try{return V.txName(t)}catch(x){return nameOf(t)}})();
  V_page('gtcat','Categoria',`<p class="vlead" style="margin-top:4px">${esc(nome)} · ${cash(val(t))}</p>
${panel(gcLista().map(c=>B(`data-gtpick="${c.k}" aria-pressed="${cur===c.k}"`,`${icon(c.ic,c.col)}<span class="info"><strong>${esc(c.lab)}</strong><small>${esc(c.ex)}</small></span>${cur===c.k?`<span class="gt-ok">${VI('check',18)}</span>`:''}`,'vrow gt-pick'+(cur===c.k?' on':''))).join(''))}
<label class="vrow gt-sempre"><span class="info"><strong>Sempre que for ${esc(nome)}</strong><small>${CF.sempre?'As outras saídas dessa loja também mudam.':'Muda só esta saída.'}</small></span><input type="checkbox" class="sw" id="gtSempre" role="switch"${CF.sempre?' checked':''}></label>
${tem?`<div class="vbottom">${B('data-gtauto','Voltar pro que o app escolhia','vbtn s')}</div>`:''}`,{reopen:()=>PG.gtCat(id)})};
 const salvaCat=async(id,k)=>{const t=S.tx.find(x=>txKey(x)===String(id));if(!t)return;
  if(t.manual){const g=S.gastos.find(x=>x.id===t.gid);if(g)await GTDB.salva({...g,cat:k},g.id)}
  else{const s=S.settings||{},tx={...(s.catTx||{})},lj={...(s.catLoja||{})},tid=gtId(t),loja=gtLoja(t);
   // no cuidado, quem recebe vira um código: o nome não fica guardado nos dados (web/cuidado.js)
   const cui=window.CUIDADO&&CF.sempre&&k!=null?(k==='cuid'?CUIDADO.patchPoe(t):CUIDADO.patchTira(t)):{};
   if(k==null||(k==='cuid'&&cui.cuidado)){delete tx[tid];delete lj[loja]}else if(CF.sempre&&loja){lj[loja]=k;delete tx[tid]}else tx[tid]=k;
   const corta=o=>Object.fromEntries(Object.entries(o).slice(-300));await saveSettings({...cui,catTx:corta(tx),catLoja:corta(lj)})}
  hap('ok');toast(k==null?'Voltou pro automático':'Agora é '+gcDe(k).lab);setTimeout(()=>{try{PG.movimento(id)}catch(x){}},120)};
 /* a página da movimentação: categoria pra trocar; o gasto anotado ainda dá pra editar ou apagar */
 const mov0=PG.movimento;PG.movimento=function(id){mov0.apply(this,arguments);const t=S.tx.find(x=>txKey(x)===String(id));if(!t)return;
  const sb=V.sb,bt=sb.querySelector('.vbottom');
  if(t.type==='OUTFLOW'&&!t.internal&&!isDep(t)){const c=V.txCat(t),box=document.createElement('div');box.className='gt-movcat';
   box.innerHTML=panel(row(`data-gtcatmov="${esc(String(id))}"`,c.ic,'Categoria: '+esc(c.lab),t.manual?'Toque pra trocar':CATX.ovr(t)?'Você escolheu · toque pra trocar':'O app escolheu · toque pra trocar','',c.col));
   const f=sb.querySelector('.vfacts');if(f){f.querySelectorAll('.vline').forEach(l=>{const n=l.querySelector('span');if(n&&n.textContent.trim()==='Categoria')l.remove()});f.before(box)}else if(bt)bt.before(box)}
  if(t.manual&&bt){bt.innerHTML=B(`data-gted="${esc(t.gid)}"`,VI('edit',18)+'Editar','vbtn p')+B(`data-gtdel="${esc(t.gid)}"`,'Apagar','vbtn s gt-apaga');
   const n=document.createElement('p');n.className='vfine';n.style.margin='14px 2px 0';n.textContent=t.pago==='dinheiro'?'Você anotou na mão. Dinheiro vivo não passa pelo banco.':'Você anotou na mão. Quando o banco mostrar essa saída, ela entra no lugar desta.';bt.before(n)}};
 /* o + ganha o gasto, primeiro da lista */
 const add0=PG.adicionar;PG.adicionar=function(){add0.apply(this,arguments);const p=V.sb.querySelector('.vpanel');if(!p||p.querySelector('[data-gtnovo]'))return;
  p.insertAdjacentHTML('afterbegin',row('data-gtnovo','wallet','Novo gasto','Dinheiro vivo ou o que o banco não mostrou','','#f7aa81'))};
 /* gastos por categoria, cada uma contra o seu teto */
 PG.resumo=function(){const g=gtGastoMes(),tt=gtTetos(),G={};
  for(const t of S.tx){if(t.type!=='OUTFLOW'||t.internal||isDep(t)||String(t.date).slice(0,7)!==YM)continue;const k=CATX.key(t);(G[k]=G[k]||{c:gcDe(k)||gcDe('outros'),v:0,n:0}).v+=val(t);G[k].n++}
  const cats=Object.entries(G).map(([k,x])=>({k,...x})).sort((a,b)=>b.v-a.v),tot=cats.reduce((a,x)=>a+x.v,0);let acc=0;
  const grid=cats.map(x=>{const st=Math.round(acc*100/(tot||1));acc+=x.v;const en=Math.round(acc*100/(tot||1));return Array.from({length:en-st},()=>`<i style="background:${V.hide()?'#342f40':x.c.col}"></i>`).join('')}).join('');
  const linha=x=>{const cap=['comida','transporte'].includes(x.k)?0:tt[x.k]||0,pct=(x.v*100/(tot||1)).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1})+'% das saídas';
   if(!cap)return row(`data-gtteto="${x.k}"`,x.c.ic,esc(x.c.lab),V.hide()?'••••':pct,cash(x.v),x.c.col,false);
   const over=x.v>cap+.004;return B(`data-gtteto="${x.k}"`,`${icon(x.c.ic,x.c.col)}<span class="info"><strong>${esc(x.c.lab)}</strong><small class="${over?'vcoral':''}">${cash(x.v)} de ${cash(cap)}${over?' · passou '+cash(x.v-cap):' · sobra '+cash(cap-x.v)}</small>${track(x.v/cap*100,over?'over':'')}</span>`,'vrow vcat')};
  // teto sem gasto ainda no mês também aparece (comida: o que conta é a soma de delivery, mercado e alimentação)
  const sem=Object.keys(tt).filter(k=>!G[k]&&k!=='comida'&&k!=='transporte'&&k!=='cuid').map(k=>({k,c:gcDe(k),v:0}));
  const ritmo=['comida','transporte'].filter(k=>tt[k]).map(k=>{const v=gtUsado(k,g),cap=tt[k],over=v>cap+.004,c=gcDe(k);
   return B(`data-gtteto="${k}"`,`${icon(k==='comida'?'food':c.ic,c.col)}<span class="info"><strong>${k==='comida'?'Comida (tudo)':esc(c.lab)}</strong><small class="${over?'vcoral':''}">${cash(v)} de ${cash(cap)}${over?' · passou':''}${k==='comida'?' · delivery, mercado e comer fora':''}</small>${track(v/cap*100,over?'over':'')}</span>`,'vrow vcat')}).join('');
  V_page('resumo','Gastos por categoria',`<p class="vsmall">Saídas registradas · ${MESL[NOW.getMonth()]}</p>${money(tot,{k:'resumo'})}<div class="vgrid100" aria-hidden="true">${grid||Array.from({length:100},()=>'<i></i>').join('')}</div><p class="vfine">Cada ponto representa cerca de 1% das saídas.</p>
${ritmo?head('No ritmo do teto de hoje')+panel(ritmo):''}
${head('Por categoria','data-vpage="tetos"','Tetos')}${panel(cats.map(linha).join('')+sem.map(linha).join('')||'<p class="vempty">Sem saídas neste mês.</p>')}
<p class="vfine gt-fim">${VI('sparkle',14)}Categoria errada? Abra a movimentação e troque. Vale pra loja inteira, se quiser.</p>
<div class="vbottom">${B('data-gtnovo','Anotar um gasto','vbtn p')}${B('data-vpage="historico"','Ver movimentações','vbtn s')}</div>`,{reopen:PG.resumo,right:eyeBtn()})};
 /* tetos do mês: um por categoria */
 PG.tetos=function(){const tt=gtTetos(),g=gtGastoMes();
  const lin=(k,nome,sub)=>{const c=gcDe(k)||gcCuid(),cap=tt[k]||0,v=gtUsado(k,g),over=cap&&v>cap+.004;
   return B(`data-gtteto="${k}"`,`${icon(k==='comida'?'food':c.ic,c.col)}<span class="info"><strong>${esc(nome||c.lab)}</strong><small class="${over?'vcoral':''}">${cap?`${cash(v)} de ${cash(cap)}${over?' · passou':''}`:esc(sub||'Sem teto · toque pra pôr')}</small>${cap?track(v/cap*100,over?'over':''):''}</span>${VI('next',16)}`,'vrow vcat')};
  const outras=GC.filter(c=>!['comida','transporte','mercado'].includes(c.k)).map(c=>lin(c.k,c.k==='delivery'?'Delivery (dentro da comida)':c.lab)).join('');
  V_page('tetos','Tetos do mês',`<p class="vlead" style="margin-top:4px">Quanto você quer gastar em cada coisa por mês. Passou, eu aviso. Nada é bloqueado.</p>
${head('Fazem o teto de hoje')}${panel(lin('comida','Comida','Delivery, mercado e comer fora')+lin('transporte'))}
<p class="vfine" style="margin:10px 2px 0">O teto de hoje divide o que sobra de comida e transporte pelos dias que faltam no mês, sem passar do dinheiro que existe.</p>
${head('Só acompanham')}${panel(outras+(cuidBusca()?lin('cuid',null,'Só você vê'):''))}`,{reopen:PG.tetos,right:eyeBtn()})};
 PG.tetoCat=function(k){const c=gcDe(k)||(k==='cuid'?gcCuid():null);if(!c)return;const cap=gtTetos()[k]||0,v=gtUsado(k,gtGastoMes());
  const nome=k==='comida'?'Comida':k==='delivery'?'Delivery':c.lab;
  V_page('teto:'+k,'Teto de '+nome.toLowerCase(),`<div class="vpay">${icon(k==='comida'?'food':c.ic,c.col)}<h2>${esc(nome)}</h2><small class="vsmall">${MESL[NOW.getMonth()]}: ${cash(v)} até agora</small></div>
<label class="vfield">Teto do mês<input class="vin" id="gtTetoV" inputmode="decimal" placeholder="R$ 0" value="${cap?esc(cap.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})):''}"></label>
${k==='comida'?'<p class="vfine" style="margin:10px 2px 0">Soma delivery, mercado e comer fora. Junto com o transporte, faz o ritmo do teto de hoje.</p>':k==='transporte'?'<p class="vfine" style="margin:10px 2px 0">Junto com a comida, faz o ritmo do teto de hoje.</p>':k==='delivery'?'<p class="vfine" style="margin:10px 2px 0">Fica dentro do teto da comida: serve pra segurar o delivery.</p>':''}
<p class="verr" id="gtTetoErr" role="alert"></p>
<div class="vbottom">${B(`data-gttetosalva="${k}"`,'Salvar teto','vbtn p')}${cap&&!['comida','transporte'].includes(k)?B(`data-gttetotira="${k}"`,'Tirar o teto','vbtn s'):''}</div>`,{reopen:()=>PG.tetoCat(k)})};
 const salvaTeto=async(k,v)=>{const s=S.settings||{};
  if(GT_BUD.includes(k))await saveSettings({budgets:{...sett().budgets,[k]:v}});
  else{const o={...(s.tetosCat||{})};if(v>0)o[k]=v;else delete o[k];await saveSettings({tetosCat:o})}
  hap('ok');toast(v>0?'Teto salvo: '+cash(v,true)+' no mês':'Teto tirado');setTimeout(()=>{try{PG.tetos()}catch(x){}},120)};

 document.addEventListener('click',async e=>{const t=e.target.closest&&e.target.closest('[data-gtnovo],[data-gtvalor],[data-gtv],[data-gtcat],[data-gtpg],[data-gtq],#gtSalva,[data-gtapaga],[data-gtcatmov],[data-gtpick],[data-gtauto],[data-gted],[data-gtdel],[data-gtteto],[data-gttetosalva],[data-gttetotira]');if(!t)return;
  const ds=t.dataset;
  e.preventDefault();e.stopImmediatePropagation();
  if(ds.gtnovo!=null){hap('leve');PG.gasto();return}
  if(ds.gtvalor!=null){const v=num(kp.s);if(!(v>0)){hap('warn');return}F.v=gtR2(v);kp.on=false;hap('leve');PG.gastoDet();return}
  if(ds.gtv!=null){le();PG.gasto({volta:1});return}
  if(ds.gtcat!=null){le();F.cat=ds.gtcat;F.catEu=true;hap('sel');PG.gastoDet();return}
  if(ds.gtpg!=null){le();F.pago=ds.gtpg;hap('sel');PG.gastoDet();return}
  if(ds.gtq!=null){le();F.quando=ds.gtq;if(ds.gtq==='outro'&&(F.on===TODAY))F.on=ontem();hap('sel');PG.gastoDet();setTimeout(()=>{const d=document.getElementById('gtDia');if(d)d.focus()},80);return}
  if(t.id==='gtSalva'){salvar(t);return}
  if(ds.gtapaga!=null||ds.gtdel!=null){const id=ds.gtdel||F.id;if(!id)return;t.disabled=true;
   try{await GTDB.apaga(id)}catch(x){t.disabled=false;toast('Não apagou agora. Tenta de novo.');return}hap('ok');closeSheet();setTimeout(()=>toast('Gasto apagado'),260);return}
  if(ds.gted!=null){const g=S.gastos.find(x=>x.id===ds.gted);if(!g)return;Object.assign(F,{id:g.id,v:+g.v,nome:g.nome||'',cat:g.cat,catEu:true,pago:g.pago||'dinheiro',on:g.on||TODAY,at:g.at||0,hora:g.hora||'',quando:g.on===TODAY?'hoje':g.on===ontem()?'ontem':'outro'});hap('leve');PG.gastoDet();return}
  if(ds.gtcatmov!=null){hap('leve');PG.gtCat(ds.gtcatmov);return}
  if(ds.gtpick!=null){t.disabled=true;const sw=document.getElementById('gtSempre');if(sw)CF.sempre=sw.checked;await salvaCat(CF.id,ds.gtpick);return}
  if(ds.gtauto!=null){await salvaCat(CF.id,null);return}
  if(ds.gtteto!=null){hap('leve');PG.tetoCat(ds.gtteto);return}
  if(ds.gttetosalva!=null){const el=document.getElementById('gtTetoV'),v=gtR2(num(el?el.value:''));const k=ds.gttetosalva;
   if(!(v>0)&&['comida','transporte'].includes(k)){const er=document.getElementById('gtTetoErr');if(er)er.textContent='Diga quanto, por mês.';hap('warn');return}
   t.disabled=true;await salvaTeto(k,v>0?v:0);return}
  if(ds.gttetotira!=null){t.disabled=true;await salvaTeto(ds.gttetotira,0);return}},true);
 // no Teto do mês, a categoria abre o teto dela (na janela, antes do aviso antigo que só mostrava o valor)
 window.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-vcap]');if(!t)return;e.preventDefault();e.stopImmediatePropagation();hap('leve');PG.tetoCat(t.dataset.vcap)},true);
 document.addEventListener('change',e=>{if(e.target&&e.target.id==='gtSempre'){CF.sempre=e.target.checked;const s=e.target.closest('.gt-sempre');const sm=s&&s.querySelector('small');if(sm)sm.textContent=CF.sempre?'As outras saídas dessa loja também mudam.':'Muda só esta saída.';hap('sel')}});
 // enquanto digita o nome, a categoria sugerida acompanha (sem redesenhar a página toda)
 document.addEventListener('input',e=>{if(!e.target||e.target.id!=='gtNome'||F.catEu)return;F.nome=e.target.value;const k=sugere(F.nome);if(!k||k===F.cat)return;F.cat=k;
  document.querySelectorAll('[data-gtcat]').forEach(b=>{const on=b.dataset.gtcat===k;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))})});
 document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target&&e.target.id==='gtNome'){e.preventDefault();e.target.blur()}});
 // no teclado do valor, Enter continua (o Enter do "Caiu dinheiro" dividiria a entrada)
 document.addEventListener('keydown',e=>{if(e.key!=='Enter'||!kp.on||!V.P||V.P.key!=='gasto')return;e.preventDefault();e.stopImmediatePropagation();const b=document.querySelector('[data-gtvalor]');if(b&&!b.disabled)b.click()},true);
})();
if(window.GWdev)setTimeout(()=>{if(window.GWdev)window.GWdev.gasto={catx:CATX,par:()=>({...GT_PAR}),gastos:()=>S.gastos,salva:(g,id)=>GTDB.salva(g,id),tetos:()=>gtTetos(),mes:()=>gtGastoMes(),
 novo:()=>VIO.PG.gasto(),spent:()=>spent(),resumo:()=>VIO.PG.resumo(),tetosPg:()=>VIO.PG.tetos(),cat:id=>VIO.PG.gtCat(id)}},0);
