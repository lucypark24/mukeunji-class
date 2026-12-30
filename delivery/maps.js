/* 마을 지도와 길 찾기 규칙.
   . 풀밭(못 감)  # 길  S 도령  H 배달할 집  o 인절미  w 물웅덩이  j 항아리
   ans: 정답 하나 ['F','L','R'], 묶음은 ['RP',번,[...]] 와 ['IF',[...]], 징검돌 놓기는 'ST'
   dir: 처음 보는 쪽 0 위, 1 오른쪽, 2 아래, 3 왼쪽
   STAGES에 maps 한 줄을 더하면 문제가 늘어요. limit:true면 정답(없으면 가장 짧은 길)의 카드 수만 놓을 수 있어요. */
const DX=[0,1,0,-1],DY=[-1,0,1,0];
const STAGES=[
 {name:'곧은 길',cards:['F'],lines:['<b>앞으로</b> 카드 한 장에 한 칸씩 가요.','카드를 다 놓고 <b>출발</b>을 눌러요.'],
  demo:{rows:['....','S##H','....'],dir:1},
  maps:[
   {rows:['.....','.S#H.','.....'],dir:1},
   {rows:['......','S###H.','......'],dir:1},
   {rows:['..H..','..#..','..#..','..S..'],dir:0},
   {rows:['......','H####S','......'],dir:3}]},
 {name:'꺾인 길',cards:['F','L','R'],lines:['<b>돌기</b> 카드는 방향만 바꿔요.','돈 다음에 <b>앞으로</b> 카드로 가요.'],
  demo:{rows:['....','S#..','.H..'],dir:1},
  maps:[
   {rows:['.....','.S##.','...#.','...H.'],dir:1},
   {rows:['....H','....#','.S###','.....'],dir:1},
   {rows:['..##H','..#..','###..','S....'],dir:0},
   {rows:['.###.','.#.#.','.S.#.','...H.'],dir:1}]},
 {name:'떡 모으기',cards:['F','L','R'],lines:['길에 있는 <b>인절미를 모두</b> 모아요.','그다음 집으로 배달해요.'],
  demo:{rows:['....','So#H','....'],dir:1},
  maps:[
   {rows:['.....','So#..','..#..','..oH.'],dir:1},
   {rows:['.####','.#..o','S#..#','.#..#','.###H'],dir:1},
   {rows:['..o#H','..#..','.o#..','.#...','S#...'],dir:1},
   {rows:['..o..','..#..','S###H','.....'],dir:1}]},
 {name:'돌아가는 길',cards:['F','L','R'],lines:['<b>물웅덩이</b>와 <b>항아리</b>는 못 지나가요.','돌아가는 길을 찾아요.'],
  demo:{rows:['####','S#wH','....'],dir:1},
  maps:[
   {rows:['#####','S#w#H','#####'],dir:1},
   {rows:['##jH','#o##','S#w#'],dir:1},
   {rows:['##j##','S#w#H','##w##','#####'],dir:1},
   {rows:['#o##w','#jw#H','##j##','Sw###'],dir:0}]},
 {name:'여러 칸 가기',cards:['F','L','R','F2','F3','F4'],limit:true,lines:['<b>앞으로 3번</b> 카드는 세 칸을 가요.','<b>빈칸만큼만</b> 카드를 놓아요.'],
  demo:{rows:['....','S##H','....'],dir:1},
  maps:[
   {rows:['......','S####H','......'],dir:1},
   {rows:['S###.','...#.','...#.','...H.'],dir:1},
   {rows:['...###H','...#...','...o...','S###...'],dir:1},
   {rows:['####o#','#wwww#','#.jH##','S.....'],dir:0}]},
 {name:'묶어서 반복',cards:['F','L','R','RP'],limit:true,lines:['<b>반복</b> 묶음에 카드를 넣어요.','묶음 안의 카드를 <b>정한 수만큼</b> 되풀이해요.'],
  demo:{rows:['S#..','.##.','..#H'],dir:1,ans:[['RP',2,['F','R','F','L']],'F']},
  maps:[
   {rows:['.......','S####H.','.......'],dir:1,ans:[['RP',5,['F']]]},
   {rows:['S#..','.##.','..##','...H'],dir:1,ans:[['RP',3,['F','R','F','L']]]},
   {rows:['S###.','...#.','...#.','...H.'],dir:1,ans:[['RP',2,['F','F','F','R']]]},
   {rows:['......H','....o##','..o##..','S##....'],dir:1,ans:[['RP',3,['F','F','L','F','R']]]}]},
 {name:'만약 ~라면',cards:['F','L','R','RP','IF','ST'],limit:true,lines:['앞에 <b>물웅덩이</b>가 있는지 봐요.','<b>있으면</b> 묶음 안의 카드를 해요.','<b>없으면</b> 그냥 지나가요.'],
  demo:{rows:['....','S#wH','....'],dir:1,ans:[['RP',3,[['IF',['ST']],'F']]]},
  maps:[
   {rows:['......','S#w#H.','......'],dir:1,ans:[['RP',4,[['IF',['ST']],'F']]]},
   {rows:['......','Sw#wwH','......'],dir:1,ans:[['RP',5,[['IF',['ST']],'F']]]},
   {rows:['S#wwo','....w','....#','....w','....H'],dir:1,ans:[['RP',4,[['IF',['ST']],'F']],'R',['RP',4,[['IF',['ST']],'F']]]},
   {rows:['Sw..','.##.','..ww','...H'],dir:1,ans:[['RP',3,[['IF',['ST']],'F','R',['IF',['ST']],'F','L']]]}]}
];
const MAKE={cols:6,rows:5,cards:['F','L','R','RP','IF','ST'],start:{rows:['......','.S##..','...#..','...#H.','......'],dir:1}};
const count=c=>c[0]==='F'?+(c[1]||1):0;
const at=(m,x,y)=>m.rows[y]===undefined?undefined:m.rows[y][x];
const walk=c=>c!==undefined&&'#SHo'.includes(c);
function find(m,ch){const r=[];m.rows.forEach((s,y)=>[...s].forEach((c,x)=>c===ch&&r.push([x,y])));return r}
/* 가장 적은 카드로 가는 방법. 없으면 null */
function solve(m,cards){
 const s=find(m,'S')[0],rice=find(m,'o').map(String),all=(1<<rice.length)-1;if(!s||!find(m,'H').length)return null;
 let q=[{x:s[0],y:s[1],d:m.dir,k:0,p:null,c:null}];const seen=new Set([[s[0],s[1],m.dir,0]+'']);
 for(let i=0;i<q.length;i++){const n=q[i];
  if(at(m,n.x,n.y)==='H'){if(n.k===all){const out=[];for(let a=n;a.p;a=a.p)out.unshift(a.c);return out}continue}
  for(const c of cards){let{x,y,d,k}=n,ok=true;
   if(c==='L')d=(d+3)%4;else if(c==='R')d=(d+1)%4;
   else for(let j=0;j<count(c);j++){const nx=x+DX[d],ny=y+DY[d];if(!walk(at(m,nx,ny))||at(m,x,y)==='H'){ok=false;break}x=nx;y=ny;const r=rice.indexOf(x+','+y);if(r>=0)k|=1<<r}
   const key=[x,y,d,k]+'';if(ok&&!seen.has(key)){seen.add(key);q.push({x,y,d,k,p:n,c})}}}
 return null}
