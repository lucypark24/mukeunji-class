/* 코딩장금이 동화 공방 */
(function(){
const $=id=>document.getElementById(id);
const T=window.STORY_TOPICS;
const SAVE='mk-story-v1', PAD='mk-story-padlet', IMG='mk-story-img-v1';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const READERS=['유치원 동생','초등 저학년','초등 고학년','중학생','어른'];
const MOODS=['따뜻한','신나는','웃긴','신비로운','감동적인','모험 가득한'];
const SCENE=[{k:'시작',q:'주인공과 장소를 소개해요',f:'설레고 호기심 가득한 표정'},{k:'문제',q:'어떤 일이 생겼나요?',f:'깜짝 놀라거나 걱정스러운 표정'},{k:'선택',q:'주인공은 어떻게 했나요?',f:'굳게 결심한 표정과 힘찬 몸짓'},{k:'마무리',q:'어떻게 끝나고 무엇을 느꼈나요?',f:'환하게 웃는 기쁜 표정'}];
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
const LAYS=[
  {k:'over-b',t:'그림 아래쪽 비우기',d:'그림 아래쪽 4분의 1을 비워 달라고 해요. 캔바에서 그 자리에 글을 얹어요.',p:'그림 아래쪽 4분의 1은 글을 넣을 수 있게 땅이나 물처럼 단순하게 비워 줘.'},
  {k:'over-t',t:'그림 위쪽 비우기',d:'그림 위쪽 4분의 1을 비워 달라고 해요. 캔바에서 하늘 자리에 글을 얹어요.',p:'그림 위쪽 4분의 1은 글을 넣을 수 있게 하늘처럼 단순하게 비워 줘.'},
  {k:'band',t:'비우지 않기',d:'그림은 꽉 채워 그리고, 캔바에서 그림 옆이나 밑에 글을 넣어요.',p:''}];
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
  scenes:[{t:'',see:''},{t:'',see:''},{t:'',see:''},{t:'',see:''}],title:'',author:'',tools:[],
  lay:'over-b',coverSee:'',coverAI:false};
const S=Object.assign(JSON.parse(JSON.stringify(BLANK)),(()=>{try{return JSON.parse(localStorage.getItem(SAVE))||{}}catch(e){return{}}})());
if(!['over-b','over-t','band'].includes(S.lay))S.lay='band';
let saveT;function save(){clearTimeout(saveT);saveT=setTimeout(()=>{try{localStorage.setItem(SAVE,JSON.stringify(S))}catch(e){}},250)}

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
  row(1,'주인공','누가 나오나요?',
    (tp.heroes.length?`<p class="dex"><b>예시</b>${tp.heroes.map(h=>esc(h.n)).join(' · ')}</p>`:'')+
    `<label class="dlab">이름<input class="din" data-in="name" maxlength="40" value="${esc(S.name)}" placeholder="예: ${esc((tp.heroes[0]||{n:'용감한 아기 고양이 나비'}).n)}"></label>
     <label class="dlab">생김새 <em>그림에서 주인공이 늘 같은 모습으로 나오게 해요.</em><textarea class="din" data-in="look" rows="2" maxlength="160" placeholder="예: ${esc((tp.heroes[0]||{look:'노란 털에 파란 목도리를 두른 아기 고양이, 눈이 크고 동그랗다'}).look)}">${esc(S.look)}</textarea></label>`)+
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
  if(/\[이야기 설계도\]|너는 그림책 작가야/.test(txt)){$('splitMsg')?($('splitMsg').textContent='이건 AI에게 보낸 프롬프트예요. AI가 써 준 동화를 붙여 넣어요.'):0;toast('이건 프롬프트예요. AI가 써 준 동화를 붙여 넣어요.');return}
  if(S.sents.some(s=>s.t!==s.o)&&Date.now()-splitWarn>4000){splitWarn=Date.now();toast('고친 문장이 지워져요. 다시 나누려면 한 번 더 눌러요.');return}
  const r=parseAI(txt);S.sents=r.sents;if(r.title&&!S.title.trim()){S.title=r.title;document.querySelectorAll('.titleIn').forEach(i=>i.value=r.title);renderCover()}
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
- 표정과 몸짓: 장면 글의 감정이 잘 보이게 크게 표현해 줘 (예: ${SCENE[i].f}).
${layP()?'- '+layP()+'\n':''}- 주인공의 생김새, 옷, 색깔은 다른 장면과 같게 하고, 표정과 자세는 장면마다 다르게 그려 줘.`}
function layP(){return (LAYS.find(l=>l.k===S.lay)||{}).p||''}
function renderLays(){$('lays').innerHTML=LAYS.map(l=>`<button type="button" class="chip${S.lay===l.k?' on':''}" data-lay="${l.k}" aria-pressed="${S.lay===l.k}">${l.t}</button>`).join('');
  $('layNote').textContent=(LAYS.find(l=>l.k===S.lay)||{}).d||''}
document.addEventListener('click',e=>{const b=e.target.closest('[data-lay]');if(!b)return;S.lay=b.dataset.lay;renderLays();renderScenes(true);save()});
function coverPrompt(){const name=S.name.trim()||'주인공',look=S.look.trim(),st=styleP(),t=S.title.trim();
  const what=S.coverSee.trim()||`${j(name,'이가')}${S.place.trim()?' '+S.place.trim()+'에서':''} 밝게 웃고 있는 모습`;
  const tl=S.coverAI&&t?`- 그림 위쪽에 "${t}"라는 제목 글씨를 크고 또박또박한 한글로 넣어 줘. 글자는 한 글자도 틀리지 않게 정확히 써 줘. 다른 글자는 넣지 마.`:'- 그림 위쪽 3분의 1은 제목을 넣을 수 있게 하늘처럼 단순하게 비워 줘. 글자는 넣지 마.';
  return `동화 그림책의 표지 그림을 그려 줘.${t?' 책 제목은 "'+t+'"이야.':''}
- 주인공: ${name}${look?'. 생김새: '+look:''}
- 표지 모습: ${what}
- 그림체: ${st||'따뜻한 그림책 그림체'}
${tl}
- 앞에서 그린 장면들과 똑같은 주인공 모습으로 그려 줘.`}
function renderCover(){$('coverIp').textContent=coverPrompt();$('coverSee').value=S.coverSee;$('coverAI').checked=!!S.coverAI}
$('coverSee').addEventListener('input',e=>{S.coverSee=e.target.value;$('coverIp').textContent=coverPrompt();save()});
$('coverAI').addEventListener('change',e=>{S.coverAI=e.target.checked;if(S.coverAI&&S.title.trim().length>12)toast('제목이 12자보다 길면 AI가 글자를 틀리기 쉬워요.');$('coverIp').textContent=coverPrompt();save()});
$('coverCopy').addEventListener('click',()=>copy(coverPrompt(),'표지 그림 프롬프트를 복사했어요.'));
function renderScenes(soft){const el=$('scenes');
  if($('coverIp'))$('coverIp').textContent=coverPrompt();
  if(soft&&el.querySelector('[data-sc]')){S.scenes.forEach((s,i)=>{el.querySelector(`[data-ip="${i}"]`).textContent=imgPrompt(i)});return}
  el.innerHTML=S.scenes.map((s,i)=>`<div class="scn"><div class="sch2"><span class="fn">${i+1}</span><b>${i+1}장 ${SCENE[i].k}</b><em>${SCENE[i].q}</em></div>
    <label><span>장면 글</span><textarea data-sc="${i}" data-k="t" rows="3" placeholder="이 장면의 이야기">${esc(s.t)}</textarea></label>
    <label><span>그림에 담을 모습 <em>비우면 장면 글로 그려요</em></span><textarea data-sc="${i}" data-k="see" rows="2" placeholder="예: 주인공이 개울가에서 쓰레기를 보고 놀라는 모습">${esc(s.see)}</textarea></label>
    <pre class="ip" data-ip="${i}">${esc(imgPrompt(i))}</pre>
    <button class="btn main" type="button" data-ipc="${i}">${i+1}장 그림 프롬프트 복사</button></div>`).join('');
  el.querySelectorAll('textarea').forEach(grow)}
document.addEventListener('input',e=>{const i=e.target.dataset&&e.target.dataset.sc;if(i==null)return;S.scenes[+i][e.target.dataset.k]=e.target.value;grow(e.target);
  $('scenes').querySelector(`[data-ip="${i}"]`).textContent=imgPrompt(+i);renderPost();save()});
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
  g.forEach((x,i)=>S.scenes[i].t=x.join(' '));renderScenes();renderPost();save();toast('고친 동화로 네 장면을 채웠어요.')});

/* ---------- 5 그림책 ---------- */
document.querySelectorAll('.titleIn').forEach(i=>i.value=S.title);$('author').value=S.author;
document.addEventListener('input',e=>{if(!e.target.classList.contains('titleIn'))return;S.title=e.target.value;document.querySelectorAll('.titleIn').forEach(i=>{if(i!==e.target)i.value=S.title});$('coverIp').textContent=coverPrompt();renderPost();save()});
$('author').addEventListener('input',e=>{S.author=e.target.value;renderPost();save()});

function renderPost(){if($('ctexts'))renderCanva();const ed=S.sents.filter(s=>s.sc!==-2&&s.t!==s.o).length;
  const body=S.scenes.map((s,i)=>`${i+1}장 ${SCENE[i].k}\n${s.t.trim()||'(장면 글)'}`).join('\n\n');
  $('post').value=`『${S.title.trim()||'제목'}』
지은이: ${S.author.trim()||'(지은이)'}${topicName()?' · 주제: '+topicName():''}

${body}

글: AI 초안을 점검하고 ${ed?ed+'문장을 ':''}내 말로 고쳤어요.`;grow($('post'))}

/* 캔바에 붙일 글 */
function canvaTexts(){return [{t:'표지',v:(S.title.trim()||'')+(S.author.trim()?'\n'+S.author.trim():'')},...S.scenes.map((s,i)=>({t:`${i+1}장 ${SCENE[i].k}`,v:s.t.trim()}))]}
function renderCanva(){$('ctexts').innerHTML=canvaTexts().map((x,i)=>`<div class="ctx"><b>${x.t}</b><p>${x.v?esc(x.v).replace(/\n/g,'<br>'):'<em>'+(i?'4단계에서 장면 글을 써요':'제목을 써요')+'</em>'}</p><button class="btn ghost sm" type="button" data-ct="${i}">글 복사</button></div>`).join('')}
document.addEventListener('click',e=>{const b=e.target.closest('[data-ct]');if(!b)return;const x=canvaTexts()[+b.dataset.ct];
  if(!x.v){toast('복사할 글이 아직 없어요.');return}copy(x.v,`${x.t} 글을 복사했어요. 캔바에 붙여 넣어요.`)});
/* 패들렛 주소는 선생님 칸에서 (gojang과 같은 방식, Firebase books/st{6자리}) */
const FIREBASE_CONFIG={apiKey:"AIzaSyDyZoYZVophM2sSCTTgVqNwM1OQuh3a2wY",authDomain:"mukeunji-taja.firebaseapp.com",databaseURL:"https://mukeunji-taja-default-rtdb.asia-southeast1.firebasedatabase.app",projectId:"mukeunji-taja",storageBucket:"mukeunji-taja.firebasestorage.app",messagingSenderId:"539401630232",appId:"1:539401630232:web:9591ab8017fd938bb0c96d"};
const ls={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(k,v){try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const FireNet={async init(){const V='https://www.gstatic.com/firebasejs/10.14.1/';let A,Au,D;
    try{[A,Au,D]=await Promise.all([import(V+'firebase-app.js'),import(V+'firebase-auth.js'),import(V+'firebase-database.js')])}catch(e){const x=new Error('noload');x.noload=true;throw x}
    const app=A.initializeApp(FIREBASE_CONFIG,'story');const auth=Au.getAuth(app);await Au.signInAnonymously(auth);this.D=D;this.db=D.getDatabase(app)},
  r(p){return this.D.ref(this.db,p)},async get(p){return (await this.D.get(this.r(p))).val()},
  set(p,v){return this.D.set(this.r(p),v)},remove(p){return this.D.remove(this.r(p))},
  on(p,cb){return this.D.onValue(this.r(p),x=>cb(x.val()),()=>cb(undefined))}};
/* 미리보기(localhost)에서 Firebase를 못 불러오면 이 브라우저 안에서만 이어지는 가짜 저장소 */
const LocalNet={K:'mk-story-localnet',subs:[],async init(){addEventListener('storage',e=>{if(e.key===this.K)this.fire()})},
  db(){return ls.get(this.K)||{}},at(o,p){return p.split('/').reduce((x,k)=>x==null?null:x[k],o)},
  put(p,v){const o=this.db(),ks=p.split('/');let x=o;ks.slice(0,-1).forEach(k=>{x=x[k]=x[k]||{}});if(v==null)delete x[ks.at(-1)];else x[ks.at(-1)]=v;ls.set(this.K,o);this.fire()},
  async get(p){return this.at(this.db(),p)??null},async set(p,v){this.put(p,JSON.parse(JSON.stringify(v)))},async remove(p){this.put(p,null)},
  on(p,cb){const s={p,cb};this.subs.push(s);cb(this.at(this.db(),p)??null);return ()=>{this.subs=this.subs.filter(x=>x!==s)}},
  fire(){this.subs.slice().forEach(s=>s.cb(this.at(this.db(),s.p)??null))}};
let Net=FireNet,netReady=null;
function ready(){if(!netReady)netReady=Net.init().catch(e=>{netReady=null;
    if(e&&e.noload&&Net===FireNet&&/^(localhost|127\.0\.0\.1)$/.test(location.hostname)){Net=LocalNet;return ready()}throw e});return netReady}
const plain=o=>JSON.parse(JSON.stringify(o));
function cleanUrl(u){u=(u||'').trim();if(!u)return '';if(!/^https?:\/\//i.test(u))u='https://'+u;
  try{const x=new URL(u);return /^https?:$/.test(x.protocol)&&x.hostname.includes('.')?x.href:''}catch(e){return ''}}
const shortUrl=u=>{try{const x=new URL(u);return (x.hostname.replace(/^www\./,'')+x.pathname).slice(0,60)}catch(e){return u}};
async function roomOf(nm,pw){const h=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('story-room|'+nm.replace(/\s+/g,'').toLowerCase()+'|'+pw)));
  let n=0;for(let i=0;i<6;i++)n=(n*256+h[i])%1000000;return String(n).padStart(6,'0')}
const ROOM_KEY='mk-story-room',TEACH_KEY='mk-story-teacher';
const book=n=>'books/st'+n;
const Room={num:'',now:null,off:null,
  join(n,quiet){n=String(n||'').replace(/\D/g,'');if(n.length!==6){$('roomErr').textContent='우리 반 번호 6자리를 넣어 주세요.';return}
    $('roomErr').textContent='';this.num=n;ls.set(ROOM_KEY,n);this.off&&this.off();this.now=null;this.paint('여는 중…');
    ready().then(()=>{this.off=Net.on(book(n)+'/now',v=>{if(v===undefined){this.paint('불러오지 못했어요. 인터넷을 확인해 주세요.');return}this.now=v&&v.url?v:null;this.paint()})})
      .catch(()=>this.paint('연결하지 못했어요. 인터넷을 확인해 주세요.'));if(!quiet)toast(n+'번 반에 들어왔어요.')},
  leave(){this.off&&this.off();this.off=null;this.num='';this.now=null;ls.set(ROOM_KEY,null);this.paint();$('roomNum').value='';$('roomNum').focus()},
  paint(msg){const a=$('padGo'),st=$('padState'),local=(localStorage.getItem(PAD)||'');
    const url=this.now?this.now.url:(!this.num&&local?local:'');
    $('roomIn').hidden=!!this.num||!!local;$('roomChange').hidden=!this.num;
    if(url){a.href=url;a.setAttribute('aria-disabled','false')}else{a.href='#';a.setAttribute('aria-disabled','true')}
    if(msg)st.textContent=msg;
    else if(this.now)st.innerHTML='우리 반 '+this.num+'번 · 지금 열린 패들렛: <b>'+esc(this.now.label||shortUrl(this.now.url))+'</b>';
    else if(this.num)st.textContent='우리 반 '+this.num+'번 · 선생님이 아직 패들렛을 열지 않았어요. 잠시 기다려요.';
    else if(local)st.innerHTML='오늘의 패들렛: <b>'+esc(shortUrl(local))+'</b>';
    else st.textContent='선생님이 알려 준 우리 반 번호를 넣으면 버튼이 열려요.'}};
function renderPad(){Room.paint()}
$('padGo').addEventListener('click',e=>{if($('padGo').getAttribute('aria-disabled')==='true'){e.preventDefault();toast(Room.num?'선생님이 패들렛을 열 때까지 기다려요.':'먼저 우리 반 번호를 넣어 주세요.')}});
$('roomGo').addEventListener('click',()=>Room.join($('roomNum').value));
$('roomNum').addEventListener('keydown',e=>{if(e.key==='Enter')Room.join($('roomNum').value)});
$('roomChange').addEventListener('click',()=>Room.leave());
const Tch={num:'',pads:{},now:null,offs:[],
  show(){const on=!!this.num;$('tLogin').hidden=on;$('tMain').hidden=!on;if(on){$('tNum').textContent=this.num;this.draw()}},
  async login(nm,pw,keep){nm=String(nm||'').trim();pw=String(pw||'');const m=$('tErr');m.classList.remove('ok');
    if(!nm){m.textContent='선생님 이름을 넣어 주세요.';$('tName').focus();return}
    if(pw.length<4){m.textContent='비밀번호는 4글자 이상으로 정해 주세요.';$('tPw').focus();return}
    m.textContent='여는 중…';
    try{await ready();const n=await roomOf(nm,pw);const meta=await Net.get(book(n)+'/meta');
      if(meta&&meta.app&&meta.app!=='story'){m.textContent='이 이름과 비밀번호는 쓸 수 없어요. 다른 비밀번호로 정해 주세요.';return}
      if(!meta)await Net.set(book(n)+'/meta',{app:'story',created:Date.now()});
      this.num=n;ls.set(TEACH_KEY,keep?{nm,pw}:null);m.textContent='';this.listen();this.show();
      if(Room.num!==n){localStorage.removeItem(PAD);Room.join(n,true)}}
    catch(e){m.textContent='연결하지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.'}},
  listen(){this.offs.forEach(f=>f&&f());const p=book(this.num);
    this.offs=[Net.on(p+'/pads',v=>{this.pads=v||{};this.draw()}),Net.on(p+'/now',v=>{this.now=v||null;this.draw()})]},
  logout(){this.offs.forEach(f=>f&&f());this.offs=[];this.num='';ls.set(TEACH_KEY,null);$('tPw').value='';this.show()},
  draw(){const ul=$('tPads');const ks=Object.keys(this.pads).sort((a,b)=>(this.pads[b].at||0)-(this.pads[a].at||0));
    ul.innerHTML=ks.length?ks.map(k=>{const d=this.pads[k],on=this.now&&this.now.url===d.url;
      return '<li class="'+(on?'on':'')+'"><div><b>'+esc(d.label||'패들렛')+'</b><span>'+esc(shortUrl(d.url))+'</span></div>'
        +(on?'<em>학생들에게 열림</em><button type="button" class="btn ghost" data-stop>닫기</button>':'<button type="button" class="btn main" data-open="'+k+'">지금 열기</button>')
        +'<button type="button" class="tdel" data-del="'+k+'">지우기</button></li>'}).join('')
      :'<li class="empty">아직 넣은 패들렛이 없어요. 위에 이름과 주소를 넣어 주세요.</li>'},
  async add(){const m=$('tMsg'),u=cleanUrl($('tUrl').value),label=$('tLabel').value.trim();m.classList.remove('ok');
    if(!u){m.textContent='주소가 올바르지 않아요. 패들렛에서 공유 → 링크 복사한 주소를 붙여 넣어요.';$('tUrl').focus();return}
    const k='p'+Date.now().toString(36),d=plain({label:label||shortUrl(u),url:u,at:Date.now()});
    try{await Net.set(book(this.num)+'/pads/'+k,d);if(!this.now)await Net.set(book(this.num)+'/now',d);
      m.classList.add('ok');m.textContent=/padlet\./i.test(u)?'넣었어요.':'넣었어요. 패들렛 주소가 맞는지 한 번 확인해 주세요.';$('tUrl').value='';$('tLabel').value='';$('tLabel').focus()}
    catch(e){m.textContent='저장하지 못했어요. 인터넷을 확인해 주세요.'}},
  async open(k){const d=this.pads[k];if(!d)return;try{await Net.set(book(this.num)+'/now',plain({label:d.label,url:d.url,at:Date.now()}));toast('\''+(d.label||'패들렛')+'\'을 학생들에게 열었어요.')}catch(e){toast('바꾸지 못했어요. 인터넷을 확인해 주세요.')}},
  async stop(){try{await Net.remove(book(this.num)+'/now');toast('학생 버튼을 닫았어요.')}catch(e){}},
  async del(k){const d=this.pads[k];if(!d)return;
    if(this._del!==k){this._del=k;setTimeout(()=>{if(this._del===k)this._del=null},3000);toast('한 번 더 누르면 지워져요.');return}this._del=null;
    try{await Net.remove(book(this.num)+'/pads/'+k);if(this.now&&this.now.url===d.url)await Net.remove(book(this.num)+'/now')}catch(e){toast('지우지 못했어요.')}}};
$('tOpen').addEventListener('click',()=>{Tch.show();$('tDlg').showModal();if(!Tch.num)$('tName').focus()});
$('tClose').addEventListener('click',()=>$('tDlg').close());
$('tDlg').addEventListener('click',e=>{if(e.target===$('tDlg'))$('tDlg').close()});
$('tLog').addEventListener('click',()=>Tch.login($('tName').value,$('tPw').value,$('tKeep').checked));
$('tPw').addEventListener('keydown',e=>{if(e.key==='Enter')$('tLog').click()});
$('tSave').addEventListener('click',()=>Tch.add());
$('tUrl').addEventListener('keydown',e=>{if(e.key==='Enter')Tch.add()});
$('tOut').addEventListener('click',()=>Tch.logout());
$('tLink').addEventListener('click',()=>copy(location.origin+location.pathname+'?room='+Tch.num,'학생용 주소를 복사했어요.'));
$('tPads').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.open)Tch.open(b.dataset.open);else if(b.dataset.del)Tch.del(b.dataset.del);else if('stop' in b.dataset)Tch.stop()});
{const q=new URLSearchParams(location.search),pad=cleanUrl(q.get('pad')),rm=(q.get('room')||'').replace(/\D/g,'');
  if(pad){try{localStorage.setItem(PAD,pad)}catch(e){}}
  const saved=rm.length===6?rm:(ls.get(ROOM_KEY)||'');
  if(saved){$('roomNum').value=saved;Room.join(saved,true)}
  const t=ls.get(TEACH_KEY);if(t&&t.nm){$('tName').value=t.nm;$('tPw').value=t.pw;Tch.login(t.nm,t.pw,true)}}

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

renderTopics();renderDesign();renderPrompt();renderChecks();renderSents();renderStyles();renderLook();renderScenes();renderPost();renderPad();renderEx();renderLays();renderCover();renderCanva();
})();
