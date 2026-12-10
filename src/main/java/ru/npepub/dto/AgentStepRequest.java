package ru.npepub.dto;

/**
 * Incoming request payload sent by the browser extension after intercepting an AI response.
 *
 * @param rawHtml  raw HTML stream captured from the chat network response
 * @param platform identifier of the chat platform (e.g., {@code google_ai}, {@code deepseek})
 */
public record AgentStepRequest(
        String rawHtml,
        String platform
) {}

