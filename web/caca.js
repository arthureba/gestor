/* ================= DESATOU · começar sem banco, extrato, saldo contado e caça-assinatura =================
   Telas no visual Violeta (VIO):
   - "Como eu vejo seu dinheiro": conectar o banco, mandar o extrato ou só contar o saldo;
   - a conta no modo extrato e no modo saldo contado;
   - a caça-assinatura: o que cobra todo mês com o mesmo valor e a cobrança em dobro, com a pergunta
     "ainda usa?" e quanto isso vira por ano. Gasto em cuidado, essencial, Pix pra pessoa, conta da casa e
     parcela ficam de fora. A resposta fica nas configurações (entra no cofre quando ele está ligado).
   Roda depois do Violeta e do Dito. */
(function(){
const V=window.VIO;if(!V)return;
const {VI,B,panel,head,icon,row,hap,V_page,PG,cash,quando,diaMes,txRow,gastoTipo,txName,P}=V;
const up=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase();
const topo=x=>x.replace('class="vpanel "','class="vpanel" style="margin-top:16px"');
const ARQ_ACCEPT='.ofx,.csv,.txt,application/x-ofx,application/ofx,text/csv,text/plain';
const plug=()=>(S.bank.bancos||[]).filter(x=>!x.arquivo).length;
const vbrl=n=>HIDE?'••••':cash(n);

/* ---------- conectar, mandar extrato ou contar o saldo ---------- */
PG.conectar=function(){const pl=plug(),sem=S.bank.status!=='ok'||S.bank.fonte==='manual'||S.bank.fonte==='arquivo';
 V_page('conectar',pl?'Adicionar':'Seu dinheiro',`<p class="vsmall" style="margin:2px 2px 0">${pl?'Mais um banco pela Pluggy, ou o extrato de uma conta que não conecta, como a de empresa.':'Com o banco conectado, eu acompanho sozinho. Sem ele, o extrato ou o saldo que você me conta já fazem o teto funcionar.'}</p>
 ${topo(panel(row('data-vcx="pluggy"','bank',pl?'Conectar outro banco':'Conectar o banco','Pelo Pluggy Passport, só leitura')
  +row('data-vcx="extrato"','doc','Mandar o extrato','OFX ou CSV do app do banco. Serve conta de empresa')
  +(sem&&!pl?row('data-vcx="contar"','coins',S.bank.fonte==='manual'?'Atualizar o saldo':'Só contar o saldo','Você diz quanto tem e eu faço as contas'):''),''))}
 <div class="vnotice"><p style="margin:0">Só leitura, sempre: não faço Pix, pagamento nem transferência.</p></div>`,{reopen:PG.conectar})};

/* ---------- mandar o extrato ---------- */
const XP={res:null,err:'',busy:false};
PG.extrato=function(){XP.res=null;XP.err='';XP.busy=false;extPage()};
const nomeConta=c=>(c.tipo==='cartao'?'Cartão':c.inst||'Conta')+(c.final?' final '+c.final:'')+(c.tipo==='cartao'&&c.inst?' · '+c.inst:'');
function extPage(){const x=XP,inp=`<input type="file" id="vxArq" class="vh" accept="${ARQ_ACCEPT}" tabindex="-1">`;let h;
 if(x.busy)h=`<div class="vcard vxbusy"><span class="vspin" aria-hidden="true"></span><span>Lendo o arquivo…</span></div>`;
 else if(x.res){const cs=x.res.contas,falta=cs.some(c=>c.tipo==='conta'&&c.saldo==null);
  h=`<p class="vsmall" style="margin:2px 2px 0">${falta?'Falta só o saldo de hoje pra eu fazer as contas.':'Confere se é esse mesmo.'}</p>
  ${topo(panel(cs.map((c,i)=>`<div class="vrow vinfo">${icon('doc')}<span class="info"><strong>${esc(nomeConta(c))}</strong><small>${esc(diaMes(c.de)+' a '+diaMes(c.ate)+' · '+c.t.length+(c.t.length===1?' movimentação':' movimentações'))}</small></span>${c.saldo!=null?`<span class="val">${vbrl(c.saldo)}</span>`:''}</div>`).join(''),''))}
  ${cs.map((c,i)=>c.tipo==='conta'&&c.saldo==null?`<label class="vfield">${cs.length>1?'Quanto tem hoje em '+esc(nomeConta(c))+'?':'Quanto tem nessa conta hoje?'}<input class="vin" id="vxS${i}" inputmode="decimal" enterkeyhint="done" placeholder="R$ 0"></label>`:'').join('')}
  <p class="verr" id="vxErr" role="alert">${esc(x.err||'')}</p>
  <p class="vfine" style="margin:12px 2px 0">Eu leio o arquivo aqui no celular e guardo só as movimentações, junto com o resto dos seus dados${GW&&GW.vault&&GW.vault.status().on?', no cofre':''}.</p>
  <div class="vbottom">${B('id="vxUsa"'+(falta?' disabled':''),'Usar esse extrato','vbtn p')}<label class="vbtn s" for="vxArq" role="button">Escolher outro arquivo</label></div>`}
 else h=`<p class="vsmall" style="margin:2px 2px 0">No app do seu banco, abra o extrato e procure Exportar ou Compartilhar. Escolha OFX (ou CSV). Serve conta de empresa também.</p>
  <ol class="wsteps vxsteps"><li>Exporte os últimos 3 meses, se der.</li><li>Salve em Arquivos ou mande pra você mesmo.</li><li>Toque em escolher e pegue o arquivo.</li></ol>
  <p class="verr" id="vxErr" role="alert">${esc(x.err||'')}</p>
  <p class="vfine" style="margin:12px 2px 0">PDF e planilha do Excel ainda não dá. Se o app só tiver PDF, o internet banking no computador costuma ter OFX.</p>
  <div class="vbottom"><label class="vbtn p" for="vxArq" role="button">${VI('doc',20)}Escolher o arquivo</label></div>`;
 V_page('extrato',x.res?'Extrato lido':'Mandar extrato',h+inp,{reopen:extPage})}
async function extEscolhe(inp){const f=inp.files&&inp.files[0];inp.value='';if(!f)return;XP.busy=true;XP.err='';extPage();
 try{XP.res=await EXT.ler(f)}catch(x){XP.res=null;XP.err=x&&x.amigavel?x.message:'Não consegui ler esse arquivo. Tente o OFX do app do banco.'}
 XP.busy=false;extPage()}
async function extUsa(btn){const x=XP;if(!x.res)return;const extra=x.res.contas.map((c,i)=>{const el=document.getElementById('vxS'+i);if(!el)return {};const v=num(el.value);return Number.isFinite(v)?{saldo:v,saldoEm:TODAY}:{}});
 if(x.res.contas.some((c,i)=>c.tipo==='conta'&&c.saldo==null&&extra[i].saldo==null)){const e=document.getElementById('vxErr');if(e)e.textContent='Coloca o saldo de hoje.';return}
 btn.disabled=true;btn.textContent='Guardando…';
 try{const n=x.res.contas.reduce((a,c)=>a+c.t.length,0);await EXT.salvar(x.res,extra);hap('ok');XP.res=null;closeSheet();toast('Extrato guardado: '+n+(n===1?' movimentação':' movimentações'))}
 catch(e){btn.disabled=false;btn.textContent='Usar esse extrato';const el=document.getElementById('vxErr');if(el)el.textContent=e&&e.message||'Não deu pra guardar agora. Tenta de novo.'}}

/* ---------- uma conta que veio do extrato ---------- */
PG.extratoConta=function(y){const all=[...(S.tx||[]),...(S.txPrev||[]),...(S.txHist||[])].filter(t=>t.connection_id===y.id).sort((a,b)=>String(b.date).localeCompare(String(a.date))).slice(0,3);
 const cartao=y.tipo==='cartao',v=cartao?(y.cartoes[0]||{}).used||0:y.conta;
 V_page('banco:'+y.id,y.nome,`<div class="vbank" style="padding-bottom:19px"><div class="vbar"><b style="font-size:17px">${esc(y.nome)}</b>${VI('doc',25)}</div><div style="margin-top:20px" class="lbl">${cartao?'Fatura usada':'Saldo em conta'}${y.contaAt?' em '+diaMes(y.contaAt):''}</div>${y.semSaldo?'<span class="vsmall">O arquivo não trouxe o saldo</span>':V.money(v,{k:'ar'+y.doc})}<div class="vinline" style="font-size:13px"><span class="dot"></span>Extrato de ${esc(diaMes(y.de))} a ${esc(diaMes(y.ate))} · ${y.n} ${y.n===1?'movimentação':'movimentações'}</div></div>
 ${head('Últimas movimentações')}${panel(all.map(txRow).join('')||'<p class="vempty">Sem movimentações.</p>')}
 <p class="vfine" style="margin:12px 2px 0">Mandou um extrato novo da mesma conta? Eu junto com este, sem repetir nada.</p>
 <button type="button" class="del red" data-vxapaga="${esc(y.doc)}">Apagar este extrato</button>
 <div class="vbottom">${B('data-vact="extrato"',VI('doc',20)+'Mandar extrato novo','vbtn p')}</div>`,{reopen:()=>PG.extratoConta(y),right:V.eyeBtn()})};

/* ---------- saldo contado ---------- */
PG.contar=function(){const m=EXT.manual();
 V_page('contar','Saldo de hoje',`<p class="vsmall" style="margin:2px 2px 0">Quanto tem na conta agora? Eu uso esse número pro teto do dia até você contar de novo, mandar um extrato ou conectar o banco.</p>
 <label class="vfield">Saldo de hoje<input class="vin" id="vcSaldo" inputmode="decimal" enterkeyhint="done" placeholder="R$ 0" value="${m?esc(String(m.v).replace('.',',')):''}"></label>
 ${m?`<p class="vfine" style="margin:8px 2px 0">Da última vez: ${vbrl(m.v)}, ${esc(quando(m.at))}.</p>`:''}
 <p class="verr" id="vcErr" role="alert"></p>
 <div class="vbottom">${B('id="vcGo"','Guardar','vbtn p')}</div>`,{reopen:PG.contar});
 setTimeout(()=>{const i=document.getElementById('vcSaldo');if(i&&matchMedia('(pointer:fine)').matches)i.focus()},380)};
async function contarGo(btn){const i=document.getElementById('vcSaldo'),v=num(i&&i.value);if(!Number.isFinite(v)){const e=document.getElementById('vcErr');if(e)e.textContent='Coloca quanto tem na conta.';return}
 btn.disabled=true;btn.textContent='Guardando…';
 try{await EXT.saldo(v);hap('ok');closeSheet();toast('Saldo guardado')}catch(e){btn.disabled=false;btn.textContent='Guardar';const el=document.getElementById('vcErr');if(el)el.textContent=e&&e.message||'Não salvou agora. Tenta de novo.'}}
/* a conta no modo saldo contado */
PG.manual=function(){const b=S.bank,f=V.frescor(),mv=V.txSorted().slice(0,3).map(V.txRow).join('');
 V_page('saldo','Minha conta',`<div class="vbank" style="padding-bottom:19px"><div class="vbar"><b style="font-size:17px">Saldo que você contou</b>${VI('coins',25)}</div><div style="margin-top:20px" class="lbl">Saldo em conta</div>${V.money(b.conta,{k:'man'})}<div class="vinline" style="font-size:13px"><span class="dot"${f&&f.warn?' style="background:var(--v-coral)"':''}></span>${esc(f?f.txt:'')}</div></div>
 <div class="vacts">${B('data-vact="contar"',VI('repeat',20)+'Atualizar o saldo','vbtn s')}</div>
 ${mv?head('Últimas movimentações','data-vpage="historico"','Ver todas')+panel(mv):''}
 ${head('Pra eu ver os gastos sozinho')}${panel(row('data-vcx="pluggy"','bank','Conectar o banco','Pelo Pluggy Passport, só leitura')+row('data-vcx="extrato"','doc','Mandar o extrato','OFX ou CSV, serve conta de empresa'))}
 <p class="vfine" style="margin:12px 2px 0">Sem o banco, eu não vejo os gastos do dia. O teto usa o saldo que você contou e as contas da agenda.</p>`,{reopen:PG.manual,right:V.eyeBtn()})};

/* ---------- caça-assinatura ----------
   Assinatura: a mesma loja, o mesmo valor (até 12% de diferença, por causa do dólar), mais ou menos todo
   mês (24 a 38 dias entre uma e outra), e cobrou nos últimos 45 dias. Serviço conhecido (streaming, música,
   nuvem, academia…) entra com uma cobrança só. Cobrança em dobro: mesma loja, mesmo valor, mesmo dia, a partir
   de R$ 15, nos últimos 35 dias (comida e transporte ficam fora: dois Uber iguais no mesmo dia acontecem). */
const CONHECE=/NETFLIX|SPOTIFY|DISNEY|\bHBO\b|\bMAX\b|PRIME VIDEO|AMAZON PRIME|APPLE\.COM|APPLE COM|ICLOUD|GOOGLE ONE|GOOGLE STORAGE|YOUTUBE|DEEZER|GLOBOPLAY|PARAMOUNT|CRUNCHYROLL|TELECINE|CHATGPT|OPENAI|ANTHROPIC|CLAUDE\.AI|ADOBE|CANVA|MICROSOFT|XBOX|PLAYSTATION|\bPSN\b|NINTENDO|KINDLE|AUDIBLE|DUOLINGO|TINDER|BUMBLE|LINKEDIN|DROPBOX|SMART ?FIT|BLUEFIT|TOTALPASS|WELLHUB|GYMPASS|UBER ONE|IFOOD CLUB|RAPPI PRIME|NOTION|FIGMA|CAPCUT|STRAVA/;
const PARC=/\bPARC|PARCELA|\bPRESTACAO|\b\d{1,2}\s?\/\s?\d{1,2}\b|\b\d{1,2} DE \d{1,2}\b/;
const PREF=/^(COMPRA (NO |NA |COM )?(DEBITO|CREDITO|CARTAO)( INTERNACIONAL)?|PAGAMENTO|PAGTO|PAG\*|PG \*|EC \*|MP \*|DL\*|PIC\*|EBN\*|EBANX\*|HTM\*|PAYPAL \*|PP\*)\s*[-*·]?\s*/;
const VAZIO=/\b(COM|BR|LTDA|S\.?A|ME|EIRELI|BILL|BILLING|ASSINATURA|MENSAL|MENSALIDADE|PAGAMENTO|BRASIL|SERVICOS?|DO|DA|DE|THE|INC|LLC)\b/g;
function loja(t){const n=up(txName(t)).replace(PREF,'').replace(VAZIO,' ').replace(/[^A-Z ]/g,' ').replace(/\s+/g,' ').trim(),w=n.split(' ').filter(x=>x.length>1);return w.slice(0,2).join(' ')||n}
function entra(t){if(!t||t.type!=='OUTFLOW'||t.internal)return false;const g=gastoTipo(t);if(g==='fora'||g==='cuid'||g==='ess')return false;
 const d=up(t.description),c=t.category||'',conhecida=CONHECE.test(d);
 if(/Transfers|Fees|Investments|Credit card payment|Income/.test(c)&&!conhecida)return false;
 if(/\bPIX\b|\bTED\b|\bDOC\b|TRANSF|BOLETO|SAQUE|TARIFA|\bIOF\b/.test(d)&&!conhecida)return false;
 if(t.payment_type==='INSTALLMENT'||PARC.test(d))return false;
 return val(t)>=3}
const dia=t=>String(t.date||t.transacted_at||'').slice(0,10);
/* nome da assinatura pra mostrar: sem ".com", sem barra, em caixa normal (NETFLIX.COM → Netflix) */
const nomeAss=t=>{let n=txName(t).replace(/\.(com|net|app)(\.br)?\b.*$/i,'').replace(/\s*\/.*$/,'').replace(/[*#]\s*\d+$/,'').trim()||txName(t);
 if(n===n.toUpperCase()&&/[A-Z]{2}/.test(n))n=n.toLowerCase().replace(/(^|\s)\S/g,c=>c.toUpperCase());return n.charAt(0).toUpperCase()+n.slice(1)};
const mesQue=iso=>{const d=pd(iso),n=new Date(d.getFullYear(),d.getMonth()+1,Math.min(d.getDate(),new Date(d.getFullYear(),d.getMonth()+2,0).getDate()));return ymd(n)};
let CACHE={k:'',r:null};
function cacar(){const all=[...(S.txHist||[]),...(S.txPrev||[]),...(S.tx||[])],k=all.length+'|'+(all[0]&&all[0].transaction_id)+'|'+(S.txHist||[]).length+'|'+TODAY+'|'+((S.settings||{}).cuidado?1:0);
 if(CACHE.k===k&&CACHE.r)return CACHE.r;const vistos=new Set(),hoje=pd(TODAY),g={};
 for(const t of all){const id=t.transaction_id||t.id;if(id){if(vistos.has(id))continue;vistos.add(id)}if(!entra(t))continue;const l=loja(t);if(!l)continue;(g[l]=g[l]||[]).push(t)}
 const subs=[],dups=[];
 for(const [l,ts0] of Object.entries(g)){const ts=ts0.sort((a,b)=>dia(a).localeCompare(dia(b)));
  const pd0={};for(const t of ts){const kk=dia(t)+'|'+val(t).toFixed(2);(pd0[kk]=pd0[kk]||[]).push(t)}
  for(const [kk,xs] of Object.entries(pd0)){if(xs.length<2)continue;const [d,v]=kk.split('|');if(+v<15||(hoje-pd(d))/864e5>35)continue;const kd=kind(xs[0]);if(kd==='comida'||kd==='transporte')continue;
   dups.push({id:'d|'+l+'|'+kk,loja:l,nome:nomeAss(xs[0]),v:+v,dia:d,n:xs.length,cartao:xs[0].account_type==='CREDIT'})}
  const cl=[];for(const t of ts){const v=val(t);let c=cl.find(c=>Math.abs(v-c.v)/c.v<=.12);if(!c){c={v,ts:[]};cl.push(c)}c.ts.push(t);c.v=c.ts.reduce((a,x)=>a+val(x),0)/c.ts.length}
  for(const c of cl){const um={};for(const t of c.ts)um[dia(t)]=um[dia(t)]||t;const xs=Object.values(um).sort((a,b)=>dia(a).localeCompare(dia(b))),ds=xs.map(t=>pd(dia(t)));
   const fim=ds[ds.length-1],parado=(hoje-fim)/864e5;if(parado>45)continue;
   const gaps=[];for(let i=1;i<ds.length;i++)gaps.push(Math.round((ds[i]-ds[i-1])/864e5));
   const mensal=gaps.length>0&&gaps.every(x=>x>=24&&x<=38),ult=xs[xs.length-1],conhecida=CONHECE.test(up(ult.description));
   if(!mensal&&!(conhecida&&xs.length===1&&parado<=35))continue;
   subs.push({id:'s|'+l+'|'+Math.round(c.v),loja:l,nome:nomeAss(ult),v:Math.round(val(ult)*100)/100,n:xs.length,ultima:dia(ult),prox:mesQue(dia(ult)),provavel:!mensal,cartao:ult.account_type==='CREDIT',inst:ult.institution||'',datas:xs.map(dia)})}}
 subs.sort((a,b)=>b.v-a.v);dups.sort((a,b)=>b.dia.localeCompare(a.dia));
 CACHE={k,r:{subs,dups}};return CACHE.r}
const RESP=()=>((S.settings||{}).assin)||{};
async function responde(id,r){if(!root||!S.settingsFresh)throw new Error('Ainda carregando, tenta em instantes.');const a={...RESP(),[id]:{r,at:Date.now()}},ks=Object.keys(a);
 if(ks.length>120)ks.sort((x,y)=>a[x].at-a[y].at).slice(0,ks.length-120).forEach(k=>delete a[k]);
 await root.update({assin:a})}
/* o histórico dos últimos 4 meses, só quando a caça precisa (o resto do app vive com o mês atual e o passado) */
function cacaHist(depois){if(S.histOk||S.histBusy||S.bank.status!=='ok'||S.bank.fonte!=='pluggy'||!S.txOk||typeof pages!=='function')return;S.histBusy=true;
 const ini=pd(TODAY);ini.setDate(ini.getDate()-125);const fim=pd(PM.start);fim.setDate(fim.getDate()-1);
 (async()=>{try{S.txHist=extPoe(await pages('open_finance_list_transactions',{start_date:ymd(ini),end_date:ymd(fim),page_size:50},30),'hist');S.histOk=true;CACHE.k='';renderAll();depois&&depois()}catch(e){}finally{S.histBusy=false}})()}
{const lp=loadPrev;loadPrev=async function(){await lp();setTimeout(()=>cacaHist(),2500)}}
V.hist=cacaHist; // "Seu perfil" pede os meses logo, pra não mostrar conta pela metade
const anual=v=>v*12;
const sumV=l=>l.reduce((a,x)=>a+x.v,0);
/* a página: o que decidir, o que vai cortar, o que você usa e o que cobrou em dobro */
PG.assinaturas=function(){const b=S.bank;
 if(b.status!=='ok'||b.fonte==='manual'){V_page('assinaturas','Gastos que se repetem',`<p class="vsmall" style="margin:2px 2px 0">Eu acho o que cobra todo mês e pergunto se você ainda usa. Pra isso, preciso ver as movimentações.</p><div class="vbottom">${B('data-vpage="conectar"','Conectar ou mandar extrato','vbtn p')}</div>`,{reopen:PG.assinaturas});return}
 const carregando=b.fonte==='pluggy'&&!S.histOk;if(carregando)cacaHist(()=>{if(P.key==='assinaturas')PG.assinaturas()});
 const {subs,dups}=cacar(),r=RESP(),dec=subs.filter(x=>!r[x.id]),corta=subs.filter(x=>r[x.id]&&(r[x.id].r==='corta'||r[x.id].r==='cortei')),usa=subs.filter(x=>r[x.id]&&r[x.id].r==='usa'),dd=dups.filter(x=>!r[x.id]||r[x.id].r==='dobro');
 const ativos=subs.filter(x=>!r[x.id]||r[x.id].r!=='nao'),tot=sumV(ativos),cortando=sumV(corta);
 const item=x=>{const de=r[x.id],nova=de&&(de.r==='corta'||de.r==='cortei')&&x.datas.some(d=>Date.parse(d+'T23:59:00-03:00')>de.at);
  const sub=(x.provavel?'Parece assinatura · dia ':'Todo dia ')+pd(x.ultima).getDate()+(x.cartao?' · cartão':'');
  const acts=!de?`<div class="vxas">${B(`data-vxr="usa" data-vxid="${esc(x.id)}"`,'Ainda uso','vbtn s')}${B(`data-vxr="corta" data-vxid="${esc(x.id)}"`,'Vou cortar','vbtn p')}</div>${B(`data-vxr="nao" data-vxid="${esc(x.id)}"`,'Não é assinatura','vlink vxno')}`
   :de.r==='corta'?`<p class="vxtip">${nova?`<b class="vcoral">Cobrou de novo em ${esc(diaMes(x.ultima))}.</b> `:''}Cancele no app ou no site do serviço. Depois me conta.</p><div class="vxas">${B(`data-vxr="cortei" data-vxid="${esc(x.id)}"`,'Já cancelei','vbtn p')}${B(`data-vxr="usa" data-vxid="${esc(x.id)}"`,'Vou manter','vbtn s')}</div>`
   :de.r==='cortei'?`<p class="vxtip">${nova?`<b class="vcoral">Cobrou de novo em ${esc(diaMes(x.ultima))}, depois que você cancelou.</b> Confira no serviço e, se precisar, conteste no app do banco.`:'Cancelada. Se cobrar de novo, eu te aviso.'}</p>`:'';
  return `<div class="vcard vxa"><div class="vbar"><span class="vinline" style="min-width:0">${icon('repeat',de&&de.r!=='usa'?'var(--v-coral)':'var(--v-act)')}<span class="info"><strong>${esc(x.nome)}</strong><small>${esc(sub)}</small></span></span><span class="vxv"><b>${vbrl(x.v)}</b><small>${vbrl(anual(x.v))} por ano</small></span></div>${acts}</div>`};
 const dup=x=>{const de=r[x.id];return `<div class="vcard vxa"><div class="vbar"><span class="vinline" style="min-width:0">${icon('card','var(--v-coral)')}<span class="info"><strong>${esc(x.nome)}</strong><small>${x.n} cobranças iguais em ${esc(diaMes(x.dia))}${x.cartao?' · cartão':''}</small></span></span><span class="vxv"><b>${x.n} × ${vbrl(x.v)}</b></span></div>
  ${de&&de.r==='dobro'?`<p class="vxtip">Peça o estorno pra loja ou conteste a cobrança no app do banco. Guarde o comprovante.</p>`:`<div class="vxas">${B(`data-vxr="dobro" data-vxid="${esc(x.id)}"`,'Foi em dobro','vbtn p')}${B(`data-vxr="ok" data-vxid="${esc(x.id)}"`,'Tá certo','vbtn s')}</div>`}</div>`};
 const h=carregando&&!subs.length?`<div class="vcard vxbusy"><span class="vspin" aria-hidden="true"></span><span>Olhando os últimos 4 meses…</span></div>`
  :!subs.length&&!dd.length?`<div class="vnotice"><p style="margin:0">Nada que cobra todo mês com o mesmo valor por aqui. Eu olho de novo quando chegar movimentação nova.</p></div>`
  :`${subs.length?`<div class="vcard vxsum"><small>${ativos.length===1?'1 gasto que se repete':ativos.length+' gastos que se repetem'}</small><b class="vbig">${vbrl(tot)}<small> por mês</small></b><span>${vbrl(anual(tot))} por ano</span>${cortando>0?`<p>Cortando ${corta.length===1?'essa':'essas '+corta.length}, sobram <b>${vbrl(cortando)}</b> por mês: <b>${vbrl(anual(cortando))}</b> por ano pra pagar dívida.</p>`:''}</div>`:''}
   ${dd.length?head('Cobrado duas vezes?')+dd.map(dup).join(''):''}
   ${dec.length?head('Ainda usa?')+dec.map(item).join(''):''}
   ${corta.length?head('Pra cortar')+corta.map(item).join(''):''}
   ${usa.length?head('Você usa')+panel(usa.map(x=>row(`data-vxr="" data-vxid="${esc(x.id)}"`,'repeat',esc(x.nome),'Todo dia '+pd(x.ultima).getDate(),vbrl(x.v),'var(--v-act)',false)).join('')):''}`;
 V_page('assinaturas','Gastos que se repetem',`<div data-cacapg>${h}</div>
 <p class="vfine" style="margin:16px 2px 0">Eu olho os últimos meses: a mesma loja cobrando o mesmo valor todo mês. Pix pra pessoas, contas da casa, parcelas e o que é do seu cuidado ficam de fora.${usa.length?' Toque num item de "Você usa" pra perguntar de novo.':''}</p>`,{reopen:PG.assinaturas,right:V.eyeBtn()})};
/* o resumo dos gastos que se repetem, pra "Minha conta" e pra "Falta dinheiro" (web/sonhos.js). São duas contas diferentes:
   achados é o que se repete e a pessoa não disse que não é assinatura; resp é o que ainda espera resposta dela, contando também
   a cobrança que pode ter vindo em dobro. Por isso o selo pode ser maior do que os achados. null: sem banco lido */
PG.assinInfo=function(){const b=S.bank;if(b.status!=='ok'||b.fonte==='manual')return null;const {subs,dups}=cacar(),r=RESP(),at=subs.filter(x=>!r[x.id]||r[x.id].r!=='nao'),rs=subs.filter(x=>!r[x.id]).length,rd=dups.filter(x=>!r[x.id]).length,resp=rs+rd;
 return {achados:at.length,resp,sub:!S.histOk&&b.fonte==='pluggy'&&!at.length?'Olhando os últimos meses':at.length?(at.length===1?'1 achado':at.length+' achados')+' · '+vbrl(sumV(at))+' por mês':'Nada se repete por enquanto',
  diz:resp?`${resp} esperando a sua resposta: ${[rs?(rs===1?'1 gasto que se repete':rs+' gastos que se repetem'):'',rd?(rd===1?'1 cobrança que pode ser em dobro':rd+' cobranças que podem ser em dobro'):''].filter(Boolean).join(' e ')}`:''}};
/* o selo: na tela, o número; pra quem ouve, o que ele conta */
PG.assinSelo=(i,cls='vxbadge')=>i&&i.resp?`<span class="${cls}"><span aria-hidden="true">${i.resp}</span><span class="vh">${esc(i.diz)}</span></span>`:'';
/* a linha na página da conta */
PG.assinRow=function(){const i=PG.assinInfo();if(!i)return '';
 return panel(row('data-vpage="assinaturas"','repeat','Gastos que se repetem',esc(i.sub),PG.assinSelo(i),'var(--v-act)'),'')};

/* ---------- o Dito avisa: cobrança em dobro, assinatura nova, saldo contado ou extrato velho ---------- */
function cacaRecado(){const b=S.bank;if(b.status!=='ok'||typeof ditoNota!=='function')return null;const dv=n=>HIDE?'••••':brl(n),r=RESP();
 if(b.fonte==='manual'){const h=(Date.now()-new Date(b.manualAt))/36e5;if(h<=20)return null;const q='Quanto tem na conta hoje?';
  return ditoNota({lata:[q,'','Me conta que eu refaço o teto.'],firme:['Me diz o saldo de hoje','pra eu acertar o teto.'],calmo:[q,'','Quando puder, me conta. Eu refaço as contas.'],pistola:[q,'','Sem isso eu tô chutando, porra.']},{k:'contar',go:'contar',cta:'Contar o saldo'})}
 if(b.fonte==='arquivo'&&b.arquivoAte){const d=Math.round((pd(TODAY)-pd(b.arquivoAte))/864e5);if(d>=3){const ate=diaMes(b.arquivoAte);
  return ditoNota({lata:[`Seu extrato vai até ${ate}.`,'','Manda o novo pra eu acertar o teto.'],firme:[`O extrato parou em ${ate}.`,'','Manda o de hoje que eu acerto o teto.'],calmo:[`O extrato que eu tenho vai até ${ate}.`,'','Quando der, manda o novo.'],pistola:[`Seu extrato é de ${ate}, porra.`,'','Manda o novo que eu acerto o teto.']},{k:'extrato',go:'extrato',cta:'Mandar extrato'})}}
 const {subs,dups}=cacar(),d=dups.find(x=>!r[x.id]);
 if(d){const f=`${d.nome} cobrou ${dv(d.v)}`,m='duas vezes no mesmo dia.';
  return ditoNota({lata:[f,m,'Vale conferir.'],firme:[f,m,'Confere se foi em dobro.'],calmo:['Vi duas cobranças iguais',`de ${d.nome}, de ${dv(d.v)}, no mesmo dia.`,'Quer conferir comigo?'],pistola:[f,m,'Confere isso, que dinheiro em dobro não volta sozinho.']},{k:'dobro',go:'assinaturas',cta:'Conferir'})}
 const nv=subs.filter(x=>!r[x.id]);if(!nv.length)return null;const tot=dv(sumV(nv)),um=nv.length===1,q=um?'um gasto que se repete':nv.length+' gastos que se repetem',s1=um?'Um gasto se repete':nv.length+' gastos se repetem';
 return ditoNota({lata:['Achei '+q,`todo mês: ${tot}.`,'Ainda usa?'],firme:[s1,`todo mês: ${tot}.`,'Vamos ver o que dá pra cortar?'],calmo:['Achei '+q,`todo mês, ${tot} no total.`,'Quer ver comigo se ainda faz sentido?'],pistola:[`${um?'Um gasto tá':nv.length+' gastos tão'} comendo ${tot}`,'todo mês.','Bora ver o que dá pra cortar.']},{k:'assina',go:'assinaturas',cta:um?'Ver qual':'Ver quais'})}
if(typeof ditoRecado==='function'){const d0=ditoRecado;ditoRecado=function(){const r=d0();if(r&&r.k!=='noite')return r;return cacaRecado()||r}}

/* ---------- toques ---------- */
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-vcx],#vxUsa,#vcGo,[data-vxr],[data-vxapaga]');if(!t||t.disabled)return;
 e.preventDefault();e.stopImmediatePropagation();
 if(t.dataset.vcx){hap('leve');const k=t.dataset.vcx;if(k==='pluggy'){plug()?PG.bancoNovo():typeof webBankForm==='function'&&webBankForm()}else if(k==='extrato')PG.extrato();else PG.contar();return}
 if(t.id==='vxUsa'){extUsa(t);return}
 if(t.id==='vcGo'){contarGo(t);return}
 if(t.dataset.vxapaga){if(!t.dataset.sure){t.dataset.sure=1;t.textContent='Toque de novo pra apagar';return}t.disabled=true;
  EXT.apagar(t.dataset.vxapaga).then(()=>{closeSheet();toast('Extrato apagado')}).catch(()=>{t.disabled=false;toast('Não deu agora, tenta de novo')});return}
 if(t.dataset.vxid!=null){const id=t.dataset.vxid,r=t.dataset.vxr;
  if(!r){const a={...RESP()};delete a[id];root&&root.update({assin:a}).then(()=>{CACHE.k='';PG.assinaturas()});hap('leve');return}
  t.disabled=true;hap(r==='corta'||r==='dobro'?'ok':'leve');
  responde(id,r).then(()=>{CACHE.k='';if(r==='nao')toast('Tirei da lista');if(r==='cortei')toast('Boa. Isso volta pra dívida todo mês.');PG.assinaturas()}).catch(x=>{t.disabled=false;toast(x&&x.message||'Não salvou agora. Tenta de novo.')})}
},true);
document.addEventListener('change',e=>{if(e.target&&e.target.id==='vxArq')extEscolhe(e.target)});
document.addEventListener('input',e=>{const id=e.target&&e.target.id||'';
 if(/^vxS\d+$/.test(id)){const b=document.getElementById('vxUsa'),x=XP;if(b&&x.res)b.disabled=x.res.contas.some((c,i)=>c.tipo==='conta'&&c.saldo==null&&!Number.isFinite(num((document.getElementById('vxS'+i)||{}).value)))}});
document.addEventListener('keydown',e=>{if(e.key!=='Enter')return;const id=e.target&&e.target.id;if(id==='vcSaldo'){e.preventDefault();const b=document.getElementById('vcGo');b&&contarGo(b)}});
window.CACA={cacar,cacaRecado};
setTimeout(()=>{if(window.GWdev)window.GWdev.banco={ler:()=>{if(S.bank.status!=='loading')loadBank()},forca:()=>{S.bankForce=true;if(S.bank.status!=='loading')loadBank()}}},0);
})();
