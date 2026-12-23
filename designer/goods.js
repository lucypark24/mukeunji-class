/* 나는야 굿즈 디자이너! (goods.html)
   캐릭터 그림 → 배경 지우기 → 굿즈에 입히기 → A4 인쇄 도안 → 굿즈 가게.
   그림은 모두 이 기기 안(캔버스, IndexedDB)에서만 다뤄요. 새 굿즈는 GOODS에, 새 도안은 SHEETS에 하나 더 넣으면 돼요. */
(function(){
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const toastEl=document.createElement('div');toastEl.className='toast';toastEl.setAttribute('role','status');document.body.insertBefore(toastEl,$('printImg'));let tt;
function toast(t){toastEl.textContent=t;toastEl.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>toastEl.classList.remove('on'),2000)}
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c};
const copyOf=c=>{const d=mk(c.width,c.height);d.getContext('2d').drawImage(c,0,0);return d};
const INK='#2B2320';

/* ===== 고를 것들 ===== */
const COLORS=[['하양','#FFFFFF'],['크림','#F8ECD0'],['노랑','#F7CF5B'],['분홍','#F5B5C4'],['빨강','#C8423A'],['하늘','#AFD4EE'],['남색','#2B4678'],['연두','#BFDC9A'],['초록','#2E7D6B'],['보라','#B9A2DB'],['검정','#33302F']];
const TCOLORS=[['먹색',INK],['하양','#FFFFFF'],['빨강','#C8322A'],['주황','#E07A1F'],['노랑','#F7CF5B'],['초록','#1F6B58'],['파랑','#2456A6'],['보라','#6A4C93']];
const FONTS=[['동글동글','Jua'],['굵직하게','Black Han Sans'],['반듯하게','Do Hyeon'],['손글씨','Gaegu'],['옛 글씨','Song Myung']];
const SHAPES=[['동그라미','circle'],['꽃','flower'],['하트','heart'],['별','star'],['햇살','sun']];
const PRAC=[['MUKEUNJI','mk-heart'],['MUKEUNJI','mk-hi'],['마우스도령','dr-yay'],['마우스도령','dr-thumb']];

/* 굿즈: 1000×1000 칸에 그려요.
   body=바탕(색이 칠해지고 그림이 이 안에만 찍힘), area=[x,y,w,h] 그림 자리, back/front=바탕 앞뒤의 부품 */
const P=f=>{const p=new Path2D();f(p);return p};
const rr=(x,y,w,h,r)=>P(p=>p.roundRect(x,y,w,h,r));
const circ=(x,y,r)=>P(p=>p.arc(x,y,r,0,7));
const metal=(c,p,w)=>{c.lineWidth=w;c.strokeStyle='#8E8A86';c.stroke(p);c.lineWidth=w*.55;c.strokeStyle='#E3E0DC';c.stroke(p)};
const side=(c,x,w,a=.2)=>{const g=c.createLinearGradient(x,0,x+w,0);g.addColorStop(0,'rgba(43,35,32,'+a+')');g.addColorStop(.22,'rgba(43,35,32,0)');g.addColorStop(.7,'rgba(43,35,32,0)');g.addColorStop(1,'rgba(43,35,32,'+a*1.1+')');c.fillStyle=g;c.fillRect(0,0,1000,1000)};
const folds=(c,list,a=.1)=>{c.lineCap='round';list.forEach(([x1,y1,cx,cy,x2,y2,w])=>{c.beginPath();c.moveTo(x1,y1);c.quadraticCurveTo(cx,cy,x2,y2);c.strokeStyle='rgba(43,35,32,'+a+')';c.lineWidth=w||7;c.stroke()})};
const GOODS=[
 {id:'mug',name:'머그컵',body:P(p=>{p.moveTo(170,215);p.quadraticCurveTo(430,255,690,215);p.lineTo(678,770);p.quadraticCurveTo(672,815,620,824);p.quadraticCurveTo(430,850,240,824);p.quadraticCurveTo(188,815,182,770);p.closePath()}),area:[215,285,430,500],curve:26,shadow:[430,842,270,26],
  back(c,col){const h=P(p=>{p.moveTo(676,330);p.bezierCurveTo(880,290,890,690,672,680)});c.lineCap='butt';c.lineWidth=66;c.strokeStyle='rgba(43,35,32,.3)';c.stroke(h);c.lineWidth=60;c.strokeStyle=col;c.stroke(h);c.lineWidth=60;c.strokeStyle='rgba(43,35,32,.09)';c.stroke(h)},
  shade(c){side(c,170,520,.2);c.fillStyle='rgba(255,255,255,.35)';c.fill(rr(232,290,20,430,10))},
  front(c,col){c.beginPath();c.ellipse(430,215,260,38,0,0,7);c.fillStyle=col;c.fill();c.fillStyle='rgba(43,35,32,.12)';c.fill();c.lineWidth=8;c.strokeStyle='rgba(255,255,255,.6)';c.stroke();c.lineWidth=2.5;c.strokeStyle='rgba(43,35,32,.28)';c.stroke()}},
 {id:'bag',name:'에코백',body:P(p=>{p.moveTo(205,350);p.lineTo(795,350);p.quadraticCurveTo(806,640,822,900);p.quadraticCurveTo(500,925,178,900);p.quadraticCurveTo(194,640,205,350);p.closePath()}),area:[250,410,500,450],shadow:[500,912,330,24],
  back(c,col){[[0,'rgba(43,35,32,.16)'],[14,null]].forEach(([d,sh])=>{const h=P(p=>{p.moveTo(355,390);p.bezierCurveTo(360,20+d*2,640,20+d*2,645,390)});c.lineWidth=38;c.strokeStyle='rgba(43,35,32,.25)';c.stroke(h);c.lineWidth=33;c.strokeStyle=col;c.stroke(h);if(sh){c.strokeStyle=sh;c.stroke(h)}})},
  shade(c){side(c,180,640,.13);folds(c,[[262,890,285,760,250,660],[742,890,712,770,752,640],[420,905,430,850,415,810]],.08);c.setLineDash([12,9]);c.lineWidth=3;c.strokeStyle='rgba(43,35,32,.25)';c.beginPath();c.moveTo(206,386);c.lineTo(794,386);c.stroke();c.setLineDash([])},
  front(c,col){[355,645].forEach(x=>{c.fillStyle=col;c.fill(rr(x-18,345,36,62,4));c.lineWidth=2.5;c.strokeStyle='rgba(43,35,32,.25)';c.stroke(rr(x-18,345,36,62,4))})}},
 {id:'tee',name:'티셔츠',body:P(p=>{p.moveTo(375,150);p.quadraticCurveTo(500,235,625,150);p.lineTo(745,195);p.quadraticCurveTo(790,215,815,260);p.lineTo(925,440);p.lineTo(795,520);p.lineTo(742,440);p.quadraticCurveTo(738,680,752,890);p.quadraticCurveTo(500,912,248,890);p.quadraticCurveTo(262,680,258,440);p.lineTo(205,520);p.lineTo(75,440);p.lineTo(185,260);p.quadraticCurveTo(210,215,255,195);p.closePath()}),area:[325,285,350,460],shadow:[500,905,280,20],
  shade(c){side(c,250,500,.12);folds(c,[[258,440,262,360,238,300],[742,440,738,360,762,300],[300,880,330,770,295,680],[700,880,668,770,706,670],[430,895,440,830,425,790]],.12)},
  front(c,col){c.beginPath();c.moveTo(375,150);c.quadraticCurveTo(500,235,625,150);c.quadraticCurveTo(500,285,375,150);c.fillStyle=col;c.fill();c.fillStyle='rgba(43,35,32,.13)';c.fill();c.lineWidth=2.5;c.strokeStyle='rgba(43,35,32,.3)';c.stroke()}},
 {id:'key',name:'열쇠고리',body:rr(255,350,490,560,70),area:[285,385,430,490],shadow:[500,925,220,16],
  back(c){metal(c,circ(500,120,72),20)},
  shade(c){c.fillStyle='rgba(255,255,255,.28)';c.beginPath();c.moveTo(255,350);c.lineTo(480,350);c.lineTo(255,640);c.fill();c.lineWidth=16;c.strokeStyle='rgba(255,255,255,.55)';c.stroke(rr(266,361,468,538,60))},
  front(c){c.fillStyle='#fff';c.fill(circ(500,335,40));c.lineWidth=4;c.strokeStyle='rgba(43,35,32,.3)';c.stroke(circ(500,335,40));c.fillStyle='#EFE6D3';c.fill(circ(500,335,18));c.stroke(circ(500,335,18));[205,245,285].forEach((y,i)=>metal(c,P(p=>p.ellipse(500,y,i%2?10:17,27,0,0,7)),9))}},
 {id:'pin',name:'배지',round:1,body:circ(500,500,365),area:[165,165,670,670],shadow:[500,880,250,20],
  shade(c){const g=c.createRadialGradient(500,500,270,500,500,365);g.addColorStop(0,'rgba(43,35,32,0)');g.addColorStop(.8,'rgba(43,35,32,.06)');g.addColorStop(1,'rgba(43,35,32,.32)');c.fillStyle=g;c.fillRect(0,0,1000,1000);c.beginPath();c.arc(500,500,322,3.6,4.6);c.lineCap='round';c.lineWidth=24;c.strokeStyle='rgba(255,255,255,.65)';c.stroke()}},
 {id:'phone',name:'휴대폰 케이스',body:rr(290,80,420,840,74),area:[318,330,364,560],shadow:[500,932,190,16],
  shade(c){side(c,290,420,.16)},
  front(c){c.fillStyle='#3A3635';c.fill(rr(318,110,170,178,46));[[362,155],[362,240],[442,198]].forEach(([x,y])=>{c.fillStyle='#1c1a1a';c.fill(circ(x,y,30));c.lineWidth=5;c.strokeStyle='#6d6764';c.stroke(circ(x,y,30));c.fillStyle='#5b7396';c.fill(circ(x-8,y-8,8))})}},
 {id:'cushion',name:'쿠션',body:P(p=>{p.moveTo(125,150);p.quadraticCurveTo(500,215,875,150);p.quadraticCurveTo(905,150,900,185);p.quadraticCurveTo(825,500,900,815);p.quadraticCurveTo(905,850,870,850);p.quadraticCurveTo(500,785,130,850);p.quadraticCurveTo(95,850,100,815);p.quadraticCurveTo(175,500,100,185);p.quadraticCurveTo(95,150,125,150);p.closePath()}),area:[210,215,580,570],shadow:[500,848,350,24],
  shade(c){const g=c.createRadialGradient(470,440,120,500,500,480);g.addColorStop(0,'rgba(255,255,255,.2)');g.addColorStop(.5,'rgba(43,35,32,0)');g.addColorStop(1,'rgba(43,35,32,.26)');c.fillStyle=g;c.fillRect(0,0,1000,1000);folds(c,[[130,175,200,225,235,290],[870,175,800,225,765,290],[130,825,200,775,235,715],[870,825,800,775,765,715]],.12)}},
 {id:'fan',name:'부채',round:1,body:circ(500,385,330),area:[205,90,590,590],shadow:[500,968,90,12],
  back(c){c.fillStyle='#8A5A36';c.fill(rr(476,660,48,300,22));c.fillStyle='rgba(255,255,255,.25)';c.fill(rr(484,680,9,260,5))},
  shade(c){c.lineWidth=3;c.strokeStyle='rgba(43,35,32,.09)';for(let i=0;i<=16;i++){const a=Math.PI+Math.PI*i/16*1.0;c.beginPath();c.moveTo(500,712);c.lineTo(500+Math.cos(a)*700,712+Math.sin(a)*700);c.stroke()}},
  front(c){c.lineWidth=13;c.strokeStyle='#8A5A36';c.stroke(circ(500,385,328));c.fillStyle='#B8342A';c.fill(P(p=>{p.moveTo(440,706);p.quadraticCurveTo(500,650,560,706);p.lineTo(540,742);p.lineTo(460,742);p.closePath()}))}},
];
const goodOf=id=>GOODS.find(g=>g.id===id);

