/* ================= DESATOU · VIOLETA: telas, páginas e movimento =================
   Roda depois do app e do patch. Troca o que se vê e como se mexe; dados, regras,
   banco, cofre e servidor continuam os mesmos. */
(function(){
document.body.classList.add('vio');
const RMV=matchMedia('(prefers-reduced-motion: reduce)');
const calm=()=>RMV.matches;
const E_OUT='cubic-bezier(.22,1,.36,1)',E_IO='cubic-bezier(.65,0,.35,1)',E_IN='cubic-bezier(.55,0,.75,.2)',E_NAV='cubic-bezier(.32,.72,0,1)';
const SPRING='linear(0,.005 1.2%,.014 2%,.025 2.8%,.055 4.2%,.102 6%,.148 7.5%,.198 9%,.433 15.5%,.536 18.5%,.592 20.2%,.636 21.8%,.717 24.8%,.786 27.8%,.816 29.2%,.848 31%,.896 34.2%,.934 37.5%,.964 41%,.988 45%,1.004 49.5%,1.012 54.5%,1.015 63.5%,1.004 85%,1)';
const POP='linear(0,.002 .5%,.006 1%,.014 1.5%,.03 2.2%,.044 2.8%,.069 3.5%,.097 4.2%,.13 5%,.19 6.2%,.256 7.5%,.525 12.2%,.647 14.5%,.709 15.8%,.767 17%,.82 18.2%,.859 19.2%,.894 20.2%,.934 21.5%,.963 22.5%,.993 23.8%,1.015 24.8%,1.037 26%,1.055 27.3%,1.07 28.5%,1.084 30.2%,1.092 32%,1.095 34%,1.092 36.2%,1.078 40%,1.035 48.2%,1.016 52.8%,1.001 57.5%,.993 62.5%,.991 70%,.999 88%,1)';
const T={tap:85,micro:200,ui:240,page:460};
const E_VEM='cubic-bezier(.21,.83,.22,1)'; // a curva das telas novas (03-01, 12-01): entradas, barras e a volta do toque
/* animar sem risco: num Safari que não entende as molas (linear()), a animação só não acontece; o resto segue */
const an=(el,kf,o)=>{try{return el&&el.animate?el.animate(kf,o):null}catch{return null}};

/* ---------- ícones da Desatou (grade de 24, traço 1,8, preenchimento em dois tons) ---------- */
function VI(name,size=24){
 if(!VI.s){
  const ink='currentColor',line=d=>'<path d="'+d+'"/>',tone=(d,a=.26)=>'<path d="'+d+'" fill="'+ink+'" fill-opacity="'+a+'" stroke="none"/>',body=(d,a=.24)=>'<path d="'+d+'" fill="'+ink+'" fill-opacity="'+a+'"/>',
   dot=(x,y,r=1.08,a=1)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" stroke="none" fill="currentColor" fill-opacity="'+a+'"/>',ring=(x,y,r)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'"/>',
   turn=(s,deg,x=12,y=12)=>'<g transform="rotate('+deg+' '+x+' '+y+')">'+s+'</g>',loop=dot(7.8,12,6.15,.22)+line('M13.46 9.6a6.15 6.15 0 1 1-3.66-3.42'),
   flare='M12 2.3C13.4 8.8 15.3 10.6 21.7 12 15.3 13.4 13.4 15.2 12 21.7 10.6 15.2 8.7 13.4 2.3 12 8.7 10.6 10.6 8.8 12 2.3Z',
   lens='M2.06 11.38C3.9 7.43 7.32 4.8 12 4.8s8.1 2.63 9.94 6.58c.18.4.18.84 0 1.24C20.1 16.57 16.68 19.2 12 19.2S3.9 16.57 2.06 12.62a1.5 1.5 0 0 1 0-1.24Z';
  VI.s={
   home:body('M3 13.5c-.2-3.58-.1-4.34 2.1-6.25L8.7 4.2C10 3.1 10.9 2.5 12 2.5s2 .6 3.3 1.7l3.6 3.05C21.1 9.16 21.2 9.92 21 13.5l-.24 3.65c-.22 3.2-1.47 4.06-4.66 4.06H7.9c-3.19 0-4.44-.86-4.66-4.06Z',.22)+line('M8.9 16.8q3.1 1.35 6.2 0'),
   calendar:tone('M2.8 9.5c0-3.8 1.48-5.38 5.6-5.38h7.2c4.12 0 5.6 1.58 5.6 5.38Z',.3)+line('M8.28 4.12h7.44c4.08 0 5.48 1.51 5.48 5.59v5.9c0 4.24-1.47 5.81-5.72 5.81H8.52c-4.25 0-5.72-1.57-5.72-5.81v-5.9c0-4.08 1.4-5.59 5.48-5.59ZM7.65 2.22v3.7m8.7-3.7v3.7M3 9.35h18')+dot(7.7,13.36)+dot(12,13.36)+dot(16.3,13.36)+dot(7.7,17.3)+dot(12,17.3)+dot(16.3,17.3,1.63),
   knot:turn(loop+turn(loop,180),-40),
   faceid:tone('M7.6 6.9h8.8c.5 0 .7.2.7.7v8.8c0 .5-.2.7-.7.7H7.6c-.5 0-.7-.2-.7-.7V7.6c0-.5.2-.7.7-.7Z',.14)+line('M7.5 3.2H6.2c-1.9 0-3 1.1-3 3v1.3M16.5 3.2h1.3c1.9 0 3 1.1 3 3v1.3M7.5 20.8H6.2c-1.9 0-3-1.1-3-3v-1.3M16.5 20.8h1.3c1.9 0 3-1.1 3-3v-1.3M12.2 9v3.9h-1M9.3 16q2.7 1.9 5.4 0')+dot(9,9.8,1.1)+dot(15,9.8,1.1),
   eye:body(lens,.2)+ring(12,12,3.1)+dot(13.18,10.68,.8),
   eyeOff:tone(lens,.2)+line('M3.15 3.06 20.85 20.94M9.32 5.16Q10.58 4.8 12 4.8c4.68 0 8.1 2.63 9.94 6.58.18.4.18.84 0 1.24q-.9 1.92-2.33 3.36M5.55 6.95Q3.29 8.7 2.06 11.38a1.5 1.5 0 0 0 0 1.24C3.9 16.57 7.32 19.2 12 19.2q3.03 0 5.42-1.39M9.82 9.8a3.1 3.1 0 0 0 4.36 4.4'),
   bell:body('M5.05 10.05C5.12 5.74 7.7 3.32 12 3.32s6.88 2.42 6.95 6.73c.04 2 .33 3.08 1.37 4.67.87 1.34.32 2.58-1.16 2.88a39.35 39.35 0 0 1-14.32 0c-1.48-.3-2.03-1.54-1.16-2.88 1.04-1.59 1.33-2.67 1.37-4.67Z')+line('M12 2v1.3M9.97 21.07q2.03 1.62 4.06 0M8.82 9.84q.04-1.8 1.6-2.49'),
   doc:body('M6.4 2.8h6.9l4.6 4.6v12c0 1.24-.62 1.86-1.86 1.86H6.4c-1.24 0-1.86-.62-1.86-1.86V4.66c0-1.24.62-1.86 1.86-1.86Z',.22)+line('M13.2 2.9v3.25c0 .86.43 1.3 1.3 1.3h3.3M8.3 12.3h7.4M8.3 16h4.9'),
   plus:line('M12 4v16M4 12h16'),minus:line('M5 12h14'),
   back:line('M14.95 5.16 9 10.77q-1.3 1.23 0 2.46l5.95 5.61'),next:line('M9.05 5.16 15 10.77q1.3 1.23 0 2.46l-5.95 5.61'),
   down:line('m5.16 9.05 5.61 5.95q1.23 1.3 2.46 0l5.61-5.95'),close:line('M5.65 5.65l12.7 12.7m0-12.7-12.7 12.7'),
   check:line('m4.15 12.55 4.68 4.57q.63.62 1.2-.04L19.85 6.8'),
   checkBadge:body('M9.88 2.9q2.12-1.98 4.24 0c.86.78 1.45.97 2.61 1.02q2.94.07 3.12 3.06c.04 1.28.26 1.86 1.13 2.82q1.88 2.2 0 4.4c-.87.96-1.09 1.54-1.13 2.82q-.18 2.99-3.12 3.06c-1.16.05-1.75.24-2.61 1.02q-2.12 1.98-4.24 0c-.86-.78-1.45-.97-2.61-1.02q-2.94-.07-3.12-3.06c-.04-1.28-.26-1.86-1.13-2.82q-1.88-2.2 0-4.4c.87-.96 1.09-1.54 1.13-2.82q.18-2.99 3.12-3.06c1.16-.05 1.75-.24 2.61-1.02Z')+line('m7.91 12.05 2.7 2.55 5.47-5.42'),
   menu:line('M3.6 6.1h16.8M3.6 12h12.1M3.6 17.9h8.2'),
   wallet:line('M2.65 9.14q0-3.42 3.23-4.29l9.32-2.51c2.1-.55 3.32.6 3.32 2.65v1.83')+body('M7.39 6.85h9.19q4.79 0 4.79 4.74v4.77q0 4.74-4.79 4.74H7.39q-4.74 0-4.74-4.74V9.14c0-1.41 1.49-2.29 4.74-2.29Z')+line('M21.36 11.37H17.8a2.6 2.6 0 0 0 0 5.2h3.56')+dot(17.85,13.97,.93),
   card:turn(body('M6.6 4.9h10.8c3.08 0 4.35 1.13 4.35 4.3v5.6c0 3.17-1.27 4.3-4.35 4.3H6.6c-3.08 0-4.35-1.13-4.35-4.3V9.2c0-3.17 1.27-4.3 4.35-4.3Z')+line('M2.5 9.54h19M6.22 14.91h4.01')+dot(17.6,14.89,1.17),-9),
   arrows:line('M3.2 8h16.72l-4.28-4.32M20.8 16H4.08l4.28 4.32'),
   bank:body('M3.05 7.42 9.9 3.3q2.1-1.28 4.2 0l6.85 4.12c1.42.84.86 2.42-.62 2.42H3.67c-1.48 0-2.04-1.58-.62-2.42Z')+dot(12,6.55,1.02)+line('M5.15 12.95v4.43M9.71 12.95v4.43M14.29 12.95v4.43M18.85 12.95v4.43M2.97 20.82h18.06'),
   coins:body('M2.48 6.5c0-1.94 2.87-3.4 6.54-3.4s6.54 1.46 6.54 3.4-2.87 3.4-6.54 3.4-6.54-1.46-6.54-3.4Z')+line('M2.48 6.5v9.05c0 1.79 2.21 3.13 5.29 3.37M2.48 11c0 1.8 2.18 3.09 5.22 3.37M15.56 6.5v.83')+dot(15.96,15.65,5.74,.26)+ring(15.96,15.65,5.74)+turn(line('M15.96 13.77v3.76'),28,15.96,15.65),
   upRight:line('M5.22 18.78 18.7 5.3M7.42 5.3H17.43q1.27 0 1.27 1.27v10.01'),downLeft:line('M18.78 5.22 5.3 18.7M16.58 18.7H6.57q-1.27 0-1.27-1.27V7.42'),
   sunrise:body('M5.5 18a6.5 6.5 0 1 1 13 0Z')+line('M2 18h20M12 4v3M3.6 8.6l2.2 1.6m14.6-1.6-2.2 1.6'),
   sparkle:body(flare,.29),
   magic:body('M10 4.72c.86 5.79 2.6 7.66 8.25 8.52-5.65.84-7.39 2.71-8.25 8.48-.86-5.77-2.59-7.64-8.24-8.48C7.41 12.38 9.14 10.51 10 4.72Z')+line('M18.65 2.12v5.69M15.8 4.96h5.69')+dot(19.78,19.22,1.25),
   mic:body('M8.3 6a3.7 3.7 0 0 1 7.4 0v5.37a3.7 3.7 0 0 1-7.4 0Z')+line('M4.88 11.5a7.12 7.12 0 0 0 14.24 0M12 18.66v3.06'),
   send:body('M18.86 2.98c1.73-.76 2.92.43 2.16 2.16l-6.38 14.82c-.84 1.89-2.52 1.74-3.12.01l-2.05-5.44-5.44-2.05c-1.73-.6-1.88-2.28.01-3.12Z')+line('m9.47 14.53 5.59-5.59'),
   edit:body('m4.06 14.12 11-10.99c1.36-1.36 2.8-1.36 4.16 0l1.65 1.65q2.04 2.04 0 4.16l-11 11c-1.25 1.25-4.35 1.29-6.1 1.52q-1.43.2-1.23-1.23c.23-1.75.27-4.85 1.52-6.11Z')+line('m13.52 4.66 5.82 5.82M14.86 21.12h6.13'),
   lock:line('M7.07 9.15V7a4.93 4.93 0 0 1 9.86 0v2.15')+body('M8.14 9.15h7.72c3.15 0 4.24 1.31 4.24 4.28v3.66c0 3.06-1.15 4.28-4.24 4.28H8.14c-3.09 0-4.24-1.22-4.24-4.28v-3.66c0-2.97 1.09-4.28 4.24-4.28Z')+line('M12 14.06v2.46')+dot(12,14.06,1.29),
   shield:body('M10.64 2.6a3.2 3.2 0 0 1 2.72 0q2.4 1.13 5.24 1.82 2.32.53 2.2 3.09c-.25 7.05-2.46 11.09-7.55 13.86q-1.25.68-2.5 0C5.66 18.6 3.45 14.56 3.2 7.51q-.12-2.56 2.2-3.09 2.84-.69 5.24-1.82Z')+line('m8.36 11.55 2.56 2.56 4.72-4.85'),
   key:body('M8.05 11.28A6.87 6.87 0 1 1 12.72 16l-1.78 1.78H8.47v2.46l-1.29 1.29H2.49v-4.69Z')+dot(16.17,7.81,1.73),
   trash:body('M5.1 6.26h13.8l-.88 11.9q-.22 3.25-3.51 3.25H9.49q-3.29 0-3.51-3.25Z')+line('M3.1 6.26h17.8M8.58 6.26V5.04q0-2.39 2.39-2.39h2.06q2.39 0 2.39 2.39v1.22M9.74 10.58l.31 6.19m4.21-6.19-.31 6.19'),
   more:dot(5.18,12,1.68)+dot(12,12,1.68)+dot(18.82,12,1.68),
   search:dot(10.54,10.54,7.94,.22)+ring(10.54,10.54,7.94)+line('m16.26 16.26 4.99 4.99'),
   settings:body('M9.38 3.6C9.67 2.27 10.29 2 12 2s2.33.27 2.62 1.6c.34 1.52 1.56 2.14 3.02 1.72 1.23-.35 1.97.11 2.77 1.49.81 1.42.91 2.3-.12 3.2-1.17 1.02-1.17 2.96 0 3.98 1.03.9.93 1.78.12 3.2-.8 1.38-1.54 1.84-2.77 1.49-1.46-.42-2.68.2-3.02 1.72C14.33 21.73 13.71 22 12 22s-2.33-.27-2.62-1.6c-.34-1.52-1.56-2.14-3.02-1.72-1.23.35-1.97-.11-2.77-1.49-.81-1.42-.91-2.3.12-3.2 1.17-1.02 1.17-2.96 0-3.98-1.03-.9-.93-1.78-.12-3.2.8-1.38 1.54-1.84 2.77-1.49 1.46.42 2.68-.2 3.02-1.72Z')+ring(12,12,3.32),
   user:dot(12,7.1,4.56,.2)+ring(12,7.1,4.56)+body('M3.64 19.22c0-2.98 3.29-4.78 8.36-4.78s8.36 1.8 8.36 4.78c0 1.91-2.77 2.35-8.36 2.35s-8.36-.44-8.36-2.35Z',.3),
   chat:body('M2.5 11.32c0-5.37 3.95-8.53 9.5-8.53s9.5 3.16 9.5 8.53c0 5.29-3.95 8.45-9.5 8.45q-1.47 0-2.78-.31l-4.09 1.79q-1.27.53-1.01-.89l.69-3.33Q2.5 14.86 2.5 11.32Z')+dot(7.98,11.48)+dot(12,11.48)+dot(16.02,11.48),
   chart:body('M3.07 13.66a1.99 1.99 0 0 1 3.98 0v5.25a1.99 1.99 0 1 1-3.98 0Z',.21)+body('M10.01 5.1a1.99 1.99 0 1 1 3.98 0v13.81a1.99 1.99 0 1 1-3.98 0Z',.32)+body('M16.95 9.26a1.99 1.99 0 1 1 3.98 0v9.65a1.99 1.99 0 1 1-3.98 0Z',.24),
   trophy:'<g transform="translate(1 -.48) scale(.22)" stroke-width="12.8"><path d="M86 71 C79 86 60 87 60 65 C60 53 60 40 60 29 C60 7 89 8 83 31 C78 51 50 83 32 83 C8 83 10 43 33 43 C37 43 41 44 43 46"/></g>'+line('M5.6 21.5h12.8'),
   dinner:line('M4 3v5q0 3 3 3t3-3V3M7 3v18M18.8 21V3c-3.1 1.4-4.28 5.24-4.28 10.5h4.28')+tone('M18.8 3c-3.1 1.4-4.28 5.24-4.28 10.5h4.28Z'),
   coffee:body('M2.5 9h14v4.5a7 7 0 0 1-14 0Z')+line('M16.5 10h1.9c4.9 0 3.7 6.3-.55 6.3h-2M7 2c-1.4 2 1.4 2.3 0 4.1M11.5 2c-1.4 2 1.4 2.3 0 4.1'),
   star:body('M10.28 3.63q1.72-2.74 3.44 0l2.21 3.79 4.24.99q3.18.71 1.02 3.27l-2.96 3.33.34 4.28q.26 3.05-2.63 1.87L12 19.44l-3.94 1.72q-2.89 1.18-2.63-1.87l.34-4.28-2.96-3.33q-2.16-2.56 1.02-3.27l4.24-.99Z',.3),
   flag:body('M4.46 4.17c5.19-4.64 9.94 3.26 15.08-.13v10.71c-5.14 3.39-9.89-4.51-15.08.13Z',.3)+line('M4.46 4.17v17.31'),
   sonhos:body('M8.54 5.74Q9.65 3.49 11 5.68l2.4 3.66 4.06.55q2.46.31.83 2.23l-2.86 3.1.73 4.04q.4 2.45-1.83 1.39l-3.86-1.9-3.61 2.1q-2.12 1.19-1.9-1.22l.42-4.19-3-2.87q-1.72-1.74.61-2.22l4.1-.89Z',.26)+tone('M18.65 1.35c.34 2.27 1.15 3.19 3.38 3.58-2.23.39-3.04 1.3-3.38 3.57-.4-2.27-1.21-3.18-3.44-3.57 2.23-.39 3.04-1.31 3.44-3.58Z',1),
   heart:body('M12 6.14C8.63.98 1.97 3.31 1.97 9.32c0 5.02 4.8 9.14 8.7 11.29q1.33.79 2.66 0c3.9-2.15 8.7-6.27 8.7-11.29 0-6.01-6.66-8.34-10.03-3.18Z',.3),
   plane:body('m13.26 7.75 4.05-4.24c1.36-1.41 3.21-1.88 4.07-.93.86.91.43 2.71-.9 4.09l-4.23 4.07 2.17 7.98-1.93 1.94-4.17-6.31-4.33 3.77-.03 2.89-1.17 1.07-1.75-3.12-3.12-1.75 1.07-1.17 2.89-.03 3.77-4.33-6.31-4.17 1.94-1.93Z',.27),
   bag:body('M4.05 10.28q.29-3.3 3.67-3.3h8.56q3.38 0 3.67 3.3l.68 6.5q.46 4.51-4.01 4.51H7.38q-4.47 0-4.01-4.51Z')+line('M8.35 8.85V6a3.65 3.65 0 0 1 7.3 0v2.85M9.12 14.3q2.88 3.39 5.76 0'),
   food:body('M3.15 9.67c-.54 0-.91-.38-.81-.98C3.1 4.94 6.49 2.82 12 2.82s8.9 2.12 9.66 5.87c.1.6-.27.98-.81.98Z',.29)+dot(9.72,6.47,.84)+dot(13.94,6.05,.84)+line('M2.1 13h4.04l3.31 1.83L12.76 13h9.14')+body('M3.19 17.1h17.62q-.04 4-4.45 4H7.64q-4.41 0-4.45-4Z'),
   car:body('M4.48 10.11 6.2 5.5q.64-1.83 2.86-1.83h5.88q2.22 0 2.86 1.83l1.72 4.61Z',.2)+body('M4.48 10.11h15.04q2.14 1.28 2.14 4.12v1.44q0 2.56-2.56 2.56H4.9q-2.56 0-2.56-2.56v-1.44q0-2.84 2.14-4.12Z',.3)+line('m2 8.54 2.48 1.57m15.04 0L22 8.54M5.7 14.07l1.97.4m8.66 0 1.97-.4M5.22 18.26v2.55m13.56-2.55v2.55'),
   bolt:body('M14.15 2.48C14.94 1.53 16 2 15.8 3.13l-1.29 6.41h4.83c1.23 0 1.47 1.04.74 1.91L9.85 21.52C9.06 22.47 8 22 8.2 20.87l1.29-6.41H4.66c-1.23 0-1.47-1.04-.74-1.91Z',.31),
   gauge:tone('M2.6 16.4a9.4 9.4 0 0 1 18.8 0Z',.2)+line('M2.6 16.4a9.4 9.4 0 0 1 18.8 0M12 16.4l4-5.1')+dot(12,16.4,1.7),
   tag:body('M3.2 11.6V4.9c0-1.13.57-1.7 1.7-1.7h6.7c.62 0 1.07.19 1.51.63l7.53 7.53c.86.86.86 1.96 0 2.82l-6.53 6.53c-.86.86-1.96.86-2.82 0L3.83 13.11c-.44-.44-.63-.89-.63-1.51Z',.24)+dot(8.1,8.1,1.55),
   target:tone('M20.78 10.94A9.29 9.29 0 1 1 13.06 3.22L11.52 12.48Z',.2)+line('M20.78 10.94A9.29 9.29 0 1 1 13.06 3.22M16.69 11.41a5.19 5.19 0 1 1-4.1-4.1m-1.07 5.17 5.27-5.27')+body('m16.79 7.21.04-2.66 3-2.68.17 2.13 2.13.17-2.68 3Z',.3),
   fire:body('M13.05 2c.6 5.15-2.83 5.58-.06 10.21 1.65-1.5 2.54-2.68 2.94-5.1 2.7 2.02 4.06 4.43 4.06 7.21 0 4.35-3.23 7.43-7.99 7.43s-7.99-3.08-7.99-7.43C4.01 9.15 9.35 8.3 13.05 2Z',.29)+line('M8.16 15.67q.57 2.03 2.24 2.53'),
   clock:dot(12,12,9.57,.22)+ring(12,12,9.57)+line('M12 6.29v5.28q0 .49.47.75l3.99 2.25'),
   repeat:line('M2.75 11V9.49q0-4.28 4.49-4.28h12.44l-3.15-3.14M19.68 5.21l-3.15 3.14M21.25 13v1.51q0 4.28-4.49 4.28H4.32l3.15 3.14M4.32 18.79l3.15-3.14'),
   gift:line('M11.99 7.55C11.21 3.8 9.98 2 7.93 2c-3.65 0-3.08 5.55 1.03 5.55m3.03 0C12.77 3.8 14 2 16.05 2c3.65 0 3.08 5.55-1.03 5.55')+body('M4.34 12.76h15.32v5.49q0 3.28-3.28 3.28H7.62q-3.28 0-3.28-3.28Z',.2)+body('M4.74 7.55h14.52q2.31 0 2.31 2.3v.61q0 2.3-2.31 2.3H4.74q-2.31 0-2.31-2.3v-.61q0-2.3 2.31-2.3Z',.32)+line('M12 7.55v13.64'),
   sound:line('M2.51 10.25v3.5m4.74-7.33v11.16M12 2.63v18.74m4.75-14.14v9.54m4.74-6.52v3.5'),
   help:dot(12,12,9.57,.21)+ring(12,12,9.57)+line('M9.19 9.18c.37-2.91 5.62-3.07 5.62.07 0 2.33-2.81 2.32-2.81 4.11')+dot(12,16.91,1.09),
   moon:body('M21.23 14q-1.29.48-2.85.48a8.75 8.75 0 0 1-8.79-8.76c0-1.01.16-2.08.52-2.98A9.44 9.44 0 1 0 21.23 14Z')+tone('M17.5 2.01q.45 4.06 4.53 4.5-4.08.46-4.53 4.48-.45-4.02-4.51-4.48 4.06-.44 4.51-4.5Z',1),
   camera:body('M5.91 6.68c1.23 0 1.93-.5 2.38-1.61q.71-1.74 2.35-1.74h2.72q1.64 0 2.35 1.74c.45 1.11 1.15 1.61 2.38 1.61q3.62.08 3.62 3.89v6.14q0 3.96-4.01 3.96H6.3q-4.01 0-4.01-3.96v-6.14q0-3.81 3.62-3.89Z')+ring(12,13.31,3.72)+dot(18.13,9.84,.92),
   arrowRight:line('M3.2 12h17.6M14.12 5.17l6.6 6.28q.55.55 0 1.1l-6.6 6.28'),
   download:line('M12 3.6v12M7.4 11.4l4.6 4.6 4.6-4.6M4.4 20.4h15.2'),
   info:dot(12,12,9.57,.21)+ring(12,12,9.57)+line('M12 10.9v5.6')+dot(12,7.6,1.1)
  }}
 const c=Object.prototype.hasOwnProperty.call(VI.s,name)?VI.s[name]:VI.s.help;
 return '<svg xmlns="http://www.w3.org/2000/svg" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" aria-hidden="true" focusable="false">'+c+'</svg>'}
window.VI=VI;

/* ---------- vibração ---------- */
const HP=()=>{const C=window.Capacitor;return C&&C.Plugins&&C.Plugins.Haptics};
function hap(k){try{const h=HP();
 if(h){if(k==='ok')h.notification({type:'SUCCESS'});else if(k==='warn')h.notification({type:'WARNING'});else if(k==='sel'&&h.selectionChanged){h.selectionStart&&h.selectionStart();h.selectionChanged();h.selectionEnd&&h.selectionEnd()}else h.impact({style:k==='forte'?'MEDIUM':'LIGHT'});return}
 if(navigator.vibrate&&(!navigator.userActivation||navigator.userActivation.hasBeenActive))navigator.vibrate(k==='ok'?[12,60,18]:k==='forte'?18:k==='sel'?5:8)}catch{}}
window.GWhap=hap;

/* ---------- formatos ---------- */
const f2=n=>(Number(n)||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const reais=(n,up)=>HIDE?'••••':'R$\u00a0'+(up?Math.ceil((Number(n)||0)-.004):Math.floor((Number(n)||0)+.004)).toLocaleString('pt-BR');
const cash=(n,short)=>HIDE?'••••':'R$\u00a0'+(short&&Math.abs((Number(n)||0)%1)<.005?Math.round(Number(n)||0).toLocaleString('pt-BR'):f2(n));
const signed=n=>HIDE?'••••':((Number(n)||0)<0?'−':'+')+cash(Math.abs(Number(n)||0));
function money(n,o={}){const v=Number(n)||0,[p,q]=f2(Math.abs(v)).split(','),cls=p.length>8?' wider':p.length>6?' wide':'';
 if(HIDE)return `<div class="vmoney${cls}"${o.k?` data-k="${o.k}"`:''}><span class="hid" aria-label="Valor oculto">••••••</span></div>`;
 return `<div class="vmoney${cls}"${o.k?` data-k="${o.k}" data-v="${v.toFixed(2)}"`:''} aria-label="${esc(brl(v))}"><span class="unit">${v<0?'−':''}R$</span><span class="n">${p}</span>${o.short&&q==='00'?'':`<span class="cent">,${q}</span>`}</div>`}
const MESL=['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const WD=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
const dayLong=(iso,y)=>{const d=pd(iso);return d.getDate()+' de '+MES[d.getMonth()]+(y?' de '+d.getFullYear():'')};
const relDay=iso=>{const n=Math.round((pd(iso)-pd(TODAY))/864e5);return n===0?'Hoje':n===1?'Amanhã':n===-1?'Ontem':null};
/* há quanto tempo, sem esconder o dia: agora · há 12 min · há 3 h · hoje às 9h12 · ontem às 22h · há 3 dias · em 12 dez */
const hhmm=d=>d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}).replace(':','h').replace(/^0/,'').replace(/h00$/,'h');
function quando(x){const d=new Date(x);if(isNaN(d))return '';const ms=Date.now()-d,min=Math.round(ms/6e4),iso=ymd(d),dd=Math.round((pd(TODAY)-pd(iso))/864e5);
 if(min<2)return 'agora';if(min<60)return 'há '+min+' min';if(dd===0)return min<6*60?'há '+Math.round(min/60)+' h':'hoje às '+hhmm(d);
 if(dd===1)return 'ontem às '+hhmm(d);if(dd<7)return 'há '+dd+' dias';return 'em '+d.getDate()+' '+MES[d.getMonth()].slice(0,3).toLowerCase()}
const diaMes=iso=>{const d=pd(iso);return d.getDate()+' '+MES[d.getMonth()].slice(0,3).toLowerCase()};
/* frescor do dado do banco, pro Início e pra página da conta: o que a pessoa precisa saber pra confiar no número */
function frescor(relido){const b=S.bank;if(!b||(b.status!=='ok'&&!relido))return null;
 if(b.fonte==='manual'){const h=(Date.now()-new Date(b.manualAt))/36e5;return {txt:'Você contou '+quando(b.manualAt),warn:h>20,acao:'contar',lab:'Atualizar'}}
 if(b.fonte==='arquivo'){const a=b.arquivoAte,dd=a?Math.round((pd(TODAY)-pd(a))/864e5):0;
  if(b.semSaldo)return {txt:'Falta o saldo de hoje pro teto.',warn:true,acao:'contar',lab:'Contar o saldo'};
  return {txt:dd<=0?'Extrato de hoje':dd===1?'Extrato até ontem':'Extrato até '+diaMes(a),warn:dd>=3,acao:'extrato',lab:'Mandar o novo'}}
 if(b.atualizando)return {txt:'Buscando dado novo no banco…',warn:false,busy:true};
 if(!b.syncedAt)return null;const h=(Date.now()-new Date(b.syncedAt))/36e5;
 if(h>30){const dd=Math.max(1,Math.round(h/24));return {txt:'Sem dado novo do banco há '+(dd===1?'1 dia':dd+' dias')+'.',warn:true,acao:b.diario?'meupluggy':'atualizar',lab:'Atualizar'}}
 return {txt:'Atualizado '+quando(b.syncedAt),warn:false}}
const frescoHtml=f=>f?`<p class="vnote vfresh${f.warn?' warn':''}">${f.busy?'<i class="vspin" aria-hidden="true"></i>':f.warn?'':'<span class="dot" aria-hidden="true"></span>'}<span>${esc(f.txt)}</span>${f.acao?`<button type="button" class="vlink" data-vact="${f.acao}">${esc(f.lab)}</button>`:''}</p>`:'';
const dueLabel=iso=>{if(!iso)return '';const n=Math.round((pd(iso)-pd(TODAY))/864e5);return n===0?'Vence hoje':n===1?'Vence amanhã':n<0?(n===-1?'Venceu ontem':'Venceu há '+(-n)+' dias'):dayLong(iso)};
const firstName=()=>{const p=sett().perfil;return String((p&&p.nome)||'').trim().split(/\s+/)[0]||''};

/* ---------- peças ---------- */
const B=(attrs,child,cls='',label='')=>`<button type="button" class="${cls}" ${attrs}${label?` aria-label="${esc(label)}"`:''}>${child}</button>`;
const R=(attrs,ic,label,cls='')=>B(attrs,VI(ic,22),'vr '+cls,label);
const icon=(ic,col='var(--v-act)')=>`<span class="vico" style="color:${col}">${VI(ic,23)}</span>`;
const row=(attrs,ic,name,sub='',val='',col,arr=true)=>B(attrs,`${ic?icon(ic,col):''}<span class="info"><strong>${name}</strong>${sub?`<small>${sub}</small>`:''}</span>${val?`<span class="val">${val}</span>`:''}${arr?VI('next',16):''}`,'vrow');
const panel=(s,cls='')=>`<div class="vpanel ${cls}">${s}</div>`;
const facts=rows=>panel(rows.map(([n,v])=>`<div class="vline"><span>${n}</span><b>${v}</b></div>`).join(''),'vfacts');
const track=(p,cls='')=>`<span class="vtrack ${cls}"><i style="--w:${HIDE?0:Math.max(0,Math.min(100,p)).toFixed(1)}%"></i></span>`;
const head=(name,attrs='',cta='')=>`<div class="vhead"><h2>${name}</h2>${attrs?B(attrs,cta+VI('next',16),'vlink'):''}</div>`;
const orb=sz=>`<span class="vorb" style="width:${sz}px;height:${sz}px"></span>`;
/* foto de perfil: fica nos dados da pessoa (coleção perfil, documento foto), trancada junto quando o cofre está ligado */
const FOTO={url:''};
const ava=()=>{if(FOTO.url)return `<span class="vava vava-f"><img src="${FOTO.url}" alt=""></span>`;const n=firstName();return `<span class="vava"><span>${n?esc(n[0].toUpperCase()):VI('user',24)}</span></span>`};
const perfilBtn=()=>FOTO.url?B('data-vprofile',`<img src="${FOTO.url}" alt="">`,'vr vr-foto','Meu perfil'):R('data-vprofile','user','Meu perfil');
const fotoBtn=()=>`<button type="button" class="vprof-ava" data-vfoto aria-label="${FOTO.url?'Trocar ou remover a foto de perfil':'Pôr foto de perfil'}">${ava()}<span class="vprof-cam" aria-hidden="true">${VI('camera',17)}</span></button>`;
const eyeBtn=()=>`<button type="button" class="vr eye" aria-pressed="${HIDE}" aria-label="${HIDE?'Mostrar valores':'Ocultar valores'}">${VI(HIDE?'eyeOff':'eye',22)}</button>`;
function ring(p,size=80,from='#aa89ff',to='#e5c5ff'){const id='g'+Math.random().toString(36).slice(2,8);
 return `<svg width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2=".95" y2="1"><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><g fill="none" stroke-width="9"><circle cx="50" cy="50" r="42" stroke="#ffffff17"/><circle class="fg" cx="50" cy="50" r="42" stroke="url(#${id})" stroke-linecap="round" stroke-dasharray="${HIDE?0:(2.639*Math.max(0,Math.min(100,p))).toFixed(1)} 265" transform="rotate(-90 50 50)"/></g></svg>`}
function setH(el,h){if(!el)return false;if(el._vh===h)return false;el._vh=h;el.innerHTML=h;return true}

/* ---------- categorias das movimentações ---------- */
function txCat(t){const inn=t.type==='INFLOW',d=String(t.description||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase(),k=kind(t);
 if(t.type==='TRANSFER')return t.internal==='fatura'?{ic:'card',col:'#a9a3b8',lab:'Pagamento da fatura',grp:'interno'}:t.internal==='passou'?{ic:'arrows',col:'#a9a3b8',lab:'Não é seu',grp:'interno'}:{ic:'arrows',col:'#a9a3b8',lab:'Entre suas contas',grp:'interno'};
 if(t.internal==='fatura')return {ic:'card',col:'#c5adff',lab:'Pagamento da fatura',grp:'interno'};
 if(inn)return {ic:'downLeft',col:'var(--v-mint)',lab:/SALARIO|FOLHA|PAGTO|REMUNER/.test(d)?'Renda':'Entrada',grp:'in'};
 /* categoria que a pessoa escolheu (ou do gasto anotado na mão): web/gasto.js */
 {const o=window.CATX&&CATX.cat(t);if(o)return o}
 if(k==='cuid')return {ic:'heart',col:'#ffb3c7',lab:capLab('cuid'),grp:'cuid'};
 if(/IFOOD|IFD\*|RAPPI|DELIVERY|ZE DELIVERY|AIQFOME/.test(d))return {ic:'food',col:'#ff9cbd',lab:'Delivery',grp:'deliv'};
 if(/MERCADO|SUPERMERC|ATACAD|ASSAI|CARREFOUR|EXTRA|PAO DE ACUCAR|HORTIFRUT|SACOLAO/.test(d))return {ic:'bag',col:'#f7aa81',lab:'Mercado',grp:'comida'};
 if(k==='comida')return {ic:'food',col:'#ce9efb',lab:'Alimentação',grp:'comida'};
 if(k==='transporte')return {ic:'car',col:'#9bafff',lab:'Transporte',grp:'transp'};
 if(/FARMAC|DROGA|RAIA|PAGUE MENOS|HOSPITAL|CLINIC|LABORAT/.test(d))return {ic:'heart',col:'#7ddfc8',lab:'Saúde',grp:'saude'};
 {const o=window.CATX&&CATX.auto(t);if(o)return o}
 if(/PIX/.test(d))return {ic:'arrows',col:'#c5adff',lab:'Pix',grp:'outros'};
 if(t.account_type==='CREDIT'||(S.bank.cardId&&t.account_id===S.bank.cardId))return {ic:'card',col:'#c5adff',lab:'Cartão',grp:'outros'};
 return {ic:'wallet',col:'#c5adff',lab:'Outros',grp:'outros'}}
const txWhen=t=>{const iso=String(t.date||t.transacted_at||'').slice(0,10),r=relDay(iso);return r&&r!=='Amanhã'?r:(iso?pd(iso).getDate()+' '+MES[pd(iso).getMonth()].slice(0,3):'')};
/* nome legível: tira prefixo de maquininha e deixa em caixa normal */
const PRE=/^(IFD|IFOOD|PAG|PG|MP|MERCPAGO|EBN|EBANX|IZ|SUMUP|PAYPAL|DL|HTM|PICPAY|STONE|CIELO|GETNET|SHOPEE|AMZ|APPLE\.COM\/BILL|GOOGLE|PIX)$/i;
const LOW=new Set(['de','da','do','das','dos','e','em','na','no','nas','nos','pra','pro','a','o']);
function prettyName(raw){let n=String(raw||'').replace(/\s+/g,' ').trim();if(!n)return 'Movimentação';
 const parts=n.split('*').map(x=>x.trim()).filter(Boolean);
 if(parts.length>1)n=PRE.test(parts[0].replace(/\s+/g,''))?parts.slice(1).join(' '):parts[0];
 n=n.replace(/^(PIX (ENVIADO|RECEBIDO|TRANSF\.?|QRS)\s*-?\s*)/i,'').replace(/\s{2,}/g,' ').trim()||n;
 /* prefixo de extrato ("Compra no débito - Padaria") e documento no fim ("- 12.345.678/0001-90") */
 n=n.replace(/^(compra (no |na |com )?(d[eé]bito|cr[eé]dito|cart[aã]o)( internacional)?|transfer[eê]ncia (enviada|recebida)( pelo pix)?|pagamento (de boleto|efetuado)|pix (enviado|recebido))\s+[-–]\s+/i,'').replace(/\s+[-–]\s+[\d•*.\/-]{6,}$/,'').trim()||n;
 if(n===n.toUpperCase()&&/[A-ZÀ-Ý]{2}/.test(n))n=n.toLowerCase().split(' ').map((w,i)=>i&&LOW.has(w)?w:w.charAt(0).toUpperCase()+w.slice(1)).join(' ');
 return n}
const txName=t=>t.internal==='contas'?'Entre suas contas':prettyName(nameOf(t));
/* Pix entre contas da pessoa: de qual banco saiu e em qual chegou */
const txRota=t=>{if(t.internal!=='contas')return null;const o=t.pair?S.tx.find(x=>x.transaction_id===t.pair):null,a=t.institution||'',b=(o&&o.institution)||'';return t.dir==='out'?{de:a,pra:b}:{de:b,pra:a}};
const txKey=t=>String(t.id||t.transaction_id||((t.date||'')+'|'+(t.description||'')+'|'+(t.amount||'')));
const txSorted=()=>[...S.tx].sort((a,b)=>String(b.transacted_at||b.date).localeCompare(String(a.transacted_at||a.date)));
const txIn=t=>t.type==='INFLOW'||(t.type==='TRANSFER'&&t.dir==='in');
const multiBank=()=>(S.bank.bancos||[]).length>1;
function txRow(t){const c=txCat(t),inn=txIn(t),tr=t.type==='TRANSFER',v=val(t),r=txRota(t);
 const sub=r?txWhen(t)+' · '+(r.de&&r.pra&&r.de!==r.pra?r.de+' → '+r.pra:'Transferência'):txWhen(t)+' · '+c.lab+(multiBank()&&t.institution?' · '+t.institution:'');
 return row(`data-vtx="${esc(txKey(t))}"`,c.ic,esc(txName(t)),esc(sub),`<span class="${tr?'vneutral':inn?'vmint':''}">${signed(inn?v:-v)}</span>`,c.col,false)}

/* ---------- teto do dia: o que dá pra gastar livre hoje, pelo dinheiro que existe de verdade ----------
   Gasto livre é tudo que não é essencial. Essencial: mercado pra cozinhar, remédio, contas da casa (luz, água,
   gás, internet, telefone, aluguel), transporte público, impostos e boletos, e cada saída que a pessoa disse que
   era essencial (só aquela saída, nunca uma regra pro favorecido). O teto nunca passa do que sobra do saldo depois
   das contas vencidas e das que vencem até o dinheiro cair, dividido pelos dias até lá (30, se não tem entrada
   prevista). Abaixo de R$ 5 por dia, é Dia Zero. */
const nup=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase();
const ESS=/SUPERMERC|HIPERMERC|ATACAD|ASSAI|CARREFOUR|PAO DE ACUCAR|HORTIFRUT|SACOLAO|ACOUGUE|QUITANDA|FEIRA|FARMAC|DROGA|RAIA|PAGUE MENOS|PACHECO|PANVEL|NISSEI|HOSPITAL|CLINIC|LABORAT|ENEL|CEMIG|COPEL|CELESC|CPFL|ELETROPAULO|EQUATORIAL|NEOENERGIA|COELBA|ENERGISA|LIGHT S|SABESP|COPASA|SANEPAR|CEDAE|EMBASA|COMGAS|NATURGY|CLARO|\bVIVO\b|\bTIM\b|TELEFONICA|INTERNET|PROVEDOR|FIBRA|CONDOMIN|ALUGUEL|ENERGIA|\bAGUA\b|BOLETO|DARF|PGMEI|SIMPLES NAC|IPVA|IPTU|INSS|AUTOPASS|SPTRANS|BILHETE|\bMETRO\b|CPTM|ONIBUS|RIOCARD|\bBRT\b/;
const zId=t=>String(t&&(t.transaction_id||t.id)||'');
/* 'fora' não é gasto (entre contas, fatura, guardar), 'cuid' é o gasto em cuidado, 'ess' essencial, 'livre' o resto */
function gastoTipo(t){if(!t||t.type!=='OUTFLOW'||t.internal)return 'fora';const d=nup(t.description);
 if(/FATURA|APLICA|\bRDB\b|CAIXINHA|GUARDAD|INVESTIM|TESOURO|\bCDB\b/.test(d))return 'fora';
 {const o=window.CATX&&CATX.tipo(t);if(o)return o}
 if(kind(t)==='cuid')return 'cuid';
 if(ESS.test(d)||(/MERCADO/.test(d)&&!/MERCADO ?(LIVRE|PAGO)|MERCADOLIVRE|MERCADOPAGO|MERCPAGO/.test(d)))return 'ess';
 if((sett().zeroResp||{})[zId(t)]==='ess')return 'ess';
 return 'livre'}
const dIso=d=>ymd(d),somaDias=(iso,n)=>{const d=pd(iso);d.setDate(d.getDate()+n);return d};
/* o dinheiro de verdade: saldo, o que já venceu, o que vence até a próxima entrada */
function grana(){const b=S.bank;if(b.status!=='ok'||b.semSaldo||(!S.billsOk&&!b.velho))return null;const saldo=+b.conta||0;
 const rec=itemsBetween(pd(TODAY),somaDias(TODAY,45)).filter(x=>x.kind==='receber'&&!x.done&&+x.amount>0).sort((x,y)=>x.on.localeCompare(y.on))[0]||null;
 const ate=rec?rec.on:dIso(somaDias(TODAY,30)),dias=rec?Math.max(1,Math.round((pd(rec.on)-pd(TODAY))/864e5)):30;
 const venc=[],prox=[],bl=typeof billsInfo==='function'?billsInfo():[billInfo()].filter(Boolean),many=bl.length>1;
 for(const x of bl){if(!(x.open>.5)||!x.due)continue;const it={nome:many&&typeof billName==='function'?'Fatura '+billName(x):'Fatura do cartão',v:+x.open,on:x.due,fatura:true};if(x.due<TODAY)venc.push(it);else if(x.due<=ate)prox.push(it)}
 /* contas da agenda: as que venceram nos últimos 15 dias e não foram marcadas como pagas, e as que vencem até a entrada */
 for(const x of itemsBetween(somaDias(TODAY,-15),pd(ate))){if(x.bill||x.done||x.kind==='receber'||!(+x.amount>0))continue;const it={nome:x.title,v:+x.amount,on:x.on,ag:x.id||''};if(x.on<TODAY)venc.push(it);else prox.push(it)}
 const deve=venc.concat(prox).reduce((a,x)=>a+x.v,0),livre=saldo-deve,porDia=livre/dias;
 return {saldo,rec,ate,dias,venc,prox,deve,livre,porDia,cap:porDia>=5?Math.floor(porDia):0}}
function teto(){const s=sett(),bud=s.budgets||{},keys=['comida','transporte'],cap=keys.reduce((a,k)=>a+(+bud[k]||0),0);
 let mes=0,hojeCat=0,hoje=0;for(const t of S.tx){const iso=String(t.date).slice(0,10);
  if(iso===TODAY&&gastoTipo(t)==='livre')hoje+=val(t);
  if(iso.slice(0,7)!==YM)continue;const k=kind(t);if(!keys.includes(k))continue;const v=val(t);mes+=v;if(iso===TODAY)hojeCat+=v}
 const dim=new Date(NOW.getFullYear(),NOW.getMonth()+1,0).getDate(),left=dim-NOW.getDate()+1,base=Math.max(0,(cap-(mes-hojeCat))/left);
 let adj=0;try{adj=+localStorage.getItem('vio-teto-'+TODAY)||0}catch{}
 const g=grana(),zero=!!g&&g.cap===0;
 const dia=g?Math.min(Math.max(0,base+adj),g.cap):Math.max(0,base+adj),livre=Math.max(0,dia-hoje),pace=NOW.getDate()/dim;
 const st=zero?'zero':hoje>dia+.5?'over':mes>cap*(pace+.08)?'fast':'ok';
 return {cap,mes,hoje,dia,livre,adj,base,dim,dia0:NOW.getDate(),disp:Math.max(0,cap-mes),st,keys,g,zero,pronto:!!g}}
const tetoLab=t=>t.st==='zero'?'Dia Zero':t.st==='over'?'Passou do teto':t.st==='fast'?'Acima do ritmo':'No ritmo';
/* o dia zero fica guardado (com o começo e o fim), pro Dito perguntar depois do gasto e pro aviso no celular */
let zeroW='';
function marcaZero(t){if(!t.pronto||!root||!S.settingsFresh)return;const z=sett().zero||null,on=!!(z&&z.on);let patch=null;
 if(t.zero&&!on)patch={zero:{on:true,desde:TODAY,at:Date.now()}};else if(!t.zero&&on)patch={zero:{on:false,desde:z.desde||TODAY,ate:TODAY,at:Date.now()}};
 if(!patch)return;const k=JSON.stringify([patch.zero.on,patch.zero.desde]);if(zeroW===k)return;zeroW=k;
 root.update(patch).catch(()=>{zeroW=''})}
const diaCurto=iso=>{const r=relDay(iso);return r?r.toLowerCase():'dia '+pd(iso).getDate()};
/* por que o dia é zero, pela causa real: o saldo não cobre o que venceu, não cobre as contas até a entrada,
   ou sobra menos de R$ 5 por dia. "lead" abre o recado no Início, "nota" explica na página do teto */
const cap1=s=>s.charAt(0).toUpperCase()+s.slice(1);
function zeroCausa(g){if(!g)return null;const vt=g.venc.reduce((a,x)=>a+x.v,0),ate=g.rec?diaCurto(g.rec.on):'';
 if(g.venc.length&&g.saldo<vt-.004){const u=g.venc.length===1?g.venc[0]:null;
  return {k:'venc',lead:u?(u.fatura?'A fatura venceu.':`“${u.nome}” venceu.`):`${g.venc.length} contas venceram.`,
   nota:u?(u.fatura?'O saldo não cobre a fatura vencida.':'O saldo não cobre a conta vencida.'):'O saldo não cobre as contas vencidas.'}}
 if(g.livre<0){const s=ate?`as contas até ${ate}`:'as contas dos próximos 30 dias';return {k:'contas',lead:`${cap1(s)} passam do saldo.`,nota:`O saldo não cobre ${s}.`}}
 const s=HIDE?(ate?`Até ${ate}, não sobra dinheiro livre.`:'Sem entrada prevista, não sobra dinheiro livre.'):(ate?`Até ${ate}, sobra menos de R$ 5 por dia.`:'Sem entrada prevista, sobra menos de R$ 5 por dia.');
 return {k:'pouco',lead:s,nota:s}}
/* o Dito fala do Dia Zero no tom escolhido no primeiro acesso: a causa e, em destaque, o que fazer hoje */
const ZB={lata:'Hoje, só o essencial.',firme:'Hoje, segura firme: só o essencial.',calmo:'Hoje, só o essencial. Amanhã a gente olha de novo.',pistola:'Hoje é zero, porra. Cozinha em casa.'};
function zeroTexto(t){if(!t||!t.zero)return null;const c=zeroCausa(t.g);return c?{...c,bold:ZB[tom()]||ZB.lata}:null}
const zeroFala=t=>{const x=zeroTexto(t);return x?x.lead+' '+x.bold:''};

/* ---------- casca: abas e botão de adicionar (fundo liso, sem luz atrás) ---------- */
const tabsEl=document.querySelector('nav.tabs');
const TABI={inicio:0,agenda:1,dividas:2,nome:2,sonhos:3}; // o score (nome) abre por dentro de Dívidas: a pílula fica nela
if(tabsEl){tabsEl.insertAdjacentHTML('beforeend',`<div class="vdock"><nav aria-label="Abas"><i class="vsel"></i><a href="#inicio" data-t="inicio">${VI('home',22)}Início</a><a href="#agenda" data-t="agenda">${VI('calendar',22)}Agenda</a><a href="#dividas" data-t="dividas">${VI('knot',22)}Dívidas</a><a href="#sonhos" data-t="sonhos">${VI('sonhos',22)}Sonhos</a></nav><button type="button" class="vplus" id="vPlus" aria-label="Adicionar">${VI('plus',29)}</button></div>`)}
/* rolagem por baixo da barra de status (ilha, relógio): o conteúdo some antes de encostar nela */
{const ed=document.createElement('div');ed.className='vedge';ed.setAttribute('aria-hidden','true');document.body.appendChild(ed);const v=()=>ed.classList.toggle('on',(window.scrollY||0)>3);addEventListener('scroll',v,{passive:true});v()}
function dockPill(anim){const sel=document.querySelector('.vdock .vsel');if(!sel)return;const i=TABI[document.body.dataset.tab];if(i==null)return;
 if(!anim)sel.style.transition='none';sel.style.transform=`translateX(${i*100}%)`;if(!anim){void sel.offsetWidth;sel.style.transition=''}
 const dentro=document.body.dataset.tab==='nome'&&document.querySelector('.vdock nav a[data-t="dividas"]');if(dentro)dentro.classList.add('on');
 document.querySelectorAll('.vdock nav a').forEach(a=>a.classList.contains('on')?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'))}

/* cada aba ganha o seu cabeçalho e o seu conteúdo; o que era antigo fica guardado, escondido */
function shell(id){const v=document.getElementById(id);if(!v)return null;let w=v.querySelector(':scope>.vv');if(w)return w;
 const old=document.createElement('div');old.className='vlegacy';old.hidden=true;[...v.childNodes].forEach(n=>old.appendChild(n));
 w=document.createElement('div');w.className='vv';v.append(w,old);return w}
const VIN=shell('v-inicio'),VAG=shell('v-agenda'),VDV=shell('v-dividas');
/* o Início: o saldo, o que dá pra gastar hoje, o próximo passo e um sonho. O resto saiu daqui e ficou a um toque (web/casa.js) */
VIN.innerHTML=`<div class="vtop" id="vTopI"></div><div class="vgreet" id="vGreet"></div><div id="vBankBox"></div><div class="vduo" id="vDuo"></div><div id="vDito"></div><div id="vFund"></div><div id="vSonhoI"></div><div id="vPlanBox" class="vplan"></div>`;
VAG.innerHTML=`<div class="vtop" id="vTopA"></div><div class="vmonth" id="vMonth"></div><div class="vstats" id="vStats"></div><div class="vcal" id="vCal"></div><button type="button" class="vweek" id="vWeek"></button><div class="vhead" id="vDayHead"></div><div id="vDay"></div>
<div class="vhead"><h2>Próximos dias</h2></div><div class="vpanel" id="vNext"></div>`;
VDV.innerHTML=`<div class="vtop" id="vTopD"></div><div id="vDebts"></div>`;
{const pb=document.getElementById('planBanner');if(pb)document.getElementById('vPlanBox').appendChild(pb)}
{const old=document.querySelector('#v-inicio .vlegacy #trustBtn');if(old)old.id='trustBtnOld'}

/* vai pra uma aba, fechando a página que estiver por cima */
function irAba(t){try{if(document.getElementById('sheet').classList.contains('on'))closeSheet()}catch(e){}if(document.body.dataset.tab!==t)location.hash='#'+t;else try{scrollTo(0,0)}catch(e){}}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-ir]');if(!t)return;e.preventDefault();e.stopImmediatePropagation();hap('leve');irAba(t.dataset.ir)},true);
function topTab(title){return `<h1>${title}</h1><div class="vinline">${eyeBtn()}${perfilBtn()}</div>`}
function renderTops(){const un=S.alerts.some(a=>!a.read);
 setH(document.getElementById('vTopI'),`<button type="button" class="vavab" data-vprofile aria-label="Meu perfil" style="padding:0;background:none;border-radius:50%">${ava()}</button><div class="vinline">${eyeBtn()}<button type="button" class="vr${un?' notify':''}" data-vavisos aria-label="${un?'Avisos novos':'Avisos'}">${VI('bell',22)}</button><a class="vr vorbb vdtop" href="#gestor" aria-label="Conversar com o Dito">${ditoImg('oi',{cls:'vdav vdtop-f'})}</a></div>`);
 const nm=firstName(),dt=NOW.toLocaleDateString('pt-BR',{day:'numeric',month:'long'});
 setH(document.getElementById('vGreet'),`<h1><button type="button" class="vgreet-b" data-vpage="plano" aria-label="${esc((nm?'Oi, '+nm+'. ':'')+'Abrir seu perfil e roteiro')}"><span class="nm">${nm?'Oi, '+esc(nm):'Oi'}</span>${VI('sparkle',21)}</button></h1>${window.FUND&&FUND.placa&&FUND.placa()||`<small>${esc(dt)}</small>`}`);
 setH(document.getElementById('vTopA'),topTab('Agenda'));setH(document.getElementById('vTopD'),topTab('Dívidas'))}

/* ---------- Início ---------- */
renderHero=function(){renderDreams()};
renderWx=function(){};
/* já teve uma leitura boa e o banco está sendo lido de novo (rotina, puxar pra atualizar): o que está na tela
   fica onde está. Antes, o saldo virava esqueleto, o teto virava traço e o recado do Dito sumia e voltava. */
const relendo=()=>S.bank.status==='loading'&&!!S.bank.lidoEm&&S.bank.conta!=null;
/* o recado de quando o banco não veio (Início e "Seu perfil" dizem o mesmo) */
const BMSG={off:'Não deu pra abrir a conexão com o banco agora.',noconn:'Conecte o banco, mande o extrato ou conte o saldo pra eu fazer as contas.',needs_reauth:'A Pluggy recusou a conexão. Confira os códigos.',not_found:'Não achei essa conexão na Pluggy.',network:'A Pluggy não respondeu agora.',pluggy:'A Pluggy deu erro agora.',offline:'Sem internet agora.'};
const bancoMsg=b=>b.warn||BMSG[b.code]||BMSG[b.status]||'Não deu pra ler o banco agora.';
renderBank=function(){const b=S.bank,box=document.getElementById('vBankBox');if(!box)return;const at=b.syncedAt?new Date(b.syncedAt):null,lendo=relendo(),st=lendo?'ok':b.status,mao=b.fonte==='manual';
 /* dois toques no mesmo cartão: ele inteiro abre as movimentações; o nome do banco abre a conta (saldo, cartão, caixinhas e os outros bancos) */
 const sel=`<button type="button" class="vb-sel" data-vpage="saldo" aria-label="${esc((b.inst||'Banco')+'. Ver a conta e os bancos')}"><span>${esc(b.inst||'Banco')}${VI('down',15)}</span></button>`;
 const topo=(t,s0)=>`<div class="vb-t"><span class="lbl">${t}</span>${s0||''}</div>`,pe=(x,y='')=>`<div class="vbar bl">${x}${y}</div>`;
 let h,act='data-vpage="saldo"',lab='Abrir minha conta',cls='';
 if(st==='ok'){
  const ff=frescor(lendo),dentro=ff&&(!ff.acao||b.fonte==='arquivo'&&!ff.warn)?`<span class="vfresh in">${ff.busy?'<i class="vspin" aria-hidden="true"></i>':'<span class="dot" aria-hidden="true"></span>'}${esc(ff.txt)}</span>`:'<span></span>',tx=(S.tx||[]).length>0;
  if(mao){cls=' mao';lab='Saldo que você contou. Abrir minha conta';
   h=topo('Saldo que você contou',`<button type="button" class="vb-sel" data-vact="contar" aria-label="Atualizar o saldo"><span>Atualizar${VI('edit',15)}</span></button>`)+money(b.conta,{k:'saldo'})
    +`<span class="vfresh in${ff&&ff.warn?' velho':''}"><span class="dot" aria-hidden="true"></span>${esc(ff?ff.txt:'')}</span><div class="vb-liga"><span>Sem banco conectado</span><button type="button" data-vact="banco">Conectar ou mandar extrato${VI('next',15)}</button></div>`}
  else{h=topo('Saldo em conta',sel)+(b.semSaldo?'<span class="msg">Falta o saldo de hoje.</span>':money(b.conta,{k:'saldo'}))+pe(dentro,`<span class="mv">${tx?'Movimentações':'Minha conta'}${VI('next',15)}</span>`);if(tx){act='data-vpage="historico"';lab='Ver movimentações'}}}
 else if(st==='loading'||st==='idle')h=topo('Saldo em conta',b.inst?sel:'')+'<span class="sk" aria-label="Atualizando"></span>'+pe('<span>Atualizando os dados do banco…</span>');
 else{const noconn=st==='noconn';cls=noconn?' nova':'';act=noconn?'data-vact="banco"':'data-vact="retry"';lab=noconn?'Começar: conectar o banco, mandar extrato ou contar o saldo':'Banco. Tentar de novo';
  h=topo('Saldo em conta',noconn?'':sel)+`<span class="msg">${esc(bancoMsg(b))}</span><span class="act"><span>${noconn?'Começar'+VI('next',16):'Tentar de novo'+VI('repeat',16)}</span></span>`}
 const f0=frescor(lendo),fr=!mao&&f0&&f0.acao&&(f0.warn||b.fonte!=='arquivo')?frescoHtml(f0):'',key=st+'|'+act+'|'+h+'|'+fr;if(box._k===key)return;box._k=key;
 box.innerHTML=`<section class="vbank vb-casa${cls}" aria-label="${mao?'Saldo que você contou':'Saldo em conta'}"><button type="button" class="vb-all" ${act} aria-label="${lab}"></button>${h}</section>${b.warn&&st==='ok'?`<p class="vnote warn">${esc(b.warn)}</p>`:''}${st==='ok'?fr:''}`;
 V.roll(box)};
/* valor dos cartões do Início: exato, com R$ e centavos menores (o nome acessível vai no botão) */
function vval(n){if(HIDE)return '<strong class="vwv"><span class="cob">••••</span></strong>';const v=Number(n)||0,[p,q]=f2(Math.abs(v)).split(',');
 return `<strong class="vwv${p.length>8?' w2':p.length>6?' w1':''}"><span class="u">${v<0?'−':''}R$</span>${p}<span class="c">,${q}</span></strong>`}
const vlab=n=>HIDE?'valor oculto':brl(n);
const vmeta=(ic,nome)=>`<span class="vwm">${VI(ic,19)}<span>${nome}</span>${VI('next',15)}</span>`;
renderCaps=function(){const box=document.getElementById('vDuo');if(!box)return;if(relendo()&&box._vh)return;const ok=S.bank.status==='ok',t=teto(),pr=ok&&t.pronto;marcaZero(t);
 /* carregando não é Dia Zero: sem leitura do banco, o cartão fica neutro */
 const lab=pr?tetoLab(t):ok?'Lendo o banco…':'Aguardando o banco',cor=!pr?'':t.zero||t.st==='over'?' c':t.st==='fast'?' k':' m';
 const a=`<button type="button" class="vw today${pr&&t.zero?' zero':''}" data-vpage="teto" aria-label="${esc(`Teto de hoje: ${pr?vlab(t.livre):'ainda sem leitura'}. ${lab}`)}">${vmeta('target','Teto de hoje')}${pr?vval(t.livre):'<strong class="vwv">—</strong>'}<span class="vwl${cor}">${pr?'<i></i>':''}${lab}</span></button>`;
 const bi=billInfo(),deb=S.debts.find(d=>d.status!=='quitada'&&mFam(d)[0]==='cartao');let b;
 if(bi&&bi.open>0){const art=deb?mArt(deb).src:'/monstros/fogo/no.webp',due=dueLabel(bi.due),late=bi.due<TODAY;
  b=`<button type="button" class="vw due" ${deb?`data-debt="${esc(deb.id)}"`:'data-vpage="saldo"'} aria-label="${esc(`Fatura: ${vlab(bi.open)}. ${due}`)}">${vmeta('card','Fatura')}${vval(bi.open)}<span class="vwl${late?' c':bi.due===TODAY?' k':''}">${esc(due)}</span><img class="art" src="${art}" alt=""></button>`}
 else{const nx=itemsBetween(pd(TODAY),new Date(NOW.getFullYear(),NOW.getMonth(),NOW.getDate()+30)).filter(x=>!x.done&&x.kind!=='receber'&&!x.plano)[0];
  const quando=nx?(relDay(nx.on)||dayLong(nx.on)).toLowerCase():'';
  b=nx?`<button type="button" class="vw due" ${nx.pg?`data-vpg="${esc(nx.debt)}"`:`data-ag="${esc(nx.id||'')}"`} data-on="${esc(nx.on)}" aria-label="${esc(`Próxima conta: ${vlab(+nx.amount||0)}. ${nx.title}, ${quando}`)}">${vmeta('calendar','Próxima conta')}${vval(+nx.amount||0)}<span class="vwl">${esc(nx.title)} · ${esc(quando)}</span></button>`
   :`<button type="button" class="vw due" data-act="ag">${vmeta('card','Fatura')}<strong class="vwv">—</strong><span class="vwl">${S.bank.status==='ok'?'Nada vencendo agora':'Sem fatura por enquanto'}</span></button>`}
 box.classList.toggle('novo',S.bank.status==='noconn'||S.bank.fonte==='manual');setH(box,a+b)};
function dreamIcon(n){n=String(n||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();return /viag|passag|ferias|trip|japao|bahia|praia|europa|disney/.test(n)?'plane':/carro|moto|bike/.test(n)?'car':/casa|apart|ape|reforma|mudan/.test(n)?'home':/curso|facul|estud/.test(n)?'star':/presente|anivers|casament/.test(n)?'gift':'sonhos'}
function dreamCard(d,attrs){const src=dImg(d),sv=+d.saved||0,ct=+d.cost||0,p=ct?Math.min(100,sv/ct*100):0,pl=plan(d);
 return `<button type="button" class="vdream${src?' vph':''}" ${attrs||`data-dream="${esc(d.id)}"`}>${src?`<img class="vph" src="${esc(src)}" alt="" loading="lazy">`:''}<span class="vbar"><span class="lab">${VI(dreamIcon(d.name),18)} ${pl?cash(Math.ceil(pl.pm),true)+' por mês':ct?'Meta de '+cash(ct,true):'Sem valor ainda'}</span>${VI('upRight',22)}</span><span class="nm">${esc(d.name)}</span>${ct?track(p):''}<span class="vbar"><span>${ct?cash(sv,true)+' de '+cash(ct,true):'Toque pra pôr o valor'}</span><b>${ct&&!HIDE?Math.round(p)+'%':''}</b></span></button>`}
renderDreams=function(){const box=document.getElementById('vDreams');if(!box)return;const ds=S.dreams.filter(d=>!d.done).sort(dOrd);
 let h;if(!S.loaded.dreams)h=`<div class="vdream" style="opacity:.4"></div>`;
 else if(!ds.length)h=`<button type="button" class="vdream add" data-dnew><span class="vdi">${VI('sonhos',22)}</span><span class="vdt"><span class="nm">Seu primeiro sonho</span><small>O que você quer realizar?</small></span>${VI('plus',22)}</button>`;
 else h=ds.map(d=>dreamCard(d)).join('');
 box.classList.toggle('many',ds.length>1);if(setH(box,h))V.fill(box)};
renderDsum=function(){};
const _rc=renderConq;renderConq=function(){_rc();try{const E=CQ.st||cqEval(),box=document.getElementById('vCq');if(!box)return;const tot=E.cnt.b+E.cnt.p+E.cnt.o+E.cnt.l,metal={l:'platina',o:'ouro',p:'prata',b:'bronze'}[['l','o','p','b'].find(t=>E.cnt[t])||'b'];
 const fr={p:'prata',o:'ouro',l:'platina'}[cqFrame(E.lvl.n)]||'';if(document.body.dataset.moldura!==fr){if(fr)document.body.dataset.moldura=fr;else delete document.body.dataset.moldura}
 setH(box,`<button type="button" class="vach" data-conq><img src="/marca/trofeus/d-${metal}-p.webp" alt="" draggable="false"><span><b>Conquistas</b><small>${tot?plural(tot,'troféu','troféus')+' · Nível '+E.lvl.n:'Nível '+E.lvl.n+' · seu primeiro troféu tá perto'}</small></span>${VI('next',20)}</button>`)}catch(x){console.warn('conquistas',x)}};
function itemRow(x){const pay=x.kind!=='receber',deb=x.debt?S.debts.find(d=>d.id===x.debt):S.debts.find(d=>d.status!=='quitada'&&String(d.name).toLowerCase()===String(x.title).toLowerCase());
 const ic=x.bill?'card':!pay?'downLeft':deb?({cartao:'card',financiamento:'car',pessoal:'bank',consignado:'bank',cheque:'bank',carne:'bag',impostos:'bank',contas:'bolt',pessoa:'user'}[mFam(deb)[0]]||'knot'):/luz|energia|agua|internet|celular|telefone|gas/i.test(x.title)?'bolt':/aluguel|condom/i.test(x.title)?'home':'calendar';
 const late=x.on<TODAY&&!x.done&&!x.plano,when=late?'Atrasada · '+dayLong(x.on):x.plano&&!x.done?'Até '+dayLong(x.on):(relDay(x.on)==='Hoje'&&pay?'Vence hoje':relDay(x.on)||dayLong(x.on));
 // pagamento de dívida (parcela, valor do mês ou plano do Dito): abre a página do pagamento
 const attrs=x.pg==='cartao'?'data-vpage="parcelas"':x.pg?`data-vpg="${esc(x.debt)}" data-on="${esc(x.on)}"`:x.id&&x.id!=='_bill'?`data-ag="${esc(x.id)}" data-on="${esc(x.on)}"`:`data-vpage="saldo"`;
 return row(attrs,ic,esc(x.title),`<span class="${late?'vcoral':''}">${esc(when)}${x.sub?' · '+esc(x.sub):''}${x.pix&&!x.done?' · <b class="vmint">vi o Pix</b>':''}${x.done?' · feito':''}</span>`,`<span class="${pay?'':'vmint'}">${pay?cash(+x.amount||0):'+'+cash(+x.amount||0)}</span>`,!pay?'var(--v-mint)':late?'var(--v-coral)':'var(--v-act)')}
renderUpcoming=function(){const box=document.getElementById('vNext');if(!box)return;const to=new Date(NOW);to.setDate(to.getDate()+14);
 const it=itemsBetween(pd(TODAY),to).filter(x=>!x.done).slice(0,4);
 setH(box,!S.loaded.agenda?'<span class="vskl"></span><span class="vskl"></span>':it.length?it.map(itemRow).join(''):row('data-act="ag"','calendar','Nada marcado','Adicionar à agenda','','var(--v-act)'))};
renderRecent=function(){const box=document.getElementById('vTx');if(!box)return;const t=txSorted().slice(0,3);
 setH(box,t.length?t.map(txRow).join(''):S.bank.status==='loading'||S.bank.status==='idle'?'<span class="vskl"></span><span class="vskl"></span><span class="vskl"></span>':`<p class="vempty">${S.bank.status==='noconn'?'Conecte seu banco pra ver as movimentações.':'Sem movimentações por aqui.'}</p>`)};
renderAlerts=function(){renderTops();if(P.key==='avisos'&&document.getElementById('vAvisos'))setH(document.getElementById('vAvisos'),avisosList())};

/* ---------- Agenda ---------- */
let WEEK=false;
renderCal=function(){const {y,m}=S.cal,first=new Date(y,m,1),dim=new Date(y,m+1,0).getDate(),lead=(first.getDay()+6)%7,its=itemsBetween(first,new Date(y,m,dim));
 let out=0,inn=0;its.forEach(x=>x.kind==='receber'?inn+=+x.amount||0:out+=+x.amount||0);
 setH(document.getElementById('vMonth'),`<div class="vinline"><h2>${MESL[m]}</h2><span class="vsmall">${y}</span></div><div class="vinline">${R('data-vmo="-1"','back','Mês anterior')}${R('data-vmo="1"','next','Próximo mês')}</div>`);
 setH(document.getElementById('vStats'),`<div><span>${VI('upRight',18)} A pagar</span><b>${cash(out,true)}</b></div><div><span class="vmint">${VI('downLeft',18)} Entradas</span><b>${cash(inn,true)}</b></div>`);
 const selD=pd(S.cal.sel),selIn=selD.getFullYear()===y&&selD.getMonth()===m,selN=selIn?selD.getDate():1,cells=Math.ceil((dim+lead)/7)*7;
 let h=['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'].map(d=>`<small>${d}</small>`).join('');
 for(let i=0;i<cells;i++){const n=i-lead+1;if(WEEK&&Math.floor(i/7)!==Math.floor((selN+lead-1)/7))continue;if(n<1||n>dim){h+='<i></i>';continue}
  const ds=y+'-'+pad(m+1)+'-'+pad(n),di=its.filter(x=>x.on===ds),pay=di.some(x=>x.kind!=='receber'),rec=di.some(x=>x.kind==='receber'),late=di.some(x=>x.kind!=='receber'&&!x.done&&ds<TODAY);
  h+=`<button type="button" class="${ds===TODAY?'now ':''}${ds===S.cal.sel?'chosen ':''}${ds<TODAY?'past':''}" data-day="${ds}" aria-pressed="${ds===S.cal.sel}" aria-label="${n} de ${MES[m]}${ds===TODAY?', hoje':''}${pay?(late?', conta atrasada':', conta a pagar'):''}${rec?', entrada':''}">${n}<span>${pay?`<i class="${late?'late':''}"></i>`:''}${rec?'<i class="pos"></i>':''}</span></button>`}
 setH(document.getElementById('vCal'),h);
 const wk=document.getElementById('vWeek');wk.classList.toggle('flip',!WEEK);wk.innerHTML=VI('down',18)+(WEEK?'Ver o mês':'Ver a semana');
 const sel=its.filter(x=>x.on===S.cal.sel);
 setH(document.getElementById('vDayHead'),`<h2>${esc(dayLong(S.cal.sel))}</h2>${S.cal.sel===TODAY?'<small>Hoje</small>':`<button type="button" class="vlink" data-vtoday>Hoje</button>`}`);
 setH(document.getElementById('vDay'),panel(sel.length?sel.map(itemRow).join(''):row(`data-vagnew="${esc(S.cal.sel)}"`,'calendar','Dia livre','Adicionar à agenda','','var(--v-act)')))};

/* semana ↔ mês: os dias que continuam na tela deslizam de onde estavam até o lugar novo; os que chegam
   aparecem depois, e os que saem somem por baixo. A altura acompanha, sem esticar as linhas. */
function calFoto(c){const tops={};c.querySelectorAll('button[data-day]').forEach(b=>{tops[b.dataset.day]=b.offsetTop});return {h:c.offsetHeight,tops,html:c.innerHTML,l:c.offsetLeft,t:c.offsetTop,w:c.offsetWidth}}
function calDobra(c,a){if(calm()||!a)return;const h1=c.offsetHeight;if(a.h===h1)return;const D=440,o={duration:D,easing:E_IO};
 const novos=new Set();c.querySelectorAll('button[data-day]').forEach(b=>{const y0=a.tops[b.dataset.day];
  if(y0==null){b.animate([{opacity:0},{opacity:1}],{duration:240,delay:150,easing:'ease-out',fill:'backwards'})}
  else{novos.add(b.dataset.day);if(y0!==b.offsetTop)b.animate([{transform:`translate3d(0,${y0-b.offsetTop}px,0)`},{transform:'none'}],o)}});
 c.style.overflow='hidden';c.animate([{height:a.h+'px'},{height:h1+'px'}],o).finished.catch(()=>{}).then(()=>{c.style.overflow=''});
 if(h1<a.h){/* encolhendo: os dias que saem ficam um instante numa cópia, por baixo, e somem */
  const g=document.createElement('div');g.className='vcal vcalg';g.setAttribute('aria-hidden','true');g.innerHTML=a.html;
  g.querySelectorAll('button[data-day]').forEach(b=>{if(novos.has(b.dataset.day))b.style.visibility='hidden'});g.querySelectorAll('small').forEach(x=>{x.style.visibility='hidden'});
  g.style.cssText=`position:absolute;left:${a.l}px;top:${a.t}px;width:${a.w}px;height:${a.h}px;overflow:hidden;pointer-events:none;z-index:0`;
  c.parentNode.insertBefore(g,c);const fim=()=>g.remove();
  g.animate([{height:a.h+'px'},{height:h1+'px'}],o);g.animate([{opacity:1},{opacity:0}],{duration:190,easing:'ease-out',fill:'forwards'}).finished.then(fim,fim)}}

/* ---------- Dívidas: um personagem por vez ---------- */
const VD={ord:0,id:null,dir:0};
try{VD.ord=+localStorage.getItem('vio-dord')||0}catch{}
const remDv=d=>remOf(d);
function dvList(){const open=(S.debts||[]).filter(d=>d.status!=='quitada'&&remDv(d)>0);
 const sc=d=>(mFuria(d)+1)*(mForma(d)+1),pp=d=>{const t=+d.total||0;return t?Math.min(1,(+d.paid||0)/t):0};
 return VD.ord?[...open].sort((a,b)=>pp(b)-pp(a)||remDv(a)-remDv(b)):[...open].sort((a,b)=>sc(b)-sc(a)||remDv(b)-remDv(a))}
renderTmap=function(){};renderDSort=function(){};
renderDebts=function(){const box=document.getElementById('vDebts');if(!box)return;
 const ds=S.debts||[],open=ds.filter(d=>d.status!=='quitada'),done=ds.filter(d=>d.status==='quitada');
 const rest=open.reduce((a,d)=>a+remDv(d),0),all=ds.reduce((a,d)=>a+(+d.total||0),0),paid=ds.reduce((a,d)=>a+Math.min(+d.paid||0,+d.total||0),0);
 if(!S.loaded.debts){setH(box,'<div class="vskl" style="height:300px;border-radius:26px"></div>');return}
 if(!ds.length){setH(box,`<div class="vbar vsmall" style="margin-top:4px"><span>Total em aberto</span><span>Nenhuma dívida</span></div><div class="vdtotal">${money(0)}</div>
  <div class="vstage" style="grid-template-columns:1fr"><button type="button" class="vmon" data-act="debt" aria-label="Cadastrar uma dívida"><span class="fr"><img src="/monstros/original/no.webp" alt="Nó, um monstro de exemplo"></span></button></div>
  <div class="vdemo"><h2>Cada dívida vira um nó</h2><p>Quanto maior a dívida, mais embolado o nó. Cadastre a primeira e veja ele aparecer aqui.</p>${B('data-act="debt"','Cadastrar dívida','vbtn p')}</div>`);return}
 const list=dvList();let i=list.findIndex(d=>d.id===VD.id);if(i<0){i=0;VD.id=list[0]&&list[0].id}
 const d=list[i];
 const top=`<div class="vbar vsmall" style="margin-top:4px"><span>Total em aberto</span><span>${open.length===1?'1 dívida':open.length+' dívidas'}</span></div><div class="vdtotal">${money(rest,{k:'dtotal',short:true})}</div><div class="vsmall">${cash(paid,true)} pagos de ${cash(all,true)}</div>
  <div class="vseg" role="group" aria-label="Ordem">${['Mais perigoso','Mais perto de cair'].map((l,j)=>B(`data-vdord="${j}" aria-pressed="${VD.ord===j}"`,l,'vpill'+(VD.ord===j?' on':''))).join('')}</div>`;
 let mid='';
 if(d){const f=mFam(d),fo=mForma(d),r=remDv(d),t=+d.total||0,j=mJuros(d),due=dueOf(d),late=mLate(d),hp=t?r/t*100:100,pg=Math.min(+d.paid||0,t);
  mid=`<div class="vstage" id="vStage">${list.length>1?R('data-vdnav="-1"','back','Dívida anterior'):'<span></span>'}<button type="button" class="vmon" data-fu="${mFuria(d)}" data-debt="${esc(d.id)}" aria-label="${esc(mArt(d).nome+', '+d.name+', faltam '+brl(r))}"><span class="fr"><img src="${mArt(d).src}" alt="" draggable="false"></span></button>${list.length>1?R('data-vdnav="1"','next','Próxima dívida'):'<span></span>'}</div>
  ${list.length>1?`<div class="vdots" role="tablist">${list.map((x,k)=>B(`data-vdix="${esc(x.id)}" role="tab" aria-selected="${k===i}"`,'<i></i>',k===i?'on':'','Dívida '+(k+1)+' de '+list.length)).join('')}</div>`:'<div style="height:12px"></div>'}
  <button type="button" class="vdcard vcard" data-debt="${esc(d.id)}"><span class="vbar"><h2>${esc(mArt(d).nome)}<span class="vdlv">${esc(MFORMA[fo])}</span></h2>${VI('upRight',21)}</span>
  <span class="vbar" style="margin-top:12px"><span class="nm">${esc(d.name)}</span><b>${cash(r)}</b></span>${track(hp)}
  <span class="vbar vfine" style="margin-top:9px"><span>${j!=null&&j>0&&!HIDE?mPct(j)+' a.m.':'Faltam '+cash(r,true)}</span><span class="${late?'late':due&&due.on===TODAY?'today':''}">${due?esc(dueLabel(due.on)):''}</span></span>
  ${pg>0?`<span class="paid"><span>Já pago</span><span>${cash(pg)} de ${cash(t)}</span></span>`:''}</button>`}
 else mid=`<p class="vsleep">${open.length?'Tudo em dia por aqui. Os nós que dormem não aparecem na arena.':'Nenhuma dívida em aberto. Bom demais.'}</p>`;
 const sleeping=open.filter(x=>!list.includes(x));
 const foot=(sleeping.length?head('Em dia')+panel(sleeping.map(x=>row(`data-debt="${esc(x.id)}"`,'knot',esc(x.name),'Em dia · '+esc(mArt(x).nome),cash(remDv(x),true),'var(--v-act)')).join('')):'')
  +(done.length?head('Desatadas')+panel(done.map(x=>row(`data-debt="${esc(x.id)}"`,'checkBadge',esc(x.name),'Quitada',cash(+x.total||0,true),'var(--v-mint)')).join(''),'vpaid'):'');
 const k=[HIDE,VD.ord,d&&d.id,d&&mArt(d).key,d&&remDv(d),list.map(x=>x.id+remDv(x)).join(),rest,paid,all,done.length,sleeping.length].join('|');
 if(box._k===k)return;const prev=box._k;box._k=k;
 /* o nó que sai parte de onde estava (inclusive no meio do arrasto) e o que entra chega pelo outro lado.
    O movimento da troca fica na moldura (.fr); o respirar fica na imagem, então um não atropela o outro. */
 const oldFr=VD.dir&&!calm()?box.querySelector('.vmon .fr'):null,oldIm=oldFr&&oldFr.querySelector('img');let sai=null;
 if(oldIm){const st0=box.querySelector('#vStage'),tr=oldFr.style.transform;oldFr.style.transform='none';const r=oldFr.getBoundingClientRect(),sr=st0.getBoundingClientRect();oldFr.style.transform=tr;
  if(r.width)sai={l:r.left-sr.left,t:r.top-sr.top,w:r.width,h:r.height,src:oldIm.src,tr:tr&&tr!=='none'?tr:'translate3d(0,0,0)'}}
 const oldOn=VD.dir&&!calm()?[...box.querySelectorAll('.vdots button')].findIndex(b=>b.classList.contains('on')):-1;
 box.innerHTML=top+mid+foot;box._vh=null;
 if(sai){const st=box.querySelector('#vStage');if(st){const g=document.createElement('img');g.src=sai.src;g.alt='';g.className='vmghost';g.style.cssText=`position:absolute;left:${sai.l}px;top:${sai.t}px;width:${sai.w}px;height:${sai.h}px;object-fit:contain;pointer-events:none;z-index:0`;st.appendChild(g);
  const a=an(g,[{transform:sai.tr,opacity:1},{transform:`translate3d(${-VD.dir*58}%,0,0) scale(.8)`,opacity:0}],{duration:300,easing:E_OUT,fill:'forwards'}),fim=()=>g.remove();if(a)a.finished.then(fim,fim);else fim()}}
 if(prev&&VD.dir&&!calm()){const fr=box.querySelector('.vmon .fr');an(fr,[{transform:`translate3d(${VD.dir*52}%,0,0) scale(.84)`},{transform:'none'}],{duration:560,easing:SPRING});an(fr,[{opacity:0},{opacity:1}],{duration:220,easing:'ease-out'});
  an(box.querySelector('.vdcard'),[{opacity:.25,transform:`translate3d(${VD.dir*18}px,0,0)`},{opacity:1,transform:'none'}],{duration:340,easing:E_OUT});
  /* a bolinha da vez estica; a de antes encolhe */
  const ds=[...box.querySelectorAll('.vdots button')],on=ds.findIndex(b=>b.classList.contains('on'));
  if(on>=0&&on!==oldOn){an(ds[on].firstElementChild,[{width:'6px',backgroundColor:'#ffffff3b'},{width:'18px',backgroundColor:'#ceb7ff'}],{duration:450,easing:SPRING});an(ds[oldOn]&&ds[oldOn].firstElementChild,[{width:'18px',backgroundColor:'#ceb7ff'},{width:'6px',backgroundColor:'#ffffff3b'}],{duration:320,easing:E_OUT})}}
 VD.dir=0;V.roll(box);V.fill(box)};
renderArena=function(){};
function dvGo(step){const list=dvList();if(list.length<2)return;let i=list.findIndex(d=>d.id===VD.id);i=(i+step+list.length)%list.length;VD.id=list[i].id;VD.dir=step>0?1:-1;hap('sel');renderDebts()}

/* ---------- páginas: pilha, título, voltar e gesto da borda ---------- */
const sh=document.getElementById('sheet'),sb=document.getElementById('sheetBody'),scrim=document.getElementById('scrim');
const P={stack:[],key:null,title:'',reopen:null,next:null,replay:false};
const open0=openSheet,close0=closeSheet;
function nav(fn,title,keyF,post){const w=function(...a){P.next={title:typeof title==='function'?title(...a):title,key:keyF?keyF(...a):(typeof title==='function'?title(...a):title),reopen:()=>w(...a)};const r=fn.apply(this,a);P.next=null;if(post)try{post(...a)}catch(x){console.warn(x)}return r};return w}
function chrome(){const meta=P;let bar=sb.querySelector('.shbar');let right='';const primary=[];
 if(bar){const btns=[...bar.querySelectorAll('button')];
  for(const b of btns){if(b.hasAttribute('data-close'))continue;
   if(b.classList.contains('yel')){primary.push(b);continue}
   b.classList.remove('glass');b.classList.add('vlink');b.removeAttribute('style');right=right||b}
  const form=bar.closest('form');bar.remove();
  if(primary.length){const box=document.createElement('div');box.className='vbottom';primary.forEach(b=>{b.classList.remove('glass');b.classList.add('vbtn','p');b.removeAttribute('style');box.appendChild(b)});(form||sb).appendChild(box)}}
 const ft=sb.querySelector('.ftitle');const title=meta.title||'';
 const n=document.createElement('div');n.className='vnav';
 n.innerHTML=`<button type="button" class="vr" data-vback aria-label="Voltar">${VI('back',22)}</button><strong>${esc(title)}</strong><span class="sp"></span>`;
 if(right){n.querySelector('.sp').replaceWith(right)}else if(meta.right){n.querySelector('.sp').outerHTML=meta.right}
 sb.prepend(n);
 if(ft&&ft.textContent.trim()===title)n.style.setProperty('--nt','0');
 n._ft=ft&&ft.textContent.trim()===title?ft:null;
 sb.querySelectorAll('.bigbtn').forEach(b=>{if(!b.classList.contains('yel'))b.classList.add('s')});
 // forms antigos: botão principal no fim e campos em coluna
 sb.querySelectorAll('.del[data-close]:not(.red)').forEach(b=>b.remove())}
function navScroll(){const n=sb.querySelector(':scope>.vnav');if(!n)return;const y=sh.scrollTop;n.style.setProperty('--nb',String(Math.min(1,y/24)));
 if(n._ft){const r=n._ft.getBoundingClientRect();n.style.setProperty('--nt',r.bottom<70?'1':'0')}}
sh.addEventListener('scroll',navScroll,{passive:true});
/* a cópia de uma página que passa por baixo ou por cima fica no ponto em que a pessoa estava, com o que é preso no
   alto no lugar certo: o cabeçalho; em "Seu perfil", onde ele rola junto, a barra de abas e a faixa do relógio */
function prende(inner,y){inner.style.transform=`translateY(${-y}px)`;const n=inner.querySelector('.vnav'),ab=inner.querySelector('.vpf-nav'),mc=inner.querySelector('.vpf-marca'),cp=inner.querySelector('.vpf-capa');
 if(!ab||!mc){if(n)n.style.transform=`translateY(${y}px)`;return}
 if(cp)cp.style.transform=`translateY(${y}px)`;
 if(getComputedStyle(ab).position==='sticky')ab.style.transform=`translateY(${Math.max(0,y-(mc.getBoundingClientRect().top-inner.getBoundingClientRect().top))}px)`}
function ghost(){const g=document.createElement('div');g.className='vghost';const inner=document.createElement('div');inner.innerHTML=sb.innerHTML;g.appendChild(inner);
 const cs=sb.querySelectorAll('canvas');if(cs.length)inner.querySelectorAll('canvas').forEach((c,i)=>{try{c.width=cs[i].width;c.height=cs[i].height;c.getContext('2d').drawImage(cs[i],0,0)}catch{}}); // canvas não vem no HTML: o desenho é copiado
 document.body.appendChild(g);prende(inner,sh.scrollTop);return g}
function anim(el,kf,o){if(!el||calm())return Promise.resolve();try{return el.animate(kf,o).finished.catch(()=>{})}catch{return Promise.resolve()}}
const TRANS=/Conferindo a conexão…|Criando o convite…|Carregando…/;
openSheet=function(html,glow){const was=sh.classList.contains('on'),replay=P.replay;P.replay=false;
 if(was&&!replay&&!P.next){open0(html,glow);chrome();V.fill(sb);navScroll();P.trans=TRANS.test(String(html));return}
 if(was&&!replay&&P.trans&&P.next){const m=P.next;P.next=null;P.trans=false;open0(html,glow);Object.assign(P,{key:m.key,title:m.title,reopen:m.reopen});chrome();sh.scrollTop=0;V.fill(sb);navScroll();return}
 const meta=P.next||{title:'',key:null,reopen:null};P.next=null;P.trans=TRANS.test(String(html));
 if(was&&!replay){
  if(meta.key&&meta.key===P.key){open0(html,glow);P.title=meta.title;P.reopen=meta.reopen||P.reopen;chrome();V.fill(sb);navScroll();return}
  const at=meta.key?P.stack.findIndex(e=>e.key===meta.key):-1;
  if(at>=0){const g=ghost();P.stack=P.stack.slice(0,at);open0(html,glow);Object.assign(P,{key:meta.key,title:meta.title,reopen:meta.reopen});chrome();sh.scrollTop=0;popAnim(g);return}
  const g=ghost();P.stack.push({key:P.key,title:P.title,reopen:P.reopen,html:sb.innerHTML,y:sh.scrollTop});
  open0(html,glow);Object.assign(P,{key:meta.key,title:meta.title,reopen:meta.reopen});chrome();sh.scrollTop=0;navScroll();pushAnim(g);return}
 open0(html,glow);
 if(!replay){P.stack=[];Object.assign(P,{key:meta.key,title:meta.title,reopen:meta.reopen});document.body.classList.add('vpaged');hap('leve')}
 else Object.assign(P,{key:meta.key||P.key,title:meta.title||P.title,reopen:meta.reopen||P.reopen});
 chrome();navScroll();
 if(!replay){V.cascade([...sb.children].slice(1),{dist:14,dur:420,delay:90})}
 V.fill(sb);V.roll(sb)};
function pushAnim(g){sh.style.zIndex='43';
 Promise.all([anim(sh,[{transform:'translate3d(100%,0,0)'},{transform:'none'}],{duration:T.page,easing:E_NAV}),
  anim(g,[{transform:'none',filter:'brightness(1)'},{transform:'translate3d(-24%,0,0)',filter:'brightness(.55)'}],{duration:T.page,easing:E_NAV,fill:'forwards'})]).then(()=>{g.remove();sh.style.zIndex=''});
 V.fill(sb);hap('leve')}
function popAnim(g){g.style.zIndex='44';g.style.boxShadow='-30px 0 60px #00000080';
 Promise.all([anim(sh,[{transform:'translate3d(-24%,0,0)',filter:'brightness(.55)'},{transform:'none',filter:'brightness(1)'}],{duration:400,easing:E_NAV}),
  anim(g,[{transform:'none'},{transform:'translate3d(100%,0,0)'}],{duration:400,easing:E_NAV,fill:'forwards'})]).then(()=>g.remove());
 V.fill(sb);V.roll(sb)}
function back(){if(!P.stack.length){closeSheet();return}const e=P.stack.pop(),g=ghost();
 P.replay=true;P.next=null;
 if(e.reopen){P.next={title:e.title,key:e.key,reopen:e.reopen};try{e.reopen()}catch(x){console.warn(x);P.replay=false}}
 if(P.replay||!e.reopen){P.replay=false;sb.innerHTML=e.html;Object.assign(P,{key:e.key,title:e.title,reopen:e.reopen})}
 P.key=e.key;P.title=e.title;P.reopen=e.reopen;sh.scrollTop=e.y||0;navScroll();popAnim(g);hap('leve')}
closeSheet=function(){if(!sh.classList.contains('on')){close0();return}
 const done=()=>{close0();P.stack=[];P.key=null;P.title='';P.reopen=null;sh.style.transform='';sh.style.transition='';scrim.style.opacity=''};
 document.body.classList.remove('vpaged');done()};
/* qualquer caminho que feche a página (inclusive os antigos) deixa o app no lugar */
new MutationObserver(()=>{if(!sh.classList.contains('on')){if(document.body.classList.contains('vpaged'))document.body.classList.remove('vpaged');P.stack=[];P.key=null;P.title='';P.reopen=null}}).observe(sh,{attributes:true,attributeFilter:['class']});
scrim.onclick=()=>closeSheet();
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&sh.classList.contains('on')&&!document.body.classList.contains('onb')){e.stopPropagation();back()}});
/* gesto: puxar da borda esquerda volta (como no iPhone) */
let G=null;
sh.addEventListener('touchstart',e=>{if(!sh.classList.contains('on')||e.touches.length>1)return;const t=e.touches[0];if(t.clientX>26)return;
 G={x0:t.clientX,y0:t.clientY,x:t.clientX,t:performance.now(),v:0,on:false,w:sh.offsetWidth}},{passive:true});
sh.addEventListener('touchmove',e=>{if(!G)return;const t=e.touches[0],dx=t.clientX-G.x0,dy=t.clientY-G.y0;
 if(!G.on){if(Math.abs(dy)>Math.abs(dx)&&Math.abs(dy)>8){G=null;return}if(dx<8)return;G.on=true;sh.classList.add('drag');
  G.under=P.stack.length?(()=>{const e=P.stack[P.stack.length-1],g=document.createElement('div');g.className='vghost';g.style.zIndex='40';const i=document.createElement('div');i.innerHTML=e.html;g.appendChild(i);document.body.appendChild(g);prende(i,e.y||0);return g})():null;
  if(G.under){document.body.classList.remove('vpaged')}}
 e.preventDefault();const now=performance.now();G.v=(t.clientX-G.x)/Math.max(1,now-G.t);G.x=t.clientX;G.t=now;
 const x=Math.max(0,dx),k=x/G.w;sh.style.transform=`translate3d(${x}px,0,0)`;
 if(G.under){G.under.style.transform=`translate3d(${-24*(1-k)}%,0,0)`;G.under.style.filter=`brightness(${.55+.45*k})`}
 else{scrim.style.opacity=String(.5*(1-k));document.querySelector('.app').style.transform=`translate3d(${-24*(1-k)}%,0,0)`;const dk=document.querySelector('.vdock');if(dk)dk.style.transform=`translate3d(${-24*(1-k)}%,0,0)`}},{passive:false});
function release(){if(!G)return;const g=G;G=null;if(!g.on)return;sh.classList.remove('drag');const x=g.x-g.x0,go=x>g.w*.33||g.v>.45;
 const app=document.querySelector('.app'),dk=document.querySelector('.vdock');
 if(go){hap('leve');
  if(g.under){anim(sh,[{transform:`translate3d(${x}px,0,0)`},{transform:'translate3d(100%,0,0)'}],{duration:260,easing:E_OUT}).then(()=>{const u=g.under;sh.style.transform='';P.stack.length&&(()=>{const e=P.stack.pop();P.replay=true;if(e.reopen){P.next={title:e.title,key:e.key,reopen:e.reopen};try{e.reopen()}catch{P.replay=false}}if(P.replay||!e.reopen){P.replay=false;sb.innerHTML=e.html}P.key=e.key;P.title=e.title;P.reopen=e.reopen;sh.scrollTop=e.y||0;navScroll()})();document.body.classList.add('vpaged');setTimeout(()=>u.remove(),30)})}
  else{sh.style.transition=`transform 280ms ${E_OUT}`;sh.style.transform='translate3d(100%,0,0)';scrim.style.transition=`opacity 280ms ${E_OUT}`;scrim.style.opacity='0';
   if(app){app.style.transition=`transform 280ms ${E_OUT}`;app.style.transform=''}if(dk){dk.style.transition=`transform 280ms ${E_OUT}`;dk.style.transform=''}
   setTimeout(()=>{close0();document.body.classList.remove('vpaged');P.stack=[];P.key=null;sh.style.transition='';sh.style.transform='';scrim.style.transition='';scrim.style.opacity='';if(app){app.style.transition='';app.style.transform=''}if(dk){dk.style.transition='';dk.style.transform=''}},290)}}
 else{anim(sh,[{transform:`translate3d(${x}px,0,0)`},{transform:'none'}],{duration:420,easing:SPRING}).then(()=>{sh.style.transform=''});
  if(g.under){anim(g.under,[{transform:g.under.style.transform},{transform:'translate3d(-24%,0,0)'}],{duration:300,easing:E_OUT}).then(()=>g.under.remove());document.body.classList.add('vpaged')}
  else{scrim.style.opacity='';if(app){app.animate([{transform:app.style.transform},{transform:'translate3d(-24%,0,0)'}],{duration:300,easing:E_OUT});app.style.transform=''}if(dk){dk.style.transform=''}}
  sh.style.transform=''}}
sh.addEventListener('touchend',release);sh.addEventListener('touchcancel',release);

/* títulos das páginas antigas (e a chave de cada uma na pilha) */
debtView=nav(debtView,'Detalhes da dívida',id=>'debt:'+id,id=>{const d=S.debts.find(x=>x.id===id);if(!d)return;const done=d.status==='quitada',r=Math.max(0,(+d.total||0)-(+d.paid||0));
 const amt=sb.querySelector('.damt');if(amt){const w=document.createElement('div');w.className='vdamt';w.innerHTML=money(done?+d.total||0:r,{k:'debt'+id});amt.replaceWith(w)}
 const nm=sb.querySelector('.dname'),due=dueOf(d),late=!done&&mLate(d);
 if(nm&&!sb.querySelector('.vdmeta'))nm.insertAdjacentHTML('beforebegin',`<div class="vdmeta"><span>${done?'Quitada':late?'Atrasada':'Em aberto'}</span>${done?`<span class="vchip ok">${VI('checkBadge',15)}Desatada</span>`:due?`<span class="vchip${late?' c':due.on===TODAY?' k':''}">${esc(dueLabel(due.on))}</span>`:''}</div>`);
 sb.querySelectorAll('.dsub').forEach(p=>{if(/^Próximo pagamento/.test(p.textContent))p.remove()});
 V.roll(sb)});
debtEdit=nav(debtEdit,id=>id?'Editar dívida':'Nova dívida',id=>'debtedit:'+(id||'new'),id=>{const ft=sb.querySelector('.ftitle'),d=id&&S.debts.find(x=>x.id===id);if(ft){ft.textContent=d?d.name:'O que você deve?';ft.insertAdjacentHTML('afterend',`<p class="vlead" style="margin-top:6px">${d?'Confira os dados antes de salvar.':'Conta, cartão, empréstimo ou alguém. Cada uma vira um nó.'}</p>`)}const n=sb.querySelector(':scope>.vnav');if(n){n.style.setProperty('--nt','1');n._ft=null}});
agSheet=nav(agSheet,id=>id?'Compromisso':'Novo compromisso',(id,on)=>'ag:'+(id||'new'),id=>{const ft=sb.querySelector('.ftitle');if(ft&&!id){ft.textContent='O que vem por aí?';const n=sb.querySelector(':scope>.vnav');if(n){n.style.setProperty('--nt','1');n._ft=null}}});
splitSheet=nav(splitSheet,'Dividir entrada',()=>'split');
boardSheet=()=>irAba('sonhos'); // o quadro dos sonhos virou a aba Sonhos
dreamView=nav(dreamView,'Meu sonho',id=>'dream:'+id,id=>{const d=S.dreams.find(x=>x.id===id);if(!d)return;const amt=sb.querySelector('.damt');if(amt){const w=document.createElement('div');w.className='vdamt';w.innerHTML=money(+d.cost||0,{short:true});amt.replaceWith(w)}});
dreamEdit=nav(dreamEdit,id=>id?'Editar sonho':'Novo sonho',id=>'dreamedit:'+(id||'new'),id=>{const ft=sb.querySelector('.ftitle');if(ft&&!id){ft.insertAdjacentHTML('beforebegin',`<div class="vwish">${VI('sonhos',38)}</div>`);ft.textContent='O que você quer realizar?';const n=sb.querySelector(':scope>.vnav');if(n){n.style.setProperty('--nt','1');n._ft=null}}});
conqSheet=nav(conqSheet,'Conquistas',()=>'conq');
perfilSheet=nav(perfilSheet,'Dados e respostas',()=>'perfil');
paywall=nav(paywall,'Desatou Plus',()=>'paywall');
if(typeof webBankSheet==='function'){webBankSheet=nav(webBankSheet,'Banco conectado',()=>'bank');webBankForm=nav(webBankForm,'Conectar o banco',()=>'bankform')}
if(typeof webPushSheet==='function')webPushSheet=nav(webPushSheet,'Notificações',()=>'push');
if(typeof webCuidSheet==='function')webCuidSheet=nav(webCuidSheet,'Gasto em cuidado',()=>'cuid');
if(typeof webInviteSheet==='function')webInviteSheet=nav(webInviteSheet,'Convidar alguém',()=>'invite');
if(typeof webKeySheet==='function')webKeySheet=nav(webKeySheet,'Chave de acesso',()=>'key');
if(typeof webDataSheet==='function')webDataSheet=nav(webDataSheet,'Cópia dos seus dados',()=>'data');

/* ---------- páginas novas ---------- */
function V_page(key,title,html,o={}){P.next={title,key,reopen:o.reopen||null,right:o.right||''};openSheet(html);
 if(o.right){const n=sb.querySelector(':scope>.vnav'),sp=n&&n.querySelector('.sp');if(sp)sp.outerHTML=o.right}}

const PG={};
const cardBox=(c,bi,nome)=>`<div class="vcard">${nome?`<small class="vsmall" style="display:block;margin-bottom:8px">${esc(nome)}</small>`:''}<div class="vbar"><h3 style="margin:0;font-size:18px;font-weight:590">${cash(c.used)}</h3><span class="vsmall">de ${cash(c.limit,true)}</span></div>${track(c.limit?c.used/c.limit*100:0)}<small class="vsmall" style="display:block;margin-top:10px">Limite disponível de ${cash(Math.max(0,c.limit-c.used))}</small>${bi&&bi.open>0?`<small class="vsmall" style="display:block;margin-top:4px">Fatura de ${cash(bi.open)} · ${esc(dueLabel(bi.due).toLowerCase())}</small>`:''}</div>`;
const cardNome=c=>(!/^cart[aã]o/i.test(c.nome||'')&&c.nome?c.nome:'Cartão')+(multiBank()&&c.inst&&!(c.nome||'').toLowerCase().includes(String(c.inst).toLowerCase())?' · '+c.inst:'');
const bankSub=y=>y.arquivo?esc((y.tipo==='cartao'?'Cartão · ':'')+'Extrato até '+(y.ate?diaMes(y.ate):'—')):y.problema==='expirou'?'<span class="vcoral">A conexão expirou · reconecte no Pluggy Passport</span>':y.problema==='fora'?'<span class="vcoral">Não respondeu agora</span>':y.cartoes.length?(y.cartoes.length>1?'Conta e '+y.cartoes.length+' cartões':'Conta e cartão'):'Conta';
PG.saldo=function(){const b=S.bank,ok=b.status==='ok',used=+b.cardUsed||0,lim=+b.cardLimit||0,bi=billInfo(),deb=S.debts.find(d=>d.status!=='quitada'&&mFam(d)[0]==='cartao'),multi=multiBank(),cards=b.cards||[],bills=typeof billsInfo==='function'?billsInfo():[];
 if(ok&&b.fonte==='manual'&&PG.manual){PG.manual();return}
 const f=frescor(),so=b.fonte==='arquivo';
 const cartao=cards.length>1?head('Cartões de crédito',deb?`data-debt="${esc(deb.id)}"`:bi?`data-vpage="historico"`:'','Ver fatura')+cards.map(c=>cardBox(c,bills.find(x=>x.acc===c.id),cardNome(c))).join('')
  :lim||used?head('Cartão de crédito',deb?`data-debt="${esc(deb.id)}"`:bi?`data-vpage="historico"`:'','Ver fatura')+cardBox({used,limit:lim},bi):'';
 V_page('saldo','Minha conta',`<div class="vbank" style="padding-bottom:19px"><div class="vbar"><b style="font-size:17px">${multi?(so?'Seus extratos':'Seus bancos'):esc(b.inst||'Banco')}</b>${VI(so?'doc':'bank',25)}</div><div style="margin-top:20px" class="lbl">Saldo em conta${multi?' · somando '+b.bancos.filter(y=>y.dados).length+' bancos':''}</div>${ok?money(b.conta,{k:'saldo2'}):'<span class="sk"></span>'}<div class="vinline" style="font-size:13px"><span class="dot"${f&&f.warn?' style="background:var(--v-coral)"':''}></span>${ok?esc(f?f.txt:'Atualizado'):b.status==='loading'?'Atualizando…':'Sem leitura do banco'}</div></div>
 ${b.warn&&ok?`<p class="vnote warn">${esc(b.warn)}</p>`:''}${ok&&f&&f.acao?`<div class="vacts">${B(`data-vact="${f.acao}"`,(f.acao==='extrato'?VI('doc',20):VI('repeat',20))+esc(f.acao==='extrato'?'Mandar extrato novo':f.lab),'vbtn s')}</div>`:''}
 ${multi?head('Bancos','data-vpage="bancos"','Gerenciar')+panel(b.bancos.map((y,i)=>row(`data-vbanco="${esc(y.id)}"`,y.arquivo?'doc':'bank',esc(y.arquivo?y.nome:y.inst),bankSub(y),y.tipo==='cartao'?cash(y.cartoes[0]?y.cartoes[0].used:0,true):y.dados?cash(y.conta,true):'—',y.problema?'var(--v-coral)':'var(--v-act)')).join('')):''}
 ${ok&&b.diario&&PG.meuPluggy?panel(row('data-vact="meupluggy"','repeat','Buscar dado novo agora','O Pluggy Passport busca no banco 1 vez por dia'),''):''}
 ${cartao}
 ${so?panel(row('data-vpage="bancos"','doc','Extratos',esc(b.n>1?b.n+' contas':(b.bancos[0]||{}).nome||'Extrato'),''),''):panel(row(GW?'data-vpage="bancos"':'data-vpage="banco"','coins','Caixinhas',multi?'Somando os bancos':esc(b.inst||'Banco'),b.caix==null?'…':cash(b.caix,true)),'')}
 ${PG.assinRow?PG.assinRow():''}
 ${head('Últimas movimentações','data-vpage="historico"','Ver todas')}${panel(txSorted().slice(0,3).map(txRow).join('')||'<p class="vempty">Sem movimentações ainda.</p>')}`,{reopen:PG.saldo,right:eyeBtn()})};
/* bancos conectados: até 3 (1 no grátis), só leitura */
PG.bancos=function(){if(!GW){PG.saldo();return}const b=S.bank,list=b.bancos||[];
 if(!list.length){(async()=>{let info=null;try{info=await GW.api('bank/config')}catch(x){toast(x.code==='offline'?'Sem internet agora.':'Não deu pra conferir agora.');return}
  if(!info||!info.connected){PG.conectar?PG.conectar():webBankForm();return}
  bancosPage(info.banks.map(x=>({id:x.itemId,inst:x.institution||'Banco',dados:false,problema:'',cartoes:[],conta:0,caix:null,soNome:true})))})();return}
 bancosPage(list)};
function bancosPage(list){const pl=list.filter(y=>!y.arquivo),ar=list.filter(y=>y.arquivo),n=pl.length,max=typeof BANK_MAX!=='undefined'?BANK_MAX:3,free=isFree(),cheio=n>=max;
 const linha=y=>row(y.soNome?'':`data-vbanco="${esc(y.id)}"`,y.arquivo?'doc':'bank',esc(y.arquivo?y.nome:y.inst),y.soNome?(S.bank.status==='loading'?'Atualizando…':'Sem leitura agora'):bankSub(y),y.tipo==='cartao'?cash(y.cartoes[0]?y.cartoes[0].used:0,true):y.dados&&!y.semSaldo?cash(y.conta,true):'',y.problema?'var(--v-coral)':'var(--v-mint)',!y.soNome);
 const topo=x=>x.replace('class="vpanel "','class="vpanel" style="margin-top:16px"');
 V_page('bancos',n&&ar.length?'Bancos e extratos':n>1?'Bancos conectados':n?'Banco conectado':ar.length>1?'Extratos':'Extrato',`${n?`<p class="vsmall" style="margin:2px 2px 0">${n} de ${max} bancos conectados${free?' · no grátis cabe 1':''}</p>${topo(panel(pl.map(linha).join(''),''))}`:''}
 ${ar.length?`${n?head('Extratos'):''}${n?panel(ar.map(linha).join(''),''):topo(panel(ar.map(linha).join(''),''))}<p class="vfine" style="margin:10px 2px 0">Extrato em arquivo não conta no limite de bancos.</p>`:''}
 ${cheio?`<p class="vfine" style="margin:14px 2px 0">Você já conectou ${max} bancos, o máximo.</p>`:''}
 <div class="vnotice"><p style="margin:0">${n?'Só leitura, pela Pluggy. Eu leio saldo, cartão, fatura, caixinhas e movimentações. ':'Eu leio o extrato aqui no celular e guardo só as movimentações. '}Não faço Pix, pagamento nem transferência.</p></div>
 <p class="vfine" style="margin:12px 2px 0">Pix entre contas suas e pagamento de fatura não contam como gasto nem como entrada.</p>
 ${n?`${head('Acesso da Pluggy')}${panel(row('id="wbSwap"','key','Trocar os códigos','Client ID e Client Secret'))}
 <button type="button" class="del red" id="wbOff">${n>1?'Desconectar todos os bancos':'Desconectar o banco'}</button>`:''}
 <div class="vbottom">${B('data-vpage="conectar"',VI('plus',20)+(n?'Adicionar banco ou extrato':'Conectar banco ou mandar extrato'),'vbtn p')}</div>`,{reopen:PG.bancos,right:n?R('id="wbRef"','repeat','Atualizar agora'):''})}
PG.banco=function(id){const y=(S.bank.bancos||[]).find(x=>x.id===id);if(!y){PG.bancos();return}
 if(y.arquivo&&PG.extratoConta){PG.extratoConta(y);return}
 const bills=typeof billsInfo==='function'?billsInfo():[],tx=txSorted().filter(t=>t.connection_id===id).slice(0,3),n=(S.bank.bancos||[]).length;
 V_page('banco:'+id,y.inst,`<div class="vbank" style="padding-bottom:19px"><div class="vbar"><b style="font-size:17px">${esc(y.inst)}</b>${VI('bank',25)}</div><div style="margin-top:20px" class="lbl">Saldo em conta</div>${y.dados?money(y.conta,{k:'bk'+id}):'<span class="vsmall">Sem leitura agora</span>'}</div>
 ${y.problema?`<p class="vnote warn">${y.problema==='expirou'?'A conexão expirou. Reconecte no Pluggy Passport.':'Não respondeu agora. Tenta atualizar daqui a pouco.'}</p>`:''}
 ${y.cartoes.length?head(y.cartoes.length>1?'Cartões de crédito':'Cartão de crédito')+y.cartoes.map(c=>cardBox(c,bills.find(x=>x.acc===c.id),y.cartoes.length>1?c.nome:'')).join(''):''}
 ${panel(row('','coins','Caixinhas','',y.caix==null?'…':cash(y.caix,true),'var(--v-act)',false),'')}
 ${head('Últimas movimentações')}${panel(tx.map(txRow).join('')||'<p class="vempty">Sem movimentações ainda.</p>')}
 <button type="button" class="del red" data-vbtirar="${esc(id)}">${n>1?'Tirar este banco do app':'Desconectar o banco'}</button>`,{reopen:()=>PG.banco(id),right:eyeBtn()})};
if(typeof webBankSheet==='function')webBankSheet=function(){PG.bancos()};
/* reiniciar o app do zero: só a dona, pra testar o primeiro acesso até o lançamento */
PG.reiniciar=function(){if(!GW||!(GW.role&&GW.role()==='owner'))return;
 V_page('reiniciar','Reiniciar o app',`<div class="vnotice"><p style="margin:0">Só você vê esta opção. Serve pra testar o app do zero até o lançamento.</p></div>
 <p class="vsmall" style="margin:16px 2px 0;font-size:15px;line-height:1.45">Apaga tudo desta conta e abre o primeiro acesso de novo: dívidas, sonhos, agenda, conversa, avisos, conquistas, fotos e respostas.</p>
 <div class="vpanel" style="margin-top:16px"><label class="vrow" style="cursor:pointer">${icon('bank','var(--v-mint)')}<span class="info"><strong>Desconectar o banco também</strong><small>Desligado, o banco continua conectado</small></span><input type="checkbox" class="sw" id="vrBank" checked></label></div>
 ${panel(row('id="wdExp"','download','Baixar uma cópia antes','O que tem hoje, num arquivo'),'').replace('class="vpanel "','class="vpanel" style="margin-top:12px"')}
 <p class="vfine" style="margin:14px 2px 0">A chave de acesso e as notificações continuam. Não dá pra desfazer.</p>
 <div class="vbottom"><button type="button" class="del red" data-vreset style="margin:0">Reiniciar do zero</button></div>`,{reopen:PG.reiniciar})};
PG.bancoNovo=function(){const pl=(S.bank.bancos||[]).filter(x=>!x.arquivo);if(!pl.length&&typeof webBankForm==='function'){webBankForm();return}
 if(isFree()&&pl.length>=(typeof BANK_FREE!=='undefined'?BANK_FREE:1)){paywall('bancos');return}
 V_page('bnovo','Outro banco',`<p class="vsmall" style="margin:2px 2px 24px">O acesso da Pluggy é o mesmo que você já conectou. Só muda o Item ID: cada banco tem o seu.</p>
 ${GBK.passos('vb')}
 <p class="vfine" style="margin:0 2px">Os códigos ficam só no seu espaço. Não mande pra ninguém, nem numa conversa.</p>
 <div class="vbottom">${B('id="vbAdd"','Conectar banco','vbtn p')}</div>`,{reopen:PG.bancoNovo})};
/* mostrador do teto: 57 traços num arco de 244°, acesos até o que ainda dá pra gastar hoje, e um marcador nesse ponto.
   Com os valores escondidos, nenhum traço acende e o marcador some */
function tetoArc(ratio,on){const N=57,k=on&&!HIDE?Math.round((N-1)*Math.max(0,Math.min(1,ratio||0))):-1;let m='';
 const pt=(i,r)=>{const a=(-122+i*244/(N-1))*Math.PI/180;return [(165+Math.sin(a)*r).toFixed(1),(154-Math.cos(a)*r).toFixed(1)]};
 for(let j=0;j<N;j++){const big=j%7===0,a=pt(j,142),b=pt(j,142-(big?20:14));
  m+=`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${j<k?`hsl(${(255+13*j/N).toFixed(1)} 99% ${(68+22*j/N).toFixed(1)}%)`:big?'#655e73':'#403b4c'}"/>`}
 const p=k<0?null:pt(k,134);
 return `<svg viewBox="0 0 330 240" aria-hidden="true"><g stroke-width="5.2" stroke-linecap="round">${m}</g>${p?`<g class="pin" transform="translate(${p[0]} ${p[1]})"><circle r="15" opacity=".17" fill="currentColor"/><circle r="8.8" fill="currentColor"/><circle r="4.4" fill="#221b30"/></g>`:''}</svg>`}
const cashS=n=>(Number(n)||0)<0?(HIDE?'••••':'−'+cash(-n)):cash(n);
const dCurta=iso=>{const d=pd(iso);return d.getDate()+' '+MES[d.getMonth()].slice(0,3)};
PG.teto=function(o){const t=teto(),ok=S.bank.status==='ok',pr=ok&&t.pronto,g=t.g,x=pr?zeroTexto(t):null;
 const lab=pr?tetoLab(t):ok?'Lendo o banco…':'Aguardando o banco';
 const chip=!pr?`<span class="vchip n">${lab}</span>`:`<span class="vchip ${t.zero||t.st==='over'?'c':t.st==='fast'?'k':'m'}">${VI(t.zero?'shield':t.st==='ok'?'checkBadge':'info',16)}${lab}</span>`;
 const gauge=`<div class="vgauge${pr&&(t.zero||t.st==='over')?' c':''}" role="img" aria-label="${esc(`Livre hoje: ${pr?vlab(t.livre):'ainda sem leitura'}. ${lab}`)}">${tetoArc(t.dia>0?t.livre/t.dia:0,pr)}<div class="vgm"><span class="vsmall">Livre hoje</span>${pr?money(t.livre,{k:'livre'}):'<div class="vmoney"><span class="n">—</span></div>'}${chip}</div></div>`;
 const info=(ic,col,nome,sub,v)=>`<div class="vrow vinfo">${icon(ic,col)}<span class="info"><strong>${nome}</strong>${sub?`<small>${sub}</small>`:''}</span>${v?`<span class="val">${v}</span>`:''}</div>`;
 let led='';
 if(g){const rows=[info('wallet','var(--v-act)','Saldo em conta','Sem as caixinhas',cashS(g.saldo))];
  for(const v of g.venc)rows.push(info(v.fatura?'card':'calendar','var(--v-coral)',esc(v.nome),'Venceu em '+esc(dCurta(v.on)),'−'+cash(v.v)));
  for(const v of g.prox)rows.push(info(v.fatura?'card':'calendar','var(--v-act)',esc(v.nome),'Vence em '+esc(dCurta(v.on)),'−'+cash(v.v)));
  rows.push(g.rec?info('downLeft','var(--v-mint)',esc(g.rec.title||'Entrada'),'Próxima entrada · '+esc(diaCurto(g.rec.on)),'+'+cash(+g.rec.amount))
   :row('data-vagrec','downLeft','Sem entrada prevista','Anotar na Agenda','','#cfccd8'));
  const tot=g.livre<0?`<div class="vztot c"><span>Falta cobrir</span><b>${cash(-g.livre)}</b></div>`
   :`<div class="vztot${t.zero?'':' m'}"><span>Sobra pra ${g.dias} ${g.dias===1?'dia':'dias'}</span><b>${cash(g.livre)}</b></div><div class="vzmed"><span>Média diária projetada</span><b>${cash(Math.max(0,g.porDia))}</b></div>`;
  led=`<section id="vtMath">${head(t.zero?'Por que o teto zerou?':'Dinheiro de verdade')}${panel(rows.join('')+tot,'vzled')}</section>`}
 const nota=x?`<div class="vzn">${typeof ditoFace==='function'?ditoFace('teto'):''}<div class="vzn-b"><h3>${esc(x.bold)}</h3><p>${esc(x.nota)}</p><button type="button" class="vlink vzgo" data-vzcalc>Ver cálculo${VI('arrowRight',16)}</button></div></div>`:'';
 const guia=pr&&t.zero?`<section>${head('Prioridades de hoje')}${panel(`<div class="vrow vguia">${icon('check','var(--v-mint)')}<span class="info"><strong>O essencial</strong><small>Mercado, remédios, contas básicas e transporte pro trabalho.</small></span></div><div class="vrow vguia">${icon('clock','#cfccd8')}<span class="info"><strong>O que pode esperar</strong><small>Delivery, lanches fora, compras e corridas que você pode adiar.</small></span></div>`)}</section>`:'';
 const sp=spent(),cats=t.keys.concat(cuidBusca()?['cuid']:[]).map(k=>{const cap=+sett().budgets[k]||0,v=sp[k]||0,over=cap&&v>cap;return `<button type="button" class="vrow vcat" data-vcap="${k}">${icon({comida:'food',transporte:'car',cuid:'heart'}[k],{comida:'#ce9efb',transporte:'#9bafff',cuid:'#ffb3c7'}[k])}<span class="info"><strong>${esc(capLab(k))}</strong><small class="${over?'vcoral':''}">${k==='cuid'&&!cap?cash(v)+' no mês':`${cash(v)} de ${cash(cap)}${over?' · passou':''}`}</small>${k==='cuid'&&!cap?'':track(cap?v/cap*100:0,over?'over':'')}</span></button>`}).join('');
 V_page('teto','Teto do mês',`<div class="vbar"><h1 class="vt">${MESL[NOW.getMonth()]}</h1><span class="vsmall">${t.dia0} de ${t.dim} dias</span></div>
 ${gauge}
 ${t.zero?'':`<div class="vadj">${B('data-vadj="-5"',VI('minus',22),'vr','Diminuir cinco reais')}<span>Ajustar limite de hoje</span>${B('data-vadj="5"',VI('plus',22),'vr','Aumentar cinco reais')}</div>`}
 <div class="vtst"><div><span>${t.zero?'Saldo em conta':'Disponível no mês'}</span><b>${!pr?'—':t.zero?cashS(g.saldo):cash(t.disp)}</b></div><div><span>Gasto livre hoje</span><b>${pr?cash(t.hoje):'—'}</b></div></div>
 ${nota}${led}${guia}
 ${head('Por categoria')}${panel(cats)}
 ${head('Ao longo da semana')}${seven()}
 <div class="vbottom">${B('id="splitBtn"',VI('coins',20)+'Caiu dinheiro? Divida aqui','vbtn p')}</div>`,{reopen:PG.teto,right:eyeBtn()});
 if(o&&o.at==='porque')tetoVai(false)};
/* leva a explicação ("por que zerou" ou "dinheiro de verdade") pra logo abaixo do título da página */
function tetoVai(suave){const el=document.getElementById('vtMath');if(!el)return;const n=sb.querySelector(':scope>.vnav'),top=sh.getBoundingClientRect().top;
 const y=el.getBoundingClientRect().top-top+sh.scrollTop-((n?n.getBoundingClientRect().bottom:top)-top)-6;
 if(suave&&!calm())sh.scrollTo({top:y,behavior:'smooth'});else sh.scrollTop=y}
/* a semana: um ponto por dia (roxo dentro do teto, coral acima dele), com o estado também por escrito pra quem usa leitor de tela */
function seven(){const t=teto(),ok=S.bank.status==='ok',out=[];for(let i=6;i>=0;i--){const d=new Date(NOW);d.setDate(d.getDate()-i);const iso=ymd(d);let v=0;for(const x of S.tx){if(String(x.date).slice(0,10)!==iso)continue;if(gastoTipo(x)==='livre')v+=val(x)}
  const st=!ok||HIDE?'':v>t.dia+.5?'rose':'',txt=!ok?'':HIDE?'':st?', acima do teto':v>0?', dentro do teto':', sem gasto livre';
  out.push(B(`data-day="${iso}" data-vgoag${i===0?' aria-current="date"':''}`,`<span>${WD[d.getDay()]}</span><b>${d.getDate()}</b><i class="${!ok?'off':st}"></i>`,i===0?'on':'',`${d.getDate()} de ${MES[d.getMonth()]}${i===0?', hoje':''}${txt}`))}
 return `<div class="vseven">${out.join('')}</div>`}
const HF={f:0};
PG.historico=function(){const all=txSorted(),list=all.filter(t=>HF.f===0||(HF.f===1?t.type==='INFLOW':t.type==='OUTFLOW'));
 V_page('historico','Movimentações',`<div class="vbar"><h1 class="vt">${MESL[NOW.getMonth()]}</h1><span class="vsmall">${NOW.getFullYear()}</span></div>
 <div class="vseg">${['Todas','Entradas','Saídas'].map((l,i)=>B(`data-vhf="${i}" aria-pressed="${HF.f===i}"`,l,'vpill'+(HF.f===i?' on':''))).join('')}</div>
 ${panel(list.slice(0,80).map(txRow).join('')||`<p class="vempty">${S.bank.status==='ok'?'Nada por aqui.':'Conecte o banco pra ver as movimentações.'}</p>`,'')+''}`.replace('<div class="vpanel ">','<div class="vpanel" style="margin-top:20px">'),{reopen:PG.historico,right:R('data-vpage="resumo"','chart','Gastos por categoria')})};
PG.movimento=function(id){const t=S.tx.find(x=>txKey(x)===String(id));if(!t)return;const c=txCat(t),tr=t.type==='TRANSFER',inn=txIn(t),v=val(t),iso=String(t.date||'').slice(0,10);
 const tipo=t.internal==='fatura'?(tr?'Pagamento recebido no cartão':'Saída'):inn?'Entrada':'Saída',ondeB=t.institution||(multiBank()?'':S.bank.inst)||'Banco',r=txRota(t);
 const nota=t.internal==='contas'?'Não conta como gasto nem como entrada: o dinheiro só mudou de uma conta sua pra outra.':t.internal==='fatura'?(tr?'Não conta como entrada: é o pagamento da fatura chegando no cartão.':'Não entra na soma dos gastos: as compras do cartão já foram contadas uma por uma.'):t.internal==='passou'?'Você disse que esse dinheiro não é seu. Não conta como entrada nem como gasto.':'';
 V_page('mov:'+id,'Movimentação',`<div class="vpay">${icon(c.ic,inn&&!tr?'var(--v-mint)':c.col)}<h2>${esc(txName(t))}</h2><div class="vbig">${signed(inn?v:-v)}</div><small class="vsmall">${iso?esc(dayLong(iso,true)):''}</small></div>
 ${facts(r?[['Categoria',esc(c.lab)],['Saiu de',esc(r.de||'—')],['Chegou em',esc(r.pra||'—')],['Estado',t.status==='PENDING'?'Pendente':'Concluída']]:[['Categoria',esc(c.lab)],['Tipo',tipo],['Conta',t.account_type==='CREDIT'||(S.bank.cardId&&t.account_id===S.bank.cardId)?'Cartão de crédito'+(t.institution&&multiBank()?' · '+esc(t.institution):''):esc(ondeB)],['Estado',t.status==='PENDING'?'Pendente':'Concluída']])}
 ${nota?`<p class="vfine" style="margin:14px 2px 0">${nota}</p>`:''}
 ${window.ENTRADA&&!t.manual&&S.settingsFresh?`<div class="ent-nao">${t.internal==='passou'?panel(row(`data-entsim="${esc(String(t.transaction_id||t.id||''))}"`,'arrows','Esse dinheiro é meu','Volta a contar','','var(--v-act)',false),''):!t.internal&&(inn||kind(t)!=='cuid')&&t.account_type!=='CREDIT'?panel(row(`data-entnao="${esc(String(t.transaction_id||t.id||''))}"`,'arrows','Esse dinheiro não é meu',inn?'Só passou pela conta: não conta como entrada':'Só passou pela conta: não conta como gasto','','var(--v-act)',false),''):''}</div>`:''}
 <div class="vbottom">${inn&&!tr?B('id="splitBtn"','Dividir entrada','vbtn p'):B('data-vpage="historico"','Ver movimentações','vbtn s')}</div>`,{reopen:()=>PG.movimento(id),right:eyeBtn()})};
PG.resumo=function(){const out=S.tx.filter(t=>t.type==='OUTFLOW'&&!t.internal&&!isDep(t)&&String(t.date).slice(0,7)===YM),G={};for(const t of out){const c=txCat(t);(G[c.lab]=G[c.lab]||{c,v:0}).v+=val(t)}
 const cats=Object.values(G).sort((a,b)=>b.v-a.v),tot=cats.reduce((a,x)=>a+x.v,0);let acc=0;
 const grid=cats.map(x=>{const st=Math.round(acc*100/(tot||1));acc+=x.v;const en=Math.round(acc*100/(tot||1));return Array.from({length:en-st},()=>`<i style="background:${HIDE?'#342f40':x.c.col}"></i>`).join('')}).join('');
 V_page('resumo','Gastos por categoria',`<p class="vsmall">Saídas registradas · ${MESL[NOW.getMonth()]}</p>${money(tot,{k:'resumo'})}<div class="vgrid100" aria-hidden="true">${grid||Array.from({length:100},()=>'<i></i>').join('')}</div><p class="vfine">Cada ponto representa cerca de 1% das saídas.</p>
 ${head('Por categoria')}${panel(cats.map(x=>row('',x.c.ic,esc(x.c.lab),HIDE?'••••':(x.v*100/(tot||1)).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1})+'% das saídas',cash(x.v),x.c.col,false)).join('')||'<p class="vempty">Sem saídas neste mês.</p>')}
 <div class="vbottom">${B('data-vpage="historico"','Ver movimentações','vbtn s')}</div>`,{reopen:PG.resumo,right:eyeBtn()})};
function avisosList(){const all=[...S.alerts].sort((a,b)=>(b.at||0)-(a.at||0)).slice(0,30);if(!all.length)return `<div class="vnotice"><p style="margin:0">Nenhum aviso por enquanto. Quando entrar ou sair dinheiro, eu te conto aqui.</p></div>`;
 const nov=all.filter(a=>!a.read),old=all.filter(a=>a.read);
 return (nov.length?`<h2 class="vgh">Novos</h2>`+nov.map(aviso).join(''):'')+(old.length?`<h2 class="vgh">Anteriores</h2>`+old.map(aviso).join(''):'')}
function aviso(a){{const inn=a.kind==='in',ic=inn?'downLeft':a.debt?'card':a.cat==='cuid'?'heart':a.cat==='comida'?'food':a.cat==='transporte'?'car':'upRight',col=inn?'var(--v-mint)':a.cat==='cuid'?'#ffb3c7':'var(--v-act)';
  const cui=a.cat==='cuid'&&!!window.CUIDADO,pago=isFree()&&!cui;
  const act=cui?(CUIDADO.on()?B(`data-cdnovo="${esc(a.id)}"`,'Abrir'+VI('next',16),'vlink'):''):pago?B('data-paywall="aviso"','Ver conselho'+VI('next',16),'vlink'):a.debt&&S.debts.some(d=>d.id===a.debt)?B(`data-apay="${esc(a.id)}"`,'Registrar pagamento'+VI('next',16),'vlink'):inn?B(`data-asplit="${esc(a.id)}"`,'Dividir entrada'+VI('next',16),'vlink')+(a.read||!window.ENTRADA?'':B(`data-entnao="${esc(a.id)}"`,'Não é meu','vlink')):'';
  return `<div class="vnotice${a.read?' read':''}" data-vaid="${esc(a.id)}"><span class="vinline">${ditoImg(pago?'oi':ditoAviso(a),{cls:'vdav vdn-f'})}<strong>${esc(a.title)}</strong></span><p>${pago?'O conselho do Dito vem no Plus.':esc(window.ENTRADA?ENTRADA.msg(a):a.msg)}</p><small>${esc(ago(a.at))}</small>${act||!a.read?`<div class="acts">${act}${a.read?'':B(`data-aok="${esc(a.id)}"`,'Ok','vlink')}</div>`:''}</div>`}}
alertsSheet=function(){V_page('avisos','Avisos',`<div id="vAvisos">${avisosList()}</div><div class="vbottom">${S.alerts.some(a=>!a.read)?B('data-aall','Marcar como lidos','vbtn s'):'<p class="vsmall" style="text-align:center">Todos os avisos foram lidos.</p>'}</div>`,{reopen:alertsSheet,right:GW&&typeof webPushSheet==='function'?R('data-vpush','settings','Notificações'):''})};
const _ra=readAlert;readAlert=async function(id){const el=document.querySelector(`.vnotice[data-vaid="${CSS.escape(String(id))}"]`);
 if(el&&!calm()){if(!el._gone)await anim(el,[{opacity:1,transform:'none'},{opacity:0,transform:'translateX(-14px)'}],{duration:220,easing:E_OUT,fill:'forwards'});
  const h=el.offsetHeight;el.style.overflow='hidden';await anim(el,[{height:h+'px',marginBottom:getComputedStyle(el).marginBottom,paddingTop:getComputedStyle(el).paddingTop,paddingBottom:getComputedStyle(el).paddingBottom},{height:'0px',marginBottom:'0px',paddingTop:'0px',paddingBottom:'0px'}],{duration:260,easing:E_IO,fill:'forwards'})}
 const r=_ra(id);const box=document.getElementById('vAvisos');if(box){box._vh=null;setH(box,avisosList());const bt=sb.querySelector('.vbottom');if(bt&&!S.alerts.some(a=>!a.read))bt.innerHTML='<p class="vsmall" style="text-align:center">Todos os avisos foram lidos.</p>';const nw=box.querySelector(`.vnotice[data-vaid="${CSS.escape(String(id))}"]`);if(nw&&!calm())nw.animate([{opacity:0},{opacity:1}],{duration:320,easing:E_OUT})}return r};
/* aviso: arrastar pro lado marca como lido */
{let N=null;
 document.addEventListener('touchstart',e=>{const el=e.target.closest&&e.target.closest('.vnotice[data-vaid]:not(.read)');if(!el||e.touches.length>1)return;const t=e.touches[0];if(t.clientX<30)return;N={el,x0:t.clientX,y0:t.clientY,x:t.clientX,on:false,t:performance.now(),v:0}},{passive:true});
 document.addEventListener('touchmove',e=>{if(!N)return;const t=e.touches[0],dx=t.clientX-N.x0,dy=t.clientY-N.y0;
  if(!N.on){if(Math.abs(dy)>Math.abs(dx)&&Math.abs(dy)>8){N=null;return}if(Math.abs(dx)<10)return;N.on=true;N.el.style.transition='none'}
  e.preventDefault();const now=performance.now();N.v=(t.clientX-N.x)/Math.max(1,now-N.t);N.x=t.clientX;N.t=now;
  N.el.style.transform=`translateX(${dx}px) rotate(${dx/60}deg)`;N.el.style.opacity=String(1-Math.min(.55,Math.abs(dx)/N.el.offsetWidth*.8))},{passive:false});
 const end=()=>{if(!N)return;const n=N;N=null;if(!n.on)return;const dx=n.x-n.x0,w=n.el.offsetWidth;
  if(Math.abs(dx)>w*.33||Math.abs(n.v)>.5){const dir=Math.sign(dx||n.v)||1;hap('leve');n.el._gone=1;
   n.el.animate([{transform:n.el.style.transform,opacity:n.el.style.opacity||1},{transform:`translateX(${dir*w*1.15}px) rotate(${dir*6}deg)`,opacity:0}],{duration:240,easing:E_OUT,fill:'forwards'}).finished.then(()=>readAlert(n.el.dataset.vaid)).catch(()=>readAlert(n.el.dataset.vaid))}
  else{n.el.style.transition=`transform .55s ${SPRING},opacity .3s ${E_OUT}`;n.el.style.transform='';n.el.style.opacity=''}};
 document.addEventListener('touchend',end);document.addEventListener('touchcancel',end)}
PG.adicionar=function(){V_page('add','Adicionar',`<div class="vaddhero">${orb(80)}<h1>O que você quer adicionar?</h1></div>
 ${panel(row('data-act="debt"','knot','Nova dívida','Valor, vencimento e juros')+row('data-act="dream"','sonhos','Novo sonho','Defina um objetivo','','#ff9fc7')+row('data-act="split"','arrows','Dividir uma entrada','Planeje o uso do dinheiro','','var(--v-mint)')+row('data-act="ag"','calendar','Novo compromisso','Conta a pagar ou dinheiro a receber','','#9eafff')+row('data-vpage="ofNova"','tag','Proposta de acordo','Desconto pra quitar uma dívida','','#ffd166'))}
 <div class="vbottom">${B('data-vchat','Conversar com o Dito','vbtn s')}</div>`,{reopen:PG.adicionar})};
const TOMS_V=[['lata','Na lata','O delivery passou R$ 12 do teto. Ver pedidos?'],['firme','Firme e gentil','O delivery passou R$ 12 do que você planejou. Vamos olhar os pedidos?'],['calmo','Calmo','Vamos por partes. O delivery ficou R$ 12 acima do plano. Quer conferir?'],['pistola','Pistola','Porra, o teto era R$ 200. Deu R$ 212. Virou meta essa merda? Abre os pedidos.']];
const TOMV={pick:null};
function vozes(cur){return `<div class="vvoices">${TOMS_V.map(([v,l,ex])=>B(`data-vtom="${v}" aria-pressed="${cur===v}"`,`<span class="vdtw">${ditoImg('teto',{t:v})}</span><span class="vdtc"><span class="vbar"><strong>${l}${v==='pistola'?'<em>com palavrão</em>':''}</strong><span class="vradio">${cur===v?VI('check',15):''}</span></span><small>${esc(ex)}</small></span>`,'vopt vdto'+(cur===v?' picked':''))).join('')}</div>`}
PG.tom=function(){const p=sett().perfil||{};TOMV.pick=p.tom||'lata';
 V_page('tom','Meu perfil',`<h1 class="vt">Tom de voz</h1><p class="vlead">A escolha vale no app inteiro até você mudar aqui.</p><div id="vTomBox">${vozes(TOMV.pick)}</div><div class="vbottom">${B('data-vtomsave','Salvar alterações','vbtn p')}</div>`,{reopen:PG.tom})};
/* Face ID pra abrir o app (a trava mora no shim; aqui é só a tela de ligar e desligar) */
const TRV={msg:''};
const droid=()=>/Android/i.test(navigator.userAgent);
/* a mesma trava com o nome que cada aparelho usa */
const bioT=n=>n==='a senha do iPhone'?{t:'Senha do iPhone',o:'a senha do iPhone',l:'a senha',ok:'Senha ligada',s:'Senha',p:'Pede a senha quando o app abre'}
 :n==='biometria'?{t:'Biometria',o:'a sua biometria',l:'a biometria',ok:'Biometria ligada',s:'Biometria',p:'Pede a digital ou o rosto quando o app abre'}
 :{t:n,o:n,l:'o '+n,ok:n+' ligado',s:n,p:'Pede o rosto quando o app abre'};
PG.trava=function(){const T=GW&&GW.trava;if(!T)return;const t=T.status(),bt=bioT(t.nome),nm=bt.o,curto=bt.t,ios=GW.isIOS&&GW.isIOS();
 const box=t.on?`<div class="vpanel"><div class="vrow vtr-st">${icon('faceid','var(--v-mint)')}<span class="info"><strong>Ligado neste aparelho</strong><small>Ninguém abre a Desatou sem ${esc(nm)}.</small></span></div></div>`
  :`<div class="vpanel"><div class="vrow vtr-st">${icon('faceid')}<span class="info"><strong>Desligado</strong><small>Com o celular desbloqueado, qualquer um abre o app.</small></span></div></div>`;
 V_page('trava','Meu perfil',`<h1 class="vt">${esc(curto)} pra abrir</h1><p class="vlead">A Desatou pede ${esc(nm)} quando abre e quando você volta depois de ${t.minutos} minutos fora. Quando você sai, a tela fica escondida na lista de apps abertos.</p>${box}
 <p class="vnote" id="vtrNota" role="status">${esc(TRV.msg)}</p>
 <p class="vsmall vtr-fine">Vale só neste aparelho. ${ios?'O rosto fica no iPhone':'A sua digital e o seu rosto ficam no aparelho'}: o app recebe só sim ou não. Se ${ios?'o Face ID ':''}falhar, dá pra entrar com a sua chave de acesso.</p>
 <div class="vbottom">${t.on?B('data-vtrdes','Desligar','vbtn s'):B('data-vtrlig id="vtrLig"',`Ligar ${esc(bt.l)}`,'vbtn p')}</div>`,{reopen:PG.trava});
 TRV.msg='';
 if(!t.on)T.disponivel().then(d=>{const n=document.getElementById('vtrNota'),b=document.getElementById('vtrLig');if(!n||d.ok)return;
  n.textContent=d.atualizar?'Falta atualizar o app do iPhone pra usar o Face ID aqui. No Safari e no ícone da Tela de Início já funciona.':d.via==='nativo'?'Ligue o Face ID ou a senha do iPhone nos Ajustes do iPhone primeiro.':ios?'Este navegador não deixa usar o Face ID. Abra a Desatou pelo Safari ou pelo ícone da Tela de Início.':'Este aparelho ou navegador não deixa usar a biometria. Confere se ela tá ligada no celular e abre a Desatou pelo Chrome.';
  if(b)b.disabled=true}).catch(()=>{})};
document.addEventListener('click',async e=>{const t=e.target.closest&&e.target.closest('[data-vtrlig],[data-vtrdes]');if(!t||!GW||!GW.trava)return;e.stopImmediatePropagation();
 if(t.matches('[data-vtrdes]')){GW.trava.desligar();hap('sel');toast('Desligado neste aparelho');PG.trava();return}
 if(t.disabled)return;t.disabled=true;const n=document.getElementById('vtrNota');if(n)n.textContent='';
 try{const st=await GW.trava.ligar();hap('ok');toast(bioT(st.nome).ok);PG.trava()}
 catch(x){t.disabled=false;if(n)n.textContent=(x&&x.message)||'Não deu pra ligar agora. Tenta de novo.'}},true);
menuSheet=function(){const p=sett().perfil,Pf=p&&PERFIS[p.tipo],E=CQ.st||(()=>{try{return cqEval()}catch{return null}})(),tot=E?E.cnt.b+E.cnt.p+E.cnt.o+E.cnt.l:0,nd=S.dreams.filter(d=>!d.done).length,nm=firstName();
 const tomL=(OPC.tom.find(o=>o[0]===((p&&p.tom)||'lata'))||[,'Na lata'])[1];
 const web=GW?panel([row('id="mwPush"','bell','Notificações','Avisos no celular'),GW.role&&GW.role()==='owner'?row('data-vpage="convites"','chart','Seus convites','Quem entrou e quem está usando','','var(--v-mint)')+row('id="mwInv"','gift','Convidar alguém','','','var(--v-mint)'):'',window.FUND?FUND.row():'',GW.vault?row('id="mwVault"','lock','Cofre',GW.vault.status().on?'Ligado: seus dados saem trancados':'Trancar os seus dados','',GW.vault.status().on?'var(--v-mint)':undefined):'',GW.trava?(()=>{const t=GW.trava.status();return row('data-vpage="trava"','faceid',bioT(t.nome).s+' pra abrir',t.on?'Ligado neste aparelho':bioT(t.nome).p,'',t.on?'var(--v-mint)':undefined)})():'',row('id="mwKey"','key','Chave de acesso'),row('id="mwData"','download','Cópia dos seus dados'),S.settings&&/^https:\/\/claude\.ai\//.test(S.settings.gestorUrl||'')?row('id="mwChat"','chat','Conversar no Claude'):''].join(''),''):'';
 V_page('perfil-menu','Meu perfil',`<div class="vprof">${fotoBtn()}<h2>${esc(nm||'Seu perfil')}</h2>${Pf?B('data-vpage="plano"',`Perfil ${esc(Pf.n)}${VI('next',14)}`,'vprofpf'):'<span class="vsmall">Responda as perguntas de entrada</span>'}</div>
 <div class="vpstats">${B('data-conq id="mConq"',`<span class="vinline">${VI('trophy',23)}<b>${tot}</b></span><small>${tot===1?'Troféu':'Troféus'}</small>`)}${B('data-conq',`<span class="vinline">${VI('checkBadge',23)}<b>${E?E.lvl.n:1}</b></span><small>Nível</small>`)}${B('data-board id="mSonhos"',`<span class="vinline">${VI('sonhos',23)}<b>${nd}</b></span><small>${nd===1?'Sonho':'Sonhos'}</small>`)}</div>
 ${seven()}
 ${panel(row('data-vpage="plano"','chart','Seu perfil e roteiro',Pf?esc(Pf.n)+' · de 3 meses a 5 anos':'De 3 meses a 5 anos','','var(--v-mint)')+row('data-vpage="tom"','sound','Tom de voz','',esc(tomL))+row(p?'id="mPerfil"':'id="mDados"','user','Dados e respostas')+row('data-vavisos','bell','Avisos'),'').replace('class="vpanel "','class="vpanel" style="margin-top:20px"')}
 ${GW?`<div class="vpanel" style="margin-top:12px">${row('id="mwCuid"','heart',window.CUIDADO&&CUIDADO.on()?'Meu cuidado':'Conta pro Dito',window.CUIDADO&&CUIDADO.on()?'Só você vê':'Um hábito que você quer mudar. Só você vê','','#ffb3c7')}</div>`:''}
 ${head('Minha conta')}${panel(row(GW?'id="mwBank"':'id="mBanco"','bank',multiBank()?'Bancos conectados':'Banco conectado',S.bank.status==='ok'?esc(S.bank.inst||'Banco'):'Nenhum banco ainda','','var(--v-mint)')+row('id="mPriv"','shield','Dados e privacidade')+row('data-vhide',HIDE?'eye':'eyeOff',HIDE?'Mostrar valores':'Ocultar valores')+row('id="mDados"','key','Primeiro acesso','Refazer as perguntas'))}
 ${web?head('Mais')+web:''}
 <div class="vpanel" style="margin-top:12px"><label class="vrow" style="cursor:pointer">${icon('gift','#ffc29a')}<span class="info"><strong>Ver como a versão grátis</strong><small>Do jeito que um usuário novo vê</small></span><input type="checkbox" class="sw" id="demoFree"${isFree()?' checked':''}></label></div>
 ${GW&&GW.role&&GW.role()==='owner'?panel(row('data-vpage="reiniciar"','repeat','Reiniciar o app','Só você vê · começa do zero','','var(--v-coral)'),'').replace('class="vpanel "','class="vpanel" style="margin-top:12px"'):''}
 <div class="vsig"><img src="/marca/marca.webp" alt="Desatou"></div><p class="vver">${typeof APP_VER!=='undefined'?'Versão de '+esc(APP_VER):''}</p>`,{reopen:menuSheet,right:GW&&typeof webPushSheet==='function'?R('data-vpush','settings','Notificações'):''})};
menuSheet=nav(menuSheet,'Meu perfil',()=>'perfil-menu');
/* ---------- foto de perfil ---------- */
const FOTO_OK=/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/,FOTO_LADO=320;
function fotoRender(){try{renderTops()}catch{}try{window.NOME&&window.NOME.render&&window.NOME.render()}catch{}
 const b=document.querySelector('#sheetBody [data-vfoto]');if(b)b.outerHTML=fotoBtn()}
(function fotoSub(n=0){if(!root){if(n<300)setTimeout(()=>fotoSub(n+1),400);return}
 try{root.collection('perfil').onSnapshot(q=>{const d=q.docs.find(x=>x.id==='foto'),o=d&&d.data(),u=o&&typeof o.img==='string'&&FOTO_OK.test(o.img)?o.img:'';if(u!==FOTO.url){FOTO.url=u;fotoRender()}},()=>{})}catch{}})();
function fotoIn(){let i=document.getElementById('vFotoIn');if(i)return i;
 i=document.createElement('input');i.type='file';i.accept='image/*';i.id='vFotoIn';i.className='vfoto-in';i.tabIndex=-1;i.setAttribute('aria-hidden','true');document.body.appendChild(i);
 i.addEventListener('change',async()=>{const f=i.files&&i.files[0];i.value='';if(!f)return;if(f.type&&!/^image\//.test(f.type)){toast('Isso não é uma foto');return}
  const url=await fotoAjusta(f);if(url)fotoGuarda(url)});return i}
/* ajustar no círculo: arrastar, pinça, barra e rodinha; sai um quadrado de 320 px em JPEG */
function fotoAjusta(file){return new Promise(async done=>{let url;try{url=URL.createObjectURL(await shrink(file,2000,.92))}catch{toast('Não consegui abrir essa foto');done(null);return}
 const img=new Image();img.alt='';img.onerror=()=>{URL.revokeObjectURL(url);toast('Não consegui abrir essa foto');done(null)};
 img.onload=()=>{const el=document.createElement('div');el.className='crop cr-ava';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Ajustar foto de perfil');
  el.innerHTML=`<div class="cr-top"><button type="button" class="cr-x">Cancelar</button><b>Ajustar foto</b><button type="button" class="cr-ok">Usar</button></div><div class="cr-stage"></div><div class="cr-bot"><p>Arraste pra posicionar. Use dois dedos ou a barra pra dar zoom.</p><input type="range" min="1" max="4" step="0.01" value="1" aria-label="Zoom"></div>`;
  const stage=el.querySelector('.cr-stage'),zoom=el.querySelector('input'),fr=document.createElement('div');fr.className='cr-frame';stage.appendChild(img);stage.appendChild(fr);
  document.body.appendChild(el);document.body.classList.add('cropon');
  const C={iw:img.naturalWidth,ih:img.naturalHeight,z:1,tx:0,ty:0,f:1,s0:1},P=new Map();let base=null;
  const draw=()=>{const s=C.s0*C.z,mx=Math.max(0,(C.iw*s-C.f)/2),my=Math.max(0,(C.ih*s-C.f)/2);C.tx=Math.max(-mx,Math.min(mx,C.tx));C.ty=Math.max(-my,Math.min(my,C.ty));img.style.transform=`translate(-50%,-50%) translate(${C.tx.toFixed(1)}px,${C.ty.toFixed(1)}px) scale(${s.toFixed(5)})`;zoom.value=C.z};
  const fit=()=>{const W=stage.clientWidth,H=stage.clientHeight;if(!W||!H)return;C.f=Math.max(140,Math.min(W-48,H-48,340));fr.style.width=fr.style.height=C.f+'px';C.s0=Math.max(C.f/C.iw,C.f/C.ih);img.style.width=C.iw+'px';img.style.height=C.ih+'px';draw()};
  const setZ=(z,cx=0,cy=0)=>{const z2=Math.max(1,Math.min(4,z)),k=z2/C.z;C.tx=cx+(C.tx-cx)*k;C.ty=cy+(C.ty-cy)*k;C.z=z2;draw()};
  const mid=()=>{const a=[...P.values()];return a.length>1?{x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2,d:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)}:{x:a[0].x,y:a[0].y,d:0}};
  const reset=()=>{base=P.size?{...mid(),tx:C.tx,ty:C.ty,z:C.z}:null;el.classList.toggle('drag',P.size>0)};
  stage.addEventListener('pointerdown',e=>{try{stage.setPointerCapture(e.pointerId)}catch{}P.set(e.pointerId,{x:e.clientX,y:e.clientY});reset()});
  stage.addEventListener('pointermove',e=>{if(!P.has(e.pointerId))return;P.set(e.pointerId,{x:e.clientX,y:e.clientY});if(!base)return;const m=mid();
   if(P.size>1&&base.d>0){const r=stage.getBoundingClientRect(),cx=base.x-(r.left+r.width/2),cy=base.y-(r.top+r.height/2),z2=Math.max(1,Math.min(4,base.z*m.d/base.d)),k=z2/base.z;C.z=z2;C.tx=cx+(base.tx-cx)*k+(m.x-base.x);C.ty=cy+(base.ty-cy)*k+(m.y-base.y)}
   else{C.tx=base.tx+(m.x-base.x);C.ty=base.ty+(m.y-base.y)}draw()});
  const up=e=>{P.delete(e.pointerId);reset()};stage.addEventListener('pointerup',up);stage.addEventListener('pointercancel',up);
  stage.addEventListener('wheel',e=>{e.preventDefault();const r=stage.getBoundingClientRect();setZ(C.z*Math.exp(-e.deltaY*.002),e.clientX-(r.left+r.width/2),e.clientY-(r.top+r.height/2))},{passive:false});
  stage.addEventListener('dblclick',()=>{C.z=1;C.tx=0;C.ty=0;draw()});
  zoom.addEventListener('input',()=>setZ(+zoom.value));
  const key=e=>{if(e.key==='Escape')close(null);else if(e.key==='Enter'){e.preventDefault();ok()}};
  const close=v=>{removeEventListener('resize',fit);document.removeEventListener('keydown',key);el.remove();document.body.classList.remove('cropon');URL.revokeObjectURL(url);done(v)};
  const ok=()=>{const s=C.s0*C.z,lado=C.f/s,sx=C.iw/2-C.tx/s-lado/2,sy=C.ih/2-C.ty/s-lado/2,cv=document.createElement('canvas');cv.width=cv.height=FOTO_LADO;const x=cv.getContext('2d');x.imageSmoothingQuality='high';x.fillStyle='#18181e';x.fillRect(0,0,FOTO_LADO,FOTO_LADO);x.drawImage(img,sx,sy,lado,lado,0,0,FOTO_LADO,FOTO_LADO);
   let u='';try{u=cv.toDataURL('image/jpeg',.86)}catch{}close(FOTO_OK.test(u)?u:null);if(!FOTO_OK.test(u))toast('Não consegui usar essa foto')};
  el.querySelector('.cr-x').addEventListener('click',()=>close(null));el.querySelector('.cr-ok').addEventListener('click',ok);
  addEventListener('resize',fit);document.addEventListener('keydown',key);requestAnimationFrame(fit);setTimeout(()=>{try{el.querySelector('.cr-ok').focus({preventScroll:true})}catch{}},60)};
 img.src=url})}
async function fotoGuarda(url){if(!root){toast('Sem conexão com os dados');return}const antes=FOTO.url;FOTO.url=url;fotoRender();hap('ok');
 try{await root.collection('perfil').doc('foto').set({img:url,at:Date.now()});toast('Foto no perfil')}
 catch(x){FOTO.url=antes;fotoRender();toast(x&&x.code==='quota_exceeded'?'Espaço cheio':x&&x.code==='locked'?'Destranque o cofre primeiro':'Não salvou a foto. Tenta de novo')}}
async function fotoFora(){if(!root)return;const antes=FOTO.url;FOTO.url='';fotoRender();hap('sel');
 try{await root.collection('perfil').doc('foto').delete();toast('Foto removida')}catch{FOTO.url=antes;fotoRender();toast('Não removeu. Tenta de novo')}}
/* com foto: folha de ações no estilo do iPhone (trocar, remover, cancelar) */
function fotoMenu(){if(document.getElementById('vFotoAs'))return;const el=document.createElement('div'),volta=document.activeElement;el.id='vFotoAs';el.className='vas';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Foto de perfil');
 el.innerHTML=`<div class="vas-c"><div class="vas-g"><p class="vas-t">Foto de perfil</p><button type="button" data-vfotonova>Escolher outra foto</button><button type="button" class="neg" data-vfotofora>Remover foto</button></div><button type="button" class="vas-x" data-vasx>Cancelar</button></div>`;
 const fecha=()=>{if(!el.isConnected||el.classList.contains('sai'))return;el.classList.add('sai');el.classList.remove('on');document.removeEventListener('keydown',key);setTimeout(()=>el.remove(),260);try{volta&&volta.focus&&volta.focus({preventScroll:true})}catch{}};
 const key=e=>{if(e.key==='Escape')fecha()};el._fecha=fecha;
 el.addEventListener('click',e=>{if(e.target===el)fecha()});document.addEventListener('keydown',key);document.body.appendChild(el);
 requestAnimationFrame(()=>requestAnimationFrame(()=>el.classList.add('on')));setTimeout(()=>{try{el.querySelector('[data-vfotonova]').focus({preventScroll:true})}catch{}},60)}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-vfoto],[data-vfotonova],[data-vfotofora],[data-vasx]');if(!t)return;e.preventDefault();e.stopImmediatePropagation();
 const as=document.getElementById('vFotoAs'),fecha=()=>as&&as._fecha&&as._fecha();
 if(t.matches('[data-vfoto]')){hap('leve');if(FOTO.url)fotoMenu();else fotoIn().click();return}
 if(t.matches('[data-vfotonova]')){fotoIn().click();fecha();return}
 if(t.matches('[data-vfotofora]')){fecha();fotoFora();return}
 fecha()},true);

alertsSheet=nav(alertsSheet,'Avisos',()=>'avisos');

/* ---------- toques ---------- */
document.addEventListener('click',e=>{const t=e.target.closest('button,a,label');if(!t)return;
 if(t.matches('[data-vback]')){e.preventDefault();e.stopImmediatePropagation();back();return}
 if(t.matches('[data-vprofile]')){e.preventDefault();e.stopImmediatePropagation();menuSheet();return}
 if(t.matches('[data-vpush]')){e.preventDefault();e.stopImmediatePropagation();if(typeof webPushSheet==='function')webPushSheet();return}
 if(t.matches('[data-vavisos]')){e.preventDefault();e.stopImmediatePropagation();alertsSheet();return}
 if(t.id==='vPlus'){e.preventDefault();e.stopImmediatePropagation();hap('leve');PG.adicionar();return}
 if(t.matches('[data-vchat]')){e.preventDefault();e.stopImmediatePropagation();closeSheet();location.hash='#gestor';return}
 if(t.matches('[data-vpage]')){e.preventDefault();e.stopImmediatePropagation();const k=t.dataset.vpage;if(k==='banco'){GW?PG.bancos():PG.saldo();return}(PG[k]||(()=>{}))();return}
 if(t.matches('[data-vtx]')){e.preventDefault();e.stopImmediatePropagation();PG.movimento(t.dataset.vtx);return}
 if(t.matches('[data-vbanco]')){e.preventDefault();e.stopImmediatePropagation();PG.banco(t.dataset.vbanco);return}
 if(t.matches('[data-vreset]')){e.preventDefault();e.stopImmediatePropagation();if(!t.dataset.sure){t.dataset.sure=1;t.textContent='Toque de novo pra apagar tudo';hap('leve');return}
  t.disabled=true;t.textContent='Apagando…';const bank=!!(document.getElementById('vrBank')||{}).checked;
  (async()=>{try{await GW.api('reset',{body:{bank}});try{for(const k of Object.keys(localStorage))if(k!=='gestor-token')localStorage.removeItem(k)}catch{}
    hap('ok');history.replaceState(null,'',location.pathname+'#inicio');location.reload()}
   catch(x){t.disabled=false;delete t.dataset.sure;t.textContent='Reiniciar do zero';toast(x.message||'Não deu agora, tenta de novo')}})();return}
 if(t.matches('[data-vbnovo]')){e.preventDefault();e.stopImmediatePropagation();hap('leve');PG.bancoNovo();return}
 if(t.id==='vbAdd'){e.preventDefault();e.stopImmediatePropagation();const v=GBK.le('vb');if(!v)return;
  t.disabled=true;t.textContent='Conferindo…';
  (async()=>{try{const r=await GW.api('bank/config/item',{body:{itemId:v.item}});GBK.zera('vb');hap('ok');closeSheet();toast('Conectado: '+(r.institution||'banco'));S.bank={status:'idle'};loadBank()}
   catch(x){t.disabled=false;t.textContent='Conectar banco';GBK.erro('vb',x)}})();return}
 if(t.matches('[data-vbtirar]')){e.preventDefault();e.stopImmediatePropagation();if(!t.dataset.sure){t.dataset.sure=1;t.textContent='Toque de novo pra confirmar';return}
  const id=t.dataset.vbtirar,y=(S.bank.bancos||[]).find(x=>x.id===id),n=(S.bank.bancos||[]).filter(x=>!x.arquivo).length;t.disabled=true;
  (async()=>{try{await GW.api(n>1?'bank/config/item/'+encodeURIComponent(id):'bank/config',{method:'DELETE'});closeSheet();toast(n>1?(y?y.inst:'O banco')+' saiu do app':'Banco desconectado');S.bank={status:'idle'};S.tx=[];S.bills=[];loadBank()}
   catch{t.disabled=false;toast('Não deu agora, tenta de novo')}})();return}
 if(t.matches('[data-vhf]')){e.stopImmediatePropagation();HF.f=+t.dataset.vhf;hap('sel');PG.historico();return}
 if(t.matches('[data-vadj]')){e.stopImmediatePropagation();const k='vio-teto-'+TODAY;let a=0;try{a=+localStorage.getItem(k)||0}catch{}a+= +t.dataset.vadj;const tt=teto();if(tt.dia+ +t.dataset.vadj<0)return;if(+t.dataset.vadj>0&&tt.g&&tt.dia>=tt.g.cap){toast(tt.zero?'Hoje é dia de gasto zero.':'O teto já tá no limite do que sobra no saldo.');return}try{localStorage.setItem(k,String(a))}catch{}hap('sel');PG.teto();renderCaps();return}
 if(t.matches('[data-vtom]')){e.stopImmediatePropagation();TOMV.pick=t.dataset.vtom;hap('sel');setH(document.getElementById('vTomBox'),vozes(TOMV.pick));return}
 if(t.matches('[data-vtomsave]')){e.stopImmediatePropagation();const p=sett().perfil;if(!p){toast('Responda as perguntas de entrada primeiro');return}const np={...p,tom:TOMV.pick||p.tom};
  (async()=>{if(!root){S.settings={...(S.settings||DEF),perfil:np}}else await saveSettings({perfil:np});hap('ok');toast('Tom salvo · '+(OPC.tom.find(o=>o[0]===np.tom)||[,''])[1]);back()})();return}
 if(t.matches('[data-vhide]')){e.stopImmediatePropagation();HIDE=!HIDE;try{localStorage.setItem('fin-hide',HIDE?'1':'0')}catch{}applyHide();toast(HIDE?'Valores escondidos':'Valores à mostra');menuSheet();return}
 /* escolher o dia: o dia marcado dá um pulinho e a lista dele chega do lado certo (dia depois vem da direita) */
 if(t.matches('#vCal [data-day]')){e.stopImmediatePropagation();const d=t.dataset.day,de=S.cal.sel;if(d===de)return;S.cal.sel=d;hap('sel');renderCal();
  if(!calm()){an(document.querySelector('#vCal .chosen'),[{transform:'scale(.8)'},{transform:'none'}],{duration:520,easing:POP});
   const dir=d>de?1:-1;V.swap(document.getElementById('vDayHead'),dir);V.swap(document.getElementById('vDay'),dir)}return}
 if(t.matches('[data-vmo]')){e.stopImmediatePropagation();let {y,m}=S.cal;m+= +t.dataset.vmo;if(m<0){m=11;y--}if(m>11){m=0;y++}const keepD=Math.min(pd(S.cal.sel).getDate(),new Date(y,m+1,0).getDate());Object.assign(S.cal,{y,m,sel:y+'-'+pad(m+1)+'-'+pad(keepD)});hap('sel');renderCal();V.swap(document.getElementById('vCal'),+t.dataset.vmo);return}
 if(t.id==='vWeek'){e.stopImmediatePropagation();const c=document.getElementById('vCal'),antes=calFoto(c);WEEK=!WEEK;hap('sel');renderCal();calDobra(c,antes);return}
 if(t.matches('[data-vtoday]')){e.stopImmediatePropagation();const m0=S.cal.m;Object.assign(S.cal,{y:NOW.getFullYear(),m:NOW.getMonth(),sel:TODAY});renderCal();if(m0!==NOW.getMonth())V.swap(document.getElementById('vCal'),NOW.getMonth()>m0?1:-1);return}
 if(t.matches('[data-vagnew]')){e.stopImmediatePropagation();agSheet(null,t.dataset.vagnew);return}
 if(t.matches('[data-vagrec]')){e.stopImmediatePropagation();agSheet(null,TODAY);const r=document.querySelector('#afKind [data-k="receber"]');if(r)r.click();return}
 if(t.matches('[data-vzcalc]')){e.stopImmediatePropagation();hap('sel');tetoVai(true);return}
 if(t.matches('[data-vgoag]')){e.stopImmediatePropagation();const d=t.dataset.day;closeSheet();const dd=pd(d);Object.assign(S.cal,{y:dd.getFullYear(),m:dd.getMonth(),sel:d});WEEK=true;location.hash='#agenda';renderCal();return}
 if(t.matches('[data-vdord]')){e.stopImmediatePropagation();VD.ord=+t.dataset.vdord;try{localStorage.setItem('vio-dord',VD.ord)}catch{}VD.id=null;VD.dir=1;hap('sel');renderDebts();return}
 if(t.matches('[data-vdnav]')){e.stopImmediatePropagation();dvGo(+t.dataset.vdnav);return}
 if(t.matches('[data-vdix]')){e.stopImmediatePropagation();const list=dvList(),i0=list.findIndex(d=>d.id===VD.id),i1=list.findIndex(d=>d.id===t.dataset.vdix);VD.id=t.dataset.vdix;VD.dir=i1>i0?1:-1;hap('sel');renderDebts();return}
 if(t.matches('[data-vact]')){e.stopImmediatePropagation();const a=t.dataset.vact;
  if(a==='retry'){S.bank={status:'idle'};loadBank()}
  else if(a==='atualizar'){hap('leve');S.bankForce=true;if(S.bank.status!=='loading')loadBank();toast('Pedindo dado novo pro banco…')}
  else if(a==='meupluggy'&&PG.meuPluggy){hap('leve');PG.meuPluggy()}
  else if(a==='extrato'&&PG.extrato){hap('leve');PG.extrato()}
  else if(a==='contar'&&PG.contar){hap('leve');PG.contar()}
  else if(GW&&PG.conectar){hap('leve');PG.conectar()}
  else GW&&typeof webBankForm==='function'?webBankForm():loadBank();return}
 if(t.matches('[data-vcap]')){e.stopImmediatePropagation();S.cap=t.dataset.vcap;try{localStorage.setItem('fin-cap',S.cap)}catch{}toast(capLab(S.cap)+': '+cash(spent()[S.cap]||0,true)+' de '+cash(+sett().budgets[S.cap]||0,true));return}
},true);
document.addEventListener('change',e=>{if(e.target.matches&&e.target.matches('input.sw'))hap('leve')});

/* olhinho: re-desenha tudo com os valores escondidos */
let hide0=HIDE,veuT=0;
applyHide=function(){const mudou=hide0!==HIDE;hide0=HIDE;
 /* esconder é na hora. Mostrar: os números aparecem em 180 ms, só de opacidade */
 clearTimeout(veuT);document.body.classList.toggle('vveu',mudou&&!HIDE&&!calm());if(mudou&&!HIDE)veuT=setTimeout(()=>document.body.classList.remove('vveu'),240)
 document.body.classList.toggle('hide',HIDE);document.querySelectorAll('.eye').forEach(b=>{b.innerHTML=VI(HIDE?'eyeOff':'eye',22);b.setAttribute('aria-label',HIDE?'Mostrar valores':'Ocultar valores');b.setAttribute('aria-pressed',String(HIDE))});
 document.querySelectorAll('.vv [id]').forEach(el=>{el._vh=null;el._k=null});const bb=document.getElementById('vBankBox');if(bb)bb._k=null;const dv=document.getElementById('vDebts');if(dv)dv._k=null;
 if(typeof renderAll==='function')renderAll();
 if(sh.classList.contains('on')&&P.reopen&&['saldo','teto','historico','resumo','avisos','perfil-menu'].includes(P.key)||(P.key&&P.key.startsWith('mov:'))){P.replay=true;P.next={title:P.title,key:P.key,reopen:P.reopen};try{const y=sh.scrollTop;P.reopen();sh.scrollTop=y}catch{P.replay=false}}};

/* ---------- abas: a pílula desliza; a tela que sai some por cima da que entra ----------
   A troca acontece dezenas de vezes por dia, então é curta: a tela antiga fica 110 ms por cima, no lugar
   onde estava, e a nova chega do lado da aba tocada. Nunca tem quadro vazio entre uma e outra. */
const route0=route;let lastTab=document.body.dataset.tab;
const TABO=['inicio','agenda','dividas','nome','sonhos','gestor'];
function tabSai(el,y,r){if(el._vsai)el._vsai();el.classList.add('vsai');let a=null;
 /* presa na tela (r) quando dá: a aba nova pode rolar logo em seguida (a conversa desce pro fim) sem levar a antiga junto */
 if(r){el.classList.add('fx');el.style.top=r.top+'px';el.style.left=r.left+'px';el.style.width=r.width+'px'}else el.style.top=y+'px';
 const fim=()=>{if(el._vsai!==fim)return;el._vsai=null;el.classList.remove('vsai','fx');el.style.top=el.style.left=el.style.width='';try{a&&a.cancel()}catch{}};
 el._vsai=fim;
 try{a=el.animate([{opacity:1},{opacity:0}],{duration:110,easing:'ease-out',fill:'forwards'});a.finished.then(fim,fim)}catch{fim()}}
route=function(){const de=lastTab;if(de!==undefined&&window.CASA)CASA.vista(de);const mexe=de!==undefined&&!calm(),velha=mexe?document.getElementById('v-'+de):null,
  y=velha&&velha.classList.contains('on')?velha.offsetTop-(scrollY||0):null,
  solta=y!=null&&velha.parentNode&&getComputedStyle(velha.parentNode).transform==='none',r=solta?velha.getBoundingClientRect():null;
 route0();const t=document.body.dataset.tab;dockPill(de!==undefined);
 if(t!==de){const v=document.getElementById('v-'+t);if(v&&v._vsai)v._vsai(); // voltou pra aba que ainda estava saindo
  if(v&&mexe){const dir=TABO.indexOf(t)>TABO.indexOf(de)?1:-1;
   if(velha&&y!=null&&velha!==v)tabSai(velha,y,r);
   if(!(window.CASA&&CASA.estreia(t))){an(v,[{opacity:0},{opacity:1}],{duration:150,easing:'ease-out'});
    an(v,[{transform:`translate3d(${dir*10}px,0,0)`},{transform:'none'}],{duration:340,easing:E_OUT})}
   an(document.querySelector(`.vdock nav a[data-t="${t}"] svg`),[{transform:'scale(.76)'},{transform:'none'}],{duration:560,easing:POP})}
  if(de!==undefined)hap('sel');lastTab=t}};
removeEventListener('hashchange',route0);addEventListener('hashchange',()=>route());
/* tocar na aba em que você já está leva pro topo (como no iPhone) */
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('.vdock nav a[data-t]');if(!a||a.dataset.t!==document.body.dataset.tab)return;
 e.preventDefault();if((scrollY||0)<2)return;hap('leve');try{scrollTo({top:0,behavior:calm()?'auto':'smooth'})}catch{scrollTo(0,0)}});

