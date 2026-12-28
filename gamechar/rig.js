/* 게임 캐릭터 그리기 (그림 파일 없이 캔버스로 그려서 배경이 늘 투명해요)
   그림판은 640×700, 발바닥은 y=566. 새 모자·옷·소품은 아래 목록에 [이름, 그리는 함수]를 하나 더 넣으면 돼요. */
window.RIG=(function(){
const W=640,H=700,FOOT=566,INK='#2A2438',LW=7;
const P=f=>{const p=new Path2D();f(p);return p};
const rr=(x,y,w,h,r)=>P(p=>p.roundRect(x,y,w,h,r));
const el=(x,y,a,b,r=0)=>P(p=>p.ellipse(x,y,a,b,r,0,7));
const poly=a=>P(p=>{a.forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y));p.closePath()});
const svg=d=>new Path2D(d);
const starP=(x,y,r,k=.48)=>P(p=>{for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?r*k:r;p[i?'lineTo':'moveTo'](x+Math.cos(a)*q,y+Math.sin(a)*q)}p.closePath()});
const mix=(h,t,k)=>{const f=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)),a=f(h),b=f(t);return '#'+a.map((v,i)=>Math.round(v+(b[i]-v)*k).toString(16).padStart(2,'0')).join('')};
const dark=(h,k=.2)=>mix(h,'#3A2470',k),lite=(h,k=.4)=>mix(h,'#FFFFFF',k);
let c; // 지금 그리는 캔버스
/* 한 조각: 색 + 왼쪽 위에서 빛이 오는 그림자 + 테두리 */
function part(p,fill,o={}){c.fillStyle=fill;c.fill(p);
  if(o.shade!==0){c.save();c.clip(p);const q=P(z=>z.rect(-900,-900,2600,2600)),s=o.shade||12;q.addPath(p,{a:1,b:0,c:0,d:1,e:-s,f:-s*.8});c.fillStyle=o.sc||dark(fill);c.fill(q,'evenodd');if(o.in)o.in();c.restore()}
  if(o.line!==0){c.lineWidth=o.line||LW;c.strokeStyle=INK;c.stroke(p)}}
const flat=(p,fill)=>{c.fillStyle=fill;c.fill(p)};
const line=(p,w=6,col=INK)=>{c.lineWidth=w;c.strokeStyle=col;c.stroke(p)};
const at=(x,y,deg,f)=>{c.save();c.translate(x,y);c.rotate(deg*Math.PI/180);f();c.restore()};

/* ===== 종류 ===== */
const FUR=['#F6A94A','#F4C9A0','#FFFFFF','#8A6248','#6C6A78','#F49AB4','#7CC7F0','#8ED36B','#B79AEB','#FFD84D'];
const KINDS=[
 {id:'human',name:'사람',hair:1,cloth:1,cols:['#FFE0C7','#F9CDA6','#E8AE7E','#C78754','#8D5A3A','#6B432C']},
 {id:'cat',name:'고양이',cloth:1,tail:1,cols:FUR},
 {id:'rabbit',name:'토끼',cloth:1,cols:['#FFFFFF','#F7BBD0','#F4D5B0','#8A6248','#9A98A8','#7CC7F0','#B79AEB','#FFD84D']},
 {id:'bear',name:'곰',cloth:1,cols:['#B57B4E','#F4D5B0','#FFFFFF','#6C5448','#F49AB4','#7CC7F0','#FFD84D','#8ED36B']},
 {id:'dog',name:'강아지',cloth:1,tail:1,cols:['#F4D5B0','#FFFFFF','#D99550','#8A6248','#6C6A78','#FFD84D','#7CC7F0','#F49AB4']},
 {id:'dino',name:'공룡',cloth:1,tail:1,cols:['#7ACB6A','#4DB9A4','#5BA7EE','#F08A5D','#E9688C','#A184E6','#FFD84D','#8893A8']},
 {id:'robot',name:'로봇',cloth:1,cols:['#C9D6E4','#7CC7F0','#FFD84D','#F0805D','#8ED36B','#B79AEB','#F49AB4','#6A7488']},
 {id:'dokkaebi',name:'도깨비',hair:1,cloth:1,cols:['#7DB7F0','#F0806E','#8ED36B','#B79AEB','#F9CDA6','#4DB9A4']},
 {id:'slime',name:'슬라임',blob:1,cols:['#6FDC8C','#5EC3F5','#FF8FB1','#FFC83D','#A98BF2','#FF7A5C','#53D6C7','#6A7488']},
 {id:'ghost',name:'유령',blob:1,cols:['#FFFFFF','#D9CCFF','#C4ECFF','#FFD3E0','#D3F5D0','#FFE9A8','#6C6A88']},
];
const kindOf=id=>KINDS.find(k=>k.id===id);

