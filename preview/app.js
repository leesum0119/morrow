(function(){
"use strict";
var GOAL=5, XP_CARD=10;
var DAYS=["월","화","수","목","금","토","일"];
var LVN=["","초급","중급","고급"];
var $app=document.getElementById("app");
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function ls(k,v){try{if(v===undefined){var x=localStorage.getItem(k);return x?JSON.parse(x):null}localStorage.setItem(k,JSON.stringify(v))}catch(e){return null}}
function toast(m){var t=document.getElementById("toast");t.textContent=m;t.className="show";clearTimeout(toast.t);toast.t=setTimeout(function(){t.className=""},2200)}
function dstr(d){d=d||new Date();return d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)+"-"+("0"+d.getDate()).slice(-2)}
function hash(s){var h=5381,i;for(i=0;i<s.length;i++){h=((h<<5)+h+s.charCodeAt(i))|0}return String(h>>>0)+"x"+s.length}
function topicsOf(l){var ids=LANGS[l].topics||BASE_TOPICS;return TOPICS.filter(function(t){return ids.indexOf(t.id)>=0})}
function langList(){return Object.keys(LANGS).map(function(k){return LANGS[k]})}

/* ---------- state ---------- */
var sess=ls("morrow_sess")||{email:"",onboarded:false};
function dkey(){return "morrow_d_"+(sess.email||"guest")}
function blank(){return {nick:"",lang:"en",theme:"mint",lv:{},done:{},days:{},tests:{},xp:0,joined:dstr(),srs:{},fav:{},custom:[],rem:{on:false,h:20,m:0},games:{},said:{},stat:{rev:0,quiz:0,game:0,say:0,prac:0},wrong:{},lvlDone:false,exam:0}}
function fix(o){var b=blank();for(var k in b)if(o[k]===undefined)o[k]=b[k];return o}
var S=fix(ls(dkey())||blank());
if(!S.lvlDone&&Object.keys(S.tests||{}).length>0)S.lvlDone=true;
function save(){ls(dkey(),S);ls("morrow_sess",sess)}
function applyTheme(){document.body.setAttribute("data-theme",S.theme||"mint")}
var ui={sub:"lesson",tab:"home",learnLang:null,topic:"greet",lvl:1,test:null,screen:null,err:"",step:1,tmp:{}};

/* ---------- helpers ---------- */
function cardKey(l,t,lv,i){return l+"|"+t+"|"+lv+"|"+i}
function active(k){var v=S.days[k];return !!(v&&(v.n>0||v.r>0))}
function mark(){var k=dstr();S.days[k]=S.days[k]||{n:0,xp:0};S.days[k].r=(S.days[k].r||0)+1}
function today(){return S.days[dstr()]||{n:0,xp:0}}
function streak(){var n=0,d=new Date();if(!active(dstr(d)))d.setDate(d.getDate()-1);while(active(dstr(d))){n++;d.setDate(d.getDate()-1)}return n}
function bestStreak(){var ks=Object.keys(S.days).filter(function(k){return active(k)}).sort(),b=0,c=0,p=null;ks.forEach(function(k){var dt=new Date(k+"T00:00:00");if(p&&Math.round((dt-p)/864e5)===1)c++;else c=1;p=dt;if(c>b)b=c});return b}
function totalDone(){return Object.keys(S.done).length}
function level(){return Math.floor(S.xp/100)+1}
function lessonSize(l,t,lv){return LANGS[l].cards[t][lv-1].length}
function langTotal(l){var n=0;topicsOf(l).forEach(function(t){for(var v=1;v<=3;v++)n+=lessonSize(l,t.id,v)});return n}
function lessonDone(l,t,lv){var c=LANGS[l].cards[t][lv-1],n=0;c.forEach(function(_,i){if(S.done[cardKey(l,t,lv,i)])n++});return n}
function weekXp(){var s=0,d=new Date(),i;for(i=0;i<7;i++){var v=S.days[dstr(d)];if(v)s+=v.xp;d.setDate(d.getDate()-1)}return s}
function speak(text,lang){
  var L=LANGS[lang];var tag=L?L.tts:"en-US";
  try{if(window.Android&&Android.speak){Android.speak(text,tag);return}}catch(e){}
  try{var u=new SpeechSynthesisUtterance(text);u.lang=tag;u.rate=.9;speechSynthesis.cancel();speechSynthesis.speak(u)}catch(e){toast("이 기기에서는 음성을 지원하지 않아요")}
}
function addXp(n){S.xp+=n;var k=dstr();S.days[k]=S.days[k]||{n:0,xp:0};S.days[k].xp+=n}

var INT=[0,1,3,7,14,30];
function addDays(n){var d=new Date();d.setDate(d.getDate()+n);return dstr(d)}
function getCard(k){var p=k.split("|");
  if(p[0]==="cu"){var c=S.custom.filter(function(x){return x.id===p[1]})[0];return c?{l:c.l,type:"w",text:c.a,roman:c.r||"",ko:c.k,ex:"",exko:"",key:k}:null}
  var L=LANGS[p[0]];if(!L||!L.cards[p[1]])return null;var g=L.cards[p[1]][+p[2]-1],r=g&&g[+p[3]];
  return r?{l:p[0],type:r[0],text:r[1],roman:r[2],ko:r[3],ex:r[4],exko:r[5],key:k}:null}
function dueKeys(){var t=dstr();return Object.keys(S.srs).filter(function(k){return S.srs[k].due<=t&&getCard(k)})}
function srsNew(k,days){if(!S.srs[k])S.srs[k]={b:days>0?1:0,due:addDays(days)}}
function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a}
/* speaking */
function norm(x){return String(x).toLowerCase().replace(/[^\p{L}\p{N}]/gu,"")}
function sim(a,b){a=norm(a);b=norm(b);if(!a||!b)return 0;var m=a.length,n=b.length,d=[],i,j;
  for(i=0;i<=m;i++){d[i]=[i]}for(j=1;j<=n;j++)d[0][j]=j;
  for(i=1;i<=m;i++)for(j=1;j<=n;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
  return 1-d[m][n]/Math.max(m,n)}
var spk={key:null,text:"",lang:"",res:null};
function startSpeak(key,text,lang){
  spk={key:key,text:text,lang:lang,res:"listen"};render(true);var tag=LANGS[lang].tts;
  try{if(window.Android&&Android.listen){Android.listen(tag);return}}catch(e){}
  var SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){window.onSpeech([]);toast("이 기기에서는 음성 인식을 지원하지 않아요");return}
  try{var r=new SR();r.lang=tag;r.maxAlternatives=5;
    r.onresult=function(e){var a=[],i;for(i=0;i<e.results[0].length;i++)a.push(e.results[0][i].transcript);window.onSpeech(a)};
    r.onerror=function(){window.onSpeech([])};r.start()}catch(e){window.onSpeech([])}}
window.onSpeech=function(arr){
  if(!spk.key)return;var best=0,heard="";
  arr.forEach(function(x){var v=sim(x,spk.text);if(v>=best){best=v;heard=x}});
  spk.res={heard:heard,score:Math.round(best*100),none:!arr.length};
  if(arr.length&&best>=0.8&&spk.key.indexOf("pr:")!==0&&!S.said[spk.key]){S.said[spk.key]=1;addXp(2);S.stat.say++;mark();save()}
  render(true)};
function speakPanel(key){
  if(spk.key!==key||!spk.res)return "";
  if(spk.res==="listen")return '<div class="ex">듣는 중... 마이크 화면에서 따라 말해 보세요.</div>';
  var r=spk.res;if(r.none)return '<div class="ex">음성을 인식하지 못했어요. 다시 시도해 주세요.</div>';
  var msg=r.score>=80?"발음이 아주 좋아요":(r.score>=50?"조금만 더 또렷하게 해 볼까요":"다시 한 번 들어 보고 따라 해 봐요");
  return '<div class="ex"><b>'+r.score+'점</b> · '+msg+'<div class="sub">인식된 말: '+esc(r.heard)+'</div></div>'}
function toggleDone(l,t,lv,i){
  var k=cardKey(l,t,lv,i),d=dstr();S.days[d]=S.days[d]||{n:0,xp:0};
  if(S.done[k]){delete S.done[k];S.days[d].n=Math.max(0,S.days[d].n-1);S.xp=Math.max(0,S.xp-XP_CARD);S.days[d].xp=Math.max(0,S.days[d].xp-XP_CARD)}
  else{S.done[k]=d;S.days[d].n++;addXp(XP_CARD);srsNew(k,1);
    if(lessonDone(l,t,lv)===lessonSize(l,t,lv))toast("레슨 완료. 잘했어요")}
  save();render(true)
}
function lvOf(ok,n){var r=ok/n;return r<=0.34?1:(r<=0.67?2:3)}
function recommend(){
  var out=[],langs=[S.lang].concat(Object.keys(LANGS).filter(function(k){return k!==S.lang})),li,lv0;
  for(li=0;li<langs.length&&out.length<2;li++){
    var l=langs[li];if(li>0&&!S.tests[l]&&!hasProgress(l))continue;
    lv0=S.lv[l]||1;
    for(var lv=lv0;lv<=3&&out.length<2;lv++)topicsOf(l).forEach(function(tp){if(out.length<2&&lessonDone(l,tp.id,lv)<lessonSize(l,tp.id,lv)&&!out.some(function(o){return o.l===l&&o.t===tp.id&&o.lv===lv}))out.push({l:l,t:tp.id,lv:lv})});
  }
  return out.slice(0,2)
}
function hasProgress(l){return Object.keys(S.done).some(function(k){return k.indexOf(l+"|")===0})}

/* ---------- icons ---------- */
var IC={
 home:'<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',
 book:'<path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2z"/><path d="M4 21V5"/>',
 test:'<path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 01-2 2H6a2 2 0 01-2-2V5a2 2 0 012-2h9"/>',
 chart:'<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',
 crew:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0113 0"/><path d="M16 4.5a3.5 3.5 0 010 7M18 14.5a6.5 6.5 0 013.5 5.5"/>',
 spk:'<path d="M11 5L6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 010 7M18.5 5.5a9 9 0 010 13"/>',
 trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
 star:'<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
 starf:'<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" fill="currentColor"/>',
 mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/>',
 chk:'<path d="M5 12.5l4.5 4.5L19 7.5"/>'
};
function ico(n,c){return '<svg viewBox="0 0 24 24" class="'+(c||"")+'">'+IC[n]+'</svg>'}

