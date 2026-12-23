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
 lock:'<rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3M12 14.5v2.5"/>',
 box:'<path d="M12 3.5v11M7.5 10l4.5 4.5 4.5-4.5M4.5 20h15"/>',
 chat:'<path d="M4.5 5.5h15v10h-8.8l-6.2 4.2z"/>'});
function webMenuRows(){if(!GW)return '';const r=(id,k,l)=>`<button class="mrow" id="${id}">${micon(k)}<span class="ml">${l}</span>${CHEV}</button>`;
 return `<div class="mgrp">${r('mwBank','bank','Banco')}${r('mwPush','push','Notificações')}${r('mwCuid','heart','Gasto em cuidado')}</div>
 <div class="mgrp">${GW.role()==='owner'?r('mwInv','gift','Convidar alguém'):''}${GW.vault?r('mwVault','lock','Cofre'):''}${r('mwKey','key','Chave de acesso')}${r('mwData','box','Cópia dos seus dados')}${S.settings&&/^https:\/\/claude\.ai\//.test(S.settings.gestorUrl||'')?r('mwChat','chat','Conversar com o gestor no Claude'):''}</div>`}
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
  openSheet(wTop()+`<h2 class="ftitle">Convidar alguém</h2><p class="dsub">Cada convite vale pra uma pessoa. Ela entra com um espaço só dela. Você vê se ela entrou, o que já ligou e quanto usa o app; os dados dela, não.</p>
  <label class="vfield">Pra quem é?<input class="vin" id="wiNome" data-pnk="${esc(code)}" maxlength="40" autocomplete="off" placeholder="Nome da pessoa" enterkeyhint="done"></label>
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
 if(t.id==='mwVault'){closeSheet();GW.vault.open();return}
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
 if(t.id==='wdExp'){t.disabled=true;try{const j=await (GW.exportData?GW.exportData():GW.api('export'));await webShareFile('gestor-copia-'+TODAY+'.json',JSON.stringify(j,null,1))}catch{toast('Não deu pra baixar agora')}t.disabled=false;return}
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
  const r=await (GW.importData?GW.importData(j):GW.api('import',{body:j}));await GW.refresh();closeSheet();toast('Pronto: '+r.imported+' itens trazidos');if(S.bank.status!=='ok'){S.bank={status:'idle'};loadBank()}}
 catch{toast('Não deu pra trazer essa cópia')}});
if(GW)claude.whenAuthed(()=>{setTimeout(webPushSync,4000);if(GW.justJoined())setTimeout(()=>toast('Pronto! Sua chave de acesso fica em Menu › Chave de acesso.'),2600)});
/* ---------- arena: cada dívida vira um monstro ---------- */
const MFAM=[
 ['cartao','Cartão de crédito','fogo',15.19],
 ['cheque','Cheque especial','fogo',7.42],
 ['pessoal','Empréstimo pessoal','lama',6.54],
 ['carne','Carnê ou crediário','ogro',6.54],
 ['consignado','Consignado','lama',2.1],
 ['financiamento','Financiamento de casa ou carro','lama',1.96],
 ['contas','Conta atrasada','sujeira',1],
 ['impostos','Imposto','ogro',1.2],
 ['pessoa','Dívida com alguém','ogro',0],
 ['outra','Outra','sujeira',null]];
const MFORMA=['Bichinho','Submonstro','Monstro','Monstrão','Bicho de sete cabeças'];
const MFURIA=[['Dormindo','#8fa6ff'],['Calmo','#79e0a6'],['Bravo','#ffd166'],['Furioso','#ff8a3d'],['Em chamas','#ff4b3e']];
const MTIPO={fogo:'de Fogo',lama:'de Lama',ogro:'Ogro',sujeira:'de Sujeira'};
const MTAM=[['no','Nó'],['no','Nó'],['no-duplo','Nó Duplo'],['bololo','Bololô'],['no-cego','Nó Cego']];
function mNome(f,fo){return MTAM[fo][1]+' '+MTIPO[f[2]]}
function mImg(f,fo){return '/monstros/'+f[2]+'/'+MTAM[fo][0]+'.webp'}

/* ---------- cada dívida tem um monstro só dela ----------
 O tamanho da dívida continua medido (selo e escala; nos clássicos, também a forma do nó), mas o desenho
 não se repete na mesma conta enquanto houver desenho livre. A escolha fica guardada na dívida (campo mon):
 'c' = clássico da família (muda de forma com o saldo), ou o id de uma espécie (desenho fixo). */
const MARQ=['no','no-duplo','bololo','no-cego'],MARQN=['Nó','Nó Duplo','Bololô','Nó Cego'],MTYPES=['fogo','lama','ogro','sujeira'];
const MFIX={ogro:[0,1,1,3]}; // o Bololô Ogro ainda é o mesmo desenho do Nó Duplo Ogro
const MHIST={ogro:'A parcela se esparramou no sofá. Sobrou um cantinho pro resto do mês.',lama:'O teste grátis de sete dias acaba de fazer aniversário na sua fatura.',fogo:'A oferta acaba em dois minutos. A vontade de comprar começou agora.',sujeira:'Um real de embalagem. Dois de serviço. A poeira vai se juntando.'};
const MESP={piratao:['Piratão','A viagem acabou. Ele segue saqueando o cartão, parcela por parcela.',/viage|passage|hotel|ferias|intercambio|cruzeiro/],
 couraca:['Couraça','Por baixo dos juros, das taxas e da multa, ainda mora a conta original.',/multa|juros|atrasad|negativad|serasa|protesto/],
 vampix:['Vampix','De noite, dois Pix. De manhã, duas marquinhas no saldo.',/\bpix\b/],
 namira:['Na Mira','Você olhou um tênis uma vez. Agora ele te acha em qualquer site.',/tenis|roupa|shopee|shein|amazon|mercado ?livre|magalu|aliexpress|\btemu\b|loja online/],
 diamante:['Diamante','O brilho dura um segundo. As doze parcelas, um ano.',/celular|iphone|joia|anel|relogio|notebook|computador|playstation|videogame|televis|\btv\b/],
 vulcao:['Vulcão','O pneu furou, a geladeira parou e o aluguel vence hoje. Tudo de uma vez.',/conserto|pneu|geladeira|oficina|mecanic|aluguel|emergencia|hospital|dentista|veterinari|reforma/]};
const MAFI={cartao:'piratao namira diamante vampix vulcao couraca',cheque:'vampix vulcao couraca namira diamante piratao',pessoal:'vulcao vampix couraca diamante namira piratao',carne:'diamante namira piratao couraca vulcao vampix',consignado:'vulcao couraca diamante vampix namira piratao',financiamento:'diamante vulcao couraca namira piratao vampix',contas:'couraca vulcao vampix namira diamante piratao',impostos:'couraca vulcao diamante vampix namira piratao',pessoa:'vulcao vampix piratao couraca diamante namira',outra:'namira couraca vulcao diamante vampix piratao'};
const mEhEsp=e=>!!e&&(e==='original'||Object.prototype.hasOwnProperty.call(MESP,e));
function mArtIx(fo){return fo<=1?0:fo-1}
function mCls(t,i){const j=(MFIX[t]||[0,1,2,3])[i];return {k:'c',key:t+'/'+j,src:'/monstros/'+t+'/'+MARQ[j]+'.webp',nome:MARQN[j]+' '+MTIPO[t],hist:MHIST[t]||''}}
function mEsp(e){return e==='original'?{k:'e',key:'original',src:'/monstros/original/no.webp',nome:'Nó Original',hist:''}:{k:'e',key:e,src:'/monstros/especies/'+e+'.webp',nome:MESP[e][0],hist:MESP[e][1]}}
function mOrdem(d){const n=mNorm(d&&d.name),k=(d&&d.familia)||mGuess(d||{}),base=(MAFI[k]||MAFI.outra).split(' '),kw=Object.keys(MESP).filter(e=>MESP[e][2].test(n));
 return {kw,ord:[...kw,...base.filter(e=>!kw.includes(e))]}}
// modo 'novo': dívida sem escolha guardada (o nome pode pedir uma espécie); modo 'c': clássico guardado
function mEscolhe(d,usado,modo){const t=mFam(d)[2],a=mArtIx(mForma(d)),livre=x=>!usado.has(x.key),{kw,ord}=mOrdem(d),exato=mCls(t,a);
 const esp=()=>{for(const e of ord){const x=mEsp(e);if(livre(x))return x}return null};
 const perto=()=>{for(let dd=1;dd<4;dd++)for(const i of [a+dd,a-dd]){if(i<0||i>3)continue;const x=mCls(t,i);if(livre(x))return x}return null};
 const outras=()=>{for(let dd=0;dd<4;dd++)for(const tt of MTYPES){if(tt===t)continue;for(const i of dd?[a+dd,a-dd]:[a]){if(i<0||i>3)continue;const x=mCls(tt,i);if(livre(x))return x}}return null};
 const orig=()=>{const x=mEsp('original');return livre(x)?x:null};
 if(modo==='novo'){for(const e of kw){const x=mEsp(e);if(livre(x))return x}return (livre(exato)?exato:null)||esp()||perto()||outras()||orig()||exato}
 return (livre(exato)?exato:null)||perto()||esp()||outras()||orig()||exato}
function mAtivas(){return (S.debts||[]).filter(d=>d&&d.status!=='quitada').sort((x,y)=>(+x.createdAt||0)-(+y.createdAt||0)||String(x.id).localeCompare(String(y.id)))}
let MART={k:null,m:{}};
function mArts(){const ds=mAtivas(),sig=ds.map(d=>[d.id,d.mon||'',d.familia||'',d.name||'',mForma(d)].join('\u0001')).join('\u0002');
 if(MART.k===sig)return MART.m;
 const usado=new Set(),out={};
 for(const d of ds)if(mEhEsp(d.mon)){const x=mEsp(d.mon);if(!usado.has(x.key)){usado.add(x.key);out[d.id]=x}} // espécie guardada fica com a dona
 for(const d of ds){if(out[d.id]||d.mon)continue;for(const e of mOrdem(d).kw){const x=mEsp(e);if(!usado.has(x.key)){usado.add(x.key);out[d.id]=x;break}}} // o nome pede uma espécie
 for(const d of ds){if(out[d.id])continue;const x=mEscolhe(d,usado,d.mon==='c'?'c':'novo');usado.add(x.key);out[d.id]=x}
 MART={k:sig,m:out};return out}
// fo: forma a mostrar (ex.: como estava antes de um pagamento)
function mArt(d,fo){const m=d&&d.id?mArts()[d.id]:null;if(m&&(fo==null||m.k!=='c'))return m;
 if(d&&mEhEsp(d.mon))return mEsp(d.mon);
 return mCls(mFam(d||{})[2],mArtIx(fo!=null?fo:mForma(d||{})))}
// escolha que fica guardada quando a dívida é salva
const MPEND=[];
function mPara(id,dd){const m=id?mArts()[id]:null;if(m)return m.k==='c'?'c':m.key;
 const agora=Date.now();while(MPEND.length&&agora-MPEND[0].at>20000)MPEND.shift();
 const usado=new Set(Object.values(mArts()).map(x=>x.key));MPEND.forEach(p=>usado.add(p.key));
 const x=mEscolhe(dd,usado,'novo');MPEND.push({key:x.key,at:agora});return x.k==='c'?'c':x.key}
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
function mStage(d,o){o=o||{};const f=mFam(d),fo=o.fo??mForma(d),fu=o.fu??mFuria(d),sc=[.78,.84,.9,.95,1][fo];
 return `<span class="arn-glow" style="--fc:${MFURIA[fu][1]}"></span><span class="mon" style="--sc:${sc}"><img src="${o.src||(o.fo!=null?mImg(f,fo):mArt(d).src)}" alt="" decoding="async" draggable="false"></span><span class="arn-badge">${MFORMA[fo]}</span>`}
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
  <button class="arn-stage" id="arnDemo" aria-label="Nó Cego de Fogo de exemplo. Toque pra cadastrar uma dívida">${mStage({familia:'cartao',name:''},{fo:4,fu:4})}</button>
  <div class="arn-info"><b class="arn-boss">Nó Cego de Fogo</b><div class="arn-sub"><span>o chefe do cartão de crédito</span></div>
  <p class="arn-calm">Cada dívida que você cadastra vira um monstro aqui. Quanto maior a dívida, mais embolado o nó.</p><button class="bigbtn yel" id="arnNova">Cadastrar dívida</button></div>`;
  mWatch(box);return}
 if(!list.length){mUnwatch(box);ARN.k='';box.hidden=!dorm;box.innerHTML=dorm?`<p class="arn-calm">${dorm>1?dorm+' gigantes dormindo':'Um gigante dormindo'}. Tá em dia, deixa quieto.</p>`:'';return}
 box.hidden=false;if(!list.some(x=>x[0]===ARN.tab))ARN.tab=list[0][0];
 const d=list.find(x=>x[0]===ARN.tab)[2],f=mFam(d),fo=mForma(d),fu=mFuria(d),j=mJuros(d),r=remOf(d),t=+d.total||0,hp=t?Math.max(0,Math.min(100,r/t*100)):100;
 const k=[ARN.tab,d.id,f[0],fo,fu,list.map(x=>x[2].id).join(),dorm].join('|');
 if(k===ARN.k){const i=box.querySelector('.arn-hp i');if(i)i.style.width=hp.toFixed(1)+'%';const v=box.querySelector('.arn-v');if(v)v.textContent=brl0(r)+' de vida';return}
 ARN.k=k;mUnwatch(box);
 box.innerHTML=`<div class="arn-top">${list.length>1?`<div class="chips arn-tabs" role="tablist">${list.map(([kk,l])=>`<button class="chip${kk===ARN.tab?' on':''}" data-arena="${kk}" role="tab" aria-selected="${kk===ARN.tab}">${l}</button>`).join('')}</div>`:`<span class="arn-k">${list[0][1]}</span>`}</div>
 <button class="arn-stage" data-debt="${esc(d.id)}" aria-label="${esc(mArt(d).nome+', '+MFORMA[fo]+', '+d.name+', '+brl0(r)+' de vida')}">${mStage(d)}</button>
 <div class="arn-info"><b class="arn-boss">${esc(mArt(d).nome)}</b><div class="arn-sub"><span>${esc(d.name)}</span>${j!=null&&j>0?`<span>${mPct(j)} de juros ao mês</span>`:''}${mLate(d)?'<span class="late">atrasada</span>':''}</div>
 <div class="arn-hp" style="--fc:${MFURIA[fu][1]}"><i style="width:${hp.toFixed(1)}%"></i></div>
 <div class="arn-row"><span class="arn-v">${esc(brl0(r))} de vida</span><span class="arn-fu" style="color:${MFURIA[fu][1]}">${MFLAME}${MFURIA[fu][0]}</span></div>
 ${dorm?`<p class="arn-calm">${dorm>1?dorm+' gigantes dormindo':'Um gigante dormindo'} fora da arena. Tá em dia.</p>`:''}</div>`;
 mWatch(box)}
