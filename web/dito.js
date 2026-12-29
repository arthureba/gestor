/* ================= DESATOU · DITO, o gestor =================
   Um rapaz que saiu das dívidas em poucos anos, de pouquinho em pouquinho. Ele aparece na conversa,
   nos avisos, no primeiro acesso, num recado por dia no Início e quando uma dívida é quitada
   ("Dito e feito!"). Cada tom usa as cinco caras comuns e as do seu grupo. Gasto em cuidado e
   momento difícil sempre com a cara de acolhimento, em qualquer tom. Palavrão só no Pistola.
   Roda no fim do bloco principal, depois do Violeta e das Conquistas. */
function ditoTom(){try{return tom()||'lata'}catch(x){return 'lata'}}
/* situação → arquivo da cara, pelo tom */
function ditoCara(k,t){t=t||ditoTom();const M=ditoCara.M||(ditoCara.M={
 oi:'01-oi',escuta:'02-escuta',pensa:'03-pensando',ideia:'04-ideia',ri:'05-risada',apoio:'13-acolhimento',
 teto:{lata:'06-direto',firme:'12-vamos-ver',calmo:'16-respira',pistola:'22-bronca'},
 confere:{lata:'07-oculos',firme:'12-vamos-ver',calmo:'18-companhia',pistola:'21-de-lado'},
 vence:{lata:'08-leitura',firme:'12-vamos-ver',calmo:'18-companhia',pistola:'24-cerrado'},
 ok:{lata:'09-piscada',firme:'11-parceria',calmo:'20-assobio',pistola:'01-oi'},
 entrada:{lata:'10-surpresa',firme:'04-ideia',calmo:'20-assobio',pistola:'04-ideia'},
 boa:{lata:'09-piscada',firme:'14-orgulho',calmo:'17-alivio',pistola:'05-risada'},
 feito:{lata:'05-risada',firme:'15-vitoria',calmo:'17-alivio',pistola:'25-festa'},
 noite:{lata:'09-piscada',firme:'11-parceria',calmo:'19-sono',pistola:'01-oi'},
 fala:{lata:'06-direto',firme:'11-parceria',calmo:'18-companhia',pistola:'21-de-lado'}});
 const v=M[k]||M.fala;return typeof v==='string'?v:(v[t]||v.lata)}
function ditoSrc(k,big,t){return '/dito/'+(big?'':'p/')+ditoCara(k,t)+'.webp'}
function ditoImg(k,o){o=o||{};return `<img class="${o.cls||'vdav'}" src="${ditoSrc(k,o.big,o.t)}" alt="${o.alt?esc(o.alt):''}"${o.alt?'':' aria-hidden="true"'} decoding="async" draggable="false">`}
/* rosto do Dito: a moldura tem tamanho e lugar próprios, e a cabeça vai dentro (por enquanto a imagem parada,
   sem mão, corpo, círculo ou brilho atrás). Um renderizador 3D pode ocupar o mesmo lugar sem empurrar o texto
   nem pegar toque. k: a situação (vira a expressão pelo tom); o.size: o lado em px (senão vale o --head do lugar);
   o.fb: a situação da imagem de reserva, se a da expressão não carregar */
function ditoFace(k,o){o=o||{};const id=ditoCara(k,o.t),fb=ditoCara(o.fb||'fala',o.t);
 return `<span class="vface${o.cls?' '+o.cls:''}" aria-hidden="true" data-expression="${id}"${o.size?` style="--head:${+o.size}px"`:''}><img src="/dito/m/${id}.webp" data-fb="/dito/m/${fb}.webp" alt="" decoding="async" draggable="false"></span>`}
document.addEventListener('error',e=>{const i=e.target;if(!i||i.tagName!=='IMG'||!i.dataset||!i.dataset.fb)return;
 if(i.getAttribute('src')!==i.dataset.fb)i.src=i.dataset.fb;else delete i.dataset.fb},true);
