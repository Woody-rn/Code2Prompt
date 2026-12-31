# ADR-002: Session Isolation, State Machine, and Subagent RBAC

- **Status:** Accepted
- **Date:** 2026-12-31

## Context
Running multiple agents simultaneously (across browser tabs or browsers like Chrome and Yandex) or delegating tasks to subagents requires strict isolation of working directories, conversation history, and permissions.

## Decision
1. **Isolated `AgentSession` per Tab/Task:**
    - Identified by `sessionId` (UUID stored in browser `sessionStorage`).
    - Holds its own `projectRoot`, `profileId`, `parentSessionId`, step counter, file read cache, and `PathLockManager` coordination to prevent concurrent file corruption.
    - Persisted as JSON snapshots under `~/.code2prompt/sessions/{id}.json` for crash recovery and debugging export.
2. **Explicit Session State Machine:**
    - `IDLE` -> `PLANNING` -> `WAITING_APPROVAL` (optional) -> `EXECUTING_TOOL` -> `DONE` / `FAILED`.
3. **Subagent Delegation & Permission Inheritance (RBAC):**
    - Profiles (`~/.code2prompt/profiles/*.md`) define `allowedTools` and approval policies (`auto`, `ask`, `deny`).
    - When a parent agent spawns a subagent (`delegate_task`), the child session's effective permissions are strictly intersected with the parent's permissions: `childTools = parentTools ∩ childProfile.allowedTools`.

## Consequences
- Two browser tabs or browsers can safely operate on different projects or roles concurrently against a single `localhost:9090` server.
- A read-only parent agent (e.g., `reviewer`) cannot escalate privileges by spawning a write-capable subagent.
