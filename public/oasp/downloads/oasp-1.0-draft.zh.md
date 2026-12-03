# 开放智能体会话协议（OASP）— 正式规范

- **文档编号：** `OASP-SPEC-1.0-DRAFT`
- **协议版本串：** `oasp/1.0-draft`
- **状态：** 标准草案 *（在至少两套独立推理引擎通过里程碑 1 一致性测试之前，线缆契约保持开放）*
- **日期：** 2026-12-03
- **起草工作组：** OminiX AI Infrastructure Working Group
- **英文规范原版：** [`oasp-1.0-draft.md`](./oasp-1.0-draft.md) *（条款解释以英文原版为准）*
- **机器可读产物：**
  - JSON Schema（Draft 2020-12）：[`oasp-1.0-draft.schema.json`](./oasp-1.0-draft.schema.json)
  - 里程碑 1 一致性测试夹具：[`conformance-phase1.json`](./conformance-phase1.json)

---

## 摘要

**开放智能体会话协议（Open Agentic Session Protocol, OASP）** 是一项基于 JSON-RPC 2.0 的开放会话、显存与调度协议，用于连接**智能体运行时**（编排器、编程智能体、多智能体蜂群、实时语音管线）与**本地 / 私有化推理引擎及网关**。现有开放标准已覆盖智能体↔界面（**OUP / AG-UI**）、智能体↔工具（**MCP**）与智能体↔智能体（**A2A**），而智能体↔推理引擎边界长期受限于面向公有云的无状态 RPC（`/v1/chat/completions`）或不透明的线性响应链（`/v1/responses`）。

OASP 将 **KV 缓存上下文树**、**优先级/截止时间/抢占式调度**、**显式成员边界的关联任务组**、**主体级访问控制与配额上限**以及**闭环引擎遥测**提升为一等协议原语，专为同机 IPC 与本地 LAN/RDMA 集群深度优化。

---

## 1. 规范性用语与版本策略

