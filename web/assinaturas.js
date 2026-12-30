/* ================= DESATOU · Movimentações: Extrato e Assinaturas =================
   A página Movimentações tem duas abas: Extrato (a lista do mês, do web/violeta.js) e Assinaturas. Quem acha o que cobra todo mês é a
   caça do web/caca.js (CACA.cacar); aqui fica o que a pessoa vê e decide.
     Assinaturas   quanto dá por mês e por ano, a escada (de pouquinho em pouquinho), e cada uma no seu grupo: pra decidir, pra cortar,
                   as que ficam e as canceladas
     uma delas     o preço em um ano, a pergunta do uso, o que o Dito acha, o que eu vi (já pagou, próxima cobrança, preço que mudou,
                   outra do mesmo tipo), o que esse dinheiro faz pela dívida e pelo sonho, e cortar, com o passo a passo
     revisão       uma por uma, de 3 em 3 meses. Quem lembra é o Dito, no Início, e o aviso no celular (src/worker.js)
   O app não sabe se a pessoa abre o serviço, por isso pergunta. E não cancela nada: mostra onde.
   settings.assin guarda a resposta de cada uma ({r, u, at, n, v, t}); settings.assinRev, o dia da última revisão inteira. */
(function(){const V=window.VIO,D=window.DA,K=window.CACA;if(!V||!D||!K)return;
const {VI,B,hap,calm,money,PG,P,sh,sb,dayLong,diaMes,panel,row,E_VEM}=V,{grana,cx,ico,linha,bot,titulo,abas,dobra,ajuda,pagina,aqui,foca}=D,$=id=>document.getElementById(id);

/* ---------- os tipos: o nome, o ícone, a cor e como o Dito fala deles ---------- */
const TIPO={video:{n:'Streaming',ic:'play',c:'#d7a8ff',de:'de streaming'},musica:{n:'Música',ic:'music',c:'#7ddfc8',de:'de música'},nuvem:{n:'Espaço na nuvem',ic:'cloud',c:'#8fd3ff',de:'de nuvem'},academia:{n:'Academia',ic:'gym',c:'#f7aa81',de:'de academia'},
 jogo:{n:'Jogos',ic:'game',c:'#ff9cbd',de:'de jogo'},app:{n:'Aplicativo',ic:'apps',c:'#c5adff'},loja:{n:'Loja de apps',ic:'apps',c:'#c5adff'},estudo:{n:'Estudo e leitura',ic:'book',c:'#a6e3a1'},clube:{n:'Clube de vantagens',ic:'tag',c:'#ffc48a',de:'de clube'},
 seguro:{n:'Seguro',ic:'shield',c:'#9bafff'},relac:{n:'Relacionamento',ic:'heart',c:'#ffb3c7',de:'de relacionamento'},outro:{n:'Cobra todo mês',ic:'repeat',c:'#c5adff'}};
const tipoDe=x=>TIPO[x.tipo]||TIPO.outro;
const icone=(x,c='')=>`<span class="da-i as-i${c?' '+c:''}" style="color:${tipoDe(x).c}">${VI(tipoDe(x).ic,22)}</span>`;

/* ---------- a lista ---------- */
const anual=v=>V.hide()?D.oculto():'R$\u00a0'+Math.round(v).toLocaleString('pt-BR'); // o ano, sem centavos, pra caber na linha
const hoje=()=>TODAY,mais=K.maisMes,cent=v=>Math.round(v*100)/100,soma=(l,f)=>cent(l.reduce((a,x)=>a+f(x),0));
/* a revisão é de tudo junto: 3 meses depois da última, o que a pessoa disse que fica volta pra pergunta */
function revisao(){const s=S.settings||{},ats=Object.entries(s.assin||{}).filter(([k,x])=>k[0]==='s'&&/^(usa|corta|cortei)$/.test(x.r)).map(([,x])=>x.at),u=s.assinRev||(ats.length?ymd(new Date(Math.max(...ats))):'');if(!u)return null;const p=mais(u,3);return {ult:u,prox:p,venceu:p<=hoje()}}
function est(x){const r=x.r;if(!r||!r.r)return 'rever';if(r.r==='nao'||r.r==='corta')return r.r;if(r.r==='cortei')return x.ultima>ymd(new Date(r.at))?'voltou':'fora';const v=revisao();return v&&v.venceu&&ymd(new Date(r.at))<v.prox?'rever':'fica'}
const todas=()=>K.cacar().subs.map(x=>({...x,t:tipoDe(x),r:K.respDe(x)})).map(x=>({...x,e:est(x)})).filter(x=>x.e!=='nao');
const acha=id=>todas().find(x=>x.id===id)||null;
/* cancelada que parou de cobrar some da caça, mas continua contada como dinheiro de volta (por um ano) */
function antigas(l){const a=K.RESP();return Object.entries(a).filter(([k,x])=>k[0]==='s'&&x.r==='cortei'&&x.v>0&&x.n&&Date.now()-x.at<366*864e5&&!l.some(y=>y.id===k||y.loja===k.split('|')[1]&&Math.abs(y.cobra-x.v)/x.v<=.12)).map(([k,x])=>({id:k,nome:x.n,tipo:x.t||'outro',v:x.an?cent(x.v/12):x.v,va:x.an?x.v:cent(x.v*12),at:x.at,velha:1}))}
const paga=l=>l.filter(x=>x.e!=='fora');
/* o que espera resposta; venceu: é a revisão dos 3 meses, não uma assinatura nova */
function rever(){const b=S.bank;if(!b||b.status!=='ok'||b.fonte==='manual')return {l:[],venceu:false};const l=todas().filter(x=>x.e==='rever'),v=revisao();return {l,venceu:!!(v&&v.venceu&&l.some(x=>x.r&&x.r.r))}}
/* a movimentação é de uma assinatura? */
function daTx(t){const id=K.cacar().de.get(String(t.transaction_id||t.id||''));if(!id)return null;const x=K.cacar().subs.find(y=>y.id===id);if(!x)return null;const r=K.respDe(x);return r&&r.r==='nao'?null:{...x,t:tipoDe(x)}}

/* ---------- a aba ---------- */
/* a escada: da menor pra maior, cada degrau começa onde o outro parou. É a conta crescendo de pouquinho em pouquinho */
function escada(l){const ls=[...l].sort((a,b)=>a.v-b.v),T=soma(ls,x=>x.v),n=ls.length;if(n<2||!(T>0))return '';let ac=0;
 const juntos=n>12?ls.slice(0,n-11):[],ds=juntos.length?[{v:soma(juntos,x=>x.v),t:TIPO.outro,nome:juntos.length+' menores'},...ls.slice(n-11)]:ls;
 const col=ds.map(x=>{const a=ac/T*100;ac+=x.v;return `<span class="as-d" style="--c:${x.t.c}"><span class="as-dg">${V.hide()?'':`<i style="height:${a.toFixed(2)}%"></i><b style="height:${Math.max(2.2,x.v/T*100).toFixed(2)}%"></b>`}</span>${VI(x.t.ic,15)}</span>`}).join('');
 // a frase: quantas são pequenas, e quanto elas dão juntas
 const peq=ls.filter(x=>x.v<=40),p=soma(peq,x=>x.v),top=ls[n-1],fr=V.hide()?`${n} assinaturas, da menor pra maior.`:peq.length>1&&peq.length<n?`${peq.length} custam até ${grana(peq[peq.length-1].v)} cada. Juntas, já dão <b>${grana(p)}</b> por mês.`:`A maior é ${esc(top.nome)}: ${Math.round(top.v/T*100)}% de tudo.`;
 return cx(`<h2 class="h3">De pouquinho em pouquinho</h2><div class="as-esc" style="--n:${ds.length}" role="img" aria-label="${esc(V.hide()?'Valores escondidos':ds.map(x=>x.nome+', '+V.cash(x.v)).join('; '))}">${col}</div><p class="da-p">${fr}</p>`,'f p gap as-esca','sobe')}
const dia=x=>pd(x.ultima).getDate(),vespera=iso=>{const d=pd(iso);d.setDate(d.getDate()-1);return ymd(d)};
const usoTxt=x=>{const u=x.r&&x.r.u,c=x.tipo==='academia';return u==='semana'?(c?'Você vai toda semana':/nuvem|seguro/.test(x.tipo)?'Você precisa':'Você usa toda semana'):u==='mes'?(c?'Você vai pouco':'Você usa pouco'):u==='nada'?'Você quase não usa':'Você vai manter'};
const subiu=x=>x.mudou&&x.v>x.mudou.de?Math.round((x.cobra/x.mudou.de-1)*100):0;
function li(x){const d=x.anual?'1 vez por ano, em '+MES[pd(x.prox).getMonth()].toLowerCase():'dia '+dia(x),up=subiu(x);
 const s=x.e==='voltou'?`<b class="late">Cobrou de novo em ${esc(diaMes(x.ultima))}</b>`:x.e==='corta'?(x.prox>hoje()?'Cancele até '+esc(diaMes(vespera(x.prox))):'Cobra por esses dias'):x.e==='fica'?esc(usoTxt(x)):x.e==='fora'?'Cancelada em '+esc(diaMes(ymd(new Date(x.r?x.r.at:x.at)))):`${esc(x.t.n==='Cobra todo mês'?'Todo '+d:x.t.n+' · '+d)}${up>=3&&!V.hide()?` · <b class="late">subiu ${up}%</b>`:''}`;
 return linha(`data-assin="${esc(x.id)}"`,icone(x),esc(x.nome),s,{v:`${grana(x.v)}<small>${anual(x.va)}/ano</small>`,vc:'as-v'})}
const vel=x=>`<div class="da-l">${icone(x)}<span class="da-g"><span class="da-t">${esc(x.nome)}</span><span class="da-s">Cancelada em ${esc(diaMes(ymd(new Date(x.at))))}</span></span><span class="da-v as-v m">+${grana(x.v)}<small>por mês</small></span></div>`;
/* cobrada em dobro: a mesma loja, o mesmo valor, no mesmo dia */
function dobro(x){const r=K.RESP()[x.id],sim=r&&r.r==='dobro';return cx(`<div class="da-ld">${ico('card','c')}<div><h2 class="h3">${esc(x.nome)}</h2><span class="da-s">${x.n} cobranças iguais em ${esc(dayLong(x.dia))}${x.cartao?', no cartão':''}</span></div><b class="as-dv">${x.n} × ${grana(x.v)}</b></div>${sim?'<p class="da-p">Peça o estorno pra loja ou conteste a cobrança no app do banco. Guarde o comprovante.</p>':`<div class="da-dois">${bot(`data-asd="dobro" data-id="${esc(x.id)}"`,'Foi em dobro','s')}${bot(`data-asd="ok" data-id="${esc(x.id)}"`,'Tá certo','s')}</div>`}`,'p mt','sobe')}
const semBanco=()=>`<div class="da-zero as-zero"><img src="/dito/m/${ditoCara('confere')}.webp" alt="" draggable="false"><h1 class="ftitle" tabindex="-1">Ainda não vi suas assinaturas</h1><p class="da-p">Conecte o banco ou mande o extrato. Eu acho o que cobra todo mês e te mostro quanto dá no ano.</p></div><div class="da-fim">${bot('data-vpage="conectar"','Conectar ou mandar extrato')}</div>`;
function aba(){const b=S.bank;if(b.status==='loading'||b.status==='idle')return espera();if(b.status!=='ok'||b.fonte==='manual')return semBanco();
 const lendo=b.fonte==='pluggy'&&!S.histOk;if(lendo)K.hist(()=>refaz());
 const l=todas(),r=K.RESP(),dd=K.cacar().dups.filter(x=>!r[x.id]||r[x.id].r==='dobro');if(lendo&&!l.length)return espera();
 const pg=paga(l),T=soma(pg,x=>x.v),A=soma(pg,x=>x.va),g=e=>l.filter(x=>x.e===e),rev=g('rever'),cor=[...g('voltou'),...g('corta')],fic=g('fica'),fora=[...g('fora').map(x=>({...x,at:x.r.at})),...antigas(l)].sort((a,b)=>b.at-a.at),rv=revisao(),dob=dd.length?titulo('Cobrou duas vezes?')+dd.map(dobro).join(''):'';
 const renda=+((sett().perfil||{}).renda)||0,pc=renda>0&&!V.hide()?Math.round(T/renda*100):0,sec=(t,n,h)=>`<div class="da-h"><h2>${t}</h2><span class="dim">${n}</span></div>${h}`;
 const cort=soma(g('corta'),x=>x.v),volta=soma(fora,x=>x.v);
 if(!pg.length&&!fora.length)return dob+`<div class="da-zero as-zero"><img src="/dito/m/${ditoCara('confere')}.webp" alt="" draggable="false"><h2>Nada cobrando todo mês por aqui</h2><p class="da-p">Olhei os últimos meses e não achei assinatura. Se faltou alguma, abra a movimentação no Extrato e toque em “É uma assinatura”.</p></div>`;
 return `<div class="da-r de"><span>Você paga por mês</span><span>${pg.length===1?'1 assinatura':pg.length+' assinaturas'}</span></div>${money(T,{k:'astot'})}<p class="as-ano"><b>${grana(A)}</b> em um ano${pc>=1?` · ${pc}% da sua renda`:''}</p>`
 +(lendo?`<p class="da-s as-lendo"><span class="vspin" aria-hidden="true"></span>Ainda olhando os últimos 4 meses…</p>`:'')+escada(pg)
 +(rev.length?bot('data-asrev',(rev.length>1?'Revisar uma por uma':'Ver se vale a pena')+VI('arrowRight',19),'gap'):'')
 +(cort>0?cx(`<div class="da-ld">${ico('coins','g')}<div><h2 class="h3">Cortando ${g('corta').length===1?'a que você marcou':'as '+g('corta').length+' que você marcou'}</h2><p class="da-p">Voltam ${grana(cort)} por mês. Em um ano, ${grana(soma(g('corta'),x=>x.va))} pra ${S.debts.some(d=>d.status!=='quitada')?'pagar dívida':'guardar'}.</p></div></div>`,'f p gap','sobe'):'')
 +dob
 +(rev.length?sec('Vale a pena?',rev.length,cx(rev.map(li).join(''),'','sobe')):'')
 +(cor.length?sec('Pra cortar',cor.length,cx(cor.map(li).join(''),'','sobe')):'')
 +(fic.length?sec('Você vai manter',fic.length,cx(fic.map(li).join(''),'','sobe')):'')
 +(fora.length?sec('Canceladas',`<b class="m">+${grana(volta)} por mês</b>`,cx(fora.map(x=>x.velha?vel(x):li(x)).join(''),'','sobe')):'')
 +cx(`<div class="da-ld">${ico('calendar')}<div><h2 class="h3">${rv&&!rv.venceu?'A gente olha de novo em '+esc(dayLong(rv.prox)):'De 3 em 3 meses, a gente olha de novo'}</h2><p class="da-p">Assinatura esquecida é a que mais dói. Eu te chamo pra rever todas${V.avisa&&V.avisa()?', com um aviso no celular':''}.</p></div></div>${V.avisa&&V.avisa()===false?bot('data-vpush',VI('bell',20)+'Ligar os avisos','s mt'):''}`,'p gap','sobe')
 +dobra('Como eu acho as assinaturas','<p class="da-p">Olho os últimos meses: a mesma loja, o mesmo valor, uma vez por mês. Conta da casa, parcela, Pix pra pessoa e o que é do seu cuidado ficam de fora.</p><p class="da-p">Faltou alguma? Abra a movimentação no Extrato e toque em “É uma assinatura”.</p>','da-cx mt fina','como')}
const espera=()=>`<div class="da-r de"><span>Você paga por mês</span></div><span class="vsk da-sk v"></span><span class="vsk da-sk s"></span><span class="vsk da-sk k" style="margin-top:21px"></span><p class="vh" role="status">Olhando os últimos meses</p>`;

/* a página, com as duas abas */
let ABA=0;
PG.historico=function(o){const mesma=sh.classList.contains('on')&&P.key==='historico'&&!P.replay,troca=mesma&&o&&o.aba!=null&&o.aba!==ABA;if(o&&o.aba!=null)ABA=o.aba;else if(!mesma&&!P.replay)ABA=0;
 const r=pagina('historico','Movimentações',abas('Partes das movimentações',[['data-asaba="0"','Extrato'],['data-asaba="1"','Assinaturas']],ABA,'as-ab')+`<div class="as-corpo${ABA?'':' ext'}">${ABA?aba():V.extrato()}</div>`,()=>PG.historico({aba:ABA}),{right:ABA?V.eyeBtn():V.R('data-vpage="resumo"','chart','Gastos por categoria'),topo:troca});
 if(!r)return;if(ABA)V.V.roll(r);if(troca){D.surge(r.querySelector('.as-corpo'),255,6);if(ABA)sobeEscada(r)}else if(ABA&&!mesma)sobeEscada(r)};
PG.assinaturas=()=>PG.historico({aba:1});
const refaz=()=>{if(aqui('historico')&&ABA)PG.historico({aba:1})};
/* os degraus sobem um depois do outro, uma vez por visita */
const an=(e,q,duration,delay=0)=>{if(!e||calm()||!e.animate)return;try{e.animate(q,{duration,delay,easing:E_VEM,fill:'backwards'})}catch(x){}};
function sobeEscada(r){r.querySelectorAll('.as-dg').forEach((d,i)=>{const b=d.querySelector('b'),j=d.querySelector('i');an(b,[{transform:'scaleY(0)'},{transform:'none'}],420,160+i*70);an(j,[{opacity:0},{opacity:1}],260,160+i*70)})}

/* ---------- uma assinatura: o diagnóstico ---------- */
const PERG={def:['Quando foi a última vez que você usou?','Essa semana','Esse mês','Nem lembro'],academia:['Quando foi a última vez que você foi?','Essa semana','Esse mês','Nem lembro'],nuvem:['Você ainda precisa desse espaço?','Preciso','Não sei','Não preciso'],
 seguro:['Esse seguro ainda faz sentido?','Faz','Não sei','Não faz'],loja:['Você sabe o que está pagando aqui?','Sei e uso','Mais ou menos','Não sei'],outro:['Você ainda usa?','Uso sempre','Às vezes','Nem lembro']};
const USO=['semana','mes','nada'];
/* o que o Dito acha, pela resposta: vale, dá pra pensar ou não vale. O tom é o da pessoa */
function acho(x,u,iguais){const T=ditoTom(),dz=o=>o[T]||o.lata,sem=grana(cent(x.va/52)),v=grana(x.v),va=grana(x.va),n=iguais.length;
 if(u==='semana'){const t=dz({lata:'Vale a pena.',firme:'Vale a pena.',calmo:'Tá valendo.',pistola:'Essa fica.'});
  let p=x.tipo==='academia'?`Você vai toda semana, e sai ${sem} por semana. É dinheiro que volta em saúde.`:x.tipo==='nuvem'?'Você precisa do espaço. Só confere se um plano menor já não resolve.':x.tipo==='seguro'?'Seguro não é coisa pra cortar no impulso. Na renovação, cota em mais dois lugares antes de aceitar o preço.':x.tipo==='loja'?'Só confere a lista de vez em quando: a loja junta vários apps na mesma cobrança.'
   :dz({lata:`Você usa toda semana, e sai ${sem} por semana. Se cabe no mês, fica.`,firme:`Você usa toda semana, e sai ${sem} por semana. Fica, e a gente olha de novo em 3 meses.`,calmo:`Você usa toda semana. São ${sem} por semana numa coisa que te faz bem.`,pistola:`Você usa toda semana, então paga sem culpa. São ${sem} por semana.`});
  if(n&&/video|musica|nuvem|jogo|clube|academia/.test(x.tipo))p+=x.tipo==='video'?` Mas são ${n+1} ${x.t.de}: dá pra ter uma por mês e pausar ${n>1?'as outras':'a outra'}.`:` Mas você paga mais ${n>1?n:'uma'} ${x.t.de}. Vale ficar com uma só.`;
  return {k:'fica',t,p,cara:'boa'}}
 if(u==='mes'){const t=dz({lata:'Tá caro pro tanto que usa.',firme:'Dá pra repensar.',calmo:'Vale pensar.',pistola:'Tá caro pra usar pouco.'});
  const p=x.tipo==='academia'?`Indo uma vez no mês, cada treino sai ${v}. Ou volta a ir toda semana, ou procura um plano mais barato.`:x.tipo==='nuvem'?'Olha quanto espaço você usa de verdade. Muitas vezes o plano menor, ou apagar vídeo velho, já resolve.':x.tipo==='seguro'?'Abre a apólice e vê o que ela cobre. Se não achar, liga e pergunta antes da próxima cobrança.':x.tipo==='loja'?'Abre a lista de assinaturas do celular. É ali que mora o app esquecido.'
   :dz({lata:`Usando uma vez no mês, cada vez sai ${v}. Dá pra cancelar e voltar só quando quiser.`,firme:`Uma vez no mês dá ${v} por vez. Cancela agora e volta no mês que for usar.`,calmo:`Usando uma vez no mês, cada vez sai ${v}. Dá pra pausar e voltar quando fizer falta.`,pistola:`Uma vez no mês dá ${v} por vez, porra. Cancela e volta quando quiser.`});
  return {k:'pensa',t,p,cara:'pensa'}}
 const t=dz({lata:'Não vale.',firme:'Não vale a pena.',calmo:'Dá pra deixar ir.',pistola:'Não vale, porra.'});
 const p=x.tipo==='academia'?`São ${va} por ano pra não ir. Cancela, e volta quando tiver rotina pra isso.`:x.tipo==='nuvem'?`São ${va} por ano num espaço que você não precisa. Antes de cancelar, salva o que importa.`:x.tipo==='seguro'?`São ${va} por ano. Antes de cancelar, confere se ele não vem junto de um financiamento ou do cartão.`:x.tipo==='loja'?`São ${va} por ano e você não sabe em quê. Abre a lista no celular e cancela o que não reconhecer.`
  :dz({lata:`São ${va} por ano numa coisa que você nem lembra de usar. Corta.`,firme:`São ${va} por ano sem uso. Corta e põe esse dinheiro onde dói.`,calmo:`São ${va} por ano numa coisa que você nem lembra de usar. Cortar aqui não dói.`,pistola:`São ${va} por ano numa coisa que você nem lembra que existe. Corta hoje.`});
 return {k:'corta',t,p,cara:'teto'}}
/* o ano em doze meses, do próximo pagamento em diante */
const doze=x=>{const m=pd(x.prox).getMonth();return `<div class="as-doze" aria-hidden="true">${Array.from({length:12},(_,i)=>`<span><i></i>${MES[(m+i)%12][0].toUpperCase()}</span>`).join('')}</div>`};
const lista=l=>l.length<2?l.join(''):l.slice(0,-1).join(', ')+' e '+l[l.length-1];
/* o que o valor de um ano faz pela dívida da vez e pelo primeiro sonho */
function rende(x){const d=D.fila?D.fila()[0]:null,s=(S.dreams||[]).filter(y=>!y.done&&+y.cost>(+y.saved||0)).sort(dOrd)[0],f=d?remOf(d):0,fs=s?+s.cost-(+s.saved||0):0,pc=(a,b)=>Math.max(1,Math.round(a/b*100))+'%';
 const h=(d?linha(`data-debt="${esc(d.id)}"`,'knot',esc(d.name),V.hide()?'Ajuda a desatar esse nó':x.va>=f?`Quita inteira${x.va-f>=1?', e ainda sobram '+grana(cent(x.va-f)):''}`:`Paga ${pc(x.va,f)} do que falta`):'')+(s?linha(`data-dream="${esc(s.id)}"`,'sonhos',esc(s.name),V.hide()?'Ajuda a chegar lá':x.va>=fs?'Junta tudo o que falta':`Junta ${pc(x.va,fs)} do que falta`):'');
 return h?titulo(V.hide()?'Esse dinheiro, em um ano':'Com '+grana(x.va)+' em um ano')+cx(h,'','sobe'):''}
function vi(x,iguais,T){const f=(n,v,s='',c='')=>`<div class="da-r"><span>${n}</span><span class="as-fv"><b${c?` class="${c}"`:''}>${v}</b>${s?`<small>${s}</small>`:''}</span></div>`,m=x.mudou,up=m&&x.cobra>m.de;
 return titulo('O que eu vi')+cx(
  (x.anual?'':f(x.n>1?'Você já pagou':'Já cobrou',grana(x.pago),x.n>1?`${x.n} cobranças desde ${MES[pd(x.datas[0]).getMonth()].toLowerCase()}`:'em '+esc(dayLong(x.datas[0]))))
  +(x.e==='fora'?f('Última cobrança',esc(dayLong(x.ultima,x.anual)),x.cartao?'no cartão':'na conta'):f('Próxima cobrança',x.prox>hoje()?esc(dayLong(x.prox,x.anual)):'Por esses dias',x.cartao?'no cartão':'na conta'))
  +(m?f(up?'Subiu de preço':'Baixou de preço',`${grana(m.de)} → ${grana(x.cobra)}`,`${V.hide()?'':`${Math.abs(Math.round((x.cobra/m.de-1)*100))}% a ${up?'mais':'menos'}, `}em ${MES[pd(m.em).getMonth()].toLowerCase()}`,up?'late':'m'):'')
  +(iguais.length?f('Do mesmo tipo',esc(lista(iguais.map(y=>y.nome))),`mais ${grana(soma(iguais,y=>y.v))} por mês`):'')
  +(x.e!=='fora'&&T>x.v&&!V.hide()?f('Peso no total',Math.max(1,Math.round(x.v/T*100))+'%'):''),'da-fx','sobe')}

/* ---------- como cancelar: o caminho oficial dos mais comuns (conferido em dez/2026). Os outros, o caminho geral ---------- */
const IOS=/iP(hone|ad|od)/.test(navigator.userAgent),L_APPLE=IOS?'https://apps.apple.com/account/subscriptions':'https://support.apple.com/pt-br/118428';
const COMO={
 Netflix:{l:'https://www.netflix.com/cancelplan',p:['Entre em netflix.com/cancelplan com a conta de quem paga.','Toque em concluir o cancelamento.'],d:'Dá pra assistir até o fim do mês que já foi pago.'},
 Spotify:{l:'https://www.spotify.com/account/',p:['Entre na página da sua conta, no site do Spotify.','Em Seu plano, toque em cancelar e siga até a confirmação.'],d:'As playlists ficam. A conta volta pro plano grátis no dia da próxima cobrança.'},
 'Disney+':{l:'https://www.disneyplus.com/account',p:['Entre na sua conta, no site do Disney+.','Abra a assinatura e toque em cancelar.'],d:'Continua funcionando até o fim do período pago.'},
 'HBO Max':{l:'https://www.hbomax.com/subscription',p:['Entre em hbomax.com/subscription.','Escolha Cancelar sua assinatura e confirme.']},
 Globoplay:{l:'https://minhaconta.globo.com',p:['Entre em minhaconta.globo.com.','Abra os pagamentos, escolha o Globoplay e toque em cancelar.']},
 YouTube:{l:'https://www.youtube.com/paid_memberships',p:['Entre em youtube.com/paid_memberships.','Toque em Gerenciar assinatura e em Desativar.','Continue até aparecer Sim, cancelar.']},
 'Amazon Prime':{l:'https://www.amazon.com.br/gp/help/customer/display.html?nodeId=GTJQ7QZY7QL2HK4Y',p:['Abra Assinatura do Amazon Prime, na sua conta da Amazon.','Toque em Atualizar, cancelar e muito mais.'],d:'Não usou nenhum benefício nesse período? A Amazon devolve o valor dele.'},
 'Google One':{l:'https://one.google.com',p:['Entre em one.google.com.','Abra Configurações e toque em Cancelar assinatura.'],d:'Antes, veja se o que você guarda cabe no espaço grátis.'},
 'Google Play':{l:'https://play.google.com/store/account/subscriptions',p:['Na Play Store, toque na sua foto.','Abra Pagamentos e assinaturas › Assinaturas.','Escolha qual e toque em Cancelar assinatura.']},
 Apple:{l:L_APPLE,p:['No iPhone, abra Ajustes › seu nome › Assinaturas.','Toque na que não usa e em Cancelar Assinatura.'],d:'A Apple junta várias numa cobrança só. Olhe a lista inteira.'},
 'Smart Fit':{l:'https://espacodocliente.smartfit.com.br/pt-BR/v2/login',p:['Entre no Espaço do Cliente e abra Meu plano. Se não der por lá, é na recepção de qualquer unidade.','Peça com 30 dias de antecedência: a mensalidade desse período ainda é cobrada.'],w:'Nos planos Fit e Black, sair antes de 12 meses tem multa de 20% do que falta. Confira o seu antes.'},
 Adobe:{l:'https://account.adobe.com/plans',p:['Entre em account.adobe.com/plans.','Toque em Gerenciar plano e em Cancelar seu plano.'],w:'O plano anual pago por mês pode cobrar uma taxa pra sair antes. O valor aparece antes de você confirmar.'},
 'Clube iFood':{p:['No app do iFood, abra Perfil › Clube iFood.','Toque em Gerenciar assinatura e em Cancelar assinatura.']}};
COMO.iCloud=COMO['Apple Music']=COMO['Apple TV']=COMO.Apple;COMO['Prime Video']=COMO['Amazon Music']=COMO['Amazon Prime'];
const GERAL={p:['Abra o site ou o app do serviço e procure Conta, Plano ou Assinatura.','Assinou pelo celular? No iPhone: Ajustes › seu nome › Assinaturas. No Android: Play Store › sua foto › Pagamentos e assinaturas.','Só pare quando aparecer que foi cancelada. Guarde o e-mail.']};
function como(x){const c=COMO[x.nome]||GERAL,w=c.w||(x.tipo==='academia'?'Academia costuma ter fidelidade e aviso de 30 dias. Confira o contrato antes.':x.tipo==='seguro'?'Confira se ele não vem junto de um financiamento.':'');
 return cx(`<h2 class="h3">Como cancelar</h2><ol class="as-ps">${c.p.map(t=>`<li>${esc(t)}</li>`).join('')}</ol>${w?ajuda('info',esc(w),'as-w'):''}${ajuda('check',esc(c.d||'Apagar o app não cancela a assinatura.'))}${c.l?`<a class="da-b mt" href="${c.l}" target="_blank" rel="noopener">Abrir a página${VI('upRight',18)}</a>`:''}`,'f p gap','sobe')}

/* ---------- a página de uma ---------- */
let U={}; // a resposta do uso, antes de a pessoa decidir
const usoDe=x=>U[x.id]||(x.e==='rever'&&x.r&&x.r.r?'':x.r&&x.r.u)||'';
function corpo(x,rv){const l=todas(),iguais=x.t.de?l.filter(y=>y.id!==x.id&&y.tipo===x.tipo&&y.e!=='fora'):[],T=soma(paga(l),y=>y.v),u=usoDe(x),q=PERG[x.tipo]||(x.tipo==='outro'?PERG.outro:PERG.def),a=u?acho(x,u,iguais):null,id=esc(x.id);
 const topo=`<div class="as-topo">${icone(x,'g2')}<div><h1 class="ftitle nome" tabindex="-1">${esc(x.nome)}</h1><span class="da-s">${esc(x.t.n)}${x.anual?' · uma vez por ano':x.t.n==='Cobra todo mês'?', no dia '+dia(x):' · todo dia '+dia(x)}</span></div></div>`;
 const volta=x.e==='fora',ano=cx(`<div class="da-r de"><span>${volta?'De volta, em um ano':'Em um ano'}</span>${x.anual?'':`<span>${grana(x.v)} por mês</span>`}</div>${money(x.va,{k:'as'+x.id})}${x.anual?`<span class="da-s">Dá ${grana(x.v)} por mês, na média</span>`:doze(x)}`,'f p as-anoc'+(volta?' volta':''));
 const perg=`<h2 class="as-q" id="asQ">${q[0]}</h2><div class="da-sg tri" role="group" aria-labelledby="asQ">${USO.map((k,i)=>`<button type="button" data-asu="${k}" data-id="${id}" aria-pressed="${u===k}">${q[i+1]}</button>`).join('')}</div>`;
 const diz=`<div id="asAcho" aria-live="polite">${a?`<section class="da-cx f as-a ${a.k}"><img src="/dito/m/${ditoCara(a.cara)}.webp" alt="" draggable="false"><div><h2 class="h3">${a.t}</h2><p class="da-p">${a.p}</p></div></section>`:''}</div>`;
 const forte=a?a.k==='fica'?'usa':'corta':'',dois=(s1,s2)=>`<div class="da-dois as-dec">${bot(`data-asr="usa" data-id="${id}"`,s1,forte==='usa'?'':'s')}${bot(`data-asr="corta" data-id="${id}"`,s2,forte==='corta'?'':'s')}</div>`;
 const err='<p class="da-e" id="asErr" role="alert" hidden></p>';
 if(rv)return topo+ano+perg+diz+dois('Fica','Vou cortar')+err+vi(x,iguais,T);
 const e=x.e,alvo=x.prox>hoje()?`Cancele antes de ${dayLong(x.prox)} pra não pagar mais ${x.anual?'um ano':'um mês'}.`:'A próxima cobrança é por esses dias: cancele hoje.';
 const meio=e==='corta'?ajuda('clock',esc(alvo),'guia')+como(x)+`<div class="da-dois as-dec">${bot(`data-asr="usa" data-id="${id}"`,'Vou manter','s')}${bot(`data-asr="cortei" data-id="${id}"`,VI('check',19)+'Já cancelei',(COMO[x.nome]||GERAL).l?'s ok':'')}</div>`
  :e==='voltou'?cx(`<div class="da-ld">${ico('bell','c')}<div><h2 class="h3">Cobrou de novo em ${esc(dayLong(x.ultima))}</h2><p class="da-p">Você tinha cancelado em ${esc(diaMes(ymd(new Date(x.r.at))))}. Pode ser a última, que já estava a caminho. Se não for, confira no serviço e conteste no app do banco.</p></div></div>`,'f p gap')+como(x)+`<div class="da-dois as-dec">${bot(`data-asr="usa" data-id="${id}"`,'Voltei a assinar','s')}${bot(`data-asr="cortei" data-id="${id}"`,VI('check',19)+'Cancelei de vez',(COMO[x.nome]||GERAL).l?'s ok':'')}</div>`
  :e==='fora'?cx(`<div class="da-ld">${ico('checkBadge','g')}<div><h2 class="h3">Cancelada</h2><p class="da-p">Se cobrar de novo, eu te aviso aqui.</p></div></div>`,'f p gap')+bot(`data-asr="usa" data-id="${id}"`,'Voltei a assinar','s mt')
  :perg+diz+(e==='fica'?`<div class="as-dec">${bot(`data-asr="corta" data-id="${id}"`,'Mudei de ideia: vou cortar',a&&a.k!=='fica'?'':'s')}</div>`:dois('Vou manter','Vou cortar'));
 return topo+ano+meio+err+(e==='fora'?'':rende(x))+vi(x,iguais,T)
 +(x.serie.length>1?dobra('As cobranças que eu vi',`<div class="da-fx">${[...x.serie].reverse().slice(0,14).map(s=>`<div class="da-r"><span>${esc(dayLong(s.d,s.d.slice(0,4)!==hoje().slice(0,4)))}</span><b>${grana(s.v)}</b></div>`).join('')}</div>`,'da-cx mt','cob'):'')
 +dobra('Tem algo errado aqui?',`${x.anual?`<button type="button" class="da-lk" data-asan="0" data-id="${id}">Na verdade, cobra todo mês</button>`:`<button type="button" class="da-lk" data-asan="1" data-id="${id}">Cobra uma vez por ano</button>`}<button type="button" class="da-lk" data-asr="nao" data-id="${id}">Não é assinatura: tirar da lista</button>`,'da-cx mt as-err','errado')}
/* o valor sai do mês e chega no ano, com os doze meses enchendo. Só na primeira vez que a pessoa abre a página */
function corre(x,r){if(x.anual||V.hide()||calm())return;r.querySelectorAll('.as-doze i').forEach((e,i)=>an(e,[{transform:'scaleY(.12)',opacity:.3},{transform:'none',opacity:1}],340,120+i*62))}
const semeia=(k,v)=>{const e=document.createElement('div');e.innerHTML=money(v,{k});V.V.roll(e)};
const VISTA=new Set();
PG.assinatura=function(id){const x=acha(id);if(!x){toast('Essa assinatura saiu da lista');return}const k='assin:'+id,nova=!P.replay&&!aqui(k)&&!VISTA.has(id);if(nova&&!x.anual){VISTA.add(id);semeia('as'+id,x.v)}
 const r=pagina(k,'Assinatura',corpo(x),()=>PG.assinatura(id),{right:V.eyeBtn()});if(r){V.V.roll(r);if(nova)corre(x,r)}};

/* ---------- a revisão: uma por uma ---------- */
let RV=null;
function revisa(){const l=rever().l;if(!l.length){PG.assinaturas();return}if(l.length===1){PG.assinatura(l[0].id);return}RV={ids:l.map(x=>x.id),i:0,corta:[],fica:0};U={};proxima(true)}
function proxima(abre){const x=RV&&acha(RV.ids[RV.i]);if(!RV)return;if(RV.i>=RV.ids.length){fim();return}if(!x){RV.i++;proxima(abre);return}
 const n=RV.ids.length,i=RV.i,k='assinrev';if(!P.replay&&!x.anual)semeia('as'+x.id,x.v);
 const r=pagina(k,`${i+1} de ${n}`,`<span class="as-pr" role="img" aria-label="Assinatura ${i+1} de ${n}">${RV.ids.map((_,j)=>`<i class="${j<i?'on':j===i?'vez':''}"></i>`).join('')}</span><div class="as-carta">${corpo(x,true)}</div>`,()=>proxima(),{topo:true,novo:true,right:V.eyeBtn()});if(!r)return;V.V.roll(r);corre(x,r);
 if(!abre&&!P.replay)an(r.querySelector('.as-carta'),[{opacity:.1,transform:'translateX(38px)'},{opacity:1,transform:'none'}],420);
 if(!abre)foca(r.querySelector('.ftitle'))}
function fim(){const c=RV.corta.map(acha).filter(Boolean),v=soma(c,x=>x.v),va=soma(c,x=>x.va),rv=revisao(),pg=paga(todas()),T=soma(pg,x=>x.v),q=rv?rv.prox:mais(hoje(),3);RV=null;
 const r=pagina('assinrev','Revisão feita',`<section class="as-fim"><img src="/dito/m/${ditoCara(c.length?'boa':'ok')}.webp" alt="" draggable="false"><h1 class="ftitle" tabindex="-1">${c.length?(c.length===1?'Uma a menos.':c.length+' a menos.'):'Tudo olhado.'}</h1><p class="da-p">${c.length?`Voltam ${grana(v)} por mês. Em um ano, dá:`:`Você ficou com todas: ${grana(T)} por mês.`}</p>${c.length?money(va):''}</section>
 ${c.length?titulo('Falta cancelar')+cx(c.map(li).join('')):''}${cx(linha('','calendar','Próxima revisão: '+esc(dayLong(q)),'De 3 em 3 meses, a gente olha tudo de novo'),'mt')}
 <div class="da-fim">${c.length?bot(`data-assin="${esc(c[0].id)}"`,'Cancelar '+esc(c[0].nome)):''}${bot('data-asfim','Ver minhas assinaturas',c.length?'s':'')}</div>`,()=>PG.assinaturas(),{topo:true,novo:true});
 if(r){hap('ok');foca(r.querySelector('.ftitle'));an(r.querySelector('.as-fim img'),[{transform:'scale(.72)',opacity:.1},{transform:'scale(1.04)',opacity:1,offset:.7},{transform:'none',opacity:1}],520);an(r.querySelector('.as-fim .vmoney'),[{opacity:.1,transform:'translateY(12px)'},{opacity:1,transform:'none'}],440,180)}}

/* ---------- guardar ---------- */
let SV=false;
/* a última resposta fecha a revisão: é dela que contam os 3 meses */
const fecha=x=>{const rv=revisao();return todas().some(y=>y.e==='rever'&&y.id!==x.id)||(S.settings||{}).assinRev&&rv&&!rv.venceu?null:{assinRev:hoje()}};
async function decide(x,r,t){if(SV)return;SV=true;const bs=[...sb.querySelectorAll('[data-asr],[data-asu]')];bs.forEach(b=>{b.disabled=true});const k=P.key,u=usoDe(x),o={r,n:x.nome,v:x.cobra,t:x.tipo,...(u?{u}:{})};let ok=false;
 try{await K.grava(x.id,o,/^(usa|corta|nao)$/.test(r)?fecha(x):null);ok=true;await new Promise(z=>setTimeout(z,0))}catch(e){console.warn('assinatura',e)}finally{SV=false}
 if(!ok){bs.forEach(b=>{b.disabled=false});const m=$('asErr');if(m){m.textContent='Não deu pra guardar agora. Tenta de novo.';m.hidden=false}hap('warn');return}
 hap(r==='usa'?'leve':'ok');delete U[x.id];if(!aqui(k))return;
 if(k==='assinrev'){if(r==='corta')RV.corta.push(x.id);RV.i++;proxima();return}
 if(r==='nao'){toast('Tirei da lista');V.back();return}
 if(r==='cortei')toast(V.hide()?'Boa. Esse dinheiro é seu de novo.':`Boa. ${V.cash(x.v)} por mês de volta.`);
 PG.assinatura(x.id);sh.scrollTop=0}
/* "É uma assinatura", na página de uma saída que a caça não pegou */
async function marca(t,b){b.disabled=true;const l=K.loja(t),v=val(t),tira=Object.keys(K.RESP()).filter(k=>{const p=k.split('|');return p[0]==='s'&&p[1]===l&&K.RESP()[k].r==='nao'&&Math.abs(+p[2]-v)/v<=.12});
 try{await K.grava('m|'+l,{r:'sim',v},null,tira);await new Promise(z=>setTimeout(z,0));hap('ok');const a=daTx(t);if(a)PG.assinatura(a.id);else toast('Anotado. Entra na lista na próxima cobrança.')}catch(x){b.disabled=false;toast('Não deu pra guardar agora. Tenta de novo.')}}

/* ---------- a movimentação: de quem é a assinatura, e as outras ---------- */
{const m0=PG.movimento;PG.movimento=function(id){m0.apply(this,arguments);const t=S.tx.find(x=>V.txKey(x)===String(id));if(!t||t.type!=='OUTFLOW'||t.internal||P.key!=='mov:'+id)return;const a=daTx(t),f=sb.querySelector('.vfacts'),pay=sb.querySelector('.vpay');
 if(a){const n=paga(todas()).length,h2=pay&&pay.querySelector('h2'),i=pay&&pay.querySelector('.vico');if(h2)h2.textContent=a.nome;if(i){i.style.color=a.t.c;i.innerHTML=VI(a.t.ic,23)}if(pay)pay.insertAdjacentHTML('afterend',`<div class="da as-mov">${cx(linha(`data-assin="${esc(a.id)}"`,icone(a),'Assinatura',a.anual?'Uma vez por ano':grana(a.v)+' por mês',{v:`${grana(a.va)}<small>em um ano</small>`,vc:'as-v'})+(n>1?linha('data-vpage="assinaturas"','repeat','Ver todas as assinaturas',`${n} no total`):''),'f')}</div>`);return}
 if(t.manual||t.payment_type==='INSTALLMENT'||kind(t)==='cuid'||isDep(t)||!S.settingsFresh)return;
 const h=row(`data-asmarca="${esc(String(id))}"`,'repeat','É uma assinatura','Entra na lista do que cobra todo mês','','var(--v-act)',false),e=sb.querySelector('.ent-nao'),p=e&&e.querySelector('.vpanel');if(p)p.insertAdjacentHTML('beforeend',h);else if(e)e.innerHTML=panel(h);else if(f)f.insertAdjacentHTML('afterend',`<div class="ent-nao">${panel(h)}</div>`)}}

/* ---------- o resumo pra Minha conta e pra "Falta dinheiro" (web/sonhos.js) ----------
   achados: as que ela paga. resp: o que espera resposta, contando a cobrança que pode ter vindo em dobro. null: sem banco lido */
PG.assinInfo=function(){const b=S.bank;if(b.status!=='ok'||b.fonte==='manual')return null;const l=todas(),pg=paga(l),r=K.RESP(),rs=l.filter(x=>x.e==='rever').length,rd=K.cacar().dups.filter(x=>!r[x.id]).length,resp=rs+rd;
 return {achados:pg.length,resp,sub:!S.histOk&&b.fonte==='pluggy'&&!pg.length?'Olhando os últimos meses':pg.length?pg.length+' · '+V.cash(soma(pg,x=>x.v))+' por mês':'Nada cobrando todo mês por enquanto',
  diz:resp?`${resp} esperando a sua resposta: ${[rs?(rs===1?'1 assinatura':rs+' assinaturas'):'',rd?(rd===1?'1 cobrança que pode ser em dobro':rd+' cobranças que podem ser em dobro'):''].filter(Boolean).join(' e ')}`:''}};
/* o selo: na tela, o número; pra quem ouve, o que ele conta */
PG.assinSelo=(i,cls='vxbadge')=>i&&i.resp?`<span class="${cls}"><span aria-hidden="true">${i.resp}</span><span class="vh">${esc(i.diz)}</span></span>`:'';
PG.assinRow=function(){const i=PG.assinInfo();return i?panel(row('data-vpage="assinaturas"','repeat','Assinaturas',esc(i.sub),PG.assinSelo(i),'var(--v-act)'),''):''};

/* o olhinho também vale nestas páginas */
{const h0=applyHide;applyHide=function(){h0.apply(this,arguments);if(!sh.classList.contains('on')||!/^assin(:|rev$)/.test(P.key||'')||!P.reopen)return;const y=sh.scrollTop;P.replay=true;P.next={title:P.title,key:P.key,reopen:P.reopen};try{P.reopen();sh.scrollTop=y}catch(x){P.replay=false}}}

/* ---------- toques ---------- */
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-asaba],[data-assin],[data-asu],[data-asr],[data-asrev],[data-asfim],[data-asan],[data-asd],[data-asmarca]');if(!t||t.disabled)return;e.preventDefault();e.stopImmediatePropagation();const d=t.dataset;
 if(d.asaba!=null){if(+d.asaba===ABA)return;hap('sel');PG.historico({aba:+d.asaba});return}
 if(d.assin!=null){hap('leve');PG.assinatura(d.assin);return}
 if(d.asrev!=null){hap('leve');revisa();return}
 if(d.asfim!=null){hap('leve');if(P.stack.length&&P.stack[P.stack.length-1].key==='historico'){V.back();return}PG.assinaturas();return}
 if(d.asd!=null){t.disabled=true;hap('ok');K.grava(d.id,{r:d.asd}).then(()=>setTimeout(refaz,0)).catch(()=>{t.disabled=false;toast('Não deu pra guardar agora. Tenta de novo.')});return}
 if(d.asmarca!=null){const x=S.tx.find(y=>V.txKey(y)===d.asmarca);if(x)marca(x,t);return}
 const x=acha(d.id);if(!x)return;
 if(d.asu!=null){U[x.id]=d.asu;hap('sel');const rv=P.key==='assinrev',y=sh.scrollTop;const novo=document.createElement('div');novo.innerHTML=corpo(x,rv);
  // só a resposta do Dito e os botões mudam: o resto da página fica parado
  sb.querySelectorAll('[data-asu]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.asu===d.asu)));for(const s of ['#asAcho','.as-dec']){const a=sb.querySelector(s),b=novo.querySelector(s);if(a&&b){const h=a.innerHTML;if(h!==b.innerHTML){a.innerHTML=b.innerHTML;if(s==='#asAcho')D.surge(a.firstElementChild,320,8)}}}
  sh.scrollTop=y;const c=$('asAcho');if(c&&c.firstElementChild){const q=c.getBoundingClientRect(),z=innerHeight-24;if(q.bottom>z)try{sh.scrollBy({top:q.bottom-z+60,behavior:calm()?'auto':'smooth'})}catch(x){}}return}
 if(d.asan!=null){t.disabled=true;const an1=d.asan==='1';K.grava(x.id,an1?{an:1,n:x.nome,v:x.cobra,t:x.tipo,ult:x.ultima,c:x.cartao?1:0}:{an:0}).then(()=>setTimeout(()=>{hap('ok');toast(an1?'Anotado: uma vez por ano':'Anotado: todo mês');VISTA.delete(x.id);if(aqui('assin:'+x.id)){if(acha(x.id))PG.assinatura(x.id);else V.back()}sh.scrollTop=0},0)).catch(()=>{t.disabled=false;toast('Não deu pra guardar agora. Tenta de novo.')});return}
 if(d.asr!=null)decide(x,d.asr,t)},true);

if(window.CHEGA)CHEGA('#assinaturas',()=>PG.assinaturas()); // o toque no aviso dos 3 meses
window.ASSIN={todas,rever,revisao,daTx,paga,soma,antigas,TIPO,tipoDe,icone,li};
if(window.GWdev)setTimeout(()=>{if(window.GWdev)window.GWdev.assin={abre:id=>PG.assinatura(id),revisa,todas,rever,revisao}},0);
})();
