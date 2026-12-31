/* 포스터와 이야기책 그리기. 글과 그림은 app.js가 넘겨줘요 */
window.BOOK=(function(){
const INK='#1c1730',PW=1240,PH=1754,W=744,H=1052;
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const fonts=t=>Promise.race([Promise.all(['400 60px "Bagel Fat One"','400 40px "Do Hyeon"','700 40px "IBM Plex Sans KR"'].map(f=>document.fonts.load(f,t))).catch(()=>{}),new Promise(r=>setTimeout(r,2500))]);
/* 낱말 단위로 줄을 나누고, 줄 수를 넘으면 글자를 줄여요 */
function fit(z,t,font,size,maxW,maxL){for(;;size-=2){z.font=font.replace('#',size);const L=[];let c='',wide=false;
    t.split(/\s+/).filter(Boolean).forEach(w=>{const n=c?c+' '+w:w;if(c&&z.measureText(n).width>maxW){L.push(c);c=w}else c=n;if(z.measureText(c).width>maxW)wide=true});if(c)L.push(c);
    if(size<=22&&wide){const M=[];c='';for(const ch of t){if(z.measureText(c+ch).width>maxW){M.push(c);c=ch}else c+=ch}M.push(c);return {L:M.slice(0,maxL),size}}
    if(size<=22||(!wide&&L.length<=maxL))return {L:L.slice(0,maxL),size}}}
function big(z,L,size,x,y,lh,fill){z.textAlign='center';z.textBaseline='alphabetic';z.lineJoin='round';z.lineWidth=size*.24;L.forEach((s,i)=>{z.strokeStyle=INK;z.strokeText(s,x,y+i*lh)});L.forEach((s,i)=>{z.fillStyle=fill;z.fillText(s,x,y+i*lh)})}
/* 도트 장면. me는 학생이 만든 캐릭터 그림 */
function scene(z,theme,what,w,me){const s=PIXEL.scene(theme,what),k=w/s.W;z.imageSmoothingEnabled=false;z.drawImage(s.cv,0,0,w,s.H*k);
  s.A.forEach(([n,x,y,m])=>{const own=n==='hero'&&me,p=own||PIXEL.spr(n),h=own?17*m:p.height*m,ww=own?p.width*h/p.height:p.width*m;z.imageSmoothingEnabled=!!own;z.drawImage(p,(x-ww/2)*k,(y-h)*k,ww*k,h*k)});z.imageSmoothingEnabled=true;return s.H*k}
/* d: {theme,title,line,maker,hero,bad,gear,me,art} */
function poster(d){const c=mk(PW,PH),z=c.getContext('2d');z.fillStyle=INK;z.fillRect(0,0,PW,PH);
  if(d.art&&d.whole){const a=d.art,k=Math.min(PW/a.width,PH/a.height),w=a.width*k,h=a.height*k;z.fillStyle='#fff';z.fillRect(0,0,PW,PH);z.imageSmoothingQuality='high';z.drawImage(a,(PW-w)/2,(PH-h)/2,w,h);return c}
  if(d.art){const a=d.art,k=Math.max(PW/a.width,(PH-250)/a.height),w=a.width*k,h=a.height*k;z.imageSmoothingQuality='high';z.save();z.beginPath();z.rect(0,0,PW,PH-250);z.clip();z.drawImage(a,(PW-w)/2,(PH-250-h)/2,w,h);z.restore()}
  else scene(z,d.theme,'poster',PW,d.me);
  const f=fit(z,d.title,'400 #px "Bagel Fat One"',164,PW-150,2),lh=f.size*1.12;big(z,f.L,f.size,PW/2,92+f.size*.86,lh,'#fff');
  if(d.line){const y=92+f.size*.2+lh*f.L.length+26,g=fit(z,d.line,'700 #px "IBM Plex Sans KR"',50,PW-220,1),w=z.measureText(g.L[0]).width+72;z.fillStyle='#ffd23f';z.strokeStyle=INK;z.lineWidth=8;z.beginPath();z.roundRect((PW-w)/2,y,w,g.size+38,20);z.fill();z.stroke();z.fillStyle=INK;z.textAlign='center';z.fillText(g.L[0],PW/2,y+g.size*.88+19)}
  z.fillStyle=INK;z.fillRect(0,PH-250,PW,250);z.fillStyle='#ffd23f';z.fillRect(0,PH-250,PW,10);
  [['주인공',d.hero],['악당',d.bad],['비밀 무기',d.gear]].forEach(([n,t],i)=>{const x=PW*(i*2+1)/6;z.textAlign='center';z.fillStyle='#ffd23f';z.font='400 34px "Do Hyeon"';z.fillText(n,x,PH-182);const g=fit(z,t,'700 #px "IBM Plex Sans KR"',42,PW/3-44,2);z.fillStyle='#fff';g.L.forEach((s,j)=>z.fillText(s,x,PH-(g.L.length>1?136:116)+j*g.size*1.2))});
  if(d.maker){z.font='500 28px "IBM Plex Sans KR"';z.fillStyle='#cfcbdc';z.fillText('만든 사람  '+d.maker,PW/2,PH-24)}
  return c}
/* 이야기책 한 쪽. p: {no,name,scene,text,tag,note} */
function page(d,p){const c=mk(W,H),z=c.getContext('2d');z.fillStyle='#fff';z.fillRect(0,0,W,H);
  const y=scene(z,d.theme,p.scene,W,d.me);z.fillStyle=INK;z.fillRect(0,y,W,7);
  z.font='400 34px "Do Hyeon"';const w=z.measureText(p.name).width+44;z.fillStyle='#ffd23f';z.strokeStyle=INK;z.lineWidth=6;z.beginPath();z.roundRect(36,y-28,w,62,16);z.fill();z.stroke();z.fillStyle=INK;z.textAlign='left';z.fillText(p.name,58,y+15);
  const f=fit(z,p.text,'700 #px "IBM Plex Sans KR"',40,W-88,p.tag?4:5);z.fillStyle=INK;f.L.forEach((s,i)=>z.fillText(s,44,y+100+i*f.size*1.5));
  if(p.tag){const g=fit(z,p.tag+': '+p.note,'700 #px "IBM Plex Sans KR"',29,W-128,1);z.fillStyle='#f3f1f9';z.beginPath();z.roundRect(36,H-118,W-72,58,14);z.fill();z.fillStyle=INK;z.fillText(g.L[0],60,H-79)}
  z.textAlign='center';z.font='500 24px "IBM Plex Sans KR"';z.fillStyle='#5d5872';z.fillText(p.no,W/2,H-18);return c}
function back(d){const c=mk(W,H),z=c.getContext('2d'),t=PIXEL.THEMES[d.theme]||PIXEL.THEMES.grass;z.fillStyle=t.sky;z.fillRect(0,0,W,H);z.fillStyle=t.g;z.fillRect(0,H*.62,W,H*.38);z.fillStyle=t.g2;z.fillRect(0,H*.62,W,12);
  z.font='400 190px "Bagel Fat One"';big(z,['끝'],190,W/2,H*.36,0,'#fff');const s=PIXEL.spr('flag');z.imageSmoothingEnabled=false;z.drawImage(s,W/2-s.width*6,H*.68-s.height*12,s.width*12,s.height*12);
  const f=fit(z,d.title,'700 #px "IBM Plex Sans KR"',38,W-160,2),n=f.L.length+(d.maker?1:0),h=n*54+44;z.fillStyle='#fff';z.strokeStyle=INK;z.lineWidth=6;z.beginPath();z.roundRect(50,H*.75,W-100,h,18);z.fill();z.stroke();z.fillStyle=INK;z.textAlign='center';f.L.forEach((s,i)=>z.fillText(s,W/2,H*.75+62+i*54));if(d.maker){z.font='500 30px "IBM Plex Sans KR"';z.fillText('만든 사람  '+d.maker,W/2,H*.75+62+f.L.length*54)}return c}
/* 여덟 쪽. 표지는 포스터를 줄여서 써요 */
function pages(d,L){const c=mk(W,H),z=c.getContext('2d');z.imageSmoothingQuality='high';z.drawImage(poster(d),0,0,W,H);return [c,...L.map(p=>page(d,p)),back(d)]}
/* 한 장에 모으기. fold: 접어서 책이 되는 순서(윗줄은 거꾸로), 아니면 읽는 순서 */
function sheet(P,fold){const c=mk(W*4,H*2),z=c.getContext('2d');z.fillStyle='#fff';z.fillRect(0,0,c.width,c.height);
  (fold?[4,3,2,1,5,6,7,0]:[0,1,2,3,4,5,6,7]).forEach((n,i)=>{const x=i%4*W,y=(i>>2)*H;z.save();if(fold&&i<4){z.translate(x+W,y+H);z.rotate(Math.PI)}else z.translate(x,y);z.drawImage(P[n],0,0);z.restore();z.strokeStyle='#cfcbdc';z.lineWidth=2;z.strokeRect(x,y,W,H)});
  if(fold){z.strokeStyle='#fff';z.lineWidth=10;z.beginPath();z.moveTo(W,H);z.lineTo(W*3,H);z.stroke();z.strokeStyle=INK;z.lineWidth=6;z.setLineDash([26,18]);z.beginPath();z.moveTo(W,H);z.lineTo(W*3,H);z.stroke()}return c}
return {fonts,poster,pages,sheet};
})();
