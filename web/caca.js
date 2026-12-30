/* ================= DESATOU · começar sem banco, extrato, saldo contado e caça-assinatura =================
   Telas no visual Violeta (VIO):
   - "Como eu vejo seu dinheiro": conectar o banco, mandar o extrato ou só contar o saldo;
   - a conta no modo extrato e no modo saldo contado;
   - a caça-assinatura: o que cobra todo mês com o mesmo valor e a cobrança em dobro. Gasto em cuidado, essencial,
     Pix pra pessoa, conta da casa e parcela ficam de fora. A resposta fica nas configurações (entra no cofre quando
     ele está ligado). As telas são do web/assinaturas.js.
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
  +(pl?row('data-vcx="antigo"','calendar','Extrato antigo','Até 2 anos, pra eu te conhecer melhor'):'')
  +(sem&&!pl?row('data-vcx="contar"','coins',S.bank.fonte==='manual'?'Atualizar o saldo':'Só contar o saldo','Você diz quanto tem e eu faço as contas'):''),''))}
 <div class="vnotice"><p style="margin:0">Só leitura, sempre: não faço Pix, pagamento nem transferência.</p></div>`,{reopen:PG.conectar})};

/* ---------- mandar o extrato ----------
   Um ou vários arquivos de uma vez, até 2 anos. Conta que o banco conectado não mostra entra como conta (com saldo); a de um banco que já
   está conectado entra só como histórico, pra não somar o saldo duas vezes. Quem escolhe é a pessoa; o app sugere pelo nome do banco */
