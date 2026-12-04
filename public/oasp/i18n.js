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
      waitSeconds: (s) => `${s} s`,
      simShed: "shed",
      simBadgeShed: "Rejected: deadline_unachievable",
      simBadgeWrr: "wrr_floor promoted (cap → 255)",
      simBadgeClamped: (p) => `Admitted (clamped to ${p})`,
      simBadgeAdmitted: (p) => `Admitted (eff_prio ${p})`,
      tiers: {
        L0: "L0 · Milestone 1",
        L1: "L1 · Scheduling & Groups",
        L2: "L2 · Cluster & Multimodal",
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
      waitSeconds: (s) => `${s} 秒`,
      simShed: "已拒绝",
      simBadgeShed: "快速拒绝：deadline_unachievable",
      simBadgeWrr: "wrr_floor 防饥饿保底提权（上限 → 255）",
      simBadgeClamped: (p) => `已准入（上限钳制为 ${p}）`,
      simBadgeAdmitted: (p) => `已准入（有效优先级 eff_prio ${p}）`,
      tiers: {
        L0: "L0 · 里程碑 1",
        L1: "L1 · 调度与任务组",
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
      refNoMatch: (q, cat) => `在“${cat}”类别下未找到匹配“${q}”的 RPC 方法。`,
      refCount: (m, n, e, c) => `${m} 个方法 · ${n} 个推送通知 · ${e} 个错误码 · ${c} 个一致性用例`
    },

    wireExamples: {
      hello: {
        title: "连接握手与能力协商",
        summary: "交换协议版本、协商协议能力集、engine_epoch_id、解析后的调用主体 principal_id、有界事件重放与幂等限额，以及初始引擎状态。"
      },
      ctx_fork: {
        title: "边界裁剪的预热前缀派生",
        summary: "创建带幂等键和 ACL 作用域的 KV 前缀句柄，返回引擎精确 token_count、实际驻留层级（L1/L1.5/L2）及可选的语义检查点元数据。"
      },
      task_submit: {
        title: "优先级、拆分截止时间与可抢占任务准入",
        summary: "提交带工作负载类别、ttft_deadline_ms、completion_deadline_ms、缓存策略与幂等键的推理任务，并回显经权限钳制后的 effective_schedule。"
      },
      group_race: {
        title: "显式边界多智能体任务组与竞态取消",
        summary: "通过 expected_members 或 group.seal 声明显式成员边界。race 策略在首个分支胜出后于下一个解码步内在引擎内取消其余兄弟任务，并以 -32014 拒绝晚交提交。"
      },
      task_attach: {
        title: "原子化有界事件重放至实时切换",
        summary: "支持在 UDS 或局域网 WebSocket 断线后零遗漏、零重复地重放并切换至实时订阅；若 after_seq 落后于环形缓冲区最早保留序号，则确定性返回 -32013。"
      },
      engine_state: {
        title: "闭环调度器与 KV 驻留遥测",
        summary: "周期性服务端推送（或通过 engine/state.get 主动查询），暴露各工作负载类别预估 TTFT、活跃槽位、KV 各层占用、抢占计数及 wrr_floor 防饥饿保底状态。"
      }
    },

    methods: {
      "oasp/hello": "每条连接的第一个 RPC 请求。协商协议版本、协议能力集与遥测推送间隔，并通告 engine_epoch_id、principal_id 及有界事件重放与幂等期限。",
      "ctx.fork": "创建根或子 KV 前缀上下文句柄（别名 ctx.create）。支持 idempotency_key、BPE 边界裁剪的 warm:'eager' 预热、可选驻留锁定租约以及显式 acl.share_with 授权。",
      "ctx.inspect": "查询上下文句柄的引擎精确 token_count、父节点关联、KV 驻留层级、驻留锁定截止时间、副本 ID 与子节点数量。",
      "ctx.pin": "在 ttl_ms 期间保护上下文对应的 KV 块免受 LRU 淘汰，强制校验调用主体 max_pinned_tokens 配额上限（超出返回 -32003）。",
      "ctx.unpin": "提前释放活跃的 KV 驻留锁定租约，使对应 KV 块恢复正常的 L1 → L1.5 → L2 分级迁移。",
      "ctx.hint": "协作式驻留提示（'tool_wait' 引导主动 L1→L1.5 降级，'prefetch' 引导在 eta_ms 前异步预取回 L1，以及 'active'/'cold'）。亦可作为无返回值通知发送。",
      "ctx.drop": "释放上下文句柄并递减底层 KV 引用计数。当 cascade: true 时，原子级联释放整个已授权子树。",
      "ctx.compose": "实验性非前缀模块化 KV 块拼接扩展。实现引擎应明确公开跨块选择性注意力重算策略（参见 CacheBlend, arXiv:2405.16444），不应宣称仅靠旋转位置编码（RoPE）重算即可保持完全注意力等价性。",
      "task.submit": "准入带工作负载类别、数值优先级、拆分 TTFT/完成截止时间、缓存策略和可选任务组归属的幂等推理任务，并回显 effective_schedule（含上限钳制标记）。",
      "task.reprioritize": "在任务排队或执行中途原子更新其工作负载类别、优先级或截止时间（受调用主体权限上限约束）。",
      "task.cancel": "在下一个分块或解码步边界中止排队、预填充或解码中的任务，释放 GPU 槽位并推送终态 task.cancelled 事件。",
      "task.attach": "跨任意传输通道（UDS ↔ WebSocket）重新挂载至运行中或近期完成的任务。原子重放 (after_seq, latest_seq] 并订阅 seq > latest_seq 实时流；游标过期则返回 -32013。",
      "task.pause": "在 L2 集群能力集下跨全部张量并行节点同步挂起活动任务、释放执行槽位，并将 KV 检查点迁至 L1.5 主机内存（keep_kv: 'l1.5'）或丢弃（keep_kv: 'drop'）。",
      "task.resume": "在 L2 集群能力集下跨全部张量并行节点从 L1.5 主机内存检查点恢复挂起任务；若检查点因内存压力被淘汰，则返回 -32040。",
      "group.create": "创建关联任务组，支持 'all'、{quorum: k} 或 'race' 策略，配置显式成员边界（expected_members 或封闭前开放）、shared_ctx_id 与 straggler_boost 慢尾任务提权。",
      "group.seal": "封闭开放任务组的成员边界，立即评估 'all' 满足条件、法定人数不可达失败或 straggler_boost 触发；此后晚交提交均以 -32014 拒绝。",
      "group.status": "查询任务组的实时成员计数、封闭状态、活跃/已完成/失败/已取消统计，以及 winner_task_ids 胜出任务列表。",
      "group.cancel": "将任务组转移至终态 'cancelled'，并在引擎内取消所有剩余排队或运行中的成员任务。",
      "engine/state.get": "按需拉取全集群各副本的 engine/state 快照（活跃槽位、各工作负载类别预估 TTFT、KV 各层占用、抢占计数、wrr_floor 防饥饿保底策略与过载标志）。"
    },

    notifications: {
      "task/event": "按 task_id 严格单调递增（1 起始）的生命周期事件流：task.queued、task.kv_restoring、task.prefilling、task.preempted、task.resumed、task.reprioritized、task.delta、task.completed、task.cancelled、task.deadline_missed、task.failed。",
      "group/event": "任务组状态转移通知：group.satisfied（携带 winner_task_ids 与 cancelled_task_ids）与 group.failed（例如 reason: 'quorum_unreachable'）。",
      "engine/state": "按 oasp/hello 协商的 engine_state_interval_ms 周期推送的集群与副本健康遥测（含 starvation_policy: 'wrr_floor' | 'strict_priority'）。",
      "kv/residency": "当上下文句柄跨 KV 层级迁移（l1 ↔ l1.5 ↔ l2 → evicted）时触发，支撑网关亲和路由与客户端预取。"
    },

    errors: {
      "-32003": "调用主体既非句柄所有者、也不在 acl.share_with 中，或超出了调度优先级 / KV 驻留锁定配额上限。",
      "-32010": "ctx_id 不存在、已释放、已被淘汰，或因 engine_epoch_id 变更而失效。",
      "-32011": "task_id 不存在，或已超过 replay_ttl_ms 保留期限。",
      "-32012": "group_id 不存在。",
      "-32013": "task.attach 提供的 after_seq 落后于有界事件环形缓冲区的 earliest_retained_seq。",
      "-32014": "向已封闭（sealed）、已满足（satisfied）、已失败（failed）或已取消（cancelled）的任务组提交了晚交任务。",
      "-32020": "在 drop_if_missed 或 abort_if_missed 策略下，预估或实际超出 ttft_deadline_ms / completion_deadline_ms。",
      "-32021": "引擎显存或槽位饱和保护触发过载卸载。",
      "-32022": "token_count + max_output_tokens 超出目标模型的 context_window 上限。",
      "-32030": "目标模型或推理节点不支持请求的 modality 模态。",
      "-32031": "output_constraint JSON Schema 或 CFG 文法定义无效。",
      "-32040": "被抢占任务的检查点在恢复前因内存压力被淘汰，无法恢复。"
    },

    conformance: {
      "hello-negotiation": "如实通告 protocol、engine_epoch_id、principal_id、accepted_profiles 以及有界事件重放与幂等限额。",
      "ctx-fork-idempotency": "以相同 (principal_id, idempotency_key) 重试 ctx.fork 时返回相同 ctx_id，且 deduplicated=true。",
      "principal-isolation-and-clamping": "跨主体访问句柄应返回 -32003；超出权限上限的优先级按策略钳制并回显 effective_schedule.clamped=true。",
      "task-submit-idempotency-and-bounded-replay": "重复 task.submit 正确幂等去重；过期 after_seq 游标返回 -32013 并附带 earliest_seq 与 latest_seq。",
      "task-attach-atomic-handoff": "跨传输通道（UDS ↔ WebSocket）执行 task.attach 时，重放并切换至实时送达，事件 seq 严格连续，零遗漏、零重复。",
      "group-membership-boundary-and-seal": "开放型 policy='all' 任务组在调用 group.seal 前不应提前满足；封闭后晚交提交返回 -32014 group_closed。",
      "group-impossible-quorum": "固定 2 成员的 quorum(2) 任务组在首个成员失败时立即转移至 failed（quorum_unreachable）并取消兄弟任务。",
      "group-race-sibling-cancel": "policy='race' 在首个分支胜出时立即满足、引擎内取消其余活跃兄弟任务，并以 -32014 拒绝晚交提交。",
      "deadline-fast-fail-admission": "drop_if_missed 策略下不可达的 ttft_deadline_ms 在分配 GPU 槽位前以 -32020 快速拒绝。",
      "ctx-drop-cascade": "ctx.drop(cascade=true) 原子释放根上下文及其全部已授权后代句柄。"
    }
  }
};
