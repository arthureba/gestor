/* ================= DESATOU · VIOLETA: Conquistas, detalhe da meta e comemoração =================
   Tudo vem do motor de conquistas do app (CQD, cqEval, níveis, pontos, datas e o que cada pessoa
   já ganhou). Aqui só muda o que se vê: os troféus d em platina, ouro, prata e bronze, a vitrine
   em três abas, o detalhe de cada meta e a festa quando um troféu grande cai. */
(function(){
if(!window.VIO)return;
const {VI,B,panel,head,setH,hap,calm,E_OUT,POP,V,P,V_page,back,sh,sb,firstName,eyeBtn,dayLong,MESL}=window.VIO;

const MET={b:'bronze',p:'prata',o:'ouro',l:'platina'},MN={b:'Bronze',p:'Prata',o:'Ouro',l:'Platina'},ORD=['l','o','p','b'];
const TROF=(t,p)=>`/marca/trofeus/d-${MET[t]||'platina'}${p?'-p':''}.webp`;
const est=(t,cls='',p)=>`<img class="vq-d${cls?' '+cls:''}" src="${TROF(t,p)}" alt="" draggable="false">`;
const pra=t=>(t==='p'||t==='l'?'pra ':'pro ')+MET[t];
const art=t=>(t==='p'||t==='l'?'a ':'o ')+MET[t];
const GT={dia:'No dia a dia',dividas:'Dívidas',nome:'Nome limpo',investir:'Investir',sonhos:'Sonhos',fundador:'Time fundador',espalhar:'Espalhar a ideia',platina:'Platina',secretos:'Secretos'};
const SIMB={espalhou:'share',semdeliv:'food',menosdeliv:'bag',menoscorr:'car',tetocomida:'dinner',tetotransp:'car',fatura:'card',fixo:'calendar',
 firme:'clock',limite:'heart',devolta:'repeat',quitou:'checkBadge',caminho:'flag',teste_ouro3d:'knot',teste_verde3d:'magic',
 scoreolho:'gauge',scorefaixa:'chart',acordo:'tag',nomelimpo:'shield',faturas:'card',invest:'chart',reserva:'shield',guardou:'coins',sonho:'flag',rumo:'plane',platina:'star',diagratis:'sparkle',pagueprimeiro:'wallet',discreto:'eyeOff',niver:'gift'};
const FIN=new Set(['brl','menos','mes','fat','fixo']);
const SEG=['Coleção','Metas','Extras'];
/* o que a vitrine lembra entre uma tela e outra: aba, filtro, categoria e o troféu aberto */
const VT={aba:0,metal:'',todos:false,grupo:'',id:null,lv:-1,modo:'trofeu',foco:'',kbd:false};

const won=l=>!!(l&&(l.got||l.ok)),quando=l=>l.got||TODAY;
const cl=x=>Math.max(0,Math.min(1,Number(x)||0));
const dsc=L=>String((typeof L.d==='function'?L.d():L.d)||'');
const RXR=/R\$[\s\u00a0]?\d[\d.,]*(?:[\s\u00a0]?mil)?/g;
const mask=s=>HIDE?String(s).replace(RXR,'R$\u00a0••••'):String(s);
const simb=r=>SIMB[r.d.id]||'trophy';
const priv=r=>!!(r&&r.d.pv);
const cuidOn=()=>{try{return !!cuidBusca()}catch{return false}};
const cuidN=()=>{try{return cuidNome()}catch{return 'Cuidado'}};
/* quanto a pessoa ganha se compartilhar (nada, se já compartilhou) */
const mais=st=>{const n=st&&window.STORY.vale(st);return n?`<em class="st-mais">+${n} pontos</em>`:''};
const gNome=f=>f==='cuidado'?cuidN():GT[f]||(f?f[0].toUpperCase()+f.slice(1):'Outras');
const gTit=f=>f==='cuidado'?cuidN()+' · só você vê':gNome(f);
const plural=(n,a,b)=>n+' '+(n===1?a:b);

/* ---------- leitura do motor ---------- */
function itens(E){const out=[];for(const r of E.rows)for(const l of r.lv)if(won(l))out.push({r,l,t:l.L.t,q:quando(l)});
 return out.sort((a,b)=>String(b.q).localeCompare(String(a.q))||CQT[b.t].pt-CQT[a.t].pt||b.l.i-a.l.i)}
function estado(r){const ws=r.lv.filter(won);return {top:ws[ws.length-1]||null,next:r.lv.find(l=>!won(l))||null,n:ws.length}}
/* barra só quando o percentual é de verdade: nada de dividir por zero nem de barra de sim ou não */
function barra(r,L){const d=r.d,m=r.m;if(!m||!L||!d.u)return null;
 if(d.u==='fat')return m.b&&+m.b.total>0?cl((+m.b.paid||0)/m.b.total):null;
 if(d.u==='fixo')return +m.tot>0?cl(m.cov/m.tot):null;
 if(d.u==='mes')return null;
 if(d.id==='platina')return cl(m.v/3);
 if(L.ok)return L.pf&&d.id!=='rumo'?cl(L.pf(m)):null;
 return +L.v>0?cl(m.v/L.v):null}
function espera(r){const d=r.d,bw=()=>['ok','loading','idle'].includes(S.bank.status)?'Lendo o banco…':'Aparece quando o banco conectar';
 return d.empty&&((d.f==='dividas'&&S.loaded.debts&&!S.debts.length)||(d.f==='sonhos'&&S.loaded.dreams&&!S.dreams.length))?d.empty
  :d.need==='prev'?(S.prevOk&&S.txOk?`Sem dados de ${PM.name} pra comparar`:S.bank.status==='ok'?`Lendo ${PM.name}…`:bw()):d.bank?bw():'Carregando…'}
function situacao(r,L){const d=r.d,m=r.m;if(!L)return '';if(!m)return espera(r);
 if(d.u==='fixo'&&!(+m.tot>0))return `${MESL[NOW.getMonth()]} · ${brl0(m.cov)} separados`;
 try{return lvLab(d,L,m)||''}catch{return ''}}
const regra=(r,L)=>!L?'':r.d.rg?r.d.rg(L):L.n===r.d.n?dsc(L):L.n;
function falta(r,L){const d=r.d,m=r.m,t=L.t;if(!m)return '';
 if(d.u==='dias'){const f=Math.max(0,L.v-m.v);return `${f===1?'Falta 1 dia':'Faltam '+f+' dias'} ${pra(t)}`}
 if(d.u==='brl'){const g=L.gv?L.gv(m):L.v;return `Faltam ${brl0(Math.max(0,Math.ceil(g-m.v)))} ${pra(t)}`}
 if(d.u==='pct')return `Faltam ${Math.max(0,Math.ceil(L.v-m.v))}% ${pra(t)}`;
 if(d.u==='n'&&!L.ok){const f=Math.max(0,L.v-m.v);return `${f===1?'Falta 1':'Faltam '+f} ${pra(t)}`}
 return ''}
/* a meta mais perto (mesmo critério do app), sem as privadas e as secretas */
function perto(E,tier){let best=null;
 for(const r of E.rows){const d=r.d;if(d.pv||d.sec||!r.m||!['dias','brl','pct','n'].includes(d.u)||d.id==='platina')continue;
  const l=r.lv.find(x=>!won(x));if(!l||(tier&&l.L.t!==tier)||(l.L.ok&&!l.L.gv))continue;const p=lvP(l.L,r.m);if(p>=1)continue;if(!best||p>best.p)best={r,l,p}}
 return best}
/* primeira meta que dá pra fazer agora: com dado lido e sem depender de algo que a pessoa ainda não cadastrou */
const viavel=r=>!!r.m&&!(r.d.u==='fixo'&&!(+r.m.tot>0))&&!(r.d.u==='fat'&&!(r.m.b&&+r.m.b.total>0));
function primeira(E,tier){const p=perto(E,tier);if(p)return p;let semDado=null,inviavel=null;
 for(const r of E.rows){if(r.d.pv||r.d.sec)continue;const l=r.lv.find(x=>!won(x));if(!l||(tier&&l.L.t!==tier))continue;
  if(viavel(r))return {r,l,p:lvP(l.L,r.m)};if(r.m)inviavel=inviavel||{r,l,p:0};else semDado=semDado||{r,l,p:0}}
 return semDado||inviavel}
function grupos(E){const gs=[];for(const r of E.rows){const f=r.d.f||'outros';if(f==='cuidado'&&!cuidOn())continue;let g=gs.find(x=>x.f===f);if(!g){g={f,t:gTit(f),rows:[]};gs.push(g)}g.rows.push(r)}
 /* na ordem em que o app define as conquistas (a platina vem antes das secretas) */
 const ix=f=>{const i=CQD.findIndex(d=>(d.f||'outros')===f);return i<0?999:i};return gs.sort((a,b)=>ix(a.f)-ix(b.f))}

/* ---------- peças ---------- */
const trackH=(p,lab)=>`<span class="vtrack vq-av"${lab?` role="progressbar" aria-label="${esc(lab)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(p*100)}"`:' aria-hidden="true"'}><i style="--w:${(p*100).toFixed(1)}%"></i></span>`;
const spark=n=>Array.from({length:n},(_,i)=>`<i style="--a:${i*30+6}deg;--t:-${((i*7)%13*.12).toFixed(2)}s" aria-hidden="true">${VI('sparkle',i%3===0?15:7)}</i>`).join('');
function ganho(x){const nm=mask(x.l.L.n),mn=MN[x.t],pv=priv(x.r);
 return B(`data-cq="trofeu:${x.r.d.id}:${x.l.i}" data-m="${MET[x.t]}"`,`<span class="vq-ic">${VI(simb(x.r),23)}</span><span class="info"><strong>${esc(nm)}</strong><small><b>${mn}</b> · ${esc(dShort(x.q))}${pv?` · <span class="vq-pvm">${VI('lock',12)} só você vê</span>`:''}</small></span>${VI('next',16)}`,'vq-row',`${nm}. ${mn}, ${dayLong(x.q)}${pv?'. Só você vê':''}`)}
function meta(r,o={}){const d=r.d,s=estado(r);
 if(!s.next)return s.top?ganho({r,l:s.top,t:s.top.L.t,q:quando(s.top)}):'';
 const L=s.next.L,oc=HIDE&&FIN.has(d.u),p=oc?null:barra(r,L),rg=o.rg||regra(r,L),st=oc?'Valores ocultos':situacao(r,L);
 const pic=s.top?est(s.top.L.t,'',1):VI(simb(r),22);
 const dots=r.lv.length>1?`<span class="vq-graos" aria-hidden="true">${r.lv.map(l=>won(l)?`<i class="on" data-m="${MET[l.L.t]}"></i>`:'<i></i>').join('')}</span>`:'';
 const lab=[d.n,s.top?MN[s.top.L.t]+' conquistado':'',mask(rg),mask(st),r.lv.length>1?`${s.n} de ${r.lv.length} etapas`:'',priv(r)?'Só você vê':''].filter(Boolean).join('. ');
 return B(`data-cq="meta:${d.id}" data-m="${s.top?MET[s.top.L.t]:'aberto'}"`,`<span class="vq-ic">${pic}</span><span class="vq-nota"><span class="vq-nome"><strong>${esc(d.n)}</strong>${dots}</span>${rg?`<small>${esc(mask(rg))}</small>`:''}${p!=null?trackH(p):''}${st?`<small class="vq-st">${esc(mask(st))}</small>`:''}</span>${VI('next',15)}`,'vq-row vq-meta',lab)}
function secretos(rs,f){const n=rs.length;if(!n)return '';const nm=n===1?'Troféu secreto':n+' troféus secretos';
 return B(`data-cq="secreto:${f}" data-m="aberto"`,`<span class="vq-ic">${VI('lock',22)}</span><span class="vq-nota"><span class="vq-nome"><strong>${nm}</strong></span><small>Continue jogando pra descobrir.</small></span>${VI('next',15)}`,'vq-row vq-meta',nm+'. Continue jogando pra descobrir.')}

/* ---------- cartão do nível ---------- */
function heroi(E,list){const lv=E.lvl,tot=list.length,fim=lv.next,faltam=Math.max(0,fim-E.pts),pc=fim>0?cl(E.pts/fim):0;
 const tier=VT.metal?ORD.find(t=>MET[t]===VT.metal):'',sel=tier?list.filter(x=>x.t===tier):list,dq=sel.find(x=>!priv(x.r))||(tier?sel[0]:null)||null;
 let pic;
 if(dq)pic=B(`data-cq="trofeu:${dq.r.d.id}:${dq.l.i}"`,`<span class="vq-base"></span>${est(dq.t)}<i>${VI('sparkle',17)}</i><i>${VI('sparkle',9)}</i><i>${VI('sparkle',10)}</i>`,'vq-tro',`Ver troféu de ${MET[dq.t]}: ${mask(dq.l.L.n)}`);
 else{/* coleção vazia (ou metal ainda sem troféu): mostra a meta, não um prêmio */
  const f=primeira(E,tier||undefined),t=tier||(f?f.l.L.t:'b');
  pic=f?B(`data-cq="meta:${f.r.d.id}"`,`<span class="vq-base"></span>${est(t,'off')}<span class="vq-lk">${VI('lock',17)}</span>`,'vq-tro vazio',`Ver ${tot?'meta':'primeira meta'}: ${f.r.d.n}`)
   :`<span class="vq-tro vazio" aria-hidden="true"><span class="vq-base"></span>${est(t,'off')}<span class="vq-lk">${VI('lock',17)}</span></span>`}
 return `<span class="vq-rank">${VI('checkBadge',17)} Nível ${lv.n}</span><h1>${plural(tot,'troféu','troféus')}</h1><span class="vq-pts">${E.pts} de ${fim} pontos</span>${pic}
 ${trackH(pc,`${E.pts} de ${fim} pontos`)}<span class="vq-depois">Faltam <b>${plural(faltam,'ponto','pontos')}</b> pro nível ${lv.n+1}</span>`}

/* ---------- abas ----------
   Pra que servem os troféus: o programa de benefícios, com marcas parceiras. Ele ainda não abriu, então o texto fala no futuro e não
   promete marca, valor nem data; o link leva pros selos, em Extras, marcados como "Em breve". Troféu privado fica fora dele */
const rodape=t=>`<p class="vq-rodape">${t}</p><div class="vq-teste">${B('data-cq="beneficios"','Ver o que vem aí'+VI('next',16),'vlink')}</div>`;
function colecao(E,list){
 const tiles=`<div class="vq-metais" role="group" aria-label="Filtrar troféus por metal">${ORD.map(t=>{const n=list.filter(x=>x.t===t).length,m=MET[t];
  return B(`data-cq="metal:${m}" data-m="${m}" aria-pressed="${VT.metal===m}"`,`${est(t,n?'':'zero',1)}<strong>${n}</strong><span>${MN[t]}</span>`,'vq-metal',`${MN[t]}, ${plural(n,'troféu','troféus')}`)}).join('')}</div>`;
 if(!list.length&&!VT.metal){const f=primeira(E);
  return tiles+head('Primeira meta')+(f?panel(meta(f.r,{rg:falta(f.r,f.l.L)||undefined}),'vq-itens'):'')+rodape('Seu primeiro troféu sai daqui. Ele fica com você e vai contar pro programa de benefícios da Desatou.')}
 const tier=VT.metal?ORD.find(t=>MET[t]===VT.metal):'',pub=list.filter(x=>!priv(x.r));
 const show=tier?list.filter(x=>x.t===tier):VT.todos?list:pub.slice(0,3);
 const tit=tier?MN[tier]:VT.todos?'Todos os troféus':'Últimos troféus';
 const lnk=tier?['data-cq="metal:limpar"','Limpar filtro']:VT.todos?['data-cq="todos"','Ver recentes']:list.length>show.length?['data-cq="todos"','Ver todos']:['',''];
 let h=tiles+head(tit,lnk[0],lnk[1])+(show.length?panel(show.map(ganho).join(''),'vq-itens'):`<p class="vq-vazio">${tier?'Nenhum troféu de '+VT.metal+' ainda.':'Seus troféus aparecem aqui.'}</p>`);
 if(tier&&!show.length){const f=primeira(E,tier);if(f)h+=head('Rumo '+(tier==='p'||tier==='l'?'à ':'ao ')+VT.metal)+panel(meta(f.r,{rg:falta(f.r,f.l.L)||undefined}),'vq-itens')}
 if(!tier){const q=perto(E);if(q)h+=head('Quase lá','data-cq="aba:1"','Ver metas')+panel(meta(q.r,{rg:falta(q.r,q.l.L)||undefined}),'vq-itens')}
 return h+rodape('Cada passo conta. Os troféus ficam com você e vão contar pro programa de benefícios da Desatou, com marcas parceiras.')}
function metas(E){const gs=grupos(E),sel=VT.grupo&&gs.some(g=>g.f===VT.grupo)?VT.grupo:'';
 let h=`<div class="vq-cat"><label for="cqCat">${esc(sel?gNome(sel):'Todas as categorias')}${VI('down',17)}</label><select id="cqCat" aria-label="Categoria da meta"><option value="">Todas as categorias</option>${gs.map(g=>`<option value="${esc(g.f)}"${sel===g.f?' selected':''}>${esc(gNome(g.f))}</option>`).join('')}</select></div>`;
 for(const g of gs){if(sel&&g.f!==sel)continue;
  const vis=g.rows.filter(r=>!(r.d.sec&&!estado(r).top)),sec=g.rows.filter(r=>r.d.sec&&!estado(r).top);
  const note=g.f==='platina'?'O troféu mais raro reúne três conquistas.':g.f==='cuidado'?'Esses troféus são só seus. Não vão pra perfil, ranking, amigo nem marca nenhuma.':'';
  h+=`<section class="vq-grupo">${sel?'':head(esc(g.t))}${note?`<p class="vq-fine">${note}</p>`:''}${panel(vis.map(r=>meta(r)).join('')+secretos(sec,g.f),'vq-itens')}</section>`}
 return h}
function extras(E){const n=E.lvl.n,fr=cqFrame(n);let on=false;try{on=cqHolo(E)}catch{}
 const nm=firstName(),ini=nm?esc(nm[0].toUpperCase()):VI('user',19);
 const holo=n>=3?`<label class="vrow vq-lib" for="cqHolo"><span class="vq-holo"><i></i></span><span class="info"><strong>Cartões holográficos</strong><small>Brilho nos cartões dos sonhos</small></span><input type="checkbox" class="sw" id="cqHolo" role="switch"${on?' checked':''}></label>`
  :`<div class="vrow vq-lib lk"><span class="vq-holo off"><i></i></span><span class="info"><strong>Cartões holográficos</strong><small>Libera no nível 3</small></span><span class="vq-lkic">${VI('lock',20)}</span></div>`;
 const mold=[['p',5],['o',9],['l',13]].map(([t,lv])=>{const ok=n>=lv,cur=fr===t,m=MET[t];
  return `<div class="vrow vq-lib" data-m="${m}"><span class="vq-frame">${cur?`<span class="vq-ini">${ini}</span>`:''}</span><span class="info"><strong>Moldura ${m}</strong><small>${cur?'No seu nível, no Início':ok?'Liberada no nível '+lv:'Libera no nível '+lv}</small></span>${cur?'<span class="vq-ativa">Ativa</span>':ok?`<span class="vq-okic" aria-label="Liberada">${VI('check',18)}</span>`:`<span class="vq-lkic" aria-label="Bloqueada">${VI('lock',20)}</span>`}</div>`}).join('');
 const SEL=[['Comida','Restaurantes','dinner'],['Roupa','Lojas','bag'],['Viagem','Agências','plane'],['Experiências','Pra sair da rotina','star']]; // só as áreas: prêmio e meta entram quando a regra e o parceiro estiverem fechados
 return head('Desbloqueios')+panel(holo+mold+(window.STORY?window.STORY.linha():''),'vq-itens')+`<div class="vq-teste">${B('data-cq="cartoes"','Ver meus cartões'+VI('next',16),'vlink')}</div>`
  +head('Programa de benefícios').replace('<h2>','<h2 id="vqBen" tabindex="-1">')+`<p class="vq-info">Vem aí: benefícios em marcas parceiras. Suas conquistas vão contar, e as regras chegam junto com o programa.</p><div class="vq-seals">${SEL.map(([a,b,ic],i)=>`<article class="vq-seal" data-cor="${i}" aria-label="${a}, ${b}. Em breve"><span aria-hidden="true">${VI(ic,30)}</span><b>${a}</b><small>${b}</small><em>Em breve</em></article>`).join('')}</div>`
  +`<p class="vq-rodape">Aqui não tem sorteio nem aposta, e os troféus ficam com você.</p>`}
const conteudo=(E,list)=>[colecao,metas,extras][VT.aba](E,list);

/* ---------- a página ---------- */
function pagina(E,list){return `<section class="vq-hero" aria-label="Progresso do nível">${heroi(E,list)}</section><span class="vq-anc" aria-hidden="true"></span>
 <div class="vq-ctl"><div class="vq-seg" role="group" aria-label="Seção de Conquistas">${SEG.map((n,i)=>`<button type="button" data-cq="aba:${i}" aria-pressed="${VT.aba===i}">${n}</button>`).join('')}</div></div>
 <section id="cqConteudo" aria-label="${SEG[VT.aba]}">${conteudo(E,list)}</section>`}
function abrir(){const volta=P.replay,E=cqEval();CQ.st=E;
 V_page('conq','Conquistas',pagina(E,itens(E)),{reopen:abrir,right:eyeBtn()});
 cola();if(volta&&VT.foco)requestAnimationFrame(()=>{const el=sb.querySelector(`[data-cq="${CSS.escape(VT.foco)}"]`);if(el)el.focus({preventScroll:true})})}
conqSheet=function(){Object.assign(VT,{aba:0,metal:'',todos:false,grupo:'',foco:''});abrir()};
function refaz(foco){if(P.key!=='conq'||!sb.querySelector('.vq-hero'))return;const E=cqEval();CQ.st=E;const list=itens(E);
 setH(sb.querySelector('.vq-hero'),heroi(E,list));
 sb.querySelectorAll('.vq-seg button').forEach((b,i)=>b.setAttribute('aria-pressed',String(VT.aba===i)));
 const c=document.getElementById('cqConteudo');if(c){c.setAttribute('aria-label',SEG[VT.aba]);if(setH(c,conteudo(E,list)))V.fill(c)}
 if(foco){const el=sb.querySelector(`[data-cq="${CSS.escape(foco)}"]`)||(foco==='cat'&&document.getElementById('cqCat'));if(el)el.focus({preventScroll:true})}
 cola()}
/* título e abas presos no topo, com fundo só quando o conteúdo passa por baixo */
function cola(){const c=sb.querySelector('.vq-ctl');if(!c)return;const n=sb.querySelector(':scope>.vnav');if(n)n.classList.add('vq-nav');c.classList.toggle('stuck',c.getBoundingClientRect().top<=prende(c)+.5)}
/* o sticky conta a partir da borda de dentro da página (depois da área segura) */
const prende=c=>(parseFloat(getComputedStyle(sh).paddingTop)||0)+(parseFloat(getComputedStyle(c).top)||0);
sh.addEventListener('scroll',()=>{if(P.key==='conq')cola()},{passive:true});
const colaEm=()=>{const a=sb.querySelector('.vq-anc'),c=sb.querySelector('.vq-ctl');if(!a||!c)return 0;return a.getBoundingClientRect().top+sh.scrollTop-prende(c)};
function trocaAba(i,kbd){if(i===VT.aba)return;const y=sh.scrollTop,lim=colaEm();VT.aba=i;VT.metal='';VT.todos=false;VT.grupo='';hap('sel');
 refaz(kbd?'aba:'+i:'');sh.scrollTop=Math.min(y,lim);cola();
 const c=document.getElementById('cqConteudo');if(c&&!calm())c.animate([{opacity:.2,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:300,easing:E_OUT})}

/* ---------- detalhe da meta e do troféu ---------- */
function falaDe(pv){const p=sett().perfil||{},nm=firstName(),c=nm?', '+nm:'';if(pv)return 'Cada passo conta'+c+'.';
 return ({lata:'Mandou bem.',firme:'Cada passo conta'+c+'.',calmo:'No seu tempo'+c+'.',pistola:'Boa pra caralho'+c+'!'})[p.tom||'lata']||'Mandou bem.'}
function deConq(){return P.key==='conq'||(P.key==='conqd'&&P.stack.length>0&&P.stack[P.stack.length-1].key==='conq')}
function detHTML(E){
 const voltar=()=>`<div class="vbottom">${'%PROX%'}${B('data-cq="voltar"',deConq()?(VT.aba===1?'Voltar às metas':'Voltar à coleção'):'Ver minha coleção','vbtn p')}</div>`;
 if(VT.modo==='secreto'){const f=VT.id;
  return {topo:gNome(f),html:`<section class="vq-det busca" data-m="aberto"><div class="vq-show">${est('l','aberto')}<span class="vq-trava">${VI('lock',24)}</span></div>
  <span class="vq-chip">${VI('lock',17)} Secreto</span><h1>Troféu secreto</h1><p class="vq-lead">Continue jogando pra descobrir.</p>${f==='cuidado'?`<p class="vq-pv">${VI('lock',14)} Só você vê esta meta.</p>`:''}</section>`+voltar().replace('%PROX%','')}}
 const r=E.rows.find(x=>x.d.id===VT.id);
 if(!r)return {topo:'Conquista',html:`<section class="vq-det"><h1>Essa conquista não está mais aqui.</h1></section>`+voltar().replace('%PROX%','')};
 const s=estado(r),pv=priv(r);let l=VT.modo==='trofeu'?r.lv[VT.lv]:null;
 if(VT.modo==='trofeu'&&!won(l)){l=null;VT.modo='meta'}
 if(VT.modo==='meta'&&!s.next){l=s.top;VT.modo='trofeu';VT.lv=l?l.i:-1}
 if(VT.modo==='trofeu'&&l){const t=l.L.t,sec=!!r.d.sec;
  const prox=s.next&&!sec?B('data-cq="proxima"','Ver próxima meta','vbtn s'):'',st=window.STORY&&window.STORY.dados(r,l);
  /* dá pra compartilhar: o fechar do alto já volta pra coleção, então aqui embaixo ficam só dois botões */
  const pe=st?`<div class="vbottom">${prox||B('data-cq="voltar"',deConq()?'Voltar à coleção':'Ver minha coleção','vbtn s')}${B('data-cq="compartilhar"',VI('share',21)+'Compartilhar'+mais(st),'vbtn p')}</div>`:voltar().replace('%PROX%',prox);
  return {topo:'Conquista',html:`<section class="vq-det ganhou" data-m="${MET[t]}"><div class="vq-show">${est(t)}${spark(12)}</div>
  <span class="vq-chip">${VI('checkBadge',17)} ${sec?'Troféu secreto de ':'Troféu de '}${MET[t]}</span><h1>${esc(mask(l.L.n))}</h1><p class="vq-lead">${esc(mask(dsc(l.L)))}</p>
  <p class="vq-fala">Desbloqueado em ${esc(dayLong(quando(l)))}. ${esc(falaDe(pv))}</p>${pv?`<p class="vq-pv">${VI('lock',14)} Só você vê este troféu.</p>`:''}</section>`+pe}}
 const L=s.next.L,t=L.t,oc=HIDE&&FIN.has(r.d.u),p=oc?null:barra(r,L),st=oc?'Valores ocultos':situacao(r,L);
 const lead=r.d.id==='platina'?'Quite as dívidas, pague a fatura inteira e complete sua reserva.':regra(r,L);
 const plat=r.d.id==='platina'?`<ul class="vq-plat">${PLAT.map(([k,n])=>{const ok=!!(r.m&&r.m.has&&r.m.has(k));return `<li class="${ok?'ok':''}">${VI(ok?'checkBadge':'target',18)}<span>${n}</span><em>${ok?'Feito':'Falta'}</em></li>`}).join('')}</ul>`:'';
 return {topo:gNome(r.d.f),html:`<section class="vq-det busca" data-m="${MET[t]}"><div class="vq-show">${est(t)}<span class="vq-trava">${VI('lock',24)}</span></div>
  <span class="vq-chip">${VI('target',17)} Meta de ${MET[t]}</span><h1>${esc(r.d.n)}</h1><p class="vq-lead">${esc(mask(lead))}</p>
  ${p!=null?trackH(p,r.d.n):''}${st&&!plat?`<small class="vq-st">${esc(mask(st))}</small>`:''}${plat}
  ${s.top?`<span class="vq-possui">${est(s.top.L.t,'',1)} Você já ganhou ${art(s.top.L.t)}.</span>`:''}${pv?`<p class="vq-pv">${VI('lock',14)} Só você vê esta meta.</p>`:''}</section>`+voltar().replace('%PROX%','')}}
function detalhe(){const E=cqEval();CQ.st=E;const d=detHTML(E);
 V_page('conqd',d.topo,d.html,{reopen:detalhe,right:eyeBtn()});
 const n=sb.querySelector(':scope>.vnav');if(n){n.classList.add('cqd');const b=n.querySelector('[data-vback]');if(b){b.innerHTML=VI('close',22);b.setAttribute('aria-label','Fechar')}}
 const sec=sb.querySelector('.vq-det');if(sec&&!calm()){const im=sec.querySelector('.vq-show .vq-d');if(im&&sec.classList.contains('ganhou'))giro(im,sec.dataset.m,1,true);if(im)im.animate([{opacity:.45,transform:'translateY(6px) scale(.96)'},{opacity:sec.classList.contains('busca')?.5:1,transform:'none'}],{duration:420,easing:E_OUT})}
 if(VT.kbd)requestAnimationFrame(()=>{const b=sb.querySelector('.vnav [data-vback]');if(b)b.focus({preventScroll:true})})}
function abreDet(id,modo,lv,foco){VT.id=id;VT.modo=modo;VT.lv=lv==null?-1:+lv;VT.foco=foco||'';detalhe()}

/* ---------- toques ---------- */
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-cq]');if(!t)return;e.preventDefault();e.stopImmediatePropagation();
 VT.kbd=e.detail===0;const a=t.dataset.cq,[k,x,y]=a.split(':');
 if(k==='aba'){trocaAba(+x,VT.kbd);return}
 if(k==='beneficios'){trocaAba(2);const e=document.getElementById('vqBen'),c=sb.querySelector('.vq-ctl');if(!e)return; // Extras, já no programa, logo embaixo das abas
  sh.scrollTo({top:sh.scrollTop+e.getBoundingClientRect().top-(c?(parseFloat(getComputedStyle(c).top)||0)+c.offsetHeight:0)-14,behavior:calm()?'auto':'smooth'});e.focus({preventScroll:true});return}
 if(k==='metal'){VT.metal=x==='limpar'||VT.metal===x?'':x;VT.todos=false;hap('sel');refaz(x==='limpar'?'aba:0':a);return}
 if(k==='todos'){VT.todos=!VT.todos;hap('sel');refaz(a);return}
 if(k==='trofeu'){hap('leve');abreDet(x,'trofeu',y,a);return}
 if(k==='meta'){hap('leve');abreDet(x,'meta',null,a);return}
 if(k==='secreto'){hap('leve');abreDet(x,'secreto',null,a);return}
 if(k==='proxima'){VT.modo='meta';hap('sel');detalhe();return}
 if(k==='compartilhar'){const E=CQ.st||cqEval(),r=E.rows.find(q=>q.d.id===VT.id),l=r&&r.lv[VT.lv];hap('leve');if(l)window.STORY.abrir(window.STORY.dados(r,l));return}
 if(k==='voltar'){if(deConq()){back();return}VT.aba=0;VT.metal='';VT.todos=false;VT.foco='';P.key='conq';abrir();V.cascade([...sb.children].slice(1),{dist:12,dur:380});return}
 if(k==='cartoes'){hap('leve');boardSheet();return}
},true);
document.addEventListener('change',e=>{if(e.target.id!=='cqCat')return;VT.grupo=e.target.value;hap('sel');refaz('cat')});
document.addEventListener('keydown',e=>{const s=e.target.closest&&e.target.closest('.vq-seg');if(!s||!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();trocaAba((VT.aba+(e.key==='ArrowRight'?1:2))%3,true)});
/* foco pelo teclado nunca fica escondido atrás do título e das abas */
sb.addEventListener('focusin',e=>{if(P.key!=='conq'||!e.target.closest('#cqConteudo')||!e.target.matches(':focus-visible'))return;const c=sb.querySelector('.vq-ctl');if(!c)return;const o=c.getBoundingClientRect().bottom-e.target.getBoundingClientRect().top;if(o>0)sh.scrollTop-=o+12});

/* olhinho e dados novos: a vitrine e o detalhe se refazem no lugar */
const ah=applyHide;applyHide=function(){ah();if(!sh.classList.contains('on'))return;const y=sh.scrollTop;if(P.key==='conq'){refaz();sh.scrollTop=y;cola()}else if(P.key==='conqd'){detalhe();sh.scrollTop=y}};
const rc=renderConq;renderConq=function(){rc();try{if(sh.classList.contains('on')&&P.key==='conq'&&!document.querySelector('.vghost'))refaz()}catch(x){console.warn('conquistas',x)}};

/* ---------- aviso de bronze e prata: o d compacto no lugar da taça ---------- */
{const pop=document.getElementById('cqPop');if(pop)new MutationObserver(()=>{const md=pop.querySelector('.cq-md');if(!md)return;const k=(/--tg:var\(--t([bpol])\)/.exec(md.getAttribute('style')||'')||[])[1]||'o';
 const ic=document.createElement('span');ic.className='cqp-ic';ic.dataset.m=MET[k];ic.innerHTML=VI('trophy',25);md.replaceWith(ic)}).observe(pop,{childList:true})}

/* ---------- o giro 3D: 96 quadros feitos no Blender, um a cada 3,75° ----------
   Os quadros chegam do grosso pro fino, então o giro já funciona com poucos. Se faltar
   internet, fica a imagem parada. Com "Reduzir movimento" não gira nem baixa nada. */
const GN=96,GQ={};
function giroCarga(m){if(GQ[m])return GQ[m];const g=GQ[m]={f:new Array(GN),n:0,base:null},ord=[],vis=new Set();
 for(const p of [8,4,2,1])for(let i=0;i<GN;i+=p)if(!vis.has(i)){vis.add(i);ord.push(i)}
 let at=0,vivos=0;let ok;g.base=new Promise(r=>ok=r);
 const mais=()=>{while(vivos<6&&at<ord.length){const i=ord[at++],im=new Image();vivos++;
  const fim=bom=>{vivos--;if(bom){g.f[i]=im;g.n++}if(g.n>=24)ok(true);if(at>=ord.length&&!vivos){ok(g.n>=24);if(g.n<24)delete GQ[m]}mais()};
  im.onload=()=>(im.decode?im.decode():Promise.resolve()).then(()=>fim(true),()=>fim(true));im.onerror=()=>fim(false);
  im.src=`/marca/trofeus/giro/${m}/${String(i).padStart(2,'0')}.webp`}};
 mais();return g}
/* im: a imagem parada; voltas: quantas dá ao entrar; segue: continua girando devagar */
function giro(im,m,voltas,segue){if(calm()||!im)return()=>{};let ativo=true,raf=0,cv=null;const g=giroCarga(m);
 const para=()=>{ativo=false;cancelAnimationFrame(raf);if(cv){cv.remove();cv=null}im.style.visibility=''};
 g.base.then(bom=>{if(!bom||!ativo||!im.isConnected)return;
  cv=document.createElement('canvas');cv.className='cq-giro';cv.width=cv.height=600;cv.setAttribute('aria-hidden','true');
  const x=cv.getContext('2d');x.imageSmoothingQuality='high';let t0=0,foi=-1;const E=1500+voltas*350,VOLTA=5200;
  const pinta=a=>{let i=((Math.round(a*GN)%GN)+GN)%GN,k=0;while(!g.f[i]&&k<8){i=(i+GN-1)%GN;k++}if(!g.f[i]||i===foi)return;foi=i;x.clearRect(0,0,600,600);x.drawImage(g.f[i],0,0,600,600)};
  pinta(0);if(foi<0)return;im.after(cv);im.style.visibility='hidden';
  /* a entrada desacelera até a velocidade do giro lento, sem tranco */
  const v=segue?E/VOLTA:0,tot=voltas;
  const passo=now=>{if(!ativo)return;if(!im.isConnected){para();return}t0=t0||now;const t=now-t0,u=Math.min(1,t/E);
   let a;if(t<E){const q=1-Math.pow(1-u,3);a=q*(tot-v)+u*v}else a=tot+(segue?(t-E)/VOLTA:0);
   pinta(a);if(t<E||segue)raf=requestAnimationFrame(passo);else{raf=0;para()}};
  raf=requestAnimationFrame(passo)});
 return para}

/* ---------- a comemoração: o troféu entra sozinho, como um filme curto ---------- */
const CV={on:false,el:null,tm:[],raf:0,P:[],o:null,row:null,fase:'',dpr:1,last:0,amb:0,cx:0,cy:0};
const later=(f,ms)=>{CV.tm.push(setTimeout(f,ms))};
const limpa=()=>{CV.tm.forEach(clearTimeout);CV.tm=[]};
function cvEl(){if(CV.el)return CV.el;const r=document.createElement('div');r.id='cqv';r.className='cqv';r.hidden=true;
 r.setAttribute('role','dialog');r.setAttribute('aria-modal','true');r.setAttribute('aria-labelledby','cqvT');r.tabIndex=-1;
 r.innerHTML=`<div class="cqv-bg" aria-hidden="true"><i class="cqv-flash"></i></div><canvas class="cqv-fx" aria-hidden="true"></canvas>
 <div class="cqv-top"><button type="button" class="vr" data-cqv="x" aria-label="Fechar">${VI('close',22)}</button><span>Troféu desbloqueado</span><span class="sp"></span></div>
 <div class="cqv-intro" aria-hidden="true"><span class="cqv-orb"></span><b>Você desbloqueou um troféu</b><small>Alguma coisa muito boa aconteceu.</small></div>
 <div class="cqv-stage" aria-hidden="true"><div class="cqv-show"><img class="cqv-d" alt="" draggable="false"><span class="cqv-sheen"></span>${spark(12)}</div></div>
 <div class="cqv-info"><span class="vq-chip cqv-chip"></span><h1 id="cqvT"></h1><p class="cqv-lead"></p><p class="cqv-fala"></p>
  <div class="cqv-lv" hidden><b></b><span class="vtrack"><i></i></span><em></em></div><div class="cqv-btns"></div></div>
 <p class="cqv-sr" aria-live="assertive"></p>`;
 document.body.appendChild(r);
 r.addEventListener('click',e=>{const b=e.target.closest('[data-cqv]');if(b){e.preventDefault();e.stopPropagation();cvAcao(b.dataset.cqv);return}if(CV.fase==='intro')cvRevela()});
 r.addEventListener('keydown',e=>{if(e.key!=='Tab')return;const f=[...r.querySelectorAll('button:not([hidden])')].filter(b=>b.offsetParent!==null);if(!f.length)return;const i=f.indexOf(document.activeElement);
  if(i<0){e.preventDefault();(e.shiftKey?f[f.length-1]:f[0]).focus()}else if(e.shiftKey&&i===0){e.preventDefault();f[f.length-1].focus()}else if(!e.shiftKey&&i===f.length-1){e.preventDefault();f[0].focus()}});
 addEventListener('resize',()=>{if(CV.on)cvTam()});
 return CV.el=r}
function cvTam(){const c=CV.el.querySelector('.cqv-fx'),d=Math.min(2,devicePixelRatio||1);CV.dpr=d;c.width=Math.round(innerWidth*d);c.height=Math.round(innerHeight*d);
 const b=CV.el.querySelector('.cqv-show').getBoundingClientRect();CV.cx=(b.left+b.width/2)*d;CV.cy=(b.top+b.height*.46)*d}
const COR={platina:['#cebbff','#8f5dff'],ouro:['#ffce86','#d78e43'],prata:['#c7dafa','#7ba5cf'],bronze:['#ffad91','#d46449']};
function cvBurst(n,pow){const d=CV.dpr,m=CV.el.dataset.m,cs=[COR[m][0],COR[m][1],'#ffffff','#ceb7ff','#f3eaff',COR[m][0]];
 for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,v=(1.6+Math.random()*pow)*d;CV.P.push({x:CV.cx,y:CV.cy,vx:Math.cos(a)*v,vy:Math.sin(a)*v-1.8*d,life:1.2+Math.random()*1.6,age:0,s:(.8+Math.random()*2.4)*d,c:cs[(Math.random()*cs.length)|0],tw:Math.random()*9})}
 if(!CV.raf){CV.last=0;CV.raf=requestAnimationFrame(cvLoop)}}