/* ===== 상태 ===== */
const KEY='mk-designer-goods-v1';
const FRESH=()=>({good:null,cname:'',text:'',font:0,tcolor:INK,shape:null,shcolor:'#F7CF5B',line:false,d:{},ptype:null,psize:1,pcolor:'#F8ECD0',pnames:'',sname:'',cart:[],prod:{},cur:null,smode:'card'});
let S=FRESH();
const DEF=g=>({color:'#FFFFFF',mode:'one',x:.5,y:g.round?.47:.45,s:72,r:0,flip:false,tx:.5,ty:g.round?.83:.91,ts:g.round?11:14});
const des=id=>S.d[id]||(S.d[id]=DEF(goodOf(id)));
let src=null,cut=null,chr=null,chrLine=null; // 원본, 배경 지운 그림, 여백 자른 캐릭터, 흰 테두리 캐릭터
const undo=[];

/* ===== 배경 지우기 ===== */
/* 시작점에서 번져 나가며 '여기까지의 배경색'과 비슷한 곳을 지워요. 배경색 기준이 조금씩 따라가서 한지 무늬나 그러데이션도 지워져요. */
function flood(img,alpha,seeds,T){
  const {width:w,height:h,data:d}=img,n=w*h,s=new Uint8ClampedArray(n*3);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){let r=0,g=0,b=0,k=0; // 3×3으로 조금 뭉개서 종이 결을 줄여요
    for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const X=x+i,Y=y+j;if(X<0||Y<0||X>=w||Y>=h)continue;const p=(Y*w+X)*4;r+=d[p];g+=d[p+1];b+=d[p+2];k++}
    const q=(y*w+x)*3;s[q]=r/k;s[q+1]=g/k;s[q+2]=b/k}
  const out=new Uint8Array(n),R=new Float32Array(n*3),Q=new Int32Array(n);let a=0,z=0;const T2=T*T;
  const near=(p,r,g,b)=>{const q=p*3,x=s[q]-r,y=s[q+1]-g,c=s[q+2]-b;return x*x+y*y+c*c<T2};
  seeds.forEach(p=>{if(out[p]||!alpha[p])return;out[p]=1;Q[z++]=p;R[p*3]=s[p*3];R[p*3+1]=s[p*3+1];R[p*3+2]=s[p*3+2]});
  while(a<z){const p=Q[a++],x=p%w,r=R[p*3],g=R[p*3+1],b=R[p*3+2];
    for(let k=0;k<4;k++){const q=k===0?(x>0?p-1:-1):k===1?(x<w-1?p+1:-1):k===2?p-w:p+w;
      if(q<0||q>=n||out[q]||!near(q,r,g,b))continue;out[q]=1;Q[z++]=q;const t=q*3;R[t]=r*.96+s[t]*.04;R[t+1]=g*.96+s[t+1]*.04;R[t+2]=b*.96+s[t+2]*.04}}
  return out}
