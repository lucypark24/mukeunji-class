/* 나는야 캐릭터 디자이너! 캐릭터 만들기 엔진
   메뉴 화면(safety.html 등)에서 window.MAKER 설정을 넣고 이 파일을 불러요.
   주제·구호·능력 예시만 메뉴마다 다르고, 닮은 모습·성격·스타일·그림 구성은 모든 메뉴가 같이 써요. */
(function(){
const M=window.MAKER,TW=M.towns||null; // TW: 고장 목록이 있으면 1번이 '고장 → 자랑거리' 고르기가 돼요 (town.html)
const W=M.word||'주제';
const ICONS=M.icons||['lightbulb','chat-bubble','thought-bubble','heart','ui/brush','ui/pencil']; // 단계 제목 옆 그림
const ART=M.art||'assets/'; // 안내 캐릭터 그림 폴더(기본 묵은지, 우리 고장은 코딩장금이)
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ===== 모든 메뉴가 같이 쓰는 예시 ===== */
const LOOKS=[
  {g:'동물',items:['고양이','강아지','토끼','곰','호랑이','여우','펭귄','부엉이','거북이','다람쥐','고슴도치','돌고래']},
  {g:'디지털 기기·물건',items:['자물쇠','방패','열쇠','돋보기','스마트폰','노트북','로봇','마우스','시계','우산']},
  {g:'자연',items:['구름','해','별','달','무지개','나무','꽃','물방울']},
  {g:'음식',items:['김치','떡','만두','주먹밥','붕어빵','귤']},
  {g:'상상 동물·전통',items:['용','해태','도깨비','봉황','유니콘','요정']},
];
if(TW)LOOKS.unshift({g:'고른 자랑거리에서',items:[]}); // 자랑거리를 고르면 채워져요
const PERS=['씩씩한','다정한','똑똑한','꼼꼼한','용감한','장난꾸러기','차분한','수줍은','정의로운','부지런한','유쾌한','의리 있는'];
const PROPS=['망토','왕관','리본','모자','안경','헤드폰','목도리','가방','방패','지팡이','확성기','깃발','돋보기','열쇠','우산','날개','별 목걸이','붓'];
const ACTS=M.acts||null,MOODS=M.moods||null; // 하는 일, 색 분위기 [이름, 설명]: 있는 메뉴에서만 나와요
const STYLE_GROUPS=[
  {g:'귀엽게',items:[
    ['귀여운 스티커','굵은 외곽선과 하얀 테두리가 있는 귀여운 스티커 그림'],
    ['이모티콘','메신저 이모티콘처럼 단순하고 표정이 큰 그림'],
    ['2등신 캐릭터','머리가 크고 몸이 작은 2등신 귀여운 캐릭터'],
    ['마스코트 로고','단순한 도형과 굵은 선의 마스코트 로고 디자인'],
    ['동글동글 플랫','동그란 모양과 평평한 색으로 그린 플랫 일러스트']]},
  {g:'우리 전통',items:[
    ['민화','한국 전통 민화 느낌, 한지 바탕, 오방색, 부드러운 먹선'],
    ['수묵화','먹의 번짐과 붓 터치가 살아 있는 수묵 담채화'],
    ['단청 무늬','궁궐 단청처럼 선명한 오방색 무늬를 살린 그림'],
    ['목판화','나무에 새겨 찍은 듯한 굵은 선의 목판화'],
    ['한지 공예','한지를 찢어 붙인 듯한 부드러운 종이 질감']]},
  {g:'그리기 재료',items:[
    ['수채화','맑고 부드럽게 번지는 수채화'],
    ['크레파스','크레파스로 그린 듯한 거친 질감의 따뜻한 그림'],
    ['색연필','색연필로 꼼꼼히 칠한 부드러운 그림'],
    ['유화','붓 자국이 두껍게 살아 있는 유화'],
    ['마커 펜','마커로 선명하게 칠한 손그림'],
    ['파스텔','가루가 번진 듯 부드러운 파스텔 그림']]},
  {g:'입체·만들기',items:[
    ['클레이','말랑말랑한 점토 인형 느낌의 클레이 아트'],
    ['3D 애니메이션','애니메이션 영화 같은 귀여운 3D 그림'],
    ['피규어','책상 위에 세워 둔 작은 장난감 피규어 사진 느낌'],
    ['털실 인형','털실로 뜨개질해 만든 인형 느낌'],
    ['블록 장난감','작은 조립 블록을 쌓아 만든 모습'],
    ['종이 오리기','색종이를 오려 겹친 듯한 페이퍼컷 아트']]},
  {g:'디지털·게임',items:[
    ['웹툰','깔끔한 선과 밝은 채색의 웹툰 그림'],
    ['픽셀아트','옛날 게임 같은 픽셀 아트'],
    ['게임 캐릭터','모바일 게임 속 캐릭터 일러스트'],
    ['네온 사인','어두운 배경에 빛나는 네온 선으로 그린 그림'],
    ['로우폴리','삼각형 조각을 이어 붙인 로우폴리 3D']]},
  {g:'재미있게',items:[
    ['동화책 삽화','따뜻한 동화책 속 삽화'],
    ['팝아트','굵은 선과 강한 색, 점무늬의 팝아트'],
    ['낙서 두들','공책에 펜으로 끄적인 듯한 귀여운 낙서'],
    ['스테인드글라스','색유리 조각을 이어 붙인 스테인드글라스'],
    ['만화 신문','옛날 신문 만화 같은 흑백 선 그림']]},
];
const STYLES=STYLE_GROUPS.flatMap((g,gi)=>g.items.map(it=>[it[0],it[1],gi]));
const LAYOUTS=[
  ['구호 말풍선과 한 장','캐릭터 한 명이 구호를 외치는 그림 한 장. 구호는 캐릭터 옆 말풍선 안에 넣어 줘.','bubble'],
  ['구호 현수막 포스터','캐릭터가 구호가 적힌 현수막을 들고 있는 세로 포스터.','banner'],
  ['앞·옆·뒤 설정화','같은 캐릭터의 앞모습, 옆모습, 뒷모습을 나란히 그린 캐릭터 설정화. 구호는 그림 위쪽에 제목처럼 한 줄로 넣어 줘.','sheet'],
  ['표정 스티커 4개','같은 캐릭터의 표정이 다른 스티커 4개(기쁨, 놀람, 응원, 단호함)를 2×2로. 구호는 응원 스티커 하나에만 말풍선으로 넣어 줘.','sticker'],
];
if(M.layouts)LAYOUTS.splice(0,LAYOUTS.length,...M.layouts); // 메뉴만의 그림 구성
const TEXTPOS=M.textPos||null; // 글씨 자리: 구성의 다섯째 값이 'text'면 아래에서 자리를 골라요 [이름, 설명, 글씨 없이 비우기]
const GOODS=M.goods||null; // 굿즈 묶음: 구성의 다섯째 값이 'goods'면 아래에서 묶음을 골라요
const LAY0=M.noPick?null:0; // noPick: 그림 구성도 미리 눌러 두지 않아요
const TIPS=M.tips||[
  ['글씨는 짧게, 따옴표로','AI는 한글을 자주 틀려요. 짧게 쓰고 따옴표로 묶어 정확히 알려 줘요.','안전을 지키자는 말을 넣어 줘','"내 정보는 내가 지켜요" (12자 안쪽)','2'],
  ['무엇을 닮았는지 분명하게','AI는 "귀엽게"보다 "무엇을 닮았는지"를 들어야 그려요.','귀여운 캐릭터','자물쇠를 닮은 고양이','3'],
  ['성격은 표정과 자세로','착하다는 말은 그림에 안 보여요. 어떤 표정, 어떤 몸짓인지 써요.','착한 캐릭터','꼼꼼해서 체크 노트를 들고 웃는','4'],
  ['주제는 능력과 소품으로','무슨 약속을 지키는 캐릭터인지 그림만 봐도 알게 해요.','개인정보 지킴이','자물쇠 방패를 들고 망토를 두른','4'],
  ['그림 스타일을 콕 집어','"예쁘게" 대신 어떤 그림인지 정해요.','예쁘게 그려 줘','부드러운 먹선의 민화 스타일','5'],
  ['한 번에 끝내지 않기','처음 그림은 연습이에요. 고칠 점을 한 가지씩 이어서 부탁해요.','다 마음에 안 들어, 다시!','구호 글씨만 정확하게 다시 써 줘','고치기'],
];
const SAYS=[['think','하나씩 고를 때마다 주문서가 써져요.'],['search','좋아요! 어떤 캐릭터가 나올까요?'],['search','점점 모습이 보여요.'],['thumb','멋진 캐릭터가 되겠어요!'],['thumb','거의 다 왔어요!'],['ai','완성! 복사해서 그림 AI에게 부탁해요.']];
const SVG=p=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">'+p+'</svg>';
const IC_COPY=SVG('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>');
const IC_SAVE=SVG('<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>');
const IC_RESET=SVG('<path d="M4 12a8 8 0 1 0 3-6.2"/><path d="M4 4v5h5"/>');

/* ===== 화면 만들기 ===== */
const step=(n,id,title,deco,opt,hint,body)=>'<article class="step" id="'+id+'"><div class="shead"><span class="num">'+n+'</span><h2>'+title+'</h2><img class="deco" src="../assets/icons/'+deco+'.webp" alt="">'+(opt?'<span class="opt">'+opt+'</span>':'')+'</div><p class="hint">'+hint+'</p>'+body+'</article>';
const own=(id,ph,max,hidden,label)=>'<div class="own"'+(hidden?' hidden':'')+' id="'+id+'Box">'+(label?'<label for="'+id+'">직접 쓰기</label>':'')+'<input id="'+id+'" maxlength="'+max+'" placeholder="'+esc(ph)+'" aria-label="직접 쓰기"></div>';

$('maker').innerHTML=
'<section class="tips" id="tips"><div class="wrap"><div class="phead"><img src="'+ART+'guide.webp" alt=""><div><h2>캐릭터 주문서 잘 쓰는 비법</h2><p>AI는 내가 쓴 만큼만 그려요. 설계하기 전에 여섯 가지 비법을 먼저 알아 둬요.</p></div></div>'
 +'<div class="tipgrid">'+TIPS.map((t,i)=>'<div class="tip"><div class="th"><span class="tn">비법 '+(i+1)+'</span><span class="tw">'+(t[4]==='고치기'?'고치기에서 써요':t[4]+'번 단계에서 써요')+'</span></div><h3>'+t[0]+'</h3><p>'+t[1]+'</p><div class="ex"><div class="bad"><b>✕</b>'+esc(t[2])+'</div><div class="good"><b>○</b>'+esc(t[3])+'</div></div></div>').join('')+'</div>'
 +'<div class="tipgo"><a class="btn red" href="#make">비법 알았어요, 설계 시작! <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v9M4 8.5l4 4 4-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></a></div>'
 +'</div></section>'
+'<div class="wrap main" id="make"><div class="steps">'
 +step(1,'s1',M.topicTitle,ICONS[0],'',M.topicHint||'하나를 고르면 그 주제에 어울리는 구호와 능력이 아래에 나타나요.',(TW?'<div class="sub">우리 고장</div><div class="topics" id="towns"></div>'+own('townOwn',M.townOwnPh,30,true)+'<div class="sub">고장의 자랑거리 <small>하나 골라요</small></div><div class="tabs" role="tablist" id="gtabs"></div>':'')+'<div class="topics" id="topics"></div>'+own('topicOwn',M.topicOwnPh,30,true)+(TW?own('topicDesc',M.topicDescPh,60,true):''))
 +step(2,'s2','캐릭터가 외칠 구호',ICONS[1],'꼭 골라요',M.sloganHint||'그림 속 말풍선에 들어갈 말이에요. 캠페인송 후렴 구호를 그대로 써도 좋아요.','<div id="slogans"><p class="empty">먼저 1번에서 '+W+'를 골라 주세요.</p></div>'+own('sloganOwn',M.sloganPh||'예: 비밀번호는 나만 알기',20,true)+'<p class="lenwarn" id="lenwarn">짧을수록 AI가 글씨를 또렷하게 써요. 12글자 안쪽이 좋아요.</p>')
 +step(3,'s3','무엇을 닮았나요?',ICONS[2],'2개까지',M.lookHint||'묶음을 눌러 골라요. 두 개를 고르면 섞은 모습이 돼요. (예: 자물쇠 + 고양이)','<div class="tabs" role="tablist" id="ltabs"></div><div class="chips" id="looks"></div>'+own('lookOwn',M.lookPh||'예: 택배 상자, 지우개, 우리 학교 은행나무',30,false,true)+'<div class="picked" id="picked"></div>')
 +step(4,'s4','성격, 능력, 소품',ICONS[3],'','성격은 표정과 자세로, 능력과 소품은 몸에 달거나 손에 든 모습으로 그려져요.','<div class="sub">성격 <small>2개까지</small></div><div class="chips" id="pers"></div>'+own('persOwn','예: 겁이 많지만 친구를 위해서는 용감한',30,false,true)+'<div class="sub">특별한 능력 <small>'+W+'에 맞춰 바뀌어요</small></div><div id="powers"><p class="empty">먼저 1번에서 '+W+'를 골라 주세요.</p></div>'+own('powerOwn',M.powerPh||'예: 꼬리를 흔들면 나쁜 댓글이 꽃으로 바뀌어요',40,true)+'<div class="sub">소품 <small>'+(M.noProps?'안 써도 돼요':'2개까지, 안 골라도 돼요')+'</small></div><div class="chips" id="props"'+(M.noProps?' hidden':'')+'></div>'+own('propOwn',M.propPh||'예: 하트 모양 배지, 반짝이는 운동화',30,false,true))
 +step(5,'s5',M.lookTitle||'그림 스타일',ICONS[4],'스타일은 꼭',M.lookNote||'묶음을 눌러 마음에 드는 그림 스타일을 하나 골라요.',(ACTS?'<div class="sub">지금 무얼 하고 있나요? <small>하나 골라요</small></div><div class="chips" id="acts"></div>'+own('actOwn','예: 자전거를 타고 배 배달하기',30,true):'')+(MOODS?'<div class="sub">색 분위기 <small>안 고르면 AI가 어울리게 칠해요</small></div><div class="chips" id="moods"></div>'+own('moodOwn','예: 해 질 녘 노을 느낌',30,true):'')+'<div class="sub">그림 스타일 <small>묶음을 눌러 하나 골라요</small></div><div class="tabs" role="tablist" id="stabs"></div><div class="chips" id="styles"></div><p class="picked" id="stylePicked"></p>'+own('styleOwn','예: 동화책 삽화, 색연필 그림, 판화',30,false,true))
 +step(6,'s6','이름과 그림 구성',ICONS[5],'','이름을 비워 두면 AI가 지어 줘요. 나만의 아이디어를 쓸수록 나만의 캐릭터가 돼요.','<div class="sub">캐릭터 이름 <small>비워 두면 AI가 지어 줘요</small></div><div class="own" style="margin-top:0"><input id="cname" maxlength="16" placeholder="'+esc(M.namePh||'예: 꼭꼭이, 잠금냥')+'" aria-label="캐릭터 이름"></div><div class="sub">어떤 그림으로 받을까요?</div><div class="chips" id="layouts"></div><button type="button" class="exbtn" id="exOpen"'+(LAYOUTS.some(l=>l[2])?'':' hidden')+'><img src="../assets/icons/ui/image.webp" alt="">예시 보기</button>'+own('layoutOwn','예: 친구들과 손잡고 있는 그림',40,true)+(TEXTPOS?'<div id="textBox" hidden><div class="sub">글씨는 어디에 넣을까요? <small>'+"'비우기'"+'는 나중에 내가 글씨를 쓸 자리예요</small></div><div class="chips" id="textpos"></div></div>':'')+(M.places?'<div id="bgBox" hidden><div class="sub">어디를 배경으로 할까요? <small>안 고르면 1번 자랑거리가 배경이 돼요</small></div><div class="chips" id="bgs"></div>'+own('bgOwn','예: 우리 학교 앞 은행나무길, 바닷가 등대',30,true)+'</div>':'')+(GOODS?'<div id="goodsBox" hidden><div class="sub">어떤 굿즈로 만들까요? <small>한 묶음 골라요</small></div><div class="chips" id="goods"></div>'+own('goodsOwn','예: 우산, 필통, 컵 받침',30,true)+'</div>':'')+'<div class="sub">나의 아이디어 <small>꼭 넣고 싶은 모습, 소품, 이야기</small></div><div class="own" style="margin-top:0"><textarea id="idea" rows="2" maxlength="120" placeholder="'+esc(M.ideaPh||'예: 머리에 작은 자물쇠 왕관을 쓰고, 꼬리 끝이 열쇠 모양이에요.')+'" aria-label="나의 아이디어"></textarea></div>')
+'</div>'
+'<aside class="side" id="order" aria-label="그림 주문서"><div class="order">'
 +'<div class="otop"><img id="face" src="'+ART+'think.webp" alt=""><div><h2>캐릭터 그림 주문서</h2><p id="say">'+SAYS[0][1]+'</p></div><span class="seal">주문</span></div>'
 +'<div class="bar"><div class="lbl"><span>나의 캐릭터 설계</span><b id="cnt">0 / 6</b></div><div class="track"><i id="fill"></i></div></div>'
 +'<div class="prompt" id="prompt" aria-live="polite"></div>'
 +'<div class="actions"><button class="btn red big" id="copy" type="button" disabled>'+IC_COPY+'<span>주문서 복사하기</span></button>'
 +'<button class="btn line" id="save" type="button">'+IC_SAVE+'글 파일로 저장</button><button class="btn line" id="reset" type="button">'+IC_RESET+'<span>처음부터 다시</span></button></div></div>'
 +'<div class="ais"><h3>그림 AI 열기</h3><div class="row"><a href="https://gemini.google.com/" target="_blank" rel="noopener">제미나이</a><a href="https://chatgpt.com/" target="_blank" rel="noopener">챗GPT</a><a href="https://www.bing.com/images/create" target="_blank" rel="noopener">빙 이미지</a></div>'
 +'<p>새 창에서 열려요. 선생님이 알려 준 앱을 써요. 빙 이미지는 긴 글이 다 안 들어가서 <button type="button" id="copyShort" style="border:0;background:none;padding:0;color:var(--blue);font-weight:700;text-decoration:underline;cursor:pointer">짧은 주문서 복사</button>를 써요.</p></div>'
+'</aside></div>'
+'<div class="knotline" aria-hidden="true"><img src="../assets/icons/deco/flower-knot.webp" alt=""><img src="../assets/icons/deco/obang-flower.webp" alt=""><img src="../assets/icons/deco/flower-knot.webp" alt=""></div>'+'<section class="part fixp" id="fix"><div class="wrap"><div class="phead"><img src="'+ART+'guide.webp" alt=""><div><h2>그림이 마음에 안 들 때</h2><p>처음부터 다시 하지 말고, 같은 대화창에 고치는 말을 이어서 보내요. 눌러서 복사해요.</p></div></div><div class="fixes" id="fixes"></div>'
 +'<p class="note">그림 AI는 선생님과 함께, 선생님이 정해 준 계정으로 써요. 하루에 만들 수 있는 그림 수가 정해져 있으니 한 번에 한 가지씩 부탁해요.</p></div></section>'
+'<section class="part up" id="upload"><div class="wrap"><div class="phead"><img src="'+ART+'done.webp" alt=""><div><h2>패들렛에 캐릭터 걸기</h2><p>완성한 캐릭터를 우리 반 패들렛에 걸어요. 친구들 캐릭터에 댓글로 응원해 줘요.</p></div></div>'
 +'<div class="upgrid"><div class="upcard"><h3><img src="../assets/icons/checklist.webp" alt="">올리는 순서</h3><p>그림이 완성되면 아래 순서대로 올려요.</p><ol class="howto">'
  +'<li><b>그림 내려받기</b><span>그림 AI에서 그림을 누르고 <em>다운로드</em> 버튼으로 노트북에 저장해요.</span></li>'
  +'<li><b>캐릭터 소개 글 복사하기</b><span>아래 버튼을 누르면 이름, '+W+', 구호, 모습이 한 번에 복사돼요.</span><div class="slot"><div class="sl"><b>패들렛에 올릴 글</b><button type="button" id="cpPost" disabled>복사</button></div><pre id="postOut"></pre></div></li>'
  +'<li><b>패들렛 열고 <em>+</em> 누르기</b><span>제목 칸에 <em>캐릭터 이름과 내 이름</em>을 쓰고, 본문에 복사한 글을 붙여 넣어요.</span></li>'
  +'<li><b>그림 넣고 게시하기</b><span>패들렛의 <em>업로드</em> 버튼으로 내려받은 그림을 올리고 <em>게시</em>를 눌러요.</span></li>'
 +'</ol></div><div class="upcard upgo"><div class="upface"><img src="'+ART+'hi.webp" alt=""><div><b>'+(M.hall||'우리 반 캐릭터 전시관')+'</b><span>버튼을 누르면 선생님이 열어 둔 오늘의 패들렛이 새 창에서 열려요.</span></div></div>'
  +'<a class="btn red pad" id="padGo" href="#" target="_blank" rel="noopener" aria-disabled="true"><img src="../assets/icons/ui/upload.webp" alt="">패들렛에 캐릭터 걸기</a><p class="upstate" id="padState"></p>'
  +(M.room?window.MakerRoom.student:'<button class="tset" type="button" id="tOpen"><img src="../assets/icons/ui/settings.webp" alt="">오늘의 패들렛 주소 넣기</button>')+'</div></div></div></section>'
+'<dialog class="exdlg" id="exDlg" aria-label="그림 구성 예시"><button type="button" class="exx" id="exClose" aria-label="닫기">×</button><button type="button" class="exnav prev" id="exPrev" aria-label="이전 예시">‹</button><figure><img id="exImg" alt=""><div class="exthumbs" id="exgrid"></div><figcaption><b id="exCap"></b><span id="exDesc"></span><button type="button" class="btn red" id="exPick">이 구성으로 고르기</button></figcaption></figure><button type="button" class="exnav next" id="exNext" aria-label="다음 예시">›</button></dialog>'
+(M.room?window.MakerRoom.teacher:'<dialog class="tdlg" id="tDlg" aria-labelledby="tTitle"><div class="th"><img src="../assets/icons/ui/settings.webp" alt=""><h3 id="tTitle">오늘의 패들렛 주소</h3><button type="button" id="tClose" aria-label="닫기">×</button></div><div class="tb">'
 +'<p>오늘 수업 패들렛 주소를 붙여 넣고 저장해요. 저장하면 이 노트북의 \'패들렛에 캐릭터 걸기\' 버튼이 그 패들렛으로 열려요.</p><input id="tUrl" type="url" inputmode="url" placeholder="https://padlet.com/..." aria-label="패들렛 주소"><p class="terr" id="tErr"></p>'
 +'<div class="trow"><button class="btn red" type="button" id="tSave">저장하기</button><button class="btn line" type="button" id="tClear">주소 지우기</button></div></div></dialog>');

/* ===== 상태 ===== */
const S={topic:null,slogan:null,looks:[],tab:0,pers:[],props:[],power:null,act:null,mood:null,style:null,stab:0,layout:LAY0,town:null,gtab:0,goods:null,textpos:null,bg:null};
const FIELDS=['topicOwn','sloganOwn','lookOwn','persOwn','powerOwn','propOwn','styleOwn','layoutOwn','cname','idea'].concat(TW?['townOwn','topicDesc']:[],GOODS?['goodsOwn']:[],M.places?['bgOwn']:[],ACTS?['actOwn']:[],MOODS?['moodOwn']:[]);
const toastEl=document.createElement('div');toastEl.className='toast';toastEl.setAttribute('role','status');document.body.appendChild(toastEl);let tt;
function toast(t){toastEl.textContent=t;toastEl.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>toastEl.classList.remove('on'),1700)}

function chipSet(el,list,key,o={}){
  el.innerHTML='';
  list.forEach((it,i)=>{const b=document.createElement('button');b.type='button';b.className='chip';b.dataset.i=i;
    b.textContent=Array.isArray(it)?it[0]:it;
    b.addEventListener('click',()=>{
      if(o.multi){const a=S[key],k=a.indexOf(i);if(k>=0)a.splice(k,1);else{if(a.length>=o.max){toast(o.max+'개까지 고를 수 있어요');return}a.push(i)}}
      else S[key]=(S[key]===i&&!o.keep)?null:i;
      paint();});
    el.appendChild(b)});
  if(o.own){const b=document.createElement('button');b.type='button';b.className='chip mine';b.textContent='직접 쓰기';b.dataset.i='own';
    b.addEventListener('click',()=>{S[key]=(S[key]==='own')?(o.keep?LAY0:null):'own';paint();if(S[key]==='own')$(o.own).focus()});
    el.appendChild(b)}
}
function paintChips(el,key,multi,max){if(!el)return;
  [...el.children].forEach(b=>{const i=b.dataset.i==='own'?'own':+b.dataset.i;const on=multi?S[key].includes(i):S[key]===i;b.setAttribute('aria-pressed',on);
    if(multi)b.setAttribute('aria-disabled',(!on&&S[key].length>=max)?'true':'false')});}

// 1 주제
const tEl=$('topics');
function topicCard(t,i){const b=document.createElement('button');b.type='button';b.className='tcard';b.dataset.i=i;
  b.innerHTML=(t.ic||'')+'<b>'+esc(t.ko)+'</b><span>'+esc(t.d)+'</span>';
  b.addEventListener('click',()=>{S.topic=(S.topic===i)?null:i;S.slogan=null;S.power=null;buildTopic();buildLooks();paint()});
  tEl.appendChild(b)}
function topicMine(){const b=document.createElement('button');b.type='button';b.className='tcard mine';b.dataset.i='own';b.innerHTML='<b>직접 쓰기</b><span>다른 '+(TW?'자랑거리가':'주제가')+' 있어요</span>';
  b.addEventListener('click',()=>{S.topic=(S.topic==='own')?null:'own';S.slogan=S.topic==='own'?'own':null;S.power=S.topic==='own'?'own':null;buildTopic();buildLooks();paint();if(S.topic==='own')$('topicOwn').focus()});
  tEl.appendChild(b)}
/* 고장 메뉴: 고장 카드 → 묶음 탭 → 자랑거리 카드 */
const inTown=()=>M.topics.map((t,i)=>[t,i]).filter(x=>x[0].town===S.town);
const townGroups=()=>[...new Set(inTown().map(x=>x[0].g))];
function buildTowns(){if(!TW)return;const el=$('towns');el.innerHTML='';
  TW.map((t,i)=>[i,t.name,t.d]).concat([['own','다른 고장','고장 이름을 직접 써요']]).forEach(([k,n,d])=>{const b=document.createElement('button');b.type='button';b.className='tcard'+(k==='own'?' mine':'');b.dataset.i=k;
    b.innerHTML='<b>'+esc(n)+'</b><span>'+esc(d)+'</span>';
    b.addEventListener('click',()=>{S.town=(S.town===k)?null:k;S.gtab=0;S.topic=null;S.slogan=null;S.power=null;S.bg=null;buildBgs();buildTopics();buildTopic();buildLooks();paint();if(S.town==='own')$('townOwn').focus()});
    el.appendChild(b)})}
/* 고장 배경: M.places(고장) = [[장소, 생김새]]. 고른 장소는 이름으로 기억해요 */
const bgList=()=>S.town===null?[]:M.places(S.town);
function buildBgs(){if(!M.places)return;const el=$('bgs');el.innerHTML='';
  if(S.town===null){el.innerHTML='<p class="empty">1번에서 고장을 고르면 배경이 될 장소가 나와요.</p>';return}
  bgList().map(x=>x[0]).concat('own').forEach(k=>{const b=document.createElement('button');b.type='button';b.className='chip'+(k==='own'?' mine':'');b.dataset.k=k;b.textContent=k==='own'?'직접 쓰기':k;
    b.addEventListener('click',()=>{S.bg=(S.bg===k)?null:k;paint();if(S.bg==='own')$('bgOwn').focus()});el.appendChild(b)})}
function buildTopics(){tEl.innerHTML='';
  if(!TW){M.topics.forEach(topicCard);topicMine();return}
  const gt=$('gtabs');gt.innerHTML='';gt.hidden=S.town===null;
  if(S.town===null){tEl.innerHTML='<p class="empty">먼저 위에서 고장을 골라 주세요.</p>';return}
  const gs=townGroups();
  gs.forEach((g,gi)=>{const b=document.createElement('button');b.type='button';b.className='tab';b.setAttribute('role','tab');b.textContent=g;
    b.addEventListener('click',()=>{S.gtab=gi;buildTopics();paint()});gt.appendChild(b)});
  inTown().filter(x=>x[0].g===gs[S.gtab]).forEach(x=>topicCard(x[0],x[1]));topicMine()}
function buildTopic(){
  const t=typeof S.topic==='number'?M.topics[S.topic]:null;
  if(TW){const L=t&&t.looks||[];if(LOOKS[0].items!==L){LOOKS[0].items=L;S.looks=S.looks.filter(x=>x[0]!=='0');if(L.length)S.tab=0}}
  [['slogans','slogan','sloganOwn'],['powers','power','powerOwn']].forEach(([box,key,ownId])=>{
    const r=$(box);
    if(S.topic===null){r.innerHTML='<p class="empty">먼저 1번에서 '+W+'를 골라 주세요.</p>';return}
    if(!t){r.innerHTML='<p class="empty">'+W+'를 직접 썼으니 여기도 아래 칸에 직접 써요.</p>';return}
    const c=document.createElement('div');c.className='chips';r.innerHTML='';r.appendChild(c);
    chipSet(c,key==='slogan'?t.slogans:t.powers,key,{own:ownId});
  });
}
// 3 닮은 모습
const tabs=$('ltabs');
LOOKS.forEach((g,gi)=>{const b=document.createElement('button');b.type='button';b.className='tab';b.setAttribute('role','tab');b.textContent=g.g;
  b.addEventListener('click',()=>{S.tab=gi;buildLooks();paint()});tabs.appendChild(b)});
function buildLooks(){const el=$('looks');el.innerHTML='';
  if(!LOOKS[S.tab].items.length){el.innerHTML='<p class="empty">1번에서 자랑거리를 고르면 어울리는 모습이 여기에 나와요. 다른 묶음에서 고르거나 직접 써도 돼요.</p>';return}
  LOOKS[S.tab].items.forEach((it,i)=>{const id=S.tab+'-'+i,b=document.createElement('button');b.type='button';b.className='chip';b.dataset.k=id;b.textContent=it;
    b.addEventListener('click',()=>{const k=S.looks.indexOf(id);if(k>=0)S.looks.splice(k,1);else{if(S.looks.length>=2){toast('2개까지 고를 수 있어요');return}S.looks.push(id)}paint()});
    el.appendChild(b)});}
const lookName=id=>{const [g,i]=id.split('-').map(Number);return LOOKS[g]&&LOOKS[g].items[i]};
chipSet($('pers'),PERS,'pers',{multi:true,max:2});
chipSet($('props'),PROPS,'props',{multi:true,max:2});
if(ACTS)chipSet($('acts'),ACTS,'act',{own:'actOwn'});
if(MOODS)chipSet($('moods'),MOODS,'mood',{own:'moodOwn'});
const stabs=$('stabs');
STYLE_GROUPS.forEach((g,gi)=>{const b=document.createElement('button');b.type='button';b.className='tab';b.setAttribute('role','tab');b.textContent=g.g;
  b.addEventListener('click',()=>{S.stab=gi;buildStyles();paint()});stabs.appendChild(b)});
function buildStyles(){const el=$('styles');el.innerHTML='';
  STYLES.forEach((st,i)=>{if(st[2]!==S.stab)return;const b=document.createElement('button');b.type='button';b.className='chip';b.dataset.i=i;b.textContent=st[0];
    b.addEventListener('click',()=>{S.style=(S.style===i)?null:i;if(S.style!==null)$('styleOwn').value='';paint()});el.appendChild(b)});}
$('styleOwn').addEventListener('input',()=>{const v=txt('styleOwn');if(v)S.style='own';else if(S.style==='own')S.style=null;paint()});
chipSet($('layouts'),LAYOUTS,'layout',{own:'layoutOwn',keep:LAY0!==null});
if(TEXTPOS)chipSet($('textpos'),TEXTPOS,'textpos');
if(GOODS)chipSet($('goods'),GOODS.map(g=>g.join(' · ')),'goods',{own:'goodsOwn'});
FIELDS.forEach(id=>$(id).addEventListener('input',paint));
// 그림 구성 예시 (선생님이 만든 예시 그림, 눌러서 크게 보기)
const EXDESC=['캐릭터 옆 말풍선에 구호가 들어가요.','캐릭터가 구호 현수막을 들고 있는 세로 포스터예요.','앞모습, 옆모습, 뒷모습을 한 번에 보는 캐릭터 설정화예요.','표정이 다른 스티커 4개. 구호는 한 장에만 들어가요.'];
const exg=$('exgrid');let exAt=0;
LAYOUTS.forEach((l,i)=>{if(!l[2])return;const b=document.createElement('button');b.type='button';b.className='exitem';b.dataset.i=i;
  b.innerHTML='<img src="assets/ex/'+l[2]+'-s.webp" alt="'+esc(l[0])+' 예시" loading="lazy"><span>'+esc(l[0])+'</span>';
  b.addEventListener('click',()=>openEx(i));exg.appendChild(b)});
const EXN=LAYOUTS.filter(l=>l[2]).length; // 예시 그림이 있는 구성만(앞쪽)
function openEx(i){exAt=(i+EXN)%EXN;const l=LAYOUTS[exAt];$('exImg').src='assets/ex/'+l[2]+'.webp';$('exImg').alt=l[0]+' 예시';
  $('exCap').textContent=l[0];[...exg.children].forEach(b=>b.classList.toggle('on',+b.dataset.i===exAt));$('exDesc').textContent=EXDESC[exAt]||'';$('exPick').textContent=S.layout===exAt?'지금 고른 구성이에요':'이 구성으로 고르기';
  if(!$('exDlg').open)$('exDlg').showModal()}
$('exOpen').addEventListener('click',()=>openEx(typeof S.layout==='number'&&S.layout<EXN?S.layout:0));
$('exPrev').addEventListener('click',()=>openEx(exAt-1));$('exNext').addEventListener('click',()=>openEx(exAt+1));
$('exClose').addEventListener('click',()=>$('exDlg').close());
$('exDlg').addEventListener('click',e=>{if(e.target===$('exDlg'))$('exDlg').close()});
$('exDlg').addEventListener('keydown',e=>{if(e.key==='ArrowLeft')openEx(exAt-1);if(e.key==='ArrowRight')openEx(exAt+1)});
$('exPick').addEventListener('click',()=>{S.layout=exAt;paint();$('exDlg').close();toast(LAYOUTS[exAt][0]+'(으)로 골랐어요')});

/* ===== 값 모으기 ===== */
const txt=id=>$(id).value.trim();
function pickOwn(key,list,ownId){return S[key]==='own'?txt(ownId):(S[key]!==null&&list[S[key]]!==undefined)?list[S[key]]:''}
function vals(){
  const t=typeof S.topic==='number'?M.topics[S.topic]:null;
  const looks=S.looks.map(lookName).filter(Boolean);if(txt('lookOwn'))looks.push(txt('lookOwn'));
  const pers=S.pers.map(i=>PERS[i]);if(txt('persOwn'))pers.push(txt('persOwn'));
  const props=S.props.map(i=>PROPS[i]);if(txt('propOwn'))props.push(txt('propOwn'));
  const act=ACTS?pickOwn('act',ACTS,'actOwn'):'',mood=!MOODS||S.mood===null?null:S.mood==='own'?(txt('moodOwn')?[txt('moodOwn'),'']:null):MOODS[S.mood];
  const st=S.style==='own'?(txt('styleOwn')?[txt('styleOwn'),'']:null):S.style!==null?STYLES[S.style]:null;
  const goods=GOODS?(S.goods==='own'?txt('goodsOwn'):S.goods!==null?GOODS[S.goods].join(', '):''):'';
  let lay=S.layout==='own'?(txt('layoutOwn')?[txt('layoutOwn'),txt('layoutOwn')]:null):LAYOUTS[S.layout]||null;
  if(lay&&lay[4]==='goods'){lay=lay.slice();lay[1]=lay[1].replace('{굿즈}',goods||'어울리는 기념품 세 가지')}
  if(lay&&lay[4]==='place'){const n=S.bg==='own'?txt('bgOwn'):S.bg||'',d=(bgList().find(x=>x[0]===S.bg)||[])[1];lay=lay.slice();
    lay[1]=lay[1].replace('{배경}',n?n+(d?'('+d+')':'')+' 풍경':'고장의 자랑거리가 보이는 풍경')+(n?' 배경이 될 '+n+'도 이미지 검색을 해 보고 그려 줘.':'')}
  if(lay)lay=[lay[0],lay[1].replace(/\{([^{}|]*)\|([^{}|]*)\}/g,(_,x,y)=>act?y:x),...lay.slice(2)]; // {하는 일이 없을 때|있을 때}
  let noText=false;
  if(lay&&lay[4]==='text'){const tp=S.textpos!==null?TEXTPOS[S.textpos]:null;lay=lay.slice();lay[1]=lay[1].replace('{글씨}',tp?tp[1]:'구호는 캐릭터와 겹치지 않게 한 줄로 넣어 줘.');noText=!!(tp&&tp[2])}
  const tw=TW?(S.town==='own'?{name:txt('townOwn'),full:txt('townOwn')}:S.town!==null?TW[S.town]:null):null;
  return{town:tw?tw.full:'',tshort:tw?tw.name:'',tdesc:TW?(S.topic==='own'?txt('topicDesc'):t?t.d:''):'',topic:S.topic==='own'?txt('topicOwn'):t?t.ko:'',
    slogan:pickOwn('slogan',t?t.slogans:[],'sloganOwn'),looks,pers,
    power:pickOwn('power',t?t.powers:[],'powerOwn'),props,act,mood,
    style:st,layout:lay,noText,name:txt('cname'),idea:txt('idea')};
}
const placeOf=v=>(v.tshort&&!v.topic.startsWith(v.tshort)?v.tshort+' ':'')+v.topic;
const doneOf=v=>[!!v.topic&&(!TW||!!v.town),!!v.slogan,v.looks.length>0,v.pers.length>0&&!!v.power,!!v.style&&(!ACTS||!!v.act),!!(v.name||v.idea)];
function build(v,html){
  const m=s=>html?'<mark>'+esc(s)+'</mark>':s;let t='';
  t+='너는 누구나 좋아하는 캐릭터를 만드는 캐릭터 디자이너야. 아래 설계도대로 '+M.kind+' 그림을 그려 줘.\n\n';
  if(v.town)t+='[우리 고장] '+m(v.town)+'\n';
  if(v.topic)t+=(TW?'[고장의 자랑거리] ':'[주제] ')+m(v.topic)+(v.tdesc?' ('+v.tdesc+')':'')+'\n';
  t+='[캐릭터 이름] '+(v.name?m(v.name):'캐릭터에 어울리는 이름을 지어 줘')+'\n';
  if(v.looks.length)t+='[닮은 모습] '+v.looks.map(m).join(' + ')+(v.looks.length>1?' (자연스럽게 섞은 모습)':'')+'\n';
  if(v.pers.length)t+='[성격] '+v.pers.map(m).join(', ')+'\n';
  if(v.power)t+='[특별한 능력] '+m(v.power)+'\n';
  if(v.props.length)t+='[소품] '+v.props.map(m).join(', ')+'\n';
  if(v.act)t+='[지금 하는 일] '+m(v.act)+'\n';
  if(v.mood)t+='[색 분위기] '+m(v.mood[0])+(v.mood[1]?' ('+v.mood[1]+')':'')+'\n';
  if(v.style)t+='[그림 스타일] '+m(v.style[0])+(v.style[1]?' ('+v.style[1]+')':'')+'\n';
  if(v.layout)t+='[그림 구성] '+(S.layout==='own'?m(v.layout[1]):m(v.layout[0])+' - '+v.layout[1])+'\n';
  if(v.slogan&&!v.noText)t+='[구호] "'+m(v.slogan)+'"\n';
  if(v.idea)t+='[나의 아이디어] '+m(v.idea)+'\n';
  t+='\n꼭 지켜 줘\n'
   +(TW&&v.topic?'- 먼저 ('+placeOf(v)+')의 이미지 검색을 해 보고, 모양·색·무늬를 캐릭터의 몸이나 옷, 소품에 담아서 우리 고장 캐릭터인 걸 알아볼 수 있게 그려 줘. 검색이 안 되면 위에 쓴 설명을 따라 그려 줘.\n':'')
   +(v.noText?'- 그림 안에 글자는 하나도 넣지 마.\n':v.slogan?'- 구호 "'+v.slogan+'"는 한글 그대로, 글자와 띄어쓰기를 하나도 바꾸지 말고 크고 또렷한 글씨로 넣어 줘. 구호 말고 다른 글자는 넣지 마.\n':'')
   +'- 성격은 표정과 자세로, 특별한 능력은 소품이나 몸의 특징으로 한눈에 보이게 그려 줘.\n'
   +(v.act?'- 캐릭터가 "'+v.act+'" 행동을 하는 모습이 한눈에 보이게 그려 줘.\n':'')
   +(v.props.length?'- 소품은 캐릭터가 손에 들거나 몸에 단 모습으로 꼭 넣어 줘.\n':'')
   +(v.idea?'- 나의 아이디어를 그림에 꼭 넣어 줘.\n':'')
   +(v.layout&&v.layout[3]==='bg'?'- 캐릭터가 화면에서 가장 크게 보이게 하고, 배경은 캐릭터보다 연하게 그려 줘.\n':'- 캐릭터가 화면 가운데에 크게 보이게 하고, 배경은 단순하게 해 줘.\n')
   +'- 무섭거나 폭력적인 모습 없이 밝고 친근하게, 따라 그릴 수 있을 만큼 단순한 모양으로 그려 줘.\n'
   +'- 실제 사람 얼굴, 이미 있는 만화·게임 캐릭터, 상표나 로고'+(TW?', 시·군의 공식 캐릭터':'')+'를 따라 하지 말아 줘.\n'
   +'- 그림을 다 그린 다음, 캐릭터 소개를 3줄로 써 줘: 이름, 성격과 능력, '+(M.introLast||'이 캐릭터가 지켜 주는 약속')+'.';
  return t;
}
function shortText(v){
  const p=[];
  p.push((v.style?v.style[0]+' 스타일의 ':'')+'귀여운 '+(v.topic?(TW?placeOf(v):v.topic)+' ':'')+'캐릭터');
  if(v.looks.length)p.push(v.looks.join('와 ')+'을 닮은 모습');
  if(v.pers.length)p.push(v.pers.join(', ')+' 표정');
  if(v.power)p.push(v.power);
  if(v.props.length)p.push(v.props.join(', ')+' 소품');
  if(v.act)p.push(v.act);
  if(v.mood)p.push(v.mood[0]+' 색 분위기');
  if(v.noText)p.push('글자 없이');else if(v.slogan)p.push((v.layout&&v.layout[4]==='text'?'':'말풍선 안에 ')+'한글로 "'+v.slogan+'"');
  p.push('흰 배경, 가운데에 크게');
  let s=p.join(', ');return s.length>470?s.slice(0,470):s;
}
const FIXES=[
  ['글씨가 틀렸어요','구호 글씨만 정확하게 다시 써 달라고 해요.',v=>'그림은 그대로 두고 구호 글씨만 고쳐 줘. 정확한 글씨는 "'+(v.slogan||'구호')+'"야. 한 글자씩 확인해서 크고 또렷하게 다시 써 줘.'],
  ['너무 복잡해요','선과 색을 줄여 단순하게 그려 달라고 해요.',()=>'같은 캐릭터를 선과 색을 줄여서 더 단순하고 귀엽게 다시 그려 줘. 생김새와 색은 그대로 지켜 줘.'],
  ['주제가 잘 안 보여요','능력과 소품이 더 잘 보이게 해요.',v=>(v.power?'"'+v.power+'"':'특별한 능력')+'이 한눈에 보이게 소품을 더 크게 그려 줘. '+(v.topic?v.topic+' ':'')+'캐릭터라는 게 바로 느껴지게 해 줘.'],
  ['다른 포즈도 보고 싶어요','같은 캐릭터로 새 포즈를 받아요.',()=>'같은 캐릭터가 한 손을 높이 들고 구호를 힘차게 외치는 다른 포즈로 그려 줘. 생김새, 색, 구호 글씨는 그대로 지켜 줘.'],
  ['스티커로 만들고 싶어요','표정이 다른 스티커 4개를 받아요.',()=>'같은 캐릭터로 표정이 다른 스티커 4개(기쁨, 놀람, 응원, 단호함)를 2×2로 그려 줘. 스티커마다 하얀 테두리를 넣고 배경은 흰색으로 해 줘.'],
  ['배경을 깨끗하게','캐릭터만 남기고 배경을 흰색으로 바꿔요.',()=>'캐릭터와 구호는 그대로 두고 배경만 깨끗한 흰색으로 바꿔 줘.'],
];
if(M.fixes)Object.keys(M.fixes).forEach(k=>{FIXES[k]=M.fixes[k]});
const fxEl=$('fixes');
FIXES.forEach(f=>{const b=document.createElement('button');b.type='button';b.className='fx';b.innerHTML='<b>'+f[0]+'</b>'+f[1]+'<em>고치는 말 복사</em>';
  b.addEventListener('click',()=>copyText(f[2](vals()),'복사했어요! 같은 대화창에 붙여 넣어요'));fxEl.appendChild(b)});

function postText(v){
  if(!v.topic&&!v.looks.length)return '';
  const L=[];L.push('🎨 '+(v.name||'(캐릭터 이름)'));
  if(v.town)L.push('우리 고장: '+v.town);
  if(v.topic)L.push(W+': '+v.topic);
  if(v.slogan)L.push('구호: "'+v.slogan+'"');
  if(v.looks.length)L.push('닮은 모습: '+v.looks.join(' + '));
  if(v.pers.length)L.push('성격: '+v.pers.join(', '));
  if(v.power)L.push('특별한 능력: '+v.power);
  if(v.act)L.push('하는 일: '+v.act);
  if(v.props.length)L.push('소품: '+v.props.join(', '));
  if(v.style)L.push('그림 스타일: '+v.style[0]);
  L.push('','한 줄 소개: ');
  return L.join('\n');
}

/* ===== 그리기 ===== */
function paint(){
  [...tEl.children].forEach(b=>b.dataset.i!==undefined&&b.setAttribute('aria-pressed',b.dataset.i==='own'?S.topic==='own':+b.dataset.i===S.topic));
  $('topicOwnBox').hidden=S.topic!=='own';
  if(TW){[...$('towns').children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.i===String(S.town)));$('townOwnBox').hidden=S.town!=='own';$('topicDescBox').hidden=S.topic!=='own';
    [...$('gtabs').children].forEach((b,i)=>b.setAttribute('aria-selected',i===S.gtab))}
  paintChips(document.querySelector('#slogans .chips'),'slogan');paintChips(document.querySelector('#powers .chips'),'power');
  $('sloganOwnBox').hidden=S.slogan!=='own';$('powerOwnBox').hidden=S.power!=='own';
  [...tabs.children].forEach((b,i)=>b.setAttribute('aria-selected',i===S.tab));
  [...$('looks').children].forEach(b=>{const on=S.looks.includes(b.dataset.k);b.setAttribute('aria-pressed',on);b.setAttribute('aria-disabled',(!on&&S.looks.length>=2)?'true':'false')});
  const pk=$('picked');pk.innerHTML='';
  if(S.looks.length){pk.append('고른 것:');S.looks.forEach(id=>{const b=document.createElement('b');b.textContent=lookName(id);const x=document.createElement('button');x.type='button';x.textContent='×';x.setAttribute('aria-label',lookName(id)+' 빼기');
    x.addEventListener('click',()=>{S.looks.splice(S.looks.indexOf(id),1);paint();saveSoon()});b.appendChild(x);pk.appendChild(b)})}
  paintChips($('pers'),'pers',true,2);paintChips($('props'),'props',true,2);if(ACTS){paintChips($('acts'),'act');$('actOwnBox').hidden=S.act!=='own'}if(MOODS){paintChips($('moods'),'mood');$('moodOwnBox').hidden=S.mood!=='own'}
  [...stabs.children].forEach((b,i)=>b.setAttribute('aria-selected',i===S.stab));paintChips($('styles'),'style');
  {const sp=$('stylePicked');sp.innerHTML='';if(typeof S.style==='number'&&STYLES[S.style][2]!==S.stab){sp.append('고른 스타일:');const bb=document.createElement('b');bb.textContent=STYLES[S.style][0]+' ('+STYLE_GROUPS[STYLES[S.style][2]].g+')';sp.appendChild(bb)}}
  paintChips($('layouts'),'layout');$('layoutOwnBox').hidden=S.layout!=='own';
  if(TEXTPOS){$('textBox').hidden=!(typeof S.layout==='number'&&LAYOUTS[S.layout][4]==='text');paintChips($('textpos'),'textpos')}
  if(M.places){$('bgBox').hidden=!(typeof S.layout==='number'&&LAYOUTS[S.layout][4]==='place');[...$('bgs').children].forEach(b=>b.dataset.k&&b.setAttribute('aria-pressed',b.dataset.k===S.bg));$('bgOwnBox').hidden=S.bg!=='own'}
  if(GOODS){$('goodsBox').hidden=!(typeof S.layout==='number'&&LAYOUTS[S.layout][4]==='goods');paintChips($('goods'),'goods');$('goodsOwnBox').hidden=S.goods!=='own'}
  const v=vals(),d=doneOf(v),n=d.filter(Boolean).length;
  d.forEach((x,i)=>$('s'+(i+1)).classList.toggle('done',x));
  $('cnt').textContent=n+' / 6';$('fill').style.width=(n/6*100)+'%';
  const sy=SAYS[Math.min(5,Math.round(n*5/6))];$('face').src=ART+sy[0]+'.webp';$('say').textContent=sy[1];
  const len=v.slogan.replace(/\s/g,'').length,lw=$('lenwarn');
  lw.classList.toggle('bad',len>12);lw.textContent=len>12?'구호가 '+len+'글자예요. 12글자 안쪽으로 줄이면 AI가 글씨를 더 또렷하게 써요.':'짧을수록 AI가 글씨를 또렷하게 써요. 12글자 안쪽이 좋아요.';
  const p=$('prompt');
  if(!v.topic&&!v.looks.length&&!v.style)p.innerHTML='<span class="ph">왼쪽에서 '+(TW?'우리 고장':'주제')+'부터 골라 주세요. 고르는 대로 여기에 그림 AI에게 부탁할 주문서가 써져요.</span>';
  else p.innerHTML=build(v,true);
  const ok=!!((!TW||v.town)&&v.topic&&v.slogan&&v.looks.length&&v.style);
  $('copy').disabled=!ok;
  $('copy').querySelector('span').textContent=ok?'주문서 복사하기':TW&&!v.town?'고장을 먼저 골라요':!v.topic?W+'를 먼저 골라요':!v.slogan?'2번 구호를 골라요':!v.looks.length?'3번 닮은 모습을 골라요':'5번 그림 스타일을 골라요';
  const post=postText(v);
  if(post)$('postOut').textContent=post;else $('postOut').innerHTML='<span class="ph">위에서 캐릭터를 설계하면 여기에 올릴 글이 만들어져요.</span>';
  $('cpPost').disabled=!post;
  saveSoon();
}

