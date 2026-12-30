/* ================= DESATOU · sem banco conectado: extrato em arquivo e saldo contado =================
   Quem não quer (ou não consegue) conectar o banco entra mesmo assim. O app usa:
   - o extrato que a pessoa manda (OFX ou CSV, conta ou cartão, de pessoa ou de empresa). Fica na coleção
     "extrato", um documento por conta, e entra no cofre quando ele está ligado;
   - ou o saldo que ela contou (settings.saldoManual), até mandar um extrato ou conectar o banco.
   O que vem do arquivo entra no mesmo formato do banco conectado: teto, Dia Zero, gastos e o Dito funcionam
   igual. Roda dentro do bloco principal do app, antes de bancos.js. */
S.extrato=S.extrato||[];S.txPrev=S.txPrev||[];S.txHist=S.txHist||[];
const extUp=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase();
/* categorias pelo texto da movimentação (o arquivo não traz categoria), nos mesmos nomes do banco conectado */
const EXT_CAT=[
 [/FATURA|PAGTO CARTAO|PAGAMENTO (DE |DO )?CARTAO|PGTO FATURA/,'Credit card payment'],
 [/APLICACAO|RESGATE|\bCDB\b|\bRDB\b|POUPANCA|CAIXINHA|TESOURO|INVESTIMENTO|RENDIMENTO/,'Investments & Savings'],
 [/IFOOD|IFD\*|RAPPI|DELIVERY|RESTAUR|LANCHONE|PADARIA|PIZZ|BURGUER|BURGER|\bACAI|SUPERMERC|HIPERMERC|MERCADO(?! ?(LIVRE|PAGO))|ATACAD|ASSAI|HORTIFRUT|ACOUGUE|CAFETERIA|SORVET/,'Food & Groceries'],
 [/\bUBER\b|99 ?(POP|APP|TAXI|TECNOLOGIA)|CABIFY|INDRIVE|POSTO |COMBUST|SHELL|IPIRANGA|PETROBRAS|ESTACION|PARKING|PEDAG|SEM PARAR|CONECTCAR|VELOE|\bMETRO\b|ONIBUS|BILHETE|RIOCARD|LATAM|GOL LINHAS|AZUL LINHAS|HOTEL|POUSADA|AIRBNB|BOOKING/,'Transport & Travel'],
 [/NETFLIX|SPOTIFY|DISNEY|\bHBO\b|\bMAX\b|PRIME VIDEO|AMAZON PRIME|APPLE\.COM|APPLE COM|ICLOUD|GOOGLE ONE|GOOGLE STORAGE|YOUTUBE|DEEZER|GLOBOPLAY|PARAMOUNT|CRUNCHYROLL|TELECINE|CHATGPT|OPENAI|ANTHROPIC|ADOBE|CANVA|MICROSOFT|XBOX|PLAYSTATION|\bPSN\b|NINTENDO|STEAM|KINDLE|AUDIBLE|DUOLINGO|TINDER|LINKEDIN|DROPBOX/,'Online Platforms & Leisure'],
 [/SALARIO|PROVENTOS|FOLHA DE PAG|ADIANTAMENTO SALARIAL/,'Income & Payments'],
 [/TARIFA|\bIOF\b|JUROS|ENCARGO|ANUIDADE|MULTA/,'Fees & Charges'],
 [/ENERGIA|\bLUZ\b|\bENEL\b|CEMIG|COPEL|CPFL|LIGHT S|SABESP|COPASA|SANEPAR|\bAGUA\b|INTERNET|\bVIVO\b|\bCLARO\b|\bTIM\b|ALUGUEL|CONDOMIN|COMGAS/,'Home & Life'],
 [/\bPIX\b|\bTED\b|\bDOC\b|TRANSF/,'Transfers'],
 [/MAGAZINE|AMERICANAS|SHOPEE|SHEIN|MERCADO ?LIVRE|AMAZON|ALIEXPRESS|RENNER|RIACHUELO|\bC&A\b|ZARA|CENTAURO|NETSHOES|\bLOJA/,'Personal Shopping']];
