/* 조립해서 만들기
   고른 것(S) → 동작 7장 → 배경이 투명한 PNG. 바둑판·하늘은 화면에만 깔고 저장 그림에는 그리지 않아요. */
(function(){
const R=RIG,mk=CUT.mk,{$,toast,png,blit,fname,down,zip,bytes}=KIT;
const KEY='mk-gamechar-v1';
const FRESH=()=>({kind:'human',body:'#FFE0C7',eyes:0,mouth:0,cheek:1,hair:2,hairC:'#5B3A29',cloth:3,clothC:'#3F8FE0',hat:0,hatC:'#E8473F',item:1,itemC:'#3F8FE0',back:1,backC:'#E8473F'});
let S=FRESH(),O={name:'',size:480,rim:false,flip:false},move='stand',tab='kind';
const listLen={eyes:R.EYES.length,mouth:R.MOUTHS.length,hair:R.HAIRS.length,cloth:R.OUTFITS.length,hat:R.HATS.length,item:R.ITEMS.length,back:R.BACKS.length};
try{const j=JSON.parse(localStorage.getItem(KEY));if(j){Object.assign(S,j.S);Object.assign(O,j.O)}}catch(e){}
if(!R.kindOf(S.kind))S.kind='human';
for(const k in listLen)if(!(S[k]>=0&&S[k]<listLen[k]))S[k]=0;
['body','hairC','clothC','hatC','itemC','backC'].forEach(k=>{if(!/^#[0-9a-f]{6}$/i.test(S[k]))S[k]=FRESH()[k]});
if(![240,480,960].includes(O.size))O.size=480;
let sv;const keep=()=>{clearTimeout(sv);sv=setTimeout(()=>{try{localStorage.setItem(KEY,JSON.stringify({S,O}))}catch(e){}},250)};
const past=[];const set=o=>{past.push({...S});if(past.length>60)past.shift();Object.assign(S,o);refresh()};

/* ===== 동작 그림 ===== */
const paintMove=(c,id)=>R.draw(c,S,id);
const PADX=130,RIM=9; // 넘치는 소품까지 담는 여유, 흰 테두리 두께(640 기준)
function raw(id,k,[x,y,w,h]){const cv=mk(w*k,h*k),c=cv.getContext('2d');c.imageSmoothingQuality='high';
  if(O.flip){c.translate(cv.width,0);c.scale(-1,1)}
  c.scale(k,k);c.translate(-x,-y);paintMove(c,id);
  if(!O.rim)return cv;
  return KIT.rim(cv,RIM*k)}
/* 7장 모두 같은 크기로 잘라야 모양을 바꿀 때 캐릭터가 튀지 않아요 */
let area=null;
function measure(){const k=.4,full=[-PADX,-PADX,R.W+PADX*2,R.H+PADX*2];let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;const f=O.flip;O.flip=false;
  R.MOTIONS.forEach(m=>{const b=CUT.box(raw(m.id,k,full));if(!b)return;x0=Math.min(x0,b[0]);y0=Math.min(y0,b[1]);x1=Math.max(x1,b[0]+b[2]);y1=Math.max(y1,b[1]+b[3])});O.flip=f;
  if(x1<x0){area=null;return}const g=5;area=[x0/k-PADX-g,y0/k-PADX-g,(x1-x0)/k+g*2,(y1-y0)/k+g*2]}
const frame=(id,max)=>raw(id,max/Math.max(area[2],area[3]),area);

/* ===== 화면: 미리 보기 ===== */
const view=$('view'),vc=view.getContext('2d');let small={};
$('moves').innerHTML=R.MOTIONS.map(m=>'<button type="button" data-m="'+m.id+'"><canvas width="140" height="124"></canvas>'+m.name+'</button>').join('');
function showView(){if(playing)return;blit(view,area?frame(move,680):null,18)}
function refresh(noGrid){measure();const has=!!area;small={};
  R.MOTIONS.forEach(m=>{if(has)small[m.id]=frame(m.id,300)});
  $('moves').querySelectorAll('button').forEach(b=>{blit(b.firstChild,small[b.dataset.m]);b.setAttribute('aria-pressed',b.dataset.m===move);b.disabled=!has});
  ['saveOne','saveAll','makeGame','playBtn'].forEach(i=>$(i).disabled=!has);if(!has&&playing)stopPlay();
  $('saveOne').textContent="'"+R.MOTIONS.find(m=>m.id===move).name+"' 저장";
  $('undo').disabled=!past.length;$('rim').setAttribute('aria-pressed',O.rim);$('flip').setAttribute('aria-pressed',O.flip);
  $('size').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.v===O.size));
  showView();if(noGrid!==true)paintTab();keep()}
$('moves').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(playing)stopPlay();move=b.dataset.m;refresh(true)});
$('bgs').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;$('stage').dataset.bg=b.dataset.bg;$('bgs').querySelectorAll('button').forEach(q=>q.setAttribute('aria-pressed',q===b))});
$('rim').addEventListener('click',()=>{O.rim=!O.rim;refresh(true)});
$('flip').addEventListener('click',()=>{O.flip=!O.flip;refresh(true)});
$('size').addEventListener('click',e=>{const b=e.target.closest('button');if(b){O.size=+b.dataset.v;refresh(true)}});
$('name').value=O.name;$('name').addEventListener('input',e=>{O.name=e.target.value;keep()});

