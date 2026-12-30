/* ================= DESATOU · Recap do ano: "Seu 2026" =================
   O ano inteiro em telas cheias, uma puxando a outra. Quem conta é o fio da marca: ele chega com um nó, desata, e em cada tela vira uma
   coisa do ano da pessoa (o anel do que saiu, a linha dos doze meses, as fatias, os pontos, a escada das assinaturas, os 365 dias, os nós das
   dívidas, a maré da conta do futuro) até virar o "d". É um corpo só, com 366 pontos: um pra cada dia.
   Regras do fio (as mesmas dos vídeos): só curva, degradê da marca, luz no alto à esquerda, passa por trás do texto e sempre tem trabalho.
   Fundo sempre no preto do app.

   O tempo é o da música (web/recap_som.js): 100 batidas por minuto, compasso de 2,4 s, e cada tela dura compassos inteiros. O que cai, salta ou
   carimba, cai em cima da batida: por isso os horários são 600, 1200, 1800… A corda que toca é feita com os doze meses da pessoa.

   Toque na direita passa, na esquerda volta, segurar pausa. Com "reduzir movimento" nada anda sozinho: a pessoa passa.
   Tela sem dado não aparece. O gasto que a pessoa marcou como cuidado não aparece em nenhuma tela daqui, porque daqui sai print.
   O cartão do fim sai sem valor, a não ser que a pessoa ligue. Nunca leva nome, banco, dívida nem sonho. */
