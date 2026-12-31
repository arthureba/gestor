/* ================= SEUS CONVITES =================
   Só a conta principal vê: quem abriu o link, quem entrou, o que já ligou e quanto usa.
   Vem de /api/painel. Nunca mostra dado de ninguém: nem valor, nem dívida, nem conversa.
   Convite que ninguém usou dá pra revogar (DELETE /api/invite/<código>): o código some e o link para de valer. */
(()=>{
if(typeof GW==='undefined'||!GW||!window.VIO)return;
const {VI,B,R,panel,head,icon,row,PG,V_page,hap,back}=VIO;
const D={r:null,at:0,erro:''};
const dona=()=>GW.role&&GW.role()==='owner';
const tempo=s=>{s=+s||0;if(!s)return '0 min';if(s<60)return 'menos de 1 min';const m=Math.round(s/60);return m<60?m+' min':Math.floor(m/60)+'h'+(m%60?String(m%60).padStart(2,'0'):'')};
const dia=t=>new Date(t).toLocaleDateString('en-CA',{timeZone:'America/Sao_Paulo'});
const quando=t=>{if(!t)return '';const n=Math.round((Date.parse(dia(D.r.agora))-Date.parse(dia(t)))/864e5),h=new Date(t).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit',timeZone:'America/Sao_Paulo'});
 return n<=0?'hoje às '+h:n===1?'ontem às '+h:n<7?`há ${n} dias`:'em '+new Date(t).toLocaleDateString('pt-BR',{day:'numeric',month:'short',timeZone:'America/Sao_Paulo'}).replace('.','')};
const nome=x=>x.nome||(x.code?'Convite '+x.code:'Conta sem convite');
/* situação da pessoa: uma palavra, uma cor e uma frase */
function sit(x){const a=D.r.agora;
 if(!x.entrou)return x.visto?{g:0,c:'k',t:'Abriu o link',f:'Abriu '+quando(x.visto)+' e não cadastrou'}:{g:0,c:'n',t:'Não entrou',f:x.criado<D.r.desde?'Criado '+quando(x.criado):'Ainda não abriu o link'};
 if(!x.last)return {g:1,c:'n',t:'Cadastrou',f:'Entrou '+quando(x.entrou)};
 const h=(a-x.last)/36e5;
 if(h<.05)return {g:1,c:'ok',t:'No app agora',f:'Usando neste momento'};
 return h<72?{g:1,c:'ok',t:'Usando',f:'Abriu '+quando(x.last)}:{g:1,c:'c',t:'Sumiu',f:'Última vez '+quando(x.last)}}
const chip=s=>`<span class="vchip ${s.c}">${s.t}</span>`;
const fundTxt=x=>!x.fund?'':x.fund.status==='fundador'?'Time fundador':x.fund.status==='candidato'?x.fund.etapas.filter(e=>e.ok).length+' de 6 etapas':'';
const linha=x=>{const s=sit(x),f=fundTxt(x);return B(`data-pn="${esc(x.k)}"`,`${icon(x.entrou?'user':'gift',s.c==='ok'?'var(--v-mint)':s.c==='c'?'var(--v-coral)':'var(--v-act)')}<span class="info"><strong>${esc(nome(x))}</strong><small>${x.last?(s.t==='No app agora'?'':esc(s.f)+'<br>')+tempo(x.s7)+' em 7 dias':esc(s.f)}${f?'<br>'+(f==='Time fundador'?'<b class="vpn-fd">Time fundador</b>':f):''}</small></span>${chip(s)}`,'vrow vpn-l')};
async function carrega(){try{D.r=await GW.api('painel');D.at=Date.now();D.erro=''}catch(e){D.erro=e.code==='offline'?'Sem internet agora.':'Não deu pra carregar agora.'}}
const na=k=>{const el=document.querySelector('#sheetBody [data-pnpg]');return !!el&&el.dataset.pnpg===k&&document.getElementById('sheet').classList.contains('on')};
/* quanto a conversa com a IA custa, em dólar (a Anthropic cobra em dólar): embaixo de cada resposta e no mês, só pra conta principal */
const usd=m=>{const v=(+m||0)/1e6;return 'US$ '+v.toLocaleString('pt-BR',{minimumFractionDigits:v>=1||!v?2:4,maximumFractionDigits:v>=1||!v?2:4})};
{const b0=bub;bub=function(m){const h=b0(m);return m&&m.role!=='user'&&+m.custo>0&&dona()?h+`<p class="vpn-c">${usd(m.custo)}</p>`:h}}
const ia=x=>!x?'':head('Conversa com a IA este mês')+panel([['Gasto do mês',usd(x.micro)+' de '+usd(x.teto)],['Perguntas',x.q],['Média por pergunta',x.q?usd(x.micro/x.q):'—'],['Limite de cada pessoa',usd(x.pessoa)],['Quem conversa',x.aberto?'Todo mundo':'Só você']].map(([a,b])=>`<div class="vrow vpn-t"><span class="info"><strong>${a}</strong></span><span class="val">${b}</span></div>`).join(''));
function lista(){const r=D.r;
 if(!r)return `<p class="vempty" role="status">${D.erro||'Buscando os convites…'}</p>${D.erro?B('data-pnre','Tentar de novo','vbtn s'):''}`;
 const v=r.lista.filter(x=>!x.teste),dentro=v.filter(x=>x.entrou).sort((a,b)=>(b.last||0)-(a.last||0)||b.entrou-a.entrou),fora=v.filter(x=>!x.entrou),teste=r.lista.filter(x=>x.teste),us=dentro.filter(x=>x.last&&r.agora-x.last<72*36e5).length;
 const n=(q,l)=>`<div><b>${q}</b><small>${l}</small></div>`;
 return `<div class="vpn-n">${n(v.filter(x=>x.code).length,'Convites')}${n(dentro.length,dentro.length===1?'Entrou':'Entraram')}${n(us,'Usando')}</div>
 ${D.erro?`<p class="vsmall" role="status">${D.erro} Mostrando a última leitura.</p>`:''}
 ${r.fundadores?(()=>{const fd=v.filter(x=>x.fund),fs=fd.filter(x=>x.fund.status==='fundador').length,fc=r.fundadores.convites,ab=Date.now()<r.fundadores.prazo;
  return panel(`<div class="vrow vinfo">${icon('trophy','#ffd98a')}<span class="info"><strong>Time fundador: ${fs} de ${fd.length}</strong><small>${ab?'Fazem as 6 etapas até 31 de janeiro: 1 ano de Plus e 3 convites':'Fechou em 31 de janeiro'}${fc.criados?`<br>Convites dos fundadores: ${fc.usados} ${fc.usados===1?'usado':'usados'} de ${fc.criados}`:''}</small></span></div>`,'vpn-fund')})():''}
 ${dentro.length?head('Entraram')+panel(dentro.map(linha).join('')):''}
 ${fora.length?head('Ainda não entraram')+panel(fora.map(linha).join('')):''}
 ${v.length?'':'<p class="vempty">Nenhum convite ainda. Quando você convidar alguém, aparece aqui.</p>'}
 ${teste.length?head('Contas de teste')+panel(teste.map(linha).join('')):''}
 ${ia(r.ia)}
 <p class="vfine" style="margin:16px 2px 0">Usando é quem abriu nos últimos 3 dias. O tempo só conta com a pessoa mexendo no app, e começou a ser medido ${quando(r.desde)}. Você não vê os dados de ninguém.</p>`}
PG.convites=async function(){if(!dona())return;
 const abre=()=>V_page('convites','Seus convites',`<div data-pnpg="convites" id="pnBox">${lista()}</div><div class="vbottom">${B('id="mwInv"',VI('plus',20)+'Convidar alguém','vbtn p')}</div>`,{reopen:PG.convites,right:R('data-pnre','repeat','Atualizar')});
 abre();await carrega();if(na('convites'))document.getElementById('pnBox').innerHTML=lista()};
PG.convite=function(k){const x=D.r&&D.r.lista.find(y=>y.k===k);if(!dona()||!x)return;const s=sit(x),mx=Math.max(60,...(x.dias||[]).map(d=>d.s));
 const passo=(ok,t,sub='')=>`<div class="vrow vinfo vpn-p${ok?'':' off'}">${icon(ok?'check':'clock',ok?'var(--v-mint)':'var(--v-dim)')}<span class="info"><strong>${t}</strong>${sub?`<small>${esc(sub)}</small>`:''}</span><span class="val">${ok?'Sim':'Ainda não'}</span></div>`;
 const dd=d=>d.slice(8)+'/'+d.slice(5,7);
 const graf=x.entrou?`${head('Tempo por dia')}<div class="vpanel vpn-g"><div class="vpn-b" role="img" aria-label="${esc('Tempo de uso nos últimos 14 dias: '+(x.dias.filter(d=>d.s).map(d=>dd(d.d)+', '+tempo(d.s)).join('; ')||'nenhum'))}">${x.dias.map(d=>`<i style="height:${d.s?Math.max(6,d.s/mx*100):3}%"${d.s?'':' class="z"'}></i>`).join('')}</div><div class="vbar vsmall"><span>${dd(x.dias[0].d)}</span><span>Maior dia: ${tempo(Math.max(...x.dias.map(d=>d.s)))}</span><span>hoje</span></div></div>
 ${panel([['Tempo total',tempo(x.s)],['Vezes que abriu',x.aberturas],['Dias em que usou',x.diasAtivos],['Toques na tela',x.toques],...(x.ia?[['Perguntas pro Dito este mês',x.ia.q],['Custo da conversa',usd(x.ia.micro)]]:[])].map(([a,b])=>`<div class="vrow vpn-t"><span class="info"><strong>${a}</strong></span><span class="val">${b}</span></div>`).join(''))}`:'';
 V_page('convite:'+k,nome(x),`<div data-pnpg="convite" class="vpn-h">${chip(s)}<p class="vsmall">${esc(s.f)}</p></div>
 <label class="vfield">Nome<input class="vin" id="pnNome" data-pnk="${esc(k)}" value="${esc(x.nome)}" maxlength="40" autocomplete="off" placeholder="Quem é essa pessoa?" enterkeyhint="done"></label>
 ${graf}
 ${x.fund&&x.fund.status==='fundador'?panel(`<div class="vrow vinfo">${icon('trophy','#ffd98a')}<span class="info"><strong>Time fundador desde ${quando(x.fund.em)}</strong><small>1 ano de Plus garantido · ${x.fund.usados===1?'1 convite usado':x.fund.usados+' convites usados'}, ${Math.max(0,(x.fund.max||3)-x.fund.usados)} pra dar</small></span></div>`,'vpn-fund'):''}
 ${head('Até onde chegou')}${panel((x.code?passo(!!(x.visto||x.entrou),'Abriu o link',x.visto?quando(x.visto):''):'')+passo(!!x.entrou,'Cadastrou',x.entrou?quando(x.entrou):'')+passo(x.inst,'Instalou na Tela de Início')+passo(x.perfil,'Respondeu as perguntas')+passo(x.banco||x.extrato,x.banco||!x.extrato?'Conectou o banco':'Mandou o extrato')+passo(x.avisos,'Ligou as notificações',!x.avisos&&x.fund&&x.fund.etapas.some(e=>e.nao)?'O iPhone da pessoa não recebe: iOS abaixo do 16.4':'')+passo(x.cofre,'Trancou no cofre')+(x.fund?(e=>passo(e.ok,'Usou o app em 7 dias',e.n+' de '+e.de+' dias'))(x.fund.etapas.find(e=>e.id==='dias')):''))}
 ${x.entrou&&!x.last?'<p class="vfine" style="margin:12px 2px 0">Essa pessoa ainda não abriu o app desde que a medição começou. Quando abrir, o resto se completa sozinho.</p>':''}
 <div class="vpanel" style="margin-top:16px"><label class="vrow" style="cursor:pointer">${icon('settings','var(--v-dim)')}<span class="info"><strong>É conta de teste minha</strong><small>Sai da contagem</small></span><input type="checkbox" class="sw" id="pnTeste" data-pnk="${esc(k)}"${x.teste?' checked':''}></label></div>
 ${x.entrou?'':`<div class="vbottom">${B(`id="wiShare" data-code="${esc(x.code)}" data-link="${esc(location.origin+'/?convite='+x.code)}"`,'Mandar o convite de novo','vbtn p')}${B(`data-pnrev="${esc(x.code)}"`,'Revogar o convite','vbtn s')}</div>`}`,{reopen:()=>PG.convite(k)})};
async function marca(k,b){const x=D.r&&D.r.lista.find(y=>y.k===k),old=x&&{...x};if(x)Object.assign(x,b);
 try{await GW.api('painel/'+encodeURIComponent(k),{method:'PATCH',body:b});return true}catch(e){if(x)Object.assign(x,old);toast('Não salvou. Tenta de novo.');return false}}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-pn],[data-pnre]');if(!t)return;e.preventDefault();e.stopImmediatePropagation();
 if(t.matches('[data-pnre]')){carrega().then(()=>{if(na('convites')){document.getElementById('pnBox').innerHTML=lista();if(!D.erro)toast('Atualizado')}});return}
 PG.convite(t.dataset.pn)},true);
