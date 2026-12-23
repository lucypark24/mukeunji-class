/* 캐릭터 디자이너 우리 반 전시관(패들렛): 선생님이 '선생님 칸'에 패들렛을 넣으면 학생은 우리 반 번호로 봐요.
   우리 고장 AI 미술관(gojang/app.js)과 같은 방식. Firebase books/cd{6자리}/ 에 meta, pads/{k}, now 를 둬요.
   메뉴 설정에 room:true를 넣고 maker.js보다 먼저 불러요. */
window.MakerRoom={
student:'<div class="roomin" id="roomIn"><label for="roomNum">선생님이 알려 준 <b>우리 반 번호</b></label><div class="rrow"><input id="roomNum" inputmode="numeric" maxlength="6" placeholder="6자리 숫자" autocomplete="off"><button class="btn line" type="button" id="roomGo">들어가기</button></div><p class="terr" id="roomErr"></p></div>'
  +'<div class="ufoot"><button class="tset" type="button" id="roomChange" hidden>우리 반 번호 바꾸기</button><button class="tset" type="button" id="tOpen">선생님 칸</button></div>',
teacher:'<dialog class="tdlg tch" id="tDlg" aria-labelledby="tTitle"><div class="th"><h3 id="tTitle">선생님 칸</h3><button type="button" id="tClose" aria-label="닫기">×</button></div><div class="tb">'
 +'<div id="tLogin"><p>선생님 이름과 비밀번호로 우리 반 전시관을 열어요. 같은 이름과 비밀번호면 어느 컴퓨터에서나 같은 전시관이 열려요.</p>'
  +'<input id="tName" placeholder="선생님 이름 (예: 묵은지 선생님)" autocomplete="off"><input id="tPw" type="password" placeholder="비밀번호 (4글자 이상)" autocomplete="new-password" style="margin-top:8px">'
  +'<label class="tkeep"><input type="checkbox" id="tKeep" checked> 이 컴퓨터에서 기억하기</label><p class="terr" id="tErr"></p>'
  +'<div class="trow"><button class="btn red" type="button" id="tLog">전시관 열기</button></div></div>'
 +'<div id="tMain" hidden><div class="tnum"><span>우리 반 번호</span><b id="tNum"></b><em>학생들에게 이 번호를 알려 주세요</em></div>'
  +'<div class="trow"><button class="btn line" type="button" id="tLink">학생용 주소 복사</button><button class="btn line" type="button" id="tOut">선생님 칸 나가기</button></div>'
  +'<h4>패들렛 넣기</h4><div class="tadd"><input id="tLabel" placeholder="이름 (예: 6-2)" maxlength="20" autocomplete="off"><input id="tUrl" type="url" inputmode="url" placeholder="https://padlet.com/..." aria-label="패들렛 주소" autocomplete="off"><button class="btn red" type="button" id="tSave">넣기</button></div><p class="terr" id="tMsg"></p>'
  +'<h4>내 패들렛</h4><p>학생들에게 열어 줄 패들렛의 <b>지금 열기</b>를 누르면 학생 화면 버튼이 바로 바뀌어요.</p><ul class="tpads" id="tPads"></ul></div>'
 +'</div></dialog>',
init({$,esc,toast,cleanUrl}){
const FIREBASE_CONFIG={apiKey:"AIzaSyDyZoYZVophM2sSCTTgVqNwM1OQuh3a2wY",authDomain:"mukeunji-taja.firebaseapp.com",databaseURL:"https://mukeunji-taja-default-rtdb.asia-southeast1.firebasedatabase.app",projectId:"mukeunji-taja",storageBucket:"mukeunji-taja.firebasestorage.app",messagingSenderId:"539401630232",appId:"1:539401630232:web:9591ab8017fd938bb0c96d"};
const ls={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(k,v){try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const FireNet={async init(){const V='https://www.gstatic.com/firebasejs/10.14.1/';let A,Au,D;
    try{[A,Au,D]=await Promise.all([import(V+'firebase-app.js'),import(V+'firebase-auth.js'),import(V+'firebase-database.js')])}catch(e){const x=new Error('noload');x.noload=true;throw x}
    const app=A.initializeApp(FIREBASE_CONFIG,'designer');const auth=Au.getAuth(app);await Au.signInAnonymously(auth);this.D=D;this.db=D.getDatabase(app)},
  r(p){return this.D.ref(this.db,p)},async get(p){return (await this.D.get(this.r(p))).val()},
  set(p,v){return this.D.set(this.r(p),v)},remove(p){return this.D.remove(this.r(p))},
  on(p,cb){return this.D.onValue(this.r(p),x=>cb(x.val()),()=>cb(undefined))}};
/* 미리보기(localhost)에서 Firebase를 못 불러오면 이 브라우저 안에서만 이어지는 가짜 저장소 */
const LocalNet={K:'mk-designer-localnet',subs:[],async init(){addEventListener('storage',e=>{if(e.key===this.K)this.fire()})},
  db(){return ls.get(this.K)||{}},at(o,p){return p.split('/').reduce((x,k)=>x==null?null:x[k],o)},
  put(p,v){const o=this.db(),ks=p.split('/');let x=o;ks.slice(0,-1).forEach(k=>{x=x[k]=x[k]||{}});if(v==null)delete x[ks.at(-1)];else x[ks.at(-1)]=v;ls.set(this.K,o);this.fire()},
  async get(p){return this.at(this.db(),p)??null},async set(p,v){this.put(p,JSON.parse(JSON.stringify(v)))},async remove(p){this.put(p,null)},
  on(p,cb){const s={p,cb};this.subs.push(s);cb(this.at(this.db(),p)??null);return ()=>{this.subs=this.subs.filter(x=>x!==s)}},
  fire(){this.subs.slice().forEach(s=>s.cb(this.at(this.db(),s.p)??null))}};
let Net=FireNet,netReady=null;
function ready(){if(!netReady)netReady=Net.init().catch(e=>{netReady=null;
    if(e&&e.noload&&Net===FireNet&&/^(localhost|127\.0\.0\.1)$/.test(location.hostname)){Net=LocalNet;return ready()}throw e});return netReady}
const clean=o=>JSON.parse(JSON.stringify(o));
const shortUrl=u=>{try{const x=new URL(u);return (x.hostname.replace(/^www\./,'')+x.pathname).slice(0,60)}catch(e){return u}};
async function roomOf(nm,pw){const h=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('designer-room|'+nm.replace(/\s+/g,'').toLowerCase()+'|'+pw)));
  let n=0;for(let i=0;i<6;i++)n=(n*256+h[i])%1000000;return String(n).padStart(6,'0')}
const ROOM_KEY='mk-designer-room',TEACH_KEY='mk-designer-teacher',PAD_KEY='mk-designer-town-padlet';
const book=n=>'books/cd'+n;

/* 학생 화면 */
const Room={num:'',now:null,off:null,
  join(n,quiet){n=String(n||'').replace(/\D/g,'');if(n.length!==6){$('roomErr').textContent='우리 반 번호 6자리를 넣어 주세요.';return}
    $('roomErr').textContent='';this.num=n;ls.set(ROOM_KEY,n);this.off&&this.off();this.now=null;this.paint('여는 중…');
    ready().then(()=>{this.off=Net.on(book(n)+'/now',v=>{if(v===undefined){this.paint('전시관을 불러오지 못했어요. 인터넷을 확인해 주세요.');return}this.now=v&&v.url?v:null;this.paint()})})
      .catch(()=>this.paint('전시관에 연결하지 못했어요. 인터넷을 확인해 주세요.'));if(!quiet)toast('우리 반 '+n+'번에 들어왔어요')},
  leave(){this.off&&this.off();this.off=null;this.num='';this.now=null;ls.set(ROOM_KEY,null);this.paint();$('roomNum').value='';$('roomNum').focus()},
  paint(msg){const a=$('padGo'),st=$('padState'),local=(ls.get(PAD_KEY)||'');
    const url=this.now?this.now.url:(!this.num&&local?local:'');
    $('roomIn').hidden=!!this.num||!!local;$('roomChange').hidden=!this.num;
    if(url){a.href=url;a.setAttribute('aria-disabled','false')}else{a.href='#';a.setAttribute('aria-disabled','true')}
    if(msg)st.textContent=msg;
    else if(this.now)st.innerHTML='우리 반 '+this.num+'번 · 지금 열린 패들렛: <b>'+esc(this.now.label||shortUrl(this.now.url))+'</b>';
    else if(this.num)st.innerHTML='우리 반 '+this.num+'번 · 선생님이 아직 패들렛을 열지 않았어요. 잠시 기다려요.';
    else if(local)st.innerHTML='오늘의 패들렛: <b>'+esc(shortUrl(local))+'</b>';
    else st.textContent='선생님이 알려 준 우리 반 번호를 넣으면 버튼이 열려요.'}};
$('padGo').addEventListener('click',e=>{if($('padGo').getAttribute('aria-disabled')==='true'){e.preventDefault();toast(Room.num?'선생님이 패들렛을 열 때까지 기다려요':'먼저 우리 반 번호를 넣어 주세요')}});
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
      if(meta&&meta.app&&meta.app!=='designer'){m.textContent='이 이름과 비밀번호는 쓸 수 없어요. 다른 비밀번호로 정해 주세요.';return}
      if(!meta)await Net.set(book(n)+'/meta',{app:'designer',created:Date.now()});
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
}};
