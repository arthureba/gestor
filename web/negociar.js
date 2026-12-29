/* ================= DESATOU · Negociar =================
   Quem deve costuma sumir de vergonha, e quem cobra não sabe o que está acontecendo. Esta página tira
   o "não sei quanto oferecer" e o "não sei o que falar":
    - quanto dá pra oferecer pra cada dívida sem estourar o mês, com noção:
       · em degraus: o que cabe agora e quando aumenta. Do que sobra pro plano (menos o que já está
         combinado por mês), 80% vai pras propostas e 20% fica de folga pra cumprir. Quando uma parcela, um
         prazo ou outra dívida acaba, o valor dela sobe pras outras. Dois jeitos: pra todo mundo (metade vai
         pra todas, pelo tamanho da dívida, e o resto na ordem do plano) ou do jeito do roteiro (uma de cada
         vez, com os valores do plano);
       · prazo com noção: mais de 2 anos ninguém aceita (e é tempo demais pra quem deve). Aí a proposta vira
         um acordo de 12 meses, com o mês de rever, e a página diz o caminho: pedir desconto pra quitar,
         cortar o que der, aumentar o que entra;
       · parte pequena demais não vale a mensagem (menos de R$ 50, ou menos de 1% de cada dívida por mês no
         "pra todo mundo"): aí a proposta começa depois, ou é avisar e dizer quando volta a falar;
    - a mensagem pronta, no jeito de quem deve: propor acordo, voltar a falar depois de sumir ou pedir
      fôlego, pra copiar ou mandar pelo WhatsApp (ou outro app). A pessoa pode mudar o texto;
    - "Já mandei" guarda o contato na dívida (d.contatos) e comemora a coragem; "Fechou?" põe o combinado
      no plano: do jeito proposto (Por mês em degraus, d.degraus [{de: 'AAAA-MM', v}]) ou com outro valor;
      d.negociado guarda quando, quanto e o mês de rever;
    - o cuidado com a cabeça: dívida não diz quem a pessoa é, os direitos na cobrança, a lei do
      superendividamento e o CVV.
   Parcelado, acordo e compra parcelada no cartão ficam de fora: já têm combinado. */
const NGF=.8;    // a proposta usa até 80% do que sobra: os outros 20% são a folga pra cumprir o combinado
const NGLIM=24;  // prazo com noção: mais de 2 anos ninguém aceita de cara
const NGTEMP=12; // passou disso, a proposta vira um acordo de 12 meses, com o mês de rever
const NGBASE=.5; // pra todo mundo: metade vai pra todas (pelo tamanho da dívida), o resto na ordem do plano
function ngElegivel(d){return !!d&&d.status!=='quitada'&&remOf(d)>.5&&!d.acordo&&!(d.naFatura&&d.naFatura.k)&&dvForma(d)!=='parcelas'}
function ngLista(){return (S.debts||[]).filter(ngElegivel)}
const ngR10=v=>Math.floor(v/10+1e-9)*10;
const ngYM=t=>dvNoMes(t,1).slice(0,7);     // o mês t (0 = este mês) como 'AAAA-MM'
const ngCurto=t=>dvMesNome(ngYM(t),true);   // "jul/27"
function ngJunta(a){return a.length<2?(a[0]||''):a.slice(0,-1).join(', ')+' e '+a[a.length-1]}
function ngTempo(m){const a=Math.floor(m/12),r=m%12;return (a?a+(a>1?' anos':' ano'):'')+(a&&r?' e ':'')+(r?r+(r>1?' meses':' mês'):'')}
// o mês por extenso, com o ano só quando ele muda
function ngMeses(ano){return t=>{const d=new Date(NOW.getFullYear(),NOW.getMonth()+t,1),y=d.getFullYear(),s=MES[d.getMonth()]+(y!==ano?' de '+y:'');ano=y;return s}}
/* reparte P por mês entre as abertas (na ordem do plano): uma parte pra todo mundo, pelo tamanho da dívida, se der
   pelo menos 1% de cada uma (no começo, R$ 50 no mínimo; menos que isso não vale a mensagem); o resto vai na ordem
   do plano. Ninguém recebe mais do que falta. al: quanto cada uma recebe por mês. Devolve o troco. */
