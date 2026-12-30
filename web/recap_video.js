/* ================= DESATOU · o vídeo do recap do ano, feito no celular da pessoa =================
   No fim do recap (ou em Recaps) a pessoa toca em Compartilhar e o próprio celular faz o filme: a mesma história, na primeira pessoa, em até
   um minuto (cabe num story só), com a música feita com os doze meses dela. O vídeo não passa pelo servidor e não custa nada, tenha o app
   uma pessoa ou um milhão.

   Como: cada tela é montada fora da vista, com o mesmo estilo do app. Cada pedaço vira uma figura, e a cada quadro o app pergunta pro
   navegador onde aquele pedaço estaria naquele instante e desenha num canvas, junto com o fio (o motor é o do web/recap_ano.js). Os quadros
   vão pro gravador do aparelho (WebCodecs), o som sai do web/recap_som.js, vira AAC no web/som_aac.js, e os dois entram num mp4 montado aqui.

   O que nunca vai no vídeo: nome, banco, nome de dívida, de sonho ou de assinatura, e o gasto que a pessoa marcou como cuidado. Valor em
   dinheiro só se ela ligar. Saúde, dívida, juros e Pix pra pessoa também ficam de fora, mesmo sem valor: isso é dela.
   O fim segue a assinatura da marca: a frase sozinha, corte seco, e só o logo. */