/* carrega a cara antes de trocar, pra não piscar vazio */
function ditoPre(k){try{const i=new Image();i.src='/dito/m/'+ditoCara(k)+'.webp';return Promise.race([i.decode().catch(()=>{}),new Promise(r=>setTimeout(r,700))])}catch(x){return Promise.resolve()}}
/* etiqueta que o modelo manda no começo da resposta → situação */
function ditoTag(c){return {oi:'oi',pensando:'pensa',ideia:'ideia',comemora:'boa',alerta:'teto',apoio:'apoio',confere:'confere',ok:'ok',quitou:'feito'}[c]||'fala'}
/* cara de cada aviso do app */
function ditoAviso(a){if(!a)return 'fala';if(a.kind==='in')return 'entrada';if(a.zero)return 'teto';const c=a.cat,m=String(a.msg||'');
 if(c==='cuid')return 'apoio';if(c==='boa')return 'boa';
 if(c==='comida'||c==='transporte')return /passou do teto|combinados|já passou/i.test(m)?'teto':/no ritmo|tudo certo/i.test(m)?'ok':'confere';
 return 'confere'}
const DITO={busy:false,after:[],dk:null};

/* ---------- conversa: a cara dele em cada resposta ---------- */
{const bub0=bub;bub=function(m){if(!m||m.role==='user')return bub0(m);return `<div class="vma">${ditoImg(ditoTag(m.cara))}${bub0(m)}</div>`}}

/* ---------- recado do dia no Início: no máximo um por dia, e só quando vale ---------- */
function ditoRecado(){if(S.bank.status!=='ok')return null;const t=ditoTom(),dv=n=>HIDE?'••••':brl0(n);
 const zq=DITO.sem?null:zeroPend()[0];if(zq)return zeroPergunta(zq,t); // DITO.sem: a pessoa fechou a pergunta por hoje
 const V=window.VIO,Z=V&&V.teto?V.teto():null,x=Z&&Z.zero&&V.zeroTexto?V.zeroTexto(Z):null;
 if(x){const [,n1,n2]=/^(.+?[.!])(?:\s+(.+))?$/.exec(x.bold)||[0,x.bold],o=[x.lead,n2].filter(Boolean).join(' ');return {k:'teto',nome:n1,o,txt:n1+' '+o,go:'teto',at:'porque',cta:'Ver por quê'}}
 const bl=(typeof billsInfo==='function'?billsInfo():[billInfo()].filter(Boolean)).filter(b=>b.open>.5),many=bl.length>1;
 /* a fatura, em três linhas: o quê e quanto, quando, e o que fazer */
 for(const b of bl){const d=Math.round((pd(b.due)-pd(TODAY))/864e5);if(d>2)continue;
  const nome='Fatura'+(many&&typeof billName==='function'?' do '+billName(b):''),dia=b.due.slice(0,7)===TODAY.slice(0,7)?'dia '+pd(b.due).getDate():'em '+(V?V.diaMes(b.due):pd(b.due).getDate());
  const q=d<0?(d===-1?'Venceu ontem':'Venceu '+dia):d===0?'Vence hoje':d===1?'Vence amanhã':'Vence '+dia;
  const T=d<0?{lata:[q+' e ainda tá aberta.','Cada dia aberta é juro.'],firme:[q+' e ainda tá aberta.','Vamos ver como pagar?'],calmo:[q+'.','Vamos ver juntos como resolver?'],pistola:[q+', porra.','Rotativo é juro de agiota. Resolve isso hoje.']}
   :{lata:[q+'.','Paga inteira pra não cair no rotativo.'],firme:[q+'.','Dá pra deixar separado hoje?'],calmo:[q+'.','Sem pressa. Quer ver os detalhes?'],pistola:[q+'.','Paga inteira, que juro de cartão é de foder.']},[l2,l3]=T[t]||T.lata;
  return {k:'vence',nome,v:b.open,q:l2,late:d<0,o:l3,txt:`${nome} · ${HIDE?'••••':brl(b.open)}. ${l2} ${l3}`,go:'saldo',cta:'Ver fatura'}}
 const sp=spent(),bud=(sett()||{}).budgets||{};
 for(const k of ['comida','transporte']){const cap=+bud[k]||0;if(!cap||!(sp[k]>cap))continue;const Lab=capLab(k),lab=Lab.toLowerCase(),x=dv(sp[k]-cap);
  return ditoNota({lata:[`${Lab} ficou ${x} acima`,'do teto do mês.'],firme:[`${Lab} passou ${x}`,'do que você planejou.','Vamos olhar os gastos?'],calmo:[`${Lab} ficou ${x} acima`,'do que você planejou.','Vamos por partes.'],pistola:[`Porra, já deu ${dv(sp[k])} de ${lab}.`,`O teto era ${dv(cap)}.`,'Segura aí.']},{k:'teto',go:'teto',cta:'Ver gastos'})}
 if(NOW.getHours()>=20){const am=new Date(NOW);am.setDate(am.getDate()+1);const d1=pd(ymd(am));
  if(!itemsBetween(d1,d1).some(x=>!x.done&&x.kind!=='receber'&&!x.plano)){const txt={lata:'Nada vence amanhã. Dia fechado.',firme:'Nada vence amanhã. Bom trabalho hoje.',calmo:'Nada vence amanhã. Por hoje, é isso. Boa noite.',pistola:'Nada vence amanhã. Dia fechado. Vai descansar.'};
   return {k:'noite',txt:txt[t]||txt.lata}}}
 return null}