/* ===== 표정 ===== */
const EL=292,ER=372,EY=246; // 오른쪽을 살짝 보는 얼굴
const two=f=>{f(EL,-1);f(ER,1)};
const EYES=[
 ['동글',()=>two(x=>{flat(el(x,EY,14,20),INK);flat(el(x+4,EY-7,5,7),'#fff')})],
 ['반짝',()=>two(x=>{flat(el(x,EY,21,26),INK);flat(el(x+6,EY-9,8,10),'#fff');flat(el(x-7,EY+10,4.5,5.5),'#fff')})],
 ['콕콕',()=>two(x=>flat(el(x,EY,9,10),INK))],
 ['웃는 눈',()=>two(x=>line(P(p=>p.arc(x,EY+8,17,Math.PI*1.12,Math.PI*1.88)),8))],
 ['용감',()=>two((x,s)=>{flat(el(x,EY+3,14,19),INK);flat(el(x+4,EY-3,5,7),'#fff');line(P(p=>{p.moveTo(x+s*20,EY-35);p.lineTo(x-s*17,EY-23)}),9)})],
 ['졸린 눈',()=>two(x=>{c.save();c.beginPath();c.rect(x-30,EY-2,60,40);c.clip();flat(el(x,EY,16,19),INK);c.restore();line(P(p=>{p.moveTo(x-20,EY-2);p.lineTo(x+20,EY-2)}),8)})],
 ['심술',()=>two((x,s)=>{const e=el(x,EY,23,23);flat(e,'#fff');flat(el(x+4,EY+4,10,12),INK);line(e,6);line(P(p=>{p.moveTo(x+s*28,EY-32);p.lineTo(x-s*22,EY-14)}),12)})],
 ['속눈썹',()=>two((x,s)=>{flat(el(x,EY,17,23),INK);flat(el(x+5,EY-8,6,8),'#fff');line(P(p=>{p.moveTo(x+s*12,EY-16);p.lineTo(x+s*28,EY-25);p.moveTo(x+s*16,EY-5);p.lineTo(x+s*31,EY-9)}),6)})],
 ['안경',()=>{two(x=>{flat(el(x,EY,12,16),INK);flat(el(x+4,EY-6,4,6),'#fff');line(el(x,EY,31,31),7)});line(P(p=>{p.moveTo(EL+31,EY-4);p.quadraticCurveTo(332,EY-14,ER-31,EY-4)}),7)}],
 ['선글라스',()=>{const g=svg('M250 226H414V244Q412 276 378 276Q346 276 339 246H325Q318 276 286 276Q252 276 250 244Z');flat(g,INK);line(P(p=>{p.moveTo(268,250);p.lineTo(284,234);p.moveTo(356,250);p.lineTo(372,234)}),6,'#8FA3D8')}],
 ['외눈',()=>{const e=el(334,EY-2,38,38);flat(e,'#fff');flat(el(341,EY,19,22),INK);flat(el(348,EY-9,7,8),'#fff');line(e,7)}],
];
const MX=334,MY=290;
const MOUTHS=[
 ['미소',()=>line(P(p=>p.arc(MX,MY-8,18,.35,Math.PI-.35)),7)],
 ['활짝',()=>{const m=svg('M306 282H362Q360 318 334 318Q308 318 306 282Z');flat(m,'#8E2340');c.save();c.clip(m);flat(el(334,318,20,13),'#FF7F93');c.restore();line(m,6)}],
 ['고양이 입',()=>line(P(p=>{p.moveTo(306,286);p.quadraticCurveTo(320,304,334,287);p.quadraticCurveTo(348,304,362,286)}),6)],
 ['일자',()=>line(P(p=>{p.moveTo(316,294);p.lineTo(352,294)}),7)],
 ['송곳니',()=>{line(P(p=>{p.moveTo(302,286);p.quadraticCurveTo(334,308,366,286)}),7);[314,344].forEach(x=>{const t=poly([[x,294],[x+13,294],[x+6,311]]);flat(t,'#fff');line(t,4)})}],
 ['메롱',()=>{const t=svg('M326 296H350V308Q350 322 338 322Q326 322 326 308Z');flat(t,'#FF7F93');line(t,5);line(P(p=>{p.moveTo(308,286);p.quadraticCurveTo(334,306,362,286)}),7)}],
 ['오!',()=>{const m=el(MX,298,12,15);flat(m,'#8E2340');line(m,6)}],
 ['씩',()=>line(P(p=>{p.moveTo(312,296);p.quadraticCurveTo(342,302,360,280)}),7)],
 ['이 보이게',()=>{const m=rr(304,282,60,26,12);flat(m,'#fff');line(P(p=>{p.moveTo(304,295);p.lineTo(364,295);p.moveTo(324,282);p.lineTo(324,308);p.moveTo(344,282);p.lineTo(344,308)}),3);line(m,6)}],
 ['시무룩',()=>line(P(p=>p.arc(MX,MY+20,18,Math.PI+.4,-.4)),7)],
];
const XEYES=()=>two(x=>line(P(p=>{p.moveTo(x-14,EY-14);p.lineTo(x+14,EY+14);p.moveTo(x+14,EY-14);p.lineTo(x-14,EY+14)}),9));
const OUCH=()=>line(P(p=>{p.moveTo(304,300);p.quadraticCurveTo(314,284,324,298);p.quadraticCurveTo(334,312,344,298);p.quadraticCurveTo(354,284,364,300)}),7);

