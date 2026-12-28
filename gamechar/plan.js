/* 게임마다 필요한 그림과 AI 주문서.
   새 게임은 GAMES에 하나 더 넣고 games.js에 규칙을 써요. 카드 낱말은 DECKS에, 그림체는 STYLES에 더하면 돼요. */
window.PLAN=(function(){
/* slots: hero=내 캐릭터 동작(한 장에 나란히 받아 잘라요), thing=소품, bg=배경. rig=그림이 없을 때 견본이 할 동작 */
const GAMES=[
 {id:'jump',name:'점프해서 피하기',say:'저절로 달려요. 장애물이 오면 뛰어넘어요.',side:'오른쪽을 보고 있는 옆모습',tip:'스페이스나 위쪽 화살표로 뛰어요. 10개를 넘으면 성공!',pad:['jump'],slots:[
  {id:'run1',kind:'hero',name:'달리기 1',did:'한쪽 다리를 앞으로 크게 뻗고 달리는 모습',rig:'walk1'},
  {id:'run2',kind:'hero',name:'달리기 2',did:'두 다리가 가운데에서 엇갈리며 달리는 모습',rig:'walk2'},
  {id:'jump',kind:'hero',name:'점프',did:'무릎을 굽히고 공중에 높이 뛴 모습',rig:'jump'},
  {id:'hurt',kind:'hero',name:'부딪힘',did:'장애물에 부딪혀 뒤로 휘청이며 아파하는 모습',rig:'hurt'},
  {id:'block',kind:'thing',name:'장애물',ask:'뛰어넘을 장애물',ideas:['뾰족한 선인장','굴러오는 눈덩이','쌓아 둔 책 더미','화난 고슴도치','엎어진 우유갑','커다란 버섯']},
  {id:'bg',kind:'bg',name:'배경',ask:'옆으로 달려가는 게임의 배경, 아래쪽은 평평한 길',ideas:['해 질 무렵 시골길','과자로 만든 마을','비 갠 학교 운동장','눈 내리는 숲길','달 표면']}]},
 {id:'catch',name:'떨어지는 것 받기',say:'좌우로 움직여 받을 것만 받아요.',side:'정면을 보고 있는 모습',tip:'왼쪽·오른쪽 화살표로 움직여요. 12개를 받으면 성공!',pad:['left','right'],slots:[
  {id:'ready',kind:'hero',name:'받을 준비',did:'두 손을 위로 벌려 받을 준비를 하는 모습',rig:'stand'},
  {id:'yum',kind:'hero',name:'받았다!',did:'활짝 웃으며 기뻐하는 모습',rig:'win'},
  {id:'oops',kind:'hero',name:'앗!',did:'잘못 받아서 눈을 질끈 감고 놀란 모습',rig:'hurt'},
  {id:'good',kind:'thing',name:'받을 것',ask:'받으면 점수를 얻는 물건',ideas:['김이 나는 붕어빵','반짝이는 별','잘 익은 사과','노란 유자','작은 선물 상자','도토리']},
  {id:'bad',kind:'thing',name:'피할 것',ask:'받으면 안 되는 물건',ideas:['심지에 불붙은 폭탄','냄새나는 양말','화난 벌','매운 고추','생선 가시']},
  {id:'bg',kind:'bg',name:'배경',ask:'하늘에서 물건이 떨어지는 게임의 배경, 아래쪽은 평평한 바닥',ideas:['가을 과수원','북적이는 시장 골목','구름 위 놀이터','캠핑장의 밤','빵집 앞마당']}]},
 {id:'maze',name:'미로 탈출',say:'쫓아오는 적을 피해 보물 3개를 모아요.',side:'정면을 보고 있는 모습',tip:'화살표로 움직여요. 보물 3개를 모두 모으면 성공!',pad:['left','right','up','down'],slots:[
  {id:'walk1',kind:'hero',name:'걷기 1',did:'왼발을 들고 앞으로 걷는 모습',rig:'walk1'},
  {id:'walk2',kind:'hero',name:'걷기 2',did:'오른발을 들고 앞으로 걷는 모습',rig:'walk2'},
  {id:'hurt',kind:'hero',name:'잡혔다!',did:'깜짝 놀라 두 손을 든 모습',rig:'hurt'},
  {id:'foe',kind:'thing',name:'쫓아오는 적',ask:'미로를 돌아다니는 적',ideas:['장난꾸러기 유령','졸린 경비 로봇','통통한 거미','화난 빗자루','젤리 괴물']},
  {id:'gem',kind:'thing',name:'보물',ask:'주인공이 모을 보물',ideas:['오래된 열쇠','빛나는 보석','황금 도장','비밀 편지','별사탕 병']},
  {id:'bg',kind:'bg',name:'바닥',ask:'위에서 내려다본 바닥, 무늬가 잔잔하고 밝은 것',ideas:['이끼 낀 돌바닥','모래사장','나무 마루','꽃잎이 떨어진 잔디','우주선 바닥']}]},
 {id:'shoot',name:'날아가며 쏘기',say:'위아래로 날며 다가오는 적을 맞혀요.',side:'오른쪽을 보고 있는 옆모습',tip:'위·아래 화살표로 날고 스페이스로 쏴요. 12번 맞히면 성공!',pad:['up','down','fire'],slots:[
  {id:'fly',kind:'hero',name:'날기',did:'몸을 앞으로 기울여 하늘을 나는 모습',rig:'jump'},
  {id:'fire',kind:'hero',name:'쏘기',did:'날면서 한 팔을 앞으로 뻗어 필살기를 쏘는 모습',rig:'attack'},
  {id:'hurt',kind:'hero',name:'맞았다!',did:'날다가 부딪혀 휘청이며 아파하는 모습',rig:'hurt'},
  {id:'shot',kind:'thing',name:'필살기',ask:'오른쪽으로 날아가는 필살기 공격 하나',ideas:['꼬리가 달린 불덩이','별 모양 빛','물방울 세 개','회전하는 붕어빵','무지개 광선 공']},
  {id:'foe',kind:'thing',name:'적',ask:'왼쪽을 보고 날아오는 적',ideas:['심술궂은 먹구름','날개 달린 문어','고장 난 드론','화난 풍선','졸린 박쥐']},
  {id:'bg',kind:'bg',name:'배경',ask:'하늘을 나는 게임의 배경, 가운데가 비어 있어 잘 보이는 것',ideas:['노을 진 하늘','별이 많은 우주','바닷속','구름 위 성','비 오는 도시']}]},
];
/* 카드 세 벌: 성격 + 하는 일 + 무엇 */
const DECKS=[
 {id:'mood',name:'어떤',list:['겁이 많은','자꾸 조는','잘난 척하는','눈물이 많은','늘 배고픈','길을 잘 잃는','칭찬에 약한','너무 느긋한','화를 못 참는','비밀이 많은','부끄럼 타는','승부욕이 센','뭐든 모으는','춤을 못 멈추는','거짓말을 못 하는','깜빡깜빡 잊는','의심이 많은','뒤끝이 긴','엄청 깔끔한','허세 부리는']},
 {id:'job',name:'무슨 일을 하는',list:['닌자','탐정','요리사','택배 기사','우주 비행사','마법사','소방관','해적','기사','도서관 사서','축구 선수','발명가','의사','왕','도둑','래퍼','농부','경비원','사진작가','용 조련사']},
 {id:'what',name:'누구',list:['붕어빵','지우개','양말 한 짝','선인장','우유갑','두부','문어','달팽이','먹구름','로봇 청소기','감자','나무늘보','연필깎이','달걀프라이','고양이','펭귄','찐빵','대걸레','화분','눈사람','김밥','복어','전등','호박','도깨비','두더지','시계','개구리','만두','외계인']},
];
const STYLES=[['클레이','말랑한 점토로 빚은 클레이 인형'],['굵은 테두리 만화','굵은 테두리에 색이 또렷한 2D 만화'],['도트 그림','옛날 게임 같은 도트(픽셀 아트)'],['종이 오리기','색종이를 오려 겹친 종이 공예'],['색연필','색연필로 칠한 손그림'],['3D 장난감','동글동글한 3D 장난감'],['뜨개 인형','털실로 뜬 뜨개 인형']];
const KEYS=['밝은 연두색(#00FF00)','진한 분홍색(#FF00FF)'],KS=['밝은 연두색','진한 분홍색'];
const TOOLS={gemini:{name:'제미나이',url:'https://gemini.google.com/app'},canva:{name:'캔바 매직 미디어',url:'https://www.canva.com/'}};
const WAYS=['own','cards','doodle'];
const KEY='mk-gamechar-ai-v2',txt=(v,n)=>String(v||'').slice(0,n);
const game=Q=>GAMES.find(g=>g.id===Q.game)||GAMES[0];
function load(){const Q={game:'jump',way:'cards',tool:'gemini',key:null,cards:['','',''],power:'',desc:'',style:0,styleOwn:'',what:{}};
  try{const j=JSON.parse(localStorage.getItem(KEY))||{};if(GAMES.some(g=>g.id===j.game))Q.game=j.game;if(WAYS.includes(j.way))Q.way=j.way;if(TOOLS[j.tool])Q.tool=j.tool;if(j.key===0||j.key===1)Q.key=j.key;
    if(Array.isArray(j.cards))Q.cards=[0,1,2].map(i=>txt(j.cards[i],20));Q.power=txt(j.power,30);Q.desc=txt(j.desc,60);Q.styleOwn=txt(j.styleOwn,40);if(STYLES[j.style])Q.style=j.style;
    if(j.what)GAMES.forEach(g=>g.slots.forEach(s=>{const k=g.id+':'+s.id;if(j.what[k])Q.what[k]=txt(j.what[k],40)}))}catch(e){}
  return Q}
const save=Q=>{try{localStorage.setItem(KEY,JSON.stringify(Q))}catch(e){}};
const who=Q=>Q.way==='cards'?Q.cards.map(c=>c.trim()).filter(Boolean).join(' '):Q.desc.trim();
const style=Q=>Q.styleOwn.trim()||STYLES[Q.style][1];
/* 초록 캐릭터면 분홍 배경으로. green은 넣은 캐릭터 그림에 초록이 많은지 */
const key=(Q,green)=>Q.key===0||Q.key===1?Q.key:green||/초록|연두|녹색|민트|선인장|개구리|공룡|애벌레|나뭇잎/.test(who(Q))?1:0;
const back=k=>'- 배경은 '+KEYS[k]+' 한 가지 색으로 꽉 채우기\n- 배경에 무늬, 그림자, 바닥, 글씨는 넣지 않기\n- 그림에는 배경과 같은 색을 쓰지 않기';
const N={2:'두',3:'세',4:'네'};
/* 캐릭터 한 장 */
function base(Q,green){const k=key(Q,green),w=who(Q);
  if(Q.way==='doodle')return '올린 사진은 내가 직접 그린 낙서야. 이 낙서를 게임 캐릭터로 바꿔 줘.\n\n'+(w?'낙서 설명: '+w+'\n':'')+'그림체: '+style(Q)+'\n\n꼭 지켜 줘.\n- 낙서의 모양과 비율, 삐뚤빼뚤한 개성을 그대로 살리기\n- 내가 그리지 않은 눈, 팔, 장식을 마음대로 더하지 않기\n- 캐릭터는 하나만, 머리부터 발끝까지 잘리지 않게\n'+back(k);
  if(Q.way==='own')return '올린 그림에서 캐릭터는 그대로 두고 배경만 바꿔 줘.\n\n꼭 지켜 줘.\n- 캐릭터의 모양, 색, 표정은 바꾸지 않기\n'+back(k);
  const c=w||'(카드를 먼저 뒤집어요)',p=Q.power.trim();
  if(Q.tool==='canva')return [c+' 캐릭터',p&&"필살기 '"+p+"'가 떠오르는 소품 하나",style(Q),'정면을 보고 서 있는 모습','캐릭터 하나, 머리부터 발끝까지 전신',KS[k]+' 단색 배경, 글씨와 그림자 없음'].filter(Boolean).join(', ');
  return '게임에 쓸 캐릭터를 하나 그려 줘.\n\n캐릭터: '+c+(p?"\n필살기: "+p+' (떠오르는 소품이나 무늬를 하나만 넣어 줘)':'')+'\n그림체: '+style(Q)+'\n자세: 정면을 보고 편하게 서 있는 모습\n\n꼭 지켜 줘.\n- 작게 줄여도 누구인지 알아볼 수 있게 모양을 단순하게\n- 캐릭터는 하나만, 머리부터 발끝까지 잘리지 않게\n'+back(k)}
/* 동작 여러 개를 한 장에 */
function sheet(Q,green){const g=game(Q),L=g.slots.filter(s=>s.kind==='hero'),n=L.length,k=key(Q,green);
  if(Q.tool==='canva')return ['똑같은 '+(who(Q)||'(캐릭터를 한 줄로 설명해요)')+' 캐릭터 '+n+'개를 한 줄로 나란히',style(Q),g.side,'왼쪽부터 '+L.map(s=>s.did).join(' / '),'서로 닿지 않게, 전신',KS[k]+' 단색 배경, 글씨와 그림자 없음'].join(', ');
  return '올린 그림 속 캐릭터를 똑같이 그려서, 게임 동작 '+n+'개를 그림 한 장에 그려 줘.\n\n캐릭터를 왼쪽부터 한 줄로 나란히 '+n+'번 그려 줘. 모두 '+g.side+'이야.\n'+L.map((s,i)=>(i+1)+'번째: '+s.did).join('\n')
   +'\n\n꼭 지켜 줘.\n- '+N[n]+' 그림 모두 얼굴, 옷, 색, 그림체, 크기가 똑같게\n- 캐릭터끼리 닿지 않게 넓게 띄우고, 가로로 긴 그림으로\n- 모두 머리부터 발끝까지 잘리지 않게\n- 칸을 나누는 선과 숫자는 넣지 않기\n'+back(k)}
/* 칸 하나 */
function slot(Q,s,green){const g=game(Q),k=key(Q,green),w=(Q.what[g.id+':'+s.id]||'').trim(),cv=Q.tool==='canva';
  if(s.kind==='hero')return cv?[(who(Q)||'(캐릭터를 한 줄로 설명해요)')+' 캐릭터',style(Q),g.side,s.did,'캐릭터 하나, 전신',KS[k]+' 단색 배경, 글씨와 그림자 없음'].join(', ')
   :'올린 그림 속 캐릭터를 똑같이 그리고 자세만 바꿔 줘.\n\n새 자세: '+s.did+'\n방향: '+g.side+'\n\n꼭 지켜 줘.\n- 얼굴, 옷, 색, 그림체는 바꾸지 않기\n- 캐릭터는 하나만, 머리부터 발끝까지 잘리지 않게\n'+back(k);
  const what=w||'(무엇인지 위에 써요)';
  if(s.kind==='bg')return cv?[what,s.ask,style(Q),'가로로 긴 그림, 캐릭터와 글씨 없음'].join(', ')
   :'게임 배경 그림을 그려 줘.\n\n장소: '+what+'\n쓰임: '+s.ask+'\n그림체: 올린 캐릭터와 잘 어울리는 같은 느낌\n\n꼭 지켜 줘.\n- 16:9로 가로로 긴 그림\n- 캐릭터, 사람, 글씨는 넣지 않기\n- 캐릭터가 잘 보이게 색을 조금 연하게';
  return cv?[what,s.ask,style(Q),'하나만, 잘리지 않게',KS[k]+' 단색 배경, 글씨와 그림자 없음'].join(', ')
   :'게임에 쓸 '+s.name+' 그림을 그려 줘.\n\n무엇: '+what+'\n쓰임: '+s.ask+'\n그림체: 올린 캐릭터와 같은 그림체\n\n꼭 지켜 줘.\n- 하나만, 가운데에 크게, 잘리지 않게\n- 작게 줄여도 알아볼 수 있게 단순하게\n'+back(k)}
return {GAMES,DECKS,STYLES,TOOLS,game,load,save,who,key,base,sheet,slot};
})();
