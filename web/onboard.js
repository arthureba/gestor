/* ---------- entrada: dívidas por texto ou áudio, banco antes da home e tela de "organizando sua vida" ---------- */
(function(){
if(!GW||typeof OBQ==='undefined')return;
const brlN=v=>(+v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL',maximumFractionDigits:(+v%1?2:0)});
/* passos novos: dívidas depois de "o que mais pega"; banco e carregamento antes do resultado */
const iM=OBQ.findIndex(q=>q.k==='motivo');
OBQ.splice(iM<0?OBQ.length-1:iM,0,{k:'dividas',ty:'debts',t:'Me conta suas {card} dívidas e o dinheiro que vai cair',s:'Grava um áudio ou escreve, do seu jeito e fora de ordem mesmo. Com valor e dia, se souber. Eu separo cada coisa e deixo tudo montado.'});
const iF=OBQ.findIndex(q=>q.ty==='result');
OBQ.splice(iF,0,{k:'banco',ty:'bank',t:'Como eu vejo seu {lock} dinheiro?',s:'Com o banco conectado, eu acompanho sozinho. Mas dá pra começar sem ele e conectar depois.'},{k:'carga',ty:'load'});
const OBX={dv:null,dvBusy:false,rec:null,bank:null,bankTry:0,bankModo:null,ext:null};

const css=`
.ob .dvbox{position:relative}
.ob .dvta{width:100%;min-height:150px;border-radius:20px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.07);padding:16px 18px 64px;font:17px/1.45 var(--sf);color:var(--l1);outline:none;resize:none;color-scheme:dark}
.ob .dvta:focus{border-color:rgba(255,255,255,.42)}
.ob .dvmic{position:absolute;right:10px;bottom:10px;display:flex;align-items:center;gap:8px;height:44px;padding:0 16px 0 12px;border-radius:999px;background:rgba(255,255,255,.14);font-size:15px;font-weight:600;color:var(--l1)}
.ob .dvmic svg{width:20px;height:20px}
.ob .dvmic.on{background:#ff453a;color:#fff}
.ob .dvmic.on .dot{width:8px;height:8px;border-radius:50%;background:#fff;animation:dvp 1s ease-in-out infinite}
@keyframes dvp{50%{opacity:.25}}
.ob .dvmic[disabled]{opacity:.5}
.ob .dvhint{color:var(--l3);font-size:14px;margin:10px 2px 0}
.ob .dvl{display:flex;flex-direction:column;gap:8px;margin-top:4px}
.ob .dvi{display:flex;align-items:center;gap:12px;padding:12px 8px 12px 16px;border-radius:20px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.08)}
.ob .dvi .t{flex:1;min-width:0}
.ob .dvi b{display:block;font-size:17px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ob .dvi small{display:block;color:var(--l2);font-size:14px;margin-top:2px}
.ob .dvi small.late{color:#ff8a80}
.ob .dvi .v{font-size:17px;font-weight:600;font-variant-numeric:tabular-nums}
.ob .dvi .x{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;color:var(--l2);flex:none}
.ob .dvi .x svg{width:18px;height:18px}
.ob .dvtot{display:flex;justify-content:space-between;margin:14px 4px 0;color:var(--l2);font-size:15px}
.ob .dvtot b{color:var(--l1);font-variant-numeric:tabular-nums}
.ob [hidden]{display:none!important}
.ob .dvst{display:flex;align-items:center;gap:12px;margin:0 0 12px;padding:11px 14px 11px 11px;border-radius:20px;background:rgba(255,255,255,.06)}
.ob .dvst .vdav{width:46px;height:46px}
.ob .dvst b{display:block;font-size:16px;font-weight:600}
.ob .dvst small{display:block;color:var(--l2);font-size:13.5px;margin-top:2px;line-height:1.35}
.ob .dvst.on{box-shadow:inset 0 0 0 1.5px rgba(206,183,255,.45)}
.ob .dvst .dvtime{margin-left:auto;flex:none;font-variant-numeric:tabular-nums;font-weight:600;color:#ffb3c7}
.ob .dvh{margin:16px 2px 8px;font-size:13px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--l2)}
.ob .dvh:first-child{margin-top:2px}
.ob .dvr .v{color:#75e0bd}
.ob .go .dot{display:inline-block;width:10px;height:10px;border-radius:50%;background:#ff7b7b;margin-right:9px;vertical-align:1px;animation:dvpulse 1.2s ease-in-out infinite}
@keyframes dvpulse{50%{opacity:.35}}
.ob .go svg,.ob .later svg{width:18px;height:18px;margin-right:7px;vertical-align:-3px}
@media (prefers-reduced-motion: reduce){.ob .go .dot{animation:none}}
.ob .spin{width:22px;height:22px;border-radius:50%;border:2.5px solid rgba(255,255,255,.2);border-top-color:#fff;animation:spin .8s linear infinite;display:inline-block;vertical-align:-5px;margin-right:10px}
@keyframes spin{to{transform:rotate(360deg)}}
.ob .bkf{display:flex;flex-direction:column;gap:10px;margin-top:6px}
.ob .bkf .fld{height:54px;font-size:16px}
.ob .bkok{display:flex;align-items:center;gap:12px;padding:16px;border-radius:20px;background:rgba(48,209,88,.12);border:1px solid rgba(48,209,88,.3);font-size:17px;font-weight:600}
.ob .bkok i{width:30px;height:30px;border-radius:50%;background:#30d158;display:grid;place-items:center;color:#000;font-style:normal;font-weight:800}
body.obload #obBack,body.obload #obBars,body.obload #obSkip{visibility:hidden}
body.vio #ob .opts.tone .opt.bkop,.ob .bkops .opt.bkop{flex-direction:row;align-items:center;gap:14px;padding:14px 16px}
body.vio #ob .opts.tone .opt.bkop .bkic,.ob .bkop .bkic{width:46px;height:46px;flex:none;border-radius:15px;display:grid;place-items:center;background:#ffffff12;color:#d7c4ff}
body.vio #ob .opts.tone .opt.bkop .bkic svg,.ob .bkop .bkic svg{width:25px;height:25px}
body.vio #ob .opts.tone .opt.bkop .bkt,.ob .bkop .bkt{display:flex;flex-direction:column;min-width:0;flex:1}
.ob .money.bkm{margin:4px 0 14px}
.ob .dvl+.dvhint,.ob .dvl~.dvhint{margin-top:14px}
.ob label.go,.ob label.later,body.vio #ob label.go,body.vio #ob label.later{display:flex;align-items:center;justify-content:center;gap:8px;cursor:pointer;-webkit-user-select:none;user-select:none}
.ob label.go svg,body.vio #ob label.go svg{width:20px;height:20px;margin:0}
body.vio #ob .dvi.bkx{grid-template-columns:40px minmax(0,1fr) auto;padding-right:16px}
body.vio #ob .dvi.bkx b{white-space:normal}
.ob .ldw{min-height:calc(100dvh - 160px);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
.ob .ldorb{position:relative;width:120px;height:120px;margin-bottom:44px}
.ob .ldorb i{position:absolute;inset:0;border-radius:50%;background:linear-gradient(180deg,#0b0b16 0 20%,#3a1d5c 38%,#8a3d8f 58%,#ff8a72 86%,#ffb27a);box-shadow:0 0 60px 10px rgba(215,146,255,.25);animation:ldb 2.4s ease-in-out infinite}
.ob .ldorb::before,.ob .ldorb::after{content:"";position:absolute;inset:-18px;border-radius:50%;border:1.5px solid rgba(255,255,255,.18);animation:ldr 2.4s cubic-bezier(.2,.8,.2,1) infinite}
.ob .ldorb::after{animation-delay:1.2s}
@keyframes ldb{50%{transform:scale(1.06);filter:saturate(1.3) brightness(1.1)}}
@keyframes ldr{from{transform:scale(.8);opacity:.9}to{transform:scale(1.6);opacity:0}}
.ob .ldt{font:700 26px/1.2 var(--sf);letter-spacing:-.02em;min-height:64px;transition:opacity .45s,transform .45s cubic-bezier(.23,1,.32,1)}
.ob .ldt.out{opacity:0;transform:translateY(-8px)}
.ob .ldbar{width:min(260px,70vw);height:4px;border-radius:4px;background:rgba(255,255,255,.12);margin-top:26px;overflow:hidden}
.ob .ldbar i{display:block;height:100%;width:0;border-radius:4px;background:linear-gradient(90deg,#8ea2ff,#d792ff,#ff7a8a,#ffb86b);transition:width .8s cubic-bezier(.23,1,.32,1)}
.ob .ldsub{color:var(--l3);font-size:14px;margin-top:14px;min-height:20px}
@media (prefers-reduced-motion: reduce){.ob .ldorb i,.ob .ldorb::before,.ob .ldorb::after{animation:none}}`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

const MIC='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v2.5"/></svg>';
const XI='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>';
const hd=q=>{const st=obSteps().filter(x=>!['intro','trust','result','load'].includes(x.ty)),i=st.indexOf(q);return `${i>=0?`<p class="kick">Passo ${i+1} de ${st.length}</p>`:''}<h1>${ttl(q.t)}</h1>${q.s?`<p class="sub">${esc(q.s)}</p>`:''}`};

/* ---- dívidas ---- */
function dvMeta(d){const p=[];if(d.parcelas&&d.valor_parcela)p.push(`${d.parcelas}x de ${brlN(d.valor_parcela)}`);else if(d.parcelas)p.push(`${d.parcelas} parcelas`);return p.join(' · ')}
const mmss=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
const dito=k=>typeof ditoImg==='function'?ditoImg(k):'';
const recMeta=r=>r.dia?(r.mensal?'Todo dia '+r.dia:'Dia '+r.dia):'Sem dia certo: fica pro fim do mês';
function debtsHtml(q){const v=OBX.dv;
 if(OBX.dvBusy)return `${hd(q)}<div class="ans"><div class="dvst">${dito('pensa')}<span><b>Organizando tudo…</b><small>Separando o que você deve do que vai cair.</small></span></div></div>`;
 if(v&&v.list){const L=v.list,R=v.rec||[],n=L.length+R.length,tot=L.reduce((a,d)=>a+(+d.total||0),0),totR=R.reduce((a,r)=>a+(+r.valor||0),0);
  return `${hd({...q,t:n?'Achei {card} isso aqui':'Não achei {card} nada aí',s:n?'Confere se tá certo. Dá pra tirar o que não for. Depois você edita tudo no app.':'Conta de novo com os valores. Se não tiver nada agora, segue.'})}
  <div class="ans">${L.length?`<p class="dvh">Dívidas</p><div class="dvl">${L.map((d,i)=>`<div class="dvi"><div class="t"><b>${esc(d.nome)}</b>${d.atrasada?'<small class="late">Atrasada</small>':dvMeta(d)?`<small>${esc(dvMeta(d))}</small>`:''}</div><span class="v">${d.total?esc(brlN(d.total)):'—'}</span><button class="x" data-dvx="${i}" aria-label="Tirar ${esc(d.nome)}">${XI}</button></div>`).join('')}</div>
  ${L.length>1?`<div class="dvtot"><span>${L.length} dívidas</span><b>${esc(brlN(tot))}</b></div>`:''}`:''}
  ${R.length?`<p class="dvh">Dinheiro pra cair</p><div class="dvl">${R.map((r,i)=>`<div class="dvi dvr"><div class="t"><b>${esc(r.nome)}</b><small>${esc(recMeta(r))}</small></div><span class="v">${r.valor?'+'+esc(brlN(r.valor)):'—'}</span><button class="x" data-rcx="${i}" aria-label="Tirar ${esc(r.nome)}">${XI}</button></div>`).join('')}</div>
  ${R.length>1?`<div class="dvtot"><span>${R.length} entradas</span><b>${esc(brlN(totR))}</b></div>`:''}`:''}</div>
  <button class="go" data-obgo>${n?'Tá certo, pode montar':'Continuar'}</button><button class="later" id="dvRe">Corrigir ou contar mais</button>`}
 const rec=OBX.rec,tr=OBX.dvTr,txt=!!(v&&v.text&&v.text.trim());
 const st=rec?`<div class="dvst on">${dito('escuta')}<span><b>Tô ouvindo</b><small>Pode falar fora de ordem. Até 2 minutos.</small></span><span class="dvtime" id="dvTime">${mmss(rec.s||0)}</span></div>`
  :tr?`<div class="dvst">${dito('pensa')}<span><b>Anotando o que você falou…</b><small>Já já aparece aqui embaixo.</small></span></div>`:'';
 return `${hd(q)}<div class="ans">${st}<div class="dvbox"><textarea class="dvta" id="dvTxt" maxlength="2500" placeholder="ex.: devo uns 3 mil no cartão e 800 pro meu irmão. O salário de 2.500 cai dia 5 e um freela de 600 cai dia 20.">${esc(v&&v.text||'')}</textarea></div>
  <p class="err" id="dvErr"></p></div>
  ${rec?`<button class="go" id="dvMic"><span class="dot"></span>Parar</button>`
   :`<button class="go" id="dvGo"${txt?'':' hidden'}${tr?' disabled':''}>Organizar tudo</button><button class="${txt?'later':'go'}" id="dvMic"${tr?' disabled':''}>${MIC}${txt?'Gravar mais':'Gravar áudio'}</button><button class="later" id="dvNone">Pular por enquanto</button>`}`}
function dvSync(t){const g=$('#dvGo'),m=$('#dvMic');if(!g||!m||OBX.rec)return;const has=!!t.trim();g.hidden=!has;m.className=has?'later':'go';const lb=has?'Gravar mais':'Gravar áudio';m.lastChild&&m.lastChild.nodeType===3?m.lastChild.textContent=lb:m.append(lb)}

async function dvParse(){const t=(OBX.dv&&OBX.dv.text||'').trim();if(!t)return;OBX.dvBusy=true;obRender();
 try{const r=await GW.api('ai/dividas',{body:{text:t}});OBX.dv={text:t,list:r.dividas||[],rec:r.receber||[]};window.GWhap&&GWhap((r.dividas||[]).length+(r.receber||[]).length?'ok':'leve')}
 catch(x){OBX.dv={text:t};OBX.dvErr=x.message||'Não consegui organizar agora.'}
 OBX.dvBusy=false;obRender()}

/* gravação: grava, converte pra WAV de 16 kHz (leve e aceito em todo lugar) e manda transcrever */
async function toWav(blob){try{const C=window.AudioContext||window.webkitAudioContext,ctx=new C(),buf=await ctx.decodeAudioData(await blob.arrayBuffer());ctx.close&&ctx.close();
  const off=new OfflineAudioContext(1,Math.max(1,Math.ceil(buf.duration*16000)),16000),src=off.createBufferSource();src.buffer=buf;src.connect(off.destination);src.start();
  const d=(await off.startRendering()).getChannelData(0),b=new ArrayBuffer(44+d.length*2),v=new DataView(b),w=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))};
  w(0,'RIFF');v.setUint32(4,36+d.length*2,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,16000,true);v.setUint32(28,32000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,d.length*2,true);
  for(let i=0;i<d.length;i++){const s=Math.max(-1,Math.min(1,d[i]));v.setInt16(44+i*2,s<0?s*32768:s*32767,true)}
  return new Blob([b],{type:'audio/wav'})}catch{return blob.type?new Blob([blob],{type:blob.type.split(';')[0]}):blob}}