/* ===== 머리 모양 [이름, 뒤, 앞] ===== */
const HEAD=rr(200,127,240,208,102);
const CAP='M194 246C182 150 246 104 322 104C400 104 458 150 446 246';
const HAIRS=[
 ['없음'],
 ['짧은 머리',null,h=>part(svg(CAP+'C436 226 432 206 428 194C400 208 372 206 352 190C322 212 262 214 226 198C218 212 210 230 194 246Z'),h)],
 ['삐죽 머리',null,h=>part(svg('M192 250L176 200L204 196L186 142L228 146L232 92L276 116L306 72L338 108L388 78L396 122L444 118L430 162L466 184L442 206L448 250C436 230 430 214 424 200L396 214L384 188L350 214L330 186L292 214L276 190L238 214L226 200C216 216 206 234 192 250Z'),h)],
 ['단발',h=>part(svg('M184 236C170 130 250 98 320 98C396 98 470 132 456 236V318Q456 346 428 346H212Q184 346 184 318Z'),h),h=>part(svg('M192 300C176 160 236 104 322 104C404 104 464 160 448 300C428 280 426 232 424 206H222C218 236 212 280 192 300Z'),h)],
 ['긴 머리',h=>part(svg('M182 240C168 128 250 96 320 96C396 96 472 130 458 240C456 320 486 380 470 440Q440 462 410 436H230Q200 462 170 440C154 380 184 320 182 240Z'),h),h=>part(svg('M192 296C178 160 236 104 322 104C404 104 464 160 448 296C434 268 428 226 414 200C372 200 330 186 306 158C290 190 254 206 226 206C222 236 212 274 192 296Z'),h)],
 ['양갈래',h=>[[-1,186],[1,454]].forEach(([s,x])=>part(P(p=>{p.moveTo(x,186);p.bezierCurveTo(x+s*70,170,x+s*88,270,x+s*52,350);p.bezierCurveTo(x+s*20,340,x-s*14,280,x,186);p.closePath()}),h)),h=>{part(svg(CAP+'C434 226 430 208 426 196C390 204 344 190 322 156C300 190 254 206 222 200C218 214 210 230 194 246Z'),h);[194,446].forEach(x=>part(el(x,188,16,16),'#FF6F91',{shade:5}))}],
 ['묶은 머리',h=>part(svg('M250 130C170 84 112 130 118 214C120 260 100 290 112 316C160 312 190 270 192 220C204 186 224 166 262 160Z'),h),h=>part(svg(CAP+'C438 220 428 200 414 186C360 200 292 192 262 160C250 190 230 206 220 206C214 220 208 234 194 246Z'),h)],
 ['곱슬머리',h=>[[196,240],[444,240],[192,292],[448,292]].forEach(([x,y])=>part(el(x,y,34,34),h)),h=>{const q=P(p=>[[214,196,34],[236,146,40],[290,116,42],[348,114,42],[402,142,40],[430,196,32]].forEach(([x,y,r])=>{p.moveTo(x+r,y);p.arc(x,y,r,0,7)}));line(q,14);flat(q,h);flat(svg('M214 200C230 130 270 112 322 112C380 112 420 140 430 200C390 172 350 184 322 184C290 184 250 172 214 200Z'),h);[[236,146],[290,116],[348,114],[402,142]].forEach(([x,y])=>line(P(p=>p.arc(x,y,20,3.6,5.6)),5,lite(h,.35)))}],
 ['댕기 머리',h=>{[[196,320],[186,360],[180,400]].forEach(([x,y],i)=>part(el(x,y,25-i*2,27),h));part(svg('M176 420L146 482L172 472L186 496L196 424Z'),'#E0413A',{shade:6})},h=>part(svg(CAP+'C442 220 428 186 330 140C250 186 208 214 194 246Z'),h)],
 ['상투',null,h=>{part(el(322,86,30,30),h);part(rr(296,106,52,14,6),'#E0413A',{shade:4});part(svg('M194 240C186 150 248 114 322 114C398 114 454 150 446 240C430 196 392 172 322 172C250 172 210 196 194 240Z'),h)}],
];
const HAIRC=['#2E2830','#5B3A29','#A86A3A','#F2C14E','#E5633F','#F48FB1','#7A62D9','#3F8FE0','#4DB78A','#E9E6F2'];