(function(){const V=window.VIO,R=window.RECAP,A=window.ASSIN;if(!V||!R||!A)return;
const {VI,hap,calm,PG,MESL,dayLong,E_OUT,POP,E_VEM}=V,SOM=window.RSOM&&window.RSOM.app,cent=v=>Math.round((+v||0)*100)/100,lim=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),liso=(a,b,x)=>{const t=lim((x-a)/(b-a));return t*t*(3-2*t)};
const pl=(n,a,b)=>n+' '+(n===1?a:b),DIAS=['domingo','segunda','terça','quarta','quinta','sexta','sábado'],isoDe=a=>typeof a==='number'?ymd(new Date(a)):String(a||'').slice(0,10);

/* ---------- o ano em números ---------- */
function dados(y){const c=R.conta(y),ms=R.meses().filter(m=>m.startsWith(y)),fim=y===TODAY.slice(0,4)?TODAY:y+'-12-31',ini=[R.desde(),y+'-01-01'].sort()[1]||y+'-01-01',o={y,c,fim,ini,ate:y===TODAY.slice(0,4)&&TODAY.slice(5)<'12-20'};
 o.meses=ms.map(m=>{const q=R.conta(m);return {m,v:q.sai,e:q.ent,s:q.sobra,ok:R.inteiro(m)&&(m!==YM||NOW.getDate()>=24)}});const cheio=o.meses.filter(x=>x.ok);
 o.caro=cheio.slice().sort((a,b)=>b.v-a.v)[0];o.leve=cheio.slice().sort((a,b)=>a.v-b.v)[0];o.azuis=cheio.filter(x=>x.s>0).length;
 o.gr=c.gr.filter(x=>!/^(cuid|fatura)$/.test(x.k)).slice(0,4);o.lug=c.lug.filter(z=>!/^(assin|casa|educacao)$/.test(z.g)&&z.q>=3).sort((a,b)=>b.q-a.q||b.v-a.v).slice(0,5);
 o.subs=c.lug.filter(z=>z.g==='assin').sort((a,b)=>a.v-b.v);o.sub=(c.g.assin||{}).v||0;
 // dia a dia: só o gasto que a pessoa escolhe (conta, aluguel e dívida não contam)
 const dd=[];for(let d=pd(ini);ymd(d)<=fim;d.setDate(d.getDate()+1)){const iso=ymd(d);dd.push({d:iso,w:d.getDay(),v:c.livre[iso]||0})}o.dd=dd;o.n=dd.length;
 const fora=new Set(dd.slice().sort((a,b)=>b.v-a.v).slice(0,Math.ceil(dd.length*.01)).map(x=>x.d));o.sem=DIAS.map((n,w)=>{const l=dd.filter(x=>x.w===w&&!fora.has(x.d));return {w,n,v:l.length?l.reduce((a,x)=>a+x.v,0)/l.length:0}});
 o.pico=dd.slice().sort((a,b)=>b.v-a.v)[0];if(o.pico&&o.pico.v>0){const t=c.txs.filter(t=>String(t.date||'').slice(0,10)===o.pico.d&&!/^(cuid|casa|divida|fatura|educacao)$/.test(R.grupo(t))).sort((a,b)=>val(b)-val(a))[0];o.pico.l=t?R.lugar(t,R.grupo(t)):''}
 o.zeros=dd.filter(x=>x.v<=0&&x.d<TODAY);let s=0,m=0,f='';for(const x of dd){if(x.v<=0&&x.d<TODAY){s++;if(s>m){m=s;f=x.d}}else s=0}o.seq={n:m,ate:f};
 // dívidas: o que foi pago no ano e as que acabaram nele
 const ps=(S.debts||[]).flatMap(d=>(d.payments||[]).filter(p=>p&&isoDe(p.at).startsWith(y)).map(p=>+p.v||0));o.pago=cent(ps.reduce((a,b)=>a+b,0));
 o.quit=(S.debts||[]).filter(d=>{if(d.status!=='quitada')return false;const l=d.payments||[],u=l.length?isoDe(l[l.length-1].at):isoDe(d.updatedAt);return u.startsWith(y)});
 // o que ficou guardado: o maior entre o que foi pra caixinha pelo banco e o que ela marcou nos sonhos, pra não contar duas vezes
 const son=(S.dreams||[]),dep=son.flatMap(d=>(d.deposits||[]).filter(p=>p&&isoDe(p.at).startsWith(y)).map(p=>+p.v||0)).reduce((a,b)=>a+b,0);o.guardou=cent(Math.max(0,c.guard,dep));o.tem=cent(Math.max(+S.bank.caix||0,son.filter(d=>!d.done).reduce((a,d)=>a+(+d.saved||0),0)));if(y!==TODAY.slice(0,4))o.tem=0;
 o.sonho=son.filter(d=>!d.done&&+d.cost>(+d.saved||0)).sort(dOrd)[0]||null;o.trof=R.trofeus(y);
 const nm=Math.max(1,cheio.length||ms.length),vd=k=>k==='delivery'||k==='comida'||k==='mercado'?c.det[k]||{v:0,n:0}:c.g[k]||{v:0,n:0};o.nm=nm;o.vd=vd;o.tipo=tipo(o);
 o.ano2=y===TODAY.slice(0,4)||+y+1===+TODAY.slice(0,4)&&TODAY.slice(5,7)<='02'?prox(o):null;
 o.v12=Array.from({length:12},(_,i)=>{const m=o.meses.find(x=>+x.m.slice(5,7)===i+1);return m&&m.v>0?m.v:null});o.nt=window.RSOM?RSOM.notas(o.v12):null;return o}
/* que ano foi esse: a característica que mais passou do normal */
function tipo(o){const {c,vd,nm}=o,de=vd('delivery'),tr=c.txs.filter(t=>/UBER|\b99\b|99 ?(POP|APP|TAXI)/.test(nrm(t.description))&&R.grupo(t)==='transporte').length,z=o.n?o.zeros.length/o.n:0,s=Math.max(1,c.sai),L=[
  {q:o.quit.length*1.4,n:'Mão de desatar nó',t:`${pl(o.quit.length,'dívida','dívidas')} a menos na sua vida. Isso aqui é raro.`,v:`${pl(o.quit.length,'dívida','dívidas')} a menos na minha vida. Isso aqui é raro.`,k:'15-vitoria'},
  {q:c.ent>0?o.guardou/c.ent/.08:0,n:'Formiguinha',t:'Foi guardando de pouco em pouco, mês atrás de mês.',k:'14-orgulho'},
  {q:de.n/nm/6,n:'Cozinha fechada',t:`${pl(de.n,'pedido','pedidos')} de delivery. O fogão tirou o ano de folga.`,k:'05-risada'},
  {q:tr/nm/8,n:'Banco de trás',t:`${pl(tr,'corrida','corridas')} de aplicativo. A cidade você viu pela janela.`,v:`${pl(tr,'corrida','corridas')} de aplicativo. A cidade eu vi pela janela.`,k:'20-assobio'},
  {q:o.subs.length/9,n:'Sócio de tudo',t:`${pl(o.subs.length,'assinatura','assinaturas')}. Faltou só a do clube da esquina.`,k:'07-oculos'},
  {q:z/.45,n:'Modo avião',t:`${pl(o.zeros.length,'dia','dias')} sem gastar. O cartão até descansou.`,k:'17-alivio'},
  {q:((c.g.compras||{}).v||0)/s/.16,n:'Sacola na mão',t:'Compra foi o que mais fugiu do normal no seu ano.',v:'Compra foi o que mais fugiu do normal no meu ano.',k:'10-surpresa'},
  {q:vd('mercado').v/s/.24,n:'Carrinho cheio',t:'O mercado foi o seu lugar. E comer em casa sai mais barato.',v:'O mercado foi o meu lugar. E comer em casa sai mais barato.',k:'04-ideia'},
  {q:.45,n:'Casa em primeiro lugar',t:'As contas da casa vieram antes de tudo.',k:'11-parceria'}];return L.sort((a,b)=>b.q-a.q)[0]}
/* o ano que vem: metade do hábito que mais pesa, e o que isso adianta na conta do roteiro */
function prox(o){const L=[['delivery','o delivery'],['transporte','o transporte'],['comida','comer fora'],['lazer','o lazer'],['compras','as compras']].map(([k,n])=>({k,n,v:o.vd(k).v/o.nm})).filter(x=>x.v>=40).sort((a,b)=>b.v-a.v)[0];if(!L)return null;const g=cent(L.v/2);let t='',alvo=null;
 try{const b=PLANO.base(),a=PLANO.simula(),n=PLANO.simula({mais:g}),em=x=>{const d=new Date(NOW.getFullYear(),NOW.getMonth()+x-1,1);return MES[d.getMonth()].toLowerCase()+' de '+d.getFullYear()},dif=(q,w)=>q-w===1?'1 mês':q-w+' meses';
  if(b.todas.length&&n.livre!=null)t=a.livre!=null&&a.livre>n.livre?`Suas dívidas acabam ${dif(a.livre,n.livre)} antes, em ${em(n.livre)}.`:`Suas dívidas acabam em ${em(n.livre)}.`;
  else if(b.sonho&&n.sonMes!=null){alvo=o.sonho;t=a.sonMes!=null&&a.sonMes>n.sonMes?`${b.sonho.name} chega ${dif(a.sonMes,n.sonMes)} antes, em ${em(n.sonMes)}.`:`${b.sonho.name} chega em ${em(n.sonMes)}.`}}catch(e){console.warn('recap do ano',e)}
 return {...L,g,t,sonho:alvo||o.sonho}}

/* ================= o fio ================= */
const N=366,C=9; // x y z grossura r g b alfa ligado-no-próximo
const G=[[0,128,146,255],[.1,124,116,252],[.22,130,92,250],[.32,172,84,250],[.42,222,82,246],[.5,244,78,214],[.58,252,76,166],[.68,252,86,136],[.78,247,88,100],[.88,244,112,84],[.94,247,150,76],[1,255,200,98]];
const cor=u=>{u=lim(u);let i=0;while(i<G.length-2&&G[i+1][0]<u)i++;const a=G[i],b=G[i+1],f=lim((u-a[0])/(b[0]-a[0]));return [a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f,a[3]+(b[3]-a[3])*f]},COR=Array.from({length:N},(_,i)=>cor(i/(N-1)));
const MENTA=[117,224,189],CINZA=[52,48,62],CORAL=[255,146,143];
const poe=(P,i,x,y,w,c,z=0,a=1,l=1)=>{const k=i*C;P[k]=x;P[k+1]=y;P[k+2]=z;P[k+3]=w;P[k+4]=c[0];P[k+5]=c[1];P[k+6]=c[2];P[k+7]=a;P[k+8]=l};
/* n pontos com a mesma distância num caminho */
function igual(p,n){const L=[0];for(let i=1;i<p.length;i++)L.push(L[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));const T=L[L.length-1],o=[];let j=0;for(let i=0;i<n;i++){const q=T*i/(n-1);while(j<L.length-2&&L[j+1]<q)j++;const f=L[j+1]>L[j]?(q-L[j])/(L[j+1]-L[j]):0;o.push([p[j][0]+(p[j+1][0]-p[j][0])*f,p[j][1]+(p[j+1][1]-p[j][1])*f])}return o}
function bez(n){let [x,y]=n;const p=[[x,y]];for(let k=2;k+5<n.length;k+=6){const [a,b,c,e,f,g]=n.slice(k,k+6);for(let s=1;s<=60;s++){const t=s/60,u=1-t;p.push([u*u*u*x+3*u*u*t*a+3*u*t*t*c+t*t*t*f,u*u*u*y+3*u*u*t*b+3*u*t*t*e+t*t*t*g])}x=f;y=g}return p}
/* passa por todos os pontos sem inventar pico: a curva dos doze meses */
function mono(p){const n=p.length,m=[],t=[];for(let i=0;i<n-1;i++)m[i]=(p[i+1][1]-p[i][1])/(p[i+1][0]-p[i][0]);t[0]=m[0];t[n-1]=m[n-2];for(let i=1;i<n-1;i++)t[i]=m[i-1]*m[i]<=0?0:2*m[i-1]*m[i]/(m[i-1]+m[i]);const o=[];for(let i=0;i<n-1;i++){const h=p[i+1][0]-p[i][0];for(let s=0;s<40;s++){const u=s/40,u2=u*u,u3=u2*u;o.push([p[i][0]+h*u,(2*u3-3*u2+1)*p[i][1]+(u3-2*u2+u)*h*t[i]+(-2*u3+3*u2)*p[i+1][1]+(u3-u2)*h*t[i+1]])}}o.push(p[n-1]);return o}

/* as formas. Cada uma devolve f(t,P): escreve os 366 pontos no instante t (segundos desde que a tela entrou). g tem o tamanho da tela */
const F={
 caminho(p,w,o={}){const q=igual(p,N),b=o.boia||0;const f=(t,P)=>{for(let i=0;i<N;i++)poe(P,i,q[i][0],q[i][1]+(b?Math.sin(t*1.7+i/N*5.2)*b:0),w,o.c?o.c(i/(N-1)):COR[i],o.z?o.z(i/(N-1)):0)};f.cruza=!!o.z;return f},
 /* o nó: laço de verdade, com o fio passando por cima e por baixo, e as duas pontas saindo da tela. solta: em que segundo ele cede. entra: true, ou quantos
    segundos da entrada já passaram quando a tela começa */
 no(g,cx,cy,r,w,o={}){const Z=o.solta||3.3,T=1.93,q=[];for(let i=0;i<=260;i++){const t=-T+2*T*i/260;q.push([t*t*t-3*t,-(t*t*t*t-4*t*t),t*t*t*t*t/5-2.25*t])} // 2.25: a troca de andar cai no meio do caminho entre dois cruzamentos
  const f=(t,P)=>{const b=.2+Math.sin(t*1.15-.62)*.14,cs=Math.cos(b),sn=Math.sin(b),ap=1-.17*liso(Z-1.5,Z-.4,t)+(t>Z-.5&&t<Z?Math.sin(t*70)*.016*liso(Z-.5,Z-.1,t):0),R0=r*ap,y0=cy+Math.sin(t*1.5)*4*g.k,m=q.map(([x,y,z])=>[cx+(x*cs+z*sn)*R0,y0+(y-1.9)*R0,z*cs-x*sn]);
   const a=m[0],b2=m[m.length-1],a1=m[3],b1=m[m.length-4],e=(p,p1,X,Y)=>{const dx=p[0]-p1[0],dy=p[1]-p1[1],h=Math.hypot(dx,dy)||1,L=80*g.k;return bez([p[0],p[1],p[0]+dx/h*L,p[1]+dy/h*L,X+(p[0]>X?1:-1)*g.W*.22,Y,X,Y])};
   const pa=e(a,a1,a[0]<cx?-40:g.W+40,cy-r*3.1).reverse(),pb=e(b2,b1,b2[0]<cx?-40:g.W+40,cy-r*2.2),pt=[...pa.slice(0,-1),...m,...pb.slice(1)],na=pa.length-1,nm=m.length,Q=igual3(pt.map((p,i)=>[p[0],p[1],i<na?a[2]:i>=na+nm?b2[2]:p[2]]));
   const h=o.entra?N*(1-Math.pow(1-lim((t+(+o.entra===1?.12:o.entra))/1.25),2.6)):N;for(let i=0;i<N;i++)poe(P,i,Q[i][0],Q[i][1],w*(1+.05*Q[i][2]),COR[i],Q[i][2],i<=h?1:0)};f.cruza=true;return f},
 anel(cx,cy,r,w,pct){const cheio=pct>=.995,f=(t,P)=>{const a0=-Math.PI/2,gr=cheio?0:w*1.35/r,x=lim(pct,.04,cheio?Math.min(pct,1.3):.96),n1=cheio?N:Math.round(N*x),A1=cheio?2*Math.PI*Math.max(1.06,x):2*Math.PI*x-gr;
   for(let i=0;i<N;i++){if(i<n1){const u=i/(n1-1),an=a0+gr/2+A1*u,vt=cheio?Math.max(0,(an-a0)/(2*Math.PI)-.86):0,rr=r+vt*w*5.2;poe(P,i,cx+Math.cos(an)*rr,cy+Math.sin(an)*rr,w,cor(u),cheio?u<.5?-1:1:0,1,i===n1-1?0:1)}
    else{const u=(i-n1)/Math.max(1,N-n1-1),an=a0+gr/2+A1+gr+(2*Math.PI-A1-2*gr)*u;poe(P,i,cx+Math.cos(an)*r,cy+Math.sin(an)*r,w,MENTA,0,1,i===N-1?0:1)}}};f.cruza=cheio;return f},
 /* pedaços de fio: as fatias (deitadas) e os dias da semana (em pé). l: [x0,y0,x1,y1,grossura,cor0,cor1] */
 pecas(l){const m=l.length,q=Math.floor(N/m);return (t,P)=>{for(let i=0;i<N;i++){const j=Math.min(m-1,Math.floor(i/q)),n=j===m-1?N-q*(m-1):q,u=(i-j*q)/(n-1),[x0,y0,x1,y1,w,a,b]=l[j];poe(P,i,x0+(x1-x0)*u,y0+(y1-y0)*u,w,typeof a==='number'?cor(a+(b-a)*u):a,0,1,u>=1?0:1)}}},
 /* pontos soltos: l[i]=[x,y,grossura,cor,alfa] */
 pontos(l){const f=(t,P)=>{const on=(t*.42)%1.35-.15;for(let i=0;i<N;i++){const p=l[i]||l[l.length-1],e=(i/l.length-on)/.05;poe(P,i,p[0],p[1],l[i]?p[2]*(1+.2*Math.exp(-e*e)):0,p[3],0,l[i]?p[4]:0,0)}};f.solto=true;return f},
 /* um laço pra cada nó. Eles vão abrindo, um de cada vez, até o fio ficar solto. o meio de cada um cai na batida: 1,2 s, 1,8 s, 2,4 s… */
 lacos(g,cy,r,w,cs,fica){const n=cs.length,na=Math.round(N*.1),q=(N-2*na)/n,lim2=j=>j<=0?cs[0]-(n>1?(cs[1]-cs[0])/2:g.W*.3):j>=n?cs[n-1]+(n>1?(cs[1]-cs[0])/2:g.W*.3):(cs[j-1]+cs[j])/2,f=(t,P)=>{for(let i=0;i<N;i++){const vai=Math.sin((i/(N-1))*Math.PI*2+t*1.3)*7*g.k;let x,y=cy,z=0,a=0;
   if(i<na)x=-24+(lim2(0)+24)*i/na;else if(i>=N-na)x=lim2(n)+(g.W+24-lim2(n))*(i-(N-na))/(na-1);
   else{const u=(i-na)/q,j=Math.min(n-1,Math.floor(u)),s=u-j,x0=lim2(j),x1=lim2(j+1),c=cs[j],an=2*Math.PI*lim((s-.2)/.6),xl=x0+(x1-x0)*s,xo=s<.2?x0+(c-x0)*s/.2:s>.8?c+(x1-c)*(s-.8)/.2:c+Math.sin(an)*r*1.04;a=1-(1-fica)*liso(0,1,(t-.9-j*.6)/.6);x=xl+(xo-xl)*a;y=cy-(1-Math.cos(an))*r*a;z=a>.06?(s<.5?-1:1)*lim(a*3):0}
   const e=j=>1-(1-fica)*liso(0,1,(t-.9-j*.6)/.6);poe(P,i,x,y+vai*(1-(i<na?e(0):i>=N-na?e(n-1):a)),w,COR[i],z)}};f.cruza=true;return f},
 /* a maré: o fio é a linha d'água e o que está embaixo enche junto */
 mare(g,y0,y1,w){const f=(t,P)=>{const s=liso(0,1,(t-.6)/1.9),y=y0+(y1-y0)*(1-Math.pow(1-s,1.6)),am=g.k*(5+13*(1-liso(1.4,3.4,t)));for(let i=0;i<N;i++){const u=i/(N-1),x=-24+(g.W+48)*u;poe(P,i,x,y+Math.sin(u*7.2+t*2.1)*am+Math.sin(u*3.1-t*1.4)*am*.7,w,COR[i])}};f.mare=true;return f},
 /* o "d" da marca */
 marca(cx,cy,s,b=1.6){const D=[43.3,46.5,41,45.2,37,44.2,33,44.2,9,44.2,8,83.8,32,83.8,48,83.8,84,50,84,26,84,8,60,8,60,28,60,42,60,56,60,70,60,79,65,82.3,71,82.3,79,82.3,84,78,86,71].map((v,i)=>i%2?cy+(v-46)*s:cx+(v-47)*s);return F.caminho(bez(D),12.3*s,{z:u=>u<.592?1:-1,boia:b*s})}};
function igual3(p){const L=[0];for(let i=1;i<p.length;i++)L.push(L[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));const T=L[L.length-1],o=[];let j=0;for(let i=0;i<N;i++){const q=T*i/(N-1);while(j<L.length-2&&L[j+1]<q)j++;const f=L[j+1]>L[j]?(q-L[j])/(L[j+1]-L[j]):0,a=p[j],b=p[j+1];o.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f])}return o}