/* o recado: em negrito o que aconteceu, o resto na mesma linha e, embaixo, o que fazer */
function ditoNota(por,o){const l=por[ditoTom()]||por.lata,[f,m,b]=l;return {...o,forte:f,meio:m||'',o:b||'',txt:l.filter(Boolean).join(' ')}}
/* o cartão: rosto e texto na primeira linha (o rosto no centro do bloco de texto) e, embaixo, o que fazer. Quatro tipos, todos
   na mesma área, pra um trocar pelo outro sem mexer no resto da tela:
     o próximo passo, em linhas: o quê e quanto (r.nome, r.v), quando (r.q; r.late em coral) e o que o Dito diz (r.o; pode ser uma lista)
     a pergunta do Dia Zero (r.ask, r.tit), com duas respostas de mesmo peso. Durante a gravação, os botões travam; se falhar, a
       pergunta fica e dá pra tentar de novo
     a resposta do Dito (r.resp) · o recado (r.forte), com o link embaixo do texto
   A pergunta, a resposta e o recado fecham no X; aí volta o próximo passo. O valor tem centavos, e escondido some também pro
   leitor de tela */
const COBERTO='<span aria-hidden="true" class="cob">••••</span><span class="vh">valor oculto</span>';
const ditoV=n=>`<span class="n">${HIDE?COBERTO:esc(window.VIO?window.VIO.cash(n):brl(n))}</span>`;
const ditoE=x=>esc(x).replace(/••••/g,COBERTO);
const ditoLinhas=r=>r.forte?`<p class="vp-o vp-r"><b>${ditoE(r.forte)}</b>${r.meio?' '+ditoE(r.meio):''}${r.o?'<br>'+ditoE(r.o):''}</p>`
 :`<h2 class="vp-n">${r.tit||esc(r.nome)+(r.v!=null?(r.cola||' <span aria-hidden="true">·</span> ')+ditoV(r.v)+(r.fim||''):'')}</h2>${r.q||r.o?`<p class="vp-o"${r.resp?' role="status"':''}>${r.q?`<span class="q${r.late?' c':''}">${esc(r.q)}</span>`:''}${[].concat(r.o||[]).map(ditoE).join('<br>')}</p>`:''}`;