/* ---------- conversa ---------- */
const VG=shell('v-gestor');
if(VG){const lg=document.querySelector('#v-gestor .vlegacy'),area=lg&&lg.querySelector('#chatArea');VG.innerHTML=`<div class="vnav"><a class="vr" href="#inicio" aria-label="Voltar">${VI('back',22)}</a><span class="vdhead">${ditoImg('oi')}<strong>Dito</strong></span>${eyeBtn()}</div>`;if(area)VG.appendChild(area)}
const PR=[['chart','Como tá meu mês?','Como tá meu mês até agora?'],['calendar','O que vence hoje?','O que vence hoje e nos próximos dias?'],['wallet','Quanto posso gastar hoje?','Quanto posso gastar hoje?'],['arrows','Como dividir o salário?','Caiu um dinheiro, me ajuda a dividir.'],['knot','Qual dívida ataco primeiro?','Qual dívida eu ataco primeiro agora?']];
/* conversa antes de a IA ligar: o Dito se apresenta e conta o que vai fazer; o que a pessoa escreve fica só na tela */
const iaOff=()=>!!(GW&&GW.ia&&GW.ia()===false),CHOFF=[];
const quandoIA=()=>Date.now()<Date.parse('2027-02-01T03:00:00Z')?'Em janeiro':'Logo';
function ditoOff(nm){const it=(ic,t,d)=>`<li>${icon(ic)}<span><strong>${t}</strong><small>${d}</small></span></li>`;
 return `<div class="cstage vthread vchoff">${ditoImg('oi',{cls:'vdhero',big:true})}<h1>${nm?'Oi, '+esc(nm)+'! ':'Oi! '}Tudo bem?</h1>
 <p>Eu ainda não tô ligado aqui na conversa. ${quandoIA()} eu chego, e vou ser uma IA de verdade dentro da Desatou: conheço o seu dinheiro e falo no tom que você escolheu.</p>
 <div class="vchoff-c"><b>O que eu vou fazer aqui</b><ul>
 ${it('chat','Tirar dúvida na hora','“Posso pedir esse iFood?” “Dá pra comprar o tênis?” Eu olho o saldo, o teto de hoje e as contas antes de responder.')}
 ${it('target','Planejar com você','Divido o que entrou, monto o mês e o caminho pra quitar as dívidas, uma por uma.')}
 ${it('calendar','Anotar por você','Conta na agenda, lembrete, nota. É só falar, até por áudio.')}
 ${it('camera','Ler uma foto','Boleto, fatura ou proposta de acordo: você manda, eu leio e digo o que fazer.')}
 ${it('help','Explicar sem enrolação','Juros, score, acordo, reserva. Do jeito que você entende.')}
 </ul></div>
 <p class="vchoff-f">Vou ler só o que você deixou no app. Não faço Pix nem pagamento, e não indico investimento. Até lá, o teto de hoje, a agenda, as dívidas e o score já tão funcionando.</p></div>`}
