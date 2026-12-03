// 언어 레지스트리. 새 언어 추가: lang_xx.js 파일을 만들고 index.html에 <script> 한 줄 추가.
window.LANGS = window.LANGS || {};
window.TOPICS = [
  {id:"pinyin", name:"발음·성조 기초"},
  {id:"campus", name:"유학 학교생활"},
  {id:"pay", name:"결제·쇼핑 앱"},
  {id:"help", name:"긴급·도움"},
  {id:"greet", name:"인사·소개"},
  {id:"food", name:"음식·주문"},
  {id:"travel", name:"여행·교통"},
  {id:"daily", name:"일상·쇼핑"},
  {id:"work", name:"직장·업무"},
  {id:"health", name:"건강·병원"},
  {id:"feel", name:"감정·의견"},
  {id:"school", name:"학교·공부"},
  {id:"phone", name:"전화·약속"},
  {id:"time", name:"숫자·시간"}
];
window.BASE_TOPICS = ["greet","food","travel","daily"];
window.ALL_TOPICS = ["greet","food","travel","daily","work","health","feel","school","phone","time"];
// 로마자/병음이 있는 언어용
window.w = (a,r,k,e,ek)=>["w",a,r,k,e,ek];
window.c = (a,r,k,e,ek)=>["c",a,r,k,e,ek];
// 로마자 없는 언어용
window.W = (a,k,e,ek)=>["w",a,"",k,e,ek];
window.C = (a,k,e,ek)=>["c",a,"",k,e,ek];
window.T = (lv,q,o,ans)=>({lv:lv,q:q,o:o,a:ans});
