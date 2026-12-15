/* 우리 고장 AI 미술관: 작품 주문서 만들기
   나는야 캐릭터 디자이너(designer/maker.js)와 같은 짜임. 고장 예시는 towns.js에 있어요. */
(function(){
const TOWNS=window.TOWNS,ANY=window.TOWN_ANY;
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ===== 고르는 예시 ===== */
const SEASONS=['봄','여름','가을','겨울'];
const TIMES=[['해 뜨는 아침','해가 막 떠오르는 맑은 아침'],['맑은 낮','햇살이 밝은 맑은 낮'],['노을 지는 저녁','하늘이 붉게 물든 노을 지는 저녁'],['별이 빛나는 밤','달과 별이 빛나는 밤']];
const STORIES=[
  ['가족 나들이','가족이 함께 나들이하는 모습'],
  ['친구들과 뛰노는','친구들이 함께 뛰놀며 웃는 모습'],
  ['축제를 즐기는','사람들이 모여 축제를 즐기는 모습'],
  ['고요한 풍경','사람 없이 고요하고 아름다운 풍경'],
  ['옛날 모습','수백 년 전 조선 시대 사람들이 살던 옛날 모습'],
  ['100년 뒤 미래','100년 뒤 미래 기술이 더해진 모습'],
  ['동물 친구들','동물 친구들이 사람처럼 살아가는 모습'],
];
const STYLE_GROUPS=[
  {g:'우리 옛 그림',items:[
    ['진경산수화','정선의 진경산수화처럼 실제 풍경을 힘찬 먹선과 옅은 색으로 그린 한국 전통 산수화'],
    ['풍속화','김홍도의 풍속화처럼 사람들의 생활 모습을 정겨운 먹선과 옅은 색으로 그린 그림'],
    ['민화','한국 전통 민화 느낌, 한지 바탕, 오방색, 부드러운 먹선'],
    ['수묵 담채화','먹의 번짐과 붓 터치에 옅은 색을 더한 수묵 담채화'],
    ['목판화','나무에 새겨 찍은 듯한 굵은 선의 목판화']]},
  {g:'서양 명화',items:[
    ['고흐','빈센트 반 고흐처럼 소용돌이치는 굵은 붓 터치와 강렬한 색의 유화'],
    ['모네','클로드 모네처럼 빛과 색이 부드럽게 어우러진 인상주의 그림'],
    ['쇠라 점묘화','조르주 쇠라처럼 작은 색 점을 촘촘히 찍어 완성한 점묘화'],
    ['클림트','구스타프 클림트처럼 금빛 장식 무늬가 가득한 그림'],
    ['세잔','폴 세잔처럼 풍경을 단단한 도형과 색 면으로 나누어 그린 그림'],
    ['마티스 종이 오리기','앙리 마티스의 종이 오리기처럼 단순한 모양과 선명한 색 면']]},
  {g:'그리기 재료',items:[
    ['수채화','맑고 부드럽게 번지는 수채화'],
    ['크레파스','크레파스로 그린 듯한 거친 질감의 따뜻한 그림'],
    ['색연필','색연필로 꼼꼼히 칠한 부드러운 그림'],
    ['유화','붓 자국이 두껍게 살아 있는 유화'],
    ['파스텔','가루가 번진 듯 부드러운 파스텔 그림']]},
  {g:'요즘 그림',items:[
    ['동화책 삽화','따뜻한 동화책 속 삽화'],
    ['애니메이션 배경','따뜻한 색감의 손그림 애니메이션 영화 배경'],
    ['3D 미니어처','작은 장난감 마을처럼 보이는 3D 미니어처 디오라마'],
    ['그림지도','하늘에서 내려다본 귀여운 그림지도'],
    ['픽셀아트','옛날 게임 같은 픽셀 아트'],
    ['팝아트','굵은 선과 강한 색, 점무늬의 팝아트']]},
];
const STYLES=STYLE_GROUPS.flatMap((g,gi)=>g.items.map(it=>[it[0],it[1],gi]));
const MOODS=['따뜻하고 포근한','밝고 활기찬','신비롭고 꿈같은','평화롭고 고요한','웅장하고 멋진','정겹고 그리운'];
const COLORS=[['빨강','#D9443A'],['주황','#F08A2E'],['노랑','#F5C935'],['연두','#9ACD4C'],['초록','#2E9E6B'],['하늘','#6CC3EE'],['파랑','#2F6BC4'],['보라','#8A5CC7'],['분홍','#F08BB0'],['갈색','#946543'],['금색','linear-gradient(135deg,#8C6526,#E2C27A,#8C6526)'],['흑백','linear-gradient(90deg,#222 50%,#fff 50%)']];
const LAYOUTS=[
  ['가로 풍경화','가로로 넓게 펼쳐진 풍경화 한 장.'],
  ['세로 관광 포스터','우리 고장을 알리는 세로 관광 포스터. 맨 위에 작품 제목을 한글로 크게 넣어 줘.'],
  ['그림엽서','가장자리에 하얀 여백이 있는 가로 그림엽서 한 장.'],
  ['미술관 액자','미술관 하얀 벽에 금색 액자로 걸린 그림. 액자 속 그림이 화면을 거의 가득 채우게.'],
];
const POSTER=1;
const TIPS=[
  ['고장 이름은 정확하게','AI는 "우리 동네"가 어딘지 몰라요. 시·군 이름까지 써요.','우리 동네 그려 줘','충청남도 아산시','1'],
  ['AI가 모르는 곳은 설명하기','작은 장소는 AI가 잘 몰라요. 어떻게 생겼는지 같이 알려 줘요.','외암민속마을','초가집과 돌담길이 이어진 옛 마을','2'],
  ['계절과 때를 정하기','같은 곳도 계절과 시간에 따라 전혀 다른 그림이 돼요.','예쁜 풍경','가을, 노을 지는 저녁','3'],
  ['누가 무엇을 하는지','그림 속 이야기가 있으면 보는 사람이 오래 머물러요.','사람들','가족이 은행나무길을 걷는 모습','3'],
  ['화가의 붓을 빌리기','"멋있게" 대신 화풍을 콕 집어요.','멋있게 그려 줘','고흐처럼 소용돌이 붓 터치','4'],
  ['한 번에 끝내지 않기','처음 그림은 연습이에요. 고칠 점을 하나씩 이어서 부탁해요.','다 마음에 안 들어, 다시!','은행나무를 더 크게 그려 줘','고치기'],
];
const SAYS=[['point','하나씩 고를 때마다 주문서가 써져요.'],['painting','어떤 고장이 그려질까요?'],['painting','장면이 보이기 시작해요.'],['clap','멋진 작품이 되겠어요!'],['clap','거의 다 왔어요!'],['shout','완성! 복사해서 그림 AI에게 부탁해요.']];
const SVG=p=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">'+p+'</svg>';
const IC_COPY=SVG('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>');
const IC_SAVE=SVG('<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>');
const IC_RESET=SVG('<path d="M4 12a8 8 0 1 0 3-6.2"/><path d="M4 4v5h5"/>');

/* ===== 화면 만들기 ===== */
const lines=a=>'<ol class="lines">'+a.map(t=>'<li>'+t+'</li>').join('')+'</ol>';
const DECO={1:'assets/map',2:'../assets/icons/deco/gate',3:'../assets/icons/deco/plum-branch',4:'assets/brush',5:'assets/palette',6:'../assets/icons/deco/scroll-brush'};
const step=(n,id,title,opt,hint,body)=>'<article class="step" id="'+id+'"><div class="shead"><span class="num">'+n+'</span><h2>'+title+'</h2>'+(DECO[n]?'<img class="deco" src="'+DECO[n]+'.webp" alt="">':'')+(opt?'<span class="opt">'+opt+'</span>':'')+'</div>'+lines(hint)+body+'</article>';
const own=(id,ph,max,hidden,label)=>'<div class="own"'+(hidden?' hidden':'')+' id="'+id+'Box">'+(label?'<label for="'+id+'">'+label+'</label>':'')+'<input id="'+id+'" maxlength="'+max+'" placeholder="'+esc(ph)+'" aria-label="'+(label||'직접 쓰기')+'"></div>';

$('maker').innerHTML=
'<section class="tips" id="tips"><div class="wrap"><div class="phead"><img src="assets/point.webp" alt=""><div><h2>작품 주문서 잘 쓰는 비법</h2><p>AI 화가는 내가 쓴 만큼만 그려요. 설계하기 전에 여섯 가지 비법을 먼저 알아 둬요.</p></div></div>'
 +'<div class="tipgrid">'+TIPS.map((t,i)=>'<div class="tip"><div class="th"><span class="tn">비법 '+(i+1)+'</span><span class="tw">'+(t[4]==='고치기'?'고치기에서 써요':t[4]+'번 단계에서 써요')+'</span></div><h3>'+t[0]+'</h3><p>'+t[1]+'</p><div class="ex"><div class="bad"><b>✕</b>'+esc(t[2])+'</div><div class="good"><b>○</b>'+esc(t[3])+'</div></div></div>').join('')+'</div>'
 +'<div class="tipgo"><a class="btn red" href="#make">비법 알았어요, 설계 시작! <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v9M4 8.5l4 4 4-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></a></div>'
 +'<div class="knotline" aria-hidden="true"><img src="../assets/icons/deco/flower-knot.webp" alt=""><img src="../assets/icons/deco/obang-flower.webp" alt=""><img src="../assets/icons/deco/flower-knot.webp" alt=""></div>'
 +'</div></section>'
+'<div class="wrap main" id="make"><div class="steps">'
 +step(1,'s1','우리 고장 고르기','꼭 골라요',['우리 고장 카드를 눌러요.','없으면 다른 고장을 눌러 직접 써요.'],'<div class="towns" id="towns"></div>'+own('townOwn','예: 경기도 수원시, 제주특별자치도 서귀포시',30,true,'고장 이름'))
 +step(2,'s2','무엇을 그릴까요?','2개까지',['묶음을 눌러 그릴 곳을 골라요.','두 곳을 고르면 한 그림에 같이 그려요.'],'<div class="tabs" role="tablist" id="ptabs"></div><div class="chips" id="places"></div><div class="picked" id="picked"></div><div class="placeinfo" id="placeinfo"></div>'
   +'<div class="sub">목록에 없는 곳 <small>직접 써요</small></div>'+own('placeOwn','예: 우리 학교 앞 벚꽃길',30,false,'그릴 곳')+'<div class="own descbox" id="placeDescBox"><label for="placeDesc">생김새</label><textarea id="placeDesc" rows="2" maxlength="80" placeholder="예: 학교 정문부터 분홍 벚나무가 양쪽으로 늘어선 길" aria-label="생김새"></textarea></div>')
 +step(3,'s3','계절, 때, 장면 이야기','',['계절과 때를 하나씩 골라요.','그림 속 이야기를 하나 골라요.'],'<div class="sub">계절</div><div class="chips" id="seasons"></div><div class="sub">때</div><div class="chips" id="times"></div><div class="sub">장면 이야기</div><div class="chips" id="stories"></div>'+own('storyOwn','예: 할머니와 손잡고 장에 가는 모습',40,true))
 +step(4,'s4','화풍 고르기','꼭 골라요',['묶음을 눌러 화풍을 하나 골라요.','같은 곳도 화풍마다 전혀 달라져요.'],'<div class="tabs" role="tablist" id="stabs"></div><div class="chips" id="styles"></div><p class="picked" id="stylePicked"></p>'+own('styleOwn','예: 판화, 모자이크, 우리 반 친구 그림체',30,false,'직접 쓰기'))
 +step(5,'s5','분위기와 색','',['분위기를 하나 골라요.','대표 색은 2개까지 골라요.'],'<div class="sub">분위기</div><div class="chips" id="moods"></div><div class="sub">대표 색 <small>2개까지</small></div><div class="chips" id="colors"></div>'+own('colorOwn','예: 은행잎 노랑과 하늘색',30,false,'직접 쓰기'))
 +step(6,'s6','작품 제목과 그림 모양','',['작품 제목을 지어요.','어떤 모양으로 받을지 골라요.'],'<div class="sub">작품 제목 <small>비워 두면 AI가 지어 줘요</small></div><div class="own" style="margin-top:0"><input id="title" maxlength="20" placeholder="예: 노란 터널을 걷는 오후" aria-label="작품 제목"></div><p class="lenwarn" id="lenwarn"></p><div class="sub">그림 모양</div><div class="chips" id="layouts"></div>'+own('layoutOwn','예: 둥근 접시 위에 그린 그림',40,true)+'<div class="sub">나의 아이디어 <small>꼭 넣고 싶은 모습</small></div><div class="own" style="margin-top:0"><textarea id="idea" rows="2" maxlength="120" placeholder="예: 하늘에 연이 날고, 강물에 은행잎이 떠내려가요." aria-label="나의 아이디어"></textarea></div>')
+'</div>'
+'<aside class="side" id="order" aria-label="작품 주문서"><div class="order">'
 +'<div class="otop"><img id="face" src="assets/point.webp" alt=""><div><h2>작품 주문서</h2><p id="say">'+SAYS[0][1]+'</p></div><span class="seal">주문</span></div>'
 +'<div class="bar"><div class="lbl"><span>나의 작품 설계</span><b id="cnt">0 / 6</b></div><div class="track"><i id="fill"></i></div></div>'
 +'<div class="prompt" id="prompt" aria-live="polite"></div>'
 +'<div class="actions"><button class="btn red big" id="copy" type="button" disabled>'+IC_COPY+'<span>주문서 복사하기</span></button>'
 +'<button class="btn line" id="save" type="button">'+IC_SAVE+'글 파일로 저장</button><button class="btn line" id="reset" type="button">'+IC_RESET+'<span>처음부터 다시</span></button></div></div>'
 +'<div class="ais"><h3>그림 AI 열기</h3><div class="row"><a href="https://gemini.google.com/" target="_blank" rel="noopener">제미나이</a><a href="https://chatgpt.com/" target="_blank" rel="noopener">챗GPT</a><a href="https://www.bing.com/images/create" target="_blank" rel="noopener">빙 이미지</a></div>'
 +'<p>새 창에서 열려요. 선생님이 알려 준 앱을 써요. 빙 이미지는 긴 글이 다 안 들어가서 <button type="button" id="copyShort" style="border:0;background:none;padding:0;color:var(--blue);font-weight:700;text-decoration:underline;cursor:pointer">짧은 주문서 복사</button>를 써요.</p></div>'
+'</aside></div>'
+'<div class="knotline" aria-hidden="true"><img src="../assets/icons/deco/endless-knot.webp" alt=""><img src="../assets/icons/deco/flower-pattern.webp" alt=""><img src="../assets/icons/deco/endless-knot.webp" alt=""></div>'+'<section class="part fixp" id="fix"><div class="wrap"><div class="phead"><img src="assets/painting.webp" alt=""><div><h2>그림이 마음에 안 들 때</h2><p>처음부터 다시 하지 말고, 같은 대화창에 고치는 말을 이어서 보내요. 눌러서 복사해요.</p></div></div><div class="fixes" id="fixes"></div>'
 +'<p class="note">그림 AI는 선생님과 함께, 선생님이 정해 준 계정으로 써요. 하루에 만들 수 있는 그림 수가 정해져 있으니 한 번에 한 가지씩 부탁해요.</p></div></section>'
+'<section class="part up" id="upload"><div class="lamps" aria-hidden="true"><img src="../assets/icons/deco/red-lantern.webp" alt=""><img src="../assets/icons/deco/square-lantern.webp" alt=""></div><div class="wrap"><div class="phead"><img src="assets/masterpiece.webp" alt=""><div><h2>우리 반 미술관에 걸기</h2><p>완성한 작품을 패들렛 미술관에 걸어요. 친구 작품에는 감상평을 댓글로 남겨요.</p></div></div>'
 +'<div class="upgrid"><div class="upcard"><h3>올리는 순서</h3><p>그림이 완성되면 아래 순서대로 올려요.</p><ol class="howto">'
  +'<li><b>그림 내려받기</b><span>그림 AI에서 그림을 누르고 <em>다운로드</em> 버튼으로 저장해요.</span></li>'
  +'<li><b>작품 설명 복사하기</b><span>아래 버튼을 누르면 작품 설명판 글이 복사돼요. <em>작품 설명</em>은 내 말로 써요.</span><div class="slot"><div class="sl"><b>작품 설명판</b><button type="button" id="cpPost" disabled>복사</button></div><pre id="postOut"></pre></div></li>'
  +'<li><b>패들렛 열고 <em>+</em> 누르기</b><span>제목 칸에 <em>작품 제목과 내 이름</em>을 쓰고, 본문에 복사한 글을 붙여 넣어요.</span></li>'
  +'<li><b>그림 넣고 게시하기</b><span>패들렛의 <em>업로드</em> 버튼으로 그림을 올리고 <em>게시</em>를 눌러요.</span></li>'
 +'</ol></div><div class="upcard upgo"><div class="upface"><img src="assets/landscape.webp" alt=""><div><b>우리 반 AI 미술관</b><span>버튼을 누르면 선생님이 열어 둔 오늘의 패들렛이 새 창에서 열려요.</span></div></div>'
  +'<a class="btn red pad" id="padGo" href="#" target="_blank" rel="noopener" aria-disabled="true">미술관에 작품 걸기</a><p class="upstate" id="padState"></p>'
  +'<div class="roomin" id="roomIn"><label for="roomNum">선생님이 알려 준 <b>미술관 번호</b></label><div class="rrow"><input id="roomNum" inputmode="numeric" maxlength="6" placeholder="6자리 숫자" autocomplete="off"><button class="btn line" type="button" id="roomGo">들어가기</button></div><p class="terr" id="roomErr"></p></div>'
  +'<div class="ufoot"><button class="tset" type="button" id="roomChange" hidden>미술관 번호 바꾸기</button><button class="tset" type="button" id="tOpen">선생님 칸</button></div></div></div></div></section>'
+'<dialog class="tdlg tch" id="tDlg" aria-labelledby="tTitle"><div class="th"><h3 id="tTitle">선생님 칸</h3><button type="button" id="tClose" aria-label="닫기">×</button></div><div class="tb">'
 +'<div id="tLogin"><p>선생님 이름과 비밀번호로 우리 반 미술관을 열어요. 같은 이름과 비밀번호면 어느 컴퓨터에서나 같은 미술관이 열려요.</p>'
  +'<input id="tName" placeholder="선생님 이름 (예: 묵은지 선생님)" autocomplete="off"><input id="tPw" type="password" placeholder="비밀번호 (4글자 이상)" autocomplete="new-password" style="margin-top:8px">'
  +'<label class="tkeep"><input type="checkbox" id="tKeep" checked> 이 컴퓨터에서 기억하기</label><p class="terr" id="tErr"></p>'
  +'<div class="trow"><button class="btn red" type="button" id="tLog">미술관 열기</button></div></div>'
 +'<div id="tMain" hidden><div class="tnum"><span>미술관 번호</span><b id="tNum"></b><em>학생들에게 이 번호를 알려 주세요</em></div>'
  +'<div class="trow"><button class="btn line" type="button" id="tLink">학생용 주소 복사</button><button class="btn line" type="button" id="tOut">선생님 칸 나가기</button></div>'
  +'<h4>패들렛 넣기</h4><div class="tadd"><input id="tLabel" placeholder="이름 (예: 6-2)" maxlength="20" autocomplete="off"><input id="tUrl" type="url" inputmode="url" placeholder="https://padlet.com/..." aria-label="패들렛 주소" autocomplete="off"><button class="btn red" type="button" id="tSave">넣기</button></div><p class="terr" id="tMsg"></p>'
  +'<h4>내 패들렛</h4><p>학생들에게 열어 줄 패들렛의 <b>지금 열기</b>를 누르면 학생 화면 버튼이 바로 바뀌어요.</p><ul class="tpads" id="tPads"></ul></div>'
 +'</div></dialog>';

/* ===== 상태 ===== */
const FRESH=()=>({town:null,places:[],ptab:0,season:null,time:null,story:null,style:null,stab:0,mood:null,colors:[],layout:0});
const S=FRESH();
const FIELDS=['townOwn','placeOwn','placeDesc','storyOwn','styleOwn','colorOwn','title','layoutOwn','idea'];
const toastEl=document.createElement('div');toastEl.className='toast';toastEl.setAttribute('role','status');document.body.appendChild(toastEl);let tt;
function toast(t){toastEl.textContent=t;toastEl.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>toastEl.classList.remove('on'),1700)}
const txt=id=>$(id).value.trim();
const groups=()=>typeof S.town==='number'?TOWNS[S.town].groups:ANY;

function chipSet(el,list,key,o={}){
  el.innerHTML='';
  list.forEach((it,i)=>{const b=document.createElement('button');b.type='button';b.className='chip';b.dataset.i=i;
    if(o.color){b.innerHTML='<span class="dot" style="background:'+it[1]+'"></span>'+esc(it[0])}else b.textContent=Array.isArray(it)?it[0]:it;
    b.addEventListener('click',()=>{
      if(o.multi){const a=S[key],k=a.indexOf(i);if(k>=0)a.splice(k,1);else{if(a.length>=o.max){toast(o.max+'개까지 고를 수 있어요');return}a.push(i)}}
      else S[key]=(S[key]===i&&!o.keep)?null:i;
      paint();});
    el.appendChild(b)});
  if(o.own){const b=document.createElement('button');b.type='button';b.className='chip mine';b.textContent='직접 쓰기';b.dataset.i='own';
    b.addEventListener('click',()=>{S[key]=(S[key]==='own')?(o.keep?0:null):'own';paint();if(S[key]==='own')$(o.own).focus()});
    el.appendChild(b)}
}
function paintChips(el,key,multi,max){if(!el)return;
  [...el.children].forEach(b=>{const i=b.dataset.i==='own'?'own':+b.dataset.i;const on=multi?S[key].includes(i):S[key]===i;b.setAttribute('aria-pressed',on);
    if(multi)b.setAttribute('aria-disabled',(!on&&S[key].length>=max)?'true':'false')});}

// 1 고장
const tEl=$('towns');
TOWNS.forEach((t,i)=>{const b=document.createElement('button');b.type='button';b.className='tcard';b.dataset.i=i;
  b.innerHTML='<span class="full">'+esc(t.full)+'</span><b>'+esc(t.name)+'</b><span>'+esc(t.d)+'</span>';
  b.addEventListener('click',()=>{S.town=(S.town===i)?null:i;S.places=[];S.ptab=0;buildTabs();buildPlaces();paint()});
  tEl.appendChild(b)});
{const b=document.createElement('button');b.type='button';b.className='tcard mine';b.dataset.i='own';b.innerHTML='<b>다른 고장</b><span>고장 이름을 직접 써요</span>';
  b.addEventListener('click',()=>{S.town=(S.town==='own')?null:'own';S.places=[];S.ptab=0;buildTabs();buildPlaces();paint();if(S.town==='own')$('townOwn').focus()});
  tEl.appendChild(b)}
// 2 그릴 곳
const ptabs=$('ptabs');
function buildTabs(){ptabs.innerHTML='';groups().forEach((g,gi)=>{const b=document.createElement('button');b.type='button';b.className='tab';b.setAttribute('role','tab');b.textContent=g.g;
  b.addEventListener('click',()=>{S.ptab=gi;buildPlaces();paint()});ptabs.appendChild(b)})}
function buildPlaces(){const el=$('places');el.innerHTML='';const g=groups()[S.ptab];if(!g)return;
  g.items.forEach((it,i)=>{const id=S.ptab+'-'+i,b=document.createElement('button');b.type='button';b.className='chip';b.dataset.k=id;b.textContent=it[0];
    b.addEventListener('click',()=>{const k=S.places.indexOf(id);if(k>=0)S.places.splice(k,1);else{if(S.places.length+(txt('placeOwn')?1:0)>=2){toast('2곳까지 고를 수 있어요');return}S.places.push(id)}paint()});
    el.appendChild(b)});}
const placeOf=id=>{const [g,i]=String(id).split('-').map(Number);const G=groups()[g];return G&&G.items[i]};
// 3~6
chipSet($('seasons'),SEASONS,'season');
chipSet($('times'),TIMES,'time');
chipSet($('stories'),STORIES,'story',{own:'storyOwn'});
const stabs=$('stabs');
STYLE_GROUPS.forEach((g,gi)=>{const b=document.createElement('button');b.type='button';b.className='tab';b.setAttribute('role','tab');b.textContent=g.g;
  b.addEventListener('click',()=>{S.stab=gi;buildStyles();paint()});stabs.appendChild(b)});
function buildStyles(){const el=$('styles');el.innerHTML='';
  STYLES.forEach((st,i)=>{if(st[2]!==S.stab)return;const b=document.createElement('button');b.type='button';b.className='chip';b.dataset.i=i;b.textContent=st[0];
    b.addEventListener('click',()=>{S.style=(S.style===i)?null:i;if(S.style!==null)$('styleOwn').value='';paint()});el.appendChild(b)});}
$('styleOwn').addEventListener('input',()=>{if(txt('styleOwn'))S.style='own';else if(S.style==='own')S.style=null;paint()});
chipSet($('moods'),MOODS,'mood');
chipSet($('colors'),COLORS,'colors',{multi:true,max:2,color:true});
chipSet($('layouts'),LAYOUTS,'layout',{own:'layoutOwn',keep:true});
FIELDS.forEach(id=>$(id).addEventListener('input',paint));

/* ===== 값 모으기 ===== */
function vals(){
  const town=typeof S.town==='number'?TOWNS[S.town].full:S.town==='own'?txt('townOwn'):'';
  const tshort=typeof S.town==='number'?TOWNS[S.town].name:town;
  const places=S.places.map(placeOf).filter(Boolean).map(p=>({n:p[0],d:p[1]}));
  if(txt('placeOwn'))places.push({n:txt('placeOwn'),d:txt('placeDesc')});places.splice(2);
  const colors=S.colors.map(i=>COLORS[i][0]);if(txt('colorOwn'))colors.push(txt('colorOwn'));
  const st=S.style==='own'?(txt('styleOwn')?[txt('styleOwn'),'']:null):S.style!==null?STYLES[S.style]:null;
  const story=S.story==='own'?txt('storyOwn'):S.story!==null?STORIES[S.story][1]:'';
  const lay=S.layout==='own'?(txt('layoutOwn')?[txt('layoutOwn'),txt('layoutOwn')]:null):LAYOUTS[S.layout]||null;
  return{town,tshort,places,season:S.season!==null?SEASONS[S.season]:'',time:S.time!==null?TIMES[S.time]:null,story,style:st,
    mood:S.mood!==null?MOODS[S.mood]:'',colors,layout:lay,poster:S.layout===POSTER,title:txt('title'),idea:txt('idea')};
}
const doneOf=v=>[!!v.town,v.places.length>0,!!(v.season&&v.time&&v.story),!!v.style,!!(v.mood||v.colors.length),!!(v.title||v.idea)];
function build(v,html){
  const m=s=>html?'<mark>'+esc(s)+'</mark>':s;let t='';
  t+='너는 우리 고장의 아름다움을 그리는 화가야. 아래 설계도대로 '+(v.town?m(v.town)+'의 ':'우리 고장의 ')+'자랑거리를 담은 미술 작품을 그려 줘.\n\n';
  if(v.town)t+='[우리 고장] '+m(v.town)+'\n';
  v.places.forEach((p,i)=>{t+='[그릴 곳'+(v.places.length>1?' '+(i+1):'')+'] '+m(p.n)+(p.d?' - '+m(p.d):'')+'\n'});
  if(v.season||v.time)t+='[계절과 때] '+[v.season&&m(v.season),v.time&&m(v.time[1])].filter(Boolean).join(', ')+'\n';
  if(v.story)t+='[장면 이야기] '+m(v.story)+'\n';
  if(v.style)t+='[화풍] '+m(v.style[0])+(v.style[1]?' ('+v.style[1]+')':'')+'\n';
  if(v.mood)t+='[분위기] '+m(v.mood)+' 분위기\n';
  if(v.colors.length)t+='[대표 색] '+v.colors.map(m).join(', ')+'\n';
  if(v.layout)t+='[그림 모양] '+(S.layout==='own'?m(v.layout[1]):m(v.layout[0])+' - '+v.layout[1])+'\n';
  t+='[작품 제목] '+(v.title?'"'+m(v.title)+'"':'그림에 어울리는 제목을 지어 줘')+'\n';
  if(v.idea)t+='[나의 아이디어] '+m(v.idea)+'\n';
  t+='\n꼭 지켜 줘\n'
   +(v.places.length?'- 먼저 '+v.places.map(p=>'('+(v.tshort?v.tshort+' ':'')+p.n+')').join(', ')+'의 이미지 검색을 해 보고, 보는 사람이 우리 고장인 걸 알아볼 수 있게 그려 줘.\n':'')
   +'- 검색이 안 되면 위에 쓴 생김새 설명을 따라 그려 줘.\n'
   +(v.places.length>1?'- 두 곳을 한 그림 안에 자연스럽게 어울리게 담아 줘.\n':'')
   +'- 화풍의 붓 터치와 색 느낌을 그림 전체에 살려 줘.\n'
   +(v.poster&&v.title?'- 제목 "'+v.title+'"는 한글 그대로, 글자와 띄어쓰기를 하나도 바꾸지 말고 크고 또렷하게 넣어 줘. 제목 말고 다른 글자는 넣지 마.\n':'- 그림 속에 글씨는 넣지 마.\n')
   +(v.idea?'- 나의 아이디어를 그림에 꼭 넣어 줘.\n':'')
   +'- 사람은 작게 그리고, 실제 사람의 얼굴이나 이미 있는 만화·게임 캐릭터, 상표를 따라 하지 마.\n'
   +'- 무섭거나 어두운 느낌 없이, 누구나 보고 싶어지는 아름다운 그림으로 그려 줘.\n'
   +'- 그림을 다 그린 다음, 미술관 작품 설명을 3줄로 써 줘: 작품 제목, 무엇을 그렸는지, 이 그림에 담은 우리 고장의 자랑.';
  return t;
}
function shortText(v){
  const p=[];
  p.push((v.style?v.style[0]+' 화풍으로 그린 ':'')+(v.town?v.town+'의 ':'')+v.places.map(x=>x.n).join('와 ')+' 풍경');
  v.places.forEach(x=>{if(x.d)p.push(x.d)});
  if(v.season||v.time)p.push([v.season,v.time&&v.time[0]].filter(Boolean).join(' '));
  if(v.story)p.push(v.story);
  if(v.mood)p.push(v.mood+' 분위기');
  if(v.colors.length)p.push(v.colors.join(', ')+' 색');
  p.push(v.poster&&v.title?'위쪽에 한글로 "'+v.title+'"':'글씨 없이');
  const s=p.join(', ');return s.length>470?s.slice(0,470):s;
}
const otherSeason=v=>{const i=SEASONS.indexOf(v.season);return SEASONS[(i<0?2:i+2)%4]};
const FIXES=[
  ['우리 고장과 안 닮았어요','그릴 곳의 생김새를 다시 알려 줘요.',v=>'그린 곳이 우리 고장과 잘 안 닮았어. '+(v.places.filter(p=>p.d).map(p=>p.n+'은(는) '+p.d+'이야.').join(' ')||'생김새를 다시 알려 줄게: (여기에 생김새를 써요).')+' 이 모습이 잘 보이게 다시 그려 줘. 화풍과 색은 그대로 지켜 줘.'],
  ['너무 복잡해요','작은 것들을 줄이고 그릴 곳을 크게.',v=>'같은 그림에서 작은 것들을 줄이고, '+(v.places.length?v.places.map(p=>p.n).join('와 '):'그릴 곳')+'이(가) 크고 또렷하게 보이게 다시 그려 줘. 화풍은 그대로 지켜 줘.'],
  ['계절을 바꿔 보고 싶어요','같은 곳, 같은 화풍으로 다른 계절.',v=>'같은 장소, 같은 화풍, 같은 구도로 계절만 바꿔서 '+otherSeason(v)+' 모습으로 그려 줘.'],
  ['다른 화풍도 보고 싶어요','같은 장면을 다른 화풍으로.',v=>'같은 장면, 같은 구도로 화풍만 바꿔 줘. 이번에는 '+(v.style&&v.style[0]==='수묵 담채화'?'고흐처럼 소용돌이치는 굵은 붓 터치의 유화':'먹의 번짐이 살아 있는 수묵 담채화')+'로 그려 줘.'],
  ['글씨가 틀렸어요','제목 글씨만 고쳐 달라고 해요.',v=>v.poster&&v.title?'그림은 그대로 두고 제목 글씨만 고쳐 줘. 정확한 글씨는 "'+v.title+'"야. 한 글자씩 확인해서 크고 또렷하게 다시 써 줘.':'그림은 그대로 두고, 그림 속에 있는 글씨를 모두 지워 줘.'],
  ['미술관 액자에 걸고 싶어요','완성한 그림을 액자에 건 모습으로.',()=>'이 그림은 그대로 두고, 미술관 하얀 벽에 금색 액자로 걸려 있는 모습으로 보여 줘. 액자 아래에는 글씨 없는 작은 설명판만 달아 줘.'],
];
const fxEl=$('fixes');
FIXES.forEach(f=>{const b=document.createElement('button');b.type='button';b.className='fx';b.innerHTML='<b>'+f[0]+'</b>'+f[1]+'<em>고치는 말 복사</em>';
  b.addEventListener('click',()=>copyText(f[2](vals()),'복사했어요! 같은 대화창에 붙여 넣어요'));fxEl.appendChild(b)});

function postText(v){
  if(!v.town&&!v.places.length)return '';
  const L=[];
  L.push('작품 제목: '+(v.title||'(작품 제목)'));
  L.push('작가: (내 이름)');
  if(v.town)L.push('우리 고장: '+v.town);
  if(v.places.length)L.push('그린 곳: '+v.places.map(p=>p.n).join(', '));
  if(v.season||v.time)L.push('계절과 때: '+[v.season,v.time&&v.time[0]].filter(Boolean).join(', '));
  if(v.style)L.push('화풍: '+v.style[0]);
  L.push('','작품 설명: ');
  return L.join('\n');
}

/* ===== 그리기 ===== */
function paint(){
  [...tEl.children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.i==='own'?S.town==='own':+b.dataset.i===S.town));
  $('townOwnBox').hidden=S.town!=='own';
  [...ptabs.children].forEach((b,i)=>b.setAttribute('aria-selected',i===S.ptab));
  const full=S.places.length+(txt('placeOwn')?1:0)>=2;
  [...$('places').children].forEach(b=>{const on=S.places.includes(b.dataset.k);b.setAttribute('aria-pressed',on);b.setAttribute('aria-disabled',(!on&&full)?'true':'false')});
  const pk=$('picked');pk.innerHTML='';
  if(S.places.length){pk.append('고른 곳:');S.places.forEach(id=>{const p=placeOf(id);if(!p)return;const b=document.createElement('b');b.textContent=p[0];const x=document.createElement('button');x.type='button';x.textContent='×';x.setAttribute('aria-label',p[0]+' 빼기');
    x.addEventListener('click',()=>{S.places.splice(S.places.indexOf(id),1);paint()});b.appendChild(x);pk.appendChild(b)})}
  $('placeinfo').innerHTML=S.places.map(placeOf).filter(Boolean).map(p=>'<div><b>'+esc(p[0])+'</b>'+esc(p[1])+'</div>').join('');
  paintChips($('seasons'),'season');paintChips($('times'),'time');paintChips($('stories'),'story');$('storyOwnBox').hidden=S.story!=='own';
  [...stabs.children].forEach((b,i)=>b.setAttribute('aria-selected',i===S.stab));paintChips($('styles'),'style');
  {const sp=$('stylePicked');sp.innerHTML='';if(typeof S.style==='number'&&STYLES[S.style][2]!==S.stab){sp.append('고른 화풍:');const bb=document.createElement('b');bb.textContent=STYLES[S.style][0]+' ('+STYLE_GROUPS[STYLES[S.style][2]].g+')';sp.appendChild(bb)}}
  paintChips($('moods'),'mood');paintChips($('colors'),'colors',true,2);
  paintChips($('layouts'),'layout');$('layoutOwnBox').hidden=S.layout!=='own';
  const v=vals(),d=doneOf(v),n=d.filter(Boolean).length;
  d.forEach((x,i)=>$('s'+(i+1)).classList.toggle('done',x));
  $('cnt').textContent=n+' / 6';$('fill').style.width=(n/6*100)+'%';
  const sy=SAYS[Math.min(5,Math.round(n*5/6))];$('face').src='assets/'+sy[0]+'.webp';$('say').textContent=sy[1];
  const len=v.title.replace(/\s/g,'').length,lw=$('lenwarn');
  lw.classList.toggle('bad',v.poster&&len>12);
  lw.textContent=v.poster?(len>12?'제목이 '+len+'글자예요. 포스터에 들어갈 제목은 12글자 안쪽이 또렷하게 나와요.':'포스터에는 제목 글씨가 들어가요. 12글자 안쪽이 좋아요.'):'';
  const p=$('prompt');
  if(!v.town&&!v.places.length&&!v.style)p.innerHTML='<span class="ph">왼쪽에서 우리 고장부터 골라 주세요. 고르는 대로 여기에 그림 AI에게 부탁할 주문서가 써져요.</span>';
  else p.innerHTML=build(v,true);
  const ok=!!(v.town&&v.places.length&&v.style);
  $('copy').disabled=!ok;
  $('copy').querySelector('span').textContent=ok?'주문서 복사하기':!v.town?'1번 우리 고장을 골라요':!v.places.length?'2번 그릴 곳을 골라요':'4번 화풍을 골라요';
  const post=postText(v);
  if(post)$('postOut').textContent=post;else $('postOut').innerHTML='<span class="ph">위에서 작품을 설계하면 여기에 설명판 글이 만들어져요.</span>';
  $('cpPost').disabled=!post;
  saveSoon();
}