async function micStart(){const err=m=>{const e=$('#dvErr');if(e)e.textContent=m};
 if(!navigator.mediaDevices||!window.MediaRecorder){err('Esse aparelho não grava áudio aqui. Dá pra usar o microfone do teclado.');return}
 let stream;try{stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true}})}catch{err('Sem permissão pro microfone. Libere nos Ajustes ou escreva aqui.');return}
 const r=new MediaRecorder(stream),chunks=[];r.ondataavailable=e=>e.data&&e.data.size&&chunks.push(e.data);
 OBX.rec={r,stream,chunks,s:0,t:setTimeout(micStop,120000),iv:setInterval(()=>{if(!OBX.rec)return;OBX.rec.s++;const e=$('#dvTime');if(e)e.textContent=mmss(OBX.rec.s)},1000)};r.start(250);window.GWhap&&GWhap('leve');keepText();obRender()}
async function micStop(){const R=OBX.rec;if(!R)return;OBX.rec=null;clearTimeout(R.t);clearInterval(R.iv);
 await new Promise(ok=>{R.r.onstop=ok;try{R.r.stop()}catch{ok()}});R.stream.getTracks().forEach(t=>t.stop());
 OBX.dvTr=true;obRender();
 try{const blob=new Blob(R.chunks,{type:R.r.mimeType||'audio/mp4'}),wav=await toWav(blob),r=await GW.api('ai/transcribe',{body:wav});
  const prev=(OBX.dv&&OBX.dv.text||'').trim();OBX.dv={text:(prev?prev+' ':'')+(r.text||'')}}
 catch(x){OBX.dvErr=x.message||'Não consegui ouvir. Escreve aqui que eu entendo.'}
 OBX.dvTr=false;obRender()}
