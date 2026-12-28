/* ================= DESATOU · vários bancos =================
   Até 3 bancos (1 no grátis). O servidor junta contas, cartões, faturas, caixinhas e movimentações
   e marca o dinheiro que só muda de lugar (Pix entre contas da pessoa, pagamento de fatura),
   pra nada contar duas vezes. Aqui o app soma os saldos e guarda o que é de cada banco.
   Roda dentro do bloco principal do app, depois do patch, antes do visual Violeta. */
const BANK_FREE=1,BANK_MAX=3;
const bankInst=c=>(c&&c.institution&&(c.institution.display_name||c.institution.name))||'Banco';
const billOf=b=>{const paid=(b.payments||[]).reduce((a,p)=>a+(+p.amount||0),0),total=+b.total_amount||0;
 return {id:b.bill_id,acc:b.account_id,inst:b.institution||'',card:b.card_name||'',due:String(b.due_date).slice(0,10),total,paid,open:Math.max(0,total-paid),min:+b.minimum_amount||0}};
/* a fatura mais recente de cada cartão; a que pede atenção primeiro vem na frente */
function billsInfo(){const by={};for(const b of S.bills||[]){const k=b.account_id||'_';if(!by[k]||String(b.due_date).localeCompare(String(by[k].due_date))>0)by[k]=b}
 return Object.values(by).map(billOf).sort((a,b)=>(b.open>.5)-(a.open>.5)||a.due.localeCompare(b.due))}
const billName=b=>b.card&&!/^cart[aã]o/i.test(b.card)?b.card:(b.inst||'cartão');
billInfo=function(){return billsInfo()[0]||null};
/* troféu "Fatura inteira": vale quando todos os cartões pagaram a fatura inteira */
cqBillFull=function(){const pdOf=b=>(b.payments||[]).reduce((a,p)=>a+(+p.amount||0),0),by={};
 for(const b of S.bills||[])if(+b.total_amount>0)(by[b.account_id||'_']=by[b.account_id||'_']||[]).push(b);
 const g=Object.values(by);if(!g.length)return false;
 return g.every(bs=>{bs.sort((a,b)=>String(b.due_date).localeCompare(String(a.due_date)));const due=bs.find(b=>String(b.due_date).slice(0,10)<=TODAY);
  if(due&&pdOf(due)>=+due.total_amount-1)return true;return bs.some(b=>String(b.due_date).slice(0,10)>TODAY&&pdOf(b)>=+b.total_amount-1)})};
/* agenda: uma linha por fatura aberta */
itemsBetween=function(from,to){let r=[];for(const a of S.agenda)r=r.concat(occ(a,from,to));
 const l=billsInfo();for(const b of l){if(!(b.open>.5))continue;const d=pd(b.due);if(d>=from&&d<=to)r.push({id:'_bill',title:l.length>1?'Fatura '+billName(b):'Fatura do cartão',amount:b.open,kind:'pagar',on:b.due,bill:true,acc:b.acc})}
 return r.sort((a,b)=>a.on.localeCompare(b.on))};