/* ---------- desenhar: um tubo brilhante, com a mesma luz do símbolo ---------- */
const NX=new Float32Array(N),NY=new Float32Array(N),BR=new Float32Array(N),FX=new Float32Array(N),LX=-.62,LY=-.785,rgb=(r,g,b)=>`rgb(${r|0},${g|0},${b|0})`;
const mis=(P,k,c,f)=>rgb(P[k+4]+(c[0]-P[k+4])*f,P[k+5]+(c[1]-P[k+5])*f,P[k+6]+(c[2]-P[k+6])*f),ESC=[74,30,118],LUZ=[255,250,255];
function pinta(x,P,o={}){const {cruza=false,fundo='#09090d',refl=-1}=o;
 for(let i=0;i<N;i++){const a=Math.max(0,i-1),b=Math.min(N-1,i+1),A0=P[a*C+8]>.5||a===i?a:i,B0=P[i*C+8]>.5?b:i;let tx=P[B0*C]-P[A0*C],ty=P[B0*C+1]-P[A0*C+1];const m=Math.hypot(tx,ty)||1;let nx=-ty/m,ny=tx/m,d=nx*LX+ny*LY;if(d<0){nx=-nx;ny=-ny;d=-d}NX[i]=nx;NY[i]=ny;BR[i]=Math.pow(lim((d-.12)/.88),1.25);FX[i]=liso(0,.45,d)}
 /* um fio é uma sequência de pontos ligados. Onde ele cruza por cima dele mesmo, vira dois andares: o de baixo sai antes, e o de cima
    leva um vão escuro em volta, menos perto da emenda dos dois */
 const fios=[],pt=[];let i=0;while(i<N){if(P[i*C+7]<.02||P[i*C+3]<.3){i++;continue}let j=i;while(j<N-1&&P[j*C+8]>.5&&P[(j+1)*C+7]>=.02)j++;if(j===i)pt.push(i);else if(!cruza)fios.push([i,j,true,true,0,i,j]);else{const and=(b,c)=>P[b*C+2]>.1?1:P[b*C+2]<-.1?0:c;let c=0;for(let b=i;b<=j;b++)if(Math.abs(P[b*C+2])>.1){c=P[b*C+2]>0?1:0;break}for(let a=i,b=i;b<=j;b++){const m=b<j?and(b+1,c):c;if(b===j||m!==c){fios.push([a,b,a===i,b===j,c,i,j]);a=b;c=m}}}i=j+1}
 x.lineJoin='round';
 const risca=(a,b,ox,oy,on,l,cr,al)=>{x.beginPath();let sx=0,sy=0;for(let i=a;i<=b;i++){const k=i*C,w=P[k+3],px=P[k]+(ox+NX[i]*on)*w,py=P[k+1]+(oy+NY[i]*on)*w;if(i===a||on&&NX[i]*sx+NY[i]*sy<0)x.moveTo(px,py);else x.lineTo(px,py);sx=NX[i];sy=NY[i]}x.lineWidth=l;x.strokeStyle=cr;x.globalAlpha=al;x.stroke()};
 const deg=(a,b,c,fa,fb)=>{const k=a*C,q=b*C;if(Math.abs(P[k]-P[q])+Math.abs(P[k+1]-P[q+1])<.5)return mis(P,k,c,fa);const g=x.createLinearGradient(P[k],P[k+1],P[q],P[q+1]);g.addColorStop(0,mis(P,k,c,fa));g.addColorStop(1,mis(P,q,c,fb));return g};
 const med=(t,j)=>(P[t[0]*C+j]+P[t[1]*C+j])/2,ponta=(t,l,c,f,ox=0,oy=0,on=0)=>{for(const [e,i] of [[t[2],t[0]],[t[3],t[1]]])if(e){const k=i*C,w=P[k+3];x.globalAlpha=P[k+7];x.fillStyle=mis(P,k,c,typeof f==='function'?f(i):f);x.beginPath();x.arc(P[k]+(ox+NX[i]*on)*w,P[k+1]+(oy+NY[i]*on)*w,w*l/2,0,7);x.fill()}};
 /* quanto a cor aguenta de brilho: no cinza do que não importa, quase nada */
 const lum=i=>{const k=i*C;return .3+.7*lim((P[k+4]+P[k+5]+P[k+6]-150)/330)},faixa=(l,f)=>t=>{const w=med(t,3);if(w<5)return;const [a,b]=ab(t),q=i=>f*FX[i]*lum(i);risca(a,b,0,0,.15,w*l,deg(a,b,LUZ,q(a),q(b)),med(t,7));ponta(t,l,LUZ,q,0,0,.15)};
 /* cada trecho sobra dois pontos pra cada lado, pra emenda não aparecer, sem passar da ponta do fio (senão ligaria uma barra na outra).
    Tudo opaco: sobra em cima de sobra não clareia */
 const ab=t=>[t[2]?t[0]:Math.max(t[4],t[0]-2),t[3]?t[1]:Math.min(t[5],t[1]+2)],passo=[
  t=>{const [a,b]=ab(t);risca(a,b,0,0,0,med(t,3),deg(a,b,ESC,.42,.42),med(t,7));ponta(t,1,ESC,.42)},
  t=>{const [a,b]=ab(t);risca(a,b,LX*.035,LY*.035,0,med(t,3)*.87,deg(a,b,LUZ,0,0),med(t,7));ponta(t,.87,LUZ,0,LX*.035,LY*.035)},
  faixa(.6,.07),faixa(.46,.13),faixa(.3,.2),
  t=>{const w=med(t,3);if(w<5)return;const [a,b]=ab(t),q=i=>(.1*FX[i]+.78*BR[i])*lum(i);if(BR[a]+BR[b]<.04)return;risca(a,b,0,0,.335,Math.max(1,w*.075),deg(a,b,LUZ,q(a),q(b)),med(t,7));ponta(t,.075,LUZ,q,0,0,.335)}];
 x.lineCap='butt';const corta=([a,b,i0,j0,,ci,cj])=>{const l=[];for(let q=a;q<b;q+=9)l.push([q,Math.min(b,q+9),q===a&&i0,q+9>=b&&j0,ci,cj]);return l};
 if(cruza)fios.sort((a,b)=>a[4]-b[4]);
 if(!cruza){const l=fios.flatMap(corta);for(const p of passo)for(const t of l)p(t)}
 else for(const f of fios){const [a,b,i0,j0,c]=f,m=(a+b>>1)*C,v=lim(Math.abs(P[m+2])*2.2),a1=i0?a:a+5,b1=j0?b:b-5;if((c||f!==fios[0])&&v>.05&&b1-a1>2)risca(a1,b1,0,0,0,P[m+3]*(1+.3*v),fundo,P[m+7]);const l=corta(f);for(const p of passo)for(const t of l)p(t)}
 // o reflexo que corre pelo fio, uma volta a cada 3 segundos
 if(refl>=0&&fios.length){const u=refl*(N+30)-15,a=Math.max(0,Math.round(u-5)),b=Math.min(N-1,Math.round(u+5));let junto=b-a>3;for(let i=a;i<b&&junto;i++)junto=P[i*C+8]>.5&&P[i*C+7]>.5;if(junto){x.lineCap='round';risca(a,b,0,0,.27*(NX[a]*NX[b]+NY[a]*NY[b]>0?1:0),P[a*C+3]*.17,'#fff',.6*P[a*C+7])}}
 for(const i of pt){const k=i*C,r=P[k+3]/2;x.globalAlpha=P[k+7];x.fillStyle=mis(P,k,LUZ,0);x.beginPath();x.arc(P[k],P[k+1],r,0,7);x.fill();if(r>2.6){x.globalAlpha=P[k+7]*.5;x.fillStyle='#fff';x.beginPath();x.arc(P[k]-r*.3,P[k+1]-r*.36,r*.26,0,7);x.fill()}}
 x.globalAlpha=1}
/* a água embaixo da linha: as cores do fio, bem escuras, pra o texto continuar mandando */
function agua(x,P,W,H,al=1,dy=0){x.save();x.translate(0,dy);const g=x.createLinearGradient(0,0,W,0);for(const [u,r,gg,b] of G)g.addColorStop(u,rgb(9+(r-9)*.42,9+(gg-9)*.42,13+(b-13)*.42));x.beginPath();x.moveTo(P[0],P[1]);for(let i=1;i<N;i++)x.lineTo(P[i*C],P[i*C+1]);x.lineTo(W+30,H+4);x.lineTo(-30,H+4);x.closePath();x.globalAlpha=al;x.fillStyle=g;x.fill();
 let y=H;for(let i=0;i<N;i+=8)y=Math.min(y,P[i*C+1]);const v=x.createLinearGradient(0,y,0,H);v.addColorStop(0,'rgba(9,9,13,0)');v.addColorStop(1,'rgba(9,9,13,.62)');x.fillStyle=v;x.fill();x.restore();x.globalAlpha=1}

/* ---------- o fio andando de uma forma pra outra ----------
   A tela tem um, e o vídeo que a pessoa manda (web/recap_video.js) tem o dele. P: como o fio está agora. tt: o relógio que não zera */
const quart=t=>t<.5?8*t*t*t*t:1-8*Math.pow(1-t,4);
const novoFio=()=>({P:new Float32Array(N*C),de:new Float32Array(N*C),alvo:new Float32Array(N*C),forma:null,fi:0,fd:0,cz:false,jt:0,ag:null,tt:0});
/* o fio começa todo do lado de fora, à esquerda, e entra dando o nó */
const comeca=(f,g)=>{for(let i=0;i<N;i++)poe(f.P,i,-60-(1-i/(N-1))*260,g.y(240),24*g.k,COR[i]);f.forma=null;f.ag=null};
/* troca de forma no segundo t da tela, em dur segundos (0: na hora) */
function troca(s,f,dur,t){s.de.set(s.P);if(s.forma&&s.forma.mare&&!f.mare&&dur)s.ag={P:Float32Array.from(s.P),t:s.tt};s.cz=s.cz&&s.fd>0&&(t-s.fi)<s.fd||!!(s.forma&&s.forma.cruza);const so=!!(s.forma&&s.forma.solto);s.jt=so===!!f.solto?0:f.solto?1:2;s.forma=f;s.fi=t;s.fd=dur}
/* entre uma forma e outra. Fio que vira pontos (jt 1) solta e afina logo, e os pontos voam pequenos; pontos que viram fio (jt 2) chegam
   pequenos, entram na fila e só então emendam. Sem isso, no meio do caminho vira um monte de pedaço grosso */
function desenha(s,x,g,t,refl){const f=s.forma;if(!f)return;f(t,s.alvo);const p=s.fd>0?(t-s.fi)/s.fd:9,ES=.38;let cruza=!!f.cruza;
 if(p<1+ES){for(let i=0;i<N;i++){const e=quart(lim(p*(1+ES)/1-ES*i/(N-1)));for(let j=0;j<C;j++){const k=i*C+j;s.P[k]=s.de[k]+(s.alvo[k]-s.de[k])*(j===8?s.jt===2?lim((e-.9)/.06):s.alvo[k]<s.de[k]?Math.min(1,e*(s.jt?14:4)):e:j===3&&s.jt?s.jt===1?Math.min(1,e*5):e*e*e:j===7&&s.alvo[k]>s.de[k]?Math.min(1,e*9):e)}}cruza=cruza||s.cz}else s.P.set(s.alvo);
 if(f.mare){const a=liso(.45,1.05,(t-s.fi)/Math.max(.01,s.fd||.01));if(a>0){s.ag=null;agua(x,s.P,g.W,g.H,a,0)}}else if(s.ag){const u=(s.tt-s.ag.t)/.5;if(u>=1)s.ag=null;else agua(x,s.ag.P,g.W,g.H,1,u*u*(g.H*.75))}pinta(x,s.P,{cruza,refl})}
/* os doze meses tocando: a luz corre pelo fio e para em cima do mês da vez. br: [quando começa, x de cada mês] */
const luzNota=(P,br,t)=>{const u=(t-br[0])/.15;if(u<-.4||u>12.2)return -1;const x=br[1](lim(u,-.4,11.6));let i=0;while(i<N-1&&P[i*C]<x)i++;return (i+15)/(N+30)};