function keepText(){const t=$('#dvTxt');if(t)OBX.dv={...(OBX.dv||{}),text:t.value}}

/* ---- banco: três jeitos de começar. Conectar é o melhor, mas ninguém fica preso aqui ----
   conectar pelo Meu Pluggy · mandar o extrato (OFX ou CSV, serve conta de empresa) · só contar o saldo */
const MESC=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
const dMes=iso=>{const d=new Date(String(iso)+'T12:00:00');return isNaN(d)?'':d.getDate()+' '+MESC[d.getMonth()]};
const vi=(k,n)=>window.VIO&&VIO.VI?VIO.VI(k,n||24):'';
const BKM=[['pluggy','bank','Conectar o banco','Pelo Meu Pluggy, só leitura. Eu vejo tudo sozinho.'],['arquivo','doc','Mandar o extrato','Arquivo OFX ou CSV do app do banco. Serve conta de empresa.'],['manual','coins','Só contar o saldo','Você me diz quanto tem. O banco vem depois, se quiser.']];
const extMoney=(id,lab)=>`<label class="money sm bkm"><small>R$</small><input id="${id}" inputmode="decimal" enterkeyhint="done" placeholder="0" aria-label="${esc(lab)}"></label>`;
function extResumo(c){return c.tipo==='cartao'?`Cartão${c.final?' final '+c.final:''}`:`${c.inst||'Conta'}${c.final?' final '+c.final:''}`}
function bankHtml(q){const b=OBX.bank,m=OBX.bankModo;
 if(b&&b.ok&&!b.later&&b.via!=='manual')return `${hd({...q,t:b.via==='arquivo'?'Extrato {check} lido':'Banco {check} conectado',s:b.via==='arquivo'?'Quando quiser números novos, é só mandar o próximo extrato pelo menu.':''})}<div class="ans"><div class="bkok"><i>✓</i>${esc(b.inst||'Seu banco')}</div></div><button class="go" data-obgo>Continuar</button>`;
 if(b&&b.checking)return `${hd(q)}<div class="ans"><p class="sub" style="color:var(--l1)"><span class="spin"></span>Conferindo…</p></div>`;
 const volta='<button class="later" data-bkm="">Escolher outro jeito</button>';
 if(m==='pluggy')return `${hd({...q,t:'Conecta seu {lock} banco',s:'Pelo Meu Pluggy, que é grátis pra uso pessoal. Só leitura: não faço Pix, pagamento nem transferência.'})}<div class="ans"><ol class="wsteps"><li>Entre em <b>meu.pluggy.ai</b> e conecte seu banco.</li><li>Abra <b>Acesso à API</b>, ative e escolha a conexão do banco.</li><li>Copie os três códigos e cole aqui.</li></ol>
  <form class="bkf" id="obBk" autocomplete="off"><input class="fld" id="obBkId" required autocapitalize="off" spellcheck="false" placeholder="Client ID" aria-label="Client ID"><input class="fld" id="obBkSec" type="password" required autocapitalize="off" spellcheck="false" placeholder="Client Secret" aria-label="Client Secret"><input class="fld" id="obBkItem" required autocapitalize="off" spellcheck="false" placeholder="Item ID" aria-label="Item ID"></form>
  <p class="err" id="bkErr">${esc(b&&b.err||'')}</p></div>
  <button class="go" id="bkGo">Conectar</button>${volta}`;
 if(m==='arquivo'){const x=OBX.ext;
  if(x&&x.busy)return `${hd({...q,t:'Lendo o {chart} extrato',s:''})}<div class="ans"><div class="dvst">${dito('pensa')}<span><b>Lendo o arquivo…</b><small>Separando entradas, saídas e o saldo.</small></span></div></div>`;
  if(x&&x.res){const cs=x.res.contas,falta=cs.map((c,i)=>c.tipo==='conta'&&c.saldo==null?i:-1).filter(i=>i>=0);
   const ic=window.VIO&&VIO.icon?VIO.icon('doc','#d7c4ff'):'';
   return `${hd({...q,t:'Achei {chart} isso aqui',s:falta.length?'Falta só o saldo de hoje pra eu fazer as contas.':'Confere se é esse mesmo.'})}<div class="ans"><div class="dvl">${cs.map((c,i)=>`<div class="dvi bkx">${ic}<div class="t"><b>${esc(extResumo(c))}</b><small>${esc(dMes(c.de)+' a '+dMes(c.ate)+' · '+c.t.length+(c.t.length===1?' movimentação':' movimentações'))}</small></div><span class="v">${c.saldo==null?'':esc(brlN(c.saldo))}</span></div>${c.tipo==='conta'&&c.saldo==null?`<p class="dvh">Quanto tem nessa conta hoje?</p>${extMoney('obExtS'+i,'Saldo de hoje nessa conta')}`:''}`).join('')}</div>
    <p class="dvhint">Eu leio o arquivo aqui no celular e guardo só as movimentações, junto com o resto dos seus dados.</p><p class="err" id="bkErr">${esc(x.err||'')}</p></div>
    <button class="go" id="extUsa"${falta.length?' disabled':''}>Usar esse extrato</button><label class="later" for="obExt" role="button">Escolher outro arquivo</label><input type="file" id="obExt" class="vh" accept=".ofx,.csv,.txt,application/x-ofx,application/ofx,text/csv,text/plain" tabindex="-1">`}
  return `${hd({...q,t:'Manda o {chart} extrato',s:'No app do seu banco, abra o extrato e procure Exportar ou Compartilhar. Escolha OFX (ou CSV). Serve conta de empresa também.'})}<div class="ans"><ol class="wsteps"><li>Exporte o extrato dos últimos 3 meses, se der.</li><li>Salve em Arquivos ou mande pra você mesmo.</li><li>Toque em escolher e pegue o arquivo.</li></ol><p class="err" id="bkErr">${esc(x&&x.err||'')}</p></div>
   <label class="go" for="obExt" role="button">${vi('doc',20)}Escolher o arquivo</label><input type="file" id="obExt" class="vh" accept=".ofx,.csv,.txt,application/x-ofx,application/ofx,text/csv,text/plain" tabindex="-1">${volta}`}
 if(m==='manual')return `${hd({...q,t:'Quanto tem na {cash} conta hoje?',s:'Eu uso esse saldo pro teto do dia. Sem o banco, eu não vejo os gastos sozinho: dá pra mandar o extrato ou conectar depois, pelo menu.'})}<div class="ans">${extMoney('obSaldo','Saldo de hoje')}<p class="err" id="bkErr"></p></div>
  <button class="go" id="bkSaldo" disabled>Continuar</button><button class="later" id="bkLater">Agora não</button>`;
 return `${hd(q)}<div class="ans"><div class="opts tone bkops">${BKM.map(([k,ic,t,d])=>`<button class="opt bkop" data-bkm="${k}"><span class="bkic">${vi(ic,24)}</span><span class="bkt"><strong>${esc(t)}</strong><span class="ex">${esc(d)}</span></span></button>`).join('')}</div></div>`}