async function copyText(t,msg){
  try{await navigator.clipboard.writeText(t)}catch(e){const a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();try{document.execCommand('copy')}catch(_){}a.remove()}
  toast(msg);
}
$('copy').addEventListener('click',()=>{if($('copy').disabled)return;copyText(build(vals(),false),'복사했어요! 그림 AI에 붙여 넣어요')});
$('copyShort').addEventListener('click',()=>{const v=vals();if(!v.places.length){toast('먼저 그릴 곳을 골라요');return}copyText(shortText(v),'짧은 주문서를 복사했어요')});
$('save').addEventListener('click',()=>{const v=vals();if($('copy').disabled){toast('고장, 그릴 곳, 화풍을 먼저 골라요');return}
  const blob=new Blob([build(v,false)],{type:'text/plain;charset=utf-8'});const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);a.download=(v.title||v.places[0].n)+' 작품 주문서.txt';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000);toast('글 파일로 저장했어요')});
$('cpPost').addEventListener('click',()=>copyText(postText(vals()),'설명판 글을 복사했어요. 작품 설명은 내 말로 써요'));
let resetArm=0;
$('reset').addEventListener('click',()=>{const rb=$('reset'),lbl=rb.querySelector('span');
  if(Date.now()-resetArm>3000){resetArm=Date.now();lbl.textContent='한 번 더 누르면 다 지워져요';rb.style.borderColor='var(--red)';
    setTimeout(()=>{lbl.textContent='처음부터 다시';rb.style.borderColor=''},3000);return}
  resetArm=0;Object.assign(S,FRESH());
  FIELDS.forEach(id=>$(id).value='');buildTabs();buildPlaces();buildStyles();paint();try{localStorage.removeItem(SAVE_KEY)}catch(e){}$('make').scrollIntoView();toast('처음부터 다시 해요')});

