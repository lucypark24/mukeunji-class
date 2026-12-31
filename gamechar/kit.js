/* 두 화면(AI로 만들기, 조립해서 만들기)이 같이 쓰는 도구 */
window.KIT=(function(){
const $=id=>document.getElementById(id),mk=CUT.mk;
let tt;const toast=t=>{$('toast').textContent=t;$('toast').classList.add('on');clearTimeout(tt);tt=setTimeout(()=>$('toast').classList.remove('on'),2400)};
const png=c=>new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(new Error('png')),'image/png'));
const blit=(cv,im,p=0)=>{const c=cv.getContext('2d');c.clearRect(0,0,cv.width,cv.height);c.imageSmoothingQuality='high';if(!im)return;const k=Math.min((cv.width-p*2)/im.width,(cv.height-p*2)/im.height);c.drawImage(im,(cv.width-im.width*k)/2,(cv.height-im.height*k)/2,im.width*k,im.height*k)};
/* 캐릭터 둘레에 흰 테두리 */
function rim(cv,r){const o=mk(cv.width,cv.height),z=o.getContext('2d');for(let i=0;i<32;i++){const a=i/32*Math.PI*2;z.drawImage(cv,Math.cos(a)*r,Math.sin(a)*r)}
  z.globalCompositeOperation='source-in';z.fillStyle='#fff';z.fillRect(0,0,o.width,o.height);z.globalCompositeOperation='source-over';z.drawImage(cv,0,0);return o}
const copyT=async t=>{try{await navigator.clipboard.writeText(t)}catch(e){const a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();document.execCommand('copy');a.remove()}};
const fname=n=>n.trim().replace(/[\\/:*?"<>|\x00-\x1f]/g,' ').trim()||'내캐릭터';
function down(b,n){const u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=n;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),9000)}
/* 압축 없이 묶는 작은 zip (PNG는 이미 압축돼 있어요) */
const CRC=new Uint32Array(256).map((_,n)=>{for(let k=0;k<8;k++)n=n&1?0xEDB88320^(n>>>1):n>>>1;return n});
const crc=u=>{let c=-1;for(let i=0;i<u.length;i++)c=CRC[(c^u[i])&255]^(c>>>8);return (c^-1)>>>0};
function zip(files){const out=[],cen=[];let off=0,cs=0;const d=new Date(),tm=d.getHours()<<11|d.getMinutes()<<5|d.getSeconds()>>1,dt=(d.getFullYear()-1980)<<9|(d.getMonth()+1)<<5|d.getDate();
  files.forEach(([n,u])=>{const nm=new TextEncoder().encode(n),c=crc(u),H=(sig,len,x)=>{const v=new DataView(new ArrayBuffer(len));v.setUint32(0,sig,true);v.setUint16(x,20,true);v.setUint16(x+2,0x800,true);v.setUint16(x+6,tm,true);v.setUint16(x+8,dt,true);v.setUint32(x+10,c,true);v.setUint32(x+14,u.length,true);v.setUint32(x+18,u.length,true);v.setUint16(x+22,nm.length,true);return v};
    out.push(H(0x04034b50,30,4),nm,u);const v=H(0x02014b50,46,6);v.setUint16(4,20,true);v.setUint32(42,off,true);cen.push(v,nm);cs+=46+nm.length;off+=30+nm.length+u.length});
  const e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cs,true);e.setUint32(16,off,true);return new Blob([...out,...cen,e],{type:'application/zip'})}
const bytes=async c=>new Uint8Array(await (await png(c)).arrayBuffer());
/* 나는야 게임개발자(../game/)의 주인공 칸으로 보내기 */
function toGame(cv,name,desc,genre=null){const z=Math.min(1,480/Math.max(cv.width,cv.height)),c=mk(cv.width*z,cv.height*z),x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(cv,0,0,c.width,c.height);
  try{sessionStorage.setItem('mk-game-hero',JSON.stringify({name:name.trim(),desc,genre,img:c.toDataURL('image/png')}))}catch(e){toast('그림을 보내지 못했어요. PNG로 저장해서 써요');return}location.href='../game/#s2'}
return {toGame,$,toast,png,blit,rim,copyT,fname,down,zip,bytes};
})();
