/* Structured OASP/1.0-draft protocol catalog powering interactive wire explorer & schema reference */
window.OASP_DATA = {
  protocol: "oasp/1.0-draft",
  date: "2026-12-03",
  wireExamples: [
    {
      id: "hello",
      label: "oasp/hello",
      title: "Connection Handshake & Capability Negotiation",
      summary: "Exchanges protocol version, negotiated profiles, engine_epoch_id, resolved principal_id, bounded replay and idempotency limits, and initial engine state.",
      request: {
        jsonrpc: "2.0",
        id: 1,
        method: "oasp/hello",
        params: {
          protocol: "oasp/1.0-draft",
          client: { name: "octos", version: "2.2.0" },
          profiles: ["oasp.core.v1", "oasp.sched.v1", "oasp.group.v1"],
          binary_transports: ["ws_binary", "file_ref"],
          telemetry: { engine_state_interval_ms: 500, kv_residency_push: true }
        }
      },
      response: {
        jsonrpc: "2.0",
        id: 1,
        result: {
          protocol: "oasp/1.0-draft",
          engine_epoch_id: "ep_1796256800_9c2b7b",
          principal_id: "unix:uid:501",
          server: { name: "ominix-api", version: "1.2.0" },
          accepted_profiles: ["oasp.core.v1", "oasp.sched.v1", "oasp.group.v1"],
          limits: {
            replay_capacity_events: 2048,
            replay_ttl_ms: 300000,
            idempotency_ttl_ms: 900000,
            max_class: "interactive",
            max_priority: 255
          },
          models: [
            {
              id: "deepseek-v41",
              modality: "llm",
              context_window: 131072,
              kv_tiers: ["l1", "l1.5", "l2"],
              preemption_modes: ["pause_in_slot"],
              supports_constraints: []
            }
          ]
        }
      }
    },
    {
      id: "ctx_fork",
      label: "ctx.fork",
      title: "Eager Boundary-Trimmed Prefix Warm-Up",
      summary: "Creates an idempotent, ACL-scoped KV prefix handle returning exact engine token_count, restored L1/L1.5/L2 tier, and optional semantic checkpoint metadata.",
      request: {
        jsonrpc: "2.0",
        id: 2,
        method: "ctx.fork",
        params: {
          idempotency_key: "ctx-repo-root-01",
          model: "deepseek-v41",
          instructions: "You are a senior systems engineer.",
          items: [
            { role: "user", content: "Shared repository dossier (14K tokens)..." }
          ],
          warm: "eager",
          pin: { tier: "l1", ttl_ms: 120000 },
          acl: { share_with: ["token:worker-pool-a"] }
        }
      },
      response: {
        jsonrpc: "2.0",
        id: 2,
        result: {
          ctx_id: "ctx_91",
          parent_ctx_id: null,
          owner_principal_id: "unix:uid:501",
          deduplicated: false,
          token_count: 14208,
          cached_tokens: 14190,
          tier: "l1",
          replica_id: "ds4f-0"
        }
      }
    },
    {
      id: "task_submit",
      label: "task.submit",
      title: "Priority, Split-Deadline & Preemptible Task Admission",
      summary: "Submits an idempotent generation task with explicit workload class, ttft_deadline_ms, completion_deadline_ms, and cache policy, returning echoed effective_schedule.",
      request: {
        jsonrpc: "2.0",
        id: 42,
        method: "task.submit",
        params: {
          idempotency_key: "req-9b2f7c10-6a8d-4f19-8a31-2f109840c001",
          modality: "llm",
          model: "deepseek-v41",
          ctx_id: "ctx_91",
          delta: [
            { type: "function_call_output", call_id: "call_1", output: "{\"status\":\"ok\"}" }
          ],
          group_id: "grp_7",
          schedule: {
            class: "agent",
            priority: 160,
            ttft_deadline_ms: 1500,
            completion_deadline_ms: 12000,
            deadline_policy: "drop_if_missed",
            preemptible: true,
            preemption_mode: "pause_in_slot"
          },
          cache: { read: true, write: true, pin_ttl_ms: 60000, on_complete: "keep" },
          generation: { max_output_tokens: 1024, temperature: 0.0, reasoning_effort: "low" }
        }
      },
      response: {
        jsonrpc: "2.0",
        id: 42,
        result: {
          task_id: "tsk_1042",
          replica_id: "ds4f-0",
          state: "queued",
          deduplicated: false,
          effective_schedule: {
            class: "agent",
            priority: 160,
            preemptible: true,
            clamped: false
          },
          estimated_ttft_ms: 185
        }
      }
    },
    {
      id: "group_race",
      label: "group.create",
      title: "Bounded Multi-Agent Group & Race Cancellation",
      summary: "Declares an explicit membership boundary (expected_members or group.seal). Policy 'race' cancels losing siblings in-engine at the next decode step and rejects late submits with -32014.",
      request: {
        jsonrpc: "2.0",
        id: 50,
        method: "group.create",
        params: {
          idempotency_key: "grp-speculative-3x",
          policy: "race",
          expected_members: 3,
          shared_ctx_id: "ctx_91",
          straggler_boost: true,
          cancel_on_fail: true
        }
      },
      response: {
        jsonrpc: "2.0",
        id: 50,
        result: {
          group_id: "grp_7",
          policy: "race",
          expected_members: 3,
          sealed: false,
          shared_ctx_id: "ctx_91",
          deduplicated: false
        }
      }
    },
    {
      id: "task_attach",
      label: "task.attach",
      title: "Atomic Bounded Replay-to-Live Reconnect",
      summary: "Reattaches across UDS or LAN WS after a disconnect with zero gaps and zero duplicates, or returns -32013 if after_seq fell behind the ring buffer.",
      request: {
        jsonrpc: "2.0",
        id: 61,
        method: "task.attach",
        params: {
          task_id: "tsk_1042",
          after_seq: 12
        }
      },
      response: {
        jsonrpc: "2.0",
        id: 61,
        result: {
          task_id: "tsk_1042",
          state: "generating",
          replayed: 6,
          earliest_seq: 1,
          latest_seq: 18
        }
      }
    },
    {
      id: "engine_state",
      label: "engine/state",
      title: "Closed-Loop Scheduler & KV Residency Telemetry",
      summary: "Periodic server push (or engine/state.get poll) exposing per-class TTFT estimates, active slots, KV tier occupancy, preemption counters, and wrr_floor starvation policy.",
      request: {
        jsonrpc: "2.0",
        id: 70,
        method: "engine/state.get",
        params: {}
      },
      response: {
        jsonrpc: "2.0",
        id: 70,
        result: {
          ts_ms: 1796256800123,
          engine_epoch_id: "ep_1796256800_9c2b7b",
          replicas: [
            {
              id: "ds4f-0",
              models: ["deepseek-v41"],
              active_slots: 3,
              max_slots: 8,
              prefill_queue_tokens: 18400,
              starvation_policy: "wrr_floor",
              preemption_mode: "pause_in_slot",
              estimated_ttft_ms: {
                interactive: 190,
                control: 210,
                agent: 420,
                batch: 1450,
                background: 6200
              },
              kv_occupancy: { l1_entries: 12, l1_tokens: 184000, l1_pct: 1.3, l15_entries: 4, l2_entries: 184 },
              counters: { preemptions_total: 1, deadlines_dropped_total: 1, cancellations_total: 2, starvation_promotions_total: 0 },
              overload: false
            }
          ]
        }
      }
    }
  ],

  methods: [
    {
      name: "oasp/hello",
      category: "Session",
      profile: "oasp.core.v1",
      tier: "L0",
      summary: "First RPC on every connection. Negotiates protocol version, capability profiles, telemetry interval, engine_epoch_id, principal_id, and replay/idempotency limits.",
      required: ["protocol"],
      optional: ["client", "profiles", "binary_transports", "telemetry"],
      returns: "{ protocol, engine_epoch_id, principal_id, server, accepted_profiles, limits, models, engine_state }",
      errors: ["-32602"],
      example: {
        jsonrpc: "2.0", id: 1, method: "oasp/hello",
        params: { protocol: "oasp/1.0-draft", profiles: ["oasp.core.v1", "oasp.sched.v1", "oasp.group.v1"], telemetry: { engine_state_interval_ms: 500 } }
      }
    },
    {
      name: "ctx.fork",
      category: "Context",
      profile: "oasp.core.v1",
      tier: "L0",
      summary: "Creates a root or child KV prefix context handle (alias ctx.create). Supports idempotency_key, boundary-trimmed warm:'eager' prefill, optional pin lease, and explicit acl.share_with.",
      required: ["items OR parent_ctx_id"],
      optional: ["idempotency_key", "parent_ctx_id", "model", "instructions", "tools", "reasoning_effort", "warm", "pin", "semantic_boundaries", "acl", "metadata"],
      returns: "{ ctx_id, parent_ctx_id, owner_principal_id, deduplicated, token_count, cached_tokens, tier, replica_id, semantic_checkpoint }",
      errors: ["-32003", "-32010", "-32022"],
      example: {
        jsonrpc: "2.0", id: 2, method: "ctx.fork",
        params: { idempotency_key: "k-ctx-1", model: "deepseek-v41", items: [{ role: "user", content: "Shared codebase prompt" }], warm: "eager" }
      }
    },
    {
      name: "ctx.inspect",
      category: "Context",
      profile: "oasp.core.v1",
      tier: "L0",
      summary: "Returns exact engine token count, parent linkage, KV tier residency, active pin deadline, replica ID, and child count for a context handle.",
      required: ["ctx_id"],
      optional: [],
      returns: "{ ctx_id, parent_ctx_id, owner_principal_id, model, token_count, tier, replica_id, pinned_until_ms, children_count, created_at_ms }",
      errors: ["-32003", "-32010"],
      example: { jsonrpc: "2.0", id: 3, method: "ctx.inspect", params: { ctx_id: "ctx_91" } }
    },
    {
      name: "ctx.pin",
      category: "Context",
      profile: "oasp.sched.v1",
      tier: "L1",
      summary: "Protects a context's KV slabs from LRU eviction for ttl_ms. Enforces principal max_pinned_tokens ceiling (-32003 on overflow).",
      required: ["ctx_id", "ttl_ms"],
      optional: ["tier"],
      returns: "{ ok, ctx_id, tier, pinned_until_ms }",
      errors: ["-32003", "-32010"],
      example: { jsonrpc: "2.0", id: 4, method: "ctx.pin", params: { ctx_id: "ctx_91", tier: "l1", ttl_ms: 60000 } }
    },
    {
      name: "ctx.unpin",
      category: "Context",
      profile: "oasp.sched.v1",
      tier: "L1",
      summary: "Releases an active KV pin lease early so slabs become eligible for normal L1 → L1.5 → L2 tiering.",
      required: ["ctx_id"],
      optional: [],
      returns: "{ ok, ctx_id }",
      errors: ["-32003", "-32010"],
      example: { jsonrpc: "2.0", id: 5, method: "ctx.unpin", params: { ctx_id: "ctx_91" } }
    },
    {
      name: "ctx.hint",
      category: "Context",
      profile: "oasp.sched.v1",
      tier: "L1",
      summary: "Cooperative residency hint ('tool_wait' for L1→L1.5 demotion, 'prefetch' for async promotion eta_ms before return, 'active', 'cold'). May also be sent as a notification.",
      required: ["ctx_id", "state"],
      optional: ["eta_ms", "target_tier"],
      returns: "{ ok, ctx_id, current_tier }",
      errors: ["-32003", "-32010"],
      example: { jsonrpc: "2.0", id: 6, method: "ctx.hint", params: { ctx_id: "ctx_91", state: "tool_wait", eta_ms: 8000 } }
    },
    {
      name: "ctx.drop",
      category: "Context",
      profile: "oasp.core.v1",
      tier: "L0",
      summary: "Releases a context handle and decrements backing KV references. With cascade: true, atomically drops the entire authorized subtree.",
      required: ["ctx_id"],
      optional: ["cascade"],
      returns: "{ deleted, dropped_ids, freed_tokens_est }",
      errors: ["-32003", "-32010"],
      example: { jsonrpc: "2.0", id: 7, method: "ctx.drop", params: { ctx_id: "ctx_91", cascade: true } }
    },
    {
      name: "ctx.compose",
      category: "Context",
      profile: "oasp.ctx.compose.v1-exp",
      tier: "Experimental",
      summary: "Experimental non-prefix modular KV block composition. Implementations MUST document selective cross-block attention recomputation (cf. CacheBlend, arXiv:2405.16444) rather than claiming RoPE rebasing alone matches full attention.",
      required: ["blocks", "model"],
      optional: ["warm", "pin", "recompute_ratio"],
      returns: "{ ctx_id, token_count, tier, replica_id }",
      errors: ["-32003", "-32010", "-32601"],
      example: { jsonrpc: "2.0", id: 8, method: "ctx.compose", params: { blocks: ["ctx_sys", "ctx_doc_b"], model: "deepseek-v41", recompute_ratio: 0.15 } }
    },
    {
      name: "task.submit",
      category: "Task",
      profile: "oasp.core.v1",
      tier: "L0",
      summary: "Admits an idempotent inference task with workload class, numeric priority, split TTFT and completion deadlines, cache policy, and optional group membership. Echoes effective_schedule.",
      required: ["model OR ctx_id"],
      optional: ["idempotency_key", "modality", "ctx_id", "delta", "group_id", "schedule", "cache", "generation", "acl"],
      returns: "{ task_id, replica_id, state, deduplicated, effective_schedule, estimated_ttft_ms }",
      errors: ["-32003", "-32010", "-32012", "-32014", "-32020", "-32021", "-32022", "-32030", "-32031"],
      example: {
        jsonrpc: "2.0", id: 42, method: "task.submit",
        params: { idempotency_key: "req-42", model: "deepseek-v41", ctx_id: "ctx_91", delta: [{ role: "user", content: "Summarize." }], schedule: { class: "interactive", priority: 220, ttft_deadline_ms: 500, deadline_policy: "drop_if_missed" } }
      }
    },
    {
      name: "task.reprioritize",
      category: "Task",
      profile: "oasp.sched.v1",
      tier: "L1",
      summary: "Atomically updates a queued or running task's workload class, priority, or deadlines mid-flight subject to principal ceilings.",
      required: ["task_id"],
      optional: ["class", "priority", "ttft_deadline_ms", "completion_deadline_ms"],
      returns: "{ ok, task_id, effective_schedule }",
      errors: ["-32003", "-32011"],
      example: { jsonrpc: "2.0", id: 43, method: "task.reprioritize", params: { task_id: "tsk_1042", priority: 210 } }
    },
    {
      name: "task.cancel",
      category: "Task",
      profile: "oasp.core.v1",
      tier: "L0",
      summary: "Aborts a queued, prefilling, or decoding task at the next chunk or decode step, releasing execution slots and emitting terminal task.cancelled.",
      required: ["task_id"],
      optional: ["reason"],
      returns: "{ ok, task_id, state }",
      errors: ["-32003", "-32011"],
      example: { jsonrpc: "2.0", id: 44, method: "task.cancel", params: { task_id: "tsk_1042", reason: "user_abort" } }
    },
    {
      name: "task.attach",
      category: "Task",
      profile: "oasp.core.v1",
      tier: "L0",
      summary: "Reattaches to an active or recently completed task across any transport (UDS ↔ WS). Atomically replays (after_seq, latest_seq] and subscribes for seq > latest_seq; returns -32013 if after_seq expired.",
      required: ["task_id"],
      optional: ["after_seq"],
      returns: "{ task_id, state, replayed, earliest_seq, latest_seq }",
      errors: ["-32003", "-32011", "-32013"],
      example: { jsonrpc: "2.0", id: 45, method: "task.attach", params: { task_id: "tsk_1042", after_seq: 12 } }
    },
    {
      name: "task.pause",
      category: "Task",
      profile: "oasp.cluster.v1",
      tier: "L2",
      summary: "Suspends an active task across all tensor-parallel ranks in lockstep, frees its execution slot, and either checkpoints KV state to L1.5 host RAM (keep_kv: 'l1.5') or discards it (keep_kv: 'drop').",
      required: ["task_id"],
      optional: ["keep_kv"],
      returns: "{ ok, task_id, state, kv_tier }",
      errors: ["-32003", "-32011", "-32040"],
      example: { jsonrpc: "2.0", id: 46, method: "task.pause", params: { task_id: "tsk_1042", keep_kv: "l1.5" } }
    },
    {
      name: "task.resume",
      category: "Task",
      profile: "oasp.cluster.v1",
      tier: "L2",
      summary: "Restores a paused task from its L1.5 host-RAM checkpoint across tensor-parallel ranks and resumes execution; returns -32040 if the checkpoint was evicted under memory pressure.",
      required: ["task_id"],
      optional: [],
      returns: "{ ok, task_id, state, kv_tier }",
      errors: ["-32003", "-32011", "-32040"],
      example: { jsonrpc: "2.0", id: 47, method: "task.resume", params: { task_id: "tsk_1042" } }
    },
    {
      name: "group.create",
      category: "Group",
      profile: "oasp.group.v1",
      tier: "L1",
      summary: "Creates a correlated task group with policy 'all', {quorum: k}, or 'race', explicit membership boundary (expected_members: N or open-until-sealed), shared_ctx_id, and straggler_boost.",
      required: ["policy"],
      optional: ["idempotency_key", "expected_members", "shared_ctx_id", "straggler_boost", "max_concurrency", "deadline_ms", "default_schedule", "cancel_on_fail", "acl"],
      returns: "{ group_id, policy, expected_members, sealed, shared_ctx_id, deduplicated }",
      errors: ["-32003", "-32010"],
      example: { jsonrpc: "2.0", id: 50, method: "group.create", params: { policy: { quorum: 2 }, expected_members: 3, shared_ctx_id: "ctx_91", straggler_boost: true } }
    },
    {
      name: "group.seal",
      category: "Group",
      profile: "oasp.group.v1",
      tier: "L1",
      summary: "Closes membership for an open group, evaluating 'all' satisfaction, impossible-quorum failure, or straggler_boost. Rejects subsequent late submissions with -32014.",
      required: ["group_id"],
      optional: [],
      returns: "{ group_id, sealed: true, total_members, state }",
      errors: ["-32003", "-32012"],
      example: { jsonrpc: "2.0", id: 51, method: "group.seal", params: { group_id: "grp_7" } }
    },
    {
      name: "group.status",
      category: "Group",
      profile: "oasp.group.v1",
      tier: "L1",
      summary: "Inspects live membership counts, seal status, active/completed/failed/cancelled tallies, and winner_task_ids.",
      required: ["group_id"],
      optional: [],
      returns: "{ group_id, policy, state, expected_members, sealed, total, active, completed, failed, cancelled, winner_task_ids }",
      errors: ["-32003", "-32012"],
      example: { jsonrpc: "2.0", id: 52, method: "group.status", params: { group_id: "grp_7" } }
    },
    {
      name: "group.cancel",
      category: "Group",
      profile: "oasp.group.v1",
      tier: "L1",
      summary: "Transitions the group to terminal 'cancelled' and cancels all remaining queued or active member tasks in-engine.",
      required: ["group_id"],
      optional: ["reason"],
      returns: "{ group_id, state: 'cancelled', cancelled_task_ids }",
      errors: ["-32003", "-32012"],
      example: { jsonrpc: "2.0", id: 53, method: "group.cancel", params: { group_id: "grp_7", reason: "parent_cancelled" } }
    },
    {
      name: "engine/state.get",
      category: "Telemetry",
      profile: "oasp.sched.v1",
      tier: "L1",
      summary: "On-demand snapshot of engine/state across all replicas (active slots, per-class estimated TTFT, KV occupancy, preemption counters, wrr_floor starvation policy, and overload flag).",
      required: [],
      optional: [],
      returns: "{ ts_ms, engine_epoch_id, replicas: [...] }",
      errors: [],
      example: { jsonrpc: "2.0", id: 70, method: "engine/state.get", params: {} }
    }
  ],

  notifications: [
    {
      name: "task/event",
      profile: "oasp.core.v1",
      summary: "Ordered 1-based monotonic lifecycle stream per task_id: task.queued, task.kv_restoring, task.prefilling, task.preempted, task.resumed, task.reprioritized, task.delta, task.completed, task.cancelled, task.deadline_missed, task.failed.",
      example: { jsonrpc: "2.0", method: "task/event", params: { task_id: "tsk_1042", seq: 4, ts_ms: 1796256800412, type: "task.delta", kind: "text", delta: "Hello" } }
    },
    {
      name: "group/event",
      profile: "oasp.group.v1",
      summary: "Group state transitions: group.satisfied (with winner_task_ids and cancelled_task_ids) and group.failed (for example, reason: 'quorum_unreachable').",
      example: { jsonrpc: "2.0", method: "group/event", params: { group_id: "grp_7", type: "group.satisfied", winner_task_ids: ["tsk_1042"], cancelled_task_ids: ["tsk_1043", "tsk_1044"] } }
    },
    {
      name: "engine/state",
      profile: "oasp.sched.v1",
      summary: "Periodic cluster and replica telemetry push driven by engine_state_interval_ms negotiated during oasp/hello (includes starvation_policy: 'wrr_floor' | 'strict_priority').",
      example: { jsonrpc: "2.0", method: "engine/state", params: { ts_ms: 1796256800123, engine_epoch_id: "ep_1796256800_9c2b7b", replicas: [{ id: "ds4f-0", active_slots: 2, max_slots: 8, starvation_policy: "wrr_floor", preemption_mode: "pause_in_slot", overload: false }] } }
    },
    {
      name: "kv/residency",
      profile: "oasp.cluster.v1",
      summary: "Emitted when a context handle moves across KV tiers (l1 ↔ l1.5 ↔ l2 → evicted), supporting gateway affinity routing and client prefetching.",
      example: { jsonrpc: "2.0", method: "kv/residency", params: { ctx_id: "ctx_91", replica_id: "ds4f-0", prev_tier: "l1", tier: "l1.5", token_count: 14208, ts_ms: 1796256802400 } }
    }
  ],

  errors: [
    { code: -32003, name: "permission_denied", condition: "Caller principal does not own handle, is absent from acl.share_with, or exceeds scheduling/pinning ceiling.", data: "{ principal_id?, required_ceiling? }" },
    { code: -32010, name: "ctx_not_found", condition: "ctx_id unknown, dropped, evicted, or invalid after engine_epoch_id change.", data: "{ ctx_id }" },
    { code: -32011, name: "task_not_found", condition: "task_id unknown or expired past replay_ttl_ms.", data: "{ task_id }" },
    { code: -32012, name: "group_not_found", condition: "group_id unknown.", data: "{ group_id }" },
    { code: -32013, name: "replay_cursor_expired", condition: "task.attach after_seq fell behind earliest_retained_seq in bounded ring buffer.", data: "{ earliest_seq, latest_seq }" },
    { code: -32014, name: "group_closed", condition: "Late task.submit targeting a sealed, satisfied, failed, or cancelled group.", data: "{ group_id, state }" },
    { code: -32020, name: "deadline_unachievable", condition: "ttft_deadline_ms or completion_deadline_ms missed under drop_if_missed or abort_if_missed.", data: "{ phase: 'admission'|'decode', estimated_ms?, deadline_ms? }" },
    { code: -32021, name: "overloaded_shed", condition: "Engine memory or slot saturation guard rejected admission.", data: "{ retry_after_ms? }" },
    { code: -32022, name: "context_window_exceeded", condition: "token_count + max_output_tokens exceeds model context_window.", data: "{ token_count, context_window }" },
    { code: -32030, name: "modality_unsupported", condition: "Target model or worker does not support requested modality.", data: "{ modality, supported }" },
    { code: -32031, name: "constraint_invalid", condition: "Malformed output_constraint JSON Schema or CFG grammar.", data: "{ reason }" },
    { code: -32040, name: "preempted_unrecoverable", condition: "Preempted task checkpoint was evicted under memory pressure before resume.", data: "{ task_id }" }
  ],

  conformance: [
    { id: "hello-negotiation", profile: "oasp.core.v1", summary: "Advertises protocol, engine_epoch_id, principal_id, accepted_profiles, and bounded replay and idempotency limits." },
    { id: "ctx-fork-idempotency", profile: "oasp.core.v1", summary: "Retrying ctx.fork with the same (principal_id, idempotency_key) returns the identical ctx_id with deduplicated=true." },
    { id: "principal-isolation-and-clamping", profile: "oasp.core.v1", summary: "Cross-principal inspect fails with -32003; over-ceiling priority clamps and echoes effective_schedule.clamped=true." },
    { id: "task-submit-idempotency-and-bounded-replay", profile: "oasp.core.v1", summary: "Duplicate task.submit deduplicates; expired after_seq cursor returns -32013 with earliest_seq and latest_seq." },
    { id: "task-attach-atomic-handoff", profile: "oasp.core.v1", summary: "Cross-transport UDS ↔ WS task.attach replays (after_seq, latest] and transitions to live delivery with zero gaps or duplicates." },
    { id: "group-membership-boundary-and-seal", profile: "oasp.group.v1", summary: "Open policy='all' group never satisfies before group.seal; late submit returns -32014 group_closed." },
    { id: "group-impossible-quorum", profile: "oasp.group.v1", summary: "Fixed quorum(2) of 2 transitions immediately to failed (quorum_unreachable) on first failure and cancels the remaining sibling." },
    { id: "group-race-sibling-cancel", profile: "oasp.group.v1", summary: "policy='race' satisfies on first winner, cancels remaining active siblings in-engine, and rejects late submits with -32014." },
    { id: "deadline-fast-fail-admission", profile: "oasp.sched.v1", summary: "Unachievable ttft_deadline_ms under drop_if_missed fast-fails with -32020 before allocating a slot." },
    { id: "ctx-drop-cascade", profile: "oasp.core.v1", summary: "ctx.drop(cascade=true) atomically releases the root handle and all authorized descendant handles." }
  ]
};
