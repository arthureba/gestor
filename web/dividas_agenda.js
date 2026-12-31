/* ================= DESATOU · Dívidas e Agenda =================
   As duas abas e as páginas que saem delas (desenhos 06 e 05). Aqui fica só o que se vê e o que se toca; as contas seguem onde
   estavam: a prioridade, o jeito de pagar e a agenda que se monta sozinha no web/divida.js, o roteiro no web/plano.js, os nós no
   web/patch.js, a negociação no web/negociar.js e as parcelas do cartão no web/parcelas.js (os três últimos usam as peças daqui).
     Dívidas   o total, um nó por vez (o mais perigoso ou o mais perto de cair), as desatadas, o score, negociar e as parcelas
     a dívida  situação, nome, quanto falta e quanto já foi; o nó; o próximo pagamento; registrar o que já pagou; os dados
     cadastro  o jeito de pagar vem antes dos campos que mudam com ele; o erro aparece junto do campo que falta
     Agenda    os dois totais do mês, o calendário, o dia escolhido e até quatro compromissos depois dele
     pagamento quanto, até quando, o Pix que o banco mostrou, copiar o valor e "Paguei"; depois, o recibo
   O app só lê o banco: nenhum botão daqui move dinheiro. */
(function(){const V=window.VIO,C=window.CASA;if(!V||!C)return;
const {VI,B,setH,hap,calm,cash,money,PG,P,sh,sb,V_page,dayLong,MESL,dueLabel,E_VEM}=V,$=id=>document.getElementById(id);

/* ---------- peças ----------
   en: 'sobe' numa página; numa aba, o nome do bloco. É o que diz o que entra subindo, e uma vez só */
const oculto=(n=4)=>`<span class="cobs" aria-hidden="true">${'•'.repeat(n)}</span><span class="vh">valor oculto</span>`,grana=v=>V.hide()?oculto():cash(v);
const entra=en=>en==='sobe'?' data-sobe':en?` data-en="${en}"`:'';
const cx=(h,c='',en='')=>`<div class="da-cx${c?' '+c:''}"${entra(en)}>${h}</div>`;
const par=(a,b,c='')=>`<div class="da-r${c?' '+c:''}">${a}${b}</div>`;
const ico=(k,c='')=>`<span class="da-i${c?' '+c:''}">${VI(k,22)}</span>`;
/* uma linha: ícone, nome, apoio e valor. Com at, a linha inteira é o botão. o: v (o valor), c (a cor do ícone), vc (a do valor) */
const linha=(at,ic,t,sub='',o={})=>{const h=(ic[0]==='<'?ic:ico(ic,o.c))+`<span class="da-g"><span class="da-t">${t}</span>${sub?`<span class="da-s">${sub}</span>`:''}</span>${o.v?`<span class="da-v${o.vc?' '+o.vc:''}">${o.v}</span>`:''}`;
 return at?`<button type="button" class="da-l" ${at}>${h}${VI('next',17)}</button>`:`<div class="da-l">${h}</div>`};
const bot=(at,t,c='')=>`<button type="button" class="da-b${c?' '+c:''}" ${at}>${t}</button>`;
const titulo=(t,at)=>`<div class="da-h${at?' ir':''}"><h2>${t}</h2>${at?`<button type="button" class="da-lk" ${at} aria-label="Ver ${t}">Ver ${VI('next',17)}</button>`:''}</div>`;
const abas=(nome,l,i,c='')=>`<div class="da-sg${l.length>2?' tri':''}${c?' '+c:''}" role="group" aria-label="${nome}">${l.map(([at,t],j)=>`<button type="button" ${at} aria-pressed="${i===j}">${t}</button>`).join('')}</div>`;
const dobra=(t,h,c='',k='',en='')=>`<details class="da-d${c?' '+c:''}"${k?` data-d="${k}"`:''}${entra(en)}><summary>${t}${VI('down',17)}</summary><div>${h}</div></details>`;
const ajuda=(ic,h,c='')=>`<div class="da-aj${c?' '+c:''}">${VI(ic,16)}<div>${h}</div></div>`;
/* a barra: nome é o que ela mede, pra quem ouve a tela. Com os valores escondidos, ela some junto */
const barra=(p,nome='',c='')=>`<span class="da-m${c?' '+c:''}"${nome&&!V.hide()?` role="img" aria-label="${esc(nome)}"`:' aria-hidden="true"'}>${V.hide()?'':`<i style="width:${Math.max(0,Math.min(100,p||0)).toFixed(2)}%"></i>`}</span>`;
const pct=p=>Math.round(Math.max(0,Math.min(100,p||0)))+'%';
/* campos. O de valor (data-cash) mostra sempre os centavos; enquanto a pessoa escreve, sai o ",00" */
const campo=(t,id,v='',dica='',at='')=>`<div class="da-c"><label for="${id}">${t}</label><input class="da-in" id="${id}" autocomplete="off" value="${esc(v==null?'':v)}" placeholder="${dica}" ${at}></div>`;
const valor=(t,id,v='',at='')=>campo(t,id,v===''||v==null||!Number.isFinite(+v)?'':cru(+v),'R$ 0,00',`inputmode="decimal" data-cash ${at}`);
const cru=v=>'R$ '+v.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const lista=(t,id,l,v,at='')=>`<div class="da-c"><label for="${id}">${t}</label><span class="da-iw"><select class="da-in" id="${id}" ${at}>${l.map(([k,n])=>`<option value="${esc(k)}"${String(k)===String(v)?' selected':''}>${esc(n)}</option>`).join('')}</select>${VI('down',18)}</span></div>`;
const chave=(t,id,on)=>`<label class="da-cx da-sw">${t}<input type="checkbox" role="switch" id="${id}"${on?' checked':''}><span aria-hidden="true"></span></label>`;
/* a data: quem guarda o valor é o campo de data de verdade, por baixo; o botão mostra e abre o painel */
const br=iso=>/^\d{4}-\d{2}-\d{2}$/.test(iso||'')?iso.slice(8,10)+'/'+iso.slice(5,7)+'/'+iso.slice(0,4):'';
const data=(t,id,v='',o={})=>`<div class="da-c"><span class="da-cl" id="${o.rot||id+'L'}">${t}</span><span class="da-iw"><input type="date" class="da-dt" id="${id}" value="${esc(br(v)?v:'')}" tabindex="-1" aria-hidden="true"><button type="button" class="da-in${br(v)?'':' vazio'}" data-dt="${id}" aria-haspopup="dialog" aria-labelledby="${o.rot||id+'L'} ${id}T"${o.dica?` aria-describedby="${o.dica}"`:''}><span id="${id}T">${br(v)||'dd/mm/aaaa'}</span></button>${VI('calendar',18)}</span></div>`;
function dataMostra(i){const t=i&&$(i.id+'T');if(!t)return;const v=br(i.value);t.textContent=v||'dd/mm/aaaa';t.parentElement.classList.toggle('vazio',!v);t.parentElement.removeAttribute('aria-invalid')}
for(const k of ['input','change'])document.addEventListener(k,e=>{if(e.target.classList&&e.target.classList.contains('da-dt'))dataMostra(e.target)},true);

/* a pessoa ainda está nessa página? O que chega depois do servidor só mexe na tela se ela não saiu */
const aqui=k=>sh.classList.contains('on')&&P.key===k;
/* o que acabou de ser guardado chega na tela num setTimeout: esta volta garante que a página se refaz com o valor novo */
const assenta=()=>new Promise(r=>setTimeout(r,0));
/* o que falta: a frase junto do campo, o campo marcado e o foco nele. A marca sai quando a pessoa mexe */
function falta(id,msg,cxId){const el=id&&$(id),alvo=el&&el.classList.contains('da-dt')?el.parentElement.querySelector('.da-in'):el,m=$(cxId);hap('warn');
 if(m){m.textContent=msg;m.hidden=false;m.classList.add('late')}
 if(alvo){alvo.setAttribute('aria-invalid','true');if(m)alvo.setAttribute('aria-describedby',cxId);try{alvo.focus({preventScroll:true});alvo.scrollIntoView({block:'center',behavior:calm()?'auto':'smooth'})}catch(x){}}}
document.addEventListener('input',e=>{const i=e.target;if(!i.closest||!i.closest('.da')||!i.hasAttribute('aria-invalid'))return;const m=$(i.getAttribute('aria-describedby')||'');i.removeAttribute('aria-invalid');
 if(m&&m.classList.contains('da-e')){m.hidden=true;m.textContent='';i.removeAttribute('aria-describedby')}},true);
/* o servidor não guardou: a página fica como está, com o que a pessoa escreveu, e o botão volta */
function naoSalvou(f){const b=f&&f.querySelector('[type=submit]');if(b)b.disabled=false;falta('','Não deu pra salvar agora. Tenta de novo.',f&&f.id==='agForm'?'afErr':'dfErr')}

/* tocar num campo de valor tira o ",00", pra escrever por cima; ao sair, os centavos voltam (o VAL do web/violeta.js) */
document.addEventListener('focusin',e=>{const i=e.target;if(!i.matches||!i.matches('.da input[data-cash]'))return;
 // no quadro seguinte, com o cursor já no lugar. Veio pelo Tab, com o valor todo marcado: continua marcado
 requestAnimationFrame(()=>{if(document.activeElement!==i||!/,00$/.test(i.value))return;const a=i.selectionStart,tudo=a===0&&i.selectionEnd===i.value.length;
  i.value=/^R\$\s0,00$/.test(i.value)?'':i.value.slice(0,-3);const n=i.value.length,p=a?Math.min(a,n):n;try{i.setSelectionRange(tudo?0:p,tudo?n:p)}catch(x){}})});
document.addEventListener('focusout',e=>{const i=e.target;if(i.id==='dfPaid'&&!i.value)i.value=cru(0)});

/* ---------- o movimento ----------
   Cada bloco sobe 7 e aparece, em 420 ms, quando 5% dele está à vista; de três em três, 48 ms depois do outro. A barra cresce da
   esquerda em 700 ms. Uma vez só: voltar de um detalhe ou de outra aba não repete. Com Reduzir Movimento, já aparece pronto */
const an=(e,q,duration,delay=0)=>{if(!e||calm()||!e.animate)return null;try{return e.animate(q,{duration,delay,easing:E_VEM,fill:'backwards'})}catch(x){return null}};
const surge=(e,ms=255,y=4)=>an(e,[{opacity:.12,transform:`translateY(${y}px)`},{opacity:1,transform:'none'}],ms);
const VISTO=new Set(),AB={},OLHO={};
function chega(e,espera=0){const n='da:'+e.dataset.en;VISTO.add(n);C.entra(n,e,C.SOBE(.12),420,espera);[...e.querySelectorAll('.da-m>i')].forEach((b,i)=>V.hide()?C.ja(n+':b'+i):C.entra(n+':b'+i,b,C.ENCHE,700,espera+140))}
function olha(aba,espera=0){const r=$('v-'+aba);if(!r||!AB[aba]||calm()||!('IntersectionObserver' in window))return;const dk=document.querySelector('.vdock'),lim=dk?dk.getBoundingClientRect().top-3:innerHeight-105;let j=0;
 if(OLHO[aba])OLHO[aba].disconnect();const o=OLHO[aba]=new IntersectionObserver(l=>{let k=0;for(const x of l)if(x.isIntersecting){o.unobserve(x.target);chega(x.target,Math.min(3,k++)*48)}},{rootMargin:`0px 0px -${Math.max(0,Math.round(innerHeight-lim))}px 0px`,threshold:.05});
 for(const e of r.querySelectorAll('[data-en]')){if(VISTO.has('da:'+e.dataset.en)){chega(e);continue}const b=e.getBoundingClientRect(),v=Math.min(b.bottom,lim)-Math.max(b.top,0);if(b.height&&v>=b.height*.05)chega(e,espera+Math.min(3,j++)*48);else if(b.height)o.observe(e)}}
for(const t of ['dividas','agenda'])C.TELA[t]=espera=>{AB[t]=1;olha(t,espera)};
let OLHOP=null;
function sobe(r){if(OLHOP)OLHOP.disconnect();if(calm()||!('IntersectionObserver' in window))return;
 OLHOP=new IntersectionObserver(l=>{let k=0;for(const x of l)if(x.isIntersecting){OLHOP.unobserve(x.target);const d=Math.min(3,k++)*48;an(x.target,C.SOBE(.12),420,d);if(!V.hide())x.target.querySelectorAll('.da-m>i').forEach(b=>an(b,C.ENCHE,700,d+140))}},{root:sh,threshold:.05});
 r.querySelectorAll('[data-sobe]').forEach(e=>OLHOP.observe(e))}

/* ---------- a página ----------
   Abre com a entrada dela. Se a mesma página se refaz (guardou, trocou de opção), nada pula: a rolagem, o que está aberto, o que a
   pessoa escreveu e o foco ficam onde estavam */
function pagina(k,nome,h,reopen,o={}){const volta=P.replay,mesma=!volta&&sh.classList.contains('on')&&P.key===k,y=sh.scrollTop,a=document.activeElement,quem=mesma&&sb.contains(a)?marca(a):'',ab=mesma?[...sb.querySelectorAll('.da-d[open]')].map(e=>e.dataset.d):[],
  txt=mesma&&!o.novo?[...sb.querySelectorAll('.da-in[id]')].filter(e=>e.dataset.mexeu).map(e=>[e.id,e.value]):[];
 if(OLHOP&&!mesma)OLHOP.disconnect();
 V_page(k,nome,o.form?h:`<div class="da">${h}</div>`,{reopen,right:o.right});const r=sb.querySelector(':scope>.da');if(!r)return null;
 for(const e of r.getAnimations())e.cancel(); // no lugar da cascata das outras páginas
 for(const d of ab){const e=r.querySelector(`.da-d[data-d="${d}"]`);if(e){e._sem=1;e.open=true}}
 for(const [id,v] of txt){const e=$(id);if(e){e.value=v;e.dataset.mexeu=1}}
 if(mesma){sh.scrollTop=o.topo?0:y;foca(quem&&r.querySelector(quem))}
 else if(volta)foca(VOLTA.get(k)&&r.querySelector(VOLTA.get(k)));
 else{foca(r.querySelector('.ftitle'));sobe(r)}
 return r}
document.addEventListener('input',e=>{const i=e.target;if(i.classList&&i.classList.contains('da-in')&&i.id)i.dataset.mexeu=1},true);
/* o foco que o app leva de um lugar pro outro. O anel só aparece pra quem está no teclado */
let TEC=false;document.addEventListener('keydown',()=>{TEC=true},true);document.addEventListener('pointerdown',()=>{TEC=false},true);
function foca(e){if(e)try{e.focus({preventScroll:true,focusVisible:TEC})}catch(x){}}
/* o jeito de achar de novo um botão ou campo depois que a tela se refez */
function marca(e){if(!e||!e.getAttribute)return '';if(e.id)return '#'+CSS.escape(e.id);const l=[...e.attributes].filter(a=>a.name.startsWith('data-')&&a.name!=='data-sure').map(a=>`[${a.name}="${CSS.escape(a.value)}"]`);return l.length?e.tagName.toLowerCase()+l.join(''):''}
/* voltou de uma página, ou fechou: o foco volta pro que a pessoa tocou antes de sair */
let QUEM='';const VOLTA=new Map();
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('button');if(!t)return;if(sh.classList.contains('on')){if(sb.contains(t)&&!('vback' in t.dataset))VOLTA.set(P.key,marca(t));return}QUEM=t.closest('#v-dividas,#v-agenda')?marca(t):''},true);
new MutationObserver(()=>{if(sh.classList.contains('on')||!QUEM)return;const v=$('v-'+document.body.dataset.tab),a=document.activeElement,e=v&&v.querySelector(QUEM);QUEM='';if(a&&a!==document.body&&!sh.contains(a))return;foca(e)}).observe(sh,{attributes:true,attributeFilter:['class']});
/* a dobra: o conteúdo aparece em 260 ms; quem reabre sozinha não se mexe */
document.addEventListener('toggle',e=>{const d=e.target;if(!d.classList||!d.classList.contains('da-d'))return;if(d._sem){d._sem=0;return}hap('sel');if(d.open)surge(d.lastElementChild,260)},true);

