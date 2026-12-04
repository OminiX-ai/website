(() => {
  "use strict";

  // 0. Active locale detection ("en" | "zh", extensible via window.OASP_I18N)
  const rawLang = (document.documentElement.getAttribute("lang") || "en").toLowerCase();
  const locale = rawLang.startsWith("zh") ? "zh" : "en";
  const I18N = window.OASP_I18N || {};
  const dict = I18N[locale] || I18N.en || { ui: {} };
  const ui = dict.ui || {};

  // Handle ?lang=zh / ?lang=en deep-link switching if someone shares a query link
  try {
    const params = new URLSearchParams(window.location.search);
    const qLang = (params.get("lang") || "").toLowerCase();
    if (qLang === "zh" && locale !== "zh") {
      const target = document.querySelector('[data-lang-link][hreflang^="zh"]');
      if (target) window.location.replace(target.getAttribute("href") + window.location.hash);
    } else if (qLang === "en" && locale !== "en") {
      const target = document.querySelector('[data-lang-link][hreflang="en"]');
      if (target) window.location.replace(target.getAttribute("href") + window.location.hash);
    }
  } catch {
    // ignore URLSearchParams errors on restricted contexts
  }

  // Preserve current #section hash when clicking EN | 中文 switch
  document.querySelectorAll("[data-lang-link]").forEach((link) => {
    link.addEventListener("click", () => {
      try {
        const targetLang = (link.getAttribute("hreflang") || "").toLowerCase().startsWith("zh") ? "zh" : "en";
        localStorage.setItem("oasp-lang", targetLang);
      } catch {}
      if (window.location.hash) {
        const base = (link.getAttribute("href") || "").split("#")[0];
        link.setAttribute("href", base + window.location.hash);
      }
    });
  });

  // 1. Theme persistence
  const root = document.documentElement;
  try {
    const savedTheme = localStorage.getItem("oasp-theme");
    if (savedTheme === "light" || savedTheme === "dark") {
      root.setAttribute("data-theme", savedTheme);
    }
  } catch {}
  document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
    const syncLabel = () => {
      const isLight = root.getAttribute("data-theme") === "light";
      btn.textContent = isLight ? (ui.themeDark || "Dark") : (ui.themeLight || "Light");
      btn.setAttribute(
        "aria-label",
        isLight ? (ui.themeToDark || "Switch to dark theme") : (ui.themeToLight || "Switch to light theme")
      );
    };
    syncLabel();
    btn.addEventListener("click", () => {
      const next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
      root.setAttribute("data-theme", next);
      try {
        localStorage.setItem("oasp-theme", next);
      } catch {}
      syncLabel();
    });
  });

  // 2. JSON syntax highlighter (safe HTML escaping first)
  function escapeHtml(str) {
    return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  function highlightJson(obj) {
    const raw = typeof obj === "string" ? obj : JSON.stringify(obj, null, 2);
    const escaped = escapeHtml(raw);
    return escaped.replace(
      /("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)/g,
      (match) => {
        let cls = "jn";
        if (/^"/.test(match)) {
          cls = /:$/.test(match) ? "jk" : "js";
        } else if (/true|false|null/.test(match)) {
          cls = "jb";
        }
        return `<span class="${cls}">${match}</span>`;
      }
    );
  }

  // Apply syntax highlighting to any static [data-json] pre blocks
  document.querySelectorAll("pre[data-json]").forEach((pre) => {
    const raw = pre.textContent.trim();
    pre.dataset.raw = raw;
    pre.innerHTML = highlightJson(raw);
  });

  // 3. Copy buttons
  function bindCopyButtons(scope = document) {
    scope.querySelectorAll(".copy-btn").forEach((btn) => {
      if (btn.dataset.bound) return;
      btn.dataset.bound = "1";
      btn.addEventListener("click", async () => {
        const wrap = btn.closest(".code-wrap");
        const pre = wrap && wrap.querySelector("pre");
        if (!pre) return;
        const text = pre.dataset.raw || pre.textContent;
        const orig = btn.textContent;
        try {
          await navigator.clipboard.writeText(text);
          btn.textContent = ui.copied || "Copied";
          btn.classList.add("copied");
          setTimeout(() => {
            btn.textContent = orig;
            btn.classList.remove("copied");
          }, 1400);
        } catch {
          btn.textContent = ui.copyFailed || "Copy failed";
        }
      });
    });
  }
  bindCopyButtons();

  // 4. Interactive Wire Explorer on index.html
  const explorer = document.getElementById("wire-explorer");
  if (explorer && window.OASP_DATA) {
    const tabsEl = explorer.querySelector("[data-wire-tabs]");
    const titleEl = explorer.querySelector("[data-wire-title]");
    const summaryEl = explorer.querySelector("[data-wire-summary]");
    const reqEl = explorer.querySelector("[data-wire-req]");
    const resEl = explorer.querySelector("[data-wire-res]");
    const examples = window.OASP_DATA.wireExamples;
    const wireLoc = dict.wireExamples || {};

    function renderWire(id) {
      const ex = examples.find((e) => e.id === id) || examples[0];
      const loc = wireLoc[ex.id] || {};
      tabsEl.querySelectorAll("button").forEach((b) => {
        b.setAttribute("aria-selected", String(b.dataset.id === ex.id));
      });
      titleEl.textContent = loc.title || ex.title;
      summaryEl.textContent = loc.summary || ex.summary;
      const reqStr = JSON.stringify(ex.request, null, 2);
      const resStr = JSON.stringify(ex.response, null, 2);
      reqEl.dataset.raw = reqStr;
      reqEl.innerHTML = highlightJson(reqStr);
      resEl.dataset.raw = resStr;
      resEl.innerHTML = highlightJson(resStr);
    }

    tabsEl.innerHTML = examples
      .map(
        (ex, i) =>
          `<button type="button" role="tab" data-id="${ex.id}" aria-selected="${i === 0}">${escapeHtml(ex.label)}</button>`
      )
      .join("");
    tabsEl.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-id]");
      if (btn) renderWire(btn.dataset.id);
    });
    renderWire(examples[0].id);
  }

  // 5. Interactive OASP Scheduler & Ceiling Simulator on index.html
  const sim = document.getElementById("sched-sim");
  if (sim) {
    const CLASS_DEFAULTS = {
      interactive: { prio: 220, rank: 4, preemptible: false },
      control: { prio: 190, rank: 3, preemptible: false },
      agent: { prio: 140, rank: 2, preemptible: false },
      batch: { prio: 80, rank: 1, preemptible: true },
      background: { prio: 20, rank: 0, preemptible: true }
    };
    const clsEl = sim.querySelector("#sim-class");
    const prioEl = sim.querySelector("#sim-prio");
    const ceilEl = sim.querySelector("#sim-ceiling");
    const waitEl = sim.querySelector("#sim-wait");
    const ttftEl = sim.querySelector("#sim-ttft");
    const estEl = sim.querySelector("#sim-est");
    const policyEl = sim.querySelector("#sim-policy");
    const stragEl = sim.querySelector("#sim-straggler");

    clsEl.addEventListener("change", () => {
      prioEl.value = CLASS_DEFAULTS[clsEl.value].prio;
      updateSim();
    });

    function updateSim() {
      const reqClass = clsEl.value;
      const reqPrio = Math.max(0, Math.min(255, Number(prioEl.value) || 0));
      const ceilingPrio = Math.max(0, Math.min(255, Number(ceilEl.value) || 255));
      const waitS = Math.max(0, Number(waitEl.value) || 0);
      const ttftDeadline = Math.max(0, Number(ttftEl.value) || 0);
      const estTtft = Math.max(0, Number(estEl.value) || 0);
      const policy = policyEl.value;
      const straggler = stragEl.checked;

      const clamped = reqPrio > ceilingPrio;
      const basePrio = Math.min(reqPrio, ceilingPrio);
      const aging = Math.floor(waitS * 2);
      const stragBoost = straggler ? 25 : 0;
      const slackBoost = ttftDeadline > 0 && estTtft > 0 && ttftDeadline - estTtft <= 500 && ttftDeadline >= estTtft ? 20 : 0;
      const starvationTriggered = waitS >= 10 && basePrio < 200;
      const cap = basePrio >= 200 || starvationTriggered ? 255 : 199;
      const effPrio = starvationTriggered ? 255 : Math.min(cap, basePrio + aging + stragBoost + slackBoost);

      const shed = ttftDeadline > 0 && estTtft > ttftDeadline && (policy === "drop_if_missed" || policy === "abort_if_missed");
      const preemptsBackground = !shed && effPrio >= 20 + 30;

      sim.querySelector("[data-sim-eff]").textContent = shed ? "-32020" : String(effPrio);
      sim.querySelector("[data-sim-badge]").innerHTML = shed
        ? `<span class="pill danger">${escapeHtml(ui.simBadgeShed || "Rejected: deadline_unachievable")}</span>`
        : starvationTriggered
        ? `<span class="pill warn">${escapeHtml(ui.simBadgeWrr || "wrr_floor promoted (cap → 255)")}</span>`
        : clamped
        ? `<span class="pill ref">${escapeHtml(ui.simBadgeClamped ? ui.simBadgeClamped(basePrio) : `Admitted (clamped to ${basePrio})`)}</span>`
        : `<span class="pill good">${escapeHtml(ui.simBadgeAdmitted ? ui.simBadgeAdmitted(effPrio) : `Admitted (eff_prio ${effPrio})`)}</span>`;

      sim.querySelector("[data-sim-wait-val]").textContent = ui.waitSeconds ? ui.waitSeconds(waitS) : `${waitS} s`;
      sim.querySelector("[data-bar-base]").style.width = `${(basePrio / 255) * 100}%`;
      sim.querySelector("[data-val-base]").textContent = basePrio;
      sim.querySelector("[data-bar-boost]").style.width = `${(Math.min(255, aging + stragBoost + slackBoost) / 255) * 100}%`;
      sim.querySelector("[data-val-boost]").textContent = `+${aging + stragBoost + slackBoost}`;
      sim.querySelector("[data-bar-eff]").style.width = `${shed ? 0 : (effPrio / 255) * 100}%`;
      sim.querySelector("[data-val-eff]").textContent = shed ? (ui.simShed || "shed") : effPrio;

      const outObj = shed
        ? {
            error: {
              code: -32020,
              message: "deadline_unachievable",
              data: { phase: "admission", estimated_ms: estTtft, deadline_ms: ttftDeadline }
            }
          }
        : {
            effective_schedule: {
              class: reqClass,
              priority: basePrio,
              preemptible: CLASS_DEFAULTS[reqClass].preemptible,
              clamped
            },
            scheduler_eval: {
              eff_prio: effPrio,
              class_cap: cap,
              wrr_floor_promoted: starvationTriggered,
              preempts_background_prefill: preemptsBackground
            }
          };
      const pre = sim.querySelector("[data-sim-json]");
      const raw = JSON.stringify(outObj, null, 2);
      pre.dataset.raw = raw;
      pre.innerHTML = highlightJson(raw);
    }

    sim.querySelectorAll("input, select").forEach((el) => el.addEventListener("input", updateSim));
    updateSim();
  }

  // 6. Scroll-Spy TOC on spec.html
  const toc = document.querySelector(".toc");
  if (toc) {
    const links = Array.from(toc.querySelectorAll("a[href^='#']"));
    const sections = links.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);
    if (sections.length && "IntersectionObserver" in window) {
      const obs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              const id = "#" + entry.target.id;
              links.forEach((l) => l.classList.toggle("active", l.getAttribute("href") === id));
            }
          });
        },
        { rootMargin: "-15% 0px -72% 0px", threshold: 0 }
      );
      sections.forEach((s) => obs.observe(s));
    }
  }

  // 7. Interactive Wire Reference & Filter on schema.html
  const refRoot = document.getElementById("schema-ref");
  if (refRoot && window.OASP_DATA) {
    const searchEl = document.getElementById("ref-search");
    const pillsEl = document.getElementById("ref-pills");
    const methodsBox = document.getElementById("ref-methods");
    const notifBox = document.getElementById("ref-notifs");
    const errBox = document.getElementById("ref-errors");
    const confBox = document.getElementById("ref-conf");
    const countEl = document.getElementById("ref-count");
    let activeCat = "All";

    const methodLoc = dict.methods || {};
    const notifLoc = dict.notifications || {};
    const errLoc = dict.errors || {};
    const confLoc = dict.conformance || {};
    const catLabels = ui.categories || {};
    const tierLabels = ui.tiers || {};

    const catLabel = (c) => catLabels[c] || c;
    const tierBadge = (t) => {
      const label = escapeHtml(tierLabels[t] || t);
      if (t === "L0") return `<span class="pill good">${label}</span>`;
      if (t === "L1") return `<span class="pill ref">${label}</span>`;
      if (t === "L2") return `<span class="pill warn">${label}</span>`;
      return `<span class="pill accent">${label}</span>`;
    };

    function renderRef() {
      const q = (searchEl.value || "").trim().toLowerCase();
      const match = (s) => !q || s.toLowerCase().includes(q);

      const mList = window.OASP_DATA.methods.filter((m) => {
        if (activeCat !== "All" && m.category !== activeCat) return false;
        const localizedSummary = methodLoc[m.name] || "";
        return match(
          `${m.name} ${m.category} ${catLabel(m.category)} ${m.profile} ${m.summary} ${localizedSummary} ${m.required.join(" ")} ${m.optional.join(" ")} ${m.errors.join(" ")} ${JSON.stringify(m.example || "")}`
        );
      });
      methodsBox.innerHTML = mList.length
        ? mList
            .map((m) => {
              const summary = methodLoc[m.name] || m.summary;
              return `
          <article class="method-card" id="m-${m.name.replace(/[^a-z0-9]/gi, "-")}">
            <div class="method-head">
              <span class="method-name">${escapeHtml(m.name)}</span>
              <div class="method-meta">
                <span class="pill">${escapeHtml(catLabel(m.category))}</span>
                ${tierBadge(m.tier)}
                <span class="pill mono">${escapeHtml(m.profile)}</span>
              </div>
            </div>
            <div class="method-body">
              <p>${escapeHtml(summary)}</p>
              <div class="grid-2">
                <div>
                  <div class="kpi-label" style="margin-bottom:6px">${escapeHtml(ui.refParams || "Parameters")}</div>
                  <p style="font-size:13px"><strong>${escapeHtml(ui.refRequired || "Required:")}</strong> ${m.required.length ? m.required.map((r) => `<code>${escapeHtml(r)}</code>`).join(" ") : `<em>${escapeHtml(ui.refNone || "none")}</em>`}</p>
                  <p style="font-size:13px;margin-top:5px"><strong>${escapeHtml(ui.refOptional || "Optional:")}</strong> ${m.optional.length ? m.optional.map((o) => `<code>${escapeHtml(o)}</code>`).join(" ") : `<em>${escapeHtml(ui.refNone || "none")}</em>`}</p>
                </div>
                <div>
                  <div class="kpi-label" style="margin-bottom:6px">${escapeHtml(ui.refResultErrors || "Result & Error Codes")}</div>
                  <p style="font-size:13px"><code>${escapeHtml(m.returns)}</code></p>
                  <p style="font-size:13px;margin-top:5px"><strong>${escapeHtml(ui.refErrorsLabel || "Errors:")}</strong> ${m.errors.length ? m.errors.map((e) => `<code>${escapeHtml(e)}</code>`).join(" ") : `<em>${escapeHtml(ui.refJsonRpcStandard || "JSON-RPC standard")}</em>`}</p>
                </div>
              </div>
              <div class="code-wrap">
                <div class="code-bar"><span>${escapeHtml(ui.refReqExample || "JSON-RPC 2.0 Request Example")}</span><button type="button" class="copy-btn">${escapeHtml(ui.copy || "Copy")}</button></div>
                <pre class="code" data-raw="${escapeHtml(JSON.stringify(m.example, null, 2))}">${highlightJson(m.example)}</pre>
              </div>
            </div>
          </article>`;
            })
            .join("")
        : `<p class="card" style="color:var(--muted)">${escapeHtml(
            ui.refNoMatch ? ui.refNoMatch(q, catLabel(activeCat)) : `No RPC methods match "${q}" in ${activeCat}.`
          )}</p>`;

      const showNotifs = activeCat === "All" || activeCat === "Notifications" || activeCat === "Telemetry";
      const nList = showNotifs
        ? window.OASP_DATA.notifications.filter((n) =>
            match(`${n.name} ${n.profile} ${n.summary} ${notifLoc[n.name] || ""} ${JSON.stringify(n.example || "")}`)
          )
        : [];
      notifBox.closest("section").hidden = !nList.length && activeCat !== "All" && activeCat !== "Notifications";
      notifBox.innerHTML = nList
        .map((n) => {
          const summary = notifLoc[n.name] || n.summary;
          return `
          <article class="method-card">
            <div class="method-head">
              <span class="method-name">${escapeHtml(n.name)}</span>
              <div class="method-meta"><span class="pill accent">${escapeHtml(ui.refServerPush || "Server Push")}</span><span class="pill mono">${escapeHtml(n.profile)}</span></div>
            </div>
            <div class="method-body">
              <p>${escapeHtml(summary)}</p>
              <div class="code-wrap">
                <div class="code-bar"><span>${escapeHtml(ui.refNotifPayload || "Notification Payload")}</span><button type="button" class="copy-btn">${escapeHtml(ui.copy || "Copy")}</button></div>
                <pre class="code" data-raw="${escapeHtml(JSON.stringify(n.example, null, 2))}">${highlightJson(n.example)}</pre>
              </div>
            </div>
          </article>`;
        })
        .join("");

      const eList = window.OASP_DATA.errors.filter((e) =>
        match(`${e.code} ${e.name} ${e.condition} ${errLoc[String(e.code)] || ""} ${e.data}`)
      );
      errBox.innerHTML = eList
        .map((e) => {
          const cond = errLoc[String(e.code)] || e.condition;
          return `<tr><td class="mono"><code>${e.code}</code></td><td class="mono"><strong>${escapeHtml(e.name)}</strong></td><td>${escapeHtml(cond)}</td><td class="mono"><code>${escapeHtml(e.data)}</code></td></tr>`;
        })
        .join("");

      const cList = window.OASP_DATA.conformance.filter((c) =>
        match(`${c.id} ${c.profile} ${c.summary} ${confLoc[c.id] || ""}`)
      );
      confBox.innerHTML = cList
        .map((c) => {
          const summary = confLoc[c.id] || c.summary;
          return `<tr><td class="mono"><code>${escapeHtml(c.id)}</code></td><td class="mono">${escapeHtml(c.profile)}</td><td>${escapeHtml(summary)}</td></tr>`;
        })
        .join("");

      countEl.textContent = ui.refCount
        ? ui.refCount(mList.length, nList.length, eList.length, cList.length)
        : `${mList.length} methods · ${nList.length} notifications · ${eList.length} errors · ${cList.length} conformance cases`;
      bindCopyButtons(refRoot);
    }

    pillsEl.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-cat]");
      if (!btn) return;
      activeCat = btn.dataset.cat;
      pillsEl.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b.dataset.cat === activeCat));
      renderRef();
    });
    searchEl.addEventListener("input", renderRef);
    document.addEventListener("keydown", (e) => {
      if (e.key === "/" && document.activeElement !== searchEl && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) {
        e.preventDefault();
        searchEl.focus();
      }
    });
    renderRef();
  }
})();
