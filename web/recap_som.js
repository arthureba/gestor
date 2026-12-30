/* ================= DESATOU · o som do recap do ano =================
   Tudo feito aqui, por código: nenhum arquivo de música pra baixar, nada de terceiros (quem posta não leva aviso de direito autoral).
   A batida é a dos vídeos da marca (100 por minuto: bumbo, estalo, aro, chimbal e baixo, secos). Por cima dela, uma corda dedilhada toca
   doze notas: uma pra cada mês da pessoa, mais aguda quanto mais caro foi o mês. Então cada recap tem a música dele.
   Cada tela dura um número inteiro de compassos (2,4 s cada), e o que aparece na tela cai em cima do tempo: os horários de cada tela estão
   aqui (EV) e no web/recap_ano.js. Mudou um, muda o outro.

   cena({id,comp,i,d}) devolve o som pronto de uma tela em dois canais, com o rabo que passa pra próxima. O app toca isso; o vídeo soma tudo e
   grava. As contas são só de números: roda igual no navegador, no celular velho e no teste (node). */
(function(){
const SR=48000,Q=.6,X=.15,COMP=2.4,TAU=Math.PI*2,lim=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
/* sorteio sempre igual, pra duas pessoas com o mesmo ano ouvirem a mesma coisa (e o teste também) */
let sm=7;const rnd=()=>{sm=sm+0x6D2B79F5|0;let t=Math.imul(sm^sm>>>15,1|sm);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},chi=()=>rnd()*2-1;

/* ---------- peças pra fazer som ---------- */
const faz=(d,f)=>{const n=Math.round(d*SR),o=new Float32Array(n);for(let i=0;i<n;i++)o[i]=f(i/SR,i);return o};
const cai=(tau,at=.002)=>t=>Math.min(1,t/at)*Math.exp(-t/tau),liga=(...p)=>t=>{if(t<=p[0][0])return p[0][1];for(let i=1;i<p.length;i++)if(t<=p[i][0]){const a=p[i-1],b=p[i];return a[1]+(b[1]-a[1])*(t-a[0])/(b[0]-a[0])}return p[p.length-1][1]};
const tom=(d,fr,am)=>{let p=0;return faz(d,t=>{p+=TAU*(typeof fr==='number'?fr:fr(t))/SR;return Math.sin(p)*am(t)})},chiado=(d,am)=>faz(d,t=>chi()*am(t));
function filtra(x,k,f,q=.707){const w=TAU*Math.min(f,SR*.46)/SR,c=Math.cos(w),a=Math.sin(w)/(2*q),a0=1+a,a1=-2*c/a0,a2=(1-a)/a0;let b0,b1,b2;if(k==='lp'){b1=1-c;b0=b2=b1/2}else if(k==='hp'){b1=-1-c;b0=b2=-b1/2}else{b0=a;b1=0;b2=-a}b0/=a0;b1/=a0;b2/=a0;
 const o=new Float32Array(x.length);let x1=0,x2=0,y1=0,y2=0;for(let i=0;i<x.length;i++){const v=x[i],y=b0*v+b1*x1+b2*x2-a1*y1-a2*y2;x2=x1;x1=v;y2=y1;y1=y;o[i]=y}return o}
const banda=(x,a,b)=>filtra(filtra(x,'hp',a),'lp',b),mexe=(x,f)=>{for(let i=0;i<x.length;i++)x[i]=f(x[i],i/SR);return x};
/* soma pedaços: [som, quando, quanto] */
const junta=(...l)=>{l=l.map(e=>e instanceof Float32Array?[e,0,1]:e);let n=0;for(const [x,t=0] of l)n=Math.max(n,Math.round(t*SR)+x.length);const o=new Float32Array(n);for(const [x,t=0,g=1] of l){const j=Math.round(t*SR);for(let i=0;i<x.length;i++)o[i+j]+=x[i]*g}return o};
const pico=x=>{let m=1e-6;for(const c of x.l?[x.l,x.r]:[x])for(let i=0;i<c.length;i++)m=Math.max(m,Math.abs(c[i]));for(const c of x.l?[x.l,x.r]:[x])for(let i=0;i<c.length;i++)c[i]/=m;return x};
const clique=(f=3000,d=.012,tau=.003)=>banda(chiado(d,cai(tau,.0004)),f*.6,f*1.7),grave=(d,a,b,tau)=>tom(d,liga([0,a],[d*.22,b],[d,b*.85]),cai(tau,.003));
/* a parede: umas doze voltas curtas do som, cada uma pra um lado. Dá corpo sem virar igreja */
function sala(x,g=.3,ate=.065){const n=x.length+Math.round(ate*SR)+8,l=new Float32Array(n),r=new Float32Array(n),m=filtra(x,'lp',5200);l.set(x);r.set(x);for(let k=0;k<12;k++){const t=.006+(ate-.006)*Math.pow((k+rnd()*.7)/12,1.25),a=g*Math.exp(-t/(ate*.55)),j=Math.round(t*SR),q=k%2?l:r,w=k%2?r:l;for(let i=0;i<m.length;i++){q[i+j]+=m[i]*a;w[i+j]+=m[i]*a*.25}}return {l,r}}
/* a corda (Karplus-Strong): um beliscão num fio, que é o que a marca é. som: quanto ela canta antes de calar */
function corda(f,som=.42,d=.9){const P=SR/f,N0=Math.max(4,Math.floor(P-.62)),fr=P-.5-N0,C=(1-fr)/(1+fr),L=new Float32Array(N0),o=new Float32Array(Math.round(d*SR)),g=Math.pow(.001,1/(f*som));let ant=0,m=0;for(let i=0;i<N0;i++){m+=.62*(chi()-m);L[i]=m}for(let i=0,s=0;i<N0;i++)s+=L[i]/N0,i===N0-1&&L.forEach((v,j)=>{L[j]=v-s});
 let a1=0,b1=0;for(let i=0,j=0;i<o.length;i++){const y=L[j],med=(y+ant)*.5;ant=y;const z=C*med+a1-C*b1;a1=med;b1=z;L[j]=z*g;o[i]=y;if(++j===N0)j=0}
 const q=filtra(o,'hp',f*.7);for(let i=0;i<q.length;i++){const t=i/SR;q[i]*=Math.min(1,(d-t)/.05)}return junta([pico(q),0,1],[clique(2600,.012,.003),0,.22])}
const sino=(f,d,tau,par=[[1,1],[2,.35],[3.01,.16],[4.2,.07]])=>junta(...par.map(([k,a])=>[tom(d,f*k,cai(tau/Math.pow(k,.6))),0,a]));
const metal=(f,d,tau)=>sino(f,d,tau,[[1,1],[2.76,.5],[5.4,.26],[8.93,.1]]);
/* o fio esticando ou correndo: estalinhos cada vez mais juntos (a menor que b) ou mais espalhados */
function catraca(d,a,b,n){const o=new Float32Array(Math.round(d*SR));let t=0;for(let i=0;i<n;i++){t+=1/(a+(b-a)*i/n);const c=clique(1100+900*rnd(),.0046,.0012),j=Math.round(t*SR),g=.4+rnd();for(let q=0;q<c.length&&j+q<o.length;q++)o[j+q]+=c[q]*g}return o}

/* ---------- os instrumentos, feitos uma vez e guardados ---------- */
const IN={
 bumbo:()=>mexe(junta(tom(.36,liga([0,190],[.079,44],[.36,37.4]),cai(.10,.003)),[clique(2400,.008,.0015),0,.35]),v=>Math.tanh(2.2*v)),
 estalo:()=>sala(junta(banda(chiado(.18,cai(.03)),1100,5200),...[0,1,2].map(k=>[banda(chiado(.02,cai(.004)),1500,6000),.009*k,.8]),[grave(.10,330,190,.025),0,.35]),.34,.07),
 aro:()=>junta(clique(1750,.022,.0045),[grave(.03,900,700,.007),0,.6]),
 tamborim:k=>junta(banda(chiado(.05,cai(k?.009:.005)),1500,5200),[tom(.06,k?1180:1320,cai(.010,.0006)),0,.5]),
 chi:k=>filtra(chiado(.05,cai([.010,.007,.012,.006][k],.0006)),'hp',8200),
 aberto:()=>filtra(chiado(.20,cai(.05,.0006)),'hp',8200),
 /* o baixo tem harmônico de sobra pra aparecer na caixinha do celular */
 baixo:(f,d)=>filtra(filtra((()=>{let p=0;const e=liga([0,0],[.004,1],[d*.72,.78],[d,0]);return faz(d,t=>{p+=TAU*f*(1+.9*Math.exp(-t/.014))/SR;return Math.tanh(3.2*(.62*Math.sin(p)+.62*Math.sin(2*p)+.5*Math.sin(3*p)+.2*Math.sin(5*p)))*e(t)})})(),'lp',2400),'hp',60),
 corda:f=>sala(corda(f,.34,.62),.20,.05),
 solta:f=>sala(corda(f,1.7,2.2),.30,.09),
 tomt:f=>junta(tom(.26,liga([0,f*1.7],[.035,f],[.26,f*.93]),cai(.075,.002)),[clique(1700,.014,.003),0,.4]),
 tic:k=>junta(clique(2300+k*70,.014,.0032),[tom(.03,1250+k*45,cai(.006,.0005)),0,.35]),
 conta:f=>junta([sino(f,.42,.085,[[1,1],[2,.28],[4.03,.08]]),0,.8],[clique(2600,.012,.003),0,.45],[grave(.10,240,120,.03),0,.4]),
 plim:f=>junta([sino(f,.7,.16),0,.7],[sino(f*1.498,.7,.18),.055,.6],[clique(6000,.01,.002),0,.3]),
 ficha:f=>junta([metal(f,.5,.12),0,.8],[clique(3800,.012,.003),0,.5]),
 carimbo:()=>mexe(junta(grave(.42,170,52,.11),[banda(chiado(.10,cai(.018)),500,3400),0,.75],[clique(2100,.014,.003),0,.5]),v=>Math.tanh(1.7*v)),
 golpe:()=>sala(mexe(junta([grave(.8,230,46,.19),0,1.25],[banda(chiado(.09,cai(.014)),1000,5200),0,.9],[banda(chiado(.18,cai(.038)),350,1500),.008,.8]),v=>Math.tanh(1.9*v)),.22,.10),
 estica:()=>junta([mexe(catraca(1.0,60,190,110),(v,t)=>v*liga([0,.25],[.5,.7],[1,1])(t)),0,1],[tom(1.0,liga([0,122],[.7,172],[1,190]),liga([0,0],[.25,.4],[.92,.75],[1,0])),0,.42],[tom(1.0,liga([0,244],[.7,346],[1,384]),liga([0,0],[.4,.2],[.92,.5],[1,0])),0,.2]),
 treme:()=>mexe(catraca(.48,150,420,130),(v,t)=>v*liga([0,.3],[.40,1],[.48,.2])(t)),
 chega:()=>mexe(catraca(1.1,170,46,90),(v,t)=>v*liga([0,.9],[.5,.6],[1.1,.15])(t)),
 /* o nó cedendo: a corda corre, para, e canta */
 desata:k=>{const f=[164.8,196,220,246.9][k%4];return sala(junta([mexe(catraca(.17,520,150,46),(v,t)=>v*Math.exp(-t/.09)),0,.8],[corda(f,.7,.9),.03,.8],[corda(f*1.5,.6,.8),.055,.45],[grave(.22,150,62,.05),.03,.9]),.24,.06)},
 bolha:k=>junta(tom(.13,liga([0,420*Math.pow(2,k/12)],[.05,980*Math.pow(2,k/12)],[.13,1180*Math.pow(2,k/12)]),cai(.034,.001)),[sino(1318.5*Math.pow(2,k/12),.3,.05),0,.13]),
 pontos:n=>{const o=[];for(let i=0;i<n;i++){const u=i/Math.max(1,n-1);o.push([tom(.05,700+620*u+90*rnd(),cai(.011,.0007)),.92*Math.pow(u,.8)+.012*rnd(),.42+.4*rnd()])}return junta(...o)},
 boing:()=>{let p=0;return junta(faz(.62,t=>{const f=liga([0,210],[.07,560],[.62,430])(t)*(1+.11*Math.sin(TAU*13*t)*Math.exp(-t/.22));p+=TAU*f/SR;return (Math.sin(p)+.3*Math.sin(2*p))*Math.min(1,t/.004)*Math.exp(-t/.17)}),[grave(.16,220,92,.05),0,.9],[clique(2200,.014,.003),0,.5])},
 medalha:k=>{const f=[523.3,659.3,784][k];return sala(junta([metal(f,1.1,.27),0,.62],[metal(f*2.01,.7,.14),0,.2],[grave(.22,190,70,.055),0,1.05],[clique(2900,.02,.004),0,.7]),.22,.07)},
 /* a assinatura: três notas secas, de madeira (de, sa, tou) */
 madeira:f=>junta([sino(f,.30,.085,[[1,1],[3.98,.30],[9.2,.07]]),0,.9],[sino(f*2,.2,.045,[[1,1]]),0,.4],[clique(1900,.012,.003),0,.35],[grave(.09,f*1.6,f*.9,.02),0,.5]),
 gota:f=>tom(.16,liga([0,f*.62],[.03,f],[.16,f*1.05]),cai(.035,.001)),
 fecho:()=>sala(junta([grave(1.3,120,41.2,.42),0,.9],...[[82.4,0,.5],[123.5,.018,.45],[164.8,.036,.6],[246.9,.054,.55],[329.6,.072,.6],[493.9,.09,.42]].map(([f,t,g])=>[corda(f,2.4,2.6),t,g]),[clique(2200,.02,.004),0,.4]),.30,.11)
};
const GUARDA={},inst=(n,...a)=>{const k=n+a.join('_');if(!GUARDA[k]){let h=7;for(const c of k)h=h*31+c.charCodeAt(0)|0;sm=h;GUARDA[k]=pico(IN[n](...a))}return GUARDA[k]};

/* ---------- as doze notas da pessoa ---------- */
const ESC=[329.63,392,440,493.88,587.33,659.26,783.99],PADRAO=[2,4,3,5,1,3,6,4,2,3,5,0];
/* v: doze valores (null: mês que o app não viu). A altura sai do lugar do mês entre o mais leve e o mais caro. O começo de cada trimestre cai
   numa nota do acorde e dezembro descansa, pra sair música de qualquer ano */
function notas(v){const l=(v||[]).filter(x=>x>0);if(l.length<4)return PADRAO.slice();const s=l.slice().sort((a,b)=>a-b),mi=s[0],mx=s[s.length-1];if(mx<=mi)return PADRAO.slice();return Array.from({length:12},(_,i)=>{const x=(v||[])[i];if(!(x>0))return null;const pos=s.indexOf(x)/(s.length-1),alt=(x-mi)/(mx-mi),z=(pos*.55+alt*.45)*6,casa=i===11?[0,3,5]:i%3?null:[0,1,3,5,6];return casa?casa.reduce((a,b)=>Math.abs(b-z)<Math.abs(a-z)?b:a):Math.round(z)})}

/* ---------- a batida ---------- */
const E1=41.2,G1=49,A1=55,B1=61.74,D2=73.42;
const LINHA=[[[0,E1*2,3],[3,E1*2,2],[6,G1*2,2],[10,E1*2,2],[13,D2,2]],[[0,E1*2,3],[3,E1*2,2],[6,B1*2,1],[8,A1*2,2],[11,G1*2,2],[14,D2,2]]],CLARA=[[[0,G1*2,3],[3,G1*2,2],[6,B1*2,2],[10,G1*2,2],[13,D2*2,2]],[[0,E1*2,3],[3,E1*2,2],[6,G1*2,2],[10,A1*2,2],[13,B1*2,2]]];
/* onde as doze notas caem, em dois compassos: a corda responde o baixo */
const VEZ=[[2,4,7,9,12,15],[1,4,7,9,12,14]];
const TELECO=[1,0,1,0,1,1,0,1,0,1,0,1,1,0,1,0];
/* n: 0 só o baixo e o aro; 1 bumbo e estalo; 2 chimbal cheio e a corda; 3 tamborim por cima. de/ate em segundos dentro da tela */
function batida(add,comp,n,o={}){const {de=0,ate=comp*COMP,clara=false,notas:nt=null,vira=true,cala=[]}=o,toca=t=>t>=de-.001&&t<ate-.001&&!cala.some(([a,b])=>t>=a-.001&&t<b-.001);
 for(let c=0;c<comp;c++){const t0=c*COMP,p=c%2,fim=c===comp-1&&vira;
  for(let i=0;i<16;i++){const t=t0+i*X,b=t+(i%2?X*.14:0);if(!toca(t))continue;
   if(n>0&&(p?[0,3,10,14]:[0,6,10]).includes(i)&&!(fim&&i===14))add(b,'bumbo',[],.34);
   if(n>0&&(i===4||i===12||fim&&i===15))add(b,'estalo',[],i===15?.26:.46);
   if((p?[9]:[7,15]).includes(i))add(b,'aro',[],n?.24:.30,.42);
   if(n===0&&i%4===2)add(b,'aro',[],.18,.25);
   if(n>1||n===1&&i%2===0)if(!(fim&&i>13))add(b,'chi',[i%4],(i%4===2?.155:.09)*(.86+.28*((i*7+c*5)%9)/8),-.4+.8*(i%2));
   if(n>1&&p&&i===6)add(b,'aberto',[],.06,.2);
   if(n>2&&TELECO[(i+8*p)%16])add(b,'tamborim',[i%4===0?1:0],i%4===0?.12:.08,-.55)}
  for(const [i,f,q] of (clara?CLARA:LINHA)[p]){const t=t0+i*X;if(toca(t))add(t,'baixo',[f,+(q*X*.92).toFixed(3)],n?.185:.15)}
  if(nt)VEZ[p].forEach((i,k)=>{const z=nt[p*6+k],t=t0+i*X;if(z!=null&&toca(t))add(t+(i%2?X*.14:0),'corda',[ESC[z]],k%3===0?.42:.33,k%2?.5:-.5)})}}

/* ---------- o que soa em cada tela, junto com o que aparece ----------
   d: o que a tela precisa saber dos dados (só quantidades). comp: quantos compassos ela dura */
const contando=(add,t0,dur,n,g=.10)=>{for(let k=1;k<n;k++){const u=k/n;add(t0+dur*(1-Math.pow(1-u,1/3)),'tic',[Math.round(u*6)],g*(.7+.5*u),-.2+.4*u)}};
const EV={
 /* o nó entra, aperta, treme e cede. A batida só começa quando ele solta */
 abre(add,d,comp){const s=comp>2?4.8:2.4,z=(d.y||'2026');add(.02,'chega',[],.20,-.3);for(let k=0;k<Math.floor(s/Q);k++)add(k*Q,'baixo',[E1*2,.2],.12+.05*k/(s/Q));[...z].forEach((c,i)=>add((comp>2?1.2:.15)+i*X,'conta',[ESC[[0,3,1,5][i]||0]],.17,-.3+.2*i));add(s-1.45,'estica',[],.30);add(s-.48,'treme',[],.34);
  add(s,'golpe',[],.62);add(s,'desata',[0],.46);batida(add,comp,2,{de:s,notas:d.nt})},
 mao(add,d,comp){batida(add,comp,1);contando(add,.3,.9,13);add(1.2,'conta',[493.88],.30);contando(add,1.2,.6,7,.08);add(1.8,'ficha',[659.26],.24,.2);add(2.4,'tic',[2],.14,-.3);add(2.55,'tic',[5],.14,.3)},
 /* os doze meses, um atrás do outro: é aqui que a pessoa ouve de onde vem a música. Depois a corda entra na batida */
 meses(add,d,comp){batida(add,comp,1,{ate:2.4});batida(add,comp,2,{de:2.4,notas:d.nt});d.nt.forEach((z,i)=>{if(z!=null)add(.6+i*X,'corda',[ESC[z]],i===d.caro||i===d.leve?.52:.38,-.45+.9*i/11)});if(d.caro>=0)add(.6+d.caro*X,'conta',[329.63],.26);if(d.leve>=0)add(.6+d.leve*X,'plim',[987.77],.12)},
 fatias(add,d,comp){batida(add,comp,2,{notas:d.nt});for(let i=0;i<Math.min(4,d.n||4);i++)add(.6+i*X,'tomt',[[196,164.8,146.8,123.5][i]],.40-.03*i,-.3+.2*i);add(1.8,'aro',[],.2,.3)},
 lugar(add,d,comp){batida(add,comp,2,{notas:d.nt,cala:[[0,1.2]]});batida(add,1,0,{ate:1.2,vira:false});add(.22,'pontos',[lim(Math.round(d.q||20),8,70)],.24);add(1.2,'conta',[392],.26);for(let i=0;i<Math.min(3,d.top||0);i++)add(1.8+i*X,'ficha',[[587.33,493.88,392][i]],.17,-.2+.2*i)},
 /* cada assinatura sobe um degrau, e o total cai como um carimbo */
 escada(add,d,comp){const n=lim(d.n||4,2,9);batida(add,comp,1,{ate:1.8});batida(add,comp,2,{de:1.8,notas:d.nt});for(let i=0;i<n;i++)add(1.5-(n-1-i)*X,'corda',[ESC[Math.round(i*6/(n-1))]],.36,-.4+.8*i/(n-1));add(1.8,'carimbo',[],.52)},
 semana(add,d,comp){batida(add,comp,3,{cala:[[.3,1.35]]});(d.dias||[]).forEach((h,i)=>add(.3+i*X,h>=.999?'conta':'tomt',[h>=.999?659.26:98+130*h],h>=.999?.36:.22+.14*h,-.4+.8*i/6));add(1.8,'aro',[],.2,.3)},
 /* dia sem gastar: a música para também. Só os dias acendendo, e a batida volta baixinha */
 zero(add,d,comp){batida(add,comp,0,{de:2.4,vira:false});for(let k=0;k<12;k++)add(.3+k*X*.5,'gota',[ESC[(k*2)%7]*(k%3?2:1)],.17+.07*((k*5)%4)/3,-.5+1*((k*7)%12)/11);add(1.2,'plim',[659.26],.24);if(comp>2)for(let k=0;k<6;k++)add(2.4+k*Q*.5+.15,'gota',[ESC[(k*3+1)%7]*2],.13,k%2?.5:-.5);add(comp*COMP-.6,'tomt',[146.8],.24,-.2);add(comp*COMP-.3,'tomt',[164.8],.28);add(comp*COMP-.15,'tomt',[196],.32,.2)},
 /* cada nó que cede cai em cima do tempo */
 nos(add,d,comp){const n=lim(d.n||1,1,4),t=1.2+n*Q;batida(add,comp,2,{notas:d.nt,cala:[[0,1.2]]});batida(add,1,0,{ate:1.2,vira:false});add(.5,'treme',[],.18);for(let j=0;j<n;j++)if(!d.puxa)add(1.2+j*Q,'desata',[j],.52,n>1?-.4+.8*j/(n-1):0);if(d.puxa)add(1.2,'estica',[],.24);if(!d.quieto&&t<comp*COMP-.3)add(t,'carimbo',[],.46)},
 /* a água sobe: a batida ganha chão novo e as bolhas vão junto com o nível */
 futuro(add,d,comp){batida(add,comp,d.tem?2:0,{clara:true,notas:d.nt,cala:[[0,.6]]});const S=[0,2,4,7,9,12,14,16,19,21,24,26];for(let k=0;k<12;k++)add(.6+k*X,'bolha',[S[k]-5],(d.tem?.10:.05)+.09*k/11,-.5+((k*7)%12)/11);if(d.tem)add(2.4,'plim',[783.99],.26);else add(2.4,'conta',[392],.2)},
 /* prende a respiração, e entra a cara */
 tipo(add,d,comp){batida(add,comp,3,{notas:d.nt,de:1.2});batida(add,1,0,{ate:.6,vira:false});for(let k=0;k<8;k++)add(.6+k*X/2,'estalo',[],.05+.018*k,-.1+.2*(k%2));add(1.2,'golpe',[],.40);add(1.2,'boing',[],.42)},
 trofeus(add,d,comp){const n=lim(d.n||1,1,3);batida(add,comp,3,{cala:[[.6,1.2]]});contando(add,.3,.8,9);for(let i=0;i<n;i++)add(1.2+i*Q/2,'medalha',[i],.44-.04*i,[0,-.4,.4][i])},
 proximo(add,d,comp){batida(add,comp,3,{notas:d.nt,clara:true});add(.9,'plim',[783.99],.2,.3);add(1.2,'conta',[587.33],.24,.2)},
 /* a tela do fim: o "d" se fecha e a música descansa */
 fim(add,d,comp){for(let k=0;k<2;k++)add(k*Q,'baixo',[E1*2,.26],.17);add(.3,'aro',[],.16,.2);add(.9,'aro',[],.18,-.2);for(let k=0;k<4;k++)add(.6+k*X,'estalo',[],.05+.035*k);add(1.2,'golpe',[],.34);add(1.2,'fecho',[],.62)},
 /* o fim do vídeo: a frase e, no corte seco, só o símbolo */
 frase(add,d,comp){batida(add,1,1,{ate:1.8,vira:false});add(0,'carimbo',[],.46);for(let k=0;k<3;k++)add(1.8+k*X,'estalo',[],.07+.06*k);
  for(const [t,f,g] of [[2.4,196,.46],[2.7,220,.48],[3,261.63,.62]])add(t,'madeira',[f],g);add(3,'golpe',[],.40);add(3,'baixo',[65.41,.62],.24)}
};
const VOL=1.2;
/* junta tudo de uma tela. Sai com o rabo (até 2,6 s) que toca por cima do começo da próxima */
function cena({id,comp=3,d={}}){const ev=[],add=(t,n,a,g,p=0)=>ev.push([t,n,a,g,p]);d={...d,nt:d.nt||PADRAO};(EV[id]||((a,b,c)=>batida(a,c,1)))(add,d,comp);
 const n=Math.round(comp*COMP*SR);let m=n;for(const e of ev){e[5]=inst(e[1],...e[2]);m=Math.max(m,Math.round(e[0]*SR)+(e[5].l||e[5]).length)}m=Math.min(m,n+Math.round(2.6*SR));const l=new Float32Array(m),r=new Float32Array(m);
 for(const [t,,,g,p,x] of ev){const j=Math.max(0,Math.round(t*SR)),a=(p+1)*Math.PI/4,gl=g*Math.cos(a)*1.414,gr=g*Math.sin(a)*1.414,xl=x.l||x,xr=x.r||x,q=Math.min(xl.length,m-j);for(let i=0;i<q;i++){l[i+j]+=xl[i]*gl;r[i+j]+=xr[i]*gr}}
 /* o teto: passa reto até .48 e arredonda daí pra cima, sem estourar */
 const o={l:filtra(l,'hp',34),r:filtra(r,'hp',34),n,ev};for(const c of [o.l,o.r])for(let i=0;i<m;i++){const v=c[i]*VOL,a=Math.abs(v);c[i]=a<.48?v:Math.sign(v)*(.48+.30*Math.tanh((a-.48)/.30));if(m-i<2400)c[i]*=(m-i)/2400}
 return o}
/* o filme inteiro num som só */
function filme(cs){const ts=cs.map(cena);let n=0,m=0;const em=ts.map(t=>{const a=n;n+=t.n;m=Math.max(m,a+t.l.length);return a}),l=new Float32Array(m),r=new Float32Array(m);ts.forEach((t,k)=>{for(let i=0;i<t.l.length;i++){l[em[k]+i]+=t.l[i];r[em[k]+i]+=t.r[i]}});for(const c of [l,r])for(let i=0;i<m;i++)if(Math.abs(c[i])>.97)c[i]=Math.sign(c[i])*.97;return {l,r,n}}

/* ================= tocar no app =================
   O som começa no toque que abre o recap (o celular só deixa assim). O relógio dele manda na imagem: se o aparelho engasgar, a imagem corre
   atrás do som, e não o contrário. A tela seguinte já fica marcada pra entrar no fim exato desta, sem buraco.
   Com o botão do lado do iPhone no silencioso, o som respeita e fica quieto. Se a pessoa liga o som pelo botão da tela, aí ela quer ouvir: toca. */
const TK={ac:null,vol:null,cur:null,prox:null,buf:new Map(),mudo:false,quieto:true},LEMBRA='desatou-recap-som',jeito=t=>{try{if(navigator.audioSession)navigator.audioSession.type=t}catch(e){}};
const rampa=(g,v,s=.05)=>{const a=TK.ac.currentTime;g.cancelScheduledValues(a);g.setValueAtTime(Math.max(.0001,g.value),a);g.linearRampToValueAtTime(Math.max(.0001,v),a+s)};
function abre(){try{if(!TK.ac){const C=window.AudioContext||window.webkitAudioContext;if(!C)return false;TK.ac=new C();TK.vol=TK.ac.createGain();TK.vol.gain.value=.0001;TK.vol.connect(TK.ac.destination)}
  try{TK.mudo=localStorage.getItem(LEMBRA)==='0'}catch(e){}TK.quieto=false;if(TK.ac.state!=='running'){const r=TK.ac.resume();if(r&&r.catch)r.catch(()=>{})}rampa(TK.vol.gain,TK.mudo?0:1,.12);return true}catch(e){console.warn('som do recap',e);TK.ac=null;return false}}
const pronta=(k,c)=>{let b=TK.buf.get(k);if(!b){const o=cena(c);b=TK.ac.createBuffer(2,o.l.length,SR);b.getChannelData(0).set(o.l);b.getChannelData(1).set(o.r);TK.buf.set(k,b);for(const q of TK.buf.keys())if(TK.buf.size>4&&q!==k)TK.buf.delete(q)}return b};
const solta=(k,c,em,desde=0)=>{const s=TK.ac.createBufferSource(),g=TK.ac.createGain();s.buffer=pronta(k,c);s.connect(g);g.connect(TK.vol);s.start(em,desde);return {s,g,k,em:em-desde}};
const cala=(x,ja)=>{if(!x)return;try{if(ja)x.s.stop();else{rampa(x.g.gain,0,.07);x.s.stop(TK.ac.currentTime+.12)}}catch(e){}};
/* toca a tela k. emenda: a anterior acabou sozinha, então esta já está marcada. desde: começa no meio (quando o som só liberou agora) */
function vai(k,c,emenda,desde=0){if(!TK.ac||TK.quieto)return;try{if(emenda&&TK.prox&&TK.prox.k===k){TK.cur=TK.prox;TK.prox=null;return}cala(TK.prox,true);TK.prox=null;cala(TK.cur);TK.cur=solta(k,c,TK.ac.currentTime+.02,desde)}catch(e){console.warn('som do recap',e)}}
/* deixa a próxima pronta e marcada pro fim exato desta */
function prepara(k,c,dur){if(!TK.ac||TK.quieto||!TK.cur||TK.ac.state!=='running')return;try{if(TK.prox&&TK.prox.k===k)return;cala(TK.prox,true);const em=TK.cur.em+dur;pronta(k,c);if(em<TK.ac.currentTime+.01){TK.prox=null;return}TK.prox=solta(k,c,em)}catch(e){console.warn('som do recap',e)}}
/* em que segundo da tela o ouvido está (null: sem som andando, a imagem segue sozinha) */
function relogio(){const a=TK.ac;if(!a||TK.quieto||!TK.cur||a.state!=='running')return null;return a.currentTime-TK.cur.em-Math.min(.25,a.outputLatency||a.baseLatency||0)}
function segura(v){const a=TK.ac;if(!a||TK.quieto)return;if(v){rampa(TK.vol.gain,0,.04);clearTimeout(TK.tm);TK.tm=setTimeout(()=>{if(a.state==='running')a.suspend().catch(()=>{})},60)}else{clearTimeout(TK.tm);const r=a.resume();if(r&&r.catch)r.catch(()=>{});rampa(TK.vol.gain,TK.mudo?0:1,.08)}}
function mudo(v){TK.mudo=v;try{localStorage.setItem(LEMBRA,v?'0':'1')}catch(e){}if(!v)jeito('playback');if(TK.ac){if(!v&&TK.ac.state!=='running'&&!TK.quieto){const r=TK.ac.resume();if(r&&r.catch)r.catch(()=>{})}rampa(TK.vol.gain,v?0:1,.08)}}
function fecha(){const a=TK.ac;if(!a)return;TK.quieto=true;clearTimeout(TK.tm);try{rampa(TK.vol.gain,0,.22)}catch(e){}const c=TK.cur,p=TK.prox;TK.cur=TK.prox=null;setTimeout(()=>{if(!TK.quieto)return;cala(c,true);cala(p,true);TK.buf.clear();jeito('auto');if(a.state==='running')a.suspend().catch(()=>{})},280)}

window.RSOM={SR,COMP,Q,X,notas,cena,filme,EV,GUARDA,app:{abre,vai,prepara,relogio,segura,mudo,fecha,TK,ehMudo:()=>TK.mudo,anda:()=>!!(TK.ac&&TK.ac.state==='running'&&!TK.quieto)}};
})();
