/* 화면 흐름: 첫 화면 → 문제(play) / 마을 만들기(make). 지도와 규칙은 maps.js */
const $=id=>document.getElementById(id),wait=ms=>new Promise(r=>setTimeout(r,ms));
const NAME={F:'앞으로',L:'왼쪽 돌기',R:'오른쪽 돌기',F2:'앞으로 2번',F3:'앞으로 3번',F4:'앞으로 4번',RP:'반복',IF:'만약 ~라면',ST:'징검돌'};
const turnSvg='<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M30 34V20a8 8 0 0 0-8-8H12" fill="none" stroke="#fff" stroke-width="6.5" stroke-linecap="round"/><path d="M15 3 4 12l11 9z" fill="#fff" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg>';
const ICON={F:'<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 35V14" stroke="#fff" stroke-width="7.5" stroke-linecap="round"/><path d="M20 4 32 19H8z" fill="#fff" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg>',ST:'<svg viewBox="0 0 40 40" aria-hidden="true"><g fill="#fff"><ellipse cx="11" cy="28" rx="8.5" ry="6"/><ellipse cx="21" cy="15" rx="7.5" ry="5.2"/><ellipse cx="31" cy="27" rx="7.5" ry="5.2"/></g></svg>',RP:'<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M33 20a13 13 0 1 1-4-9.4" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path d="M34 2v13H21z" fill="#fff" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg>',IF:'<img src="assets/puddle.webp" alt="물웅덩이">',L:turnSvg,R:turnSvg.replace('<svg','<svg style="transform:scaleX(-1)"')};
const face=c=>(ICON[c]||ICON[c[0]])+(c[0]==='F'&&c[1]?`<em>${c[1]}</em>`:'');
const KEY='mkjTteokDelivery';let save={done:{},seen:{},town:''};
try{save=Object.assign(save,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){}
const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(save))}catch(e){}};