(function(){const V=window.VIO,A=window.RANO,SOM=window.RSOM,AAC=window.SOMAAC,ST=window.STORY;if(!V||!A||!SOM||!AAC||!ST||!ST.video)return;
const {VI,hap,calm,MESL,E_OUT}=V,{F,N,C,cor,bez,mono,novoFio,comeca,troca,desenha,luzNota,entra,escreve,letras,cara,cabe,pl,CINZA}=A.pecas,R=window.RECAP,lim=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),liso=(a,b,x)=>{const t=lim((x-a)/(b-a));return t*t*(3-2*t)};
const FPS=30,LW=390,LH=390*16/9,TOPO=84,SAIU=ST.video.SAIU,reais=v=>'R$\u00a0'+Math.round(Math.abs(+v||0)).toLocaleString('pt-BR');

/* ---------- as telas do vídeo ----------
   Dois compassos cada (4,8 s), pouca palavra. Tela sem dado não entra. Cabem doze em um minuto */
const em=(x,y,w,s='')=>`style="left:calc(var(--x)*${x});top:calc(var(--y)*${y} + var(--y0));width:calc(var(--x)*${w});${s}"`,bl=(...l)=>`<div class="ra-bl">${l.join('')}</div>`,tit=(t,e=120)=>`<h2 class="ra-t" data-e="${e}">${t}</h2>`,fr=(t,e=300)=>`<p class="ra-p" data-e="${e}">${t}</p>`,ki=t=>`<p class="ra-k" data-e="120">${t}</p>`,num=v=>`<span class="ra-n" data-v="${+v||0}">${Math.round(v).toLocaleString('pt-BR')}</span>`;
const PODE=/^(comida|assin|transporte|lazer|casa|compras|educacao)$/,VISTO=/^(comida|transporte|lazer|compras)$/;
function cenas(d,g,val){const {x:X,y:Y,k,W}=g,L=[],c=d.c,ay=d.y,add=(id,html,formas,mais={})=>L.push({id,comp:2,s:4.8,html,formas,...mais,som:{y:ay,nt:d.nt,...mais.som}});
 /* o primeiro quadro é a capa do vídeo em muito lugar: já começa com o nó na tela e o que é */
 add('abre',`<p class="ra-k" ${em(24,508,342)}>Meu ano em dinheiro</p><h2 class="ra-mega" ${em(20,522,350)} data-e="letras:90:150">${letras(ay)}</h2><p class="ra-p" ${em(24,672,330)} data-e="900">Entrando, saindo e dando nó.</p>`,
  [[0,F.no(g,W/2,Y(318),34*k,27*k,{entra:.62,solta:2.4}),0],[2.1,F.caminho(bez([-40,Y(250),X(90),Y(150),X(150),Y(420),X(230),Y(330),X(300),Y(250),X(330),Y(380),W+40,Y(300)]),24*k,{boia:5*k}),.95]]);
 if(d.caro&&d.leve&&d.meses.length>=3&&d.caro!==d.leve){const ms=d.meses,mx=Math.max(...ms.map(m=>m.v)),mi=Math.min(...ms.filter(m=>m.ok).map(m=>m.v))*.86,px=m=>30+(+m.slice(5,7)-1)*30,py=v=>572-lim((v-mi)/(mx-mi||1))*196,pt=ms.map(m=>[X(px(m.m)),Y(py(Math.max(mi,m.v)))]),a=pt[0],b=pt[pt.length-1],nC=R.nomeMes(d.caro.m),i=m=>+m.m.slice(5,7)-1,nota=m=>600+i(m)*150;
  const tag=(m,cl)=>`<span class="ra-tag ${cl}" style="left:calc(var(--x)*${lim(px(m.m),76,314)});top:calc(var(--y)*${py(m.v)+(cl==='c'?-54:26)} + var(--y0))" data-e="salta:${nota(m)+40}">${val?reais(m.v):cl==='c'?'o mais caro':'o mais leve'}</span><i class="ra-bola" style="left:calc(var(--x)*${px(m.m)});top:calc(var(--y)*${py(m.v)} + var(--y0))" data-e="salta:${nota(m)-60}"></i>`;
  add('meses',`${bl(tit(`${nC} pesou.`),fr('Cada mês é uma nota. Essa música é o meu ano.'))}${tag(d.caro,'c')}${tag(d.leve,'m')}<div class="ra-eixo" style="transform:translateY(calc(var(--y)*-34))">${MESL.map((m,j)=>`<span class="${m===nC?'on':''}" style="left:calc(var(--x)*${30+j*30})"${d.v12[j]?` data-e="nota:${600+j*150}"`:''}>${m[0]}</span>`).join('')}</div>`,
   [[0,F.caminho(mono([[-30,a[1]+Y(18)],...pt,[W+30,b[1]+Y(12)]]),15*k),1]],{brilho:[.6,j=>X(30+j*30)],som:{caro:i(d.caro),leve:i(d.leve)}})}
 {const l=d.c.gr.filter(q=>PODE.test(q.k)).slice(0,4);if(l.length>=3){const mx=l[0].v,n=l.length,y0=340,vao=n===4?92:106,seg=[0,.3,.54,.8],por=Math.round(l[0].v/Math.max(1,c.sai)*10);
  add('fatias',`${bl(tit(`${R.GRUPO[l[0].k].n} ${/^(assin|casa|compras)$/.test(l[0].k)?'levaram':'levou'} mais.`))}${l.map((q,i)=>`<div class="ra-fat" ${em(24,y0+i*vao-46,342)} data-e="${560+i*150}"><span>${R.GRUPO[q.k].n}</span>${val?`<b>${reais(q.v)}</b>`:''}</div>`).join('')}${por>=1?`<p class="ra-p b" ${em(24,y0+n*vao-24,342)} data-e="1800">De cada R$ 10 que saíram, R$ ${por} ${por>1?'foram':'foi'} nisso.</p>`:''}`,
   [[0,F.pecas(l.map((q,i)=>{const w=Math.max(30,q.v/mx*318);return [X(36),Y(y0+i*vao),X(36)+X(w),Y(y0+i*vao),24*k,seg[i],Math.min(1,seg[i]+.2)]})),1]],{som:{n}})}}
 {const p=d.lug.find(z=>VISTO.test(z.g)&&z.q>=6);if(p){const q=Math.min(N,p.q),col=(()=>{let c=8;while(Math.ceil(q/c)*342/c>300)c++;return c})(),ps=342/col,lp=Array.from({length:q},(_,i)=>[X(24+ps*(i%col+.5)),Y(360+ps*(Math.floor(i/col)+.5)),Math.min(X(ps),Y(ps))*.7,cor(i/q),1]);
  add('lugar',bl(ki('Ninguém me viu mais que'),`<h2 class="ra-num cabe" data-e="letras:300">${letras(p.n)}</h2>`,`<p class="ra-t s" style="margin-top:calc(var(--k)*10)" data-e="1140">${p.q} vezes no ano.</p>`),[[0,F.pontos(lp),1]],{som:{q:p.q,top:0}})}}
 if(d.sub>=60&&d.subs.length>=2){const s=d.subs.slice(-9),n=s.length,tot=s.reduce((a,z)=>a+z.v,0),x0=20,dx=350/n,y0=560,H0=280,pts=[];let ac=0;const deg=s.map(z=>{const a=ac;ac+=z.v;return [a/tot,ac/tot]});for(let q=0;q<=600;q++){const x=-30+450*q/600;let y=y0;deg.forEach((e,i)=>{y-=(e[1]-e[0])*H0*liso(-.44,.44,(x-(x0+dx*(i+.5)))/dx)});pts.push([X(x),Y(y)])}
  add('escada',`${bl(tit('De pouquinho em pouquinho…'))}<h2 class="ra-num g" ${em(24,590,342)} data-e="carimbo:1710">${val?reais(d.sub):d.subs.length}</h2><p class="ra-t s" ${em(24,684,342)} data-e="2100">${val?`em ${pl(d.subs.length,'assinatura','assinaturas')}.`:'assinaturas no ano.'}</p>`,[[0,F.caminho(pts,19*k),1.1]],{som:{n}})}
 {const s=d.sem.slice(1).concat(d.sem[0]),mx=Math.max(...s.map(z=>z.v)),a=s.slice().sort((p,q)=>q.v-p.v)[0];if(mx>=5&&d.n>=45)
  add('semana',`${bl(tit(`${a.n[0].toUpperCase()+a.n.slice(1)} é o meu dia.`),fr(val?`${a.w===0||a.w===6?'Todo '+a.n:'Toda '+a.n} saem uns ${reais(a.v)}.`:'É quando a carteira abre.',600))}<div class="ra-dias">${s.map((z,i)=>`<span class="${z===a?'on':''}" style="left:calc(var(--x)*${48+i*49})">${z.n[0].toUpperCase()}</span>`).join('')}</div>`,
   [[0,F.pecas(s.map((z,i)=>{const h=Math.max(16,z.v/mx*300);return [X(48+i*49),Y(620),X(48+i*49),Y(620)-Y(h),27*k,z===a?.3:CINZA,z===a?.78:CINZA]})),1]],{som:{dias:s.map(z=>z.v/mx)}})}
 if(d.n>=60&&d.zeros.length>=3){const z=new Set(d.zeros.map(x=>x.d)),v=new Set(d.dd.map(x=>x.d)),lp=[];for(let m=0;m<12;m++)for(let q=1;q<=new Date(+ay,m+1,0).getDate();q++){const iso=`${ay}-${pad(m+1)}-${pad(q)}`,on=z.has(iso);lp.push([X(50+(q-.5)*10.35),Y(372+m*26.5),(on?8.6:v.has(iso)?5:3.2)*k,on?cor((m*31+q)/372):[92,86,108],on?1:v.has(iso)?.75:.35])}
  add('zero',`<h2 class="ra-mega m" ${em(20,96,350)} data-e="300">${num(d.zeros.length)}</h2><p class="ra-t s" ${em(24,232,342)} data-e="600">dias sem gastar nada.</p>${d.seq.n>=3?`<p class="ra-p" ${em(24,278,342)} data-e="1200">${d.seq.n} deles seguidos, em ${R.nomeMes(d.seq.ate.slice(0,7)).toLowerCase()}.</p>`:''}<div class="ra-mm">${MESL.map((m,i)=>`<span style="top:calc(var(--y)*${372+i*26.5} + var(--y0))">${m[0]}</span>`).join('')}</div>`,[[0,F.pontos(lp),1.1]])}
 if(d.quit.length||d.pago>=20){const q=d.quit.length,n=lim(q,1,4),lx=j=>n>1?74+242*j/(n-1):195;add('nos',`${bl(tit(q?`Desatei ${pl(q,'nó','nós')}.`:'Puxei o fio.'),q?'':fr('Cada parcela paga afrouxa o nó um pouco mais.',600))}${val||q?`<h2 class="ra-num g" ${em(24,570,342)} data-e="carimbo:${1110+n*600}">${val?reais(d.pago||d.quit.reduce((a,x)=>a+(+x.total||0),0)):'−'+q}</h2><p class="ra-t s" ${em(24,664,342)} data-e="${1500+n*600}">${val?'pagos em dívida.':q===1?'dívida na minha vida.':'dívidas na minha vida.'}</p>`:''}`,
   [[0,F.lacos(g,Y(468),(n>3?40:n>2?47:60)*k,(n>3?21:25)*k,Array.from({length:n},(_,j)=>X(lx(j))),q?0:.55),1]],{som:{n,puxa:!q,quieto:!val&&!q}})}
 {const v=d.tem||d.guardou;if(v>=50)add('futuro',bl(ki('A conta do meu futuro'),val?`<h2 class="ra-num g" data-e="300">${reais(v)}</h2>`:tit('Tá enchendo.',300),fr('De pouquinho em pouquinho também dá.',1800)),[[0,F.mare(g,Y(800),Y(330),17*k),.85]],{som:{tem:true}})}
 if(d.trof.length){const o='lopb',l=d.trof.slice().sort((a,b)=>o.indexOf(a.t)-o.indexOf(b.t)),tr=l.slice(0,3);add('trofeus',`<h2 class="ra-mega" ${em(20,96,350)} data-e="300" data-d=".8">${num(l.length)}</h2><p class="ra-t s" ${em(24,232,342)} data-e="450">${l.length===1?'troféu':'troféus'} no ano.</p><div class="ra-tr n${tr.length}">${tr.map((x,i)=>`<img src="/marca/trofeus/d-${({b:'bronze',p:'prata',o:'ouro',l:'platina'})[x.t]||'platina'}.webp" alt="" data-e="cai:${940+i*300}">`).join('')}</div>`,
   [[0,F.caminho(bez([-40,Y(604),X(80),Y(652),X(300),Y(654),W+40,Y(608)]),20*k),.95]],{som:{n:tr.length}})}
 {const t=d.tipo;add('tipo',`${bl(ki(`Se o meu ${ay} tivesse um nome, seria`),`<h2 class="ra-num cabe" data-e="letras:600">${letras(t.n)}</h2>`)}<img class="ra-dd" src="/dito/m/${cara(t.k)}.webp" alt="" data-e="salta:1130"><p class="ra-p c" ${em(34,664,322)} data-e="1800">${esc(t.v||t.t)}</p>`,
   [[0,F.caminho(bez([X(26),Y(262),X(110),Y(236),X(190),Y(262),X(262),Y(247),X(300),Y(240),X(338),Y(243),X(364),Y(252)]),12*k,{boia:3*k}),.9]])}
 /* passou de um minuto? Sai o que conta menos */
 for(const id of ['trofeus','futuro','fatias','escada'])if(L.length>11){const i=L.findIndex(z=>z.id===id);if(i>0)L.splice(i,1)}
 add('frase',`<h2 class="ra-t rv-fr" ${em(0,330,390)} data-e="carimbo:0">${d.ate?'Até aqui':ay},<br>desatado.</h2>`,[[0,F.caminho([[W+60,Y(420)],[W+330,Y(380)]],12*k),.42],[2.4,F.caminho([[-40,Y(LH/2)],[W+40,Y(LH/2)]].map(p=>[p[0],LH*.5026]),23.4),0],[2.42,F.marca(190.7,339.6,1.71,0),.4]],{corte:2.4});return L}

/* ---------- a assinatura, em cima de 1080 por 1920. t: segundos depois do corte ----------
   O fio se enrola num "d" grande no meio (é o próprio motor do fio), vira o símbolo, abre espaço, e o nome sai de trás dele */
const TOU=.6;function assina(x,t,im){const p=(a,d)=>lim((t-a)/d),u=p(TOU-.02,.62),a=u>=1?1:1-Math.exp(-7.5*u)*Math.cos(8.2*u),n=1-Math.pow(1-p(TOU,.55),4),s=1.9-.9*a,op=p(TOU-.10,.09),z=1+.012*p(TOU,1.4)+.02*(t>=TOU?Math.exp(-(t-TOU)*9):0),w=250*s,cx=165+375*(1-a),cy=965-5*(1-a);if(op<=0)return;
 x.save();x.translate(540,960);x.scale(z,z);x.translate(-540,-960);if(t>=TOU){x.save();x.beginPath();x.rect(cx-w/2+w*.80,700,1080,520);x.clip();x.drawImage(im.nome,305.7-300*(1-n),893.6,714,142.7);x.restore()}
 const b=im.apoio,y=b.getContext('2d'),r=p(.9,1);y.setTransform(1,0,0,1,0,0);y.clearRect(0,0,500,500);y.globalCompositeOperation='source-over';y.drawImage(im.simb,0,0,500,500);if(r>0&&r<1){const q=-160+820*r,gr=y.createLinearGradient(q-70,0,q+70,40);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.5,'rgba(255,255,255,.5)');gr.addColorStop(1,'rgba(255,255,255,0)');y.globalCompositeOperation='source-atop';y.fillStyle=gr;y.fillRect(0,0,500,500)}
 x.globalAlpha=op;x.imageSmoothingQuality='high';x.drawImage(b,cx-w/2,cy-w/2,w,w);x.restore()}

