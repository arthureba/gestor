/* ================= DESATOU · ler extrato (OFX e CSV) =================
   Lê o arquivo que o banco exporta (conta de pessoa ou de empresa) e devolve as contas e as movimentações
   num formato curto. Roda no aparelho: o arquivo não sai do celular; só o resultado vai pros dados da
   pessoa (e entra no cofre, se ele estiver ligado). Sem dependência: também roda no Node, pros testes. */
(function(G){
const BANCOS={'001':'Banco do Brasil','033':'Santander','104':'Caixa','237':'Bradesco','341':'Itaú','260':'Nubank','077':'Inter','336':'C6 Bank','208':'BTG Pactual','756':'Sicoob','748':'Sicredi','323':'Mercado Pago','380':'PicPay','290':'PagBank','212':'Banco Original','403':'Cora','197':'Stone','102':'XP','422':'Safra','041':'Banrisul','070':'BRB','623':'Banco Pan','318':'BMG','121':'Agibank','536':'Neon'};
const NOMES=[[/NU ?PAGAMENTOS|NUBANK|\bNU\b|^NU_/,'Nubank'],[/\bINTER\b|BANCO INTER/,'Inter'],[/ITAU/,'Itaú'],[/BRADESCO/,'Bradesco'],[/SANTANDER/,'Santander'],[/CAIXA ECON|\bCAIXA\b|\bCEF\b/,'Caixa'],[/BANCO DO BRASIL|\bBB\b/,'Banco do Brasil'],[/\bC6\b/,'C6 Bank'],[/\bBTG\b/,'BTG Pactual'],[/SICOOB|BANCOOB/,'Sicoob'],[/SICREDI/,'Sicredi'],[/MERCADO ?PAGO|MERCADOPAGO/,'Mercado Pago'],[/PICPAY/,'PicPay'],[/PAGSEGURO|PAGBANK/,'PagBank'],[/\bCORA\b/,'Cora'],[/\bSTONE\b/,'Stone'],[/\bNEON\b/,'Neon'],[/ORIGINAL/,'Banco Original'],[/BANRISUL/,'Banrisul'],[/\bSAFRA\b/,'Safra'],[/\bXP\b/,'XP'],[/\bPAN\b/,'Banco Pan'],[/AGIBANK/,'Agibank'],[/\bWILL\b/,'Will Bank'],[/\bINFINITE ?PAY\b/,'InfinitePay']];
const MAXTX=4000,DIAS=762,LETRAS=330000;
const up=s=>String(s==null?'':s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase();
const low=s=>up(s).toLowerCase().replace(/\s+/g,' ').trim();
const erro=m=>Object.assign(new Error(m),{amigavel:true});

/* o texto do arquivo: UTF-8 quando é; senão, o Windows-1252 (Latin-1) que muitos bancos usam */
function texto(buf){const u=buf instanceof Uint8Array?buf:new Uint8Array(buf);
 if(u.length>=4&&u[0]===0x25&&u[1]===0x50&&u[2]===0x44&&u[3]===0x46)throw erro('PDF ainda não dá. No app do banco, procure exportar o extrato em OFX ou CSV.');
 if(u.length>=4&&((u[0]===0x50&&u[1]===0x4b&&u[2]===3&&u[3]===4)||(u[0]===0xd0&&u[1]===0xcf&&u[2]===0x11&&u[3]===0xe0)))throw erro('Planilha do Excel ainda não dá. Salve como CSV ou exporte o extrato em OFX.');
 let s;try{s=new TextDecoder('utf-8',{fatal:true}).decode(u)}catch(e){s=new TextDecoder('windows-1252').decode(u)}
 return s.replace(/^\uFEFF/,'')}

/* número de banco brasileiro ou americano: 1.234,56 · 1,234.56 · -12,30 · (12,30) · 12,30 D · R$ 5 */
function num(x){let s=String(x==null?'':x).trim();if(!s)return NaN;let neg=false;
 if(/^\(.*\)$/.test(s)){neg=true;s=s.slice(1,-1)}
 const dc=s.match(/^(.*\d)\s*([DdCc])$/);if(dc){s=dc[1];if(/[Dd]/.test(dc[2]))neg=!neg}
 s=s.replace(/R\$|\s|\u00a0/g,'');
 if(/^[+-]/.test(s)){if(s[0]==='-')neg=!neg;s=s.slice(1)}
 if(/-$/.test(s)){neg=!neg;s=s.slice(0,-1)}
 if(!/^[\d.,]+$/.test(s))return NaN;
 const c=s.lastIndexOf(','),d=s.lastIndexOf('.');
 if(c>-1&&d>-1)s=c>d?s.replace(/\./g,'').replace(',','.'):s.replace(/,/g,'');
 else if(c>-1)s=(s.match(/,/g)||[]).length>1?s.replace(/,/g,''):s.replace(',','.');
 else if(d>-1&&/^\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');
 const v=Number(s);return Number.isFinite(v)?(neg?-v:v):NaN}

/* data: 20/12/2026 · 20/12/26 · 2026-12-20 · 20-12-2026 · 20.12.2026 · 20261220 (com ou sem hora) */
function data(x){const s=String(x==null?'':x).trim();let y,m,d,r;
 if((r=s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/)))[,y,m,d]=r;
 else if((r=s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/))){[,d,m,y]=r;if(y.length===2)y='20'+y}
 else if((r=s.match(/^(\d{4})(\d{2})(\d{2})/)))[,y,m,d]=r;
 else return null;
 y=+y;m=+m;d=+d;if(y<2000||y>2100||m<1||m>12||d<1||d>31)return null;
 const t=new Date(Date.UTC(y,m-1,d));if(t.getUTCMonth()!==m-1)return null;
 return y+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0')}

const limpa=s=>String(s==null?'':s).replace(/&amp;/gi,'&').replace(/&lt;/gi,'<').replace(/&gt;/gi,'>').replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim();
/* nome do banco: pelo campo do arquivo, pelo código do banco ou pelo nome do arquivo */
function nomeBanco(org,bankid,arq){const tenta=s=>{const u=up(s);for(const [re,n] of NOMES)if(re.test(u))return n;return ''};
 let n=tenta(org);if(n)return n;
 const id=String(bankid||'').replace(/\D/g,'');if(id){const k=id.slice(-3).padStart(3,'0');if(BANCOS[k])return BANCOS[k]}
 n=tenta(String(arq||'').replace(/\.[a-z0-9]+$/i,'').replace(/[_-]+/g,' '));if(n)return n;
 const o=limpa(org);if(o&&o.length<=40)return o===o.toUpperCase()?o.toLowerCase().replace(/(^|\s)\S/g,c=>c.toUpperCase()):o;
 return ''}
/* identificador estável quando o banco não manda um: o mesmo arquivo dá os mesmos números */
function hash(s){let h=5381;for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;return (h>>>0).toString(36)}
function ids(t){const n={};return t.map(x=>{if(x[0])return x;const k=x[1]+'|'+x[2]+'|'+up(x[3]);n[k]=(n[k]||0)+1;return ['h'+hash(k+'|'+n[k]),x[1],x[2],x[3]]})}
/* guarda os últimos 2 anos e no máximo 4000 movimentações, as mais novas. O documento de uma conta vai até 500 mil letras no servidor,
   e o cofre aumenta o texto em um terço: se passar de LETRAS, saem as mais velhas */
function corta(t,hoje){const lim=new Date(Date.parse((hoje||new Date().toISOString().slice(0,10))+'T12:00:00Z')-DIAS*864e5).toISOString().slice(0,10);
 const r=t.filter(x=>x[1]>=lim).sort((a,b)=>a[1]<b[1]?1:a[1]>b[1]?-1:0).slice(0,MAXTX);let n=2,i=0;for(;i<r.length;i++){n+=JSON.stringify(r[i]).length+1;if(n>LETRAS)break}return i<r.length?r.slice(0,i):r}

/* ---------- OFX (SGML 1.x ou XML 2.x) ---------- */
/* no OFX o valor não tem separador de milhar; a vírgula, quando vem, é a casa decimal */
const numOfx=x=>{const s=String(x==null?'':x).trim().replace(/\s/g,'').replace(',','.');return /^[+-]?\d+(\.\d+)?$/.test(s)?Number(s):num(x)};
const tag=(b,n)=>{const m=b.match(new RegExp('<'+n+'>([^<\\r\\n]*)','i'));return m?limpa(m[1]):''};
function blocos(b,n){const out=[],re=new RegExp('<'+n+'>([\\s\\S]*?)(?=<\\/'+n+'>|<'+n+'>|$)','gi');let m;while((m=re.exec(b)))out.push(m[1]);return out}
function ofx(s,arq,hoje){const i=s.search(/<OFX>/i);if(i<0)return null;const b=s.slice(i);
 const org=tag(b,'ORG'),fid=tag(b,'FID');let sts=[];
 for(const [n,tipo] of [['STMTRS','conta'],['CCSTMTRS','cartao']])for(const x of blocos(b,n))sts.push([x,tipo]);
 if(!sts.length)sts=[[b,/<CCACCTFROM>/i.test(b)?'cartao':'conta']];
 const contas=[];
 for(const [x,tipo] of sts){const acct=tag(x,'ACCTID'),bank=tag(x,'BANKID');
  let t=[];
  for(const tr of blocos(x,'STMTTRN')){const dt=data(tag(tr,'DTPOSTED')||tag(tr,'DTUSER')),v=numOfx(tag(tr,'TRNAMT'));if(!dt||!Number.isFinite(v)||Math.abs(v)<.005)continue;
   const nm=tag(tr,'NAME'),me=tag(tr,'MEMO'),un=up(nm),um=up(me);
   const desc=!nm?me:!me?nm:um.includes(un)?me:un.includes(um)?nm:me+' '+nm;
   const fit=tag(tr,'FITID');t.push([fit?'f'+hash(fit):'',dt,Math.round(v*100)/100,(desc||'Movimentação').slice(0,140)])}
  if(!t.length)continue;
  if(tipo==='cartao'&&t.filter(z=>z[2]>0).length>t.filter(z=>z[2]<0).length)t=t.map(z=>[z[0],z[1],-z[2],z[3]]);
  t=ids(t);const ds=t.map(z=>z[1]).sort();
  const lb=x.match(/<LEDGERBAL>([\s\S]*?)(?:<\/LEDGERBAL>|<AVAILBAL>|$)/i),ab=x.match(/<AVAILBAL>([\s\S]*?)(?:<\/AVAILBAL>|$)/i);
  const bal=lb||ab,sv=bal?numOfx(tag(bal[1],'BALAMT')):NaN,sd=bal?data(tag(bal[1],'DTASOF')):null,hj=hoje||new Date().toISOString().slice(0,10);
  const d0=data(tag(x,'DTSTART')),d1=data(tag(x,'DTEND'));let de=d0&&d0<ds[0]?d0:ds[0],ate=d1&&d1>ds[ds.length-1]?d1:ds[ds.length-1];if(ate>hj)ate=hj<ds[ds.length-1]?ds[ds.length-1]:hj;
  contas.push({inst:nomeBanco(org||fid,bank,arq),tipo,final:acct.replace(/\W/g,'').slice(-4),
   saldo:Number.isFinite(sv)?(tipo==='cartao'?Math.round(Math.abs(sv)*100)/100:Math.round(sv*100)/100):null,
   saldoEm:Number.isFinite(sv)?(sd&&sd<=hj?sd:ate):null,de,ate,t:corta(t,hoje)})}
 if(!contas.length)throw erro('Não achei movimentações nesse arquivo.');
 return {formato:'ofx',contas}}

/* ---------- CSV ---------- */
function linhas(s,sep){const rows=[];let row=[],f='',q=false;
 for(let i=0;i<s.length;i++){const c=s[i];
  if(q){if(c==='"'){if(s[i+1]==='"'){f+='"';i++}else q=false}else f+=c;continue}
  if(c==='"'&&f.trim()===''){q=true;f='';continue}
  if(c===sep){row.push(f);f='';continue}
  if(c==='\n'||c==='\r'){if(c==='\r'&&s[i+1]==='\n')i++;row.push(f);rows.push(row);row=[];f='';continue}
  f+=c}
 if(f!==''||row.length){row.push(f);rows.push(row)}
 return rows.map(r=>r.map(x=>String(x).trim())).filter(r=>r.some(x=>x!==''))}
function separador(s){const amostra=s.split(/\r?\n/).filter(l=>l.trim()).slice(0,40).join('\n');let best=';',nota=-1;
 for(const sep of [';',',','\t','|']){const rs=linhas(amostra,sep),cont={};for(const r of rs)if(r.length>1)cont[r.length]=(cont[r.length]||0)+1;
  const [n,qt]=Object.entries(cont).sort((a,b)=>b[1]-a[1]||b[0]-a[0])[0]||[0,0];const v=qt*10+(+n);if(qt>=2&&v>nota){nota=v;best=sep}}
 return best}
const CAB={
 data:h=>/^(data|date|dt|fecha|release_date)\b/.test(h)||/^data (de |do |da )?(lancamento|movimento|movimentacao|transacao|operacao|compra|pagamento)/.test(h),
 valor:h=>!/saldo|balance/.test(h)&&(/^(valor|value|amount|quantia|montante|transaction_net_amount|net_amount|importe)\b/.test(h)||/^valor (r\$|em r\$|liquido|da transacao|do lancamento|lancamento|final)/.test(h)),
 debito:h=>/^(debito|debitos|saida|saidas|valor debito|valor saida|debit|debits)$/.test(h),
 credito:h=>/^(credito|creditos|entrada|entradas|valor credito|valor entrada|credit|credits)$/.test(h),
 saldo:h=>/^(saldo|balance|partial_balance|saldo \(r\$\)|saldo final|saldo do dia)/.test(h),
 dc:h=>/^(d\/c|dc|c\/d|natureza|tipo (de )?lancamento|tipo (de )?movimento|tipo (de )?operacao|debito\/credito|credito\/debito|entrada\/saida)$/.test(h),
 id:h=>/^(identificador|id|fitid|reference_id|codigo|cod\. transacao|id da transacao|id transacao|transaction_id)$/.test(h),
 desc:h=>/descri|histor|^title$|^titulo$|estabelecimento|^lancamento$|^memo$|detalh|identificacao|transaction_type|^tipo$|beneficiario|favorecido|^nome$|contraparte/.test(h)};
function cabecalho(rows){for(let i=0;i<Math.min(rows.length,25);i++){const h=rows[i].map(low),ach=k=>h.findIndex(CAB[k]);
  const c={data:ach('data'),valor:ach('valor'),debito:ach('debito'),credito:ach('credito'),saldo:h.findIndex((x,j)=>CAB.saldo(x)&&j!==ach('valor')),dc:ach('dc'),id:ach('id')};
  if(c.data<0||(c.valor<0&&c.debito<0&&c.credito<0))continue;
  const usa=new Set([c.data,c.valor,c.debito,c.credito,c.saldo,c.dc,c.id]);
  c.desc=h.map((x,j)=>[x,j]).filter(([x,j])=>!usa.has(j)&&CAB.desc(x)).map(([,j])=>j).slice(0,2);
  if(!c.desc.length)c.desc=h.map((x,j)=>j).filter(j=>!usa.has(j)).slice(0,1);
  return {i,c,h}}
 return null}
/* o banco pelo jeito do cabeçalho, quando o nome do arquivo não diz */
const ASSINA=[[h=>h.includes('transaction_net_amount')&&h.includes('partial_balance'),'Mercado Pago'],[h=>h.join('|')==='data|valor|identificador|descricao'||h.join('|')==='date|title|amount','Nubank'],[h=>h[0]==='data lancamento'&&h.includes('historico')&&h.includes('descricao'),'Inter'],[h=>h.includes('lancamento')&&h.includes('detalhes')&&h.some(x=>/^n. documento$/.test(x)),'Banco do Brasil']];
const SALDO=/^S ?A ?L ?D ?O\b|^SALDO (ANTERIOR|DO DIA|FINAL|EM|TOTAL|DISPONIVEL|BLOQUEADO|INICIAL|ATUAL)|^SDO\b|^TOTAL\b/;
function csv(s,arq,hoje){const sep=separador(s),rows=linhas(s,sep),cab=cabecalho(rows);
 if(!cab)throw erro('Não reconheci as colunas desse CSV. Exporte o extrato em OFX, que todo banco tem.');
 const {i,c,h}=cab,nuCard=h.length===3&&h[0]==='date'&&h[1]==='title'&&h[2]==='amount';
 let t=[],ultSaldo=null,ultSaldoD=null,saldoCol=[];
 for(const r of rows.slice(i+1)){const dt=data(r[c.data]);if(!dt)continue;
  const desc=c.desc.map(j=>r[j]||'').filter(Boolean).filter((x,k,a)=>a.findIndex(y=>up(y)===up(x))===k).join(' · ').slice(0,140);
  let v=c.valor>=0?num(r[c.valor]):NaN;
  if(!Number.isFinite(v)){const db=c.debito>=0?num(r[c.debito]):NaN,cr=c.credito>=0?num(r[c.credito]):NaN;
   if(Number.isFinite(cr)&&Math.abs(cr)>.004)v=Math.abs(cr);else if(Number.isFinite(db)&&Math.abs(db)>.004)v=-Math.abs(db)}
  if(Number.isFinite(v)&&c.dc>=0){const k=up(r[c.dc]);if(/^(D|DEB|DEBITO|SAIDA|-)/.test(k))v=-Math.abs(v);else if(/^(C|CRED|CREDITO|ENTRADA|\+)/.test(k))v=Math.abs(v)}
  if(SALDO.test(up(desc))){if(Number.isFinite(v)){ultSaldo=v;ultSaldoD=dt}else if(c.saldo>=0){const sv=num(r[c.saldo]);if(Number.isFinite(sv)){ultSaldo=sv;ultSaldoD=dt}}continue}
  if(!Number.isFinite(v)||Math.abs(v)<.005)continue;
  const id=c.id>=0&&r[c.id]?'i'+hash(r[c.id]+'|'+dt+'|'+v):'';
  t.push([id,dt,Math.round(v*100)/100,desc||'Movimentação']);
  if(c.saldo>=0){const sv=num(r[c.saldo]);if(Number.isFinite(sv))saldoCol.push([dt,sv,t.length])}}
 if(!t.length)throw erro('Não achei movimentações nesse arquivo.');
 const nome=low(arq||'');let tipo=nuCard||/fatura|cartao|credit ?card/.test(nome)?'cartao':'conta';
 /* no cartão, compra é saída: se a maior parte vem positiva, o arquivo usa o sinal ao contrário */
 if(tipo==='cartao'&&t.filter(x=>x[2]>0).length>t.filter(x=>x[2]<0).length)t=t.map(x=>[x[0],x[1],-x[2],x[3]]);
 if(tipo==='conta'&&!t.some(x=>x[2]<0)&&c.dc<0&&c.debito<0)throw erro('Esse CSV não diz o que é entrada e o que é saída. Exporte o extrato em OFX.');
 t=ids(t);const ds=t.map(z=>z[1]).sort();
 /* saldo: a coluna de saldo na linha mais nova; ou a linha de saldo do próprio extrato */
 let saldo=null,saldoEm=null;
 if(saldoCol.length){const desc=t.length>1&&t[0][1]>t[t.length-1][1],ult=ds[ds.length-1],doDia=saldoCol.filter(x=>x[0]===ult),x=desc?doDia[0]:doDia[doDia.length-1];if(x){saldo=Math.round(x[1]*100)/100;saldoEm=x[0]}}
 if(saldo==null&&ultSaldo!=null){saldo=Math.round(ultSaldo*100)/100;saldoEm=ultSaldoD}
 if(tipo==='cartao'&&saldo!=null)saldo=Math.abs(saldo);
 const sig=(ASSINA.find(([f])=>f(h))||[])[1]||'';
 return {formato:'csv',contas:[{inst:nomeBanco('',null,arq)||sig,tipo,final:'',saldo,saldoEm,de:ds[0],ate:ds[ds.length-1],t:corta(t,hoje)}]}}

/* ponto de entrada: o conteúdo do arquivo (bytes ou texto) e o nome dele */
function ler(conteudo,arq,hoje){const s=typeof conteudo==='string'?conteudo.replace(/^\uFEFF/,''):texto(conteudo);
 if(!s.trim())throw erro('O arquivo está vazio.');
 if(/<OFX>|OFXHEADER/i.test(s.slice(0,4000)))return ofx(s,arq,hoje)||(()=>{throw erro('Esse OFX veio sem as movimentações.')})();
 if(/^\s*</.test(s))throw erro('Esse arquivo não parece um extrato. Exporte em OFX ou CSV no app do seu banco.');
 return csv(s,arq,hoje)}

/* junta um extrato novo com o que já estava guardado da mesma conta: nada repete, o saldo é o mais novo */
function junta(velho,novo,hoje){const m=new Map();for(const x of velho.t||[])m.set(x[0],x);for(const x of novo.t||[])m.set(x[0],x);
 const t=corta([...m.values()],hoje),ds=t.map(z=>z[1]).sort(),novoSaldo=novo.saldo!=null&&(!velho.saldoEm||!novo.saldoEm||novo.saldoEm>=velho.saldoEm);
 return {...velho,...novo,saldo:novoSaldo?novo.saldo:velho.saldo,saldoEm:novoSaldo?novo.saldoEm:velho.saldoEm,de:ds[0],ate:ds[ds.length-1],t}}
const chave=c=>up(c.inst)+'|'+c.tipo+'|'+(c.final||'')+(c.hist?'|H':'');
/* vários arquivos de uma vez: a mesma conta vira uma só, sem repetir movimentação */
function une(rs,hoje){const m=new Map();for(const r of rs)for(const c of r.contas){const k=chave(c);m.set(k,m.has(k)?junta(m.get(k),c,hoje):c)}return {formato:rs.map(r=>r.formato).filter((x,i,a)=>a.indexOf(x)===i).join('+'),contas:[...m.values()]}}

const API={ler,junta,une,chave,num,data,texto};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else G.EXTLER=API;
})(typeof window!=='undefined'?window:globalThis);