/* ---------- 마을 판 ---------- */
class Board{
 constructor(box,m,{grid=false,pad=.35}={}){
  this.box=box;this.m=m;this.grid=grid;this.pad=pad;box.querySelector('.board')?.remove();
  this.el=document.createElement('div');this.el.className='board';box.appendChild(this.el);this.fit();this.draw()}
 fit(){const w=this.m.rows[0].length,h=this.m.rows.length,b=this.box;
  this.c=Math.max(14,Math.floor(Math.min(b.clientWidth/(w+this.pad),b.clientHeight/(h+this.pad+.2),170)));
  this.el.style.cssText=`--c:${this.c}px;--w:${w};--h:${h}`;if(this.who)this.put(true)}
 draw(){const m=this.m,w=m.rows[0].length,h=m.rows.length;let p='',pads='',tuft='',its='';
  const open=c=>c!==undefined&&c!=='.';
  m.rows.forEach((r,y)=>[...r].forEach((c,x)=>{
   if(open(c)){const n=open(at(m,x,y-1)),e=open(at(m,x+1,y)),s=open(at(m,x,y+1)),o=open(at(m,x-1,y)),q=.26;
    const a=n||o?0:q,b=n||e?0:q,d=s||e?0:q,f=s||o?0:q;
    p+=`M${x+a} ${y}H${x+1-b}${b?`Q${x+1} ${y} ${x+1} ${y+b}`:''}V${y+1-d}${d?`Q${x+1} ${y+1} ${x+1-d} ${y+1}`:''}H${x+f}${f?`Q${x} ${y+1} ${x} ${y+1-f}`:''}V${y+a}${a?`Q${x} ${y} ${x+a} ${y}`:''}Z`;
    pads+=`<rect x="${x+.07}" y="${y+.07}" width=".86" height=".86" rx=".16"/>`}
   else{const k=(x*7+y*5+w)%6;if(k===2&&!this.grid)its+=`<div class="it t" style="left:calc(var(--c)*${x});top:calc(var(--c)*${y});z-index:${y*2+1}"><img src="../assets/icons/hanok/bamboo.webp" alt=""></div>`;
    else tuft+=`<path d="M${x+.36} ${y+.62}l-.07-.13M${x+.42} ${y+.62}v-.18M${x+.48} ${y+.62}l.07-.13"/>`}
   const img={H:['house','배달할 집'],o:['tk-rice','인절미'],w:['puddle','물웅덩이'],'?':['puddle','비 오면 물웅덩이'],j:['jar','항아리']}[c];
   if(img)its+=`<div class="it ${c==='?'?'w q':c}" data-p="${x},${y}" style="left:calc(var(--c)*${x});top:calc(var(--c)*${y});z-index:${y*2+1}"><img src="assets/${img[0]}.webp" alt="${img[1]}">${c==='?'?'<b>?</b>':''}</div>`}));
  let g='';if(this.grid){for(let x=0;x<=w;x++)g+=`M${x} 0V${h}`;for(let y=0;y<=h;y++)g+=`M0 ${y}H${w}`;g=`<path class="gridl" d="${g}"/>`}
  this.el.innerHTML=`<svg class="land" viewBox="0 0 ${w} ${h}" aria-hidden="true"><g stroke="#6BA048" stroke-width=".045" stroke-linecap="round" fill="none">${tuft}</g><path d="${p}" fill="#DDB877" transform="translate(0 .07)"/><path d="${p}" fill="#EFD59B"/><g fill="#F8E7BF">${pads}</g>${g}</svg>${its}<div class="who"><img alt="마우스도령"><div class="aim"><i></i></div></div>`;
  this.who=this.el.querySelector('.who');this.pic=this.who.querySelector('img');this.aim=this.who.querySelector('.aim');this.reset()}
 reset(){const s=find(this.m,'S')[0];this.x=s?s[0]:0;this.y=s?s[1]:0;this.d=this.m.dir;this.rot=this.d*90;this.got=0;this.stones=new Set();this.weather();this.el.querySelectorAll('.stone').forEach(e=>e.remove());this.who.hidden=!s;
  this.el.querySelectorAll('.got').forEach(e=>e.classList.remove('got'));this.look();this.put(true)}
 weather(d=null){this.day=d;this.el.classList.toggle('sun',d==='sun');this.el.classList.toggle('rain',d==='rain')}
 /* 오늘 날씨와 징검돌까지 따진 칸 */
 cell(x,y){const c=at(this.m,x,y);if(this.stones.has(x+','+y))return'#';return c==='?'?(this.day==='rain'?'w':'#'):c}
 ahead(){return this.cell(this.x+DX[this.d],this.y+DY[this.d])}
 stone(){if(this.ahead()!=='w')return{bad:'앞에 물웅덩이가 없어요.'};const x=this.x+DX[this.d],y=this.y+DY[this.d];this.stones.add(x+','+y);
  const e=document.createElement('div');e.className='it stone';e.style.cssText=`left:calc(var(--c)*${x});top:calc(var(--c)*${y});z-index:${y*2+1}`;
  e.innerHTML='<svg viewBox="0 0 100 100" aria-hidden="true"><g stroke="#5D5A55" stroke-width="4"><ellipse cx="29" cy="53" rx="17" ry="11" fill="#C9C4BA"/><ellipse cx="68" cy="45" rx="17" ry="11" fill="#D8D3C9"/><ellipse cx="54" cy="70" rx="17" ry="11" fill="#BDB8AE"/></g></svg>';this.el.appendChild(e);return{}}
 put(now,ox=0,oy=0,t){this.who.style.setProperty('--t',now?'0s':(t||.45)+'s');this.who.style.transform=`translate(${(this.x+ox)*this.c}px,${(this.y+oy)*this.c}px)`;this.who.style.zIndex=Math.ceil(this.y+oy)*2+2}
 look(mood){const w=this.who;w.classList.toggle('face',!!mood);w.classList.toggle('flip',!mood&&this.d===3);this.pic.src=`assets/${mood||['back','side','front','side'][this.d]}.webp`;this.aim.style.transform=`rotate(${this.rot}deg)`}
 turn(c){const k=c==='L'?-1:1;this.d=(this.d+k+4)%4;this.rot+=k*90;this.look()}
 async step(live){const nx=this.x+DX[this.d],ny=this.y+DY[this.d],c=this.cell(nx,ny);
  if(!walk(c)){this.put(false,DX[this.d]*.28,DY[this.d]*.28,.18);await wait(200);if(!live())return;this.put(false,0,0,.18);await wait(200);
   return{bad:c===undefined?'마을 끝이에요.':{w:'물웅덩이가 있어요.',j:'항아리가 막고 있어요.'}[c]||'길이 없어요.'}}
  this.who.classList.add('hop');this.x=nx;this.y=ny;this.put();await wait(470);if(!live())return;this.who.classList.remove('hop');
  if(c==='o'){const e=this.el.querySelector(`.it.o[data-p="${nx},${ny}"]`);if(!e.classList.contains('got')){e.classList.add('got');this.got++}}
  return{home:c==='H'}}
}