/* ===== 꾸미기 ===== */
const NAMES=a=>a.map(x=>Array.isArray(x)?x[0]:x.name);
const FULL=[60,-10,520,620],FACE=[170,110,300,250],TOPS=[120,-10,400,370],ITEMV=[-110,-200,220,290];
const TABS=[
 {id:'kind',name:'종류',color:['색깔','body',()=>R.kindOf(S.kind).cols]},
 {id:'face',name:'표정',groups:[['눈','eyes',R.EYES,FACE],['입','mouth',R.MOUTHS,FACE]]},
 {id:'hair',name:'머리',when:()=>R.kindOf(S.kind).hair,color:['머리 색','hairC',()=>R.HAIRC],groups:[[null,'hair',R.HAIRS,[90,50,460,450]]]},
 {id:'cloth',name:'옷',when:()=>R.kindOf(S.kind).cloth,color:['옷 색','clothC',()=>R.CLOTHC],groups:[[null,'cloth',R.OUTFITS,[150,310,340,275]]]},
 {id:'hat',name:'모자',color:['모자 색','hatC',()=>R.CLOTHC],groups:[[null,'hat',R.HATS,TOPS]]},
 {id:'item',name:'손에 든 것',color:['색깔','itemC',()=>R.CLOTHC],groups:[[null,'item',R.ITEMS,[150,110,440,475]]]},
 {id:'back',name:'등',color:['색깔','backC',()=>R.CLOTHC],groups:[[null,'back',R.BACKS,[60,90,520,490]]]},
];
/* 색을 고를 수 있는 것만 색 줄을 보여요 */
const TINT={hat:[1,3,4,7,8,9,10,11],item:[3,4],back:[1,3,4,6]};
const isBlob=()=>!!R.kindOf(S.kind).blob;
const swap=k=>{const n=R.kindOf(k),o={kind:k};if(!n.cols.includes(S.body))o.body=n.cols[0];return o};
function thumb(cv,st,[x,y,w,h],dy){const c=cv.getContext('2d'),k=Math.min(cv.width/w,cv.height/h);c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cv.width,cv.height);
  c.translate((cv.width-w*k)/2,(cv.height-h*k)/2);c.scale(k,k);c.translate(-x,-y-dy);R.draw(c,st,'stand')}