const XP={res:null,err:'',busy:'',ruins:[],hist:false};
PG.extrato=function(o){Object.assign(XP,{res:null,err:'',busy:'',ruins:[],hist:!!(o&&o.hist)});extPage()};
const nomeConta=c=>(c.tipo==='cartao'?'Cartão':c.inst||'Conta')+(c.final?' final '+c.final:'')+(c.tipo==='cartao'&&c.inst?' · '+c.inst:'');
const ligados=()=>(S.bank.bancos||[]).filter(x=>!x.arquivo),mesmoBanco=c=>!!c.inst&&ligados().some(x=>up(x.inst)===up(c.inst));
const quer=c=>c.tipo==='conta'&&c.saldo==null&&!c.hist; // conta de verdade, e o arquivo não trouxe o saldo
const mesAno2=iso=>MES[pd(iso).getMonth()].slice(0,3).toLowerCase()+'/'+iso.slice(0,4);
const periodo=c=>c.de.slice(0,7)===c.ate.slice(0,7)?mesAno2(c.de):mesAno2(c.de)+' a '+mesAno2(c.ate);
function extPage(){const x=XP,D=window.DA,inp=`<input type="file" id="vxArq" class="vh" accept="${ARQ_ACCEPT}" multiple tabindex="-1">`,botao=(t,c='')=>`<label class="da-b${c?' '+c:''}" for="vxArq" role="button">${t}</label>`;let h;
 if(x.busy)h=`<section class="da-cx f p ex-lendo" role="status"><span class="vspin" aria-hidden="true"></span><div><h2 class="h3">${esc(x.busy)}</h2><p class="da-p">Leio aqui no celular. O arquivo não sai dele.</p></div></section>`;
 else if(x.res){const cs=x.res.contas,falta=cs.some(quer),lig=ligados().length>0,n=cs.reduce((a,c)=>a+c.t.length,0);
  h=`<h1 class="ftitle" tabindex="-1">${n.toLocaleString('pt-BR')} ${n===1?'movimentação':'movimentações'}</h1><p class="da-p">${falta?'Falta só o saldo de hoje pra eu fazer as contas.':'Confere se é isso mesmo.'}</p>
  ${cs.map((c,i)=>D.cx(D.linha('','doc',esc(nomeConta(c)),esc(periodo(c)+' · '+c.t.length+(c.t.length===1?' movimentação':' movimentações')),{v:c.saldo!=null&&!c.hist?vbrl(c.saldo):''})
   +(lig?`<div class="ex-q"><p class="da-p">${c.hist?'Entra só como histórico: não soma o saldo de novo.':'Entra como mais uma conta sua, com o saldo dela.'}</p>${D.abas('Que conta é essa',[[`data-vxh="${i}|1"`,'Já está conectada'],[`data-vxh="${i}|0"`,'É outra conta']],c.hist?0:1)}</div>`:'')
   +(quer(c)?`<div class="ex-q">${D.campo(cs.length>1?'Quanto tem hoje em '+esc(nomeConta(c))+'?':'Quanto tem nessa conta hoje?','vxS'+i,c._s||'','R$ 0','inputmode="decimal" enterkeyhint="done"')}</div>`:''),'mt')).join('')}
  ${x.ruins.length?D.cx(`<h2 class="h3">${x.ruins.length===1?'1 arquivo não deu certo':x.ruins.length+' arquivos não deram certo'}</h2>${x.ruins.slice(0,6).map(r=>`<p class="da-p"><b>${esc(r.n)}</b>: ${esc(r.m)}</p>`).join('')}`,'p mt ex-ruim'):''}
  <p class="da-e" id="vxErr" role="alert"${x.err?'':' hidden'}>${esc(x.err||'')}</p>
  ${D.ajuda('lock',`Eu leio aqui no celular e guardo só as movimentações, junto com o resto dos seus dados${GW&&GW.vault&&GW.vault.status().on?', no cofre':''}.`)}
  <div class="da-fim">${D.bot('id="vxUsa"'+(cs.some((c,i)=>quer(c)&&!Number.isFinite(num(c._s)))?' disabled':''),cs.length>1?'Guardar tudo':'Usar esse extrato')}${botao('Escolher outros arquivos','s')}</div>`}
 else h=`<h1 class="ftitle" tabindex="-1">${x.hist?'Me mostra até 2 anos':'Mandar extrato'}</h1><p class="da-p">${x.hist?'O banco conectado me mostra mais ou menos 1 ano. Com os arquivos antigos, eu vejo o que mudou, o que se repete e quanto já foi embora.':'Com o extrato, o teto e os gastos funcionam sem conectar o banco. Serve conta de empresa também.'}</p>
  ${x.hist&&window.RECAP?RECAP.grade():''}
  ${D.cx(`<ol class="as-ps">${['No app do banco, abra o extrato e procure Exportar ou Compartilhar.','Escolha OFX (ou CSV) e o maior período que ele deixar.','Baixou por partes? Pode mandar todos os arquivos de uma vez.'].map(t=>`<li>${t}</li>`).join('')}</ol>`,'f p gap')}
  <p class="da-e" id="vxErr" role="alert"${x.err?'':' hidden'}>${esc(x.err||'')}</p>
  ${D.ajuda('info','PDF e planilha do Excel ainda não dá. Se o app só tiver PDF, o internet banking no computador costuma ter OFX.')}
  <div class="da-fim">${botao(VI('doc',20)+'Escolher os arquivos')}</div>`;
 D.pagina('extrato',x.res?'Extrato lido':x.hist?'Extrato antigo':'Mandar extrato',inp+h,extPage,{topo:!x.res,novo:true})}
async function extEscolhe(inp){const fs=[...(inp.files||[])].slice(0,48);inp.value='';if(!fs.length)return;const rs=[];Object.assign(XP,{err:'',ruins:[],res:null});
 for(const [i,f] of fs.entries()){XP.busy=fs.length>1?`Lendo ${i+1} de ${fs.length}…`:'Lendo o arquivo…';if(P.key==='extrato')extPage();
  try{rs.push(await EXT.ler(f))}catch(x){XP.ruins.push({n:f.name||'Arquivo',m:x&&x.amigavel?x.message:'Não consegui ler esse arquivo. Tente o OFX do app do banco.'})}}
 XP.busy='';if(rs.length){XP.res=EXTLER.une(rs,TODAY);for(const c of XP.res.contas)c.hist=ligados().length>0&&(XP.hist||mesmoBanco(c))}
 else{XP.err=XP.ruins.length>1?`Nenhum dos ${XP.ruins.length} arquivos deu certo. ${XP.ruins[0].m}`:XP.ruins[0].m;XP.ruins=[];XP.res=null}
 if(P.key==='extrato')extPage()}
