/* Desatou • movimento do símbolo. Uso sem dependências em navegador ou WebView. */
(function(root){
 'use strict';
 const limit=v=>Math.max(0,Math.min(1,v));
 const unit=(v,a,b)=>limit((v-a)/(b-a));
 
 const slide=(v,a,b)=>{let u=unit(v,a,b);return u*u*u*(10+u*(-15+6*u))};
 const still=83,over=t=>((Math.round(t)%132)+132)%132;
 function draw(c,atlas,frame,x,y,size){
   if(atlas.single){c.drawImage(atlas.single,x,y,size,size);return}
   const i=over(frame), s=atlas.width/12;
   c.drawImage(atlas,(i%12)*s,Math.floor(i/12)*s,s,s,x,y,size,size)
 }
 // Curva de velocidade incorporada nos quadros 3D. O tempo de leitura é uniforme.
 // Trajetória em coordenadas do símbolo. A Home já está atrás desta camada.
 function camera(f,w,h,side) {
   const max=Math.hypot(w,h)/(2*side*.107);
   const zoom=Math.pow(max,slide(f,99,134));
   const off=1-slide(f,96,119);
   const size=side*zoom;
   return {x:w/2-side*.155*off-size*.345,y:h/2+side*.143*off-size*.643,size};
 }
 function opening(c,assets,t,options={}){
   const {units=390}=options;
   const w=c.canvas.width,h=c.canvas.height,k=w/units,f=60*t;
   c.clearRect(0,0,w,h);
   if(f>=132)return;
   const {x,y,size}=camera(f,w,h,112*k);
   const X=v=>x+v*size*.01,Y=v=>y+v*size*.01;
   c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality=f>103?'medium':'high';
   c.fillStyle='#34116C';
   if(f<=103)c.fillRect(0,0,w,h);
   else{
     // Recorte sob o eixo do tubo para ocultar a costura em qualquer resolução.
     c.beginPath();c.rect(0,0,w,h);
     c.moveTo(X(60),Y(51));c.lineTo(X(47),Y(47));c.lineTo(X(43),Y(47.7));
     c.bezierCurveTo(X(41),Y(45.7),X(37),Y(44.7),X(33),Y(44.7));
     c.bezierCurveTo(X(10),Y(44.7),X(8),Y(84.7),X(32),Y(84.7));
     c.bezierCurveTo(X(40),Y(84.7),X(50),Y(78),X(60),Y(68.5));
     c.closePath();c.fill('evenodd');
     if(f<113){c.globalAlpha=1-slide(f,103,113);c.fillRect(0,0,w,h);c.globalAlpha=1}
   }
   if(f<94)draw(c,assets.atlas,Math.min(still,f),x,y,size);
   else if(f<104){
     const n=Math.min(9,Math.max(0,Math.round(f)-94)),a=assets.bend.width/5;
     c.drawImage(assets.bend,(n%5)*a,Math.floor(n/5)*a,a,a,x,y,size,size);
   }else{
     // Recorte da região visível. Nunca alocar uma superfície no tamanho do zoom.
     const l=Math.max(0,x),r=Math.min(w,x+size),top=Math.max(0,y),bot=Math.min(h,y+size),p=assets.gate.width/size;
     c.drawImage(assets.gate,(l-x)*p,(top-y)*p,(r-l)*p,(bot-top)*p,l,top,r-l,bot-top)
   }
   c.restore();
 }
 function paint(c,atlas,frame){
  const size=c.canvas.width;c.clearRect(0,0,size,size);
  c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';draw(c,atlas,frame,0,0,size)
 }
 const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 async function load(atlasURL,bendURL=atlasURL.replace('desatou-quadros.','desatou-curva.'),gateURL=atlasURL.replace('desatou-quadros.','desatou-passagem.')){
  const [atlas,bend,gate]=await Promise.all([atlasURL,bendURL,gateURL].map(async src=>{
    const img=new Image();img.src=src;await img.decode();return img
  }));
  if(atlas.width*11!==atlas.height*12||bend.width*2!==bend.height*5||gate.width!==gate.height)
    throw new Error('Use os três recursos de movimento da versão 4.');
  return {atlas,bend,gate};
 }
 function intro(host,assets,{signal}={}){
  if(reduced()||signal?.aborted)return Promise.resolve();
  const el=document.createElement('canvas');
  el.setAttribute('aria-hidden','true');
  el.style.cssText='position:absolute;inset:0;z-index:100;background:transparent;width:100%;height:100%;pointer-events:none';
  const ratio=Math.min(3,Math.max(2,devicePixelRatio||1));
  let units=host.clientWidth;
  el.width=Math.round(host.clientWidth*ratio);el.height=Math.round(host.clientHeight*ratio);
  const ctx=el.getContext('2d');
  host.append(el);
  return new Promise(resolve=>{
   let raf=0,done=false;
   function end(){
    if(done)return;done=true;cancelAnimationFrame(raf);
    signal?.removeEventListener('abort',end);el.remove();resolve()
   }
   signal?.addEventListener('abort',end,{once:true});
   const start=performance.now();
   function animate(now){
     const t=Math.max(0,(now-start)/1000);
     if(t>=2.2||reduced())return end();
     const w=host.clientWidth,h=host.clientHeight;
     if(!w||!h)return end();
     if(el.width!==Math.round(w*ratio)||el.height!==Math.round(h*ratio)){
       el.width=Math.round(w*ratio);el.height=Math.round(h*ratio);units=w
     }
     opening(ctx,assets,t,{units});
     raf=requestAnimationFrame(animate);
   }
   animate(start);
  })
 }
 // O indicador está fora da parte rolável. O chamador fornece a Promise de sincronização.
 function pull({host,scroll,content,assets,refresh,enabled=()=>true,onError=console.error,threshold=92,inset=()=>0}){
   if(typeof refresh!=='function')throw new TypeError('Passe a função de atualização da Home.');
   const mark=document.createElement('canvas'), sr=document.createElement('span');
   mark.width=mark.height=144;
   mark.className='desatou-pull';mark.setAttribute('aria-hidden','true');
   mark.style.cssText='position:absolute;left:50%;width:40px;height:40px;z-index:6;pointer-events:none;opacity:0;transform-origin:center;will-change:transform,opacity';
   sr.setAttribute('role','status');sr.setAttribute('aria-live','polite');sr.style.cssText='position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);pointer-events:none';
   host.append(mark,sr);
   const c=mark.getContext('2d'), listeners=new AbortController(),before=content.style.translate,overscroll=scroll.style.overscrollBehaviorY;
   scroll.style.overscrollBehaviorY='contain';
   let mode='idle',start=null,raf=0,amount=0,frame=0,epoch=0,suppress=0,request,offset=0;
   const listen=(el,type,fn,passive=true,capture=false)=>el.addEventListener(type,fn,{signal:listeners.signal,passive,capture});
   function readTop(){offset=scroll.offsetTop+inset();mark.style.top=offset+'px'}
   function display(distance,f,opacity=1){
    amount=distance;frame=f;
    content.style.translate=distance?'0px '+distance+'px':before;
    const a=limit(distance/43);
    mark.style.transform='translate(-50%,'+(distance*.5-20)+'px) scale('+(reduced()?1:.70+.30*a)+')';
    mark.style.opacity=String(opacity*a);
    paint(c,assets.atlas,reduced()?still:f);
   }
   function reset(){
    epoch++;cancelAnimationFrame(raf);start=null;mode='idle';
    request?.abort();request=null;
    mark.style.opacity='0';amount=0;content.style.translate=before;
   }
   function animate(ms,run,end){
    const first=performance.now(),id=epoch;
    cancelAnimationFrame(raf);
    function loop(now){
      if(id!==epoch)return;
      if(!enabled())return reset();
      const p=ms>0?unit(now,first,first+ms):1;run(p);
      if(p<1)raf=requestAnimationFrame(loop);else end();
    }
    loop(first)
   }
   function close(success){
    const y=amount,f=frame;mode='settling';
    const follow=success||!!request;
    animate(reduced()?0:success?240:155,p=>{
     const a=slide(p,success ? .19 : 0,1);
     display(y*(1-a),follow?f+14.4*p:f*(1-a),1-a);
    },reset)
   }
   function move(progress){
    const y=72*Math.min(1,progress)+21*(1-Math.exp(-Math.max(0,progress-1)*1.15));
    display(y,42*limit(progress));
   }
   async function sync(){
    mode='refresh';start=null;
    const tick=performance.now(),id=++epoch,y=amount,from=frame;
    request=new AbortController();sr.textContent='Atualizando';
    const run=now=>{
      if(id!==epoch||mode!=='refresh')return;
      if(!enabled())return reset();
      display(y+(62-y)*slide(now-tick,0,210),over(from+(now-tick)*.06));
      if(!reduced())raf=requestAnimationFrame(run);
    };
    run(tick);
    if(id!==epoch)return;
    let success=false;
    try{
     await refresh(request.signal);
     if(id===epoch){success=true;sr.textContent='Atualizado'}
    }catch(error){
     if(id===epoch){sr.textContent='Não foi possível atualizar';onError(error)}
    }finally{
     if(id===epoch){cancelAnimationFrame(raf);request=null;close(success)}
    }
   }
   function begin(x,y,kind){
    if(mode!=='idle'||!enabled()||scroll.scrollTop>0)return;
    start={x,y,kind,scale:scroll.getBoundingClientRect().height/scroll.offsetHeight};readTop()
   }
   function drag(e,x,y,kind){
    if(!start||start.kind!==kind)return;
    const dy=(y-start.y)/start.scale,dx=x-start.x;
    if(mode==='idle'){
     if(scroll.scrollTop>0||dy<-1||Math.abs(dx)>Math.max(6,dy)){start=null;return}
     if(dy<3)return;
     mode='drag';
    }
    if(!enabled()){reset();return}
    if(e.cancelable)e.preventDefault();
    const p=Math.max(0,dy/threshold);start.ready=p>=1;move(p)
   }
   function release(cancel,kind){
    if(!start||start.kind!==kind)return;
    const ready=start.ready;start=null;
    if(mode!=='drag')return;
    suppress=performance.now()+280;
    if(cancel||!ready||!enabled())close(false);else sync()
   }
   listen(scroll,'mousedown',e=>{if(e.button===0&&!e.target.closest('input,textarea,select,[contenteditable]'))begin(e.clientX,e.clientY,'mouse')});
   listen(window,'mousemove',e=>drag(e,e.clientX,e.clientY,'mouse'),false);
   listen(window,'mouseup',()=>release(false,'mouse'));
   listen(window,'blur',()=>{release(true,'mouse');release(true,'touch')});
   listen(scroll,'touchstart',e=>{if(e.touches.length===1){const a=e.touches[0];begin(a.clientX,a.clientY,'touch')}else release(true,'touch')});
   listen(scroll,'touchmove',e=>{if(e.touches.length===1){const a=e.touches[0];drag(e,a.clientX,a.clientY,'touch')}},false);
   listen(scroll,'touchend',()=>release(false,'touch'));
   listen(scroll,'touchcancel',()=>release(true,'touch'));
   listen(scroll,'click',e=>{if(performance.now()<suppress){e.preventDefault();e.stopImmediatePropagation();suppress=0}},false,true);
   return {
    get state(){return mode},
    trigger(){
     if(mode!=='idle'||!enabled())return false;
     scroll.scrollTop=0;start=null;readTop();mode='drag';
     animate(reduced()?0:480,p=>move(slide(p,0,1)*1.08),sync);return true
    },
    cancel:reset,
    destroy(){reset();listeners.abort();scroll.style.overscrollBehaviorY=overscroll;mark.remove();sr.remove()}
   }
 }
 root.Desatou={camera,opening,draw,paint,load,intro,pull}
})(typeof window==='undefined'?module.exports:window);