const pix=c=>c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,c.width,c.height);
const alphaOf=im=>{const a=new Uint8Array(im.width*im.height);for(let i=0;i<a.length;i++)a[i]=im.data[i*4+3];return a};
function wipe(c,gone){const im=pix(c),{width:w,height:h,data:d}=im;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const p=y*w+x;if(gone[p]){d[p*4+3]=0;continue}
    let k=0;if(x&&gone[p-1])k++;if(x<w-1&&gone[p+1])k++;if(y&&gone[p-w])k++;if(y<h-1&&gone[p+w])k++;
    if(k)d[p*4+3]=Math.round(d[p*4+3]*(k>1?.35:.6))} // 가장자리는 부드럽게
  c.getContext('2d').putImageData(im,0,0)}
function autoCut(){const im=pix(src),w=im.width,h=im.height,a=alphaOf(im);cut=copyOf(src);
  let clear=0,edge=[];for(let x=0;x<w;x++)edge.push(x,(h-1)*w+x);for(let y=0;y<h;y++)edge.push(y*w,y*w+w-1);
  edge.forEach(p=>{if(a[p]<20)clear++});if(clear>edge.length*.3)return false; // 이미 배경이 없는 그림
  wipe(cut,flood(im,a,edge,12+$('tol').value*.95));return true}
/* 이어진 덩어리 중 가장 큰 것만 남겨요 */
function solo(){const im=pix(cut),w=im.width,h=im.height,a=alphaOf(im),id=new Int32Array(w*h),Q=new Int32Array(w*h);let n=0,best=0,bs=0;
  for(let i=0;i<a.length;i++){if(a[i]<60||id[i])continue;n++;let s=0,e=0;Q[e++]=i;id[i]=n;
    while(s<e){const p=Q[s++],x=p%w;[x?p-1:-1,x<w-1?p+1:-1,p-w,p+w].forEach(q=>{if(q>=0&&q<a.length&&!id[q]&&a[q]>=60){id[q]=n;Q[e++]=q}})}
    if(e>bs){bs=e;best=n}}
  for(let i=0;i<a.length;i++)if(id[i]!==best){const x=i%w;const by=[x?i-1:-1,x<w-1?i+1:-1,i-w,i+w].some(q=>q>=0&&q<a.length&&id[q]===best);if(!by)im.data[i*4+3]=0}
  cut.getContext('2d').putImageData(im,0,0)}
function trim(c){const im=pix(c),w=im.width,h=im.height;let x0=w,y0=h,x1=-1,y1=-1;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(im.data[(y*w+x)*4+3]>24){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  if(x1<x0||(x1-x0)*(y1-y0)<100)return null;const t=mk(x1-x0+1,y1-y0+1);t.getContext('2d').drawImage(c,-x0,-y0);return t}
/* 캐릭터 둘레에 한 가지 색 띠를 둘러요 */
function outline(c,r,color){const o=mk(c.width+r*2,c.height+r*2),m=mk(o.width,o.height),x=m.getContext('2d');
  for(let i=0;i<36;i++){const a=i/36*Math.PI*2;x.drawImage(c,r+Math.cos(a)*r,r+Math.sin(a)*r)}x.drawImage(c,r,r);
  x.globalCompositeOperation='source-in';x.fillStyle=color;x.fillRect(0,0,m.width,m.height);
  const y=o.getContext('2d');y.drawImage(m,0,0);y.drawImage(m,0,0);return o}
function withLine(c){const r=Math.max(4,Math.round(Math.max(c.width,c.height)*.022)),o=outline(c,r,'#fff');o.getContext('2d').drawImage(c,r,r);return o}

/* ===== 그림 그리기 ===== */
const fnt=(px,i=S.font)=>(FONTS[i][1]==='Gaegu'?'700 ':'400 ')+px+'px "'+FONTS[i][1]+'","Noto Sans KR",sans-serif';
const light=hex=>{const n=parseInt(hex.slice(1),16);return (n>>16)*.3+(n>>8&255)*.59+(n&255)*.11>150};
function shapePath(k,r){return P(p=>{
  if(k==='circle')p.arc(0,0,r,0,7);
  else if(k==='flower'){for(let i=0;i<8;i++){const a=i*Math.PI/4;p.moveTo(Math.cos(a)*r*.66+r*.36,Math.sin(a)*r*.66);p.arc(Math.cos(a)*r*.66,Math.sin(a)*r*.66,r*.36,0,7)}p.moveTo(r*.7,0);p.arc(0,0,r*.7,0,7)}
  else if(k==='heart'){p.moveTo(0,r*.95);p.bezierCurveTo(-r*1.5,-r*.1,-r*.85,-r*1.15,0,-r*.5);p.bezierCurveTo(r*.85,-r*1.15,r*1.5,-r*.1,0,r*.95)}
  else{const n=k==='star'?5:16,q=k==='star'?.55:.8;for(let i=0;i<n*2;i++){const a=i*Math.PI/n-Math.PI/2,R=(i%2?q:1)*r*(k==='star'?1.12:1);p[i?'lineTo':'moveTo'](Math.cos(a)*R,Math.sin(a)*R)}p.closePath()}})}
function putChar(c,x,y,box,rot,flip,img){img=img||(S.line?chrLine:chr);const k=box/Math.max(img.width,img.height);c.save();c.translate(x,y);c.rotate(rot*Math.PI/180);if(flip)c.scale(-1,1);c.drawImage(img,-img.width*k/2,-img.height*k/2,img.width*k,img.height*k);c.restore();return [img.width*k,img.height*k]}
function putText(c,t,x,y,px,max,color,font){c.font=fnt(px,font);const w=c.measureText(t).width;if(w>max){px*=max/w;c.font=fnt(px,font)}
  c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.lineWidth=px*.2;c.strokeStyle=light(color)?INK:'#fff';if(light(color))c.lineWidth=px*.12;c.strokeText(t,x,y);c.fillStyle=color;c.fillText(t,x,y);return [Math.min(w,max),px*1.25]}
/* 굿즈에 찍히는 그림만: [x,y,w,h] 자리에 그려요 */
function face(c,id,[X,Y,W,H]){const d=des(id),g=goodOf(id),m=Math.min(W,H),hit={};
  if(d.mode==='pat'){const b=m*.36*d.s/72,sx=b*1.15,sy=b*1.12;
    for(let j=-3;j<Math.ceil(H/sy)+4;j++)for(let i=-3;i<Math.ceil(W/sx)+4;i++)putChar(c,X+W/2+(i-Math.round(W/sx/2))*sx+(j&1?sx/2:0)+(d.x-.5)*W,Y+j*sy+(d.y-.45)*H,b,d.r+(((i+j)&1)?8:-8),d.flip)}
  else{const x=X+d.x*W,y=Y+d.y*H,b=m*1.12*d.s/100;
    if(S.shape){c.save();c.translate(x,y);c.fillStyle=S.shcolor;c.fill(shapePath(S.shape,b*.6));c.restore()}
    hit.c=[x,y,...putChar(c,x,y,b,d.r,d.flip)]}
  if(S.text.trim()){const x=X+d.tx*W,y=Y+d.ty*H;hit.t=[x,y,...putText(c,S.text.trim(),x,y,m*d.ts/100,W*(g.round?.78:.98),S.tcolor)]}
  return hit}
function drawGood(cv,id){const c=cv.getContext('2d'),g=goodOf(id),d=des(id);c.save();c.scale(cv.width/1000,cv.height/1000);
  if(g.shadow){const [x,y,rx,ry]=g.shadow;c.save();c.filter='blur('+14*cv.width/1000+'px)';c.fillStyle='rgba(43,35,32,.22)';c.beginPath();c.ellipse(x,y,rx,ry,0,0,7);c.fill();c.restore()}
  if(g.back){c.save();g.back(c,d.color);c.restore()}
  c.fillStyle=d.color;c.fill(g.body);c.save();c.clip(g.body);let hit={};
  if(chr){if(g.curve){ // 둥근 컵: 세로 띠로 잘라 휘어 보이게
      const k=cv.width/1000,o=mk(1000*k,1000*k),x=o.getContext('2d');x.scale(k,k);hit=face(x,id,g.area);
      const cx=g.area[0]+g.area[2]/2,R=260,st=4;for(let sx=170;sx<690;sx+=st){const t=(sx+st/2-cx)/R,dy=g.curve*(1-t*t)-g.curve*.4;c.drawImage(o,sx*k,0,st*k,o.height,sx,dy,st+.6,1000)}}
    else hit=face(c,id,g.area)}
  if(g.shade)g.shade(c,d.color);c.restore();
  c.lineWidth=3;c.strokeStyle='rgba(43,35,32,.3)';c.stroke(g.body);
  if(g.front){c.save();g.front(c,d.color);c.restore()}
  c.restore();return hit}

/* ===== 화면: 1 캐릭터 ===== */
let tool=null;
const SAY={crop:'남길 곳을 네모로 끌어서 감싸요.',wand:'지우고 싶은 색을 콕 눌러요. 팔 사이 빈틈도 지워져요.',erase:'지울 곳을 문질러요.'};
function showCut(){const has=!!cut;$('drop').hidden=has;$('cutWrap').hidden=!has;$('noChar').hidden=has;$('hasChar').hidden=!has;if(!has)return;
  const v=$('cut');v.width=cut.width;v.height=cut.height;v.getContext('2d').drawImage(cut,0,0);$('undo').disabled=!undo.length}
function setTool(t){tool=t;[...$('cutTools').querySelectorAll('[data-t]')].forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===t));$('erRow').hidden=t!=='erase';$('toolSay').textContent=SAY[t]||'';$('cut').classList.toggle('on',!!t)}
const keep=()=>{undo.push([copyOf(src),copyOf(cut)]);if(undo.length>8)undo.shift()};
function changed(){chr=cut?trim(cut):null;chrLine=chr?withLine(chr):null;showCut();if(cut&&!chr)$('toolSay').textContent='그림이 다 지워졌어요. 되돌리기를 눌러요.';paint();saveImg()}
function setSrc(img,w,h,name){const k=Math.min(1,900/Math.max(w,h)),big=Math.max(w,h);src=mk(w*k,h*k);const x=src.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(img,0,0,src.width,src.height);
  undo.length=0;setTool(null);$('tol').value=36;const did=autoCut();if(name!==undefined){S.cname=name;$('cname').value=name}changed();
  toast(big<200?'그림이 작아서 흐리게 보일 수 있어요':did?'배경을 지웠어요':'배경이 없는 그림이에요. 그대로 쓸게요')}