/* ================= DÍVIDAS ================= */
const VD={ord:0,id:null};try{VD.ord=+localStorage.getItem('vio-dord')?1:0}catch(x){}
const fal=d=>remOf(d),tot=d=>+d.total||0,pago=d=>Math.min(Math.max(0,+d.paid||0),tot(d)),soma=(l,f)=>l.reduce((a,d)=>a+f(d),0),quantas=n=>n===1?'1 dívida':n+' dívidas';
const vence=d=>{const x=dueOf(d);return x?{on:x.on,late:x.on<TODAY,hoje:x.on===TODAY,t:dueLabel(x.on)}:null};
/* a ordem: o mais perigoso junta o juro e o tamanho; o mais perto de cair é o que mais já andou */
function fila(){const risco=d=>(mFuria(d)+1)*(mForma(d)+1),andou=d=>tot(d)?pago(d)/tot(d):0;
 return (S.debts||[]).filter(d=>d.status!=='quitada'&&fal(d)>0).sort(VD.ord?(a,b)=>andou(b)-andou(a)||fal(a)-fal(b):(a,b)=>risco(b)-risco(a)||fal(b)-fal(a))}
const daVez=l=>l.find(d=>d.id===VD.id)||l[0]||null;
function palco(l,d){const a=mArt(d),r=fal(d),t=tot(d),j=mJuros(d),v=vence(d),pg=pago(d),n=l.length,i=l.indexOf(d),resta=t?r/t*100:100;
 return abas('Ordem das dívidas',[['data-vdord="0"','Mais perigoso'],['data-vdord="1"','Mais perto de cair']],VD.ord)
 +`<div class="da-rail" id="vStage">${n>1?B('data-vdnav="-1"',VI('back',22),'vr','Nó anterior'):''}<button type="button" class="vmon" data-fu="${mFuria(d)}" data-debt="${esc(d.id)}" aria-label="${esc('Abrir '+d.name)}"><span class="fr"><img src="${a.src}" alt="" draggable="false"></span></button>${n>1?B('data-vdnav="1"',VI('next',22),'vr','Próximo nó'):''}</div>`
 +(n<2?'<div class="da-pts"></div>':n>14?`<p class="da-pts n">${i+1} de ${n}</p>`:`<div class="da-pts" role="img" aria-label="${i+1} de ${n}">${l.map(x=>`<i${x===d?' class="on"':''}></i>`).join('')}</div>`)
 +`<button type="button" class="da-cx f p da-no" data-debt="${esc(d.id)}"><span class="da-r a"><span class="nm">${esc(a.nome)} <small>${esc(MFORMA[mForma(d)])}</small></span>${VI('upRight',24)}</span>
 <span class="da-r b"><span class="da-t">${esc(d.name)}</span><b>${grana(r)}</b></span>${barra(resta,`Falta ${pct(resta)} do total`)}
 <span class="da-r c"><span>${j!=null&&j>0?(V.hide()?oculto():mPct(j)+' a.m.'):'Faltam '+grana(r)}</span>${v?`<span class="${v.late?'late':v.hoje?'lav':''}">${esc(v.t)}</span>`:''}</span>
 <span class="da-r d">${pChip(d)}${pg>0?`<small>Já pago ${grana(pg)} de ${grana(t)}</small>`:''}</span></button>`}