function ngReparte(P,ab,f,al,base){const sr=ab.reduce((a,x)=>a+x.rem,0);let left=P;
 if(f>0&&sr>0&&f*P/sr>=.01-1e-9)for(const x of ab){if(left<50)break;const ja=al.get(x.id)||0,cabe=x.rem-ja;if(cabe<=.005)continue;
  let v=ngR10(f*P*x.rem/sr);if(base)v=Math.max(v,50);if(v<50)continue;v=Math.min(v,left);v=v>=cabe-.005?cabe:ngR10(v);al.set(x.id,ja+v);left-=v}
 for(const x of ab){if(left<10)break;const ja=al.get(x.id)||0,cabe=x.rem-ja;if(cabe<=.005)continue;const v=left>=cabe-.005?cabe:ngR10(left);if(v<=0)continue;al.set(x.id,ja+v);left-=v}
 return left}
/* mês a mês (t = 0 é este mês), como o plano: as parcelas seguem nas datas delas e, quando uma acaba, o valor dela
   entra no que sobra; o que já tem valor por mês combinado fica reservado. 80% do que sobra vai pras propostas,
   repartido no começo. Quando sobra mais (uma parcela, um prazo ou uma dívida acaba), o a mais é repartido do mesmo
   jeito, mas só quando faz diferença (R$ 50 e 10% do que dá), pra proposta não ter degrau de R$ 10. Os valores só sobem. */
function ngSim(b,f,t0,livres){const ord=b.caras.map(x=>x.id),pos=id=>{const i=ord.indexOf(id);return i<0?999:i};
 const ds=livres.map(d=>({id:d.id,d,rem:remOf(d),pg:[]})).sort((x,y)=>pos(x.id)-pos(y.id)||nivelDe(x.d)-nivelDe(y.d));
 const fx=b.fixas.map(x=>({...x})),ms=b.mensais.map(x=>({...x})),al=new Map();let pend=0,Uk=null,U0=0;
 for(let t=0;t<120;t++){let solto=0;
  for(const x of fx){if(x.fim!=null&&t>x.fim)solto+=x.v;if(x.rem<=.005||t<x.ini)continue;const s=Math.min(x.rem,x.v);x.rem-=s;if(x.rem<=.005){x.rem=0;x.fim=t}}
  let pool=b.G+solto;
  for(const x of ms){if(x.rem<=.005)continue;const q=Math.min(x.rem,x.vt?x.vt(Math.max(0,t-x.vo)):x.v);pool-=q;if(t>=x.ini)x.rem-=q}
  if(t<t0)continue;const ab=ds.filter(x=>x.rem>.005);if(!ab.length)break;
  const U=Math.max(0,pool)*NGF;
  if(Uk==null){U0=U;pend=ngReparte(U,ab,f,al,true)}
  else{pend+=U-Uk;for(const id of [...al.keys()])if(!ab.some(x=>x.id===id)){pend+=al.get(id);al.delete(id)}
   for(const x of ab.slice().reverse()){if(pend>=0)break;const v=al.get(x.id)||0,tira=Math.min(v,Math.ceil(-pend/10)*10);if(tira>0){al.set(x.id,v-tira);pend+=tira}}
   if(pend>=Math.max(50,U*.1))pend=ngReparte(pend,ab,f,al,false)}
  Uk=U;
  for(const x of ab){const v=Math.min(x.rem,al.get(x.id)||0);if(v>.005){x.rem-=v;x.pg[t]=v}}}
 return {ds,U0}}
// os degraus de uma dívida: [{de, ate, v}] (t); o último mês, que costuma ser o resto, fica no último degrau
function ngDegraus(pg){const seg=[];for(let t=0;t<pg.length;t++){const v=pg[t]||0;if(!(v>.5))continue;const g=seg[seg.length-1];
  if(g&&t===g.ate+1&&Math.abs(v-g.v)<.5)g.ate=t;else seg.push({de:t,ate:t,v})}
 const u=seg[seg.length-1],a=seg[seg.length-2];if(a&&u.de===u.ate&&u.v<a.v&&u.de===a.ate+1){a.ate=u.de;seg.pop()}
 return seg}
// degrau que sobe menos de 10% não vale a troca: fica no valor de antes
function ngLiso(seg){const out=[];for(const g of seg){const u=out[out.length-1];if(u&&g.de===u.ate+1&&g.v>=u.v&&g.v<u.v*1.1)u.ate=g.ate;else out.push({...g})}return out}
// do primeiro degrau até quitar: cada degrau vale até o próximo começar e o último continua (um vão entre degraus não paga)
function ngAteQuitar(rem,seg,min){seg=seg.filter(g=>g.v>=min||g.v>=rem-.005);if(!seg.length||!(rem>.005))return [];
 const out=[];let r=rem,i=0;
 for(let t=seg[0].de;t<seg[0].de+600&&r>.005;t++){while(i+1<seg.length&&seg[i+1].de<=t)i++;const g=seg[i],v=t<=g.ate||i===seg.length-1?g.v:0;if(!(v>0))continue;
  r-=Math.min(r,v);const u=out[out.length-1];if(u&&u.v===v&&t===u.ate+1)u.ate=t;else out.push({de:t,ate:t,v})}
 return out}
