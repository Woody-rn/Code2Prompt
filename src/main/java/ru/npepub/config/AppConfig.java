package ru.npepub.config;

import ru.npepub.ai.AssistantConfig;

public record AppConfig(
        ModelLimitConfig aiModel,
        PathConfig paths,
        FilterConfig filter,
        LogConfig log,
        PromptConfig prompt,
        AssistantConfig assistant,
        boolean oneFilePerChunk,
        boolean includeLineNumbers,
        boolean debugMode
) {
    public int effectiveLimit() {
        return aiModel.effectiveLimit();
    }

    public static AppConfig defaults() {
        return new AppConfig(
                ModelLimitConfig.defaults(),
                PathConfig.defaults(),
                FilterConfig.defaults(),
                LogConfig.defaults(),
                PromptConfig.defaults(),
                AssistantConfig.defaults(),
                false,
                true,
                false
        );
    }

    public AppConfig withPrompt(PromptConfig newPrompt) {
        return new AppConfig(aiModel, paths, filter, log, newPrompt, assistant, oneFilePerChunk, includeLineNumbers, debugMode);
    }

    public AppConfig withDebugMode(boolean newDebugMode) {
        return new AppConfig(aiModel, paths, filter, log, prompt, assistant, oneFilePerChunk, includeLineNumbers, newDebugMode);
    }
}
