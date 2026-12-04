(() => {
  "use strict";

  // 0. Active locale detection ("en" | "zh")
  const rawLang = (document.documentElement.getAttribute("lang") || "en").toLowerCase();
  const locale = rawLang.startsWith("zh") ? "zh" : "en";
  const isZh = locale === "zh";
  const I18N = window.OASP_I18N || {};
  const dict = I18N[locale] || I18N.en || { ui: {} };
  const ui = dict.ui || {};

  // Deep-link ?lang=zh / ?lang=en redirect support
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
  } catch {}

  // Preserve #section hash across EN | 中文 links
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

  // 1. Theme persistence & icon/text toggle sync
  const root = document.documentElement;
  try {
    const savedTheme = localStorage.getItem("oasp-theme");
    if (savedTheme === "light" || savedTheme === "dark") {
      root.setAttribute("data-theme", savedTheme);
    }
  } catch {}
  document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
    const isIconBtn = btn.classList.contains("theme-btn");
    const syncLabel = () => {
      const isLight = root.getAttribute("data-theme") === "light";
      if (!isIconBtn) {
        btn.textContent = isLight ? (ui.themeDark || "Dark") : (ui.themeLight || "Light");
      }
      const lbl = isLight
        ? (ui.themeToDark || (isZh ? "切换到深色主题" : "Switch to dark theme"))
        : (ui.themeToLight || (isZh ? "切换到浅色主题" : "Switch to light theme"));
      btn.setAttribute("aria-label", lbl);
      btn.setAttribute("title", lbl);
    };
    syncLabel();
    btn.addEventListener("click", () => {
      const next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem("oasp-theme", next); } catch {}
      syncLabel();
    });
  });

  // 2. Reading progress bar & transparent-to-frosted header scroll state
  const progressBar = document.querySelector(".scroll-progress");
  const siteHeader = document.querySelector("header.top");
  function syncScrollChrome() {
    const y = window.scrollY || document.documentElement.scrollTop || 0;
    if (siteHeader) siteHeader.classList.toggle("scrolled", y > 24);
    if (progressBar) {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      progressBar.style.width = `${Math.min(100, (y / max) * 100).toFixed(2)}%`;
    }
  }
  window.addEventListener("scroll", syncScrollChrome, { passive: true });
  syncScrollChrome();

  // 3. Staggered Scroll Reveals, Benchmark Bar Animations & Footer Horizon Assembly
  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const revealEls = document.querySelectorAll(".reveal");
  const barEls = document.querySelectorAll("[data-animate-bar]");
  const playViewEls = document.querySelectorAll("[data-play-on-view]");

  if (reducedMotion || !("IntersectionObserver" in window)) {
    revealEls.forEach((el) => el.classList.add("in"));
    barEls.forEach((el) => el.classList.add("in"));
    playViewEls.forEach((el) => el.classList.add("play-in"));
  } else {
    const revObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            revObs.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.04 }
    );
    revealEls.forEach((el) => revObs.observe(el));

    const barObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            barObs.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -5% 0px", threshold: 0.08 }
    );
    barEls.forEach((el) => barObs.observe(el));

    const viewObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("play-in");
            viewObs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    playViewEls.forEach((el) => viewObs.observe(el));
  }

  // WAI-ARIA ArrowLeft / ArrowRight / Home / End keyboard navigation for all [role="tablist"]
  function bindTablistKeyboard(scope = document) {
    scope.querySelectorAll('[role="tablist"]').forEach((tablist) => {
      if (tablist.dataset.kbBound) return;
      tablist.dataset.kbBound = "1";
      tablist.addEventListener("keydown", (e) => {
        if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
        const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));
        if (!tabs.length) return;
        const cur = tabs.indexOf(document.activeElement);
        if (cur === -1) return;
        e.preventDefault();
        let next = cur;
        if (e.key === "ArrowRight") next = (cur + 1) % tabs.length;
        else if (e.key === "ArrowLeft") next = (cur - 1 + tabs.length) % tabs.length;
        else if (e.key === "Home") next = 0;
        else if (e.key === "End") next = tabs.length - 1;
        tabs[next].focus();
        tabs[next].click();
      });
    });
  }
  bindTablistKeyboard();

  // 4. Safe HTML Escaper & JSON Syntax Highlighter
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

  document.querySelectorAll("pre[data-json]").forEach((pre) => {
    const raw = pre.textContent.trim();
    pre.dataset.raw = raw;
    pre.innerHTML = highlightJson(raw);
  });

  // 5. Copy Buttons (works for .code-wrap and .connect-chip)
  function bindCopyButtons(scope = document) {
    scope.querySelectorAll(".copy-btn, [data-copy-text]").forEach((btn) => {
      if (btn.dataset.bound) return;
      btn.dataset.bound = "1";
      btn.addEventListener("click", async () => {
        let text = btn.dataset.copyText || "";
        if (!text) {
          const wrap = btn.closest(".code-wrap");
          const pre = wrap && wrap.querySelector("pre");
          if (!pre) return;
          text = pre.dataset.raw || pre.textContent;
        }
        const orig = btn.textContent;
        try {
          await navigator.clipboard.writeText(text);
          btn.textContent = ui.copied || (isZh ? "已复制" : "Copied");
          btn.classList.add("copied");
          setTimeout(() => {
            btn.textContent = orig;
            btn.classList.remove("copied");
          }, 1500);
        } catch {
          btn.textContent = ui.copyFailed || (isZh ? "复制失败" : "Copy failed");
          setTimeout(() => { btn.textContent = orig; }, 1400);
        }
      });
    });
  }
  bindCopyButtons();

  // 6. Hero Interactive 4-Boundary Agent Stack Console (badge + packet sync, schema-valid)
  const stackConsole = document.querySelector("[data-stack-console]");
  if (stackConsole) {
    const LAYERS = {
      ui: {
        badge: isZh ? "边界 1" : "Boundary 1",
        chipCls: "chip chip-rose",
        bar: isZh ? "边界 1 · OUP / AG-UI · SSE / WS" : "Boundary 1 · OUP / AG-UI · SSE / WS",
        tag: isZh ? "交互界面层" : "UI Surface",
        frame: {
          type: "surface.approval_request",
          session_id: "sess_88a1",
          action: "run_pytest",
          stream_cursor: 42
        }
      },
      mcp: {
        badge: isZh ? "边界 2" : "Boundary 2",
        chipCls: "chip chip-sun",
        bar: isZh ? "边界 2 · MCP · JSON-RPC 工具调用" : "Boundary 2 · MCP · JSON-RPC Tool",
        tag: isZh ? "工具沙箱层" : "Tool Sandbox",
        frame: {
          jsonrpc: "2.0",
          id: 7,
          method: "tools/call",
          params: { name: "pytest_runner", arguments: { target: "tests/test_kv.py" } }
        }
      },
      a2a: {
        badge: isZh ? "边界 3" : "Boundary 3",
        chipCls: "chip chip-verm",
        bar: isZh ? "边界 3 · A2A · 智能体委派任务卡" : "Boundary 3 · A2A · Peer Task Card",
        tag: isZh ? "智能体协同层" : "Peer Delegation",
        frame: {
          task_id: "a2a_review_09",
          delegate_to: "security_auditor",
          artifact_uri: "oasp://ctx/ctx_91",
          deadline_s: 30
        }
      },
      oasp: {
        badge: isZh ? "边界 4" : "Boundary 4",
        chipCls: "chip chip-teal",
        bar: isZh ? "边界 4 · OASP 1.0 · UDS 117 µs" : "Boundary 4 · OASP 1.0 · 117 µs UDS",
        tag: isZh ? "推理控制平面" : "Inference Control Plane",
        frame: `{
  "jsonrpc": "2.0", "id": 14, "method": "task.submit",
  "params": {
    "model": "deepseek-v41", "modality": "llm",
    "ctx_id": "ctx_91",
    "delta": [{ "role": "user", "content": "Fix race." }],
    "schedule": {
      "class": "interactive", "priority": 220,
      "ttft_deadline_ms": 350
    }
  }
}`
      }
    };
    const btns = stackConsole.querySelectorAll("[data-layer]");
    const badgeEl = stackConsole.querySelector("[data-layer-badge]");
    const barLeft = stackConsole.querySelector("[data-packet-bar]");
    const barTag = stackConsole.querySelector("[data-packet-tag]");
    const codeEl = stackConsole.querySelector("[data-packet-code]");

    function selectLayer(key) {
      const info = LAYERS[key] || LAYERS.oasp;
      btns.forEach((b) => {
        const active = b.dataset.layer === key;
        b.classList.toggle("active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      if (badgeEl) {
        badgeEl.className = info.chipCls;
        badgeEl.innerHTML = `<i class="d"></i>${escapeHtml(info.badge)}`;
      }
      if (barLeft) barLeft.textContent = info.bar;
      if (barTag) barTag.textContent = info.tag;
      if (codeEl) codeEl.innerHTML = highlightJson(info.frame);
    }

    btns.forEach((b) => b.addEventListener("click", () => selectLayer(b.dataset.layer)));
    selectLayer("oasp");
  }

  // 7. Signature LIVE GPU CLUSTER ARENA (#gpu-arena)
  // All 4 scenarios x 2 modes have 3 temporal phases, 100% normative schema frames, 100% ZH localization,
  // smooth in-place slot bar transitions, active-only sheen, and incremental wire frame animation.
  const arena = document.getElementById("gpu-arena");
  if (arena) {
    let mode = "oasp"; // "oasp" | "fifo"
    let scen = "voice"; // "voice" | "race" | "replay" | "deadline"
    let stepIdx = 1;
    let playing = false;
    let timer = null;
    let prevWireKey = "";
    let prevWireCount = 0;

    const SCENARIOS = {
      voice: {
        oasp: [
          {
            hud: { ttft: "—", ttftCls: "", saved: isZh ? "0 词元" : "0 tok", slots: "1 / 4", tier: isZh ? "L1 显存" : "L1 GPU", seq: "seq 1" },
            kv: { l1: 38, l15: 8, l2: 22, hot: "l1" },
            slots: [
              { name: isZh ? "槽位 0 · 后台 40K 上下文压缩（background · 20）" : "Slot 0 · 40K Background Compaction (background · 20)", state: isZh ? "预填充 分块 2/10" : "prefilling chunk 2/10", stCls: "run-sun", pct: 22, barCls: "sun", active: true, left: isZh ? "8,192 / 40,000 词元" : "8,192 / 40,000 tok", right: isZh ? "允许分块抢占" : "preemptible: true" },
              { name: isZh ? "槽位 1 · 实时语音提问（interactive · 220）" : "Slot 1 · Live Voice Turn (interactive · 220)", state: isZh ? "等待提交" : "idle", stCls: "", pct: 0, barCls: "teal", active: false, left: isZh ? "首词元上限 350 ms" : "ttft_deadline_ms: 350", right: isZh ? "优先级 220" : "priority: 220" },
              { name: isZh ? "槽位 2 · 空闲 GPU 执行槽" : "Slot 2 · Available GPU Slot", state: isZh ? "就绪" : "ready", stCls: "", pct: 0, barCls: "dim", active: false, left: isZh ? "L1 显存余量充足" : "L1 VRAM ready", right: isZh ? "排队 0 ms" : "0 ms queue" }
            ],
            caption: isZh
              ? "<strong>阶段 1 · 后台长预填充运行中：</strong>40K 词元的后台上下文压缩任务正在按 4K 分块推进，<code>preemptible: true</code> 允许高优先级任务在分块边界抢占。"
              : "<strong>Phase 1 · Background prefill active:</strong> A 40K-token compaction job advances in 4K chunks with <code>preemptible: true</code> so higher-priority turns can preempt at chunk boundaries.",
            wire: [
              { dir: "req", ts: "00.00s", msg: 'task.submit { ctx_id: "ctx_bg", schedule: { class: "background", priority: 20, preemptible: true } }' },
              { dir: "push", ts: "00.42s", msg: 'task/event { task_id: "tsk_bg", seq: 1, type: "task.prefilling", chunk: "2/10" }' }
            ]
          },
          {
            hud: { ttft: "185 ms", ttftCls: "good", saved: isZh ? "12.3K KV 保留" : "12.3K KV intact", slots: "2 / 4", tier: isZh ? "L1 驻留" : "L1 GPU", seq: "seq 3" },
            kv: { l1: 54, l15: 8, l2: 22, hot: "l1" },
            slots: [
              { name: isZh ? "槽位 0 · 后台 40K 上下文压缩（background · 20）" : "Slot 0 · 40K Background Compaction (background · 20)", state: isZh ? "分块边界挂起（pause_in_slot）" : "preempted (pause_in_slot)", stCls: "paused", pct: 31, barCls: "sun", active: false, left: isZh ? "12,288 / 40,000 词元（KV 原位保留）" : "12,288 / 40,000 tok (KV intact)", right: isZh ? "零词元重算" : "0 tok recompute" },
              { name: isZh ? "槽位 1 · 实时语音提问（interactive · 220）" : "Slot 1 · Live Voice Turn (interactive · 220)", state: isZh ? "实时流式解码 · 185 ms" : "generating · 185 ms TTFT", stCls: "run-teal", pct: 62, barCls: "teal", active: true, left: isZh ? "实测 TTFT 185 ms < 350 ms" : "TTFT 185 ms < 350 ms", right: isZh ? "84 tok/s 流式输出" : "84 tok/s streaming" },
              { name: isZh ? "槽位 2 · 伴随代码评审任务（agent · 140）" : "Slot 2 · Peer Review Task (agent · 140)", state: isZh ? "正常排队（L1 命中）" : "queued (L1 hit)", stCls: "run-rose", pct: 18, barCls: "rose", active: false, left: isZh ? "预估 TTFT 420 ms" : "est TTFT 420 ms", right: isZh ? "未触发过载" : "overload: false" }
            ],
            caption: isZh
              ? "<strong>阶段 2 · 分块边界瞬时抢占：</strong><code>interactive (220)</code> 语音请求抵达后，调度器在第 3 个 4K 分块边界触发 <code>pause_in_slot</code>，实时语音在 <strong>185 ms</strong> 内输出首词元，后台已算 12.3K KV 原位保留。"
              : "<strong>Phase 2 · Chunk-boundary preemption:</strong> An <code>interactive (220)</code> voice turn arrives. The engine pauses background prefill in-slot after chunk 3; voice hits first token in <strong>185 ms</strong> while 12.3K background KV stays intact.",
            wire: [
              { dir: "req", ts: "00.60s", msg: 'task.submit { ctx_id: "ctx_v1", schedule: { class: "interactive", priority: 220, ttft_deadline_ms: 350 } }' },
              { dir: "push", ts: "00.64s", msg: 'task/event { task_id: "tsk_bg", seq: 2, type: "task.preempted", preemption_mode: "pause_in_slot" }' },
              { dir: "push", ts: "00.78s", msg: 'task/event { task_id: "tsk_v1", seq: 1, type: "task.delta", delta: "Sure, checking..." }' }
            ]
          },
          {
            hud: { ttft: "185 ms", ttftCls: "good", saved: isZh ? "零重算恢复" : "0 recompute", slots: "1 / 4", tier: isZh ? "L1 显存" : "L1 GPU", seq: "seq 6" },
            kv: { l1: 44, l15: 8, l2: 22, hot: "l1" },
            slots: [
              { name: isZh ? "槽位 0 · 后台 40K 上下文压缩（background · 20）" : "Slot 0 · 40K Background Compaction (background · 20)", state: isZh ? "断点恢复预填充 8/10" : "resumed prefilling 8/10", stCls: "run-teal", pct: 82, barCls: "teal", active: true, left: isZh ? "32,768 / 40,000 词元（已恢复）" : "32,768 / 40,000 tok (resumed)", right: isZh ? "零算力浪费" : "0 wasted compute" },
              { name: isZh ? "槽位 1 · 实时语音提问（interactive · 220）" : "Slot 1 · Live Voice Turn (interactive · 220)", state: isZh ? "已完成（1,659 ms）" : "completed (1,659 ms)", stCls: "run-teal", pct: 100, barCls: "teal", active: false, left: isZh ? "TTFT 185 ms · 总耗时 1,659 ms" : "TTFT 185 ms · total 1,659 ms", right: isZh ? "满足时延目标" : "SLA met" },
              { name: isZh ? "槽位 2 · 伴随代码评审任务（agent · 140）" : "Slot 2 · Peer Review Task (agent · 140)", state: isZh ? "解码推进中" : "decoding active", stCls: "run-rose", pct: 46, barCls: "rose", active: true, left: isZh ? "活跃槽位 2 / 4" : "active_slots: 2 / 4", right: isZh ? "零饥饿提权" : "starvation: 0" }
            ],
            caption: isZh
              ? "<strong>阶段 3 · 零重算断点恢复：</strong>语音回复于 1,659 ms 完成并释放槽位，后台任务直接从第 4 个分块接续执行，全部已预填充 KV 缓存零浪费。"
              : "<strong>Phase 3 · Zero-recompute resume:</strong> Voice completes in 1,659 ms and releases its slot. Background compaction resumes directly from chunk 4 with zero discarded prefill tokens.",
            wire: [
              { dir: "push", ts: "02.26s", msg: 'task/event { task_id: "tsk_v1", seq: 42, type: "task.completed", total_ms: 1659 }' },
              { dir: "push", ts: "02.27s", msg: 'task/event { task_id: "tsk_bg", seq: 3, type: "task.resumed", chunk: "4/10" }' },
              { dir: "push", ts: "02.50s", msg: 'engine/state { estimated_ttft_ms: { interactive: 110 }, counters: { preemptions_total: 1 } }' }
            ]
          }
        ],
        fifo: [
          {
            hud: { ttft: isZh ? "排队中" : "Queued", ttftCls: "bad", saved: isZh ? "0 词元" : "0 tok", slots: "1 / 1", tier: isZh ? "无显式控制" : "Implicit LRU", seq: "HTTP SSE" },
            kv: { l1: 68, l15: 0, l2: 0, hot: "l1" },
            slots: [
              { name: isZh ? "FIFO 队首 · 后台 40K 上下文压缩" : "FIFO Head · 40K Background Compaction", state: isZh ? "独占 GPU 预填充" : "monopolizing prefill", stCls: "run-verm", pct: 35, barCls: "verm", active: true, left: isZh ? "14,000 / 40,000 词元" : "14,000 / 40,000 tok", right: isZh ? "不可分块抢占" : "non-preemptible" },
              { name: isZh ? "FIFO 队尾 · 实时语音提问" : "FIFO Tail · Live Voice Turn", state: isZh ? "队头阻塞等待" : "blocked in queue", stCls: "run-verm", pct: 4, barCls: "dim", active: false, left: isZh ? "排在 40K 预填充之后" : "waiting behind 40K prefill", right: isZh ? "无优先级字段" : "no priority class" },
              { name: isZh ? "FIFO 第 3 位 · 伴随代码评审" : "FIFO #3 · Peer Review Request", state: isZh ? "盲目等待响应" : "blind wait", stCls: "", pct: 0, barCls: "dim", active: false, left: isZh ? "无 engine/state 遥测" : "no engine/state push", right: isZh ? "仅靠 HTTP 超时" : "HTTP timeout only" }
            ],
            caption: isZh
              ? "<strong>HTTP FIFO 阶段 1 · 队头阻塞形成：</strong>传统无状态 HTTP 队列不区分工作负载类别，实时语音只能排在 40K 后台预填充之后干等，无法抢占分块。"
              : "<strong>HTTP FIFO Phase 1 · Head-of-line blocking:</strong> Stateless HTTP queues treat all POST calls identically. The live voice turn stalls behind the entire 40K background prefill.",
            wire: [
              { dir: "req", ts: "00.00s", msg: isZh ? "POST /v1/chat/completions（40K 后台压缩进入 FIFO #1）" : "POST /v1/chat/completions (40K background compaction, FIFO #1)" },
              { dir: "req", ts: "00.60s", msg: isZh ? "POST /v1/chat/completions（实时语音排入 FIFO #2，无优先级）" : "POST /v1/chat/completions (voice turn queued at FIFO #2, no priority)" }
            ]
          },
          {
            hud: { ttft: "3,800 ms+", ttftCls: "bad", saved: isZh ? "0 词元" : "0 tok", slots: "1 / 1", tier: isZh ? "隐式哈希" : "Implicit Hash", seq: isZh ? "静默阻塞" : "Stalled" },
            kv: { l1: 88, l15: 0, l2: 0, hot: "l1" },
            slots: [
              { name: isZh ? "FIFO 队首 · 后台 40K 上下文压缩" : "FIFO Head · 40K Background Compaction", state: isZh ? "持续占用预填充 8/10" : "still prefilling 8/10", stCls: "run-verm", pct: 80, barCls: "verm", active: true, left: isZh ? "32,000 / 40,000 词元" : "32,000 / 40,000 tok", right: isZh ? "已耗时 3,800 ms" : "3,800 ms elapsed" },
              { name: isZh ? "FIFO 队尾 · 实时语音提问" : "FIFO Tail · Live Voice Turn", state: isZh ? "仍未输出首词元" : "0 tokens emitted", stCls: "run-verm", pct: 6, barCls: "verm", active: false, left: isZh ? "远超 350 ms 语音预算" : "10× past 350 ms voice budget", right: isZh ? "用户听到长时间静默" : "user hears dead silence" },
              { name: isZh ? "FIFO 第 3 位 · 伴随代码评审" : "FIFO #3 · Peer Review Request", state: isZh ? "继续排队" : "still queued", stCls: "", pct: 0, barCls: "dim", active: false, left: isZh ? "无法感知队列拥堵" : "no queue visibility", right: isZh ? "无快拒机制" : "no fast-fail" }
            ],
            caption: isZh
              ? "<strong>HTTP FIFO 阶段 2 · 语音交互预算击穿：</strong>后台任务推进到第 8 分块时已过去 3.8 秒，语音请求仍未收到任何字节，客户端对引擎负载一无所知。"
              : "<strong>HTTP FIFO Phase 2 · Voice SLA broken:</strong> 3.8 seconds pass while background prefill reaches chunk 8; zero voice bytes arrive and the client remains blind to queue depth.",
            wire: [
              { dir: "err", ts: "03.80s", msg: isZh ? "实时语音等待已达 3,800 ms（超过 350 ms 交互预算 10 倍）" : "Voice turn stalled 3,800 ms (10× over 350 ms interactive budget)" }
            ]
          },
          {
            hud: { ttft: "4,200 ms", ttftCls: "bad", saved: isZh ? "0 词元" : "0 tok", slots: "1 / 1", tier: isZh ? "隐式哈希" : "Implicit Hash", seq: isZh ? "SLA 违约" : "SLA Missed" },
            kv: { l1: 92, l15: 0, l2: 0, hot: "l1" },
            slots: [
              { name: isZh ? "FIFO 队首 · 后台 40K 上下文压缩" : "FIFO Head · 40K Background Compaction", state: isZh ? "预填充结束" : "prefill finished", stCls: "run-sun", pct: 100, barCls: "sun", active: false, left: isZh ? "40,000 / 40,000 词元" : "40,000 / 40,000 tok", right: isZh ? "总阻塞 4,200 ms" : "blocked 4,200 ms" },
              { name: isZh ? "FIFO 队尾 · 实时语音提问" : "FIFO Tail · Live Voice Turn", state: isZh ? "首词元延迟 4,200 ms" : "first token at 4,200 ms", stCls: "run-verm", pct: 24, barCls: "verm", active: true, left: isZh ? "比 OASP 慢 22.7 倍" : "22.7× slower than OASP", right: isZh ? "交互体验中断" : "conversation stalled" },
              { name: isZh ? "FIFO 第 3 位 · 伴随代码评审" : "FIFO #3 · Peer Review Request", state: isZh ? "继续排队等待" : "still waiting", stCls: "", pct: 0, barCls: "dim", active: false, left: isZh ? "无任务组与重放支持" : "no replay or groups", right: isZh ? "仅能硬断开重连" : "only HTTP abort" }
            ],
            caption: isZh
              ? "<strong>对比结果 · 语音时延飙升 22.7 倍：</strong>在 HTTP FIFO 下，实时语音首词元时延达 <strong>4,200 ms</strong>（OASP 仅 185 ms），且客户端无法提前止损或切换副本。"
              : "<strong>Result · 22.7× worse voice latency:</strong> Under HTTP FIFO, voice TTFT degrades to <strong>4,200 ms</strong> (vs 185 ms in OASP) with zero queue visibility or admission fast-fail.",
            wire: [
              { dir: "err", ts: "04.20s", msg: isZh ? "SSE 首块延迟 4,200 ms — 无 pause_in_slot 与 -32020 准入保护" : "SSE first chunk delayed 4,200 ms — no pause_in_slot or -32020 shedding" }
            ]
          }
        ]
      },

      race: {
        oasp: [
          {
            hud: { ttft: isZh ? "14.3K 一次预热" : "1× Warm (14.3K)", ttftCls: "good", saved: isZh ? "28.6K 词元" : "28.6K tok", slots: "1 / 4", tier: isZh ? "L1 共享根" : "L1 Root", seq: "seq 1" },
            kv: { l1: 42, l15: 6, l2: 18, hot: "l1" },
            slots: [
              { name: isZh ? "共享根前缀 ctx_91（14.3K 词元）" : "Shared Root ctx_91 (14.3K tok)", state: isZh ? "ctx.fork 主动预热完成" : "ctx.fork eager warmed (L1)", stCls: "run-teal", pct: 100, barCls: "teal", active: false, left: isZh ? "BPE 安全边界裁剪 · 仅算一次" : "BPE trimmed · prefilled once", right: isZh ? "已锁定 L1 租约" : "pinned in L1" },
              { name: isZh ? "分支 A · 补丁候选 #1（grp_7）" : "Branch A · Patch #1 (grp_7)", state: isZh ? "挂载 ctx_91 准入" : "admitted on ctx_91", stCls: "run-sun", pct: 14, barCls: "sun", active: true, left: isZh ? "仅计算 +200 增量词元" : "delta: +200 tok only", right: isZh ? "成员 1/3" : "member 1/3" },
              { name: isZh ? "分支 B 与 C · 补丁候选 #2/#3" : "Branches B & C · Patches #2/#3", state: isZh ? "共享零拷贝 KV 树" : "sharing zero-copy KV tree", stCls: "run-teal", pct: 14, barCls: "teal", active: true, left: isZh ? "节省 28,600 冗余词元" : "28,600 prefix tok saved", right: isZh ? "expected_members: 3" : "expected_members: 3" }
            ],
            caption: isZh
              ? "<strong>阶段 1 · 共享前缀一次预热：</strong><code>ctx.fork(warm:\"eager\")</code> 仅预填充 14.3K 代码库前缀一次并创建 <code>race</code> 任务组，3 个子智能体直接零拷贝共享根 KV。"
              : "<strong>Phase 1 · Shared root warmed once:</strong> <code>ctx.fork(warm:\"eager\")</code> prefills the 14.3K repo context once and opens a <code>race</code> group so all 3 branches share zero-copy L1 KV.",
            wire: [
              { dir: "req", ts: "00.00s", msg: 'ctx.fork { model: "deepseek-v41", warm: "eager", items: [{ role: "user", content: "14.3K repo..." }] }' },
              { dir: "req", ts: "00.18s", msg: 'group.create { policy: "race", expected_members: 3, shared_ctx_id: "ctx_91" }' }
            ]
          },
          {
            hud: { ttft: isZh ? "三路并行竞态" : "3-Way Racing", ttftCls: "good", saved: isZh ? "28.6K 词元" : "28.6K tok", slots: "3 / 4", tier: isZh ? "L1 共享树" : "L1 KV Tree", seq: "seq 3" },
            kv: { l1: 64, l15: 6, l2: 18, hot: "l1" },
            slots: [
              { name: isZh ? "分支 A · 补丁候选 #1（grp_7）" : "Branch A · Patch #1 (grp_7)", state: isZh ? "并行解码（第 42 步）" : "decoding (step 42)", stCls: "run-sun", pct: 52, barCls: "sun", active: true, left: isZh ? "增量 +200 词元" : "delta: +200 tok", right: isZh ? "成员 1/3" : "member 1/3" },
              { name: isZh ? "分支 B · 补丁候选 #2（grp_7）" : "Branch B · Patch #2 (grp_7)", state: isZh ? "领先解码（第 68 步）" : "leading (step 68)", stCls: "run-teal", pct: 86, barCls: "teal", active: true, left: isZh ? "增量 +200 词元" : "delta: +200 tok", right: isZh ? "成员 2/3 · 领先" : "member 2/3 · leading" },
              { name: isZh ? "分支 C · 补丁候选 #3（grp_7）" : "Branch C · Patch #3 (grp_7)", state: isZh ? "并行解码（第 35 步）" : "decoding (step 35)", stCls: "run-rose", pct: 40, barCls: "rose", active: true, left: isZh ? "增量 +200 词元" : "delta: +200 tok", right: isZh ? "成员 3/3" : "member 3/3" }
            ],
            caption: isZh
              ? "<strong>阶段 2 · 三路并行解码竞速：</strong>3 个分支共用同一 L1 根缓存并行解码，各自仅额外消耗约 200 词元增量计算，分支 B 即将率先完成补丁生成。"
              : "<strong>Phase 2 · Parallel race decode:</strong> All 3 branches decode concurrently on top of the shared L1 root with only ~200 delta tokens each; Branch B nears completion first.",
            wire: [
              { dir: "push", ts: "00.45s", msg: 'task/event { task_id: "tsk_B", seq: 68, type: "task.delta", delta: "return Ok(evicted);" }' }
            ]
          },
          {
            hud: { ttft: isZh ? "分支 B 胜出" : "Branch B Won", ttftCls: "good", saved: isZh ? "28.6K + 64%" : "28.6K + 64%", slots: isZh ? "0 / 4 已释放" : "0 / 4 freed", tier: isZh ? "L1 清理" : "L1 Released", seq: "seq 5" },
            kv: { l1: 32, l15: 6, l2: 18, hot: "l1" },
            slots: [
              { name: isZh ? "分支 A · 补丁候选 #1（grp_7）" : "Branch A · Patch #1 (grp_7)", state: isZh ? "引擎内已取消（兄弟退出）" : "cancelled in-engine", stCls: "cancelled", pct: 52, barCls: "dim", active: false, left: isZh ? "下一个解码步立即中止" : "halted next decode step", right: isZh ? "GPU 槽位已释放" : "GPU slot freed" },
              { name: isZh ? "分支 B · 补丁候选 #2（grp_7）" : "Branch B · Patch #2 (grp_7)", state: isZh ? "竞态胜出 · 已完成" : "WINNER · completed", stCls: "run-teal", pct: 100, barCls: "teal", active: false, left: isZh ? "已推送 group.satisfied" : "group.satisfied emitted", right: isZh ? "胜出列表 [tsk_B]" : "winner_task_ids: [tsk_B]" },
              { name: isZh ? "分支 C + 晚交分支 #4" : "Branch C + Late Branch #4", state: isZh ? "已取消 · #4 返回 -32014" : "cancelled · #4 error -32014", stCls: "run-verm", pct: 40, barCls: "verm", active: false, left: isZh ? "任务组已关闭（group_closed）" : "group_closed (-32014)", right: isZh ? "阻止晚交算力泄漏" : "late submit blocked" }
            ],
            caption: isZh
              ? "<strong>阶段 3 · 引擎内即时取消兄弟任务与晚交防护：</strong>分支 B 胜出瞬间，引擎推送 <code>group/event (group.satisfied)</code> 并在下一解码步取消 A 与 C；迟到的第 4 路提交被确定性错误 <code>-32014 group_closed</code> 拒绝。"
              : "<strong>Phase 3 · In-engine sibling cancel + late guard:</strong> The instant Branch B completes, the engine emits <code>group/event (group.satisfied)</code>, cancels A & C on the next decode step, and rejects a late 4th join with <code>-32014 group_closed</code>.",
            wire: [
              { dir: "push", ts: "01.14s", msg: 'group/event { group_id: "grp_7", type: "group.satisfied", winner_task_ids: ["tsk_B"], cancelled_task_ids: ["tsk_A", "tsk_C"] }' },
              { dir: "err", ts: "01.19s", msg: 'error { code: -32014, message: "group_closed", data: { group_id: "grp_7", state: "satisfied" } }' }
            ]
          }
        ],
        fifo: [
          {
            hud: { ttft: isZh ? "3× 重复预填充" : "3× Re-Prefill", ttftCls: "bad", saved: isZh ? "0 词元" : "0 tok", slots: isZh ? "3 / 3 满载" : "3 / 3 full", tier: isZh ? "无共享树" : "No KV Tree", seq: isZh ? "3 条连接" : "3× POST" },
            kv: { l1: 88, l15: 0, l2: 0, hot: "l1" },
            slots: [
              { name: isZh ? "HTTP 请求 #1 · 重算 14.3K" : "HTTP Req #1 · Re-prefills 14.3K", state: isZh ? "独立预填充中" : "redundant prefill", stCls: "run-verm", pct: 45, barCls: "verm", active: true, left: isZh ? "14,300 + 200 词元" : "14,300 + 200 tok", right: isZh ? "无显式句柄共享" : "no ctx_id share" },
              { name: isZh ? "HTTP 请求 #2 · 重算 14.3K" : "HTTP Req #2 · Re-prefills 14.3K", state: isZh ? "独立预填充中" : "redundant prefill", stCls: "run-verm", pct: 52, barCls: "verm", active: true, left: isZh ? "14,300 + 200 词元" : "14,300 + 200 tok", right: isZh ? "总预填充达 42.9K" : "42.9K total prefill" },
              { name: isZh ? "HTTP 请求 #3 · 重算 14.3K" : "HTTP Req #3 · Re-prefills 14.3K", state: isZh ? "独立预填充中" : "redundant prefill", stCls: "run-verm", pct: 38, barCls: "verm", active: true, left: isZh ? "14,300 + 200 词元" : "14,300 + 200 tok", right: isZh ? "显存占用翻倍" : "VRAM pressure high" }
            ],
            caption: isZh
              ? "<strong>HTTP FIFO 阶段 1 · 三倍冗余预填充：</strong>三条独立 HTTP 请求同时重发完整 14.3K 提示词，引擎被迫执行 42.9K 词元预填充（比 OASP 高 2.88 倍）。"
              : "<strong>HTTP FIFO Phase 1 · 3× duplicate prefill:</strong> Three independent HTTP calls resend the full 14.3K prompt, forcing 42.9K total prefill tokens (2.88× OASP).",
            wire: [
              { dir: "req", ts: "00.00s", msg: isZh ? "3× POST /v1/chat/completions（累计重发 42,900 词元前缀）" : "3× POST /v1/chat/completions (42,900 total prefix tokens resent)" }
            ]
          },
          {
            hud: { ttft: isZh ? "无竞态取消" : "No Race Cancel", ttftCls: "bad", saved: isZh ? "0 词元" : "0 tok", slots: isZh ? "2 / 3 空耗" : "2 / 3 wasted", tier: isZh ? "无任务组" : "No Groups", seq: isZh ? "落败续跑" : "Losers Run" },
            kv: { l1: 96, l15: 0, l2: 0, hot: "l1" },
            slots: [
              { name: isZh ? "HTTP 请求 #1 · 落败分支" : "HTTP Req #1 · Losing Branch", state: isZh ? "继续空耗 GPU 解码" : "loser still burning GPU", stCls: "run-verm", pct: 74, barCls: "verm", active: true, left: isZh ? "客户端尚未感知或断连" : "server unaware of race", right: isZh ? "持续占用执行槽" : "holding GPU slot" },
              { name: isZh ? "HTTP 请求 #2 · 率先完成" : "HTTP Req #2 · Finished First", state: isZh ? "已完成" : "completed", stCls: "run-sun", pct: 100, barCls: "sun", active: false, left: isZh ? "引擎不知其余请求关联" : "engine sees unrelated POSTs", right: isZh ? "无法取消兄弟任务" : "cannot cancel siblings" },
              { name: isZh ? "HTTP 请求 #3 · 落败分支" : "HTTP Req #3 · Losing Branch", state: isZh ? "继续空耗 GPU 解码" : "loser still burning GPU", stCls: "run-verm", pct: 68, barCls: "verm", active: true, left: isZh ? "浪费 64% 解码算力" : "64% decode cycles wasted", right: isZh ? "无 group.cancel" : "no group.cancel" }
            ],
            caption: isZh
              ? "<strong>HTTP FIFO 阶段 2 · 落败分支持续空耗 GPU：</strong>请求 #2 已产出答案，但服务端不知晓三条请求属于同一竞态任务，请求 #1 与 #3 仍在引擎内跑满解码。"
              : "<strong>HTTP FIFO Phase 2 · Losing branches burn GPU:</strong> Request #2 finishes, yet the server treats #1 and #3 as unrelated calls that keep occupying GPU slots.",
            wire: [
              { dir: "err", ts: "01.90s", msg: isZh ? "请求 #2 完成，但请求 #1 与 #3 仍在引擎端持续解码空耗算力" : "Req #2 finished while Req #1 & #3 keep decoding on engine (no group.race)" }
            ]
          },
          {
            hud: { ttft: isZh ? "2.88× 算力浪费" : "2.88× Compute", ttftCls: "bad", saved: isZh ? "0 词元" : "0 tok", slots: isZh ? "全部跑完" : "All Ran Full", tier: isZh ? "无级联释放" : "No Cascade", seq: isZh ? "晚交无拦截" : "No Guard" },
            kv: { l1: 96, l15: 0, l2: 0, hot: "l1" },
            slots: [
              { name: isZh ? "HTTP 请求 #1 · 废弃结果" : "HTTP Req #1 · Discarded Output", state: isZh ? "跑完后被客户端丢弃" : "finished then discarded", stCls: "run-verm", pct: 100, barCls: "verm", active: false, left: isZh ? "14.3K 预填充 + 全量解码浪费" : "14.3K prefill + full decode lost", right: isZh ? "无级联清理" : "no ctx.drop" },
              { name: isZh ? "HTTP 请求 #2 · 采纳结果" : "HTTP Req #2 · Kept Output", state: isZh ? "已采纳" : "accepted", stCls: "run-sun", pct: 100, barCls: "sun", active: false, left: isZh ? "有效计算仅占 34%" : "only 34% useful compute", right: isZh ? "吞吐大幅下降" : "throughput degraded" },
              { name: isZh ? "HTTP 请求 #3 + 晚交请求 #4" : "HTTP Req #3 + Late Req #4", state: isZh ? "全部放行无拦截" : "all admitted unguarded", stCls: "run-verm", pct: 100, barCls: "verm", active: false, left: isZh ? "无 -32014 晚交保护" : "no -32014 group_closed", right: isZh ? "队列雪球效应" : "queue bloat" }
            ],
            caption: isZh
              ? "<strong>对比结果 · 2.88 倍计算浪费与无边界失控：</strong>缺少显式任务组时，所有落败分支与迟到重试均会跑满 GPU 周期，严重拖累集群吞吐。"
              : "<strong>Result · 2.88× wasted compute and unguarded retries:</strong> Without explicit groups, losing branches and late retries consume full GPU cycles.",
            wire: [
              { dir: "err", ts: "02.85s", msg: isZh ? "累计消耗 42.9K 预填充词元与 3 路全量解码（无 -32014 晚交拒绝）" : "42.9K prefill tokens + 3× full decodes burned (no -32014 late guard)" }
            ]
          }
        ]
      },

      replay: {
        oasp: [
          {
            hud: { ttft: isZh ? "L1 显存已释放" : "L1 VRAM Freed", ttftCls: "good", saved: isZh ? "+18 GB 显存" : "+18 GB VRAM", slots: "1 / 4", tier: "L1 → L1.5 RAM", seq: "seq 4" },
            kv: { l1: 24, l15: 68, l2: 20, hot: "l15" },
            slots: [
              { name: isZh ? "槽位 0 · 编程智能体（运行 10 秒 pytest）" : "Slot 0 · Coding Agent (10s pytest run)", state: isZh ? "ctx.hint(tool_wait) → L1.5" : "demoted to L1.5 RAM", stCls: "run-sun", pct: 100, barCls: "sun", active: false, left: isZh ? "KV 分片主动卸载至主机内存" : "KV slab offloaded cleanly", right: isZh ? "L1 显存已腾出" : "GPU VRAM freed" },
              { name: isZh ? "槽位 1 · 伴随智能体复用 L1 显存" : "Slot 1 · Peer Agent Uses Freed L1", state: isZh ? "全速解码中" : "decoding full speed", stCls: "run-teal", pct: 70, barCls: "teal", active: true, left: isZh ? "零 OOM 驱逐" : "0 OOM evictions", right: isZh ? "L1 命中率 98.4%" : "98.4% L1 hit" },
              { name: isZh ? "重放环 · UDS 连接状态" : "Replay Ring · UDS Link", state: isZh ? "UDS 活跃（seq 1..4）" : "UDS active (seq 1..4)", stCls: "run-rose", pct: 45, barCls: "rose", active: true, left: isZh ? "保留 2,048 事件 / 300 秒" : "2,048 events / 300 s TTL", right: isZh ? "游标 seq = 4" : "cursor seq = 4" }
            ],
            caption: isZh
              ? "<strong>阶段 1 · 协作式分级迁移：</strong>智能体在执行 10 秒 <code>pytest</code> 前发送 <code>ctx.hint({ state: \"tool_wait\" })</code>，引擎将 KV 迁至 L1.5 主机内存并推送 <code>kv/residency</code>，腾出 L1 显存给其他智能体。"
              : "<strong>Phase 1 · Cooperative KV tiering:</strong> Before a 10-second <code>pytest</code> run, the agent sends <code>ctx.hint({ state: \"tool_wait\" })</code>. The engine offloads KV to L1.5 host RAM and emits <code>kv/residency</code>, freeing L1 VRAM.",
            wire: [
              { dir: "req", ts: "00.00s", msg: 'ctx.hint { ctx_id: "ctx_91", state: "tool_wait", eta_ms: 10000 }' },
              { dir: "push", ts: "00.04s", msg: 'kv/residency { ctx_id: "ctx_91", prev_tier: "l1", tier: "l1.5", token_count: 14208 }' }
            ]
          },
          {
            hud: { ttft: isZh ? "预取回 L1 命中" : "L1 Prefetch Hit", ttftCls: "good", saved: isZh ? "0 冷重算" : "0 Cold Prefill", slots: "2 / 4", tier: isZh ? "L1.5 → L1 预取" : "L1.5 → L1 Warm", seq: isZh ? "seq 5..7 缓冲" : "seq 5..7 ring" },
            kv: { l1: 62, l15: 22, l2: 20, hot: "l1" },
            slots: [
              { name: isZh ? "槽位 0 · 编程智能体（pytest 即将返回）" : "Slot 0 · Coding Agent (tool returning)", state: isZh ? "ctx.hint(prefetch) 晋升回 L1" : "promoted L1.5 → L1", stCls: "run-teal", pct: 76, barCls: "teal", active: true, left: isZh ? "工具返回前已热备就绪" : "warm before tool returns", right: isZh ? "L2 28 ms 兜底" : "28 ms L2 backup" },
              { name: isZh ? "槽位 1 · 伴随智能体" : "Slot 1 · Peer Agent", state: isZh ? "任务完成并释放" : "completed & released", stCls: "run-teal", pct: 100, barCls: "teal", active: false, left: isZh ? "平滑归还 GPU 槽位" : "slot returned cleanly", right: isZh ? "零抖动" : "0 stalls" },
              { name: isZh ? "传输链路 · UDS 于 seq 4 断开" : "Transport · UDS Dropped at seq 4", state: isZh ? "环形缓冲区暂存 seq 5..7" : "ring buffering seq 5..7", stCls: "run-sun", pct: 75, barCls: "sun", active: true, left: isZh ? "任务不中断 · 持续写入缓冲" : "task continues · buffering", right: isZh ? "等待 task.attach" : "awaiting attach" }
            ],
            caption: isZh
              ? "<strong>阶段 2 · 提前预取与断线缓冲：</strong>工具结束前 <code>ctx.hint({ state: \"prefetch\" })</code> 将 KV 升回 L1；同时 UDS 链路在 <code>seq 4</code> 意外中断，但任务不中止，<code>seq 5..7</code> 安全落入环形重放缓冲区。"
              : "<strong>Phase 2 · Prefetch + disconnect buffering:</strong> <code>ctx.hint({ state: \"prefetch\" })</code> promotes KV back to L1 before pytest returns; UDS drops at <code>seq 4</code>, yet generation continues into the bounded replay ring (<code>seq 5..7</code>).",
            wire: [
              { dir: "req", ts: "09.60s", msg: 'ctx.hint { ctx_id: "ctx_91", state: "prefetch", eta_ms: 400 }' },
              { dir: "push", ts: "09.63s", msg: 'kv/residency { ctx_id: "ctx_91", prev_tier: "l1.5", tier: "l1" }' },
              { dir: "push", ts: "10.05s", msg: 'task/event { task_id: "tsk_99", seq: 5..7, buffered_in_ring: true }' }
            ]
          },
          {
            hud: { ttft: isZh ? "0 缺口 0 重复" : "0 Gaps · 0 Dupes", ttftCls: "good", saved: isZh ? "28 ms NVMe 兜底" : "28 ms L2 Ready", slots: "1 / 4", tier: isZh ? "L1 热驻留" : "L1 Hot", seq: isZh ? "WS 续传 seq 8" : "WS Live seq 8" },
            kv: { l1: 58, l15: 18, l2: 20, hot: "l1" },
            slots: [
              { name: isZh ? "槽位 0 · 编程智能体（持续输出）" : "Slot 0 · Coding Agent (Streaming)", state: isZh ? "WS 实时流 seq 8+" : "WS live stream seq 8+", stCls: "run-teal", pct: 94, barCls: "teal", active: true, left: isZh ? "重放 (4, 7] → 原子衔接 >7" : "replay (4, 7] → live >7", right: isZh ? "0 词元丢失" : "0 lost tokens" },
              { name: isZh ? "跨传输交接 · UDS → WebSocket" : "Transport Handoff · UDS → WS", state: isZh ? "UDS → /v1/oasp/ws 成功" : "UDS → /v1/oasp/ws OK", stCls: "run-teal", pct: 100, barCls: "teal", active: false, left: isZh ? "严格单调递增序号" : "strictly monotonic seq", right: isZh ? "过期返回 -32013" : "expired → -32013" },
              { name: isZh ? "纪元护栏 · 进程重启校验" : "Epoch Guard · Restart Check", state: isZh ? "epoch 校验一致" : "epoch verified", stCls: "run-rose", pct: 100, barCls: "rose", active: false, left: isZh ? "支持 L2 NVMe 28 ms 恢复" : "28 ms L2 NVMe restore ready", right: isZh ? "幂等去重 900 秒" : "idempotency 900 s" }
            ],
            caption: isZh
              ? "<strong>阶段 3 · 跨传输原子重放：</strong>客户端经局域网 WebSocket 调用 <code>task.attach(after_seq: 4)</code>，服务端原子重放 <code>seq 5..7</code> 并直接切入实时流 <code>seq 8</code>（零缺口、零重复）。"
              : "<strong>Phase 3 · Atomic cross-transport replay:</strong> The client reconnects over LAN WebSocket via <code>task.attach(after_seq: 4)</code>, atomically replaying <code>seq 5..7</code> and transitioning directly to live <code>seq 8</code> with zero gaps or duplicates.",
            wire: [
              { dir: "req", ts: "10.12s", msg: 'WS task.attach { task_id: "tsk_99", after_seq: 4 }' },
              { dir: "res", ts: "10.13s", msg: 'result { task_id: "tsk_99", state: "generating", replayed: 3, latest_seq: 7 }' },
              { dir: "push", ts: "10.15s", msg: 'task/event { task_id: "tsk_99", seq: 8, type: "task.delta", delta: "All 14 tests pass." }' }
            ]
          }
        ],
        fifo: [
          {
            hud: { ttft: isZh ? "L1 被盲淘汰" : "KV Evicted", ttftCls: "bad", saved: isZh ? "0 词元" : "0 tok", slots: isZh ? "无分层卸载" : "No L1.5 Tier", tier: isZh ? "LRU 盲淘汰" : "Blind LRU", seq: "HTTP SSE" },
            kv: { l1: 94, l15: 0, l2: 0, hot: "l1" },
            slots: [
              { name: isZh ? "编程智能体 · 10 秒 pytest 等待" : "Coding Agent · 10s pytest Wait", state: isZh ? "L1 缓存遭其他请求挤出" : "KV evicted blindly by LRU", stCls: "run-verm", pct: 12, barCls: "verm", active: false, left: isZh ? "无 tool_wait 分级提示" : "no tool_wait hint", right: isZh ? "无 L1.5 卸载通道" : "no L1.5 RAM tier" },
              { name: isZh ? "伴随智能体 · 争夺有限显存" : "Peer Agent · VRAM Contention", state: isZh ? "触发频繁缓存驱逐" : "causing cache thrashing", stCls: "run-verm", pct: 68, barCls: "verm", active: true, left: isZh ? "缓存命中率骤降" : "KV hit rate drops", right: isZh ? "无 kv/residency 通知" : "no residency push" }
            ],
            caption: isZh
              ? "<strong>HTTP FIFO 阶段 1 · 工具等待期间盲淘汰：</strong>无 <code>ctx.hint</code> 提示时，10 秒工具执行期间闲置的 14K KV 前缀被 LRU 静默淘汰出显存。"
              : "<strong>HTTP FIFO Phase 1 · Blind LRU eviction:</strong> Without <code>ctx.hint</code>, the idle 14K KV prefix is silently evicted from VRAM during the 10-second tool run.",
            wire: [
              { dir: "err", ts: "06.20s", msg: isZh ? "LRU 在 pytest 期间驱逐 14K KV 缓存（无 L1.5 分级迁移）" : "LRU evicted 14K KV prefix during pytest wait (no L1.5 tiering)" }
            ]
          },
          {
            hud: { ttft: isZh ? "SSE 断流丢失" : "SSE Stream Lost", ttftCls: "bad", saved: isZh ? "0 词元" : "0 tok", slots: isZh ? "半程作废" : "Output Lost", tier: isZh ? "需冷预填充" : "Cold Re-Prefill", seq: isZh ? "连接断开" : "Disconnected" },
            kv: { l1: 95, l15: 0, l2: 0, hot: "l1" },
            slots: [
              { name: isZh ? "编程智能体 · 断线重连失败" : "Coding Agent · Socket Dropped", state: isZh ? "已生成片段丢失" : "partial stream lost", stCls: "run-verm", pct: 35, barCls: "verm", active: false, left: isZh ? "无 task.attach 序号重放" : "no task.attach(after_seq)", right: isZh ? "无法跨传输接管" : "no UDS→WS switch" },
              { name: isZh ? "重试请求 · 被迫冷启动" : "Retry Call · Cold Start", state: isZh ? "全量重算 14.3K 词元" : "re-prefilling 14.3K cold", stCls: "run-verm", pct: 40, barCls: "verm", active: true, left: isZh ? "无 idempotency_key 去重" : "no idempotency_key", right: isZh ? "重复扣费/耗电" : "duplicate GPU burn" }
            ],
            caption: isZh
              ? "<strong>HTTP FIFO 阶段 2 · 断线无法续传：</strong>SSE 套接字中断后没有有界序号缓冲区，客户端只能重新发送完整 HTTP 请求并触发冷预填充。"
              : "<strong>HTTP FIFO Phase 2 · Dropped stream forces retry:</strong> When the SSE socket drops, there is no sequence ring buffer—the client must retry the entire HTTP call cold.",
            wire: [
              { dir: "err", ts: "10.12s", msg: isZh ? "SSE 连接断开 — 无 task.attach 重放，被迫全量重发请求" : "SSE disconnected — no task.attach replay, full request resent" }
            ]
          },
          {
            hud: { ttft: isZh ? "全量重跑耗时翻倍" : "2× Total Time", ttftCls: "bad", saved: isZh ? "0 词元" : "0 tok", slots: isZh ? "双倍算力开销" : "2× GPU Burn", tier: isZh ? "冷启动恢复" : "Cold Recovery", seq: isZh ? "无幂等保护" : "No Idempotency" },
            kv: { l1: 92, l15: 0, l2: 0, hot: "l1" },
            slots: [
              { name: isZh ? "编程智能体 · 重跑完成" : "Coding Agent · Retry Finished", state: isZh ? "总延迟增加 2.4 倍" : "2.4× total latency", stCls: "run-verm", pct: 100, barCls: "verm", active: false, left: isZh ? "重复预填充 + 重复解码" : "duplicate prefill + decode", right: isZh ? "重启需冷重建" : "cold restart rebuild" },
              { name: isZh ? "故障恢复能力" : "Fault Tolerance", state: isZh ? "无纪元 · 无重放 · 无 L2" : "no epoch · no ring · no L2", stCls: "run-verm", pct: 10, barCls: "dim", active: false, left: isZh ? "长程智能体脆弱" : "fragile long-running agents", right: isZh ? "状态难以对齐" : "hard to recover state" }
            ],
            caption: isZh
              ? "<strong>对比结果 · 脆弱的断线重算循环：</strong>缺少三级 KV 迁移、有界重放与幂等键时，一次短暂网络抖动即可造成整轮推理推倒重来。"
              : "<strong>Result · Fragile full-retry loop:</strong> Without 3-tier KV hints, bounded replay, and idempotency keys, a brief socket blip discards the whole turn.",
            wire: [
              { dir: "err", ts: "14.80s", msg: isZh ? "完整重跑结束（重复消耗 14.3K 预填充与已生成词元）" : "Full cold retry completed (14.3K prefill + prior tokens recomputed)" }
            ]
          }
        ]
      },

      deadline: {
        oasp: [
          {
            hud: { ttft: isZh ? "28.3 ms 快拒" : "28.3 ms Shed", ttftCls: "warn", saved: isZh ? "保护 1 GPU 槽" : "1 Slot Saved", slots: isZh ? "4 / 4 满载" : "4 / 4 full", tier: isZh ? "过载准入保护" : "Admission Guard", seq: "error -32020" },
            kv: { l1: 88, l15: 42, l2: 30, hot: "l1" },
            slots: [
              { name: isZh ? "过载语音请求（deadline 400 ms，预估 1,450 ms）" : "Strict Voice Req (deadline 400ms, est 1,450ms)", state: isZh ? "准入快拒 -32020（28.3 ms）" : "fast-fail -32020 (28.3 ms)", stCls: "run-verm", pct: 100, barCls: "verm", active: false, left: isZh ? "drop_if_missed 立即止损" : "drop_if_missed triggered", right: isZh ? "0 GPU 槽位浪费" : "0 GPU cycles wasted" },
              { name: isZh ? "低优后台任务（排队中 · 已等 7 秒）" : "Background Task (queued · 7 s waited)", state: isZh ? "老化加分中（上限 199）" : "aging toward cap 199", stCls: "run-sun", pct: 46, barCls: "sun", active: true, left: isZh ? "eff_prio 34（不抢占交互类）" : "eff_prio 34 (below interactive)", right: isZh ? "距 wrr_floor 还剩 3 秒" : "3 s until wrr_floor" },
              { name: isZh ? "子智能体（申请 240，上限 180）" : "Subagent (req 240, ceiling 180)", state: isZh ? "ACL 钳制为 180" : "ACL clamped to 180", stCls: "run-teal", pct: 64, barCls: "teal", active: true, left: isZh ? "effective_schedule.clamped: true" : "effective_schedule.clamped: true", right: isZh ? "无法冒充交互级" : "ceiling enforced" }
            ],
            caption: isZh
              ? "<strong>阶段 1 · 28.3 ms 过载快拒与权限钳制：</strong>无法满足 400 ms 截止时间的请求在准入阶段 <strong>28.3 ms</strong> 内返回 <code>-32020</code> 而不空耗 GPU；越权子智能体则被钳制至权限上限 180。"
              : "<strong>Phase 1 · 28.3 ms fast-fail + ACL clamp:</strong> An unachievable 400 ms voice request fails in <strong>28.3 ms</strong> with <code>-32020</code> before touching a GPU slot; an over-privileged subagent clamps cleanly to 180.",
            wire: [
              { dir: "err", ts: "00.03s", msg: 'error { code: -32020, message: "deadline_unachievable", data: { phase: "admission", estimated_ms: 1450, deadline_ms: 400 } }' },
              { dir: "res", ts: "00.05s", msg: 'task.submit(subagent) -> effective_schedule { class: "agent", priority: 180, clamped: true }' }
            ]
          },
          {
            hud: { ttft: isZh ? "wrr_floor 触发" : "wrr_floor Fired", ttftCls: "warn", saved: isZh ? "零任务饿死" : "0 Starvation", slots: "4 / 4", tier: isZh ? "公平保底生效" : "Fairness Floor", seq: "eff_prio 255" },
            kv: { l1: 82, l15: 38, l2: 30, hot: "l1" },
            slots: [
              { name: isZh ? "客户端收到 -32020 后改路至轻载副本" : "Client Re-routed Voice to Peer Replica", state: isZh ? "备用副本 190 ms 响应" : "peer replica 190 ms TTFT", stCls: "run-teal", pct: 80, barCls: "teal", active: true, left: isZh ? "得益于 28.3 ms 快速反馈" : "enabled by 28.3 ms fast-fail", right: isZh ? "体验未受损" : "SLA rescued" },
              { name: isZh ? "低优后台任务（排队满 10.1 秒）" : "Background Task (waited 10.1 s)", state: isZh ? "wrr_floor 提权至 255" : "wrr_floor promoted → 255", stCls: "run-sun", pct: 74, barCls: "sun", active: true, left: isZh ? "触发防饥饿保底策略" : "anti-starvation floor active", right: isZh ? "已获分配执行槽" : "slot granted now" },
              { name: isZh ? "子智能体（已钳制 180）" : "Subagent (clamped 180)", state: isZh ? "稳定解码推进中" : "decoding steadily", stCls: "run-teal", pct: 85, barCls: "teal", active: true, left: isZh ? "遵守调用主体上限" : "principal ceiling respected", right: isZh ? "无邻居干扰" : "fair share kept" }
            ],
            caption: isZh
              ? "<strong>阶段 2 · 防饥饿保底提权：</strong>持续高负载下排队满 10 秒的后台任务自动触发 <code>wrr_floor</code> 提权至 255 获得执行槽位；先前快拒的语音请求已及时改路至轻载副本。"
              : "<strong>Phase 2 · wrr_floor starvation rescue:</strong> After waiting 10 s under sustained load, the background task triggers <code>wrr_floor</code> promotion to 255 and receives a GPU slot while the shed voice turn reroutes cleanly.",
            wire: [
              { dir: "push", ts: "10.02s", msg: 'task/event { task_id: "tsk_bg_old", seq: 2, type: "task.reprioritized", eff_prio: 255 }' },
              { dir: "push", ts: "10.05s", msg: 'engine/state { starvation_policy: "wrr_floor", counters: { deadlines_dropped_total: 1, starvation_promotions_total: 1 } }' }
            ]
          },
          {
            hud: { ttft: isZh ? "集群平稳恢复" : "Cluster Healthy", ttftCls: "good", saved: isZh ? "0 僵尸计算" : "0 Zombie Work", slots: "2 / 4", tier: isZh ? "L1 健康水位" : "L1 Healthy", seq: "overload: false" },
            kv: { l1: 60, l15: 24, l2: 30, hot: "l1" },
            slots: [
              { name: isZh ? "语音请求（轻载副本完成）" : "Voice Req (Completed on Peer)", state: isZh ? "已完成" : "completed", stCls: "run-teal", pct: 100, barCls: "teal", active: false, left: isZh ? "未触发队列雪崩" : "no cascading stall", right: isZh ? "SLA 达标" : "SLA met" },
              { name: isZh ? "低优后台任务（经 wrr_floor 完成）" : "Background Task (Completed via wrr_floor)", state: isZh ? "已完成 · 零饥饿" : "completed · 0 starvation", stCls: "run-teal", pct: 100, barCls: "teal", active: false, left: isZh ? "公平性与高优 SLA 兼得" : "both latency & fairness met", right: isZh ? "槽位已归还" : "slot released" },
              { name: isZh ? "子智能体（已完成）" : "Subagent (Completed)", state: isZh ? "已完成" : "completed", stCls: "run-teal", pct: 100, barCls: "teal", active: false, left: isZh ? "overload 回归 false" : "overload: false", right: isZh ? "活跃槽位 2 / 4" : "active_slots: 2 / 4" }
            ],
            caption: isZh
              ? "<strong>阶段 3 · 过载平稳收敛：</strong>快拒保护、权限钳制与 <code>wrr_floor</code> 协同生效，高优先级延迟达标、低优先级永不饿死、集群迅速回落至健康水位。"
              : "<strong>Phase 3 · Controlled overload recovery:</strong> Admission shedding, principal ceilings, and <code>wrr_floor</code> keep voice responsive, prevent background starvation, and return the cluster to healthy load.",
            wire: [
              { dir: "push", ts: "12.40s", msg: 'task/event { task_id: "tsk_bg_old", seq: 9, type: "task.completed" }' },
              { dir: "push", ts: "12.50s", msg: 'engine/state { active_slots: 2, max_slots: 4, overload: false }' }
            ]
          }
        ],
        fifo: [
          {
            hud: { ttft: isZh ? "僵尸请求入队" : "Doomed Queued", ttftCls: "bad", saved: isZh ? "0 保护" : "0 Protected", slots: isZh ? "4 / 4 拥堵" : "4 / 4 jammed", tier: isZh ? "队列积压" : "Queue Buildup", seq: isZh ? "无快拒" : "No Fast-Fail" },
            kv: { l1: 96, l15: 0, l2: 0, hot: "l1" },
            slots: [
              { name: isZh ? "注定超时的语音请求（预估 1,450 ms）" : "Doomed Voice Req (est 1,450 ms)", state: isZh ? "盲目入队占用席位" : "queued blindly", stCls: "run-verm", pct: 25, barCls: "verm", active: true, left: isZh ? "服务端不知 400 ms 截止时间" : "server blind to 400 ms budget", right: isZh ? "无 -32020 准入保护" : "no -32020 guard" },
              { name: isZh ? "失控子智能体批量洪峰" : "Unclamped Subagent Burst", state: isZh ? "塞满全部队列" : "flooding queue", stCls: "run-verm", pct: 82, barCls: "verm", active: true, left: isZh ? "无调用主体权限上限" : "no principal ACL ceiling", right: isZh ? "挤压实时交互" : "crowds out voice" }
            ],
            caption: isZh
              ? "<strong>HTTP FIFO 阶段 1 · 无准入拦截与洪峰淹没：</strong>服务端不知晓客户端 400 ms 截止时间，亦无法限制失控子智能体并发，所有注定超时的请求全部涌入队列。"
              : "<strong>HTTP FIFO Phase 1 · Blind admission under burst:</strong> Unaware of the 400 ms deadline and lacking principal ceilings, the server queues doomed requests alongside noisy-neighbor bursts.",
            wire: [
              { dir: "req", ts: "00.00s", msg: isZh ? "过载期间所有 HTTP POST 无条件入队（无截止时间或 ACL 上限）" : "All overloaded HTTP POSTs queued blindly (no deadline or ACL ceiling)" }
            ]
          },
          {
            hud: { ttft: isZh ? "400 ms 客户端放弃" : "Client Aborted", ttftCls: "bad", saved: isZh ? "0 保护" : "0 Protected", slots: isZh ? "空耗僵尸算力" : "Zombie Compute", tier: isZh ? "队列雪崩" : "Queue Collapse", seq: isZh ? "重试风暴" : "Retry Storm" },
            kv: { l1: 99, l15: 0, l2: 0, hot: "l1" },
            slots: [
              { name: isZh ? "已超时请求（客户端已断开）" : "Timed-Out Req (Client Gone)", state: isZh ? "引擎仍在空耗 1,450 ms GPU" : "still burning 1,450 ms GPU", stCls: "run-verm", pct: 88, barCls: "verm", active: true, left: isZh ? "400 ms 时客户端已放弃" : "client timed out at 400 ms", right: isZh ? "计算结果写入死连接" : "written into dead socket" },
              { name: isZh ? "客户端自动重试风暴" : "Client Retry Storm", state: isZh ? "重复请求进一步放大拥堵" : "retries amplify congestion", stCls: "run-verm", pct: 95, barCls: "verm", active: true, left: isZh ? "无幂等键与过载背压" : "no idempotency or backpressure", right: isZh ? "雪崩持续恶化" : "cascading overload" }
            ],
            caption: isZh
              ? "<strong>HTTP FIFO 阶段 2 · 僵尸计算与重试风暴：</strong>400 ms 时客户端放弃并重试，引擎仍在为已断开的请求空耗 GPU，进一步推高后续请求延迟。"
              : "<strong>HTTP FIFO Phase 2 · Zombie compute + retry storm:</strong> The client times out at 400 ms and retries while the GPU keeps executing the dead request, amplifying overload.",
            wire: [
              { dir: "err", ts: "00.40s", msg: isZh ? "客户端 400 ms 超时重试，引擎继续空耗 1,450 ms 僵尸算力" : "Client timed out at 400 ms; engine still burns 1,450 ms zombie compute" }
            ]
          },
          {
            hud: { ttft: isZh ? "全集群高延迟" : "Cluster Stalled", ttftCls: "bad", saved: isZh ? "0 保护" : "0 Protected", slots: isZh ? "持续饱和" : "Saturated", tier: isZh ? "不可控排队" : "Unbounded Queue", seq: isZh ? "大面积超时" : "Mass Timeouts" },
            kv: { l1: 99, l15: 0, l2: 0, hot: "l1" },
            slots: [
              { name: isZh ? "实时语音与后台任务" : "Voice & Background Jobs", state: isZh ? "全部陷入高延迟与超时" : "all trapped in high latency", stCls: "run-verm", pct: 100, barCls: "verm", active: false, left: isZh ? "无 wrr_floor · 无 -32020" : "no wrr_floor · no -32020", right: isZh ? "缺乏闭环背压" : "no closed-loop telemetry" },
              { name: isZh ? "集群吞吐效率" : "Goodput Efficiency", state: isZh ? "有效吞吐大幅跌落" : "goodput collapses", stCls: "run-verm", pct: 18, barCls: "dim", active: false, left: isZh ? "大量 GPU 周期用于废弃输出" : "GPU cycles lost to dead calls", right: isZh ? "需人工限流恢复" : "manual throttle needed" }
            ],
            caption: isZh
              ? "<strong>对比结果 · 有效吞吐坍塌：</strong>缺乏准入快拒与闭环遥测时，过载导致大量 GPU 算力浪费在已超时的僵尸请求上。"
              : "<strong>Result · Goodput collapse:</strong> Without admission fast-fail and closed-loop telemetry, overload wastes GPU cycles on already-abandoned calls.",
            wire: [
              { dir: "err", ts: "02.10s", msg: isZh ? "大面积超时与无效算力消耗（缺少 -32020 与 engine/state 背压）" : "Widespread timeouts and discarded compute (no -32020 or engine/state)" }
            ]
          }
        ]
      }
    };

    const slotsEl = arena.querySelector("[data-arena-slots]");
    const wireEl = arena.querySelector("[data-arena-wire]");
    const wireTitleEl = arena.querySelector("[data-arena-wire-title]");
    const wireProtoEl = arena.querySelector("[data-arena-wire-proto]");
    const capEl = arena.querySelector("[data-arena-caption]");
    const playBtn = arena.querySelector("[data-arena-play]");
    const stepBtn = arena.querySelector("[data-arena-step]");
    const resetBtn = arena.querySelector("[data-arena-reset]");
    const modeBtns = arena.querySelectorAll("[data-mode]");
    const scenBtns = arena.querySelectorAll("[data-scen]");

    const hudEls = {
      ttft: arena.querySelector("[data-hud-ttft]"),
      saved: arena.querySelector("[data-hud-saved]"),
      slots: arena.querySelector("[data-hud-slots]"),
      tier: arena.querySelector("[data-hud-tier]"),
      seq: arena.querySelector("[data-hud-seq]")
    };
    const kvEls = {
      l1: arena.querySelector("[data-kv-l1]"),
      l1v: arena.querySelector("[data-kv-l1-val]"),
      l1b: arena.querySelector("[data-kv-l1-bar]"),
      l15: arena.querySelector("[data-kv-l15]"),
      l15v: arena.querySelector("[data-kv-l15-val]"),
      l15b: arena.querySelector("[data-kv-l15-bar]"),
      l2: arena.querySelector("[data-kv-l2]"),
      l2v: arena.querySelector("[data-kv-l2-val]"),
      l2b: arena.querySelector("[data-kv-l2-bar]")
    };

    function getFrames() {
      return SCENARIOS[scen][mode] || SCENARIOS.voice.oasp;
    }

    function updateSlotsInPlace(slotData) {
      if (!slotsEl) return;
      const existing = slotsEl.querySelectorAll(".slot-row");
      if (existing.length !== slotData.length) {
        slotsEl.innerHTML = slotData
          .map(
            (s) => `
          <div class="slot-row">
            <div class="slot-top">
              <span class="slot-name">${escapeHtml(s.name)}</span>
              <span class="slot-state ${s.stCls}">${escapeHtml(s.state)}</span>
            </div>
            <div class="slot-track"><div class="slot-fill ${s.barCls}${s.active ? " is-active" : ""}" style="width:${s.pct}%"></div></div>
            <div class="slot-meta"><span>${escapeHtml(s.left)}</span><span>${escapeHtml(s.right)}</span></div>
          </div>`
          )
          .join("");
        return;
      }
      slotData.forEach((s, i) => {
        const row = existing[i];
        row.querySelector(".slot-name").textContent = s.name;
        const st = row.querySelector(".slot-state");
        st.textContent = s.state;
        st.className = `slot-state ${s.stCls}`;
        const fill = row.querySelector(".slot-fill");
        fill.className = `slot-fill ${s.barCls}${s.active ? " is-active" : ""}`;
        fill.style.width = `${s.pct}%`;
        const metas = row.querySelectorAll(".slot-meta span");
        if (metas[0]) metas[0].textContent = s.left;
        if (metas[1]) metas[1].textContent = s.right;
      });
    }

    function renderArena() {
      const frames = getFrames();
      const idx = Math.min(stepIdx, frames.length - 1);
      const f = frames[idx];

      modeBtns.forEach((b) => {
        const active = b.dataset.mode === mode;
        b.classList.toggle("active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      scenBtns.forEach((b) => {
        const active = b.dataset.scen === scen;
        b.classList.toggle("active", active);
        b.setAttribute("aria-selected", String(active));
      });

      if (wireTitleEl) {
        wireTitleEl.textContent =
          mode === "oasp"
            ? (isZh ? "实时 JSON-RPC 2.0 报文流" : "Live JSON-RPC 2.0 Wire Frames")
            : (isZh ? "HTTP / SSE 请求日志" : "HTTP / SSE Request Log");
      }
      if (wireProtoEl) {
        wireProtoEl.textContent =
          mode === "oasp"
            ? "oasp/1.0-draft"
            : (isZh ? "无状态 HTTP/1.1" : "Stateless HTTP/1.1");
      }

      if (hudEls.ttft) {
        hudEls.ttft.textContent = f.hud.ttft;
        hudEls.ttft.className = "hud-val" + (f.hud.ttftCls ? ` ${f.hud.ttftCls}` : "");
      }
      if (hudEls.saved) { hudEls.saved.textContent = f.hud.saved; hudEls.saved.className = "hud-val " + (mode === "oasp" ? "good" : "bad"); }
      if (hudEls.slots) hudEls.slots.textContent = f.hud.slots;
      if (hudEls.tier) { hudEls.tier.textContent = f.hud.tier; hudEls.tier.className = "hud-val " + (mode === "oasp" ? "warn" : "bad"); }
      if (hudEls.seq) { hudEls.seq.textContent = f.hud.seq; hudEls.seq.className = "hud-val rose"; }

      if (kvEls.l1) kvEls.l1.classList.toggle("hot", f.kv.hot === "l1");
      if (kvEls.l15) kvEls.l15.classList.toggle("warm", f.kv.hot === "l15");
      if (kvEls.l2) kvEls.l2.classList.toggle("cold", f.kv.hot === "l2");
      if (kvEls.l1v) kvEls.l1v.textContent = `${f.kv.l1}%`;
      if (kvEls.l1b) kvEls.l1b.style.width = `${f.kv.l1}%`;
      if (kvEls.l15v) kvEls.l15v.textContent = `${f.kv.l15}%`;
      if (kvEls.l15b) kvEls.l15b.style.width = `${f.kv.l15}%`;
      if (kvEls.l2v) kvEls.l2v.textContent = `${f.kv.l2}%`;
      if (kvEls.l2b) kvEls.l2b.style.width = `${f.kv.l2}%`;

      updateSlotsInPlace(f.slots);

      if (capEl) {
        capEl.innerHTML = f.caption;
        capEl.classList.toggle("fifo-warn", mode === "fifo");
      }

      if (wireEl) {
        const dirLabels = { req: "→ REQ", res: "← RES", push: "⚡ PUSH", err: "✕ ERR" };
        const allWire = [];
        for (let i = 0; i <= idx; i++) {
          frames[i].wire.forEach((w) => allWire.push(w));
        }
        const wireKey = `${scen}:${mode}`;
        const makeWireNode = (w, isNew) => {
          const el = document.createElement("div");
          el.className = `wire-event${isNew ? " is-new" : ""}`;
          el.innerHTML = `<div class="wire-event-head"><span class="wire-dir ${w.dir}">${dirLabels[w.dir] || w.dir}</span><span class="wire-ts">${escapeHtml(w.ts)}</span></div><div class="wire-body">${escapeHtml(w.msg)}</div>`;
          return el;
        };
        if (wireKey === prevWireKey && allWire.length >= prevWireCount && wireEl.children.length === prevWireCount) {
          for (let i = prevWireCount; i < allWire.length; i++) {
            wireEl.appendChild(makeWireNode(allWire[i], true));
          }
        } else {
          wireEl.textContent = "";
          allWire.forEach((w) => wireEl.appendChild(makeWireNode(w, true)));
        }
        prevWireKey = wireKey;
        prevWireCount = allWire.length;
        wireEl.scrollTop = wireEl.scrollHeight;
      }

      if (stepBtn) {
        stepBtn.textContent = isZh
          ? `下一步 (${idx + 1}/${frames.length})`
          : `Step (${idx + 1}/${frames.length})`;
      }
    }

    function stopPlay() {
      playing = false;
      if (timer) { clearInterval(timer); timer = null; }
      if (playBtn) playBtn.textContent = isZh ? "▶ 自动演示" : "▶ Auto-Play";
    }

    function startPlay() {
      stopPlay();
      playing = true;
      if (playBtn) playBtn.textContent = isZh ? "⏸ 暂停演示" : "⏸ Pause";
      timer = setInterval(() => {
        const frames = getFrames();
        stepIdx = (stepIdx + 1) % frames.length;
        renderArena();
      }, 2800);
    }

    modeBtns.forEach((b) => {
      b.addEventListener("click", () => {
        mode = b.dataset.mode;
        stepIdx = Math.min(stepIdx, getFrames().length - 1);
        renderArena();
      });
    });
    scenBtns.forEach((b) => {
      b.addEventListener("click", () => {
        scen = b.dataset.scen;
        stepIdx = 0;
        renderArena();
      });
    });
    if (playBtn) playBtn.addEventListener("click", () => (playing ? stopPlay() : startPlay()));
    if (stepBtn) {
      stepBtn.addEventListener("click", () => {
        stopPlay();
        stepIdx = (stepIdx + 1) % getFrames().length;
        renderArena();
      });
    }
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        stopPlay();
        stepIdx = 0;
        renderArena();
      });
    }

    stepIdx = 1;
    renderArena();
  }

  // 8. Bento Card 1: Interactive KV Tree Inspector ([data-kv-mini])
  const kvMini = document.querySelector("[data-kv-mini]");
  if (kvMini) {
    const KV_INFO = isZh
      ? {
          root: "<strong>ctx_91（根句柄）</strong> · 14,300 词元驻留 L1 · 引用计数 3 · BPE 裁剪热前缀零拷贝共享",
          a: "<strong>ctx_91a（分支 A）</strong> · 继承 14,300 共享词元 + 仅增量预填充 210 词元 · 节省 98.5% 预填充",
          b: "<strong>ctx_91b（分支 B）</strong> · 继承 14,300 共享词元 + 仅增量预填充 185 词元 · 竞态胜出分支",
          c: "<strong>ctx_91c（分支 C）</strong> · 继承 14,300 共享词元 + 仅增量预填充 240 词元 · 支持 ctx.drop(cascade)"
        }
      : {
          root: "<strong>ctx_91 (root)</strong> · 14,300 tok resident in L1 · refcount 3 · BPE-trimmed zero-copy shared prefix",
          a: "<strong>ctx_91a (Branch A)</strong> · inherits 14,300 shared tok + 210 delta tok · 98.5% prefill skipped",
          b: "<strong>ctx_91b (Branch B)</strong> · inherits 14,300 shared tok + 185 delta tok · race winner candidate",
          c: "<strong>ctx_91c (Branch C)</strong> · inherits 14,300 shared tok + 240 delta tok · atomic ctx.drop(cascade)"
        };
    const out = kvMini.querySelector("[data-kv-readout]");
    const btns = kvMini.querySelectorAll("[data-kv-node]");
    btns.forEach((btn) => {
      btn.addEventListener("click", () => {
        btns.forEach((b) => {
          const on = b === btn;
          b.classList.toggle("active", on);
          b.setAttribute("aria-pressed", String(on));
        });
        if (out) out.innerHTML = KV_INFO[btn.dataset.kvNode] || KV_INFO.root;
      });
    });
  }

  // 9. Bento Card 2: Interactive 5-Class Priority Ladder ([data-prio-mini])
  const prioMini = document.querySelector("[data-prio-mini]");
  if (prioMini) {
    const PRIO_INFO = isZh
      ? {
          interactive: "<strong>interactive (220)</strong> · 不可抢占 · 上限 255 · 实时语音与人机交互，可于 4K 分块边界抢占后台预填充。",
          control: "<strong>control (190)</strong> · 不可抢占 · 老化上限 199 · 工具路由器、策略护栏与高优协调控制指令。",
          agent: "<strong>agent (140)</strong> · 不可抢占 · 老化上限 199 · 常规多轮编程/推理智能体，受调用主体 ACL 权限上限约束。",
          batch: "<strong>batch (80)</strong> · 可抢占 · 老化上限 199 · 离线评测与批量文档处理，满 10 秒触发 wrr_floor 保底提权。",
          background: "<strong>background (20)</strong> · 可抢占 · 老化上限 199 · 长上下文压缩与后台索引，支持 pause_in_slot 零重算挂起。"
        }
      : {
          interactive: "<strong>interactive (220)</strong> · non-preemptible · cap 255 · Live voice & chat; preempts background at 4K chunk boundaries.",
          control: "<strong>control (190)</strong> · non-preemptible · aging cap 199 · Tool routers, policy guards, and orchestrator control steps.",
          agent: "<strong>agent (140)</strong> · non-preemptible · aging cap 199 · Standard multi-turn coding/reasoning turns clamped by principal ACL.",
          batch: "<strong>batch (80)</strong> · preemptible · aging cap 199 · Evals & bulk pipelines; promoted by wrr_floor after 10 s queue wait.",
          background: "<strong>background (20)</strong> · preemptible · aging cap 199 · Long compaction & indexing; yields via pause_in_slot with 0 recompute."
        };
    const detail = prioMini.querySelector("[data-prio-detail]");
    const rungs = prioMini.querySelectorAll("[data-prio-cls]");
    rungs.forEach((btn) => {
      btn.addEventListener("click", () => {
        rungs.forEach((b) => {
          const on = b === btn;
          b.classList.toggle("active", on);
          b.setAttribute("aria-pressed", String(on));
        });
        if (detail) detail.innerHTML = PRIO_INFO[btn.dataset.prioCls] || PRIO_INFO.interactive;
      });
    });
  }

  // 10. Bento Card 3: Mini Group-Mode Switcher (with aria-pressed sync)
  const gmRoot = document.querySelector("[data-group-mini]");
  if (gmRoot) {
    const GM_COPY = isZh
      ? {
          race: "race（竞态）：首个成员成功即决议任务组；引擎在下一个解码步内自动取消所有落败兄弟任务，晚交提交返回 -32014 group_closed。",
          quorum: "quorum(k)（法定人数）：满足 k 个成功即决议并取消剩余成员；封闭后若剩余可完成成员不足 k，则立即判定任务组失败。",
          all: "all（全量汇合）：所有已封闭成员完成时汇合返回；当完成率 ≥ 75% 时可自动触发 straggler_boost（+25 慢尾提权）。"
        }
      : {
          race: "race: resolves as soon as the first member succeeds; engine cancels all losing siblings on the next decode step and rejects late joins with -32014 group_closed.",
          quorum: "quorum(k): resolves once k members succeed and cancels remaining tasks; once sealed, fails immediately if fewer than k members can still succeed.",
          all: "all: joins every sealed member; triggers optional straggler_boost (+25 effective priority) once ≥ 75% of sealed members have completed."
        };
    const descEl = gmRoot.querySelector("[data-gm-desc]");
    const gmBtns = gmRoot.querySelectorAll("[data-gm]");
    gmBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        gmBtns.forEach((b) => {
          const on = b === btn;
          b.classList.toggle("active", on);
          b.setAttribute("aria-pressed", String(on));
        });
        if (descEl) descEl.textContent = GM_COPY[btn.dataset.gm] || GM_COPY.race;
      });
    });
  }

  // 11. Bento Card 4: Gentle Live Engine Telemetry Heartbeat (respects prefers-reduced-motion)
  const teleLive = document.querySelector("[data-tele-live]");
  if (teleLive && !reducedMotion) {
    const ttftCell = teleLive.querySelector("[data-tele-ttft]");
    const tierCell = teleLive.querySelector("[data-tele-tiers]");
    const samples = [
      { ttft: "185 ms", tiers: "68 / 14 / 22%" },
      { ttft: "182 ms", tiers: "69 / 13 / 22%" },
      { ttft: "188 ms", tiers: "67 / 15 / 22%" },
      { ttft: "184 ms", tiers: "68 / 14 / 22%" }
    ];
    let tIdx = 0;
    setInterval(() => {
      tIdx = (tIdx + 1) % samples.length;
      if (ttftCell) ttftCell.textContent = samples[tIdx].ttft;
      if (tierCell) tierCell.textContent = samples[tIdx].tiers;
    }, 3400);
  }

  // 12. Interactive Architecture Node Inspector (#architecture)
  const archSection = document.getElementById("architecture");
  if (archSection) {
    const NODES = isZh
      ? {
          clients: {
            title: "智能体运行时与客户端（octos · Harbor · 实时语音 · 旧版 SDK）",
            sec: "§3 · 传输绑定",
            badge: "UDS 117 µs / WSS",
            body: "同机进程通过受 0600/0660 权限保护的 UDS NDJSON 连接（实测 p50 往返 117 µs）；跨主机智能体通过 /v1/oasp/ws 连接并支持二进制帧；现有 OpenAI SDK 经网关兼容适配层直接接入。"
          },
          gateway: {
            title: "网关 / 元调度器（OminiX-API）",
            sec: "§2.3, §4, §12",
            badge: "ACL 上限 · KV 亲和路由",
            body: "集中负责调用主体鉴权（SO_PEERCRED / Bearer）、句柄 ACL、优先级上限钳制（或 -32003 拒绝）、跨副本 kv/residency 亲和路由，以及 /v1/chat/completions 与 /v1/responses 的无损映射。"
          },
          engine: {
            title: "硬件推理引擎（dsv41-serve · OminiX-MLX · vLLM / SGLang）",
            sec: "§7 – §11 · 硬件执行层",
            badge: "pause_in_slot · L1/L1.5/L2",
            body: "直接执行五级优先级队列、4K 分块边界抢占、wrr_floor 防饥饿保底、引擎内任务组兄弟取消、L1 显存 ↔ L1.5 主机内存 ↔ L2 NVMe 条带化 KV 恢复（3,918 词元 28 ms）以及张量并行协同。"
          }
        }
      : {
          clients: {
            title: "Agent Runtimes & Clients (octos · Harbor · Voice UI · OpenAI SDKs)",
            sec: "§3 · Transport Bindings",
            badge: "117 µs UDS / WSS",
            body: "Same-host agents connect over 0600/0660 Unix Domain Sockets (117 µs p50 RTT); LAN/RDMA agents use multiplexed WebSocket (/v1/oasp/ws + binary frames); existing OpenAI SDKs run through gateway adapters."
          },
          gateway: {
            title: "Gateway / Meta-Scheduler (OminiX-API)",
            sec: "§2.3, §4, §12",
            badge: "ACL Ceilings · KV-Affinity Routing",
            body: "Owns principal resolution (SO_PEERCRED / Bearer), per-handle ACLs, priority ceiling clamping (or -32003 rejection), multi-replica kv/residency affinity routing, and OpenAI /v1/responses translation."
          },
          engine: {
            title: "Hardware Inference Engines (dsv41-serve · OminiX-MLX · vLLM / SGLang)",
            sec: "§7 – §11 · Execution Plane",
            badge: "pause_in_slot · L1/L1.5/L2",
            body: "Executes 5-class priority/EDF scheduling, 4K chunk preemption, wrr_floor anti-starvation, in-engine sibling cancellation, striped L1/L1.5/L2 NVMe KV restoration (28 ms for 3,918 tokens), and tensor-parallel collectives."
          }
        };

    const nodes = archSection.querySelectorAll("[data-arch-node]");
    const insTitle = archSection.querySelector("[data-arch-title]");
    const insBody = archSection.querySelector("[data-arch-body]");
    const insSec = archSection.querySelector("[data-arch-sec]");
    const insBadge = archSection.querySelector("[data-arch-badge]");

    function selectArch(key) {
      const info = NODES[key] || NODES.gateway;
      nodes.forEach((n) => {
        const on = n.dataset.archNode === key;
        n.classList.toggle("selected", on);
        n.setAttribute("aria-pressed", String(on));
      });
      if (insTitle) insTitle.textContent = info.title;
      if (insBody) insBody.textContent = info.body;
      if (insSec) insSec.textContent = info.sec;
      if (insBadge) insBadge.textContent = info.badge;
    }
    nodes.forEach((n) => {
      n.addEventListener("click", () => selectArch(n.dataset.archNode));
      n.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          selectArch(n.dataset.archNode);
        }
      });
    });
    selectArch("gateway");
  }

  // 13. Quickstart Multi-Tab Terminal (#quickstart) — 100% Schema-Valid + Bilingual
  const qsRoot = document.getElementById("quickstart");
  if (qsRoot) {
    const SNIPPETS = isZh
      ? {
          python: {
            label: "python3 · 异步 UDS 客户端（仅用标准库）",
            code: `import asyncio, json

async def oasp_session(sock="/var/run/ominix/oasp.sock"):
    r, w = await asyncio.open_unix_connection(sock)
    async def rpc(req_id, method, params):
        w.write((json.dumps({"jsonrpc": "2.0", "id": req_id, "method": method, "params": params}) + "\\n").encode())
        await w.drain()
        return json.loads((await r.readline()).decode())

    # 1. 连接握手与协议能力集协商
    hello = await rpc(1, "oasp/hello", {"protocol": "oasp/1.0-draft", "profiles": ["oasp.core.v1", "oasp.sched.v1"]})

    # 2. 通过 ctx.fork 一次预热共享仓库前缀至 L1 KV 缓存
    ctx = await rpc(2, "ctx.fork", {
        "idempotency_key": "repo-root-v4",
        "model": "deepseek-v41",
        "instructions": "你是资深系统工程师。",
        "items": [{"role": "user", "content": "共享代码库上下文（14K 词元）..."}],
        "warm": "eager"
    })

    # 3. 提交带拆分首词元截止时间的交互式任务
    task = await rpc(3, "task.submit", {
        "model": "deepseek-v41",
        "modality": "llm",
        "ctx_id": ctx["result"]["ctx_id"],
        "delta": [{"role": "user", "content": "定位 KV 淘汰竞态条件。"}],
        "schedule": {"class": "interactive", "priority": 220, "ttft_deadline_ms": 350, "deadline_policy": "drop_if_missed"}
    })
    print("已准入:", task["result"]["task_id"], "纪元:", hello["result"]["engine_epoch_id"])`
          },
          ws: {
            label: "websocat / wss · 局域网或 RDMA 网关",
            code: `# 连接至 OminiX-API WebSocket 控制平面
websocat -H "Authorization: Bearer $OASP_TOKEN" ws://cluster.lan:8080/v1/oasp/ws

# 第 1 帧：协商协议能力集并获取有界事件重放窗口
{"jsonrpc":"2.0","id":1,"method":"oasp/hello","params":{"protocol":"oasp/1.0-draft","profiles":["oasp.core.v1","oasp.sched.v1","oasp.group.v1"]}}

# 第 2 帧：创建共享同一预热上下文的三路 race 任务组
{"jsonrpc":"2.0","id":2,"method":"group.create","params":{"policy":"race","expected_members":3,"shared_ctx_id":"ctx_91"}}

# 第 3 帧：网络抖动后按序号原子重放并续接实时流
{"jsonrpc":"2.0","id":3,"method":"task.attach","params":{"task_id":"tsk_1042","after_seq":12}}`
          },
          openai: {
            label: "curl · /v1/responses 经网关映射至 OASP（§12.1）",
            code: `# 现有 OpenAI SDK 无需改动即可经 OminiX-API 接入（§12.1）
# store x prompt_cache_retention 自动映射为 ctx.fork + ctx.pin + task.submit
curl -sS http://127.0.0.1:8080/v1/responses \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer $OMINIX_KEY" \\
  -d '{
    "model": "deepseek-v41",
    "previous_response_id": "resp_01J9X",
    "input": "复查失败的单元测试并给出修复补丁。",
    "store": true,
    "prompt_cache_retention": "24h"
  }'`
          },
          conformance: {
            label: "conformance-phase1.json · 里程碑 1 一致性验证",
            code: `# 下载规范 Schema 与 10 项里程碑 1 一致性测试用例集
curl -fsSLO https://www.ominix.ai/oasp/downloads/conformance-phase1.json
curl -fsSLO https://www.ominix.ai/oasp/downloads/oasp-1.0-draft.schema.json

# 运行网关与引擎一致性验证套件（参考实现实测 28/28 + 32/32 通过）
oasp-conformance --socket /var/run/ominix/oasp.sock \\
  --suite conformance-phase1.json \\
  --profiles oasp.core.v1,oasp.sched.v1,oasp.group.v1`
          }
        }
      : {
          python: {
            label: "python3 · async UDS client (stdlib only)",
            code: `import asyncio, json

async def oasp_session(sock="/var/run/ominix/oasp.sock"):
    r, w = await asyncio.open_unix_connection(sock)
    async def rpc(req_id, method, params):
        w.write((json.dumps({"jsonrpc": "2.0", "id": req_id, "method": method, "params": params}) + "\\n").encode())
        await w.drain()
        return json.loads((await r.readline()).decode())

    # 1. Handshake & capability profile negotiation
    hello = await rpc(1, "oasp/hello", {"protocol": "oasp/1.0-draft", "profiles": ["oasp.core.v1", "oasp.sched.v1"]})

    # 2. Warm shared repo prefix once into L1 KV cache via ctx.fork
    ctx = await rpc(2, "ctx.fork", {
        "idempotency_key": "repo-root-v4",
        "model": "deepseek-v41",
        "instructions": "You are a senior systems engineer.",
        "items": [{"role": "user", "content": "Shared repository dossier (14K tokens)..."}],
        "warm": "eager"
    })

    # 3. Submit interactive turn with split TTFT deadline
    task = await rpc(3, "task.submit", {
        "model": "deepseek-v41",
        "modality": "llm",
        "ctx_id": ctx["result"]["ctx_id"],
        "delta": [{"role": "user", "content": "Pinpoint the KV eviction race condition."}],
        "schedule": {"class": "interactive", "priority": 220, "ttft_deadline_ms": 350, "deadline_policy": "drop_if_missed"}
    })
    print("Admitted:", task["result"]["task_id"], "epoch:", hello["result"]["engine_epoch_id"])`
          },
          ws: {
            label: "websocat / wss · LAN or RDMA gateway",
            code: `# Connect to OminiX-API WebSocket control plane
websocat -H "Authorization: Bearer $OASP_TOKEN" ws://cluster.lan:8080/v1/oasp/ws

# Frame 1: Negotiate profiles & discover replay ring bounds
{"jsonrpc":"2.0","id":1,"method":"oasp/hello","params":{"protocol":"oasp/1.0-draft","profiles":["oasp.core.v1","oasp.sched.v1","oasp.group.v1"]}}

# Frame 2: Create 3-way race group sharing one warmed context
{"jsonrpc":"2.0","id":2,"method":"group.create","params":{"policy":"race","expected_members":3,"shared_ctx_id":"ctx_91"}}

# Frame 3: Reconnect after network drop with gap-free atomic replay
{"jsonrpc":"2.0","id":3,"method":"task.attach","params":{"task_id":"tsk_1042","after_seq":12}}`
          },
          openai: {
            label: "curl · /v1/responses mapped onto OASP (§12.1)",
            code: `# Existing OpenAI SDKs work unchanged via OminiX-API (§12.1)
# store x prompt_cache_retention maps to ctx.fork + ctx.pin + task.submit
curl -sS http://127.0.0.1:8080/v1/responses \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer $OMINIX_KEY" \\
  -d '{
    "model": "deepseek-v41",
    "previous_response_id": "resp_01J9X",
    "input": "Run a second pass over the failing unit test.",
    "store": true,
    "prompt_cache_retention": "24h"
  }'`
          },
          conformance: {
            label: "conformance-phase1.json · Milestone 1 verification",
            code: `# Download JSON Schema Draft 2020-12 and 10 Milestone 1 cases
curl -fsSLO https://www.ominix.ai/oasp/downloads/conformance-phase1.json
curl -fsSLO https://www.ominix.ai/oasp/downloads/oasp-1.0-draft.schema.json

# Run gateway & engine conformance suites (reference: 28/28 + 32/32 PASS)
oasp-conformance --socket /var/run/ominix/oasp.sock \\
  --suite conformance-phase1.json \\
  --profiles oasp.core.v1,oasp.sched.v1,oasp.group.v1`
          }
        };

    const tabs = qsRoot.querySelectorAll("[data-qs-tab]");
    const barLabel = qsRoot.querySelector("[data-qs-label]");
    const pre = qsRoot.querySelector("[data-qs-code]");

    function highlightQuickstart(src) {
      return src
        .split("\n")
        .map((line) => {
          const esc = escapeHtml(line);
          if (/^[ \t]*#/.test(line)) {
            return `<span class="jc">${esc}</span>`;
          }
          return esc
            .replace(/("([^"\\]|\\.)*")/g, '<span class="js">$1</span>')
            .replace(/\b(import|async|def|await|return|print|curl|websocat|oasp-conformance)\b/g, '<span class="jk">$1</span>');
        })
        .join("\n");
    }

    function renderQs(key) {
      const s = SNIPPETS[key] || SNIPPETS.python;
      tabs.forEach((b) => {
        const active = b.dataset.qsTab === key;
        b.setAttribute("aria-selected", String(active));
        b.classList.toggle("active", active);
      });
      if (barLabel) barLabel.textContent = s.label;
      if (pre) {
        pre.dataset.raw = s.code;
        pre.innerHTML = highlightQuickstart(s.code);
      }
    }

    tabs.forEach((b) => b.addEventListener("click", () => renderQs(b.dataset.qsTab)));
    renderQs("python");
  }

  // 14. Interactive Wire Explorer (#wire-explorer)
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
        const active = b.dataset.id === ex.id;
        b.setAttribute("aria-selected", String(active));
        b.classList.toggle("active", active);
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
          `<button type="button" role="tab" data-id="${ex.id}" aria-selected="${i === 0}" class="${i === 0 ? "active" : ""}">${escapeHtml(ex.label)}</button>`
      )
      .join("");
    tabsEl.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-id]");
      if (btn) renderWire(btn.dataset.id);
    });
    renderWire(examples[0].id);
  }

  // 15. Interactive Scheduler & Privilege Ceiling Math Lab (#sched-sim)
  // Strictly implements normative §4.3, §8.3, and §11.1 delta_slack (+20 <=500ms, +10 <=2000ms)
  const sim = document.getElementById("sched-sim");
  if (sim) {
    const CLASS_DEFAULTS = {
      interactive: { prio: 220, rank: 4, preemptible: false },
      control: { prio: 190, rank: 3, preemptible: false },
      agent: { prio: 140, rank: 2, preemptible: false },
      batch: { prio: 80, rank: 1, preemptible: true },
      background: { prio: 20, rank: 0, preemptible: true }
    };
    const PRESETS = {
      voice:    { cls: "interactive", prio: 220, ceil: 255, policy: "drop_if_missed", ttft: 400,  est: 185,  wait: 0,  strag: false },
      clamped:  { cls: "agent",       prio: 240, ceil: 180, policy: "best_effort",    ttft: 1200, est: 650,  wait: 3,  strag: false },
      shed:     { cls: "interactive", prio: 220, ceil: 255, policy: "drop_if_missed", ttft: 400,  est: 1450, wait: 0,  strag: false },
      wrr:      { cls: "background",  prio: 20,  ceil: 100, policy: "best_effort",    ttft: 0,    est: 900,  wait: 11, strag: false },
      straggler:{ cls: "agent",       prio: 145, ceil: 200, policy: "best_effort",    ttft: 1000, est: 620,  wait: 4,  strag: true }
    };

    const clsEl = sim.querySelector("#sim-class");
    const prioEl = sim.querySelector("#sim-prio");
    const ceilEl = sim.querySelector("#sim-ceiling");
    const waitEl = sim.querySelector("#sim-wait");
    const ttftEl = sim.querySelector("#sim-ttft");
    const estEl = sim.querySelector("#sim-est");
    const policyEl = sim.querySelector("#sim-policy");
    const stragEl = sim.querySelector("#sim-straggler");
    const presetBtns = sim.querySelectorAll("[data-sim-preset]");

    function clearPresets() {
      presetBtns.forEach((b) => {
        b.classList.remove("active");
        b.setAttribute("aria-pressed", "false");
      });
    }

    clsEl.addEventListener("change", () => {
      prioEl.value = CLASS_DEFAULTS[clsEl.value].prio;
      clearPresets();
      updateSim();
    });

    presetBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const p = PRESETS[btn.dataset.simPreset];
        if (!p) return;
        clsEl.value = p.cls;
        prioEl.value = p.prio;
        ceilEl.value = p.ceil;
        policyEl.value = p.policy;
        ttftEl.value = p.ttft;
        estEl.value = p.est;
        waitEl.value = p.wait;
        stragEl.checked = p.strag;
        presetBtns.forEach((b) => {
          const on = b === btn;
          b.classList.toggle("active", on);
          b.setAttribute("aria-pressed", String(on));
        });
        updateSim();
      });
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
      const slackMs = ttftDeadline - estTtft;
      const slackBoost =
        ttftDeadline > 0 && estTtft > 0 && slackMs >= 0
          ? (slackMs <= 500 ? 20 : slackMs <= 2000 ? 10 : 0)
          : 0;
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
              delta_slack: slackBoost,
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

    sim.querySelectorAll("input, select").forEach((el) =>
      el.addEventListener("input", () => {
        clearPresets();
        updateSim();
      })
    );
    updateSim();
  }

  // 16. Copyable Section Anchor Links on spec.html & tutorial.html
  document.querySelectorAll(".doc-article section[id] > h2").forEach((h2) => {
    const sec = h2.parentElement;
    if (!sec || !sec.id || h2.querySelector(".anchor-link")) return;
    const a = document.createElement("a");
    a.className = "anchor-link";
    a.href = `#${sec.id}`;
    a.textContent = "#";
    a.setAttribute("aria-label", isZh ? `复制本节链接 ${sec.id}` : `Copy link to section ${sec.id}`);
    a.addEventListener("click", async () => {
      try {
        const url = `${window.location.origin}${window.location.pathname}#${sec.id}`;
        await navigator.clipboard.writeText(url);
        a.textContent = "✓";
        setTimeout(() => { a.textContent = "#"; }, 1200);
      } catch {}
    });
    h2.appendChild(a);
  });

  // 17. Scroll-Spy TOC & Floating Auto-Hide Spec Drawer on spec.html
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

    // Floating Auto-Hide TOC Drawer for Formal Specification (spec.html)
    const specToc = document.querySelector("body.spec-page .toc.floating-toc");
    if (specToc && !specToc.dataset.floatingMounted) {
      specToc.dataset.floatingMounted = "1";
      const canHover = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
      let isOpen = false;
      let isPinned = false;
      let hideTimer = null;
      let idleTimer = null;
      let openedAtScrollY = window.scrollY || 0;
      let openedAtTime = 0;

      // Upgrade TOC title bar with Pin & Close controls
      const oldTitle = specToc.querySelector(".toc-title");
      const head = document.createElement("div");
      head.className = "toc-head";
      if (oldTitle) head.appendChild(oldTitle);
      const headBtns = document.createElement("div");
      headBtns.className = "toc-head-btns";
      const pinBtn = document.createElement("button");
      pinBtn.type = "button";
      pinBtn.className = "toc-mini-btn";
      pinBtn.textContent = isZh ? "固定" : "Pin";
      pinBtn.setAttribute("aria-pressed", "false");
      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "toc-mini-btn";
      closeBtn.textContent = "×";
      closeBtn.setAttribute("aria-label", isZh ? "隐藏规范目录" : "Hide specification contents");
      headBtns.appendChild(pinBtn);
      headBtns.appendChild(closeBtn);
      head.appendChild(headBtns);
      specToc.insertBefore(head, specToc.firstChild);

      // Reading progress widget inside the floating spec drawer
      const progBox = document.createElement("div");
      progBox.className = "progress-box";
      progBox.innerHTML = `<div class="progress-label"><span id="spec-read-pct">${isZh ? "阅读进度 0%" : "Progress 0%"}</span><span>${isZh ? "16 个章节" : "16 sections"}</span></div><div class="progress-track"><div class="progress-fill" id="spec-read-fill"></div></div>`;
      specToc.appendChild(progBox);
      const specProgPct = progBox.querySelector("#spec-read-pct");
      const specProgFill = progBox.querySelector("#spec-read-fill");

      const hint = document.createElement("div");
      hint.className = "toc-hint";
      hint.textContent = isZh ? "移出自动隐藏 · 按 [ 键快速展开" : "Auto-hides on leave · press [ to toggle";
      specToc.appendChild(hint);

      // Left-edge hover reveal hotzone (desktop)
      const edgeZone = document.createElement("div");
      edgeZone.className = "toc-edge-zone";
      edgeZone.setAttribute("aria-hidden", "true");
      document.body.appendChild(edgeZone);

      // Click-away backdrop (mobile / touch)
      const backdrop = document.createElement("div");
      backdrop.className = "toc-backdrop";
      backdrop.setAttribute("aria-hidden", "true");
      document.body.appendChild(backdrop);

      // Floating Auto-Hide Edge Handle (desktop) / Bottom-Right Pill (mobile)
      const fab = document.createElement("button");
      fab.type = "button";
      fab.className = "toc-fab";
      fab.title = isZh ? "规范目录 — 悬停左侧边缘或按 [ 键切换" : "Specification Contents — hover left edge or press [ to toggle";
      fab.setAttribute("aria-expanded", "false");
      if (!specToc.id) specToc.id = "spec-toc-drawer";
      fab.setAttribute("aria-controls", specToc.id);
      fab.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h12M4 17h16"/></svg><span class="toc-fab-label">${isZh ? "规范目录" : "Contents"}</span><span class="toc-fab-rail" aria-hidden="true"><span class="toc-fab-rail-fill"></span></span><span class="toc-fab-prog">0%</span>`;
      document.body.appendChild(fab);
      const fabProgEl = fab.querySelector(".toc-fab-prog");
      const fabRailFillEl = fab.querySelector(".toc-fab-rail-fill");

      function clearHide() {
        if (hideTimer) {
          clearTimeout(hideTimer);
          hideTimer = null;
        }
      }

      function openDrawer() {
        clearHide();
        isOpen = true;
        openedAtScrollY = window.scrollY || 0;
        openedAtTime = Date.now();
        specToc.classList.add("is-open");
        fab.classList.add("is-hidden");
        fab.setAttribute("aria-expanded", "true");
        if (!canHover) backdrop.classList.add("show");
      }

      function closeDrawer(force = false) {
        clearHide();
        if (isPinned && !force) return;
        isOpen = false;
        specToc.classList.remove("is-open");
        fab.classList.remove("is-hidden");
        fab.setAttribute("aria-expanded", "false");
        backdrop.classList.remove("show");
      }

      function scheduleAutoHide(delayMs = 360) {
        clearHide();
        if (isPinned) return;
        hideTimer = setTimeout(() => closeDrawer(false), delayMs);
      }

      fab.addEventListener("click", () => (isOpen ? closeDrawer(true) : openDrawer()));
      closeBtn.addEventListener("click", () => {
        isPinned = false;
        pinBtn.setAttribute("aria-pressed", "false");
        pinBtn.textContent = isZh ? "固定" : "Pin";
        closeDrawer(true);
      });
      pinBtn.addEventListener("click", () => {
        isPinned = !isPinned;
        pinBtn.setAttribute("aria-pressed", String(isPinned));
        pinBtn.textContent = isPinned ? (isZh ? "已固定" : "Pinned") : (isZh ? "固定" : "Pin");
        if (isPinned) {
          clearHide();
          backdrop.classList.remove("show");
        }
      });
      backdrop.addEventListener("click", () => closeDrawer(true));

      if (canHover) {
        fab.addEventListener("mouseenter", openDrawer);
        edgeZone.addEventListener("mouseenter", openDrawer);
        specToc.addEventListener("mouseenter", clearHide);
        specToc.addEventListener("mouseleave", () => scheduleAutoHide(360));
        fab.addEventListener("mouseleave", () => {
          if (isOpen) scheduleAutoHide(400);
        });
      }

      links.forEach((a) => {
        a.addEventListener("click", () => {
          if (!isPinned) setTimeout(() => closeDrawer(false), 120);
        });
      });

      document.addEventListener("click", (e) => {
        if (!isOpen || isPinned) return;
        if (!specToc.contains(e.target) && !fab.contains(e.target)) {
          closeDrawer(false);
        }
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && isOpen) {
          closeDrawer(true);
          fab.focus();
        } else if (
          e.key === "[" &&
          !/INPUT|TEXTAREA|SELECT/.test((document.activeElement && document.activeElement.tagName) || "")
        ) {
          e.preventDefault();
          if (isOpen) closeDrawer(true);
          else openDrawer();
        }
      });

      const syncSpecRead = () => {
        const y = window.scrollY || 0;
        const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        const pct = Math.min(100, Math.max(0, Math.round((y / max) * 100)));
        if (specProgFill) specProgFill.style.width = `${pct}%`;
        if (specProgPct) specProgPct.textContent = isZh ? `阅读进度 ${pct}%` : `Progress ${pct}%`;
        if (fabProgEl) fabProgEl.textContent = `${pct}%`;
        if (fabRailFillEl) fabRailFillEl.style.height = `${pct}%`;

        if (isOpen && !isPinned && Date.now() - openedAtTime > 380 && Math.abs(y - openedAtScrollY) > 90) {
          closeDrawer(false);
        }
        fab.classList.remove("is-idle");
        if (idleTimer) clearTimeout(idleTimer);
        idleTimer = setTimeout(() => {
          if (!isOpen) fab.classList.add("is-idle");
        }, 1600);
      };
      window.addEventListener("scroll", syncSpecRead, { passive: true });
      syncSpecRead();
    }
  }

  // 18. Interactive Wire Reference & Filter on schema.html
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
                  <p style="font-size:13.5px"><strong>${escapeHtml(ui.refRequired || "Required:")}</strong> ${m.required.length ? m.required.map((r) => `<code>${escapeHtml(r)}</code>`).join(" ") : `<em>${escapeHtml(ui.refNone || "none")}</em>`}</p>
                  <p style="font-size:13.5px;margin-top:5px"><strong>${escapeHtml(ui.refOptional || "Optional:")}</strong> ${m.optional.length ? m.optional.map((o) => `<code>${escapeHtml(o)}</code>`).join(" ") : `<em>${escapeHtml(ui.refNone || "none")}</em>`}</p>
                </div>
                <div>
                  <div class="kpi-label" style="margin-bottom:6px">${escapeHtml(ui.refResultErrors || "Result & Error Codes")}</div>
                  <p style="font-size:13.5px"><code>${escapeHtml(m.returns)}</code></p>
                  <p style="font-size:13.5px;margin-top:5px"><strong>${escapeHtml(ui.refErrorsLabel || "Errors:")}</strong> ${m.errors.length ? m.errors.map((e) => `<code>${escapeHtml(e)}</code>`).join(" ") : `<em>${escapeHtml(ui.refJsonRpcStandard || "JSON-RPC standard")}</em>`}</p>
                </div>
              </div>
              <div class="code-wrap">
                <div class="code-bar">
                  <span class="code-bar-left"><span class="term-lights" aria-hidden="true"><i></i><i></i><i></i></span><span>${escapeHtml(ui.refReqExample || "JSON-RPC 2.0 Request Example")}</span></span>
                  <button type="button" class="copy-btn">${escapeHtml(ui.copy || "Copy")}</button>
                </div>
                <pre class="code" data-raw="${escapeHtml(JSON.stringify(m.example, null, 2))}">${highlightJson(m.example)}</pre>
              </div>
            </div>
          </article>`;
            })
            .join("")
        : `<p class="card" style="color:var(--dim)">${escapeHtml(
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
                <div class="code-bar">
                  <span class="code-bar-left"><span class="term-lights" aria-hidden="true"><i></i><i></i><i></i></span><span>${escapeHtml(ui.refNotifPayload || "Notification Payload")}</span></span>
                  <button type="button" class="copy-btn">${escapeHtml(ui.copy || "Copy")}</button>
                </div>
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
      pillsEl.querySelectorAll("button").forEach((b) => {
        const active = b.dataset.cat === activeCat;
        b.classList.toggle("active", active);
        b.setAttribute("aria-selected", String(active));
      });
      renderRef();
    });
    searchEl.addEventListener("input", renderRef);
    document.addEventListener("keydown", (e) => {
      if ((e.key === "/" || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k")) && document.activeElement !== searchEl && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) {
        e.preventDefault();
        searchEl.focus();
      }
    });
    renderRef();
  }
})();