function dividas(){const box=$('vDebts');if(!box)return;const ds=S.debts||[];
 if(!S.loaded.debts){setH(box,'<div class="da-r de"><span>Total em aberto</span></div><span class="vsk da-sk v"></span><span class="vsk da-sk s"></span><span class="vsk da-sk g"></span><span class="vsk da-sk k"></span>');return}
 if(!$('vPalco')){box.innerHTML='<section id="vDtot" data-en="total"></section><section id="vPalco" data-en="palco"></section><p class="vh" id="vNoA" aria-live="polite"></p><div id="vDes"></div>';box._vh=null}
 const ab=ds.filter(d=>d.status!=='quitada'),ok=ds.filter(d=>d.status==='quitada'),l=fila(),d=daVez(l),T=soma(ds,tot),G=soma(ds,pago),R=soma(ab,fal);if(d)VD.id=d.id;
 const topo=(n,v)=>`<div class="da-r de"><span>Total em aberto</span><span>${n}</span></div>${money(v,{k:'dtotal'})}`,tit=$('vDtot'),pal=$('vPalco'),des=$('vDes');let mudou=false;
 pal.hidden=!d;
 if(!ds.length)mudou=setH(tit,topo('Nenhuma dívida',0)+`<div class="da-zero"><img src="/monstros/original/no.webp" alt="" draggable="false"><h2>Cada dívida vira um nó</h2><p class="da-p">Quanto maior a dívida, mais embolado o nó. Cadastre a primeira e veja ele aparecer aqui.</p>${bot('data-act="debt"','Cadastrar dívida')}</div>`);
 else if(!ab.length)mudou=setH(tit,cx(`<img class="da-cara" src="/dito/m/14-orgulho.webp" alt="" draggable="false"><h2>Nenhuma dívida em aberto.</h2><p class="da-p">Bom demais.</p>${barra(100,'Tudo pago','ok')}<div class="da-r de"><span>Total em aberto</span><span>0 dívidas</span></div>${money(0)}<span class="da-s">${grana(G)} pagos de ${grana(T)}</span>`,'f da-livre'));
 else mudou=setH(tit,topo(quantas(ab.length),R)+`<span class="da-s">${grana(G)} pagos de ${grana(T)}</span>`+(d?'':`<p class="da-p">Tudo em dia por aqui: nenhum nó pra mostrar agora.</p>`));
 if(d&&setH(pal,palco(l,d))){mudou=true;perto(l,d)}
 const dorme=ab.filter(x=>!l.includes(x)),li=(x,ic,s,v,c)=>linha(`data-debt="${esc(x.id)}"`,ic,esc(x.name),s,{v:v==null?'':grana(v),c});
 if(setH(des,(dorme.length?titulo('Em dia')+cx(dorme.map(x=>li(x,'knot','Em dia · '+esc(mArt(x).nome))).join(''),'','dia'):'')+(ok.length?titulo('Desatadas')+cx(ok.map(x=>li(x,'checkBadge','Quitada',tot(x),'g')).join(''),'','desatadas'):'')))mudou=true;
 V.V.roll(box);if(mudou&&AB.dividas)setTimeout(()=>olha('dividas'),0)}
/* os vizinhos já vêm baixados: trocar de nó não pisca */
function perto(l,d){const i=l.indexOf(d),n=l.length;if(n>1)for(const k of [1,n-1]){const m=new Image();m.src=mArt(l[(i+k)%n]).src}}
/* troca de nó: ele entra 31 pontos do lado escolhido e passa 1,2 do lugar antes de parar; o resumo vem 40 ms depois. Tudo (figura,
   posição, nome, valor, juros e prioridade) muda junto; outro toque no meio recomeça daqui, sem fila */
function troca(dir){const st=$('vPalco'),a=document.activeElement,quem=st.contains(a)?marca(a):'';hap('sel');dividas();const l=fila(),d=daVez(l);if(d)$('vNoA').textContent=`${d.name}, ${l.indexOf(d)+1} de ${l.length}`+(V.hide()?'':`. Faltam ${cash(fal(d))}`);
 const im=st.querySelector('.vmon .fr'),no=st.querySelector('.da-no');foca(quem&&(st.querySelector(quem)||(a.classList.contains('vmon')?st.querySelector('.vmon'):no)));
 an(im,[{transform:`translateX(${dir*31}px) scale(.95)`,opacity:.25},{transform:`translateX(${-dir*1.2}px) scale(1)`,opacity:1,offset:.78},{transform:'none',opacity:1}],445);
 an(no,C.SOBE(.12),420,40);if(!V.hide())an(no&&no.querySelector('.da-m>i'),C.ENCHE,700,140);C.ja('da:palco');C.ja('da:palco:b0')}