/* ---------- onboarding / auth ---------- */
function renderOnb(){
  var s=ui.step,h='<div class="onb"><div class="logo">M</div>';
  if(s===1){
    h+='<h1>Morrow에 오신 걸 환영해요</h1><p class="sub">내일 더 나아지는 언어 학습. 먼저 닉네임을 정해 주세요.</p>'+
    '<label>닉네임</label><input id="nick" maxlength="12" placeholder="예: 민지" value="'+esc(ui.tmp.nick||"")+'">'+
    '<div class="err">'+esc(ui.err)+'</div><button class="btn" id="n1">다음</button>';
  }else if(s===2){
    h+='<h1>주 학습 언어</h1><p class="sub">나중에 언제든 바꾸거나 다른 언어도 함께 배울 수 있어요.</p><div class="grid" style="margin:14px 0">';
    langList().forEach(function(L){h+='<button class="lg'+((ui.tmp.lang||"en")===L.code?" on":"")+'" data-l="'+L.code+'"><b>'+esc(L.native)+'</b><span class="sub">'+esc(L.name)+'</span></button>'});
    h+='</div><button class="btn" id="n2">다음</button>';
  }else if(s===3){
    var mode=ui.tmp.mode||"signup";
    h+='<h1>'+(mode==="signup"?"계정 만들기":"로그인")+'</h1><p class="sub">학습 기록을 계정에 저장해요. 건너뛰고 게스트로 시작할 수도 있어요.</p>'+
    '<label>이메일</label><input id="em" type="email" autocomplete="email" placeholder="name@example.com">'+
    '<label>비밀번호 (6자 이상)</label><input id="pw" type="password" autocomplete="current-password">'+
    '<div class="err">'+esc(ui.err)+'</div><button class="btn" id="n3">다음</button>'+
    '<button class="btn ghost" id="sw" style="margin-top:10px">'+(mode==="signup"?"이미 계정이 있어요":"새 계정 만들기")+'</button>'+
    '<button class="btn ghost" id="gst" style="margin-top:10px;background:none">게스트로 시작</button>';
  }else{
    var tl=LANGS[ui.tmp.lang||"en"]||LANGS.en;
    h+='<h1>레벨 테스트</h1><p class="sub">마지막 단계예요. '+esc(tl.name)+' 문제 '+tl.test.length+'개로 지금 실력을 확인하고 딱 맞는 레벨을 추천해 드려요.</p>'+
    '<div class="card" style="margin-top:14px"><h3>레벨 테스트는 한 번만</h3><div class="sub" style="margin-top:6px">3분이면 끝나요. 보기 순서는 매번 달라져요. 나중에는 학습 탭의 레슨과 퀴즈·게임 탭의 실력 확인 테스트를 쓰면 돼요.</div></div>'+
    '<button class="btn" id="n4">테스트 시작</button>'+
    '<button class="btn ghost" id="n4s" style="margin-top:10px">건너뛰고 시작하기</button>';
  }
  $app.innerHTML=h+'</div>';
  var q=function(i){return document.getElementById(i)};
  if(s===1)q("n1").onclick=function(){var v=q("nick").value.trim();if(!v){ui.err="닉네임을 입력해 주세요";return renderOnb()}ui.tmp.nick=v;ui.err="";ui.step=2;renderOnb()};
  if(s===2){[].forEach.call($app.querySelectorAll(".lg"),function(b){b.onclick=function(){ui.tmp.lang=b.getAttribute("data-l");renderOnb()}});q("n2").onclick=function(){ui.tmp.lang=ui.tmp.lang||"en";ui.step=3;renderOnb()}}
  if(s===3){
    q("sw").onclick=function(){ui.tmp.mode=(ui.tmp.mode==="login"?"signup":"login");ui.err="";renderOnb()};
    q("gst").onclick=function(){ui.tmp.email="";finishOnb("");if(!S.lvlDone){ui.tab="test";ui.test=startLevelTest(S.lang)}render()};
    q("n3").onclick=function(){
      var em=q("em").value.trim().toLowerCase(),pw=q("pw").value;
      if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)){ui.err="이메일 형식을 확인해 주세요";return renderOnb()}
      if(pw.length<6){ui.err="비밀번호는 6자 이상이어야 해요";return renderOnb()}
      var acc=ls("morrow_accts")||{};
      if((ui.tmp.mode||"signup")==="signup"){
        if(acc[em]){ui.err="이미 가입된 이메일이에요";return renderOnb()}
        acc[em]=hash(em+pw);ls("morrow_accts",acc);
      }else{
        if(!acc[em]||acc[em]!==hash(em+pw)){ui.err="이메일 또는 비밀번호가 맞지 않아요";return renderOnb()}
      }
      ui.tmp.email=em;ui.err="";ui.step=4;renderOnb();
    };
  }
  if(s===4){
    var go=function(withTest){finishOnb(ui.tmp.email||"");if(withTest&&!S.lvlDone){ui.tab="test";ui.test=startLevelTest(S.lang)}render()};
    q("n4").onclick=function(){go(true)};
    q("n4s").onclick=function(){go(false)};
  }
}
function finishOnb(em){
  var guest=ls("morrow_d_guest");
  sess={email:em,onboarded:true};
  var ex=em?ls("morrow_d_"+em):null;
  if(ex){S=fix(ex)}else{
    S=fix(blank());
    if(em&&guest&&guest.xp>0){S.xp=guest.xp;S.done=guest.done;S.days=guest.days;S.lv=guest.lv;S.tests=guest.tests;S.lvlDone=!!guest.lvlDone}
  }
  S.nick=ui.tmp.nick||S.nick||"학습자";if(ui.tmp.lang)S.lang=ui.tmp.lang;
  if(!S.lvlDone&&Object.keys(S.tests||{}).length>0)S.lvlDone=true;
  applyTheme();save();ui.tab="home";ui.learnLang=null;ui.sub="lesson";ui.topic="greet";
}