/* ---------- 화면 바꾸기 ---------- */
let run=0,cur=null,board=null,mkBoard=null,demoId=0;
function view(v){run++;demoId++;['home','play','make'].forEach(i=>$(i).hidden=i!==v);['intro','win','share'].forEach(i=>$(i).hidden=true);$('back').hidden=v==='home';window.scrollTo(0,0)}
const purse=()=>$('purse').textContent=Object.keys(save.done).length;
let thumbs=[];
function home(){view('home');cur=null;$('title').textContent='마우스도령의 떡 배달';purse();
 $('map').innerHTML=[...STAGES.map((s,i)=>`<li><button type="button" data-s="${i}"><span class="thumb"></span><span><span class="n">${i+1}단계</span><b>${s.name}</b><span class="coins4" role="img" aria-label="${s.maps.length}문제 가운데 ${s.maps.filter((_,j)=>save.done[i+'-'+j]).length}문제 성공">${s.maps.map((_,j)=>`<i class="${save.done[i+'-'+j]?'on':''}"></i>`).join('')}</span></span></button></li>`),
  `<li><button type="button" data-s="make"><span class="thumb"></span><span><span class="n">${STAGES.length+1}단계</span><b>내가 만드는 마을</b><small>길을 만들고 친구가 풀어요</small></span></button></li>`].join('');
 thumbs=[...$('map').querySelectorAll('button')].map((b,i)=>{b.onclick=()=>b.dataset.s==='make'?make():openStage(i);return new Board(b.querySelector('.thumb'),i<STAGES.length?STAGES[i].maps[Math.min(1,i)]:town(),{pad:.3})})}
function openStage(i){const s=STAGES[i];let j=s.maps.findIndex((_,k)=>!save.done[i+'-'+k]);play({s:i,j:j<0?0:j});if(!save.seen[i])intro(i)}

/* ---------- 카드대로 움직이기 ---------- */
const days=m=>hasRain(m)?['sun','rain']:[null];
function dayTag(box,d){box.querySelector('.day')?.remove();if(d)box.insertAdjacentHTML('beforeend',`<span class="day ${d}">${d==='sun'?'맑은 날':'비 온 날'}</span>`)}
/* 끝까지 가면 {}, 집이면 {home}, 막히면 {bad,it}, 그만두면 null */
async function perform(b,prog,live,mark){const g=todo(prog);let r=g.next();
 while(!r.done){const{it,op,k}=r.value;let ans,res={};
  if(op==='loop'){mark(it,`${k+1}번째`);await wait(420)}
  else if(op==='ask'){ans=b.ahead()==='w';mark(it,ans?'있어요':'없어요',!ans);await wait(750)}
  else{mark(it);
   if(op==='F')res=await b.step(live);else if(op==='ST'){res=b.stone();await wait(520)}else{b.turn(op);await wait(480)}
   if(!live()||!res)return null;if(res.bad)return{bad:res.bad,it};if(res.home)return res}
  if(!live())return null;r=g.next(ans)}
 return{}}
/* 카드 줄 그리기. els: 카드 → 화면 조각 */
function blkHead(it,edit){return it.c==='RP'?`<span>반복</span><span class="num">${edit?`<button type="button" data-n="-1" aria-label="한 번 적게"${it.n<=2?' disabled':''}>−</button>`:''}${it.n}번${edit?`<button type="button" data-n="1" aria-label="한 번 많이"${it.n>=6?' disabled':''}>+</button>`:''}</span><small></small>`
 :'<span>만약 앞이</span><img src="assets/puddle.webp" alt="물웅덩이"><small>라면</small>'}
