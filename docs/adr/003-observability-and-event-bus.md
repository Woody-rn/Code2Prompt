# ADR-003: Unified Event Bus (SSE) and Audit Logging

- **Status:** Accepted
- **Date:** 2026-12-31

## Context
As the agent performs multi-step file edits and shell commands autonomously, the user needs real-time visibility in the Web UI and a reliable audit trail for debugging loops or errors.

## Decision
1. **Unified Event Stream (`AgentEvent`):**
    - All core state transitions emit structured events (`STEP_STARTED`, `TOOL_CALLED`, `TOOL_RESULT`, `APPROVAL_REQUIRED`, `SESSION_DONE`, `SESSION_ERROR`).
    - Exposed to the Web UI via Server-Sent Events (`GET /api/v1/sessions/{id}/events`).
2. **Structured Audit Log:**
    - Every tool execution records `timestamp`, `sessionId`, `profileId`, `step`, `toolName`, `durationMs`, and `status` to `~/.code2prompt/logs/audit.jsonl`.
3. **Dry-Run Mode:**
    - Sessions support a `dryRun` flag where the orchestrator validates tool calls and permissions without mutating files on disk.

## Consequences
- The Web UI remains a passive subscriber to SSE events, keeping UI and business logic completely decoupled.