const DITO_LER=6000; // a resposta do Dito fica o tempo de ler; depois volta o próximo passo
function ditoHome(trocando){const box=document.getElementById('vDito');if(!box)return;
 if(box._dk&&window.VIO&&window.VIO.relendo&&window.VIO.relendo())return; // o banco está sendo lido de novo: o recado fica onde está
 let off='';try{off=localStorage.getItem('vio-dito-x')||''}catch(x){}const sem=off===TODAY;
 let r=null;
 if(DITO.sv){const q=S.tx.find(t=>zId(t)===DITO.sv.id);if(q)r=zeroPergunta(q,ditoTom())}
 const rs=DITO.resp;if(!r&&rs&&rs.dia===TODAY&&Date.now()-rs.at<=DITO_LER)r=rs;
 if(!r)r=ditoRecado(sem);
 const sv=DITO.sv&&r&&r.ask===DITO.sv.id?DITO.sv:null;
 const key=r?[r.k,r.txt,ditoTom(),r.ask||'',r.bt||r.go||'',HIDE?'oculto':'',sv?(sv.err?'erro':'salva')+sv.r:''].join('|'):'';if(box._dk===key)return;const first=!box._dk&&!!r&&!trocando;box._dk=key;
 if(!r){box.innerHTML=S.bank.status==='loading'||S.bank.status==='idle'?'<span class="vdito vsk" aria-hidden="true"></span>':'';return}const VI=window.VIO&&window.VIO.VI,trava=sv&&!sv.err;
 const go=r.bt||(r.go?`data-dito-go="${r.go}"${r.at?` data-dito-at="${esc(r.at)}"`:''}`:''),passo=!!(r.passo||r.urg&&!r.ask),x=!passo&&!r.fica,tipo=r.ask?'ask':passo?'passo':r.resp?'resp':'rec';
 const acts=r.ask?`<div class="vdito-q" role="group" aria-label="Responder pro Dito"${trava?' aria-busy="true"':''}>${[['ess','Era essencial'],['nao','Não precisava']].map(([k,l])=>`<button type="button" class="vdito-a${sv&&sv.r===k?' on':''}" data-zr="${k}" data-zid="${esc(r.ask)}"${trava?' disabled':''}>${l}</button>`).join('')}</div>${sv&&sv.err?'<p class="vdito-err" role="alert">Não deu pra salvar agora. Tenta de novo.</p>':''}`
  :passo&&go?`<div class="vdito-q um"><button type="button" class="vdito-a${r.urg?' on':''}" ${go}>${esc(r.cta)}${VI?VI('arrowRight',19):''}</button></div>`
  :go?`<button type="button" class="vlink vdito-go" ${go}>${esc(r.cta)}${VI?VI('arrowRight',17):''}</button>`:'';
 const tinha=box.contains(document.activeElement);
 box.innerHTML=`<article class="vdito ${tipo}${r.urg?' urg':''}${r.curto?' curto':''}" aria-label="${passo?'Próximo passo':'Mensagem do Dito'}" tabindex="-1">${x?`<button type="button" class="vdito-x" data-dito-x aria-label="Fechar mensagem do Dito">${VI?VI('close',17):'×'}</button>`:''}<div class="vdito-row">${ditoFace(r.k)}<div class="vdito-b"><small class="vdito-by">${VI?VI('sparkle',14):''}${passo?'Próximo passo':'Dito'}</small>${r.nome!=null||r.tit||r.forte?ditoLinhas(r):`<p class="vp-o vp-r">${ditoE(r.txt)}</p>`}</div></div>${acts}</article>`;
 if(tinha)try{box.firstElementChild.focus({preventScroll:true})}catch(x){} // o botão tocado saiu da tela: a leitura segue no que entrou no lugar
 if(r.ask){ditoPre('ok');ditoPre('teto')}
 /* a entrada é do Início inteiro (web/casa.js). Se o passo chegou depois dela, ele só aparece, sem empurrar nada */
 if(first&&window.VIO&&!window.VIO.calm()&&window.CASA&&CASA.passou('inicio'))box.firstElementChild.animate([{opacity:.1},{opacity:1}],{duration:240,easing:'ease-out'})}
/* respondeu ou fechou: a área fica parada e só o conteúdo dela troca, de 5 pt abaixo até repousar */
function ditoTroca(){const box=document.getElementById('vDito');if(!box)return;const c0=box.firstElementChild,h0=c0?c0.offsetHeight:0;box._dk='';ditoHome(true);
 const c1=box.firstElementChild,V=window.VIO;if(!c0||!c1||c1===c0||!V||V.calm())return;const h1=c1.offsetHeight;
 try{if(Math.abs(h1-h0)>1)c1.animate([{height:h0+'px'},{height:h1+'px'}],{duration:320,easing:V.E_VEM});
  for(const e of c1.children)e.animate([{opacity:.28,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:320,easing:V.E_VEM})}catch(x){}}
{const ru0=renderUpcoming;renderUpcoming=function(){ru0();try{ditoHome()}catch(x){console.warn('dito',x)}}}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-dito-x],[data-dito-go]');if(!t)return;e.preventDefault();e.stopImmediatePropagation();
 if(t.hasAttribute('data-dito-go')){const P=window.VIO&&window.VIO.PG,k=t.dataset.ditoGo;if(P&&P[k])P[k](t.dataset.ditoAt?{at:t.dataset.ditoAt}:undefined);return}
 const box=document.getElementById('vDito'),lida=!!(DITO.resp&&box&&box.querySelector('[role="status"]')); // fechar a resposta não fecha o recado do dia
 if(!lida)try{localStorage.setItem('vio-dito-x',TODAY)}catch(x){}DITO.resp=null;if(DITO.sv&&DITO.sv.err)DITO.sv=null;
 ditoTroca()},true);