const cls=c=>c.length===2&&c[0]!=='F'?c:c[0];
function marker(box,els){return(it,note,skip)=>{box.querySelectorAll('.now').forEach(e=>e.classList.remove('now'));
 const e=it&&els.get(it);if(!e){box.querySelectorAll('.skip').forEach(x=>x.classList.remove('skip'));return}
 e.classList.add('now');e.scrollIntoView({block:'nearest'});if(it.in){e.classList.toggle('skip',!!skip);if(note)e.querySelector('small').textContent=note}}}
function strip(box,prog){const els=new Map(),put=(list,to)=>list.forEach(it=>{const e=document.createElement('span');els.set(it,e);
 if(it.in){e.className='blk '+it.c;e.innerHTML=`<span class="hd">${blkHead(it)}</span><span class="in"></span>`;put(it.in,e.querySelector('.in'))}else{e.className='card '+cls(it.c);e.innerHTML=face(it.c)}to.appendChild(e)});
 box.innerHTML='';put(prog,box);return els}

/* ---------- 움직이는 시범 ---------- */
async function intro(i){const s=STAGES[i],id=++demoId,live=()=>id===demoId;
 $('inTitle').textContent=`${i+1}단계 ${s.name}`;$('inSay').innerHTML=s.lines.map(l=>`<li><span>${l}</span></li>`).join('');$('intro').hidden=false;
 const b=new Board($('inBox'),s.demo),prog=answer(s.demo,s.cards),st=$('inStrip');strip(st,prog);st.style.zoom=total(prog)>7?.8:'';
 $('inGo').focus();
 while(live())for(const d of days(s.demo)){b.reset();b.weather(d);dayTag($('inBox'),d);const mark=marker(st,strip(st,prog));await wait(900);if(!live())return;
  await perform(b,prog,live,mark);if(!live())return;mark();b.look('happy');await wait(1400);if(!live())return}}
$('inGo').onclick=()=>{demoId++;$('intro').hidden=true;if(cur&&cur.s>=0){save.seen[cur.s]=1;store()}};

/* ---------- 문제 풀기 ---------- */
/* pos: 다음 카드가 갈 곳. list는 놓는 줄(맨 바깥 또는 묶음 안)
   {t:'end',list} 맨 뒤, {t:'swap',list,i} i번 카드 고름, {t:'gap',list,i} i번 앞에 끼우기 */
const MAX=16;
function play(o){view('play');
 const S=STAGES[o.s],m=o.map||S.maps[o.j],cards=o.map?(hasRain(m)?MAKE.rainCards:MAKE.cards):S.cards,prog=[];
 cur={s:o.map?-1:o.s,j:o.j,m,cards,from:o.from,prog,pos:{t:'end',list:prog},running:false,fails:0,max:!o.map&&(S.limit||m.limit)?total(answer(m,cards)):MAX};
 $('title').textContent=o.map?(o.from==='friend'?'친구가 만든 마을':'내가 만든 마을'):`${o.s+1}단계 ${S.name}`;
 $('back').textContent=o.from==='make'?'마을 고치기':'처음으로';purse();
 $('nums').innerHTML=o.map?'':`<b>문제</b>`+S.maps.map((_,k)=>`<button type="button" data-k="${k}" class="${save.done[o.s+'-'+k]?'done':''}" aria-current="${k===o.j}" aria-label="${k+1}번 문제">${k+1}</button>`).join('')+'<button type="button" class="pillbtn" data-k="how" style="width:auto;border-radius:999px;font-size:18px;padding:0 16px">시범 보기</button>';
 $('nums').hidden=!!o.map;
 $('nums').querySelectorAll('button').forEach(b=>b.onclick=()=>b.dataset.k==='how'?(stop(),intro(o.s)):play({s:o.s,j:+b.dataset.k}));
 $('pal').className='pal'+(cards.length===4?' two':'');
 $('pal').innerHTML=cards.map(c=>`<button type="button" class="card ${cls(c)}" data-c="${c}">${ICON[c]||ICON.F}${NAME[c]}</button>`).join('');
 $('pal').querySelectorAll('button').forEach(b=>b.onclick=()=>add(b.dataset.c));
 board=new Board($('field'),m);dayTag($('field'));tell(firstMsg());paint()}
