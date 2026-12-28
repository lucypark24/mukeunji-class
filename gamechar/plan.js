/* 캐릭터 설계와 AI 주문서. 새 예시는 FIELDS의 list에 낱말 하나만 더 넣으면 돼요. */
window.PLAN=(function(){
const FIELDS=[
 {id:'who',name:'누구',must:1,ph:'선글라스를 쓴 다람쥐',list:['소년','소녀','고양이','강아지','토끼','여우','곰','호랑이','펭귄','공룡','아기 용','로봇','도깨비','유령','외계인','요정','슬라임','해골 병사','문어','꿀벌','선인장','붕어빵','딸기','자동차','우주선']},
 {id:'role',name:'게임 역할',ph:'보물을 숨긴 비밀 요원',list:['주인공','주인공의 친구','라이벌','악당','끝판 대장','꼬마 몬스터','길 안내자','상점 주인']},
 {id:'mood',name:'표정과 성격',ph:'겁이 많지만 착한',list:['용감한','신난','장난스러운','자신만만한','다정한','똑똑한','시크한','심술궂은','화가 난','졸린','수줍은','엉뚱한']},
 {id:'wear',name:'옷과 꾸미기',many:3,ph:'별무늬 멜빵바지',list:['영웅 망토','기사 갑옷','마법사 모자와 로브','닌자 옷','한복과 갓','우주복','탐험가 모자와 배낭','해적 모자','요리사 옷','운동복','왕관','헤드폰','고글','날개']},
 {id:'hold',name:'손에 든 것',ph:'커다란 국자',list:['빈손','검','마법 지팡이','방패','활','망치','광선검','부메랑','큰 붓','책','열쇠','돋보기','낚싯대','물풍선']},
 {id:'color',name:'색',many:3,ph:'민트색과 금색',list:['빨강','주황','노랑','초록','하늘색','파랑','보라','분홍','갈색','하양','검정','파스텔색','무지개색']},
 {id:'style',name:'그림체',must:1,ph:'색종이를 오려 붙인 느낌',list:[['2D 만화','굵은 테두리에 색이 또렷한 2D 만화'],['도트 그림','옛날 게임 같은 도트(픽셀 아트)'],['2등신 귀요미','머리가 크고 몸이 작은 귀여운 2등신 캐릭터'],['모바일 게임','모바일 게임 속 캐릭터 일러스트'],['웹툰','깔끔한 선과 밝은 채색의 웹툰'],['3D 장난감','동글동글한 3D 장난감'],['클레이','말랑한 점토로 빚은 클레이 인형'],['종이 오리기','색종이를 오려 겹친 종이 공예'],['색연필','색연필로 꼼꼼히 칠한 손그림'],['플랫','단순한 도형과 평평한 색의 플랫 일러스트']]},
 {id:'side',name:'보는 쪽',ph:'오른쪽 앞을 비스듬히',list:[['오른쪽','오른쪽을 보고'],['정면','정면을 보고'],['왼쪽','왼쪽을 보고'],['위에서 본 모습','위에서 내려다본 모습으로']]},
];
const KEYS=['밝은 연두색(#00FF00)','진한 분홍색(#FF00FF)'];
const TOOLS={
 gemini:{name:'제미나이',url:'https://gemini.google.com/app',how:['주문서를 붙여 넣고 보내요.','마음에 안 들면 말로 고쳐요. 예: 망토를 더 길게 해 줘.','그림을 눌러 내려받고, 아래 3번에 넣어요.'],move:'먼저 만든 캐릭터와 같은 대화에서 이어서 보내요. 새 대화라면 캐릭터 그림을 같이 올려요.'},
 canva:{name:'캔바',url:'https://www.canva.com/',how:['정사각형 디자인을 열고 왼쪽 메뉴에서 매직 미디어를 찾아요. 안 보이면 앱에서 검색해요.','이미지 칸에 주문서를 붙여 넣고 만들어요.','마음에 드는 그림을 종이에 꽉 채우고, 공유의 다운로드에서 PNG로 받아 3번에 넣어요.'],move:'캔바는 그릴 때마다 모습이 조금씩 달라질 수 있어요. 똑같은 캐릭터로 동작을 받으려면 제미나이에 캐릭터 그림을 올리고 부탁하는 게 좋아요.'},
};
const MOVES={
 walk1:['걷는 모습, 앞발을 크게 내디딘 순간','한 발을 크게 앞으로 내디디며 걷기'],walk2:['걷는 모습, 두 발이 가운데에서 엇갈리는 순간','두 발이 엇갈리며 걷기'],
 jump:['높이 뛰어올라 무릎을 굽히고 두 팔을 든 모습','신나게 뛰어오르기'],attack:['앞으로 힘차게 공격하는 모습','앞으로 힘차게 공격하기'],
 hurt:['부딪혀서 뒤로 휘청이며 아파하는 표정','뒤로 휘청이며 아파하기'],win:['두 팔을 번쩍 들고 활짝 웃는 모습','두 팔 들고 만세']};
/* 한 장에 나란히 받을 동작들 */
const SHEETS={a:['stand','walk1','walk2','jump'],b:['attack','hurt','win']};
const NAME={stand:'서기',walk1:'걷기1',walk2:'걷기2',jump:'점프',attack:'공격',hurt:'아야',win:'만세'},NUM={3:'세',4:'네'};
const KEY='mk-gamechar-plan-v1';
const cell=(Q,f)=>Q[f.id]||(Q[f.id]={pick:[],own:''});
function load(){const Q={tool:'gemini',key:null,sheet:true};try{const j=JSON.parse(localStorage.getItem(KEY))||{};if(TOOLS[j.tool])Q.tool=j.tool;if(j.key===0||j.key===1)Q.key=j.key;if(j.sheet===false)Q.sheet=false;
  FIELDS.forEach(f=>{const v=j[f.id];if(v&&Array.isArray(v.pick))Q[f.id]={pick:v.pick.filter(i=>f.list[i]),own:String(v.own||'').slice(0,40)}})}catch(e){}
  if(!Q.side)Q.side={pick:[0],own:''};return Q}
function save(Q){try{localStorage.setItem(KEY,JSON.stringify(Q))}catch(e){}}
function toggle(Q,f,i){const c=cell(Q,f),at=c.pick.indexOf(i);if(at>=0)c.pick.splice(at,1);else{if(f.many){if(c.pick.length>=f.many)c.pick.shift();c.pick.push(i)}else c.pick=[i]}}
/* full이면 주문서에 쓰는 자세한 말 */
function val(Q,f,full){const c=Q[f.id];if(!c)return '';const a=c.pick.map(i=>{const n=f.list[i];return Array.isArray(n)?n[full?1:0]:n}),o=c.own.trim();
  if(o){if(!f.many)return o;a.push(o)}return a.join(', ')}
const F=id=>FIELDS.find(f=>f.id===id);
/* 초록 캐릭터면 배경을 분홍으로 골라 줘요. 직접 고르면 그대로 */
function key(Q){if(Q.key===0||Q.key===1)return Q.key;const t=FIELDS.map(f=>val(Q,f)).join(' ');return /초록|연두|녹색|민트|공룡|개구리|선인장|거북|나뭇잎|무지개|슬라임/.test(t)?1:0}
const g=(Q,id)=>val(Q,F(id),true);
const pose=(Q,did)=>{const s=g(Q,'side')||'오른쪽을 보고';return /(보고|으로)$/.test(s)?s+' '+did:s+' 보는 방향으로 '+did};
function lines(Q){const hold=g(Q,'hold');return [
  '캐릭터: '+[g(Q,'mood'),g(Q,'who')||'(누구인지 골라요)'].filter(Boolean).join(' ')+(g(Q,'role')?' (게임 속 역할: '+g(Q,'role')+')':''),
  g(Q,'wear')&&'옷과 꾸미기: '+g(Q,'wear'),hold&&(hold==='빈손'?'손에는 아무것도 들지 않음':'손에 든 것: '+hold),g(Q,'color')&&'주로 쓰는 색: '+g(Q,'color'),'그림체: '+(g(Q,'style')||'(그림체를 골라요)')].filter(Boolean)}
const back=Q=>'- 배경은 '+KEYS[key(Q)]+' 한 가지 색으로 꽉 채우기\n- 배경에 무늬, 그림자, 바닥, 글씨는 넣지 않기\n- 캐릭터에는 배경과 같은 색을 쓰지 않기';
const rules=Q=>'- 캐릭터는 하나만, 머리부터 발끝까지 잘리지 않게\n'+back(Q);
function short(Q,did){const hold=g(Q,'hold'),s=val(Q,F('style'));return [[g(Q,'mood'),g(Q,'who')||'(누구인지 골라요)'].filter(Boolean).join(' '),g(Q,'role')&&'게임 '+g(Q,'role'),g(Q,'wear'),hold&&(hold==='빈손'?'빈손':'손에 '+hold),g(Q,'color')&&g(Q,'color')+' 위주',(s||'(그림체를 골라요)')+' 그림체',pose(Q,did),'캐릭터 하나, 머리부터 발끝까지 전신',(key(Q)?'진한 분홍색':'밝은 연두색')+' 단색 배경, 글씨와 그림자 없음'].filter(Boolean).join(', ')}
/* 동작 여러 개를 한 장에 */
const did=id=>id==='stand'?'편하게 서 있는 모습':MOVES[id][0];
function sheet(Q,k){const L=SHEETS[k],n=L.length,first=k==='a';
  if(Q.tool==='canva'){const s=val(Q,F('style'));return ['똑같은 '+[g(Q,'mood'),g(Q,'who')||'(누구인지 골라요)'].filter(Boolean).join(' ')+' 캐릭터 '+n+'개를 한 줄로 나란히 그린 게임 동작 모음',g(Q,'wear'),g(Q,'hold')&&(g(Q,'hold')==='빈손'?'빈손':'손에 '+g(Q,'hold')),g(Q,'color')&&g(Q,'color')+' 위주',(s||'(그림체를 골라요)')+' 그림체',pose(Q,'왼쪽부터 '+L.map(i=>i==='stand'?'서기':MOVES[i][1]).join(' / ')),'서로 닿지 않게 띄우기, 전신',(key(Q)?'진한 분홍색':'밝은 연두색')+' 단색 배경, 글씨와 그림자 없음'].filter(Boolean).join(', ')}
  return (first?'게임에 쓸 캐릭터의 동작 '+n+'개를 그림 한 장에 그려 줘.\n\n'+lines(Q).join('\n'):'이 캐릭터를 똑같이 그려서, 새 동작 '+n+'개를 그림 한 장에 그려 줘.')
   +'\n\n똑같은 캐릭터를 왼쪽부터 한 줄로 나란히 '+n+'번 그려 줘. 모두 '+pose(Q,'있어').replace(/ 있어$/,' 있어.')+'\n'+L.map((i,x)=>(x+1)+'번째: '+did(i)).join('\n')
   +'\n\n꼭 지켜 줘.\n- '+NUM[n]+' 그림 모두 얼굴, 옷, 색, 그림체, 크기가 똑같게\n- 캐릭터끼리 닿지 않게 넓게 띄우고, 가로로 긴 그림으로\n- 모두 머리부터 발끝까지 잘리지 않게\n- 칸을 나누는 선과 숫자는 넣지 않기\n'+back(Q)}
function order(Q){if(Q.sheet)return sheet(Q,'a');if(Q.tool==='canva')return short(Q,'서 있는 모습');
  return '게임에 쓸 캐릭터 그림을 그려 줘.\n\n'+lines(Q).join('\n')+'\n자세: '+pose(Q,'서 있는 모습')+'\n\n꼭 지켜 줘.\n'+rules(Q)}
function orderMove(Q,id){const m=MOVES[id];if(Q.tool==='canva')return short(Q,m[1]);
  return '이 캐릭터를 똑같이 다시 그려 줘. 얼굴, 옷, 색, 그림체, 크기는 바꾸지 말고 자세만 바꿔 줘.\n\n새 자세: '+pose(Q,m[0])+'\n\n꼭 지켜 줘.\n'+rules(Q)}
const rnd=n=>Math.floor(Math.random()*n);
function dice(Q){FIELDS.forEach(f=>{if(f.id==='side')return;Q[f.id]={pick:[rnd(f.list.length)],own:''}})}
function clear(Q){FIELDS.forEach(f=>{Q[f.id]={pick:f.id==='side'?[0]:[],own:''}});Q.key=null}
return {FIELDS,TOOLS,SHEETS,NAME,sheet,load,save,toggle,val,key,order,orderMove,dice,clear};
})();