/* a proposta, com noção: os degraus até quitar; se passar de 2 anos, um acordo de 12 meses com o mês de rever.
   calc: o app calculou o valor (a pessoa não escolheu): pode começar depois e, se nem em 12 meses sobrar pra ela,
   é avisar e dizer quando volta a falar */
function ngMonta(d,tipo,seg,ini,t0,calc){
 let sg=seg;if(calc){sg=ngLiso(seg.filter(g=>g.ate>=t0).map(g=>({...g,de:Math.max(g.de,t0)})));
  if(sg.length>1&&sg[sg.length-1].v<sg[sg.length-2].v)sg.pop()} // o último degrau mais baixo é o resto: o de antes segue até quitar
 const ps=ngAteQuitar(remOf(d),sg,calc?50:0);
 if(!ps.length||(calc&&ps[0].de>t0+NGTEMP-1))return {d,tipo:'avisar',v:0,agora:0,n:0,ini:'',passos:[],fim:null,longo:false,rever:null,maior:false,adia:false,volta:dvNoMes(t0+2,dvDia())};
 const de=ps[0].de,fim=ps[ps.length-1].ate,n=fim-de+1,longo=n>NGLIM,rever=longo?de+NGTEMP-1:null;
 const passos=longo?ps.filter(g=>g.de<=rever).map(g=>({...g,ate:Math.min(g.ate,rever)})):ps,depois=longo?ps.find(g=>g.de>rever):null;
 if(calc||!ini){ini=dvNoMes(de,dvDia());if(ini<TODAY)ini=dvProxPlano()}
 return {d,tipo,v:passos[0].v,agora:calc&&de>t0?0:passos[0].v,n,ini,passos,fim,longo,rever,maior:!!(depois&&depois.v>passos[passos.length-1].v),adia:!!calc&&de>t0}}
// as propostas: {d, tipo, v (o primeiro degrau), agora (o que já paga no primeiro mês), passos [{de, ate, v}] (t),
// n (meses até quitar), ini (primeiro pagamento), fim, longo, rever, maior, adia, volta}
function ngPropostas(modo){let b=null,ag=null;try{b=PLANO.base()}catch(e){}if(modo==='plano')try{ag=PLANO.agora()}catch(e){}
 const G=b?Math.max(0,b.G):0,dia=dvProxPlano(),t0=Math.max(b?b.m0:0,dvOff(dia)),L=ngLista(),out=[];let comb=0,pote=0;
 // o que já tem valor por mês (prazo ou valor escolhido, também em degraus) entra como está: é a proposta dessa dívida
 for(const d of L){if(dvForma(d)!=='mensal')continue;const p=dvMes(d);if(!p)continue;comb+=p.v;const o=dvOff(p.next),seg=[];
  for(let k=0;k<p.n;k++){const v=p.vAt?p.vAt(k):p.v,t=o+k,g=seg[seg.length-1];if(g&&g.v===v&&t===g.ate+1)g.ate=t;else seg.push({de:t,ate:t,v})}
  out.push(ngMonta(d,p.prazo?'prazo':'mes',seg,p.next>=TODAY?p.next:dia,t0,false))}
 const livres=L.filter(d=>dvForma(d)==='dito');
 if(modo==='plano'){for(const d of livres){const c=ag&&ag.cron(d.id);
   const seg=c?c.seg.map(g=>{let mn=Infinity;for(let t=g.de;t<=g.ate;t++)mn=Math.min(mn,(ag.al[t]||{})[d.id]||0);return {de:g.de,ate:g.ate,v:ngR10(mn)}}):[];
   out.push(ngMonta(d,'plano',seg,'',t0,true))}}
 else{const R=b&&livres.length?ngSim(b,NGBASE,t0,livres):null;pote=R?R.U0:Math.max(0,(G-comb)*NGF);
  for(const d of livres){const x=R&&R.ds.find(y=>y.id===d.id);out.push(ngMonta(d,'todos',x?ngDegraus(x.pg):[],'',t0,true))}}
 // primeiro o que não pode atrasar, depois quem já recebe, depois o maior
 out.sort((a,c)=>nivelDe(a.d)-nivelDe(c.d)||(c.agora>0)-(a.agora>0)||(c.v>0)-(a.v>0)||remOf(c.d)-remOf(a.d));
 return {lista:out,G,comb,pote,dia,t0}}