function firstMsg(){if(cur.pos.list!==cur.prog)return owner(cur.pos.list).c==='RP'?'되풀이할 카드를 묶음에 넣어요.':'물웅덩이가 있을 때 할 카드를 넣어요.';
 const n=find(cur.m,'o').length;return(n?`인절미 ${n}개를 모아서 집으로 가요.`:hasRain(cur.m)?'맑은 날도 비 온 날도 집으로 가요.':'집까지 가는 카드를 놓아요.')+(cur.max<MAX?` 카드는 <b>${cur.max}장</b>만 써요.`:'')}
const tell=(t,bad)=>{$('msg').innerHTML=t;$('msg').classList.toggle('bad',!!bad)};
/* 이 줄을 품은 묶음과, 그 묶음이 놓인 줄 */
function holder(list,from=cur.prog){for(const it of from)if(it.in){if(it.in===list)return{it,list:from};const h=holder(list,it.in);if(h)return h}return null}
const owner=list=>holder(list)?.it;
function numbers(){const n=new Map();let k=0;(function go(l){l.forEach(it=>{n.set(it,++k);if(it.in)go(it.in)})})(cur.prog);return n}
/* 묶음 속 묶음: 반복 안에는 만약만 넣을 수 있어요 */
const fits=(c,list)=>list===cur.prog||(c!=='RP'&&(c!=='IF'||owner(list).c==='RP'));
let els=new Map();
function paint(want){const{prog,pos,running,max}=cur,sel=pos.t==='swap',used=total(prog),full=used>=max,num=numbers();els=new Map();
 const mk=(c,h,label,f)=>{const b=document.createElement('button');b.type='button';b.className=c;b.innerHTML=h;b.setAttribute('aria-label',label);b.onclick=e=>{e.stopPropagation();if(!cur.running)f()};return b};
 const toEnd=list=>()=>{board.reset();dayTag($('field'));cur.pos={t:'end',list};tell(firstMsg());paint()};
 const row=(list,to)=>{const root=list===prog;
  list.forEach((it,i)=>{if(pos.t==='gap'&&pos.list===list&&pos.i===i)to.appendChild(mk('slot here','+','여기에 끼워요',toEnd(list)));
   const on=sel&&pos.list===list&&pos.i===i?' sel':'',pick=()=>{if(on)return toEnd(list)();board.reset();dayTag($('field'));cur.pos={t:'swap',list,i};tell(it.in?'묶음을 골랐어요. 통째로 빼거나 앞에 끼울 수 있어요.':`${num.get(it)}번 카드를 골랐어요. 새 카드를 누르면 바뀌어요.`);paint()};let e;
   if(it.in){e=document.createElement('span');e.className='blk '+it.c+on;const hd=document.createElement('div');hd.className='hd';hd.setAttribute('role','button');hd.tabIndex=0;hd.setAttribute('aria-label',NAME[it.c]+' 묶음');hd.style.cursor='pointer';hd.innerHTML=blkHead(it,!running);
     hd.onclick=()=>{if(!cur.running)pick()};hd.onkeydown=v=>{if(v.target===hd&&(v.key==='Enter'||v.key===' ')){v.preventDefault();hd.click()}};
     hd.querySelectorAll('[data-n]').forEach(b=>b.onclick=v=>{v.stopPropagation();if(cur.running)return;it.n+=+b.dataset.n;board.reset();dayTag($('field'));paint()});
     const box=document.createElement('span');box.className='in';row(it.in,box);e.append(hd,box)}
   else e=mk('card '+cls(it.c)+on,`<u>${num.get(it)}</u>${face(it.c)}`,`${num.get(it)}번 ${NAME[it.c]}`,pick);
   els.set(it,e);to.appendChild(e)});
  const here=pos.t==='end'&&pos.list===list&&!running,w=want&&here?' want':'';
  if(!root){if(!full&&!running)to.appendChild(mk('slot'+(here?' here':'')+w,'+','묶음 안 빈칸',toEnd(list)));return}
  const n=(max<MAX?max:Math.min(MAX,Math.max(8,used+1)))-(pos.t==='gap'?1:0);
  for(let i=used;i<n;i++)to.appendChild(mk('slot'+(here&&i===used?' here'+w:''),i+1+(pos.t==='gap'?1:0),'빈칸',toEnd(prog)))};
 $('prog').innerHTML='';row(prog,$('prog'));
 const chosen=sel&&pos.list[pos.i],group=chosen&&chosen.in;
 $('pal').querySelectorAll('button').forEach(b=>b.disabled=running||(full&&!sel)||!!group||!fits(b.dataset.c,pos.list));
 const inner=pos.list!==prog;
 const T=sel?[['빼기',()=>{pos.list.splice(pos.i,1);done(pos.list)}],['앞에 끼우기',()=>{cur.pos={t:'gap',list:pos.list,i:pos.i};tell('끼울 카드를 눌러요.');paint()},full],['그만',()=>done(pos.list)]]
  :[...(inner?[['묶음 밖으로',()=>done(holder(pos.list).list)]]:[]),['하나 지우기',popOne,!prog.length],['모두 지우기',()=>{prog.length=0;done()},!prog.length],...(inner?[]:[['발자국 보기',hint]])];
 $('tools').innerHTML=T.map(t=>`<button type="button" class="pillbtn"${running||t[2]?' disabled':''}>${t[0]}</button>`).join('');
 [...$('tools').children].forEach((b,i)=>b.onclick=T[i][1]);
 $('go').textContent=running?'멈추기':'출발';$('go').classList.toggle('navy',running);
 $('prog').querySelector('.here')?.scrollIntoView({block:'nearest'})}
