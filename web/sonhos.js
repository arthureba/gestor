/* ================= DESATOU · Sonhos =================
   A quarta aba. O primeiro sonho da fila em tamanho grande, o Dito perguntando o que tá afastando a pessoa dele, o
   caminho até lá (dívidas primeiro, sonho depois, com as datas do roteiro), os outros sonhos e as conquistas.
   "O que tá te afastando desse sonho?" tem quatro respostas, e cada uma abre um caminho feito com o dinheiro dela:
     As dívidas → quando elas acabam e quando o sonho chega · Falta dinheiro → onde achar · O prazo → a data que cabe ·
     Um hábito → "Conta pro Dito" (web/cuidado.js), que continua só no aparelho.
   O toque na resposta só abre a página: não é guardado, não vai pro servidor nem pra IA. */
(function(){const V=window.VIO;if(!V)return;
const {VI,B,row,panel,head,icon,setH,hap,calm,anim,cash,track,PG,V_page,topTab,irAba,dreamIcon,E_OUT,POP}=V,$=id=>document.getElementById(id);

/* ---------- a aba ---------- */
{const dv=$('v-nome')||$('v-dividas');
 if(dv&&!$('v-sonhos')){const s=document.createElement('section');s.className='view';s.id='v-sonhos';
  s.innerHTML='<div class="vv"><div class="vtop" id="vTopS"></div><div id="vSonhos"></div><div id="vCq"></div></div>';dv.after(s)}
 if(typeof TABS!=='undefined'&&!TABS.includes('sonhos'))TABS.splice(Math.max(0,TABS.indexOf('gestor')),0,'sonhos');
 if(location.hash==='#sonhos'&&typeof route==='function')setTimeout(route,0)}

/* ---------- contas ---------- */
const MES3=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
/* m: o mês do roteiro, contado a partir de 1 (o mês de agora) */
const ymDe=m=>{const d=new Date(NOW.getFullYear(),NOW.getMonth()+m-1,1);return [d.getFullYear(),d.getMonth()+1]};
const rot=t=>t?MES3[t[1]-1]+'/'+t[0]:'',iso=t=>t[0]+'-'+String(t[1]).padStart(2,'0'),mesesAte=t=>(t[0]-NOW.getFullYear())*12+t[1]-(NOW.getMonth()+1);
const fila=()=>(S.dreams||[]).filter(d=>!d.done).sort(dOrd),primeiro=()=>fila()[0]||null;
const tem=d=>({sv:+d.saved||0,ct:+d.cost||0,p:+d.cost?Math.min(100,(+d.saved||0)/d.cost*100):0});
/* o roteiro pronto: b é o que entra na conta, s é o mês a mês. chega: o mês em que o dinheiro do sonho fica completo */
function roteiro(){try{const a=window.PLANO&&PLANO.agora();if(!a)return null;const lendo=PLANO.chegando?PLANO.chegando():false;return {b:a.b,s:a.s,lendo}}catch(x){return null}}
const doRoteiro=(r,d)=>!!(r&&r.b.sonho&&d&&r.b.sonho.id===d.id);

/* ---------- peças ---------- */
const foto=d=>{const src=dImg(d);return src?`<img class="vph" src="${esc(src)}" alt="" draggable="false">`:''};
function capa(d){const {sv,ct,p}=tem(d),t=dTarget(d),pt=ct&&!HIDE?Math.round(p)+'%':'',src=dImg(d);
 return `<article class="vsh${src?' vph':''}">${foto(d)}<button type="button" class="vsh-b" data-dream="${esc(d.id)}" aria-label="${esc(d.name)}. Abrir o sonho"></button>
 <span class="vsh-t"><span class="lab">${VI(dreamIcon(d.name),18)}${t?'até '+esc(rot(t)):ct?'Sem data ainda':'Sem valor ainda'}</span><span class="vsh-go">${VI('upRight',22)}</span></span>
 <span class="vsh-i"><strong class="nm">${esc(d.name)}</strong>${ct?track(p):''}<span class="vsh-r"><span class="vsh-v">${ct?`<b>${cash(sv,true)}</b><small>de ${cash(ct,true)}${pt?' · '+pt:''}</small>`:'<small>Quanto ele custa?</small>'}</span>${ct?B(`data-sguarda="${esc(d.id)}"`,VI('plus',18)+'Guardar','vsh-g'):B(`data-dedit="${esc(d.id)}"`,'Pôr o valor','vsh-g')}</span></span></article>`}
/* o caminho: hoje, livre das dívidas, sonho. Um fio só, com o nó no meio */
function caminho(d,r){const {sv,p}=tem(d),n=S.debts.filter(x=>x.status!=='quitada'&&remOf(x)>0).length||r.b.todas.length,liv=r.s.livre,che=r.s.sonMes,longe='mais de 5 anos',src=dImg(d),t0=dTarget(d),tarde=t0&&che>1&&iso(ymDe(che))>iso(t0); // n: as mesmas que a aba Dívidas conta
 const l=(cls,no,t,s,v)=>`<li class="${cls}"><span class="vcam-n">${no}</span><span class="info"><strong>${t}</strong><small>${s}</small></span><b>${v}</b></li>`;
 return `<ol class="vpanel vcam">${l('ja',VI('check',17),'Hoje',sv>0?`${cash(sv,true)} guardados`:'Começa do zero, e tudo bem',HIDE?'':Math.round(p)+'%')}${r.b.todas.length&&liv!==0?l('no',VI('knot',21),'Livre das dívidas',n===1?'1 dívida pra desatar':n+' dívidas pra desatar',liv!=null?rot(ymDe(liv)):longe):''}${l('fim',src?`<img src="${esc(src)}" alt="" draggable="false">`:VI(dreamIcon(d.name),20),esc(d.name),tarde?`Você queria em ${rot(t0)}`:'O dinheiro todo guardado',che===0?'Já dá':che!=null?rot(ymDe(che)):longe)}</ol>`}
const semCaminho=(r,d)=>!doRoteiro(r,d)||r.lendo||!(r.b.G>0);
const OPS=[['dividas','knot','As dívidas'],['sobra','coins','Falta dinheiro'],['habito','heart','Um hábito'],['prazo','calendar','O prazo']];
function pergunta(d,r){const dev=S.debts.some(x=>x.status!=='quitada'&&remOf(x)>0),ops=OPS.filter(o=>o[0]!=='dividas'||dev).map(o=>o[0]==='habito'&&window.CUIDADO&&CUIDADO.on()?['habito','heart','Meu cuidado']:o);
 return `<article class="vdito vspq" aria-label="Conta pro Dito"><div class="vdito-row">${ditoFace('escuta')}<div class="vdito-b"><small class="vdito-by">${VI('sparkle',13)}Conta pro Dito</small><p><strong>O que tá te afastando desse sonho?</strong> Posso te ajudar.</p></div></div>
 <div class="vsp-o">${ops.map(([k,ic,t])=>B(`data-safasta="${k}"`,VI(ic,18)+`<span>${t}</span>`,'vdito-a')).join('')}</div></article>`}
const mini=d=>{const {sv,ct,p}=tem(d),src=dImg(d);return `<button type="button" class="vst${src?' vph':''}${d.done?' ok':''}" data-dream="${esc(d.id)}" aria-label="${esc(d.name)}${d.done?', realizado':''}">${foto(d)}<span class="vst-i">${VI(d.done?'check':dreamIcon(d.name),20)}</span><span class="vst-t"><strong>${esc(d.name)}</strong><small>${d.done?'Realizado':ct?`${cash(sv,true)} de ${cash(ct,true)}`:'Sem valor ainda'}</small>${ct&&!d.done?track(p):''}</span></button>`};
const novo=`<button type="button" class="vst novo" data-dnew>${VI('plus',26)}<strong>Novo sonho</strong></button>`;
function vazio(){return `<div class="vsh vsh0"><span class="vsh-i"><span class="vwish">${VI('flag',38)}</span><strong class="nm">O que você quer realizar?</strong><p>Uma viagem, a casa, um curso. Põe uma foto e o valor que eu faço a conta de quanto por mês.</p>${B('data-dnew',VI('plus',20)+'Pôr meu primeiro sonho','vbtn p')}</span></div>`}
function render(){const box=$('vSonhos');if(!box)return;setH($('vTopS'),topTab('Sonhos'));
 if(!S.loaded.dreams){setH(box,'<span class="vsh vsk" aria-hidden="true"></span>');return}
 const l=fila(),d=l[0],fim=(S.dreams||[]).filter(x=>x.done).sort((a,b)=>(b.doneAt||0)-(a.doneAt||0));let h='';
 if(!d)h=vazio();
 else{const r=roteiro();h=capa(d)+pergunta(d,r)+(semCaminho(r,d)?'':head('O caminho até lá','data-vpage="roteiro"','Ver roteiro')+caminho(d,r))+head(l.length>1?'Outros sonhos':'Mais um?')+`<div class="vsgr">${l.slice(1).map(mini).join('')}${novo}</div>`}
 if(fim.length)h+=head('Realizados')+`<div class="vsgr">${fim.map(mini).join('')}</div>`;
 if(setH(box,h))V.V.fill(box)}
{const rd=renderDreams;renderDreams=function(){const r=rd.apply(this,arguments);try{render()}catch(x){console.warn('sonhos',x)}return r}}
/* o caminho muda quando muda dívida, renda ou agenda */
{const rd=renderDebts;renderDebts=function(){const r=rd.apply(this,arguments);try{render()}catch(x){console.warn('sonhos',x)}return r}}
/* o fio se desenha uma vez, quando a pessoa chega na aba */
function fio(raiz){if(calm())return;const c=(raiz||document).querySelector('.vcam');if(!c)return;c.classList.remove('vai');void c.offsetWidth;c.classList.add('vai')}
new MutationObserver(()=>{if(document.body.dataset.tab==='sonhos')fio($('vSonhos'))}).observe(document.body,{attributes:true,attributeFilter:['data-tab']});

/* ---------- as respostas ---------- */
const topo=(k,t,p)=>`<div class="cd-top">${`<h1 class="vt">${t}</h1>`}${ditoFace(k,{size:86,cls:'cd-cara'})}<p class="vlead">${p}</p></div>`;
const por=n=>cash(Math.ceil(n),true)+' por mês';
/* R$ 100 a mais por mês: quantos meses antes o sonho chega */
function maisCem(r){try{const s=PLANO.simula({mais:100});if(s.sonMes!=null&&r.s.sonMes!=null&&s.sonMes<r.s.sonMes)return {n:r.s.sonMes-s.sonMes,em:rot(ymDe(s.sonMes))};if(s.sonMes!=null&&r.s.sonMes==null)return {n:0,em:rot(ymDe(s.sonMes))}}catch(x){}return null}
const meses=n=>n===1?'1 mês':n+' meses';
const RESP={
 dividas(d,r){const liv=r&&r.s.livre,che=r&&r.s.sonMes,ok=r&&!r.lendo&&r.b.G>0,m=ok?maisCem(r):null,cara=ok&&r.b.caras.find(x=>x.j>=6);
  const p=!ok?'Enquanto elas estão aí, o juro leva o dinheiro do sonho. Uma de cada vez, a gente solta esse nó.'
   :liv!=null?`No ritmo de hoje, elas acabam em ${rot(ymDe(liv))}. Aí o dinheiro que ia pra elas passa a ir pro sonho.`:'No ritmo de hoje, elas passam de 5 anos. Dá pra encurtar, e eu te mostro por onde.';
  return topo('fala','Primeiro a gente desata',p)+(ok&&doRoteiro(r,d)?`<div class="vaf-c">${caminho(d,r)}</div>`:'')
   +head('Pra chegar antes')+panel((cara?row('data-vpage="negociar"','chat','Renegociar '+esc(cara.nome),'É a que cobra mais juro'):row('data-vpage="negociar"','chat','Negociar com quem cobra','Quanto oferecer e a mensagem pronta'))
    +(m?`<div class="vrow vinfo">${icon('coins','var(--v-mint)')}<span class="info"><strong>${m.n?`R$ 100 a mais por mês`:'R$ 100 a mais por mês mudam o jogo'}</strong><small>${m.n?`O sonho chega ${meses(m.n)} antes, em ${m.em}`:`O sonho entra no plano e chega em ${m.em}`}</small></span></div>`:'')
    +row('data-act="split"','arrows','Dividir o próximo dinheiro','Dívida, reserva e sonho, cada um com a sua parte','','var(--v-mint)'))
   +`<div class="vbottom">${B('data-ir="dividas"','Ver qual atacar primeiro','vbtn p')}</div>`},
 sobra(d,r){const pl=plan(d),G=r?Math.max(0,r.b.G0):0,quer=pl?Math.ceil(pl.pm):0,dev=r&&r.b.todas.length,m=r&&!r.lendo&&r.b.G>0?maisCem(r):null;
  const p=!r||r.lendo?'Deixa eu olhar onde o dinheiro tá indo.':G<=0?'Hoje não sobra nada no fim do mês. O primeiro passo é achar por onde ele vaza.':quer&&G>=quer?(dev?`Até sobra, só que as dívidas levam a maior parte. Cada real que você achar aqui adianta os dois.`:'Sobra, sim. Falta separar no dia em que o dinheiro cai.'):'Sobra pouco pro que o sonho pede. Dá pra achar mais sem cortar o que importa.';
  const as=PG.assinRow?PG.assinRow():'';
  return topo('pensa','Bora achar esse dinheiro',p)+`<div class="vtst vaf-c"><div><span>Sobra por mês</span><b>${r&&!r.lendo?cash(Math.round(G),true):'…'}</b></div><div><span>O sonho pede</span><b>${quer?cash(quer,true):'—'}</b></div></div>`
   +head('Onde procurar')+(as?`<div class="vaf-as">${as}</div>`:'')+panel((as?'':row('data-vpage="assinaturas"','repeat','Gastos que se repetem','Assinatura e cobrança que você nem lembra'))+row('data-vpage="tetos"','target','Tetos do mês','Quanto já foi em comida, transporte e o resto')+row('data-act="split"','arrows','Dividir o próximo dinheiro','A parte do sonho sai antes de gastar','','var(--v-mint)'))
   +(m&&m.n?`<p class="vfine vaf-n">Com R$ 100 a mais por mês, ${esc(d.name)} chega ${meses(m.n)} antes, em ${m.em}.</p>`:'')
   +`<div class="vbottom">${B('data-vpage="assinaturas"','Rever o que se repete','vbtn p')}</div>`},
 prazo(d,r){const {ct}=tem(d),t0=dTarget(d);if(!ct)return topo('ideia','Quanto ele custa?','Com o valor e a data, eu faço a conta de quanto guardar por mês.')+`<div class="vbottom">${B(`data-dedit="${esc(d.id)}"`,'Pôr o valor','vbtn p')}</div>`;
  const op=opcoes(d,r),sel=PZ.id===d.id&&op.some(o=>iso(o.t)===PZ.v)?PZ.v:iso((op.find(o=>o.rot)||op.find(o=>!o.atual)||op[0]).t);PZ.id=d.id;PZ.v=sel;const x=op.find(o=>iso(o.t)===sel);
  return topo('ideia','Dá pra mexer na data',t0?'Um prazo que cabe no mês anda mais do que um prazo que aperta. Escolhe um:':'Sonho com data anda. Escolhe uma que cabe no seu mês:')
   +`<div class="vaf-o" role="radiogroup" aria-label="Até quando">${op.map(o=>`<button type="button" role="radio" class="vopt vaf-p${iso(o.t)===sel?' picked':''}" aria-checked="${iso(o.t)===sel}" data-sprazo="${iso(o.t)}"><span class="info"><strong>${rot(o.t)}</strong><small>${o.rot?'No ritmo do seu roteiro':o.atual?'Como está hoje':'Mais '+meses(mesesAte(o.t)-(t0?mesesAte(t0):0))}</small></span><b>${por(o.pm)}</b><span class="vradio">${iso(o.t)===sel?VI('check',15):''}</span></button>`).join('')}</div>
   <p class="vfine vaf-n">A conta já põe a inflação, de uns 5% ao ano.</p><div class="vbottom">${x&&x.atual?B('data-vback','Deixar como está','vbtn s'):B(`data-sprazogo="${esc(d.id)}"`,`Mudar pra ${x?rot(x.t):''}`,'vbtn p')}</div>`}};
const PZ={id:'',v:''};
/* as datas: a de hoje, seis meses e um ano depois, e a do roteiro (quando o dinheiro fica completo no ritmo dela) */
function opcoes(d,r){const t0=dTarget(d),n0=t0?Math.max(1,mesesAte(t0)):12,add=n=>{const x=new Date(NOW.getFullYear(),NOW.getMonth()+n,1);return [x.getFullYear(),x.getMonth()+1]};
 const l=[];if(t0&&mesesAte(t0)>0)l.push({t:t0,atual:true});l.push({t:add(n0+6)},{t:add(n0+12)});
 if(r&&!r.lendo&&doRoteiro(r,d)&&r.s.sonMes>1)l.push({t:ymDe(r.s.sonMes),rot:true});
 const vis=new Map();for(const o of l){const k=iso(o.t),e=vis.get(k);if(e)Object.assign(e,o);else vis.set(k,o)}
 return [...vis.values()].sort((a,b)=>iso(a.t).localeCompare(iso(b.t))).map(o=>{const p=plan({...d,target:iso(o.t),when:''});return {...o,pm:p?Math.max(0,p.pm):0}})}
PG.afasta=function(k){const d=primeiro();if(!d||!RESP[k])return;const r=roteiro();V_page('afasta:'+k,'Conta pro Dito',RESP[k](d,r),{reopen:()=>PG.afasta(k)});V.V.fill(V.sb);fio(V.sb)};

/* ---------- na página do sonho: pôr em primeiro ---------- */
{const dv=dreamView;dreamView=function(id){const r=dv.apply(this,arguments);try{const l=fila(),d=l.find(x=>x.id===id),b=V.sb.querySelector('[data-ddone]');
  if(d&&b&&l.length>1&&l[0]!==d&&!V.sb.querySelector('[data-sprimeiro]'))b.insertAdjacentHTML('beforebegin',B(`data-sprimeiro="${esc(id)}"`,VI('flag',19)+'Pôr em primeiro','vbtn s vs1'))}catch(x){console.warn('sonho em primeiro',x)}return r}}

/* ---------- toques ---------- */
document.addEventListener('click',async e=>{const t=e.target.closest&&e.target.closest('[data-safasta],[data-sguarda],[data-sprazo],[data-sprazogo],[data-sprimeiro]');if(!t)return;e.preventDefault();e.stopImmediatePropagation();const ds=t.dataset;
 if(ds.safasta){hap('leve');if(ds.safasta==='habito'){if(typeof webCuidSheet==='function')webCuidSheet();return}PG.afasta(ds.safasta);return}
 if(ds.sguarda){hap('leve');dreamView(ds.sguarda);const i=$('dsIn');if(i)try{i.focus({preventScroll:true});setTimeout(()=>{try{i.scrollIntoView({block:'center'})}catch(x){}},420)}catch(x){}return}
 if(ds.sprazo){if(PZ.v===ds.sprazo)return;PZ.v=ds.sprazo;hap('sel');PG.afasta('prazo');return}
 if(ds.sprazogo){const d=S.dreams.find(x=>x.id===ds.sprazogo),m=/^(\d{4})-(\d{2})$/.exec(PZ.v);if(!d||!m)return;t.disabled=true;
  const ok=await put('dreams',d.id,{...d,id:undefined,target:PZ.v,when:rot([+m[1],+m[2]]),updatedAt:Date.now()});t.disabled=false;if(ok){hap('ok');toast('Data mudada pra '+rot([+m[1],+m[2]]));PZ.id='';closeSheet()}return}
 if(ds.sprimeiro){const d=S.dreams.find(x=>x.id===ds.sprimeiro),l=fila();if(!d)return;t.disabled=true;
  const ok=await put('dreams',d.id,{...d,id:undefined,order:Math.min(...l.map(x=>x.order??99))-1,updatedAt:Date.now()});t.disabled=false;if(ok){hap('ok');toast(d.name+' agora é o primeiro');closeSheet()}return}
},true);
if(window.GWdev)setTimeout(()=>{if(window.GWdev)window.GWdev.sonhos={render,abre:k=>PG.afasta(k),opcoes:()=>opcoes(primeiro(),roteiro()).map(o=>({t:iso(o.t),pm:Math.round(o.pm),rot:!!o.rot,atual:!!o.atual})),roteiro:()=>{const r=roteiro();return r&&{livre:r.s.livre,chega:r.s.sonMes,G:r.b.G,lendo:r.lendo}}}},0);
})();
