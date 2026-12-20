/* ---------- versão site: banco pela Pluggy, notificações, convites e chave ---------- */
var GW=(window.claude&&window.claude.web)||null;
var WEBX={pushT:0};
document.body.classList.add('web');
function cuidCfg(){return (S.settings&&S.settings.cuidado)||{}}
function cuidBusca(){return String(cuidCfg().busca||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().trim()}
function cuidNome(){return String(cuidCfg().nome||'Cuidado').slice(0,24)}
function cuidDesc(){const c=cuidCfg();return String(c.desc||('gasto com '+cuidNome())).slice(0,40)}
function cuidTitle(){const d=cuidDesc();return d.charAt(0).toUpperCase()+d.slice(1)}
function capLab(k){return k==='cuid'?cuidNome():(CAPS.find(c=>c[0]===k)||[k,k])[1]}
Object.assign(MIC,{bank:'<path d="M3.5 9.5 12 4.5l8.5 5"/><path d="M5.5 10.5v7M9.8 10.5v7M14.2 10.5v7M18.5 10.5v7M3.5 20h17"/>',
 push:'<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/><path d="M20.6 7.2a5.5 5.5 0 0 0-2.3-3.6M3.4 7.2a5.5 5.5 0 0 1 2.3-3.6"/>',
 heart:'<path d="M12 19.5s-7.5-4.5-7.5-10A4.2 4.2 0 0 1 12 7.2a4.2 4.2 0 0 1 7.5 2.3c0 5.5-7.5 10-7.5 10z"/>',
 key:'<circle cx="8" cy="15.5" r="4"/><path d="M11 12.5l8.5-8.5M16.2 7.3l2.6 2.6M13.8 9.7l2 2"/>',
 box:'<path d="M12 3.5v11M7.5 10l4.5 4.5 4.5-4.5M4.5 20h15"/>',
 chat:'<path d="M4.5 5.5h15v10h-8.8l-6.2 4.2z"/>'});
function webMenuRows(){if(!GW)return '';const r=(id,k,l)=>`<button class="mrow" id="${id}">${micon(k)}<span class="ml">${l}</span>${CHEV}</button>`;
 return `<div class="mgrp">${r('mwBank','bank','Banco')}${r('mwPush','push','Notificações')}${r('mwCuid','heart','Gasto em cuidado')}</div>
 <div class="mgrp">${GW.role()==='owner'?r('mwInv','gift','Convidar alguém'):''}${r('mwKey','key','Chave de acesso')}${r('mwData','box','Cópia dos seus dados')}${S.settings&&/^https:\/\/claude\.ai\//.test(S.settings.gestorUrl||'')?r('mwChat','chat','Conversar com o gestor no Claude'):''}</div>`}
const wTop=(x)=>`<div class="shbar"><span></span><button class="cap glass" data-close>${x||'Fechar'}</button></div>`;

/* banco */
async function webBankSheet(){openSheet(wTop()+`<h2 class="ftitle">Banco</h2><p class="dsub">Conferindo a conexão…</p>`,'rgba(110,240,160,.2)');
 let info=null;try{info=await GW.api('bank/config')}catch(x){openSheet(wTop()+`<h2 class="ftitle">Banco</h2><p class="dsub">${esc(x.code==='offline'?'Sem internet agora.':'Não deu pra conferir agora.')}</p>`,'rgba(110,240,160,.2)');return}
 if(!info||!info.connected){webBankForm();return}
 openSheet(wTop()+`<h2 class="ftitle">Banco</h2><div class="grp"><div class="cell"><span>Conectado</span><b class="wok">${esc(info.institution||'Banco')}</b></div><div class="cell"><span>Pela</span><b class="wok">Pluggy · só leitura</b></div></div>
 <p class="dsub">Eu leio saldo, cartão, fatura, caixinhas e movimentações. Não faço Pix, pagamento nem transferência.</p>
 <button class="bigbtn glass" id="wbRef">Atualizar agora</button><button class="bigbtn glass" id="wbSwap">Trocar os códigos</button><button class="del red" id="wbOff">Desconectar o banco</button>`,'rgba(110,240,160,.2)')}
function webBankForm(){openSheet(`<form id="wbForm" autocomplete="off"><div class="shbar"><button type="button" class="cap glass" data-close>Cancelar</button><button class="cap yel">Conectar</button></div>
 <h2 class="ftitle">Conectar o banco</h2>
 <p class="dsub">O Gestor lê seu banco pelo Open Finance, através da Pluggy. É grátis pra uso pessoal e é só leitura.</p>
 <ol class="wsteps"><li>Entre em <b>meu.pluggy.ai</b> e conecte seu banco.</li><li>Abra <b>Acesso à API</b>, ative e escolha a conexão do banco.</li><li>Copie os três códigos e cole aqui embaixo.</li></ol>
 <div class="grp"><label class="cell"><span>Client ID</span><input id="wbId" required autocapitalize="off" spellcheck="false" placeholder="cole aqui"></label><label class="cell"><span>Client Secret</span><input id="wbSec" type="password" required autocapitalize="off" spellcheck="false" placeholder="cole aqui"></label><label class="cell"><span>Item ID</span><input id="wbItem" required autocapitalize="off" spellcheck="false" placeholder="cole aqui"></label></div>
 <p class="dsub">Os códigos ficam só no seu espaço. Não mande pra ninguém, nem numa conversa.</p></form>`,'rgba(110,240,160,.2)')}

/* notificações */
function swReady(){if(!('serviceWorker' in navigator))return Promise.resolve(null);return Promise.race([navigator.serviceWorker.ready,new Promise(r=>setTimeout(()=>r(null),2500))])}
function b64u(buf){if(!buf)return '';return btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
function u8key(s){const b=atob(s.replace(/-/g,'+').replace(/_/g,'/')+'==='.slice((s.length+3)%4));return Uint8Array.from(b,c=>c.charCodeAt(0))}
async function webPushSheet(){const ok='serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window,need=GW.isIOS()&&!GW.isStandalone(),perm=ok?Notification.permission:'x';
 let sub=null;if(ok&&!need&&perm==='granted'){try{const reg=await swReady();sub=reg&&await reg.pushManager.getSubscription()}catch{}}
 const what=`<p class="dsub">Eu olho o banco de 2 em 2 horas, das 8h às 20h, e aviso quando entra dinheiro, quando um gasto pesa no teto e quando você guarda. O gasto em cuidado chega sem nome, só você entende.</p>`;
 openSheet(wTop()+`<h2 class="ftitle">Notificações</h2>${need?`<p class="dsub">No iPhone, a notificação só funciona com o Gestor instalado.</p><ol class="wsteps"><li>Abra este endereço no Safari.</li><li>Toque em Compartilhar e escolha <b>Adicionar à Tela de Início</b>.</li><li>Abra pelo ícone e ligue aqui.</li></ol>`
 :!ok?`<p class="dsub">Este navegador não recebe notificação de site.</p>`
 :perm==='denied'?`<p class="dsub">As notificações estão bloqueadas pra este app. Libere em Ajustes › Notificações › Gestor e volte aqui.</p>`
 :sub?`<div class="grp"><div class="cell"><span>Neste aparelho</span><b class="wok">Ligadas</b></div></div>${what}<button class="bigbtn glass" id="wpTest">Mandar um teste</button>`
 :what+`<button class="bigbtn yel" id="wpOn">Ligar notificações</button>`}`,'rgba(255,196,60,.2)')}
async function webPushOn(btn){let perm='default';try{perm=await Notification.requestPermission()}catch{}
 if(perm!=='granted'){toast('Sem permissão, não dá pra avisar');webPushSheet();return}
 btn.disabled=true;btn.textContent='Ligando…';
 try{const reg=await swReady();if(!reg)throw new Error('sw');const {key}=await GW.api('push/key');
  let sub=await reg.pushManager.getSubscription();
  if(sub&&b64u(sub.options&&sub.options.applicationServerKey)!==key){try{await sub.unsubscribe()}catch{}sub=null}
  if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:u8key(key)});
  await GW.api('push/sub',{body:{subscription:sub.toJSON()}});
  const r=await GW.api('push/test',{method:'POST'});
  toast(r.sent?'Ligado! Chegou o teste aí?':'Ligado. Se o teste não chegar, confere em Ajustes.');webPushSheet()}
 catch{toast('Não deu pra ligar agora');btn.disabled=false;btn.textContent='Ligar notificações'}}
