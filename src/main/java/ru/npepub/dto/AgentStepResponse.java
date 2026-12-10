package ru.npepub.dto;

/**
 * Response returned to the browser extension after executing an agent tool step.
 *
 * @param status        loop control status: {@code continue}, {@code done}, or {@code error}
 * @param toolName      name of the executed tool
 * @param replyFilename filename to attach in the next chat message, or {@code null} when finished
 * @param replyContent  text content of the tool execution output or completion message
 */
public record AgentStepResponse(
        String status,
        String toolName,
        String replyFilename,
        String replyContent
) {
    /**
     * Creates a response indicating the agent loop should continue with an attached result file.
     */
    public static AgentStepResponse cont(String tool, String filename, String content) {
        return new AgentStepResponse("continue", tool, filename, content);
    }

    /**
     * Creates a response indicating the agent has completed the assigned task.
     */
    public static AgentStepResponse done(String msg) {
        return new AgentStepResponse("done", "done", null, msg);
    }

    /**
     * Creates an error response to feed back to the model for self-correction.
     */
    public static AgentStepResponse error(String msg) {
        return new AgentStepResponse("error", "error", "tool_error.txt", msg);
    }
}