/* ---------- screens ---------- */
function weekActiveDays(){var n=0,now=new Date(),dow=(now.getDay()+6)%7,mon=new Date(now);mon.setDate(now.getDate()-dow);for(var i=0;i<7;i++){var d=new Date(mon);d.setDate(mon.getDate()+i);if(d>now)break;if(active(dstr(d)))n++}return n}
function tabHome(){
  var td=today(),pct=Math.min(100,Math.round(td.n/GOAL*100)),st=streak(),now=new Date(),dow=(now.getDay()+6)%7,h='';
  var mon=new Date(now);mon.setDate(now.getDate()-dow);
  h+='<p class="sub">'+(now.getMonth()+1)+'월 '+now.getDate()+'일 '+DAYS[dow]+'요일</p><h1>안녕하세요, '+esc(S.nick)+'님</h1>';
  h+='<div class="hero" style="margin-top:14px"><div class="row sp"><div><div style="opacity:.9;font-size:13px">연속 학습일</div><div class="big">'+st+'<span style="font-size:18px"> 일</span></div></div>'+
     '<div style="text-align:right"><div style="opacity:.9;font-size:13px">오늘 완료율</div><div class="big">'+pct+'<span style="font-size:18px">%</span></div></div></div>'+
     '<div class="bar" style="margin-top:14px"><i style="width:'+pct+'%"></i></div><div style="font-size:12px;margin-top:6px;opacity:.9">오늘 목표 '+GOAL+'카드 중 '+td.n+'개 완료</div></div>';
  h+='<div class="card"><h3 style="margin-bottom:6px">이번 주 출석</h3><div class="week">';
  for(var i=0;i<7;i++){var d=new Date(mon);d.setDate(mon.getDate()+i);var on=active(dstr(d));
    h+='<div class="day">'+DAYS[i]+'<div class="dot'+(on?" on":"")+(i===dow?" today":"")+'">'+(on?ico("chk","")+"":"")+'</div></div>'}
  h+='</div></div>';
  var dueN=dueKeys().length;
  if(dueN)h+='<button class="card row" style="width:100%;text-align:left;color:inherit" id="gr"><div class="av">R</div><div class="grow"><h3>복습할 카드 '+dueN+'개</h3><div class="sub">잊기 전에 다시 확인해요</div></div><span class="tag">복습</span></button>';
  h+='<h2>추천 레슨</h2>';
  var rec=recommend();
  if(!rec.length)h+='<div class="card sub">모든 레슨을 마쳤어요. 다른 언어에도 도전해 보세요.</div>';
  rec.forEach(function(r,i){var L=LANGS[r.l],tp=TOPICS.filter(function(t){return t.id===r.t})[0];
    h+='<button class="card row" style="width:100%;text-align:left;color:inherit" data-rec="'+i+'"><div class="av">'+esc(L.flag)+'</div><div class="grow"><h3>'+esc(L.name)+' · '+esc(tp.name)+'</h3><div class="sub">'+LVN[r.lv]+' · '+lessonDone(r.l,r.t,r.lv)+'/'+lessonSize(r.l,r.t,r.lv)+' 완료</div></div><span class="tag">시작</span></button>'});
  if(!S.lvlDone)h+='<button class="card row" style="width:100%;text-align:left;color:inherit" id="gt"><div class="av">?</div><div class="grow"><h3>내 레벨이 궁금하다면</h3><div class="sub">'+esc(LANGS[S.lang].name)+' 레벨 테스트 · 처음 한 번만</div></div><span class="tag">테스트</span></button>';
  h+=progressBlock();
  return {html:h,bind:function(){
    [].forEach.call($app.querySelectorAll("[data-rec]"),function(b){b.onclick=function(){var r=rec[+b.getAttribute("data-rec")];ui.learnLang=r.l;ui.topic=r.t;ui.lvl=r.lv;ui.sub="lesson";ui.tab="learn";render()}});
    var g=document.getElementById("gt");if(g)g.onclick=function(){ui.test=null;ui.tab="test";render()};var gr=document.getElementById("gr");if(gr)gr.onclick=function(){ui.tab="learn";ui.sub="review";ui.rv=null;render()}}}
}
function tabLessons(){
  var l=ui.learnLang||S.lang,L=LANGS[l];if(!topicsOf(l).some(function(t){return t.id===ui.topic}))ui.topic="greet";var h='<div class="chips" style="margin-top:10px">';
  langList().forEach(function(x){h+='<button class="chip'+(x.code===l?" on":"")+'" data-l="'+x.code+'">'+esc(x.name)+(x.code===S.lang?" ★":"")+'</button>'});
  h+='</div><div class="chips">';
  topicsOf(l).forEach(function(t){h+='<button class="chip'+(t.id===ui.topic?" on":"")+'" data-t="'+t.id+'">'+esc(t.name)+'</button>'});
  h+='</div><div class="chips">';
  [1,2,3].forEach(function(v){h+='<button class="chip'+(v===ui.lvl?" on":"")+'" data-v="'+v+'">'+LVN[v]+' ('+lessonDone(l,ui.topic,v)+'/'+lessonSize(l,ui.topic,v)+')</button>'});
  h+='</div>';
  var cards=L.cards[ui.topic][ui.lvl-1];
  var dn=lessonDone(l,ui.topic,ui.lvl);
  h+='<div class="bar" style="margin-bottom:14px"><i style="width:'+Math.round(dn/cards.length*100)+'%"></i></div>';
  h+='<button class="btn" id="lp" style="margin-bottom:14px">이 레슨 연습하기 · 듀오링고식 '+Math.min(16,cards.length*2+cards.filter(function(c){return c[0]==="c"||LATIN[l]}).length)+'문제</button>';
  if(cards.filter(function(c){return c[0]==="c"}).length>=2)h+='<button class="btn ghost" id="lr" style="margin-bottom:14px">역할극 · 상대와 대화하며 말하기</button>';
  cards.forEach(function(c,i){var k=cardKey(l,ui.topic,ui.lvl,i),dn2=!!S.done[k];
    h+='<div class="card"><div class="row sp"><span class="tag">'+(c[0]==="w"?"단어":"회화")+'</span>'+
    '<div class="row"><button class="ic" data-fv="'+i+'" aria-label="단어장">'+ico(S.fav[k]?"starf":"star")+'</button><button class="ic" data-mic="'+i+'" aria-label="말하기">'+ico("mic")+'</button><button class="ic" data-sp="'+i+'" aria-label="발음 듣기">'+ico("spk")+'</button><button class="ic'+(dn2?" done":"")+'" data-dn="'+i+'" aria-label="학습 완료">'+ico("chk")+'</button></div></div>'+
    '<p class="word" style="margin-top:10px;font-size:'+(c[0]==="c"?"21px":"28px")+'">'+esc(c[1])+'</p>'+(c[2]?'<div class="roman">'+esc(c[2])+'</div>':"")+
    '<div class="ko">'+esc(c[3])+'</div><div class="ex row sp"><div><div>'+esc(c[4])+'</div><div class="sub">'+esc(c[5])+'</div></div><button class="ic" data-se="'+i+'" aria-label="예문 듣기">'+ico("spk")+'</button></div>'+speakPanel(k)+'</div>'});
  return {html:h,bind:function(){
    var q=function(a,f){[].forEach.call($app.querySelectorAll("["+a+"]"),function(b){b.onclick=function(){f(b.getAttribute(a))}})};
    q("data-l",function(v){ui.learnLang=v;render(true)});q("data-t",function(v){ui.topic=v;render(true)});q("data-v",function(v){ui.lvl=+v;render(true)});
    document.getElementById("lp").onclick=function(){var ks=cards.map(function(_,i){return cardKey(l,ui.topic,ui.lvl,i)});startPractice(l,ks,"레슨 연습",true);render(true)};
    var lr=document.getElementById("lr");if(lr)lr.onclick=function(){var ks=cards.map(function(_,i){return cardKey(l,ui.topic,ui.lvl,i)});startRole(l,ks,"역할극");render(true)};
    q("data-sp",function(i){speak(cards[+i][1],l)});q("data-mic",function(i){startSpeak(cardKey(l,ui.topic,ui.lvl,+i),cards[+i][1],l)});q("data-fv",function(i){var k=cardKey(l,ui.topic,ui.lvl,+i);if(S.fav[k]){delete S.fav[k];toast("단어장에서 뺐어요")}else{S.fav[k]=1;srsNew(k,0);toast("단어장에 담았어요")}save();render(true)});q("data-se",function(i){speak(cards[+i][4],l)});
    q("data-dn",function(i){toggleDone(l,ui.topic,ui.lvl,+i)})}}
}
function startLevelTest(l){
  var L=LANGS[l];if(!L||!L.test||!L.test.length)return null;
  var qs=L.test.map(function(it){
    var pairs=it.o.map(function(o,i){return {t:o,ok:i===+it.a}});
    pairs=shuffle(pairs);
    var a=0,j;
    for(j=0;j<pairs.length;j++){if(pairs[j].ok){a=j;break}}
    return {q:it.q,o:pairs.map(function(p){return p.t}),a:a,lv:it.lv};
  });
  return {l:l,i:0,ok:0,ans:null,qs:qs};
}
function tabTest(){
  var t=ui.test,h='',L;
  if(!t){
    L=LANGS[S.lang];
    h+='<h1>레벨 테스트</h1>';
    if(S.lvlDone){
      h+='<p class="sub">레벨 테스트는 처음 한 번만 볼 수 있어요. 지금 실력은 퀴즈·게임 탭에서 확인할 수 있어요.</p>'+
        '<div class="hero" style="margin-top:14px;text-align:center"><div style="opacity:.9;font-size:13px">'+esc(L.name)+' 추천 레벨</div><div class="big">'+LVN[S.lv[S.lang]||1]+'</div><div style="margin-top:6px;font-size:13px;opacity:.9">'+L.test.length+'문제 중 '+(S.tests[S.lang]==null?"-":S.tests[S.lang])+'개 정답</div></div>'+
        '<button class="btn" id="ltx">실력 확인 테스트 하러 가기</button>';
      return {html:h,bind:function(){var b=document.getElementById("ltx");if(b)b.onclick=function(){ui.test=null;ui.tab="play";render()}}};
    }
    h+='<p class="sub">'+esc(L.name)+' 문제 '+L.test.length+'개, 3분이면 끝나요. 결과에 맞춰 내 레벨의 레슨을 추천해 드려요. 레벨 테스트는 처음 한 번만 볼 수 있어요.</p>'+
      '<div class="card" style="margin-top:14px"><h3>이렇게 진행해요</h3><div class="sub" style="margin-top:6px">보기 순서는 매번 달라져요. 정답을 고르면 바로 다음 문제로 넘어가요.</div></div>'+
      '<button class="btn" id="lts">테스트 시작</button><button class="btn ghost" id="ltsk" style="margin-top:10px">나중에 하기</button>';
    return {html:h,bind:function(){
      document.getElementById("lts").onclick=function(){var o=startLevelTest(S.lang);if(!o)return toast("테스트 문제를 불러오지 못했어요");ui.test=o;render(true)};
      document.getElementById("ltsk").onclick=function(){ui.tab="home";render()}}};
  }
  L=LANGS[t.l];var total=t.qs.length;
  if(t.i>=total){
    var lv=lvOf(t.ok,total);
    h+='<div class="hero" style="text-align:center"><div style="opacity:.9">'+esc(L.name)+' 테스트 결과</div><div class="big">'+t.ok+' / '+total+'</div><div style="margin-top:6px;font-size:18px;font-weight:700">추천 레벨: '+LVN[lv]+'</div></div>'+
      '<button class="btn" id="go">'+LVN[lv]+' 레슨 시작하기</button><button class="btn ghost" id="again" style="margin-top:10px">실력 확인 테스트 하러 가기</button>';
    return {html:h,bind:function(){
      document.getElementById("go").onclick=function(){ui.learnLang=t.l;ui.lvl=lv;ui.topic="greet";ui.sub="lesson";ui.test=null;ui.tab="learn";render()};
      document.getElementById("again").onclick=function(){ui.test=null;ui.tab="play";render()}}};
  }
  var q=t.qs[t.i];
  h+='<div class="row sp"><span class="tag">'+esc(L.name)+'</span><span class="sub">'+(t.i+1)+' / '+total+'</span></div><div class="bar" style="margin:10px 0 18px"><i style="width:'+(t.i/total*100)+'%"></i></div>'+
     '<h2 style="margin-top:0;font-size:20px;line-height:1.4">'+esc(q.q)+'</h2><div style="margin-top:16px">';
  q.o.forEach(function(o,i){var cls="opt";if(t.ans!==null){if(i===q.a)cls+=" ok";else if(i===t.ans)cls+=" no"}h+='<button class="'+cls+'" data-o="'+i+'">'+esc(o)+'</button>'});
  h+='</div>';
  return {html:h,bind:function(){[].forEach.call($app.querySelectorAll("[data-o]"),function(b){b.onclick=function(){
    if(t.ans!==null)return;var i=+b.getAttribute("data-o");t.ans=i;if(i===q.a)t.ok++;render(true);
    setTimeout(function(){if(ui.test!==t)return;t.i++;t.ans=null;
      if(t.i>=total){var lv2=lvOf(t.ok,total);S.lv[t.l]=lv2;if(!S.tests[t.l]){addXp(30)}S.tests[t.l]=t.ok;S.lvlDone=true;mark();save()}
      render(true)},900)}})}};
}
var MS=[
 {n:"첫 카드 완료",f:function(){return totalDone()>=1}},{n:"카드 10개",f:function(){return totalDone()>=10}},{n:"카드 50개",f:function(){return totalDone()>=50}},{n:"카드 100개",f:function(){return totalDone()>=100}},
 {n:"3일 연속 학습",f:function(){return bestStreak()>=3}},{n:"7일 연속 학습",f:function(){return bestStreak()>=7}},
 {n:"레벨 테스트 완료",f:function(){return Object.keys(S.tests).length>=1}},{n:"2개 언어 도전",f:function(){return langList().filter(function(L){return hasProgress(L.code)}).length>=2}},{n:"첫 복습 완료",f:function(){return S.stat.rev>=1}},{n:"퀴즈 5회",f:function(){return S.stat.quiz>=5}},{n:"게임 3회",f:function(){return S.stat.game>=3}},{n:"말하기 10회 성공",f:function(){return S.stat.say>=10}},{n:"내 단어장 5개",f:function(){return vocabItems().length>=5}},
 {n:"XP 500 달성",f:function(){return S.xp>=500}}];