/* lê todos os bancos de uma vez; um banco fora do ar não derruba os outros */
loadBank=async function(retried){if(S.bank.status==='loading')return;const keep={...S.bank};S.bank={...keep,status:'loading'};renderBank();
 try{mcp=mcp||await claude.use('mcp');if(!mcp){S.bank={status:'off'};return renderAll()}
  const force=!!S.bankForce;S.bankForce=false;
  const con=await call('list_connections',force?{atualizar:true}:{}),items=con.items||[],xb=extBancos();
  if(!items.length){extSemBanco(xb);return renderAll()}
  const acc=await call('open_finance_list_accounts',{page_size:50}),A=acc.items||[],fora=new Set((acc.avisos||[]).map(x=>x.connection_id)),um=items.length===1;
  const bancos=items.map(c=>{const id=c.connection_id,as=A.filter(a=>(a.connection_id||(um?id:''))===id),soma=l=>l.reduce((s,a)=>s+(+a.balance?.current||0),0);
   const contas=as.filter(a=>a.category==='CHECKING_ACCOUNT'),poup=as.filter(a=>a.category==='SAVINGS_ACCOUNT'),cards=as.filter(a=>a.category==='CREDIT_CARD');
   const dados=as.length>0&&!fora.has(id),caiu=fora.has(id)||['pluggy','network','server'].includes(c.error_code);
   return {id,inst:bankInst(c),dados,problema:c.status==='valid'&&dados?'':caiu?'fora':'expirou',conta:soma(contas),poup:soma(poup),contaAt:contas.map(a=>a.collected_at).filter(Boolean).sort().pop()||null,
    cartoes:cards.map(a=>({id:a.account_id,nome:a.name||'Cartão',used:+a.balance?.current||0,limit:+a.credit_data?.credit_limit||0,inst:bankInst(c)})),syncedAt:c.last_synced_at||null,caix:null,
    atualizando:!!c.updating,proxSync:c.next_sync_at||null,diario:!!c.daily}}).concat(xb);
  const vivos=bancos.filter(b=>b.dados),cards=vivos.flatMap(b=>b.cartoes),n=bancos.length,sum=(l,f)=>l.reduce((s,x)=>s+f(x),0);
  if(!vivos.length)throw Object.assign(new Error('sem dados'),{code:bancos.some(b=>b.problema==='expirou')?'needs_reauth':'pluggy'});
  const warn=bancos.filter(b=>b.problema).map(b=>b.problema==='expirou'?(n>1?b.inst+': a conexão expirou. ':'A conexão com o banco expirou. ')+'Reconecte no Pluggy Passport.':(n>1?b.inst+' não respondeu agora. O resto tá atualizado.':'O banco não respondeu agora.')).join(' ');
  const sync=vivos.filter(b=>!b.arquivo).map(b=>b.syncedAt).filter(Boolean).sort(),atu=bancos.some(b=>b.atualizando);
  S.bank={status:'ok',fonte:'pluggy',inst:n>1?n+' bancos':bancos[0].inst,cid:bancos[0].id,conta:sum(vivos,b=>b.conta),contaAt:vivos.map(b=>b.contaAt).filter(Boolean).sort().pop()||null,
   cardUsed:sum(cards,c=>c.used),cardLimit:sum(cards,c=>c.limit),cardId:(cards[0]||{}).id,cards,syncedAt:sync[0]||acc.last_synced_at||null,caix:keep.caix,bancos,n,warn,
   atualizando:atu,diario:bancos.some(b=>b.diario),proxSync:bancos.map(b=>b.proxSync).filter(Boolean).sort()[0]||null,lidoEm:Date.now()};renderAll();
  S.tx=extPoe(await pages('open_finance_list_transactions',{start_date:TXFROM,end_date:TODAY,page_size:20}),'tx');S.txOk=true;renderAll();
  S.bills=await pages('open_finance_list_bills',{page_size:4},8);S.billsOk=true;renderAll();
  const inv=await pages('open_finance_list_investments',{page_size:16},12);
  for(const b of bancos)if(!b.arquivo)b.caix=b.poup+inv.filter(i=>(i.connection_id||(um?b.id:''))===b.id).reduce((a,i)=>a+Math.max(0,+i.balance?.gross_value||0),0);
  S.bank.caix=sum(vivos,b=>b.caix||0);S.invOk=true;renderAll();loadPrev();bankDepois(atu);
 }catch(e){if(e&&e.retryable&&!retried){S.bank={...keep,tenta:true};setTimeout(()=>loadBank(true),(e.retryAfterMs||1500)+Math.random()*800);return}
  const xb=extBancos();
  if(xb.length&&!(S.bank.status==='ok'||keep.status==='ok')){extSemBanco(xb,e&&e.code==='needs_reauth'?'A conexão com o banco expirou. Reconecte no Pluggy Passport. O extrato continua aqui.':'O banco conectado não respondeu agora. O extrato continua aqui.');return renderAll()}
  if(e&&['needs_reauth','server_not_connected','not_in_manifest','blocked_by_policy','approval_required'].includes(e.code)){S.bank={status:'err',code:e.code};S.tx=[];S.bills=[]}
  else if(S.bank.status==='ok'||keep.status==='ok')S.bank={...keep,...S.bank,status:'ok',velho:true,tenta:false,warn:'Parte dos dados do banco não carregou agora.'};
  else S.bank={status:'err',code:e&&e.code};
  renderAll()}};
/* a Pluggy foi buscar dado novo no banco: lê de novo daqui a pouco, até 3 vezes, sem travar nada */
let bankVolta=0,bankVoltaT=0;
function bankDepois(atu){clearTimeout(bankVoltaT);if(!atu){bankVolta=0;return}if(bankVolta>=3)return;bankVolta++;
 bankVoltaT=setTimeout(()=>{if(document.hidden||S.bank.status==='loading'){bankVolta--;return}loadBank()},bankVolta===1?40000:70000)}
/* o gestor da conversa vê cada banco e cada fatura, não só a soma */
{const snap0=snapshot;snapshot=function(){const o=snap0();
 if(o&&o.banco&&typeof o.banco==='object'&&(S.bank.bancos||[]).length>1){
  o.banco.bancos=S.bank.bancos.map(b=>({banco:b.inst,saldo_conta:b.dados?b.conta:null,cartoes:b.cartoes.map(c=>({nome:c.nome,usado:c.used,limite:c.limit})),caixinhas:b.caix,com_problema:b.problema||null}));
  o.banco.faturas=billsInfo().map(b=>({cartao:billName(b),banco:b.inst,vence:b.due,total:b.total,pago:b.paid,falta:b.open,minimo:b.min}))}
 return o}}
