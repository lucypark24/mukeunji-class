/* 코딩장금이 동화 공방 */
(function(){
const $=id=>document.getElementById(id);
const T=window.STORY_TOPICS;
const SAVE='mk-story-v1', PAD='mk-story-padlet', IMG='mk-story-img-v1';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const READERS=['유치원 동생','초등 저학년','초등 고학년','중학생','어른'];
const MOODS=['따뜻한','신나는','웃긴','신비로운','감동적인','모험 가득한'];
const SCENE=[{k:'시작',q:'주인공과 장소를 소개해요'},{k:'문제',q:'어떤 일이 생겼나요?'},{k:'선택',q:'주인공은 어떻게 했나요?'},{k:'마무리',q:'어떻게 끝나고 무엇을 느꼈나요?'}];
const STYLE_GROUPS=[
  {g:'그림책 느낌',l:[
    {k:'동화책',p:'따뜻하고 포근한 클래식 동화책 일러스트 그림체'},
    {k:'수채화',p:'부드럽고 맑은 수채화 그림책 그림체'},
    {k:'색연필',p:'따뜻한 색연필 그림책 그림체'},
    {k:'크레파스',p:'아이가 그린 듯한 크레파스 그림체'},
    {k:'파스텔',p:'뽀송하고 부드러운 파스텔 그림체'},
    {k:'구아슈',p:'색이 진하고 포근한 구아슈 물감 그림체'},
    {k:'유화',p:'붓 자국이 살아 있는 따뜻한 유화 그림체'},
    {k:'연필 스케치',p:'연필로 그린 듯한 부드러운 스케치 그림체'}]},
  {g:'만들기 느낌',l:[
    {k:'종이 콜라주',p:'색종이를 오려 붙인 콜라주 그림체'},
    {k:'페이퍼 컷',p:'종이를 여러 겹 오려 쌓은 입체 페이퍼 컷 그림체'},
    {k:'점토 인형',p:'말랑한 점토로 빚은 클레이 인형 그림체'},
    {k:'펠트 인형',p:'폭신한 펠트 천으로 만든 인형 그림체'},
    {k:'판화',p:'굵은 선과 단순한 색의 판화 그림체'},
    {k:'자수',p:'실로 한 땀 한 땀 수놓은 자수 그림체'}]},
  {g:'만화 느낌',l:[
    {k:'만화',p:'선이 또렷하고 색이 밝은 만화 그림체'},
    {k:'웹툰',p:'깔끔한 선과 밝은 색의 웹툰 그림체'},
    {k:'3D 애니메이션',p:'귀여운 3D 애니메이션 그림체'},
    {k:'손그림 애니메이션',p:'따뜻한 손그림 2D 애니메이션 그림체'},
    {k:'귀여운 스티커',p:'흰 테두리가 있는 귀여운 스티커 그림체'},
    {k:'픽셀 아트',p:'게임 같은 픽셀 아트 그림체'}]},
  {g:'우리 전통',l:[
    {k:'수묵 담채',p:'은은한 한국 전통 수묵 담채화 그림체'},
    {k:'민화',p:'선명한 색과 정겨운 모양의 한국 민화 그림체'},
    {k:'한지 그림',p:'한지 결이 느껴지는 부드러운 그림체'},
    {k:'오방색',p:'빨강·파랑·노랑·흰색·검정 오방색이 어우러진 전통 그림체'}]}];
const STYLES=STYLE_GROUPS.flatMap(x=>x.l);
const TOOLS=['Gemini','ChatGPT','Bing 이미지','직접 그림'];
const CHECKS=[
  {k:'mine',t:'내 생각',q:'내가 정한 주인공·문제·해결이 그대로 들어갔나요?',self:'빠진 내 생각을 문장에 직접 넣어요.',fix:'내가 정한 설계도(주인공, 문제, 해결)를 바꾸지 말고 그대로 살려서 다시 써 줘.'},
  {k:'word',t:'알맞은 표현',q:'읽을 사람에게 쉽고, 거칠거나 무서운 말이 없나요?',self:'어려운 낱말은 쉬운 말로, 긴 문장은 둘로 나눠요.',fix:'{reader}{이가} 읽기 쉽게 짧은 문장과 쉬운 낱말로 바꿔 줘. 무섭거나 거친 말은 빼 줘.'},
  {k:'fact',t:'사실과 상상',q:'실제 사실이 틀리거나 상상과 섞이지 않았나요?',self:'틀린 사실은 책이나 믿을 만한 누리집에서 확인해 고쳐요.',fix:'실제 사실과 상상한 부분을 구분해 줘. 확실하지 않은 사실은 빼 줘.'},
  {k:'lesson',t:'교훈',q:'교훈을 설교하지 않고 행동으로 보여 주나요?',self:'"~해야 해요" 대신 주인공이 한 행동으로 바꿔 써요.',fix:'마지막에 교훈을 말로 가르치지 말고, 주인공의 행동으로 보여 줘.'},
  {k:'same',t:'한결같음',q:'주인공의 이름·생김새·성격이 끝까지 같나요?',self:'바뀐 이름이나 모습을 처음 정한 대로 맞춰요.',fix:'주인공의 이름과 생김새, 성격을 처음부터 끝까지 똑같이 유지해 줘.'}];

/* 받침에 따라 조사 고르기 */
function j(w,pair){const t=String(w).trim();const c=t.charCodeAt(t.length-1);let has=false;
  if(c>=0xAC00&&c<=0xD7A3){has=(c-0xAC00)%28!==0}
  const m={'은는':['은','는'],'이가':['이','가'],'을를':['을','를'],'과와':['과','와']}[pair];
  return t+(has?m[0]:m[1])}

/* ---------- 상태 ---------- */
const BLANK={topic:'',topicC:'',name:'',look:'',place:'',problem:'',solve:'',lesson:'',reader:'',mood:'',
  edited:null,ai:'',sents:[],checks:{},fixOpen:null,style:'',styleC:'',
  scenes:[{t:'',see:''},{t:'',see:''},{t:'',see:''},{t:'',see:''}],title:'',author:'',tools:[]};
const S=Object.assign(JSON.parse(JSON.stringify(BLANK)),(()=>{try{return JSON.parse(localStorage.getItem(SAVE))||{}}catch(e){return{}}})());
let saveT;function save(){clearTimeout(saveT);saveT=setTimeout(()=>{try{localStorage.setItem(SAVE,JSON.stringify(S))}catch(e){}},250)}
let IM=(()=>{try{return JSON.parse(localStorage.getItem(IMG))||{}}catch(e){return{}}})();
function saveImgs(){try{localStorage.setItem(IMG,JSON.stringify(IM));return true}catch(e){return false}}

function topic(){return T.find(t=>t.id===S.topic)||null}
function topicName(){return S.topic==='custom'?(S.topicC.trim()||'내가 정한 주제'):(topic()||{}).t||''}

/* ---------- 1 주제 ---------- */
function renderTopics(){
  $('topics').innerHTML=T.map((t,i)=>`<button type="button" class="tc${S.topic===t.id?' on':''}" data-topic="${t.id}" aria-pressed="${S.topic===t.id}">
    <span class="tn">${i+1}</span><b>${esc(t.t)}</b><span>${esc(t.line)}</span></button>`).join('')+
    `<div class="tc other${S.topic==='custom'?' on':''}"><button type="button" data-topic="custom" aria-pressed="${S.topic==='custom'}"><span class="tn">+</span><b>다른 주제</b><span>내가 정한 주제로 써요</span></button>
    ${S.topic==='custom'?`<input id="topicC" maxlength="30" value="${esc(S.topicC)}" placeholder="예: 우리 반 이야기">`:''}</div>`;
  const n=$('topicNote');const tp=topic();
  if(tp&&tp.note){n.hidden=false;n.textContent=tp.note}else n.hidden=true;
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-topic]');if(!b)return;const v=b.dataset.topic;
  if(S.topic!==v){S.topic=v;S.ex='';['name','look','place','problem','solve','lesson'].forEach(k=>S[k]='');S.edited=null}
  renderTopics();renderDesign();renderPrompt();renderEx();save();
  if(v==='custom'){const i=$('topicC');i&&i.focus()}else $('s2').scrollIntoView({behavior:'smooth'})});

