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
/* etiqueta que o modelo manda no começo da resposta → situação */
function ditoTag(c){return {oi:'oi',pensando:'pensa',ideia:'ideia',comemora:'boa',alerta:'teto',apoio:'apoio',confere:'confere',ok:'ok',quitou:'feito'}[c]||'fala'}
/* cara de cada aviso do app */
function ditoAviso(a){if(!a)return 'fala';if(a.kind==='in')return 'entrada';const c=a.cat,m=String(a.msg||'');
 if(c==='cuid')return 'apoio';if(c==='boa')return 'boa';
 if(c==='comida'||c==='transporte')return /passou do teto|combinados|já passou/i.test(m)?'teto':/no ritmo|tudo certo/i.test(m)?'ok':'confere';
 return 'confere'}
const DITO={busy:false,after:[],dk:null};

/* ---------- conversa: a cara dele em cada resposta ---------- */
{const bub0=bub;bub=function(m){if(!m||m.role==='user')return bub0(m);return `<div class="vma">${ditoImg(ditoTag(m.cara))}${bub0(m)}</div>`}}

/* ---------- recado do dia no Início: no máximo um por dia, e só quando vale ---------- */
function ditoRecado(){if(S.bank.status!=='ok')return null;const t=ditoTom(),dv=n=>HIDE?'••••':brl0(n);
 const bl=(typeof billsInfo==='function'?billsInfo():[billInfo()].filter(Boolean)).filter(b=>b.open>.5),many=bl.length>1;
 for(const b of bl){const d=Math.round((pd(b.due)-pd(TODAY))/864e5);if(d>2)continue;
  const nf=many&&typeof billName==='function'?' do '+billName(b):'',v=dv(b.open),q=d===0?'hoje':d===1?'amanhã':'dia '+pd(b.due).getDate();
  const txt=d<0?{lata:`A fatura${nf} de ${v} venceu e ainda tá aberta. Cada dia aberta é juro.`,firme:`A fatura${nf} de ${v} venceu e ainda tá aberta. Vamos ver como pagar?`,calmo:`A fatura${nf} de ${v} venceu. Vamos ver juntos como resolver?`,pistola:`A fatura${nf} de ${v} venceu, porra. Rotativo é juro de agiota. Resolve isso hoje.`}
   :{lata:`A fatura${nf} de ${v} vence ${q}. Paga inteira pra não cair no rotativo.`,firme:`A fatura${nf} de ${v} vence ${q}. Dá pra deixar separado hoje?`,calmo:`Sem pressa: a fatura${nf} de ${v} vence ${q}. Quer ver os detalhes?`,pistola:`A fatura${nf} de ${v} vence ${q}. Paga inteira, que juro de cartão é de foder.`};
  return {k:'vence',txt:txt[t]||txt.lata,go:'saldo',cta:'Ver fatura'}}
 const sp=spent(),bud=(sett()||{}).budgets||{};
 for(const k of ['comida','transporte']){const cap=+bud[k]||0;if(!cap||!(sp[k]>cap))continue;const Lab=capLab(k),lab=Lab.toLowerCase(),x=dv(sp[k]-cap);
  const txt={lata:`${Lab} ficou ${x} acima do teto do mês.`,firme:`${Lab} passou ${x} do que você planejou. Vamos olhar os gastos?`,calmo:`Vamos por partes. ${Lab} ficou ${x} acima do que você planejou.`,pistola:`Porra, o teto de ${lab} era ${dv(cap)}. Já deu ${dv(sp[k])}. Segura aí.`};
  return {k:'teto',txt:txt[t]||txt.lata,go:'teto',cta:'Ver gastos'}}
 if(NOW.getHours()>=20){const am=new Date(NOW);am.setDate(am.getDate()+1);const d1=pd(ymd(am));
  if(!itemsBetween(d1,d1).some(x=>!x.done&&x.kind!=='receber')){const txt={lata:'Nada vence amanhã. Dia fechado.',firme:'Nada vence amanhã. Bom trabalho hoje.',calmo:'Nada vence amanhã. Por hoje, é isso. Boa noite.',pistola:'Nada vence amanhã. Dia fechado. Vai descansar.'};
   return {k:'noite',txt:txt[t]||txt.lata}}}
 return null}
function ditoHome(){const box=document.getElementById('vDito');if(!box)return;let off='';try{off=localStorage.getItem('vio-dito-x')||''}catch(x){}
 const r=off===TODAY?null:ditoRecado(),key=r?r.k+'|'+r.txt+'|'+ditoTom():'';if(box._dk===key)return;const first=!box._dk&&!!r;box._dk=key;
 if(!r){box.innerHTML='';return}const VI=window.VIO&&window.VIO.VI;
 box.innerHTML=`<div class="vdito"><span class="vdito-fw">${ditoImg(r.k,{cls:'vdito-f'})}</span><div class="vdito-b"><small>Dito</small><p>${esc(r.txt)}</p>${r.go?`<button type="button" class="vlink" data-dito-go="${r.go}">${esc(r.cta)}${VI?VI('next',16):''}</button>`:''}</div><button type="button" class="vdito-x" data-dito-x aria-label="Dispensar o recado do Dito">${VI?VI('close',16):'×'}</button></div>`;
 if(first&&!(window.VIO&&window.VIO.calm())){const f=box.querySelector('.vdito-fw'),b=box.querySelector('.vdito-b'),P=window.VIO.POP;
  f.animate([{opacity:0,transform:'scale(.7)'},{opacity:1,transform:'none'}],{duration:900,easing:P,fill:'backwards',delay:120});
  b.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:420,easing:window.VIO.E_OUT,fill:'backwards',delay:260})}}
{const ru0=renderUpcoming;renderUpcoming=function(){ru0();try{ditoHome()}catch(x){console.warn('dito',x)}}}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-dito-x],[data-dito-go]');if(!t)return;e.preventDefault();e.stopImmediatePropagation();
 if(t.hasAttribute('data-dito-go')){const P=window.VIO&&window.VIO.PG,k=t.dataset.ditoGo;if(P&&P[k])P[k]();return}
 try{localStorage.setItem('vio-dito-x',TODAY)}catch(x){}const box=document.getElementById('vDito'),c=box&&box.firstElementChild;
 const fim=()=>{if(box){box.innerHTML='';box._dk=''}};
 if(!c||(window.VIO&&window.VIO.calm())){fim();return}const h=c.offsetHeight;
 c.animate([{opacity:1,transform:'none'},{opacity:0,transform:'scale(.97)'}],{duration:200,easing:'ease-out',fill:'forwards'}).finished.then(()=>box.animate([{height:h+12+'px'},{height:'0px'}],{duration:260,easing:'cubic-bezier(.65,0,.35,1)'}).finished).then(fim,fim)},true);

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
if(window.GWdev){window.GWdev.dito={feito:d=>ditoShowFeito(String(d||'Você quitou o teste. Esse nó desatou!')),recado:()=>ditoRecado(),cara:(k,t)=>ditoCara(k,t),pagar:(id,v)=>payDebt(id,v),home:()=>{const b=document.getElementById('vDito');if(b)b._dk=null;ditoHome()}}}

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