/* revogar um convite que ninguém usou: dois toques, como as outras ações sem volta. O código some e o link para de valer.
   Se a pessoa entrou nesse meio tempo, o servidor recusa e a lista volta atualizada */
document.addEventListener('click',async e=>{const t=e.target.closest&&e.target.closest('[data-pnrev]');if(!t)return;e.preventDefault();e.stopImmediatePropagation();if(t.disabled)return;
 const c=t.dataset.pnrev;if(!t.dataset.sure){t.dataset.sure='1';t.textContent='Toque de novo pra revogar';hap('leve');return}
 t.disabled=true;
 try{await GW.api('invite/'+encodeURIComponent(c),{method:'DELETE'});if(D.r)D.r.lista=D.r.lista.filter(x=>x.code!==c);hap('ok');back();toast('Convite revogado')}
 catch(x){const k=x&&x.code;
  if(k==='usado'||k==='convite'){await carrega();back();toast(k==='usado'?'Essa pessoa já entrou com esse convite':'Esse convite já não existe')}
  else{t.disabled=false;delete t.dataset.sure;t.textContent='Revogar o convite';toast(k==='offline'?'Sem internet agora':'Não revogou. Tenta de novo')}}},true);
document.addEventListener('change',async e=>{const t=e.target;if(!t.dataset||!t.dataset.pnk)return;
 if(t.id==='pnTeste'){const v=t.checked;if(!await marca(t.dataset.pnk,{teste:v}))t.checked=!v;return}
 if(await marca(t.dataset.pnk,{nome:t.value.trim()})){toast('Nome salvo');if(t.id==='pnNome'){const h=document.querySelector('#sheetBody .vnav strong');if(h&&t.value.trim())h.textContent=t.value.trim()}}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset&&e.target.dataset.pnk){e.preventDefault();e.target.blur()}});
})();