/* ===== 옷 ===== */
const TORSO=svg('M262 336H378Q396 340 396 366L400 462Q400 482 380 482H260Q240 482 240 462L244 366Q244 340 262 336Z');
const NAVY='#3B4A78',WHITE='#FFFFFF',GOLD='#FFC83D';
const OUTFITS=[
 {name:'없음'},
 {name:'티셔츠',top:k=>k,half:1,pants:()=>NAVY,shoe:()=>'#FF6B5C',draw:()=>part(starP(326,416,30),GOLD,{shade:0,line:5})},
 {name:'멜빵바지',top:()=>'#FFF3D6',pants:k=>k,shoe:()=>'#8A5A3B',draw:k=>{c.save();c.clip(TORSO);flat(rr(230,424,180,70,0),k);[352,374,396].forEach(y=>flat(rr(230,y,180,9,0),'#F29A8E'));c.restore();part(rr(278,382,92,66,10),k,{shade:7,line:6});line(P(p=>{p.moveTo(284,386);p.lineTo(266,340);p.moveTo(364,386);p.lineTo(376,340)}),13,k);[[290,394],[358,394]].forEach(([x,y])=>part(el(x,y,7,7),GOLD,{shade:0,line:4}))}},
 {name:'영웅 옷',top:k=>k,pants:k=>k,shoe:()=>'#E0413A',glove:'#E0413A',draw:()=>{part(rr(238,452,164,22,4),GOLD,{shade:5,line:5});part(P(p=>{p.moveTo(326,372);p.lineTo(362,392);p.lineTo(326,438);p.lineTo(290,392);p.closePath()}),GOLD,{shade:0,line:5});flat(svg('M332 382L312 404H324L318 426L342 400H329Z'),'#E0413A')}},
 {name:'기사 갑옷',top:()=>'#C6D2E0',pants:()=>'#8E9CB3',shoe:()=>'#8E9CB3',glove:'#8E9CB3',draw:k=>{part(svg('M286 336H366V430Q326 462 286 430Z'),k,{shade:8,line:6});part(svg('M318 356H334V376H352V392H334V420H318V392H300V376H318Z'),WHITE,{shade:0,line:0});part(rr(238,454,164,20,4),'#7A5638',{shade:4,line:5})},pad:'#E3EAF2'},
 {name:'한복',top:k=>lite(k,.55),pants:k=>k,shoe:()=>'#FFFFFF',flare:k=>[svg('M246 420H394L424 524Q320 552 216 524Z'),k],draw:k=>{line(P(p=>{p.moveTo(284,336);p.lineTo(338,400);p.lineTo(374,336)}),18,INK);line(P(p=>{p.moveTo(284,336);p.lineTo(338,400);p.lineTo(374,336)}),9,'#fff');part(svg('M334 396L314 482L334 488L346 402Z'),'#E0413A',{shade:4,line:5});part(svg('M338 396L364 462L346 470L330 402Z'),'#E0413A',{shade:4,line:5});part(rr(322,388,28,18,8),'#E0413A',{shade:0,line:5})}},
 {name:'우주복',top:()=>'#F3F6FB',pants:()=>'#F3F6FB',shoe:k=>k,glove:'k',draw:k=>{part(rr(268,334,104,20,10),k,{shade:4,line:6});part(rr(280,380,90,56,12),'#53607F',{shade:0,line:6});[['#FF6B5C',302],['#FFC83D',326],['#6FDC8C',350]].forEach(([q,x])=>flat(el(x,400,8,8),q));flat(rr(294,416,62,8,4),'#A9C6F5')}},
 {name:'닌자',top:k=>k,pants:k=>k,shoe:()=>'#2A2438',glove:'#2A2438',draw:k=>{line(P(p=>{p.moveTo(274,336);p.lineTo(350,440);p.moveTo(372,336);p.lineTo(318,408)}),8,lite(k,.45));part(rr(238,442,164,24,4),'#E0413A',{shade:5,line:5});part(svg('M282 460L262 512L282 514L296 466Z'),'#E0413A',{shade:4,line:5})}},
 {name:'마법 로브',top:k=>k,pants:()=>'#5B4A7A',shoe:()=>'#7A5638',flare:k=>[svg('M244 440H396L430 540Q320 562 210 540Z'),k],draw:()=>{part(rr(238,440,164,20,4),GOLD,{shade:4,line:5});[[286,396,15],[362,384,11],[258,506,13],[336,500,17],[394,516,11]].forEach(([x,y,r])=>flat(starP(x,y,r),'#FFE27A'))}},
 {name:'도복',top:()=>'#FFFFFF',pants:()=>'#FFFFFF',shoe:null,draw:k=>{line(P(p=>{p.moveTo(276,336);p.lineTo(344,442);p.moveTo(372,336);p.lineTo(322,408)}),7);part(rr(238,438,164,22,4),k,{shade:4,line:5});part(svg('M318 456L300 506L320 510L334 460Z'),k,{shade:4,line:5});part(svg('M334 456L352 502L334 510L322 462Z'),k,{shade:4,line:5})}},
 {name:'원피스',top:k=>k,half:1,pants:null,shoe:()=>'#FF6F91',flare:k=>[svg('M248 436H392L436 520Q412 540 388 522Q364 546 342 526Q320 546 298 526Q276 546 252 522Q228 540 204 520Z'),k],draw:()=>{part(svg('M278 336Q326 388 372 336Q372 366 326 372Q280 366 278 336Z'),WHITE,{shade:0,line:5});part(rr(240,428,160,18,4),WHITE,{shade:0,line:5})}},
];
const CLOTHC=['#E8473F','#FF8A3D','#FFC83D','#55B96B','#2FA6A0','#3F8FE0','#3B4A9A','#8A63D8','#F27BA6','#4A4658'];

