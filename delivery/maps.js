/* 마을 지도와 길 찾기 규칙.
   . 풀밭(못 감)  # 길  S 도령  H 배달할 집  o 인절미  w 물웅덩이  j 항아리
   dir: 처음 보는 쪽 0 위, 1 오른쪽, 2 아래, 3 왼쪽
   STAGES에 maps 한 줄을 더하면 문제가 늘어요. limit:true면 가장 적은 카드 수만 놓을 수 있어요. */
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
 {name:'반복 카드',cards:['F','L','R','F2','F3','F4'],limit:true,lines:['<b>앞으로 3번</b> 카드는 세 칸을 가요.','<b>빈칸만큼만</b> 카드를 놓아요.'],
  demo:{rows:['....','S##H','....'],dir:1},
  maps:[
   {rows:['......','S####H','......'],dir:1},
   {rows:['S###.','...#.','...#.','...H.'],dir:1},
   {rows:['...###H','...#...','...o...','S###...'],dir:1},
   {rows:['####o#','#wwww#','#.jH##','S.....'],dir:0}]}
];
const MAKE={cols:6,rows:5,cards:['F','L','R','F2','F3','F4'],start:{rows:['......','.S##..','...#..','...#H.','......'],dir:1}};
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
/* 만든 마을을 주소에 넣을 글자로 */
const TO={'.':'g','#':'r',o:'o',w:'w',j:'j',S:'s',H:'h'},FROM=Object.fromEntries(Object.entries(TO).map(([a,b])=>[b,a]));
const encode=m=>[...m.rows.join('')].map(c=>TO[c]).join('')+m.dir;
function decode(t){const n=MAKE.cols*MAKE.rows;if(!new RegExp(`^[growjsh]{${n}}[0-3]$`).test(t||''))return null;
 const a=[...t.slice(0,n)].map(c=>FROM[c]).join(''),m={rows:[],dir:+t[n]};for(let y=0;y<MAKE.rows;y++)m.rows.push(a.slice(y*MAKE.cols,(y+1)*MAKE.cols));
 return find(m,'S').length===1&&find(m,'H').length===1&&find(m,'o').length<=5?m:null}
if(typeof module!=='undefined')module.exports={STAGES,MAKE,solve,encode,decode};