/* ================= as telas ================= */
const Q={on:false,el:null,x:null,cv:null,cen:[],i:-1,t:0,ant:0,raf:0,pausa:false,segura:false,oc:false,D:null,g:null,fio:novoFio(),ev:[],cont:[],prev:null,rl:0,fixo:false,carta:null,cu:'',prep:-1};
const din=(v,c=0)=>Q.oc?'R$\u00a0••••':'R$\u00a0'+Math.abs(+v||0).toLocaleString('pt-BR',{minimumFractionDigits:c,maximumFractionDigits:c}),num0=(v,s='')=>`<span class="ra-n" data-v="${+v||0}"${s?` data-s="${s}"`:''}>${s==='r'?din(v):Math.round(v).toLocaleString('pt-BR')}</span>`;
const cara=k=>/^\d/.test(k)?k:ditoCara(k),letras=t=>`<span class="ra-lt" aria-hidden="true">${[...t].map(c=>`<span><i>${c===' '?'&nbsp;':esc(c)}</i></span>`).join('')}</span><span class="vh">${esc(t)}</span>`,dito=(k,t,ms='')=>`<div class="ra-dt" data-e${ms?`="${ms}"`:''}><img src="/dito/m/${cara(k)}.webp" alt="" draggable="false"><p>${t}</p></div>`;
const bl=(...l)=>`<div class="ra-bl">${l.join('')}</div>`,tit=(t,e='')=>`<h2 class="ra-t" data-e${e?`="${e}"`:''}>${t}</h2>`,fr=(t,e=420)=>`<p class="ra-p" data-e="${e}">${t}</p>`,ki=t=>`<p class="ra-k" data-e>${t}</p>`,nu=(h,e,c='')=>`<h2 class="ra-num${c?' '+c:''}" data-e="${e}">${h}</h2>`;
const PLURAL=new Set(['assin','casa','compras','divida','juros','outros']),em=(x,y,w,s='')=>`style="left:calc(var(--x)*${x});top:calc(var(--y)*${y} + var(--y0));width:calc(var(--x)*${w});${s}"`;
/* cada tela: id, quantos compassos dura, o que está escrito e as formas do fio ([quando, forma, quanto demora pra chegar nela]). som: o que a
   música precisa saber (só quantidades). data-e: como e quando entra, em milésimos. Os horários são os do EV do web/recap_som.js */
