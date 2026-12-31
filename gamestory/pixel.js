/* 도트 그림: 지도와 오프닝 장면을 코드로 그려요 */
window.PIXEL=(function(){
const P={k:'#1c1730',w:'#ffffff',e:'#a9adc2',t:'#6d7088',r:'#e5383b',o:'#ff7b2c',y:'#ffd23f',Y:'#d99a10',g:'#4fbf5b',d:'#23804a',b:'#2f8fe8',c:'#8fe0ff',s:'#ffd3ae',n:'#9a5b32',N:'#6a3a1f',p:'#9553e6',v:'#5f2ab0',m:'#ff8fc0'};
const A={
hero:['.....kkkk.....','....keeeek..r.','...keeeeeekrr.','...kewwwwekr..','...kkkkkkkk...','...kskssksk...','...kssssssk...','....kssssk....','..krkbbbbkrk..','.krrkbyybkrrk.','.krskbbbbksrk.','.krrkbbbbkrrk.','..krkttttkrk..','...rkttttkr...','....ktkktk....','....kk..kk....'],
boss:['.kk..........kk.','kyyk........kyyk','kyyyk.kkkk.kyyyk','.kyyykppppkyyyk.','..kkppppppppkk..','..kppppppppppk..','.kppkkppppkkppk.','.kpppkkppkkpppk.','.kppwwkppkwwppk.','.kppwrkppkrwppk.','.kppppppppppppk.','.kpkwkwkwkwkppk.','.kpkkkkkkkkkppk.','.kvpkwkwkwkpvvk.','..kvvvvvvvvvvk..','...kkkkkkkkkk...'],
chest:['..kkkkkkkkkkkk..','.knnnnnnnnnnnnk.','kynnnnnnnnnnnnyk','kynnnnnnnnnnnnyk','kyNNNNNNNNNNNNyk','kkkkkkkyykkkkkkk','kyyyyykyykyyyyyk','kynnnnkkkknnnnyk','kynnnnnkknnnnnyk','kynnnnnnnnnnnnyk','kyNNNNNNNNNNNNyk','kkkkkkkkkkkkkkkk'],
sword:['............kkk','...........kwck','..........kwcck','.........kwcck.','........kwcck..','.......kwcck...','......kwcck....','.kk..kwcck.....','.kykkwcck......','..kyykck.......','..kkyyk........','.knkkyyk.......','knnk.kyk.......','kyk...kk.......','.k.............'],
castle:['kk.kk......kk.kk','kekek......kekek','keeek.krrk.keeek','ktetk.krrrkktetk','keeek.kk...keeek','keeekkkkkkkkeeek','kekekekekekekeek','keeeeeeeeeeeeeek','keekkeeeeeekkeek','keekkeekkeekkeek','keeeeekNNkeeeeek','keeeekNNNNkeeeek','ktteekNNNNkeettk','ktttekNNYNketttk','kkkkkkkkkkkkkkkk'],
house:['.......kk.......','......krrk......','.....krrrrk.....','....krrrrrrk....','...krrrrrrrrk...','..krrrrrrrrrrk..','.krrrrrrrrrrrrk.','kkkkkkkkkkkkkkkk','..kwwwwwwwwwwk..','..kwkkkwwkkkwk..','..kwkckwwkNkwk..','..kwkkkwwkNkwk..','..kwwwwwwkYkwk..','..kkkkkkkkkkkk..'],
gate:['.kkkkkkkkkkkkkk.','.keeteeeeeeteek.','.kteeeeteeeeetk.','.keekkkkkkkkeek.','.kteknnnnnnketk.','.keeknyyyynkeek.','.keeknykkynkeek.','.ktekn.yy.nketk.','.keeknnyynnkeek.','.keeknnnnnnkeek.','.ktekNNNNNNketk.','.keeknnnnnnkeek.','.keeknnnnnnkeek.','.kkkkkkkkkkkkkk.'],
camp:['.......k........','......kok.......','.....kook.......','.....koook.k....','....kooyookok...','...koooyyoook...','...kooyyyyook...','...kooywwyook...','....koywwyok....','..kkkkyyyykkkk..','.knnNkkkkkkNnnk.','.kNNnnnnnnnnNNk.','..kkkkkkkkkkkk..'],
flag:['.k.............','kyk.kkkkkkk....','kykkrrrrrrrkkk.','kekrrryyrrrrrrk','kekrryyyyrrrrk.','kekrrryyrrrrk..','kekrrrrrrrrrrk.','kekkrrrrrrkkkk.','kek.kkkkkk.....','kek............','kek............','kek............','kek............','kkkkk..........'],
tree:['...kkkk...','..kggggk..','.kgwggggk.','kggggggdgk','kgggggddgk','.kgddddgk.','..kkkkkk..','...knnk...','...knnk...','...kkkk...'],
bush:['..kkkk..','.kgggdk.','kgrgggdk','kggggrdk','.kkkkkk.'],
coral:['.kk....kk.','kmmk.kkmmk','kmmkkmkmmk','.kmmkmmmk.','..kmmmmk..','...kmmk...','...kmmk...','...kkkk...'],
shell:['..kkkk..','.kwmwmk.','kwmwmwmk','kmwmwmwk','.kkkkkk.'],
cloud:['...kkkk....','..kwwwwkk..','.kwwwwwwwk.','kwwwwwwwwck','kccwwwwccck','.kkkkkkkkk.'],
star:['...k...','..kyk..','kkyyykk','kyyyyyk','.kyyyk.','kyykyyk','.kk.kk.'],
lolly:['..kkkk..','.krwrwk.','kwrwwrwk','krwrrwrk','kwrwrrwk','.kwrwrk.','..kkkk..','...kwk..','...kwk..','...kwk..','...kk...'],
cake:['...kk...','..krrk..','.kkkkkk.','kwwwwwwk','kmwmmwmk','kmmmmmmk','knnnnnnk','.kkkkkk.'],
pine:['....k....','...kwk...','..kwwwk..','.kwwwwck.','..kkdkk..','.kwwwwck.','kwwwwwcck','kddddddck','.kkknkkk.','...knk...','...kkk...'],
snow:['..kkkk..','.kwwwwk.','.kwkwkk.','.kwwowk.','..kkkk..','.kwwwwk.','kwwwwwwk','kwwwwwck','.kkkkkk.'],
cactus:['...kkk...','.k.kgk...','kgkkgk.k.','kgkkgkkgk','kggkgkkgk','.kkggkggk','..kkgggk.','...kgkk..','...kgk...','...kkk...'],
bone:['.kk..kk.','kwwkkwwk','kwwwwwwk','kwwkkwwk','.kk..kk.'],
rock:['...kkkk..','..keeetk.','.keewettk','keeeetttk','keettttkk','.kkkkkkk.'],
moon:['..kkkkkk..','.keeteeek.','keeeeeteek','ketteeeeek','.kkkkkkkk.'],
rocket:['....k....','...krk...','..krrrk..','..kwwwk..','..kwbwk..','..kwwwk..','.kkwwwkk.','krkwwwkrk','krkkkkkrk','.k.oyo.k.','....o....'],
desk:['.kkkkkkkkk.','kyyyyyyyyyk','kkkkkkkkkkk','.knk...knk.','.knk...knk.','.kkk...kkk.'],
shelf:['kkkkkkkkkk','krbgyrbpok','krbgyrbpok','kNNNNNNNNk','kyprbgorbk','kyprbgorbk','kNNNNNNNNk','kkkkkkkkkk'],
lamp:['..kkkk..','.krrrrk.','kryyyyrk','kryyyyrk','kryyyyrk','.krrrrk.','..kkkk..','...kk...','...kk...','..kkkk..'],
dark:['...kkkk...','..kvvvvk..','.kvpvvvvk.','kvvvvvvvvk','kvvvvvvvvk','.kvvvvvvk.','..kkkkkk..','...kNNk...','...kNNk...','...kkkk...'],
volcano:['....kkkk....','...koyook...','..kNoyoNNk..','..kNNoNNNk..','.kNNNoNNNNk.','.kNNNNNNNNk.','kNNNNNNNNNNk','kkkkkkkkkkkk'],
bubble:['.kkk.','kcwck','kcccw','kccck','.kkk.'].map(s=>s.slice(0,5)),
};
/* 장소에 따라 바뀌는 색과 소품: sky 하늘, g/g2 땅, path 길, w 웅덩이, d 소품, u 하늘 소품 */
const THEMES={
 grass:{sky:'#8bd7ff',g:'#7ed957',g2:'#62c244',path:'#f4d58a',edge:'#b98a3e',w:'#46a9ee',d:['tree','bush','tree','rock'],u:['cloud']},
 sea:{sky:'#3fb6e8',g:'#f3dda0',g2:'#e2c47a',path:'#fff3cf',edge:'#c79b4c',w:'#2f8fe8',d:['coral','shell','coral','rock'],u:['bubble']},
 sky:{sky:'#6cc3ff',g:'#eaf6ff',g2:'#cfe6fb',path:'#ffe28a',edge:'#d99a10',w:'#6cc3ff',d:['cloud','star','cloud','lamp'],u:['cloud']},
 candy:{sky:'#ffc4e1',g:'#ff9fcb',g2:'#f783b8',path:'#fff0d2',edge:'#b9683a',w:'#9a5b32',d:['lolly','cake','lolly','cake'],u:['cloud']},
 ice:{sky:'#a9dcff',g:'#f2fbff',g2:'#d3ebf8',path:'#a9d5ee',edge:'#5e97bd',w:'#58b7ea',d:['pine','snow','pine','rock'],u:['cloud']},
 desert:{sky:'#ffcf87',g:'#f6c66b',g2:'#e5ab49',path:'#fff0c4',edge:'#b87a28',w:'#46a9ee',d:['cactus','bone','cactus','rock'],u:['cloud']},
 space:{sky:'#241c52',g:'#8f8fb4',g2:'#7a7aa0',path:'#d9d9ee',edge:'#4d4d73',w:'#241c52',d:['moon','rocket','moon','star'],u:['star'],dark:1},
 night:{sky:'#2a2160',g:'#3d7a5d',g2:'#33684f',path:'#c9b98c',edge:'#5b4a2a',w:'#26406f',d:['dark','lamp','dark','bush'],u:['star'],dark:1},
 lava:{sky:'#ff9a5a',g:'#8a4b3c',g2:'#753c30',path:'#e0b08a',edge:'#4c231b',w:'#ff7b2c',d:['volcano','rock','volcano','rock'],u:['cloud']},
 room:{sky:'#ffe3b8',g:'#e9b777',g2:'#dba561',path:'#fff3d9',edge:'#a8703a',w:'#7fc6a4',d:['shelf','desk','desk','shelf'],u:[],room:1},
};
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const memo={};
function spr(n){if(memo[n])return memo[n];const a=A[n],c=mk(Math.max(...a.map(r=>r.length)),a.length),z=c.getContext('2d');a.forEach((r,y)=>[...r].forEach((q,x)=>{if(P[q]){z.fillStyle=P[q];z.fillRect(x,y,1,1)}}));return memo[n]=c}
const url=n=>spr(n).toDataURL();
/* 늘 같은 자리에 나오는 난수 */
const seed=s=>()=>((s=Math.imul(s^s>>>15,2246822507)+1831565813|0)>>>0)/4294967296;
const speck=(z,x0,y0,w,h,c,n,r)=>{z.fillStyle=c;for(let i=0;i<n;i++){const x=x0+r()*w|0,y=y0+r()*h|0;z.fillRect(x,y,2,1);if(r()>.5)z.fillRect(x+1,y-1,1,1)}};
const SPOT=[[.09,.68],[.29,.36],[.5,.72],[.71,.36],[.91,.66]];
/* 지도. SPOT은 스테이지 다섯 곳의 자리(가로, 세로 비율) */
function map(cv,theme,W){const H=84,t=THEMES[theme]||THEMES.grass,z=cv.getContext('2d'),r=seed(77);cv.width=W;cv.height=H;
  z.fillStyle=t.g;z.fillRect(0,0,W,H);speck(z,0,1,W,H,t.g2,W*H/90,r);
  const pt=SPOT.map(([x,y])=>[x*W,y*H]),line=[];
  for(let i=0;i<4;i++)for(let j=0;j<=60;j++){const u=j/60,e=u*u*(3-2*u);line.push([pt[i][0]+(pt[i+1][0]-pt[i][0])*u,pt[i][1]+(pt[i+1][1]-pt[i][1])*e])}
  const blob=(x,y,a,b,c)=>{z.fillStyle=c;for(let j=-b;j<=b;j++){const w=Math.round(a*Math.sqrt(1-j*j/((b+.5)*(b+.5))));z.fillRect(Math.round(x)-w,Math.round(y)+j,w*2+1,1)}};
  const pond=[[.17,.2,11,6],[.4,.88,13,6],[.61,.16,12,6],[.8,.86,11,6]];
  pond.forEach(([x,y,a,b])=>{blob(x*W,y*H+1,a+1,b+1,t.edge);blob(x*W,y*H,a,b,t.w);z.fillStyle='rgba(255,255,255,.6)';z.fillRect(x*W-5|0,y*H-2|0,5,1);z.fillRect(x*W+1|0,y*H+2|0,4,1)});
  line.forEach(([x,y])=>blob(x,y+1,5,4,t.edge));line.forEach(([x,y])=>blob(x,y,4,3,t.path));speck(z,0,0,0,0,t.edge,0,r);
  /* 소품은 길, 웅덩이, 스테이지, 서로와 겹치지 않는 자리에만 */
  const put=[];for(let i=0;i<900&&put.length<W/11;i++){const s=spr(t.d[put.length%t.d.length]),x=r()*(W-12)+6,y=r()*(H-14)+12;
    if(line.some(q=>Math.abs(q[0]-x)<s.width/2+6&&q[1]>y-s.height-5&&q[1]<y+6)||pt.some(q=>Math.abs(q[0]-x)<18&&Math.abs(q[1]-7-y+5)<18)||pond.some(q=>Math.abs(q[0]*W-x)<q[2]+s.width/2+1&&Math.abs(q[1]*H-y+s.height/2)<q[3]+s.height/2+1)||put.some(q=>Math.abs(q[1]-x)<12&&Math.abs(q[2]-y)<10))continue;put.push([s,x,y])}
  put.sort((a,b)=>a[2]-b[2]).forEach(([s,x,y])=>{z.fillStyle='rgba(28,23,48,.2)';z.fillRect(x-s.width/2+1|0,y-1|0,s.width-1,2);z.drawImage(s,x-s.width/2|0,y-s.height|0)});
  ['house','gate','camp','castle','flag'].forEach((n,i)=>{const s=spr(n);z.fillStyle='rgba(28,23,48,.25)';z.fillRect(pt[i][0]-8|0,pt[i][1]+1|0,17,2);z.drawImage(s,pt[i][0]-s.width/2|0,pt[i][1]+2-s.height|0)})}
/* 장면. what: hero, place, boss, item, go */
function scene(cv,theme,what){const W=208,H=104,t=THEMES[theme]||THEMES.grass,z=cv.getContext('2d'),r=seed(what.length*31+7),G=70;cv.width=W;cv.height=H;z.imageSmoothingEnabled=false;
  const put=(n,x,y,k=1,flip)=>{const s=spr(n),w=s.width*k,h=s.height*k;z.save();z.translate(Math.round(x),Math.round(y));if(flip)z.scale(-1,1);z.drawImage(s,-Math.round(w/2),-h,w,h);z.restore()};
  z.fillStyle=t.sky;z.fillRect(0,0,W,H);
  if(t.room){z.fillStyle='rgba(168,112,58,.22)';for(let x=0;x<W;x+=16)z.fillRect(x,0,1,G);z.fillStyle=t.edge;z.fillRect(0,G-4,W,4);(what==='go'?[]:[36,104,172]).forEach(x=>{z.fillStyle='#1c1730';z.fillRect(x-13,12,26,22);z.fillStyle='#8fe0ff';z.fillRect(x-11,14,10,18);z.fillRect(x+1,14,10,18)})}
  else if(t.dark){for(let i=0;i<46;i++){z.fillStyle=i%5?'#8f86d8':'#ffe9a8';const x=r()*W|0,y=r()*(G-6)|0;z.fillRect(x,y,i%5?1:2,i%5?1:2)}}
  else for(let i=0;i<5;i++)put(t.u[0],r()*W,12+r()*38);
  z.fillStyle=t.g;z.fillRect(0,G,W,H-G);z.fillStyle=t.g2;z.fillRect(0,G,W,2);speck(z,0,G+4,W,H-G-4,t.g2,46,r);
  z.fillStyle=t.path;z.fillRect(0,G+15,W,11);z.fillStyle=t.edge;z.fillRect(0,G+26,W,2);
  [8,30,178,200].forEach((x,i)=>put(t.d[i%t.d.length],x,G+5+i%2*3,2));
  const S=(x,w)=>{z.fillStyle='rgba(28,23,48,.28)';z.fillRect(x-w/2|0,G+22,w,3)};
  if(what==='hero'){S(104,30);put('hero',104,G+24,3)}
  if(what==='place'){put('castle',104,G+8,3);S(62,20);put('hero',62,G+24,2)}
  if(what==='boss'){z.fillStyle='rgba(28,23,48,.45)';z.fillRect(0,0,W,H);S(104,52);put('boss',104,G+24,4)}
  if(what==='item'){S(78,30);put('hero',78,G+24,3);S(140,30);put('sword',138,G+18,2);put('star',122,26);put('star',160,34)}
  if(what==='go'){put('castle',164,G+8,2);S(66,22);put('hero',66,G+24,2);put('flag',34,G+17,2)}}
return {A,THEMES,SPOT,map,scene,url,spr};
})();