/* lê o arquivo no aparelho e mostra o que achou antes de guardar */
async function extEscolhe(inp){const f=inp.files&&inp.files[0];inp.value='';if(!f)return;
 OBX.ext={busy:true};obRender();
 try{const r=await EXT.ler(f);OBX.ext={res:r,nome:f.name}}
 catch(x){OBX.ext={err:x&&x.amigavel?x.message:'Não consegui ler esse arquivo. Tente o OFX do app do banco.'}}
 obRender()}
async function extUsa(){const x=OBX.ext;if(!x||!x.res)return;const extra=x.res.contas.map((c,i)=>{const el=$('#obExtS'+i);if(!el)return {};const v=num(el.value);return Number.isFinite(v)?{saldo:v,saldoEm:TODAY}:{}});
 if(extra.some((e,i)=>x.res.contas[i].tipo==='conta'&&x.res.contas[i].saldo==null&&e.saldo==null)){$('#bkErr').textContent='Coloca o saldo de hoje.';return}
 const btn=$('#extUsa');if(btn){btn.disabled=true;btn.textContent='Guardando…'}
 try{await EXT.salvar(x.res,extra);const c=x.res.contas[0];OBX.bank={ok:true,via:'arquivo',inst:x.res.contas.length>1?x.res.contas.length+' contas':extResumo(c)};window.GWhap&&GWhap('ok')}
 catch(e){OBX.ext={...x,err:e&&e.message||'Não deu pra guardar agora. Tenta de novo.'}}
 obRender()}
