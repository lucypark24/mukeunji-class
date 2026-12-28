/* 내 그림의 배경 지우기 (굿즈 디자이너와 같은 방법). 그림은 이 기기 안에서만 다뤄요. */
window.CUT=(function(){
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c};
const copyOf=c=>{const d=mk(c.width,c.height);d.getContext('2d').drawImage(c,0,0);return d};
const pix=c=>c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,c.width,c.height);
const alphaOf=im=>{const a=new Uint8Array(im.width*im.height);for(let i=0;i<a.length;i++)a[i]=im.data[i*4+3];return a};
/* 시작점에서 번져 나가며 배경색과 비슷한 곳을 찾아요. 기준색이 조금씩 따라가서 그러데이션도 지워져요. */
function flood(img,alpha,seeds,T){
  const {width:w,height:h,data:d}=img,n=w*h,s=new Uint8ClampedArray(n*3);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){let r=0,g=0,b=0,k=0;
    for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const X=x+i,Y=y+j;if(X<0||Y<0||X>=w||Y>=h)continue;const p=(Y*w+X)*4;r+=d[p];g+=d[p+1];b+=d[p+2];k++}
    const q=(y*w+x)*3;s[q]=r/k;s[q+1]=g/k;s[q+2]=b/k}
  const out=new Uint8Array(n),R=new Float32Array(n*3),Q=new Int32Array(n);let a=0,z=0;const T2=T*T;
  const near=(p,r,g,b)=>{const q=p*3,x=s[q]-r,y=s[q+1]-g,c=s[q+2]-b;return x*x+y*y+c*c<T2};
  seeds.forEach(p=>{if(out[p]||!alpha[p])return;out[p]=1;Q[z++]=p;R[p*3]=s[p*3];R[p*3+1]=s[p*3+1];R[p*3+2]=s[p*3+2]});
  while(a<z){const p=Q[a++],x=p%w,r=R[p*3],g=R[p*3+1],b=R[p*3+2];
    for(let k=0;k<4;k++){const q=k===0?(x>0?p-1:-1):k===1?(x<w-1?p+1:-1):k===2?p-w:p+w;
      if(q<0||q>=n||out[q]||!near(q,r,g,b))continue;out[q]=1;Q[z++]=q;const t=q*3;R[t]=r*.96+s[t]*.04;R[t+1]=g*.96+s[t+1]*.04;R[t+2]=b*.96+s[t+2]*.04}}
  return out}
function wipe(c,gone){const im=pix(c),{width:w,height:h,data:d}=im;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const p=y*w+x;if(gone[p]){d[p*4+3]=0;continue}
    let k=0;if(x&&gone[p-1])k++;if(x<w-1&&gone[p+1])k++;if(y&&gone[p-w])k++;if(y<h-1&&gone[p+w])k++;
    if(k)d[p*4+3]=Math.round(d[p*4+3]*(k>1?.35:.6))}
  c.getContext('2d').putImageData(im,0,0)}
/* 배경이 또렷한 연두·분홍 한 색이면 팔 사이에 갇힌 배경과 테두리에 묻은 색까지 빼요 */
function unspill(cut,im,edge){let r=0,g=0,b=0;edge.forEach(p=>{r+=im.data[p*4];g+=im.data[p*4+1];b+=im.data[p*4+2]});const n=edge.length;r/=n;g/=n;b/=n;
  const green=g-Math.max(r,b),pink=Math.min(r,b)-g,G=green>pink,full=Math.max(green,pink);if(full<130)return;
  const o=pix(cut),d=o.data;for(let i=0;i<d.length;i+=4){if(!d[i+3])continue;const m=G?Math.max(d[i],d[i+2]):d[i+1],s=(G?d[i+1]:Math.min(d[i],d[i+2]))-m,k=s/full;if(k<=.12)continue;
    const near=k>.55?0:1-(k-.12)/.43;d[i+3]=Math.round(d[i+3]*near);if(G)d[i+1]=m;else{d[i]-=s;d[i+2]-=s}}
  cut.getContext('2d').putImageData(o,0,0)}
/* 가장자리에서 시작해 배경을 지워요. 이미 투명한 그림이면 did=false */
function auto(src,tol){const im=pix(src),w=im.width,h=im.height,a=alphaOf(im),cut=copyOf(src),edge=[];let clear=0;
  for(let x=0;x<w;x++)edge.push(x,(h-1)*w+x);for(let y=0;y<h;y++)edge.push(y*w,y*w+w-1);
  edge.forEach(p=>{if(a[p]<20)clear++});if(clear>edge.length*.3)return {cut,did:false};
  wipe(cut,flood(im,a,edge,12+tol*.95));unspill(cut,im,edge);return {cut,did:true}}
/* 콕 누른 곳과 이어진 비슷한 색을 지워요 */
function poke(cut,x,y,tol){const im=pix(cut),a=alphaOf(im),q=Math.floor(y)*im.width+Math.floor(x);if(a[q]<20)return false;
  const g=flood(im,a,[q],10+tol*.7);for(let i=0;i<a.length;i++)if(!a[i])g[i]=0;wipe(cut,g);return true}
/* 가장 큰 덩어리만 남겨요 */
function solo(cut){const im=pix(cut),w=im.width,h=im.height,a=alphaOf(im),id=new Int32Array(w*h),Q=new Int32Array(w*h);let n=0,best=0,bs=0;
  for(let i=0;i<a.length;i++){if(a[i]<60||id[i])continue;n++;let s=0,e=0;Q[e++]=i;id[i]=n;
    while(s<e){const p=Q[s++],x=p%w;[x?p-1:-1,x<w-1?p+1:-1,p-w,p+w].forEach(q=>{if(q>=0&&q<a.length&&!id[q]&&a[q]>=60){id[q]=n;Q[e++]=q}})}
    if(e>bs){bs=e;best=n}}
  for(let i=0;i<a.length;i++)if(id[i]!==best){const x=i%w;if(![x?i-1:-1,x<w-1?i+1:-1,i-w,i+w].some(q=>q>=0&&q<a.length&&id[q]===best))im.data[i*4+3]=0}
  cut.getContext('2d').putImageData(im,0,0)}
/* 그림이 있는 네모 [x,y,w,h]. 다 비었으면 null */
function box(c){const im=pix(c),w=im.width,h=im.height;let x0=w,y0=h,x1=-1,y1=-1;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(im.data[(y*w+x)*4+3]>8){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  return x1<x0?null:[x0,y0,x1-x0+1,y1-y0+1]}
return {mk,copyOf,pix,auto,poke,solo,box};
})();
