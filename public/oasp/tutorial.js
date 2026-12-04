/* OASP Interactive Animated Diagrams & Systems Course Runtime (EN + ZH) */
(() => {
  "use strict";

  const isZh = (document.documentElement.getAttribute("lang") || "en").toLowerCase().startsWith("zh");
  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const T = isZh
    ? {
        play: "播放动画",
        pause: "暂停",
        prev: "上一步",
        next: "下一步",
        reset: "重置",
        stepOf: (i, n) => `步骤 ${i}/${n}`,
        correctPrefix: "回答正确：",
        wrongPrefix: "再想一想：",
        quizProgress: (done, total) => `测验进度 ${done}/${total}`,
        readProgress: (pct) => `阅读进度 ${pct}%`
      }
    : {
        play: "Play",
        pause: "Pause",
        prev: "Prev",
        next: "Next",
        reset: "Reset",
        stepOf: (i, n) => `Step ${i}/${n}`,
        correctPrefix: "Correct: ",
        wrongPrefix: "Not quite: ",
        quizProgress: (done, total) => `Quizzes ${done}/${total}`,
        readProgress: (pct) => `Progress ${pct}%`
      };

  // Generic animation stage controller
  function mountAnimator(rootId, steps, renderStep) {
    const root = document.getElementById(rootId);
    if (!root) return;
    const playBtn = root.querySelector("[data-anim-play]");
    const prevBtn = root.querySelector("[data-anim-prev]");
    const nextBtn = root.querySelector("[data-anim-next]");
    const resetBtn = root.querySelector("[data-anim-reset]");
    const speedBtn = root.querySelector("[data-anim-speed]");
    const dotsEl = root.querySelector("[data-anim-dots]");
    const capEl = root.querySelector("[data-anim-caption]");
    const svg = root.querySelector("svg");

    let idx = 0;
    let timer = null;
    let speed = 1;

    dotsEl.innerHTML = steps
      .map((s, i) => `<button type="button" class="step-dot${i === 0 ? " active" : ""}" data-step="${i}">${i + 1}. ${s.short}</button>`)
      .join("");

    function apply(i) {
      idx = (i + steps.length) % steps.length;
      dotsEl.querySelectorAll(".step-dot").forEach((b, j) => b.classList.toggle("active", j === idx));
      capEl.innerHTML = `<span class="step-tag">[${T.stepOf(idx + 1, steps.length)}]</span>${steps[idx].text}`;
      renderStep(svg, idx);
    }

    function stop() {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
      playBtn.textContent = T.play;
    }

    function start() {
      if (reducedMotion) { apply(idx + 1); return; }
      stop();
      playBtn.textContent = T.pause;
      timer = setInterval(() => {
        if (idx >= steps.length - 1) {
          apply(0);
        } else {
          apply(idx + 1);
        }
      }, Math.round(2800 / speed));
    }

    playBtn.addEventListener("click", () => (timer ? stop() : start()));
    prevBtn.addEventListener("click", () => {
      stop();
      apply(idx - 1);
    });
    nextBtn.addEventListener("click", () => {
      stop();
      apply(idx + 1);
    });
    resetBtn.addEventListener("click", () => {
      stop();
      apply(0);
    });
    if (speedBtn) {
      speedBtn.addEventListener("click", () => {
        speed = speed === 1 ? 1.6 : 1;
        speedBtn.textContent = speed === 1 ? "1.0x" : "1.6x";
        if (timer) start();
      });
    }
    dotsEl.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-step]");
      if (!btn) return;
      stop();
      apply(Number(btn.dataset.step));
    });

    apply(0);
  }

  function setAttr(svg, sel, attr, val) {
    const el = svg.querySelector(sel);
    if (el) el.setAttribute(attr, val);
  }
  function setText(svg, sel, txt) {
    const el = svg.querySelector(sel);
    if (el) el.textContent = txt;
  }

  // =========================================================================
  // ANIMATION 0: Three Generations — Chat Completions, Responses, and OASP
  // =========================================================================
  const genSteps = isZh
    ? [
        { short: "同一混合负载", text: "同一台本地 GPU 集群同时收到 3 类请求：① 后台 40K 上下文压缩、② 3 路共享代码库的编程子智能体、③ 人类实时语音提问（要求首词元时延 TTFT < 300 ms）。逐步查看三代协议的响应差异。" },
        { short: "第 1 代：Chat Completions", text: "Chat Completions（2023）面向无状态云端聊天：每轮重发完整历史导致 3 路重复预填充；盲目 FIFO 使实时语音阻塞在 40K 后台任务之后（TTFT > 4,200 ms），落败分支持续占用 GPU。" },
        { short: "第 2 代：Responses API", text: "Responses（2025）面向云端单智能体线性循环：previous_response_id 省去了单线程重发，但仍缺少分支 KV 树、优先级与分块抢占及多智能体 race 取消，实时语音依旧被后台阻塞。" },
        { short: "第 3 代：OASP 控制平面", text: "OASP（2026）面向本地多智能体与有限 GPU：ctx.fork 一次预热供 3 路共享；interactive 在 4K 分块边界暂停 background（语音 TTFT 185 ms）；race 胜出后引擎内在下一个解码步取消 2 个落败分支。" },
        { short: "分层兼容共存", text: "无须重写旧代码：OminiX-API 网关将 /v1/chat/completions 与 /v1/responses 映射至 OASP 原语，旧 SDK 继续运行，原生智能体直连 OASP 即可获得完整硬件控制能力。" }
      ]
    : [
        { short: "Same Live Workload", text: "One local GPU cluster receives 3 workloads in the same second: (1) a 40K background compaction job, (2) a 3-branch coding fleet sharing one repo, and (3) a live voice turn needing < 300 ms TTFT." },
        { short: "Gen 1: Chat Completions", text: "Chat Completions (2023) targets stateless cloud chat: FIFO queueing stalls the voice turn behind the 40K background job (TTFT > 4,200 ms), 3 branches recompute the same prefix 3×, and losing branches keep running." },
        { short: "Gen 2: Responses API", text: "Responses (2025) targets single-agent cloud loops: previous_response_id avoids resending one linear thread, but without branching KV trees, priority preemption, or race cancellation, the voice turn still stalls." },
        { short: "Gen 3: OASP Control Plane", text: "OASP (2026) targets local multi-agent clusters: ctx.fork warms once for all 3 branches, interactive pauses background at a 4K chunk boundary (185 ms TTFT), and race cancels 2 losing branches in-engine." },
        { short: "Layered Coexistence", text: "No forced rewrite: gateways translate /v1/chat/completions and /v1/responses onto OASP primitives so existing SDKs keep working while native runtimes use OASP directly." }
      ];

  mountAnimator("anim-generations", genSteps, (svg, s) => {
    const activeGen = [0, 1, 2, 3, 4][s];
    const strokes = [
      ["#224442", "#224442", "#224442"],
      ["#F07560", "#224442", "#224442"],
      ["#224442", "#FBD220", "#224442"],
      ["#224442", "#224442", "#2EC4BC"],
      ["#E58AA4", "#E58AA4", "#2EC4BC"]
    ][s];
    const opacities = [
      ["1", "1", "1"],
      ["1", "0.46", "0.46"],
      ["0.46", "1", "0.46"],
      ["0.46", "0.46", "1"],
      ["0.94", "0.94", "1"]
    ][s];
    ["cc", "rs", "oa"].forEach((k, i) => {
      const highlighted = strokes[i] !== "#224442";
      setAttr(svg, `#gen-card-${k} > rect`, "stroke", strokes[i]);
      setAttr(svg, `#gen-card-${k} > rect`, "stroke-width", highlighted ? "2.2" : "1.6");
      setAttr(svg, `#gen-card-${k}`, "opacity", opacities[i]);
    });
    setAttr(svg, "#gen-bar-cc", "width", s >= 1 ? 205 : 20);
    setAttr(svg, "#gen-bar-rs", "width", s >= 2 ? 195 : 20);
    setAttr(svg, "#gen-bar-oa", "width", s >= 3 ? 28 : 20);
    setText(
      svg,
      "#gen-ttft-cc",
      isZh
        ? (s >= 1 ? "语音 TTFT：~4,200 ms（被阻塞）" : "语音 TTFT：—")
        : (s >= 1 ? "Voice TTFT: ~4,200 ms (blocked)" : "Voice TTFT: —")
    );
    setText(
      svg,
      "#gen-ttft-rs",
      isZh
        ? (s >= 2 ? "语音 TTFT：~4,100 ms（被阻塞）" : "语音 TTFT：—")
        : (s >= 2 ? "Voice TTFT: ~4,100 ms (blocked)" : "Voice TTFT: —")
    );
    setText(
      svg,
      "#gen-ttft-oa",
      isZh
        ? (s >= 3 ? "语音 TTFT：185 ms（后台已暂停）" : "语音 TTFT：—")
        : (s >= 3 ? "Voice TTFT: 185 ms (bg paused)" : "Voice TTFT: —")
    );
    setAttr(svg, "#gen-bridge", "opacity", activeGen === 4 ? "1" : "0.28");
  });

  // =========================================================================
  // ANIMATION 1: KV Prefix Tree (ctx.fork) vs. Stateless Chat Completions
  // =========================================================================
  const kvSteps = isZh
    ? [
        { short: "初始状态", text: "3 个编程子智能体都需要读取同一份 14,000 Token 的代码库文档并各自排查一个模块。对比左侧无状态 /v1/chat/completions 与右侧 OASP ctx.fork。" },
        { short: "共享前缀预热", text: "右侧 OASP 先执行一次 ctx.fork(warm:'eager')：引擎预填充 14,000 Token 并按 BPE 边界裁剪存入 L1 显存（ctx_91）；左侧 3 个请求各自排队发送完整 14K 文本。" },
        { short: "3 路分支扇出", text: "右侧 3 个子任务通过 parent_ctx_id='ctx_91' 以 117 µs UDS 时延挂载，99% 前缀零计算命中，每路仅算 300 增量 Token；左侧被迫重复计算 3 × 14,300 = 42,900 Token。" },
        { short: "首词元时延对比", text: "OASP 3 个分支总计仅计算 14,900 Token（减少 65% 预填充计算），首词元时延快约 2.8 倍；无状态 API 仍在处理第 2 和第 3 份重复预填充。" },
        { short: "重启 L2 恢复", text: "即使推理引擎进程完整重启：OASP 通过内容寻址的 L2 条带 NVMe 缓存，在 28 ms 内即可恢复匹配前缀，无须从零冷算。" }
      ]
    : [
        { short: "Setup", text: "Three coding subagents all read the same 14,000-token repository dossier before inspecting different modules. Compare stateless /v1/chat/completions (left) with OASP ctx.fork (right)." },
        { short: "Warm Root Prefix", text: "OASP calls ctx.fork(warm:'eager') once: the engine prefills 14,000 tokens with BPE boundary trimming into L1 VRAM (ctx_91). Stateless clients send all 14K tokens in every HTTP POST." },
        { short: "3-Way Branch Fork", text: "Three OASP children attach to ctx_91 in 117 µs over UDS with 99% prefix reuse, computing only 300 delta tokens each. Stateless API recomputes 3 × 14,300 = 42,900 tokens." },
        { short: "TTFT & Compute Savings", text: "OASP computes 14,900 total tokens (65% less prefill compute, ~2.8× faster TTFT) while Chat Completions continues executing redundant prefills #2 and #3." },
        { short: "L2 Restart Survival", text: "Even after a full engine restart, OASP's content-addressed L2 striped NVMe slabs restore matching prefixes in ~28 ms instead of cold-prefilling from scratch." }
      ];

  mountAnimator("anim-kv-tree", kvSteps, (svg, s) => {
    const leftWidths = [
      [0, 0, 0],
      [164, 52, 0],
      [233, 181, 82],
      [233, 233, 233],
      [233, 233, 233]
    ][s];
    leftWidths.forEach((w, i) => setAttr(svg, `#kv-cc-bar-${i}`, "width", w));
    const leftTotals = isZh
      ? ["0 tok", "14,300 tok", "31,200 tok", "42,900 tok（3 倍重算）", "42,900 tok（重启冷算）"]
      : ["0 tok", "14,300 tok", "31,200 tok", "42,900 tok (3×)", "42,900 tok (cold)"];
    setText(svg, "#kv-cc-total", leftTotals[s]);

    const rootW = [0, 230, 230, 230, 230][s];
    const deltaW = [0, 0, 22, 22, 22][s];
    setAttr(svg, "#kv-oasp-root", "width", rootW);
    setAttr(svg, "#kv-oasp-root", "fill", s === 4 ? "#E58AA4" : "#2EC4BC");
    [0, 1, 2].forEach((i) => {
      setAttr(svg, `#kv-oasp-d-${i}`, "width", deltaW);
      setAttr(svg, `#kv-branch-${i}`, "opacity", s >= 2 ? "1" : "0.22");
    });
    setAttr(svg, "#kv-l2-badge", "opacity", s === 4 ? "1" : "0");
    const rightTotals = isZh
      ? [
          "0 tok",
          "14,000 tok（L1 已预热）",
          "14,900 tok（99% 命中）",
          "14,900 tok（节省 65% 计算）",
          "28 ms L2 NVMe 恢复"
        ]
      : [
          "0 tok",
          "14,000 tok (L1 warm)",
          "14,900 tok (99% hit)",
          "14,900 tok (-65% compute)",
          "28 ms L2 NVMe restore"
        ];
    setText(svg, "#kv-oasp-total", rightTotals[s]);
  });

  // =========================================================================
  // ANIMATION 2: Scheduler — pause_in_slot, -32020 Fast-Fail & wrr_floor
  // =========================================================================
  const schedSteps = isZh
    ? [
        { short: "后台长预填充", text: "t = 0 ms：一条 40K Token 的 background 上下文压缩任务（prio=20, preemptible=true）在 GPU 槽位 0 上按 4,096 Token 分块执行预填充。" },
        { short: "交互请求到达", text: "t = 320 ms：用户发起实时对话（interactive, prio=220, ttft_deadline_ms=500）。eff_prio 差值 200 ≥ 30，满足分块抢占条件。" },
        { short: "pause_in_slot 抢占", text: "t = 340 ms：到达当前 4K 分块边界，后台任务在槽位 0 原地暂停（task.preempted，无已算 KV 损失）；交互任务进入槽位 1，185 ms 输出首词元。" },
        { short: "截止时间快速拒绝", text: "t = 600 ms：一个紧迫截止任务（ttft_deadline_ms=50, drop_if_missed）到达。调度器预估等待超过 50 ms，28.3 ms 内返回 -32020，不分配 GPU 槽位。" },
        { short: "恢复与防饥饿保底", text: "t = 1,659 ms：交互任务完成，后台任务收到 task.resumed 从中断分块继续执行；等待满 10 秒的 batch 任务触发 wrr_floor 防饥饿保底提权至 eff_prio=255。" }
      ]
    : [
        { short: "Background Prefill", text: "t = 0 ms: A 40K-token background compaction job (prio=20, preemptible=true) starts prefilling on GPU Slot 0 in 4,096-token chunks." },
        { short: "Interactive Arrival", text: "t = 320 ms: A live user turn arrives (interactive, prio=220, ttft_deadline_ms=500). Because the eff_prio delta (200) is ≥ 30, preemption arms for the next chunk boundary." },
        { short: "pause_in_slot Preempt", text: "t = 340 ms: At the 4K chunk boundary, background pauses in-slot with zero wasted compute (task.preempted). Interactive admits on Slot 1 with 185 ms TTFT." },
        { short: "-32020 Fast-Fail", text: "t = 600 ms: An unachievable request (ttft_deadline_ms=50, drop_if_missed) arrives. Admission estimates >50 ms wait and rejects with -32020 in 28.3 ms before allocating any slot." },
        { short: "Resume & wrr_floor", text: "t = 1,659 ms: Interactive completes and background resumes from its exact chunk. Meanwhile a batch job waiting ≥ 10 s triggers wrr_floor (promoted to eff_prio=255)." }
      ];

  mountAnimator("anim-sched", schedSteps, (svg, s) => {
    setText(svg, "#sc-clock", ["t = 0 ms", "t = 320 ms", "t = 340 ms", "t = 600 ms", "t = 1,659 ms"][s]);
    setAttr(svg, "#sc-bg-done", "width", [95, 165, 165, 165, 340][s]);
    setAttr(svg, "#sc-bg-paused", "opacity", s === 2 || s === 3 ? "1" : "0");
    setText(
      svg,
      "#sc-slot0-state",
      isZh
        ? ["预填充中（分块 2/10）", "预填充中（分块 4/10）", "PREEMPTED 原地暂停", "PREEMPTED 零算力损失", "RESUMED 续算完成"][s]
        : ["prefilling (chunk 2/10)", "prefilling (chunk 4/10)", "PREEMPTED (paused in-slot)", "PREEMPTED (zero waste)", "RESUMED → completed"][s]
    );
    setAttr(svg, "#sc-int-bar", "width", [0, 0, 140, 260, 340][s]);
    setAttr(svg, "#sc-int-box", "opacity", s >= 2 ? "1" : "0.25");
    setText(
      svg,
      "#sc-slot1-state",
      isZh
        ? ["空闲槽位", "等待到达（prio 220）", "生成中（TTFT 185 ms）", "生成中（高优运行）", "已完成（1,659 ms）"][s]
        : ["idle slot", "arriving (prio 220)", "generating (TTFT 185 ms)", "generating (streaming)", "COMPLETED (1,659 ms)"][s]
    );
    setAttr(svg, "#sc-shed-box", "opacity", s === 3 ? "1" : "0.18");
    setAttr(svg, "#sc-shed-box", "stroke", s === 3 ? "#F07560" : "#3a404a");
    setAttr(svg, "#sc-wrr-box", "opacity", s === 4 ? "1" : "0.2");
    setAttr(svg, "#sc-wrr-bar", "width", s === 4 ? 260 : 75);
    setText(
      svg,
      "#sc-wrr-prio",
      isZh
        ? (s === 4 ? "eff_prio: 255（wrr_floor 提权）" : "eff_prio: 80（等待 3 秒）")
        : (s === 4 ? "eff_prio: 255 (wrr_floor promoted)" : "eff_prio: 80 (wait 3 s)")
    );
  });

  // =========================================================================
  // ANIMATION 3: Group Race, Seal, In-Engine Sibling Cancel & -32014 Guard
  // =========================================================================
  const groupSteps = isZh
    ? [
        { short: "创建任务组", text: "编排器调用 group.create(policy:'race', expected_members:3, shared_ctx_id:'ctx_91')，为 3 路并行候选推理建立显式成员边界。" },
        { short: "3 路扇出并封闭", text: "Worker A、B、C 依次提交到 grp_7。第 3 个成员准入时，grp_7 自动封闭（sealed=true），三路共享同一份 L1 KV 前缀并行解码。" },
        { short: "Worker B 率先胜出", text: "Worker B 率先完成推理并触发 task.completed，引擎立即将任务组转为 satisfied 并推送 group/event(group.satisfied, winner:['tsk_B'])。" },
        { short: "引擎内取消兄弟", text: "无须等待客户端往返取消：引擎在下一个解码步直接取消 Worker A 与 Worker C（task.cancelled），立即释放 2 个 GPU 槽位。" },
        { short: "拦截晚交提交", text: "若网络重试导致第 4 个晚交请求 Worker D 提交到 grp_7，服务端在入队前返回 -32014（group_closed），避免产生多余计算。" }
      ]
    : [
        { short: "group.create", text: "The orchestrator calls group.create(policy:'race', expected_members:3, shared_ctx_id:'ctx_91'), establishing an explicit membership boundary for 3 parallel branches." },
        { short: "Fan-Out & Auto-Seal", text: "Workers A, B, and C submit into grp_7. Upon admission of member #3, grp_7 auto-seals (sealed=true) while all 3 decode concurrently on shared L1 KV." },
        { short: "Worker B Wins", text: "Worker B completes first (task.completed). The engine transitions grp_7 to terminal 'satisfied' and emits group.satisfied(winner:['tsk_B'])." },
        { short: "In-Engine Cancel", text: "Without waiting for client round-trips, the engine cancels Workers A and C at the next decode step (task.cancelled), freeing 2 GPU slots." },
        { short: "-32014 Late Guard", text: "If a delayed retry submits Worker D to grp_7, admission rejects it immediately with -32014 (group_closed) before queuing any work." }
      ];

  mountAnimator("anim-group", groupSteps, (svg, s) => {
    setText(
      svg,
      "#gp-state",
      isZh
        ? ["开放中 (0/3)", "已封闭 (3/3 运行)", "已满足（胜出：B）", "已满足（取消 2 路）", "已关闭（-32014 防护）"][s]
        : ["OPEN (0/3)", "SEALED (3/3 active)", "SATISFIED (winner: B)", "SATISFIED (2 cancelled)", "CLOSED (-32014 guard)"][s]
    );
    setAttr(svg, "#gp-hub", "stroke", s >= 2 ? "#2EC4BC" : "#E58AA4");

    const acFill = s === 0 ? "#0A2927" : s <= 2 ? "rgba(255,128,103,0.14)" : "rgba(245,139,139,0.14)";
    const acStroke = s === 0 ? "#3a404a" : s <= 2 ? "#CE412B" : "#F07560";
    const acStatus = isZh
      ? ["等待提交", "解码中...", "解码中...", "已取消（槽位释放）", "已取消（槽位释放）"][s]
      : ["waiting", "decoding...", "decoding...", "CANCELLED (slot freed)", "CANCELLED (slot freed)"][s];
    ["a", "c"].forEach((k) => {
      setAttr(svg, `#gp-w${k}`, "fill", acFill);
      setAttr(svg, `#gp-w${k}`, "stroke", acStroke);
      setText(svg, `#gp-w${k}-st`, acStatus);
    });

    setAttr(svg, "#gp-wb", "fill", s === 0 ? "#0A2927" : s === 1 ? "rgba(255,128,103,0.14)" : "rgba(154,215,180,0.18)");
    setAttr(svg, "#gp-wb", "stroke", s === 0 ? "#3a404a" : s === 1 ? "#CE412B" : "#2EC4BC");
    setText(
      svg,
      "#gp-wb-st",
      isZh
        ? ["等待提交", "解码中...", "胜出（已完成）", "已完成（胜出）", "已完成（胜出）"][s]
        : ["waiting", "decoding...", "WINNER (completed)", "COMPLETED", "COMPLETED"][s]
    );

    setAttr(svg, "#gp-wd", "opacity", s === 4 ? "1" : "0.18");
    setAttr(svg, "#gp-wd-line", "opacity", s === 4 ? "1" : "0.12");
  });

  // =========================================================================
  // ANIMATION 4: Tool-Wait KV Tiering (L1<->L1.5<->L2) & Atomic task.attach Replay
  // =========================================================================
  const replaySteps = isZh
    ? [
        { short: "活跃推理与 L1 驻留", text: "智能体正在通过本地 UDS 接收 task/event 流（seq 1..4），其 14K 上下文驻留在最快的 L1 GPU 显存中。" },
        { short: "tool_wait 协同降级", text: "智能体触发耗时的 pytest 工具调用，并发送 ctx.hint('tool_wait', eta_ms:8000)。引擎主动将 KV 从 L1 降级至 L1.5 主机内存，释放显存给其他并发任务。" },
        { short: "prefetch 提前预热", text: "工具即将返回前 500 ms，智能体发送 ctx.hint('prefetch')，KV 异步从 L1.5 升回 L1 GPU 显存，下一轮对话直接命中 L1。" },
        { short: "连接意外断开", text: "传输连接在 seq=4 之后中断，引擎继续生成 seq=5、6、7 并暂存于有界事件环形缓冲区（默认保留 2,048 条 / 300 秒）。" },
        { short: "原子重放零丢包", text: "客户端经由 /v1/oasp/ws 重连并调用 task.attach(after_seq:4)：在任务锁内原子快照 [5,6] 并设实时水位 min_live_seq=6，依次重放 5、6 后衔接实时 7、8，零遗漏、零重复。" }
      ]
    : [
        { short: "Active L1 & Stream", text: "The agent streams task/event frames (seq 1..4) over local UDS while its 14K-token context sits hot in L1 GPU VRAM." },
        { short: "tool_wait → L1.5", text: "The agent starts an 8 s pytest run and sends ctx.hint('tool_wait', eta_ms:8000). The engine demotes KV slabs L1 → L1.5 Host RAM, freeing VRAM for concurrent users." },
        { short: "prefetch → L1", text: "500 ms before pytest finishes, ctx.hint('prefetch') asynchronously promotes KV back L1.5 → L1 VRAM so the next turn hits L1 without delay." },
        { short: "Socket Drops at seq 4", text: "The client socket drops right after seq=4, while the engine keeps generating seq=5, 6, 7 into the bounded event ring buffer (2,048 events / 300 s)." },
        { short: "Atomic task.attach", text: "The client reconnects over /v1/oasp/ws and calls task.attach(after_seq:4). Under the task lock, [5,6] are snapshotted with watermark min_live_seq=6, replayed in order, and followed by live 7 and 8 with zero gaps or duplicates." }
      ];

  mountAnimator("anim-replay", replaySteps, (svg, s) => {
    const tierY = [66, 126, 66, 66, 66][s];
    setAttr(svg, "#rp-kv-block", "transform", `translate(0, ${tierY - 66})`);
    setText(
      svg,
      "#rp-tier-lbl",
      isZh
        ? ["L1 显存（热态）", "L1.5 主机内存（tool_wait）", "L1 显存（已预取）", "L1 显存（生成中）", "L1 显存（活跃）"][s]
        : ["L1 VRAM (hot)", "L1.5 Host RAM (tool_wait)", "L1 VRAM (prefetched)", "L1 VRAM (generating)", "L1 VRAM (active)"][s]
    );
    setAttr(svg, "#rp-kv-rect", "stroke", s === 1 ? "#E58AA4" : "#2EC4BC");

    const emitted = [4, 4, 4, 7, 8][s];
    for (let k = 1; k <= 8; k++) {
      const box = svg.querySelector(`#rp-seq-${k}`);
      if (!box) continue;
      if (k <= 4) {
        box.setAttribute("fill", "rgba(22,163,156,0.22)");
        box.setAttribute("stroke", "#2EC4BC");
      } else if (k <= emitted) {
        if (s === 4 && (k === 5 || k === 6)) {
          box.setAttribute("fill", "rgba(240,201,122,0.25)");
          box.setAttribute("stroke", "#FBD220");
        } else if (s === 4 && k >= 7) {
          box.setAttribute("fill", "rgba(154,215,180,0.25)");
          box.setAttribute("stroke", "#2EC4BC");
        } else {
          box.setAttribute("fill", "rgba(255,128,103,0.22)");
          box.setAttribute("stroke", "#CE412B");
        }
      } else {
        box.setAttribute("fill", "#0A2927");
        box.setAttribute("stroke", "#224442");
      }
    }

    setText(
      svg,
      "#rp-conn-lbl",
      isZh
        ? [
            "UDS 已连接 · 已收到 seq 1..4",
            "UDS 已连接 · KV 协作降级 L1→L1.5",
            "UDS 已连接 · KV 提前预热 L1.5→L1",
            "连接断开 · seq 5..7 暂存于环形缓冲区",
            "WS 重连成功 · 原子重放 [5,6] + 实时 [7,8]"
          ][s]
        : [
            "UDS Connected · received seq 1..4",
            "UDS Connected · KV demoted L1 → L1.5",
            "UDS Connected · KV prefetched L1.5 → L1",
            "Disconnected · seq 5..7 buffered safely",
            "WS Reattached · replayed [5,6] + live [7,8]"
          ][s]
    );
    setAttr(svg, "#rp-conn-box", "stroke", s === 3 ? "#F07560" : s === 4 ? "#2EC4BC" : "#E58AA4");
  });

  // =========================================================================
  // INTERACTIVE STUDENT CHECKPOINT QUIZZES + PROGRESS BAR
  // =========================================================================
  const quizzes = Array.from(document.querySelectorAll(".quiz-card"));
  const quizStat = document.getElementById("quiz-stat");
  const solved = new Set();

  function syncQuizProgress() {
    if (quizStat) quizStat.textContent = T.quizProgress(solved.size, quizzes.length);
  }
  syncQuizProgress();

  quizzes.forEach((card, qIdx) => {
    const correctIdx = Number(card.dataset.correct);
    const explain = card.dataset.explain || "";
    const fb = card.querySelector(".quiz-feedback");
    card.querySelectorAll(".quiz-opt").forEach((btn, optIdx) => {
      btn.addEventListener("click", () => {
        card.querySelectorAll(".quiz-opt").forEach((b) => b.classList.remove("correct", "wrong"));
        if (optIdx === correctIdx) {
          btn.classList.add("correct");
          fb.className = "quiz-feedback show ok";
          fb.textContent = T.correctPrefix + explain;
          solved.add(qIdx);
        } else {
          btn.classList.add("wrong");
          fb.className = "quiz-feedback show bad";
          fb.textContent = T.wrongPrefix + explain;
        }
        syncQuizProgress();
      });
    });
  });

  // Scroll reading progress bar in TOC + floating trigger rail sync
  const progFill = document.getElementById("read-prog-fill");
  const progPct = document.getElementById("read-prog-pct");
  let fabProgEl = null;
  let fabRailFillEl = null;

  // =========================================================================
  // FLOATING AUTO-HIDE COURSE SYLLABUS DRAWER + THEATER ANIMATION EXPAND
  // =========================================================================
  const courseToc = document.querySelector("body.course-page .toc.course-toc");
  if (courseToc) {
    const canHover = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    let isOpen = false;
    let isPinned = false;
    let hideTimer = null;
    let idleTimer = null;
    let openedAtScrollY = window.scrollY || 0;
    let openedAtTime = 0;

    // Upgrade TOC title bar with Pin & Close controls
    const oldTitle = courseToc.querySelector(".toc-title");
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
    closeBtn.setAttribute("aria-label", isZh ? "隐藏课程目录" : "Hide course syllabus");
    headBtns.appendChild(pinBtn);
    headBtns.appendChild(closeBtn);
    head.appendChild(headBtns);
    courseToc.insertBefore(head, courseToc.firstChild);

    const hint = document.createElement("div");
    hint.className = "toc-hint";
    hint.textContent = isZh ? "移出自动隐藏 · 按 [ 键快速展开" : "Auto-hides on leave · press [ to toggle";
    courseToc.appendChild(hint);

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

    // Floating Auto-Hide Syllabus Edge Handle (desktop) / Bottom-Right Pill (mobile)
    const fab = document.createElement("button");
    fab.type = "button";
    fab.className = "toc-fab";
    fab.title = isZh ? "课程目录 — 悬停左侧边缘或按 [ 键切换" : "Course Syllabus — hover left edge or press [ to toggle";
    fab.setAttribute("aria-expanded", "false");
    fab.setAttribute("aria-controls", courseToc.id || "course-toc-drawer");
    if (!courseToc.id) courseToc.id = "course-toc-drawer";
    fab.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h12M4 17h16"/></svg><span class="toc-fab-label">${isZh ? "课程目录" : "Syllabus"}</span><span class="toc-fab-rail" aria-hidden="true"><span class="toc-fab-rail-fill"></span></span><span class="toc-fab-prog">0%</span>`;
    document.body.appendChild(fab);
    fabProgEl = fab.querySelector(".toc-fab-prog");
    fabRailFillEl = fab.querySelector(".toc-fab-rail-fill");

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
      courseToc.classList.add("is-open");
      fab.classList.add("is-hidden");
      fab.setAttribute("aria-expanded", "true");
      if (!canHover) backdrop.classList.add("show");
    }

    function closeDrawer(force = false) {
      clearHide();
      if (isPinned && !force) return;
      isOpen = false;
      courseToc.classList.remove("is-open");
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
      courseToc.addEventListener("mouseenter", clearHide);
      courseToc.addEventListener("mouseleave", () => scheduleAutoHide(360));
      fab.addEventListener("mouseleave", () => {
        if (isOpen) scheduleAutoHide(400);
      });
    }

    // Auto-hide after jumping to a chapter (so full-width animation is unobstructed)
    courseToc.querySelectorAll("a[href^='#']").forEach((a) => {
      a.addEventListener("click", () => {
        if (!isPinned) setTimeout(() => closeDrawer(false), 120);
      });
    });

    // Click outside to close + keyboard shortcuts ([ toggle, Esc close)
    document.addEventListener("click", (e) => {
      if (!isOpen || isPinned) return;
      if (!courseToc.contains(e.target) && !fab.contains(e.target)) {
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

    // Auto-hide unpinned drawer on deliberate scroll + softly tuck edge tab while reading
    window.addEventListener(
      "scroll",
      () => {
        const y = window.scrollY || 0;
        if (isOpen && !isPinned && Date.now() - openedAtTime > 380 && Math.abs(y - openedAtScrollY) > 90) {
          closeDrawer(false);
        }
        fab.classList.remove("is-idle");
        if (idleTimer) clearTimeout(idleTimer);
        idleTimer = setTimeout(() => {
          if (!isOpen) fab.classList.add("is-idle");
        }, 1600);
      },
      { passive: true }
    );
  }

  // One-Click Theater / Fullscreen Expand for every interactive animation card
  const animCards = Array.from(document.querySelectorAll("body.course-page .anim-card"));
  if (animCards.length) {
    const tBackdrop = document.createElement("div");
    tBackdrop.className = "theater-backdrop";
    tBackdrop.setAttribute("aria-hidden", "true");
    document.body.appendChild(tBackdrop);
    let activeTheater = null;

    function exitTheater() {
      if (!activeTheater) return;
      activeTheater.classList.remove("is-theater");
      const btn = activeTheater.querySelector("[data-anim-expand]");
      if (btn) {
        btn.textContent = isZh ? "⤢ 放大视图" : "⤢ Expand";
        btn.setAttribute("aria-pressed", "false");
      }
      activeTheater = null;
      tBackdrop.classList.remove("show");
      document.body.style.overflow = "";
    }

    animCards.forEach((card) => {
      const ctrls = card.querySelector(".anim-controls");
      if (!ctrls) return;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.dataset.animExpand = "1";
      btn.textContent = isZh ? "⤢ 放大视图" : "⤢ Expand";
      btn.setAttribute("aria-pressed", "false");
      btn.addEventListener("click", () => {
        if (activeTheater === card) {
          exitTheater();
        } else {
          exitTheater();
          activeTheater = card;
          card.classList.add("is-theater");
          btn.textContent = isZh ? "✕ 退出放大" : "✕ Close (Esc)";
          btn.setAttribute("aria-pressed", "true");
          tBackdrop.classList.add("show");
          document.body.style.overflow = "hidden";
        }
      });
      ctrls.appendChild(btn);
    });

    tBackdrop.addEventListener("click", exitTheater);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && activeTheater) exitTheater();
    });
  }

  if (progFill && progPct) {
    const updateRead = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const pct = Math.min(100, Math.max(0, Math.round((window.scrollY / max) * 100)));
      progFill.style.width = `${pct}%`;
      progPct.textContent = T.readProgress(pct);
      if (fabProgEl) fabProgEl.textContent = `${pct}%`;
      if (fabRailFillEl) fabRailFillEl.style.height = `${pct}%`;
    };
    window.addEventListener("scroll", updateRead, { passive: true });
    updateRead();
  }

  // =========================================================================
  // EMBEDDED LECTURE VIDEO CHAPTER JUMP & ACTIVE CHAPTER HIGHLIGHTER
  // =========================================================================
  const video = document.getElementById("lecture-video");
  const chapBtns = Array.from(document.querySelectorAll(".chap-btn[data-seek]"));
  if (video && chapBtns.length) {
    chapBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const sec = Number(btn.dataset.seek) || 0;
        video.currentTime = sec;
        const p = video.play();
        if (p && typeof p.catch === "function") p.catch(() => {});
      });
    });
    const syncChapter = () => {
      const cur = video.currentTime || 0;
      let activeIdx = 0;
      for (let i = 0; i < chapBtns.length; i++) {
        if (cur >= Number(chapBtns[i].dataset.seek) - 0.5) activeIdx = i;
      }
      chapBtns.forEach((b, i) => b.classList.toggle("active", i === activeIdx));
    };
    video.addEventListener("timeupdate", syncChapter);
    video.addEventListener("seeked", syncChapter);
    syncChapter();
  }
})();