/* ---------- de tela pra figura ----------
   Cada tela existe duas vezes fora da vista: a parada, de onde saem as figuras, e a viva, com as animações, que só diz onde cada pedaço está */
const RG=document.createRange(),cx2=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(w));c.height=Math.max(1,Math.ceil(h));return c};
function texto(n,c,x,ox,oy){const s=n.data;if(!s.trim())return;x.font=`${c.fontWeight} ${c.fontSize} ${c.fontFamily}`;x.fillStyle=c.color;x.textBaseline='alphabetic';x.textAlign='left';const fs=parseFloat(c.fontSize),ls=parseFloat(c.letterSpacing)||0,m=x.measureText('Hg'),as=m.fontBoundingBoxAscent||fs*.95,ds=m.fontBoundingBoxDescent||fs*.24;let i=0;
 /* letra por letra, no lugar exato em que o navegador pôs: aperto, par e quebra de linha saem iguais aos do app */
 for(const ch of s){const a=i;i+=ch.length;if(/\s/.test(ch))continue;RG.setStart(n,a);RG.setEnd(n,i);const q=RG.getClientRects()[0];if(!q||!q.width)continue;const f=q.width-ls-x.measureText(ch).width;x.fillText(ch,q.left-ox+(Math.abs(f)>fs*.035?f/2:0),q.top-oy+(q.height-as-ds)/2+as)}}
