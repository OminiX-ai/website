# Open Agentic Session Protocol (OASP) — Formal Specification

- **Document Identifier:** `OASP-SPEC-1.0-DRAFT`
- **Protocol Version String:** `oasp/1.0-draft`
- **Status:** Draft Standard *(wire contract held open until at least two independent engines pass Milestone 1 conformance)*
- **Date:** 2026-12-03
- **Editors:** OminiX AI Infrastructure Working Group
- **Machine-Readable Artifacts:**
  - JSON Schema (Draft 2020-12): [`oasp-1.0-draft.schema.json`](./oasp-1.0-draft.schema.json)
  - Milestone 1 Conformance Fixtures: [`conformance-phase1.json`](./conformance-phase1.json)

---

## Abstract

The **Open Agentic Session Protocol (OASP)** is an open, JSON-RPC 2.0 session, memory, and scheduling protocol connecting **agent runtimes** (orchestrators, coding agents, multi-agent fleets, voice pipelines) to **on-premise inference engines and gateways**. While existing open protocols standardize Agent↔UI (**OUP / AG-UI**), Agent↔Tools (**MCP**), and Agent↔Agent (**A2A**), the Agent↔Inference boundary has remained constrained to cloud-oriented stateless RPC (`/v1/chat/completions`) or opaque linear response chains (`/v1/responses`).

OASP elevates **KV-cache context trees**, **priority/deadline/preemptive scheduling**, **explicit-boundary correlated task groups**, **principal-scoped access control**, and **closed-loop engine telemetry** to first-class protocol primitives optimized for same-host IPC and local LAN/RDMA clusters.

---

## 1. Conformance Notation & Versioning

