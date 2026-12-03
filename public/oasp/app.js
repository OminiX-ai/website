(() => {
  "use strict";

  // 1. Theme persistence
  const root = document.documentElement;
  const savedTheme = localStorage.getItem("oasp-theme");
  if (savedTheme === "light" || savedTheme === "dark") {
    root.setAttribute("data-theme", savedTheme);
  }
  document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
    const syncLabel = () => {
      const isLight = root.getAttribute("data-theme") === "light";
      btn.textContent = isLight ? "Dark" : "Light";
      btn.setAttribute("aria-label", isLight ? "Switch to dark theme" : "Switch to light theme");
    };
    syncLabel();
    btn.addEventListener("click", () => {
      const next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
      root.setAttribute("data-theme", next);
      localStorage.setItem("oasp-theme", next);
      syncLabel();
    });
  });

  // 2. JSON syntax highlighter (safe HTML escaping first)
  function escapeHtml(str) {
    return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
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
        try {
          await navigator.clipboard.writeText(text);
          const orig = btn.textContent;
          btn.textContent = "Copied";
          btn.classList.add("copied");
          setTimeout(() => {
            btn.textContent = orig;
            btn.classList.remove("copied");
          }, 1400);
        } catch {
          btn.textContent = "Copy failed";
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

    function renderWire(id) {
      const ex = examples.find((e) => e.id === id) || examples[0];
      tabsEl.querySelectorAll("button").forEach((b) => {
        b.setAttribute("aria-selected", String(b.dataset.id === ex.id));
      });
      titleEl.textContent = ex.title;
      summaryEl.textContent = ex.summary;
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
        ? `<span class="pill danger">FAST-FAIL: deadline_unachievable</span>`
        : starvationTriggered
        ? `<span class="pill warn">WRR_FLOOR PROMOTED (cap -> 255)</span>`
        : clamped
        ? `<span class="pill ref">ADMITTED (clamped to ${basePrio})</span>`
        : `<span class="pill good">ADMITTED (eff_prio ${effPrio})</span>`;

      sim.querySelector("[data-sim-wait-val]").textContent = `${waitS}s`;
      sim.querySelector("[data-bar-base]").style.width = `${(basePrio / 255) * 100}%`;
      sim.querySelector("[data-val-base]").textContent = basePrio;
      sim.querySelector("[data-bar-boost]").style.width = `${(Math.min(255, aging + stragBoost + slackBoost) / 255) * 100}%`;
      sim.querySelector("[data-val-boost]").textContent = `+${aging + stragBoost + slackBoost}`;
      sim.querySelector("[data-bar-eff]").style.width = `${shed ? 0 : (effPrio / 255) * 100}%`;
      sim.querySelector("[data-val-eff]").textContent = shed ? "shed" : effPrio;

      const outObj = shed
        ? {
            error: {
              code: -32020,
              message: "deadline_unachievable",
              data: { phase: "admission", estimated_ttft_ms: estTtft, ttft_deadline_ms: ttftDeadline }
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

    const tierBadge = (t) => {
      if (t === "L0") return `<span class="pill good">L0 · Milestone 1</span>`;
      if (t === "L1") return `<span class="pill ref">L1 · Co-Sched</span>`;
      if (t === "L2") return `<span class="pill warn">L2 · Cluster</span>`;
      return `<span class="pill accent">Experimental</span>`;
    };

    function renderRef() {
      const q = (searchEl.value || "").trim().toLowerCase();
      const match = (s) => !q || s.toLowerCase().includes(q);

      const mList = window.OASP_DATA.methods.filter((m) => {
        if (activeCat !== "All" && m.category !== activeCat) return false;
        return match(`${m.name} ${m.category} ${m.profile} ${m.summary} ${m.required.join(" ")} ${m.optional.join(" ")} ${m.errors.join(" ")}`);
      });
      methodsBox.innerHTML = mList.length
        ? mList
            .map(
              (m) => `
          <article class="method-card" id="m-${m.name.replace(/[^a-z0-9]/gi, "-")}">
            <div class="method-head">
              <span class="method-name">${escapeHtml(m.name)}</span>
              <div class="method-meta">
                <span class="pill">${escapeHtml(m.category)}</span>
                ${tierBadge(m.tier)}
                <span class="pill mono">${escapeHtml(m.profile)}</span>
              </div>
            </div>
            <div class="method-body">
              <p>${escapeHtml(m.summary)}</p>
              <div class="grid-2">
                <div>
                  <div class="kpi-label" style="margin-bottom:6px">Parameters</div>
                  <p style="font-size:13px"><strong>Required:</strong> ${m.required.length ? m.required.map((r) => `<code>${escapeHtml(r)}</code>`).join(" ") : "<em>none</em>"}</p>
                  <p style="font-size:13px;margin-top:5px"><strong>Optional:</strong> ${m.optional.length ? m.optional.map((o) => `<code>${escapeHtml(o)}</code>`).join(" ") : "<em>none</em>"}</p>
                </div>
                <div>
                  <div class="kpi-label" style="margin-bottom:6px">Result &amp; Error Codes</div>
                  <p style="font-size:13px"><code>${escapeHtml(m.returns)}</code></p>
                  <p style="font-size:13px;margin-top:5px"><strong>Errors:</strong> ${m.errors.length ? m.errors.map((e) => `<code>${escapeHtml(e)}</code>`).join(" ") : "<em>JSON-RPC standard</em>"}</p>
                </div>
              </div>
              <div class="code-wrap">
                <div class="code-bar"><span>JSON-RPC 2.0 Request Example</span><button type="button" class="copy-btn">Copy</button></div>
                <pre class="code" data-raw="${escapeHtml(JSON.stringify(m.example, null, 2))}">${highlightJson(m.example)}</pre>
              </div>
            </div>
          </article>`
            )
            .join("")
        : `<p class="card" style="color:var(--muted)">No RPC methods match "${escapeHtml(q)}" in ${escapeHtml(activeCat)}.</p>`;

      const showNotifs = activeCat === "All" || activeCat === "Notifications" || activeCat === "Telemetry";
      const nList = showNotifs
        ? window.OASP_DATA.notifications.filter((n) => match(`${n.name} ${n.profile} ${n.summary}`))
        : [];
      notifBox.closest("section").hidden = !nList.length && activeCat !== "All" && activeCat !== "Notifications";
      notifBox.innerHTML = nList
        .map(
          (n) => `
          <article class="method-card">
            <div class="method-head">
              <span class="method-name">${escapeHtml(n.name)}</span>
              <div class="method-meta"><span class="pill accent">Server Push</span><span class="pill mono">${escapeHtml(n.profile)}</span></div>
            </div>
            <div class="method-body">
              <p>${escapeHtml(n.summary)}</p>
              <div class="code-wrap">
                <div class="code-bar"><span>Notification Payload</span><button type="button" class="copy-btn">Copy</button></div>
                <pre class="code" data-raw="${escapeHtml(JSON.stringify(n.example, null, 2))}">${highlightJson(n.example)}</pre>
              </div>
            </div>
          </article>`
        )
        .join("");

      const eList = window.OASP_DATA.errors.filter((e) => match(`${e.code} ${e.name} ${e.condition} ${e.data}`));
      errBox.innerHTML = eList
        .map(
          (e) => `<tr><td class="mono"><code>${e.code}</code></td><td class="mono"><strong>${escapeHtml(e.name)}</strong></td><td>${escapeHtml(e.condition)}</td><td class="mono"><code>${escapeHtml(e.data)}</code></td></tr>`
        )
        .join("");

      const cList = window.OASP_DATA.conformance.filter((c) => match(`${c.id} ${c.profile} ${c.summary}`));
      confBox.innerHTML = cList
        .map(
          (c) => `<tr><td class="mono"><code>${escapeHtml(c.id)}</code></td><td class="mono">${escapeHtml(c.profile)}</td><td>${escapeHtml(c.summary)}</td></tr>`
        )
        .join("");

      countEl.textContent = `${mList.length} methods · ${nList.length} notifications · ${eList.length} errors · ${cList.length} conformance cases`;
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
