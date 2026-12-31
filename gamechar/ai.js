/* AI로 만들기: 프롬프트 쓰기 → 그림 넣고 저장하기 → 다른 동작 만들기
   pics의 'base'는 캐릭터 한 장, 나머지는 동작 이름(walk1…)이에요. 이 기기(IndexedDB) 안에만 저장해요. */
window.AI=(function(){
const {$,toast,png,blit,rim,copyT,fname,down,zip,bytes}=KIT,mk=CUT.mk,P=PLAN,Q=P.load(),pics={};
/* 게임개발자에서 왔으면 거기서 고른 게임 종류와 주인공을 미리 채워 둬요 */
if(/[?&]from=game\b/.test(location.search)){$('fromGame').hidden=false;try{const j=JSON.parse(sessionStorage.getItem('mk-game-plan')),w=j.who;P.setGenre(Q,j.S.genre);if(w&&!P.v(Q,'who'))Q.f.who.own=String(w).slice(0,60)}catch(e){}}
const OKEY='mk-gamechar-aiopt';let step=1,pick='sheet',tool=null,parts=null;const O={name:'',size:480,rim:false};
try{const j=JSON.parse(localStorage.getItem(OKEY));if(j){O.name=String(j.name||'').slice(0,16);O.rim=!!j.rim;if([240,480,960].includes(j.size))O.size=j.size}}catch(e){}
const keep=()=>{try{localStorage.setItem(OKEY,JSON.stringify(O))}catch(e){}};
const cur=()=>step===2?'base':pick==='sheet'?null:pick,has=id=>pics[id]&&pics[id].img,moves=()=>P.moves(Q);
const IDS=[...P.MOVES.map(m=>m.id),'own'],nameOf=id=>id==='base'?'기본':id==='own'?'내 동작':P.MOVES.find(m=>m.id===id).n;
const press=(box,f)=>$(box).querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',!!f(b)));
const seg=(box,f)=>$(box).addEventListener('click',e=>{const b=e.target.closest('button');if(b)f(b)});

/* ===== 그림 넣기와 배경 지우기 ===== */
function settle(o){const b=CUT.box(o.cut);o.warn=false;if(!b||b[2]*b[3]<100){o.img=null;return}
  o.img=mk(b[2],b[3]);o.img.getContext('2d').drawImage(o.cut,-b[0],-b[1]);
  const im=CUT.pix(o.img),w=im.width,h=im.height,on=(x,y)=>im.data[(y*w+x)*4+3]>90;let n=0;for(let x=0;x<w;x++)n+=on(x,0)+on(x,h-1);for(let y=0;y<h;y++)n+=on(0,y)+on(w-1,y);
  o.warn=n>(w+h)*2*.55}
function autoOf(src,tol){const {cut,did}=CUT.auto(src,tol),o={src,cut,past:[],tol,did};settle(o);
  for(let i=0;i<2&&o.warn&&did;i++){const r=CUT.auto(CUT.copyOf(o.img),tol),b=CUT.box(r.cut);if(!r.did||!b||b[2]*b[3]<100)break;o.cut=r.cut;settle(o)} // 캔바 종이의 흰 여백 안쪽에 색 배경이 또 있을 때
  return o}
const size=(c,m)=>{const z=Math.min(1,m/Math.max(c.width,c.height));if(z===1)return c;const n=mk(c.width*z,c.height*z),x=n.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(c,0,0,n.width,n.height);return n};
const shrink=o=>{if(Math.max(o.src.width,o.src.height)>1000){o.src=size(o.src,1000);o.cut=size(o.cut,1000);settle(o)}return o};
const cutKeep=o=>{o.past.push(CUT.copyOf(o.cut));if(o.past.length>10)o.past.shift()};
function openFile(f){if(!f)return;if(!/^image\//.test(f.type)){toast('그림 파일만 넣을 수 있어요');return}load(URL.createObjectURL(f))}
function load(u){const key=cur(),i=new Image(),end=()=>{if(/^blob:/.test(u))URL.revokeObjectURL(u)};i.onerror=()=>{end();toast('이 그림은 열 수 없어요. PNG나 JPG로 넣어 주세요')};
  i.onload=()=>{const full=mk(i.naturalWidth,i.naturalHeight);full.getContext('2d').drawImage(i,0,0);end();const src=size(full,2000),o=autoOf(src,36);setTool(null);parts=null;
    if(key!=='base'&&o.img&&!o.warn){const l=CUT.split(o.src,o.cut,!key&&src.width>src.height*1.3?moves().length:0);if(l.length>1){showParts(o,l);toast('캐릭터 '+l.length+'개를 찾았어요');return}}
    const to=key||(moves()[0]||P.MOVES[0]).id;if(!key)pick=to;pics[to]=shrink(o);done();
    toast(!o.img?'그림이 다 지워졌어요. 세기를 약하게 해 봐요':o.warn?'배경이 아직 남아 있어요':!key?"한 명만 보여서 '"+nameOf(to)+"' 칸에 넣었어요":o.did?'배경을 지웠어요':'배경이 이미 투명한 그림이에요')};i.src=u}
function done(){const o=pics[cur()];if(o)settle(o);paint();saveAll()}
/* 한 장에 여러 명: 나눠서 동작 이름 붙이기 */
function showParts(o,list){parts={o,list};const L=moves();$('splitT').textContent='캐릭터 '+list.length+'개를 찾았어요.';$('splitEven').textContent='똑같이 '+Math.max(2,L.length)+'칸으로 나누기';
  $('pieces').innerHTML=list.map((p,i)=>'<label><canvas width="220" height="220"></canvas><select aria-label="'+(i+1)+'번째 그림의 동작"></select></label>').join('');
  $('pieces').querySelectorAll('select').forEach((s,i)=>{[...L.map(m=>m.id),...IDS.filter(x=>!L.some(m=>m.id===x))].forEach(x=>s.add(new Option(nameOf(x),x)));s.add(new Option('안 쓰기',''));s.value=L[i]?L[i].id:''});
  $('pieces').querySelectorAll('canvas').forEach((c,i)=>{const b=CUT.box(list[i].cut),t=mk(b[2],b[3]);t.getContext('2d').drawImage(list[i].cut,-b[0],-b[1]);blit(c,t,8)});paint()}
$('pieces').addEventListener('focusin',e=>{if(e.target.tagName==='SELECT')e.target.dataset.was=e.target.value});
$('pieces').addEventListener('change',e=>{const t=e.target;if(t.value)$('pieces').querySelectorAll('select').forEach(s=>{if(s!==t&&s.value===t.value)s.value=t.dataset.was||''});t.dataset.was=t.value});
$('splitOk').addEventListener('click',()=>{const ids=[...$('pieces').querySelectorAll('select')].map(s=>s.value),L=parts.list,hs=L.map(p=>p.h).sort((a,b)=>a-b),i0=Math.max(0,ids.findIndex(Boolean)),ref=L[i0]?L[i0].h:hs[0];let n=0;
  ids.forEach((id,i)=>{if(!id)return;const o={src:L[i].src,cut:L[i].cut,past:[],tol:parts.o.tol,ref};settle(o);if(o.img){pics[id]=o;n++}});parts=null;setTool(null);pick='sheet';paint();saveAll();toast('동작 '+n+'개를 넣었어요')});
$('splitEven').addEventListener('click',()=>{const l=CUT.even(parts.o.src,parts.o.cut,Math.max(2,moves().length));if(l.length<2){toast('나눌 그림이 없어요');return}showParts(parts.o,l)});
$('splitNo').addEventListener('click',()=>{const o=parts.o;parts=null;if(pick==='sheet')pick=(moves()[0]||P.MOVES[0]).id;pics[pick]=shrink(o);paint();saveAll()});
const SAY={poke:'지우고 싶은 색을 콕 눌러요. 팔 사이 빈틈도 지워져요.',erase:'지울 곳을 문질러요.'};
function setTool(t){tool=t;$('tools').querySelectorAll('[data-t]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===t));$('erRow').hidden=t!=='erase';$('toolSay').textContent=SAY[t]||'';$('cut').classList.toggle('on',!!t)}
let tolT;$('tol').addEventListener('input',()=>{clearTimeout(tolT);const key=cur();tolT=setTimeout(()=>{const o=pics[key];if(!o)return;cutKeep(o);const n=autoOf(o.src,+$('tol').value);n.past=o.past;n.ref=o.ref;pics[key]=n;paint();saveAll()},180)});
$('tools').addEventListener('click',e=>{const b=e.target.closest('button'),o=pics[cur()];if(!b||!o)return;if(b.dataset.a){cutKeep(o);CUT.solo(o.cut);done()}else setTool(tool===b.dataset.t?null:b.dataset.t)});
$('cutUndo').addEventListener('click',()=>{const o=pics[cur()],p=o&&o.past.pop();if(p){o.cut=p;done()}});
$('cutOut').addEventListener('click',()=>{delete pics[cur()];setTool(null);paint();saveAll()});
{const v=$('cut');let last=null;const at=e=>{const r=v.getBoundingClientRect();return [Math.max(0,Math.min(v.width-1,(e.clientX-r.left)*v.width/r.width)),Math.max(0,Math.min(v.height-1,(e.clientY-r.top)*v.height/r.height))]};
  const rub=(o,p)=>{const c=o.cut.getContext('2d');c.save();c.globalCompositeOperation='destination-out';c.lineCap='round';c.lineWidth=+$('er').value*Math.max(v.width,v.height)/600;c.beginPath();c.moveTo(...last);c.lineTo(p[0]+.01,p[1]);c.stroke();c.restore();last=p;const x=v.getContext('2d');x.clearRect(0,0,v.width,v.height);x.drawImage(o.cut,0,0)};
  v.addEventListener('pointerdown',e=>{const o=pics[cur()];if(!tool||!o)return;e.preventDefault();const p=at(e);cutKeep(o);if(tool==='poke'){if(!CUT.poke(o.cut,p[0],p[1],+$('tol').value)){o.past.pop();toast('이미 지워진 곳이에요');return}done()}else{v.setPointerCapture(e.pointerId);last=p;rub(o,p)}});
  v.addEventListener('pointermove',e=>{if(last)rub(pics[cur()],at(e))});const end=()=>{if(last){last=null;done()}};v.addEventListener('pointerup',end);v.addEventListener('pointercancel',end)}
$('pickFile').addEventListener('click',()=>$('file').click());
$('file').addEventListener('change',e=>{openFile(e.target.files[0]);e.target.value=''});
const live=()=>!$('ai').hidden&&step>1;
['dragover','dragleave','drop'].forEach(n=>addEventListener(n,e=>{if(!e.dataTransfer||![...e.dataTransfer.types].includes('Files'))return;e.preventDefault();if(!live())return;$('drop').classList.toggle('over',n==='dragover');if(n==='drop')openFile(e.dataTransfer.files[0])}));
addEventListener('paste',e=>{if($('ai').hidden)return;const f=[...(e.clipboardData?e.clipboardData.files:[])].find(f=>/^image\//.test(f.type));if(!f)return;e.preventDefault();if(step===1)go(2);openFile(f)});

/* ===== 이 기기에 저장 ===== */
const DB=f=>new Promise((ok,no)=>{const q=indexedDB.open('mk-gamechar',1);q.onupgradeneeded=()=>q.result.createObjectStore('o');q.onerror=()=>no(q.error);q.onsuccess=()=>{const d=q.result,t=d.transaction('o','readwrite'),r=f(t.objectStore('o'));t.oncomplete=()=>{d.close();ok(r&&r.result)};t.onerror=()=>{d.close();no(t.error)}}});
let sT,early=true;function saveAll(){early=false;clearTimeout(sT);sT=setTimeout(async()=>{try{const a=[];for(const id in pics)a.push([id,await png(pics[id].src),await png(pics[id].cut),pics[id].tol,pics[id].ref||0]);await DB(s=>s.put(a,'ai3'))}catch(e){}},400)}
(async()=>{try{let a=await DB(s=>s.get('ai3'));if(!a){const old=(await DB(s=>s.get('all'))||[]).find(x=>x[0]==='stand');a=old?[['base',...old.slice(1,4),0]]:[]} // 처음 판에서 넣은 그림
  const cv=async b=>{const i=await createImageBitmap(b),c=mk(i.width,i.height);c.getContext('2d').drawImage(i,0,0);return c},got={};
  for(const [id,s,c,tol,ref] of a){if(id!=='base'&&!IDS.includes(id))continue;const o={src:await cv(s),cut:await cv(c),past:[],tol,ref};settle(o);got[id]=o}
  if(early){Object.assign(pics,got);paint()}}catch(e){}})();

/* ===== 저장할 그림 =====
   모두 같은 크기 네모에 발을 맞춰 담아요. 그래야 모양을 바꿔도 캐릭터가 튀지 않아요. 키는 늘 300 */
const scaleOf=o=>Math.min(300/(o.ref||o.img.height),560/o.img.width,460/o.img.height);
function files(ids){const L=ids.filter(has);let W=0,H=0;L.forEach(id=>{const o=pics[id],z=scaleOf(o);W=Math.max(W,o.img.width*z);H=Math.max(H,o.img.height*z)});W+=28;H+=28;const r=O.size/Math.max(W,H);
  return L.map(id=>({id,n:nameOf(id),draw(){const o=pics[id],c=mk(W*r,H*r),x=c.getContext('2d'),z=scaleOf(o)*r,w=o.img.width*z,h=o.img.height*z;x.imageSmoothingQuality='high';x.drawImage(o.img,(c.width-w)/2,c.height-14*r-h,w,h);return O.rim?rim(c,6*r):c}}))}
const ALL=['base',...IDS];
/* 배경이 남은 그림은 저장하기 전에 알려 줘요 */
function dirty(L){const f=L.find(f=>pics[f.id].warn);if(!f)return false;if(f.id==='base')go(2);else{pick=f.id;go(3)}toast("'"+f.n+"' 그림에 배경이 남아 있어요. 먼저 지워요");$('cutCard').scrollIntoView({block:'center'});return true}
async function saveOne(id){const f=files(id==='base'?['base']:ALL).find(f=>f.id===id);if(!f||dirty([f]))return;down(await png(f.draw()),fname(O.name)+'_'+fname(f.n)+'.png');toast('배경이 투명한 PNG로 저장했어요')}
$('saveBase').addEventListener('click',()=>saveOne('base'));
$('aiGame').addEventListener('click',()=>{const L=files(['base']);if(L.length&&!dirty(L))KIT.toGame(L[0].draw(),O.name,P.v(Q,'who'),P.genre(Q))});
$('zipAll').addEventListener('click',async()=>{const L=files(ALL);if(!L.length||dirty(L))return;const b=$('zipAll');b.disabled=true;try{const Z=[];for(const [i,f] of L.entries())Z.push([fname(O.name)+'_'+(i+1)+'_'+fname(f.n)+'.png',await bytes(f.draw())]);down(zip(Z),fname(O.name)+'_동작모음.zip');toast('압축 파일로 저장했어요. 풀어서 올려요')}finally{b.disabled=false}});

/* ===== 화면 ===== */
const green=()=>{const o=pics.base;if(!o||!o.img)return false;if(o.gOf===o.img)return o.g;const s=size(o.img,120),d=CUT.pix(s).data;let n=0,g=0;for(let i=0;i<d.length;i+=4)if(d[i+3]>150){n++;if(d[i+1]>d[i]+28&&d[i+1]>d[i+2]+28)g++}o.gOf=o.img;return o.g=g>n*.04};
const show=(el,L)=>{el.textContent='';L.forEach(([t,mine])=>{if(mine){const m=document.createElement('mark');m.textContent=t;el.append(m)}else el.append(t)})};
let open=P.v(Q,'game')?'who':'game';
$('blanks').innerHTML=P.FIELDS.map((f,i)=>'<div class="qa" data-f="'+f.id+'"><button type="button" class="qh" aria-expanded="false"><b>'+(i+1)+'</b><span>'+f.q+'</span><em></em></button><div class="qb">'
  +f.groups.map((g,x)=>(g[0]?'<h4>'+g[0]+'</h4>':'')+'<div class="chips">'+g[2].map((w,n)=>'<button type="button" data-g="'+x+'" data-x="'+n+'">'+P.word(w)+'</button>').join('')+'</div>').join('')
  +'<div class="whatr"><input maxlength="60" autocomplete="off" placeholder="직접 쓰기  예: '+f.ph+'" aria-label="'+f.q+' 직접 쓰기">'+(i<P.FIELDS.length-1?'<button type="button" class="mid nextq">다음</button>':'')+'</div></div></div>').join('');
$('mchips').innerHTML=P.MOVES.map(m=>'<button type="button" data-m="'+m.id+'">'+m.n+'</button>').join('');
function paint(){$('steps').querySelectorAll('button').forEach(b=>b.setAttribute('aria-current',+b.dataset.s===step?'step':'false'));[1,2,3].forEach(n=>$('st'+n).hidden=n!==step);$('how').hidden=step===1;
  const T=P.TOOLS[Q.tool],k=P.key(Q,green());
  if(step===1){$('blanks').querySelectorAll('.qa').forEach(q=>{const id=q.dataset.f,c=Q.f[id],on=id===open,i=q.querySelector('input');q.classList.toggle('open',on);q.querySelector('.qh').setAttribute('aria-expanded',on);q.querySelector('em').textContent=P.v(Q,id,true)||(P.FIELDS.find(f=>f.id===id).must?'꼭 골라요':'');q.classList.toggle('has',!!P.v(Q,id));q.querySelectorAll('[data-g]').forEach(b=>b.setAttribute('aria-pressed',c.p[b.dataset.g].includes(+b.dataset.x)));if(i!==document.activeElement)i.value=c.own});show($('ask'),P.base(Q,green()));$('aiHow').innerHTML=T.how.map((t,i)=>'<li><b>'+(i+1)+'</b><span>'+t+'</span></li>').join('')}
  if(step===3){press('mchips',b=>Q.m.includes(b.dataset.m));if($('mown')!==document.activeElement)$('mown').value=Q.mown;const L=IDS.filter(id=>has(id)||moves().some(m=>m.id===id));if(pick!=='sheet'&&!L.includes(pick))pick='sheet';show($('mask'),P.sheet(Q,green()));$('mnote').textContent=Q.tool==='canva'?'캔바는 그릴 때마다 모습이 달라져요. 똑같은 캐릭터로 받으려면 제미나이가 좋아요.':'제미나이에 캐릭터 그림을 올리고 프롬프트를 같이 보내요.';$('baseGet').hidden=!has('base')||Q.tool==='canva';
    $('outs').innerHTML=L.map(id=>'<div class="out'+(has(id)?' full':'')+'"><button type="button" data-p="'+id+'" aria-pressed="'+(pick===id)+'"><canvas width="220" height="180"></canvas><strong></strong></button>'+(has(id)?'<button type="button" class="tog" data-d="'+id+'">PNG 저장</button>':'')+'</div>').join('');
    $('outs').querySelectorAll('[data-p]').forEach(b=>{const id=b.dataset.p,c=b.firstChild;b.children[1].textContent=nameOf(id);if(has(id))blit(c,pics[id].img,8);else{const x=c.getContext('2d');x.font='400 26px Jua,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#8A8198';x.fillText('빈칸',110,90)}});
    const n=ALL.filter(has).length;$('zipAll').disabled=!n;$('zipAll').textContent='그림 '+n+'장 모두 저장'}
  document.querySelectorAll('[data-tool]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tool===Q.tool));document.querySelectorAll('[data-key]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.key===k));document.querySelectorAll('.openAi').forEach(a=>{a.href=T.url;a.textContent=T.name+' 열기'});
  if(step>1)paintBring();P.save(Q)}
function paintBring(){const key=cur(),o=pics[key];$('bring'+step).appendChild($('bring'));
  $('dropSay').textContent=key==='base'?(o?'다른 그림으로 바꾸려면 새 그림을 넣어요.':'AI가 그려 준 캐릭터를 넣어요. 가지고 있는 그림도 돼요.'):!key?'동작이 나란히 있는 그림을 넣으면 한 명씩 잘라 줘요.':"'"+nameOf(key)+"' 그림 한 장을 넣어요.";
  $('sample').hidden=!!o||!!key&&key!=='base';$('splitCard').hidden=!parts;$('cutCard').hidden=!o||!!parts;
  if(o){const v=$('cut');v.width=o.cut.width;v.height=o.cut.height;v.getContext('2d').drawImage(o.cut,0,0);$('cutUndo').disabled=!o.past.length;$('tol').value=o.tol;$('warn').hidden=!o.warn}
  $('toolSay').textContent=SAY[tool]||'';
  if(step===2){$('saveBox').hidden=!has('base');if($('aname')!==document.activeElement)$('aname').value=O.name;press('asize',b=>+b.dataset.v===O.size);$('arim').setAttribute('aria-pressed',O.rim);if(has('base'))blit($('final'),files(['base'])[0].draw(),6)}}

/* ===== 누르기 ===== */
function go(n){setTool(null);parts=null;step=n;paint();const r=$('steps').getBoundingClientRect();if(r.top<0||r.top>innerHeight*.5)$('steps').scrollIntoView({block:'start'})}
seg('steps',b=>go(+b.dataset.s));document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>go(+b.dataset.go)));
$('blanks').addEventListener('input',e=>{Q.f[e.target.closest('.qa').dataset.f].own=e.target.value;paint()});
$('blanks').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const id=b.closest('.qa').dataset.f;if(b.dataset.g){P.toggle(Q,id,+b.dataset.g,+b.dataset.x);paint();return}
  if(b.classList.contains('nextq')){open=P.FIELDS[P.FIELDS.findIndex(f=>f.id===id)+1].id;paint();const h=$('blanks').querySelector('.open .qh');h.focus({preventScroll:true});const y=h.getBoundingClientRect().top;if(y<0||y>innerHeight*.6)h.scrollIntoView({block:'start'})}else{open=open===id?'':id;paint()}});
$('pdice').addEventListener('click',()=>{P.dice(Q);paint()});$('clear').addEventListener('click',()=>{P.clear(Q);open='game';paint()});
$('mchips').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(!P.toggleMove(Q,b.dataset.m)){toast('한 번에 '+P.MAX+'개까지 받아요. 하나를 빼고 골라요');return}paint()});
$('mown').addEventListener('input',e=>{if(!Q.mown.trim()&&e.target.value.trim()&&moves().length>=P.MAX){Q.m.pop()}Q.mown=e.target.value;paint()});
document.querySelectorAll('[data-tool]').forEach(b=>b.addEventListener('click',()=>{Q.tool=b.dataset.tool;paint()}));document.querySelectorAll('[data-key]').forEach(b=>b.addEventListener('click',()=>{Q.key=+b.dataset.key;paint()}));
$('copy').addEventListener('click',async()=>{const f=P.FIELDS.find(f=>f.must&&!P.v(Q,f.id));if(f){open=f.id;paint();toast("'"+f.q+"'부터 골라요");$('blanks').querySelector('.open').scrollIntoView({block:'center'});return}await copyT($('ask').textContent);toast('프롬프트를 복사했어요')});
$('mcopy').addEventListener('click',async()=>{if(!moves().length){toast('동작을 하나라도 골라요');return}if(Q.tool==='canva'&&!P.v(Q,'who')){toast("1번의 '누구인가요?'를 먼저 골라요");return}await copyT($('mask').textContent);toast('프롬프트를 복사했어요')});
$('outs').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.d){saveOne(b.dataset.d);return}pick=pick===b.dataset.p?'sheet':b.dataset.p;setTool(null);parts=null;paint()});
$('sample').addEventListener('click',()=>load(step===2?'assets/sample-one.webp':'assets/sample-moves.webp'));
$('baseGet').addEventListener('click',()=>saveOne('base'));
$('aname').addEventListener('input',e=>{O.name=e.target.value;keep()});seg('asize',b=>{O.size=+b.dataset.v;keep();paint()});$('arim').addEventListener('click',()=>{O.rim=!O.rim;keep();paint()});
paint();
return {show:paint,hide(){$('how').hidden=false}};
})();