async function saldoGo(){const v=num(($('#obSaldo')||{}).value);if(!Number.isFinite(v)){$('#bkErr').textContent='Coloca quanto tem na conta.';return}
 const btn=$('#bkSaldo');if(btn){btn.disabled=true;btn.textContent='Guardando…'}
 try{await EXT.saldo(v)}catch(e){OB.a.saldoManual=v}
 OBX.bank={ok:true,via:'manual'};window.GWhap&&GWhap('ok');OB.i++;obRender()}
async function bankCheck(){try{const i=await GW.api('bank/config');if(i&&i.connected){OBX.bank={ok:true,inst:i.institution};return true}}catch{}return false}
async function bankGo(){const id=$('#obBkId').value.trim(),sec=$('#obBkSec').value.trim(),item=$('#obBkItem').value.trim();
 if(!id||!sec||!item){$('#bkErr').textContent='Cola os três códigos.';return}
 OBX.bank={checking:true};obRender();
 try{const r=await GW.api('bank/config',{body:{clientId:id,clientSecret:sec,itemId:item}});OBX.bank={ok:true,inst:r.institution};S.bank={status:'idle'};loadBank();window.GWhap&&GWhap('ok')}
 catch(x){OBX.bankTry++;OBX.bank={err:x.message||'Não conectou. Confere os códigos.'}}
 obRender()}