const mir=f=>{f();c.save();c.translate(640,0);c.scale(-1,1);f();c.restore()}; // 좌우로 하나씩
/* ===== 모자·머리 장식 ===== */
const HATS=[
 ['없음'],
 ['야구 모자',k=>{part(svg('M206 178C206 108 262 82 322 82C384 82 436 108 438 178Z'),k);part(svg('M330 160Q440 146 496 184Q486 206 440 198Q386 186 330 186Z'),k,{shade:7});part(el(322,82,11,9),k,{shade:0,line:6})}],
 ['왕관',()=>{part(svg('M234 158L222 74L272 112L320 54L368 112L418 74L406 158Q320 176 234 158Z'),GOLD);[[222,74],[320,54],[418,74]].forEach(([x,y])=>part(el(x,y,11,11),'#FFE27A',{shade:0,line:5}));[['#E0413A',272],['#3F8FE0',320],['#55B96B',368]].forEach(([q,x])=>part(el(x,138,10,11),q,{shade:0,line:4}))}],
 ['마법사 모자',k=>{part(svg('M228 156C262 110 266 50 236 4C310 0 364 60 414 156Q320 186 228 156Z'),k);part(svg('M176 168Q318 118 466 168Q466 198 320 200Q176 198 176 168Z'),k,{shade:8});flat(starP(316,92,20),'#FFE27A');flat(starP(282,46,10),'#FFE27A');flat(starP(364,132,11),'#FFE27A')}],
 ['기사 투구',k=>{part(svg('M322 82C310 20 236 14 192 66C240 60 270 78 296 104Z'),k);part(svg('M190 262C176 140 250 92 322 92C396 92 466 140 450 262L420 268L414 208H228L222 268Z'),'#C6D2E0');part(svg('M222 200H420V176Q320 156 222 176Z'),'#E3EAF2',{shade:5,line:6})}],
 ['갓',()=>{part(svg('M262 150L270 62Q322 48 374 62L382 150Z'),'#3A3546');part(svg('M144 160Q320 112 498 160Q498 184 320 188Q144 184 144 160Z'),'#3A3546',{shade:8});line(P(p=>{p.moveTo(264,140);p.quadraticCurveTo(322,154,380,140)}),7,'#E0413A')}],
 ['탐험 모자',()=>{part(svg('M232 164C232 96 270 84 320 84C372 84 408 96 410 164Z'),'#D9B27A');part(svg('M160 172Q318 132 482 172Q474 200 320 196Q168 200 160 172Z'),'#D9B27A',{shade:8});line(P(p=>{p.moveTo(234,152);p.quadraticCurveTo(320,136,408,152)}),12,'#8A5A3B')}],
 ['우주 헬멧',k=>{const b=el(322,226,152,140);c.fillStyle='rgba(190,228,255,.07)';c.fill(b);line(b,16);line(b,6,'#E9F1FA');line(P(p=>p.arc(322,226,122,3.6,4.3)),12,'rgba(255,255,255,.9)');[[172,226],[472,226]].forEach(([x,y])=>part(rr(x-15,y-28,30,56,12),k,{shade:6}))}],
 ['리본',k=>{part(svg('M250 128C196 74 176 92 184 142C186 186 214 178 250 142Z'),k);part(svg('M250 128C292 66 324 84 316 130C310 172 286 172 250 142Z'),k);part(rr(236,116,30,36,12),lite(k,.25),{shade:4})}],
 ['꽃',k=>{for(let i=0;i<5;i++){const a=i*1.2566-1.57;part(el(252+Math.cos(a)*25,146+Math.sin(a)*25,19,19),k,{shade:4,line:6})}part(el(252,146,15,15),'#FFE27A',{shade:0,line:5})}],
 ['머리띠',k=>{part(svg('M196 188Q320 148 446 188L448 216Q320 176 194 216Z'),k,{shade:6});part(svg('M200 196L146 178L158 206L134 226L200 214Z'),k,{shade:5})}],
 ['헤드폰',k=>{line(P(p=>p.arc(321,222,136,Math.PI+.1,-.1)),24);line(P(p=>p.arc(321,222,136,Math.PI+.1,-.1)),11,k);[186,456].forEach(x=>part(rr(x-22,196,44,72,20),k))}],
 ['뿔',()=>mir(()=>part(svg('M366 138Q404 110 426 54Q450 116 418 160Q394 144 366 138Z'),'#FFF1D0'))],
 ['새싹',()=>{line(P(p=>{p.moveTo(320,130);p.quadraticCurveTo(318,104,322,84)}),16);line(P(p=>{p.moveTo(320,130);p.quadraticCurveTo(318,104,322,84)}),6,'#55B96B');part(svg('M322 88C286 88 262 66 260 42C300 38 322 56 322 88Z'),'#7ACB6A',{shade:6});part(svg('M322 88C358 88 382 62 382 36C344 36 322 56 322 88Z'),'#7ACB6A',{shade:6})}],
];

