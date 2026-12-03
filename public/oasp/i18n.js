/* OASP Internationalization (i18n) catalog for dynamic UI, Wire Explorer, Simulator & Wire Reference.
 * Extensible locale architecture: add a new locale key (e.g. "ja") with the same shape. */
window.OASP_I18N = {
  en: {
    ui: {
      themeLight: "Light",
      themeDark: "Dark",
      themeToLight: "Switch to light theme",
      themeToDark: "Switch to dark theme",
      copy: "Copy",
      copied: "Copied",
      copyFailed: "Copy failed",
      waitSeconds: (s) => `${s}s`,
      simShed: "shed",
      simBadgeShed: "FAST-FAIL: deadline_unachievable",
      simBadgeWrr: "WRR_FLOOR PROMOTED (cap -> 255)",
      simBadgeClamped: (p) => `ADMITTED (clamped to ${p})`,
      simBadgeAdmitted: (p) => `ADMITTED (eff_prio ${p})`,
      tiers: {
        L0: "L0 · Milestone 1",
        L1: "L1 · Co-Sched",
        L2: "L2 · Cluster",
        Experimental: "Experimental"
      },
      categories: {
        All: "All",
        Session: "Session",
        Context: "Context",
        Task: "Task",
        Group: "Group",
        Telemetry: "Telemetry",
        Notifications: "Notifications"
      },
      refParams: "Parameters",
      refRequired: "Required:",
      refOptional: "Optional:",
      refNone: "none",
      refResultErrors: "Result & Error Codes",
      refErrorsLabel: "Errors:",
      refJsonRpcStandard: "JSON-RPC standard",
      refReqExample: "JSON-RPC 2.0 Request Example",
      refNotifPayload: "Notification Payload",
      refServerPush: "Server Push",
      refNoMatch: (q, cat) => `No RPC methods match "${q}" in ${cat}.`,
      refCount: (m, n, e, c) => `${m} methods · ${n} notifications · ${e} errors · ${c} conformance cases`
    }
  },

  zh: {
    ui: {
      themeLight: "浅色",
      themeDark: "深色",
      themeToLight: "切换到浅色主题",
      themeToDark: "切换到深色主题",
      copy: "复制",
      copied: "已复制",
      copyFailed: "复制失败",
      waitSeconds: (s) => `${s}秒`,
      simShed: "拒绝",
      simBadgeShed: "快速拒绝：deadline_unachievable",
      simBadgeWrr: "WRR_FLOOR 饥饿保底提升（上限 → 255）",
      simBadgeClamped: (p) => `已准入（受权限上限钳制为 ${p}）`,
      simBadgeAdmitted: (p) => `已准入（有效优先级 eff_prio ${p}）`,
      tiers: {
        L0: "L0 · 里程碑 1",
        L1: "L1 · 协同调度",
        L2: "L2 · 集群与多模态",
        Experimental: "实验性扩展"
      },
      categories: {
        All: "全部",
        Session: "会话",
        Context: "上下文",
        Task: "任务",
        Group: "任务组",
        Telemetry: "遥测",
        Notifications: "推送通知"
      },
      refParams: "参数定义",
      refRequired: "必填：",
      refOptional: "可选：",
      refNone: "无",
      refResultErrors: "返回值与错误码",
      refErrorsLabel: "错误码：",
      refJsonRpcStandard: "标准 JSON-RPC 错误",
      refReqExample: "JSON-RPC 2.0 请求示例",
      refNotifPayload: "服务端推送载荷",
      refServerPush: "服务端推送",
      refNoMatch: (q, cat) => `在「${cat}」分类下未找到匹配「${q}」的 RPC 方法。`,
      refCount: (m, n, e, c) => `${m} 个方法 · ${n} 个推送通知 · ${e} 个错误码 · ${c} 个一致性用例`
    },

    wireExamples: {
      hello: {
        title: "连接握手与能力协商",
        summary: "交换协议版本、协商能力配置文件、engine_epoch_id、解析后的调用方 principal_id、有界重放与幂等限制，以及初始引擎状态。"
      },
      ctx_fork: {
        title: "边界裁剪的预热前缀分叉",
        summary: "创建带幂等键和 ACL 权限作用域的 KV 前缀句柄，返回引擎精确 token_count、实际驻留层级（L1/L1.5/L2）以及可选的语义检查点报告。"
      },
      task_submit: {
        title: "优先级、双截止时间与可抢占任务准入",
        summary: "提交带工作负载分类、ttft_deadline_ms、completion_deadline_ms、缓存策略与幂等键的推理任务，并即时回显经权限钳制后的 effective_schedule。"
      },
      group_race: {
        title: "显式边界多智能体任务组与竞态取消",
        summary: "通过 expected_members 或 group.seal 声明显式成员边界。race 策略在首个分支胜出后于下一个解码步内在引擎内取消其余兄弟任务，并以 -32014 拒绝迟到提交。"
      },
      task_attach: {
        title: "原子化有界重放至实时流的断线续传",
        summary: "支持在 UDS 或局域网 WebSocket 断线后零遗漏、零重复地无缝重新挂载；若 after_seq 落后于环形缓冲区最早保留序号，则确定性返回 -32013。"
      },
      engine_state: {
        title: "闭环调度器与 KV 驻留遥测",
        summary: "周期性服务端推送（或通过 engine/state.get 主动查询），暴露各工作负载分类预估 TTFT、活跃槽位、KV 各层占用、抢占计数以及饥饿保底状态。"
      }
    },

    methods: {
      "oasp/hello": "每条连接的第一个 RPC 请求。协商协议版本、能力配置文件与遥测推送间隔，并宣告 engine_epoch_id、principal_id 以及有界重放与幂等期限。",
      "ctx.fork": "创建根或子 KV 前缀上下文句柄（别名 ctx.create）。支持 idempotency_key、边界裁剪的 warm:'eager' 预热、可选固定租约以及显式 acl.share_with 授权。",
      "ctx.inspect": "查询上下文句柄的引擎精确 token_count、父节点关联、KV 驻留层级、固定截止时间、副本 ID 与子节点数量。",
      "ctx.pin": "在 ttl_ms 期间保护上下文对应的 KV 块免受 LRU 驱逐。强制执行主体 max_pinned_tokens 配额上限（超出返回 -32003）。",
      "ctx.unpin": "提前释放活跃的 KV 固定租约，使对应 KV 块恢复正常的 L1 → L1.5 → L2 分级置换。",
      "ctx.hint": "协作式驻留提示（'tool_wait' 建议主动 L1→L1.5 降级，'prefetch' 建议在 eta_ms 前异步预取回 L1，以及 'active'/'cold'）。也可以作为无返回值通知发送。",
      "ctx.drop": "释放上下文句柄并递减底层 KV 引用计数。当 cascade: true 时，原子级联删除整个已授权子树。",
      "ctx.compose": "实验性非前缀模块化 KV 块组合扩展。实现引擎必须明确披露跨块选择性注意力重算行为（参见 CacheBlend, arXiv:2405.16444），不得宣称仅靠 RoPE 位置重映射即可保持完全注意力精度。",
      "task.submit": "准入带工作负载分类、数值优先级、分离 TTFT/完成截止时间、缓存策略和可选分组归属的幂等推理任务，并回显 effective_schedule（含权限钳制标记）。",
      "task.reprioritize": "在任务排队或执行中途动态提升或降低其工作负载分类、优先级或截止时间（同样受主体权限上限约束）。",
      "task.cancel": "在下一个计算步边界协作中止排队、预填充或解码中的任务，立即释放 GPU 槽位并发送终态 task.cancelled 事件。",
      "task.attach": "跨任意传输通道（UDS ↔ WebSocket）重新挂载至运行中或近期完成的任务。原子化重放 (after_seq, latest_seq] 并订阅 seq > latest_seq 实时流；若游标过期则返回 -32013。",
      "task.pause / task.resume": "显式解码中途检查点挂起与恢复（L2 集群级），基于张量并行锁步原语 Op::CheckpointReading / Op::RestoreReading，支持 keep_kv: 'l1.5' | 'drop'。",
      "group.create": "创建关联任务组，支持 'all'、{quorum: k} 或 'race' 策略，配置显式成员边界（expected_members 或封口前开放）、shared_ctx_id 与 straggler_boost 尾延迟加速。",
      "group.seal": "关闭开放任务组的成员边界，立即评估 'all' 满足条件、不可达法定人数失败或 straggler_boost 触发；此后所有迟到提交均以 -32014 拒绝。",
      "group.status": "查询任务组的实时成员计数、封口状态、活跃/已完成/失败/已取消统计，以及 winner_task_ids 胜出任务列表。",
      "group.cancel": "将任务组置为终态 'cancelled'，并在引擎内取消所有剩余排队或运行中的成员任务。",
      "engine/state.get": "按需拉取全集群各副本的 engine/state 快照（活跃槽位、分等级预估 TTFT、KV 各层占用、抢占/超时/饥饿保底计数与过载标志）。"
    },

    notifications: {
      "task/event": "按 task_id 严格单调递增（1 起始）的生命周期事件流：task.queued、task.kv_restoring、task.prefilling、task.preempted、task.resumed、task.reprioritized、task.delta、task.completed、task.cancelled、task.deadline_missed、task.failed。",
      "group/event": "任务组状态跃迁通知：group.satisfied（携带 winner_task_ids 与 cancelled_task_ids）与 group.failed（例如 reason: 'quorum_unreachable'）。",
      "engine/state": "按 oasp/hello 协商的 engine_state_interval_ms 周期性推送的集群与副本健康遥测。",
      "kv/residency": "当上下文句柄跨 KV 层级迁移（l1 ↔ l1.5 ↔ l2 → evicted）时触发，驱动网关亲和性路由与客户端预取。"
    },

    errors: {
      "-32003": "调用主体既非句柄所有者、也不在 acl.share_with 中，或超出了调度优先级 / KV 固定配额上限。",
      "-32010": "ctx_id 不存在、已删除、已被驱逐，或因 engine_epoch_id 变更而失效。",
      "-32011": "task_id 不存在，或已超过 replay_ttl_ms 保留期限。",
      "-32012": "group_id 不存在。",
      "-32013": "task.attach 提供的 after_seq 落后于有界环形缓冲区的 earliest_retained_seq。",
      "-32014": "向已封口（sealed）、已满足（satisfied）、已失败（failed）或已取消（cancelled）的任务组提交了迟到任务。",
      "-32020": "在 drop_if_missed 或 abort_if_missed 策略下，预估或实际超出 ttft_deadline_ms / completion_deadline_ms。",
      "-32021": "引擎显存或槽位饱和保护触发过载拒绝。",
      "-32022": "token_count + max_output_tokens 超出目标模型的 context_window 上限。",
      "-32030": "目标模型或推理节点不支持请求的 modality 模态。",
      "-32031": "output_constraint JSON Schema 或 CFG 文法定义无效。",
      "-32040": "被抢占任务的检查点在恢复前因内存压力被驱逐，无法恢复。"
    },

    conformance: {
      "hello-negotiation": "正确宣告 protocol、engine_epoch_id、principal_id、accepted_profiles 以及有界重放与幂等限制。",
      "ctx-fork-idempotency": "相同 (principal_id, idempotency_key) 重试 ctx.fork 时返回完全相同的 ctx_id，且 deduplicated=true。",
      "principal-isolation-and-clamping": "跨主体访问句柄必须返回 -32003；超出权限上限的优先级按策略钳制并回显 effective_schedule.clamped=true。",
      "task-submit-idempotency-and-bounded-replay": "重复 task.submit 正确幂等去重；过期 after_seq 游标返回 -32013 并附带 earliest_seq 与 latest_seq。",
      "task-attach-atomic-handoff": "跨传输通道（UDS ↔ WebSocket）执行 task.attach 时，事件 seq 严格连续递增，零遗漏、零重复。",
      "group-membership-boundary-and-seal": "开放型 policy='all' 任务组在调用 group.seal 前绝不提前满足；封口后迟到提交返回 -32014 group_closed。",
      "group-impossible-quorum": "固定 2 成员的 quorum(2) 任务组在首个成员失败时立即转为 failed（quorum_unreachable）并取消兄弟任务。",
      "group-race-sibling-cancel": "policy='race' 在首个分支胜出时立即满足、引擎内取消其余活跃兄弟任务，并以 -32014 拒绝迟到提交。",
      "deadline-fast-fail-admission": "drop_if_missed 策略下不可达的 ttft_deadline_ms 在消耗任何 GPU 槽位前即以 -32020 快速拒绝。",
      "ctx-drop-cascade": "ctx.drop(cascade=true) 原子删除根上下文及其全部已授权后代句柄。"
    }
  }
};
