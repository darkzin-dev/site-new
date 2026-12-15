/* Loads public content from Supabase (read-only REST, no SDK). Cached in localStorage for instant repeat paints. */
(function () {
  "use strict";
  var C = window.SITE_CONFIG || {}, KEY = "dz:cache:v1", FB = { avatar: "assets/pfp.jpg", banner: "assets/header_loop.gif" };
  var $ = function (s) { return document.querySelector(s); };
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function ok(u, mail) { try { var p = new URL(u, location.href).protocol; return p === "https:" || p === "http:" || (mail && p === "mailto:"); } catch (e) { return false; } }
  function get(p) {
    var k = C.SUPABASE_ANON_KEY, h = { apikey: k, Accept: "application/json" };
    if (/^eyJ/.test(k)) h.Authorization = "Bearer " + k;
    return fetch(C.SUPABASE_URL.replace(/\/$/, "") + "/rest/v1/" + p, { headers: h }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); });
  }
  var configured = /^https?:\/\//.test(C.SUPABASE_URL || "") && !/YOUR-/.test((C.SUPABASE_URL || "") + (C.SUPABASE_ANON_KEY || ""));
  var icons = {}; document.querySelectorAll("#contact-links [data-icon]").forEach(function (a) { icons[a.dataset.icon] = a.querySelector(".link-icon"); });

  function setImgs(s) {
    document.querySelectorAll("[data-img]").forEach(function (img) {
      var t = img.dataset.img, u = s && s[t + "_url"], fb = FB[t];
      img.onerror = function () { img.onerror = null; img.src = fb; };
      var n = u && ok(u) ? u : fb; if (img.getAttribute("src") !== n) img.src = n;
    });
  }
  function settings(s) {
    setImgs(s); if (!s) return;
    if (s.site_name) { $("#site-name").textContent = s.site_name; $("#footer-name").textContent = s.site_name; document.title = s.site_name + " — Portfolio"; }
    if (s.badge_text) $("#site-badge").textContent = s.badge_text;
    if (s.roles && s.roles.length) { var r = $("#site-roles"); r.textContent = ""; s.roles.forEach(function (x) { r.appendChild(el("span", "", x)); }); }
    if (s.bio && s.bio.length) { var b = $("#site-bio"); b.textContent = ""; s.bio.forEach(function (x) { b.appendChild(el("p", "", x)); }); }
    if (s.meta_description) { var m = $('meta[name="description"]'); if (m) m.content = s.meta_description; }
    if (s.social_links && s.social_links.length) {
      var box = $("#contact-links"); box.textContent = "";
      s.social_links.forEach(function (l) {
        if (!ok(l.url, true)) return;
        var a = el("a", "link-card"); a.href = l.url; if (l.url.indexOf("mailto:") !== 0) { a.target = "_blank"; a.rel = "noopener noreferrer"; }
        var ic = icons[l.icon] ? icons[l.icon].cloneNode(true) : el("span", "link-icon", (l.label || "?").charAt(0));
        var cp = el("div", "link-copy"); cp.appendChild(el("div", "link-name", l.label)); cp.appendChild(el("div", "link-desc", l.description || ""));
        a.appendChild(ic); a.appendChild(cp); a.appendChild(el("span", "arrow", "↗")); box.appendChild(a);
      });
    }
  }
  function card(p, feat) {
    var u = p.main_url || p.live_demo_url || p.github_url, good = u && ok(u), a = el("a", feat ? "project" : "link-card");
    a.href = good ? u : "#"; if (good) { a.target = "_blank"; a.rel = "noopener noreferrer"; }
    var mark = (p.cover_image_url && ok(p.cover_image_url)) ? (function () { var i = el("img"); i.src = p.cover_image_url; i.alt = ""; i.loading = "lazy"; return i; })() : null;
    var markText = p.mark || (p.title || "?").slice(0, 2).toUpperCase();
    if (feat) {
      var top = el("div", "project-top"), mk = el("div", "project-mark"); if (mark) mk.appendChild(mark); else mk.textContent = markText;
      top.appendChild(mk); top.appendChild(el("span", "project-type", [(p.tags || [])[0], p.category].filter(Boolean).join(" · ")));
      a.appendChild(top); a.appendChild(el("h3", "", p.title)); a.appendChild(el("p", "", p.description || ""));
    } else {
      var ic = el("div", "link-icon"); if (mark) ic.appendChild(mark); else ic.textContent = markText;
      var cp = el("div", "link-copy"), nm = el("div", "link-name"); nm.appendChild(document.createTextNode(p.title + " "));
      if (p.category) nm.appendChild(el("span", "link-type", p.category));
      cp.appendChild(nm); cp.appendChild(el("div", "link-desc", p.description || ""));
      a.appendChild(ic); a.appendChild(cp); a.appendChild(el("span", "arrow", "↗"));
    }
    return a;
  }
  function projects(list) {
    [["featured", true], ["other", false]].forEach(function (g) {
      var box = $("#" + g[0] + "-projects"), sec = $("#" + g[0] + "-section"), items = list.filter(function (p) { return !!p.featured === g[1]; });
      box.textContent = ""; box.removeAttribute("aria-busy"); sec.hidden = !items.length;
      $("#" + g[0] + "-count").textContent = items.length;
      items.forEach(function (p) { box.appendChild(card(p, g[1])); });
    });
  }
  function fail() {
    [$("#featured-projects"), $("#other-projects")].forEach(function (b, i) {
      b.textContent = ""; b.removeAttribute("aria-busy");
      if (i) return;
      var s = el("div", "state", "Couldn't load projects."), btn = el("button", "", "Retry"); btn.type = "button"; btn.onclick = load; s.appendChild(btn); b.appendChild(s);
    });
    $("#other-section").hidden = true;
  }
  function load() {
    if (!configured) { settings(null); fail(); return; }
    Promise.all([
      get("site_settings?select=*&id=eq.1"),
      get("projects?select=id,title,description,mark,category,tags,cover_image_url,main_url,github_url,live_demo_url,featured,display_order&status=eq.published&order=display_order.asc,created_at.asc")
    ]).then(function (r) {
      var d = { s: r[0][0] || null, p: r[1] }; settings(d.s); projects(d.p);
      try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {}
    }).catch(function (e) { console.warn("Content load failed", e); if (!$("#featured-projects").children.length || $(".sk")) fail(); settings(null); });
  }
  try { var c = JSON.parse(localStorage.getItem(KEY)); if (c && c.p) { settings(c.s); projects(c.p); } } catch (e) {}
  load();
})();