function mDano(host,v){if(!host||!(v>0))return;const s=document.createElement('span');s.className='dmg';s.textContent='−'+brl0(v);host.appendChild(s);setTimeout(()=>s.remove(),1700)}
function mEvento(mon,nome,v,fim){if(!mon)return;mDano(mon.parentNode,v);mon.classList.remove('hit');void mon.offsetWidth;mon.classList.add('hit');
 if(nome==='derrotado'){mon.classList.add('caiu');fim&&setTimeout(fim,900)}}
function mSheet(id){const d=S.debts.find(x=>x.id===id),body=$('#sheetBody');if(!d||!body)return;const mg=body.querySelector('.mg');if(!mg)return;
 const ev=WEBX.bossEv&&WEBX.bossEv.id===id&&Date.now()-WEBX.bossEv.at<9000?WEBX.bossEv:null;if(ev)WEBX.bossEv=null;
 if(d.status==='quitada'&&!ev)return;
 const f=mFam(d),fo=ev?ev.fo:mForma(d),fu=ev?ev.fu:mFuria(d),a=mArt(d,ev?ev.fo:null),w=document.createElement('div');w.className='dv-arena';
 w.innerHTML=`<div class="arn-stage">${mStage(d,{fo,fu,src:a.src})}</div><p class="dv-mon"><b>${esc(a.nome)}</b> · ${MFORMA[fo]} · <span style="color:${MFURIA[fu][1]}">${MFURIA[fu][0]}</span>${d.familia?'':` · <button type="button" class="dv-tipo" data-edit="${esc(id)}">é ${esc(f[1].toLowerCase())}?</button>`}</p>${a.hist?`<p class="dv-hist">${esc(a.hist)}</p>`:''}`;
 mg.replaceWith(w);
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
/* uma vez por abertura: as dívidas que já existiam guardam o monstro que estão mostrando (com dados frescos do servidor) */
if(GW)claude.whenAuthed(()=>{let n=0,feito=false;const vez=async()=>{try{if(feito)return;
  if(!(S.loaded&&S.loaded.debts)||!(GW.fresh&&GW.fresh())){if(++n<120)setTimeout(vez,1000);return}
  feito=true;if(!root)return;const m=mArts(),falta=mAtivas().filter(d=>d.id&&!d.mon&&m[d.id]).slice(0,40);
  for(const d of falta){const x=m[d.id];try{await root.collection('debts').doc(d.id).update({mon:x.k==='c'?'c':x.key})}catch(e){console.warn('monstro da dívida',e)}}
 }catch(e){console.warn('monstros guardados',e)}};setTimeout(vez,2500)});
{const _pm=put;put=async function(col,id,data){
 if(col==='debts'&&data&&typeof data==='object'){try{const old=id?(S.debts||[]).find(x=>x.id===id):null;
  let mon=data.mon!==undefined?data.mon:(old&&old.mon);
  if(old&&mFam({...old,...data})[0]!==mFam(old)[0])mon=null; // o tipo mudou de verdade: escolhe de novo
  if(mon!=='c'&&!mEhEsp(mon))mon=mPara(mon===null?null:id,{...(old||{}),...data,id});
  data={...data,mon}}catch(x){console.warn('monstro da dívida',x)}}
 return _pm(col,id,data)}}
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
.mon img{position:absolute;left:50%;bottom:2%;height:96%;width:auto;aspect-ratio:1;transform:translateX(-50%);object-fit:contain;-webkit-user-select:none;user-select:none;filter:drop-shadow(0 18px 22px rgba(0,0,0,.45))}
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
.dv-hist{margin:6px auto 0;max-width:310px;color:var(--l2);font-size:14px;line-height:1.4;text-align:center;font-style:italic;text-wrap:balance}
.dv-tipo{background:none;border:0;padding:0;color:var(--yel);font:inherit;text-decoration:underline;text-underline-offset:3px}
.dv-win{position:absolute;left:0;right:0;top:40%;text-align:center;font-size:40px;font-weight:800;letter-spacing:-.02em;color:#fff;text-shadow:0 0 24px rgba(255,214,10,.75);animation:mWin .7s cubic-bezier(.2,.9,.3,1.3) both}
@keyframes mWin{from{opacity:0;transform:scale(.6)}to{opacity:1;transform:none}}
.mhint{margin:-4px 6px 14px!important}
@media (prefers-reduced-motion:reduce){.mon.hit,.dmg,.dv-win{animation:none}}
`;document.head.appendChild(st)}
/* troféu de teste (só a dona vê): pra ver a conquista aparecendo ao abrir o app. Sai numa próxima versão. */
if(GW)claude.whenAuthed(()=>{let n=0;const vez=()=>{try{const r=GW.role();if(!r){if(++n<40)setTimeout(vez,500);return}  // o papel chega logo depois de entrar
 if(r==='owner'&&!CQD.some(d=>d.id==='teste_ouro3d')){CQD.push({id:'teste_ouro3d',f:'dividas',n:'Primeiro chefe na arena',u:'n',m:()=>({v:1,n:1}),L:[{v:1,t:'o',n:'Primeiro chefe na arena',d:'Troféu de teste, só pra você ver a comemoração do ouro. Sai numa próxima versão.'}]},{id:'teste_verde3d',f:'dividas',n:'O mais raro de todos',u:'n',m:()=>({v:1,n:1}),L:[{v:1,t:'l',n:'O mais raro de todos',d:'Troféu de teste, só pra você ver a platina, a mais rara. Sai numa próxima versão.'}]});renderConq()}}catch(x){console.warn('troféu de teste',x)}};vez()});
/* ---------- troféus 3D: os do Blender no lugar do ícone chapado, e a comemoração grande ---------- */
const T3N={b:'bronze',p:'prata',o:'ouro',l:'especial'},T3NOME={b:'bronze',p:'prata',o:'ouro',l:'platina'};
const T3C={b:['#f0a46a','240,164,106'],p:['#e8eef6','232,238,246'],o:['#ffc23d','255,194,61'],l:['#7dff6a','125,255,106']};
const T3F=48,T3RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
let T3MAP=null;
function t3Map(){if(T3MAP)return T3MAP;const cs=getComputedStyle(document.documentElement),m={};for(const [k,v] of [['tb','b'],['tp','p'],['to','o'],['tl','l']]){const x=cs.getPropertyValue('--'+k).trim();if(x)m[x]=v}return T3MAP=m}
function t3Tier(el){return t3Map()[getComputedStyle(el).getPropertyValue('--tg').trim()]||null}
function t3Tag(el){if(el.dataset.t3)return;const t=t3Tier(el);el.dataset.t3=t?T3N[t]:'off'}
new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes){if(n.nodeType!==1)continue;if(n.classList.contains('tro'))t3Tag(n);if(n.querySelectorAll)n.querySelectorAll('.tro').forEach(t3Tag)}}).observe(document.body,{childList:true,subtree:true});
document.querySelectorAll('.tro').forEach(t3Tag);

const T3S={on:false,t:'o',t0:0,ang:0,sc:0,rest:0,landed:false,raf:0,P:[],fr:{},close:null,ac:null,open:0};
function t3Frames(t){if(T3S.fr[t])return T3S.fr[t];const o={im:[],got:0};for(let i=0;i<T3F;i++){const im=new Image();im.onload=im.onerror=()=>{o.got++;t3Load()};im.src=`/trofeus/${T3N[t]}/${String(i).padStart(3,'0')}.webp`;o.im.push(im)}return T3S.fr[t]=o}
function t3El(){let r=$('#t3');if(r)return r;r=document.createElement('div');r.id='t3';r.className='t3';r.hidden=true;r.setAttribute('role','dialog');r.setAttribute('aria-modal','true');r.setAttribute('aria-label','Troféu');
 r.innerHTML=`<div class="t3-st"><div class="t3-glow"></div><div class="t3-rays"></div><canvas class="t3-tro" role="img" aria-label="Troféu em 3D"></canvas><canvas class="t3-fx"></canvas><div class="t3-flash"></div><div class="t3-grain"></div></div>
 <div class="t3-intro"><div class="t3-orb"></div><h1>Você desbloqueou um troféu</h1><p>Alguma coisa muito boa aconteceu.</p></div>
 <div class="t3-info"><div class="t3-tier"><i></i><span></span></div><h2></h2><p class="t3-d"></p><div class="t3-lv"><b></b><span class="bar"><i></i></span><em></em></div><div class="t3-btns"><button class="t3-main"></button><button class="t3-x">Fechar</button></div></div>`;
 document.body.appendChild(r);
 {const c=document.createElement('canvas');c.width=c.height=300;const g=c.getContext('2d'),d=g.createImageData(300,300);for(let i=0;i<d.data.length;i+=4)if(Math.random()<.018){d.data[i]=d.data[i+1]=d.data[i+2]=255;d.data[i+3]=40+Math.random()*110}g.putImageData(d,0,0);r.querySelector('.t3-grain').style.backgroundImage='url('+c.toDataURL()+')'}
 r.querySelector('.t3-x').addEventListener('click',()=>t3Close(false));
 r.querySelector('.t3-main').addEventListener('click',()=>t3Close(true));
 addEventListener('resize',()=>{if(T3S.on)t3Size()});
 return r}
function t3Size(){const r=$('#t3'),tc=r.querySelector('.t3-tro'),fc=r.querySelector('.t3-fx'),st=r.querySelector('.t3-st'),dpr=Math.min(2,devicePixelRatio||1);
 const info=r.querySelector('.t3-info'),ih=info.getBoundingClientRect().height||260,top=Math.max(8,(parseFloat(getComputedStyle(r).paddingTop)||0)),avail=Math.max(200,innerHeight-ih-top);
 const ts=Math.max(170,Math.min(innerWidth*.92,avail*.98));st.style.setProperty('--ts',ts+'px');st.style.setProperty('--cy',(top+avail/2)+'px');
 const b=tc.getBoundingClientRect();tc.width=Math.round(b.width*dpr);tc.height=Math.round(b.height*dpr);fc.width=Math.round(innerWidth*dpr);fc.height=Math.round(innerHeight*dpr);T3S.dpr=dpr}
function t3Load(){if(!T3S.on||!T3S.wait)return;const o=T3S.fr[T3S.t];if(!o||o.got<T3F)return;
 T3S.wait=false;const falta=Math.max(0,1500-(performance.now()-T3S.open));setTimeout(()=>{if(T3S.on){t3Som('reveal');t3Reveal()}},falta)}
const t3Ease=x=>1-Math.pow(1-x,3),t3Back=x=>{const c1=1.9,c3=c1+1;return 1+c3*Math.pow(x-1,3)+c1*Math.pow(x-1,2)},t3Mod=(a,n)=>((a%n)+n)%n;
function t3Burst(n,pow){const r=$('#t3'),tc=r.querySelector('.t3-tro'),b=tc.getBoundingClientRect(),d=T3S.dpr||1,cx=(b.left+b.width/2)*d,cy=(b.top+b.height*.45)*d,cols=['#ffffff',T3C[T3S.t][0],'#fff1c2','#8cff4a','#ff7ab8',T3C[T3S.t][0]];
 for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,v=(2+Math.random()*pow)*d;T3S.P.push({x:cx,y:cy,vx:Math.cos(a)*v,vy:Math.sin(a)*v-2*d,life:1.4+Math.random()*1.8,age:0,s:(.8+Math.random()*2.6)*d,c:cols[(Math.random()*cols.length)|0],tw:Math.random()*9})}}
function t3Loop(now){if(!T3S.on)return;const r=$('#t3'),tc=r.querySelector('.t3-tro'),fc=r.querySelector('.t3-fx'),tx=tc.getContext('2d'),fx=fc.getContext('2d'),d=T3S.dpr||1,o=T3S.fr[T3S.t];
 const dt=Math.min(.05,(now-(T3S.last||now))/1000);T3S.last=now;
 const w=tc.width,h=tc.height;tx.clearRect(0,0,w,h);
 if(T3S.rev&&o){const t=(now-T3S.t0)/1000;
  if(!T3S.landed){const k=T3RM?1:Math.min(1,t/1.9);T3S.ang=-3*T3F*(1-t3Ease(k));T3S.sc=T3RM?1:(t<1?t3Back(Math.min(1,t)):1);if(k>=1){T3S.landed=true;t3Land()}}
  else if(!T3RM&&now-T3S.rest>900)T3S.ang+=.09
  const a=t3Mod(T3S.ang,T3F),i0=Math.floor(a),f=a-i0,i1=(i0+1)%T3F,fl=T3S.landed&&!T3RM?Math.sin(t*1.7)*.012*h:0,s=T3S.sc,dw=w*s,dh=h*s,x=(w-dw)/2,y=(h-dh)/2+fl;
  if(o.im[i0].complete)tx.drawImage(o.im[i0],x,y,dw,dh);if(f>.02&&o.im[i1].complete){tx.globalAlpha=f;tx.drawImage(o.im[i1],x,y,dw,dh);tx.globalAlpha=1}}
 fx.clearRect(0,0,fc.width,fc.height);
 if(T3S.landed&&!T3RM&&T3S.P.length<240&&Math.random()<.35)T3S.P.push({x:Math.random()*fc.width,y:-10,vx:(Math.random()-.5)*.4*d,vy:(.6+Math.random()*1.2)*d,life:9,age:0,s:(.6+Math.random()*1.8)*d,c:Math.random()<.5?T3C[T3S.t][0]:'#ffffff',tw:Math.random()*9,slow:1});
 for(let i=T3S.P.length-1;i>=0;i--){const p=T3S.P[i];p.age+=dt;if(p.age>p.life||p.y>fc.height+20){T3S.P.splice(i,1);continue}
  if(!p.slow){p.vy+=.16*d;p.vx*=.985;p.vy*=.985}p.x+=p.vx;p.y+=p.vy;const tw=.55+.45*Math.sin(p.age*14+p.tw),al=Math.min(1,(p.life-p.age)*1.5)*tw;
  fx.globalAlpha=al;fx.fillStyle=p.c;fx.beginPath();fx.arc(p.x,p.y,p.s*(.7+tw*.5),0,Math.PI*2);fx.fill();if(p.s>2*d&&tw>.9){fx.fillRect(p.x-p.s*3,p.y-.5*d,p.s*6,d);fx.fillRect(p.x-.5*d,p.y-p.s*3,d,p.s*6)}}
 fx.globalAlpha=1;T3S.raf=requestAnimationFrame(t3Loop)}
function t3Som(kind){try{T3S.ac=T3S.ac||new (window.AudioContext||window.webkitAudioContext)();const ac=T3S.ac;if(ac.state==='suspended')ac.resume();const t=ac.currentTime+.02;
 const bell=(f,at,v)=>{const o=ac.createOscillator(),o2=ac.createOscillator(),g=ac.createGain();o.type='sine';o2.type='triangle';o.frequency.value=f;o2.frequency.value=f*2.005;g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(v,at+.012);g.gain.exponentialRampToValueAtTime(.0001,at+1.6);o.connect(g);o2.connect(g);g.connect(ac.destination);o.start(at);o2.start(at);o.stop(at+1.7);o2.stop(at+1.7)};
 if(kind==='reveal'){const len=Math.floor(1.6*ac.sampleRate),buf=ac.createBuffer(1,len,ac.sampleRate),dd=buf.getChannelData(0);for(let i=0;i<len;i++)dd[i]=Math.random()*2-1;const s=ac.createBufferSource(),bp=ac.createBiquadFilter(),g=ac.createGain();s.buffer=buf;bp.type='bandpass';bp.Q.value=1.4;bp.frequency.setValueAtTime(260,t);bp.frequency.exponentialRampToValueAtTime(3400,t+1.6);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.28,t+.56);g.gain.exponentialRampToValueAtTime(.0001,t+1.6);s.connect(bp);bp.connect(g);g.connect(ac.destination);s.start(t);
  [392,523.25,659.25,783.99,1046.5,1318.5].forEach((f,i)=>bell(f,t+1.72+i*.065,.16))}
 if(kind==='level')[1046.5,1318.5,1567.98,2093].forEach((f,i)=>bell(f,t+i*.05,.1))}catch(e){}}
function t3Reveal(){const r=$('#t3');r.querySelector('.t3-intro').classList.add('off');T3S.rev=true;T3S.landed=false;T3S.t0=performance.now();T3S.vel=0;T3S.ang=-3*T3F;T3S.sc=0;
 const fl=r.querySelector('.t3-flash');fl.classList.remove('go');void fl.offsetWidth;fl.classList.add('go');r.classList.add('lit');t3Burst(T3RM?0:220,12)}
function t3Land(){const r=$('#t3');T3S.rest=performance.now();if(!T3RM){r.classList.add('shake');setTimeout(()=>r.classList.remove('shake'),340);t3Burst(90,7)}
 r.querySelector('.t3-info').classList.add('on');const lv=T3S.lv;
 if(lv){const bar=r.querySelector('.t3-lv .bar i');setTimeout(()=>{bar.style.width=(lv.to*100).toFixed(1)+'%'},450);
  if(lv.up)setTimeout(()=>{r.querySelector('.t3-lv b').textContent='Nível '+lv.n;r.querySelector('.t3-lv').classList.add('up');t3Som('level')},1500)}}
function t3Close(ver){const r=$('#t3');if(!r||!T3S.on)return;T3S.on=false;cancelAnimationFrame(T3S.raf);r.classList.add('out');
 setTimeout(()=>{r.hidden=true;r.classList.remove('out','lit','shake');r.querySelector('.t3-info').classList.remove('on');document.documentElement.classList.remove('t3on');const cb=T3S.close;T3S.close=null;cb&&cb();if(ver)conqSheet()},260)}
function trofeuShow(o){const r=t3El(),t=o.t in T3N?o.t:'o';Object.assign(T3S,{on:true,t,rev:false,landed:false,P:[],last:0,wait:true,open:performance.now(),close:o.onClose||null,lv:o.lv||null});
 r.style.setProperty('--ac',T3C[t][0]);r.style.setProperty('--acr',T3C[t][1]);
 r.querySelector('.t3-intro').classList.remove('off');
 r.querySelector('.t3-tier span').textContent=o.tierLabel||('Troféu de '+T3NOME[t]);r.querySelector('h2').textContent=o.n||'';r.querySelector('.t3-d').textContent=o.d||'';
 const lvEl=r.querySelector('.t3-lv');lvEl.hidden=!o.lv;lvEl.classList.remove('up');
 if(o.lv){lvEl.querySelector('b').textContent='Nível '+(o.lv.up?o.lv.n-1:o.lv.n);lvEl.querySelector('em').textContent='+'+o.lv.pt;const bi=lvEl.querySelector('.bar i');bi.style.transition='none';bi.style.width=(o.lv.from*100).toFixed(1)+'%';void bi.offsetWidth;bi.style.transition=''}
 r.querySelector('.t3-main').textContent=o.main||'Ver conquistas';r.querySelector('.t3-main').hidden=o.main===false;
 r.hidden=false;document.documentElement.classList.add('t3on');t3Size();t3Frames(t);T3S.raf=requestAnimationFrame(t3Loop);t3Load()}
function t3Level(pt){const E=CQ.st||cqEval(),lv=E.lvl,span=Math.max(1,lv.next-lv.at),to=Math.max(0,Math.min(1,(E.pts-lv.at)/span)),before=E.pts-pt,up=before<lv.at;
 return {n:lv.n,pt,up,to,from:up?Math.max(0,Math.min(1,(before-(lv.at-span))/span)):Math.max(0,(before-lv.at)/span)}}
{const _pump=cqPump;cqPump=function(){if(!CQ.busy&&CQ.q.length&&!T3S.on){const i=CQ.q.findIndex(x=>x.L.t==='o'||x.L.t==='l');
  if(i>=0){const L=$('#launch');if((L&&!L.classList.contains('off'))||OB.on||document.body.classList.contains('onb')){clearTimeout(CQ.wt);CQ.wt=setTimeout(cqPump,1200);return}
   const x=CQ.q.splice(i,1)[0],d=typeof x.L.d==='function'?x.L.d():x.L.d;CQ.busy=true;
   try{renderConq()}catch{}
   trofeuShow({t:x.L.t,n:x.L.n,d,lv:t3Level(CQT[x.L.t].pt),tierLabel:(x.sec?'Troféu secreto de ':'Troféu de ')+T3NOME[x.L.t],onClose:()=>{CQ.busy=false;setTimeout(cqPump,400)}});return}}
 return _pump()}}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&T3S.on)t3Close(false)});
{const st=document.createElement('style');st.textContent=`
.tro[data-t3]{-webkit-mask:none!important;mask:none!important;background:var(--t3i) 50% 60%/132% no-repeat!important;animation:none!important}
.tro[data-t3=bronze]{--t3i:url(/trofeus/bronze.webp)}.tro[data-t3=prata]{--t3i:url(/trofeus/prata.webp)}.tro[data-t3=ouro]{--t3i:url(/trofeus/ouro.webp)}.tro[data-t3=especial]{--t3i:url(/trofeus/especial.webp)}
.tro[data-t3=off]{--t3i:url(/trofeus/ouro.webp);filter:grayscale(1) brightness(.3);opacity:.8}
.cq-big[data-t3]{background-size:118%!important}
html.t3on,html.t3on body{overflow:hidden}
.t3{position:fixed;inset:0;z-index:2147483000;background:#000;color:#fff;font-family:inherit;padding-top:env(safe-area-inset-top);-webkit-user-select:none;user-select:none;opacity:1;transition:opacity .26s}
.t3.out{opacity:0}
.t3-st{position:absolute;inset:0;overflow:hidden}
.t3-glow,.t3-rays,.t3-flash,.t3-grain{position:absolute;inset:0;pointer-events:none}
.t3-rays{opacity:0;transition:opacity 1s .1s;background:repeating-conic-gradient(from 0deg at 50% var(--cy),rgba(var(--acr),.17) 0deg 5deg,transparent 5deg 15deg);-webkit-mask:radial-gradient(circle at 50% var(--cy),#000 0,#000 18%,transparent 62%);mask:radial-gradient(circle at 50% var(--cy),#000 0,#000 18%,transparent 62%);animation:t3spin 40s linear infinite}
@keyframes t3spin{to{transform:rotate(360deg)}}
.t3-glow{opacity:0;transition:opacity .8s;background:radial-gradient(circle at 50% var(--cy),rgba(var(--acr),.42) 0,rgba(var(--acr),.12) 26%,transparent 52%)}
.t3.lit .t3-rays,.t3.lit .t3-glow{opacity:1}
.t3-flash{opacity:0;background:radial-gradient(circle at 50% var(--cy),#fff 0,rgba(var(--acr),.7) 18%,transparent 55%)}
.t3-flash.go{animation:t3fl .55s ease-out}
@keyframes t3fl{0%{opacity:0}12%{opacity:1}100%{opacity:0}}
.t3-fx{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.t3-tro{position:absolute;left:50%;top:var(--cy);width:var(--ts);height:var(--ts);transform:translate(-50%,-50%);pointer-events:none}
.t3-grain{opacity:.55;mix-blend-mode:screen;background-size:150px 150px}
.t3.shake .t3-st{animation:t3sh .32s}
@keyframes t3sh{20%{transform:translate(4px,-3px)}40%{transform:translate(-4px,2px)}60%{transform:translate(3px,3px)}80%{transform:translate(-2px,-2px)}}
.t3-intro{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;text-align:center;transition:opacity .4s}
.t3-intro.off{opacity:0;pointer-events:none}
.t3-orb{width:128px;height:128px;border-radius:50%;background:radial-gradient(circle at 50% 38%,#fff 0,var(--ac) 24%,rgba(var(--acr),.45) 60%,#000 100%);box-shadow:0 0 70px rgba(var(--acr),.55),0 0 160px rgba(var(--acr),.25);animation:t3pu 1.6s ease-in-out infinite}
@keyframes t3pu{50%{transform:scale(1.07)}}
.t3-intro h1{margin:22px 0 0;font-size:30px;line-height:1.1;font-weight:800;letter-spacing:-.01em}
.t3-intro p{margin:0;color:rgba(235,235,245,.62);font-size:16px}
.t3-info{position:absolute;left:0;right:0;bottom:0;padding:0 22px calc(env(safe-area-inset-bottom) + 22px);text-align:center;pointer-events:none}
.t3-info>*{opacity:0;transform:translateY(14px);transition:opacity .5s,transform .6s cubic-bezier(.2,.9,.2,1)}
.t3-info.on>*{opacity:1;transform:none;pointer-events:auto}
.t3-info.on>:nth-child(2){transition-delay:.08s}.t3-info.on>:nth-child(3){transition-delay:.16s}.t3-info.on>:nth-child(4){transition-delay:.26s}.t3-info.on>:nth-child(5){transition-delay:.4s}
.t3-tier{display:inline-flex;align-items:center;gap:8px;color:var(--ac);font-weight:700;font-size:15px}
.t3-tier i{width:8px;height:8px;border-radius:50%;background:var(--ac);box-shadow:0 0 12px var(--ac)}
.t3-info h2{margin:8px 0 4px;font-size:clamp(30px,8.5vw,44px);line-height:1.05;font-weight:800;letter-spacing:-.02em}
.t3-d{margin:0 auto;max-width:30ch;color:rgba(235,235,245,.62);font-size:17px}
.t3-lv{display:flex;align-items:center;gap:12px;max-width:340px;margin:20px auto 0;padding:12px 16px;border-radius:20px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.08)}
.t3-lv[hidden]{display:none}
.t3-lv b{font-size:15px;white-space:nowrap}
.t3-lv .bar{flex:1;height:8px;border-radius:9px;background:rgba(255,255,255,.12);overflow:hidden}
.t3-lv .bar i{display:block;height:100%;width:0;border-radius:9px;background:linear-gradient(90deg,rgba(var(--acr),.75),var(--ac));box-shadow:0 0 14px rgba(var(--acr),.7);transition:width 1.1s cubic-bezier(.3,.9,.2,1)}
.t3-lv em{font-style:normal;color:var(--ac);font-weight:800;font-size:15px;white-space:nowrap}
.t3-lv.up{animation:t3pop .5s}
@keyframes t3pop{40%{transform:scale(1.06)}}
.t3-btns{display:grid;gap:10px;max-width:360px;margin:20px auto 0}
.t3-btns button{height:56px;border:0;border-radius:999px;font:inherit;font-weight:700;font-size:17px;color:#fff}
.t3-main{background:var(--ac)!important;color:#111!important;box-shadow:0 10px 34px rgba(var(--acr),.35)}
.t3-main[hidden]{display:none}
.t3-x{background:rgba(255,255,255,.09);border:1px solid rgba(255,255,255,.1)!important}
@media (prefers-reduced-motion:reduce){.t3-rays,.t3-orb,.t3-flash.go{animation:none}}
`;document.head.appendChild(st)}

/* "Seus dados são seus" conta a verdade sobre o cofre, e oferece trancar */
if(GW&&typeof trustSheet==='function'){const _ts=trustSheet;trustSheet=function(){_ts();try{const v=GW.vault&&GW.vault.status(),ps=document.querySelectorAll('#sheet .dsub'),p=ps[ps.length-1];if(!p||!v)return;
 if(v.on)p.textContent='Seus dados estão no cofre: saem do seu celular trancados, com uma chave que só existe nos seus aparelhos, e no servidor só ficam embaralhados. Nem quem faz o app consegue ler. A conexão com o banco e as fotos dos sonhos ainda ficam de fora do cofre.';
 else{p.textContent='Hoje seus dados ficam num servidor da Cloudflare, separados por pessoa. Com o cofre, eles saem do seu celular trancados, e nem quem faz o app consegue ler.';
  if(!document.getElementById('trustVault')){const b=document.createElement('button');b.type='button';b.id='trustVault';b.className='vbtn p';b.textContent='Trancar meus dados';b.style.marginTop='16px';b.onclick=()=>{closeSheet();GW.vault.open()};p.insertAdjacentElement('afterend',b)}}
 if(GW.role()!=='owner'){const u=document.createElement('p');u.className='dsub';u.textContent='Nesta fase de teste, quem te convidou vê se você entrou, se já ligou banco, avisos e cofre, e quanto tempo usa o app. Não vê valores, dívidas, sonhos nem conversas.';p.insertAdjacentElement('afterend',u)}}catch(x){console.warn('cofre na tela de privacidade',x)}}}
setTimeout(()=>{if(window.GWdev)window.GWdev.mon={put:(id,d)=>put('debts',id||null,d),arts:()=>mArts(),art:id=>mArt((S.debts||[]).find(x=>x.id===id)||{})}},0);
