package ru.npepub.agent;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import ru.npepub.agent.tool.AgentToolHandler;
import ru.npepub.di.api.C2PComponent;
import ru.npepub.di.api.C2PInject;
import ru.npepub.dto.AgentStepResponse;
import ru.npepub.dto.AgentToolCall;

import java.nio.file.Path;
import java.util.List;
import java.util.Map;
import java.util.Objects;

/**
 * Dispatches incoming {@link AgentToolCall} commands to the matching {@link AgentToolHandler} implementation.
 */
@C2PComponent
public class AgentToolExecutor {

    private static final Logger log = LoggerFactory.getLogger(AgentToolExecutor.class);

    @C2PInject
    private List<AgentToolHandler> handlers;

    /**
     * Executes a single tool call against the specified project root directory.
     *
     * @param projectRoot root directory of the active project
     * @param call        parsed tool invocation from the model
     * @return {@link AgentStepResponse} containing tool output or completion status
     */
    public AgentStepResponse execute(Path projectRoot, AgentToolCall call) {
        if (projectRoot == null) {
            return AgentStepResponse.error("Project root directory is not configured on the server.");
        }

        String tool = Objects.nonNull(call.tool())
                ? call.tool().trim()
                : "";
        if ("done".equals(tool)) {
            return AgentStepResponse.done(call.message() != null ? call.message() : "Task completed");
        }

        Map<String, Object> args = call.args() != null ? call.args() : Map.of();

        return handlers.stream()
                .filter(h -> h.toolName().equals(tool))
                .findFirst()
                .map(handler -> invokeSafely(handler, projectRoot, args))
                .orElseGet(() -> AgentStepResponse.error("Unknown tool: " + tool));
    }

    private AgentStepResponse invokeSafely(AgentToolHandler handler, Path projectRoot, Map<String, Object> args) {
        try {
            log.info("Executing agent tool: {}", handler.toolName());
            return handler.execute(projectRoot, args);
        } catch (Exception e) {
            log.error("Tool execution error: {}", handler.toolName(), e);
            return AgentStepResponse.error("Error executing " + handler.toolName() + ": " + e.getMessage());
        }
    }
}
