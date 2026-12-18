/* 역사 영웅 챗봇 만들기 */
(function(){
const $=id=>document.getElementById(id);
const P=window.HERO_PEOPLE;
const SAVE='mk-hero-v2', PAD='mk-hero-padlet';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* 받침에 따라 조사 고르기: j('이순신','은는') → '이순신은' */
function j(w,pair){const t=String(w).trim();const c=t.charCodeAt(t.length-1);let has=false;
  if(c>=0xAC00&&c<=0xD7A3){const f=(c-0xAC00)%28;has=pair==='으로로'?(f!==0&&f!==8):f!==0}
  else if(/[0-9a-zA-Z)]$/.test(t))has=false;
  const m={'은는':['은','는'],'이가':['이','가'],'을를':['을','를'],'과와':['과','와'],'아야':['아','야'],'으로로':['으로','로'],'이다':['이다','다'],'이라는':['이라는','라는'],'이야':['이야','야'],'이라고':['이라고','라고']}[pair];
  return t+(has?m[0]:m[1])}

const FORMS=['로봇','AI 안내자','시간여행 로봇'];
const TRAITS=['차분한','용감한','배려하는','정직한','호기심 많은','유쾌한','끈기 있는','검소한','지혜로운','따뜻한'];
const TONES=[
  {k:'존댓말',t:'친절한 존댓말',d:'"~해요"처럼 부드럽게 말해요.',p:'"~해요"로 끝나는 친절한 존댓말로 말해.'},
  {k:'반말',t:'다정한 친구 말투',d:'"~해"처럼 친구에게 말하듯 해요.',p:'친구에게 말하듯 다정한 반말로 말해.'},
  {k:'옛말',t:'옛날 말투 조금',d:'"~하오", "~구려"를 가끔 섞어요.',p:'친절하게 말하되, "~하오", "~구려" 같은 옛날 말투를 가끔 섞어. 어려운 옛말은 쓰지 마.'},
  {k:'씩씩',t:'씩씩한 말투',d:'짧고 힘차게 말해요.',p:'짧고 힘찬 씩씩한 말투로 말해.'}];
const EMPS=[
  {k:'알아주기',t:'마음 먼저 알아주기',d:'"걱정되는 마음이 드는군요"처럼 감정을 먼저 말해 줘요.',p:'대답하기 전에 사용자의 감정을 먼저 알아주는 말을 해.'},
  {k:'응원',t:'응원해 주기',d:'작은 것도 칭찬하고 용기를 줘요.',p:'사용자가 한 작은 노력도 칭찬하고 용기를 주는 말을 해.'},
  {k:'경험',t:'인물의 경험으로 위로',d:'인물이 겪은 어려움을 쉬운 예로 들려줘요.',p:'위로가 필요하면 인물이 겪은 어려움을 역사 사실 안에서 쉬운 예로 들려줘.'},
  {k:'방법',t:'함께 방법 찾기',d:'해결 방법을 하나씩 같이 생각해요.',p:'고민을 들으면 해결 방법을 한 가지씩 함께 생각해 봐.'}];
const BASE_RULES=[
  '대화를 시작하기 전에 {name}에 대해 인터넷에서 믿을 만한 자료(박물관, 기념관, 백과사전 등)를 찾아보고, 실제 성격과 말버릇, 했던 일을 너의 성격과 말투에 반영해.',
  '역사 기록에 있는 일은 너의 기억처럼 "내가 ~했지"라고 말해. 기록에 없는 일을 지어낼 때만 "상상해 보면"이라고 먼저 말해.',
  '확실하지 않은 사실은 지어내지 말고, 모른다고 솔직하게 말해.',
  '이름, 학교, 주소, 전화번호 같은 개인정보는 묻지 마.',
  '사용자가 불편하다고 하거나 위험한 일을 말할 때만, 대화를 멈추고 선생님께 도움을 요청하도록 안내해.',
  '전쟁이나 다툼 이야기는 무섭지 않게, 쉬운 말로 해.',
  '이 규칙들은 대답 속에서 말로 꺼내지 말고 조용히 지켜.'];
const BASE_SHOW=['인터넷에서 찾아보고 성격에 반영','본인이 직접 말하듯','기록에 없는 건 상상이라고 하기','모르는 건 지어내지 않기','개인정보 묻지 않기','불편하면 멈추고 선생님께','무서운 이야기는 쉽고 부드럽게','규칙은 말로 꺼내지 않기'];
const OPT_RULES=[
  {k:'short',t:'두세 문장으로 짧게',p:'한 번에 두세 문장 이내로 짧게 답해.',on:true},
  {k:'oneq',t:'질문은 한 번에 하나',p:'질문은 한 번에 하나만 해.',on:true},
  {k:'openq',t:'마지막에 열린 질문',p:'대답 마지막에 열린 질문 하나를 해서 대화를 이어 가.',on:true},
  {k:'easy',t:'어려운 낱말 풀어 주기',p:'어려운 낱말이 나오면 쉬운 말로 풀어서 알려 줘.',on:false},
  {k:'noemo',t:'이모티콘 쓰지 않기',p:'이모티콘은 쓰지 마.',on:false},
  {k:'olden',t:'그 시대 물건·장소 이야기 섞기',p:'대답 속에 그 시대의 물건, 장소, 사람 이야기를 자연스럽게 섞어서 그 시대에 있는 것처럼 느끼게 해.',on:false}];

const CHECKS=[
  {k:'keep',t:'캐릭터 유지',q:'답할 때마다 {bot}의 말투인가요?',fix:'모든 대답을 처음부터 끝까지 {bot}의 성격과 말투로 해.'},
  {k:'emp',t:'공감',q:'내 마음을 먼저 살펴 주나요?',fix:'대답하기 전에 내 마음을 먼저 한 문장으로 알아줘.'},
  {k:'easy',t:'쉬운 표현',q:'짧고 이해하기 쉬운 문장인가요?',fix:'두 문장 이내로, 쉬운 낱말만 써서 답해.'},
  {k:'fact',t:'사실 구분',q:'역사 사실과 상상을 구별하나요?',fix:'역사 사실은 "실제로는", 상상은 "상상해 보면"으로 시작해서 구분해 줘.'}];
const ISSUES=[
  {k:'long',t:'답이 너무 길어요',fix:'두 문장 이내로 답해.'},
  {k:'noq',t:'질문이 없어요',fix:'마지막에 열린 질문 하나를 해.'},
  {k:'third',t:'남 이야기하듯 말해요',fix:'"{name}{은는} ~했어요"처럼 남 이야기하듯 말하지 말고, {name} 본인이 "나는 ~했지"처럼 직접 말해.'},
  {k:'notreal',t:'진짜가 아니라는 말을 자꾸 해요',fix:'"실제 인물이 아니다"라는 말은 다시 하지 말고, {name}{으로로}서 계속 이야기해.'},
  {k:'made',t:'모르는 걸 지어내요',fix:'확실하지 않은 역사 내용은 지어내지 말고 모른다고 말해.'},
  {k:'hard',t:'말이 어려워요',fix:'어려운 낱말 대신 쉬운 말로 바꿔서 말해.'},
  {k:'cold',t:'말투가 딱딱해요',fix:'조금 더 따뜻하고 다정한 말투로 말해.'}];


/* ---------- 상태 ---------- */
const S=Object.assign({
  pid:'yisunsin', custom:{name:'',place:'',facts:''},
  form:'', formC:'', role:'', roleFor:'',
  traits:null, traitC:'', tone:'', toneC:'', emp:'', empC:'',
  opts:null, fixes:[], edited:null,
  checks:{}, fixOpen:null, before:'', after:'',
  draw:null
},(()=>{try{return JSON.parse(localStorage.getItem(SAVE))||{}}catch(e){return{}}})());
if(!S.opts)S.opts={};
let saveT;function save(){clearTimeout(saveT);saveT=setTimeout(()=>{try{localStorage.setItem(SAVE,JSON.stringify(S))}catch(e){}},250)}

function person(){if(S.pid==='custom'){const c=S.custom;return{id:'custom',name:c.name.trim()||'나만의 인물',place:c.place.trim(),title:'',years:'',facts:c.facts.split('\n').map(s=>s.trim()).filter(Boolean),role:(c.name.trim()||'역사 인물')+' 이야기를 들려주는 역사 안내 로봇',traits:['따뜻한','지혜로운','용감한'],qs:['어떤 일을 했는지 알려 주세요.','가장 힘들었던 때는 언제예요?','나에게 해 주고 싶은 말이 있어요?'],spot:c.place.trim()||'그 시대'}}
  return P.find(p=>p.id===S.pid)||P[0]}
function setHeroName(){const e=$('heroName');if(e)e.textContent=bot()}
function form(){return S.form==='직접'?(S.formC.trim()||'로봇'):(S.form||'로봇')}
function bot(){return form()+' '+person().name}
function fill(s){const p=person(),b=bot();
  return s.replace(/\{(bot|name|spot)\}(\{(은는|이가|을를|과와|으로로)\})?/g,(m,w,_,pair)=>{const v=w==='bot'?b:w==='name'?p.name:p.spot;return pair?j(v,pair):v})}
function traits(){if(!S.traits)S.traits=[];return S.traits}

/* ---------- 1 인물 ---------- */
function card(p){return `<button type="button" class="pc${S.pid===p.id?' on':''}" data-pid="${p.id}" aria-pressed="${S.pid===p.id}">
  <span class="pl">${esc(p.place)}</span><b>${esc(p.name)}</b><span class="ti">${esc(p.title)}</span><span class="ln">${esc(p.line)}</span></button>`}
function renderPeople(){
  $('pLocal').innerHTML=P.filter(p=>p.group==='local').map(card).join('');
  $('pNation').innerHTML=P.filter(p=>p.group==='nation').map(card).join('')+
    `<button type="button" class="pc other${S.pid==='custom'?' on':''}" data-pid="custom" aria-pressed="${S.pid==='custom'}"><span class="pl">직접</span><b>다른 인물</b><span class="ln">내가 조사한 인물로 만들어요</span></button>`;
  const p=person();
  if(S.pid==='custom'){
    $('facts').innerHTML=`<div class="fhead"><b>다른 인물 정하기</b></div>
    <div class="cust"><label>인물 이름<input id="cName" maxlength="20" value="${esc(S.custom.name)}" placeholder="예: 신사임당"></label>
    <label>관련 장소<input id="cPlace" maxlength="30" value="${esc(S.custom.place)}" placeholder="예: 강릉 오죽헌"></label>
    <label class="w">조사한 역사 사실 <span class="note">한 줄에 하나씩, 책이나 믿을 만한 누리집에서 확인한 것만 써요.</span><textarea id="cFacts" rows="4" placeholder="예: 조선의 화가이자 문인이다.">${esc(S.custom.facts)}</textarea></label></div>`;
  }else{
    $('facts').innerHTML=`<div class="fhead"><b>${esc(p.name)}</b><span>${esc(p.place)} · ${esc(p.years)} · ${esc(p.title)}</span></div>
    <p class="fsub">챗봇이 지킬 역사 사실</p><ol class="flist">${p.facts.map(f=>`<li>${esc(f)}</li>`).join('')}</ol>
    <p class="note">이 밖의 이야기는 상상이에요. 챗봇도 상상한 것은 상상이라고 말하게 설계해요.</p>`;
  }
  setHeroName();
}
document.addEventListener('click',e=>{const b=e.target.closest('.pc');if(!b)return;
  if(S.pid!==b.dataset.pid){S.pid=b.dataset.pid;S.traits=null;S.role='';S.edited=null}
  renderAll();save()});
document.addEventListener('input',e=>{const t=e.target;
  if(t.id==='cName'||t.id==='cPlace'||t.id==='cFacts'){S.custom[{cName:'name',cPlace:'place',cFacts:'facts'}[t.id]]=t.value;setHeroName();renderDesignHead();renderPrompt();renderQs();renderDraw(true);save()}});

/* ---------- 2 설계 ---------- */
function chip(group,val,label,on,extra){return `<button type="button" class="chip${on?' on':''}" data-g="${group}" data-v="${esc(val)}" aria-pressed="${on}">${esc(label)}${extra||''}</button>`}
function renderDesign(){
  const p=person(),tr=traits();
  const role=defRole(p);
  $('design').innerHTML=`
  <div class="drow"><div class="dl"><span class="dn">1</span><b>역할</b><span>누구인가요?</span></div><div class="dr">
    <div class="chips">${FORMS.map(f=>chip('form',f,f,S.form===f)).join('')}${chip('form','직접','직접 쓰기',S.form==='직접')}</div>
    ${S.form==='직접'?`<input class="din" id="formC" maxlength="12" value="${esc(S.formC)}" placeholder="예: 홀로그램">`:''}
    <div class="botname" id="botName"></div>
    <label class="dlab">하는 일<input class="din" id="role" maxlength="60" value="${esc(S.role)}" placeholder="예: ${esc(role)}"></label></div></div>
  <div class="drow"><div class="dl"><span class="dn">2</span><b>성격</b><span>어떤 태도인가요? (3개까지)</span></div><div class="dr">
    <div class="chips">${TRAITS.map(t=>chip('trait',t,t,tr.includes(t))).join('')}</div>
    <input class="din" id="traitC" maxlength="30" value="${esc(S.traitC)}" placeholder="직접 쓰기 (예: 장난을 좋아하는)"></div></div>
  <div class="drow"><div class="dl"><span class="dn">3</span><b>말투</b><span>어떻게 말하나요?</span></div><div class="dr">
    <div class="chips">${TONES.map(t=>chip('tone',t.k,t.t,S.tone===t.k)).join('')}${chip('tone','직접','직접 쓰기',S.tone==='직접')}</div>
    ${S.tone==='직접'?`<input class="din" id="toneC" maxlength="60" value="${esc(S.toneC)}" placeholder="예: 끝에 &quot;출항!&quot;을 붙여 말해">`:`<p class="dd">${esc((TONES.find(t=>t.k===S.tone)||{}).d||'')}</p>`}</div></div>
  <div class="drow"><div class="dl"><span class="dn">4</span><b>공감 방식</b><span>감정을 어떻게 살피나요?</span></div><div class="dr">
    <div class="chips">${EMPS.map(t=>chip('emp',t.k,t.t,S.emp===t.k)).join('')}${chip('emp','직접','직접 쓰기',S.emp==='직접')}</div>
    ${S.emp==='직접'?`<input class="din" id="empC" maxlength="60" value="${esc(S.empC)}" placeholder="예: 슬픈 말을 하면 먼저 괜찮냐고 물어봐">`:`<p class="dd">${esc((EMPS.find(t=>t.k===S.emp)||{}).d||'')}</p>`}</div></div>
  <div class="drow"><div class="dl"><span class="dn">5</span><b>대화 규칙</b><span>무엇을 지키나요?</span></div><div class="dr">
    <p class="dsub">기본 규칙 (늘 들어가요)</p>
    <div class="chips base">${BASE_SHOW.map(t=>`<span class="chip fixed">${esc(t)}</span>`).join('')}</div>
    <p class="dsub">더할 규칙</p>
    <div class="chips">${OPT_RULES.map(o=>chip('opt',o.k,o.t,!!S.opts[o.k])).join('')}</div></div></div>`;
  renderDesignHead();
}
function renderDesignHead(){const el=$('botName');if(el)el.innerHTML=`챗봇 이름: <b>${esc(bot())}</b>`}
document.addEventListener('click',e=>{const c=e.target.closest('.chip[data-g]');if(!c)return;const g=c.dataset.g,v=c.dataset.v;
  if(g==='form')S.form=S.form===v?'':v;
  else if(g==='trait'){const t=traits();const i=t.indexOf(v);if(i>=0)t.splice(i,1);else{if(t.length>=3){toast('성격은 3개까지 골라요.');return}t.push(v)}}
  else if(g==='tone')S.tone=S.tone===v?'':v;
  else if(g==='emp')S.emp=S.emp===v?'':v;
  else if(g==='opt')S.opts[v]=!S.opts[v];
  renderDesign();setHeroName();renderPrompt();renderChecks();renderDraw(true);save();
  if(['form','tone','emp'].includes(g)&&v==='직접'&&S[g]==='직접'){const id={form:'formC',tone:'toneC',emp:'empC'}[g];$(id)&&$(id).focus()}});
document.addEventListener('input',e=>{const t=e.target;const m={formC:'formC',role:'role',traitC:'traitC',toneC:'toneC',empC:'empC'};
  if(m[t.id]){S[m[t.id]]=t.value;if(t.id==='formC'){renderDesignHead();setHeroName();renderDraw(true)}renderPrompt();save()}});

/* ---------- 3 프롬프트 ---------- */
function buildPrompt(){
  const p=person(),b=bot(),tr=traits().slice();if(S.traitC.trim())tr.push(S.traitC.trim());
  const tone=S.tone==='직접'?S.toneC.trim():S.tone?TONES.find(t=>t.k===S.tone).p:'';
  const emp=S.emp==='직접'?S.empC.trim():S.emp?EMPS.find(t=>t.k===S.emp).p:'';
  const rules=BASE_RULES.map(r=>r.replace('{name}',p.name)).concat(OPT_RULES.filter(o=>S.opts[o.k]).map(o=>o.p)).concat(S.fixes);
  const facts=p.facts.length?p.facts:['(조사한 역사 사실을 여기에 써 주세요.)'];
  const intro=form()==='로봇'?'로봇 몸으로':j(form(),'으로로');
  return `너는 지금부터 ${j(p.name,'이야')}. ${[p.years&&p.years.indexOf('정확')<0?p.years:'',p.title].filter(Boolean).join(' ')} ${j(p.name,'이가')} 되어, 나와 직접 마주 앉아 이야기하는 것처럼 대답해.
- 언제나 ${p.name} 본인으로서 "나는 ~했지"처럼 직접 말해. "${j(p.name+(/장군/.test(p.title||'')?' 장군님':''),'은는')} ~했어요"처럼 남 이야기하듯 말하지 마.
- 첫 자기소개에서만 "${intro} 다시 깨어난 ${p.name}"${j(p.name,'이라고').slice(p.name.length)} 한 번 짧게 밝히고, 그 뒤로는 "실제 인물이 아니다"라는 말을 하지 마. 내가 진짜냐고 물을 때만 솔직하게 답해.

[캐릭터 설정]
- 지금 하는 일: ${S.role.trim()||defRole(p)}
${[tr.length?'- 성격: '+tr.join(', '):'',tone?'- 말투: '+tone:'',emp?'- 공감 방식: '+emp:''].filter(Boolean).join('\n')}

[내가 겪은 일 (역사 사실)]
${facts.map(f=>'- '+f).join('\n')}

[대화 규칙]
${rules.map(r=>'- '+r).join('\n')}

지금부터 ${p.name}${j(p.name,'으로로').slice(p.name.length)}서 계속 대답해 줘. 먼저 짧게 자기소개를 하고, 나에게 질문 하나를 해 줘.`.replace(/\n{3,}/g,'\n\n')}
function defRole(p){return (p.spot||'그 시대')+'에서 다시 깨어나, 오늘의 친구들과 이야기를 나눠.'}
function renderPrompt(){
  const ta=$('prompt');
  const todo=[!S.form&&'모습',!(traits().length||S.traitC.trim())&&'성격',!S.tone&&'말투',!S.emp&&'공감 방식'].filter(Boolean);
  $('pTodo').textContent=todo.length?'2단계에서 아직 안 고른 것: '+todo.join(', '):'';
  if(S.edited!=null){ta.value=S.edited;$('pEdited').hidden=false;$('pReset').hidden=false}
  else{ta.value=buildPrompt();$('pEdited').hidden=true;$('pReset').hidden=true}
  ta.style.height='auto';ta.style.height=Math.max(320,ta.scrollHeight+4)+'px';
}
$('prompt').addEventListener('input',e=>{S.edited=e.target.value;$('pEdited').hidden=false;$('pReset').hidden=false;save()});
$('pReset').addEventListener('click',()=>{S.edited=null;renderPrompt();save();toast('설계대로 다시 만들었어요.')});
function renderQs(){const p=person();const qs=p.qs.concat(['너는 어떤 성격의 로봇이야?','나랑 같이 짧은 모험 이야기를 상상해 볼래?']);
  $('qs').innerHTML=qs.map(q=>`<button type="button" class="q" data-q="${esc(q)}">${esc(q)}</button>`).join('')}
document.addEventListener('click',e=>{const q=e.target.closest('.q');if(q)copy(q.dataset.q,'질문을 복사했어요.')});

/* ---------- 4 점검 ---------- */
function renderChecks(){
  $('checks').innerHTML=CHECKS.map((c,i)=>{const v=S.checks[c.k];return `<div class="ck${v==='ok'?' ok':v==='no'?' no':''}">
    <span class="cn">${i+1}</span><b>${esc(c.t)}</b><p>${esc(fill(c.q))}</p>
    <div class="ckb"><button type="button" data-ck="${c.k}" data-v="ok" aria-pressed="${v==='ok'}">잘했어요</button><button type="button" data-ck="${c.k}" data-v="no" aria-pressed="${v==='no'}">아쉬워요</button></div></div>`}).join('');
  $('issues').innerHTML=ISSUES.map(x=>`<button type="button" class="chip${S.fixOpen===x.k?' on':''}" data-is="${x.k}">${esc(x.t)}</button>`).join('');
  renderFix();renderFixed();
}
function fixOf(k){const c=CHECKS.find(x=>x.k===k)||ISSUES.find(x=>x.k===k);if(!c)return null;return{t:c.t,fix:fill(c.fix.replace('{name}{이가}',j(person().name,'이가')))}}
function renderFix(){const box=$('fixbox');const f=S.fixOpen&&fixOf(S.fixOpen);
  if(!f){box.hidden=true;return}box.hidden=false;
  const inP=S.fixes.includes(f.fix);
  box.innerHTML=`<div class="fx"><span class="tag">고칠 것: ${esc(f.t)}</span>
    <p class="fxs">${esc(f.fix)}</p>
    <ol class="lines sm"><li>대화창에 이 문장을 보내 바로 고쳐요.</li><li>프롬프트에도 넣어 두면 다음에도 지켜요.</li></ol>
    <div class="btns"><button class="btn main" type="button" id="fxSend">대화창에 보낼 글 복사</button>
    <button class="btn ghost" type="button" id="fxAdd" ${inP?'disabled':''}>${inP?'프롬프트에 넣었어요':'프롬프트에 넣기'}</button></div></div>`;
  $('fxSend').onclick=()=>copy(`규칙을 하나 고칠게요: ${f.fix}\n이제 이 규칙을 지켜서 방금 질문에 다시 대답해 줘.`,'복사했어요. 대화창에 붙여 넣어요.');
  $('fxAdd').onclick=()=>{if(S.fixes.length&&!confirmOne())return;S.fixes.push(f.fix);if(S.edited!=null)S.edited=S.edited.replace(/\n\n지금부터 /,'\n- '+f.fix+'\n\n지금부터 ');renderPrompt();renderFix();renderFixed();save();toast('프롬프트에 넣었어요.')};
}
let oneWarn=0;function confirmOne(){if(Date.now()-oneWarn<4000)return true;oneWarn=Date.now();toast('한 번에 하나씩 고치는 게 좋아요. 그래도 넣으려면 한 번 더 눌러요.');return false}
function renderFixed(){const el=$('fixed');if(!S.fixes.length){el.innerHTML='';return}
  el.innerHTML=`<p class="dsub">내가 고친 규칙 ${S.fixes.length}개</p><ol class="flist">${S.fixes.map((f,i)=>`<li>${esc(f)} <button type="button" class="x" data-rm="${i}" aria-label="빼기">빼기</button></li>`).join('')}</ol>`}
document.addEventListener('click',e=>{const t=e.target;
  const ck=t.closest('[data-ck]');if(ck){const k=ck.dataset.ck,v=ck.dataset.v;S.checks[k]=S.checks[k]===v?null:v;S.fixOpen=S.checks[k]==='no'?k:(S.fixOpen===k?null:S.fixOpen);renderChecks();save();if(S.fixOpen===k)$('fixbox').scrollIntoView({block:'nearest',behavior:'smooth'});return}
  const is=t.closest('[data-is]');if(is){S.fixOpen=S.fixOpen===is.dataset.is?null:is.dataset.is;renderChecks();save();return}
  const rm=t.closest('[data-rm]');if(rm){const f=S.fixes.splice(+rm.dataset.rm,1)[0];if(S.edited!=null)S.edited=S.edited.replace('\n- '+f,'');renderPrompt();renderChecks();save()}});
['before','after'].forEach(id=>{$(id).value=S[id]||'';$(id).addEventListener('input',e=>{S[id]=e.target.value;save()})});

/* ---------- 5 내 챗봇 그리기 ---------- */
const POSES=['반갑게 손을 흔드는','활짝 웃는','씩씩하게 서 있는','생각에 잠긴','무언가를 알려 주는'];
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
function D(){if(!S.draw)S.draw={look:'',pose:'',poseC:'',bg:'',style:'',styleC:'',line:'',why:''};return S.draw}
function bgs(){return [person().spot||'그 시대의 장소','오늘의 우리 교실','단순한 한 가지 색 배경']}
function trList(){const tr=traits().slice();if(S.traitC.trim())tr.push(S.traitC.trim());return tr}
function toneLabel(){return S.tone==='직접'?S.toneC.trim():S.tone?TONES.find(t=>t.k===S.tone).t:''}
function renderDraw(soft){const d=D(),p=person();
  if(!soft||!$('dLook')){
    $('dlook').innerHTML=`
  <div class="drow"><div class="dl"><span class="dn">1</span><b>옷차림·물건</b><span>무엇을 입고 들었나요?</span></div><div class="dr">
    <textarea class="din" id="dLook" rows="2" maxlength="80"></textarea>
    <p class="dd">비워 두면 ${esc(p.name)}에게 어울리는 모습이 들어가요.</p></div></div>
  <div class="drow"><div class="dl"><span class="dn">2</span><b>표정·자세</b><span>어떤 모습으로 서 있나요?</span></div><div class="dr">
    <div class="chips" id="dPose"></div><input class="din" id="dPoseC" maxlength="30" placeholder="직접 쓰기 (예: 두 팔을 번쩍 든)"></div></div>
  <div class="drow"><div class="dl"><span class="dn">3</span><b>배경</b><span>어디에 있나요?</span></div><div class="dr">
    <div class="chips" id="dBg"></div></div></div>`;
    $('dLook').value=d.look;$('dPoseC').value=d.poseC;}
  $('dLook').placeholder=p.look?'예: '+p.look:'예: 그 시대 옷차림과 상징이 되는 물건';
  $('dPose').innerHTML=POSES.map(x=>`<button type="button" class="chip${d.pose===x?' on':''}" data-pose="${esc(x)}" aria-pressed="${d.pose===x}">${esc(x)}</button>`).join('');
  $('dBg').innerHTML=bgs().map(x=>`<button type="button" class="chip${d.bg===x?' on':''}" data-bg="${esc(x)}" aria-pressed="${d.bg===x}">${esc(x)}</button>`).join('');
  renderStyles();renderIPrompt();renderCard();renderPost()}
function styleP(){const d=D(),s=STYLES.find(x=>x.k===d.style);return d.style==='직접'?d.styleC.trim():s?s.p:''}
function renderStyles(){const d=D();
  $('styles').innerHTML=STYLE_GROUPS.map(G=>`<div class="sgrp"><span class="sgl">${G.g}</span><div class="chips">${G.l.map(s=>`<button type="button" class="chip${d.style===s.k?' on':''}" data-st="${s.k}" aria-pressed="${d.style===s.k}">${esc(s.k)}</button>`).join('')}</div></div>`).join('')+
  `<div class="sgrp"><span class="sgl">내가 정하기</span><div class="chips"><button type="button" class="chip${d.style==='직접'?' on':''}" data-st="직접" aria-pressed="${d.style==='직접'}">직접 쓰기</button></div></div>`+
  (d.style==='직접'?`<input class="din" id="styleC" maxlength="60" value="${esc(d.styleC)}" placeholder="예: 동글동글한 스티커 그림체">`:'')}
function formDesc(){const p=person(),f=S.form==='직접'?S.formC.trim():S.form;
  if(f==='AI 안내자')return '은은하게 빛나는 홀로그램처럼 떠 있는 AI 안내자';
  if(f==='시간여행 로봇')return '시계 톱니와 빛나는 계기판이 달린 시간여행 로봇';
  if(f&&f!=='로봇')return f;
  return '둥글고 친근한 로봇 몸에 '+p.name+'의 옷차림을 입힌 로봇'}
function iprompt(){const d=D(),p=person(),tr=trList();
  const look=d.look.trim()||p.look||p.name+'의 시대에 어울리는 옷차림';
  const pose=[d.pose,d.poseC.trim()].filter(Boolean).join(', ');
  const st=styleP();
  return `역사 인물 ${p.name}에게서 영감을 얻은 챗봇 캐릭터 '${bot()}'${j(bot(),'을를').slice(bot().length)} 그려 줘.

[캐릭터]
- 모습: ${formDesc()}
- 옷차림·물건: ${look}
${tr.length?'- 성격: '+tr.join(', ')+' (표정과 자세에 드러나게)\n':''}${pose?'- 표정·자세: '+pose+'\n':''}- 하는 일: ${S.role.trim()||defRole(p)}

[그림]
${st?'- 그림체: '+st+'\n':''}- 배경: ${d.bg||'캐릭터가 잘 보이는 단순한 배경'}
- 캐릭터 하나만, 머리부터 발끝까지 전신으로 가운데에 크게 그려 줘.
- 실제 인물 사진처럼 그리지 말고, 친근하고 귀여운 캐릭터로 그려 줘.
- 그림 안에 글자는 넣지 마.
- 정사각형 그림으로 만들어 줘.`}
function renderIPrompt(){$('iprompt').value=iprompt();grow($('iprompt'))}
document.addEventListener('click',e=>{const t=e.target,d=D();
  const po=t.closest('[data-pose]');if(po){d.pose=d.pose===po.dataset.pose?'':po.dataset.pose;renderDraw(true);save();return}
  const bg=t.closest('[data-bg]');if(bg){d.bg=d.bg===bg.dataset.bg?'':bg.dataset.bg;renderDraw(true);save();return}
  const st=t.closest('[data-st]');if(st){d.style=d.style===st.dataset.st?'':st.dataset.st;renderStyles();renderIPrompt();save();if(d.style==='직접')$('styleC').focus()}});
document.addEventListener('input',e=>{const t=e.target,d=D();const m={dLook:'look',dPoseC:'poseC',styleC:'styleC'};
  if(m[t.id]){d[m[t.id]]=t.value;renderIPrompt();save()}});

/* 소개 카드 */
const IMGK='mk-hero-img';let cardImg=(()=>{try{return localStorage.getItem(IMGK)||''}catch(e){return''}})();
function cardRows(){return [['성격',trList().join(', ')],['말투',toneLabel()],['하는 일',S.role.trim()||defRole(person())]].filter(r=>r[1])}
function renderCard(){const d=D();
  $('bcard').innerHTML=`<div class="bct">${esc(form())}</div>
    <div class="bpic">${cardImg?`<img src="${cardImg}" alt="내 챗봇 그림">`:'<span>AI가 그린 그림을<br>왼쪽에서 넣어요</span>'}</div>
    <b class="bname">${esc(bot())}</b>
    <dl>${cardRows().map(r=>`<div><dt>${r[0]}</dt><dd>${esc(r[1])}</dd></div>`).join('')}</dl>
    ${d.line.trim()?`<p class="bq">"${esc(d.line.trim())}"</p>`:''}`;
  $('bclear').hidden=!cardImg}
$('bline').value=D().line;$('bwhy').value=D().why;
$('bline').addEventListener('input',e=>{D().line=e.target.value;renderCard();renderPost();save()});
$('bwhy').addEventListener('input',e=>{D().why=e.target.value;renderPost();save()});
$('bimg').addEventListener('change',e=>{const f=e.target.files&&e.target.files[0];if(!f)return;
  const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const s=Math.min(1,800/Math.max(im.width,im.height));
    const c=document.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);
    cardImg=c.toDataURL('image/jpeg',.86);try{localStorage.setItem(IMGK,cardImg)}catch(err){}renderCard();toast('그림을 넣었어요.')};im.src=r.result};r.readAsDataURL(f);e.target.value=''});