/* dia em que o dinheiro cai: o próximo dia citado (este mês ou o que vem); sem dia, o último do mês */
function recOn(r){const t=new Date(NOW.getFullYear(),NOW.getMonth(),NOW.getDate()),dim=(y,m)=>new Date(y,m+1,0).getDate();
 if(!r.dia)return ymd(new Date(t.getFullYear(),t.getMonth(),dim(t.getFullYear(),t.getMonth())));
 let d=new Date(t.getFullYear(),t.getMonth(),Math.min(r.dia,dim(t.getFullYear(),t.getMonth())));
 if(d<t){const y=t.getMonth()===11?t.getFullYear()+1:t.getFullYear(),m=(t.getMonth()+1)%12;d=new Date(y,m,Math.min(r.dia,dim(y,m)))}
 return ymd(d)}
/* ---- carregamento: só abre a home com tudo pronto ---- */
const FRASES=['Fazendo as contas','Organizando sua vida','Lendo suas últimas movimentações','Entendendo como você gasta tanto dinheiro…','Montando suas dívidas','Separando o que é fixo do que escapa','Calculando seus próximos passos','Quase lá'];
function loadHtml(){return `<div class="ldw"><div class="ldorb dito"><i></i>${typeof ditoImg==='function'?ditoImg('pensa',{big:true,cls:'vdld'}):''}</div><p class="ldt" id="ldT">${FRASES[0]}</p><div class="ldbar"><i id="ldB"></i></div><p class="ldsub" id="ldS">Isso leva uns segundos.</p></div>`}
let LD=null;
async function loadRun(){if(LD)return;LD={t0:Date.now(),fi:0};document.body.classList.add('obload');
 const T=$('#ldT'),B=$('#ldB'),setP=p=>{const b=$('#ldB');if(b)b.style.width=Math.round(p*100)+'%'};
 const rot=setInterval(()=>{const t=$('#ldT');if(!t)return;t.classList.add('out');setTimeout(()=>{LD.fi=(LD.fi+1)%FRASES.length;t.textContent=FRASES[Math.min(LD.fi,FRASES.length-1)];t.classList.remove('out')},450)},2600);
 setP(.06);
 /* 1. cria as dívidas */
 const L=(OB.a.dividas||[]).filter(d=>!S.debts.some(x=>x.name===d.nome));
 for(const [i,d] of L.entries()){await put('debts',null,{name:d.nome,total:+d.total||0,paid:0,priority:i+1,due:d.parcelas?(d.valor_parcela?`${d.parcelas}x de ${brlN(d.valor_parcela)}`:`${d.parcelas} parcelas`):'',note:'Montada pelo gestor na sua entrada.',nextDue:'',urgent:!!d.atrasada,status:'aberta',createdAt:Date.now(),updatedAt:Date.now()});setP(.06+.24*(i+1)/L.length)}
 OB.a.dividasN=(OB.a.dividas||[]).length;delete OB.a.dividas;setP(.26);
 /* 1b. o dinheiro que vai cair vira compromisso a receber na agenda (sem dia certo: fim do mês) */
 const RC=(OB.a.receber||[]).filter(r=>!S.agenda.some(a=>a.kind==='receber'&&String(a.title).toLowerCase()===String(r.nome).toLowerCase()));
 for(const r of RC)await put('agenda',null,{title:r.nome,amount:+r.valor||0,kind:'receber',date:recOn(r),recurring:r.mensal&&r.dia?'monthly':'none',until:'',doneDates:[],done:false,updatedAt:Date.now()});
 OB.a.receberN=(OB.a.receber||[]).length;delete OB.a.receber;setP(.3);
 /* 1c. o saldo contado, se não deu pra guardar na hora */
 if(OB.a.saldoManual!=null){try{await EXT.saldo(+OB.a.saldoManual);delete OB.a.saldoManual}catch(e){}}
 /* 2. espera o banco chegar (até 45 s): conectado, extrato ou saldo contado */
 const bank=!!(OBX.bank&&OBX.bank.ok&&!OBX.bank.later);if(bank&&S.bank.status!=='loading'&&!S.txOk)loadBank();
 const fim=Date.now()+45000;
 while(bank&&Date.now()<fim){const s=S.bank.status;if(S.txOk||['noconn','off','err','error'].includes(s))break;
  const k=(Date.now()-LD.t0)/45000;setP(.3+.6*Math.min(1,k));await new Promise(r=>setTimeout(r,500))}
 /* 3. tempo mínimo pra pessoa ler, e fecha */
 const min=bank?7000:5000;while(Date.now()-LD.t0<min){await new Promise(r=>setTimeout(r,300));setP(Math.min(.97,.3+.67*(Date.now()-LD.t0)/min))}
 setP(1);clearInterval(rot);const t=$('#ldT');if(t){t.classList.add('out');setTimeout(()=>{t.textContent='Tudo pronto';t.classList.remove('out')},450)}
 window.GWhap&&GWhap('ok');await new Promise(r=>setTimeout(r,1100));
 document.body.classList.remove('obload');LD=null;if(OB.on&&obSteps()[OB.i]&&obSteps()[OB.i].ty==='load'){OB.i++;obRender()}}