function anda(passo){const l=fila();if(l.length<2)return;VD.id=l[(Math.max(0,l.findIndex(d=>d.id===VD.id))+passo+l.length)%l.length].id;troca(passo)}
/* o gesto: a figura acompanha o dedo; a partir de 44 pontos pro lado, troca. Pra cima e pra baixo, a tela rola como sempre */
{const dv=$('v-dividas');let W=null,fim=0;const fr=()=>dv.querySelector('#vStage .fr');
 const solta=e=>{if(!W||e.pointerId!==W.id)return;const w=W,dx=e.clientX-w.x,dy=e.clientY-w.y;W=null;if(!w.on)return;fim=performance.now();
  if(e.type==='pointerup'&&w.n>1&&Math.abs(dx)>=44&&Math.abs(dy)<46){anda(dx<0?1:-1);return}
  const f=fr(),de=f&&f.style.transform;if(!f)return;f.style.transform='';if(de)an(f,[{transform:de},{transform:'none'}],360)};
 dv.addEventListener('pointerdown',e=>{if(!e.target.closest('#vStage')||e.pointerType==='mouse'&&e.button)return;W={id:e.pointerId,x:e.clientX,y:e.clientY,on:false,n:fila().length}});
 dv.addEventListener('pointermove',e=>{if(!W||e.pointerId!==W.id)return;const dx=e.clientX-W.x,dy=e.clientY-W.y;if(!W.on){if(Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)){W=null;return}if(Math.abs(dx)<8)return;W.on=true}
  const f=fr();if(f&&!calm())f.style.transform=`translateX(${(W.n>1?dx:dx*.3).toFixed(1)}px)`});
 dv.addEventListener('pointerup',solta);dv.addEventListener('pointercancel',solta);
 dv.addEventListener('click',e=>{if(performance.now()-fim<330&&e.target.closest('#vStage')){e.preventDefault();e.stopImmediatePropagation()}},true);
 dv.addEventListener('keydown',e=>{if(!/^Arrow(Left|Right)$/.test(e.key)||!e.target.closest('#vStage,.da-no'))return;e.preventDefault();anda(e.key==='ArrowRight'?1:-1)})}

/* ---------- a página da dívida (06-03 a 06-08) ---------- */
/* fúria: o vermelho é só de quem está em chamas; o verde, de quem está calmo */
/* o valor grande é o que falta e, depois de quitada, o total pago. São duas contas: por isso o número não corre de uma pra outra */
const FURIA=['lav','m','lav','ouro','late'];
function ficha(d,ev){const ok=d.status==='quitada',t=tot(d),r=fal(d),pg=ok?t:pago(d),v=ok?null:vence(d),a=mArt(d,ev?ev.fo:null),fo=ev?ev.fo:mForma(d),fu=ev?ev.fu:mFuria(d),caiu=ev&&ev.ev==='derrotado',fam=mFam(d);
 let c=null;try{c=ok?null:dvComo(d)}catch(x){console.warn('como está sendo paga',x)}
 const pagaJa=!!(c&&/data-vpg/.test(c.at)),p=!ok&&dvForma(d)==='parcelas'?dvParc(d):null,m=!ok&&dvForma(d)==='mensal'?dvMes(d):null,hist=[...(d.payments||[])].reverse();
 const prazo=ok?'—':m&&m.prazo?'Até '+dvDiaMes(m.ate):m?grana(m.v)+' por mês'+(m.vAt?', em degraus':''):p?`${p.n}x de ${grana(p.v)}`:dvForma(d)==='acordo'?'Acordo':'O Dito decide';
 const reg=`<form class="da-dois reg" id="payForm" novalidate><input class="da-in" id="payIn" inputmode="decimal" enterkeyhint="done" autocomplete="off" placeholder="Quanto pagou" aria-label="Quanto pagou" data-cash><button type="submit" class="da-b" data-pay="${esc(d.id)}">Registrar</button></form><p class="da-e" id="payErr" role="alert" hidden></p>`;
 return (ev?`<div class="da-golpe"><img src="${a.src}" alt="" draggable="false"><div class="da-som" role="status">${caiu?'Derrotado!':money(-ev.v)}</div></div>`:'')
 +par(`<span>${ok?'Quitada':v&&v.late?'Atrasada':'Em aberto'}</span>`,ok?`<span class="vchip ok">${VI('checkBadge',15)}Desatada</span>`:v?`<span class="vchip${v.late?' c':v.hoje?' k':''}">${esc(v.t)}</span>`:pChip(d),'da-st')
 +`<h1 class="ftitle nome" tabindex="-1">${esc(d.name)}</h1>${money(ok?t:r,{k:(ok?'quit':'debt')+d.id})}${barra(t?pg/t*100:0,`Já pago ${pct(t?pg/t*100:0)} do total`,ok?'ok':'')}`
 +par(`<span class="da-s">Já pago ${grana(pg)} de ${grana(t)}</span>`,v?pChip(d):'')
 +(ok&&!ev?'':cx(`${ev?'':`<img src="${a.src}" alt="" draggable="false">`}<div class="da-g"><h2 class="h3">${esc(a.nome)}</h2><span class="da-s">${esc(MFORMA[fo])} · <span class="${FURIA[fu]}">${MFURIA[fu][0]}</span></span>${a.hist?`<p class="da-p">${esc(a.hist)}</p>`:''}${!d.familia&&!ok?`<button type="button" class="da-lk" data-edit="${esc(d.id)}">É ${esc(fam[1].toLowerCase())}?</button>`:''}</div>`,'da-bio','sobe'))
 +(c?cx(`<div class="da-ld">${ico(c.ic)}<div><h2 class="h3">${c.t}</h2><span class="da-s">${c.s}</span>${c.w?`<span class="da-s ouro">${c.w}</span>`:''}</div></div>${c.conta&&c.conta.length?dobra('De onde vem essa conta',c.conta.map(l=>`<p class="da-p">${esc(l)}</p>`).join(''),'fina dvcomo-d','conta'):''}${bot(c.at,esc(c.cta),'mt')}`,'f p gap dvcomo','sobe')
  :!ok&&dvForma(d)==='acordo'?cx(linha('data-ir="agenda"','checkBadge','Acordo fechado','Os pagamentos já estão na agenda',{c:'g'}),'f gap','sobe'):'')
 +(ev||typeof PIXDIV==='undefined'?'':PIXDIV.cartao(d))
 +(ok||!window.NEGOCIAR?'':NEGOCIAR.convite(d))
 +(ok?'':pagaJa||ev?dobra('Registrar um pagamento',reg,'da-cx','pagar','sobe'):cx(`<h2 class="h3">Registrar um pagamento</h2>${reg}`,'p mt','sobe'))
 +cx([['Total',grana(t)],['Já pago',grana(pg)],['Prazo',prazo],...(ok?[['Prioridade',esc(pNome(d))]]:[])].map(([n,x])=>par(`<span>${n}</span>`,`<b>${x}</b>`)).join(''),'da-fx mt','sobe')
 +(d.note?cx(`<h2 class="h3">Notas</h2><p class="da-p nota">${esc(d.note)}</p>`,'p mt','sobe'):'')
 +cx(`<h2 class="h3">Histórico de pagamentos</h2>${hist.length?`<div class="da-fx">${hist.slice(0,8).map(x=>par(`<span>${esc(dShort(x.at))}</span>`,`<b>${grana(+x.v||0)}</b>`)).join('')}</div>`:'<p class="da-p">Nenhum pagamento registrado</p>'}`,'p mt','sobe')}
let ANTES=0; // quanto já estava pago antes do último registro: a barra cresce de onde estava
debtView=function(id){const d=(S.debts||[]).find(x=>x.id===id);if(!d)return;const k='debt:'+id,volta=P.replay,b=WEBX.bossEv,ev=!volta&&b&&b.id===id&&Date.now()-b.at<9000?b:null,mesma=!volta&&sh.classList.contains('on')&&P.key===k;WEBX.bossEv=null;
 const r=pagina(k,'Detalhes da dívida',ficha(d,ev),()=>debtView(id),{right:B(`data-edit="${esc(id)}"`,'Editar','da-lk'),topo:!!ev,novo:!!ev});if(!r)return;
 V.V.roll(r);const i=r.querySelector(':scope>.da-m>i'),t=tot(d),pg=d.status==='quitada'?t:pago(d);if(mesma&&i&&ANTES&&pg>ANTES&&!V.hide())an(i,[{transform:`scaleX(${ANTES/pg})`},{transform:'none'}],700);ANTES=0;
 if(ev){foca(r.querySelector('.ftitle'));cena(r.querySelector('.da-golpe'),ev.ev==='derrotado')}};