async function extUsa(btn){const x=XP;if(!x.res)return;const cs=x.res.contas,extra=cs.map((c,i)=>{const el=document.getElementById('vxS'+i);if(!el)return {};const v=num(el.value);return Number.isFinite(v)?{saldo:v,saldoEm:TODAY}:{}}),err=t=>{const e=document.getElementById('vxErr');if(e){e.textContent=t;e.hidden=!t}};
 if(cs.some((c,i)=>quer(c)&&extra[i].saldo==null)){err('Coloca o saldo de hoje.');return}
 btn.disabled=true;btn.textContent='Guardando…';for(const c of cs)delete c._s;
 try{const n=cs.reduce((a,c)=>a+c.t.length,0),velho=x.hist||cs.some(c=>c.hist);await EXT.salvar(x.res,extra);hap('ok');XP.res=null;if(velho&&PG.historia){await new Promise(r=>setTimeout(r,60));PG.historia({novo:n});return}
  closeSheet();toast('Extrato guardado: '+n.toLocaleString('pt-BR')+(n===1?' movimentação':' movimentações'))}
 catch(e){btn.disabled=false;btn.textContent=cs.length>1?'Guardar tudo':'Usar esse extrato';err(e&&e.message||'Não deu pra guardar agora. Tenta de novo.')}}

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
   Assinatura: a mesma loja, o mesmo valor (até 12% de diferença, por causa do dólar), mais ou menos todo mês (24 a 38 dias entre uma e
   outra), e cobrou nos últimos 45 dias. Quando o preço muda, a cobrança nova continua a série da antiga, e fica guardado de quanto pra
   quanto. Serviço conhecido (streaming, música, nuvem, academia…) entra com uma cobrança só. Loja de compra avulsa (comida, corrida,
   mercado, roupa, remédio) só entra com três cobranças iguais. A pessoa também pode dizer "É assinatura" numa saída (settings.assin,
   chave 'm|LOJA') e "Cobra uma vez por ano" (an), que fica na lista o ano inteiro.
   Cobrança em dobro: mesma loja, mesmo valor, mesmo dia, a partir de R$ 15, nos últimos 35 dias (comida e transporte ficam fora: dois
   Uber iguais no mesmo dia acontecem). As telas estão no web/assinaturas.js. */
/* os serviços conhecidos: o texto do extrato, o nome e o tipo. av: também vende avulso, então uma cobrança só não basta */
const SERV=[[/NETFLIX/,'Netflix','video'],[/DISNEY/,'Disney+','video'],[/\bHBO|^MAX(\.COM\b|$)|HELP\.MAX/,'HBO Max','video'],[/GLOBO ?PLAY/,'Globoplay','video'],[/PARAMOUNT/,'Paramount+','video'],[/CRUNCHYROLL/,'Crunchyroll','video'],[/TELECINE/,'Telecine','video'],[/\bMUBI\b/,'MUBI','video'],
 [/APPLE ?TV/,'Apple TV','video'],[/PRIME ?VIDEO/,'Prime Video','video'],[/YOU ?TUBE/,'YouTube','video'],[/AMAZON ?MUSIC/,'Amazon Music','musica'],[/APPLE ?MUSIC/,'Apple Music','musica'],[/SPOTIFY/,'Spotify','musica'],[/DEEZER/,'Deezer','musica'],[/\bTIDAL\b/,'Tidal','musica'],
 [/ICLOUD/,'iCloud','nuvem'],[/GOOGLE ?(ONE|STORAGE)/,'Google One','nuvem'],[/DROPBOX/,'Dropbox','nuvem'],
 [/SMART ?FIT/,'Smart Fit','academia'],[/BLUE ?FIT/,'Bluefit','academia'],[/BIO ?RITMO/,'Bio Ritmo','academia'],[/TOTAL ?PASS/,'TotalPass','academia'],[/WELLHUB|GYMPASS/,'Wellhub','academia'],[/STRAVA/,'Strava','academia'],
 [/GAME ?PASS/,'Xbox Game Pass','jogo'],[/XBOX/,'Xbox','jogo','av'],[/PLAYSTATION ?PLUS|PS ?PLUS/,'PlayStation Plus','jogo'],[/PLAYSTATION|\bPSN\b/,'PlayStation','jogo','av'],[/NINTENDO/,'Nintendo','jogo','av'],[/\bEA ?PLAY\b/,'EA Play','jogo'],[/\bTWITCH\b/,'Twitch','jogo'],[/\bDISCORD\b/,'Discord','jogo'],
 [/CHATGPT|OPENAI/,'ChatGPT','app'],[/ANTHROPIC|CLAUDE\.AI/,'Claude','app'],[/ADOBE/,'Adobe','app'],[/\bCANVA\b/,'Canva','app'],[/MICROSOFT/,'Microsoft','app','av'],[/\bNOTION\b/,'Notion','app'],[/\bFIGMA\b/,'Figma','app'],[/CAPCUT/,'CapCut','app'],[/LINKEDIN/,'LinkedIn','app'],
 [/AUDIBLE/,'Audible','estudo'],[/KINDLE/,'Kindle','estudo','av'],[/DUOLINGO/,'Duolingo','estudo'],[/\bALURA\b/,'Alura','estudo'],
 [/IFOOD ?CLUB|CLUBE ?IFOOD/,'Clube iFood','clube'],[/RAPPI ?(PRIME|PRO)\b/,'Rappi Prime','clube'],[/UBER ?ONE/,'Uber One','clube'],[/AMAZON ?PRIME|\bPRIME ?BR\b/,'Amazon Prime','clube'],[/\bMELI ?(MAIS|PLUS|\+)/,'Meli+','clube'],
 [/TINDER/,'Tinder','relac'],[/\bBUMBLE\b/,'Bumble','relac'],[/APPLE(\.| )?COM|APPLE ?BILL/,'Apple','loja','av'],[/GOOGLE ?PLAY|GOOGLE \*/,'Google Play','loja','av']];