/* ---------- Dia Zero: o Dito pergunta do gasto livre que saiu ----------
   Vale pros gastos dos últimos 3 dias feitos num Dia Zero (do começo ao fim guardados em settings.zero).
   A resposta vale só pra aquela saída: "Era essencial" deixa o lançamento no extrato, fora do teto, e encerra a
   pergunta sobre ela; "Não precisava" deixa como gasto livre. Nada é lançado de novo e o favorecido não vira regra. */
const zId=t=>String(t&&(t.transaction_id||t.id)||'');
function zeroPend(){const V=window.VIO;if(!V||!V.gastoTipo||S.bank.status!=='ok'||!S.txOk)return [];const s=sett(),z=s.zero;if(!z||!z.desde)return [];
 const resp=s.zeroResp||{},d2=new Date(NOW);d2.setDate(d2.getDate()-2);const de=z.desde>ymd(d2)?z.desde:ymd(d2);
 return S.tx.filter(t=>{const iso=String(t.date).slice(0,10),id=zId(t);if(!id||iso<de||iso>TODAY)return false;if(!z.on&&z.ate&&iso>=z.ate)return false;
  return V.gastoTipo(t)==='livre'&&val(t)>=5&&!resp[id]}).sort((a,b)=>val(b)-val(a))}
/* a pergunta: valor e destinatário de verdade no título; embaixo, o dia (se não foi hoje) e a pergunta, no tom da pessoa */
function zeroPergunta(q,T){const V=window.VIO,iso=String(q.date).slice(0,10),nome=V&&V.txName?V.txName(q):pretty(nameOf(q)),n=Math.round((pd(TODAY)-pd(iso))/864e5);
 const dia=n===0?'':`${n===1?'Ontem':'Dia '+pd(iso).getDate()} era Dia Zero${T==='pistola'?', porra':''}.`,em=/PIX|TRANSF/i.test(String(q.description||'').normalize('NFD').replace(/[\u0300-\u036f]/g,''))?'pra':'em';
 const saiu=T==='firme'||T==='calmo'?'Saiu ':'',fim=T==='pistola'&&!dia?', porra.':/\.$/.test(nome)?'':'.',o={firme:'Era essencial mesmo?',calmo:'Me conta: era essencial?'}[T]||'Era essencial?',v=HIDE?'••••':V&&V.cash?V.cash(val(q)):brl(val(q));
 return {k:'escuta',tit:`${saiu}${ditoV(val(q))} ${em} ${esc(nome)}${fim}`,q:dia,o,txt:[`${saiu}${v} ${em} ${nome}${fim}`,dia,o].filter(Boolean).join(' '),ask:zId(q)}}
/* o que o Dito responde, depois que a resposta ficou guardada */
const ZR={ess:{lata:['Ficou fora do teto.','Não vou perguntar de novo sobre essa saída.'],firme:['Beleza, ficou fora do teto.','Dessa saída eu não pergunto mais.'],
  calmo:['Tudo certo, ficou fora do teto.','Não pergunto de novo sobre essa saída.'],pistola:['Essencial pode, porra.','Ficou fora do teto. Dessa saída eu não pergunto mais.']},
 nao:{lata:['Entrou no teto.','Se der, deixa a próxima compra pra depois.'],firme:['Valeu pela sinceridade.','Entrou no teto. A próxima a gente segura junto.'],
  calmo:['Acontece.','Entrou no teto. Você notou, e isso já é metade do caminho.'],pistola:['Entrou no teto, caralho.','Segura a próxima compra.']}};