/* a cena: o nó sente o pagamento (480 ms) ou, quando a dívida acaba, encolhe e some (570 ms). O troféu e o Dito esperam por ela */
function cena(g,caiu){if(!g)return;if(V.segura)V.segura(caiu?2100:1100);hap(caiu?'forte':'leve');const im=g.querySelector('img');
 if(calm()){if(caiu)im.style.opacity='.15';return}
 if(caiu)try{im.animate([{transform:'none',opacity:1},{transform:'scale(.76) translateY(15px)',opacity:.15}],{duration:570,easing:E_VEM,fill:'forwards'})}catch(x){}
 else try{im.animate([{transform:'none'},{transform:'scale(1.06,.91) translateY(4px)',offset:.25},{transform:'scale(.975,1.03)',offset:.58},{transform:'none'}],{duration:480,easing:'ease-in-out'})}catch(x){}
 an(g.querySelector('.da-som'),[{opacity:.12,transform:'translateY(14px)'},{opacity:1,transform:'none'}],440,120)}
/* "Valeu, Dito": a página de baixo passa a ser a da dívida quitada, sem a cena */
function quitada(id){if(!sh.classList.contains('on')||!/^(debt|pagar):/.test(P.key||''))return;WEBX.bossEv=null;const k='debt:'+id;if(!P.stack.some(e=>e.key===k))P.key=k;debtView(id);sh.scrollTop=0}
/* registrar o que já pagou: um toque só, e a cena só acontece com o pagamento guardado */
let REG=false;
async function registra(t){const id=t.dataset.pay,d=(S.debts||[]).find(x=>x.id===id),i=$('payIn');if(!d||!i||REG)return;const v=num(i.value);if(!(v>0)){falta('payIn','Diga quanto você pagou.','payErr');return}
 REG=true;t.disabled=true;ANTES=pago(d);WEBX.naTela=true;let ok=false;try{ok=await payDebt(id,v);await assenta()}catch(x){console.warn('pagamento',x)}finally{REG=false;WEBX.naTela=false}
 if(!ok){t.disabled=false;falta('','Não deu pra registrar agora. Tenta de novo.','payErr');return}
 if(!aqui('debt:'+id)){ANTES=0;toast('Pagamento registrado');return}
 if(document.activeElement===i)i.blur();delete i.dataset.mexeu;debtView(id)}

/* ---------- cadastrar e editar (06-04 e 06-05) ---------- */
debtEdit=function(id){const d=id?(S.debts||[]).find(x=>x.id===id):null;if(id&&!d)return;const fam=d?d.familia||mGuess(d):'';
 const h=`<form id="debtForm" class="da" data-id="${esc(id||'')}" novalidate><h1 class="ftitle" tabindex="-1">${d?esc(d.name):'O que você deve?'}</h1><p class="da-p">${d?'Confira os dados antes de salvar.':'Conta, cartão, empréstimo ou alguém. Cada uma vira um nó.'}</p>
 ${campo('Nome','dfName',d?d.name:'','Pra quem','maxlength="80"')}<p class="da-e" id="dfNameE" role="alert" hidden></p>
 <div class="da-2">${valor('Valor total','dfTotal',d&&tot(d)?tot(d):'')}${valor('Já pago','dfPaid',d?+d.paid||0:0)}</div><p class="da-e" id="dfTotalE" role="alert" hidden></p>
 ${lista('Tipo','dfFam',[['','Escolher'],...MFAM.map(f=>[f[0],f[1]])],fam,`data-auto="${d&&d.familia?'':'1'}"`)}
 <section class="da-gp"><h2 class="h3">Como vai pagar</h2>${dvPagar(d)}${typeof PIXDIV==='undefined'?'':PIXDIV.campo(d)}</section>
 <section class="da-gp"><h2 class="h3">Juros e prioridade</h2>${campo('Juros ao mês','dfJur',d&&d.juros!=null&&d.juros!==''?String(d.juros).replace('.',','):'','não sei','inputmode="decimal"')}<p class="da-s">O tipo escolhe o monstro. Os juros deixam ele mais bravo. Se não souber, uso a média do Banco Central pra esse tipo.</p>${dvPrio(d)}</section>
 ${dobra('Chave Pix ou código do boleto · Notas',campo('Chave Pix ou código do boleto','dfPix',d&&d.pix||'','Opcional: pra copiar na hora de pagar','autocapitalize="off" spellcheck="false" maxlength="200"')+`<div class="da-c"><label for="dfNote">Notas</label><textarea class="da-in" id="dfNote" rows="3" placeholder="Notas">${esc(d&&d.note||'')}</textarea></div>`,'da-cx gap','mais')}
 <p class="da-e" id="dfErr" role="alert" hidden></p><button type="submit" class="da-b gap">Salvar</button>${d?'<button type="button" class="da-b d" id="dfDel">Excluir dívida</button>':''}</form>`;
 if(!pagina('debtedit:'+(id||'new'),d?'Editar dívida':'Nova dívida',h,()=>debtEdit(id),{form:true}))return;dvLiga();
 // o nome sugere o tipo, até a pessoa escolher um
 const n=$('dfName'),f=$('dfFam');n.addEventListener('input',()=>{if(f.dataset.auto==='1')f.value=n.value.trim()?mGuess({name:n.value}):''});f.addEventListener('change',()=>{f.dataset.auto=''})};
/* o valor é conferido no web/divida.js; aqui, o nome. Conferiu tudo: o botão trava até o servidor responder, pra não salvar duas vezes */
document.addEventListener('submit',e=>{const f=e.target;if(f.id==='payForm'){e.preventDefault();return}
 const [i,m]=f.id==='debtForm'?['dfName','Diga de quem é essa dívida.']:f.id==='agForm'?['afTitle','Diga o que é.']:[];if(!i)return;const er=$(f.id==='agForm'?'afErr':'dfErr');if(er)er.hidden=true;
 if(!$(i).value.trim()){e.preventDefault();e.stopImmediatePropagation();WEBX.debtExtra=null;falta(i,m,i+'E');return}
 const b=f.querySelector('[type=submit]');if(b)b.disabled=true},true);

/* ================= A DATA =================
   "Escolher data" abre num painel embaixo da tela, com o mesmo calendário da Agenda; "Limpar data" tira. Fechou, o foco volta pro campo */
const doMes=(y,m)=>({d0:(new Date(y,m,1).getDay()+6)%7,n:new Date(y,m+1,0).getDate()}),DS=['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'];
const nomeMes=(y,m)=>`${MESL[m]} <small>${y}</small>`,topoMes=(y,m,at)=>`<h2 aria-live="polite">${nomeMes(y,m)}</h2><div class="da-mv">${B(`${at}="-1"`,VI('back',22),'vr','Mês anterior')}${B(`${at}="1"`,VI('next',22),'vr','Próximo mês')}</div>`;
const isoDe=(y,m,n)=>y+'-'+pad(m+1)+'-'+pad(n);
let DT=null,PN=null;
function diasData(){const {y,m,v}=DT,{d0,n}=doMes(y,m);let h=DS.map(d=>`<small>${d}</small>`).join('')+'<i></i>'.repeat(d0);
 for(let i=1;i<=n;i++){const d=isoDe(y,m,i);h+=`<button type="button" data-dtd="${d}" class="${d===TODAY?'now':''}" aria-pressed="${d===v}" aria-label="${i} de ${MES[m]} de ${y}${d===TODAY?', hoje':''}">${i}</button>`}
 return h}
