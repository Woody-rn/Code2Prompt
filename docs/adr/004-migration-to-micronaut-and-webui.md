# ADR-004: Migration from JavaFX to Micronaut 4.10 and Embedded Web UI

- **Status:** Accepted
- **Date:** 2026-12-31

## Context
JavaFX introduces heavy platform-specific native dependencies, complicates GraalVM Native Image builds, and limits rich visualization of live agent logs, multi-session dashboards, and git diffs.

## Decision
1. **Preserve JavaFX Baseline:** Tag the current working desktop release as `v1.4.0-javafx` before starting migration.
2. **Backend Migration to Micronaut 4.10 (Java 21):**
    - Replace custom `ContainerDI` and `com.sun.net.httpserver` with Micronaut DI (`@Singleton`), declarative `@Controller` endpoints, Virtual Threads, and native SSE support.
    - Reuse existing domain packages (`filter`, `scanner`, `agent/tool`, `agent/parser`).
3. **Embedded Web UI:**
    - Build a lightweight SPA (Vite + TypeScript + React) served directly by Micronaut on `localhost:9090` to manage projects, agent profiles, live session logs, tool approvals, and `git diff` previews.

## Consequences
- Single lightweight cross-platform executable without OS GUI toolkit dependencies.
- Unified browser-based workflow across the control dashboard and AI chat tabs.