function cvLoop(now){if(!CV.on){CV.raf=0;return}const c=CV.el.querySelector('.cqv-fx'),x=c.getContext('2d'),d=CV.dpr,m=CV.el.dataset.m,dt=Math.min(.05,(now-(CV.last||now))/1000);CV.last=now;
 x.clearRect(0,0,c.width,c.height);
 if(CV.amb>now&&CV.P.length<170&&Math.random()<.3)CV.P.push({x:Math.random()*c.width,y:-10,vx:(Math.random()-.5)*.4*d,vy:(.5+Math.random()*1.1)*d,life:8,age:0,s:(.6+Math.random()*1.7)*d,c:Math.random()<.5?COR[m][0]:'#ffffff',tw:Math.random()*9,slow:1});
 for(let i=CV.P.length-1;i>=0;i--){const p=CV.P[i];p.age+=dt;if(p.age>p.life||p.y>c.height+20){CV.P.splice(i,1);continue}
  if(!p.slow){p.vy+=.15*d;p.vx*=.985;p.vy*=.985}p.x+=p.vx;p.y+=p.vy;const tw=.55+.45*Math.sin(p.age*14+p.tw),al=Math.min(1,(p.life-p.age)*1.5)*tw;
  x.globalAlpha=al;x.fillStyle=p.c;x.beginPath();x.arc(p.x,p.y,p.s*(.7+tw*.5),0,Math.PI*2);x.fill();if(p.s>2*d&&tw>.9){x.fillRect(p.x-p.s*3,p.y-.5*d,p.s*6,d);x.fillRect(p.x-.5*d,p.y-p.s*3,d,p.s*6)}}
 x.globalAlpha=1;CV.raf=CV.P.length||CV.amb>now?requestAnimationFrame(cvLoop):0}
