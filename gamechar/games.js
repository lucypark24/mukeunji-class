/* 내 그림으로 해 보는 작은 게임 네 가지. 960x540 그림판.
   art.hero(칸, 화면, x, 발 y, 키, 방향) / art.thing(칸) / art.bg() 는 ai.js가 줘요. 그림이 없는 소품은 아래 PIC 견본으로 그려요. */
window.PLAY=(function(){
const W=960,H=540,INK='#2A2438',rnd=(a,b)=>a+Math.random()*(b-a),hit=(a,b,d)=>Math.hypot(a.x-b.x,a.y-b.y)<d;
const shape=(c,fill,f)=>{c.beginPath();f();c.fillStyle=fill;c.fill();c.lineWidth=5;c.lineJoin='round';c.strokeStyle=INK;c.stroke()};
const eyes=(c,y)=>{c.fillStyle=INK;[-11,11].forEach(x=>{c.beginPath();c.arc(x,y,5,0,7);c.fill()})};
/* 견본 소품: 가운데가 (0,0), 크기 80쯤 */
const PIC={
 block:c=>{shape(c,'#3FA66B',()=>{c.roundRect(-14,-40,28,80,14)});shape(c,'#3FA66B',()=>{c.roundRect(12,-18,24,18,9)});shape(c,'#3FA66B',()=>{c.roundRect(-36,-4,24,18,9)})},
 good:c=>shape(c,'#FFC83D',()=>{for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,r=i%2?18:38;c.lineTo(Math.cos(a)*r,Math.sin(a)*r)}c.closePath()}),
 bad:c=>{shape(c,'#4A4560',()=>c.arc(0,6,30,0,7));shape(c,'#E4572E',()=>c.arc(16,-30,9,0,7))},
 foe:c=>{shape(c,'#B9A5F0',()=>{c.moveTo(-32,36);c.lineTo(-32,-4);c.arc(0,-4,32,Math.PI,0);c.lineTo(32,36);c.lineTo(16,24);c.lineTo(0,36);c.lineTo(-16,24);c.closePath()});eyes(c,-6)},
 gem:c=>shape(c,'#57C7E8',()=>{c.moveTo(-32,-10);c.lineTo(-18,-30);c.lineTo(18,-30);c.lineTo(32,-10);c.lineTo(0,34);c.closePath()}),
 shot:c=>shape(c,'#FF9B3D',()=>c.ellipse(0,0,34,18,0,0,7))};
/* 1=벽. 모두 이어진 길이고 막다른 곳이 적어요 */
const MAZE=['1111111111111111','1000001000000001','1011101011101101','1000100000100001','1110101101101011','1000001000000001','1011101011101101','1000000000000001','1111111111111111'].map(r=>[...r].map(Number)),T=60;
const wall=(x,y)=>!MAZE[y]||MAZE[y][x]!==0;
const NEW={
 jump:()=>({hx:200,y:0,vy:0,t:0,next:1,L:[],n:0,goal:10}),
 catch:()=>({x:480,face:1,t:0,next:.4,L:[],n:0,goal:12,yum:0}),
 maze:()=>({h:{x:1,y:7,px:1,py:7,k:1,dx:0,dy:0},face:1,t:0,n:0,goal:3,L:[[14,1],[1,1],[14,7]].map(([x,y])=>({x,y,on:1})),foes:[{x:9,y:3,px:9,py:3,k:1,dx:0,dy:0},{x:9,y:5,px:9,py:5,k:1,dx:0,dy:0}]}),
 shoot:()=>({y:290,t:0,next:.6,cool:0,fire:0,L:[],S:[],n:0,goal:12}),
};
/* 멈춘 장면(게임 고르기 카드)용 */
const STILL={jump:g=>{g.y=95;g.L=[{x:330},{x:720}];g.n=3},catch:g=>{g.L=[{x:300,y:150,k:'good'},{x:520,y:250,k:'good'},{x:700,y:120,k:'bad'}];g.n=4},maze:g=>{g.n=0},shoot:g=>{g.fire=1;g.L=[{x:640,y:170},{x:820,y:360}];g.S=[{x:420,y:255},{x:540,y:255}];g.n=5}};
const step={
 jump(g,dt,I){if(I.tap&&g.y===0)g.vy=960;g.y+=g.vy*dt;g.vy-=2300*dt;if(g.y<=0){g.y=0;g.vy=0}
  const v=330+g.n*16;g.next-=dt;if(g.next<=0){g.L.push({x:W+60});g.next=rnd(1.25,2)}
  g.L.forEach(o=>{o.x-=v*dt;if(!o.done&&o.x<g.hx-70){o.done=1;if(!o.hit)g.n++}if(!o.hit&&!g.hurt&&Math.abs(o.x-g.hx)<54&&g.y<58){o.hit=1;hurt(g)}});g.L=g.L.filter(o=>o.x>-80)},
 catch(g,dt,I){const d=(I.right?1:0)-(I.left?1:0);g.x=Math.max(70,Math.min(W-70,g.x+d*460*dt));if(d)g.face=d;g.yum=Math.max(0,g.yum-dt);
  g.next-=dt;if(g.next<=0){g.L.push({x:rnd(80,W-80),y:-40,k:Math.random()<.68?'good':'bad',v:rnd(190,260)+g.n*8});g.next=rnd(.55,.95)}
  g.L.forEach(o=>{o.y+=o.v*dt;if(!o.off&&Math.abs(o.x-g.x)<68&&o.y>300&&o.y<440){o.off=1;if(o.k==='good'){g.n++;g.yum=.45}else if(!g.hurt)hurt(g)}});g.L=g.L.filter(o=>!o.off&&o.y<H+50)},
 maze(g,dt,I){const go=(a,v,pick)=>{a.k+=dt*v;while(a.k>=1){a.px=a.x;a.py=a.y;const d=pick(a);if(!d){a.k=1;a.dx=a.dy=0;return}a.dx=d[0];a.dy=d[1];a.x+=d[0];a.y+=d[1];a.k-=1;if(a.k>=1)a.k=0}};
  go(g.h,g.hurt?0:4.6,a=>{const w=[I.right&&[1,0],I.left&&[-1,0],I.down&&[0,1],I.up&&[0,-1]].filter(d=>d&&!wall(a.x+d[0],a.y+d[1]));if(!w.length)return null;const turn=w.find(d=>d[0]!==a.dx||d[1]!==a.dy);return turn||w[0]});if(g.h.dx)g.face=g.h.dx;
  g.foes.forEach(f=>go(f,2.5,a=>{let D=[[1,0],[-1,0],[0,1],[0,-1]].filter(d=>!wall(a.x+d[0],a.y+d[1]));const on=D.filter(d=>d[0]!==-a.dx||d[1]!==-a.dy);if(on.length)D=on;if(Math.random()<.45)D.sort((p,q)=>Math.hypot(a.x+p[0]-g.h.x,a.y+p[1]-g.h.y)-Math.hypot(a.x+q[0]-g.h.x,a.y+q[1]-g.h.y));else D.sort(()=>Math.random()-.5);return D[0]}));
  const p=at(g.h);g.L.forEach(o=>{if(o.on&&hit(p,o,.5)){o.on=0;g.n++}});if(!g.safe&&g.foes.some(f=>hit(p,at(f),.62)))hurt(g,2);},
 shoot(g,dt,I){const d=(I.down?1:0)-(I.up?1:0);g.y=Math.max(130,Math.min(H-20,g.y+d*400*dt));g.cool-=dt;g.fire=Math.max(0,g.fire-dt);if((I.tap||I.fire)&&g.cool<=0){g.S.push({x:250,y:g.y-55});g.cool=.3;g.fire=.22}
  g.next-=dt;if(g.next<=0){g.L.push({x:W+50,y:rnd(80,H-70),v:rnd(150,220)+g.n*9,p:rnd(0,6)});g.next=rnd(.8,1.4)}
  g.S.forEach(s=>s.x+=640*dt);g.L.forEach(o=>{o.x-=o.v*dt;o.y+=Math.sin(g.t*3+o.p)*40*dt;g.S.forEach(s=>{if(!s.off&&!o.off&&hit(s,o,56)){s.off=o.off=1;g.n++}});if(!o.off&&!g.hurt&&hit(o,{x:170,y:g.y-55},72)){o.off=1;hurt(g)}});g.L=g.L.filter(o=>!o.off&&o.x>-60);g.S=g.S.filter(s=>!s.off&&s.x<W+40)},
};
const at=a=>({x:a.px+(a.x-a.px)*Math.min(1,a.k),y:a.py+(a.y-a.py)*Math.min(1,a.k)});
const hurt=(g,safe)=>{g.hurt=.7;g.safe=safe||0;g.life--};
function back(c,id,art){const b=art.bg();
  if(b){const k=Math.max(W/b.width,H/b.height);c.drawImage(b,(W-b.width*k)/2,(H-b.height*k)/2,b.width*k,b.height*k);return}
  if(id==='maze'){c.fillStyle='#F3E7C6';c.fillRect(0,0,W,H);return}
  c.fillStyle=id==='shoot'?'#A9D8F5':'#BFE9FF';c.fillRect(0,0,W,H);c.fillStyle='#fff';[[170,110,34],[212,98,44],[258,112,32],[690,80,30],[730,68,42],[776,84,30]].forEach(([x,y,r])=>{c.beginPath();c.arc(x,y,r,0,7);c.fill()});
  if(id!=='shoot'){c.fillStyle='#8FD08A';c.fillRect(0,450,W,90);c.fillStyle=INK;c.fillRect(0,447,W,5)}}
function thing(c,art,id,x,y,s,foot){const im=art.thing(id);c.save();c.translate(x,y);if(im){const k=s/Math.max(im.width,im.height);c.imageSmoothingQuality='high';c.drawImage(im,-im.width*k/2,foot?-im.height*k:-im.height*k/2,im.width*k,im.height*k)}else{c.scale(s/84,s/84);if(foot)c.translate(0,-42);PIC[id](c)}c.restore()}
function draw(c,id,g,art){c.clearRect(0,0,W,H);back(c,id,art);const run=Math.floor(g.t*8)%2,blink=g.hurt&&Math.floor(g.hurt*14)%2;c.globalAlpha=1;
  const me=(s,x,y,h,f)=>{if(blink)c.globalAlpha=.55;art.hero(s,c,x,y,h,f);c.globalAlpha=1};
  if(id==='jump'){g.L.forEach(o=>thing(c,art,'block',o.x,456,96,true));me(g.hurt?'hurt':g.y>0?'jump':run?'run1':'run2',g.hx,458-g.y,170,1)}
  if(id==='catch'){me(g.hurt?'oops':g.yum?'yum':'ready',g.x,470,180,g.face);g.L.forEach(o=>thing(c,art,o.k,o.x,o.y,78))}
  if(id==='maze'){for(let y=0;y<9;y++)for(let x=0;x<16;x++)if(MAZE[y][x]){c.fillStyle='#5B5380';c.fillRect(x*T,y*T,T,T);c.fillStyle='#7A72A3';c.fillRect(x*T+3,y*T+3,T-6,T-16)}
   g.L.forEach(o=>{if(o.on)thing(c,art,'gem',o.x*T+30,o.y*T+30,46)});g.foes.forEach(f=>{const p=at(f);thing(c,art,'foe',p.x*T+30,p.y*T+30,56)});const p=at(g.h);me(g.hurt?'hurt':run&&(g.h.dx||g.h.dy)?'walk1':'walk2',p.x*T+30,p.y*T+58,68,g.face)}
  if(id==='shoot'){g.S.forEach(s=>thing(c,art,'shot',s.x,s.y,54));g.L.forEach(o=>thing(c,art,'foe',o.x,o.y,92));me(g.hurt?'hurt':g.fire?'fire':'fly',170,g.y,150,1)}}
function hud(c,g){c.font='400 28px Jua,sans-serif';c.textBaseline='middle';c.fillStyle='rgba(255,255,255,.9)';c.beginPath();c.roundRect(12,12,270,46,14);c.fill();c.fillStyle=INK;c.textAlign='left';c.fillText(g.n+' / '+g.goal,28,36);c.fillText('목숨 '+Math.max(0,g.life),150,36)}
function make(cv,art,on){const c=cv.getContext('2d'),I={};let id='jump',g=null,raf=0,last=0;
  const loop=now=>{const dt=Math.min(.035,(now-last)/1000);last=now;g.t+=dt;g.hurt=Math.max(0,g.hurt-dt);g.safe=Math.max(0,(g.safe||0)-dt);step[id](g,dt,I);I.tap=0;draw(c,id,g,art);hud(c,g);
    if(g.n>=g.goal||g.life<=0&&!g.hurt){const win=g.n>=g.goal;raf=0;g=null;on(win);return}raf=requestAnimationFrame(loop)};
  return {start(k){this.stop();id=k;g=Object.assign({life:3,hurt:0},NEW[k]());for(const q in I)I[q]=0;last=performance.now();raf=requestAnimationFrame(loop)},
    stop(){cancelAnimationFrame(raf);raf=0;g=null},on:()=>!!raf,key(k,v){I[k]=v;if(v&&(k==='jump'||k==='fire'||id==='jump'&&k==='up'))I.tap=1},still(k){if(!raf)still(cv,k,art)}}}
function still(cv,id,art){const c=cv.getContext('2d'),g=Object.assign({life:3,hurt:0},NEW[id]());STILL[id](g);c.save();c.setTransform(cv.width/W,0,0,cv.height/H,0,0);draw(c,id,g,art);c.restore()}
return {W,H,make,still,MAZE,PIC};
})();
