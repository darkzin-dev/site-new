(async function(){"use strict";var D=DZ,sb=D.sb,h=D.h,main=document.getElementById("main"),B=["avatars","banners","projects","media"],TY=["image/jpeg","image/png","image/webp","image/gif","image/avif"];
var ses=(await sb.auth.getSession()).data.session;
if(!ses||!(await D.isAdmin(ses.user.id))){await sb.auth.signOut();location.replace("login/");return}
var aal=(await sb.auth.mfa.getAuthenticatorAssuranceLevel()).data||{};if(aal.nextLevel==="aal2"&&aal.currentLevel!=="aal2"){location.replace("login/");return}
sb.auth.onAuthStateChange(function(e){if(e==="SIGNED_OUT")location.replace("login/")});
var pub=function(b,n){return sb.storage.from(b).getPublicUrl(n).data.publicUrl},URL_RE=/^https?:\/\/\S+$/i,ok=function(r){if(r.error)throw r.error;return r.data};
async function files(){var o=[];for(var b of B){var l=ok(await sb.storage.from(b).list("",{limit:1000,sortBy:{column:"created_at",order:"desc"}}));l.filter(function(f){return f.id}).forEach(function(f){o.push({b:b,name:f.name,url:pub(b,f.name),size:(f.metadata||{}).size||0,at:f.created_at})})}return o}
async function upload(f,b){if(TY.indexOf(f.type)<0)throw new Error("Only JPG, PNG, WebP, GIF or AVIF images are allowed.");if(f.size>(b==="banners"?15:b==="avatars"?5:10)*1048576)throw new Error("File too large for "+b+".");
var n=Date.now()+"-"+f.name.replace(/\.[^.]+$/,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").slice(0,40)+"."+f.name.split(".").pop().toLowerCase().replace(/[^a-z0-9]/g,"");
var r=await sb.storage.from(b).upload(n,f,{contentType:f.type,cacheControl:"3600"});if(r.error)throw r.error;return pub(b,n)}
async function state(){var p=ok(await sb.from("projects").select("*").order("display_order").order("created_at"));var s=ok(await sb.from("site_settings").select("*").eq("id",1).maybeSingle());return{p:p,s:s}}
function refs(st,u){var o=[];st.p.forEach(function(p){if(p.cover_image_url===u||(p.image_urls||[]).indexOf(u)>-1)o.push("Project: "+p.title)});if(st.s){if(st.s.avatar_url===u)o.push("Profile picture");if(st.s.banner_url===u)o.push("Banner")}return o}
function fmt(n){return n>1048576?(n/1048576).toFixed(1)+" MB":Math.round(n/1024)+" KB"}
function busy(b,fn){return async function(){b.disabled=true;try{await fn()}catch(e){D.toast(e.message||String(e),true)}b.disabled=false}}
function fileBtn(label,b,cb){var i=h("input",{type:"file",accept:TY.join(","),style:"display:none",onchange:async function(){var f=i.files[0];if(!f)return;try{await cb(f)}catch(e){D.toast(e.message||String(e),true)}i.value=""}});return h("span",{},h("button",{type:"button",onclick:function(){i.click()},text:label}),i)}
async function picker(cb){var all=await files(),m=h("div",{class:"modal"}),g=h("div",{class:"files"});
all.forEach(function(f){g.appendChild(h("div",{class:"card"},h("img",{src:f.url,alt:f.name,onclick:function(){m.remove();cb(f.url)}}),h("div",{class:"muted",text:f.b+" / "+f.name})))});
m.appendChild(h("div",{},h("div",{class:"bar"},h("b",{text:"Choose an image"}),h("button",{onclick:function(){m.remove()},text:"Close"})),all.length?g:h("p",{class:"muted",text:"No images yet. Upload one in Media."})));document.body.appendChild(m)}

var V={};
V.overview=async function(){var st=await state(),f=await files(),pubN=st.p.filter(function(p){return p.status==="published"}).length;
return[h("h1",{text:"Overview"}),h("div",{class:"grid"},[["Projects",st.p.length],["Published",pubN],["Drafts",st.p.length-pubN],["Images",f.length+" ("+fmt(f.reduce(function(a,x){return a+x.size},0))+")"]].map(function(x){return h("div",{class:"card stat"},h("b",{text:x[1]}),h("span",{class:"muted",text:x[0]}))})),
h("div",{class:"bar"},h("a",{class:"btn pri",href:"#projects/new",text:"New project"}),h("a",{class:"btn",href:"#media",text:"Upload image"}),h("a",{class:"btn",href:"#profile",text:"Change picture"}),h("a",{class:"btn",href:"#banner",text:"Change banner"}))]};

V.projects=async function(){var st=await state(),q="",list=h("div"),drag=null;
function draw(){list.textContent="";st.p.filter(function(p){return(p.title+" "+(p.category||"")+" "+(p.tags||[]).join(" ")).toLowerCase().indexOf(q)>-1}).forEach(function(p){
 var grp=st.p.filter(function(x){return x.featured===p.featured});
 list.appendChild(h("div",{class:"row",draggable:"true",title:"Drag to reorder",ondragstart:function(){drag=p},ondragover:function(e){e.preventDefault()},ondrop:function(e){e.preventDefault();if(drag&&drag!==p&&drag.featured===p.featured)move(drag,0,grp.indexOf(p))}},p.cover_image_url?h("img",{class:"thumb",src:p.cover_image_url,alt:""}):h("div",{class:"thumb",text:p.mark||p.title.slice(0,2).toUpperCase()}),
  h("div",{class:"grow"},h("b",{text:p.title}),h("div",{class:"muted",text:(p.featured?"Featured · ":"Other · ")+(p.main_url||"no destination URL")})),
  h("span",{class:"badge "+(p.status==="published"?"pub":""),text:p.status}),
  h("button",{title:"Move up",text:"↑",disabled:grp[0]===p,onclick:function(){move(p,-1)}}),h("button",{title:"Move down",text:"↓",disabled:grp[grp.length-1]===p,onclick:function(){move(p,1)}}),
  h("a",{class:"btn",href:"#projects/"+p.id,text:"Edit"}),
  h("button",{class:"danger",text:"Delete",onclick:async function(){if(!confirm('Delete "'+p.title+'"? This cannot be undone.'))return;try{ok(await sb.from("projects").delete().eq("id",p.id).select());st.p=st.p.filter(function(x){return x!==p});draw();D.toast("Project deleted")}catch(e){D.toast(e.message,true)}}})))})}
async function move(p,d,to){var g=st.p.filter(function(x){return x.featured===p.featured}),i=g.indexOf(p);g.splice(i,1);g.splice(to!=null?to:i+d,0,p);
 try{for(var k=0;k<g.length;k++){var o=(k+1)*10;if(g[k].display_order!==o){ok(await sb.from("projects").update({display_order:o}).eq("id",g[k].id).select());g[k].display_order=o}}st.p.sort(function(a,b){return a.display_order-b.display_order});draw()}catch(e){D.toast(e.message,true)}}
draw();return[h("h1",{text:"Projects"}),h("div",{class:"bar"},h("input",{placeholder:"Search projects…",style:"max-width:280px",oninput:function(e){q=e.target.value.toLowerCase();draw()}}),h("a",{class:"btn pri",href:"#projects/new",text:"Add new project"})),list]};

V.edit=async function(id){var st=await state(),p=id==="new"?{title:"",description:"",tags:[],image_urls:[],extra_links:[],featured:false,status:"draft",display_order:(st.p.reduce(function(a,x){return Math.max(a,x.display_order)},0)+10)}:st.p.find(function(x){return x.id===id});
if(!p)return[h("p",{text:"Project not found."})];var imgs=(p.image_urls||[]).slice(),cover=p.cover_image_url||null,F={};
function inp(k,l,v,t){F[k]=h(t||"input",{value:v==null?"":v,maxlength:k==="description"?2000:k.indexOf("_url")>0?2048:null});return[h("label",{text:l}),F[k]]}
var cv=h("div"),gal=h("div",{class:"bar"});
function dc(){cv.textContent="";if(cover)cv.appendChild(h("img",{class:"prev",src:cover,alt:"Cover preview"}));gal.textContent="";imgs.forEach(function(u,i){gal.appendChild(h("div",{},h("img",{class:"thumb",src:u,alt:""}),h("button",{text:"✕",onclick:function(){imgs.splice(i,1);dc()}})))})}
dc();var st2=h("select",{value:p.status},h("option",{value:"draft",text:"Draft (hidden)"}),h("option",{value:"published",text:"Published"}));st2.value=p.status;
F.featured=h("input",{type:"checkbox",checked:p.featured});
var save=h("button",{class:"pri",text:"Save changes"});save.onclick=busy(save,async function(){
 var v=function(k){return F[k].value.trim()},u=function(k,n){var x=v(k);if(x&&!URL_RE.test(x))throw new Error(n+" must start with http:// or https://");return x||null};
 if(!v("title"))throw new Error("Title is required");
 var extra=v("extra").split("\n").map(function(l){return l.trim()}).filter(Boolean).map(function(l){var a=l.split("|");var lb=a[0].trim(),ur=(a[1]||"").trim();if(!URL_RE.test(ur))throw new Error('Extra link "'+l+'" needs the form: Label | https://…');return{label:lb,url:ur}});
 var row={title:v("title"),mark:v("mark")||null,description:v("description"),category:v("category")||null,tags:v("tags").split(",").map(function(t){return t.trim()}).filter(Boolean),featured:F.featured.checked,status:st2.value,display_order:parseInt(v("display_order"),10)||0,
  main_url:u("main_url","Main URL"),github_url:u("github_url","GitHub URL"),live_demo_url:u("live_demo_url","Live demo URL"),extra_links:extra,cover_image_url:cover,image_urls:imgs};
 ok(await (id==="new"?sb.from("projects").insert(row):sb.from("projects").update(row).eq("id",id)).select());D.toast("Saved");location.hash="#projects"});
var pf=function(b,t){return h("div",{class:"bar"},fileBtn("Upload new",b,async function(f){t(await upload(f,"projects"));D.toast("Uploaded")}),h("button",{type:"button",text:"Choose existing",onclick:function(){picker(t)}}))};
var pvw=h("div",{class:"card",style:"margin-bottom:12px"});function up(){pvw.textContent="";pvw.appendChild(h("div",{class:"muted",text:"Live preview ("+(F.featured.checked?"featured card":"other-projects card")+")"}));pvw.appendChild(h("b",{text:F.title.value||"Untitled"}));pvw.appendChild(h("div",{class:"muted",text:(F.featured.checked?[(F.tags.value.split(",")[0]||"").trim(),F.category.value.trim()]:[F.category.value.trim()]).filter(Boolean).join(" · ")}));pvw.appendChild(h("p",{class:"muted",text:F.description.value}))}
var out=[h("h1",{text:id==="new"?"New project":"Edit project"}),pvw,h("div",{class:"card"},
 inp("title","Title *",p.title),inp("mark","Initials (max 3)",p.mark),inp("description","Description",p.description,"textarea"),inp("category","Category",p.category),inp("tags","Tags (comma separated)",(p.tags||[]).join(", ")),
 h("label",{},F.featured," Show in Featured section"),h("label",{text:"Status"}),st2,inp("display_order","Display order",p.display_order,"input"),
 inp("main_url","Main destination URL (where the card sends visitors)",p.main_url),inp("github_url","GitHub URL",p.github_url),inp("live_demo_url","Live demo URL",p.live_demo_url),
 inp("extra","Additional links (one per line: Label | https://…)",(p.extra_links||[]).map(function(l){return l.label+" | "+l.url}).join("\n"),"textarea"),
 h("label",{text:"Cover image"}),cv,pf("projects",function(u){cover=u;dc()}),cover?h("button",{text:"Remove cover",onclick:function(){cover=null;dc()}}):null,
 h("label",{text:"Additional images"}),gal,pf("projects",function(u){imgs.push(u);dc()}),
 h("div",{class:"bar"},save,h("a",{class:"btn",href:"#projects",text:"Cancel"})))];["title","description","category","tags"].forEach(function(k){F[k].addEventListener("input",up)});F.featured.addEventListener("change",up);up();return out};

V.media=async function(){var st=await state(),all=await files(),bk="all",q="",box=h("div",{class:"files"}),sel=h("select",{onchange:function(e){bk=e.target.value;draw()}},h("option",{value:"all",text:"All buckets"}),B.map(function(b){return h("option",{value:b,text:b})}));
function draw(){box.textContent="";all.filter(function(f){return(bk==="all"||f.b===bk)&&f.name.indexOf(q)>-1}).forEach(function(f){var r=refs(st,f.url);
 box.appendChild(h("div",{class:"card"},h("img",{src:f.url,alt:f.name}),h("div",{class:"muted",style:"word-break:break-all",text:f.name}),h("div",{class:"muted",text:f.b+" · "+fmt(f.size)+" · "+(f.at||"").slice(0,10)}),h("div",{class:"muted",text:r.length?"Used ("+r.length+")":"Unused"}),
 h("div",{class:"bar"},h("button",{text:"Copy URL",onclick:function(){navigator.clipboard.writeText(f.url);D.toast("URL copied")}}),
 fileBtn("Replace",f.b,async function(x){if(x.type!==(await fetch(f.url,{method:"HEAD"}).then(function(r){return r.headers.get("content-type")}).catch(function(){return x.type})))throw new Error("Replacement must be the same image type.");var r=await sb.storage.from(f.b).update(f.name,x,{contentType:x.type,cacheControl:"3600"});if(r.error)throw r.error;D.toast("Replaced (CDN may cache up to 1h)")}),
 h("button",{class:"danger",text:"Delete",onclick:async function(){var rr=refs(st,f.url);if(!confirm(rr.length?"This image is used by:\n- "+rr.join("\n- ")+"\n\nDelete anyway? Those references will be cleared.":"Delete "+f.name+"?"))return;
  try{var d=ok(await sb.storage.from(f.b).remove([f.name]));if(!d.length)throw new Error("Nothing deleted (permission denied?)");
   for(var p of st.p){if(p.cover_image_url===f.url||(p.image_urls||[]).indexOf(f.url)>-1)ok(await sb.from("projects").update({cover_image_url:p.cover_image_url===f.url?null:p.cover_image_url,image_urls:(p.image_urls||[]).filter(function(u){return u!==f.url})}).eq("id",p.id).select())}
   if(st.s&&(st.s.avatar_url===f.url||st.s.banner_url===f.url))ok(await sb.from("site_settings").update({avatar_url:st.s.avatar_url===f.url?null:st.s.avatar_url,banner_url:st.s.banner_url===f.url?null:st.s.banner_url}).eq("id",1).select());
   D.toast("Deleted");route()}catch(e){D.toast(e.message,true)}}}))))})}
draw();var ub=h("select",{},B.map(function(b){return h("option",{value:b,text:b})}));
return[h("h1",{text:"Media library"}),h("div",{class:"bar"},sel,h("input",{placeholder:"Filter by filename",style:"max-width:220px",oninput:function(e){q=e.target.value.toLowerCase();draw()}}),ub,fileBtn("Upload image",null,async function(f){await upload(f,ub.value);D.toast("Uploaded");route()})),all.length?box:h("p",{class:"muted",text:"No images uploaded yet."})]};

function imgPage(key,bucket,title){return async function(){var st=await state(),s=st.s||{},cur=s[key]||null,staged=null,pv=h("img",{class:"prev",alt:title+" preview"}),note=h("p",{class:"muted"}),sv=h("button",{class:"pri",text:"Publish",disabled:true});
function dr(){var u=staged&&staged.url||cur;if(u)pv.src=u;pv.style.display=u?"block":"none";note.textContent=staged?"Previewing unsaved change":cur?"Current "+title.toLowerCase():"No image set (site uses the default asset)";sv.disabled=!staged}
async function put(u){ok(await sb.from("site_settings").update({[key]:u}).eq("id",1).select());cur=u;staged=null;dr();D.toast("Saved. The public site is updated")}
sv.onclick=busy(sv,async function(){var u=staged.url;if(staged.file)u=await upload(staged.file,bucket);await put(u)});dr();
return[h("h1",{text:title}),pv,note,h("div",{class:"bar"},fileBtn("Upload new",bucket,async function(f){if(TY.indexOf(f.type)<0)throw new Error("Unsupported image type");staged={file:f,url:URL.createObjectURL(f)};dr()}),h("button",{text:"Choose existing",onclick:function(){picker(function(u){staged={url:u};dr()})}}),sv,
 h("button",{class:"danger",text:"Remove current",onclick:function(){if(cur&&confirm("Remove the current image? The file stays in the media library."))put(null).catch(function(e){D.toast(e.message,true)})}}))]}}
V.banner=imgPage("banner_url","banners","Banner");
var avatar=imgPage("avatar_url","avatars","Profile picture");
V.profile=async function(){var st=await state(),s=st.s||{},F={};var fld=function(k,l,v,t){F[k]=h(t||"input",{value:v});return[h("label",{text:l}),F[k]]};
var sv=h("button",{class:"pri",text:"Save profile text"});sv.onclick=busy(sv,async function(){var n=F.n.value.trim();if(!n)throw new Error("Name is required");ok(await sb.from("site_settings").update({site_name:n,badge_text:F.b.value.trim()||null,roles:F.r.value.split(",").map(function(x){return x.trim()}).filter(Boolean),bio:F.o.value.split("\n").map(function(x){return x.trim()}).filter(Boolean)}).eq("id",1).select());D.toast("Saved")});
return(await avatar()).concat([h("h2",{text:"Identity"}),h("div",{class:"card"},fld("n","Website name",s.site_name||""),fld("b","Badge text",s.badge_text||""),fld("r","Roles (comma separated)",(s.roles||[]).join(", ")),fld("o","Bio (one paragraph per line)",(s.bio||[]).join("\n"),"textarea"),h("div",{class:"bar"},sv))])};
V.settings=async function(){var st=await state(),s=st.s||{},meta=h("textarea",{value:s.meta_description||""}),ln=h("textarea",{value:(s.social_links||[]).map(function(l){return[l.icon||"link",l.label,l.description||"",l.url].join(" | ")}).join("\n"),style:"min-height:160px"});
var sv=h("button",{class:"pri",text:"Save"});sv.onclick=busy(sv,async function(){var links=ln.value.split("\n").map(function(l){return l.trim()}).filter(Boolean).map(function(l){var a=l.split("|").map(function(x){return x.trim()});if(a.length<4||!/^(https?:\/\/|mailto:)\S+$/i.test(a[3]))throw new Error('Bad link line: "'+l+'"');return{icon:a[0],label:a[1],description:a[2],url:a[3]}});
ok(await sb.from("site_settings").update({meta_description:meta.value.trim()||null,social_links:links}).eq("id",1).select());D.toast("Saved")});
return[h("h1",{text:"Site settings"}),h("div",{class:"card"},h("label",{text:"Meta description (SEO)"}),meta,h("label",{text:"Social links — one per line: icon | label | description | url (icons: discord, github, email, link)"}),ln,h("div",{class:"bar"},sv))]};
V.account=async function(){var u=ses.user,pw=h("input",{type:"password",autocomplete:"new-password",placeholder:"New password (min 10 chars)"}),b=h("button",{text:"Change password"});
b.onclick=busy(b,async function(){if(pw.value.length<10)throw new Error("Use at least 10 characters");var r=await sb.auth.updateUser({password:pw.value});if(r.error)throw r.error;pw.value="";D.toast("Password updated")});
var lo=h("button",{class:"danger",text:"Log out",onclick:function(){sb.auth.signOut()}});
return[h("h1",{text:"Account"}),h("div",{class:"card"},h("p",{text:"Email: "+u.email}),h("p",{text:"Role: Administrator (verified against admin_users)"}),h("p",{class:"muted",text:"User ID: "+u.id}),h("p",{class:"muted",text:"Last sign-in: "+(u.last_sign_in_at||"")}),h("p",{class:"muted",text:"Session expires: "+(ses.expires_at?new Date(ses.expires_at*1000).toLocaleString():"")+" (auto-refreshed)"})),
h("h2",{text:"Password"}),h("div",{class:"card"},pw,h("div",{class:"bar"},b)),h("div",{class:"bar"},lo,h("button",{text:"Sign out other devices",onclick:function(){sb.auth.signOut({scope:"others"}).then(function(){D.toast("Other sessions signed out")})}}))]};

var acc=V.account;
V.account=async function(){var base=await acc(),box=h("div",{class:"card"}),f=((await sb.auth.mfa.listFactors()).data||{}).totp||[];
 if(f.length){box.appendChild(h("p",{text:"2FA is ON (authenticator app)."}));box.appendChild(h("button",{class:"danger",text:"Disable 2FA",onclick:async function(){if(!confirm("Disable two-factor authentication?"))return;var r=await sb.auth.mfa.unenroll({factorId:f[0].id});if(r.error)return D.toast(r.error.message,true);D.toast("2FA disabled");route()}}))}
 else{box.appendChild(h("p",{class:"muted",text:"Protect the dashboard with an authenticator app (Google Authenticator, Authy, 1Password...)."}));
  box.appendChild(h("button",{class:"pri",text:"Enable 2FA",onclick:async function(){var r=await sb.auth.mfa.enroll({factorType:"totp"});if(r.error)return D.toast(r.error.message,true);var d=r.data,c=h("input",{placeholder:"6-digit code",inputmode:"numeric",maxlength:"6"});
   box.textContent="";box.appendChild(h("p",{text:"Scan this QR code with your authenticator app, then enter the code it shows."}));box.appendChild(h("img",{class:"prev",src:d.totp.qr_code,alt:"2FA QR code",style:"background:#fff;padding:8px"}));box.appendChild(h("p",{class:"muted",text:"Or enter this key manually: "+d.totp.secret}));box.appendChild(c);
   box.appendChild(h("div",{class:"bar"},h("button",{class:"pri",text:"Verify and enable",onclick:async function(){var v=await sb.auth.mfa.challengeAndVerify({factorId:d.id,code:c.value.trim()});if(v.error)return D.toast("Wrong code, try again",true);D.toast("2FA enabled");location.reload()}})))}}))}
 base.splice(base.length-1,0,h("h2",{text:"Two-factor authentication"}),box);return base};
async function route(){var a=(location.hash||"#overview").slice(1).split("/"),k=a[0]==="projects"&&a[1]?"edit":a[0];
document.querySelectorAll("#nav a").forEach(function(l){l.classList.toggle("on",l.getAttribute("href")==="#"+a[0])});main.textContent="Loading…";
try{var c=await (V[k]||V.overview)(a[1]);main.textContent="";c.forEach(function(n){main.appendChild(n)})}catch(e){main.textContent="";main.appendChild(h("p",{class:"err-msg",text:"Error: "+(e.message||e)}))}}
window.addEventListener("hashchange",route);route()})();