function abreData(id,de){const i=$(id);if(!i)return;const v=br(i.value)?i.value:'',b=pd(v||TODAY);
 if(!PN){PN=document.createElement('dialog');PN.className='da da-pn';PN.setAttribute('aria-labelledby','dtT');document.body.appendChild(PN);
  if(typeof PN.showModal!=='function'){PN.remove();PN=null;try{i.showPicker()}catch(x){}return}
  PN.addEventListener('cancel',e=>{e.preventDefault();fechaData()});PN.addEventListener('keydown',e=>{if(e.key==='Escape')e.stopPropagation()});
  PN.addEventListener('click',e=>{const t=e.target.closest('button');if(!t){const r=PN.getBoundingClientRect();if(e.target===PN&&(e.clientY<r.top||e.clientX<r.left||e.clientX>r.right))fechaData();return}e.stopPropagation();
   if(t.dataset.dtm){let m=DT.m+ +t.dataset.dtm,y=DT.y;if(m<0){m=11;y--}if(m>11){m=0;y++}Object.assign(DT,{y,m});hap('sel');PN.querySelector('.da-mes h2').innerHTML=nomeMes(y,m);const g=PN.querySelector('.da-cal');g.innerHTML=diasData();surge(g,255);return}
   if('dtd' in t.dataset||'dtl' in t.dataset)poeData(t.dataset.dtd||'');else if(!('dtx' in t.dataset))return;fechaData()})}
 if(PN.open)return;DT={id,de,v,y:b.getFullYear(),m:b.getMonth()};
 PN.innerHTML=`<div class="da-r"><h2 id="dtT">Escolher data</h2>${B('data-dtx',VI('close',22),'vr','Fechar')}</div><div id="dtC"><div class="da-r da-mes">${topoMes(DT.y,DT.m,'data-dtm')}</div><div class="da-cal">${diasData()}</div></div><button type="button" class="da-lk cheio mt" data-dtl>Limpar data</button>`;
 PN.showModal();hap('leve');foca(PN.querySelector('[aria-pressed=true]')||PN.querySelector('.now')||PN.querySelector('[data-dtd]'));surge(PN,250,14)}