The key words **"MUST"**, **"MUST NOT"**, **"REQUIRED"**, **"SHALL"**, **"SHALL NOT"**, **"SHOULD"**, **"SHOULD NOT"**, **"RECOMMENDED"**, **"NOT RECOMMENDED"**, **"MAY"**, and **"OPTIONAL"** in this document are to be interpreted as described in BCP 14 ([RFC 2119](https://www.rfc-editor.org/rfc/rfc2119), [RFC 8174](https://www.rfc-editor.org/rfc/rfc8174)) when, and only when, they appear in all capitals, as shown here.

### 1.1 Protocol Versioning Policy

1. Every handshake MUST declare a `protocol` version string (`"oasp/1.0-draft"` for this draft).
2. Minor additive extensions within a major protocol line MUST be gated behind capability profile identifiers negotiated in `oasp/hello` (§5).
3. The `"oasp/1.0"` identifier SHALL NOT be claimed until at least two independent inference engine implementations pass the Milestone 1 (`oasp.core.v1`) conformance suite.
4. Experimental extensions MUST carry a `-exp` suffix in their profile identifier (e.g., `oasp.ctx.compose.v1-exp`) and MUST NOT be required for core conformance.

### 1.2 Progressive Conformance Profiles

Implementations declare supported profiles during `oasp/hello`. Servers MUST advertise the subset of client-requested profiles they accept in `accepted_profiles`.

| Profile ID | Tier | Normative Scope |
|---|---|---|
| `oasp.core.v1` | **L0 (Milestone 1)** | `oasp/hello` (`engine_epoch_id`, replay & idempotency limits), `ctx.fork`, `ctx.inspect`, `ctx.drop`, `task.submit` (with `idempotency_key`), `task.cancel`, `task.attach` (bounded replay + `-32013`), exact `token_count`, streaming `task/event`, principal ACL enforcement (`-32003`) |
| `oasp.sched.v1` | **L1** | `schedule.class`, `priority` (`0..=255`), split `ttft_deadline_ms` & `completion_deadline_ms`, `deadline_policy`, `task.reprioritize`, `ctx.pin`, `ctx.unpin`, `ctx.hint`, `preemption_mode` (`pause_in_slot` or `checkpoint_l15`), starvation-free floor (`wrr_floor`), `engine/state` & `engine/state.get` |
| `oasp.group.v1` | **L1** | `group.create` (`expected_members` or open-until-sealed), `group.seal`, `group.status`, `group.cancel`, policies `"all"`, `{"quorum": k}`, `"race"`, late-submission rejection (`-32014`), impossible-quorum `group.failed`, `straggler_boost`, single-flight prefix coalescing |
| `oasp.cluster.v1` | **L2** | Multi-replica `kv/residency` push, replica-affinity placement, `task.pause` / `task.resume` with lockstep `Op::CheckpointReading` / `Op::RestoreReading` |
| `oasp.multimodal.v1` | **L2** | Unified `modality` (`llm`, `vlm`, `asr`, `tts`, `embed`), WebSocket binary frames & `shm://` / `file://` media refs, cross-modality GPU arbitration |
| `oasp.ctx.compose.v1-exp` | **Experimental** | Non-prefix modular block composition (`ctx.compose`). Position rebasing (RoPE) alone is insufficient for arbitrary non-prefix KV reuse; conforming experimental engines MUST disclose selective attention recomputation behavior (cf. CacheBlend, arXiv:2405.16444). |

---

## 2. Architectural Model

### 2.1 Four-Boundary Agent Ecosystem

| Boundary | Open Standard | Primary Responsibility |
|---|---|---|
| Agent ↔ UI | **OUP / AG-UI** | Streaming surfaces, user approvals, session transcript replay |
| Agent ↔ Tools | **MCP** | Tool discovery, sandboxed execution, external resource providers |
| Agent ↔ Agent | **A2A** | Cross-agent delegation, artifact exchange, peer handoff |
| **Agent ↔ Inference** | **OASP** *(this spec)* | **KV context trees, priority/deadline/preemptive scheduling, correlated groups, multimodal arbitration, engine telemetry** |

### 2.2 Split Control Plane

OASP cleanly separates cluster coordination from sub-millisecond hardware execution:

- **Inference Engines** (`dsv41-serve`, `OminiX-MLX`, `OminiX-SGLang`, `vLLM`, `llama.cpp`) own hardware-level scheduling: priority/EDF queue ordering, starvation floors, chunk-level prefill preemption, L1/L1.5/L2 KV slab tiering, single-flight prefix coalescing, and tensor-parallel / RDMA collectives.
- **Gateways / Meta-Schedulers** (`OminiX-API`) own principal authentication, handle ACLs, privilege ceilings, cross-replica KV-locality placement (`kv/residency` + `engine/state`), multi-replica group coordination, cross-modality GPU arbitration, and OpenAI / legacy compatibility adapters (§12).

A client MAY connect directly to an inference engine speaking OASP over a protected same-host Unix Domain Socket, or to a cluster gateway speaking OASP over UDS or WebSocket.

---

## 3. Transport Bindings & Wire Framing

All OASP control messages MUST conform to **JSON-RPC 2.0** (`"jsonrpc": "2.0"`):

- **Requests** MUST contain `"jsonrpc": "2.0"`, `"id"` (string or integer), `"method"`, and `"params"` (object). The server MUST reply with a matching `"id"` and either `"result"` or `"error"`.
- **Notifications** MUST contain `"jsonrpc": "2.0"`, `"method"`, and `"params"`, and MUST omit `"id"`. Servers MUST NOT emit responses to notifications.
- Clients and servers MUST support **full-duplex multiplexed pipelining**: multiple requests MAY be in flight concurrently over a single connection, and notifications (`task/event`, `group/event`, `engine/state`, `kv/residency`) MAY interleave freely with RPC responses.

### 3.1 Same-Host Unix Domain Socket (`oasp+uds`)

- **Default paths:** `unix:///run/ominix/oasp.sock` (system service) or `unix://$HOME/.ominix/oasp.sock` (user session).
- **Framing:** Compact single-line **NDJSON** (each JSON-RPC 2.0 object serialized without unescaped newlines and terminated by a single LF `0x0A` byte).
- **Maximum frame size:** Implementations SHOULD support frames of at least `16 MiB` and advertise any stricter limit in `oasp/hello`.
- **Filesystem permissions:** Listeners MUST set socket permissions to `0600` (owner-only) or `0660` (trusted service group). Listeners MUST NOT create world-readable/writable (`0666`) sockets.

### 3.2 LAN / Cluster WebSocket (`oasp+ws`)

- **Endpoint path:** `ws://<host>:<port>/v1/oasp/ws` (trusted LAN) or `wss://<host>:<port>/v1/oasp/ws` (TLS).
- **Subprotocol:** Clients SHOULD offer `Sec-WebSocket-Protocol: oasp.v1` and servers SHOULD echo it if offered.
- **TCP socket options:** Listeners and clients SHOULD enable `TCP_NODELAY`.
- **Framing:** Each JSON-RPC 2.0 message MUST occupy one complete WebSocket **Text** frame. Implementations supporting `oasp.multimodal.v1` MAY transmit raw audio/image payloads in WebSocket **Binary** frames prefixed by a 16-byte binary `blob_id` header referenced from JSON-RPC `params`.

### 3.3 Zero-Copy Local Media References (`oasp.multimodal.v1`)

Multimodal tasks on the same host MAY pass media references instead of base64 inline data:

- `shm://<name>?len=<bytes>` — POSIX shared memory object owned by the calling principal.
- `file://<abs_path>` — Regular file inside a server-allowlisted directory (servers MUST canonicalize paths and reject path traversal with `-32003`).
- `blob://<blob_id>` — Binary WebSocket frame previously transmitted on the same connection.

---

## 4. Security, Principals, Ownership & Privilege Ceilings

Because `ctx_id`, `task_id`, and `group_id` handles are server/cluster-scoped and direct same-host connections bypass HTTP gateways, every OASP listener MUST resolve a caller **`principal_id`** and enforce handle ACLs and scheduling ceilings.

### 4.1 Principal Resolution

1. **Same-Host UDS:** The server MUST resolve peer credentials via OS kernel primitives (`SO_PEERCRED` on Linux, `LOCAL_PEERCRED` / `getpeereid` on macOS/BSD) and construct `principal_id = "unix:uid:<uid>"`.
2. **Gateway WebSocket / HTTP:** The server MUST derive `principal_id` from an authenticated credential (e.g., Bearer token subject `"token:<id>"` or mTLS certificate SAN `"mtls:<subject>"`). In explicitly configured single-tenant loopback mode, the server MAY assign `"local-default"`.
3. **Direct Engine Exposure Rule:** Direct inference engine listeners without gateway authentication MUST bind only to loopback (`127.0.0.1` / `::1`) or a `0600`/`0660` UDS socket. Any listener exposed on a non-loopback interface MUST enforce gateway authentication or an authenticated mTLS proxy.

### 4.2 Handle Ownership & Access Control Lists

1. Every `ctx_id`, `task_id`, and `group_id` MUST record its creating `owner_principal_id`.
2. Creators MAY attach an explicit ACL at creation time:
   ```json
   {
     "acl": {
       "share_with": ["token:worker-pool-a", "unix:uid:502"]
     }
   }
   ```
3. Any call to `ctx.inspect`, `ctx.pin`, `ctx.unpin`, `ctx.hint`, `ctx.drop`, `ctx.fork(parent_ctx_id=...)`, `task.attach`, `task.cancel`, `task.reprioritize`, `task.pause`, `task.resume`, `group.seal`, `group.status`, `group.cancel`, or `task.submit(ctx_id=..., group_id=...)` MUST verify that the caller is:
   - the handle's `owner_principal_id`, OR
   - listed in the handle's `acl.share_with`, OR
   - a server-configured `oasp.admin` principal.
4. Unauthorized access MUST fail with JSON-RPC error **`-32003` (`permission_denied`)**.

### 4.3 Scheduling & KV Privilege Ceilings

Each principal is governed by server-configured ceilings:

- `max_class`: highest allowed workload class (`background < batch < agent < control < interactive`).
- `max_priority`: maximum numeric priority (`0..=255`).
- `max_pinned_tokens`: aggregate pinned KV token quota across active `ctx.pin` leases for the principal.
- `max_concurrent_tasks`: concurrent active task quota for the principal.
- `ceiling_policy`: `"clamp"` *(default)* or `"reject"`.

When a `task.submit` or `task.reprioritize` request exceeds `max_class` or `max_priority`:
- Under `"reject"`, the server MUST return **`-32003` (`permission_denied`)**.
- Under `"clamp"`, the server MUST enforce the ceiling, set `"clamped": true` in `effective_schedule`, and return the actual granted `{ "class", "priority", "preemptible", "clamped" }` object in the RPC result so the orchestrator always knows its true scheduling standing.

When `ctx.pin` would exceed `max_pinned_tokens`, the server MUST return **`-32003` (`permission_denied`)**.

---

## 5. Session Handshake (`oasp/hello`)

Clients MUST send `oasp/hello` as the first request on every new connection before invoking any stateful method.

### 5.1 Request (`oasp/hello`)

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "oasp/hello",
  "params": {
    "protocol": "oasp/1.0-draft",
    "client": {
      "name": "octos",
      "version": "2.2.0"
    },
    "profiles": [
      "oasp.core.v1",
      "oasp.sched.v1",
      "oasp.group.v1"
    ],
    "binary_transports": ["ws_binary", "file_ref"],
    "telemetry": {
      "engine_state_interval_ms": 500,
      "kv_residency_push": true
    }
  }
}
```

### 5.2 Response (`oasp/hello`)

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "protocol": "oasp/1.0-draft",
    "engine_epoch_id": "ep_1796256800_9c2b7b",
    "principal_id": "unix:uid:501",
    "server": {
      "name": "ominix-api",
      "version": "1.2.0"
    },
    "accepted_profiles": [
      "oasp.core.v1",
      "oasp.sched.v1",
      "oasp.group.v1"
    ],
    "limits": {
      "replay_capacity_events": 2048,
      "replay_ttl_ms": 300000,
      "idempotency_ttl_ms": 900000,
      "max_class": "interactive",
      "max_priority": 255
    },
    "models": [
      {
        "id": "deepseek-v41",
        "modality": "llm",
        "context_window": 131072,
        "kv_tiers": ["l1", "l1.5", "l2"],
        "preemption_modes": ["pause_in_slot"],
        "supports_constraints": []
      }
    ],
    "engine_state": {
      "ts_ms": 1796256800123,
      "replicas": [
        {
          "id": "ds4f-0",
          "models": ["deepseek-v41"],
          "active_slots": 0,
          "max_slots": 8,
          "prefill_queue_tokens": 0,
          "starvation_policy": "wrr_floor",
          "preemption_mode": "pause_in_slot",
          "overload": false
        }
      ]
    }
  }
}
```

### 5.3 Epoch Semantics

`engine_epoch_id` MUST change whenever the serving process restarts or drops its in-memory handle table. Upon observing a new `engine_epoch_id` after reconnect, clients MUST invalidate cached `ctx_id`, `task_id`, and `group_id` handles from prior epochs and reconstruct contexts via `ctx.fork`.

---

## 6. Durability, Idempotency & Bounded Replay

### 6.1 Disconnect vs. Restart Durability Contract

OASP explicitly distinguishes **transport disconnect** from **engine process restart**:

| State / Object | Survives Socket Disconnect? | Survives Engine Restart? | Required Recovery Behavior |
|---|---|---|---|
| Active/recent `task_id` & bounded event ring buffer | **YES** (for `replay_ttl_ms`, default `300,000 ms`, capped at `replay_capacity_events`, default `2,048`) | **NO** (new `engine_epoch_id`) | Reconnect and invoke `task.attach(task_id, after_seq)`. Handle `-32013` or new epoch as reset. |
| `idempotency_key` dedup table | **YES** (for `idempotency_ttl_ms`, default `900,000 ms`) | **NO** | Retrying `ctx.fork`, `task.submit`, or `group.create` with the same `(principal_id, idempotency_key)` returns the original handle with `"deduplicated": true`. |
| In-memory `ctx_id` (L1 / L1.5) & `group_id` | **YES** | **NO** | Recreate via `ctx.fork`; matching prefixes automatically warm-restore from L2 NVMe. |
| Content-addressed L2 NVMe KV slabs | **YES** | **YES** (re-indexed on boot) | Transparent hit (`kv_tier: "l2_striped_ssd"`) upon prefix match after restart. |

### 6.2 Submission Idempotency

1. `ctx.fork`, `task.submit`, and `group.create` accept an OPTIONAL string `idempotency_key` (RECOMMENDED: UUIDv4 or client-unique monotonic token, max 128 bytes).
2. Deduplication scope MUST be `(principal_id, method, idempotency_key)`. Keys from different principals MUST NOT collide.
3. If an identical `(principal_id, method, idempotency_key)` arrives within `idempotency_ttl_ms`, the server MUST NOT create a duplicate context, generation, or group; it MUST return the original handle identifier with `"deduplicated": true`.
4. For `task.submit`, deduplication ALSO auto-subscribes the calling connection to live `task/event` notifications for that `task_id` (or the client MAY explicitly call `task.attach(task_id, after_seq)` to replay missed events).

### 6.3 Atomic Replay-to-Live Handoff (`task.attach`)

Every `task/event` emitted for a `task_id` MUST carry a strictly monotonic 1-based integer `seq` (`1, 2, 3, ...`). Servers MUST retain at least the most recent `replay_capacity_events` events for `replay_ttl_ms` after task completion.

When a client calls `task.attach({ "task_id": T, "after_seq": S })`:

1. The server MUST verify handle existence (`-32011`) and principal ACL (`-32003`).
2. Under the task's mutex/lock, let `earliest` be the smallest retained `seq` (or `latest + 1` if empty) and `latest` be the largest emitted `seq`.
3. **Cursor expiration check:** If `latest > 0` and `((S > 0 && S + 1 < earliest) || (S == 0 && earliest > 1))`, the server MUST reject with **`-32013` (`replay_cursor_expired`)** and include `"data": { "earliest_seq": earliest, "latest_seq": latest }`.
4. **Atomic registration:** Otherwise, **before releasing the task lock**, the server MUST register the connection as a subscriber with live-delivery watermark `min_live_seq = latest` and snapshot all retained events with `S < seq <= latest`.
5. The server MUST send the `task.attach` JSON-RPC result (`{ "task_id", "state", "replayed", "earliest_seq", "latest_seq" }`), emit the snapshotted events in strictly increasing `seq` order, and thereafter forward live events with `seq > latest`.

This protocol guarantees **zero dropped events and zero duplicated events** across any disconnect/reconnect race.

---

## 7. Primitive 1 — `Context` (`ctx.*`)

A `Context` (`ctx_id`) is an immutable, addressably hierarchical KV-cache prefix handle representing a tokenized sequence of messages, system prompts, and tool schemas.

### 7.1 `ctx.fork` (alias `ctx.create`)

Creates a new context handle, optionally extending an existing `parent_ctx_id`.

- **Params:**
  - `parent_ctx_id` *(string, optional)*: Parent context handle to inherit items, model, and tools from.
  - `items` *(array of message/item objects, optional)*: Items appended to parent (REQUIRED if `parent_ctx_id` is omitted).
  - `model` *(string, optional)*: Target model ID (inherited from parent if omitted).
  - `instructions` *(string, optional)*: System instructions prepended when creating a root context.
  - `tools` *(array, optional)*: Tool definitions bound into the context template.
  - `reasoning_effort` *(string, optional)*: `"none" | "low" | "medium" | "high" | "max"`.
  - `warm` *(string, optional, default `"none"`)*: `"eager"` (prefill KV immediately without decode), `"lazy"` (register handle only, prefill on first task), or `"none"`.
  - `pin` *(object, optional)*: `{ "tier": "l1" | "l1.5" | "l2", "ttl_ms": integer }`.
  - `semantic_boundaries` *(array, optional)*: Client-provided structural boundary hints (`[{ "boundary_id", "prefix_token_estimate" }]`).
  - `idempotency_key` *(string, optional)*: Idempotency key (§6.2).
  - `acl` *(object, optional)*: `{ "share_with": [principal_id, ...] }`.
  - `metadata` *(object, optional)*: Opaque caller metadata.
- **Normative Warm-Up Rule:** When `warm == "eager"`, engines MUST trim any trailing BPE merge boundary token prior to caching so subsequent child forks extending the context achieve exact prefix token alignment (`>= 99%` L1 hit rate).
- **Result:**
  ```json
  {
    "ctx_id": "ctx_91",
    "parent_ctx_id": "ctx_40",
    "owner_principal_id": "unix:uid:501",
    "deduplicated": false,
    "token_count": 14208,
    "cached_tokens": 14190,
    "tier": "l1",
    "replica_id": "ds4f-0",
    "semantic_checkpoint": {
      "restored_boundary_id": "b_tools",
      "restored_prefix_tokens": 14190,
      "re_prefill_tokens": 18
    }
  }
  ```

### 7.2 `ctx.inspect`, `ctx.pin`, `ctx.unpin`, `ctx.hint`, `ctx.drop`

| Method | Required Params | Optional Params | Result & Normative Behavior |
|---|---|---|---|
| `ctx.inspect` | `ctx_id` | — | Returns `{ ctx_id, parent_ctx_id, owner_principal_id, model, token_count, tier, replica_id, pinned_until_ms, children_count, created_at_ms }`. |
| `ctx.pin` | `ctx_id`, `ttl_ms` | `tier` (`"l1" \| "l1.5" \| "l2"`) | Protects KV slabs from LRU eviction until `now + ttl_ms`. MUST enforce principal `max_pinned_tokens` (`-32003`). Returns `{ ok, ctx_id, tier, pinned_until_ms }`. |
| `ctx.unpin` | `ctx_id` | — | Releases active pin lease. Returns `{ ok, ctx_id }`. |
| `ctx.hint` | `ctx_id`, `state` | `eta_ms`, `target_tier` | Cooperative residency hint: `"tool_wait"` (suggests proactive L1 → L1.5 demotion while a slow tool runs), `"prefetch"` (triggers async L2/L1.5 → L1 promotion `eta_ms` before next turn), `"active"`, or `"cold"`. MAY be sent as a notification. Emits `kv/residency` when tier changes. |
| `ctx.drop` | `ctx_id` | `cascade` (`bool`, default `false`) | Releases context handle and decrements backing KV references. When `cascade: true`, recursively drops all descendant contexts owned/authorized by the caller. Returns `{ deleted, dropped_ids, freed_tokens_est }`. |

### 7.3 Experimental `ctx.compose` (`oasp.ctx.compose.v1-exp`)

`ctx.compose({ "blocks": [ctx_a, ctx_b, ...], "model": "...", "recompute_ratio": 0.15 })` is reserved as an **experimental** extension for non-prefix modular block reuse. Because RoPE position rebasing alone degrades quality when later blocks fail to attend to earlier blocks, experimental implementations MUST document whether they perform selective cross-block attention recomputation (e.g., CacheBlend, arXiv:2405.16444) and MUST NOT silently claim exact full-attention equivalence.

---

## 8. Primitive 2 — `Task` (`task.*`)

A `Task` (`task_id`) is a schedulable unit of inference execution with explicit workload class, numeric priority, split deadlines, cache policy, and lifecycle events.

### 8.1 `task.submit`

```json
{
  "jsonrpc": "2.0",
  "id": 42,
  "method": "task.submit",
  "params": {
    "idempotency_key": "req-9b2f7c10-6a8d-4f19-8a31-2f109840c001",
    "modality": "llm",
    "model": "deepseek-v41",
    "ctx_id": "ctx_91",
    "delta": [
      {
        "type": "function_call_output",
        "call_id": "call_1",
        "output": "{\"q4_arr\":\"$48.2M\"}"
      }
    ],
    "group_id": "grp_7",
    "schedule": {
      "class": "agent",
      "priority": 160,
      "ttft_deadline_ms": 1500,
      "completion_deadline_ms": 12000,
      "deadline_policy": "drop_if_missed",
      "preemptible": true,
      "preemption_mode": "pause_in_slot"
    },
    "cache": {
      "read": true,
      "write": true,
      "pin_ttl_ms": 60000,
      "on_complete": "keep"
    },
    "generation": {
      "max_output_tokens": 1024,
      "temperature": 0.0,
      "reasoning_effort": "none",
      "tools": [],
      "output_constraint": null
    }
  }
}
```

**Immediate Admission Result:**
```json
{
  "jsonrpc": "2.0",
  "id": 42,
  "result": {
    "task_id": "tsk_1042",
    "replica_id": "ds4f-0",
    "state": "queued",
    "deduplicated": false,
    "effective_schedule": {
      "class": "agent",
      "priority": 160,
      "preemptible": true,
      "clamped": false
    },
    "estimated_ttft_ms": 185
  }
}
```

### 8.2 Workload Classes & Default Priority Bands

| `schedule.class` | Default Priority (Band) | Default `preemptible` | Default `cache.write` | Normative Engine Intent |
|---|---|---|---|---|
| `interactive` | `220` (`200–255`) | `false` | `true` | Active user chat or live voice turn. Preempts preemptible `batch`/`background` prefills at chunk boundaries; prefers L1 KV pinning. |
| `control` | `190` (`170–199`) | `false` | `false` | Short routers, guardrails, classifiers (`max_output_tokens <= 64`). Shortest-Job-First tie-breaking; avoids polluting KV slabs. |
| `agent` | `140` (`110–169`) | `false` | `true` | Autonomous multi-turn tool loop. Uses cooperative L1 ↔ L1.5 tiering via `ctx.hint(tool_wait)`. |
| `batch` | `80` (`40–109`) | `true` | `true` | Parallel subagent fan-out, map-reduce, Best-of-N. Eligible for single-flight prefix coalescing and `straggler_boost`. |
| `background` | `20` (`0–39`) | `true` | `false` | Context compaction, memory extraction, offline evals. Yields immediately to higher classes while protected by the starvation floor (§11.2). |

### 8.3 Exact Deadline Semantics

All deadline timers MUST start at **server receipt timestamp (`t_received`)** of `task.submit`:

1. **`ttft_deadline_ms`** *(legacy alias `deadline_ms` when `ttft_deadline_ms` is omitted)*: Targets time to **first emitted token** (or prefill completion). Checked **pre-admission** against `est_queue_wait_ms + est_prefill_ms`.
2. **`completion_deadline_ms`**: Targets **terminal task completion**. Checked both pre-admission and post-admission according to `deadline_policy`:
   - `"best_effort"` *(default)*: Used solely for Earliest-Deadline-First (EDF) slack priority boosting; MUST NOT drop or abort the task.
   - `"drop_if_missed"`: If the server estimates pre-admission that `ttft_deadline_ms` or `completion_deadline_ms` cannot be met, it MUST fast-fail before slot consumption with `task.deadline_missed` (`-32020`). Once admitted, execution completes normally.
   - `"abort_if_missed"`: Applies pre-admission shedding AND MUST abort mid-generation at the next chunk/decode boundary if `now > t_received + completion_deadline_ms`, emitting `task.deadline_missed` with `"phase": "decode"`.

### 8.4 Normative Task State Machine

Valid task states: `queued`, `admitted`, `kv_restoring`, `prefilling`, `preempted`, `generating`, and terminal states `completed`, `cancelled`, `deadline_missed`, `failed`.

- Transitions MUST follow:
  - `queued` → `admitted` | `cancelled` | `deadline_missed` | `failed`
  - `admitted` → `kv_restoring` | `prefilling` | `cancelled` | `failed`
  - `kv_restoring` → `prefilling` | `cancelled` | `failed`
  - `prefilling` → `preempted` | `generating` | `cancelled` | `deadline_missed` | `failed`
  - `preempted` → `prefilling` | `cancelled` | `deadline_missed` | `failed`
  - `generating` → `completed` | `cancelled` | `deadline_missed` | `failed`
- Terminal states are absorbing: once a task enters `completed`, `cancelled`, `deadline_missed`, or `failed`, no further state transitions or `task/event` notifications SHALL be emitted.

### 8.5 Mid-Flight Control (`task.reprioritize`, `task.cancel`, `task.attach`, `task.pause`, `task.resume`)

- **`task.reprioritize`**: `{ task_id, class?, priority?, ttft_deadline_ms?, completion_deadline_ms? }` → atomically updates queued or running task scheduling parameters (subject to §4.3 ceilings) and emits `task/event { "type": "task.reprioritized", ... }`.
- **`task.cancel`**: `{ task_id, reason? }` → immediately aborts queued, prefilling, or decoding task, frees GPU slot(s), and emits terminal `task/event { "type": "task.cancelled", "reason": ... }`. Idempotent on already-terminal tasks.
- **`task.attach`**: `{ task_id, after_seq }` → bounded replay + atomic live handoff (§6.3).
- **`task.pause` / `task.resume`** *(L2 `oasp.cluster.v1`)*: Explicit mid-decode checkpoint suspension (`keep_kv: "l1.5" | "drop"`) via lockstep TP `Op::CheckpointReading` / `Op::RestoreReading` (§11.3).

### 8.6 `task/event` Notification Envelope

Every task lifecycle notification MUST have the structure:

```json
{
  "jsonrpc": "2.0",
  "method": "task/event",
  "params": {
    "task_id": "tsk_1042",
    "seq": 4,
    "ts_ms": 1796256800412,
    "type": "task.delta",
    "kind": "text",
    "delta": "Q4 ARR reached $48.2M."
  }
}
```

Standard `params.type` values: `task.queued`, `task.kv_restoring`, `task.prefilling`, `task.preempted`, `task.resumed`, `task.reprioritized`, `task.delta` (`kind`: `"text" | "reasoning" | "tool_call_start" | "tool_call_args"`), `task.completed` (carries `ctx_id` when `cache.on_complete == "keep"`, `output`, `usage`, `kv_tier`), `task.cancelled`, `task.deadline_missed` (`code: -32020`), `task.failed`.

---

## 9. Primitive 3 — `Group` (`group.*`)

A `Group` (`group_id`) coordinates correlated fan-out tasks (`barrier`, `quorum`, `race`) with explicit membership boundaries so engines can coalesce shared prefills, boost stragglers, and cancel losing branches in microseconds.

### 9.1 Methods

| Method | Params | Returns |
|---|---|---|
| `group.create` | `policy` (`"all" \| {"quorum": k} \| "race"`), `expected_members?` (`integer >= 1` or `null`), `idempotency_key?`, `shared_ctx_id?`, `straggler_boost?` (`bool`, default `false`), `max_concurrency?`, `deadline_ms?`, `default_schedule?`, `cancel_on_fail?` (`bool`, default `true`), `acl?` | `{ group_id, policy, expected_members, sealed, shared_ctx_id, deduplicated }` |
| `group.seal` | `group_id` | `{ group_id, sealed: true, total_members, state }` |
| `group.status` | `group_id` | `{ group_id, policy, state, expected_members, sealed, total, active, completed, failed, cancelled, winner_task_ids }` |
| `group.cancel` | `group_id`, `reason?` | `{ group_id, state: "cancelled", cancelled_task_ids }` |

### 9.2 Normative Membership Boundary & Termination Rules

1. **Fixed vs. Open Membership:**
   - When `expected_members: N` (`N >= 1`) is supplied, the group automatically transitions to `sealed = true` upon admission of the `N`-th member task.
   - When `expected_members` is omitted or `null`, the group starts **open** (`sealed = false`) and remains open until `group.seal(group_id)` is called (or until `race`/`quorum(k)` is satisfied early).
2. **No Premature `all` Satisfaction or Straggler Boost:** While `sealed == false`, a server MUST NOT mark a `policy: "all"` group as `satisfied` and MUST NOT trigger `straggler_boost`.
3. **Late Submission Rejection:** Any `task.submit` referencing a `group_id` that is already `sealed`, `satisfied`, `failed`, or `cancelled` (or would exceed `expected_members`) MUST be rejected with **`-32014` (`group_closed`)** before queuing any work.
4. **Early Satisfaction (`race` & `quorum(k)`):** Let `k = 1` for `"race"` and `k = q` for `{"quorum": q}`. The moment `completed >= k` (even if `sealed == false`), the group MUST transition to terminal `satisfied` (closing membership to further submissions with `-32014`), record `winner_task_ids`, cancel all remaining active sibling tasks in-process, and emit `group/event { "type": "group.satisfied", "winner_task_ids": [...], "cancelled_task_ids": [...] }`.
5. **Impossible Quorum (`group.failed`):** Once a group is sealed (or fixed with `expected_members = N`), let `required = N` for `"all"`, `k` for `{"quorum": k}`, or `1` for `"race"`. Whenever `completed + active < required`, the group MUST immediately transition to terminal **`failed`**, emit `group/event { "type": "group.failed", "reason": "quorum_unreachable", "completed": ..., "required": ... }`, and cancel all remaining active members if `cancel_on_fail == true`.
6. **Straggler Priority Elevation:** When `straggler_boost == true` and the group is sealed with `completed >= ceil(0.75 * total)` and `active >= 1`, the server SHOULD automatically promote remaining active members via `task.reprioritize` (capped by the group owner's `max_priority`).

---

## 10. Primitive 4 — Closed-Loop Telemetry (`engine/*`, `kv/*`)

### 10.1 `engine/state` Push & `engine/state.get`

Servers push `engine/state` notifications at the negotiated `engine_state_interval_ms` (`0` disables push; clients may always poll via `engine/state.get`):

```json
{
  "jsonrpc": "2.0",
  "method": "engine/state",
  "params": {
    "ts_ms": 1796256800123,
    "engine_epoch_id": "ep_1796256800_9c2b7b",
    "replicas": [
      {
        "id": "ds4f-0",
        "models": ["deepseek-v41"],
        "active_slots": 3,
        "max_slots": 8,
        "prefill_queue_tokens": 18400,
        "starvation_policy": "wrr_floor",
        "preemption_mode": "pause_in_slot",
        "estimated_ttft_ms": {
          "interactive": 190,
          "control": 210,
          "agent": 420,
          "batch": 1450,
          "background": 6200
        },
        "kv_occupancy": {
          "l1_entries": 12,
          "l1_tokens": 184000,
          "l1_pct": 1.3,
          "l15_entries": 4,
          "l2_entries": 184
        },
        "counters": {
          "preemptions_total": 1,
          "deadlines_dropped_total": 1,
          "cancellations_total": 2,
          "starvation_promotions_total": 0
        },
        "overload": false
      }
    ]
  }
}
```

### 10.2 `kv/residency` Notification

Emitted whenever a context handle changes KV tier (`l1`, `l1.5`, `l2`, or `evicted`):

```json
{
  "jsonrpc": "2.0",
  "method": "kv/residency",
  "params": {
    "ctx_id": "ctx_91",
    "replica_id": "ds4f-0",
    "prev_tier": "l1",
    "tier": "l1.5",
    "token_count": 14208,
    "ts_ms": 1796256802400
  }
}
```

---

## 11. Scheduler, Starvation Floor & Preemption Semantics

### 11.1 Effective Priority Scoring

L1-conformant engines (`oasp.sched.v1`) order waiting tasks by effective priority:

```text
eff_prio(t) = min(cap(t), t.priority + delta_straggler(t) + delta_slack(t) + floor(wait_s(t) * 2))
```

where `cap(t) = 255` if `t.priority >= 200` (interactive band) else `199` (non-interactive cap), overridden to `255` only when the starvation floor triggers (§11.2). Ties SHOULD break by: (1) shortest uncached prompt (`SJF`) for `control`, (2) L1 KV prefix hit locality, (3) FIFO receipt order.

### 11.2 Starvation-Free Floor (`wrr_floor`)

Purely class-capped aging starves `batch`/`background` work indefinitely under sustained `interactive` traffic. L1-conformant engines SHOULD implement `starvation_policy: "wrr_floor"`:

- When a waiting task has waited `>= starvation_ms` (RECOMMENDED default `10,000 ms`) without admission and no starvation promotion occurred in the previous admission window, the scheduler grants one guaranteed promotion above the class cap (`eff_prio = 255`) and increments `counters.starvation_promotions_total`.
- Operators requiring strict non-work-conserving priority MAY set `starvation_ms = 0`, in which case the engine MUST advertise `starvation_policy: "strict_priority"` in `engine/state`.

### 11.3 Preemption Modes (`pause_in_slot` vs. `checkpoint_l15`)

Engines MUST honestly advertise supported preemption modes in `oasp/hello` (`models[].preemption_modes`) and `engine/state`:

1. **`pause_in_slot` (Phase 1):** Long preemptible prefills execute in chunks (e.g., `4,096` tokens). Between chunks, if a waiting task satisfies `eff_prio(waiter) >= eff_prio(reader) + 30` and another free slot exists, the engine admits the higher-priority task into the free slot, emits `task.preempted`, and pauses the reader's partial prefill state in-slot with zero wasted compute. Resumes automatically once the higher-priority burst clears (`task.resumed`).
2. **`checkpoint_l15` (Phase 2 — Full Slot Reclamation):** Moves partial prefill state out of its active slot into striped host RAM via lockstep TP collectives (`Op::CheckpointReading` + `Op::DemoteRam`), reclaiming `100%` of GPU slots under saturation, and restores via `Op::RestoreReading` on resume.

---

## 12. Compatibility & Migration Adapters

### 12.1 Legacy `/v1/ominix/ws` Adapter

Implementations migrating from ADR 0002 (`ominix-inference/v1`: `engine/hello`, `response.create`, `session/hint`) MUST mount `/v1/ominix/ws` as a **dedicated protocol translation adapter** rather than aliasing the URL directly to `/v1/oasp/ws`.

### 12.2 OpenAI `/v1/responses` Facade Retention Matrix

Gateways exposing `/v1/responses` over OASP MUST treat **`store`** (transcript & `previous_response_id` handle durability) and **`cache.write`** (KV prefix-slab persistence) as orthogonal axes:

| Responses `store` | `x_ominix_cache.cache_retention` | OASP Lowering | Handle (`previous_response_id`) | KV Slab Write (`L1/L1.5/L2`) |
|---|---|---|---|---|
| `true` *(default)* | `"default"` *(default)* | `task.submit(cache: {read: true, write: true, on_complete: "keep"})` | Persisted (`200` on follow-up; 1:1 `response_id ↔ ctx_id`) | Written to KV tiers |
| `true` | `"none"` | `task.submit(cache: {read: true, write: false})` → transcript-only anchor | Persisted (`200`, replays logically) | Skipped (no KV slab pollution) |
| `false` | `"default"` | `task.submit(cache: {read: true, write: true, on_complete: "drop"})` | Not persisted (`404` on follow-up) | Implicit prefix reuse *(or skipped if engine treats `store:false` as no-cache)* |
| `false` | `"none"` | `task.submit(cache: {read: true, write: false, on_complete: "drop"})` | Not persisted (`404` on follow-up) | Skipped (ephemeral private turn) |
| `generate: false` | `"default"` | `ctx.fork(warm: "eager")` | Persisted (`resp_id ↔ ctx_id`) | Boundary-trimmed L1 warm-up |

---

## 13. Standard JSON-RPC Error Registry

In addition to standard JSON-RPC 2.0 errors (`-32700`, `-32600`, `-32601`, `-32602`, `-32603`), OASP reserves the following application error codes:

| Code | Symbolic Name | Normative Condition | Structured `error.data` |
|---|---|---|---|
| `-32003` | `permission_denied` | Unauthorized cross-principal handle access, quota exceeded (`max_pinned_tokens`), or rejected privilege ceiling | `{ "principal_id"?, "required_ceiling"? }` |
| `-32010` | `ctx_not_found` | `ctx_id` unknown, dropped, evicted, or invalid after `engine_epoch_id` change | `{ "ctx_id" }` |
| `-32011` | `task_not_found` | `task_id` unknown or expired past `replay_ttl_ms` | `{ "task_id" }` |
| `-32012` | `group_not_found` | `group_id` unknown | `{ "group_id" }` |
| `-32013` | `replay_cursor_expired` | `task.attach` `after_seq` fell behind `earliest_retained_seq` | `{ "earliest_seq", "latest_seq" }` |
| `-32014` | `group_closed` | Late `task.submit` to a sealed, satisfied, failed, or cancelled group | `{ "group_id", "state" }` |
| `-32020` | `deadline_unachievable` | `ttft_deadline_ms` or `completion_deadline_ms` missed under `drop_if_missed` / `abort_if_missed` | `{ "phase": "admission" \| "decode", "estimated_ms"? }` |
| `-32021` | `overloaded_shed` | Engine memory/slot saturation guard active | `{ "retry_after_ms"? }` |
| `-32022` | `context_window_exceeded` | `token_count + max_output_tokens > context_window` | `{ "token_count", "context_window" }` |
| `-32030` | `modality_unsupported` | Model or worker does not support requested `modality` | `{ "modality", "supported" }` |
| `-32031` | `constraint_invalid` | Malformed `output_constraint` schema/grammar | `{ "reason" }` |
| `-32040` | `preempted_unrecoverable` | Preempted task checkpoint evicted under memory pressure | `{ "task_id" }` |

---

## 14. Reference Implementation & Measured Verification

The reference Phase 1 implementation (`OminiX-API` gateway + `dsv41-serve` engine on 4 × Mac Studio M5 Ultra, 256 GB unified memory each, Thunderbolt 5 RDMA, DeepSeek-V4.1-Flash) passes all Milestone 1 conformance fixtures (`28/28` gateway unit/conformance tests + `32/32` engine tests) and live end-to-end benchmarks:

| Verification Check | Measured Result |
|---|---|
| Same-host UDS control-plane round-trip (`ctx.inspect`) | **`117 µs` p50** (target `< 250 µs`) |
| L2 NVMe KV prefix restore across full engine restart | **`3,918` tokens restored in `28 ms`** (`kv_tier: "l2_striped_ssd"`) |
| `pause_in_slot` chunk preemption (`interactive` vs 10-chunk `background`) | Interactive finished in **`1,659 ms`** while background resumed cleanly (`5,858 ms`) |
| Pre-admission `ttft_deadline_ms: 50` fast-fail (`drop_if_missed`) | Rejected in **`28.3 ms`** with `-32020` before slot allocation |
| `race` group sibling cancellation + late submit guard | Winner completed, **2 siblings cancelled in-engine**, 4th late submit rejected with `-32014` |
| Cross-transport UDS → LAN WS `task.attach` replay | Replayed `4` UDS events atomically over `/v1/oasp/ws` with zero gaps/duplicates |
| `ctx.drop(cascade: true)` tree cleanup | Freed `3` context handles atomically |
| Production agent sweeps (`4,213` requests across `2× TP=2` & `1× TP=4`) | **`94.5%–98.4%`** KV cache hit rate, **`0`** cluster failures |