/* ---- liga no fluxo da entrada ---- */
const r0=obRender;obRender=function(){const st=obSteps(),q=st[Math.max(0,Math.min(OB.i,st.length-1))];
 r0();if(!q)return;
 if(q.ty==='intro'){const l=$('#obCard [data-oblater]');if(l&&!(S.settings&&S.settings.perfil))l.remove()}
 const mine={debts:debtsHtml,bank:bankHtml,load:loadHtml}[q.ty];if(!mine)return;
 if(q.ty==='debts'&&!OBX.dv&&OB.a.dividas)OBX.dv={text:'',list:OB.a.dividas,rec:OB.a.receber||[]};
 const sk=$('#obSkip');if(sk)sk.classList.toggle('obh',q.ty!=='debts'||!!(OBX.dv&&OBX.dv.list));
 $('#obCard').innerHTML=`<div class="step">${mine(q)}</div>`;
 if(OBX.dvErr){const e=$('#dvErr');if(e)e.textContent=OBX.dvErr;OBX.dvErr=null}
 if(q.ty==='debts'){const ta=$('#dvTxt');if(ta&&ta.value){ta.style.height='auto';ta.style.height=Math.min(320,ta.scrollHeight+2)+'px'}}
 if(q.ty==='bank'&&!OBX.bank&&!OBX.bankAsk){OBX.bankAsk=1;bankCheck().then(ok=>ok&&obRender())}
 if(q.ty==='load')setTimeout(loadRun,50)};