function openFile(f){if(!f)return;if(!/^image\//.test(f.type)){toast('그림 파일만 넣을 수 있어요');return}
  const u=URL.createObjectURL(f),i=new Image();i.onload=()=>{setSrc(i,i.naturalWidth,i.naturalHeight);URL.revokeObjectURL(u)};i.onerror=()=>{URL.revokeObjectURL(u);toast('이 그림은 열 수 없어요. PNG나 JPG로 저장해서 넣어 주세요')};i.src=u}
PRAC.forEach(([n,f])=>{const b=document.createElement('button');b.type='button';b.innerHTML='<img src="assets/goods/'+f+'.webp" alt="">'+n;
  b.addEventListener('click',()=>{const i=new Image();i.onload=()=>setSrc(i,i.naturalWidth,i.naturalHeight,n);i.src='assets/goods/'+f+'.webp'});$('prac').appendChild(b)});
$('pick').addEventListener('click',()=>$('file').click());
$('file').addEventListener('change',e=>{openFile(e.target.files[0]);e.target.value=''});
$('again').addEventListener('click',()=>{src=cut=null;undo.length=0;setTool(null);changed()});
$('undo').addEventListener('click',()=>{const u=undo.pop();if(!u)return;[src,cut]=u;$('toolSay').textContent=SAY[tool]||'';changed()});
let tolT;$('tol').addEventListener('input',()=>{clearTimeout(tolT);tolT=setTimeout(()=>{if(!src)return;keep();autoCut();changed()},200)});
$('cutTools').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!cut)return;if(b.dataset.a){keep();solo();changed();toast('가장 큰 그림만 남겼어요')}else setTool(tool===b.dataset.t?null:b.dataset.t)});
['dragover','dragleave','drop'].forEach(n=>addEventListener(n,e=>{if(!e.dataTransfer||![...e.dataTransfer.types].includes('Files'))return;e.preventDefault();$('cutBox').classList.toggle('over',n==='dragover');if(n==='drop')openFile(e.dataTransfer.files[0])}));
addEventListener('paste',e=>{const f=[...(e.clipboardData?e.clipboardData.files:[])].find(f=>/^image\//.test(f.type));if(f){e.preventDefault();openFile(f)}});
{const v=$('cut'),box=$('cropBox');let st=null,last=null;
  const at=e=>{const r=v.getBoundingClientRect();return [Math.max(0,Math.min(v.width-1,(e.clientX-r.left)*v.width/r.width)),Math.max(0,Math.min(v.height-1,(e.clientY-r.top)*v.height/r.height))]};
  const rub=p=>{const c=cut.getContext('2d');c.save();c.globalCompositeOperation='destination-out';c.lineCap='round';c.lineWidth=+$('er').value*Math.max(v.width,v.height)/600;c.beginPath();c.moveTo(...last);c.lineTo(p[0]+.01,p[1]);c.stroke();c.restore();last=p;const x=v.getContext('2d');x.clearRect(0,0,v.width,v.height);x.drawImage(cut,0,0)};
  v.addEventListener('pointerdown',e=>{if(!tool||!cut)return;e.preventDefault();v.setPointerCapture(e.pointerId);const p=at(e);
    if(tool==='wand'){keep();const im=pix(cut),a=alphaOf(im),q=Math.floor(p[1])*v.width+Math.floor(p[0]);if(a[q]<20){undo.pop();toast('이미 지워진 곳이에요');return}
      const lim=flood(im,a,[q],10+$('tol').value*.7);for(let i=0;i<a.length;i++)if(!a[i])lim[i]=0;wipe(cut,lim);changed()}
    else{keep();st=last=p;if(tool==='erase')rub(p)}});
  v.addEventListener('pointermove',e=>{if(!st)return;const p=at(e);if(tool==='erase')rub(p);
    else{const k=v.clientWidth/v.width;box.hidden=false;box.style.cssText='left:'+Math.min(p[0],st[0])*k+'px;top:'+Math.min(p[1],st[1])*k+'px;width:'+Math.abs(p[0]-st[0])*k+'px;height:'+Math.abs(p[1]-st[1])*k+'px'}});
  const end=e=>{if(!st)return;const p=at(e),s=st;st=null;box.hidden=true;if(tool==='erase'){changed();return}
    const x=Math.min(p[0],s[0]),y=Math.min(p[1],s[1]),w=Math.abs(p[0]-s[0]),h=Math.abs(p[1]-s[1]);if(e.type==='pointercancel'||w<20||h<20){undo.pop();return}
    [src,cut]=[src,cut].map(c=>{const o=mk(w,h);o.getContext('2d').drawImage(c,-Math.round(x),-Math.round(y));return o});setTool(null);changed()};
  v.addEventListener('pointerup',end);v.addEventListener('pointercancel',end)}

/* ===== 화면: 2 굿즈, 3 꾸미기 ===== */
GOODS.forEach(g=>{const b=document.createElement('button');b.type='button';b.dataset.id=g.id;b.innerHTML='<canvas width="300" height="300"></canvas>'+g.name;
  b.addEventListener('click',()=>{S.good=g.id;paint();if(!chr)toast('1번에서 캐릭터를 가져오면 입혀져요');else if(innerWidth<=1000)$('look').scrollIntoView({block:'start'})});$('gpick').appendChild(b)});
function colorRow(el,list,get,set){list.forEach(([n,h])=>{const b=document.createElement('button');b.type='button';b.style.background=h;b.title=n;b.setAttribute('aria-label',n);b.dataset.h=h;b.addEventListener('click',()=>{set(h);paint()});el.appendChild(b)});
  const l=document.createElement('label');l.innerHTML='직접 고르기<input type="color" value="#8FC7C0" aria-label="색 직접 고르기">';l.querySelector('input').addEventListener('input',e=>{set(e.target.value.toUpperCase());paint()});el.appendChild(l);
  el._p=()=>{const v=get();let hit=false;el.querySelectorAll('button').forEach(b=>{const on=v!==null&&b.dataset.h===v;hit=hit||on;b.setAttribute('aria-pressed',on)});l.classList.toggle('on',v!==null&&!hit);if(v!==null&&!hit)l.querySelector('input').value=v}}
const need=()=>{if(!S.good){toast('2번에서 굿즈를 먼저 골라요');return false}return true};
colorRow($('gcol'),COLORS,()=>S.good?des(S.good).color:null,h=>{if(need())des(S.good).color=h});
colorRow($('shcol'),COLORS,()=>S.shcolor,h=>S.shcolor=h);
colorRow($('tcol'),TCOLORS,()=>S.tcolor,h=>S.tcolor=h);
colorRow($('pcol'),COLORS,()=>S.pcolor,h=>S.pcolor=h);
function chips(el,list,on){list.forEach(([n,v],i)=>{const b=document.createElement('button');b.type='button';b.className='chip';b.textContent=n;b.dataset.v=v;b.addEventListener('click',()=>{on(v,i);paint()});el.appendChild(b)})}
chips($('shape'),SHAPES,v=>S.shape=S.shape===v?null:v);
chips($('fonts'),FONTS,(v,i)=>S.font=i);[...$('fonts').children].forEach((b,i)=>{b.style.fontFamily='"'+FONTS[i][1]+'"';b.style.fontSize='18px'});
$('cmode').addEventListener('click',e=>{const b=e.target.closest('button');if(b&&need()){des(S.good).mode=b.dataset.v;paint()}});
[['cs','s'],['cr','r'],['ts','ts']].forEach(([id,k])=>$(id).addEventListener('input',()=>{if(need()){des(S.good)[k]=+$(id).value;paint()}}));
$('cflip').addEventListener('click',()=>{if(need()){des(S.good).flip=!des(S.good).flip;paint()}});
$('cline').addEventListener('click',()=>{S.line=!S.line;paint()});
$('creset').addEventListener('click',()=>{if(!need())return;const d=des(S.good);S.d[S.good]=Object.assign(DEF(goodOf(S.good)),{color:d.color,mode:d.mode});paint()});
$('gtext').addEventListener('input',()=>{S.text=$('gtext').value;paint()});
$('cname').addEventListener('input',()=>{S.cname=$('cname').value;paint()});
let hits={};
{const v=$('view');let g=null;const at=e=>{const r=v.getBoundingClientRect();return [(e.clientX-r.left)*1000/r.width,(e.clientY-r.top)*1000/r.height]};
  const inside=(h,p,pad)=>h&&Math.abs(p[0]-h[0])<h[2]/2+pad&&Math.abs(p[1]-h[1])<h[3]/2+pad;
  v.addEventListener('pointerdown',e=>{if(!chr||!S.good)return;const p=at(e),d=des(S.good);const t=inside(hits.t,p,14);if(!t&&d.mode==='one'&&!inside(hits.c,p,30))return;
    e.preventDefault();v.setPointerCapture(e.pointerId);g={p,k:t?['tx','ty']:['x','y']};g.o=[d[g.k[0]],d[g.k[1]]];v.style.cursor='grabbing'});
  v.addEventListener('pointermove',e=>{if(!g)return;const p=at(e),d=des(S.good),a=goodOf(S.good).area;[0,1].forEach(i=>{let n=g.o[i]+(p[i]-g.p[i])/a[2+i];n=Math.max(-.1,Math.min(1.1,n));if(!i&&Math.abs(n-.5)<.018)n=.5;d[g.k[i]]=n});paint()});
  ['pointerup','pointercancel'].forEach(n=>v.addEventListener(n,()=>{g=null;v.style.cursor=''}))}

/* ===== 인쇄 도안: mm 단위 ===== */
const cutLine=(c,p)=>{c.save();c.setLineDash([1.6,1.2]);c.lineWidth=.25;c.strokeStyle='#9A948E';c.stroke(p);c.restore()};
const foldLine=(c,x1,y,x2)=>{c.save();c.setLineDash([4,1.5]);c.lineWidth=.25;c.strokeStyle='#5B86C2';c.beginPath();c.moveTo(x1,y);c.lineTo(x2,y);c.stroke();c.restore()};
const small=(c,t,x,y)=>{c.save();c.font='400 3px "Noto Sans KR",sans-serif';c.fillStyle='#8A847E';c.textAlign='center';c.textBaseline='middle';c.fillText(t,x,y);c.restore()};
function grid(w,h,gap,fn){const nx=Math.floor((190+gap)/(w+gap)),ny=Math.floor((277+gap)/(h+gap)),x0=(210-nx*w-(nx-1)*gap)/2,y0=(297-ny*h-(ny-1)*gap)/2;for(let j=0,n=0;j<ny;j++)for(let i=0;i<nx;i++)fn(x0+i*(w+gap),y0+j*(h+gap),n++)}
const inBox=(c,x,y,w,h)=>{const img=S.line?chrLine:chr,k=Math.min(w/img.width,h/img.height);c.drawImage(img,x+(w-img.width*k)/2,y+(h-img.height*k)/2,img.width*k,img.height*k)};
const tile=(c,x,y,w,h,r,col)=>{const p=P(p=>p.roundRect(x,y,w,h,r));c.fillStyle=col;c.fill(p);return p};
const SIZES=[['4cm',40],['6cm',60],['9cm',90]];
let ringCache={k:null};
const SHEETS=[
 {id:'st',name:'모양 스티커',d:'캐릭터 모양대로 오려요',size:1,say:mm=>'긴 쪽이 '+mm/10+'cm인 스티커예요.',draw(c){const s=SIZES[S.psize][1],k=s/Math.max(chr.width,chr.height);
   if(ringCache.k!==chr){const r=Math.max(chr.width,chr.height)*.045;const a=outline(chr,Math.round(r*1.12),'#B5AFA8'),b=outline(chr,Math.round(r),'#fff');b.getContext('2d').drawImage(chr,Math.round(r),Math.round(r));a.getContext('2d').drawImage(b,(a.width-b.width)/2,(a.height-b.height)/2);ringCache={k:chr,a}}
   const a=ringCache.a,w=a.width*k,h=a.height*k;grid(w,h,4,(x,y)=>c.drawImage(a,x,y,w,h))}},
 {id:'round',name:'동그란 스티커',d:'2번의 배지 디자인 그대로',size:1,say:mm=>'지름 '+mm/10+'cm예요. 색과 글씨는 굿즈에서 배지를 골라 바꿔요.',draw(c){const s=SIZES[S.psize][1];
   const px=Math.round(s*c.getTransform().a),o=mk(px,px),x=o.getContext('2d');x.scale(px/730,px/730);x.save();x.clip(circ(365,365,365));x.fillStyle=des('pin').color;x.fillRect(0,0,730,730);face(x,'pin',[30,30,670,670]);x.restore();
   grid(s,s,4,(X,Y)=>{c.drawImage(o,X,Y,s,s);cutLine(c,circ(X+s/2,Y+s/2,s/2))})}},
 {id:'mark',name:'책갈피',d:'5cm × 13cm, 여섯 장',col:1,say:()=>'동그라미에 구멍을 뚫고 끈을 달아요.',draw(c){grid(50,130,10,(x,y)=>{const p=tile(c,x,y,50,130,5,S.pcolor);c.fillStyle='#fff';const h=circ(x+25,y+9,2.5);c.fill(h);cutLine(c,h);
   if(S.shape){c.save();c.clip(p);c.translate(x+25,y+(S.text.trim()?62:70));c.fillStyle=S.shcolor;c.fill(shapePath(S.shape,23));c.restore()}
   inBox(c,x+4,y+18,42,S.text.trim()?86:104);if(S.text.trim())putText(c,S.text.trim(),x+25,y+116,7,44,S.tcolor);cutLine(c,p)})}},
 {id:'name',name:'이름표',d:'9cm × 5.5cm, 여덟 장',col:1,nm:1,say:()=>'이름표 목걸이에 넣는 크기예요.',draw(c){const L=S.pnames.split('\n').map(s=>s.trim()).filter(Boolean);grid(90,55,6,(x,y,n)=>{const p=tile(c,x,y,90,55,4,S.pcolor);c.fillStyle='#fff';c.fill(P(p=>p.roundRect(x+36,y+19,49,24,3)));inBox(c,x+3,y+5,32,45);
   if(S.text.trim())putText(c,S.text.trim(),x+60.5,y+11,6,48,S.tcolor);
   if(L[n]){c.fillStyle=INK;let px=10;c.font=fnt(px,0);const w=c.measureText(L[n]).width;if(w>45)c.font=fnt(px*45/w,0);c.textAlign='center';c.textBaseline='middle';c.fillText(L[n],x+60.5,y+31.5)}
   else{c.lineWidth=.3;c.strokeStyle='#B5AFA8';c.beginPath();c.moveTo(x+41,y+37);c.lineTo(x+80,y+37);c.stroke()}cutLine(c,p)})}},
 {id:'card',name:'엽서',d:'14.8cm × 10cm, 두 장',col:1,say:()=>'뒷면에 편지를 써요.',draw(c){grid(148,100,14,(x,y)=>{const p=tile(c,x,y,148,100,0,S.pcolor);c.lineWidth=.6;c.strokeStyle='rgba(255,255,255,.85)';c.strokeRect(x+5,y+5,138,90);const t=S.text.trim();
   if(S.shape){c.save();c.clip(p);c.translate(x+74,y+(t?42:50));c.fillStyle=S.shcolor;c.fill(shapePath(S.shape,36));c.restore()}
   inBox(c,x+10,y+8,128,t?66:84);if(t)putText(c,t,x+74,y+84,12,128,S.tcolor);cutLine(c,p)})}},
 {id:'doll',name:'세우는 종이 인형',d:'높이 11cm, 두 개',col:1,say:()=>'파란 선을 접고, 앞뒤를 붙인 다음 발판을 벌려 세워요.',draw(c){[20,110].forEach(x=>{const w=80,y=18.5,p=P(p=>p.rect(x,y,w,260));tile(c,x,y+20,w,220,0,S.pcolor);
   const f=(cx,cy)=>{c.save();c.translate(cx,cy);if(S.shape){c.save();c.beginPath();c.rect(-40,-55,80,110);c.clip();c.fillStyle=S.shcolor;c.fill(shapePath(S.shape,35));c.restore()}inBox(c,-36,-51,72,S.text.trim()?88:103);if(S.text.trim())putText(c,S.text.trim(),0,46,8,72,S.tcolor);c.restore()};
   f(x+40,y+185);c.save();c.translate(x+40,y+75);c.rotate(Math.PI);f(0,0);c.restore();
   small(c,'발판 (뒤로 접기)',x+40,y+10);small(c,'발판 (뒤로 접기)',x+40,y+250);foldLine(c,x,y+20,x+w);foldLine(c,x,y+130,x+w);foldLine(c,x,y+240,x+w);cutLine(c,p)})}},
];
SHEETS.forEach(t=>{const b=document.createElement('button');b.type='button';b.className='tcard';b.dataset.id=t.id;b.innerHTML='<b>'+t.name+'</b><span>'+t.d+'</span>';b.addEventListener('click',()=>{S.ptype=t.id;paint();if(!chr)toast('1번에서 캐릭터를 먼저 가져와요')});$('ptypes').appendChild(b)});
chips($('psize'),SIZES,(v,i)=>S.psize=i);
$('pnames').addEventListener('input',()=>{S.pnames=$('pnames').value;paint()});
function drawSheet(cv){const c=cv.getContext('2d');c.save();c.fillStyle='#fff';c.fillRect(0,0,cv.width,cv.height);const t=SHEETS.find(t=>t.id===S.ptype);
  if(chr&&t){c.scale(cv.width/210,cv.height/297);c.imageSmoothingQuality='high';t.draw(c)}
  else{c.fillStyle='#8A7B70';c.font='400 34px "Song Myung",serif';c.textAlign='center';c.fillText(chr?'만들 도안을 골라요.':'캐릭터를 가져오면 도안이 나와요.',cv.width/2,cv.height/2)}c.restore()}
const bigSheet=()=>{const c=mk(2480,3508);drawSheet(c);return c}; // 300dpi
$('doPrint').addEventListener('click',async()=>{const b=await blobOf(bigSheet()),i=$('printImg'),u=URL.createObjectURL(b);i.src=u;await i.decode();window.print();setTimeout(()=>URL.revokeObjectURL(u),60000)});
$('savePrint').addEventListener('click',()=>down(bigSheet(),'인쇄도안_'+SHEETS.find(t=>t.id===S.ptype).name));

/* ===== 굿즈 가게 ===== */
const prod=id=>S.prod[id]||(S.prod[id]={n:'',p:'',w:'',g:''});
const pname=id=>prod(id).n.trim()||((S.cname.trim()?S.cname.trim()+' ':'')+goodOf(id).name);
const sname=()=>S.sname.trim()||(S.cname.trim()?S.cname.trim()+'네 굿즈 가게':'우리 반 굿즈 가게');
function awning(c,w,h){const n=Math.round(w/200)*2+1,k=w/n,col=['#2F5C9E','#FFFBF2','#B8342A','#FFFBF2','#D9961C','#FFFBF2','#2E7D6B','#FFFBF2'];for(let i=0;i<n;i++){c.fillStyle=col[i%8];c.fill(P(p=>{p.rect(i*k,0,k+.5,h);p.moveTo(i*k+k,h);p.arc(i*k+k/2,h,k/2,0,Math.PI)}))}const g=c.createLinearGradient(0,0,0,h+k/2);g.addColorStop(0,'rgba(43,35,32,.18)');g.addColorStop(.4,'rgba(43,35,32,0)');c.fillStyle=g;c.fillRect(0,0,w,h)}
function fit(c,t,x,y,px,max,fam,color){c.font='400 '+px+'px '+fam;const w=c.measureText(t).width;if(w>max)c.font='400 '+px*max/w+'px '+fam;c.fillStyle=color;c.textBaseline='middle';c.fillText(t,x,y)}
const SONG='"Song Myung",serif',JUA='Jua,"Noto Sans KR",sans-serif';
function para(c,t,x,y,max,lh,lines){let l='',n=0;const out=[];const words=t.replace(/\s+/g,' ').trim().split(' ');
  for(const w of words){let q=l?l+' '+w:w;if(c.measureText(q).width<=max){l=q;continue}if(l)out.push(l);l='';for(const ch of w){if(c.measureText(l+ch).width>max){out.push(l);l=ch}else l+=ch}}
  if(l)out.push(l);out.slice(0,lines).forEach(s=>c.fillText(s,x,y+lh*n++));return n}
function drawShop(cv){const c=cv.getContext('2d'),shelf=S.smode==='shelf',list=S.cart;const rows=Math.max(1,Math.ceil(list.length/4)),W=shelf?1600:1000,H=shelf?300+rows*470:1300;cv.width=W;cv.height=H;
  c.fillStyle='#FFFBF2';c.fillRect(0,0,W,H);awning(c,W,80);c.textAlign='center';
  if(!list.length||!chr){c.font='400 34px '+SONG;c.fillStyle='#8A7B70';c.fillText('굿즈를 꾸미고 가게에 담아요.',W/2,H/2);return}
  fit(c,sname(),W/2,shelf?205:195,shelf?74:60,W-160,SONG,INK);
  if(shelf){const per=Math.min(4,list.length),k=W/ (per<3?3:per);list.forEach((id,i)=>{const r=Math.floor(i/4),inrow=Math.min(4,list.length-r*4),x=W/2+((i%4)-(inrow-1)/2)*k,y=270+r*470;
      if(i%4===0){c.fillStyle='#A9754A';c.fillRect(60,y+318,W-120,24);c.fillStyle='rgba(43,35,32,.2)';c.fillRect(60,y+336,W-120,6)}
      const o=mk(330,330);drawGood(o,id);c.drawImage(o,x-165,y);c.textAlign='center';fit(c,pname(id),x,y+376,32,k-40,JUA,INK);fit(c,prod(id).p.trim(),x,y+420,28,k-40,JUA,'#B8342A')});return}
  const id=S.cur,d=prod(id);c.fillStyle='#F6E7C8';c.fill(rr(110,250,780,560,36));const o=mk(540,540);drawGood(o,id);c.drawImage(o,230,258);
  fit(c,pname(id),500,878,64,860,SONG,INK);
  if(d.p.trim()){c.font='400 42px '+JUA;const w=Math.min(700,c.measureText(d.p.trim()).width)+80;c.fillStyle='#B8342A';c.fill(rr(500-w/2,928,w,72,36));fit(c,d.p.trim(),500,966,42,700,JUA,'#FFF6EC')}
  let y=1060;c.textAlign='left';[['누구에게',d.w,1],['자랑거리',d.g,3]].forEach(([h,t,l])=>{if(!t.trim())return;c.font='700 27px "Noto Sans KR",sans-serif';c.fillStyle='#2F5C9E';c.textBaseline='middle';c.fillText(h,90,y);c.font='500 32px "Noto Sans KR",sans-serif';c.fillStyle=INK;y+=para(c,t,225,y,690,46,l)*46+16})}
$('cart').addEventListener('click',()=>{const id=S.good;if(S.cart.includes(id)){S.cur=id;paint();$('shop').scrollIntoView();return}S.cart.push(id);S.cur=id;paint();toast(goodOf(id).name+' 굿즈를 가게에 담았어요')});
$('sname').addEventListener('input',()=>{S.sname=$('sname').value;paint()});
[['pn','n'],['pp','p'],['pw','w'],['pg','g']].forEach(([el,k])=>$(el).addEventListener('input',()=>{prod(S.cur)[k]=$(el).value;paint()}));
$('smode').addEventListener('click',e=>{const b=e.target.closest('button');if(b){S.smode=b.dataset.v;paint()}});
let cartKey='';
function paintCart(){const el=$('cartl'),k=S.cart.join();if(k!==cartKey||!el.children.length){cartKey=k;el.innerHTML=S.cart.length?'':'<p class="empty">굿즈를 꾸민 다음 \'우리 가게에 담기\'를 눌러요.</p>';
    S.cart.forEach(id=>{const n=document.createElement('div');n.className='it';n.dataset.id=id;n.innerHTML='<button type="button"><canvas width="200" height="200"></canvas>'+goodOf(id).name+'</button><button type="button" class="x" aria-label="'+goodOf(id).name+' 빼기">×</button>';
      n.children[0].addEventListener('click',()=>{S.cur=id;S.smode='card';paint()});n.children[1].addEventListener('click',()=>{S.cart=S.cart.filter(x=>x!==id);if(S.cur===id)S.cur=S.cart[0]||null;paint()});el.appendChild(n)})}
  el.querySelectorAll('.it').forEach(n=>{n.classList.toggle('on',n.dataset.id===S.cur);redraw(n.querySelector('canvas'),n.dataset.id)});
  $('pform').hidden=!S.cur;if(S.cur){const d=prod(S.cur);[['pn','n'],['pp','p'],['pw','w'],['pg','g']].forEach(([e,k])=>{if($(e).value!==d[k])$(e).value=d[k]});$('pn').placeholder='예: '+(S.cname.trim()||'은행이')+' '+goodOf(S.cur).name}}
const shopText=()=>{const L=id=>{const d=prod(id);return [pname(id)+(d.p.trim()?' ('+d.p.trim()+')':''),d.w.trim()&&'누구에게: '+d.w.trim(),d.g.trim()&&'자랑거리: '+d.g.trim()].filter(Boolean).join('\n')};return '['+sname()+']\n\n'+(S.smode==='shelf'?S.cart.map(L).join('\n\n'):L(S.cur))};
$('copyS').addEventListener('click',()=>{const t=shopText();(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).catch(()=>{const a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();document.execCommand('copy');a.remove()}).then(()=>toast('소개 글을 복사했어요'))});
$('saveS').addEventListener('click',()=>down($('scard'),S.smode==='shelf'?sname():pname(S.cur)));

/* ===== 저장 ===== */
const blobOf=c=>new Promise(r=>c.toBlob(r,'image/png'));
async function down(c,name){const u=URL.createObjectURL(await blobOf(c)),a=document.createElement('a');a.href=u;a.download=name.replace(/[\\/:*?"<>|]/g,' ')+'.png';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),9000);toast('그림을 저장했어요')}
$('saveG').addEventListener('click',()=>{const c=mk(1400,1400),x=c.getContext('2d'),o=mk(1400,1400);x.fillStyle='#FBF5E8';x.fillRect(0,0,1400,1400);drawGood(o,S.good);x.drawImage(o,0,0);down(c,pname(S.good))});
const DB={open:()=>new Promise((ok,no)=>{const r=indexedDB.open('mk-designer-goods',1);r.onupgradeneeded=()=>r.result.createObjectStore('img');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}),
  async run(mode,f){const d=await this.open();return new Promise((ok,no)=>{const t=d.transaction('img',mode),q=f(t.objectStore('img'));t.oncomplete=()=>{d.close();ok(q&&q.result)};t.onerror=()=>{d.close();no(t.error)}})}};
let imgT;function saveImg(){clearTimeout(imgT);imgT=setTimeout(async()=>{try{if(!cut){await DB.run('readwrite',s=>s.clear());return}const a=await blobOf(src),b=await blobOf(cut);await DB.run('readwrite',s=>s.put([a,b],'char'))}catch(e){}},500)}
let stT;function saveState(){clearTimeout(stT);stT=setTimeout(()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}},300)}
let arm=0;$('reset').addEventListener('click',()=>{if(Date.now()-arm>3000){arm=Date.now();toast('한 번 더 누르면 모두 지우고 새로 시작해요');return}arm=0;S=FRESH();src=cut=null;undo.length=0;setTool(null);fill();changed();scrollTo(0,0)});

/* ===== 다시 그리기 ===== */
const redraw=(cv,id)=>{cv.getContext('2d').clearRect(0,0,cv.width,cv.height);return drawGood(cv,id)};
const press=(el,v)=>[...el.children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===String(v)));
function fill(){['cname','sname','pnames'].forEach(k=>$(k).value=S[k]);$('gtext').value=S.text}
let raf=0,slow;function paint(){if(!raf)raf=requestAnimationFrame(()=>{raf=0;now()})}
function now(){const g=S.good,d=g?des(g):null,ok=!!(chr&&g);
  const v=$('view');v.getContext('2d').clearRect(0,0,1000,1000);hits=ok?drawGood(v,g):{};v.classList.toggle('idle',!ok);$('viewSay').hidden=ok;$('viewSay').textContent=chr?'2번에서 굿즈를 골라요.':'1번에서 캐릭터를 가져오면 여기에 굿즈가 나와요.';
  $('cart').disabled=$('saveG').disabled=!ok;$('cart').textContent=g&&S.cart.includes(g)?'가게에서 소개 쓰기':'우리 가게에 담기';
  $('gpick').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.id===g));
  ['gcol','shcol','tcol','pcol'].forEach(k=>$(k)._p());press($('cmode'),d?d.mode:'');press($('shape'),S.shape);press($('fonts'),FONTS[S.font][1]);press($('smode'),S.smode);press($('psize'),SIZES[S.psize][1]);
  $('cflip').setAttribute('aria-pressed',!!(d&&d.flip));$('cline').setAttribute('aria-pressed',S.line);$('shcol').hidden=!S.shape;$('textOpt').hidden=!S.text.trim();
  const D=d||DEF(GOODS[0]);$('cs').value=D.s;$('cr').value=D.r;$('ts').value=D.ts;
  const t=SHEETS.find(t=>t.id===S.ptype);[...$('ptypes').children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.id===S.ptype));
  $('psizeBox').hidden=!(t&&t.size);$('pcolBox').hidden=!(t&&t.col);$('pnameBox').hidden=!(t&&t.nm);$('psay').textContent=t?t.say(SIZES[S.psize][1]):'';$('doPrint').disabled=$('savePrint').disabled=!(t&&chr);
  $('saveS').disabled=$('copyS').disabled=!(S.cart.length&&chr);
  [['bring',chr],['make',null]].forEach(([id,on])=>{if(on!==null)$(id).querySelector('.step').classList.toggle('done',!!on)});document.querySelector('.s2').classList.toggle('done',!!g);
  clearTimeout(slow);slow=setTimeout(()=>{$('gpick').querySelectorAll('button').forEach(b=>redraw(b.firstChild,b.dataset.id));drawSheet($('sheet'));paintCart();drawShop($('scard'))},90);saveState()}