addEventListener('gw-ia',()=>{try{renderChat()}catch{}});
/* a apresentação abre do começo: a aba da conversa rola pro fim (pra última mensagem), e aqui ainda não tem mensagem */
addEventListener('hashchange',()=>{if(location.hash==='#gestor'&&iaOff()&&!CHOFF.length)setTimeout(()=>{try{scrollTo(0,0)}catch{}},90)});
{const _send=send;send=async function(text){if(!iaOff())return _send.apply(this,arguments);
 const t=String(text||'').trim(),ci=document.getElementById('chatIn');if(!t)return;
 if(ci){ci.value='';try{autosize()}catch{}}try{if(typeof clearPhoto==='function')clearPhoto(true)}catch{}
 CHOFF.push({role:'user',text:t},{role:'assistant',text:`${quandoIA()} eu chego e respondo isso direitinho. Quando eu ligar, manda de novo que eu olho o seu dinheiro antes de responder. Até lá, o teto de hoje e a agenda já tão aí pra você.`});
 hap('leve');renderChat();setTimeout(()=>{try{scrollTo(0,document.body.scrollHeight)}catch{}},60)}}
const _rch=renderChat;let CHN=-1,CHT=-1e9;renderChat=function(){_rch();const box=document.getElementById('chatArea');if(!box)return;
 if(isFree())return;
 /* a resposta que acabou de chegar aparece no lugar, de leve (a tela é redesenhada mais de uma vez nesse instante, então o tempo continua de onde estava) */
 if(!S.busy){const n=S.chat.length,u=S.chat[n-1];if(CHN>=0&&n>CHN&&u&&u.role!=='user')CHT=performance.now();CHN=n;
  const dt=performance.now()-CHT;if(dt<300&&!calm()){const el=box.querySelector('#msgs>:last-child');const x=an(el,[{opacity:0,transform:'translate3d(0,6px,0)'},{opacity:1,transform:'none'}],{duration:300,easing:E_OUT});try{if(x)x.currentTime=dt}catch{}}}
 const nm=firstName(),off=iaOff();
 if(off)box.innerHTML=ditoOff(nm)+(CHOFF.length?`<div class="msgs" id="msgs">${CHOFF.map(bub).join('')}</div>`:'');
 else if(!S.chat.length){box.innerHTML=`<div class="cstage vthread">${ditoImg('oi',{cls:'vdhero',big:true})}<h1>${nm?'Oi, '+esc(nm)+'. ':'Oi. '}Eu sou o Dito.</h1><p>Por onde a gente começa?</p></div>`}
 let pr=document.getElementById('vPrompts');const comp=document.getElementById('composer');
 if(pr)pr.hidden=off;
 if(comp&&!pr){pr=document.createElement('div');pr.id='vPrompts';pr.className='vprompts';comp.prepend(pr);const f=document.createElement('p');f.className='vsim';f.textContent='O Dito lê só o que você deixou. Não faz Pix nem pagamento.';comp.appendChild(f)}
 /* com a conversa andando, as sugestões viram uma fileira só, de arrastar pro lado (empilhadas, cobriam as últimas mensagens) */
 if(pr){pr.classList.toggle('row',S.chat.length>0);setH(pr,PR.map(([ic,l,q])=>B(`data-sug="${esc(q)}"`,VI(ic,19)+esc(l),'vpill')).join(''))}};