let shown='';
function paintTab(){const T=TABS.filter(t=>!t.when||t.when());if(!T.some(t=>t.id===tab))tab='kind';const t=T.find(q=>q.id===tab);
  const sig=T.map(q=>q.id).join()+tab;
  if(sig!==shown){shown=sig;
    $('tabs').innerHTML=T.map(q=>'<button type="button" role="tab" data-tab="'+q.id+'" aria-selected="'+(q.id===tab)+'">'+q.name+'</button>').join('');
    const cell=(key,v,n)=>'<button type="button" data-key="'+key+'" data-v="'+v+'"><canvas width="236" height="208"></canvas>'+n+'</button>';
    $('grid').innerHTML=tab==='kind'?R.KINDS.map(k=>cell('kind',k.id,k.name)).join(''):t.groups.map(([h,key,list])=>(h?'<h3>'+h+'</h3>':'')+NAMES(list).map((n,i)=>cell(key,i,n)).join('')).join('')}
  $('grid').querySelectorAll('button').forEach(b=>{const key=b.dataset.key,v=b.dataset.v;let st,box,dy=0;
    if(key==='kind'){st={...S,...swap(v),hat:0,item:0,back:0,cloth:0};box=FULL}
    else{const g=t.groups.find(q=>q[1]===key);st={...S,[key]:+v};box=g[3];if(tab!=='item')st.item=0;if(tab!=='back')st.back=0;if(tab==='face')st.hat=0;if(isBlob()&&(tab==='face'||tab==='hat'))dy=S.kind==='ghost'?70:140;if(isBlob()&&(tab==='item'))box=[250,190,420,420]}
    thumb(b.firstChild,st,box,dy);b.setAttribute('aria-pressed',String(S[key])===v)});
  const col=$('cols');let C=t.color;if(C&&TINT[tab]&&!TINT[tab].includes(S[tab]))C=null;
  col.hidden=tab==='face'?false:!C;
  if(tab==='face')col.innerHTML='<b>볼</b><button type="button" class="tog" data-cheek="1" aria-pressed="'+!!S.cheek+'">발그레한 볼</button>';
  else if(C){const [n,key,cs]=C,list=cs();col.innerHTML='<b>'+n+'</b>'+list.map((h,i)=>'<button type="button" data-ck="'+key+'" data-c="'+h+'" style="background:'+h+'" aria-label="'+n+' '+(i+1)+'" aria-pressed="'+(S[key]===h)+'"></button>').join('')+'<label>직접 고르기<input type="color" data-ck="'+key+'" value="'+S[key]+'"></label>'}}
$('tabs').addEventListener('click',e=>{const b=e.target.closest('button');if(b){tab=b.dataset.tab;paintTab();$('tabs').querySelector('[aria-selected=true]').focus({preventScroll:true})}});
$('grid').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.key;set(k==='kind'?swap(b.dataset.v):{[k]:+b.dataset.v})});
$('cols').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.cheek)set({cheek:S.cheek?0:1});else set({[b.dataset.ck]:b.dataset.c})});
$('cols').addEventListener('change',e=>{if(e.target.type==='color')set({[e.target.dataset.ck]:e.target.value})});
$('undo').addEventListener('click',()=>{const p=past.pop();if(p){S=p;refresh()}});
$('reset').addEventListener('click',()=>set(FRESH()));
const any=a=>a[Math.floor(Math.random()*a.length)],idx=n=>Math.floor(Math.random()*n);
$('dice').addEventListener('click',()=>{const k=any(R.KINDS);set({kind:k.id,body:any(k.cols),eyes:idx(listLen.eyes),mouth:idx(listLen.mouth),cheek:idx(2),hair:1+idx(listLen.hair-1),hairC:any(R.HAIRC),cloth:1+idx(listLen.cloth-1),clothC:any(R.CLOTHC),hat:Math.random()<.45?0:1+idx(listLen.hat-1),hatC:any(R.CLOTHC),item:Math.random()<.25?0:1+idx(listLen.item-1),itemC:any(R.CLOTHC),back:Math.random()<.5?0:1+idx(listLen.back-1),backC:any(R.CLOTHC)})});