function cvShow(o){const r=cvEl();limpa();cancelAnimationFrame(CV.raf);CV.raf=0;CV.P=[];
 let E=null;try{E=CQ.st||cqEval()}catch{}
 const row=E?E.rows.find(x=>x.lv.some(l=>l.L.n===o.n)):null,t=o.t in MET?o.t:'o',m=MET[t],pv=priv(row),sec=!!(row&&row.d.sec);
 if(CV.giro){CV.giro();CV.giro=null}Object.assign(CV,{on:true,o,row,fase:'intro',m,calma:pv});if(!calm())giroCarga(m);r.dataset.m=m;r.classList.remove('rev','sai','float','up');r.classList.toggle('calma',pv);
 const im=r.querySelector('.cqv-d');im.src=TROF(t);r.querySelector('.cqv-sheen').style.setProperty('--msk',`url(${TROF(t)})`);
 r.querySelector('.cqv-chip').innerHTML=VI('checkBadge',17)+' '+esc(o.tierLabel||((sec?'Troféu secreto de ':'Troféu de ')+m));
 r.querySelector('#cqvT').textContent=mask(o.n||'');r.querySelector('.cqv-lead').textContent=mask(o.d||'');
 r.querySelector('.cqv-fala').textContent=(pv?'Só você vê este troféu. ':'')+falaDe(pv);
 const lvEl=r.querySelector('.cqv-lv');lvEl.hidden=!o.lv;
 if(o.lv){lvEl.querySelector('b').textContent='Nível '+(o.lv.up?o.lv.n-1:o.lv.n);lvEl.querySelector('em').textContent='+'+plural(o.lv.pt,'ponto','pontos');const i=lvEl.querySelector('.vtrack i');i.style.transition='none';i.style.setProperty('--w',(o.lv.from*100).toFixed(1)+'%');void i.offsetWidth;i.style.transition=''}
 const st=row?estado(row):null;
 const nv=row&&row.lv.find(l=>l.L.n===o.n),bp=st&&st.next&&!sec?B('data-cqv="prox"','Ver próxima meta','vbtn s'):'';CV.st=window.STORY&&nv?window.STORY.dados(row,nv):null;
 r.querySelector('.cqv-btns').innerHTML=CV.st?(bp||B('data-cqv="ver"','Ver conquistas','vbtn s'))+B('data-cqv="share"',VI('share',21)+'Compartilhar'+mais(CV.st),'vbtn p'):bp+B('data-cqv="ver"','Ver conquistas','vbtn p');
 r.querySelector('.cqv-sr').textContent='';
 r.hidden=false;document.documentElement.classList.add('cqvon');try{T3S.on=true}catch{}
 cvTam();
 if(!calm())r.animate([{opacity:0},{opacity:1}],{duration:260,easing:E_OUT});
 try{t3Som('reveal')}catch{}
 const ready=im.decode?im.decode().catch(()=>{}):Promise.resolve(),t0=performance.now();
 CV.prev=document.activeElement&&document.activeElement!==document.body?document.activeElement:null;r.focus({preventScroll:true});
 ready.then(()=>{if(!CV.on||CV.fase!=='intro')return;later(cvRevela,Math.max(0,(calm()?500:1550)-(performance.now()-t0)))});
 later(()=>{if(CV.on&&CV.fase==='intro')cvRevela()},3200)}
