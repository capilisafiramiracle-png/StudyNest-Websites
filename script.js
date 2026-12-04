(function(){
  var COLORS=["#FFE45E","#FF9E8F","#7FE0BE","#A9C8FF","#D3B8FF"];
  var VIEWS=["home","subjects","notes","links","tips"];
  var LABEL={home:"Home",subjects:"Subjects",notes:"Notes",links:"Useful links",tips:"Tips"};
  var root=document.getElementById("root");
  var user=null,data=null,filter="all";
  try{user=localStorage.getItem("sn_user")}catch(e){}

  function h(t,a,k){var e=document.createElement(t);a=a||{};
    for(var x in a){if(x==="class")e.className=a[x];else if(x.slice(0,2)==="on")e[x]=a[x];else e.setAttribute(x,a[x])}
    (k||[]).forEach(function(c){e.append(c)});return e}
  function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,6)}
  function nick(em){var p=em.split("@")[0].split(/[._\-+0-9]+/).filter(Boolean)[0]||em.split("@")[0];
    return p.charAt(0).toUpperCase()+p.slice(1).toLowerCase()}
  function load(){
    var d=null;try{d=JSON.parse(localStorage.getItem("sn_data_"+user))}catch(e){}
    if(!d){d={subjects:[],notes:[],links:[],tips:[
      {id:uid()+"a",text:"Study in short blocks of 25 minutes, then take a 5-minute break."},
      {id:uid()+"b",text:"Explain a topic out loud in your own words to check if you really understand it."},
      {id:uid()+"c",text:"Review your notes within 24 hours to remember much more of them."}]};save(d)}
    return d}
  function save(d){try{localStorage.setItem("sn_data_"+user,JSON.stringify(d||data))}catch(e){}}
  function sub(id){return data.subjects.filter(function(s){return s.id===id})[0]||null}
  function arm(btn,fn){var t=btn.textContent,tm;
    btn.onclick=function(){if(btn.dataset.a){clearTimeout(tm);fn();return}
      btn.dataset.a="1";btn.textContent="Tap again to delete";
      tm=setTimeout(function(){delete btn.dataset.a;btn.textContent=t},3000)}}
  function view(){var r=(location.hash||"#home").slice(1);return VIEWS.indexOf(r)<0?"home":r}
  function subSelect(id,opt){var s=h("select",{id:id});
    if(opt)s.append(h("option",{value:""},[opt]));
    data.subjects.forEach(function(x){var o=h("option",{value:x.id});o.textContent=x.name;s.append(o)});return s}
  function tagFor(sid){var s=sub(sid);if(!s)return h("span",{class:"muted"},["No subject"]);
    var t=h("span",{class:"tag",style:"background:"+s.color});t.textContent=s.name;return t}
  function empty(txt,href,cta){var d=h("div",{class:"empty"});d.append(txt+" ");
    if(href){var a=h("a",{href:href});a.textContent=cta;d.append(a)}return d}

  function shareSite(btn){
    var old=btn.textContent;
    function say(t){btn.textContent=t;setTimeout(function(){btn.textContent=old},2500)}
    if(location.protocol==="file:"){say("Put the site online first");return}
    var url=location.href.split("#")[0];
    if(navigator.share){navigator.share({title:"StudyNest",text:"Try StudyNest, my study notes website",url:url}).catch(function(){});return}
    if(navigator.clipboard&&navigator.clipboard.writeText){
      navigator.clipboard.writeText(url).then(function(){say("Link copied!")},function(){say("Copy the link from the address bar")});
    }else say("Copy the link from the address bar");
  }

  /* ---------- accounts (saved in this browser only) ---------- */
  function accts(){try{return JSON.parse(localStorage.getItem("sn_accounts"))||{}}catch(e){return {}}}
  function saveAccts(a){try{localStorage.setItem("sn_accounts",JSON.stringify(a));return true}catch(e){return false}}
  function hashPw(pw,salt){
    if(window.crypto&&crypto.subtle){
      return crypto.subtle.digest("SHA-256",new TextEncoder().encode(salt+pw)).then(function(b){
        return Array.from(new Uint8Array(b)).map(function(x){return x.toString(16).padStart(2,"0")}).join("")});
    }
    return Promise.resolve(btoa(unescape(encodeURIComponent(salt+pw))));
  }
  function dispName(){var a=accts()[user];return a&&a.nick?a.nick:nick(user)}

  /* ---------- sign in / create account ---------- */
  function drawLogin(mode){
    mode=mode||"in";var up=mode==="up";
    root.innerHTML="";
    var msg=h("div",{class:"msg",role:"status"});
    var nk=h("input",{maxlength:"20",autocomplete:"nickname",placeholder:"Optional, e.g. Maria"});
    var em=h("input",{type:"email",autocomplete:"email"});
    var pw=h("input",{type:"password",autocomplete:up?"new-password":"current-password"});
    var tabs=h("div",{class:"row",role:"group","aria-label":"Sign in or create account"});
    [["in","Sign in"],["up","Create account"]].forEach(function(t){
      var b=h("button",{class:"chipbtn",type:"button","aria-pressed":String(mode===t[0])});b.textContent=t[1];
      b.onclick=function(){drawLogin(t[0])};tabs.append(b)});
    var kids=[tabs,h("h2",{style:"font:400 2rem var(--hand)"},[up?"Create your account":"Sign in to your notes"])];
    if(up)kids.push(h("label",{},["Nickname",nk]));
    kids.push(h("label",{},["Email",em]),h("label",{},["Password (6+ characters)",pw]),
      h("button",{class:"btn",type:"submit"},[up?"Create account":"Sign in"]),msg,
      h("small",{class:"muted"},["Accounts and notes are saved in this browser only, not on a server. Don’t reuse a password from another site."]));
    var f=h("form",{class:"card",novalidate:""},kids);
    function enter(v){user=v;try{localStorage.setItem("sn_user",user)}catch(x){}location.hash="#home";draw()}
    f.onsubmit=function(e){e.preventDefault();var v=em.value.trim().toLowerCase();
      if(!/^\S+@\S+\.\S+$/.test(v)){msg.textContent="Enter a valid email address.";return}
      if(pw.value.length<6){msg.textContent="Password must be at least 6 characters.";return}
      var all=accts();
      if(up){
        if(all[v]){msg.textContent="An account with this email already exists. Use Sign in instead.";return}
        var salt=uid();
        hashPw(pw.value,salt).then(function(hs){
          all[v]={nick:nk.value.trim(),salt:salt,hash:hs};
          if(!saveAccts(all)){msg.textContent="Your browser is blocking saving, so the account can’t be created.";return}
          enter(v)});
      }else{
        var a=all[v];
        if(!a){msg.textContent="No account found for this email. Choose Create account first.";return}
        hashPw(pw.value,a.salt).then(function(hs){
          if(hs!==a.hash){msg.textContent="Wrong password. Try again.";return}
          enter(v)});
      }};
    var l=h("div",{class:"login"},[h("div",{},[h("h1",{},["StudyNest"]),
      h("p",{class:"lead"},["One place for your subjects, notes, useful links and study tips."])]),f]);
    root.append(l);document.title=(up?"Create account":"Sign in")+" – StudyNest"}

  /* ---------- app shell ---------- */
  function draw(){
    if(!user){drawLogin();return}
    data=load();root.innerHTML="";var v=view();
    var nav=h("nav",{"aria-label":"Main"});
    VIEWS.forEach(function(x){var a=h("a",{href:"#"+x});a.textContent=LABEL[x];if(x===v)a.setAttribute("aria-current","page");nav.append(a)});
    var out=h("button",{class:"btn alt sm",type:"button"},["Sign out"]);
    out.onclick=function(){user=null;data=null;try{localStorage.removeItem("sn_user")}catch(e){}location.hash="";draw()};
    var logo=h("a",{class:"logo",href:"#home"},["StudyNest"]);
    var sh=h("button",{class:"btn sm",type:"button"},["Share"]);sh.onclick=function(){shareSite(sh)};
    root.append(h("header",{},[h("div",{class:"bar"},[logo,nav,sh,out])]));
    var m=h("main");root.append(m);
    ({home:vHome,subjects:vSubjects,notes:vNotes,links:vLinks,tips:vTips})[v](m);
    document.title=LABEL[v]+" – StudyNest";window.scrollTo(0,0)}

  function vHome(m){
    var g=h("h1",{class:"greet"},["Hi, ",h("span",{class:"hi"},[dispName()]),"!"]);
    m.append(g,h("p",{class:"muted"},["Welcome back. Here’s your study space."]));
    var st=h("div",{class:"stats"});
    [["subjects","Subjects",data.subjects.length],["notes","Notes",data.notes.length],["links","Links",data.links.length],["tips","Tips",data.tips.length]].forEach(function(s){
      st.append(h("a",{class:"card stat",href:"#"+s[0]},[h("b",{},[String(s[2])]),s[1]]))});
    m.append(st);
    if(data.tips.length){var t=data.tips[Math.floor(Date.now()/864e5)%data.tips.length];
      var tb=h("div",{class:"card tipbox"},[h("b",{},["Tip of the day"]),h("p",{style:"margin:6px 0 0"},[t.text])]);m.append(tb)}
    m.append(h("h2",{class:"title",style:"margin-top:34px"},["Recent notes"]));
    var rec=data.notes.slice().sort(function(a,b){return b.ts-a.ts}).slice(0,3);
    if(!rec.length){m.append(data.subjects.length?empty("No notes yet.","#notes","Write your first note"):empty("Start by adding a subject, then write notes for it.","#subjects","Add a subject"))}
    else{var gr=h("div",{class:"grid",style:"margin-top:0"});rec.forEach(function(n){gr.append(noteCard(n))});m.append(gr)}}

  function vSubjects(m){
    m.append(h("h2",{class:"title"},["Subjects"]));
    var name=h("input",{maxlength:"40",placeholder:"e.g. Biology"}),msg=h("div",{class:"msg",role:"status"});
    var sw=h("div",{class:"sw",role:"radiogroup","aria-label":"Color"});
    COLORS.forEach(function(c,i){var r=h("input",{type:"radio",name:"col",value:c,"aria-label":"Color "+(i+1)});if(!i)r.checked=true;
      sw.append(h("label",{style:"display:block"},[r,h("span",{style:"background:"+c})]))});
    var f=h("form",{class:"card",novalidate:"",style:"max-width:480px"},[h("label",{},["Subject name",name]),h("div",{},[h("div",{style:"font-weight:500;font-size:.92rem;margin-bottom:6px"},["Color"]),sw]),h("button",{class:"btn",type:"submit"},["Add subject"]),msg]);
    f.onsubmit=function(e){e.preventDefault();var n=name.value.trim();
      if(!n){msg.textContent="Enter a subject name.";return}
      if(data.subjects.some(function(s){return s.name.toLowerCase()===n.toLowerCase()})){msg.textContent="You already have that subject.";return}
      data.subjects.push({id:uid(),name:n,color:f.querySelector("input[name=col]:checked").value});save();draw()};
    m.append(f);
    var gr=h("div",{class:"grid"});
    data.subjects.forEach(function(s){
      var cnt=data.notes.filter(function(n){return n.subjectId===s.id}).length;
      var d=h("button",{class:"btn alt sm",type:"button"},["Delete"]);
      arm(d,function(){data.subjects=data.subjects.filter(function(x){return x.id!==s.id});data.notes=data.notes.filter(function(n){return n.subjectId!==s.id});save();draw()});
      gr.append(h("div",{class:"card note",style:"border-left-color:"+s.color},[h("h3",{},[s.name]),h("p",{},[cnt+(cnt===1?" note":" notes")]),d]))});
    m.append(gr);
    if(!data.subjects.length)m.append(empty("No subjects yet. Add your first one above."))}

  function noteCard(n){
    var s=sub(n.subjectId);var d=h("button",{class:"btn alt sm",type:"button"},["Delete"]);
    arm(d,function(){data.notes=data.notes.filter(function(x){return x.id!==n.id});save();draw()});
    var c=h("article",{class:"card note",style:"border-left-color:"+(s?s.color:"var(--line)")},[tagFor(n.subjectId),h("h3",{},[n.title]),h("p",{},[n.body]),d]);return c}

  function vNotes(m){
    m.append(h("h2",{class:"title"},["Notes"]));
    if(!data.subjects.length){m.append(empty("Add a subject first so you can file your notes.","#subjects","Add a subject"));return}
    var sel=subSelect("ns"),ti=h("input",{maxlength:"80"}),bo=h("textarea"),msg=h("div",{class:"msg",role:"status"});
    var f=h("form",{class:"card",novalidate:"",style:"max-width:620px"},[h("label",{},["Subject",sel]),h("label",{},["Title",ti]),h("label",{},["Note",bo]),h("button",{class:"btn",type:"submit"},["Save note"]),msg]);
    f.onsubmit=function(e){e.preventDefault();
      if(!ti.value.trim()){msg.textContent="Give your note a title.";return}
      if(!bo.value.trim()){msg.textContent="Write something in the note.";return}
      data.notes.push({id:uid(),subjectId:sel.value,title:ti.value.trim(),body:bo.value.trim(),ts:Date.now()});save();draw()};
    m.append(f);
    var fl=h("div",{class:"row",style:"margin-top:22px",role:"group","aria-label":"Filter by subject"});
    [{id:"all",name:"All"}].concat(data.subjects).forEach(function(s){
      var b=h("button",{class:"chipbtn",type:"button","aria-pressed":String(filter===s.id)});b.textContent=s.name;
      b.onclick=function(){filter=s.id;draw()};fl.append(b)});
    m.append(fl);
    var list=data.notes.filter(function(n){return filter==="all"||n.subjectId===filter}).sort(function(a,b){return b.ts-a.ts});
    if(!list.length){m.append(empty("No notes here yet."));return}
    var gr=h("div",{class:"grid"});list.forEach(function(n){gr.append(noteCard(n))});m.append(gr)}

  function vLinks(m){
    m.append(h("h2",{class:"title"},["Useful links"]));
    var ti=h("input",{maxlength:"80",placeholder:"e.g. Khan Academy"}),ur=h("input",{type:"url",placeholder:"https://"}),sel=subSelect("ls","No subject"),msg=h("div",{class:"msg",role:"status"});
    var f=h("form",{class:"card",novalidate:"",style:"max-width:520px"},[h("label",{},["Title",ti]),h("label",{},["Link",ur]),h("label",{},["Subject (optional)",sel]),h("button",{class:"btn",type:"submit"},["Save link"]),msg]);
    f.onsubmit=function(e){e.preventDefault();var u=ur.value.trim();
      if(!ti.value.trim()){msg.textContent="Give the link a title.";return}
      if(!/^https:\/\/\S+\.\S+/.test(u)){msg.textContent="Enter a link that starts with https://";return}
      data.links.push({id:uid(),title:ti.value.trim(),url:u,subjectId:sel.value});save();draw()};
    m.append(f);
    var gr=h("div",{class:"grid"});
    data.links.forEach(function(l){
      var d=h("button",{class:"btn alt sm",type:"button"},["Delete"]);
      arm(d,function(){data.links=data.links.filter(function(x){return x.id!==l.id});save();draw()});
      var a=h("a",{href:l.url,target:"_blank",rel:"noopener noreferrer"});a.textContent=l.title;
      var u=h("p",{style:"word-break:break-all"});u.textContent=l.url.replace(/^https:\/\//,"");
      gr.append(h("div",{class:"card note",style:"border-left-color:"+(sub(l.subjectId)?sub(l.subjectId).color:"var(--line)")},[tagFor(l.subjectId),h("h3",{},[a]),u,d]))});
    m.append(gr);if(!data.links.length)m.append(empty("No links saved yet."))}

  function vTips(m){
    m.append(h("h2",{class:"title"},["Study tips"]));
    var tx=h("textarea",{maxlength:"240",placeholder:"e.g. Put your phone in another room while you study."}),msg=h("div",{class:"msg",role:"status"});
    var f=h("form",{class:"card",novalidate:"",style:"max-width:520px"},[h("label",{},["New tip",tx]),h("button",{class:"btn",type:"submit"},["Add tip"]),msg]);
    f.onsubmit=function(e){e.preventDefault();
      if(!tx.value.trim()){msg.textContent="Write your tip first.";return}
      data.tips.push({id:uid(),text:tx.value.trim()});save();draw()};
    m.append(f);
    var gr=h("div",{class:"grid"});
    data.tips.forEach(function(t){
      var d=h("button",{class:"btn alt sm",type:"button"},["Delete"]);
      arm(d,function(){data.tips=data.tips.filter(function(x){return x.id!==t.id});save();draw()});
      gr.append(h("div",{class:"card tipbox"},[h("p",{style:"margin:0 0 12px"},[t.text]),d]))});
    m.append(gr);if(!data.tips.length)m.append(empty("No tips yet. Add one above."))}

  /* ---------- browser notice (shown outside Chrome and Edge) ---------- */
  (function(){
    var ua=navigator.userAgent;
    var good=/Chrome\//.test(ua)&&!/OPR\/|Firefox\//.test(ua);
    var seen=false;try{seen=localStorage.getItem("sn_browser_note")==="1"}catch(e){}
    if(good||seen)return;
    var b=h("div",{class:"browser-note",role:"note"});
    var t=h("span");t.textContent="StudyNest works best in Google Chrome or Microsoft Edge.";
    var x=h("button",{type:"button",class:"btn alt sm"},["Got it"]);
    x.onclick=function(){b.remove();try{localStorage.setItem("sn_browser_note","1")}catch(e){}};
    b.append(t,x);document.body.insertBefore(b,root);
  })();

  window.addEventListener("hashchange",function(){if(user)draw()});
  draw();
})();