const cano=(x,l,t,w,h,r)=>{r=Math.min(r,w/2,h/2);x.beginPath();x.moveTo(l+r,t);x.arcTo(l+w,t,l+w,t+h,r);x.arcTo(l+w,t+h,l,t+h,r);x.arcTo(l,t+h,l,t,r);x.arcTo(l,t,l+w,t,r);x.closePath()};
function risca(e,x,ox,oy){if(e.classList.contains('vh'))return;const c=getComputedStyle(e);if(c.display==='none')return;const r=e.getBoundingClientRect(),l=r.left-ox,t=r.top-oy,ra=/%/.test(c.borderTopLeftRadius)?r.width*parseFloat(c.borderTopLeftRadius)/100:parseFloat(c.borderTopLeftRadius)||0;
 if(e.tagName==='IMG'){const nw=e.naturalWidth,nh=e.naturalHeight;if(!nw)return;const k=Math.min(r.width/nw,r.height/nh),p=(c.objectPosition||'50% 50%').split(' ').map(v=>parseFloat(v)/100);x.imageSmoothingQuality='high';x.drawImage(e,l+(r.width-nw*k)*p[0],t+(r.height-nh*k)*p[1],nw*k,nh*k);return}
 const an=/(rgba?\([^)]+\)) 0px 0px 0px ([\d.]+)px(?! inset)/.exec(c.boxShadow||'');if(an){const q=+an[2];x.fillStyle=an[1];cano(x,l-q,t-q,r.width+2*q,r.height+2*q,ra+q);x.fill()}
 if(c.backgroundColor&&!/^(transparent|rgba\(.*, ?0\))$/.test(c.backgroundColor)){x.fillStyle=c.backgroundColor;cano(x,l,t,r.width,r.height,ra);x.fill()}
 for(const n of e.childNodes)if(n.nodeType===3)texto(n,c,x,ox,oy);else if(n.nodeType===1)risca(n,x,ox,oy)}
