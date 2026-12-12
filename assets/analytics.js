/* 방문 통계(Vercel Web Analytics). vercel.app 주소에서만 켜짐.
   Cloudflare·GitHub Pages 주소에선 아무것도 불러오지 않아 오류가 나지 않아요.
   쿠키를 쓰지 않고 개인정보를 모으지 않아요. */
(function(){
  if(!/\.vercel\.app$/.test(location.hostname)) return;
  window.va = window.va || function(){ (window.vaq = window.vaq || []).push(arguments); };
  var s=document.createElement('script'); s.defer=true; s.src='/_vercel/insights/script.js';
  document.head.appendChild(s);
})();