/* o fim da conversa respeita a altura de verdade da caixa de escrever (sugestões, foto anexada, texto em várias linhas) */
{const comp=document.getElementById('composer');if(comp&&'ResizeObserver' in window)new ResizeObserver(()=>{const h=comp.offsetHeight;if(h)document.documentElement.style.setProperty('--vcomp',h+'px')}).observe(comp)}
{const ci=document.getElementById('chatIn');if(ci)ci.placeholder='Escreva uma pergunta'}
{const sbn=document.getElementById('sendBtn');if(sbn)sbn.innerHTML=VI('send',20)}
{const mic=document.getElementById('mic');if(mic)mic.innerHTML=VI('mic',20)}

/* ---------- abertura ---------- */
/* abertura: a camada com o nome saiu; quem abre o app é o "d" (web/movimento.js) */
document.title='Desatou';

/* ---------- movimento: cascata, números e barras ---------- */
const V={};
V.cascade=function(els,o={}){if(calm())return;const dist=o.dist||12,dur=o.dur||380,step=o.step||26,delay=o.delay||0;let i=0;
 for(const el of els){if(i>=8)break;if(!el||!el.getClientRects||!el.getClientRects().length)continue;
  el.animate([{opacity:0,transform:`translateY(${dist}px)`},{opacity:1,transform:'none'}],{duration:dur,delay:delay+i*step,easing:E_OUT,fill:'backwards'});i++}};