/* ---------- 2 설계도 ---------- */
function chips(field,list,label){const cur=S[field].trim();
  return `<div class="chips">${list.map(v=>{const val=label?v[label]:v;return `<button type="button" class="chip${cur===val?' on':''}" data-f="${field}" data-v="${esc(val)}" aria-pressed="${cur===val}">${esc(val)}</button>`}).join('')}</div>`}
function row(n,title,sub,body){return `<div class="drow"><div class="dl"><span class="dn">${n}</span><b>${title}</b><span>${sub}</span></div><div class="dr">${body}</div></div>`}
function inp(field,ph,max){return `<input class="din" data-in="${field}" maxlength="${max||80}" value="${esc(S[field])}" placeholder="${esc(ph)}">`}
function renderDesign(){
  const tp=topic()||{heroes:[],places:[],problems:[],solves:[],lessons:[]};
  if(!S.topic){$('design').innerHTML=`<p class="empty">1단계에서 주제를 먼저 골라요.</p>`;return}
  $('design').innerHTML=
  row(1,'주인공','누가 나오나요?',(tp.heroes.length?chips('name',tp.heroes,'n'):'')+
    `<label class="dlab">이름<input class="din" data-in="name" maxlength="40" value="${esc(S.name)}" placeholder="예: 용감한 아기 고양이 나비"></label>
     <label class="dlab">생김새 <em>그림에서 주인공이 늘 같은 모습으로 나오게 해요.</em><textarea class="din" data-in="look" rows="2" maxlength="160" placeholder="예: 노란 털에 파란 목도리를 두른 아기 고양이, 눈이 크고 동그랗다">${esc(S.look)}</textarea></label>`)+
  row(2,'배경','언제, 어디인가요?',chips('place',tp.places)+inp('place','직접 쓰기 (예: 비 오는 날의 학교 운동장)'))+
  row(3,'문제','어떤 일이 생기나요?',chips('problem',tp.problems)+inp('problem','직접 쓰기',120))+
  row(4,'해결','주인공은 어떻게 하나요?',chips('solve',tp.solves)+inp('solve','직접 쓰기',120))+
  row(5,'교훈','무엇을 전하고 싶나요?',chips('lesson',tp.lessons)+inp('lesson','직접 쓰기'))+
  row(6,'읽을 사람','누가 읽나요?',chips('reader',READERS)+inp('reader','직접 쓰기 (예: 우리 반 친구들)',30))+
  row(7,'분위기','어떤 느낌인가요?',chips('mood',MOODS)+inp('mood','직접 쓰기',30));
}
document.addEventListener('click',e=>{const c=e.target.closest('.chip[data-f]');if(!c)return;const f=c.dataset.f,v=c.dataset.v;
  if(S[f].trim()===v){S[f]='';if(f==='name')S.look=''}
  else{S[f]=v;if(f==='name'){const h=(topic()||{heroes:[]}).heroes.find(x=>x.n===v);if(h)S.look=h.look}}
  renderDesign();renderPrompt();renderLook();save()});
