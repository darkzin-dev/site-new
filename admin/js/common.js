(function(){"use strict";var C=window.SITE_CONFIG||{};
function die(m){document.body.textContent="";var p=document.createElement("p");p.style.cssText="padding:40px;color:#e5484d;font-family:sans-serif";p.textContent=m;document.body.appendChild(p);throw new Error(m)}
if(!/^https?:\/\//.test(C.SUPABASE_URL||"")||/YOUR-/.test((C.SUPABASE_URL||"")+(C.SUPABASE_ANON_KEY||"")))die("Set SUPABASE_URL and SUPABASE_ANON_KEY in js/config.js (see SETUP.md).");
try{if(JSON.parse(atob(C.SUPABASE_ANON_KEY.split(".")[1].replace(/-/g,"+").replace(/_/g,"/"))).role==="service_role")die("service_role key detected in config.js. Remove it immediately and rotate it.")}catch(e){if(/service_role/.test(e.message))throw e}
var sb=window.supabase.createClient(C.SUPABASE_URL,C.SUPABASE_ANON_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
function h(t,p){var e=document.createElement(t);p=p||{};Object.keys(p).forEach(function(k){var v=p[k];if(k==="text")e.textContent=v;else if(k.slice(0,2)==="on")e.addEventListener(k.slice(2),v);else if(k==="value"||k==="checked"||k==="disabled")e[k]=v;else if(v!=null&&v!==false)e.setAttribute(k,v)});
 (function add(a){a.forEach(function(c){if(Array.isArray(c))add(c);else if(c!=null&&c!==false)e.appendChild(c.nodeType?c:document.createTextNode(String(c)))})})([].slice.call(arguments,2));return e}
function toast(m,err){var t=document.getElementById("toast");if(!t)return;var d=h("div",{class:err?"err":"",text:m});t.appendChild(d);setTimeout(function(){d.remove()},4500)}
window.DZ={sb:sb,h:h,toast:toast,isAdmin:function(id){return sb.from("admin_users").select("user_id").eq("user_id",id).maybeSingle().then(function(r){return !!r.data})}}})();
