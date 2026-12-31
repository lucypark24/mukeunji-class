(function(){
const {KINDS,STAGES,TITLES,OPEN,LINES,PAGES}=WORDS,$=id=>document.getElementById(id),KEY='mk-gamestory-v1',OUT='mk-gamestory-out-v1',ART='mk-gamestory-art-v1';
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const btn=(c,x,f)=>{const b=el('button',c,x);b.type='button';b.onclick=f;return b};
const rnd=n=>Math.floor(Math.random()*n),K=id=>KINDS.find(k=>k.id===id);
let tt;const toast=t=>{$('toast').textContent=t;$('toast').classList.add('on');clearTimeout(tt);tt=setTimeout(()=>$('toast').classList.remove('on'),2400)};

/* c: 카드. {i:목록 번호, h:꾸미는 말 번호} 또는 {t:직접 쓴 말, img}. s: 스테이지마다 [이야기, 할 일], 번호 또는 직접 쓴 글. title, line: 번호 또는 글. ed: 이야기책 쪽마다 {o:원래 글, t:고친 글} */
const S={c:{},s:STAGES.map(()=>[null,null]),title:0,line:0,maker:'',mode:0,ed:{},at:0,tab:0};
(function(){try{const j=JSON.parse(localStorage.getItem(KEY));if(!j)return;
  KINDS.forEach(k=>{const c=j.c&&j.c[k.id];if(!c)return;if(typeof c.t==='string'&&c.t.trim())S.c[k.id]={t:c.t.slice(0,60),img:typeof c.img==='string'&&c.img.startsWith('data:image/')?c.img:undefined};else if(k.list[c.i]&&(!k.how||k.how[c.h]))S.c[k.id]={i:c.i,h:c.h}});
  STAGES.forEach((g,n)=>['a','b'].forEach((q,x)=>{const v=j.s&&j.s[n]&&j.s[n][x];if(typeof v==='string'&&v.trim())S.s[n][x]=v.slice(0,60);else if(g[q].list[v])S.s[n][x]=v}));
  if(typeof j.title==='string'&&j.title.trim())S.title=j.title.slice(0,30);else if(TITLES[j.title])S.title=j.title;
  if(typeof j.line==='string'&&j.line.trim())S.line=j.line.slice(0,40);else if(LINES[j.line])S.line=j.line;if([0,1,2].includes(j.mode))S.mode=j.mode;if(typeof j.maker==='string')S.maker=j.maker.slice(0,16);
  PAGES.forEach((_,i)=>{const e=j.ed&&j.ed[i];if(e&&typeof e.o==='string'&&typeof e.t==='string')S.ed[i]={o:e.o,t:e.t.slice(0,120)}})}catch(e){}})();
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({c:S.c,s:S.s,title:S.title,line:S.line,maker:S.maker,mode:S.mode,ed:S.ed}))}catch(e){}};

/* 낱말과 조사 */
function word(id,short){const c=S.c[id];if(!c)return '';if(c.t!=null)return c.t.trim();const k=K(id),w=k.list[c.i],n=Array.isArray(w)?w[0]:w;return k.how&&!short?k.how[c.h]+' '+n:n}
const JOSA={이:['이','가'],은:['은','는'],을:['을','를'],과:['과','와'],로:['으로','로']};
function josa(w,j){const x=w.replace(/[^가-힣0-9a-zA-Z]+$/,''),u=x.charCodeAt(x.length-1);let f;
  if(u>=44032&&u<=55203)f=(u-44032)%28;else f={0:1,1:8,3:1,6:1,7:8,8:8}[x.slice(-1)]||0;
  return JOSA[j][f===0||(j==='로'&&f===8)?1:0]}