const serv=t=>{const d=up(t.description),n=up(txName(t));const s=SERV.find(([re])=>re.test(d)||re.test(n));return s?{nome:s[1],tipo:s[2],av:!!s[3]}:null};
/* o tipo de quem não é conhecido, pelo nome da loja */
const tipoPelo=n=>/ACADEMIA|CROSSFIT|PILATES|FITNESS|\bGYM\b/.test(n)?'academia':/SEGUR(O|ADORA)|\bSEG\b/.test(n)?'seguro':/ESCOLA|CURSO|IDIOMA|INGLES|FACULDADE|JORNAL|REVISTA/.test(n)?'estudo':/\bCLUBE?\b/.test(n)?'clube':'outro';
const PARC=/\bPARC|PARCELA|\bPRESTACAO|\b\d{1,2}\s?\/\s?\d{1,2}\b|\b\d{1,2} DE \d{1,2}\b/;
const PREF=/^(COMPRA (NO |NA |COM )?(DEBITO|CREDITO|CARTAO)( INTERNACIONAL)?|PAGAMENTO|PAGTO|PAG\*|PG \*|EC \*|MP \*|DL\*|PIC\*|EBN\*|EBANX\*|HTM\*|PAYPAL \*|PP\*)\s*[-*·]?\s*/;
const VAZIO=/\b(COM|BR|LTDA|S\.?A|ME|EIRELI|BILL|BILLING|ASSINATURA|MENSAL|MENSALIDADE|PAGAMENTO|BRASIL|SERVICOS?|DO|DA|DE|THE|INC|LLC)\b/g;
function lojaDe(t){const n=up(txName(t)).replace(PREF,'').replace(VAZIO,' ').replace(/[^A-Z ]/g,' ').replace(/\s+/g,' ').trim(),w=n.split(' ').filter(x=>x.length>1);return w.slice(0,2).join(' ')||n}
/* a chave da loja: o serviço conhecido junta os textos diferentes do extrato numa só */
const loja=t=>{const s=serv(t);return s?up(s.nome):lojaDe(t)};
function entra(t){if(!t||t.type!=='OUTFLOW'||t.internal)return false;const g=gastoTipo(t);if(g==='fora'||g==='cuid'||g==='ess')return false;
 const d=up(t.description),c=t.category||'',conhecida=!!serv(t);
 if(/Transfers|Fees|Investments|Credit card payment|Income/.test(c)&&!conhecida)return false;
 if(/\bPIX\b|\bTED\b|\bDOC\b|TRANSF|BOLETO|SAQUE|TARIFA|\bIOF\b/.test(d)&&!conhecida)return false;
 if(t.payment_type==='INSTALLMENT'||PARC.test(d))return false;
 return val(t)>=3}
