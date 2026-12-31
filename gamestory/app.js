(function(){
const {KINDS,STAGES,TITLES,OPEN}=WORDS,$=id=>document.getElementById(id),KEY='mk-gamestory-v1',OUT='mk-gamestory-out-v1';
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const btn=(c,x,f)=>{const b=el('button',c,x);b.type='button';b.onclick=f;return b};
const rnd=n=>Math.floor(Math.random()*n),K=id=>KINDS.find(k=>k.id===id);
let tt;const toast=t=>{$('toast').textContent=t;$('toast').classList.add('on');clearTimeout(tt);tt=setTimeout(()=>$('toast').classList.remove('on'),2400)};

/* c: 카드. {i:목록 번호, h:꾸미는 말 번호} 또는 {t:직접 쓴 말, img}. s: 스테이지마다 [이야기, 할 일], 번호 또는 직접 쓴 글. title: 번호 또는 글 */
const S={c:{},s:STAGES.map(()=>[null,null]),title:0,at:0,tab:0};
(function(){try{const j=JSON.parse(localStorage.getItem(KEY));if(!j)return;
  KINDS.forEach(k=>{const c=j.c&&j.c[k.id];if(!c)return;if(typeof c.t==='string'&&c.t.trim())S.c[k.id]={t:c.t.slice(0,60),img:typeof c.img==='string'&&c.img.startsWith('data:image/')?c.img:undefined};else if(k.list[c.i]&&(!k.how||k.how[c.h]))S.c[k.id]={i:c.i,h:c.h}});
  STAGES.forEach((g,n)=>['a','b'].forEach((q,x)=>{const v=j.s&&j.s[n]&&j.s[n][x];if(typeof v==='string'&&v.trim())S.s[n][x]=v.slice(0,60);else if(g[q].list[v])S.s[n][x]=v}));
  if(typeof j.title==='string'&&j.title.trim())S.title=j.title.slice(0,30);else if(TITLES[j.title])S.title=j.title}catch(e){}})();
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({c:S.c,s:S.s,title:S.title}))}catch(e){}};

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
const NAV=['카드 뽑기','스테이지 지도','스토리 완성'];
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
function foot(){const last=S.at===4;$('prev').disabled=!S.at;$('next').textContent=done()?'스토리 완성하기':last?'남은 스테이지로':'다음 스테이지';if(last&&!okStage(4))$('next').textContent='스토리 완성하기';$('next').classList.toggle('off',!okStage(S.at));
  $('spots').children[S.at].classList.toggle('ok',okStage(S.at));const a=$('nav').children[2];if(a)a.classList.toggle('off',!done())}
const top=()=>{if(innerWidth<760)$('mapBox').scrollIntoView()};
$('prev').onclick=()=>{S.at--;paint();top()};
$('next').onclick=()=>{if(!okStage(S.at)){toast(ans(S.at,0)?'오른쪽 질문도 하나 골라요'.replace('오른쪽',innerWidth<760?'아래':'오른쪽'):'두 질문에서 하나씩 골라요');return}
  if(done()){scn=0;location.hash='#3';return}S.at=S.at===4?STAGES.findIndex((_,i)=>!okStage(i)):S.at+1;paint();top()};
$('dice').onclick=()=>{const g=STAGES[S.at];S.s[S.at]=['a','b'].map((q,x)=>{let i;do i=rnd(g[q].list.length);while(i===S.s[S.at][x]);return i});paint()};
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(step===2&&!$('qs').contains(document.activeElement))stage()},200)});