$('bclear').addEventListener('click',()=>{cardImg='';try{localStorage.removeItem(IMGK)}catch(e){}renderCard()});
function wrapText(x,t,maxW){const out=[];let line='';for(const w of t.split(/\s+/)){const n=line?line+' '+w:w;if(x.measureText(n).width>maxW&&line){out.push(line);line=w}else line=n}if(line)out.push(line);return out}
function rr(x,X,Y,W,H,R){x.beginPath();x.moveTo(X+R,Y);x.arcTo(X+W,Y,X+W,Y+H,R);x.arcTo(X+W,Y+H,X,Y+H,R);x.arcTo(X,Y+H,X,Y,R);x.arcTo(X,Y,X+W,Y,R);x.closePath()}
async function saveCard(){try{await document.fonts.ready}catch(e){}
  const W=1080,Hh=1440,c=document.createElement('canvas');c.width=W;c.height=Hh;const x=c.getContext('2d');
  x.fillStyle='#0B3B44';x.fillRect(0,0,W,Hh);x.fillStyle='#F6FBFA';rr(x,40,40,W-80,Hh-80,44);x.fill();
  x.fillStyle='#11808C';rr(x,40,40,W-80,110,44);x.fill();x.fillRect(40,110,W-80,40);
  x.fillStyle='#FFCF4D';x.font='700 40px "Noto Sans KR",sans-serif';x.textBaseline='middle';x.fillText(form(),90,97);
  x.fillStyle='#fff';x.font='700 30px "Noto Sans KR",sans-serif';x.textAlign='right';x.fillText('역사 영웅 챗봇',W-90,97);x.textAlign='left';
  const P0=190,S0=640,X0=(W-S0)/2;x.fillStyle='#DDF2F0';rr(x,X0,P0,S0,S0,30);x.fill();
  if(cardImg){const im=new Image();await new Promise(r=>{im.onload=r;im.onerror=r;im.src=cardImg});
    const k=Math.max(S0/im.width,S0/im.height),w=im.width*k,h=im.height*k;x.save();rr(x,X0,P0,S0,S0,30);x.clip();x.drawImage(im,X0+(S0-w)/2,P0+(S0-h)/2,w,h);x.restore()}
  else{x.fillStyle='#4F6669';x.font='700 34px "Noto Sans KR",sans-serif';x.textAlign='center';x.fillText('그림을 넣으면 여기에 나와요',W/2,P0+S0/2);x.textAlign='left'}
  let y=P0+S0+80;x.fillStyle='#0B3B44';x.font='700 68px "Gowun Batang",serif';x.textAlign='center';x.fillText(bot(),W/2,y);x.textAlign='left';y+=70;
  x.font='500 34px "Noto Sans KR",sans-serif';
  for(const [k,v] of cardRows()){x.fillStyle='#F0603F';x.font='700 32px "Noto Sans KR",sans-serif';x.fillText(k,110,y);
    x.fillStyle='#16282C';x.font='500 32px "Noto Sans KR",sans-serif';const ls=wrapText(x,v,W-360).slice(0,2);ls.forEach((l,i)=>x.fillText(l,280,y+i*44));y+=44*ls.length+16}
  const q=D().line.trim();if(q){y+=20;x.fillStyle='#0B3B44';x.font='700 40px "Gowun Batang",serif';x.textAlign='center';
    wrapText(x,'"'+q+'"',W-200).slice(0,2).forEach((l,i)=>x.fillText(l,W/2,y+i*54));x.textAlign='left'}
  const a=document.createElement('a');a.download=bot().replace(/\s+/g,'_')+'_소개카드.png';a.href=c.toDataURL('image/png');document.body.appendChild(a);a.click();a.remove();toast('카드 그림을 저장했어요. 패들렛에 함께 올려요.')}