async function copyText(t,msg){
  try{await navigator.clipboard.writeText(t)}catch(e){const a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();try{document.execCommand('copy')}catch(_){}a.remove()}
  toast(msg);
}
$('copy').addEventListener('click',()=>{if($('copy').disabled)return;copyText(build(vals(),false),'복사했어요! 그림 AI에 붙여 넣어요')});
$('copyShort').addEventListener('click',()=>{const v=vals();if(!v.topic&&!v.looks.length){toast('먼저 캐릭터를 설계해요');return}copyText(shortText(v),'짧은 주문서를 복사했어요')});
$('save').addEventListener('click',()=>{const v=vals();if($('copy').disabled){toast(W+', 구호, 닮은 모습, 스타일을 먼저 골라요');return}
  const blob=new Blob([build(v,false)],{type:'text/plain;charset=utf-8'});const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);a.download=(v.name||v.topic)+' 캐릭터 주문서.txt';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000);toast('글 파일로 저장했어요')});
$('cpPost').addEventListener('click',()=>copyText(postText(vals()),'올릴 글을 복사했어요. 한 줄 소개를 내 말로 써요'));
let resetArm=0;
$('reset').addEventListener('click',()=>{const rb=$('reset'),lbl=rb.querySelector('span');
  if(Date.now()-resetArm>3000){resetArm=Date.now();lbl.textContent='한 번 더 누르면 다 지워져요';rb.style.borderColor='var(--red)';
    setTimeout(()=>{lbl.textContent='처음부터 다시';rb.style.borderColor=''},3000);return}
  resetArm=0;Object.assign(S,{topic:null,slogan:null,looks:[],tab:0,pers:[],props:[],power:null,act:null,mood:null,style:null,stab:0,layout:LAY0,town:null,gtab:0,goods:null,textpos:null,bg:null});
  FIELDS.forEach(id=>$(id).value='');buildBgs();buildTopics();buildTopic();buildLooks();buildStyles();paint();try{localStorage.removeItem(SAVE_KEY)}catch(e){}$('make').scrollIntoView();toast('처음부터 다시 해요')});