/* ===== 방법 바꾸기 ===== */
document.querySelector('.modes').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const ai=b.dataset.mode==='own';
  document.querySelectorAll('.modes button').forEach(q=>q.setAttribute('aria-selected',q===b));$('makeBoard').hidden=ai;$('ai').hidden=!ai;if(playing)stopPlay();if(ai)AI.show();else{AI.hide();refresh()}});

/* ===== 저장 ===== */
$('saveOne').addEventListener('click',async()=>{const m=R.MOTIONS.find(m=>m.id===move);down(await png(frame(move,O.size)),fname(O.name)+'_'+m.name+'.png');toast('배경이 투명한 PNG로 저장했어요')});
$('makeGame').addEventListener('click',()=>KIT.toGame(frame('stand',480),O.name,R.kindOf(S.kind).name+' 캐릭터'));
$('saveAll').addEventListener('click',async()=>{const b=$('saveAll');b.disabled=true;try{const f=[];for(const [i,m] of R.MOTIONS.entries())f.push([fname(O.name)+'_'+(i+1)+'_'+m.name+'.png',await bytes(frame(m.id,O.size))]);down(zip(f),fname(O.name)+'_동작7개.zip');toast('압축 파일로 저장했어요. 풀어서 올려요')}finally{b.disabled=false}});

/* ===== 움직여 보기 ===== */
let playing=false,raf=0,G=null;const held={};
const VW=960,VH=720,GY=560;
const TIP='화살표 키로 걷고, 스페이스로 점프, Z로 공격해요. 선인장은 조심!',TIP0=$('say').textContent;
function startPlay(){playing=true;G={x:200,y:0,vy:0,d:1,t:0,hurt:0,atk:0,win:0,n:0,coins:[[430,150],[600,20],[840,150]].map(([x,y])=>({x,y,on:1})),last:performance.now()};
  $('stage').classList.add('play');$('pad').hidden=false;$('playBtn').textContent='그만하기';$('playBtn').setAttribute('aria-pressed','true');$('say').textContent=TIP;raf=requestAnimationFrame(loop)}
