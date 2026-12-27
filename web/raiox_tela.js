/* ================= DESATOU · Raio-X: a cola com o app e a tela =================
   Junta o retrato da pessoa (o que o roteiro já calculou, as dívidas, a fatura, a reserva), chama a conta
   (web/raiox.js) com a base de conhecimento (web/saber.js) e mostra o resultado na aba Raio-X de "Seu perfil":
   a nota e as quatro frentes, a fase com os passos e o que pede atenção. A conta grave em atraso (r.antes) não
   se repete aqui: ela é o primeiro pagamento da aba Hoje.
   Entrega o mesmo estudo pra conversa com o Dito (campo raio_x de ler_situacao) e guarda uma foto por mês
   neste aparelho (localStorage 'vio-raiox': nota, frentes e fase, sem valor em reais), pra mostrar o que
   mudou de um mês pro outro. Nada sai do aparelho: o estudo é feito aqui, com os dados de quem está usando.
   Liberado pra todo mundo em 25/12/2026 (PRA_TODOS = true). Com false, só a conta principal vê. */
(function(){
const V=window.VIO,K=window.SABER,X=window.RAIOX;
if(!V||!K||!X||!window.PLANO||typeof PERFIS==='undefined')return;
const PRA_TODOS=true;
let FORCA=null; // só nos testes, pelo GWdev
const dona=()=>{try{return typeof GW!=='undefined'&&!!GW&&!!GW.role&&GW.role()==='owner'}catch(e){return false}};
const ligado=()=>FORCA!=null?!!FORCA:PRA_TODOS||dona();
const dinheiro=n=>V.cash(Math.round(Number(n)||0)); // com centavos, como o resto da página; respeita o olhinho

/* ---------- o retrato: tudo o que a conta precisa, tirado do que o app já sabe ---------- */
function coleta(praChat){
 const ag=PLANO.agora(),b=ag.b,s=ag.s,a=b.a||{},bank=S.bank||{},ok=bank.status==='ok';
 if(!(b.R>0))return null;                                   // sem saber quanto entra, não tem estudo
 const nm=t=>{const z=String(t||'Dívida').trim()||'Dívida';return praChat?safeTxt(z,60):z};
 const info={},ord={};b.caras.forEach((x,i)=>{ord[x.id]=i});
 for(const x of b.fixas)info[x.id]={forma:'parcelas',porMes:x.v,atr:!!x.atr};
 for(const x of b.mensais)info[x.id]={forma:x.acordo?'acordo':'mensal',porMes:x.v,rem:x.acordo?x.rem:null};
 for(const x of b.caras)info[x.id]={forma:'dito'};
 const dv=[];
 for(const d of b.ativas){const i=info[d.id]||{forma:'barata'};let late=false;try{late=i.forma==='parcelas'?!!i.atr:mLate(d)}catch(e){}
  let nv=3;try{nv=nivelDe(d)}catch(e){}
  dv.push({id:d.id,nome:nm(d.name),fam:mFam(d)[0],escolhida:!!d.familia,rem:i.rem!=null?i.rem:remOf(d),juros:+(mJuros(d)??0)||0,atrasada:late,nivel:nv,nivelDado:+d.nivel>=1||!!d.urgent,forma:i.forma,porMes:i.porMes||0,ordem:ord[d.id]})}
 for(const x of b.fixas)if(x.cartao)dv.push({id:x.id,nome:nm(x.nome),fam:'cartao',rem:x.rem,nivel:3,forma:'parcelas',porMes:x.v,cartao:true});
 // o plano das dívidas de verdade (as compras parceladas no cartão seguem na fatura e não contam como fila)
 const reais=b.todas.filter(x=>!x.cartao);
 const livre=!reais.length?0:reais.every(x=>s.pagas[x.id]!=null)?Math.max(...reais.map(x=>s.pagas[x.id])):null;
 const paraFila=b.caras.reduce((t,x)=>t+(((s.al[b.m0]||{})[x.id])||0),0);
 // a fatura: o que venceu e ficou aberto, e as que foram pagas só em parte
 let fatura=null;
 if(ok){let bl=[];try{bl=typeof billsInfo==='function'?billsInfo():[billInfo()].filter(Boolean)}catch(e){}
  const venc=bl.filter(z=>z&&z.open>.5&&z.due<TODAY),parc=[];
  for(const z of S.bills||[]){const tot=+z.total_amount||0,due=String(z.due_date||'').slice(0,10);if(!(tot>0)||!(due<TODAY))continue;
   const pg=(z.payments||[]).reduce((t,p)=>t+(+p.amount||0),0);if(pg>.5&&pg<tot-.5)parc.push(due)}
  for(const z of venc)if(!parc.includes(z.due))parc.push(z.due);
  fatura={aberta:venc.reduce((t,z)=>t+z.open,0),vencida:venc.length>0,parciais:parc}}
 const neg=ok&&!bank.semSaldo&&+bank.conta<-1?-bank.conta:0;
 // contas da agenda que passaram do dia (as das dívidas entram pelo atraso de cada dívida)
 let atrasos=0;try{const de=new Date(NOW);de.setDate(de.getDate()-30);for(const x of itemsBetween(de,pd(TODAY)))if(!x.done&&x.kind!=='receber'&&!x.plano&&!x.debt&&!x.bill&&x.on<TODAY)atrasos++}catch(e){}
 // o combinado dos últimos 60 dias: o que saiu e o que ficou pra trás
 let feitos=0,perdidos=0;try{const de=new Date(NOW);de.setDate(de.getDate()-60);for(const x of dvItens(de,pd(TODAY))){if(x.on>=TODAY)continue;if(x.done)feitos++;else if(!x.naFatura&&!x.plano)perdidos++}}catch(e){}
 return {hoje:TODAY,renda:b.R0,rendaSabida:true,sobra:b.G0,gastos:b.gastos,varia:!!b.varia,negocio:(a.entra||[]).some(v=>v==='empresa'||v==='freela'),
  reserva:ok&&S.invOk&&bank.caix!=null?+bank.caix||0:null,reservaDita:a.hoje==='reserva',reservaAlvo:b.resAlvo,dividas:dv,plano:{livre,temFila:reais.length>0,paraFila},
  fatura,contaNegativa:neg,atrasos,adesao:{feitos,perdidos},sonho:!!b.sonho,banco:!!b.me,mesesMedidos:b.me?b.me.n:0,hist:fotos()}}

/* o estudo pronto: pra tela (dinheiro no jeito do app, que some com o olhinho) ou pra conversa */
function agora(praChat){if(!ligado())return null;const x=coleta(!!praChat);return x?X.calc(x,K,praChat?null:dinheiro):null}

/* ---------- a foto do mês, guardada neste aparelho (some no "Reiniciar o app", junto com o resto) ---------- */
const CHAVE='vio-raiox';
function fotos(){try{const z=JSON.parse(localStorage.getItem(CHAVE)||'null');return z&&Array.isArray(z.h)?z.h.filter(f=>f&&typeof f.m==='string'):[]}catch(e){return []}}
function guarda(r){try{if(!r)return false;const old=fotos(),cur=old.find(z=>z.m===r.foto.m);
 if(cur&&(!X.fotoMudou(cur,r.foto)||(cur.em&&(pd(TODAY)-pd(cur.em))/864e5<7)))return false;
 localStorage.setItem(CHAVE,JSON.stringify({v:1,h:X.guardaFoto(old,{...r.foto,em:TODAY})}));return true}catch(e){return false}}

/* ---------- a tela: a aba Raio-X de "Seu perfil" (as peças vêm do web/perfil.js) ---------- */
const COR=['','var(--v-dim)','var(--v-act)','var(--v-coral)'],ICA=['','info','bell','fire'],MINT='var(--v-mint)';
const DICA={renda_varia:'Renda que varia',negocio:'Dinheiro do negócio',depois:'Depois da última parcela'};
/* o anel: 100 partes, começa no alto e anda no sentido do relógio; sem nota, só o trilho */
const anel=n=>`<div class="vpf-anel"><svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="vpf-g" x1="0" y1="1" x2="1" y2="0"><stop stop-color="#9064fb"/><stop offset="1" stop-color="#ddcaff"/></linearGradient></defs><g fill="none" stroke-width="8"><circle cx="50" cy="50" r="45" stroke="#ffffff18"/>${n>0?`<circle class="vpf-arco" cx="50" cy="50" r="45" stroke="url(#vpf-g)" pathLength="100" stroke-dasharray="${n} 100" stroke-linecap="round" transform="rotate(-90 50 50)"/>`:n===0?'<circle class="vpf-arco" cx="50" cy="50" r="45" stroke="none"/>':''}</g></svg>${n==null?'':`<b>${n}</b><span>de 100</span>`}</div>`;
function metodo(r){const W=K.nucleo.frentes.map(f=>`${f.nome.toLowerCase()} (${f.peso}%)`);
 return `A nota junta quatro frentes: ${W.slice(0,-1).join(', ')} e ${W[W.length-1]}. A fase sai da sua sobra, dos atrasos, do juro e de quando o plano fecha. Tudo calculado aqui no seu aparelho, com os seus dados.`
  +(r.teto!=null?` Enquanto a fase for “${r.fase.nome}”, a nota não passa de ${r.teto}.`:'')+(r.confianca==='alta'?'':r.banco?' Com mais um mês de banco, a leitura fica mais certeira.':' Com o banco conectado, a leitura fica mais certeira.')+(r.incerto?' Ainda não sei quanto você tem guardado.':'')}
const FRN=()=>K.nucleo.frentes.map(f=>f.nome);
function aba(r,lendo,se,redo){const F=window.PERFIL,{cab,linha,lista,frase,barras,dobra,sk}=F;
 const eSe=se&&se.length?cab('E se…')+`<div class="vpf-c vpf-pad vpf-ses">${se.map(([ic,t])=>frase(ic,t,{tile:true})).join('')}</div>`:'';
 // o banco ainda não chegou: o lugar da nota fica guardado, sem número
 if(lendo)return `<div class="vpf-nota"><div class="vpf-ntop">${anel(null)}<div style="flex:1">${sk('70%',20)}<p>${sk('92%',13)}</p></div></div><div class="vpf-bs">${FRN().map(n=>`<div><div class="vpf-bl"><span>${esc(n)}</span></div><span class="vpf-b"></span></div>`).join('')}</div></div>${cab('Sua fase')}<div class="vpf-c vpf-pad">${sk('52%',18)}<p class="vpf-pr">${sk('74%',13)}</p>${sk('94%',14)}</div>`;
 // sem saber quanto entra, não tem nota: a página diz o que falta em vez de mostrar zero
 if(!r)return `<div class="vpf-c vpf-va"><p>Ainda não sei quanto entra por mês, e sem isso a nota não sai. Me conta nas perguntas ou conecta o banco.</p>${redo||''}</div>${eSe}`;
 const ls=[];
 for(const a of r.alertas)if(a.k!=='grave')ls.push(linha('',ICA[a.n],COR[a.n],esc(a.t),esc(a.d)));
 for(const t of r.triagem)ls.push(linha(`data-dvver="${esc(t.id)}"`,t.k==='perguntar'?'help':'upRight',t.k==='perguntar'?'':'var(--v-coral)',esc(t.nome),esc(t.d)));
 if(r.vitoria)ls.push(linha(`data-dvver="${esc(r.vitoria.id)}"`,'trophy',MINT,'Vitória rápida: '+esc(r.vitoria.nome),esc(`É pequena e acaba em ${X.prazo(r.vitoria.meses)}. Vale matar antes das outras.`)));
 if(r.adapta)ls.push(linha('','gauge','','Passo menor',esc(r.adapta.t)));
 for(const d of r.dicas)ls.push(linha('','sparkle','',DICA[d.k]||'Dica',esc(d.t)));
 for(const e of r.encaminhar)ls.push(linha('',e.id==='cvv'?'heart':'shield',e.id==='cvv'?'#ffb3c7':MINT,esc(e.rotulo),esc(e.para)));
 return `<div class="vpf-nota" data-n="${r.nota}"><div class="vpf-ntop">${anel(r.nota)}<div><h2>${esc(r.faixa.nome)}</h2><p>${esc(r.frase)}</p></div></div>
${barras(r.frentes.map(f=>[esc(f.nome),f.n,`data-rxf="${f.id}"`]))}${dobra('nota','Como a nota é calculada',`<p class="vpf-ex">${esc(metodo(r))}</p>`,{cls:''})}</div>
${cab('Sua fase')}<div class="vpf-c vpf-pad" data-rx="fase"><h3>${esc(r.fase.nome)}</h3><p class="vpf-pr">${esc(r.fase.porque)}</p>${r.fase.passos.map((t,i)=>frase(i?'arrowRight':'flag',esc(t))).join('')}</div>
${ls.length?lista(ls.join('')):''}${eSe}`}
window.RXT={ligado,estudo:()=>agora(false),aba,guarda}; // "Seu perfil" (web/plano.js) monta a aba; as Novidades perguntam se ela aparece

/* ---------- a conversa: o Dito recebe o estudo junto com a situação ---------- */
if(typeof snapshot==='function'){const s0=snapshot;
 // o raio_x vai logo no começo da situação: a conversa de teste corta a situação quando ela é grande, e o estudo não pode ser o que fica de fora
 snapshot=function(){const z=s0.apply(this,arguments);try{const r=agora(true);if(r&&z&&typeof z==='object'){guarda(r);return Object.assign({hoje:z.hoje,raio_x:X.paraChat(r)},z)}}catch(e){console.warn('raio-x na conversa',e)}return z}}

if(window.GWdev)setTimeout(()=>{if(window.GWdev)window.GWdev.raiox={liga:v=>{FORCA=v==null?null:!!v},ligado,coleta:c=>coleta(!!c),agora:c=>agora(!!c),chat:()=>{const r=agora(true);return r?X.paraChat(r):null},guarda:()=>guarda(agora(false)),fotos,situacao:()=>snapshot()}},0);
})();