async function zeroResponde(id,r){if(DITO.sv&&!DITO.sv.err)return; /* um toque por vez enquanto grava */
 const s=sett(),resp={...(s.zeroResp||{}),[id]:r},ks=Object.keys(resp);if(ks.length>150)for(const k of ks.slice(0,ks.length-150))delete resp[k];
 const patch={zeroResp:resp},box=()=>document.getElementById('vDito');DITO.sv={id,r};ditoHome();
 try{if(!root)throw new Error('sem dados');await root.update(patch)}
 catch(x){DITO.sv={id,r,err:true};const b=box();if(b)b._dk=null;ditoHome();window.GWhap&&GWhap('warn');return}
 S.settings={...(S.settings||{}),...patch};DITO.sv=null;
 if(S.alerts.some(a=>a.id===id&&!a.read))readAlert(id); // respondeu: o aviso dessa saída não fica mais como novo no sino
 const T=ditoTom(),R=ZR[r]||ZR.nao,[a,b]=R[T]||R.lata;
 DITO.resp={k:r==='ess'?'ok':'teto',nome:a,o:b,txt:a+' '+b,dia:TODAY,at:Date.now(),resp:true};
 await ditoPre(DITO.resp.k);ditoTroca();try{renderCaps()}catch(x){}
 setTimeout(ditoTroca,DITO_LER+80)}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-zr]');if(!t)return;e.preventDefault();e.stopImmediatePropagation();
 if(t.disabled||(DITO.sv&&!DITO.sv.err))return;window.GWhap&&GWhap('sel');zeroResponde(t.dataset.zid,t.dataset.zr)},true);
/* aviso do app: no dia zero, gasto livre vira a mesma pergunta */
{const ta0=txAlert;txAlert=function(t){const a=ta0(t);if(!a||t.type!=='OUTFLOW'||a.kind==='in'||a.cat==='cuid'||a.cat==='divida')return a;
 const V=window.VIO,z=sett().zero;if(!V||!V.gastoTipo||!z||!z.on||String(t.date).slice(0,10)<String(z.desde||'')||V.gastoTipo(t)!=='livre')return a;
 const msg={lata:'Hoje é dia de gasto zero. Precisava?',firme:'Hoje é dia de gasto zero. Precisava mesmo? Responde pro Dito no Início.',calmo:'Hoje é dia de gasto zero. Se precisava, tudo bem: me conta no Início.',pistola:'Hoje é zero, porra. Precisava disso? Responde no Início.'}[ditoTom()]||'Hoje é dia de gasto zero. Precisava?';
 return {...a,msg,zero:true}}}
/* conversa: o gestor sabe do dia zero */
{const sn0=snapshot;snapshot=function(){const o=sn0();try{const Z=window.VIO.teto();if(Z&&Z.pronto){const g=Z.g;o.teto_de_hoje={teto_do_dia:Math.round(Z.dia),gasto_livre_hoje:Math.round(Z.hoje),livre_agora:Math.round(Z.livre),dia_de_gasto_zero:Z.zero,
  saldo_conta:g.saldo,contas_vencidas:g.venc.map(x=>({o_que:x.nome,valor:x.v,venceu:x.on})),contas_ate_a_proxima_entrada:g.prox.map(x=>({o_que:x.nome,valor:x.v,vence:x.on})),
  proxima_entrada:g.rec?{o_que:g.rec.title,valor:+g.rec.amount||0,data:g.rec.on}:null,sobra_por_dia_ate_la:Math.max(0,Math.floor(g.porDia)),
  regra:'Dia de gasto zero: nada de gasto livre (delivery, lanche na rua, compras, Uber). Só o essencial: mercado pra cozinhar, contas da casa, remédio e transporte pro trabalho.'}}}catch(x){}return o}}

/* ---------- "Dito e feito!": quando uma dívida é quitada ---------- */
function ditoFeito(d){const t=ditoTom(),nome=String(d&&d.name||'essa dívida').trim();
 const txt={lata:`Quitou ${nome}. Um nó a menos.`,firme:`Você quitou ${nome}. Esse nó desatou!`,calmo:`Você quitou ${nome}. Pode respirar: esse nó desatou.`,pistola:`Você quitou ${nome}, porra! Tô feliz pra caralho por você.`}[t]||`Você quitou ${nome}. Esse nó desatou!`;
 DITO.busy=true;setTimeout(()=>ditoShowFeito(txt),1700)}