function poeData(v){const i=$(DT.id);if(!i)return;hap('sel');i.value=v;for(const k of ['input','change'])i.dispatchEvent(new Event(k,{bubbles:true}))}
function fechaData(){if(!PN||!PN.open||PN._sai)return;const de=DT&&DT.de,fim=()=>{PN._sai=0;PN.getAnimations().forEach(a=>a.cancel());PN.close();if(de&&de.isConnected)foca(de)};
 if(calm()){fim();return}PN._sai=1;try{PN.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(14px)'}],{duration:150,easing:'ease-out',fill:'forwards'}).finished.then(fim,fim)}catch(x){fim()}}

/* ================= AGENDA =================
   Uma agenda só: o que a pessoa marcou, as contas do banco e os pagamentos que saem das dívidas (itemsBetween junta os três) */
let SEMANA=false;
/* a linha de um compromisso. dia: é o cartão do dia escolhido, com o apoio inteiro; nos próximos, só quando é */
function item(x,dia){const pg=x.kind!=='receber',d=x.debt?S.debts.find(y=>y.id===x.debt):S.debts.find(y=>y.status!=='quitada'&&String(y.name).toLowerCase()===String(x.title).toLowerCase()),n=Math.round((pd(x.on)-pd(TODAY))/864e5);
 const late=n<0&&!x.done&&!x.plano,ic=x.done?'checkBadge':!pg?'downLeft':x.bill?'card':d?'knot':/luz|energia|agua|internet|celular|telefone|gas/i.test(x.title)?'bolt':/aluguel|condom/i.test(x.title)?'home':'calendar';
 const quando=late?'Atrasada · '+dayLong(x.on):x.plano&&!x.done&&dia?'Até '+dayLong(x.on):n===0?(pg&&!x.done?'Vence hoje':'Hoje'):n===1?'Amanhã':dayLong(x.on);
 // pagamento de dívida abre a página do pagamento; a fatura, a da conta
 const at=x.pg==='cartao'?'data-vpage="parcelas"':x.pg?`data-vpg="${esc(x.debt)}" data-on="${esc(x.on)}"${x.done?` data-pago="${esc(x.id)}"`:''}`:x.id&&x.id!=='_bill'?`data-ag="${esc(x.id)}" data-on="${esc(x.on)}"`:'data-vpage="saldo"';
 return linha(at,ic,esc(x.title),`<span class="${late?'late':''}">${esc(quando)}</span>${dia&&x.sub?' · '+esc(x.sub):''}${x.pix&&!x.done?' · <b class="m">vi o Pix</b>':''}${x.done?' · <b class="m">feito</b>':''}`,{c:x.done||!pg?'g':late?'c':'',v:(pg?'':'<span aria-hidden="true">+</span>')+grana(+x.amount||0),vc:pg?'':'m'})}
function agenda(){const {y,m,sel}=S.cal,{d0,n}=doMes(y,m),its=itemsBetween(new Date(y,m,1),new Date(y,m,n)),lendo=!S.loaded.agenda||!S.loaded.debts,sai=soma(its.filter(x=>x.kind!=='receber'),x=>+x.amount||0),ent=soma(its.filter(x=>x.kind==='receber'),x=>+x.amount||0);
 /* as setas e os dias ficam no lugar de uma vez pra outra: quem usa leitor de tela não perde onde estava */
 const mes=$('vMonth');if(!mes.firstChild)mes.innerHTML=topoMes(y,m,'data-vmo');setH(mes.firstChild,nomeMes(y,m));
 const conta=(c,ic,t,v)=>`<div><span class="${c}">${VI(ic,17)}${t}</span>${lendo?'<span class="vsk da-sk t"></span>':money(v)}</div>`;
 setH($('vStats'),conta('lav','upRight','A pagar',sai)+conta('m','downLeft','Entradas',ent));
 const s=pd(sel),nesse=s.getFullYear()===y&&s.getMonth()===m,ini=SEMANA?1+Math.floor(((nesse?s.getDate():1)-1+d0)/7)*7-d0:1-d0,fim=SEMANA?ini+6:n;let h=DS.map(d=>`<small>${d}</small>`).join('');
 for(let i=ini;i<=fim;i++){if(i<1||i>n){h+='<i></i>';continue}const ds=isoDe(y,m,i),di=its.filter(x=>x.on===ds),pg=di.filter(x=>x.kind!=='receber'),rec=di.some(x=>x.kind==='receber'),late=pg.some(x=>!x.done&&!x.plano&&ds<TODAY);
  h+=`<button type="button" class="${ds===TODAY?'now ':''}${ds<TODAY?'past':''}" data-day="${ds}" aria-label="${i} de ${MES[m]}${ds===TODAY?', hoje':''}${pg.length?(late?', conta atrasada':', conta a pagar'):''}${rec?', entrada':''}">${i}${pg.length||rec?`<span>${pg.length?`<i class="${late?'late':''}"></i>`:''}${rec?'<i class="m"></i>':''}</span>`:''}</button>`}
 const cal=$('vCal');setH(cal,h);for(const b of cal.querySelectorAll('[data-day]'))b.setAttribute('aria-pressed',String(b.dataset.day===sel));const w=$('vWeek');if(setH(w,VI('down',18)+(SEMANA?'Ver o mês':'Ver a semana')))w.setAttribute('aria-expanded',String(!SEMANA));
 setH($('vDayHead'),`<h2>${esc(dayLong(sel))}</h2>${sel===TODAY?'<span class="dim">Hoje</span>':'<button type="button" class="da-lk" data-vtoday>Hoje</button>'}`);
 /* dia livre num mês com contas, ou um mês inteiro sem nada: a segunda linha diz qual é */
 const dia=its.filter(x=>x.on===sel);setH($('vDay'),lendo?'<span class="vsk da-sk l"></span>':dia.length?dia.map(x=>item(x,true)).join(''):linha(`data-vagnew="${esc(sel)}"`,'calendar','Dia livre',its.length?'Adicionar à agenda':`Nada marcado em ${MES[m]} · Adicionar à agenda`));
 /* até quatro, em ordem, depois do dia escolhido e de hoje em diante: não repete o dia aberto nem volta pro mês que passou */
 const de=sel>TODAY?dvDias(sel,1):TODAY,ate=new Date(pd(de));ate.setDate(ate.getDate()+45);const prox=lendo?[]:itemsBetween(pd(de),ate).filter(x=>!x.done&&x.on!==sel&&x.on>=de).slice(0,4);
 $('vProx').hidden=!lendo&&!prox.length;setH($('vNext'),lendo?'<span class="vsk da-sk l"></span><span class="vsk da-sk l"></span>':prox.map(x=>item(x)).join(''));if(AB.agenda)olha('agenda')}
function escolhe(d){const e=pd(d);Object.assign(S.cal,{y:e.getFullYear(),m:e.getMonth(),sel:d});agenda()}
/* o dia marcado dá um pulo curto, e a lista dele aparece no lugar */
function mostraDia(){if(calm())return;const b=$('vCal').querySelector('[aria-pressed=true]');if(b)try{b.animate([{transform:'scale(.9)'},{transform:'scale(1.03)',offset:.7},{transform:'none'}],{duration:260,easing:E_VEM})}catch(x){}surge($('vDia'),255);surge($('vProx'),255)}
/* semana ou mês: a grade aparece no lugar, e o que está embaixo termina de chegar pelos últimos 10 pontos. O dia continua o mesmo */
function semana(){const de=$('vDia').getBoundingClientRect().top;SEMANA=!SEMANA;hap('sel');agenda();const y=Math.sign(de-$('vDia').getBoundingClientRect().top)*10;surge($('vCal'),285);if(y)for(const id of ['vDia','vProx'])an($(id),[{transform:`translateY(${y}px)`},{transform:'none'}],340)}

/* ---------- um compromisso (05-05 e 05-06) ---------- */
agSheet=function(id,on){const a=id?(S.agenda||[]).find(x=>x.id===id):null;if(id&&!a)return;const dia=on||S.cal.sel,o=a||{title:'',kind:'pagar',date:dia,recurring:'none'},todo=o.recurring==='monthly',feito=(o.doneDates||[]).includes(dia)||!todo&&!!o.done,rec=o.kind==='receber';
 const h=`<form id="agForm" class="da" data-id="${esc(id||'')}" data-on="${esc(dia)}" novalidate><h1 class="ftitle" tabindex="-1">${a?'Compromisso':'O que vem por aí?'}</h1>
 ${campo('O que é','afTitle',o.title,'ex.: Cartão de crédito','maxlength="120"')}<p class="da-e" id="afTitleE" role="alert" hidden></p>${valor('Valor','afAmt',a?+o.amount||0:'')}
 <div class="da-c"><span class="da-cl">Tipo</span><div class="da-sg" id="afKind" data-v="${rec?'receber':'pagar'}" role="group" aria-label="Tipo"><button type="button" data-k="pagar" aria-pressed="${!rec}">Pagar</button><button type="button" data-k="receber" aria-pressed="${rec}">Receber</button></div></div>
 ${data('Data','afDate',o.date||dia)}${chave('Repete todo mês','afRec',todo)}${data('Até','afUntil',o.until||'')}${a?chave(todo?'Feito em '+esc(dShort(dia)):'Feito','afDone',feito):''}
 <p class="da-e" id="afErr" role="alert" hidden></p><button type="submit" class="da-b gap">Salvar</button>${a?'<button type="button" class="da-b d" id="afDel">Excluir</button>':''}</form>`;
 pagina('ag:'+(id||'new'),a?'Compromisso':'Novo compromisso',h,()=>agSheet(id,on),{form:true})};

/* ---------- um pagamento (05-07 a 05-12) ---------- */
const quandoVence=x=>{if(x.plano)return 'Até '+dayLong(x.on);const n=Math.round((pd(x.on)-pd(TODAY))/864e5);return n===0?'Vence hoje':n===1?'Vence amanhã':n===-1?'Venceu ontem':n<0?`Venceu há ${-n} dias`:'Vence '+dayLong(x.on)};
/* o que acontece com a dívida depois dele: a linha do meio */
function depois(d,x){if(x.pg==='parc'){const p=dvParc(d);return !p?'':linha('','calendar',p.n>1?`Depois desta, faltam ${p.n-1}`:'É a última parcela',p.n>1?'A última em '+dvMesNome(p.fim):'Depois dela, essa dívida acaba')}
 let ag=null;try{ag=PLANO.agora()}catch(e){}
 if(x.pg==='mes'){const p=dvMes(d),a=p&&ag&&ag.ap.find(z=>z.x.id===d.id);return !p?'':linha('','calendar',p.prazo?`Pra quitar até ${dvDiaMes(p.ate)}`:`Quita em ${dvMesNome(p.fim)}`,`${p.n>1?`${p.n} pagamentos de ${grana(p.v)}, o último em ${dvMesNome(p.fim)}`:'É o último pagamento'}${a?` · não cabe no que sobra: faltam ${grana(a.falta)} por mês`:''}`)}
 const ct=ag?PLANO.cent(()=>ag.txt(d.id)):'',fim=ag&&ag.fim[d.id];return linha('','sparkle','Do plano deste mês',`Pela prioridade (${esc(pNome(d).toLowerCase())}) e pelos juros${ct?' · '+esc(ct):''}${fim?' · ela acaba em '+dvMesNome(fim):''}`)}
PG.pagar=function(id,on){const {d,x}=dvAchar(id,on);if(!d||!x){toast('Esse pagamento saiu da agenda');return}if(x.done){PG.pago(id,x.id);return}
 const naF=!!x.naFatura,late=!x.plano&&!naF&&x.on<TODAY,edita=!naF&&x.pg!=='parc',at=`${esc(id)}|${esc(on)}`;
 const pix=x.pix&&!naF?cx(`<div class="da-ld">${ico('bank','g')}<div><h2 class="h3">Vi um Pix de ${grana(x.pix.v)} em ${dayLong(x.pix.on)}</h2><p class="da-p">${esc(x.pix.nome||'Pix')}. Foi esse pagamento?</p></div></div><div class="da-dois">${bot(`data-dvfoi="${at}"`,VI('check',20)+'Foi sim')}${bot(`data-dvnao="${esc(id)}|${esc(x.pix.id)}"`,'Não foi','s')}</div>`,'f p gap da-pix','sobe'):'';
 const copia=linha('data-dvcopy="v" data-v="'+esc(String(dvR2(x.amount)))+'"','doc','Copiar o valor',grana(x.amount))+(d.pix?linha('data-dvcopy="k"','key',/^\d[\d .]{30,}$/.test(d.pix)?'Copiar o código do boleto':'Copiar a chave Pix',esc(String(d.pix).slice(0,40))):'');
 const h=`<h1 class="ftitle" tabindex="-1">${esc(d.name)}</h1><p class="da-p">${esc(x.sub||'Pagamento')}</p>${cx(money(x.amount)+par(`<span class="${late?'late':'dim'}">${esc(quandoVence(x))}</span>`,pChip(d),'mt'),'f p gap','sobe')}${pix}
 ${naF?ajuda('card','Essa parcela vem na fatura do cartão. Pagando a fatura, ela está paga: eu vejo no banco e ando a dívida sozinho.','guia'):ajuda('lock','O Desatou só lê o banco: o Pix você faz no app do seu banco. Depois toque em Paguei.','guia')}
 ${cx((naF?'':copia)+depois(d,x),'mt','sobe')}${edita?valor('Quanto você pagou','dvpV',dvR2(x.amount)):''}
 <div class="da-fim"><p class="da-e" id="dvpErr" role="alert" hidden></p>${naF?'':bot(`data-dvpaguei="${at}"`,VI('check',20)+'Paguei')}${bot(`data-dvver="${esc(id)}"`,'Ver a dívida','s')}</div>`;
 pagina('pagar:'+id+':'+on,x.pg==='parc'?'Parcela':'Pagamento',h,()=>PG.pagar(id,on))};
/* o recibo: o valor que ficou registrado, de que conta e o que ainda falta. ref: o item da agenda, ou nada, pro último pagamento */
PG.pago=function(id,ref){const d=(S.debts||[]).find(x=>x.id===id),l=((d&&d.payments)||[]).filter(p=>p&&p.k),p=ref?l.find(x=>ref==='_pg:'+id+':'+x.on+':'+x.at):l[l.length-1];if(!d||!p){if(d)debtView(id);else toast('Esse pagamento saiu da agenda');return}
 const ult=l[l.length-1]===p,ok=d.status==='quitada',tipo=p.k==='parc'?'Parcela':p.k==='mes'?'Pagamento do mês':'Plano do Dito',r=fal(d);let t='',s='';
 if(ok){t='Dívida quitada';s='Um nó a menos'}
 else if(p.k==='parc'){const x=dvParc(d);if(x){t=ult?`Depois desta, falta${x.n>1?'m '+x.n:' 1'}`:x.n>1?`Agora faltam ${x.n}`:'Agora falta 1';s='A última em '+dvMesNome(x.fim)}}
 else if(p.k==='mes'){const x=dvMes(d);if(x){t=x.prazo?`Pra quitar até ${dvDiaMes(x.ate)}`:`Quita em ${dvMesNome(x.fim)}`;s=x.n>1?`Faltam ${x.n} pagamentos, o próximo dia ${dayLong(x.next)}`:`Falta 1 pagamento, dia ${dayLong(x.next)}`}}
 if(!t){let fim=null;try{fim=PLANO.agora().fim[id]}catch(e){}t=`Faltam ${grana(r)}`;s=fim?'No roteiro, ela acaba em '+dvMesNome(fim):'O roteiro já se refez com esse pagamento'}
 const mesma=/^pagar:/.test(P.key||'')&&sh.classList.contains('on')&&!P.replay,k=mesma?P.key:'pagar:'+id+':pago:'+p.on+':'+p.at,volta=P.replay;
 const pg=pagina(k,'Pagamento',`<section class="da-rec" role="status">${ico('checkBadge','g')}<h1 class="ftitle" tabindex="-1">Pago</h1><p class="da-p">${esc(d.name)} · ${tipo}${p.at===TODAY?'':' · '+esc(dayLong(p.at))}</p>${money(+p.v||0)}</section>${cx(linha('','knot',t,s,{c:'g'}))}<div class="da-fim">${bot(`data-dvver="${esc(id)}"`,'Ver a dívida','s')}</div>`,()=>PG.pago(id,ref||'_pg:'+id+':'+p.on+':'+p.at),{topo:true,novo:true});
 if(pg&&mesma)foca(pg.querySelector('.ftitle'));
 if(pg&&!volta)an(pg.querySelector('.da-i'),[{transform:'scale(.8)',opacity:.2},{transform:'scale(1.035)',opacity:1,offset:.76},{transform:'none',opacity:1}],430)};
let PAGA=false;
/* Paguei e "Foi sim": um toque por vez. O Pix só entra quando a pessoa confirma, e o mesmo Pix não serve pra dois pagamentos */
async function paguei(t){const foi=t.dataset.dvfoi!=null,s=foi?t.dataset.dvfoi:t.dataset.dvpaguei,i=s.indexOf('|'),{d,x}=dvAchar(s.slice(0,i),s.slice(i+1)),c=$('dvpV'),k=P.key;if(!d||!x||x.done||PAGA)return;
 const v=foi&&x.pix?x.pix.v:c?num(c.value):+x.amount;if(!(v>0)){falta(c?'dvpV':'','Diga quanto você pagou.','dvpErr');return}
 PAGA=true;const bt=[...sb.querySelectorAll('[data-dvpaguei],[data-dvfoi],[data-dvnao]')];bt.forEach(b=>{b.disabled=true});let ok=false;
 WEBX.naTela=true;try{ok=await dvPaguei(d,x,v,foi&&x.pix?x.pix.id:null);await assenta()}catch(e){console.warn('pagamento',e)}finally{PAGA=false;WEBX.naTela=false}
 if(!ok){bt.forEach(b=>{b.disabled=false});falta('','Não deu pra registrar agora. Tenta de novo.','dvpErr');return}
 hap('ok');WEBX.bossEv=null;if(V.segura)V.segura(900);if(aqui(k))PG.pago(d.id);else toast('Pagamento registrado')}

/* ================= toques ================= */
document.addEventListener('click',async e=>{const t=e.target.closest&&e.target.closest('[data-vdord],[data-vdnav],[data-pay],[data-dt],#vCal [data-day],[data-vmo],#vWeek,[data-vtoday],[data-vagnew],[data-vgoag],.da-sg [data-k],[data-vpg],[data-dvpaguei],[data-dvfoi],[data-dvnao],[data-dvcopy],[data-dvver]');if(!t)return;e.preventDefault();e.stopImmediatePropagation();const ds=t.dataset;
 if(ds.vdord){const v=+ds.vdord;if(v===VD.ord)return;VD.ord=v;try{localStorage.setItem('vio-dord',v)}catch(x){}VD.id=null;troca(v?1:-1);return}
 if(ds.vdnav){anda(+ds.vdnav);return}
 if(ds.pay){registra(t);return}
 if(ds.dt){abreData(ds.dt,t);return}
 if('vgoag' in ds){const d=ds.day;closeSheet();SEMANA=true;escolhe(d);location.hash='#agenda';return}
 if(ds.day){if(ds.day===S.cal.sel)return;S.cal.sel=ds.day;hap('sel');agenda();mostraDia();return}
 if(ds.vmo){let {y,m,sel}=S.cal;m+= +ds.vmo;if(m<0){m=11;y--}if(m>11){m=0;y++}const n=Math.min(pd(sel).getDate(),doMes(y,m).n);Object.assign(S.cal,{y,m,sel:isoDe(y,m,n)});hap('sel');agenda();an($('vCal'),[{opacity:.12,transform:`translateX(${+ds.vmo*10}px)`},{opacity:1,transform:'none'}],285);mostraDia();return}
 if(t.id==='vWeek'){semana();return}
 if('vtoday' in ds){hap('sel');escolhe(TODAY);mostraDia();foca($('vCal').querySelector('[aria-pressed=true]'));return}
 if(ds.vagnew){agSheet(null,ds.vagnew);return}
 if(ds.k){const g=t.parentElement;g.dataset.v=ds.k;g.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===t)));hap('sel');return}
 if(ds.vpg!=null){hap('leve');if(ds.pago)PG.pago(ds.vpg,ds.pago);else PG.pagar(ds.vpg,ds.on);return}
 if(ds.dvpaguei!=null||ds.dvfoi!=null){paguei(t);return}
 if(ds.dvver!=null){debtView(ds.dvver);return}
 if(ds.dvcopy!=null){const k=sb.querySelector('[data-dvver]'),d=k&&(S.debts||[]).find(x=>x.id===k.dataset.dvver),txt=ds.dvcopy==='v'?(+ds.v).toFixed(2).replace('.',','):String((d&&d.pix)||'');if(!txt)return;
  try{await navigator.clipboard.writeText(txt);hap('ok');toast(ds.dvcopy!=='v'?'Copiado. Cole no app do banco':V.hide()?'Valor copiado':'Valor copiado: '+txt)}catch(x){toast(V.hide()?'Não deu pra copiar agora':'Não deu pra copiar: '+txt)}return}
 if(ds.dvnao!=null){const i=ds.dvnao.indexOf('|'),d=(S.debts||[]).find(x=>x.id===ds.dvnao.slice(0,i)),tx=ds.dvnao.slice(i+1);if(!d)return;t.disabled=true;
  const ok=await put('debts',d.id,{...d,id:undefined,pixNao:[...(d.pixNao||[]),tx].slice(-30),updatedAt:Date.now()});if(!ok){t.disabled=false;return}
  const c=t.closest('.da-pix');if(c)c.remove();hap('leve');foca(sb.querySelector('[data-dvpaguei]'))}
},true);
window.DA={grana,oculto,cx,par,ico,linha,bot,titulo,abas,dobra,ajuda,barra,campo,valor,lista,chave,data,dataMostra,falta,foca,aqui,naoSalvou,surge,pagina,quitada,dividas,agenda,fila};
if(window.GWdev)setTimeout(()=>{if(window.GWdev)window.GWdev.da={ag:(id,on)=>agSheet(id,on),fila:()=>fila().map(d=>d.id),anda,ord:v=>{VD.ord=v;VD.id=null;dividas()},semana:()=>SEMANA,pago:(id,r)=>PG.pago(id,r),data:(id,b)=>abreData(id,b||document.querySelector(`[data-dt="${id}"]`))}},0);
})();
