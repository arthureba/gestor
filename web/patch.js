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
