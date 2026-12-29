/* ================= DESATOU · o voltar do Android =================
   No Android, o voltar do celular (o botão ou o gesto da borda) tem que fechar o que está por cima: a página, a foto, o
   troféu, o vídeo. Antes ele trocava a aba por baixo e a página ficava aberta. Quem avisa é o próprio navegador
   (CloseWatcher, do Chrome): um vigia por camada aberta, e cada voltar fecha só a de cima. Navegador sem isso segue como era.
   Entre as abas, o voltar leva pro Início e, do Início, sai do app.
   No iPhone nada muda: lá quem volta é o gesto que o app já tem. */
(function(){const V=window.VIO;if(!V||!V.droid())return;
const sh=document.getElementById('sheet'),$=id=>document.getElementById(id);
const esc_=()=>document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true})); // toda camada do app já fecha com Esc
const viva=e=>!!e&&!e.hidden&&e.getClientRects().length>0;
/* o que está aberto, de baixo pra cima. Cada item sabe se fechar */
function camadas(){const l=[],ob=$('obBack');
 if(document.body.classList.contains('onb')){if(viva(ob)&&!ob.classList.contains('obh'))l.push(()=>ob.click())} // no primeiro acesso, volta uma pergunta
 else if(sh.classList.contains('on'))for(let i=0;i<=V.P.stack.length;i++)l.push(()=>V.back());
 /* o painel de "Seu perfil" é um <dialog>: o próprio Chrome já põe um vigia nele, e o voltar fecha */
 for(const e of document.querySelectorAll('[role="dialog"][aria-modal="true"]')){if(e===sh||e.id==='ob'||!viva(e)||e.classList.contains('sai'))continue;
  if(e.classList.contains('gw-ov')){const x=e.querySelector('#vgX,#vgX2');if(x)l.push(()=>x.click());continue} // cofre: só quando dá pra deixar pra depois
  l.push(esc_)}
 return l}
if('CloseWatcher' in window){const VG=[];let t=0;
 const acerta=()=>{t=0;const n=camadas().length;while(VG.length>n)VG.pop().destroy();
  while(VG.length<n){let w;try{w=new CloseWatcher()}catch(x){return}VG.push(w);
   w.onclose=()=>{const i=VG.indexOf(w);if(i<0)return;VG.splice(i,1);const l=camadas();if(l.length>VG.length)l[l.length-1]();depois()}}};
 const depois=()=>{if(!t)t=setTimeout(acerta,0)};
 const ob=new MutationObserver(depois);ob.observe(document.body,{childList:true,attributes:true,attributeFilter:['class']});
 for(const e of [sh,$('obBack'),$('sheetBody'),$('ob')])if(e)ob.observe(e,{childList:e.id==='sheetBody',attributes:true,attributeFilter:['class','hidden','style']});
 if(window.GWdev)window.GWdev.aparelho={n:()=>VG.length,camadas:()=>camadas().length,volta:()=>{const w=VG[VG.length-1];if(w)w.requestClose?w.requestClose():w.close();return !!w}}}
/* de uma aba pra outra, sem empilhar: o voltar leva pro Início, não passeia por todas as que a pessoa abriu */
let deCasa=false;
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('.vdock nav a[data-t]');if(!a)return;const de=document.body.dataset.tab,pra=a.dataset.t;if(de===pra)return;
 if(de==='inicio'){deCasa=true;return}
 e.preventDefault();if(pra==='inicio'&&deCasa){deCasa=false;history.back();setTimeout(()=>{if(document.body.dataset.tab!=='inicio')location.replace('#inicio')},80)}else location.replace('#'+pra)},true);
})();