function done(list=cur.prog){board.reset();dayTag($('field'));cur.pos={t:'end',list};tell(firstMsg());paint()}
/* 지금 줄의 마지막 카드 하나. 빈 묶음이면 묶음을 지움 */
function popOne(){let l=cur.pos.list;if(!l.length){const h=holder(l);if(!h)return;h.list.splice(h.list.indexOf(h.it),1);l=h.list}else l.pop();done(l)}
function add(c){if(!cur||cur.running)return;const{pos,max}=cur,l=pos.list,it=card(c);if(!fits(c,l))return;
 if(pos.t==='swap'){if(l[pos.i].in)return;l[pos.i]=it}else{if(total(cur.prog)>=max)return;pos.t==='gap'?l.splice(pos.i,0,it):l.push(it)}
 done(it.in&&total(cur.prog)<max?it.in:l);if(total(cur.prog)>=max)tell('다 놓았어요. <b>출발</b>을 눌러요.')}
function stop(){run++;if(cur&&cur.running){cur.running=false;board.who.classList.remove('hop');done()}}
function hint(){document.querySelectorAll('.foot').forEach(e=>e.remove());const m=cur.m,way=solve(m,['F','L','R']);let[x,y]=find(m,'S')[0],d=m.dir,n=0;const on={};
 way.forEach(c=>{if(c==='F'){x+=DX[d];y+=DY[d];n++;if(at(m,x,y)!=='H')on[x+','+y]=n}else d=(d+(c==='L'?3:1))%4});
 for(const k in on){const[a,b]=k.split(',');const e=document.createElement('div');e.className='foot';e.style.cssText=`left:calc(var(--c)*${a});top:calc(var(--c)*${b});z-index:40`;e.innerHTML=`<i>${on[k]}</i>`;board.el.appendChild(e)}
 tell('숫자를 차례로 따라가요.')}