/* ===== 손에 든 것: (0,0)이 손, 위쪽이 끝 ===== */
const stick=(y0,y1,w,col)=>part(rr(-w/2,y0,w,y1-y0,w/2),col,{shade:4,line:6});
const ITEMS=[
 ['없음'],
 ['검',()=>{part(svg('M-15 -28V-150L0 -178L15 -150V-28Z'),'#DDE8F4',{shade:9});part(rr(-38,-36,76,18,8),GOLD,{shade:4,line:6});stick(-20,30,18,'#8A5A3B');part(el(0,34,11,11),GOLD,{shade:0,line:5})}],
 ['마법 지팡이',()=>{stick(-120,56,16,'#A86A3A');part(starP(0,-142,42),'#FFE27A',{shade:9})}],
 ['방패',k=>{part(svg('M-54 -62Q0 -86 54 -62Q62 34 0 72Q-62 34 -54 -62Z'),k,{shade:11});line(svg('M-36 -46Q0 -62 36 -46Q42 22 0 50Q-42 22 -36 -46Z'),5,'rgba(255,255,255,.75)');part(starP(0,-6,25),GOLD,{shade:0,line:5})}],
 ['광선검',k=>{const b=rr(-12,-176,24,150,12);c.save();c.globalAlpha=.35;flat(rr(-22,-186,44,166,22),k);c.restore();flat(b,k);flat(rr(-5,-168,10,138,5),'#fff');part(rr(-13,-30,26,62,8),'#53607F',{shade:5,line:6});flat(rr(-5,-14,10,10,3),'#FF6B5C')}],
 ['망치',()=>{stick(-110,46,18,'#A86A3A');part(rr(-54,-158,108,62,14),'#AEBBCB')}],
 ['활',()=>{line(P(p=>{p.moveTo(-10,-104);p.lineTo(-10,104)}),4,'#6C6A78');const b=P(p=>{p.moveTo(-10,-108);p.quadraticCurveTo(62,0,-10,108)});line(b,22);line(b,10,'#A86A3A');}],
 ['큰 연필',()=>{part(rr(-17,-118,34,150,3),'#FFC83D',{shade:9});part(poly([[-17,-118],[17,-118],[0,-164]]),'#FBE3C0',{shade:0});flat(poly([[-7,-144],[7,-144],[0,-162]]),INK);part(rr(-17,30,34,24,6),'#F27BA6',{shade:5})}],
 ['꽃',()=>{line(P(p=>{p.moveTo(0,46);p.quadraticCurveTo(8,-20,0,-82)}),16);line(P(p=>{p.moveTo(0,46);p.quadraticCurveTo(8,-20,0,-82)}),7,'#55B96B');for(let i=0;i<6;i++){const a=i*1.0472;part(el(Math.cos(a)*27,-104+Math.sin(a)*27,18,18),'#FF8FB1',{shade:4,line:6})}part(el(0,-104,17,17),GOLD,{shade:0,line:5})}],
 ['열쇠',()=>{part(P(p=>{p.rect(-9,-110,18,120);p.rect(9,-104,28,16);p.rect(9,-74,20,16)}),GOLD,{shade:4});part(P(p=>{p.arc(0,24,36,0,7);p.moveTo(14,24);p.arc(0,24,14,0,7,true)}),GOLD,{shade:7})}],
 ['부채',()=>{part(svg('M0 14L-86 -70Q0 -160 86 -70Z'),'#FFF6E0',{shade:8,in:()=>{for(let i=-3;i<4;i++)line(P(p=>{p.moveTo(0,14);p.lineTo(i*30,-140)}),3,'#C9A878');line(P(p=>{p.moveTo(-90,-74);p.quadraticCurveTo(0,-164,90,-74)}),26,'#E0413A')}});part(el(0,12,10,10),'#8A5A3B',{shade:0,line:5})}],
 ['책',()=>{part(svg('M-56 -66Q-28 -82 0 -62Q28 -82 56 -66V18Q28 4 0 22Q-28 4 -56 18Z'),'#FFFFFF',{shade:6});line(P(p=>{p.moveTo(0,-62);p.lineTo(0,22);[-44,-26,-8].forEach(y=>{p.moveTo(-42,y);p.lineTo(-14,y+3);p.moveTo(14,y+3);p.lineTo(42,y)})}),4)}],
];

/* ===== 등 ===== */
const BACKS=[
 ['없음'],
 ['망토',(k,sw)=>part(P(p=>{p.moveTo(262,340);p.quadraticCurveTo(210-sw*.5,430,176-sw,532);p.quadraticCurveTo(212-sw,520,242-sw,542);p.quadraticCurveTo(280,524,320,544);p.quadraticCurveTo(372,522,412,536);p.quadraticCurveTo(420,430,378,340);p.closePath()}),k)],
 ['천사 날개',()=>mir(()=>part(svg('M266 372C216 300 138 268 92 292C96 326 112 344 132 354C112 358 104 372 112 392C134 412 160 414 176 410C172 428 182 444 206 448C240 446 264 428 274 412Z'),'#FFFFFF',{sc:'#D5DDF2'}))],
 ['박쥐 날개',k=>mir(()=>part(svg('M266 380C232 320 170 280 92 280C116 312 122 344 112 384C140 374 164 380 178 404C198 394 226 404 244 432C254 424 264 416 272 408Z'),k))],
 ['책가방',k=>{part(rr(196,346,120,128,28),k);part(rr(204,412,60,48,12),lite(k,.3),{shade:5,line:6})}],
 ['제트팩',()=>{[214,384].forEach(x=>{part(svg('M'+(x-2)+' 474Q'+(x+21)+' 560 '+(x+44)+' 474Z'),'#FF8A3D',{shade:0});flat(svg('M'+(x+10)+' 476Q'+(x+21)+' 524 '+(x+32)+' 476Z'),'#FFE27A');part(rr(x-8,350,58,128,26),'#AEBBCB')})}],
 ['나비 날개',k=>mir(()=>{part(svg('M270 384C226 280 130 250 100 296C82 344 140 402 270 404Z'),k);part(svg('M270 396C190 398 142 430 154 474C182 508 246 480 276 416Z'),lite(k,.35));flat(el(146,322,18,18),lite(k,.6))})],
];