const ROLL=new Map();
V.roll=function(root){if(!root)return;root.querySelectorAll('.vmoney[data-k][data-v]').forEach(el=>{const k=el.dataset.k,to=+el.dataset.v,from=ROLL.get(k);ROLL.set(k,to);
 if(from==null||from===to||calm()||HIDE)return;const n=el.querySelector('.n'),c=el.querySelector('.cent');if(!n)return;
 el.classList.add('rola');const t0=performance.now(),D=Math.min(900,460+Math.log10(Math.abs(to-from)+1)*90);
 const step=now=>{const k2=Math.min(1,(now-t0)/D),e=1-Math.pow(1-k2,4),v=from+(to-from)*e,[p,q]=f2(Math.abs(v)).split(',');n.textContent=p;if(c)c.textContent=','+q;if(k2<1)requestAnimationFrame(step);else el.classList.remove('rola')};requestAnimationFrame(step)})};
V.fill=function(root){if(!root||calm())return;root.querySelectorAll('.vtrack i').forEach(i=>{if(i._f)return;i._f=1;const w=i.style.getPropertyValue('--w');i.style.setProperty('--w','0%');requestAnimationFrame(()=>requestAnimationFrame(()=>i.style.setProperty('--w',w)))});
 root.querySelectorAll('circle.fg').forEach(c=>{if(c._f)return;c._f=1;const d=c.getAttribute('stroke-dasharray');c.setAttribute('stroke-dasharray','0 265');requestAnimationFrame(()=>requestAnimationFrame(()=>c.setAttribute('stroke-dasharray',d)))})};