const emptyBlk=l=>{for(const it of l)if(it.in){if(!it.in.length)return it;const e=emptyBlk(it.in);if(e)return e}};
$('go').onclick=async()=>{if(cur.running){stop();return}
 if(!cur.prog.length){tell('먼저 카드를 놓아 주세요.',true);paint(true);return}
 const hole=emptyBlk(cur.prog);if(hole){cur.pos={t:'end',list:hole.in};tell(total(cur.prog)>=cur.max?'묶음이 비었어요. 다른 카드를 빼고 넣어요.':'묶음이 비었어요. 카드를 넣어요.',true);paint(true);return}
 const id=++run,live=()=>id===run,me=cur,need=find(me.m,'o').length;me.running=true;me.pos={t:'end',list:me.prog};let last,day;
 for(day of days(me.m)){board.reset();board.weather(day);dayTag($('field'),day);tell(day==='sun'?'맑은 날이에요. 도령이 가고 있어요.':day==='rain'?'비 온 날이에요. 같은 카드로 가 봐요.':'도령이 가고 있어요.');paint();await wait(day?1000:250);if(!live())return;
  const mark=marker($('prog'),els);last=await perform(board,me.prog,live,mark);if(!last||!live())return;mark();
  if(!last.home||board.got<need)break;
  if(day==='sun'){board.look('happy');await wait(900);if(!live())return}}
 me.running=false;
 if(last.home&&board.got===need)return win();
 me.fails++;board.look('puzzled');const D=day==='rain'?'비 온 날, ':day==='sun'?'맑은 날, ':'';
 if(last.bad){const it=last.it,list=holderList(it),i=list.indexOf(it),p=list[i-1],no=numbers().get(it);me.pos={t:'swap',list,i};
  const how=last.bad.startsWith('앞에 물')?' <b>만약</b> 묶음에 넣어 봐요.':last.bad.startsWith('물웅')&&me.cards.includes('ST')?'<b>징검돌</b>이 필요해요.':p&&'LR'.includes(p.c)?' 앞의 돌기 카드도 봐요.':' 카드를 바꿔요.';
  tell(`${D}<b>${no}번 카드</b>에서 멈췄어요. ${how.includes('징검돌')?'':last.bad}${how}`,true);paint();els.get(it).classList.add('oops')}
 else{const full=total(me.prog)>=me.max;tell(D+(last.home?`아직 인절미가 <b>${need-board.got}개</b> 남았어요. 먼저 모으고 가요.`:full?'집에 아직 못 갔어요. 카드를 눌러 바꿔 봐요.':'집에 아직 못 갔어요. 카드를 더 놓아요.'),true);paint(!last.home&&!full)}
 if(me.fails===3)$('msg').insertAdjacentHTML('beforeend',' 어려우면 <b>발자국 보기</b>를 눌러요.')};
function holderList(it,l=cur.prog){if(l.includes(it))return l;for(const x of l)if(x.in){const r=holderList(it,x.in);if(r)return r}}
async function win(){const me=cur,id=run;board.look('happy');tell('배달했어요!');paint();
 const btn=(t,f,main)=>{const b=document.createElement('button');b.type='button';b.className=main?'go':'pillbtn';b.textContent=t;b.onclick=f;$('winB').appendChild(b);return b};$('winB').innerHTML='';
 const k=me.s+'-'+me.j,fresh=me.s>=0&&!save.done[k];if(fresh){save.done[k]=1;store();purse()}
 $('winP').innerHTML=me.s<0?`카드 ${total(me.prog)}장으로 배달했어요.`:fresh?'<img src="assets/tk-coin.webp" alt="">엽전 한 닢을 받았어요.':'이번에도 잘했어요.';
 await wait(900);if(id!==run||cur!==me)return;
 btn('한 번 더',()=>play(me.s<0?{map:me.m,from:me.from}:{s:me.s,j:me.j}));
 let b;if(me.s<0)b=me.from==='make'?btn('마을 고치기',make,1):btn('나도 마을 만들기',make,1);
 else if(me.j+1<STAGES[me.s].maps.length)b=btn('다음 문제',()=>play({s:me.s,j:me.j+1}),1);
 else b=btn('다음 단계',()=>me.s+1<STAGES.length?openStage(me.s+1):make(),1);
 $('win').hidden=false;b.focus()}

/* ---------- 마을 만들기 ---------- */
const town=()=>decode(save.town)||{rows:[...MAKE.start.rows],dir:MAKE.start.dir};
const BR=[['#','길','<i></i>'],['.','풀밭','<i class="g"></i>'],['S','도령','<img src="assets/front.webp" alt="">'],['H','배달할 집','<img src="assets/house.webp" alt="">'],['o','인절미','<img src="assets/tk-rice.webp" alt="">'],['w','물웅덩이','<img src="assets/puddle.webp" alt="">'],['j','항아리','<img src="assets/jar.webp" alt="">'],['?','비 오면 웅덩이','<span class="maybe"><img src="assets/puddle.webp" alt=""><b>?</b></span>']];
let brush='#',mk=null;
const mkTell=(t,bad)=>{$('mkMsg').innerHTML=t;$('mkMsg').classList.toggle('bad',!!bad)};
function make(){view('make');cur=null;mk=town();$('title').textContent='내가 만드는 마을';$('back').textContent='처음으로';purse();mkBoard=new Board($('mkField'),mk,{grid:true,pad:.5});mkTell('그림을 고르고 마을에 콕 눌러 놓아요.');
 $('brushes').innerHTML=BR.map(b=>`<button type="button" data-b="${b[0]}" aria-pressed="${b[0]===brush}"><span>${b[2]}</span>${b[1]}</button>`).join('');
 $('brushes').querySelectorAll('button').forEach(b=>b.onclick=()=>{brush=b.dataset.b;$('brushes').querySelectorAll('button').forEach(e=>e.setAttribute('aria-pressed',e===b))})}
