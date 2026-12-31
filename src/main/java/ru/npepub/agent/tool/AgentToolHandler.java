package ru.npepub.agent.tool;

import ru.npepub.dto.AgentStepResponse;

import java.nio.file.Path;
import java.util.Map;

/**
 * Strategy interface for a single tool executable by the AI agent.
 */
public interface AgentToolHandler {

    /**
     * @return unique tool identifier matched against {@code AgentToolCall.tool()}
     */
    String toolName();

    /**
     * Executes the tool within the given project root directory.
     *
     * @param projectRoot root directory of the active project
     * @param args        key-value arguments supplied by the model
     * @return structured step response
     * @throws Exception if execution fails
     */
    AgentStepResponse execute(Path projectRoot, Map<String, Object> args) throws Exception;
}