const mat=t=>!t||t==='none'?[1,0,0,1,0,0]:/^matrix\(/.test(t)?t.slice(7,-1).split(',').map(Number):(m=>[m.a,m.b,m.c,m.d,m.e,m.f])(new DOMMatrix(t));
/* os pedaços de uma tela: o que entra sozinho, cada letra das palavras que sobem letra por letra, e o que já está lá */
const pedacos=s=>{const l=[];for(const e of s.querySelectorAll('[data-e]')){if(e.querySelector('.ra-lt'))l.push(...e.querySelectorAll('.ra-lt i'));else l.push(e)}for(const e of s.children)if(!e.matches('[data-e]')&&!e.querySelector('[data-e]'))l.push(e);return l};
function figura(u,E,casa){const e=u.p,r=e.getBoundingClientRect(),pd=14,m=u.m0||(u.m0=mat(getComputedStyle(e).transform)),W=(r.width+2*pd)*E,H=(r.height+2*pd)*E;if(!u.cv)u.cv=cx2(W,H);else{u.cv.width=Math.ceil(W);u.cv.height=Math.ceil(H)}const x=u.cv.getContext('2d');x.setTransform(E,0,0,E,0,0);risca(e,x,r.left-pd,r.top-pd);
 u.x=r.left-casa.left-pd-m[4];u.y=r.top-casa.top-pd-m[5];u.w=u.cv.width/E;u.h=u.cv.height/E;u.ox=r.left-casa.left+r.width/2-m[4];u.oy=r.top-casa.top+r.height/2-m[5]}
async function tela(cena,g,palco,E){const faz=()=>{const s=document.createElement('section');s.className='ra-c on';s.dataset.id=cena.id;s.innerHTML=cena.html;palco.appendChild(s);s.querySelectorAll('.cabe').forEach(cabe);return s},p=faz(),v=faz();
 await Promise.all([...p.querySelectorAll('img')].map(i=>i.complete&&i.naturalWidth?0:i.decode().catch(()=>{})));
 /* a parada não anima: nem a boia do Dito */
 for(const a of p.getAnimations?p.getAnimations({subtree:true}):[])a.cancel();
 const casa=palco.getBoundingClientRect(),lp=pedacos(p),lv=pedacos(v),us=lp.map((e,i)=>{const u={p:e,v:lv[i]};if(e.parentElement.parentElement&&e.parentElement.parentElement.classList.contains('ra-lt')){const r=e.parentElement.getBoundingClientRect();u.clip=[r.left-casa.left-3,r.top-casa.top-1,r.width+6,r.height]}figura(u,E,casa);return u});
 const cont=[],cp=[];entra(p,true,g,cp);entra(v,false,g,cont);const an=v.getAnimations({subtree:true});for(const a of an)a.pause();
 cont.forEach((c,i)=>{const e=cp[i].e;c.e=e;c.u=us.find(u=>u.p.contains(e));c.w=null});
 return {cena,p,v,us,an,cont,casa,fim(){for(const a of an)a.cancel();p.remove();v.remove();for(const u of us)u.cv.width=u.cv.height=1}}}
/* desenha a tela no segundo t, andada dx pro lado */
function poeTela(x,T,t,E,dx=0,al=1){for(const a of T.an)try{a.currentTime=t*1000}catch(e){}for(const c of T.cont)if((t<=c.a+c.d+.05||c.w===null)&&escreve(c,t)&&c.u)figura(c.u,E,T.casa);
 for(const u of T.us){const s=getComputedStyle(u.v),op=+s.opacity*al;if(!(op>.004))continue;const m=mat(s.transform),so=m[0]===1&&m[3]===1&&!m[1]&&!m[2];if(u.cor===undefined)u.cor=s.color;
  x.save();x.globalAlpha=op;if(dx)x.translate(dx,0);if(u.clip){x.beginPath();x.rect(...u.clip);x.clip()}if(!so){x.translate(u.ox,u.oy);x.transform(...m);x.translate(-u.ox,-u.oy);x.drawImage(u.cv,u.x,u.y,u.w,u.h)}else x.drawImage(u.cv,u.x+m[4],u.y+m[5],u.w,u.h);
  /* a letra do mês que está tocando fica branca */
  if(s.color!==u.cor&&u.v.dataset.e&&u.v.dataset.e.startsWith('nota')){const q=/(\d+), (\d+), (\d+)/.exec(s.color);if(q){x.globalAlpha=lim((+q[1]-132)/123)*op;x.filter='none';x.drawImage(clara(u),u.x+m[4],u.y+m[5],u.w,u.h)}}x.restore()}}
const clara=u=>{if(!u.bc){u.bc=cx2(u.cv.width,u.cv.height);const y=u.bc.getContext('2d');y.drawImage(u.cv,0,0);y.globalCompositeOperation='source-in';y.fillStyle='#fff';y.fillRect(0,0,u.bc.width,u.bc.height)}return u.bc};

/* ---------- o mp4: imagem e som, o índice na frente ---------- */
const juntaB=xs=>{let n=0;for(const x of xs)n+=x.length;const r=new Uint8Array(n);n=0;for(const x of xs){r.set(x,n);n+=x.length}return r},u32=(...l)=>{const r=new Uint8Array(l.length*4),d=new DataView(r.buffer);l.forEach((n,i)=>d.setUint32(i*4,n));return r},u16=(...l)=>{const r=new Uint8Array(l.length*2),d=new DataView(r.buffer);l.forEach((n,i)=>d.setUint16(i*2,n));return r},asc=s=>Uint8Array.from(s,c=>c.charCodeAt(0)),cx=(t,...p)=>{const b=juntaB(p);return juntaB([u32(b.length+8),asc(t),b])};
const MAT=u32(65536,0,0,0,65536,0,0,0,0x40000000),CP={bt709:1,bt470bg:5,smpte170m:6},CT={bt709:1,smpte170m:6,'iec61966-2-1':13},CM={rgb:0,bt709:1,bt470bg:5,smpte170m:6};
/* q: quadros {d,k}. som: {quadros,asc,atraso,n} */
function mp4(q,desc,cr,w,h,som){const TS=90000,DQ=TS/FPS,na=som.quadros.length,dv=q.length*DQ,da=na*1024,ms=Math.round(q.length/FPS*1000),dA=Math.min(ms,Math.round(som.n/48)),hd=(t,n)=>cx('hdlr',u32(0,0),asc(t),u32(0,0,0),asc(n+'\0')),dinf=cx('dinf',cx('dref',u32(0,1),cx('url ',u32(1)))),tk=(id,vol,W,H,d)=>cx('tkhd',u32(7,0,0,id,0,d,0,0),u16(0,0,vol,0),MAT,u32(W*65536,H*65536)),md=(ts,d)=>cx('mdhd',u32(0,0,0,ts,d),u16(0x55c4,0));
 const blV=15,blA=Math.round(blV/FPS*48000/1024),bv=[],ba=[];for(let i=0;i<q.length;i+=blV)bv.push(q.slice(i,i+blV));const nb=bv.length;for(let i=0;i<nb;i++)ba.push(som.quadros.slice(i*blA,i===nb-1?na:(i+1)*blA)); // meio segundo de imagem, meio de som
 const ex=[cx('avcC',desc)];if(cr&&CP[cr.primaries]!=null&&CT[cr.transfer]!=null&&CM[cr.matrix]!=null)ex.push(cx('colr',asc('nclx'),u16(CP[cr.primaries],CT[cr.transfer],CM[cr.matrix]),new Uint8Array([cr.fullRange?128:0])));
 const avc1=cx('avc1',u32(0),u16(0,1),u32(0,0,0,0),u16(w,h),u32(0x480000,0x480000,0),u16(1),new Uint8Array(32),u16(24,0xffff),...ex),med=Math.round(som.quadros.reduce((a,x)=>a+x.length,0)*8/(da/48000)),dsi=new Uint8Array([5,som.asc.length,...som.asc]),dcd=juntaB([new Uint8Array([4,13+dsi.length,0x40,0x15,0,24,0]),u32(Math.max(med*2,256000),med),dsi]),esd=juntaB([new Uint8Array([3,3+dcd.length+3,0,2,0]),dcd,new Uint8Array([6,1,2])]),mp4a=cx('mp4a',u32(0),u16(0,1),u32(0,0),u16(2,16,0,0),u32(48000*65536>>>0),cx('esds',u32(0),esd));
 const stsc=b=>{const l=[];b.forEach((x,i)=>{if(!i||x.length!==b[i-1].length)l.push([i+1,x.length,1])});return cx('stsc',u32(0,l.length,...l.flat()))},ks=q.map((x,i)=>x.k?i+1:0).filter(Boolean),ftyp=cx('ftyp',asc('isom'),u32(512),asc('isomiso2avc1mp41'));
 const moov=(ov,oa)=>cx('moov',cx('mvhd',u32(0,0,0,1000,ms,65536),u16(256,0),u32(0,0),MAT,u32(0,0,0,0,0,0,3)),
  cx('trak',tk(1,0,w,h,ms),cx('mdia',md(TS,dv),hd('vide','VideoHandler'),cx('minf',cx('vmhd',u32(1,0,0)),dinf,cx('stbl',cx('stsd',u32(0,1),avc1),cx('stts',u32(0,1,q.length,DQ)),cx('stss',u32(0,ks.length,...ks)),stsc(bv),cx('stsz',u32(0,0,q.length,...q.map(x=>x.d.length))),cx('stco',u32(0,nb,...ov)))))),
  cx('trak',tk(2,256,0,0,dA),cx('edts',cx('elst',u32(0,1,dA,som.atraso,65536))),cx('mdia',md(48000,da),hd('soun','SoundHandler'),cx('minf',cx('smhd',u32(0,0)),dinf,cx('stbl',cx('stsd',u32(0,1),mp4a),cx('stts',u32(0,1,na,1024)),stsc(ba),cx('stsz',u32(0,0,na,...som.quadros.map(x=>x.length))),cx('stco',u32(0,nb,...oa)))))));
 const z=Array(nb).fill(0),base=ftyp.length+moov(z,z).length+8,ov=[],oa=[],dados=[];let o=base;for(let i=0;i<nb;i++){ov.push(o);for(const x of bv[i]){dados.push(x.d);o+=x.d.length}oa.push(o);for(const x of ba[i]){dados.push(x);o+=x.length}}
 return [ftyp,moov(ov,oa),u32(o-base+8),asc('mdat'),...dados]}

/* ---------- fazer ---------- */
const espera=ms=>new Promise(r=>setTimeout(r,ms));let LOGO=null;const logo=()=>LOGO||(LOGO=Promise.all([ST.video.img('/marca/simbolo.webp'),ST.video.img('/marca/nome.svg')]).then(([simb,nome])=>({simb,nome,apoio:cx2(500,500)})).catch(e=>{LOGO=null;throw e}));
const pagina=()=>{const e=(LH-TOPO)/743,y0=TOPO-101*e,k=Math.min(1,e);return {W:LW,H:LH,k,dpr:1,x:v=>v,y:v=>v*e+y0,e,y0}};
function oPalco(g){const r=document.createElement('div');r.className='ra ra-fora';r.setAttribute('aria-hidden','true');r.innerHTML='<div class="ra-pal"><div class="ra-cs"></div></div>';const p=r.firstChild;for(const [k,v] of [['--x','1px'],['--y',g.e+'px'],['--y0',g.y0+'px'],['--k',g.k.toFixed(4)+'px']])p.style.setProperty(k,v);document.body.appendChild(r);return r}
async function grava(D,cfg,modo,o){const {val,pr,segue,ve}=o,[,w,h]=cfg,E=w/LW,g=pagina(),cs=cenas(D,g,val),n=Math.round(cs.length*4.8*FPS),im=await logo(),fora=oPalco(g),palco=fora.querySelector('.ra-cs'),cv=cx2(w,h),x=cv.getContext('2d',modo==='pontos'?{alpha:false,willReadFrequently:true}:{alpha:false}),fio=novoFio(),q=[];let desc=null,cr=null,erro=null,ordem=true,ult=-1,acorda=()=>{},T=null,ant=null,enc=null;
 const pausa=()=>new Promise(r=>{const t=setTimeout(r,60);acorda=()=>{clearTimeout(t);r()}}),olha=()=>{if(erro)throw erro;if(!segue())throw SAIU};
 try{if(document.fonts&&document.fonts.ready)await document.fonts.ready;
  const som=await AAC.grava(...(f=>[f.l.subarray(0,Math.min(f.l.length,n*1600)),f.r.subarray(0,Math.min(f.r.length,n*1600))])(SOM.filme(cs.map(c=>({id:c.id,comp:c.comp,d:c.som})))),{segue,pr:p=>pr(p*.06)});if(!som)throw SAIU;olha();
  enc=new VideoEncoder({output:(k,m)=>{const d=new Uint8Array(k.byteLength);k.copyTo(d);const dc=m&&m.decoderConfig;if(dc&&dc.description){const s=dc.description;desc=ArrayBuffer.isView(s)?new Uint8Array(s.buffer,s.byteOffset,s.byteLength).slice():new Uint8Array(s).slice();cr=dc.colorSpace||null}if(k.timestamp<=ult)ordem=false;ult=k.timestamp;q.push({d,k:k.type==='key'});acorda()},error:e=>{erro=e;acorda()}});
  enc.configure({...ST.video.cfgDe(cfg),bitrate:Math.round(cfg[3]*.7)});comeca(fio,g);let ci=-1,ev=[],luzQ=0;
  for(let f=0;f<n;f++){const tt=f/FPS,i=Math.min(cs.length-1,Math.floor(tt/4.8+1e-6)),c=cs[i],t=tt-i*4.8;
   if(i!==ci){ci=i;if(ant)ant.fim();ant=T;T=await tela(c,g,palco,E);ev=c.formas.slice(1).map(z=>z.slice());troca(fio,c.formas[0][1],c.formas[0][2],0)}
   while(ev.length&&t>=ev[0][0]-1e-6){const z=ev.shift();troca(fio,z[1],z[2],t)}fio.tt=tt;
   x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.fillStyle='#09090d';x.fillRect(0,0,w,h);x.setTransform(E,0,0,E,0,0);
   const cortou=c.corte&&t>=c.corte-1e-6,ts=cortou?t-c.corte:0;if(!(cortou&&ts>TOU-.02)){const l=c.brilho?luzNota(fio.P,c.brilho,t):-1;desenha(fio,x,g,t,cortou?-1:l>=0?l:tt/3%1)}
   if(!cortou){const u=lim(t/.54),dx=u<1&&ant?LW*.96*(1-ease(u)):0;if(ant&&u<1)poeTela(x,ant,4.8,E,-LW*.96*ease(u),1-.8*ease(u));else if(ant){ant.fim();ant=null}poeTela(x,T,t,E,dx)}
   else{x.setTransform(w/1080,0,0,w/1080,0,0);assina(x,ts,im);x.setTransform(1,0,0,1,0,0)}
   const op={timestamp:Math.round(f*1e6/FPS),duration:Math.round(1e6/FPS)},s=modo==='pontos'?new VideoFrame(x.getImageData(0,0,w,h).data,{...op,format:'RGBX',codedWidth:w,codedHeight:h}):new VideoFrame(cv,op);enc.encode(s,{keyFrame:f%60===0});s.close();if(f===60)luzQ=ST.video.luz(cv);
   pr(.06+.92*(f+1)/n);if(ve&&f%2===0)ve(cv);let seco=0;while(enc.encodeQueueSize>4){olha();await pausa();if(++seco>400)throw new Error('gravador parou')}if(f%2===1)await espera(0);olha();
   /* tem iPhone que grava preto sem avisar. O quadro 60 tem o ano escrito: abre de volta e compara a luz */
   if(q.length>61&&luzQ>0&&desc){const alvo=luzQ;luzQ=0;let ok=null;for(const m of ['direto','copia','numeros']){const l=await ST.video.gravou(q[60].d,desc,w,h,m);if(l===null)continue;ok=l>=alvo*.45;if(ok)break}if(ok===false)throw Object.assign(new Error('gravou preto'),{preto:true})}}
  await Promise.race([enc.flush(),new Promise((_,z)=>setTimeout(()=>z(new Error('não fechou')),12000))]);olha();if(!ordem||q.length!==n||!desc)throw new Error('ordem');
  return new File(mp4(q,desc,cr,w,h,som),`meu-${D.y}-desatou.mp4`,{type:'video/mp4'})}
 finally{for(const z of [ant,T])if(z)try{z.fim()}catch(e){}fora.remove();try{if(enc&&enc.state!=='closed')enc.close()}catch(e){}cv.width=cv.height=1}}
/* a passagem de uma tela pra outra: a mesma curva do app, cubic-bezier(.76,0,.24,1) */
const ease=u=>{let t=u;for(let i=0;i<7;i++){const a=1-t,x=3*a*a*t*.76+3*a*t*t*.24+t*t*t-u,d=3*a*a*.76+6*a*t*(.24-.76)+3*t*t*(1-.24);if(Math.abs(d)<1e-5)break;t=lim(t-x/d)}return 3*(1-t)*t*t+t*t*t};
let JG=0;const DIZ=[];
async function faz(D,o){const cs=await ST.video.cfgs();if(!cs.length)throw new Error('sem gravador');let ult=null;for(const c of cs)for(;;){if(!o.segue())throw SAIU;try{return await grava(D,c,JG?'pontos':'canvas',o)}catch(e){if(e===SAIU)throw e;ult=e;console.warn('vídeo do recap:',c[0],JG,e&&e.message||e);DIZ.push(`${c[0].slice(5)} ${JG} ${e&&e.message||e}`);if(e.preto&&!JG){JG=1;continue}break}}throw ult||new Error('vídeo')}

window.RVID={faz,cenas,pagina,mp4,tela,poeTela,DIZ,tem:()=>ST.temVideo(),segundos:D=>cenas(D,pagina(),false).length*4.8};
})();
