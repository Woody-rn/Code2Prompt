package ru.npepub.server;

import com.sun.net.httpserver.HttpExchange;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import ru.npepub.agent.AgentResponseParser;
import ru.npepub.agent.AgentToolExecutor;
import ru.npepub.config.PromptConfig;
import ru.npepub.di.api.C2PComponent;
import ru.npepub.di.api.C2PInject;
import ru.npepub.dto.AgentStepRequest;
import ru.npepub.dto.AgentStepResponse;
import ru.npepub.dto.AgentToolCall;
import ru.npepub.model.ProjectInfo;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Routes and handles HTTP requests for the built-in HTTPS server.
 *
 * <p>Provides endpoints for the browser extension, AI agent loop, and debugging:</p>
 * <ul>
 *   <li><b>GET /context</b> — returns concatenated content of all chunk files as plain text.
 *       Used for quick preview in browser. Not consumed by the extension.</li>
 *   <li><b>GET /context/parts?id=N</b> — returns a single raw chunk (N is zero-based index)
 *       as JSON: {@code {index, total, filename, content}}. Consumed by the extension.</li>
 *   <li><b>GET /prompt</b> — returns the clean system prompt as JSON: {@code {prompt}}.
 *       Consumed by the extension to attach as {@code prompt.txt} or prepend to text chunks.</li>
 *   <li><b>GET /project</b> — returns project name as JSON: {@code {name}}.
 *       Consumed by the extension to display the current project.</li>
 *   <li><b>POST /agent/step</b> — parses intercepted AI response HTML, executes the requested
 *       file tool against {@code sourceDir}, and returns the next step payload as JSON.</li>
 * </ul>
 *
 * <p>State management:</p>
 * <ul>
 *   <li>{@link #updateContext} — called after each scan to refresh files, project info, prompt, and source root.</li>
 *   <li>{@link #updatePrompt} — called when user edits prompt in UI without rescanning.</li>
 * </ul>
 *
 * <p>Thread safety: state fields are updated from the JavaFX thread,
 * but read from the HTTP server thread. This is acceptable because
 * the server is stopped before each new scan, and prompt updates
 * happen between requests.</p>
 */
@C2PComponent
class ContextRequestHandler {

    private static final Logger log = LoggerFactory.getLogger(ContextRequestHandler.class);

    @C2PInject
    private JsonResponseHelper jsonHelper;
    @C2PInject
    private AgentResponseParser agentParser;
    @C2PInject
    private AgentToolExecutor agentExecutor;

    private List<Path> contextFiles;
    private ProjectInfo projectInfo;
    private PromptConfig promptConfig = PromptConfig.defaults();
    private final ObjectMapper mapper = new ObjectMapper();
    private Path sourceDir;

    /**
     * Updates the context files, project metadata, prompt configuration, and project source root.
     *
     * @param files        list of generated chunk files
     * @param projectInfo  scanned project metadata
     * @param promptConfig current prompt configuration
     * @param sourceDir    root directory of the project source files for agent tool execution
     */
    public void updateContext(List<Path> files, ProjectInfo projectInfo, PromptConfig promptConfig, Path sourceDir) {
        this.contextFiles = files;
        this.projectInfo = projectInfo;
        this.promptConfig = promptConfig;
        this.sourceDir = sourceDir;
    }

    /**
     * Updates only the prompt configuration without restarting the server.
     *
     * @param promptConfig updated prompt configuration
     */
    public void updatePrompt(PromptConfig promptConfig) {
        this.promptConfig = promptConfig;
    }

    /**
     * Main HTTP request dispatcher. Routes incoming GET and POST requests to corresponding handlers.
     *
     * @param exchange active HTTP exchange
     * @throws IOException if reading request or writing response fails
     */
    public void handleRequest(HttpExchange exchange) throws IOException {
        String path = exchange.getRequestURI().getPath();
        String method = exchange.getRequestMethod();

        log.debug("Request: {} {}", method, path);

        if ("POST".equals(method) && "/agent/step".equals(path)) {
            handleAgentStep(exchange);
            return;
        }

        if (!"GET".equals(method)) {
            jsonHelper.sendError(exchange, 405, "Method not allowed");
            return;
        }

        switch (path) {
            case "/context" -> handleContext(exchange);
            case "/context/parts" -> handleParts(exchange);
            case "/prompt" -> handlePrompt(exchange);
            case "/project" -> handleProject(exchange);
            default -> jsonHelper.sendError(exchange, 404, "Not found");
        }
    }

    /**
     * Serves all chunk files concatenated as a single plain-text response.
     */
    private void handleContext(HttpExchange exchange) throws IOException {
        if (contextFiles == null || contextFiles.isEmpty()) {
            jsonHelper.sendError(exchange, 404, "No files available. Please run scan first.");
            return;
        }

        StringBuilder sb = new StringBuilder();
        for (Path file : contextFiles) {
            sb.append(Files.readString(file)).append("\n\n");
        }
        jsonHelper.sendRawString(exchange, sb.toString(), 200);
    }

    /**
     * Serves a single raw chunk by zero-based {@code id} query parameter.
     */
    private void handleParts(HttpExchange exchange) throws IOException {
        if (contextFiles == null || contextFiles.isEmpty()) {
            jsonHelper.sendError(exchange, 404, "No files available. Please run scan first.");
            return;
        }

        int index = parseIndexFromQuery(exchange.getRequestURI().getQuery());
        if (index < 0 || index >= contextFiles.size()) {
            jsonHelper.sendError(exchange, 404, "Part not found: " + index);
            return;
        }

        Path file = contextFiles.get(index);
        String content = Files.readString(file);

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("index", index + 1);
        response.put("total", contextFiles.size());
        response.put("filename", file.getFileName().toString());
        response.put("content", content);

        jsonHelper.sendJson(exchange, response);
    }

    /**
     * Serves the clean system prompt without chat formatting wrappers.
     */
    private void handlePrompt(HttpExchange exchange) throws IOException {
        String systemPrompt = promptConfig != null && promptConfig.systemPrompt() != null
                ? promptConfig.systemPrompt()
                : "";
        jsonHelper.sendJson(exchange, Map.of("prompt", systemPrompt));
    }

    /**
     * Serves basic metadata about the currently scanned project.
     */
    private void handleProject(HttpExchange exchange) throws IOException {
        String name = projectInfo != null ? projectInfo.name() : "";
        jsonHelper.sendJson(exchange, Map.of("name", name));
    }

    /**
     * Parses the zero-based chunk index from the {@code id} query parameter.
     *
     * @param query raw URI query string
     * @return zero-based index, {@code 0} if absent, or {@code -1} if malformed
     */
    private int parseIndexFromQuery(String query) {
        if (query == null) return 0;

        try {
            String[] params = query.split("&");
            for (String param : params) {
                String[] keyValue = param.split("=", 2);
                if (keyValue[0].equals("id") && keyValue.length > 1) {
                    return Integer.parseInt(keyValue[1]);
                }
            }
            return 0;
        } catch (NumberFormatException e) {
            return -1;
        }
    }

    /**
     * Processes a single AI agent step: extracts the tool call JSON from intercepted HTML,
     * executes the tool against {@link #sourceDir}, and returns the result payload.
     */
    private void handleAgentStep(HttpExchange exchange) throws IOException {
        String body = new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
        AgentStepRequest req = mapper.readValue(body, AgentStepRequest.class);

        try {
            AgentToolCall call = agentParser.parse(req.rawHtml());
            AgentStepResponse res = agentExecutor.execute(sourceDir, call);
            jsonHelper.sendJson(exchange, res);
        } catch (Exception e) {
            log.warn("Agent step error: {}", e.getMessage());
            jsonHelper.sendJson(exchange, AgentStepResponse.error(e.getMessage()));
        }
    }
}
