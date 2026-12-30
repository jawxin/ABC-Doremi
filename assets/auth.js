/* Student sign-in + data loading from Supabase (row-level security decides what each user can see). */
(function () {
  var SUPABASE_URL = "https://xgtknyheypbnplhpxxrh.supabase.co";
  var SUPABASE_KEY = "sb_publishable_XEO9EGuQ5zpmWuDoFqwefg_iGlETPrp";
  var mode = window.AUTH_MODE || "student";

  if (!window.supabase || !window.supabase.createClient) {
    console.error("supabase-js not loaded");
    return;
  }
  var sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  window.supabaseClient = sb;

  function $(id) { return document.getElementById(id); }

  function showLogin(message) {
    var ov = $("auth-overlay");
    if (!ov) {
      ov = document.createElement("div");
      ov.id = "auth-overlay";
      ov.className = "auth-overlay";
      ov.innerHTML = '<div class="auth-card">' +
        '<div class="auth-kicker">Student Case Dashboard</div>' +
        '<h2>' + (mode === "admin" ? "Advisor sign in" : "Sign in") + '</h2>' +
        '<p class="auth-sub">' + (mode === "admin"
          ? "Use your advisor email and password to see every student dashboard."
          : "Use your email and password to open your dashboard.") + '</p>' +
        '<form id="auth-form">' +
          '<label>Email<input id="auth-email" type="email" autocomplete="username" required></label>' +
          '<label>Password<input id="auth-password" type="password" autocomplete="current-password" required></label>' +
          '<div id="auth-error" class="auth-error"></div>' +
          '<button type="submit" id="auth-submit" class="btn auth-btn">Sign in</button>' +
        '</form>' +
        '<p class="auth-foot">Forgot your password? Contact your case manager.</p>' +
        '</div>';
      document.body.appendChild(ov);
      $("auth-form").addEventListener("submit", submit);
    }
    if (message) $("auth-error").textContent = message;
    var emailBox = $("auth-email");
    if (emailBox) setTimeout(function () { emailBox.focus(); }, 60);
  }

  function hideLogin() {
    var ov = $("auth-overlay");
    if (ov) ov.remove();
  }

  function submit(ev) {
    ev.preventDefault();
    var email = ($("auth-email").value || "").trim().toLowerCase();
    var pass = $("auth-password").value || "";
    $("auth-error").textContent = "";
    $("auth-submit").disabled = true;
    $("auth-submit").textContent = "Signing in…";
    sb.auth.signInWithPassword({ email: email, password: pass }).then(function (res) {
      if (res.error) {
        $("auth-submit").disabled = false;
        $("auth-submit").textContent = "Sign in";
        $("auth-error").textContent = res.error.message || "Could not sign in.";
        return;
      }
      hideLogin();
      onSignedIn(res.data.user);
    }).catch(function (e) {
      $("auth-submit").disabled = false;
      $("auth-submit").textContent = "Sign in";
      $("auth-error").textContent = String((e && e.message) || e);
    });
  }

  function loadAllStudents() {
    return sb.from("students").select("email,name,is_advisor,data").order("name").then(function (res) {
      if (res.error) throw res.error;
      var rows = res.data || [];
      return rows.filter(function (r) {
        return r.data && !r.is_advisor && Object.keys(r.data).length;
      }).map(function (r) { var d = r.data; d.__email = r.email; return d; });
    });
  }

  function adminHours(list) {
    if (list.length) {
      if (window.initAdvisorHours) window.initAdvisorHours(list[0].__email, list[0]);
      if (window.initAdvisorExtras) window.initAdvisorExtras(list[0].__email, list[0]);
      if (window.initTranscriptView) window.initTranscriptView("admin", list[0].__email, list[0]);
      if (window.initWording) window.initWording(list[0].uiText || {});
      if (window.initWordingAdmin) window.initWordingAdmin(list[0].__email, list[0]);
      if (window.initMilestoneAdmin) window.initMilestoneAdmin(list[0].__email, list[0]);
    }
    var sel = $("student-select");
    if (sel) {
      sel.addEventListener("change", function () {
        var d = list[Number(sel.value)];
        if (d) {
          if (window.initAdvisorHours) window.initAdvisorHours(d.__email, d);
          if (window.initAdvisorExtras) window.initAdvisorExtras(d.__email, d);
          if (window.initTranscriptView) window.initTranscriptView("admin", d.__email, d);
          if (window.initWording) window.initWording(d.uiText || {});
          if (window.initWordingAdmin) window.initWordingAdmin(d.__email, d);
          if (window.initMilestoneAdmin) window.initMilestoneAdmin(d.__email, d);
        }
      });
    }
  }

  function onSignedIn(user) {
    if (!user) { showLogin(); return; }
    var email = (user.email || "").toLowerCase();
    if (mode === "admin") {
      sb.from("students").select("is_advisor").ilike("email", email).maybeSingle().then(function (r0) {
        if (!r0.data || !r0.data.is_advisor) {
          showLogin("This account is not an advisor account — sign in with the advisor email.");
          sb.auth.signOut();
          return;
        }
        return loadAllStudents().then(function (list) {
          if (list.length) { window.caseBoot(list); adminHours(list); }
          else showLogin("No student dashboards are visible to this account.");
        });
      }).catch(function (e) {
        showLogin("Could not load students: " + (e.message || e));
      });
      return;
    }
    if (mode === "parent") {
      sb.from("parents").select("student_email").ilike("email", email).maybeSingle().then(function (res) {
        if (res.error || !res.data) { showLogin("No student is linked to this parent account."); return; }
        var st = res.data.student_email;
        sb.from("students").select("data").ilike("email", st).maybeSingle().then(function (r2) {
          if (!r2.data || !r2.data.data) { showLogin("No dashboard found for this account."); return; }
          window.caseBoot([r2.data.data]);
          if (window.initParentView) window.initParentView(st, r2.data.data);
          if (window.initTranscriptView) window.initTranscriptView("parent", st, r2.data.data);
          if (window.initWording) window.initWording(r2.data.data.uiText || {});
        });
      }).catch(function (e) { showLogin("Could not load the dashboard: " + (e.message || e)); });
      return;
    }
    sb.from("students").select("id,email,name,is_advisor,data").ilike("email", email).maybeSingle().then(function (res) {
      if (res.error) { showLogin(res.error.message || "Could not load your dashboard."); return; }
      var row = res.data;
      if (!row) {
        showLogin("No dashboard is linked to " + email + ". Contact your case manager.");
        return;
      }
      var ownerId = window.PAGE_OWNER_ID || "";
      if (row.is_advisor) {
        if (ownerId) {
          sb.from("students").select("email,data").eq("id", ownerId).maybeSingle().then(function (ro) {
            if (!ro.data || !ro.data.data) { showLogin("No dashboard is linked to this page."); return; }
            var ownerEmail = ro.data.email || "";
            window.caseBoot([ro.data.data]);
            if (window.initHours) window.initHours(ownerEmail, ro.data.data);
            if (window.initStudentExtras) window.initStudentExtras(ownerEmail, ro.data.data);
            if (window.initTranscriptView) window.initTranscriptView("student", ownerEmail, ro.data.data);
            if (window.initWording) window.initWording(ro.data.data.uiText || {});
          }).catch(function (e) { showLogin("Could not load this dashboard: " + (e.message || e)); });
          return;
        }
        loadAllStudents().then(function (list) {
          window.caseBoot(list.length ? list : [row.data]);
        }).catch(function () { window.caseBoot([row.data]); });
        return;
      }
      if (ownerId && row.id !== ownerId) {
        showLogin("This page belongs to another student. Sign in with the account issued for this dashboard.");
        sb.auth.signOut();
        return;
      }
      window.caseBoot([row.data]);
      if (window.initHours) window.initHours(email, row.data);
      if (window.initStudentExtras) window.initStudentExtras(email, row.data);
      if (window.initTranscriptView) window.initTranscriptView("student", email, row.data);
      if (window.initWording) window.initWording(row.data.uiText || {});
    }).catch(function (e) {
      showLogin("Could not load your dashboard: " + (e.message || e));
    });
  }

  function addSignOut() {
    if ($("auth-signout")) return;
    var host = document.querySelector(".data-actions");
    if (!host) return;
    var btn = document.createElement("button");
    btn.id = "auth-signout";
    btn.type = "button";
    btn.className = "auth-signout";
    btn.textContent = "Sign out";
    btn.addEventListener("click", function () {
      sb.auth.signOut().then(function () { location.reload(); });
    });
    host.insertBefore(btn, host.firstChild);
  }

  function init() {
    document.body.classList.add("auth-mode");
    document.querySelectorAll(".data-actions label.btn").forEach(function (x) { x.style.display = "none"; });
    addSignOut();
    sb.auth.getSession().then(function (res) {
      if (res.data && res.data.session) {
        onSignedIn(res.data.session.user);
      } else {
        showLogin();
      }
    }).catch(function () { showLogin(); });
    sb.auth.onAuthStateChange(function (event) {
      if (event === "SIGNED_OUT") {
        if (!$("auth-overlay")) showLogin();
        addSignOut();
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
