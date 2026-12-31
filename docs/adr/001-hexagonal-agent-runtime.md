# ADR-001: Hexagonal Architecture for Local AI Agent Runtime

- **Status:** Accepted
- **Date:** 2026-12-31

## Context
Code2Prompt evolves from a simple context packer into a local AI agent runtime. The system must support free browser-based web chats (Google AI, DeepSeek, Gemini) today, while allowing seamless migration to direct paid/local LLM APIs (OpenAI, Anthropic, Ollama) without rewriting core agent logic.

## Decision
1. **Hexagonal Architecture (Ports & Adapters):**
    - **Core (`domain` + `core`):** Pure Java 21 orchestration (`AgentOrchestrator`, `SessionManager`, `ProfileRegistry`) with zero dependencies on browser extensions, UI frameworks, or specific LLM APIs.
    - **Driving Adapters:** Web UI (REST + SSE) and Browser Extension v2.0.0 (`BrowserBridge`).
    - **Driven Ports:**
        - `LlmGateway`: Accepts `LlmRequest` (history + JSON schemas of allowed tools) and always returns a unified `LlmResponse` (text + `List<ToolCall>`). Implemented by `BrowserBridgeGateway` (parses HTML via Jsoup) and `DirectApiGateway` (native function calling / API).
        - `ToolRegistry`: Unified registry of `AgentTool` instances combining built-in tools (`read_file`, `patch_file`, `run_command`) and external open-source MCP servers (`McpToolAdapter` via stdio/SSE).

## Consequences
- Switching a session from free browser mode to direct LLM API requires only changing the `LlmGateway` implementation.
- Adding new tools automatically updates the generated system prompt (`prompt.txt`) via tool JSON schemas.