function ditoShowFeito(txt){const prev=document.activeElement,calmo=!window.VIO||window.VIO.calm(),el=document.createElement('div');
 el.id='vDitoF';el.className='vdf';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-labelledby','vDitoFt');el.setAttribute('aria-describedby','vDitoFp');el.tabIndex=-1;
 el.innerHTML=`<div class="vdf-bg"></div><div class="vdf-in"><div class="vdf-face"><span class="vdf-glow"></span><span class="vdf-ring"></span><span class="vdf-ring r2"></span>${ditoImg('feito',{cls:'vdf-img',big:true})}</div><p class="vdf-k">Dívida quitada</p><h2 id="vDitoFt">Dito e feito!</h2><p id="vDitoFp">${esc(txt)}</p><button type="button" class="vbtn p" data-dito-ok>Valeu, Dito</button></div>`;
 document.body.appendChild(el);el.focus({preventScroll:true});window.GWhap&&GWhap('ok');
 if(!calmo){const P=window.VIO.POP,E=window.VIO.E_OUT;
  el.querySelector('.vdf-bg').animate([{opacity:0},{opacity:1}],{duration:260,easing:E});
  el.querySelector('.vdf-img').animate([{opacity:0,transform:'scale(.6)'},{opacity:1,transform:'none'}],{duration:900,easing:P,delay:140,fill:'backwards'});
  el.querySelector('.vdf-glow').animate([{opacity:0,transform:'scale(.6)'},{opacity:1,transform:'scale(1.06)',offset:.35},{opacity:0,transform:'scale(1.2)'}],{duration:1300,easing:E,delay:140,fill:'both'});
  el.querySelectorAll('.vdf-ring').forEach((r,i)=>r.animate([{opacity:.75,transform:'scale(.55)'},{opacity:0,transform:'scale(1.35)'}],{duration:1000,easing:E,delay:300+i*180,fill:'both'}));
  [...el.querySelectorAll('.vdf-k,h2,#vDitoFp,.vbtn')].forEach((x,i)=>x.animate([{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:460,easing:E,delay:560+i*70,fill:'backwards'}))}
 else el.animate([{opacity:0},{opacity:1}],{duration:200,easing:'ease-out'});
 let done=false;const fecha=()=>{if(done)return;done=true;document.removeEventListener('keydown',kd,true);
  const end=()=>{el.remove();try{prev&&prev.focus&&prev.focus({preventScroll:true})}catch(x){}DITO.busy=false;const q=DITO.after.splice(0);q.reduce((p,f)=>p.then(()=>f()),Promise.resolve())};
  if(calmo)end();else el.animate([{opacity:1},{opacity:0}],{duration:200,easing:'ease-out',fill:'forwards'}).finished.then(end,end)};
 const kd=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();fecha()}else if(e.key==='Tab'){e.preventDefault();el.querySelector('[data-dito-ok]').focus()}};
 document.addEventListener('keydown',kd,true);
 el.addEventListener('click',e=>{if(e.target.closest('[data-dito-ok]')||e.target.classList.contains('vdf-bg')||e.target===el)fecha()})}
{const pd0=payDebt;payDebt=async function(id,v){const d=S.debts.find(x=>x.id===id),r0=d?remOf(d):0,ok=await pd0(id,v);
 if(ok&&d&&+d.total&&r0>0&&v>=r0-0.005)ditoFeito(d);return ok}}
/* troféu grande espera o Dito terminar */
{const ts0=trofeuShow;trofeuShow=function(o){if(!DITO.busy)return ts0(o);return new Promise(res=>DITO.after.push(()=>Promise.resolve(ts0(o)).then(res,res)))}}
if(window.GWdev){window.GWdev.dito={feito:d=>ditoShowFeito(String(d||'Você quitou o teste. Esse nó desatou!')),recado:()=>ditoRecado(),cara:(k,t)=>ditoCara(k,t),pagar:(id,v)=>payDebt(id,v),home:()=>{const b=document.getElementById('vDito');if(b)b._dk=null;ditoHome()},
 /* põe um cartão qualquer na tela, pra conferir o desenho */poe:r=>{DITO.resp=r?{...r,dia:TODAY,at:Date.now()+36e5}:null;const b=document.getElementById('vDito');if(b)b._dk=null;ditoHome()},V:n=>ditoV(n),zero:{pend:()=>zeroPend().map(t=>({id:zId(t),v:val(t),d:t.description})),responde:(id,r)=>zeroResponde(id,r)}}}