// o que a pessoa oferece, em degraus, e o fecho (quando quita, ou o mês de rever)
function ngOferta(p){const M=ngMeses(+p.ini.slice(0,4)),V=dvCC,ps=p.passos,mostra=ps.length>3?[ps[0],ps[1],ps[ps.length-1]]:ps,D=dvDiaMes(p.ini);
 const partes=mostra.map((g,i)=>i===0?`${V(g.v)} por mês${p.adia?'':' a partir de '+D}`:`${i===2&&ps.length>3?(g.v>=Math.max(...ps.map(x=>x.v))?'vou aumentando até ':'depois '):''}${V(g.v)} por mês a partir de ${M(g.de)}`);
 const of=p.adia?`hoje ainda não consigo pagar, mas a partir de ${D} consigo ${ngJunta(partes)}`:`${p.longo?'por enquanto, ':''}consigo pagar ${ngJunta(partes)}`;
 const fe=p.longo?` Em ${M(p.rever)} eu volto a falar com você pra ${p.maior?'combinar o resto, já com um valor maior':'rever o valor e combinar o resto'}.`
  :p.n>1?` Assim eu quito os ${V(remOf(p.d))} em ${p.n} meses, até ${dvMesNome(ngYM(p.fim))}.`:' Assim eu quito tudo de uma vez.';
 return [of,fe]}
// a mensagem, no jeito de quem deve (k: acordo, voltar, folego)
function ngTexto(p,k){
 if(p.tipo==='avisar'){const volta=dvDiaMes(p.volta||dvProxPlano());
  if(k==='voltar')return `Oi, tudo bem? Sei que sumi sobre a minha dívida e queria pedir desculpa pelo silêncio. O aperto ficou grande e eu travei, mas quero resolver. Hoje ainda não consigo pagar, mas tô organizando as contas e volto a falar até ${volta} com uma proposta que eu consiga cumprir.`;
  return `Oi, tudo bem? Quero te avisar antes que vire atraso: agora não consigo pagar a minha dívida. Não vou sumir. Tô organizando as contas e volto a falar até ${volta} com uma proposta que eu consiga cumprir.`}
 const [of,fe]=ngOferta(p),Of=of.charAt(0).toUpperCase()+of.slice(1);
 if(k==='voltar')return `Oi, tudo bem? Sei que fiquei um tempo sem dar notícia sobre a minha dívida e queria pedir desculpa pelo silêncio. O aperto ficou grande e eu travei, mas quero resolver. ${Of}.${fe} Pode ser?`;
 if(k==='folego')return `Oi, tudo bem? Este mês ficou apertado e prefiro avisar antes de atrasar. ${Of}.${fe} Conto com você?`;
 return `Oi, tudo bem? Quero acertar a minha dívida. Fiz as contas e${p.longo&&!p.adia?',':''} ${of}.${fe} Pode ser?`}