async function webPushSync(){try{if(!('Notification' in window)||Notification.permission!=='granted')return;const reg=await swReady(),sub=reg&&await reg.pushManager.getSubscription();if(sub)await GW.api('push/sub',{body:{subscription:sub.toJSON()}})}catch{}}

/* convite (só quem criou o app) */
async function webInviteSheet(){openSheet(wTop()+`<h2 class="ftitle">Convidar alguém</h2><p class="dsub">Criando o convite…</p>`,'rgba(255,196,60,.2)');
 try{const {code}=await GW.api('invite',{method:'POST'}),link=location.origin+'/?convite='+code;
  openSheet(wTop()+`<h2 class="ftitle">Convidar alguém</h2><p class="dsub">Cada convite vale pra uma pessoa. Ela entra com um espaço só dela: você não vê nada dela, e ela não vê nada seu.</p>
  <div class="wcode" aria-label="Código do convite">${esc(code)}</div>
  <button class="bigbtn yel" id="wiShare" data-code="${esc(code)}" data-link="${esc(link)}">Mandar o convite</button><button class="bigbtn glass" id="wiCopy" data-link="${esc(link)}">Copiar o link</button>`,'rgba(255,196,60,.2)')}
 catch(x){closeSheet();toast(x.message||'Não deu pra criar o convite')}}

/* chave de acesso */
function webKeySheet(){openSheet(wTop()+`<h2 class="ftitle">Chave de acesso</h2><p class="dsub">É com ela que você entra no Gestor em outro aparelho. Quem tiver essa chave abre seus dados: guarde num lugar seguro e não mande pra ninguém.</p>
 <div class="wkey" id="wkBox">••••••••••••••••••••••••</div><button class="bigbtn glass" id="wkShow">Mostrar a chave</button><button class="bigbtn yel" id="wkCopy">Copiar a chave</button>
 <button class="del red" id="wkOut">Sair deste aparelho</button>`,'rgba(150,110,255,.25)')}