const s0=obSave;obSave=function(q){if(q.ty==='debts'){if(!(OBX.dv&&OBX.dv.list))return false;OB.a.dividas=OBX.dv.list;OB.a.receber=OBX.dv.rec||[];return true}
 if(q.ty==='bank'&&OBX.bankModo==='manual'&&!(OBX.bank&&OBX.bank.ok)){saldoGo();return false}
 if(q.ty==='bank')return !!(OBX.bank&&OBX.bank.ok);return s0(q)};
const sk0=document.getElementById('obSkip');
document.addEventListener('click',e=>{const t=e.target.closest('button');if(!t||!OB.on)return;
 const q=obSteps()[OB.i];if(!q)return;
 if(t.id==='obSkip'&&q.ty==='debts'){OB.a.dividas=[];OB.a.receber=[];return}
 if(t.id==='obBack'&&q.ty==='bank'&&OBX.bankModo&&!(OBX.bank&&OBX.bank.ok)){e.preventDefault();e.stopPropagation();OBX.bankModo=null;OBX.ext=null;obRender();return}
 if(t.id==='obBack'&&q.ty==='bank'){OBX.bankAsk=0}
 if(t.dataset.bkm!=null&&q.ty==='bank'){e.stopPropagation();OBX.bankModo=t.dataset.bkm||null;OBX.ext=null;if(OBX.bank&&!OBX.bank.ok)OBX.bank=null;window.GWhap&&GWhap('leve');obRender();
  if(OBX.bankModo==='manual')setTimeout(()=>{const i=$('#obSaldo');i&&i.focus()},120);return}
 if(t.id==='extUsa'){e.stopPropagation();extUsa();return}
 if(t.id==='bkSaldo'){e.stopPropagation();saldoGo();return}
 if(t.id==='dvMic'){e.stopPropagation();if(OBX.rec)micStop();else micStart();return}
 if(t.id==='dvGo'){e.stopPropagation();keepText();dvParse();return}
 if(t.id==='dvNone'){e.stopPropagation();if(OBX.rec)return;OBX.dv={text:'',list:[],rec:[]};OB.a.dividas=[];OB.a.receber=[];OB.i++;obRender();return}
 if(t.id==='dvRe'){e.stopPropagation();OBX.dv={text:OBX.dv&&OBX.dv.text||''};obRender();setTimeout(()=>{const a=$('#dvTxt');a&&a.focus()},80);return}
 if(t.dataset.dvx!=null){e.stopPropagation();OBX.dv.list.splice(+t.dataset.dvx,1);obRender();return}
 if(t.dataset.rcx!=null){e.stopPropagation();(OBX.dv.rec||[]).splice(+t.dataset.rcx,1);obRender();return}
 if(t.id==='bkGo'){e.stopPropagation();bankGo();return}
 if(t.id==='bkLater'){e.stopPropagation();OBX.bank={ok:true,later:true};OB.i++;obRender();return}},true);
document.addEventListener('change',e=>{if(e.target.id==='obExt'&&OB.on)extEscolhe(e.target)});
document.addEventListener('input',e=>{const id=e.target.id||'';
 if(id==='obSaldo'){const b=$('#bkSaldo');if(b)b.disabled=!Number.isFinite(num(e.target.value))}
 if(/^obExtS\d+$/.test(id)){const b=$('#extUsa'),x=OBX.ext;if(b&&x&&x.res)b.disabled=x.res.contas.some((c,i)=>c.tipo==='conta'&&c.saldo==null&&!Number.isFinite(num(($('#obExtS'+i)||{}).value)))}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='obSaldo'&&OB.on){e.preventDefault();saldoGo()}});
document.addEventListener('input',e=>{if(e.target.id==='dvTxt'){OBX.dv={text:e.target.value};e.target.style.height='auto';e.target.style.height=Math.min(320,e.target.scrollHeight+2)+'px';dvSync(e.target.value)}});
document.addEventListener('submit',e=>{if(e.target.id==='obBk'){e.preventDefault();bankGo()}});
})();