/* ===== 자동 저장 (이 노트북에만) ===== */
const SAVE_KEY='mk-designer-'+M.key+'-v1';let saveT;
function saveSoon(){clearTimeout(saveT);saveT=setTimeout(()=>{try{const f={};FIELDS.forEach(id=>f[id]=$(id).value);localStorage.setItem(SAVE_KEY,JSON.stringify({S,f,tn:TW&&typeof S.topic==='number'?M.topics[S.topic].ko:undefined,ln:typeof S.layout==='number'?LAYOUTS[S.layout][0]:undefined}))}catch(e){}},300)}
function loadWork(){try{const d=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');if(!d||!d.S)return false;
  if(TW){const x=d.S.town;if(x==='own'||(Number.isInteger(x)&&TW[x]))S.town=x;if(Number.isInteger(d.S.gtab)&&townGroups()[d.S.gtab])S.gtab=d.S.gtab}
  const one=(k,len,own)=>{const x=d.S[k];if(x===null||(own&&x==='own')||(Number.isInteger(x)&&x>=0&&x<len))S[k]=x};
  if(d.tn&&TW){const i=M.topics.findIndex(t=>t.ko===d.tn&&t.town===S.town);d.S.topic=i<0?null:i} // 고장 예시가 늘어도 이름으로 찾아요
  one('topic',M.topics.length,true);if(TW&&(S.town===null||(typeof S.topic==='number'&&M.topics[S.topic].town!==S.town)))S.topic=null;
  const t=typeof S.topic==='number'?M.topics[S.topic]:null;
  one('slogan',t?t.slogans.length:0,true);one('power',t?t.powers.length:0,true);
  if(ACTS)one('act',ACTS.length,true);if(MOODS)one('mood',MOODS.length,true);one('style',STYLES.length,true);if(Number.isInteger(d.S.stab)&&STYLE_GROUPS[d.S.stab])S.stab=d.S.stab;if(M.layouts&&Number.isInteger(d.S.layout)){const i=LAYOUTS.findIndex(l=>l[0]===d.ln);d.S.layout=i<0?null:i}one('layout',LAYOUTS.length,true);if(M.places&&(d.S.bg==='own'||bgList().some(x=>x[0]===d.S.bg)))S.bg=d.S.bg;if(TEXTPOS)one('textpos',TEXTPOS.length);if(GOODS)one('goods',GOODS.length,true);if(S.layout===null)S.layout=LAY0;
  if(Number.isInteger(d.S.tab)&&LOOKS[d.S.tab])S.tab=d.S.tab;
  if(TW&&t)LOOKS[0].items=t.looks;
  const arr=(k,ok,max)=>{if(Array.isArray(d.S[k]))S[k]=d.S[k].filter(ok).slice(0,max)};
  arr('looks',x=>typeof x==='string'&&!!lookName(x),2);arr('pers',x=>Number.isInteger(x)&&PERS[x],2);arr('props',x=>!M.noProps&&Number.isInteger(x)&&PROPS[x],2);
  FIELDS.forEach(id=>{if(d.f&&typeof d.f[id]==='string')$(id).value=d.f[id]});
  return S.topic!==null||S.town!==null||FIELDS.some(id=>$(id).value)}catch(e){return false}}