V.swap=function(el,dir){if(!el||calm())return;el.animate([{opacity:0,transform:`translateX(${dir*22}px)`},{opacity:1,transform:'none'}],{duration:320,easing:E_OUT})};
V.height=function(el,h0){if(!el||calm())return;const h1=el.offsetHeight;if(h0===h1)return;el.style.overflow='hidden';el.animate([{height:h0+'px'},{height:h1+'px'}],{duration:420,easing:E_IO}).finished.then(()=>{el.style.overflow=''}).catch(()=>{})};
window.GWsair=(el)=>anim(el,[{opacity:1},{opacity:0,transform:'translateX(40px)'}],{duration:260,easing:E_OUT,fill:'forwards'});

/* toque: comprime a 97,1% em 85 ms e volta em 360 ms, freando, sem quique (uma regra para o app inteiro, medida do desenho 03-01) */
{const st=document.createElement('style');st.textContent=`
body.vio button,body.vio .vr,body.vio a.vlink,body.vio .vdock nav a,body.vio label.vrow{transition:transform .36s ${E_VEM},filter .2s ${E_OUT},background-color ${T.ui}ms ${E_OUT},color ${T.ui}ms ${E_OUT},opacity ${T.ui}ms ${E_OUT},border-color ${T.ui}ms ${E_OUT},box-shadow ${T.ui}ms ${E_OUT}}
body.vio button:active,body.vio a.vr:active,body.vio label.vrow:active{transform:scale(.971);filter:brightness(.9);transition:transform ${T.tap}ms ${E_OUT},filter ${T.tap}ms ${E_OUT}}
body.vio .vdream:active,body.vio .vdcard:active{transform:scale(.982)}
body.vio .vrow:active,body.vio .vline:active{transform:none;background:#ffffff08}
body.vio .vcal button:active,body.vio .vseven button:active{transform:scale(.92)}
body.vio .vmon:active{transform:scale(.96)}
body.vio button[disabled]:active{transform:none;filter:none}
@media (hover:hover) and (pointer:fine){body.vio button:hover{filter:brightness(1.08)}}
@media (prefers-reduced-motion:reduce){body.vio button:active,body.vio .vdream:active,body.vio .vdcard:active{transform:none}}`;document.head.appendChild(st)}
addEventListener('touchstart',()=>{},{passive:true});

