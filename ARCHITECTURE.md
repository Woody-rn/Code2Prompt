# Code2Prompt — Архитектура и план эволюции в AI-агента

## 1. Цель проекта
Локальный AI Agent Runtime (аналог Claude Code), работающий поверх бесплатных веб-интерфейсов LLM (Google AI Mode, Gemini, DeepSeek) через браузерное расширение (Chromium v2.0.0) и локальный Java-бэкенд, с возможностью подключения внешних MCP-серверов и прямых LLM API.

## 2. Принятые архитектурные решения
- **Разделение ответственности (Backend vs Extension):**
  - Java-бэкенд отвечает за файловую систему, сканирование, оркестрацию сессий, работу с локальной/облачной LLM и выполнение инструментов агента (включая MCP).
  - Браузерное расширение v2.0.0 (TypeScript + Vite + Shadow DOM) отвечает за взаимодействие с DOM/сетью чата, хранение настроек и чат-шаблонов (`chrome.storage.local`), имитацию человеческих задержек и перехват сетевых потоков.
- **Целостность файлов:** Файлы не разрезаются посередине (`FileAggregatorImpl` упаковывает только целые файлы).
- **Формат контекста:** XML-контейнеры `<file path="relative/path/File.java">...</file>` с нормализованными `/` слэшами.
- **Нумерация строк:** Настраивается через `AppConfig.includeLineNumbers` (по умолчанию `true`), форматируется на уровне `ChunkFormatterImpl` (`%4d | `) для точной навигации LLM по ошибкам компиляции и правкам.
- **Перехват ответов и загрузок Google AI:** Скрипт в `"world": "MAIN"` (`interceptor.js`) перехватывает `window.fetch` для `/v1/crupload` (завершение загрузки файла) и `/async/folif` (поток ответа), передавая HTML на бэкенд, где `Jsoup` извлекает JSON-команду из последнего тега `<code>`.
- **Инструменты агента (SOLID Strategy):** Диспетчер `AgentToolExecutor` делегирует выполнение реализациям `AgentToolHandler` (`read_file`, `patch_file`, `write_file` с защитой от перезаписи, `list_files`, `search_code`, `run_command`).

## 3. Текущий REST-контракт (HTTPS localhost:9090)
- `GET /project` — метаданные проекта (`{name}`).
- `GET /prompt` — чистый системный промпт (`{prompt}`).
- `GET /context/parts?id=N` — чистый контент чанка/файла (`{index, total, filename, content}`).
- `POST /agent/step` — прием `rawHtml` из чата, парсинг команды и выполнение инструмента.

## 4. Дорожная карта (Roadmap)
- [x] Вынос чат-шаблонов из Java на сторону расширения (`content.js`).
- [x] Упаковка системного промпта в отдельный файл `prompt.txt`.
- [x] Отказ от разрезания файлов на части и переход на XML-разметку `<file>`.
- [x] Добавление настраиваемой нумерации строк в `AppConfig` и `ChunkFormatterImpl`.
- [x] Прототип агентского цикла (`interceptor.js` + `Jsoup` + `read_file` / `patch_file` / `write_file`).
- [x] Настройки чат-шаблонов и таймингов в `chrome.storage.local` внутри панели расширения v2.0.0.
- [x] Расширение набора инструментов агента (`list_files`, `search_code`, `run_command`).
- [ ] Миграция бэкенда с JavaFX + самописного DI на **Micronaut 4.10** + **GraalVM Native Image** (единый `.exe` бинарник).
- [ ] Внедрение `AgentSession`, `ProfileRegistry` (RBAC и наследование прав субагентов), `LlmGateway` и клиента MCP (`stdio`).
- [ ] Замена JavaFX UI на встроенный **Web UI** (`localhost:9090/`) с управлением сессиями, SSE-логом шагов агента, подтверждениями действий и просмотром Diff.

## 5. Architecture Decision Records (ADR)
Детальные архитектурные решения для целевой платформы `v3` зафиксированы в `docs/adr/`:
- [ADR-001: Hexagonal Architecture for Local AI Agent Runtime](docs/adr/001-hexagonal-agent-runtime.md)
- [ADR-002: Session Isolation, State Machine, and Subagent RBAC](docs/adr/002-sessions-state-machine-and-subagents.md)
- [ADR-003: Unified Event Bus (SSE) and Audit Logging](docs/adr/003-observability-and-event-bus.md)
- [ADR-004: Migration from JavaFX to Micronaut 4.10 and Embedded Web UI](docs/adr/004-migration-to-micronaut-and-webui.md)