/* ===== 시작 ===== */
$('roomSlot').innerHTML=window.MakerRoom.student;$('teachSlot').innerHTML=window.MakerRoom.teacher;
function cleanUrl(u){u=(u||'').trim();if(!u)return '';if(!/^https?:\/\//i.test(u))u='https://'+u;try{const x=new URL(u);return /\./.test(x.hostname)?x.href:''}catch(e){return ''}}
try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&typeof s==='object'){S=Object.assign(FRESH(),s);if(!goodOf(S.good))S.good=null;S.cart=S.cart.filter(goodOf);if(!S.cart.includes(S.cur))S.cur=S.cart[0]||null;if(!FONTS[S.font])S.font=0}}catch(e){}
fill();showCut();paint();
window.MakerRoom.init({$,esc,toast,cleanUrl});
const toCv=async b=>{const i=await createImageBitmap(b),c=mk(i.width,i.height);c.getContext('2d').drawImage(i,0,0);return c};
DB.run('readonly',s=>s.get('char')).then(async v=>{if(v&&!src){const a=await toCv(v[0]),b=await toCv(v[1]);src=a;cut=b;chr=trim(cut);chrLine=chr?withLine(chr):null;showCut();paint()}}).catch(()=>{});
/* 글씨체는 쓰는 글자 묶음만 내려받아서, 글씨가 바뀔 때마다 확인해요 */
let fk='';function fonts(){const t=[S.text,S.pnames,S.sname,S.cname,JSON.stringify(S.prod),'우리 반 굿즈 가게네',GOODS.map(g=>g.name).join('')].join(' ');const k=S.font+t;if(k===fk)return;fk=k;
  Promise.all(FONTS.map(f=>document.fonts.load((f[1]==='Gaegu'?'700':'400')+' 40px "'+f[1]+'"',t)).concat(['500','700'].map(w=>document.fonts.load(w+' 32px "Noto Sans KR"',t+'누구에게 자랑거리')))).then(paint).catch(()=>{})}
fonts();setInterval(fonts,700);
})();