function progressBlock(){
  var h='<h2>내 기록</h2>';
  var wa=weekActiveDays(),elapsed=(new Date().getDay()+6)%7+1;
  h+='<div class="card" style="margin-top:0"><div class="row sp stat"><div><b>'+level()+'</b><span class="sub">레벨</span></div><div><b>'+S.xp+'</b><span class="sub">XP</span></div><div><b>'+totalDone()+'</b><span class="sub">학습 카드</span></div><div><b>'+bestStreak()+'</b><span class="sub">최장 연속</span></div></div>'+
     '<div class="bar" style="margin-top:14px"><i style="width:'+(S.xp%100)+'%"></i></div><div class="sub" style="margin-top:6px">다음 레벨까지 '+(100-S.xp%100)+' XP</div>'+
     '<div class="bar" style="margin-top:12px"><i style="width:'+Math.round(wa/elapsed*100)+'%"></i></div><div class="sub" style="margin-top:6px">이번 주 달성률 '+wa+'/'+elapsed+'일 · 오늘까지 기록 기준</div></div>';
  h+='<h2>최근 14일 학습량</h2><div class="card"><div class="chart">';
  var mx=1,arr=[],d=new Date(),i;for(i=13;i>=0;i--){var x=new Date();x.setDate(d.getDate()-i);var n=(S.days[dstr(x)]||{n:0}).n;arr.push(n);if(n>mx)mx=n}
  arr.forEach(function(n){h+='<div class="'+(n?"on":"")+'" style="height:'+Math.max(5,n/mx*100)+'%"></div>'});
  h+='</div><div class="sub" style="margin-top:8px">막대 높이는 그날 외운 카드 수예요.</div></div>';
  h+='<h2>언어별 진행</h2><div class="card">';
  langList().forEach(function(L){var c=0;Object.keys(S.done).forEach(function(k){if(k.indexOf(L.code+"|")===0)c++});var tot=langTotal(L.code);
    h+='<div style="margin-bottom:12px"><div class="row sp"><b>'+esc(L.name)+'</b><span class="sub">'+(S.lv[L.code]?LVN[S.lv[L.code]]+" · ":"")+c+'/'+tot+'</span></div><div class="bar" style="margin-top:6px"><i style="width:'+Math.round(c/tot*100)+'%"></i></div></div>'});
  h+='</div><h2>마일스톤</h2><div class="card">';
  MS.forEach(function(m,i){var on=m.f();h+='<div class="ms'+(on?" on":"")+'"><div class="b">'+(on?ico("chk"):(i+1))+'</div><div class="grow"><b>'+m.n+'</b></div><span class="sub">'+(on?"달성":"진행 중")+'</span></div>'});
  return h+'</div>';
}
function copyText(t){
  try{var a=document.createElement("textarea");a.value=t;document.body.appendChild(a);a.focus();a.select();var ok=document.execCommand("copy");document.body.removeChild(a);return ok}catch(e){return false}
}
function tabCrew(){
  var wx=weekXp(),st=streak(),bs=bestStreak(),td=today(),h='';
  h+='<h1>크루</h1><p class="sub">친구와 이번 주 기록을 겨루는 곳이에요.</p>';
  h+='<div class="hero" style="margin-top:14px"><div style="opacity:.9;font-size:13px">이번 주 내 XP</div><div class="big">'+wx+'<span style="font-size:18px"> XP</span></div>'+
     '<div style="font-size:12px;margin-top:6px;opacity:.9">연속 '+st+'일 · 최장 '+bs+'일 · 오늘 카드 '+td.n+'개</div>'+
     '<div class="bar" style="margin-top:14px"><i style="width:'+Math.min(100,Math.round(td.n/GOAL*100))+'%"></i></div><div style="font-size:12px;margin-top:6px;opacity:.9">오늘 목표 '+GOAL+'카드 중 '+td.n+'개</div></div>';
  h+='<h2>이번 주 순위</h2><div class="card"><div class="rk me"><div class="n">1</div><div class="av">'+esc((S.nick||"나").charAt(0))+'</div><div class="grow"><b>'+esc(S.nick||"나")+' (나)</b><div class="sub">이번 주 '+wx+' XP · 연속 '+st+'일</div></div><b>'+wx+' XP</b></div>'+
     '<div class="sub" style="margin-top:14px;text-align:center;line-height:1.6">아직 크루원이 없어요.<br>친구가 앱을 깔고 같은 크루로 들어오면 여기서 함께 순위를 볼 수 있어요.</div></div>';
  h+='<button class="btn ghost" id="iv2" style="margin-bottom:14px">친구에게 앱 링크 보내기</button>';
  h+='<h2>설정</h2><div class="card"><label>닉네임</label><input id="sn" maxlength="12" value="'+esc(S.nick)+'"><label>주 학습 언어</label><select id="sl">';
  langList().forEach(function(L){h+='<option value="'+L.code+'"'+(L.code===S.lang?" selected":"")+'>'+esc(L.name)+' ('+esc(L.native)+')</option>'});
  h+='</select><label style="display:block;margin-top:8px">테마</label><div class="sw" style="margin-top:6px"><div data-th="mint" style="background:linear-gradient(135deg,#2DD4BF,#38BDF8)" class="'+(S.theme==="mint"?"on":"")+'"></div><div data-th="blue" style="background:linear-gradient(135deg,#38A3F8,#22D3EE)" class="'+(S.theme==="blue"?"on":"")+'"></div><div data-th="dark" style="background:#162A30" class="'+(S.theme==="dark"?"on":"")+'"></div></div>'+
     '<button class="btn" id="sv" style="margin-top:14px">저장</button></div>';
  var rm=S.rem||{on:false,h:20,m:0},hh=("0"+rm.h).slice(-2),mm=("0"+rm.m).slice(-2);
  h+='<div class="card"><h3>학습 알림</h3><p class="sub">매일 정해진 시간에 학습을 알려 드려요.</p><div class="row sp"><b>알림 받기</b><input type="checkbox" id="rmo" style="width:24px;height:24px;margin:0"'+(rm.on?" checked":"")+'></div><label style="display:block;margin-top:8px">시간</label><input type="time" id="rmt" value="'+hh+':'+mm+'"><button class="btn" id="rmv">알림 설정 저장</button></div>';
  h+='<div class="card"><h3>계정 · 동기화</h3><p class="sub">'+(sess.email?esc(sess.email)+" 로 로그인됨":"게스트 모드")+'<br>저장 위치: 이 기기 (클라우드 서버 미연결)</p>'+
     '<button class="btn ghost" id="bk">백업 코드 만들기</button><textarea id="bt" rows="3" placeholder="백업 코드를 붙여 넣고 복원할 수 있어요"></textarea><button class="btn ghost" id="rs">백업 코드로 복원</button>'+
     '<button class="btn ghost" id="lo" style="margin-top:10px">'+(sess.email?"로그아웃":"계정으로 로그인 / 가입")+'</button></div>';
  h+='<div class="card"><h3>기록 초기화</h3><p class="sub">학습 기록과 레벨이 모두 삭제돼요.</p><button class="btn danger" id="rz">기록 초기화</button></div><p class="sub" style="text-align:center">Morrow 2.4</p>';
  return {html:h,bind:function(){
    var q=function(i){return document.getElementById(i)};
    [].forEach.call($app.querySelectorAll("[data-th]"),function(b){b.onclick=function(){S.theme=b.getAttribute("data-th");applyTheme();save();render(true)}});
    q("iv2").onclick=function(){var txt="Morrow에서 영어·중국어 같이 공부하자! 안드로이드 설치 링크: https://github.com/leesum0119/morrow/raw/main/public/Morrow.apk";if(copyText(txt)){toast("초대 문구를 복사했어요")}else{toast("복사하지 못했어요. 링크를 직접 알려 주세요")}};
    q("sv").onclick=function(){var n=q("sn").value.trim();if(!n)return toast("닉네임을 입력해 주세요");S.nick=n;S.lang=q("sl").value;save();toast("저장했어요");render(true)};
    q("rmv").onclick=function(){var v=(q("rmt").value||"20:00").split(":"),on=q("rmo").checked;S.rem={on:on,h:+v[0],m:+v[1]};save();
      try{if(window.Android&&Android.setReminder){Android.setReminder(on,+v[0],+v[1]);toast(on?"매일 "+q("rmt").value+"에 알려 드릴게요":"알림을 껐어요");return}}catch(e){}
      toast("알림은 안드로이드 앱에서만 동작해요")};
    q("bk").onclick=function(){var code=btoa(unescape(encodeURIComponent(JSON.stringify(S))));q("bt").value=code;try{q("bt").select();document.execCommand("copy");toast("백업 코드를 복사했어요")}catch(e){}};
    q("rs").onclick=function(){try{var o=JSON.parse(decodeURIComponent(escape(atob(q("bt").value.trim()))));if(!o||typeof o.xp!=="number")throw 0;S=fix(o);if(!S.lvlDone&&Object.keys(S.tests||{}).length>0)S.lvlDone=true;save();applyTheme();toast("복원했어요");render(true)}catch(e){toast("백업 코드가 올바르지 않아요")}};
    q("lo").onclick=function(){save();sess={email:"",onboarded:false};ls("morrow_sess",sess);ui.step=1;ui.tmp={};ui.err="";S=fix(ls(dkey())||blank());render()};
    q("rz").onclick=function(){if(confirm("정말 모든 학습 기록을 초기화할까요?")){var n=S.nick,l=S.lang,t=S.theme;S=blank();S.nick=n;S.lang=l;S.theme=t;save();toast("초기화했어요");render(true)}}}}
}