function stopPlay(){playing=false;cancelAnimationFrame(raf);for(const k in held)held[k]=0;$('stage').classList.remove('play');$('pad').hidden=true;$('playBtn').textContent='움직여 보기';$('playBtn').setAttribute('aria-pressed','false');$('say').textContent=TIP0;showView()}
$('playBtn').addEventListener('click',()=>{playing?stopPlay():startPlay();$('playBtn').blur()});
const press=k=>{if(k==='jump'&&G.y===0&&!G.hurt)G.vy=1080;if(k==='attack'&&!G.hurt)G.atk=.34};
const KEYS={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'jump',' ':'jump',z:'attack',Z:'attack','ㅋ':'attack'};
addEventListener('keydown',e=>{if(!playing||/INPUT|TEXTAREA/.test(e.target.tagName))return;const k=KEYS[e.key]||(e.code==='KeyZ'?'attack':null);if(!k||e.ctrlKey||e.metaKey)return;e.preventDefault();if(!e.repeat)press(k);held[k]=1});
addEventListener('keyup',e=>{const k=KEYS[e.key]||(e.code==='KeyZ'?'attack':null);if(k){held[k]=0;if(playing&&e.key===' '&&!/INPUT|TEXTAREA/.test(e.target.tagName))e.preventDefault()}});
addEventListener('blur',()=>{for(const k in held)held[k]=0});
$('pad').querySelectorAll('button').forEach(b=>{const k=b.dataset.k;b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);if(!playing)return;press(k);held[k]=1});['pointerup','pointercancel','lostpointercapture'].forEach(n=>b.addEventListener(n,()=>held[k]=0));b.addEventListener('contextmenu',e=>e.preventDefault())});
function loop(now){if(!playing)return;const dt=Math.min(.04,(now-G.last)/1000);G.last=now;
  const dir=(held.right?1:0)-(held.left?1:0);
  if(!G.hurt&&!G.win){G.x+=dir*300*dt;if(dir){G.d=dir;G.t+=dt}else G.t=0}else if(G.hurt)G.x-=G.d*170*dt;
  G.x=Math.max(90,Math.min(VW-90,G.x));G.y+=G.vy*dt;G.vy-=2700*dt;if(G.y<=0){G.y=0;G.vy=0}
  ['hurt','atk','win'].forEach(k=>G[k]=Math.max(0,G[k]-dt));
  if(!G.hurt&&!G.win&&G.y<46&&Math.abs(G.x-600)<62){G.hurt=.6;G.d=G.x<600?1:-1;if(!dir&&G.y>0)G.vy=300}
  G.coins.forEach(q=>{if(q.on&&Math.abs(q.x-G.x)<70&&GY-G.y-300<q.y+410-0&&GY-G.y>q.y+250){q.on=0;G.n++;if(G.coins.every(z=>!z.on)){G.win=1.6;setTimeout(()=>G&&G.coins.forEach(z=>z.on=1),1600)}}});
  const c=vc;c.clearRect(0,0,VW,VH);
  c.fillStyle='#BFE9FF';c.fillRect(0,0,VW,VH);c.fillStyle='#fff';[[180,190,46],[236,176,60],[300,194,44],[660,130,40],[712,116,54],[768,134,38]].forEach(([x,y,r])=>{c.beginPath();c.arc(x,y,r,0,7);c.fill()});
  c.fillStyle='#A7DDB0';c.beginPath();c.ellipse(230,600,330,140,0,0,7);c.ellipse(780,610,360,170,0,0,7);c.fill();
  c.fillStyle='#C98B4B';c.fillRect(0,GY,VW,VH);c.fillStyle='#6CC46A';c.fillRect(0,GY,VW,34);c.fillStyle='#2A2438';c.fillRect(0,GY-3,VW,6);
  // 선인장
  c.lineCap='round';c.lineJoin='round';[[30,'#2A2438'],[18,'#3FA66B']].forEach(([w,col])=>{c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(600,GY-6);c.lineTo(600,GY-74);c.moveTo(600,GY-30);c.lineTo(628,GY-30);c.lineTo(628,GY-54);c.stroke()});
  G.coins.forEach(q=>{if(!q.on)return;const s=Math.abs(Math.cos(now/420+q.x)),y=q.y+250;c.beginPath();c.ellipse(q.x,y,24*Math.max(.2,s),24,0,0,7);c.fillStyle='#FFC83D';c.fill();c.lineWidth=5;c.strokeStyle='#2A2438';c.stroke()});
  const id=G.hurt?'hurt':G.win?'win':G.atk?'attack':G.y>0?'jump':dir?(Math.floor(G.t*7)%2?'walk1':'walk2'):'stand',im=small[id];
  if(im){const u=im.width/area[2],k=270/480/u; // 640 그림판 기준으로 늘 같은 키
    const foot=(R.FOOT-area[1])*u*k,mid=(320-area[0])*u*k,w=im.width*k,face=G.d*(O.flip?-1:1);
    c.save();c.translate(G.x,GY-G.y);c.scale(face,1);c.drawImage(im,O.flip?-(w-mid):-mid,-foot,w,im.height*k);c.restore()}
  c.font='400 34px Jua,sans-serif';c.fillStyle='#2A2438';c.textAlign='left';c.fillText(G.win?'동전을 다 모았어요!':'동전 '+G.coins.filter(z=>!z.on).length+' / 3',26,50);
  raf=requestAnimationFrame(loop)}

/* ===== 올리는 방법 ===== */
$('howTabs').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;$('howTabs').querySelectorAll('button').forEach(q=>q.setAttribute('aria-pressed',q===b));document.querySelectorAll('[data-how]').forEach(o=>o.hidden=o.dataset.how!==b.dataset.v)});
refresh();
})();