/* ===== 오늘의 패들렛 (모든 메뉴가 같은 주소를 써요) ===== */
const PAD_KEY='mk-designer-padlet';
function cleanUrl(u){u=(u||'').trim();if(!u)return '';if(!/^https?:\/\//i.test(u))u='https://'+u;
  try{const x=new URL(u);return /^https?:$/.test(x.protocol)&&x.hostname.includes('.')?x.href:''}catch(e){return ''}}
function getPad(){try{return localStorage.getItem(PAD_KEY)||''}catch(e){return ''}}
function setPad(u){try{u?localStorage.setItem(PAD_KEY,u):localStorage.removeItem(PAD_KEY)}catch(e){}paintPad()}
function paintPad(){const u=getPad(),a=$('padGo');
  if(u){const x=new URL(u);a.href=u;a.setAttribute('aria-disabled','false');$('padState').innerHTML='오늘의 패들렛: <b>'+esc((x.hostname+x.pathname).slice(0,60))+'</b>'}
  else{a.href='#';a.setAttribute('aria-disabled','true');$('padState').textContent='아직 패들렛 주소가 없어요. 선생님이 알려 준 주소를 아래 \'오늘의 패들렛 주소 넣기\'에 넣으면 열려요.'}}
if(M.room)window.MakerRoom.init({$,esc,toast,cleanUrl});
else{
$('padGo').addEventListener('click',e=>{if(!getPad()){e.preventDefault();toast('아래 \'오늘의 패들렛 주소 넣기\'에 주소를 넣어 주세요')}});
$('tOpen').addEventListener('click',()=>{const u=getPad();$('tUrl').value=u;$('tErr').textContent='';$('tDlg').showModal();if(!u)$('tUrl').focus()});
$('tClose').addEventListener('click',()=>$('tDlg').close());
$('tDlg').addEventListener('click',e=>{if(e.target===$('tDlg'))$('tDlg').close()});
$('tSave').addEventListener('click',()=>{const u=cleanUrl($('tUrl').value);
  if(!u){$('tErr').classList.remove('ok');$('tErr').textContent='주소가 올바르지 않아요. 패들렛에서 공유 → 링크 복사한 주소를 붙여 넣어요.';return}
  const pd=/padlet\./i.test(u);$('tErr').textContent=pd?'저장했어요! 이 노트북에서는 버튼이 바로 열려요.':'패들렛 주소가 아닌 것 같아요. 그래도 저장했어요.';$('tErr').classList.toggle('ok',pd);
  $('tUrl').value=u;setPad(u)});
$('tUrl').addEventListener('keydown',e=>{if(e.key==='Enter')$('tSave').click()});
$('tClear').addEventListener('click',()=>{$('tUrl').value='';setPad('');$('tErr').textContent='주소를 지웠어요.';$('tErr').classList.add('ok')});
{const q=cleanUrl(new URLSearchParams(location.search).get('pad'));if(q)setPad(q)}
paintPad();
}

const had=loadWork();buildTowns();buildBgs();buildTopics();buildTopic();buildLooks();buildStyles();paint();if(had)toast('지난번에 쓰던 내용을 불러왔어요');
})();