/* 3 완성. 글은 [글, 내가 고른 말인지] 조각 */
const opening=()=>OPEN.map(o=>o.t==='*'?ans(0,0):T(o.t));
const line=(n,v)=>[['['+n+'] ',0],[v,1],['\n',0]];
const stages=()=>STAGES.flatMap((g,n)=>[[(n+1)+'. '+g.n+'\n   이야기: ',0],[ans(n,0),1],['\n   '+(n===4?'마지막 화면':n===2?'친구의 도움':'할 일')+': ',0],[ans(n,1),1],['\n',0]]);
const info=()=>[...line('제목',title()),...line('주인공',word('who')),...line('장소',word('place')),...line('악당',word('bad')),...line('사라진 물건',word('item')),...line('비밀 무기',word('gear')),['\n[스테이지]\n',0],...stages()];
const TABS=[
 {n:'게임 프롬프트',why:'복사해서 AI에게 붙여 넣으면 이 이야기로 게임을 만들어 줘요.',f:()=>[['너는 친절한 게임 개발자야. 아래 스토리로 웹 브라우저에서 바로 할 수 있는 게임을 만들어 줘.\n\n',0],...info(),['\n[오프닝]\n',0],[opening().join('\n'),1],
  ['\n\n꼭 지켜 줘\n- HTML 파일 하나로 만들고, 그림 파일 없이 도형과 색으로 그려 줘.\n- 시작 화면에 제목과 시작 버튼을 보여 주고, 시작하면 오프닝을 한 줄씩 보여 줘.\n- 스테이지 다섯 개를 순서대로 이어 줘. 스테이지가 바뀔 때마다 이야기를 짧게 보여 줘.\n- 할 일을 해내면 다음 스테이지로 가고, 실패하면 그 스테이지부터 다시 하게 해 줘.\n- 키보드로도, 화면을 눌러서도 할 수 있게 해 줘.\n- 화면의 글자는 모두 한글로, 쉬운 말로 써 줘.\n- 무섭거나 폭력적인 장면 없이 밝고 재미있게 만들어 줘.',0]]},
 {n:'이야기 키우기',why:'이야기를 더 재미있게 다듬고 싶을 때 AI에게 부탁해요.',f:()=>[['너는 게임 스토리 작가야. 아래는 내가 만든 게임 스토리야. 뼈대는 그대로 두고 더 재미있게 키워 줘.\n\n',0],...info(),
  ['\n이렇게 써 줘\n- 오프닝 이야기를 다섯 문장으로 써 줘.\n- 스테이지마다 주인공과 상대가 주고받는 대사를 두 줄씩 써 줘.\n- 악당이 왜 그랬는지 속사정을 한 문장으로 써 줘.\n- 내가 정한 이름, 물건, 결말은 바꾸지 마.\n- 마지막에 내가 더 생각해 볼 질문을 두 개 해 줘.\n- 쉬운 한글로 쓰고, 무섭거나 폭력적인 장면은 넣지 마.',0]]},
 {n:'전체 이야기',why:'처음부터 끝까지 읽어 보고, 친구에게 들려줘요.',f:()=>[[title()+'\n\n',0],[opening().join('\n')+'\n\n',0],...stages()]},
];
const AIS=[['캔바 AI','https://www.canva.com/ai'],['제미나이','https://gemini.google.com/app'],['클로드','https://claude.ai/'],['챗GPT','https://chatgpt.com/']];
$('ais').append(...AIS.map(([n,u])=>{const a=el('a','',n);a.href=u;a.target='_blank';a.rel='noopener';return a}));
function output(){const t=TABS[S.tab];$('tabs').replaceChildren(...TABS.map((x,i)=>{const b=btn('',x.n,()=>{S.tab=i;output();$('tabs').children[i].focus()});b.setAttribute('aria-pressed',i===S.tab);return b}));
  $('why').textContent=t.why;$('out').replaceChildren(...t.f().map(([s,m])=>m?el('mark','',s):s));$('ais').hidden=S.tab===2;$('out').scrollTop=0;
  try{localStorage.setItem(OUT,JSON.stringify({title:title(),hero:word('who'),place:word('place'),villain:word('bad'),item:word('item'),weapon:word('gear'),opening:opening().join('\n'),stages:STAGES.map((g,n)=>({name:g.n,story:ans(n,0),mission:ans(n,1)}))}))}catch(e){}}
let scn=0,typing=0;
function play(){clearInterval(typing);typing=0;const t=opening()[scn],k=$('talk');PIXEL.scene($('scene'),theme(),OPEN[scn].s);$('big').textContent=scn===4?title():'';
  $('tv').setAttribute('aria-label',t+' '+(scn===4?'처음부터 다시 보기':'다음 장면'));
  if(matchMedia('(prefers-reduced-motion:reduce)').matches){k.textContent=t;return}
  let i=0;k.textContent='';typing=setInterval(()=>{k.textContent=t.slice(0,++i);if(i>=t.length){clearInterval(typing);typing=0}},45)}
$('tv').onclick=()=>{if(typing){clearInterval(typing);typing=0;$('talk').textContent=opening()[scn];return}scn=(scn+1)%5;play()};
function names(){$('titles').replaceChildren(...TITLES.map((t,i)=>{const b=btn('',T(t),()=>{S.title=i;$('titleOwn').value='';retitle();$('titles').children[i].focus()});b.setAttribute('aria-pressed',S.title===i);return b}))}
function retitle(){names();output();save();if(scn===4)$('big').textContent=title()}
$('titleOwn').oninput=()=>{S.title=$('titleOwn').value.trim()?$('titleOwn').value:0;retitle()};
function finish(){$('titleOwn').value=typeof S.title==='string'?S.title:'';names();output();play()}
$('copy').onclick=async()=>{const t=TABS[S.tab].f().map(x=>x[0]).join('');try{await navigator.clipboard.writeText(t)}catch(e){const a=el('textarea');a.value=t;document.body.append(a);a.select();document.execCommand('copy');a.remove()}toast(S.tab===2?'이야기를 복사했어요':'복사했어요! AI에게 붙여 넣어요')};

addEventListener('hashchange',route);route();
})();