/* ---------- learn hub: review / vocab / play ---------- */
function stopGames(){ui.pr=null;if(ui.ta&&ui.ta.iv)clearInterval(ui.ta.iv);ui.ta=null;ui.qz=null;ui.mg=null}
function tabLearn(){
  var due=dueKeys().length,subs=[["lesson","레슨"],["review","복습"+(due?" "+due:"")]];
  var h='<h1>학습</h1><div class="seg">';subs.forEach(function(x){h+='<button data-sub="'+x[0]+'" class="'+(ui.sub===x[0]?"on":"")+'">'+x[1]+'</button>'});h+='</div>';
  var v=ui.pr?viewPractice():ui.sub==="review"?viewReview():tabLessons();
  return {html:h+v.html,bind:function(){
    [].forEach.call($app.querySelectorAll("[data-sub]"),function(b){b.onclick=function(){var x=b.getAttribute("data-sub");if(x!==ui.sub||ui.pr){stopGames();ui.rv=null;ui.pr=null;ui.sub=x}render()}});
    v.bind()}}
}
function viewReview(){
  var rv=ui.rv,h="";
  if(!rv){
    var due=dueKeys(),tot=Object.keys(S.srs).filter(function(k){return getCard(k)}).length;
    h+='<div class="hero"><div style="opacity:.9;font-size:13px">오늘 복습할 카드</div><div class="big">'+due.length+'<span style="font-size:18px"> 개</span></div><div style="font-size:12px;margin-top:6px;opacity:.9">전체 복습 대상 '+tot+'개 · 완료한 레슨 카드는 자동으로 추가돼요</div></div>';
    if(due.length)h+='<button class="btn" id="rs0">복습 시작</button>';
    else h+='<div class="card sub">지금 복습할 카드가 없어요. 레슨에서 카드를 완료하거나 퀴즈에서 틀리면 여기에 쌓여요.</div>';
    return {html:h,bind:function(){var b=document.getElementById("rs0");if(b)b.onclick=function(){ui.rv={q:shuffle(due).slice(0,20),i:0,show:false,ok:0,again:{}};render(true)}}}
  }
  if(rv.i>=rv.q.length){
    return {html:'<div class="hero" style="text-align:center"><div style="opacity:.9">복습 완료</div><div class="big">'+rv.ok+' / '+rv.q.length+'</div><div style="margin-top:6px">알고 있던 카드</div></div><button class="btn" id="rd">확인</button>',bind:function(){document.getElementById("rd").onclick=function(){ui.rv=null;render(true)}}}
  }
  var k=rv.q[rv.i],c=getCard(k);
  h+='<div class="row sp"><span class="tag">'+esc(LANGS[c.l].name)+'</span><span class="sub">'+(rv.i+1)+' / '+rv.q.length+'</span></div><div class="bar" style="margin:10px 0 14px"><i style="width:'+(rv.i/rv.q.length*100)+'%"></i></div>';
  h+='<div class="card flip"><div class="sub" style="margin-bottom:8px">이 뜻을 외국어로 말해 보세요</div><div style="font-size:22px;font-weight:800">'+esc(c.ko)+'</div>';
  if(rv.show){h+='<div class="word" style="margin-top:18px;font-size:'+(c.type==="c"?"21px":"28px")+'">'+esc(c.text)+'</div>'+(c.roman?'<div class="roman">'+esc(c.roman)+'</div>':"")+(c.ex?'<div class="ex" style="text-align:left;width:100%">'+esc(c.ex)+'<div class="sub">'+esc(c.exko)+'</div></div>':"")+'<button class="ic" id="rsp" style="margin-top:12px" aria-label="발음 듣기">'+ico("spk")+'</button>'}
  h+='</div>';
  if(!rv.show)h+='<button class="btn" id="sh">정답 보기</button>';
  else h+='<div class="g3"><button class="btn danger" data-g="0">몰라요</button><button class="btn ghost" data-g="1">헷갈려요</button><button class="btn" data-g="2">알아요</button></div>';
  return {html:h,bind:function(){
    var sh=document.getElementById("sh");if(sh)sh.onclick=function(){rv.show=true;render(true);speak(c.text,c.l)};
    var sp=document.getElementById("rsp");if(sp)sp.onclick=function(){speak(c.text,c.l)};
    [].forEach.call($app.querySelectorAll("[data-g]"),function(b){b.onclick=function(){
      var g=+b.getAttribute("data-g"),e=S.srs[k];
      if(g===2){e.b=Math.min(5,e.b+1);e.due=addDays(INT[e.b]);rv.ok++;addXp(5)}
      else if(g===1){e.due=addDays(1)}
      else{e.b=0;e.due=dstr();if(!rv.again[k]){rv.again[k]=1;rv.q.push(k)}}
      S.stat.rev++;mark();save();rv.i++;rv.show=false;render(true)}})}}
}
function vocabItems(){
  var out=[];Object.keys(S.fav).forEach(function(k){var c=getCard(k);if(c)out.push(c)});
  S.custom.forEach(function(x){var c=getCard("cu|"+x.id);if(c)out.push(c)});
  return out}
function viewVocab(){
  var f=ui.vl||"all",items=vocabItems().filter(function(c){return f==="all"||c.l===f});
  var h='<div class="card"><h3>내 단어 추가</h3><label>언어</label><select id="vl2">';
  langList().forEach(function(L){h+='<option value="'+L.code+'"'+(L.code===(ui.vadd||S.lang)?" selected":"")+'>'+esc(L.name)+'</option>'});
  h+='</select><input id="va" placeholder="단어 또는 문장"><input id="vr" placeholder="발음 표기 (선택)"><input id="vk" placeholder="뜻"><button class="btn" id="vadd">추가</button></div>';
  h+='<div class="chips"><button class="chip'+(f==="all"?" on":"")+'" data-vf="all">전체</button>';
  langList().forEach(function(L){h+='<button class="chip'+(f===L.code?" on":"")+'" data-vf="'+L.code+'">'+esc(L.name)+'</button>'});
  h+='</div>';
  if(!items.length)h+='<div class="card sub">아직 단어가 없어요. 레슨 카드의 별 버튼으로 담거나 위에서 직접 추가해 보세요.</div>';
  items.forEach(function(c,i){
    h+='<div class="card"><div class="row sp"><span class="tag">'+esc(LANGS[c.l].name)+(c.key.indexOf("cu|")===0?" · 내 단어":"")+'</span><div class="row"><button class="ic" data-mic="'+i+'" aria-label="말하기">'+ico("mic")+'</button><button class="ic" data-sp="'+i+'" aria-label="발음 듣기">'+ico("spk")+'</button><button class="ic" data-rm="'+i+'" aria-label="삭제">'+ico("trash")+'</button></div></div>'+
      '<p class="word" style="margin-top:8px;font-size:'+(c.type==="c"?"20px":"26px")+'">'+esc(c.text)+'</p>'+(c.roman?'<div class="roman">'+esc(c.roman)+'</div>':"")+'<div class="ko">'+esc(c.ko)+'</div>'+speakPanel(c.key)+'</div>'});
  return {html:h,bind:function(){
    var q=function(a,fn){[].forEach.call($app.querySelectorAll("["+a+"]"),function(b){b.onclick=function(){fn(b.getAttribute(a))}})};
    q("data-vf",function(v){ui.vl=v;render(true)});
    q("data-sp",function(i){speak(items[+i].text,items[+i].l)});
    q("data-mic",function(i){startSpeak(items[+i].key,items[+i].text,items[+i].l)});
    q("data-rm",function(i){var c=items[+i];if(c.key.indexOf("cu|")===0){var id=c.key.split("|")[1];S.custom=S.custom.filter(function(x){return x.id!==id});delete S.srs[c.key]}else delete S.fav[c.key];save();render(true)});
    document.getElementById("vadd").onclick=function(){
      var a=document.getElementById("va").value.trim(),k=document.getElementById("vk").value.trim(),r=document.getElementById("vr").value.trim(),l=document.getElementById("vl2").value;
      if(!a||!k)return toast("단어와 뜻을 입력해 주세요");
      var id=Date.now().toString(36);S.custom.push({id:id,l:l,a:a,r:r,k:k});srsNew("cu|"+id,0);ui.vadd=l;save();toast("추가했어요");render(true)}}}
}

function poolCards(l,wordsOnly){
  var all=[];topicsOf(l).forEach(function(t){LANGS[l].cards[t.id].forEach(function(g,lv){g.forEach(function(r,i){all.push(cardKey(l,t.id,lv+1,i))})})});
  var learned=all.filter(function(k){return S.done[k]});
  var base=learned.length>=8?learned:all;
  var cs=base.map(getCard).filter(Boolean);
  if(wordsOnly){var w=cs.filter(function(c){return c.type==="w"});if(w.length>=6)cs=w;else cs=all.map(getCard).filter(function(c){return c&&c.type==="w"})}
  return cs}
function mkQ(c,pool,mode){
  var field=(mode==="mean")?"ko":"text",ans=(mode==="mean")?c.ko:c.text,seen={};seen[ans]=1;
  var ds=shuffle(pool).filter(function(x){var v=(mode==="mean")?x.ko:x.text;if(seen[v])return false;seen[v]=1;return true}).slice(0,3).map(function(x){return mode==="mean"?x.ko:x.text});
  var opts=shuffle(ds.concat([ans]));return {c:c,mode:mode,opts:opts,a:opts.indexOf(ans)}}