function cvRevela(){if(!CV.on||CV.fase!=='intro')return;CV.fase='show';limpa();const r=CV.el,pv=r.classList.contains('calma'),o=CV.o;
 r.classList.add('rev');cvTam();
 r.querySelector('.cqv-sr').textContent=`${r.querySelector('.cqv-chip').textContent.trim()} desbloqueado: ${r.querySelector('#cqvT').textContent}`;
 const show=r.querySelector('.cqv-show'),info=[...r.querySelector('.cqv-info').children].filter(x=>!x.hidden);
 const fim=()=>{};
 if(calm()){if(o.lv){const i=r.querySelector('.cqv-lv .vtrack i');i.style.setProperty('--w',(o.lv.to*100).toFixed(1)+'%');if(o.lv.up)r.querySelector('.cqv-lv b').textContent='Nível '+o.lv.n}hap('ok');fim();return}
 const fl=r.querySelector('.cqv-flash');fl.animate([{opacity:0},{opacity:pv?.45:1,offset:.14},{opacity:0}],{duration:620,easing:'ease-out'});
 show.animate([{opacity:0,transform:'translateY(44px) scale(.58) rotate(-9deg)'},{opacity:1,offset:.3},{opacity:1,transform:'none'}],{duration:960,easing:POP,fill:'backwards'});
 CV.giro=giro(r.querySelector('.cqv-d'),CV.m,pv?1:2,true);r.classList.toggle('gira',!!CV.giro);
 cvBurst(pv?40:150,pv?7:13);
 later(()=>{hap('ok');if(!pv){const st=r.querySelector('.cqv-stage');st.animate([{transform:'none'},{transform:'translate(4px,-3px)'},{transform:'translate(-4px,2px)'},{transform:'translate(3px,3px)'},{transform:'translate(-2px,-2px)'},{transform:'none'}],{duration:300,easing:'linear'});cvBurst(70,7);CV.amb=performance.now()+3200}},230);
 info.forEach((el,j)=>el.animate([{opacity:0,transform:'translateY(16px)'},{opacity:1,transform:'none'}],{duration:560,delay:420+j*70,easing:E_OUT,fill:'backwards'}));
 later(()=>r.classList.add('float'),1100);
 if(o.lv){const lv=o.lv,b=r.querySelector('.cqv-lv b'),i=r.querySelector('.cqv-lv .vtrack i');
  later(()=>i.style.setProperty('--w',(lv.up?100:lv.to*100).toFixed(1)+'%'),900);
  if(lv.up)later(()=>{b.textContent='Nível '+lv.n;i.style.transition='none';i.style.setProperty('--w','0%');void i.offsetWidth;i.style.transition='';i.style.setProperty('--w',(lv.to*100).toFixed(1)+'%');
   r.querySelector('.cqv-lv').animate([{transform:'none'},{transform:'scale(1.05)'},{transform:'none'}],{duration:460,easing:E_OUT});try{t3Som('level')}catch{}hap('sel')},2000)}
 later(fim,700)}
