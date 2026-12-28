/* 프롬프트 빈칸과 글. 빈칸을 늘리려면 FIELDS에 한 줄, 예시는 ex에 더하면 돼요. */
window.PLAN=(function(){
/* pre: 프롬프트에 붙는 이름 */
const FIELDS=[
 {id:'who',q:'누구인가요?',pre:'캐릭터',must:1,ex:['우주에서 온 붕어빵','비 오는 날에만 나타나는 우산 도깨비','도서관에 사는 책벌레 용','건전지로 움직이는 눈사람','길을 잃은 아기 먹구름','전설의 떡볶이 요리사 고양이']},
 {id:'look',q:'어떻게 생겼나요?',pre:'생김새',ex:['몸은 동글동글하고 팔다리가 아주 짧아요','키가 크고 목이 길고 귀가 축 처졌어요','온몸이 반투명한 하늘색이고 배에 별이 있어요','머리에 새싹이 났고 볼이 빨개요','한쪽 눈이 단추이고 꼬리가 번개 모양이에요']},
 {id:'wear',q:'무엇을 입고 들었나요?',pre:'옷과 소품',ex:['빨간 망토를 두르고 큰 국자를 들었어요','낡은 탐험가 모자와 커다란 배낭','줄무늬 목도리와 노란 장화','은색 우주복에 헬멧은 옆구리에','아무것도 입지 않고 나뭇잎 하나만 들었어요']},
 {id:'mood',q:'성격과 표정은 어떤가요?',pre:'성격과 표정',ex:['겁이 많지만 용감한 척하는 표정','자신만만하게 씩 웃는 표정','늘 졸려서 눈이 반쯤 감긴 표정','장난칠 생각에 신난 표정','화난 것 같지만 사실은 수줍은 표정']},
 {id:'power',q:'필살기는 무엇인가요?',pre:'필살기',ex:['뜨거운 팥 폭탄','졸음 방귀','무지개 회전 발차기','눈물 홍수','먼지 회오리']},
 {id:'style',q:'어떤 느낌의 그림인가요?',pre:'그림체',must:1,ex:['말랑한 점토로 빚은 클레이 인형','굵은 테두리에 색이 또렷한 2D 만화','옛날 게임 같은 도트 그림','색종이를 오려 겹친 종이 공예','털실로 뜬 뜨개 인형','동글동글한 3D 장난감','색연필로 칠한 손그림']},
 {id:'more',q:'더 부탁할 말이 있나요?',pre:'더 부탁할 말',ex:['머리를 몸보다 크게 그려 줘','색은 세 가지만 써 줘','오른쪽을 비스듬히 보게 해 줘','작게 봐도 알아볼 수 있게 단순하게 해 줘']},
];
const MOVES=[['걷기 1','옆을 보고 한 발을 앞으로 크게 내디딘 모습'],['걷기 2','옆을 보고 두 발이 가운데에서 엇갈리는 모습'],['점프','무릎을 굽히고 높이 뛰어오른 모습'],['공격','필살기를 쓰는 모습']];
const KEYS=['밝은 연두색(#00FF00)','진한 분홍색(#FF00FF)'],KS=['밝은 연두색','진한 분홍색'],N={2:'두',3:'세',4:'네'};
const TOOLS={
 gemini:{name:'제미나이',url:'https://gemini.google.com/app',how:['프롬프트를 복사해서 제미나이에 붙여 넣어요.','마음에 안 들면 말로 고쳐요. 예: 망토를 더 길게 해 줘.','그림을 내려받아 2번에 넣어요.']},
 canva:{name:'캔바 매직 미디어',url:'https://www.canva.com/',how:['캔바에서 디자인을 열고 왼쪽 메뉴나 앱에서 매직 미디어를 찾아요.','이미지 칸에 프롬프트를 붙여 넣고 만들어요.','마음에 드는 그림을 종이에 꽉 채워 PNG로 받고 2번에 넣어요.']}};
const KEY='mk-gamechar-ai-v3',txt=(v,n)=>String(v||'').slice(0,n);
function load(){const Q={tool:'gemini',key:null,f:{},m:MOVES.map(m=>m.slice())};FIELDS.forEach(f=>Q.f[f.id]='');
  try{const j=JSON.parse(localStorage.getItem(KEY))||{};if(TOOLS[j.tool])Q.tool=j.tool;if(j.key===0||j.key===1)Q.key=j.key;if(j.f)FIELDS.forEach(f=>Q.f[f.id]=txt(j.f[f.id],80));
    if(Array.isArray(j.m))Q.m=MOVES.map((d,i)=>Array.isArray(j.m[i])?[txt(j.m[i][0],10),txt(j.m[i][1],60)]:d.slice())}catch(e){}
  return Q}
const save=Q=>{try{localStorage.setItem(KEY,JSON.stringify(Q))}catch(e){}};
const v=(Q,id)=>Q.f[id].trim();
/* 초록 캐릭터면 분홍 배경으로. green은 넣은 그림에 초록이 많은지 */
const key=(Q,green)=>Q.key===0||Q.key===1?Q.key:green||/초록|연두|녹색|민트|선인장|개구리|공룡|새싹|나뭇잎/.test(FIELDS.map(f=>v(Q,f.id)).join(' '))?1:0;
const back=k=>'- 배경은 '+KEYS[k]+' 한 가지 색으로 꽉 채우기\n- 배경에 무늬, 그림자, 바닥, 글씨는 넣지 않기\n- 캐릭터에는 배경과 같은 색을 쓰지 않기';
/* 프롬프트는 [글, 내가 쓴 말인지] 조각으로 돌려줘서 화면에서 내 말만 색칠해요 */
function base(Q,green){const k=key(Q,green),L=FIELDS.filter(f=>v(Q,f.id)||f.must),o=[],say=f=>v(Q,f.id)?[v(Q,f.id),1]:['('+f.q+')',0];
  if(Q.tool==='canva'){L.forEach((f,i)=>{if(i)o.push([', ',0]);if(f.id==='power')o.push(['필살기 ',0]);o.push(say(f));if(f.id==='who')o.push([' 게임 캐릭터',0])});o.push([', 캐릭터 하나, 머리부터 발끝까지 전신, '+KS[k]+' 단색 배경, 글씨와 그림자 없음',0]);return o}
  o.push(['나만의 게임 캐릭터를 그려 줘.\n\n',0]);L.forEach(f=>{o.push([f.pre+': ',0],say(f));if(f.id==='power')o.push([' (떠오르는 소품이나 무늬를 하나만 넣어 줘)',0]);o.push(['\n',0])});
  o.push(['\n꼭 지켜 줘.\n- 캐릭터는 하나만, 편하게 서 있는 모습으로\n- 머리부터 발끝까지 잘리지 않게\n'+back(k),0]);return o}
const moves=Q=>Q.m.map(([n,d],i)=>({i,n:n.trim()||'동작 '+(i+1),d:d.trim()})).filter(m=>m.d);
/* 동작 여러 개를 한 장에 받아요 */
function sheet(Q,green){const L=moves(Q),n=L.length,k=key(Q,green),o=[];if(!n)return [['(동작을 하나라도 써요)',0]];
  if(Q.tool==='canva'){o.push(['똑같은 ',0],[v(Q,'who')||'(누구인가요?)',1],[' 캐릭터 '+n+'개를 한 줄로 나란히, ',0]);['look','wear','style'].forEach(id=>{if(v(Q,id))o.push([v(Q,id),1],[', ',0])});L.forEach((m,i)=>o.push([i?' / ':'왼쪽부터 ',0],[m.d,1]));o.push([', 서로 닿지 않게, 전신, '+KS[k]+' 단색 배경, 글씨와 그림자 없음',0]);return o}
  if(n===1)return [['올린 그림 속 캐릭터를 똑같이 그리고 자세만 바꿔 줘.\n\n새 자세: ',0],[L[0].d,1],['\n\n꼭 지켜 줘.\n- 얼굴, 옷, 색, 그림체는 바꾸지 않기\n- 캐릭터는 하나만, 머리부터 발끝까지 잘리지 않게\n'+back(k),0]];
  o.push(['올린 그림 속 캐릭터를 똑같이 그려서, 동작 '+n+'개를 그림 한 장에 그려 줘.\n왼쪽부터 한 줄로 나란히 그려 줘.\n\n',0]);L.forEach((m,i)=>o.push([(i+1)+'번째: ',0],[m.d,1],['\n',0]));
  o.push(['\n꼭 지켜 줘.\n- '+N[n]+' 그림 모두 얼굴, 옷, 색, 그림체, 크기가 똑같게\n- 캐릭터끼리 닿지 않게 넓게 띄우고, 가로로 긴 그림으로\n- 모두 머리부터 발끝까지 잘리지 않게\n- 칸을 나누는 선과 숫자는 넣지 않기\n'+back(k),0]);return o}
return {FIELDS,MOVES,TOOLS,load,save,key,base,sheet,moves};
})();
