/* AI로 만들기: 게임 고르기 → 캐릭터 정하기 → 그림 채우기 → 게임 해 보고 저장
   그림은 pics에 '게임:칸' 이름으로 두고, 'base'는 캐릭터 한 장이에요. 이 기기(IndexedDB) 안에만 저장해요. */
window.AI=(function(){
const {$,toast,png,blit,rim,copyT,fname,down,zip,bytes}=KIT,mk=CUT.mk,P=PLAN,Q=P.load(),pics={};
const OKEY='mk-gamechar-aiopt';let step=1,pick='sheet',tool=null,parts=null;const O={name:'',size:480,rim:false};
try{const j=JSON.parse(localStorage.getItem(OKEY));if(j){O.name=String(j.name||'').slice(0,16);O.rim=!!j.rim;if([240,480,960].includes(j.size))O.size=j.size}}catch(e){}
const keep=()=>{try{localStorage.setItem(OKEY,JSON.stringify(O))}catch(e){}};
const G=()=>P.game(Q),heroes=()=>G().slots.filter(s=>s.kind==='hero'),slotOf=id=>G().slots.find(s=>s.id===id);
const k=id=>G().id+':'+id,cur=()=>step===2?'base':pick==='sheet'?null:k(pick),has=id=>pics[k(id)]&&pics[k(id)].img;
const isBg=key=>/:bg$/.test(key||'');
const press=(box,f)=>$(box).querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',!!f(b)));
const seg=(box,f)=>$(box).addEventListener('click',e=>{const b=e.target.closest('button');if(b&&$(box).contains(b))f(b)});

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
  i.onload=()=>{const full=mk(i.naturalWidth,i.naturalHeight);full.getContext('2d').drawImage(i,0,0);end();const src=size(full,2000);setTool(null);hideParts();
    if(isBg(key)){const c=size(src,1600);pics[key]={src:c,cut:c,img:c,past:[],tol:36};done();toast('배경 그림을 넣었어요');return}
    const o=autoOf(src,36),slotHero=!key||key!=='base'&&slotOf(pick).kind==='hero';
    if(slotHero&&o.img&&!o.warn){const l=CUT.split(o.src,o.cut,!key&&src.width>src.height*1.3?heroes().length:0);if(l.length>1){showParts(o,l);toast('캐릭터 '+l.length+'개를 찾았어요');return}}
    const to=key||k(heroes()[0].id);if(!key){pick=heroes()[0].id;toast("한 명만 보여서 '"+heroes()[0].name+"' 칸에 넣었어요")}
    pics[to]=shrink(o);done();if(key)toast(!o.img?'그림이 다 지워졌어요. 세기를 약하게 해 봐요':o.warn?'배경이 아직 남아 있어요':o.did?'배경을 지웠어요':'배경이 이미 투명한 그림이에요')};i.src=u}
function done(){const o=pics[cur()];if(o&&!isBg(cur()))settle(o);paint();saveAll()}
/* 한 장에 여러 명: 나눠서 동작 이름 붙이기 */
function showParts(o,list){parts={o,list};const L=heroes();$('splitT').textContent='캐릭터 '+list.length+'개를 찾았어요.';$('splitEven').textContent='똑같이 '+L.length+'칸으로 나누기';
  $('pieces').innerHTML=list.map((p,i)=>'<label><canvas width="220" height="220"></canvas><select aria-label="'+(i+1)+'번째 그림의 동작">'+L.map((s,x)=>'<option value="'+s.id+'"'+(x===i?' selected':'')+'>'+s.name+'</option>').join('')+'<option value=""'+(L[i]?'':' selected')+'>안 쓰기</option></select></label>').join('');
  $('pieces').querySelectorAll('canvas').forEach((c,i)=>{const b=CUT.box(list[i].cut),t=mk(b[2],b[3]);t.getContext('2d').drawImage(list[i].cut,-b[0],-b[1]);blit(c,t,8)});paint()}
function hideParts(){parts=null}
$('pieces').addEventListener('focusin',e=>{if(e.target.tagName==='SELECT')e.target.dataset.was=e.target.value});
$('pieces').addEventListener('change',e=>{const t=e.target;if(t.value)$('pieces').querySelectorAll('select').forEach(s=>{if(s!==t&&s.value===t.value)s.value=t.dataset.was||''});t.dataset.was=t.value});
$('splitOk').addEventListener('click',()=>{const ids=[...$('pieces').querySelectorAll('select')].map(s=>s.value),L=parts.list,hs=L.map(p=>p.h).sort((a,b)=>a-b),i0=ids.indexOf(heroes()[0].id),ref=i0>=0?L[i0].h:hs[hs.length>>1];let n=0;
  ids.forEach((id,i)=>{if(!id)return;const o={src:L[i].src,cut:L[i].cut,past:[],tol:parts.o.tol,ref};settle(o);if(o.img){pics[k(id)]=o;n++}});hideParts();setTool(null);
  const rest=G().slots.find(s=>!has(s.id));pick=rest?rest.id:pick;paint();saveAll();toast('동작 '+n+'개를 넣었어요')});
$('splitEven').addEventListener('click',()=>{const l=CUT.even(parts.o.src,parts.o.cut,heroes().length);if(l.length<2){toast('나눌 그림이 없어요');return}showParts(parts.o,l)});
$('splitNo').addEventListener('click',()=>{const o=parts.o;hideParts();if(pick==='sheet')pick=heroes()[0].id;pics[k(pick)]=shrink(o);paint();saveAll()});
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
const live=()=>!$('ai').hidden&&(step===2||step===3);
['dragover','dragleave','drop'].forEach(n=>addEventListener(n,e=>{if(!e.dataTransfer||![...e.dataTransfer.types].includes('Files'))return;e.preventDefault();if(!live())return;$('drop').classList.toggle('over',n==='dragover');if(n==='drop')openFile(e.dataTransfer.files[0])}));
addEventListener('paste',e=>{if(!live())return;const f=[...(e.clipboardData?e.clipboardData.files:[])].find(f=>/^image\//.test(f.type));if(f){e.preventDefault();openFile(f)}});

/* ===== 이 기기에 저장 ===== */
const DB=f=>new Promise((ok,no)=>{const q=indexedDB.open('mk-gamechar',1);q.onupgradeneeded=()=>q.result.createObjectStore('o');q.onerror=()=>no(q.error);q.onsuccess=()=>{const d=q.result,t=d.transaction('o','readwrite'),r=f(t.objectStore('o'));t.oncomplete=()=>{d.close();ok(r&&r.result)};t.onerror=()=>{d.close();no(t.error)}}});
let sT,early=true;function saveAll(){early=false;clearTimeout(sT);sT=setTimeout(async()=>{try{const a=[];for(const id in pics)a.push([id,await png(pics[id].src),await png(pics[id].cut),pics[id].tol,pics[id].ref||0]);await DB(s=>s.put(a,'ai2'))}catch(e){}},400)}
(async()=>{try{let a=await DB(s=>s.get('ai2'));if(!a){const old=(await DB(s=>s.get('all'))||[]).find(x=>x[0]==='stand');a=old?[['base',...old.slice(1,4),0]]:[]} // 처음 판에서 넣은 그림
  const cv=async b=>{const i=await createImageBitmap(b),c=mk(i.width,i.height);c.getContext('2d').drawImage(i,0,0);return c},got={};
  for(const [id,s,c,tol,ref] of a){const o={src:await cv(s),cut:await cv(c),past:[],tol,ref};if(isBg(id))o.img=o.cut;else settle(o);got[id]=o}
  if(early){Object.assign(pics,got);paint()}}catch(e){}})();

/* ===== 게임에 쓸 그림 묶음 =====
   동작은 모두 같은 크기 네모에 발을 맞춰 담아요. 그래야 모양을 바꿔도 캐릭터가 튀지 않아요. 키는 늘 300 */
const RS={kind:'cat',body:'#F6A545',eyes:0,mouth:0,cheek:1,hair:0,hairC:'#5B3A29',cloth:3,clothC:'#3F8FE0',hat:0,hatC:'#E8473F',item:0,itemC:'#3F8FE0',back:1,backC:'#E8473F'};
const rigs={};function rigPic(m){if(!rigs[m]){const c=mk(760,760),x=c.getContext('2d');x.translate(60,60);RIG.draw(x,RS,m);const b=CUT.box(c),o=mk(b[2],b[3]);o.getContext('2d').drawImage(c,-b[0],-b[1]);rigs[m]=o}return rigs[m]}
const scaleOf=o=>{const im=o.img,z=300/(o.ref||im.height);return Math.min(z,560/im.width,460/im.height)};
function heroOf(id){if(has(id))return pics[k(id)];const b=pics.base;if(b&&b.img)return b;const s=heroes().find(s=>has(s.id));return s?pics[k(s.id)]:null}
const art={
  hero(id,c,x,y,h,f){const o=heroOf(id),im=o?o.img:rigPic(slotOf(id).rig),z=(o?scaleOf(o):300/rigPic('stand').height)*h/300;c.save();c.translate(x,y);if(f<0)c.scale(-1,1);c.imageSmoothingQuality='high';c.drawImage(im,-im.width*z/2,-im.height*z,im.width*z,im.height*z);c.restore()},
  thing:id=>has(id)?pics[k(id)].img:null,bg:()=>has('bg')?pics[k('bg')].img:null};
const demo={hero(id,c,x,y,h,f){const im=rigPic(this.g.slots.find(s=>s.id===id).rig),z=h/rigPic('stand').height;c.save();c.translate(x,y);if(f<0)c.scale(-1,1);c.drawImage(im,-im.width*z/2,-im.height*z,im.width*z,im.height*z);c.restore()},thing:()=>null,bg:()=>null};
/* 저장할 그림: [이름, 그림] */
function files(){const L=[];if(pics.base&&pics.base.img)L.push(['기본',pics.base]);heroes().forEach(s=>{if(has(s.id))L.push([s.name,pics[k(s.id)]])});
  let W=0,H=0;L.forEach(([,o])=>{const z=scaleOf(o);W=Math.max(W,o.img.width*z);H=Math.max(H,o.img.height*z)});W+=28;H+=28;const r=O.size/Math.max(W,H);
  const out=L.map(([n,o])=>[n,()=>{const c=mk(W*r,H*r),x=c.getContext('2d'),z=scaleOf(o)*r,w=o.img.width*z,h=o.img.height*z;x.imageSmoothingQuality='high';x.drawImage(o.img,(c.width-w)/2,c.height-14*r-h,w,h);return O.rim?rim(c,6*r):c},o]);
  G().slots.forEach(s=>{if(!has(s.id)||s.kind==='hero')return;const o=pics[k(s.id)],im=o.img;
    out.push([s.name,s.kind==='bg'?()=>{const c=mk(1280,720),z=Math.max(1280/im.width,720/im.height),x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(im,(1280-im.width*z)/2,(720-im.height*z)/2,im.width*z,im.height*z);return c}
      :()=>{const z=O.size*.6/Math.max(im.width,im.height),g=10*O.size/480,c=mk(im.width*z+g*2,im.height*z+g*2),x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(im,g,g,im.width*z,im.height*z);return O.rim?rim(c,6*O.size/480):c},o])});
  return out}

/* ===== 화면 ===== */
let shot=[];
const green=()=>{const o=pics.base;if(!o||!o.img)return false;if(o.gOf===o.img)return o.g;const s=size(o.img,120),d=CUT.pix(s).data;let n=0,g=0;for(let i=0;i<d.length;i+=4)if(d[i+3]>150){n++;if(d[i+1]>d[i]+28&&d[i+1]>d[i+2]+28)g++}o.gOf=o.img;return o.g=g>n*.04};
$('games').innerHTML=P.GAMES.map(g=>'<button type="button" data-g="'+g.id+'"><canvas width="480" height="270"></canvas><strong>'+g.name+'</strong><span>'+g.say+'</span><small>필요한 그림 '+g.slots.length+'장</small></button>').join('');
$('games').querySelectorAll('canvas').forEach((c,i)=>{demo.g=P.GAMES[i];PLAY.still(c,P.GAMES[i].id,demo)});
$('decks').innerHTML=P.DECKS.map((d,i)=>'<div class="deck" data-i="'+i+'"><span>'+d.name+'</span><textarea rows="2" maxlength="20" placeholder="?" aria-label="'+d.name+' 카드"></textarea><button type="button">다시 뽑기</button></div>').join('');
$('styles').innerHTML=P.STYLES.map((s,i)=>'<button type="button" data-i="'+i+'">'+s[0]+'</button>').join('');
const HOW={cards:{gemini:['주문서를 복사해서 제미나이에 붙여 넣어요.','마음에 안 들면 말로 고쳐요. 예: 표정을 더 겁먹게 해 줘.','그림을 내려받아 아래에 넣어요.'],canva:['캔바에서 디자인을 열고 왼쪽 메뉴나 앱에서 매직 미디어를 찾아요.','이미지 칸에 주문서를 붙여 넣고 만들어요.','마음에 드는 그림을 종이에 꽉 채워 PNG로 받고 아래에 넣어요.']},
 doodle:['종이에 캐릭터를 크게 그리고 사진을 찍어요.','제미나이에 사진을 올리고 주문서를 같이 보내요.','받은 그림을 아래에 넣어요.']};
function paint(){
  $('steps').querySelectorAll('button').forEach(b=>b.setAttribute('aria-current',+b.dataset.s===step?'step':'false'));[1,2,3,4].forEach(n=>$('st'+n).hidden=n!==step);$('how').hidden=step!==4;
  $('games').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.g===Q.game));
  if(step===2)paintWho();if(step===3)paintSlots();if(step===4)paintPlay();if(step===2||step===3)paintBring();P.save(Q)}
function paintWho(){const w=Q.way;press('ways',b=>b.dataset.v===w);$('cardsBox').hidden=w!=='cards';$('descBox').hidden=w==='cards';$('styleBox').hidden=w==='own';
  $('decks').querySelectorAll('textarea').forEach((t,i)=>{if(t!==document.activeElement)t.value=Q.cards[i];t.parentNode.classList.toggle('open',!!Q.cards[i].trim())});$('flipAll').textContent=Q.cards.some(c=>c.trim())?'세 장 모두 다시 뽑기':'카드 뒤집기';
  [['power','power'],['desc','desc'],['styleOwn','styleOwn']].forEach(([i,f])=>{if($(i)!==document.activeElement)$(i).value=Q[f]});press('styles',b=>!Q.styleOwn.trim()&&+b.dataset.i===Q.style);
  $('desc').placeholder=w==='own'?'예: 바구니를 쓴 하얀 클레이 캐릭터':'예: 다리가 여섯 개인 우주 강아지';
  const T=w==='cards'?Q.tool:'gemini';$('whoTool').hidden=w!=='cards';press('whoTool',b=>b.dataset.v===T);
  $('ownNote').hidden=w!=='own';$('whoAsk').hidden=false;$('whoAskBox').open=w!=='own'||$('whoAskBox').open;$('whoSum').textContent=w==='own'?'배경이 복잡해서 잘 안 지워질 때 쓰는 주문서':'AI에게 보낼 주문서';
  $('whoAsk').textContent=P.base({...Q,tool:T},green());const L=w==='own'?[]:w==='doodle'?HOW.doodle:HOW.cards[T];$('whoHow').innerHTML=L.map((t,i)=>'<li><b>'+(i+1)+'</b><span>'+t+'</span></li>').join('');$('whoHow').hidden=!L.length;$('whoOpen').href=P.TOOLS[T].url;$('whoOpen').textContent=P.TOOLS[T].name+' 열기'}
function paintSlots(){const g=G(),hs=heroes(),n=g.slots.filter(s=>has(s.id)).length;if(pick!=='sheet'&&!slotOf(pick))pick='sheet';
  $('fillT').textContent=g.name+'에 필요한 그림';$('fillN').textContent=n+' / '+g.slots.length+'장 채움';
  $('slots').innerHTML='<button type="button" class="wide" data-s="sheet" aria-pressed="'+(pick==='sheet')+'"><strong>동작 '+hs.length+'개 한 장에 받기</strong><span>'+hs.map(s=>s.name).join(', ')+'</span></button>'+g.slots.map(s=>'<button type="button" data-s="'+s.id+'" class="'+(has(s.id)?'full':'')+'" aria-pressed="'+(pick===s.id)+'"><canvas width="220" height="150"></canvas><strong>'+s.name+'</strong></button>').join('');
  $('slots').querySelectorAll('canvas').forEach((c,i)=>{const s=g.slots[i];if(has(s.id))blit(c,pics[k(s.id)].img,s.kind==='bg'?0:8);else{const x=c.getContext('2d');x.font='400 26px Jua,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#8A8198';x.fillText('빈칸',110,75)}});
  const s=pick==='sheet'?null:slotOf(pick),need=s&&s.kind!=='hero';$('whatBox').hidden=!need;if(need){$('whatL').textContent=s.kind==='bg'?'어떤 곳인가요?':s.name+', 무엇으로 할까요?';if($('what')!==document.activeElement)$('what').value=Q.what[k(s.id)]||'';$('what').placeholder='예: '+s.ideas[0]}
  press('fillTool',b=>b.dataset.v===Q.tool);const mine=!need&&Q.tool==='canva';$('fillAsk').textContent=s?P.slot(Q,s,green()):P.sheet(Q,green());
  $('fillNote').textContent=mine?'캔바는 그릴 때마다 모습이 달라져요. 똑같은 캐릭터로 동작을 받으려면 제미나이가 좋아요.':Q.tool==='canva'?'매직 미디어의 이미지 칸에 붙여 넣고 만들어요.':'제미나이에 캐릭터 그림을 올리고 주문서를 같이 보내요.';
  $('baseGet').hidden=!(pics.base&&pics.base.img)||Q.tool==='canva';$('fillOpen').href=P.TOOLS[Q.tool].url;$('fillOpen').textContent=P.TOOLS[Q.tool].name+' 열기';const c=P.key(Q,green());$('keyRow').hidden=!!s&&s.kind==='bg';press('keyc',b=>+b.dataset.v===c)}
function paintBring(){const key=cur(),o=pics[key],b=$('bring');$(step===2?'bring2':'bring3').appendChild(b);
  $('dropSay').textContent=step===2?(Q.way==='own'?'캐릭터가 있는 그림을 넣어요.':'AI가 그려 준 캐릭터를 넣어요.'):pick==='sheet'?'동작이 나란히 있는 그림을 넣으면 한 명씩 잘라 줘요.':"'"+slotOf(pick).name+"' 그림을 "+(o?'바꾸려면 새 그림을 넣어요.':'넣어요.');
  $('sample').hidden=!(step===3&&pick==='sheet'||step===2);$('splitCard').hidden=!parts;$('cutCard').hidden=!o||!!parts;$('cutTools').hidden=isBg(key);
  if(o){const v=$('cut');v.width=o.cut.width;v.height=o.cut.height;v.getContext('2d').drawImage(o.cut,0,0);$('cutUndo').disabled=!o.past.length;$('tol').value=o.tol;$('warn').hidden=!o.warn}
  $('toolSay').textContent=SAY[tool]||'';$('next2').textContent=pics.base&&pics.base.img?'그림 채우러 가기':'캐릭터 그림 없이 먼저 둘러보기'}
/* 게임 */
const cv=$('game'),run=PLAY.make(cv,art,win=>{$('over').hidden=false;$('overT').textContent=win?'성공! 내 캐릭터가 해냈어요.':'아쉬워요. 다시 해 볼까요?';$('go').textContent='다시 하기';$('gpad').hidden=true});
function paintPlay(){const g=G();$('playT').textContent=g.name;$('playSay').textContent=g.tip;if(!run.on()){run.still(g.id);$('over').hidden=false;$('overT').textContent=files().length?'':'아직 넣은 그림이 없어서 견본으로 보여 줘요.';$('go').textContent='게임 시작';$('gpad').hidden=true}
  if($('aname')!==document.activeElement)$('aname').value=O.name;press('asize',b=>+b.dataset.v===O.size);$('arim').setAttribute('aria-pressed',O.rim);
  shot=files();const empty=g.slots.filter(s=>!has(s.id)).map(s=>s.name);$('saveSay').textContent=!shot.length?'그림을 하나라도 넣으면 저장할 수 있어요.':empty.length?'아직 빈칸: '+empty.join(', ')+'. 있는 그림만 저장돼요.':'그림을 모두 채웠어요. 배경 그림 말고는 모두 투명해요.';
  $('zipAll').disabled=!shot.length;$('zipAll').textContent='그림 '+shot.length+'장 모두 저장';$('outs').innerHTML=shot.map(([n],i)=>'<button type="button" data-i="'+i+'"><canvas width="220" height="150"></canvas>'+n+' 저장</button>').join('');$('outs').querySelectorAll('canvas').forEach((c,i)=>blit(c,shot[i][1](),6))}
const PADN={left:'◀',right:'▶',up:'▲',down:'▼',jump:'점프',fire:'쏘기'};
$('go').addEventListener('click',()=>{$('over').hidden=true;$('gpad').hidden=false;$('gpad').innerHTML=G().pad.map(p=>'<button type="button" data-k="'+p+'" class="'+(PADN[p].length>1?'act':'')+'">'+PADN[p]+'</button>').join('');run.start(G().id);$('go').blur()});
const KEYS={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',' ':'fire'};
addEventListener('keydown',e=>{const q=KEYS[e.key];if(!q||!run.on()||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;e.preventDefault();if(!e.repeat)run.key(q,1)});
addEventListener('keyup',e=>{const q=KEYS[e.key];if(q)run.key(q,0)});addEventListener('blur',()=>Object.values(KEYS).forEach(q=>run.key(q,0)));
$('gpad').addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(!b)return;e.preventDefault();b.setPointerCapture(e.pointerId);run.key(b.dataset.k,1)});
['pointerup','pointercancel','lostpointercapture'].forEach(n=>$('gpad').addEventListener(n,e=>{const b=e.target.closest('button');if(b)run.key(b.dataset.k,0)}));$('gpad').addEventListener('contextmenu',e=>e.preventDefault());

/* ===== 누르기 ===== */
function go(n){run.stop();setTool(null);hideParts();step=n;paint();const r=$('steps').getBoundingClientRect();if(r.top<0||r.top>innerHeight*.5)$('steps').scrollIntoView({block:'start'})}
seg('steps',b=>go(+b.dataset.s));document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>go(+b.dataset.go)));
$('games').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;Q.game=b.dataset.g;pick='sheet';go(2)});
seg('ways',b=>{Q.way=b.dataset.v;$('whoAskBox').open=Q.way!=='own';paint()});
const draw=i=>{const L=P.DECKS[i].list.filter(x=>x!==Q.cards[i]);Q.cards[i]=L[Math.floor(Math.random()*L.length)]};
$('decks').addEventListener('click',e=>{const b=e.target.closest('button');if(b){draw(+b.parentNode.dataset.i);paint()}});
$('decks').addEventListener('input',e=>{Q.cards[+e.target.parentNode.dataset.i]=e.target.value.replace(/\n/g,' ');paint()});
$('flipAll').addEventListener('click',()=>{[0,1,2].forEach(draw);paint()});
['power','desc','styleOwn'].forEach(i=>$(i).addEventListener('input',e=>{Q[i]=e.target.value;paint()}));
seg('styles',b=>{Q.style=+b.dataset.i;Q.styleOwn='';paint()});
seg('whoTool',b=>{Q.tool=b.dataset.v;paint()});seg('fillTool',b=>{Q.tool=b.dataset.v;paint()});seg('keyc',b=>{Q.key=+b.dataset.v;paint()});
$('slots').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;pick=b.dataset.s;setTool(null);hideParts();paint()});
$('what').addEventListener('input',e=>{Q.what[k(pick)]=e.target.value;paint()});
$('idea').addEventListener('click',()=>{const L=slotOf(pick).ideas.filter(x=>x!==Q.what[k(pick)]);Q.what[k(pick)]=L[Math.floor(Math.random()*L.length)];paint()});
$('whoCopy').addEventListener('click',async()=>{if(Q.way==='cards'&&!P.who(Q)){toast('카드를 먼저 뒤집어요');return}await copyT($('whoAsk').textContent);toast('주문서를 복사했어요')});
$('fillCopy').addEventListener('click',async()=>{const s=pick==='sheet'?null:slotOf(pick);if(s&&s.kind!=='hero'&&!(Q.what[k(pick)]||'').trim()){toast('무엇으로 할지 먼저 써요');$('what').focus();return}await copyT($('fillAsk').textContent);toast('주문서를 복사했어요')});
$('sample').addEventListener('click',()=>load(step===2?'assets/sample-one.webp':'assets/sample-'+G().id+'.webp'));
$('baseGet').addEventListener('click',async()=>down(await png(pics.base.img),fname(O.name)+'_기본.png'));
$('aname').addEventListener('input',e=>{O.name=e.target.value;keep()});seg('asize',b=>{O.size=+b.dataset.v;keep();paint()});$('arim').addEventListener('click',()=>{O.rim=!O.rim;keep();paint()});
/* 배경이 남은 그림은 저장하기 전에 알려 줘요 */
function dirty(L){const x=L.find(f=>f[2].warn);if(!x)return false;const id=Object.keys(pics).find(q=>pics[q]===x[2]);if(id==='base')go(2);else{pick=id.split(':')[1];go(3)}toast("'"+x[0]+"' 그림에 배경이 남아 있어요. 먼저 지워요");$('cutCard').scrollIntoView({block:'center'});return true}
$('outs').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const f=shot[+b.dataset.i];if(dirty([f]))return;down(await png(f[1]()),fname(O.name)+'_'+f[0].replace(/!/g,'')+'.png');toast(f[0]+' 그림을 저장했어요')});
$('zipAll').addEventListener('click',async()=>{if(dirty(shot))return;const b=$('zipAll');b.disabled=true;try{const L=[];for(const [i,f] of shot.entries())L.push([fname(O.name)+'_'+(i+1)+'_'+f[0].replace(/!/g,'')+'.png',await bytes(f[1]())]);down(zip(L),fname(O.name)+'_'+G().name+'.zip');toast('압축 파일로 저장했어요. 풀어서 올려요')}finally{b.disabled=false}});
paint();
return {show:()=>paint(),hide:()=>{run.stop();$('how').hidden=false}};
})();