function cenas(d,g){const {x:X,y:Y,k,W}=g,L=[],T=ditoTom(),dz=o=>o[T]||o.lata,add=(id,comp,html,formas,mais={})=>L.push({id,comp,s:id==='fim'?0:comp*2.4,html,formas,...mais,som:{y:ay,nt:d.nt,...mais.som}}),c=d.c,ay=d.y;
 add('abre',3,`<p class="ra-k" ${em(24,508,342)} data-e="600">Seu ano em dinheiro</p><h2 class="ra-mega" ${em(20,522,350)} data-e="letras:1150:150">${letras(ay)}</h2><p class="ra-p" ${em(24,672,330)} data-e="2100">${d.ate?'De janeiro até aqui, entrando, saindo e dando nó.':'Doze meses entrando, saindo e dando nó.'} Vem ver no que deu.</p><p class="ra-d" ${em(24,768,342)} data-e="3000">${calm()?'Toque pra passar.':'Toque pra passar. Segure pra pausar.'}</p>`,
  [[0,F.no(g,W/2,Y(318),34*k,27*k,{entra:true,solta:4.8}),0],[4.5,F.caminho(bez([-40,Y(250),X(90),Y(150),X(150),Y(420),X(230),Y(330),X(300),Y(250),X(330),Y(380),W+40,Y(300)]),24*k,{boia:5*k}),.95]],{golpe:4.8});
 if(c.ent>0&&c.sai>0){const p=c.sai/c.ent,falta=c.sobra<0;add('mao',3,`${bl(ki(`${d.ate?'Até aqui, passaram':'Passaram'} pela sua mão`),nu(num0(c.ent,'r'),300))}
   <div class="ra-meio" ${em(95,438,200)} data-e="1200" data-d=".6"><b>${num0(Math.round(p*100),'p')}%</b><span>${falta?'saiu. Passou da conta':'já foi embora'}</span></div>
   <div class="ra-dois" ${em(24,652,342)} data-e="1800"><div><span>Saiu</span><b>${din(c.sai)}</b></div><div><span>${falta?'Faltou':'Ficou'}</span><b class="${falta?'c':'m'}">${din(c.sobra)}</b></div></div>`,[[0,F.anel(W/2,Y(438),112*k,23*k,p),.95]])}
 if(d.caro&&d.leve&&d.meses.length>=3&&d.caro!==d.leve){const ms=d.meses,mx=Math.max(...ms.map(m=>m.v)),mi=Math.min(...ms.filter(m=>m.ok).map(m=>m.v))*.86,px=m=>30+(+m.slice(5,7)-1)*30,py=v=>606-lim((v-mi)/(mx-mi||1))*196,pt=ms.map(m=>[X(px(m.m)),Y(py(Math.max(mi,m.v)))]),a=pt[0],b=pt[pt.length-1];
  if(pt.length>1){const nC=R.nomeMes(d.caro.m),tag=(m,cl)=>`<span class="ra-tag ${cl}" style="left:calc(var(--x)*${lim(px(m.m),62,328)});top:calc(var(--y)*${py(m.v)+(cl==='c'?-52:26)} + var(--y0))" data-e="salta:${nota(m)+40}">${din(m.v)}</span><i class="ra-bola" style="left:calc(var(--x)*${px(m.m)});top:calc(var(--y)*${py(m.v)} + var(--y0))" data-e="salta:${nota(m)-60}"></i>`,nota=m=>600+(+m.m.slice(5,7)-1)*150;
   add('meses',3,`${bl(tit(`${nC} foi o mais pesado.`),fr(`Saíram ${din(d.caro.v)}. O mais leve foi ${R.nomeMes(d.leve.m).toLowerCase()}, com ${din(d.leve.v)}.`))}${tag(d.caro,'c')}${tag(d.leve,'m')}<div class="ra-eixo" aria-hidden="true">${MESL.map((m,i)=>`<span class="${m===nC?'on':''}" style="left:calc(var(--x)*${30+i*30})"${d.v12[i]?` data-e="nota:${600+i*150}"`:''}>${m[0]}</span>`).join('')}</div>${d.azuis?`<p class="ra-p b" ${em(24,712,342)} data-e="2700">Em ${pl(d.azuis,'mês','meses')}, sobrou dinheiro no fim.</p>`:''}`,
    [[0,F.caminho(mono([[-30,a[1]+Y(18)],...pt,[W+30,b[1]+Y(12)]]),15*k),1]],{brilho:[.6,i=>X(30+i*30)],som:{caro:+d.caro.m.slice(5,7)-1,leve:+d.leve.m.slice(5,7)-1}})}}
 if(d.gr.length>=3){const mx=d.gr[0].v,n=d.gr.length,y0=352,vao=n===4?94:108,seg=[0,.3,.54,.8],ch=PLURAL.has(d.gr[0].k);
  add('fatias',3,`${bl(tit(`${esc(R.GRUPO[d.gr[0].k].n)} ${ch?'levaram':'levou'} mais.`))}${d.gr.map((q,i)=>`<div class="ra-fat" ${em(24,y0+i*vao-46,342)} data-e="${560+i*150}"><span>${esc(R.GRUPO[q.k].n)}</span><b>${din(q.v)}</b></div>`).join('')}<p class="ra-p b" ${em(24,y0+n*vao-24,342)} data-e="1800">De cada R$ 10 que saíram, ${Q.oc?'uns bons reais':'R$ '+Math.max(1,Math.round(d.gr[0].v/c.sai*10))} foram nisso.</p>`,
   [[0,F.pecas(d.gr.map((q,i)=>{const l=Math.max(30,q.v/mx*318);return [X(36),Y(y0+i*vao),X(36)+X(l),Y(y0+i*vao),24*k,seg[i],Math.min(1,seg[i]+.2)]})),1]],{som:{n}})}
 if(d.lug.length&&d.lug[0].q>=6){const p=d.lug[0],dias=d.n/p.q,cada=dias<1.6?'Quase todo dia.':`É uma vez a cada ${Math.round(dias)} dias.`,q=Math.min(N,p.q),col=(()=>{let c=8;while(Math.ceil(q/c)*342/c>232)c++;return c})(),ps=342/col,lin=Math.ceil(q/col),yy=ps,lp=Array.from({length:q},(_,i)=>[X(24+ps*(i%col+.5)),Y(336+yy*(Math.floor(i/col)+.5)),Math.min(X(ps),Y(yy))*.7,cor(i/q),1]),pi=/ifood|rappi|eats/i.test(p.n)?{lata:'O entregador já deve te chamar pelo apelido.',firme:'O entregador já conhece o seu portão.',calmo:'Nenhuma bronca. Só pra você ver o tamanho.',pistola:'Porra, até o cachorro já conhece o entregador.'}:/uber|^99/i.test(p.n)?{lata:'Cinco estrelas de passageiro. Zero de economia.',firme:'Muita estrela, pouca economia.',calmo:'Cada corrida parece pequena. Juntas, contam.',pistola:'Cinco estrelas no app, zero no bolso, caralho.'}:null;
  add('lugar',3,`${bl(ki('Ninguém te viu mais que'),nu(letras(p.n),'letras:300','cabe'),fr(`<b>${p.q} vezes.</b> ${cada} Cada ponto é uma delas.`,1140))}<ol class="ra-top" ${em(24,352+yy*lin,342)}>${d.lug.slice(1,4).map((z,i)=>`<li data-e="${1760+i*150}"><i>${i+2}</i><span>${esc(z.n)}</span><b>${z.q}×</b></li>`).join('')}</ol>${pi&&d.lug.length<4?dito('ri',dz(pi),2400):''}`,
   [[0,F.pontos(lp),1]],{som:{q:p.q,top:Math.min(3,d.lug.length-1)}})}
 if(d.sub>=60&&d.subs.length>=2){const s=d.subs.slice(-9),n=s.length,tot=s.reduce((a,z)=>a+z.v,0),x0=20,dx=350/n;let ac=0;const y0=640,H0=262,pts=[],deg=s.map((z,i)=>{const a=ac;ac+=z.v;return {a:a/tot,b:ac/tot}});for(let q=0;q<=600;q++){const x=-30+450*q/600;let y=y0;deg.forEach((e,i)=>{y-=(e.b-e.a)*H0*liso(-.44,.44,(x-(x0+dx*(i+.5)))/dx)});pts.push([X(x),Y(y)])}
  const so=d.sonho,f=so?+so.cost-(+so.saved||0):0,pc=f>0?Math.round(d.sub/f*100):0;
  add('escada',3,`${bl(tit('De pouquinho em pouquinho…'))}${[n-1,n-2,n-4].filter(i=>i>=0).map((i,j)=>`<span class="ra-deg" style="left:calc(var(--x)*${lim(x0+dx*(i+1)-6,30,350)});top:calc(var(--y)*${y0-deg[i].b*H0-34} + var(--y0))" data-e="salta:${1500-(n-1-i)*150}">${esc(s[i].n)}</span>`).join('')}<h2 class="ra-num" ${em(24,668,342)} data-e="carimbo:1710">${din(d.sub)}</h2><p class="ra-p" ${em(24,744,342)} data-e="2100">em ${pl(d.subs.length,'assinatura','assinaturas')}.${pc>=5?pc>=100?` Dava pra pagar ${esc(so.name)}.`:` Dava ${pc}% de ${esc(so.name)}.`:' Uma cobrancinha de cada vez.'}</p>`,
   [[0,F.caminho(pts,19*k),1.1]],{som:{n}})}
 {const s=d.sem.slice(1).concat(d.sem[0]),mx=Math.max(...s.map(z=>z.v)),a=s.slice().sort((p,q)=>q.v-p.v)[0],b=s.slice().sort((p,q)=>p.v-q.v)[0];if(mx>=5&&d.n>=45){const nD=a.w===0||a.w===6?'Todo '+a.n:'Toda '+a.n;
  add('semana',3,`${bl(tit(`${a.n[0].toUpperCase()+a.n.slice(1)} é o seu dia.`),fr(`${nD} saem uns ${din(a.v)}. ${b.w===0||b.w===6?'No':'Na'} ${b.n}, ${din(b.v)}.`))}<div class="ra-dias" aria-hidden="true">${s.map((z,i)=>`<span class="${z===a?'on':''}" style="left:calc(var(--x)*${48+i*49})">${z.n[0].toUpperCase()}</span>`).join('')}</div>${d.pico&&d.pico.v>0?`<p class="ra-p b" ${em(24,712,342)} data-e="1800">O dia mais caro foi ${dayLong(d.pico.d)}: ${din(d.pico.v)}${d.pico.l?'. O maior gasto foi em '+esc(d.pico.l):''}.</p>`:''}`,
   [[0,F.pecas(s.map((z,i)=>{const h=Math.max(16,z.v/mx*300);return [X(48+i*49),Y(620),X(48+i*49),Y(620)-Y(h),27*k,z===a?.3:CINZA,z===a?.78:CINZA]})),1]],{som:{dias:s.map(z=>z.v/mx)}})}}
 if(d.n>=60&&d.zeros.length>=3){const z=new Set(d.zeros.map(x=>x.d)),v=new Set(d.dd.map(x=>x.d)),lp=[];for(let m=0;m<12;m++)for(let q=1;q<=new Date(+ay,m+1,0).getDate();q++){const iso=`${ay}-${pad(m+1)}-${pad(q)}`,on=z.has(iso);lp.push([X(50+(q-.5)*10.35),Y(372+m*26.5),(on?8.6:v.has(iso)?5:3.2)*k,on?cor((m*31+q)/372):[92,86,108],on?1:v.has(iso)?.75:.35])}
  add('zero',3,`<h2 class="ra-mega m" ${em(20,96,350)} data-e="300">${num0(d.zeros.length)}</h2><p class="ra-t s" ${em(24,232,342)} data-e="600">dias sem gastar nada.</p><p class="ra-p" ${em(24,276,342)} data-e="1200">Conta e dívida não entram.${d.seq.n>=3?` A maior sequência foi de ${d.seq.n} dias, em ${R.nomeMes(d.seq.ate.slice(0,7)).toLowerCase()}.`:''}</p><div class="ra-mm" aria-hidden="true">${MESL.map((m,i)=>`<span style="top:calc(var(--y)*${372+i*26.5} + var(--y0))">${m[0]}</span>`).join('')}</div>`,[[0,F.pontos(lp),1.1]])}
 if(d.quit.length||d.pago>=20){const q=d.quit.length,n=lim(q,1,4),lx=j=>n>1?74+242*j/(n-1):195;add('nos',3,`${bl(tit(q?`Você desatou ${pl(q,'nó','nós')}.`:'Você puxou o fio.'),fr(q?q===1?'Uma dívida que não volta mais.':'Dívidas que não voltam mais.':'Cada parcela paga afrouxa o nó um pouco mais.'))}${d.quit.slice(0,n).map((x,j)=>`<span class="ra-deg n${n>1?j===0?' e':j===n-1?' d':'':''}" style="${n>1&&j===0?'left:calc(var(--x)*20)':n>1&&j===n-1?'right:calc(var(--x)*20)':`left:calc(var(--x)*${lx(j)})`};top:calc(var(--y)*${n>2&&j%2?506:396} + var(--y0));max-width:calc(var(--x)*${n>2?200:n>1?168:330})" data-e="salta:${1300+j*600}">${VI('check',14)}<span>${esc(x.name)}</span></span>`).join('')}<h2 class="ra-num" ${em(24,600,342)} data-e="carimbo:${1110+n*600}">${din(d.pago||d.quit.reduce((a,x)=>a+(+x.total||0),0))}</h2><p class="ra-p" ${em(24,678,342)} data-e="${1500+n*600}">pagos em dívida ${d.ate?'até aqui':'em '+ay}.</p>`,
   [[0,F.lacos(g,Y(468),(n>3?40:n>2?47:56)*k,(n>3?21:24)*k,Array.from({length:n},(_,j)=>X(lx(j))),q?0:.55),1]],{som:{n,puxa:!q}})}
 {const s=d.sonho,v=d.tem||d.guardou,pc=s&&d.tem>0?Math.round(d.tem/(+s.cost)*100):0;add('futuro',3,v>0?`${bl(ki('A conta do seu futuro'),nu(num0(v,'r'),'300:2.1','g'),fr(`${d.tem?'guardados.':'guardados no ano.'}${d.tem&&d.guardou>=1?` ${din(d.guardou)} ${d.guardou>=d.tem*.98?'entraram':'deles entraram'} em ${ay}.`:''}`,1800))}${dito(pc>=100?'15-vitoria':'14-orgulho',pc>=5?`Já ${pc>=100?'paga':'dá '+pc+'% de'} ${esc(s.name)}. ${pc>=100?'É só escolher o dia.':'Continua que ela enche.'}`:dz({lata:'Pode parecer pouco. Continua que ela enche.',firme:'Pode parecer pouco. Continua que ela cresce.',calmo:'Cada pouquinho aqui conta. Você começou.',pistola:'Tá enchendo, porra. Não mexe nela.'}),2700)}`
   :`${bl(ki('A conta do seu futuro'),tit('Ainda tá rasa.','300'),fr(`Em ${ay} não vi dinheiro indo pra ela. Dá pra começar com R$ 20 no dia que o próximo pagamento cair.`,1200))}${dito('apoio','Ninguém começa cheio. Começa hoje.',2400)}`,
   [[0,F.mare(g,Y(800),v>0?Y(356):Y(742),17*k),.85]],{mare:true,som:{tem:v>0}})}
 {const t=d.tipo;add('tipo',3,`${bl(ki(`Se o seu ${ay} tivesse um nome, seria`),nu(letras(t.n),'letras:600','cabe'))}<img class="ra-dd" src="/dito/m/${cara(t.k)}.webp" alt="" draggable="false" data-e="salta:1130"><p class="ra-p c" ${em(34,664,322)} data-e="1800">${esc(t.t)}</p>`,
   [[0,F.caminho(bez([X(26),Y(262),X(110),Y(236),X(190),Y(262),X(262),Y(247),X(300),Y(240),X(338),Y(243),X(364),Y(252)]),12*k,{boia:3*k}),.9]])}
 if(d.trof.length){const o='lopb',l=d.trof.slice().sort((a,b)=>o.indexOf(a.t)-o.indexOf(b.t)),n=l.length,tr=l.slice(0,3);add('trofeus',2,`<h2 class="ra-mega" ${em(20,96,350)} data-e="300" data-d=".8">${num0(n)}</h2><p class="ra-t s" ${em(24,232,342)} data-e="450">${n===1?'troféu':'troféus'} no ano.</p><div class="ra-tr n${tr.length}">${tr.map((x,i)=>`<img src="/marca/trofeus/d-${({b:'bronze',p:'prata',o:'ouro',l:'platina'})[x.t]||'platina'}.webp" alt="" draggable="false" data-e="cai:${940+i*300}">`).join('')}</div><p class="ra-p c" ${em(34,690,322)} data-e="2100">O maior deles: <b>${esc(l[0].n)}</b>.</p>`,
   [[0,F.caminho(bez([-40,Y(604),X(80),Y(652),X(300),Y(654),W+40,Y(608)]),20*k),.95]],{som:{n:tr.length}})}
 if(d.ano2){const p=d.ano2,s=p.sonho,src=s&&dImg(s),r=54*k,cx=X(296),cy=Y(388),q=[];for(let a=0;a<=60;a++){const an=Math.PI*.5+2*Math.PI*a/60;q.push([cx+Math.cos(an)*(r+9*k),cy+Math.sin(an)*(r+9*k)])}
  const sobe=bez([-40,Y(424),X(40),Y(372),X(70),Y(520),X(136),Y(508),X(196),Y(497),X(206),cy+r+9*k,cx,cy+r+9*k]);
  add('proximo',3,`${bl(tit(`E ${+ay+1}?`),fr(`Cortando ${esc(p.n)} pela metade, voltam <b>${din(p.g*12)}</b> em um ano.`))}${src?`<img class="ra-foto" src="${esc(src)}" alt="" style="left:${(cx-r).toFixed(1)}px;top:${(cy-r).toFixed(1)}px;width:${(2*r).toFixed(1)}px;height:${(2*r).toFixed(1)}px" data-e="salta:860">`:`<span class="ra-foto ic" style="left:${(cx-r).toFixed(1)}px;top:${(cy-r).toFixed(1)}px;width:${(2*r).toFixed(1)}px;height:${(2*r).toFixed(1)}px" data-e="salta:860">${VI(p.t&&/d[ií]vida/.test(p.t)?'knot':'sonhos',34)}</span>`}${p.t?`<p class="ra-t s" ${em(24,566,342)} data-e="1200">${esc(p.t)}</p>`:''}<div class="ra-bt" ${em(24,700,342)} data-e="1800"><button type="button" class="ra-b p" data-ra="passos">Ver meus próximos passos</button></div>`,
   [[0,F.caminho([...sobe.slice(0,-1),...q],12*k,{c:u=>u<.44?cor(u/.44*.5):cor(.5+.3*Math.sin(Math.PI*(u-.44)/.56))}),1.05]])}
 add('fim',3,`<div class="ra-fim"><h2 class="ra-t" data-e="600">${d.ate?'Até aqui':ay},<br>desatado.</h2><div class="ra-st">${resumo(d).map((s,i)=>`<div data-e="${1160+i*150}"><b>${s[0]}</b><span>${s[1]}</span></div>`).join('')}</div><div class="ra-bts" data-e="1800"><button type="button" class="ra-b p" data-ra="manda">${VI('share',20)}<span>Compartilhar o meu ${ay}</span></button><button type="button" class="ra-b t" data-ra="denovo">Ver de novo</button></div></div>`,[[0,F.marca(W/2,Y(218),1.86*k),1.15]]);
 return L}
/* os números do cartão: contagem, nunca valor. Com os valores ligados, entram o que saiu e o que ficou guardado */
function resumo(d,val=false){const l=[];if(val){l.push([dinC(d.c.sai),'saíram no ano']);if(d.guardou>=1)l.push([dinC(d.guardou),'guardados'])}if(d.zeros.length>=3)l.push([d.zeros.length,'dias sem gastar']);if(d.quit.length)l.push([d.quit.length,d.quit.length===1?'nó desatado':'nós desatados']);if(d.trof.length)l.push([d.trof.length,d.trof.length===1?'troféu':'troféus']);if(d.lug.length)l.push([d.lug[0].q+'×',esc(d.lug[0].n)]);if(d.azuis)l.push([d.azuis,d.azuis===1?'mês no azul':'meses no azul']);if(d.subs.length)l.push([d.subs.length,d.subs.length===1?'assinatura':'assinaturas']);return l.slice(0,4)}
const dinC=v=>'R$\u00a0'+Math.round(Math.abs(v)).toLocaleString('pt-BR');