function extCat(desc,out){const d=extUp(desc);for(const [re,c] of EXT_CAT){if(re.test(d)){if(!out&&!/Income|Transfers|Investments|Credit card/.test(c))continue;return c}}return null}
/* cada conta do arquivo vira um banco da lista: o nome do banco, o final da conta e a data do extrato */
const extNome=d=>(d.inst||'Extrato')+(d.final?' final '+d.final:'');
/* hist: o extrato é só histórico, porque o banco dele já está conectado. Não vira conta na lista, não soma saldo, e as movimentações entram
   só onde o banco não chega (web/recap.js) */
const extVivos=()=>(S.extrato||[]).filter(d=>d&&Array.isArray(d.t)&&!d.hist),extHists=()=>(S.extrato||[]).filter(d=>d&&Array.isArray(d.t)&&d.hist);
function extBancos(){return extVivos().sort((a,b)=>(b.em||0)-(a.em||0)).map(d=>{const id='arq-'+d.id,cartao=d.tipo==='cartao';
 return {id,doc:d.id,inst:d.inst||'Extrato',nome:extNome(d),final:d.final||'',tipo:cartao?'cartao':'conta',arquivo:true,dados:true,problema:'',
  conta:cartao?0:(+d.saldo||0),semSaldo:!cartao&&d.saldo==null,poup:0,contaAt:d.saldoEm||d.ate||null,de:d.de||null,ate:d.ate||null,em:+d.em||0,n:(d.t||[]).length,
  cartoes:cartao?[{id,nome:'Cartão'+(d.final?' final '+d.final:''),used:Math.abs(+d.saldo||0),limit:0,inst:d.inst||'Extrato'}]:[],syncedAt:null,caix:0}})}
/* as movimentações do arquivo no formato do banco conectado */
function extTxDe(d){const id='arq-'+d.id,cartao=d.tipo==='cartao';
 return (d.t||[]).map(x=>{const v=+x[2]||0,desc=String(x[3]||'Movimentação'),out=v<0;
  return {transaction_id:id+'-'+x[0],account_id:id,type:out?'OUTFLOW':'INFLOW',amount:Math.abs(v),local_currency_amount:Math.abs(v),currency:'BRL',description:desc,
   date:x[1],transacted_at:x[1]+'T12:00:00-03:00',category:extCat(desc,out),subcategory:null,operation_type:null,status:'POSTED',payment_type:null,
   account_type:cartao?'CREDIT':'BANK',connection_id:id,institution:d.inst||'Extrato',arquivo:true}})}
/* dinheiro que só muda de lugar, com a mesma regra do servidor (na dúvida, não marca):
   - pagamento chegando num cartão do arquivo: não é entrada;
   - saída que paga fatura, quando tem cartão na lista: não soma duas vezes;
   - Pix/TED entre duas contas da pessoa (uma delas do arquivo): mesmo valor, até 1 dia, e o banco escreveu
     que é entre contas da mesma pessoa. */
