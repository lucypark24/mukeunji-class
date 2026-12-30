/* 화면 흐름: 첫 화면 → 문제(play) / 마을 만들기(make). 지도와 규칙은 maps.js */
const $=id=>document.getElementById(id),wait=ms=>new Promise(r=>setTimeout(r,ms));
const NAME={F:'앞으로',L:'왼쪽 돌기',R:'오른쪽 돌기',F2:'앞으로 2번',F3:'앞으로 3번',F4:'앞으로 4번'};
const turnSvg='<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M30 34V20a8 8 0 0 0-8-8H12" fill="none" stroke="#fff" stroke-width="6.5" stroke-linecap="round"/><path d="M15 3 4 12l11 9z" fill="#fff" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg>';
const ICON={F:'<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 35V14" stroke="#fff" stroke-width="7.5" stroke-linecap="round"/><path d="M20 4 32 19H8z" fill="#fff" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg>',L:turnSvg,R:turnSvg.replace('<svg','<svg style="transform:scaleX(-1)"')};
const face=c=>ICON[c[0]]+(c[1]?`<em>${c[1]}</em>`:'');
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
   const img={H:['house','배달할 집'],o:['tk-rice','인절미'],w:['puddle','물웅덩이'],j:['jar','항아리']}[c];
   if(img)its+=`<div class="it ${c}" data-p="${x},${y}" style="left:calc(var(--c)*${x});top:calc(var(--c)*${y});z-index:${y*2+1}"><img src="assets/${img[0]}.webp" alt="${img[1]}"></div>`}));
  let g='';if(this.grid){for(let x=0;x<=w;x++)g+=`M${x} 0V${h}`;for(let y=0;y<=h;y++)g+=`M0 ${y}H${w}`;g=`<path class="gridl" d="${g}"/>`}
  this.el.innerHTML=`<svg class="land" viewBox="0 0 ${w} ${h}" aria-hidden="true"><g stroke="#6BA048" stroke-width=".045" stroke-linecap="round" fill="none">${tuft}</g><path d="${p}" fill="#DDB877" transform="translate(0 .07)"/><path d="${p}" fill="#EFD59B"/><g fill="#F8E7BF">${pads}</g>${g}</svg>${its}<div class="who"><img alt="마우스도령"><div class="aim"><i></i></div></div>`;
  this.who=this.el.querySelector('.who');this.pic=this.who.querySelector('img');this.aim=this.who.querySelector('.aim');this.reset()}
 reset(){const s=find(this.m,'S')[0];this.x=s?s[0]:0;this.y=s?s[1]:0;this.d=this.m.dir;this.rot=this.d*90;this.got=0;this.who.hidden=!s;
  this.el.querySelectorAll('.got').forEach(e=>e.classList.remove('got'));this.look();this.put(true)}
 put(now,ox=0,oy=0,t){this.who.style.setProperty('--t',now?'0s':(t||.45)+'s');this.who.style.transform=`translate(${(this.x+ox)*this.c}px,${(this.y+oy)*this.c}px)`;this.who.style.zIndex=Math.ceil(this.y+oy)*2+2}
 look(mood){const w=this.who;w.classList.toggle('face',!!mood);w.classList.toggle('flip',!mood&&this.d===3);this.pic.src=`assets/${mood||['back','side','front','side'][this.d]}.webp`;this.aim.style.transform=`rotate(${this.rot}deg)`}
 turn(c){const k=c==='L'?-1:1;this.d=(this.d+k+4)%4;this.rot+=k*90;this.look()}
 async step(live){const nx=this.x+DX[this.d],ny=this.y+DY[this.d],c=at(this.m,nx,ny);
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

/* ---------- 움직이는 시범 ---------- */
async function intro(i){const s=STAGES[i],id=++demoId,live=()=>id===demoId;
 $('inTitle').textContent=`${i+1}단계 ${s.name}`;$('inSay').innerHTML=s.lines.map(l=>`<li><span>${l}</span></li>`).join('');$('intro').hidden=false;
 const b=new Board($('inBox'),s.demo),way=solve(s.demo,s.cards);$('inStrip').innerHTML=way.map(c=>`<span class="card ${c[0]}">${face(c)}</span>`).join('');
 if(way.length>7)$('inStrip').style.zoom=.8;else $('inStrip').style.zoom='';
 $('inGo').focus();
 while(live()){b.reset();await wait(900);
  for(let k=0;k<way.length&&live();k++){light($('inStrip'),k);await act(b,way[k],live)}
  if(!live())return;light($('inStrip'),-1);b.look('happy');await wait(1500)}}
$('inGo').onclick=()=>{demoId++;$('intro').hidden=true;if(cur&&cur.s>=0){save.seen[cur.s]=1;store()}};
const light=(box,k)=>[...box.querySelectorAll('.card')].forEach((e,i)=>e.classList.toggle('now',i===k));
async function act(b,c,live){
 if(c[0]!=='F'){b.turn(c);await wait(480);return{}}
 for(let j=0;j<count(c);j++){const r=await b.step(live);if(!r||r.bad||r.home)return r}
 await wait(60);return{}}

/* ---------- 문제 풀기 ---------- */
/* pos: 다음 카드가 갈 곳. {t:'end'} 맨 뒤, {t:'swap',i} i번 카드 바꾸기, {t:'gap',i} i번 앞에 끼우기 */
const MAX=16;
function play(o){view('play');
 const S=STAGES[o.s],m=o.map||S.maps[o.j],cards=o.map?MAKE.cards:S.cards;
 cur={s:o.map?-1:o.s,j:o.j,m,cards,from:o.from,prog:[],pos:{t:'end'},running:false,fails:0,max:!o.map&&S.limit?solve(m,cards).length:MAX};
 $('title').textContent=o.map?(o.from==='friend'?'친구가 만든 마을':'내가 만든 마을'):`${o.s+1}단계 ${S.name}`;
 $('back').textContent=o.from==='make'?'마을 고치기':'처음으로';purse();
 $('nums').innerHTML=o.map?'':`<b>문제</b>`+S.maps.map((_,k)=>`<button type="button" data-k="${k}" class="${save.done[o.s+'-'+k]?'done':''}" aria-current="${k===o.j}" aria-label="${k+1}번 문제">${k+1}</button>`).join('')+'<button type="button" class="pillbtn" data-k="how" style="width:auto;border-radius:999px;font-size:18px;padding:0 16px">시범 보기</button>';
 $('nums').hidden=!!o.map;
 $('nums').querySelectorAll('button').forEach(b=>b.onclick=()=>b.dataset.k==='how'?(stop(),intro(o.s)):play({s:o.s,j:+b.dataset.k}));
 $('pal').innerHTML=cards.map(c=>`<button type="button" class="card ${c[0]}" data-c="${c}">${ICON[c[0]]}${NAME[c]}</button>`).join('');
 $('pal').querySelectorAll('button').forEach(b=>b.onclick=()=>add(b.dataset.c));
 board=new Board($('field'),m);tell(firstMsg());paint()}
function firstMsg(){const n=find(cur.m,'o').length;return(n?`인절미 ${n}개를 모아서 집으로 가요.`:'집까지 가는 카드를 놓아요.')+(cur.max<MAX?` 카드는 <b>${cur.max}장</b>만 써요.`:'')}
const tell=(t,bad)=>{$('msg').innerHTML=t;$('msg').classList.toggle('bad',!!bad)};
function paint(want){const{prog,pos,running,max}=cur,sel=pos.t==='swap',gap=pos.t==='gap';let h='';
 prog.forEach((c,i)=>{if(gap&&pos.i===i)h+='<button type="button" class="slot here" data-end="1" aria-label="여기에 끼워요">+</button>';
  h+=`<button type="button" class="card ${c[0]}${sel&&pos.i===i?' sel':''}" data-i="${i}" aria-label="${i+1}번 ${NAME[c]}"><u>${i+1}</u>${face(c)}</button>`});
 const n=max<MAX?max:Math.min(MAX,Math.max(10,prog.length+1));
 for(let i=prog.length;i<n-(gap?1:0);i++)h+=`<button type="button" class="slot${i===prog.length&&pos.t==='end'&&!running?' here':''}${want&&i===prog.length?' want':''}" data-end="1" aria-label="빈칸">${i+1+(gap?1:0)}</button>`;
 $('prog').innerHTML=h;
 $('prog').querySelectorAll('button').forEach(b=>b.onclick=()=>{if(cur.running)return;const i=b.dataset.i;edit();cur.pos=i===undefined||(cur.pos.t==='swap'&&cur.pos.i===+i)?{t:'end'}:{t:'swap',i:+i};if(cur.pos.t==='swap')tell(`${+i+1}번 카드를 골랐어요. 새 카드를 누르면 바뀌어요.`);else tell(firstMsg());paint()});
 const full=prog.length>=max;
 $('pal').querySelectorAll('button').forEach(b=>b.disabled=running||(full&&!sel));
 const T=sel?[['빼기',()=>{prog.splice(pos.i,1);done()}],['앞에 끼우기',()=>{cur.pos={t:'gap',i:pos.i};tell('끼울 카드를 눌러요.');paint()},full],['그만',()=>done()]]
  :[['하나 지우기',()=>{prog.pop();done()},!prog.length],['모두 지우기',()=>{cur.prog=[];done()},!prog.length],['발자국 보기',hint]];
 $('tools').innerHTML=T.map(t=>`<button type="button" class="pillbtn"${running||t[2]?' disabled':''}>${t[0]}</button>`).join('');
 [...$('tools').children].forEach((b,i)=>b.onclick=T[i][1]);
 $('go').textContent=running?'멈추기':'출발';$('go').classList.toggle('navy',running)}
function done(){edit();cur.pos={t:'end'};tell(firstMsg());paint()}
function edit(){board.reset()}
function add(c){if(!cur||cur.running)return;const{prog,pos,max}=cur;edit();
 if(pos.t==='swap')prog[pos.i]=c;else{if(prog.length>=max)return;pos.t==='gap'?prog.splice(pos.i,0,c):prog.push(c)}
 cur.pos={t:'end'};tell(prog.length>=max?'다 놓았어요. <b>출발</b>을 눌러요.':firstMsg());paint()}
function stop(){run++;if(cur&&cur.running){cur.running=false;cur.pos={t:'end'};board.who.classList.remove('hop');board.reset();tell(firstMsg());paint()}}
function hint(){document.querySelectorAll('.foot').forEach(e=>e.remove());const m=cur.m,way=solve(m,['F','L','R']);let[x,y]=find(m,'S')[0],d=m.dir,n=0;const on={};
 way.forEach(c=>{if(c==='F'){x+=DX[d];y+=DY[d];n++;if(at(m,x,y)!=='H')on[x+','+y]=n}else d=(d+(c==='L'?3:1))%4});
 for(const k in on){const[a,b]=k.split(',');const e=document.createElement('div');e.className='foot';e.style.cssText=`left:calc(var(--c)*${a});top:calc(var(--c)*${b});z-index:40`;e.innerHTML=`<i>${on[k]}</i>`;board.el.appendChild(e)}
 tell('숫자를 차례로 따라가요.')}
$('go').onclick=async()=>{if(cur.running){stop();return}
 if(!cur.prog.length){tell('먼저 카드를 놓아 주세요.',true);paint(true);return}
 const id=++run,live=()=>id===run,me=cur;me.running=true;me.pos={t:'end'};board.reset();tell('도령이 가고 있어요.');paint();await wait(250);
 const need=find(me.m,'o').length;let last={},i=0;
 for(;i<me.prog.length;i++){if(!live())return;light($('prog'),i);last=await act(board,me.prog[i],live);if(!live())return;if(last.bad||last.home)break}
 light($('prog'),-1);me.running=false;
 if(last.home&&board.got===need)return win();
 me.fails++;board.look('puzzled');
 if(last.bad){me.pos={t:'swap',i};const p=me.prog[i-1],t=p&&p[0]!=='F'?' 앞의 돌기 카드도 봐요.':' 카드를 바꿔요.';tell(`<b>${i+1}번 카드</b>에서 멈췄어요. ${last.bad}${t}`,true);paint();$('prog').querySelector(`[data-i="${i}"]`).classList.add('oops')}
 else{const full=me.prog.length>=me.max;me.pos={t:'end'};tell(last.home?`아직 인절미가 <b>${need-board.got}개</b> 남았어요. 먼저 모으고 가요.`:full?'집에 아직 못 갔어요. 카드를 눌러 바꿔 봐요.':'집에 아직 못 갔어요. 카드를 더 놓아요.',true);paint(!last.home&&!full)}
 if(me.fails===3)$('msg').insertAdjacentHTML('beforeend',' 어려우면 <b>발자국 보기</b>를 눌러요.')};
async function win(){const me=cur,id=run;board.look('happy');tell('배달했어요!');paint();
 const btn=(t,f,main)=>{const b=document.createElement('button');b.type='button';b.className=main?'go':'pillbtn';b.textContent=t;b.onclick=f;$('winB').appendChild(b);return b};$('winB').innerHTML='';
 const k=me.s+'-'+me.j,fresh=me.s>=0&&!save.done[k];if(fresh){save.done[k]=1;store();purse()}
 $('winP').innerHTML=me.s<0?`카드 ${me.prog.length}장으로 배달했어요.`:fresh?'<img src="assets/tk-coin.webp" alt="">엽전 한 닢을 받았어요.':'이번에도 잘했어요.';
 await wait(900);if(id!==run||cur!==me)return;
 btn('한 번 더',()=>play(me.s<0?{map:me.m,from:me.from}:{s:me.s,j:me.j}));
 let b;if(me.s<0)b=me.from==='make'?btn('마을 고치기',make,1):btn('나도 마을 만들기',make,1);
 else if(me.j+1<STAGES[me.s].maps.length)b=btn('다음 문제',()=>play({s:me.s,j:me.j+1}),1);
 else b=btn('다음 단계',()=>me.s+1<STAGES.length?openStage(me.s+1):make(),1);
 $('win').hidden=false;b.focus()}

/* ---------- 마을 만들기 ---------- */
const town=()=>decode(save.town)||{rows:[...MAKE.start.rows],dir:MAKE.start.dir};
const BR=[['#','길','<i></i>'],['.','풀밭','<i class="g"></i>'],['S','도령','<img src="assets/front.webp" alt="">'],['H','배달할 집','<img src="assets/house.webp" alt="">'],['o','인절미','<img src="assets/tk-rice.webp" alt="">'],['w','물웅덩이','<img src="assets/puddle.webp" alt="">'],['j','항아리','<img src="assets/jar.webp" alt="">']];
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
 if(c&&cur.cards.includes(c)){e.preventDefault();add(c)}else if(e.key==='Backspace'&&!cur.running&&cur.prog.length){e.preventDefault();cur.prog.pop();done()}});
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(!$('home').hidden)thumbs.forEach(b=>b.fit());if(!$('play').hidden)board.fit();if(!$('make').hidden)mkBoard.fit()},80)});
function openLink(){const m=decode((location.hash.match(/^#town=(.+)/)||[])[1]);if(m&&solve(m,['F','L','R'])){history.replaceState(null,'',location.pathname+location.search);play({map:m,from:'friend'});return true}}
addEventListener('hashchange',openLink);
if(!openLink())home();