/* ================= o tocador ================= */
const $q=s=>Q.el.querySelector(s);
/* o desenho é o de uma tela de 390 por 844. Em toda tela ele cabe embaixo da barra de cima, que tem tamanho próprio (101 lá) */
function mede(){const p=$q('.ra-pal'),W=p.clientWidth,H=p.clientHeight,T0=$q('.ra-cima').offsetHeight||101,e=(H-T0)/743,y0=T0-101*e,k=lim(Math.min(W/390,e),.6,1.35),dpr=Math.min(window.devicePixelRatio||1,2);Q.g={W,H,k,dpr,x:v=>v/390*W,y:v=>v*e+y0};p.style.setProperty('--x',W/390+'px');p.style.setProperty('--y',e+'px');p.style.setProperty('--y0',y0+'px');p.style.setProperty('--k',k.toFixed(4)+'px');Q.cv.width=Math.round(W*dpr);Q.cv.height=Math.round(H*dpr)}
function monta(){Q.cen=cenas(Q.D,Q.g);$q('.ra-bar').innerHTML=Q.cen.map(()=>'<span><i></i></span>').join('');$q('.ra-cs').innerHTML=Q.cen.map((c,i)=>`<section class="ra-c" data-id="${c.id}" aria-hidden="true">${c.html}</section>`).join('');$q('.ra-cs').querySelectorAll('.cabe').forEach(cabe)}
/* nome comprido cabe na largura sem quebrar */
function cabe(e){const w=e.clientWidth,i=e.querySelector('.ra-lt')||e;const q=i.scrollWidth||i.getBoundingClientRect().width;if(q>w&&w>0)e.style.fontSize=Math.max(24,parseFloat(getComputedStyle(e).fontSize)*w/q*.97)+'px'}
const forma=(f,dur)=>troca(Q.fio,f,calm()||Q.fixo?0:dur,Q.t);
/* emenda: a tela anterior acabou sozinha, no fim do compasso, e o som desta já está marcado */
function vai(i,lado,emenda){if(!Q.on||!Q.cen[i])return;const a=$q('.ra-c.on'),n=$q('.ra-cs').children[i],c=Q.cen[i],cm=calm()||Q.fixo;lado=lado||(i>=Q.i?1:-1);const sobra=emenda&&a?lim(Q.t-Q.cen[Q.i].s,0,.1):0;Q.i=i;Q.t=0;if(SOM&&!Q.fixo){SOM.vai(i,c,emenda);Q.t=sobra}Q.ev=c.formas.slice(1).map(([s,f,u])=>[s,()=>forma(f,u)]);Q.cont=[];
 if(a&&a!==n){a.classList.remove('on');a.setAttribute('aria-hidden','true');a.getAnimations&&a.getAnimations().forEach(x=>x.cancel());if(!cm){a.classList.add('sai');a.animate([{transform:'none',opacity:1},{transform:`translateX(${-lado*96}%)`,opacity:.2}],{duration:540,easing:'cubic-bezier(.76,0,.24,1)'}).finished.then(()=>a.classList.remove('sai'),()=>a.classList.remove('sai'))}}
 n.classList.add('on');n.classList.remove('sai');n.setAttribute('aria-hidden','false');if(!cm&&a)n.animate([{transform:`translateX(${lado*96}%)`},{transform:'none'}],{duration:540,easing:'cubic-bezier(.76,0,.24,1)'});
 forma(c.formas[0][1],c.formas[0][2]);entra(n,cm,Q.g,Q.cont);$q('.ra-bar').querySelectorAll('i').forEach((b,j)=>{b.style.transform=j<i?'none':'scaleX(0)'});const v=$q('.ra-fala');if(v)v.textContent=[...n.querySelectorAll('.ra-k,.ra-mega,.ra-num,.ra-t,.ra-p,.ra-dt p')].map(e=>(e.querySelector('.vh')||e).textContent.trim()).join('. ');
 $q('[data-ra="pausa"]').hidden=c.id==='fim'||cm&&!Q.fixo;if(Q.fixo)fixa(Q.em||9)}
/* as entradas: tudo tem peso. sobe (padrão), carimbo, salta, cai, letras (o terceiro número é a distância entre elas) e nota (a letra do mês
   acende quando a nota dele toca). quadros: devolve as animações, pro vídeo poder parar cada uma no instante que quiser */
function entra(n,cm,g,cont){const l=[];n.querySelectorAll('[data-e]').forEach((e,j)=>{let [a,b,z]=String(e.dataset.e).split(':');const jeito=a&&isNaN(+a)?a:'sobe';if(jeito==='sobe'){z=b;b=a}const d=+b||120+j*70,an=(q,o,x=e)=>{try{l.push(x.animate(q,{fill:'backwards',delay:d,...o}))}catch(y){}};
  if(!cm){if(jeito==='letras')e.querySelectorAll('.ra-lt i').forEach((q,h)=>an([{transform:'translateY(112%)'},{transform:'none'}],{duration:560,delay:d+h*(+z||28),easing:E_VEM},q));
   else if(jeito==='nota')an([{color:'#847e92'},{color:'#ffffff',offset:.12},{color:'#ffffff',offset:.5},{color:getComputedStyle(e).color}],{duration:520,fill:'none',easing:'linear'});
   else if(jeito==='carimbo')an([{opacity:0,transform:'scale(2.1)'},{opacity:1,offset:.3},{opacity:1,transform:'none'}],{duration:260,easing:'cubic-bezier(.16,1,.3,1)'});
   else if(jeito==='salta')an([{opacity:0,transform:'var(--tb,) scale(.4)'},{opacity:1,offset:.18},{opacity:1,transform:'var(--tb,) scale(1)'}],{duration:560,easing:POP});
   else if(jeito==='cai')an([{opacity:0,transform:`translateY(${-200*g.k}px)`,easing:'cubic-bezier(.55,0,.9,.5)'},{opacity:1,offset:.08},{opacity:1,transform:'none',offset:.4,easing:'ease-out'},{transform:'translateY(-14px)',offset:.58,easing:'ease-in'},{transform:'none',offset:.74},{transform:'none'}],{duration:650});
   else an([{opacity:0,transform:'translateY(26px)'},{opacity:1,offset:.25},{opacity:1,transform:'none'}],{duration:620,easing:E_VEM})}
  for(const q of e.querySelectorAll('.ra-n'))cont.push({e:q,v:+q.dataset.v,s:q.dataset.s||'',a:cm?0:d/1000,d:cm?0:+(e.dataset.d||jeito==='sobe'&&z||.9)})});return l}
const escreve=(c,t)=>{const p=c.d?lim((t-c.a)/c.d):1,v=c.v*(1-Math.pow(1-p,3)),w=c.s==='r'?din(v):Math.round(v).toLocaleString('pt-BR');if(c.w!==w){c.w=w;c.e.textContent=w;return true}return false};
function conta(){for(const c of Q.cont){if(c.ok)continue;escreve(c,Q.t);if(Q.t>=c.a+c.d)c.ok=true}}
function quadro(ag){if(!Q.on)return;if(!Q.fixo)Q.raf=requestAnimationFrame(quadro);const dt=Q.ant?Math.min(.05,(ag-Q.ant)/1000):0;Q.ant=ag;if(Q.pausa||Q.segura||Q.enviando||document.hidden)return;const o=SOM?SOM.relogio():null;Q.t+=dt;if(o!=null){const e=o-Q.t;Q.t=Math.abs(e)>.14?Math.max(0,o):Q.t+e*.14}Q.fio.tt+=dt;Q.rl+=dt;passo();const c=Q.cen[Q.i];if(!c)return;
 if(SOM&&c.s&&!calm()&&Q.prep!==Q.i&&Q.t>Math.max(2.6,c.s-3.4)&&Q.cen[Q.i+1]){Q.prep=Q.i;SOM.prepara(Q.i+1,Q.cen[Q.i+1],c.s)}
 if(c.s&&!calm()){const b=$q('.ra-bar').children[Q.i];if(b)b.firstChild.style.transform=`scaleX(${lim(Q.t/c.s)})`;if(Q.t>=c.s)vai(Q.i+1,1,true)}else if(c.s===0||calm()){const b=$q('.ra-bar').children[Q.i];if(b)b.firstChild.style.transform='none'}}
function passo(){const x=Q.x,g=Q.g,c=Q.cen[Q.i];while(Q.ev.length&&Q.t>=Q.ev[0][0]){Q.ev.shift()[1]();if(c&&c.golpe)hap('sel')}conta();if(!Q.fio.forma)return;x.setTransform(g.dpr,0,0,g.dpr,0,0);x.clearRect(0,0,g.W,g.H);
 const l=c&&c.brilho&&!calm()&&!Q.fixo?luzNota(Q.fio.P,c.brilho,Q.t):-1;desenha(Q.fio,x,g,Q.t,l>=0?l:calm()?-1:Q.rl/3%1)}
/* pra foto e pro teste: põe a tela num instante, sem andar */
function fixa(s){Q.t=s;Q.ev.splice(0).forEach(e=>{if(e[0]<=s)e[1]()});Q.fio.fd=0;Q.rl=1.1;passo()}

function raiz(){if(Q.el)return Q.el;const r=document.createElement('div');r.id='rano';r.className='ra';r.hidden=true;r.setAttribute('role','dialog');r.setAttribute('aria-modal','true');r.tabIndex=-1;
 r.innerHTML=`<div class="ra-pal"><canvas aria-hidden="true"></canvas><div class="ra-cs"></div><div class="ra-cima"><div class="ra-bar" aria-hidden="true"></div><div class="ra-hd"><img src="/marca/simbolo.webp" alt="" draggable="false"><span class="ra-nome"></span><button type="button" data-ra="som"></button><button type="button" data-ra="pausa"></button><button type="button" data-ra="olho"></button><button type="button" data-ra="x" aria-label="Fechar">${VI('close',22)}</button></div></div><div class="ra-nav vh"><button type="button" data-ra="volta">Tela anterior</button><button type="button" data-ra="passa">Próxima tela</button></div><p class="ra-fala vh" aria-live="polite"></p><div class="ra-esp" hidden><p></p></div><div class="ra-env" hidden></div></div>`;
 document.body.appendChild(r);Q.el=r;Q.cv=r.querySelector('canvas');Q.x=Q.cv.getContext('2d');
 // toque curto passa ou volta; segurar pausa enquanto o dedo estiver lá
 let ini=0,x0=0,y0=0,seg=0,vale=false;const pal=r.querySelector('.ra-pal');
 pal.addEventListener('pointerdown',e=>{if(e.target.closest('button,a,.ra-env')||!Q.cen.length||Q.enviando)return;vale=true;ini=performance.now();x0=e.clientX;y0=e.clientY;clearTimeout(seg);seg=setTimeout(()=>{if(vale){Q.segura=true;r.classList.add('seg');if(SOM&&!Q.pausa)SOM.segura(true)}},200)});
 const solta=e=>{clearTimeout(seg);const era=Q.segura;Q.segura=false;r.classList.remove('seg');if(era&&SOM&&!Q.pausa)SOM.segura(false);if(!vale)return;vale=false;if(!e||era)return;const dy=e.clientY-y0,dx=e.clientX-x0;if(dy>90&&dy>Math.abs(dx)){fecha();return}if(Math.abs(dx)>46&&Math.abs(dx)>Math.abs(dy)){anda(dx<0?1:-1);return}if(Math.hypot(dx,dy)<14){const b=pal.getBoundingClientRect();anda(e.clientX-b.left<b.width*.32?-1:1)}};
 pal.addEventListener('pointerup',e=>{acorda();solta(e)});pal.addEventListener('pointercancel',()=>solta(null));pal.addEventListener('contextmenu',e=>e.preventDefault());
 r.addEventListener('click',e=>{const n=e.target.closest('[data-rv]'),b=e.target.closest('[data-ra]');if(!b&&!n)return;e.preventDefault();e.stopPropagation();if(n)noEnvio(n.dataset.rv);else acao(b.dataset.ra,b)});
 r.addEventListener('keydown',e=>{if(e.key!=='Tab')return;const f=[...(Q.enviando?$q('.ra-env'):r).querySelectorAll('button')].filter(b=>!b.hidden&&!b.disabled&&!b.closest('.ra-c:not(.on)')&&b.offsetParent!==null);if(!f.length)return;const i=f.indexOf(document.activeElement);if(e.shiftKey&&i<=0){e.preventDefault();f[f.length-1].focus()}else if(!e.shiftKey&&(i<0||i===f.length-1)){e.preventDefault();f[0].focus()}});
 return r}
