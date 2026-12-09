package ru.npepub.config;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Prompt formatting templates.
 */
public record PromptConfig(
        String systemPrompt,
        Map<String, String> customTemplates
) {
    public static PromptConfig defaults() {
        return new PromptConfig("", new LinkedHashMap<>());
    }
}