async function wCopy(t){try{await navigator.clipboard.writeText(t);return true}catch{const a=document.createElement('textarea');a.value=t;a.setAttribute('readonly','');a.style.position='fixed';a.style.opacity='0';document.body.appendChild(a);a.select();let ok=false;try{ok=document.execCommand('copy')}catch{}a.remove();return ok}}

/* cópia dos dados */
function webDataSheet(){openSheet(wTop()+`<h2 class="ftitle">Cópia dos seus dados</h2><p class="dsub">Baixe uma cópia de tudo o que está guardado aqui, ou traga uma cópia de outro lugar. A cópia tem seus dados: guarde com cuidado.</p>
 <button class="bigbtn glass" id="wdExp">Baixar uma cópia</button><button class="bigbtn glass" id="wdImpB">Trazer uma cópia</button><input type="file" id="wdImp" class="vh" accept="application/json,.json" tabindex="-1" aria-hidden="true">`,'rgba(150,110,255,.25)')}
async function webShareFile(name,text){const blob=new Blob([text],{type:'application/json'});
 try{const f=new File([blob],name,{type:'application/json'});if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f]});return}}catch(e){if(e&&e.name==='AbortError')return}
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}

/* gasto em cuidado */
function webCuidSheet(){const c=cuidCfg(),cap=+sett().budgets.cuid||0;
 openSheet(`<form id="wcForm"><div class="shbar"><button type="button" class="cap glass" data-close>Cancelar</button><button class="cap yel">Salvar</button></div>
 <h2 class="ftitle">Gasto em cuidado</h2><p class="dsub" style="margin-bottom:16px">Um gasto que você quer diminuir no seu tempo, sem sermão. Ele ganha teto próprio, aviso discreto e troféus que só você vê.</p>
 <div class="grp"><label class="cell"><span>Nome curto</span><input id="wcNome" maxlength="24" value="${esc(c.nome||'')}" placeholder="ex.: Apostas" required></label>
 <label class="cell"><span>Como aparece no extrato</span><input id="wcBusca" maxlength="40" value="${esc(c.busca||'')}" placeholder="uma palavra" autocapitalize="characters" spellcheck="false" required></label>
 <label class="cell"><span>Como chamar o gasto</span><input id="wcDesc" maxlength="40" value="${esc(c.desc||'')}" placeholder="ex.: aposta"></label>
 <label class="cell"><span>Teto do mês</span><input id="wcCap" inputmode="decimal" value="${cap?esc(cap):''}" placeholder="R$ 0"></label></div>
 <p class="dsub">A meta pode ser zero. Cada dia firme vira troféu.</p>
 ${c.busca?`<button type="button" class="del red" id="wcOff">Parar de acompanhar</button>`:''}</form>`,'rgba(214,146,255,.25)')}