/* ---- o Dito se apresenta no fim do primeiro acesso (antes de entrar no app) ---- */
function ditoOiVez(){if(!OB||!OB.on)return false;if(!OB.redo)return true;try{return !localStorage.getItem('vio-dito-oi')}catch(x){return false}}
function ditoOi(){const card=document.getElementById('obCard'),ob=document.getElementById('ob');if(!card||!ob)return;
 try{localStorage.setItem('vio-dito-oi','1')}catch(x){}
 const a=OB.a||{},t=['lata','firme','calmo','pistola'].includes(a.tom)?a.tom:'lata',nm=String(a.nome||'').trim().split(/\s+/)[0]||'';
 const P1={lata:'Uns anos atrás eu tava atolado em dívida. Cartão estourado, conta atrasada, aperto todo mês.',
  firme:'Uns anos atrás eu tava atolado em dívida. Cartão estourado, conta atrasada, aperto todo mês.',
  calmo:'Uns anos atrás eu vivia enrolado em dívida. Cartão no limite, conta atrasada, aquele aperto todo mês.',
  pistola:'Uns anos atrás eu tava fodido de dívida. Cartão estourado, conta atrasada, aperto todo santo mês.'}[t];
 const P2='Fui desatando um nó de cada vez: paguei o que devia, aprendi a cuidar do dinheiro e a investir com calma.';
 const P3='Hoje o dinheiro não manda mais em mim. Agora é a minha vez de te ajudar a sair das dívidas e a prosperar também.';
 const GO={lata:'Bora começar',firme:'Vamos começar',calmo:'Vamos com calma',pistola:'Bora começar'}[t];
 ['obBack','obSkip','obBars'].forEach(id=>{const e=document.getElementById(id);if(e)e.classList.add('obh')});
 ob.dataset.ty='dito';
 card.innerHTML=`<div class="step obdito"><div class="odf"><img class="odc odc1" src="${ditoSrc('oi',true,t)}" alt="Dito" decoding="async" draggable="false"><img class="odc odc2" src="${ditoSrc('ok',true,t)}" alt="" aria-hidden="true" decoding="async" draggable="false"></div>
<h1 tabindex="-1">Oi${nm?', '+esc(nm):''}, tudo bem?<br>Eu sou o Dito.</h1><p class="sub">Seu gestor financeiro.</p>
<div class="odh"><p>${esc(P1)}</p><p>${esc(P2)}</p><p>${esc(P3)}</p></div>
<button class="go" data-obfim>${esc(GO)}</button><p class="foot">O Dito é o personagem da Desatou. A história dele é a de muita gente.</p></div>`;
 card.scrollTop=0;const step=card.querySelector('.step'),h1=step.querySelector('h1');
 try{h1.focus({preventScroll:true})}catch(x){}
 const V=window.VIO,calmo=!V||V.calm();
 if(!calmo){const f=step.querySelector('.odf');
  f.animate([{opacity:0,transform:'scale(.82) translateY(10px)'},{opacity:1,transform:'none'}],{duration:760,easing:V.POP||V.E_OUT,fill:'backwards'});
  [...step.children].filter(x=>x!==f&&!x.classList.contains('go')).forEach((el,j)=>el.animate([{opacity:0,transform:'translateX(26px)'},{opacity:1,transform:'none'}],{duration:440,delay:90+j*60,easing:V.E_OUT,fill:'backwards'}));
  const go=step.querySelector('.go');if(go)go.animate([{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:380,delay:160,easing:V.E_OUT,fill:'backwards'});
  try{V.hap('leve')}catch(x){}
  // depois de um tempinho, uma piscadinha
  setTimeout(()=>{if(step.isConnected)step.classList.add('pisca')},2400)}}
{const r1=obRender;obRender=function(){r1();try{const st=obSteps(),q=st[Math.max(0,Math.min(OB.i,st.length-1))];
  if(q&&q.ty==='result'&&ditoOiVez()){const b=document.querySelector('#obCard [data-obfim]');if(b){b.removeAttribute('data-obfim');b.setAttribute('data-obdito','');b.textContent='Continuar'}}}catch(x){console.warn('Dito no fim da entrada',x)}}}
document.addEventListener('click',e=>{const t=e.target&&e.target.closest&&e.target.closest('#ob [data-obdito]');if(!t||!OB.on)return;e.preventDefault();e.stopImmediatePropagation();ditoOi()},true);