function ngContatos(d){return Array.isArray(d&&d.contatos)?d.contatos:[]}
(function(){const V=window.VIO;if(!V)return;
 const {VI,V_page,PG,P,sh,hap,back}=V;
 const NG={modo:'todos',k:{},txt:{},fechou:''},din=v=>DA.grana(v);
 // os degraus em poucas palavras: "sobe pra R$ 1.000,00 em jul/27"
 const sobe=p=>{const ps=p.passos.slice(1);if(!ps.length)return '';if(ps.length===1)return `sobe pra ${din(ps[0].v)} em ${ngCurto(ps[0].de)}`;
  if(ps.length===2)return `sobe pra ${din(ps[0].v)} em ${ngCurto(ps[0].de)} e ${din(ps[1].v)} em ${ngCurto(ps[1].de)}`;
  const u=ps[ps.length-1];return u.v>=Math.max(...ps.map(x=>x.v))?`vai subindo até ${din(u.v)} em ${ngCurto(u.de)}`:`muda ${ps.length} vezes`};
 /* o apoio de cada proposta. O valor do mês fica ao lado do nome */
 const sub=p=>{if(p.tipo==='avisar')return 'Por enquanto: avisar e dizer quando volta a falar';const um=p.passos.length===1;
  return [p.tipo==='prazo'?'Pra quitar no prazo':p.tipo==='mes'?'Já escolhido':p.longo?'Acordo de 12 meses':p.adia?`A partir de ${ngCurto(p.passos[0].de)}`:'',sobe(p),
   p.longo?`rever em ${ngCurto(p.rever)}`:um?(p.n>1?plural(p.n,'mês','meses'):'quita de uma vez'):`quita em ${ngCurto(p.fim)}`,um&&!p.longo&&!p.adia&&p.ini?`a partir de ${V.diaMes(p.ini)}`:''].filter(Boolean).join(' · ')};
 // os degraus por extenso, pro resumo e pro "Fechou assim"
 const degraus=p=>p.passos.map((g,i)=>{const ult=i===p.passos.length-1;return ult&&!p.longo&&p.passos.length>1?`${din(g.v)} a partir de ${ngCurto(g.de)}`:g.de===g.ate?`${din(g.v)} em ${ngCurto(g.de)}`:`${din(g.v)} de ${ngCurto(g.de)} a ${ngCurto(g.ate)}`}).join(' · ');
 // prazo com noção: o porquê do acordo de 12 meses
 const nocao=t=>DA.cx(`<div class="da-ld">${DA.ico('flag')}<div><h3>Prazo com noção</h3><p class="da-s">${t}</p></div></div>`,'p mt nocao','sobe');
 const ultimo=d=>{const c=ngContatos(d);return c.length?c[c.length-1]:null},quando=u=>V.diaMes(ymd(new Date(u.at)));
 // ---------- a página ----------
 const oferta=p=>{const u=ultimo(p.d),v=p.v,at=`data-ngver="${esc(p.d.id)}"`;
  return `<button type="button" class="da-l of" ${at}><span class="da-g"><span class="da-r"><span class="da-t">${esc(p.d.name)}</span>${v>0&&p.tipo!=='avisar'?`<b class="lav">${din(v)}<small aria-hidden="true">/mês</small><span class="vh"> por mês</span></b>`:VI('clock',24)}</span><span class="da-s">${sub(p)}${u?` · falou em ${quando(u)}`:''}</span></span>${VI('next',17)}</button>`};
 PG.negociar=function(){const R=ngPropostas(NG.modo),L=R.lista;
  const tem=L.filter(p=>p.agora>0),total=tem.reduce((a,p)=>a+p.agora,0),longas=L.filter(p=>p.longo).length;
  const conta=NG.modo==='plano'?'Do jeito do roteiro: uma de cada vez, na ordem do plano. Quem fica pra depois recebe o aviso agora e o mês em que começa.'
   :R.G<1?'Hoje não sobra dinheiro pro plano: a proposta é avisar quem você deve e dizer quando volta a falar.'
   :`Sobram ${din(R.G)} por mês pro plano${R.comb>=1?` (${din(R.comb)} já vão pro que tem valor combinado)`:''}. Uso até ${Math.round(NGF*100)}% disso, pra sobrar folga: todo mundo recebe uma parte, e quem vem primeiro no plano recebe mais. Quando uma parcela ou dívida acaba, o valor dela sobe pras outras.`;
  const h=`<h1 class="ftitle" tabindex="-1">Negociar</h1><p class="da-p">Sumir é o que mais pesa na dívida. Aparecer com um valor que cabe no seu mês, mesmo pequeno, já muda a conversa.</p>
${L.length?DA.abas('Como dividir',[['data-ngmodo="todos"','Pra todo mundo'],['data-ngmodo="plano"','Do jeito do roteiro']],NG.modo==='plano'?1:0,'gap')
 +DA.cx(`<div class="da-r"><span class="dim">${tem.length?`Agora: ${plural(tem.length,'proposta','propostas')}`:'Agora: nenhuma proposta'}</span>${tem.length?`<b>${din(total)} por mês</b>`:''}</div>${DA.dobra('Como cheguei nesse valor',`<p class="da-p">${conta}</p>`,'fina','conta')}`,'f p mt conta','sobe')
 +(longas?nocao(`Com o que sobra hoje, ${longas===1?'uma dívida passaria':longas+' dívidas passariam'} de 2 anos. Ninguém aceita isso de cara: pra ${longas===1?'ela':'elas'}, a proposta é um acordo de 12 meses, com o mês de rever. Até lá, o caminho é pedir desconto pra quitar e aumentar o que sobra.`):'')
 +DA.titulo('Pra cada um')+DA.cx(L.map(oferta).join(''),'','sobe')
 :DA.cx(DA.linha('','checkBadge','Nenhuma dívida esperando conversa','As parceladas e os acordos já têm combinado.',{c:'g'}),'gap','sobe')}
${DA.dobra('Cuidar da cabeça',cabeca(),'da-cx gap','cabeca','sobe')}`;
  DA.pagina('negociar','Negociar',h,()=>PG.negociar())};
 const cabeca=()=>`<p class="da-p">Dívida não diz quem você é. Hoje, um passo só: uma mensagem.</p>${[['shield','Na cobrança, ninguém pode te expor, ameaçar ou constranger, nem atrapalhar o seu trabalho ou descanso (Código de Defesa do Consumidor, art. 42). Se acontecer, anote e reclame no Procon ou no consumidor.gov.br.'],['help','Se as dívidas de consumo não deixam pagar nem o básico, a lei do superendividamento (Lei 14.181/2021) permite pedir um plano com todos os credores, de até 5 anos, guardando o mínimo pra viver. Procure o Procon ou a Defensoria Pública.'],['chat','Se a cabeça pesar demais, o CVV atende no 188, de graça, a qualquer hora.']].map(([i,t])=>DA.ajuda(i,t)).join('')}<p class="da-s mt">Isso é informação, não orientação jurídica.</p>`;
 // ---------- a mensagem de uma dívida ----------
 const acha=id=>ngPropostas(NG.modo).lista.find(p=>p.d.id===id)||ngPropostas(NG.modo==='todos'?'plano':'todos').lista.find(p=>p.d.id===id);
 const KS=[['acordo','Propor acordo'],['voltar','Voltar a falar'],['folego','Pedir fôlego']];
 PG.ngMsg=function(id){const p=acha(id);if(!p){back();return}const d=p.d,k=NG.k[id]||'acordo',t=NG.txt[id+'|'+k]!=null?NG.txt[id+'|'+k]:ngTexto(p,k),u=ultimo(d);
  const um=p.passos.length===1,falta=` · falta ${din(remOf(d))}`,[rt,rs]=p.tipo==='avisar'?['Avisar e combinar de voltar','Agora não sobra pra essa dívida. Falar já evita a cobrança pesada'+falta]
   :p.longo?['Acordo de 12 meses',`${degraus(p)} · rever em ${dvMesNome(ngYM(p.rever))}`+falta]
   :um?[`${din(p.v)} por mês`,(p.n>1?`${plural(p.n,'mês','meses')}, de ${dvDiaMes(p.ini)} até ${dvMesNome(ngYM(p.fim))}`:`de uma vez, em ${dvDiaMes(p.ini)}`)+falta]
   :['Em degraus, até quitar',`${degraus(p)} · quita em ${dvMesNome(ngYM(p.fim))}`+falta];
  const porque=p.longo?nocao(`Com o que sobra hoje, essa dívida levaria ${ngTempo(p.n)}. Ninguém aceita um prazo desses de cara, e é tempo demais pra você também. Por isso a proposta é de 12 meses, com o mês de rever. Até lá: peça desconto pra quitar (muita empresa aceita menos pra receber logo), corte o que der e veja como aumentar o que entra.`):'';
  const fech=NG.fechou===id?DA.cx(`<h2>Fechou! Como ficou?</h2>${p.tipo!=='avisar'?`<p class="da-p">Do jeito que você propôs: ${degraus(p)}${p.longo?`, com o mês de rever em ${ngCurto(p.rever)}`:''}.</p>${DA.bot(`data-ngassim="${esc(id)}"`,'Fechou assim','mt')}<p class="da-p gap">Ou combinou outro valor?</p>`:''}<div class="da-2">${DA.valor('Por mês','ngV',p.v>0?p.v:'')}${DA.data('Primeiro pagamento','ngD',p.ini||dvProxPlano())}</div><p class="da-e" id="ngErr" role="alert" hidden></p>${DA.bot('data-ngsalva="'+esc(id)+'"','Pôr no plano',(p.tipo!=='avisar'?'s ':'')+'gap')}`,'f p gap ng-fech','sobe'):'';
  const h=`<h1 class="ftitle" tabindex="-1">${esc(d.name)}</h1>${DA.cx(DA.linha('',p.tipo!=='avisar'?'chat':'clock',rt,rs),'f gap ng-res','sobe')}${porque}
${DA.abas('Que mensagem',KS.map(([c,l])=>[`data-ngk="${c}" data-id="${esc(id)}"`,l]),KS.findIndex(x=>x[0]===k),'gap')}
<div class="da-c"><label for="ngTxt">Mensagem</label><textarea class="da-in msg" id="ngTxt" rows="5" data-id="${esc(id)}" data-k="${k}" data-cash>${esc(t)}</textarea></div>
<div class="da-dois">${DA.bot(`data-ngenvia="${esc(id)}"`,VI('send',20)+'Mandar')}${DA.bot(`data-ngcopia="${esc(id)}"`,VI('doc',20)+'Copiar','s')}</div>
${DA.ajuda('lock','Banco ou loja: mande pelo app, site ou central oficial e peça a proposta por escrito, com o total e os juros. Pessoa: combine por escrito no WhatsApp. Nunca pague por link que chegou por mensagem.')}
${DA.titulo('Depois de mandar')}${DA.cx(DA.linha(`data-ngmandei="${esc(id)}"`,'check','Já mandei',u?`Você falou em ${quando(u)}${ngContatos(d).length>1?` (${ngContatos(d).length} vezes)`:''}. Isso é coragem.`:'Eu guardo o dia: falar já é metade do caminho.',{c:'g'})+DA.linha(`data-ngfechou="${esc(id)}" aria-expanded="${NG.fechou===id}"`,'checkBadge','Fechou acordo?','Ponho o combinado no plano e na agenda'),'','sobe')}
${fech}`;
  DA.pagina('ngmsg:'+id,'Negociar',h,()=>PG.ngMsg(id));cresce()};
 /* a mensagem cresce com o texto: não tem barra de rolagem dentro da caixa */
 const cresce=()=>{const m=document.getElementById('ngTxt');if(m){m.style.height='auto';m.style.height=m.scrollHeight+3+'px'}};
 const salva=async(d,patch)=>put('debts',d.id,{...d,id:undefined,...patch,updatedAt:Date.now()});
 const deb=id=>(S.debts||[]).find(x=>x.id===id);
 document.addEventListener('input',e=>{const t=e.target;if(t&&t.id==='ngTxt'){NG.txt[t.dataset.id+'|'+t.dataset.k]=t.value;cresce()}},true);
 addEventListener('resize',cresce);
 document.addEventListener('click',async e=>{const t=e.target.closest&&e.target.closest('[data-ngmodo],[data-ngver],[data-ngk],[data-ngenvia],[data-ngcopia],[data-ngmandei],[data-ngfechou],[data-ngsalva],[data-ngassim],[data-ngdebt]');if(!t)return;
  e.preventDefault();e.stopImmediatePropagation();const ds=t.dataset;
  if(ds.ngmodo){NG.modo=ds.ngmodo;hap('sel');PG.negociar();return}
  if(ds.ngver||ds.ngdebt){NG.fechou='';PG.ngMsg(ds.ngver||ds.ngdebt);return}
  if(ds.ngk){NG.k[ds.id]=ds.ngk;hap('sel');PG.ngMsg(ds.id);DA.surge(document.getElementById('ngTxt'),255);return}
  const txt=(document.getElementById('ngTxt')||{}).value||'';
  if(ds.ngcopia){try{await navigator.clipboard.writeText(txt);hap('ok');toast('Mensagem copiada')}catch(x){const m=document.getElementById('ngTxt');if(m){m.focus();m.select()}toast('Selecionei a mensagem: copie e mande')}return}
  if(ds.ngenvia){try{if(navigator.share){await navigator.share({text:txt});return}}catch(x){if(x&&x.name==='AbortError')return}
   try{window.open('https://wa.me/?text='+encodeURIComponent(txt),'_blank','noopener')}catch(x){}return}
  if(ds.ngmandei){const d=deb(ds.ngmandei);if(!d)return;t.disabled=true;const k=NG.k[d.id]||'acordo';
   const ok=await salva(d,{contatos:[...ngContatos(d),{at:Date.now(),tipo:k}].slice(-20)});t.disabled=false;
   if(ok){try{hap('ok')}catch(x){}toast(ngContatos(d).length?'Mais uma vez: isso é não desistir':'Isso é coragem. Agora é esperar a resposta');setTimeout(()=>{if(DA.aqui('ngmsg:'+d.id))PG.ngMsg(d.id)},600)}return}
  if(ds.ngfechou){NG.fechou=NG.fechou===ds.ngfechou?'':ds.ngfechou;PG.ngMsg(ds.ngfechou);const f=NG.fechou&&document.getElementById('ngV');if(f){const c=f.closest('.da-cx');DA.surge(c,340,10);c.scrollIntoView({block:'nearest',behavior:V.calm()?'auto':'smooth'})}return}
  if(ds.ngassim){const p=acha(ds.ngassim),d=p&&deb(p.d.id);if(!d||p.tipo==='avisar'||!p.passos.length)return;
   const deg=p.passos.map(g=>({de:ngYM(g.de),v:Math.round(g.v*100)/100})),v=deg[0].v;t.disabled=true;
   const ok=await salva(d,{forma:'mensal',mesFixo:'v',mesV:v,degraus:deg.length>1?deg:null,ate:null,parcN:null,parcV:null,nextDue:p.ini,diaAuto:false,
    negociado:{em:TODAY,v,...(deg.length>1?{degraus:deg.length}:{}),...(p.longo?{rever:ngYM(p.rever)}:{})}});t.disabled=false;
   if(ok){NG.fechou='';try{hap('ok')}catch(x){}toast(deg.length>1?'Combinado no plano, em degraus':'Combinado no plano: '+dvOC(v)+' por mês');setTimeout(()=>{if(DA.aqui('ngmsg:'+d.id))back()},300)}else DA.falta('','Não deu pra guardar agora. Tenta de novo.','ngErr');return}
  if(ds.ngsalva){const d=deb(ds.ngsalva);if(!d)return;
   const v=num((document.getElementById('ngV')||{}).value||'')||0,dt=String((document.getElementById('ngD')||{}).value||'');
   if(!(v>0)){DA.falta('ngV','Diga quanto ficou por mês.','ngErr');return}if(!/^\d{4}-\d{2}-\d{2}$/.test(dt)){DA.falta('ngD','Diga o dia do primeiro pagamento.','ngErr');return}
   t.disabled=true;const ok=await salva(d,{forma:'mensal',mesFixo:'v',mesV:Math.round(v*100)/100,degraus:null,ate:null,parcN:null,parcV:null,nextDue:dt,diaAuto:false,negociado:{em:TODAY,v:Math.round(v*100)/100}});t.disabled=false;
   if(ok){NG.fechou='';try{hap('ok')}catch(x){}toast('Combinado no plano: '+dvOC(v)+' por mês');setTimeout(()=>{if(DA.aqui('ngmsg:'+d.id))back()},300)}else DA.falta('','Não deu pra guardar agora. Tenta de novo.','ngErr')}},true);
 // na aba Dívidas: o atalho pra negociar
 const _rd=renderDebts;renderDebts=function(){const r=_rd.apply(this,arguments);try{
   const box=document.getElementById('vDebts');if(!box)return r;let el=document.getElementById('vNeg');const L=ngLista();
   if(!L.length){if(el)el.remove();return r}
   if(!el){el=document.createElement('div');el.id='vNeg';(document.getElementById('vPc')||box).after(el)}
   const fal=L.filter(d=>!ngContatos(d).length).length;
   V.setH(el,DA.titulo('Negociar','data-vpage="negociar"')+DA.cx(DA.linha('data-vpage="negociar"','chat','Falar com quem você deve',fal?`Quanto oferecer pra ${fal===1?'1 dívida':fal+' dívidas'} e a mensagem pronta`:'Você já falou com todo mundo. Quer mandar de novo?'),'','negociar'))
  }catch(x){console.warn('negociar',x)}return r};
 /* na página da dívida: o convite pra negociar, logo depois do cartão de como ela está sendo paga */
 window.NEGOCIAR={convite:d=>{if(!ngElegivel(d))return '';const u=ultimo(d);return `<div class="da-ng"><button type="button" class="da-lk cheio" data-ngdebt="${esc(d.id)}">${VI('chat',17)}${u?'Negociar de novo':'Negociar com quem cobra'}</button>${u?`<small>Você falou em ${quando(u)}</small>`:''}</div>`}};
 if(window.GWdev)setTimeout(()=>{if(window.GWdev)window.GWdev.negociar={propostas:m=>ngPropostas(m||'todos').lista.map(p=>({id:p.d.id,nome:p.d.name,tipo:p.tipo,v:p.v,agora:p.agora,n:p.n,ini:p.ini,passos:p.passos.map(g=>({de:ngYM(g.de),ate:ngYM(g.ate),v:g.v})),fim:p.fim!=null?ngYM(p.fim):null,longo:p.longo,rever:p.rever!=null?ngYM(p.rever):null,maior:p.maior,adia:p.adia,volta:p.volta||null})),info:m=>{const R=ngPropostas(m||'todos');return {G:R.G,comb:R.comb,pote:R.pote,t0:R.t0}},texto:(id,k)=>{const p=acha(id);return p?ngTexto(p,k||'acordo'):''},abre:()=>PG.negociar(),msg:id=>PG.ngMsg(id),modo:m=>{NG.modo=m}}},0);
})();