function cvFecha(then){if(!CV.on)return;CV.on=false;limpa();cancelAnimationFrame(CV.raf);CV.raf=0;CV.P=[];CV.amb=0;const r=CV.el;let a=null;
 const done=()=>{if(CV.giro){CV.giro();CV.giro=null}r.classList.remove('gira');r.hidden=true;if(a)a.cancel();r.classList.remove('rev','sai','float','up');document.documentElement.classList.remove('cqvon');try{T3S.on=false}catch{}
  const cb=CV.o&&CV.o.onClose,prev=CV.prev;CV.o=null;CV.prev=null;try{cb&&cb()}catch(x){console.warn(x)}
  if(then){try{then()}catch(x){console.warn(x)}}else if(prev&&prev.isConnected&&prev.focus)prev.focus({preventScroll:true})};
 if(calm())done();else{a=r.animate([{opacity:1},{opacity:0}],{duration:220,easing:E_OUT,fill:'forwards'});a.finished.then(done,done)}}
function cvAcao(k){const row=CV.row;
 if(k==='x'){cvFecha();return}
 if(k==='ver'){cvFecha(()=>{VT.aba=0;VT.metal='';VT.todos=false;VT.foco='';abrir()});return}
 /* os outros troféus da fila esperam a pessoa terminar de compartilhar este */
 if(k==='share'&&CV.st){const d=CV.st,fim=CV.o&&CV.o.onClose;if(CV.o)CV.o.onClose=null;cvFecha(()=>window.STORY.abrir(d,fim));return}
 if(k==='prox'&&row){const id=row.d.id;cvFecha(()=>{VT.aba=1;abreDet(id,'meta')});return}}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&CV.on){e.preventDefault();e.stopImmediatePropagation();cvFecha()}},true);
trofeuShow=function(o){return cvShow(o)};
if(window.GWdev)window.GWdev.festa=o=>cvShow(o);
})();