本文档中的关键词 **"MUST（必须）"**、**"MUST NOT（不得）"**、**"REQUIRED（必需）"**、**"SHALL（应/须）"**、**"SHALL NOT（不得）"**、**"SHOULD（应当）"**、**"SHOULD NOT（不应当）"**、**"RECOMMENDED（推荐）"**、**"NOT RECOMMENDED（不推荐）"**、**"MAY（可以）"** 与 **"OPTIONAL（可选）"**，均按照 BCP 14（[RFC 2119](https://www.rfc-editor.org/rfc/rfc2119)、[RFC 8174](https://www.rfc-editor.org/rfc/rfc8174)）解释。

### 1.1 协议版本策略

1. 每次握手 **MUST（必须）** 声明 `protocol` 版本字符串（本草案为 `"oasp/1.0-draft"`）。
2. 主版本线内的增量扩展 **MUST（必须）** 置于 `oasp/hello`（§5）协商的能力配置文件标识符门控之后。
3. 在至少两套独立推理引擎实现通过里程碑 1（`oasp.core.v1`）一致性测试之前，**SHALL NOT（不得）** 声明 `"oasp/1.0"`。
4. 实验性扩展 **MUST（必须）** 携带 `-exp` 后缀（如 `oasp.ctx.compose.v1-exp`），且 **MUST NOT（不得）** 作为核心一致性前置要求。

### 1.2 渐进式能力配置文件

实现方在 `oasp/hello` 阶段声明支持的配置文件；服务端 **MUST（必须）** 在 `accepted_profiles` 中返回其接受的子集。

| 配置文件 ID | 层级 | 规范范围 |
|---|---|---|
| `oasp.core.v1` | **L0（里程碑 1）** | `oasp/hello`（`engine_epoch_id`、重放与幂等限额）、`ctx.fork`、`ctx.inspect`、`ctx.drop`、`task.submit`（`idempotency_key`）、`task.cancel`、`task.attach`（有界重放 + `-32013`）、精确 `token_count`、流式 `task/event`、主体 ACL 隔离（`-32003`） |
| `oasp.sched.v1` | **L1** | `schedule.class`、`priority`（`0..=255`）、分离的 `ttft_deadline_ms` 与 `completion_deadline_ms`、`deadline_policy`、`task.reprioritize`、`ctx.pin`、`ctx.unpin`、`ctx.hint`、`preemption_mode`（`pause_in_slot` 或 `checkpoint_l15`）、饥饿保底（`wrr_floor`）、`engine/state` 与 `engine/state.get` |
| `oasp.group.v1` | **L1** | `group.create`（`expected_members` 或封口前开放）、`group.seal`、`group.status`、`group.cancel`、策略 `"all"` / `{"quorum": k}` / `"race"`、迟到提交拒收（`-32014`）、不可达法定人数 `group.failed`、`straggler_boost`、单飞前缀合并 |
| `oasp.cluster.v1` | **L2** | 多副本 `kv/residency` 推送、副本亲和放置、基于锁步 TP `Op::CheckpointReading` / `Op::RestoreReading` 的 `task.pause` / `task.resume` |
| `oasp.multimodal.v1` | **L2** | 统一 `modality`（`llm`、`vlm`、`asr`、`tts`、`embed`）、WebSocket 二进制帧与 `shm://` / `file://` 媒体引用、跨模态 GPU 仲裁 |
| `oasp.ctx.compose.v1-exp` | **实验性** | 非前缀模块化块组合（`ctx.compose`）。单纯 RoPE 位置重映射不足以保障任意非前缀复用精度；实验引擎 **MUST（必须）** 披露选择性注意力重算行为（参见 CacheBlend, arXiv:2405.16444）。 |

---

## 2. 架构模型

### 2.1 四层智能体开放协议生态

| 边界 | 开放标准 | 核心职责 |
|---|---|---|
| 智能体 ↔ 界面 | **OUP / AG-UI** | 流式交互界面、人工审批、会话记录重放 |
| 智能体 ↔ 工具 | **MCP** | 工具发现、沙箱执行、外部资源访问 |
| 智能体 ↔ 智能体 | **A2A** | 跨智能体委派、产物交换、对等交接 |
| **智能体 ↔ 推理引擎** | **OASP** *（本规范）* | **KV 上下文树、优先级/截止时间/抢占调度、关联任务组、多模态仲裁、引擎遥测** |

### 2.2 分离式控制平面

- **推理引擎**（`dsv41-serve`、`OminiX-MLX`、`OminiX-SGLang`、`vLLM`、`llama.cpp`）负责硬件级调度：优先级/EDF 排序、饥饿保底、分块级预填充抢占、L1/L1.5/L2 KV 分层、单飞前缀合并与张量并行 / RDMA 集合通信。
- **网关 / 元调度器**（`OminiX-API`）负责主体认证、句柄 ACL、权限上限、跨副本 KV 局部性路由（`kv/residency` + `engine/state`）、多副本任务组协调、跨模态 GPU 仲裁与 OpenAI / 遗留兼容适配（§12）。

客户端 **MAY（可以）** 通过受保护的同机 Unix 域套接字直连引擎，或通过 UDS / WebSocket 连接集群网关。

---

## 3. 传输绑定与线缆分帧

所有 OASP 控制消息 **MUST（必须）** 遵循 **JSON-RPC 2.0**（`"jsonrpc": "2.0"`）：

- **请求** **MUST（必须）** 包含 `"jsonrpc": "2.0"`、`"id"`（字符串或整数）、`"method"` 与 `"params"`（对象）；服务端 **MUST（必须）** 返回匹配 `"id"` 与 `"result"` 或 `"error"`。
- **通知** **MUST（必须）** 包含 `"jsonrpc": "2.0"`、`"method"` 与 `"params"`，且 **MUST（必须）** 省略 `"id"`；服务端 **MUST NOT（不得）** 响应通知。
- 双方 **MUST（必须）** 支持**全双工多路复用流水线**：多条请求 **MAY（可以）** 并发在途，推送通知 **MAY（可以）** 与 RPC 响应自由交错。

### 3.1 同机 Unix 域套接字（`oasp+uds`）

- **默认路径：** `unix:///run/ominix/oasp.sock`（系统服务）或 `unix://$HOME/.ominix/oasp.sock`（用户会话）。
- **分帧：** 紧凑单行 **NDJSON**，以单个 LF（`0x0A`）结尾；**SHOULD（应当）** 支持 ≥ `16 MiB` 单帧。
- **文件权限：** 监听端 **MUST（必须）** 设置 `0600` 或 `0660`，**MUST NOT（不得）** 创建 `0666` 套接字。

### 3.2 局域网 / 集群 WebSocket（`oasp+ws`）

- **路径：** `ws://<host>:<port>/v1/oasp/ws` 或 `wss://<host>:<port>/v1/oasp/ws`；子协议 `oasp.v1`；**SHOULD（应当）** 启用 `TCP_NODELAY`。
- **分帧：** 每个 WebSocket **Text** 帧承载一条完整 JSON-RPC 2.0 消息；支持 `oasp.multimodal.v1` 的实现 **MAY（可以）** 使用带 16 字节 `blob_id` 前缀的 **Binary** 帧传输原始音视频/图像数据。

### 3.3 同机零拷贝媒体引用（`oasp.multimodal.v1`）

- `shm://<name>?len=<bytes>` — 调用主体拥有的 POSIX 共享内存。
- `file://<abs_path>` — 服务端白名单目录内的文件（**MUST（必须）** 规范化路径并以 `-32003` 拒绝路径穿越）。
- `blob://<blob_id>` — 此前在同一连接发送的 WebSocket 二进制帧。

---

## 4. 安全、主体归属与权限上限

每个 OASP 监听端 **MUST（必须）** 解析调用方 **`principal_id`** 并执行句柄 ACL 与调度上限：

1. **同机 UDS：** **MUST（必须）** 通过内核凭证原语（`SO_PEERCRED` / `LOCAL_PEERCRED` / `getpeereid`）构造 `principal_id = "unix:uid:<uid>"`。
2. **网关 WebSocket / HTTP：** **MUST（必须）** 从认证凭证派生（`"token:<id>"` 或 `"mtls:<subject>"`）；显式单租户回环模式 **MAY（可以）** 使用 `"local-default"`。
3. **直连暴露规则：** 无网关认证的直连引擎 **MUST（必须）** 仅绑定回环地址（`127.0.0.1` / `::1`）或 `0600`/`0660` UDS 套接字；任何暴露于非回环接口的监听器 **MUST（必须）** 强制启用网关认证或经认证的 mTLS 代理。

每个 `ctx_id`、`task_id` 与 `group_id` **MUST（必须）** 记录 `owner_principal_id`，并 **MAY（可以）** 在创建时设置 `acl.share_with`。未授权访问 **MUST（必须）** 返回 **`-32003`（`permission_denied`）**。

每个主体受 `max_class`、`max_priority`（`0..=255`）、`max_pinned_tokens`、`max_concurrent_tasks` 与 `ceiling_policy`（`"clamp"` 默认 / `"reject"`）约束：`"clamp"` 模式下超限请求 **MUST（必须）** 钳制并回显 `"clamped": true`；`"reject"` 模式或 `ctx.pin` 超配额 **MUST（必须）** 返回 `-32003`。

---

## 5. 会话握手（`oasp/hello`）

客户端 **MUST（必须）** 将 `oasp/hello` 作为每条新连接的首个请求。

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "oasp/hello",
  "params": {
    "protocol": "oasp/1.0-draft",
    "client": { "name": "octos", "version": "2.2.0" },
    "profiles": ["oasp.core.v1", "oasp.sched.v1", "oasp.group.v1"],
    "binary_transports": ["ws_binary", "file_ref"],
    "telemetry": { "engine_state_interval_ms": 500, "kv_residency_push": true }
  }
}
```

每当服务进程重启或清空内存句柄表时，`engine_epoch_id` **MUST（必须）** 变更；客户端观测到新纪元后 **MUST（必须）** 使旧纪元句柄失效并通过 `ctx.fork` 重建。

---

## 6. 持久性、幂等性与有界重放

| 状态 / 对象 | 连接断开后保留？ | 引擎重启后保留？ | 规范恢复行为 |
|---|---|---|---|
| 活跃/近期 `task_id` 与事件环缓冲 | **是**（`replay_ttl_ms` 默认 `300,000 ms`，容量 `2,048`） | **否**（新 `engine_epoch_id`） | 重连后调用 `task.attach(task_id, after_seq)`；遇 `-32013` 或新纪元视为重置 |
| `idempotency_key` 去重表 | **是**（`idempotency_ttl_ms` 默认 `900,000 ms`） | **否** | 同 `(principal_id, method, idempotency_key)` 重试返回原句柄 + `"deduplicated": true` |
| 内存 `ctx_id`（L1/L1.5）与 `group_id` | **是** | **否** | 通过 `ctx.fork` 重建，匹配前缀自动从 L2 NVMe 温恢复 |
| 内容寻址 L2 NVMe KV 块 | **是** | **是**（启动重索引） | 重启后前缀匹配透明命中（`kv_tier: "l2_striped_ssd"`） |

`task.attach({ "task_id": T, "after_seq": S })` **MUST（必须）** 在任务锁内完成游标过期校验（落后于 `earliest_retained_seq` 时返回 `-32013` 附带 `earliest_seq`/`latest_seq`）、注册实时订阅水位 `min_live_seq = latest` 与事件快照提取，从而保证零遗漏、零重复。

---

## 7. 原语 1 — `Context`（`ctx.*`）

- **`ctx.fork`（别名 `ctx.create`）：** 创建根/子 KV 上下文句柄；当 `warm == "eager"` 时，引擎 **MUST（必须）** 裁剪末尾 BPE 合并边界 Token 以确保子分叉 `>= 99%` 精确前缀命中。
- **`ctx.inspect`：** 返回精确 `token_count`、`parent_ctx_id`、`owner_principal_id`、`tier`、`replica_id`、`pinned_until_ms`、`children_count`。
- **`ctx.pin` / `ctx.unpin`：** 管理 KV 固定租约，强制执行 `max_pinned_tokens`（`-32003`）。
- **`ctx.hint`：** 协作式驻留提示（`"tool_wait"`、`"prefetch"`、`"active"`、`"cold"`），**MAY（可以）** 作为通知发送。
- **`ctx.drop`：** 释放句柄；`cascade: true` 时原子级联删除全部已授权后代。
- **`ctx.compose`（`oasp.ctx.compose.v1-exp`）：** 实验性非前缀块组合，**MUST（必须）** 披露选择性注意力重算策略。

---

## 8. 原语 2 — `Task`（`task.*`）

| `schedule.class` | 默认优先级（区间） | 默认 `preemptible` | 默认 `cache.write` | 规范意图 |
|---|---|---|---|---|
| `interactive` | `220`（`200–255`） | `false` | `true` | 实时对话/语音；分块边界抢占可抢占预填充；优先 L1 固定 |
| `control` | `190`（`170–199`） | `false` | `false` | 路由/护栏/分类器（`<= 64` tok）；SJF 破平局；不污染 KV |
| `agent` | `140`（`110–169`） | `false` | `true` | 自主多轮工具循环；配合 `ctx.hint(tool_wait)` 协同换页 |
| `batch` | `80`（`40–109`） | `true` | `true` | 并行扇出/Map-Reduce/Best-of-N；单飞前缀合并 + `straggler_boost` |
| `background` | `20`（`0–39`） | `true` | `false` | 压缩/记忆抽取/离线评测；随时让位且受 `wrr_floor` 保护 |

所有截止时间（`ttft_deadline_ms` 与 `completion_deadline_ms`）**MUST（必须）** 从服务端接收时刻 `t_received` 起算，按 `deadline_policy`（`"best_effort"` / `"drop_if_missed"` / `"abort_if_missed"`）执行。终态（`completed`、`cancelled`、`deadline_missed`、`failed`）严格吸收。

---

## 9. 原语 3 — `Group`（`group.*`）

- **`group.create` / `group.seal` / `group.status` / `group.cancel`：** 支持策略 `"all"`、`{"quorum": k}`、`"race"`。
- `expected_members: N` 在第 `N` 个成员准入时自动封口；未指定时为开放态，直到 `group.seal`。
- `sealed == false` 时 **MUST NOT（不得）** 满足 `"all"` 或触发 `straggler_boost`。
- 向已封口或终态任务组迟到提交 **MUST（必须）** 返回 **`-32014`（`group_closed`）**。
- `race` / `quorum(k)` 达成瞬间 **MUST（必须）** 引擎内取消其余活跃兄弟并推送 `group.satisfied`；封口后 `completed + active < required` 时 **MUST（必须）** 立即转入 `failed`（`quorum_unreachable`）。

---

## 10. 原语 4 — 闭环遥测（`engine/*`、`kv/*`）

- **`engine/state`（推送）与 `engine/state.get`（拉取）：** 暴露各副本 `active_slots`、`max_slots`、`prefill_queue_tokens`、`starvation_policy`、`preemption_mode`、分等级 `estimated_ttft_ms`、`kv_occupancy`、`counters` 与 `overload`。
- **`kv/residency`（推送）：** 上下文跨 KV 层级迁移（`l1` / `l1.5` / `l2` / `evicted`）时触发。

---

## 11. 调度器、饥饿保底与抢占语义

```text
eff_prio(t) = min(cap(t), t.priority + delta_straggler(t) + delta_slack(t) + floor(wait_s(t) * 2))
```

- **无饥饿保底（`wrr_floor`）：** 任务等待 `>= starvation_ms`（推荐默认 `10,000 ms`）且上一窗口未触发保底时，授予一次突破类上限的保底提升（`eff_prio = 255`）。
- **抢占模式：** `pause_in_slot`（阶段 1，分块边界原地暂停零算力浪费）与 `checkpoint_l15`（阶段 2，通过锁步 TP `Op::CheckpointReading`/`Op::RestoreReading` 迁入主机内存实现 100% 槽位回收）。

---

## 12. 兼容与迁移适配器

- `/v1/ominix/ws`（ADR 0002）**MUST（必须）** 作为独立协议翻译适配层挂载。
- OpenAI `/v1/responses` 门面 **MUST（必须）** 将 `store`（响应句柄持久性）与 `x_ominix_cache.cache_retention`（KV 块写入）作为正交轴映射至 OASP `cache` 参数。

---

## 13. 标准 JSON-RPC 错误码注册表

| 错误码 | 符号名称 | 规范触发条件 | 结构化 `error.data` |
|---|---|---|---|
| `-32003` | `permission_denied` | 跨主体未授权访问、`max_pinned_tokens` 超配额或拒绝型权限上限 | `{ "principal_id"?, "required_ceiling"? }` |
| `-32010` | `ctx_not_found` | `ctx_id` 不存在、已删除、已驱逐或因纪元变更失效 | `{ "ctx_id" }` |
| `-32011` | `task_not_found` | `task_id` 不存在或超过 `replay_ttl_ms` | `{ "task_id" }` |
| `-32012` | `group_not_found` | `group_id` 不存在 | `{ "group_id" }` |
| `-32013` | `replay_cursor_expired` | `task.attach` 的 `after_seq` 落后于 `earliest_retained_seq` | `{ "earliest_seq", "latest_seq" }` |
| `-32014` | `group_closed` | 向已封口、已满足、已失败或已取消的任务组迟到提交 | `{ "group_id", "state" }` |
| `-32020` | `deadline_unachievable` | `drop_if_missed` / `abort_if_missed` 下超出 TTFT 或完成截止时间 | `{ "phase": "admission" \| "decode", "estimated_ms"? }` |
| `-32021` | `overloaded_shed` | 引擎显存/槽位饱和保护拒收 | `{ "retry_after_ms"? }` |
| `-32022` | `context_window_exceeded` | `token_count + max_output_tokens > context_window` | `{ "token_count", "context_window" }` |
| `-32030` | `modality_unsupported` | 目标模型或节点不支持请求的 `modality` | `{ "modality", "supported" }` |
| `-32031` | `constraint_invalid` | `output_constraint` Schema 或文法格式无效 | `{ "reason" }` |
| `-32040` | `preempted_unrecoverable` | 被抢占任务检查点在恢复前因内存压力被驱逐 | `{ "task_id" }` |

---

## 14. 参考实现与实测验证

参考实现（`OminiX-API` + `dsv41-serve`，4 × Mac Studio M5 Ultra 256 GB，Thunderbolt 5 RDMA，DeepSeek-V4.1-Flash）通过全部里程碑 1 一致性测试（网关 `28/28` + 引擎 `32/32`）：

- 同机 UDS `ctx.inspect`：**`117 µs` p50**（目标 `< 250 µs`）
- 引擎完整重启后 L2 NVMe KV 恢复：**`28 ms` 恢复 `3,918` Token**（`kv_tier: "l2_striped_ssd"`）
- `pause_in_slot` 分块抢占：交互任务 **`1,659 ms`** 完成，后台任务无损恢复（`5,858 ms`）
- 准入前 `ttft_deadline_ms: 50` 快速拒收：**`28.3 ms`** 返回 `-32020`
- `race` 任务组兄弟取消：引擎内取消 **2 个兄弟任务**，第 4 个迟到提交返回 `-32014`
- 跨传输 UDS → WS `task.attach`：原子重放 `4` 条事件，零遗漏、零重复
- 生产智能体大规模评测（`4,213` 请求）：**`94.5%–98.4%`** KV 缓存命中率，**`0`** 集群故障