/* puxar pra atualizar o Início: agora é o "d" (web/movimento.js) */

/* gesto lateral na arena: o nó acompanha o dedo. Soltou depois do limite (ou num peteleco), troca de dívida;
   antes disso, volta na mola. Com uma dívida só, ele estica um pouco e volta (não tem pra onde ir). */
{let W=null;const moldura=()=>VDV.querySelector('#vStage .vmon .fr');
 const volta=()=>{const f=moldura();if(!f)return;const de=f.style.transform;f.style.transform='';if(de&&!calm())an(f,[{transform:de},{transform:'none'}],{duration:520,easing:SPRING})};
 VDV.addEventListener('pointerdown',e=>{if(!e.target.closest('#vStage .vmon')||(e.pointerType==='mouse'&&e.button))return;
  W={id:e.pointerId,x:e.clientX,y:e.clientY,lx:e.clientX,lt:performance.now(),v:0,on:false,n:dvList().length}});
 VDV.addEventListener('pointermove',e=>{if(!W||e.pointerId!==W.id)return;const dx=e.clientX-W.x,dy=e.clientY-W.y;
  if(!W.on){if(Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)){W=null;return}if(Math.abs(dx)<8)return;W.on=true}
  const now=performance.now();if(now>W.lt){W.v=.6*W.v+.4*(e.clientX-W.lx)/(now-W.lt);W.lx=e.clientX;W.lt=now}
  const f=moldura();if(!f||calm())return;const x=W.n>1?dx:dx*.3;
  f.style.transform=`translate3d(${x.toFixed(1)}px,0,0) scale(${(1-Math.min(.1,Math.abs(x)/1800)).toFixed(3)})`});
 const solta=e=>{if(!W||e.pointerId!==W.id)return;const w=W;W=null;if(!w.on)return;const dx=e.clientX-w.x;VDV._sw=performance.now();
  if(e.type==='pointerup'&&w.n>1&&(Math.abs(dx)>70||(Math.abs(w.v)>.45&&Math.abs(dx)>20&&Math.sign(w.v)===Math.sign(dx))))dvGo(dx<0?1:-1);else volta()};
 VDV.addEventListener('pointerup',solta);VDV.addEventListener('pointercancel',solta);
 VDV.addEventListener('click',e=>{if(VDV._sw&&performance.now()-VDV._sw<350&&e.target.closest('.vmon')){e.preventDefault();e.stopImmediatePropagation()}},true)}

/* ---------- o que era do visual antigo e só gasta bateria ---------- */
glInit=function(){};edgeKick=function(){};heroFade=function(){};deckFx=function(){};notch=function(){};
try{applySky=function(){}}catch{}

/* ---------- primeiro acesso: mesmo fluxo, visual Violeta ---------- */
const OBF={dados:'oi',cuidado:'apoio',dividas:'escuta',sonho:'ideia',tom:'oi',banco:'pensa'};
const OBG={dados:'Oi, eu sou o Dito',nome:'Sobre você',nasc:'Sobre você',entra:'Sua renda',renda:'Sua renda',sobra:'Sua renda',hoje:'Seu momento',pega:'Seu momento',cuidado:'Com você',motivo:'Seu momento',dividas:'Sua lista',sonho:'Seus sonhos',tom:'Tom de voz',banco:'Seu banco'};
const OBI={entra:{salario:'wallet',freela:'bolt',empresa:'bank',familia:'heart',beneficio:'shield',renda:'chart'},
 hoje:{vermelho:'knot',zero:'wallet',pouco:'coins',sobra:'magic',reserva:'chart'},
 pega:{impulso:'bolt',delivery:'food',cartao:'card',dividas:'knot',apostas:'target',foge:'fire',renda:'arrows',naosei:'help',familia:'heart',guardar:'coins',viagem:'plane'},
 cuidado:{zerar:'target',teto:'shield',nao:'moon'},
 motivo:{dividas:'knot',gastar:'bag',sonho:'flag',viagem:'plane',organizar:'calendar',render:'chart'}};