/* ===== 동작: arm/leg는 바깥으로 벌린 각도, item은 든 물건 각도 ===== */
const MOTIONS=[
 {id:'stand',name:'서기',aL:16,aR:26,lL:3,lR:-3,item:14},
 {id:'walk1',name:'걷기1',aL:-26,aR:-14,lL:30,lR:-30,item:22,dy:-5,cape:26,sx:1.08,sy:.92},
 {id:'walk2',name:'걷기2',aL:40,aR:52,lL:-24,lR:24,item:6,dy:-5,cape:14,sx:.94,sy:1.07},
 {id:'jump',name:'점프',aL:118,aR:112,lL:34,lR:-52,item:24,cape:-6,mouth:1,tuck:1,sx:.9,sy:1.12},
 {id:'attack',name:'공격',aL:52,aR:88,lL:26,lR:-32,item:74,lean:9,cape:34,eyes:4,sx:1.06,sy:.96},
 {id:'hurt',name:'아야',aL:74,aR:70,lL:14,lR:-26,item:52,lean:-13,hurt:1,sx:1.14,sy:.86},
 {id:'win',name:'만세',aL:126,aR:124,lL:10,lR:-10,item:26,eyes:3,mouth:1,sx:.96,sy:1.06},
];

/* ===== 몸 그리기 ===== */
function face(S,m){
  const k=S.kind;
  if(S.cheek){c.save();c.globalAlpha=.55;[[258,280],[404,280]].forEach(([x,y])=>flat(el(x,y,19,12),'#FF7F93'));c.restore()}
  if(m.hurt){XEYES();OUCH();return}
  EYES[S.eyes===8||S.eyes===9||S.eyes===10?S.eyes:m.eyes??S.eyes][1]();
  if(k==='cat'||k==='rabbit'||k==='bear'||k==='dog')flat(svg('M322 268H346Q346 282 334 282Q322 282 322 268Z'),k==='cat'||k==='rabbit'?'#F0708C':INK);
  if(k==='cat')line(P(p=>[[238,274,206,266],[238,288,206,292],[420,274,452,266],[420,288,452,292]].forEach(([a,b,d,e])=>{p.moveTo(a,b);p.lineTo(d,e)})),5);
  MOUTHS[m.mouth??S.mouth][1]()}
function earsBack(k,f){
  if(k==='cat')[[-1,250],[1,392]].forEach(([s,x])=>{part(poly([[x-44,170],[x+s*26,72],[x+44,160]]),f);flat(poly([[x-18,146],[x+s*20,100],[x+22,144]]),'#F7A8B8')});
  if(k==='rabbit')[[264,96,-.16],[376,96,.16]].forEach(([x,y,r])=>{part(el(x,y,31,86,r),f);flat(el(x,y+4,14,60,r),'#F7A8B8')});
  if(k==='bear')[[224,152],[418,152]].forEach(([x,y])=>{part(el(x,y,42,42),f);flat(el(x,y,21,21),lite(f,.45))});
  if(k==='human'||k==='dokkaebi')[[200,252],[440,252]].forEach(([x,y])=>part(el(x,y,18,23),f,{shade:5}));
  if(k==='robot'){line(P(p=>{p.moveTo(320,130);p.lineTo(320,92)}),12);part(el(320,82,17,17),'#FF6B5C',{shade:5});[186,454].forEach(x=>part(rr(x-14,206,28,60,10),dark(f,.25),{shade:5}))}
  if(k==='dino')[[212,176,-52],[250,128,-28],[304,104,-6]].forEach(([x,y,r])=>at(x,y,r,()=>part(poly([[-30,24],[0,-36],[30,24]]),'#FFC83D',{shade:7})))}
function head(S,m){
  const k=S.kind,f=S.body,hr=KINDS.find(z=>z.id===k).hair?HAIRS[S.hair]:null;
  const hat=S.hat;
  earsBack(k,f);
  if(k==='robot'){part(rr(200,128,240,204,44),f);part(rr(230,196,204,114,34),lite(f,.72),{shade:0,line:6})}
  else{part(HEAD,f,{in:()=>{
    if(k==='cat')[[318,120,8,42],[292,122,7,30],[344,122,7,30]].forEach(([x,y,a,b])=>flat(el(x,y,a,b),dark(f,.3)));
    if(k==='dog')flat(el(384,226,52,64,.2),dark(f,.32));
    if(k==='bear'||k==='dog'||k==='dino')flat(el(334,294,62,42),lite(f,.62))}});
    if(k==='dino')[316,350].forEach(x=>flat(el(x,268,4.5,6),INK))}
  if(k==='dog')[[-1,206],[1,434]].forEach(([s,x])=>part(P(p=>{p.moveTo(x-s*26,140);p.bezierCurveTo(x+s*36,132,x+s*52,220,x+s*22,268);p.bezierCurveTo(x-s*12,270,x-s*22,200,x-s*26,140);p.closePath()}),dark(f,.36)));
  face(S,m);
  if(hr&&hr[2])hr[2](S.hairC);
  if(k==='dokkaebi')part(svg('M296 122Q318 86 322 40Q346 84 356 120Q326 134 296 122Z'),'#FFE27A',{shade:7});
  if(hat)HATS[hat][1](S.hatC)}
/* 팔: s=-1 왼쪽, 1 오른쪽. 손 위치를 돌려줘요 */
function arm(S,o,s,a){const x=320+s*62,y=364,skin=S.body,kc=S.clothC,rot=-s*a;const g=o.glove==='k'?kc:o.glove;
  at(x,y,rot,()=>{part(rr(-19,-14,38,86,19),o.top&&!o.half?o.top(kc):skin,{shade:7});if(o.half)part(rr(-22,-18,44,46,18),o.top(kc),{shade:7});
    part(el(0,74,23,22),g||skin,{shade:6});if(o.pad)part(el(0,-6,28,24),o.pad,{shade:7})});
  const r=rot*Math.PI/180;return [x-Math.sin(r)*76,y+Math.cos(r)*76]}