/* cliques e formulários da versão site */
document.addEventListener('click',async e=>{if(!GW)return;const t=e.target.closest('button,a');if(!t)return;
 if(t.id==='mwBank'||t.id==='wbOpen'){webBankSheet();return}
 if(t.id==='mwPush'){webPushSheet();return}
 if(t.id==='mwCuid'){webCuidSheet();return}
 if(t.id==='mwInv'){webInviteSheet();return}
 if(t.id==='mwKey'){webKeySheet();return}
 if(t.id==='mwData'){webDataSheet();return}
 if(t.id==='mwChat'){const u=S.settings&&S.settings.gestorUrl;if(u&&/^https:\/\/claude\.ai\//.test(u))window.open(u,'_blank','noopener');return}
 if(t.id==='wbRef'){closeSheet();S.bank={status:'idle'};loadBank();toast('Atualizando os dados do banco…');return}
 if(t.id==='wbSwap'){webBankForm();return}
 if(t.id==='wbOff'){if(!t.dataset.sure){t.dataset.sure=1;t.textContent='Toque de novo pra desconectar';return}
  try{await GW.api('bank/config',{method:'DELETE'});closeSheet();S.bank={status:'idle'};S.tx=[];S.bills=[];loadBank();toast('Banco desconectado')}catch{toast('Não desconectou, tenta de novo')}return}
 if(t.id==='wpOn'){webPushOn(t);return}
 if(t.id==='wpTest'){t.disabled=true;try{const r=await GW.api('push/test',{method:'POST'});toast(r.sent?'Teste enviado':'Não chegou em nenhum aparelho. Liga de novo.')}catch{toast('Não deu pra mandar agora')}t.disabled=false;return}
 if(t.id==='wiShare'){const link=t.dataset.link,code=t.dataset.code,msg=`Te chamei pro Gestor, um app que organiza o dinheiro com você, sem julgamento. No iPhone, abre no Safari e adiciona à Tela de Início. Seu convite: ${code}`;
  try{if(navigator.share){await navigator.share({title:'Gestor',text:msg,url:link});return}}catch(x){if(x&&x.name==='AbortError')return}
  toast(await wCopy(msg+' '+link)?'Convite copiado':'Copie o código: '+code);return}
 if(t.id==='wiCopy'){toast(await wCopy(t.dataset.link)?'Link copiado':'Não deu pra copiar');return}
 if(t.id==='wkShow'){const b=$('#wkBox');if(b){b.textContent=GW.token()||'';b.classList.add('on')}t.remove();return}
 if(t.id==='wkCopy'){toast(await wCopy(GW.token()||'')?'Chave copiada. Guarde num lugar seguro.':'Não deu pra copiar');return}
 if(t.id==='wkOut'){if(!t.dataset.sure){t.dataset.sure=1;t.textContent='Toque de novo. Sem a chave, você não entra de novo.';return}GW.logout();return}
 if(t.id==='wdExp'){t.disabled=true;try{const j=await GW.api('export');await webShareFile('gestor-copia-'+TODAY+'.json',JSON.stringify(j,null,1))}catch{toast('Não deu pra baixar agora')}t.disabled=false;return}
 if(t.id==='wdImpB'){const i=$('#wdImp');if(i)i.click();return}
 if(t.id==='wcOff'){if(!t.dataset.sure){t.dataset.sure=1;t.textContent='Toque de novo pra parar';return}await saveSettings({cuidado:null});if(S.cap==='cuid')S.cap='comida';closeSheet();toast('Parei de acompanhar');renderAll();return}
});
document.addEventListener('submit',async e=>{const f=e.target;if(!GW||!['wbForm','wcForm'].includes(f.id))return;e.preventDefault();
 const b=f.querySelector('.cap.yel');
 if(f.id==='wbForm'){b.disabled=true;b.textContent='Conferindo…';
  try{const r=await GW.api('bank/config',{body:{clientId:$('#wbId').value,clientSecret:$('#wbSec').value,itemId:$('#wbItem').value}});closeSheet();toast('Conectado: '+(r.institution||'banco'));S.bank={status:'idle'};loadBank()}
  catch(x){toast(x.message||'Não conectou');b.disabled=false;b.textContent='Conectar'}return}
 if(f.id==='wcForm'){const nome=$('#wcNome').value.trim(),busca=$('#wcBusca').value.trim(),desc=$('#wcDesc').value.trim(),cap=num($('#wcCap').value);
  if(!nome||!busca){toast('Falta o nome e como aparece no extrato');return}
  await saveSettings({cuidado:{nome,busca,desc},budgets:{...((S.settings&&S.settings.budgets)||DEF.budgets),cuid:Number.isFinite(cap)&&cap>=0?Math.round(cap):1000}});closeSheet();toast('Guardado. Tô de olho com você.');renderAll()}
});
document.addEventListener('change',async e=>{if(!GW||e.target.id!=='wdImp')return;const f=e.target.files&&e.target.files[0];e.target.value='';if(!f)return;
 try{if(f.size>4e6){toast('Arquivo grande demais');return}const j=JSON.parse(await f.text());if(!j||typeof j!=='object'||(!j.state&&!j.cols)){toast('Esse arquivo não é uma cópia do Gestor');return}
  const r=await GW.api('import',{body:j});await GW.refresh();closeSheet();toast('Pronto: '+r.imported+' itens trazidos');if(S.bank.status!=='ok'){S.bank={status:'idle'};loadBank()}}
 catch{toast('Não deu pra trazer essa cópia')}});
if(GW)claude.whenAuthed(()=>{setTimeout(webPushSync,4000);if(GW.justJoined())setTimeout(()=>toast('Pronto! Sua chave de acesso fica em Menu › Chave de acesso.'),2600)});
/* ---------- arena: cada dívida vira um monstro ---------- */
const MFAM=[
 ['cartao','Cartão de crédito','Bocão',15.19],
 ['cheque','Cheque especial','Sorrateiro',7.42],
 ['pessoal','Empréstimo pessoal','Touro',6.54],
 ['carne','Carnê ou crediário','Sereia',6.54],
 ['consignado','Consignado','Acorrentado',2.1],
 ['financiamento','Financiamento de casa ou carro','Gigante',1.96],
 ['contas','Conta atrasada','Barulhento',1],
 ['impostos','Imposto','Olho',1.2],
 ['pessoa','Dívida com alguém','Duas Cabeças',0],
 ['outra','Outra','Vira-lata',null]];
const MFORMA=['Bichinho','Submonstro','Monstro','Monstrão','Bicho de sete cabeças'];
const MFURIA=[['Dormindo','#8fa6ff'],['Calmo','#79e0a6'],['Bravo','#ffd166'],['Furioso','#ff8a3d'],['Em chamas','#ff4b3e']];
const MARTE={cartao:'/monstros/bocao/'};
const MSALMIN=1621; // salário mínimo de 2026: base de quem não disse a renda
const MHEVC=(()=>{const u=navigator.userAgent;return /iP(hone|ad|od)/.test(u)||(/Safari\//.test(u)&&!/Chrome|Chromium|Edg|OPR|Firefox|Android/.test(u))})();
const MFLAME='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12.6 2.4c.5 3 3.4 4.8 4.7 7.5 1.7 3.5-.4 8.9-5 9.5-4.6.5-7.6-3.1-6.8-7 .4-2 1.7-3.2 2.6-4.7.3 1.4.9 2.5 2 3-.4-3.3.8-6.1 2.5-8.3z"/></svg>';
function mNorm(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()}
function mGuess(d){const n=mNorm(d&&d.name);
 if(/consignado/.test(n))return 'consignado';
 if(/emprestimo|credito pessoal/.test(n))return 'pessoal';
 if(/cartao|fatura|rotativo|nu ?bank|itau|bradesco|santander|\bc6\b|picpay|mercado pago|\bneon\b/.test(n))return 'cartao';
 if(/cheque|limite da conta/.test(n))return 'cheque';
 if(/financiamento|carro|moto|apartamento|imovel/.test(n))return 'financiamento';
 if(/carne|crediario|loja|parcelado/.test(n))return 'carne';
 if(/imposto|iptu|ipva|receita|\bir\b|inss|simples/.test(n))return 'impostos';
 if(/luz|energia|agua|internet|aluguel|condominio|gas|telefone|celular|conta/.test(n))return 'contas';
 if(/^[a-z]+( [a-z]+)?$/.test(n)&&n.length<=18)return 'pessoa';
 return 'outra'}
function mFam(d){const k=d.familia||mGuess(d);return MFAM.find(f=>f[0]===k)||MFAM[MFAM.length-1]}
function mRenda(){const r=+(((sett()||{}).perfil||{}).renda)||0;return r>0?r:MSALMIN}
function mForma(d){const q=remOf(d)/mRenda();return q<=7/30?0:q<=1?1:q<=3?2:q<=6?3:4}
function mJuros(d){if(d.juros!=null&&d.juros!==''&&Number.isFinite(+d.juros))return +d.juros;return mFam(d)[3]}
function mLate(d){const x=dueOf(d);return !!(x&&x.on<TODAY)}
function mFuria(d){const j=mJuros(d);let l=j==null?2:j<=0?0:j<=3?1:j<=5?2:j<=10?3:4;if(mLate(d))l=Math.min(4,l+1);return l}
function mSleep(d){return mFam(d)[0]==='financiamento'&&!mLate(d)}
function mPct(j){return (Math.round(j*10)/10).toLocaleString('pt-BR')+'%'}
function mAlvos(){const open=(S.debts||[]).filter(d=>d.status!=='quitada'&&remOf(d)>0),vivos=open.filter(d=>!mSleep(d));
 if(!vivos.length)return {list:[],dorm:open.length};
 const sc=d=>(mFuria(d)+1)*(mForma(d)+1),pp=d=>{const t=+d.total||0;return t?Math.min(1,(+d.paid||0)/t):0};
 const per=[...vivos].sort((a,b)=>sc(b)-sc(a)||remOf(b)-remOf(a))[0],rest=vivos.filter(d=>d!==per);
 const quase=rest.length?[...rest].sort((a,b)=>pp(b)-pp(a)||remOf(a)-remOf(b))[0]:null;
 const list=[['perigo','Mais perigoso',per]];if(quase)list.push(['perto','Mais perto de cair',quase]);
 return {list,dorm:open.length-vivos.length}}
function mClip(base,n){return base+n+(MHEVC?'.mov':'.webm')}
const MBLOB=new Map();
function mPre(base,n){const u=mClip(base,n);if(!MBLOB.has(u))MBLOB.set(u,fetch(u).then(r=>r.ok?r.blob():null).then(b=>b?URL.createObjectURL(b):null).catch(()=>null));return MBLOB.get(u)}
function mStage(d,o){o=o||{};const f=mFam(d),fo=o.fo??mForma(d),fu=o.fu??mFuria(d),base=MARTE[f[0]],sc=[.56,.68,.8,.9,1][fo];
 const inner=base?`<span class="mon" data-base="${base}" style="--sc:${sc}"><video class="idle" muted playsinline loop${RMQ.matches?'':' autoplay'} preload="auto" disablepictureinpicture disableremoteplayback poster="${base}parado.webp" src="${mClip(base,'parado')}"></video></span>`
  :`<span class="mon nada" style="--sc:${sc}"><i></i><small>${esc(f[2])} ainda em produção</small></span>`;
 return `<span class="arn-glow" style="--fc:${MFURIA[fu][1]}"></span>${inner}<span class="arn-badge">${MFORMA[fo]}</span>`}
const ARN={k:'',tab:'perigo',io:null};
function mWatch(box){if(!('IntersectionObserver' in window))return;
 if(!ARN.io)ARN.io=new IntersectionObserver(es=>{for(const e of es){const v=e.target;if(e.isIntersecting&&!RMQ.matches&&!v.closest('.mon.caiu'))v.play().catch(()=>{});else v.pause()}},{threshold:.15});
 box.querySelectorAll('video.idle').forEach(v=>ARN.io.observe(v))}
function mUnwatch(box){if(ARN.io)box.querySelectorAll('video').forEach(v=>ARN.io.unobserve(v))}
function renderArena(){const anchor=$('#dSort');if(!anchor)return;let box=$('#arena');
 if(!box){box=document.createElement('section');box.id='arena';box.className='arena';box.setAttribute('aria-label','Arena das dívidas');anchor.parentNode.insertBefore(box,anchor)}
 if(!S.loaded.debts){box.hidden=true;return}
 const {list,dorm}=mAlvos();
 if(!list.length&&!(S.debts||[]).length){box.hidden=false;if(ARN.k==='demo')return;ARN.k='demo';mUnwatch(box);
  box.innerHTML=`<div class="arn-top"><span class="arn-k">Exemplo</span></div>
  <button class="arn-stage" id="arnDemo" aria-label="Bocão de exemplo. Toque pra cadastrar uma dívida">${mStage({familia:'cartao',name:''},{fo:3,fu:4})}</button>
  <div class="arn-info"><b class="arn-boss">Bocão</b><div class="arn-sub"><span>o chefe do cartão de crédito</span></div>
  <p class="arn-calm">Cada dívida que você cadastra vira um monstro aqui. Dívida de cartão vira o Bocão.</p><button class="bigbtn yel" id="arnNova">Cadastrar dívida</button></div>`;
  mWatch(box);return}
 if(!list.length){mUnwatch(box);ARN.k='';box.hidden=!dorm;box.innerHTML=dorm?`<p class="arn-calm">${dorm>1?dorm+' gigantes dormindo':'Um gigante dormindo'}. Tá em dia, deixa quieto.</p>`:'';return}
 box.hidden=false;if(!list.some(x=>x[0]===ARN.tab))ARN.tab=list[0][0];
 const d=list.find(x=>x[0]===ARN.tab)[2],f=mFam(d),fo=mForma(d),fu=mFuria(d),j=mJuros(d),r=remOf(d),t=+d.total||0,hp=t?Math.max(0,Math.min(100,r/t*100)):100;
 const k=[ARN.tab,d.id,f[0],fo,fu,list.map(x=>x[2].id).join(),dorm].join('|');
 if(k===ARN.k){const i=box.querySelector('.arn-hp i');if(i)i.style.width=hp.toFixed(1)+'%';const v=box.querySelector('.arn-v');if(v)v.textContent=brl0(r)+' de vida';return}
 ARN.k=k;mUnwatch(box);
 box.innerHTML=`<div class="arn-top">${list.length>1?`<div class="chips arn-tabs" role="tablist">${list.map(([kk,l])=>`<button class="chip${kk===ARN.tab?' on':''}" data-arena="${kk}" role="tab" aria-selected="${kk===ARN.tab}">${l}</button>`).join('')}</div>`:`<span class="arn-k">${list[0][1]}</span>`}</div>
 <button class="arn-stage" data-debt="${esc(d.id)}" aria-label="${esc(f[2]+', '+MFORMA[fo]+', '+d.name+', '+brl0(r)+' de vida')}">${mStage(d)}</button>
 <div class="arn-info"><b class="arn-boss">${esc(f[2])}</b><div class="arn-sub"><span>${esc(d.name)}</span>${j!=null&&j>0?`<span>${mPct(j)} de juros ao mês</span>`:''}${mLate(d)?'<span class="late">atrasada</span>':''}</div>
 <div class="arn-hp" style="--fc:${MFURIA[fu][1]}"><i style="width:${hp.toFixed(1)}%"></i></div>
 <div class="arn-row"><span class="arn-v">${esc(brl0(r))} de vida</span><span class="arn-fu" style="color:${MFURIA[fu][1]}">${MFLAME}${MFURIA[fu][0]}</span></div>
 ${dorm?`<p class="arn-calm">${dorm>1?dorm+' gigantes dormindo':'Um gigante dormindo'} fora da arena. Tá em dia.</p>`:''}</div>`;
 mWatch(box)}
function mDano(host,v){if(!host||!(v>0))return;const s=document.createElement('span');s.className='dmg';s.textContent='−'+brl0(v);host.appendChild(s);setTimeout(()=>s.remove(),1700)}
async function mEvento(mon,nome,v,fim){if(!mon)return;const base=mon.dataset.base,idle=mon.querySelector('video.idle');
 mDano(mon.parentNode,v);mon.classList.remove('hit');void mon.offsetWidth;mon.classList.add('hit');
 const acabou=()=>{if(nome==='derrotado'){mon.classList.add('caiu');fim&&setTimeout(fim,900)}};
 if(!base||!idle||RMQ.matches){acabou();return}
 const pre=await Promise.race([mPre(base,nome),new Promise(r=>setTimeout(()=>r(null),1200))]);
 const ev=document.createElement('video');ev.className='ev';ev.muted=true;ev.playsInline=true;ev.setAttribute('playsinline','');ev.preload='auto';ev.src=pre||mClip(base,nome);mon.appendChild(ev);
 const volta=()=>{ev.remove();idle.style.opacity=1;idle.play().catch(()=>{})};
 ev.addEventListener('playing',()=>{ev.style.opacity=1;idle.style.opacity=0;idle.pause();idle.currentTime=0},{once:true});
 ev.addEventListener('ended',()=>{if(nome==='derrotado'){acabou();return}volta()},{once:true});
 ev.addEventListener('error',()=>{volta();acabou()},{once:true});
 ev.play().catch(()=>{volta();acabou()})}
function mSheet(id){const d=S.debts.find(x=>x.id===id),body=$('#sheetBody');if(!d||!body)return;const mg=body.querySelector('.mg');if(!mg)return;
 const ev=WEBX.bossEv&&WEBX.bossEv.id===id&&Date.now()-WEBX.bossEv.at<9000?WEBX.bossEv:null;if(ev)WEBX.bossEv=null;
 if(d.status==='quitada'&&!ev)return;
 const f=mFam(d),fo=ev?ev.fo:mForma(d),fu=ev?ev.fu:mFuria(d),w=document.createElement('div');w.className='dv-arena';
 w.innerHTML=`<div class="arn-stage">${mStage(d,{fo,fu})}</div><p class="dv-mon"><b>${esc(f[2])}</b> · ${MFORMA[fo]} · <span style="color:${MFURIA[fu][1]}">${MFURIA[fu][0]}</span>${d.familia?'':` · <button type="button" class="dv-tipo" data-edit="${esc(id)}">é ${esc(f[1].toLowerCase())}?</button>`}</p>`;
 mg.replaceWith(w);
 {const b=MARTE[f[0]];if(b&&d.status!=='quitada'){mPre(b,'apanhando');mPre(b,'critico');mPre(b,'derrotado')}}
 if(ev)setTimeout(()=>mEvento(w.querySelector('.mon'),ev.ev,ev.v,()=>{const st=w.querySelector('.arn-stage');if(st){const b=document.createElement('span');b.className='dv-win';b.textContent='Derrotado!';st.appendChild(b)}}),160)}
function mForm(id){const fm=$('#debtForm');if(!fm||fm.querySelector('#dfFam'))return;const d=S.debts.find(x=>x.id===id)||{},cur=d.familia||(id?mGuess(d):'');
 const g=document.createElement('div');g.className='grp';
 g.innerHTML=`<label class="cell"><span>Tipo</span><select id="dfFam" data-auto="${d.familia?'':'1'}"><option value="">Escolher</option>${MFAM.map(f=>`<option value="${f[0]}"${f[0]===cur?' selected':''}>${esc(f[1])}</option>`).join('')}</select></label><label class="cell"><span>Juros ao mês</span><input id="dfJur" inputmode="decimal" placeholder="não sei" value="${d.juros!=null&&d.juros!==''?esc(String(d.juros).replace('.',',')):''}"></label>`;
 const first=fm.querySelector('.grp');if(first)first.after(g);else fm.appendChild(g);
 const p=document.createElement('p');p.className='dsub mhint';p.textContent='O tipo escolhe o monstro. Os juros deixam ele mais bravo. Se não souber, uso a média do Banco Central pra esse tipo.';g.after(p);
 const nm=$('#dfName'),sel=$('#dfFam');if(nm)nm.addEventListener('input',()=>{if(sel.dataset.auto==='1')sel.value=nm.value.trim()?mGuess({name:nm.value}):''});sel.addEventListener('change',()=>{sel.dataset.auto=''})}
document.addEventListener('submit',e=>{if(e.target.id!=='debtForm')return;const s=$('#dfFam'),j=$('#dfJur');if(!s)return;const jv=j&&j.value.trim()?num(j.value):null;
 WEBX.debtExtra={familia:s.value||null,juros:jv!=null&&Number.isFinite(jv)&&jv>=0&&jv<=100?Math.round(jv*100)/100:null}},true);
document.addEventListener('click',e=>{if(e.target.closest('#arnNova,#arnDemo')){debtEdit(null);return}const t=e.target.closest('[data-arena]');if(!t)return;ARN.tab=t.dataset.arena;ARN.k='';renderArena()});
{const _put=put;put=async function(col,id,data){if(col==='debts'&&WEBX.debtExtra){data={...data,...WEBX.debtExtra};WEBX.debtExtra=null}return _put(col,id,data)};
 const _rd=renderDebts;renderDebts=function(){_rd();try{renderArena()}catch(x){console.warn('arena',x)}};
 const _dv=debtView;debtView=function(id){_dv(id);try{mSheet(id)}catch(x){console.warn('arena',x)}};
 const _de=debtEdit;debtEdit=function(id){_de(id);try{mForm(id)}catch(x){console.warn('arena',x)}};
 const _pd=payDebt;payDebt=async function(id,v){const d=S.debts.find(x=>x.id===id),r0=d?remOf(d):0,fo=d?mForma(d):0,fu=d?mFuria(d):0,ok=await _pd(id,v);
  if(ok&&d)WEBX.bossEv={id,ev:v>=r0-0.005?'derrotado':v>=r0*0.2?'critico':'apanhando',v,fo,fu,at:Date.now()};return ok}}
{const st=document.createElement('style');st.textContent=`
.arena{position:relative;margin:22px 0 6px;padding:14px 14px 16px;border-radius:30px;background:radial-gradient(130% 80% at 50% 108%,rgba(255,255,255,.09),rgba(255,255,255,0) 62%),rgba(255,255,255,.045);box-shadow:inset 0 1px 1px rgba(255,255,255,.16)}
.arn-top{display:flex;align-items:center;min-height:34px;margin:0 2px}
.arena .arn-tabs{margin:0;flex-wrap:nowrap;overflow:visible}
.arn-k{font-size:13px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--l2)}
.arn-stage{position:relative;display:block;width:100%;height:clamp(270px,80vw,390px);margin:0;padding:0;border:0;background:none;color:inherit;font:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent;overflow:visible}
.arn-glow{position:absolute;left:50%;bottom:3%;width:80%;height:60%;transform:translateX(-50%);border-radius:50%;background:radial-gradient(closest-side,var(--fc),transparent 72%);opacity:.3;filter:blur(24px);pointer-events:none}
.mon{position:absolute;inset:0;display:block;transform-origin:50% 92%;transform:scale(var(--sc,1));pointer-events:none}
.mon video{position:absolute;left:50%;bottom:0;height:118%;width:auto;aspect-ratio:3/4;transform:translateX(-50%);object-fit:contain;background:transparent}
.mon video.ev{opacity:0}
.mon.hit{animation:mHit .6s cubic-bezier(.2,.9,.3,1)}
@keyframes mHit{0%{filter:none}12%{filter:brightness(1.9) saturate(1.7)}45%{filter:brightness(1.12)}100%{filter:none}}
.mon.caiu{animation:mCai 1.6s .15s ease-in forwards}
@keyframes mCai{to{opacity:0;transform:scale(calc(var(--sc,1)*.93)) translateY(5%);filter:grayscale(1) brightness(.45)}}
.mon.nada i{position:absolute;left:50%;bottom:7%;width:44%;aspect-ratio:3/4;transform:translateX(-50%);border-radius:48% 48% 38% 38%;background:radial-gradient(60% 50% at 50% 38%,rgba(255,255,255,.16),rgba(255,255,255,.02));filter:blur(3px)}
.mon.nada small{position:absolute;left:0;right:0;bottom:0;text-align:center;color:var(--l3);font-size:13px}
.arn-badge{position:absolute;top:6px;right:2px;padding:5px 11px;border-radius:999px;font-size:12.5px;font-weight:600;color:var(--l1);background:rgba(255,255,255,.1);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}
.arn-info{padding:6px 4px 0}
.arn-boss{display:block;font-size:30px;line-height:1.1;font-weight:700;letter-spacing:-.015em}
.arn-sub{display:flex;flex-wrap:wrap;gap:0 6px;margin-top:3px;color:var(--l2);font-size:15px}
.arn-sub span+span:before{content:'·';margin-right:6px}
.arn-sub .late{color:#ff8a80}
.arn-hp{height:9px;margin:10px 0 9px;border-radius:9px;background:rgba(255,255,255,.1);overflow:hidden}
.arn-hp i{display:block;height:100%;border-radius:9px;background:var(--fc);background:linear-gradient(90deg,color-mix(in srgb,var(--fc) 60%,#fff),var(--fc));box-shadow:0 0 14px var(--fc);transition:width 1.1s cubic-bezier(.2,.8,.2,1)}
.arn-row{display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:15px}
.arn-v{font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap}
.arn-fu{display:inline-flex;align-items:center;gap:5px;font-weight:600;white-space:nowrap}
.arn-fu svg{width:15px;height:15px;flex:none}
.arn-calm{margin:10px 2px 0;color:var(--l2);font-size:14px}
.arena .bigbtn{margin-top:14px}
.dmg{position:absolute;left:50%;top:20%;z-index:3;transform:translateX(-50%);font-size:32px;font-weight:800;letter-spacing:-.02em;color:#fff;white-space:nowrap;text-shadow:0 2px 16px rgba(255,60,60,.95),0 0 2px #000;pointer-events:none;animation:mDmg 1.6s cubic-bezier(.2,.8,.2,1) forwards}
@keyframes mDmg{0%{opacity:0;transform:translate(-50%,14px) scale(.6)}14%{opacity:1;transform:translate(-50%,0) scale(1.1)}100%{opacity:0;transform:translate(-50%,-80px) scale(1)}}
.dv-arena{margin:-2px -6px 0}
.dv-arena .arn-stage{height:300px;cursor:default}
.dv-mon{margin:2px 2px 0;color:var(--l2);font-size:15px;text-align:center}
.dv-mon b{color:var(--l1)}
.dv-tipo{background:none;border:0;padding:0;color:var(--yel);font:inherit;text-decoration:underline;text-underline-offset:3px}
.dv-win{position:absolute;left:0;right:0;top:40%;text-align:center;font-size:40px;font-weight:800;letter-spacing:-.02em;color:#fff;text-shadow:0 0 24px rgba(255,214,10,.75);animation:mWin .7s cubic-bezier(.2,.9,.3,1.3) both}
@keyframes mWin{from{opacity:0;transform:scale(.6)}to{opacity:1;transform:none}}
.mhint{margin:-4px 6px 14px!important}
@media (prefers-reduced-motion:reduce){.mon.hit,.dmg,.dv-win{animation:none}}
`;document.head.appendChild(st)}
/* troféu de teste (só a dona vê): pra ver a conquista aparecendo ao abrir o app. Sai numa próxima versão. */
if(GW)claude.whenAuthed(()=>{let n=0;const vez=()=>{try{const r=GW.role();if(!r){if(++n<40)setTimeout(vez,500);return}  // o papel chega logo depois de entrar
 if(r==='owner'&&!CQD.some(d=>d.id==='teste_arena')){CQD.push({id:'teste_arena',f:'dividas',n:'Primeiro chefe na arena',u:'n',m:()=>({v:1,n:1}),L:[{v:1,t:'o',n:'Primeiro chefe na arena',d:'Troféu de teste, só pra você ver como fica. Sai numa próxima versão.'}]});renderConq()}}catch(x){console.warn('troféu de teste',x)}};vez()});