/* ===== 자동 저장 (이 기기에만) ===== */
const SAVE_KEY='mk-gojang-v1';let saveT;
function saveSoon(){clearTimeout(saveT);saveT=setTimeout(()=>{try{const f={};FIELDS.forEach(id=>f[id]=$(id).value);localStorage.setItem(SAVE_KEY,JSON.stringify({S,f}))}catch(e){}},300)}
function loadWork(){try{const d=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');if(!d||!d.S)return false;
  const one=(k,len,own)=>{const x=d.S[k];if(x===null||(own&&x==='own')||(Number.isInteger(x)&&x>=0&&x<len))S[k]=x};
  one('town',TOWNS.length,true);
  if(Number.isInteger(d.S.ptab)&&groups()[d.S.ptab])S.ptab=d.S.ptab;
  if(Array.isArray(d.S.places))S.places=d.S.places.filter(x=>typeof x==='string'&&!!placeOf(x)).slice(0,2);
  one('season',SEASONS.length);one('time',TIMES.length);one('story',STORIES.length,true);
  one('style',STYLES.length,true);if(Number.isInteger(d.S.stab)&&STYLE_GROUPS[d.S.stab])S.stab=d.S.stab;
  one('mood',MOODS.length);one('layout',LAYOUTS.length,true);if(S.layout===null)S.layout=0;
  if(Array.isArray(d.S.colors))S.colors=d.S.colors.filter(x=>Number.isInteger(x)&&COLORS[x]).slice(0,2);
  FIELDS.forEach(id=>{if(d.f&&typeof d.f[id]==='string')$(id).value=d.f[id]});
  return S.town!==null||FIELDS.some(id=>$(id).value)}catch(e){return false}}