/* o celular só solta o som dentro de um toque. Se o recap abriu sem toque (pelo aviso, por exemplo), o primeiro toque acorda */
function acorda(){if(!SOM||Q.fixo||Q.enviando||Q.pausa||SOM.anda())return;if(SOM.abre()&&Q.cen[Q.i])SOM.vai(Q.i,Q.cen[Q.i],false,Math.max(0,Q.t))}
/* o recap dura mais que o descanso de tela de muito celular, e o vídeo também demora pra ficar pronto: enquanto isso, a tela fica acesa */
let LUZT=null;const acesa=v=>{try{if(v&&!LUZT&&navigator.wakeLock&&!document.hidden){LUZT='pedindo';navigator.wakeLock.request('screen').then(l=>{if(!Q.on){l.release();LUZT=null;return}LUZT=l;l.addEventListener('release',()=>{if(LUZT===l)LUZT=null})},()=>{LUZT=null})}else if(!v&&LUZT&&LUZT.release){LUZT.release().catch(()=>{});LUZT=null}}catch(e){LUZT=null}};
function anda(q){const i=Q.i+q;if(i<0){vai(0,-1);return}if(i>=Q.cen.length)return;hap('sel');vai(i,q)}
function botoes(){const p=$q('[data-ra="pausa"]'),o=$q('[data-ra="olho"]'),m=$q('.ra-hd [data-ra="som"]'),sm=!!SOM&&!SOM.ehMudo();m.hidden=!SOM;m.innerHTML=ALTO(sm);m.setAttribute('aria-label',sm?'Desligar o som':'Ligar o som');m.setAttribute('aria-pressed',String(sm));p.innerHTML=Q.pausa?TOCA:PARA;p.setAttribute('aria-label',Q.pausa?'Continuar':'Pausar');o.innerHTML=VI(Q.oc?'eyeOff':'eye',22);o.setAttribute('aria-label',Q.oc?'Mostrar valores':'Ocultar valores');o.setAttribute('aria-pressed',String(Q.oc))}
const ALTO=v=>`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.2 9.6h2.9l4.2-3.7c.5-.4 1-.2 1 .5v11.2c0 .7-.5.9-1 .5l-4.2-3.7H4.2c-.7 0-1-.3-1-1v-2.8c0-.7.3-1 1-1Z" fill="currentColor" fill-opacity=".24"/>${v?'<path d="M15.2 9.2a3.9 3.9 0 0 1 0 5.6M17.9 6.6a7.6 7.6 0 0 1 0 10.8"/>':'<path d="m16 9.8 4.6 4.6m0-4.6L16 14.4"/>'}</svg>`,TOCA='<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M8.2 5.6v12.8a.8.8 0 0 0 1.2.7l10.3-6.4a.8.8 0 0 0 0-1.4L9.4 4.9a.8.8 0 0 0-1.2.7Z" fill="currentColor"/></svg>',PARA='<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="currentColor"><rect x="6.4" y="5" width="4" height="14" rx="1.6"/><rect x="13.6" y="5" width="4" height="14" rx="1.6"/></svg>';
function acao(k,b){if(k==='x'){fecha();return}if(k==='pausa'){Q.pausa=!Q.pausa;hap('sel');if(SOM)SOM.segura(Q.pausa);botoes();return}if(k==='som'){const v=!SOM.ehMudo();SOM.mudo(v);hap('sel');if(!v)acorda();botoes();return}if(k==='volta'){anda(-1);return}if(k==='passa'){anda(1);return}
 if(k==='olho'){Q.oc=!Q.oc;hap('sel');const i=Q.i;monta();botoes();vai(i,1);return}
 if(k==='denovo'){hap('leve');vai(0,-1);return}
 if(k==='passos'){hap('leve');fecha(()=>PG.recap());return}
 if(k==='manda'){hap('leve');envio()}}
document.addEventListener('keydown',e=>{if(!Q.on)return;if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(Q.enviando)saiEnvio();else fecha()}else if(Q.enviando)return;else if(e.key==='ArrowRight'){e.preventDefault();anda(1)}else if(e.key==='ArrowLeft'){e.preventDefault();anda(-1)}else if(e.key===' '&&!(e.target.closest&&e.target.closest('button'))){e.preventDefault();acao('pausa')}},true);
let rz=0;addEventListener('resize',()=>{if(Q.on&&Q.enviando)cabeEnvio();if(!Q.on||!Q.cen.length||Q.enviando)return;clearTimeout(rz);rz=setTimeout(()=>{const i=Q.i;mede();monta();vai(i,1)},180)});

/* ---------- abrir ---------- */
function abre(y,o={}){y=String(y||R.anos()[0]||TODAY.slice(0,4));if(Q.on)return;const r=raiz();Q.on=true;Q.oc=V.hide();Q.pausa=false;Q.segura=false;Q.val=false;Q.fixo=!!o.fixo;Q.i=-1;Q.t=0;Q.ant=0;Q.rl=0;Q.prep=-1;Q.enviando=false;Q.cen=[];Q.ev=[];Q.cont=[];Q.y=y;Q.prev=document.activeElement&&document.activeElement!==document.body?document.activeElement:null;
 if(SOM&&!o.fixo&&!o.envia)SOM.abre();if(!o.fixo)acesa(true);r.hidden=false;r.setAttribute('aria-label','Seu '+y);$q('.ra-nome').textContent='Seu '+y;document.documentElement.classList.add('nvvon');$q('.ra-cs').innerHTML='';$q('.ra-bar').innerHTML='';mede();botoes();r.focus({preventScroll:true});if(!calm()&&!o.fixo)r.animate([{opacity:0},{opacity:1}],{duration:240,easing:E_OUT});
 const g=Q.g,F0=Q.fio;comeca(F0,g);const es=$q('.ra-esp');
 const vem=()=>{if(!Q.on||Q.y!==y)return;es.hidden=true;try{Q.D=dados(y)}catch(e){console.warn('recap do ano',e);Q.D=null}if(!Q.D||!(Q.D.c.n>0)){es.hidden=false;es.firstChild.textContent='Ainda não tenho o suficiente desse ano pra contar. Mande o extrato que eu conto.';return}
  const im=new Image();im.src=`/dito/m/${cara(Q.D.tipo.k)}.webp`;monta();if(o.envia){envio(true);return}vai(o.i||0,1);if(!Q.fixo)Q.raf=requestAnimationFrame(quadro);R.vi('ano:'+y)};
 if(R.falta()){es.hidden=false;es.firstChild.textContent=`Juntando o seu ${y}…`;F0.forma=F.no(g,g.W/2,g.y(378),32*g.k,26*g.k);F0.fi=0;F0.de.set(F0.P);F0.fd=1;const gira=ag=>{if(!Q.on||Q.cen.length)return;requestAnimationFrame(gira);const dt=Q.ant?Math.min(.05,(ag-Q.ant)/1000):0;Q.ant=ag;Q.t=Math.min(Q.t+dt,1e9);Q.rl+=dt;const t=Q.t;Q.t=Math.min(t,1.7)+Math.max(0,t-1.7)*0+0;passo();Q.t=t};requestAnimationFrame(gira);R.ano(vem)}else vem()}