document.addEventListener('input',e=>{const f=e.target.dataset&&e.target.dataset.in;if(!f)return;S[f]=e.target.value;
  e.target.closest('.dr').querySelectorAll('.chip[data-f]').forEach(c=>{const on=c.dataset.v===S[f].trim();c.classList.toggle('on',on);c.setAttribute('aria-pressed',on)});
  renderPrompt();if(f==='look'||f==='name'||f==='place')renderLook();save()});
document.addEventListener('input',e=>{if(e.target.id==='topicC'){S.topicC=e.target.value;renderPrompt();save()}});

function buildPrompt(){const tp=topic();
  const L=[['주제',topicName()],['주인공',S.name.trim()+(S.look.trim()?' (생김새: '+S.look.trim()+')':'')],['배경',S.place],['문제',S.problem],['해결',S.solve],['교훈',S.lesson],['읽을 사람',S.reader],['분위기',S.mood]]
    .filter(x=>String(x[1]).trim()).map(x=>'- '+x[0]+': '+String(x[1]).trim());
  const rules=['맨 위에 "제목: "을 쓰고, 이야기를 네 장면으로 나눠 써 줘.',
    '장면마다 "1장 시작:", "2장 문제:", "3장 선택:", "4장 마무리:"로 시작해.',
    '한 장면은 2~3문장으로, '+(S.reader.trim()?j(S.reader.trim(),'이가')+' 읽기 쉬운':'쉬운')+' 말로 써 줘.',
    '주인공이 스스로 생각하고 선택해서 문제를 풀게 해 줘.',
    '교훈은 설교하지 말고 주인공의 행동으로 보여 줘.',
    '무섭거나 잔인한 장면, 거친 말은 넣지 마.'];
  if(tp&&tp.real)rules.push('실제 인물과 장소의 사실은 바꾸지 마. 확실하지 않은 사실은 쓰지 말고, 상상한 부분은 이야기 끝에 "상상한 부분:"으로 따로 알려 줘.');
  rules.push('그림은 그리지 말고 글만 써 줘.');
  return `너는 그림책 작가야. 아래 이야기 설계도로 짧은 동화를 써 줘.

[이야기 설계도]
${L.join('\n')}

[쓰는 방법]
${rules.map(r=>'- '+r).join('\n')}`}
function renderPrompt(){const ta=$('prompt');
  const todo=[!S.topic&&'주제',!S.name.trim()&&'주인공',!S.place.trim()&&'배경',!S.problem.trim()&&'문제',!S.solve.trim()&&'해결',!S.lesson.trim()&&'교훈'].filter(Boolean);
  $('pTodo').textContent=todo.length?'아직 안 정한 것: '+todo.join(', '):'';
  if(S.edited!=null){ta.value=S.edited;$('pEdited').hidden=false;$('pReset').hidden=false}
  else{ta.value=buildPrompt();$('pEdited').hidden=true;$('pReset').hidden=true}
  ta.style.height='auto';ta.style.height=Math.max(300,ta.scrollHeight+4)+'px'}
$('prompt').addEventListener('input',e=>{S.edited=e.target.value;$('pEdited').hidden=false;$('pReset').hidden=false;save()});
$('pReset').addEventListener('click',()=>{S.edited=null;renderPrompt();save();toast('설계도대로 다시 만들었어요.')});