/* 놓은 카드 하나: {c}, 묶음은 {c:'RP',n,in:[...]} 와 {c:'IF',in:[...]} */
const card=c=>c==='RP'?{c,n:2,in:[]}:c==='IF'?{c,in:[]}:{c};
const build=a=>a.map(x=>typeof x==='string'?{c:x}:x[0]==='RP'?{c:'RP',n:x[1],in:build(x[2])}:{c:'IF',in:build(x[1])});
const total=l=>l.reduce((s,x)=>s+1+(x.in?total(x.in):0),0);
/* 징검돌을 놓을 수 있을 때의 지도와, 발자국으로 보여 줄 길 */
const dry=m=>({dir:m.dir,rows:m.rows.map(r=>r.replace(/w/g,'#'))});
const route=(m,cards)=>solve(m,['F','L','R'])||(cards.includes('ST')?solve(dry(m),['F','L','R']):null);
const answer=(m,cards)=>build(m.ans||solve(m,cards)||[]);
/* 카드를 하나씩 풀어 할 일로 내보냄. 'ask'에는 앞에 물웅덩이가 있는지 답해 줘야 해요 */
function* todo(list){for(const it of list){
 if(it.c==='RP')for(let k=0;k<it.n;k++){yield{it,op:'loop',k};yield*todo(it.in)}
 else if(it.c==='IF'){if(yield{it,op:'ask'})yield*todo(it.in)}
 else if(it.c[0]==='F')for(let j=0;j<count(it.c);j++)yield{it,op:'F'};
 else yield{it,op:it.c}}}
/* 만든 마을을 주소에 넣을 글자로 */
const TO={'.':'g','#':'r',o:'o',w:'w',j:'j',S:'s',H:'h'},FROM=Object.fromEntries(Object.entries(TO).map(([a,b])=>[b,a]));
const encode=m=>[...m.rows.join('')].map(c=>TO[c]).join('')+m.dir;
function decode(t){const n=MAKE.cols*MAKE.rows;if(!new RegExp(`^[growjsh]{${n}}[0-3]$`).test(t||''))return null;
 const a=[...t.slice(0,n)].map(c=>FROM[c]).join(''),m={rows:[],dir:+t[n]};for(let y=0;y<MAKE.rows;y++)m.rows.push(a.slice(y*MAKE.cols,(y+1)*MAKE.cols));
 return find(m,'S').length===1&&find(m,'H').length===1&&find(m,'o').length<=5?m:null}
if(typeof module!=='undefined')module.exports={todo,answer,total,find,at,route,DX,DY,STAGES,MAKE,solve,encode,decode};