function wrongSrs(c){S.srs[c.key]={b:0,due:dstr()}}
function tabPlay(){return viewPlay()}
function tabVocab(){var v=viewVocab();return {html:'<h1>단어장</h1><p class="sub">별로 담은 카드와 내가 추가한 단어를 모아 봐요.</p>'+v.html,bind:v.bind}}
function startExam(l){
  var pool=poolCards(l,false);
  if(!pool.length||pool.length<4)return false;
  var modes=["mean","word","listen"];
  var qs=shuffle(pool).slice(0,10).map(function(c,i){var m=modes[i%3],q=mkQ(c,pool,m==="listen"?"word":m);q.m=m;return q});
  ui.qz={l:l,mode:"exam",qs:qs,i:0,ok:0,ans:null};
  return true;
}
function viewPlay(){
  var l=ui.learnLang||S.lang,h="";
  if(ui.qz)return viewQuiz();if(ui.mg)return viewMatch();if(ui.ta)return viewTA();
  h+='<h1>퀴즈·게임</h1><p class="sub">배운 카드로 퀴즈와 게임을 해요.</p>';
  h+='<div class="chips" style="margin-top:10px">';langList().forEach(function(x){h+='<button class="chip'+(x.code===l?" on":"")+'" data-l="'+x.code+'">'+esc(x.name)+'</button>'});h+='</div>';
  var G=S.games;
  var rows=[["q-mean","퀴즈 · 뜻 맞히기","외국어를 보고 뜻을 골라요"],["q-word","퀴즈 · 단어 고르기","뜻을 보고 외국어를 골라요"],["q-listen","퀴즈 · 듣고 고르기","발음을 듣고 알맞은 단어를 골라요"],["g-match","게임 · 짝 맞추기","단어와 뜻 6쌍을 맞춰요"+(G.match?" · 최고 "+G.match+"초":"")],["g-ta","게임 · 60초 타임어택","60초 동안 최대한 많이 맞혀요"+(G.ta?" · 최고 "+G.ta+"점":"")]];
  var wk=Object.keys(S.wrong).filter(function(k){var c=getCard(k);return c&&c.l===l}).sort(function(a,b){return S.wrong[b]-S.wrong[a]});
  rows.unshift(["p-wrong","연습 · 오답 노트","내가 틀린 카드 "+wk.length+"개를 다시 풀어요"]);
  if(S.lvlDone)rows.unshift(["e-exam","테스트 · 실력 확인","10문제로 지금 실력을 확인해요"+(S.exam?" · 최고 "+S.exam+"/10":"")]);
  if(!S.lvlDone)rows.unshift(["l-test","레벨 테스트","처음 한 번만 · 내 수준에 맞는 레벨을 찾아요"]);
  rows.forEach(function(r){h+='<button class="card row" style="width:100%;text-align:left;color:inherit" data-go="'+r[0]+'"><div class="av">'+(r[0][0]==="q"?"Q":r[0][0]==="p"?"P":r[0][0]==="l"?"L":r[0][0]==="e"?"T":"G")+'</div><div class="grow"><h3>'+r[1]+'</h3><div class="sub">'+r[2]+'</div></div><span class="tag">시작</span></button>'});
  h+='<div class="sub" style="margin:4px 4px 0">학습한 카드가 8개 이상이면 학습한 카드에서, 아니면 전체 카드에서 출제돼요. 틀린 카드는 복습 목록에 자동으로 들어가요.</div>';
  return {html:h,bind:function(){
    [].forEach.call($app.querySelectorAll("[data-l]"),function(b){b.onclick=function(){ui.learnLang=b.getAttribute("data-l");render(true)}});
    [].forEach.call($app.querySelectorAll("[data-go]"),function(b){b.onclick=function(){
      var g=b.getAttribute("data-go");
      if(g==="l-test"){ui.test=startLevelTest(l);ui.tab="test";return render()}
      if(g==="e-exam"){if(!startExam(l))return toast("카드가 부족해요");return render(true)}
      if(g==="p-wrong"){if(wk.length<2)return toast("오답 노트에 카드가 2개 이상 쌓이면 시작할 수 있어요");startPractice(l,wk.slice(0,8),"오답 노트",false);return render(true)}
      if(g[0]==="q"){var mode=g.slice(2),pool=poolCards(l,false);if(pool.length<4)return toast("카드가 부족해요");
        var qs=shuffle(pool).slice(0,10).map(function(c){return mkQ(c,pool,mode==="listen"?"word":mode)});qs.forEach(function(q){q.m=mode});
        ui.qz={l:l,mode:mode,qs:qs,i:0,ok:0,ans:null}}
      else if(g==="g-match"){var pool2=shuffle(poolCards(l,true)).slice(0,6),tiles=[];pool2.forEach(function(c,i){tiles.push({p:i,t:c.text,c:c});tiles.push({p:i,t:c.ko})});
        ui.mg={l:l,tiles:shuffle(tiles),up:[],gone:{},moves:0,t0:Date.now(),lock:false,done:0}}
      else{var pool3=poolCards(l,true);ui.ta={l:l,left:60,score:0,wrong:0,pool:pool3,q:mkQ(pool3[Math.floor(Math.random()*pool3.length)],pool3,"mean"),ans:null,over:false}}
      render(true)}})}}
}
function viewQuiz(){
  var z=ui.qz,h="";
  if(z.i>=z.qs.length){
    if(z.mode==="exam"){
      var pct=Math.round(z.ok/z.qs.length*100),elv=lvOf(z.ok,z.qs.length);
      return {html:'<div class="hero" style="text-align:center"><div style="opacity:.9">테스트 결과</div><div class="big">'+pct+'<span style="font-size:18px">점</span></div><div style="margin-top:6px">'+z.ok+' / '+z.qs.length+' 정답 · 경험치 +'+(z.ok*2)+' XP</div><div style="margin-top:6px;font-size:13px;opacity:.9">이번 점수 기준 레벨: '+LVN[elv]+(S.exam?" · 최고 "+S.exam+"/10":"")+'</div></div><button class="btn" id="qd">확인</button><button class="btn ghost" id="qr" style="margin-top:10px">복습 목록 보기</button>',
        bind:function(){document.getElementById("qd").onclick=function(){ui.qz=null;render(true)};document.getElementById("qr").onclick=function(){ui.qz=null;ui.tab="learn";ui.sub="review";ui.rv=null;render()}}};
    }
    return {html:'<div class="hero" style="text-align:center"><div style="opacity:.9">퀴즈 결과</div><div class="big">'+z.ok+' / '+z.qs.length+'</div><div style="margin-top:6px">경험치 +'+(z.ok*2)+' XP</div></div><button class="btn" id="qd">확인</button><button class="btn ghost" id="qr" style="margin-top:10px">복습 목록 보기</button>',
      bind:function(){document.getElementById("qd").onclick=function(){ui.qz=null;render(true)};document.getElementById("qr").onclick=function(){ui.qz=null;ui.tab="learn";ui.sub="review";ui.rv=null;render()}}}
  }
  var q=z.qs[z.i],c=q.c,md=z.mode==="exam"?(q.m||"mean"):z.mode;
  h+='<div class="row sp"><span class="tag">'+esc(LANGS[z.l].name)+(z.mode==="exam"?" · 테스트":"")+'</span><span class="sub">'+(z.i+1)+' / '+z.qs.length+'</span></div><div class="bar" style="margin:10px 0 16px"><i style="width:'+(z.i/z.qs.length*100)+'%"></i></div>';
  if(md==="mean")h+='<div class="card flip"><div class="word" style="font-size:'+(c.type==="c"?"21px":"28px")+'">'+esc(c.text)+'</div>'+(c.roman?'<div class="roman">'+esc(c.roman)+'</div>':"")+'<button class="ic" id="qs" style="margin-top:12px">'+ico("spk")+'</button></div>';
  else if(md==="word")h+='<div class="card flip"><div style="font-size:22px;font-weight:800">'+esc(c.ko)+'</div></div>';
  else h+='<div class="card flip"><div class="sub" style="margin-bottom:10px">들려주는 말을 골라요</div><button class="ic" id="qs" style="width:64px;height:64px">'+ico("spk")+'</button></div>';
  q.opts.forEach(function(o,i){var cls="opt";if(z.ans!==null){if(i===q.a)cls+=" ok";else if(i===z.ans)cls+=" no"}h+='<button class="'+cls+'" data-o="'+i+'">'+esc(o)+'</button>'});
  return {html:h,bind:function(){
    var sp=document.getElementById("qs");if(sp)sp.onclick=function(){speak(c.text,z.l)};
    if(md==="listen"&&z.ans===null&&!q.said){q.said=1;speak(c.text,z.l)}
    [].forEach.call($app.querySelectorAll("[data-o]"),function(b){b.onclick=function(){
      if(z.ans!==null)return;var i=+b.getAttribute("data-o");z.ans=i;
      if(i===q.a)z.ok++;else wrongSrs(c);
      if(md!=="listen"&&z.mode!=="exam")speak(c.text,z.l);render(true);
      setTimeout(function(){if(ui.qz!==z)return;z.i++;z.ans=null;
        if(z.i>=z.qs.length){addXp(z.ok*2);S.stat.quiz++;if(z.mode==="exam"&&z.ok>(S.exam||0))S.exam=z.ok;mark();save()}render(true)},1100)}})}}
}
function viewMatch(){
  var m=ui.mg,h="";
  if(m.done>=6){
    var sec=Math.round((m.end-m.t0)/1000);
    return {html:'<div class="hero" style="text-align:center"><div style="opacity:.9">짝 맞추기 완료</div><div class="big">'+sec+'초</div><div style="margin-top:6px">시도 '+m.moves+'회 · 경험치 +20 XP'+(m.best?" · 최고 기록 갱신":"")+'</div></div><button class="btn" id="md">확인</button>',bind:function(){document.getElementById("md").onclick=function(){ui.mg=null;render(true)}}}}
  h+='<div class="row sp"><span class="tag">'+esc(LANGS[m.l].name)+'</span><span class="sub">짝 '+m.done+' / 6 · 시도 '+m.moves+'</span></div><div class="g3" style="margin-top:12px">';
  m.tiles.forEach(function(t,i){var cls="tile"+(m.gone[i]?" gone":(m.up.indexOf(i)>=0?" up":""));h+='<button class="'+cls+'" data-ti="'+i+'">'+(m.gone[i]?"":esc(t.t))+'</button>'});
  h+='</div>';
  return {html:h,bind:function(){[].forEach.call($app.querySelectorAll("[data-ti]"),function(b){b.onclick=function(){
    var i=+b.getAttribute("data-ti");if(m.lock||m.gone[i]||m.up.indexOf(i)>=0)return;
    m.up.push(i);if(m.tiles[i].c)speak(m.tiles[i].t,m.l);render(true);
    if(m.up.length===2){m.moves++;m.lock=true;var a=m.up[0],bb=m.up[1];
      setTimeout(function(){if(ui.mg!==m)return;
        if(m.tiles[a].p===m.tiles[bb].p){m.gone[a]=m.gone[bb]=1;m.done++;
          if(m.done>=6){m.end=Date.now();var sec=Math.round((m.end-m.t0)/1000);if(!S.games.match||sec<S.games.match){S.games.match=sec;m.best=true}addXp(20);S.stat.game++;mark();save()}}
        m.up=[];m.lock=false;render(true)},650)}}})}}
}
function viewTA(){
  var t=ui.ta;
  if(t.over){
    return {html:'<div class="hero" style="text-align:center"><div style="opacity:.9">타임어택 결과</div><div class="big">'+t.score+'점</div><div style="margin-top:6px">경험치 +'+Math.min(30,t.score*2)+' XP'+(t.best?" · 최고 기록 갱신":"")+'</div></div><button class="btn" id="td">확인</button>',bind:function(){document.getElementById("td").onclick=function(){ui.ta=null;render(true)}}}}
  var q=t.q,h='<div class="row sp"><span class="tag">'+esc(LANGS[t.l].name)+'</span><b id="tleft" style="font-size:22px">'+t.left+'초</b><span class="sub">점수 '+t.score+'</span></div><div class="card flip" style="margin-top:12px"><div class="word" style="font-size:'+(q.c.type==="c"?"21px":"28px")+'">'+esc(q.c.text)+'</div>'+(q.c.roman?'<div class="roman">'+esc(q.c.roman)+'</div>':"")+'</div>';
  q.opts.forEach(function(o,i){var cls="opt";if(t.ans!==null){if(i===q.a)cls+=" ok";else if(i===t.ans)cls+=" no"}h+='<button class="'+cls+'" data-o="'+i+'">'+esc(o)+'</button>'});
  return {html:h,bind:function(){
    if(!t.iv){t.iv=setInterval(function(){
      if(ui.ta!==t){clearInterval(t.iv);return}
      t.left--;var e=document.getElementById("tleft");if(e)e.textContent=t.left+"초";
      if(t.left<=0){clearInterval(t.iv);t.iv=null;t.over=true;if(!S.games.ta||t.score>S.games.ta){S.games.ta=t.score;t.best=t.score>0}addXp(Math.min(30,t.score*2));S.stat.game++;mark();save();render(true)}},1000)}
    [].forEach.call($app.querySelectorAll("[data-o]"),function(b){b.onclick=function(){
      if(t.ans!==null||t.left<=0)return;var i=+b.getAttribute("data-o");t.ans=i;
      if(i===q.a)t.score++;else{t.wrong++;t.left=Math.max(1,t.left-3);wrongSrs(q.c)}
      render(true);
      setTimeout(function(){if(ui.ta!==t||t.over)return;t.ans=null;t.q=mkQ(t.pool[Math.floor(Math.random()*t.pool.length)],t.pool,"mean");render(true)},350)}})}}
}