/* ===== 우리 반 미술관(패들렛): 선생님이 선생님 칸에 넣으면 학생은 미술관 번호로 봐요 =====
   Firebase(타자 검정과 같은 DB) books/gj{6자리}/ 에 meta, pads/{k}, now 를 둬요. */
const FIREBASE_CONFIG={apiKey:"AIzaSyDyZoYZVophM2sSCTTgVqNwM1OQuh3a2wY",authDomain:"mukeunji-taja.firebaseapp.com",databaseURL:"https://mukeunji-taja-default-rtdb.asia-southeast1.firebasedatabase.app",projectId:"mukeunji-taja",storageBucket:"mukeunji-taja.firebasestorage.app",messagingSenderId:"539401630232",appId:"1:539401630232:web:9591ab8017fd938bb0c96d"};
const ls={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(k,v){try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const FireNet={async init(){const V='https://www.gstatic.com/firebasejs/10.14.1/';let A,Au,D;
    try{[A,Au,D]=await Promise.all([import(V+'firebase-app.js'),import(V+'firebase-auth.js'),import(V+'firebase-database.js')])}catch(e){const x=new Error('noload');x.noload=true;throw x}
    const app=A.initializeApp(FIREBASE_CONFIG,'gojang');const auth=Au.getAuth(app);await Au.signInAnonymously(auth);this.D=D;this.db=D.getDatabase(app)},
  r(p){return this.D.ref(this.db,p)},async get(p){return (await this.D.get(this.r(p))).val()},
  set(p,v){return this.D.set(this.r(p),v)},remove(p){return this.D.remove(this.r(p))},
  on(p,cb){return this.D.onValue(this.r(p),x=>cb(x.val()),()=>cb(undefined))}};
/* 미리보기(localhost)에서 Firebase를 못 불러오면 이 브라우저 안에서만 이어지는 가짜 저장소 */
const LocalNet={K:'mk-gojang-localnet',subs:[],async init(){addEventListener('storage',e=>{if(e.key===this.K)this.fire()})},
  db(){return ls.get(this.K)||{}},at(o,p){return p.split('/').reduce((x,k)=>x==null?null:x[k],o)},
  put(p,v){const o=this.db(),ks=p.split('/');let x=o;ks.slice(0,-1).forEach(k=>{x=x[k]=x[k]||{}});if(v==null)delete x[ks.at(-1)];else x[ks.at(-1)]=v;ls.set(this.K,o);this.fire()},
  async get(p){return this.at(this.db(),p)??null},async set(p,v){this.put(p,JSON.parse(JSON.stringify(v)))},async remove(p){this.put(p,null)},
  on(p,cb){const s={p,cb};this.subs.push(s);cb(this.at(this.db(),p)??null);return ()=>{this.subs=this.subs.filter(x=>x!==s)}},
  fire(){this.subs.slice().forEach(s=>s.cb(this.at(this.db(),s.p)??null))}};
let Net=FireNet,netReady=null;
function ready(){if(!netReady)netReady=Net.init().catch(e=>{netReady=null;
    if(e&&e.noload&&Net===FireNet&&/^(localhost|127\.0\.0\.1)$/.test(location.hostname)){Net=LocalNet;return ready()}throw e});return netReady}
const clean=o=>JSON.parse(JSON.stringify(o));
function cleanUrl(u){u=(u||'').trim();if(!u)return '';if(!/^https?:\/\//i.test(u))u='https://'+u;
  try{const x=new URL(u);return /^https?:$/.test(x.protocol)&&x.hostname.includes('.')?x.href:''}catch(e){return ''}}
const shortUrl=u=>{try{const x=new URL(u);return (x.hostname.replace(/^www\./,'')+x.pathname).slice(0,60)}catch(e){return u}};
async function roomOf(nm,pw){const h=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('gojang-room|'+nm.replace(/\s+/g,'').toLowerCase()+'|'+pw)));
  let n=0;for(let i=0;i<6;i++)n=(n*256+h[i])%1000000;return String(n).padStart(6,'0')}
const ROOM_KEY='mk-gojang-room',TEACH_KEY='mk-gojang-teacher',PAD_KEY='mk-gojang-padlet';
const book=n=>'books/gj'+n;

/* 학생 화면 */
const Room={num:'',now:null,off:null,
  join(n,quiet){n=String(n||'').replace(/\D/g,'');if(n.length!==6){$('roomErr').textContent='미술관 번호 6자리를 넣어 주세요.';return}
    $('roomErr').textContent='';this.num=n;ls.set(ROOM_KEY,n);this.off&&this.off();this.now=null;this.paint('여는 중…');
    ready().then(()=>{this.off=Net.on(book(n)+'/now',v=>{if(v===undefined){this.paint('미술관을 불러오지 못했어요. 인터넷을 확인해 주세요.');return}this.now=v&&v.url?v:null;this.paint()})})
      .catch(()=>this.paint('미술관에 연결하지 못했어요. 인터넷을 확인해 주세요.'));if(!quiet)toast('미술관 '+n+'번에 들어왔어요')},
  leave(){this.off&&this.off();this.off=null;this.num='';this.now=null;ls.set(ROOM_KEY,null);this.paint();$('roomNum').value='';$('roomNum').focus()},
  paint(msg){const a=$('padGo'),st=$('padState'),local=(ls.get(PAD_KEY)||'');
    const url=this.now?this.now.url:(!this.num&&local?local:'');
    $('roomIn').hidden=!!this.num||!!local;$('roomChange').hidden=!this.num;
    if(url){a.href=url;a.setAttribute('aria-disabled','false')}else{a.href='#';a.setAttribute('aria-disabled','true')}
    if(msg)st.textContent=msg;
    else if(this.now)st.innerHTML='미술관 '+this.num+'번 · 지금 열린 패들렛: <b>'+esc(this.now.label||shortUrl(this.now.url))+'</b>';
    else if(this.num)st.innerHTML='미술관 '+this.num+'번 · 선생님이 아직 패들렛을 열지 않았어요. 잠시 기다려요.';
    else if(local)st.innerHTML='오늘의 패들렛: <b>'+esc(shortUrl(local))+'</b>';
    else st.textContent='선생님이 알려 준 미술관 번호를 넣으면 버튼이 열려요.'}};
$('padGo').addEventListener('click',e=>{if($('padGo').getAttribute('aria-disabled')==='true'){e.preventDefault();toast(Room.num?'선생님이 패들렛을 열 때까지 기다려요':'먼저 미술관 번호를 넣어 주세요')}});
$('roomGo').addEventListener('click',()=>Room.join($('roomNum').value));
$('roomNum').addEventListener('keydown',e=>{if(e.key==='Enter')Room.join($('roomNum').value)});
$('roomChange').addEventListener('click',()=>Room.leave());

/* 선생님 칸 */
const T={num:'',pads:{},now:null,offs:[],
  show(){const on=!!this.num;$('tLogin').hidden=on;$('tMain').hidden=!on;if(on){$('tNum').textContent=this.num;this.draw()}},
  async login(nm,pw,keep){nm=String(nm||'').trim();pw=String(pw||'');const m=$('tErr');m.classList.remove('ok');
    if(!nm){m.textContent='선생님 이름을 넣어 주세요.';$('tName').focus();return}
    if(pw.length<4){m.textContent='비밀번호는 4글자 이상으로 정해 주세요.';$('tPw').focus();return}
    m.textContent='여는 중…';
    try{await ready();const n=await roomOf(nm,pw);const meta=await Net.get(book(n)+'/meta');
      if(meta&&meta.app&&meta.app!=='gojang'){m.textContent='이 이름과 비밀번호는 쓸 수 없어요. 다른 비밀번호로 정해 주세요.';return}
      if(!meta)await Net.set(book(n)+'/meta',{app:'gojang',created:Date.now()});
      this.num=n;ls.set(TEACH_KEY,keep?{nm,pw}:null);m.textContent='';this.listen();this.show();
      if(Room.num!==n){ls.set(PAD_KEY,null);Room.join(n,true)}}
    catch(e){m.textContent='연결하지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.'}},
  listen(){this.offs.forEach(f=>f&&f());const p=book(this.num);
    this.offs=[Net.on(p+'/pads',v=>{this.pads=v||{};this.draw()}),Net.on(p+'/now',v=>{this.now=v||null;this.draw()})]},
  logout(){this.offs.forEach(f=>f&&f());this.offs=[];this.num='';ls.set(TEACH_KEY,null);$('tPw').value='';this.show()},
  draw(){const ul=$('tPads');if(!ul)return;const ks=Object.keys(this.pads).sort((a,b)=>(this.pads[b].at||0)-(this.pads[a].at||0));
    ul.innerHTML=ks.length?ks.map(k=>{const d=this.pads[k],on=this.now&&this.now.url===d.url;
      return '<li class="'+(on?'on':'')+'"><div><b>'+esc(d.label||'패들렛')+'</b><span>'+esc(shortUrl(d.url))+'</span></div>'
        +(on?'<em>학생들에게 열림</em><button type="button" class="btn line" data-stop>닫기</button>':'<button type="button" class="btn red" data-open="'+k+'">지금 열기</button>')
        +'<button type="button" class="tdel" data-del="'+k+'" aria-label="지우기">지우기</button></li>'}).join('')
      :'<li class="empty">아직 넣은 패들렛이 없어요. 위에 이름과 주소를 넣어 주세요.</li>'},
  async add(){const m=$('tMsg'),u=cleanUrl($('tUrl').value),label=$('tLabel').value.trim();m.classList.remove('ok');
    if(!u){m.textContent='주소가 올바르지 않아요. 패들렛에서 공유 → 링크 복사한 주소를 붙여 넣어요.';$('tUrl').focus();return}
    const k='p'+Date.now().toString(36),d=clean({label:label||shortUrl(u),url:u,at:Date.now()});
    try{await Net.set(book(this.num)+'/pads/'+k,d);if(!this.now)await Net.set(book(this.num)+'/now',d);
      m.classList.add('ok');m.textContent=/padlet\./i.test(u)?'넣었어요!':'넣었어요. (패들렛 주소가 아닌 것 같아요. 한 번 확인해 주세요.)';$('tUrl').value='';$('tLabel').value='';$('tLabel').focus()}
    catch(e){m.textContent='저장하지 못했어요. 인터넷을 확인해 주세요.'}},
  async open(k){const d=this.pads[k];if(!d)return;try{await Net.set(book(this.num)+'/now',clean({label:d.label,url:d.url,at:Date.now()}));toast('\''+(d.label||'패들렛')+'\'을 학생들에게 열었어요')}catch(e){toast('바꾸지 못했어요. 인터넷을 확인해 주세요.')}},
  async stop(){try{await Net.remove(book(this.num)+'/now');toast('학생 버튼을 닫았어요')}catch(e){}},
  async del(k){const d=this.pads[k];if(!d||!confirm('\''+(d.label||'패들렛')+'\'을 지울까요?'))return;
    try{await Net.remove(book(this.num)+'/pads/'+k);if(this.now&&this.now.url===d.url)await Net.remove(book(this.num)+'/now')}catch(e){toast('지우지 못했어요')}}};
$('tOpen').addEventListener('click',()=>{T.show();$('tDlg').showModal();if(!T.num)$('tName').focus()});
$('tClose').addEventListener('click',()=>$('tDlg').close());
$('tDlg').addEventListener('click',e=>{if(e.target===$('tDlg'))$('tDlg').close()});
$('tLog').addEventListener('click',()=>T.login($('tName').value,$('tPw').value,$('tKeep').checked));
$('tPw').addEventListener('keydown',e=>{if(e.key==='Enter')$('tLog').click()});
$('tSave').addEventListener('click',()=>T.add());
$('tUrl').addEventListener('keydown',e=>{if(e.key==='Enter')T.add()});
$('tOut').addEventListener('click',()=>T.logout());
$('tLink').addEventListener('click',()=>{const u=location.origin+location.pathname+'?room='+T.num;
  (navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(()=>toast('학생용 주소를 복사했어요')).catch(()=>prompt('학생용 주소',u))});
$('tPads').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.open)T.open(b.dataset.open);else if(b.dataset.del)T.del(b.dataset.del);else if('stop' in b.dataset)T.stop()});
{const q=new URLSearchParams(location.search),pad=cleanUrl(q.get('pad')),rm=(q.get('room')||'').replace(/\D/g,'');
  if(pad)ls.set(PAD_KEY,pad);
  const saved=rm.length===6?rm:(ls.get(ROOM_KEY)||'');
  if(saved){$('roomNum').value=saved;Room.join(saved,true)}else Room.paint();
  const t=ls.get(TEACH_KEY);if(t&&t.nm){$('tName').value=t.nm;$('tPw').value=t.pw;T.login(t.nm,t.pw,true)}}

const had=loadWork();buildTabs();buildPlaces();buildStyles();paint();if(had)toast('지난번에 쓰던 내용을 불러왔어요');
})();
