package ru.npepub.dto;

import java.util.Map;

/**
 * Structured tool invocation parsed from the AI model response.
 *
 * @param tool    name of the tool to execute ({@code read_file}, {@code patch_file}, {@code write_file}, {@code done})
 * @param args    key-value arguments for the tool
 * @param message optional completion summary when {@code tool} is {@code done}
 */
public record AgentToolCall(
        String tool,
        Map<String, Object> args,
        String message
) {}