const EXT_TRANSF=t=>t.category==='Transfers'||/\bPIX\b|\bTED\b|\bDOC\b|TRANSF/.test(extUp(t.description));
const EXT_MINHA=/MESMA TITULAR|ENTRE CONTAS|CONTA PROPRIA|PROPRIA CONTA|TRANSFERENCIA PROPRIA|ENTRE MINHAS|MESMO TITULAR/;
function extMarca(all){const cartoes=new Set(all.filter(t=>t.account_type==='CREDIT').map(t=>t.account_id));
 for(const t of all){if(!t.arquivo||t.internal)continue;const d=extUp(t.description);
  if(t.account_type==='CREDIT'&&t.type==='INFLOW'&&/PAGAMENTO|PAGTO|PGTO|CREDITO DE PAG/.test(d)){t.dir='in';t.type='TRANSFER';t.internal='fatura';continue}
  if(t.account_type==='BANK'&&t.type==='OUTFLOW'&&cartoes.size&&(t.category==='Credit card payment'||/FATURA/.test(d))){t.dir='out';t.internal='fatura'}}
 const outs=all.filter(t=>t.type==='OUTFLOW'&&t.account_type==='BANK'&&!t.internal&&EXT_TRANSF(t)),ins=all.filter(t=>t.type==='INFLOW'&&t.account_type==='BANK'&&!t.internal&&EXT_TRANSF(t)),usado=new Set();
 for(const o of outs){const m=ins.find(i=>!usado.has(i)&&i.account_id!==o.account_id&&(i.arquivo||o.arquivo)&&Math.abs(i.local_currency_amount-o.local_currency_amount)<.005
   &&Math.abs(Date.parse(i.date)-Date.parse(o.date))<=864e5&&(EXT_MINHA.test(extUp(o.description))||EXT_MINHA.test(extUp(i.description))));
  if(!m)continue;usado.add(m);
  for(const [a,b,dir] of [[o,m,'out'],[m,o,'in']]){a.dir=dir;a.type='TRANSFER';a.internal='contas';a.pair=b.transaction_id}}
 return all}
/* em qual janela cada movimentação mora: S.tx é o mês (desde TXFROM), S.txPrev o mês passado, S.txHist o resto */
const extJanela=t=>{const d=String(t.date).slice(0,10);return d>=TXFROM?'tx':d>=PM.start?'prev':'hist'};
let EXT_TX=null,EXT_SIG='';
function extTodas(){const l=extVivos(),sig=l.map(d=>d.id+':'+(d.em||0)+':'+((d.t||[]).length)).join('|');if(EXT_TX&&sig===EXT_SIG)return EXT_TX;
 EXT_SIG=sig;EXT_TX=l.flatMap(extTxDe);return EXT_TX}
/* as movimentações do histórico, já marcadas (fatura paga e Pix entre as contas da pessoa não contam duas vezes) */
let EXT_H=null,EXT_HS='';
function extHistorico(){const l=extHists(),sig=l.map(d=>d.id+':'+(d.em||0)+':'+((d.t||[]).length)).join('|');if(EXT_H&&sig===EXT_HS)return EXT_H;EXT_HS=sig;EXT_H=extMarca(l.flatMap(extTxDe));return EXT_H}
/* junta o que veio do banco conectado com o arquivo, na janela certa (sem repetir se rodar de novo) */
function extPoe(lista,qual){const base=(lista||[]).filter(t=>!t.arquivo),add=extTodas().filter(t=>extJanela(t)===qual).map(t=>({...t}));
 return add.length?extMarca(base.concat(add)):base}
const extManual=()=>{const m=(S.settings||{}).saldoManual;return m&&Number.isFinite(+m.v)&&m.at?{v:+m.v,at:m.at}:null};
/* sem banco conectado: o extrato manda; sem extrato, o saldo contado; sem nada, "conecte o banco" */
function extSemBanco(xb,aviso){const m=extManual();
 if(xb.length){const cards=xb.flatMap(b=>b.cartoes),contas=xb.filter(b=>b.tipo==='conta'),n=xb.length,sum=(l,f)=>l.reduce((s,x)=>s+f(x),0);
  const semSaldo=contas.length>0&&contas.every(b=>b.semSaldo);
  S.bank={status:'ok',fonte:'arquivo',inst:n>1?n+' contas':xb[0].inst,cid:null,conta:semSaldo&&m?m.v:sum(contas,b=>b.conta),contaAt:contas.map(b=>b.contaAt).filter(Boolean).sort().pop()||null,
   cardUsed:sum(cards,c=>c.used),cardLimit:0,cardId:(cards[0]||{}).id,cards,syncedAt:null,caix:0,bancos:xb,n,warn:aviso||'',semSaldo:semSaldo&&!m,manualAt:semSaldo&&m?m.at:null,
   arquivoAte:xb.map(b=>b.ate).filter(Boolean).sort().pop()||null};
  const all=extMarca(extTodas().map(t=>({...t})));
  S.tx=all.filter(t=>extJanela(t)==='tx');S.txPrev=all.filter(t=>extJanela(t)==='prev');S.txHist=all.filter(t=>extJanela(t)==='hist');
  S.txOk=S.prevOk=S.histOk=S.billsOk=S.invOk=true;S.bills=[];return}
 if(m){S.bank={status:'ok',fonte:'manual',inst:'Você contou',cid:null,conta:m.v,contaAt:m.at,manualAt:m.at,cardUsed:0,cardLimit:0,cards:[],syncedAt:null,caix:0,bancos:[],n:0,warn:aviso||''};
  S.tx=[];S.txPrev=[];S.txHist=[];S.txOk=S.prevOk=S.histOk=S.billsOk=S.invOk=true;S.bills=[];return}
 S.bank={status:'noconn'};S.tx=[];S.bills=[]}
