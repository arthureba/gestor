/* ================= DESATOU · avisos no celular =================
   - Cartão no Início enquanto os avisos estão desligados neste aparelho (o iPhone zera a permissão quando o ícone
     da Tela de Início é trocado, e ninguém fica sabendo). "Agora não" esconde por 7 dias.
   - Página Notificações: se está ligado aqui, a última olhada no banco, o último dado que o banco mandou e o último
     aviso que saiu (GET /api/push/estado), pra dar pra conferir sem adivinhar.
   - Pluggy Passport (o antigo Meu Pluggy): quem conecta por ele recebe dado novo do banco uma vez por dia; a página ensina a puxar na hora.
   A vigia que lê o banco e manda os avisos roda no servidor (checkin, em src/worker.js). */
(function(){const V=window.VIO,GW=window.claude&&claude.web;if(!V||!GW||!GW.api)return;const {VI,B,panel,head,row,icon,V_page,PG,hap,setH,P,quando}=V;
const DEPOIS='desatou-avisos-depois',lst=k=>{try{return localStorage.getItem(k)}catch(x){return null}};
const TESTE=!!window.GWdev; // nos testes o cartão só aparece com localStorage['desatou-avisos-teste']='1'
const AV={on:null,est:null,ja:false}; // on: true ligado, false desligado, null sem saber
const instalar=()=>GW.isIOS()&&!GW.isStandalone();
/* onde a pessoa libera um aviso bloqueado, no aparelho dela */
const ONDE=()=>GW.isIOS()?'Ajustes › Notificações › Desatou':V.droid()?'Configurações do celular, nas notificações da Desatou':'permissões do site, no cadeado da barra de endereço';
const da=()=>'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window&&!instalar();
const perm=()=>{try{return Notification.permission}catch(x){return 'default'}};
/* o servidor sabe se este aparelho está inscrito: a permissão sozinha não garante que o aviso chega */
async function confere(){if(!da()){AV.on=false;return}AV.on=perm()==='granted'?await webPushSync():false;AV.ja=true;desenha()}

/* ---------- cartão no Início ---------- */
{const f=document.getElementById('vDito');if(f){const d=document.createElement('div');d.id='vAvs';f.before(d)}}
function cartao(){if(!da()||AV.on!==false||(TESTE&&lst('desatou-avisos-teste')!=='1'))return '';
 const b=S.bank||{};if(b.fonte!=='pluggy'||!sett().perfil)return '';
 if(Date.now()<(+lst(DEPOIS)||0))return '';
 const bloq=perm()==='denied';if(!window.CASA)return '';
 return CASA.pedido({folha:'avisos',ic:'bell',t:bloq?'Os avisos estão bloqueados':'Quer que eu te avise?',p:bloq?`Libere em ${ONDE()}, e eu volto a te contar quando entra ou sai dinheiro.`:'Quando entrar ou sair dinheiro, eu te conto aqui no celular, mesmo com o app fechado.',
  at:bloq?'':'data-avliga',cta:'Ligar os avisos',sub:bloq?'Ver como liberar':'Ligar os avisos',x:'data-avx'})}
function desenha(){const el=document.getElementById('vAvs');if(!el)return;const h=cartao();if(!h&&window.CASA)CASA.segue('vAvs');setH(el,h)}
{const rb=renderBank;renderBank=function(){const r=rb.apply(this,arguments);try{desenha()}catch(x){}return r}}

/* ---------- página ---------- */
const linha=(ic,t,v,col)=>`<div class="vrow vinfo">${icon(ic,col||'var(--v-act)')}<span class="info"><strong>${t}</strong><small>${v}</small></span></div>`;
function corpo(){const e=AV.est,ligado=AV.on===true;
 if(GW.semAviso&&GW.semAviso())return `<p class="vlead">Este iPhone não recebe notificação da Desatou: a Apple só liberou isso a partir do iOS 16.4.</p><p class="vsmall" style="margin:16px 2px 0;line-height:1.5">O resto funciona igual, e os meus avisos ficam no sino do Início. Se o seu iPhone aceitar uma versão mais nova, atualize em Ajustes › Geral › Atualização de Software.</p>`;
 if(instalar())return `<p class="vlead">No iPhone, o aviso só chega com a Desatou instalada na Tela de Início.</p><div class="vbottom">${B('data-avinst','Ver como instalar','vbtn p')}</div>`;
 if(!da())return '<p class="vlead">Este navegador não recebe notificação de site.</p>';
 if(perm()==='denied')return `<p class="vlead">As notificações estão bloqueadas pra Desatou. Libere em ${ONDE()} e volte aqui.</p>`;
 const diz=!e?'…':null,falhou=e&&e.recusa;
 return `${panel(linha(ligado?'check':'bell','Neste aparelho',AV.on==null?(AV.ja?'Não deu pra conferir agora':'Conferindo…'):ligado?'Ligadas':'Desligadas',ligado?'var(--v-mint)':'var(--v-coral)')
   +(ligado?linha('repeat','Última olhada no banco',diz||(e.olhou?quando(e.olhou):'Ainda não olhei. Leva até 15 minutos'))
   +linha('bank','Último dado que o banco mandou',diz||(e.banco?quando(e.banco):e.conectado?'Ainda sem leitura':'Nenhum banco conectado'))
   +linha('bell','Último aviso que saiu',diz||(falhou?'O último não chegou. Vou tentar de novo':e.aviso?quando(e.aviso):'Nenhum ainda'),falhou?'var(--v-coral)':''):''))}
 <p class="vsmall" style="margin:16px 2px 0;line-height:1.5">Eu olho o banco sozinho, de 15 em 15 minutos, das 7h às 23h, mesmo com o app fechado. Aviso o que entrou e o que saiu a partir de R$ 20, e quando a leitura do banco para. O que é do seu cuidado chega sem nome e sem valor.</p>
 ${e&&e.diario||S.bank&&S.bank.diario?`<div class="vnotice"><span class="vinline">${icon('clock','var(--v-act)')}<strong>Dado novo, 1 vez por dia</strong></span><p>O Pluggy Passport busca no seu banco uma vez a cada 24 horas. Assim que chega, eu aviso.</p><div class="acts">${B('data-vact="meupluggy"','Buscar agora'+VI('next',16),'vlink')}</div></div>`:''}
 <div class="vbottom">${ligado?B('id="wpTest"','Mandar um teste','vbtn s'):AV.on===false?B('id="wpOn"','Ligar os avisos','vbtn p'):''}</div>`}
webPushSheet=async function(){V_page('push','Notificações',`<div id="avPg">${corpo()}</div>`,{reopen:()=>webPushSheet()});
 const poe=()=>{const el=document.getElementById('avPg');if(el&&P.key==='push')setH(el,corpo())};
 confere().then(poe);
 try{AV.est=await GW.api('push/estado')}catch(x){}poe()};

/* ---------- Pluggy Passport: puxar o dado do banco agora ---------- */
const passo=(n,t)=>`<div class="vrow vinfo"><span class="vfund-i">${n}</span><span class="info"><strong>${t}</strong></span></div>`;
PG.meuPluggy=function(){const f=V.frescor();V_page('meupluggy','Dado novo do banco',`<h1 class="vt">Buscar agora no banco</h1><p class="vlead">Quem busca no seu banco é o Pluggy Passport, o antigo Meu Pluggy, uma vez por dia. ${f&&S.bank.syncedAt?'A última foi '+esc(quando(S.bank.syncedAt))+'. ':''}Se não quiser esperar, dá pra pedir por lá.</p>
 ${panel(passo(1,'Abra o Pluggy Passport e entre na sua conta')+passo(2,'Toque na conexão do banco e atualize')+passo(3,'Volte aqui: eu leio de novo sozinho'))}
 <div class="vbottom">${`<a class="vbtn p" href="https://passport.pluggy.ai" target="_blank" rel="noopener" data-avmp>Abrir o Pluggy Passport</a>`}</div>`,{reopen:PG.meuPluggy})};
let foi=0,tm=0;
/* voltou do Pluggy Passport: lê de novo até o dado mudar (no máximo 6 vezes, por uns 5 minutos) */
function volta(n=0,era=S.bank.syncedAt){clearTimeout(tm);if(n>=6||document.hidden)return;if(S.bank.status!=='loading')loadBank();
 tm=setTimeout(()=>{if(S.bank.syncedAt&&S.bank.syncedAt!==era){toast('Chegou dado novo do banco');return}volta(n+1,era)},n<2?20000:60000)}
document.addEventListener('visibilitychange',()=>{if(document.hidden)return;
 if(foi&&Date.now()-foi<30*6e4){foi=0;setTimeout(()=>volta(),600)}
 if(perm()==='granted'&&AV.on===false||perm()!=='granted'&&AV.on)confere()});

document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('button,a');if(!t)return;
 if('avmp' in t.dataset){foi=Date.now();return}
 if('avx' in t.dataset){e.preventDefault();e.stopImmediatePropagation();hap('sel');try{localStorage.setItem(DEPOIS,String(Date.now()+7*864e5))}catch(x){}desenha();return}
 if('avinst' in t.dataset){e.preventDefault();e.stopImmediatePropagation();hap('leve');if(PG.instalar)PG.instalar();return}
 if('avliga' in t.dataset){e.preventDefault();e.stopImmediatePropagation();if(t.disabled)return;t.disabled=true;hap('leve');
  // a permissão do iPhone só abre se for pedida na hora do toque
  webPushLiga().then(ok=>{AV.on=ok;if(window.CASA)CASA.fechaFolha();if(!ok)toast(perm()==='denied'?'Bloqueado. Libere em '+ONDE():'Sem permissão, não dá pra avisar');t.disabled=false;desenha()})
   .catch(()=>{t.disabled=false;if(window.CASA)CASA.fechaFolha();toast('Não deu pra ligar agora. Tenta de novo.')});return}
},true);
V.avisa=()=>AV.on; // ligado neste aparelho? true, false ou null, sem saber (web/assinaturas.js)
claude.whenAuthed(()=>setTimeout(confere,4200));
if(window.GWdev)setTimeout(()=>{if(window.GWdev)window.GWdev.avisos={AV,confere,desenha,pagina:()=>webPushSheet(),poe:(on,est)=>{AV.on=on;if(est)AV.est=est;desenha()},corpo}},0);
})();
