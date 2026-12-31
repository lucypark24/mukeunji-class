/* 프롬프트 질문과 답. 답을 늘리려면 groups의 list에 낱말 하나만 더 넣으면 돼요. */
window.PLAN=(function(){
/* pre=프롬프트에 붙는 이름, groups=[작은 제목, 고를 수 있는 개수, 답들]. 답이 [짧은 이름, 자세한 말]이면 프롬프트에는 자세한 말이 들어가요 */
const FIELDS=[
 /* 순서는 나는야 게임개발자(../game/)의 GENRES와 같아야 해요. 고른 게임이 그대로 넘어가요 */
 {id:'game',q:'어떤 게임에 나오나요?',pre:'나올 게임',ph:'낚시 게임',groups:[['',1,[['레이싱','레이싱 게임'],['슈팅','슈팅 게임'],['클릭','클릭 게임'],['아케이드','아케이드 게임'],['퍼즐','퍼즐 게임'],['모험','점프하며 가는 모험 게임']]]]},
 {id:'who',q:'누구인가요?',pre:'캐릭터',must:1,sep:' ',ph:'선글라스를 쓴 다람쥐',groups:[
  ['어떤',1,['우주에서 온','길을 잃은','비밀이 많은','바닷속에 사는','하늘을 나는','전설의','꼬마','밤에만 나타나는','건전지로 움직이는','천 년을 산']],
  ['누구',1,['고양이','강아지','토끼','펭귄','공룡','아기 용','소년','소녀','로봇','도깨비','유령','외계인','마법사','닌자','눈사람','슬라임','붕어빵','떡볶이','선인장','문어','먹구름','지우개','양말','호박']]]},
 {id:'look',q:'어떻게 생겼나요?',pre:'생김새',ph:'꼬리가 번개 모양',groups:[
  ['모습 (3개까지)',3,['동글동글한 몸','짧은 팔다리','커다란 머리','길쭉한 몸','커다란 눈','단추 눈','빨간 볼','뾰족한 이빨','긴 꼬리','작은 뿔','커다란 귀','머리에 새싹','반투명한 몸','복슬복슬한 털']],
  ['색 (2개까지)',2,['빨간색','주황색','노란색','초록색','하늘색','파란색','보라색','분홍색','갈색','하얀색','검은색','무지개색']]]},
 {id:'wear',q:'무엇을 입고 들었나요?',pre:'옷과 소품',ph:'별무늬 멜빵바지',groups:[
  ['입은 것 (2개까지)',2,['빨간 망토','기사 갑옷','마법사 모자','탐험가 모자','왕관','한복과 갓','우주복','노란 장화','줄무늬 목도리','요리사 옷','커다란 헤드폰','큰 배낭']],
  ['손에 든 것',1,['빈손','검','방패','마법 지팡이','커다란 국자','우산','물풍선','돋보기','황금 열쇠','큰 붓','뿅망치','꽃 한 송이']]]},
 {id:'mood',q:'표정은 어떤가요?',pre:'성격과 표정',ph:'간식을 보고 반한 표정',groups:[['',1,['활짝 웃는 표정','자신만만한 표정','장난칠 생각에 신난 표정','겁이 나지만 용감한 척하는 표정','졸려서 눈이 반쯤 감긴 표정','화가 잔뜩 난 표정','부끄러워하는 표정','깜짝 놀란 표정','새침한 표정','울먹이는 표정']]]},
 {id:'power',q:'필살기는 무엇인가요?',pre:'필살기',ph:'뜨거운 팥 폭탄',groups:[['',1,['불꽃 주먹','번개 발차기','얼음 바람','물풍선 폭탄','무지개 광선','별똥별 던지기','먼지 회오리','졸음 방귀','눈물 홍수','웃음 폭탄','꼬리 회전','순간 이동']]]},
 {id:'style',q:'어떤 느낌으로 그릴까요?',pre:'그림체',must:1,ph:'유리로 만든 느낌',groups:[['',1,[['클레이','말랑한 점토로 빚은 클레이 인형'],['만화','굵은 테두리에 색이 또렷한 2D 만화'],['도트 그림','옛날 게임 같은 도트 그림'],['종이 오리기','색종이를 오려 겹친 종이 공예'],['뜨개 인형','털실로 뜬 뜨개 인형'],['3D 장난감','동글동글한 3D 장난감'],['색연필','색연필로 칠한 손그림'],['블록 장난감','네모난 블록을 쌓아 만든 장난감'],['스티커','귀여운 스티커 그림']]]]},
];
/* 한 장에 나란히 받을 동작 */
const MOVES=[['walk1','걷기 1','옆을 보고 한 발을 앞으로 크게 내디딘 모습'],['walk2','걷기 2','옆을 보고 두 발이 가운데에서 엇갈리는 모습'],['jump','점프','무릎을 굽히고 높이 뛰어오른 모습'],['attack','필살기','필살기를 힘차게 쓰는 모습'],['hurt','아야','부딪혀서 뒤로 휘청이며 아파하는 모습'],['win','만세','두 팔을 번쩍 들고 기뻐하는 모습'],['lose','울기','주저앉아 엉엉 우는 모습'],['sleep','잠자기','바닥에 누워 쿨쿨 자는 모습'],['fly','날기','몸을 앞으로 기울여 하늘을 나는 모습'],['dance','춤추기','한 다리를 들고 신나게 춤추는 모습'],['duck','숙이기','몸을 낮게 웅크린 모습'],['back','뒷모습','뒤돌아서 등을 보이는 모습']].map(([id,n,d])=>({id,n,d}));
/* 게임마다 어울리는 동작 4개와, 옆을 보고 서면 좋은 게임 */
const FIT=[['jump','duck','hurt','win'],['fly','attack','hurt','win'],['win','hurt','dance','sleep'],['walk1','walk2','hurt','win'],['win','lose','dance','sleep'],['walk1','walk2','jump','hurt']],SIDE=[0,1,5];
const KEYS=['밝은 연두색(#00FF00)','진한 분홍색(#FF00FF)'],KS=['밝은 연두색','진한 분홍색'],N={2:'두',3:'세',4:'네'};
const TOOLS={
 gemini:{name:'제미나이',url:'https://gemini.google.com/app',how:['프롬프트를 복사해서 제미나이에 붙여 넣어요.','마음에 안 들면 말로 고쳐요. 예: 망토를 더 길게 해 줘.','그림을 내려받아 2번에 넣어요.']},
 canva:{name:'캔바 매직 미디어',url:'https://www.canva.com/',how:['캔바에서 디자인을 열고 왼쪽 메뉴나 앱에서 매직 미디어를 찾아요.','이미지 칸에 프롬프트를 붙여 넣고 만들어요.','마음에 드는 그림을 종이에 꽉 채워 PNG로 받고 2번에 넣어요.']}};
const KEY='mk-gamechar-ai-v4',txt=(v,n)=>String(v||'').slice(0,n),MAX=4;
const blank=f=>({p:f.groups.map(()=>[]),own:''});
function load(){const Q={tool:'gemini',key:null,f:{},m:['walk1','walk2','jump','attack'],mown:''};FIELDS.forEach(f=>Q.f[f.id]=blank(f));
  try{const j=JSON.parse(localStorage.getItem(KEY))||{};if(TOOLS[j.tool])Q.tool=j.tool;if(j.key===0||j.key===1)Q.key=j.key;Q.mown=txt(j.mown,40);
    if(j.f)FIELDS.forEach(f=>{const c=j.f[f.id];if(c&&Array.isArray(c.p))Q.f[f.id]={p:f.groups.map((g,i)=>(Array.isArray(c.p[i])?c.p[i]:[]).filter(x=>g[2][x]!==undefined).slice(0,g[1])),own:txt(c.own,60)}});
    if(Array.isArray(j.m))Q.m=MOVES.map(m=>m.id).filter(id=>j.m.includes(id)).slice(0,MAX)}catch(e){}
  return Q}
const save=Q=>{try{localStorage.setItem(KEY,JSON.stringify(Q))}catch(e){}};
const F=id=>FIELDS.find(f=>f.id===id),word=(w,full)=>Array.isArray(w)?w[full?1:0]:w;
/* 고른 답과 직접 쓴 말을 이어요. '누구'와 그림체처럼 하나뿐인 답은 직접 쓴 말이 대신해요 */
function v(Q,id,short){const f=F(id),c=Q.f[id],own=c.own.trim(),L=f.groups.flatMap((g,i)=>c.p[i].map(x=>word(g[2][x],!short)));if(own){if(f.must||f.groups.length===1)return own;L.push(own)}return L.join(f.sep||', ')}
const genre=Q=>{const x=Q.f.game.p[0][0];return x===undefined||Q.f.game.own.trim()?null:x};
function setGenre(Q,x){if(!FIT[x]||genre(Q)===x)return;Q.f.game={p:[[x]],own:''};Q.m=[...FIT[x]];Q.mown=''}
function toggle(Q,id,g,x){if(id==='game'&&genre(Q)!==x){setGenre(Q,x);return}const a=Q.f[id].p[g],n=F(id).groups[g][1],at=a.indexOf(x);if(at>=0)a.splice(at,1);else{if(a.length>=n)a.shift();a.push(x);if(F(id).must||F(id).groups.length===1)Q.f[id].own=''}}
const rnd=n=>Math.floor(Math.random()*n);
function dice(Q){FIELDS.forEach(f=>{if(f.id==='game'){if(!v(Q,'game'))setGenre(Q,rnd(FIT.length));return}Q.f[f.id]={own:'',p:f.groups.map(g=>{const a=[],n=1+rnd(g[1]);while(a.length<n){const x=rnd(g[2].length);if(!a.includes(x))a.push(x)}return a})}})}
const clear=Q=>FIELDS.forEach(f=>Q.f[f.id]=blank(f));
/* 초록 캐릭터면 분홍 배경으로. green은 넣은 그림에 초록이 많은지 */
const key=(Q,green)=>Q.key===0||Q.key===1?Q.key:green||/초록|연두|녹색|민트|선인장|개구리|공룡|슬라임|새싹|나뭇잎|무지개색/.test(FIELDS.map(f=>v(Q,f.id)).join(' '))?1:0;
const back=k=>'- 배경은 '+KEYS[k]+' 한 가지 색으로 꽉 채우기\n- 배경에 무늬, 그림자, 바닥, 글씨는 넣지 않기\n- 캐릭터에는 배경과 같은 색을 쓰지 않기';
/* 프롬프트는 [글, 내가 쓴 말인지] 조각으로 돌려줘서 화면에서 내 말만 색칠해요 */
function base(Q,green){const k=key(Q,green),L=FIELDS.filter(f=>v(Q,f.id)||f.must),o=[],say=f=>v(Q,f.id)?[v(Q,f.id),1]:['('+f.q+' 골라 주세요)',0];
  if(Q.tool==='canva'){L.forEach((f,i)=>{if(f.id==='game'){o.push(say(f),['에 나오는 ',0]);return}if(i&&L[i-1].id!=='game')o.push([', ',0]);if(f.id==='power')o.push(['필살기 ',0]);o.push(say(f));if(f.id==='who')o.push([' 게임 캐릭터',0])});o.push([', 캐릭터 하나, 머리부터 발끝까지 전신, '+KS[k]+' 단색 배경, 글씨와 그림자 없음',0]);return o}
  o.push(['나만의 게임 캐릭터를 그려 줘.\n\n',0]);L.forEach(f=>{o.push([f.pre+': ',0],say(f));if(f.id==='power')o.push([' (떠오르는 소품이나 무늬를 하나만 넣어 줘)',0]);o.push(['\n',0])});
  o.push(['\n꼭 지켜 줘.\n- 캐릭터는 하나만, '+(SIDE.includes(genre(Q))?'오른쪽을 보고 ':'')+'편하게 서 있는 모습으로\n- 머리부터 발끝까지 잘리지 않게\n'+back(k),0]);return o}
const moves=Q=>[...MOVES.filter(m=>Q.m.includes(m.id)),...(Q.mown.trim()?[{id:'own',n:'내 동작',d:Q.mown.trim()}]:[])];
function toggleMove(Q,id){const a=Q.m,at=a.indexOf(id);if(at>=0){a.splice(at,1);return true}if(moves(Q).length>=MAX)return false;a.push(id);return true}
/* 동작 여러 개를 한 장에 받아요 */
function sheet(Q,green){const L=moves(Q),n=L.length,k=key(Q,green),o=[];if(!n)return [['(동작을 하나라도 골라요)',0]];
  if(Q.tool==='canva'){o.push(['똑같은 ',0],[v(Q,'who')||'(누구인지 골라요)',1],[' 캐릭터 '+n+'개를 한 줄로 나란히, ',0]);['look','wear','style'].forEach(id=>{if(v(Q,id))o.push([v(Q,id),1],[', ',0])});L.forEach((m,i)=>o.push([i?' / ':'왼쪽부터 ',0],[m.d,1]));o.push([', 서로 닿지 않게, 전신, '+KS[k]+' 단색 배경, 글씨와 그림자 없음',0]);return o}
  if(n===1)return [['올린 그림 속 캐릭터를 똑같이 그리고 자세만 바꿔 줘.\n\n새 자세: ',0],[L[0].d,1],['\n\n꼭 지켜 줘.\n- 얼굴, 옷, 색, 그림체는 바꾸지 않기\n- 캐릭터는 하나만, 머리부터 발끝까지 잘리지 않게\n'+back(k),0]];
  o.push(['올린 그림 속 캐릭터를 똑같이 그려서, 동작 '+n+'개를 그림 한 장에 그려 줘.\n왼쪽부터 한 줄로 나란히 그려 줘.\n\n',0]);L.forEach((m,i)=>o.push([(i+1)+'번째: ',0],[m.d,1],['\n',0]));
  o.push(['\n꼭 지켜 줘.\n- '+N[n]+' 그림 모두 얼굴, 옷, 색, 그림체, 크기가 똑같게\n- 캐릭터끼리 닿지 않게 넓게 띄우고, 가로로 긴 그림으로\n- 모두 머리부터 발끝까지 잘리지 않게\n- 칸을 나누는 선과 숫자는 넣지 않기\n'+back(k),0]);return o}
return {genre,setGenre,FIELDS,MOVES,TOOLS,MAX,load,save,key,base,sheet,moves,toggleMove,v,word,toggle,dice,clear};
})();