/* o mês passado do banco conectado também recebe o arquivo */
{const lp0=loadPrev;loadPrev=async function(){await lp0();if(S.bank.fonte==='pluggy'&&S.prevOk){S.txPrev=extPoe(S.txPrev,'prev');S.txHist=extPoe(S.txHist,'hist')}}}

/* guardar: lê o arquivo, junta com a mesma conta se ela já existe, e salva cada conta como um documento */
const EXT={
 async ler(file){if(!file)throw new Error('Escolha o arquivo do extrato.');if(file.size>12e6)throw Object.assign(new Error('Arquivo grande demais. Exporte em partes, um ano por vez.'),{amigavel:true});
  const buf=await file.arrayBuffer();return EXTLER.ler(new Uint8Array(buf),file.name||'',TODAY)},
 async salvar(r,extra){if(!root)throw new Error('Ainda carregando, tenta em instantes.');let n=0;
  for(const c0 of r.contas){const c={...c0,...((extra&&extra[n])||{})};n++;const k=EXTLER.chave(c),velho=(S.extrato||[]).find(d=>EXTLER.chave(d)===k);
   const doc=velho?EXTLER.junta(velho,c,TODAY):c,id=velho?velho.id:null,data={inst:doc.inst||'Extrato',tipo:doc.tipo,final:doc.final||'',saldo:doc.saldo==null?null:+doc.saldo,saldoEm:doc.saldoEm||null,de:doc.de,ate:doc.ate,em:Date.now(),arq:r.formato,t:doc.t,...(doc.hist?{hist:true}:{})};
   await (id?root.collection('extrato').doc(id).set(data):root.collection('extrato').doc().set(data))}
  return n},
 async apagar(docId){if(!root||!docId)return;await root.collection('extrato').doc(docId).delete()},
 async saldo(v){if(!root||!S.settingsFresh)throw new Error('Ainda carregando, tenta em instantes.');await root.update({saldoManual:{v:Math.round(v*100)/100,at:new Date().toISOString()}})},
 async semSaldo(){if(root&&S.settingsFresh)await root.update({saldoManual:null})},
 manual:extManual,bancos:extBancos};
window.EXT=EXT;
/* quando o extrato ou o saldo contado mudam, o banco é relido (o resto do app vê os números novos) */
{let sig='#',tm=0;const olha=()=>{const m=extManual(),s=extVivos().map(d=>d.id+':'+(d.em||0)).join('|')+'#'+(m?m.v+'@'+m.at:'');
  if(s===sig)return;sig=s;clearTimeout(tm);
  tm=setTimeout(function vai(){if(S.bank.status==='loading'){tm=setTimeout(vai,700);return}EXT_TX=null;loadBank()},250)};
 const liga=()=>{if(!root){setTimeout(liga,150);return}
  root.collection('extrato').onSnapshot(q=>{S.extrato=q.docs.map(d=>({...d.data(),id:d.id}));S.loaded.extrato=1;olha()},()=>{S.loaded.extrato=1});
  root.onSnapshot(()=>olha(),()=>{})};
 liga()}