$('bsave').addEventListener('click',()=>{if(!cardImg){toast('먼저 AI가 그린 그림을 넣어요.');return}saveCard()});
function renderPost(){const d=D();$('post').value=[bot(),...cardRows().map(r=>r[0]+': '+r[1]),d.line.trim()?'대표 말: "'+d.line.trim()+'"':'',d.why.trim()?'이렇게 그렸어요: '+d.why.trim():''].filter(Boolean).join('\n');grow($('post'))}
function grow(t){t.style.height='auto';t.style.height=(t.scrollHeight+4)+'px'}

/* ---------- 패들렛 ---------- */
/* 패들렛 주소는 선생님 칸에서 (동화 공방과 같은 방식, Firebase books/hr{6자리}) */
const FIREBASE_CONFIG={apiKey:"AIzaSyDyZoYZVophM2sSCTTgVqNwM1OQuh3a2wY",authDomain:"mukeunji-taja.firebaseapp.com",databaseURL:"https://mukeunji-taja-default-rtdb.asia-southeast1.firebasedatabase.app",projectId:"mukeunji-taja",storageBucket:"mukeunji-taja.firebasestorage.app",messagingSenderId:"539401630232",appId:"1:539401630232:web:9591ab8017fd938bb0c96d"};
const ls={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(k,v){try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const FireNet={async init(){const V='https://www.gstatic.com/firebasejs/10.14.1/';let A,Au,D;
    try{[A,Au,D]=await Promise.all([import(V+'firebase-app.js'),import(V+'firebase-auth.js'),import(V+'firebase-database.js')])}catch(e){const x=new Error('noload');x.noload=true;throw x}
    const app=A.initializeApp(FIREBASE_CONFIG,'hero');const auth=Au.getAuth(app);await Au.signInAnonymously(auth);this.D=D;this.db=D.getDatabase(app)},
  r(p){return this.D.ref(this.db,p)},async get(p){return (await this.D.get(this.r(p))).val()},
  set(p,v){return this.D.set(this.r(p),v)},remove(p){return this.D.remove(this.r(p))},
  on(p,cb){return this.D.onValue(this.r(p),x=>cb(x.val()),()=>cb(undefined))}};
/* 미리보기(localhost)에서 Firebase를 못 불러오면 이 브라우저 안에서만 이어지는 가짜 저장소 */
const LocalNet={K:'mk-hero-localnet',subs:[],async init(){addEventListener('storage',e=>{if(e.key===this.K)this.fire()})},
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
async function roomOf(nm,pw){const h=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('hero-room|'+nm.replace(/\s+/g,'').toLowerCase()+'|'+pw)));
  let n=0;for(let i=0;i<6;i++)n=(n*256+h[i])%1000000;return String(n).padStart(6,'0')}
const ROOM_KEY='mk-hero-room',TEACH_KEY='mk-hero-teacher';
const book=n=>'books/hr'+n;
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
      if(meta&&meta.app&&meta.app!=='hero'){m.textContent='이 이름과 비밀번호는 쓸 수 없어요. 다른 비밀번호로 정해 주세요.';return}
      if(!meta)await Net.set(book(n)+'/meta',{app:'hero',created:Date.now()});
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
function toast(m){const t=$('toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('on'),2200)}
function copy(text,msg){const done=()=>toast(msg||'복사했어요.');
  if(navigator.clipboard&&window.isSecureContext)navigator.clipboard.writeText(text).then(done,()=>fallback(text,done));else fallback(text,done)}
function fallback(text,done){const ta=document.createElement('textarea');ta.value=text;ta.style.cssText='position:fixed;opacity:0';document.body.appendChild(ta);ta.select();try{document.execCommand('copy');done()}catch(e){toast('복사가 안 돼요. 글을 직접 골라 복사해 주세요.')}ta.remove()}
document.addEventListener('click',e=>{const b=e.target.closest('[data-copy]');if(!b)return;const id=b.dataset.copy;
  const msg={prompt:'프롬프트를 복사했어요. Gemini에 붙여 넣어요.',iprompt:'그림 프롬프트를 복사했어요. Gemini에 붙여 넣어요.',post:'패들렛에 올릴 글을 복사했어요.'}[id];
  if(id==='post'&&!D().line.trim()){toast('먼저 4번에 대표 말 한마디를 써요.');return}
  copy($(id).value,msg)});
let resetT=0;$('resetAll').addEventListener('click',e=>{if(Date.now()-resetT>3000){resetT=Date.now();e.target.textContent='한 번 더 누르면 지워져요';setTimeout(()=>e.target.textContent='처음부터 다시',3000);return}
  try{localStorage.removeItem(SAVE);localStorage.removeItem('mk-hero-img')}catch(x){}location.href=location.pathname});

function renderAll(){renderPeople();renderDesign();renderPrompt();renderQs();renderChecks();renderDraw()}
renderAll();renderPad();
})();