const T=s=>s.replace(/\{(주2|[주장악물무])(?::([가-힣]))?\}/g,(m,k,j)=>{const w=k==='주2'?word('who',1):word(KINDS.find(x=>x.k===k).id);return w+(j?josa(w,j):'')});
const theme=()=>{const c=S.c.place;if(!c)return 'grass';if(c.t==null)return K('place').list[c.i][1];
  const m=[['sea',/바다|바닷|해저|수영|물속/],['space',/우주|달|별|행성/],['ice',/얼음|눈|겨울|냉장|북극|남극/],['desert',/사막|모래/],['lava',/화산|용암|온천/],['candy',/과자|사탕|케이크|초콜릿/],['sky',/하늘|구름/],['night',/밤|도깨비|유령|귀신|동굴/],['room',/학교|교실|집|방|식당|도서관|가게|시장|병원|회사/]].find(x=>x[1].test(c.t));return m?m[0]:'grass'};
const full=()=>KINDS.every(k=>S.c[k.id]),ans=(n,x)=>{const v=S.s[n][x];return v==null?'':typeof v==='string'?v.trim():T(STAGES[n]['ab'[x]].list[v])};
const okStage=n=>!!(ans(n,0)&&ans(n,1)),done=()=>full()&&STAGES.every((_,n)=>okStage(n));
const title=()=>typeof S.title==='string'?S.title.trim():T(TITLES[S.title]);

/* 화면 이동 */
const NAV=['카드 뽑기','스테이지 지도','포스터와 이야기책'];
let step=1;
function route(){let n=+location.hash.slice(1);if(!(n>=1&&n<=3))n=1;
  if(n>1&&!full()){toast('먼저 카드 다섯 장을 모두 뽑아요');n=1}
  else if(n===3&&!done()){n=2;S.at=STAGES.findIndex((_,i)=>!okStage(i));toast('스테이지 '+(S.at+1)+'을 마저 채워요')}
  if(location.hash!=='#'+n)history.replaceState(null,'','#'+n);
  step=n;document.body.dataset.step=n;paint();scrollTo(0,0)}
function paint(){const t=PIXEL.THEMES[theme()],r=document.documentElement.style;r.setProperty('--sky',t.sky);r.setProperty('--g',t.g);r.setProperty('--g2',t.g2);
  $('nav').replaceChildren(...NAV.map((x,i)=>{const a=el('a',(i===1&&!full())||(i===2&&!done())?'off':'',(i+1)+' '+x);a.href='#'+(i+1);if(step===i+1)a.setAttribute('aria-current','step');return a}));
  [deck,stage,finish][step-1]();save()}

/* 1 카드 */
function pull(id){const k=K(id),o=S.c[id]||{};let i,h;do i=rnd(k.list.length);while(i===o.i);if(k.how)do h=rnd(k.how.length);while(h===o.h);S.c[id]={i,h}}
let flips={};
function deck(){
  $('deck').replaceChildren(...KINDS.map(k=>{const s=el('div','slot'),on=!!S.c[k.id],b=btn('card'+(on?'':' back')+(flips[k.id]!=null?' flip':''),null,()=>{pull(k.id);flips={[k.id]:0};paint();$('deck').querySelector('[data-k='+k.id+'] .card').focus({preventScroll:true})});
    s.dataset.k=k.id;if(flips[k.id])b.style.animationDelay=flips[k.id]+'ms';b.append(el('span','kind',k.n));
    const own=on&&S.c[k.id].img;if(!on||own){const im=el('img','px'+(own?' mine':''));im.alt='';im.src=own||PIXEL.url(k.art);b.append(im)}
    if(on)b.append(el('span','nm',word(k.id)));b.setAttribute('aria-label',k.n+(on?': '+word(k.id)+', 다시 뽑기':' 카드 뽑기'));
    s.append(b,btn('line','직접 고르기',()=>openPick(k)));return s}));flips={};
  const h=(id,j)=>{const w=word(id),s=el('span','hl '+id,w);return j?[s,josa(w,j)]:[s]},p=$('tell');
  if(full())p.replaceChildren(...h('who','이'),' ',...h('place'),'에서 사라진 ',...h('item','을'),' 찾아요. 앞을 막는 건 ',...h('bad'),', 비밀 무기는 ',...h('gear'),'!');
  else p.textContent=Object.keys(S.c).length?'좋아요! 남은 카드도 눌러서 뒤집어 봐요.':'카드를 하나씩 눌러서 뒤집어 봐요.';
  $('drawAll').textContent=full()?'모두 다시 뽑기':'한 번에 뽑기';$('go2').classList.toggle('off',!full())}