function fecha(depois){if(!Q.on)return;Q.on=false;acesa(false);if(SOM)SOM.fecha();cancelAnimationFrame(Q.raf);clearTimeout(rz);const r=Q.el,fim=()=>{r.hidden=true;document.documentElement.classList.remove('nvvon');$q('.ra-cs').innerHTML='';soltaEnvio();Q.carta=null;Q.enviando=false;{const e=$q('.ra-env');if(e){e.hidden=true;e.innerHTML=''}}Q.cen=[];const p=Q.prev;Q.prev=null;if(depois)try{depois()}catch(x){console.warn(x)}else if(p&&p.isConnected&&p.focus)p.focus({preventScroll:true})};
 if(calm())fim();else r.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(18px)'}],{duration:200,easing:'ease-out',fill:'forwards'}).finished.then(a=>{fim();a.cancel()},fim)}

/* ---------- compartilhar: o vídeo (web/recap_video.js) ou o cartão ----------
   Tudo é feito no aparelho. Sai sem valor em dinheiro, a não ser que a pessoa ligue. O arquivo tem que estar pronto antes do toque: o iPhone
   só abre o menu de compartilhar dentro do toque. Enquanto o vídeo é feito, a prévia mostra o filme sendo montado */
const cartao=(D,val)=>new Promise((ok,nao)=>{try{const W=1080,H=1920,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.fillStyle='#09090d';x.fillRect(0,0,W,H);
 const P=new Float32Array(N*C);F.marca(W/2,500,4.7)(0,P);pinta(x,P,{cruza:true,refl:.3});const FT='-apple-system,BlinkMacSystemFont,"SF Pro Display","Inter Display",Inter,system-ui,"Segoe UI",Roboto,sans-serif',tx=(t,px,X,Y,p,cr,ls=-.045,al='left',mx=0)=>{x.font=`${p} ${px}px ${FT}`;try{x.letterSpacing=(ls*px)+'px'}catch(e){}if(mx){const w=x.measureText(t).width;if(w>mx){px=Math.floor(px*mx/w);x.font=`${p} ${px}px ${FT}`;try{x.letterSpacing=(ls*px)+'px'}catch(e){}}}x.textAlign=al;x.fillStyle=cr;x.fillText(t,X,Y)};
 tx('Meu '+D.y+',',148,76,930,620,'#faf9ff',-.055);tx('desatado.',148,76,1068,620,'#faf9ff',-.055);tx(D.tipo.n,48,76,1152,520,'#ceb7ff',-.02,'left',900);
 const l=resumo(D,val);l.forEach((s,i)=>{const X=76+(i%2)*480,Y=1310+Math.floor(i/2)*182;tx(String(s[0]),94,X,Y,620,'#faf9ff',-.05,'left',440);const q=document.createElement('i');q.innerHTML=s[1];tx(q.textContent,38,X,Y+56,480,'#a39cb2',-.015,'left',440)});
 tx('Desatou.',46,76,1668,600,'#8f899c',-.045);c.toBlob(b=>b?ok(new File([b],`meu-${D.y}-desatou.png`,{type:'image/png'})):nao(new Error('cartão')),'image/png')}catch(e){nao(e)}});
const EN={modo:'video',val:false,p:{},tok:0,pc:0,faz:'',som:false,so:false},temV=()=>!!(window.RVID&&window.RVID.tem()),ch=()=>EN.modo+(EN.val?1:0),pode=f=>{try{return !!(navigator.share&&navigator.canShare&&navigator.canShare({files:[f]}))}catch(e){return false}};
function soltaEnvio(){EN.tok++;for(const k in EN.p)if(EN.p[k].u)URL.revokeObjectURL(EN.p[k].u);EN.p={};EN.faz=''}
function envio(so){const e=$q('.ra-env');if(!e||!Q.D)return;Object.assign(EN,{so:!!so,modo:temV()?'video':'foto',val:false,som:false,pc:0});Q.enviando=true;if(SOM)SOM.segura(true);
 e.innerHTML=`<div class="rv-top"><button type="button" data-rv="volta" aria-label="Voltar">${VI('back',22)||VI('close',22)}</button><h2>Compartilhar</h2></div>
  <div class="rv-tela"><canvas width="432" height="768" aria-hidden="true"></canvas><img alt="${esc('Cartão: meu '+Q.y+', desatado')}" hidden><video playsinline muted loop hidden aria-label="${esc('Vídeo do meu '+Q.y)}"></video><span class="rv-bar" aria-hidden="true"><i></i></span><button type="button" class="rv-som" data-rv="som" hidden></button><button type="button" class="rv-play" data-rv="play" aria-label="Tocar o vídeo" hidden>${TOCA}</button></div>
  <div class="rv-op">${temV()?`<div class="rv-seg" role="group" aria-label="Formato"><button type="button" data-rv="modo:video">Vídeo</button><button type="button" data-rv="modo:foto">Foto</button></div>`:''}<button type="button" class="rv-val" role="switch" data-rv="val"><span>Mostrar valores</span><i aria-hidden="true"></i></button></div>
  <p class="rv-dica" aria-live="polite"></p><button type="button" class="ra-b p rv-vai" data-rv="vai"></button>`;
 e.hidden=false;cabeEnvio();if(!calm())e.animate([{opacity:0,transform:'translateY(28px)'},{opacity:1,transform:'none'}],{duration:320,easing:E_OUT});mostra();fazEnvio();e.querySelector('[data-rv="volta"]').focus({preventScroll:true})}
/* a prévia no 9:16, do maior tamanho que cabe entre o título e os botões. A conta é feita aqui: no iPhone antigo o aspect-ratio dava zero */
function cabeEnvio(){const e=$q('.ra-env'),t=e&&e.querySelector('.rv-tela');if(!t||e.hidden)return;const c=getComputedStyle(e),n=v=>parseFloat(v)||0,l=e.clientHeight-n(c.paddingTop)-n(c.paddingBottom)-[...e.children].reduce((a,q)=>a+(q===t?0:q.offsetHeight),0)-n(c.rowGap)*(e.children.length-1),h=Math.max(150,Math.min(l,(e.clientWidth-40)*16/9));t.style.height=h.toFixed(1)+'px';t.style.width=(h*9/16).toFixed(1)+'px'}
function saiEnvio(){if(EN.so){fecha();return}const e=$q('.ra-env');EN.tok++;EN.faz='';const v=e.querySelector('video');if(v)v.pause();Q.enviando=false;Q.ant=0;e.hidden=true;e.innerHTML='';if(SOM&&!Q.pausa)SOM.segura(false);const b=$q('.ra-c.on [data-ra="manda"]');if(b)b.focus({preventScroll:true})}
/* põe na tela o que já existe */
function mostra(){const e=$q('.ra-env');if(!Q.enviando||!e.firstChild)return;const s=q=>e.querySelector(q),f=EN.p[ch()],v=EN.modo==='video',er=f&&f.erro,ok=f&&f.f,cv=s('canvas'),im=s('img'),vd=s('video'),sm=s('.rv-som'),b=s('.rv-vai'),bar=s('.rv-bar');
 e.querySelectorAll('.rv-seg button').forEach(q=>q.setAttribute('aria-pressed',String(q.dataset.rv==='modo:'+EN.modo)));s('.rv-val').setAttribute('aria-checked',String(EN.val));
 im.hidden=v||!ok;if(!v&&ok&&im.getAttribute('src')!==f.u)im.src=f.u;cv.hidden=!v||!!ok;bar.hidden=!v||!!ok||!!er;sm.hidden=!(v&&ok);sm.innerHTML=ALTO(EN.som);sm.setAttribute('aria-label',EN.som?'Desligar o som':'Ligar o som');
 if(v&&ok){vd.hidden=false;if(vd.dataset.u!==f.u){vd.dataset.u=f.u;vd.src=f.u}vd.muted=!EN.som;if(vd.paused){const p=vd.play();if(p&&p.then)p.then(()=>{s('.rv-play').hidden=true},()=>{if(vd.isConnected)s('.rv-play').hidden=false})}}else{vd.pause();vd.hidden=true;s('.rv-play').hidden=true}
 const env=!ok||pode(f.f);b.disabled=!ok&&!er;b.classList.toggle('faz',!ok&&!er);b.style.setProperty('--pc',v&&!ok?EN.pc:0);b.innerHTML=er?VI('repeat',20)+'<span>Tentar de novo</span>':!ok?`<span>${v?'Fazendo o seu vídeo':'Montando o cartão'}</span>${v?`<em>${Math.round(EN.pc*100)}%</em>`:''}`:VI(env?'share':'baixa',20)+`<span>${env?'Compartilhar':v?'Baixar o vídeo':'Baixar a foto'}</span>`;
 const seg=v&&window.RVID?Math.round(window.RVID.segundos(Q.D)):0;s('.rv-dica').textContent=er?(v?'O vídeo não rolou neste aparelho. A foto vai.':'Não deu pra montar a foto agora.'):!ok?v?'O seu celular está montando o filme. Fica nesta tela que ele termina.':'':env?(v?`${seg} segundos, com som. `:'')+'Depois, toque em Instagram e escolha Story.':'Depois é só postar no seu story.'}
async function fazEnvio(){const k=ch();if(EN.faz||EN.p[k]&&(EN.p[k].f||EN.p[k].erro))return;const tok=++EN.tok,D=Q.D,val=EN.val,v=EN.modo==='video',segue=()=>tok===EN.tok&&Q.on&&Q.enviando;EN.faz=k;EN.pc=0;mostra();let f=null,er=false,ant=0;
 try{if(!v)f=await cartao(D,val);else{const cv=$q('.ra-env canvas'),x=cv.getContext('2d');f=await window.RVID.faz(D,{val,segue,pr:p=>{EN.pc=p;const t=performance.now();if(t-ant<70)return;ant=t;const b=$q('.rv-vai'),i=$q('.rv-bar i'),e=b&&b.querySelector('em');if(i)i.style.transform=`scaleX(${p})`;if(e)e.textContent=Math.round(p*100)+'%';if(b)b.style.setProperty('--pc',p.toFixed(3))},ve:c=>{try{x.drawImage(c,0,0,cv.width,cv.height)}catch(e){}}})}}catch(e){if(!segue()){if(EN.faz===k)EN.faz='';return}console.warn('compartilhar o recap',e&&e.message||e);er=true}
 if(!segue())return;EN.faz='';EN.p[k]=er?{erro:true}:{f,u:URL.createObjectURL(f)};if(!er)hap('ok');mostra();if(ch()!==k)fazEnvio()}
async function mandaEnvio(){const f=EN.p[ch()];if(!f)return;if(f.erro){delete EN.p[ch()];if(window.RVID)window.RVID.DIZ.length=0;fazEnvio();return}hap('leve');if(pode(f.f)){try{await navigator.share({files:[f.f]});hap('ok');return}catch(e){const n=e&&e.name;if(n==='AbortError')return;if(n==='NotAllowedError'||n==='InvalidStateError'){toast('Toque em Compartilhar de novo.');return}}}
 const a=document.createElement('a');a.href=f.u;a.download=f.f.name;document.body.appendChild(a);a.click();a.remove();toast(EN.modo==='video'?'Vídeo salvo.':'Cartão salvo.')}
function noEnvio(q){const [k,a]=q.split(':');if(k==='volta'){hap('sel');saiEnvio();return}if(k==='vai'){mandaEnvio();return}
 if(k==='modo'||k==='val'){if(k==='modo'){if(EN.modo===a)return;EN.modo=a}else EN.val=!EN.val;hap('sel');if(EN.faz&&EN.faz!==ch()){EN.tok++;EN.faz=''}EN.pc=0;mostra();fazEnvio();return}
 const v=$q('.ra-env video');if(k==='som'){EN.som=!EN.som;hap('sel');v.muted=!EN.som;if(EN.som)try{v.currentTime=0}catch(e){}mostra();return}if(k==='play')mostra()}

/* ---------- onde ele aparece: do dia 28 de dezembro ao fim de janeiro, até a pessoa ver ---------- */
function qual(){const d=TODAY.slice(5);return d>='12-28'?TODAY.slice(0,4):d<='01-31'?String(+TODAY.slice(0,4)-1):''}
const tem=y=>!!y&&S.bank.status==='ok'&&S.bank.fonte!=='manual'&&R.anos().includes(y);
PG.recapAno=y=>abre(y||qual());
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-rcano]');if(!t)return;e.preventDefault();e.stopImmediatePropagation();hap('leve');abre(t.dataset.rcano)},true);
{const c0=ditoRecado;ditoRecado=function(sem){const r=c0.apply(this,arguments);if(sem||window.RCB&&RCB.on()||!R.espera(r)&&!(r.go==='recap'))return r;const y=qual();if(y&&!R.anos().includes(y)&&S.bank.status==='ok'&&S.bank.fonte!=='pluggy'&&!R.visto('gerar:'+y))return ditoNota({lata:[`O seu ${y}`,'dá um filme.','Manda os 12 extratos, que eu monto.'],firme:[`Dá pra ver o seu ${y} inteiro.`,'','Manda os 12 extratos, que eu monto.'],calmo:[`Quer ver o seu ${y} com calma?`,'','Manda os extratos do ano, que eu conto a história.'],pistola:[`O seu ${y} dá um filme, porra.`,'','Manda os 12 extratos, que eu monto.']},{k:'ideia',go:'gerar',cta:'Gerar o meu recap'});
 if(!tem(y)||R.visto('ano:'+y)||!S.histOk)return r;return ditoNota({lata:[`O seu ${y}`,'deu um filme.','Vem ver no que deu.'],firme:[`Seu ${y} tá pronto.`,'','Bora ver o ano inteiro?'],calmo:[`O recap do seu ${y} chegou.`,'','Vem ver com calma o que você construiu.'],pistola:[`Seu ${y} inteiro,`,'sem filtro.','Vem ver, porra.']},{k:'entrada',go:'recapAno',cta:`Ver o meu ${y}`})}}
if(window.CHEGA)CHEGA('#recap-ano',()=>abre(qual()||undefined));

window.RANO={abre,fecha,qual,tem,dados,pecas:{F,N,C,cor,bez,mono,novoFio,comeca,troca,desenha,luzNota,entra,escreve,letras,cara,cabe,pl,CINZA,resumo,Q}};
document.addEventListener('visibilitychange',()=>{if(!Q.on)return;if(!document.hidden)acesa(true);if(SOM&&!Q.pausa&&!Q.enviando)SOM.segura(document.hidden)});
if(window.GWdev)setTimeout(()=>{if(window.GWdev)window.GWdev.rano={abre,fecha,dados,vai:i=>vai(typeof i==='string'?Q.cen.findIndex(c=>c.id===i):i,1),ids:()=>Q.cen.map(c=>c.id),i:()=>Q.i,t:()=>Q.t,fixa,para:v=>{Q.pausa=v!==false;if(SOM)SOM.segura(Q.pausa);botoes()},envio,EN,Q}},0);
})();