const dia=t=>String(t.date||t.transacted_at||'').slice(0,10),txId=t=>String(t.transaction_id||t.id||'');
/* nome da assinatura pra mostrar: o do serviço ou, se não é conhecido, sem ".com", sem barra, em caixa normal */
const nomeAss=t=>{const s=serv(t);if(s)return s.nome;let n=txName(t).replace(/\.(com|net|app)(\.br)?\b.*$/i,'').replace(/\s*\/.*$/,'').replace(/[*#]\s*\d+$/,'').trim()||txName(t);
 if(n===n.toUpperCase()&&/[A-Z]{2}/.test(n))n=n.toLowerCase().replace(/(^|\s)\S/g,c=>c.toUpperCase());return n.charAt(0).toUpperCase()+n.slice(1)};
/* a mesma data, n meses depois (31 de janeiro + 1 = 28 de fevereiro) */
const maisMes=(iso,k)=>{const d=pd(iso),a=d.getFullYear(),m=d.getMonth()+k;return ymd(new Date(a,m,Math.min(d.getDate(),new Date(a,m+1,0).getDate())))};
const umMes=x=>x>=24&&x<=38,AVULSA=/^(comida|delivery|mercado|transporte|compras|saude)$/;
let CACHE={k:'',r:null};
function cacar(){const all=[...(S.txHist||[]),...(S.txPrev||[]),...(S.tx||[])],a=RESP(),k=[all.length,all[0]&&all[0].transaction_id,(S.txHist||[]).length,TODAY,(S.settings||{}).cuidado?1:0,Object.keys((S.settings||{}).catLoja||{}).length,Object.keys((S.settings||{}).catTx||{}).length,Object.keys(a).filter(x=>x[0]==='m'||a[x].an).map(x=>x+a[x].at).join()].join('|');
 if(CACHE.k===k&&CACHE.r)return CACHE.r;const vistos=new Set(),hoje=pd(TODAY),g={},dias=(x,y)=>Math.round((y-x)/864e5);
 for(const t of all){const id=txId(t);if(id){if(vistos.has(id))continue;vistos.add(id)}if(!t||t.type!=='OUTFLOW'||t.internal)continue;const l=loja(t);if(!l||!entra(t)&&!(a['m|'+l]&&gastoTipo(t)!=='cuid'))continue;(g[l]=g[l]||[]).push(t)}
 const subs=[],dups=[],de=new Map(); // de: a movimentação → a assinatura dela
 for(const [l,ts0] of Object.entries(g)){const ts=ts0.sort((a,b)=>dia(a).localeCompare(dia(b)));
  const pd0={};for(const t of ts){const kk=dia(t)+'|'+val(t).toFixed(2);(pd0[kk]=pd0[kk]||[]).push(t)}
  for(const [kk,xs] of Object.entries(pd0)){if(xs.length<2)continue;const [d,v]=kk.split('|');if(+v<15||(hoje-pd(d))/864e5>35)continue;const kd=kind(xs[0]);if(kd==='comida'||kd==='transporte')continue;
   dups.push({id:'d|'+l+'|'+kk,loja:l,nome:nomeAss(xs[0]),v:+v,dia:d,n:xs.length,cartao:xs[0].account_type==='CREDIT'})}
  const cl=[];for(const t of ts){const v=val(t);let c=cl.find(c=>Math.abs(v-c.v)/c.v<=.12);if(!c){c={v,ts:[]};cl.push(c)}c.ts.push(t);c.v=c.ts.reduce((a,x)=>a+val(x),0)/c.ts.length}
  // uma cobrança por dia; e o preço que mudou emenda na série de antes, um mês depois
  for(const c of cl){const um={};for(const t of c.ts)um[dia(t)]=um[dia(t)]||t;c.xs=Object.values(um).sort((a,b)=>dia(a).localeCompare(dia(b)));c.ini=pd(dia(c.xs[0]));c.fim=pd(dia(c.xs[c.xs.length-1]))}
  const mk=a['m|'+l],app=(serv(ts[0])||{}).tipo==='loja'; // loja de apps: outro valor é outro app, não o preço que mudou
  if(!app)for(const c of [...cl].sort((a,b)=>a.fim-b.fim)){const p=cl.filter(q=>q!==c&&!q.virou&&umMes(dias(q.fim,c.ini))&&Math.max(c.v,q.v)/Math.min(c.v,q.v)<=2).sort((a,b)=>b.fim-a.fim)[0];if(p){p.virou=1;c.xs=[...p.xs,...c.xs]}}
  for(const c of cl){if(c.virou)continue;const xs=c.xs,ds=xs.map(t=>pd(dia(t))),ult=xs[xs.length-1],parado=dias(c.fim,hoje),marca=!!mk&&xs.some(t=>Math.abs(val(t)-mk.v)<=.12*mk.v);if(parado>45)continue;
   const gaps=ds.slice(1).map((d,i)=>dias(ds[i],d)),mensal=gaps.length>0&&gaps.every(umMes),s=serv(ult),um=xs.length===1&&parado<=35&&!!s&&!s.av;
   if(!mensal&&!um&&!marca)continue;
   if(!s&&!marca&&AVULSA.test(CATX.key(ult))&&(xs.length<3||xs.some(t=>Math.abs(val(t)-val(ult))>.02*val(ult))))continue;
   const serie=xs.map(t=>({d:dia(t),v:Math.round(val(t)*100)/100,id:txId(t)})),v=serie[serie.length-1].v,id='s|'+l+'|'+Math.round(c.v);
   // subiu ou desceu: o valor era sempre um e passou a ser sempre outro. O que muda todo mês (dólar) não conta
   let mudou=null;for(let i=serie.length-1;i>0;i--){const x=serie[i-1].v;if(Math.abs(serie[i].v-x)/x<=.02)continue;if((i<2||Math.abs(serie[i-2].v-x)<.01)&&serie.slice(i).every(y=>Math.abs(y.v-v)<.01))mudou={de:x,em:serie[i].d};break}
   subs.push({id,loja:l,velha:lojaDe(ult),nome:nomeAss(ult),tipo:s?s.tipo:tipoPelo(l),v,va:Math.round(v*1200)/100,cobra:v,n:serie.length,serie,mudou,pago:Math.round(serie.reduce((a,x)=>a+x.v,0)*100)/100,ultima:dia(ult),prox:maisMes(dia(ult),1),provavel:!mensal,cartao:ult.account_type==='CREDIT',inst:ult.institution||'',datas:serie.map(x=>x.d)});
   for(const t of xs)de.set(txId(t),id)}}
 // cobra uma vez por ano: a pessoa disse. Fica na lista até um mês depois de vencer, com o valor dividido por 12
 for(const [k,x] of Object.entries(a)){if(!x.an||!(x.v>0)||!x.ult||maisMes(x.ult,13)<TODAY)continue;const i=subs.findIndex(s=>s.id===k||s.loja===k.split('|')[1]&&Math.abs(s.cobra-x.v)/x.v<=.12),s=i<0?null:subs[i],ult=s?s.ultima:x.ult;if(s)subs.splice(i,1);
  subs.push({...(s||{loja:k.split('|')[1],nome:String(x.n||'Assinatura'),tipo:x.t||'outro',n:1,serie:[{d:ult,v:x.v,id:''}],mudou:null,pago:x.v,cartao:!!x.c,inst:'',datas:[ult]}),id:k,cobra:x.v,v:Math.round(x.v*100/12)/100,va:x.v,ultima:ult,prox:maisMes(ult,12),provavel:false,anual:true})}
 subs.sort((a,b)=>b.v-a.v);dups.sort((a,b)=>b.dia.localeCompare(a.dia));
 CACHE={k,r:{subs,dups,de}};return CACHE.r}
/* as respostas: {id: {r, at, u}}. r: usa · corta · cortei · nao (não é assinatura) · dobro · ok; u: quando usou por último */
const RESP=()=>((S.settings||{}).assin)||{};
/* a resposta de uma assinatura: a do id ou, se o valor andou um pouco, a mais nova da mesma loja com valor parecido */
function respDe(x){const a=RESP();if(a[x.id])return a[x.id];let m=null;for(const k in a){const p=k.split('|');if(p[0]!=='s'||p[1]!==x.loja&&p[1]!==x.velha||Math.abs(+p[2]-x.cobra)/x.cobra>.12)continue;if(!m||a[k].at>m.at)m=a[k]}return m}
async function grava(id,o,mais,tira){if(!root||!S.settingsFresh)throw new Error('Ainda carregando, tenta em instantes.');const a={...RESP(),[id]:{...(RESP()[id]||{}),...o,at:Date.now()}};for(const k of tira||[])delete a[k];const ks=Object.keys(a);
 if(ks.length>120)ks.sort((x,y)=>a[x].at-a[y].at).slice(0,ks.length-120).forEach(k=>delete a[k]);
 CACHE.k='';await root.update({assin:a,...(mais||{})})}
/* o histórico dos últimos 4 meses, só quando a caça precisa (o resto do app vive com o mês atual e o passado) */
function cacaHist(depois){if(S.histOk||S.histBusy||S.bank.status!=='ok'||S.bank.fonte!=='pluggy'||!S.txOk||typeof pages!=='function')return;S.histBusy=true;
 const ini=pd(TODAY);ini.setDate(ini.getDate()-125);const fim=pd(PM.start);fim.setDate(fim.getDate()-1);
 (async()=>{try{S.txHist=extPoe(await pages('open_finance_list_transactions',{start_date:ymd(ini),end_date:ymd(fim),page_size:50},30),'hist');S.histOk=true;CACHE.k='';renderAll();depois&&depois()}catch(e){}finally{S.histBusy=false}})()}
{const lp=loadPrev;loadPrev=async function(){await lp();setTimeout(()=>cacaHist(),2500)}}
V.hist=cacaHist; // "Seu perfil" pede os meses logo, pra não mostrar conta pela metade

/* ---------- o Dito avisa: cobrança em dobro, assinatura nova, saldo contado ou extrato velho ---------- */
function cacaRecado(){const b=S.bank;if(b.status!=='ok'||typeof ditoNota!=='function')return null;const dv=n=>HIDE?'••••':brl(n),r=RESP();
 if(b.fonte==='manual'){const h=(Date.now()-new Date(b.manualAt))/36e5;if(h<=20)return null;const q='Quanto tem na conta hoje?';
  return ditoNota({lata:[q,'','Me conta que eu refaço o teto.'],firme:['Me diz o saldo de hoje','pra eu acertar o teto.'],calmo:[q,'','Quando puder, me conta. Eu refaço as contas.'],pistola:[q,'','Sem isso eu tô chutando, porra.']},{k:'contar',go:'contar',cta:'Contar o saldo'})}
 if(b.fonte==='arquivo'&&b.arquivoAte){const d=Math.round((pd(TODAY)-pd(b.arquivoAte))/864e5);if(d>=3){const ate=diaMes(b.arquivoAte);
  return ditoNota({lata:[`Seu extrato vai até ${ate}.`,'','Manda o novo pra eu acertar o teto.'],firme:[`O extrato parou em ${ate}.`,'','Manda o de hoje que eu acerto o teto.'],calmo:[`O extrato que eu tenho vai até ${ate}.`,'','Quando der, manda o novo.'],pistola:[`Seu extrato é de ${ate}, porra.`,'','Manda o novo que eu acerto o teto.']},{k:'extrato',go:'extrato',cta:'Mandar extrato'})}}
 const {dups}=cacar(),d=dups.find(x=>!r[x.id]);
 if(d){const f=`${d.nome} cobrou ${dv(d.v)}`,m='duas vezes no mesmo dia.';
  return ditoNota({lata:[f,m,'Vale conferir.'],firme:[f,m,'Confere se foi em dobro.'],calmo:['Vi duas cobranças iguais',`de ${d.nome}, de ${dv(d.v)}, no mesmo dia.`,'Quer conferir comigo?'],pistola:[f,m,'Confere isso, que dinheiro em dobro não volta sozinho.']},{k:'dobro',go:'assinaturas',cta:'Conferir'})}
 // assinatura sem resposta, ou a revisão de 3 em 3 meses que chegou
 const A=window.ASSIN&&ASSIN.rever();if(!A||!A.l.length)return null;const n=A.l.length,um=n===1,tot=dv(A.l.reduce((t,x)=>t+x.v,0)),q=um?'uma assinatura':n+' assinaturas';
 if(A.venceu){const f='Faz 3 meses que a gente não olha suas assinaturas.',m=um?`É uma: ${tot} por mês.`:`São ${n}: ${tot} por mês.`;
  return ditoNota({lata:[f,m,um?'Ainda usa?':'Ainda usa todas?'],firme:[f,m,'Bora ver o que ainda vale a pena?'],calmo:[f,m,'Quer olhar comigo o que ainda faz sentido?'],pistola:['3 meses sem olhar as assinaturas.',m,'Bora ver o que tá comendo seu dinheiro.']},{k:'assina',go:'assinaturas',cta:'Olhar agora'})}
 return ditoNota({lata:['Achei '+q+':',`${tot} por mês.`,um?'Ainda usa?':'Ainda usa todas?'],firme:['Achei '+q+':',`${tot} por mês.`,'Vamos ver o que vale a pena?'],calmo:['Achei '+q+',',`${tot} por mês.`,'Quer ver comigo se ainda faz sentido?'],pistola:[(um?'Uma assinatura tá comendo ':n+' assinaturas tão comendo ')+tot,'todo mês.','Bora ver o que dá pra cortar.']},{k:'assina',go:'assinaturas',cta:um?'Ver qual':'Ver quais'})}
if(typeof ditoRecado==='function'){const d0=ditoRecado;ditoRecado=function(){const r=d0();if(r&&r.k!=='noite')return r;return cacaRecado()||r}}

/* ---------- toques ---------- */
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-vcx],[data-vxh],#vxUsa,#vcGo,[data-vxapaga]');if(!t||t.disabled)return;
 e.preventDefault();e.stopImmediatePropagation();
 if(t.dataset.vcx){hap('leve');const k=t.dataset.vcx;if(k==='pluggy'){plug()?PG.bancoNovo():typeof webBankForm==='function'&&webBankForm()}else if(k==='extrato')PG.extrato();else if(k==='antigo')PG.extrato({hist:1});else PG.contar();return}
 if(t.dataset.vxh){const [i,h]=t.dataset.vxh.split('|');document.querySelectorAll('[id^=vxS]').forEach(e=>{const c=XP.res&&XP.res.contas[+e.id.slice(3)];if(c)c._s=e.value});if(XP.res&&XP.res.contas[i]){XP.res.contas[i].hist=h==='1';hap('sel');extPage()}return}
 if(t.id==='vxUsa'){extUsa(t);return}
 if(t.id==='vcGo'){contarGo(t);return}
 if(t.dataset.vxapaga){if(!t.dataset.sure){t.dataset.sure=1;t.textContent='Toque de novo pra apagar';return}t.disabled=true;
  EXT.apagar(t.dataset.vxapaga).then(()=>{closeSheet();toast('Extrato apagado')}).catch(()=>{t.disabled=false;toast('Não deu agora, tenta de novo')});return}
},true);
document.addEventListener('change',e=>{if(e.target&&e.target.id==='vxArq')extEscolhe(e.target)});
document.addEventListener('input',e=>{const id=e.target&&e.target.id||'';
 if(/^vxS\d+$/.test(id)){const b=document.getElementById('vxUsa'),x=XP;if(b&&x.res)b.disabled=x.res.contas.some((c,i)=>quer(c)&&!Number.isFinite(num((document.getElementById('vxS'+i)||{}).value)))}});
document.addEventListener('keydown',e=>{if(e.key!=='Enter')return;const id=e.target&&e.target.id;if(id==='vcSaldo'){e.preventDefault();const b=document.getElementById('vcGo');b&&contarGo(b)}});
window.CACA={cacar,cacaRecado,RESP,respDe,grava,maisMes,hist:cacaHist,loja,serv,zera:()=>{CACHE.k=''}};
setTimeout(()=>{if(window.GWdev)window.GWdev.banco={ler:()=>{if(S.bank.status!=='loading')loadBank()},forca:()=>{S.bankForce=true;if(S.bank.status!=='loading')loadBank()}}},0);
})();