const TRI=['eye','key','shield','eyeOff'];
const dvIcon=n=>{n=String(n||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();return /cart|fatura|credito/.test(n)?'card':/luz|agua|energia|internet|celular|telefone|gas|conta /.test(n+' ')?'bolt':/emprest|banco|consign|cheque/.test(n)?'bank':/moto|carro|financ|veiculo/.test(n)?'car':/irma|mae|pai|tio|tia|amig|primo|prima|vo |pessoa/.test(n+' ')?'user':/imposto|ipva|iptu|receita/.test(n)?'bank':'knot'};
const OBV={i:-1};
const ob0=obRender;obRender=function(){const i0=OBV.i;let g=null;
 /* o passo que sai fica um instante por cima, indo embora pro lado, enquanto o novo chega (antes era um corte seco) */
 if(i0>=0&&i0!==OB.i&&!calm()){const card=document.getElementById('obCard'),old=card&&card.querySelector('.step');
  if(old&&old.offsetHeight){g=old.cloneNode(true);g._r=[old.offsetLeft,old.offsetTop-card.scrollTop,old.offsetWidth,old.offsetHeight];
   const a=old.querySelectorAll('input,textarea,select'),b=g.querySelectorAll('input,textarea,select');a.forEach((x,i)=>{try{b[i].value=x.value}catch{}})}}
 OBV.saiu=false;ob0();try{if(g&&i0!==OB.i&&OB.on)obSai(g,OB.i>i0?1:-1)}catch(x){console.warn('entrada violeta',x)}
 try{vOb(i0)}catch(x){console.warn('entrada violeta',x)}};
function obSai(g,dir){const card=document.getElementById('obCard');if(!card||!card.querySelector('.step'))return;const [l,t,w,h]=g._r;
 g.classList.add('vobg');g.setAttribute('aria-hidden','true');g.inert=true;g.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));
 g.style.cssText=`position:absolute;left:${l}px;top:${t}px;width:${w}px;height:${h}px;margin:0;pointer-events:none;z-index:3`;
 card.appendChild(g);OBV.saiu=!!g.querySelector('.go');const fim=()=>g.remove();
 const go=g.querySelector('.go');[...g.children].forEach(el=>{el.animate(el===go?[{opacity:1},{opacity:0}]:[{opacity:1,transform:'none'},{opacity:0,transform:`translate3d(${-dir*24}px,0,0)`}],{duration:150,easing:'cubic-bezier(.4,0,1,1)',fill:'forwards'})});
 setTimeout(fim,170)}
function vOb(i0){const ob=document.getElementById('ob');if(!ob)return;const st=obSteps(),q=st[Math.max(0,Math.min(OB.i,st.length-1))];if(!q)return;OBV.i=OB.i;
 const back=document.getElementById('obBack');if(back&&!back._v){back._v=1;back.classList.remove('glass');back.innerHTML=VI('back',22)}
 const skip=document.getElementById('obSkip');let cnt=document.getElementById('vObN');
 if(!cnt&&skip){cnt=document.createElement('span');cnt.id='vObN';cnt.className='vcount';skip.before(cnt)}
 const counted=st.filter(x=>!['intro','result','load'].includes(x.ty)),ci=counted.indexOf(q),skipOn=skip&&!skip.classList.contains('obh');
 if(cnt){cnt.hidden=!(ci>=0&&!skipOn);cnt.textContent=ci>=0?(ci+1)+' / '+counted.length:''}
 if(skip)skip.style.display=skipOn?'':'none';
 const step=document.querySelector('#obCard .step');if(!step)return;
 const h1=step.querySelector('h1');
 if(h1&&!h1.closest('.pf')){h1.querySelectorAll('.hic').forEach(x=>x.remove());h1.textContent=h1.textContent.replace(/\s+/g,' ').trim()}
 if(OBG[q.k]&&h1&&!step.querySelector('.vguide'))h1.insertAdjacentHTML('beforebegin',`<p class="vguide">${ditoImg(OBF[q.k]||'escuta',{cls:'vdav vdg'})}<span>${OBG[q.k]}</span></p>`);
 if(q.ty==='intro'){const wm=step.querySelector('.obwm');if(wm&&!wm.querySelector('img'))wm.insertAdjacentHTML('afterbegin','<img src="/marca/marca-vertical.webp" alt="Desatou"><p class="vtag">Uma conta de cada vez.</p>');
  const f=step.querySelector('.foot');if(f)f.innerHTML=VI('lock',14)+'Seus dados são seus.'}
 if(q.ty==='trust'){step.querySelectorAll('.tr1 .tic').forEach((t,i)=>{t.innerHTML=VI(TRI[i]||'shield',22)});if(h1&&!step.querySelector('.sub'))h1.insertAdjacentHTML('afterend','<p class="sub">Você escolhe o que compartilhar.</p>')}
 if(q.ty==='multi'||q.ty==='money'||q.ty==='dream')step.querySelectorAll('.opts .opt').forEach(b=>{if(b._v)return;b._v=1;const k=b.closest('.opts').dataset.k,ic=OBI[k]&&OBI[k][b.dataset.ob];b.innerHTML=(ic?VI(ic,18):'')+'<span>'+esc(b.textContent.trim())+'</span><span class="ck">'+VI('check',16)+'</span>'});
 if(q.ty==='one')step.querySelectorAll('.opts .opt').forEach(b=>{if(b._v)return;b._v=1;const k=b.closest('.opts').dataset.k,ic=(OBI[k]&&OBI[k][b.dataset.ob])||'sparkle';b.innerHTML=`<span class="wsym">${VI(ic,24)}</span><span class="wtx">${esc(b.textContent.trim())}</span><span class="wtick">${VI('check',14)}</span>`});
 if(q.ty==='tone')step.querySelectorAll('.opts .opt').forEach(b=>{if(b._v)return;b._v=1;const v=b.dataset.ob,T=TOMS_V.find(x=>x[0]===v),l=(OPC.tom.find(o=>o[0]===v)||[,''])[1];
  b.classList.add('vdto');b.innerHTML=`<span class="vdtw">${ditoImg('teto',{t:v})}</span><span class="vdtc"><span class="vbar"><strong>${esc(l)}${v==='pistola'?'<em>com palavrão</em>':''}</strong><span class="wtick">${VI('check',14)}</span></span><span class="ex">${esc(T?T[2]:'')}</span></span>`});
 if(q.ty==='debts'){step.querySelectorAll('.dvi').forEach(r=>{if(r._v)return;r._v=1;const b=r.querySelector('b');r.insertAdjacentHTML('afterbegin',r.classList.contains('dvr')?icon('downLeft','var(--v-mint)'):icon(dvIcon(b&&b.textContent)));const x=r.querySelector('.x');if(x)x.innerHTML=VI('close',17)});
  const mic=document.getElementById('dvMic');if(mic){const sv=mic.querySelector('svg');if(sv)sv.outerHTML=VI('mic',19)}}
 if(q.ty==='bank'&&h1&&!step.querySelector('.vconn')){const g=step.querySelector('.vguide')||h1;g.insertAdjacentHTML('beforebegin',`<div class="vconn" aria-hidden="true"><span class="t"><img src="/marca/simbolo.webp" alt=""></span><i><b></b><b></b><b></b></i><span class="t">${VI('bank',32)}</span></div>`)}
 if(q.ty==='result'){const pf=step.querySelector('.pf');if(pf&&!pf._v){pf._v=1;const ic=pf.querySelector('.ic');if(ic)ic.innerHTML=VI('sparkle',38);const lab=pf.querySelector('.kick.sm');if(lab){lab.className='vpflab'}
   step.insertAdjacentHTML('afterbegin','<img class="vmarkr" src="/marca/nome.svg" alt="Desatou">');
   const NLI=['knot','wallet','flag','target','calendar','chart'];step.querySelectorAll('.nl li i').forEach((x,j)=>{x.innerHTML=VI(NLI[j]||'sparkle',22)});
   const go=step.querySelector('[data-obfim]');if(go)go.textContent='Entrar na Desatou'}}
 if(q.ty==='load'){const sub=document.getElementById('ldS');if(sub&&S.bank&&S.bank.status==='ok')sub.innerHTML=VI('checkBadge',15)+'Banco conectado'}
 /* passo novo entra do lado certo: pra frente vem da direita, pra trás vem da esquerda */
 if(i0>=0&&i0!==OB.i&&!calm()){const dir=OB.i>i0?1:-1,kids=[...step.children].filter(x=>!x.classList.contains('go'));
  kids.forEach((el,j)=>{if(j>7)return;el.animate([{opacity:0,transform:`translateX(${dir*26}px)`},{opacity:1,transform:'none'}],{duration:440,delay:80+j*32,easing:E_OUT,fill:'backwards'})});
  /* o botão de baixo: se o passo anterior também tinha, só troca no lugar (não some e volta); senão, sobe */
  const go=step.querySelector('.go');if(go)go.animate(OBV.saiu?[{opacity:0},{opacity:1}]:[{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],OBV.saiu?{duration:160,easing:'ease-out'}:{duration:380,delay:120,easing:E_OUT,fill:'backwards'});
  if(dir>0)hap('leve')}
 if(i0<0&&!calm())[...step.children].forEach((el,j)=>{if(j>7)return;el.animate([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:520,delay:90+j*40,easing:E_OUT,fill:'backwards'})})}
{const oc0=obClose;obClose=function(later){OBV.i=-1;return oc0(later)}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#ob .opt');if(b)hap('sel')},true);

/* privacidade: mesmos textos, ícones novos */
trustSheet=nav(trustSheet,'Privacidade',()=>'trust',()=>{sb.querySelectorAll('.trust .tic').forEach((t,i)=>{t.innerHTML=VI(TRI[i]||'shield',22)})});

/* paleta: tudo na família violeta, sem o amarelo antigo */
try{PAL.splice(0,PAL.length,['#c3a4ff','#7c4ae0'],['#a98bff','#5d36cc'],['#cdb0ff','#8a55e8'],['#b596ff','#6b3fd6'],['#d2b8ff','#9161ec'],['#a07dff','#5a2fc4'],['#c8a8ff','#7646dc'],['#b99cff','#6a3ed3'])}catch{}
try{for(const k in PERFIS)PERFIS[k].c=['#e2ccff','#8a55e8']}catch{}
try{LVC.splice(0,4,'#75e0bd','#ceb7ff','#ffb38f','#ff928f')}catch{}
try{MFURIA[2][1]='#ffb38f'}catch{}

/* ---------- golpe: o pagamento acerta o nó ----------
   Impacto com clarão e faíscas, uma parada curtinha no pico, recuo que volta na mola e o número do golpe.
   Golpe que leva 20% ou mais do que falta treme o palco. Quitou: ele treme, desaba, some em poeira e só
   então vem o "Derrotado!" (tudo antes de 1,5 s, que é quando o Dito entra). Com Reduzir movimento, fica
   o jeito antigo: número e texto, sem pulo. */
function golpeFx(st,n,cy,po,k=1){const r=st.getBoundingClientRect(),cx=r.width/2,y=r.height*cy;
 for(let i=0;i<n;i++){const s=document.createElement('i'),a=po?Math.PI*(1+Math.random()):Math.random()*Math.PI*2,d=po?30+Math.random()*80:(56+Math.random()*96)*k,w=po?20+Math.random()*22:(3+Math.random()*3)*k;
  s.className='vfx'+(po?' po':'');s.setAttribute('aria-hidden','true');
  s.style.cssText=po?`left:${cx-w/2}px;top:${y-w/2}px;width:${w}px;height:${w}px`:`left:${cx-w/2}px;top:${y-w*1.3}px;width:${w}px;height:${w*2.6}px;rotate:${(a+Math.PI/2).toFixed(2)}rad;background:${['#fff','#e9dcff','#ceb7ff'][i%3]}`;
  st.appendChild(s);const fim=()=>s.remove();
  const x=an(s,po?[{translate:'0 0',scale:'.4',opacity:.55},{translate:`${(Math.cos(a)*d).toFixed(0)}px ${(Math.sin(a)*d*.45).toFixed(0)}px`,scale:'1.5',opacity:0}]
   :[{translate:'0 0',scale:'1',opacity:1},{translate:`${(Math.cos(a)*d).toFixed(0)}px ${(Math.sin(a)*d+24).toFixed(0)}px`,scale:'.3',opacity:0}],
   {duration:(po?620:440)+Math.random()*320,easing:'cubic-bezier(.15,.8,.3,1)',fill:'forwards'});if(x)x.finished.then(fim,fim);else fim()}}
let GOLPE=0; // até quando a cena do golpe é dona da tela (o aviso de troféu espera, mais abaixo)
if(typeof mEvento==='function'){const ev0=mEvento;
 mEvento=function(mon,nome,v,fim){if(mon)GOLPE=Date.now()+(nome==='derrotado'?1750:1050);
  if(!mon||calm()||!mon.animate)return ev0(mon,nome,v,fim);
  const st=mon.parentNode,im=mon.querySelector('img'),forte=nome!=='apanhando',caiu=nome==='derrotado',dir=Math.random()<.5?-1:1;
  /* o "Derrotado!" e a marca de caído não dependem de nenhuma animação dar certo */
  if(caiu){mon.classList.add('caiu');if(fim)setTimeout(fim,900)}
  try{if(typeof mDano==='function')mDano(st,v);if(forte){const n=st.querySelector('.dmg:last-of-type');if(n){n.classList.add('forte');if(caiu)n.classList.add('fim')}}
   golpeFx(st,forte?18:10,.56,false,forte?1.35:1)}catch(x){console.warn('golpe',x)}
  hap(forte?'forte':'leve');
  an(im,[{filter:'brightness(1) saturate(1)'},{filter:'brightness(2.3) saturate(1.5)',offset:.1},{filter:'brightness(1.2) saturate(1.1)',offset:.42},{filter:'brightness(1) saturate(1)'}],{duration:540,easing:'ease-out'});
  /* recuo: bate rápido, segura uns 70 ms no pico (dá peso) e volta na mola */
  const pico={translate:`${dir*(forte?17:10)}px 3px`,rotate:`${dir*(forte?5:3)}deg`,scale:'.92 1.06'},zero={translate:'0 0',rotate:'0deg',scale:'1 1'};
  an(mon,[{...zero,easing:'cubic-bezier(.2,.9,.3,1)'},{...pico,offset:.12},{...pico,offset:.22,easing:POP},zero],{duration:forte?780:640})
   ||an(mon,[zero,{...pico,offset:.14},zero],{duration:520,easing:'ease-out'});
  if(forte)an(st,[{translate:'0 0'},{translate:'-5px 2px'},{translate:'4px -2px'},{translate:'-3px 1px'},{translate:'2px 0'},{translate:'0 0'}],{duration:230,easing:'linear'});
  if(!caiu)return;
  setTimeout(()=>{if(mon.isConnected)an(mon,[{translate:'0 0'},{translate:'-4px 0'},{translate:'4px 0'},{translate:'-4px 0'},{translate:'3px 0'},{translate:'-2px 0'},{translate:'0 0'}],{duration:300,easing:'linear'})},280);
  setTimeout(()=>{if(!mon.isConnected)return;hap('forte');
   /* desaba no chão e some; se a animação não rodar, some do mesmo jeito */
   an(mon,[{scale:'1 1',translate:'0 0',opacity:1,filter:'grayscale(0) brightness(1)'},{scale:'1.2 .1',translate:'0 4%',opacity:0,filter:'grayscale(1) brightness(.5)'}],{duration:340,easing:'cubic-bezier(.55,0,1,.45)',fill:'forwards'})||(mon.style.opacity='0');
   const luz=st.querySelector('.arn-glow');if(luz)an(luz,[{opacity:getComputedStyle(luz).opacity},{opacity:0}],{duration:340,easing:'ease-in',fill:'forwards'});
   setTimeout(()=>{if(st.isConnected)try{golpeFx(st,11,.86,true);golpeFx(st,12,.8,false)}catch(x){}},250)},590)}}

/* O troféu espera a vez dele: primeiro o nó apanha, depois vem o prêmio. A tela se atualiza antes de o
   servidor responder, então a fila de troféus andava na hora do toque: o aviso descia por cima do número do
   golpe e, na quitação, o troféu grande abria antes do nó cair e do "Dito e feito!". Agora a fila espera o
   golpe acabar e, quando a dívida é quitada, o Dito fechar. Nada se perde: é a mesma fila, só anda depois. */
if(typeof payDebt==='function'&&typeof cqPump==='function'&&typeof CQ==='object'){const pd0=payDebt,pump0=cqPump;
 payDebt=async function(id,v){GOLPE=Date.now()+8000;let ok=false;
  try{ok=await pd0(id,v)}finally{GOLPE=ok?Date.now()+700:0;try{cqPump()}catch(x){}}
  return ok};
 cqPump=function(){let f=GOLPE-Date.now();try{if(f<=0&&DITO.busy)f=500}catch(x){}
  if(f>0&&!CQ.busy&&CQ.q.length){clearTimeout(CQ.wt);CQ.wt=setTimeout(cqPump,Math.min(f,8000)+60);return}
  return pump0.apply(this,arguments)}}

/* teclado do "Caiu dinheiro": o valor responde a cada tecla; tecla que não cabe (limite ou 3ª casa) balança */
if(typeof kpKey==='function'&&typeof kp==='object'){const k0=kpKey;kpKey=function(k){const antes=kp.s;k0(k);const v=document.getElementById('kpv');if(!v)return;
 if(kp.s===antes){if(k==='<'||k===',')return;hap('warn');if(!calm())v.animate([{transform:'translateX(0)'},{transform:'translateX(-7px)'},{transform:'translateX(6px)'},{transform:'translateX(-4px)'},{transform:'translateX(0)'}],{duration:260,easing:'ease-out'});return}
 hap('sel');if(!calm())v.animate([{transform:`scale(${k==='<'?.95:1.07})`},{transform:'none'}],{duration:300,easing:E_OUT})}}

/* conversa: a mensagem nova sobe do campo de escrever; a resposta do Dito chega no lugar do "Fazendo as contas…" */
{const area=document.getElementById('chatArea');
 if(area&&'MutationObserver' in window)new MutationObserver(ms=>{if(calm())return;for(const m of ms){if(!m.target||m.target.id!=='msgs'||!m.previousSibling&&m.addedNodes.length>2)continue;
  m.addedNodes.forEach((n,i)=>{if(n.nodeType!==1||!n.animate)return;const eu=n.classList.contains('mu');
   n.animate([{opacity:0,transform:`translate3d(0,${eu?16:8}px,0) scale(${eu?.94:.98})`},{opacity:1,transform:'none'}],{duration:eu?360:300,delay:eu?0:140,easing:E_OUT,fill:'backwards'})})}}).observe(area,{childList:true,subtree:true})}

/* ================= reais nos campos de valor =================
   Todo campo de dinheiro mostra o R$ e o ponto de milhar enquanto a pessoa digita (8.000 não se confunde com
   80.000), do mesmo jeito do teclado do "Caiu dinheiro". A vírgula dos centavos entra quando ela digita, com
   até duas casas. O app continua lendo com num(), que já entende "R$ 8.000,50".
   Ponto digitado: tem teclado de número que só traz o ponto (alguns Android, iPhone com a região de fora), então
   ele vale como vírgula, e vira milhar se vierem três números depois dele (8.000). É a mesma leitura do num().
   Campo de dinheiro = input com inputmode="decimal" (menos o de juros, que é porcentagem; pra tirar outro da
   regra, data-cru). Dentro de <label class="money"> o R$ já vem ao lado, então o campo fica só com o número. */
const VAL={q:'input[inputmode="decimal"]:not(#dfJur):not([data-cru])',
 neg:el=>/saldo|^vxS\d|^obExtS\d/i.test(el.id||''), // saldo de conta pode estar negativo
 pre:el=>el.closest('label.money')?'':'R$ ',
 mil:i=>i.replace(/\B(?=(\d{3})+(?!\d))/g,'.'),
 // número -> texto do campo: inteiro sem centavos, quebrado com duas casas
 deN(n,el){const a=Math.round(Math.abs(n)*100),i=Math.floor(a/100),c=a%100;
  return (n<0&&a&&VAL.neg(el)?'-':'')+VAL.pre(el)+VAL.mil(String(i))+(c?','+String(c).padStart(2,'0'):'')},
 // o que está sendo digitado -> texto do campo: só dígitos e a primeira vírgula contam
 deT(t,el){const neg=VAL.neg(el)&&String(t).includes('-');let s=String(t).replace(/[^\d,]/g,'');const k=s.indexOf(',');
  const i=(k<0?s:s.slice(0,k)).replace(/^0+(?=\d)/,'').slice(0,9),d=k<0?null:s.slice(k+1).replace(/,/g,'').slice(0,2);
  if(!i&&d==null)return neg?'-':'';
  return (neg?'-':'')+VAL.pre(el)+VAL.mil(i||'0')+(d!=null?','+d:'')},
 // onde o cursor está, sem depender do R$ e dos pontos: antes da vírgula, quantos dígitos ficam à direita dele;
 // depois da vírgula, quantos centavos ficam à esquerda
 onde(t,pos){const k=t.indexOf(',');return k>=0&&pos>k?{dec:t.slice(k+1,pos).replace(/\D/g,'').length}:{dir:(k<0?t.slice(pos):t.slice(pos,k)).replace(/\D/g,'').length}},
 poe(el,o){const v=el.value,k=v.indexOf(',');let p,c=0;
  if(o.dec!=null){p=k<0?v.length:k+1;while(k>=0&&p<v.length&&c<o.dec){if(/\d/.test(v[p]))c++;p++}}
  else{p=k<0?v.length:k;while(p>0&&c<o.dir){p--;if(/\d/.test(v[p]))c++}
   if(p>0&&v[p-1]==='.')p--; // encostado no número que acabou de entrar, não depois do ponto
   const m=v.search(/\d/);if(m>=0&&p<m)p=m} // nunca antes do primeiro número
  try{el.setSelectionRange(p,p)}catch(e){}},
 // valor que chegou inteiro (veio do app, foi colado ou preenchido de uma vez): lê como o app lê e escreve do jeito certo
 inteiro(el){const t=el.value;if(!t)return;const n=num(t);const novo=Number.isFinite(n)?VAL.deN(n,el):VAL.deT(t,el);if(novo!==t)el.value=novo},
 pt:new WeakSet(), // campos em que a vírgula de agora nasceu de um ponto digitado
 antes:null};
if(typeof num==='function'){
 const eh=el=>el&&el.matches&&el.matches(VAL.q);
 document.addEventListener('beforeinput',e=>{const el=e.target;if(eh(el))VAL.antes={el,v:el.value,a:el.selectionStart,b:el.selectionEnd,t:e.inputType||''}},true);
 document.addEventListener('input',e=>{const el=e.target;if(!eh(el))return;const an=VAL.antes&&VAL.antes.el===el?VAL.antes:null;VAL.antes=null;
  try{const tipo=e.inputType||'';
  // colado, solto ou preenchido de uma vez (mais de um caractere no mesmo evento): vale a leitura do app,
  // que entende 1.234,56 e 1234.56
  if(!tipo||/Paste|Drop|Replacement/.test(tipo)||(tipo==='insertText'&&e.data&&e.data.length>1)){VAL.pt.delete(el);VAL.inteiro(el);return}
  let bruto=el.value,pos=el.selectionStart==null?bruto.length:el.selectionStart;
  // apagar em cima do ponto (ou do R$) apaga o número de antes, em vez de não fazer nada
  if(an&&tipo==='deleteContentBackward'&&an.a===an.b&&an.a>0&&!/[\d,-]/.test(an.v[an.a-1])){
   let j=an.a-1;while(j>0&&!/[\d,]/.test(an.v[j-1]))j--;
   if(j>0){bruto=an.v.slice(0,j-1)+an.v.slice(an.a);pos=j-1}else{bruto=an.v;pos=0}}
  // ponto digitado num campo ainda sem vírgula vale como vírgula (teclado que só tem ponto)...
  if(e.data==='.'&&pos>0&&bruto[pos-1]==='.'&&!bruto.includes(',')){bruto=bruto.slice(0,pos-1)+','+bruto.slice(pos);VAL.pt.add(el)}
  // ...e vira milhar quando chegam três números depois dele: 8.000 é oito mil, como o num() lê
  if(VAL.pt.has(el)){const k=bruto.indexOf(',');
   if(k<0)VAL.pt.delete(el);
   else if(bruto.slice(k+1).replace(/\D/g,'').length>2){bruto=bruto.slice(0,k)+bruto.slice(k+1);if(pos>k)pos--;VAL.pt.delete(el)}}
  const o=VAL.onde(bruto,pos),novo=VAL.deT(bruto,el);
  if(novo!==el.value)el.value=novo;
  VAL.poe(el,o)}catch(x){/* se a máscara falhar, o campo continua aceitando o que a pessoa digita */}},true);
 // ao sair do campo: "8.000," vira "8.000" e "8.000,5" vira "8.000,50"
 document.addEventListener('focusout',e=>{const el=e.target;if(!eh(el))return;VAL.pt.delete(el);if(!el.value)return;try{const n=num(el.value);el.value=Number.isFinite(n)?VAL.deN(n,el):''}catch(x){}},true);
 // valor que o app já traz preenchido (editar dívida, sonho, conta): entra formatado
 const prep=r=>{if(!r||r.nodeType!==1)return;try{if(eh(r))VAL.inteiro(r);else if(r.querySelectorAll)r.querySelectorAll(VAL.q).forEach(VAL.inteiro)}catch(x){}};
 if('MutationObserver' in window)new MutationObserver(ms=>{for(const m of ms)m.addedNodes.forEach(prep)}).observe(document.documentElement,{childList:true,subtree:true});
 prep(document.body)}

/* troféu: vibração de sucesso no impacto (vinha da camada de movimento antiga) */
if(typeof trofeuShow==='function'){const t0=trofeuShow;trofeuShow=function(o){setTimeout(()=>hap('ok'),650);return t0(o)}}
/* ajuste do teto de outros dias não serve mais */
try{for(let i=localStorage.length-1;i>=0;i--){const k=localStorage.key(i);if(k&&k.startsWith('vio-teto-')&&k!=='vio-teto-'+TODAY)localStorage.removeItem(k)}}catch{}

/* primeira pintura */
renderTops();dockPill(false);
addEventListener('resize',()=>dockPill(false));
if(location.hostname==='127.0.0.1'||location.hostname==='localhost')window.GWdev={get S(){return S},renderAlerts:()=>renderAlerts(),renderAll:()=>renderAll(),V,P,PG};
/* peças pras telas que vêm depois (conquistas) */
window.VIO={bancoMsg,E_VEM,VI,B,R,perfilBtn,panel,head,icon,row,track,setH,hap,calm,anim,relendo,E_OUT,E_IO,E_NAV,SPRING,POP,T,V,P,PG,V_page,back,sh,sb,firstName,eyeBtn,dayLong,MESL,cash,reais,hide:()=>HIDE,quando,diaMes,frescor,txSorted,txRow,txIn,money,cardBox,multiBank,bankSub,isFree:()=>isFree(),paywall:k=>paywall(k),teto,gastoTipo,txCat,zId,zeroTexto,zeroFala,diaCurto,txName,tetoVai,droid,topTab,irAba,dreamIcon,tops:()=>renderTops()};
})();