const keep=()=>{save.town=encode(mk);store();mkBoard.draw()};
function putCell(x,y){const old=at(mk,x,y);if(old===undefined||old===brush)return;
 if(old==='S'||old==='H'){mkTell(`${old==='S'?'도령':'집'}을 옮기려면 그림을 고르고 다른 칸을 눌러요.`,true);return}
 if(brush==='o'&&find(mk,'o').length>=5){mkTell('인절미는 5개까지 놓을 수 있어요.',true);return}
 const set=(a,b,c)=>mk.rows[b]=mk.rows[b].slice(0,a)+c+mk.rows[b].slice(a+1);
 if(brush==='S'||brush==='H')find(mk,brush).forEach(([a,b])=>set(a,b,'#'));
 set(x,y,brush);mkTell('다 만들면 <b>풀어 보기</b>를 눌러요.');keep()}
let drag=false;
const cell=e=>{const r=mkBoard.el.getBoundingClientRect();return[Math.floor((e.clientX-r.left)/mkBoard.c),Math.floor((e.clientY-r.top)/mkBoard.c)]};
$('mkField').addEventListener('pointerdown',e=>{drag='#.'.includes(brush);putCell(...cell(e))});
$('mkField').addEventListener('pointermove',e=>{if(drag&&e.buttons){const[x,y]=cell(e);if(!'SH'.includes(at(mk,x,y)||'S'))putCell(x,y)}});
addEventListener('pointerup',()=>drag=false);
$('mkTurn').onclick=()=>{mk.dir=(mk.dir+1)%4;keep()};
$('mkClear').onclick=()=>{mk.rows=mk.rows.map(r=>r.replace(/[^SH]/g,'.'));mkTell('도령과 집만 남았어요. 길을 놓아 이어 주세요.');keep()};
const okTown=()=>solve(mk,['F','L','R'])?true:(mkTell(find(mk,'o').length?'도령이 인절미를 모아 집까지 갈 길이 없어요. 길을 이어 주세요.':'도령이 집까지 갈 길이 없어요. 길을 이어 주세요.',true),false);
const copyMap=m=>({rows:[...m.rows],dir:m.dir});
$('mkGo').onclick=()=>{if(okTown())play({map:copyMap(mk),from:'make'})};
const link=()=>location.href.split('#')[0]+'#town='+encode(mk);
$('mkShare').onclick=()=>{if(!okTown())return;const q=qrcode(0,'M');q.addData(link());q.make();$('qr').innerHTML=q.createSvgTag({cellSize:6,margin:2,scalable:true});$('shMsg').textContent='태블릿 카메라로 비추면 내 마을이 열려요.';$('share').hidden=false;$('shX').focus()};
$('shX').onclick=()=>$('share').hidden=true;
$('shCopy').onclick=async()=>{try{await navigator.clipboard.writeText(link());$('shMsg').textContent='주소를 복사했어요.'}catch(e){$('shMsg').textContent=link()}};

/* ---------- 공통 ---------- */
$('back').onclick=()=>cur&&cur.from==='make'?make():home();
addEventListener('keydown',e=>{if($('play').hidden||!$('intro').hidden||!$('win').hidden)return;const c={ArrowUp:'F',ArrowLeft:'L',ArrowRight:'R'}[e.key];
 if(c&&cur.cards.includes(c)){e.preventDefault();add(c)}else if(e.key==='Backspace'&&!cur.running&&cur.prog.length){e.preventDefault();popOne()}});
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(!$('home').hidden)thumbs.forEach(b=>b.fit());if(!$('play').hidden)board.fit();if(!$('make').hidden)mkBoard.fit()},80)});
function openLink(){const m=decode((location.hash.match(/^#town=(.+)/)||[])[1]);if(m&&solve(m,['F','L','R'])){history.replaceState(null,'',location.pathname+location.search);play({map:m,from:'friend'});return true}}
addEventListener('hashchange',openLink);
if(!openLink())home();