/* ---------- shell ---------- */
var TABS=[["home","홈","home"],["learn","학습","book"],["vocab","단어장","starf"],["play","퀴즈·게임","test"],["crew","크루","crew"]];

/* ---------- Duolingo-style practice session ---------- */
var LATIN={en:1,es:1,fr:1,de:1};
function plain(x){try{return norm(String(x).normalize("NFD").replace(/[\u0300-\u036f]/g,""))}catch(e){return norm(x)}}
function arrTokens(s){var t=/\s/.test(s)?s.split(/\s+/):Array.from(s).filter(function(ch){return !/[\s.,!?;:。，！？、；：「」"'()]/.test(ch)});return t}
function mkEx(c,kind,pool){var sp=pool.filter(function(x){return x.type===c.type});if(sp.length>=4)pool=sp;
  if(kind==="mean"||kind==="word")return Object.assign(mkQ(c,pool,kind),{t:"choice"});
  if(kind==="listen")return Object.assign(mkQ(c,pool,"word"),{t:"choice",mode:"listen"});
  if(kind==="blank"&&c.type==="w"&&c.ex){var i=c.ex.toLowerCase().indexOf(c.text.toLowerCase());
    if(i>=0){var q=mkQ(c,pool.filter(function(x){return x.type==="w"}),"word");
      return {t:"blank",c:c,opts:q.opts,a:q.a,sent:c.ex.slice(0,i)+"_____"+c.ex.slice(i+c.text.length)}}}
  if(kind==="blank"||kind==="arr"){var sent=c.type==="c"?c.text:(c.ex||c.text),tk=arrTokens(sent);
    if(tk.length>=2&&tk.length<=14){var id=tk.map(function(w,j){return {w:w,j:j}});
      return {t:"arr",c:c,sent:sent,tiles:shuffle(id),hint:c.type==="c"?c.ko:c.exko||c.ko}}}
  if(kind==="type"&&LATIN[c.l]&&c.type==="w")return {t:"type",c:c};
  if(kind==="say"||kind==="type"||kind==="arr"||kind==="blank")return {t:"say",c:c};
  return Object.assign(mkQ(c,pool,"mean"),{t:"choice"})}
function startPractice(l,keys,title,lesson){
  var cs=keys.map(getCard).filter(Boolean);if(cs.length<2)return toast("카드가 부족해요");
  var pool=poolCards(l,false);if(pool.length<4)pool=cs.concat(pool);
  var ex=[],p1=shuffle(cs),p2=shuffle(cs),p3=shuffle(cs.filter(function(c){return c.type==="c"||LATIN[l]}));
  p1.forEach(function(c,i){ex.push(mkEx(c,i%2?"listen":"mean",pool))});
  p2.forEach(function(c,i){ex.push(mkEx(c,c.type==="w"?(i%2?"blank":"word"):"arr",pool))});
  p3.forEach(function(c){ex.push(mkEx(c,c.type==="c"?"say":"type",pool))});
  ex=ex.slice(0,16);
  ui.pr={l:l,title:title,keys:keys,lesson:lesson,ex:ex,i:0,n0:ex.length,hit:0,combo:0,best:0,xp:0,fb:null,sel:[],txt:"",seq:0,miss:{},retried:{},said:false};
  spk={key:null,text:"",lang:"",res:null}}
function startRole(l,keys,title){
  var cs=keys.map(getCard).filter(function(c){return c&&c.type==="c"&&c.ex});if(cs.length<2)return toast("회화 카드가 부족해요");
  var ex=cs.map(function(c){return {t:"say",c:c,role:1}});
  ui.pr={l:l,title:title,keys:keys,lesson:false,role:1,ex:ex,i:0,n0:ex.length,hit:0,combo:0,best:0,xp:0,fb:null,sel:[],txt:"",seq:0,miss:{},retried:{retried:1},said:false};
  spk={key:null,text:"",lang:"",res:null}}
function prAnswer(ok){var p=ui.pr,e=p.ex[p.i],c=e.c;
  p.fb={ok:ok};
  if(ok){p.hit++;p.combo++;if(p.combo>p.best)p.best=p.combo;p.xp+=2+(p.combo>=3?1:0)}
  else{p.combo=0;p.miss[c.key]=1;wrongSrs(c);S.wrong[c.key]=(S.wrong[c.key]||0)+1;
    if(!p.retried[c.key]){p.retried[c.key]=1;p.ex.push(Object.assign(mkQ(c,poolCards(c.l,false).length>=4?poolCards(c.l,false):[c],"mean"),{t:"choice",retry:1}))}}
  save()}
function prNext(){var p=ui.pr;p.i++;p.fb=null;p.sel=[];p.txt="";p.seq++;p.said=false;p.said2=0;spk={key:null,text:"",lang:"",res:null};
  if(p.i>=p.ex.length){var acc=Math.round((p.n0-Object.keys(p.miss).length)/p.n0*100);p.acc=acc;
    var bonus=acc>=90?5:0;p.xp+=bonus;addXp(p.xp);S.stat.prac=(S.stat.prac||0)+1;
    if(p.lesson){var d=dstr();S.days[d]=S.days[d]||{n:0,xp:0};p.keys.forEach(function(k){if(!S.done[k]){S.done[k]=d;S.days[d].n++;srsNew(k,1)}})}
    mark();save()}}
function viewPractice(){
  var p=ui.pr,h="";
  if(p.i>=p.ex.length){
    var mk=Object.keys(p.miss);
    h+='<div class="hero" style="text-align:center"><div style="opacity:.9">연습 완료</div><div class="big">'+p.acc+'%</div><div style="margin-top:6px">경험치 +'+p.xp+' XP · 최고 콤보 '+p.best+(p.acc>=90?" · 완벽 보너스 +5":"")+'</div></div>';
    if(mk.length){h+='<div class="card"><h3>헷갈렸던 카드</h3>';mk.forEach(function(k){var c=getCard(k);if(c)h+='<div class="row sp" style="margin-top:8px"><div><b>'+esc(c.text)+'</b><div class="sub">'+esc(c.ko)+'</div></div><button class="ic" data-ps="'+esc(k)+'">'+ico("spk")+'</button></div>'});h+='<div class="sub" style="margin-top:8px">복습 목록과 오답 노트에 담았어요.</div></div>'}
    h+='<button class="btn" id="pd">확인</button>';
    return {html:h,bind:function(){document.getElementById("pd").onclick=function(){ui.pr=null;render(true)};
      [].forEach.call($app.querySelectorAll("[data-ps]"),function(b){b.onclick=function(){var c=getCard(b.getAttribute("data-ps"));speak(c.text,c.l)}})}}}
  var e=p.ex[p.i],c=e.c,key="pr:"+p.seq,l=p.l;
  h+='<div class="row sp"><button class="ic" id="px" aria-label="나가기">✕</button><div class="grow" style="margin:0 12px"><div class="bar"><i style="width:'+Math.round(p.i/p.ex.length*100)+'%"></i></div></div><span class="sub">'+(p.combo>=2?"콤보 "+p.combo:(p.i+1)+"/"+p.ex.length)+'</span></div>';
  var tag=e.t==="choice"?(e.mode==="listen"?"듣고 고르기":e.mode==="word"?"알맞은 말 고르기":"뜻 고르기"):e.t==="blank"?"빈칸 채우기":e.t==="arr"?"문장 만들기":e.t==="type"?"직접 쓰기":"따라 말하기";
  h+='<div class="sub" style="margin:16px 0 8px"><b>'+tag+'</b>'+(e.retry?" · 다시 도전":"")+'</div>';
  var opts=function(){e.opts.forEach(function(o,i){var cls="opt";if(p.fb){if(i===e.a)cls+=" ok";else if(i===p.sel[0])cls+=" no"}h+='<button class="'+cls+'" data-o="'+i+'">'+esc(o)+'</button>'})};
  if(e.t==="choice"){
    if(e.mode==="mean")h+='<div class="card flip"><div class="word" style="font-size:'+(c.type==="c"?"21px":"28px")+'">'+esc(c.text)+'</div>'+(c.roman?'<div class="roman">'+esc(c.roman)+'</div>':"")+'<button class="ic" id="ps" style="margin-top:12px">'+ico("spk")+'</button></div>';
    else if(e.mode==="word")h+='<div class="card flip"><div style="font-size:22px;font-weight:800">'+esc(c.ko)+'</div></div>';
    else h+='<div class="card flip"><div class="sub" style="margin-bottom:10px">들려주는 말을 골라요</div><button class="ic" id="ps" style="width:64px;height:64px">'+ico("spk")+'</button></div>';
    opts()}
  else if(e.t==="blank"){h+='<div class="card flip"><div style="font-size:20px;font-weight:700">'+esc(e.sent)+'</div><div class="sub" style="margin-top:8px">'+esc(c.exko)+'</div></div>';opts()}
  else if(e.t==="arr"){
    h+='<div class="sub" style="margin-bottom:8px">'+esc(e.hint)+'</div><div class="card" style="min-height:64px;display:flex;flex-wrap:wrap;gap:8px">';
    p.sel.forEach(function(j,si){h+='<button class="chip on" data-un="'+si+'">'+esc(e.tiles.filter(function(t){return t.j===j})[0].w)+'</button>'});h+='</div><div class="chips" style="margin-top:12px">';
    e.tiles.forEach(function(t){if(p.sel.indexOf(t.j)<0)h+='<button class="chip" data-tl="'+t.j+'">'+esc(t.w)+'</button>'});h+='</div>';
    if(!p.fb)h+='<button class="btn" id="pc"'+(p.sel.length?"":" disabled")+'>확인</button>'}
  else if(e.t==="type"){h+='<div class="card flip"><div style="font-size:22px;font-weight:800">'+esc(c.ko)+'</div><button class="ic" id="ps" style="margin-top:12px">'+ico("spk")+'</button></div><input id="pt" autocomplete="off" autocapitalize="off" placeholder="외국어로 입력" value="'+esc(p.txt)+'"'+(p.fb?" disabled":"")+'>';
    if(!p.fb)h+='<button class="btn" id="pc">확인</button>'}
  else{
    var r=spk.key===key?spk.res:null;
    h+='<div class="card flip"><div class="sub" style="margin-bottom:8px">'+(e.role?"역할극 · 상황에 맞게 말해 보세요 ("+(p.i+1)+"/"+p.ex.length+")":"소리 내어 따라 말해 보세요")+'</div><div class="word" style="font-size:'+(c.text.length>12?"20px":"26px")+'">'+esc(c.text)+'</div>'+(c.roman?'<div class="roman">'+esc(c.roman)+'</div>':"")+'<div class="ko">'+esc(c.ko)+'</div><div class="row" style="margin-top:12px;gap:12px"><button class="ic" id="ps">'+ico("spk")+'</button><button class="ic" id="pm">'+ico("mic")+'</button></div>'+(r&&r!=="listen"?'<div class="ex"><b>'+(r.none?"인식 실패":r.score+"점")+'</b>'+(r.none?"":'<div class="sub">인식된 말: '+esc(r.heard)+'</div>')+'</div>':r==="listen"?'<div class="ex">듣는 중...</div>':"")+'</div>';
    if(!p.fb)h+='<button class="btn ghost" id="pk" style="margin-top:6px">지금은 말하기 어려워요 (건너뛰기)</button>'}
  if(p.fb){
    var okm=p.fb.ok;
    h+='<div class="card" style="margin-top:12px;border:2px solid '+(okm?"#16A34A":"#DC2626")+';background:'+(okm?"#DCFCE7":"#FEE2E2")+';color:#111"><b>'+(p.fb.skip?"건너뛰었어요":okm?(p.combo>=3?"정답, "+p.combo+"콤보":"정답"):"아쉬워요")+'</b>'+(okm&&!p.fb.skip?"":'<div style="margin-top:4px">정답: <b>'+esc(e.t==="arr"?e.sent:c.text)+'</b></div>')+'<div class="sub" style="color:#333">'+esc(c.ko)+'</div>'+(e.role?'<div style="margin-top:8px;padding-top:8px;border-top:1px solid #0002">상대: <b>'+esc(c.ex)+'</b><div class="sub" style="color:#333">'+esc(c.exko)+'</div></div>':"")+'</div><button class="btn" id="pn" style="margin-top:10px">계속</button>'}
  return {html:h,bind:function(){
    var $=function(id){return document.getElementById(id)};
    $("px").onclick=function(){ui.pr=null;spk={key:null,text:"",lang:"",res:null};render(true)};
    if($("ps"))$("ps").onclick=function(){speak(c.text,l)};
    if(e.t==="choice"&&e.mode==="listen"&&!p.said&&!p.fb){p.said=true;speak(c.text,l)}
    [].forEach.call($app.querySelectorAll("[data-o]"),function(b){b.onclick=function(){if(p.fb)return;var i=+b.getAttribute("data-o");p.sel=[i];prAnswer(i===e.a);if(e.t==="choice"&&e.mode!=="listen"||p.fb.ok)speak(c.text,l);render(true)}});
    [].forEach.call($app.querySelectorAll("[data-tl]"),function(b){b.onclick=function(){if(p.fb)return;p.sel.push(+b.getAttribute("data-tl"));render(true)}});
    [].forEach.call($app.querySelectorAll("[data-un]"),function(b){b.onclick=function(){if(p.fb)return;p.sel.splice(+b.getAttribute("data-un"),1);render(true)}});
    if($("pc"))$("pc").onclick=function(){
      if(e.t==="arr"){var got=p.sel.map(function(j){return e.tiles.filter(function(t){return t.j===j})[0].w}).join(/\s/.test(e.sent)?" ":"");prAnswer(norm(got)===norm(e.sent))}
      else{p.txt=$("pt").value;prAnswer(plain(p.txt)===plain(c.text)&&plain(p.txt)!=="")}
      if(p.fb.ok||true)speak(c.text,l);render(true)};
    if($("pt"))$("pt").onkeydown=function(ev){if(ev.key==="Enter"&&$("pc"))$("pc").onclick()};
    if($("pm"))$("pm").onclick=function(){startSpeak(key,c.text,l)};
    if(e.t==="say"&&!p.fb&&spk.key===key&&spk.res&&spk.res!=="listen"&&!spk.res.none&&!spk.res.used){spk.res.used=1;
      if(spk.res.score>=60){prAnswer(true);render(true)}else toast("조금 더 또렷하게 다시 말해 볼까요")}
    if($("pk"))$("pk").onclick=function(){p.fb={ok:true,skip:true};render(true)};
    if(e.role&&p.fb&&!p.said2){p.said2=1;setTimeout(function(){speak(c.ex,l)},500)}
    if($("pn"))$("pn").onclick=function(){prNext();render(true)}}}}
function render(keep){
  if(!sess.onboarded){return renderOnb()}
  applyTheme();
  var scr=ui.tab==="home"?tabHome():ui.tab==="learn"?tabLearn():ui.tab==="vocab"?tabVocab():ui.tab==="play"?tabPlay():ui.tab==="test"?tabTest():tabCrew();
  var prev=keep&&$app.querySelector(".main"),top=prev?prev.scrollTop:0;
  var act=ui.tab==="test"?"play":ui.tab;
  var tb='<div class="tabbar">';TABS.forEach(function(t){tb+='<button class="tab'+(act===t[0]?" on":"")+'" data-tab="'+t[0]+'">'+ico(t[2])+'<span>'+t[1]+'</span></button>'});
  $app.innerHTML='<div class="main">'+scr.html+'</div>'+tb+'</div>';
  scr.bind();
  [].forEach.call($app.querySelectorAll("[data-tab]"),function(b){b.onclick=function(){var t=b.getAttribute("data-tab");
    ui.test=null;
    if(t!=="learn"){ui.rv=null;ui.pr=null}
    if(t!=="play"){stopGames()}
    ui.tab=t;render()}});
  if(keep){var m=$app.querySelector(".main");if(m)m.scrollTop=top}
}
window.onBack=function(){
  if(!sess.onboarded){if(ui.step>1){ui.step--;renderOnb();return true}return false}
  if(ui.test){ui.test=null;if(ui.tab==="test")ui.tab="play";render();return true}
  if(ui.tab==="play"&&(ui.qz||ui.ta||ui.mg)){stopGames();render();return true}
  if(ui.tab==="learn"&&(ui.rv||ui.pr)){ui.rv=null;ui.pr=null;render();return true}
  if(ui.tab!=="home"){ui.tab="home";render();return true}
  return false};
window.addEventListener("error",function(){});
try{render()}catch(e){$app.innerHTML='<div class="onb"><h1>Morrow</h1><p class="sub">문제가 생겼어요. 앱을 다시 실행해 주세요.</p></div>'}
})();