function leg(S,o,s,a,tuck){const kc=S.clothC;at(320+s*27,466,a,()=>{const n=tuck?-16:0;part(rr(-24,-16,48,92+n,18),o.pants?o.pants(kc):S.body,{shade:8});
  part(svg('M-27 '+(66+n)+'Q-27 '+(56+n)+' -12 '+(56+n)+'H14Q44 '+(60+n)+' 44 '+(82+n)+'Q44 '+(98+n)+' 26 '+(98+n)+'H-14Q-29 '+(98+n)+' -27 '+(66+n)+'Z'),o.shoe?o.shoe(kc):S.body,{shade:7})})}
function tail(k,f){
  if(k==='cat'){const t=P(p=>{p.moveTo(262,462);p.bezierCurveTo(170,480,166,410,186,372)});line(t,38);line(t,24,f)}
  if(k==='dog'){const t=P(p=>{p.moveTo(262,456);p.quadraticCurveTo(204,450,194,402)});line(t,42);line(t,28,f)}
  if(k==='dino')part(svg('M268 400C214 420 178 470 112 474C140 530 226 534 284 482Z'),f)}
const holdItem=(S,m,x,y)=>{if(S.item)at(x,y,m.item,()=>ITEMS[S.item][1](S.itemC))};

function draw(ctx,S,mid){c=ctx;const m=MOTIONS.find(z=>z.id===mid)||MOTIONS[0],K=kindOf(S.kind);
  c.save();c.lineJoin='round';c.lineCap='round';
  c.translate(320,FOOT);c.rotate((m.lean||0)*Math.PI/180);
  if(K.blob){ // 몸 하나로 된 친구: 납작해졌다 늘어났다 해요
    c.scale(m.sx||1,m.sy||1);c.translate(-320,-FOOT);const gh=S.kind==='ghost',dy=gh?70:140,f=S.body,hy=gh?424:470,hx=gh?446:462;
    if(S.back){c.save();c.translate(0,gh?20:46);BACKS[S.back][1](S.backC,m.cape||0);c.restore()}
    const up=mid==='win'||mid==='jump'?-86:mid==='attack'?-46:0;
    part(el(gh?196:180,hy+up*(mid==='attack'?0:1),26,24),f,{shade:7});
    if(gh)part(svg('M196 330C190 230 244 196 320 196C398 196 450 232 444 330V540Q432 572 404 548Q376 524 350 550Q320 576 292 550Q264 524 236 548Q208 572 196 540Z'),f,{shade:16,in:()=>{}});
    else part(svg('M172 498C172 370 232 266 320 266C408 266 468 370 468 498Q468 566 400 566H240Q172 566 172 498Z'),f,{shade:18,in:()=>{c.save();c.globalAlpha=.6;flat(el(232,352,16,30,.5),'#fff');c.restore()}});
    c.save();c.translate(0,dy);face(S,m);if(S.hat)HATS[S.hat][1](S.hatC);c.restore();
    const ax=hx+(mid==='attack'?34:0);if(S.item===3)part(el(ax,hy+up,26,24),f,{shade:7});holdItem(S,m,ax,hy+up);if(S.item!==3)part(el(ax,hy+up,26,24),f,{shade:7})}
  else{c.translate(-320,-FOOT);const o=OUTFITS[S.cloth],up=m.dy||0;
    c.translate(0,up);if(S.back)BACKS[S.back][1](S.backC,m.cape||0);tail(S.kind,S.body);
    if(K.hair&&HAIRS[S.hair][1])HAIRS[S.hair][1](S.hairC);
    leg(S,o,-1,m.lL,m.tuck);leg(S,o,1,m.lR,m.tuck);
    arm(S,o,-1,m.aL);
    if(o.flare){const [p,q]=o.flare(S.clothC);part(p,q,{shade:14})}
    part(TORSO,o.top?o.top(S.clothC):S.body,{in:o.top?0:()=>flat(el(324,430,46,54),lite(S.body,.55))});
    if(!o.top&&S.kind==='robot')part(rr(282,384,84,58,12),'#53607F',{shade:0,line:6,});
    if(o.draw)o.draw(S.clothC);
    if(S.back===1||S.back===4)line(P(p=>{p.moveTo(266,342);p.quadraticCurveTo(S.back===1?320:276,S.back===1?362:392,S.back===1?374:262,S.back===1?342:436)}),12,dark(S.backC,.15));
    const high=m.aR>100;
    if(high){const h=arm(S,o,1,m.aR);holdItem(S,m,...h)}
    head(S,m);
    if(!high){const r=m.aR*Math.PI/180,h=[382+Math.sin(r)*76,364+Math.cos(r)*76];if(S.item!==3)holdItem(S,m,...h);arm(S,o,1,m.aR);if(S.item===3)holdItem(S,m,...h)}
  }
  c.restore()}
return {W,H,FOOT,draw,KINDS,kindOf,EYES,MOUTHS,HAIRS,HAIRC,OUTFITS,CLOTHC,HATS,ITEMS,BACKS,MOTIONS};
})();