/* ---------- 3 점검 ---------- */
const MARK=/^\s*[#>*\-\s]*\[?\s*([1-4])\s*장\s*\]?\s*(시작|문제|선택|마무리)?\s*\]?\s*[:：.)\-]?\s*\**\s*/;
function clean(s){return s.replace(/\*\*|__|^#+\s*/g,'').trim()}
function splitSent(s){return (s.match(/[^.!?。…]+[.!?。…]+["'”’)\]]*|[^.!?。…]+$/g)||[]).map(x=>x.trim()).filter(x=>x.length>1)}
function parseAI(txt){let sc=-1,title='',out=[],marks=0,imag=false;
  txt.replace(/\r/g,'').split('\n').forEach(line=>{let l=line.trim();if(!l)return;
    const tm=l.match(/^[#*\s]*제목\s*[:：]\s*(.+)$/);if(tm){title=clean(tm[1]).replace(/^[「『"“]|[」』"”]$/g,'');return}
    if(/^[#*\s]*상상한\s*부분/.test(l)){imag=true}
    const m=l.match(MARK);if(m&&!imag){sc=+m[1]-1;marks++;l=l.slice(m[0].length)}
    l=clean(l);if(!l)return;
    splitSent(l).forEach(s=>out.push({o:s,t:s,sc:imag?-2:sc}))});
  return{title,sents:out,marks}}
$('aiText').value=S.ai;
$('aiText').addEventListener('input',e=>{S.ai=e.target.value;save()});
let splitWarn=0;
$('split').addEventListener('click',()=>{const txt=$('aiText').value.trim();if(!txt){toast('먼저 AI 동화를 붙여 넣어요.');return}
  if(S.sents.some(s=>s.t!==s.o)&&Date.now()-splitWarn>4000){splitWarn=Date.now();toast('고친 문장이 지워져요. 다시 나누려면 한 번 더 눌러요.');return}
  const r=parseAI(txt);S.sents=r.sents;if(r.title&&!S.title.trim()){S.title=r.title;$('title').value=r.title}
  $('splitMsg').textContent=`${r.sents.length}문장으로 나눴어요.`+(r.marks?'':' (장면 표시가 없어서 4단계에서 고르게 나눠요.)');
  renderSents();renderPost();save();$('checks').scrollIntoView({behavior:'smooth',block:'start'})});

function renderChecks(){
  $('checks').innerHTML=CHECKS.map((c,i)=>{const v=S.checks[c.k];return `<div class="ck${v==='ok'?' ok':v==='no'?' no':''}">
    <span class="cn">${i+1}</span><b>${esc(c.t)}</b><p>${esc(c.q)}</p>
    <div class="ckb"><button type="button" data-ck="${c.k}" data-v="ok" aria-pressed="${v==='ok'}">잘됐어요</button><button type="button" data-ck="${c.k}" data-v="no" aria-pressed="${v==='no'}">고칠래요</button></div></div>`}).join('');
  renderFix()}
function renderFix(){const box=$('fixbox');const c=CHECKS.find(x=>x.k===S.fixOpen);if(!c){box.hidden=true;return}box.hidden=false;
  const fix=c.fix.replace('{reader}{이가}',S.reader.trim()?j(S.reader.trim(),'이가'):'읽는 사람이');
  box.innerHTML=`<div class="fx"><span class="tag">고칠 것: ${esc(c.t)}</span>
    <div class="fxw"><div><p class="fxh">내가 직접 고치기</p><p class="fxs">${esc(c.self)}</p><p class="note">아래 '한 문장씩 고치기'에서 바로 고쳐요.</p></div>
    <div><p class="fxh">AI에게 다시 부탁하기</p><p class="fxs ai">${esc(fix)}</p>
    <button class="btn main" type="button" id="fxSend">부탁 글 복사</button></div></div></div>`;
  $('fxSend').onclick=()=>copy(fix+'\n제목과 "1장 시작:"처럼 장면 표시는 그대로 지켜 줘.','복사했어요. AI 대화창에 붙여 넣어요.')}
document.addEventListener('click',e=>{const ck=e.target.closest('[data-ck]');if(!ck)return;const k=ck.dataset.ck,v=ck.dataset.v;
  S.checks[k]=S.checks[k]===v?null:v;S.fixOpen=S.checks[k]==='no'?k:(S.fixOpen===k?null:S.fixOpen);renderChecks();save()});

function renderSents(){const el=$('sents');
  if(!S.sents.length){el.innerHTML=`<p class="empty">1번에 AI 동화를 붙여 넣고 '문장으로 나누기'를 눌러요.</p>`;$('editCnt').textContent='';return}
  let last=null;
  el.innerHTML=S.sents.map((s,i)=>{let head='';if(s.sc!==last){last=s.sc;head=s.sc>=0?`<p class="sch">${s.sc+1}장 ${SCENE[s.sc].k}</p>`:s.sc===-2?`<p class="sch imag">AI가 알려 준 상상한 부분</p>`:''}
    const ch=s.t!==s.o;
    return head+`<div class="sn${ch?' ch':''}"><span class="si">${i+1}</span><div class="sb">
      <textarea data-s="${i}" rows="1">${esc(s.t)}</textarea>
      <p class="orig"${ch?'':' hidden'}>AI 원래 문장: ${esc(s.o)} <button type="button" class="x" data-undo="${i}">되돌리기</button></p></div></div>`}).join('');
  el.querySelectorAll('textarea').forEach(grow);updCnt()}
function updCnt(){const n=S.sents.filter(s=>s.sc!==-2).length,m=S.sents.filter(s=>s.sc!==-2&&s.t!==s.o).length;
  $('editCnt').textContent=n?`AI 문장 ${n}개 중 ${m}개를 내 말로 고쳤어요`:'';$('editCnt').className='cnt'+(m?' good':'')}
document.addEventListener('input',e=>{const i=e.target.dataset&&e.target.dataset.s;if(i==null)return;const s=S.sents[+i];s.t=e.target.value;grow(e.target);
  const box=e.target.closest('.sn');const ch=s.t!==s.o;box.classList.toggle('ch',ch);box.querySelector('.orig').hidden=!ch;updCnt();renderPost();save()});
document.addEventListener('click',e=>{const u=e.target.closest('[data-undo]');if(!u)return;const s=S.sents[+u.dataset.undo];s.t=s.o;renderSents();renderPost();save()});

/* ---------- 4 그림 ---------- */
function renderLook(){const t=$('look2');if(document.activeElement!==t)t.value=S.look;grow(t);renderScenes(true)}
$('look2').addEventListener('input',e=>{S.look=e.target.value;grow(e.target);renderScenes(true);save()});
function styleP(){const s=STYLES.find(x=>x.k===S.style);return S.style==='직접'?S.styleC.trim():s?s.p:''}
function renderStyles(){$('styles').innerHTML=STYLE_GROUPS.map(G=>`<div class="sgrp"><span class="sgl">${G.g}</span><div class="chips">${G.l.map(s=>`<button type="button" class="chip${S.style===s.k?' on':''}" data-st="${s.k}" aria-pressed="${S.style===s.k}">${esc(s.k)}</button>`).join('')}</div></div>`).join('')+
  `<div class="sgrp"><span class="sgl">내가 정하기</span><div class="chips"><button type="button" class="chip${S.style==='직접'?' on':''}" data-st="직접" aria-pressed="${S.style==='직접'}">직접 쓰기</button></div></div>`+
  (S.style==='직접'?`<input class="din" id="styleC" maxlength="60" value="${esc(S.styleC)}" placeholder="예: 동글동글한 스티커 그림체">`:'')}
document.addEventListener('click',e=>{const b=e.target.closest('[data-st]');if(!b)return;S.style=S.style===b.dataset.st?'':b.dataset.st;renderStyles();renderScenes(true);save();if(S.style==='직접')$('styleC').focus()});
document.addEventListener('input',e=>{if(e.target.id==='styleC'){S.styleC=e.target.value;renderScenes(true);save()}});
function imgPrompt(i){const sc=S.scenes[i];const what=(sc.see.trim()||sc.t.trim()||'(장면 글을 먼저 써요)');
  const name=S.name.trim()||'주인공',look=S.look.trim(),st=styleP();
  return `동화 그림책의 ${i+1}번째 장면을 그려 줘. (모두 4장면 중 ${i+1}장 ${SCENE[i].k})
- 주인공: ${name}${look?'. 생김새: '+look:''}
- 장면: ${what}
${S.place.trim()?'- 배경: '+S.place.trim()+'\n':''}- 그림체: ${st||'따뜻한 그림책 그림체'}
- 가로로 넓은 그림으로, 글자나 말풍선은 넣지 마.
- 네 장면 모두 주인공의 얼굴, 옷, 색깔을 똑같이 그려 줘.`}
function renderScenes(soft){const el=$('scenes');
  if(soft&&el.querySelector('[data-sc]')){S.scenes.forEach((s,i)=>{el.querySelector(`[data-ip="${i}"]`).textContent=imgPrompt(i)});return}
  el.innerHTML=S.scenes.map((s,i)=>`<div class="scn"><div class="sch2"><span class="fn">${i+1}</span><b>${i+1}장 ${SCENE[i].k}</b><em>${SCENE[i].q}</em></div>
    <label><span>장면 글</span><textarea data-sc="${i}" data-k="t" rows="3" placeholder="이 장면의 이야기">${esc(s.t)}</textarea></label>
    <label><span>그림에 담을 모습 <em>비우면 장면 글로 그려요</em></span><textarea data-sc="${i}" data-k="see" rows="2" placeholder="예: 주인공이 개울가에서 쓰레기를 보고 놀라는 모습">${esc(s.see)}</textarea></label>
    <pre class="ip" data-ip="${i}">${esc(imgPrompt(i))}</pre>
    <button class="btn main" type="button" data-ipc="${i}">${i+1}장 그림 프롬프트 복사</button></div>`).join('');
  el.querySelectorAll('textarea').forEach(grow)}
document.addEventListener('input',e=>{const i=e.target.dataset&&e.target.dataset.sc;if(i==null)return;S.scenes[+i][e.target.dataset.k]=e.target.value;grow(e.target);
  $('scenes').querySelector(`[data-ip="${i}"]`).textContent=imgPrompt(+i);renderSlots(true);renderPost();save()});
document.addEventListener('click',e=>{const b=e.target.closest('[data-ipc]');if(!b)return;const i=+b.dataset.ipc;
  if(!S.scenes[i].t.trim()&&!S.scenes[i].see.trim()){toast('장면 글을 먼저 써요.');return}
  copy(imgPrompt(i),`${i+1}장 그림 프롬프트를 복사했어요.`)});
let fillWarn=0;
$('fillScenes').addEventListener('click',()=>{const ss=S.sents.filter(s=>s.sc!==-2&&s.t.trim());
  if(!ss.length){toast('3단계에서 AI 동화를 먼저 나눠요.');return}
  if(S.scenes.some(s=>s.t.trim())&&Date.now()-fillWarn>4000){fillWarn=Date.now();toast('지금 쓴 장면 글이 바뀌어요. 그래도 채우려면 한 번 더 눌러요.');return}
  const g=[[],[],[],[]];
  if(ss.some(s=>s.sc>=0)){let cur=0;ss.forEach(s=>{if(s.sc>=0)cur=s.sc;g[cur].push(s.t.trim())})}
  else{const per=Math.ceil(ss.length/4);ss.forEach((s,k)=>g[Math.min(3,Math.floor(k/per))].push(s.t.trim()))}
  g.forEach((x,i)=>S.scenes[i].t=x.join(' '));renderScenes();renderSlots(true);renderPost();save();toast('고친 동화로 네 장면을 채웠어요.')});

/* ---------- 5 그림책 ---------- */
const SLOTS=[{k:'cover',t:'표지'},{k:'0',t:'1장 시작'},{k:'1',t:'2장 문제'},{k:'2',t:'3장 선택'},{k:'3',t:'4장 마무리'}];
function renderSlots(soft){const el=$('slots');
  el.innerHTML=SLOTS.map(s=>{const src=IM[s.k];const txt=s.k==='cover'?(S.title.trim()||'제목을 써요'):(S.scenes[+s.k].t.trim()||'4단계에서 장면 글을 써요');
    return `<div class="slot${src?' has':''}" data-drop="${s.k}"><b>${s.t}</b>
      <label class="pic">${src?`<img src="${src}" alt="${esc(s.t)} 그림">`:`<span>그림 넣기<small>${s.k==='cover'?'비우면 1장 그림':'눌러서 고르거나 끌어다 놓기'}</small></span>`}
      <input type="file" accept="image/*" data-file="${s.k}" hidden></label>
      <p>${esc(txt)}</p>${src?`<button type="button" class="x" data-rmimg="${s.k}">그림 빼기</button>`:''}</div>`}).join('')}
function shrink(file){return new Promise((ok,no)=>{const r=new FileReader();r.onerror=no;r.onload=()=>{const im=new Image();im.onerror=no;im.onload=()=>{
  const M=1100,k=Math.min(1,M/Math.max(im.width,im.height));const c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);
  const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);ok(c.toDataURL('image/jpeg',.8))};im.src=r.result};r.readAsDataURL(file)})}
async function putImg(k,file){if(!file||!/^image\//.test(file.type)){toast('그림 파일을 골라요.');return}
  try{const d=await shrink(file);const old=IM[k];IM[k]=d;if(!saveImgs()){IM[k]=old;if(!old)delete IM[k];toast('기기 저장 공간이 부족해요. 다른 그림을 빼고 다시 넣어요.');return}renderSlots();toast('그림을 넣었어요.')}
  catch(e){toast('이 그림은 넣을 수 없어요. 다른 파일로 해 봐요.')}}
document.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.file;if(k==null)return;putImg(k,e.target.files[0]);e.target.value=''});
document.addEventListener('click',e=>{const b=e.target.closest('[data-rmimg]');if(!b)return;delete IM[b.dataset.rmimg];saveImgs();renderSlots()});
document.addEventListener('dragover',e=>{const d=e.target.closest('[data-drop]');if(d){e.preventDefault();d.classList.add('over')}});
document.addEventListener('dragleave',e=>{const d=e.target.closest('[data-drop]');if(d)d.classList.remove('over')});
document.addEventListener('drop',e=>{const d=e.target.closest('[data-drop]');if(!d)return;e.preventDefault();d.classList.remove('over');putImg(d.dataset.drop,e.dataTransfer.files[0])});

function renderTools(){$('tools').innerHTML=TOOLS.map(t=>`<button type="button" class="chip${S.tools.includes(t)?' on':''}" data-tool="${t}" aria-pressed="${S.tools.includes(t)}">${t}</button>`).join('')}
document.addEventListener('click',e=>{const b=e.target.closest('[data-tool]');if(!b)return;const t=b.dataset.tool;S.tools=S.tools.includes(t)?S.tools.filter(x=>x!==t):S.tools.concat(t);renderTools();renderPost();save()});
$('title').value=S.title;$('author').value=S.author;
$('title').addEventListener('input',e=>{S.title=e.target.value;renderSlots();renderPost();save()});
$('author').addEventListener('input',e=>{S.author=e.target.value;renderPost();save()});

function renderPost(){const ed=S.sents.filter(s=>s.sc!==-2&&s.t!==s.o).length;
  const body=S.scenes.map((s,i)=>`${i+1}장 ${SCENE[i].k}\n${s.t.trim()||'(장면 글)'}`).join('\n\n');
  $('post').value=`『${S.title.trim()||'제목'}』
지은이: ${S.author.trim()||'(지은이)'}${topicName()?' · 주제: '+topicName():''}

${body}

글: AI 초안을 점검하고 ${ed?ed+'문장을 ':''}내 말로 고쳤어요.
그림 만든 도구: ${S.tools.length?S.tools.join(', '):'(그림을 만든 도구)'}`;grow($('post'))}

/* 그림책 보기 */
let pg=0;
function pages(){const cover=IM.cover||IM['0']||'';
  return [{cover:1,img:cover},...S.scenes.map((s,i)=>({img:IM[String(i)]||'',n:i+1,t:s.t.trim()})),{end:1}]}
function showPage(){const P=pages();pg=Math.max(0,Math.min(P.length-1,pg));const p=P[pg];const v=$('bView');
  if(p.cover)v.innerHTML=`<div class="pcover">${p.img?`<img src="${p.img}" alt="">`:''}<div class="ct"><h2>${esc(S.title.trim()||'제목 없는 그림책')}</h2><p>${esc(S.author.trim()||'')}</p></div></div>`;
  else if(p.end)v.innerHTML=`<div class="pend"><h2>끝</h2><p>${esc(S.title.trim()||'')}</p><p class="cr">글 · ${esc(S.author.trim()||'지은이')}${S.tools.length?'<br>그림 · '+esc(S.tools.join(', ')):''}</p><img src="assets/win.webp" alt=""></div>`;
  else v.innerHTML=`<div class="pin${p.img?'':' noimg'}">${p.img?`<div class="pimg"><img src="${p.img}" alt="${p.n}장 그림"></div>`:''}<div class="ptxt"><span class="pn">${p.n}</span><p>${esc(p.t||'(4단계에서 장면 글을 써요)')}</p></div></div>`;
  $('bPage').textContent=pg===0?'표지':p.end?'끝':`${p.n} / 4`;
  $('bPrev').disabled=pg===0;$('bNext').disabled=pg===P.length-1}
$('openBook').addEventListener('click',()=>{if(!S.scenes.some(s=>s.t.trim())){toast('4단계에서 장면 글을 먼저 써요.');return}pg=0;$('book').hidden=false;document.body.style.overflow='hidden';showPage();$('bNext').focus()});
function closeBook(){if(document.fullscreenElement)document.exitFullscreen();$('book').hidden=true;document.body.style.overflow=''}
$('bClose').addEventListener('click',closeBook);
$('bPrev').addEventListener('click',()=>{pg--;showPage()});$('bNext').addEventListener('click',()=>{pg++;showPage()});
$('bFull').addEventListener('click',()=>{const b=$('book');if(document.fullscreenElement)document.exitFullscreen();else if(b.requestFullscreen)b.requestFullscreen()});
document.addEventListener('keydown',e=>{if($('book').hidden)return;if(e.key==='ArrowRight'||e.key===' '){e.preventDefault();pg++;showPage()}else if(e.key==='ArrowLeft'){pg--;showPage()}else if(e.key==='Escape'&&!document.fullscreenElement)closeBook()});
{let x0=null;$('bView').addEventListener('touchstart',e=>{x0=e.touches[0].clientX},{passive:true});
 $('bView').addEventListener('touchend',e=>{if(x0==null)return;const dx=e.changedTouches[0].clientX-x0;if(Math.abs(dx)>50){pg+=dx<0?1:-1;showPage()}x0=null})}

/* ---------- 패들렛 ---------- */
function cleanUrl(u){u=(u||'').trim();if(!u)return'';if(!/^https?:\/\//i.test(u))u='https://'+u;try{const x=new URL(u);return /^https?:$/.test(x.protocol)?x.href:''}catch(e){return''}}
function padUrl(){try{return localStorage.getItem(PAD)||''}catch(e){return''}}
function renderPad(){const u=padUrl();const a=$('padGo');a.href=u||'#';a.classList.toggle('off',!u);
  $('padMsg').textContent=u?'선생님이 알려 준 패들렛이 열려요.':'선생님이 알려 준 패들렛 주소를 먼저 넣어요.';$('padSet').textContent=u?'주소 바꾸기':'패들렛 주소 넣기'}
$('padGo').addEventListener('click',e=>{if(!padUrl()){e.preventDefault();$('padIn').hidden=false;$('padUrl').focus()}});
$('padSet').addEventListener('click',()=>{$('padIn').hidden=!$('padIn').hidden;$('padUrl').value=padUrl();if(!$('padIn').hidden)$('padUrl').focus()});
$('padSave').addEventListener('click',()=>{const u=cleanUrl($('padUrl').value);if(!u){toast('주소를 확인해 주세요.');return}
  try{localStorage.setItem(PAD,u)}catch(e){}$('padIn').hidden=true;renderPad();toast(/padlet\./i.test(u)?'패들렛 주소를 넣었어요.':'넣었어요. 패들렛 주소가 맞는지 한 번 확인해 주세요.')});
$('padUrl').addEventListener('keydown',e=>{if(e.key==='Enter')$('padSave').click()});
{const q=new URLSearchParams(location.search).get('pad');const u=cleanUrl(q);if(u){try{localStorage.setItem(PAD,u)}catch(e){}}}

/* ---------- 복사·알림·다시 ---------- */
function grow(t){if(!t)return;t.style.height='auto';t.style.height=(t.scrollHeight+4)+'px'}
function toast(m){const t=$('toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('on'),2400)}
function copy(text,msg){const done=()=>toast(msg||'복사했어요.');
  if(navigator.clipboard&&window.isSecureContext)navigator.clipboard.writeText(text).then(done,()=>fallback(text,done));else fallback(text,done)}
function fallback(text,done){const ta=document.createElement('textarea');ta.value=text;ta.style.cssText='position:fixed;opacity:0';document.body.appendChild(ta);ta.select();try{document.execCommand('copy');done()}catch(e){toast('복사가 안 돼요. 글을 직접 골라 복사해 주세요.')}ta.remove()}
document.addEventListener('click',e=>{const b=e.target.closest('[data-copy]');if(!b)return;const id=b.dataset.copy;
  if(id==='prompt'&&!S.topic){toast('1단계에서 주제를 먼저 골라요.');return}
  if(id==='post'&&!S.scenes.some(s=>s.t.trim())){toast('4단계에서 장면 글을 먼저 써요.');return}
  copy($(id).value,{prompt:'프롬프트를 복사했어요. AI에 붙여 넣어요.',post:'패들렛에 올릴 글을 복사했어요.'}[id])});
let resetT=0;$('resetAll').addEventListener('click',e=>{if(Date.now()-resetT>3000){resetT=Date.now();e.target.textContent='한 번 더 누르면 그림까지 지워져요';setTimeout(()=>e.target.textContent='처음부터 다시',3000);return}
  try{localStorage.removeItem(SAVE);localStorage.removeItem(IMG)}catch(x){}location.href=location.pathname});

/* 4장면 예시 */
const EXAMPLES=[
  {k:'bear',t:'북극곰 포근이 (환경)',line:'생김새 문장을 네 장면에 똑같이 넣었더니, 북극곰 포근이가 끝까지 같은 모습으로 나왔어요.',img:'ex',
   cap:['개울가에 놀러 온 포근이','쓰레기 가득한 개울을 보고 걱정하는 포근이','친구들과 쓰레기를 줍는 포근이','깨끗해진 개울에서 기뻐하는 포근이']},
  {k:'yi',t:'로봇 이순신 (우리 고장 영웅)',line:'로봇 이순신의 생김새 문장(남색 갑옷, 붉은 술 투구, 거북선 무늬)을 똑같이 넣었더니, 네 장면 모두 같은 로봇이 나왔어요.',img:'yi',
   cap:['우리 학교에 나타난 로봇 이순신','학예회 준비로 다투는 친구들','작은 배들이 함께 가는 그림으로 힘 모으기','함께 무대에 선 친구들과 로봇 이순신']}];
function exKey(){return S.ex||(S.topic==='hero'?'yi':'bear')}
function renderEx(){const x=EXAMPLES.find(e=>e.k===exKey());
  $('exTabs').innerHTML=EXAMPLES.map(e=>`<button type="button" class="chip${e.k===x.k?' on':''}" data-ex="${e.k}" aria-pressed="${e.k===x.k}">${esc(e.t)}</button>`).join('');
  $('exLine').textContent=x.line;
  $('exGrid').innerHTML=x.cap.map((c,i)=>`<button type="button" data-zoom="assets/${x.img}${i+1}.webp"><img src="assets/${x.img}${i+1}.webp" alt="${i+1}장 ${SCENE[i].k}: ${esc(c)}" loading="lazy"><span><b>${i+1}</b>${SCENE[i].k}</span></button>`).join('')}
document.addEventListener('click',e=>{const b=e.target.closest('[data-ex]');if(!b)return;S.ex=b.dataset.ex;renderEx();save()});

/* 예시 크게 보기 */
document.addEventListener('click',e=>{const b=e.target.closest('[data-zoom]');if(b){$('zoomImg').src=b.dataset.zoom;$('zoomImg').alt=b.querySelector('img').alt;$('zoom').hidden=false;return}
  if(e.target.id==='zoom'||e.target.id==='zoomX')$('zoom').hidden=true});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('zoom').hidden)$('zoom').hidden=true});

renderTopics();renderDesign();renderPrompt();renderChecks();renderSents();renderStyles();renderLook();renderScenes();renderSlots();renderTools();renderPost();renderPad();renderEx();
})();