$('drawAll').onclick=()=>{const all=full();KINDS.forEach((k,i)=>{if(all||!S.c[k.id]){pull(k.id);flips[k.id]=i*110+1}});paint()};

/* 캐릭터 공작소나 게임개발자에서 만든 주인공 */
function mine(){try{const j=JSON.parse(sessionStorage.getItem('mk-game-plan')||'{}'),m=j.S&&j.S.mine;if(m&&(m.name||m.desc))return {t:String(m.name||m.desc).slice(0,60),img:typeof m.img==='string'&&m.img.startsWith('data:image/')&&m.img.length<4e5?m.img:undefined}}catch(e){}
  try{const w=PLAN.v(PLAN.load(),'who',true);if(w)return {t:String(w).slice(0,60)}}catch(e){}return null}
let cur;
function openPick(k){cur=k;$('pickT').textContent=k.n+' 고르기';const c=S.c[k.id];$('own').value=c&&c.t||'';$('own').placeholder='예: '+k.ph;drawPick();$('pick').showModal()}
function drawPick(){const k=cur,c=S.c[k.id]||{},B=$('pickB');B.replaceChildren();
  const set=o=>{const n=S.c[k.id];S.c[k.id]=Object.assign({i:n&&n.i!=null?n.i:rnd(k.list.length)},k.how?{h:n&&n.h!=null?n.h:rnd(k.how.length)}:{},o);$('own').value='';drawPick()};
  const row=(L,f,on)=>{const d=el('div','chips');L.forEach((w,i)=>{const b=btn('',Array.isArray(w)?w[0]:w,()=>f(i));b.setAttribute('aria-pressed',on===i&&c.t==null);d.append(b)});return d};
  const m=k.id==='who'&&mine();if(m){const d=el('div','chips'),b=btn('',m.t,()=>{S.c.who=m;$('own').value='';drawPick()});b.setAttribute('aria-pressed',c.t===m.t);d.append(b);B.append(el('h3','','내가 만든 캐릭터'),d)}
  if(k.how)B.append(el('h3','','어떤'),row(k.how,h=>set({h}),c.h),el('h3','','누구'));
  B.append(row(k.list,i=>set({i}),c.i))}
$('own').oninput=()=>{const t=$('own').value;if(t.trim())S.c[cur.id]={t};else if((S.c[cur.id]||{}).t!=null)delete S.c[cur.id];drawPick()};
$('pick').addEventListener('close',()=>{flips={[cur.id]:0};paint()});
$('pick').onclick=e=>{if(e.target===$('pick'))$('pick').close()};

/* 2 스테이지 지도 */
let drawn='';
function stage(){const g=STAGES[S.at],W=innerWidth<760?190:Math.round(Math.min(440,Math.max(290,84*innerWidth/Math.max(190,innerHeight*.28)))),key=theme()+W;
  if(drawn!==key){PIXEL.map($('map'),theme(),W);drawn=key}
  const sp=$('spots');if(!sp.children.length){STAGES.forEach((x,i)=>{const b=btn('',null,()=>{S.at=i;paint()});b.style.left=PIXEL.SPOT[i][0]*100+'%';b.style.top=PIXEL.SPOT[i][1]*100+'%';b.append(el('b'));sp.append(b)});const m=el('img','px me');m.alt='';m.src=PIXEL.url('hero');sp.append(m)}
  STAGES.forEach((x,i)=>{const b=sp.children[i];b.firstChild.textContent=innerWidth<760?i+1:(i+1)+' '+x.n;b.setAttribute('aria-label','스테이지 '+(i+1)+' '+x.n+(okStage(i)?', 다 채웠어요':''));b.classList.toggle('ok',okStage(i));i===S.at?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current')});
  const me=sp.lastChild;me.style.left='calc('+PIXEL.SPOT[S.at][0]*100+'% + '+(14/W*100)+'vw)';me.style.top=PIXEL.SPOT[S.at][1]*100+3+'%';
  $('mk2').src='assets/s'+(S.at+1)+'.webp';$('sname').textContent='스테이지 '+(S.at+1)+' '+g.n;$('ssay').textContent=g.say;
  $('qs').replaceChildren(...['a','b'].map((q,x)=>{const d=el('div'),o=el('div','opts'),v=S.s[S.at][x],n=S.at;d.append(el('h3','',T(g[q].q)),o);
    g[q].list.forEach((w,i)=>{const b=btn('',T(w),()=>{S.s[n][x]=S.s[n][x]===i?null:i;paint();$('qs').children[x].querySelectorAll('.opts button')[i].focus({preventScroll:true})});b.setAttribute('aria-pressed',v===i);o.append(b)});
    const t=el('input');t.maxLength=60;t.placeholder='직접 쓰기 (예: '+g[q].ph+')';t.setAttribute('aria-label',T(g[q].q)+' 직접 쓰기');t.value=typeof v==='string'?v:'';t.classList.toggle('on',typeof v==='string');
    t.oninput=()=>{const w=t.value;S.s[n][x]=w.trim()?w:null;o.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',false));t.classList.toggle('on',!!w.trim());foot();save()};o.append(t);return d}));
  foot()}
function foot(){const last=S.at===4;$('prev').disabled=!S.at;$('next').textContent=done()?'포스터 만들러 가기':last?'남은 스테이지로':'다음 스테이지';if(last&&!okStage(4))$('next').textContent='포스터 만들러 가기';$('next').classList.toggle('off',!okStage(S.at));
  $('spots').children[S.at].classList.toggle('ok',okStage(S.at));const a=$('nav').children[2];if(a)a.classList.toggle('off',!done())}
const top=()=>{if(innerWidth<760)$('mapBox').scrollIntoView()};
$('prev').onclick=()=>{S.at--;paint();top()};
$('next').onclick=()=>{if(!okStage(S.at)){toast(ans(S.at,0)?'오른쪽 질문도 하나 골라요'.replace('오른쪽',innerWidth<760?'아래':'오른쪽'):'두 질문에서 하나씩 골라요');return}
  if(done()){S.tab=0;location.hash='#3';return}S.at=S.at===4?STAGES.findIndex((_,i)=>!okStage(i)):S.at+1;paint();top()};
$('dice').onclick=()=>{const g=STAGES[S.at];S.s[S.at]=['a','b'].map((q,x)=>{let i;do i=rnd(g[q].list.length);while(i===S.s[S.at][x]);return i});paint()};
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(step===2&&!$('qs').contains(document.activeElement))stage()},200)});

/* 3 포스터와 이야기책 */
const opening=()=>OPEN.filter(o=>o.s!=='boss'||!ans(0,0).includes(word('bad'))).map(o=>o.t==='*'?ans(0,0):T(o.t)),line=()=>typeof S.line==='string'?S.line.trim():T(LINES[S.line]);
const load=u=>new Promise(r=>{if(!u)return r(null);const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=u});
/* AI 그림은 그 그림을 넣을 때의 카드(sig)와 같을 때만 저절로 보여요 */
const sig=()=>['who','place','bad','gear'].map(k=>word(k)).join('/');
let art=null,artSig=localStorage.getItem(ART+'-sig'),seen='',fits=false,me=null,meSrc,at=0,job=0;
try{const u=localStorage.getItem(ART);if(u&&u.startsWith('data:image/'))load(u).then(i=>{if(i){art=i;seen='';if(step===3)finish()}})}catch(e){}
/* 고친 글은 원래 글이 그대로일 때만 써요. 카드나 스테이지를 바꾸면 새 글로 돌아가요 */
const base=i=>{const p=PAGES[i],a=p.at==null?'':ans(p.at,0);return T(p.t).replace('*',()=>a)+(p.bad&&!a.includes(word('bad'))?' '+T(p.bad):'')},text=i=>S.ed[i]&&S.ed[i].o===base(i)&&S.ed[i].t.trim()?S.ed[i].t:base(i);
const list=()=>PAGES.map((p,i)=>({no:i+2,name:p.n,scene:p.s,text:text(i),tag:p.m,note:p.m&&ans(p.at,1)}));
async function data(){const u=S.c.who.img;if(u!==meSrc){meSrc=u;me=await load(u)}const d={theme:theme(),title:title(),line:line(),maker:S.maker.trim(),hero:word('who'),bad:word('bad'),gear:word('gear'),me,art:S.mode<2&&fits?art:null,whole:!S.mode};
  await BOOK.fonts('끝만든사람주인공악당비밀무기'+JSON.stringify([d.title,d.line,d.maker,d.hero,d.bad,d.gear])+list().map(p=>p.name+p.text+p.tag+p.note).join(''));return d}
const views=()=>innerWidth<760?[0,1,2,3,4,5,6,7].map(i=>[i]):[[0],[1,2],[3,4],[5,6],[7]];
async function show(){const n=++job,d=await data();if(n!==job)return;
  if(!S.tab){const c=$('pcv'),p=BOOK.poster(d);c.width=p.width;c.height=p.height;c.getContext('2d').drawImage(p,0,0);c.setAttribute('aria-label','게임 포스터: '+d.title+'. '+d.line)}
  else{const P=BOOK.pages(d,list()),v=views()[at];$('spread').className='spread'+(v.length<2?' one':'');$('spread').replaceChildren(...v.map(i=>{P[i].setAttribute('role','img');P[i].setAttribute('aria-label',(i+1)+'쪽. '+(i===0?'표지 '+d.title:i===7?'끝':text(i-1)));return P[i]}))}}
let wait;const soon=()=>{clearTimeout(wait);wait=setTimeout(show,220)};
function pickList(id,L,k,own){$(id).replaceChildren(...L.map((t,i)=>{const b=btn('',T(t),()=>{S[k]=i;$(own).value='';finish();$(id).children[i].focus({preventScroll:true})});b.setAttribute('aria-pressed',S[k]===i);return b}))}
/* AI에게 줄 프롬프트. [글, 내가 고른 말인지] 조각 */
const cast=()=>[['주인공: ',0],[word('who'),1],['\n장소: ',0],[word('place'),1],['\n악당: ',0],[word('bad'),1],['\n주인공이 손에 든 것: ',0],[word('gear'),1],['\n찾는 물건: ',0],[word('item'),1]];
const kind='\n- 글자와 그림이 겹쳐서 안 읽히지 않게\n- 무섭거나 폭력적이지 않게';
const prompt=()=>S.mode?[['게임 포스터에 넣을 그림을 한 장 그려 줘.\n\n',0],...cast(),
  ['\n\n장면: 주인공은 가운데 앞에서 용감하게 서 있고, 악당은 뒤에서 커다랗게 내려다봐.\n\n꼭 지켜 줘.\n- 세로로 긴 그림(4:5)으로\n- 위쪽 3분의 1은 제목을 넣을 자리니까 하늘이나 배경만\n- 글자와 숫자는 하나도 넣지 않기\n- 색이 또렷하고 신나는 게임 표지 느낌으로\n- 무섭거나 폭력적이지 않게',0]]
 :[['새로 나온 게임을 알리는 포스터를 한 장 만들어 줘.\n\n포스터에 들어갈 글자\n- 제목(가장 크게): ',0],[title(),1],['\n- 한 줄 문구: ',0],[line(),1],...(S.maker.trim()?[['\n- 맨 아래에 작게: 만든 사람 ',0],[S.maker.trim(),1]]:[]),['\n\n포스터 그림\n',0],...cast(),
  ['\n장면: 주인공은 가운데 앞에서 용감하게 서 있고, 악당은 뒤에서 커다랗게 내려다봐.\n\n꼭 지켜 줘.\n- A4처럼 세로로 긴 포스터로\n- 글자는 위에 적은 한글 그대로, 틀리지 않게\n- 다른 글자는 넣지 않기\n- 색이 또렷하고 신나는 게임 표지 느낌으로'+kind,0]];
const bookPrompt=()=>[['내가 만든 게임 이야기로 짧은 그림책을 만들어 줘.\n\n제목: ',0],[title(),1],...(S.maker.trim()?[['\n지은이: ',0],[S.maker.trim(),1]]:[]),['\n',0],...cast(),['\n\n1쪽(표지): 제목과 주인공\n',0],...list().flatMap(p=>[[p.no+'쪽: ',0],[p.text+(p.tag?' ('+p.tag+': '+p.note+')':''),1],['\n',0]]),
  ['8쪽(뒤표지): 끝\n\n꼭 지켜 줘.\n- 한 쪽에 그림 하나와 글을 함께 넣기\n- 글은 위에 적은 순서와 내용 그대로, 결말도 바꾸지 않기\n- 주인공과 악당의 생김새, 옷, 색은 모든 쪽에서 똑같게\n- 표정과 자세는 쪽마다 다르게\n- 모두 한글로, 밝고 재미있는 그림책 느낌으로'+kind,0]];
const links=(id,L)=>$(id).append(...L.map(([n,u])=>{const a=el('a','',n);a.href=u;a.target='_blank';a.rel='noopener';return a}));
links('ais',[['제미나이','https://gemini.google.com/app'],['캔바 AI','https://www.canva.com/ai'],['챗GPT','https://chatgpt.com/']]);
links('bAis',[['제미나이 스토리북','https://gemini.google.com/storybook'],['캔바 AI','https://www.canva.com/ai']]);
const paintP=(id,L)=>$(id).replaceChildren(...L.map(([s,m])=>m?el('mark','',s):s));
const copyP=async L=>{const t=L.map(x=>x[0]).join('');try{await navigator.clipboard.writeText(t)}catch(e){const a=el('textarea');a.value=t;document.body.append(a);a.select();document.execCommand('copy');a.remove()}toast('복사했어요! AI에게 붙여 넣어요')};
function finish(){save();if(seen!==sig()){seen=sig();fits=!!art&&artSig===seen}
  try{localStorage.setItem(OUT,JSON.stringify({title:title(),hero:word('who'),place:word('place'),villain:word('bad'),item:word('item'),weapon:word('gear'),opening:opening().join('\n'),stages:STAGES.map((g,n)=>({name:g.n,story:ans(n,0),mission:ans(n,1)}))}))}catch(e){}
  [...$('tabs').children].forEach((b,i)=>b.setAttribute('aria-pressed',S.tab===i));$('poster').hidden=!!S.tab;$('book').hidden=!S.tab;
  pickList('titles',TITLES,'title','titleOwn');pickList('lines',LINES,'line','lineOwn');
  [['titleOwn','title'],['lineOwn','line']].forEach(([id,k])=>{if(document.activeElement!==$(id))$(id).value=typeof S[k]==='string'?S[k]:'';$(id).classList.toggle('on',typeof S[k]==='string')});if(document.activeElement!==$('maker'))$('maker').value=S.maker;
  [...$('arts').children].forEach((b,i)=>b.setAttribute('aria-pressed',S.mode===i));$('aiBox').hidden=S.mode===2;$('unput').hidden=!fits;$('putL').firstChild.textContent=fits?'다른 그림 넣기':'그림 넣기';
  $('pNote').hidden=S.mode===2||fits;$('pNote').textContent='도트로 만든 견본이에요';paintP('out',prompt());paintP('bOut',bookPrompt());
  const V=views();at=Math.min(at,V.length-1);$('bPrev').disabled=!at;$('bNext').disabled=at===V.length-1;$('bNo').textContent=at===0?'표지':V[at].includes(7)?'뒤표지':V[at].map(i=>i+1).join(', ')+'쪽';
  if(!$('edits').contains(document.activeElement)){const e=V[at].filter(i=>i>0&&i<7);$('edits').replaceChildren(...(e.length?e.map(i=>{const l=el('label','',(i+1)+'쪽 '+PAGES[i-1].n),t=el('textarea');t.maxLength=120;t.value=text(i-1);t.oninput=()=>{const o=base(i-1);if(!t.value.trim()||t.value===o)delete S.ed[i-1];else S.ed[i-1]={o,t:t.value};save();paintP('bOut',bookPrompt());soon()};l.append(t);return l}):[el('p','',at?'책이 끝났어요. 친구에게 읽어 주세요!':'다음 쪽으로 넘기면 글을 고칠 수 있어요. 표지는 포스터와 같아요.')]))}
  show()}
[...$('tabs').children].forEach((b,i)=>b.onclick=()=>{S.tab=i;finish()});
[['titleOwn','title'],['lineOwn','line']].forEach(([id,k])=>$(id).oninput=()=>{const v=$(id).value;S[k]=v.trim()?v:0;save();clearTimeout(wait);wait=setTimeout(finish,220)});
$('maker').oninput=()=>{S.maker=$('maker').value;save();paintP('out',prompt());paintP('bOut',bookPrompt());soon()};
$('bPrev').onclick=()=>{at--;finish()};$('bNext').onclick=()=>{at++;finish()};
$('spread').onclick=()=>{if(at<views().length-1){at++;finish()}};
[...$('arts').children].forEach((b,i)=>b.onclick=()=>{S.mode=i;finish()});
$('copy').onclick=()=>copyP(prompt());$('bCopy').onclick=()=>copyP(bookPrompt());
$('put').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const u=URL.createObjectURL(f),i=await load(u);if(!i){URL.revokeObjectURL(u);toast('그림 파일을 넣어 주세요');return}
  const k=Math.min(1,1504/Math.max(i.width,i.height)),c=el('canvas');c.width=Math.round(i.width*k);c.height=Math.round(i.height*k);const z=c.getContext('2d');z.fillStyle='#fff';z.fillRect(0,0,c.width,c.height);z.imageSmoothingQuality='high';z.drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(u);
  const d=c.toDataURL('image/jpeg',.88);art=await load(d);artSig=seen=sig();fits=true;try{localStorage.setItem(ART,d);localStorage.setItem(ART+'-sig',artSig)}catch(x){}finish();toast('포스터에 그림을 넣었어요')};
$('unput').onclick=()=>{art=null;fits=false;try{localStorage.removeItem(ART)}catch(e){}finish()};
function down(c,n){c.toBlob(b=>{const a=el('a'),u=URL.createObjectURL(b);a.href=u;a.download=title().replace(/[\\/:*?"<>|]/g,' ').trim()+' '+n+'.png';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),9000)},'image/png');toast('그림 파일로 저장했어요')}
/* 종이 방향을 정하고 그림 한 장만 인쇄해요 */
async function print1(c,wide){const i=await load(c.toDataURL('image/png')),s=el('style','','@page{size:A4 '+(wide?'landscape':'portrait')+';margin:0}');i.alt='';$('paper').replaceChildren(s,i);window.print()}
const book=async f=>{const d=await data();return BOOK.sheet(BOOK.pages(d,list()),f)};
$('pSave').onclick=async()=>down(BOOK.poster(await data()),'포스터');$('pPrint').onclick=async()=>print1(BOOK.poster(await data()));
$('bSave').onclick=async()=>down(await book(false),'이야기책');$('bPrint').onclick=async()=>print1(await book(true),true);
let wideWas=innerWidth<760;addEventListener('resize',()=>{const w=innerWidth<760;if(w!==wideWas){wideWas=w;at=0;if(step===3)finish()}});

addEventListener('hashchange',route);route();
})();
